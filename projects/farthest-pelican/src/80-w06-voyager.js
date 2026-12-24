/* ───────────────────────── panel 7 · one light-day out · 25.9 billion km ───────────────────────── */
WORLDS.push({
  id: 'voyager', light: { sun: norm([-.66, .30, .69]), lit: [.96, .97, 1], shd: [.30, .36, .62], ink: hex('#080b1c'), amb: [.3, .3, .5], fog: hex('#0d1130'), fogP: [30, .01, 0, 0] }, air: 0, grav: .02, wind: 0, lamp: 1,
  sky: `
  vec3 sky(vec3 r){ float e=el(r), a=az(r); vec3 c=mix(vec3(.070,.082,.205),vec3(.040,.046,.130),smoothstep(-.2,.5,abs(e)));
    /* the Milky Way, put down one dot at a time */
    vec3 N=normalize(vec3(.40,.84,.075)); float b=asin(dot(r,N)); float l=atan(r.x,-r.z); float w=.115+.05*vn(vec2(l*2.1,3.)); float band=exp(-b*b/(w*w)); float rift=smoothstep(.30,.62,fbm(vec2(l*4.2,b*13.)+2.)); float core=exp(-pow((l-.42)/.38,2.)); float dens=band*(.50+.65*core)*mix(1.,.30,rift*band);
    c=mix(c,vec3(.135,.150,.325),smoothstep(.20,.22,dens)*.75); c=mix(c,vec3(.200,.205,.400),smoothstep(.46,.48,dens)*.75); c=mix(c,vec3(.30,.27,.47),smoothstep(.74,.76,dens)*.75);
    c=mix(c,vec3(1.,.94,.84),stars(r,150.,dens*.95,.72)); c=mix(c,vec3(.86,.90,1.),stars(r.yzx,105.,dens*.8,.85)*.9); c=mix(c,vec3(1.,.97,.90),stars(r,27.,.55,1.15)); c=mix(c,vec3(.78,.84,1.),stars(r.zxy,58.,.30,.85)*.85);
    /* home: the Sun is only the brightest star now */
    vec3 S=normalize(vec3(-.285,.105,-1.)); vec3 R=normalize(cross(vec3(0.,1.,0.),-S)),U=cross(-S,R); vec2 q=vec2(dot(r,R),dot(r,U)); float d=length(q); c=mix(c,vec3(1.,.93,.70),edge(.0036-d)); float ray=max(edge(.0011*(1.-abs(q.x)/.030)-abs(q.y))*step(abs(q.x),.030),edge(.0011*(1.-abs(q.y)/.030)-abs(q.x))*step(abs(q.y),.030)); c=mix(c,vec3(1.,.95,.78),ray); c=mix(c,vec3(1.,.90,.62),pen(d-.0125,.7)*.55);
    return c; }`,
  setup() {
    const m = this.m = {}, g = new Geo(), W = '#f4f2ec', D = '#2b3048', deca = (r, a = 0) => Array.from({ length: 10 }, (_, i) => [r * cos(a + i * TAU / 10), r * sin(a + i * TAU / 10)]);
    /* Voyager 1: dish, ten-sided bus, record, three booms */
    g.ink(W, 'matte', 1, 0).lathe([[0, .02], [.55, .055], [1.05, .19], [1.50, .42], [1.83, .66], [1.86, .68], [1.86, .68], [1.80, .69], [1.46, .47], [1.02, .24], [.52, .105], [0, .07]].map(p => [p[0], p[1] + .35]), 44); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, P = [.25, .55, 1.05, 1.5, 1.83].map((r, k) => [r * cos(a), [.415, .468, .60, .83, 1.055][k], r * sin(a)]); g.polyline(P, .45); }
    g.ink(W, 'matte', .8, 0); for (const a of [.3, 2.4, 4.5]) g.tube([[1.0 * cos(a), .58, 1.0 * sin(a)], [.22 * cos(a), 1.62, .22 * sin(a)]], .022, 6); g.ink('#d9b25a', 'matte', .9, 1).at(mT(0, 1.55, 0), g => g.lathe([[0, 0], [.30, .03], [.30, .03], [.20, .14], [0, .16]], 20));
    g.ink(D, 'matte', 1, 1).at(mMul(mT(0, .12, 0), mRX(PI / 2)), g => g.poly(deca(.92), .47)); g.ink('#7e879f', 'matte', .7, 1); for (let i = 0; i < 10; i++) if (i % 3) g.at(mMul(mRY(i * TAU / 10 + TAU / 20), mT(.885, .12, 0)), g => g.box(.03, .34, .42));
{ const o = new Geo(); o.ink('#f0b93c', 'matte', .9, 0).at(mChain(mRY(-PI / 2 + TAU / 20 - .02), mT(.915, .12, 0), mRZ(-PI / 2)), o => { o.lathe([[0, 0], [.205, 0], [.205, 0], [.205, .025], [.205, .025], [0, .025]], 30); for (const r of [.06, .105, .15]) { const p = []; for (let i = 0; i <= 28; i++) p.push([r * cos(i / 28 * TAU), .027, r * sin(i / 28 * TAU)]); o.polyline(p, .5); } }); m.onboard = o.build('recordOnBoard'); }
    const lat = (a, b, w, n, g) => { const T = norm(sub(b, a)), S1 = norm(cross(T, [0, 1, .2])), U1 = cross(S1, T), C = [0, 1, 2].map(k => { const h = k * TAU / 3; return add(mul(S1, w * cos(h)), mul(U1, w * sin(h))); }); for (const c of C) g.stroke(add(a, c), add(b, c), 1.1); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const p = lerp3(a, b, i / n), q = lerp3(a, b, (i + 1) / n); g.stroke(add(p, C[k]), add(q, C[(k + 1) % 3]), .6); } };
    m.voyager = g.build('voyager'); { const g = new Geo(); lat.call(0, [.8, .05, .1], [7.4, -.5, .9], .11, 26, g); for (const s of [-1, 1]) g.stroke([.2, -.1, .85], [.2 + s * 3.6, -1.6, 4.2], 1.1); m.boom = { lines: new Strokes(g.seg), draw() {} }; } const G2 = new Geo(); { const g = G2;
    g.ink('#c7ccd8', 'matte', .8, 0).tube([[-.8, .05, 0], [-2.0, -.15, .1]], .030, 6); g.ink(D, 'matte', 1, 0); for (let i = 0; i < 3; i++) g.at(mChain(mT(-2.05 - i * .52, -.16 - i * .06, .1), mRZ(PI / 2 + .1)), g => { g.cyl(.17, .17, .42, 12); for (let k = 0; k < 6; k++) g.at(mRY(k * PI / 3), g => g.box(.05, .36, .015, .20, .21, 0)); });
    g.ink('#c7ccd8', 'matte', .8, 0).tube([[.3, .0, -.8], [.7, -.15, -1.9]], .030, 6); g.ink(W, 'matte', .9, 1).at(mT(.75, -.2, -2.1), g => { g.box(.42, .30, .40); g.ink(D, 'matte', .8, 1).at(mMul(mT(.2, .05, .1), mRZ(-PI / 2)), g => g.cyl(.10, .12, .45, 14)).at(mMul(mT(.2, -.08, -.12), mRZ(-PI / 2)), g => g.cyl(.07, .07, .35, 12)); }); }
    m.arms = G2.build('arms');
    { const g = new Geo(); g.ink('#f0b93c', 'gloss', .9, 0).at(mRX(PI / 2), g => { g.lathe([[0, -.006], [.15, -.006], [.15, -.006], [.15, .006], [.15, .006], [0, .006]], 40); for (const s of [-1, 1]) for (const r of [.032, .062, .080, .098, .116, .134]) { const p = []; for (let i = 0; i <= 32; i++) p.push([r * cos(i / 32 * TAU), s * .0072, r * sin(i / 32 * TAU)]); g.polyline(p, .45); } }); m.record = g.build('record'); }
    { const g = new Geo(); g.ink('#3a2a12', 'plain', 0, 0).box(1, .004, .035); m.dash = g.build('dash'); }
    this.i = { road: new Instances(130), v: new Instances(1), dash: new Instances(400) };
  },
  road: x => .42 * sin(x * .045 + 1.2) * smooth(3, 30, abs(x)),
  /* paved with the pulsar map from the record's sleeve: long and short dashes, binary */
  draw(X, t, hero, o = {}) {
    const { m, i } = this; layRoad(i.road, X, 46, this.road, n => { const k = hash(floor(n / 1) * 3.1) > .5; return k ? [.955, .735, .245] : [.80, .575, .180]; });
    i.dash.clear(); scatter(X, .30, 24, (n, x) => { if (mod(n, 14) > 11) return; const long = hash(n * 1.37) > .5, y0 = this.road(x), y1 = this.road(x + .3); i.dash.add(mChain(mT(x + .12, (y0 + y1) / 2 + .003, 0), mRZ(atan2(y1 - y0, .3)), mS(long ? .20 : .055, 1, 1))); }); i.dash.upload();
    /* its dish still points at Earth, back past the rider's shoulder */
    const Y = norm([-.62, .30, -.72]), Z0 = norm(cross([1, .2, 0], Y)), X0 = cross(Y, Z0); i.v.clear(); i.v.add(mChain(mT(33 - X, 2.75 + .1 * sin(t * .4), -8.0), mBasis(X0, Y, Z0), mRY(-.75 + t * .03), mS(.90))); i.v.upload();
    Stage.sky(this); drawParts([{ g: slab(), i: i.road }], { hull: 2.4, pen: 1.1 }); drawParts([{ g: m.dash, i: i.dash }], { hull: 0, pen: 0 }); drawParts([{ g: m.voyager, i: i.v }, { g: m.arms, i: i.v }, ...(o.taken ? [] : [{ g: m.onboard, i: i.v }]), { g: m.boom, i: i.v, noInk: 1, penC: [.70, .74, .90, 1] }], { hull: 1.9, pen: 1.0 });
  }
});
