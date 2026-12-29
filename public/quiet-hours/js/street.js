/* Quiet Hours: the street.

   The two of you, your snowballs, nobody's cat, the front door and what is
   behind it, the bakery, the small window with your keys in it, the scarf that
   comes out of the knitter's window and the ivy that comes out of the plants'. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash,
    lin = QH.lin;
  const { lerp, clamp, ease } = P;
  const { OW, OH, CH } = QH.dim;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, sign, round } = Math;
  const BEAT = QH.BAR / 4;

  // coats and hats, and what one would call them
  QH.COATS = [
    ['#e8a62a', '#c8302f'],
    ['#d94f8a', '#5a4fb0'],
    ['#4f8fd6', '#f2c14a'],
    ['#7fae4a', '#e0662f'],
    ['#c8402f', '#2f8f8a'],
    ['#9a78cc', '#f0a03a'],
    ['#2f9a8a', '#e85a78'],
    ['#f07f4a', '#3f66a8'],
    ['#f2d24a', '#8a4f9a'],
    ['#e8e2d4', '#c8302f']
  ];
  const SHADOW = [0.012, 0.018, 0.075];

  // A soft shadow on the snow. Everything that stands or flies low has one.
  const shadow = (g, x, y, r, a, dawn) => g.blot(x, y + 0.5, r, r * 0.3, SHADOW, (a === undefined ? 0.5 : a) * (1 - 0.35 * (dawn || 0)));
  QH.shadow = shadow;

  /* ---------- one of the two of you ---------- */

  class Kid {
    constructor(name, dress, tall, off) {
      this.name = name;
      this.dress = dress;
      this.base = [tall, off];
      this.tall = tall;
      this.off = off; // where she stands, seen from the middle between you
      this.big = 1;
      this.x = this.goal = 0;
      this.y = 0;
      this.side = 1; // which arm, which way she faces
      this.thrown = -9;
      this.act = null;
      this.walk = 0;
      this.moving = 0;
      this.wait = 0;
      this.gone = 0;
      this.size = 1;
      this.lift = 0;
      this.hit = -9;
      this.idle = 3 + off * 0.1;
      this.treat = null; // what she is playing with (treats.js)
    }
    // Do something for a while: pose names without her own, so many times a second (or on the beat).
    play(poses, t, secs, o) {
      this.act = { poses, t, end: t + secs, fps: 0, ...(o || {}) };
      this.wait = max(this.wait, t + secs);
    }
    grow(big) {
      this.big = big;
      this.tall = this.base[0] * big;
      this.off = this.base[1] * big;
    }
    get busy() {
      return this.act || this.moving || this.home || this.out || this.treat;
    }
    // What is she doing right now? Returns the name of the picture and which way round.
    pose(t, street) {
      const u = t - this.thrown,
        s = this.side;
      if (this.moving) {
        const st = 1 / 6;
        return ['walk-' + (floor(this.walk / st) % 6), this.way || 1];
      }
      if (this.act) {
        const a = this.act;
        if (t >= a.end) this.act = null;
        else {
          const l = a.poses,
            i = a.fps ? floor(max(0, t - a.t) * a.fps) : floor(t / (BEAT * (a.beats || 0.5)));
          return [l[a.once ? min(l.length - 1, i) : ((i % l.length) + l.length) % l.length], a.way || this.way2 || 1];
        }
      }
      if (u >= 0 && u < 0.42) return [u < 0.11 ? 'wind' : u < 0.21 ? 'throw' : 'through', s];
      if (u > 0.7 && u < 1.2) return ['stoop', s];
      const up = street.awake;
      return ['back-' + (up > 2 ? floor(t / BEAT + this.off * 0.01) & 1 : floor(t * 0.7 + this.off) & 1), 1];
    }
    draw(g, art, t, street) {
      if (this.gone >= 1 || this.hide) return;
      const [p, way] = this.pose(t, street),
        z = t - this.hit,
        bump = z >= 0 && z < 1 ? exp(-z * 5) : 0,
        k = this.size * this.big,
        up = this.lift + abs(sin(z * 9)) * 5 * bump,
        music = street.awake > 3 && !this.moving ? min(1, street.awake / 14) : 0,
        nod = 1 + 0.018 * music * abs(sin((t * PI) / BEAT)),
        a = 1 - this.gone,
        flat = p.startsWith('angel');
      if (!flat && !this.seat) shadow(g, this.x, this.y, 21 * k, 0.55 * a * clamp(1 - up / 60, 0.2, 1), street.stage.dawn);
      g.dye(this.dress[0], this.dress[1]);
      // away from the lamp, and up in the air, she needs a little light of her own
      const far = clamp((abs(this.x - street.L.at.lamp.x) - 110) / 170, 0, 1),
        l = 1 + max(0.3 * far, 0.95 * clamp((this.lift - 30) / 110, 0, 1)) * (1 - 0.8 * street.stage.dawn),
        o = { sx: way * k * (2 - nod), sy: k * nod, a, rot: bump * sin(z * 24) * 0.09 + (this.tilt || 0), tint: [l, l, l] };
      const paint = (n) => n && art.draw(this.name + '-' + n, this.x, this.y - up, o);
      if (paint(p)) this.seen = p;
      // (a picture that is still on its way: she stays as she was, or stands)
      else if (!paint(this.seen) && !paint('back-0')) this.stand(g, k, a);
      g.dye();
    }
    // Until her picture has come.
    stand(g, k, a) {
      const c = lin(this.dress[0]),
        c2 = lin(this.dress[1]),
        T = this.base[0] * k;
      QH.bits.draw(g, 'disc', this.x, this.y - T * 0.32, T * 0.42, T * 0.62, c, a, { rot: 0, lit: 1 });
      QH.bits.draw(g, 'disc', this.x, this.y - T * 0.76, T * 0.36, T * 0.4, c2, a, { rot: 0, lit: 1 });
    }
    // Where the ball leaves her hand.
    hand(art) {
      const q = art.pt(this.name + '-throw', 'hand') || [this.base[0] * 0.2, -this.base[0] * 1.18];
      return [this.x + this.side * q[0] * this.big, this.y + q[1] * this.big];
    }
    over(x, y) {
      return !this.hide && this.gone < 0.5 && abs(x - this.x) < this.tall * 0.27 && y < this.y + 6 - this.lift && y > this.y - this.tall - 4 - this.lift;
    }
    step(t, dt, street) {
      const go = this.goal - this.x;
      this.moving = 0;
      if (this.act && this.act.stay && t < this.act.end) return;
      if (abs(go) > 2 && t > this.wait && t - this.thrown > 0.7) {
        const pace = this.pace || 54,
          v = min(abs(go), pace * dt),
          stride = (street.stage.art.info(this.name + '-walk-0').stride || 34) * this.size * this.big;
        this.x += sign(go) * v;
        this.way = sign(go);
        this.walk = (this.walk + v / stride) % 1;
        this.moving = 1;
        this.trod = (this.trod || 0) + v;
        if (this.trod > 12) {
          this.trod = 0;
          this.foot = !this.foot;
          street.print(this.x, this.y + (this.foot ? 1.5 : -1.5), this.way > 0 ? 0 : PI, t, 0.8);
          if (street.onstep) street.onstep(this);
        }
      }
    }
  }
  QH.Kid = Kid;

  /* ---------- nobody's cat ---------- */

  class Cat {
    constructor(street) {
      this.street = street;
      this.x = 300;
      this.y = 0;
      this.row = 1;
      this.dir = 1;
      this.goal = null;
      this.on = null;
      this.leap = null;
      this.until = 0;
      this.act = null;
      this.walk = 0;
    }
    get L() {
      return this.street.L;
    }
    // 0 is the big cornice, then the ledges, last the street
    ledge(row) {
      return row === 0 ? CH - 3 : row >= this.L.rows ? this.L.GY + 26 : (row + 1) * CH + QH.dim.CORN - 5;
    }
    sill(q) {
      return q.y + OH + 1.5;
    }
    sit(q) {
      this.row = q.row;
      this.x = q.x + 26 + 110 * h(q.row, q.col, 9);
      this.y = this.sill(q);
      this.on = q;
      this.goal = null;
    }
    play(poses, t, secs, o) {
      this.act = { poses, t, end: t + secs, fps: 3, ...(o || {}) };
      this.until = max(this.until, t + secs + 1);
    }
    hop(x1, y1, row, up, d, t) {
      this.leap = { x0: this.x, y0: this.y, x1, y1, row, t, d, up };
      if (x1 !== this.x) this.dir = sign(x1 - this.x);
    }
    step(t, dt) {
      const L = this.L,
        k = this.leap;
      if (k) {
        const u = (t - k.t) / k.d;
        if (u >= 1) {
          this.x = k.x1;
          this.y = k.y1;
          this.row = k.row;
          this.leap = null;
        } else if (u >= 0) {
          this.x = lerp(k.x0, k.x1, u);
          this.y = lerp(k.y0, k.y1, u) - sin(u * PI) * k.up;
        }
        return;
      }
      if (this.act && t < this.act.end) return;
      this.act = null;
      if (!this.goal) {
        if (t > this.until) {
          const st = this.street.stage,
            pool = st.order.filter((w) => w.q !== this.on && abs(w.q.row - this.row) <= 1 && !L.balconies.includes(w.id)),
            dark = pool.filter((w) => !w.awake),
            from = dark.length ? dark : pool;
          if (from.length) this.head(from[floor(h(floor(t), 5, 77) * from.length)].q);
          this.until = t + 14 + 16 * h(floor(t), 6, 77);
        }
        return;
      }
      const q = this.goal,
        lane = this.ledge(this.row),
        tx = q.x + 26 + 110 * h(q.row, q.col, 9);
      if (abs(this.y - lane) > 1 && !(this.row === q.row && abs(this.x - tx) < 2)) return this.hop(this.x + this.dir * 8, lane, this.row, 5, 0.28, t);
      if (this.row !== q.row) {
        const pier = q.x - 18;
        if (abs(this.x - pier) > 3) return this.pad(pier, dt);
        const next = this.row + sign(q.row - this.row);
        return this.hop(this.x + 10, this.ledge(next), next, next < this.row ? 24 : 8, 0.5, t);
      }
      if (abs(this.x - tx) > 2) return this.pad(tx, dt);
      this.hop(tx, this.sill(q), q.row, 9, 0.3, t);
      this.goal = null;
      this.on = q;
      this.until = t + 14 + 16 * h(floor(t), 6, 78);
    }
    head(q, fast) {
      this.goal = q;
      this.on = null;
      this.fast = fast ? 2.4 : 1;
    }
    pad(x, dt) {
      const v = min(abs(x - this.x), 46 * (this.fast || 1) * dt);
      this.dir = sign(x - this.x) || 1;
      this.x += this.dir * v;
      this.walk = (this.walk + min(v / (this.street.stage.art.info('cat-walk-0').stride || 30), dt * 3.4)) % 1;
      this.pacing = true;
    }
    picture(t) {
      if (this.leap) return this.act && this.act.air ? this.act.air : 'cat-leap';
      if (this.act) {
        const a = this.act,
          i = floor(max(0, t - a.t) * a.fps);
        return 'cat-' + a.poses[a.once ? min(a.poses.length - 1, i) : i % a.poses.length];
      }
      if (this.goal) return 'cat-walk-' + (floor(this.walk * 6) % 6);
      const n = floor(t / 9),
        r = h(n, 3, 12),
        u = t - n * 9;
      if (this.street.awake < 2 && r < 0.4) return 'cat-sleep-' + (floor(t * 0.8) & 1);
      if (r > 0.75 && u < 3) return 'cat-lick-' + (floor(t * 4) & 1);
      if (r > 0.6 && r < 0.75) return 'cat-up';
      if (t % 5.3 < 0.16) return 'cat-blink';
      return 'cat-sit-' + [0, 1, 2, 1][floor(t * 2.4) % 4];
    }
    draw(g, art, t) {
      const p = this.picture(t),
        tilt = this.leap ? 0.2 * sign(this.leap.y1 - this.leap.y0) * this.dir : 0;
      if (this.y > this.L.GY) shadow(g, this.x, this.y, 16, 0.5, this.street.stage.dawn);
      else if (!this.leap) g.blot(this.x, this.y, 15, 3, SHADOW, 0.45);
      art.draw(p, this.x, this.y, { sx: this.dir, rot: tilt, tint: [1.12, 1.12, 1.12] });
    }
    over(x, y) {
      return abs(x - this.x) < 21 && y < this.y + 7 && y > this.y - 38;
    }
  }

  /* ---------- the street ---------- */

  class Street {
    constructor(stage) {
      this.stage = stage;
      this.balls = [];
      this.bits = [];
      this.marks = [];
      this.prints = [];
      this.dents = [];
      this.scarf = 0;
      this.ivy = 0;
      this.door = 0;
      this.doorWant = 0;
      this.osgood = 0;
      this.grump = 0;
      this.shutter = 0;
      this.shutterWant = 0;
      this.baker = null;
      this.home = { who: -1 };
      this.awake = 0;
      this.kids = [new Kid('ada', QH.COATS[0].slice(), 72, -25), new Kid('zosia', QH.COATS[1].slice(), 65, 25)];
      this.cat = new Cat(this);
      this.actors = []; // whoever else is out here: {y, draw(g, art, t), over(x, y), ...}
      this.mid = 0;
      stage.on('inside', (g, art, t) => this.inside(g, art, t));
      stage.on('wall', (g, art, t) => this.wall(g, art, t));
      if (QH.tv) stage.on('trim', (g, art, t) => this.drawScarf(g, art, t));
      stage.on('street', (g, art, t) => this.crowd(g, art, t));
      stage.on('front', (g, art, t) => this.air(g, art, t));
    }
    // A new size of window. Only if that means a different house does anybody have to move.
    plant(L) {
      const old = this.L;
      this.L = L;
      for (const o of this.kids) o.grow(this.stage.big);
      if (old && old.kind === L.kind) return;
      this.mid = old ? (this.mid / old.W) * L.W : L.stand;
      for (const o of this.kids) {
        o.x = o.goal = o.home ? L.door.x + L.door.w / 2 : this.mid + o.off;
        o.y = L.road + (o.off < 0 ? 0 : 5);
        o.act = null;
      }
      this.marks = [];
      this.prints = [];
      this.dents = [];
      this.balls = [];
      const c = this.cat;
      c.leap = c.goal = c.act = null;
      const row = max(0, L.cells.dog.row - 1);
      c.sit(L.order.map((id) => L.cells[id]).find((q) => q.row === row && q.col === 1));
      // the way the ivy means to go
      const v = L.cells.plants,
        x0 = v.x - 18;
      this.vine = [];
      for (let i = 0; i <= 60; i++) {
        const y0 = v.y + OH + 10 - i * 11;
        this.vine.push([x0 + 7 * sin(i * 0.55) + 3 * sin(i * 1.3 + 1), max(y0, CH + 26)]);
        if (y0 < CH + 26) break;
      }
      // and one arm that found the ledge
      this.vine2 = [];
      const ly = c.ledge(max(1, v.row - 2)) + 3,
        j = max(
          0,
          this.vine.findIndex((q) => q[1] <= ly + 6)
        ),
        [bx] = this.vine[j];
      for (let i = 0; i < 44; i++) this.vine2.push([bx + i * 11, ly + 3 + 2.4 * sin(i * 0.8) + 7 * exp(-i * 0.8)]);
    }

    /* ---------- throwing ---------- */

    // Who throws at (x, y)? Whoever has her hands free, and is nearer.
    thrower(x, t) {
      const free = this.kids.filter((k) => !k.hide && !k.gone && !k.home && !k.seat && !k.treat),
        ready = free.filter((k) => t - k.thrown > 0.34);
      const l = ready.length ? ready : free;
      if (!l.length) return this.kids[0];
      return l.slice().sort((a, b) => abs(a.x - x) + (t - a.thrown < 1.4 ? 160 : 0) - abs(b.x - x) - (t - b.thrown < 1.4 ? 160 : 0))[0];
    }
    flight(k, x, y) {
      const [a, b] = k.hand(this.stage.art);
      return clamp(0.3 + hypot(x - a, y - b) / 1700, 0.36, 0.95);
    }
    // Throw at (x, y) so that it lands at time `t1`.
    throwAt(k, x, y, t, t1, land) {
      k.side = x >= k.x ? 1 : -1;
      k.thrown = t;
      k.act = null;
      k.moving = 0;
      const from = k.hand(this.stage.art),
        t0 = t + 0.12;
      this.balls.push({ a: from, b: [x, y], t0, t1: max(t1, t0 + 0.12), land, k: h(floor(t * 60), 1, 1), far: y < -90 });
      const { W, lamp, stand } = this.L,
        want = clamp(lerp(stand, x, 0.5), W * 0.3, W * 0.72);
      this.gather(abs(want - lamp) < 40 ? lamp + (want > lamp ? 40 : -40) : want, t + 1.1);
    }
    // A snowball from anywhere to anywhere.
    lob(a, b, t0, t1, land) {
      this.balls.push({ a, b, t0, t1, land, k: h(floor(t0 * 60), 2, 1) });
    }
    gather(x, wait) {
      this.mid = x;
      for (const o of this.kids) {
        if (o.home || o.away || o.treat) continue;
        o.goal = x + o.off;
        o.wait = max(o.wait, wait || 0);
      }
    }
    crumbs(x, y, t, n, up, wide) {
      for (let i = 0; i < n; i++) {
        const s = floor(t * 1000) + i;
        this.bits.push({ x, y, vx: (h(s, i, 1) - 0.5) * (wide || 95), vy: -(up || 32) * h(s, i, 2) - 10, t, r: 0.9 + 2.1 * h(s, i, 3) });
      }
      if (this.bits.length > 260) this.bits.splice(0, this.bits.length - 260);
    }
    mark(x, y, t) {
      this.marks.push({ x, y, t, k: floor(t * 977) % 9999 });
      this.stage.wallUntil = t + 0.25;
      if (this.marks.length > 16) this.marks.shift();
      this.crumbs(x, y, t, 11);
    }
    print(x, y, rot, t, k) {
      this.prints.push([x, y, rot, t, k || 1]);
      if (this.prints.length > 160) this.prints.shift();
    }
    // A finger in the snow.
    dent(x, y, r, t) {
      this.dents.push([x, y, r, t]);
      if (this.dents.length > 900) this.dents.splice(0, 30);
    }

    // In through the front door, quickly enough to be there before it closes.
    goIn(t) {
      const d = this.L.door;
      this.kids.forEach((k, i) => {
        k.act = k.seat = k.treat = k.then = null;
        k.hide = false;
        k.lift = k.tilt = 0;
        k.away = false;
        k.goal = d.x + d.w / 2 - 6 + i * 9;
        k.wait = 0;
        k.home = t + 0.2 + i * 0.5;
        k.pace = max(58, abs(k.goal - k.x) / 3.1);
      });
    }
    // Out again, the next morning.
    comeOut(t) {
      const { door: d, GY, stand } = this.L;
      this.mid = stand;
      this.kids.forEach((k, i) => {
        const T = t + i * 0.55;
        Object.assign(k, { x: d.x + d.w / 2, y: GY - 2, size: 0.9, gone: 1, home: 0, out: T, wait: T + 0.4, goal: stand + k.off, pace: 80, act: null, seat: null, treat: null, then: null, hide: false, away: false, lift: 0, tilt: 0 });
      });
    }
    // The night starts again. The scarf and the ivy do not.
    reset() {
      const L = this.L;
      this.mid = L.stand;
      for (const k of this.kids) Object.assign(k, { x: L.stand + k.off, goal: L.stand + k.off, y: L.road + (k.off < 0 ? 0 : 5), size: 1, gone: 0, home: 0, out: 0, pace: 0, moving: 0, act: null, seat: null, treat: null, then: null, hide: false, away: false, lift: 0, tilt: 0 });
      this.doorWant = 0;
      this.osgood = 0;
      this.shutterWant = 0;
      this.home = { who: -1 };
      this.marks = [];
    }

    /* ---------- one step of everything ---------- */

    step(t, dt, awake) {
      this.awake = awake;
      const w = this.stage.windows;
      if (w.knitter.awake) this.scarf = min(420, this.scarf + (dt / QH.BAR) * 5.2);
      if (w.plants.awake) this.ivy = min(1, this.ivy + dt / (QH.BAR * 60));
      this.door += (this.doorWant - this.door) * (1 - exp(-dt / 0.16));
      if (abs(this.door - this.doorWant) < 0.002) this.door = this.doorWant;
      this.shutter += (this.shutterWant - this.shutter) * (1 - exp(-dt / 0.35));
      if (this.home.who >= 0) this.home.who = min(1, this.home.who + dt / 1.6);
      for (const k of this.kids) {
        k.step(t, dt, this);
        this.enter(k, t, dt);
      }
      this.cat.step(t, dt);
      for (let i = this.actors.length - 1; i >= 0; i--) {
        const a = this.actors[i];
        if (a.step && QH.safe(() => a.step(t, dt), false) === false) this.actors.splice(i, 1);
      }
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (t >= b.t1) {
          this.balls.splice(i, 1);
          if (b.land) QH.safe(() => b.land(t, b));
        }
      }
    }
    // Through the front door, and gone.
    enter(k, t, dt) {
      if (k.out && t > k.out) {
        const u = min(1, (t - k.out) / 1.2),
          { GY, road } = this.L;
        k.gone = 1 - min(1, u * 3);
        k.size = lerp(0.9, 1, u);
        k.y = lerp(GY - 2, road + (k.off < 0 ? 0 : 5), ease(u));
        if (u >= 1) k.out = 0;
      }
      if (!k.home || t <= k.home || abs(k.goal - k.x) > 3 || k.gone >= 1) return;
      const GY = this.L.GY;
      k.y += (GY - 2 - k.y) * (1 - exp(-dt / 0.55));
      k.size = lerp(0.9, 1, clamp((k.y - GY) / 58, 0, 1));
      k.walk = (k.walk + dt * 1.6) % 1;
      if (k.y < GY + 6) k.gone = min(1, k.gone + dt / 0.5);
    }

    /* ---------- behind the house's own openings ---------- */

    inside(g, art, t) {
      const st = this.stage,
        L = this.L,
        dawn = st.dawn,
        amb = (x, y) => st.light.at(x, y, true),
        in_ = (a, l, k) => [a[0] * 0.25 + l * (k || 1.1), a[1] * 0.25 + l * (k || 1.1), a[2] * 0.25 + l * (k || 1.1)];
      // the hallway, Mr. Osgood, the door
      const d = L.door,
        a = amb(d.x + 34, d.y + 40),
        hall = st.lamp.hall.level;
      if (this.door > 0.005) {
        if (!art.draw('hall', d.x, d.y, { lit: 0, tint: in_(a, hall) })) g.fade(d.x, d.y, d.w, d.h, [1 * hall, 0.62 * hall, 0.24 * hall], 1, [0.7 * hall, 0.35 * hall, 0.12 * hall], 1);
        if (this.osgood > 0) art.draw('osgood-' + (this.grump ? 0 : 1), d.x + 22 - (1 - this.osgood) * 40, d.y + d.h - 3, { lit: 0, tint: in_(a, hall, 1.0), sx: 0.94, sy: 0.94 });
      } else g.rect(d.x, d.y, d.w, d.h, [0.01, 0.01, 0.02], 1, 0);
      const k = this.door,
        shake = t - (this.knocked || -9),
        jolt = shake < 0.5 ? sin(shake * 60) * exp(-shake * 9) * 1.2 : 0,
        dt = { lit: 0, tint: a.map((v, i) => v * 1.05 + hall * k * [0.35, 0.22, 0.1][i]) };
      if (!art.draw('door-' + clamp(round(k * 4), 0, 4), d.x + jolt, d.y, dt)) {
        const w = lerp(d.w, 9, ease(k)),
          c = lin('#2f6f5c');
        g.rect(d.x + d.w - w + jolt, d.y + 20, w, d.h - 20, [c[0] * dt.tint[0], c[1] * dt.tint[1], c[2] * dt.tint[2]], 1);
      }
      art.draw('fanlight', d.x, d.y, dt);
      this.drawHome(g, art, t, in_);
      this.drawShop(g, art, t, in_);
      void dawn;
    }
    // Your own window. The keys are on the hook.
    drawHome(g, art, t, in_) {
      const m = this.L.home,
        st = this.stage,
        a = st.light.at(m.x + 46, m.y + 20, true),
        l = st.lamp.mine.level,
        H = this.home,
        tint = in_(a, l, 1.05).map((v, i) => v + [0.02, 0.028, 0.055][i]);
      if (!art.draw('home', m.x, m.y, { lit: 0, tint })) g.rect(m.x, m.y, m.w, m.h, [0.12 * tint[0], 0.2 * tint[1], 0.2 * tint[2]], 1);
      const j = t - (this.jingled || -9),
        sw = 0.05 * sin(t * 1.3) + (j < 3 ? 0.55 * sin(j * 9) * exp(-j * 1.3) : 0),
        kx = m.x + 27,
        ky = m.y + 16.5,
        glint = 0.5 + 0.5 * max(0, sin(t * 1.1));
      if (H.who < 0.4) {
        art.draw('keys', kx, ky, { lit: 0, rot: sw, tint: [0.5 + 0.5 * glint, 0.42 + 0.4 * glint, 0.3 + 0.2 * glint] });
        g.glow(kx, ky + 6, 17, [1, 0.72, 0.26], (0.12 + 0.14 * glint) * (1 - 0.6 * l));
        if (glint > 0.92) QH.bits.draw(g, 'spark', kx + 2, ky + 6, 11, 11, [1.4, 1.2, 0.8], (glint - 0.92) * 9, { rot: 0, add: 1 });
      }
      if (H.who >= 0)
        this.kids.forEach((k, i) => {
          const u = ease(clamp(H.who * 1.6 - i * 0.5, 0, 1));
          g.dye(k.dress[0], k.dress[1]);
          art.draw(k.name + '-bed', m.x + 28 + i * 36, m.y + m.h + 1 + (1 - u) * 40, { lit: 0, tint: in_(a, l, 1).map((v) => v + 0.02) });
          g.dye();
        });
      if (!art.draw('sash-home', m.x, m.y, { lit: 0, tint: [a[0] + 0.5 * l, a[1] + 0.36 * l, a[2] + 0.2 * l] })) g.rect(m.x + 44.6, m.y, 2.8, m.h, [a[0] * 0.8, a[1] * 0.75, a[2] * 0.7], 1);
      if (l < 0.9) g.fade(m.x, m.y, m.w, m.h, [a[0] * 0.05, a[1] * 0.05, a[2] * 0.06], 1, [0, 0, 0], 1, 1, 0, 1);
    }
    drawShop(g, art, t, in_) {
      const b = this.L.pane,
        st = this.stage,
        l = st.lamp.bake.level,
        a = st.light.at(b.x + 60, b.y + 30, true),
        k = this.shutter,
        crop = [0, 0, b.w, b.h],
        tint = in_(a, l, 1.1);
      if (k > 0.01) {
        if (!art.draw('shop', b.x, b.y, { lit: 0, tint, crop })) g.fade(b.x, b.y, b.w, b.h, [0.9 * l, 0.55 * l, 0.2 * l], 1, [0.6 * l, 0.3 * l, 0.1 * l], 1);
        if (this.baker) art.draw(this.baker.pose(t), b.x + this.baker.x, b.y + 49, { lit: 0, tint: in_(a, l, 1), sx: this.baker.way || 1 });
        art.draw('counter', b.x, b.y, { lit: 0, tint, crop });
        g.fade(b.x, b.y, b.w, 8, [0.01, 0.004, 0.01], 0.5, [0.01, 0.004, 0.01], 0);
      }
      const up = ease(k) * (b.h - 5),
        r = t - (this.shook || -9),
        j = r < 0.6 ? sin(r * 70) * exp(-r * 7) * 0.8 : 0,
        s = [a[0] * 1.05 + l * 0.2, a[1] * 1.05 + l * 0.12, a[2] * 1.05];
      if (!art.draw('shutter', b.x + j, b.y - up, { lit: 0, tint: s, crop: [0, up, b.w, b.h] })) {
        const c = lin('#9fb8c4');
        g.rect(b.x, b.y, b.w, b.h - up, [c[0] * s[0], c[1] * s[1], c[2] * s[2]], 1);
      }
    }

    /* ---------- on the wall ---------- */

    wall(g, art, t) {
      const L = this.L,
        st = this.stage;
      // snowballs that missed
      for (const m of this.marks) {
        const age = t - m.t,
          a = clamp(1.6 - age / 40, 0, 1),
          pop = min(1, 0.5 + age * 8);
        if (a > 0 && !art.draw('splat-' + (m.k % 3), m.x, m.y, { rot: h(m.k, 1, 1) * 6, sx: pop * 0.9, sy: pop * 0.9, a, tint: [1.25, 1.25, 1.2] })) g.blot(m.x, m.y, 15 * pop, 14 * pop, [0.5, 0.55, 0.8], a);
      }
      this.drawIvy(g, art, t);
      this.drawBells(g);
      if (!QH.tv) this.drawScarf(g, art, t);
      if (!g.retained && this.cat.y <= L.GY + 2) this.cat.draw(g, art, t);
      void st;
    }
    drawBells(g) {
      const { panel: n, rows, cols, order } = this.L,
        st = this.stage;
      order.forEach((id, i) => {
        const w = st.windows[id],
          x = n.x + (n.w * ((i % cols) + 0.5)) / cols,
          y = n.y + 5 + ((n.h - 8) * (floor(i / cols) + 0.5)) / rows;
        if (w.level > 0.05) {
          g.glow(x, y, 3.4, [1.6, 1.0, 0.4], 0.9 * w.level);
          g.glow(x, y, 1.6, [2, 1.6, 1], w.level);
        }
      });
    }
    drawScarf(g, art, t) {
      if (this.scarf < 3) return;
      const L = this.L,
        q = L.cells.knitter,
        x0 = q.x + 122,
        y0 = q.y + OH + 2,
        drop = L.GY + 10 - y0,
        hang = min(this.scarf, drop),
        free = this.scarf < drop ? 1 : 0.5,
        n = max(2, floor(hang / 12)),
        seg = hang / n,
        tug = t - (this.tugged || -9),
        swing = tug < 3 ? sin(tug * 7) * exp(-tug * 1.4) * 16 : 0,
        sw = (v) => (sin(t * 0.9 + v * 0.02) * 2.6 + swing) * (v / drop) * free,
        p = art.patch('scarf'),
        lit = (y) => st.light.at(x0, y).map((v) => v * 1.05),
        st = this.stage;
      const x9 = L.GY + 12;
      if (p) {
        const V = (v) => {
          const m = ((v % 144) + 144) % 144;
          return p.v0 + ((p.v1 - p.v0) * (m - p.y0)) / (p.y1 - p.y0);
        };
        for (let i = 0; i < n; i++) {
          // the newest row is at the window, so the stripes travel down
          let a = i * seg,
            b = a + seg,
            va = 144 * 20 + a - this.scarf,
            vb = va + seg;
          const c = lit(y0 + a),
            cut = floor(vb / 144) !== floor(va / 144) ? floor(vb / 144) * 144 : null,
            piece = (A, B, U, W) =>
              g.face(p.t, x0 - 6.5 + sw(A), y0 + A, p.u0, U, x0 + 6.5 + sw(A), y0 + A, p.u1, U, x0 + 6.5 + sw(B), y0 + B, p.u1, W, x0 - 6.5 + sw(B), y0 + B, p.u0, W, c[0], c[1], c[2], 1, 0, 0);
          if (cut !== null) {
            const m = a + (cut - va);
            if (m - a > 0.05) piece(a, m, V(va), p.v1);
            if (b - m > 0.05) piece(m, b, p.v0, V(vb));
          } else piece(a, b, V(va), V(vb));
        }
      } else g.rect(x0 - 6.5, y0, 13, hang, lin('#c8402f'), 1, 1);
      g.fade(x0 - 6.5, y0 - 1, 13, 7, [0.01, 0, 0.01], 0.5, [0.01, 0, 0.01], 0);
      const rest = this.scarf - drop;
      if (rest < 0) art.draw('scarf-end', x0 + sw(hang), y0 + hang - 1);
      else {
        shadow(g, x0, x9 + 2, 16 + min(16, rest / 9), 0.5, st.dawn);
        art.draw('scarf-heap-' + min(2, floor(rest / 60)), x0, x9 + 4);
      }
    }
    // Is this where the scarf hangs?
    overScarf(x, y) {
      if (this.scarf < 12) return false;
      const q = this.L.cells.knitter,
        x0 = q.x + 122,
        y0 = q.y + OH + 2;
      return abs(x - x0) < 13 && y > y0 && y < min(this.L.GY + 18, y0 + this.scarf + 8);
    }
    drawIvy(g, art, t) {
      if (this.ivy <= 0) return;
      const grow = (pts, k, seed) => {
        const n = k * (pts.length - 1);
        if (n <= 0.2) return;
        for (let i = 0; i < n; i++) {
          const [x, y] = pts[i],
            f = min(1, n - i),
            b = pts[i + 1] || pts[i];
          g.line(x, y, lerp(x, b[0], f), lerp(y, b[1], f), 2.6, [0.09, 0.13, 0.05].map((v, j) => v * this.stage.light.at(x, y)[j] * 3), 1, 0);
          const s = clamp((n - i) / 4, 0, 1) * (0.62 + 0.5 * h(seed, i, 1));
          for (const v of [-1, 1]) {
            if (h(seed, i, v + 3) < 0.2) continue;
            const q = -PI / 2 + v * (0.9 + 0.5 * h(seed, i, 2)) + 0.05 * sin(t + i);
            art.draw('leaf-' + ((i + v + 1) % 3), x, y, { rot: q, sx: s, sy: s });
          }
        }
      };
      grow(this.vine, min(1, this.ivy * 1.5), 5);
      grow(this.vine2, clamp(this.ivy * 2 - 0.8, 0, 1), 6);
    }

    /* ---------- out in the snow ---------- */

    crowd(g, art, t) {
      // A cat crossing the cornice moves independently of the brickwork.
      if (g.retained && this.cat.y <= this.L.GY + 2) this.cat.draw(g, art, t);
      const dawn = this.stage.dawn,
        dark = [0.03, 0.045, 0.16].map((v) => v * (1 + dawn * 3));
      for (const [x, y, r, t0] of this.dents) {
        const a = clamp(1.4 - (t - t0) / 60, 0, 1);
        if (a <= 0) continue;
        QH.bits.draw(g, 'dent', x - r, y - r * 0.62, r * 2, r * 1.24, dark, 0.62 * a);
      }
      for (const [x, y, r, t0] of this.dents) {
        const a = clamp(1.4 - (t - t0) / 60, 0, 1);
        if (a > 0) QH.bits.draw(g, 'dent', x - r * 0.62, y - r * 0.1, r * 1.24, r * 0.72, [0.9, 0.95, 1.1], 0.16 * a, { lit: 1 });
      }
      for (const [x, y, rot, t0, k] of this.prints) {
        const a = clamp(1.2 - (t - t0) / 70, 0, 1) * 0.42;
        if (a > 0.01) QH.bits.draw(g, 'boot', x, y, 4.2 * k, 7.6 * k, dark, a, { rot: rot + PI / 2 });
      }
      const all = this.actors.concat(this.kids);
      if (this.cat.y > this.L.GY + 2) all.push(this.cat);
      all.sort((a, b) => a.y - b.y);
      for (const a of all) QH.safe(() => a.draw(g, art, t, this));
      // breath
      for (const k of this.kids) {
        const b = (t * 0.25 + k.off * 0.013) % 1;
        if (b < 0 || b > 0.45 || k.gone || k.hide || k.home) continue;
        const q = b / 0.45,
          s = k.way || 1;
        g.blot(k.x + (6 + q * 13) * s, k.y - k.tall * 0.8 - q * 9 - k.lift, 3 + q * 8, 2.4 + q * 6, [0.55, 0.62, 0.85], 0.32 * (1 - q));
      }
    }
    // Is it one of the two of you?
    overKid(x, y) {
      return this.kids.find((k) => k.over(x, y));
    }

    // Snowballs and crumbs, over everything.
    air(g, art, t) {
      const c = [1.5, 1.5, 1.45];
      for (const b of this.balls) {
        if (t < b.t0) continue;
        const u = clamp((t - b.t0) / (b.t1 - b.t0), 0, 1),
          lift = min(120, 24 + hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) * 0.14) * (b.lift === undefined ? 1 : b.lift),
          at = (q) => [lerp(b.a[0], b.b[0], q), lerp(b.a[1], b.b[1], q) - sin(q * PI) * lift],
          [x, y] = at(u),
          r = lerp(1.15, b.far ? 0.36 : 0.78, u) * (b.r || 1);
        for (let i = 1; i < 7; i++) {
          const q = u - i * 0.032;
          if (q <= 0) break;
          const [X, Y] = at(q);
          QH.bits.draw(g, 'dent', X, Y + i, 7 * r * (1 - i / 9), 7 * r * (1 - i / 9), c, 0.55 - i * 0.075, { rot: 0, lit: 1 });
        }
        if (b.pic) art.draw(b.pic, x, y, { rot: t * (b.spin || 7), sx: r, sy: r });
        else if (!art.draw('ball', x, y, { sx: r, sy: r, rot: t * 9, tint: c })) QH.bits.draw(g, 'disc', x, y, 10 * r, 10 * r, c, 1, { rot: 0, lit: 1 });
      }
      for (let i = this.bits.length - 1; i >= 0; i--) {
        const q = this.bits[i],
          a = t - q.t;
        if (a > 1.6 || a < 0) {
          if (a > 1.6) this.bits.splice(i, 1);
          continue;
        }
        const y = q.y + q.vy * a + 150 * a * a;
        if (y > this.L.GY + 90) continue;
        const r = q.r * (1 - a * 0.4) * 2.3;
        QH.bits.draw(g, 'dent', q.x + q.vx * a, y, r, r, q.c || c, 1 - a * 0.6, { rot: 0, lit: q.c ? 0 : 1 });
      }
    }
  }
  QH.Street = Street;
  void cos;
})(typeof window !== 'undefined' ? window : globalThis);
