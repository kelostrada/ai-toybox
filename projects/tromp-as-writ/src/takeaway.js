/* Things to take away: a picture of the cloth, a chart to print, and a small zip to carry the chart and the WIF file together. */
function wrapWords(g,text,width,maxLines){ // break at words, balanced, into as few lines as fit
  const cut=x=>{ const out=['']; for(const ch of graphemes(x)){ if(g.measureText(out[out.length-1]+ch).width>width) out.push(''); out[out.length-1]+=ch; } return out; };   // a word too long for the line
  const words=text.split(/\s+/).filter(Boolean).flatMap(x=>g.measureText(x).width>width?cut(x):[x]); if(!words.length) return [];
  for(let n=1;n<=maxLines;n++){ let lo=0, hi=g.measureText(text).width+1; const lay=w=>{ const out=[]; let line=''; for(const x of words){ const next=line?line+' '+x:x; if(line&&g.measureText(next).width>w){ out.push(line); line=x; } else line=next; } out.push(line); return out; };
    for(let i=0;i<18;i++){ const m=(lo+hi)/2; lay(m).length<=n? hi=m : lo=m; }
    const lines=lay(hi); if(lines.length<=n&&Math.max(...lines.map(l=>g.measureText(l).width))<=width) return lines; }
  return null;
}
function setSentence(g,text,width,sizes,maxLines){ for(const s of sizes){ g.font=`${s}px "Jacquard 24",serif`; const l=wrapWords(g,text,width,maxLines); if(l) return {size:s,lines:l}; } const s=sizes[sizes.length-1]; return {size:s,lines:(wrapWords(g,text,width,9)||[text]).slice(0,maxLines+2)}; }

/* the cloth on its nail with the sentence under it, 1600 by 2000 */
function poster({stage,hang,D,look,laid,text,cross,dye}){
  const w=800,h=1000,k=2, c=document.createElement('canvas'), g=c.getContext('2d'), night=look.night>.5, ink=night?'#d3dfee':'#111b2b'; c.width=w*k; c.height=h*k; g.scale(k,k);
  g.fillStyle=night?'#13203a':'#6f9cbd'; g.fillRect(0,0,w,h); g.fillStyle=g.createPattern(laid,'repeat'); g.fillRect(0,0,w,h);
  const T=setSentence(g,text||'',w-120,[62,54,48,42,36,31,27,23],3), lead=T.size*1.08, foot=T.lines.length*lead+74, at=hang.at;
  hang.at=null; stage.resize(w,h,k); hang.camera({x:60,y:44,w:w-120,h:h-foot-70},w,h,true); hang.draw(0); g.drawImage(stage.canvas,0,0,w,h); hang.at=at;
  g.fillStyle=ink; g.textAlign='center'; g.font=`${T.size}px "Jacquard 24",serif`; T.lines.forEach((l,i)=>g.fillText(l,w/2,h-foot+T.size*.70+i*lead));
  g.font='italic 19px "IM Fell English",serif'; g.fillText(cross?`crossed with “${cross.length>60?cross.slice(0,58)+'…':cross}”, in ${dye}`:`tromp as writ, in ${dye}`,w/2,h-46);
  return c;
}

/* the draft in black on white, to pin up above a real loom. A long sentence gets a wider sheet, so that every letter can still be read */
function printable(D,[dye,colour]){
  const N=new Notation(), c=document.createElement('canvas'), g=c.getContext('2d'), across=D.once+5.2, down=D.onceWeft+5.2;
  const look={night:0,ink:[0,0,0],line:[0,0,0],dye:[1,3,5].map(i=>Math.pow(parseInt(colour.slice(i,i+2),16)/255,2.2))};
  const cell=clamp(Math.min(852/across,1500/down),6,17), W=Math.max(980,Math.ceil((across*cell+36)/.906)), u=W/980, pad=46*u, wide=W-2*pad;
  const title=setSentence(g,D.text||'plain threads',wide,[40,34,28,23].map(s=>s*u),2), lead=title.size*1.08, top=pad+title.lines.length*lead+12*u, tall=down*cell+36;
  const small=`italic ${17*u}px "IM Fell English",serif`; g.font=small;
  const foot=[D.crossed?`Threaded with this sentence, treadled with “${D.cross}”.`:'Threaded with the sentence, then treadled in the same order: tromp as writ.','Hollow squares are extra threads. Reverse at each end, out and back.','The tie-up shows the shafts the dyed weft covers: on a rising-shed loom tie up the blank squares instead.','Throw a plain pick after every dyed one, lifting shafts 2 and 4, then 1 and 3.'].flatMap(t=>wrapWords(g,t,wide,4)||[t]);
  const H=top+tall+(44+foot.length*24+10)*u, k=Math.min(3,Math.sqrt(16e6/(W*H))); c.width=Math.round(W*k); c.height=Math.round(H*k); g.scale(k,k);
  g.fillStyle='#fff'; g.fillRect(0,0,W,H+1); g.fillStyle='#000'; g.textAlign='center'; g.font=`${title.size}px "Jacquard 24",serif`; title.lines.forEach((l,i)=>g.fillText(l,W/2,pad+title.size*.62+i*lead));
  N.place({x:pad,y:top,w:wide,h:tall+4},D); N.draw(g,D,look,'#000',null,true);
  g.textAlign='center'; g.fillStyle='#000'; g.font=small; foot.forEach((l,i)=>g.fillText(l,W/2,top+tall+(44+i*24)*u));
  return c;
}

/* a zip file with nothing squeezed: headers, contents, directory */
async function zip(files){
  const enc=new TextEncoder(), T=Array.from({length:256},(_,n)=>{ for(let k=0;k<8;k++) n=n&1?0xEDB88320^(n>>>1):n>>>1; return n>>>0; });
  const crc32=b=>{ let c=~0; for(const x of b) c=T[(c^x)&255]^(c>>>8); return (~c)>>>0; };
  const d=new Date(), time=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1, date=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();
  const parts=[], dir=[]; let at=0;
  const head=(size,fields)=>{ const v=new DataView(new ArrayBuffer(size)); for(const [o,n,x] of fields) n===2? v.setUint16(o,x,true) : v.setUint32(o,x,true); return new Uint8Array(v.buffer); };
  for(const [name,body] of files){
    const n=enc.encode(name), b=typeof body==='string'? enc.encode(body) : new Uint8Array(await body.arrayBuffer()), c=crc32(b);
    parts.push(head(30,[[0,4,0x04034b50],[4,2,20],[6,2,0x800],[10,2,time],[12,2,date],[14,4,c],[18,4,b.length],[22,4,b.length],[26,2,n.length]]),n,b);
    dir.push(head(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[12,2,time],[14,2,date],[16,4,c],[20,4,b.length],[24,4,b.length],[28,2,n.length],[42,4,at]]),n); at+=30+n.length+b.length;
  }
  const size=dir.reduce((s,x)=>s+x.length,0);
  return new Blob([...parts,...dir,head(22,[[0,4,0x06054b50],[8,2,files.length],[10,2,files.length],[12,4,size],[16,4,at]])],{type:'application/zip'});
}
