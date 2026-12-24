/* Overshot cloth as a height field. One unit = one warp end across, one pattern pick (plus its tabby) up. */
const WEAVE = `
uniform highp sampler2D uDraft;      // row 0: shaft of each end; row 1: block (r) and dye (g) of each pick
uniform ivec2 uPeriod;
int wrapi(int a,int n){ a%=n; return a<0? a+n : a; }
int shaftAt(int i){ return int(texelFetch(uDraft, ivec2(wrapi(i,uPeriod.x),0),0).r*255.+.5); }
int blockAt(int j){ return int(texelFetch(uDraft, ivec2(wrapi(j,uPeriod.y),1),0).r*255.+.5); }
bool weftOver(int i,int j){ int s=shaftAt(i), b=blockAt(j); return s==b || s==((b+1)&3); }
float hash1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float hash2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x), mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x), f.y); }
struct Yarn { float z; vec3 n; float dye; float shade; };
const float PI=3.14159265;
float ease(float f){ return .5-.5*cos(PI*f); }
float dease(float f){ return .5*PI*sin(PI*f); }

void patternYarn(inout Yarn y, vec2 p, int j, float detail){
  float fj=float(j);
  float yc = fj+.5 + (vnoise(vec2(p.x*.35,fj*7.3))-.5)*.12;
  float x=p.x-.5, i0=floor(x), f=x-i0; int i=int(i0);
  float a=weftOver(i,j)?1.:0., b=weftOver(i+1,j)?1.:0.;
  float o=mix(a,b,ease(f)), dz=(b-a)*dease(f);
  float r=mix(.32,.56,smoothstep(0.,.7,o))*(1.+(vnoise(vec2(p.x*1.1,fj*5.7))-.5)*.10*detail);
  float d=(p.y-yc)/r; if(abs(d)>=1.) return;
  float prof=sqrt(1.-d*d), k=.60;
  // two-ply wool: soft slanted plies, each a bundle of fibre running the other way
  float t=p.x*1.05+d*.50+hash1(fj)*9.+(vnoise(vec2(p.x*.6,fj*3.1))-.5)*.9;
  float ply=abs(fract(t)-.5)*2.; ply=1.-pow(1.-ply,2.6);
  float s=p.x-d*.42;
  float f1=vnoise(vec2(s*1.7,t*7.+d*3.+fj*13.)), f2=vnoise(vec2(s*4.6+7.,t*19.+d*9.+fj*29.)), f3=vnoise(vec2(s*9.,t*41.+d*17.));
  float fib=f1*.45+f2*.35+f3*.20;
  float z=mix(-.42,.26,o)+r*k*prof+((ply-.8)*.035+(fib-.5)*.09)*detail;
  if(z<=y.z) return;
  float dp=(fract(t)<.5?-1.:1.)*(1.-ply);
  vec3 n=vec3(-dz*.68 + dp*.45*detail, k*d/max(prof,.22)+dp*.22*detail, 1.);
  n.xy+=vec2(.45,1.)*(vec2(f2,f1)-.5)*1.1*detail;
  y.z=z; y.n=normalize(n); y.dye=1.;
  y.shade=mix(.50,1.,pow(prof,.6))*mix(1.,mix(.82,1.03,ply)*mix(.62,1.36,fib),detail)*mix(.55,1.,smoothstep(.05,.8,o));
}
void warpYarn(inout Yarn y, vec2 p, int i, float detail){
  float fi=float(i), xc=fi+.5+(vnoise(vec2(fi*5.1,p.y*.4))-.5)*.10;
  int s=shaftAt(i);
  float v=p.y*2.-1., k0=floor(v), f=v-k0; int k=int(k0);     // knots at pattern-pick centres and at tabby picks
  float h[2];
  for(int m=0;m<2;m++){ int kk=k+m; int j=kk>=0? kk/2 : (kk-1)/2; bool tab=(kk&1)==1;
    h[m]= tab ? (((s+j)&1)==1? .19 : -.16) : (weftOver(i,j)? -.46 : .10); }
  float r=.395*(1.+(vnoise(vec2(fi*3.7,p.y*1.3))-.5)*.14*detail), d=(p.x-xc)/r; if(abs(d)>=1.) return;
  float prof=sqrt(1.-d*d), q=.62;
  float t=p.y*1.55-d*.42+hash1(fi+.5)*5.; float ply=abs(fract(t)-.5)*2.; ply=1.-pow(1.-ply,2.4);
  float s2=p.y+d*.35, f1=vnoise(vec2(s2*2.6,t*9.+fi*11.)), f2=vnoise(vec2(s2*7.,t*27.+fi*19.)), fib=f1*.55+f2*.45;
  float z=mix(h[0],h[1],ease(f))+r*q*prof-.10+((ply-.8)*.025+(fib-.5)*.05)*detail, dz=(h[1]-h[0])*dease(f)*2.;
  if(z<=y.z) return;
  float dp=(fract(t)<.5?-1.:1.)*(1.-ply);
  y.z=z; y.dye=0.; y.n=normalize(vec3(q*d/max(prof,.22)-dp*.20*detail+(f1-.5)*.8*detail, -dz*.75+dp*.32*detail+(f2-.5)*.5*detail, 1.));
  y.shade=mix(.48,1.,pow(prof,.6))*mix(1.,mix(.86,1.02,ply)*mix(.78,1.18,fib),detail);
}
void tabbyYarn(inout Yarn y, vec2 p, int k, float detail){   // lies on the line between pick k-1 and pick k
  float yc=float(k)+(vnoise(vec2(p.x*.5,float(k)*3.3))-.5)*.07, x=p.x-.5, i0=floor(x), f=x-i0; int i=int(i0);
  float a=((shaftAt(i)+k-1)&1)==1?0.:1., b=1.-a;
  float o=mix(a,b,ease(f)), dz=(b-a)*dease(f), r=.255;
  float d=(p.y-yc)/r; if(abs(d)>=1.) return;
  float prof=sqrt(1.-d*d), z=mix(-.34,.10,o)+r*.80*prof;
  float t=p.x*1.7+d*.45+hash1(yc+.2)*4.; float ply=abs(fract(t)-.5)*2.; ply=1.-pow(1.-ply,2.4);
  float fib=vnoise(vec2((p.x-d*.3)*4.,t*17.+yc*9.));
  z+=(fib-.5)*.05*detail;
  if(z<=y.z) return;
  y.z=z; y.dye=0.; y.n=normalize(vec3(-dz*.44+(fib-.5)*.4*detail,.80*d/max(prof,.22)+(fib-.5)*.5*detail,1.));
  y.shade=mix(.50,1.,pow(prof,.6))*mix(1.,mix(.86,1.02,ply)*mix(.80,1.15,fib),detail);
}
Yarn surface(vec2 p, float detail){
  Yarn y=Yarn(-.66,vec3(0,0,1),.80,.30);
  int j=int(floor(p.y)), i=int(floor(p.x));
  warpYarn(y,p,i,detail);
  tabbyYarn(y,p,int(floor(p.y+.5)),detail);
  patternYarn(y,p,j,detail);
  patternYarn(y,p,fract(p.y)<.5? j-1 : j+1,detail);
  return y;
}
/* stray fibres: a few loose hairs lying on top, only worth drawing close up */
float hairs(vec2 p, out float dyed){
  float a=0.; dyed=0.; vec2 g=floor(p/1.7);
  for(int oy=-1;oy<=1;oy++) for(int ox=-1;ox<=1;ox++) for(int m=0;m<3;m++){
    vec2 c=g+vec2(ox,oy); float h=hash2(c+float(m)*17.3), h2=hash2(c*1.7+float(m)*5.1+3.), h3=hash2(c*2.3+float(m)*9.7+11.);
    vec2 q=p-(c+vec2(h,h2))*1.7; float an=(h3-.5)*2.6; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
    float L=.35+.75*h2; q.y+=(h-.5)*1.5*q.x*q.x; 
    float w=smoothstep(.030,.004,abs(q.y))*smoothstep(L,L*.5,abs(q.x));
    if(w>a){ a=w; vec2 o=(c+vec2(h,h2))*1.7; dyed=weftOver(int(floor(o.x)),int(floor(o.y)))?1.:0.; } }
  return a;
}
Yarn cloth(vec2 p, float detail){
  Yarn y=surface(p,detail);
  vec2 L=vec2(-.55,.75);                                   // light from the upper left
  float sh=0.;
  for(int q=1;q<=2;q++){ float r=float(q)*.24; float h=surface(p+L*r,0.).z; sh=max(sh,smoothstep(0.,.34,h-y.z-r*.42)); }
  y.shade*=mix(1.,.50,sh);
  y.shade*=mix(.58,1.,smoothstep(-.58,.40,y.z));
  return y;
}
`;
if (typeof module!=='undefined') module.exports={WEAVE};
