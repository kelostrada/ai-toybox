/* Quiet Hours: rooms, part one.

   Each room is an object:
     back(c)     walls and furniture that never move, painted once
     play(c, s)  whoever lives there, cut from paper so they cast a shadow
     air(c, s)   light, steam, dust: things without a shadow
     dark(c, s)  what can be made out when the lamp is off
     lamp, dim   where the light comes from and what colour the corners go
     glow        the colour that falls out of the window onto the house
   `s` is a Reader (see reader.js). */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    R = (QH.rooms = QH.rooms || {});
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, abs, min, max, floor } = Math;

  /* ---------- O. Halvorsen, who has not slept since they repaired the clock ---------- */

  R.clock = {
    glow: [255, 186, 88],
    lamp: [92, 26, 150],
    dim: '#6b2f45',
    cast: ['#c08a34', 5, 3],
    back(c) {
      P.shell(c, { wall: '#e0a94b', paper: 'diamond', ink: '#d2953a', floor: '#7b4630', skirt: '#a3653b', boards: 'rgba(50,20,20,.28)' });
      P.rug(c, 86, 114, 60, 7, '#a8443c', '#e6c27a');
      P.frame(c, 64, 14, 26, 19, '#7b4630', '#bcd3cf', -0.05, (q) => {
        P.rect(q, -14, 2, 28, 12, '#4d7f8c');
        P.poly(q, [-5, 2, 6, 2, 3, 5, -3, 5], '#7b4630');
        P.poly(q, [0, -6, 0, 1, 6, 1], '#fff6e0');
      });
      // iron bed
      for (const x of [9, 17, 25]) P.seg(c, x, 52, x, 98, 1.5, '#38303c');
      P.path(c, [6, 100, 6, 50, 28, 50, 28, 98], 2.4, '#38303c');
      P.circ(c, 6, 48, 2.4, '#e6c27a');
      P.circ(c, 28, 48, 2.4, '#e6c27a');
      P.path(c, [101, 110, 101, 74], 2.4, '#38303c');
      P.circ(c, 101, 72, 2.4, '#e6c27a');
      P.rr(c, 6, 85, 96, 13, 4, '#efe2cc');
      P.rect(c, 6, 93, 96, 3, '#38303c');
      P.seg(c, 9, 97, 9, 111, 2.4, '#38303c');
      P.blob(c, [10, 84, 11, 70, 22, 66, 32, 72, 33, 84], '#fff4e2');
    },
    play(c, s) {
      const w = cos(PI * s.t),
        look = cos(PI * (s.t - 0.07));
      // the clock
      P.poly(c, [112, 111, 148, 111, 146, 98, 114, 98], '#5a2b22');
      P.rect(c, 116, 54, 28, 46, '#6d3527');
      P.rr(c, 113, 24, 34, 32, 3, '#6d3527');
      P.blob(c, [111, 26, 114, 18, 122, 19, 130, 11, 138, 19, 146, 18, 149, 26, 130, 27], '#5a2b22');
      P.circ(c, 130, 10, 2.6, '#e6c27a');
      P.rr(c, 120, 58, 20, 38, 2, '#2c1720');
      if (!P.mono) {
        P.circ(c, 130, 39, 12.4, '#c99a45');
        P.circ(c, 130, 39, 11, '#fbf0d6');
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          P.seg(c, 130 + cos(a) * 8.6, 39 + sin(a) * 8.6, 130 + cos(a) * 9.8, 39 + sin(a) * 9.8, i % 3 ? 0.6 : 1.3, '#5a2b22', 'butt');
        }
        const d = new Date(),
          m = d.getMinutes() + d.getSeconds() / 60,
          h = (d.getHours() % 12) + m / 60;
        const am = (m / 60) * TAU - PI / 2,
          ah = (h / 12) * TAU - PI / 2,
          as = (d.getSeconds() / 60) * TAU - PI / 2;
        P.seg(c, 130, 39, 130 + cos(ah) * 5.4, 39 + sin(ah) * 5.4, 1.7, '#2c1720');
        P.seg(c, 130, 39, 130 + cos(am) * 8.2, 39 + sin(am) * 8.2, 1.1, '#2c1720');
        P.seg(c, 130, 39, 130 + cos(as) * 8.6, 39 + sin(as) * 8.6, 0.5, '#c8402f');
        P.circ(c, 130, 39, 1.3, '#2c1720');
        c.save();
        c.beginPath();
        c.rect(120, 58, 20, 38);
        c.clip();
        P.seg(c, 124, 56, 124, 76, 0.5, '#c99a45');
        P.rr(c, 122.4, 74, 3.2, 9, 1, '#c99a45');
        P.seg(c, 136, 56, 136, 66, 0.5, '#c99a45');
        P.rr(c, 134.4, 64, 3.2, 9, 1, '#c99a45');
        const a = 0.24 * w;
        P.seg(c, 130, 54, 130 + sin(a) * 34, 54 + cos(a) * 34, 1.2, '#e6c27a');
        P.circ(c, 130 + sin(a) * 34, 54 + cos(a) * 34, 4.6, '#f2cf7d');
        P.circ(c, 129 + sin(a) * 34, 53 + cos(a) * 34, 1.8, '#fff3cf');
        c.restore();
      }
      // the man
      const st = '#7fa3b8';
      P.torso(c, 38, 56, 36, 84, 19, 17, '#eee3d2');
      if (!P.mono) {
        c.save();
        c.beginPath();
        c.rect(26, 54, 24, 30);
        c.clip();
        for (let x = 28; x < 50; x += 4) P.seg(c, x, 52, x - 1, 86, 1.5, st);
        c.restore();
      }
      P.head(c, 40, 42, {
        r: 10,
        dir: 0.5,
        skin: '#f0c3a2',
        style: 'tufts',
        hair: '#d9d2ca',
        eyes: 'wide',
        look: [look * 0.95, 0.05],
        bags: true,
        mouth: 'flat',
        brow: -0.7,
        flush: 0.15,
        over: P.nightcap('#c8503a', '#fff0dc', 0.12 * sin(PI * s.t))
      });
      P.blob(c, [28, 82, 44, 74, 58, 66, 70, 70, 84, 80, 100, 82, 102, 92, 98, 104, 60, 103, 34, 100, 27, 92], '#c4574a');
      if (!P.mono) {
        for (const [x, y] of [
          [46, 82],
          [60, 74],
          [60, 88],
          [74, 80],
          [74, 95],
          [88, 88],
          [46, 95]
        ])
          P.poly(c, [x, y - 4, x + 4, y, x, y + 4, x - 4, y], '#e9a96b');
        P.curve(c, [30, 82, 45, 75, 58, 67.5], 2.6, '#f6e6cf');
      }
      P.limb(c, 46, 60, 57, 70, 11, 11, 1, 5.4, '#eee3d2', { hand: '#f0c3a2', r: 3.1 });
      P.limb(c, 31, 61, 47, 75, 12, 11, 1, 5.4, '#eee3d2', { hand: '#f0c3a2', r: 3.1 });
    },
    air(c) {
      P.glowAt(c, 92, 8, 46, '255,226,150', 0.4);
    }
  };

  /* ---------- Ida Quist: a red lamp, so as not to spoil her eyes for the dark ---------- */

  const CHART = [
    [6, 7],
    [12, 11],
    [18, 9],
    [23, 14],
    [20, 21],
    [28, 24],
    [34, 19],
    [39, 25],
    [9, 24],
    [14, 29],
    [33, 8],
    [40, 12]
  ];
  const LINKS = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [8, 9],
    [9, 4],
    [10, 11],
    [10, 3]
  ];
  R.astronomer = {
    glow: [255, 74, 58],
    lamp: [142, 66, 138],
    dim: '#3a0f2c',
    cast: ['#6e2030', -6, 2],
    back(c) {
      P.shell(c, { wall: '#9c3438', paper: 'plank', ink: '#8a2b33', floor: '#4a1a26', skirt: '#6d2430', boards: 'rgba(20,5,20,.35)' });
      P.poly(c, [-2, -2, 70, -2, 12, 66, -2, 66], '#7a2632');
      P.poly(c, [66, -2, 72, -2, 12, 68, 6, 68], '#5a1a2a');
      // skylight
      P.poly(c, [4, 36, 38, 0, 56, 0, 16, 47], '#141a3c');
      P.path(c, [4, 36, 38, 0, 56, 0, 16, 47], 2.2, '#e8a07c', true);
      for (const [x, y] of [
        [30, 24],
        [38, 10],
        [46, 4],
        [18, 34],
        [28, 14],
        [40, 16],
        [12, 36]
      ])
        P.circ(c, x, y, 0.8, '#fff');
      // chart
      P.rect(c, 98, 14, 49, 37, '#e8a07c');
      P.rect(c, 99.5, 15.5, 46, 34, '#1c1c44');
      P.arc(c, 122, 32, 15, 0, TAU, 0.4, 'rgba(255,190,170,.5)');
      P.arc(c, 122, 32, 9, 0, TAU, 0.4, 'rgba(255,190,170,.4)');
      for (const [a, b] of LINKS) P.seg(c, 99 + CHART[a][0], 15 + CHART[a][1], 99 + CHART[b][0], 15 + CHART[b][1], 0.5, 'rgba(255,200,180,.55)');
      for (const [x, y] of CHART) P.circ(c, 99 + x, 15 + y, 1, '#ffd9c8');
      // desk, books, lamp
      P.rect(c, 128, 82, 40, 4, '#6d2430');
      P.rect(c, 132, 86, 3, 22, '#5a1c2a');
      P.rect(c, 160, 86, 3, 22, '#5a1c2a');
      P.rect(c, 150, 74, 16, 3.4, '#c9705a');
      P.rect(c, 152, 70, 13, 4, '#7a2f4a');
      P.rect(c, 149, 77.4, 18, 4.6, '#d99a78');
      P.seg(c, 141, 82, 141, 70, 1.4, '#3a1220');
      P.blob(c, [134, 71, 136, 63, 141, 61, 146, 63, 148, 71], '#ff5a48');
    },
    play(c, s) {
      const p = s.pulse('star', 0.5),
        a = -2.42 + 0.02 * sin(s.t * 0.5),
        mx = 74,
        my = 47;
      for (const [x, y] of [
        [58, 112],
        [76, 114],
        [94, 112]
      ])
        P.seg(c, mx, my + 2, x, y, 2.6, '#5d3030');
      P.circ(c, mx, my + 1, 4, '#8a5a3a');
      c.save();
      c.translate(mx, my);
      c.rotate(a);
      P.rr(c, 0, -5.6, 44, 11.2, 2, '#e0aa62');
      P.rr(c, 37, -7.4, 13, 14.8, 2, '#8a5a3a');
      P.rr(c, -22, -3.8, 24, 7.6, 1.6, '#edc58a');
      P.rr(c, -29, -2.8, 9, 5.6, 1, '#4a2a2a');
      if (!P.mono) {
        P.rect(c, 2, 2, 34, 1.8, '#ffe6b8');
        P.rect(c, 14, -5.6, 2.4, 11.2, '#8a5a3a');
        P.rect(c, -20, 1, 19, 1.2, '#fff0cc');
      }
      c.restore();
      const ex = mx + cos(a) * -28,
        ey = my + sin(a) * -28; // the eyepiece
      // Ida, on the piano stool she never gave back
      P.ell(c, 122, 96, 11, 3, '#8a3a34');
      P.seg(c, 122, 97, 122, 106, 2.6, '#5d3030');
      P.path(c, [113, 113, 122, 105, 131, 113], 2.2, '#5d3030');
      P.limb(c, 120, 91, 99, 111, 16, 17, 1, 7.8, '#43406e', { shoe: '#2a1a30', dir: -1 });
      const hx = ex + 10.5,
        hy = ey - 3.5 - p * 0.8;
      P.limb(c, 122, 92, 109, 112, 16, 16, 1, 7.8, '#524f82', { shoe: '#2a1a30', dir: -1 });
      P.torso(c, hx + 5, hy + 12, 121, 91, 18, 16, '#e2b777');
      P.limb(c, hx + 8, hy + 17, 106, 88, 12, 12, -1, 5.2, '#c99c5c', { hand: '#e0a27a', r: 3 });
      P.head(c, hx, hy, {
        r: 9.6,
        dir: -0.95,
        tilt: -0.1,
        skin: '#e0a27a',
        style: 'bun',
        hair: '#43254a',
        eyes: 'squint',
        mouth: p > 0.25 ? 'smile' : 'flat',
        brow: -0.4,
        over: (q) => {
          P.seg(q, 1.15, -1.45, -0.05, -0.7, 0.13, '#ffd98a');
        }
      });
      P.limb(c, hx + 4, hy + 17, ex - 7, ey - 1, 12, 13, 1, 5.2, '#e2b777', { hand: '#e0a27a', r: 3 });
    },
    air(c, s) {
      const l = s.last('star');
      if (l.e) {
        const a = Math.exp(-l.age / 0.7),
          [x, y] = CHART[l.e.m % CHART.length];
        P.glowAt(c, 99 + x, 15 + y, 13, '255,232,210', a);
        P.circ(c, 99 + x, 15 + y, 1 + 1.6 * a, '#fff');
        P.glowAt(c, 74 + cos(-2.42) * 50, 47 + sin(-2.42) * 50, 18, '190,210,255', a * 0.75);
      }
      P.glowAt(c, 141, 72, 38, '255,96,70', 0.7);
    },
    dark(c, s) {
      P.glowAt(c, 141, 72, 10, '255,60,50', 0.22 + 0.05 * sin(s.t * 2));
    }
  };

  /* ---------- P. Lovelock, page 412 ---------- */

  R.novelist = {
    glow: [190, 232, 120],
    lamp: [122, 58, 128],
    dim: '#122c3a',
    cast: ['#355c46', -5, 3],
    back(c) {
      P.shell(c, { wall: '#4f7f5a', paper: 'pin', ink: '#467350', floor: '#4b3226', skirt: '#38523f', boards: 'rgba(20,10,20,.35)' });
      // bookcase
      P.rect(c, 4, 10, 46, 96, '#4a2f26');
      P.rect(c, 7, 13, 40, 90, '#2c1c1e');
      const cols = ['#c8503a', '#e0a94b', '#d9cdb0', '#4d7f8c', '#8a3f5a', '#7f9a52', '#b56a3a', '#5a5f8c'];
      let k = 3;
      for (let r = 0; r < 4; r++) {
        const y = 35 + r * 22.5;
        let x = 8.4;
        while (x < 43) {
          const w = 2.6 + ((k * 7) % 5) * 0.62,
            h = 13 + ((k * 11) % 6);
          P.rect(c, x, y - h, w, h, cols[(k * 5 + r) % 8]);
          if (k % 3 === 0) P.rect(c, x, y - h + 3, w, 1, '#fff3cf');
          x += w + 0.35;
          k++;
        }
        P.rect(c, 5, y, 44, 2.4, '#5d3b2c');
      }
      P.frame(c, 62, 14, 20, 24, '#2c1c1e', '#d9cdb0', 0.03, (q) => {
        P.circ(q, 0, -1, 5, '#8a3f5a');
        P.rect(q, -7, 5, 14, 9, '#8a3f5a');
      });
      // desk
      P.rect(c, 84, 84, 82, 5, '#8a5533');
      P.rect(c, 84, 88, 82, 1.6, '#5d3524');
      P.rect(c, 132, 89, 30, 22, '#74452b');
      P.rect(c, 135, 92, 24, 7, '#8a5533');
      P.rect(c, 135, 101, 24, 7, '#8a5533');
      P.circ(c, 147, 95.5, 1, '#e0a94b');
      P.circ(c, 147, 104.5, 1, '#e0a94b');
      P.rect(c, 88, 89, 4, 22, '#74452b');
      // wastebasket
      P.poly(c, [106, 97, 123, 97, 121, 113, 108, 113], '#b08a54');
      for (let i = 0; i < 4; i++) P.seg(c, 109 + i * 3.7, 98, 109.8 + i * 3.2, 112, 0.6, '#6d5230');
      // lamp
      P.seg(c, 124, 84, 124, 64, 1.6, '#d9a94b');
      P.ell(c, 124, 84, 7, 2, '#d9a94b');
      P.blob(c, [111, 65, 112, 57, 124, 54, 136, 57, 137, 65, 124, 66], '#58b26a');
      P.rect(c, 113, 63.4, 22, 1.8, '#f4ffcf');
    },
    play(c, s) {
      const key = s.last((e) => e.k === 'key' || e.k === 'space'),
        hit = Math.exp(-key.age / 0.05),
        left = key.i % 2 === 0;
      // The carriage creeps along as the line fills and flies home on the bell.
      const cr = s.last('carriage'),
        phase = (s.t / (QH.BAR * 2)) % 1,
        home = cr.age < 0.4 ? ease(cr.age / 0.35) : 1;
      const car = cr.age < 0.4 ? lerp(-7, 7, home) : lerp(7, -7, clamp((phase * 8 - 0.2) / 6.8, 0, 1));
      // manuscript
      const pages = 26 + min(16, s.up / 40);
      P.rect(c, 142, 84 - pages, 20, pages, '#f3ead2');
      if (!P.mono) for (let y = 82; y > 85 - pages; y -= 2) P.rect(c, 142 + ((y * 7) % 3) * 0.4, y, 20, 0.5, '#c9bd9c');
      // paper balls, one for every page that did not work out
      const balls = min(14, 4 + floor(s.up / 9));
      for (let i = 0; i < balls; i++) {
        const h = QH.hash(i, 5, 1),
          g = QH.hash(i, 5, 2);
        P.circ(
          c,
          i < 4 ? 109.5 + i * 3.7 : 84 + h * 74,
          i < 4 ? 95.5 - (i % 2) * 2 : 112 + g * 7,
          2.5 + (i % 2) * 0.5,
          i % 3 ? '#efe6cf' : '#ddd2b6'
        );
      }
      // chair and writer
      P.rect(c, 58, 92, 22, 3.4, '#6d3f2a');
      P.seg(c, 60, 94, 58, 111, 2.4, '#6d3f2a');
      P.seg(c, 78, 94, 80, 111, 2.4, '#6d3f2a');
      P.path(c, [59, 92, 54, 62], 2.6, '#6d3f2a');
      P.limb(c, 70, 90, 90, 110, 17, 17, -1, 7.6, '#3d4a63', { shoe: '#8a3f3a' });
      const bob = hit * 0.7,
        hx = 78,
        hy = 50 + bob;
      P.torso(c, 73, 62 + bob * 0.5, 69, 90, 20, 17, '#b5533c');
      if (!P.mono) for (let y = 70; y < 90; y += 5) P.seg(c, 62, y, 78, y + 0.6, 0.8, 'rgba(90,20,30,.35)');
      P.head(c, hx, hy, {
        r: 9.6,
        dir: 0.85,
        tilt: 0.12,
        skin: '#e9b997',
        style: 'spike',
        hair: '#d9d2c4',
        eyes: s.last('ding').age < 0.9 ? 'open' : 'squint',
        look: [0.8, 0.8],
        specs: '#2c1c1e',
        mouth: 'flat',
        brow: 0.5,
        browCol: '#a8a094',
        over: (q) => P.seg(q, -0.5, -0.35, 0.35, -0.75, 0.13, '#ffcf6a')
      });
      // typewriter
      P.blob(c, [96, 84, 97, 78, 102, 74, 118, 74, 121, 78, 121, 84], '#29303c');
      P.poly(c, [95, 84, 98, 79, 104, 79, 102, 84], '#454f60');
      if (!P.mono) for (let i = 0; i < 3; i++) P.circ(c, 98.6 + i * 1.7, 82.6 - i * 1.4, 0.7, '#e9e2cf');
      P.rect(c, 103 + car, 57, 13, 17, '#fbf4df');
      P.rr(c, 100 + car, 71, 19, 4.4, 2, '#5d6878');
      P.circ(c, 100 + car, 73, 2.4, '#29303c');
      P.circ(c, 119 + car, 73, 2.4, '#29303c');
      if (!P.mono) for (let i = 0; i < 4; i++) P.rect(c, 105 + car, 60 + i * 3, i === 3 ? 2 + phase * 7 : 9 - (i % 2) * 2, 0.8, '#6b6558');
      const L = left ? hit : 0,
        Rr = left ? 0 : hit;
      P.limb(c, 76, 66, cr.age < 0.35 ? 99 + car : 98, (cr.age < 0.35 ? 70 : 77.5) + Rr * 2.4, 13, 13, 1, 5.4, '#9d4431', {
        hand: '#e9b997',
        r: 2.9
      });
      P.limb(c, 72, 67, 101.5, 76 + L * 2.4, 15, 16, 1, 5.6, '#b5533c', { hand: '#e9b997', r: 3 });
      // tea
      P.rr(c, 128, 78, 7, 6.4, 1.4, '#e9e2cf');
      P.arc(c, 135, 81, 2, -1.3, 1.3, 1, '#e9e2cf');
    },
    air(c, s) {
      P.glowAt(c, 124, 67, 40, '238,255,190', 0.62);
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 0.3 + i / 3) % 1;
        P.ell(c, 131 + sin(k * 6 + i) * 1.6, 76 - k * 13, 1.2 + k * 1.6, 1.8 + k * 2, `rgba(255,255,240,${0.2 * (1 - k)})`);
      }
    }
  };

  /* ---------- Mrs. Adeyemi and the leak ---------- */

  const POTS = [
    [24, 111, 0],
    [56, 113, 1],
    [148, 112, 2]
  ];
  R.leak = {
    glow: [150, 190, 255],
    lamp: [108, 34, 142],
    dim: '#26305c',
    cast: ['#7893ac', -5, 3],
    back(c) {
      P.shell(c, { wall: '#93aec4', paper: 'dots', ink: '#a4bccf', floor: '#4f5a72', skirt: '#e4e6e0', boards: 'rgba(20,20,60,.25)' });
      P.poly(c, [-2, -2, 172, -2, 172, 5, 126, 10, 20, 9, -2, 6], '#c9d3d6');
      for (const [x, w] of [
        [24, 15],
        [56, 13],
        [148, 14]
      ]) {
        P.ell(c, x, 8, w, 6.5, '#9a8468');
        P.ell(c, x, 7, w - 4, 4.2, '#7d6950');
        P.ell(c, x + 2, 15, 3, 9, 'rgba(110,95,90,.28)');
      }
      P.frame(c, 72, 24, 16, 20, '#c99a45', '#e9e0cc', 0.04, (q) => {
        P.circ(q, 0, -2, 4, '#5a3a2a');
        P.blob(q, [-6, 10, -4, 3, 4, 3, 6, 10], '#c8503a');
      });
      P.floorlamp(c, 158, 104, 58, '#ffdf9a', '#fff7d8', '#3d4560');
      P.rug(c, 100, 115, 38, 6, '#c86a4a', '#f0d6a0');
    },
    play(c, s) {
      // pots
      const [a, b, d] = POTS;
      P.poly(c, [a[0] - 9, a[1] - 13, a[0] + 9, a[1] - 13, a[0] + 6.5, a[1] + 2, a[0] - 6.5, a[1] + 2], '#7b8794');
      P.ell(c, a[0], a[1] - 13, 9, 2.4, '#aeb8c2');
      P.ell(c, a[0], a[1] - 12.6, 7.4, 1.6, '#4d7f9c');
      P.arc(c, a[0], a[1] - 14, 9, PI, TAU, 0.9, '#5a6470');
      P.rr(c, b[0] - 10, b[1] - 9, 20, 11, 3, '#c8503a');
      P.ell(c, b[0], b[1] - 9, 10, 2.3, '#e58a6a');
      P.ell(c, b[0], b[1] - 8.7, 8.2, 1.5, '#4d7f9c');
      P.seg(c, b[0] + 10, b[1] - 6, b[0] + 21, b[1] - 8, 2.4, '#3a2a30');
      P.poly(c, [d[0] - 12, d[1] - 6, d[0] + 12, d[1] - 6, d[0] + 10, d[1] + 2, d[0] - 10, d[1] + 2], '#d9d2c4');
      P.ell(c, d[0], d[1] - 6, 12, 2.2, '#f3eee2');
      P.ell(c, d[0], d[1] - 5.7, 10, 1.4, '#4d7f9c');
      // armchair
      P.blob(c, [84, 106, 82, 74, 88, 56, 106, 52, 124, 56, 130, 74, 128, 106], '#b98a3e');
      P.rr(c, 90, 84, 32, 12, 4, '#cfa050');
      // reader
      P.limb(c, 100, 88, 86, 108, 16, 15, 1, 7.6, '#4a3a6b');
      P.blob(c, [80, 98, 90, 98, 91, 108, 91, 113, 76, 113, 77, 108, 81, 107], '#e8c22f');
      P.limb(c, 111, 88, 112, 109, 15, 14, 1, 7.6, '#5a487d');
      P.blob(c, [107, 98, 117, 98, 118, 113, 102, 113, 103, 108, 107, 107], '#f0cc3a');
      P.torso(c, 107, 62, 106, 88, 20, 18, '#d95f43');
      P.head(c, 107, 49, {
        r: 9.6,
        dir: -0.3,
        tilt: -0.05,
        skin: '#7a4a32',
        style: 'afro',
        hair: '#e6e0da',
        eyes: 'closed',
        specs: '#e8c22f',
        mouth: 'smile',
        flush: 0.2
      });
      P.rr(c, 82, 78, 10, 24, 4, '#a87a32');
      P.rr(c, 121, 78, 10, 24, 4, '#a87a32');
      // book
      P.poly(c, [92, 76, 105, 79, 105, 69, 92, 66], '#f6efdc');
      P.poly(c, [118, 76, 105, 79, 105, 69, 118, 66], '#e9dfc6');
      P.path(c, [91, 77, 105, 80.4, 119, 77], 1.4, '#3d6b7a');
      P.limb(c, 99, 66, 95, 77, 11, 10, 1, 5.2, '#c04f36', { hand: '#7a4a32', r: 2.8 });
      // umbrella
      const drip = 0.02 * sin(s.t * 1.3);
      c.save();
      c.translate(117, 78);
      c.rotate(0.05 + drip);
      P.seg(c, 0, 0, 0, -56, 1.8, '#6b4630');
      P.arc(c, -2.6, 1, 2.6, 0, PI, 1.8, '#6b4630');
      P.blob(c, [-44, -36, -38, -50, -20, -60, 0, -62, 20, -60, 38, -50, 44, -36, 30, -40, 15, -37, 0, -40, -15, -37, -30, -40], '#f2c12e');
      if (!P.mono) {
        for (const x of [-15, 0, 15]) P.curve(c, [0, -62, x * 0.7, -52, x, -38], 0.8, '#d69b1c');
        P.seg(c, 0, -62, 0, -66, 1.6, '#6b4630');
      }
      c.restore();
      P.limb(c, 115, 66, 118, 70, 9, 8, -1, 5.2, '#d95f43', { hand: '#7a4a32', r: 2.8 });
    },
    air(c, s) {
      P.glowAt(c, 158, 52, 44, '255,232,170', 0.5);
      for (const [x, y, k] of POTS) {
        const nx = s.next((e) => e.pot === k),
          l = s.last((e) => e.pot === k),
          top = y - [12.6, 8.7, 5.7][k];
        const fall = 0.42;
        if (nx.eta < fall) {
          const q = 1 - nx.eta / fall,
            yy = 13 + (top - 13) * q * q;
          P.blob(c, [x, yy - 5, x + 1.7, yy, x, yy + 2, x - 1.7, yy], '#dff2ff');
        } else P.ell(c, x, 13.5, 1.1, 1 + 1.2 * clamp(1.4 - nx.eta, 0, 1), '#cfe8f8');
        if (l.age < 0.7) {
          const a = 1 - l.age / 0.7;
          c.beginPath();
          c.ellipse(x, top, 2 + l.age * 12, 0.6 + l.age * 2.4, 0, 0, TAU);
          c.lineWidth = 0.9;
          c.strokeStyle = `rgba(230,246,255,${a})`;
          c.stroke();
          for (let i = -1; i <= 1; i++) P.circ(c, x + i * (3 + l.age * 16), top - 12 * l.age * 3.4 * (1 - l.age * 1.7) - 1, 0.9 * a, '#e9f8ff');
        }
      }
    },
    dark(c, s) {
      const k = (s.t % 2.4) / 0.5;
      if (k < 1) P.ell(c, 24, 14 + 84 * k * k, 0.9, 2, 'rgba(190,215,255,.5)');
    }
  };

  /* ---------- Vacant ---------- */

  R.ghost = {
    glow: [170, 255, 214],
    lamp: [70, 56, 130],
    dim: '#1d3a4c',
    cast: ['#8fae9e', 6, 2],
    back(c) {
      P.shell(c, { wall: '#a9c6b2', paper: 'damask', ink: '#9ab8a4', floor: '#5d6a62', skirt: '#8aa091', boards: 'rgba(10,30,30,.3)' });
      // wallpaper giving up
      P.blob(c, [130, -4, 150, -4, 146, 20, 152, 38, 142, 30, 134, 34], '#8a9a86');
      P.blob(c, [146, 20, 152, 38, 146, 44, 140, 32], '#c4dcc8');
      P.path(c, [20, 0, 26, 14, 22, 24, 30, 38], 0.7, 'rgba(40,70,60,.5)');
      P.rect(c, 40, 14, 22, 28, '#b8d2be');
      P.path(c, [40, 14, 62, 14, 62, 42, 40, 42], 0.5, 'rgba(60,90,80,.4)', true);
      P.circ(c, 51, 12, 0.9, '#5d6a62');
      // covered furniture
      P.blob(c, [-6, 108, -4, 78, 4, 66, 18, 62, 30, 66, 36, 78, 40, 108], '#dfe9e0');
      P.curve(c, [4, 70, 2, 88, 6, 107], 0.8, '#b4c6b8');
      P.curve(c, [26, 68, 30, 88, 26, 107], 0.8, '#b4c6b8');
      P.blob(c, [138, 110, 140, 86, 146, 78, 160, 76, 174, 80, 174, 110], '#d3e0d6');
      P.curve(c, [150, 80, 148, 96, 152, 109], 0.8, '#a8bcae');
      P.path(c, [168, 0, 150, 6, 148, 0], 0.4, 'rgba(255,255,255,.6)');
      P.path(c, [168, 14, 156, 4, 148, 0], 0.4, 'rgba(255,255,255,.6)');
      P.path(c, [168, 24, 160, 12, 158, 3, 152, 5], 0.4, 'rgba(255,255,255,.5)');
    },
    play(c, s) {
      const n = s.note(),
        v = s.voice(),
        m = n ? n.m : s.mem.m || 78;
      s.mem.m = (s.mem.m || 78) + (m - (s.mem.m || 78)) * 0.12;
      const near = clamp((s.mem.m - 70) / 22, 0, 1),
        bob = sin(s.t * 1.4) * 3,
        vib = v * sin(s.t * 37) * 0.8;
      // theremin
      P.seg(c, 112, 86, 112, 111, 2.4, '#5a4636');
      P.path(c, [104, 112, 112, 106, 120, 112], 2, '#5a4636');
      P.poly(c, [98, 76, 126, 76, 124, 88, 100, 88], '#7d5a3e');
      if (!P.mono) {
        P.rect(c, 99, 76, 26, 1.8, '#a8805a');
        for (let i = 0; i < 3; i++) P.circ(c, 106 + i * 6, 83, 1.3, '#e9d9b0');
      }
      P.seg(c, 124, 76, 124, 36, 1.5, '#e9e2cf');
      P.path(c, [98, 80, 88, 80, 86, 83, 88, 86, 98, 86], 1.4, '#e9e2cf');
      // ghost: a good linen sheet
      const x = 68,
        y = 52 + bob,
        w = (k) => sin(s.t * 2.2 + k) * 2.4;
      P.blob(
        c,
        [
          x - 15,
          y + 2,
          x - 13,
          y - 15,
          x,
          y - 23,
          x + 13,
          y - 15,
          x + 15,
          y + 2,
          x + 18,
          y + 26,
          x + 16 + w(0),
          y + 48,
          x + 9 + w(1),
          y + 43,
          x + 3 + w(2),
          y + 51,
          x - 5 + w(3),
          y + 44,
          x - 11 + w(4),
          y + 51,
          x - 19 + w(5),
          y + 45,
          x - 19,
          y + 26
        ],
        '#f6fbf2'
      );
      const hx = lerp(100, 119, near) + vib,
        hy = 52 + bob * 0.5 - near * 4,
        lx = 88 + v * 2,
        ly = lerp(76, 66, v) + bob * 0.4;
      P.blob(c, [x + 8, y - 2, hx - 6, hy - 4, hx + 2, hy - 1, hx + 1, hy + 4, hx - 7, hy + 6, x + 12, y + 18], '#f6fbf2');
      P.blob(c, [x + 4, y + 8, lx - 7, ly - 4, lx + 1, ly - 2, lx, ly + 4, lx - 8, ly + 5, x + 6, y + 26], '#e6f0e4');
      if (!P.mono) {
        P.ell(c, x + 2, y - 6, 2.5, 3.6, '#1f3a3c');
        P.ell(c, x + 10, y - 6, 2.2, 3.6, '#1f3a3c');
        P.ell(c, x + 6.4, y + 3, 1.6 + v * 1.2, 1 + v * 3.4, '#1f3a3c');
        P.curve(c, [x - 9, y + 8, x - 11, y + 26, x - 9, y + 42], 1, '#cfe0d2');
        P.curve(c, [x + 1, y + 16, x + 2, y + 30, x, y + 44], 1, '#cfe0d2');
      }
    },
    air(c, s) {
      const v = s.voice();
      P.glowAt(c, 70, 54 + sin(s.t * 1.4) * 3, 62, '214,255,232', 0.42 + 0.12 * v);
      if (v > 0.05)
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.9 + i / 3) % 1;
          c.beginPath();
          c.arc(124, 38, 4 + k * 22, 0, TAU);
          c.lineWidth = 0.8;
          c.strokeStyle = `rgba(240,255,246,${0.5 * v * (1 - k)})`;
          c.stroke();
        }
    },
    dark(c, s) {
      const a = 0.1 + 0.07 * sin(s.t * 0.7);
      P.glowAt(c, 70 + sin(s.t * 0.3) * 20, 56, 26, '190,255,226', a);
    }
  };

  /* ---------- Concha Reyes, considerate ---------- */

  R.trumpet = {
    glow: [255, 138, 60],
    lamp: [54, 20, 150],
    dim: '#5c1a3c',
    cast: ['#b9532c', -5, 3],
    back(c) {
      P.shell(c, { wall: '#e07f42', paper: 'stripe', ink: '#d87238', floor: '#6d3a2c', skirt: '#f0c08a', boards: 'rgba(50,10,20,.28)' });
      P.rug(c, 58, 114, 42, 7, '#3f7f86', '#f4d9a0');
      P.frame(c, 14, 20, 22, 28, '#6d3a2c', '#f4d9a0', -0.03, (q) => {
        P.circ(q, 0, 0, 8, '#e0483a');
        P.path(q, [-6, 9, 0, -8, 5, 9], 1.6, '#3a2030');
      });
      P.pendant(c, 54, 4, '#f4d9a0', '#fff6d8', 0);
      // hat boxes on top of the wardrobe
      P.rr(c, 108, 8, 24, 12, 2, '#e8b7a6');
      P.rect(c, 108, 11, 24, 2, '#c8503a');
      P.rr(c, 134, 11, 20, 9, 2, '#8fb8a8');
      // wardrobe
      P.rect(c, 98, 20, 66, 90, '#6b3a2a');
      P.rect(c, 96, 18, 70, 5, '#7d4632');
      P.rect(c, 104, 27, 54, 78, '#2c1420');
      P.rect(c, 104, 31, 54, 1.6, '#c9a05a');
    },
    play(c, s) {
      const n = s.note(),
        v = s.voice(),
        puff = v * 0.9;
      const cols = ['#4a5a9a', '#2f6f78', '#8a3f6a', '#c8503a', '#7f9a52', '#d9cdb0', '#b56a3a'];
      // coats that have heard this before
      for (let i = 0; i < 7; i++) {
        const x = 109 + i * 7.2,
          sw = v * (3.2 - abs(i - 1.2) * 0.45) * sin(s.t * 5.2 - i * 0.7) * 0.5 + v * max(0, 3 - i) * 1.1;
        if (P.mono) continue;
        P.path(c, [x, 31, x, 33.5], 0.8, '#c9a05a');
        P.blob(
          c,
          [
            x - 3.4,
            36,
            x,
            33.6,
            x + 3.6,
            36,
            x + 5 + sw * 0.4,
            58,
            x + 5.6 + sw,
            86 + (i % 3) * 5,
            x - 4.6 + sw,
            86 + (i % 3) * 5,
            x - 4.6 + sw * 0.4,
            58
          ],
          cols[i]
        );
        P.seg(c, x + 0.6, 40, x + 0.8 + sw * 0.7, 80, 0.6, 'rgba(30,10,30,.35)');
      }
      // open doors
      P.poly(c, [98, 24, 90, 18, 90, 115, 98, 108], '#8a4f38');
      P.poly(c, [164, 24, 172, 20, 172, 115, 164, 108], '#8a4f38');
      P.circ(c, 92.4, 68, 1.2, '#f0c08a');
      // Concha
      const lean = 0.5 + v * 1.4,
        sx = 58 + lean,
        sy = 57;
      P.limb(c, 51, 82, 44, 110, 15, 15, -1, 7.8, '#2f3a63', { shoe: '#f0e2c8' });
      P.limb(c, 56, 82, 65, 110, 15, 15, -1, 7.8, '#3a4877', { shoe: '#f0e2c8' });
      P.torso(c, sx - 1, sy, 53, 83, 20, 17, '#f0e2c8');
      if (!P.mono) {
        c.save();
        c.globalAlpha = 0.9;
        for (let y = 64; y < 82; y += 4.4) P.seg(c, 46 + (y - 60) * 0.02, y, 65, y, 1.2, '#c8503a');
        c.restore();
      }
      const hx = sx + 5,
        hy = sy - 14 - v * 0.6;
      P.head(c, hx, hy, {
        r: 9.6,
        dir: 0.95,
        tilt: 0.04,
        skin: '#c98558',
        style: 'long',
        hair: '#2c1420',
        eyes: 'closed',
        mouth: 'none',
        brow: -0.5 * v,
        flush: 0.25 + 0.5 * puff
      });
      if (!P.mono) P.circ(c, hx + 6.6, hy + 4.4, 2 + 1.7 * puff, '#d4906a');
      // trumpet, straight into the wool
      const mx = hx + 10,
        my = hy + 4.2,
        w = v * sin(s.t * 31) * 0.25;
      c.save();
      c.translate(mx, my + w);
      c.rotate(0.1);
      P.seg(c, 0, 0, 34, 0, 1.8, '#f2c14a');
      P.path(c, [10, 0, 10, 6.4, 26, 6.4, 26, 0], 1.8, '#d9a02e');
      for (let i = 0; i < 3; i++) {
        const dn = n && (n.m + i) % 3 !== 0 ? 1.6 : 0;
        P.seg(c, 15 + i * 3.4, -2.6 + dn, 15 + i * 3.4, 7, 1.7, '#f8dc8a', 'butt');
      }
      P.blob(c, [32, -1, 40, -3, 45, -7.4, 46.4, 0, 45, 7.4, 40, 3, 32, 1], '#f2c14a');
      c.restore();
      P.limb(c, sx + 2, sy + 5, mx + 17, my + 6.5, 13, 13, 1, 5.6, '#f0e2c8', { hand: '#c98558', r: 3.1 });
      P.limb(c, sx - 5, sy + 6, mx + 12, my + 8.5, 14, 14, 1, 5.8, '#e4d2b2', { hand: '#c98558', r: 3.2 });
    },
    air(c, s) {
      P.glowAt(c, 54, 18, 56, '255,232,170', 0.55);
      const v = s.voice();
      if (v > 0.1)
        for (let i = 0; i < 4; i++) {
          const k = (s.t * 0.8 + i * 0.25) % 1;
          P.circ(c, 118 + sin(i * 9) * 10 + k * 14, 48 - k * 26 + i * 4, 1 * (1 - k), `rgba(255,240,210,${0.6 * v * (1 - k)})`);
        }
    }
  };

  /* ---------- Teodor Blum knows one nocturne ---------- */

  R.piano = {
    glow: [255, 196, 96],
    lamp: [120, 34, 138],
    dim: '#5a2038',
    cast: ['#a96f30', -6, 3],
    back(c) {
      P.shell(c, { wall: '#d79a48', paper: 'damask', ink: '#cb8c3c', floor: '#5f3026', skirt: '#8a4a30', boards: 'rgba(40,10,20,.3)' });
      P.rug(c, 74, 115, 62, 7, '#6a2f4a', '#e6b765');
      P.frame(c, 18, 18, 24, 30, '#5f3026', '#efd9a4', 0, (q) => {
        P.circ(q, 0, -4, 5.4, '#e0b48c');
        P.blob(q, [-9, 14, -7, 3, 7, 3, 9, 14], '#3a2030');
        P.blob(q, [-7, -5, -5, -13, 5, -13, 7, -5, 4, -8, -4, -8], '#3a2030');
      });
      P.frame(c, 54, 24, 14, 14, '#5f3026', '#e9e0cc', 0.05);
      // piles of the same sheet music
      for (let i = 0; i < 9; i++) P.rect(c, 8 + (i % 3), 107 - i * 1.7, 22, 1.3, i % 2 ? '#f3e7c8' : '#ddcba0');
    },
    play(c, s) {
      const lh = s.last((e) => e.hand === 0),
        rh = s.last((e) => e.hand === 1),
        nl = s.next((e) => e.hand === 0),
        nr = s.next((e) => e.hand === 1);
      const dip = (l, n) => (l.age < 0.12 ? 1 : 0) + (n.eta < 0.16 ? -1.6 * sin((1 - n.eta / 0.16) * PI * 0.8) : 0);
      const reach = (l, base) => base + clamp(((l.e ? l.e.m : 60) - 60) / 40, -1, 1) * 2.4;
      const sway = sin((s.t * PI) / 2) * 1.8,
        nod = s.pulse((e) => e.v > 0.4, 0.3) * 1.3;
      // piano, from the side
      P.rect(c, 108, 46, 40, 62, '#2f1a22');
      P.rect(c, 105, 43, 46, 4.4, '#43262c');
      P.rect(c, 111, 51, 34, 24, '#3a2028');
      P.rect(c, 111, 84, 34, 20, '#3a2028');
      P.rect(c, 105, 106, 46, 4, '#43262c');
      P.poly(c, [88, 76, 110, 74, 110, 84, 88, 82], '#43262c');
      P.rect(c, 88, 74.6, 21, 2.4, '#fbf2dc');
      P.seg(c, 92, 83, 94, 108, 3.4, '#43262c');
      if (!P.mono) for (let i = 0; i < 6; i++) P.rect(c, 90 + i * 3.1, 73.6, 1.5, 1.6, '#241219');
      // music stand
      P.poly(c, [98, 70, 104, 48, 107, 48, 103, 71], '#fbf2dc');
      // metronome, candles
      P.poly(c, [136, 43, 146, 43, 143.4, 27, 138.6, 27], '#7a4430');
      P.seg(c, 141, 41, 141 + sin(s.t * PI) * 5.2, 28, 0.9, '#f2cf7d');
      P.rect(c, 112, 40.6, 12, 2.4, '#e6b765');
      for (let i = 0; i < 3; i++) P.rect(c, 112.6 + i * 4.3, 33 - (i === 1 ? 4 : 0), 2.4, 8 + (i === 1 ? 4 : 0), '#fbf2dc');
      // stool, player
      P.ell(c, 56, 92, 13, 3.4, '#7a2f3a');
      P.seg(c, 56, 94, 56, 104, 3, '#43262c');
      P.path(c, [47, 111, 56, 103, 65, 111], 2.4, '#43262c');
      P.blob(c, [44, 88, 38, 104, 36, 112, 42, 110, 52, 92], '#2a2438');
      P.limb(c, 58, 88, 84, 109, 17, 18, -1, 8, '#2a2438', { shoe: '#160f1c' });
      const sx = 60 + sway,
        sy = 60 + nod * 0.4;
      P.torso(c, sx, sy, 56, 88, 20, 17, '#2a2438');
      P.head(c, sx + 6, sy - 14 + nod, {
        r: 9.8,
        dir: 0.88,
        tilt: 0.1 + sway * 0.02 + nod * 0.03,
        skin: '#f0c7a4',
        style: 'tall',
        hair: '#efe9e2',
        eyes: 'closed',
        mouth: 'smile',
        brow: -0.6,
        browCol: '#cfc8c0',
        tache: '#efe9e2'
      });
      P.poly(c, [sx + 4, sy - 1, sx + 10, sy + 3, sx + 6, sy + 12], '#fbf2dc');
      const rx = reach(rh, 98),
        lx = reach(lh, 93);
      P.limb(c, sx + 1, sy + 6, rx, 73 + dip(rh, nr) * 1.3, 15, 15, 1, 5.6, '#1f1a2c', { hand: '#f0c7a4', r: 3 });
      P.limb(c, sx - 3, sy + 7, lx, 74.6 + dip(lh, nl) * 1.3, 15, 15, 1, 6, '#342d46', { hand: '#f0c7a4', r: 3.1 });
    },
    air(c, s) {
      for (let i = 0; i < 3; i++) P.flame(c, 113.8 + i * 4.3, 33 - (i === 1 ? 4 : 0), s.t, i * 2);
      P.glowAt(c, 118, 28, 52, '255,220,140', 0.62 + 0.04 * sin(s.t * 13));
    }
  };

  /* ---------- Wren Castellanos tunes to the fridge ---------- */

  R.cello = {
    glow: [255, 120, 128],
    lamp: [70, 14, 150],
    dim: '#471434',
    cast: ['#a34152', 6, 3],
    back(c) {
      P.shell(c, { wall: '#c65a66', paper: 'floral', ink: '#d27680', ink2: '#f0c9a8', floor: '#e6d2bc', checks: '#7a3448', skirt: '#f0dcc8' });
      P.pendant(c, 70, 2, '#f0dcc8', '#fff4d8', 0);
      // shelf
      P.rect(c, 8, 34, 36, 2.4, '#7a3448');
      P.rr(c, 11, 24, 7, 10, 1.5, '#8fc0b0');
      P.rr(c, 20, 26, 6, 8, 1.5, '#f0c060');
      P.rr(c, 28, 22, 5, 12, 1, '#e58a6a');
      P.circ(c, 38.5, 30, 3.8, '#f0dcc8');
      // fridge
      P.rr(c, 122, 32, 38, 78, 5, '#a8d6c8');
      P.rect(c, 122, 58, 38, 1.4, '#6fa898');
      P.rr(c, 126, 44, 2.6, 10, 1.2, '#f6fbf2');
      P.rr(c, 126, 63, 2.6, 16, 1.2, '#f6fbf2');
      P.rect(c, 125, 109, 5, 3, '#3a2030');
      P.rect(c, 152, 109, 5, 3, '#3a2030');
      P.rect(c, 138, 65, 13, 16, '#fff6e0');
      P.circ(c, 144, 65, 1.4, '#e0483a');
      P.path(c, [140, 78, 143, 71, 146, 76, 149, 69], 0.9, '#4a5a9a');
      P.rr(c, 128, 24, 12, 8, 1.4, '#e0a94b');
      P.rr(c, 143, 21, 9, 11, 1.4, '#8a3f5a');
    },
    play(c, s) {
      const n = s.note(),
        v = s.voice(),
        dir = n ? (n.i % 2 ? 1 : -1) : s.mem.d || 1,
        p = n ? n.p : 1;
      if (n) s.mem.d = dir;
      s.mem.b = (s.mem.b === undefined ? 0 : s.mem.b) + ((n ? lerp(-1, 1, p) * dir : 0) - (s.mem.b || 0)) * 0.35;
      const bow = s.mem.b,
        lean = bow * 2,
        vib = v * sin(s.t * 33) * 0.7;
      // music stand
      P.seg(c, 28, 74, 28, 111, 1.8, '#3a2030');
      P.path(c, [20, 113, 28, 106, 36, 113], 1.8, '#3a2030');
      P.poly(c, [14, 56, 40, 52, 43, 72, 17, 76], '#3a2030');
      P.poly(c, [17, 58, 38, 55, 40, 69, 19, 72], '#fff6e0');
      if (!P.mono) for (let i = 0; i < 3; i++) P.seg(c, 20 + i * 0.4, 61 + i * 3.4, 37 + i * 0.4, 58.6 + i * 3.4, 0.6, '#b08a90');
      // chair, legs, body
      P.rect(c, 62, 88, 32, 4, '#7a4430');
      P.seg(c, 64, 91, 61, 112, 2.6, '#7a4430');
      P.seg(c, 92, 91, 95, 112, 2.6, '#7a4430');
      P.torso(c, 78 + lean * 0.5, 53, 78, 88, 21, 19, '#2f6f78');
      P.limb(c, 72, 87, 56, 112, 17, 17, 1, 8.4, '#e0b04a', { shoe: '#3a2030', dir: -1 });
      P.limb(c, 85, 87, 102, 112, 17, 17, -1, 8.4, '#e0b04a', { shoe: '#3a2030' });
      const hx = 75 + lean,
        hy = 39 - v * 0.5;
      P.head(c, hx, hy, {
        r: 9.8,
        dir: 0.2,
        tilt: -0.12 + lean * 0.03,
        skin: '#a86a48',
        style: 'curly',
        hair: '#2c1420',
        eyes: 'closed',
        mouth: v > 0.6 ? 'smile' : 'flat',
        brow: -0.5 * v,
        flush: 0.3
      });
      // cello
      c.save();
      c.translate(80, 86);
      c.rotate(0.2);
      P.seg(c, 0, 20, 0, 29, 1.2, '#3a2030');
      P.blob(
        c,
        [
          -6, -16, 0, -18, 6, -16, 10.5, -11, 8.4, -2, 10, 3, 14.5, 9, 13, 18, 6, 22, 0, 22.6, -6, 22, -13, 18, -14.5, 9, -10, 3, -8.4, -2, -10.5, -11
        ],
        '#b5562c'
      );
      if (!P.mono) {
        P.blob(c, [-5, -13, 0, -15, 4, -13, 7, -9, 5, -2, 0, 4, -6, 4, -5, -2, -8, -9], '#cc6e3a');
        P.curve(c, [-6, 0, -7.4, 4, -5, 8], 0.9, '#3a1418');
        P.curve(c, [6, 0, 7.4, 4, 5, 8], 0.9, '#3a1418');
        P.rect(c, -3, 6, 6, 1.4, '#f0c9a8');
      }
      P.poly(c, [-1.6, 2, 1.6, 2, 1.3, -44, -1.3, -44], '#3a1c1c');
      P.circ(c, 0, -46, 2.6, '#b5562c');
      P.seg(c, -4, -42, 4, -42, 1.2, '#3a1c1c');
      if (!P.mono) for (const x of [-0.8, 0.8]) P.seg(c, x + vib * 0.25, -40, x, 15, 0.3, '#ffe9c8');
      c.restore();
      // left hand on the neck, right hand on the bow
      const pos = n ? clamp((n.m - 50) / 24, 0, 1) : 0.4,
        ny = 50 + pos * 18,
        nx = 80 + (86 - ny) * 0.2;
      P.limb(c, 87 + lean * 0.4, 58, nx + 1.4 + vib * 0.3, ny + vib, 13, 13, -1, 5.8, '#2f6f78', { hand: '#a86a48', r: 3.2 });
      const bx = 60 + bow * 13,
        by = 88 + bow * 2.4;
      P.limb(c, 69 + lean * 0.4, 58, bx - 1, by - 1, 16, 16, 1, 5.8, '#3a828c', { hand: '#a86a48', r: 3.2 });
      P.seg(c, bx - 3, by, bx + 50, by - 5, 1.3, '#7a3a24');
      P.seg(c, bx, by + 1.7, bx + 49, by - 3.4, 0.7, '#fff6e0');
    },
    air(c, s) {
      P.glowAt(c, 70, 16, 58, '255,226,190', 0.5);
      // the fridge, holding its B flat
      const a = 0.28 + 0.14 * sin(s.t * 6);
      for (let i = 0; i < 3; i++)
        P.curve(c, [113 - i * 4, 62 + i * 2, 111 - i * 4, 70, 113 - i * 4, 78 - i * 2], 0.9, `rgba(210,255,240,${a * (1 - i * 0.28)})`);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
