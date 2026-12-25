/* Quiet Hours: the plan of the house and its street.

   Everything is measured in the same units: a window is 168 wide and 122 high.
   art/outdoor.py does the same sums for the pictures, so what is said here
   about walls and windows has to stay true there as well. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});
  const lerp = (a, b, t) => a + (b - a) * t;

  // If somebody stumbles, the show goes on. (It is mentioned once.)
  const heard = new Set();
  QH.safe = (fn, otherwise) => {
    try {
      return fn();
    } catch (e) {
      const k = String((e && e.stack) || e)
        .split('\n')
        .slice(0, 2)
        .join(' ');
      if (!heard.has(k) && heard.size < 40) {
        heard.add(k);
        console.warn('quiet hours: somebody stumbled:', k);
      }
      return otherwise;
    }
  };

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
      cols = grid[0].length,
      wide = kind === 'wide';
    const W = cols * CW + SIDE * 2,
      GT = rows * CH + CORN,
      GY = GT + GF;
    const L = { kind, wide, rows, cols, W, GT, GY, cells: {}, order: [], OW, OH };
    grid.forEach((row, r) =>
      row.forEach((id, k) => {
        const cx = SIDE + k * CW,
          cy = r * CH + (r ? CORN : 0);
        L.cells[id] = {
          id,
          row: r,
          col: k,
          x: cx + OX,
          y: cy + OY,
          flat: rows - r + 'ABCDEF'[k],
          arch: r === 0 || (r + (wide ? 0 : 1)) % 3 === 2
        };
        L.order.push(id);
      })
    );
    const mid = W / 2;
    L.mid = mid;
    L.door = { x: mid - 34, y: GY - 108, w: 68, h: 102 };
    L.panel = { x: mid + 48, y: GY - 74, w: 22, h: 34 };
    L.plaque = { x: mid - 104, y: GY - 88, w: 54, h: 30 };
    L.home = { x: wide ? W - 330 : W - 186, y: GY - 92, w: 92, h: 56 };
    L.shop = { x: wide ? 96 : 44, y: GT + 18, w: wide ? 292 : 250, h: GF - 24 };
    L.sign = { x: mid, y: -36, h: 54 };
    // the bakery's window, and the board over it
    L.pane = { x: L.shop.x + 12, y: L.shop.y + 38, w: L.shop.w - 74, h: 58 };
    L.board = { x: L.shop.x + L.shop.w / 2, y: L.shop.y + 14 };
    L.shopdoor = { x: L.shop.x + L.shop.w - 54, y: L.shop.y + 34, w: 42, h: GY - L.shop.y - 34 };
    // chimneys: left edge, width, how far above y = -28 they reach
    L.chimneys = (
      wide
        ? [
            [W * 0.085, 44, 46],
            [W * 0.845, 58, 54],
            [W * 0.945, 30, 34]
          ]
        : [
            [W * 0.07, 40, 44],
            [W * 0.88, 52, 50]
          ]
    ).map(([x, w, t]) => ({ x, w, y: -28 - t - 16, pots: Array.from({ length: Math.max(1, Math.floor(w / 17)) }, (_, i, n = Math.max(1, Math.floor(w / 17))) => x + (w * (i + 0.5)) / n) }));
    // where the plaster has come off and somebody small has moved in
    L.holes = (
      wide
        ? [
            [0.995, 0.5, -17.5, 0, 1],
            [0.022, 0.86, 1.2, 0, 1.25],
            [0.505, 0.485, -6.5, 0, 0.96],
            [0.335, 0.86, 9.2, 0, 0.96]
          ]
        : [
            [0.99, 0.42, -15.5, 21, 1.06],
            [0.03, 0.7, 2.6, 0, 1.25],
            [0.5, 0.52, 0, 0, 0.94]
          ]
    ).map(([u, v, dx, dy, k]) => ({ x: W * u + dx, y: CH + (GT - CH) * v + dy, k }));
    L.drain = W - 12;
    L.aerial = { x: W * (wide ? 0.8 : 0.74), y: -26 };
    L.cock = { x: W * (wide ? 0.155 : 0.2), y: -26 };
    // cellar windows, 34 by 17
    L.grilles = (wide ? [0.36, 0.62, 0.9] : [0.593]).map((k) => ({ x: W * k, y: GY - 23, w: 34, h: 17 }));
    L.balconies = wide ? ['cello', 'gramophone', 'morse'] : ['gramophone', 'shower', 'piano'];
    // ledges a cat can walk on, by row; 0 is the big cornice under the roof
    L.ledges = [];
    for (let r = 1; r < rows - 1; r++) L.ledges.push((r + 1) * CH + CORN - 4);

    // the street
    const F = wide
      ? { lamp: 433, post: 48, stand: 517, bike: 752, sled: 942, bench: 1008, tree: 1105, snowman: 1236 }
      : { lamp: 318, post: 22, stand: 412, bike: 596, sled: 482, bench: 744, tree: 838, snowman: 668 };
    L.lamp = F.lamp;
    L.lampY = GY + 22;
    L.stand = F.stand;
    L.at = {
      lamp: { x: F.lamp, y: GY + 22 },
      post: { x: F.post, y: GY + 24 },
      bike: { x: F.bike, y: GY + 20 },
      sled: { x: F.sled, y: GY + (wide ? 44 : 60) },
      bench: { x: F.bench, y: GY + 13 },
      tree: { x: F.tree, y: GY + 18 },
      snowman: { x: F.snowman, y: GY + (wide ? 34 : 44) }
    };
    L.snowman = L.at.snowman;
    // where the two of you stand
    L.road = GY + 62;
    return L;
  };
  QH.dim = { CW, CH, OW, OH, OX, OY, SIDE, CORN, GF };
  QH.lerp = lerp;

  // The shape of a window opening: the round-headed ones are a little taller in the middle.
  QH.inWindow = (q, x, y, g) => {
    const m = g || 0,
      u = x - q.x,
      v = y - q.y;
    if (u < -m || u > OW + m || v > OH + m) return false;
    if (!q.arch) return v > -m;
    const t = u / OW,
      top = 13 * (1 - t) * (1 - t) - 26 * t * (1 - t) + 13 * t * t;
    return v > top - m;
  };
  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : globalThis);
