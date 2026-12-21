/**
 * Loads the typed content files (src/content/*.ts) as plain modules, for the build-time HTML: the static shell
 * (edition-shell.mjs), the case pages and the sitemap (case-page.mjs), and `npm run check:cases`.
 *
 * Nothing here runs in the browser. The .ts files are compiled with the esbuild that ships inside Vite. Image
 * imports (`import profile from '../assets/x.webp'`) are stubbed with '' because only the text is needed;
 * edition-below.ts imports a value from ./edition, which is pointed at the compiled copy of that file.
 */
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { transformWithEsbuild } from 'vite';

const read = (file) => readFileSync(new URL(`../src/content/${file}`, import.meta.url), 'utf8');
const asModule = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const stubImages = (source) => source.replace(/^import (\w+) from '[^']+';?$/gm, "const $1 = '';");
const compile = async (file, source) => (await transformWithEsbuild(source, file, { loader: 'ts' })).code;

/** src/content/edition.ts: the front page, masthead, nav, contact. `email` is `contact.email`. */
export async function loadEdition() {
  const edition = await import(asModule(await compile('edition.ts', stubImages(read('edition.ts')))));
  return { ...edition, email: edition.contact.email };
}

/** Both content files: `{ edition, below }`. `below` is src/content/edition-below.ts (projects, caseArticle...). */
export async function loadAll() {
  const editionCode = await compile('edition.ts', stubImages(read('edition.ts')));
  const editionUrl = asModule(editionCode);
  const edition = await import(editionUrl);
  const belowSource = stubImages(read('edition-below.ts')).replace(/from '\.\/edition'/g, `from '${editionUrl}'`);
  const below = await import(asModule(await compile('edition-below.ts', belowSource)));
  return { edition: { ...edition, email: edition.contact.email }, below };
}
