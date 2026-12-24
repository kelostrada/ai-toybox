// Joins src/ into the one self-contained page that gets served. No packages and no minifying: the page is meant to be read.
// usage: node build.mjs [file]     (without a file it writes public/farthest-pelican/index.html)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = f => new URL('src/' + f, import.meta.url), read = f => readFileSync(at(f), 'utf8');
const out = process.argv[2] || fileURLToPath(new URL('../../public/farthest-pelican/index.html', import.meta.url));

const js = readdirSync(at('')).filter(f => /^\d.*\.js$/.test(f)).sort().map(read).join('\n');
const css = read('style.css').replace('/*FONT*/', () => readFileSync(at('mansalva-subset.woff2')).toString('base64'));
/* the same captions as a plain list: for screen readers, and for browsers that cannot draw the comic */
const { LEGS } = new Function(read('10-math.js') + read('82-legs.js') + '\nreturn { LEGS };')();
const story = LEGS.map(l => `    <li><b>${l.name}, ${l.far}.</b> ${l.say}</li>`).join('\n');
const sorry = read('sorry.html').trimEnd().replace('<!--STORY-->', () => story);

const html = read('page.html').replace('<!--SORRY-->', () => sorry).replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => js);
writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
