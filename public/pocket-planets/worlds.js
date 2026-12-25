/* Each of the small theatres is drawn at a radius of 50. */
'use strict';
const Worlds = (() => {
  const { tau, sin, cos, gold, ink, linear, radial, paint, disk, oval, line, path, put, glow, star, bead } = Paint;
  const ivory = '#fff2c3',
    yellow = '#ffc75e',
    red = '#e54239',
    night = '#182138';
  const palettes = [
    ['#80ffff', '#19bdca', '#006391', '#073262', '#5cffff'],
    ['#ffcc6d', '#f76a3d', '#bc2852', '#5a163f', '#ff9577'],
    ['#e7ff88', '#8ada55', '#03997e', '#074c60', '#baf679'],
    ['#ffd9fc', '#ec77c0', '#a042a2', '#472567', '#ff99d7'],
    ['#d3c8ff', '#9977fa', '#5048c7', '#281656', '#b5a0ff'],
    ['#fff8a5', '#ffc746', '#de6822', '#822a3b', '#ffca60']
  ];
  function face(g, t, look, joy, style = 0) {
    const blink = sin(t * 1.72) > 0.991,
      closed = blink || (joy > 0 && style === 1);
    const dark = style === 2 ? '#592422' : '#19142d';
    for (const s of [-1, 1]) {
      put(g, s * 16.5, 0, s, 0, 1);
      glow(g, 6, 6, 12, '#ff4965', 0.7);
      oval(g, 6, 6, 6.6, 3.8, '#ff8380af');
      for (let j = 0; j < 3; j++) disk(g, 3 + j * 2.6, 5 + (j % 2), 1, '#ffe4b2c9');
      if (closed || (style === 2 && joy && s > 0)) {
        path(g, 'M-5 1 Q0 -5 5 1', null, dark, 2.7);
      } else {
        oval(g, 0, 0, 4.35, 5.9, dark);
        oval(g, 0.1, 2.9, 2.7, 1.8, '#814261');
        disk(g, -1.3 * s + look * s, -2, 1.75, '#fff');
        disk(g, 1.4 * s, 1.5, 0.75, ivory);
        if (style === 2) path(g, 'M3 -1 Q6 -2 6 -4 M3 1 Q7 1 8 -1', null, dark, 1.5);
      }
      g.restore();
    }
    if (joy) {
      if (style === 0) oval(g, 0, 5, 4.1, 5, dark);
      else {
        path(g, 'M-6 3 Q0 5 6 3 Q5 11 0 11 Q-5 11 -6 3Z', dark, dark, 1.4);
        oval(g, 0, 8.5, 3.5, 1.9, '#fe7770');
      }
    } else path(g, 'M-5 4 Q0 10 5 4', null, dark, 2.3);
  }

  function sun(g, x, y, r, t, party, look) {
    put(g, x, y, r / 50);
    const pulse = 1 + 0.025 * sin(t * 2.8) + party * 0.095;
    glow(g, 0, 0, 168 * pulse, '#ffa733', 0.38 + party * 0.27);
    g.scale(pulse, pulse);
    put(g, 0, 0, 1, t * 0.075 + party * 0.35);
    const sunray = linear(g, -10, -78, 9, -45, ['#fff9a7', '#ffa640', '#ff5625', '#8c251e']);
    for (let i = 0; i < 16; i++) {
      g.rotate(tau / 16);
      put(g, 0, 0, 1 + 0.11 * sin(t * 2 + i), 0, i % 2 ? 0.91 : 1 + 0.04 * cos(i + t));
      path(g, 'M-7 -50 Q-3 -57 0 -81 Q4 -61 8 -50 L0 -41Z', sunray, '#fdb857', 1.25);
      path(g, 'M-6 -50 L0 -76 V-53Z', '#ffde76');
      path(g, 'M0 -63 L3 -54 L0 -51 L-3 -54Z', '#aa3033');
      disk(g, 0, -84, 1.7, '#fff397');
      g.restore();
      put(g, 0, 0, 1, tau / 32);
      bead(g, 0, -58, 3.95, i % 2 ? '#ff6439' : '#12c3bc');
      g.restore();
    }
    g.restore();
    disk(g, 0, 0, 53.8, linear(g, -43, -43, 32, 31, gold), '#642a22', 1.3);
    disk(g, 0, 0, 49, '#b65122', '#fff3ad', 1.8);
    disk(
      g,
      0,
      0,
      46,
      radial(g, -12, -15, 66, ['#fff8a3', '#ffdd55', '#ffa633', '#fb6025', '#ac2021']),
      '#ffd369',
      1.75
    );
    path(g, 'M-39 -14 Q-27 -43 4 -40 Q-23 -36 -39 -14', '#fffde0a8');
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * tau - t * 0.1;
      disk(g, 50.9 * cos(a), 50.9 * sin(a), 1.25, ivory);
    }
    star(g, 0, -22, 9, '#fff9c9');
    put(g, look * 2, 3 + sin(t) * 1.5, 1.06);
    face(g, t + 0.4, look, party > 0.12, 2);
    g.restore();
    g.restore();
  }

  function flower(g, x, y, r, t, c) {
    put(g, x, y, r / 9, t);
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6);
      oval(g, 0, -5, 2.7, 5, c);
    }
    disk(g, 0, 0, 3.8, yellow, '#944331', 0.7);
    g.restore();
  }

  function rainbow(g, x, y, r, a) {
    put(g, x, y, r / 55, a);
    for (const c of ['#ff5169', '#ffb54b', '#ffef97', '#6cfabe', '#80ccff', '#eea2ff']) {
      g.beginPath();
      g.arc(0, 0, 55, Math.PI, tau);
      g.lineWidth = 5;
      g.strokeStyle = c;
      g.stroke();
      g.scale(0.915, 0.915);
    }
    g.restore();
  }
  function tower(g, t, act, n, spin, e) {
    const sweep = sin(t * 1.5 + act * 5),
      lit = Math.abs(sweep);
    put(g, -6, -87, sweep, 0, 1);
    const light = linear(g, 0, 0, 144, 0, ['#fffab7f8', '#ffe58270', '#ffd16900']);
    path(g, 'M0 -4 L146 -32 V16 L0 4Z', light);
    g.restore();
    if (e && n === 0) {
      // Split the beacon like a prism.
      put(g, -6, -86, e * 1.35, -0.18 + 0.46 * sin(t * 4));
      for (const hue of ['#ff7992', '#ffd35d', '#faffab', '#73ffdb', '#aca1ff']) {
        g.rotate(0.082);
        path(g, 'M0 -1 L140 -7 V7 L0 1Z', linear(g, 0, 0, 140, 0, [hue, hue + '30']));
        star(g, 119, 0, 6, ivory);
      }
      g.restore();
    }
    // Little cliff and the red-and-cream light.
    path(g, 'M-40 -26 L-28 -44 L-16 -48 L10 -47 L26 -28Z', '#1b5266', '#162d45', 1.4);
    path(g, 'M-32 -41 L-26 -48 L-4 -51 L12 -47 L17 -42 L7 -42 L-7 -44Z', '#86c956');
    path(g, 'M-40 -26 L-28 -44 L-16 -46 L-23 -29Z M-14 -39 L-10 -43 L-8 -31Z', '#388492');
    path(g, 'M-41 -27 Q-34 -21 -27 -28 Q-22 -22 -12 -27 Q-1 -22 5 -28 Q9 -21 19 -28', null, '#b4ffff', 2.2);
    put(g, -6, -46, 1, sin(t * 9) * act * 0.11);
    path(
      g,
      'M-11 0 L-7 -34 H7 L11 0Z',
      linear(g, -10, 0, 11, 0, ['#e2af6a', '#fffce4', '#fff4c2', '#cc8750']),
      ink,
      1.5
    );
    path(g, 'M-10 -7 L-9 -15 L8 -23 L9 -15Z M-8 -25 L-7 -33 H7 L7 -32Z', red);
    path(g, 'M-3 0 V-5 Q0 -9 3 -5 V0 M-7 -34 V-46 H7 V-34Z', night);
    path(g, 'M-5 -36 V-44 H5 V-36Z', '#ffffbd');
    line(g, [-10, -34, 10, -34], night, 3);
    line(g, [-10, -35, 10, -35], yellow, 1.1);
    path(g, 'M-10 -46 L0 -56 L10 -46Z', red, '#512137', 1);
    line(g, [0, -53, 0, -60], yellow, 1.6);
    disk(g, 0, -59, 2, yellow);
    glow(g, 0, -40, 24 + lit * 5, '#ffb835', 0.75);
    star(g, 0, -40, 8 + lit * 5, '#fffecd');
    g.restore();
    const jump = n === 1 ? e : 0;
    put(
      g,
      25 + sin(t * 0.7) * 8 + jump * 23,
      -36 + sin(t * 3) * 2 - jump * 47,
      0.88 + jump * 0.42,
      sin(t * 2) * 0.14 - jump * 0.35
    );
    path(g, 'M-15 -1 H14 L9 6 H-8Z', red, ink, 1.5);
    path(g, 'M0 -3 V-28 L-13 -4Z M3 -22 L12 -3 H3Z', ivory, '#ffbd5c', 0.8);
    line(g, [0, 0, 0, -30], night, 1.5);
    path(g, 'M0 -30 L9 -27 L0 -24Z', red);
    g.restore();
    if (n === 1 && e) {
      for (let j = 0; j < 8; j++) disk(g, 34 + sin(j * 3) * 9, -27 - e * j * 5, ((j % 3) + 1) * e, '#acffff');
    }
    for (let i = 0; i < 2 + (n === 2 ? Math.ceil(e * 6) : 0); i++) {
      put(
        g,
        22 + i * 12 + sin(t + i) * 7,
        -78 + i * 8 + sin(t * 3 + i) * 3 - 10 * i * e,
        0.78 + 0.5 * e,
        0,
        0.7 + sin(t * 6 + i) * 0.35
      );
      path(g, 'M-7 -3 Q-2 -4 0 1 Q1 -4 7 -5', null, ivory, 2);
      g.restore();
    }
  }

  function palm(g, x, y, s, t) {
    put(g, x, y, s, 0.12 * sin(t), Math.abs(s));
    path(g, 'M-3 1 Q-6 -13 1 -28 Q-2 -13 3 2Z', '#ad512d', '#5f2828', 1.3);
    path(
      g,
      'M0 -25 Q-15 -35 -18 -18 Q-10 -24 0 -25 Q-8 -14 -5 -9 Q0 -18 2 -24 Q11 -24 14 -16 Q14 -30 2 -27 Q8 -37 14 -35 Q5 -40 0 -29 Q-6 -40 -12 -35Z',
      '#23c799',
      '#164d53',
      1.2
    );
    line(g, [-10, -33, 1, -26, 10, -32], '#acf567', 1.7);
    g.restore();
  }

  function crater(g, t, act, n, spin, e) {
    if (e && n === 1) {
      for (let i = -2; i <= 2; i++) {
        const a = t * 3 + i * 1.4;
        put(g, 24 * i * e, -69 - e * (42 - 7 * i * i + sin(a) * 14), e * (1 + 0.1 * cos(a)), sin(a));
        path(g, 'M0 -18 Q-16 5 0 6 Q16 5 0 -18Z', '#ff6229', yellow, 1.3);
        disk(g, 0, 0, 3.3, '#fff78d');
        g.restore();
      }
    }
    if (e && n === 2) {
      for (let i = -2; i <= 2; i++) {
        const r = (31 - 7 * Math.abs(i)) * e;
        disk(
          g,
          i * 19 * e,
          -93 - 16 * e + 3 * i * i + sin(t * 7 + i) * 4,
          r,
          radial(g, i * 19 * e, -115 + 3 * i * i, r * 1.6, ['#fff3ed', '#ffb4db', '#ed7dcc'])
        );
      }
      put(g, 0, -90 - 16 * e, e * 0.64);
      face(g, t, 0, false);
      g.restore();
    }
    if (e && n === 0)
      for (let j = 0; j < 16; j++) {
        const a = (j * tau) / 16;
        star(
          g,
          68 * e * cos(a),
          -83 + 51 * e * sin(a),
          e * (8 + 3 * cos(t * 8 + j)),
          j % 2 ? ivory : '#ffd46a',
          t * 2
        );
      }
    palm(g, -31, -32, -0.82, t);
    palm(g, 35, -28, 0.96, t + 2);
    put(g, 0, -33, 1 + act * 0.09 * sin(t * 12), 0, 1 - act * 0.18 * sin(t * 12));
    path(
      g,
      'M-34 -4 Q-16 -18 -13 -40 H12 Q16 -13 32 -2 L10 8 L-15 6Z',
      linear(g, -25, -15, 20, 0, ['#ef6a33', '#ac3142', '#61234a', '#371835']),
      ink,
      1.6
    );
    path(g, 'M-25 -9 L-10 -32 L-14 -7 L-3 -12 L-5 -2Z M11 -26 L14 -3 L24 -7Z', '#e85a35');
    path(
      g,
      'M-14 -39 Q-9 -45 13 -40 L18 -25 Q13 -18 10 -30 Q9 -33 6 -32 C0 -32 6 -13 -1 -14 C-8 -14 0 -39 -11 -28 Q-20 -21 -14 -39Z',
      linear(g, 0, -42, 0, -12, ['#fff380', '#ff901f', '#fc3a2a']),
      '#ffbd5f',
      1.35
    );
    oval(g, 0, -40, 13, 3.6, '#ef4e25', '#ffc135', 1.8);
    glow(g, 0, -40, 30, '#ffb522', 0.75);
    for (let j = 0; j < 5 && !(n === 2 && e > 0.3); j++) {
      const a = (t * 0.61 + j * 0.2) % 1;
      g.save();
      g.globalAlpha *= 1 - a;
      disk(g, 10 * sin(3 * a) + 2 * cos(j), -43 - 42 * a, 4 + a * 9, n === 2 ? '#ffb1e6' : '#fff2c4');
      g.restore();
    }
    for (let i = -1; i <= 1 && !(n === 2 && e > 0.3); i++) {
      const a = (t * 1.3 + i * 0.3) % 1;
      disk(
        g,
        i * a * (22 + act * 25),
        -41 - 4 * a * (1 - a) * (12 + act * 37),
        2.6 * (1 - a * 0.65),
        '#fff186',
        '#ff6030',
        1
      );
    }
    g.restore();
  }

  function tree(g, x, y, s, t) {
    put(g, x, y, s, 0.08 * sin(t));
    line(g, [0, 2, 0, -17], '#6b3428', 3.3);
    path(
      g,
      'M0 -38 Q-19 -5 -1 -7 Q18 -5 0 -38Z',
      linear(g, -8, 0, 8, 0, ['#adf35e', '#1abd77', '#046757']),
      '#2d5a35',
      1
    );
    path(g, 'M0 -33 L0 -12 M-5 -22 L0 -16 L4 -21', null, '#d7f87188', 1);
    g.restore();
  }

  function mill(g, t, act, n, spin, e) {
    tree(g, -32, -33, 0.89, t);
    tree(g, 27, -37, 1.03, t + 2);
    tree(g, 37, -31, 0.66, t);
    put(g, -3, -37, 1);
    path(g, 'M-16 0 L-10 -39 H10 L16 0Z', linear(g, -15, 0, 13, 0, ['#e7a056', '#fff1ac', '#faad4d']), ink, 1.6);
    path(g, 'M-16 -37 Q-9 -56 0 -54 Q10 -55 16 -37Z', red, '#702536', 1.6);
    path(g, 'M-5 0 V-9 Q0 -16 5 -9 V0Z', '#853a30');
    put(g, 0, -36, 1 + e * 0.17, t * 0.86 + spin);
    for (let i = 0; i < 4; i++) {
      g.rotate(tau / 4);
      put(g, n === 0 ? e * 18 : 0, 0, 1);
      line(g, [0, 0, 36, 0], '#853b24', 3);
      path(g, 'M10 0 L12 -7 L38 -10 L36 0Z', ivory, '#cf8032', 1.2);
      for (let j = 15; j <= 35; j += 6) line(g, [j, 0, j + 1, -7], '#ce9058', 1);
      if (n === 0 && e) {
        path(g, 'M12 0 Q28 19 36 1', null, '#ff8480', 2);
        star(g, 38, 0, 12 * e, ivory, t * 2);
      }
      if (n === 1 && e) path(g, 'M35 -14 Q46 8 34 29', null, '#fff9c1', 1.8);
      g.restore();
    }
    bead(g, 0, 0, 5, '#ed4e29');
    g.restore();
    g.restore();
    if (e && n === 2)
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12 + t * 1.8;
        flower(g, 55 * cos(a) * e, -68 + 47 * sin(a) * e, 10 * e, t + j, j % 3 === 0 ? '#ff829c' : ivory);
      }
  }

  function mushroom(g, x, y, s, c) {
    put(g, x, y, s);
    path(g, 'M-12 0 L-8 -25 H8 L13 0Z', ivory, '#713253', 1.5);
    path(g, 'M-21 -23 C-16 -57 17 -54 22 -23 Q0 -17 -21 -23Z', c, '#782044', 1.5);
    disk(g, -8, -34, 4, ivory);
    disk(g, 8, -29, 3.8, ivory);
    disk(g, 5, -41, 2.1, ivory);
    path(g, 'M-4 0 V-9 Q0 -15 4 -9 V0Z', '#7a2c54');
    g.restore();
  }

  function burrow(g, t, act, n, spin, e) {
    mushroom(g, -12, -39, 1.08, '#fc3860');
    mushroom(g, 31, -31, 0.65, '#fe7f38');
    const hide = n === 0 ? e : 0,
      hop = n === 1 ? e * Math.abs(sin(9 * act)) : 0;
    const ears = n === 2 ? e : 0;
    if (hide) {
      put(g, 30, -47, hide, -0.1 + 0.2 * sin(t * 5));
      path(g, 'M-8 -17 Q-10 -25 0 -25 Q13 -22 5 -11 L-3 -1Z', '#ff8831', yellow, 1);
      path(g, 'M0 -23 Q-21 -31 -7 -35 L-1 -27 Q-4 -46 4 -39 L5 -27 Q21 -40 16 -29Z', '#72e777');
      g.restore();
    }
    put(
      g,
      15 - 45 * hop - 34 * hide,
      -52 - 5 * sin(t * 3) - 58 * hop - 36 * hide,
      1 + 0.47 * hop,
      0.13 * sin(t * 4) - hop * 0.46
    );
    if (hop) {
      oval(g, 0, 13, 8, 11, ivory);
      oval(g, 0, 14, 5, 6, '#ffb8a0');
      for (const s of [-1, 1]) {
        oval(g, s * 7, 21, 6, 3, ivory, null, 0, s * 0.45);
        oval(g, s * 10, 10, 6, 3, ivory, null, 0, -s * 0.43);
      }
    }
    for (const s of [-1, 1]) {
      put(g, s * 5, -5, 1, s * (0.15 + ears * (0.65 + 0.54 * cos(t * 9))), 1 + ears);
      oval(g, 0, -9, 4.4, 11, ivory);
      oval(g, 0, -10, 2.2, 7, '#ffb9b5');
      g.restore();
    }
    oval(g, 0, 1, 11, 10, ivory);
    disk(g, -5, -1, 1.5, ink);
    disk(g, 5, -1, 1.5, ink);
    disk(g, 0, 2, 1.5, red);
    g.restore();
  }

  function observatory(g, t, act, n, spin, e) {
    tree(g, -32, -33, 0.88, t);
    path(g, 'M-24 -38 V-61 H23 V-37Z', linear(g, -25, 0, 27, 0, gold), ink, 2);
    for (let i = -1; i <= 1; i++) oval(g, i * 15, -48, 3, 6, '#361c5b');
    path(g, 'M-25 -60 A25 23 0 0 1 25 -60Z', radial(g, -9, -79, 38, ['#b1b5ff', '#5941b9', '#35184c']), yellow, 2);
    path(g, 'M-8 -61 Q-8 -82 1 -82 Q12 -81 12 -61 M-28 -60 H28', null, yellow, 2);
    put(g, 6, -70, 1, -0.72 + 0.35 * sin(t * 1.4) - act * 0.4);
    path(g, 'M0 -6 H15 V-9 H43 V9 H15 V6 H0Z', linear(g, 0, -8, 0, 8, gold), ink, 1.6);
    if (e && n === 2) {
      const ext = e * (19 + 5 * sin(t * 6));
      line(g, [43, 0, 43 + ext, 0], yellow, 10);
      g.translate(ext, 0);
    }
    oval(g, 43, 0, 4, 10, '#61eeff', yellow, 2.5);
    glow(g, 43, 0, 22, '#95fffd', 0.55 + act * 0.35);
    star(g, 43, 0, 7, 'white');
    if (e && n === 2) {
      put(g, 50, 0, e);
      disk(g, 0, 0, 16, ivory, yellow, 2);
      disk(g, 3, -2, 10, '#4fc6cc', night, 1.3);
      disk(g, 4, -3, 6, ink);
      disk(g, 3, -6, 3, 'white');
      g.restore();
    }
    if (e && n === 1) {
      star(g, 54 + e * 16, -1, 27 * e, '#ffe16a', t * 2);
      star(g, 54 + e * 16, -1, 17 * e, ivory, -t * 2);
    }
    if (e && n === 0) {
      for (let j = 0; j < 6; j++) {
        const f = (t * 1.14 + j / 6) % 1;
        put(g, 43, 0, (1 - f * 0.56) * e, Math.sin(j * 5 + 4) * 0.87);
        line(g, [f * 99, 0, f * 88 - 8, 0], ivory, 1.9);
        star(g, f * 99, 0, 10, yellow, t);
        g.restore();
      }
    }
    g.restore();
  }

  function balloon(g, t, act, n, spin, e) {
    path(g, 'M-38 -32 Q-26 -45 -13 -40 Q-5 -54 9 -49 Q19 -54 29 -41 L38 -32Z', ivory);
    if (n === 2 && e) rainbow(g, 0, -52, e * 1.32, -0.1);
    if (n === 0 && e) {
      for (let j = -2; j <= 2; j++) {
        const b = t * 2 + j * 0.4;
        put(g, 34 * j * e, -69 - e * (36 + 14 * sin(b)), e * 0.16);
        sun(g, 0, 0, 50, b, 0, 0);
        g.restore();
      }
    }
    put(g, 5 * sin(t), -52 + 6 * cos(t * 1.8) - e * 22, 1 + 0.23 * e, 0.15 * sin(t * 2));
    line(g, [-10, -17, -5, 0, 5, 0, 10, -17], '#f4b77a', 1.45);
    if (n === 1 && e) {
      put(g, -6, -10, e);
      for (const s of [-1, 1]) disk(g, s * 6, -5, 3.8, '#a65026', yellow, 1);
      disk(g, 0, 0, 8, '#e68b39', '#642c26', 1);
      disk(g, 0, 2, 4, ivory);
      disk(g, 0, 1, 1.4, ink);
      disk(g, -3, -1, 1.25, ink);
      disk(g, 3, -1, 1.25, ink);
      oval(g, -10, 2, 3, 6, '#c67331', '#5a2c25', 0.8, -1 + 0.65 * sin(16 * t));
      g.restore();
    }
    path(g, 'M-8 -6 H8 L6 3 H-6Z', '#d26724', yellow, 1.6);
    path(g, 'M-8 -13 C-54 -64 54 -64 8 -13Z', red, '#ffc752', 1.4);
    path(g, 'M-6 -13 C-32 -64 32 -64 6 -13Z', ivory);
    path(g, 'M-2 -13 C-10 -64 10 -64 2 -13Z', '#ef4843');
    path(g, 'M-22 -33 Q-12 -20 0 -33 Q11 -20 22 -33 M-9 -13 H9', null, yellow, 2);
    g.restore();
  }

  // A miniature parade on the near side of each world. The inhabitants
  // follow a latitude, disappear round the back, then come out the other side.
  function walkers(g, p, t) {
    const { k, id, spin } = p;
    const a = t * 0.66 + id * 1.52 + spin * 0.7,
      depth = sin(a);
    if (depth <= 0) return;
    const x = -43 * cos(a),
      y = -28 + 3 * depth;
    const step = sin(t * 12);
    put(g, x, y, Math.sqrt(depth) * 0.79, x / 108, 0.68 + 0.13 * depth);
    oval(g, 0, 6, 11, 2.4, '#29143846');
    if (k === 0) {
      // A flying fish jumps out of the foamy band.
      put(g, 0, -13 * Math.max(0, sin(t * 4)), 1, -0.68 * cos(t * 4));
      path(g, 'M-6 0 L-14 -5 L-13 6Z', yellow, ink, 1);
      oval(g, 0, 0, 9, 6, '#ff9348', '#81334a', 1);
      path(g, 'M-2 -5 Q-5 0 -2 5', null, ivory, 3);
      disk(g, 4, -1, 1.8, ink);
      g.restore();
    } else if (k === 1) {
      for (const s of [-1, 1]) {
        put(g, 0, 0, s, 0, 1);
        line(g, [5, 3, 10, 5 + step * 2, 12, 8 + step * 2], ink, 1.5);
        line(g, [6, 1, 13, -4 - step * s * 3], red, 3);
        put(g, 13, -4 - step * s * 3, 1, 0.2 * step);
        path(g, 'M0 -1 L-3 -5 Q-8 3 0 4 Q7 1 4 -5Z', red, ink, 1.1);
        g.restore();
        g.restore();
      }
      oval(g, 0, 0, 9, 6, red, ink, 1.1);
      for (const s of [-1, 1]) {
        disk(g, s * 4, -5, 3, ivory);
        disk(g, s * 4, -5, 1.6, ink);
      }
      path(g, 'M-3 0 Q0 4 3 0', null, ink, 1.4);
    } else if (k === 2) {
      line(g, [-5, 1, -6 + step * 2, 6], ink, 2.4);
      line(g, [3, 6 - step * 2, 5, 0], ink, 2.4);
      put(g, 0, -2 - 2 * Math.abs(step), 1);
      for (let j = 0; j < 6; j++) disk(g, 6 * cos((j * tau) / 6), 3 * sin((j * tau) / 6), 5, ivory);
      oval(g, 8, -2, 5, 6, '#4e3241');
      oval(g, 3, -4, 4, 2, ink);
      disk(g, 10, -3, 1.25, ivory);
      g.restore();
    } else if (k === 3) {
      disk(g, 7, 0, 5, ink);
      disk(g, 9, -2, 1.5, ivory);
      put(g, -2, -1, 1, step * 0.2);
      oval(g, 0, 0, 9, 7, '#ff413a', ink, 1.5);
      disk(g, -4, 1, 2.5, ink);
      disk(g, 2, -3, 2, ink);
      disk(g, 4, 2, 1.7, ink);
      g.restore();
      line(g, [8, -4, 11, -8, 14, -9], ink, 1.5);
    } else if (k === 4) {
      put(g, 0, -6 + 4 * step, 1, 0.15 * step);
      disk(g, 0, -3, 7, '#91ffff', '#331063', 1.4);
      disk(g, -2, -5, 2, ivory);
      oval(g, 0, 1, 13, 4, '#ff9b2b', ink, 1.4);
      for (const i of [-1, 0, 1]) disk(g, 7 * i, 1, 1.6, i === 0 ? red : ivory);
      g.restore();
    } else {
      put(g, 0, step * 2, 1);
      oval(g, -2, 1, 9, 6, '#ffdf45', '#a24e27', 1);
      disk(g, 5, -4, 6, '#ffe45f', '#a24e27', 1);
      disk(g, 7, -6, 1.5, ink);
      oval(g, 11, -3, 4, 2, red);
      oval(g, -5, 1, 6, 3, ivory, null, 0, step * 0.45);
      g.restore();
    }
    g.restore();
  }

  function globe(g, k, t) {
    const [lit, day, dusk, shadow] = palettes[k];
    disk(g, 0, 0, 50.7, radial(g, -13, -23, 76, [lit, day, day, dusk, shadow]), ink, 2.5);
    g.save();
    g.beginPath();
    g.arc(0, 0, 50, 0, tau);
    g.clip();
    // Roll the painted bands along latitudes of the sphere. The marks
    // compress and disappear at the limb, like a transfer on porcelain.
    for (let j = 0; j < 4; j++) {
      const y = [-36, -23, 23, 33][j],
        len = [14, 20, 20, 14][j];
      for (let i = 0; i < len; i++) {
        const a = (t * 0.35 + (i * tau) / len + j) % tau,
          d = sin(a);
        if (d <= 0) continue;
        const x = Math.sqrt(2720 - y * y) * cos(a);
        put(g, x, y + d * 4 + (i % 2) * 2, 1.2 * d, -x / 92, 1);
        if (k === 0) {
          path(g, 'M-10 2 Q-4 5 0 -1 Q4 5 10 2 Q5 8 0 3 Q-4 7 -10 2', j % 2 ? '#b9fff7a8' : '#0287b8b0');
        } else if (k === 2 || k === 3) {
          path(g, 'M0 5 Q-12 4 -9 -6 Q0 -7 0 5 Q1 -6 9 -4 Q9 5 0 5Z', i % 2 ? '#08635479' : '#ddffbc7f');
        } else {
          path(g, 'M-10 4 L-2 -5 L8 3 L2 7Z', i % 2 ? '#59155c4f' : '#ffedb759');
        }
        if (i % 3 === 0) star(g, 0, 2, 4.3, ivory);
        g.restore();
      }
    }
    disk(g, 0, 0, 50, radial(g, -11, -13, 64, ['#25172e00', '#25172e00', '#34134207', '#2509387d']));
    path(g, 'M-46 -14 Q-41 -33 -23 -40 Q-36 -30 -46 -14', '#fffee192');
    path(g, 'M-48 12 Q0 54 48 12 M-44 24 Q0 58 44 24', null, '#ffdd8a87', 1.2);
    g.restore();
    disk(g, 0, 0, 49, null, linear(g, -28, -35, 27, 39, [ivory, day, dusk, '#ffa752']), 1.7);
    star(g, 0, 38, 5, yellow);
  }

  function moon(g, x, y, r, t) {
    put(g, x, y, r / 12, 0.15 * sin(t));
    disk(g, 0, 0, 12, radial(g, -3, -5, 17, ['#fffef9', '#fff1ad', '#ffa762', '#a45532']), '#63324a', 1.1);
    put(g, 0, 0, 0.32);
    face(g, t, 0, false);
    g.restore();
    star(g, -5, -7, 3, '#fff');
    g.restore();
  }

  function draw(g, p, t, look, party) {
    const { x, y, r, k, hits, spin } = p,
      a = t - p.hit,
      age = t - p.born;
    const act = Math.max(0, 1 - a / 2.2);
    const pop = age < 0.55 ? 1 - Math.exp(-age * 9) * cos(age * 10) : 1;
    const bob = sin(a * 16) * act * 0.11;
    const ring = Math.max(0, 1 - (t - p.blink) / 0.36);
    const s = (r / 50) * p.depth * Math.max(0.04, pop) * (1 + ring * 0.066);
    // Let a hitchhiker duck behind the planet on the far half of its orbit.
    let passenger;
    if (p.moon) {
      const elapsed = Math.max(0, t - (p.wave ?? -100));
      const hello = Math.max(0, 1 - elapsed / 1.82);
      const a = t * 1.9 + p.id + tau * (1 - hello * hello);
      const dx = cos(a) * 66 * s,
        dy = (24 + 35 * sin(a)) * s;
      const radius = (11 + 6 * hello) * s;
      p.passenger = { x: x + dx, y: y + dy, r: radius };
      passenger = () => moon(g, x + dx, y + dy, radius, t);
      if (sin(a) < 0) {
        passenger();
        passenger = null;
      }
    }
    put(g, x, y, s * (1 + bob), 0.062 * sin(t * 1.5 + p.id) + bob, s * (1 - bob));
    glow(g, 0, 0, 89, palettes[k][4], 0.26 + act * 0.28);
    disk(g, 3, 7, 50, '#0709275c');
    globe(g, k, t + p.id + spin);
    put(g, sin(t * 0.56 + p.id) * 5, 0, 1);
    const e = act ? Math.min(1, act * 3, (1 - act) * 6) : 0;
    [tower, crater, mill, burrow, observatory, balloon][k](g, t + p.id, act, hits % 3, spin, e);
    g.restore();
    walkers(g, p, t);
    put(g, look * 3, 1 + sin(t * 1.8 + p.id), 1);
    face(
      g,
      t + p.id,
      look,
      act > 0.22 || ring > 0.05 || t - p.hello < 1.6 || (party > 0.1 && sin(4 * t + p.id) > 0),
      act ? hits % 3 : ring > 0.05 ? 0 : t - p.hello < 1.6 ? 1 : 2
    );
    g.restore();
    const kept = t - p.prizeAt;
    if (kept < 12) {
      const open = Math.min(1, kept * 3, 12 - kept);
      g.save();
      g.globalAlpha *= open;
      if (p.prize === 0) {
        for (let i = 0; i < 5; i++) {
          const a = t + (i * tau) / 5;
          star(g, 56 * cos(a), 55 * sin(a), 8, ivory, a);
        }
      } else if (p.prize === 1) {
        disk(
          g,
          0,
          -18,
          76,
          radial(g, 0, -18, 76, ['#80faff00', '#80faff00', '#73d6fa20', '#fbc3fd4f']),
          '#dbffffb8',
          1.8
        );
        path(g, 'M-63 -56 Q-47 -83 -22 -87 M58 25 L61 22', null, '#ffffffaa', 4.4);
      } else {
        for (let i = 0; i < 6; i++) {
          const a = (i / 5 - 0.5) * 1.95;
          flower(g, 45 * sin(a), 42 * cos(a), 8, t + i, i % 2 ? ivory : '#ff83a6');
        }
      }
      g.restore();
    }
    g.restore();
    if (passenger) passenger();
  }
  return { draw, moon, sun, palettes, face, flower };
})();
