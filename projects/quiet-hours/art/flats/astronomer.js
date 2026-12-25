// Ida Quist has found one more star than last night. Is counting again
const CHART = [[90, 110], [170, 170], [260, 130], [350, 210], [330, 330], [450, 380], [560, 330], [610, 200], [520, 120], [430, 160]].map(([x, y]) => [101.4 + (x / 720) * 45.1, 14.7 + (y / 520) * 32.6]);
QH.flat('astronomer', {
  glow: [255, 74, 58],
  lamp: [142, 66, 138],
  pose(s, put) {
    if (s.gag >= 0) {
      const g = s.gag * 4;
      put('ida', g < 0.5 ? 0 : g < 1.35 ? 5 : g < 2.3 ? 6 : 7);
      return;
    }
    // one finger for every star, and a fist just before it
    const l = s.last('star'),
      n = s.next('star');
    if (n.eta < 0.13) return put('ida', 0);
    if (l.age < 1.15) put('ida', 1 + ((l.i % 64) % 4));
    else if (l.age < 1.3) put('ida', 0);
  },
  air(c, s) {
    const star = (x, y, r, a, col) => {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const q = (i * PI) / 5 + a,
          k = i % 2 ? r * 0.48 : r;
        p.push(x + sin(q) * k, y - cos(q) * k);
      }
      P.poly(c, p, col);
    };
    const l = s.last('star');
    if (l.e && s.gag < 0.12) {
      const a = exp(-l.age / 0.7),
        [x, y] = CHART[l.e.m % CHART.length];
      P.glowAt(c, x, y, 13, '255,232,200', a);
      star(x, y, 1.6 + 2.2 * a, 0, `rgba(255,246,220,${min(1, a * 1.6)})`);
      P.glowAt(c, 45, 17, 20, '190,210,255', a * 0.7);
    }
    P.glowAt(c, 146, 66, 34, '255,80,56', 0.34 + 0.03 * sin(s.t * 2));
    // the tea
    for (let i = 0; i < 3; i++) {
      const k = (s.t * 0.28 + i / 3) % 1;
      P.glowAt(c, 135 + sin(k * 6 + i * 2) * 1.6, 72 - k * 15, 1.8 + k * 3.2, '255,236,224', 0.34 * (1 - k) * min(1, k * 5));
    }
    if (s.gag >= 0) {
      const g = s.gag * 4,
        [x, y] = CHART[6];
      if (g < 3.7) P.circ(c, x, y, 2.5, 'rgba(28,30,78,.92)');
      if (g < 0.5) {
        // off the hook, and down
        const k = g / 0.5,
          yy = y + (74 - y) * k * k;
        P.glowAt(c, x, yy, 13, '255,226,130', 0.9);
        for (let i = 1; i < 6; i++) P.glowAt(c, x + sin(i * 5) * 0.8, yy - i * 4.2 * k, 3.2 - i * 0.4, '255,236,170', 0.6 * (1 - i / 6));
        star(x - 0.4, yy, 3.6, g * 9, 'rgba(255,226,120,1)');
        star(x - 0.4, yy, 1.9, g * 9, 'rgba(255,250,220,1)');
      }
      const drops = (t0, n, v, x0, y0) => {
        const t = g - t0;
        if (t < 0 || t > 0.75) return;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n - 0.5,
            px = x0 + u * v * 1.7 * t,
            py = y0 - (v - abs(u) * v * 0.8) * t + 95 * t * t;
          P.ell(c, px, py, 1.15 * (1 - t * 0.8), 1.5 * (1 - t * 0.8), 'rgba(176,96,48,.9)');
          P.circ(c, px - 0.35, py - 0.45, 0.4 * (1 - t * 0.8), 'rgba(255,226,190,.9)');
        }
      };
      drops(0.5, 9, 48, 135.5, 73);
      drops(2.3, 5, 26, 134, 62);
      // under the milk something is still shining
      if (g > 0.5 && g < 2.3) P.glowAt(c, 135.5, 73, 9 + sin(g * 9) * 1.5, '255,214,110', 0.75);
      if (g >= 2.3) {
        P.glowAt(c, 131.6, 44, 21 + 2 * sin(g * 8), '255,228,140', 0.55);
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + g * 0.9,
            r = 9 + 2.4 * sin(g * 7 + i * 2);
          P.glowAt(c, 131.6 + cos(a) * r, 44 + sin(a) * r, 1.7, '255,250,220', 0.9 * (0.5 + 0.5 * sin(g * 11 + i * 3)));
        }
      }
    }
  },
  dark(c, s) {
    P.glowAt(c, 146, 66, 10, '255,60,50', 0.22 + 0.05 * sin(s.t * 2));
  },
  gag: { d: 4, say: ['Plop.', 'One more, with milk.'], sound: [[0, 'slide', 1], [0.5, 'splash'], [0.65, 'gasp'], [2.3, 'tada'], [2.7, 'giggle']] },
});
