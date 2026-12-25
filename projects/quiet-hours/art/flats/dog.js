// Biscuit. Home alone
QH.flat('dog', {
  glow: [120, 170, 255],
  lamp: [30, 74, 158],
  pose(s, put) {
    if (s.gag >= 0) {
      const k = s.gag;
      put('dog', k < 0.17 ? 6 : k < 0.50 ? 7 : k < 0.58 ? 6 : 8);
      if (k > 0.58) put('tail', floor(s.t * 9) % 2);
      return;
    }
    const a = s.last('howl'),
      w = s.last('woof'),
      na = s.next('howl'),
      nw = s.next('woof'),
      on = a.age < 2.1;
    if (on) put('dog', a.age < 0.13 || a.age > 1.88 ? 2 : 3 + (floor(a.age * 3.4) % 2));
    else if (w.age < 0.17) put('dog', 5);
    // down first, then up
    else if (na.eta < 0.34 || nw.eta < 0.14) put('dog', 1);
    // was that all right?
    else if (a.age < 3.1 || (w.age > 0.3 && w.age < 1.3) || (s.bar % 4 === 0 && s.beat > 1.5 && s.beat < 2.75)) put('dog', 0);
    const g = sin(s.t * PI * (on ? 1 : 4));
    if (abs(g) > 0.38) put('tail', g > 0 ? 1 : 0);
  },
  air(c, s) {
    // whatever is on, he is watching it
    const f = 0.75 + 0.25 * sin(s.t * 7.3) * sin(s.t * 3.1) + (h(floor(s.t * 5), 3, 3) - 0.5) * 0.2;
    for (let i = 0; i < 6; i++) P.poly(c, [36, 81 + i, 172, 14 + i * 8, 172, 124 - i * 3, 36, 97 - i], `rgba(176,212,255,${0.02 * f})`);
    P.glowAt(c, 30, 88, 62, '176,214,255', 0.42 * f);
    P.glowAt(c, 29, 88, 13, '235,245,255', 0.35 * f);
    P.glowAt(c, 151, 30, 26, '255,214,150', 0.28);
    // what the neighbours get
    const a = s.last('howl');
    if (a.age < 2.1 && !(s.gag >= 0))
      for (let i = 0; i < 3; i++) {
        const k = (a.age * 0.8 + i / 3) % 1;
        P.arc(c, 78, 40, 6 + k * 22, PI + 0.32, PI * 1.5 + 0.12, 1.1, `rgba(235,244,255,${0.7 * (1 - k)})`);
      }
    // hot breath
    if (s.gag > 0.62)
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 1.6 + i / 3) % 1;
        P.glowAt(c, 97 + (i - 1) * 3, 53 + k * 7, 2 + k * 4, '255,255,255', 0.25 * (1 - k));
      }
  },
  dark(c, s) {
    // somebody is watching you from the sofa
    if (sin(s.t * 0.9) > -0.85)
      for (const x of [82, 92]) {
        P.glowAt(c, x, 44, 5, '190,255,210', 0.3);
        P.ell(c, x, 44, 1.5, 1.9, 'rgba(190,255,210,.75)');
      }
    P.glowAt(c, 32, 100, 4, '255,70,60', 0.5);
  },
  gag: { d: 3.8, say: ['It wasn’t him.', 'He was asked to guard the sofa. It put up a fight.'], sound: [[0.05, 'squeak'], [0.65, 'boing'], [2.2, 'woof'], [2.6, 'woof']] },
});
