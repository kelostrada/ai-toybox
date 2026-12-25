// Miss Achterberg talks to them. Lately it is more of a conversation
(() => {
  // one path, so that a half transparent cloud has no seams
  const puffs = (c, x, y, k, col) => {
    c.beginPath();
    for (const [a, b, r] of [[-8, 1, 4.6], [-3, -3, 6], [4, -2, 5.4], [9, 1.4, 4], [1, 2, 5], [-4, 2.4, 4.2], [6, 2.6, 4]]) {
      c.moveTo(x + (a + r) * k, y + b * k);
      c.arc(x + a * k, y + b * k, r * k, 0, TAU);
    }
    c.fillStyle = col;
    c.fill();
  };

  QH.flat('plants', {
    glow: [150, 255, 140],
    lamp: [96, 30, 150],
    pose(s, put) {
      // the shelf likes this one
      if (s.t % 1 < 0.5) put('shelf', floor(s.t) % 2);
      if (s.gag >= 0) {
        const k = s.gag * 5.6;
        if (k < 0.35) put('her', 0), put('trap', 0);
        else if (k < 5.35) put('her', k < 1.05 ? 6 : k < 2 ? 7 : k < 2.9 ? 8 : k < 3.6 ? 9 : 10);
        return;
      }
      const n = s.next('spray'),
        l = s.last('spray');
      if (n.eta < 0.34) put('her', 0), put('trap', 0);
      else if (l.age < 0.2) put('her', 1), put('trap', 0);
      else if (l.age < 0.67) put('trap', 1);
      else if (l.age < 1.17) put('her', 4), put('trap', l.i % 2 ? 3 : 2);
      else put('her', [2, 5, 3][l.i % 3]);
    },
    air(c, s) {
      P.glowAt(c, 136, 58, 40, '255,120,210', 0.14);
      P.glowAt(c, 80, 14, 40, '255,240,190', 0.22);
      if (s.gag >= 0) {
        const k = s.gag * 5.6 - 2.95;
        if (k <= 0) return;
        // its own weather
        const q = 1 - exp(-k * 2.2),
          a = min(1, k * 5) * min(1, (2.65 - k) * 2.5),
          x = lerp(97, 107, q) + sin(k * 3) * 1.2,
          y = lerp(58, 34, q),
          z = lerp(0.35, 1.05, min(1, k * 1.7));
        if (a <= 0) return;
        if (k > 1)
          for (let i = 0; i < 9; i++) {
            const f = (k * 1.9 + QH.hash(i, 3)) % 1,
              dx = x - 8 + i * 2.1;
            P.seg(c, dx, y + 5 + f * 13, dx - 0.4, y + 7.4 + f * 13, 0.8, `rgba(214,242,255,${0.9 * a * min(1, (k - 1) * 3) * (1 - f * f)})`);
          }
        puffs(c, x, y + 1.3 * z, z, `rgba(176,204,226,${a})`);
        puffs(c, x, y, z, `rgba(252,254,255,${a})`);
        return;
      }
      const l = s.last('spray');
      if (l.age < 0.75)
        for (let i = 0; i < 26; i++) {
          const a = QH.hash(l.i, i, 1) - 0.5,
            d = 0.25 + 0.75 * QH.hash(l.i, i, 2),
            q = 1 - exp(-l.age * 7);
          P.circ(c, 91 + d * 25 * q, 52.5 + (a * 24 + 6) * q * d + l.age * l.age * 22, 0.55 + 0.45 * QH.hash(l.i, i, 3), `rgba(236,255,255,${0.95 * (1 - l.age / 0.75)})`);
        }
    },
    dark(c, s) {
      P.glowAt(c, 136, 58, 36, '255,90,200', 0.2 + 0.03 * sin(s.t));
    },
    gag: { d: 5.6, say: ['Burp.', 'She has never been so proud.'], sound: [[0.35, 'pop'], [0.5, 'gasp'], [2.05, 'bubble'], [2.95, 'burp'], [3.9, 'giggle']] },
  });
})();
