// Concha Reyes practises into the wardrobe, out of consideration
QH.flat('trumpet', {
  glow: [255, 138, 60],
  lamp: [54, 20, 150],
  pose(s, put) {
    if (s.gag >= 0) {
      const g = s.gag * 4.6;
      // one good one, and somebody opens the door from the inside
      put('concha', g < 0.12 ? 0 : g < 0.6 ? 5 + (floor(g * 10) % 2) : g < 1.75 ? 7 : 8);
      if (g > 0.55 && g < 4.25) put('cat', g < 0.7 ? 0 : g < 2.3 ? 1 : g < 3.6 ? 2 : 1);
      return;
    }
    const n = s.note();
    if (n) {
      const k = n.m < 69 ? 0 : n.m < 74 ? 1 : 2;
      // the coats go flat on every note, then flap
      put('concha', 1 + k * 2 + (n.age < 0.24 ? 0 : floor((n.age - 0.24) * 4) % 2 ? 0 : 1));
    } else {
      // a breath, if there is another one coming
      let eta = 9;
      for (const q of s.list) for (const m of q.e.notes || []) if (q.t0 + m.g * QH.SIX > s.t) eta = min(eta, q.t0 + m.g * QH.SIX - s.t);
      // or she lifts it, thinks of the neighbours, and lowers it again
      if (eta < 0.42 || (eta > 1.6 && s.bar % 2 && s.beat > 1 && s.beat < 2.2)) put('concha', 0);
    }
    // Somebody would like a word
    if (s.bar % 4 === 3 && s.beat > 0.5 && s.beat < 2.6) put('cat', 0);
  },
  air(c, s) {
    P.glowAt(c, 47, 17, 46, '255,232,170', 0.26);
    const v = s.gag < 0 ? s.voice() : s.gag * 4.6 < 0.6 ? 1 : 0,
      n = s.note();
    if (v > 0.1) {
      // it comes out of the bell and into the wool
      const y = n ? [64, 50, 37][n.m < 69 ? 0 : n.m < 74 ? 1 : 2] : 37;
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 1.7 + i / 3) % 1;
        P.arc(c, 101 + k * 15, y, 4 + k * 9, -0.75, 0.75, 1.1 * (1 - k) + 0.3, `rgba(255,240,200,${0.62 * v * (1 - k) * min(1, k * 6)})`);
      }
      // moths and fluff
      for (let i = 0; i < 7; i++) {
        const k = (s.t * 0.55 + i / 7) % 1;
        P.circ(c, 106 + h(i, 4, 1) * 16 + k * 16, y + 6 - k * 24 + (h(i, 4, 2) - 0.5) * 26 + sin(k * 9 + i) * 2, 0.5 + h(i, 4, 3) * 0.6, `rgba(255,244,220,${0.75 * v * (1 - k) * min(1, k * 5)})`);
      }
    }
  },
  dark(c, s) {
    // two small moons in the wardrobe. They blink
    const k = s.t % 5.2,
      o = k < 0.16 ? 0.12 : 1;
    P.glowAt(c, 147, 52, 9, '222,240,130', 0.12);
    for (const x of [144.4, 149.6]) P.ell(c, x, 52, 1.15, 1.25 * o, 'rgba(222,240,130,.5)');
  },
  gag: { d: 4.6, say: ['Not a fan.', 'He only moved in there for the quiet.'], sound: [[0.1, 'honk'], [0.6, 'creak'], [0.8, 'meow'], [1.05, 'gasp'], [2.5, 'meow'], [4.2, 'creak'], [4.35, 'thud']] },
});
