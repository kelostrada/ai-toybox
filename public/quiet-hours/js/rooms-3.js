/* Quiet Hours: rooms, part three. See rooms-1.js for how a room is put together. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    R = (QH.rooms = QH.rooms || {});
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, abs, min, max, floor } = Math;

  /* ---------- Uncle Bela. You turned his light on. He did not notice ---------- */

  R.snorer = {
    glow: [255, 240, 170],
    lamp: [92, 14, 150],
    dim: '#6a5470',
    cast: ['#c9bd86', 5, 3],
    back(c) {
      P.shell(c, { wall: '#ece0ac', paper: 'stripe', ink: '#e2d49a', floor: '#8f6a4a', skirt: '#fff6dc', boards: 'rgba(60,30,30,.28)' });
      P.rect(c, 98, 40, 60, 2.6, '#8f5a3a');
      P.seg(c, 104, 42, 104, 47, 1.4, '#8f5a3a');
      P.seg(c, 152, 42, 152, 47, 1.4, '#8f5a3a');
      P.frame(c, 60, 16, 26, 19, '#8f5a3a', '#cfe3e0', 0.03, (q) => {
        P.poly(q, [-13, 10, -6, -3, 0, 4, 5, -5, 13, 10], '#7f9a8a');
        P.poly(q, [2.6, 0, 5, -5, 7.8, 0], '#fff');
      });
      // bed
      P.rr(c, 6, 54, 6, 58, 2, '#8f4a34');
      P.rr(c, 4, 50, 10, 7, 3, '#a85a3e');
      P.rr(c, 156, 72, 5, 40, 2, '#8f4a34');
      P.rr(c, 154, 69, 9, 6, 3, '#a85a3e');
      P.rect(c, 10, 96, 148, 7, '#a85a3e');
      P.rr(c, 10, 86, 148, 11, 4, '#fffaf0');
      P.blob(c, [12, 88, 13, 74, 24, 69, 40, 73, 44, 86], '#ffffff');
      P.curve(c, [18, 76, 24, 74, 30, 76], 0.8, '#e0d6d0');
    },
    play(c, s) {
      // In for one bar, out for the next.
      const ph = (s.t / (QH.BAR * 2)) % 1,
        inh = ph < 0.5,
        br = inh ? ease(ph / 0.46) : 1 - ease((ph - 0.5) / 0.4),
        buzz = inh ? sin(s.t * 160) * 0.35 * sin(PI * clamp(ph / 0.48, 0, 1)) : 0;
      // three alarm clocks, doing their best
      for (const [x, k, col] of [
        [108, 0, '#c8402f'],
        [128, 1, '#2f7f86'],
        [147, 2, '#e0a94b']
      ]) {
        const j = sin(s.t * 47 + k * 2) * 1.1,
          y = 31 + (k === 1 ? -1 : 0);
        c.save();
        c.translate(x + j, y);
        c.rotate(j * 0.09);
        P.seg(c, -4, 6, -6, 9, 1.4, '#3a2a30');
        P.seg(c, 4, 6, 6, 9, 1.4, '#3a2a30');
        P.circ(c, -4.6, -6.4, 2.8, '#e6c27a');
        P.circ(c, 4.6, -6.4, 2.8, '#e6c27a');
        P.circ(c, 0, 0, 7.4, col);
        if (!P.mono) {
          P.circ(c, 0, 0, 5.6, '#fffaf0');
          P.path(c, [0, -3.6, 0, 0, 2.6, 1.6], 1, '#3a2a30');
        }
        c.restore();
      }
      // head
      const hx = 32,
        hy = 72 - br * 1.4 + buzz * 0.5;
      P.head(c, hx, hy, {
        r: 10.4,
        dir: 0.72,
        tilt: -0.95 - br * 0.06,
        skin: '#f0b594',
        style: 'tufts',
        hair: '#b8a898',
        eyes: 'closed',
        mouth: 'o',
        gape: 0.35 + br * 0.6,
        brow: -0.3,
        browCol: '#8a7a6a',
        flush: 0.55,
        tache: '#b8a898',
        neck: false,
        over: P.nightcap('#5f7fa8', '#fffaf0', 0.05 * sin(s.t * 1.6))
      });
      // the great quilt
      const h = 20 + br * 13;
      P.blob(
        c,
        [
          40,
          88,
          47,
          80 - br * 2,
          62,
          79 - h * 0.62,
          84,
          80 - h,
          106,
          80 - h * 0.6,
          124,
          78,
          142,
          77,
          156,
          84,
          157,
          98,
          140,
          104,
          90,
          105,
          46,
          103,
          39,
          97
        ],
        '#c8603a'
      );
      if (!P.mono) {
        const cols = ['#f2c14a', '#2f7f86', '#f7e9cc', '#8a3f6a'];
        c.save();
        P.trace(
          c,
          [
            40,
            88,
            47,
            80 - br * 2,
            62,
            79 - h * 0.62,
            84,
            80 - h,
            106,
            80 - h * 0.6,
            124,
            78,
            142,
            77,
            156,
            84,
            157,
            98,
            140,
            104,
            90,
            105,
            46,
            103,
            39,
            97
          ],
          true
        );
        c.clip();
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 4; j++) {
            const x = 44 + i * 13,
              lift = h * Math.exp(-Math.pow((x - 84) / 30, 2)),
              y = 101 - j * (10 + lift * 0.28);
            if ((i + j) % 2) P.rr(c, x, y - 8, 11, 8 + lift * 0.2, 2, cols[(i * 3 + j) % 4]);
          }
        c.restore();
        P.curve(c, [41, 87, 50, 81 - br * 2, 60, 80 - h * 0.6], 3.4, '#fffaf0');
      }
      P.limb(c, 48, 86, 66, 82 - h * 0.62, 11, 11, -1, 6.4, '#fffaf0', { hand: '#f0b594', r: 3.6 });
      // feet, and the sock with the hole
      P.blob(c, [146, 82, 147, 70, 152, 66, 157, 69, 156, 82], '#7f9a52');
      P.circ(c, 152, 67.4, 2, '#f0b594');
      P.blob(c, [138, 82, 139, 73, 144, 69, 149, 73, 148, 82], '#8fae5c');
      s.mem.br = br;
      s.mem.hx = hx;
      s.mem.hy = hy;
    },
    air(c, s) {
      const { br, hx, hy } = s.mem,
        ph = (s.t / (QH.BAR * 2)) % 1;
      // the feather, up and down like the tide
      const fy = lerp(54, 20, 1 - br) + sin(s.t * 3) * 1.4,
        fx = hx + 8 + sin(s.t * 1.9) * 5;
      c.save();
      c.translate(fx, fy);
      c.rotate(0.5 * sin(s.t * 1.9));
      P.blob(c, [-6, 0, -2, -2.4, 5, -1.4, 7, 0, 5, 1.6, -2, 2], '#ffffff');
      P.seg(c, -8, 0.4, 6, 0, 0.5, '#c9bda8');
      c.restore();
      if (ph < 0.5)
        for (let i = 0; i < 3; i++) {
          const k = clamp(ph * 2.2 - i * 0.24, 0, 1);
          if (k <= 0 || k >= 1) continue;
          const x = 50 + i * 9 + k * 12,
            y = 56 - k * 30,
            z = 3 + i * 1.5;
          P.path(c, [x, y, x + z, y, x, y + z * 1.2, x + z, y + z * 1.2], 1.3, `rgba(90,70,120,${0.85 * sin(k * PI)})`);
        }
      for (const [x, k] of [
        [108, 0],
        [128, 1],
        [147, 2]
      ])
        for (const d of [-1, 1])
          if (sin(s.t * 20 + k) > 0) P.arc(c, x, 29, 12, d > 0 ? -0.9 : PI - 0.2, d > 0 ? -0.1 : PI + 0.7, 0.9, 'rgba(160,60,50,.6)');
      P.glowAt(c, 92, 2, 70, '255,252,220', 0.5);
    }
  };

  /* ---------- Biscuit is home alone ---------- */

  R.dog = {
    glow: [120, 170, 255],
    lamp: [30, 74, 158],
    dim: '#131a4e',
    cast: ['#3d5a94', 7, 0],
    back(c) {
      P.shell(c, { wall: '#5f86c4', paper: 'diamond', ink: '#557ab8', floor: '#5a4a6a', skirt: '#cfdcf0', boards: 'rgba(10,10,50,.3)' });
      P.frame(c, 104, 14, 30, 24, '#c9a05a', '#e9e0cc', 0, (q) => {
        P.circ(q, 0, 0, 6, '#c98a52');
        P.ell(q, -6, 1, 2.6, 5, '#7a4a30');
        P.ell(q, 6, 1, 2.6, 5, '#7a4a30');
        P.circ(q, 0, 2, 1.4, '#2a1a22');
        P.circ(q, -2.2, -1.6, 0.9, '#2a1a22');
        P.circ(q, 2.2, -1.6, 0.9, '#2a1a22');
        P.rect(q, -9, 8, 18, 4, '#c8503a');
      });
      P.frame(c, 74, 20, 16, 14, '#c9a05a', '#e9e0cc', -0.09, (q) => {
        P.circ(q, -2, 0, 3, '#e0b48c');
        P.circ(q, 3, 1, 2.4, '#c98a52');
      });
      // sofa, what is left of it
      P.rr(c, 62, 58, 100, 42, 9, '#b5503f');
      P.rr(c, 70, 78, 42, 14, 4, '#cf6a52');
      P.rr(c, 113, 78, 42, 14, 4, '#cf6a52');
      P.rr(c, 54, 70, 16, 36, 7, '#9c4236');
      P.rr(c, 153, 70, 16, 36, 7, '#9c4236');
      P.rect(c, 62, 92, 98, 12, '#9c4236');
      P.blob(c, [140, 66, 146, 62, 152, 66, 156, 74, 148, 72, 142, 75], '#f7efe0');
      for (const [x, y] of [
        [60, 114],
        [76, 117],
        [92, 113],
        [128, 116],
        [146, 113],
        [106, 118],
        [44, 112]
      ])
        P.ell(c, x, y, 3.4, 1, '#f7efe0', (x % 7) * 0.3);
      P.blob(c, [112, 114, 118, 108, 128, 109, 131, 115, 122, 118], '#e6c27a');
    },
    play(c, s) {
      const h = s.last('howl'),
        w = s.last('woof');
      const H = h.age < 2.1 ? ease(h.age / 0.28) * ease((2.1 - h.age) / 0.35) : 0,
        W = w.age < 0.3 ? Math.exp(-w.age / 0.09) : 0;
      const wag = sin(s.t * PI * (H > 0.1 ? 1 : 4)) * 0.4,
        x = 96;
      // television, back to us
      P.rr(c, 2, 66, 34, 32, 4, '#2c2438');
      P.poly(c, [34, 70, 42, 74, 42, 92, 34, 95], '#cfe6ff');
      P.seg(c, 14, 66, 6, 50, 1, '#8a8aa8');
      P.seg(c, 18, 66, 28, 48, 1, '#8a8aa8');
      P.rect(c, 4, 98, 32, 14, '#6b4630');
      // Biscuit
      c.save();
      c.translate(x + 20, 88);
      c.rotate(-0.7 + wag);
      P.curve(c, [-3, 0, 6, 0, 13, -4, 16.6, -11], 5.4, '#c98a52');
      P.curve(c, [15.4, -8, 16.6, -11, 16.8, -14], 4.6, '#fff6e8');
      c.restore();
      P.blob(c, [x + 4, 60, x + 14, 66, x + 22, 80, x + 21, 91, x + 6, 92, x - 8, 92, x - 10, 78, x - 6, 64], '#c98a52');
      P.blob(c, [x + 8, 78, x + 18, 78, x + 21, 90, x + 8, 92], '#b5763f');
      P.blob(c, [x - 6, 66, x + 1, 64, x + 4, 76, x + 1, 90, x - 8, 90, x - 9, 76], '#fff6e8');
      P.rr(c, x - 9, 76, 7, 17, 3, '#fff6e8');
      P.rr(c, x - 1, 76, 7, 17, 3, '#f0e2d0');
      P.ell(c, x - 6, 92, 5, 2.4, '#fff6e8');
      P.ell(c, x + 2, 92, 5, 2.4, '#f0e2d0');
      P.seg(c, x - 7, 65, x + 5, 62, 3.4, '#c8302f');
      if (!P.mono) P.circ(c, x - 3, 67, 1.8, '#f2cf7d');
      // head turns up to howl, facing the set
      c.save();
      c.translate(x - 2, 53 - H * 2 - W * 1.5);
      c.rotate(H * 0.95 + 0.05 * sin(s.t * 1.3) - W * 0.12);
      P.blob(c, [10, -9, 14, -4, 16 + H * 5, 8 - H * 9, 13 + H * 7, 14 - H * 14, 8 + H * 3, 10 - H * 8, 6, 0], '#7a4a30');
      P.blob(c, [-9, -7, 0, -12, 10, -9, 12, 2, 6, 9, -4, 9, -10, 4], '#c98a52');
      P.blob(c, [-6, -4, -14, -1, -21, 1, -22, 5, -18, 7, -10, 8, -4, 8, 0, 3], '#fff6e8');
      if (H > 0.05 || W > 0.2) {
        P.blob(c, [-6, 6, -14, 7 + 4 * max(H, W), -17, 9 + 5 * max(H, W), -10, 11 + 4 * max(H, W), -3, 9], '#fff6e8');
        if (!P.mono) P.blob(c, [-6, 6, -17, 6.6, -14, 8.4 + 3 * max(H, W), -7, 9], '#7a2a34');
      }
      P.ell(c, -21, 1.6, 2.7, 2.1, '#2a1a22');
      if (!P.mono) {
        if (H > 0.3) P.arc(c, -6, -2, 2, 0.2, 2.9, 1, '#2a1a22');
        else {
          P.circ(c, -6, -2.6, 1.7, '#2a1a22');
          P.circ(c, -6.6, -3.2, 0.6, '#fff');
        }
        P.path(c, [-9, -6.6, -4, -7.4], 1, '#7a4a30');
      }
      P.blob(c, [2, -9, 9, -8, 13 + H * 6, 4 - H * 6, 12 + H * 8, 12 - H * 14, 6 + H * 5, 13 - H * 13, 2, 4], '#8f5a38');
      c.restore();
      // bowl
      P.poly(c, [138, 108, 156, 108, 159, 115, 135, 115], '#2f7f86');
      P.ell(c, 147, 108, 9, 2, '#1f5a5f');
    },
    air(c, s) {
      const f = 0.75 + 0.25 * sin(s.t * 7.3) * sin(s.t * 3.1) + (QH.hash(floor(s.t * 5), 3, 3) - 0.5) * 0.2;
      for (let i = 0; i < 6; i++) P.poly(c, [42, 75 + i, 172, 8 + i * 8, 172, 124 - i * 3, 42, 92 - i], `rgba(170,210,255,${0.034 * f})`);
      P.glowAt(c, 40, 82, 72, '170,214,255', 0.55 * f);
      const h = s.last('howl');
      if (h.age < 2.1)
        for (let i = 0; i < 3; i++) {
          const k = (h.age * 0.8 + i / 3) % 1;
          P.arc(c, 84, 34, 5 + k * 20, PI + 0.5, PI * 1.5 + 0.35, 1, `rgba(230,240,255,${0.7 * (1 - k)})`);
        }
    },
    dark(c, s) {
      if (sin(s.t * 0.9) > -0.85) {
        P.ell(c, 90, 58, 1.5, 1.9, 'rgba(190,255,210,.75)');
        P.ell(c, 98, 58, 1.5, 1.9, 'rgba(190,255,210,.75)');
      }
    }
  };

  /* ---------- Commander Yates (ret.), calling Reykjavik ---------- */

  R.morse = {
    glow: [255, 150, 66],
    lamp: [102, 62, 132],
    dim: '#2f1430',
    cast: ['#5f3620', -5, 3],
    back(c) {
      P.shell(c, { wall: '#94603a', paper: 'plank', ink: '#84522f', floor: '#4a2a24', skirt: '#6b3f28', boards: 'rgba(20,5,15,.35)' });
      // the North Atlantic
      P.rect(c, 8, 12, 62, 42, '#c9a05a');
      P.rect(c, 10, 14, 58, 38, '#7fb0b0');
      P.blob(c, [10, 14, 26, 14, 24, 22, 18, 30, 14, 40, 10, 44], '#e6d3a0');
      P.blob(c, [30, 15, 40, 14, 38, 22, 33, 24], '#f2ead0');
      P.blob(c, [40.5, 24, 46, 23, 47.4, 26, 43, 28], '#e6d3a0');
      P.blob(c, [52, 34, 55, 30, 57, 36, 55, 40, 52, 38], '#e6d3a0');
      P.blob(c, [58, 14, 68, 14, 68, 52, 58, 52, 60, 44, 57, 42, 61, 34, 60, 26, 63, 22], '#e6d3a0');
      for (let i = 1; i < 5; i++) P.rect(c, 10, 14 + i * 7.6, 58, 0.3, 'rgba(60,90,90,.5)');
      for (let i = 1; i < 7; i++) P.rect(c, 10 + i * 8.3, 14, 0.3, 38, 'rgba(60,90,90,.5)');
      P.path(c, [44, 25.6, 52, 27, 60, 32, 63.4, 38], 0.6, '#c8302f');
      // ship on a shelf
      P.rect(c, 84, 28, 34, 2, '#6b3f28');
      P.poly(c, [88, 23, 114, 23, 110, 28, 92, 28], '#c8503a');
      for (const x of [95, 101, 107]) {
        P.seg(c, x, 23, x, 9, 0.7, '#4a2a24');
        P.blob(c, [x - 3.4, 12, x + 3, 11, x + 4, 20, x - 4, 20], '#f7efe0');
      }
      // bench
      P.rect(c, 72, 86, 96, 5, '#a86a3f');
      P.rect(c, 72, 90, 96, 1.6, '#6b3f28');
      P.rect(c, 78, 91, 4, 20, '#7a4a2e');
      P.rect(c, 158, 91, 4, 20, '#7a4a2e');
      P.rr(c, 120, 38, 44, 48, 3, '#3a4a4a');
      P.rr(c, 123, 41, 38, 19, 2, '#26302f');
      P.rr(c, 123, 63, 38, 20, 2, '#46585a');
      for (const x of [132, 152]) {
        P.rr(c, x - 8, 65, 16, 11, 1.6, '#1c2424');
        P.rr(c, x - 7, 66, 14, 9, 1, '#f2dfae');
        P.arc(c, x, 75.4, 7, PI + 0.55, TAU - 0.55, 0.7, '#8a5a3c');
      }
      P.circ(c, 142, 70, 2.4, '#1c2424');
      P.seg(c, 142, 70, 143.2, 68.4, 0.7, '#e6d3a0');
      for (const x of [128, 135, 142, 149, 156]) P.circ(c, x, 79.4, 1.3, '#c9a05a');
      P.path(c, [142, 38, 142, 6, 172, 2], 0.9, '#2a1a1e');
    },
    play(c, s) {
      const b = s.last('beep'),
        f = s.last('faraway'),
        len = (q) => (q.e ? q.e.d * QH.SIX : 0);
      const down = b.age < len(b),
        hear = f.age < len(f),
        listening = f.age < 3 || s.next('faraway').eta < 0.8;
      s.mem.down = down;
      s.mem.hear = hear;
      s.mem.n = (s.mem.n || 0) + ((down ? 1 : hear ? 0.7 : 0.08) - (s.mem.n || 0)) * 0.3;
      // chair and commander
      P.rect(c, 48, 91, 24, 3.6, '#7a4a2e');
      P.seg(c, 60, 94, 60, 106, 3, '#5a3422');
      P.path(c, [50, 112, 60, 105, 70, 112], 2.4, '#5a3422');
      P.path(c, [50, 91, 45, 60], 2.8, '#7a4a2e');
      P.limb(c, 61, 88, 82, 110, 17, 17, -1, 8, '#2a3350', { shoe: '#160f1c' });
      P.limb(c, 59, 89, 70, 111, 16, 15, -1, 8, '#343f63', { shoe: '#160f1c' });
      const lean = listening ? 2.2 : 0,
        sx = 65 + lean,
        sy = 59;
      P.torso(c, sx, sy, 59, 90, 21, 18, '#2f3f6b');
      if (!P.mono) {
        for (let i = 0; i < 3; i++) P.circ(c, sx + 5 - i * 1.4, sy + 10 + i * 6, 1, '#f2cf7d');
        P.poly(c, [sx + 2, sy - 1, sx + 9, sy + 2, sx + 5, sy + 8], '#f7efe0');
      }
      P.head(c, sx + 5, sy - 13, {
        r: 10,
        dir: 0.8,
        tilt: listening ? 0.16 : 0.04,
        skin: '#e6ab88',
        style: 'slick',
        hair: '#f0ece6',
        eyes: listening ? 'closed' : 'open',
        look: [0.7, 0.8],
        mouth: 'smile',
        brow: -0.4,
        browCol: '#d9d2ca',
        beard: '#f0ece6',
        flush: 0.45,
        over: P.phones('#2a1a1e')
      });
      // the key
      const k = down ? 1.4 : 0;
      P.rr(c, 92, 83, 17, 3, 1, '#4a2a24');
      P.seg(c, 95, 81.4 + k * 0.5, 107, 80.4 - k * 0.3, 1.7, '#e6c27a');
      P.circ(c, 95.4, 80 + k, 2, '#1c1218');
      P.limb(c, sx - 2, sy + 7, 95, 78 + k, 16, 16, 1, 6, '#3a4d80', { hand: '#e6ab88', r: 3.2 });
      P.limb(c, sx + 5, sy + 7, listening ? sx + 1.5 : 86, listening ? sy - 11 : 84, 13, 13, listening ? -1 : 1, 5.6, '#263459', {
        hand: '#e6ab88',
        r: 3
      });
      P.rr(c, 110, 78, 7, 7, 1.4, '#f7efe0');
      P.arc(c, 117, 81, 2, -1.2, 1.2, 1, '#f7efe0');
    },
    air(c, s) {
      const { down, hear, n } = s.mem;
      // valves warm up with the signal
      for (let i = 0; i < 4; i++) {
        const x = 128 + i * 9;
        P.rr(c, x - 2.6, 45, 5.2, 12, 2.4, 'rgba(255,190,120,.35)');
        P.glowAt(c, x, 52, 9 + n * 5, '255,150,60', 0.5 + n * 0.45);
        P.seg(c, x, 50, x, 54, 1, '#ffe0a0');
      }
      for (const [x, v] of [
        [132, down ? n : 0.08],
        [152, hear ? n * 1.3 : 0.08]
      ]) {
        const a = lerp(-0.85, 0.85, min(1, v));
        P.glowAt(c, x, 71, 9, '255,190,110', 0.4);
        P.seg(c, x, 75, x + sin(a) * 7, 75 - cos(a) * 7, 0.7, '#a82a1a');
      }
      if (down) {
        P.glowAt(c, 63.4, 38, 9, '255,90,60', 0.95);
        P.circ(c, 63.4, 38, 1.5, '#fff0d8');
      } else P.circ(c, 63.4, 38, 1.2, '#c8302f');
      if (hear) {
        P.glowAt(c, 44, 25.6, 9, '255,240,170', 0.95);
        P.circ(c, 44, 25.6, 1.5, '#ffffff');
      } else P.circ(c, 44, 25.6, 1.2, '#c8302f');
      P.glowAt(c, 140, 52, 46, '255,160,70', 0.35 + n * 0.12);
    },
    dark(c, s) {
      P.glowAt(c, 137, 52, 8, '255,140,50', 0.5);
      P.circ(c, 137, 52, 0.8, '#ffc070');
    }
  };

  /* ---------- The Okonkwos, married 1961 ---------- */

  R.gramophone = {
    glow: [255, 112, 72],
    lamp: [150, 44, 158],
    dim: '#54163a',
    cast: ['#a8412f', -6, 3],
    back(c) {
      P.shell(c, {
        wall: '#db6547',
        paper: 'floral',
        ink: '#e67a58',
        ink2: '#ffd9a0',
        floor: '#a85c3a',
        skirt: '#ffd9a0',
        boards: 'rgba(80,10,20,.3)'
      });
      P.frame(c, 70, 14, 22, 26, '#c9a05a', '#fff0d8', 0, (q) => {
        P.circ(q, -3.6, -2, 3.2, '#5a3424');
        P.circ(q, 3.6, -1, 3.2, '#4a2a20');
        P.blob(q, [-9, 13, -7, 3, 0, 4, 0, 13], '#2a2438');
        P.blob(q, [0, 13, 0, 4, 7, 4, 10, 13], '#ffffff');
        P.blob(q, [1, -3, 3.6, -7, 7, -3, 8.6, 6, 6.6, 6, 6, -1], '#ffffff');
      });
      P.frame(c, 100, 20, 14, 12, '#c9a05a', '#fff0d8', 0.04, (q) => {
        P.circ(q, -2, 0, 2, '#5a3424');
        P.circ(q, 2, 1, 1.7, '#4a2a20');
      });
      P.floorlamp(c, 154, 108, 72, '#ffd98a', '#fffbe0', '#7a3f2a');
      // rug, rolled out of the way
      P.rr(c, 122, 110, 48, 8, 4, '#2f7f86');
      P.circ(c, 126, 114, 4, '#7fc0b0');
      P.arc(c, 126, 114, 2, 0, 4.6, 0.8, '#2f7f86');
      // cabinet
      P.rect(c, 10, 74, 38, 36, '#7a3f2a');
      P.rect(c, 8, 71, 42, 4, '#92503a');
      P.rect(c, 14, 80, 14, 26, '#5f2f22');
      P.rect(c, 30, 80, 14, 26, '#5f2f22');
      for (let i = 0; i < 6; i++) P.rect(c, 15.4 + i * 2, 82, 1.4, 23, ['#f7e9cc', '#c8402f', '#2f7f86', '#f2c14a', '#8a3f6a', '#f7e9cc'][i]);
    },
    play(c, s) {
      const sk = s.last('skip'),
        hop = sk.age < 0.34 ? sin((sk.age / 0.34) * PI) : 0,
        v = s.voice();
      // gramophone
      const wob = v * sin(s.t * 26) * 0.4 + hop * 1.5;
      P.rr(c, 14, 63, 28, 8.6, 1.6, '#a8623f');
      P.ell(c, 28, 62.6, 12, 2.4, '#1c1218');
      if (!P.mono) {
        P.ell(c, 28, 62.6, 4, 0.9, '#c8302f');
        const a = s.t * TAU;
        P.seg(c, 28 + cos(a) * 5, 62.6 + sin(a) * 1, 28 + cos(a) * 11, 62.6 + sin(a) * 2.2, 0.6, 'rgba(255,255,255,.5)');
      }
      P.path(c, [42, 66, 47, 66, 47, 62], 1.2, '#c9a05a');
      P.path(c, [39, 63, 40, 50, 34, 47], 2, '#c9a05a');
      P.blob(c, [36, 49, 30, 45 + wob * 0.4, 21, 40 + wob, 7, 36 + wob, 9, 22 + wob, 20, 13 + wob, 33, 14 + wob, 38, 26 + wob, 37, 40], '#e6b04a');
      P.ell(c, 19.6, 25 + wob, 15, 10.6, '#f7d480', -0.75);
      P.ell(c, 20.6, 26 + wob, 10.6, 7, '#b5762e', -0.75);
      P.ell(c, 22.6, 28 + wob, 4.6, 3, '#5a2f1c', -0.75);
      // the couple. They turn once every four bars
      const turn = (s.t / QH.BAR) * PI * 0.5,
        face = Math.sign(cos(turn)) * Math.pow(abs(cos(turn)), 0.4),
        sway = sin(s.t * PI * 0.5),
        y = -hop * 7;
      const cx = 100 + sway * 4,
        lean = sway * 0.05;
      P.ell(c, cx, 112, 26 - hop * 6, 3.2, 'rgba(90,20,30,.3)');
      c.save();
      c.translate(cx, 112 + y);
      c.rotate(lean);
      c.translate(-cx, -112);
      const hx = cx - 11 * face,
        wx = cx + 11 * face,
        front = sin(turn) > 0;
      const stepA = max(0, sin(s.t * PI * 0.5)) * 2.4,
        stepB = max(0, -sin(s.t * PI * 0.5)) * 2.4;
      const him = () => {
        const d = face >= 0 ? 1 : -1,
          ad = max(0.35, abs(face)) * d;
        P.limb(c, hx - 3, 82, hx - 4, 110 - stepA, 15, 15, d, 8, '#4a3040', { shoe: '#1c1218', dir: d });
        P.limb(c, hx + 3, 82, hx + 4, 110 - stepB, 15, 15, d, 8, '#5a3c4e', { shoe: '#1c1218', dir: d });
        P.torso(c, hx, 54, hx, 84, 22, 19, '#7a5244');
        P.poly(c, [hx + ad * 3, 52, hx + ad * 9, 55, hx + ad * 5, 64], '#fff6e6');
        P.head(c, hx + ad * 1.6, 40, {
          r: 9.8,
          dir: ad * 0.9,
          tilt: d * 0.13,
          skin: '#6b4030',
          style: 'slick',
          hair: '#efeae4',
          eyes: 'closed',
          mouth: hop > 0.2 ? 'o' : 'smile',
          gape: 0.3,
          brow: -0.5,
          browCol: '#d9d2ca',
          flush: 0.22,
          tache: '#efeae4'
        });
      };
      const her = () => {
        const d = face >= 0 ? -1 : 1,
          ad = max(0.35, abs(face)) * d,
          sw = -sway * 5 + sin(turn * 2) * 2;
        P.limb(c, wx - 2, 92, wx - 3, 110 - stepB, 9, 10, d, 6, '#5a3424', { shoe: '#c8302f', dir: d });
        P.limb(c, wx + 3, 92, wx + 4, 110 - stepA, 9, 10, d, 6, '#5a3424', { shoe: '#c8302f', dir: d });
        P.blob(c, [wx - 7, 74, wx + 7, 74, wx + 13 + sw, 98 - hop * 2, wx + 6 + sw, 101, wx - 6 + sw, 101, wx - 13 + sw, 98 - hop * 2], '#f7c648');
        P.torso(c, wx, 57, wx, 77, 18, 14, '#f7c648');
        if (!P.mono)
          for (const [a, b] of [
            [-5, 84],
            [2, 80],
            [6, 90],
            [-2, 94],
            [-8, 94]
          ])
            P.circ(c, wx + a + sw * 0.5, b, 1.5, '#fff6e6');
        P.head(c, wx + ad * 2.4, 44, {
          r: 9.2,
          dir: ad * 0.9,
          tilt: d * 0.24,
          skin: '#5a3424',
          style: 'bun',
          hair: '#d9d2ca',
          eyes: 'closed',
          mouth: 'smile',
          brow: -0.5,
          flush: 0.28,
          over: (q, dd) => {
            P.circ(q, -dd * 0.55, -0.72, 0.26, '#c8302f');
          }
        });
      };
      if (front) {
        her();
        him();
      } else {
        him();
        her();
      }
      // arms round each other, hands held out to the side
      const o = front ? 1 : -1,
        ox = cx + 22 * sin(turn) * 0.7 + 14 * o * 0.6;
      P.limb(c, hx + 4 * face, 61, wx - 2 * face, 72, 13, 13, face > 0 ? -1 : 1, 6.4, '#8a6050', { hand: '#6b4030', r: 3.2 });
      P.limb(c, wx, 62, ox, 58, 12, 12, o, 5.2, '#5a3424', { hand: '#5a3424', r: 2.8 });
      P.limb(c, hx, 60, ox, 58.6, 13, 13, o, 6.2, '#7a5244', { hand: '#6b4030', r: 3.1 });
      c.restore();
    },
    air(c, s) {
      P.glowAt(c, 154, 50, 54, '255,226,150', 0.6);
      const n = s.note();
      if (n)
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.36 + i / 3) % 1,
            x = 24 + k * 34 + sin(k * 7 + i) * 4,
            y = 20 - k * 12 + sin(s.t * 2 + i) * 2,
            a = 0.75 * sin(k * PI);
          P.ell(c, x, y, 2.1, 1.6, `rgba(255,240,200,${a})`, -0.4);
          P.seg(c, x + 1.9, y - 0.6, x + 1.9, y - 8, 0.8, `rgba(255,240,200,${a})`);
          P.seg(c, x + 1.9, y - 8, x + 4.6, y - 6, 1, `rgba(255,240,200,${a})`);
        }
    },
    dark() {}
  };

  /* ---------- Miss Achterberg talks to them ---------- */

  const leaf = (c, x, y, a, l, w, col, rib) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    P.blob(c, [0, 0, l * 0.3, -w, l * 0.7, -w * 0.8, l, 0, l * 0.7, w * 0.8, l * 0.3, w], col);
    if (!P.mono) P.seg(c, 1, 0, l * 0.86, 0, 0.7, rib);
    c.restore();
  };
  const monstera = (c, x, y, a, k, col, rib) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(k, k);
    P.blob(c, [0, 0, 4, -10, 14, -13, 26, -8, 32, 0, 26, 8, 14, 13, 4, 10], col);
    if (!P.mono) {
      P.seg(c, 1, 0, 29, 0, 0.9, rib);
      for (const [u, v] of [
        [10, 1],
        [17, 1],
        [23, 1],
        [10, -1],
        [17, -1],
        [23, -1]
      ]) {
        P.poly(c, [u + 3, v * 15, u, v * 3.4, u + 5.4, v * 15], '#26563c');
        P.seg(c, u - 4, 0, u, v * 3.6, 0.6, rib);
      }
    }
    c.restore();
  };
  R.plants = {
    glow: [150, 255, 140],
    lamp: [96, 30, 150],
    dim: '#0f3548',
    cast: ['#386b48', 5, 3],
    back(c) {
      P.shell(c, { wall: '#5f9a66', paper: 'stripe', ink: '#558f5d', floor: '#6b4a3a', skirt: '#3f6f4a', boards: 'rgba(20,20,20,.3)' });
      // grow lamps
      P.rect(c, 104, 44, 64, 3, '#8a5a3c');
      P.rect(c, 104, 78, 64, 3, '#8a5a3c');
      P.seg(c, 107, 20, 107, 111, 2, '#74482f');
      P.seg(c, 165, 20, 165, 111, 2, '#74482f');
      P.rr(c, 110, 47, 52, 3.4, 1.6, '#ff9ad6');
      for (const [x, col] of [
        [114, '#c8603a'],
        [130, '#e6dcc4'],
        [146, '#2f7f86'],
        [159, '#c8603a']
      ])
        P.poly(c, [x - 5, 35, x + 5, 35, x + 4, 44, x - 4, 44], col);
      for (const [x, n, k] of [
        [114, 5, 0],
        [130, 7, 1],
        [146, 5, 2],
        [159, 4, 0]
      ])
        for (let i = 0; i < n; i++)
          leaf(
            c,
            x,
            35,
            -PI / 2 + (i - (n - 1) / 2) * 0.42,
            12 + (k === 1 ? 4 : 0),
            k === 1 ? 1.4 : 3,
            ['#8fc05a', '#5fae7a', '#b5d46a'][k],
            '#3f7a44'
          );
      P.pendant(c, 70, 0, '#d8f0a0', '#fdfff0', 0);
      // a jungle in the corner
      P.poly(c, [4, 92, 28, 92, 25, 114, 7, 114], '#c8603a');
      P.rect(c, 2, 89, 28, 5, '#d9744a');
    },
    play(c, s) {
      const n = s.next('spray'),
        l = s.last('spray'),
        sq = l.age < 0.16 ? 1 - l.age / 0.16 : 0,
        aim = n.eta < 0.3 ? 1 - n.eta / 0.3 : 0;
      const sway = (k) => 0.06 * sin((s.t * PI) / 2 + k) + 0.05 * sin(s.t * PI + k) * (0.4 + sq);
      // hanging ones
      for (const [x, y, k] of [
        [22, 12, 0],
        [146, 6, 2]
      ]) {
        P.seg(c, x, -2, x, y, 0.7, '#e6dcc4');
        P.blob(c, [x - 7, y, x + 7, y, x + 5, y + 8, x - 5, y + 8], '#e6dcc4');
        for (let i = 0; i < 5; i++) {
          const q = [],
            d = (i - 2) * 4;
          for (let j = 0; j < 5; j++) q.push(x + d + sin(s.t * 0.9 + j + i) * j * 0.6, y + 3 + j * (4 + (i % 3)));
          P.curve(c, q, 1.1, '#4f9a5a');
          for (let j = 1; j < 5; j++) P.circ(c, q[j * 2], q[j * 2 + 1], 2, i % 2 ? '#7fc06a' : '#5fae6a');
        }
      }
      // monstera
      for (const [x, y, a, k, z] of [
        [12, 60, -2.1, 0.8, 0],
        [18, 50, -1.1, 0.95, 1],
        [22, 70, -0.35, 0.72, 2],
        [10, 76, 2.8, 0.62, 3],
        [15, 40, -1.7, 0.7, 4]
      ]) {
        P.curve(c, [16, 90, (16 + x) / 2 + 2, (90 + y) / 2, x, y], 1.8, '#3f7a44');
        monstera(c, x, y, a + sway(z), k, z % 2 ? '#4fa05c' : '#3f8a50', '#a6dc8a');
      }
      // Miss Achterberg
      const bx = 62,
        g = '#4a6a9a';
      P.limb(c, bx - 4, 82, bx - 8, 111, 15, 15, 1, 8.4, g, { shoe: '#e6c22f', dir: -1 });
      P.limb(c, bx + 4, 82, bx + 8, 111, 15, 15, -1, 8.4, '#5577a8', { shoe: '#e6c22f' });
      P.torso(c, bx, 55, bx, 84, 20, 18, '#f0e2c4');
      P.rr(c, bx - 7.4, 64, 15, 22, 3, '#5577a8');
      P.seg(c, bx - 5.6, 65, bx - 6.4, 55, 2.2, '#5577a8');
      P.seg(c, bx + 5.6, 65, bx + 6.4, 55, 2.2, '#5577a8');
      if (!P.mono) {
        P.circ(c, bx - 5, 66, 1, '#f2cf7d');
        P.circ(c, bx + 5.4, 66, 1, '#f2cf7d');
        P.rr(c, bx - 4, 72, 8.4, 6, 1.4, '#4a6a9a');
      }
      // is it answering?
      const talk = max(0, sin(s.t * PI * 2 + 0.6)) * (l.age > 0.3 && n.eta > 0.3 ? 1 : 0.1),
        tx = 112,
        ty = 79 + 2 * sin(s.t * PI);
      P.head(c, bx + 2, 41, {
        r: 9.8,
        dir: 0.62,
        tilt: 0.08 + 0.05 * sin(s.t * PI) - sq * 0.06,
        skin: '#f0c3a2',
        style: 'curly',
        hair: '#c8603a',
        eyes: 'closed',
        mouth: sq > 0.1 || aim > 0.4 ? 'o' : 'smile',
        gape: 0.4,
        brow: -0.7,
        flush: 0.45,
        neck: '#f0c3a2',
        behind: (q) => {
          for (const [a, b, r] of [
            [-1.1, -0.5, 0.5],
            [-1.35, 0.1, 0.48],
            [-1.2, 0.7, 0.46],
            [-0.75, 1.1, 0.42],
            [-0.7, -1.05, 0.5],
            [0, -1.25, 0.5],
            [0.6, -1.05, 0.44],
            [1.0, -0.5, 0.36],
            [-0.5, 0.2, 0.9]
          ])
            P.circ(q, a, b, r, a < -0.9 ? '#b5522f' : '#c8603a');
        },
        over: (q) => {
          P.curve(q, [-0.3, -1.3, -0.36, -1.6, -0.3, -1.85], 0.09, '#6fae52');
          P.blob(q, [-0.3, -1.8, -0.62, -2.12, -0.98, -2.02, -0.66, -1.78], '#8fd06a');
          P.blob(q, [-0.3, -1.8, -0.06, -2.16, 0.32, -2.16, 0.04, -1.84], '#a6dc8a');
        }
      });
      P.limb(c, bx - 8, 61, bx - 15, 76, 12, 12, 1, 5.8, '#e2d2b0', { hand: '#f0c3a2', r: 3 });
      const hx = 84 + aim * 2,
        hy = 58 - aim * 2;
      P.limb(c, bx + 8, 61, hx, hy, 12, 12, 1, 5.8, '#f0e2c4', { hand: '#f0c3a2', r: 3 });
      c.save();
      c.translate(hx + 1, hy);
      c.rotate(-0.06);
      P.rr(c, -3.6, 1, 8, 12, 2, '#9ad6e0');
      P.rr(c, -3.6, 6, 8, 7, 2, '#5fb0c8');
      P.rect(c, -1, -3, 3, 4, '#f7efe0');
      P.poly(c, [-2, -7, 6, -7, 6, -3.4, -2, -3], '#c8302f');
      P.path(c, [5, -3, 6 - sq * 2, 1.6], 1.4, '#c8302f');
      c.restore();
      // the one that does most of the talking
      P.poly(c, [tx - 9, 98, tx + 9, 98, tx + 7, 114, tx - 7, 114], '#c8603a');
      P.rect(c, tx - 11, 95, 22, 5, '#d9744a');
      P.curve(c, [tx, 96, tx + 3 + sway(1) * 30, 86, tx - 1, ty + 4], 2.6, '#4f9a5a');
      leaf(c, tx + 1, 92, -0.4 + sway(2), 14, 3.4, '#6fb860', '#3f7a44');
      leaf(c, tx - 1, 92, PI + 0.4 + sway(3), 13, 3.2, '#5fae58', '#3f7a44');
      const op = 0.16 + talk * 0.5;
      c.save();
      c.translate(tx, ty);
      c.rotate(PI + 0.12);
      for (const v of [-1, 1]) {
        c.save();
        c.rotate(v * op);
        P.blob(c, [-3, 0, 2, v * 6.4, 10, v * 7.6, 17, v * 2, 15, 0], v < 0 ? '#7fc06a' : '#6fb05c');
        if (!P.mono) {
          P.blob(c, [0, 0, 4, v * 3.6, 10, v * 4.6, 15, v * 1.2, 14, 0], '#e0486a');
          for (let i = 0; i < 5; i++) P.seg(c, 4 + i * 2.8, v * (6.6 - abs(i - 2) * 0.7), 5 + i * 2.9, v * (3.4 - abs(i - 2) * 0.5), 0.8, '#f4ffe0');
        }
        c.restore();
      }
      c.restore();
      s.mem.hx = hx;
      s.mem.hy = hy;
      s.mem.sq = sq;
    },
    air(c, s) {
      const l = s.last('spray'),
        { hx, hy } = s.mem;
      if (l.age < 0.7)
        for (let i = 0; i < 22; i++) {
          const a = QH.hash(l.i, i, 1) - 0.5,
            d = 0.3 + 0.7 * QH.hash(l.i, i, 2),
            q = 1 - Math.exp(-l.age * 7);
          P.circ(c, hx + 8 + d * 30 * q, hy - 5 + a * 26 * q * d + l.age * l.age * 24, 0.8, `rgba(235,255,250,${0.9 * (1 - l.age / 0.7)})`);
        }
      P.glowAt(c, 136, 58, 40, '255,120,210', 0.42);
      P.glowAt(c, 70, 10, 50, '240,255,190', 0.5);
    },
    dark(c, s) {
      P.glowAt(c, 136, 58, 36, '255,90,200', 0.2 + 0.03 * sin(s.t));
    }
  };

  /* ---------- Milo, aged six ---------- */

  R.tent = {
    glow: [255, 206, 100],
    lamp: [84, 84, 96],
    dim: '#0c1244',
    cast: ['#232b52', 0, 0],
    back(c) {
      P.shell(c, { wall: '#4a5590', paper: 'none', floor: '#3a3a6a', skirt: '#5f6aa8', boards: 'rgba(10,10,40,.4)' });
      // stars that charge up in daylight
      for (const [x, y, r] of [
        [18, 14, 2.6],
        [40, 22, 1.8],
        [62, 10, 2.2],
        [92, 16, 2.6],
        [118, 9, 1.8],
        [138, 22, 2.4],
        [28, 38, 1.7],
        [110, 28, 1.6]
      ]) {
        const p = [];
        for (let i = 0; i < 10; i++) {
          const m = i % 2 ? r * 0.42 : r,
            a = (i / 10) * TAU - PI / 2 + x;
          p.push(x + cos(a) * m, y + sin(a) * m);
        }
        P.poly(c, p, '#b8e6a0');
      }
      // door, not quite shut
      P.rect(c, 146, 26, 24, 82, '#2f3666');
      P.poly(c, [146, 26, 149, 26, 149, 106, 146, 106], '#ffd98a');
      P.rect(c, 4, 58, 22, 48, '#6b4a5a');
      for (let i = 0; i < 3; i++) {
        P.rect(c, 6, 61 + i * 15, 18, 13, '#7f5a6a');
        P.circ(c, 15, 67 + i * 15, 1.1, '#e6c27a');
      }
      P.blob(c, [8, 58, 9, 48, 6, 44, 9, 42, 12, 45, 16, 45, 19, 42, 22, 44, 20, 48, 21, 58], '#8f6a4a');
      P.circ(c, 14.6, 51, 2.2, '#c9a27a');
    },
    play(c, s) {
      const l = s.last('toypiano'),
        hit = Math.exp(-l.age / 0.08),
        left = l.i % 2,
        oops = l.e && l.e.oops && l.age < 0.45,
        tr = 0.5 * sin(s.t * 3.1);
      // blanket over two chairs
      P.path(c, [38, 112, 38, 46], 3, '#6b4a3a');
      P.path(c, [132, 112, 132, 46], 3, '#6b4a3a');
      P.blob(
        c,
        [30, 113, 34, 78, 37, 50, 42, 46, 62, 41, 84, 38, 106, 41, 128, 46, 133, 50, 136, 78, 140, 113, 118, 112, 84, 114, 50, 112],
        '#e0913e'
      );
      if (P.mono) return;
      const g = c.createRadialGradient(92, 88, 4, 88, 84, 62);
      g.addColorStop(0, '#fff3c0');
      g.addColorStop(0.45, '#ffc95a');
      g.addColorStop(1, '#d9702f');
      c.save();
      P.trace(c, [30, 113, 34, 78, 37, 50, 42, 46, 62, 41, 84, 38, 106, 41, 128, 46, 133, 50, 136, 78, 140, 113, 118, 112, 84, 114, 50, 112], true);
      c.clip();
      c.fillStyle = g;
      c.fillRect(20, 30, 130, 90);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2)
            P.poly(
              c,
              [28 + i * 15, 38 + j * 13, 43 + i * 15, 38 + j * 13, 43 + i * 15, 51 + j * 13, 28 + i * 15, 51 + j * 13],
              'rgba(200,70,40,.13)'
            );
      P.curve(c, [62, 42, 58, 76, 52, 112], 1.2, 'rgba(150,50,30,.35)');
      P.curve(c, [108, 42, 113, 76, 118, 112], 1.2, 'rgba(150,50,30,.35)');
      // everything inside is a shadow puppet
      const k = '#7a2f2c',
        sx = 72 + tr * 0.4,
        sy = 86;
      P.blob(c, [sx - 14, 112, sx - 11, 90, sx - 4, sy - 3, sx + 5, sy - 3, sx + 10, 92, sx + 15, 106, sx + 13, 112], k);
      P.circ(c, sx + 2, sy - 13 + hit * 0.6, 11, k);
      for (const [a, b] of [
        [-6, -23],
        [0, -26],
        [6, -24],
        [-10, -17]
      ])
        P.circ(c, sx + a + 2, sy + b + 11 - 11 + hit * 0.6, 3.6, k);
      P.circ(c, sx + 12.4, sy - 12 + hit * 0.6, 2, k);
      P.rr(c, 90, 94, 30, 18, 2, k);
      P.rect(c, 87, 92, 34, 3.6, k);
      P.seg(c, 118, 94, 118, 80, 3, k);
      P.rect(c, 100, 74, 18, 12, k);
      for (let i = 0; i < 7; i++) P.rect(c, 89 + i * 4.3, 91.2 + (i === (l.i * 3) % 7 ? hit * 1.6 : 0), 3.3, 2.4, '#ffe9a8');
      P.limb(c, sx + 7, sy + 5, 93 + (left ? 0 : 5), 90 - (left ? 0 : 5 * (1 - hit)), 13, 13, 1, 5.4, k, { hand: k, r: 3 });
      P.limb(c, sx + 6, sy + 7, 104, 90 - (left ? 5 * (1 - hit) : 0), 17, 17, 1, 5.4, k, { hand: k, r: 3 });
      P.rr(c, 46, 104, 15, 5, 2, k);
      P.poly(c, [61, 102, 66, 100, 66, 113, 61, 111], k);
      if (oops) {
        P.path(c, [sx + 8, sy - 36, sx + 12, sy - 42], 1.6, k);
        P.path(c, [sx - 4, sy - 38, sx - 5, sy - 45], 1.6, k);
      }
      c.restore();
      P.curve(c, [42, 46, 62, 41.4, 84, 38.6, 106, 41.4, 128, 46], 1.6, '#ffdf9a');
      // sentries
      P.blob(c, [142, 112, 142, 100, 147, 96, 146, 90, 152, 88, 157, 92, 155, 96, 160, 102, 166, 110, 158, 109, 156, 113], '#5fae7a');
      P.circ(c, 151, 91.4, 0.9, '#1c2a3a');
      for (let i = 0; i < 3; i++) P.poly(c, [155 + i * 3, 96 + i * 4, 159 + i * 3, 96 + i * 4, 157.6 + i * 3, 101 + i * 4], '#f2c14a');
      P.rr(c, 14, 108, 10, 9, 1.4, '#c8503a');
      P.rr(c, 23, 110, 9, 8, 1.4, '#f2c14a');
      P.rr(c, 17, 100, 9, 8.6, 1.4, '#2f7f86');
    },
    air(c, s) {
      P.glowAt(c, 86, 84, 78, '255,206,100', 0.34 + 0.02 * sin(s.t * 5));
      const l = s.last('toypiano');
      if (l.age < 1.1) {
        const k = l.age / 1.1,
          x = 104 + (l.i % 5) * 3;
        P.ell(c, x + sin(k * 6) * 3, 40 - k * 22, 2, 1.5, `rgba(255,236,170,${1 - k})`, -0.4);
        P.seg(c, x + 1.8 + sin(k * 6) * 3, 39 - k * 22, x + 1.8 + sin(k * 6) * 3, 32 - k * 22, 0.8, `rgba(255,236,170,${1 - k})`);
      }
    },
    dark(c, s) {
      const q = s.t % 9;
      for (const [x, y] of [
        [18, 14],
        [62, 10],
        [92, 16],
        [138, 22]
      ])
        P.circ(c, x, y, 1.2, 'rgba(180,240,160,.35)');
      if (q < 0.7) P.glowAt(c, 86, 84, 44, '255,206,100', 0.3 * sin((q / 0.7) * PI));
    }
  };

  /* ---------- Stretch Johansson sleeps around it ---------- */

  R.bass = {
    glow: [255, 160, 110],
    lamp: [36, 30, 158],
    dim: '#4a1f48',
    cast: ['#a25a3c', 6, 3],
    back(c) {
      P.shell(c, { wall: '#d4835a', paper: 'pin', ink: '#c87850', floor: '#54506a', skirt: '#f2d3b0', boards: 'rgba(20,10,40,.3)' });
      P.rect(c, 6, 44, 22, 30, '#2f4a6a');
      P.rect(c, 8, 46, 18, 26, '#f2d3b0');
      P.circ(c, 17, 57, 5, '#2f4a6a');
      P.rect(c, 11, 65, 12, 1.6, '#2f4a6a');
      P.pendant(c, 36, 6, '#ffe0a8', '#fffbe6', 0);
      // the bed goes round
      P.blob(c, [2, 114, 4, 98, 30, 95, 62, 97, 76, 100, 84, 112, 70, 118, 10, 119], '#f7efe0');
      P.blob(c, [30, 116, 32, 97, 62, 96, 78, 101, 84, 112, 72, 118], '#4a7a9a');
      P.blob(c, [5, 101, 8, 94, 22, 92, 30, 96, 26, 103, 10, 105], '#ffffff');
      P.blob(c, [118, 113, 126, 101, 150, 98, 172, 98, 172, 118, 126, 118], '#4a7a9a');
      P.curve(c, [44, 98, 42, 108, 46, 117], 0.8, '#3a648a');
      P.curve(c, [60, 97, 60, 107, 64, 117], 0.8, '#3a648a');
      P.curve(c, [140, 101, 138, 109, 140, 117], 0.8, '#3a648a');
    },
    play(c, s) {
      const l = s.last('pizz'),
        pl = Math.exp(-l.age / 0.12),
        ring = Math.exp(-l.age / 0.7),
        nod = 1.4 * sin(s.t * PI) + pl;
      const m = l.e ? l.e.m : 37,
        pos = clamp((m - 28) / 18, 0, 1);
      const bx = 98;
      // Stretch, who has to fold a little
      P.limb(c, 72, 82, 66, 112, 16, 16, 1, 8.4, '#2a2438', { shoe: '#c8402f', dir: -1 });
      P.limb(c, 78, 82, 84, 112, 16, 16, -1, 8.4, '#352e48', { shoe: '#c8402f' });
      P.torso(c, 74, 48 + nod * 0.4, 75, 84, 21, 17, '#2f7f86');
      if (!P.mono) for (let i = 0; i < 5; i++) P.seg(c, 65.5, 54 + i * 6 + nod * 0.4, 84, 54 + i * 6 + nod * 0.3, 1.6, '#f7efe0');
      P.head(c, 74 + nod * 0.7, 32 + nod, {
        r: 10,
        dir: 0.4,
        tilt: 0.14 + nod * 0.03,
        skin: '#e6b48c',
        style: 'long',
        hair: '#e6c070',
        eyes: 'closed',
        mouth: pl > 0.3 ? 'o' : 'flat',
        gape: 0.3,
        brow: 0.2,
        browCol: '#b8924a',
        flush: 0.25,
        beard: '#d9ae5a',
        over: P.beanie('#8a3f5a', '#7a3450')
      });
      // the bass, whose lease it is
      c.save();
      c.translate(bx, 78);
      c.rotate(0.07);
      P.seg(c, 0, 33, 0, 38, 1.8, '#1c1218');
      P.blob(
        c,
        [-6, -28, 0, -31, 6, -28, 15, -21, 14, -8, 13, 2, 20, 11, 22, 24, 14, 33, 0, 35, -14, 33, -22, 24, -20, 11, -13, 2, -14, -8, -15, -21],
        '#7a3a20'
      );
      if (!P.mono) {
        P.blob(
          c,
          [-5, -25, 0, -28, 5, -25, 12, -19, 11, -8, 10, 3, 17, 12, 18, 23, 12, 30, 0, 32, -12, 30, -18, 23, -17, 12, -10, 3, -11, -8, -12, -19],
          '#b5622e'
        );
        P.blob(c, [-8, -20, -3, -23, -4, -6, -9, 6, -14, 16, -14, 10, -9, 0, -9, -10], 'rgba(255,200,130,.4)');
        P.curve(c, [-9, 2, -11, 8, -8, 14], 1.2, '#2a1218');
        P.curve(c, [9, 2, 11, 8, 8, 14], 1.2, '#2a1218');
        P.poly(c, [-5, 10, 5, 10, 6, 13, -6, 13], '#f2d3b0');
        P.poly(c, [-3, 14, 3, 14, 2, 27, -2, 27], '#2a1218');
      }
      P.poly(c, [-3, -4, 3, -4, 2, -86, -2, -86], '#2a1218');
      P.blob(c, [-4, -72, 4, -72, 5, -84, 2, -90, -2, -90, -5, -84], '#7a3a20');
      for (const v of [-1, 1]) for (const y of [-80, -75]) P.seg(c, v * 4, y, v * 8, y - 1, 1.6, '#c9a05a');
      if (!P.mono)
        for (let i = 0; i < 4; i++) {
          const x = -2.1 + i * 1.4,
            w = (i === m % 4 ? ring : ring * 0.12) * 2 * sin(s.t * 60 + i);
          P.curve(c, [x * 0.7, -72, x + w * 0.5, -40, x + w, -10, x, 11], 0.5, '#fff0d0');
        }
      c.restore();
      // hands
      const ny = lerp(16, 50, pos),
        nx = bx + (78 - ny) * 0.07;
      P.limb(c, 82, 55 + nod * 0.4, nx - 1.6, ny, 17, 17, 1, 6, '#2f7f86', { hand: '#e6b48c', r: 3.4 });
      P.limb(c, 67, 56 + nod * 0.4, bx - 3 - pl * 5, 68 + pl * 2, 18, 19, 1, 6, '#3a909a', { hand: '#e6b48c', r: 3.4 });
      // his hot water bottle and his other pillow
      P.blob(c, [128, 98, 132, 90, 146, 89, 154, 93, 152, 101, 136, 103], '#ffffff');
    },
    air(c, s) {
      P.glowAt(c, 36, 20, 56, '255,232,180', 0.55);
      const l = s.last('pizz');
      if (l.age < 0.6)
        for (let i = 0; i < 2; i++) P.arc(c, 98, 88, 26 + i * 6 + l.age * 26, -0.7, 0.7, 1.1, `rgba(255,232,200,${0.5 * (1 - l.age / 0.6)})`);
    }
  };

  /* ---------- Yusuf Demir. The kettle is always on ---------- */

  R.accordion = {
    glow: [120, 240, 230],
    lamp: [58, 18, 150],
    dim: '#1f3a66',
    cast: ['#4a9a94', 5, 3],
    back(c) {
      P.shell(c, { wall: '#63bab0', paper: 'tile', ink: '#56aca2', floor: '#e6d6b4', checks: '#c8603a', skirt: '#f2c14a' });
      P.rect(c, -2, 58, 172, 4, '#f2c14a');
      P.pendant(c, 58, 2, '#f2c14a', '#fffbe0', 0);
      // strings of things
      P.seg(c, 8, 6, 40, 10, 0.7, '#7a4a2e');
      for (let i = 0; i < 5; i++) {
        P.blob(
          c,
          [10 + i * 6.4, 8 + i, 13 + i * 6.4, 9 + i, 12.4 + i * 6.4, 20 + i, 11 + i * 6.4, 22 + i],
          ['#c8302f', '#d9523f', '#c8302f', '#e07a3a', '#c8302f'][i]
        );
      }
      P.rect(c, 104, 34, 58, 2.4, '#8f5a3a');
      for (const [x, col, h] of [
        [108, '#c8503a', 9],
        [117, '#f7efe0', 12],
        [127, '#2f7f86', 9],
        [136, '#f2c14a', 12],
        [146, '#8a3f6a', 10],
        [155, '#f7efe0', 9]
      ]) {
        P.rr(c, x - 3.6, 34 - h, 7.4, h, 1.4, col);
        P.rect(c, x - 3, 34 - h - 1.6, 6, 2, '#8f5a3a');
      }
      // stove
      P.rr(c, 116, 70, 46, 42, 3, '#f7efe0');
      P.rect(c, 114, 68, 50, 4, '#5a5f6a');
      P.rr(c, 121, 82, 36, 22, 2, '#5a5f6a');
      P.rr(c, 124, 85, 30, 14, 2, '#e0783a');
      for (let i = 0; i < 4; i++) P.circ(c, 124 + i * 10, 77, 1.8, '#5a5f6a');
      P.rect(c, 8, 84, 24, 3, '#8f5a3a');
      P.seg(c, 12, 87, 11, 112, 2, '#8f5a3a');
      P.seg(c, 28, 87, 29, 112, 2, '#8f5a3a');
    },
    play(c, s) {
      const l = s.last('reeds'),
        push = l.e ? l.e.push : 1,
        k = l.e ? clamp(l.age / (l.e.d * QH.SIX), 0, 1) : 0,
        w = lerp(push > 0 ? 40 : 20, push > 0 ? 20 : 40, ease(k));
      const kt = s.last('kettle'),
        boil = kt.age < 2.2 ? 1 : 0.25;
      s.mem.boil = (s.mem.boil || 0) + (boil - (s.mem.boil || 0)) * 0.1;
      const tap = abs(sin(s.t * PI)),
        cx = 72,
        sw = sin((s.t * PI) / 2);
      // tulip glass of tea
      P.blob(c, [16, 74, 23, 74, 21.6, 79, 23, 84, 16, 84, 17.4, 79], '#c8402f');
      P.ell(c, 19.5, 84, 6, 1.4, '#ffffff');
      P.rect(c, 26, 80, 4, 4, '#ffffff');
      // stool, legs
      P.ell(c, cx, 92, 14, 3.4, '#8f5a3a');
      P.seg(c, cx - 9, 94, cx - 12, 112, 2.6, '#74452b');
      P.seg(c, cx + 9, 94, cx + 12, 112, 2.6, '#74452b');
      P.limb(c, cx - 6, 89, cx - 19, 111, 15, 16, 1, 8.8, '#4a3a5a', { shoe: '#1c1218', dir: -1 });
      P.limb(c, cx + 6, 89, cx + 19, 111 - (1 - tap) * 3, 15, 16, -1, 8.8, '#58476b', { shoe: '#1c1218' });
      P.torso(c, cx + sw, 55, cx, 88, 23, 21, '#fff6e6');
      P.poly(c, [cx - 9 + sw, 57, cx - 3 + sw, 55, cx - 1, 86, cx - 9, 86], '#8a3f4a');
      P.poly(c, [cx + 9 + sw, 57, cx + 3 + sw, 55, cx + 1, 86, cx + 9, 86], '#8a3f4a');
      P.head(c, cx + sw * 2, 41, {
        r: 10,
        dir: 0.25 * sw,
        tilt: 0.12 * sw,
        skin: '#c98f68',
        style: 'short',
        hair: '#2a1a22',
        eyes: 'closed',
        mouth: 'smile',
        brow: -0.6,
        flush: 0.35,
        tache: '#2a1a22'
      });
      // accordion
      const y = 74,
        L = cx - w / 2,
        Rr = cx + w / 2,
        tilt = 0.05 * sw;
      c.save();
      c.translate(cx, y);
      c.rotate(tilt);
      c.translate(-cx, -y);
      const n = 9,
        p = [];
      for (let i = 0; i <= n * 2; i++) p.push(L + (w * i) / (n * 2), y - 12 - (i % 2 ? 1.8 : 0));
      for (let i = n * 2; i >= 0; i--) p.push(L + (w * i) / (n * 2), y + 11 + (i % 2 ? 1.8 : 0));
      P.poly(c, p, '#c8302f');
      if (!P.mono)
        for (let i = 1; i < n * 2; i += 2)
          P.seg(c, L + (w * i) / (n * 2), y - 13, L + (w * i) / (n * 2), y + 12, 0.8, i % 4 === 1 ? '#f2c14a' : '#8a1f2a');
      P.rr(c, L - 11, y - 14, 12, 27, 3, '#1f5a5f');
      P.rr(c, Rr - 1, y - 14, 13, 27, 3, '#1f5a5f');
      P.rect(c, Rr + 8, y - 13, 5, 25, '#fff6e6');
      if (!P.mono) {
        for (let i = 0; i < 6; i++) P.rect(c, Rr + 8, y - 11 + i * 4.2, 3, 1.7, '#1c1218');
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) P.circ(c, L - 8 + j * 4, y - 10 + i * 4, 0.9, '#f7efe0');
        P.path(c, [Rr + 1.6, y - 9, Rr + 5.4, y - 5, Rr + 1.6, y, Rr + 5.4, y + 5, Rr + 1.6, y + 9], 0.8, '#f2c14a');
      }
      c.restore();
      P.limb(c, cx - 9 + sw, 61, L - 9, y + 2 - sw, 14, 14, 1, 6.2, '#fff6e6', { hand: '#c98f68', r: 3.4 });
      P.limb(c, cx + 9 + sw, 61, Rr + 11, y - 2 + sw + sin(s.t * 6) * 1.4, 14, 14, -1, 6.2, '#fff6e6', { hand: '#c98f68', r: 3.4 });
      // kettle
      const j = s.mem.boil * sin(s.t * 40) * 0.5;
      for (const x of [126, 150]) P.path(c, [x, 68, x, 64.6, x + (x < 138 ? 5 : -5), 64.6], 1.3, '#1c1218');
      c.save();
      c.translate(j, -4.4);
      P.blob(c, [128, 68, 127, 58, 133, 52, 143, 52, 149, 58, 148, 68], '#c8503a');
      P.path(c, [128, 62, 121, 57, 119, 53], 3, '#c8503a');
      P.path(c, [131, 52, 133, 44, 143, 44, 145, 52], 1.8, '#1c1218');
      P.circ(c, 138, 50.6, 1.8, '#1c1218');
      if (!P.mono) P.ell(c, 143, 58, 2, 3.6, 'rgba(255,255,255,.45)', 0.4);
      c.restore();
    },
    air(c, s) {
      const b = s.mem.boil || 0;
      for (let i = 0; i < 6; i++) {
        const k = (s.t * (0.35 + b * 0.6) + i / 6) % 1;
        P.ell(c, 118 - k * (6 + b * 14), 47 - k * 30, 1.6 + k * 6, 1.4 + k * 4.4, `rgba(255,255,255,${(0.22 + 0.4 * b) * (1 - k)})`);
      }
      for (let i = 0; i < 6; i++) {
        const f = 0.35 * sin(s.t * 13 + i * 2);
        P.ell(c, 129.6 + i * 3.4, 66.4, 1.1, 2 + f, 'rgba(110,180,255,.85)');
        P.ell(c, 129.6 + i * 3.4, 65.2 - f, 0.6, 1, 'rgba(255,220,160,.95)');
      }
      P.glowAt(c, 138, 92, 26, '255,140,60', 0.4);
      P.glowAt(c, 58, 14, 52, '255,250,200', 0.5);
      const k = (s.t * 0.4) % 1;
      P.ell(c, 19 + sin(k * 6) * 1.4, 72 - k * 10, 1 + k, 1.6 + k * 1.4, `rgba(255,255,255,${0.4 * (1 - k)})`);
    },
    dark(c, s) {
      P.glowAt(c, 138, 66, 16, '90,150,255', 0.4);
      for (let i = 0; i < 6; i++) P.ell(c, 129.6 + i * 3.4, 66.4 + 0.4 * sin(s.t * 9 + i), 0.9, 1.8, 'rgba(130,190,255,.85)');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
