/* The threading written out like music: four lines for the four shafts, a square for every thread, the letters underneath. */
function explain(D){
  const box=document.getElementById('stave'), W=box.clientWidth; if(!W) return;
  const key=[D.text,D.hand,W].join('|'); if(key===explain.key) return; explain.key=key;
  // threads grouped by letter, letters by word
  const words=[]; let lastK=null, group=null;
  D.warp.slice(0,D.once).forEach(e=>{ if(e.k!==lastK){ const gap=lastK!=null&&D.graphemes.slice(lastK+1,e.k).some(g=>/\s/.test(g)); if(!words.length||gap) words.push([]); group={k:e.k,ends:[]}; words[words.length-1].push(group); lastK=e.k; } group.ends.push(e); });
  const slim=.72, room=e=>e.inc?slim:1, size=g=>g.ends.reduce((s,e)=>s+room(e),0), all=words.flat().reduce((s,g)=>s+size(g),0)+(words.length-1)*1.1;   // extra threads take less room, words stand apart
  const left=30, gap=12.5, wide=W-left-8, step=clamp(wide/all,W<520?14:15.5,28);
  const rows=[[]]; let x=0; const put=(g,first)=>{ rows[rows.length-1].push({x,first,...g}); x+=size(g)*step; }, turn=()=>{ rows.push([]); x=0; };
  for(const w of words){ const n=w.reduce((s,g)=>s+size(g),0)*step; if(x>0) x+=step*1.1; if(x>0&&x+n>wide+1&&n<=wide) turn(); w.forEach((g,i)=>{ if(x>0&&x+size(g)*step>wide+1) turn(); put(g,i===0&&x>0); }); }
  const most=6, shown=rows.slice(0,most), pitch=104, top=16, esc=t=>t.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`), f=n=>n.toFixed(1);
  let out='';
  shown.forEach((row,r)=>{ const y=s=>r*pitch+top+(3-s)*gap, end=rows.length===1? left+x+6 : W-2;
    for(let s=0;s<4;s++) out+=`<line x1="${left-6}" x2="${f(end)}" y1="${y(s)}" y2="${y(s)}"/><text class="n" x="${left-14}" y="${y(s)+4.6}">${s+1}</text>`;
    for(const g of row){ const q=5; if(g.first) out+=`<path d="M${f(left+g.x-step*.55)} ${y(3)-gap*.55}v${gap*1.1}"/>`;
      let at=left+g.x; const mids=g.ends.map(e=>{ const m=at+room(e)*step/2; at+=room(e)*step; return m; });
      g.ends.forEach((e,i)=>{ const cx=mids[i]; out+=e.inc? `<rect class="o" x="${f(cx-q+1)}" y="${f(y(e.s)-q+1)}" width="${2*q-2}" height="${2*q-2}"/>` : `<rect x="${f(cx-q)}" y="${f(y(e.s)-q)}" width="${2*q}" height="${2*q}"/>`; });
      const real=g.ends.map((e,i)=>e.inc?null:i).filter(i=>i!=null); if(g.k>=0&&real.length) out+=`<text class="l" x="${f((mids[real[0]]+mids[real[real.length-1]])/2)}" y="${r*pitch+top+3*gap+31}">${esc(D.graphemes[g.k])}</text>`; } });
  const h=shown.length*pitch-14, used=rows.length===1? left+x+4 : W;
  box.innerHTML=`<svg width="${f(Math.min(W,used))}" height="${h}" viewBox="0 0 ${f(Math.min(W,used))} ${h}" aria-hidden="true">${out}</svg>${rows.length>most?'<p>and so on</p>':''}`;
  box.setAttribute('aria-label',`The threading of “${D.text}”: ${D.once} threads, each on one of four lines`);
}
