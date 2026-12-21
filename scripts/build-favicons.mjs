/**
 * Builds the raster icons from public/favicon.svg (the single source):
 *   public/favicon.ico          16x16 + 32x32 + 48x48 (PNG-encoded entries, supported by every current browser)
 *   public/favicon-48.png, favicon-96.png, favicon-192.png  square PNGs for Google results (multiples of 48)
 *   public/apple-touch-icon.png 180x180 (full bleed: iOS rounds the corners itself)
 * Run with `npm run favicons` after changing the SVG. The outputs are committed.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const pub = path.join(root, 'public');
const svg = fs.readFileSync(path.join(pub, 'favicon.svg'));

// Rasterise big once, then downscale with Lanczos: cleaner small sizes than rasterising the SVG at 16px
const master = await sharp(svg, { density: 576 }).resize(512, 512).png().toBuffer();
const png = (size) => sharp(master).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toBuffer();

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(sizes.length, 4);
const dir = Buffer.alloc(16 * sizes.length);
let offset = header.length + dir.length;
sizes.forEach((size, i) => {
  const e = i * 16;
  dir.writeUInt8(size, e); // width
  dir.writeUInt8(size, e + 1); // height
  dir.writeUInt8(0, e + 2); // palette colours
  dir.writeUInt8(0, e + 3);
  dir.writeUInt16LE(1, e + 4); // colour planes
  dir.writeUInt16LE(32, e + 6); // bits per pixel
  dir.writeUInt32LE(images[i].length, e + 8);
  dir.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
fs.writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([header, dir, ...images]));
fs.writeFileSync(path.join(pub, 'apple-touch-icon.png'), await png(180));
for (const size of [48, 96, 192]) fs.writeFileSync(path.join(pub, `favicon-${size}.png`), await png(size));
console.log('favicon.ico (16, 32, 48), favicon-48/96/192.png and apple-touch-icon.png (180) written to public/');
