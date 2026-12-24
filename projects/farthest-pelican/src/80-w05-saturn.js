/* ───────────────────────── panel 6 · Saturn's rings · 1.4 billion km ─────────────────────────
   The ring plane is raked toward the reader like a stage. The globe is a real sphere standing on it,
   so its shadow on the rings, and theirs on it, fall where they should. */
WORLDS.push({
  id: 'saturn', light: { sun: norm([.66, .42, .62]), lit: [1, .98, .92], shd: [.62, .54, .78], ink: hex('#221838'), amb: [.5, .45, .7], fog: hex('#4a3a6b'), fogP: [60, .004, .35, 0] }, air: 0, grav: .02, wind: 0, rake: .115,
  bump: x => .010 * noise1(x * 2.7) + .006 * noise1(x * 7.9),
  globe: X => [-25 - X * .10 - 17 * slim(), 17.25, -150, 37],
  skyU(u) { gl.uniform4fv(u.uGlobe, this.globe(V.x)); }, groundU(u) { gl.uniform4fv(u.uGlobe, this.globe(V.x)); },
  sky: `
  uniform vec4 uGlobe;
  vec3 sky(vec3 r){ float e=el(r); vec3 c=mix(vec3(.235,.165,.360),vec3(.085,.068,.190),smoothstep(-.05,.45,e)); c=mix(c,vec3(1.,.95,.85),stars(r,30.,.45,1.05)); c=mix(c,vec3(.85,.82,1.),stars(r.zxy,62.,.28,.8)*.8);
    vec3 sun=normalize(vec3(.66,.42,.62));
    vec3 T=normalize(vec3(mix(.262,.088,uSlim),mix(.176,.150,uSlim),-1.)); float td=acos(clamp(dot(r,T),-1.,1.)); if(td<.06){ vec3 R=normalize(cross(vec3(0.,1.,0.),-T)),U=cross(-T,R); vec2 q=vec2(dot(r,R),dot(r,U))/.027; float d=length(q); c=mix(c,vec3(.93,.70,.38),edge(1.18-d)*.30); if(d<1.03){ vec3 n=vec3(q,sqrt(max(1.-d*d,0.))); vec3 m=mix(vec3(.95,.70,.33),vec3(.99,.80,.48),smoothstep(-.3,.5,q.y)); m*=mix(vec3(.45,.36,.58),vec3(1.),smoothstep(-.03,.03,dot(n,sun)-.02)); c=mix(c,m,edge(1.-d)*step(d,1.012)); } c=mix(c,vec3(.12,.08,.20),pen(d-1.,.9)); }
    /* the planet: oblate, belted */
    vec3 A=normalize(vec3(0.,1.,.115)); vec3 oc=uEye-uGlobe.xyz; oc+=A*dot(oc,A)*.10; vec3 q=r+A*dot(r,A)*.10; float a=dot(q,q), b=dot(oc,q)/a; float R2=uGlobe.w*uGlobe.w; float d=sqrt(max(dot(oc,oc)-b*b*a,0.))/uGlobe.w; if(b<0.&&d<1.03){ float t=-b-sqrt(max(R2*(1.-min(d,1.)*min(d,1.))/a,0.)); vec3 n=normalize(oc+q*t);
      float lat=asin(clamp(dot(n,A),-1.,1.)); vec3 Z=normalize(cross(vec3(1.,0.,0.),A)); float lon=atan(n.x,dot(n,Z)); float w=lat+.007*sin(lon*8.+uT*.03)+.004*sin(lon*21.+lat*40.); float k=w*11.5; float h0=h11(floor(k)+5.), h1=h11(floor(k*2.3)+31.);
      vec3 m=mix(vec3(.985,.850,.600),vec3(.905,.670,.420),h0); m=mix(m,vec3(1.,.945,.785),step(.62,h1)*.75); m=mix(m,vec3(.82,.56,.40),step(h1,.16)*.6); m=mix(m,vec3(.64,.68,.72),smoothstep(1.0,1.2,lat)*.8); m=mix(m,vec3(.25,.15,.28),rule(k,.8)*.50+rule(k*2.3,.55)*.24);
      float cell=floor((lon-.35)/.55+.5); m=mix(m,vec3(.25,.15,.25),pen(length(vec2((lon-.35-cell*.55)*1.3,(lat+.30)*3.4))-.080,.6)*.55);
      /* shadow of the rings: where does the ray to the Sun cross the ring plane? */
      float sA=dot(sun,A); float tt=-dot(n,A)/sA; vec3 pr=n+sun*tt; float rr=length(pr); float rs=(tt>0.&&rr>1.14&&rr<2.35)?1.:0.; rs*=1.-step(abs(rr-1.98),.055); m*=mix(vec3(1.),vec3(.55,.44,.62),rs*.9);
      float l=dot(n,sun); float ter=smoothstep(-.012,.012,l-.04); vec3 sh=m*vec3(.44,.35,.56); m=mix(sh,m,ter); m=mix(m,vec3(.11,.08,.20),(1.-ter)*hatch(dot(n,vec3(40.,60.,20.)),.6)*.35); c=mix(c,m,edge(1.-d)*step(d,1.012)); }
    if(b<0.) c=mix(c,vec3(.13,.09,.21),pen(d-1.,1.5)); return c; }`,
  ground: `
  uniform vec4 uGlobe;
  vec3 ringCol(float r){ float a=vn(vec2(r*.13,1.)), b=vn(vec2(r*.55,5.)), c=vn(vec2(r*2.3,9.)); float t=a*.46+b*.34+c*.20; vec3 k=mix(vec3(.66,.52,.60),vec3(.86,.70,.62),step(.36,t)); k=mix(k,vec3(.955,.835,.690),step(.45,t)); k=mix(k,vec3(1.,.930,.810),step(.535,t)); k=mix(k,vec3(1.,.975,.920),step(.64,t)); return k; }
  vec3 ground(vec2 p,vec3 w,float s){ vec3 g=w-uGlobe.xyz; float r=length(vec2(g.x,g.z*1.012)); if(r<uGlobe.w*1.16) discard; vec3 rd=normalize(w-uEye), oc=uEye-uGlobe.xyz; float b=dot(oc,rd), disc=b*b-dot(oc,oc)+uGlobe.w*uGlobe.w; if(disc>0.&&-b-sqrt(disc)<distance(w,uEye)) discard;
    float z=length(w-uEye); vec3 c=ringCol(r); float gap=max(max(edge(1.5-abs(r-137.)),edge(.45-abs(r-146.6))),max(edge(2.4-abs(r-112.)),edge(.8-abs(r-90.)))); c=mix(c,vec3(.150,.110,.255),gap); c=mix(c,vec3(.52,.40,.56),smoothstep(74.,56.,r)*.8);
    c=mix(c,uInk[0],rule(r*1.0+.3*vn(vec2(r*.4,3.)),.8)*.50); c=mix(c,uInk[0],rule(r*4.3,.55)*.26*smoothstep(30.,9.,z));
    /* up close the bands come apart into ice */
    if(z<30.){ float ang=atan(g.x,g.z)*153.; ang+=p.x-w.x; for(int k=0;k<2;k++){ float f=float(k); vec2 q=vec2(ang*mix(.9,2.6,f),r*mix(1.5,4.4,f)); q.x+=h11(floor(q.y)+f*9.)*7.; vec2 i=floor(q); vec2 e=fract(q)-.5; float h=h21(i+f*40.); vec2 o=(h22(i+3.)-.5)*.40; float R=mix(.07,.30,h*h); e-=o; float wob=1.+.10*sin(atan(e.y,e.x)*4.+h*50.); float d=length(e)*wob; float on=step(.60,h21(i+9.+f)); float fade=smoothstep(mix(30.,15.,f),mix(15.,7.,f),z); c=mix(c,c*vec3(.62,.54,.78),edge(R*1.1-length(e-vec2(-.07,.07)))*on*fade); c=mix(c,vec3(1.,.985,.945),edge(R-d)*on*fade); c=mix(c,uInk[0],pen(d-R,.8)*on*fade*.9); } }
    vec3 sun=normalize(vec3(.66,.42,.62)); float bs=dot(g,sun), ds=bs*bs-dot(g,g)+uGlobe.w*uGlobe.w; if(ds>0.&&bs<0.) s=0.;
    return mix(c*vec3(.50,.42,.70),c,s); }`,
  setup() {
    const m = this.m = {};
    /* Pan, 28 km across, shaped exactly like ravioli */
    { const g = new Geo(), rows = []; for (let i = 0; i <= 20; i++) { const a = -PI / 2 + PI * i / 20, y = sin(a), row = []; for (let j = 0; j < 30; j++) { const b = TAU * j / 30, body = cos(a) * .72, fr = exp(-pow(y / .13, 2)) * (.42 + .035 * sin(b * 11) + .02 * sin(b * 23)), R = body + fr; row.push([R * cos(b), y * .60, R * sin(b)]); } rows.push(row); } g.ink('#f6e3bd', 'matte', 1, 0).skin(rows, true, true); m.pan = g.build('pan'); }
    this.i = { ice: [0, 1, 2].map(() => new Instances(260)) };
  },
  draw(X, t) {
    const { i } = this, k = this.rake; i.ice.forEach(q => q.clear());
    const put = (n, x, z, y, s) => i.ice[mod(n, 3)].add(mChain(mT(x, y - z * k, z), mRY(n * 1.7 + t * (hash(n + 5) - .5) * .5), mRX(n * 2.3 + t * (hash(n + 8) - .5) * .4), mS(s * 1.15, s * .85, s)), hash(n + 2) > .75 ? [.93, .83, .84] : [1, .975, .93]);
    scatter(X, .42, 26, (n, x) => { const h = hash(n + 11), far = h > .32, z = far ? -mix(.8, 24, pow(hash(n + 1), 1.5)) : mix(.8, 2.8, hash(n + 1)), s = mix(.03, .30, pow(hash(n + 6), 3.2)) * (1 + max(-z, 0) * .075); put(n, x + hash(n) * .4, z, (hash(n + 4) - .45) * (far ? .4 + abs(z) * .05 : .15) - s * .2, s); });
    scatter(X, 9, 60, (n, x) => { const s = mix(.5, 1.6, hash(n + 41)); put(n + 900, x + hash(n + 40) * 5, -mix(10, 42, hash(n + 43)), mix(.0, 1.9, hash(n + 44)), s); });
    scatter(X, .115, 17, (n, x) => { for (let j = 0; j < 3; j++) { const q = n * 3 + j + 5000; put(q, x + hash(q) * .1, (j - 1) * .15 + (hash(q + 71) - .5) * .14, -.030 - .040 * hash(q + 72), .038 + .040 * hash(q + 73)); } });
    i.ice.forEach(q => q.upload()); Stage.sky(this); Stage.ground(this, -.05, -420, 14, 520); drawParts(i.ice.map((q, k) => ({ g: boulders()[k], i: q })), { hull: 1.8, pen: .65 });
  }
});
