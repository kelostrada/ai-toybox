/* ───────────────────────── panel 9 · Sagittarius A* · 26 700 light-years ─────────────────────────
   Every sky pixel here is a light ray integrated through curved space (Schwarzschild, null geodesic:
   d²x/dλ² = −3/2 h² x / r⁵ in units of the horizon radius). The arch over the hole is the far side of the disc. */
WORLDS.push({
  id: 'black-hole', light: { sun: norm([.10, .34, -.93]), lit: [1, .86, .62], shd: [.84, .655, .655], ink: hex('#160811'), amb: [.5, .3, .3], fog: hex('#2a0f1a'), fogP: [40, .010, .30, 0] }, air: 0, grav: .5, wind: 0, rake: .105, lamp: 1,
  hole: X => [3 - X * .06, 0, -236, mix(8.3, 4.9, slim())],
  skyU(u) { const h = this.hole(V.x); gl.uniform4f(u.uHole, h[0], -h[2] * this.rake, h[2], h[3]); }, groundU(u) { this.skyU(u); },
  sky: `
  uniform vec4 uHole;
  const vec3 INKK=vec3(.086,.032,.066);
  vec4 disc(vec3 p,vec3 v,vec3 A){ vec3 X=vec3(1.,0.,0.), Z=normalize(cross(X,A)); float x=dot(p,X), z=dot(p,Z); float r=length(vec2(x,z)); if(r<2.55||r>9.6) return vec4(0.); float ph=atan(z,x); vec3 T=normalize(-X*z+Z*x); float dop=dot(T,-v); float om=pow(r,-1.5); float turn=ph-uT*om*2.2;
    float a=vn(vec2(r*2.6,3.)), n=vn(vec2(r*4.2,cos(turn)*r*1.3+9.))*.55+vn(vec2(r*9.,sin(turn+.8)*r*2.1+4.))*.45; float heat=smoothstep(9.6,2.6,r)*.92+dop*.42+(n-.5)*.62+(a-.5)*.20;
    vec3 c=vec3(.330,.085,.110); c=mix(c,vec3(.640,.190,.110),smoothstep(.10,.12,heat)); c=mix(c,vec3(.905,.390,.140),smoothstep(.30,.32,heat)); c=mix(c,vec3(.985,.665,.275),smoothstep(.52,.54,heat)); c=mix(c,vec3(1.,.880,.590),smoothstep(.76,.78,heat)); c=mix(c,vec3(1.,.975,.880),smoothstep(1.02,1.04,heat));
    float f=fwidth(r)*uPx; float g=(1.-smoothstep(.05,.30,f)); float ln=(1.-smoothstep(.0,1.,abs(fract(r*3.1+.15*sin(turn*3.))-.5)/max(fwidth(r*3.1),1e-4)-.35*uPx))*g; c=mix(c,INKK,ln*.55);
    float edgeA=smoothstep(2.55,2.75,r)*smoothstep(9.6,8.2+1.3*n,r); return vec4(c,edgeA); }
  vec3 sky(vec3 rd){ vec3 A=normalize(vec3(0.,1.,.105)); vec3 o=(uEye-uHole.xyz)/uHole.w; vec3 v=rd; float b=length(cross(o,v)); float tca=-dot(o,v);
    vec4 acc=vec4(0.); bool fell=false; vec3 p=o;
    if(tca>0.&&b<11.5){ p=o+v*max(tca-11.5,0.); float h2=dot(cross(p,v),cross(p,v)); float side=dot(p,A);
      for(int i=0;i<110;i++){ float r2=dot(p,p), r=sqrt(r2); if(r<1.02){ fell=true; break; } if(r>12.&&dot(p,v)>0.) break; float dt=clamp(.115*(r-.75),.035,.9); vec3 a0=-1.5*h2*p/(r2*r2*r); vec3 pm=p+v*dt*.5, vm=v+a0*dt*.5; float rm2=dot(pm,pm); vec3 a1=-1.5*h2*pm/(rm2*rm2*sqrt(rm2)); vec3 q=p+vm*dt; vec3 vn_=v+a1*dt; float s1=dot(q,A);
        if(s1*side<0.&&acc.a<.98){ float f=side/(side-s1); vec4 k=disc(mix(p,q,f),normalize(vm),A); acc.rgb+=(1.-acc.a)*k.rgb*k.a; acc.a+=(1.-acc.a)*k.a; } side=s1; p=q; v=vn_; } }
    v=normalize(mix(normalize(v),rd,smoothstep(6.5,11.2,b))); float e=el(v);   /* far from the hole the bending is eased away, so the sky has no seam */ vec3 c=mix(vec3(.170,.060,.105),vec3(.070,.030,.075),smoothstep(-.1,.5,abs(e))); float mw=fbm(vec2(atan(v.x,-v.z)*3.,e*7.)+2.); c=mix(c,vec3(.245,.095,.125),smoothstep(.55,.56,mw)*.8); c=mix(c,vec3(.320,.135,.140),smoothstep(.63,.64,mw)*.7); float calm=smoothstep(3.4,6.2,b); c=mix(c,vec3(1.,.90,.76),stars(v,30.,.62,1.1)*calm); c=mix(c,vec3(1.,.74,.52),stars(v.yzx,64.,.40,.85)*.85*calm); c=mix(vec3(.105,.036,.075),c,smoothstep(2.7,4.6,b));
    if(fell) c=vec3(.022,.010,.022);
    float rim=pen(b-2.598,1.7); c=mix(c,vec3(1.,.90,.66),rim*step(0.,tca));
    return mix(c,acc.rgb,acc.a); }`,
  ground: `
  uniform vec4 uHole;
  vec3 ground(vec2 p,vec3 w,float s){ vec3 g=(w-uHole.xyz)/uHole.w; float r=length(g); if(r<8.4||g.z<0.) discard; float z=length(w-uEye); float ph=atan(g.x,g.z); float th=ph*r*uHole.w+(p.x-w.x); float u=r*uHole.w; float lane=vn(vec2(u*.16,2.))*.55+vn(vec2(u*.70,6.))*.45; float n=vn(vec2(u*1.1,th*.055+uT*.35))*.6+vn(vec2(u*3.6,th*.16+uT*.6))*.4; float heat=lane*.55+n*.60+smoothstep(19.,9.6,r)*.42-.05;
    vec3 c=vec3(.205,.070,.100); c=mix(c,vec3(.330,.105,.115),edge(heat-.44)); c=mix(c,vec3(.520,.170,.120),edge(heat-.58)); c=mix(c,vec3(.790,.330,.150),edge(heat-.72)); c=mix(c,vec3(.965,.590,.260),edge(heat-.86)); c=mix(c,vec3(1.,.850,.560),edge(heat-1.0)); c=mix(c,uInk[0],rule(u*.62+.5*lane,.9)*.60); c=mix(c,uInk[0],rule(u*2.7,.55)*.30*smoothstep(34.,10.,z));
    if(z<26.){ vec2 q=vec2(th*1.15+uT*2.2,u*2.1); q.x+=h11(floor(q.y))*7.; vec2 i=floor(q), f=fract(q)-.5; float h=h21(i); float l=mix(.10,.40,h); float d=max(abs(f.x)-l,abs(f.y+.05*sin(q.x*5.))-.055); float on=step(.72,h21(i+5.)); c=mix(c,mix(vec3(.985,.60,.24),vec3(1.,.90,.64),step(.5,h)),edge(-d)*on*smoothstep(26.,16.,z)); }
    return mix(c*vec3(.40,.30,.42),c,s); }`,
  setup() { this.m = { ring: new Geo().ink('#ffe2a0', 'glow', 1, 0).torus(.115, .018, 36, 8).build('light') }; this.i = { grit: [0, 1].map(() => new Instances(150)) }; },
  draw(X, t) {
    const { i } = this, k = this.rake; i.grit.forEach(q => q.clear());
    scatter(X, .55, 30, (n, x) => { const h = hash(n + 11), z = h > .28 ? -mix(1.0, 26, pow(hash(n + 1), 1.5)) : mix(.9, 2.6, hash(n + 1)), s = mix(.03, .26, pow(hash(n + 6), 3)) * (1 + max(-z, 0) * .06), hot = hash(n + 9); i.grit[mod(n, 2)].add(mChain(mT(x + hash(n) * .5, -z * k + s * .1 + .12 * hash(n + 13) * (hash(n + 14) > .7 ? 3 : 0), z), mRY(n * 1.7 + t * .3), mRX(n * 2.3), mS(s * 1.2, s * .8, s)), hot > .7 ? [.96, .55, .24] : [.46, .20, .20]); });
    i.grit.forEach(q => q.upload()); Stage.sky(this); Stage.ground(this, -.004, -240, 14, 620); drawParts(i.grit.map((q, j) => ({ g: boulders()[j], i: q })), { hull: 1.7, pen: .6 });
  }
});
