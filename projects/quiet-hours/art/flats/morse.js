// Commander Yates (ret.), calling Reykjavik
QH.flat('morse', {
  glow: [255, 150, 66],
  lamp: [102, 62, 132],
  pose(s, put) {
    const b = s.last('beep'),
      f = s.last('faraway'),
      len = (q) => (q.e ? q.e.d * QH.SIX : 0);
    const down = b.age < len(b),
      hear = f.age < len(f),
      listening = f.age < 3 || s.next('faraway').eta < 0.8;
    s.mem.down = down;
    s.mem.hear = hear;
    s.mem.n = (s.mem.n || 0) + ((down ? 1 : hear ? 0.7 : 0.08) - (s.mem.n || 0)) * 0.3;
    if (s.gag >= 0) {
      // the man in Reykjavik turns out to be a puffin
      const k = s.gag;
      if (k < 0.95) put('puffin', k < 0.16 || k > 0.88 ? 0 : k < 0.56 ? 1 : 2);
      if (k > 0.1 && k < 0.94) put('man', k < 0.42 ? 6 : 7);
      return;
    }
    // sending: he leans over on every beat, and the key goes down with every dot and dash
    if (!listening) {
      const side = floor(s.t) % 2;
      if (down) put('man', side ? 2 : 0);
      else if (side) put('man', 1);
      return;
    }
    // listening: a hand on the headphones, and his eyebrows spell it out
    put('man', hear ? 4 + (floor(f.i / 2) % 2) : 3);
  },
  air(c, s) {
    const { hear, n } = s.mem,
      down = s.mem.down && s.gag < 0;
    // valves warm up with the signal
    for (let i = 0; i < 4; i++) P.glowAt(c, 128 + i * 8.5, 52, 7 + n * 6, '255,150,60', 0.16 + n * 0.5);
    P.glowAt(c, 141, 53, 34, '255,140,50', 0.08 + n * 0.16);
    for (const [x, v] of [
      [129.4, down ? n : 0.08],
      [153.5, hear ? n * 1.3 : 0.08]
    ]) {
      const a = lerp(-0.85, 0.85, min(1, v));
      P.glowAt(c, x, 69, 8, '255,200,120', 0.12 + 0.3 * v);
      P.seg(c, x, 73, x + sin(a) * 6.4, 73 - cos(a) * 6.4, 0.7, '#a82a1a');
    }
    // the two ends of the line
    P.glowAt(c, 48.7, 30.6, down ? 10 : 4, '255,90,60', down ? 0.9 : 0.2);
    P.glowAt(c, 39.8, 22.3, hear ? 10 : 4, '255,240,170', hear ? 0.95 : 0.15);
    // dots and dashes on their way up the aerial, or down it
    if (s.gag < 0)
      for (const q of s.list) {
        const age = s.t - q.at,
          k = age / 2.1;
        if (k < 0 || k > 1) continue;
        const out = q.e.k === 'beep',
          u = out ? k : 1 - k,
          x = lerp(97, 156, u),
          y = lerp(77, 26, u) - 12 * sin(u * PI) + sin(q.i + age * 4) * 1.2,
          w = q.e.d > 1 ? 2.6 : 0.01,
          al = 0.85 * sin(k * PI);
        P.glowAt(c, x, y, 4.5, '255,220,140', al * 0.5);
        P.seg(c, x - w, y, x + w, y, 1.7, `rgba(255,${out ? 236 : 250},${out ? 180 : 225},${al})`);
      }
    // tea
    for (let i = 0; i < 2; i++) {
      const k = (s.t * 0.3 + i / 2) % 1;
      P.glowAt(c, 112.4 + sin(k * 6 + i) * 1.6, 77 - k * 14, 1.6 + k * 3.4, '255,250,240', 0.4 * (1 - k) * min(1, k * 5));
    }
    P.glowAt(c, 44, 76, 20, '255,200,110', 0.14 + 0.03 * sin(s.t * 9) + 0.02 * sin(s.t * 23));
  },
  dark(c, s) {
    P.glowAt(c, 136.5, 52, 8, '255,140,50', 0.5 + 0.06 * sin(s.t * 1.3));
    P.circ(c, 136.5, 52, 0.8, '#ffc070');
  },
  gag: { d: 4.2, say: ['So that’s him.', 'They had both pictured somebody taller.'], sound: [[0, 'rattle'], [0.6, 'honk'], [1.1, 'gasp'], [2.3, 'paper']] },
});
