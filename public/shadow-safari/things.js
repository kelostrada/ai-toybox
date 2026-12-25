/* Painted foreground pieces. Object space is roughly 170 by 120. */
(() => {
  'use strict';
  const { pen, cos, paper } = Fort;
  const gold = '#ffdc79',
    bright = '#fff0b4',
    rim = '#351934';
  function paint(p, id) {
    const { c, path, line, oval, star, place, end, box, ramp, radial } = p;
    const metal = ramp(-58, -42, 63, 38, '#f3a347', '#fffed6', '#eab562', '#a85831', '#fff9b8');
    if (id === 0) {
      place(0, 0, -0.17);
      const jade = ramp(-5, -41, -3, 26, '#bcf7d0', '#31bfaf', '#158b91', '#056478');
      for (let j = 0; j < 2; j++) {
        const col = j === 0 ? '#142d4a' : jade;
        for (let i = 0; i < 15; i++) {
          const x = i * 10.6 - 74;
          place(x, 7 - j * 4);
          path('M-4 18 L-2 -38 Q0 -46 2 -38 L4 18Z', col, '#083850', 1.4);
          if (j) line('M-1 -36 l-1 48', '#aff2ca', 1.4);
          end();
        }
        box(-86, 12 - j * 4, 172, 26, 12, col, rim, 1.8);
      }
      box(-83, 9, 166, 19, 9, ramp(0, 9, 0, 29, '#9bffcc', '#39ceaf', '#238694'));
      line('M-77 12 h126', '#fffebfba', 2);
      for (let i = -1; i < 2; i++) star(i * 17, 20, i === 0 ? 8 : 4, gold, 4, 0, 0.4);
      oval(71, 20, 7, 7, '#054865', 0, '#59d9b4', 2);
      end();
    }
    if (id === 1) {
      place(-6, 12, 0.32, 1.09);
      const shape = 'M-47 -50 H9 V3 C10 15 34 -2 52 3 C76 11 67 34 52 40 Q23 55 -27 52 Q-60 49 -52 14Z';
      path(shape, ramp(-51, -20, 35, 32, '#b5354e', '#ff7961', '#e94a56', '#aa234e'), rim, 4);
      c.save();
      c.clip(new Path2D(shape));
      for (let i = 0; i < 9; i++) line('M-56 ' + (-46 + i * 12) + ' q54 20 130 0', '#ffde9870', 2);
      for (let i = 0; i < 6; i++) line('M' + (-48 + 8 * i) + ' -44 l-6 69', '#8b10451f', 3);
      path('M-64 8 C-30 -3 -12 23 -28 62 H-70Z', gold);
      path('M52 -6 Q29 18 42 57 H77 V-9Z', gold);
      line('M-51 -23 q37 11 61 2', bright, 9);
      line('M-49 -9 q37 11 62 2', bright, 4);
      star(5, 26, 13, '#fff6b8', 5, -0.4);
      c.fillStyle = ramp(0, 35, 0, 53, '#65144400', '#6613478c');
      c.fillRect(-60, 33, 136, 28);
      c.restore();
      box(-54, -60, 69, 24, 7, ramp(-53, 0, 12, 0, '#b7695b', '#ffd786', '#fff7b1', '#ffbc62'), rim, 2);
      for (let i = 0; i < 8; i++) line('M' + (i * 8 - 47) + ' -56 v17', '#db714c80', 2.4);
      line('M-45 -59 h52', bright, 3);
      end();
    }
    if (id === 2) {
      place(-9, -7);
      oval(3, 53, 90, 16, '#7c3b4e', 0, rim, 2);
      oval(3, 49, 91, 16, ramp(0, 33, 0, 65, '#2d5477', '#368b99', '#80e2c5', '#cb712f'), 0, gold, 3);
      oval(6, 47, 63, 9, '#17254685');
      const handle = 'M51 -21 C128 -61 106 48 46 27';
      line(handle, rim, 21);
      line(handle, '#ec943d', 16);
      line(handle, metal, 12);
      line('M72 -29 Q99 -33 97 -6', bright, 3);
      box(-35, 35, 70, 19, 7, '#ba6951', rim, 2);
      box(-33, 40, 67, 12, 6, metal);
      const cup = 'M-73 -37 C-72 8 -55 46 0 46 Q69 45 69 -37 Q0 -59 -73 -37Z';
      path(cup, ramp(-69, -2, 67, -27, '#105379', '#1a91a4', '#56d5cb', '#208eaa', '#14486e'), rim, 3);
      c.save();
      c.clip(new Path2D(cup));
      c.fillStyle = ramp(0, -29, 0, 45, '#ffec9340', '#2375ad00', '#0a245c86');
      c.fillRect(-78, -29, 150, 80);
      line('M-73 -24 Q-4 -1 69 -24', '#fbc15f', 3);
      line('M-56 26 Q-3 50 54 26', '#fbc15f', 3);
      path('M9 -4 C-11 -3 -9 24 11 23 C-5 40 -32 18 -16 0 Q-6 -9 9 -4', gold, bright, 1);
      star(13, 10, 9, bright, 5, 0.3);
      for (let i of [-52, -34, 32, 50]) star(i, 6 + cos(i * 3), i % 4 ? 4 : 7, gold, 4, 0.1, 0.38);
      oval(-58, -4, 4, 13, '#fffbb284', -0.31);
      c.restore();
      oval(-2, -38, 71, 16, metal, 0, '#ffcb71', 2);
      oval(-2, -38, 64, 12, ramp(0, -51, 0, -26, '#65344c', '#2b687d', '#519894'));
      oval(-3, -34, 56, 7, ramp(0, -40, 1, -29, '#95403c', '#ec9b4c'));
      line('M-66 -42 Q-37 -56 11 -52', bright, 3);
      line('M-53 -31 Q-23 -20 36 -26', bright, 3);
      end();
    }
    if (id === 3) {
      place(7, 1, 0.99);
      const wire = ramp(-30, -75, 25, 11, '#ffbe63', '#fffcc9', '#9bcde0', '#7280a3', '#ffcc7c');
      for (let i = -2; i <= 2; i++) {
        place(0, 9, i * 0.224);
        const loop = 'M0 0 C-14 -14 -38 -81 0 -87 C38 -81 14 -14 0 0Z';
        line(loop, '#302143', 7);
        line(loop, wire, 4);
        line('M-20 -71 q6 -15 20 -16', bright, 1.9);
        end();
      }
      box(-14, 4, 28, 95, 13, ramp(-14, 0, 14, 0, '#8e2749', '#ec5850', '#ff9471', '#a32f46'), rim, 3);
      box(-15, 3, 30, 22, 6, metal, rim, 2);
      line('M-13 30 h26 M-13 79 h26', gold, 3);
      line('M0 40 V69', '#ffbd97', 3);
      oval(0, 87, 5, 5, '#4b2040', 0, gold, 1.6);
      end();
    }
    if (id === 4) {
      line('M17 37 C90 69 96 10 69 19 S67 67 112 39', '#982b52', 8);
      line('M17 37 C90 69 96 10 69 19 S67 67 112 39', '#f87e59', 5);
      oval(-6, 2, 57, 57, radial(-18, -31, 90, '#ffba61', '#ff6854', '#bf3052', '#751e4e'), 0, rim, 3);
      c.save();
      c.clip(new Path2D('M50 2 a56 56 0 1 1 -112 0 a56 56 0 1 1 112 0'));
      for (let i = 0; i < 3; i++) {
        place(-5, 0, [0.64, 2.1, -0.41][i]);
        for (let j = 0; j < (i === 0 ? 14 : 7); j++) {
          const x = j * 9 - 76;
          const d = 'M' + x + ' -67 q74 70 -4 142';
          line(d, '#a72f50', 10);
          line(d, '#ed5c4d', 8);
          line(d, '#ffb96896', 4);
        }
        end();
      }
      oval(-6, 2, 58, 58, radial(-13, -29, 84, '#ffb3586b', '#ff916700', '#700a46aa'));
      c.restore();
      line('M-33 -45 Q-8 -61 19 -47', '#ffc780', 3);
    }
  }
  Fort.objects = () =>
    [0, 1, 2, 3, 4].map((id) => {
      const g = paper(504, 364);
      g.scale(2, 2);
      g.translate(126, 91);
      paint(pen(g), id);
      return g.canvas;
    });
  Fort.torch = (p, x, y, r, s, pop) => {
    const { oval, path, box, ramp, radial, place, end, glow } = p;
    place(x, y, r, s);
    const brass = ramp(-46, 0, 46, 0, '#633147', '#d06c36', '#ffcd68', '#ffffa8', '#d57c2c', '#772b43');
    box(-30, 34, 60, 205, 15, ramp(-30, 0, 30, 0, '#111936', '#155776', '#31a3a6', '#194469', '#181738'), rim, 4);
    for (let i = 0; i < 9; i++) box(-30, 127 + i * 8, 60, 4, 2, '#0b163867');
    box(-17, 68, 34, 49, 16, brass, rim, 3);
    oval(0, 91 + 6 * pop, 12, 13, '#a12742');
    oval(0, 87 + 7 * pop, 11, 11, radial(0, 82, 17, '#ffbf6a', '#fc6840', '#b22042'));
    path('M-47 10 L46 10 Q44 67 20 67 H-20 Q-42 67 -47 10', brass, rim, 3);
    for (let i = 0; i < 3; i++) box(-37 - i * 3, 45 - i * 9, 74 + 6 * i, 5, 3, '#5d243e92');
    box(-52, -1, 104, 28, 7, brass, rim, 3);
    oval(0, 0, 52, 16, brass, 0, '#ef973a', 3);
    oval(0, 0, 47, 12, '#fffcca');
    glow(0, -5, 93, 61, '#fffccb', '#ffda64b3', '#ffc54a00');
    end();
  };
})();

// A small, different answer in the physical object as well as in its shadow.
Fort.fidget = (p, id, t) => {
  const { c, place, end, star, line, oval, path } = p;
  const { sin, cos, PI, smooth } = Fort;
  c.globalAlpha = 1 - smooth(0.82, 1.6, t);
  if (id === 0) {
    place(0, 0, -0.17);
    for (let i = 0; i < 15; i++) {
      const n = t * 3 - i * 0.053;
      if (n > 0 && n < 1) {
        const s = sin(PI * n),
          x = i * 10.6 - 74;
        line('M' + x + ' 7 l' + 4 * s + ' -43', '#fff8a0', 2.4);
        star(x + 4 * s, -44 - 13 * s, s * 8, '#fff6a9', 4, n, 0.33);
      }
    }
    end();
  } else if (id === 1) {
    for (let j of [-1, 1]) {
      place(j * 12, -42, -0.22 + j * (0.4 + 0.12 * sin(14 * t)), 1, sin((PI * t) / 1.6));
      oval(0, -29, 9, 32, '#ffdca1', 0, '#452042', 2.8);
      oval(0, -28, 4, 22, '#f67961');
      end();
    }
  } else if (id === 2) {
    for (let i = 0; i < 3; i++) {
      const u = (t + i * 0.35) % 1;
      place(i * 21 - 29 + sin(t * 5 + i) * 8, -47 - 73 * u, 0.23 * sin(t * 4 + i), 8 * sin(u * PI));
      path('M0 1 Q-2 -.8 -.8 -1 Q-.3 -1 0 -.5 C1 -1.6 2 -.6 0 1', '#fff9d8');
      end();
    }
  } else if (id === 3) {
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.86 + i * 0.154) % 1,
        x = 43 + 34 * cos(i * 17) + 12 * sin(t * 5 + i),
        y = -22 - u * 116,
        r = (8 + i) * sin(PI * u);
      oval(x, y, r, r, '#e1fff93b', 0, '#fff9c5', 1.8);
      oval(x - r * 0.32, y - r * 0.41, r * 0.18, r * 0.16, '#fff9c2');
    }
  } else {
    place(-7, -3, -t * 3, 0.74);
    const yarn = 'M11 -47 C72 -14 40 56 -11 43 S-52 -47 -3 -28 S12 39 -5 11';
    line(yarn, '#ffbf6f', 4);
    star(11, -47, 11, '#fff6af', 5, t * 6);
    end();
  }
};
