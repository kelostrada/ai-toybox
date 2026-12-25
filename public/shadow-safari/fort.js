/* The stage is painted once per resize, with a second layer over the light.
   All the broad folds and the tiny threads share the same picture space. */
(() => {
  'use strict';
  const { pen, paper, PI, sin, cos, min, seed, mix, bounce } = Fort;
  function weave(c, w, h, amount) {
    const p = paper(192, 192),
      img = p.createImageData(192, 192),
      rand = seed(721);
    for (let i = 0; i < 192 ** 2; i++) {
      const x = i % 192,
        y = (i / 192) | 0;
      const v = (rand() + rand() - 1) * 0.84 + sin(x * PI * 0.5) * 0.24 + cos(y * PI * 0.5) * 0.21 + sin((x + y) * PI * 0.25) * 0.09;
      img.data.set(v > 0 ? [255, 235, 195, v * amount] : [25, 6, 40, -v * amount], i * 4);
    }
    p.putImageData(img, 0, 0);
    c.fillStyle = c.createPattern(p.canvas, 'repeat');
    c.fillRect(0, 0, w, h);
  }
  Fort.scenery = (L) => {
    const { W, H, d, base, small, top } = L;
    const back = paper(W * d, H * d),
      front = paper(W * d, H * d);
    const rand = seed(19),
      bulbs = [],
      cords = [];
    for (const c of [back, front]) c.scale(d, d);
    {
      const { c, glow, line, path, ramp, place, end, oval, star } = pen(back);
      c.fillStyle = ramp(0, 0, 0, base, '#3b1a3c', '#984359', '#d27352', '#ef9956', '#844252');
      c.fillRect(0, 0, W, H);
      glow(W * 0.5, base * 0.57, W * 0.53, H * 0.58, '#ffdc86', '#ffc568cc', '#f3954b6b', '#ff945000');
      for (let i = 0; i < 36; i++) {
        const x = rand() * W,
          a = (x - W / 2) * 0.18,
          w = 8 + 80 * rand();
        const p =
          'M0 0 L' +
          w +
          ' 0 Q' +
          w * 0.23 +
          ' ' +
          base * 0.4 +
          ' ' +
          (w + a) +
          ' ' +
          base +
          ' L' +
          (a - 7) +
          ' ' +
          base +
          ' Q-14 ' +
          base * 0.42 +
          ' 0 0';
        place(x, 0);
        c.globalAlpha = 0.12 + rand() * 0.21;
        path(p, ramp(-w * 0.1, 0, w, 0, '#4e1b4a00', '#6323444d', '#ffcd7040', '#ffde9800'));
        end();
      }
      // A patched sheet pinned at the top. Side panels meet in loose seams.
      for (let side of [-1, 1]) {
        place(side === 1 ? 0 : W, 0, 0, side, 1);
        const seam = 'M' + W * 0.25 + ' 0 Q' + W * 0.147 + ' ' + base * 0.63 + ' ' + W * 0.213 + ' ' + base;
        line(seam, '#53203526', 12);
        line(seam, '#ffeb9c4a', 6);
        c.setLineDash([6, 7]);
        line(seam, '#6e294459', 2);
        end();
      }
      // Two washes of leafy hills behind the screen.
      function frond(x, y, s, a, col) {
        place(x, y, a, s);
        line('M0 0 Q-7 -91 18 -159', col, 3);
        for (let i = 0; i < 7; i++)
          for (let j of [-1, 1]) {
            const v = i * 19;
            place(v * v * 0.00053 + (i - 3), -19 - v, 0.7 - i * 0.045, j * (1 - i * 0.083), 1);
            path('M-3 2 Q7 -44 43 -48 Q39 -14 -3 2', col);
            end();
          }
        end();
      }
      for (let layer = 0; layer < 2; layer++) {
        const color = layer ? '#5c294066' : '#9a404557';
        for (let j = 0; j < 20; j++) {
          const x = W * rand(),
            s = 0.14 + (0.36 + rand() * 0.78) * (Math.abs(x / W - 0.5) * 1.8) ** 1.5;
          frond(x, base - 3, s * (small ? 1.6 : 1), rand() * 1.5 - 0.75, color);
        }
        path(
          'M0 ' + (base - 90 + layer * 31) + ' Q' + W * 0.48 + ' ' + (base + 77) + ' ' + W + ' ' + (base - 126 + layer * 49) + ' v200 H0Z',
          color
        );
      }
      for (let i = 0; i < 92; i++) {
        const x = rand() * W,
          y = base * (0.14 + 0.88 * rand());
        if (i % 5) oval(x, y, 1.8, 1.8, '#ffe8985c');
        else star(x, y, rand() * 6 + 3, '#ffde8575', 4, 0.06, 0.24);
      }
      glow(W * 0.5, base * 0.52, W * 0.66, base * 0.68, '#52163000', '#52163000', '#41143c39', '#190d33bd');
      weave(c, W, H, 40);
    }
    const { c, glow, path, line, ramp, radial, star, place, end } = pen(front);
    function stitch(p, col, weight = 1.5, dash = 6, space = 5) {
      c.setLineDash([dash, space]);
      line(p, col, weight);
      c.setLineDash([]);
    }
    function pattern(x, y, w, h, sc) {
      for (let i = 0; i < 92; i++) {
        const X = x + rand() * w,
          Y = y + rand() * h;
        if (i % 4) star(X, Y, (3 + rand() * 8) * sc, i % 3 ? '#eda75d99' : '#87bac59c', i % 2 ? 5 : 4, rand(), 0.43);
        else {
          place(X, Y, rand() - 0.5, sc);
          path('M8 -11 C-17 -12 -8 19 13 6 C2 24 -21 12 -16 -4 Q-11 -18 8 -11', '#fcc367a1');
          end();
        }
      }
    }
    function pillow(x, y, a, s, dark) {
      place(x, y, a, s);
      const shape =
        'M-127 -93 Q-132 -114 -104 -101 C-62 -85 66 -116 116 -88 Q144 -109 125 -69 Q156 3 114 87 Q132 102 101 91 Q42 112 -114 91 Q-149 100 -128 65 Q-151 -24 -127 -93';
      c.shadowColor = '#210e37af';
      c.shadowBlur = 24 * d;
      c.shadowOffsetY = 9 * d;
      path(
        shape,
        radial(65, -95, 226, ...(dark ? ['#6ec0ad', '#2e7990', '#18345b', '#140e34'] : ['#ffc281', '#da6358', '#953759', '#422042']))
      );
      c.shadowColor = 'transparent';
      c.save();
      c.clip(new Path2D(shape));
      for (let i = -6; i <= 6; i++) {
        const l = 'M' + i * 38 + ' -100 q-20 100 0 200';
        line(l, dark ? '#1e193c63' : '#ffb96a57', 14);
        if (dark) stitch(l, '#ffc87a9f', 2);
        else line('M-144 ' + i * 38 + ' q152 -23 300 0', '#9c375450', 13);
      }
      c.restore();
      line(shape, dark ? '#3e94a0' : '#ff9b62', 5);
      stitch(shape, '#ffecaa8f', 1.8);
      end();
    }
    // Deep velvet wings. Parallel cuts converge on the tiebacks.
    for (let side of [1, -1]) {
      place(side === 1 ? 0 : W, 0, 0, side, 1);
      const w = min(W * 0.215, 312),
        y = base * 0.692;
      cords.push({ x: side === 1 ? w * 0.29 : W - w * 0.29, y, side, w });
      c.save();
      c.scale(w / 250, base / 570);
      const wing = 'M-15 -25 H305 C199 55 193 244 88 390 Q106 491 193 611 H-18Z';
      c.shadowColor = '#25102be0';
      c.shadowBlur = d * 27;
      c.shadowOffsetX = side * d * 11;
      path(wing, ramp(0, 0, 240, 40, '#11102b', '#243769', '#303564', '#132144', '#392149'));
      c.shadowColor = 'transparent';
      c.shadowOffsetX = 0;
      c.clip(new Path2D(wing));
      for (let i = 0; i < 5; i++) {
        const x = 8 + i * 59,
          b = 14 + i * 18;
        const fold = 'M' + x + ' -12 Q' + (x + 2) + ' 235 ' + b + ' 383 Q' + (b + 10) + ' 554 ' + (x - 14) + ' 615';
        line(fold, '#070e2c70', 40);
        line(fold, '#161335b0', 18);
        c.translate(10, 0);
        line(fold, '#57588947', 13);
      }
      c.translate(-50, 0);
      pattern(-6, 0, 255, 620, 0.88);
      const hem = 'M290 -25 C190 55 184 244 79 390 Q97 491 184 611';
      line(hem, '#57294b', 19);
      line(hem, '#cd6b4e', 9);
      stitch(hem, '#ffe398', 2.4, 8, 7);
      c.restore();
      end();
    }
    const size = min(1.16, W / 1150 + 0.22);
    pillow(W * 0.06, base + 7, 0.31, size, false);
    pillow(W * 0.94, base, -0.32, size, true);
    pillow(-18, base + 61, -0.14, size, true);
    pillow(W + 4, base + 61, 0.12, size, false);
    // Quilt underneath the objects.
    const floor =
      'M0 ' +
      (base - 6) +
      ' Q' +
      0.12 * W +
      ' ' +
      (base - 23) +
      ' ' +
      0.25 * W +
      ' ' +
      base +
      ' T' +
      0.55 * W +
      ' ' +
      (base - 3) +
      ' T' +
      W +
      ' ' +
      (base - 11) +
      ' L' +
      W +
      ' ' +
      H +
      ' H0 Z';
    path(floor, ramp(0, base - 26, 0, H, '#a95154', '#603052', '#331f49', '#211b40', '#12122f'), '#e68c60', 3);
    c.save();
    c.clip(new Path2D(floor));
    for (let i = 0; i < 20; i++) {
      const x = W * rand(),
        y = base + rand() * (H - base);
      glow(x, y, rand() * 230 + 75, rand() * 25 + 6, i % 2 ? '#f8996645' : '#0a0a2973', '#40103700');
    }
    for (let i = -6; i <= 6; i++) {
      const x = W * (0.5 + i * 0.166);
      const f = 'M' + mix(W / 2, x, 0.55) + ' ' + base + ' Q' + x + ' ' + H * 0.87 + ' ' + mix(W / 2, x, 1.4) + ' ' + H;
      line(f, '#17133463', 6);
      stitch(f, '#ed9a765c', 1.4);
    }
    for (let i = 0; i < 4; i++) {
      const y = mix(base, H, 0.21 + i * 0.23);
      stitch('M-20 ' + (y - 10) + ' Q' + W * 0.5 + ' ' + (y + 24) + ' ' + (W + 20) + ' ' + (y - 18), '#ffa75e48', 2, 9, 7);
    }
    c.restore();
    const arc = (x) => top * (0.43 + 0.58 * sin(x * PI) + 0.17 * sin(3 * PI * x));
    let canopy = 'M-26 -45 L-26 12';
    for (let i = 0; i <= 120; i++) canopy += ' L' + (W * i) / 120 + ' ' + arc(i / 120);
    canopy += ' L' + (W + 26) + ' 12 V-45Z';
    c.shadowColor = '#210d32dc';
    c.shadowBlur = d * 27;
    c.shadowOffsetY = 12 * d;
    path(canopy, ramp(0, 0, 0, top, '#0d0e25', '#131b3c', '#33366c', '#414372'));
    c.shadowColor = 'transparent';
    c.shadowOffsetY = 0;
    c.save();
    c.clip(new Path2D(canopy));
    for (let i = 0; i < 14; i++) {
      const x = W * (i / 12 - 0.05);
      path('M' + x + ' -5 q80 56 184 40 q-110 43 -205 -14Z', '#0608253b');
    }
    pattern(0, -12, W, top, 0.9);
    line(canopy, '#170f32', 23);
    line(canopy, '#44919a', 15);
    stitch(canopy, '#ffcb71', 4);
    c.restore();
    // A continuous cord, with scallops and a row of felt pennants.
    const string = (x) => arc(x) + top * 0.16 + 10 * sin(5 * PI * x);
    let rope = 'M0 ' + string(0);
    for (let i = 0; i <= 140; i++) rope += ' L' + (W * i) / 140 + ' ' + string(i / 140);
    line(rope, '#281632', 6);
    line(rope, '#bd704e', 3);
    stitch(rope, '#ffcb76', 1.8, 4, 6);
    const count = small ? 8 : 14;
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      bulbs.push({ x: f * W, y: string(f), r: i % 3 === 0 ? 1.18 : 0.93, hit: -20 });
      if (i % 2 === 0 && i !== 0 && i !== count - 1) {
        const a = (i + 1) / count;
        place(W * a, string(a), 0.24 * cos(a * PI * 3), min(0.96, W / count / 81));
        const flag = 'M-23 -1 L22 -1 Q23 18 2 50 Q-19 28 -23 -1';
        path(flag, ['#e26758', '#2a9896', '#914064'][(i / 2) % 3], '#592846', 2);
        stitch('M-16 5 L2 41 L17 5', '#ffe09eab', 1.7, 4, 4);
        star(0, 15, 7, '#ffdb85', 5, 0.1);
        end();
      }
    }
    c.globalCompositeOperation = 'source-atop';
    weave(c, W, H, 40);
    c.globalCompositeOperation = 'source-over';
    return { back: back.canvas, front: front.canvas, bulbs, cords };
  };
  Fort.trim = (p, scene, t, dance) => {
    const { c, line, oval, path, box, ramp, radial, place, end, glow, star } = p;
    scene.bulbs.forEach(({ x, y, r, hit, wave = -12 }, i) => {
      const w = bounce(t - hit, 15, 2.1) + bounce(t - wave, 15, 2.1);
      place(x, y, 0.1 * sin(t * 1.1 + i) + 0.76 * w, r);
      box(-6, -3, 12, 12, 3, '#562d3c');
      box(-5, 5, 10, 3, 1, '#ffb03d');
      const s = 1 + sin(t * 3 + i * 8) * 0.1 + Math.abs(w) * 0.9 + (dance ? 0.3 * sin(t * 9 + i) : 0);
      glow(0, 19, s * 64, s * 66, '#ffdd71ff', '#ff872277', '#ff69111c', '#ff701500');
      oval(0, 19, 7 * s, 11 * s, radial(-1, 15, 14, '#fff', '#fffeac', '#ffb332'));
      if (t > wave && t - wave < 2) star(0, 19, 23 * Math.abs(sin((t - wave) * PI)), ['#f98768', '#82fff2', '#fff8a4'][i % 3], 5, t * 4);
      oval(-2, 17, 2, 6, '#fffcea');
      end();
    });
    for (const cord of scene.cords) {
      const { x, y, side, w, hit = -22 } = cord;
      place(x, y, 0, side, 1);
      for (let j = 0; j < 3; j++) {
        const d = 'M-' + w * 0.34 + ' ' + (-29 + j * 8) + ' Q-1 ' + (8 + j * 7) + ' ' + w * 0.08 + ' ' + (-10 + j * 7);
        line(d, '#7f3941', 10);
        line(d, '#dd843f', 8);
        c.setLineDash([5, 6]);
        line(d, '#ffdc7f', 4);
        c.setLineDash([]);
      }
      const sway = sin(1.42 * t + side) * 0.07 + bounce(t - hit, 10, 1.58) * 1.03;
      place(0, 0, sway);
      line('M0 0 Q28 32 10 69', '#f9b555', 5);
      oval(10, 65, 13, 14, radial(4, 58, 22, '#fff093', '#ffb34e', '#9b3640'));
      path('M4 75 L16 75 Q31 104 31 130 Q9 138 -9 130 Q-9 95 4 75', ramp(-11, 0, 31, 0, '#832342', '#e85343', '#ff9852', '#9e2943'));
      for (let j = -3; j <= 3; j++) line('M' + (10 + j * 1.2) + ' 77 Q' + (11 + j * 5) + ' 98 ' + (10 + j * 6) + ' 131', '#ffbf6a8c', 2);
      box(1, 74, 18, 8, 2, '#ffc056');
      end();
      star(0, 0, 22, '#84303c', 5, 0.3, 0.62);
      star(0, -3, 20, '#ffc458', 5, 0.3, 0.62, '#ffe491', 2);
      end();
    }
  };
})();
