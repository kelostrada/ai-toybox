/* The loom. Everything that moves is a pure function of one number: how many rows have been woven.
   One row is two throws of the shuttle, a dyed pattern pick and then a plain "tabby" pick that holds it in place.
   Run the number backwards and the loom unpicks its own cloth. */
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,k)=>a+(b-a)*k, smooth=(a,b,x)=>{ x=clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const inBlock=(s,b)=> s===b || s===((b+1)&3);

const L = { W:10, fell:3.5, shed:4.18, rest:4.86, shafts:[5.75,6.32,6.89,7.46], back:10.7, beam:.38, up:.66, down:-.40, pivot:[0,-5.2,4.12], top:1.50, lamp:[-6.75,1.62,4.42] };

function raises(D,row,pick){ // which shafts are up for this throw
  const n=D.weft.length, b=D.weft[((row%n)+n)%n].b;
  return pick===0 ? [0,1,2,3].map(s=>!inBlock(s,b)) : [0,1,2,3].map(s=>((s+row)&1)===1);
}
function pose(D,t){
  const row=Math.floor(t), f=t-row, pick=f<.5?0:1, q=(f-pick*.5)*2;
  const now=raises(D,row,pick), was=pick? raises(D,row,0) : raises(D,row-1,1), k=smooth(0,.24,q);
  const lift=[0,1,2,3].map(s=>mix(was[s]?L.up:L.down, now[s]?L.up:L.down, k));
  const beat = q<.755 ? smooth(.56,.75,q) : 1-smooth(.76,.98,q);
  const side = (row&1)? -1 : 1;                                      // which way the shuttles are travelling on this row
  const fly = smooth(.17,.58,q);
  const woven = row + (pick? .55:0) + (pick? .45:.55)*smooth(.68,.755,q);
  return {row,pick,q,lift,beat,side,fly,woven,now};
}

class Loom {
  constructor(stage){
    this.st=stage; const gl=stage.gl;
    // the path the web takes: flat from the fell to the breast beam, round it, and down
    const P=[],I=[]; this.path=[]; const add=(y,d,ny,nd,dist)=>this.path.push({y,d,ny,nd,dist});
    add(0,L.fell,1,0,0); for(let i=1;i<=10;i++) add(0,L.fell*(1-i/10),1,0,L.fell*i/10);
    for(let i=1;i<=14;i++){ const a=i/14*Math.PI/2; add(-L.beam+Math.cos(a)*L.beam,-Math.sin(a)*L.beam,Math.cos(a),-Math.sin(a),L.fell+a*L.beam); }
    const dl=L.fell+Math.PI/2*L.beam; for(let i=1;i<=4;i++) add(-L.beam-i*1.1,-L.beam+i*.10,-.09,-1,dl+i*1.1);
    this.path.forEach((p,i)=>{ for(const s of [0,1]) P.push((s-.5)*L.W,p.y+.012,p.d,0,p.ny,p.nd,s,p.dist); if(i) I.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2); });
    this.web=stage.mesh(new Float32Array(P),new Uint16Array(I),true);
    // timber: [mesh, half sizes, centre, long axis, which moving group]
    const T=this.timber=[]; const box=(h,c,long,g)=>T.push({mesh:stage.cube,kind:0,h,c,long,g,seed:T.length*.37%1}), rod=(h,c,g)=>T.push({mesh:stage.round,kind:1,h,c,long:0,g,seed:T.length*.37%1});
    for(const s of [-1,1]){
      box([.20,.30,5.80],[s*6.75,-.62,5.20],2);                                                     // side rails and feet
      box([.24,2.6,.27],[s*6.75,-2.75,-.15],1); box([.24,2.6,.27],[s*6.75,-2.75,10.7],1);
      box([.17,1.42,.20],[s*6.75,1.10,5.20],1); box([.17,1.42,.20],[s*6.75,1.10,8.05],1); box([.21,.14,2.12],[s*6.75,2.66,6.38],2);   // the castle: two posts and a cap each side, holding the shafts
    }
    rod([6.55,L.beam,L.beam],[0,-L.beam-.012,0],'breast'); rod([6.55,.34,.34],[0,-.34,L.back]);
    for(const s of [-1,1]) box([.13,3.35,.15],[s*6.18,2.05,0],1,'beater');
    box([6.32,.17,.30],[0,4.62,.10],0,'beater'); box([6.32,.15,.17],[0,6.30,.02],0,'beater');
    for(let s=0;s<4;s++){ box([5.72,.11,.085],[0,L.top,L.shafts[s]],0,'shaft'+s); for(const e of [-1,1]) box([.085,1.15,.07],[e*5.66,.30,L.shafts[s]],1,'shaft'+s); }
    this.glyphTex=gl.createTexture(); this.uv=new Map();
  }
  setDraft(D){ // D: {warp, weft, ends, rows}
    this.D=D; const n=D.ends, w=L.W/n; this.endW=w;
    this.x=Float32Array.from({length:n},(_,i)=>(i+.5-n/2)*w);
    this.letters=this.#lettersOf(D); this.#atlas(D);
  }
  /* the sentence, spread across the loom like a line of music. Each letter hangs over the shaft it asks for, on a leader line, and moves with it */
  letterY(s,lift){ return (7.05+s*.20-L.shafts[s]*.616)/.788+lift*.62; }
  #lettersOf(D){
    const G=D.graphemes, n=G.length, step=Math.min(.62,(L.W+.6)/Math.max(1,n)), out=[];
    G.forEach((g,k)=>{ const s=D.shaftOfLetter[k]; if(s>=0) out.push({x:(k-(n-1)/2)*step,s,k,g}); });
    this.letterSize=clamp(step*2.0,.20,1.0); return out;
  }
  persp(s,ps){ return M4.apply(this.st.vp,[0,this.letterY(s,ps.lift[s]),L.shafts[s]])[3]/M4.apply(this.st.vp,[0,this.letterY(1,0),L.shafts[1]])[3]; }
  #atlas(D){
    const gl=this.st.gl, set=[...new Set(D.graphemes.filter((g,k)=>D.shaftOfLetter[k]>=0))], cell=96, cols=10, rows=Math.max(1,Math.ceil(set.length/cols));
    const c=document.createElement('canvas'); c.width=cell*cols; c.height=cell*rows; const g=c.getContext('2d'); g.font=`${Math.round(cell*.86)}px "Jacquard 12","Jacquard 24",serif`; g.textAlign='center'; g.textBaseline='alphabetic'; g.fillStyle='#fff';
    this.uv.clear(); set.forEach((ch,i)=>{ const x=i%cols,y=i/cols|0; g.fillText(ch,(x+.5)*cell,(y+.74)*cell); this.uv.set(ch,[x/cols,y/rows,1/cols,1/rows]); });
    gl.bindTexture(gl.TEXTURE_2D,this.glyphTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  }
  /* fit the loom into a rectangle of the page, in css pixels */
  camera(rect, tight){
    const st=this.st, pitch=.66, at=[0,.1,4.2], dist=21, eye=[0,at[1]+Math.sin(pitch)*dist,at[2]-Math.cos(pitch)*dist];
    const view=M4.look(eye,at), hx=tight?5.75:7.0;
    const pts=[[hx,-.3,-.2],[-hx,-.3,-.2],[0,4.95,L.shafts[3]],[0,-1.75,-.3],[0,.1,L.back+.3]].map(p=>M4.apply(view,p)).map(p=>[p[0]/-p[2],-p[1]/-p[2]]);
    const X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]), x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
    const f=Math.min(rect.w/(x1-x0),rect.h/(y1-y0)), cx=rect.x+rect.w/2-f*(x0+x1)/2, cy=rect.y+rect.h*rect.ay-f*mix(y0,y1,rect.ay);
    st.focal=f; st.eye=eye; st.vp=M4.mul(M4.pinhole(f,cx,cy,st.w,st.h,4,60),view); st.right=[view[0],view[4],view[8]]; st.up=[view[1],view[5],view[9]];
    // light: a window up and to the left, or a lamp standing at the weaver's left hand
    st.sun=V.norm([-.62,.80,-.42]); st.lamp=L.lamp;
    const night=st.look.night; st.shadowOn=Math.abs(night*2-1);
    if(night<.5){ const c=[0,.2,5.2]; st.shadowM=M4.mul(M4.ortho(9.4,8.4,1,40),M4.look(V.add(c,V.mul(st.sun,20)),c)); }
    else st.shadowM=M4.mul(M4.pinhole(.36,.5,.5,1,1,.55,30),M4.look(st.lamp,[1.5,-.9,1.7]));
  }
  #model(o,ps){
    if(o.g==='beater'){ const a=mix(.135,-.108,ps.beat), c=Math.cos(a),s=Math.sin(a), [x,y,d]=o.c, p=L.pivot; return {m:M4.place([x,p[1]+y*c-d*s,p[2]+y*s+d*c],a),a}; }
    if(o.g && o.g[0]==='s'){ const y=ps.lift[+o.g[5]]; return {m:M4.place([o.c[0],o.c[1]+y,o.c[2]],0),a:0}; }
    return {m:o.m||(o.m=M4.place(o.c,0)),a:0};
  }
  draw(t, opt={}){
    const st=this.st, gl=st.gl, D=this.D, ps=pose(D,t), look=st.look, slide=opt.slide||0; this.ps=ps;
    if(opt.idle){ const a=opt.press? Math.sin(Math.PI*Math.min(1,opt.press.a)) : 0; ps.lift=[0,1,2,3].map(s=>opt.press&&inBlock(s,opt.press.s)? -.5*a : .22*a); ps.beat=0; ps.fly=0; ps.q=0; }
    const models=this.timber.map(o=>this.#model(o,ps).m);
    const reedD=y=>{ const a=mix(.135,-.108,ps.beat), r=(y-L.pivot[1])/Math.cos(a); return L.pivot[2]+r*Math.sin(a); };
    const row=L.W/this.web0.ends, wovenLen=ps.woven*row, shuttles=this.#shuttles(ps);

    /* 1. shadows */
    gl.bindFramebuffer(gl.FRAMEBUFFER,st.shadowFb); gl.viewport(0,0,st.shadowSize,st.shadowSize); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(st.pDepth.p); gl.uniformMatrix4fv(st.pDepth.u.uVP,false,st.shadowM);
    this.timber.forEach((o,i)=>{ gl.uniformMatrix4fv(st.pDepth.u.uM,false,models[i]); gl.uniform3fv(st.pDepth.u.uHalf,o.h); gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES,o.mesh.n,o.mesh.type,0); });
    for(const s of shuttles){ gl.uniformMatrix4fv(st.pDepth.u.uM,false,s.m); gl.uniform3f(st.pDepth.u.uHalf,1,1,1); gl.bindVertexArray(st.boat.vao); gl.drawElements(gl.TRIANGLES,st.boat.n,st.boat.type,0); }

    /* 2. timber */
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,st.canvas.width,st.canvas.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    { const {p,u}=st.pSolid; gl.useProgram(p); st.light(u); gl.uniform3fv(u.uInk,look.ink); gl.uniform3fv(u.uWhite,look.white); gl.uniform3fv(u.uShade,look.shade);
      this.timber.forEach((o,i)=>{ gl.uniformMatrix4fv(u.uM,false,models[i]); gl.uniform3fv(u.uHalf,o.h); gl.uniform1i(u.uKind,o.kind); gl.uniform1i(u.uLong,o.long); gl.uniform1f(u.uSeed,o.seed); gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES,o.mesh.n,o.mesh.type,0); }); }
    /* the web */
    { const {p,u}=st.pCloth; gl.useProgram(p); st.light(u); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,st.weaveTex); gl.uniform1i(u.uWeave,1); gl.uniform2fv(u.uPer,this.web0.per); gl.uniform1f(u.uWoven,ps.woven); gl.uniform1f(u.uRow,row); gl.uniform1f(u.uEnds,this.web0.ends); gl.uniform1f(u.uSlide,slide); gl.uniform3fv(u.uDyeLin,look.dye); gl.uniform3fv(u.uNat,look.nat);
      gl.bindVertexArray(this.web.vao); gl.drawElements(gl.TRIANGLES,this.web.n,this.web.type,0); }
    /* shuttles, outlined by a slightly fatter copy of themselves */
    { const {p,u}=st.pShuttle; gl.useProgram(p); st.light(u); gl.uniform3fv(u.uInk,look.ink); gl.uniform3fv(u.uWhite,look.white); gl.uniform3fv(u.uShade,look.shade); gl.uniform2f(u.uView,st.canvas.width,st.canvas.height); gl.bindVertexArray(st.boat.vao);
      for(const s of shuttles){ gl.uniformMatrix4fv(u.uM,false,s.m); gl.uniform3fv(u.uYarn,s.yarn); for(const grow of [1.35*st.dpr,0]){ gl.uniform1f(u.uGrow,grow); gl.enable(gl.CULL_FACE); gl.cullFace(grow? gl.FRONT : gl.BACK); gl.frontFace(gl.CCW); gl.drawElements(gl.TRIANGLES,st.boat.n,st.boat.type,0); } } gl.disable(gl.CULL_FACE); }

    /* 3. lines, back to front */
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const ink=look.line, th=look.thread, n=D.ends, P=D.warp.length, X=this.x;
    // when threads run closer together than a pen can draw, draw every third or fifth (an odd step, so all four shafts still show)
    const gap=this.endW*st.focal/M4.apply(st.vp,[0,0,L.fell])[3]; let step=1; if(gap<Math.max(1.05,1.5/st.dpr)) while(gap*step<Math.max(1.6,2.6/st.dpr)) step+=2;
    const tw=this.endW*step*.56, first=step>>1, shown=n/step;
    this.timber.forEach((o,i)=>this.#edges(o,models[i],ink));
    // warp behind the reed
    const reed0=reedD(0), eye=L.shafts, grow=opt.grow==null?1:opt.grow;
    for(let i=first;i<n;i+=step){ const s=D.warp[i%P].s, y=ps.lift[s], d=eye[s]; st.line([X[i],y,d],[X[i],-.012,L.back],tw,.8,1,i*.37,th,.92*grow); }
    // heddles
    const ha=clamp(1.15-shown/520,.35,.8);
    for(let s=3;s>=0;s--) for(let i=first;i<n;i+=step) if(D.warp[i%P].s===s){ const y=ps.lift[s], x=X[i]; st.line([x,L.top-.09+y,eye[s]],[x,-1.0+y,eye[s]],0,.7,0,i*.71,ink,.42*ha*grow); st.line([x,y-.07,eye[s]],[x,y+.07,eye[s]],0,1.5,0,i*.3,ink,.75*ha*grow); }
    const yReed=(y,d)=>{ const k=(L.rest-L.fell)/(d-L.fell); return mix(0,y,k); };   // height of a thread where it meets the reed
    const rd=reedD(.2), at=(s)=>{ const y=ps.lift[s], d=eye[s]; return mix(0,y,(rd-L.fell)/(d-L.fell)); };
    for(let i=first;i<n;i+=step){ const s=D.warp[i%P].s; st.line([X[i],at(s),rd],[X[i],ps.lift[s],eye[s]],tw,.8,1,i*.37,th,.96*grow); }
    st.flushLines();
    // reed: the comb the threads run through
    { const a0=-.42,a1=1.06, m=Math.min(150,Math.max(70,Math.round(shown/2))); const col=ink; for(let i=0;i<=m;i++){ const x=(i/m-.5)*12.2; st.line([x,a0,reedD(a0)],[x,a1,reedD(a1)],0,.75,0,i*.17,col,.40); } st.flushLines(); }
    // front of the shed: low threads, then the weft, then the raised threads over it
    const seg=(low)=>{ for(let i=first;i<n;i+=step){ const s=D.warp[i%P].s, y=ps.lift[s]; if((y<.1)!==low) continue; st.line([X[i],0,L.fell],[X[i],at(s),rd],tw,.8,1,i*.37,th,grow); } };
    seg(true); this.#weft(ps,shuttles,reedD,false); st.flushLines();
    seg(false); st.flushLines();
    // warp not woven yet (or just bared, when an old web is cut off and runs away): along the web's path, over the beam
    const end=this.path[this.path.length-1].dist, at2=u=>{ let i=1; while(i<this.path.length-1&&this.path[i].dist<u) i++; const p=this.path[i-1],q=this.path[i],k=clamp((u-p.dist)/(q.dist-p.dist)); return [mix(p.y,q.y,k)+.01,mix(p.d,q.d,k)]; };
    const bare=(d0,d1)=>{ if(d1-d0<.02) return; const stops=[d0,...this.path.filter(p=>p.dist>=L.fell-.02).map(p=>p.dist).filter(u=>u>d0+.01&&u<d1-.01),d1].map(at2); for(let i=first;i<n;i+=step) for(let q=0;q+1<stops.length;q++) st.line([X[i],...stops[q]],[X[i],...stops[q+1]],tw,.8,1,i*.37,th,grow); st.flushLines(); };
    if(slide>0) bare(0,Math.min(slide,end)); bare(Math.min(end,slide+wovenLen),end);
    st.lantern(L.lamp,2.52,1); const cur=D.weft[((ps.row%D.weft.length)+D.weft.length)%D.weft.length];
    for(let s=3;s>=0;s--) for(const l of this.letters) if(l.s===s){ const lit=!opt.idle&&!D.crossed&&l.k===cur.k; st.line([l.x*this.persp(s,ps)*.985,L.top+.11+ps.lift[s],L.shafts[s]],[l.x*this.persp(s,ps),this.letterY(s,ps.lift[s])-.04,L.shafts[s]],0,lit?1.7:.95,0,l.k*.31,lit?opt.accent:ink,lit?1:.55); }
    st.flushLines();
    /* 4. letters standing on their shafts */
    this.#letters(ps,opt); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  #shuttles(ps){
    const out=[], look=this.st.look, toS=c=>c.map(v=>Math.pow(v,1/2.2)), row=ps.row, end=5.78;
    const park=(side)=>[side*5.92,.16,.02], race=(side)=>[side*end,-.12,L.shed];
    // the pattern shuttle flies on pick 0, the tabby shuttle on pick 1; while one flies the other is carried back to the beam
    for(const which of [0,1]){ const flying=ps.pick===which, dir=ps.side; let p;
      if(flying){ const a=race(-dir), b=race(dir), lift=smooth(0,.14,ps.q); const from=park(-dir), s0=from.map((v,i)=>mix(v,a[i],lift)); s0[1]+=Math.sin(lift*Math.PI)*.5; p=s0.map((v,i)=>mix(v,b[i],ps.fly)); const off=smooth(.62,.98,ps.q); if(ps.fly>=1){ const to=park(dir); p=b.map((v,i)=>mix(v,to[i],off)); p[1]+=Math.sin(off*Math.PI)*.5; } }
      else { const done = which<ps.pick; p=park(done? dir : (which>ps.pick? -dir : dir)); }
      const tilt=0; out.push({which,p,flying,m:M4.place(p,tilt),yarn:which===0? toS(look.dye):toS(look.nat)}); }
    return out;
  }
  #weft(ps,shuttles,reedD){
    const st=this.st, sh=shuttles[ps.pick], dir=ps.side, q=ps.q; if(q<.02||ps.beat>=.999&&q>.755) return;
    const col=ps.pick===0? st.look.dye.map(v=>Math.pow(v,1/2.2)*1.12) : st.look.thread, w=this.endW*(ps.pick===0? 1.02:.5), min=ps.pick===0?1.7:.9, style=ps.pick===0?2:1;
    if(q>.76) return;
    const from=[-dir*5.02,0,L.fell-.02], tail=[sh.p[0]-dir*.80,.0,L.shed], reach=ps.fly>=1? [dir*5.02,0,L.shed] : tail; if((reach[0]-from[0])*dir<=.05) return;
    const N=14; let prev=from; const lim=reedD(0)-.05;
    for(let i=1;i<=N;i++){ const u=i/N, x=mix(from[0],reach[0],u), d=Math.min(lim,mix(L.fell,L.shed,1-Math.pow(1-u,2.2))), c=[x,.0,d]; st.line(prev,c,w,min,style,.4,col,1); prev=c; }
    if(ps.fly>=1) st.line(prev,[sh.p[0]-dir*.7,sh.p[1]+.02,sh.p[2]],w*.8,min*.8,style,.4,col,1);
  }
  #edges(o,m,ink){
    const st=this.st,[a,b,c]=o.h, T=p=>{ const q=M4.apply(m,p); return [q[0],q[1],q[2]]; };
    if(o.kind===1){ // round beam: two silhouette lines, and a rim at each end
      const r=o.h[1], cy=o.c[1], cd=o.c[2], ey=st.eye[1]-cy, ed=st.eye[2]-cd, th=Math.atan2(ey,ed), al=Math.acos(r/Math.hypot(ey,ed));
      for(const s of [-1,1]){ const g=th+s*al, y=cy+Math.sin(g)*r, d=cd+Math.cos(g)*r; if(o.g==='breast') for(const e of [-1,1]) st.line([e*5.05,y,d],[e*a,y,d],0,1.35,0,o.seed+s*.2,ink,1); else st.line([-a,y,d],[a,y,d],0,1.35,0,o.seed+s*.2,ink,1); }
      for(const s of [-1,1]){ let p=null; for(let i=0;i<=20;i++){ const g=i/20*2*Math.PI, q=[s*a,cy+Math.sin(g)*r,cd+Math.cos(g)*r]; if(p) st.line(p,q,0,1.2,0,.5,ink,.95); p=q; } }
      return; }
    let i=0; for(const y of [-1,1]) for(const z of [-1,1]) st.line(T([-a,y*b,z*c]),T([a,y*b,z*c]),0,1.3,0,o.seed+(i++)*.13,ink,.95);
    for(const x of [-1,1]) for(const z of [-1,1]) st.line(T([x*a,-b,z*c]),T([x*a,b,z*c]),0,1.3,0,o.seed+(i++)*.13,ink,.95);
    for(const x of [-1,1]) for(const y of [-1,1]) st.line(T([x*a,y*b,-c]),T([x*a,y*b,c]),0,1.3,0,o.seed+(i++)*.13,ink,.95);
  }
  #letters(ps,opt){
    const st=this.st,gl=st.gl,D=this.D, W=D.weft, cur=W[((ps.row%W.length)+W.length)%W.length], g=st.gly, sz0=this.letterSize; let n=0;
    // far shafts first, so nearer letters are drawn over them
    for(let s=3;s>=0;s--) for(const l of this.letters){ if(l.s!==s||n>=2400) continue; const uv=this.uv.get(l.g); if(!uv) continue;
      const lit=!opt.idle && !D.crossed && l.k===cur.k, up=clamp((ps.lift[s]-L.down)/(L.up-L.down)), sz=lit? Math.max(sz0*1.2,336/st.focal) : sz0, y=this.letterY(s,ps.lift[s]), c=lit? opt.accent : st.look.line, o=n++*12;
      g[o]=l.x*this.persp(s,ps); g[o+1]=y-.20*sz; g[o+2]=L.shafts[s]; g[o+3]=sz; g[o+4]=uv[0]; g[o+5]=uv[1]; g[o+6]=uv[2]; g[o+7]=uv[3]; g[o+8]=c[0]; g[o+9]=c[1]; g[o+10]=c[2]; g[o+11]=lit?1:mix(1,.66,up); }
    if(!n) return; const {p,u}=st.pGlyph; gl.useProgram(p); st.light(u); gl.uniform3fv(u.uR,st.right); gl.uniform3fv(u.uU,st.up); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.glyphTex); gl.uniform1i(u.uAtlas,1);
    gl.bindVertexArray(st.glyVao); gl.bindBuffer(gl.ARRAY_BUFFER,st.glyVb); gl.bufferSubData(gl.ARRAY_BUFFER,0,g,0,n*12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);
  }
}
