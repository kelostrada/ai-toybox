/* Seeded randomness and colour maths. Everything in the guide is a pure
   function of the plate number, so plate 412 is the same bird for everyone. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = (root.FG = root.FG || {});

  function hash32(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* One independent stream per concern ("shape", "song", ...), so that
     changing how songs are composed never reshuffles the plumage. */
  FG.rng = function (seed) {
    const next = mulberry32(hash32(String(seed)));
    const R = () => next();
    R.range = (a, b) => a + (b - a) * next();
    R.in = (pair) => pair[0] + (pair[1] - pair[0]) * next();
    R.int = (a, b) => Math.floor(a + (b - a + 1) * next());
    R.pick = (arr) => arr[Math.floor(next() * arr.length)];
    R.chance = (p) => next() < p;
    R.sign = () => (next() < 0.5 ? -1 : 1);
    /* weighted pick from {key: weight} or [{w, ...}] */
    R.weighted = (table) => {
      const entries = Array.isArray(table)
        ? table.map((t) => [t, t.w == null ? 1 : t.w])
        : Object.entries(table);
      let total = 0;
      for (const e of entries) total += e[1];
      let x = next() * total;
      for (const e of entries) {
        x -= e[1];
        if (x <= 0) return e[0];
      }
      return entries[entries.length - 1][0];
    };
    R.shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    return R;
  };

  /* ---------- colour: OKLCH in, sRGB hex out ---------- */

  function oklabToLinear(L, a, b) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }

  const gamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

  FG.rgb = function (L, C, h) {
    const hr = (h * Math.PI) / 180;
    let c = C, lin;
    for (let i = 0; i < 24; i++) {
      lin = oklabToLinear(L, c * Math.cos(hr), c * Math.sin(hr));
      if (lin.every((v) => v >= -0.0008 && v <= 1.0008)) break;
      c *= 0.93; // pull chroma in until the colour fits sRGB
    }
    return lin.map((v) => Math.round(255 * gamma(Math.min(1, Math.max(0, v)))));
  };

  FG.hex = function (L, C, h) {
    return '#' + FG.rgb(L, C, h).map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  /* a pigment is {L, C, h}; these helpers derive related pigments */
  FG.shade = (p, dL, dC) => ({
    ...p,
    L: Math.min(0.98, Math.max(0.14, p.L + dL)),
    C: Math.max(0, p.C + (dC || 0)),
  });
  FG.css = (p) => FG.hex(p.L, p.C, p.h);
  FG.contrast = (a, b) => {
    const ar = (a.h * Math.PI) / 180, br = (b.h * Math.PI) / 180;
    const da = a.C * Math.cos(ar) - b.C * Math.cos(br);
    const db = a.C * Math.sin(ar) - b.C * Math.sin(br);
    return Math.sqrt((a.L - b.L) ** 2 + da * da + db * db);
  };
})();
