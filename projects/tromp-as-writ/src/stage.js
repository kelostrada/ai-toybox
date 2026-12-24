/* Stage: the WebGL context and everything both scenes (the loom, the hanging cloth) draw with.
   The canvas is transparent. Solid things are drawn as ink and white on "nothing", which wipes out whatever stood behind them
   and lets the page's blue paper show through. That is what makes it look drawn rather than rendered. */

const LIGHT_GLSL = `
uniform float uNight, uShadowOn;
uniform vec3 uSun, uLamp, uEye;
uniform mat4 uShadowM;
uniform highp sampler2DShadow uShadow;
float shadowAt(vec3 w, vec3 n){
  vec4 s=uShadowM*vec4(w+n*.05,1.); if(s.w<=0.) return 1.; vec3 c=s.xyz/s.w*.5+.5;
  if(c.x<.002||c.y<.002||c.x>.998||c.y>.998||c.z>1.) return 1.;
  float t=1./1536., a=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) a+=texture(uShadow, vec3(c.xy+vec2(x,y)*t*1.4, c.z-.0012));
  return mix(1.,a/9.,uShadowOn);
}
/* lamp falloff: a pool of light, nothing much beyond it */
float lampAt(vec3 w){ vec3 d=uLamp-w; return 1.25/(1.+dot(d,d)*.017); }
`;
const NOISE_GLSL = `
float h21(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec4 over(vec4 a, vec4 b){ return a+b*(1.-a.a); }                // premultiplied "a over b"
/* engraver's lines: spacing stays near S pixels at any distance, new lines growing in between old ones */
float engrave(float c, float along, float wpx, float S){
  float px=max(fwidth(c),1e-5), e=log2(1./(px*S)), f=exp2(floor(e)), b=fract(e), sp=1./(f*px);
  float v=c*f, id=floor(v+.5); 
  float pen=.62+.76*vn(vec2(along*1.7+id*3.1,id*7.7));
  float d1=abs(fract(v+.5)-.5)*sp, d2=abs(fract(v)-.5)*sp, w=wpx*pen;
  float k=smoothstep(0.,.5,w);
  float a=clamp(w*.5-d1+.5,0.,1.)*k, w2=w*smoothstep(.1,.9,b);
  return max(a, clamp(w2*.5-d2+.5,0.,1.)*smoothstep(0.,.5,w2));
}
`;
/* shared by every scene that shows the cloth: the baked weave, dyed and lit */
const CLOTH_GLSL = `
uniform sampler2D uWeave; uniform sampler2D uDyeRow; uniform vec2 uPer; uniform vec3 uNat;
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
float ch(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
vec3 clothColour(vec4 t, vec2 p, vec3 dye){
  float j=floor(p.y); dye*=(.90+.18*ch(mod(j,977.)*3.1))*(.90+.20*vn(vec2(p.x*.045+j*.31,p.y*.10)));
  vec3 nat=uNat*(.96+.07*ch(floor(p.x)*1.7));
  return mix(nat,dye,t.r)*t.g*1.2;
}
vec3 filmic(vec3 c){ c=c/(1.+c*.20); return pow(c,vec3(1./2.2)); }
`;

class Stage {
  constructor(canvas){
    const gl=this.gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!gl) throw new Error('no webgl2');
    this.canvas=canvas; this.dpr=1; this.w=this.h=1;
    this.look={ night:0, ink:[.07,.105,.17], line:[.07,.105,.17], white:[.975,.965,.93], shade:[.20,.17,.20], dye:[.36,.03,.02], nat:[.80,.755,.64], thread:[.965,.95,.90] };
    this.#programs(); this.#geometry(); this.#targets();
  }
  #programs(){
    const gl=this.gl, mk=(...a)=>makeProgram(gl,...a);
    const full=`in vec2 aP; void main(){ gl_Position=vec4(aP,0,1); }`;
    this.pBake=mk('bake', full, `out vec4 o; uniform vec2 uRes; ${WEAVE}
      void main(){ Yarn y=cloth(gl_FragCoord.xy/uRes*vec2(uPeriod),1.); o=vec4(y.dye,y.shade/1.2,y.n.xy*.5+.5); }`, ['aP']);

    /* wood */
    const solidV=`in vec3 aPos; in vec3 aNor; uniform mat4 uM,uVP; uniform vec3 uHalf;
      out vec3 vL,vNl,vW,vN; void main(){ vL=aPos*uHalf; vNl=aNor; vec4 w=uM*vec4(vL,1.); vW=w.xyz; vN=mat3(uM)*aNor; gl_Position=uVP*w; }`;
    this.pDepth=mk('depth', solidV, `void main(){}`, ['aPos','aNor']);
    this.pSolid=mk('solid', solidV, `in vec3 vL,vNl,vW,vN; out vec4 o;
      uniform vec3 uHalf,uInk,uWhite,uShade,uDye; uniform int uKind,uLong; uniform float uSeed,uPx; ${LIGHT_GLSL} ${NOISE_GLSL}
      void main(){
        vec3 N=normalize(vN), Va=normalize(uEye-vW);
        float sh=shadowAt(vW,N);
        float sun=max(dot(N,uSun),0.)*sh, sky=.5+.5*N.y;
        vec3 Ld=uLamp-vW; float lamp=max(dot(N,normalize(Ld)),0.)*sh*lampAt(vW)*1.9;
        float day=.16+.30*sky+.72*sun;
        float tone=mix(day, lamp*1.05+.02*sky, uNight);
        // drawing coordinates: lines run the way the timber runs
        vec3 a=abs(vNl); float along,across; bool endgrain=false;
        if(uKind==1){ if(a.x>.5){ endgrain=true; } along=vL.x; across=atan(vL.y,vL.z)*uHalf.y; }
        else if(uLong==0){ along=vL.x; across=a.y>.5? vL.z : vL.y; endgrain=a.x>.5; }
        else if(uLong==1){ along=vL.y; across=a.x>.5? vL.z : vL.x; endgrain=a.y>.5; }
        else { along=vL.z; across=a.x>.5? vL.y : vL.x; endgrain=a.z>.5; }
        float grain=(vn(vec2(along*.55+uSeed*7.,across*1.6+uSeed*3.))-.5)*.16+sin(along*.8+uSeed*5.)*.02;
        if(endgrain){ vec2 q=uLong==0||uKind==1? vL.yz : uLong==1? vL.xz : vL.xy; across=length(q-vec2(.06,-.09)*(uSeed-.5)); along=atan(q.y,q.x)*.6; grain*=.4; }
        across+=grain;
        float dark=1.-smoothstep(.04,.80,tone), lite=smoothstep(.66,1.12,tone);
        float S=4.6*uPx;
        vec4 c=vec4(uShade,1.)*(.06+.50*dark*mix(1.,.9,uNight));
        c=over(vec4(uWhite,1.)*lite*mix(.30,.26,uNight), c);
        float k=engrave(across,along,S*.60*dark,S);
        c=over(vec4(uInk,1.)*k*.92,c);
        float dd=1.-smoothstep(.02,.34,tone);                      // a second set of lines crosses the darkest parts
        if(dd>0.) c=over(vec4(uInk,1.)*engrave(across*.62+along*.78,along,S*.46*dd,S*1.06)*.85,c);
        float w=engrave(across+.5/ exp2(floor(log2(1./(fwidth(across)*S)))),along+9.,S*.44*lite,S);
        c=over(vec4(uWhite,1.)*w*.95,c);
        o=c;
      }`, ['aPos','aNor']);

    /* the boat shuttle, with its bobbin */
    this.pShuttle=mk('shuttle', `in vec3 aPos; in vec3 aNor; uniform mat4 uM,uVP; uniform vec3 uHalf; uniform float uGrow; uniform vec2 uView;
      out vec3 vL,vNl,vW,vN; void main(){ vL=aPos; vNl=aNor; vec4 w=uM*vec4(vL,1.); vW=w.xyz; vN=mat3(uM)*aNor; vec4 p=uVP*w;
        if(uGrow>0.){ vec4 q=uVP*vec4(vW+vN*.1,1.); vec2 d=normalize((q.xy/q.w-p.xy/p.w)*uView+1e-6); p.xy+=d*uGrow*2./uView*p.w; p.z+=.0012*p.w; }
        gl_Position=p; }`, `in vec3 vL,vNl,vW,vN; out vec4 o; uniform vec3 uInk,uWhite,uShade,uYarn; uniform float uGrow,uPx; ${LIGHT_GLSL} ${NOISE_GLSL}
      void main(){ if(uGrow>0.){ o=vec4(uInk,1.); return; }
        vec3 N=normalize(vN); vec3 Ld=normalize(mix(uSun,normalize(uLamp-vW),uNight));
        float li=mix(1.,lampAt(vW)*1.9,uNight), tone=(.30+.75*max(dot(N,Ld),0.))*li, S=4.2*uPx;
        float r=length(vec2(vL.x/.56,vL.z/.135));
        vec4 c=vec4(uShade,1.)*.10; 
        float dark=1.-smoothstep(.1,.72,tone), lite=smoothstep(.62,1.,tone);
        c=over(vec4(uWhite,1.)*(.16+.42*lite)*min(1.,li+.1),c);
        c=over(vec4(uInk,1.)*engrave(vL.z+vL.y*.7,vL.x,S*.55*dark,S)*.9,c);
        if(vNl.y>.2 && r<1.){
          c=vec4(uInk,1.)*.88; float b=length(vec2(vL.x/.47,vL.z/.092));
          if(b<1.){ float round=sqrt(1.-b*b); float turns=abs(fract(vL.x*15.+vL.z*4.)-.5)*2.; c=vec4(uYarn*(.45+.75*round)*(.72+.38*turns)*mix(1.,li,uNight*.8),1.); } }
        o=c; }`, ['aPos','aNor']);

    /* ribbons: every line in the picture (timber edges, cords, heddles, reed, warp, weft) */
    this.pRibbon=mk('ribbon', `in vec2 aQ; in vec3 iA,iB; in vec4 iW; in vec4 iC; uniform mat4 uVP; uniform vec2 uView; uniform float uF,uPx;
      out vec4 vC; out vec4 vK; out vec2 vD; out vec3 vW;
      void main(){ vec4 a=uVP*vec4(iA,1.), b=uVP*vec4(iB,1.); vec2 pa=a.xy/a.w*uView*.5, pb=b.xy/b.w*uView*.5, d=pb-pa; float L=length(d); d/=max(L,1e-4);
        bool ink=iW.z<.5; float ov= ink? (1.+3.5*fract(iW.w*7.31))*uPx : 0.;
        vec4 p=mix(a,b,aQ.x); float w=max(iW.y*uPx,iW.x*uF/p.w), pad=w*.5+1.5*uPx;
        p.xy+=(vec2(-d.y,d.x)*aQ.y*pad+d*(aQ.x*2.-1.)*ov)/(uView*.5)*p.w; p.z-=(ink? .0009 : .0004)*p.w;
        gl_Position=p; vC=iC; vK=vec4(w,iW.z,iW.w,L); vD=vec2(aQ.y*pad,aQ.x*(L+2.*ov)); vW=mix(iA,iB,aQ.x); }`,
      `in vec4 vC; in vec4 vK; in vec2 vD; in vec3 vW; out vec4 o; uniform float uPx; ${LIGHT_GLSL} ${NOISE_GLSL}
      void main(){ float w=vK.x, y=vD.x; vec3 c=vC.rgb; float al=vC.a;
        if(vK.y<.5){ float s=vD.y/uPx; y+=(vn(vec2(s*.018,vK.z*91.))-.5)*1.7*uPx; w*=.62+.76*vn(vec2(s*.05,vK.z*37.+5.)); }
        else { float q=clamp(y/(w*.5),-1.,1.), round=sqrt(1.-q*q); 
          float li=mix(1.,min(1.06,.10+1.2*lampAt(vW)),uNight); 
          float form=mix(1.,.60+.40*round+.16*q,smoothstep(1.6,4.5,w/uPx));
          if(vK.y>1.5){ float t=vD.y/w*.55+q*.5; float ply=abs(fract(t)-.5)*2.; form*=mix(1.,.80+.24*ply,smoothstep(3.,6.,w/uPx)); }
          c*=form*li; }
        float cov=clamp(w*.5-abs(y)+.5,0.,1.)*min(1.,w); o=vec4(c,1.)*al*cov; }`, ['aQ','iA','iB','iW','iC']);

    /* the web on the loom, and the finished cloth */
    this.pCloth=mk('cloth', `in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP; out vec3 vW,vN; out vec2 vUV; void main(){ vW=aPos; vN=aNor; vUV=aUV; gl_Position=uVP*vec4(aPos,1.); }`,
      `in vec3 vW,vN; in vec2 vUV; out vec4 o; uniform float uWoven,uRow,uEnds,uSlide; uniform vec3 uDyeLin; ${LIGHT_GLSL} ${NOISE_GLSL} ${CLOTH_GLSL}
      void main(){ if(vUV.y<uSlide) discard; vec2 p=vec2(vUV.x*uEnds,uWoven-(vUV.y-uSlide)/uRow); if(p.y<0.) discard;
        vec4 t=texture(uWeave,p/uPer);
        vec3 N=normalize(vN), T=vec3(1,0,0), B=cross(N,T); if(B.z<0.) B=-B; vec2 nm=(t.ba*2.-1.)*1.05;
        vec3 n=normalize(T*nm.x+B*nm.y+N*sqrt(max(.05,1.-dot(nm,nm))));
        float sh=shadowAt(vW,N);
        vec3 alb=clothColour(t,p,uDyeLin);
        float df=max(0.,dot(n,uSun)*.8+.2)*mix(.42,1.,sh);
        vec3 day=alb*(df*1.52*vec3(1.,.985,.95)+vec3(.24,.28,.35)*(.55+.45*N.y));
        vec3 Ld=uLamp-vW; float ll=lampAt(vW)*max(0.,dot(n,normalize(Ld))*1.15+.16)*mix(.18,1.,sh);
        vec3 nite=alb*(ll*2.7*vec3(1.,.66,.36)+vec3(.020,.030,.055));
        vec3 c=mix(day,nite,uNight);
        c*=mix(1.,.82,smoothstep(.10,.0,vUV.y));                      // the reed's shade on the newest rows
        o=vec4(filmic(c),1.); }`, ['aPos','aNor','aUV']);

    /* a soft pool of light, added to whatever is behind it (alpha 0, so the page itself is lit) */
    this.pGlow=mk('glow', `in vec2 aQ; uniform vec4 uC; uniform vec2 uView; uniform float uR; out vec2 vQ; void main(){ vQ=vec2(aQ.x,aQ.y); vec4 p=uC; p.xy+=vQ*uR*2./uView*p.w; gl_Position=p; }`,
      `in vec2 vQ; out vec4 o; uniform float uA; void main(){ float r=length(vQ); float g=exp(-r*r*5.)*.32+exp(-r*r*70.)*.55; g*=smoothstep(1.,.7,r); o=vec4(vec3(1.,.62,.26)*g*uA,0.); }`, ['aQ']);

    /* letters standing on the shafts */
    this.pGlyph=mk('glyph', `in vec2 aQ; in vec4 iP; in vec4 iUV; in vec4 iC; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 vUV; out vec4 vC; out vec3 vW;
      void main(){ vec2 q=vec2(aQ.x,aQ.y*.5+.5); vec3 w=iP.xyz+(uR*q.x*.5+uU*q.y)*iP.w; vW=w; vUV=iUV.xy+vec2(aQ.x*.5+.5,1.-q.y)*iUV.zw; vC=iC; vec4 p=uVP*vec4(w,1.); p.z-=.0015*p.w; gl_Position=p; }`,
      `in vec2 vUV; in vec4 vC; in vec3 vW; out vec4 o; uniform sampler2D uAtlas; ${LIGHT_GLSL}
      void main(){ float a=texture(uAtlas,vUV).a*vC.a; o=vec4(vC.rgb,1.)*a; }`, ['aQ','iP','iUV','iC']);
  }
  #vao(setup){ const gl=this.gl, v=gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; }
  #attr(loc,size,stride,off,div){ const gl=this.gl; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride*4,off*4); if(div) gl.vertexAttribDivisor(loc,div); }
  buffer(data,usage){ const gl=this.gl,b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,data,usage||gl.STATIC_DRAW); return b; }
  mesh(posNor,index,extraUV){ // interleaved position+normal(+uv)
    const gl=this.gl, st=extraUV?8:6; const m={n:index.length};
    m.vao=this.#vao(()=>{ m.vb=this.buffer(posNor,gl.DYNAMIC_DRAW); this.#attr(0,3,st,0); this.#attr(1,3,st,3); if(extraUV) this.#attr(2,2,st,6);
      const ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW); m.type=index instanceof Uint32Array? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; });
    return m;
  }
  #geometry(){
    const gl=this.gl;
    this.fullVao=this.#vao(()=>{ this.buffer(new Float32Array([-1,-1,3,-1,-1,3])); this.#attr(0,2,2,0); });
    // cube
    const P=[],I=[]; const ax=[[0,1,2],[1,2,0],[2,0,1]];
    for(const [n,u,v] of ax) for(const s of [-1,1]){ const b=P.length/6; for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const p=[0,0,0],q=[0,0,0]; p[n]=s;p[u]=a;p[v]=c;q[n]=s; P.push(...p,...q); } I.push(b,b+1,b+2,b,b+2,b+3); }
    this.cube=this.mesh(new Float32Array(P),new Uint16Array(I));
    // round beam, axis along x, with caps
    const Q=[],J=[],n=36; for(let i=0;i<=n;i++){ const a=i/n*2*Math.PI, y=Math.sin(a), z=Math.cos(a); for(const s of [-1,1]) Q.push(s,y,z,0,y,z); if(i<n){ const b=i*2; J.push(b,b+1,b+2,b+1,b+3,b+2); } }
    for(const s of [-1,1]){ const c=Q.length/6; Q.push(s,0,0,s,0,0); for(let i=0;i<=n;i++){ const a=i/n*2*Math.PI; Q.push(s,Math.sin(a),Math.cos(a),s,0,0); if(i<n) J.push(c,c+1+i,c+2+i); } }
    this.round=this.mesh(new Float32Array(Q),new Uint16Array(J));
    // boat shuttle: a lofted hull, pointed at both ends
    const A=40,B=20,at=(i,k)=>{ const t=(i/A*2-1), u=Math.abs(t), hw=.225*Math.pow(Math.max(0,1-Math.pow(u,1.75)),.92)+.008, hh=.15*Math.pow(Math.max(0,1-Math.pow(u,2.4)),.80)+.010, a=k/B*2*Math.PI, c=Math.cos(a), s=Math.sin(a), se=v=>Math.sign(v)*Math.pow(Math.abs(v),.72); return [t*.96, hh*se(s)+.075*u*u*u, hw*se(c)]; };
    const S=[],K=[]; for(let i=0;i<=A;i++) for(let k=0;k<=B;k++){ const p=at(i,k), px=V.sub(at(Math.min(A,i+1),k),at(Math.max(0,i-1),k)), pk=V.sub(at(i,(k+1)%B),at(i,(k-1+B)%B)); let nn=V.norm(V.cross(pk,px)); if(nn[1]*p[1]+nn[2]*p[2]<0) nn=V.mul(nn,-1); S.push(...p,...nn); if(i<A&&k<B){ const b=i*(B+1)+k; K.push(b,b+1,b+B+1,b+1,b+B+2,b+B+1); } }
    this.boat=this.mesh(new Float32Array(S),new Uint16Array(K));
    // ribbons and glyphs are instanced quads fed from arrays rebuilt every frame
    this.rib=new Float32Array(9000*14); this.ribN=0;
    const quad=new Float32Array([0,-1,1,-1,0,1,1,1]);
    this.ribVao=this.#vao(()=>{ this.buffer(quad); this.#attr(0,2,2,0); this.ribVb=this.buffer(this.rib.byteLength,gl.DYNAMIC_DRAW); this.#attr(1,3,14,0,1); this.#attr(2,3,14,3,1); this.#attr(3,4,14,6,1); this.#attr(4,4,14,10,1); });
    this.gly=new Float32Array(2400*12); this.glyN=0;
    this.glyVao=this.#vao(()=>{ this.buffer(new Float32Array([-1,-1,1,-1,-1,1,1,1])); this.#attr(0,2,2,0); this.glyVb=this.buffer(this.gly.byteLength,gl.DYNAMIC_DRAW); this.#attr(1,4,12,0,1); this.#attr(2,4,12,4,1); this.#attr(3,4,12,8,1); });
  }
  #targets(){
    const gl=this.gl, S=1536;
    this.shadowTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,this.shadowTex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR); for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    this.shadowFb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadowTex,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); this.shadowSize=S;
  }
  /* the draft as the shaders read it: shafts in the first row, blocks in the second. The reverse of overshot is the same draft two blocks along */
  draftTexture(D,tex,turn=0){
    const gl=this.gl, W=Math.max(D.warp.length,D.weft.length), data=new Uint8Array(W*2*4); D.warp.forEach((e,i)=>data[i*4]=e.s); D.weft.forEach((e,j)=>data[(W+j)*4]=(e.b+turn)&3);
    tex=tex||gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,2,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST); return tex;
  }
  /* bake one repeat of the weave into a mipmapped texture */
  setDraft(D){
    const gl=this.gl, pw=D.warp.length, pf=D.weft.length; this.draftTex=this.draftTexture(D,this.draftTex);
    const S=2048; if(!this.weaveTex){ this.weaveTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,this.weaveTex); gl.texStorage2D(gl.TEXTURE_2D,12,gl.RGBA8,S,S); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      const an=gl.getExtension('EXT_texture_filter_anisotropic'); if(an) gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(12,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      this.weaveFb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.weaveFb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.weaveTex,0); }
    gl.bindTexture(gl.TEXTURE_2D,this.draftTex); gl.bindFramebuffer(gl.FRAMEBUFFER,this.weaveFb); gl.viewport(0,0,S,S); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(this.pBake.p); const u=this.pBake.u; gl.uniform1i(u.uDraft,0); gl.uniform2i(u.uPeriod,pw,pf); gl.uniform2f(u.uRes,S,S); gl.bindVertexArray(this.fullVao); gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(gl.TEXTURE_2D,this.weaveTex); gl.generateMipmap(gl.TEXTURE_2D);
    this.per=[pw,pf];
  }
  resize(w,h,dpr){ if(this.w===w&&this.h===h&&this.dpr===dpr) return; this.w=w;this.h=h;this.dpr=dpr; this.canvas.width=Math.round(w*dpr); this.canvas.height=Math.round(h*dpr); }
  /* common uniforms */
  light(u){ const gl=this.gl,L=this.look; if(u.uNight) gl.uniform1f(u.uNight,L.night); if(u.uShadowOn) gl.uniform1f(u.uShadowOn,this.shadowOn); if(u.uSun) gl.uniform3fv(u.uSun,this.sun); if(u.uLamp) gl.uniform3fv(u.uLamp,this.lamp); if(u.uEye) gl.uniform3fv(u.uEye,this.eye); if(u.uShadowM) gl.uniformMatrix4fv(u.uShadowM,false,this.shadowM); if(u.uShadow){ gl.uniform1i(u.uShadow,2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,this.shadowTex); } if(u.uPx) gl.uniform1f(u.uPx,this.dpr); if(u.uView) gl.uniform2f(u.uView,this.canvas.width,this.canvas.height); if(u.uVP) gl.uniformMatrix4fv(u.uVP,false,this.vp); }
  glow(p,a){ const gl=this.gl,{p:pr,u}=this.pGlow; gl.useProgram(pr); gl.uniform4fv(u.uC,M4.apply(this.vp,p)); gl.uniform2f(u.uView,this.canvas.width,this.canvas.height); gl.uniform1f(u.uR,this.focal*this.dpr*.30); gl.uniform1f(u.uA,a); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.glyVao); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.enable(gl.DEPTH_TEST); }
  /* a six-sided lantern on a hook. By day it is only drawn; at night it is what you see by */
  lantern([x,y,d],hookY,k){
    const ink=this.look.line, n=this.look.night, ring=(r,yy)=>Array.from({length:7},(_,i)=>{ const a=i/6*2*Math.PI+.35; return [x+Math.cos(a)*r*k,y+yy*k,d+Math.sin(a)*r*k]; });
    const A=ring(.27,-.30), B=ring(.27,.30), C=ring(.32,.32), T=[x,y+.62*k,d]; let s=0; const ln=(a,b,w,al)=>this.line(a,b,0,w,0,(s++)*.173,ink,al);
    ln(T,[x,hookY,d],1.1,.95);
    for(let i=0;i<6;i++){ ln(A[i],A[i+1],1.5,1); ln(B[i],B[i+1],1.2,1); ln(C[i],C[i+1],1.3,1); ln(C[i],T,1.1,.95); ln(A[i],B[i],1.1,.95); }
    ln([x-.12*k,y-.30*k,d],[x+.12*k,y-.30*k,d],2.4,1); ln([x,y-.28*k,d],[x,y-.12*k,d],1.6,1);
    if(n>.02){ const now=performance.now(), f=.93+.07*Math.sin(now*.011)+.04*Math.sin(now*.031);
      this.line([x,y-.14*k,d],[x,y+.02*k,d],.15*f*k,3.2,1,.1,[1.6,1.25,.70],n); this.line([x,y-.02*k,d],[x,y+.12*f*k,d],.07*k,1.6,1,.1,[1.8,1.45,.85],n); }
    this.flushLines(); if(n>.02) this.glow([x,y,d],n);
  }
  /* queue a line. style 0 pen stroke, 1 thread, 2 plied yarn. width in world units, never thinner than min css px */
  line(a,b,width,min,style,seed,c,alpha){ if(this.ribN>=9000) this.flushLines(); const r=this.rib,o=this.ribN++*14; r[o]=a[0];r[o+1]=a[1];r[o+2]=a[2];r[o+3]=b[0];r[o+4]=b[1];r[o+5]=b[2];r[o+6]=width;r[o+7]=min;r[o+8]=style;r[o+9]=seed;r[o+10]=c[0];r[o+11]=c[1];r[o+12]=c[2];r[o+13]=alpha; }
  flushLines(){ if(!this.ribN) return; const gl=this.gl,{p,u}=this.pRibbon; gl.useProgram(p); this.light(u); gl.uniform1f(u.uF,this.focal*this.dpr); gl.bindVertexArray(this.ribVao); gl.bindBuffer(gl.ARRAY_BUFFER,this.ribVb); gl.bufferSubData(gl.ARRAY_BUFFER,0,this.rib,0,this.ribN*14); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.ribN); this.ribN=0; }
}
