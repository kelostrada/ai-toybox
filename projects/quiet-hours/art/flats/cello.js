// Wren Castellanos tunes to the fridge. The fridge is tuned by somebody
QH.flat('cello', {
  glow: [255, 120, 128],
  lamp: [66, 18, 150],
  pose(s, put) {
    if (s.gag >= 0) {
      const g = s.gag * 5;
      put('wren', g < 2.9 ? 8 : 9);
      if (g > 0.25 && g < 4.75) put('fridge', g < 0.95 ? 0 : g < 2.1 ? 1 : g < 4.2 ? 2 + (floor(s.t * 5) % 2) : g < 4.45 ? 1 : 0);
      return;
    }
    const n = s.note(),
      dir = n ? (n.i % 2 ? 1 : -1) : s.mem.d || 1;
    if (n) {
      s.mem.d = dir;
      s.mem.low = n.m >= 54;
    }
    // one bow for every note, the whole length of it
    s.mem.b = (s.mem.b || 0) + ((n ? lerp(-1, 1, n.p) * dir : 0) - (s.mem.b || 0)) * 0.35;
    const b = clamp((s.mem.b + 1) / 2, 0, 1);
    if (s.mem.low) return put('wren', 4 + min(3, floor(b * 4)));
    const i = min(4, floor(b * 5));
    if (i !== 2) put('wren', i < 2 ? i : i - 1);
  },
  air(c, s) {
    P.glowAt(c, 66, 17, 46, '255,232,200', 0.2);
    // the fridge, holding its B flat
    const open = s.gag > 0.05 && s.gag < 0.95;
    if (!open) {
      const a = 0.4 + 0.16 * sin(s.t * 6);
      for (let i = 0; i < 3; i++) {
        const x = 117.5 - i * 3.6 + 0.35 * sin(s.t * 19 + i),
          r = 4.6 + i * 1.5;
        P.curve(c, [x, 78 - r, x - 1.6 - i * 0.3, 78, x, 78 + r], 0.95, `rgba(224,255,246,${a * (1 - i * 0.27)})`);
      }
    } else P.glowAt(c, 141, 84, 40, '214,244,255', 0.2);
  },
  dark(c, s) {
    // still holding the note
    P.glowAt(c, 141, 74, 26, '170,255,230', 0.17 + 0.05 * sin(s.t * 6));
  },
  gag: { d: 5, say: ['So that’s who hums.', 'He likes it in B flat.'], sound: [[0.2, 'creak'], [0.95, 'paper'], [2.1, 'honk'], [2.9, 'giggle'], [4.7, 'thud']] },
});
