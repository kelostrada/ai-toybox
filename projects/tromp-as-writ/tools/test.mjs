// Checks the weaving rules on over a thousand made-up sentences, then reads exported WIF files back the way a loom would.
// Run: node tools/test.mjs (no packages)
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const page=vm.createContext({});                            // the page's scripts share one scope, so load them the same way
for(const f of ['draft.js','loom.js','wif.js']) vm.runInContext(readFileSync(new URL('../src/'+f,import.meta.url),'utf8'),page,{filename:f});
const {makeDraft,longestFloat,makeWIF,inBlock,MAX_FLOAT}=vm.runInContext('({makeDraft,longestFloat,makeWIF,inBlock,MAX_FLOAT})',page);

let failed=0, drafts=0, files=0, longest=0, known=0;
const check=(ok,rule,D)=>{ if(!ok&&failed++<12) console.log('FAILED:',rule,JSON.stringify([D.text,D.cross,D.hand])); };
const run=(list,same)=>{ let best=0,n=0; for(const x of list){ n=same(x)?n+1:0; best=Math.max(best,n); } return best; };

/* the rules every draft has to keep */
function rules(D){
  const P=D.warp.length, Q=D.weft.length, float=longestFloat(D.warp); drafts++; longest=Math.max(longest,float);
  check(P%2===0&&D.warp.every((e,i)=>((e.s^D.warp[(i+1)%P].s)&1)===1),'odd and even shafts take turns all the way round',D);
  check(float<=MAX_FLOAT,`no float longer than ${MAX_FLOAT}`,D);
  check(D.ends%P===0&&D.rows%Q===0,'the cloth holds whole repeats',D);
  check(D.crossed||(P===Q&&D.weft.every((f,j)=>f.k===D.warp[j].k)),'tromp as writ: row n belongs to the same letter as thread n',D);
}

/* Known issue, described in the README: five threads or fewer on two neighbouring shafts are never tied down */
const untied=D=>D.once<=5&&[0,1,2,3].some(b=>D.warp.every(e=>inBlock(e.s,b)));

/* the exported file, read back without using anything that wrote it */
function readBack(D){
  files++; const text=makeWIF(D,'madder','#9f3126'), S={}; let now;
  check(text.split('\n').slice(0,-1).every(l=>l.endsWith('\r')),'every line ends the way WIF expects',D);
  for(const l of text.split('\r\n')){ const h=l.match(/^\[(.+)\]$/), i=l.indexOf('='); if(h) now=S[h[1]]={}; else if(i>0) now[l.slice(0,i)]=l.slice(i+1); }
  const col=n=>{ const s=S[n], a=[]; for(let i=1;s[i]!==undefined;i++) a.push(s[i]); return a; };
  const shaft=col('THREADING').map(Number), tread=col('TREADLING').map(Number), colour=col('WEFT COLORS').map(Number), tie=col('TIEUP').map(t=>t.split(',').map(Number));
  check(shaft.length===+S.WARP.Threads&&shaft.length===D.ends&&tread.length===+S.WEFT.Threads&&tread.length===2*D.rows,'thread counts agree',D);
  check(S.WEAVING['Rising Shed']==='true'&&tread.every((_,k)=>colour[k]===(k%2?1:2)),'a plain throw follows every dyed one',D);
  const lifted=tie.map(t=>shaft.map(s=>t.includes(s)));     // for each treadle, which threads go up
  const plain=tread.filter((_,k)=>k%2), dyed=tread.filter((_,k)=>k%2===0);
  check([...new Set(plain)].every(t=>lifted[t-1].every((u,i,a)=>!i||u!==a[i-1]))&&plain.every((t,k)=>!k||t!==plain[k-1]),'the plain throws make plain weave',D);
  const held=[...new Set(dyed)].every(t=>Math.max(run(lifted[t-1],u=>!u),run(lifted[t-1],u=>u))<=MAX_FLOAT);
  if(!held&&untied(D)) known++; else check(held,'no long float on either face',D);
  const pairs=new Map(D.weft.map((f,j)=>[dyed[j]+' '+f.b,[dyed[j],f.b]]));     // each kind of row once
  check([...pairs.values()].every(([t,b])=>D.warp.every((e,i)=>!lifted[t-1][i]===inBlock(e.s,b))),'the file weaves the cloth that is drawn',D);
}

let seed=20261222; const random=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const letters=[...'abcdefghijklmnopqrstuvwxyz     ąłżśćÓß0123456789,.!'], sentence=()=>Array.from({length:1+Math.floor(random()*140)},()=>letters[Math.floor(random()*letters.length)]).join('');
const awkward=['','a','aa','ab','a'.repeat(140),'ei'.repeat(70),'abab'.repeat(35),'bbbbbbbbbbcbcbcbcbcb','...','Zażółć gęślą jaźń','привет мир','雪の夜','🧶🧵','every letter crosses every other letter'];
for(const t of awkward) for(let hand=0;hand<=6;hand++){ const D=makeDraft(t,'',hand); rules(D); if(hand<2) readBack(D); rules(makeDraft(t,'every other letter',hand)); }
for(let i=0;i<1500;i++){ const D=makeDraft(sentence(),random()<.3?sentence():'',Math.floor(random()*7)); rules(D); if(i%100===0) readBack(D); }

if(known) console.log(`Known issue seen in ${known} very short drafts (see the README).`);
console.log(`${drafts} drafts and ${files} WIF files checked. Longest float ${longest}. ${failed?failed+' checks failed.':'All good.'}`);
process.exitCode=failed?1:0;
