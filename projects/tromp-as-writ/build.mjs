// Joins src/ into one self-contained page. No packages and no minifying: the page stays readable.
//   node build.mjs          writes index.html here (Git ignores it) and compares it with the published copy
//   node build.mjs <file>   writes somewhere else, such as ../../public/tromp-as-writ/index.html to update that copy
import {readFileSync as r, writeFileSync as w, existsSync} from 'node:fs';
import {resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const at=p=>new URL('src/'+p,import.meta.url), f=p=>r(at(p),'utf8'), b64=p=>r(at('fonts/'+p)).toString('base64');
const face=(name,file,style='normal')=>`@font-face{font-family:"${name}";font-style:${style};font-weight:400;font-display:block;src:url(data:font/woff2;base64,${b64(file)}) format("woff2")}`;
const scripts=['draft.js','weave.js','gl.js','stage.js','loom.js','hang.js','notation.js','wif.js','paper.js','takeaway.js','sound.js','explain.js','app.js'];
const html=f('head.html')+`<style>\n${f('style.css')}</style>\n<style>\n/* Jacquard 24 and 12 by Sarah Cadigan-Fried; IM Fell English by Igino Marini. All under the SIL Open Font License 1.1. */\n${[face('Jacquard 24','j24.woff2'),face('Jacquard 12','j12.woff2'),face('IM Fell English','fell.woff2'),face('IM Fell English','felli.woff2','italic')].join('\n')}\n</style>\n</head>\n<body>\n${f('body.html')}\n${scripts.map(s=>`<script>\n${f(s).replace(/\nif \(typeof module!=='undefined'\)[^\n]*\n?/g,'\n')}</script>`).join('\n')}\n</body>\n</html>\n`;
const here=p=>fileURLToPath(new URL(p,import.meta.url)), live=here('../../public/tromp-as-writ/index.html'), out=process.argv[2]?resolve(process.argv[2]):here('index.html');
w(out,html); console.log(relative(process.cwd(),out),(html.length/1024).toFixed(0)+' KB');
if(out!==live&&existsSync(live)) console.log(r(live,'utf8')===html?'Same as the published copy.':'Different from the published copy in public/tromp-as-writ/.');
