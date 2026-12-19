/**
 * Image optimizer for src/assets.
 *
 *   npm run images
 *
 * - src/assets/projects/*.webp: any image wider than MAX_PROJECT_W (about 2x the widest slot
 *   it is shown in, 618 CSS px on the 1440 layout) is resized down. Images already small
 *   enough are left untouched: re-encoding a lossy WebP only costs quality.
 * - src/assets/my/profile.jpg -> profile.webp (same pixels: the 671w source is already
 *   below 2x of its 340 CSS px slot, so it is never upscaled or cropped).
 *
 * Idempotent: running it twice changes nothing the second time.
 */
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_PROJECT_W = 1240;
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

const projectsDir = path.join(root, 'src', 'assets', 'projects');
for (const name of (await readdir(projectsDir)).filter((f) => f.endsWith('.webp'))) {
  const file = path.join(projectsDir, name);
  const buf = await readFile(file);
  const { width } = await sharp(buf).metadata();
  if (width <= MAX_PROJECT_W) {
    console.log(`keep    ${name} (${width}w, ${kb(buf.length)})`);
    continue;
  }
  const out = await sharp(buf).resize({ width: MAX_PROJECT_W, withoutEnlargement: true }).webp({ quality: 80, effort: 6 }).toBuffer();
  await writeFile(file, out);
  console.log(`resized ${name} ${width}w ${kb(buf.length)} -> ${MAX_PROJECT_W}w ${kb(out.length)}`);
}

const jpg = path.join(root, 'src', 'assets', 'my', 'profile.jpg');
const webp = path.join(root, 'src', 'assets', 'my', 'profile.webp');
try {
  await stat(jpg);
  const out = await sharp(jpg).webp({ quality: 82, effort: 6 }).toBuffer();
  await writeFile(webp, out);
  console.log(`webp    profile.jpg ${kb((await stat(jpg)).size)} -> profile.webp ${kb(out.length)}`);
} catch {
  console.log('skip    profile.jpg (already converted)');
}
