/* ───────────────────────── the pelican ─────────────────────────
   Drawn in the bicycle's own frame, so feet find pedals and wrists find grips.
   Plumage is one continuous skin from tail to bill; wings are bones plus feathers. */
const Pelican = (() => {
  /*            x      y     back   belly  half-width : one row per station along the spine */
  const SPINE = [[-.585, .858, .012, .012, .030], [-.505, .872, .062, .052, .082], [-.400, .897, .118, .112, .136], [-.270, .925, .166, .172, .174], [-.130, .963, .186, .206, .192],
    [.005, 1.020, .172, .204, .184], [.112, 1.106, .130, .164, .146], [.176, 1.212, .086, .106, .096], [.176, 1.322, .059, .068, .065], [.126, 1.424, .048, .053, .052],
    [.092, 1.520, .046, .048, .048], [.118, 1.608, .052, .050, .050], [.192, 1.660, .058, .054, .053], [.272, 1.660, .048, .050, .046], [.330, 1.640, .026, .034, .032]];
  const HEAD = 12, NECK0 = 5;                                                    // stations
  const HIP = [-.015, .890, .082], TIBIA = .372, TARSUS = .345;
  const skin = new Limb(86, 34, INKS.white, 'skin'), bill = new Limb(26, 14, INKS.bill, 'bill'), ramusL = new Limb(16, 7, INKS.bill, 'plain', .7), ramusR = new Limb(16, 7, INKS.bill, 'plain', .7), pouch = new Limb(30, 30, INKS.pouch, 'pouch');
  const thigh = [new Limb(12, 14, INKS.white), new Limb(12, 14, INKS.white)], shank = [new Limb(26, 9, INKS.leg, 'plain', .85), new Limb(26, 9, INKS.leg, 'plain', .85)], arm = [new Limb(26, 14, INKS.white, 'matte'), new Limb(26, 14, INKS.white, 'matte')];
  const SC = 20, scarf = [0, 1].map(() => ({ limb: new Limb(SC, 8, INKS.scarf, 'scarf', .8), p: Array.from({ length: SC }, (_, i) => [-.02 * i, 1.2, 0]), q: null })), wrap = new Limb(25, 8, INKS.scarf, 'scarf', .8);
  scarf.forEach(s => s.q = s.p.map(p => p.slice()));

  /* webbed foot: four toes, all joined, as in every pelican */
  const foot = (() => { const g = new Geo(), toes = [[-.030, -.040], [.078, -.058], [.122, -.006], [.098, .046]], web = [];
    g.ink(INKS.leg, 'plain', .85, 0); const C = [0, 0];
    toes.forEach((t, i) => { web.push(t); const n = toes[i + 1]; if (n) for (const k of [.3, .5, .7]) { const m = [mix(t[0], n[0], k), mix(t[1], n[1], k)], dip = .80 - .10 * sin(k * PI); web.push([m[0] * dip, m[1] * dip]); } }); web.push([-.012, .012]);
    g.at(mRX(-PI / 2), g => g.poly(web.map(p => [p[0], p[1]]), .008));
    for (const t of toes) { const e = [t[0], .004, -t[1]]; g.tube([[0, .010, 0], [t[0] * .5, .010, -t[1] * .5], e], k => mix(.0085, .0045, k), 7); g.at(mT(e), g => g.sphere(.0052, 7, 5)); }
    g.at(mT(0, .012, 0), g => g.sphere(.014, 10, 7)); return g.build('foot'); })();
  const eye = new Geo().ink('#1c1e2b', 'plain', 0, 0).sphere(1, 16, 10).build('eye'), glint = new Geo().ink('#ffffff', 'glow', 0, 0).sphere(1, 10, 6).build('glint');
  const patch = new Geo().ink(INKS.face, 'plain', .55, 0).sphere(1, 22, 12).build('patch');

  /* feathers: unit length along x, vane across z */
  const feather = (shape, camber) => { const g = new Geo(), n = 11, rows = []; g.ink('#ffffff', 'feather', .72, 0);
    for (let i = 0; i <= n; i++) { const x = i / n, w = shape(x), row = []; for (const [z, y] of [[-1, 0], [-.5, .5], [0, 1], [.5, .5], [1, 0], [.5, -.5], [0, -1], [-.5, -.5]]) row.push([x, y * .007 * (1 - .6 * x) + camber * (1 - z * z) * w, z * w * .5]); rows.push(row); }
    g.skin(rows, true, true); return g.build('feather'); };
  const vane = feather(x => max(.03, pow(sin(clamp(x * .93 + .07) * PI), .42) * smooth(-.12, .22, x) * mix(.72, 1, smooth(0, .5, x))), .10), covert = feather(x => max(.03, pow(sin(clamp(x * .90 + .10) * PI), .52)), .16);
  const F = { vane: new Instances(120), covert: new Instances(160) };
  const DARK = hex(INKS.dark), WHITE = hex(INKS.white), PALE = [.90, .91, .93];
  const plume = (set, base, dir, normal, length, width, color, tip = 0, curl = 0, id = 0) => { const x = norm(dir); let z = norm(cross(x, normal)); const y = cross(z, x); F[set].add(mBasis(mul(x, length), mul(y, length), mul(z, width), base), color, [curl, id, tip, id]); };

  const P = {                                                                     // the pose; the ride writes targets, step() settles them
    t: 0, crank: 0, wind: 1, grav: 1, air: 1, steer: 0, head: [0, 0, 0], yaw: 0, nod: 0, tilt: 0, jaw: 0, vol: 0, sway: 0, bob: 0, spread: 0, flap: 0, blink: 0, footDown: 0, look: [0, 0], stand: 0,
    pouchP: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], pouchV: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], headM: mI(), jawM: mI(), pouchC: [0, 0, 0], catchP: [0, 0, 0], headPrev: null, feet: [mI(), mI()]
  };

  /* ── lower mandible and pouch ── kept apart from the rest: the same bird can be printed with a fuller bill */
  function buildPouch() {
    const p = P, HM = P.headM, L = .530;
    const open = p.jaw * .78, hinge = [-.052, -.019, 0], JM = mChain(HM, mT(hinge), mRZ(.034 - open)); P.jawM = JM;
    const V = p.vol, bow = .010 * p.jaw + .040 * smooth(0, 1.2, V), LL = L + .034, ram = t => [LL * t, -.004 - .010 * sin(t * PI) + .004 * smooth(.9, 1, t), (.036 + bow * sin(pow(t, .8) * PI)) * pow(max(0, 1 - pow(t, 3.2)), .6) + .0015];
    for (const [r, s] of [[ramusL, -1], [ramusR, 1]]) { for (let k = 0; k < r.R; k++) { const t = k / (r.R - 1), q = ram(t); r.oval(k, mPt(JM, [q[0], q[1], q[2] * s]), mDir(JM, [0, 0, -1]), mDir(JM, [0, 1, 0]), .0052, .0066 * mix(1.25, .8, t)); } r.finish(); }
    const throat = mPt(HM, [-.120, -.112, 0]), jy = mDir(JM, [0, 1, 0]), jz = mDir(JM, [0, 0, 1]), jx = mDir(JM, [1, 0, 0]), down = norm(lerp3(mul(jy, -1), [0, -1, 0], .45 + .4 * min(V, 1)));
    const D0 = .062 + .014 * p.jaw + .27 * V, W0 = .050 * V, hollow = smooth(.04, .30, p.jaw), half = pouch.S / 2;
    for (let k = 0; k < pouch.R; k++) {
      const u = k / (pouch.R - 1), neck = smooth(.34, 0, u), q = ram(clamp((u - .16) / .84)), rim = mPt(JM, [q[0], q[1] - .004, 0]);
      const back = smooth(.26, 0, u), c = lerp3(rim, throat, back * .96), wr = mix(q[2], .030, back), prof = pow(max(0, sin(PI * pow(u, mix(.80, .92, min(V, 1))))), mix(.80, .62, min(V, 1)));
      const dep = max(D0 * prof, .003), w = wr + W0 * pow(prof, 1.4), dir = norm(lerp3(down, norm(sub(jx, mul(jy, .9))), back * .62));
      const hump = m => max(0, 1 - abs(u - m) * 3.4), sag = [0, 1, 2].map(i => p.pouchP[0][i] * hump(.25) + p.pouchP[1][i] * hump(.5) + p.pouchP[2][i] * hump(.75));
      for (let s = 0; s <= half; s++) { const a = PI * s / half, cx = cos(a), sy = pow(sin(a), .82), W = mix(wr, w, sy); const J = sy; pouch.put(k, s, c[0] + jz[0] * cx * W + dir[0] * dep * sy + sag[0] * J, c[1] + jz[1] * cx * W + dir[1] * dep * sy + sag[1] * J, c[2] + jz[2] * cx * W + dir[2] * dep * sy + sag[2] * J); }
      for (let s = half + 1; s < pouch.S; s++) { const a = PI * (pouch.S - s) / half, cx = cos(a), sy = pow(sin(a), .82), th = .005, inner = max(dep - th, 0) * hollow * (1 - back), W = mix(wr, w, sy) - th * .8; const J = sy * hollow; pouch.put(k, s, c[0] + jz[0] * cx * W + dir[0] * inner * sy + sag[0] * J, c[1] + jz[1] * cx * W + dir[1] * inner * sy + sag[1] * J, c[2] + jz[2] * cx * W + dir[2] * inner * sy + sag[2] * J); }
      if (k === round(pouch.R * .46)) { P.pouchC = [0, 1, 2].map(i => c[i] + dir[i] * dep * .55 + sag[i]); P.catchP = [0, 1, 2].map(i => c[i] - dir[i] * .02); }
    }
    pouch.finish();
  }

  function build(dt) {
    const p = P, b = BIKE, bob = p.bob, sw = p.sway;
    /* ── spine ── */
    const S = SPINE.map((r, i) => { const w = smooth(NECK0 - .5, HEAD - .5, i), h = smooth(HEAD - 4, HEAD, i), body = 1 - w; return [r[0] + p.head[0] * w, r[1] + bob * body + p.head[1] * w, sw * body * (r[1] - .74) + p.head[2] * w, r[2], r[3], r[4]]; });
    const H = S[HEAD].slice(0, 3), R0 = mChain(mRY(p.yaw), mRZ(p.nod), mRX(p.tilt));
    for (let i = HEAD - 2; i < S.length; i++) { const k = smooth(HEAD - 3, HEAD, i), v = sub(S[i].slice(0, 3), H), r = mDir(mChain(mRY(p.yaw * k), mRZ(p.nod * k), mRX(p.tilt * k)), v); S[i][0] = H[0] + r[0]; S[i][1] = H[1] + r[1]; S[i][2] = H[2] + r[2]; }
    const n = skin.R; let prevS = [0, 0, -1];
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), c = spline(S, t), a = spline(S, max(t - .006, 0)), e = spline(S, min(t + .006, 1)), T = norm(sub(e, a));
      let Sd = norm(mad(prevS, T, -dot(prevS, T))); const zb = norm(mad([0, 0, -1], T, T[2])); Sd = norm(lerp3(Sd, zb, .2)); prevS = Sd; const U = cross(T, Sd);
      const breathe = 1 + .012 * sin(p.t * 1.9) * smooth(.1, .3, t) * smooth(.55, .4, t); skin.oval(k, c, Sd, U, max(c[5], .004) * breathe, max(c[3], .004), max(c[4], .004) * breathe);
    }
    skin.finish();

    /* ── head frame: x along the bill, y up ── */
    const hx = norm(mDir(R0, [cos(-.27), sin(-.27), 0])), hz = norm(mDir(R0, [0, 0, 1])), hy = cross(hz, hx), HM = mBasis(hx, hy, hz, mad(mad(H, hx, .062), hy, .008)); P.headM = HM;
    const inHead = q => mPt(HM, q), L = .530;
    for (let k = 0; k < bill.R; k++) { const t = k / (bill.R - 1), x = -.030 + (L + .030) * t, hook = .022 * pow(smooth(.88, 1, t), 1.3), y = .006 - .014 * sin(t * PI) - hook + .005 * smooth(.80, .92, t);
      const w = mix(.034, .0215, smooth(0, .45, t)) + .0065 * smooth(.45, .84, t) - .021 * smooth(.88, 1, t), h = mix(.034, .0105, smooth(0, .46, t)) + .0035 * smooth(.84, .93, t) - .009 * smooth(.94, 1, t), d = mix(.014, .008, t);
      bill.oval(k, inHead([x, y, 0]), mul(hz, -1), hy, max(w, .004), max(h, .003), d); }
    bill.finish();

    buildPouch();

    /* ── legs ── */
    for (const s of [0, 1]) {
      const side = s ? -1 : 1, a = p.crank + (s ? PI : 0), pd = [b.bb[0] + b.crank * cos(a), b.bb[1] - b.crank * sin(a), side * b.pedalZ];
      const pitch = -.10 - .26 * cos(a + 1.0), hip = [HIP[0], HIP[1] + bob, HIP[2] * side + sw * .15];
      let heel = add(pd, mDir(mRZ(pitch), [-.052, .014, 0])), fp = pitch;
      if (s === 1 && p.footDown > 0) { heel = lerp3(heel, [.03, .010, -.225], smooth(0, 1, p.footDown)); fp = mix(fp, 0, p.footDown); }
      const kn = ik(hip, heel, TIBIA, TARSUS, [-1, .10, side * .06]), Z = [0, 0, -1], th = thigh[s], sh = shank[s];
      for (let k = 0; k < th.R; k++) { const t = k / (th.R - 1), c = lerp3(mad(hip, norm(sub(hip, kn)), .05), lerp3(hip, kn, .56), t), T = norm(sub(kn, hip)), Sd = norm(mad(Z, T, -dot(Z, T))), U = cross(T, Sd), r = mix(.082, .020, pow(t, .85)) * pow(1 - pow(t, 7) * .55, 1); th.oval(k, c, Sd, U, r * .74, r, r * 1.04); } th.finish();
      const K = [lerp3(hip, kn, .46), lerp3(hip, kn, .84), kn, lerp3(kn, heel, .16), lerp3(kn, heel, .7), heel];
      for (let k = 0; k < sh.R; k++) { const t = k / (sh.R - 1), c = spline(K, t), T = norm(sub(spline(K, min(t + .02, 1)), spline(K, max(t - .02, 0)))), Sd = norm(mad(Z, T, -dot(Z, T))), U = cross(T, Sd), r = .0098 + .0052 * exp(-pow((t - .42) / .07, 2)) + .003 * smooth(.9, 1, t); sh.oval(k, c, Sd, U, r * .9, r); } sh.finish();
      P.feet[s] = mChain(mT(heel), mRZ(fp), mRY(side * -.10), mS(1.12, 1.12, side * 1.12));
    }

    /* ── wings ── */
    F.vane.clear(); F.covert.clear();
    for (const s of [0, 1]) {
      const side = s ? -1 : 1, k = smoother(0, 1, p.spread), gust = p.wind, z = v => [v[0], v[1], v[2] * side], f = p.flap * .5;
      const sho = [.040, 1.118 + bob, .128 * side + sw * .35], G = b.grip, st = p.steer, gx = [G[0] + .012 - sin(st) * side * G[2] * .9, G[1] + .030, G[2] * side + sin(st) * (G[0] - b.headHi[0]) * -1];
      const L1 = .262, L2 = .292, L3 = mix(.085, .215, k), el = ik(sho, gx, L1, L2, z([-.72, -.34, .62]));
      const a1 = norm(sub(el, sho)), a2 = norm(sub(gx, el)), a3 = norm(z([.62, -.62, -.22]));
      const b1 = norm(z([-.16, .30 + f, 1])), b2 = norm(z([.26, .13 + f * 1.3, 1])), b3 = norm(z([-.20, -.02 + f * 1.7, 1]));
      const d1 = slerp3(a1, b1, k), d2 = slerp3(a2, b2, k), d3 = slerp3(a3, b3, k), E = mad(sho, d1, L1), W = mad(E, d2, L2), T = mad(W, d3, L3);
      const nA = norm(z([-.10, .30, 1])), nB = norm(z([.04, 1, -.12 - f * .8])), nn = slerp3(nA, nB, k);
      const K = [[...mad(sho, d1, -.05), .060, .040], [...sho, .074, .046], [...lerp3(sho, E, .55), .056, .036], [...E, .044, .029], [...lerp3(E, W, .5), .037, .025], [...W, .027, .021], [...lerp3(W, T, .6), .019, .015], [...T, .006, .006]], lm = arm[s];
      for (let i = 0; i < lm.R; i++) { const t = i / (lm.R - 1), c = spline(K, t), Tn = norm(sub(spline(K, min(t + .02, 1)).slice(0, 3), spline(K, max(t - .02, 0)).slice(0, 3))), U = norm(mad(nn, Tn, -dot(nn, Tn))), Sd = cross(U, Tn); lm.oval(i, c, Sd, U, max(c[3], .005), max(c[4], .004)); } lm.finish();
      const flut = (i, a) => a * gust * (noise1(p.t * 7.3 + i * 5.1 + s * 31) * .7 + .3 * sin(p.t * 21 + i * 1.7)), lift = i => nn.map(v => v * i);
      const tA = norm(z([-.90, -.40, .10])), tB = norm(z([-1, -.03, .06])), trail = slerp3(tA, tB, k);
      const lay = (n, fn) => { for (let i = 0; i < n; i++) fn(i, i / (n - 1)); };
      /* secondaries hang from the forearm, primaries from the hand */
      lay(12, (i, q) => { const base = add(lerp3(E, W, mix(-.02, .98, q)), lift(-.012 - .0016 * i)), w = flut(i, .10), dir = norm(add(add(trail, mul(d2, mix(-.16, .10, q) * k)), [0, w * (1 - .5 * k) - .22 * (1 - k) * q, w * .35 * side])); plume('vane', base, dir, nn, mix(mix(.250, .215, q), .315, k), mix(.056, .062, k), WHITE, .40, -.05 * (1 - k) + w * .5, i); });
      lay(10, (j, q) => { const base = add(lerp3(W, T, mix(0, 1, q)), lift(-.032 - .0016 * j)), w = flut(j + 20, .08), out = norm(lerp3(trail, norm(add(mul(d3, 1), mul(trail, .22))), pow(q, .9))), gripDir = norm(z([-.88 + .10 * q, -.50 - .20 * q, .12])), dir = norm(add(slerp3(gripDir, out, k), [0, w * (1 - .4 * k), w * .3 * side])); plume('vane', base, dir, nn, mix(mix(.250, .325, q), mix(.36, .47, sin(q * 2.2)), k), mix(.046, .054, k), DARK, 0, -.03 + w * .5 - .10 * k * q, j + 30); });
      /* coverts, laid like roof tiles over the quills */
      lay(12, (i, q) => { const base = add(lerp3(E, W, mix(-.06, 1.0, q)), lift(.004 - .0015 * i)), w = flut(i + 40, .06); plume('covert', base, norm(add(trail, [0, w - .08 * (1 - k), w * .3 * side])), nn, mix(.140, .165, k), .064, PALE, 0, -.04 + w * .4, i + 50); });
      lay(10, (i, q) => { const base = add(lerp3(E, W, mix(0, .94, q)), lift(.017 - .0014 * i)), w = flut(i + 60, .05); plume('covert', base, norm(add(trail, [0, w - .05 * (1 - k), w * .3 * side])), nn, .088, .058, WHITE, 0, -.05 + w * .3, i + 70); });
      lay(8, (i, q) => { const base = add(lerp3(sho, E, mix(.12, 1, q)), lift(.006 - .0014 * i)), w = flut(i + 80, .05); plume('covert', base, norm(add(trail, [.05, w + .04, 0])), nn, mix(.17, .20, q), .076, WHITE, 0, -.06 + w * .3, i + 90); });
      /* finger feathers curl round the grip */
      if (k < .98) lay(3, (i, q) => { const base = add(gx, z([.040 - .024 * i, .008, .016])); plume('covert', base, norm(z([.40 - .26 * i, -.90, .06])), norm(z([.15, .2, 1])), .082 * (1 - k), .036, WHITE, 0, -.25, i + 100); });
    }
    /* tail and the shaggy crest at the nape */
    for (let i = 0; i < 9; i++) { const q = i / 8 * 2 - 1, w = .08 * p.wind * noise1(p.t * 6 + i * 3.3); plume('vane', [-.515, .892 + bob - .004 * abs(q), q * .046 + .01 * sw], norm([-1, -.16 + w - .05 * abs(q) + .10 * p.spread, q * .52]), [0, 1, .0], .215 - .035 * abs(q), .066, WHITE, .70, -.08 + w, i + 110); }
    for (let i = 0; i < 6; i++) { const q = i / 5, t = mix(.765, .835, q), st = spline(S, t), T = norm(sub(spline(S, t + .01), st)), U = norm(cross(T, [0, 0, -1])), w = p.wind * p.air * (.22 * noise1(p.t * 5.2 + i * 1.9)), blow = p.air * p.wind; plume('covert', mad(st.slice(0, 3), U, st[3] * .80), norm(add(add(mul(U, .30 + .28 * blow + .16 * q), mul(T, -1)), [-.30 * blow, w, .16 * ((i * 2) % 3 - 1)])), norm(add(U, [0, 0, .5])), .070 + .038 * sin(q * PI), .026, WHITE, 0, .10 + w, i + 120); }
    F.vane.upload(); F.covert.upload();

    /* ── scarf ── */
    const nb = spline(S, .508), na = spline(S, .52), nt = norm(sub(na, nb)), nS = norm(mad([0, 0, -1], nt, nt[2])), nU = cross(nt, nS), tiltA = .10;
    for (let k = 0; k < wrap.R; k++) { const a = TAU * k / (wrap.R - 1), ca = cos(a), sa = sin(a), h = sa > 0 ? nb[3] : nb[4], c = [0, 1, 2].map(i => nb[i] + nS[i] * ca * (nb[5] + .010) + nU[i] * sa * (h + .010) + nt[i] * (tiltA * -sa * h * 2.0 + .008 * sin(a * 3 + 1))), rad = norm([0, 1, 2].map(i => nS[i] * ca + nU[i] * sa)); wrap.oval(k, c, nt, rad, .026 + .004 * sin(a * 5), .0125); } wrap.finish();
    const knot = [0, 1, 2].map(i => nb[i] + nU[i] * (nb[3] + .016) + nt[i] * (-tiltA * nb[3] * 2) + (i === 2 ? .030 : 0));
    scarf.forEach((sc, j) => { const seg = .0245 + .003 * j, h = min(dt, 1 / 30) / 2;
      for (let it = 0; it < 2 && dt > 0; it++) { sc.p.forEach((q, i) => { if (!i) return; const o = sc.q[i], v = sub(q, o); sc.q[i] = q.slice(); const g = noise1(p.t * 3.1 + i * .33 + j * 9) * 2.2, up = noise1(p.t * 2.3 - i * .41 + j * 5), drag = p.air * p.wind; const ac = [-30 * drag, -9.8 * p.grav + up * 13 * drag + 3.5 * drag, g * 5.5 * drag + 1.5 * j * drag]; const kd = mix(p.grav > .05 ? .985 : .992, .955, min(drag, 1)); for (let a = 0; a < 3; a++) q[a] += v[a] * kd + ac[a] * h * h; if (p.air < .02 && p.grav < .05) { q[1] += .00035 * sin(p.t * .9 + i * .5 + j); q[2] += .00025 * cos(p.t * .7 + i * .4); } });
        sc.p[0] = add(knot, [0, -.006 * j, .014 * j]); for (let c = 0; c < 7; c++) for (let i = 1; i < SC; i++) { const a = sc.p[i - 1], q = sc.p[i], d = sub(q, a), l = len(d) || 1, e = (l - seg) / l; if (i === 1) { for (let x = 0; x < 3; x++) q[x] -= d[x] * e; } else for (let x = 0; x < 3; x++) { a[x] += d[x] * e * .5; q[x] -= d[x] * e * .5; }
          /* keep it off the bird: one capsule for the back, one for the neck */
          for (const [A, B, R] of [[[-.46, .90 + bob, 0], [.02, 1.045 + bob, 0], .190], [[.10, 1.16 + bob, 0], [.15 + p.head[0] * .5, 1.44, 0], .085]]) { const ab = sub(B, A), k = clamp(dot(sub(q, A), ab) / dot(ab, ab)), c0 = mad(A, ab, k), v = sub(q, c0), l0 = len(v); if (l0 < R) { const e0 = (R - l0) / (l0 || 1); for (let x = 0; x < 3; x++) q[x] += v[x] * e0 * .8; } } } }
      let pv = [0, 0, 1]; for (let k = 0; k < SC; k++) { const c = sc.p[k], T = norm(sub(sc.p[min(k + 1, SC - 1)], sc.p[max(k - 1, 0)])); let wd = norm(mad(pv, T, -dot(pv, T))); const tw = norm([.15 * sin(k * .5 + p.t * 3 + j), .75, .62]); wd = norm(lerp3(wd, norm(mad(tw, T, -dot(tw, T))), .35)); pv = wd; const U = cross(T, wd); sc.limb.oval(k, c, wd, U, .020 + .012 * smooth(0, .25, k / SC), .0042); } sc.limb.finish(); });
  }
  /* soft things: pouch slosh, driven by how the head is being shaken */
  function slosh(dt, acc) { const p = P, h = min(dt, 1 / 30) / 3; for (let it = 0; it < 3; it++) for (let i = 0; i < 3; i++) { const m = 1 + p.vol * 1.6, k = 420 / m, c = 7.5 / sqrt(m), x = p.pouchP[i], v = p.pouchV[i]; for (let a = 0; a < 3; a++) { v[a] += (-k * x[a] - c * v[a] - acc[a] * (.75 + .25 * i) + (a === 0 ? -9 * p.air * p.wind : 0) + (a === 2 ? 5 * p.air * p.wind * noise1(p.t * 4 + i * 7) : 0)) * h; x[a] = clamp(x[a] + v[a] * h, -.10, .10); } } }
  /* everything that has inertia, so several performances can take turns with one bird */
  const fresh = () => ({ pouchP: [0, 1, 2].map(() => [0, 0, 0]), pouchV: [0, 1, 2].map(() => [0, 0, 0]), scarf: [0, 1].map(() => { const p = Array.from({ length: SC }, (_, i) => [-.02 * i, 1.35, 0]); return { p, q: p.map(v => v.slice()) }; }) });
  const wear = o => { P.pouchP = o.pouchP; P.pouchV = o.pouchV; scarf.forEach((s, i) => { s.p = o.scarf[i].p; s.q = o.scarf[i].q; }); };
  return { P, build, buildPouch, slosh, fresh, wear, parts: { skin, bill, ramusL, ramusR, pouch, thigh, shank, arm, wrap, scarf, foot, eye, glint, patch, vane, covert }, F };
})();
