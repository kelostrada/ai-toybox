// Oriane Duval. Dinner for eight
QH.flat('glasses', {
  glow: [226, 130, 190],
  lamp: [84, 40, 140],
  pose(s, put) {
    if (s.gag >= 0) {
      // she tastes the instrument
      put('lady', s.gag < 0.34 ? 8 : s.gag < 0.64 ? 9 : 10);
      s.mem.sw = 0;
      return;
    }
    const g = s.last('glass'),
      n = s.next('glass'),
      d = g.e ? g.e.d * QH.SIX : 0;
    // the hand is there just before the note, then goes round and round the rim while it sings
    if (n.eta < 0.16) put('lady', (n.e.glass % 4) * 2);
    else if (g.age < d + 0.3) put('lady', (g.e.glass % 4) * 2 + (floor(g.age * 3 + 0.5) % 2));
    s.mem.sw = g.e ? ease(g.age / 0.5) * clamp((d + 0.4 - g.age) / 0.5, 0, 1) : 0;
    s.mem.gx = g.e ? [36, 52, 116, 132][g.e.glass % 4] : 52;
  },
  air(c, s) {
    // candles are never quite still
    const f = (x, y, r, a) => P.glowAt(c, x + 0.5 * sin(s.t * 5 + x), y - 0.5 * abs(sin(s.t * 7 + x)), r * (1 + 0.10 * sin(s.t * 11 + x) + 0.07 * sin(s.t * 23 + x * 2)), '255,214,120', a);
    for (const x of [71.5, 96.5]) { f(x, 65, 5, 0.75); f(x, 65, 17, 0.42); }
    for (const [x, y] of [[66, 8.3], [71, 10.5], [80, 7], [88, 11], [97, 8.3], [101, 10.5]]) f(x, y, 5.5, 0.6);
    P.glowAt(c, 84, 60, 52, '255,214,150', 0.20 + 0.02 * sin(s.t * 12));
    P.glowAt(c, 84, 9, 40, '255,220,160', 0.24);
    // the note, standing on the glass
    const w = s.mem.sw || 0;
    if (w > 0.03) {
      P.glowAt(c, s.mem.gx, 69, 20, '255,190,236', 0.75 * w);
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 0.7 + i / 3) % 1;
        c.beginPath();
        c.ellipse(s.mem.gx, 62 - k * 15, 5.4 + k * 13, 1.4 + k * 3.4, 0, 0, TAU);
        c.lineWidth = 0.7;
        c.strokeStyle = `rgba(255,232,250,${0.7 * w * (1 - k)})`;
        c.stroke();
      }
    }
    // hic
    const k = (s.gag - 0.35) / 0.42;
    if (k > 0 && k < 1) {
      const u = 1 - (1 - k) * (1 - k),
        x = 84 + 24 * u + sin(k * 9) * 1.6,
        y = 47 - 26 * u,
        r = 1.5 + 6.2 * min(1, k * 2.2);
      P.glowAt(c, x, y, r * 1.6, '255,225,250', 0.45);
      P.arc(c, x, y, r, 0, TAU, 0.6, 'rgba(255,255,255,.85)');
      P.arc(c, x, y, r * 0.74, 3.5, 4.5, 0.8, 'rgba(255,190,235,.9)');
      P.arc(c, x, y, r * 0.74, 0.5, 1.2, 0.6, 'rgba(190,235,255,.8)');
      P.ell(c, x - r * 0.14, y + r * 0.34, r * 0.27, r * 0.2, 'rgba(110,30,84,.9)', -0.3);
      P.seg(c, x + r * 0.10, y + r * 0.30, x + r * 0.10, y - r * 0.46, 0.7, 'rgba(110,30,84,.9)');
      P.curve(c, [x + r * 0.10, y - r * 0.46, x + r * 0.34, y - r * 0.24, x + r * 0.36, y + r * 0.02], 0.7, 'rgba(110,30,84,.9)');
    } else if (k >= 1 && k < 1.18) {
      const q = (k - 1) / 0.18;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        P.seg(c, 108.6 + cos(a) * (7.5 + q * 3), 21 + sin(a) * (7.5 + q * 3), 108.6 + cos(a) * (9 + q * 5), 21 + sin(a) * (9 + q * 5), 0.8, `rgba(255,240,252,${0.9 * (1 - q)})`);
      }
    }
  },
  dark(c, s) {
    // two candles nobody blew out
    for (const x of [71.5, 96.5]) {
      P.glowAt(c, x, 66, 16 + sin(s.t * 6 + x), '255,176,90', 0.42);
      P.glowAt(c, x, 66, 3, '255,230,170', 0.6);
    }
  },
  gag: { d: 4, say: ['Hic.', 'That was an A flat. A good year.'], sound: [[0.15, 'clink'], [1.4, 'squeak'], [1.5, 'bubble'], [3.08, 'pop'], [3.15, 'giggle']] },
});
