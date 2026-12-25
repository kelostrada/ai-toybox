// Stretch Johansson sleeps around it
QH.flat('bass', {
  glow: [255, 160, 110],
  lamp: [36, 30, 158],
  pose(s, put) {
    if (s.gag >= 0) {
      // a string goes, and so does the hat
      const k = s.gag;
      if (k < 0.95) put('man', k < 0.32 ? 6 : k < 0.56 ? 7 : k < 0.62 || (k > 0.7 && k < 0.76) ? 7 : 8);
      return;
    }
    // where on the neck: low, middle, high
    const at = (e) => (e ? (e.m < 36 ? 0 : e.m < 39 ? 1 : 2) : 1),
      l = s.last('pizz'),
      n = s.next('pizz'),
      i = at(l.e) * 2;
    if (n.eta < 0.36) put('man', at(n.e) * 2 + 1);
    else if (l.age < 0.26) put('man', i);
    else if (l.age < 1) put('man', i + 1);
  },
  air(c, s) {
    const l = s.last('pizz');
    if (s.gag >= 0) {
      const k = s.gag;
      // it goes on humming for a while
      if (k < 0.32) for (let i = 0; i < 3; i++) P.arc(c, 101, 40, 9 + i * 6 + k * 40, -1.1, 1.1, 1, `rgba(255,240,205,${0.5 * (1 - k / 0.32)})`);
      if (k > 0.56 && k < 0.95)
        for (let i = 0; i < 3; i++) {
          const q = (k * 5 + i / 3) % 1,
            x = 84 + q * 22 + sin(q * 7 + i) * 3,
            y = 15 - q * 8 + i * 2,
            a = 0.8 * sin(q * PI);
          P.ell(c, x, y, 1.7, 1.3, `rgba(255,246,214,${a})`, -0.4);
          P.seg(c, x + 1.5, y - 0.4, x + 1.5, y - 6, 0.7, `rgba(255,246,214,${a})`);
        }
      return;
    }
    const ring = l.e ? exp(-l.age / 0.7) : 0;
    if (ring > 0.04) {
      // the string that was plucked, a blur between the nut and the bridge
      const sway = l.age < 0.26 ? [-1, 1, 0.2] : l.age < 1 ? [0.5, -0.5, -0.7] : [0, 0, 0],
        j = l.e.m < 36 ? 0 : l.e.m < 39 ? 1 : 2,
        a = 0.045 + 0.035 * sway[j],
        k = (l.e.m % 4) * 0.92 - 1.4;
      const x0 = 99.6 + 92.7 * a + k * 0.9,
        x1 = 99.7 + 36.5 * a + k * 1.45,
        w = 2.1 * ring * sin(s.t * 47);
      for (const q of [1, 0.4, -0.5, -1]) P.curve(c, [x0, 26.5, (x0 + x1) / 2 + w * q, 56, x1, 83], 0.5, `rgba(255,246,220,${0.42 * ring + 0.08})`);
    }
    if (l.age < 0.7) for (let i = 0; i < 2; i++) P.arc(c, 98, 88, 28 + i * 6 + l.age * 26, -0.62, 0.62, 1.1, `rgba(255,236,205,${0.42 * (1 - l.age / 0.7)})`);
  },
  dark(c, s) {
    // only the brass on the pegs, and a clock
    P.glowAt(c, 12.5, 92, 7, '190,255,190', 0.16 + 0.03 * sin(s.t * 2));
  },
  gag: { d: 4, say: ['Boing.', 'The subtenant. She likes the low notes.'], sound: [[0, 'boing'], [0.12, 'pop'], [1.35, 'gasp'], [2.3, 'tweet'], [3.0, 'tweet']] },
});
