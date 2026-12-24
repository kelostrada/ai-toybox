/* Quiet Hours: the stage.

   Holds the camera, the light, and the order things are painted in.

   The house is painted once, in daylight. Every lamp in it adds to a coarse
   grid of light, and that grid is multiplied over the paint, so an amber
   window really does warm the snow on the sill next door. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, ceil, min, max, abs, exp, hypot } = Math;
  const { OW, OH } = QH.dim,
    { track } = QH.tone;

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

  const AMB = track([0, '#3e5795'], [0.25, '#5f558a'], [0.55, '#c39aa4'], [1, '#fdf8f0']);
  const SUN = [0.62, 0.36, 0.16];
  const CELL = 8;

  class Light {
    constructor(L, x0, y0, x1, y1) {
      this.L = L;
      this.x0 = floor(x0 / CELL) * CELL;
      this.y0 = floor(y0 / CELL) * CELL;
      this.w = ceil((x1 - this.x0) / CELL) + 1;
      this.h = ceil((y1 - this.y0) / CELL) + 1;
      const n = this.w * this.h;
      this.v = new Float32Array(n * 3);
      this.src = [];
      const mk = () => {
        const k = document.createElement('canvas');
        k.width = this.w;
        k.height = this.h;
        return k;
      };
      this.mul = mk();
      this.add = mk();
      this.mc = this.mul.getContext('2d');
      this.ac = this.add.getContext('2d');
      this.mi = this.mc.createImageData(this.w, this.h);
      this.ai = this.ac.createImageData(this.w, this.h);
    }
    // A lamp: a colour, and how much of it arrives at each place it reaches.
    source(name, rgb, box, fn, air) {
      const i0 = max(0, floor((box[0] - this.x0) / CELL)),
        i1 = min(this.w - 1, ceil((box[2] - this.x0) / CELL)),
        j0 = max(0, floor((box[1] - this.y0) / CELL)),
        j1 = min(this.h - 1, ceil((box[3] - this.y0) / CELL)),
        at = [],
        amt = [],
        fog = [];
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = this.x0 + i * CELL,
            y = this.y0 + j * CELL,
            a = fn(x, y);
          if (a > 0.004) {
            at.push((j * this.w + i) * 3);
            amt.push(a);
            fog.push(a * (air ? air(x, y) : 1) * (y > this.L.GY - 4 ? 0.3 : 1));
          }
        }
      this.src.push({
        name,
        rgb: rgb.map((q) => Math.pow(q / 255, 1.45)),
        at: Uint32Array.from(at),
        amt: Float32Array.from(amt),
        fog: Float32Array.from(fog),
        level: 0
      });
      return this.src[this.src.length - 1];
    }
    compose(dawn) {
      const { v, w, h: hh, L } = this,
        a = AMB(dawn).map((q) => q / 255),
        sun = clamp((dawn - 0.18) / 0.5, 0, 1) * clamp(1.25 - dawn * 0.75, 0, 1),
        md = this.mi.data,
        ad = this.ai.data;
      const night = clamp(1 - dawn * 2, 0, 1),
        soft = clamp(1 - dawn * 0.85, 0, 1);
      for (let j = 0, k = 0; j < hh; j++) {
        const y = this.y0 + j * CELL,
          up = clamp(y / L.GY, 0, 1);
        // sunrise starts at the chimneys and walks down
        const s = sun * ease((dawn * 2.3 - 0.35 - up) / 0.5);
        for (let i = 0; i < w; i++, k += 3) {
          const x = (this.x0 + i * CELL) / L.W,
            moon = 1 + night * (0.2 - 0.26 * x + 0.12 * (1 - up));
          v[k] = a[0] * moon + SUN[0] * s * (0.7 + 0.3 * x);
          v[k + 1] = a[1] * moon + SUN[1] * s * (0.7 + 0.3 * x);
          v[k + 2] = a[2] * moon + SUN[2] * s;
        }
      }
      for (const q of this.src) {
        if (q.level < 0.004) continue;
        const [r, g, b] = q.rgb,
          { at, amt } = q,
          f = q.level;
        for (let i = 0; i < at.length; i++) {
          const k = at[i],
            m = amt[i] * f;
          v[k] += r * m;
          v[k + 1] += g * m;
          v[k + 2] += b * m;
        }
      }
      for (let i = 0, k = 0, p = 0; i < w * hh; i++, k += 3, p += 4) {
        // too much light keeps its colour instead of going white
        const top = max(v[k], v[k + 1], v[k + 2]),
          lim = this.y0 + floor(i / w) * CELL > L.GY ? 0.62 + 0.5 * ease(dawn) : 0.8,
          f = top > lim ? (lim + 0.34 * (1 - exp((lim - top) * 1.5))) / top : 1;
        v[k] *= f;
        v[k + 1] *= f;
        v[k + 2] *= f;
        md[p] = v[k] * 255;
        md[p + 1] = v[k + 1] * 255;
        md[p + 2] = v[k + 2] * 255;
        md[p + 3] = 255;
        ad[p] = 0;
        ad[p + 1] = 0;
        ad[p + 2] = 0;
        ad[p + 3] = 255;
      }
      for (const q of this.src) {
        if (q.level < 0.004) continue;
        const [r, g, b] = q.rgb,
          { at, fog } = q,
          f = q.level * soft * 42 * (q.haze === undefined ? 1 : q.haze);
        for (let i = 0; i < at.length; i++) {
          const p = (at[i] / 3) * 4,
            m = fog[i] * f;
          ad[p] += r * m;
          ad[p + 1] += g * m;
          ad[p + 2] += b * m;
        }
      }
      this.mc.putImageData(this.mi, 0, 0);
      this.ac.putImageData(this.ai, 0, 0);
    }
    at(x, y) {
      const i = clamp(floor((x - this.x0) / CELL + 0.5), 0, this.w - 1),
        j = clamp(floor((y - this.y0) / CELL + 0.5), 0, this.h - 1),
        k = (j * this.w + i) * 3;
      return [this.v[k], this.v[k + 1], this.v[k + 2]];
    }
    blit(c, img) {
      c.drawImage(img, this.x0 - CELL / 2, this.y0 - CELL / 2, this.w * CELL, this.h * CELL);
    }
  }

  /* ---------- the house, painted and then lit ---------- */

  class Layer {
    constructor() {
      this.base = document.createElement('canvas');
      this.lit = document.createElement('canvas');
      this.ok = false;
    }
    paint(L, cam, dpr) {
      const w = ceil(cam.vw * dpr),
        hh = ceil(cam.vh * dpr);
      for (const k of [this.base, this.lit]) {
        k.width = w;
        k.height = hh;
      }
      this.s = cam.z * dpr;
      this.wx = cam.wx(0);
      this.wy = cam.wy(0);
      this.ww = cam.vw / cam.z;
      this.wh = cam.vh / cam.z;
      this.z = cam.z;
      this.w = w;
      this.h = hh;
      const c = this.base.getContext('2d');
      c.setTransform(this.s, 0, 0, this.s, -this.wx * this.s, -this.wy * this.s);
      QH.paintHouse(c, L, min(this.wx, -60) - 20, max(this.wx + this.ww, L.W + 60) + 20, max(this.wy + this.wh, L.GY + 130) + 10);
      this.ok = true;
      this.stale = true;
    }
    relight(light) {
      const c = this.lit.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'copy';
      c.drawImage(this.base, 0, 0);
      c.setTransform(this.s, 0, 0, this.s, -this.wx * this.s, -this.wy * this.s);
      c.globalCompositeOperation = 'multiply';
      c.imageSmoothingEnabled = true;
      light.blit(c, light.mul);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(this.base, 0, 0);
      c.globalCompositeOperation = 'source-over';
      this.stale = false;
    }
    draw(c) {
      c.drawImage(this.lit, this.wx, this.wy, this.ww, this.wh);
    }
    covers(cam) {
      return this.ok && abs(this.z / cam.z - 1) < 0.004 && abs(this.wx - cam.wx(0)) * cam.z < 0.6 && abs(this.wy - cam.wy(0)) * cam.z < 0.6;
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
    I: [0.02, [[0.01, 0, 0.01, 1]]],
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
          ...arc(0.26, 0.255, 0.25, 0.255, -0.35, -PI * 1.0, 10),
          ...arc(0.26, 0.255, 0.25, 0.255, PI, PI * 0.5, 5),
          ...arc(0.26, 0.755, 0.26, 0.245, -PI / 2, PI * 0.88, 14)
        ]
      ]
    ]
  };
  QH.SIGN_AT = Array.from({ length: 10 }, (_, i) => Math.round(1 + (i * 23) / 9));

  class Sign {
    constructor(L) {
      this.L = L;
      this.on = new Float32Array(10);
      this.since = new Float64Array(10).fill(-99);
      const { x, y, h: hh } = L.sign,
        gap = 0.24;
      let at = 0;
      this.glyphs = [];
      for (const ch of 'QUIET HOURS') {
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
      this.strokes = this.glyphs.map(([ch, u]) => GLASS[ch][1].map((p) => p.map((v, i) => (i % 2 ? this.y0 + v * hh : this.x0 + (u + v) * hh))));
    }
    step(n, t, dt, off) {
      for (let i = 0; i < 10; i++) {
        const want = !off && n >= QH.SIGN_AT[i] ? 1 : 0;
        if (want && this.on[i] === 0 && this.since[i] < 0) this.since[i] = t;
        if (!want) this.since[i] = -99;
        const a = t - this.since[i];
        this.on[i] = want ? (a < 0.6 ? (h(floor(a * 24), i, 2) < 0.45 ? 0.15 : 0.9) : 1) : max(0, this.on[i] - dt * 5);
      }
      let s = 0;
      for (const v of this.on) s += v;
      return s / 10;
    }
    draw(c, amb, dawn) {
      const { x0, w, y0, h: hh, L } = this,
        foot = L.sign.y + 14;
      P.light(amb);
      for (const y of [y0 + hh * 0.2, y0 + hh * 0.8]) P.seg(c, x0 - 12, y, x0 + w + 12, y, 1.8, '#5a5560', 'butt');
      for (let i = 0; i <= 7; i++) {
        const x = x0 + (w * i) / 7;
        P.seg(c, x, y0 + hh * 0.12, x, foot, 1.8, '#5a5560', 'butt');
        if (i < 7) P.seg(c, x, foot, x + w / 7, y0 + hh * 0.8, 0.8, '#5a5560', 'butt');
      }
      for (const s of this.strokes)
        for (const p of s) {
          P.path(c, p, 8.4, '#39343f');
        }
      for (const s of this.strokes) for (const p of s) P.path(c, p, 3.4, '#b9b3b8');
      P.light(null);
      c.save();
      c.globalCompositeOperation = 'lighter';
      const k = 1 - 0.5 * dawn;
      this.strokes.forEach((s, i) => {
        const v = this.on[i];
        if (v < 0.02) return;
        for (const p of s) {
          P.path(c, p, 17, `rgba(255,60,50,${0.13 * v * k})`);
          P.path(c, p, 9, `rgba(255,70,56,${0.3 * v * k})`);
        }
      });
      c.restore();
      this.strokes.forEach((s, i) => {
        const v = this.on[i];
        if (v < 0.02) return;
        for (const p of s) {
          P.path(c, p, 4, `rgba(255,96,78,${v})`);
          P.path(c, p, 1.7, `rgba(255,236,224,${v})`);
        }
      });
    }
  }

  /* ---------- everything together ---------- */

  class Stage {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.sky = new QH.Sky();
      this.snow = new QH.Snow(230);
      this.dawn = 0;
      this.windows = {};
      this.order = [];
      this.far = new Layer();
      this.near = new Layer();
      this.budget = 7;
      this.pace = 16;
      this.hover = null;
      this.focus = null;
      this.still = 0;
      this.frame = 0;
      this.snowing = 1;
    }
    resize(vw, vh, dpr) {
      this.vw = vw;
      this.vh = vh;
      const cap = 5.2e6;
      this.dpr = dpr = min(dpr, 2, Math.sqrt(cap / (vw * vh)));
      this.canvas.width = ceil(vw * dpr);
      this.canvas.height = ceil(vh * dpr);
      // The words need the same room whatever size the house is. `head` is for the sign, `foot` for whoever is in the street.
      const wide = vw > vh,
        words = wide ? clamp(vh * 0.088, 42, 78) : 134,
        head = 112,
        foot = 72;
      // Whichever way of stacking twenty-four flats makes the bigger windows.
      const size = (kind) => {
        const L = QH.plan(kind);
        return min(vw / (L.W + 60), (vh - words) / (L.GY + head + foot));
      };
      const kind = size('wide') >= size('tall') ? 'wide' : 'tall',
        L = QH.plan(kind),
        fresh = !this.L || this.L.kind !== kind,
        near = !fresh && this.close ? { x: this.goal.x, y: this.goal.y, k: this.goal.z / this.rest.z } : null;
      this.L = L;
      const rest = new Cam(vw, vh);
      rest.z = size(kind);
      rest.x = L.W / 2;
      const spare = vh - words - (L.GY + head + foot) * rest.z;
      rest.y = L.GY + foot + (words + spare * (wide ? 0.35 : 0.42) - vh / 2) / rest.z;
      this.rest = rest;
      this.cam = new Cam(vw, vh).set(rest);
      this.goal = { x: rest.x, y: rest.y, z: rest.z };
      this.sky.resize(vw, vh, min(dpr, 1.5), rest, L);
      this.sky.phase = QH.moonPhase(Date.now());
      const lx0 = min(rest.wx(0), -40),
        lx1 = max(rest.wx(vw), L.W + 40),
        ly0 = min(rest.wy(0), -140),
        ly1 = max(rest.wy(vh), L.GY + 120);
      this.light = new Light(L, lx0, max(ly0, -260), lx1, ly1);
      if (fresh) {
        this.sign = new Sign(L);
        const old = this.windows;
        this.windows = {};
        this.order = L.order.map((id) => {
          const w = new QH.Window(L.cells[id]),
            o = old[id];
          if (o) for (const k of ['awake', 'lamp', 'sash', 'cur', 'hit', 'off']) w[k] = o[k];
          return (this.windows[id] = w);
        });
      }
      this.lamps();
      this.far.paint(L, rest, dpr);
      this.near.ok = false;
      this.dirty = true;
      for (const w of this.order) w.ps = 0;
      if (near) {
        this.look(near.x, near.y, near.k * rest.z);
        this.cam.set(this.goal);
      }
      if (this.onresize) this.onresize(L);
    }
    lamps() {
      const { L, light } = this,
        GY = L.GY,
        was = [this.post, this.neon, this.hall, this.bake, this.mine];
      light.src.length = 0;
      for (const w of this.order) {
        const q = w.q,
          x1 = q.x,
          y1 = q.y,
          x2 = q.x + OW,
          y2 = q.y + OH,
          mid = q.x + OW / 2,
          high = (GY - y2) / 160,
          pool = [1, 0.62, 0.42, 0.3, 0.22, 0.17][min(5, floor(high))] || 0.15;
        w.src = light.source(
          w.id,
          w.R.glow,
          [x1 - 210, y1 - 130, x2 + 210, GY + 150],
          (x, y) => {
            const dx = max(x1 - x, 0, x - x2),
              dy = max(y1 - y, 0, y - y2),
              d = hypot(dx, dy * (y > y2 ? 0.7 : 1.15)),
              wall = y < GY + 4 ? 0.8 * exp(-d / 30) : 0;
            const ex = (x - mid) / (116 + high * 34),
              ey = (y - GY - 26 - high * 5) / 35;
            return wall + (y > GY - 6 ? pool * 0.42 * exp(-(ex * ex) * 1.4 - ey * ey) : 0);
          },
          (x, y) => (x > x1 - 3 && x < x2 + 3 && y > y1 - 3 && y < y2 + 3 ? 0.06 : 1)
        );
      }
      const lx = L.lamp,
        ly = GY + 22 - 121;
      this.post = light.source(
        'lamp',
        [255, 206, 128],
        [lx - 260, ly - 130, lx + 260, GY + 150],
        (x, y) =>
          0.85 * exp(-hypot(x - lx, (y - ly) * 0.8) / 46) +
          (y > GY - 6 ? 0.6 * exp(-Math.pow((x - lx) / 150, 2) - Math.pow((y - GY - 28) / 38, 2)) : 0)
      );
      this.post.haze = 0.8;
      const s = L.sign;
      this.neon = light.source(
        'sign',
        [255, 70, 56],
        [s.x - 330, s.y - 120, s.x + 330, s.y + 150],
        (x, y) => 0.75 * exp(-max(0, abs(x - s.x) - 215) / 44) * exp(-abs(y - s.y + 10) / 46)
      );
      this.neon.haze = 0.7;
      const d = L.door;
      this.hall = light.source('door', [255, 214, 140], [d.x - 150, d.y - 40, d.x + d.w + 150, GY + 150], (x, y) => {
        const dx = max(d.x - x, 0, x - d.x - d.w),
          dy = max(d.y - y, 0, y - GY);
        return (
          (y < GY + 2 ? 0.7 * exp(-hypot(dx, dy) / 22) : 0) +
          (y > GY - 4 ? exp(-Math.pow((x - d.x - d.w / 2) / (44 + (y - GY) * 0.6), 2) - Math.pow((y - GY) / 90, 2)) : 0)
        );
      });
      const b = L.shop;
      this.bake = light.source('bakery', [255, 208, 120], [b.x - 120, b.y - 20, b.x + b.w + 120, GY + 150], (x, y) => {
        const dx = max(b.x - x, 0, x - b.x - b.w);
        return y < GY + 2
          ? 0.8 * exp(-dx / 26) * clamp((y - b.y - 30) / 20, 0, 1)
          : exp(-Math.pow(max(0, abs(x - b.x - b.w * 0.42) - b.w * 0.36) / 50, 2) - Math.pow((y - GY) / 58, 2));
      });
      const m = L.home;
      this.mine = light.source('home', [255, 220, 150], [m.x - 130, m.y - 70, m.x + m.w + 130, GY + 130], (x, y) => {
        const dx = max(m.x - x, 0, x - m.x - m.w),
          dy = max(m.y - y, 0, y - m.y - m.h);
        return y < GY + 2 ? 0.85 * exp(-hypot(dx, dy) / 26) : 0.7 * exp(-Math.pow((x - m.x - m.w / 2) / 84, 2) - Math.pow((y - GY - 26) / 34, 2));
      });
      [this.post, this.neon, this.hall, this.bake, this.mine].forEach((q, i) => {
        if (was[i]) {
          q.want = was[i].want;
          q.level = was[i].level;
        }
      });
      this.dirty = true;
    }

    /* ---------- looking closer ---------- */

    look(x, y, z) {
      const { L, rest } = this;
      z = clamp(z, rest.z, this.zmax());
      const hw = this.vw / (2 * z),
        hh = this.vh / (2 * z),
        x0 = rest.wx(0),
        x1 = rest.wx(this.vw),
        y0 = rest.wy(0),
        y1 = rest.wy(this.vh);
      void L;
      this.goal = { x: clamp(x, x0 + hw, max(x0 + hw, x1 - hw)), y: clamp(y, y0 + hh, max(y0 + hh, y1 - hh)), z };
    }
    zmax() {
      return max(this.rest.z * 1.5, min(this.vw / 210, this.vh / 160));
    }
    leanIn(id) {
      const q = this.L.cells[id];
      this.look(q.x + OW / 2, q.y + OH / 2 + 4, min(this.vw / 236, this.vh / 190));
    }
    back() {
      this.goal = { x: this.rest.x, y: this.rest.y, z: this.rest.z };
    }
    get close() {
      return this.goal.z > this.rest.z * 1.02;
    }
    follow(dt, now) {
      const { cam, goal } = this,
        k = now ? 1 : 1 - exp(-dt / 0.13);
      const lz = Math.log(cam.z) + (Math.log(goal.z) - Math.log(cam.z)) * k;
      cam.z = Math.exp(lz);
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

    /* ---------- a frame ---------- */

    // `reader(id)` hands over the Reader for a flat, already moved to now.
    draw(t, dt, reader) {
      const { ctx: c, cam, L, light, dpr, dawn } = this,
        start = performance.now();
      this.frame++;
      this.pace += (min(60, dt * 1000) - this.pace) * 0.05;
      this.budget = clamp(this.budget + (this.pace < 19 ? 0.05 : -0.15), 2.5, 9);
      // lamps
      let changed = this.dirty || abs(dawn - (this.lastDawn === undefined ? 9 : this.lastDawn)) > (dawn > 0 && dawn < 1 ? 0.0018 : 0);
      for (const w of this.order) {
        w.step(t, dt);
        if (abs(w.src.level - w.level) > 0.004 || (w.level === 0 && w.src.level)) {
          w.src.level = w.level;
          changed = true;
        }
      }
      for (const s of [this.post, this.neon, this.hall, this.bake, this.mine]) {
        const to = s.want === undefined ? s.level : s.want;
        if (abs(to - s.level) > 0.003) {
          s.level = abs(to - s.level) < 0.02 ? to : s.level + (to - s.level) * (1 - exp(-dt / (s.tau || 0.12)));
          changed = true;
        }
      }
      if (changed) {
        light.compose(dawn);
        this.far.stale = this.near.stale = true;
        this.dirty = false;
        this.lastDawn = dawn;
      }
      // rooms
      const want = clamp(cam.z * dpr, 0.5, 7),
        settled = this.still > 0.05 || this.frame < 3;
      let grown = 0;
      const amb = {};
      const todo = [];
      for (const w of this.order) {
        w.seen = this.visible(w.q);
        if (!w.seen) continue;
        if (!w.ps || (settled && abs(Math.log(w.ps / want)) > 0.16 && grown < 2)) {
          w.size(want);
          if (w.ps && this.frame > 3) grown++;
        }
        const q = w.q,
          a = (amb[w.id] = light.at(q.x + OW / 2, q.y - 14));
        if (w.live) {
          const l = w.level,
            g = w.R.glow;
          a[0] = max(0.1, a[0] - (g[0] / 255) * l * 0.5);
          a[1] = max(0.1, a[1] - (g[1] / 255) * l * 0.5);
          a[2] = max(0.1, a[2] - (g[2] / 255) * l * 0.5);
        }
        const key = ((a[0] * 40) | 0) + ',' + ((a[1] * 40) | 0) + ',' + ((a[2] * 40) | 0) + ',' + ((dawn * 60) | 0);
        if (w.live) {
          if (this.awakeOrder(w, t)) todo.push(w);
        } else if (
          w.dirty ||
          w.key !== key ||
          (w.R.dark && t - w.when > 0.09) ||
          (w.splats.length && t - w.splats[w.splats.length - 1].t < 27 && t - w.when > 0.05)
        ) {
          w.key = key;
          w.paint(reader(w.id), t, a, dawn);
        }
      }
      todo.sort((a, b) => a.when - b.when);
      for (let i = 0; i < todo.length; i++) {
        const w = todo[i];
        if (i > 0 && performance.now() - start > this.budget && !w.dirty && t - w.when < 0.25) break;
        w.turn++;
        w.paint(reader(w.id), t, amb[w.id], dawn, w.turn & 1 && t - w.hit > 1);
      }

      // sky, house
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      this.sky.draw(c, cam, dawn, t, this.sparkle || 0);
      const world = () => c.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (this.vw / 2 - cam.x * cam.z), dpr * (this.vh / 2 - cam.y * cam.z));
      world();
      if (this.behind) this.behind(c, t);
      let layer = this.far;
      if (cam.z > this.rest.z * 1.02) {
        if (!this.near.covers(cam) && settled) this.near.paint(L, cam, dpr);
        if (this.near.covers(cam)) layer = this.near;
      }
      if (layer.stale && (this.frame % 2 || !changed || this.frame < 4)) layer.relight(light);
      layer.draw(c);
      this.sign.draw(c, light.at(L.sign.x, L.sign.y - 90), dawn);
      // windows
      for (const w of this.order) {
        if (!w.seen) continue;
        const q = w.q;
        if (q.arch) {
          c.save();
          c.translate(q.x, q.y);
          QH.opening(c, true);
          c.clip();
          c.drawImage(w.pic, 0, 0, OW, OH);
          c.restore();
        } else c.drawImage(w.pic, q.x, q.y, OW, OH);
      }
      for (const id of QH.balconies[L.kind]) {
        const w = this.windows[id];
        if (!w.seen) continue;
        const q = w.q;
        c.save();
        c.translate(q.x, q.y);
        P.light(light.at(q.x + OW / 2, q.y + OH + 14));
        QH.railing(c, '#4a4452', '#ffffff');
        P.light(null);
        c.restore();
      }
      if (this.front) this.front(c, t, dt);
      // what the light does to the air
      if (dawn < 0.98) {
        c.globalCompositeOperation = 'lighter';
        light.blit(c, light.add);
        c.globalCompositeOperation = 'source-over';
      }
      if (this.over) this.over(c, t, dt);
      if (this.hover) this.ring(c, this.hover);
      if (this.focus && this.focus !== this.hover) this.ring(c, this.focus);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.snowing > 0.01) this.snow.draw(c, this, cam, t, (x, y) => light.at(x, y), this.snowing);
      this.cost = performance.now() - start;
    }
    awakeOrder(w, t) {
      return t - w.when > 0.024 || w.dirty;
    }
    ring(c, id) {
      const q = this.L.cells[id];
      if (!q) return;
      c.save();
      c.translate(q.x, q.y);
      QH.opening(c, q.arch, 13);
      c.lineJoin = 'round';
      c.lineWidth = 3 / Math.sqrt(this.cam.z);
      c.strokeStyle = this.dawn > 0.5 ? '#1f4a9a' : 'rgba(255,240,205,.92)';
      c.stroke();
      c.restore();
    }
    pick(sx, sy) {
      const x = this.cam.wx(sx),
        y = this.cam.wy(sy),
        L = this.L,
        inside = (b, g) => x > b.x - g && x < b.x + b.w + g && y > b.y - g && y < b.y + b.h + g;
      for (const id of L.order) {
        const q = L.cells[id];
        if (x > q.x - 14 && x < q.x + OW + 14 && y > q.y - 12 && y < q.y + OH + 14) return { kind: 'window', id, x: x - q.x, y: y - q.y };
      }
      if (inside(L.panel, 7)) return { kind: 'bells' };
      if (inside(L.door, 8)) return { kind: 'door' };
      if (inside(L.home, 8)) return { kind: 'home' };
      if (inside(L.shop, 2)) return { kind: 'bakery' };
      if (this.sky.overMoon(sx, sy) && !this.close) return { kind: 'moon' };
      return { kind: 'air', x, y };
    }
  }
  QH.Stage = Stage;
})(typeof window !== 'undefined' ? window : globalThis);
