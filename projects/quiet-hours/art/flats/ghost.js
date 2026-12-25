// Vacant since 1974. Plays the one instrument you don't have to touch
QH.flat('ghost', {
  glow: [170, 255, 214],
  lamp: [70, 56, 130],
  pose(s, put) {
    const flip = floor(s.t * 2) % 2;
    if (s.gag >= 0) {
      const g = s.gag * 4.2;
      if (g < 0.35) put('ghost', 0);
      else if (g < 1.5) put('ghost', 10);
      else if (g < 3.35) put('ghost', 11);
      else put('ghost', 12);
      // nobody was more surprised than his admirer
      if (g > 0.35 && g < 1.05) put('mini', 2);
      else if (g > 2) put('mini', flip);
      return;
    }
    const n = s.note(),
      m = n ? n.m : s.mem.m || 78;
    s.mem.m = (s.mem.m || 78) + (m - (s.mem.m || 78)) * 0.2;
    if (n) {
      // the higher the note, the nearer the hand
      const k = min(3, floor(clamp((s.mem.m - 70) / 22, 0, 0.99) * 4));
      put('ghost', 2 + k * 2 + flip);
    } else {
      const b = floor((sin(s.t * 1.4) + 1) * 1.499);
      if (b !== 1) put('ghost', b ? 1 : 0);
    }
    const w = floor(s.t) % 2;
    if (s.has('ghost') && s.up > 1.5) put('mini', w);
  },
  air(c, s) {
    const v = s.gag < 0 ? s.voice() : 0;
    P.glowAt(c, 66, 54 + sin(s.t * 1.4) * 3, 58, '214,255,232', 0.16 + 0.12 * v);
    P.glowAt(c, 104, 18, 30, '255,232,170', 0.22);
    // dust, which has the right of residence
    for (let i = 0; i < 9; i++) {
      const x = 14 + ((h(i, 8, 1) * 140 + s.t * (0.8 + h(i, 8, 2))) % 140),
        y = 20 + h(i, 8, 3) * 76 + sin(s.t * 0.5 + i * 2) * 4;
      P.circ(c, x, y, 0.35 + h(i, 8, 4) * 0.35, `rgba(255,250,220,${0.28 + 0.2 * sin(s.t * 0.9 + i)})`);
    }
    if (v > 0.05)
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 0.9 + i / 3) % 1;
        c.beginPath();
        c.arc(124, 38, 4 + k * 22, 0, TAU);
        c.lineWidth = 0.9;
        c.strokeStyle = `rgba(240,255,246,${0.6 * v * (1 - k)})`;
        c.stroke();
      }
    if (s.gag >= 0) {
      const g = s.gag * 4.2,
        a = g - 0.35;
      // here he is
      if (a > 0 && a < 0.45)
        for (let i = 0; i < 14; i++) {
          const q = (i / 14) * TAU + 0.2,
            r = 34 + a * 34;
          P.seg(c, 66 + cos(q) * r, 50 + sin(q) * r * 0.95, 66 + cos(q) * (r + 7), 50 + sin(q) * (r + 7) * 0.95, 1.3, `rgba(255,252,226,${0.85 * (1 - a / 0.45)})`);
        }
      if (g > 1.6 && g < 3.3) P.glowAt(c, 65, 58, 20, '255,120,140', 0.2 * sin(((g - 1.6) / 1.7) * PI));
    }
  },
  dark(c, s) {
    const a = 0.1 + 0.07 * sin(s.t * 0.7);
    P.glowAt(c, 68 + sin(s.t * 0.3) * 20, 56, 26, '190,255,226', a);
    // the other tenant is reading
    P.glowAt(c, 89, 102, 6, '255,190,90', 0.3);
  },
  gag: { d: 4.2, say: ['Boo.', 'Sorry. It has been a while.'], sound: [[0.35, 'boo'], [0.4, 'squeak'], [1.55, 'gasp'], [2, 'giggle'], [3.4, 'pop']] },
});
