/* ───────────────────────── panel 2 · above the weather · 10 km ───────────────────────── */
WORLDS.push({
  id: 'clouds', light: { sun: norm([-.60, .46, .66]), lit: [1, .965, .90], shd: [.78, .69, .88], ink: hex('#33224e'), amb: [.66, .52, .80], fog: hex('#fbb79f'), fogP: [9, .012, .62, 0] }, air: 1, grav: 1, wind: 1.35,
  sky: `
  vec3 sky(vec3 r){ float e=el(r), a=az(r); vec3 c=mix(vec3(1.,.80,.56),vec3(.975,.60,.56),smoothstep(-.02,.10,e)); c=mix(c,vec3(.68,.47,.76),smoothstep(.07,.26,e)); c=mix(c,vec3(.27,.30,.62),smoothstep(.22,.62,e)); c=mix(c,vec3(.13,.16,.42),smoothstep(.6,1.3,e));
    /* long mare's-tails, one tone lighter than the sky */
    for(int k=0;k<4;k++){ float f=float(k); float y=.085+.062*f+.018*sin(a*(2.+f)+f*2.1); float th=.0035+.0085*vn(vec2(a*3.1-uX*.0006+f*9.,f)); float run=smoothstep(.42,.60,vn(vec2(a*1.6-uX*.0004+f*5.3,f*3.))); float d=abs(e-y)-th*run; c=mix(c,mix(vec3(1.,.90,.74),vec3(.93,.66,.76),f*.28),edge(-d)*step(.01,run)*.85); }
    vec3 s=stars(r,42.,.16,.9)*vec3(1.,.95,.85); c=mix(c,vec3(1.,.96,.88),s.x*smoothstep(.28,.6,e)); return c; }`,
  strip: `
  float ridge(float x){ if(uK==9){ float d=min(abs(x-64.)*1.05+3.,min(abs(x-22.)*1.0+11.,abs(x-112.)*.9+15.)); return 21.-d*.86+(fbm(vec2(x*.16,3.))-.5)*9.; } float k=float(uK), s=mix(5.,42.,k/3.); return heads(x/s+k*13.7,k*5.)*s*.30+(vn(vec2(x/s*.23+k*3.,k))-.55)*s*.62-1.6-k*1.5; }
  vec3 face(vec2 p,float h,float sl){ if(uK==9){ float q=h-p.y; float n=fbm(vec2(p.x*.22,p.y*.34)); float side=smoothstep(-.06,.06,sl+(n-.5)*2.6); vec3 rock=mix(vec3(.52,.36,.52),vec3(.30,.24,.45),side); float snow=smoothstep(.02,-.02,q-6.5-n*13.); vec3 c=mix(rock,mix(vec3(1.,.93,.86),vec3(.74,.62,.84),side),snow); float l=rule(p.y*.55+n*3.4+p.x*.22,.6); return mix(c,uInk[0],l*.30*(1.-snow)); }
    float k=float(uK), s=mix(5.,42.,k/3.); float q=(h-p.y)/s; float n=heads(p.x/s*2.3+k*7.,k*9.+2.); vec3 lit=mix(vec3(1.,.80,.71),vec3(1.,.875,.72),k/3.), sh=mix(vec3(.86,.58,.70),vec3(.98,.70,.62),k/3.); float t=q-.10-.20*n; vec3 c=mix(lit,sh,edge(t/.02*.02)); c=mix(c,mix(sh,vec3(.70,.48,.74),.5),smoothstep(.3,1.2,q)); float ln=pen(t,.8)*step(.35,vn(vec2(p.x/s*3.,k))); return mix(c,uInk[0],ln*.45); }`,
  setup() {
    const m = this.m = {}, g = new Geo(), rows = []; g.ink('#fffaf2', 'matte', 1, 0);
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = mix(-19, 19, t), r = 1.95 * pow(clamp(min(t * 3.4, 1)), .55) * pow(clamp((1 - t) * 6.5), .48) + .03, y = .55 * smooth(.32, 0, t), row = []; for (let j = 0; j < 22; j++) { const a = TAU * j / 22; row.push([x, y + r * sin(a), -r * cos(a)]); } rows.push(row); } g.skin(rows, true, false);
    g.ink('#e4462c', 'matte', 1, 1).poly([[-18.4, 1.6], [-14.2, 1.9], [-17.2, 7.4], [-19.6, 7.4]], .35); for (const s of [-1, 1]) { g.at(mChain(mT(-16.2, .9, s * .9), mRX(PI / 2 * -s)), g => g.poly([[-1.9, 0], [1.5, 0], [-.9, 6.2], [-2.6, 6.2]].map(([x, y]) => [x, -s * y * (s > 0 ? -1 : 1) * (s > 0 ? 1 : 1)]), .25)); }
    g.ink('#e8e4ea', 'matte', 1, 1); for (const s of [-1, 1]) g.at(mChain(mT(1.5, -.8, s * 1.4), mRX(s * (PI / 2 - .10))), g => g.poly([[4.4, 0], [-3.2, 0], [-7.6, 16.5], [-5.6, 16.5]], .4)); g.ink('#e4462c', 'matte', 1, 0); for (const s of [-1, 1]) g.at(mChain(mT(3.4, -2.2, s * 6.2), mRZ(-PI / 2)), g => g.lathe([[0, -2.1], [.62, -1.9], [.95, 0], [1.02, 1.4], [.86, 1.7], [0, 1.7]], 16));
    g.ink('#2a3150', 'plain', 0, 0); for (let i = 0; i < 34; i++) for (const s of [-1, 1]) g.at(mT(-12.5 + i * .82, .62, s * 1.90), g => g.box(.34, .50, .06)); g.ink('#2a3150', 'plain', .6, 0).at(mT(17.1, .95, 0), g => g.box(.9, .42, 1.55)); g.ink('#e4462c', 'plain', 0, 0); for (const s of [-1, 1]) g.box(31, .16, .05, -1, -.10, s * 1.945); m.plane = g.build('airliner');
    this.i = { near: new Instances(420), far: new Instances(420), fore: new Instances(40), plane: new Instances(1), trail: new Instances(90) };
  },
  bump: x => .028 * sin(x * 1.35) + .016 * sin(x * 2.9 + 1),
  puff(i, X, zs, dx, fn) { for (const z of zs) scatter(X, dx, 13 + abs(z) * .7, (n, x) => { const h = hash2(n, z), q = fn(z, h, hash2(n + 3, z), n); i.add(mChain(mT(x + (h - .5) * dx * .8, q.y - q.r * .92, z + (hash2(n, z + 9) - .5) * .7), mS(q.r, q.r * .92, q.r)), q.c || null); }); },
  draw(X, t) {
    const { m, i } = this; for (const k in i) i[k].clear(); const col = z => { const k = smooth(3, -16, z); return [mix(.985, .985, k), mix(.835, .72, k), mix(.765, .69, k)]; };
    this.puff(i.near, X, [2.5, 1.6, .8, 0, -.8, -1.7], .66, (z, h, g) => ({ r: mix(.55, .95, h), y: z === 0 ? .028 : z > 0 ? -.05 - .07 * z * z + (g - .5) * .08 : mix(-.05, .10, g) + (g > .86 ? .18 : 0), c: col(z) }));
    this.puff(i.far, X, [-3, -4.6, -6.6, -9, -12.5, -17], 1.35, (z, h, g) => ({ r: mix(.8, 1.7, h) * (1 + abs(z) * .035), y: mix(-.45, .32, g * g) - abs(z) * .030, c: col(z) }));
    const px = -70 + (X - 8) * 2.1; i.plane.add(mChain(mT(px, 14.5 + .3 * sin(t * .5), -128), mRZ(.02))); for (let k = 0; k < 40; k++) { const q = k / 40; i.trail.add(mChain(mT(px - 22 - k * 3.6, 13.2 + .25 * sin(k * 1.3), -130), mS(2.4, .32 + q * .75, .4)), [1, .97, .93]); }
    for (const k in i) i[k].upload();
    Stage.sky(this); Stage.strip(this, 3, -420, -60, 60, 3800); Stage.strip(this, 9, -300, -60, 60, 2600); Stage.strip(this, 2, -170, -40, 40, 1600); Stage.strip(this, 1, -75, -30, 30, 800); Stage.strip(this, 0, -34, -20, 20, 400);
    drawParts([{ g: m.plane, i: i.plane }], { hull: 1.6, pen: .8 }); drawParts([{ g: ballFar(), i: i.trail }], { hull: 0, pen: 0 });
    drawParts([{ g: ballFar(), i: i.far }], { hull: 1.9, pen: 0 }); drawParts([{ g: ball(), i: i.near }], { hull: 2.2, pen: 0 });
  }
});
