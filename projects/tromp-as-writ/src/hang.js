/* The finished cloth, hung on a nail. A grid of points held together by threads (Verlet integration), so it can be tugged;
   beside it a weaver's glass showing the crossing under the pointer at the size of real yarn. */
class Hang {
  constructor(stage){
    this.st=stage; const gl=stage.gl;
    this.pHang=makeProgram(gl,'hang',`in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP; out vec3 vW,vN; out vec2 vUV; void main(){ vW=aPos; vN=aNor; vUV=aUV; gl_Position=uVP*vec4(aPos,1.); }`,
      `in vec3 vW,vN; in vec2 vUV; out vec4 o; uniform sampler2D uBack; uniform float uEnds,uRows; uniform vec3 uDyeLin; ${LIGHT_GLSL} ${NOISE_GLSL} ${CLOTH_GLSL}
      void main(){ vec2 p=vec2(vUV.x*uEnds,(1.-vUV.y)*uRows); vec3 N=normalize(vN), Va=normalize(uEye-vW); bool face=dot(N,Va)>0.;
        vec4 a=texture(uWeave,p/uPer), b=texture(uBack,p/uPer), t=face? a : b; if(!face) N=-N;
        vec3 T=normalize(vec3(1,0,0)-N*N.x), B=cross(T,N); if(B.y<0.) B=-B; vec2 nm=(t.ba*2.-1.)*.95;
        vec3 n=normalize(T*nm.x+B*nm.y+N*sqrt(max(.05,1.-dot(nm,nm))));
        vec3 alb=clothColour(t,p,uDyeLin); 
        float form=dot(N,uSun), df=max(0.,dot(n,uSun)*.72+.28)*mix(.62,1.,smoothstep(-.1,.75,form));
        vec3 day=alb*(df*1.62*vec3(1.,.985,.95)+vec3(.21,.25,.32)*(.6+.4*N.y+.2));
        vec3 Ld=uLamp-vW; float ll=lampAt(vW)*max(0.,dot(n,normalize(Ld))*1.05+.12);
        vec3 nite=alb*(ll*2.5*vec3(1.,.66,.36)+vec3(.022,.032,.058));
        vec3 c=mix(day,nite,uNight)*(face?1.:.80);
        c*=mix(.62,1.,smoothstep(0.,.018,vUV.y));                        // tucked under the rod
        o=vec4(filmic(c),1.); }`,['aPos','aNor','aUV']);
    /* its shadow on the wall, hatched */
    this.pCast=makeProgram(gl,'cast',`in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP; uniform vec3 uFrom; uniform vec3 uHalf,uOff; uniform float uWall,uLampish; void main(){ vec3 q=aPos*uHalf+uOff, dir=mix(-uFrom,q-uFrom,uLampish), w=q+dir*((uWall-q.z)/max(.05,dir.z)); vec4 p=uVP*vec4(w,1.); p.z=.995*p.w; gl_Position=p; }`,
      `out vec4 o; uniform vec3 uInk; uniform float uPx,uNight; ${NOISE_GLSL}
      void main(){ vec2 q=gl_FragCoord.xy/uPx; float v=(q.x*.80+q.y)/4.8+ (vn(q*.012)-.5)*.9, w=.34+.22*vn(q*.03+7.); float d=abs(fract(v)-.5)*4.8; float a=clamp((w*4.8*.5-d)*uPx*.5+.5,0.,1.)*mix(.62,.80,uNight); a=max(a,.14); o=vec4(uInk,1.)*a; }`,['aPos','aNor','aUV']);
    /* the glass: the same weave, evaluated per pixel instead of read from a texture */
    this.pGlass=makeProgram(gl,'glass',`in vec2 aP; void main(){ gl_Position=vec4(aP,0,1); }`,`out vec4 o; uniform vec2 uRes,uAt; uniform float uSpan,uNight,uFlat; uniform vec3 uDyeLin,uNat; ${WEAVE} ${NOISE_GLSL}
      void main(){ vec2 q=(gl_FragCoord.xy-.5*uRes)/uRes.x, p=uAt+q*uSpan; Yarn y=Yarn(0.,vec3(0),0.,0.); vec3 acc=vec3(0);
        for(int s=0;s<2;s++){ vec2 r=p+(s==0? vec2(-.25,.12):vec2(.25,-.12))*uSpan/uRes.x; y=cloth(r,1.); float hd, ha=hairs(r,hd); y.dye=mix(y.dye,hd,ha*.75); y.shade=mix(y.shade,1.12,ha*.6);
          float j=floor(r.y); vec3 dye=uDyeLin*(.90+.18*hash1(mod(j,977.)*3.1))*(.90+.20*vn(vec2(r.x*.045+j*.31,r.y*.10)));
          vec3 alb=mix(uNat*(.96+.07*hash1(floor(r.x)*1.7)),dye,y.dye)*y.shade;
          vec3 L=normalize(vec3(-.55,.75,.95)); float df=max(0.,dot(y.n,L)*.76+.24), sp=pow(max(0.,dot(y.n,normalize(L+vec3(0,0,1)))),20.)*.05*(1.-y.dye);
          vec3 day=alb*(df*1.62*vec3(1.,.985,.95)+vec3(.20,.23,.29))+sp, nite=alb*(df*1.75*vec3(1.,.70,.40)+vec3(.03,.045,.08))+sp*vec3(1.,.7,.4);
          acc+=mix(day,nite,uNight)*.5; }
        acc*=1.-.34*smoothstep(.30,.72,length(q))*(1.-uFlat); acc=acc/(1.+acc*.2); o=vec4(pow(acc,vec3(1./2.2)),1.); }`,['aP']);
    this.pShow=makeProgram(gl,'show',`in vec2 aQ; uniform vec4 uRect; uniform vec2 uView; out vec2 vUV; void main(){ vUV=aQ*.5+.5; vec2 p=(uRect.xy+vec2(vUV.x,1.-vUV.y)*uRect.zw)/uView; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1); }`,`in vec2 vUV; out vec4 o; uniform sampler2D uTex; void main(){ o=texture(uTex,vUV); }`,['aQ']);
    this.nx=44; this.ny=54; this.W=10; this.wall=1.0; this.fresh=true; this.late=0;
  }
  setDraft(D){ // a new cloth is rolled on its rod and about to drop; an edited one stays where it hangs and only changes
    this.D=D; this.H=clamp(this.W*D.rows/D.ends,7,17); if(this.fresh||!this.p) this.#roll(); this.setBack(D); this.glassKey='';
  }
  #roll(){
    const {nx,ny,W}=this, n=nx*ny; this.fresh=false; this.len=this.H; this.dx=W/(nx-1); this.unroll=.05; this.age=0; this.grab=this.push=null;
    if(!this.mesh){ this.p=new Float32Array(n*3); this.o=new Float32Array(n*3); this.scr=new Float32Array(n*2); const v=this.v=new Float32Array(n*8), ix=new Uint16Array((nx-1)*(ny-1)*6); let q=0;
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=j*nx+i; v[k*8+6]=i/(nx-1); v[k*8+7]=j/(ny-1); if(i<nx-1&&j<ny-1){ ix[q++]=k;ix[q++]=k+1;ix[q++]=k+nx;ix[q++]=k+1;ix[q++]=k+nx+1;ix[q++]=k+nx; } }
      this.mesh=this.st.mesh(v,ix,true); }
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=(j*nx+i)*3; this.p[k]=(i/(nx-1)-.5)*W; this.p[k+1]=-j*this.len/(ny-1)*this.unroll; this.p[k+2]=-.14-.05*Math.sin(j*.9); }
    this.o.set(this.p);
  }
  setBack(D){ // the reverse of overshot is the same draft two blocks along: bake it as its own texture
    const gl=this.st.gl, S=1024, pw=D.warp.length, pf=D.weft.length, tmp=this.st.draftTexture(D,null,2);
    if(!this.back){ this.back=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,this.back); gl.texStorage2D(gl.TEXTURE_2D,11,gl.RGBA8,S,S); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); this.backFb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.backFb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.back,0); }
    gl.bindTexture(gl.TEXTURE_2D,tmp); gl.bindFramebuffer(gl.FRAMEBUFFER,this.backFb); gl.viewport(0,0,S,S); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const {p,u}=this.st.pBake; gl.useProgram(p); gl.uniform1i(u.uDraft,0); gl.uniform2i(u.uPeriod,pw,pf); gl.uniform2f(u.uRes,S,S); gl.bindVertexArray(this.st.fullVao); gl.drawArrays(gl.TRIANGLES,0,3); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(gl.TEXTURE_2D,this.back); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteTexture(tmp);
  }
  /* ---------- cloth physics ---------- */
  step(dt,time,calm){ // a fixed clock of 120 beats a second, whatever the screen refreshes at
    this.age+=dt; this.unroll=calm?1:Math.min(1,this.unroll+dt*(.35+this.unroll*2.6)); this.len+=(this.H-this.len)*(calm?1:1-Math.exp(-dt*7));
    this.late=Math.min(.05,this.late+dt); let n=calm&&this.age<.2? 240 : Math.floor(this.late*120); this.late-=Math.min(this.late,n/120);
    for(;n>0;n--) this.#sub(1/120,time,calm);
  }
  #sub(h,time,calm){
    const {p,o,nx,ny,dx}=this, dy=this.len/(ny-1)*this.unroll, h2=h*h, damp=.988, wind=calm?0:1, gx=Math.sin(time*.31)*.5+Math.sin(time*.83)*.3;
    for(let j=1;j<ny;j++) for(let i=0;i<nx;i++){ const k=(j*nx+i)*3, fx=p[k], fy=p[k+1];
      const w=wind*(Math.sin(fx*.55+time*1.15+fy*.18)*.9+Math.sin(fx*.23-time*.71+fy*.35)*1.3+gx*1.6)*(j/ny);
      for(let a=0;a<3;a++){ const q=p[k+a], vv=(q-o[k+a])*damp; o[k+a]=q; p[k+a]=q+vv+(a===1?-15:a===2? w : w*.10)*h2; } }
    if(this.push){ const P=this.push; for(let j=1;j<ny;j++) for(let i=0;i<nx;i++){ const k=(j*nx+i)*3, ax=p[k]-P.x, ay=p[k+1]-P.y, r=ax*ax+ay*ay; if(r<2.6){ const f=(1-r/2.6)*.5; p[k]+=P.vx*f*.05; p[k+1]+=P.vy*f*.03; p[k+2]+=Math.min(.05,Math.hypot(P.vx,P.vy)*.05)*f; } } P.vx*=.86; P.vy*=.86; if(Math.abs(P.vx)+Math.abs(P.vy)<.002) this.push=null; }
    const link=(a,b,L,s)=>{ const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2], l=Math.sqrt(x*x+y*y+z*z)||1e-6, f=(l-L)/l*s, pa=a<nx*3?0:1, pb=b<nx*3?0:1, t=pa+pb; if(!t) return; const fa=f*pa/t, fb=f*pb/t; p[a]+=x*fa;p[a+1]+=y*fa;p[a+2]+=z*fa;p[b]-=x*fb;p[b+1]-=y*fb;p[b+2]-=z*fb; };
    const dg=Math.hypot(dx,dy);
    for(let it=0;it<9;it++){
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=(j*nx+i)*3; if(i<nx-1) link(k,k+3,dx,1); if(j<ny-1) link(k,k+nx*3,dy,1); if(i<nx-1&&j<ny-1&&(it&1)){ link(k,k+nx*3+3,dg,.35); link(k+3,k+nx*3,dg,.35); } if(it===0||it===5){ if(i<nx-3) link(k,k+9,dx*3,.16); if(j<ny-3) link(k,k+nx*9,dy*3,.12); } }
      if(this.grab){ const G=this.grab; for(const c of G.pts){ const k=c.k; if(k<nx*3) continue; p[k]+=(G.x+c.dx-p[k])*c.w; p[k+1]+=(G.y+c.dy-p[k+1])*c.w; p[k+2]+=(G.z-p[k+2])*c.w*.8; } }
    }
    const wl=this.wall-.06; for(let k=nx*3+2;k<p.length;k+=3) if(p[k]>wl){ p[k]=wl; o[k-2]+=(p[k-2]-o[k-2])*.4; o[k-1]+=(p[k-1]-o[k-1])*.4; }
  }
  /* ---------- camera and pointer ---------- */
  camera(rect,W,H,solo){ // where the cloth hangs and where the glass lies, in css pixels. solo: no glass, for the poster
    const st=this.st, long=this.len, wide=rect.w>=760&&!solo, eye=[0,0,-30], view=M4.look(eye,[0,0,0]); let c, g;
    if(wide){ const gs=Math.min(400,rect.h*.76,rect.w*.36), cw=Math.min(rect.w*.50,rect.h*this.W/(long+2.7)), gap=Math.min(96,rect.w*.07), tot=cw+gap+gs+30, x0=rect.x+(rect.w-tot)/2; c={x:x0,y:rect.y,w:cw,h:rect.h-4}; g={x:x0+cw+gap+30,y:rect.y+(rect.h-gs)/2+8,s:gs}; }
    else { const gs=Math.min(212,rect.w*.46,rect.h*.40); c={x:rect.x+6,y:rect.y,w:rect.w-12,h:rect.h-4}; g={x:this.left?rect.x+26:rect.x+rect.w-gs-10,y:rect.y+rect.h-gs-8,s:gs,over:true}; }
    const top=1.55,bot=-long-.75, f1=Math.min(c.w/(this.W+1.5),c.h/(top-bot))*30; // px per unit at 30 away
    const cx=c.x+c.w/2, cy=c.y+(c.h-(top-bot)*f1/30)/2+top*f1/30;
    st.focal=f1; st.eye=eye; st.vp=M4.mul(M4.pinhole(f1,cx,cy,W,H,4,60),view); st.right=[1,0,0]; st.up=[0,1,0]; st.sun=V.norm([-.55,.62,-.78]); st.lamp=[-this.W*.5-2.6,-long*.10,-8]; this.lamp=[-this.W*.5-2.5,-2.3,-.6]; this.lampShown=cx-(this.W*.5+3.1)*f1/30>rect.x; st.shadowOn=0; st.shadowM=st.vp;
    this.glass=g; this.toWorld=(x,y)=>[(x-cx)/f1*30,-(y-cy)/f1*30];
  }
  screen(){ const {p,scr,st}=this, m=st.vp; for(let k=0,q=0;k<p.length;k+=3,q+=2){ const x=p[k],y=p[k+1],z=p[k+2], w=m[3]*x+m[7]*y+m[11]*z+m[15]; scr[q]=((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*st.w; scr[q+1]=(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*st.h; } }
  inGlass(x,y,m){ const G=this.glass; return this.at&&x>G.x-34-m&&x<G.x+G.s+12+m&&y>G.y-32-m&&y<G.y+G.s+12+m; }
  /* on a small screen the glass lies on the cloth: slide it to the other side when it would hide what it is showing */
  clear(){ if(this.at&&this.glass.over){ const [x,y]=this.where(this.at.i,this.at.j); if(this.inGlass(x,y,6)) this.left=!this.left; } }
  pick(x,y){ // which square of the grid is under the pointer
    const {scr,nx,ny}=this, tri=(a,b,c)=>{ const ax=scr[a*2],ay=scr[a*2+1],bx=scr[b*2]-ax,by=scr[b*2+1]-ay,cx=scr[c*2]-ax,cy=scr[c*2+1]-ay, d=bx*cy-by*cx; if(Math.abs(d)<1e-6) return null; const px=x-ax,py=y-ay, u=(px*cy-py*cx)/d, v=(bx*py-by*px)/d; return u>=0&&v>=0&&u+v<=1?[u,v]:null; };
    let best=null,bz=1e9; for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const a=j*nx+i; let r=tri(a,a+1,a+nx),u,v; if(r){ u=i+r[0]; v=j+r[1]; } else if((r=tri(a+1,a+nx+1,a+nx))){ u=i+1-r[1]; v=j+r[0]+r[1]; } else continue; const z=this.p[a*3+2]; if(z<bz){ bz=z; best={u:u/(nx-1),v:v/(ny-1),k:a}; } }
    return best;
  }
  hold(x,y,hit){ const [wx,wy]=this.toWorld(x,y), {p,nx,ny}=this, pts=[], ci=hit.k%nx, cj=hit.k/nx|0; for(let j=cj-3;j<=cj+4;j++) for(let i=ci-3;i<=ci+4;i++){ if(i<0||j<1||i>=nx||j>=ny) continue; const r=Math.hypot(i-ci-.5,j-cj-.5); if(r<3.4){ const k=(j*nx+i)*3; pts.push({k,dx:p[k]-wx,dy:p[k+1]-wy,w:.62*(1-r/3.8)}); } } this.grab={x:wx,y:wy,z:-1.5,pts}; }
  drag(x,y){ if(this.grab){ const [wx,wy]=this.toWorld(x,y), lim=6; this.grab.x=clamp(wx,-this.W/2-lim,this.W/2+lim); this.grab.y=Math.min(1,wy); } }
  brush(x,y,dx,dy){ const [wx,wy]=this.toWorld(x,y), s=30/this.st.focal; this.push={x:wx,y:wy,vx:clamp(dx*s,-1.4,1.4),vy:clamp(-dy*s,-1.4,1.4)}; }
  /* ---------- drawing ---------- */
  draw(time){
    const st=this.st,gl=st.gl,D=this.D,look=st.look,{p,v,nx,ny}=this;
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=j*nx+i,a=k*3,l=(i?k-1:k)*3,r=(i<nx-1?k+1:k)*3,u=(j?k-nx:k)*3,d=(j<ny-1?k+nx:k)*3; const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2],bx=p[u]-p[d],by=p[u+1]-p[d+1],bz=p[u+2]-p[d+2]; let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax; const L=1/(Math.hypot(x,y,z)||1), o=k*8; v[o]=p[a];v[o+1]=p[a+1];v[o+2]=p[a+2];v[o+3]=x*L;v[o+4]=y*L;v[o+5]=z*L; }
    gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh.vb); gl.bufferSubData(gl.ARRAY_BUFFER,0,v); this.screen();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,st.canvas.width,st.canvas.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    // shadow: each pixel hatched once, however the cloth folds
    { const {p:pr,u}=this.pCast, n=look.night; gl.useProgram(pr); gl.uniformMatrix4fv(u.uVP,false,st.vp); gl.uniform3fv(u.uFrom,n<.5?st.sun:st.lamp); gl.uniform1f(u.uLampish,n<.5?0:1); gl.uniform1f(u.uWall,this.wall); gl.uniform3fv(u.uInk,look.ink); gl.uniform1f(u.uPx,st.dpr); gl.uniform1f(u.uNight,n); gl.depthFunc(gl.LESS);
      gl.uniform3f(u.uHalf,1,1,1); gl.uniform3f(u.uOff,0,0,0); gl.bindVertexArray(this.mesh.vao); gl.drawElements(gl.TRIANGLES,this.mesh.n,this.mesh.type,0);
      gl.uniform3f(u.uHalf,this.W/2+.55,.13,.13); gl.uniform3f(u.uOff,0,.02,0); gl.bindVertexArray(st.round.vao); gl.drawElements(gl.TRIANGLES,st.round.n,st.round.type,0); gl.depthFunc(gl.LEQUAL); }
    // rod
        { const {p:pr,u}=st.pSolid; gl.useProgram(pr); st.light(u); gl.uniform3fv(u.uInk,look.ink); gl.uniform3fv(u.uWhite,look.white); gl.uniform3fv(u.uShade,look.shade); gl.uniformMatrix4fv(u.uM,false,M4.place([0,.02,0],0)); gl.uniform3f(u.uHalf,this.W/2+.55,.13,.13); gl.uniform1i(u.uKind,1); gl.uniform1i(u.uLong,0); gl.uniform1f(u.uSeed,.4); gl.bindVertexArray(st.round.vao); gl.drawElements(gl.TRIANGLES,st.round.n,st.round.type,0); }
    { const {p:pr,u}=this.pHang; gl.useProgram(pr); st.light(u); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,st.weaveTex); gl.uniform1i(u.uWeave,1); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,this.back); gl.uniform1i(u.uBack,3); gl.uniform2f(u.uPer,D.warp.length,D.weft.length); gl.uniform1f(u.uEnds,D.ends); gl.uniform1f(u.uRows,D.rows); gl.uniform3fv(u.uDyeLin,look.dye); gl.uniform3fv(u.uNat,look.nat); gl.bindVertexArray(this.mesh.vao); gl.drawElements(gl.TRIANGLES,this.mesh.n,this.mesh.type,0); }
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const ink=look.line, w=this.W/2, e=w+.42; let s=0; const ln=(a,b,m=1.3,al=1)=>st.line(a,b,0,m,0,(s++)*.217,ink,al);
    for(const q of [-1,1]){ ln([q*w,.15,0],[q*(w+.55),.15,0]); ln([q*w,-.11,0],[q*(w+.55),-.11,0]); ln([q*(w+.55),.15,0],[q*(w+.55),-.11,0]); ln([q*e,.17,-.02],[0,1.30,.6],1.15); ln([q*e-.05,.17,-.05],[q*e-.05,-.13,-.05],1.6); ln([q*e+.05,.17,-.05],[q*e+.05,-.13,-.05],1.6); }
    { let pr=null; for(let i=0;i<=10;i++){ const a=i/10*2*Math.PI,c=[Math.cos(a)*.11,1.34+Math.sin(a)*.11,.55]; if(pr) ln(pr,c,1.7); pr=c; } }
    // fringe
    const th=look.thread, tw=this.W/D.ends*.62; for(let i=0;i<D.ends;i++){ const u=(i+.5)/D.ends*(nx-1), a=Math.floor(u), f=u-a, k=((ny-1)*nx+a)*3, m=k+3, up=k-nx*3; const x=mix(p[k],p[m],f),y=mix(p[k+1],p[m+1],f),z=mix(p[k+2],p[m+2],f), dx=p[k]-p[up],dy=p[k+1]-p[up+1],dz=p[k+2]-p[up+2],l=.46/(Math.hypot(dx,dy,dz)||1)*(.86+.28*((i*.618)%1)); const j=Math.sin(i*2.4)*.05; st.line([x,y+.03,z],[x+dx*l*.6+j,y+dy*l*.55-.05,z+dz*l*.6],tw,.7,1,i*.3,th,.98); st.line([x+dx*l*.6+j,y+dy*l*.55-.05,z+dz*l*.6],[x+dx*l*.8+j*1.9,y+dy*l*.9-.16,z+dz*l],tw,.7,1,i*.3,th,.98); }
    st.flushLines();
    // a lantern on a nail of its own, where there is room for one
    if(this.lampShown){ const [x,,z]=this.lamp; st.lantern(this.lamp,1.34,1.75); let pr=null; for(let i=0;i<=8;i++){ const a=i/8*2*Math.PI, c=[x+Math.cos(a)*.07,1.36+Math.sin(a)*.07,z]; if(pr) st.line(pr,c,0,1.7,0,i*.2,ink,1); pr=c; } st.flushLines(); }
    else if(look.night>.02) st.glow(this.lamp,look.night);
    // the glass
    if(this.at){ const G=this.glass, key=[this.at.i,this.at.j,look.night.toFixed(2),...look.dye.map(c=>c.toFixed(3)),G.s].join(), S=Math.min(900,Math.round(G.s*st.dpr)); 
      if(key!==this.glassKey){ this.glassKey=key; if(!this.gTex||this.gS!==S){ if(this.gTex) gl.deleteTexture(this.gTex); this.gS=S; this.gTex=gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.gTex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,S,S); for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR); this.gFb=this.gFb||gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.gFb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.gTex,0); }
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.gFb); gl.viewport(0,0,S,S); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); const {p:pr,u}=this.pGlass; gl.useProgram(pr); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,st.draftTex); gl.uniform1i(u.uDraft,0); gl.uniform2i(u.uPeriod,D.warp.length,D.weft.length); gl.uniform2f(u.uRes,S,S); gl.uniform2f(u.uAt,this.at.i+.5,this.at.j+.5); gl.uniform1f(u.uSpan,this.span()); gl.uniform1f(u.uFlat,0); gl.uniform1f(u.uNight,look.night); gl.uniform3fv(u.uDyeLin,look.dye); gl.uniform3fv(u.uNat,look.nat); gl.bindVertexArray(st.fullVao); gl.drawArrays(gl.TRIANGLES,0,3); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,st.canvas.width,st.canvas.height); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const {p:pr,u}=this.pShow; gl.useProgram(pr); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.gTex); gl.uniform1i(u.uTex,1); gl.uniform4f(u.uRect,G.x,G.y,G.s,G.s); gl.uniform2f(u.uView,st.w,st.h); gl.bindVertexArray(st.glyVao); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.enable(gl.DEPTH_TEST); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  /* the last of the cloth, across the foot of the page, with its warp ends hanging loose */
  strip(out,D,night,dye){
    const st=this.st, gl=st.gl, w=out.clientWidth, h=out.clientHeight, d=Math.min(2,devicePixelRatio||1); if(!w) return; out.width=Math.round(w*d); out.height=Math.round(h*d); const g=out.getContext('2d'); g.scale(d,d);
    const cell=w<600?7:9.5, tall=Math.round(h-54), span=w/cell; st.resize(w,tall,d);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,st.canvas.width,st.canvas.height); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const {p,u}=this.pGlass; gl.useProgram(p); this.own=st.draftTexture(D,this.own); gl.uniform1i(u.uDraft,0); gl.uniform2i(u.uPeriod,D.warp.length,D.weft.length); gl.uniform2f(u.uRes,st.canvas.width,st.canvas.height);
    gl.uniform2f(u.uAt,D.once-.5,tall/cell/2+D.onceWeft-.5-Math.floor(tall/cell/2)); gl.uniform1f(u.uSpan,span); gl.uniform1f(u.uFlat,1); gl.uniform1f(u.uNight,night); gl.uniform3fv(u.uDyeLin,dye); gl.uniform3fv(u.uNat,st.look.nat); gl.bindVertexArray(st.fullVao); gl.drawArrays(gl.TRIANGLES,0,3);
    g.lineCap='round'; for(let i=-1;i<=span+1;i++){ const x=w/2+(i-Math.floor(span/2))*cell, j=Math.sin(i*2.4)*3.2, l=34+14*((i*.618)%1), y=tall-2; for(const [c,b] of [[night?'rgba(4,8,20,.55)':'rgba(17,27,43,.34)',2.2],[night?'#c9a878':'#f3efe4',0]]){ g.strokeStyle=c; g.lineWidth=cell*.42; g.beginPath(); g.moveTo(x+b,y+b); g.bezierCurveTo(x+b,y+l*.4+b,x+j+b,y+l*.6+b,x+j*1.5+b,y+l+b); g.stroke(); } }
    g.drawImage(st.canvas,0,0,w,tall);
  }
  span(){ return this.glass.over? 9 : 13; }
  /* where a given crossing sits on screen just now */
  where(i,j){ const {nx,ny,scr,D}=this, u=(i+.5)/D.ends*(nx-1), v=(1-(j+.5)/D.rows)*(ny-1), a=Math.min(nx-2,u|0), b=Math.min(ny-2,v|0), f=u-a, g=v-b, k=b*nx+a, at=q=>[scr[q*2],scr[q*2+1]], A=at(k),B=at(k+1),C=at(k+nx),E=at(k+nx+1); return [0,1].map(c=>mix(mix(A[c],B[c],f),mix(C[c],E[c],f),g)); }
}
