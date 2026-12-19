/**
 * Builds the Press Run scroll frames from the gitignored source folder.
 *
 *   npm run frames
 *
 * Reads press-frames-src/ezgif-frame-001.jpg … and writes WebP sets to public/images/press-run/:
 *   desktop/frame-001.webp …  every 2nd source frame, q80 + sharpen, <= 12 MB
 *   mobile/frame-001.webp …   every 3rd source frame, 640w, q70 + sharpen, <= 3 MB
 *   poster.webp               source frame 1
 *   still.webp                source frame 170 (the LIVE stamp)
 *   manifest.json             { desktop: { count }, mobile: { count } }
 *
 * Desktop width is the source width, capped at 1920: frames are never upscaled (the source
 * is 1280w, so desktop is 1280w; a 1920w source would give 1920w). A set over its byte
 * budget is rebuilt with quality lowered by 4 until it fits.
 * Pass --desktop-step=2 --mobile-step=3 to change a set's step.
 */
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'press-frames-src');
const OUT = path.join(root, 'public', 'images', 'press-run');

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split('=')[1]) : fallback;
};

const SHARPEN = { sigma: 0.6 };
const SETS = {
  desktop: { step: arg('desktop-step', 2), width: 0, quality: 80, budget: 12 * 1024 * 1024 },
  mobile: { step: arg('mobile-step', 3), width: 640, quality: 70, budget: 3 * 1024 * 1024 },
};
const STILL_FRAME = 170;
const MIN_QUALITY = 30;

const srcFile = (n) => path.join(SRC, `ezgif-frame-${String(n).padStart(3, '0')}.jpg`);
const pad = (n) => String(n).padStart(3, '0');
const kb = (b) => `${(b / 1024).toFixed(0)} KB`;

const sources = (await readdir(SRC)).filter((f) => /^ezgif-frame-\d+\.jpg$/.test(f));
if (!sources.length) throw new Error(`No source frames in ${SRC}`);
const total = sources.length;
const sourceWidth = (await sharp(srcFile(1)).metadata()).width;
SETS.desktop.width = Math.min(sourceWidth, 1920);
console.log(`source ${sourceWidth}w -> desktop ${SETS.desktop.width}w`);

const buildSet = async (name, { step, width, quality: startQuality, budget }) => {
  const dir = path.join(OUT, name);
  let quality = startQuality;
  for (;;) {
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    let count = 0;
    let bytes = 0;
    for (let n = 1; n <= total; n += step) {
      count += 1;
      const file = path.join(dir, `frame-${pad(count)}.webp`);
      await sharp(srcFile(n)).resize({ width, withoutEnlargement: true }).sharpen(SHARPEN).webp({ quality }).toFile(file);
      bytes += (await stat(file)).size;
    }
    console.log(`${name}: ${count} frames, q${quality}, ${kb(bytes)} (budget ${kb(budget)})`);
    if (bytes <= budget) return { count, bytes, quality };
    if (quality - 4 < MIN_QUALITY) throw new Error(`${name}: over budget even at q${quality}`);
    quality -= 4;
  }
};

await mkdir(OUT, { recursive: true });
const manifest = {};
const report = {};
for (const [name, cfg] of Object.entries(SETS)) {
  const { count, bytes, quality } = await buildSet(name, cfg);
  manifest[name] = { count };
  report[name] = { count, bytes, quality };
}

const still = (n, name) =>
  sharp(srcFile(n))
    .resize({ width: SETS.desktop.width, withoutEnlargement: true })
    .sharpen(SHARPEN)
    .webp({ quality: SETS.desktop.quality })
    .toFile(path.join(OUT, name));
await still(1, 'poster.webp');
await still(STILL_FRAME, 'still.webp');
await writeFile(path.join(OUT, 'manifest.json'), `${JSON.stringify(manifest)}\n`);

console.log('\nFinal sizes');
for (const [name, r] of Object.entries(report)) {
  console.log(`  ${name}: ${r.count} frames, ${kb(r.bytes)} (${(r.bytes / 1048576).toFixed(2)} MB), quality ${r.quality}`);
}
console.log(`  poster: ${kb((await stat(path.join(OUT, 'poster.webp'))).size)}`);
console.log(`  still:  ${kb((await stat(path.join(OUT, 'still.webp'))).size)}`);
