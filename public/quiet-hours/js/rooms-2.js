/* Quiet Hours: rooms, part two. See rooms-1.js for how a room is put together. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    R = (QH.rooms = QH.rooms || {});
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, abs, min, max, floor } = Math;

  /* ---------- Lou Marchetti believes the flat below is empty ---------- */

  R.tap = {
    glow: [255, 236, 170],
    lamp: [84, 18, 140],
    dim: '#74355a',
    cast: ['#c9a763', 5, 3],
    back(c) {
      P.shell(c, { wall: '#f0d596', paper: 'panel', ink: '#dcbb74', floor: '#c07a45', skirt: '#fff1cf', boards: 'rgba(90,30,20,.35)' });
      // mirror and barre
      P.rect(c, 10, 18, 46, 78, '#b5744a');
      P.rect(c, 13, 21, 40, 72, '#c4dfdc');
      P.poly(c, [16, 88, 36, 24, 44, 24, 24, 88], 'rgba(255,255,255,.4)');
      P.poly(c, [30, 90, 48, 34, 51, 34, 34, 90], 'rgba(255,255,255,.3)');
      P.seg(c, 4, 66, 62, 66, 2, '#8a4a30');
      // a poster of better days
      P.rect(c, 122, 16, 34, 48, '#c8402f');
      P.rect(c, 124, 18, 30, 44, '#f7e6bf');
      P.circ(c, 139, 36, 11, '#e6a83a');
      P.path(c, [139, 28, 139, 40, 133, 51], 2.4, '#2c1a2a');
      P.path(c, [139, 40, 146, 50], 2.4, '#2c1a2a');
      P.path(c, [130, 34, 139, 31, 149, 27], 2, '#2c1a2a');
      P.circ(c, 139, 26, 2.8, '#2c1a2a');
      P.rect(c, 127, 55, 24, 2, '#c8402f');
      P.rect(c, 131, 58.4, 16, 1.4, '#c8402f');
      // chair pushed to the wall with a jacket on it
      P.path(c, [148, 112, 148, 74, 164, 74, 164, 112], 2.4, '#7a3f2a');
      P.rect(c, 146, 91, 20, 3.4, '#7a3f2a');
      P.blob(c, [146, 72, 166, 72, 168, 94, 144, 94], '#4a5a8a');
      P.pendant(c, 84, 0, '#fff1cf', '#ffffff', 0);
    },
    play(c, s) {
      const any = (e) => true,
        n = s.next(any),
        l = s.last(any);
      // Each foot rises before its own next hit and lands on it.
      const foot = (k) => {
        const f = (e) => e.foot === k,
          nx = s.next(f),
          la = s.last(f);
        const big = nx.e && nx.e.k === 'heel' ? 1 : 0.6,
          up = nx.eta < 0.34 ? sin((1 - nx.eta / 0.34) * PI) : 0;
        return {
          y: 111 - up * 9 * big,
          x: (la.i % 2 ? 1 : -1) * 3 * Math.exp(-la.age / 0.5) + up * (k ? 6 : -6),
          hit: la.age < 0.13 ? 1 - la.age / 0.13 : 0
        };
      };
      const A = foot(0),
        B = foot(1),
        acc = s.pulse((e) => e.k === 'heel' && e.v > 0.8, 0.35);
      const bob = 1.6 * abs(sin(s.t * PI)) - acc * 2.2,
        cx = 90 + sin((s.t * PI) / 2) * 5,
        hip = 80 + bob;
      P.ell(c, cx, 113, 26, 3.4, 'rgba(120,50,30,.25)');
      P.limb(c, cx - 4, hip, cx - 9 + A.x, A.y, 16, 16, 1, 7.8, '#5a4a7a', { shoe: '#1e1420', dir: -1 });
      P.limb(c, cx + 4, hip, cx + 9 + B.x, B.y, 16, 16, -1, 7.8, '#6a5890', { shoe: '#1e1420' });
      const sx = cx + sin((s.t * PI) / 2) * 1.6,
        sy = 54 + bob;
      P.torso(c, sx, sy, cx, hip, 20, 15, '#fff6e2');
      P.poly(c, [sx - 8, sy + 3, sx - 2, sy + 2, sx - 1, hip, sx - 7, hip], '#c8402f');
      P.poly(c, [sx + 8, sy + 3, sx + 2, sy + 2, sx + 1, hip, sx + 7, hip], '#c8402f');
      if (!P.mono) {
        P.circ(c, sx, sy + 10, 0.8, '#f2cf7d');
        P.circ(c, sx, sy + 16, 0.8, '#f2cf7d');
      }
      const w = sin(s.t * PI) * 5,
        a = acc * 9;
      P.limb(c, sx - 8, sy + 4, sx - 25, sy + 6 - w - a, 13, 13, 1, 5.4, '#fff6e2', { hand: '#b87a52', r: 3 });
      P.limb(c, sx + 8, sy + 4, sx + 25, sy + 6 + w - a, 13, 13, -1, 5.4, '#fff6e2', { hand: '#b87a52', r: 3 });
      // cane
      const kx = sx + 25,
        ky = sy + 6 + w - a;
      P.seg(c, kx - 5, ky + 13, kx + 7, ky - 17, 1.7, '#2c1a2a');
      P.circ(c, kx + 7.4, ky - 18, 1.8, '#f2cf7d');
      P.poly(c, [sx - 4.4, sy + 1, sx, sy + 3.4, sx - 4.4, sy + 6], '#2c1a2a');
      P.poly(c, [sx + 4.4, sy + 1, sx, sy + 3.4, sx + 4.4, sy + 6], '#2c1a2a');
      P.head(c, sx + 1, sy - 13, {
        r: 9.4,
        dir: 0.3 * sin((s.t * PI) / 2),
        tilt: 0.09 * sin(s.t * PI),
        skin: '#b87a52',
        style: 'slick',
        hair: '#2c1a2a',
        eyes: 'closed',
        mouth: acc > 0.4 ? 'o' : 'smile',
        gape: 0.5,
        brow: -0.8,
        over: P.bowler('#3a2a4a', '#c8402f')
      });
      s.mem.a = A;
      s.mem.b = B;
      s.mem.x = cx;
    },
    air(c, s) {
      P.poly(c, [76, 14, 92, 14, 128, 118, 44, 118], 'rgba(255,248,210,.13)');
      const { a, b, x } = s.mem;
      for (const [f, fx] of [
        [a, x - 9],
        [b, x + 9]
      ])
        if (f && f.hit > 0)
          for (let i = -2; i <= 2; i++)
            if (i)
              P.seg(
                c,
                fx + f.x + i * 4,
                111,
                fx + f.x + i * (5 + 4 * (1 - f.hit)),
                111 - (3 - abs(i)) * 4 * f.hit,
                0.9,
                `rgba(255,250,225,${f.hit})`
              );
      P.glowAt(c, 84, 12, 44, '255,250,220', 0.5);
    }
  };

  /* ---------- Mr. Osgood is complaining, unfortunately in time ---------- */

  R.broom = {
    glow: [214, 226, 96],
    lamp: [128, 30, 134],
    dim: '#3f3a3a',
    cast: ['#8f8f42', -5, 3],
    back(c) {
      P.shell(c, { wall: '#b9b75c', paper: 'stripe', ink: '#adab50', floor: '#6d4a34', skirt: '#8a7a44', boards: 'rgba(40,20,20,.3)' });
      P.rect(c, -2, -2, 172, 6, '#e6e0c4');
      // years of this
      for (const [x, y, r] of [
        [64, 3, 5],
        [72, 2, 4],
        [58, 2, 3],
        [80, 3, 3]
      ])
        P.ell(c, x, y, r, r * 0.6, '#a89c78');
      P.path(c, [68, 4, 60, 12, 63, 18, 57, 25], 0.8, '#6d6a3a');
      P.path(c, [70, 4, 78, 10, 76, 16, 83, 22], 0.8, '#6d6a3a');
      P.path(c, [76, 16, 72, 22], 0.6, '#6d6a3a');
      // unmade bed
      P.rect(c, 104, 62, 5, 48, '#5a3524');
      P.rr(c, 108, 88, 64, 12, 3, '#efe6cc');
      P.blob(c, [108, 90, 112, 78, 126, 78, 134, 88, 132, 94, 110, 95], '#fffbe9');
      P.blob(c, [128, 96, 134, 82, 150, 86, 172, 80, 174, 108, 128, 108], '#7a8a5a');
      P.rect(c, 108, 100, 64, 4, '#5a3524');
      P.seg(c, 112, 102, 112, 112, 3, '#5a3524');
      P.frame(c, 82, 36, 20, 15, '#5a3524', '#e6dcb8', 0.12, (q) => {
        P.rect(q, -9, -6, 18, 12, '#7f9aa0');
        P.path(q, [-9, 3, -4, -2, 0, 2, 5, -4, 9, 3], 1.4, '#4a5a4a');
      });
    },
    play(c, s) {
      const n = s.next('thud'),
        l = s.last('thud');
      const back = n.eta < 0.4 ? sin((1 - n.eta / 0.4) * PI * 0.94) : 0,
        hit = Math.exp(-l.age / 0.1);
      const by = back * 13,
        bx = 68,
        cross = l.age < 0.5 ? 1 : 0;
      // chair
      P.rect(c, 34, 86, 34, 4, '#8a5533');
      P.seg(c, 37, 89, 34, 112, 2.8, '#8a5533');
      P.seg(c, 65, 89, 68, 112, 2.8, '#8a5533');
      P.seg(c, 36, 100, 66, 100, 1.8, '#74452b');
      P.path(c, [35, 88, 31, 56, 37, 56, 39, 88], 2.2, '#8a5533');
      const jx = hit * 0.6,
        sx = 48,
        sy = 47 + hit * 1.4 + back * 0.8;
      P.limb(c, 44, 66 + hit, 41, 84, 11, 10, 1, 8.4, '#dfe6ea', { shoe: '#c8503a', dir: -1 });
      P.limb(c, 51, 66 + hit, 56, 84, 11, 10, -1, 8.4, '#eef2f2', { shoe: '#c8503a' });
      P.hull(c, sx, sy + 7, 9.4, 48, 64 + hit, 11.4, '#eef2f2');
      if (!P.mono) {
        c.save();
        c.beginPath();
        c.arc(48, 60 + hit, 14, 0, TAU);
        c.rect(36, 42, 24, 22);
        c.clip();
        for (let y = 48; y < 78; y += 4.6) P.seg(c, 32, y + hit, 64, y + 0.8 + hit, 1.5, '#7f9fc0');
        c.restore();
      }
      P.head(c, 47 + jx, sy - 10 + hit, {
        r: 9.8,
        dir: 0.3,
        tilt: -0.14,
        skin: '#f0a98a',
        style: 'tufts',
        hair: '#8a8578',
        eyes: 'open',
        look: [0.3, -1],
        mouth: cross ? 'o' : 'frown',
        gape: 0.75 * hit + 0.25,
        brow: 0.9,
        browCol: '#6d685c',
        flush: 0.65,
        tache: '#8a8578'
      });
      // the broom, bristles down
      c.save();
      c.translate(bx, 4 + by);
      P.seg(c, 0, 0, 0, 62, 2.2, '#c98f4a');
      P.rect(c, -4, 60, 8, 4, '#c8402f');
      P.poly(c, [-4, 64, 4, 64, 7, 80, -7, 80], '#e6b765');
      if (!P.mono) for (let i = -2; i <= 2; i++) P.seg(c, i * 1.6, 65, i * 2.6, 79, 0.5, '#b0803a');
      c.restore();
      P.limb(c, 55, sy + 6, bx - 0.6, 41 + by, 10, 10, -1, 5.8, '#eef2f2', { hand: '#f0a98a', r: 3.3 });
      P.limb(c, 42, sy + 8, bx - 0.6, 56 + by, 15, 15, -1, 5.8, '#dfe6ea', { hand: '#f0a98a', r: 3.3 });
      // the lamp has been swinging since 1998
      const sw = (0.1 * sin(s.t * 5.2) + 0.08) * (0.35 + s.pulse('thud', 0.7)) + 0.12 * s.other('tap', 'heel', 0.4) * sin(s.t * 9);
      P.pendant(c, 128, 14, '#e0cf6a', '#fffbd0', sw);
    },
    air(c, s) {
      const l = s.last('thud');
      if (l.age < 1.1)
        for (let i = 0; i < 14; i++) {
          const h = QH.hash(l.i, i, 1),
            g = QH.hash(l.i, i, 2),
            y = 4 + 60 * l.age * l.age * (0.7 + g) + l.age * 8;
          P.circ(c, 68 + (h - 0.5) * 34 * (0.5 + l.age), y, 0.6 + g * 1.1, `rgba(255,252,232,${max(0, 1 - l.age / 1.1)})`);
        }
      if (l.age < 0.16) for (let i = -2; i <= 2; i++) P.seg(c, 68 + i * 5, 7, 68 + i * 9, 7 + 8 - abs(i) * 2, 1, 'rgba(255,255,235,.9)');
      P.glowAt(c, 128, 30, 50, '250,248,170', 0.5);
      const k = s.other('tap', 'heel', 0.25);
      if (k > 0.1) for (let i = 0; i < 5; i++) P.circ(c, 70 + i * 20, 6 + (1 - k) * 20, 0.8, `rgba(255,252,232,${k})`);
    }
  };

  /* ---------- Nonna Pia has not been told when to stop ---------- */

  QH.SCARF = ['#c8402f', '#f2c14a', '#2f7f86', '#f7e9cc', '#7a3f6a', '#e58a4a', '#4a5a9a', '#8fb05a'];
  R.knitter = {
    glow: [255, 170, 150],
    lamp: [136, 36, 142],
    dim: '#6b2a4e',
    cast: ['#c98276', -6, 3],
    back(c) {
      P.shell(c, {
        wall: '#f0b5a4',
        paper: 'floral',
        ink: '#e59e90',
        ink2: '#fff0dc',
        floor: '#8a4f3a',
        skirt: '#fff0dc',
        boards: 'rgba(70,20,30,.28)'
      });
      P.rug(c, 92, 115, 56, 7, '#5f8f8a', '#f7e3c0');
      // a shelf where everything wears something knitted
      P.rect(c, 12, 40, 46, 2.6, '#8a4f3a');
      P.blob(c, [16, 40, 15, 30, 20, 26, 28, 26, 33, 30, 32, 40], '#c8402f');
      P.circ(c, 24, 24.6, 2.4, '#fff0dc');
      P.path(c, [33, 32, 37, 31, 36, 27], 2, '#c8402f');
      P.seg(c, 16, 33, 32, 33, 1.6, '#fff0dc');
      P.rr(c, 42, 24, 11, 16, 3, '#2f7f86');
      P.seg(c, 42.5, 30, 52.5, 30, 1.6, '#f2c14a');
      P.seg(c, 42.5, 34, 52.5, 34, 1.6, '#f2c14a');
      P.rect(c, 45, 19, 5, 5, '#e9dcc4');
      P.frame(c, 76, 18, 18, 22, '#8a4f3a', '#fff0dc', -0.03, (q) => {
        P.circ(q, 0, -2, 4.6, '#e0b48c');
        P.blob(q, [-7, 11, -5, 3, 5, 3, 7, 11], '#7a3f6a');
        P.seg(q, -5, 3, 5, 3, 2.4, '#f2c14a');
      });
      P.frame(c, 62, 24, 11, 13, '#8a4f3a', '#fff0dc', 0.05, (q) => {
        P.circ(q, 0, 1, 3, '#a88');
        P.seg(q, -3, 4, 3, 4, 2, '#c8402f');
      });
      P.floorlamp(c, 150, 110, 82, '#ffe3a8', '#fffbe0', '#8a4f3a');
      // basket of wool
      P.blob(c, [18, 98, 46, 98, 43, 113, 21, 113], '#b98a4e');
      for (const [x, y, r, k] of [
        [24, 95, 5, 0],
        [33, 93, 6, 2],
        [41, 96, 4.6, 1],
        [30, 98, 4, 5]
      ]) {
        P.circ(c, x, y, r, QH.SCARF[k]);
        P.arc(c, x, y, r * 0.6, 0.3, 2.2, 0.6, 'rgba(255,255,255,.5)');
        P.arc(c, x, y, r * 0.75, 3.2, 5, 0.6, 'rgba(60,10,30,.3)');
      }
      for (let i = 0; i < 5; i++) P.seg(c, 20 + i * 6, 100, 21.4 + i * 5.4, 112, 0.6, '#8a5f30');
    },
    play(c, s) {
      const rock = 0.055 * sin((s.t * PI) / 1),
        px = 100,
        py = 110;
      const l = s.last('needle'),
        k = Math.exp(-l.age / 0.09),
        odd = l.i % 2;
      c.save();
      c.translate(px, py);
      c.rotate(rock);
      c.translate(-px, -py);
      // rocking chair, facing left
      P.path(c, [76, 113, 88, 115.5, 104, 115.5, 122, 111, 130, 106], 2.6, '#74452b');
      P.seg(c, 88, 95, 86, 114, 2.6, '#74452b');
      P.seg(c, 112, 95, 116, 113, 2.6, '#74452b');
      P.rect(c, 84, 92, 34, 4, '#8a5533');
      P.path(c, [113, 94, 124, 46], 3, '#74452b');
      P.path(c, [106, 93, 117, 47], 2, '#8a5533');
      P.path(c, [114, 46, 127, 48], 3.4, '#8a5533');
      P.path(c, [86, 80, 112, 79], 2.6, '#8a5533');
      P.seg(c, 88, 80, 88, 93, 2.2, '#74452b');
      // skirt and slippers
      P.blob(c, [90, 86, 114, 84, 118, 94, 96, 96, 91, 108, 72, 108, 76, 94], '#7a3f6a');
      P.ell(c, 74, 110, 6.4, 2.8, '#c8402f');
      P.ell(c, 84, 111, 6.4, 2.8, '#d9523f');
      P.torso(c, 106, 58, 105, 88, 21, 21, '#5f8f8a');
      P.blob(c, [94, 60, 102, 51, 114, 52, 119, 62, 117, 76, 107, 69, 96, 76], '#fff0dc');
      if (!P.mono)
        for (let i = 0; i < 5; i++) P.seg(c, 97 + i * 4.6, 72 - abs(i - 2) * -1.4, 96.6 + i * 4.8, 75.6 - abs(i - 2) * -1.4, 0.8, '#e6cfae');
      P.head(c, 101, 44, {
        r: 9.6,
        dir: -0.75,
        tilt: -0.12,
        skin: '#f0c3a2',
        style: 'bun',
        hair: '#f4f0ea',
        eyes: 'closed',
        specs: '#8a4f3a',
        mouth: 'smile',
        flush: 0.45
      });
      // the scarf on the needles
      const nx = 84,
        ny = 77;
      P.blob(c, [nx - 6, ny, nx + 7, ny, nx + 8, ny + 12, nx + 3, ny + 26, nx - 9, ny + 26, nx - 5, ny + 12], '#c8402f');
      if (!P.mono) {
        P.path(c, [nx - 5.6, ny + 6, nx + 7.4, ny + 6], 3, '#f2c14a');
        P.path(c, [nx - 5, ny + 13, nx + 7, ny + 13], 3, '#2f7f86');
        P.path(c, [nx - 6, ny + 20, nx + 5, ny + 20], 3, '#f7e9cc');
      }
      const u = odd ? k * 2.6 : 0,
        v = odd ? 0 : k * 2.6;
      P.seg(c, nx - 11, ny - 6 - u, nx + 5, ny + 1.4, 1.1, '#e9e2cf');
      P.circ(c, nx - 11.4, ny - 6.2 - u, 1.2, '#c8402f');
      P.seg(c, nx + 13, ny - 7 - v, nx - 3, ny + 1.4, 1.1, '#e9e2cf');
      P.circ(c, nx + 13.4, ny - 7.2 - v, 1.2, '#c8402f');
      P.limb(c, 101, 63, nx + 5, ny - 1 - v * 0.6, 14, 13, -1, 5.6, '#4f7a76', { hand: '#f0c3a2', r: 2.9 });
      P.limb(c, 110, 64, nx + 1, ny + 1 - u * 0.6, 17, 16, -1, 5.6, '#5f8f8a', { hand: '#f0c3a2', r: 2.9 });
      c.restore();
      // and the rest of it, on its way out of the window
      const pts = [82, 102, 74, 110, 60, 111, 58, 116, 74, 118, 84, 124],
        cols = QH.SCARF;
      if (P.mono) P.curve(c, pts, 10, '#000');
      else {
        P.curve(c, pts, 10.5, 'rgba(60,16,30,.35)');
        P.curve(c, pts, 9.6, cols[0]);
        c.save();
        c.setLineDash([5, 35]);
        c.lineCap = 'butt';
        for (let i = 1; i < 8; i++) {
          P.trace(c, pts, false);
          c.lineCap = 'butt';
          c.lineDashOffset = -i * 5;
          c.lineWidth = 9.6;
          c.strokeStyle = cols[i];
          c.stroke();
        }
        c.restore();
      }
      P.curve(c, [nx + 10, ny - 2, 78, 96, 60, 104, 41, 97], 0.8, '#c8402f');
    },
    air(c) {
      P.glowAt(c, 150, 38, 50, '255,238,190', 0.6);
    }
  };

  /* ---------- The Sørensen twins, first to eleven ---------- */

  R.pingpong = {
    glow: [120, 236, 214],
    lamp: [84, 16, 146],
    dim: '#17405c',
    cast: ['#378a83', 5, 3],
    back(c) {
      P.shell(c, { wall: '#4fada4', paper: 'dots', ink: '#5fb8ae', floor: '#d08a52', skirt: '#e9f6ec', boards: 'rgba(90,30,20,.3)' });
      P.rr(c, 58, 13, 52, 21, 2, '#16323e');
      P.rect(c, 83.4, 15, 1.2, 17, '#4fada4');
      P.rr(c, 8, 20, 18, 26, 1, '#f7e6bf');
      P.circ(c, 17, 31, 6, '#e0483a');
      P.rect(c, 11, 40, 12, 1.6, '#16323e');
      P.path(c, [140, 24, 158, 24, 158, 46], 1.6, '#e9f6ec');
      P.blob(c, [142, 25, 150, 25, 151, 40, 141, 40], '#e0a94b');
      P.blob(c, [151, 25, 157, 25, 158, 37, 150, 37], '#c8503a');
    },
    play(c, s) {
      // Work out where the ball is from the hits either side of it.
      const bk = (e) => e.k === 'bat' || e.k === 'table' || e.k === 'floor';
      const a = s.last(bk),
        b = s.next(bk),
        LX = 30,
        RX = 138,
        TY = 78;
      const spot = (q) => {
        if (!q) return null;
        if (q.k === 'bat') return [q.side ? RX : LX, 63];
        if (q.k === 'table') return [q.side ? 116 : 52, TY];
        return q.side ? [lerp(140, 164, clamp((q.g - 18) / 5, 0, 1)), 112] : [lerp(26, 4, clamp((q.g - 12) / 10, 0, 1)), 112];
      };
      let ball = null;
      const A = spot(a.e),
        B = spot(b.e);
      if (A && B) {
        const T = a.age + b.eta,
          p = clamp(a.age / T, 0, 1),
          h = a.e.k === 'floor' || b.e.k === 'floor' ? 30 * T * T * 4 : a.e.k === 'bat' ? 30 : 12;
        ball = [lerp(A[0], B[0], p), lerp(A[1], B[1], p) - h * 4 * p * (1 - p) * (a.e.k === 'floor' ? min(1, T * 2.2) : 1)];
      }
      s.mem.ball = ball;
      const miss = a.e && a.e.k === 'floor',
        loser = miss ? a.e.side : -1;
      const twin = (k) => {
        const f = (e) => e.k === 'bat' && e.side === k,
          nx = s.next(f),
          la = s.last(f),
          d = k ? -1 : 1;
        const wind = nx.eta < 0.4 ? sin((1 - nx.eta / 0.4) * PI * 0.5) : 0,
          follow = Math.exp(-la.age / 0.14);
        const x = k ? 152 : 16,
          sad = loser === k,
          glad = miss && !sad,
          sh = sad ? 1 : 0,
          hop = abs(sin(s.t * PI * 2 + k)) * 1.2 - (glad ? abs(sin(s.t * 9)) * 6 : 0);
        P.limb(c, x - 3, 86 + hop, x - 5, 110 + min(0, hop), 13, 13, 1, 6.4, '#2c3a5a', { shoe: '#fff6e2', dir: d });
        P.limb(c, x + 3, 86 + hop, x + 6, 110 + min(0, hop), 13, 13, -1, 6.4, '#384872', { shoe: '#fff6e2', dir: d });
        const sy = 63 + hop + sh * 2,
          sx = x + d * 1.5;
        const col = k ? '#e0483a' : '#f2c14a';
        P.torso(c, sx, sy, x, 87 + hop, 17, 14, col);
        if (!P.mono) for (let y = 70; y < 88; y += 5) P.seg(c, x - 6.4, y + hop, x + 6.4, y + hop, 1.5, '#fff6e2');
        P.head(c, sx + d, sy - 11 + sh * 2, {
          r: 8.8,
          dir: d * 0.7,
          tilt: sh * 0.4 * d,
          skin: '#f7cfb0',
          style: 'bowl',
          hair: '#f0d27a',
          eyes: glad ? 'closed' : sad ? 'dead' : 'dot',
          mouth: glad ? 'smile' : sad ? 'frown' : 'flat',
          brow: miss ? 0 : 0.6,
          flush: 0.5
        });
        let hx = (k ? RX : LX) - d * (wind * 5 - follow * 6) - d * 2,
          hy = 66 + wind * 5 - follow * 9;
        if (glad) {
          hx = sx + d * 8;
          hy = sy - 24 + hop;
        } else if (sad) {
          hx = sx + d * 6;
          hy = sy + 24;
        }
        const L = P.limb(c, sx + d * 6, sy + 5, hx - d * 3, hy + 2, 10, 10, d, 5, col, { hand: '#f7cfb0', r: 2.7 });
        c.save();
        c.translate(L.x + d * 2, L.y - 2);
        c.rotate(d * (0.35 - wind * 0.7 + follow * 0.8));
        P.seg(c, 0, 1, 0, 4, 2, '#c98f4a');
        P.ell(c, 0, -4, 5, 6, k ? '#2c3a5a' : '#c8302f');
        c.restore();
        P.limb(c, sx - d * 6, sy + 5, glad ? sx - d * 9 : sx - d * 10, glad ? sy - 22 + hop : sy + 18, 10, 10, d, 5, col, {
          hand: '#f7cfb0',
          r: 2.7
        });
      };
      twin(0);
      twin(1);
      // table
      P.poly(c, [34, 80, 134, 80, 138, 86, 30, 86], '#1f6a50');
      P.rect(c, 30, 86, 108, 3, '#154a3c');
      P.poly(c, [34, 80, 134, 80, 134.8, 81.2, 33.2, 81.2], '#e9f6ec');
      for (const x of [40, 126]) P.seg(c, x, 89, x, 112, 3, '#154a3c');
      P.seg(c, 40, 101, 126, 101, 1.6, '#154a3c');
      P.rect(c, 83, 71, 2, 14, '#e9f6ec');
      if (!P.mono) {
        P.rect(c, 79, 72, 10, 9, 'rgba(240,255,250,.35)');
      }
    },
    air(c, s) {
      P.glowAt(c, 84, 4, 60, '235,255,248', 0.5);
      const b = s.mem.ball;
      if (b) {
        P.circ(c, b[0], b[1], 2.5, '#fffdf2');
        P.circ(c, b[0] - 0.7, b[1] - 0.7, 0.9, '#ffffff');
      }
      // The score, which nobody remembers starting.
      const games = floor(s.bar / 8) - floor(s.since / QH.BAR / 8),
        odd = floor(s.bar / 8) % 2,
        L1 = 4085 + ((games + 1 - odd) >> 1),
        R1 = 4085 + ((games + odd) >> 1);
      c.font = '700 13px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffd98a';
      c.fillText(String(L1), 71, 24);
      c.fillText(String(R1), 97.6, 24);
    }
  };

  /* ---------- Big Anselm, hot water since two ---------- */

  R.shower = {
    glow: [206, 255, 232],
    lamp: [78, 18, 148],
    dim: '#2a5a72',
    cast: ['#a4cdbb', 5, 2],
    back(c) {
      P.shell(c, { wall: '#d3efdf', paper: 'tile', ink: '#b4dac8', floor: '#5f9a94', checks: '#e9f6ec', skirt: '#4f8f8a' });
      P.rect(c, -2, 64, 172, 3, '#4f8f8a');
      P.rect(c, -2, 69, 172, 1.2, '#4f8f8a');
      P.rr(c, 8, 20, 24, 30, 12, '#4f8f8a');
      P.rr(c, 10, 22, 20, 26, 10, '#eafaf4');
      P.poly(c, [13, 42, 22, 24, 26, 24, 17, 44], '#ffffff');
      P.path(c, [8, 60, 8, 66], 1.4, '#c9a05a');
      P.rr(c, 10, 58, 5, 9, 1, '#e0483a');
      P.rr(c, 17, 61, 7, 6, 1, '#f2c14a');
      P.rug(c, 34, 116, 24, 5, '#e58a6a', '#fff0dc');
      // pipe
      P.path(c, [143, 100, 143, 14, 122, 14, 122, 19], 2.6, '#c9a05a');
      P.poly(c, [114, 24, 130, 24, 126, 19, 118, 19], '#d9b36a');
      P.circ(c, 143, 72, 3.4, '#d9b36a');
      P.circ(c, 143, 81, 3.4, '#d9b36a');
    },
    play(c, s) {
      const n = s.note(),
        v = s.voice(),
        sw = sin((s.t * PI) / 2) * 2.4,
        up = v * 1.6;
      // Anselm
      const x = 96 + sw,
        y = 58 - up;
      P.hull(c, x, y + 10, 16, 95, 84, 19, '#f0b594');
      if (!P.mono) {
        P.arc(c, x - 7, y + 14, 4, 0.5, 2.4, 0.8, '#d98f70');
        P.arc(c, x + 7, y + 14, 4, 0.7, 2.6, 0.8, '#d98f70');
      }
      P.limb(c, x - 13, y + 5, x - 27, y - 14 - up * 3, 15, 15, 1, 8.4, '#f0b594', { hand: '#f0b594', r: 4 });
      const gape = v * clamp(0.45 + (n ? n.p : 0) * 0.7, 0, 1);
      P.head(c, x - 1, y - 12, {
        r: 11.4,
        dir: -0.35,
        tilt: -0.1 - v * 0.08,
        skin: '#f0b594',
        style: 'none',
        eyes: 'closed',
        mouth: v > 0.08 ? 'o' : 'smile',
        gape,
        brow: -0.9 * v - 0.1,
        browCol: '#7a3f2a',
        flush: 0.6,
        tache: '#7a3f2a',
        over: (q) => {
          for (const [a, b, r] of [
            [-0.8, -0.55, 0.4],
            [-0.3, -0.95, 0.5],
            [0.35, -1.05, 0.52],
            [0.85, -0.6, 0.4],
            [0.1, -1.45, 0.42],
            [-0.5, -1.25, 0.34]
          ])
            P.circ(q, a, b, r, '#ffffff');
          for (const [a, b, r] of [
            [-0.1, -1.2, 0.2],
            [0.5, -0.9, 0.22]
          ])
            P.circ(q, a, b, r, '#e4f4f4');
        }
      });
      // brush for a microphone
      P.limb(c, x + 13, y + 7, x - 9, y + 5 - v, 14, 15, 1, 8.4, '#f6bfa0', { hand: '#f6bfa0', r: 4 });
      if (!P.mono) P.arc(c, x + 1, y + 21, 7, 0.2, 1.4, 0.7, '#d98f70');
      c.save();
      c.translate(x - 10.5, y + 4 - v);
      c.rotate(-0.35);
      P.seg(c, 0, 9, 0, -4, 2.8, '#c98f4a');
      P.rr(c, -3.6, -13, 7.2, 10, 3, '#c98f4a');
      P.rr(c, -5.4, -12, 2.4, 8, 1, '#fff6e2');
      c.restore();
      // tub
      P.blob(c, [36, 84, 154, 84, 152, 98, 142, 109, 48, 109, 38, 98], '#ffffff');
      P.rr(c, 32, 80, 126, 6, 3, '#f2fbf6');
      if (!P.mono) {
        P.blob(c, [42, 90, 148, 90, 146, 97, 138, 104, 54, 104, 44, 97], '#e4f2ec');
      }
      for (const q of [52, 138]) P.blob(c, [q - 5, 106, q + 5, 106, q + 6, 113, q - 6, 113], '#c9a05a');
      for (const [a, b, r] of [
        [48, 79, 4],
        [55, 77, 5],
        [62, 79, 4],
        [118, 79, 4],
        [126, 77, 5.4],
        [134, 79, 4.4],
        [142, 80, 3]
      ])
        P.circ(c, a, b, r, '#ffffff');
      // duck, singing along
      const dk = v > 0.1 ? sin(s.t * 21) * 0.6 : 0;
      P.blob(c, [66, 80, 67, 74, 72, 74, 79, 71, 80, 77, 76, 80.4], '#f7d23a');
      P.circ(c, 69.6, 71 + dk, 4, '#f7d23a');
      P.poly(c, [66.2, 70 + dk, 61.6, 70.4 + dk - v * 1.4, 66, 71.6 + dk], '#f08a3a');
      P.poly(c, [66.2, 72 + dk, 62.4, 73 + dk + v * 1.4, 66.4, 73.2 + dk], '#f08a3a');
      if (!P.mono) P.circ(c, 68.6, 70 + dk, 0.7, '#1c2a3a');
      // curtain, drawn just enough
      const cw = (i) => sin(s.t * 1.6 + i) * 1.2;
      P.seg(c, 28, 9, 172, 9, 1.8, '#c9a05a');
      P.blob(c, [146, 9, 170, 9, 171, 60, 170, 110, 160 + cw(0), 112, 151 + cw(1), 109, 147 + cw(2), 60], '#f08a6a');
      if (!P.mono) {
        for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) P.circ(c, 153 + i * 10 + (j % 2) * 4 + cw(j) * 0.5, 20 + j * 13, 2.6, '#fff0dc');
        P.curve(c, [156, 10, 155 + cw(1) * 0.6, 60, 157, 110], 0.9, 'rgba(140,40,40,.4)');
      }
    },
    air(c, s) {
      for (let i = 0; i < 15; i++) {
        const q = (s.t * 2.4 + i * 0.37) % 1,
          x = 114 + (i % 8) * 2.1,
          x2 = x + ((i % 8) - 3.5) * 2.4;
        P.seg(c, lerp(x, x2, q), 25 + q * 52, lerp(x, x2, q + 0.09), 25 + (q + 0.09) * 52, 0.7, 'rgba(240,255,255,.75)');
      }
      for (let i = 0; i < 7; i++) {
        const k = (s.t * 0.09 + i / 7) % 1,
          a = 0.3 * sin(k * PI);
        P.ell(c, 40 + i * 17 + sin(s.t * 0.5 + i) * 7, 84 - k * 80, 15 + k * 12, 9 + k * 7, `rgba(255,255,255,${a})`);
      }
      P.glowAt(c, 78, 12, 54, '255,255,245', 0.4);
    }
  };

  /* ---------- The Pikes, flooded in March ---------- */

  const swim = (c, x, y, k, dir, wag, cols, extra) => {
    c.save();
    c.translate(x, y);
    c.scale(k * dir, k);
    P.blob(c, [-13, 0, -22, -7 + wag * 3, -20, wag * 2, -22, 7 + wag * 3], cols[1]);
    P.blob(c, [14, 0, 8, -6, -2, -7.4, -11, -3 + wag * 0.4, -14, wag * 0.6, -11, 3 + wag * 0.4, -2, 7.4, 8, 6], cols[0]);
    P.blob(c, [4, -6.4, -2, -11, -8, -8 - wag, -6, -5], cols[1]);
    if (!P.mono) {
      P.blob(c, [10, 3, 2, 6.2, -8, 3, -2, 2], cols[2]);
      P.circ(c, 8, -1.6, 2.3, '#fff');
      P.circ(c, 8.8, -1.6, 1.2, '#1a2030');
      for (let i = 0; i < 3; i++) P.arc(c, 1 - i * 4.4, 0, 3, -1.1, 1.1, 0.7, cols[1]);
    }
    P.blob(c, [1, 2, -3, 6 + wag, -6, 7, -2, 1], cols[1]);
    if (extra) extra(c);
    c.restore();
  };
  R.fish = {
    glow: [70, 190, 255],
    lamp: [120, 30, 150],
    dim: '#0a2458',
    cast: ['#1f7f9e', 4, 5],
    back(c) {
      P.shell(c, { wall: '#3aa7c4', paper: 'stripe', ink: '#349cba', floor: '#d9c08a', skirt: '#2a86a4' });
      P.ell(c, 40, 106, 40, 5, '#e6d09c');
      P.ell(c, 130, 107, 44, 5, '#e6d09c');
      P.frame(c, 12, 26, 26, 19, '#c9a05a', '#8fd6e0', 0.05, (q) => {
        swim(q, 0, 0, 0.55, 1, 0, ['#c8503a', '#8a2f3a', '#f2c9a0']);
      });
      P.frame(c, 46, 20, 13, 15, '#c9a05a', '#8fd6e0', -0.06, (q) => {
        swim(q, 0, 0, 0.28, -1, 0, ['#f2c14a', '#d9862e', '#fff0c0']);
      });
      // armchair, lamp, small wreck of a tea table
      P.blob(c, [62, 110, 60, 80, 66, 66, 84, 63, 100, 66, 106, 80, 104, 110], '#8a4f7a');
      P.rr(c, 66, 88, 34, 12, 4, '#a4648f');
      P.rr(c, 57, 84, 11, 26, 4, '#74406a');
      P.rr(c, 98, 84, 11, 26, 4, '#74406a');
      P.seg(c, 138, 110, 138, 52, 1.8, '#e6c27a');
      P.ell(c, 138, 110, 7, 2, '#e6c27a');
      P.blob(c, [18, 108, 20, 96, 28, 94, 32, 100, 31, 108], '#7f8a8a');
      P.circ(c, 45, 108, 3, '#f0c9a8');
    },
    play(c, s) {
      const t = s.t,
        b = s.pulse('bubbles', 0.5),
        g = s.pulse('glub', 0.4);
      // weed for curtains
      for (const [x, k] of [
        [4, 0],
        [10, 1],
        [160, 2],
        [166, 3],
        [152, 4]
      ]) {
        const p = [];
        for (let i = 0; i <= 6; i++) p.push(x + sin(t * 1.1 + i * 0.8 + k) * i * 0.9, 112 - i * (13 + (k % 2) * 3));
        P.curve(c, p, 4.2 - (k % 2), k % 2 ? '#2f8f6a' : '#48a874');
      }
      P.shade(c, 138, 38, 10, 22, 15, '#ffd98a', '#fffbe0');
      // father, with the evening edition
      const y = 74 + sin(t * 1.2) * 1.4;
      swim(c, 84, y, 1.35, 1, sin(t * 3), ['#7fae5a', '#4f7f4a', '#d9e0a0'], (q) => {
        if (!P.mono) {
          P.arc(q, 8.6, -1.6, 3, 0, TAU, 0.8, '#2c1a2a');
          P.seg(q, 5.6, -1.8, 1, -2.8, 0.8, '#2c1a2a');
        }
        P.poly(q, [13, -5, 25, -8, 25, 7, 13, 10], '#f7f1de');
        P.poly(q, [13, -5, 25, -8, 26, -8, 26, 7, 25, 7], '#d9d0b8');
        if (!P.mono) {
          for (let i = 0; i < 4; i++) P.seg(q, 15, -0.6 + i * 2.6, 23, -2.4 + i * 2.6, 0.6, '#8a8578');
          P.seg(q, 15, -3.2, 23, -5, 1.3, '#4a4538');
        }
      });
      // mother, pearls
      const mx = 84 + cos(t * 0.35) * 44,
        dir = -sin(t * 0.35) > 0 ? 1 : -1;
      swim(c, mx, 40 + sin(t * 0.9) * 4, 1.0, dir, sin(t * 5), ['#f08a4a', '#c8503a', '#ffd9a0'], (q) => {
        for (let i = 0; i < 5; i++) P.circ(q, 2.6 - i * 0.3, -5.4 + i * 2.7, 1, '#fffdf2');
      });
      // two children, circling the lamp
      for (const k of [0, 1]) {
        const a = t * 1.5 + k * PI,
          fx = 138 + cos(a) * 23,
          fy = 62 + sin(a) * 9 - g * 3;
        swim(c, fx, fy, 0.46, sin(a) > 0 ? -1 : 1, sin(t * 9 + k), k ? ['#f2c14a', '#d9862e', '#fff3c8'] : ['#e58ab0', '#b5507a', '#ffe0ea']);
      }
    },
    air(c, s) {
      const t = s.t;
      for (let i = 0; i < 6; i++) {
        const x = i * 34 + sin(t * 0.3 + i) * 12 - 10;
        P.poly(c, [x, 0, x + 12, 0, x - 12, 122, x - 34, 122], `rgba(210,250,255,${0.05 + 0.03 * sin(t * 0.8 + i * 2)})`);
      }
      for (let q = 0; q < s.list.length; q++) {
        const e = s.list[q],
          age = t - e.at;
        if (age < 0 || age > 2.6) continue;
        const n = e.e.k === 'glub' ? 2 : 4,
          sx = e.e.k === 'glub' ? 108 : 20 + QH.hash(e.i, 1, 1) * 128,
          sy = e.e.k === 'glub' ? 68 : 104;
        for (let i = 0; i < n; i++) {
          const d = age - i * 0.09;
          if (d < 0) continue;
          const r = (e.e.k === 'glub' ? 3.4 : 1.3 + QH.hash(e.i, i, 2) * 1.6) * min(1, d * 6),
            yy = sy - d * 42;
          if (yy < 8) continue;
          P.arc(c, sx + sin(d * 7 + i) * 3 + i * 2, yy, r, 0, TAU, 0.8, 'rgba(235,252,255,.9)');
          P.circ(c, sx + sin(d * 7 + i) * 3 + i * 2 - r * 0.35, yy - r * 0.35, r * 0.25, '#fff');
        }
      }
      // the surface
      const w = [];
      for (let i = 0; i <= 14; i++) w.push(i * 12.4 - 2, 7 + sin(t * 1.6 + i * 0.9) * 1.5);
      c.beginPath();
      c.moveTo(-2, -2);
      for (let i = 0; i < w.length; i += 2) c.lineTo(w[i], w[i + 1]);
      c.lineTo(172, -2);
      c.closePath();
      c.fillStyle = 'rgba(240,250,235,.88)';
      c.fill();
      P.curve(c, w, 1.2, '#ffffff');
      P.glowAt(c, 138, 52, 46, '255,236,170', 0.5);
    },
    dark(c, s) {
      P.glowAt(c, 90, 70, 76, '40,150,220', 0.3);
      const x = ((s.t * 11) % 230) - 30;
      c.save();
      c.globalAlpha = 0.5;
      P.mono = '#0b2140';
      swim(c, x, 62 + sin(s.t) * 6, 1.2, 1, sin(s.t * 4), ['#000', '#000', '#000']);
      P.mono = null;
      c.restore();
    }
  };

  /* ---------- Oriane Duval, dinner for eight ---------- */

  R.glasses = {
    glow: [226, 130, 190],
    lamp: [84, 40, 140],
    dim: '#2f1240',
    cast: ['#7a3560', 0, 5],
    back(c) {
      P.shell(c, { wall: '#9a4a78', paper: 'damask', ink: '#8c4070', floor: '#3d1c34', skirt: '#c98a6a' });
      P.frame(c, 12, 20, 30, 24, '#c9a05a', '#3a4a6a', 0, (q) => {
        P.circ(q, 6, -4, 4, '#f7e6bf');
        P.poly(q, [-15, 11, -15, 3, -4, -2, 4, 5, 15, 0, 15, 11], '#5f7a6a');
      });
      P.frame(c, 126, 20, 30, 24, '#c9a05a', '#e9c9a0', 0, (q) => {
        P.ell(q, 0, 4, 10, 4, '#8a3f5a');
        P.circ(q, -3, 0, 4, '#e0783a');
        P.circ(q, 4, 1, 3.6, '#c8402f');
        P.circ(q, 1, -3, 3, '#8fb05a');
      });
      // chairs nobody pulled out
      for (const x of [18, 44, 124, 150]) {
        P.rr(c, x - 9, 56, 18, 34, 7, '#5a2446');
        P.rr(c, x - 6, 60, 12, 22, 5, '#7a3560');
      }
      // chandelier
      P.seg(c, 84, -2, 84, 9, 1, '#c9a05a');
      P.path(c, [64, 15, 70, 19, 84, 10, 98, 19, 104, 15], 1.4, '#c9a05a');
      P.path(c, [74, 14, 84, 19, 94, 14], 1.2, '#c9a05a');
      for (const x of [64, 74, 94, 104]) P.rect(c, x - 1, 9, 2, 5, '#fff6e0');
    },
    play(c, s) {
      const g = s.last('glass'),
        touch = g.e ? g.e.glass : 1,
        GX = [34, 54, 114, 134];
      const swell = g.e ? ease(g.age / 0.5) * clamp((g.e.d * QH.SIX + 0.4 - g.age) / 0.5, 0, 1) : 0;
      s.mem.h = (s.mem.h === undefined ? 54 : s.mem.h) + (GX[touch % 4] - (s.mem.h === undefined ? 54 : s.mem.h)) * 0.09;
      const hand = s.mem.h,
        left = hand < 84,
        ang = s.t * 3.4,
        rx = cos(ang) * 3.1 * swell,
        ry = sin(ang) * 0.8 * swell;
      const lean = (hand - 84) * 0.05;
      // Oriane
      P.torso(c, 84 + lean, 57, 84, 90, 19, 17, '#1f5a5f');
      P.poly(c, [78 + lean, 54, 90 + lean, 54, 84 + lean, 65], '#d99a72');
      P.head(c, 84 + lean * 1.6, 41, {
        r: 9.6,
        dir: clamp((hand - 84) / 50, -0.6, 0.6),
        tilt: lean * 0.05 + 0.04,
        skin: '#d99a72',
        style: 'bun',
        hair: '#e6dcd0',
        eyes: 'closed',
        mouth: 'smile',
        brow: -0.7,
        flush: 0.35,
        over: (q, d) => {
          P.circ(q, -0.95 - min(0, d) * 0.5, 0.42, 0.13, '#f2cf7d');
          P.circ(q, 0.95 - max(0, d) * 0.5, 0.42, 0.13, '#f2cf7d');
        }
      });
      if (!P.mono) for (let i = -3; i <= 3; i++) P.circ(c, 84 + lean + i * 1.9, 57.6 + 2.2 - abs(i) * 0.5, 1, '#fffdf2');
      const o = left ? 104 : 64;
      P.limb(c, (left ? 91 : 77) + lean, 60, o, 82, 14, 14, left ? -1 : 1, 5, '#1f5a5f', { lower: '#d99a72', hand: '#d99a72', r: 2.9 });
      // cloth
      P.poly(c, [6, 84, 162, 84, 168, 110, 0, 110], '#fbf0e6');
      P.rect(c, 6, 82, 156, 3.4, '#ffffff');
      if (!P.mono) {
        for (let i = 0; i < 9; i++) P.poly(c, [14 + i * 17, 86, 18 + i * 17, 86, 16 + i * 17.6, 110, 9 + i * 17.6, 110], 'rgba(160,100,150,.16)');
        for (let i = 0; i < 17; i++) P.arc(c, 5 + i * 10, 110, 5, 0, PI, 1.4, '#fbf0e6');
      }
      // eight glasses, eight levels
      const xs = [18, 34, 54, 70, 98, 114, 134, 150],
        lv = [0.3, 0.55, 0.8, 0.4, 0.65, 0.9, 0.5, 0.25];
      xs.forEach((x, i) => {
        const on = abs(x - GX[touch % 4]) < 2 ? swell : 0;
        P.seg(c, x, 82, x, 74, 0.9, 'rgba(255,245,255,.85)');
        P.seg(c, x - 3.4, 82.4, x + 3.4, 82.4, 1.1, 'rgba(255,245,255,.85)');
        if (P.mono) {
          P.blob(c, [x - 5, 62, x + 5, 62, x + 4.4, 71, x, 75, x - 4.4, 71], '#000');
          return;
        }
        const h = 11 * lv[i];
        c.save();
        c.beginPath();
        c.moveTo(x - 5, 62);
        c.lineTo(x + 5, 62);
        c.quadraticCurveTo(x + 5.2, 73, x, 75);
        c.quadraticCurveTo(x - 5.2, 73, x - 5, 62);
        c.closePath();
        c.fillStyle = 'rgba(255,240,255,.24)';
        c.fill();
        c.clip();
        P.rect(c, x - 6, 74.6 - h, 12, h + 1, on ? '#ffd0ec' : '#d95a8a');
        P.ell(c, x, 74.6 - h, 5, 0.9 + on * 0.4 * sin(s.t * 30), '#ffb0d6');
        c.restore();
        P.ell(c, x, 62, 5, 1.3, 'rgba(255,255,255,.75)');
        P.seg(c, x - 3.4, 64, x - 3, 70, 0.8, 'rgba(255,255,255,.7)');
      });
      P.limb(c, (left ? 77 : 91) + lean, 60, hand + rx, 60.4 + ry, 17, 17, left ? 1 : -1, 5, '#246a70', {
        lower: '#d99a72',
        hand: '#d99a72',
        r: 2.8
      });
      for (const x of [76, 92]) {
        P.rect(c, x - 1.3, 66, 2.6, 16, '#fff6e0');
        P.ell(c, x, 82, 4, 1.4, '#c9a05a');
      }
      s.mem.sw = swell;
      s.mem.gx = GX[touch % 4];
    },
    air(c, s) {
      for (const [x, y] of [
        [76, 66],
        [92, 66],
        [64, 9],
        [74, 9],
        [94, 9],
        [104, 9]
      ])
        P.flame(c, x, y, s.t, x);
      P.glowAt(c, 84, 62, 52, '255,214,150', 0.4 + 0.03 * sin(s.t * 12));
      P.glowAt(c, 84, 8, 40, '255,220,160', 0.4);
      const w = s.mem.sw || 0;
      if (w > 0.03) {
        P.glowAt(c, s.mem.gx, 68, 24, '255,200,240', 0.75 * w);
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.7 + i / 3) % 1;
          c.beginPath();
          c.ellipse(s.mem.gx, 60 - k * 14, 5 + k * 13, 1.4 + k * 3.4, 0, 0, TAU);
          c.lineWidth = 0.8;
          c.strokeStyle = `rgba(255,232,250,${0.75 * w * (1 - k)})`;
          c.stroke();
        }
      }
    }
  };

  /* ---------- Sam, Noor and June. June is asleep. Nobody dares stop ---------- */

  R.cradle = {
    glow: [190, 170, 255],
    lamp: [84, 78, 128],
    dim: '#241f56',
    cast: ['#7770ac', 5, 3],
    back(c) {
      P.shell(c, { wall: '#a49cd2', paper: 'dots', ink: '#b2aadd', floor: '#6b5a8a', skirt: '#e6e0f4', boards: 'rgba(30,20,70,.25)' });
      P.rug(c, 84, 115, 58, 7, '#f0c9d6', '#fff6ee');
      P.rect(c, 128, 40, 34, 2.4, '#e6e0f4');
      P.circ(c, 136, 35, 5, '#c98f5a');
      P.circ(c, 132, 30.4, 2, '#c98f5a');
      P.circ(c, 140, 30.4, 2, '#c98f5a');
      P.circ(c, 136, 36.4, 2.2, '#ecc79a');
      P.rr(c, 145, 30, 6, 10, 1, '#f08a6a');
      P.rr(c, 152, 33, 7, 7, 1, '#7fc0b0');
      P.rect(c, 6, 18, 28, 36, '#e6e0f4');
      P.rect(c, 8, 20, 24, 32, '#3a3a7a');
      P.circ(c, 24, 28, 4, '#fff3cf');
      P.circ(c, 22, 27, 3.6, '#3a3a7a');
      for (const [x, y] of [
        [13, 26],
        [16, 40],
        [26, 44],
        [12, 47]
      ])
        P.circ(c, x, y, 0.7, '#fff');
    },
    play(c, s) {
      const r = 0.13 * sin((s.t * PI) / 1),
        hit = s.pulse('musicbox', 0.25),
        crank = s.t * 2.6;
      // mobile
      const a = s.t * 0.5;
      P.seg(c, 84, -2, 84, 16, 0.6, '#5a4a7a');
      const items = [0, 1, 2, 3]
        .map((k) => {
          const q = a + (k * PI) / 2;
          return { x: 84 + cos(q) * 22, z: sin(q), k };
        })
        .sort((u, w) => u.z - w.z);
      P.seg(c, items[0].x, 16, 168 - items[0].x, 16, 1, '#8a6a4a');
      P.seg(c, items[1].x, 16, 168 - items[1].x, 16, 1, '#8a6a4a');
      for (const it of items) {
        const y = 27 + (it.k % 2) * 4 + hit * 1.2;
        P.seg(c, it.x, 16, it.x, y, 0.4, '#5a4a7a');
        if (it.k === 0) {
          P.circ(c, it.x, y + 4, 4.4, '#ffe08a');
          if (!P.mono) P.circ(c, it.x + 2, y + 3, 3.6, '#a49cd2');
        } else if (it.k === 1) {
          const p = [];
          for (let i = 0; i < 10; i++) {
            const m = i % 2 ? 1.9 : 4.6,
              q = (i / 10) * TAU - PI / 2;
            p.push(it.x + cos(q) * m, y + 4 + sin(q) * m);
          }
          P.poly(c, p, '#ffd24a');
        } else if (it.k === 2) {
          P.ell(c, it.x - 2, y + 4, 3.4, 2.6, '#ffffff');
          P.ell(c, it.x + 2, y + 3.4, 3.4, 3, '#ffffff');
        } else P.blob(c, [it.x - 5, y + 4, it.x, y + 1, it.x + 5, y + 4, it.x, y + 8], '#f08aa0');
      }
      // Noor, asleep on her feet, one hand still on the job
      const nx = 128,
        ny = 58;
      P.limb(c, nx - 2, 84, nx - 5, 111, 15, 15, 1, 7.4, '#5a4a8a', { shoe: '#f0c9d6', dir: -1 });
      P.limb(c, nx + 5, 84, nx + 8, 111, 15, 15, -1, 7.4, '#6a5a9c', { shoe: '#f0c9d6' });
      P.torso(c, nx + 1, ny, nx + 2, 86, 20, 17, '#f0a06a');
      P.head(c, nx - 5, ny - 9, {
        r: 9.4,
        dir: -0.5,
        tilt: -0.55 + 0.03 * sin(s.t * 1.1),
        skin: '#b98058',
        style: 'long',
        hair: '#2a1c36',
        eyes: 'closed',
        mouth: 'o',
        gape: 0.18 + 0.1 * sin(s.t * 1.1),
        flush: 0.3
      });
      // cradle
      c.save();
      c.translate(84, 112);
      c.rotate(r);
      c.translate(-84, -112);
      P.path(c, [60, 109, 70, 113.4, 84, 114.6, 98, 113.4, 108, 109], 2.8, '#c98f5a');
      P.blob(c, [59, 86, 109, 86, 105, 108, 63, 108], '#e6b27a');
      P.blob(c, [58, 88, 58, 70, 66, 62, 74, 66, 73, 88], '#d99f66');
      if (!P.mono) {
        for (let i = 0; i < 6; i++) P.seg(c, 66 + i * 7.4, 90, 67 + i * 7, 105, 1, '#c98f5a');
      }
      P.circ(c, 72, 81, 5.6, '#e0a880');
      if (!P.mono) {
        P.arc(c, 70.4, 80.6, 1.1, 0.3, 2.8, 0.7, '#5a2a3a');
        P.arc(c, 74.4, 80.6, 1.1, 0.3, 2.8, 0.7, '#5a2a3a');
        P.circ(c, 69, 83, 1.1, 'rgba(226,81,63,.4)');
        P.curve(c, [71, 75.6, 72.6, 74, 74, 75.6], 0.9, '#2a1c36');
      }
      P.blob(c, [76, 87, 80, 79, 96, 79 + 0.6 * sin(s.t * 2.2), 108, 86, 107, 91, 77, 91], '#fff6ee');
      if (!P.mono)
        for (const [x, y] of [
          [84, 85],
          [92, 84],
          [100, 87]
        ])
          P.circ(c, x, y, 1.2, '#f08aa0');
      c.restore();
      P.limb(c, nx - 6, ny + 6, 107 + r * 26, 87, 14, 15, 1, 5.6, '#e0905a', { hand: '#b98058', r: 3 });
      // Sam, on the floor, turning the handle
      P.limb(c, 30, 102, 52, 111, 15, 15, -1, 7.6, '#3f6a8a', { shoe: '#fff6ee' });
      P.limb(c, 32, 103, 46, 113, 13, 13, -1, 7.6, '#4a7aa0', { shoe: '#fff6ee' });
      P.torso(c, 33, 74, 29, 102, 20, 18, '#7fb0c8');
      P.head(c, 36, 60, {
        r: 9.6,
        dir: 0.6,
        tilt: 0.16 + 0.05 * sin(s.t * 0.9),
        skin: '#f0c3a2',
        style: 'spike',
        hair: '#a85a34',
        eyes: 'squint',
        bags: true,
        mouth: 'flat',
        brow: -0.6,
        flush: 0.2,
        beard: '#a85a34'
      });
      P.rr(c, 48, 88, 15, 11, 1.6, '#c8503a');
      if (!P.mono) {
        P.rect(c, 48, 91, 15, 1.4, '#ffd24a');
        P.circ(c, 55.5, 95.6, 1.4, '#ffd24a');
      }
      const hx = 66 + cos(crank) * 2.6,
        hy = 93 + sin(crank) * 3.4;
      P.path(c, [62, 93, 66, 93, hx, hy], 1.3, '#ffd24a');
      P.limb(c, 29, 80, 49, 97, 14, 14, -1, 5.6, '#6a9ab4', { hand: '#f0c3a2', r: 3 });
      P.limb(c, 39, 79, hx, hy, 15, 15, -1, 5.6, '#7fb0c8', { hand: '#f0c3a2', r: 3 });
    },
    air(c, s) {
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + s.t * 0.06,
          d = 20 + ((i * 37) % 74),
          x = 84 + cos(a) * d * 1.15,
          y = 52 + sin(a) * d * 0.7;
        if (y < 102) P.ell(c, x, y, 1.5 + (i % 3) * 0.6, 1.2 + (i % 3) * 0.5, `rgba(255,246,214,${0.32 + 0.2 * sin(s.t + i)})`, a);
      }
      const l = s.last('musicbox');
      if (l.age < 1) {
        const k = l.age;
        P.circ(c, 60 + k * 8, 86 - k * 26, 1.6 * (1 - k), `rgba(255,236,170,${1 - k})`);
        P.circ(c, 54 - k * 6, 86 - k * 20, 1.2 * (1 - k), `rgba(255,236,170,${1 - k})`);
      }
      P.glowAt(c, 84, 84, 50, '255,232,200', 0.34);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
