/**
 * The case pages as static HTML: /case/<id>/ for every project, the hub /case/, and the sitemap.
 *
 * Pure functions: data in (src/content/edition-below.ts, via scripts/load-content.mjs), HTML strings out. Used by the
 * Vite plugin in vite.config.js (build and dev server) and by `npm run check:cases`. The pages need no script to be
 * read (the only script is the tiny Day / Night toggle, the same one the front page has) and load no JS bundle: a
 * crawler, a no-JS browser and a person on a slow phone all get the whole article from the HTML alone.
 *
 * The popup on the front page (components/CaseArticle.jsx) reads the same project data and the same headings
 * (`caseArticle`), so a page and the popup say the same thing. Keep the two in step when one changes shape.
 *
 * Rules: every part is printed only if the project has the data for it (nothing is invented, no placeholder text),
 * and a project with `indexable: false` carries noindex and is left out of the sitemap and the hub.
 */
import { existsSync, readFileSync } from 'node:fs';

export const SITE = 'https://sandeepkahawatta.me';
export const OWNER = 'Sandeep Kahawaththa';
export const HUB_PATH = '/case/';
export const TITLE_MAX = 60;
export const DESC_MIN = 70;
export const DESC_MAX = 160;

const SUFFIX = ` | ${OWNER}`;
const PERSON_ID = `${SITE}/#person`;
const GOATCOUNTER = 'https://sandeepkahawatta.goatcounter.com/count';
/** The site-wide share picture (1200x630). Pages with their own public/images/og/<id>.jpg (npm run og) use that instead; the hub's is og/case.jpg. */
const DEFAULT_OG = {
  url: `${SITE}/og-image.jpg`,
  alt: 'The Daily Dev front page: the masthead and the headline "Your app is still a draft: live, with real users."',
};

// ---------------------------------------------------------------- names and addresses

/** What was built: the page's H1 and the lead of its title. */
export const caseLead = (p) => p.shortTitle ?? p.title;
/** The lead, plus " | Sandeep Kahawaththa" only if the whole title still fits in 60 characters. */
export const withSuffix = (lead) => (`${lead}${SUFFIX}`.length <= TITLE_MAX ? `${lead}${SUFFIX}` : lead);
export const caseTitle = (p) => withSuffix(caseLead(p));
export const caseDescription = (p) => p.seo?.description ?? p.deck ?? p.summary;
export const casePath = (id) => `${HUB_PATH}${id}/`;
export const caseUrl = (id) => `${SITE}${casePath(id)}`;
export const hubTitle = (hub) => withSuffix(hub.title);
export const indexableCases = (projects) => projects.filter((p) => p.indexable);

/** File name (no extension) of the hub's share image: public/images/og/case.jpg. */
export const HUB_OG_ID = 'case';
const hasOgFile = (id) => existsSync(new URL(`../public/images/og/${id}.jpg`, import.meta.url));

// ---------------------------------------------------------------- small helpers

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paragraphs = (text) =>
  text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
const jsonLd = (obj) =>
  `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2).replace(/</g, '\\u003c')}\n</script>`;
const layoutOf = (p) => (p.brief && (p.result || p.figures?.length) ? 'full' : 'compact');
const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------------------------------------------------------------- fonts and styles

/** The faces src/fonts.css declares for the fonts these pages use (so the files and the metric fallbacks stay in one place). */
const siteFontFaces = () =>
  readFileSync(new URL('../src/fonts.css', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter(
      (l) =>
        l.startsWith('@font-face') &&
        /font-family: "(Courier Prime|Newsreader|Playfair Display|Playfair Fallback|Playfair Fallback Android)"/.test(l)
    )
    .join('\n');

/** Source Serif 4 is loaded late on the front page (lib/boot.js); on these pages it is the body face, so it is declared. */
const BODY_FACES =
  `@font-face { font-family: "Source Serif 4"; font-style: normal; font-weight: 200 900; font-display: swap; src: url("/fonts/source-serif-4.woff2") format("woff2"); }\n` +
  `@font-face { font-family: "Source Serif 4"; font-style: italic; font-weight: 400; font-display: swap; src: url("/fonts/source-serif-4-italic-400.woff2") format("woff2"); }\n` +
  `@font-face { font-family: "Source Serif 4"; font-style: normal; font-weight: 200 900; font-display: swap; src: url("/fonts/source-serif-4-subscript.woff2") format("woff2"); unicode-range: U+2082; }`;

const PRELOAD = ['playfair-display', 'source-serif-4', 'courier-prime-700', 'newsreader-masthead'];

const NIGHT =
  '--ed-paper:#1A1815;--ed-ink:#EDE6D6;--ed-desk:#0B0A09;--ed-red-text:#FF5A5F;--ed-muted:#A89F90;--ed-rule:#4A443C;' +
  '--ed-clip-paper:#24211C;--ed-dot:#EDE6D6;--ed-sheet-shadow:0 28px 70px rgba(0,0,0,.85);';

/** Same tokens as src/critical.css (day and Night Ed.). Night follows the visitor's choice, else the system setting. */
const TOKENS = `
:root {
  --ed-paper: #FBFAF7; --ed-ink: #111111; --ed-desk: #1C1A17; --ed-red: #E10D17; --ed-red-text: #C70A13;
  --ed-muted: #4F4A43; --ed-rule: #C9C2B4; --ed-yellow: #F2C200; --ed-clip-paper: #EEEAE1; --ed-dot: #000000;
  --ed-sheet-shadow: 0 28px 70px rgba(0,0,0,.6);
  --ed-display: "Playfair Display", "Playfair Fallback", "Playfair Fallback Android", Georgia, serif;
  --ed-body: "Source Serif 4", Georgia, serif;
  --ed-mono: "Courier Prime", "Courier New", monospace;
}
html.dark { ${NIGHT} }
@media (prefers-color-scheme: dark) { :root:not(.light):not(.dark) { ${NIGHT} } }`;

const CSS = `
* { box-sizing: border-box; }
html { background: var(--ed-desk); -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; background: var(--ed-desk); color: var(--ed-ink); font-family: var(--ed-body); font-size: 18px; line-height: 1.5; }
a { color: inherit; }
.cp-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.cp-skip { position: absolute; left: 12px; top: -80px; z-index: 20; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; background: var(--ed-yellow); color: #111; font: 700 14px var(--ed-mono); letter-spacing: .08em; text-transform: uppercase; text-decoration: none; }
.cp-skip:focus { top: 12px; }
a:focus-visible, button:focus-visible { outline: 3px solid var(--ed-yellow); outline-offset: 3px; box-shadow: 0 0 0 3px var(--ed-ink); }

.cp-desk { padding: clamp(8px, 3vw, 40px) clamp(6px, 2vw, 24px) 48px; }
.cp-sheet { max-width: 960px; margin: 0 auto; background: var(--ed-paper); box-shadow: var(--ed-sheet-shadow); }

/* ---- top strip, masthead ---- */
.cp-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 6px clamp(10px, 3vw, 24px) 6px clamp(16px, 5vw, 56px); border-bottom: 2px solid var(--ed-ink); }
.cp-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.cp-strip { margin: 0; font: 700 12px/1.35 var(--ed-mono); letter-spacing: .14em; text-transform: uppercase; }
.cp-tog { flex: none; min-width: 44px; min-height: 44px; padding: 0 14px; border: 2px solid var(--ed-ink); background: transparent; color: var(--ed-ink); font: 700 13px var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; cursor: pointer; }
.cp-tog .cp-tt-day { display: none; }
html.dark .cp-tog .cp-tt-night { display: none; }
html.dark .cp-tog .cp-tt-day { display: inline; }
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .cp-tog .cp-tt-night { display: none; }
  :root:not(.light):not(.dark) .cp-tog .cp-tt-day { display: inline; }
}
.cp-mast { display: block; margin: 0 clamp(16px, 5vw, 56px); padding: 16px 0 12px; border-bottom: 3px double var(--ed-ink); color: var(--ed-ink); font-family: "Newsreader", Georgia, "Times New Roman", serif; font-weight: 700; font-size: clamp(34px, 7vw, 56px); line-height: 1.1; text-align: center; text-decoration: none; }

.cp-crumbs { margin: 0; padding: 6px clamp(18px, 5vw, 56px) 0; }
.cp-crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: 0 10px; margin: 0; padding: 0; list-style: none; font: 700 12px/1.4 var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; }
.cp-crumbs li + li::before { content: '/'; margin-right: 10px; color: var(--ed-muted); }
.cp-crumbs a { display: inline-flex; align-items: center; min-height: 44px; text-underline-offset: 4px; }
.cp-crumbs [aria-current] { color: var(--ed-muted); }

.cp-paper { padding: clamp(12px, 2vw, 20px) clamp(18px, 5vw, 56px) clamp(28px, 5vw, 56px); }

/* ---- headline block ---- */
.cp-kicker { margin: 0; font: 700 13px/1.4 var(--ed-mono); letter-spacing: .16em; text-transform: uppercase; color: var(--ed-red-text); }
.cp-title { margin: 10px 0 0; font-family: var(--ed-display); font-weight: 900; font-size: clamp(32px, 5.6vw, 54px); line-height: 1.04; letter-spacing: -.02em; text-wrap: balance; }
.cp-headline { margin: 14px 0 0; font-family: var(--ed-display); font-style: italic; font-size: clamp(20px, 3vw, 26px); line-height: 1.3; text-wrap: balance; }
.cp-deck { margin: 14px 0 0; max-width: 62ch; font-size: clamp(18px, 2.4vw, 20px); line-height: 1.5; }
.cp-byline { display: flex; flex-wrap: wrap; margin: 20px 0 0; padding: 10px 0; border-block: 1px solid var(--ed-ink); font-style: italic; font-size: 16px; line-height: 1.4; }
.cp-byline > span:not(:last-child)::after { content: '\\00B7'; margin: 0 .7em; }

.cp-hero { margin: 24px 0 0; }
/* Pictures are printed like the case board clippings: black and white under a dot screen (components/edition/Halftone.jsx) */
.cp-halftone { --dot-opacity: .22; --dot-size: 4px; position: relative; display: block; overflow: hidden; border: 1px solid var(--ed-ink); background: var(--ed-clip-paper); }
.cp-halftone > img { display: block; width: 100%; height: auto; max-width: 100%; filter: grayscale(1) contrast(1.15); }
.cp-halftone::after { content: ''; position: absolute; inset: 0; pointer-events: none; background-image: radial-gradient(circle, var(--ed-dot) 1px, transparent 1.6px); background-size: var(--dot-size) var(--dot-size); opacity: var(--dot-opacity); mix-blend-mode: multiply; }
html.dark .cp-halftone::after { mix-blend-mode: screen; opacity: calc(var(--dot-opacity) * .5); }
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .cp-halftone::after { mix-blend-mode: screen; opacity: calc(var(--dot-opacity) * .5); }
}
.cp-hero--illustration img { aspect-ratio: 16 / 9; object-fit: cover; object-position: 50% 0; }
.cp-fig { margin: 8px 0 0; font: 13px/1.4 var(--ed-mono); letter-spacing: .04em; color: var(--ed-muted); }

/* ---- body and facts ---- */
.cp-grid { display: grid; gap: 36px; margin-top: 32px; }
@media (min-width: 768px) { .cp-grid { grid-template-columns: minmax(0, 1fr) 260px; gap: 40px; } }
.cp-main { min-width: 0; }
.cp-sec + .cp-sec { margin-top: 30px; }
.cp-label { display: flex; align-items: center; gap: 12px; margin: 0 0 12px; font: 700 13px/1.4 var(--ed-mono); letter-spacing: .18em; text-transform: uppercase; }
.cp-label::after { content: ''; flex: 1; border-top: 1px solid var(--ed-ink); }
.cp-text p { margin: 0 0 1em; font-size: 18px; line-height: 1.65; }
.cp-text p:last-child { margin-bottom: 0; }
.cp-drop::first-letter { float: left; margin: .06em .1em 0 0; font-family: var(--ed-display); font-weight: 900; font-size: 4.4em; line-height: .8; }
.cp-sublabel { margin: 22px 0 10px; font: 700 13px/1.4 var(--ed-mono); letter-spacing: .18em; text-transform: uppercase; color: var(--ed-red-text); }
.cp-bullets { margin: 0; padding: 0; list-style: none; }
.cp-bullets li { position: relative; padding: 0 0 0 1.35em; font-size: 17px; line-height: 1.5; }
.cp-bullets li + li { margin-top: 8px; }
.cp-bullets li::before { content: ''; position: absolute; left: .15em; top: .55em; width: 7px; height: 7px; background: var(--ed-red); transform: rotate(45deg); }
.cp-infra { margin: 18px 0 0; padding-top: 14px; border-top: 1px solid var(--ed-rule); font: 14px/1.55 var(--ed-mono); letter-spacing: .02em; }
.cp-numbers { margin: 22px 0 0; padding: 14px 18px 18px; border: 3px double var(--ed-ink); }
.cp-numbers h3 { margin: 0 0 10px; font: 700 13px/1.4 var(--ed-mono); letter-spacing: .18em; text-transform: uppercase; color: var(--ed-red-text); }
.cp-numbers ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.cp-num-v { display: block; font-family: var(--ed-display); font-weight: 900; font-size: clamp(30px, 5vw, 40px); line-height: 1; }
.cp-num-l { display: block; margin-top: 4px; font: 12px/1.4 var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ed-muted); }

.cp-facts { padding: 16px 18px 6px; border: 1px solid var(--ed-ink); background: var(--ed-clip-paper); }
.cp-facts dl { margin: 0; }
.cp-facts dl > div { padding: 10px 0 12px; border-top: 1px solid var(--ed-rule); }
.cp-facts dt { font: 700 12px/1.4 var(--ed-mono); letter-spacing: .16em; text-transform: uppercase; color: var(--ed-muted); }
.cp-facts dd { margin: 3px 0 0; font-size: 16px; line-height: 1.4; }
.cp-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 0; padding: 0; list-style: none; }
.cp-tags li { padding: 3px 8px; border: 1px solid var(--ed-ink); font: 12px/1.4 var(--ed-mono); letter-spacing: .06em; text-transform: uppercase; }
.cp-links { display: flex; flex-direction: column; }
.cp-link { display: inline-flex; align-items: center; align-self: flex-start; min-height: 44px; color: var(--ed-ink); font: 700 14px/1.3 var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
.cp-link:hover { color: var(--ed-red-text); }
.cp-quote { margin: 24px 0 0; padding-top: 12px; border-top: 4px solid var(--ed-ink); }
.cp-quote p { margin: 0; font-family: var(--ed-display); font-weight: 900; font-size: 22px; line-height: 1.25; }
.cp-quote footer { margin-top: 10px; font: 13px/1.4 var(--ed-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ed-muted); }

/* ---- end of the article ---- */
.cp-end { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; margin-top: 44px; padding-top: 24px; border-top: 4px double var(--ed-ink); }
.cp-end-title { flex: 1 1 100%; margin: 0; font-family: var(--ed-display); font-weight: 900; font-size: clamp(26px, 4vw, 36px); line-height: 1.1; }
.cp-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 28px; border: 2px solid var(--ed-ink); background: var(--ed-red); color: #fff; font: 700 15px var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; text-decoration: none; }
.cp-btn--bar { min-height: 44px; padding: 0 18px; font-size: 13px; white-space: nowrap; }
.cp-next { display: inline-flex; align-items: center; min-height: 44px; padding: 10px 0; color: var(--ed-ink); font: 700 14px/1.35 var(--ed-mono); letter-spacing: .08em; text-transform: uppercase; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
.cp-next:hover { color: var(--ed-red-text); }
.cp-next-lead { color: var(--ed-muted); margin-right: .5em; }
.cp-more { margin-top: 36px; padding-top: 18px; border-top: 1px solid var(--ed-rule); }
.cp-more ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 0 28px; }
@media (min-width: 640px) { .cp-more ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.cp-more li a { display: block; padding: 10px 0; text-decoration: none; }
.cp-more li a:hover span { color: var(--ed-red-text); }
.cp-more .cp-kicker { font-size: 11px; }
.cp-more li a span { display: block; font-family: var(--ed-display); font-weight: 900; font-size: 20px; line-height: 1.2; text-decoration: underline; text-underline-offset: 4px; }
.cp-foot { margin: 0 clamp(18px, 5vw, 56px); padding: 14px 0 22px; border-top: 3px double var(--ed-ink); }
.cp-foot ul { display: flex; flex-wrap: wrap; gap: 0 22px; margin: 0; padding: 0; list-style: none; }
.cp-foot a { display: inline-flex; align-items: center; min-height: 44px; font: 700 13px var(--ed-mono); letter-spacing: .1em; text-transform: uppercase; text-underline-offset: 4px; }

/* ---- the hub ---- */
.cp-intro { margin: 14px 0 0; max-width: 56ch; font-size: clamp(18px, 2.4vw, 20px); line-height: 1.5; }
.cp-cards { display: grid; gap: 0; margin: 28px 0 0; padding: 0; list-style: none; }
.cp-card { padding: 22px 0 24px; border-top: 1px solid var(--ed-ink); }
.cp-card-title { margin: 8px 0 0; font-family: var(--ed-display); font-weight: 900; font-size: clamp(24px, 3.6vw, 32px); line-height: 1.1; letter-spacing: -.01em; text-wrap: balance; }
.cp-card-title a { display: inline-block; min-height: 44px; text-decoration-thickness: 2px; text-underline-offset: 5px; }
.cp-card-title a:hover { color: var(--ed-red-text); }
.cp-card-text { margin: 8px 0 0; max-width: 62ch; font-size: 17px; line-height: 1.55; }
.cp-card-meta { margin: 10px 0 0; font-style: italic; font-size: 15px; color: var(--ed-muted); }
.cp-card .cp-tags { margin-top: 12px; }
.cp-empty { margin: 28px 0 0; font-style: italic; }

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .cp-btn, .cp-tog { transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease; }
  .cp-btn:hover { transform: translate(-2px, -2px); box-shadow: 4px 4px 0 var(--ed-ink); }
}
@media (hover: hover) and (prefers-reduced-motion: reduce) { .cp-btn:hover { box-shadow: 4px 4px 0 var(--ed-ink); } }
@media (hover: hover) { .cp-tog:hover { background: var(--ed-ink); color: var(--ed-paper); } }
@media (max-width: 520px) {
  .cp-end .cp-btn { width: 100%; }
  .cp-strip { font-size: 11px; letter-spacing: .1em; }
  .cp-tog { padding: 0 10px; font-size: 12px; }
}
@media (min-width: 768px) {
  .cp--full .cp-text--cols { column-count: 2; column-gap: 28px; column-rule: 1px solid var(--ed-rule); }
  .cp--full .cp-text--cols p { font-size: 17px; line-height: 1.6; hyphens: auto; }
}`;

// ---------------------------------------------------------------- the page shell

/** The head and the frame (strip, masthead, Day/Night toggle) shared by every page. */
function page({ title, description, canonical, robots, ogType, og, bodyClass = '', ld, crumbs, main, data }) {
  const c = data.casePage;
  const t = data.caseArticle;
  const ogUrl = og?.url ?? DEFAULT_OG.url;
  const ogAlt = og?.alt ?? DEFAULT_OG.alt;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="color-scheme" content="light dark" />
<script>
(function () {
  var d = document.documentElement;
  try {
    var t = localStorage.getItem('daily-dev-theme');
    d.classList.add(t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  } catch (e) { /* storage unavailable: follow the system setting */ }
  window.edThemeLabels = function () {
    var dark = d.classList.contains('dark') || (!d.classList.contains('light') && matchMedia('(prefers-color-scheme: dark)').matches);
    var b = document.querySelectorAll('[data-ed-theme]');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-label', dark ? ${JSON.stringify(c.themeToDay)} : ${JSON.stringify(c.themeToNight)});
  };
  window.edToggleTheme = function () {
    var dark = !(d.classList.contains('dark') || (!d.classList.contains('light') && matchMedia('(prefers-color-scheme: dark)').matches));
    d.classList.toggle('dark', dark); d.classList.toggle('light', !dark);
    try { localStorage.setItem('daily-dev-theme', dark ? 'dark' : 'light'); } catch (e) { /* not saved */ }
    window.edThemeLabels();
  };
  // The front page opens a case as a popup and pushes /case/<id>/ as its address. If this page is a reload of that entry,
  // Back can change the address (to /) while this document stays: reload then, so the address and the page agree.
  var here = location.pathname;
  addEventListener('popstate', function () { if (location.pathname !== here) location.reload(); });
})();
</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
${robots ? `<meta name="robots" content="${robots}" />\n` : ''}<meta name="author" content="${OWNER}" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">
<link rel="icon" href="/favicon-96.png" sizes="96x96" type="image/png">
<link rel="icon" href="/favicon-192.png" sizes="192x192" type="image/png">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="${ogType}" />
<meta property="og:site_name" content="The Daily Dev" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:image" content="${ogUrl}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${esc(ogAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${ogUrl}" />
<meta name="twitter:image:alt" content="${esc(ogAlt)}" />
${ld}
${PRELOAD.map((f) => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<style>
${siteFontFaces()}
${BODY_FACES}
${TOKENS}
${CSS}
</style>
<script data-goatcounter="${GOATCOUNTER}" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<a class="cp-skip" href="#main">${esc(c.skip)}</a>
<div class="cp-desk">
<div class="cp-sheet${bodyClass ? ` ${bodyClass}` : ''}">
<div class="cp-bar">
<p class="cp-strip">${esc(t.strip)}</p>
<div class="cp-actions">
<a class="cp-btn cp-btn--bar" href="/#contact">${esc(c.barCta)}</a>
<button type="button" class="cp-tog" data-ed-theme onclick="edToggleTheme()" aria-label="${esc(c.themeToNight)}"><span class="cp-tt-night">${esc(c.themeNight)}</span><span class="cp-tt-day">${esc(c.themeDay)}</span></button>
</div>
</div>
<a class="cp-mast" href="/" aria-label="${esc(c.mastLabel)}">The Daily Dev</a>
<nav class="cp-crumbs" aria-label="${esc(c.breadcrumbLabel)}"><ol>
${crumbs}
</ol></nav>
<main id="main" class="cp-paper" tabindex="-1">
${main}
</main>
<footer class="cp-foot"><nav aria-label="Site"><ul>
<li><a href="/">${esc(c.frontLink)}</a></li>
<li><a href="${HUB_PATH}">${esc(c.hubLink)}</a></li>
<li><a href="/#contact">${esc(c.contactLink)}</a></li>
</ul></nav></footer>
</div>
</div>
<script>edThemeLabels()</script>
</body>
</html>
`;
}

const crumbItems = (c, last) =>
  [
    `<li><a href="/">${esc(c.crumbHome)}</a></li>`,
    last ? `<li><a href="${HUB_PATH}">${esc(c.crumbHub)}</a></li>` : `<li aria-current="page">${esc(c.crumbHub)}</li>`,
    last ? `<li aria-current="page">${esc(last)}</li>` : '',
  ]
    .filter(Boolean)
    .join('\n');

const breadcrumbLd = (c, last) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: c.crumbHome, item: `${SITE}/` },
    last
      ? { '@type': 'ListItem', position: 2, name: c.crumbHub, item: `${SITE}${HUB_PATH}` }
      : { '@type': 'ListItem', position: 2, name: c.crumbHub },
    ...(last ? [{ '@type': 'ListItem', position: 3, name: last.name, item: last.url }] : []),
  ],
});

// ---------------------------------------------------------------- one case

const external = (href, label, name, newTab) =>
  `<a class="cp-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} \u2197<span class="cp-sr"> for ${esc(name)} ${esc(newTab)}</span></a>`;

const textBlock = (text, { drop = false, cols = false } = {}) =>
  `<div class="cp-text${cols ? ' cp-text--cols' : ''}">` +
  paragraphs(text)
    .map((para, i) => `<p${drop && i === 0 && para.length >= 140 ? ' class="cp-drop"' : ''}>${esc(para)}</p>`)
    .join('') +
  `</div>`;

const section = (id, title, inner) =>
  `<section class="cp-sec" aria-labelledby="${id}"><h2 id="${id}" class="cp-label">${esc(title)}</h2>${inner}</section>`;

export function renderCasePage(p, data, { hasOg = hasOgFile } = {}) {
  const { projects, casePage: c, caseArticle: t, projectKindLabel, letters = [] } = data;
  const full = layoutOf(p) === 'full';
  const body = p.built ?? p.summary;
  const deck = p.deck ?? (p.built ? p.summary : undefined);
  const dropOn = full ? 'built' : p.brief ? 'brief' : body ? 'built' : 'result';
  const hasHighlights = p.highlights?.length > 0;
  const showNumbers = p.figures?.length > 0;
  const kindRow = p.kind === 'client' ? null : p.kind ? projectKindLabel[p.kind] : null;
  const letter = letters.find((l) => l.projectId === p.id && l.quote && l.author);
  const lead = caseLead(p);
  const i = projects.findIndex((x) => x.id === p.id);
  const next = projects[(i + 1) % projects.length];
  const more = indexableCases(projects).filter((x) => x.id !== p.id);
  const url = caseUrl(p.id);
  const description = caseDescription(p);
  const og = hasOg(p.id)
    ? { url: `${SITE}/images/og/${p.id}.jpg`, alt: `The Daily Dev: “${p.headline ?? lead}”. ${lead}, a case study by ${OWNER}.` }
    : null;

  // ---- head of the story
  const head =
    `<header>\n<p class="cp-kicker">${esc(p.kicker)}</p>\n<h1 class="cp-title">${esc(lead)}</h1>\n` +
    (p.headline && !sameText(p.headline, lead) && !sameText(p.headline, p.title)
      ? `<p class="cp-headline">${esc(p.headline)}</p>\n`
      : '') +
    (deck ? `<p class="cp-deck">${esc(deck)}</p>\n` : '') +
    `<p class="cp-byline"><span>${esc(t.by)}</span>${p.role ? `<span>${esc(p.role)}</span>` : ''}${p.year ? `<span>${esc(p.year)}</span>` : ''}</p>\n</header>`;

  // ---- picture (a project without one prints no hero, like the popup)
  const hero = p.image
    ? `<figure class="cp-hero${p.image.illustration ? ' cp-hero--illustration' : ''}">` +
      `<div class="cp-halftone"><img src="${esc(p.image.src)}"${p.image.srcSet ? ` srcset="${esc(p.image.srcSet)}" sizes="(min-width: 960px) 848px, calc(100vw - 36px)"` : ''} ` +
      `alt="${esc(p.image.alt)}" width="${p.image.width ?? 1240}" height="${p.image.height ?? 571}" fetchpriority="high" decoding="async"></div>` +
      `<figcaption class="cp-fig">${p.image.illustration ? esc(t.illustrationCaption) : `${esc(t.figLabel)} \u2014 ${esc(p.title)}`}</figcaption></figure>`
    : '';

  // ---- sections
  const sections = [];
  if (p.brief) sections.push(section('cp-brief', t.briefTitle, textBlock(p.brief, { drop: dropOn === 'brief' })));
  if (body) {
    sections.push(
      section(
        'cp-built',
        t.builtTitle,
        textBlock(body, { drop: dropOn === 'built', cols: full && !hasHighlights }) +
          (hasHighlights
            ? `<h3 class="cp-sublabel">${esc(p.highlightsTitle ?? t.highlightsTitle)}</h3><ul class="cp-bullets">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`
            : '') +
          (p.infra ? `<p class="cp-infra">${esc(p.infra)}</p>` : '')
      )
    );
  }
  if (p.result || showNumbers) {
    sections.push(
      section(
        'cp-result',
        t.resultTitle,
        (p.result ? textBlock(p.result, { drop: dropOn === 'result' }) : '') +
          (showNumbers
            ? `<div class="cp-numbers"><h3>${esc(t.numbersTitle)}</h3><ul>${p.figures
                .map((f) => `<li><span class="cp-num-v">${esc(f.value)}</span><span class="cp-num-l">${esc(f.label)}</span></li>`)
                .join('')}</ul></div>`
            : '')
      )
    );
  }

  // ---- the facts
  const fact = (dt, dd) => `<div><dt>${esc(dt)}</dt><dd>${dd}</dd></div>`;
  const links = [
    p.liveUrl ? external(p.liveUrl, t.liveLabel, p.title, c.newTab) : '',
    p.repoUrl ? external(p.repoUrl, t.repoLabel, p.title, c.newTab) : '',
    ...(p.repos ?? []).map((r) => external(r.url, r.label, `${p.title} (${r.label})`, c.newTab)),
  ].filter(Boolean);
  const facts = [
    p.kind === 'client' && p.client ? fact('Client', esc(p.client)) : '',
    kindRow ? fact('Project', esc(kindRow + (p.kindDetail ? ` \u00B7 ${p.kindDetail}` : ''))) : '',
    p.status ? fact('Status', esc(p.status)) : '',
    p.role ? fact('Role', esc(p.role)) : '',
    p.timeline ? fact('Timeline', esc(p.timeline)) : '',
    p.stack.length ? fact('Stack', `<ul class="cp-tags">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`) : '',
    links.length ? fact('Links', `<span class="cp-links">${links.join('')}</span>`) : '',
  ].filter(Boolean);
  const side =
    `<aside aria-labelledby="cp-facts"><div class="cp-facts"><h2 id="cp-facts" class="cp-label">${esc(t.factsTitle)}</h2><dl>${facts.join('')}</dl></div>` +
    (letter
      ? `<blockquote class="cp-quote"><p>\u201C${esc(letter.quote)}\u201D</p><footer>\u2014 ${esc(letter.author)}${letter.role ? `, ${esc(letter.role)}` : ''}${letter.company ? `, ${esc(letter.company)}` : ''}</footer></blockquote>`
      : '') +
    `</aside>`;

  // ---- end of the story
  const end =
    `<footer class="cp-end"><p class="cp-end-title">${esc(t.ctaTitle)}</p>` +
    `<a class="cp-btn" href="/#contact">${esc(t.ctaButton)}</a>` +
    `<a class="cp-next" href="${casePath(next.id)}"><span class="cp-next-lead">${esc(c.nextLead)}</span> ${esc(next.title)} \u2192</a>` +
    `<a class="cp-next" href="/#work">${esc(c.boardLink)}</a></footer>`;

  const moreNav = more.length
    ? `<nav class="cp-more" aria-labelledby="cp-more"><h2 id="cp-more" class="cp-label">${esc(c.moreTitle)}</h2><ul>${more
        .map((x) => `<li><a href="${casePath(x.id)}"><p class="cp-kicker">${esc(x.kicker)}</p><span>${esc(caseLead(x))}</span></a></li>`)
        .join('')}</ul></nav>`
    : '';

  const main =
    `<article>\n${head}\n${hero}\n<div class="cp-grid"><div class="cp-main">${sections.join('\n')}</div>${side}</div>\n${end}\n</article>\n${moreNav}`;

  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${url}#work`,
        url,
        mainEntityOfPage: url,
        name: lead,
        description,
        image: og?.url ?? DEFAULT_OG.url,
        inLanguage: 'en',
        creator: { '@type': 'Person', '@id': PERSON_ID, name: OWNER, url: `${SITE}/` },
        isPartOf: { '@type': 'WebSite', url: `${SITE}/` },
        ...(p.stack.length ? { keywords: p.stack.join(', ') } : {}),
      },
      breadcrumbLd(c, { name: lead, url }),
    ],
  });

  return page({
    title: caseTitle(p),
    description,
    canonical: url,
    robots: p.indexable ? '' : 'noindex, follow',
    ogType: 'article',
    og,
    bodyClass: `cp--${full ? 'full' : 'compact'}`,
    ld,
    crumbs: crumbItems(c, lead),
    main,
    data,
  });
}

// ---------------------------------------------------------------- the hub

export function renderHubPage(data, { hasOg = hasOgFile } = {}) {
  const { projects, casePage: c, caseHub: h } = data;
  const cases = indexableCases(projects);
  const url = `${SITE}${HUB_PATH}`;
  const cards = cases
    .map((p) => {
      const meta = [p.role, p.year].filter(Boolean).join(' \u00B7 ');
      return (
        `<li class="cp-card"><p class="cp-kicker">${esc(p.kicker)}</p>` +
        `<h2 class="cp-card-title"><a href="${casePath(p.id)}">${esc(caseLead(p))}</a></h2>` +
        `<p class="cp-card-text">${esc(p.deck ?? p.summary)}</p>` +
        (meta ? `<p class="cp-card-meta">${esc(meta)}</p>` : '') +
        (p.stack.length ? `<ul class="cp-tags">${p.stack.slice(0, 4).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '') +
        `</li>`
      );
    })
    .join('\n');
  const main =
    `<header>\n<p class="cp-kicker">${esc(h.kicker)}</p>\n<h1 class="cp-title">${esc(h.heading)}</h1>\n<p class="cp-intro">${esc(h.intro)}</p>\n</header>\n` +
    (cases.length ? `<ul class="cp-cards">\n${cards}\n</ul>` : '') +
    `\n<div class="cp-end"><a class="cp-next" href="/#work">${esc(c.boardLink)}</a></div>`;
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: h.title,
        description: h.description,
        inLanguage: 'en',
        isPartOf: { '@type': 'WebSite', url: `${SITE}/` },
        about: { '@type': 'Person', '@id': PERSON_ID, name: OWNER, url: `${SITE}/` },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: cases.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: caseUrl(p.id), name: caseLead(p) })),
        },
      },
      breadcrumbLd(c, null),
    ],
  });
  return page({
    title: hubTitle(h),
    description: h.description,
    canonical: url,
    robots: '',
    ogType: 'website',
    og: hasOg(HUB_OG_ID)
      ? { url: `${SITE}/images/og/${HUB_OG_ID}.jpg`, alt: `The Daily Dev, Special Supplement: ${h.heading}. The case studies by ${OWNER}, headline by headline.` }
      : null,
    ld,
    crumbs: crumbItems(c, null),
    main,
    data,
  });
}

// ---------------------------------------------------------------- sitemap, and everything at once

export function renderSitemap(data, lastmod) {
  const urls = [`${SITE}/`, `${SITE}${HUB_PATH}`, ...indexableCases(data.projects).map((p) => caseUrl(p.id))];
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`).join('\n') +
    `\n</urlset>\n`
  );
}

/** Every generated file: served path (no leading slash) -> contents. */
export function renderAll(data, { lastmod = new Date().toISOString().slice(0, 10), hasOg } = {}) {
  const files = new Map();
  files.set(`${HUB_PATH.slice(1)}index.html`, renderHubPage(data, { hasOg }));
  for (const p of data.projects) files.set(`${casePath(p.id).slice(1)}index.html`, renderCasePage(p, data, { hasOg }));
  files.set('sitemap.xml', renderSitemap(data, lastmod));
  return files;
}
