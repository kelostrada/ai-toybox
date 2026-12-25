// The Okonkwos, married in 1961. The record skips, and they have learned where
(() => {
  const heart = (c, x, y, r, col) => {
      c.beginPath();
      c.moveTo(x, y + r);
      c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.4, x, y - r * 0.45);
      c.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.7, y - r * 0.1, x, y + r);
      c.fillStyle = col;
      c.fill();
    },
    quaver = (c, x, y, a) => {
      const col = `rgba(255,244,210,${a})`;
      P.ell(c, x, y, 2.1, 1.6, col, -0.4);
      P.seg(c, x + 1.9, y - 0.6, x + 1.9, y - 8, 0.8, col);
      P.seg(c, x + 1.9, y - 8, x + 4.6, y - 6, 1, col);
    };

  QH.flat('gramophone', {
    glow: [255, 112, 72],
    lamp: [150, 44, 158],
    pose(s, put) {
      const sk = s.last('skip'),
        half = floor(s.t * 2 + 1e-6);
      // the horn breathes in time, and a mouse goes round on the record
      if (s.gag >= 0 ? s.gag < 0.07 : sk.age < 0.24) put('horn', 3);
      else {
        const j = (half + 1) % 4;
        if (j) put('horn', j - 1);
      }
      if (s.gag >= 0) {
        // at last: the scratch
        const k = s.gag * 5;
        if (k < 0.35) put('pair', 8);
        else if (k < 1.35) put('pair', 9);
        else if (k < 2.3) put('pair', 10);
        else if (k < 4.1) put('pair', 11);
        else if (k < 4.75) put('pair', 10);
        return;
      }
      // once round in a bar: down on the beat, up on the toes after it.
      // On the last bar of eight the needle jumps back, and so do they.
      if (sk.age < 1) put('pair', sk.age < 0.24 ? 8 : sk.age < 0.5 ? 0 : 1);
      else put('pair', half % 8);
    },
    air(c, s) {
      P.glowAt(c, 152, 44, 44, '255,226,150', 0.26 + 0.05 * exp(-(s.t % 1) / 0.25));
      if (s.gag >= 0) {
        const k = s.gag * 5 - 2.4;
        if (k > 0)
          for (let i = 0; i < 7; i++) {
            const q = k * 0.62 - i * 0.13;
            if (q <= 0 || q >= 1) continue;
            const x = 108 + (i % 2 ? 1 : -1) * (3 + i * 1.9) * (0.4 + q) + sin(q * 8 + i) * 2,
              y = 50 - q * 36,
              r = (2.1 + (i % 3) * 0.7) * min(1, q * 6),
              a = min(1, (1 - q) * 2.6);
            heart(c, x, y, r * 1.28, `rgba(255,240,214,${a})`);
            heart(c, x, y, r, `rgba(226,48,52,${a})`);
          }
        return;
      }
      if (s.note())
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.36 + i / 3) % 1;
          quaver(c, 46 + k * 34 + sin(k * 7 + i) * 4, 26 - k * 12 + sin(s.t * 2 + i) * 2, 0.85 * sin(k * PI));
        }
    },
    dark() {},
    gag: { d: 5, say: ['The scratch.', 'They could buy a new record. They never will.'], sound: [[0, 'zip'], [0.4, 'slide', 1], [1.35, 'gasp'], [2.35, 'kiss'], [3.3, 'giggle']] },
  });
})();
