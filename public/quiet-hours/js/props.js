/* Quiet Hours: everything that stands in the street or hangs on the house.

   Each of these is an object with some of: draw, step, over (is the finger on it?),
   tap, strum (the finger swept across it), gust (the wind blew). They are all
   in the house's own units; `play` lends them noises and things to throw about. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, sign, round, random } = Math;
  const { pick, between, INKS } = QH;
  const { CW, CH, OW, OH, SIDE, CORN } = QH.dim;
  const BEAT = QH.BAR / 4;
  // A wobble that dies away: how long ago, how fast, how soon it stops.
  const wob = (a, f, k) => (a >= 0 && a < 6 / k ? sin(a * f) * exp(-a * k) : 0);
  QH.wob = wob;

  QH.props = function (play) {
    const { stage, street, engine } = play,
      { flock } = play,
      bits = (...a) => QH.bits.draw(...a);
    void engine;
    const add = {};

    /* ---------- the street lamp ---------- */

    const GAS = [
      [1, 0.62, 0.26],
      [1, 0.26, 0.42],
      [0.42, 0.55, 1.3],
      [0.36, 1.05, 0.42],
      [0.85, 0.34, 1.25],
      [1.1, 0.95, 0.3]
    ];
    add.lamp = play.stand({
      kind: 'lamp',
      n: 0,
      hit: -9,
      disco: 0,
      get y() {
        return play.L.at.lamp.y;
      },
      colour(t) {
        return t < this.disco ? GAS[(floor(t / (BEAT / 1.5)) % 5) + 1] : GAS[this.n];
      },
      step(t) {
        const c = this.colour(t),
          s = stage.lamp.post;
        if (s && (s.rgb[0] !== c[0] || s.rgb[1] !== c[1])) {
          s.rgb = c;
          if (stage.map) stage.map.sum = -1;
        }
      },
      draw(g, art, t) {
        const x = play.L.at.lamp.x,
          y = this.y,
          r = 0.05 * wob(t - this.hit, 13, 2.2),
          s = stage.lamp.post,
          v = s.level * clamp(1 - stage.dawn * 0.75, 0, 1) * (stage.fuse === undefined ? 1 : stage.fuse),
          c = s.rgb;
        QH.shadow(g, x, y, 13, 0.6, stage.dawn);
        art.draw('post', x, y, { rot: r });
        const X = x + sin(r) * 121,
          Y = y - cos(r) * 121;
        if (v > 0.02) {
          g.glow(X, Y, 8, [c[0] * 2.6, c[1] * 2.6, c[2] * 2.6], v, 1);
          g.glow(X, Y, 15, [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], 0.75 * v);
          g.glow(X, Y, 74, c, 0.24 * v);
          bits(g, 'spark', X, Y, 60, 60, c, 0.3 * v, { rot: t * 0.05, add: 1 });
        }
      },
      over(x, y) {
        const p = play.L.at.lamp;
        return (abs(x - p.x) < 10 && y < p.y + 3 && y > p.y - 142) || hypot(x - p.x, y - p.y + 121) < 22;
      },
      tap(t) {
        const x = play.L.at.lamp.x;
        this.hit = t;
        this.taps = (this.taps || 0) + 1;
        this.n = (this.n + 1) % GAS.length;
        play.noise('tick', x, { m: 0 });
        play.note('glock', x, 74, this.n * 2, { in: 0.02, v: 0.8 });
        if (this.taps % 6 === 5) {
          this.disco = t + 9;
          play.noise('ratchet', x);
          play.in(0.2, () => street.kids.forEach((k) => dance(k, 8)));
        }
        play.sparks(x, this.y - 121, 7, this.colour(t), 50);
        if (robin.on) robin.fly(t);
      },
      gust(t) {
        this.hit = t;
      }
    });

    /* ---------- a robin, who sits on the lamp ---------- */

    const robin = (add.robin = play.soar({
      kind: 'robin',
      on: false,
      x: 0,
      y: 0,
      from: null,
      t: 0,
      back: 14,
      sing: -9,
      seat() {
        const p = play.art.pt('post', 'perch') || [14, -112],
          l = play.L.at.lamp;
        return [l.x + p[0], l.y + p[1]];
      },
      plant() {
        this.path = null;
        this.on = false;
      },
      fly(t) {
        if (!this.on) return;
        this.on = false;
        play.noise('flap', this.x, { m: 0 });
        const b = stage.box;
        this.path = { a: [this.x, this.y], b: [this.x + 260 * (random() < 0.5 ? -1 : 1), b.y0 - 60], t, d: 2.4 };
        this.back = t + between(12, 24);
      },
      step(t) {
        if (this.path && t > this.path.t + this.path.d) {
          if (this.path.home) this.on = true;
          this.path = null;
        }
        if (!this.on && !this.path && t > this.back && play.art.has('robin-sit', 3)) {
          const s = this.seat();
          this.path = { a: [s[0] - 420, s[1] - 160], b: s, t, d: 2.2, home: true };
        }
        if (this.on) [this.x, this.y] = this.seat();
        return true;
      },
      draw(g, art, t) {
        let way = 1;
        if (this.path) {
          const p = this.path,
            u = clamp((t - p.t) / p.d, 0, 1),
            e = p.home ? 1 - (1 - u) * (1 - u) : u * u;
          this.x = lerp(p.a[0], p.b[0], e);
          this.y = lerp(p.a[1], p.b[1], e) - sin(u * PI * 5) * 9 * (1 - u);
          way = sign(p.b[0] - p.a[0]) || 1;
          art.draw('robin-fly-' + (floor(t * 12) & 1), this.x, this.y, { sx: way });
        } else if (this.on) {
          const s = t - this.sing < 1.5;
          art.draw(s ? 'robin-sing' : 'robin-sit', this.x, this.y - (s ? abs(sin(t * 12)) * 1.6 : 0), { sx: floor(t / 5) & 1 ? 1 : -1 });
        }
      },
      over(x, y) {
        return this.on && hypot(x - this.x, y - this.y + 6) < 15;
      },
      tap(t) {
        this.sing = t;
        this.songs = (this.songs || 0) + 1;
        play.noise('tweet', this.x, { m: this.songs % 6 });
        play.notes(this.x, this.y - 12, 3);
        play.tell('robin', 5);
        if (this.songs % 4 === 0) play.in(1.4, (T) => this.fly(T));
      }
    }));

    /* ---------- the letter box ---------- */

    add.post = play.stand({
      kind: 'mailbox',
      open: -9,
      hit: -9,
      get y() {
        return play.L.at.post.y;
      },
      draw(g, art, t) {
        const x = play.L.at.post.x,
          a = t - this.open,
          w = wob(t - this.hit, 22, 4);
        QH.shadow(g, x, this.y, 20, 0.55, stage.dawn);
        art.draw(a > 0.05 && a < 2.2 ? 'mailbox-open' : 'mailbox', x, this.y, { rot: 0.06 * w, sy: 1 + 0.04 * w, sx: 1 - 0.03 * w });
      },
      over(x, y) {
        const p = play.L.at.post;
        return abs(x - p.x) < 19 && y < p.y + 4 && y > p.y - 66;
      },
      tap(t) {
        const p = play.L.at.post;
        this.hit = t;
        play.noise('flapdoor', p.x);
        if (t - this.open < 1.5) return play.noise('paper', p.x, { m: 1 });
        this.open = t;
        const n = 3 + floor(random() * 3);
        for (let i = 0; i < n; i++) play.in(0.15 + i * 0.22, (T) => bird(p.x, p.y - 44, T, i));
        play.tell('mail', 6);
      },
      gust(t) {
        this.hit = t;
      }
    });
    // A letter that has had enough of waiting.
    function bird(x, y, t, i) {
      const way = x < play.L.W / 2 ? 1 : -1,
        k = random() * 6;
      play.noise('paper', x, { m: i % 2, v: 0.8 });
      play.noise('flap', x, { m: 0, v: 0.5 });
      play.soar({
        kind: 'bird',
        t,
        x,
        y,
        vx: way * between(40, 90),
        vy: -between(60, 95),
        loop: -9,
        step(T, dt) {
          const a = T - this.t;
          if (this.fall) {
            this.y += 34 * dt;
            this.x += sin(T * 3 + k) * 30 * dt;
            if (this.y > play.L.GY + 30 + i * 9) {
              this.lies = this.lies || T;
              this.y = play.L.GY + 30 + i * 9;
            }
            return !this.lies || T - this.lies < 9;
          }
          this.vy += (-38 - this.vy) * dt * 0.8;
          this.vx += (way * 120 - this.vx) * dt * 0.25;
          const l = T - this.loop;
          if (l < 0.9) {
            const q = (l / 0.9) * PI * 2;
            this.x += way * cos(q) * 210 * dt;
            this.y -= sin(q) * 210 * dt;
          }
          this.x += this.vx * dt;
          this.y += (this.vy + 30 * sin(a * 2.2 + k)) * dt;
          return this.y > stage.box.y0 - 60 && this.x > stage.box.x0 - 60 && this.x < stage.box.x1 + 60;
        },
        draw(g, art, T) {
          if (this.fall) return art.draw('letter', this.x, this.y, { rot: this.lies ? 0.2 : 0.5 * sin(T * 3 + k) });
          const l = T - this.loop,
            s = min(1, (T - this.t) * 3 + 0.3);
          art.draw('paperbird-' + [0, 1, 2, 1][floor((T - this.t) * 9 + k) % 4], this.x, this.y, { sx: way * s, sy: s, rot: l < 0.9 ? -way * (l / 0.9) * PI * 2 : -0.2 * way + 0.15 * sin(T * 2 + k), tint: [1.25, 1.25, 1.2] });
        },
        over(X, Y) {
          return hypot(X - this.x, Y - this.y) < 20;
        },
        tap(T) {
          if (this.fall) return play.noise('paper', this.x, { m: 0 });
          if (this.loop > 0) {
            this.fall = true;
            play.noise('slide', this.x, { m: 1, v: 0.6 });
          } else {
            this.loop = T;
            play.noise('whizz', this.x, { v: 0.5 });
            play.note('harp', this.x, 67, 3 + i);
          }
        }
      });
    }
    add.bird = bird;

    /* ---------- the bicycle ---------- */

    add.bike = play.stand({
      kind: 'bike',
      a: 0,
      v: 0,
      hit: -9,
      rung: -9,
      get y() {
        return play.L.at.bike.y;
      },
      step(t, dt) {
        this.a += this.v * dt;
        this.v *= exp(-dt / 1.5);
      },
      draw(g, art, t) {
        const p = play.L.at.bike,
          r = 0.05 * wob(t - this.hit, 16, 3),
          a = art.pt('bike', 'back') || [-23, -14],
          b = art.pt('bike', 'front') || [24, -14];
        QH.shadow(g, p.x, p.y, 40, 0.5, stage.dawn);
        for (const q of [a, b]) art.draw('bike-wheel', p.x + q[0] - r * q[1], p.y + q[1] + r * q[0], { rot: this.a });
        art.draw('bike', p.x, p.y, { rot: r });
        const l = t - this.rung;
        if (l < 0.7) {
          const q = art.pt('bike', 'bell') || [22, -44];
          for (let i = 0; i < 3; i++) bits(g, 'rim', p.x + q[0], p.y + q[1], 8 + l * 46 + i * 9, 8 + l * 46 + i * 9, [1.4, 1.1, 0.5], 0.5 * (1 - l / 0.7), { rot: 0, add: 1 });
        }
      },
      over(x, y) {
        const p = play.L.at.bike;
        return abs(x - p.x) < 44 && y < p.y + 5 && y > p.y - 54;
      },
      tap(t, x, y) {
        const p = play.L.at.bike,
          q = play.art.pt('bike', 'bell') || [22, -44];
        this.hit = t;
        if (y < p.y - 27 || hypot(x - p.x - q[0], y - p.y - q[1]) < 16) {
          this.rung = t;
          this.rings = (this.rings || 0) + 1;
          play.noise('bikebell', p.x, { m: this.rings % 2 });
          play.notes(p.x + q[0], p.y + q[1] - 6, 2);
          if (this.rings === 3) play.tell('bike', 5);
        } else {
          this.v = min(40, this.v + 16);
          play.noise('spin', p.x);
          play.sparks(p.x + (x > p.x ? 24 : -23), p.y - 14, 5, INKS[0], 40);
        }
      },
      gust(t, way) {
        this.v = 9 * way;
        this.hit = t;
      }
    });

    /* ---------- the bench ---------- */

    add.bench = play.stand({
      kind: 'bench',
      hit: -9,
      get y() {
        return play.L.at.bench.y;
      },
      draw(g, art, t) {
        const p = play.L.at.bench,
          w = wob(t - this.hit, 20, 5);
        QH.shadow(g, p.x, p.y, 48, 0.5, stage.dawn);
        art.draw('bench', p.x, p.y, { sy: 1 + 0.03 * w });
      },
      over(x, y) {
        const p = play.L.at.bench;
        return abs(x - p.x) < 50 && y < p.y + 5 && y > p.y - 46;
      },
      tap(t) {
        const p = play.L.at.bench;
        this.hit = t;
        play.noise('creak', p.x, { m: 1 });
        if (play.phase() === 'dawn') return;
        // sit down, or get up again
        const sat = street.kids.filter((k) => k.seat);
        if (sat.length === 2) return sat.forEach((k) => up(k, t));
        const seats = [play.art.pt('bench', 'seat-l') || [-22, -21], play.art.pt('bench', 'seat-r') || [22, -21]];
        street.kids.forEach((k, i) => {
          if (k.home || k.away || k.treat) return;
          send(k, p.x + seats[i][0], t, (T) => {
            k.seat = { up: -seats[i][1] };
            k.y = this.y + 0.5;
            k.lift = k.seat.up;
            k.x = p.x + seats[i][0];
            k.play(['sit'], T, 1e6, { way: i ? -1 : 1 });
            play.noise('creak', p.x, { m: i, v: 0.6 });
            if (i) play.tell('bench', 6);
            if (i) play.in(2.5, () => pigeons.come(play.clock()));
          });
        });
      }
    });
    // A girl gets up again, wherever she was sitting or lying.
    function up(k, t) {
      if (!k.seat && !k.act && !k.away) return;
      k.seat = null;
      k.lift = k.tilt = 0;
      k.act = null;
      k.wait = t + 0.1;
      k.y = play.L.road + (k.off < 0 ? 0 : 5);
      k.away = false;
      k.goal = street.mid + k.off;
      k.then = null;
    }
    // Go there, and then do something.
    function send(k, x, t, then) {
      if (k.seat) up(k, t);
      k.act = null;
      k.away = true;
      k.wait = 0;
      k.goal = x;
      k.pace = clamp(abs(x - k.x) / 2.6, 60, 210);
      k.then = then;
    }
    street.unseat = (t) => street.kids.forEach((k) => !k.treat && (k.seat || k.away) && up(k, t));
    street.arrive = (t) => {
      for (const k of street.kids)
        if (k.then && abs(k.goal - k.x) <= 3) {
          const f = k.then;
          k.then = null;
          k.pace = 0;
          f(t);
        }
    };
    add.send = send;
    add.up = up;

    /* ---------- pigeons, who think the bench is theirs ---------- */

    const pigeons = (add.pigeons = {
      flock: [],
      come(t) {
        const live = this.flock.filter((p) => !p.gone);
        if (live.length > 3 || !play.art.has('pigeon-sit', 3)) return;
        this.flock = live;
        const b = play.L.at.bench,
          n = 2 + floor(random() * 2);
        for (let i = 0; i < n; i++) this.flock.push(this.one(b.x + pick([-38, -20, 0, 20, 38]) + between(-5, 5), random() < 0.45 ? b.y - 41 : b.y + between(12, 30), t + i * 0.3));
      },
      one(x, y, t) {
        const from = [x + between(-300, 300), y - 420];
        return play.enter({
          kind: 'pigeon',
          x: from[0],
          y: y + 1,
          at: y,
          t,
          d: 1.7,
          from,
          to: [x, y],
          k: random() * 9,
          way: random() < 0.5 ? 1 : -1,
          step(T) {
            if (this.gone) return T - this.gone < 2.2;
            if (T - this.t > 40) this.leave(T);
            return true;
          },
          leave(T) {
            if (this.gone) return;
            this.gone = T;
            this.from = [this.x, this.at];
            this.to = [this.x + between(-380, 380), this.at - 560];
          },
          draw(g, art, T) {
            const u = this.gone ? clamp((T - this.gone) / 2, 0, 1) : clamp((T - this.t) / this.d, 0, 1),
              K = 1.25 * stage.big;
            if (T < this.t) return;
            if (u < 1) {
              const e = this.gone ? u * u : 1 - (1 - u) * (1 - u);
              this.x = lerp(this.from[0], this.to[0], e);
              const Y = lerp(this.from[1], this.to[1], e);
              art.draw('pigeon-fly-' + (floor(T * 13 + this.k) & 1), this.x, Y, { sx: (sign(this.to[0] - this.from[0]) || 1) * K, sy: K, tint: [1.2, 1.2, 1.2] });
              return;
            }
            const q = (T * 0.6 + this.k) % 3,
              p = T - (this.coo || -9) < 1.2 ? 'pigeon-coo' : q < 1.1 && floor(T * 6) & 1 ? 'pigeon-peck' : 'pigeon-sit';
            if (this.at > play.L.GY + 15) QH.shadow(g, this.x, this.at, 7 * K, 0.4, stage.dawn);
            art.draw(p, this.x, this.at, { sx: this.way * K, sy: K, tint: [1.2, 1.2, 1.2] });
          },
          over(X, Y) {
            return !this.gone && hypot(X - this.x, Y - this.at + 11) < 20;
          },
          tap(T) {
            if (play.talk('pigeon', this.x, this.at - 12, 8)) return;
            this.coo = T;
            play.noise('coo', this.x);
            if (random() < 0.5)
              play.in(0.7, (Z) => {
                for (const p of pigeons.flock) p.leave(Z + random() * 0.2);
                play.noise('flap', this.x, { m: 1 });
                play.noise('flap', this.x, { m: 0, in: 0.15 });
              });
          }
        });
      },
      scare(t) {
        for (const p of this.flock) p.leave(t);
      }
    });

    /* ---------- the tree ---------- */

    const DECO = ['red', 'gold', 'heart', 'blue', 'cane', 'star', 'pink', 'bell', 'gold', 'candle', 'red', 'bird', 'blue', 'heart', 'cane', 'candle'];
    add.tree = play.stand({
      kind: 'tree',
      n: 0,
      hung: [],
      star: 0,
      mode: 0,
      hit: -9,
      get y() {
        return play.L.at.tree.y;
      },
      get full() {
        return this.n >= DECO.length + 1;
      },
      step(t) {
        if (stage.lamp.tree) stage.lamp.tree.want = this.full ? 0.75 + 0.25 * sin(t * 3) : min(0.5, this.n * 0.03);
      },
      draw(g, art, t) {
        const p = play.L.at.tree,
          w = wob(t - this.hit, 11, 1.9),
          r = 0.045 * w,
          at = (q) => [p.x + q[0] * cos(r) - q[1] * sin(r), p.y + q[0] * sin(r) + q[1] * cos(r)];
        QH.shadow(g, p.x, p.y, 34, 0.6, stage.dawn);
        art.draw('tree', p.x, p.y, { rot: r });
        // fairy lights
        const on = this.full ? 1 : this.n / 17,
          beat = floor(t / (BEAT / 2)),
          dark = 1 - 0.7 * stage.dawn;
        if (this.n > 0)
          for (let i = 0; i < 24; i++) {
            const q = art.pt('tree', 'l' + i);
            if (!q || i / 24 > on) continue;
            const [x, y] = at(q),
              c = this.mode === 1 ? INKS[0] : INKS[(i + (this.mode === 2 ? beat : 0)) % 6],
              v = (this.mode === 3 ? ((i + beat) % 3 ? 0.25 : 1.2) : 0.65 + 0.35 * sin(t * 2.4 + i * 1.7)) * dark;
            g.glow(x, y, 9, c, 0.5 * v);
            g.glow(x, y, 2.6, [c[0] * 1.8, c[1] * 1.8, c[2] * 1.8], v, 1);
          }
        this.hung.forEach((d, i) => {
          const q = art.pt('tree', 'b' + i);
          if (!q) return;
          const [x, y] = at(q),
            a = t - d.t,
            fall = a < 0.35 ? (1 - a / 0.35) * -46 : 0,
            s = min(1, a * 5);
          art.draw('deco-' + DECO[i], x, y + fall, { rot: 0.5 * wob(t - d.hit, 9, 1.4) - r * 2 + 0.05 * sin(t * 1.4 + i), sx: s, sy: s, tint: [1.15, 1.15, 1.15] });
          if (DECO[i] === 'candle') g.glow(x, y - 3, 13, [1.5, 0.85, 0.3], 0.5 * dark * (0.8 + 0.2 * sin(t * 13 + i * 3)));
        });
        if (this.star) {
          const q = at(art.pt('tree', 'top') || [0, -150]),
            a = t - this.star,
            s = a < 0.5 ? ease(a / 0.5) * (1 + 0.5 * sin((a / 0.5) * PI)) : 1 + 0.05 * sin(t * 4);
          g.glow(q[0], q[1] - 11, 46, INKS[0], 0.4 * dark);
          art.draw('tree-star', q[0], q[1], { rot: r + 0.06 * sin(t * 1.7), sx: s, sy: s, tint: [1.5, 1.4, 1.1] });
          bits(g, 'spark', q[0], q[1] - 11, 44, 44, INKS[0], 0.5 * dark * (0.7 + 0.3 * sin(t * 5)), { rot: t * 0.4, add: 1 });
        }
      },
      over(x, y) {
        const p = play.L.at.tree,
          v = (p.y - y) / 152;
        return v > -0.03 && v < 1.12 && abs(x - p.x) < 12 + 38 * (1 - v);
      },
      tap(t, x, y) {
        const p = play.L.at.tree;
        this.hit = t;
        // something that already hangs there?
        let best = -1,
          m = 12;
        this.hung.forEach((d, i) => {
          const q = play.art.pt('tree', 'b' + i);
          const e = q ? hypot(p.x + q[0] - x, p.y + q[1] + 5 - y) : 99;
          if (e < m) (m = e), (best = i);
        });
        if (best >= 0 && this.full) {
          this.hung[best].hit = t;
          play.note('glock', x, 74, best);
          play.sparks(x, y, 4, INKS[best % 6], 35);
          return;
        }
        if (this.n < DECO.length) {
          const i = this.n++;
          this.hung.push({ t, hit: t + 0.3 });
          play.note('glock', p.x, 70, i, { in: 0.3 });
          play.noise('pop', p.x, { m: i % 6, v: 0.7 });
          const q = play.art.pt('tree', 'b' + i);
          if (q) play.in(0.33, () => play.sparks(p.x + q[0], p.y + q[1] + 4, 6, INKS[i % 6], 45));
          if (i === 0) play.tell('tree', 5);
        } else if (!this.star) {
          this.n++;
          this.star = t;
          this.mode = 0;
          play.noise('tada', p.x);
          play.noise('sparkle', p.x, { in: 0.3 });
          play.sparks(p.x, p.y - 160, 26, INKS[0], 130);
          play.tell('treed', 6, 0);
          play.in(0.4, () => street.kids.forEach((k) => cheer(k)));
        } else {
          this.mode = (this.mode + 1) % 4;
          for (const d of this.hung) d.hit = t + random() * 0.25;
          play.noise('jingle', p.x, { m: this.mode % 3 });
          for (let i = 0; i < 5; i++) play.note('glock', p.x, 74, i * 2 + this.mode, { in: i * QH.SIX, v: 0.7 });
          play.lumps(p.x, p.y - 100, 2, 26, p.y);
        }
      },
      gust(t) {
        this.hit = t;
        for (const d of this.hung) d.hit = t + random() * 0.3;
      }
    });

    /* ---------- the snowman ---------- */

    const man = (add.snowman = play.stand({
      kind: 'snowman',
      hit: -9,
      hat: -9,
      nose: 1,
      off: null, // where his head is, when it is not on his neck
      spin: -9,
      dance: 0,
      face: 'smile',
      until: 0,
      taps: 0,
      cap: 0,
      get y() {
        return play.L.at.snowman.y;
      },
      plant() {
        this.off = null;
      },
      step(t, dt) {
        const o = this.off;
        if (o) {
          if (o.back) {
            if (t - o.back > 0.6) this.off = null;
          } else {
            o.vy += 520 * dt;
            o.x += o.vx * dt;
            o.y += o.vy * dt;
            o.a += (o.vx / 13) * dt;
            if (o.y > 0) {
              o.y = 0;
              if (abs(o.vy) > 60) play.noise('thud', this.X, { v: min(0.7, abs(o.vy) / 400) });
              o.vy *= -0.42;
              o.vx *= 0.7;
              if (abs(o.vy) < 26) o.vy = 0;
            }
            o.vx *= exp(-dt * 0.9);
            if (t - o.t > 16) this.mend(t);
          }
        }
        if (this.nose === 0 && t > this.grow) {
          this.nose = 1;
          this.noseAt = t;
          play.noise('pop', this.X, { m: 3 });
        }
      },
      get X() {
        return play.L.at.snowman.x;
      },
      mend(t) {
        if (!this.off || this.off.back) return;
        this.off.back = t;
        play.noise('slide', this.X, { m: 0, v: 0.7 });
        play.in(0.6, () => {
          play.noise('pop', this.X, { m: 2 });
          this.hit = play.clock();
        });
      },
      behead(t, way) {
        if (this.off) return;
        this.off = { x: 0, y: -56, vx: (way || 1) * between(60, 110), vy: -170, a: 0, t };
        play.noise('pop', this.X, { m: 0 });
        play.noise('boing', this.X, { m: 1, in: 0.05 });
        street.crumbs(this.X, this.y - 52, t, 12);
        play.tell('head', 6, 25);
      },
      draw(g, art, t) {
        // by day: nothing but a puddle, or up in the air
        const m = this.melted(t),
          z = this.airborne(t);
        if (m > 0 || z > 0) {
          const X = this.X,
            y = this.y,
            wet = ease(clamp((m - 0.35) / 0.65, 0, 1));
          if (wet > 0) art.draw('ice', X, y + 1, { sx: 1.05 * wet, sy: 1.25 * wet, a: wet });
          g.push();
          g.move(X, y);
          g.scale(1 + 0.6 * m, 1 - 0.93 * m);
          g.move(-X + (z ? 14 * sin(t * 2.1) : 0), -y - z);
          this.paint(g, art, t, z, m);
          g.pop();
          if (m > 0) this.leftovers(art, t, m);
        } else this.paint(g, art, t, z);
      },
      // What does not melt goes down with him, and floats.
      leftovers(art, t, m) {
        const X = this.X,
          y = this.y,
          q = m > 0.98 ? 1 : 0,
          at = (n, x0, y0, r0, x1, y1, r1, i, o) => {
            if (!art.at[n]) return;
            const e = ease(clamp(m * 1.15 - i * 0.03, 0, 1));
            art.draw(n, X + lerp(x0, x1, e), y + lerp(y0, y1, m) + q * 1.3 * sin(t * 2.6 + i * 1.9), { rot: lerp(r0, r1, e) + q * 0.06 * sin(t * 2.1 + i * 2.3), ...(o || {}) });
          };
        at('parasol', 21, -36, 0.1, 30, -31, 0.42, 0, { sx: 1.55, sy: 1.55 });
        at('snowman-arm-l', -13.5, -49, 0.1, -25, -3, -0.55, 1);
        at('snowman-arm-r', 13.5, -49, -0.1, 27, -2, 0.75, 2);
        at('snowman-hat', -1, -75, -0.12, -11, -6, -0.3, 3);
        if (this.cap) at('moon-cap', 2, -62, 0.1, -8, -20, -0.2, 3, { sx: 0.36, sy: 0.36 });
        at('snowman-nose', 0, -66, 0, 17, -4, -0.7, 4);
        at('shades', 0, -69.5, 0, 9, -9, 0.1, 5, { sx: 0.95, sy: 0.95 });
      },
      // How much of him has melted, 0 … 1.
      melted(t) {
        const u = t - (this.melt || -99);
        return u < 0 || u > 5 ? 0 : u < 2.6 ? ease(u / 2.6) : u < 4 ? 1 : 1 - clamp(u - 4, 0, 0.22) / 0.22;
      },
      // How high his parasol has taken him.
      airborne(t) {
        const u = t - (this.flight || -99);
        return u < 0 || u > 6.5 ? 0 : 250 * sin((PI * u) / 6.5) ** 1.4;
      },
      // (m: how much of him is water. Then his things are drawn elsewhere)
      paint(g, art, t, z, m) {
        const x = this.X,
          y = this.y,
          w = wob(t - this.hit, 15, 3),
          jig = t < this.dance ? 1 : 0,
          b = (t / BEAT) * PI,
          sway = jig * 0.09 * sin(b) + 0.06 * w,
          squash = 1 + 0.05 * w + jig * 0.05 * abs(sin(b)),
          put = (n, dx, dy, r, o) => {
            // bend a little more the higher up it is
            const q = sway * (dy / -40);
            art.draw(n, x + dx * cos(q) - dy * sin(q) * 0.6, y + dy * squash, { rot: (r || 0) + sway * (dy / -46), ...(o || {}) });
          };
        QH.shadow(g, x, y + z, 34, 0.6 * clamp(1 - z / 200, 0.2, 1), stage.dawn);
        const c = this.cool ? ease(clamp((t - this.cool) / 0.5, 0, 1)) : 0;
        // (his umbrella for the sun)
        if (c > 0 && !m) art.draw('parasol', x + 21, y - 10 - 26 * c + (z ? 0 : 1.5 * sin(t * 1.1)), { sx: 1.55 * c, sy: 1.55 * c, rot: 0.1 + sway + (z ? 0.12 * sin(t * 2.1) : 0) });
        put('snowman-base', 0, 0, 0, { sy: 2 - squash });
        const wave = t - (this.wave || -9) < 2 ? 0.5 + 0.4 * sin(t * 12) : jig * 0.45 * sin(b);
        if (!m) put('snowman-arm-l', -13.5, -49, 0.1 - wave * jig);
        put('snowman-mid', 0, -30.5);
        if (!m) put('snowman-arm-r', 13.5, -49, -0.1 - wave);
        const o = this.off;
        let hx = 0,
          hy = -56,
          a = 0;
        if (o) {
          const u = o.back ? ease(clamp((t - o.back) / 0.55, 0, 1)) : 0;
          hx = lerp(o.x, 0, u);
          hy = lerp(min(-9, o.y - 9), -56, u) - sin(u * PI) * 60;
          a = lerp(o.a, round(o.a / (PI * 2)) * PI * 2, u);
        } else {
          put('snowman-scarf', 0, -56);
          const s = t - this.spin;
          if (s >= 0 && s < 1.2) a = ease(s / 1.2) * PI * 2;
        }
        // head, with everything that is on it, turned round its own middle
        const q = o ? 0 : sway,
          cx = x + hx + (o ? 0 : 66 * sin(q) * 0.6),
          cy = y + (o ? hy : -66 * squash),
          on = (n, dx, dy, r) => {
            const A = a + q * 1.4,
              c = cos(A),
              s = sin(A);
            art.draw(n, cx + dx * c - dy * s, cy + dx * s + dy * c, { rot: A + (r || 0) });
          };
        const f = o && !o.back ? 'wide' : t < this.until ? this.face : jig ? 'happy' : t % 6 < 0.15 ? 'happy' : this.glance(t);
        art.at['snowman-head-' + f] ? on('snowman-head-' + f, 0, 10) : on('snowman-head-smile', 0, 10);
        if (m) return;
        if (this.nose) {
          const n = t - (this.noseAt || -9),
            s = n < 0.4 ? ease(n / 0.4) : 1;
          const A = a + q * 1.4,
            c = cos(A),
            z = sin(A);
          art.draw('snowman-nose', cx - 0.2 * c * z, cy, { rot: A, sx: s, sy: s });
        }
        const H = t - this.hat,
          hop = H >= 0 && H < 0.7 ? sin((H / 0.7) * PI) * 34 : 0;
        if (this.cap) {
          const n = ease(min(1, (t - this.cap) / 0.9));
          on('snowman-hat', -1, -9 - hop, -0.12);
          art.draw('moon-cap', cx + 2, lerp(-300, cy + 4 - hop, n), { rot: 0.1 + q, sx: 0.36, sy: 0.36 });
        } else on('snowman-hat', -1, -9 - hop, -0.12 + (H < 0.7 && H > 0 ? H * 9 : 0));
        if (c > 0) {
          const A = a + q * 1.4,
            down = 40 * (1 - c);
          art.draw('shades', cx + 3 * sin(A), cy - 3.5 - down, { rot: A, sx: 0.95, sy: 0.95, a: c });
        }
      },
      glance(t) {
        const k = street.kids[0].x + street.kids[1].x;
        return floor(t / 3) % 3 === 0 ? (k / 2 < this.X ? 'left' : 'right') : 'smile';
      },
      over(x, y) {
        if (this.off && !this.off.back && hypot(x - this.X - this.off.x, y - this.y - this.off.y + 9) < 20) return true;
        return abs(x - this.X) < 30 && y < this.y + 8 && y > this.y - 98;
      },
      tap(t, x, y) {
        if (this.melted(t) || this.airborne(t)) return play.noise('squeak', this.X, { m: 0 });
        this.hit = t;
        if (this.off) return this.mend(t);
        // by day he knows two more tricks
        if (this.cool) {
          const n = (this.sunny = (this.sunny || 0) + 1);
          if (n % 3 === 1) {
            this.melt = t;
            play.noise('slurp', this.X, { m: 1 });
            play.noise('drip', this.X, { m: 75, in: 1.2 });
            play.noise('drip', this.X, { m: 70, in: 1.9 });
            play.noise('boing', this.X, { m: 1, in: 4 });
            play.in(4, (T) => (this.hit = T));
            return play.tell('melt', 5, 20);
          }
          if (n % 3 === 2) {
            this.flight = t;
            play.noise('fwoosh', this.X, { v: 0.6 });
            play.noise('whoo', this.X, { in: 0.2, v: 0.7 });
            play.noise('thud', this.X, { in: 6.45 });
            play.in(6.5, (T) => ((this.hit = T), street.crumbs(this.X, this.y, T, 18, 60)));
            for (const q of street.kids) if (!q.busy) q.play(['point'], t + 0.4, 2.6, { way: this.X > q.x ? 1 : -1 });
            return play.tell('float', 5, 20);
          }
        }
        const k = this.taps++ % 5;
        play.tell('snowman', 6, 90);
        if (k === 0) {
          this.hat = t;
          this.face = 'up';
          this.until = t + 0.8;
          play.noise('boing', this.X, { m: 2 });
        } else if (k === 1) {
          this.dance = t + 8 * BEAT;
          for (let i = 0; i < 8; i++) play.note('toot', this.X, 40, i % 2 ? 2 : 0, { at: (floor(t / BEAT) + 1 + i) * BEAT, v: 0.7 });
          play.noise('drum', this.X, { m: 0, at: (floor(t / BEAT) + 1) * BEAT });
          street.kids.forEach((q) => dance(q, 8));
        } else if (k === 2) {
          // somebody throws one, and hits
          const a = street.thrower(this.X, t),
            b = a.hand(play.art),
            T = t + 0.5;
          street.unseat(t);
          a.side = this.X >= a.x ? 1 : -1;
          a.thrown = t;
          street.lob(b, [this.X, this.y - 62], t + 0.12, T, (u) => {
            play.noise('splat', this.X);
            this.behead(u, a.side);
          });
          play.noise('whoosh', a.x, { in: 0.07 });
        } else if (k === 3) {
          this.spin = t;
          play.noise('ratchet', this.X);
          play.noise('boing', this.X, { m: 3, in: 1.1 });
        } else {
          this.wave = t;
          this.face = 'happy';
          this.until = t + 2;
          play.noise('honk', this.X, { m: 1 });
          play.float('heart', this.X, this.y - 80, INKS[1], 4);
        }
        void x;
        void y;
      },
      gust(t, way) {
        this.hat = t;
        if (random() < 0.4) this.behead(t, way);
      }
    }));

    /* ---------- the sledge ---------- */

    // Once round the world: out on the right, in again on the left, over a hump and home.
    // One of you, then the other, then both.
    add.sled = play.stand({
      kind: 'sled',
      x: null,
      v: 0,
      z: 0, // how high above the snow
      vz: 0,
      state: 0, // 0 waits, 1 waiting for somebody, 2 under way
      on: [], // who sits on it, whoever is in front first
      turn: 0,
      hump: -99,
      get home() {
        return play.L.at.sled;
      },
      get y() {
        return this.home.y;
      },
      get tilt() {
        const k = clamp(this.v / 500, 0, 1),
          t = play.clock();
        return -0.03 * k + 0.02 * sin(t * 30) * k + 0.05 * wob(t - (this.hit || -9), 16, 4) - 0.24 * clamp(this.vz / 230, -0.8, 1);
      },
      has(k) {
        return this.on.includes(k);
      },
      plant() {
        this.x = null;
        this.state = this.v = this.z = this.vz = 0;
        this.on = [];
      },
      step(t, dt) {
        if (this.x === null) this.x = this.home.x;
        if (this.state !== 2) return;
        const b = stage.box,
          lo = min(b.x0, 0) - 90,
          hi = max(b.x1, play.L.W) + 90;
        // (somebody may have been called away)
        this.on = this.on.filter((k) => k.seat && !k.home);
        if (this.lap === 0) {
          this.v = min(620, this.v + 420 * dt);
          if (this.x > hi) {
            this.x = lo;
            this.lap = 1;
            play.noise('hey', 0, { v: 0.8 });
          }
        } else {
          const left = this.home.x - this.x;
          this.v = min(this.v, max(14, left * 1.9));
          if (!this.flown && this.x > this.humpX - 14) {
            this.flown = true;
            this.vz = 225;
            play.noise('whoosh', this.x, { v: 0.8 });
            play.noise('boing', this.x, { m: 2, v: 0.6 });
            street.crumbs(this.x, this.y - 8, t, 12, 60);
            if (this.on.length && add.cry) add.cry('WHEEE!', 'JUHUUU!', this.x + 60, this.y - 120 * stage.big, 21);
          }
          if (left < 2) {
            this.x = this.home.x;
            this.state = this.v = this.z = this.vz = 0;
            this.on.splice(0).forEach((k, i) => {
              up(k, t);
              k.x = this.x + 18 - i * 40;
              cheer(k);
            });
            return;
          }
        }
        this.x += this.v * dt;
        if (this.z > 0 || this.vz > 0) {
          this.vz -= 580 * dt;
          this.z += this.vz * dt;
          if (this.z <= 0) {
            this.z = this.vz = 0;
            this.hit = t;
            play.noise('whump', this.x, { v: 0.7 });
            street.crumbs(this.x, this.y, t, 24, 80, 170);
            play.puff(this.x, this.y - 4, 5, 'front', 0.9);
            this.on.forEach((k, i) => play.noise('giggle', this.x, { m: k.off < 0 ? 0 : 1, in: 0.15 + i * 0.2 }));
          }
        }
        this.carry();
        this.dust = (this.dust || 0) + this.v * dt;
        if (this.dust > 22 && this.z === 0) {
          this.dust = 0;
          street.crumbs(this.x - 26, this.y, t, 3, 26, 60);
          street.dent(this.x - 20, this.y + 1, 5, t);
        }
      },
      // Whoever sits on it goes where it goes.
      carry() {
        const s = play.art.pt('sled', 'seat') || [0, -16],
          r = this.state === 2 ? this.tilt : 0,
          n = this.on.length;
        this.on.forEach((k, i) => {
          const x = (s[0] + (n > 1 ? (i ? -14 : 11) : 0)) * stage.big,
            y = s[1] * stage.big;
          k.x = k.goal = this.x + x * cos(r) - y * sin(r);
          k.y = this.y + 0.6 - i * 0.1;
          k.lift = this.z - (x * sin(r) + y * cos(r));
          k.tilt = r;
        });
      },
      draw(g, art, t) {
        const x = this.x === null ? this.home.x : this.x,
          k = clamp(this.v / 500, 0, 1);
        // the hump comes when it is needed
        const h = clamp((t - this.hump) / 0.6, 0, 1) * clamp((this.hump + 12 - t) / 0.6, 0, 1);
        if (h > 0) art.draw('mound-1', this.humpX, this.y + 5, { sx: 1.35 * stage.big, sy: 1.1 * stage.big * ease(h) });
        QH.shadow(g, x, this.y, 32, 0.5 * clamp(1 - this.z / 110, 0.25, 1), stage.dawn);
        art.draw('sled', x, this.y - this.z - (this.z ? 0 : abs(sin(t * 17)) * 3 * k), { rot: this.tilt, sx: stage.big, sy: stage.big });
      },
      over(x, y) {
        return this.state !== 2 ? abs(x - this.home.x) < 34 && y < this.y + 6 && y > this.y - 24 : abs(x - this.x) < 44 && y < this.y - this.z + 8 && y > this.y - this.z - 92;
      },
      tap(t) {
        this.hit = t;
        if (this.state === 2) {
          // faster! and up
          this.v = min(760, this.v + 140);
          if (this.z === 0) this.vz = 150;
          play.noise('hey', this.x);
          play.noise('boing', this.x, { m: 3, v: 0.5 });
          return;
        }
        play.noise('tick', this.x, { m: 1 });
        if (this.state === 1 || play.phase() === 'dawn') return;
        const near = street.kids.filter((q) => !q.home && !q.gone && !q.treat).sort((a, b) => abs(a.x - this.x) - abs(b.x - this.x));
        if (!near.length) return;
        this.state = 1;
        const n = this.turn++ % 3,
          team = n === 2 ? near : [(n === 1 && near.find((q) => q !== this.last)) || near[0]];
        this.last = team[0];
        this.on = [];
        team.forEach((k, i) =>
          send(k, this.home.x + (team.length > 1 ? (i ? -16 : 12) : 0), t, (T) => {
            if (this.state !== 1) return up(k, T);
            k.seat = { up: 16 };
            k.play([play.art.has('ada-ride', 2) ? 'ride' : 'sit'], T, 1e6, { way: 1 });
            this.on.push(k);
            this.on.sort((a, b) => team.indexOf(a) - team.indexOf(b));
            this.hit = T;
            this.carry();
            play.noise('creak', this.x, { m: 1, v: 0.5 });
            if (this.on.length === team.length) this.go(0.45);
          })
        );
        // somebody never came: never mind
        play.in(7, () => this.state === 1 && this.go(0));
      },
      go(secs) {
        play.in(secs, (t) => {
          if (this.state !== 1) return;
          this.on = this.on.filter((k) => k.seat && !k.home);
          if (!this.on.length) return void (this.state = 0);
          this.state = 2;
          this.lap = 0;
          this.v = 60;
          this.flown = false;
          this.hump = t + 1.2;
          this.humpX = this.home.x - min(320, this.home.x * 0.56);
          play.noise('skid', this.x);
          this.on.forEach((k, i) => play.noise('giggle', this.x, { m: k.off < 0 ? 0 : 1, in: 0.3 + i * 0.25 }));
          play.tell(this.on.length > 1 ? 'sleds' : 'sled', 4, 60);
        });
      },
      gust() {
        this.hit = play.clock();
      }
    });

    /* ---------- somebody lives under the snow ---------- */

    const SPOTS = { wide: [[150, 46], [262, 82], [352, 40], [655, 84], [838, 78], [1180, 84]], tall: [[110, 50], [206, 88], [560, 92], [690, 96], [800, 74]] };
    add.mounds = [];
    for (let i = 0; i < 6; i++)
      add.mounds.push(
        play.stand({
          kind: 'mound',
          i,
          t0: -99,
          who: 'rabbit',
          x: 0,
          y: 0,
          plant(L) {
            const s = SPOTS[L.kind][i];
            this.none = !s;
            if (s) (this.x = s[0]), (this.y = L.GY + s[1]);
          },
          draw(g, art, t) {
            if (this.none) return;
            const a = t - this.t0,
              { x, y } = this,
              B = 1.12 * stage.big,
              tw = t - (this.twitch || -9);
            if (a > 5.4 || a < 0) {
              art.draw('mound-' + (i % 3), x + (tw < 0.6 ? sin(tw * 50) * 1.2 : 0), y, { sx: B, sy: B });
              return;
            }
            if (a < 0.22) {
              art.draw('mound-burst-' + (a < 0.1 ? 0 : 1), x, y, { sx: B, sy: B });
              return;
            }
            const u = a < 0.5 ? ease((a - 0.22) / 0.28) : a > 4.8 ? 1 - ease((a - 4.8) / 0.6) : 1,
              w = this.who;
            if (w === 'rabbit') {
              const p = u < 0.4 ? 'rabbit-ears' : u < 0.9 ? 'rabbit-peek' : a > 1.4 && a < 4 && floor(a * 3.4) & 1 ? 'rabbit-wave' : 'rabbit-up';
              art.draw(p, x, y + (a < 0.5 ? (1 - u) * 6 : 0), { sx: B, sy: B * (1 + 0.06 * wob(a, 16, 3)) });
            } else if (w === 'hedgehog') art.draw('hedgehog-peek', x, y - u * 3, { sx: u * B, sy: u * B, rot: 0.1 * sin(t * 9) });
            else if (w === 'dog') art.draw(floor(a * 4) & 1 ? 'dach-bark' : 'dach-front-0', x, y, { sx: u * B, sy: u * B });
            else art.draw('snowman-head-' + (floor(a * 2) & 1 ? 'happy' : 'smile'), x, y + 4, { sx: u * B, sy: u * B });
            // the snow it came out of lies in front
            for (let k = 0; k < 4; k++) g.blot(x + (k * 12 - 18) * B, y + 1 + (k % 2) * 2, 9 * B, 4.5 * B, [0.72, 0.78, 0.95].map((v, j) => v * stage.light.at(x, y)[j]), 0.95);
          },
          over(X, Y) {
            return !this.none && abs(X - this.x) < 28 * stage.big && Y < this.y + 8 && Y > this.y - (play.last - this.t0 < 5 ? 40 : 19) * stage.big;
          },
          twitch_(t) {
            this.twitch = t;
          },
          tap(t) {
            const a = t - this.t0;
            if (a > 0.3 && a < 5) {
              if (this.who === 'rabbit' && play.talk('rabbit', this.x, this.y - 30, 6)) return;
              play.note('marimba', this.x, 60, i * 2 + 1);
              play.noise('squeak', this.x, { m: i % 4, in: 0.05 });
              play.float('heart', this.x, this.y - 30, INKS[1], 2);
              this.t0 = t - 1;
              return;
            }
            this.t0 = t;
            this.n = (this.n || 0) + 1;
            this.who = this.n % 3 === 2 ? 'hedgehog' : this.n % 7 === 6 ? 'head' : 'rabbit';
            play.noise('pop', this.x, { m: i });
            play.note('marimba', this.x, 60, i * 2, { in: 0.05 });
            street.crumbs(this.x, this.y - 4, t, 14, 70);
            play.tell(this.who === 'hedgehog' ? 'hedgehog' : 'rabbit', 5, 60);
          }
        })
      );

    /* ---------- icicles ---------- */

    add.ice = {
      kind: 'ice',
      l: [],
      plant(L) {
        const l = (this.l = []);
        const put = (x, y, len, low, n) => l.push({ x, y, k: len, low, n, hit: -9, hits: 0, gone: 0, born: -9 });
        // along the ledges, in the gaps between the windows
        const rows = [CH + CORN + 1];
        for (let r = 1; r < L.rows - 1; r++) rows.push((r + 1) * CH + CORN + 4);
        rows.push(L.GT + 5);
        rows.forEach((y, r) => {
          for (let k = 0; k <= L.cols; k++) {
            const m = SIDE + k * CW,
              n = k && k < L.cols ? 3 : 2;
            for (let i = 0; i < n; i++) {
              const x = m + (i - (n - 1) / 2) * 11 + (k ? 0 : 4) - (k === L.cols ? 6 : 0);
              if (r === rows.length - 1 && x > L.shop.x - 6 && x < L.shop.x + L.shop.w + 6) continue;
              if (abs(x - L.drain) < 7) continue;
              put(x, y, (h(k, r, i + 3) * 4) | 0, 74, k * 2 + i + (rows.length - 1 - r) * 2);
            }
          }
        });
        // along the baker's awning
        const a = L.shop,
          n = L.wide ? 13 : 11;
        for (let i = 0; i < n; i++) put(a.x + 4 + ((a.w - 8) * (i + 0.5)) / n, a.y + 53 + (i % 2) * 1.5, i % 3 === 1 ? 1 : 0, 74, i);
        // and under your own window
        for (let i = 0; i < 6; i++) put(L.home.x + 2 + i * 17.6, L.home.y + L.home.h + 9, [1, 0, 1, 0, 0, 1][i], 79, i);
      },
      draw(g, art, t) {
        for (const q of this.l) {
          // An icicle is made of drops, and a drop takes its time.
          if (q.gone) {
            if (t < q.gone + q.bare) continue;
            q.gone = 0;
            q.hits = 0;
            q.born = t;
          }
          const s = this.grown(q, t),
            a = t - q.hit;
          art.draw('icicle-' + q.k, q.x, q.y, { rot: 0.34 * wob(a, 21, 2.6), sx: 0.4 + 0.6 * s, sy: s, tint: [1.25, 1.25, 1.3] });
          if (a >= 0 && a < 0.6) bits(g, 'spark', q.x, q.y + 8 + q.k * 4, 30 * (1 - a), 30 * (1 - a), [0.9, 1.2, 1.6], 1 - a / 0.6, { rot: a * 3, add: 1 });
        }
      },
      grown(q, t) {
        return q.born > 0 ? ease(clamp((t - q.born) / 45, 0, 1)) : 1;
      },
      ding(q, t, v) {
        if (q.gone || t - q.hit < 0.12) return false;
        q.hit = t;
        q.hits++;
        // the short ones sing higher
        play.note('glock', q.x, q.low + (this.grown(q, t) < 0.5 ? 12 : 0), q.n, { v: v || 0.9 });
        if (q.hits > 5) {
          q.gone = t;
          q.bare = 35 + random() * 30;
          const len = 14 + q.k * 6;
          flock.add('front', { p: 'icicle-' + q.k, x: q.x, y: q.y, vy: 10, g: 520, t, d: 4, s: 1, rot: 0, spin: 0.4, floor: play.L.GY + 14, land: (T, X, Y) => this.smash(T, X, Y) });
          void len;
        }
        return true;
      },
      smash(t, x, y) {
        play.noise('clink', x, { m: floor(random() * 3), at: t });
        play.sparks(x, y - 4, 8, [0.9, 1.2, 1.6], 60);
      },
      find(x, y) {
        let best = null,
          m = 10;
        for (const q of this.l) {
          const len = 14 + q.k * 6;
          if (q.gone || y < q.y - 6 || y > q.y + len + 5) continue;
          const e = abs(q.x - x);
          if (e < m) (m = e), (best = q);
        }
        return best;
      },
      over(x, y) {
        return !!this.find(x, y);
      },
      tap(t, x, y) {
        const q = this.find(x, y);
        if (q) this.ding(q, t, 1);
      },
      strum(ax, ay, bx, by) {
        let any = false;
        const t = play.clock(),
          lo = min(ax, bx),
          hi = max(ax, bx);
        for (const q of this.l) {
          if (q.gone || q.x < lo || q.x > hi || hi - lo < 0.01) continue;
          const y = ay + ((by - ay) * (q.x - ax)) / (bx - ax || 1);
          if (y > q.y - 8 && y < q.y + 18 + q.k * 6) any = this.ding(q, t, 0.75) || any;
        }
        return any;
      },
      gust(t) {
        for (const q of this.l) if (!q.gone && random() < 0.4) play.in(random() * 0.6, (T) => !q.gone && ((q.hit = T), random() < 0.25 && play.note('glock', q.x, q.low, q.n, { v: 0.4 })));
        void t;
      }
    };
    play.wall.push(add.ice);

    /* ---------- the railings, which are a harp ---------- */

    add.rails = {
      kind: 'rail',
      l: [],
      plant(L) {
        this.l = [];
        L.balconies.forEach((id, b) => {
          const q = L.cells[id];
          for (let i = 0; i < 20; i++) this.l.push({ x: q.x - 9 + i * 9.8, y0: q.y + 100, y1: q.y + 131, n: i, low: b === 1 ? 56 : b === 2 ? 60 : 51, hit: -9 });
        });
      },
      draw(g, art, t) {
        for (const s of this.l) {
          const a = t - s.hit;
          if (a < 0 || a > 1.1) continue;
          const v = 1 - a / 1.1,
            w = sin(a * 70) * 2.2 * v,
            m = (s.y0 + s.y1) / 2;
          g.line(s.x, s.y0 + 2, s.x + w, m, 2.4, INKS[s.n % 6], 0.9 * v, 1);
          g.line(s.x + w, m, s.x, s.y1 - 4, 2.4, INKS[s.n % 6], 0.9 * v, 1);
        }
      },
      pluck(s, t, v) {
        if (t - s.hit < 0.1) return false;
        s.hit = t;
        play.note('harp', s.x, s.low, s.n, { v });
        return true;
      },
      over(x, y) {
        return this.l.some((s) => abs(s.x - x) < 5.2 && y > s.y1 - 13 && y < s.y1 + 6);
      },
      tap(t, x) {
        const l = this.l.filter((s) => abs(s.x - x) < 5.2);
        for (const s of l.slice(0, 1)) this.pluck(s, t, 0.9);
      },
      strum(ax, ay, bx, by) {
        const t = play.clock(),
          lo = min(ax, bx),
          hi = max(ax, bx);
        let any = false;
        if (hi - lo < 0.01) return false;
        for (const s of this.l) {
          if (s.x < lo || s.x > hi) continue;
          const y = ay + ((by - ay) * (s.x - ax)) / (bx - ax);
          if (y > s.y0 - 4 && y < s.y1 + 6) any = this.pluck(s, t, 0.8) || any;
        }
        return any;
      }
    };
    play.wall.push(add.rails);

    /* ---------- the sign on the roof ---------- */

    add.neon = {
      kind: 'neon',
      draw(g, art, t) {
        const { cam, sign, vw } = stage;
        if (cam.sy(sign.y0 + sign.h + 24) < 0 || cam.sx(sign.x0 - 24) > vw || cam.sx(sign.x0 + sign.w + 24) < 0) return;
        sign.draw(g, t, stage.dawn);
      },
      poke(i, t) {
        const s = stage.sign;
        if (i < 0 || t - s.poked[i] < 0.14) return false;
        s.poked[i] = t;
        stage.wallUntil = t + 1.6;
        const [a, w] = s.boxes[i];
        play.note('toypiano', a, 60, i, { v: 0.9 });
        stage.spot(a + w / 2, s.y0 + s.h / 2, 60, [1, 0.12, 0.08], 0.6);
        return true;
      },
      over(x, y) {
        return stage.sign.over(x, y) >= 0;
      },
      tap(t, x, y) {
        this.poke(stage.sign.over(x, y), t);
        play.noise('tick', x, { m: 1, v: 0.5 });
      },
      strum(ax, ay, bx, by) {
        const s = stage.sign,
          t = play.clock();
        let any = false;
        s.boxes.forEach(([a, w], i) => {
          const m = a + w / 2;
          if (m < min(ax, bx) || m > max(ax, bx) || abs(ax - bx) < 0.01) return;
          const y = ay + ((by - ay) * (m - ax)) / (bx - ax);
          if (y > s.y0 - 10 && y < s.y0 + s.h + 8) any = this.poke(i, t) || any;
        });
        return any;
      },
      gust(t) {
        for (let i = 0; i < 10; i++) stage.sign.poked[i] = t + i * 0.05;
      }
    };
    play.wall.push(add.neon);

    /* ---------- chimneys: pan pipes, with smoke ---------- */

    add.pots = {
      kind: 'pot',
      l: [],
      next: 0,
      plant(L) {
        this.l = [];
        L.chimneys.forEach((c, j) => c.pots.forEach((x) => this.l.push({ x, y: c.y + 2, c: j, hit: -9 })));
        this.L = L;
      },
      step(t) {
        if (t < this.next || !this.l.length) return;
        this.next = t + 0.34;
        const o = pick(this.l);
        if (o.stuck) return;
        this.smoke(o, t, 0.6, stage.sky.stage.snow.gust);
      },
      smoke(o, t, k) {
        flock.add('sky', { p: 'puff-' + floor(random() * 3), x: o.x + between(-2, 2), y: o.y, vx: between(4, 15) + stage.snow.gust * 90 * (stage.snow.way || 1), vy: -between(18, 30) * (0.7 + k * 0.5), t, d: between(2.6, 4), s: 0.22 * k + 0.12, s1: 1.1 * k + 0.4, a: 0.5 * min(1, 0.5 + k * 0.5), rot: random() * 6, spin: between(-0.4, 0.4), fade: 1.4, pop: 0.3 });
      },
      find(x, y) {
        for (const o of this.l) if (abs(x - o.x) < 11 && y > o.y - 22 && y < o.y + 18) return o;
        const L = play.L,
          j = L.chimneys.findIndex((c) => x > c.x - 6 && x < c.x + c.w + 6 && y > c.y - 14 && y < -38);
        return j < 0 ? null : this.l.filter((o) => o.c === j).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
      },
      over(x, y) {
        return !!this.find(x, y);
      },
      tap(t, x, y) {
        const o = this.find(x, y);
        if (!o) return;
        o.hit = t;
        const i = this.l.indexOf(o);
        play.note('pan', o.x, 62, i * 2 - (i % 2));
        for (let k = 0; k < 5; k++) play.in(k * 0.07, (T) => this.smoke(o, T, 1.25));
        play.notes(o.x, o.y - 14, 1);
      },
      strum(ax, ay, bx, by) {
        let any = false;
        const t = play.clock();
        if (abs(ax - bx) < 0.01) return false;
        for (const o of this.l) {
          if (o.x < min(ax, bx) || o.x > max(ax, bx) || t - o.hit < 0.15) continue;
          const y = ay + ((by - ay) * (o.x - ax)) / (bx - ax);
          if (y > o.y - 24 && y < o.y + 20) {
            this.tap(t, o.x, o.y);
            any = true;
          }
        }
        return any;
      }
    };
    play.wall.push(add.pots);

    /* ---------- aerial and weathercock ---------- */

    add.aerial = {
      kind: 'aerial',
      hit: -9,
      back(g, art, t) {
        const p = play.L.aerial;
        art.draw('aerial', p.x, p.y - 18, { rot: 0.2 * wob(t - this.hit, 19, 1.7) + 0.01 * sin(t) });
      },
      over(x, y) {
        const p = play.L.aerial;
        return abs(x - p.x) < 26 && y < p.y - 30 && y > p.y - 84;
      },
      tap(t) {
        const p = play.L.aerial;
        this.hit = t;
        this.n = (this.n || 0) + 1;
        play.note('twang', p.x, 43, [0, 2, 1, 3, 4, 2][this.n % 6]);
        play.sparks(p.x, p.y - 70, 5, INKS[2], 40);
        if (this.n % 4 === 2) play.tell('aerial', 4);
      },
      gust(t) {
        this.hit = t;
      }
    };
    play.wall.push(add.aerial);
    add.cock = {
      kind: 'cock',
      a: 0.4,
      v: 0,
      step(t, dt) {
        this.a += this.v * dt;
        this.v *= exp(-dt / 1.6);
        this.v += (0.5 * sin(t * 0.23) + 2 * stage.snow.gust * (stage.snow.way || 1) - 0.0) * dt;
      },
      back(g, art) {
        const p = play.L.cock,
          y = p.y - 44,
          c = cos(this.a),
          k = max(0.12, abs(c));
        art.draw('cock-pole', p.x, y);
        art.draw(c > 0 ? 'cock' : 'cock-back', p.x, y, { sx: c > 0 ? k : k });
      },
      over(x, y) {
        const p = play.L.cock;
        return abs(x - p.x) < 20 && y < p.y - 32 && y > p.y - 80;
      },
      tap(t, x) {
        const p = play.L.cock;
        this.v += (x < p.x ? 1 : -1) * 15;
        this.n = (this.n || 0) + 1;
        play.noise('creak', p.x, { m: 2 });
        play.noise('honk', p.x, { m: this.n % 3, in: 0.12 });
        play.notes(p.x, p.y - 80, 1);
      },
      gust(t, way) {
        this.v += 12 * way;
      }
    };
    play.wall.push(add.cock);

    /* ---------- snow on the roof ---------- */

    add.roof = {
      kind: 'roof',
      bare: [],
      plant() {
        this.bare = [];
      },
      draw(g, art, t) {
        // where it has slid off, for a while
        for (let i = this.bare.length - 1; i >= 0; i--) {
          const b = this.bare[i],
            a = t - b.t;
          if (a > 24) {
            this.bare.splice(i, 1);
            continue;
          }
          const v = min(1, a * 4) * clamp((24 - a) / 6, 0, 1),
            l = stage.light.at(b.x, -30, true);
          for (let k = -2; k <= 2; k++) g.blot(b.x + k * 17, -33 + abs(k) * 2, 15, 7.5, [0.1 * l[0], 0.26 * l[1], 0.24 * l[2]], 0.9 * v);
        }
      },
      over(x, y) {
        return y > -62 && y < -22 && x > 18 && x < play.L.W - 18;
      },
      tap(t, x) {
        const L = play.L;
        x = clamp(x, 60, L.W - 60);
        this.bare.push({ x, t: t + 0.2 });
        play.noise('rumble', x);
        play.lumps(x, -26, 13, 44, L.GY + 22);
        play.in(1.62, () => {
          play.noise('whump', x);
          play.shake(5);
          play.puff(x, L.GY + 16, 7, 'front', 1.3);
          for (const k of street.kids) if (abs(k.x - x) < 62 && !k.home) bonk(k, play.clock());
          if (abs(man.X - x) < 60) man.hit = play.clock();
        });
        play.tell('roof', 3, 30);
      }
    };
    play.wall.push(add.roof);

    // The whole street is a snow globe, for anybody who picks it up and shakes it.
    add.globe = {
      last: -9,
      shake(t, way) {
        if (t - this.last < 2.6) return;
        this.last = t;
        const L = play.L;
        stage.snow.lift = 1;
        play.gust(way, 1.8);
        play.shake(9);
        play.noise('rumble', L.W / 2, { v: 0.7 });
        play.noise('jingle', L.W * 0.3, { m: 0, in: 0.08 });
        play.noise('jingle', L.W * 0.7, { m: 0, in: 0.3, v: 0.7 });
        for (let i = 0; i < 8; i++) play.note('glock', between(60, L.W - 60), 72, floor(random() * 10), { in: 0.1 + i * 0.13, v: 0.5 });
        for (const k of street.kids) if (!k.seat) add.bonk(k, t);
        play.tell('globe', 6, 20);
        play.told.roof = t;
        play.in(0.5, (T) => add.roof.tap(T, between(80, L.W - 80)));
      }
    };

    /* ---------- the drainpipe ---------- */

    add.drain = {
      kind: 'drain',
      t: -9,
      drop: null,
      draw(g, art, t) {
        const a = t - this.t,
          L = play.L;
        if (a < 0 || a > 1.5) return;
        // a bulge on its way down
        const u = a / 1.35,
          y = lerp(CH + 26, L.GY - 12, u * u);
        if (u < 1) {
          const l = stage.light.at(L.drain, y);
          g.blot(L.drain, y, 7.5, 11, [0.12 * l[0], 0.3 * l[1], 0.28 * l[2]], 1);
          g.blot(L.drain - 1.6, y - 2, 2.6, 5, [0.4 * l[0], 0.62 * l[1], 0.6 * l[2]], 0.8);
        }
      },
      over(x, y) {
        const L = play.L;
        return abs(x - L.drain) < 11 && y > CH + 12 && y < L.GY + 4;
      },
      tap(t) {
        const L = play.L;
        if (t - this.t < 1.4) return play.noise('clank', L.drain, { v: 0.6 });
        this.t = t;
        play.noise('clank', L.drain);
        for (let i = 1; i < 6; i++) play.noise('drop', L.drain, { m: i % 4, in: 1.35 * Math.sqrt(i / 6), v: 0.7 });
        play.in(1.38, (T) => {
          play.noise('pop', L.drain, { m: 1 });
          toy(pick(['duck', 'ball', 'orange', 'sock', 'boot', 'teddy', 'sweet', 'train', 'drum', 'robot']), L.drain - 6, L.GY - 6, T, { vx: -between(60, 130), vy: -120, y: L.GY + between(28, 74) });
          play.tell('pipe', 5);
        });
      }
    };
    play.wall.push(add.drain);

    /* ---------- toys ---------- */

    const TOY = {
      teddy: { tall: 24, r: 11, voice: ['giggle', 2] },
      jack: { tall: 30, r: 10, voice: ['boing', 3] },
      dancer: { tall: 26, r: 9, voice: ['sparkle', 0] },
      robot: { tall: 24, r: 9, voice: ['robot', 0] },
      train: { tall: 16, r: 15, voice: ['train', 0] },
      duck: { tall: 14, r: 9, voice: ['quack', 0] },
      drum: { tall: 15, r: 10, voice: ['drum', 0] },
      kite: { tall: 26, r: 12, voice: ['whizz', 0] },
      sock: { tall: 14, r: 8, voice: ['squish', 0] },
      boot: { tall: 16, r: 9, voice: ['squish', 0] },
      ball: { tall: 14, r: 8, voice: ['boing', 1], mid: true },
      orange: { tall: 11, r: 6, voice: ['pop', 2] },
      sweet: { tall: 9, r: 8, voice: ['paper', 0] },
      // (these only come out of the ice-cream van: daystreet.js)
      cone: { tall: 22, r: 8, voice: ['slurp', 0], pic: 'cone', size: 1.3, day: true },
      lolly: { tall: 16, r: 7, voice: ['slurp', 0], pic: 'lolly', size: 1.35, day: true },
      'balloon-red': { tall: 34, r: 12, voice: ['pop', 4], fly: true },
      'balloon-yellow': { tall: 34, r: 12, voice: ['pop', 5], fly: true },
      'balloon-blue': { tall: 34, r: 12, voice: ['pop', 3], fly: true }
    };
    // Something to play with, thrown into the street at (x, y), landing on the line `o.y`.
    function toy(kind, x, y, t, o) {
      const K = TOY[kind];
      if (K.fly) return balloon(kind, x, y, t);
      play.art.want('s-girlplay', 3);
      const all = street.actors.filter((a) => a.kind === 'toy' && !a.with);
      if (all.length > 9) all[0].end = t;
      return play.enter({
        kind: 'toy',
        toy: kind,
        x,
        y: o.y,
        z: max(0, o.y - y), // how high above its line
        vx: o.vx || 0,
        vz: -(o.vy || -80),
        a: 0,
        hit: -9,
        born: t,
        end: t + 90,
        go: 0,
        way: 1,
        k: random() * 7,
        with: null, // whoever is playing with it: treats.js
        step(T, dt) {
          if (this.eaten) return false;
          if (this.with && !this.with.loose) return true;
          this.vz -= 430 * dt;
          this.z += this.vz * dt;
          if (this.z < 0) {
            this.z = 0;
            if (this.vz < -70) play.noise(kind === 'ball' || kind === 'orange' ? 'boing' : 'thud', this.x, { m: 0, v: min(0.6, -this.vz / 420) });
            this.vz *= kind === 'ball' ? -0.72 : -0.36;
            if (abs(this.vz) < 34) this.vz = 0;
            this.vx *= kind === 'ball' || kind === 'orange' ? 0.86 : 0.55;
          }
          if (T < this.go) this.x += this.way * (kind === 'train' ? 62 : 22) * dt;
          this.x += this.vx * dt;
          if (this.z === 0) this.vx *= exp(-dt * (kind === 'ball' ? 0.7 : 2.4));
          this.a += (this.vx / K.r) * dt;
          const L = play.L;
          if (this.x < 14) (this.x = 14), (this.vx = abs(this.vx)), (this.way = 1);
          if (this.x > L.W - 14) (this.x = L.W - 14), (this.vx = -abs(this.vx)), (this.way = -1);
          return this.with || T < this.end;
        },
        draw(g, art, T) {
          if (this.with && !this.with.loose) return this.with.paint(g, art, T, this);
          // now and then it says: here I am
          const n = (T + this.k) % 6,
            here = n < 0.5 && !this.with && this.z === 0 && T - this.hit > 5 ? sin((n / 0.5) * PI) : 0;
          const s = min(1, (T - this.born) * 6) * (this.with ? 1 : clamp((this.end - T) * 2, 0, 1)) * (K.size || 1),
            u = T - this.hit,
            w = wob(u, 17, 3.4) + here * sin(n * 40) * 0.7,
            y = this.y - this.z;
          let p = K.pic || 'toy-' + kind,
            r = kind === 'orange' || kind === 'ball' ? this.a : K.pic ? 0.12 * w + (this.z > 0 ? this.a : 0.2 * sin(this.k)) : 0.12 * w,
            dy = 0;
          if (kind === 'teddy') p += '-' + (u < 2.4 ? floor(T * 4) & 1 : 0);
          else if (kind === 'jack') p += '-' + (u < 0.12 ? 1 : u < 3 ? 2 : 0);
          else if (kind === 'dancer') p += '-' + (u < 5 ? floor(T * 7) % 4 : 0);
          else if (kind === 'robot') p += '-' + (T < this.go ? floor(T * 5) & 1 : 0);
          else if (kind === 'ball') dy = -7;
          if (u < 0.5 && K.tall < 18) dy -= sin((u / 0.5) * PI) * 13;
          dy -= here * 8;
          if (here) bits(g, 'spark', this.x + K.r * 0.8, y + dy - K.tall, 17 * here, 17 * here, INKS[0], here, { rot: T * 2, add: 1 });
          QH.shadow(g, this.x, this.y, K.r * 1.15, 0.45 * clamp(1 - this.z / 90, 0.2, 1), stage.dawn);
          art.draw(p, this.x, y + dy, { rot: r, sx: s * this.way, sy: s * (1 + 0.1 * w) });
        },
        over(X, Y) {
          return !(this.with && !this.with.loose) && abs(X - this.x) < K.r + 7 && Y < this.y - this.z + 6 && Y > this.y - this.z - K.tall - 7;
        },
        tap(T) {
          const [v, m] = K.voice;
          play.noise(v, this.x, { m });
          if (this.with) return;
          this.hit = T;
          this.end = max(this.end, T + 45);
          // is there anybody who would like to have it?
          if (add.treat(this, T)) return;
          this.taps = (this.taps || 0) + 1;
          if (kind === 'ball' || kind === 'orange') {
            this.vz = 190;
            this.vx = between(-130, 130);
            play.noise('boing', this.x, { m: this.taps % 4 });
          } else if (kind === 'train' || kind === 'robot') {
            this.go = T + (kind === 'train' ? 5 : 4);
            this.way = this.x > play.L.W / 2 ? -1 : 1;
            if (kind === 'robot') play.noise('robot', this.x, { m: 1, in: 1.2 });
            else for (let i = 0; i < 8; i++) play.in(i * 0.5, () => play.puff(this.x + this.way * 8, this.y - 16, 1, 'front', 0.4));
          } else if (kind === 'dancer') {
            for (let i = 0; i < 12; i++) play.note('glock', this.x, 74, [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 3, 2][i], { at: (floor(T / QH.SIX) + 1 + i * 2) * QH.SIX, v: 0.6 });
          } else if (kind === 'drum') for (let i = 0; i < 6; i++) play.noise('drum', this.x, { m: i % 3, at: (floor(T / QH.SIX) + 1 + i) * QH.SIX, v: 0.8 });
          else if (kind === 'teddy') play.float('heart', this.x, this.y - 24, INKS[1], 3);
          else if (kind === 'kite') {
            this.vz = 260;
            this.vx = 90;
          } else if (kind === 'jack') play.sparks(this.x, this.y - 28, 8);
          else this.vz = 120;
        }
      });
    }
    add.toy = toy;
    add.TOY = TOY;
    add.TOYS = Object.keys(TOY).filter((n) => !TOY[n].day);
    add.treat = () => false;
    function balloon(kind, x, y, t) {
      play.art.want('s-girlplay', 3);
      const c = { 'balloon-red': INKS[1], 'balloon-yellow': INKS[0], 'balloon-blue': INKS[2] }[kind];
      return play.soar({
        kind: 'balloon',
        x,
        y,
        t,
        v: -26,
        k: random() * 6,
        size: 1,
        step(T, dt) {
          // (somebody hangs on it; or is running, and it waits a little)
          this.v += ((this.rider ? -52 : this.wait ? -7 : -34) - this.v) * dt * (this.wait ? 4 : 1);
          this.y += this.v * dt;
          this.x += (sin(T * 0.9 + this.k) * 12 + stage.snow.gust * 200 * (stage.snow.way || 1)) * dt;
          if (this.rider) {
            this.x = clamp(this.x, 24, play.L.W - 24);
            // (it takes a deep breath)
            this.size += (2 - this.size) * (1 - exp(-dt / 0.16));
          }
          return !this.burst && this.y > stage.box.y0 - 90;
        },
        draw(g, art, T) {
          const s = this.size,
            l = 0.4 + 0.6 * s;
          art.draw('toy-' + kind, this.x, this.y, { rot: 0.1 * sin(T * 1.3 + this.k), sx: s, sy: s, tint: [l, l, l] });
        },
        over(X, Y) {
          return abs(X - this.x) < 15 * this.size && Y < this.y + (this.rider ? 70 : 4) && Y > this.y - 46 * this.size;
        },
        tap(T) {
          if (this.wait) return play.noise('squeak', this.x, { m: 0 });
          if (!this.with && add.treat.balloon && add.treat.balloon(this, T)) return play.noise('squeak', this.x, { m: 0 });
          this.burst = true;
          play.noise('pop', this.x, { m: 5 });
          play.noise('zip', this.x, { m: 1, in: 0.02 });
          play.sparks(this.x, this.y - 28 * this.size, 16, c, 110);
          play.float('heart', this.x, this.y - 28 * this.size, c, 2);
        }
      });
    }
    add.balloon = balloon;

    /* ---------- presents ---------- */

    // Comes down on a little parachute, waits to be opened.
    add.present = (x, y0, y, t) => {
      const c = pick(['red', 'green', 'gold']);
      play.art.want('s-girlplay', 4);
      return play.enter({
        kind: 'present',
        x,
        y,
        z: y - y0,
        k: random() * 6,
        open: 0,
        hit: -9,
        t,
        step(T, dt) {
          if (this.z > 0) {
            this.z -= 74 * dt;
            this.x += sin(T * 1.6 + this.k) * 16 * dt;
            if (this.z <= 0) {
              this.z = 0;
              this.hit = T;
              this.land = T;
              play.noise('thud', this.x, { v: 0.6 });
              street.crumbs(this.x, this.y, T, 8);
            }
          }
          return !this.open || T - this.open < 14;
        },
        draw(g, art, T) {
          const Y = this.y - this.z,
            sway = this.z > 0 ? 0.14 * sin(T * 1.6 + this.k) : 0,
            w = wob(T - this.hit, 18, 4),
            fade = this.open ? clamp((14 - (T - this.open)) * 1.2, 0, 1) : 1;
          QH.shadow(g, this.x, this.y, 14, 0.5 * clamp(1 - this.z / 260, 0.15, 1) * fade, stage.dawn);
          if (this.z > 0) {
            // a handkerchief with a corner tied to each corner of the box
            const col = QH.lin({ red: '#f7efe0', green: '#e85a78', gold: '#4f8fd6' }[c]),
              l = stage.light.at(this.x, Y - 40),
              cx = this.x + sin(sway) * 44,
              cy = Y - 52;
            for (const s of [-1, -0.33, 0.33, 1]) g.line(this.x + s * 10, Y - 17, cx + s * 21, cy + 6, 0.8, [0.5, 0.45, 0.4], 0.8, 0);
            for (let i = -4; i <= 4; i++) g.blot(cx + i * 4.9, cy - Math.sqrt(1 - (i / 5) ** 2) * 9, 5.2, 9, [col[0] * l[0] * (i % 2 ? 1.5 : 1.15), col[1] * l[1] * (i % 2 ? 1.5 : 1.15), col[2] * l[2] * (i % 2 ? 1.5 : 1.15)], 1);
          }
          if (this.open) {
            const a = T - this.open;
            art.draw(`present-${c}-open-box`, this.x, Y, { a: fade, sy: 1 + 0.12 * wob(a, 18, 4) });
            if (a < 1.6) art.draw(`present-${c}-lid`, this.x + this.lx * a, Y - 24 - 150 * a + 210 * a * a, { rot: a * 7, a: clamp((1.6 - a) * 3, 0, 1) });
          } else {
            const idle = this.z <= 0 && (T + this.k) % 4 < 0.7 ? sin(((T + this.k) % 4) * 9 * PI) * 0.05 : 0;
            art.draw('present-' + c, this.x, Y, { rot: sway + idle, sy: 1 + 0.1 * w });
          }
        },
        over(X, Y) {
          return !this.open && abs(X - this.x) < 20 && Y < this.y - this.z + 6 && Y > this.y - this.z - (this.z > 0 ? 72 : 34);
        },
        tap(T) {
          if (this.z > 0) {
            this.z = max(0.1, this.z - 60);
            this.k += 1;
            return play.noise('boing', this.x, { m: 0 });
          }
          this.open = T;
          this.lx = between(-60, 60);
          play.noise('paper', this.x, { m: 1 });
          play.noise('tada', this.x, { in: 0.12 });
          play.sparks(this.x, this.y - 20, 18, null, 110);
          play.in(0.14, (Z) => toy(pick(add.TOYS), this.x, this.y - 18, Z, { vx: between(-46, 46), vy: -210, y: this.y + between(4, 12) }));
          play.tell('present', 4, 30);
        }
      });
    };

    /* ---------- mice ---------- */

    const GLIM = [1.5, 0.95, 0.42];
    const DOORS = [
      [1.1, 0.2, 0.17],
      [0.16, 0.62, 0.72],
      [1.15, 0.72, 0.14],
      [0.42, 0.72, 0.24]
    ];
    add.mice = {
      kind: 'mouse',
      l: [],
      plant(L) {
        this.l = L.holes.map((q, i) => ({ ...q, i, t: -9, d: 0, pose: 0, next: 4 + i * 5 }));
        this.run = [];
      },
      step(t, dt) {
        for (const o of this.l)
          if (t > (o.at || (o.at = t + o.next))) {
            o.t = t;
            o.d = between(1.6, 3);
            o.pose = 0;
            o.at = t + between(9, 22);
          }
        for (let i = this.run.length - 1; i >= 0; i--) {
          const r = this.run[i],
            p = r.path[r.k + 1];
          if (t < r.t) continue;
          if (!p) {
            this.run.splice(i, 1);
            continue;
          }
          const dx = p[0] - r.x,
            dy = p[1] - r.y,
            d = hypot(dx, dy),
            s = 118 * dt;
          if (d <= s) (r.x = p[0]), (r.y = p[1]), r.k++;
          else (r.x += (dx / d) * s), (r.y += (dy / d) * s), (r.a = abs(dx) > abs(dy) ? 0 : dy > 0 ? PI / 2 : -PI / 2), abs(dx) > 1 && (r.way = sign(dx));
          r.p = (r.p + s / 13) % 4;
        }
      },
      draw(g, art, t) {
        for (const o of this.l) {
          const a = t - o.t,
            { x, k } = o,
            y = o.y + 9,
            home = a < 0 || a > o.d ? 0 : min(1, a / 0.2, (o.d - a) / 0.2),
            // the door stays open while they are all on their way
            u = max(home, o.shut > t && t > o.open ? min(1, (t - o.open) / 0.15, (o.shut - t) / 0.2) : 0),
            up = clamp(home * 1.6 - 0.6, 0, 1);
          // a room with a light in it, whoever is at home, and a door that swings
          if (u > 0) {
            art.draw('mouse-room', x, y, { lit: 0, tint: [0.5, 0.36, 0.24], sx: k, sy: k });
            if (up > 0) art.draw('mouse-peek-' + o.pose, x, y + (1 - up) * 14 * k * 0.84, { lit: 0, crop: [-10, -30, 10, 2 - (1 - up) * 14], tint: [1.05, 0.98, 0.92], sx: k * 0.84, sy: k * 0.84 });
            g.glow(x, y - 7 * k, 24 * k, GLIM, 0.1 * u * (1 - 0.8 * stage.dawn));
          }
          art.draw('mouse-leaf', x - 6.75 * k, y, { sx: k * lerp(1, 0.14, ease(u)), sy: k, tint: DOORS[o.i % DOORS.length] });
          art.draw('mouse-frame', x, y, { sx: k, sy: k });
          if (u === 0) g.glow(x, y - 6.8 * k, 4 * k, GLIM, (0.62 + 0.12 * sin(t * 3 + o.i * 2)) * (1 - 0.85 * stage.dawn));
        }
        for (const r of this.run) if (t >= r.t) art.draw('mouse-run-' + floor(r.p), r.x, r.y, { sx: r.way, rot: r.a * r.way });
      },
      find(x, y) {
        return this.l.find((o) => abs(x - o.x) < 15 && abs(y - o.y) < 19);
      },
      over(x, y) {
        return !!this.find(x, y);
      },
      tap(t, x, y) {
        const o = this.find(x, y);
        if (!o) return;
        if (t - o.t < o.d && o.pose === 2 && !this.run.length) return this.parade(t, o);
        if (o.pose && play.talk('mouse', o.x, o.y - 10, 3)) return;
        o.t = t;
        o.d = 2.6;
        o.pose = o.pose === 1 ? 2 : 1;
        o.at = t + 14;
        this.n = (this.n || 0) + 1;
        play.noise('squeak', o.x, { m: this.n % 4 });
        play.tell('mouse', 5);
      },
      // All of them, along a ledge, to another hole.
      parade(t, o) {
        const L = play.L,
          other = this.l.filter((q) => q !== o).sort((a, b) => abs(a.y - o.y) - abs(b.y - o.y))[0];
        if (!other) return;
        const row = clamp(Math.ceil((o.y - CORN) / CH), 1, L.rows),
          ledge = row * CH + CORN - 5,
          path = [[o.x, o.y + 9], [o.x, ledge], [other.x, ledge], [other.x, other.y + 9]];
        o.d = 0;
        o.open = t - 0.1;
        o.shut = t + 2.2;
        const way = (abs(ledge - o.y) + abs(other.x - o.x) + abs(other.y - ledge)) / 118;
        other.open = t + way - 0.5;
        other.shut = t + way + 2;
        for (let i = 0; i < 6; i++) this.run.push({ path, k: 0, x: path[0][0], y: path[0][1], t: t + i * 0.24, a: PI / 2, way: sign(other.x - o.x) || 1, p: i });
        for (let i = 0; i < 12; i++) play.noise('squeak', o.x, { m: i % 4, at: (floor(t / QH.SIX) + 1 + i * 2) * QH.SIX, v: 0.6 });
        const q = street.cat;
        q.act = null;
        q.until = 0;
        play.in(0.8, (T) => q.y < L.GY && q.play(['pounce'], T, 1.6));
      }
    };
    play.wall.push(add.mice);

    /* ---------- whoever lives in the cellar ---------- */

    add.cellar = {
      kind: 'cellar',
      l: [],
      plant(L) {
        this.l = L.grilles.map((q, i) => ({ ...q, i, up: 0, face: 'eyes' }));
        this.who = min(1, this.l.length - 1);
      },
      draw(g, art, t) {
        for (const o of this.l) {
          const on = t < o.up,
            l = stage.light.at(o.x + 17, o.y + 8),
            lamp = on ? 1 : 0.16;
          art.draw('cellar', o.x, o.y, { lit: 0, tint: [0.75 * lamp + l[0] * 0.12, 0.6 * lamp + l[1] * 0.12, 0.45 * lamp + l[2] * 0.14] });
          if (on || o.i === this.who) {
            const p = on ? o.face : (t + o.i) % 6 < 0.2 ? 'blink' : 'eyes',
              hum = o.face === 'sing' && on ? (floor(t / (BEAT / 1.5)) & 1 ? 'sing' : 'grin') : p;
            art.draw('cellar-' + hum, o.x, o.y, { lit: 0, tint: on ? [1, 0.95, 0.95] : [0.85, 0.8, 0.8] });
          }
          for (let i = 1; i < 7; i++) g.line(o.x + (34 * i) / 7, o.y - 0.5, o.x + (34 * i) / 7, o.y + 17.5, 1.5, [0.05 + 0.1 * l[0], 0.035 + 0.07 * l[1], 0.045 + 0.07 * l[2]], 1, 0);
          if (on && o.face === 'grin') art.draw('cellar-paw', o.x, o.y, { lit: 0, tint: [0.9, 0.85, 0.85] });
        }
      },
      find(x, y) {
        return this.l.find((o) => x > o.x - 7 && x < o.x + o.w + 7 && y > o.y - 8 && y < o.y + o.h + 6);
      },
      over(x, y) {
        return !!this.find(x, y);
      },
      tap(t, x, y) {
        const o = this.find(x, y);
        if (!o) return;
        this.who = o.i;
        this.n = (this.n || 0) + 1;
        const k = this.n % 3;
        o.face = k === 1 ? 'peek' : k === 2 ? 'grin' : 'sing';
        o.up = t + (k ? 3 : 8 * BEAT);
        play.noise('growl', o.x, { m: this.n % 4 });
        if (!k) for (let i = 0; i < 8; i++) play.note('hum', o.x, 39, [0, 2, 1, 2, 0, 3, 2, 1][i], { at: (floor(t / BEAT) + 1 + i) * BEAT, v: 0.9 });
        if (!k) play.in(0.6, () => play.notes(o.x + 17, o.y - 6, 6));
        play.tell('cellar', 6);
      }
    };
    play.wall.push(add.cellar);

    /* ---------- plaque, letters, pretzel ---------- */

    add.plaque = {
      kind: 'plaque',
      hit: -9,
      draw(g, art, t) {
        const p = play.L.plaque,
          r = 0.55 * wob(t - this.hit, 6.5, 0.9) + 0.012 * sin(t * 1.1);
        QH.bits.draw(g, 'dent', p.x + p.w / 2, p.y - 1, 5, 5, [0.3, 0.25, 0.2], 1, { rot: 0, lit: 1 });
        g.blot(p.x + p.w / 2 + 3, p.y + 21, 30, 17, [0.01, 0.006, 0.02], 0.4);
        art.draw('plaque-' + QH.lang, p.x + p.w / 2, p.y - 2, { rot: r });
        // from seven o'clock on there is another one in front of it
        if (this.sunny && t > this.sunny) {
          const u = min(1, (t - this.sunny) / 0.45),
            bye = add.day && add.day.eve ? clamp((t - add.day.eve - 1) / 0.5, 0, 1) : 0;
          if (bye < 1) art.draw('sign-day-' + QH.lang, p.x + p.w / 2, p.y - 2 - 130 * (1 - u) * (1 - u) + 90 * bye * bye, { rot: r * 1.15 + 0.5 * wob(t - this.sunny - 0.45, 9, 2.2) + bye * 0.8, a: min(1, u * 4) * (1 - bye) });
        }
      },
      over(x, y) {
        const p = play.L.plaque;
        return x > p.x - 5 && x < p.x + p.w + 5 && y > p.y - 5 && y < p.y + p.h + 11;
      },
      tap(t) {
        const p = play.L.plaque;
        this.hit = t;
        play.noise('creak', p.x, { m: 0 });
        play.noise('clank', p.x, { in: 0.24, v: 0.7 });
        if (this.sunny) {
          play.noise('sparkle', p.x, { in: 0.3 });
          play.notes(p.x + p.w / 2, p.y, 5);
          play.say('sign', 6);
        } else play.tell('osgood', 4, 60);
      },
      gust(t) {
        this.hit = t;
      }
    };
    play.wall.push(add.plaque);
    add.board = {
      kind: 'board',
      hit: -9,
      swing: -9,
      hook() {
        const s = play.L.shop;
        return [s.x + s.w + 4, s.y + 6];
      },
      draw(g, art, t) {
        const b = play.L.board,
          w = wob(t - this.hit, 18, 4),
          [hx, hy] = this.hook();
        art.draw('letters-' + QH.lang, b.x, b.y, { sx: 1 + 0.05 * w, sy: 1 + 0.12 * w, tint: [1.15, 1.1, 1] });
        art.draw('pretzel-arm', hx - 2, hy);
        art.draw('pretzel', hx + 23, hy + 3, { rot: 0.6 * wob(t - this.swing, 6, 0.9) + 0.03 * sin(t * 1.4) });
      },
      over(x, y) {
        const s = play.L.shop,
          [hx, hy] = this.hook();
        return (x > s.x + 4 && x < s.x + s.w - 4 && y > s.y + 2 && y < s.y + 25) || (abs(x - hx - 23) < 17 && y > hy - 4 && y < hy + 42);
      },
      tap(t, x) {
        const s = play.L.shop;
        if (x > s.x + s.w - 2) {
          this.swing = t;
          play.noise('creak', x, { m: 1 });
          play.note('marimba', x, 55, 2, { in: 0.05 });
          play.puff(x, s.y + 36, 3, 'front', 0.5, [1.3, 1.1, 0.9]);
        } else {
          this.hit = t;
          for (let i = 0; i < 4; i++) play.note('toypiano', x, 65, i, { in: i * 0.07, v: 0.8 });
        }
      },
      gust(t) {
        this.swing = t;
      }
    };
    play.wall.push(add.board);

    /* ---------- the bakery ---------- */

    add.bakery = {
      kind: 'bakery',
      until: 0,
      pose: 'baker-0',
      step(t) {
        if (this.until && t > this.until && !this.morning) {
          this.until = 0;
          street.shutterWant = 0;
          stage.lamp.bake.want = 0;
          street.baker = null;
          play.noise('shutter', play.L.pane.x + 80);
        }
      },
      hatch() {
        const me = this,
          p = play.L.pane;
        return {
          x: p.w * 0.45,
          way: 1,
          pose(t) {
            const a = t - me.from;
            return a < 1.9 ? 'baker-yawn' : a % 7 > 4.4 ? 'baker-bun' : 'baker-' + (floor(t * 4) & 1);
          }
        };
      },
      // The shutter goes up; for good, once it is morning.
      open(t, secs) {
        this.from = t;
        this.until = secs ? t + secs : 0;
        this.morning = !secs;
        street.shutterWant = 1;
        stage.lamp.bake.want = 1;
        street.baker = this.hatch();
        play.noise('shutter', play.L.pane.x + 80);
      },
      close() {
        this.morning = false;
        this.until = 0;
        street.shutterWant = 0;
        street.baker = null;
        if (stage.lamp.bake) stage.lamp.bake.want = 0;
      },
      tap(t) {
        const p = play.L.pane,
          x = p.x + p.w / 2;
        if (street.shutterWant) {
          this.n = (this.n || 0) + 1;
          if (this.until) this.until = t + 12;
          if (this.n % 2) {
            play.noise('pop', x, { m: 2 });
            play.say('bun', 5);
            const k = pick(street.kids);
            street.lob([x, p.y + 30], [k.x, k.y - k.tall * 0.7], t, t + 0.6, (T) => {
              play.noise('munch' in QH.synth.SOUNDS ? 'munch' : 'kiss', k.x);
              if (!k.busy) cheer(k);
              void T;
            });
            const b = street.balls[street.balls.length - 1];
            b.pic = 'toy-orange';
            b.r = 1;
          } else ginger(t);
          return;
        }
        street.shook = t;
        this.knocks = (this.knocks || 0) + 1;
        play.noise('thud', x, { v: 0.6 });
        play.noise('rattle', x, { in: 0.05 });
        if (this.knocks % 2 === 0) {
          play.in(0.5, (T) => {
            this.open(T, 16);
            play.noise('yawn', x, { m: 0, in: 0.9 });
          });
          play.in(4.4, (T) => ginger(T));
        } else play.say('bakery', 5);
      }
    };
    // Breakfast, on the run.
    function ginger(t) {
      const s = play.L.shopdoor;
      if (street.actors.some((a) => a.kind === 'ginger')) return;
      play.noise('pop', s.x, { m: 4 });
      play.noise('step', s.x, { m: 0 });
      const y = play.L.GY + 36;
      const w = new QH.Walker(play, { kind: 'ginger', walk: 'ginger-run', n: 4, v: 104, x: s.x + s.w / 2, y, tall: 24, wide: 18, way: 1, trail: 13, foot: 0.4, fps: 5, rest: ['ginger-dance-0', 'ginger-dance-1'] });
      w.think = (T) => {
        if (!w.danced && w.x > play.L.W * 0.5) {
          w.danced = true;
          w.stop = T + 2.6;
          for (let i = 0; i < 6; i++) play.note('toypiano', w.x, 72, [0, 2, 1, 3, 2, 4][i], { at: (floor(T / QH.SIX) + 1 + i * 2) * QH.SIX, v: 0.7 });
        }
      };
      w.tap = (T) => {
        w.hop = T;
        w.v = min(230, w.v + 40);
        w.stop = 0;
        play.noise('giggle', w.x, { m: 1 });
        play.noise('boing', w.x, { m: 2 });
      };
      play.enter(w);
      play.tell('ginger', 5, 20);
    }
    add.ginger = ginger;

    /* ---------- what the two of you can do ---------- */

    function cheer(k) {
      const t = play.clock();
      if (k.home || k.gone || k.seat || k.treat) return;
      k.play(['cheer-0', 'cheer-1'], t, 1.5, { fps: 5 });
      k.hop = t;
    }
    function dance(k, beats) {
      const t = play.clock();
      if (k.home || k.gone || k.seat || k.treat) return;
      k.play(['dance-0', 'dance-1', 'dance-2', 'dance-3'], t, (beats || 6) * BEAT, { beats: 0.5 });
    }
    // Snow on the head.
    function bonk(k, t) {
      if (k.home || k.gone) return;
      if (k.seat) up(k, t);
      k.hit = t;
      if (!k.treat) k.play(['hit', 'hit', 'laugh'], t, 1.7, { fps: 2, once: true });
      street.crumbs(k.x, k.y - k.tall + 4, t, 16, 60);
      play.noise('giggle', k.x, { m: k.off < 0 ? 0 : 1, in: 0.35 });
    }
    add.cheer = cheer;
    add.dance = dance;
    add.bonk = bonk;
    // Lie down and wave: a snow angel.
    function angel(k, t) {
      k.play(['angel-0', 'angel-1'], t, 3.4, { fps: 2.6 });
      play.noise('whump', k.x, { v: 0.5 });
      play.noise('giggle', k.x, { m: k.off < 0 ? 0 : 1, in: 0.6 });
      play.tell('angel', 5, 60);
      const x = k.x,
        y = k.y - k.tall * 0.42,
        T = k.tall / 72;
      play.in(3.3, (Z) => {
        // what is left of it
        for (let i = 0; i < 9; i++) street.dent(x, y - 26 * T + i * 6.4 * T, (i < 2 ? 9 : 10 + i * 0.4) * T, Z);
        for (const s of [-1, 1])
          for (let i = 1; i < 6; i++) {
            const a = 0.2 + i * 0.2;
            for (let q = 1; q < 5; q++) street.dent(x + s * cos(a - 0.7) * q * 8 * T, y - 10 * T - sin(a - 0.7) * q * 5 * T + 6, 7 * T, Z);
          }
      });
    }
    add.kid = (k, t) => {
      if (play.phase() === 'dawn' && k.home) return;
      if (k.home || k.gone) return;
      if (k.treat) return add.nudge(k, t);
      if (k.seat && add.sled.has(k)) return add.sled.tap(t);
      if (k.seat || k.away) up(k, t);
      const other = street.kids.find((o) => o !== k),
        n = (k.taps = (k.taps || 0) + 1) - 1,
        young = k.off < 0 ? 0 : 1;
      switch (n % 7) {
        case 0: {
          // something else to wear
          k.wear = (k.wear === undefined ? young : k.wear) + 2;
          k.dress = QH.COATS[k.wear % QH.COATS.length].slice();
          cheer(k);
          play.noise('poof', k.x);
          play.noise('hey', k.x, { in: 0.1, v: 0.8 });
          play.sparks(k.x, k.y - k.tall * 0.5, 16, null, 90);
          play.tell('coat', 4, 45);
          break;
        }
        case 1: {
          // that was not a window
          if (other.home || other.gone || other.treat) return cheer(k);
          if (other.seat) up(other, t);
          other.side = k.x >= other.x ? 1 : -1;
          other.thrown = t;
          other.act = null;
          const a = other.hand(play.art),
            T = t + 0.42;
          street.lob(a, [k.x, k.y - k.tall * 0.86], t + 0.12, T, (u) => {
            play.noise('splat', k.x);
            bonk(k, u);
            play.tell('ball', 4, 30);
          });
          street.balls[street.balls.length - 1].lift = 0.3;
          play.noise('whoosh', other.x, { in: 0.07 });
          break;
        }
        case 2:
          dance(k, 8);
          dance(other, 8);
          play.noise('giggle', k.x, { m: young });
          play.notes(k.x, k.y - k.tall, 4);
          break;
        case 3:
          angel(k, t);
          break;
        case 4:
          k.play(['tongue'], t, 2.6);
          flock.add('front', { p: 'flake-1', x: k.x + 26, y: k.y - k.tall - 90, vx: -13, vy: 45, t, d: 2, s: 1.2, spin: 0.8, sway: 6, fade: 12 });
          play.in(1.95, () => {
            play.noise('pop', k.x, { m: 4 });
            play.sparks(k.x, k.y - k.tall * 0.9, 6, INKS[2], 40);
          });
          break;
        case 5:
          k.play(['shiver-0', 'shiver-1'], t, 1.6, { fps: 12 });
          play.noise('brr', k.x);
          play.in(1.6, () => {
            k.play(['laugh'], play.clock(), 1.2);
            play.noise('giggle', k.x, { m: young });
          });
          break;
        default:
          k.play(['wave-0', 'wave-1'], t, 1.8, { fps: 5 });
          play.noise('hey', k.x, { v: 0.7 });
          play.float('heart', k.x, k.y - k.tall, INKS[1], 3);
      }
    };

    /* ---------- the cat ---------- */

    add.cat = (t) => {
      const c = street.cat,
        n = (c.taps = (c.taps || 0) + 1),
        x = c.x,
        y = c.y - 34;
      if (n > 1 && play.talk('cat', x, y, n % 2)) return c.play(['meow', 'sit-0'], t, 2, { fps: 5 });
      if (c.leap) return;
      const k = n % 5;
      if (k === 1) {
        c.play(['meow'], t, 0.7);
        play.noise('meow', x, { m: n % 3 });
        play.say('cat', 5);
      } else if (k === 2) {
        c.play(['happy'], t, 2.2);
        play.noise('purr', x);
        play.float('heart', x, y, INKS[1], 3);
      } else if (k === 3) {
        c.play(['arch'], t, 0.6);
        play.noise('meow', x, { m: 2 });
        play.in(0.65, () => {
          c.act = null;
          const st = stage.order.filter((w) => abs(w.q.row - c.row) <= 1 && w.q !== c.on && !play.L.balconies.includes(w.id));
          if (st.length) c.head(pick(st).q, true);
        });
      } else if (k === 4) {
        c.play(['up'], t, 2.2);
        play.float('ask', x, y, INKS[0], 1);
        play.noise('meow', x, { m: 0, in: 0.2 });
      } else {
        c.play(['lick-0', 'lick-1'], t, 2, { fps: 5 });
        play.noise('purr', x);
      }
    };

    /* ---------- the door ---------- */

    add.door = {
      busy: 0,
      tap(t) {
        const d = play.L.door,
          x = d.x + 34;
        street.knocked = t;
        for (let i = 0; i < 3; i++) play.noise('thud', x, { in: i * 0.19, v: 0.9 });
        this.n = (this.n || 0) + 1;
        if (play.phase() !== 'night' || t < this.busy) return;
        if (this.n % 2 === 1) return void play.in(0.7, () => play.say('door', 5));
        this.busy = t + 6;
        play.in(0.9, (T) => {
          play.noise('latch', x);
          play.noise('creak', x, { m: 0 });
          street.grump = 1;
          street.osgood = 0.02;
          stage.windows.broom.away = true;
          street.doorWant = 1;
          stage.lamp.hall.want = 1;
          this.showing = T;
        });
        play.in(1.8, () => {
          play.say('osgood', 5);
          play.noise('talk', x, { m: 7, rate: 0.62 });
        });
        play.in(4.6, () => {
          if (play.phase() !== 'night') return;
          street.doorWant = 0;
          play.noise('shutdoor', x);
        });
        play.in(5, () => {
          if (play.phase() !== 'night') return;
          stage.lamp.hall.want = 0;
          street.osgood = 0;
          stage.windows.broom.away = false;
          this.showing = 0;
        });
      },
      step(t) {
        if (this.showing) street.osgood = min(1, max(0.02, (t - this.showing) / 0.8));
      },
      draw() {}
    };
    play.wall.push(add.door);

    /* ---------- the scarf and the ivy ---------- */

    add.scarf = {
      kind: 'scarf',
      over: (x, y) => street.overScarf(x, y),
      tap(t, x) {
        street.tugged = t;
        this.n = (this.n || 0) + 1;
        play.noise('slide', x, { m: this.n % 2 });
        play.noise('meow', x, { m: 1, in: 0.4, v: 0.5 });
        street.scarf = min(420, street.scarf + 6);
      },
      strum(ax, ay, bx, by) {
        const t = play.clock();
        if (t - (street.tugged || -9) < 0.7 || !street.overScarf((ax + bx) / 2, (ay + by) / 2)) return false;
        street.tugged = t;
        play.noise('slide', bx, { m: bx > ax ? 0 : 1, v: 0.6 });
        return true;
      }
    };
    play.wall.push(add.scarf);
    add.ivy = {
      kind: 'ivy',
      over(x, y) {
        const n = min(1, street.ivy * 1.5) * (street.vine ? street.vine.length : 0);
        for (let i = 0; i < n - 1; i++) if (hypot(street.vine[i][0] - x, street.vine[i][1] - y) < 10) return true;
        return false;
      },
      tap(t, x, y) {
        for (let i = 0; i < 4; i++) flock.add('front', { p: 'leaf-' + (i % 3), x, y, vx: between(-22, 22), vy: between(10, 30), t: t + i * 0.08, d: 3, s: 1, spin: between(-2, 2), sway: 9, rot: random() * 6 });
        play.noise('paper', x, { m: 0, v: 0.6 });
        play.note('harp', x, 48, floor((play.L.GY - y) / 60));
        street.ivy = min(1, street.ivy + 0.02);
      }
    };
    play.wall.push(add.ivy);

    /* ---------- your own window ---------- */

    add.home = (t) => {
      const m = play.L.home;
      street.jingled = t;
      play.noise('jingle', m.x + 27, { m: 0 });
      play.say(street.home.who >= 0 ? 'bed' : 'home', 6);
      play.sparks(m.x + 27, m.y + 22, 8, INKS[0], 40);
      const k = pick(street.kids);
      if (!k.busy) k.play(['point'], t, 1.8, { way: m.x > k.x ? 1 : -1 });
    };

    /* ---------- snow, drawn on with a finger ---------- */

    add.ground = {
      tap(t, x, y) {
        street.crumbs(x, y, t, 12, 50);
        street.dent(x, y, 9, t);
        this.n = (this.n || 0) + 1;
        play.noise('squish', x, { v: 0.8 });
        play.note('marimba', x, 55, floor((x / play.L.W) * 9), { v: 0.6 });
        if (this.n % 9 === 0) {
          const f = pick(['daisy', 'star5', 'heart']);
          play.float(f, x, y - 8, null, 3);
          play.noise('pop', x, { m: 5, in: 0.1 });
        }
      },
      // The finger goes on through the snow.
      drag(ax, ay, bx, by) {
        const t = play.clock(),
          GY = play.L.GY + 4,
          d = hypot(bx - ax, by - ay),
          n = max(1, Math.ceil(d / 4));
        for (let i = 1; i <= n; i++) {
          const x = lerp(ax, bx, i / n),
            y = lerp(ay, by, i / n);
          if (y > GY) street.dent(x, y, 6.4, t);
        }
        this.d = (this.d || 0) + d;
        if (this.d > 34) {
          this.d = 0;
          play.noise('crunch', bx, { m: floor(random() * 2), v: 0.7 });
          street.crumbs(bx, by, t, 2, 22, 40);
        }
      }
    };

    void OW;
    void OH;
    return add;
  };
})(typeof window !== 'undefined' ? window : globalThis);
