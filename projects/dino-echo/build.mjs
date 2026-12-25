import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const dist = '../../public/dino-echo/';
const read = f => readFileSync('src/' + f,'utf8');
const parts = ['draw','cast','sound','world','hatch','bloom','visitors','play'];
const js = "(()=>{\n'use strict';\n" + parts.map(f=>read(f+'.js')).join('\n') + '\n})();\n';
new Function(js); // Stop before replacing the previous build on a syntax error.
const name = 'dance.'+createHash('sha256').update(js).digest('hex').slice(0,12)+'.js';
const html = read('index.html').replace('DANCE_BUNDLE',name);
writeFileSync(dist+name,js);
writeFileSync(dist+'index.html',html);
for(const f of readdirSync(dist)) if(/^dance\.[a-f0-9]{12}\.js$/.test(f) && f!==name) unlinkSync(dist+f);
console.log(name);
