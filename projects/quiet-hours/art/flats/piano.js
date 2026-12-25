// Teodor Blum knows one nocturne. Somebody else in the flat knows it, too
QH.flat('piano', {
  glow: [255, 196, 96],
  lamp: [104, 30, 138],
  pose(s, put) {
    // the metronome goes all the way over between two beats
    const w = sin(PI * s.t);
    if (abs(w) > 0.35) put('tick', w < 0 ? 0 : 1);
    if (s.gag >= 0) {
      const g = s.gag * 4.6;
      if (g > 0.15) put('mouse', g < 0.6 ? 0 : g < 1.5 ? 1 : g < 2.3 ? 2 : g < 2.9 ? 1 : g < 3.6 ? 2 : g < 4.2 ? 1 : 0);
      put('man', g < 0.15 ? 3 : g < 1.7 ? 6 : 7 + (floor(s.t * 7) % 2));
      return;
    }
    const bass = (e) => e.hand === 0 && e.v > 0.4,
      one = (e) => e.hand === 0 && e.v > 0.5,
      tune = (e) => e.hand === 1;
    // both hands up before the bar, and down with it
    if (s.next(one).eta < 0.36) return put('man', 4);
    if (s.last(one).age < 0.3) return put('man', 5);
    if (s.next(tune).eta < 0.16) return put('man', 1);
    if (s.next(bass).eta < 0.2) return put('man', 0);
    const b = floor(s.beat);
    if (b === 0) put('man', 3);
    else if (b === 2) put('man', 2);
  },
  air(c, s) {
    [[98.1, 34.4], [104, 30.2], [110, 36.4]].forEach(([x, y], i) => {
      const f = 0.5 + 0.5 * sin(s.t * (9 + i * 2.3) + i * 2) * sin(s.t * 5.1 + i);
      P.glowAt(c, x + 0.4 * sin(s.t * 6 + i), y - 0.6, 7 + 2 * f, '255,222,140', 0.42 + 0.2 * f);
    });
    P.glowAt(c, 104, 31, 48, '255,200,110', 0.17 + 0.035 * sin(s.t * 11) * sin(s.t * 3.7));
    // applause is only polite with flowers
    if (s.gag > 0.62)
      for (let i = 0; i < 7; i++) {
        const k = (s.gag - 0.62 - i * 0.03) / 0.2;
        if (k <= 0 || k >= 1) continue;
        const x = lerp(84 + h(i, 1) * 8, 120 + h(i, 2) * 14, k),
          y = lerp(60, 38 + h(i, 3) * 4, k) - 60 * k * (1 - k),
          a = min(1, (1 - k) * 5);
        P.circ(c, x, y, 1.5, `rgba(232,78,92,${a})`);
        P.circ(c, x + 0.6, y - 0.5, 0.7, `rgba(255,176,170,${a * 0.9})`);
        P.seg(c, x - 0.8, y + 1.2, x - 2.2, y + 3.6, 0.7, `rgba(90,130,60,${a * 0.9})`);
      }
  },
  dark(c, s) {
    P.glowAt(c, 104, 32, 10, '255,170,80', 0.3 + 0.05 * sin(s.t * 7) * sin(s.t * 2.3));
  },
  gag: { d: 4.6, say: ['The real maestro.', 'He only turns the pages.'], sound: [[0.1, 'squeak'], [0.65, 'tada'], [1.0, 'gasp'], [1.9, 'clink'], [2.6, 'squeak']] },
});
