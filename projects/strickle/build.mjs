// Run after editing public/strickle/.
//
//   node build.mjs           checks the names index.html uses for its scripts and styles, and writes out/strickle.html
//   node build.mjs --write   first puts the new names into index.html
//
// The page asks for each script as name.js?v=<the start of its sha256>. The live site sits behind a cache that keeps
// scripts for hours, so an edited file under an old name would reach people hours late, mixed with newer ones.
// out/strickle.html is the whole page in one file, fonts included, for offline use. It is not kept in Git.
import { createHash } from 'crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';

const site = new URL('../../public/strickle/', import.meta.url), out = new URL('out/', import.meta.url);
const text = (p) => readFileSync(new URL(p, site), 'utf8'), base64 = (p) => readFileSync(new URL(p, site)).toString('base64');

const before = text('index.html');
const after = before.replace(/((?:src|href)="((?:js|css)\/[^"?]+))(?:\?v=\w*)?"/g, (_, tag, file) => `${tag}?v=${createHash('sha256').update(text(file)).digest('hex').slice(0, 8)}"`);
if (after === before) console.log('index.html is up to date');
else if (process.argv.includes('--write')) { writeFileSync(new URL('index.html', site), after); console.log('index.html updated'); }
else { console.log('index.html names an older version of an edited file. Run: node build.mjs --write'); process.exitCode = 1; }

const css = text('css/style.css').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, p) => `url(data:font/woff2;base64,${base64(p)})`);
const single = after
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}</style>`)
  .replace('href="icon.svg"', () => `href="data:image/svg+xml;base64,${base64('icon.svg')}"`)
  .replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (_, p) => `<script>\n${text(p).replace(/<\/script/g, '<\\/script')}</script>`);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('strickle.html', out), single);
console.log(`out/strickle.html written, ${Math.round(single.length / 1024)} KB`);
