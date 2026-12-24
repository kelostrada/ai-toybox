/* ───────────────────────── the bicycle ─────────────────────────
   A small porteur, metres throughout. Angles, chain length and gearing are real:
   36 × 16 teeth, half-inch pitch, so the chain meshes with both sprockets. */
const BIKE = (() => {
  const R = .31, rear = [-.46, R, 0], front = [.52, R, 0], bb = [-.055, .272, 0];
  const seatA = 72 * DEG, headA = 70.5 * DEG, sd = [-cos(seatA), sin(seatA), 0], hd = [-cos(headA), sin(headA), 0];
  const ax = [front[0] - .052 / sin(headA), R, 0], headLo = mad(ax, hd, .345), headHi = mad(ax, hd, .452);
  const cluster = mad(bb, sd, .378), post = mad(bb, sd, .476), crank = .112, T1 = 36, T2 = 16, pitch = .0127;
  const r1 = pitch / (2 * sin(PI / T1)), r2 = pitch / (2 * sin(PI / T2));
  return { R, rear, front, bb, sd, hd, headLo, headHi, cluster, post, crank, T1, T2, r1, r2, pitch, chainZ: .040, pedalZ: .112, grip: [.150, .858, .226], saddle: [post[0] - .012, post[1] + .028, 0] };
})();
const INKS = { frame: '#e4462c', cream: '#fbf0d8', tan: '#c67a3e', tyre: '#2b2e3a', side: '#d8a25e', steel: '#d7dfe6', brass: '#f3bd3c', white: '#fffdf6', bill: '#f7a823', pouch: '#f98f2e', leg: '#f58a2a', face: '#f9b93f', dark: '#262a38', scarf: '#2f5fc4' };

const bikeMeshes = (() => {
  const b = BIKE, o = {};
  const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n) * DEG; return [c[0] + r * cos(a), c[1] + r * sin(a), 0]; });
  const sleeve = (g, p, d, r, l) => g.tube([mad(p, d, -l), mad(p, d, l)], r, 12);

  /* wheel, turning about its own centre */
  { const g = new Geo();
    g.ink(INKS.side, 'matte', 0, 0).torus(b.R - .0265, .0105, 64, 8);
    g.ink(INKS.tyre, 'matte', 1, 0).torus(b.R - .0145, .0150, 72, 10);
    g.ink(INKS.steel, 'gloss', .55, 0).ring(b.R - .052, b.R - .036, .018, 64);
    g.at(mRX(PI / 2), g => { g.ink(INKS.steel, 'gloss', .7, 0).at(mT(0, -.034, 0), g => g.cyl(.011, .011, .068, 14)); for (const s of [-1, 1]) g.at(mT(0, s * .024 - .002, 0), g => g.cyl(.022, .022, .004, 18)); });
    
    g.ink(INKS.brass, 'gloss', .6, 0); for (const a of [20, 200]) g.at(mMul(mRZ(a * DEG), mT(.175, 0, .008)), g => g.box(.045, .016, .010));
    g.stroke([0, b.R - .052, 0], [0, b.R - .088, 0], 1.5); o.wheel = g.build('wheel');
    /* 28 spokes, laced tangentially; kept apart from the wheel so they can blur when it spins */
    const S = [], n = 28; for (let i = 0; i < n; i++) { const s = i & 1 ? 1 : -1, k = (i >> 1) & 1 ? 1 : -1, a = TAU * i / n, h = a + k * 62 * DEG; S.push([.021 * cos(h), .021 * sin(h), s * .024, (b.R - .050) * cos(a), (b.R - .050) * sin(a), s * .004, .5]); }
    o.spokes = { lines: new Strokes(S), draw() {} }; }

  /* frame */
  { const g = new Geo(), F = INKS.frame, tt = mad(b.headLo, b.hd, .080), dt = mad(b.headLo, b.hd, .022);
    g.ink(F, 'gloss', 1, 0);
    g.tube([b.bb, mad(b.bb, b.sd, .392)], .0150, 12).tube([b.cluster, tt], .0138, 12).tube([b.bb, dt], .0160, 12).tube([mad(b.headLo, b.hd, -.004), mad(b.headHi, b.hd, .002)], .0190, 14);
    for (const s of [-1, 1]) {
      g.tube([[b.rear[0], b.rear[1], s * .047], [b.rear[0] + .08, b.rear[1] - .008, s * .044], [b.bb[0] - .05, b.bb[1] + .002, s * .026], [b.bb[0], b.bb[1], s * .018]], t => mix(.0070, .0098, t), 8);
      g.tube([[b.rear[0], b.rear[1], s * .047], mad([b.cluster[0], b.cluster[1] - .015, s * .015], norm(sub(b.rear, b.cluster)), .02)], t => mix(.0062, .0078, t), 8);
      g.at(mT(b.rear[0], b.rear[1], s * .047), g => g.ring(.004, .019, .005, 14)); }
    g.ink(INKS.cream, 'gloss', .8, 0);
    const u = (p, q) => norm(sub(q, p));
    sleeve(g, mad(b.headLo, b.hd, .012), b.hd, .0212, .014); sleeve(g, mad(b.headHi, b.hd, -.014), b.hd, .0212, .014);
    g.tube([mad(tt, u(tt, b.cluster), .016), mad(tt, u(tt, b.cluster), .052)], t => mix(.0170, .0150, t), 12); g.tube([mad(dt, u(dt, b.bb), .016), mad(dt, u(dt, b.bb), .056)], t => mix(.0190, .0172, t), 12);
    g.tube([mad(b.bb, u(b.bb, dt), .02), mad(b.bb, u(b.bb, dt), .05)], .0174, 12); g.tube([mad(b.bb, b.sd, .02), mad(b.bb, b.sd, .05)], .0166, 12);
    g.tube([mad(b.cluster, b.sd, -.030), mad(b.cluster, b.sd, .016)], .0172, 12);
    g.ink(F, 'gloss', 1, 0).at(mMul(mT(b.bb[0], b.bb[1], -.036), mRX(PI / 2)), g => g.cyl(.0225, .0225, .072, 18));
    g.ink(INKS.steel, 'chrome', .8, 0).tube([mad(b.cluster, b.sd, .010), mad(b.post, b.sd, -.004)], .0115, 10);
    /* rear mudguard, its stays, and the brake cable along the top tube */
    g.ink(INKS.cream, 'gloss', 1, 0).tube(arc(b.rear, b.R + .020, 22, 206, 40), t => [.0045, .0245 - .010 * pow(abs(t * 2 - 1), 8)], 10);
    for (const a of [98, 150, 192]) { const p = arc(b.rear, b.R + .016, a, a, 1)[0]; for (const s of [-1, 1]) g.stroke([b.rear[0], b.rear[1], s * .050], [p[0], p[1], s * .022], .8); }
    const c = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = lerp3(tt, b.cluster, mix(.10, .96, t)); c.push([p[0], p[1] - .0155 - .004 * sin(t * PI), .006]); } g.polyline(c, .8);
    /* tail lamp and a little pump clipped under the top tube */
    g.ink('#ff5a3c', 'gloss', .8, 0).at(mChain(mT(arc(b.rear, b.R + .030, 158, 158, 1)[0]), mRZ(158 * DEG)), g => g.sphere(.017, 12, 8));
    o.frame = g.build('frame'); }

  /* saddle */
  { const g = new Geo(), [x, y] = b.saddle, rows = [];
    g.ink(INKS.tan, 'gloss', 1, 0);
    for (let i = 0; i <= 22; i++) { const t = i / 22, X = mix(.142, -.118, t), w = mix(.012, .070, smooth(.30, .86, t)) * sqrt(max(0, 1 - pow(max(0, (t - .88) / .125), 2))) * sqrt(min(1, t / .05 + .1)) + .002, h = .012 + .008 * smooth(.6, 1, t) - .006 * sin(t * PI), row = [];
      for (let j = 0; j < 20; j++) { const a = TAU * j / 20, c = cos(a), s = sin(a); row.push([x + X, y + (s > 0 ? h * pow(s, .7) : -.026 * pow(-s, .45) * smooth(0, .1, t + .02)), -w * sign(c) * pow(abs(c), .72)]); } rows.push(row); }
    g.skin(rows, true, true);
    g.ink(INKS.brass, 'gloss', .4, 0); for (const s of [-1, 1]) for (const xx of [-.092]) { const p = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 4; p.push([x + xx + .0125 * cos(a), y - .024 - i / 40 * .042, s * .040 + .0125 * sin(a)]); } g.tube(p, .0030, 5); }
    g.ink(INKS.dark, 'matte', .6, 0); for (const s of [-1, 1]) g.tube([[x + .118, y - .012, s * .004], [x + .05, y - .046, s * .020], [x - .04, y - .052, s * .022], [x - .10, y - .066, s * .036]], .0036, 6);
    o.saddle = g.build('saddle'); }

  /* everything that turns with the bars; drawn in frame coordinates */
  { const g = new Geo(), F = INKS.frame, q = mad(b.headHi, b.hd, .070), cl = add(q, [.048, .012, 0]);
    g.ink(F, 'gloss', 1, 0);
    for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14, base = lerp3(mad(b.headLo, b.hd, -.030), [ax0(), b.R, 0], t); p.push([base[0] + (b.front[0] - ax0()) * pow(t, 2.6), base[1], s * mix(.031, .045, smooth(0, .3, t))]); } g.tube(p, t => mix(.0130, .0066, t), 9); g.at(mT(b.front[0], b.front[1], s * .045), g => g.ring(.004, .015, .005, 14)); }
    g.ink(INKS.cream, 'gloss', .9, 0).at(mMul(mT(...mad(b.headLo, b.hd, -.026)), mRX(PI / 2)), g => g.at(mT(0, -.040, 0), g => g.cyl(.0165, .0165, .080, 14)));
    g.ink(INKS.steel, 'chrome', .9, 0).tube([mad(b.headHi, b.hd, .0), q], .0118, 12).tube([mad(q, b.hd, -.004), cl], .0112, 12);
    sleeve(g.ink(INKS.steel, 'gloss', .8, 0), mad(b.headHi, b.hd, .010), b.hd, .0195, .007); sleeve(g, mad(b.headLo, b.hd, -.010), b.hd, .0195, .005);
    const bar = []; const K = [[cl[0] - .118, .860, -.232], [cl[0] - .196, .858, -.226], [cl[0] - .10, .860, -.226], [cl[0] - .020, .852, -.185], [cl[0] + .012, .838, -.110], [cl[0] + .004, cl[1] + .004, -.045], [cl[0], cl[1], 0]];
    const half = [K[1], K[2], K[3], K[4], K[5], K[6]], full = [...half, ...half.slice(0, -1).reverse().map(p => [p[0], p[1], -p[2]])]; for (let i = 0; i <= 60; i++) bar.push(spline(full, i / 60));
    g.ink(INKS.steel, 'chrome', 1, 0).tube(bar, .0098, 10, { up: [0, 1, 0] });
    g.ink(INKS.tan, 'matte', 1, 0); for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const v = spline(full, i / 8 * .155); p.push([v[0], v[1], -s * v[2]]); } g.tube(p, t => .0150 + .0012 * sin(t * PI * 9) + .0022 * smooth(.12, 0, t), 12, { up: [0, 1, 0] }); }
    /* brake levers, bell, lamp */
    g.ink(INKS.steel, 'gloss', .6, 0); for (const s of [-1, 1]) g.tube([[cl[0] - .010, .846, s * .176], [cl[0] + .010, .832, s * .205], [cl[0] - .04, .820, s * .236], [cl[0] - .12, .822, s * .250]], .0042, 6);
    g.ink(INKS.brass, 'gloss', .9, 0).at(mChain(mT(cl[0] + .000, .866, .128), mRX(-.25)), g => { g.lathe([[.024, 0], [.0235, .006], [.019, .014], [.010, .0195], [.0, .021]], 18); g.at(mT(0, .019, 0), g => g.sphere(.004, 8, 6)); });
    const L = mad(b.headLo, b.hd, .058); g.ink(INKS.steel, 'chrome', .9, 0).at(mChain(mT(L[0] + .042, L[1] + .006, 0), mRZ(-PI / 2 - .04)), g => { g.lathe([[0, -.028], [.016, -.026], [.030, -.008], [.037, .012], [.037, .022], [.037, .022], [.033, .024]], 22); });
    g.ink('#fff3c4', 'plain', .4, 0).at(mChain(mT(L[0] + .042, L[1] + .006, 0), mRZ(-PI / 2 - .04)), g => g.lathe([[.034, .0225], [.028, .029], [.014, .033], [0, .034]], 22));
    g.ink(INKS.dark, 'matte', .5, 0).tube([L, [L[0] + .03, L[1] - .002, 0]], .006, 8);
    g.ink(INKS.cream, 'gloss', 1, 0).tube(arc(b.front, b.R + .020, 52, 196, 36), t => [.0045, .0245 - .010 * pow(abs(t * 2 - 1), 8)], 10);
    for (const a of [128, 186]) { const p = arc(b.front, b.R + .016, a, a, 1)[0]; for (const s of [-1, 1]) g.stroke([b.front[0], b.front[1], s * .049], [p[0], p[1], s * .022], .8); }
    const cable = (p0, c0, c1, p1) => { const v = []; for (let i = 0; i <= 14; i++) { const t = i / 14, m = 1 - t; v.push([0, 1, 2].map(k => m * m * m * p0[k] + 3 * m * m * t * c0[k] + 3 * m * t * t * c1[k] + t * t * t * p1[k])); } g.polyline(v, .9); };
    cable([cl[0] - .006, .846, .172], [cl[0] + .13, .86, .13], [cl[0] + .10, .72, .02], mad(b.headLo, b.hd, .080)); cable([cl[0] - .006, .846, -.172], [cl[0] + .15, .88, -.12], [cl[0] + .13, .74, -.01], [b.headLo[0] + .030, b.headLo[1] - .01, 0]);
    o.steer = g.build('steer'); o.lamp = [L[0] + .075, L[1] + .004, 0]; o.bell = [cl[0], .885, .128]; }

  /* kickstand, hanging from its own pivot */
  { const g = new Geo(); g.ink(INKS.steel, 'gloss', .8, 0).tube([[0, .012, 0], [0, -.10, 0], [.006, -.262, 0]], t => mix(.0085, .0068, t), 9); g.ink(INKS.dark, 'matte', .8, 0).tube([[.004, -.248, 0], [.030, -.270, 0]], .0088, 9); o.stand = g.build('stand'); }

  /* cranks, chainring; pedals; rear sprocket */
  { const g = new Geo(), teeth = (T, r) => a => r - .0028 + .0052 * smooth(.25, .62, abs(mod(a * T / TAU, 1) * 2 - 1));
    g.ink(INKS.steel, 'gloss', .6, 0).at(mT(0, 0, b.chainZ), g => { g.ring(b.r1 - .016, teeth(b.T1, b.r1), .0045, b.T1 * 6); });
    for (let i = 0; i < 5; i++) g.at(mChain(mRZ(TAU * i / 5 + .3), mT(0, 0, b.chainZ)), g => g.poly([[.008, -.011], [b.r1 - .012, -.0055], [b.r1 - .012, .0055], [.008, .011]], .005));
    for (const s of [1, -1]) g.at(mChain(mRZ(s > 0 ? 0 : PI), mT(0, 0, s * .056)), g => { g.poly([[-.015, -.013], [.012, -.013], [b.crank - .004, -.0082], [b.crank + .010, -.006], [b.crank + .013, 0], [b.crank + .010, .006], [b.crank - .004, .0082], [.012, .013], [-.015, .013], [-.020, 0]], .012); g.at(mT(b.crank, 0, s * .020), g => g.at(mRX(PI / 2), g => g.at(mT(0, -.016, 0), g => g.cyl(.005, .005, .040, 8)))); });
    g.at(mMul(mT(0, 0, -.064), mRX(PI / 2)), g => g.cyl(.0095, .0095, .128, 12)); o.crank = g.build('crank');
    const p = new Geo(); p.ink(INKS.dark, 'matte', .9, 0).box(.070, .010, .012, 0, 0, .030).box(.070, .010, .012, 0, 0, -.030).box(.012, .014, .060, .030, 0, 0).box(.012, .014, .060, -.030, 0, 0).at(mMul(mT(0, 0, -.036), mRX(PI / 2)), g => g.cyl(.008, .008, .072, 10)); o.pedal = p.build('pedal');
    const c = new Geo(); c.ink(INKS.steel, 'gloss', .5, 0).ring(.012, teeth(b.T2, b.r2), .004, b.T2 * 6); o.cog = c.build('cog'); }

  /* chain: alternating plates riding a closed belt path */
  { const outer = new Geo(), link = (g, r, z) => { const p = []; for (let i = 0; i <= 6; i++) { const a = PI / 2 + PI * i / 6; p.push([-b.pitch / 2 + r * cos(a), r * sin(a)]); } for (let i = 0; i <= 6; i++) { const a = -PI / 2 + PI * i / 6; p.push([b.pitch / 2 + r * cos(a), r * sin(a)]); } for (const s of [-1, 1]) g.at(mT(0, 0, s * z), g => g.poly(p, .0012)); return g; };
    o.linkA = link(outer.ink('#8d93a3', 'plain', .42, 0), .0043, .0040).build('linkA'); o.linkB = link(new Geo().ink('#5d6273', 'plain', .42, 0), .0040, .0024).build('linkB'); }
  function ax0() { return b.front[0] - .052 / sin(70.5 * DEG); }
  return o;
})();

/* Belt path of the chain: straight top run, wrap, bottom run, wrap. Returns pose at arc length s. */
const CHAIN = (() => {
  const { bb, rear, r1, r2, pitch } = BIKE, d = [bb[0] - rear[0], bb[1] - rear[1]], D = hypot(...d), th = atan2(d[1], d[0]), be = Math.asin((r1 - r2) / D);
  const run = D * cos(be), a1 = PI + 2 * be, a2 = PI - 2 * be, total = 2 * run + r1 * a1 + r2 * a2, links = 2 * round(total / pitch / 2), step = total / links;
  const topA = th + PI / 2 + be, botA = th - PI / 2 - be;     // contact angles on both sprockets
  const at = s => { s = mod(s, total);                          // moving forward along the top run, over the chainring, back below
    if (s < run) { const t = s / run, p = [rear[0] + r2 * cos(topA), rear[1] + r2 * sin(topA)], q = [bb[0] + r1 * cos(topA), bb[1] + r1 * sin(topA)]; return [mix(p[0], q[0], t), mix(p[1], q[1], t), topA - PI / 2]; } s -= run;
    if (s < r1 * a1) { const a = topA - s / r1; return [bb[0] + r1 * cos(a), bb[1] + r1 * sin(a), a - PI / 2]; } s -= r1 * a1;
    if (s < run) { const t = s / run, p = [bb[0] + r1 * cos(botA), bb[1] + r1 * sin(botA)], q = [rear[0] + r2 * cos(botA), rear[1] + r2 * sin(botA)], sag = -.006 * sin(t * PI); return [mix(p[0], q[0], t), mix(p[1], q[1], t) + sag, botA - PI / 2]; } s -= run;
    const a = botA - s / r2; return [rear[0] + r2 * cos(a), rear[1] + r2 * sin(a), a - PI / 2]; };
  return { total, links, step, at, a: new Instances(links / 2), b: new Instances(links / 2) };
})();
