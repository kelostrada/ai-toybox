// Uncle Bela. You turned his light on. He did not notice
QH.flat('snorer', {
  glow: [255, 240, 170],
  lamp: [92, 14, 150],
  pose(s, put) {
    // in for one bar, out for the next
    const ph = (s.t / (QH.BAR * 2)) % 1,
      inh = ph < 0.5,
      br = inh ? ease(ph / 0.46) : 1 - ease((ph - 0.5) / 0.4);
    s.mem.br = br;
    s.mem.ph = ph;
    let n = br > 0.88 ? 3 : br < 0.10 ? 0 : -1;
    if (n < 0) n = inh ? (br < 0.34 ? 1 : br < 0.58 ? -1 : 2) : br > 0.5 ? 4 : 5;
    const k = s.gag;
    // while the sheep is in the air everything holds its breath, even the clocks
    if (k > 0.22 && k < 0.60) return put('leap', k < 0.34 ? 0 : k < 0.48 ? 1 : 2);
    if (n >= 0) put('bela', n);
    // drrrring, drrrring
    if (s.beat % 1 < 0.72) put('clocks', floor(s.t * 14) % 2);
    if (k >= 0) put('sheep', k < 0.4 ? 0 : 1);
  },
  air(c, s) {
    const br = s.mem.br || 0,
      ph = s.mem.ph || 0;
    // the feather goes up and down like the tide
    const fy = lerp(63, 27, 1 - br) + sin(s.t * 3) * 1.4,
      fx = 46 + sin(s.t * 1.9) * 5;
    c.save();
    c.translate(fx, fy);
    c.rotate(0.5 * sin(s.t * 1.9));
    P.blob(c, [-6.5, 0, -2, -2.5, 5, -1.5, 7.5, 0, 5, 1.7, -2, 2.1], 'rgba(255,255,255,.94)');
    P.blob(c, [-6, 0.4, -2, 1.2, 5, 0.9, 5, 1.7, -2, 2.1], 'rgba(150,160,190,.35)');
    for (let i = 0; i < 5; i++) P.seg(c, -3 + i * 2, 0.1, -4 + i * 2, i % 2 ? 1.5 : -1.7, 0.25, 'rgba(150,150,170,.5)');
    P.seg(c, -9, 0.5, 6, 0, 0.45, 'rgba(190,176,150,.95)');
    c.restore();
    if (ph < 0.5)
      for (let i = 0; i < 3; i++) {
        const k = clamp(ph * 2.2 - i * 0.24, 0, 1);
        if (k <= 0 || k >= 1) continue;
        const x = 54 + i * 9 + k * 12,
          y = 62 - k * 30,
          z = 3.4 + i * 1.7;
        P.path(c, [x, y, x + z, y, x, y + z * 1.2, x + z, y + z * 1.2], 1.4, `rgba(82,62,118,${0.8 * sin(k * PI)})`);
      }
    else
      for (let i = 0; i < 3; i++) {
        // whew
        const k = clamp((ph - 0.5) * 3 - i * 0.18, 0, 1);
        if (k > 0 && k < 1) P.glowAt(c, 46 + i * 2 + k * 10, 70 - k * 20, 3 + k * 7, '255,255,255', 0.5 * sin(k * PI));
      }
    if (!(s.gag > 0.22 && s.gag < 0.60) && s.beat % 1 < 0.72)
      for (const [x, k] of [[109.5, 0], [129, 1], [148.5, 2]])
        for (const d of [-1, 1]) {
          const a = 0.35 + 0.35 * sin(s.t * 40 + k + d);
          for (const r of [11.5, 13.6]) P.arc(c, x, 29, r, d > 0 ? -1.15 : PI + 0.45, d > 0 ? -0.45 : PI + 1.15, 0.7, `rgba(176,62,44,${a})`);
        }
    P.glowAt(c, 86, 13, 50, '255,246,210', 0.34);
  },
  dark(c, s) {
    // luminous hands, all three of them wrong
    for (const [x, a, b] of [[109.5, 2.6, 0.6], [129, 0.4, 2.1], [148.5, 1.2, 4.4]]) {
      const w = floor(s.t * 14) % 2 && s.beat % 1 < 0.72 ? 0.5 : 0;
      P.glowAt(c, x + w, 32, 9, '150,255,190', 0.22);
      P.seg(c, x + w, 32, x + w + cos(a) * 4, 32 + sin(a) * 4, 0.8, 'rgba(180,255,205,.6)');
      P.seg(c, x + w, 32, x + w + cos(b) * 5.4, 32 + sin(b) * 5.4, 0.6, 'rgba(180,255,205,.6)');
    }
  },
  gag: { d: 4, say: ['One.', 'He has been on one since nine o’clock.'], sound: [[0.1, 'squeak'], [0.86, 'boing'], [1.4, 'slide', 1], [2.4, 'thud'], [2.75, 'squeak']] },
});
