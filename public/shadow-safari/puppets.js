/* Hinged paper animals. Each puppet starts with the geometry of its object.
   Work in a separate alpha mask so pinholes really do let the light through. */
(() => {
  'use strict';
  const { sin, cos, PI, abs, max, mix, smooth, paper, pen } = Fort;
  const sheet = paper(880, 720);
  const { c, path, line, oval, box, star, place, end, ramp } = pen(sheet);
  const ink = '#281831';
  function cut(fn) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    fn();
    c.restore();
  }
  const snip = (d, w = 2) => cut(() => line(d, ink, w));
  const pin = (x, y, r) => cut(() => oval(x, y, r, r, ink));
  function eye(x, y, r, a, lash = false) {
    place(x, y, 0, r / 10);
    if (a.blink || a.squint) snip('M-9 0 Q0 -11 9 0', 3.6);
    else {
      cut(() => oval(0, 0, 11.8, 12.7, ink));
      oval(1 + a.lookX * 1.9, 0.45 + a.lookY * 1.65, 7, 8.5, ink);
      pin(2 + a.lookX * 2, -2 + a.lookY * 2, 2.7);
      if (lash) snip('M5 -8 l4 -5 M8 -4 l6 -3', 2.4);
    }
    end();
  }
  function crown(x, y, s, r) {
    place(x, y, r, s);
    path('M-20 1 L-27 -25 L-9 -14 L0 -34 L11 -13 L26 -25 L20 1Z', ink);
    for (const [x, y] of [
      [-27, -25],
      [0, -34],
      [26, -25]
    ])
      oval(x, y, 3.8, 3.8, ink);
    cut(() => star(0, -12, 7, ink, 4));
    end();
  }
  function feet(a, xs, y, w, h) {
    xs.forEach((x, i) => {
      const kick = a.walk * sin(a.beat + i * 2.7);
      place(x, y, -kick * 0.32, 1, a.m);
      box(-w / 2, -7, w, h + max(0, kick) * -9, 8, ink);
      box(-w / 2, h - 17 - max(0, kick) * 9, w + 5, 18, 8, ink);
      if (w > 20) for (let j = 0; j < 3; j++) cut(() => oval(w / 2 - j * 8, h + 1 - max(0, kick) * 9, 2.6, 4, ink));
      end();
    });
  }
  // The cup handle is a single continuous curve from the rim to the tip.
  function elephant(a) {
    const { m, t, u, wig, act, beat, walk } = a;
    const flap = sin(2.4 * t),
      blow = act === 0 ? u : 0,
      balance = act === 1 ? u : 0;
    place(-12, 10 + 12 * (1 - m), -0.05 * walk * sin(beat) - 0.08 * balance);
    place(-91, 0, -a.drag * 1.9 + 0.28 * flap + 0.75 * wig, m);
    line('M0 0 Q-38 2 -41 37 T-59 70', ink, 5);
    path('M-52 62 Q-76 60 -70 87 Q-63 81 -57 80 Q-48 77 -52 62', ink);
    end();
    feet(a, [-73, -35, 27, 64], 39, 30, 65);
    place(0, 0, 0, 1 - 0.21 * m, 0.75 + 0.1 * m);
    path('M-106 -54 C-105 9 -96 78 -24 80 Q55 86 79 25 Q90 -5 81 -54 Q-10 -81 -106 -54Z', ink);
    oval(-12, -54, 94, 15, ink);
    if (m < 0.86) cut(() => oval(-12, -55, 85, 9 * (1 - smooth(0.25, 0.86, m)), ink));
    end();
    oval(-24, 2, 88 * m, 78 * m, ink);
    place(44, -24, -0.085 * sin(2 * t) * m - 0.28 * blow + 0.12 * wig);
    oval(0, 0, 62 * m, 64 * m, ink);
    const lift = sin(2 * t + 0.9) * 9 + wig * 18 - blow * 37 - balance * 14 + 12 * a.lookY;
    const tx = mix(38, 142 + 5 * flap - 8 * blow, m),
      ty = mix(40, -69 + lift, m);
    const h = new Path2D();
    h.moveTo(30, -23);
    h.bezierCurveTo(121, -53 + 96 * m, 119 + 18 * m, 51 - 2 * m, tx, ty);
    line(h, ink, 15 + 10 * m);
    // A broad root and a little flared trumpet bell.
    place(48, 0, 0, m);
    path('M-2 -38 Q21 -4 53 5 L58 32 Q31 31 1 43 L-27 53Z', ink);
    end();
    place(tx, ty, 0.13 * m, m);
    box(-18, -6, 36, 13, 6, ink);
    snip('M-8 12 L4 12 M-9 19 L0 19', 2);
    end();
    place(0, 0, 0, m);
    path('M-16 -57 Q-29 -77 -42 -67 Q-32 -86 -13 -69 Q-16 -83 -4 -85 Q-7 -74 8 -61Z', ink);
    eye(28, -14, 10, a, true);
    snip('M17 17 Q26 28 41 16', 3.4);
    snip('M20 -34 Q26 -39 31 -34', 2.6);
    for (let i = 0; i < 3; i++) pin(10 + i * 5, 3 + (i % 2) * 4, 1.45);
    end();
    place(-15, -29, -a.drag + 0.1 * flap - 0.17 * wig, (0.95 + 0.075 * flap + 0.15 * u) * m, m);
    const ear = 'M0 6 C-43 -72 -127 -6 -79 49 Q-74 76 -50 77 Q-5 110 0 6Z';
    path(ear, ink);
    snip(ear, 3.3);
    snip('M-73 47 Q-66 59 -56 58 M-48 68 Q-41 72 -35 70', 2);
    cut(() => star(-61, 15, 13, ink, 5, 0.23));
    pin(-73, 2, 2.8);
    pin(-45, 20, 2.1);
    end();
    end();
    if (act === 2 && u > 0.01) crown(26, -94, u, 0.2 + wig);
    end();
  }
  function crocodile(a) {
    const { m, t, u, act, wig } = a;
    place(0, 10, 0, 0.98);
    place(-92, 0, -a.drag * 1.43 + 0.27 * sin(t * 3) + 0.36 * wig - 0.5 * u, m);
    path('M10 -23 C-36 -30 -96 -14 -104 -78 Q-125 -64 -108 -15 Q-89 33 8 40Z', ink);
    for (let i = 0; i < 4; i++) star(-31 - i * 20, -18 - i * i * 1.6, 10, ink, 3, -i * 0.17);
    end();
    feet(a, [-74, -46, 5, 38], 25, 20, 50);
    // The spine and all fourteen teeth survive the transformation.
    place(-108, 0, 0, 1 - 0.23 * m, 1);
    box(0, -18, 207, 24, 11, ink);
    for (let i = 0; i < 14; i++) {
      let x = 9 + i * 14.35,
        h = 59 + (6 + 8 * cos(i * 0.8 + t * 4)) * m;
      path('M' + x + ' -10 l' + (1 + 3 * m) + ' -' + h + ' q3 -10 7 0 L' + (x + 12) + ' -10Z', ink);
    }
    end();
    oval(-19, 4, 103 * m, 47 * m, ink);
    place(45, -1, -0.07 + 0.075 * sin(t * 3) - 0.12 * wig, m);
    const chomp = 0.1 + 0.3 * abs(wig) + u * (act === 1 ? 0.7 : 0.32 * (1 + sin(t * 16)));
    place(0, 0, chomp);
    path('M-9 -5 Q46 8 132 -5 Q137 35 64 36 L-22 33Z', ink);
    for (let i = 0; i < 5; i++) star(53 + 16 * i, 0, 8, ink, 3);
    end();
    oval(-3, -8, 52, 48, ink);
    path('M-18 17 L-10 -41 C38 -37 53 -15 114 -36 Q147 -42 142 -14 Q141 4 123 5 Q35 5 -18 17Z', ink);
    oval(116, -34, 11, 10, ink);
    oval(133, -33, 10, 9, ink);
    pin(131, -35, 3.4);
    pin(115, -35, 3.4);
    oval(-13, -49, 21, 24, ink);
    oval(13, -52, 20, 26, ink);
    eye(-14, -53, 9, a);
    eye(13, -56, 10, a);
    snip('M25 1 Q46 13 122 3', 3.3);
    for (let i = 0; i < 6; i++) cut(() => star(45 + i * 14, 10, 6, ink, 3, PI, 0.55));
    for (let i = 0; i < 3; i++) pin(0 + i * 6, -12 + (i % 2) * 6, 2);
    if (act === 1 || act === 2) crown(-36, -67 - 18 * u, 0.76, -0.32 + wig);
    end();
    if (m > 0.7) for (let i = 0; i < 9; i++) pin(-93 + i * 11, 6 + (i % 2) * 12, i % 2 ? 3 : 4);
    end();
  }
  function rabbit(a) {
    const { m, t, u, wig, act } = a;
    place(-9, 9, 0);
    // A sock folded around the heel. Its ribbed cuff splits into ears.
    place(-23, 33, 0.12 * (1 - m), 1);
    box(-24, -123 + 56 * m, 64, 150 - 66 * m, 24, ink);
    if (m < 0.99) {
      box(-30, -137, 76, 29 * (1 - m), 7, ink);
      for (let j = 0; j < 2; j++) snip('M-22 ' + (-97 + j * 12) + ' h58', 4 * (1 - m));
    }
    box(-21, -37, 119 - 32 * m, 62, 31, ink);
    end();
    place(0, 0, 0, m);
    oval(-63, 41 + wig * 24, 25, 24, ink);
    oval(-7, 30, 62, 68, ink);
    oval(28, 85, 40, 17, ink);
    oval(-23, 84, 38, 19, ink);
    snip('M-41 57 Q-6 28 -3 77 L14 76', 3);
    place(10, -36, 0.05 * sin(t * 4) + 0.14 * wig + 0.18 * u);
    for (const j of [-1, 1]) {
      place(j * 19, -24, 0.24 * j - 0.12 - a.drag * 1.7 + 0.11 * sin(t * 3 + j) + wig * 0.4 * j + (act === 2 ? 0.8 * u * j : 0));
      oval(0, -40, 18, 61, ink);
      cut(() => oval(0, -50, 8, 40, ink));
      end();
    }
    oval(0, 0, 57, 51, ink);
    oval(22, 15, 47, 32, ink);
    eye(19, -4, 10, a, true);
    snip('M35 17 Q49 30 63 14', 3);
    oval(66, 4, 7, 6, ink);
    pin(66, 2, 2);
    for (let i = 0; i < 3; i++) line('M43 14 l42 ' + (i * 9 - 6), ink, 2.4);
    end();
    place(22, 22, -0.32 - u * (act === 0 ? 0.97 : 0.24) + 0.1 * sin(t * 4));
    oval(23, 8, 35, 16, ink);
    snip('M5 17 Q41 36 53 11', 2.6);
    if (act === 1 && u > 0.01) {
      place(49, 0, 0.4, u);
      path('M0 48 Q-42 -37 0 -29 Q33 -25 0 48', ink);
      for (let i = -1; i <= 1; i++) oval(i * 9, -37, 5, 20, ink, i * 0.65);
      snip('M-13 -13 l13 2 M1 -4 l11 -2 M-7 11 l7 1', 2.8);
      end();
    }
    end();
    end();
    end();
  }
  function peacock(a) {
    const { m, t, u, act, wig } = a;
    place(-12, 40, 0);
    const fan = m * (1.015 + 0.05 * wig + 0.024 * sin(t * 3) - (act === 2 ? 0.72 * u : 0));
    // The same loops rotate about the ferrule.
    for (let i = -6; i <= 6; i++) {
      const bend = 1 + u * 0.06 * sin(t * 9 + i * 0.9);
      place(0, 0, i * (0.054 + 0.184 * fan) - a.drag * abs(i) * 0.08 + 0.02 * sin(t * 2 + i) * m, 0.86 + 0.18 * fan, bend);
      const h = 140 + 12 * cos(i * 0.4) + fan * 8;
      const plume = 'M0 0 Q-31 -' + h + ' 0 -' + h + ' Q31 -' + h + ' 0 0Z';
      path(plume, m > 0.32 ? ink : null, ink, 3 + 3 * m);
      if (m > 0.32) {
        cut(() => oval(0, -h + 23, 12 * m, 17 * m, ink));
        oval(0, -h + 26, 7 * m, 11 * m, ink);
        pin(0, -h + 22, 3 * m);
        snip('M0 -' + (h - 49) + ' L0 -' + (h - 66), 2.6 * m);
      }
      end();
    }
    box(-11, -9, 22, 100 - 65 * m, 10, ink);
    place(0, 0, 0, m);
    feet(a, [-10, 16], 14, 6, 42);
    oval(0, 2, 57, 32, ink);
    place(24, -6, 0.05 * sin(t * 3) + 0.28 * wig + (act === 1 ? 0.48 * u : 0));
    const neck = 'M-27 17 C26 -25 -6 -60 24 -81 L47 -75 C16 -30 67 21 4 34Z';
    snip(neck, 10);
    path(neck, ink);
    cut(() => oval(33, -76, 32, 29, ink));
    oval(33, -76, 27, 24, ink);
    snip('M52 -82 Q78 -85 79 -67 L50 -71', 9);
    path('M52 -82 Q78 -85 79 -67 L50 -71Z', ink);
    for (let i = -1; i <= 1; i++) {
      snip('M30 -97 l' + (i * 14 - 3) + ' -19', 8);
      pin(27 + i * 14, -116, 8);
      line('M30 -91 l' + (i * 14 - 3) + ' -25', ink, 3.5);
      oval(27 + i * 14, -116, 5, 7, ink, i * 0.6);
    }
    eye(41, -78, 9, a, true);
    snip('M4 -18 Q22 -42 12 -52', 3);
    end();
    snip('M-49 -7 Q-5 26 12 -3 Q-19 -37 -49 -7Z', 3);
    for (let i = 0; i < 3; i++) pin(-31 + i * 10, -6, 2.8);
    end();
    end();
  }
  function snail(a) {
    const { m, t, u, wig, act } = a;
    place(0, 0);
    place(0, 52, -0.08 * sin(t * 3), m);
    path('M-77 -11 Q-108 19 -159 13 Q-149 37 -102 38 L103 38 Q142 24 129 -26 L84 -42 Q86 -5 42 -10Z', ink);
    place(103, -21, 0.12 * sin(t * 3) + 0.18 * wig);
    oval(0, -24, 36, 47, ink);
    for (let j of [-1, 1]) {
      place(
        j * 17,
        -49,
        j * 0.25 - a.drag * 1.9 + sin(t * 4 + j) * 0.16 + wig * 0.36 + (act === 1 ? j * u * 0.68 : 0),
        1,
        1 - 0.35 * u * j
      );
      line('M0 0 L0 -48', ink, 7);
      oval(0, -49, 17, 17, ink);
      eye(1, -50, 10, a);
      end();
    }
    snip('M-10 -27 Q8 -8 23 -30', 3.7);
    if (act === 2 && u > 0.01) crown(2, -65, u * 0.74, wig);
    end();
    for (let i = 0; i < 10; i++) snip('M' + (i * 23 - 113) + ' 27 l7 -5', 3);
    end();
    place(-17, -2, 0.05 * sin(t * 2) + 0.18 * wig + u * 0.9, 1, 1 - 0.1 * u);
    oval(0, 0, 83, 83, ink);
    if (m < 0.8) {
      for (let j = 0; j < 5; j++) snip('M' + (-58 + 18 * j) + ' -41 q89 42 79 99', 3 * (1 - m));
      line('M-12 77 Q-98 116 -127 61 T-159 65', ink, 6 * (1 - m));
    }
    if (m > 0.15) {
      snip('M13 78 C113 36 79 -69 -6 -68 C-93 -66 -88 54 -7 54 C56 53 57 -36 2 -36 C-41 -38 -37 20 -5 19 Q13 18 10 3', 6 * m);
      for (let i = 0; i < 6; i++) cut(() => star(-40 + i * 15, -14 - 14 * sin(i * 0.58), 4 * m, ink, 4));
    }
    end();
    end();
  }
  const actors = [crocodile, rabbit, elephant, peacock, snail];
  Fort.puppet = (g, id, a) => {
    sheet.setTransform(2, 0, 0, 2, 440, 360);
    sheet.clearRect(-220, -180, 440, 360);
    actors[id](a);
    sheet.globalCompositeOperation = 'source-in';
    sheet.fillStyle = ramp(-30, -125, 16, 130, '#351c3c', '#251733', '#271a34', '#452139');
    sheet.fillRect(-220, -180, 440, 360);
    sheet.globalCompositeOperation = 'source-over';
    g.drawImage(sheet.canvas, -220, -180, 440, 360);
  };
})();
