// Nonna Pia has not been told when to stop
QH.flat('knitter', {
  glow: [255, 170, 150],
  lamp: [142, 38, 142],
  pose(s, put) {
    // forward, back; and a stitch on every needle
    const r = sin(PI * s.t),
      up = s.last('needle').i % 2;
    const knit = () => {
      const k = r > 0.45 ? 3 + up : r < -0.45 ? 1 + up : up ? 0 : -1;
      if (k >= 0) put('nonna', k);
    };
    if (s.gag < 0) return knit();
    const g = s.gag * 5;
    if (g < 0.9) knit();
    else put('nonna', g < 2.75 ? 5 : 6);
    put('pile', g < 1.45 ? floor(s.t * 7) % 2 : g < 2.6 ? 2 : g < 3.4 ? 3 : g < 3.75 ? 2 : 3);
  },
  air(c, s) {
    P.glowAt(c, 150, 38, 46, '255,232,184', 0.3 + 0.015 * sin(s.t * 2));
    if (s.gag > 0.52)
      for (let i = 0; i < 5; i++) {
        const k = (s.gag - 0.52) / 0.42 - i * 0.13;
        if (k <= 0 || k >= 1) continue;
        const x = 56 + i * 3.4 + 3 * sin(k * 5 + i * 2),
          y = 72 - 34 * k,
          r = 1.9 + 0.6 * (i % 3),
          a = min(1, k * 6) * min(1, (1 - k) * 2.2);
        P.circ(c, x - r * 0.55, y, r * 0.72, `rgba(214,38,70,${a})`);
        P.circ(c, x + r * 0.55, y, r * 0.72, `rgba(214,38,70,${a})`);
        P.poly(c, [x - r * 1.2, y + r * 0.25, x + r * 1.2, y + r * 0.25, x, y + r * 1.75], `rgba(214,38,70,${a})`);
      }
  },
  dark(c, s) {
    P.glowAt(c, 150, 42, 16, '255,186,110', 0.12 + 0.02 * sin(s.t * 0.9));
  },
  gag: { d: 5, say: ['Ah. A knot.', 'It fits, so it stays.'], sound: [[0.1, 'squeak'], [0.8, 'gasp'], [1.45, 'pop'], [2.6, 'meow'], [3.5, 'purr']] },
});
