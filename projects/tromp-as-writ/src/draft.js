/* The pattern engine: a sentence in, a weaving draft out. */
const MAX_FLOAT = 9;
const ODD_LETTERS = {'ł':'l','ø':'o','đ':'d','ð':'d','þ':'t','ß':'s','æ':'a','œ':'o','ı':'i'};
function shaftOf(ch){
  let c = ch.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  c = ODD_LETTERS[c] || c;
  if (/^[a-z]/.test(c)) return (c.charCodeAt(0)-97)%4;
  if (/^[0-9]/.test(c)) return ((+c[0]||10)-1)%4;
  if (/^[\p{L}\p{N}\p{Emoji_Presentation}]/u.test(c)) return c.codePointAt(0)%4;
  return -1;
}
function graphemes(t){
  if (typeof Intl!=='undefined' && Intl.Segmenter) return [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(t)].map(s=>s.segment);
  return Array.from(t);
}
/* Each end is {s: shaft 0..3, k: index of the letter it belongs to, or -1-k for an incidental after letter k} */
function thread(text, hand){
  const G = graphemes(text), ends = [];
  const run = [0,0,0,0];
  const inBlock = (s,b)=> s===b || s===((b+1)&3);
  const raw = (s,k,inc)=>{ for(let b=0;b<4;b++) run[b]=inBlock(s,b)?run[b]+1:0; ends.push({s,k,inc:!!inc}); };
  const put = (s,k,inc)=>{
    const p = ends.length? ends[ends.length-1].s : -1;
    for(let b=0;b<4;b++) if(inBlock(s,b) && run[b]>=MAX_FLOAT){           // tie the float down
      const out = p===b ? (b+3)&3 : (b+2)&3; raw(out,k,true); raw(p,k,true); break; }
    raw(s,k,inc);
  };
  const letters = G.map((g,k)=>({g,k,s:shaftOf(g)})).filter(o=>o.s>=0);
  const e = hand || Math.max(1,Math.min(6,Math.round(44/Math.max(1,letters.length))));
  for(const L of letters){
    const p = ends.length? ends[ends.length-1].s : -1;
    if(p>=0 && ((p^L.s)&1)===0) put((p+1)&3, L.k, true);
    for(let n=0;n<e;n++) put(n%2? (L.s+1)&3 : L.s, L.k, false);
  }
  if(!ends.length) [0,1,2,3].forEach(s=>raw(s,-1,false));
  if(ends.length===1) raw((ends[0].s+1)&3, ends[0].k, true);
  // a turn doubles the last float: tie the turning points too. A float as long as the whole text meets itself there and would never end
  const tail = arr => { const r=[0,0,0,0]; const done=[0,0,0,0]; for(const x of arr) for(let b=0;b<4;b++) if(!done[b]) inBlock(x.s,b)? r[b]++ : done[b]=1; return r; };
  const fix = (arr,push)=>{ const r=tail(arr); const b=r.findIndex(n=>2*n-1>MAX_FLOAT||n===arr.length); if(b>=0){ const p=arr[0].s; push({s: p===b ? (b+3)&3 : (b+2)&3, k:arr[0].k, inc:true}); } };
  fix([...ends].reverse(), x=>ends.push(x));
  fix(ends.slice(), x=>ends.unshift(x));
  const once = ends.length;
  const loop = ends.concat(ends.slice(1,-1).reverse());          // out and back
  return {text, graphemes:G, letters, hand:e, once, loop};
}
function blockOf(a,b){ return ((a+1)&3)===b ? a : b; }            // two neighbouring shafts -> block 0..3
function treadle(t){ const L=t.loop,n=L.length; return L.map((x,j)=>({b:blockOf(x.s,L[(j+1)%n].s), k:x.k, inc:x.inc})); }
/* a float as long as the whole repeat runs on into the next one, so it has no end */
function longestFloat(loop){ let m=0; const n=loop.length; for(let b=0;b<4;b++){ let r=0; for(let i=0;i<2*n;i++){ const s=loop[i%n].s; if(s===b||s===((b+1)&3)){ r++; m=Math.max(m,r<n?r:Infinity); } else r=0; } } return m; }
/* the whole job: warp text, weft text (itself, unless another is given), and how many ends and rows to weave */
function makeDraft(text, cross, hand){
  const a=thread(text,hand), b=cross? thread(cross,hand) : a, P=a.loop.length, Q=b.loop.length;
  const reps=Math.max(1,Math.round(190/P)), ends=P*reps, rows=Math.max(1,Math.round(ends*1.2/Q))*Q;
  const shaftOfLetter=a.graphemes.map(shaftOf);
  return {text, cross:cross||'', crossed:!!cross, warp:a.loop, weft:treadle(b), once:a.once, onceWeft:b.once, hand:a.hand, handWeft:b.hand, graphemes:a.graphemes, graphemesWeft:b.graphemes, shaftOfLetter, ends, rows, float:Math.max(longestFloat(a.loop),0)};
}
if (typeof module!=='undefined') module.exports={makeDraft,thread,treadle,longestFloat,shaftOf,blockOf,MAX_FLOAT};
