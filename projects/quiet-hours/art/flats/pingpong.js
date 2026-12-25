// The Sørensen twins. First to eleven, two clear points
QH.flat('pingpong', {
  glow: [120, 236, 214],
  lamp: [84, 16, 146],
  pose(s, put) {
    const M = s.mem;
    if (s.gag >= 0) {
      const g = s.gag * 4.6;
      put('left', g < 0.35 ? 1 : g < 0.75 ? 2 : 3);
      put('right', g < 0.52 ? 0 : g < 1.7 ? 5 : g < 2.3 ? 6 : g < 3 ? 5 : g < 3.4 ? 6 : g < 3.9 ? 5 : 4);
      if (g > 0.4) put('cat', 1);
      // straight in, and out again when he has thought about it
      M.ball = g < 0.35 ? [lerp(58, 53.5, g / 0.35), lerp(56, 77, g / 0.35), 0] : g < 0.52 ? [lerp(54, 139.8, (g - 0.35) / 0.17), lerp(77, 68.6, (g - 0.35) / 0.17), 0] : g > 3.9 ? [139.8 - 62 * (g - 3.9), 68.6 - 34 * (g - 3.9) + 130 * (g - 3.9) * (g - 3.9), 0] : null;
      return;
    }
    // Where the ball is follows from the hits on either side of it.
    const bk = (e) => e.k === 'bat' || e.k === 'table' || e.k === 'floor',
      a = s.last(bk),
      b = s.next(bk);
    const spot = (q) => {
      if (!q) return null;
      if (q.k === 'bat') return [q.side ? 114.5 : 53.5, 77];
      if (q.k === 'table') return [q.side ? 108 : 60, 84];
      return q.side ? [lerp(144, 164, clamp((q.g - 18) / 5, 0, 1)), 114.5] : [lerp(24, 4, clamp((q.g - 12) / 10, 0, 1)), 114.5];
    };
    const A = spot(a.e),
      B = spot(b.e);
    M.ball = null;
    if (A && B) {
      const T = a.age + b.eta,
        p = clamp(a.age / T, 0, 1),
        low = a.e.k === 'floor' || b.e.k === 'floor',
        k = low ? 30 * T * T * 4 : a.e.k === 'bat' ? 26 : 11;
      M.ball = [lerp(A[0], B[0], p), lerp(A[1], B[1], p) - k * 4 * p * (1 - p) * (a.e.k === 'floor' ? min(1, T * 2.2) : 1), low ? 0 : 1];
    }
    if (M.ball) put('cat', M.ball[0] < 84 ? 0 : 1);
    const miss = a.e && a.e.k === 'floor';
    for (const k of [0, 1]) {
      const f = (e) => e.k === 'bat' && e.side === k,
        nx = s.next(f),
        la = s.last(f),
        me = k ? 'right' : 'left';
      if (miss) put(me, a.e.side === k ? 4 : 3);
      else if (la.age < 0.24) put(me, 2);
      else if (nx.eta < 0.42) put(me, 1);
      else if (sin(TAU * s.t + k * PI) > 0) put(me, 0);
    }
  },
  air(c, s) {
    P.glowAt(c, 40, 13, 34, '255,240,200', 0.2);
    P.glowAt(c, 128, 13, 34, '255,240,200', 0.2);
    const b = s.mem.ball;
    if (b) {
      if (b[2]) {
        // its shadow on the table
        c.save();
        c.translate(b[0], 86.2);
        c.scale(1, 0.32);
        P.glowAt(c, 0, 0, 4.6, '8,40,30', 0.55 * clamp(1 - (84 - b[1]) / 40, 0.25, 1));
        c.restore();
      }
      const r = 2.7,
        g = c.createRadialGradient(b[0] - 0.9, b[1] - 1, 0.2, b[0], b[1], r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.6, '#fdf6e6');
      g.addColorStop(1, '#d9c9b4');
      c.fillStyle = g;
      c.beginPath();
      c.arc(b[0], b[1], r, 0, TAU);
      c.fill();
    }
    // The score, which nobody remembers starting.
    const games = floor(s.bar / 8) - floor(s.since / QH.BAR / 8),
      odd = floor(s.bar / 8) % 2,
      L1 = 4085 + ((games + 1 - odd) >> 1),
      R1 = 4085 + ((games + odd) >> 1);
    c.font = '700 14px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,196,96,.35)';
    c.fillText(String(L1), 70.6, 24.9, 23);
    c.fillText(String(R1), 97.8, 24.9, 23);
    c.fillStyle = '#ffdc92';
    c.fillText(String(L1), 70.4, 24.5, 23);
    c.fillText(String(R1), 97.6, 24.5, 23);
  },
  dark(c, s) {
    // the scoreboard is never switched off
    P.glowAt(c, 75, 11.5, 6, '255,212,90', 0.26);
    P.glowAt(c, 93, 11.5, 6, '255,120,84', 0.26);
  },
  gag: { d: 4.6, say: ['In!', 'The umpire saw it quite clearly.'], sound: [[0.35, 'clink'], [0.52, 'pop'], [0.9, 'giggle'], [2.3, 'gasp'], [3.9, 'pop']] },
});
