/* Lacquered metal, a star atlas under glass and a pair of rolling cloud banks. */
'use strict';
const Case = (() => {
  const { tau, sin, cos, seed, gold, linear, radial, paint, disk, oval, line, path, put, glow, star, bead } =
    Paint;

  function silk(g, w, h, rand) {
    // Layer differently sized pools of pigment along a diagonal. A little
    // mottling on a small underpainting breaks up the perfectly round edges.
    const texture = document.createElement('canvas');
    const tw = (texture.width = 260),
      th = (texture.height = 164);
    const c = texture.getContext('2d');
    const data = c.createImageData(tw, th);
    const field = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
    function noise(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y),
        p = (i & 255) + ((j & 255) << 8);
      let u = x - i,
        v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      return (
        (field[p] * (1 - u) + field[(p + 1) & 65535] * u) * (1 - v) +
        (field[(p + 256) & 65535] * (1 - u) + field[(p + 257) & 65535] * u) * v
      );
    }
    for (let j = 0; j < th; j++)
      for (let i = 0; i < tw; i++) {
        const x = i / tw,
          y = j / th,
          k = (j * tw + i) * 4;
        const n =
          noise(x * 6, y * 6) +
          noise(x * 15, y * 14) * 0.48 +
          noise(x * 40, y * 36) * 0.26 +
          noise(x * 120, y * 90) * 0.14;
        const z = y - 0.77 + 0.55 * x + 0.055 * sin(x * 9) + 0.125 * n;
        const band = Math.exp(-z * z * 24) * (1 + n * 0.95);
        const bloom = Math.exp(-z * z * 158) * (n + 0.56);
        const blue = 0.5 + 0.5 * cos(x * 8 - 1);
        const violet = Math.exp(-((x - 0.72) ** 2 + (y - 0.7) ** 2) * 7);
        const shade = Math.max(0, 1.1 - 1.6 * ((x - 0.5) ** 2 + (y - 0.5) ** 2));
        data.data[k] = 6 + shade * (10 + 20 * violet + band * (33 - 29 * blue) + bloom * 26 + n * 11);
        data.data[k + 1] = 12 + shade * (22 + band * (19 + 36 * blue) + bloom * 31 + n * 18);
        data.data[k + 2] = 30 + shade * (39 + band * 51 + violet * 35 + bloom * 33 + n * 22);
        data.data[k + 3] = 255;
      }
    c.putImageData(data, 0, 0);
    g.drawImage(texture, 0, 0, w, h);
  }

  function atlas(g, w, h, u) {
    const rand = seed(52413);
    silk(g, w, h, rand);
    // Graduations under the moving mechanism.
    put(g, w * 0.5, h * 0.515, u);
    for (const radius of [108, 113, 184, 239, 243, 326, 414]) disk(g, 0, 0, radius, null, '#f1bb7630', 0.85);
    for (let i = 0; i < 128; i++) {
      g.rotate(tau / 128);
      line(g, [0, -239, 0, -(i % 8 ? 235 : 228)], '#ffd7984f', 0.75);
      if (!(i % 8)) star(g, 0, -222, 3.8, '#ffc7839c');
    }
    g.restore();
    for (let i = 0; i < Math.min(14000, (w * h) / 75); i++) {
      const x = rand() * w,
        y = rand() * h;
      const cloud = Math.abs(y / h - 0.77 + (0.55 * x) / w + 0.055 * sin((x / w) * 9));
      const bright = rand() ** 7;
      g.globalAlpha = (cloud < 0.16 ? 0.77 : 0.51) * (0.17 + 0.83 * rand());
      g.fillStyle = rand() < 0.52 ? '#fff5b6' : '#b3e5ff';
      const size = (0.38 + 1.4 * bright) * Math.sqrt(u);
      g.fillRect(x, y, size, size);
    }
    g.globalAlpha = 1;
    const stars = [];
    for (let i = 0; i < Math.max(46, (w * h) / 11500); i++) {
      const x = w * (0.04 + rand() * 0.92),
        y = h * (0.055 + rand() * 0.89);
      const c = ['#ffdc84', '#fff2bc', '#77efff', '#ffb9cf'][i % 4];
      const r = (0.95 + rand() ** 3 * 3.1) * Math.sqrt(u);
      glow(g, x, y, r * 5, c, 0.38);
      disk(g, x, y, r * 0.48, c);
      if (r > 1.8 * Math.sqrt(u)) stars.push({ x, y, r: r * 2.7, c, i });
    }
    // A swan and a tiny kite.
    const signs = [
      [
        [0.081, 0.31],
        [0.123, 0.266],
        [0.18, 0.282],
        [0.237, 0.24],
        [0.201, 0.196],
        [0.18, 0.282],
        [0.165, 0.333]
      ],
      [
        [0.782, 0.687],
        [0.82, 0.748],
        [0.862, 0.681],
        [0.828, 0.623],
        [0.782, 0.687],
        [0.75, 0.727],
        [0.708, 0.733]
      ]
    ];
    for (const sign of signs) {
      line(
        g,
        sign.flatMap(([x, y]) => [x * w, y * h]),
        '#ffc98b75',
        0.95 * u
      );
      sign.forEach(([a, b], i) => {
        const x = a * w,
          y = b * h;
        disk(g, x, y, 2 * u, '#ffe8a0');
        if (i % 3 === 0) {
          glow(g, x, y, 17 * u, '#ffb457', 0.48);
          stars.push({ x, y, r: 8 * u, c: '#fff3ae', i });
        }
      });
    }
    return stars;
  }

  function clouds(g, w, h, u) {
    // Silhouettes in three planes. The curls are picked out in gold leaf.
    for (const side of [1, -1]) {
      const s = Math.min(w / 955, h / 632) * 1.12;
      put(g, side > 0 ? 0 : w, h, side * s, 0, s);
      for (let j = 0; j < 3; j++) {
        const rand = seed(104 + j * 20 + side);
        put(g, 0, (j - 1) * 39 + (side < 0 ? -19 : 0), 1);
        const cols = [
          ['#745397', '#33265c', '#181c40'],
          ['#356997', '#193c66', '#142448'],
          ['#2a9ba7', '#125470', '#0c294d']
        ][j];
        const gradient = linear(g, 0, -1.02, 0.08, 0.91, cols);
        const lit = ['#edabb79c', '#ffca897e', '#ffdb91ba'][j];
        let x = 0;
        while (x < 395) {
          const y = -110 + x * 0.4 + rand() * 33,
            r = 34 + rand() * 40;
          put(g, x, y, r, 0, r * (0.66 + rand() * 0.36));
          const curl =
            'M-1 1.7 V0 C-1 -1.14 .53 -1.54 .95 -.51 C1.14 -.08 .78 .4 .3 .31 C-.24 .21 -.17 -.53 .27 -.49 Q.6 -.49 .5 -.2';
          path(g, 'M-1 3 V0 C-1 -1.14 .53 -1.54 .95 -.51 Q1.7 -.66 1.9 .53 V3Z', gradient);
          path(g, curl, null, lit, 1.25 / r);
          path(
            g,
            'M-.88 -.11 C-.75 -.86 .1 -1.13 .6 -.78 M-.76 -.12 Q-.56 -.69 -.12 -.73',
            null,
            '#b4ecff3b',
            1 / r
          );
          g.restore();
          x += r * (0.94 + rand() * 0.61);
        }
        g.restore();
      }
      g.restore();
    }
    g.fillStyle = linear(g, 0, h * 0.88, 0, h, ['#13254a00', '#060e23c9']);
    g.fillRect(0, h * 0.88, w, h * 0.12);
  }

  function filigree(g) {
    const brass = linear(g, 0, 0, 87, 68, gold);
    const leaf = 'M0 94 L0 22 Q0 0 22 0 L94 0 Q87 5 78 6 C46 8 45 38 24 24 C38 45 8 46 6 78 Q5 87 0 94Z';
    path(g, leaf, '#371d1c', '#331120', 5);
    path(g, leaf, linear(g, 7, 5, 29, 25, ['#783a25', '#ae6231', '#56261d']), brass, 2.1);
    for (let i = 0; i < 2; i++) {
      path(
        g,
        'M22 20 C41 37 29 3 55 6 C66 7 63 17 58 16 C54 16 53 11 57 11 M33 20 Q47 7 49 15 Q49 21 41 16 M12 16 Q19 2 34 8',
        null,
        brass,
        1.7
      );
      path(g, 'M64 9 Q82 9 89 3 Q80 17 64 9 M95 5 Q110 1 124 6 Q107 12 95 5', brass);
      g.transform(0, 1, 1, 0, 0, 0);
    }
    bead(g, 17, 17, 9, '#16d5c9');
  }

  function rim(g, w, h, u) {
    const s = Math.max(0.56, Math.min(1.45, u));
    g.lineJoin = g.lineCap = 'round';
    const border = (inset, r, thick, c) => {
      g.beginPath();
      g.roundRect(inset * s, inset * s, w - 2 * inset * s, h - 2 * inset * s, r * s);
      g.lineWidth = thick * s;
      g.strokeStyle = c;
      g.stroke();
    };
    g.fillStyle = '#271620';
    g.beginPath();
    g.rect(0, 0, w, h);
    g.roundRect(11 * s, 11 * s, w - 22 * s, h - 22 * s, 47 * s);
    g.fill('evenodd');
    const edge = linear(g, 0, 0, w, h, gold);
    border(14, 47, 8, '#180f1b');
    border(14, 47, 3, edge);
    border(19, 43, 1, '#ffde8eaa');
    border(6, 49, 9, linear(g, 0, h, w, 0, gold));
    border(8, 49, 3, '#562b20aa');
    border(2, 54, 1.7, '#ffdf89');
    for (let i = 0; i < 4; i++) {
      put(g, i % 2 ? w : 0, i > 1 ? h : 0, i % 2 ? -s : s, 0, i > 1 ? -s : s);
      filigree(g);
      g.restore();
    }
    for (const side of [1, -1]) {
      put(g, side > 0 ? 11 * s : w - 11 * s, h * 0.5, s * side, 0, s);
      path(
        g,
        'M-10 -52 Q-2 -54 5 -34 L7 -22 Q16 -13 16 0 Q16 13 7 22 L5 34 Q-2 54 -10 52Z',
        linear(g, -11, 0, 15, 0, gold),
        '#34161d',
        1.6
      );
      for (let i = -5; i <= 5; i++) line(g, [-10, i * 4, 7, i * 4], '#5f301da8', 1.4);
      bead(g, 6, 0, 8, '#d72c49');
      g.restore();
    }
    for (const top of [true, false]) {
      put(g, w * 0.5, top ? 11 * s : h - 11 * s, s, 0, top ? s : -s);
      for (const side of [-1, 1]) {
        put(g, 0, 0, side, 0, 1);
        path(g, 'M0 3 H168 Q134 5 122 17 Q109 30 88 30 H0', '#0c2036');
        path(g, 'M0 30 H88 Q109 30 122 17 Q134 5 168 3 M104 33 Q126 27 134 16 Q140 10 151 10', null, edge, 2);
        star(g, 103, 16, 6.6, '#ffe599');
        g.restore();
      }
      g.restore();
    }
  }
  // A pair of pendants on either side of the name plate. Let a swipe
  // strum the strings as well as a tap on the weight.
  function hang(w, h, u) {
    if (h < 450 || (h < w && w < 680)) return [];
    const size = Math.max(0.78, u);
    const tall = h > w * 1.25;
    const spread = tall ? [0.237, 0.088] : [0.246, 0.173];
    return Array.from({ length: 4 }, (_, i) => {
      const j = i < 2 ? i : 3 - i,
        dir = i < 2 ? -1 : 1;
      const x = w * (0.5 + dir * spread[j]);
      const length = (tall ? [0.166, 0.119] : [0.112, 0.082])[j] * h;
      return { i, x, y: length, base: x, length, size, hit: -10, tilt: dir };
    });
  }
  function chime(g, b, t, party) {
    const { size, i, length } = b;
    const dt = t - b.hit;
    const wave =
      sin(t * (1.3 + i * 0.06) + i) * (0.058 + party * 0.12) + sin(6 * dt) * Math.exp(-1.6 * dt) * b.tilt * 0.54;
    const lit = Math.max(0, 1 - dt / 1.72);
    b.x = b.base - Math.sin(wave) * length;
    b.y = length * Math.cos(wave);
    put(g, b.base, 0, size, wave);
    const drop = length / size;
    const c = ['#ff9369', '#2be4d3', '#ff91b6', '#fbc74a'][i];
    line(g, [0, 0, 0, drop], '#ffda88a3', 0.96);
    for (let n = 0; n < 3; n++) disk(g, 0, drop - 16 - n * 5, n === 1 ? 1.9 : 1.24, '#ffe297');
    g.translate(0, drop);
    glow(g, 0, 0, 25 + 23 * lit, c, 0.31 + 0.53 * lit);
    const brass = linear(g, -9, -11, 11, 11, gold);
    if (i === 1 || i === 2) {
      path(g, 'M0 -15 Q3 -6 9 0 Q3 7 0 15 Q-4 6 -9 0 Q-3 -6 0 -15Z', brass, '#ffe69a', 0.91);
      path(g, 'M0 -9 L5 0 L0 10 L-5 0Z', c);
      path(g, 'M0 -9 L-5 0 L0 10Z', '#fff7cc96');
    } else {
      path(g, 'M0 -16 L4 -4 L13 0 L4 4 L0 16 L-4 4 L-13 0 L-4 -4Z', brass, '#ffd989', 0.8);
      bead(g, 0, 0, 4.7, c);
    }
    if (lit) star(g, 0, 0, 13 * lit, '#fffadb', 2 * t);
    g.restore();
  }

  return { atlas, clouds, rim, hang, chime };
})();
