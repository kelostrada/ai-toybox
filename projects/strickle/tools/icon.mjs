// The tab icon is the church bell itself, its cut wall in gold.
//
//   node tools/icon.mjs           compares it with icon.svg
//   node tools/icon.mjs --write   draws it there
import { readFileSync, writeFileSync } from 'fs';
import { Profile, SHAPES, SITE, typed } from '../page.mjs';

const S = Profile.sample(typed(SHAPES.church), 60), last = S.ro.length - 1;
const top = Math.max(...S.zo), low = Math.min(...S.zo, ...S.zi), k = Math.min(12.6 / Math.max(...S.ro), 21 / (top - low)), base = 16 + (top - low) * k / 2 - 0.6;
const num = (v) => v.toFixed(1).replace(/\.0$/, ''), y = (z) => base - (z - low) * k;
const at = Array.from({ length: 16 }, (_, i) => Math.round(i * last / 15)); // sixteen points a side are plenty at this size
const line = (r, z, side) => at.map((i) => `${num(16 + side * r[i] * k)} ${num(y(z[i]))}`);
const path = (points) => 'M' + points.join('L') + 'Z';
const bell = path([...line(S.ro, S.zo, 1), ...line(S.ro, S.zo, -1).reverse()]), wall = path([...line(S.ro, S.zo, -1), ...line(S.ri, S.zi, -1).reverse()]);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#86b5a7"/><g stroke-linejoin="round"><circle cx="16" cy="${(+num(y(low)) + 0.6).toFixed(1)}" r="2.6" fill="#10221f"/><path d="${bell}" fill="#10221f" stroke="#10221f" stroke-width="1.6"/><path d="${wall}" fill="#f4ce80" stroke="#f4ce80" stroke-width=".7"/></g></svg>\n`;

const file = new URL('icon.svg', SITE);
if (process.argv.includes('--write')) { writeFileSync(file, svg); console.log('icon.svg written'); }
else if (readFileSync(file, 'utf8') === svg) console.log('icon.svg is exactly what this makes');
else { console.log('icon.svg differs from what this makes'); process.exitCode = 1; }
