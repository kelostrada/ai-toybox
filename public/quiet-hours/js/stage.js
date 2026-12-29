/* Quiet Hours: the stage.

   Holds the camera, the lamps, and the order things are put in.

   The house was photographed once in daylight, and once more for every lamp in
   it, with only that lamp on. The night is the first picture in blue plus all the
   others, each as bright as its lamp happens to be: so an amber window really does
   warm the snow on the sill next door. Everything that moves is lit by a coarser
   map of the same lamps. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, ceil, min, max, abs, exp, hypot, sqrt } = Math;
  const { OW, OH } = QH.dim;
  // what the ground looks like where nobody has painted it
  const SNOW = [0.672, 0.695, 0.746];

  /* ---------- the camera ---------- */

  class Cam {
    constructor(vw, vh) {
      this.vw = vw;
      this.vh = vh;
      this.x = 0;
      this.y = 0;
      this.z = 1;
    }
    sx(x) {
      return (x - this.x) * this.z + this.vw / 2;
    }
    sy(y) {
      return (y - this.y) * this.z + this.vh / 2;
    }
    wx(s) {
      return (s - this.vw / 2) / this.z + this.x;
    }
    wy(s) {
      return (s - this.vh / 2) / this.z + this.y;
    }
    set(o) {
      this.x = o.x;
      this.y = o.y;
      this.z = o.z;
      return this;
    }
  }

  /* ---------- the light ---------- */

  // Linear light at a few moments between the longest night and the morning after.
  const track = (...s) => (d) => {
    for (let i = 1; i < s.length; i++)
      if (d <= s[i][0]) {
        const k = clamp((d - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1);
        return s[i - 1][1].map((v, j) => lerp(v, s[i][1][j], k));
      }
    return s[s.length - 1][1];
  };
  QH.track = track;
  const AMB = track([0, [0.082, 0.122, 0.3]], [0.25, [0.15, 0.125, 0.27]], [0.55, [0.47, 0.33, 0.39]], [1, [0.74, 0.76, 0.8]]);
  const SUN = [0.62, 0.27, 0.075];
  const CELL = 16;

  class Light {
    constructor(L, x0, y0, x1, y1) {
      this.L = L;
      this.cell = CELL;
      this.x0 = floor(x0 / CELL) * CELL;
      this.y0 = floor(y0 / CELL) * CELL;
      this.w = ceil((x1 - this.x0) / CELL) + 1;
      this.h = ceil((y1 - this.y0) / CELL) + 1;
      this.all = new Float32Array(this.w * this.h * 4).fill(1);
      this.sky = new Float32Array(this.w * this.h * 4).fill(1);
      this.src = [];
    }
    // A lamp: a colour, and how much of it arrives at each place it reaches.
    source(name, rgb, box, fn) {
      const i0 = max(0, floor((box[0] - this.x0) / CELL)),
        i1 = min(this.w - 1, ceil((box[2] - this.x0) / CELL)),
        j0 = max(0, floor((box[1] - this.y0) / CELL)),
        j1 = min(this.h - 1, ceil((box[3] - this.y0) / CELL)),
        at = [],
        amt = [];
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const a = fn(this.x0 + i * CELL, this.y0 + j * CELL);
          if (a > 0.003) {
            at.push((j * this.w + i) * 4);
            amt.push(a);
          }
        }
      const q = { name, rgb, at: Uint32Array.from(at), amt: Float32Array.from(amt), level: 0 };
      this.src.push(q);
      return q;
    }
    // The light on people and snow stays the same while only the people move.
    // Remember the previous frame's values, including the last flash fading out.
    update(dawn, wash, spots) {
      let dirty = this.dawn !== dawn || this.hadSpots || spots.length ||
        this.red !== wash[0] || this.green !== wash[1] || this.blue !== wash[2];
      this.dawn = dawn;
      this.hadSpots = spots.length > 0;
      [this.red, this.green, this.blue] = wash;
      for (const q of this.src) {
        const level = q.out === undefined ? q.level : q.out;
        if (q.prev !== level || q.colour !== q.rgb) dirty = true;
        q.prev = level;
        q.colour = q.rgb;
      }
      if (!dirty) return false;
      this.compose(dawn, wash, spots);
      return true;
    }
    // `wash` is added everywhere (northern lights, fireworks), `spots` are sudden little lights.
    compose(dawn, wash, spots) {
      const { all, sky, w, h: hh, L } = this,
        a = AMB(dawn),
        sun = clamp((dawn - 0.18) / 0.5, 0, 1) * clamp(1.2 - dawn * 0.8, 0, 1),
        night = clamp(1 - dawn * 2, 0, 1),
        lamps = clamp(1 - dawn * 0.8, 0, 1);
      for (let j = 0, k = 0; j < hh; j++) {
        const y = this.y0 + j * CELL,
          up = clamp(y / L.GY, 0, 1),
          // sunrise starts at the chimneys and walks down
          s = sun * ease((dawn * 2.3 - 0.35 - up) / 0.5),
          high = 1 - 0.7 * up;
        for (let i = 0; i < w; i++, k += 4) {
          const x = (this.x0 + i * CELL) / L.W,
            moon = 1 + night * (0.2 - 0.24 * x + 0.16 * (1 - up) - 0.12 * up),
            m = s * (0.7 + 0.3 * x),
            r = a[0] * moon + SUN[0] * m + wash[0] * high,
            g = a[1] * moon + SUN[1] * m + wash[1] * high,
            b = a[2] * moon + SUN[2] * m + wash[2] * high,
            q = 1 + 0.42 * night;
          sky[k] = r;
          sky[k + 1] = g;
          sky[k + 2] = b;
          all[k] = r * q;
          all[k + 1] = g * q;
          all[k + 2] = b * q;
        }
      }
      for (const q of this.src) {
        const f = (q.out === undefined ? q.level : q.out) * lamps;
        if (f < 0.004) continue;
        const [r, g, b] = q.rgb,
          { at, amt } = q;
        for (let i = 0; i < at.length; i++) {
          const k = at[i],
            m = amt[i] * f;
          all[k] += r * m;
          all[k + 1] += g * m;
          all[k + 2] += b * m;
        }
      }
      for (const q of spots) {
        const R = q.r * 2.4,
          i0 = max(0, floor((q.x - R - this.x0) / CELL)),
          i1 = min(w - 1, ceil((q.x + R - this.x0) / CELL)),
          j0 = max(0, floor((q.y - R - this.y0) / CELL)),
          j1 = min(hh - 1, ceil((q.y + R - this.y0) / CELL));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const dx = (this.x0 + i * CELL - q.x) / q.r,
              dy = (this.y0 + j * CELL - q.y) / q.r,
              m = q.v * exp(-(dx * dx + dy * dy)),
              k = (j * w + i) * 4;
            if (m < 0.002) continue;
            for (let n = 0; n < 3; n++) {
              all[k + n] += q.c[n] * m;
              sky[k + n] += q.c[n] * m;
            }
          }
      }
    }
    at(x, y, only) {
      const i = clamp(floor((x - this.x0) / CELL + 0.5), 0, this.w - 1),
        j = clamp(floor((y - this.y0) / CELL + 0.5), 0, this.h - 1),
        k = (j * this.w + i) * 4,
        v = only ? this.sky : this.all;
      return [v[k], v[k + 1], v[k + 2]];
    }
  }

  /* ---------- the sign on the roof ---------- */

  // Bent glass, one letter at a time: strokes in a box one unit high.
  const arc = (x, y, rx, ry, a, b, n) => {
    const p = [];
    for (let i = 0; i <= (n || 14); i++) {
      const q = a + ((b - a) * i) / (n || 14);
      p.push(x + cos(q) * rx, y + sin(q) * ry);
    }
    return p;
  };
  const GLASS = {
    Q: [0.72, [arc(0.36, 0.5, 0.36, 0.5, -PI / 2, PI * 1.5, 26), [0.42, 0.72, 0.76, 1.06]]],
    U: [0.6, [[0, 0, 0, 0.66, ...arc(0.3, 0.68, 0.3, 0.32, PI, 0, 10), 0.6, 0]]],
    I: [0.04, [[0.02, 0, 0.02, 1]]],
    E: [
      0.46,
      [
        [0.46, 0, 0, 0, 0, 1, 0.46, 1],
        [0, 0.48, 0.38, 0.48]
      ]
    ],
    T: [
      0.56,
      [
        [0, 0, 0.56, 0],
        [0.28, 0, 0.28, 1]
      ]
    ],
    H: [
      0.56,
      [
        [0, 0, 0, 1],
        [0.56, 0, 0.56, 1],
        [0, 0.48, 0.56, 0.48]
      ]
    ],
    O: [0.72, [arc(0.36, 0.5, 0.36, 0.5, -PI / 2, PI * 1.5, 26)]],
    R: [
      0.54,
      [
        [0, 1, 0, 0, 0.26, 0, ...arc(0.27, 0.26, 0.25, 0.26, -PI / 2, PI / 2, 10), 0, 0.52],
        [0.24, 0.52, 0.54, 1]
      ]
    ],
    S: [
      0.52,
      [
        [
          ...arc(0.26, 0.255, 0.25, 0.255, -0.35, -PI, 10),
          ...arc(0.26, 0.255, 0.25, 0.255, PI, PI * 0.5, 5),
          ...arc(0.26, 0.755, 0.26, 0.245, -PI / 2, PI * 0.88, 14)
        ]
      ]
    ],
    C: [0.6, [arc(0.36, 0.5, 0.36, 0.5, -0.86, -PI * 2 + 0.86, 24)]],
    Z: [0.52, [[0, 0, 0.52, 0, 0, 1, 0.52, 1]]],
    A: [
      0.64,
      [
        [0, 1, 0.32, 0, 0.64, 1],
        [0.13, 0.62, 0.51, 0.62]
      ]
    ],
    N: [0.58, [[0, 1, 0, 0, 0.58, 1, 0.58, 0]]]
  };
  // How many people have to be up for each letter. Ten letters in either language.
  QH.SIGN_AT = Array.from({ length: 10 }, (_, i) => Math.round(1 + (i * 23) / 9));
  const NEON = [1, 0.1, 0.06],
    TUBE = [0.42, 0.36, 0.36],
    IRON = [0.09, 0.08, 0.1];

  // A bent tube all in one piece: every bit of it ends exactly where the next one begins.
  // Returns those pieces (points with their normals), its ends and corners, and points all along it.
  function bend(p) {
    const n = p.length / 2,
      at = (i) => [p[2 * i], p[2 * i + 1]],
      way = (i) => {
        const [a, b] = at(i),
          [c, d] = at(i + 1),
          l = hypot(c - a, d - b) || 1;
        return [(c - a) / l, (d - b) / l, l];
      },
      round = hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 0.01,
      pieces = [],
      ends = [],
      dots = [];
    let q = [],
      left = 0;
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i),
        a = i ? way(i - 1) : round ? way(n - 2) : null,
        b = i < n - 1 ? way(i) : round ? way(0) : null,
        A = a || b,
        B = b || a,
        c = A[0] * B[0] + A[1] * B[1];
      if (c < 0.6 && a && b) {
        // round a corner
        if (i) q.push([x, y, -A[1], A[0]]), pieces.push(q);
        q = [[x, y, -B[1], B[0]]];
        ends.push([x, y]);
      } else {
        const l = 1 + c;
        q.push([x, y, -(A[1] + B[1]) / l, (A[0] + B[0]) / l]);
        if (!a || !b) ends.push([x, y]);
      }
      if (i < n - 1) for (; left < b[2]; left += 5) dots.push([x + b[0] * left, y + b[1] * left]);
      if (i < n - 1) left -= b[2];
    }
    pieces.push(q);
    return { pieces: pieces.filter((k) => k.length > 1), ends, dots };
  }

  class Sign {
    constructor(L, words) {
      this.L = L;
      this.on = new Float32Array(10);
      this.since = new Float64Array(10).fill(-99);
      this.poked = new Float64Array(10).fill(-99);
      this.write(words);
    }
    write(words) {
      this.cache = null;
      const { x, y, h: hh } = this.L.sign,
        gap = 0.25;
      let at = 0;
      this.words = words;
      this.glyphs = [];
      for (const ch of words) {
        if (ch === ' ') {
          at += 0.34;
          continue;
        }
        this.glyphs.push([ch, at]);
        at += GLASS[ch][0] + gap;
      }
      const w = (at - gap) * hh;
      this.x0 = x - w / 2;
      this.w = w;
      this.y0 = y - hh;
      this.h = hh;
      this.strokes = this.glyphs.map(([ch, u]) => GLASS[ch][1].map((p) => bend(p.map((v, i) => (i % 2 ? this.y0 + v * hh : this.x0 + (u + v) * hh)))));
      this.boxes = this.glyphs.map(([ch, u]) => [this.x0 + u * hh, GLASS[ch][0] * hh]);
    }
    // Which letter is at (x, y)?
    over(x, y) {
      if (y < this.y0 - 10 || y > this.y0 + this.h + 8) return -1;
      return this.boxes.findIndex(([a, w]) => x > a - 7 && x < a + w + 7);
    }
    step(n, t, dt, off) {
      let s = 0;
      for (let i = 0; i < 10; i++) {
        const want = !off && n >= QH.SIGN_AT[i] ? 1 : 0;
        if (want && this.on[i] === 0 && this.since[i] < 0) this.since[i] = t;
        if (!want) this.since[i] = -99;
        const a = t - this.since[i];
        this.on[i] = want ? (a < 0.6 ? (h(floor(a * 24), i, 2) < 0.45 ? 0.15 : 0.9) : 1) : max(0, this.on[i] - dt * 5);
        s += this.on[i];
      }
      return s / 10;
    }
    level(i, t) {
      const a = t - this.poked[i],
        on = this.on[i] * (this.fuse === undefined ? 1 : this.fuse);
      return a >= 0 && a < 1.6 ? max(on, exp(-a * 1.6)) + 0.9 * exp(-a * 5) : on;
    }
    draw(g, t, dawn) {
      // Hundreds of bent pieces, normally identical from one frame to the
      // next. Keep the tubes sharp at any zoom. Flicker and taps stay live.
      if (this.fuse !== 1 || (dawn > 0 && dawn < 1)) return this.tubes(g, t, dawn);
      let key = dawn;
      for (let i = 0; i < this.on.length; i++) {
        if (t - this.poked[i] < 1.6 || (this.on[i] !== 0 && this.on[i] !== 1)) return this.tubes(g, t, dawn);
        key = key * 2 + this.on[i];
      }
      if (this.cache && this.key === key && this.cache.white === g.white) return g.replay(this.cache);
      this.cache = g.record(() => this.tubes(g, t, dawn));
      this.key = key;
    }
    tubes(g, t, dawn) {
      const { x0, w, y0, h: hh, L } = this,
        foot = L.sign.y + 12,
        k = 1 - 0.45 * dawn;
      for (const y of [y0 + hh * 0.2, y0 + hh * 0.8]) g.rect(x0 - 12, y - 0.9, w + 24, 1.8, IRON, 1, 1);
      for (let i = 0; i <= 7; i++) {
        const x = x0 + (w * i) / 7;
        g.rect(x - 0.9, y0 + hh * 0.12, 1.8, foot - y0 - hh * 0.12, IRON, 1, 1);
      }
      this.strokes.forEach((s, i) => {
        const v = this.level(i, t),
          hop = t - this.poked[i] < 0.5 ? -7 * sin(((t - this.poked[i]) / 0.5) * PI) * exp(-(t - this.poked[i]) * 2) : 0,
          each = (r, c, a, cap) => {
            const w = r / 2,
              T = g.now || g.white.t;
            for (const { pieces, ends } of s) {
              for (const q of pieces)
                for (let j = 1; j < q.length; j++) {
                  const [x, y, u, m] = q[j - 1],
                    [X, Y, U, M] = q[j];
                  g.face(T, x + u * w, y + hop + m * w, 0, 0, X + U * w, Y + hop + M * w, 1, 0, X - U * w, Y + hop - M * w, 1, 1, x - u * w, y + hop - m * w, 0, 1, c[0], c[1], c[2], a, 5, 0);
                }
              for (const [x, y] of ends) QH.bits.draw(g, 'disc', x, y + hop, r * cap, r * cap, c, a, { rot: 0 });
            }
          };
        each(8.6, [0.018, 0.015, 0.024], 1, 0.68);
        each(4.2, TUBE.map((c) => c * (0.35 + 0.4 * dawn) + 0.012), 1, 0.94);
        if (v < 0.02) return;
        const q = v * k;
        for (const { dots } of s) for (const [x, y] of dots) QH.bits.draw(g, 'dent', x, y + hop, 38, 38, NEON, 0.05 * q, { add: 1, rot: 0 });
        each(5.2, [1.5, 0.2, 0.12], min(1, q), 0.94);
        each(2.4, [2.6, 1.5, 1.2], min(1, q), 0.94);
      });
    }
  }

  /* ---------- everything together ---------- */

  const LAYERS = ['sky', 'behind', 'inside', 'wall', 'trim', 'street', 'front', 'top'];

  class Stage {
    constructor(canvas, base, tag) {
      this.canvas = canvas;
      this.g = new QH.Gl(canvas);
      this.art = new QH.Art(this.g, base, tag);
      QH.bits = new QH.Bits(this.g);
      this.sky = new QH.Sky(this);
      this.snow = new QH.Snow(260);
      this.dawn = 0;
      this.windows = {};
      this.order = [];
      this.hover = null;
      this.focus = null;
      this.still = 0;
      this.frame = 0;
      this.snowing = 1;
      this.pace = 16;
      this.quality = 1;
      this.slow = 0;
      this.fast = 0;
      this.wash = [0, 0, 0];
      this.fuse = 1; // 0 while a fuse has blown
      this.spots = [];
      this.words = 'QUIET HOURS';
      this.veil = 1;
      this.hooks = Object.fromEntries(LAYERS.map((k) => [k, []]));
      this.lamp = {};
    }
    on(layer, fn) {
      this.hooks[layer].push(fn);
    }
    run(layer, t, dt) {
      for (const f of this.hooks[layer]) QH.safe(() => f(this.g, this.art, t, dt));
      this.g.dye();
    }
    // A light that is gone in a moment.
    spot(x, y, r, c, v) {
      this.spots.push({ x, y, r, c, v });
    }
    resize(vw, vh, dpr) {
      this.vw = vw;
      this.vh = vh;
      this.asked = dpr;
      const cap = QH.tv ? 1920 * 1080 : 2.5e6;
      this.maxDpr = min(dpr, 2, sqrt(cap / (vw * vh)));
      this.setQuality(this.quality);
      // The words need the same room whatever size the house is. `head` is for the sign, `foot` for whoever is in the street.
      const wide = vw > vh,
        words = wide ? clamp(vh * 0.088, 42, 78) : 128,
        head = 130,
        foot = 98;
      // Whichever way of stacking twenty-four flats makes the bigger windows.
      const size = (kind) => {
        const L = QH.plan(kind);
        return min(vw / (L.W + (kind === 'wide' ? 60 : 24)), (vh - words) / (L.GY + head + foot));
      };
      const kind = size('wide') >= size('tall') ? 'wide' : 'tall',
        L = QH.plan(kind),
        fresh = !this.L || this.L.kind !== kind,
        near = !fresh && this.close ? { x: this.goal.x, y: this.goal.y, level: max(1, this.level) } : null;
      this.L = L;
      const rest = new Cam(vw, vh);
      rest.z = size(kind);
      // On a small screen whoever is in the street stands a little closer.
      this.big = clamp(1.06 * Math.pow(0.92 / rest.z, 0.55), 1.1, 1.42);
      rest.x = L.W / 2;
      const spare = vh - words - (L.GY + head + foot) * rest.z;
      rest.y = L.GY + foot + (words + spare * (wide ? 0.35 : 0.4) - vh / 2) / rest.z;
      this.rest = rest;
      // Three ways of looking: the whole house, a few windows, and one of them with a good bit of
      // wall around it, so that next door can still be seen, and reached.
      const close = max(rest.z * 1.5, min((0.86 * vw) / (OW + 36), (0.5 * vh) / OH));
      this.steps = [rest.z, sqrt(rest.z * close), close];
      this.level = 0;
      this.cam = new Cam(vw, vh).set(rest);
      this.goal = { x: rest.x, y: rest.y, z: rest.z };
      this.box = { x0: rest.wx(0), y0: rest.wy(0), x1: rest.wx(vw), y1: rest.wy(vh) };
      this.sky.resize();
      this.light = new Light(L, min(this.box.x0, -40), max(min(this.box.y0, -140), -420), max(this.box.x1, L.W + 40), max(this.box.y1, L.GY + 120));
      if (fresh) {
        this.sign = new Sign(L, this.words);
        const old = this.windows;
        this.windows = {};
        this.order = L.order.map((id) => {
          const w = new QH.Window(L.cells[id]),
            o = old[id];
          if (o) for (const k of ['awake', 'away', 'lamp', 'sash', 'cur', 'hit', 'off', 'day']) w[k] = o[k];
          return (this.windows[id] = w);
        });
        for (const n of this.walls(kind)) this.art.want(n, 0);
        this.art.want('ground-' + kind, 0);
        this.art.want('spill-' + kind, 1);
        this.art.want('light-' + kind, 1);
      }
      this.lamps();
      if (near) {
        this.level = near.level;
        this.look(near.x, near.y, this.steps[near.level]);
        this.cam.set(this.goal);
      }
      if (this.onresize) this.onresize(L, fresh);
    }
    // Everything that shines, and where it reaches.
    lamps() {
      const { L, light } = this,
        GY = L.GY,
        was = this.lamp;
      light.src.length = 0;
      for (const w of this.order) {
        const q = w.q,
          x1 = q.x,
          y1 = q.y,
          x2 = q.x + OW,
          y2 = q.y + OH,
          mid = q.x + OW / 2,
          high = (GY - y2) / 160,
          pool = [0.62, 0.3, 0.16, 0.1, 0.07, 0.05][min(5, floor(high))] || 0.05;
        w.src = light.source(w.id, w.glow, [x1 - 160, y1 - 110, x2 + 160, GY + 150], (x, y) => {
          const dx = max(x1 - x, 0, x - x2),
            dy = max(y1 - y, 0, y - y2),
            d = hypot(dx, dy * (y > y2 ? 0.62 : 1.1)),
            wall = y < GY + 4 ? 0.62 * exp(-d / 24) : 0,
            ex = (x - mid) / (116 + high * 34),
            ey = (y - GY - 26 - high * 5) / 40;
          return wall + (y > GY - 90 ? pool * exp(-(ex * ex) * 1.4 - ey * ey) : 0);
        });
      }
      const S = {};
      const fixed = (name, rgb, box, fn, pic, gain) => {
        const s = light.source(name, rgb, box, fn);
        s.pic = pic;
        s.gain = gain;
        s.level = was[name] ? was[name].level : 0;
        s.want = was[name] ? was[name].want : 0;
        s.tau = 0.12;
        S[name] = s;
      };
      const lx = L.lamp,
        ly = GY + 22 - 121;
      fixed('post', [1, 0.62, 0.26], [lx - 300, ly - 150, lx + 300, GY + 180], (x, y) => 1.5 * exp(-hypot(x - lx, (y - ly) * 0.8) / 44) + (y > GY - 90 ? 0.6 * exp(-Math.pow((x - lx) / 135, 2) - Math.pow((y - GY - 20) / 78, 2)) : 0), 'lamp', 0.36);
      const s = L.sign;
      fixed('neon', NEON, [s.x - 330, s.y - 140, s.x + 330, s.y + 170], (x, y) => 0.8 * exp(-max(0, abs(x - s.x) - 215) / 44) * exp(-abs(y - s.y + 10) / 46), 'sign', 0.8);
      const d = L.door;
      fixed(
        'hall',
        [1, 0.68, 0.3],
        [d.x - 170, d.y - 60, d.x + d.w + 170, GY + 170],
        (x, y) => 1.1 * exp(-hypot(max(d.x - x, 0, x - d.x - d.w), max(d.y - y, 0, y - GY - 20)) / 40) + (y > GY - 60 ? 0.9 * exp(-Math.pow((x - d.x - d.w / 2) / (60 + max(0, y - GY) * 0.6), 2) - Math.pow((y - GY - 10) / 80, 2)) : 0),
        'door',
        0.55
      );
      const b = L.shop;
      fixed(
        'bake',
        [1, 0.64, 0.24],
        [b.x - 130, b.y - 40, b.x + b.w + 130, GY + 170],
        (x, y) => 0.9 * exp(-Math.pow(max(0, abs(x - b.x - b.w * 0.42) - b.w * 0.36) / 60, 2) - Math.pow((y - GY) / 90, 2)),
        'shop',
        0.6
      );
      const m = L.home;
      fixed('mine', [1, 0.7, 0.34], [m.x - 130, m.y - 70, m.x + m.w + 130, GY + 150], (x, y) => 0.8 * exp(-hypot(max(m.x - x, 0, x - m.x - m.w), max(m.y - y, 0, y - GY - 26)) / 40), 'home', 0.7);
      const tr = L.at.tree;
      fixed('tree', [1, 0.66, 0.32], [tr.x - 200, tr.y - 260, tr.x + 200, GY + 170], (x, y) => 0.75 * exp(-hypot(x - tr.x, (y - tr.y + 66) * 0.7) / 62), 'tree', 0.32);
      this.lamp = S;
      // where the light passes are added up
      const x0 = -170,
        y0 = -110,
        x1 = L.W + 170,
        y1 = GY + 196,
        k = min(QH.tv ? 0.42 : 0.65, this.g.maxTex / (x1 - x0));
      if (!this.map || this.map.kind !== L.kind) {
        this.g.forget(this.map && this.map.to);
        this.map = { kind: L.kind, x0, y0, k, w: x1 - x0, h: y1 - y0, to: this.g.target(ceil((x1 - x0) * k), ceil((y1 - y0) * k)), sum: -1 };
      }
      this.map.sum = -1;
      this.dirty = true;
    }

    /* ---------- looking closer ---------- */

    // Any place at all, as long as there is something to be seen there.
    look(x, y, z) {
      const { rest } = this;
      z = clamp(z, rest.z, this.zmax());
      const hw = this.vw / (2 * z),
        hh = this.vh / (2 * z),
        { x0, x1, y0, y1 } = this.box;
      this.goal = { x: clamp(x, x0 + hw, max(x0 + hw, x1 - hw)), y: clamp(y, y0 + hh, max(y0 + hh, y1 - hh)), z };
    }
    zmax() {
      return this.steps[2];
    }
    // One of the three. What is at (sx, sy) on the screen stays there.
    zoom(level, sx, sy) {
      level = clamp(level, 0, 2);
      if (!level) return this.back();
      const g = this.goal,
        z = this.steps[level],
        dx = (sx === undefined ? this.vw / 2 : sx) - this.vw / 2,
        dy = (sy === undefined ? this.vh / 2 : sy) - this.vh / 2;
      this.level = level;
      this.look(g.x + dx / g.z - dx / z, g.y + dy / g.z - dy / z, z);
    }
    // The same, with (x, y) in the middle of what the words leave free.
    centre(level, x, y) {
      level = clamp(level, 0, 2);
      if (!level) return this.back();
      this.level = level;
      const z = this.steps[level];
      this.look(x, y + (this.vh * (this.vw > this.vh ? 0.035 : 0.055)) / z, z);
    }
    leanIn(id, level) {
      const q = this.L.cells[id];
      this.centre(level || this.level || 2, q.x + OW / 2, q.y + OH / 2);
    }
    // No further than one has to go to see all of (x0, y0, x1, y1).
    reveal(x0, y0, x1, y1) {
      const g = this.goal,
        hw = this.vw / (2 * g.z),
        hh = this.vh / (2 * g.z),
        m = 14 / g.z,
        foot = (this.vw > this.vh ? this.vh * 0.12 : 150) / g.z,
        fit = (c, a, b, lo, hi) => (b - a > hi - lo ? (a + b) / 2 - (lo + hi) / 2 : a < c + lo ? a - lo : b > c + hi ? b - hi : c);
      this.look(fit(g.x, x0, x1, m - hw, hw - m), fit(g.y, y0, y1, m - hh, hh - m - foot), g.z);
    }
    back() {
      this.level = 0;
      this.goal = { x: this.rest.x, y: this.rest.y, z: this.rest.z };
    }
    get close() {
      return this.goal.z > this.rest.z * 1.02;
    }
    follow(dt, now) {
      const { cam, goal } = this,
        k = now ? 1 : 1 - exp(-dt / 0.13);
      cam.z = Math.exp(Math.log(cam.z) + (Math.log(goal.z) - Math.log(cam.z)) * k);
      cam.x += (goal.x - cam.x) * k;
      cam.y += (goal.y - cam.y) * k;
      const off = abs(cam.z / goal.z - 1) + (abs(cam.x - goal.x) + abs(cam.y - goal.y)) * cam.z * 0.002;
      if (off < 0.0015) {
        cam.set(goal);
        this.still += dt;
      } else this.still = 0;
    }
    visible(q) {
      const { cam } = this;
      return cam.sx(q.x + OW + 10) > 0 && cam.sx(q.x - 10) < this.vw && cam.sy(q.y + OH + 10) > 0 && cam.sy(q.y - 10) < this.vh;
    }
    // How much of a window is on the screen: 1 is all of it.
    share(q) {
      const { cam } = this,
        w = min(this.vw, cam.sx(q.x + OW)) - max(0, cam.sx(q.x)),
        h = min(this.vh, cam.sy(q.y + OH)) - max(0, cam.sy(q.y));
      return (max(0, w) * max(0, h)) / (OW * OH * cam.z * cam.z);
    }
    // Set the view to the house's own units, or to the pixels of the page.
    world() {
      const { cam, dpr } = this,
        z = cam.z * dpr;
      this.g.view(z, z, dpr * (this.vw / 2 - cam.x * cam.z), dpr * (this.vh / 2 - cam.y * cam.z));
    }
    page() {
      this.g.view(this.dpr, this.dpr, 0, 0);
    }

    // What has to be there before anybody may look. (The wide house comes in two halves.)
    walls(kind) {
      return [`house-${kind}-0`, `house-${kind}-1`, `ground-${kind}`].filter((n) => this.art.at[n]);
    }

    /* ---------- a frame ---------- */

    // Add up the light passes, but only when some lamp has changed.
    expose(dawn) {
      const { g, art, L, map } = this,
        S = [];
      let sum = 0;
      for (const w of this.order) if (w.level > 0.004) S.push([`spill-${L.kind}-${w.id}`, w.glow, w.level * 1.0]);
      for (const k in this.lamp) {
        const s = this.lamp[k];
        if (s.out > 0.004) S.push([`light-${L.kind}-${s.pic}`, s.rgb, s.out * s.gain]);
      }
      const ready = S.filter((q) => art.has(q[0], 1));
      for (const q of ready) sum = sum * 1.013 + q[2] * (1 + q[0].length * 0.01 + q[0].charCodeAt(q[0].length - 2) * 0.007);
      sum += ready.length * 100;
      if (abs(sum - map.sum) < 0.003) return;
      map.sum = sum;
      g.begin(map.to, map.k, map.k, -map.x0 * map.k, -map.y0 * map.k, [0, 0, 0]);
      for (const [name, c, v] of ready) art.draw(name, 0, 0, { lit: 0, add: 1, tint: [c[0] * v, c[1] * v, c[2] * v] });
      g.flush();
      void dawn;
    }

    // `reader(id)` hands over the Reader for a flat, already moved to now.
    draw(t, dt, reader) {
      this.frame++;
      this.watchPace(dt);
      const { g, art, cam, L, light, dpr, dawn, map } = this;
      g.draws = g.quads = 0;
      art.step(t, this.frame < 3);
      const px = cam.z * dpr;
      let live = 0, priority = 0, overlay = null, darkPriority = 0, darkOverlay = null;
      for (const w of this.order) {
        if (w.step(t, dt)) live++;
        w.seen = this.visible(w.q);
        if (w.seen) {
          w.share = px > 3 || this.level ? this.share(w.q) : 1;
          // Share one canvas upload per tick among visible effects. A lone
          // musician can get 30 updates/sec even in the whole-house view.
          // Window.draw paints the initial texture independently of this.
          if (QH.tv && !w.day) {
            const age = t - w.when, score = age * w.share;
            if (w.awake && w.R.air && w.shown === 1 && age >= 0.03 && score > priority) {
              overlay = w;
              priority = score;
            } else if (!w.awake && w.R.dark && w.shown === 2 && w.lamp < 0.2 && w.cur > 0.6 &&
                       dawn < 0.6 && age >= 0.6 && score > darkPriority) {
              darkOverlay = w;
              darkPriority = score;
            }
          }
        }
        if (this.fuse < 1) {
          w.lamp *= this.fuse;
          w.level *= this.fuse;
        }
        w.src.level = w.level;
      }
      if (darkOverlay && (!overlay || this.frame % 6 === 0)) overlay = darkOverlay;
      for (const k in this.lamp) {
        const s = this.lamp[k],
          to = s.want;
        if (to !== s.level) s.level = abs(to - s.level) < 0.004 ? to : s.level + (to - s.level) * (1 - exp(-dt / s.tau));
        s.out = s.level * this.fuse;
      }
      this.sign.fuse = this.fuse;
      // The room sprites follow the music every frame. The softer light
      // around them can follow at 12 Hz on the TV. Never miss a brief flash
      // or leave its light in the grid after the last spot disappears.
      const relight = !QH.tv || this.lastScene !== g.scene || this.frame % 5 === 2 || this.spots.length || light.hadSpots;
      const lighting = relight && light.update(dawn, this.wash, this.spots);
      if (lighting) g.light(light);
      // The room itself lights up immediately. Accumulate changes to the
      // much wider pool of light on the brickwork between TV updates.
      if (lighting || this.loaded !== art.done) this.spillPending = true;
      if (map.sum < 0 || (this.spillPending && (!QH.tv || this.frame % 4 === 2))) {
        this.expose(dawn);
        this.spillPending = false;
      }
      this.spots.length = 0;

      // Only from very close is it worth fetching the best pictures.
      const fine = (QH.tv ? this.level === 2 : px > 3.3) && cam.z > this.steps[1] * 1.25 && this.still > 0.12;
      const kind = L.kind,
        there = this.walls(kind).every((n) => art.has(n, 0));
      this.there = there;
      const moving = this.lastScene !== g.scene || this.cx !== cam.x || this.cy !== cam.y || this.cz !== cam.z;
      const fresh = moving || this.loaded !== art.done || this.detail !== fine || this.layout !== L;
      this.lastScene = g.scene;
      this.cx = cam.x;
      this.cy = cam.y;
      this.cz = cam.z;
      this.loaded = art.done;
      this.detail = fine;
      this.layout = L;

      // Stagger the distant scenery, the illuminated facade and the tiny
      // canvas effects. Immediately refresh when a player touches a prop.
      const stride = this.idle ? 4 : QH.tv ? 12 : 6;
      const phase = this.frame % stride;
      const activeSky = (this.sky.path.length && !this.sky.pathEnd) || t < this.skyUntil;
      const outside = !this.level || cam.sx(30) > 0 || cam.sx(L.W - 30) < this.vw || cam.sy(0) > 0 || cam.sy(L.GT - 7) < this.vh;
      const liveEdges = g.retained && cam.z === this.rest.z && cam.x === this.rest.x && cam.y === this.rest.y &&
        this.rest.sx(-50) > this.vh * 0.2;
      const skyDue = fresh || activeSky || (outside && phase === 0);
      // On the TV the moving ornaments have their own pass. Only the
      // masonry and its slow lighting need this occasional refresh.
      const refreshWall = QH.tv ? this.frame % 180 === 8 : phase === stride / 2;
      // Sunrise lasts many seconds. Compare with the last *painted* value,
      // so small changes accumulate and both endpoints are always exact.
      const sunlight = dawn !== this.wallDawn && (dawn === 0 || dawn === 1 || abs(dawn - this.wallDawn) >= 0.008);
      const fading = sunlight || t < this.wallUntil;
      const wallDue = fresh || map.sum !== this.lastSpill || refreshWall || (fading && (!QH.tv || this.frame % 3 === 1));
      if (!g.retained || skyDue) {
        this.sky.prepareLights(g, t, dawn);
        g.begin(g.scene, 1, 1, 0, 0, [0.01, 0.016, 0.045]);
        const elapsed = g.retained && this.lastSky ? min(0.25, t - this.lastSky) : dt;
        this.page();
        this.sky.draw(g, art, cam, dawn, t, liveEdges);
        this.world();
        this.run('sky', t, elapsed);
        this.run('behind', t, elapsed);
        // snow, as far as one can see
        const { x0, x1, y1 } = this.box;
        g.rect(x0 - 50, L.GY - 60, x1 - x0 + 100, y1 - L.GY + 400, SNOW, 1, 2);
        art.draw('ground-' + kind, 0, 0, { lit: 2 });
        // (the picture ends somewhere, the snow does not)
        const e = art.at['ground-' + kind],
          end = e ? e[6] + e[4] / e[7] : 0;
        if (e && end < y1) g.fade(x0 - 50, end - 60, x1 - x0 + 100, 60.5, SNOW, 0, SNOW, 1, 0, 2);
        if (g.retained) {
          this.run('inside', t, elapsed);
          g.flush();
          this.lastSky = t;
          this.skyPending = true;
        }
      }
      if (g.retained) {
        g.dirty = 0;
        g.cleanRooms = fresh;
        g.begin(g.rooms, 1, 1, 0, 0, fresh ? [0, 0, 0, 0] : null);
        this.world();
      }
      // Only the canvas overlays (steam, a night light) take turns. The
      // characters still move every frame. Keep canvases stable during zoom.
      const close = this.level === 2;
      g.effectScale = QH.tv ? (close ? 2 : this.level ? 1.25 : 1) : close ? 3.5 : this.level ? 2 : clamp(this.rest.z * dpr, 1, 1.6);
      const active = close ? 2 : max(2, ceil(live / (g.retained ? 2 : 4))),
        sleeping = close ? 5 : g.retained ? 24 : 10;
      this.order.forEach((w, i) => {
        if (!w.seen) return;
        const q = w.q,
          a = light.at(q.x + 84, q.y + 40, true);
        const turn = !w.day && (QH.tv
          ? w === overlay
          : (this.frame + i) % (w.live ? active : sleeping) === 0);
        // Idle daytime poses can take turns. A tap, thrown snowball, gesture
        // or moving shutter bypasses this interval in Window.draw.
        const interval = w.day ? (this.level ? 2 : 3) : (this.level ? 6 : 24);
        const refresh = fresh || (this.frame + i) % interval === 0;
        QH.safe(() => w.draw(g, art, reader(w.id), t, a, dawn, px, turn, fine && w.share > 0.5, refresh));
      });
      if (g.retained) g.flush();
      else this.run('inside', t, dt);
      if (!g.retained || wallDue) {
        if (g.retained) {
          g.begin(g.wall, 1, 1, 0, 0, [0, 0, 0, 0]);
          this.world();
        }
        art.draw(`house-${kind}-0`, 0, 0, { lit: 2 });
        art.draw(`house-${kind}-1`, 0, 0, { lit: 2 });
        // and the light of every lamp
        const m = 3.4 * clamp(1 - dawn * 0.8, 0.1, 1);
        if (there) g.quad(map.to.t, map.x0, map.y0, map.w, map.h, 0, 0, 1, 1, [m, m, m], 1, 6, 1);
        this.run('wall', t, g.retained && this.lastWall ? min(0.15, t - this.lastWall) : dt);
        if (g.retained) {
          g.flush();
          this.lastWall = t;
          this.lastSpill = map.sum;
          this.wallDawn = dawn;
        }
      }
      // the curtain goes up when there is something to see
      if (there && this.veil > 0) this.veil = max(0, this.veil - dt / 1.6);
      const lens = { t, bloomDue: fresh || refreshWall || (wallDue && phase === stride / 2), exposure: 1.06 * (1 - 0.94 * ease(this.veil)), bloom: lerp(0.9, 0.35, dawn), dark: lerp(0.34, 0.1, dawn), over: lerp(0.5, 0.9, dawn), colour: 1.08 };
      if (g.retained) {
        const repaint = wallDue || this.veil > 0;
        // Spread slow scenery and its lens pass over separate refreshes on
        // the TV. Direct interaction and camera moves never wait for a turn.
        if (repaint) this.skyPending = false;
        if (this.skyPending && (!QH.tv || activeSky || phase === 2)) {
          g.exterior(cam.sx(30) / this.vw, cam.sy(0) / this.vh, cam.sx(L.W - 30) / this.vw, cam.sy(L.GT - 7) / this.vh);
          this.skyPending = false;
        }
        g.backdrop(lens, repaint);
        if (liveEdges) this.sky.drawEdges(g, art, t, dt, dawn);
        else this.world();
      }
      if (QH.tv) this.run('trim', t, dt);
      this.run('street', t, dt);
      this.run('front', t, dt);
      // from close by one would rather see the room than the snow
      if (this.snowing > 0.01) this.snow.draw(g, this, cam, t, this.snowing * lerp(1, 0.42, clamp((cam.z / this.rest.z - 1) / 2, 0, 1)), dt);
      if (this.hover && this.level < 2) this.ring(this.hover);
      if (this.focus && this.focus !== this.hover) this.ring(this.focus);
      // for somebody who has not found out yet
      if (this.hint) this.ring(this.hint, 0.5 - 0.5 * cos(t * 3.4));
      this.run('top', t, dt);
      if (g.retained) g.flush();
      else g.finish(lens);
    }
    // Resize just the scene. The camera, pointer coordinates, lights, frame
    // counter and HTML controls are independent of the number of GPU pixels.
    setQuality(scale) {
      this.quality = scale;
      this.dpr = this.maxDpr * scale;
      this.g.resize(Math.round(this.vw * this.dpr), Math.round(this.vh * this.dpr));
    }
    watchPace(dt) {
      // Skipping a refresh on purpose doesn't mean we're falling behind.
      const interval = dt * 1000 - (this.idle ? 1000 / 60 : 0);
      this.pace += (clamp(interval, 0, 80) - this.pace) * 0.04;
      if (!this.there || this.veil || document.hidden || (QH.tv && (this.art.loading || !this.still))) {
        this.slow = this.fast = 0;
        if (QH.tv) this.pace = 1000 / 60;
        return;
      }
      // Count even very slow frames. Wait for sustained headroom on the way back.
      this.slow = this.pace > (QH.tv ? 19 : 29) ? this.slow + dt : max(0, this.slow - dt);
      this.fast = !this.idle && this.pace < (QH.tv ? 17.4 : 20) ? this.fast + dt : 0;
      // On a 1080-line TV use 1080, 990 and 900. Don't shrink the house
      // in response to a transient cost like decoding art or zooming.
      const steps = QH.tv ? 12 : 10;
      const step = this.slow > 1.8 && this.quality > (steps - 2) / steps ? -1 : this.fast > 8 && this.quality < 1 ? 1 : 0;
      if (!step) return;
      this.slow = this.fast = 0;
      this.setQuality((Math.round(this.quality * steps) + step) / steps);
    }
    ring(id, v) {
      const q = this.L.cells[id];
      if (!q) return;
      const { g } = this,
        m = 13,
        c = this.dawn > 0.5 ? [0.05, 0.12, 0.5] : [1.25, 1.05, 0.7],
        w = 5 / sqrt(this.cam.z),
        p = [q.x - m, q.y + OH + m];
      if (q.arch)
        for (let i = 0; i <= 12; i++) {
          const k = i / 12,
            a = 13 - m * 0.4,
            b = -13 - m * 1.6;
          p.push(q.x - m + (OW + 2 * m) * k, q.y + a * (1 - k) * (1 - k) + 2 * b * k * (1 - k) + a * k * k);
        }
      else p.push(q.x - m, q.y - m, q.x + OW + m, q.y - m);
      p.push(q.x + OW + m, q.y + OH + m, q.x - m, q.y + OH + m);
      for (let i = 2; i < p.length; i += 2) g.line(p[i - 2], p[i - 1], p[i], p[i + 1], w, c, 0.85 * (v === undefined ? 1 : v), 0);
    }
    // What part of the house is at this place? (in the house's own units)
    pick(x, y) {
      const L = this.L,
        inside = (b, m) => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m;
      for (const id of L.order) {
        const q = L.cells[id];
        if (x > q.x - 14 && x < q.x + OW + 14 && y > q.y - 12 && y < q.y + OH + 14) return { kind: 'window', id, x: x - q.x, y: y - q.y };
      }
      if (inside(L.panel, 7)) return { kind: 'bells' };
      if (inside(L.door, 8)) return { kind: 'door' };
      if (inside(L.home, 8)) return { kind: 'home' };
      if (inside(L.shop, 2)) return { kind: 'bakery' };
      return { kind: 'air' };
    }
    // The graphics card lost everything: start again with empty hands.
    revive() {
      const g = this.g;
      g.grid = null;
      g.build();
      this.art.lost();
      QH.bits = new QH.Bits(g);
      this.map = null;
      for (const w of this.order) w.forget();
      this.sky.forget();
      this.resize(this.vw, this.vh, this.asked);
      for (const n of [...this.walls(this.L.kind), `spill-${this.L.kind}`, `light-${this.L.kind}`]) this.art.want(n, 0);
    }
  }
  QH.Stage = Stage;
})(typeof window !== 'undefined' ? window : globalThis);
