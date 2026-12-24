/* Quiet Hours: the house.

   Painted in its daytime colours: pink stucco, white trim, a green slate
   mansard. At night a light map is multiplied over it (see stage.js), so what
   you see by moonlight and by the light of the windows is this same paint. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { clamp, lerp, TAU } = P;
  const h = QH.hash,
    { sin, cos, PI, floor, min, max, abs } = Math;

  const CW = 204,
    CH = 162,
    OW = 168,
    OH = 122,
    OX = 18,
    OY = 20,
    SIDE = 34,
    CORN = 16,
    GF = 134;

  // Who lives above whom matters: the tap dancer is over the man with the broom.
  const GRID = {
    wide: [
      ['novelist', 'leak', 'astronomer', 'ghost', 'trumpet', 'cradle'],
      ['cello', 'tap', 'fish', 'gramophone', 'shower', 'morse'],
      ['pingpong', 'broom', 'clock', 'glasses', 'piano', 'tent'],
      ['snorer', 'bass', 'plants', 'knitter', 'dog', 'accordion']
    ],
    tall: [
      ['leak', 'astronomer', 'ghost', 'novelist'],
      ['trumpet', 'cradle', 'fish', 'cello'],
      ['gramophone', 'tap', 'morse', 'shower'],
      ['pingpong', 'broom', 'glasses', 'piano'],
      ['tent', 'clock', 'plants', 'dog'],
      ['snorer', 'accordion', 'knitter', 'bass']
    ]
  };

  QH.plan = function (kind) {
    const grid = GRID[kind],
      rows = grid.length,
      cols = grid[0].length;
    const W = cols * CW + SIDE * 2,
      GT = rows * CH + CORN,
      GY = GT + GF;
    const L = { kind, rows, cols, W, GT, GY, cells: {}, order: [], top: -118, OW, OH };
    grid.forEach((row, r) =>
      row.forEach((id, k) => {
        const cx = SIDE + k * CW,
          cy = r * CH + (r ? CORN : 0);
        L.cells[id] = {
          id,
          row: r,
          col: k,
          cx,
          cy,
          x: cx + OX,
          y: cy + OY,
          flat: rows - r + 'ABCDEF'[k],
          arch: r === 0 || (r + (kind === 'wide' ? 0 : 1)) % 3 === 2
        };
        L.order.push(id);
      })
    );
    const mid = W / 2;
    L.door = { x: mid - 34, y: GY - 108, w: 68, h: 102 };
    L.panel = { x: mid + 48, y: GY - 74, w: 22, h: 34 };
    L.plaque = { x: mid - 104, y: GY - 88, w: 54, h: 30 };
    L.home = kind === 'wide' ? { x: W - 330, y: GY - 92, w: 92, h: 56 } : { x: W - 186, y: GY - 92, w: 92, h: 56 };
    L.shop = kind === 'wide' ? { x: 96, y: GT + 18, w: 292, h: GF - 24 } : { x: 44, y: GT + 18, w: 250, h: GF - 24 };
    L.lamp = kind === 'wide' ? W * 0.335 : W * 0.36;
    L.stand = kind === 'wide' ? W * 0.4 : W * 0.44;
    L.sign = { x: mid, y: -36, h: 54 };
    L.snowman = { x: W * 0.93, y: GY + 26 };
    return L;
  };

  /* ---------- snow ---------- */

  function cap(c, x1, x2, y, t, seed, col) {
    const n = max(3, floor((x2 - x1) / 9)),
      p = [];
    p.push(x1 - 1, y + 0.6);
    for (let i = 0; i <= n; i++) p.push(lerp(x1, x2, i / n), y - t * (0.6 + 0.6 * h(seed, i, 4)) * (i === 0 || i === n ? 0.5 : 1));
    p.push(x2 + 1, y + 0.6);
    for (let i = n; i > 0; i -= 2) p.push(lerp(x1, x2, i / n), y + 1.4 * h(seed, i, 8));
    P.blob(c, p, col || '#ffffff');
  }
  function icicles(c, x1, x2, y, seed, k) {
    for (let x = x1; x < x2; x += 5 + 9 * h(seed, floor(x), 1)) {
      const l = (3 + 9 * h(seed, floor(x), 2)) * (k || 1);
      P.poly(c, [x, y, x + 2.2, y, x + 1.1, y + l], '#eef6ff');
    }
  }

  // The shape of a window opening, as a path from its top left corner.
  QH.opening = function (c, arch, grow) {
    const g = grow || 0;
    c.beginPath();
    if (arch) {
      c.moveTo(-g, OH + g);
      c.lineTo(-g, 13 - g * 0.4);
      c.quadraticCurveTo(OW / 2, -13 - g * 1.6, OW + g, 13 - g * 0.4);
      c.lineTo(OW + g, OH + g);
    } else c.rect(-g, -g, OW + g * 2, OH + g * 2);
    c.closePath();
  };

  /* ---------- masonry ---------- */

  const TRIM = '#f6e8d6',
    TRIM2 = '#e3cdb8',
    SHADE = 'rgba(70,30,50,.28)',
    SOFT = 'rgba(70,30,50,.13)';

  function stucco(c, x, y, w, hh, seed) {
    const g = c.createLinearGradient(0, y, 0, y + hh);
    g.addColorStop(0, '#efb79c');
    g.addColorStop(1, '#e2a287');
    c.fillStyle = g;
    c.fillRect(x, y, w, hh);
    const n = floor((w * hh) / 1500);
    for (let i = 0; i < n; i++) {
      const a = h(seed, i, 1),
        b = h(seed, i, 2),
        k = h(seed, i, 3);
      c.fillStyle = k < 0.5 ? `rgba(255,232,214,${0.05 + 0.08 * k})` : `rgba(150,70,70,${0.03 + 0.05 * (k - 0.5)})`;
      c.beginPath();
      c.ellipse(x + a * w, y + b * hh, 6 + 22 * h(seed, i, 5), 3 + 9 * h(seed, i, 6), 0, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < n * 1.6; i++) {
      c.fillStyle = h(seed, i, 9) < 0.5 ? 'rgba(120,60,60,.16)' : 'rgba(255,240,226,.22)';
      c.fillRect(x + h(seed, i, 7) * w, y + h(seed, i, 8) * hh, 1.2, 1.2);
    }
  }
  // Where the stucco has come away.
  function bricks(c, x, y, w, hh, seed) {
    const p = [],
      n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = 0.72 + 0.4 * h(seed, i, 1);
      p.push(x + cos(a) * w * 0.5 * r, y + sin(a) * hh * 0.5 * r);
    }
    c.save();
    P.trace(c, p, true);
    c.fillStyle = '#c98f78';
    c.fill();
    c.clip();
    for (let j = 0; j * 6.4 < hh * 1.3; j++)
      for (let i = -1; i * 13 < w * 1.3; i++) {
        const k = h(seed + j, i, 5);
        P.rr(c, x - w * 0.62 + i * 13 + (j % 2) * 6.5, y - hh * 0.62 + j * 6.4, 12, 5.4, 0.8, k < 0.3 ? '#b05a44' : k < 0.7 ? '#bd6750' : '#a24d3c');
      }
    c.restore();
    P.trace(c, p, true);
    c.lineWidth = 1;
    c.strokeStyle = 'rgba(120,50,50,.35)';
    c.stroke();
  }

  function surround(c, q, L) {
    const { x, y, row, arch } = q,
      s = row * 31 + q.col * 7;
    c.save();
    c.translate(x, y);
    // damp under the sill
    for (let i = 0; i < 3; i++) {
      const u = 14 + h(s, i, 1) * 140,
        l = 6 + 12 * h(s, i, 2);
      P.rect(c, u, OH + 8, 2 + 3 * h(s, i, 3), l, 'rgba(110,50,60,.08)');
    }
    if (row > 0) {
      c.save();
      c.translate(2.5, 3.5);
      QH.opening(c, arch, 10);
      c.fillStyle = SOFT;
      c.fill();
      c.restore();
    }
    QH.opening(c, arch, 9.5);
    c.fillStyle = TRIM;
    c.fill();
    QH.opening(c, arch, 6);
    c.fillStyle = TRIM2;
    c.fill();
    QH.opening(c, arch, 3.4);
    c.fillStyle = TRIM;
    c.fill();
    if (row > 0 && !arch) {
      // hood over the window
      if ((row + (L.kind === 'wide' ? 0 : 1)) % 3 === 1) {
        P.rect(c, -14, -17, OW + 28, 6, TRIM);
        P.rect(c, -14, -11.4, OW + 28, 2, SHADE);
        P.poly(c, [OW / 2 - 9, -10, OW / 2 + 9, -10, OW / 2 + 6, 1, OW / 2 - 6, 1], TRIM);
        P.path(c, [OW / 2 - 9, -10, OW / 2 - 6, 1, OW / 2 + 6, 1, OW / 2 + 9, -10], 0.7, SHADE);
        cap(c, -14, OW + 14, -17, 4.4, s + 3);
      } else {
        P.rect(c, -13, -14, OW + 26, 5, TRIM);
        P.rect(c, -13, -9.4, OW + 26, 1.8, SHADE);
        for (const u of [-8, OW + 2]) P.rect(c, u, -9, 6, 9, TRIM);
        cap(c, -13, OW + 13, -14, 3.6, s + 3);
      }
    } else if (row > 0) {
      P.poly(c, [OW / 2 - 8, -13, OW / 2 + 8, -13, OW / 2 + 5, 1, OW / 2 - 5, 1], TRIM);
      P.path(c, [OW / 2 - 8, -13, OW / 2 - 5, 1, OW / 2 + 5, 1, OW / 2 + 8, -13], 0.7, SHADE);
    }
    // sill, brackets, and what has settled there
    P.rect(c, -10, OH + 9, OW + 20, 3, SHADE);
    for (const u of [2, OW - 10]) P.poly(c, [u, OH + 8, u + 8, OH + 8, u + 6, OH + 16, u + 2, OH + 16], TRIM2);
    P.rect(c, -13, OH + 1, OW + 26, 8, TRIM);
    P.rect(c, -13, OH + 6.4, OW + 26, 2.6, TRIM2);
    cap(c, -13, OW + 13, OH + 1.4, 3.4, s + 9);
    if (h(s, 1, 77) < 0.55) icicles(c, -9 + 90 * h(s, 2, 77), 40 + 120 * h(s, 3, 77), OH + 9, s, 0.8);
    c.restore();
  }

  function balcony(c, q) {
    c.save();
    c.translate(q.x, q.y);
    const y = OH + 2,
      t = OH - 25,
      col = '#3a3440';
    P.rect(c, -18, y + 5, OW + 36, 6, TRIM2);
    P.rect(c, -18, y + 10, OW + 36, 2, SHADE);
    for (const u of [4, OW - 12]) P.poly(c, [u, y + 11, u + 9, y + 11, u + 6, y + 23, u + 1, y + 23], TRIM2);
    c.restore();
    return { t, col };
  }
  // Railings go in front of the room, so stage.js draws them after the window.
  QH.railing = function (c, col, snow) {
    const t = OH - 22,
      y = OH + 7;
    P.seg(c, -16, t, OW + 16, t, 2.2, col);
    P.seg(c, -16, y - 2, OW + 16, y - 2, 1.6, col);
    P.seg(c, -16, t + 5, OW + 16, t + 5, 0.9, col);
    for (let x = -16; x <= OW + 16; x += 10) P.seg(c, x, t, x, y, x === -16 || x + 10 > OW + 16 ? 2 : 1, col, 'butt');
    for (let x = -11; x < OW + 12; x += 20) {
      P.arc(c, x + 5, t + 14, 4, 0, TAU, 0.9, col);
    }
    if (snow) cap(c, -17, OW + 17, t - 0.8, 2.6, 5, snow);
  };
  QH.balconies = { wide: ['cello', 'gramophone', 'morse'], tall: ['gramophone', 'shower', 'piano'] };

  function roof(c, L) {
    const { W } = L,
      y1 = CH + 3,
      y0 = -22;
    // chimneys
    for (const [x, w, t] of L.kind === 'wide'
      ? [
          [W * 0.085, 44, 46],
          [W * 0.845, 58, 54],
          [W * 0.945, 30, 34]
        ]
      : [
          [W * 0.07, 40, 44],
          [W * 0.88, 52, 50]
        ]) {
      P.rect(c, x, y0 - t, w, t + 12, '#b5614c');
      for (let j = 0; j * 6 < t + 8; j++)
        for (let i = 0; i * 12 < w + 6; i++) {
          const u = x + i * 12 - (j % 2) * 6,
            a = max(x, u),
            b = min(x + w, u + 11);
          if (b > a) P.rect(c, a, y0 - t + j * 6, b - a, 5, h(j, i, 6) < 0.4 ? '#a9543f' : '#bd6a54');
        }
      P.rect(c, x - 3, y0 - t - 4, w + 6, 6, '#8f4a3c');
      for (let i = 0; i < floor(w / 14); i++)
        P.poly(c, [x + 5 + i * 14, y0 - t - 4, x + 13 + i * 14, y0 - t - 4, x + 12 + i * 14, y0 - t - 15, x + 6 + i * 14, y0 - t - 15], '#c97a5a');
      cap(c, x - 3, x + w + 3, y0 - t - 3.4, 4, floor(x));
    }
    c.save();
    c.beginPath();
    c.moveTo(-14, y1);
    c.lineTo(W + 14, y1);
    c.lineTo(W - 20, y0);
    c.lineTo(20, y0);
    c.closePath();
    c.fillStyle = '#6f9c93';
    c.fill();
    c.clip();
    for (let j = 0; j < 17; j++)
      for (let i = -2; i * 13 < W + 40; i++) {
        const x = i * 13 + (j % 2) * 6.5,
          y = y0 + j * 11,
          k = h(j, i, 3);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 13, y);
        c.lineTo(x + 13, y + 7);
        c.quadraticCurveTo(x + 6.5, y + 14, x, y + 7);
        c.closePath();
        c.fillStyle = k < 0.25 ? '#649087' : k < 0.8 ? '#729f96' : '#80ada3';
        c.fill();
        c.lineWidth = 0.7;
        c.strokeStyle = 'rgba(30,60,64,.38)';
        c.stroke();
      }
    // snow that has slid as far as it is going to
    for (let k = 0; k <= L.cols; k++) {
      const x = SIDE + k * CW;
      P.blob(
        c,
        [
          x - 26,
          y0 - 4,
          x + 26,
          y0 - 4,
          x + 21,
          14 + 14 * h(k, 1, 1),
          x + 11,
          24 + 30 * h(k, 2, 1),
          x,
          18 + 16 * h(k, 3, 1),
          x - 12,
          28 + 26 * h(k, 4, 1),
          x - 22,
          12 + 14 * h(k, 5, 1)
        ],
        '#ffffff'
      );
      P.blob(
        c,
        [x - 17, y1, x - 14, y1 - 12 - 12 * h(k, 6, 1), x, y1 - 18 - 9 * h(k, 7, 1), x + 13, y1 - 12 - 8 * h(k, 8, 1), x + 17, y1],
        '#ffffff'
      );
    }
    c.restore();
    P.rect(c, 16, y0 - 5, W - 32, 7, '#5d877f');
    cap(c, 12, W - 12, y0 - 4, 8, 41);
    // dormers
    for (const id of L.order) {
      const q = L.cells[id];
      if (q.row) continue;
      c.save();
      c.translate(q.x, q.y);
      P.rect(c, -13, 6, OW + 30, OH + 14, 'rgba(20,40,50,.25)');
      P.rect(c, -14, 6, OW + 28, OH + 12, '#e9b096');
      P.rect(c, -14, 6, 4, OH + 12, TRIM);
      P.rect(c, OW + 10, 6, 4, OH + 12, TRIM);
      P.blob(
        c,
        [
          -22,
          14,
          -20,
          4,
          OW * 0.22,
          -13,
          OW / 2,
          -21,
          OW * 0.78,
          -13,
          OW + 20,
          4,
          OW + 22,
          14,
          OW + 6,
          9,
          OW * 0.75,
          -3,
          OW / 2,
          -9,
          OW * 0.25,
          -3,
          -6,
          9
        ],
        '#557f78'
      );
      P.blob(
        c,
        [
          -23,
          5,
          -14,
          -4,
          OW * 0.22,
          -17,
          OW / 2,
          -27,
          OW * 0.78,
          -17,
          OW + 14,
          -4,
          OW + 23,
          5,
          OW + 10,
          2,
          OW * 0.76,
          -10,
          OW / 2,
          -17.5,
          OW * 0.24,
          -10,
          -10,
          2
        ],
        '#ffffff'
      );
      c.restore();
    }
  }

  function cornice(c, L) {
    const y = CH,
      { W } = L;
    P.rect(c, -10, y + 14, W + 20, 9, SHADE);
    P.rect(c, -8, y + 6, W + 16, 11, TRIM2);
    for (let x = -4; x < W + 2; x += 12) P.rect(c, x, y + 8.6, 7, 6.4, TRIM);
    P.rect(c, -16, y - 2, W + 32, 8, TRIM);
    P.rect(c, -16, y + 4.4, W + 32, 2, TRIM2);
    cap(c, -17, W + 17, y - 1.6, 6.4, 17);
    icicles(c, -10, W * 0.3, y + 6, 3);
    icicles(c, W * 0.55, W * 0.72, y + 6, 4);
    icicles(c, W * 0.88, W + 8, y + 6, 6);
  }

  function groundFloor(c, L) {
    const { W, GT, GY, door: d, home: m, shop: b, plaque: q, panel: n } = L;
    P.rect(c, 0, GT, W, GF, '#cf9f8c');
    for (let j = 0; j < 6; j++) {
      const y = GT + 9 + j * 21;
      P.rect(c, 0, y, W, 1.6, 'rgba(90,40,60,.34)');
      P.rect(c, 0, y + 1.6, W, 1, 'rgba(255,236,220,.3)');
      for (let i = 0; i * 62 < W; i++) {
        const x = i * 62 + (j % 2) * 31;
        P.rect(c, x, y, 1.4, 21, 'rgba(90,40,60,.24)');
        if (h(j, i, 9) < 0.3) P.rect(c, x + 1.4, y + 2.4, 60, 18, 'rgba(110,50,60,.06)');
      }
    }
    P.rect(c, 0, GY - 13, W, 13, '#a97e78');
    P.rect(c, 0, GY - 13, W, 1.6, 'rgba(255,236,220,.4)');
    P.rect(c, -6, GT - 5, W + 12, 9, TRIM);
    P.rect(c, -6, GT + 3, W + 12, 2.6, SHADE);
    P.rect(c, -6, GT + 1, W + 12, 2, TRIM2);
    cap(c, -7, W + 7, GT - 4.6, 4, 23);

    // the bakery. Opens at six
    P.rect(c, b.x, b.y, b.w, b.h, '#3f6f68');
    P.rect(c, b.x + 4, b.y + 4, b.w - 8, 17, '#2f5a54');
    c.fillStyle = '#ffe9b8';
    c.font = '700 14px "Sofia Sans Condensed","Arial Narrow",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '6px';
    c.fillText('BAKERY', b.x + b.w / 2 + 3, b.y + 13);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    const ww = b.w - 74;
    P.rect(c, b.x + 10, b.y + 40, ww, b.h - 50, '#8fa39c');
    for (let y = b.y + 42; y < b.y + b.h - 11; y += 5) {
      P.rect(c, b.x + 10, y, ww, 1, 'rgba(30,50,50,.4)');
      P.rect(c, b.x + 10, y + 1, ww, 1, 'rgba(255,255,255,.25)');
    }
    P.rect(c, b.x + b.w - 56, b.y + 34, 46, b.h - 34, '#2f5a54');
    P.rect(c, b.x + b.w - 50, b.y + 40, 34, 44, '#1f3f44');
    P.rect(c, b.x + b.w - 43, b.y + 52, 20, 11, '#fff3d6');
    c.fillStyle = '#c8402f';
    c.font = '700 7.4px "Sofia Sans Condensed","Arial Narrow",sans-serif';
    c.fillText('6–14', b.x + b.w - 33, b.y + 58);
    P.circ(c, b.x + b.w - 14.6, b.y + 92, 1.8, '#e6c27a');
    for (let i = 0; i < b.w / 18; i++) {
      const x = b.x - 5 + i * ((b.w + 10) / floor(b.w / 18));
      const w = (b.w + 10) / floor(b.w / 18);
      if (x + w > b.x + b.w + 6) break;
      P.poly(c, [x + 2, b.y + 22, x + w + 2 - 2, b.y + 22, x + w, b.y + 36, x, b.y + 36], i % 2 ? '#fff3e0' : '#c8503f');
      c.beginPath();
      c.arc(x + w / 2, b.y + 36, w / 2, 0, PI);
      c.fillStyle = i % 2 ? '#fff3e0' : '#c8503f';
      c.fill();
    }
    cap(c, b.x - 5, b.x + b.w + 5, b.y + 23, 5, 61);

    // the front door
    P.rr(c, d.x - 14, d.y - 14, d.w + 28, d.h + 20, 5, TRIM);
    P.rr(c, d.x - 8, d.y - 7, d.w + 16, d.h + 13, 3, TRIM2);
    P.rect(c, d.x - 19, d.y - 21, d.w + 38, 8, TRIM);
    P.rect(c, d.x - 19, d.y - 13.4, d.w + 38, 2, SHADE);
    cap(c, d.x - 20, d.x + d.w + 20, d.y - 20.6, 4.4, 71);
    P.rect(c, d.x, d.y, d.w, d.h, '#2a1c2c');
    // steps
    P.rect(c, d.x - 16, GY - 6, d.w + 32, 6, '#d9c6b8');
    P.rect(c, d.x - 24, GY - 1, d.w + 48, 7, '#e6d6c8');
    P.rect(c, d.x - 24, GY + 5, d.w + 48, 2, SHADE);
    cap(c, d.x - 25, d.x - 6, GY - 0.6, 3.4, 72);
    cap(c, d.x + d.w + 6, d.x + d.w + 25, GY - 0.6, 3.4, 73);

    // enamel
    P.rr(c, q.x + 1, q.y + 1.6, q.w, q.h, 3, SHADE);
    P.rr(c, q.x, q.y, q.w, q.h, 3, '#f7f4ea');
    P.rr(c, q.x + 1.4, q.y + 1.4, q.w - 2.8, q.h - 2.8, 2, '#1f4a9a');
    c.fillStyle = '#f7f4ea';
    c.font = '700 8.6px "Sofia Sans Condensed","Arial Narrow",sans-serif';
    c.fillText('QUIET HOURS', q.x + q.w / 2, q.y + 10.4);
    c.font = '700 11.5px "Sofia Sans Condensed","Arial Narrow",sans-serif';
    c.fillText('22–7', q.x + q.w / 2, q.y + 21);
    // twenty-four bells
    P.rr(c, n.x + 1, n.y + 1.6, n.w, n.h, 2, SHADE);
    P.rr(c, n.x, n.y, n.w, n.h, 2, '#c9a465');
    P.rr(c, n.x + 1.2, n.y + 1.2, n.w - 2.4, n.h - 2.4, 1.4, '#a8834a');

    // a small window on the ground floor, right
    P.rect(c, m.x - 7, m.y - 7, m.w + 14, m.h + 14, TRIM);
    P.rect(c, m.x - 4, m.y - 4, m.w + 8, m.h + 8, TRIM2);
    P.rect(c, m.x - 10, m.y + m.h + 3, m.w + 20, 7, TRIM);
    P.rect(c, m.x - 10, m.y + m.h + 9, m.w + 20, 2, SHADE);
    cap(c, m.x - 10, m.x + m.w + 10, m.y + m.h + 3.4, 4, 81);
    cap(c, m.x - 7, m.x + m.w + 7, m.y - 6.6, 2.6, 82);
    // cellar grilles, a drain, a bicycle that has been here since autumn
    for (const x of L.kind === 'wide' ? [W * 0.36, W * 0.62, W * 0.9] : [W * 0.62, W * 0.93]) {
      P.rr(c, x, GY - 11, 24, 8, 1, '#4a3440');
      for (let i = 1; i < 6; i++) P.rect(c, x + i * 4, GY - 11, 1.1, 8, '#8a6a6a');
    }
    const px = W - 15;
    P.rect(c, px, CH + 20, 6, GY - CH - 28, '#8fa8a0');
    P.rect(c, px + 4.4, CH + 20, 1.6, GY - CH - 28, 'rgba(40,60,70,.35)');
    for (let y = CH + 60; y < GY; y += 96) P.rect(c, px - 1.6, y, 9.2, 4, '#7a948c');
    P.path(c, [px + 3, GY - 9, px - 3, GY - 4], 6, '#8fa8a0');
  }

  function bicycle(c, x, y) {
    const k = '#2f7f8a';
    for (const u of [0, 34]) {
      P.arc(c, x + u, y - 11, 10.6, 0, TAU, 1.7, '#2c2434');
      for (let i = 0; i < 6; i++)
        P.seg(c, x + u, y - 11, x + u + cos(((i * PI) / 6) * 2) * 10, y - 11 + sin(((i * PI) / 6) * 2) * 10, 0.35, '#8a8494');
    }
    P.path(c, [x, y - 11, x + 9, y - 27, x + 28, y - 27, x + 15, y - 11, x, y - 11], 1.9, k);
    P.path(c, [x + 9, y - 27, x + 15, y - 11], 1.9, k);
    P.path(c, [x + 34, y - 11, x + 27, y - 32], 1.9, k);
    P.path(c, [x + 24, y - 34, x + 31, y - 33, x + 33, y - 30], 1.6, '#2c2434');
    P.seg(c, x + 9, y - 27, x + 7.4, y - 32, 1.6, k);
    P.seg(c, x + 3, y - 32.6, x + 12, y - 32.6, 2.8, '#2c2434');
    cap(c, x + 2, x + 13, y - 33, 5, 91);
    cap(c, x + 11, x + 27, y - 27.4, 2.4, 92);
    P.arc(c, x, y - 11, 11.6, -2.5, -0.7, 1.8, '#ffffff');
    P.arc(c, x + 34, y - 11, 11.6, -2.4, -0.8, 1.8, '#ffffff');
  }
  function snowman(c, x, y) {
    P.ell(c, x, y + 1, 21, 4, 'rgba(70,80,140,.22)');
    P.circ(c, x, y - 11, 14, '#ffffff');
    P.circ(c, x, y - 30, 10, '#ffffff');
    P.circ(c, x + 0.5, y - 45, 7.4, '#ffffff');
    P.path(c, [x + 8, y - 32, x + 19, y - 40, x + 23, y - 39], 1.2, '#6b4636');
    P.path(c, [x + 19, y - 40, x + 20, y - 45], 1, '#6b4636');
    P.path(c, [x - 8, y - 32, x - 19, y - 37, x - 21, y - 42], 1.2, '#6b4636');
    P.poly(c, [x - 1, y - 45, x - 11, y - 43, x - 1, y - 42.4], '#f08a3a');
    P.circ(c, x - 3.4, y - 47.4, 0.9, '#2c2434');
    P.circ(c, x + 1.4, y - 47.6, 0.9, '#2c2434');
    for (const u of [-34, -29, -24]) P.circ(c, x - 1, y + u, 1, '#2c2434');
    P.blob(c, [x - 7, y - 51, x - 7.4, y - 58, x + 1, y - 61, x + 8, y - 58, x + 8, y - 51], '#8a6fb0');
    P.seg(c, x - 7, y - 51, x + 8, y - 51, 2.6, '#a58ac8');
    cap(c, x - 5, x + 6, y - 59, 2.6, 93);
  }
  function bench(c, x, y) {
    for (const u of [4, 62]) {
      P.path(c, [x + u, y, x + u, y - 14, x + u - 3, y - 31], 2.4, '#3a3440');
      P.seg(c, x + u, y - 13, x + u + 7, y, 2, '#3a3440');
    }
    for (const v of [-15, -23, -29]) P.rr(c, x, y + v, 68, 4, 1, '#8f5f42');
    cap(c, x - 1, x + 69, y - 14.6, 6, 95);
    cap(c, x - 1, x + 69, y - 29, 3.6, 96);
  }

  function street(c, L, x0, x1, y1) {
    const { GY, W } = L;
    const g = c.createLinearGradient(0, GY, 0, GY + 130);
    g.addColorStop(0, '#dfe6f4');
    g.addColorStop(0.12, '#ffffff');
    g.addColorStop(1, '#eef2fb');
    c.fillStyle = g;
    c.fillRect(x0, GY, x1 - x0, y1 - GY);
    P.rect(c, 0, GY - 1, W, 6, 'rgba(80,90,150,.2)');
    // drift against the wall
    for (const [a, b, t, s] of L.kind === 'wide'
      ? [
          [-20, 90, 10, 1],
          [392, 540, 7, 2],
          [742, 960, 8, 3],
          [1090, W + 30, 12, 4]
        ]
      : [
          [-20, 60, 10, 1],
          [300, 380, 6, 2],
          [540, 700, 7, 3],
          [W - 90, W + 30, 11, 4]
        ])
      cap(c, a, b, GY + 2, t, 100 + s);
    // kerb and road
    P.rect(c, x0, GY + 44, x1 - x0, 3, 'rgba(80,90,150,.16)');
    P.rect(c, x0, GY + 47, x1 - x0, 1.2, 'rgba(255,255,255,.9)');
    for (let i = 0; i < 60; i++) {
      const x = lerp(x0, x1, h(i, 1, 60)),
        y = GY + 58 + 70 * h(i, 2, 60);
      P.ell(c, x, y, 16 + 40 * h(i, 3, 60), 1.4, 'rgba(90,100,160,.09)');
    }
    for (const v of [66, 74])
      for (let x = x0; x < x1; x += 90)
        P.curve(
          c,
          [x, GY + v + 2 * h(floor(x), v, 1), x + 45, GY + v + 3 * h(floor(x), v, 2), x + 90, GY + v + 2 * h(floor(x) + 90, v, 1)],
          2.4,
          'rgba(90,100,160,.13)'
        );
  }

  // Everything that stays put. x0..x1 is how far the street runs either side.
  QH.paintHouse = function (c, L, x0, x1, y1) {
    const { W, GT, GY } = L;
    street(c, L, x0, x1, y1);
    roof(c, L);
    stucco(c, 0, CH + 8, W, GT - CH - 8, 7);
    for (const [u, v, w, hh, s] of L.kind === 'wide'
      ? [
          [0.995, 0.5, 44, 60, 1],
          [0.022, 0.86, 40, 74, 2],
          [0.505, 0.485, 32, 26, 3],
          [0.335, 0.86, 26, 34, 4]
        ]
      : [
          [0.99, 0.42, 44, 70, 1],
          [0.03, 0.7, 40, 80, 2],
          [0.5, 0.52, 30, 30, 3]
        ]) {
      c.save();
      c.beginPath();
      c.rect(0, CH, W, GT - CH);
      c.clip();
      bricks(c, W * u, CH + (GT - CH) * v, w, hh, s * 13);
      c.restore();
    }
    // corners
    for (const x of [-4, W - 18])
      for (let y = CH + 22, i = 0; y < GT - 10; y += 19, i++) {
        const w = i % 2 ? 22 : 16,
          u = x < 0 ? x : W + 4 - w;
        P.rr(c, u + 0.8, y + 1.2, w, 17, 1.4, SOFT);
        P.rr(c, u, y, w, 17, 1.4, i % 2 ? TRIM : TRIM2);
      }
    // a ledge below each storey, wide enough for a cat
    for (let r = 1; r < L.rows - 1; r++) {
      const y = (r + 1) * CH + CORN;
      P.rect(c, -4, y - 4, W + 8, 6, TRIM);
      P.rect(c, -4, y + 2, W + 8, 3, SHADE);
      P.rect(c, -4, y + 0.6, W + 8, 1.6, TRIM2);
      cap(c, -5, W + 5, y - 3.8, 3, 50 + r);
    }
    for (const id of QH.balconies[L.kind]) balcony(c, L.cells[id]);
    for (const id of L.order) surround(c, L.cells[id], L);
    cornice(c, L);
    groundFloor(c, L);
    // aerial and wires
    const ax = W * 0.8;
    P.seg(c, ax, -20, ax, -74, 1.6, '#4a4450');
    for (const [v, w] of [
      [-72, 13],
      [-65, 10],
      [-58, 16]
    ])
      P.seg(c, ax - w, v, ax + w, v, 1.1, '#4a4450');
    bicycle(c, L.kind === 'wide' ? W * 0.6 : W * 0.665, GY + 6);
    bench(c, L.kind === 'wide' ? 150 : 80, GY + 16);
    // lamp post
    const lx = L.lamp,
      ly = GY + 22;
    P.ell(c, lx, ly, 9, 2.6, '#2c2838');
    P.poly(c, [lx - 5, ly, lx + 5, ly, lx + 2.4, ly - 24, lx - 2.4, ly - 24], '#2c2838');
    P.seg(c, lx, ly - 20, lx, ly - 112, 3, '#2c2838');
    P.seg(c, lx - 8, ly - 96, lx + 8, ly - 96, 1.6, '#2c2838');
    P.poly(c, [lx - 5, ly - 112, lx + 5, ly - 112, lx + 9, ly - 130, lx - 9, ly - 130], '#fff2c4');
    P.poly(c, [lx - 11, ly - 130, lx + 11, ly - 130, lx + 4, ly - 138, lx - 4, ly - 138], '#2c2838');
    P.circ(c, lx, ly - 140, 1.8, '#2c2838');
    cap(c, lx - 11, lx + 11, ly - 130.6, 5, 97);
  };

  QH.dim = { CW, CH, OW, OH, OX, OY, SIDE, CORN, GF };
  QH.snowcap = cap;
  QH.snowman = snowman;
})(typeof window !== 'undefined' ? window : globalThis);
