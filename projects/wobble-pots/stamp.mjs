import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('../../public/wobble-pots/',import.meta.url);
const file=new URL('index.html',base);
const page=readFileSync(file,'utf8').replace(/([a-z]+\.(?:js|svg))\?v=[a-f0-9]+/g,(_,name)=>{
  const hash=createHash('sha256').update(readFileSync(new URL(name,base))).digest('hex').slice(0,10);
  return name+'?v='+hash;
});
writeFileSync(file,page);
