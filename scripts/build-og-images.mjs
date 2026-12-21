/**
 * Share images (Open Graph / Twitter card), 1200x630 JPG, one per page that has its own:
 *
 *   npm run og
 *
 *   public/images/og/case.jpg              the hub, /case/ (typographic: the four case headlines)
 *   public/images/og/<id>.jpg              every indexable case (kicker, headline, deck, the project picture as a halftone)
 *
 * Run locally; the JPGs are committed and CI does not regenerate them (satori and resvg are dev-only). All text comes from
 * src/content/edition-below.ts, so nothing is typed twice. Cases with `indexable: false` get no file and keep the site image.
 *
 * Drawn in the Day colours of the site (paper, ink, red-text, muted) with the site's own fonts. satori reads TTF/OTF/WOFF
 * but not WOFF2, and the site's Playfair / Source Serif / Newsreader are variable, so each face is pinned to one weight
 * and converted to plain sfnt with subset-font on the fly (nothing is written to the repo for it).
 *
 * The picture is a real halftone (dots that grow with the darkness of the screenshot), drawn as an SVG and rasterised with
 * resvg. The JPEG quality steps down until the file is under MAX_KB; the script stops with an error if it never gets there.
 *
 * Also writes a 500px-wide preview of each image (what LinkedIn / WhatsApp show) to the folder given as --previews <dir>.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import { loadAll } from './load-content.mjs';
import { OWNER, SITE, caseLead, indexableCases } from './case-page.mjs';

const root = path.resolve(import.meta.dirname, '..');
const OUT = path.join(root, 'public', 'images', 'og');
const W = 1200;
const H = 630;
const MAX_KB = 300;
const PIC_W = 420; // the picture panel (frame included)
const PIC_H = 372;

// Day tokens (CLAUDE.md)
const PAPER = '#FBFAF7';
const INK = '#111111';
const RED = '#C70A13';
const MUTED = '#4F4A43';
const RULE = '#C9C2B4';

const previewsAt = process.argv.includes('--previews') ? process.argv[process.argv.indexOf('--previews') + 1] : null;

const { below } = await loadAll();
const cases = indexableCases(below.projects);

// ---------------------------------------------------------------- fonts

const pub = (f) => readFileSync(path.join(root, 'public', 'fonts', f));
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const EXTRA = '\u00B7\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u2197';
const GLYPHS = ASCII + EXTRA;

async function face(name, file, weight, style, axes) {
  const data = await subsetFont(pub(file), GLYPHS, {
    targetFormat: 'sfnt',
    ...(axes ? { variationAxes: axes } : {}),
  });
  return { name, data, weight, style };
}

const fonts = [
  await face('Playfair Display', 'playfair-display.woff2', 900, 'normal', { wght: 900 }),
  await face('Playfair Display', 'playfair-display.woff2', 700, 'normal', { wght: 700 }),
  await face('Source Serif 4', 'source-serif-4.woff2', 400, 'normal', { wght: 400 }),
  await face('Courier Prime', 'courier-prime-700.woff2', 700, 'normal'),
  await face('Courier Prime', 'courier-prime-400.woff2', 400, 'normal'),
  // The masthead's own face (a subset of "The Daily Dev"; the site draws it at 900, the font tops out at 800)
  await face('Newsreader', 'newsreader-masthead.woff2', 800, 'normal', { wght: 800 }),
];

// ---------------------------------------------------------------- the halftone

/** A screenshot as black dots on paper: dot area follows the darkness of each cell. Returns a PNG data URI. */
async function halftone(file, w, h) {
  const CELL = 5;
  const cols = Math.ceil(w / CELL);
  const rows = Math.ceil(h / CELL);
  const { data } = await sharp(path.join(root, file))
    .resize(cols, rows, { fit: 'cover', position: 'top' })
    .grayscale()
    .normalise({ lower: 2, upper: 98 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  // A dark screenshot would print as a black slab: lift its average to a mid-tone (gamma), keeping the structure
  let sum = 0;
  for (const v of data) sum += v;
  const mean = Math.min(0.99, Math.max(0.01, sum / data.length / 255));
  const gamma = mean < 0.62 ? Math.max(0.3, Math.log(0.62) / Math.log(mean)) : 1;
  let dots = '';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dark = 1 - (data[y * cols + x] / 255) ** gamma;
      const r = CELL * 0.6 * Math.sqrt(dark);
      if (r > 0.45) dots += `<circle cx="${(x + 0.5) * CELL}" cy="${(y + 0.5) * CELL}" r="${r.toFixed(2)}"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${PAPER}"/><g fill="${INK}">${dots}</g></svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
  return `data:image/png;base64,${png.toString('base64')}`;
}

// ---------------------------------------------------------------- the layout (satori element trees)

const h = (type, style, children) => ({ type, props: { style: { display: 'flex', ...style }, children } });
const text = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

const masthead = () =>
  h('div', { alignItems: 'baseline', justifyContent: 'space-between', width: '100%', borderBottom: `3px double ${INK}`, paddingBottom: 12 }, [
    text({ fontFamily: 'Newsreader', fontWeight: 800, fontSize: 46, lineHeight: 1, letterSpacing: -2, color: INK }, 'The Daily Dev'),
    text({ fontFamily: 'Courier Prime', fontWeight: 700, fontSize: 20, letterSpacing: 3, textTransform: 'uppercase', color: MUTED }, 'Client Edition'),
  ]);

const footer = () =>
  h('div', { width: '100%', borderTop: `2px solid ${INK}`, paddingTop: 14, justifyContent: 'space-between', alignItems: 'center' }, [
    text({ fontFamily: 'Courier Prime', fontWeight: 700, fontSize: 24, color: INK }, `${OWNER} \u00B7 ${SITE.replace('https://', '')}`),
  ]);

const frame = (middle) =>
  h('div', { boxSizing: 'border-box', width: W, height: H, background: PAPER, color: INK, flexDirection: 'column', padding: '34px 56px 30px', justifyContent: 'space-between' }, [
    masthead(),
    middle,
    footer(),
  ]);

const kicker = (s) =>
  text({ fontFamily: 'Courier Prime', fontWeight: 700, fontSize: 26, letterSpacing: 3, textTransform: 'uppercase', color: RED }, s);

function caseLayout(p, picture) {
  const long = p.headline.length > 48;
  return frame(
    h('div', { flex: 1, alignItems: 'center', gap: 44, marginTop: 6 }, [
      h('div', { flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 18 }, [
        kicker(p.kicker),
        text({ fontFamily: 'Playfair Display', fontWeight: 900, fontSize: long ? 54 : 62, lineHeight: 1.08, letterSpacing: -1, textWrap: 'balance' }, p.headline),
        text({ fontFamily: 'Source Serif 4', fontWeight: 400, fontSize: 28, lineHeight: 1.3, color: MUTED }, p.deck ?? p.summary),
      ]),
      h('div', { boxSizing: 'border-box', width: PIC_W, height: PIC_H, border: `3px solid ${INK}`, flexShrink: 0, overflow: 'hidden' }, [
        { type: 'img', props: { src: picture, width: PIC_W - 6, height: PIC_H - 6, style: { width: PIC_W - 6, height: PIC_H - 6 } } },
      ]),
    ])
  );
}

function hubLayout(hub, list) {
  const kick = hub.kicker.split('\u00B7').pop().trim();
  return frame(
    h('div', { flex: 1, flexDirection: 'column', justifyContent: 'center', marginTop: 4 }, [
      kicker(kick),
      text({ fontFamily: 'Playfair Display', fontWeight: 900, fontSize: 92, lineHeight: 1.05, letterSpacing: -2, marginTop: 4, marginBottom: 14 }, hub.heading),
      h(
        'div',
        { flexDirection: 'column', borderTop: `2px solid ${INK}` },
        list.map((p, i) =>
          h('div', { alignItems: 'center', gap: 20, borderBottom: `1px solid ${RULE}`, padding: '9px 0', width: '100%' }, [
            text({ fontFamily: 'Courier Prime', fontWeight: 700, fontSize: 24, color: RED, flexShrink: 0 }, String(i + 1).padStart(2, '0')),
            text(
              { fontFamily: 'Playfair Display', fontWeight: 700, fontSize: 31, lineHeight: 1.2, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
              p.headline
            ),
          ])
        )
      ),
    ])
  );
}

// ---------------------------------------------------------------- render

async function toJpeg(tree, name) {
  const svg = await satori(tree, { width: W, height: H, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
  let jpg;
  for (let q = 88; q >= 55; q -= 3) {
    jpg = await sharp(png).jpeg({ quality: q, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
    if (jpg.length <= MAX_KB * 1000) break;
  }
  if (jpg.length > MAX_KB * 1000) throw new Error(`${name}.jpg is ${(jpg.length / 1000).toFixed(0)} kB (max ${MAX_KB})`);
  const meta = await sharp(jpg).metadata();
  if (meta.width !== W || meta.height !== H) throw new Error(`${name}.jpg is ${meta.width}x${meta.height}`);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, `${name}.jpg`), jpg);
  if (previewsAt) {
    mkdirSync(previewsAt, { recursive: true });
    await sharp(jpg).resize(500).jpeg({ quality: 85 }).toFile(path.join(previewsAt, `${name}-500.jpg`));
  }
  console.log(`og/${name}.jpg  ${(jpg.length / 1000).toFixed(0)} kB`);
}

await toJpeg(hubLayout(below.caseHub, cases), 'case');

for (const p of cases) {
  if (!p.image?.src) throw new Error(`${p.id}: no image to halftone`);
  const biggest = p.image.srcSet.split(',').map((s) => s.trim().split(' ')[0]).at(-1);
  const picture = await halftone(`public${biggest}`, PIC_W - 6, PIC_H - 6);
  await toJpeg(caseLayout({ ...p, headline: p.headline ?? caseLead(p) }, picture), p.id);
}
