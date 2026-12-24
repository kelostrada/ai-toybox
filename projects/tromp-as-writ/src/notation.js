/* Pen work on the flat overlay: the frame and letters of the weaver's glass, and the draft itself. */
const css=(c,a=1)=>`rgba(${c.map(v=>Math.round(clamp(v)*255)).join()},${a})`;
const mod=(a,n)=>((a%n)+n)%n;

/* does a new word begin between threads a and b? */
const newWord=(G,a,b)=>a&&b&&a.k>=0&&b.k>=0&&a.k!==b.k&&G.slice(Math.min(a.k,b.k)+1,Math.max(a.k,b.k)).some(g=>/\s/.test(g));

/* what a crossing says: warp thread i, weft row j */
function reading(D,i,j){
  const e=D.warp[mod(i,D.warp.length)], f=D.weft[mod(j,D.weft.length)], over=inBlock(e.s,f.b);
  const wordAt=(G,k)=>{ let a=k,b=k; while(a>0&&!/\s/.test(G[a-1])) a--; while(b<G.length-1&&!/\s/.test(G[b+1])) b++; return G.slice(a,b+1).join('').replace(/^[“”"'(,.!?;:]+|[“”"'),.!?;:]+$/gu,''); };
  const name=(x,G)=> x.k<0? null : {g:G[x.k],w:wordAt(G,x.k),inc:x.inc,k:x.k};
  const fold=(n,P)=>{ n=mod(n,P); return Math.min(n,P-n); };                       // out and back: the same thread seen twice
  return {warp:name(e,D.graphemes), weft:name(f,D.graphemesWeft), over, same:!D.crossed&&e.k===f.k&&(e.inc? fold(i,D.warp.length)===fold(j,D.weft.length) : !f.inc)};
}

function drawGlass(g,H,D,look,accent){
  const G=H.glass, at=H.at, span=H.span(), c=G.s/span, half=(span-1)/2, ink=css(look.line), paper=getComputedStyle(document.documentElement).getPropertyValue('--paper');
  // the patch of cloth being looked at, and two lines out to the glass, as an engraver would draw a detail
  const p=[[-half-.5,-half-.5],[half+.5,-half-.5],[half+.5,half+.5],[-half-.5,half+.5]].map(([a,b])=>H.where(at.i+a,at.j+b));
  g.lineJoin='round'; g.lineWidth=4; g.strokeStyle=ink; g.beginPath(); p.forEach((q,n)=>n?g.lineTo(...q):g.moveTo(...q)); g.closePath(); g.stroke(); g.lineWidth=1.8; g.strokeStyle='#fff'; g.stroke(); g.lineWidth=1.2; g.strokeStyle=ink;
  if(!G.over){ const rx=Math.max(p[1][0],p[2][0]); g.globalAlpha=.75; g.beginPath(); g.moveTo(rx,Math.min(p[2][1],p[3][1],p[0][1],p[1][1])); g.lineTo(G.x-34,G.y-32); g.moveTo(rx,Math.max(p[2][1],p[3][1],p[0][1],p[1][1])); g.lineTo(G.x-34,G.y+G.s+12); g.stroke(); g.globalAlpha=1; }
  // the frame, wide enough on two sides to carry the letters
  const L=G.over?24:34, T=G.over?24:32, R=G.over?8:12, x0=G.x-L,y0=G.y-T,x1=G.x+G.s+R,y1=G.y+G.s+R;
  g.fillStyle=paper; g.fillRect(x0,y0,x1-x0,T); g.fillRect(x0,y0,L,y1-y0); g.fillRect(G.x+G.s,y0,R,y1-y0); g.fillRect(x0,G.y+G.s,x1-x0,R);
  g.lineWidth=1.8; g.strokeRect(x0,y0,x1-x0,y1-y0); g.lineWidth=1.2; g.strokeRect(G.x,G.y,G.s,G.s);
  g.lineWidth=.9; g.beginPath(); for(const [a,b] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){ g.moveTo(a,b); g.lineTo(a===x0?G.x:G.x+G.s,b===y0?G.y:G.y+G.s); }
  for(let k=0;k<=span;k++){ const u=k*c; g.moveTo(G.x+u,G.y); g.lineTo(G.x+u,G.y-(k%2?3:5)); g.moveTo(G.x,G.y+u); g.lineTo(G.x-(k%2?3:5),G.y+u); } g.stroke();
  // letters along the top name the warp, letters down the side name the weft
  const size=G.over?15:20; g.font=`${size}px "Jacquard 24",serif`; g.textAlign='center'; g.textBaseline='alphabetic';
  const groups=(list,n0)=>{ const out=[]; for(let k=0;k<span;k++){ const e=list[mod(n0-half+k,list.length)], last=out[out.length-1]; if(last&&!e.inc&&!last.inc&&last.k===e.k) last.b=k; else out.push({k:e.k,inc:e.inc,a:k,b:k}); }
    return out.filter((q,n)=>q.inc||!out.some((o,m)=>o!==q&&!o.inc&&o.k===q.k&&Math.abs(m-n)<=3&&(o.b-o.a>q.b-q.a||(o.b-o.a===q.b-q.a&&m<n)))).map(q=>({...q,on:!q.inc&&out.some(o=>!o.inc&&o.k===q.k&&half>=o.a&&half<=o.b)||q.inc&&half===q.a})); };
  const put=(q,G2,x,y)=>{ g.fillStyle=q.on?accent:ink; if(q.k<0) return; if(q.inc){ g.beginPath(); g.arc(x,y-size*.22,1.7,0,7); g.fill(); } else g.fillText(G2[q.k],x,y); };
  for(const q of groups(D.warp,at.i)) put(q,D.graphemes,G.x+((q.a+q.b)/2+.5)*c,G.y-9);
  for(const q of groups(D.weft,at.j)) put(q,D.graphemesWeft,G.x-L/2-2,G.y+G.s-((q.a+q.b)/2+.5)*c+size*.28);
  g.strokeStyle=ink; g.lineWidth=1; g.beginPath();
  for(let k=1;k<span;k++){ const a=q=>D.warp[mod(at.i-half+q,D.warp.length)], b=q=>D.weft[mod(at.j-half+q,D.weft.length)]; if(newWord(D.graphemes,a(k-1),a(k))){ g.moveTo(G.x+k*c,G.y-6); g.lineTo(G.x+k*c,G.y-9-size*.75); } if(newWord(D.graphemesWeft,b(k-1),b(k))){ g.moveTo(G.x-6,G.y+G.s-k*c); g.lineTo(G.x-L+6,G.y+G.s-k*c); } } g.stroke();
  // the crossing in question
  g.strokeStyle='rgba(255,255,255,.95)'; g.lineWidth=2.4; g.strokeRect(G.x+half*c-1,G.y+half*c-1,c+2,c+2); g.strokeStyle=ink; g.lineWidth=1; g.strokeRect(G.x+half*c-2.8,G.y+half*c-2.8,c+5.6,c+5.6);
}

/* The draft, the way weavers write it: threading along the top, treadling down the side, and what they make in between.
   It is written once; "out and back" is understood. */
class Notation {
  place(rect,D){
    const n=D.once,m=D.onceWeft, small=rect.w<560, side=small?22:34; // room for letters
    const c=clamp(Math.min((rect.w-side-14)/(n+5.2),(rect.h-side-12)/(m+5.2)),.2,24), w=(n+5.2)*c+side, h=(m+5.2)*c+side;
    return this.g={c,x:rect.x+(rect.w-w)/2,y:rect.y+side+(rect.h-h)/2,n,m,side};
  }
  /* more threads than pixels: paint the pattern small, one pixel to a crossing, and let it be scaled */
  #small(D,[r,g,b]){
    const {n,m}=this.g, key=[r,g,b].join(), c=this.mini||(this.mini=document.createElement('canvas')); if(this.miniOf===D&&this.miniDye===key) return c;
    this.miniOf=D; this.miniDye=key; c.width=n; c.height=m; const q=c.getContext('2d'), im=q.createImageData(n,m), px=im.data;
    for(let j=0,o=0;j<m;j++) for(let i=0;i<n;i++,o+=4) if(inBlock(D.warp[i].s,D.weft[j].b)){ px[o]=r; px[o+1]=g; px[o+2]=b; px[o+3]=255; }
    q.putImageData(im,0,0); return c;
  }
  draw(g,D,look,accent,at,all=false){ // all: write every letter, however small (on paper you can bend closer)
    const {c,x,y,n,m,side}=this.g, ink=css(look.line), night=look.night, dyed=look.dye.map(v=>clamp(Math.pow(v,1/2.2)*mix(1,1.25,night))), dye=css(dyed), gx=x+n*c+c*1.2, gy=y+4*c+c*1.2;
    const white=css(mix3([.975,.965,.93],[.90,.80,.63],night),mix(.90,.86,night)), sq=(a,b,k=c)=>g.fillRect(a,b,k+.35,k+.35);
    // drawdown
    g.fillStyle=white; g.fillRect(x,gy,n*c,m*c); g.fillRect(x,y,n*c,4*c); g.fillRect(gx,gy,4*c,m*c); g.fillRect(gx,y,4*c,4*c);
    if(c<1.6){ g.imageSmoothingQuality='high'; g.drawImage(this.#small(D,dyed.map(v=>Math.round(v*255))),x,gy,n*c,m*c); }
    else { g.fillStyle=dye; for(let j=0;j<m;j++) for(let i=0;i<n;i++) if(inBlock(D.warp[i].s,D.weft[j].b)) sq(x+i*c,gy+j*c); }
    const dark=css(look.night>.5?[.05,.08,.16]:look.ink); g.fillStyle=dark;
    const mark=(a,b,inc)=>{ if(c<2.4){ g.globalAlpha=inc?.45:1; g.fillRect(a,b,c,c); g.globalAlpha=1; } else if(inc){ g.lineWidth=Math.max(.8,c*.14); g.strokeStyle=dark; g.strokeRect(a+c*.24,b+c*.24,c*.52,c*.52); } else sq(a+c*.08,b+c*.08,c*.84-.35); };
    for(let i=0;i<n;i++) mark(x+i*c,y+(3-D.warp[i].s)*c,D.warp[i].inc);
    for(let j=0;j<m;j++) mark(gx+D.weft[j].b*c,gy+j*c,D.weft[j].inc);
    for(let b=0;b<4;b++) for(const s of [b,(b+1)&3]) mark(gx+b*c,y+(3-s)*c,false);
    // ruling
    if(c>=4){ g.strokeStyle=css(look.night>.5?[.05,.08,.16]:look.ink,.30); g.lineWidth=.6; g.beginPath(); const rule=(X,Y,a,b)=>{ for(let i=0;i<=a;i++){ g.moveTo(X+i*c,Y); g.lineTo(X+i*c,Y+b*c); } for(let j=0;j<=b;j++){ g.moveTo(X,Y+j*c); g.lineTo(X+a*c,Y+j*c); } }; rule(x,y,n,4); rule(gx,gy,4,m); rule(gx,y,4,4); rule(x,gy,n,m); g.stroke(); }
    g.strokeStyle=ink; g.lineWidth=1.5; for(const r of [[x,y,n*c,4*c],[gx,gy,4*c,m*c],[gx,y,4*c,4*c],[x,gy,n*c,m*c]]) g.strokeRect(...r);
    // the letters, on both edges
    const roomA=c*D.hand, roomB=c*D.handWeft, size=clamp(roomA*1.62,8,22); g.textBaseline='alphabetic';
    const letters=(list,cnt,G,put)=>{ let a=0; while(a<cnt){ const k=list[a].k; let b=a, from=-1, to=-1; for(;b<cnt&&list[b].k===k;b++) if(!list[b].inc){ if(from<0) from=b; to=b; } if(k>=0&&from>=0) put(G[k],(from+to+1)/2,k); a=Math.max(b,a+1); } };   // once each, in the middle of its own threads
    const R=at&&reading(D,at.i,at.j);
    const tinyA=!all&&roomA<4.6, tinyB=!all&&roomB<4.6, big=tinyA?17:size, mine=(r,k)=>r&&r.k===k; g.font=`${big}px "Jacquard 24",serif`;
    g.textAlign='center'; letters(D.warp,n,D.graphemes,(t,u,k)=>{ const on=mine(R&&R.warp,k); if(tinyA&&!on) return; g.fillStyle=on?accent:ink; g.fillText(t,x+u*c,y-big*.34); });
    g.textAlign='left'; const small=tinyB?17:Math.min(roomB*1.22,22); g.font=`${small}px "Jacquard 24",serif`; letters(D.weft,m,D.graphemesWeft,(t,u,k)=>{ const on=mine(R&&R.weft,k); if(tinyB&&!on) return; g.fillStyle=on?accent:ink; g.fillText(t,gx+4*c+Math.max(6,small*.42),gy+u*c+small*.30); });
    // a short bar between words, as in written music
    g.strokeStyle=ink; g.globalAlpha=.6; g.lineWidth=.9; g.beginPath(); if(!tinyA) for(let i=1;i<n;i++) if(newWord(D.graphemes,D.warp[i-1],D.warp[i])){ g.moveTo(x+i*c,y); g.lineTo(x+i*c,y-size*1.12); } if(!tinyB) for(let j=1;j<m;j++) if(newWord(D.graphemesWeft,D.weft[j-1],D.weft[j])){ g.moveTo(gx+4*c,gy+j*c); g.lineTo(gx+4*c+Math.max(12,small*1.4),gy+j*c); } g.stroke(); g.strokeStyle=dark; g.beginPath(); if(!tinyA) for(let i=1;i<n;i++) if(newWord(D.graphemes,D.warp[i-1],D.warp[i])){ g.moveTo(x+i*c,y); g.lineTo(x+i*c,y+4*c); } if(!tinyB) for(let j=1;j<m;j++) if(newWord(D.graphemesWeft,D.weft[j-1],D.weft[j])){ g.moveTo(gx,gy+j*c); g.lineTo(gx+4*c,gy+j*c); } g.stroke(); g.globalAlpha=1;
    if(at){ g.strokeStyle=ink; g.lineWidth=1.6; g.strokeRect(x+at.i*c,y,c,4*c+1.2*c+m*c); g.strokeRect(x,gy+at.j*c,n*c+1.2*c+4*c,c); g.strokeStyle='#fff'; g.lineWidth=2.4; g.strokeRect(x+at.i*c-1,gy+at.j*c-1,c+2,c+2); }
  }
  /* what the four parts are, written in the margins when there is room */
  legend(el,W,top0){
    const {c,x,n,m,side}=this.g, y=this.g.y-top0, right=x+(n+5.2)*c+side, gy=y+5.2*c, room=Math.min(x,W-right)-44, key=[x,y,c,n,m,W].map(Math.round).join(); if(key===this.lkey) return; this.lkey=key;
    el.classList.toggle('narrow',room<150); const w=Math.min(250,room); const put=(i,left,top)=>{ const p=el.children[i].style; p.width=w+'px'; p.left=(left?x-22-w:right+22)+'px'; p.top=top+'px'; };
    put(0,true,y-7); put(1,true,gy+m*c*.30); put(2,false,y-7); put(3,false,gy+m*c*.30);
  }
  pick(px,py){ const {c,x,y,n,m}=this.g, gy=y+5.2*c, gx=x+n*c+1.2*c; let i=Math.floor((px-x)/c), j=Math.floor((py-gy)/c); const inX=i>=0&&i<n, inY=j>=0&&j<m; if(inX&&inY) return {i,j}; if(inX&&py>y-this.g.side&&py<gy) return {i,j:this.last?this.last.j:i%m}; if(inY&&px>=gx&&px<gx+4*c+this.g.side) return {i:this.last?this.last.i:j%n,j}; return null; }
}
const mix3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
