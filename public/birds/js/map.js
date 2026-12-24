/* The Conjecture Isles. One fixed, imaginary archipelago shared by every
   bird in the guide: a handful of hand-placed hills roughened with noise.
   FG.drawMap paints it on a canvas and tints the part a bird lives in. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = root.FG;

  const WORLD_W = 1.6, WORLD_H = 1; // the map is 16:10
  const SEA = 0.33;

  /* x, y, radius, height */
  const HILLS = [
    [0.45, 0.42, 0.16, 1.0],   // Mt. Perhaps
    [0.63, 0.52, 0.2, 0.75],   // the body of Conjecture, the main island
    [0.83, 0.63, 0.17, 0.56],  // the Dithering Marshes
    [0.69, 0.27, 0.1, 0.52],   // Cape Maybe
    [0.5, 0.72, 0.11, 0.52],   // the Tentative Hills
    [0.96, 0.47, 0.08, 0.46],
    [1.26, 0.27, 0.11, 0.82],  // Isle of Second Thoughts
    [1.35, 0.4, 0.06, 0.5],
    [0.2, 0.8, 0.05, 0.66],    // The Afterthoughts
    [0.31, 0.91, 0.038, 0.6],
    [0.09, 0.9, 0.03, 0.56],
    [1.45, 0.77, 0.05, 0.66],  // Last Resort
  ];

  /* place names, in map coordinates; `at` is where the text is anchored */
  const LABELS = [
    { name: 'Mt. Perhaps', x: 0.45, y: 0.42, peak: true },
    { name: 'Cape Maybe', x: 0.64, y: 0.15 },
    { name: 'Dithering Marshes', x: 1.02, y: 0.85 },
    { name: 'Isle of Second Thoughts', x: 1.27, y: 0.04 },
    { name: 'The Afterthoughts', x: 0.21, y: 0.975 },
    { name: 'Last Resort', x: 1.45, y: 0.92 },
  ];

  function hash2(ix, iy) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y) {
    let s = 0, amp = 0.5, f = 1;
    for (let i = 0; i < 4; i++) { s += amp * vnoise(x * f, y * f); amp *= 0.5; f *= 2.03; }
    return s / 0.9375;
  }

  /* Height above sea level; negative is water. Hills combine as a soft
     maximum, so neighbouring islands do not merge through their skirts. */
  function elevation(x, y) {
    let sum = 0;
    for (const [cx, cy, r, amp] of HILLS) {
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      sum += Math.pow(amp * Math.exp(-d2 / (2 * r * r)), 2.5);
    }
    const bays = fbm(x * 4.2 + 3.1, y * 4.2 + 7.7) - 0.5;
    const detail = fbm(x * 13 + 1.7, y * 13 + 9.2) - 0.5;
    return Math.pow(sum, 0.4) + 0.34 * bays + 0.09 * detail - SEA;
  }

  const near = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
  const main = (x, y) => x > 0.14 && x < 1.08 && !(x < 0.37 && y > 0.72);
  const divide = (x, y) => y + 0.16 * (fbm(x * 3.3 + 11, y * 3.3 + 2) - 0.5); // a wandering east-west line

  /* does a bird of this habitat occur at (x, y) with elevation e? */
  const RANGES = {
    montane: (e, x) => e > 0.47 && x < 1,
    forest: (e, x, y) => e > 0.13 && e < 0.5 && main(x, y),
    north: (e, x, y) => e > 0.02 && main(x, y) && divide(x, y) < 0.44,
    south: (e, x, y) => e > 0.02 && main(x, y) && divide(x, y) > 0.56,
    lowland: (e) => e > 0 && e < 0.15,
    marsh: (e, x, y) => e > 0 && e < 0.3 && near(x, y, 0.85, 0.65, 0.17),
    coast: (e) => e > -0.02 && e < 0.06,
    offshore: (e) => e <= 0 && e > -0.1,
    second: (e, x, y) => e > 0 && x > 1.08 && y < 0.6,
    after: (e, x, y) => e > 0 && x < 0.37 && y > 0.72,
    last: (e, x, y) => e > 0 && x > 1.36 && y > 0.62,
    everywhere: (e) => e > 0,
  };

  const grids = new Map();
  function grid(W, H) {
    const key = W + 'x' + H;
    if (!grids.has(key)) {
      const E = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) E[y * W + x] = elevation(((x + 0.5) / W) * WORLD_W, ((y + 0.5) / H) * WORLD_H);
      }
      grids.set(key, E);
    }
    return grids.get(key);
  }

  /* resolve any CSS colour to [r, g, b] by letting the canvas parse it */
  function rgbOf(ctx, css) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = css.trim() || '#000';
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  FG.drawMap = function (canvas, habitat) {
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const W = Math.max(200, Math.round((canvas.clientWidth || 360) * dpr));
    const H = Math.round(W / (WORLD_W / WORLD_H));
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const cs = getComputedStyle(canvas);
    const land = rgbOf(ctx, cs.getPropertyValue('--map-land'));
    const ink = rgbOf(ctx, cs.getPropertyValue('--map-ink'));
    const tint = rgbOf(ctx, cs.getPropertyValue('--map-range'));
    ctx.clearRect(0, 0, 1, 1);

    const E = grid(W, H), test = RANGES[habitat] || RANGES.everywhere;
    const img = ctx.createImageData(W, H), d = img.data;
    const band = 0.15, hatch = Math.max(4, Math.round(3.5 * dpr));
    const at = (x, y) => E[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, e = E[i], isLand = e > 0;
        const wx = ((x + 0.5) / W) * WORLD_W, wy = ((y + 0.5) / H) * WORLD_H;
        const inRange = test(e, wx, wy);
        const r = at(x + 1, y), b = at(x, y + 1), l = at(x - 1, y), t = at(x, y - 1);
        const shore = isLand !== r > 0 || isLand !== b > 0 || isLand !== l > 0 || isLand !== t > 0;
        let c = null, alpha = 255;
        if (shore) c = ink;
        else if (isLand) {
          c = inRange ? tint : land;
          const lv = Math.floor(e / band);
          if (lv !== Math.floor(r / band) || lv !== Math.floor(b / band)) {
            c = [c[0] * 0.72 + ink[0] * 0.28, c[1] * 0.72 + ink[1] * 0.28, c[2] * 0.72 + ink[2] * 0.28];
          }
        } else if (inRange && (x + y) % hatch < hatch * 0.42) c = tint;
        else alpha = 0;
        const o = i * 4;
        if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
        d[o + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  FG.MAP = { LABELS, WORLD_W, WORLD_H, RANGES, elevation };
})();
