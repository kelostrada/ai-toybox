/* Quiet Hours: one window.

   Behind every window is a little set with somebody in it: a resting picture and
   a few poses laid over it. What hangs in the window is a picture of its own that
   can be pushed aside, rolled up or folded. All of this is drawn before the
   house, which has holes where its windows are. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp } = P;
  const { sin, floor, min, max, exp, abs, ceil } = Math;
  const W = 168,
    H = 122;

  // How a heap of snow grows in somebody's room: picture, where, how wide, how high, how light.
  const PILE = [
    ['mound-1', 2, 1.5, 1.6, 1.1, 1.1, 1.1],
    ['mound-0', -36, 1.7, 1.8, 1.05, 1.06, 1.09],
    ['mound-2', 38, 1.6, 1.9, 1.02, 1.04, 1.09],
    ['mound-2', -14, 2.2, 3.4, 0.95, 0.99, 1.07],
    ['mound-1', 14, 2.7, 4.3, 0.88, 0.94, 1.05]
  ];
  // How far the left piece reaches and where the right one starts.
  const PART = { leak: [6, 44], fish: [30, 138], ghost: [58, 112], tent: [66, 104], bass: [168, 168] };
  const MOVE = { drape: 'split', rags: 'split', lace: 'split', sheet: 'split', cafe: 'split', leaves: 'split', blind: 'roll', slats: 'stack' };
  const WARM = { fish: 0.1, shower: 0.3, ghost: 0.2, astronomer: 0.25, tent: 0.35, morse: 0.4 };
  const DARK = [0.004, 0.006, 0.017],
    INK = [0.006, 0.002, 0.012],
    LAMP = [0.98, 0.94, 0.9];

  class Window {
    constructor(q) {
      this.id = q.id;
      this.q = q;
      this.R = QH.rooms[q.id];
      this.awake = false;
      this.away = false; // the light is on, but whoever lives here has gone to the door
      this.lamp = 0;
      this.sash = 0;
      this.cur = 1;
      this.was = 1;
      this.lag = 0;
      this.hit = -99;
      this.off = -99;
      this.slam = 0;
      this.splats = [];
      this.level = 0;
      this.sealed = q.id === 'fish';
      this.press = 0;
      this.gag = null; // the joke that belongs to this room is on
      this.day = null; // by daylight: { open } (day.js). There is no lamp on then, but the sun is in the room
      this.life = null; // and whoever is at home sits in it (a Fun that has no end: silly.js),
      this.fun = null; // or does what they do every morning, because somebody asked
      this.point = -9; // when somebody last pointed at them
      this.glance = -9;
      this.lookX = W / 2;
      this.pic = null;
      this.tex = { t: null, w: 0, h: 0 };
      this.when = -9;
      this.shown = 0;
      this.poses = [];
      this.record = (part, i) => {
        const n = this.count;
        if (this.poses[n] !== part || this.poses[n + 1] !== i) this.changed = true;
        this.poses[n] = part;
        this.poses[n + 1] = i;
        this.count += 2;
      };
      this.share = 1;
      this.glow = this.R.glow.map((v) => QH.lin1(v / 255));
      const m = max(...this.glow, 0.001);
      // what comes out of a window is half the lamp, half the walls
      this.glow = this.glow.map((v, i) => lerp(0.12 + (0.88 * v) / m, [1.05, 0.72, 0.36][i], WARM[q.id] === undefined ? 0.5 : WARM[q.id]));
      this.move = MOVE[QH.CAST[q.id].drape[0]];
      this.part = PART[q.id] || [84, 84];
    }
    // Let lamp, curtain and sash catch up with whether anybody is awake.
    step(t, dt) {
      const go = (k, to, tau) => {
        const v = this[k],
          n = v + (to - v) * (1 - exp(-dt / tau));
        this[k] = abs(to - n) < 0.002 ? to : n;
      };
      const a = t - this.hit,
        z = t - this.off;
      if (this.day) {
        const o = this.day.open;
        this.lamp = max(0, this.lamp - dt * 4);
        go('cur', o ? 0 : 1, o ? 0.1 : 0.14);
        go('sash', o && !this.sealed && !(this.fun && this.fun.def.glass) ? 1 : 0, 0.13);
      } else if (this.awake) {
        if (this.slam && t >= this.slam) {
          go('sash', 0, 0.028);
        } else if (a >= 0) {
          this.lamp = a < 0.05 ? 0.75 : a < 0.12 ? 0.12 : a < 0.17 ? 0.7 : a < 0.23 ? 0.3 : 1;
          if (a > 0.16) go('cur', 0, 0.13);
          if (a > 0.34) go('sash', this.sealed ? 0 : 1, 0.14);
        }
      } else if (z >= 0) {
        this.slam = 0;
        go('sash', 0, 0.05);
        if (z > 0.22) go('cur', 1, 0.12);
        if (z > 0.55) go('lamp', 0, 0.05);
      }
      // cloth is slower at the bottom
      const v = dt > 0 ? (this.cur - this.was) / dt : 0;
      this.was = this.cur;
      this.lag += (clamp(v, -7, 7) - this.lag) * (1 - exp(-dt / 0.09));
      // a finger rests on the light switch
      if (this.press > 0 && this.awake) this.lamp *= 1 - 0.75 * this.press;
      this.level = this.lamp * (1 - 0.72 * this.cur);
      if (this.gag && t > this.gag.t + this.gag.d) this.gag = null;
      if (this.fun && (!this.day || t > this.fun.t + this.fun.d)) this.fun = null;
      return this.live;
    }
    get live() {
      return this.awake || this.lamp > 0 || this.cur < 1 || this.sash > 0;
    }
    get joke() {
      return (this.away && this.R.out) || this.R.gag;
    }
    busy(t) {
      return !!((this.gag && t < this.gag.t + this.gag.d) || (this.fun && t < this.fun.t + this.fun.d));
    }
    // Something funny happens in here. Returns how long it takes.
    tickle(t) {
      const g = this.joke;
      if (!g || !this.awake || this.busy(t)) return 0;
      this.gag = { t, d: g.d };
      return g.d;
    }
    splat(x, y, t, seed) {
      this.splats.push({ x, y, t, seed });
      if (this.splats.length > 4) this.splats.shift();
    }

    // What the room draws for itself (steam, light, what glows in the dark) goes through a small canvas.
    paint(g, s, t, ps, what) {
      // These small transparent overlays are uploaded from a 2D canvas.
      // Use a stable size for each view, even while the camera is moving.
      ps = Math.min(ps, g.effectScale);
      const w = ceil(W * ps),
        hh = ceil(H * ps);
      if (!this.pic) {
        // WebGL is the only consumer. Requesting CPU readback here forces
        // an extra transfer for every little light, even when it fits on GPU.
        if (typeof OffscreenCanvas === 'function') {
          this.pic = new OffscreenCanvas(w, hh);
          this.ctx = this.pic.getContext('2d');
        }
        if (!this.ctx) {
          this.pic = document.createElement('canvas');
          this.ctx = this.pic.getContext('2d');
        }
      }
      const c = this.ctx;
      if (this.pic.width !== w || this.pic.height !== hh) {
        this.pic.width = w;
        this.pic.height = hh;
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, hh);
      c.setTransform(ps, 0, 0, ps, 0, 0);
      try {
        this.R[what](c, s);
      } catch (e) {
        if (!this.sore) console.warn('quiet hours:', this.id, e);
        this.sore = true;
      }
      g.refill(this.tex, this.pic);
      this.when = t;
      this.shown = what === 'air' ? 1 : 2;
    }

    /* `s` is this resident's Reader, already moved to now; `amb` the light outside, `px` how many
       pixels a unit is on the screen, `turn` whether it is this window's turn to repaint its steam,
       `fine` whether one is close enough for the best pictures there are. */
    draw(g, art, s, t, amb, dawn, px, turn, fine, refresh) {
      if (g.retained) {
        // Check the actual animation cells every tick, including the first
        // and last frames of a gesture. A sustained note often holds a pose.
        this.count = 0;
        this.changed = false;
        if (!this.day && (this.awake || this.lamp > 0.01) && art.has(this.id, this.awake ? 1 : 4)) {
          s.gag = this.gag && t >= this.gag.t ? clamp((t - this.gag.t) / this.gag.d, 0, 1) : -1;
          s.away = this.away;
          this.R.pose(s, this.record);
        }
        const changed = this.changed || this.count !== this.poses.length || this.prevLamp !== this.lamp ||
          this.prevCur !== this.cur || this.prevSash !== this.sash || this.prevDay !== this.day;
        this.poses.length = this.count;
        const splashing = this.splats.length && t - this.splats[this.splats.length - 1].t < 0.5;
        if (!refresh && !changed && !turn && !this.gag && !this.fun && !splashing &&
            t - this.glance > 1 && t - this.hit > 1.4 && t - this.off > 1.4) return;
        g.damage(this.q.x - 8, this.q.y - 20, W + 16, H + 28);
        this.prevLamp = this.lamp;
        this.prevCur = this.cur;
        this.prevSash = this.sash;
        this.prevDay = this.day;
      }
      if (this.day) return this.sunlit(g, art, s, t, amb, dawn, fine);
      const { q, R, id, lamp, cur, sash } = this,
        x = q.x,
        y = q.y,
        lit = { lit: 0, tint: null };
      s.gag = this.gag && t >= this.gag.t ? clamp((t - this.gag.t) / this.gag.d, 0, 1) : -1;
      s.away = this.away;
      const show = lamp > 0.004 || cur < 0.99,
        ready = art.has(id, this.awake ? 1 : 4),
        // fine from close by, but not for next door, of which there is only a strip to be seen
        ps = px > 3 ? clamp(px * this.share, 3, 5.5) : 2;
      if (show && ready) {
        const near = fine && art.has(id + '@', 0),
          k = near ? '@' : '',
          sep = near ? '@' : ':',
          day = 0.1 + 0.3 * dawn,
          e = lamp * 1.12;
        lit.tint = [amb[0] * day + e, amb[1] * day + e, amb[2] * day + e];
        art.draw(id + k, x, y, lit);
        if (q.arch) this.vault(g, art, id + k, lit.tint);
        if (this.awake || lamp > 0.01) {
          if (g.retained) {
            for (let j = 0; j < this.count; j += 2) art.draw(id + sep + this.poses[j] + '-' + this.poses[j + 1], x, y, lit);
          } else R.pose(s, (l, i) => art.draw(id + sep + l + '-' + i, x, y, lit));
          if (R.air && this.awake) {
            if (turn || this.shown !== 1) this.paint(g, s, t, ps, 'air');
            if (this.shown === 1) g.quad(this.tex.t, x, y, W, H, 0, 0, 1, 1, [e, e, e], 1, 0, 0);
          }
        }
        // the lamp in the room reaches the reveal of the window
        g.fade(x, y - 1, W, 9, INK, 0.5, INK, 0, 0);
        g.fade(x, y, 4, H, INK, 0.34, INK, 0, 1);
        g.fade(x + W - 4, y, 4, H, INK, 0, INK, 0.34, 1);
      } else {
        g.fade(x, y - (q.arch ? 15 : 1), W, H + (q.arch ? 16 : 2), DARK, 1, [DARK[0] * 2.4, DARK[1] * 2.4, DARK[2] * 2.4], 1);
        if (show && this.awake && lamp > 0.1) {
          // awake, but the picture is still on its way: a warm glow keeps the place
          const l = this.glow;
          g.glow(x + 84, y + 64, 120, [l[0], l[1] * 0.8, l[2] * 0.6], 0.5 * lamp);
        }
      }
      this.cloth(g, art, t, amb);
      // what little can be made out when they are asleep
      if (!this.awake && lamp < 0.2 && cur > 0.6 && R.dark && dawn < 0.6) {
        if (this.shown !== 2 || turn) this.paint(g, s, t, min(ps, 3), 'dark');
        const a = (1 - lamp) * clamp(1 - dawn * 1.6, 0, 1);
        g.quad(this.tex.t, x, y, W, H, 0, 0, 1, 1, [0.9, 0.9, 0.9], a, 0, 0);
      }
      this.glaze(g, art, t, amb, dawn);
    }

    // Under a round head there is a little more wall than there is picture.
    vault(g, art, name, c) {
      const { x, y } = this.q,
        p = art.patch(name);
      if (p) g.face(p.t, x, y - 15, p.u0, p.v0, x + W, y - 15, p.u1, p.v0, x + W, y + 0.5, p.u1, p.v0, x, y + 0.5, p.u0, p.v0, c[0] * 0.5, c[1] * 0.44, c[2] * 0.46, 1, 0, 0);
      g.fade(x, y - 15, W, 15, INK, 0.7, INK, 0.1);
    }
    // The same room by daylight, whether anybody is at home or not.
    sunlit(g, art, s, t, amb, dawn, fine) {
      const { q, id, cur } = this,
        { x, y } = q;
      s.away = false;
      if (cur < 0.99 && art.has('day:' + id, 1)) {
        const near = fine && art.has('day@' + id, 0),
          name = (near ? 'day@' : 'day:') + id,
          v = lerp(0.42, 1.08, dawn),
          tint = [amb[0] * v, amb[1] * v * 1.06, amb[2] * v * 1.06],
          fun = this.fun && t >= this.fun.t ? this.fun : this.life;
        if (fun) this.act(g, art, fun, s, t, near, tint);
        else {
          art.draw(name, x, y, { lit: 0, tint });
          // somebody has been lying, sitting or standing here only a moment ago
          if (art.at[name + ':left']) art.draw(name + ':left', x, y, { lit: 0, tint });
          this.drift(art, x, y, tint, false);
          this.drift(art, x, y, tint, true);
        }
        if (q.arch) this.vault(g, art, name, tint);
        g.fade(x, y - 1, W, 9, INK, 0.42, INK, 0, 0);
        g.fade(x, y, 4, H, INK, 0.3, INK, 0, 1);
        g.fade(x + W - 4, y, 4, H, INK, 0, INK, 0.3, 1);
      } else g.fade(x, y - (q.arch ? 15 : 1), W, H + (q.arch ? 16 : 2), DARK, 1, [DARK[0] * 2.4, DARK[1] * 2.4, DARK[2] * 2.4], 1);
      this.cloth(g, art, t, amb);
      this.glaze(g, art, t, amb, dawn);
    }
    // What has come flying in at the open window while nobody was at home (walkers.js): splashes on the
    // wall, and in `front` of whoever comes in a heap that has grown with every one of them.
    drift(art, x, y, tint, front) {
      const s = this.day && this.day.snow;
      if (!s) return;
      const t = QH.clock(),
        c = tint.map((v) => v * 1.2);
      if (front) {
        // (the biggest at the back, and in the shade of the others)
        for (let i = PILE.length - 1; i >= 0; i--) {
          const [n, dx, sx, sy, r, gr, b] = PILE[i],
            k = clamp(s.k - i, 0, 1);
          if (k > 0) art.draw(n, x + W / 2 + dx, y + H + 3, { lit: 0, tint: [tint[0] * r, tint[1] * gr, tint[2] * b], sx: sx * (0.6 + 0.4 * k), sy: sy * k });
        }
        return;
      }
      const left = s.clean ? clamp(1 - (t - s.clean) / 0.6, 0, 1) : 1;
      if (left <= 0) return;
      for (const p of s.l) {
        const a = max(0, t - p.t),
          pop = min(1, 0.5 + a * 7) * (1 + 0.14 * exp(-a * 9));
        art.draw('splat-' + (p.k % 3), x + p.x, y + p.y + min(9, a * 0.5), { lit: 0, tint: c, a: left, rot: p.k, sx: 0.8 * pop, sy: 0.8 * pop });
      }
    }

    // Whatever happens in this room has to stay in this room: the house has more than one hole.
    act(g, art, fun, s, t, near, tint) {
      const { x, y } = this.q,
        m = g.m,
        n = g.stack.length;
      g.clip(x - 5, y - 16, W + 10, H + 21);
      try {
        const u = fun.set(g, art, t, near, s, tint);
        g.push();
        g.move(x, y);
        fun.within = true;
        fun.def.inside(fun, u);
      } catch (e) {
        console.warn('quiet hours:', this.id, fun.name, e);
        if (this.life === fun) this.life = null;
        this.fun = null;
      }
      g.stack.length = n;
      g.m = m;
      g.clip();
    }
    // And what does not stay there is drawn in front of the house.
    outside(g, art, t) {
      const f = this.fun;
      if (!f || !f.def.outside || !f.g || t < f.t) return;
      g.push();
      g.move(this.q.x, this.q.y);
      f.within = false;
      QH.safe(() => f.def.outside(f, f.set(g, art, t, f.near, f.s, f.tint)));
      g.pop();
    }

    cloth(g, art, t, amb) {
      const { id, q, cur, lamp, move } = this,
        { x, y } = q,
        p = art.has('drape-' + id, 2) && art.patch('drape-' + id);
      if (cur < 0.004 && this.id === 'plants') return;
      const l = lamp * 0.85,
        c = [amb[0] + this.glow[0] * l, amb[1] + this.glow[1] * l * 0.9, amb[2] + this.glow[2] * l * 0.8];
      if (!p) {
        // the print has not arrived: a plain one in the right colour
        const col = QH.lin(QH.CAST[id].drape[1]),
          k = [col[0] * c[0], col[1] * c[1], col[2] * c[2]],
          [a, b] = this.part;
        if (move === 'split') {
          g.rect(x, y, lerp(8, a, cur), H, k, 1);
          g.rect(x + W - lerp(8, W - b, cur), y, lerp(8, W - b, cur), H, k, 1);
        } else g.rect(x + 4, y, W - 8, lerp(10, H - 6, cur), k, 1);
        return;
      }
      const U = (u) => p.u0 + ((p.u1 - p.u0) * (u - p.x0)) / (p.x1 - p.x0),
        V = (v) => p.v0 + ((p.v1 - p.v0) * (v - p.y0)) / (p.y1 - p.y0);
      if (move === 'split') {
        const [a, b] = this.part,
          n = abs(this.lag) > 0.02 ? 7 : this.sash > 0.02 ? 3 : 1,
          tight = id === 'plants' ? 0 : 9,
          wl = lerp(tight, a, cur),
          wr = lerp(tight, W - b, cur),
          breeze = this.sash * 1.2 * sin(t * 1.3 + q.col * 2 + q.row);
        const edge = (k, w, full) => {
          const f = k * k;
          return clamp(w - this.lag * 5.5 * f + breeze * f, min(4, full), full * 1.12);
        };
        for (let i = 0; i < n; i++) {
          const v0 = (i / n) * H,
            v1 = ((i + 1) / n) * H;
          if (wl > 0.4) {
            const e0 = edge(i / n, wl, a),
              e1 = edge((i + 1) / n, wl, a);
            g.face(p.t, x, y + v0, U(0), V(v0), x + e0, y + v0, U(a), V(v0), x + e1, y + v1, U(a), V(v1), x, y + v1, U(0), V(v1), c[0], c[1], c[2], 1, 0, 0);
          }
          if (wr > 0.4 && b < W) {
            const e0 = edge(i / n, wr, W - b),
              e1 = edge((i + 1) / n, wr, W - b);
            g.face(
              p.t,
              x + W - e0,
              y + v0,
              U(b),
              V(v0),
              x + W,
              y + v0,
              U(W),
              V(v0),
              x + W,
              y + v1,
              U(W),
              V(v1),
              x + W - e1,
              y + v1,
              U(b),
              V(v1),
              c[0],
              c[1],
              c[2],
              1,
              0,
              0
            );
          }
        }
        if (id === 'ghost' && cur > 0.01) {
          // the card between the rags: TO LET. It is pulled up on its string.
          const up = (1 - cur) * H,
            s = breeze * 2 - this.lag * 4;
          g.face(p.t, x + a, y, U(a), V(up), x + b, y, U(b), V(up), x + b + s, y + H - up, U(b), V(H), x + a + s, y + H - up, U(a), V(H), c[0], c[1], c[2], 1, 0, 0);
        }
        if (cur < 0.75) {
          const k = 0.3 * (1 - cur);
          g.fade(x + wl, y, 7, H, INK, k, INK, 0, 1);
          g.fade(x + W - wr - 7, y, 7, H, INK, 0, INK, k, 1);
        }
      } else if (move === 'roll') {
        const up = (1 - cur) * (H - 13);
        g.quad(p.t, x, y, W, H - up, U(0), V(up), U(W), V(H), c, 1, 0, 0);
        if (cur < 0.94) {
          // what is rolled up
          const r = 4 + (1 - cur) * 2.4,
            k = QH.lin(QH.CAST[id].drape[1]),
            hi = [k[0] * c[0] * 1.2, k[1] * c[1] * 1.2, k[2] * c[2] * 1.2],
            lo = [hi[0] * 0.3, hi[1] * 0.28, hi[2] * 0.36];
          g.fade(x + 4, y - 1, W - 8, r, hi, 1, hi, 1);
          g.fade(x + 4, y - 1 + r, W - 8, r * 0.7, hi, 1, lo, 1);
          g.fade(x + 4, y - 1 + r * 1.7, W - 8, 4, INK, 0.35, INK, 0);
        }
      } else {
        const hh = lerp(11, H, cur);
        g.quad(p.t, x, y, W, hh, U(0), V(0), U(W), V(H), c, 1, 0, 0);
        if (cur < 0.9) g.fade(x + 4, y + hh, W - 8, 5, INK, 0.35 * (1 - cur), INK, 0);
      }
    }

    // Sash, glass, frost, and whatever has just hit it.
    glaze(g, art, t, amb, dawn) {
      const { q, lamp, sash } = this,
        { x } = q;
      if (sash > 0.995 && !this.sealed) return;
      const up = -sash * (H + 6),
        y = q.y + up,
        top = max(0, -up - 2),
        seen = H - top;
      if (seen <= 1) return;
      const sky = lerp(0.05, 0.11, clamp(dawn * 1.4, 0, 1)) * (1 - 0.8 * lamp),
        c = [amb[0] * sky, amb[1] * sky, amb[2] * sky];
      // the sky in the glass
      g.fade(x + 4, y + top, W - 8, seen, [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], 1, [c[0] * 0.3, c[1] * 0.3, c[2] * 0.4], 1, 0, 0, 1);
      if (!top)
        for (const [a, w] of [
          [30, 15],
          [64, 5],
          [118, 15]
        ]) {
          const v = this.white(g);
          g.face(v, x + a + w + 18, y + 5, 0.5, 0.5, x + a + 18, y + 5, 0.5, 0.5, x + a - 20, y + H - 6, 0.5, 0.5, x + a + w - 20, y + H - 6, 0.5, 0.5, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, 1, 0, 1);
        }
      const l = lamp * 0.55,
        tint = [amb[0] * 1.05 + this.glow[0] * l, amb[1] * 1.05 + this.glow[1] * l * 0.9, amb[2] * 1.05 + this.glow[2] * l * 0.8],
        name = this.sealed ? 'sash-fish' : 'sash',
        crop = top ? [0, top, W, H] : undefined;
      if (!art.draw(name, x, y, { lit: 0, tint, crop })) {
        const k = [tint[0] * 0.8, tint[1] * 0.72, tint[2] * 0.62];
        const bar = (a, b, w, hh) => {
          const b0 = max(b, top);
          if (b + hh > b0) g.rect(x + a, y + b0, w, b + hh - b0, k, 1);
        };
        bar(0, 0, W, 5);
        bar(0, H - 6, W, 6);
        bar(0, 0, 5, H);
        bar(W - 5, 0, 5, H);
        if (!this.sealed) {
          bar(82, 0, 4, H);
          bar(0, 50, W, 5);
        }
      }
      // frost
      if (!top && QH.bits) QH.bits.draw(g, 'frost' + (h(q.col, q.row, 5) < 0.5 ? 0 : 1), x + 5, y + H - 46, W - 10, 40, [amb[0] * lerp(1.6, 0.9, dawn) + this.glow[0] * l, amb[1] * lerp(1.5, 0.95, dawn) + this.glow[1] * l, amb[2] * lerp(1.4, 1.05, dawn) + this.glow[2] * l], lerp(0.75, 0.6, dawn) * (1 - 0.7 * lamp));
      for (const s of this.splats) {
        const age = t - s.t;
        if (age < 0) continue;
        const a = clamp(1.25 - age / 26, 0, 1);
        if (a <= 0) continue;
        const slide = min(17, age * 0.9),
          pop = min(1, 0.55 + age * 7) * (1 + 0.12 * exp(-age * 9)),
          v = y + s.y + slide;
        if (v < y + top) continue;
        const lt = [amb[0] * 1.5 + this.glow[0] * l, amb[1] * 1.5 + this.glow[1] * l, amb[2] * 1.3 + this.glow[2] * l];
        for (let i = 0; i < 3; i++) {
          const u = x + s.x - 7 + i * 7 + 4 * h(s.seed, i, 8);
          g.line(u, v + 4, u + 0.4, v + 8 + slide * (1 + 1.7 * h(s.seed, i, 9)), 3 - i * 0.4, lt, 0.8 * a, 0);
        }
        art.draw('splat-' + (s.seed % 3), x + s.x, v, { sx: pop * 0.85, sy: pop * 0.85 + slide * 0.012, rot: h(s.seed, 1, 1) * 6, tint: lt, lit: 0, a }) ||
          (g.blot(x + s.x, v, 16 * pop, 15 * pop + slide * 0.3, lt, a), g.blot(x + s.x, v, 12 * pop, 11 * pop, lt, a));
      }
    }
    white(g) {
      return g.white.t;
    }
    forget() {
      this.tex = { t: null, w: 0, h: 0 };
      this.shown = 0;
    }
  }
  QH.Window = Window;
  void floor;
})(typeof window !== 'undefined' ? window : globalThis);
