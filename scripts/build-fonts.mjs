/**
 * npm run fonts: subsets every web font to the characters the site actually uses (woff2 only).
 *
 *   fonts-src/*.woff2   the full Latin files (Google Fonts subsets, SIL OFL): the ORIGINALS, never edited
 *   public/fonts/*.woff2  what the site serves: regenerated here from the originals
 *
 * Which characters: Basic Latin (U+20-7E) and Latin-1 (U+A0-FF) always (names and messages typed into the contact
 * form are set in these fonts), plus every other character that appears in the site's source: src/, index.html,
 * scripts/edition-shell.mjs and public/404.html, including \uXXXX escapes and HTML entities. Run it again whenever
 * the content gains a new symbol (an arrow, a currency sign, a quote style...): the report lists the extras it found.
 *
 * Two files are tiny special subsets with a unicode-range (the masthead title and the ticker label, 6-7 kB). They are
 * built from content/edition.ts (brand.name, tickerLabel), and their unicode-range lines in src/fonts.css are
 * rewritten to match, so changing the brand name needs nothing but this command.
 *
 * Source-only originals (never served): `inter.woff2` exists in fonts-src only to cut the ticker label from.
 * src/lib/fontRanges.js is generated too: the unicode-range of the full Newsreader WITHOUT the masthead glyphs, so
 * that the full face (added late, with the FontFace API: lib/boot.js) does not take them over from the masthead
 * subset (a face added by script ranks after every @font-face rule, and the last face wins a code point).
 *
 * Variable axes are kept whole: the files render exactly as before, only without the glyphs the site never prints.
 */
import { readFileSync, readdirSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import { transform } from 'esbuild';
import subsetFont from 'subset-font';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'fonts-src');
const OUT = join(root, 'public', 'fonts');
const FONTS_CSS = join(root, 'src', 'fonts.css');
const RANGES_JS = join(root, 'src', 'lib', 'fontRanges.js');
/** In fonts-src only to cut a special subset from: not served. */
const SOURCE_ONLY = new Set(['inter.woff2']);

/** The two special subsets: output file -> the full file it is cut from, and the text it must print. */
const SPECIAL = {
  'newsreader-masthead.woff2': { from: 'newsreader.woff2', text: (c) => c.brand.name },
  'inter-ticker.woff2': { from: 'inter.woff2', text: (c) => `${c.tickerLabel} ${c.tickerLabel.toUpperCase()}` },
};

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0', mdash: '\u2014', ndash: '\u2013', middot: '\u00B7',
  hellip: '\u2026', rarr: '\u2192', larr: '\u2190', darr: '\u2193', uarr: '\u2191', rsquo: '\u2019', lsquo: '\u2018',
  rdquo: '\u201D', ldquo: '\u201C', bull: '\u2022', times: '\u00D7', copy: '\u00A9', minus: '\u2212',
};

/** The text of a source file with escapes and entities turned into the characters they print. */
const decode = (text) =>
  text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/** edition.ts, loaded the same way vite.config.js loads it (image imports stubbed out). */
const loadContent = async () => {
  const source = readFileSync(join(root, 'src/content/edition.ts'), 'utf8').replace(/^import (\w+) from '[^']+';?$/gm, "const $1 = '';");
  const { code } = await transform(source, { loader: 'ts' });
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
};

const sources = [
  ...walk(join(root, 'src')).filter((f) => ['.js', '.jsx', '.ts', '.tsx', '.css'].includes(extname(f))),
  join(root, 'index.html'),
  join(root, 'scripts/edition-shell.mjs'),
  join(root, 'public/404.html'),
];
const used = new Set();
for (const file of sources) for (const ch of decode(readFileSync(file, 'utf8'))) used.add(ch.codePointAt(0));

const base = new Set();
for (let c = 0x20; c <= 0x7e; c++) base.add(c);
for (let c = 0xa0; c <= 0xff; c++) base.add(c);
const extras = [...used].filter((c) => c > 0x7f && !base.has(c) && c !== 0xfeff).sort((a, b) => a - b);
const codepoints = [...new Set([...base, ...extras])].sort((a, b) => a - b);
const text = String.fromCodePoint(...codepoints);

const content = await loadContent();
const rangeOf = (s) => [...new Set([...s].map((ch) => ch.codePointAt(0)))].sort((a, b) => a - b).map((c) => `U+${c.toString(16).toUpperCase()}`).join(',');

mkdirSync(OUT, { recursive: true });
const rows = [];
let before = 0;
let after = 0;
for (const name of readdirSync(SRC).filter((f) => f.endsWith('.woff2') && !SOURCE_ONLY.has(f)).sort()) {
  const input = readFileSync(join(SRC, name));
  const special = SPECIAL[name];
  const out = await subsetFont(input, special ? special.text(content) : text, { targetFormat: 'woff2' });
  writeFileSync(join(OUT, name), out);
  rows.push({ file: name, original_kB: +(input.length / 1024).toFixed(1), subset_kB: +(out.length / 1024).toFixed(1), saved: `${Math.round((1 - out.length / input.length) * 100)}%` });
  before += input.length;
  after += out.length;
}
// The special subsets are cut from the full files, so they come from the originals too (they have no file of their own in fonts-src)
for (const [name, spec] of Object.entries(SPECIAL)) {
  const input = readFileSync(join(SRC, spec.from));
  const s = spec.text(content);
  const out = await subsetFont(input, s, { targetFormat: 'woff2' });
  writeFileSync(join(OUT, name), out);
  rows.push({ file: name, original_kB: +(input.length / 1024).toFixed(1), subset_kB: +(out.length / 1024).toFixed(1), saved: `${Math.round((1 - out.length / input.length) * 100)}%` });
  before += input.length;
  after += out.length;
  // keep the unicode-range in src/fonts.css in step with the glyphs the file really has
  let css = readFileSync(FONTS_CSS, 'utf8');
  const re = new RegExp(`(url\\("/fonts/${name.replace('.', '\\.')}"\\) format\\("woff2"\\); unicode-range: )[^;]+;`);
  if (!re.test(css)) throw new Error(`src/fonts.css: no unicode-range line for ${name}`);
  css = css.replace(re, `$1${rangeOf(s)};`);
  writeFileSync(FONTS_CSS, css);
}
// The full Newsreader's range: everything except the masthead's glyphs (see the header)
const mast = new Set([...SPECIAL['newsreader-masthead.woff2'].text(content)].map((ch) => ch.codePointAt(0)));
const rest = [];
for (let c = 0, from = -1; c <= 0x110000; c++) {
  const inside = c <= 0x10ffff && !mast.has(c);
  if (inside && from < 0) from = c;
  if (!inside && from >= 0) {
    const hex = (n) => n.toString(16).toUpperCase();
    rest.push(from === c - 1 ? `U+${hex(from)}` : `U+${hex(from)}-${hex(c - 1)}`);
    from = -1;
  }
}
writeFileSync(RANGES_JS, `/* Generated by scripts/build-fonts.mjs (npm run fonts). Do not edit. */\n/** unicode-range of the full Newsreader: every code point except the masthead's (those come from newsreader-masthead.woff2). */\nexport const NEWSREADER_REST = '${rest.join(',')}';\n`);
console.table(rows);
console.log(`\n${codepoints.length} characters kept: Basic Latin, Latin-1 and ${extras.length} used symbols: ${extras.map((c) => `${String.fromCodePoint(c)} U+${c.toString(16).toUpperCase()}`).join('  ')}`);
console.log(`total ${(before / 1024).toFixed(0)} kB -> ${(after / 1024).toFixed(0)} kB (${Math.round((1 - after / before) * 100)}% smaller)`);
