// Run this last, after any change to the published files:   node projects/quiet-hours/tools/stamp.mjs
// Browsers and the cache in front of the site keep pictures and scripts for hours, so index.html asks for them by an
// address that ends in a mark of their contents (?v=...). This works the mark out again and checks that nothing is missing.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { SITE } from './page.mjs';

const files = ['js', 'art', 'fonts'].flatMap((folder) => readdirSync(join(SITE, folder)).map((name) => join(folder, name))).concat('icon.png', 'card.jpg').sort();
const hash = createHash('sha1');
for (const file of files) hash.update(readFileSync(join(SITE, file)));
const mark = '?v=' + hash.digest('hex').slice(0, 7);
for (const name of ['index.html', 'manifest.json']) {
  const file = join(SITE, name);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/\?v=[0-9a-f]+/g, mark));
}

globalThis.window = globalThis;
createRequire(import.meta.url)(join(SITE, 'js/art-index.js'));
const { sheets } = globalThis.QH.ART;
const listed = new Set(sheets.map(([name]) => join('art', name + '.webp')));
const pictures = new Set(files.filter((file) => file.startsWith('art')));
const page = readFileSync(join(SITE, 'index.html'), 'utf8');
const asked = [...page.matchAll(/(?:src|href)="([^":?#]+)(?=["?#])/g)].map(([, name]) => name);
const wrong = [
  ...[...listed].filter((file) => !pictures.has(file)).map((file) => `${file} is in the index but not there`),
  ...[...pictures].filter((file) => !listed.has(file)).map((file) => `${file} is there but not in the index`),
  ...asked.filter((name) => ![...files, 'manifest.json'].includes(name)).map((name) => `index.html asks for ${name}, which is not there`),
];
console.log(wrong.length ? wrong.join('\n') : `${files.length} files, ${mark}`);
process.exit(wrong.length ? 1 : 0);
