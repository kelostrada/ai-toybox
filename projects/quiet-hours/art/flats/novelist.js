// P. Lovelock, page 412. The detective is still in the bath
QH.flat('novelist', {
  glow: [190, 232, 120],
  lamp: [122, 58, 128],
  pose(s, put) {
    // pages that did not work out
    const b = min(3, floor(s.up / 30));
    if (b > 0) put('balls', b - 1);
    if (s.gag >= 0) {
      const g = s.gag * 4.4;
      put('man', g < 0.3 ? 8 : g < 1.45 ? 9 : g < 1.95 ? 10 : g < 2.2 ? 9 : g < 4.05 ? 10 : 8);
      return;
    }
    // The carriage creeps along as the line fills and flies home after the bell
    const cr = s.last('carriage'),
      di = s.last('ding');
    if (cr.age < 0.42) return put('man', 7);
    if (di.age < 0.52) return put('man', 6);
    const key = s.last((e) => e.k === 'key' || e.k === 'space'),
      line = ((s.t / (QH.BAR * 2)) % 1) * (48 / 42);
    if (key.e) put('man', min(2, floor(line * 3)) * 2 + (key.i % 2));
  },
  air(c, s) {
    P.glowAt(c, 124, 64, 36, '238,255,190', 0.3);
    for (let i = 0; i < 3; i++) {
      const k = (s.t * 0.3 + i / 3) % 1;
      P.glowAt(c, 124 + sin(k * 6 + i * 2) * 1.5, 71 - k * 15, 1.7 + k * 3, '255,255,240', 0.36 * (1 - k) * min(1, k * 5));
    }
    const di = s.last('ding');
    if (s.gag < 0 && di.age < 0.4) {
      // the bell
      for (let i = 0; i < 5; i++) {
        const a = -2.5 + i * 0.45,
          r = 4 + di.age * 16;
        P.seg(c, 117 + cos(a) * r, 65 + sin(a) * r, 117 + cos(a) * (r + 2.4), 65 + sin(a) * (r + 2.4), 0.8, `rgba(255,236,170,${0.9 * (1 - di.age / 0.4)})`);
      }
    }
    if (s.gag >= 0) {
      // bath water, and what comes with it
      const g = s.gag * 4.4;
      for (let i = 0; i < 12; i++) {
        const t = g - 0.2 - (i % 6) * 0.42;
        if (t < 0 || t > 1.9) continue;
        const r = 1.3 + h(i, 3, 1) * 2.4,
          x = 96 + h(i, 3, 2) * 24 + sin(t * 3 + i) * 2.4,
          y = 52 - t * (14 + h(i, 3, 3) * 10),
          a = min(1, t * 5) * min(1, (1.9 - t) * 4);
        P.circ(c, x, y, r, `rgba(210,240,255,${0.16 * a})`);
        P.arc(c, x, y, r, 0, TAU, 0.35, `rgba(255,255,255,${0.6 * a})`);
        P.arc(c, x, y, r * 0.68, -2.7, -1.7, 0.55, `rgba(255,255,255,${0.9 * a})`);
      }
      const t = g - 0.25;
      if (t > 0 && t < 0.7)
        for (let i = 0; i < 9; i++) {
          const u = (i + 0.5) / 9 - 0.5;
          P.ell(c, 106 + u * 72 * t, 52 - (40 - abs(u) * 34) * t + 92 * t * t, 1 * (1 - t), 1.4 * (1 - t), 'rgba(214,240,255,.9)');
        }
    }
  },
  dark(c, s) {
    // the lamp is still warm, and somebody is still in the bath
    P.glowAt(c, 124, 62, 9, '150,240,140', 0.13);
    for (let i = 0; i < 2; i++) {
      const k = (s.t * 0.13 + i / 2) % 1;
      P.arc(c, 106 + sin(k * 9 + i) * 2, 62 - k * 30, 1.2 + i * 0.5, 0, TAU, 0.4, `rgba(200,240,220,${0.32 * sin(k * PI)})`);
    }
  },
  gag: { d: 4.4, say: ['Do you mind?', 'He has been in there since chapter two.'], sound: [[0, 'bubble'], [0.25, 'splash'], [0.4, 'gasp'], [1.45, 'squeak'], [2.2, 'squeak'], [4.05, 'bubble']] },
});
