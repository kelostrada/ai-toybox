// The Pikes. Flooded in March. They decided to stay
QH.flat('fish', {
  glow: [70, 190, 255],
  lamp: [120, 30, 150],
  pose(s, put) {
    if (s.gag >= 0) {
      // Mrs. Pike has seen you
      const k = s.gag;
      if (k < 0.86) put('kiss', k < 0.12 ? 0 : k < 0.40 ? 1 : k < 0.64 ? 2 : k < 0.75 ? 1 : 0);
      else put('dad', 2);
      if (k > 0.40) s.mem.lips = s.t;
      return;
    }
    // the evening edition; now and then a remark
    const g = s.last('glub'),
      n = s.next('glub');
    if (g.age < 0.55 || n.eta < 0.06) put('dad', 1);
    else if (g.age < 1.7) put('dad', 2);
    else if (floor(s.t) % 2) put('dad', 0);
    // up and down the room, one stroke to a beat
    const m = floor(s.beat) % 4;
    if (m) put('mum', m - 1);
    // once round the lamp in a bar
    const k = floor((s.beat / 4) * 6) % 6;
    if (k) put('kids', k - 1);
    if (floor(s.beat * 2) % 2) put('duck', 0);
  },
  air(c, s) {
    const t = s.t;
    // light from above, in soft planks
    for (let i = 0; i < 6; i++) {
      const x = i * 34 + sin(t * 0.3 + i) * 12 - 10,
        a = 0.035 + 0.018 * sin(t * 0.8 + i * 2);
      for (const w of [0, 2.5, 5]) P.poly(c, [x + w, 7, x + 14 - w, 7, x - 8 - w * 1.4, 122, x - 36 + w * 1.4, 122], `rgba(215,250,255,${a})`);
    }
    for (let i = 0; i < 6; i++) P.glowAt(c, 14 + i * 29 + sin(t * 0.7 + i * 2) * 8, 113 + sin(t + i) * 2, 8 + 3 * sin(t * 1.1 + i), '255,255,225', 0.22);
    // bubbles: his, theirs, the mouse's
    const bub = (x, y, r, a) => {
      P.glowAt(c, x, y, r * 1.5, '225,250,255', 0.35 * a);
      P.arc(c, x, y, r, 0, TAU, 0.6, `rgba(235,252,255,${0.85 * a})`);
      P.circ(c, x - r * 0.35, y - r * 0.35, r * 0.24, `rgba(255,255,255,${0.95 * a})`);
    };
    for (const q of s.list) {
      const age = t - q.at,
        his = q.e.k === 'glub';
      if (age < 0 || age > 2.6) continue;
      const sx = his ? 95 : 20 + h(q.i, 1, 1) * 128,
        sy = his ? 68 : 106;
      for (let i = 0; i < (his ? 3 : 4); i++) {
        const d = age - i * (his ? 0.16 : 0.09);
        if (d < 0) continue;
        const y = sy - d * 42;
        if (y > 9) bub(sx + sin(d * 7 + i) * 3 + i * 2, y, (his ? 3.4 - i * 0.7 : 1.3 + h(q.i, i, 2) * 1.6) * min(1, d * 6), 1);
      }
    }
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.33 + i / 2) % 1;
      bub(94.5 + sin(k * 9) * 1.2, 90 - k * 60, 0.9 * min(1, k * 8), min(1, (1 - k) * 4));
    }
    P.glowAt(c, 137, 48, 42, '255,236,170', 0.42);
    // hearts, and what stays on the window
    if (s.gag > 0.40)
      for (let i = 0; i < 5; i++) {
        const k = (s.gag - 0.40) * 1.9 - i * 0.1;
        if (k < 0 || k > 1) continue;
        const x = 60 + i * 12 + sin(k * 8 + i) * 3,
          y = 66 - k * 54 - (i % 2) * 6,
          r = 3.4 * min(1, k * 6);
        c.beginPath();
        c.moveTo(x, y + r);
        c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
        c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r);
        c.fillStyle = `rgba(255,96,130,${0.85 * min(1, (1 - k) * 4)})`;
        c.fill();
      }
    const l = s.mem.lips === undefined ? 0 : clamp(1 - (t - s.mem.lips) / 7, 0, 1);
    if (l > 0 && !(s.gag >= 0 && s.gag < 0.64)) {
      c.save();
      c.translate(83, 78);
      c.rotate(-0.26);
      for (const [k, a] of [[0.97, 0.18], [0.89, 0.56]]) {
        const up = [-13, 0.2, -9, -4.6, -4.4, -7.8, 0, -5.2, 4.4, -7.8, 9, -4.6, 13, 0.2, 6, -1.7, 0, -0.9, -6, -1.7],
          low = [-11.6, 1.6, -5.6, 0.9, 0, 1.9, 5.6, 0.9, 11.6, 1.6, 7.6, 6.6, 0, 9, -7.6, 6.6];
        for (const q of [up, low]) P.blob(c, q.map((v) => v * k), `rgba(226,32,74,${a * l})`);
      }
      // lipstick never prints evenly
      for (let i = -5; i <= 5; i++) {
        const x = i * 1.8,
          e = 1 - abs(i) / 7.5;
        P.seg(c, x, -2, x * 1.1, -2 - 3.4 * e, 0.45, `rgba(255,150,170,${0.26 * l})`);
        P.seg(c, x, 2.2, x * 1.06, 2.2 + 4.2 * e, 0.45, `rgba(255,150,170,${0.26 * l})`);
      }
      c.restore();
    }
  },
  dark(c, s) {
    P.glowAt(c, 90, 70, 76, '40,150,220', 0.3);
    // a fin goes past
    const x = ((s.t * 11) % 230) - 30,
      y = 62 + sin(s.t) * 6,
      w = sin(s.t * 4),
      col = 'rgba(11,33,64,.5)';
    P.blob(c, [x + 17, y, x + 10, y - 7, x - 2, y - 9, x - 13, y - 4 + w * 0.5, x - 26, y - 8 + w * 3, x - 23, y + w * 2, x - 26, y + 8 + w * 3, x - 13, y + 4 + w * 0.5, x - 2, y + 9, x + 10, y + 7], col);
    P.blob(c, [x + 5, y - 8, x - 2, y - 14, x - 10, y - 10 - w, x - 7, y - 6], col);
  },
  gag: { d: 4.4, say: ['Mwah.', 'Mrs. Pike is a hugger. Be glad of the glass.'], sound: [[0.1, 'bubble'], [0.55, 'boing'], [1.76, 'kiss'], [2.9, 'bubble'], [3.8, 'bubble']] },
});
