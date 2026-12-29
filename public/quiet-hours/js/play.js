/* Quiet Hours: what everything needs in order to be played with.

   Notes that always fit what the house is playing, small things that fly about,
   and the way a finger finds what it is pointing at. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, atan2, sign, random } = Math;
  const BAR = QH.BAR;

  /* ---------- notes that fit ---------- */

  const chord = (t) => {
    const b = floor(t / BAR),
      c = QH.FORM[((b % 16) + 16) % 16];
    return c[c.length > 1 && t / BAR - b >= 0.5 ? 1 : 0];
  };
  const ladders = new Map();
  // The notes of the chord that is sounding now, counted upwards from `low`.
  const rung = (t, low, n) => {
    const c = chord(t),
      key = c.name + low;
    let l = ladders.get(key);
    if (!l) {
      const set = new Set([c.bass, ...c.tones].map((p) => ((p % 12) + 12) % 12));
      l = [];
      for (let m = low; m < low + 72; m++) if (set.has(m % 12)) l.push(m);
      ladders.set(key, l);
    }
    return l[clamp(n, 0, l.length - 1)];
  };
  QH.Tune = { chord, rung };

  const pick = (l) => l[floor(random() * l.length)];
  const between = (a, b) => a + (b - a) * random();
  QH.pick = pick;
  QH.between = between;

  /* ---------- small things that fly about ---------- */

  // One of them: a bit from bits.js (`b`) or a picture (`p`), where it starts and how it moves.
  class Flock {
    constructor() {
      this.l = { sky: [], wall: [], front: [] };
    }
    add(layer, o) {
      const l = this.l[layer];
      l.push(o);
      if (l.length > 640) l.splice(0, l.length - 640);
      return o;
    }
    draw(layer, g, art, t) {
      const l = this.l[layer];
      for (let i = l.length - 1; i >= 0; i--) {
        const o = l[i],
          a = t - o.t;
        if (a < 0) continue;
        if (a >= o.d) {
          l.splice(i, 1);
          if (o.end) o.end(t, o);
          continue;
        }
        const u = a / o.d,
          drag = o.drag ? (1 - exp(-a * o.drag)) / o.drag : a,
          x = o.x + (o.vx || 0) * drag + (o.sway ? sin(a * (o.beat || 3) + (o.k || 0)) * o.sway : 0),
          y = o.y + (o.vy || 0) * drag + 0.5 * (o.g || 0) * a * a,
          s = lerp(o.s, o.s1 === undefined ? o.s : o.s1, o.soft ? ease(u) : u) * (o.pop ? min(1, a / o.pop) : 1),
          v = (o.a === undefined ? 1 : o.a) * min(1, (1 - u) * (o.fade || 3)) * (o.blink ? 0.55 + 0.45 * sin(a * o.blink + (o.k || 0)) : 1),
          rot = (o.rot || 0) + (o.spin || 0) * a;
        if (o.floor !== undefined && y > o.floor) {
          l.splice(i, 1);
          if (o.land) o.land(t, x, o.floor);
          continue;
        }
        if (o.tail) {
          // where it was a moment ago
          const b = max(0, a - o.tail),
            back = o.drag ? (1 - exp(-b * o.drag)) / o.drag : b,
            dx = x - (o.x + (o.vx || 0) * back),
            dy = y - (o.y + (o.vy || 0) * back + 0.5 * (o.g || 0) * b * b),
            l = hypot(dx, dy);
          if (l > s * 0.4) QH.bits.draw(g, 'tail', x - dx / 2, y - dy / 2, l, s * 0.5, o.c || [1, 1, 1], v * 0.8, { rot: atan2(dy, dx), add: o.add || 0 });
        }
        if (o.b) QH.bits.draw(g, o.b, x, y, s, s, o.c || [1, 1, 1], v, { rot, lit: o.lit || 0, add: o.add || 0 });
        else art.draw(o.p, x, y, { rot, sx: s * (o.way || 1), sy: s, a: v, lit: o.lit === undefined ? 1 : o.lit, tint: o.c, add: o.add || 0 });
      }
    }
  }
  QH.Flock = Flock;

  const INKS = [
    [1.6, 1.05, 0.35],
    [1.6, 0.5, 0.62],
    [0.5, 1.1, 1.6],
    [0.7, 1.5, 0.7],
    [1.2, 0.72, 1.6],
    [1.6, 1.4, 0.8]
  ];
  QH.INKS = INKS;

  /* ---------- the toy box ---------- */

  class Play {
    // `game` knows about the rest: stage, street, engine, say, clock, phase()
    constructor(game) {
      Object.assign(this, game);
      this.flock = new Flock();
      this.standing = []; // what stands in the street, and stays
      this.wall = []; // what is on the house
      this.high = []; // what is in the sky (in the house's units)
      this.fly = []; // what is flying past, in front of everything
      this.later = [];
      this.told = {};
      this.last = 0;
      const s = this.stage;
      s.on('sky', (g, art, t) => {
        for (const o of this.high) o.draw && o.draw(g, art, t);
        this.flock.draw('sky', g, art, t);
      });
      s.on('behind', (g, art, t) => {
        for (const o of this.wall) o.back && o.back(g, art, t);
      });
      const moving = new Set(['rooster', 'rail', 'drain', 'mouse', 'cellar', 'plaque', 'board']);
      if (QH.tv) s.on('trim', (g, art, t) => {
        for (const o of this.wall) if (o.draw && moving.has(o.kind)) o.draw(g, art, t);
      });
      s.on('wall', (g, art, t) => {
        for (const o of this.wall) if (o.draw && !(QH.tv && moving.has(o.kind))) o.draw(g, art, t);
        if (!g.retained) this.flock.draw('wall', g, art, t);
      });
      s.on('front', (g, art, t) => {
        if (g.retained) this.flock.draw('wall', g, art, t);
        for (const o of this.wall) o.over_ && o.over_(g, art, t);
        for (const o of this.fly) o.draw(g, art, t);
        this.flock.draw('front', g, art, t);
      });
    }
    get L() {
      return this.stage.L;
    }
    get art() {
      return this.stage.art;
    }
    get dawn() {
      return this.stage.dawn;
    }
    plant(L, fresh) {
      for (const l of [this.standing, this.wall, this.high, this.fly]) for (const o of l) if (o.plant) o.plant(L, fresh);
    }
    // Put something in the street that stays there.
    stand(o) {
      this.standing.push(o);
      this.street.actors.push(o);
      return o;
    }
    // Somebody who comes and goes.
    enter(o) {
      this.street.actors.push(o);
      return o;
    }
    soar(o) {
      this.fly.push(o);
      return o;
    }
    // In a moment.
    in(secs, fn) {
      this.later.push({ t: this.clock() + secs, fn });
    }
    step(t, dt) {
      this.last = t;
      for (let i = this.later.length - 1; i >= 0; i--)
        if (t >= this.later[i].t) {
          const q = this.later[i];
          this.later.splice(i, 1);
          QH.safe(() => q.fn(t));
        }
      for (const l of [this.wall, this.high]) for (const o of l) if (o.step) QH.safe(() => o.step(t, dt));
      for (let i = this.fly.length - 1; i >= 0; i--) if (QH.safe(() => this.fly[i].step(t, dt), false) === false) this.fly.splice(i, 1);
    }

    /* ---------- noises ---------- */

    pan(x) {
      return clamp((this.stage.cam.sx(x) / this.stage.vw) * 2 - 1, -1, 1) * 0.75;
    }
    // A noise from a place. o: m, v, at, or a delay `in`
    noise(k, x, o) {
      o = o || {};
      const at = o.at || this.clock() + (o.in || 0);
      this.engine.play(k, { m: o.m, v: o.v, at, pan: x === undefined ? 0 : this.pan(x), rate: o.rate });
    }
    // The n-th note above `low` that fits, from a place.
    note(k, x, low, n, o) {
      const t = (o && o.at) || this.clock() + ((o && o.in) || 0);
      const m = rung(t, low, n);
      this.noise(k, x, { ...(o || {}), m });
      return m;
    }
    // Say it, but the same thing only now and then.
    tell(key, secs, often) {
      const t = this.clock();
      if (this.told[key] && t - this.told[key] < (often === undefined ? 40 : often)) return false;
      this.told[key] = t;
      this.say(key, secs || 5);
      return true;
    }
    // On Christmas Eve animals can talk. The rest of the year they mostly don't.
    talk(who, x, y, variant) {
      const d = new Date(),
        eve = (d.getMonth() === 11 && d.getDate() >= 24) || (d.getMonth() === 0 && d.getDate() <= 6);
      if (random() > (eve ? 0.42 : 0.1)) return false;
      const l = QH.T.talk[who],
        T = QH.T.say.talk;
      this.noise('talk', x, { m: variant, v: 1 });
      this.say({ flat: '', title: pick(l), line: T[0] }, 7);
      this.flock.add('front', { b: 'bang', x: x + 16, y: y - 12, vy: -9, t: this.clock(), d: 1.6, s: 13, c: INKS[0], pop: 0.1 });
      return true;
    }

    /* ---------- things to throw in the air ---------- */

    notes(x, y, n, layer) {
      const t = this.clock();
      for (let i = 0; i < (n || 1); i++)
        this.flock.add(layer || 'front', { b: pick(['n1', 'n2']), x: x + between(-6, 6), y, vx: between(-9, 9), vy: between(-34, -20), t: t + i * 0.09, d: between(1.1, 1.7), s: between(13, 17), s1: 19, sway: 4, k: random() * 6, c: pick(INKS), pop: 0.08, rot: between(-0.25, 0.25) });
    }
    float(b, x, y, c, n, s) {
      const t = this.clock();
      for (let i = 0; i < (n || 1); i++)
        this.flock.add('front', { b, x: x + between(-8, 8), y: y + between(-4, 4), vx: between(-10, 10), vy: between(-30, -18), t: t + i * 0.12, d: between(1.2, 1.9), s: (s || 13) * between(0.8, 1.15), sway: 4, k: random() * 6, c: c || pick(INKS), pop: 0.1, rot: between(-0.3, 0.3) });
    }
    sparks(x, y, n, c, wide, layer) {
      const t = this.clock(),
        w = wide || 60;
      for (let i = 0; i < n; i++) {
        const a = random() * PI * 2,
          v = w * (0.35 + 0.65 * random());
        this.flock.add(layer || 'front', { b: 'spark', x, y, vx: cos(a) * v, vy: sin(a) * v, g: w * 0.5, drag: 2.2, t, d: between(0.5, 1.2), s: between(9, 17), s1: 3, c: c || pick(INKS), add: 1, spin: between(-3, 3) });
      }
    }
    puff(x, y, n, layer, s, c) {
      const t = this.clock();
      for (let i = 0; i < n; i++)
        this.flock.add(layer || 'front', { p: 'puff-' + floor(random() * 3), x: x + between(-4, 4) * (s || 1), y: y + between(-3, 3), vx: between(-14, 14) * (s || 1), vy: between(-22, -8), t: t + i * 0.03, d: between(1, 1.9), s: 0.35 * (s || 1), s1: 1.15 * (s || 1), a: 0.85, rot: random() * 6, spin: between(-0.6, 0.6), c, fade: 1.6 });
    }
    // Lumps of snow coming down.
    lumps(x, y, n, wide, floor_, then) {
      const t = this.clock();
      for (let i = 0; i < n; i++)
        this.flock.add('front', {
          p: 'lump-' + floor(random() * 3),
          x: x + between(-wide, wide),
          y: y + between(-5, 5),
          vx: between(-14, 14),
          vy: between(0, 40),
          g: 420,
          t: t + random() * 0.35,
          d: 4,
          s: between(0.5, 1.05),
          rot: random() * 6,
          spin: between(-3, 3),
          floor: floor_ + between(-6, 22),
          land: (T, X, Y) => {
            this.street.crumbs(X, Y, T, 6, 40, 70);
            if (then) then(T, X, Y);
          }
        });
    }
    // A thump one can see.
    shake(k) {
      this.stage.cam.y += (k || 4) * (random() < 0.5 ? -1 : 1);
    }
    // Everybody holds on to their hat.
    gust(way, k) {
      const s = this.stage,
        t = this.clock();
      s.snow.way = way;
      s.snow.gust = max(s.snow.gust, k || 1);
      for (const w of s.order) w.lag += way * 6 * (w.sash > 0.4 ? 1 : 0.2);
      this.street.tugged = t;
      for (const o of [...this.standing, ...this.wall]) if (o.gust) o.gust(t, way);
      for (let i = 0; i < 26; i++) {
        const y = between(s.box.y0 + 40, this.L.GY + 40);
        this.flock.add('front', { b: 'dent', x: way > 0 ? s.box.x0 - 20 - random() * 200 : s.box.x1 + 20 + random() * 200, y, vx: way * between(700, 1100), vy: between(-30, 60), t: t + random() * 0.9, d: 1.6, s: between(3, 8), c: [1.6, 1.7, 2], a: 0.8, sway: 10, beat: 7, k: random() * 6 });
      }
    }

    /* ---------- the finger ---------- */

    // What is at (x, y)? In the house's units; X, Y are the same place on the sky.
    find(x, y, X, Y, reach) {
      const o = this.at(x, y, X, Y);
      if (!reach || !(o.kind === 'ground' || o.kind === 'plaster' || o.kind === 'sky')) return o;
      // a finger is wider than it thinks
      for (const r of [reach * 0.55, reach])
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4,
            q = this.at(x + cos(a) * r, y + sin(a) * r, X, Y);
          if (q.tap || q.pose || q === this.street.cat) return q;
        }
      return o;
    }
    at(x, y, X, Y) {
      for (let i = this.fly.length - 1; i >= 0; i--) if (this.fly[i].over && this.fly[i].over(x, y)) return this.fly[i];
      const s = this.street,
        near = s.actors
          .concat(s.kids)
          .filter((a) => a.over && a.over(x, y))
          .sort((a, b) => b.y - a.y);
      if (near.length) return near[0];
      if (s.cat.over(x, y)) return s.cat;
      for (const o of this.wall) if (o.over && o.over(x, y)) return o;
      const p = this.stage.pick(x, y);
      if (p.kind !== 'air') return p;
      if (y > this.L.GY - 3) return { kind: 'ground' };
      if (x > 0 && x < this.L.W && y > -26) return { kind: 'plaster' };
      for (const o of this.high) if (o.over && o.over(x, y, X, Y)) return o;
      return { kind: 'sky' };
    }
    // The finger moved from a to b: whatever has strings may sound.
    sweep(ax, ay, bx, by) {
      let any = false;
      for (const o of this.wall) if (o.strum && o.strum(ax, ay, bx, by)) any = true;
      for (const o of this.standing) if (o.strum && o.strum(ax, ay, bx, by)) any = true;
      return any;
    }
  }
  QH.Play = Play;

  /* ---------- somebody walking through ---------- */

  // o: walk (name), n (pictures), v, y, way, x, to, k (size), up, wide, tall, voice
  class Walker {
    constructor(play, o) {
      this.play = play;
      this.k = 1;
      this.n = 4;
      this.v = 40;
      this.way = 1;
      this.phase = 0;
      this.stop = 0;
      this.lift = 0;
      this.hop = -9;
      this.tall = 40;
      this.wide = 40;
      this.sh = 0.5;
      Object.assign(this, o);
    }
    step(t, dt) {
      if (this.think && this.think(t, dt) === false) return false;
      if (t < this.stop) return true;
      // whoever is still (or already) beside the house hurries a little
      const W = this.play.L.W,
        hurry = this.v < 90 && (this.x < W * 0.09 || this.x > W * 0.91) ? 1.75 : 1,
        v = this.v * hurry * this.way * dt,
        st = (this.play.art.info(this.walk + '-0').stride || this.stride || 34) * this.k;
      this.x += v;
      // (short legs may slip a little rather than whirr)
      this.phase = (this.phase + min(abs(v) / st, dt * 3.2)) % 1;
      if (this.trail) {
        this.gap = (this.gap || 0) + abs(v);
        if (this.gap > this.trail) {
          this.gap = 0;
          this.side = !this.side;
          this.play.street.print(this.x, this.y + (this.side ? 1.6 : -1.6), this.way > 0 ? 0 : PI, t, this.foot || 0.5);
        }
      }
      if (this.onwalk) this.onwalk(t, dt);
      const b = this.play.stage.box;
      return this.way > 0 ? this.x < max(b.x1, this.play.L.W) + this.wide + 30 : this.x > min(b.x0, 0) - this.wide - 30;
    }
    picture(t) {
      if (t < this.stop && this.rest) {
        const l = this.rest;
        return l[floor(t * (this.fps || 3)) % l.length];
      }
      return this.walk + '-' + (floor(this.phase * this.n) % this.n);
    }
    draw(g, art, t) {
      const u = t - this.hop,
        up = this.lift + (u < 0.6 ? sin((u / 0.6) * PI) * (this.high || 12) : 0),
        a = this.a === undefined ? 1 : this.a;
      if (!this.air) QH.shadow(g, this.x, this.y, this.wide * 0.52 * this.k, this.sh * a, this.play.dawn);
      art.draw(this.picture(t), this.x, this.y - up, { sx: this.way * this.k, sy: this.k, a, rot: this.tilt || 0 });
    }
    over(x, y) {
      return abs(x - this.x) < this.wide * 0.55 * this.k + 4 && y < this.y + 6 - this.lift && y > this.y - this.tall * this.k - 6 - this.lift;
    }
  }
  QH.Walker = Walker;
  // From which side somebody comes in, and where that is.
  QH.edge = (stage, way, wide) => (way > 0 ? min(stage.box.x0, 0) - (wide || 40) : max(stage.box.x1, stage.L.W) + (wide || 40));
  void hypot;
  void sign;
  void h;
})(typeof window !== 'undefined' ? window : globalThis);
