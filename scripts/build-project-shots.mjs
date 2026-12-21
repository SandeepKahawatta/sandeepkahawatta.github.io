/**
 * Project pictures: source images -> public/images/projects/<id>/<id>-<width>.webp
 *
 *   npm run shots
 *
 * Two kinds of input:
 *  - REAL screenshots, placed by hand in project-shots-src/<id>.png (git-ignored). Cropped here (e.g. the
 *    LMS capture's dark top bar showed a home address and phone number) and written at 1440w + 720w.
 *  - Concept ILLUSTRATIONS (AI images kept in src/assets/projects/, never edited): copied out at their
 *    own width + 720w, with any other company's name painted over in the OUTPUT only.
 *
 * The page never imports these: content/edition.ts points at the public URLs (srcSet 720w / 1440w).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const out = (id, w) => path.join(root, 'public', 'images', 'projects', id, `${id}-${w}.webp`);
const QUALITY = 82;

// px trimmed from each edge: 2px drops the thin browser-window frame of the captures
const EDGE = { left: 2, right: 2, bottom: 2 };

const REAL = [
  // The dark top bar (55px) carries a home address, an email and a phone number: cropped off
  { id: 'lms', crop: { ...EDGE, top: 55 } },
  { id: 'getrides', crop: { ...EDGE, top: 2 } },
  { id: 'elber', crop: { ...EDGE, top: 2 } },
];

/**
 * Paint over text: a rotated, feathered patch in the surrounding colour (sampled next to the text).
 * `box` = where to sample the colour; `rect` = the patch: centre, size and angle (degrees).
 */
const ILLUSTRATIONS = [
  {
    id: 'ceylon-herb-care',
    file: 'ceylon-herb-care.webp',
    // "Gaia's Garden: Organic Herbal Goods" on the shop mock-up's header band
    patches: [{ sample: { left: 580, top: 96, width: 30, height: 30 }, cx: 705, cy: 112, w: 200, h: 62, angle: 0 }],
  },
  {
    id: 'finance-tracker',
    file: 'finance-tracker.webp',
    patches: [],
  },
  {
    // Not an illustration: the real dashboard UI of the research project, copied out the same way (no patches)
    // so that the case page (a static file) and the AI Desk can point at a public URL.
    id: 'traffic-research',
    file: 'traffic-research.webp',
    patches: [],
  },
  {
    id: 'minimed',
    file: 'minimed.webp',
    // "VaccineTrack" on the tilted header of the phone mock-up
    patches: [{ sample: { left: 290, top: 196, width: 14, height: 12 }, cx: 398, cy: 203, w: 210, h: 56, angle: -19 }],
  },
];

const mean = async (img, box) => {
  const { data } = await img.clone().extract(box).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = data.length / 3;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < data.length; i += 3) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
  return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
};

const write = async (img, id, width, srcWidth) => {
  fs.mkdirSync(path.dirname(out(id, width)), { recursive: true });
  const w = Math.min(width, srcWidth);
  const info = await img.clone().resize({ width: w }).webp({ quality: QUALITY }).toFile(out(id, width));
  console.log(`${id}-${width}.webp  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} kB`);
};

for (const { id, crop } of REAL) {
  const src = path.join(root, 'project-shots-src', `${id}.png`);
  if (!fs.existsSync(src)) { console.warn(`skip ${id}: ${src} not found`); continue; }
  const meta = await sharp(src).metadata();
  const area = { left: crop.left, top: crop.top, width: meta.width - crop.left - crop.right, height: meta.height - crop.top - crop.bottom };
  const buf = await sharp(src).extract(area).toBuffer();
  const img = sharp(buf);
  for (const w of [1440, 720]) await write(img, id, w, area.width);
}

for (const { id, file, patches } of ILLUSTRATIONS) {
  const src = path.join(root, 'src', 'assets', 'projects', file);
  let img = sharp(src);
  const meta = await img.metadata();
  if (patches.length) {
    const layers = [];
    for (const p of patches) {
      const fill = await mean(img, p.sample);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}">` +
        `<defs><filter id="f" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>` +
        `<rect x="${p.cx - p.w / 2}" y="${p.cy - p.h / 2}" width="${p.w}" height="${p.h}" rx="10" fill="${fill}" filter="url(#f)" transform="rotate(${p.angle} ${p.cx} ${p.cy})"/></svg>`;
      layers.push({ input: Buffer.from(svg), top: 0, left: 0 });
    }
    img = sharp(await img.composite(layers).toBuffer());
  }
  for (const w of [meta.width, 720]) await write(img, id, w, meta.width);
}
