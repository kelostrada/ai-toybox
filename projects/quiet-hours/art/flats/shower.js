// Big Anselm. Hot water since two o'clock
QH.flat('shower', {
  glow: [206, 255, 232],
  lamp: [78, 18, 148],
  pose(s, put) {
    if (s.gag >= 0) {
      // sculpture first, then the unveiling. The duck gets one too
      put('man', s.gag < 0.46 ? 6 + (floor(s.t * 7) % 2) : 8);
      if (s.gag > 0.60) put('duck', 2);
      return;
    }
    const n = s.note(),
      v = s.voice(),
      right = sin((s.t * PI) / 2) > 0 ? 1 : 0;
    // long notes open up: small mouth first, then the arm goes out
    const big = n && n.d > 0.45 && n.age > 0.10 && v > 0.45;
    put('man', v < 0.10 ? right : (big ? 4 : 2) + right);
    if (v > 0.1) {
      // (in the small pose to the left his elbow is over the duck's head: it listens)
      if (floor(s.t * 7) % 2 && (big || right)) put('duck', 0);
    } else if (floor(s.beat) % 2) put('duck', 1);
  },
  air(c, s) {
    // water, from the rose to the foam
    for (let i = 0; i < 5; i++) P.glowAt(c, 116.3, 31 + i * 10, 7 + i * 1.6, '235,255,250', 0.16);
    for (let i = 0; i < 39; i++) {
      const q = (s.t * 2.2 + i * 0.37) % 1,
        k = (i % 13) - 6,
        x = 116 + k * 1.15,
        x2 = 116.5 + k * 2.1,
        y = 25.5 + q * 48;
      P.seg(c, lerp(x, x2, q), y, lerp(x, x2, q + 0.14), y + 6.5, 0.4, `rgba(244,255,255,${(0.3 + 0.2 * (i % 2)) * min(1, (1 - q) * 5)})`);
    }
    for (let i = 0; i < 5; i++) {
      const k = (s.t * 2.1 + i / 5) % 1;
      P.glowAt(c, 107 + i * 4.6, 77 - k * 3, 2 + k * 3, '255,255,255', 0.4 * (1 - k));
    }
    // steam
    for (let i = 0; i < 8; i++) {
      const k = (s.t * 0.09 + i / 8) % 1;
      P.glowAt(c, 36 + i * 15 + sin(s.t * 0.5 + i) * 7, 82 - k * 78, 15 + k * 14, '255,255,255', 0.34 * sin(k * PI));
    }
    // a soap bubble for every note he is proud of
    for (const q of s.list) {
      if (!q.e.notes) continue;
      for (let k = 0; k < q.e.notes.length; k++) {
        const age = s.t - q.t0 - q.e.notes[k].g * QH.SIX;
        if (age < 0 || age > 2.4 || q.e.notes[k].d * QH.SIX < 0.4) continue;
        const u = h(q.i, k, 5),
          x = 66 + u * 74 + sin(age * 2.4 + k) * 3,
          y = 76 - age * 26,
          r = (1.6 + u * 1.7) * min(1, age * 5),
          a = min(1, (2.4 - age) * 5);
        P.glowAt(c, x, y, r * 1.5, '255,240,250', 0.4 * a);
        P.arc(c, x, y, r, 0, TAU, 0.4, `rgba(255,255,255,${0.75 * a})`);
        P.arc(c, x, y, r * 0.68, 0.3, 1.3, 0.5, `rgba(255,170,212,${0.8 * a})`);
        P.circ(c, x - r * 0.36, y - r * 0.4, r * 0.22, `rgba(255,255,255,${0.95 * a})`);
      }
    }
    P.glowAt(c, 61, 15, 44, '255,240,205', 0.32);
    if (s.gag > 0.46) {
      // ta-daa
      for (let i = 0; i < 7; i++) {
        const k = (s.gag * 3.4 + i * 0.29) % 1,
          a = -PI / 2 + (i - 3) * 0.36,
          x = 95 + cos(a) * 34,
          y = 44 + sin(a) * 36,
          r = 2.6 * sin(k * PI);
        P.glowAt(c, x, y, r * 2.4, '255,255,235', 0.8 * sin(k * PI));
        P.seg(c, x - r, y, x + r, y, 0.4, 'rgba(255,255,255,.8)');
        P.seg(c, x, y - r, x, y + r, 0.4, 'rgba(255,255,255,.8)');
      }
    }
  },
  dark(c, s) {
    // the pipes are still warm, and the duck keeps watch
    P.glowAt(c, 134, 70, 20, '255,150,80', 0.3);
    P.glowAt(c, 57, 79, 13, '255,214,80', 0.36 + 0.05 * sin(s.t * 1.3));
  },
  gag: { d: 3.8, say: ['Voilà.', 'He had it in 1983 as well. It was hair, then.'], sound: [[0.05, 'squeak'], [0.55, 'squeak'], [1.1, 'squeak'], [1.75, 'tada'], [2.4, 'squeak'], [2.8, 'giggle']] },
});
