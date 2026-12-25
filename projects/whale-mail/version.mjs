// Each changed dependency gets a fresh URL without changing the links in saves.
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const site=new URL('../../public/whale-mail/',import.meta.url);
const index=new URL('index.html',site);
let html=await readFile(index,'utf8');
for(const [url,name] of html.matchAll(/([\w-]+\.(?:js|css|svg))\?v=[a-z0-9]+/g)){
 const file=await readFile(new URL(name,site));
 const version=createHash('sha256').update(file).digest('hex').slice(0,10);
 html=html.replaceAll(url,name+'?v='+version);
}
await writeFile(index,html)
