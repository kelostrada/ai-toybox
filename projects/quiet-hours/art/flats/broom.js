// Mr. Osgood is complaining, unfortunately in time
QH.flat('broom', {
  glow: [214, 226, 96],
  lamp: [128, 30, 134],
  pose(s, put) {
    const n = s.next('thud'),
      l = s.last('thud');
    // the lamp has been swinging since 1998
    const A = s.gag >= 0 ? 1.6 * exp(-s.gag * 2.4) : s.pulse('thud', 0.9) + 0.7 * s.other('tap', 'heel', 0.5),
      w = sin(s.t * 5.2) * A;
    if (abs(w) > 0.24) put('lamp', w < 0 ? 0 : 1);
    if (s.away) {
      // he is downstairs at the door, with the bear. The broom knows what to do
      put('bear', 0);
      put('sign', QH.lang === 'pl' ? 1 : 0);
      // unless somebody is looking
      if (s.gag >= 0) return put('man', s.gag < 0.04 ? 11 : s.gag < 0.8 ? 12 : s.gag < 0.9 ? 9 : 8);
      return put('man', l.age < 0.15 ? 10 : n.eta < 0.3 ? 9 : l.age < 0.46 ? 11 : 8);
    }
    if (s.gag >= 0) {
      const g = s.gag * 5;
      put('man', g < 0.3 ? 1 : g < 0.55 ? 2 : g < 1.9 ? 5 : g < 2.05 ? 6 : g < 2.2 ? 5 : g < 3.1 ? 6 : g < 3.5 ? 7 : g < 3.75 ? 6 : 7);
      return;
    }
    if (l.age < 0.14) return put('man', 2);
    if (n.eta < 0.24) return put('man', 1);
    if (n.eta < 0.42) return put('man', 0);
    if (l.age < 0.62) return put('man', 3);
    // for one moment it is quiet. Is it?
    if (l.age > 1 && s.other('tap', 'heel', 0.35) < 0.3) put('man', 4);
  },
  air(c, s) {
    P.glowAt(c, 128, 28, 44, '255,246,190', 0.26 + 0.03 * sin(s.t * 5.2));
    const l = s.last('thud');
    if (s.gag < 0) {
      if (l.age < 1.1)
        for (let i = 0; i < 15; i++) {
          const a = h(l.i, i, 1),
            g = h(l.i, i, 2),
            y = 7 + 60 * l.age * l.age * (0.7 + g) + l.age * 8,
            k = max(0, 1 - l.age / 1.1);
          P.circ(c, 69.5 + (a - 0.5) * 34 * (0.5 + l.age), y, 0.5 + g * 1.05, `rgba(255,252,238,${0.92 * k})`);
        }
      if (l.age < 0.17) {
        const k = 1 - l.age / 0.17;
        for (let i = -3; i <= 3; i++) if (i) P.seg(c, 69.5 + i * 3.6, 8 + abs(i) * 0.3, 69.5 + i * (5 + 2.6 * (1 - k)), 8 + (10 - abs(i) * 2) * (1.3 - 0.5 * k), 1.0, `rgba(255,255,240,${0.85 * k})`);
      }
      P.glowAt(c, 69.5, 9, 12, '255,252,238', 0.5 * exp(-l.age * 5));
    } else if (!s.away) {
      // it all comes down at once
      const g = s.gag * 5 - 0.42;
      if (g > 0) {
        const a = g < 0.09 ? g / 0.09 : exp(-max(0, g - 0.3) * 2);
        for (let i = 0; i < 30; i++) {
          const x = 53 + (h(i, 1) - 0.5) * (56 + 30 * min(1, g)),
            y = lerp(4, 118, h(i, 2)) + (h(i, 3) - 0.5) * 8 * g + 5 * min(1, g);
          P.glowAt(c, x, y, 21 + 14 * h(i, 4) + 9 * min(1.2, g), '250,246,234', min(1, 1.3 * a) * (0.7 + 0.3 * h(i, 5)));
        }
        for (let i = 0; i < 22; i++) {
          const v = 0.6 + h(i, 6),
            y = 6 + 95 * g * g * v + 14 * g;
          if (y < 116) P.circ(c, 56 + (h(i, 7) - 0.5) * 62, y, 0.8 + 1.9 * h(i, 8), 'rgba(255,253,244,.95)');
        }
        // and a little more, whenever Lou moves
        for (let i = 0; i < 6; i++) {
          const k = (s.t * 0.9 + i / 6) % 1;
          if (g > 1.4) P.circ(c, 70 + h(i, 9) * 12, 16 + 70 * k * k, 0.5 + 0.6 * h(i, 10), `rgba(255,253,244,${0.85 * (1 - k)})`);
        }
      }
    }
    const k = s.other('tap', 'heel', 0.25);
    if (k > 0.1) for (let i = 0; i < 6; i++) P.circ(c, 44 + i * 22 + 4 * h(i, 11), 13 + (1 - k) * 22, 0.55 + 0.4 * h(i, 12), `rgba(255,252,236,${0.85 * k})`);
  },
  dark(c, s) {
    // the alarm clock, which does not need the light on
    P.glowAt(c, 17.5, 48, 6, '190,255,170', 0.24);
  },
  out: { d: 3.6, say: ['Just a broom.', 'Mr. Osgood is downstairs, at the door.'], sound: [[0.06, 'thud'], [0.16, 'creak'], [2.9, 'squeak'], [3.25, 'boing']] },
  gag: { d: 5, say: ['Well. There you are.', 'He did ask Lou to come down.'], sound: [[0.3, 'thud'], [0.5, 'crash'], [1.9, 'squeak'], [2.2, 'gasp'], [3.4, 'boing']] },
});
