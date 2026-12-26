/* Quiet Hours: what the two of you do with whatever comes out of the presents.

   Touch something that lies in the snow, and one of you comes running. Sweets are
   eaten, teddies are hugged, drums lead parades. For every toy there are a few ways
   to go on, and they take turns. A way is a generator: it says what happens now and
   yields the seconds until the next thing, or something to wait for. The toys
   themselves are in props.js; while somebody has one, it has nothing to say. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, sign, random } = Math;
  const { pick, between, INKS } = QH;
  const BEAT = QH.BAR / 4;
  const RED = '#ff5a4a',
    BLUE = '#5ac8ff',
    PINK = '#ff7ac0',
    GREEN = '#a6e34a',
    GOLD = '#ffd23f';
  const over = (k) => {
    k = clamp(k, 0, 1) - 1;
    return 1 + 2.9 * k * k * k + 1.9 * k * k;
  };

  QH.treats = function (play, add) {
    const { stage, street, flock } = play,
      pl = () => QH.lang === 'pl';

    /* ---------- the two of you ---------- */

    // Has she time for this?
    const free = (k) => !k.home && !k.gone && !k.out && !k.hide && !k.treat && !add.sled.has(k) && (!k.away || k.seat);
    const lane = (k) => play.L.road + (k.off < 0 ? 0 : 5);
    // Where a part of her is just now: mouth, top (of her hat), in (between her hands), l, r.
    function spot(k, key, t) {
      const [p, way] = k.pose(t, street),
        T = k.base[0],
        q = play.art.pt(k.name + '-' + p, key) || { top: [0, -0.872 * T], mouth: [0.03 * T, -0.6 * T] }[key] || [0.1 * T, -0.42 * T],
        s = k.size * k.big,
        c = cos(k.tilt || 0),
        z = sin(k.tilt || 0),
        X = q[0] * way * s,
        Y = q[1] * s;
      return [k.x + X * c - Y * z, k.y - k.lift + X * z + Y * c];
    }
    // Where the middle of a toy is while she has it there.
    function grip(k, key, t, kind, size) {
      if (key !== 'in' || k.pose(t, street)[0] !== 'lift') return spot(k, key, t);
      // (held up: not in front of her face)
      const [x, y] = spot(k, 'top', t);
      return [x, y + 3 - add.TOY[kind].tall * 0.46 * size];
    }

    /* ---------- big words, over somebody's head ---------- */

    const cries = [];
    stage.on('front', (g, art, t) => {
      for (let i = cries.length - 1; i >= 0; i--) {
        const c = cries[i],
          a = t - c.t;
        if (a < 0) continue;
        if (a > c.d) {
          cries.splice(i, 1);
          continue;
        }
        const out = clamp((c.d - a) / 0.2, 0, 1);
        QH.word(g, c.text, c.x, c.y - 9 * a, c.size * max(0.05, over(a / 0.17)), { c: c.c, rot: c.rot + 0.04 * sin(a * 8), a: out });
      }
    });

    add.cry = (en, po, x, y, size, c, d) => {
      const word = { text: pl() ? po : en, x: clamp(x, 50, play.L.W - 50), y, size: size * max(1, stage.big * 0.85), c: c || GOLD, t: play.clock(), d: d || 1.1, rot: between(-0.1, 0.1) };
      cries.push(word);
      return word;
    };

    /* ---------- one thing after the other ---------- */

    const going = [];
    class Treat {
      constructor(toy, k, t, way) {
        this.toy = toy;
        this.kind = toy.toy || 'balloon';
        this.k = k;
        this.now = this.wake = t; // when the next line of it is due
        this.who = [];
        this.loose = true; // it still lies there by itself
        this.held = null; // the part of her that has it now
        this.size = 1;
        this.rot = 0;
        this.up = 0;
        this.jumps = [];
        this.others = []; // toys that have come along
        this.y = clamp(toy.y + 1, play.L.GY + 26, play.L.GY + 82);
        this.way = toy.x >= k.x ? 1 : -1;
        toy.with = this;
        this.join(k);
        this.gen = way(this);
      }
      join(k) {
        const t = play.clock();
        if (k.seat) add.up(k, t);
        k.treat = this;
        k.away = true;
        k.act = null;
        k.then = null;
        k.wait = 0;
        k.goal = k.x;
        this.who.push(k);
        return k;
      }
      // The other one, if she has time.
      invite() {
        const o = street.kids.find((q) => !this.who.includes(q));
        return o && free(o) ? this.join(o) : null;
      }
      get sis() {
        return this.who[1] || null;
      }
      step(t, dt) {
        for (const k of this.who) if (k.treat !== this || k.home) return this.stop(t, true);
        for (let i = this.jumps.length - 1; i >= 0; i--) {
          const j = this.jumps[i],
            u = clamp((t - j.t) / j.d, 0, 1);
          j.k.x = j.k.goal = clamp(j.x + j.dx * u, 14, play.L.W - 14);
          j.k.lift = 4 * j.h * u * (1 - u);
          j.k.tilt = (j.spin || 0) * u;
          if (u >= 1) {
            this.jumps.splice(i, 1);
            j.k.lift = j.k.tilt = 0;
            if (j.land) j.land(t);
          }
        }
        for (const k of this.who) k.y += (this.y + (k === this.k ? 0 : 3) - k.y) * (1 - exp(-dt / 0.22));
        if (!this.loose) this.toy.y = max(...this.who.map((k) => k.y)) + 0.4;
        if (this.tick) this.tick(t, dt);
        for (let i = 0; i < 24; i++) {
          if (this.until) {
            if (!this.until(t) && t < this.limit) return true;
            this.until = null;
            this.wake = t;
          }
          if (t < this.wake) return true;
          this.now = this.wake;
          const r = this.gen.next();
          if (r.done) return this.stop(t);
          if (typeof r.value === 'function') {
            this.until = r.value;
            this.limit = t + 6;
          } else this.wake += r.value;
        }
        return true;
      }
      // It is over, or something else has come up.
      stop(t, broken) {
        const { toy } = this;
        if (toy.with === this) {
          if (!this.loose && !toy.eaten) this.put(0, 0);
          toy.with = null;
        }
        for (const o of this.others) if (o.with === this) o.with = null;
        for (const k of street.kids) {
          // (whoever has made room comes back as well)
          if (free(k) && !k.seat) (k.goal = street.mid + k.off), (k.pace = 0);
          if (k.treat !== this) continue;
          k.treat = null;
          k.away = false;
          k.then = null;
          k.pace = 0;
          k.lift = k.tilt = 0;
          if (broken) k.act = null;
          if (!k.home) k.goal = street.mid + k.off;
        }
        return false;
      }

      /* what can be said in it */

      pose(k, poses, secs, o) {
        k.goal = k.x;
        k.play(typeof poses === 'string' ? [poses] : poses, this.now, secs + 0.3, { way: this.way, ...(o || {}) });
      }
      noise(k, who, o) {
        play.noise(k, who ? who.x : this.toy.x, { at: this.now + ((o && o.in) || 0), m: o && o.m, v: o && o.v, rate: o && o.rate });
      }
      giggle(k, late, v) {
        this.noise('giggle', k, { m: k.base[0] > 70 ? 1 : 0, in: late, v });
      }
      say(en, po, secs) {
        const l = pl() ? po : en;
        play.say({ flat: '', title: l[0], line: l[1] }, secs || 6);
      }
      cry(text, k, size, c, d) {
        const y = k.y - k.lift - k.tall - 16;
        cries.push({ text, x: clamp(k.x, 50, play.L.W - 50), y, size: size * max(1, stage.big * 0.85), c: c || GOLD, t: this.now, d: d || 1, rot: between(-0.1, 0.1) });
      }
      // In a while, if this is still going on.
      in(secs, fn) {
        play.in(this.now + secs - play.clock(), (t) => going.includes(this) && fn(t));
      }
      // Up, over there, and down again.
      leap(k, h, d, dx, o) {
        this.jumps.push({ k, h, d, dx: dx || 0, x: k.x, t: this.now, ...(o || {}) });
      }
      // Run to x. (Children don't walk to a present.)
      *run(k, x, pace) {
        k.act = null;
        k.wait = 0;
        k.goal = clamp(x, 16, play.L.W - 16);
        k.pace = pace || clamp(abs(k.goal - k.x) / 0.95, 95, 380);
        yield () => abs(k.goal - k.x) <= 3;
      }
      // Go and stand next to it.
      *near(dist) {
        const { k, toy } = this,
          L = play.L;
        if (toy.x + this.way * -dist < 16 || toy.x - this.way * dist > L.W - 16) this.way = -this.way;
        k.wait = 0;
        k.act = null;
        k.pace = clamp(abs(toy.x - k.x) / 0.95, 95, 380);
        // it may still be rolling
        yield () => {
          k.goal = clamp(toy.x - this.way * dist, 16, L.W - 16);
          return abs(k.goal - k.x) <= 3 && !toy.z;
        };
        k.goal = k.x;
        toy.vx = 0;
      }
      // Go there and pick it up.
      *fetch() {
        const { k, toy } = this;
        if (toy.from) {
          // it comes flying
          const [x0, y0] = toy.from,
            t0 = this.now,
            d = 0.5;
          toy.from = null;
          this.way = x0 >= k.x ? 1 : -1;
          this.loose = false;
          this.pose(k, 'lift', d + 0.25);
          this.look = (g, art, t) => {
            const u = clamp((t - t0) / d, 0, 1),
              [x1, y1] = grip(k, 'in', t, this.kind, 1);
            draw(art, this.kind, lerp(x0, x1, u), lerp(y0, y1, u) - 150 * u * (1 - u), t, { rot: this.way * PI * 2 * u });
          };
          yield d;
          this.look = null;
          this.take('in');
          this.noise('pop', k, { m: 1, v: 0.6 });
          yield 0.25;
          return;
        }
        yield* this.near(15 * this.k.big);
        this.pose(this.k, 'pick', 0.45);
        yield 0.26;
        this.take('in');
        this.noise('pop', this.k, { m: 1, v: 0.6 });
        yield 0.2;
      }
      take(part) {
        this.loose = false;
        this.held = part;
      }
      // Put it down again (or let it fall).
      put(vx, vz) {
        const { toy, k } = this;
        if (this.held) {
          const [x, y] = grip(k, this.held, play.clock(), this.kind, this.size);
          toy.x = clamp(x, 16, play.L.W - 16);
          toy.y = k.y + 2;
          toy.z = max(0, k.y - y - 8);
        }
        toy.vx = vx || 0;
        toy.vz = vz || 0;
        toy.way = this.way;
        toy.hit = -9;
        toy.end = play.clock() + 70;
        this.loose = true;
        this.held = null;
        this.look = null;
      }
      eat() {
        this.toy.eaten = true;
        this.held = null;
      }
      // Bite after bite.
      bites(n, secs) {
        for (let i = 1; i <= n; i++)
          this.in((secs * i) / n, () => {
            this.size = i === n ? 0 : 1 - i / (n + 0.6);
          });
      }
      // Whoever is not in it watches.
      crowd(poses, late, secs) {
        const o = street.kids.find((q) => !this.who.includes(q));
        if (o)
          this.in(late, (t) => {
            if (o.busy || o.seat || o.treat) return;
            o.play(poses, t, secs, { fps: 5, way: this.k.x > o.x ? 1 : -1 });
          });
      }
      stars(k, secs) {
        const x = k.x;
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          flock.add('front', { b: 'star5', x: x + cos(a) * 17, y: k.y - k.tall * 0.72 + sin(a) * 5, t: play.clock(), d: secs, s: 10 * stage.big, s1: 10 * stage.big, sway: 9, beat: 5, k: a, spin: 3, c: INKS[0], pop: 0.12, fade: 5 });
        }
        for (let i = 0; i < 4; i++) this.noise('tweet', k, { m: i, in: 0.2 + i * 0.32, v: 0.5 });
      }

      /* the toy, as long as somebody has it */

      paint(g, art, t, toy) {
        if (toy !== this.toy) return this.along ? this.along(g, art, t, toy) : undefined;
        if (this.look) return this.look(g, art, t);
        if (!this.held || this.size <= 0) return;
        const [x, y] = grip(this.k, this.held, t, this.kind, this.size);
        draw(art, this.kind, x, y + this.up, t, { size: this.size, rot: this.rot, way: this.way, on: this.held === 'top' });
      }
    }
    // Any of the toys, in somebody's hands. `on`: it stands there; otherwise (x, y) is its middle.
    function draw(art, kind, x, y, t, o) {
      const K = add.TOY[kind],
        s = (o.size === undefined ? 1 : o.size) * (K.size || 1),
        way = o.way || 1,
        rot = o.rot || 0;
      let p = K.pic || 'toy-' + kind;
      if (kind === 'teddy') p += '-' + (floor(t * 4) & 1);
      else if (kind === 'jack') p += '-' + (o.frame || 0);
      else if (kind === 'dancer') p += '-' + (o.frame === undefined ? floor(t * 7) % 4 : o.frame);
      else if (kind === 'robot') p += '-' + (o.frame === undefined ? floor(t * 5) & 1 : o.frame);
      const mid = K.pic ? 5 * s : K.mid ? (o.on ? -7 * s : 0) : o.on ? 0 : K.tall * 0.46 * s;
      art.draw(p, x - sin(rot) * mid, y + cos(rot) * mid, { rot, sx: s * way, sy: s });
    }
    // Scraps of something, `c` is their colour.
    function scraps(x, y, n, c, s) {
      const t = play.clock();
      for (let i = 0; i < n; i++) flock.add('front', { b: 'dent', x: x + between(-4, 4), y, vx: between(-55, 55), vy: between(-90, -20), g: 260, t, d: between(0.5, 0.9), s: (s || 5) * between(0.7, 1.3), c: Array.isArray(c[0]) ? pick(c) : c, lit: 1 });
    }
    const WRAP = [
        [1.5, 0.35, 0.6],
        [1.6, 1.5, 1.5]
      ],
      PEEL = [1.6, 0.75, 0.15];

    /* ---------- sweets ---------- */

    function* unwrap(s) {
      const { k } = s;
      s.pose(k, 'lift', 0.7);
      s.noise('paper', k, { m: 0 });
      yield 0.3;
      const [x, y] = grip(k, 'in', play.clock(), s.kind, 1);
      scraps(x, y, 9, WRAP, 6);
      yield 0.32;
    }
    function* munch(s, kids) {
      s.held = 'mouth';
      s.size = 0.9;
      s.bites(4, 1.4);
      for (const k of kids) {
        s.pose(k, ['eat-0', 'eat-1'], 1.6, { fps: 6, way: k === s.k ? s.way : -s.way });
        s.noise('munch', k, { v: k === s.k ? 1 : 0.7, rate: k.base[0] > 70 ? 1 : 1.12 });
        s.noise('munch', k, { in: 0.78, v: k === s.k ? 1 : 0.7, rate: k.base[0] > 70 ? 1 : 1.12 });
      }
      for (let i = 0; i < 5; i++)
        s.in(0.2 + i * 0.27, (t) => {
          for (const k of kids) {
            const [x, y] = spot(k, 'mouth', t);
            scraps(x, y + 3, 2, s.kind === 'orange' ? PEEL : WRAP, 3.6);
          }
        });
      yield 1.6;
      s.eat();
    }
    // Three, two, one ...
    function* rush(s) {
      yield* s.fetch();
      yield* unwrap(s);
      yield* munch(s, [s.k]);
      const { k } = s,
        W = play.L.W,
        x0 = clamp(k.x, W * 0.3, W * 0.7),
        way = k.x < W / 2 ? 1 : -1;
      s.clear = [x0, x0 + way * 26];
      s.say(['Uh-oh. Sugar.', 'Everybody stand back.'], ['Ojej. Cukier!', 'Wszyscy na bok!']);
      s.pose(k, ['shiver-0', 'shiver-1'], 0.7, { fps: 22 });
      s.noise('slide', k, { m: 0 });
      s.crowd(['point'], 0.5, 2.6);
      yield 0.6;
      let dust = 0;
      s.tick = (t, dt) => {
        dust += dt;
        if (dust < 0.045) return;
        dust = 0;
        street.crumbs(k.x, k.y, t, 3, 46, 70);
        flock.add('front', { b: 'spark', x: k.x, y: k.y - k.tall * between(0.1, 0.9), t, d: 0.4, s: 11, s1: 2, c: pick(INKS), add: 1 });
      };
      let i = 0;
      for (const [d, v] of [[0.3, 480], [-0.24, 560], [0.28, 600], [-0.18, 640], [0, 560]]) {
        s.noise('whizz', k, { v: 0.7, rate: 1 + 0.06 * i++ });
        if (i === 2) s.cry(pl() ? 'JUHUUU!' : 'WHEEEE!', k, 20, GOLD, 1.1);
        yield* s.run(k, x0 + way * d * W, v);
      }
      s.tick = null;
      s.leap(k, 26, 0.36, way * 26);
      s.pose(k, 'plop', 2.1);
      yield 0.36;
      s.noise('thud', k);
      street.crumbs(k.x, k.y, play.clock(), 14, 70);
      s.stars(k, 1.7);
      s.giggle(k, 0.7);
      yield 1.9;
    }
    // Blueberry.
    function* tongue(s) {
      yield* s.fetch();
      yield* unwrap(s);
      yield* munch(s, [s.k]);
      const { k } = s;
      s.pose(k, ['bleh-0', 'bleh-1'], 2.8, { fps: 3 });
      s.noise('yuck', k, { m: 1 });
      s.cry(pl() ? 'BLEEE!' : 'BLEEEH!', k, 17, '#c58aff', 1.1);
      s.say(['Blueberry.', 'That tongue will be purple until Thursday.'], ['Jagodowy!', 'Język będzie fioletowy do czwartku.']);
      s.crowd(['point', 'laugh', 'laugh'], 0.5, 1.8);
      s.giggle(street.kids.find((q) => q !== k), 0.9);
      s.noise('yuck', k, { m: 1, in: 1.35, v: 0.8, rate: 1.1 });
      yield 2.7;
      s.giggle(k, 0);
      s.pose(k, 'laugh', 0.9);
      yield 0.8;
    }
    // That one was a lemon.
    function* sour(s) {
      yield* s.fetch();
      yield* unwrap(s);
      yield* munch(s, [s.k]);
      const { k } = s,
        b = k.big;
      s.pose(k, ['shiver-0', 'shiver-1'], 1.5, { fps: 18 });
      s.noise('brr', k);
      s.cry(pl() ? 'KWAAAŚNE!' : 'SOOOUR!', k, 19, GREEN, 1.4);
      s.say(['Lemon!', 'Best one yet. Are there any more?'], ['Cytrynowy!', 'Pyszny. Są jeszcze?']);
      s.crowd(['laugh'], 0.9, 1.6);
      // steam, out of both ears
      for (let i = 0; i < 9; i++)
        s.in(0.25 + i * 0.12, (t) => {
          for (const w of [-1, 1])
            flock.add('front', { p: 'puff-' + (i % 3), x: k.x + w * 13 * b, y: k.y - k.tall * 0.7, vx: w * between(45, 75), vy: between(-26, -8), drag: 1.6, t, d: 0.9, s: 0.3 * b, s1: 0.9 * b, a: 0.9, fade: 1.6, c: [1.4, 1.5, 0.9] });
        });
      yield 0.9;
      s.noise('whistle', k, { v: 0.7 });
      yield 0.55;
      s.pose(k, ['cheer-1'], 0.7);
      s.leap(k, 78, 0.8, 0);
      s.noise('boing', k, { m: 1 });
      yield 0.8;
      s.noise('thud', k, { v: 0.7 });
      street.crumbs(k.x, k.y, play.clock(), 9, 50);
      s.giggle(k, 0.05);
      s.pose(k, 'laugh', 1.2);
      yield 1.1;
    }
    // Half each.
    function* share(s) {
      const sis = s.invite();
      if (!sis) return yield* tongue(s);
      const { k } = s;
      yield* s.fetch();
      s.pose(k, 'lift', 9);
      s.noise('hey', k, { v: 0.6 });
      yield* s.run(sis, k.x + s.way * 46 * k.big);
      s.pose(sis, 'gasp', 0.8, { way: -s.way });
      yield 0.25;
      yield* unwrap(s);
      s.say(['Half each.', 'The other half always looks bigger.'], ['Po połowie.', 'Ta druga połowa zawsze wygląda na większą.']);
      yield* munch(s, [k, sis]);
      s.pose(k, ['bleh-0', 'bleh-1'], 2, { fps: 3 });
      s.pose(sis, ['bleh-1', 'bleh-0'], 2, { fps: 3, way: -s.way });
      s.noise('yuck', k, { m: 1 });
      s.noise('yuck', sis, { m: 1, in: 0.3, rate: 1.2 });
      yield 1.8;
      for (const q of [k, sis]) {
        s.pose(q, 'laugh', 1.2, { way: q === k ? s.way : -s.way });
        s.giggle(q, q === k ? 0 : 0.2);
      }
      yield 1.2;
    }

    /* ---------- an orange, with pips ---------- */

    // What there is to aim at.
    function targets(s) {
      const { L } = play,
        { lamp, post, bike, tree, snowman } = L.at,
        o = street.kids.find((q) => q !== s.k),
        l = [
          [lamp.x, lamp.y - 121, (t) => add.lamp.tap(t)],
          [post.x, post.y - 46, (t) => add.post.tap(t)],
          [bike.x + 22, bike.y - 44, (t) => add.bike.tap(t, bike.x + 22, bike.y - 44)],
          [tree.x, tree.y - 70, (t) => add.tree.tap(t, tree.x, tree.y - 70)]
        ];
      if (!add.snowman.off) l.push([snowman.x, snowman.y - 88, (t) => ((add.snowman.hat = t), (add.snowman.hit = t), play.noise('boing', snowman.x, { m: 2 }))]);
      if (!o.home && !o.gone && !o.treat && !o.hide) l.push([o.x, o.y - o.tall * 0.8, (t) => add.bonk(o, t)]);
      return l.filter((q) => abs(q[0] - s.k.x) > 34).sort((a, b) => abs(a[0] - s.k.x) - abs(b[0] - s.k.x));
    }
    function* pips(s) {
      yield* s.fetch();
      const { k } = s;
      s.noise('paper', k, { m: 0, v: 0.6 });
      yield* munch(s, [k]);
      s.say(['Three pips.', 'And a very good aim.'], ['Trzy pestki.', 'I bardzo dobre oko.']);
      const near = targets(s).slice(0, 5).sort(() => random() - 0.5);
      for (let i = 0; i < 3; i++) {
        const [x, y, hit] = near[i % near.length];
        s.way = x > k.x ? 1 : -1;
        s.pose(k, 'puff', 0.62);
        s.noise('pump', k, { m: i, v: 0.7 });
        yield 0.55;
        s.pose(k, 'blow', 0.5);
        s.noise('ptui', k);
        if (i === 0) s.cry('PTU!', k, 14, PINK, 0.7);
        yield 0.05;
        const from = spot(k, 'mouth', play.clock()),
          d = clamp(hypot(x - from[0], y - from[1]) / 640, 0.3, 0.75);
        street.lob(from, [x, y], s.now, s.now + d, (t) => {
          play.sparks(x, y, 8, null, 60);
          hit(t);
        });
        Object.assign(street.balls[street.balls.length - 1], { r: 0.42, lift: 0.45 });
        yield d + 0.35;
      }
      s.pose(k, ['cheer-0', 'cheer-1'], 1.2, { fps: 5 });
      s.giggle(k, 0.05);
      yield 1.1;
    }
    // It rolls off again and again, just as she wants to pick it up.
    function* runaway(s) {
      const { k, toy } = s;
      s.say(['Come here!', 'It was not going to be eaten that easily.'], ['Chodź tu!', 'Tak łatwo się nie da zjeść.']);
      for (let i = 0; i < 3; i++) {
        yield* s.near(17 * k.big);
        s.pose(k, 'pick', 0.42);
        yield 0.16;
        const way = toy.x < play.L.W * 0.2 ? 1 : toy.x > play.L.W * 0.8 ? -1 : s.way;
        toy.vx = way * (150 + 40 * i);
        toy.vz = 120;
        toy.hit = s.now;
        s.noise('boing', k, { m: i });
        s.noise('squeak', k, { m: i, in: 0.05, v: 0.7 });
        yield 0.3;
        s.way = way;
      }
      // enough
      yield* s.near(40 * k.big);
      s.pose(k, 'cheer-1', 0.4);
      s.leap(k, 46, 0.42, s.way * 36 * k.big);
      s.noise('whoosh', k, { v: 0.6 });
      yield 0.42;
      s.pose(k, 'plop', 0.7);
      s.noise('whump', k, { v: 0.6 });
      street.crumbs(k.x, k.y, play.clock(), 16, 80);
      s.take('in');
      yield 0.6;
      yield* munch(s, [k]);
      s.pose(k, 'laugh', 0.9);
      s.noise('burp', k, { v: 0.7 });
      s.giggle(k, 0.5);
      yield 1.2;
    }

    /* ---------- a teddy ---------- */

    const LULL = [4, 2, 2, 4, 2, 2, 5, 4, 3, 2, 1, 2];
    function* hug(s) {
      yield* s.fetch();
      const { k } = s;
      s.held = null; // (he is in the picture)
      s.pose(k, ['hug-0', 'hug-1'], 3.4, { fps: 1.7 });
      s.say(['Somebody needed that.', 'It may have been the bear.'], ['Ktoś tego potrzebował.', 'Chyba miś.']);
      for (let i = 0; i < 6; i++) s.in(0.15 + i * 0.5, () => play.float('heart', k.x + between(-14, 14), k.y - k.tall * 0.8, INKS[1], 1, 15));
      for (let i = 0; i < 8; i++) play.note('glock', k.x, 70, [0, 2, 4, 5, 4, 2, 3, 0][i], { at: s.now + 0.2 + i * 0.38, v: 0.5 });
      s.giggle(k, 1.6, 0.7);
      yield 3.3;
      s.pose(k, 'laugh', 0.5);
      s.take('in');
      yield 0.25;
      s.put(s.way * 36, 90);
      yield 0.6;
    }
    // Shh.
    function* asleep(s) {
      yield* s.fetch();
      const { k } = s;
      s.held = null;
      s.pose(k, ['hug-0', 'hug-1'], 5.6, { fps: 1 });
      s.say(['Shhh.', 'He has fallen asleep.'], ['Ciii…', 'Miś zasnął.'], 4);
      LULL.slice(0, 9).forEach((n, i) => play.note('glock', k.x, 67, n, { at: s.now + 0.2 + i * 0.36, v: 0.42 }));
      for (let i = 0; i < 4; i++) s.in(1.2 + i * 0.6, () => play.float('zed', k.x + 12, k.y - k.tall * 0.5, [0.9, 0.95, 1.4], 1, 14));
      yield 3.7;
      // that was him
      s.noise('snooze', k, { m: 0 });
      s.cry(pl() ? 'CHRRRR!' : 'ZZZZNRK!', k, 22, BLUE, 1.3);
      s.crowd(['hit', 'laugh'], 0.2, 1.8);
      yield 0.75;
      s.take('in');
      s.pose(k, 'gasp', 0.8);
      yield 0.8;
      s.pose(k, 'laugh', 1.3);
      s.giggle(k, 0);
      s.put(s.way * 30, 120);
      yield 1.2;
    }
    // Higher!
    function* higher(s) {
      yield* s.fetch();
      const { k } = s;
      s.say(['Higher! Higher!', 'He is not afraid of heights. He says.'], ['Wyżej! Wyżej!', 'Miś mówi, że wcale się nie boi.']);
      const H = [70, 130, 230];
      for (let i = 0; i < 3; i++) {
        const d = 0.62 + i * 0.2,
          t0 = s.now + 0.14;
        s.pose(k, 'lift', d + 0.3);
        s.look = (g, art, t) => {
          const u = clamp((t - t0) / d, 0, 1),
            [x, y] = grip(k, 'in', t, 'teddy', 1);
          draw(art, 'teddy', x, y - 4 * H[i] * u * (1 - u), t, { rot: u * PI * 2 * (i + 1) * s.way, way: s.way });
        };
        s.noise('slide', k, { m: 0, in: 0.14, rate: 1 + i * 0.1, v: 0.7 });
        s.noise('yip', k, { m: i, in: 0.14 + d * 0.5, v: 0.5 });
        yield d + 0.14;
        s.noise('squish', k, { v: 0.7 });
        play.sparks(k.x, k.y - k.tall * 0.9, 5, INKS[i], 40);
        yield 0.12;
      }
      // the last one lands on her head
      s.look = null;
      s.held = 'top';
      s.up = 4;
      s.noise('squeak', k, { m: 0 });
      s.cry(pl() ? 'BĘC!' : 'BONK!', k, 18, RED, 0.8);
      s.pose(k, 'hit', 0.6);
      yield 0.55;
      s.put(s.way * 70, 130);
      s.pose(k, 'laugh', 1.2);
      s.giggle(k, 0.05);
      yield 1.1;
    }

    /* ---------- a duck ---------- */

    function* hat(s) {
      yield* s.fetch();
      const { k } = s,
        W = play.L.W;
      s.pose(k, 'lift', 0.5);
      yield 0.42;
      s.held = 'top';
      s.up = 2;
      s.noise('quack', k);
      s.pose(k, 'laugh', 0.5);
      s.say(['The latest fashion.', 'It quacks with every step.'], ['Najnowsza moda.', 'Kwacze przy każdym kroku.']);
      s.crowd(['point', 'laugh'], 0.6, 2);
      yield 0.5;
      let n = 0,
        beat = 0;
      s.tick = (t, dt) => {
        // up and down with every step
        s.up = 2 - 5 * abs(sin(t * 8.2));
        s.rot = 0.12 * sin(t * 8.2);
        beat += dt;
        if (beat > 0.62) {
          beat = 0;
          play.noise('quack', k.x, { rate: n++ % 2 ? 1.12 : 1, v: 0.8 });
          play.float('n1', k.x, k.y - k.tall - 22, INKS[n % 6], 1);
        }
      };
      const way = k.x < W / 2 ? 1 : -1,
        x0 = k.x;
      yield* s.run(k, x0 + way * min(230, W * 0.3), 74);
      s.way = -way;
      s.pose(k, ['dance-0', 'dance-1', 'dance-2', 'dance-3'], 4 * BEAT, { beats: 0.5 });
      yield 4 * BEAT;
      yield* s.run(k, x0 + way * 60, 84);
      s.tick = null;
      s.pose(k, 'laugh', 1);
      s.noise('quack', k, { rate: 0.9 });
      s.giggle(k, 0.2);
      s.put(s.way * 56, 150);
      yield 1;
    }
    function* quack(s) {
      const { k, toy } = s;
      yield* s.near(30 * k.big);
      s.say(['Quack?', 'Quack. Quack quack.'], ['Kwa?', 'Kwa. Kwa, kwa, kwa.']);
      const word = pl() ? 'KWA' : 'QUACK',
        says = (text, c, y) => cries.push({ text, x: toy.x, y: toy.y - 34 - (y || 0), size: 12 * stage.big, c, t: s.now, d: 0.6, rot: between(-0.15, 0.15) });
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j <= i; j++) {
          toy.hit = s.now;
          s.noise('quack', null, { rate: 1.15 });
          says(word + (i < 2 ? '?' : '!'), GOLD, j * 5);
          yield 0.3;
        }
        yield 0.2;
        for (let j = 0; j <= i; j++) {
          s.pose(k, j % 2 ? 'bleh-0' : 'pick', 0.3);
          s.noise('quack', k, { rate: k.base[0] > 70 ? 0.72 : 0.85 });
          s.cry(word + '!', k, 14, PINK, 0.6);
          k.hit = s.now;
          yield 0.32;
        }
        yield 0.2;
      }
      // it knows a better one
      toy.hit = s.now;
      s.noise('honk', null, { m: 0 });
      says(pl() ? 'MUUU!' : 'MOOO!', RED, 6);
      s.pose(k, 'gasp', 0.8);
      yield 0.8;
      s.pose(k, 'laugh', 1.4);
      s.giggle(k, 0);
      yield 1.3;
    }

    /* ---------- a drum, and everybody behind it ---------- */

    function* parade(s) {
      yield* s.fetch();
      const { k } = s,
        W = play.L.W,
        sis = s.invite();
      s.held = null; // (it hangs round her neck)
      const way = k.x < W / 2 ? 1 : -1,
        x0 = k.x,
        far = min(W * 0.36, 330),
        V = 62,
        path = (d) => (d < far ? x0 + way * d : x0 + way * (2 * far - d));
      // whatever lies about and has feet, or wheels, or can hop
      const line = street.actors.filter((a) => a.kind === 'toy' && a !== s.toy && !a.with && !a.eaten).slice(0, 6);
      for (const o of line) {
        o.with = s;
        o.z = 0;
        o.x1 = o.x;
        s.others.push(o);
      }
      const t0 = s.now,
        gap = (i) => (sis ? 44 : 14) * k.big + 20 + i * 30;
      s.along = (g, art, t, o) => {
        const i = line.indexOf(o),
          b = (t / BEAT) * PI * 2 + i;
        QH.shadow(g, o.x, o.y, 12, 0.4, stage.dawn);
        draw(art, o.toy, o.x, o.y - 9 * abs(sin(b / 2)), t, { on: true, rot: 0.14 * sin(b / 2), way: o.way });
      };
      s.pose(k, ['drum-0', 'drum-1'], (2 * far) / V + 1, { beats: 0.5, way });
      const end = t0 + (2 * far) / V;
      let turned = false;
      s.tick = (t, dt) => {
        const D = V * (t - t0);
        k.x = k.goal = path(D);
        if (D > far && !turned) {
          turned = true;
          s.way = -way;
          if (k.act) k.act.way = -way;
        }
        k.lift = 3 * abs(sin((t / BEAT) * PI * 2));
        // everybody goes where she has been
        const follow = (o, g, v) => {
          const want = path(max(-g, D - g)),
            d = clamp(want - o.x, -v * dt, v * dt);
          o.x += d;
          return d;
        };
        if (sis) {
          const d = follow(sis, 40 * k.big, 210);
          sis.goal = sis.x;
          const w = sign(d) || 1;
          if (!sis.act || sis.act.way !== w) sis.play(['walk-0', 'walk-1', 'walk-2', 'walk-3', 'walk-4', 'walk-5'], t, 30, { fps: 11, way: w });
        }
        line.forEach((o, i) => {
          const d = follow(o, gap(i), 170);
          if (abs(d) > 0.05) o.way = sign(d);
          o.y += (s.y + 1 + (i % 2) * 5 - o.y) * (1 - exp(-dt / 0.4));
        });
      };
      s.say(['A parade!', 'With everybody who has feet. Or wheels.'], ['Parada!', 'Idą wszyscy, którzy mają nogi. Albo kółka.'], 7);
      s.cry(pl() ? 'BUM BUM BUM!' : 'BOOM BOOM!', k, 20, RED, 1.4);
      add.snowman.dance = end;
      // on the beat of the house
      const b0 = Math.ceil(t0 / BEAT) * BEAT;
      for (let i = 0; b0 + (i * BEAT) / 2 < end; i++) {
        const T = b0 + (i * BEAT) / 2;
        if (i % 8 === 7) continue;
        play.in(T - 0.15 - play.clock(), () => {
          if (!going.includes(s)) return;
          play.noise('drum', k.x, { m: i % 4 === 0 ? 0 : i % 2 ? 2 : 1, at: T, v: i % 2 ? 0.55 : 0.8 });
          if (i % 2 === 0) play.note('toot', k.x, 51, [0, 2, 4, 2, 5, 4, 2, 1][(i / 2) % 8], { at: T, v: 0.6 });
        });
      }
      yield end - s.now;
      s.tick = null;
      k.lift = 0;
      for (const o of line) {
        o.with = null;
        o.vx = 0;
        o.hit = -9;
        o.end = max(o.end, s.now + 50);
      }
      s.take('in');
      s.noise('tada', k);
      for (const q of s.who) s.pose(q, ['cheer-0', 'cheer-1'], 1.3, { fps: 5 });
      s.put(s.way * -40, 120);
      yield 1.3;
    }

    /* ---------- a train ---------- */

    function* ride(s) {
      const { k, toy } = s,
        sis = s.invite();
      yield* s.near(26 * k.big);
      if (sis) yield* s.run(sis, toy.x - s.way * 58 * k.big);
      // it grows
      const L = play.L,
        way = (s.way = toy.x < L.W * 0.62 ? 1 : -1);
      s.loose = false;
      let x = toy.x,
        v = 0,
        size = 1,
        z = 0,
        lap = 0,
        puff = 0,
        dust = 0;
      const home = x,
        on = [],
        SEATS = [
          [3.5, 12],
          [-7, 16.5]
        ];
      s.look = (g, art, t) => {
        const j = v > 5 ? 1.4 * abs(sin(t * 21)) : 0;
        QH.shadow(g, x, toy.y, 15 * size, 0.5, stage.dawn);
        art.draw('toy-train', x, toy.y - j, { sx: size * way, sy: size * (1 + z), rot: 0.012 * sin(t * 17) * (v > 5 ? 1 : 0) });
      };
      const T0 = s.now;
      s.tick = (t, dt) => {
        const big = 2.35 * k.big * 0.86;
        if (!s.done) size = lerp(1, big, over((t - T0) / 0.5));
        const b = stage.box,
          lo = min(b.x0, 0) - 70,
          hi = max(b.x1, L.W) + 70;
        if (v > 0 || lap) {
          const left = (home - x) * way;
          v = lap && left > -4 ? min(v, max(20, left * 1.7)) : min(430, v + 210 * dt);
          x += v * way * dt;
          if (!lap && (way > 0 ? x > hi : x < lo)) {
            x = way > 0 ? lo : hi;
            lap = 1;
          }
        }
        toy.x = clamp(x, 16, L.W - 16);
        on.forEach((q, i) => {
          const [sx, sy] = SEATS[i];
          q.x = q.goal = x + way * sx * size;
          q.lift = sy * size - 3 + (v > 5 ? 1.4 * abs(sin(t * 21)) : 0);
        });
        puff += dt * (0.5 + v / 140);
        if (puff > 0.24 && on.length) {
          puff = 0;
          play.puff(x + way * 5 * size, toy.y - 18 * size, 1, 'front', 0.75);
        }
        dust += v * dt;
        if (dust > 26) {
          dust = 0;
          street.crumbs(x - way * 20, toy.y, t, 2, 24, 50);
        }
        // the train goes behind whoever sits on it
        toy.y = s.y - 0.5;
      };
      s.noise('slide', k, { m: 0 });
      s.noise('boing', k, { m: 0, in: 0.2 });
      s.say(['All aboard!', 'Next stop: the other end of the street.'], ['Proszę wsiadać!', 'Następna stacja: drugi koniec ulicy.']);
      yield 0.55;
      const riders = sis ? [sis, k] : [k];
      for (let i = 0; i < riders.length; i++) {
        const q = riders[i],
          [sx] = SEATS[i];
        s.pose(q, 'cheer-1', 0.4);
        s.leap(q, 40, 0.4, x + way * sx * size - q.x);
        s.noise('boing', q, { m: 1 + i, v: 0.6 });
        yield 0.4;
        on.push(q);
        s.pose(q, 'ride', 60, { way });
      }
      s.noise('toot', k, { m: 58 });
      s.noise('toot', k, { m: 58, in: 0.3 });
      s.cry(pl() ? 'TUUU-TUUUT!' : 'TOOT TOOT!', k, 19, BLUE, 1.2);
      yield 0.5;
      v = 24;
      for (let i = 0; i < 6; i++) s.in(i * 1.1, () => play.noise('train', clamp(x, 0, L.W), { v: 0.9 }));
      s.giggle(k, 0.8);
      if (sis) s.giggle(sis, 1.3);
      // (once round takes longer than anybody may be waited for)
      const back = () => lap && (home - x) * way < 3,
        stopBy = s.now + 16;
      while (!back() && play.clock() < stopBy) yield back;
      v = 0;
      lap = 0;
      s.noise('skid', k, { v: 0.6 });
      s.noise('toot', k, { m: 63, in: 0.1, v: 0.7 });
      yield 0.25;
      on.length = 0;
      for (const [i, q] of riders.entries()) {
        s.pose(q, ['cheer-0', 'cheer-1'], 1.4, { fps: 5 });
        s.leap(q, 26, 0.36, -way * (26 + i * 34));
      }
      yield 0.4;
      s.done = true;
      const T1 = s.now,
        from = size;
      s.tick = (t) => {
        size = lerp(from, 1, over((t - T1) / 0.4));
      };
      s.noise('slide', k, { m: 1 });
      yield 0.9;
      s.tick = null;
      toy.x = x;
      toy.z = 0;
      s.put(0, 0);
    }

    /* ---------- a robot ---------- */

    function* robots(s) {
      const { k, toy } = s,
        sis = s.invite();
      yield* s.near(38 * k.big);
      const way = s.way;
      if (sis) yield* s.run(sis, toy.x + way * 38 * k.big);
      s.loose = false;
      const x = toy.x;
      let fall = 0;
      s.look = (g, art, t) => {
        const b = floor(t / BEAT);
        QH.shadow(g, x, toy.y, 11, 0.5, stage.dawn);
        draw(art, 'robot', x, toy.y - 5 * abs(sin((t / BEAT) * PI)), t, { on: true, size: 1.35, frame: b & 1, rot: fall ? 1.5 * ease(clamp((t - fall) / 0.25, 0, 1)) : 0.1 * (b & 1 ? 1 : -1), way });
      };
      s.say(['Beep. Boop.', 'Which one is the robot?'], ['Bip. Bup.', 'Kto z nich jest robotem?']);
      const n = 8,
        t0 = Math.ceil((s.now + 0.05) / BEAT) * BEAT;
      s.pose(k, ['robot-0', 'robot-1'], t0 + n * BEAT - s.now, { beats: 1, way });
      if (sis) s.pose(sis, ['robot-1', 'robot-0'], t0 + n * BEAT - s.now, { beats: 1, way: -way });
      for (let i = 0; i < n; i++) {
        play.noise('robot', x, { m: i % 2, at: t0 + i * BEAT, v: 1.2 });
        play.noise('ratchet', x, { at: t0 + i * BEAT + BEAT / 2, v: 0.35 });
        play.noise('drum', x, { m: i % 2, at: t0 + i * BEAT, v: 0.5 });
      }
      s.cry(pl() ? 'BIP!' : 'BEEP!', k, 15, BLUE, 0.7);
      if (sis) s.in(BEAT, () => ((s.now = play.clock()), s.cry(pl() ? 'BUP!' : 'BOOP!', sis, 15, GREEN, 0.7)));
      yield t0 + n * BEAT - s.now;
      // and then the batteries are empty
      fall = s.now;
      s.noise('robot', null, { m: 0, rate: 0.45, v: 1.3 });
      s.noise('clank', null, { in: 0.22 });
      play.sparks(x, toy.y - 20, 14, INKS[2], 80);
      yield 0.35;
      for (const q of s.who) s.pose(q, 'plop', 1.4, { way: q === k ? way : -way });
      for (const [i, q] of s.who.entries()) {
        s.noise('thud', q, { in: i * 0.12, v: 0.7 });
        s.giggle(q, 0.5 + i * 0.2);
      }
      yield 1.4;
      toy.x = x;
      s.put(0, 90);
      toy.hit = play.clock();
      yield 0.3;
    }

    /* ---------- a box ---------- */

    function* boing(s) {
      const { k, toy } = s;
      yield* s.near(24 * k.big);
      s.loose = false;
      const x = toy.x,
        t0 = s.now,
        way = s.way;
      s.clear = [k.x, k.x - way * 78];
      let out = 0;
      s.look = (g, art, t) => {
        const a = out ? t - out : -1,
          j = out ? 0 : 0.05 * sin(t * 40) * clamp((t - t0) / 1.6, 0, 1);
        QH.shadow(g, x, toy.y, 12, 0.5, stage.dawn);
        draw(art, 'jack', x, toy.y, t, { on: true, way: -way, frame: a < 0 ? 0 : a < 0.08 ? 1 : 2, rot: j + (out ? 0.14 * sin(a * 17) * exp(-a * 2) : 0), size: 1 + (out ? 0.55 * exp(-a * 5) * abs(sin(a * 14)) : 0) });
      };
      s.pose(k, 'pick', 2.2);
      s.say(['What does this handle do?', '…'], ['A do czego jest ta korbka?', '…'], 3);
      for (let i = 0; i < 8; i++) play.note('glock', x, 70, [0, 2, 3, 4, 3, 2, 0, 5][i], { at: s.now + 0.2 + i * 0.21, v: 0.55 });
      s.noise('ratchet', null, { in: 0.1, v: 0.6 });
      s.noise('ratchet', null, { in: 1, v: 0.7 });
      yield 2.05;
      out = s.now;
      s.noise('boing', null, { m: 3 });
      s.noise('boo', null, { m: 0, v: 0.8 });
      s.noise('gasp', k, { in: 0.05 });
      play.sparks(x, toy.y - 26, 20, null, 120);
      s.cry('BOING!', k, 26, RED, 1.1);
      s.say(['BOING!', 'Every single time.'], ['BOING!', 'Za każdym razem tak samo.']);
      s.pose(k, 'gasp', 0.65, { way });
      s.leap(k, 84, 0.62, -way * 78);
      s.crowd(['laugh'], 0.5, 2.2);
      yield 0.62;
      s.pose(k, 'plop', 1.8, { way });
      s.noise('whump', k, { v: 0.6 });
      street.crumbs(k.x, k.y, play.clock(), 18, 90);
      s.stars(k, 1.4);
      yield 1.1;
      s.giggle(k, 0);
      s.noise('giggle', null, { m: 3, in: 0.35, v: 0.7 });
      yield 0.8;
      s.pose(k, 'laugh', 1.1);
      yield 0.7;
      toy.x = x;
      toy.z = 0;
      s.put(0, 0);
      yield 0.4;
    }

    /* ---------- a dancer ---------- */

    function* waltz(s) {
      const { k, toy } = s,
        sis = s.invite();
      yield* s.near(40 * k.big);
      const way = s.way;
      if (sis) yield* s.run(sis, toy.x + way * 40 * k.big);
      s.loose = false;
      const x = toy.x,
        t0 = s.now;
      s.look = (g, art, t) => {
        QH.shadow(g, x, toy.y, 11, 0.5, stage.dawn);
        draw(art, 'dancer', x, toy.y, t, { on: true, size: 1.25, frame: floor((t - t0) * 9) % 4 });
      };
      s.say(['One, two, three. One, two, three.', 'And round, and round, and round.'], ['Raz, dwa, trzy. Raz, dwa, trzy.', 'I w kółko, i w kółko, i w kółko.']);
      const TUNE = [0, 4, 4, 2, 4, 4, 3, 5, 5, 4, 7, 7];
      TUNE.forEach((n, i) => play.note('glock', x, i % 3 ? 70 : 58, n, { at: s.now + 0.1 + i * 0.27, v: i % 3 ? 0.4 : 0.65 }));
      for (const [i, q] of s.who.entries()) s.pose(q, i ? ['twirl-3', 'twirl-2', 'twirl-1', 'twirl-0'] : ['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], 3.4, { fps: 9, way: 1 });
      s.tick = (t) => {
        for (const q of s.who) q.lift = 3 + 3 * sin(t * 6);
        if (random() < 0.12) play.float('star5', x + between(-60, 60), toy.y - between(10, 70), INKS[floor(random() * 6)], 1, 9);
      };
      yield 3.4;
      s.tick = null;
      // and now everything else goes on turning
      for (const q of s.who) {
        q.lift = 0;
        s.pose(q, ['shiver-0', 'hit', 'shiver-1', 'hit'], 0.9, { fps: 4 });
      }
      s.noise('slide', k, { m: 1 });
      yield 0.85;
      for (const [i, q] of s.who.entries()) {
        s.pose(q, 'plop', 1.9, { way: i ? -way : way });
        s.noise('thud', q, { in: i * 0.1, v: 0.7 });
        s.stars(q, 1.6);
        s.giggle(q, 0.7 + 0.25 * i);
      }
      yield 1.9;
      toy.x = x;
      toy.z = 0;
      s.put(0, 0);
    }

    /* ---------- a kite ---------- */

    function* fly(s) {
      yield* s.fetch();
      const { k, toy } = s,
        L = play.L,
        b = k.big;
      s.pose(k, 'lift', 1);
      let kx = 0,
        ky = -20,
        wag = 0;
      const line = (g, art, t) => {
        const [x, y] = spot(k, 'in', t),
          X = x + kx,
          Y = y + ky;
        g.line(x, y, X, Y, 0.9, [1.2, 1.1, 1], 0.85, 0);
        const l = 1 + 0.8 * clamp((k.lift - 30) / 110, 0, 1);
        art.draw('toy-kite', X, Y, { rot: wag, sx: 1.25, sy: 1.25, tint: [l, l, l] });
      };
      s.look = line;
      const way = k.x < L.W / 2 ? 1 : -1;
      s.way = way;
      const T0 = s.now;
      s.tick = (t) => {
        const u = ease(clamp((t - T0) / 0.8, 0, 1));
        kx = way * 30 * b * u + 5 * sin(t * 2.3);
        ky = -20 - 62 * b * u + 4 * sin(t * 3.1);
        wag = way * 0.35 + 0.16 * sin(t * 4.7);
      };
      s.say(['Hold on tight!', 'No, tighter.'], ['Trzymaj się mocno!', 'Nie, mocniej!'], 4);
      yield 0.9;
      play.gust(way, 0.9);
      s.noise('whoosh', k);
      s.noise('gasp', k, { in: 0.2 });
      yield 0.25;
      // the wind takes both of them
      const t0 = s.now,
        D = 5.2,
        x0 = k.x,
        dx = way * min(480, L.W * 0.46),
        high = min(330, L.GY * 0.45),
        steady = s.tick;
      s.clear = [x0 + dx, x0 + dx + way * 40];
      s.pose(k, ['hang-0', 'hang-1'], D, { fps: 2.6, way });
      s.cry(pl() ? 'UAAAA!' : 'WAAAAH!', k, 20, GOLD, 1.3);
      s.tick = (t) => {
        steady(t);
        const u = clamp((t - t0) / D, 0, 1);
        k.x = k.goal = clamp(x0 + dx * u + 24 * sin(u * 9) * sin(PI * u), 20, L.W - 20);
        k.lift = high * sin(PI * min(1, u * 1.02)) ** 0.8 + 9 * sin(t * 2.7) * sin(PI * u);
        if (k.lift < 0 || Number.isNaN(k.lift)) k.lift = 0;
        k.tilt = 0.14 * sin(t * 2.6) * sin(PI * u);
      };
      s.crowd(['point'], 0.4, 3.6);
      for (let i = 0; i < 4; i++) s.noise('whizz', k, { in: 0.3 + i * 1.1, v: 0.45, rate: 0.8 + 0.1 * i });
      s.giggle(k, 1.6);
      s.in(2.4, () => {
        // those upstairs have never seen anything like it
        for (const w of stage.order) if (w.awake && abs(w.q.x + 84 - k.x) < 190) w.lag += 4 * way;
      });
      s.noise('slide', k, { m: 1, in: D - 0.7 });
      yield D;
      s.tick = null;
      k.lift = k.tilt = 0;
      s.pose(k, 'plop', 1.7, { way });
      s.noise('whump', k);
      play.puff(k.x, k.y - 6, 7, 'front', 1.1);
      street.crumbs(k.x, k.y, play.clock(), 22, 100);
      s.look = null;
      s.held = 'in';
      s.put(way * 40, 60);
      s.say(['Again!', 'The same, but higher.'], ['Jeszcze raz!', 'To samo, tylko wyżej.']);
      s.giggle(k, 0.35);
      toy.way = 1;
      yield 1.6;
    }

    /* ---------- a sock ---------- */

    // Green, and rising.
    function stink(x, y, t) {
      flock.add('front', { p: 'puff-' + floor(random() * 3), x, y, vx: between(-10, 10), vy: between(-34, -20), t, d: 1.5, s: 0.22, s1: 0.75, a: 0.75, sway: 6, k: random() * 6, fade: 1.6, c: [0.75, 1.35, 0.3] });
    }
    function* pooh(s) {
      yield* s.fetch();
      const { k, toy } = s,
        o = street.kids.find((q) => q !== k);
      s.held = 'l';
      s.pose(k, 'ew', 2.2);
      s.noise('yuck', k, { m: 0 });
      s.cry(pl() ? 'FUUUJ!' : 'EWWW!', k, 21, GREEN, 1.4);
      s.say(['Whose is this?', 'Nobody says a word.'], ['Czyja to skarpetka?', 'Wszyscy milczą.']);
      let puff = 0;
      s.tick = (t, dt) => {
        puff += dt;
        s.rot = 0.2 * sin(t * 5);
        if (puff < 0.13) return;
        puff = 0;
        const [x, y] = spot(k, 'l', t);
        stink(x, y + 4, t);
      };
      yield 1.9;
      // away with it!
      const sis = free(o) ? s.invite() : null,
        man = play.L.at.snowman,
        aim = () => (sis ? spot(sis, 'top', play.clock()) : [man.x, man.y - 92]);
      const [tx] = aim();
      s.way = tx > k.x ? 1 : -1;
      s.pose(k, ['wind', 'throw', 'through', 'through'], 0.6, { fps: 8, once: true });
      s.tick = null;
      yield 0.16;
      const from = spot(k, 'l', play.clock()),
        t0 = s.now,
        d = clamp(abs(tx - from[0]) / 420, 0.45, 1);
      s.noise('whoosh', k);
      s.look = (g, art, t) => {
        const u = clamp((t - t0) / d, 0, 1),
          [X, Y] = aim();
        draw(art, 'sock', lerp(from[0], X, u), lerp(from[1], Y, u) - 4 * 70 * u * (1 - u) - (u >= 1 ? 2 : 0), t, { rot: u < 1 ? u * 11 : 0.3 + 0.1 * sin(t * 6), size: 1 + 0.25 * u });
      };
      yield d;
      s.noise('squish', sis);
      if (sis) {
        s.pose(sis, 'ew', 1.5, { way: s.way });
        s.noise('yuck', sis, { m: 0, rate: 1.15 });
        s.in(0.2, (t) => stink(...spot(sis, 'top', t), t));
        s.in(0.6, (t) => stink(...spot(sis, 'top', t), t));
        s.cry(pl() ? 'BLEEE!' : 'YUCK!', sis, 18, PINK, 1);
        s.pose(k, 'laugh', 1.7);
        s.giggle(k, 0.3);
        yield 1.4;
        toy.x = sis.x;
        toy.y = sis.y + 2;
        toy.z = sis.tall;
        s.pose(sis, 'laugh', 0.9, { way: -s.way });
        s.giggle(sis, 0);
      } else {
        add.snowman.hit = play.clock();
        add.snowman.face = 'sneeze';
        add.snowman.until = play.clock() + 1.6;
        s.noise('sneeze', null, { m: 0 });
        s.pose(k, 'laugh', 1.7);
        s.giggle(k, 0.4);
        yield 1.6;
        toy.x = man.x;
        toy.y = man.y + 3;
        toy.z = 80;
      }
      s.held = null;
      s.put(s.way * -50, 60);
      yield 0.8;
    }
    // Or is it a hat?
    function* fits(s) {
      yield* s.fetch();
      const { k } = s;
      s.pose(k, 'lift', 0.55);
      s.size = 1.2;
      yield 0.45;
      s.held = 'top';
      s.up = 5;
      s.size = 1.5;
      s.noise('squish', k);
      s.pose(k, 'gasp', 0.5);
      s.say(['A perfect fit.', 'From today on it is a hat.'], ['Pasuje jak ulał.', 'Od dziś to jest czapka.']);
      yield 0.5;
      s.pose(k, ['dance-0', 'dance-1', 'dance-2', 'dance-3'], 6 * BEAT, { beats: 0.5 });
      s.tick = (t) => {
        s.rot = 0.18 * sin((t / BEAT) * PI);
      };
      play.notes(k.x, k.y - k.tall, 5);
      s.crowd(['laugh'], 0.4, 2.4);
      for (let i = 0; i < 6; i++) play.note('toot', k.x, 55, [0, 2, 4, 2, 5, 4][i], { at: (Math.ceil(s.now / BEAT) + i) * BEAT, v: 0.5 });
      yield 6 * BEAT;
      s.tick = null;
      s.pose(k, 'wave-0', 0.6);
      s.put(s.way * 50, 130);
      s.pose(k, 'laugh', 1);
      s.giggle(k, 0.05);
      yield 0.9;
    }

    /* ---------- a boot ---------- */

    function* occupied(s) {
      yield* s.fetch();
      const { k } = s;
      s.pose(k, 'lift', 2);
      s.up = 0;
      s.tick = (t) => {
        s.rot = PI + 0.35 * sin(t * 26);
      };
      for (let i = 0; i < 4; i++) s.noise('rattle', k, { in: i * 0.26, v: 0.5 });
      s.noise('squeak', k, { m: 1, in: 0.5 });
      s.noise('squeak', k, { m: 2, in: 0.85 });
      yield 1.1;
      // somebody lives in there
      const [x, y] = grip(k, 'in', play.clock(), 'boot', 1),
        way = k.x < play.L.W / 2 ? 1 : -1,
        floor_ = k.y + 4,
        me = {
          kind: 'mouse',
          x: x + s.way * 6,
          y: floor_,
          z: floor_ - y - 12,
          v: 40,
          walk: 0,
          up: 0,
          step(t, dt) {
            this.v -= 420 * dt;
            this.z += this.v * dt;
            if (this.z < 0) {
              this.z = 0;
              if (!this.up) this.up = t;
              this.v = 0;
            }
            if (this.up && t > this.up + 0.8) {
              this.x += way * 132 * dt;
              this.walk = (this.walk + dt * 4.2) % 1;
              if (random() < 0.2) street.crumbs(this.x, this.y, t, 1, 20, 30);
            }
            return this.x > -40 && this.x < play.L.W + 40;
          },
          draw(g, art, t) {
            QH.shadow(g, this.x, this.y, 9, 0.5, stage.dawn);
            art.draw(this.up && t > this.up + 0.8 ? 'mouse-run-' + (floor(this.walk * 4) % 4) : 'mouse-flute', this.x, this.y - this.z, { sx: way, sy: 1, rot: this.up ? 0 : t * 9 });
          },
          over(X, Y) {
            return abs(X - this.x) < 16 && Y < this.y + 6 && Y > this.y - 26;
          },
          tap() {
            play.noise('squeak', this.x, { m: 3 });
            play.float('heart', this.x, this.y - 20, INKS[1], 2);
          }
        };
      play.enter(me);
      s.noise('pop', k, { m: 3 });
      s.tick = null;
      s.rot = PI;
      s.pose(k, 'gasp', 1);
      s.held = 'l';
      s.rot = 0.4;
      s.cry(pl() ? 'PIII!' : 'EEEK!', { x: me.x + s.way * 40 * k.big, y: k.y, lift: 0, tall: 14 }, 14, PINK, 0.9);
      s.say(['Occupied.', 'It had just got warm in there.'], ['Zajęte!', 'Ktoś się tam właśnie wygrzewał.']);
      yield 1;
      s.pose(k, 'laugh', 1.4);
      s.giggle(k, 0);
      s.put(s.way * 26, 70);
      yield 1.2;
    }
    function* full(s) {
      yield* s.fetch();
      const { k } = s,
        T0 = s.now;
      s.pose(k, 'lift', 1.5);
      s.say(['Is there anything in it?', '…'], ['Ciekawe, co jest w środku?', '…'], 3);
      s.tick = (t) => {
        s.rot = PI * ease(clamp((t - T0 - 0.5) / 0.6, 0, 1)) + 0.1 * sin(t * 20);
      };
      s.noise('creak', k, { m: 2 });
      yield 1.1;
      play.lumps(k.x, k.y - k.tall - 24, 9, 9, k.y - 6);
      s.noise('whump', k, { in: 0.12, v: 0.8 });
      s.noise('slide', k, { m: 1, v: 0.7 });
      yield 0.2;
      street.crumbs(k.x, k.y - k.tall + 4, play.clock(), 22, 70);
      s.pose(k, 'hit', 0.9);
      s.tick = null;
      s.held = 'l';
      s.rot = 0.5;
      k.hit = s.now;
      s.cry(pl() ? 'CHLUP!' : 'FLUMP!', k, 20, BLUE, 1);
      s.say(['Snow.', 'It is on the inside now.'], ['Śnieg.', 'Teraz jest też za kołnierzem.']);
      s.noise('brr', k, { in: 0.4 });
      yield 0.75;
      s.pose(k, ['shiver-0', 'shiver-1'], 0.9, { fps: 16 });
      s.put(s.way * 40, 80);
      yield 0.85;
      s.pose(k, 'laugh', 1);
      s.giggle(k, 0);
      yield 0.9;
    }

    /* ---------- a ball ---------- */

    function* passes(s) {
      const { k, toy } = s,
        sis = s.invite(),
        W = play.L.W;
      yield* s.near(17 * k.big);
      const way = (s.way = k.x < W / 2 ? 1 : -1),
        a = [toy.x, 0],
        b = [clamp(toy.x + way * 170, 30, W - 30), 0];
      if (sis) yield* s.run(sis, b[0] + way * 17 * sis.big);
      s.loose = false;
      let from = a,
        to = b,
        t0 = s.now,
        d = 0.62,
        h = 46;
      const ground = () => s.y + 3;
      s.look = (g, art, t) => {
        const u = clamp((t - t0) / d, 0, 1),
          x = lerp(from[0], to[0], u),
          z = lerp(from[1], to[1], u) + 4 * h * u * (1 - u);
        toy.x = x;
        QH.shadow(g, x, ground(), 10, 0.45 * clamp(1 - z / 120, 0.2, 1), stage.dawn);
        art.draw('toy-ball', x, ground() - 7 - z, { rot: (x / 8) * 1.1 });
      };
      s.say(['Pass! Pass!', 'The goalkeeper is made of snow.'], ['Podaj! Podaj!', 'Na bramce stoi bałwan.']);
      const n = sis ? 5 : 0;
      to = a;
      for (let i = 0; i < n; i++) {
        const me = i % 2 ? sis : k,
          w = i % 2 ? -way : way;
        s.pose(me, 'kick', 0.4, { way: w });
        yield 0.1;
        from = i % 2 ? b : a;
        to = i % 2 ? a : b;
        t0 = s.now;
        h = 34 + i * 14;
        d = 0.56 + i * 0.05;
        s.noise('boing', me, { m: i % 4, v: 0.7 });
        play.note('marimba', me.x, 60, i, { at: s.now });
        s.giggle(me, 0.2, 0.5);
        yield d;
      }
      // and the last one goes to the goal
      const me = n % 2 ? sis : k,
        man = play.L.at.snowman,
        here = n % 2 ? b : a,
        wayTo = man.x > here[0] ? 1 : -1;
      me.x = me.goal = here[0] - wayTo * 17 * me.big;
      s.pose(me, 'kick', 0.5, { way: wayTo });
      s.noise('hey', me, { v: 0.7 });
      yield 0.12;
      from = here;
      to = [man.x, 66 + s.y - man.y];
      t0 = s.now;
      d = clamp(abs(man.x - here[0]) / 520, 0.45, 1);
      h = 60;
      s.noise('whoosh', me);
      s.noise('boing', me, { m: 0 });
      yield d;
      s.noise('thud', { x: man.x });
      if (add.snowman.off) add.snowman.hit = play.clock();
      else add.snowman.behead(play.clock(), wayTo);
      s.cry(pl() ? 'GOOOL!' : 'GOAAAL!', { x: man.x, y: man.y, lift: 0, tall: 96 }, 27, GREEN, 1.5);
      s.noise('hey', { x: man.x });
      s.noise('tada', { x: man.x }, { in: 0.1 });
      toy.x = man.x - wayTo * 14;
      toy.y = s.y + 2;
      toy.z = 60;
      s.put(-wayTo * 110, 60);
      for (const q of s.who) s.pose(q, ['cheer-0', 'cheer-1'], 1.6, { fps: 5 });
      for (const q of s.who) s.giggle(q, 0.4);
      yield 1.6;
    }

    /* ---------- a balloon ---------- */

    // It is tapped, and somebody is quick enough to catch the string.
    function* float(s) {
      const { k, toy } = s,
        b = k.big,
        L = play.L;
      // run to where it is, and jump
      k.wait = 0;
      k.act = null;
      k.pace = clamp(abs(toy.x - k.x) / 0.7, 110, 460);
      toy.wait = true;
      yield () => {
        k.goal = clamp(toy.x, 16, L.W - 16);
        return abs(k.goal - k.x) <= 4;
      };
      s.way = 1;
      const reach = 68 * b,
        need = k.y - toy.y - reach;
      if (toy.burst || need > 240) {
        s.pose(k, 'point', 1.2);
        return yield 1;
      }
      s.pose(k, 'lift', 0.5);
      s.noise('boing', k, { m: 1 });
      const j0 = s.now,
        J = clamp(need / 520, 0.12, 0.45);
      s.tick = (t) => {
        const u = clamp((t - j0) / J, 0, 1);
        k.lift = max(0, k.y - toy.y - reach) * ease(u);
        k.x = k.goal = lerp(k.x, toy.x, u);
      };
      yield J;
      // off we go
      s.pose(k, ['hang-0', 'hang-1'], 20, { fps: 1.7, way: 1 });
      s.say(['Going up!', 'Tap the balloon. Go on, tap it.'], ['Odlot!', 'Dotknijcie balonika. Śmiało!']);
      s.noise('gasp', k);
      s.giggle(k, 0.7);
      s.cry(pl() ? 'LECĘ!' : 'WHEEE!', k, 19, GOLD, 1.2);
      s.crowd(['point'], 0.3, 3);
      toy.wait = false;
      toy.rider = k;
      s.tick = (t) => {
        k.x = k.goal = toy.x;
        k.tilt = 0.12 * sin(t * 2.1);
        k.lift = max(0, k.y - toy.y - reach);
      };
      const end = s.now + 9;
      for (;;) {
        yield 0.1;
        if (toy.burst || s.now > end || k.lift > L.GY * 0.62) break;
      }
      if (!toy.burst) toy.tap(play.clock());
      // pop
      toy.rider = null;
      const z0 = k.lift,
        f0 = s.now,
        fall = Math.sqrt((2 * z0) / 620);
      s.pose(k, 'gasp', fall + 0.1);
      s.noise('slide', k, { m: 1 });
      s.cry(pl() ? 'OJEEEJ!' : 'UH-OH!', k, 18, RED, 0.8);
      s.tick = (t) => {
        k.lift = max(0, z0 - 310 * (t - f0) ** 2);
        k.tilt = 0;
      };
      yield fall;
      s.tick = null;
      k.lift = 0;
      s.pose(k, 'plop', 1.8);
      s.noise('whump', k);
      play.shake(4);
      play.puff(k.x, k.y - 6, 9, 'front', 1.3);
      street.crumbs(k.x, k.y, play.clock(), 28, 120);
      s.stars(k, 1.2);
      s.giggle(k, 0.6);
      s.say(['Soft landing.', 'That is what the snow is for.'], ['Miękkie lądowanie.', 'Po to jest śnieg.'], 5);
      yield 1.8;
    }

    /* ---------- which of them it is this time ---------- */

    const WAYS = {
        sweet: [rush, tongue, share, sour],
        orange: [pips, runaway],
        teddy: [hug, higher, asleep],
        duck: [hat, quack],
        drum: [parade],
        train: [ride],
        robot: [robots],
        jack: [boing],
        dancer: [waltz],
        kite: [fly],
        sock: [pooh, fits],
        boot: [occupied, full],
        ball: [passes]
      },
      turns = {};
    let lately = null;
    // Somebody has touched it. Is there anybody who wants to play?
    function start(toy, t, ways, key) {
      if (toy.with || play.phase() === 'dawn') return false;
      if (!play.art.has('ada-pick', 1)) return false;
      const l = street.kids.filter(free).sort((a, b) => abs(a.x - toy.x) + (a === lately ? 90 : 0) - abs(b.x - toy.x) - (b === lately ? 90 : 0));
      if (!l.length) return false;
      if (turns[key] === undefined) turns[key] = floor(random() * ways.length);
      const s = new Treat(toy, (lately = l[0]), t, ways[turns[key]++ % ways.length]);
      going.push(s);
      return true;
    }
    add.treat = (toy, t) => !!WAYS[toy.toy] && start(toy, t, WAYS[toy.toy], toy.toy);
    add.treat.balloon = (o, t) => play.L.road - o.y < 330 && start(o, t, [float], 'balloon');
    // for tests: a certain one of them
    add.treat.try = (toy, n) => {
      turns[toy.toy] = n;
      return add.treat(toy, play.clock());
    };
    add.treat.WAYS = WAYS;
    add.treat.going = going;
    // Somebody throws it to her, from there: she catches it, and off it goes.
    add.treat.hand = (kind, k, from) => {
      const t = play.clock(),
        ways = WAYS[kind];
      if (!free(k) || !play.art.has('ada-pick', 1)) return false;
      const toy = add.toy(kind, k.x, k.y - 1, t, { y: k.y, vy: 1 });
      toy.from = from;
      if (turns[kind] === undefined) turns[kind] = floor(random() * ways.length);
      going.push(new Treat(toy, k, t, ways[turns[kind]++ % ways.length]));
      return true;
    };
    // what the treats of the day need as well (daystreet.js)
    add.treat.kit = { spot, grip, draw, scraps };

    // Whoever is not in it doesn't stand in front of it either. (`clear`: from where to
    // where it goes on, if that is more than the place where she stands)
    function room({ k, who, clear }) {
      if (!clear && (k.pace > 400 || k.lift > 3)) return;
      const w = 56 * k.big,
        lo = (clear ? min(...clear) : k.goal) - w,
        hi = (clear ? max(...clear) : k.goal) + w,
        inside = (x) => x > lo && x < hi;
      for (const o of street.kids) {
        if (who.includes(o) || !free(o) || o.seat || o.act || !inside(o.x) || !inside(o.goal)) continue;
        const l = lo - 4,
          r = hi + 4;
        o.goal = r > play.L.W - 20 || (l > 20 && o.x - l < r - o.x) ? l : r;
        o.wait = 0;
        o.pace = 92;
      }
    }

    // One of the two is poked in the middle of it.
    add.nudge = (k, t) => {
      k.hit = t;
      play.noise('boing', k.x, { m: 3, v: 0.4 });
      play.noise('giggle', k.x, { m: k.base[0] > 70 ? 1 : 0, in: 0.05 });
      play.float('heart', k.x, k.y - k.lift - k.tall, INKS[1], 2);
    };

    play.wall.push({
      kind: 'treats',
      step(t, dt) {
        for (let i = going.length - 1; i >= 0; i--) {
          const s = going[i];
          let on = false;
          try {
            on = s.step(t, dt);
          } catch (e) {
            console.warn('quiet hours: treat', s.kind, e);
            s.stop(t, true);
          }
          if (!on) going.splice(going.indexOf(s), 1);
        }
        for (const s of going) room(s);
        // back to where they usually stand
        for (const k of street.kids) {
          if (k.treat || k.seat || k.home || k.out || k.gone || k.away) continue;
          const y = lane(k);
          if (abs(k.y - y) > 0.4) k.y += clamp(y - k.y, -46 * dt, 46 * dt);
        }
      },
      plant(L, fresh) {
        if (fresh === false) return;
        const t = play.clock();
        for (const s of going.splice(0)) s.stop(t, true);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
