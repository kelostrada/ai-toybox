/* ═══ 3. Shaders ═════════════════════════════════════════════════════════════ */

const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f)*2.-1.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y)*2.-1.;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

/* The yarn itself. s runs along the yarn and t across it from -1 to 1.
   Returns how far the surface bulges and how bright it is: twisted plies with
   dark grooves between them, and fibres running roughly along the length.     */
const YARN_GLSL = `
vec2 yarn(float s,float t,float freq,float slant,float seed,float fuzz){
  float x=fract(s*freq+t*slant+seed)*2.-1.; float p=sqrt(max(0.,1.-x*x));
  float a=n2(vec2(s*1.7+seed*7.+t*.8,t*6.5+seed*13.+p*1.3));
  float b=n2(vec2(s*4.3+seed*3.-t*2.,t*17.+seed*5.)),c=n2(vec2(s*9.+seed*11.,t*31.+seed*23.));
  float f=a*.5+(b*.35+c*.25)*fuzz;
  return vec2(p+f*.35*fuzz,mix(.50,1.,smoothstep(0.,.62,p))*(1.+.34*f));
}`;

/* What is on top at one point of the cloth. U counts warp threads, V rows.
   Three layers compete for the surface: the warp, the thin plain-weave weft
   between rows, and the thick wool. The highest one wins.                     */
const SURFACE_GLSL = NOISE + YARN_GLSL + `
uniform sampler2D uCells,uRows; uniform vec2 uGrid; uniform float uAspect,uFlip;
uniform vec3 uWarp,uYarns[7];
struct Surf{float h;vec3 c;float a;};
vec4 rowAt(float j){return j<0.||j>=uGrid.y?vec4(0):texelFetch(uRows,ivec2(0,int(j)),0);}
bool wool(vec4 r){return r.a>.8;} bool bare(vec4 r){return r.a<.2;}
vec3 dye(vec4 r){return uYarns[int(r.r*255.+.5)];}
float over(vec4 cell){return (cell.r>.5)==(uFlip<.5)?1.:-1.;}
void put(inout Surf r,float h,vec3 c){if(h>r.h){r.h=h;r.c=c;r.a=1.;}}
Surf surface(vec2 uv){
  float U=uv.x,V=uv.y,N=uGrid.x; float j0=floor(V); vec4 here=rowAt(j0);
  Surf r; r.h=-1.; r.c=uWarp*.16; r.a=(bare(here)||U<0.||U>N)?0.:1.;
  // warp
  float w=floor(U);
  if(w>=0.&&w<N){
    float dx=U-w-.5-.05*n1(V*.35+w*17.3), rw=(bare(here)?.36:.445)+.03*n1(V*.9+w*5.1);
    if(abs(dx)<rw){
      float v2=V*2.,a0=floor(v2),z[2];
      for(int q=0;q<2;q++){ float a=a0+float(q);
        if(mod(a,2.)<.5){float j=a*.5; bool gone=bare(rowAt(j-1.))&&bare(rowAt(j)); z[q]=gone?0.:(mod(w+j,2.)<.5?1.:-1.)*.15*(uFlip<.5?1.:-1.);}
        else{float j=(a-1.)*.5; vec4 k=rowAt(j); z[q]=!wool(k)?0.:-.36*over(texelFetch(uCells,ivec2(int(w),int(j)),0));}
      }
      float t=dx/rw; vec2 y=yarn(V*uAspect,t,1.35,.55,h11(w)*9.,.55);
      put(r,mix(z[0],z[1],smoothstep(0.,1.,v2-a0))+rw*sqrt(1.-t*t)*.85+.05*y.x,uWarp*y.y*(1.+.16*(h11(w*3.1)-.5)));
    }
  }
  // plain-weave weft, on the lines between rows
  float jb=floor(V+.5);
  if(U>=-.3&&U<=N+.3&&!(bare(rowAt(jb-1.))&&bare(rowAt(jb)))){
    float dy=(V-jb-.05*n1(U*.3+jb*9.1))*uAspect, rt=.36+.03*n1(U*.8+jb*4.);
    if(abs(dy)<rt){ float t=dy/rt,c0=floor(U-.5),s0=(mod(c0+jb,2.)<.5?-1.:1.)*.17*(uFlip<.5?1.:-1.);
      vec2 y=yarn(U,t,1.45,.55,h11(jb+91.)*9.,.55);
      put(r,mix(s0,-s0,smoothstep(0.,1.,fract(U-.5)))+rt*sqrt(1.-t*t)*.85+.05*y.x,uWarp*y.y*.96); }
  }
  // wool
  for(int q=-1;q<=1;q++){ float j=j0+float(q); vec4 k=rowAt(j); if(!wool(k)||U<-.2||U>N+.2)continue;
    float ci=clamp(w,0.,N-1.); vec4 ce=texelFetch(uCells,ivec2(int(ci),int(j)),0);
    float dl=floor(ce.g*255.+.5),dr=floor(ce.b*255.+.5),x0=clamp(U-ci,0.,1.)+dl,L=dl+dr+1.;
    if(dl>=ci)x0+=2.; if(dr>=N-1.-ci)L+=2.; if(dl>=ci)L+=2.; // yarn carries on round the edge
    float e=max(x0*(L-x0)/L*1.7,0.),o=over(ce);
    float th=1.+.09*n1(U*.5+j*31.7)+.05*n1(U*1.9+j*11.), rp=(o>0.?mix(.60,.86,smoothstep(0.,2.4,e)):.50)*th;
    rp*=1.+.10*n2(vec2(U*7.,V*uAspect*9.+j))+.06*n2(vec2(U*19.,V*uAspect*23.+j));
    float dy=(V-j-.5-.06*n1(U*.21+j*5.3))*uAspect; if(abs(dy)>=rp)continue;
    float z=o>0.?.46*smoothstep(0.,.62,e)+.26*(1.-exp(-max(e-.4,0.)*.8)):-.80*smoothstep(0.,.45,e);
    float t=dy/rp; vec2 y=yarn(U,t,.78,.50,h11(j*1.7)*9.,1.); vec3 c=dye(k);
    c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*1.5+.02,.10*max(0.,n2(vec2(U*3.1+j*7.,t*11.+j*3.))));
    put(r,z+rp*pow(1.-t*t,.55)*.78+.13*y.x,c*y.y*(1.+.10*n1(U*.16+j*3.3)+.10*(h11(j*7.7)-.5)));
  }
  // where the wool turns round the outermost thread and comes back
  float x=U<N*.5?-U:U-N, side=U<N*.5?0.:1.;
  if(x>-.5){
    vec4 a=rowAt(jb-1.),b=rowAt(jb);
    if(wool(a)&&wool(b)&&a.r==b.r&&mod(jb+side,2.)<.5){
      float d=length(vec2(x,(V-jb)*uAspect))-uAspect*.5, t=d/.56, s=atan(V-jb,x);
      if(abs(t)<1.&&x>=-.05){vec2 y=yarn(s,t,1.1,.5,jb,1.);put(r,.1+.5*sqrt(1.-t*t)+.12*y.x,dye(a)*y.y);}
    }else if(wool(here)){
      float d=length(vec2(max(x,0.)*1.1,(V-j0-.5)*uAspect))/.6;
      if(d<1.&&x>0.)put(r,.5*sqrt(1.-d*d),dye(here)*.85);
    }
    float jm=j0+.5; bool on=!bare(here);
    if(on&&mod(j0+side,2.)<.5&&x>=-.05){float d=(length(vec2(x*1.15,(V-jm)*uAspect))-uAspect*.5)/.3;if(abs(d)<1.){put(r,-.15+.3*sqrt(1.-d*d),uWarp*(.9-.25*d*d));}}
  }
  return r;
}`;

const FULLSCREEN_VS = `layout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

// Cloth is painted once, row by row, into two textures: colour and shape.
const BAKE_FS = SURFACE_GLSL + `
uniform vec2 uCellPx; uniform float uMargin;
layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;
void main(){
  vec4 A=vec4(0),B=vec4(0);
  for(int a=0;a<2;a++)for(int b=0;b<2;b++){
    vec2 uv=(gl_FragCoord.xy+(vec2(a,b)-.5)*.5)/uCellPx; uv.x-=uMargin;
    const float e=.06; Surf s=surface(uv),sx=surface(uv+vec2(e,0)),sy=surface(uv+vec2(0,e/uAspect));
    if(s.a<.5)continue;
    vec3 n=normalize(vec3(-(sx.a<.5?-.4:sx.h-s.h)/e,-(sy.a<.5?-.4:sy.h-s.h)/e,1.6));
    float ao=mix(.32,1.,smoothstep(-.45,.55,s.h));
    A+=vec4(s.c,1.); B+=vec4(n.xy*.5+.5,clamp((s.h+1.)/2.8,0.,1.),ao);
  }
  float k=max(A.a,1.); oA=vec4(A.rgb/k,A.a*.25); oB=A.a<.5?vec4(.5,.5,.2,.4):B/k;
}`;

/* Light: one sun with shadows that soften with distance, one broad sky that
   darkens crevices, and an optional lamp for the moths.                       */
const LIGHT_GLSL = `
uniform vec4 uEye; uniform vec3 uSunDir,uSunCol,uSkyDir,uSkyCol,uBounce,uLampCol; uniform vec4 uLamp;
uniform mat4 uSunVP,uSkyVP; uniform vec4 uSoft; // penumbra growth, min, max, sky radius (all in map uv)
uniform sampler2DShadow uSunMap,uSkyMap; uniform sampler2D uSunRaw; uniform float uExposure,uByLamp; // uByLamp: the sharp shadow map belongs to the lamp, not the sun
const vec2 PD[16]=vec2[16](vec2(-.94,-.40),vec2(.95,-.77),vec2(-.09,-.93),vec2(.34,.29),vec2(-.92,.46),vec2(-.82,-.88),vec2(-.38,.28),vec2(.97,.76),
  vec2(.44,-.98),vec2(.54,-.47),vec2(-.26,-.42),vec2(.79,.19),vec2(-.24,1.),vec2(-.81,.91),vec2(.20,.79),vec2(.14,-.14));
float ignL(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sunShade(vec3 p,vec3 n){
  vec4 c=uSunVP*vec4(p+n*.008,1.); if(c.w<=0.)return 1.; vec3 s=c.xyz/c.w*.5+.5;
  if(s.x<.0||s.y<.0||s.x>1.||s.y>1.||s.z>1.)return 1.;
  float a=ignL(gl_FragCoord.xy)*6.2832,q=cos(a),w=sin(a); mat2 R=mat2(q,w,-w,q);
  float z=s.z-.0009,sum=0.,cnt=0.;
  if(uByLamp>.5){float l=0.;for(int i=0;i<16;i++)l+=texture(uSunMap,vec3(s.xy+R*PD[i]*.0025,z));return l/16.;}
  for(int i=0;i<10;i++){float d=textureLod(uSunRaw,s.xy+R*PD[i]*uSoft.z,0.).r;if(d<z){sum+=d;cnt+=1.;}}
  if(cnt<.5)return 1.;
  float pen=clamp((z-sum/cnt)*uSoft.x,uSoft.y,uSoft.z),lit=0.;
  for(int i=0;i<16;i++)lit+=texture(uSunMap,vec3(s.xy+R*PD[i]*pen,z));
  return lit/16.;
}
float skyShade(vec3 p,vec3 n){
  vec4 c=uSkyVP*vec4(p+n*.02,1.); vec3 s=c.xyz*.5+.5;
  if(s.x<.0||s.y<.0||s.x>1.||s.y>1.||s.z>1.)return 1.;
  float a=ignL(gl_FragCoord.yx+31.)*6.2832,q=cos(a),w=sin(a); mat2 R=mat2(q,w,-w,q); float lit=0.;
  for(int i=0;i<16;i++)lit+=texture(uSkyMap,vec3(s.xy+R*PD[i]*uSoft.w*(.2+.8*float(i)/15.),s.z-.003));
  return lit/16.;
}
// diffuse in rgb of d, highlight in s; wrap softens the edge of the light for wool
void light(vec3 p,vec3 n,vec3 v,float wrap,float gloss,out vec3 d,out vec3 s){
  float nl=dot(n,uSunDir),sk=skyShade(p,n),sh=uByLamp>.5?sk:nl>-wrap?sunShade(p,n):0.;
  d=uSunCol*pow(clamp((nl+wrap)/(1.+wrap),0.,1.),1.12)*sh+mix(uBounce,uSkyCol,dot(n,uSkyDir)*.5+.5)*mix(.22,1.,sk);
  vec3 h=normalize(uSunDir+v); s=uSunCol*sh*max(nl,0.)*pow(max(dot(n,h),0.),gloss)*(gloss+2.)*.04;
  if(uLamp.w>0.){vec3 l=uLamp.xyz-p;float r=length(l);l/=r;float at=uLamp.w/(.10+r*r*(1.+r*r*.22));
    float ls=uByLamp>.5?sunShade(p,n):1.;d+=uLampCol*at*ls*clamp((dot(n,l)+wrap)/(1.+wrap),0.,1.);s+=uLampCol*at*ls*pow(max(dot(n,normalize(l+v)),0.),gloss)*.25;}
}
vec3 develop(vec3 c){
  c*=uExposure; c=c*(1.+c*.12)/(1.+c*.55)*1.18;
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
  return c+(ignL(gl_FragCoord.xy+7.)-.5)/255.;
}`;

const SOLID_VS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aL; layout(location=3) in float aSlot;
uniform mat4 uVP,uModel; out vec3 vP,vN,vL; flat out int vSlot;
void main(){vec4 p=uModel*vec4(aP,1.);vP=p.xyz;vN=mat3(uModel)*aN;vL=aL;vSlot=int(aSlot+.5);gl_Position=uVP*p;}`;
const SOLID_FS = NOISE + LIGHT_GLSL + `
in vec3 vP,vN,vL; flat in int vSlot; uniform vec3 uSlots[6]; uniform vec4 uPool; out vec4 o;
void main(){
  vec3 n=normalize(vN),v=normalize(uEye.w>.5?uEye.xyz-vP:uEye.xyz),c=uSlots[vSlot],d,s; float gloss=28.,k=.35,wrap=.0;
  if(vSlot==${WOOD}){
    float r=n2(vec2(vL.x*1.3,vL.y*46.+vL.z*31.))*.5+n2(vec2(vL.x*4.7+9.,vL.y*120.-vL.z*90.))*.35;
    float ring=smoothstep(.1,.9,n2(vec2(vL.x*.5+vL.z*3.,(vL.y*.8+vL.z)*17.+n2(vL.xy*2.)*1.5)));
    c*=(1.+.20*r)*mix(vec3(1),vec3(.80,.66,.52),ring*.6); k=.3;
  }else if(vSlot==${YARN}){
    float x=fract(vL.x*95.+atan(vL.z,vL.y)*.32)*2.-1.; c*=.62+.5*sqrt(max(0.,1.-x*x)); n=normalize(n+vec3(x*.5,0,0)); k=0.; wrap=.25;
  }else if(vSlot==${PAPER}){
    c*=1.+.018*n2(vP.xz*90.+vP.y*70.)+.015*n2(vP.xz*vec2(23.,31.)+vP.y*27.); k=0.;
    c*=mix(1.06,uPool.w,smoothstep(.2,1.,length((vP-uPool.xyz)*vec3(.21,.24,.24)))); 
  }else if(vSlot==${METAL}){gloss=70.;k=1.4;}
  else{c*=1.+.03*n2(vL.xy*vec2(5.,60.)+vL.z*50.);k=.30;}
  light(vP,n,v,wrap,gloss,d,s); o=vec4(develop(c*d+s*k),1.);
}`;

/* Loose threads: warp, heddles, reed, rope, fringe. Each is a flat ribbon that
   always faces the eye and is shaded as if it were round.                     */
const THREAD_VS = `
layout(location=0) in vec2 aT; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec3 aC; layout(location=4) in vec4 aX; // radius, wobble, phase, kind
uniform mat4 uVP; uniform vec4 uEye; uniform float uPx; out vec3 vP,vSide,vDir,vC; out vec2 vST; flat out float vKind;
void main(){
  vec3 ab=aB-aA; float len=length(ab); vec3 dir=ab/max(len,1e-6); vec3 p=mix(aA,aB,aT.x);
  p.y+=aX.y*sin(aT.x*3.14159)*sin(aX.z); 
  vec3 e=uEye.w>.5?uEye.xyz-p:uEye.xyz; float dist=uEye.w>.5?length(e):1.; vec3 side=normalize(cross(dir,e));
  float r=max(aX.x,uPx*dist*.5); vC=aC; vKind=aX.w;
  p+=side*r*aT.y; vP=p; vSide=side; vDir=dir; vST=vec2(aT.x*len/aX.x,aT.y); gl_Position=uVP*vec4(p,1.);
}`;
const THREAD_FS = NOISE + YARN_GLSL + LIGHT_GLSL + `
in vec3 vP,vSide,vDir,vC; in vec2 vST; flat in float vKind; out vec4 o;
void main(){
  vec3 v=normalize(uEye.w>.5?uEye.xyz-vP:uEye.xyz); float t=clamp(vST.y,-1.,1.); vec3 c=vC,d,s;
  vec3 n=normalize(vSide*t+normalize(cross(vSide,vDir))*sign(dot(cross(vSide,vDir),v))*sqrt(max(.02,1.-t*t)));
  if(vKind>.5){vec2 y=yarn(vST.x*(vKind>1.5?.45:.42),t,vKind>1.5?1.:1.35,.52,vC.g*7.,vKind>1.5?1.:.55);c*=y.y*(vKind>1.5?1.:1.02);}
  light(vP,n,v,vKind>.5?.28:0.,vKind>.5?12.:60.,d,s); o=vec4(develop(c*d+s*(vKind>.5?.0:1.2)),1.);
}`;

// The finished cloth, on the loom or on the line
const CLOTH_VS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT; layout(location=3) in vec2 aUV;
uniform mat4 uVP,uMove; uniform float uSlide; out vec3 vP,vN,vT; out vec2 vUV;
void main(){vec4 p=uMove*vec4(aP,1.);vP=p.xyz;vN=mat3(uMove)*aN;vT=mat3(uMove)*aT;vUV=aUV+vec2(0,uSlide);gl_Position=uVP*p;}`;
const HOLES_GLSL = `
uniform sampler2D uHoles; uniform float uHoley; uniform vec2 uHoleScale;
// moths leave ragged edges: some threads are chewed further back than others
bool eaten(vec2 uv,float lie){ if(uHoley<.5)return false;
  float m=texture(uHoles,uv*uHoleScale).r; if(m<.02)return false;
  float rag=lie>.5?h11(floor(uv.y)*3.7+1.):h11(floor(uv.x)*5.1+7.); return m>.30+.55*rag; }
// a scrap that has come loose is the same cloth again, showing only its own crossings
uniform sampler2D uScraps; uniform float uScrap;
bool missing(vec2 uv,float lie){ if(uScrap<.5)return eaten(uv,lie);
  ivec2 n=textureSize(uScraps,0); return abs(texelFetch(uScraps,clamp(ivec2(floor(uv)),ivec2(0),n-1),0).r*255.-uScrap)>.5; }`;
const CLOTH_FS = SURFACE_GLSL + LIGHT_GLSL + HOLES_GLSL + `
uniform sampler2D uBakeA,uBakeB; uniform vec2 uTexScale; uniform float uMargin; uniform vec4 uMark; uniform float uThin; uniform vec3 uMarkCol;
in vec3 vP,vN,vT; in vec2 vUV; out vec4 o;
void main(){
  vec2 uv=vUV; uv.y=max(uv.y,.5); vec2 tc=vec2(uv.x+uMargin,uv.y)*uTexScale;
  vec3 v=normalize(uEye.w>.5?uEye.xyz-vP:uEye.xyz),N=normalize(vN),T=normalize(vT-N*dot(N,vT)),B=cross(N,T);
  float back=dot(N,v)<0.?1.:0.; vec4 a,b; float lie;
  if(back<.5){a=texture(uBakeA,tc);b=texture(uBakeB,tc);}
  else{ // the wrong side of the cloth is the same weave with over and under exchanged
    Surf s=surface(uv); const float e=.09; float hx=surface(uv+vec2(e,0)).h,hy=surface(uv+vec2(0,e/uAspect)).h;
    a=vec4(s.c,s.a); b=vec4(normalize(vec3((s.h-hx)/e,(s.h-hy)/e,1.6)).xy*.5+.5,(s.h+1.)/2.8,mix(.32,1.,smoothstep(-.45,.55,s.h))); }
  vec4 cell=texelFetch(uCells,ivec2(clamp(uv.x,0.,uGrid.x-1.),clamp(uv.y,0.,uGrid.y-1.)),0); lie=cell.r;
  if(missing(uv,lie))discard;
  float al=a.a; al=clamp((al-.5)/max(fwidth(al),.001)+.5,0.,1.); if(al<.05)discard;
  if(back>.5){N=-N;}
  vec3 nt=vec3(b.xy*2.-1.,0.); nt.z=sqrt(max(.08,1.-dot(nt.xy,nt.xy)));
  vec3 n=normalize(T*nt.x+B*nt.y+N*nt.z),d,s;
  // threads that stand proud throw small shadows on their neighbours
  vec2 sd=vec2(dot(uSunDir,T),dot(uSunDir,B)); float up=max(dot(uSunDir,N),.15),own=1.;
  vec2 st=sd*uTexScale*vec2(1.,1./uAspect);
  if(back<.5)for(int i=1;i<=4;i++){float q=float(i)*.24;own=min(own,1.-smoothstep(0.,.12,texture(uBakeB,tc+st*q).b-b.b-up*q/2.8));}
  light(vP,n,v,.28,10.,d,s);
  float thr=dot(-N,uSunDir); // a little sun comes through the wool from behind
  vec3 c=a.rgb; float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  if(uMark.y>uMark.x&&uv.y>uMark.x&&uv.y<uMark.y)d*=1.+uMark.z; 
  vec3 col=c*d*mix(.50,1.,own)*mix(.55,1.,b.a)+c*uSunCol*max(thr,0.)*.22*uThin+c*rim*.16*d;
  o=vec4(develop(col),al);
}`;

const DEPTH_FS = `out vec4 o;void main(){o=vec4(1);}`;
const CLOTH_DEPTH_FS = NOISE + HOLES_GLSL + `
uniform sampler2D uBakeA; uniform vec2 uTexScale; uniform float uMargin; in vec2 vUV; out vec4 o;
void main(){vec2 uv=vUV;uv.y=max(uv.y,.5);if(texture(uBakeA,vec2(uv.x+uMargin,uv.y)*uTexScale).a<.5||missing(uv,1.))discard;o=vec4(1);}`;
