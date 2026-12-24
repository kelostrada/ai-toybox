/* ───────────────────────── shaders ─────────────────────────
   Colours are printed inks: mixed directly in display space, two flat tones per
   form (lit / shade), pen hatching where the light has really gone. */
const G_NOISE = `
float h11(float n){ return fract(sin(n*127.1+311.7)*43758.5453); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2  h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3  h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(37.,17.); float a=dot(i.z,1.);
  vec2 q=i.xy+a*e; float x0=mix(mix(h21(q),h21(q+vec2(1,0)),f.x),mix(h21(q+vec2(0,1)),h21(q+vec2(1,1)),f.x),f.y); q+=e;
  float x1=mix(mix(h21(q),h21(q+vec2(1,0)),f.x),mix(h21(q+vec2(0,1)),h21(q+vec2(1,1)),f.x),f.y); return mix(x0,x1,f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float fbm3(vec2 p){ float a=.5,s=0.; for(int i=0;i<3;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
`;
const G_INK = `
uniform float uPx;      /* pen width in device pixels */
uniform sampler2D uPaper;
float pen(float d,float w){ float f=max(fwidth(d),1e-7); return 1.-smoothstep(w*uPx*.5-.6,w*uPx*.5+.6,abs(d)/f); }           /* line where d = 0 */
float edge(float d){ float f=max(fwidth(d),1e-7); return clamp(d/f+.5,0.,1.); }                                            /* antialiased step */
float rule(float x,float w){ float f=max(fwidth(x),1e-7), a=abs(fract(x-.5)-.5)/f; return (1.-smoothstep(w*uPx*.5-.6,w*uPx*.5+.6,a))*(1.-smoothstep(.12,.34,f*uPx)); }  /* lines at whole numbers; gives up before moiré */
/* parallel hatching that keeps its spacing on the page at any distance */
float hatch(float x,float w){ float f=max(fwidth(x),1e-7), l=log2(f*uPx*5.2), k=floor(l), t=l-k; float a=x/exp2(k+1.), b=x/exp2(k+2.);
  float fa=f/exp2(k+1.), fb=f/exp2(k+2.); float A=1.-smoothstep(w*uPx*.5-.6,w*uPx*.5+.6,abs(fract(a)-.5)/fa), B=1.-smoothstep(w*uPx*.5-.6,w*uPx*.5+.6,abs(fract(b)-.5)/fb); return mix(A,B,smoothstep(.0,1.,t)); }
vec4 print(vec3 c){ vec3 g=texture(uPaper,gl_FragCoord.xy/512.).rgb; c*=1.+(g.r-.5)*.040; c+=(g.g-.5)*.014; return vec4(c,1.); }
`;
const G_LIGHT = `
/* index 0/1: the two panels the rider may be straddling */
uniform vec3 uSun[2], uLit[2], uShd[2], uInk[2], uFogC[2], uAmb[2]; uniform vec4 uFogP[2]; uniform vec3 uGut; uniform vec3 uEye;
uniform highp sampler2DShadow uShA, uShB; uniform mat4 uShM[2]; uniform float uShOn;
int panel(){ return dot(gl_FragCoord.xy,uGut.xy)>uGut.z?1:0; }
float sunlit(int w,vec3 p,vec3 n){ if(uShOn<.5) return 1.; vec4 q=uShM[w]*vec4(p+n*.006,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998)))) return 1.;
  float a=0.; vec2 t=vec2(1./2048.); s.z-=.0006;
  for(int i=0;i<4;i++){ vec2 o=(vec2(i&1,i>>1)-.5)*1.5*t; a+= w==0? texture(uShA,vec3(s.xy+o,s.z)) : texture(uShB,vec3(s.xy+o,s.z)); }
  a*=.25; float f=max(fwidth(a),.08); return smoothstep(.5-f*.5,.5+f*.5,a); }
vec3 haze(int w,vec3 c,vec3 p){ float d=distance(p,uEye); float k=1.-exp(-max(d-uFogP[w].x,0.)*uFogP[w].y); return mix(c,uFogC[w],clamp(k,0.,1.)*uFogP[w].z); }
`;
const V_MESH = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec4 aOut; layout(location=3) in vec4 aCol; layout(location=4) in vec2 aUV;
layout(location=5) in vec4 iR0; layout(location=6) in vec4 iR1; layout(location=7) in vec4 iR2; layout(location=8) in vec4 iCol; layout(location=9) in vec4 iPar;
uniform mat4 uVP, uM; uniform vec2 uRes; uniform float uPx, uT; uniform vec3 uEyeV; uniform vec4 uBend;
vec3 place(vec3 p){ if(iPar.x!=0.){ float k=p.x; p.y+=iPar.x*k*k; p.x-=abs(iPar.x)*k*k*k*.45; }          /* feathers curl */
  vec4 q=vec4(p,1.); return vec3(dot(iR0,q),dot(iR1,q),dot(iR2,q)); }
vec3 turn(vec3 n){ vec3 a=vec3(iR0.x,iR1.x,iR2.x),b=vec3(iR0.y,iR1.y,iR2.y),c=vec3(iR0.z,iR1.z,iR2.z); return cross(b,c)*n.x+cross(c,a)*n.y+cross(a,b)*n.z; }
`;
const VS_TOON = V_MESH + `
out vec3 vW,vN,vO; out vec4 vC; out vec2 vUV; flat out vec4 vP; flat out float vMat;
void main(){ vec3 q=place(aPos); vec4 w=uM*vec4(q,1.); vW=w.xyz; vO=aPos; vN=mat3(uM)*turn(aNrm); vC=vec4(mix(aCol.rgb/255.,iCol.rgb,iCol.a),iCol.a); vMat=aCol.a; vUV=aUV; vP=iPar; gl_Position=uVP*w; }`;
const FS_TOON = G_NOISE + G_INK + G_LIGHT + `
in vec3 vW,vN,vO; in vec4 vC; in vec2 vUV; flat in vec4 vP; flat in float vMat; out vec4 o;
uniform float uT, uGlow; uniform vec4 uTint; uniform sampler2D uLabels; uniform float uFull;
void main(){
  int w=panel(); int m=int(vMat+.5); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 V=normalize(uEye-vW), L=uSun[w]; vec3 c=vC.rgb; vec3 ink=uInk[w];
  float nl=dot(N,L), aa=fwidth(nl)*.7+.001, line=0., hk=1.;
  if(m==4){                                     /* plumage: small pen ticks laid like shingles */
    float s=vUV.y, a=vUV.x; vec2 g=vec2(a*26.,s*58.); float r=floor(g.y); g.x+=.5*mod(r,2.); vec2 id=vec2(floor(g.x),r), f=fract(g)-.5; float k=h21(id);
    float zone=smoothstep(.02,.10,s)*(1.-smoothstep(.40,.52,s)); float d=f.y-.16+f.x*f.x*1.1; float on=step(k,.42*zone)*step(abs(f.x),.34*(.5+k)); line=pen(d,.62)*on*.55;
    float up=sin(a*6.28318), hh=.60*smoothstep(.822,.872,s)*(1.-.30*smoothstep(.89,.955,s))+.5*smoothstep(.95,1.,s), fd=hh-abs(up-.16-.25*smoothstep(.95,.86,s)); if(s>.82){ c=mix(c,vec3(.976,.725,.247),edge(fd)); line=max(line,pen(fd,.9)*step(.826,s)); } }
  if(m==5){                                     /* flight feather: shaft and a few splits in the vane */
    float x=vO.x, y=vO.z; line=pen(vO.z,.7)*step(.02,x)*step(x,.93)*.8; float b=(x*13.-abs(y)*16.); float k=h11(floor(b)+vP.w*7.); line=max(line,rule(b,.5)*step(.62,k)*step(.12,abs(y))*.7); if(vP.z>0.) c=mix(c,vec3(.13,.14,.20),edge(x-vP.z)); }
  if(m==6){ float rib=vUV.y*15.; line=rule(rib+.35*sin(vUV.x*9.),.55)*.35*smoothstep(.04,.2,abs(vUV.x-.5)); c=mix(c,c*vec3(1.05,.86,.80),smoothstep(.75,.1,vUV.y)); hk=.0; }
  if(m==7){ line=pen(vUV.x-.25,.7)*step(vUV.y,.86)*.0; c=mix(c,vec3(.93,.36,.22),smoothstep(.80,1.,vUV.y)); hk=.4; }
  if(m==11){ float t=vUV.y; float q=step(.80,t)*step(.5,fract(t*25.)); c=mix(c,vec3(.98,.95,.86),q); }
  if(m==13){ line=rule(vO.x*0.+vUV.y*7.+.8*vn(vec2(vUV.x*5.,vP.y*9.+vUV.y*3.)),.4)*.30; }
  if(m==14){ float th=vUV.x*6.28318*vP.y, r=vUV.y; float sp=cos(th*2.-log(r+.06)*4.6+vP.w*6.); vec3 pale=mix(c,vec3(1.,.98,.92),.62), dk=c*vec3(.80,.74,.84); c=mix(mix(c,pale,.35),pale,edge(sp-.05)); c=mix(c,dk,edge(-sp-.62)*step(r,.93)); line=pen(sp-.05,.75)*smoothstep(.16,.30,r)*step(r,.97)*.75; c=mix(c,vec3(1.,.93,.70),edge(.24-r)); line=max(line*step(.24,r),pen(r-.24,.8)*.8); hk=0.; }
  if(m==12){ vec2 u=vUV; float a=texture(uLabels,(vec2(mod(vP.y,6.),floor(vP.y/6.+.001))+vec2(u.x,1.-u.y))/6.).a; line=a; }
  float sh=sunlit(w,vW,N); float lit=smoothstep(-aa,aa,nl-.06)*sh;
  if(m==9) lit=smoothstep(-aa,aa,nl-.12);
  vec3 col=c*mix(uShd[w],uLit[w],lit);
  if(m==9){ float l2=smoothstep(-aa,aa,nl+.42); col=mix(uAmb[w],mix(uShd[w],uLit[w],lit),l2)*c; hk=.0; }
  if(m==1||m==7||m==10){ float s=dot(reflect(-L,N),V); col=mix(col,vec3(1.)*uLit[w],smoothstep(-.004,.004,s-.965)*sh*.85); }
  if(m==2){ vec3 R=reflect(-V,N); float t=R.y+.12*sin(R.x*5.); float a1=edge(t-.02), a2=edge(t-.42), a3=edge(t+.45); vec3 k=mix(vec3(.62,.66,.72),vec3(.36,.39,.47),1.-a3); k=mix(k,vec3(.93,.95,.96),a1); k=mix(k,vec3(.72,.78,.84),a2); col=k*mix(uShd[w],uLit[w],mix(.55,1.,sh)); hk=.0; }
  if(m==3){ col=c; hk=0.; }
  if(m==6&&uGlow>0.){ float g=smoothstep(.95,.15,distance(vUV.yx,vec2(.46,.25))*1.35)*uGlow; col=mix(col,vec3(1.,.80,.36),g*.85); col=mix(col,vec3(1.,.93,.66),smoothstep(.55,.95,g)*.8); }
  if(m==8||m==12) hk=0.;
  if(m==0&&vC.a>1.5) col=c;
  /* the darkest third of each form gets hatched */
  float deep=smoothstep(.02,-.02,nl+.34)*(m==3?0.:1.); float H=hatch(dot(vO,vec3(.52,.80,.30)),.55)*deep*hk*.34; line=max(line,H);
  col=mix(col,ink,line); col=mix(col,uTint.rgb,uTint.a); col=haze(w,col,vW); o=print(col);
}`;
/* The contour: the same mesh, inflated along welded normals, back faces only. */
const VS_HULL = V_MESH + `
out vec3 vW; uniform float uHull; uniform vec2 uThin;
void main(){ vec3 q=place(aPos); vec4 w=uM*vec4(q,1.); vW=w.xyz; vec4 c=uVP*w; vec3 n=mat3(uVP)*(mat3(uM)*turn(aOut.xyz)); vec2 d=n.xy*uRes; float l=length(d); d=l>1e-5?d/l:vec2(0.);
  float dist=c.w, k=clamp(uThin.x/dist,uThin.y,1.); float wob=.86+.28*sin(dot(q,vec3(9.1,13.7,7.9))); float px=uHull*uPx*aOut.w*2.*k*wob;
  if(aOut.w<=0.) { gl_Position=vec4(2.,2.,2.,1.); return; }
  c.xy+=d*px*2./uRes*c.w; c.z+=.00004*c.w; gl_Position=c; }`;
const FS_HULL = G_INK + G_LIGHT + `in vec3 vW; out vec4 o; uniform float uFade; void main(){ int w=panel(); o=print(haze(w,uInk[w],vW)); }`;
const VS_PEN = `
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in float aS;
layout(location=5) in vec4 iR0; layout(location=6) in vec4 iR1; layout(location=7) in vec4 iR2;
uniform mat4 uVP,uM; uniform vec2 uRes, uThin; uniform float uPx, uPen; uniform vec3 uEyeV; out vec3 vW;
vec3 P(vec3 p){ vec4 q=vec4(p,1.); vec3 w=(uM*vec4(dot(iR0,q),dot(iR1,q),dot(iR2,q),1.)).xyz; return w+(uEyeV-w)*.0009; }
void main(){ vec3 a=P(aA.xyz),b=P(aB.xyz); vec4 ca=uVP*vec4(a,1.),cb=uVP*vec4(b,1.); float e=aB.w;
  if(ca.w<.02&&cb.w<.02){ gl_Position=vec4(2.,2.,2.,1.); return; } if(ca.w<.02) ca=mix(ca,cb,(.02-ca.w)/(cb.w-ca.w)); if(cb.w<.02) cb=mix(cb,ca,(.02-cb.w)/(ca.w-cb.w));
  vec2 d=cb.xy/cb.w*uRes-ca.xy/ca.w*uRes; float l=length(d); d=l>1e-4?d/l:vec2(1.,0.); vec4 c=e<.5?ca:cb; vW=e<.5?a:b;
  float px=max(uPen*uPx*aA.w*clamp(uThin.x/c.w,uThin.y,1.),.9); vec2 off=vec2(-d.y,d.x)*aS*px*.5+d*(e*2.-1.)*px*.35; c.xy+=off*2./uRes*c.w; gl_Position=c; }`;
const FS_PEN = G_INK + G_LIGHT + `in vec3 vW; out vec4 o; uniform vec4 uPenC; uniform float uPenA; void main(){ int w=panel(); vec3 k=mix(uInk[w],uPenC.rgb,uPenC.a); o=print(haze(w,k,vW)); o.a=uPenA; }`;
const VS_DEPTH = V_MESH + `void main(){ gl_Position=uVP*uM*vec4(place(aPos),1.); }`;
const FS_DEPTH = `void main(){}`;
/* full-screen backdrop: every pixel gets its view ray */
const VS_SKY = `out vec3 vR; uniform mat4 uIVP; uniform vec3 uEye; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vec4 a=uIVP*vec4(p,1.,1.); vR=a.xyz/a.w-uEye; gl_Position=vec4(p,1.,1.); }`;
