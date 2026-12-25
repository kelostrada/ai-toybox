// Sam, Noor and June. June is asleep. Nobody dares stop
QH.flat('cradle', {
  glow: [190, 170, 255],
  lamp: [84, 78, 128],
  pose(s, put) {
    if (s.gag >= 0) {
      put('family', s.gag < 0.40 ? 6 : s.gag < 0.76 ? 7 : 8);
      return;
    }
    // there and back in two beats, and the handle goes round once
    put('family', floor(((s.t / 2) % 1) * 6) % 6);
    // the mobile drifts from beat to beat
    const m = [-1, 2, 3, 2, -1, 1, 0, 1][floor(s.t) % 8];
    if (m >= 0) put('mobile', m);
  },
  air(c, s) {
    // the night light throws specks of itself round the room
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + s.t * 0.06,
        d = 20 + ((i * 37) % 74),
        x = 84 + cos(a) * d * 1.15,
        y = 52 + sin(a) * d * 0.7;
      if (y > 102 || y < 6) continue;
      const k = 0.20 + 0.12 * sin(s.t + i);
      P.ell(c, x, y, 1.5 + (i % 3) * 0.6, 1.2 + (i % 3) * 0.5, `rgba(255,246,214,${k})`, a);
      P.glowAt(c, x, y, 4 + (i % 3), '255,240,200', k);
    }
    // what comes out of the box
    for (const q of s.list) {
      const k = s.t - q.at - 0;
      if (q.e.k !== 'musicbox' || q.e.notes || k < 0 || k > 1.3) continue;
      const u = h(q.i, 2, 7),
        x = 41 + (u - 0.35) * 20 * k + sin(k * 6 + u * 6) * 1.5,
        y = 82 - k * 28,
        a = min(1, k * 8) * (1 - k / 1.3);
      P.glowAt(c, x, y, 5, '255,232,160', 0.6 * a);
      P.ell(c, x, y, 1.25, 0.95, `rgba(255,250,226,${0.95 * a})`, -0.4);
      P.seg(c, x + 1.0, y - 0.2, x + 1.0, y - 4.2, 0.45, `rgba(255,250,226,${0.95 * a})`);
      P.seg(c, x + 1.0, y - 4.2, x + 2.6, y - 3.2, 0.6, `rgba(255,250,226,${0.95 * a})`);
    }
    // Noor
    if (!(s.gag >= 0 && s.gag < 0.76))
      for (let i = 0; i < 2; i++) {
        const k = (s.t * 0.25 + i / 2) % 1,
          x = 110 - k * 9 + sin(k * 7) * 1.5,
          y = 40 - k * 20,
          z = 1.8 + k * 2.4;
        P.path(c, [x, y, x + z, y, x, y + z * 1.15, x + z, y + z * 1.15], 0.8, `rgba(255,250,240,${0.75 * sin(k * PI)})`);
      }
    P.glowAt(c, 153, 80, 34, '255,196,150', 0.30 + 0.02 * sin(s.t * 2));
    P.glowAt(c, 84, 84, 50, '255,232,200', 0.14);
  },
  dark(c, s) {
    P.glowAt(c, 153, 79, 24, '255,120,96', 0.42 + 0.03 * sin(s.t * 1.4));
    P.glowAt(c, 153, 88, 9, '255,220,160', 0.4);
    P.glowAt(c, 24.5, 24, 9, '255,243,207', 0.3);
  },
  gag: { d: 4.8, say: ['Nobody move.', 'She thinks it’s a game. It is not a game.'], sound: [[0.05, 'boing'], [0.25, 'gasp'], [1.95, 'giggle'], [2.8, 'giggle'], [3.75, 'yawn']] },
});
