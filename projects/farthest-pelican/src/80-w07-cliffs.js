/* ───────────────────────── panel 8 · the Cosmic Cliffs, Carina · 7 500 light-years ───────────────────────── */
WORLDS.push({
  id: 'cosmic-cliffs', light: { sun: norm([-.46, .68, .57]), lit: [1, .97, .93], shd: [.70, .52, .60], ink: hex('#2c1022'), amb: [.55, .30, .36], fog: hex('#d98a62'), fogP: [14, .010, .55, 0] }, air: 0, grav: .1, wind: .12, rake: .05,
  bump: x => .012 * noise1(x * 1.1),
  sky: `
  /* stars wear the eight spikes of the telescope that first saw this place clearly */
  vec3 spiky(vec3 c,vec3 r,vec3 S,float R,vec3 tint){ S=normalize(S); float k=dot(r,S); if(k<.98) return c; vec3 X=normalize(cross(vec3(0.,1.,0.),-S)),U=cross(-S,X); vec2 q=vec2(dot(r,X),dot(r,U)); float d=length(q); float s=0.; for(int i=0;i<3;i++){ float a=float(i)*1.0472+.5236; vec2 e=vec2(cos(a),sin(a)); float l=abs(dot(q,e)), n=abs(dot(q,vec2(-e.y,e.x))); s=max(s,edge(R*.085*(1.-l/(R*4.4))-n)*step(l,R*4.4)); } s=max(s,edge(R*.05*(1.-abs(q.x)/(R*2.2))-abs(q.y))*step(abs(q.x),R*2.2)); c=mix(c,tint,edge(R*1.55-d)*.35); c=mix(c,vec3(1.,.985,.95),s); c=mix(c,vec3(1.),edge(R*.62-d)); c=mix(c,vec3(.10,.12,.28),pen(d-R*.62,.7)*.6); return c; }
  vec3 sky(vec3 r){ float e=el(r), a=az(r); float n=fbm(vec2(a*3.2+1.,e*4.-uT*.004)), m=fbm(vec2(a*7.+n*2.,e*9.)); float h=e+.10*(n-.5)+.03*(m-.5);
    vec3 c=mix(vec3(.98,.84,.72),vec3(.60,.795,.835),smoothstep(-.02,.050,h)); c=mix(c,vec3(.255,.545,.735),smoothstep(.035,.125,h)); c=mix(c,vec3(.105,.270,.520),smoothstep(.11,.25,h)); c=mix(c,vec3(.050,.095,.260),smoothstep(.24,.55,h));
    /* veils streaming off the ridge, two flat tones and a contour */
    float v=fbm(vec2(a*9.+e*3.,e*2.4-uT*.012)+4.); float up=smoothstep(.16,-.01,e); c=mix(c,vec3(1.,.86,.72),edge(v-.60+.0*up)*up*.55); c=mix(c,vec3(1.,.93,.84),edge(v-.67)*up*.6); c=mix(c,vec3(.16,.14,.34),pen(v-.60,.7)*up*.30);
    c=mix(c,vec3(.17,.36,.60),edge(fbm(vec2(a*2.3+8.,e*5.))-.56)*smoothstep(.10,.2,e)*.55);
    c=mix(c,vec3(1.,.95,.86),stars(r,26.,.62,1.15)); c=mix(c,vec3(1.,.80,.62),stars(r.yzx,40.,.32,1.)); c=mix(c,vec3(.86,.94,1.),stars(r.zxy,66.,.45,.85));
    c=spiky(c,r,vec3(-.235,.165,-1.),.0062,vec3(.70,.88,1.)); c=spiky(c,r,vec3(.300,.108,-1.),.0045,vec3(1.,.80,.60)); c=spiky(c,r,vec3(.115,.225,-1.),.0036,vec3(.80,.92,1.)); c=spiky(c,r,vec3(-.48,.10,-1.),.0040,vec3(1.,.84,.70)); c=spiky(c,r,vec3(.62,.19,-1.),.0050,vec3(.75,.9,1.)); c=spiky(c,r,vec3(-.92,.24,-1.),.0052,vec3(1.,.9,.8)); return c; }`,
  ground: `
  vec3 ground(vec2 p,vec3 w,float s){ float z=length(w-uEye); vec2 q=p*vec2(.16,.30); float a=fbm(q+vec2(0.,3.)), n=fbm(q*1.5+a*2.6); float t=n; vec3 c=vec3(.560,.225,.190); c=mix(c,vec3(.735,.340,.215),edge(t-.36)); c=mix(c,vec3(.880,.500,.290),edge(t-.47)); c=mix(c,vec3(.975,.700,.470),edge(t-.57)); c=mix(c,vec3(1.,.870,.690),edge(t-.665));
    float fade=smoothstep(90.,14.,z); for(int i=0;i<4;i++){ float k=.36+.105*float(i)-.005*float(i*i); c=mix(c,uInk[0],pen(t-k,.95)*.62*mix(.35,1.,fade)); } c=mix(c,uInk[0],rule(t*42.,.55)*.18*fade); return mix(c*vec3(.60,.44,.56),c,s); }`,
  strip: `
  float ridge(float x){ float k=float(uK), s=mix(16.,95.,k/3.); float u=x/s+k*9.3; float b=1.-abs(2.*vn(vec2(u*1.1,k*3.))-1.), d=1.-abs(2.*vn(vec2(u*2.9+3.,k))-1.), e=vn(vec2(u*8.,k+5.)), f=vn(vec2(u*21.,k+8.)); return s*(.03+.34*b*b*b+.115*d*d*(.4+b)+.045*e+.012*f)-k*1.5; }
  vec3 face(vec2 p,float h,float sl){ float k=float(uK), s=mix(16.,95.,k/3.); float q=(h-p.y)/s; vec2 u=p/s; float a=fbm(u*vec2(2.6,2.)+k*7.), n=fbm(u*vec2(4.6,2.6)+a*2.2+k*3.); float t=n+.42*exp(-q*9.)-.10*smoothstep(.0,.5,q)-.04*clamp(sl,-1.,1.); vec3 far=mix(vec3(0.),vec3(.22,.20,.18),k/3.); vec3 c=vec3(.360,.130,.160)+far; c=mix(c,vec3(.590,.235,.180)+far*.8,edge(t-.40)); c=mix(c,vec3(.800,.400,.230)+far*.5,edge(t-.50)); c=mix(c,vec3(.955,.620,.400)+far*.2,edge(t-.60)); c=mix(c,vec3(1.,.850,.680),edge(t-.74)); c=mix(c,vec3(1.,.950,.880),edge(t-.88));
    for(int i=0;i<5;i++) c=mix(c,uInk[0],pen(t-(.40+.10*float(i)+(i>2?.04:0.)+(i>3?.04:0.)),.9)*mix(.62,.35,k/3.)); return c; }`,
  setup() {
    const m = this.m = {}; m.pillars = [1, 2, 3].map(sd => { const r = RNG(sd * 11), g = new Geo(); g.ink('#ffffff', 'cloud', 1, 0); let x = 0; for (let i = 0; i < 15; i++) { const t = i / 14, R = mix(.62, .20, pow(t, .75)) * r(.82, 1.2) * (i === 14 ? 1.25 : 1); x += r(-.10, .13); g.at(mMul(mT(x + r(-.1, .1), t * 3.6, r(-.1, .1)), mS(R, R * 1.05, R)), g => g.sphere(1, 20, 13)); if (i < 13 && r() > .45) { const s = r() > .5 ? 1 : -1; g.at(mMul(mT(x + s * R * .8, t * 3.6 + r(-.1, .2), r(-.2, .3)), mS(R * r(.35, .6))), g => g.sphere(1, 16, 10)); } } return g.build('pillar'); });
    { const g = new Geo(), p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, R = i & 1 ? .038 : i % 4 ? .085 : .16; p.push([R * cos(a), R * sin(a)]); } g.ink('#fff6dc', 'glow', 1, 0).poly(p, .02); g.sphere(.055, 16, 10); m.star = g.build('babystar'); }
    this.i = { p: [0, 1, 2].map(() => new Instances(40)), puff: new Instances(300), star: new Instances(40) };
  },
  draw(X, t) {
    const { m, i } = this, k = this.rake; i.p.forEach(q => q.clear()); i.puff.clear(); i.star.clear();
    const tone = h => h > .66 ? [.93, .56, .35] : h > .33 ? [.82, .42, .27] : [.70, .32, .24];
    scatter(X, 5.2, 58, (n, x) => { const z = -mix(4.4, 34, pow(hash(n + 1), 1.35)), s = mix(.55, 1.5, hash(n + 7)) * (1 + abs(z) * .045), px = x + hash(n) * 4, j = mod(n, 3); i.p[j].add(mChain(mT(px, -.25 - z * k, z), mRY(hash(n + 3) * .8 - .4), mRZ((hash(n + 4) - .62) * .22), mS(s, s, s)), tone(hash(n + 8))); });
    for (const z of [2.2, 1.35, -1.25, -2.3, -3.6]) scatter(X, .80, 15 + abs(z), (n, x) => { const h = hash2(n, z * 7), g = hash2(n + 3, z * 5); if (g < .35) return; const r = mix(.22, .52, h) * (z > 0 ? .8 : 1.1); i.puff.add(mChain(mT(x + h * .7, -z * k - r * mix(.74, .52, g), z + (g - .5) * .6), mS(r * 1.35, r, r)), tone(hash2(n, z * 3))); });
    i.p.forEach(q => q.upload()); i.puff.upload();
    Stage.sky(this); Stage.strip(this, 3, -560, -60, 120, 5000); Stage.strip(this, 2, -300, -40, 90, 2700); Stage.strip(this, 1, -150, -20, 60, 1400); Stage.strip(this, 0, -72, -10, 40, 700); Stage.ground(this, -.004, -420, 14, 1200);
    drawParts([...i.p.map((q, j) => ({ g: m.pillars[j], i: q })), { g: ball(), i: i.puff }], { hull: 2.0, pen: 0 });
  }
});
