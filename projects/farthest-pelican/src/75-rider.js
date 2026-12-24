/* ───────────────────────── rider: bicycle + pelican, posed and ready to draw ───────────────────────── */
const Rider = (() => {
  const b = BIKE, { P, parts: q, F } = Pelican, R = { x: 0, y: 0, lean: 0, pitch: 0, wheel: 0, steer: 0, kick: 0, spin: 0, M: mI(), steerM: mI(), list: [] };
  /* pose the bird and wrap the chain (bicycle space) */
  R.build = (dt = 0) => {
    R.steerM = mChain(mT(b.headLo), mAxis(b.hd, R.steer), mT(mul(b.headLo, -1))); P.steer = R.steer; Pelican.build(dt);
    CHAIN.a.clear(); CHAIN.b.clear(); const off = P.crank * b.r1; for (let i = 0; i < CHAIN.links; i++) { const [x, y, a] = CHAIN.at(i * CHAIN.step + off), m = mMul(mT(x, y, b.chainZ), mRZ(a)); (i & 1 ? CHAIN.b : CHAIN.a).add(m); } CHAIN.a.upload(); CHAIN.b.upload();
  };
  /* stand it in the world: tyres on the ground, leaning about the contact line, pitching about the rear hub */
  R.place = () => {
    const M = R.M = mChain(mT(R.x, R.y, 0), mRX(R.lean), mT(-.46, b.R, 0), mRZ(R.pitch), mT(.46, -b.R, 0)), SM = mMul(M, R.steerM), w = mRZ(-R.wheel), HM = mMul(M, P.headM), m = bikeMeshes, L = R.list = [];
    const put = (g, m, o) => L.push({ g, m, ...o });
    const RW = mMul(M, mT(b.rear)), FW = mMul(SM, mT(b.front));
    put(m.frame, M); put(m.saddle, M); put(m.steer, SM); put(m.wheel, mMul(RW, w)); put(m.wheel, mMul(FW, w));
    /* spokes: crisp when slow, a fan of finer lines when fast */
    const fast = smooth(3, 11, abs(R.spin)), step = clamp(R.spin / 60, -.21, .21), K = 4;
    for (const H of [RW, FW]) { put(m.spokes, mMul(H, w), { noInk: 1, fade: 1 - .55 * fast }); if (fast > .02) for (let k = 1; k <= K; k++) put(m.spokes, mMul(H, mRZ(-R.wheel + step * k / (K + 1))), { noInk: 1, noShadow: 1, fade: .40 * fast * (1 - k / (K + 2)) }); }
    put(m.cog, mChain(M, mT(b.rear[0], b.rear[1], b.chainZ), mRZ(-P.crank * b.T1 / b.T2))); put(m.crank, mChain(M, mT(b.bb), mRZ(-P.crank))); put(m.linkA, M, { i: CHAIN.a }); put(m.linkB, M, { i: CHAIN.b });
    put(m.stand, mChain(M, mT(-.115, .268, -.048), mRX(.20 * R.kick), mRZ(mix(-1.62, -.14, R.kick)))); 
    for (const s of [0, 1]) { const a = P.crank + (s ? PI : 0); put(m.pedal, mChain(M, mT(b.bb[0] + b.crank * cos(a), b.bb[1] - b.crank * sin(a), (s ? -1 : 1) * b.pedalZ), mRZ(-.10 - .26 * cos(a + 1.0)))); }
    for (const g of [q.skin, ...q.thigh, ...q.shank, ...q.arm, q.wrap, q.scarf[0].limb, q.scarf[1].limb, q.bill, q.ramusL, q.ramusR]) put(g, M);
    put(q.pouch, M, { pouch: 1 }); put(q.vane, M, { i: F.vane }); put(q.covert, M, { i: F.covert }); for (const s of [0, 1]) put(q.foot, mMul(M, P.feet[s]));
    for (const s of [1, -1]) { const e = mChain(HM, mT(-.044, .010, .0490 * s), mRY(-.10 * s)); put(q.eye, mChain(e, mS(.0135, .0135 * mix(1, .12, P.blink), .0070))); if (P.blink < .5) put(q.glint, mChain(e, mT(.0042 + P.look[0] * .002, .0050, .0052 * s), mS(.0043, .0043, .0026)), { noShadow: 1 }); }
    return L;
  };
  R.pose = (dt = 0) => { R.build(dt); return R.place(); };
  return R;
})();
