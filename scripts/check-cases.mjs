/**
 * npm run check:cases: checks the case pages and the sitemap. Runs after `vite build` (see package.json), so a page
 * that breaks a rule fails the build instead of reaching Google.
 *
 * It renders every page in memory from src/content/edition-below.ts (the same functions the build uses) and checks:
 *   - every project has `indexable` (a boolean), a title of 60 characters or fewer, and a description
 *   - the canonical, the robots meta (noindex exactly when indexable is false), the JSON-LD (parses, has the
 *     CreativeWork and the BreadcrumbList), one <h1>
 *   - every image exists in public/ and has alt text
 *   - the share image of every page (og:image, og:image:width/height/alt, twitter:card = summary_large_image, twitter:image):
 *     an absolute URL of a real 1200x630 JPEG under 300 kB; the hub and every indexable case have their own
 *     (public/images/og/<id>.jpg, made by `npm run og`), noindex cases and the home page use the site image
 *   - the sitemap lists the home page, the hub and the indexable cases, and nothing else
 *   - the hub lists the indexable cases and nothing else
 *   - every link to /case/... lands on a page that exists
 *   - no placeholder text and no "undefined" reaches a page
 *   - every picture sits in the halftone wrapper (black and white under a dot screen), and the bar has "Start a project"
 *   - every line of the site's source that prints a result of the traffic research (81.8%, 79.7%, 62.2%) says "vs baseline signal controllers, in simulation"
 *     (the words "baseline" and "simulat" on the same line, or in the same headline + deck pair); no source or page names the baseline type (actuated, fixed-time)
 *   - the home page (index.html): meta description says "worldwide" and "Sri Lanka" (70-160 characters), the JSON-LD parses and
 *     names Sri Lanka and Worldwide as areaServed and English and Sinhala as languages
 * Warnings (do not fail): an indexable page under 150 words, an unusual description length.
 * When dist/ exists it also checks that the build wrote the same files.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadAll } from './load-content.mjs';
import {
  DESC_MAX, DESC_MIN, HUB_OG_ID, HUB_PATH, SITE, TITLE_MAX, caseDescription, caseTitle, casePath, caseUrl, hubTitle, indexableCases, renderAll,
} from './case-page.mjs';

const root = (rel) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const MIN_WORDS = 150;

const { below } = await loadAll();
const { projects, caseHub } = below;
const files = renderAll(below, { lastmod: '0000-00-00' });
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const pick = (html, re) => (re.exec(html)?.[1] !== undefined ? decode(re.exec(html)[1]) : null);
const wordsIn = (html) => {
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';
  const text = decode(main.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' '));
  return text.split(/\s+/).filter(Boolean).length;
};
const publicFile = (src) => existsSync(root(`public${src.split('?')[0]}`));

const rows = [];

/** Checks shared by every page. `file` is the served path, `url` the canonical it must declare. */
function checkPage(file, html, { url, indexable, title, description, label }) {
  const t = pick(html, /<title>([^<]*)<\/title>/);
  const d = pick(html, /<meta name="description" content="([^"]*)"/);
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  const robots = pick(html, /<meta name="robots" content="([^"]*)"/);
  const h1s = (html.match(/<h1[ >]/g) ?? []).length;

  if (t !== title) err(label, `<title> is "${t}", expected "${title}"`);
  if (!t || t.length > TITLE_MAX) err(label, `title is ${t?.length} characters (max ${TITLE_MAX}): "${t}"`);
  if (!d || d !== description) err(label, 'meta description missing or different from the data');
  if (canonicals.length !== 1 || canonicals[0] !== url) err(label, `canonical is ${JSON.stringify(canonicals)}, expected ${url}`);
  if (indexable && robots) err(label, `indexable but has <meta robots="${robots}">`);
  if (!indexable && !/noindex/.test(robots ?? '')) err(label, 'not indexable but has no noindex');
  if (h1s !== 1) err(label, `${h1s} <h1> elements (expected 1)`);

  const ldRaw = [...html.matchAll(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]);
  if (ldRaw.length !== 1) err(label, `${ldRaw.length} JSON-LD blocks (expected 1)`);
  else {
    try {
      const types = JSON.parse(ldRaw[0])['@graph'].map((n) => n['@type']);
      if (!types.includes('BreadcrumbList')) err(label, 'JSON-LD has no BreadcrumbList');
      if (!types.includes('CreativeWork') && !types.includes('CollectionPage')) err(label, 'JSON-LD has no CreativeWork/CollectionPage');
    } catch (e) {
      err(label, `JSON-LD does not parse: ${e.message}`);
    }
  }
  if (!/<a class="cp-btn cp-btn--bar" href="\/#contact">/.test(html)) err(label, 'the top bar has no "Start a project" button to /#contact');
  for (const m of html.matchAll(/<img [^>]*>/g)) {
    if (!html.slice(Math.max(0, m.index - 30), m.index).includes('<div class="cp-halftone">')) err(label, 'image outside the halftone wrapper');
    const img = m[0];
    const src = /src="([^"]*)"/.exec(img)?.[1];
    const alt = /alt="([^"]*)"/.exec(img)?.[1];
    if (!alt) err(label, `image without alt text: ${src}`);
    if (!src?.startsWith('/') || !publicFile(src)) err(label, `image not found in public/: ${src}`);
    for (const c of (/srcset="([^"]*)"/.exec(img)?.[1] ?? '').split(',').map((s) => s.trim().split(' ')[0]).filter(Boolean)) {
      if (!publicFile(c)) err(label, `srcset image not found in public/: ${c}`);
    }
  }
  const og = pick(html, /<meta property="og:image" content="([^"]*)"/);
  if (og?.startsWith(SITE) && !publicFile(og.slice(SITE.length))) err(label, `og:image not found in public/: ${og}`);
  if (/\[PLACEHOLDER\]|undefined|\[object |NaN/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) {
    err(label, 'placeholder text, "undefined", "[object" or NaN in the page');
  }
  for (const m of html.matchAll(/href="(\/case\/[^"#]*)"/g)) {
    const key = `${m[1].slice(1)}index.html`;
    if (!files.has(key)) err(label, `link to ${m[1]} but no such page`);
  }
  return { words: wordsIn(html), title: t, description: d, robots };
}

// ---- projects
const seenTitles = new Map();
const seenDescriptions = new Map();
for (const p of projects) {
  const label = `case/${p.id}`;
  if (typeof p.indexable !== 'boolean') err(label, '`indexable` must be true or false');
  const html = files.get(`${casePath(p.id).slice(1)}index.html`);
  const r = checkPage(label, html, {
    url: caseUrl(p.id),
    indexable: p.indexable === true,
    title: caseTitle(p),
    description: caseDescription(p),
    label,
  });
  const dl = caseDescription(p).length;
  if (p.indexable && (dl < DESC_MIN || dl > DESC_MAX)) err(label, `description is ${dl} characters (${DESC_MIN}-${DESC_MAX})`);
  else if (!p.indexable && (dl < DESC_MIN || dl > DESC_MAX)) warn(label, `description is ${dl} characters (${DESC_MIN}-${DESC_MAX})`);
  if (p.indexable && r.words < MIN_WORDS) warn(label, `only ${r.words} words: thin for an indexable page (aim for ${MIN_WORDS}+)`);
  if (seenTitles.has(r.title)) err(label, `same title as ${seenTitles.get(r.title)}`);
  if (seenDescriptions.has(r.description)) err(label, `same description as ${seenDescriptions.get(r.description)}`);
  seenTitles.set(r.title, label);
  seenDescriptions.set(r.description, label);
  rows.push({ page: casePath(p.id), indexable: p.indexable, 'title length': r.title.length, 'desc length': dl, words: r.words, robots: r.robots ?? '' });
  if (!r.title.endsWith('Sandeep Kahawaththa') && `${caseTitle(p)} | Sandeep Kahawaththa`.length <= TITLE_MAX) err(label, 'suffix dropped although it fits');
}

// ---- hub
const hubHtml = files.get('case/index.html');
const hubRes = checkPage('case/', hubHtml, {
  url: `${SITE}${HUB_PATH}`,
  indexable: true,
  title: hubTitle(caseHub),
  description: caseHub.description,
  label: 'case/ (hub)',
});
if (caseHub.description.length < DESC_MIN || caseHub.description.length > DESC_MAX) err('case/ (hub)', 'description length');
const hubLinks = new Set([...hubHtml.matchAll(/<h2 class="cp-card-title"><a href="([^"]*)"/g)].map((m) => m[1]));
const wantHub = new Set(indexableCases(projects).map((p) => casePath(p.id)));
for (const l of wantHub) if (!hubLinks.has(l)) err('case/ (hub)', `does not list ${l}`);
for (const l of hubLinks) if (!wantHub.has(l)) err('case/ (hub)', `lists ${l}, which is not indexable`);
rows.unshift({ page: HUB_PATH, indexable: true, 'title length': hubRes.title.length, 'desc length': caseHub.description.length, words: hubRes.words, robots: '' });

// ---- share images: every page names an absolute 1200x630 JPEG and says what it shows
const OG_MAX_KB = 300;
const ogPages = [
  { label: 'case/ (hub)', html: hubHtml, own: HUB_OG_ID },
  ...projects.map((p) => ({ label: `case/${p.id}`, html: files.get(`${casePath(p.id).slice(1)}index.html`), own: p.indexable ? p.id : null })),
  { label: 'index.html', html: readFileSync(root('index.html'), 'utf8'), own: null },
];
for (const { label, html, own } of ogPages) {
  const og = pick(html, /<meta property="og:image" content="([^"]*)"/);
  const want = own ? `${SITE}/images/og/${own}.jpg` : `${SITE}/og-image.jpg`;
  if (og !== want) err(label, `og:image is ${og}, expected ${want}`);
  if (pick(html, /<meta name="twitter:image" content="([^"]*)"/) !== og) err(label, 'twitter:image differs from og:image');
  if (pick(html, /<meta name="twitter:card" content="([^"]*)"/) !== 'summary_large_image') err(label, 'twitter:card is not summary_large_image');
  if (pick(html, /<meta property="og:image:width"\s+content="([^"]*)"/) !== '1200') err(label, 'og:image:width is not 1200');
  if (pick(html, /<meta property="og:image:height"\s+content="([^"]*)"/) !== '630') err(label, 'og:image:height is not 630');
  if (!pick(html, /<meta property="og:image:alt"\s+content="([^"]+)"/)) err(label, 'og:image:alt missing');
  if (!pick(html, /<meta name="twitter:image:alt"\s+content="([^"]+)"/)) err(label, 'twitter:image:alt missing');
  if (!og?.startsWith(`${SITE}/`) || !publicFile(og.slice(SITE.length))) { err(label, `share image file not found in public/: ${og}`); continue; }
  const file = root(`public${og.slice(SITE.length)}`);
  const kb = statSync(file).size / 1000;
  const meta = await sharp(file).metadata();
  if (meta.format !== 'jpeg' || meta.width !== 1200 || meta.height !== 630) err(label, `${og} is ${meta.width}x${meta.height} ${meta.format}, expected 1200x630 jpeg`);
  if (kb > OG_MAX_KB) err(label, `${og} is ${kb.toFixed(0)} kB (max ${OG_MAX_KB})`);
}

// ---- sitemap
const sitemap = files.get('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
const wantLocs = [`${SITE}/`, `${SITE}${HUB_PATH}`, ...indexableCases(projects).map((p) => caseUrl(p.id))];
for (const l of wantLocs) if (!locs.includes(l)) err('sitemap.xml', `missing ${l}`);
for (const l of locs) if (!wantLocs.includes(l)) err('sitemap.xml', `lists ${l}, which should not be indexed`);
if (new Set(locs).size !== locs.length) err('sitemap.xml', 'duplicate URLs');
if (existsSync(root('public/sitemap.xml'))) err('sitemap.xml', 'public/sitemap.xml still exists (the build generates the sitemap; two writers would clash)');
const robotsTxt = existsSync(root('public/robots.txt')) ? readFileSync(root('public/robots.txt'), 'utf8') : '';
if (/Disallow:\s*\/case/i.test(robotsTxt)) err('robots.txt', 'disallows /case/: a crawler could not see the noindex of those pages');
if (!/Sitemap:\s*https:\/\/sandeepkahawatta\.me\/sitemap\.xml/.test(robotsTxt)) err('robots.txt', 'does not point at the sitemap');

// ---- results of the research are always "in simulation" (every line of source that prints one)
const RESULT = /\b(81\.8|79\.7|79\.70|62\.2)\s?%/;
const BASELINE_TYPE = /actuated|fixed[- ]time/i;
const walkFiles = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = `${dir}/${f}`;
    return statSync(p).isDirectory() ? walkFiles(p) : [p];
  });
const sourceFiles = [...walkFiles(root('src')).filter((f) => /\.(js|jsx|ts|tsx)$/.test(f)), root('index.html'), root('README.md')];
/** A figure may also be labelled by the other half of its headline + deck pair (two neighbouring lines of one entry). */
const PAIR = /^\s*(headline|deck):/;
const pairLabelled = (lines, i) => {
  if (!PAIR.test(lines[i])) return false;
  const near = lines.slice(Math.max(0, i - 2), i + 3).filter((l) => PAIR.test(l)).join(' ');
  return /simulat/i.test(near) && /baseline/i.test(near);
};
for (const file of sourceFiles) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    const where = `${file.replace(root(''), '')}:${i + 1}`;
    if (RESULT.test(line.replace(/\\u2212/g, '')) && !(/simulat/i.test(line) && /baseline/i.test(line)) && !pairLabelled(lines, i)) {
      err(where, `prints a research result without "vs baseline signal controllers, in simulation": ${line.trim().slice(0, 90)}`);
    }
    if (BASELINE_TYPE.test(line)) err(where, `names the type of the baseline (unconfirmed): ${line.trim().slice(0, 90)}`);
  });
}

for (const [file, html] of files) {
  if (BASELINE_TYPE.test(html)) err(file, 'names the type of the baseline (unconfirmed)');
}

// ---- the home page: foreign-client signals (meta description, JSON-LD)
{
  const home = readFileSync(root('index.html'), 'utf8');
  const meta = (re) => re.exec(home)?.[1] ?? '';
  const desc = decode(meta(/<meta name="description"\s+content="([^"]*)"/));
  if (!/worldwide/i.test(desc) || !/sri lanka/i.test(desc)) err('index.html', `meta description must say "worldwide" and "Sri Lanka": ${desc}`);
  if (desc.length < DESC_MIN || desc.length > DESC_MAX) err('index.html', `meta description is ${desc.length} characters (${DESC_MIN}-${DESC_MAX})`);
  const blocks = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1].replaceAll('{{CONTACT_EMAIL}}', 'x@example.com'));
    } catch (error) {
      err('index.html', `JSON-LD does not parse: ${error.message}`);
      return null;
    }
  }).filter(Boolean);
  const names = (v) => JSON.stringify(v ?? []);
  const serves = blocks.some((b) => /Sri Lanka/.test(names(b.areaServed)) && /Worldwide/.test(names(b.areaServed)));
  const speaks = blocks.some((b) => /English/.test(names(b.availableLanguage ?? b.knowsLanguage)) && /Sinhala/.test(names(b.availableLanguage ?? b.knowsLanguage)));
  if (!serves) err('index.html', 'JSON-LD: areaServed must name Sri Lanka and Worldwide');
  if (!speaks) err('index.html', 'JSON-LD: the languages must be English and Sinhala');
}

// ---- dist: did the build write the same files?
let distNote = 'dist/ not found: skipped (run after `npm run build`)';
if (existsSync(root('dist/index.html'))) {
  let same = 0;
  for (const [file, expected] of files) {
    const path = root(`dist/${file}`);
    if (!existsSync(path)) { err(`dist/${file}`, 'was not built'); continue; }
    const norm = (s) => s.replace(/<lastmod>[^<]*<\/lastmod>/g, '<lastmod/>');
    if (norm(readFileSync(path, 'utf8')) !== norm(expected)) err(`dist/${file}`, 'differs from what the data renders now (stale build?)');
    else same += 1;
  }
  if (existsSync(root('dist/case')) && !existsSync(root('dist/404.html'))) err('dist/404.html', 'missing');
  distNote = `dist/: ${same} of ${files.size} files match`;
}

console.log('\nCase pages');
console.table(rows);
console.log(`Sitemap: ${locs.length} URLs`);
for (const l of locs) console.log(`  ${l}`);
console.log(distNote);
if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  warn  ${w}`);
}
if (errors.length) {
  console.log(`\n${errors.length} error(s):`);
  for (const e of errors) console.log(`  FAIL  ${e}`);
  process.exit(1);
}
console.log('\ncheck:cases OK');
