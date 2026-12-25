// Yusuf Demir. The kettle is always on
QH.flat('accordion', {
  glow: [120, 240, 230],
  lamp: [58, 18, 150],
  pose(s, put) {
    if (s.gag >= 0) {
      // the kettle has had enough
      put('man', s.gag < 0.62 ? 5 : s.gag < 0.9 ? 6 : 2);
      put('kettle', s.gag < 0.62 ? 1 + (floor(s.t * 14) % 2) : 0);
      s.mem.boil = 1;
      return;
    }
    // push for one chord, pull for the next
    const l = s.last('reeds'),
      push = l.e ? l.e.push : 1,
      k = l.e ? ease(clamp(l.age / (l.e.d * QH.SIX), 0, 1)) : 0;
    put('man', min(4, floor((push > 0 ? 1 - k : k) * 5)));
    const boil = s.last('kettle').age < 2.2 ? 1 : 0.25;
    s.mem.boil = (s.mem.boil || 0) + (boil - (s.mem.boil || 0)) * 0.1;
    if (s.mem.boil > 0.6) put('kettle', floor(s.t * 12) % 2);
  },
  air(c, s) {
    const b = s.mem.boil || 0;
    for (let i = 0; i < 7; i++) {
      const k = (s.t * (0.35 + b * 0.6) + i / 7) % 1;
      P.glowAt(c, 119 - k * (6 + b * 16), 57 - k * 34, 3 + k * 10, '255,255,255', (0.3 + 0.55 * b) * (1 - k) * min(1, k * 6));
    }
    P.glowAt(c, 134, 101, 22, '255,140,60', 0.10 + 0.05 * sin(s.t * 3));
    for (let i = 0; i < 2; i++) {
      const k = (s.t * 0.3 + i / 2) % 1;
      P.glowAt(c, 18 + sin(k * 6 + i) * 1.4, 76 - k * 13, 1.5 + k * 3, '255,255,255', 0.4 * (1 - k) * min(1, k * 5));
    }
  },
  dark(c, s) {
    P.glowAt(c, 134, 70, 16, '90,150,255', 0.45);
    P.glowAt(c, 134, 101, 18, '255,130,50', 0.35);
  },
  gag: { d: 3.6, say: ['It’s ready.', 'It has been ready since 1998.'], sound: [[0, 'whistle'], [0.9, 'rattle'], [2.3, 'pop']] },
});
