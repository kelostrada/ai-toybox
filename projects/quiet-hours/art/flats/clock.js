// O. Halvorsen, who has not slept since they repaired the clock
QH.flat('clock', {
  glow: [255, 186, 88],
  lamp: [92, 26, 150],
  pose(s, put) {
    // all the way right on the tick, all the way left on the tock
    const w = cos(PI * s.t),
      i = min(6, floor((w + 1) * 3.5));
    if (i !== 3) put('pendulum', i < 3 ? i : i - 1);
    if (s.gag >= 0) {
      // out it comes, says it twice, and is asleep again before he is
      const g = s.gag * 3.6;
      if (g < 1.5) put('cuckoo', g % 0.75 < 0.42 ? 0 : 1);
      else if (g < 3.35) put('cuckoo', 2);
      put('man', g < 0.08 ? 3 : g < 1.15 ? 5 : g < 2.7 ? 6 : 3);
      return;
    }
    // Every fourth bar he nearly makes it. Then it says tick
    if (s.bar % 4 === 2 && s.beat > 1.6) return put('man', 4);
    const j = min(4, floor((cos(PI * (s.t - 0.07)) + 1) * 2.5));
    if (j !== 2) put('man', j < 2 ? j : j - 1);
  },
  air(c, s) {
    // the right time
    const d = new Date(),
      m = d.getMinutes() + d.getSeconds() / 60,
      u = (d.getHours() % 12) + m / 60,
      k = s.t % 1,
      q = floor(s.t) + (k < 0.22 ? 0.35 * exp(-k * 16) * cos(k * 50) : 0),
      X = 130,
      Y = 36.8;
    const hand = (a, l, w, col, b) => {
      a = a * TAU - PI / 2;
      P.seg(c, X - cos(a) * b, Y - sin(a) * b, X + cos(a) * l, Y + sin(a) * l, w, col);
    };
    c.save();
    c.translate(0.5, 0.7);
    hand(u / 12, 5.2, 1.7, 'rgba(90,50,30,.28)', 1.2);
    hand(m / 60, 8.3, 1.2, 'rgba(90,50,30,.28)', 1.4);
    c.restore();
    hand(u / 12, 5.2, 1.6, 'rgba(48,26,34,.92)', 1.2);
    hand(m / 60, 8.3, 1.1, 'rgba(48,26,34,.92)', 1.4);
    hand((q % 60) / 60, 8.8, 0.45, 'rgba(200,64,47,.95)', 2.2);
    P.circ(c, X, Y, 1.25, 'rgba(48,26,34,1)');
    P.circ(c, X - 0.3, Y - 0.3, 0.4, 'rgba(255,220,160,.8)');
    P.glowAt(c, 97, 13, 40, '255,226,150', 0.2);
    // the sheep went out like a light. So did the cuckoo
    const z = (x, y, n, a) => {
      for (let i = 0; i < 3; i++) {
        const p = (s.t * 0.28 + i / 3) % 1,
          r = (1.3 + p * 2.2) * n,
          px = x + p * 9 * n + sin(p * 7 + i) * 1.2,
          py = y - p * 17 * n;
        P.path(c, [px, py, px + r, py - r * 0.12, px, py + r, px + r, py + r * 0.88], 0.6 * n, `rgba(255,248,230,${a * min(1, p * 5) * (1 - p)})`);
      }
    };
    z(27, 99, 1, 0.8);
    if (s.gag > 0.45 && s.gag < 0.93) z(103, 35, 1, 0.9);
  },
  dark(c, s) {
    // a little brass, not moving
    P.glowAt(c, 128, 81, 9, '255,206,120', 0.12 + 0.02 * sin(s.t));
  },
  gag: { d: 3.6, say: ['Cuckoo.', 'It can’t sleep in there either.'], sound: [[0, 'boing'], [0.05, 'tweet'], [0.2, 'gasp'], [0.75, 'tweet'], [1.7, 'yawn'], [3.35, 'clink']] },
});
