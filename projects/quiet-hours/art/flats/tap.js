// Lou Marchetti believes the flat below is empty
QH.flat('tap', {
  glow: [255, 236, 170],
  lamp: [84, 14, 140],
  pose(s, put) {
    const any = () => true,
      big = (e) => e.k === 'heel' && e.v > 0.8,
      n = s.next(any),
      l = s.last(any);
    if (s.gag >= 0) {
      const g = s.gag * 4.8;
      put('lou', g < 0.22 ? 4 : g < 2.5 ? 7 : 8);
      // the shoe knows the number by heart
      if (g > 0.22) put('shoe', g < 0.62 || s.next(big).eta < 0.2 ? 0 : 1 + (l.i % 2));
      return;
    }
    // Every foot rises before its own beat, and lands on it.
    const nb = s.next(big),
      lb = s.last(big);
    if (lb.age < 0.3) return put('lou', 5);
    if (nb.eta < 0.26 && l.age > 0.07) return put('lou', 4);
    if (l.age < 0.1) return put('lou', l.e.foot);
    if (n.e && n.eta < 0.17) return put('lou', 2 + n.e.foot);
    if (l.age < 0.34) return put('lou', l.e.foot);
    // nothing to do for half a second: good evening
    if (s.bar % 4 === 1 && s.beat < 1) put('lou', 6);
  },
  air(c, s) {
    P.glowAt(c, 84, 13, 46, '255,248,214', 0.26);
    const l = s.last(() => true),
      hit = l.age < 0.16 && s.gag < 0 ? 1 - l.age / 0.16 : 0;
    if (hit > 0 && l.e) {
      const H = l.e.k === 'heel' && l.e.v > 0.8;
      for (const x of H ? [71, 103] : [l.e.foot ? 103 : 71])
        for (let i = -2; i <= 2; i++) if (i) P.seg(c, x + i * 4.4, 113.4, x + i * (5.4 + 4.4 * (1 - hit)), 113.4 - (3 - abs(i)) * (H ? 5.4 : 3.6) * (1.2 - 0.5 * hit), 1.0, `rgba(255,250,226,${0.85 * hit})`);
      if (H) for (let i = 0; i < 6; i++) P.glowAt(c, 87 + (i - 2.5) * 9, 114 - (1 - hit) * 3, 5 + 5 * (1 - hit), '255,240,214', 0.32 * hit);
    }
    // somebody underneath is knocking
    const k = s.other('broom', 'thud', 0.22);
    if (k > 0.08) for (let i = 0; i < 6; i++) P.glowAt(c, 58 + (h(i, 7) - 0.5) * 20, 110 - (1 - k) * (5 + 9 * h(i, 8)), 2 + 3 * (1 - k), '255,244,220', 0.7 * k);
    if (s.gag > 0.13) {
      const a = s.pulse(() => true, 0.12);
      for (let i = -1; i <= 1; i += 2) P.seg(c, 130 + i * 9, 113, 130 + i * 12.5, 113 - 4 * a, 1, `rgba(255,250,226,${0.8 * a})`);
      if (s.gag < 0.52) {
        // it has been a long week for that sock
        const u = 1 - ((s.t * 1.3) % 1);
        for (let i = 0; i < 2; i++) P.curve(c, [111 + i * 5, 86 - (1 - u) * 6, 113 + i * 5, 83 - (1 - u) * 6, 111 + i * 5, 80 - (1 - u) * 6, 113 + i * 5, 77 - (1 - u) * 6], 0.8, `rgba(190,220,140,${0.6 * u})`);
      }
    }
  },
  dark(c, s) {
    // asleep with both shoes on
    P.glowAt(c, 80, 113, 6, '255,232,190', 0.16);
    P.glowAt(c, 90, 113, 6, '255,232,190', 0.12);
  },
  gag: { d: 4.8, say: ['The shoe goes on.', 'He always said it had talent.'], sound: [[0.05, 'boing'], [0.25, 'slide', 1], [0.62, 'thud'], [1.0, 'gasp'], [2.6, 'giggle']] },
});
