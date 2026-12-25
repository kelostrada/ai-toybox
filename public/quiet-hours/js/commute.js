/* Quiet Hours: off to work, and home again.

   Nobody in this house would dream of walking. They squeeze out through the
   front door with whatever they were sitting on, and off they go: by bed, by bath,
   by trumpet. They are the cut-outs from the windows (art/cutouts.py), on things
   from art/sprites/wheels.py, drawn as if the window went along with them: every
   x and y here is measured in the window they live in.

   ROLE[flat] has
     mid, ground   the point that rolls along the street
     wide, tall    how much room they take
     v             how fast, in units a second
     beat, hum     what one hears of it, every so many seconds
     look          what it looks like
     acts          what happens when somebody touches them, one after the other:
                   d, say, noise, cues, look, and v (how much faster), high (how far
                   off the ground), tick (every frame), each `a` seconds into it */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, sign, sqrt, random } = Math;
  const { pick, between, INKS } = QH;
  const { seg, hill, over, jelly, plop, pl, RED, BLUE, PINK, GREEN, YELLOW, STEP, zeds, bubble, spout, hat, twinkle } = QH.kit;
  const WHITE = '#fff6e8';
  const ROLE = {};
  const swing = (f, n) => sin((PI * (f.now || f.now0 || 0)) / (STEP * (n || 1)));
  const turnOf = (f, n) => floor((f.now || f.now0 || 0) / (STEP * (n || 1)));

  /* ================= one of them, on the way ================= */

  const DOOR = 1.35;
  class Commuter extends QH.Fun {
    constructor(play, add, id, way, lane, back) {
      super({ id, day: {}, q: { x: 0, y: 0 } }, 'am-idle', play.clock(), { play, stage: play.stage });
      const o = (this.role = ROLE[id]),
        L = play.L;
      this.kind = 'commuter';
      this.play = play;
      this.add = add;
      this.within = false;
      this.k = 1.22 * play.stage.big * (o.size || 1);
      this.way = way;
      this.lane = lane;
      this.back = !!back; // on the way home
      this.n = 0;
      this.went = 0; // how far, in units of the window
      this.size = 1;
      this.smile = -9;
      this.phase = back ? 'go' : o.wall ? 'wall' : 'door';
      this.x = back ? QH.edge(play.stage, way, (o.wide * 0.5 + (o.tail || 0)) * this.k + 20) : L.door.x + L.door.w / 2;
      this.y = back ? lane : L.GY - 2;
      this.hide = false; // somebody else has them just now (daystreet.js)
      this.dead = false;
      this.halt = 0; // until when they have to wait
      this.leapt = null; // { t, d, h }: over something
      this.slid = null; // { t, d, n }: round and round, on the ice
      // some things happen without anybody touching them
      this.self = back || random() < 0.35 ? null : clamp(this.x + way * between(110, 330), L.W * 0.12, L.W * 0.88);
    }
    get flip() {
      return this.way * (this.role.faces || 1);
    }
    // A place in the window, out here in the street.
    at(x, y) {
      return [this.x + this.flip * this.k * (x - this.role.mid), this.y + this.k * (y - this.role.ground) - this.k * (this.up || 0)];
    }
    noise(k, m, v, late) {
      this.play.noise(k, this.x, { m, v, in: late });
    }
    puff(x, y, n, s, c) {
      const [X, Y] = this.at(x, y);
      this.play.puff(X, Y, n, 'front', (s || 1) * this.k * 0.8, c);
    }
    notes(x, y, n) {
      const [X, Y] = this.at(x, y);
      this.play.notes(X, Y, n);
    }
    // True once every so many seconds.
    each(secs, key) {
      const d = (this.due = this.due || {}),
        k = key || 'x';
      if (this.now0 < (d[k] || 0)) return false;
      d[k] = this.now0 + secs;
      return true;
    }

    /* what there is to draw */

    pic(name, x, y, o) {
      return this.art.draw(name, x, y, { tint: this.tint, ...(o || {}) });
    }
    who(id, pose, o) {
      const { g, art } = this,
        q = o || {};
      let n = id + ':cut-' + pose;
      if (!art.at[n]) n = id + ':cut-' + (pose = 'rest');
      const m = id + ':mini-' + pose;
      if ((!this.near || !art.has(n, 4)) && art.has(m, 1)) n = m;
      else if (!art.has(n, 4)) return false;
      const b = this.body(pose, id),
        [px, py] = b[q.on || 'feet'],
        s = q.s || 1,
        v = 0.24 * jelly(this.now - this.bump, 23, 5.5);
      g.push();
      g.move(px + (q.x || 0), py + (q.y || 0));
      g.turn(q.rot || 0);
      g.scale(s * (q.sx || 1) * (q.way || 1) * (1 + v), s * (q.sy || 1) * (1 - v));
      g.move(-px, -py);
      if (q.behind) q.behind(b.face, b);
      art.draw(n, 0, 0, { tint: q.tint || this.tint, a: q.a, crop: q.crop });
      if (q.wear) q.wear(b.face, b);
      g.pop();
      return true;
    }
    // What they sit behind.
    front() {
      const hi = 'day@' + this.id + ':front',
        n = this.near && this.art.has(hi, 4) ? hi : 'day:' + this.id + ':front';
      if (this.art.at[n]) this.art.draw(n, 0, 0, { tint: this.tint });
    }
    // Words have to be read from left to right, even when whoever says them is going left.
    shout(text, x, y, size, a, d, o) {
      if (a < 0 || a > d) return;
      const { g } = this;
      g.push();
      g.move(x, y);
      g.scale(this.flip, 1);
      g.move(-x, -y);
      super.shout(text, x, y, size, a, d, o);
      g.pop();
    }
    // All of it at once: turned, squashed, or somewhere else.
    all(o, fn) {
      const { g, role } = this,
        x = o.px === undefined ? role.mid : o.px,
        y = o.py === undefined ? role.ground : o.py;
      g.push();
      g.move(x + (o.x || 0), y + (o.y || 0));
      g.turn(o.rot || 0);
      g.scale((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1));
      g.move(-x, -y);
      fn();
      g.pop();
    }
    wheels(...l) {
      for (const x of l) this.pic('wheel', x, this.role.ground - 7.3, { rot: this.went / 7.3 });
    }
    seat(name, x, y) {
      this.pic(name, x, y === undefined ? this.role.ground : y);
    }
    // How fast it is.
    dash(k) {
      const { g, role } = this;
      if (k <= 0) return;
      for (let i = 0; i < 6; i++) {
        const u = (this.now * 3.1 + i * 0.37) % 1,
          y = role.ground - 8 - (role.tall - 16) * ((i * 0.618) % 1),
          x = role.mid - role.wide * 0.5 - 4 - 46 * u;
        g.line(x, y, x - 26 * (1 - u) - 6, y, 2.4, [1.7, 1.75, 1.9], 0.75 * k * hill(u), 0, 0.4);
      }
    }
    // What their face is doing when nothing else is.
    get mood() {
      return this.now < this.smile ? 'glad' : this.role.pose || 'rest';
    }
    draw(g, art, t) {
      const { role, k, size } = this,
        a = this.act ? t - this.since : 0,
        u = t - this.t;
      if (this.hide || (this.phase === 'wall' && u < 0)) return;
      this.near = this.play.stage.cam.z * this.play.stage.dpr * k > 4;
      this.set(g, art, t, this.near, null, WHITE3);
      this.up = this.act && this.act.high ? this.act.high(a, this) : role.high ? role.high(this, t) : 0;
      let sx = size,
        sy = size,
        v = 1,
        lean = 0;
      if (this.leapt) {
        const l = this.leapt,
          q = clamp((t - l.t) / l.d, 0, 1);
        this.up += 4 * l.h * q * (1 - q);
      }
      if (this.slid) {
        const s = this.slid,
          q = clamp((t - s.t) / s.d, 0, 1),
          c = cos(TAU * s.n * (1 - (1 - q) * (1 - q)));
        sx *= abs(c) < 0.14 ? 0.14 * (c < 0 ? -1 : 1) : c;
        lean = 0.13 * sin(q * 26) * (1 - q);
      }
      // through the front door
      const fit = min(1, 58 / (role.wide * k * 0.76));
      if (this.phase === 'door') {
        const w = 0.06 * sin(u * 41) * (fit < 1 ? 1 : 0.3);
        if (u < 0.7) (sx *= fit * (1 + w)), (sy *= (fit < 1 ? 1.1 : 1) * (1 - w));
        else {
          const p = plop(u - 0.7, fit < 1 ? 0.5 : 0.16),
            q = over(seg(u, 0.7, 0.84));
          sx *= lerp(fit, 1, q) * p.sx;
          sy *= lerp(fit < 1 ? 1.1 : 1, 1, q) * p.sy;
        }
        v = seg(u, 0, 0.3);
        this.tint = [1, 1, 1].map((c) => c * (0.35 + 0.65 * v));
      } else if (this.phase === 'in') {
        const w = seg(t - this.inAt, 0.35, 0.6);
        sx *= lerp(1, fit, ease(w)) * (1 + 0.06 * w * sin(u * 41));
        sy *= lerp(1, 1.08, w);
        v = 1 - seg(t - this.inAt, 0.95, 1.1);
      }
      if (this.phase === 'wall') v = seg(u, 0, 0.8);
      this.fade = v;
      if (!role.air) QH.shadow(g, this.x, this.y, role.wide * 0.5 * k * clamp(abs(sx), 0.5, 1) * clamp(1 - this.up / 200, 0.35, 1), 0.55 * v * clamp(1 - this.up / 160, 0.3, 1), this.play.dawn);
      g.push();
      g.move(this.x, this.y - this.up * k);
      if (lean) g.turn(lean);
      g.scale(this.flip * k * sx, k * sy);
      g.move(-role.mid, -role.ground);
      if (this.act && a <= this.act.d) this.act.look(this, a);
      else role.look(this, this.mood);
      g.pop();
    }
    over(x, y) {
      const { role, k } = this,
        up = (this.up || 0) * k;
      return !this.hide && abs(x - this.x) < role.wide * 0.5 * k * this.size + 5 && y < this.y + 7 - up && y > this.y - role.tall * k * this.size - 8 - up;
    }

    /* what they do */

    step(t, dt) {
      const { play, role, k } = this,
        L = play.L,
        D = this.add.day,
        door = L.door.x + L.door.w / 2;
      this.now0 = t;
      if (this.dead) return false;
      if (this.hide) return true;
      const a = this.act ? t - this.since : 0;
      if (this.act && a > this.act.d) this.act = null;
      if (this.leapt && t > this.leapt.t + this.leapt.d) {
        this.leapt = null;
        this.noise('thud', 0, 0.4);
        this.puff(role.mid, role.ground - 3, 2, 0.6);
      }
      if (this.slid && t > this.slid.t + this.slid.d) this.slid = null;
      if (this.phase === 'door' || this.phase === 'wall') {
        const u = t - this.t,
          e = ease(seg(u, 0.62, DOOR));
        if (this.phase === 'wall') {
          this.y = lerp(this.y0 === undefined ? L.GY - 2 : this.y0, this.lane, ease(seg(u, 0.4, 1.9)));
          if (u > 1.9) this.phase = 'go';
          return true;
        }
        if (u > 0.7 && !this.out) {
          this.out = true;
          const tight = role.wide * k > 90;
          this.noise('pop', tight ? 0 : 3, tight ? 0.9 : 0.5);
          if (tight) this.noise('boing', 1, 0.6, 0.05);
          this.puff(role.mid, role.ground - 6, tight ? 6 : 2, 0.7);
        }
        this.size = lerp(0.76, 1, e);
        this.y = lerp(L.GY - 2, this.lane, e);
        if (u >= DOOR) (this.phase = 'go'), (this.size = 1);
        return true;
      }
      if (this.phase === 'in') {
        const u = t - this.inAt,
          e = ease(seg(u, 0, 0.5));
        this.y = lerp(this.lane, L.GY - 2, e);
        this.size = lerp(1, 0.76, e);
        if (u < 1.1) return true;
        D.home(this.id);
        return false;
      }
      const W = L.W,
        aside = this.x < W * 0.06 || this.x > W * 0.94,
        pace = t < this.halt && !(D && D.eve) ? 0 : (this.act && this.act.v ? this.act.v(a, this) : (role.pace ? role.pace(this, t) : 1) * (aside ? 1.5 : 1)) * (this.slid ? 1.9 : 1),
        d = role.v * play.stage.big * pace * (D && D.eve ? 2.4 : 1) * dt;
      this.x += this.way * d;
      this.went += d / k;
      if (this.act && this.act.tick) this.act.tick(this, a, t, dt);
      else if (!this.act && role.tick) role.tick(this, t, dt);
      // one hears them coming
      if (role.hum) {
        const n = floor(t / (role.beat || 1));
        if (n !== this.last) {
          this.last = n;
          if (!this.act && !aside) role.hum(this, n);
        }
      }
      if (role.feet) {
        this.trod = (this.trod || 0) + abs(d);
        if (this.trod > role.feet) {
          this.trod = 0;
          this.foot = !this.foot;
          play.street.print(this.x, this.y + (this.foot ? 1.8 : -1.8), this.way > 0 ? 0 : PI, t, 1.1);
        }
      }
      this.greet(t);
      if (this.self !== null && (this.self - this.x) * this.way < 0) {
        this.self = null;
        if (!this.act && !this.n) this.perform(t, true);
      }
      if (this.back) {
        const to = (door - this.x) * this.way;
        if (to < 170 && !this.rang) {
          this.rang = true;
          if (!role.wall) D.door(t, 3.4);
        }
        if (to <= 1 && !this.act) {
          this.x = door;
          this.phase = 'in';
          this.inAt = t;
        } else if (to < -40) this.way = -this.way;
        return true;
      }
      const b = play.stage.box,
        far = (role.wide * 0.5 + (role.tail || 0)) * k + 30;
      if (this.way > 0 ? this.x < max(b.x1, W) + far : this.x > min(b.x0, 0) - far) return true;
      D.gone(this.id);
      return false;
    }
    // Good morning. (Whoever is waved at waves back, if they have a hand free.)
    greet(t) {
      for (const q of this.play.street.kids) {
        if (abs(q.x - this.x) > 78 || this.met === q || q.busy || q.home || q.gone) continue;
        this.met = q;
        if (random() < 0.3) continue;
        q.play(['wave-0', 'wave-1'], t, 1.5, { fps: 6, way: this.x > q.x ? 1 : -1 });
        if (!this.act) this.smile = t + 1.6;
      }
    }
    perform(t, alone) {
      const l = this.role.acts,
        a = l[this.n++ % l.length];
      this.act = a;
      this.since = t;
      this.seed = floor(random() * 9973);
      this.due = null;
      if (a.begin) a.begin(this, t);
      for (const [at, k, m, v] of typeof a.noise === 'function' ? a.noise(this) : a.noise) this.noise(k, m, (v === undefined ? 1 : v) * (alone ? 0.6 : 1), at);
      for (const [at, fn] of a.cues || []) this.play.in(at, (T) => this.act === a && fn(this, T));
      if (alone) return;
      const s = a.say[QH.lang];
      this.play.say({ flat: this.play.L.cells[this.id].flat, title: s[0], line: s[1] }, max(5, a.d + 1.5));
    }
    tap(t, x, y) {
      if (this.phase !== 'go' || (this.act && t - this.since < this.act.d - 0.3)) {
        this.bump = t;
        this.noise('boing', 3, 0.45);
        return;
      }
      this.self = null;
      this.play.sparks(x, y, 5, INKS[0], 50);
      this.perform(t);
    }
  }
  const WHITE3 = [1, 1, 1];

  // Whoever has a hand free.
  const kidsNear = (f, wide) => f.play.street.kids.filter((q) => !q.busy && !q.home && !q.gone && !q.hide && !q.seat && abs(q.x - f.x) < (wide || 1e9)).sort((a, b) => abs(a.x - f.x) - abs(b.x - f.x));
  const crowd = (f, t, poses, secs, o) => {
    for (const q of kidsNear(f)) q.play(poses, t, secs, { fps: 6, way: f.x > q.x ? 1 : -1, ...(o || {}) });
  };
  const giggle = (f, late) => f.play.street.kids.forEach((q, i) => !q.home && !q.gone && f.play.noise('giggle', q.x, { m: q.off < 0 ? 1 : 0, in: (late || 0) + i * 0.24, v: 0.6 }));
  const sunDoes = (f, face, secs) => f.add.sun && f.add.sun.face(face, f.now0, secs);
  // One of the girls, taken along for a while: fn(u, girl) every frame, and then she is put back.
  function borrow(f, q, secs, fn, draw) {
    const { play } = f,
      me = { kind: 'borrowed' },
      t0 = play.clock();
    if (q.busy || q.home || q.gone || q.seat || q.hide) return false;
    q.treat = me;
    q.away = true;
    q.act = q.then = null;
    q.goal = q.x;
    const done = () => {
      if (q.treat === me) {
        q.treat = q.then = null;
        q.away = false;
        q.pace = 0;
      }
      q.lift = q.tilt = 0;
      if (!q.home) q.goal = play.street.mid + q.off;
      return false;
    };
    play.enter({
      kind: 'air',
      get y() {
        return q.y + 1;
      },
      step(t) {
        const u = (t - t0) / secs;
        if (q.treat !== me || q.home || u >= 1) return done();
        fn(u, q, t);
        return true;
      },
      draw(g, art, t) {
        if (draw) draw(g, art, (t - t0) / secs, q, t);
      }
    });
    return true;
  }

  /* ================= how everybody gets there ================= */

  /* ---------- O. Halvorsen, by bed ---------- */

  ROLE.clock = {
    mid: 49,
    ground: 120,
    wide: 98,
    tall: 98,
    v: 46,
    beat: 0.5,
    hum: (f, n) => (f.noise('tick', 1, n % 2 ? 0.4 : 0.6), n % 6 === 0 && f.noise('wheels', 0, 0.2)),
    look(f, pose, o) {
      const ring = o && o.ring,
        j = 1.3 * abs(sin(f.went * 0.17));
      f.me(pose, { y: -8 - j, rot: 0.014 * sin(f.went * 0.11) });
      f.wheels(8, 91);
      f.pic('alarm-' + (floor(f.now * (ring ? 22 : 2)) & 1), 90, 62 - j, { sx: ring || 0.95, sy: ring || 0.95, rot: ring ? 0.16 * sin(f.now * 37) : 0 });
    },
    acts: [
      {
        d: 3.6,
        say: { en: ['Late!', 'The bed has an alarm clock. Nobody has found out how to turn it off.'], pl: ['Spóźnienie!', 'Łóżko ma budzik. Nikt nie wie, jak go wyłączyć.'] },
        noise: [[0, 'alarm'], [0.9, 'alarm'], [1.8, 'alarm'], [0.25, 'gasp'], [0.62, 'skid'], [0.8, 'whoo', 0, 0.8]],
        v: (a) => (a < 0.6 ? 0 : 0.6 + 4.6 * (1 - ease(seg(a, 2.2, 3.6)))),
        tick(f, a) {
          if (a > 0.6 && a < 2.6 && f.each(0.09)) f.puff(6, 116, 1, 0.55);
        },
        look(f, a) {
          const go = seg(a, 0.6, 0.9) * (1 - seg(a, 2.4, 3.2));
          f.dash(go);
          f.all({ rot: -0.13 * go + (a < 0.6 ? 0.03 * sin(a * 60) : 0), px: 8 }, () => ROLE.clock.look(f, a < 3.1 ? 'wow' : 'rest', { ring: 1 + 0.7 * over(seg(a, 0, 0.2)) * (1 - seg(a, 2.6, 2.9)) }));
          f.shout(pl() ? 'DRRRYŃ!' : 'RRRING!', 76, 18, 21, a - 0.05, 2.4, { c: RED });
        }
      },
      {
        d: 3.4,
        say: { en: ['“At the third stroke …”', '… it will be exactly now.'], pl: ['„Zegarynka, słucham.”', '„Jest dokładnie teraz.”'] },
        noise: [[0.1, 'tick', 1], [0.35, 'tick', 1], [0.6, 'tick', 1], [0.85, 'marimba', 75], [1.1, 'marimba', 67], [1.35, 'marimba', 70], [1.6, 'bell', 51, 0.5]],
        v: () => 0.4,
        begin(f) {
          const d = new Date();
          f.time = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
        },
        look(f, a) {
          ROLE.clock.look(f, a > 0.8 ? 'wow' : 'rest');
          f.shout(f.time, 52, 12, 34, a - 0.85, 2.3, { c: YELLOW });
        }
      },
      {
        d: 3.6,
        say: { en: ['Giddy-up!', 'Before it was a bed it was a rocking horse.'], pl: ['Patataj!', 'Zanim zostało łóżkiem, było koniem na biegunach.'] },
        noise: [[0, 'neigh'], ...Array.from({ length: 10 }, (_, i) => [0.7 + i * 0.25, 'hoof', i % 2, 0.8]), [2.2, 'boing', 1, 0.6]],
        v: (a) => (a < 0.6 ? 0 : 2.1),
        high: (a) => (a < 0.7 || a > 3.2 ? 0 : 15 * abs(sin((a - 0.7) * TAU))),
        look(f, a) {
          const r = a < 0.7 ? -0.42 * hill(a / 0.7) : a > 3.2 ? 0 : 0.13 * sin((a - 0.7) * TAU * 2 + 1);
          f.all({ rot: r, px: a < 0.7 ? 8 : 49 }, () => ROLE.clock.look(f, 'wow'));
          f.shout(pl() ? 'IHAHA!' : 'NEIGH!', 92, 22, 19, a - 0.05, 1, { c: YELLOW });
          f.shout(pl() ? 'PATATAJ!' : 'GIDDY-UP!', 50, 10, 17, a - 1.2, 1.7, { c: GREEN });
        }
      }
    ]
  };

  /* ---------- Ida Quist, asleep on the moon ---------- */

  ROLE.astronomer = {
    mid: 106,
    ground: 154,
    wide: 74,
    tall: 116,
    v: 34,
    faces: -1,
    beat: 4,
    hum: (f) => f.noise('snooze', 1, 0.35),
    look(f, pose, o) {
      const q = o || {},
        b = 3 * sin(f.now * 1.9),
        s = 0.62;
      f.pic('moon-' + (q.moon || 'sleep'), 109, 119 + b, { sx: s, sy: s, rot: 0.06 * sin(f.now * 1.3) + (q.spin || 0) });
      if (!q.moon) f.pic('moon-cap', 109, 119 + b, { sx: s, sy: s });
      f.me(pose, { y: b + (q.y || 0), rot: 0.04 * sin(f.now * 1.9 + 1) + (q.rot || 0), on: 'mid' });
      if (!q.moon) {
        zeds(f, 84, 46 + b, 2);
        zeds(f, 134, 104 + b, 2);
      }
    },
    acts: [
      {
        d: 4.8,
        say: { en: ['The moon has remembered something.', 'It belongs up there.'], pl: ['Księżyc coś sobie przypomniał.', 'Jego miejsce jest wyżej.'] },
        noise: [[0, 'gasp'], [0.45, 'slide', 0], [0.9, 'la', 63], [1.4, 'la', 67], [1.9, 'la', 70], [2.4, 'la', 75], [3.2, 'slide', 1], [4.35, 'whump', 0, 0.5]],
        v: () => 1.2,
        high: (a) => 150 * hill(seg(a, 0.4, 4.4)) ** 0.8,
        cues: [[0.7, (f, t) => crowd(f, t, ['point'], 2.4)]],
        tick(f, a) {
          if (a > 0.5 && a < 4 && f.each(0.07)) {
            const [x, y] = f.at(between(90, 128), between(120, 148));
            f.play.sparks(x, y, 1, pick(INKS), 30);
          }
        },
        look(f, a) {
          ROLE.astronomer.look(f, a < 0.6 ? 'wow' : a < 4.4 ? 'glad' : 'rest', { moon: a < 0.7 ? 'wide' : a < 3.6 ? 'happy' : a < 4.4 ? 'yawn' : 'sleep' });
          f.shout(pl() ? 'OJEJ!' : 'OH!', 70, 44, 17, a - 0.1, 0.8, { c: YELLOW });
        }
      },
      {
        d: 3.6,
        say: { en: ['Atishoo!', 'The moon is allergic to mornings.'], pl: ['A psik!', 'Księżyc ma uczulenie na poranki.'] },
        noise: [[0, 'sneeze', 1], [1.3, 'whizz', 0, 0.7], [1.45, 'gasp'], [2.55, 'boing', 1], [2.7, 'snooze', 1, 0.5]],
        cues: [[1.25, (f) => (f.play.gust(f.way, 1.1), giggle(f, 0.5))]],
        v: (a) => (a < 1.25 ? 0.2 : 2.6 * exp(-(a - 1.25))),
        look(f, a) {
          const u = seg(a, 1.28, 2.55),
            j = a < 1.25 ? 1 + 0.12 * seg(a, 0.4, 1.2) : 1;
          f.all({ s: j }, () => ROLE.astronomer.look(f, a < 1.25 ? 'rest' : u < 1 ? 'wow' : a < 3 ? 'glad' : 'rest', { moon: a < 1.25 ? 'sneeze-0' : a < 1.9 ? 'sneeze-1' : a < 3 ? 'happy' : 'sleep', y: -110 * hill(u), rot: TAU * u * -1 }));
          f.shout(pl() ? 'A PSIK!' : 'ATISHOO!', 80, 78, 22, a - 1.25, 1, { c: BLUE });
        }
      },
      {
        d: 3.2,
        say: { en: ['Yawning is catching.', 'Careful.'], pl: ['Ziewanie jest zaraźliwe.', 'Ostrożnie.'] },
        noise: [[0, 'yawn', 0], [1.0, 'yawn', 0, 0.6], [1.6, 'yawn', 0, 0.4]],
        v: () => 0.4,
        cues: [
          [0.9, (f, t) => crowd(f, t, ['gasp'], 1.6)],
          [1.4, (f) => sunDoes(f, 'yawn', 1.8)]
        ],
        look(f, a) {
          f.all({ sy: 1 + 0.07 * hill(a / 1.6), sx: 1 - 0.04 * hill(a / 1.6) }, () => ROLE.astronomer.look(f, 'rest', { moon: a < 1.7 ? 'yawn' : 'sleep' }));
          f.shout(pl() ? 'UAAAAA…' : 'YAAAWN …', 104, 40, 17, a - 0.2, 1.7, { c: BLUE });
        }
      }
    ]
  };
  /* ---------- P. Lovelock, with a tower of paper ---------- */

  ROLE.novelist = {
    mid: 84,
    ground: 118,
    wide: 78,
    tall: 98,
    v: 44,
    beat: 1,
    hum: (f, n) => n % 2 && f.noise('wheels', 1, 0.22),
    look(f, pose, o) {
      const q = o || {},
        r = q.lean === undefined ? 0.06 * sin(f.now * 2.3) + 0.05 * sin(f.went * 0.09) : q.lean,
        j = 0.8 * abs(sin(f.went * 0.2));
      f.seat('seat-office', 78, 114);
      f.me(pose, { y: -j, rot: 0.03 * sin(f.now * 2.3 + 1) });
      if (!q.bare) f.pic('pages-' + (r > 0 ? 1 : 0), 101, 99 - j, { rot: r, sx: 0.92, sy: 0.92 });
    },
    acts: [
      {
        d: 5.4,
        say: { en: ['Four hundred and twelve pages.', 'They know their numbers. They come back in order.'], pl: ['Czterysta dwanaście stron.', 'Umieją liczyć. Wracają po kolei.'] },
        noise: [[0, 'creak', 0], [0.5, 'creak', 1], [1.0, 'gasp'], [1.05, 'paper', 0], [1.2, 'paper', 1], [1.35, 'flap', 0], [3.4, 'flap', 1, 0.6], ...Array.from({ length: 9 }, (_, i) => [3.5 + i * 0.13, 'marimba', 63 + [0, 2, 4, 5, 7, 9, 11, 12, 16][i], 0.6]), [4.75, 'whew', 64]],
        v: (a) => (a < 1 ? 0.5 : 0),
        look(f, a) {
          const n = 26,
            back = seg(a, 3.4, 4.7);
          ROLE.novelist.look(f, a < 0.5 ? 'rest' : a < 4.7 ? 'wow' : 'glad', { lean: a < 1.05 ? 0.5 * sin(a * 7) * a : 0, bare: a > 1.05 && a < 4.75 });
          if (a > 1.05 && a < 4.75)
            for (let i = 0; i < n; i++) {
              // up and out, drifting, and one after the other home
              const u = a - 1.05,
                w = -PI / 2 + (f.r(i, 1) - 0.5) * 4,
                R = (60 + 70 * f.r(i, 2)) * (1 - exp(-u * 3)),
                x = 101 + cos(w) * R + 9 * sin(u * 2 + i),
                y = 60 + sin(w) * R * 0.8 + 10 * u + 5 * sin(u * 3 + i * 2),
                h = ease(clamp(back * 2 - i / n, 0, 1));
              f.pic('page', lerp(x, 101, h), lerp(y, 98 - i * 2.9, h), { rot: lerp(u * (f.r(i, 3) - 0.5) * 7, 0, h), sx: 1, sy: lerp(0.5 + 0.5 * abs(cos(u * 4 + i)), 0.3, h) });
            }
          f.shout(pl() ? 'OJ OJ OJ!' : 'UH-OH!', 70, 22, 19, a - 0.3, 0.9, { c: YELLOW });
          f.shout(pl() ? 'FRRRU!' : 'WHOOSH!', 100, 10, 23, a - 1.05, 0.9, { c: BLUE });
          f.shout(pl() ? 'UFF!' : 'PHEW!', 74, 24, 18, a - 4.7, 0.7, { c: GREEN });
        }
      },
      {
        d: 3.4,
        say: { en: ['An idea!', 'Quick, before it gets away.'], pl: ['Pomysł!', 'Szybko, zanim ucieknie.'] },
        noise: [[0, 'ding'], ...Array.from({ length: 14 }, (_, i) => [0.45 + i * 0.125, i % 6 === 5 ? 'space' : 'key', i % 4, 0.7]), [2.25, 'ding'], [2.4, 'carriage'], [2.9, 'twinkle']],
        v: () => 1.7,
        look(f, a) {
          ROLE.novelist.look(f, a < 0.45 ? 'wow' : a < 2.4 ? 'rest' : 'glad', { lean: 0.1 * sin(a * 25) * (a < 2.3 ? 1 : 0) });
          // it is written into the air
          const l = pl() ? 'ABCĆDŁĘŚŹ?!ŻŻŻ' : 'ABCDEFGH?!XYZ';
          for (let i = 0; i < l.length; i++) {
            const u = a - 0.5 - i * 0.125;
            if (u > 0 && u < 1.1) f.shout(l[i], 108 + 20 * u + 8 * sin(i * 2), 80 - 70 * u, 13, u, 1.1, { c: [YELLOW, PINK, BLUE, GREEN][i % 4], rot: 0.4 * sin(i * 3 + u * 4) });
          }
          if (a < 1.4) f.bit('star5', 80, 26 - 6 * a, 20 * over(seg(a, 0, 0.2)) * (1 - seg(a, 1.1, 1.4)), [2, 1.6, 0.4], 1, { rot: a * 3 });
        }
      },
      {
        d: 3.8,
        say: { en: ['Page 412.', 'It has always wanted to see the world.'], pl: ['Strona 412.', 'Zawsze chciała zobaczyć świat.'] },
        noise: [[0.1, 'paper', 1], [0.5, 'whizz', 0, 0.6], [1.0, 'flap', 0, 0.7], [1.7, 'flap', 0, 0.7], [2.9, 'tweet', 1], [3.1, 'giggle', 0]],
        v: () => 0.7,
        look(f, a) {
          const u = seg(a, 0.45, 3),
            w = u * TAU * 1.5,
            x = 100 + 74 * sin(w) * (1 - u * 0.75),
            y = lerp(80, 30, u) - 42 * hill(u) + 10 * cos(w * 2);
          ROLE.novelist.look(f, u < 1 ? 'wow' : 'glad');
          if (a > 0.3) f.pic('paperbird-' + (u < 1 ? floor(a * 11) % 3 : 1), u < 1 ? x : 78, u < 1 ? y : 26, { sx: (cos(w) > 0 ? 1 : -1) * 1.15, sy: 1.15, rot: 0.15 * sin(a * 4) });
        }
      }
    ]
  };

  /* ---------- Mrs. Adeyemi, and her own weather ---------- */

  ROLE.leak = {
    mid: 100,
    ground: 118,
    wide: 104,
    tall: 134,
    v: 38,
    beat: 0.5,
    hum: (f, n) => (f.noise('drip', 63 + [0, 7, 4, 12][n & 3], 0.5), n % 4 === 1 && f.noise('quack', 0, 0.25)),
    cloud: [118, -14],
    look(f, pose, o) {
      const q = o || {},
        [cx, cy] = this.cloud,
        b = 2 * sin(f.now * 1.6);
      // whoever likes this weather comes along
      if (!q.noducks) {
        const n = floor(f.went / 4.5) & 3;
        f.pic('duck-walk-' + n, 44, 119, { sx: 1.05, sy: 1.05 }) || f.pic('toy-duck', 44, 119 - 3 * abs(sin(f.went * 0.3)));
        for (let i = 0; i < 2; i++) f.pic('duckling-walk-' + ((n + 1 + i) & 3), 25 - i * 16, 119 + i, { sx: 1.1, sy: 1.1 });
      }
      if (q.chair !== false) f.seat('seat-arm', 105, 114 + (q.chairY || 0));
      if (!q.away) f.me(pose, { y: q.y || 0, rot: q.rot || 0, on: 'mid' });
      f.pic('raincloud', cx + (q.cx || 0), cy + b + (q.cy || 0), { sx: 1.7 * (q.puff || 1), sy: 1.7 * (q.puff || 1), tint: q.tint });
      if (q.dry) return;
      for (let i = 0; i < 9; i++) {
        const u = (f.now * 2.3 + i * 0.37) % 1,
          x = 92 + i * 6.6 + (q.cx || 0);
        f.g.line(x, cy + 16 + (q.cy || 0) + 22 * u, x - 0.6, cy + 24 + (q.cy || 0) + 22 * u, 1.5, [0.55, 0.95, 1.5], 0.85, 0, 0.6);
      }
      for (const x of [85, 153]) {
        const u = (f.now * 1.3 + x) % 1;
        f.bit('dent', x, 26 + 88 * u * u, 4.4, [0.7, 1.1, 1.6], 0.95);
      }
    },
    acts: [
      {
        d: 5.2,
        say: { en: ['Up, up and away!', 'The west wind has a weakness for umbrellas.'], pl: ['Hop do góry!', 'Zachodni wiatr ma słabość do parasoli.'] },
        noise: [[0, 'whizz', 0, 0.8], [0.3, 'gasp'], [0.5, 'slide', 0], [1.4, 'harp', 63], [1.6, 'harp', 67], [1.8, 'harp', 70], [2.0, 'harp', 75], [3.6, 'slide', 1], [4.42, 'whump', 0, 0.7], [4.5, 'boing', 2]],
        v: () => 1.1,
        cues: [[0.2, (f) => f.play.gust(f.way, 0.8)], [0.9, (f, t) => crowd(f, t, ['point'], 2.4)]],
        look(f, a) {
          const h = 118 * hill(seg(a, 0.3, 4.4)) ** 0.75,
            p = a > 4.4 ? plop(a - 4.4, 0.3) : { sx: 1, sy: 1 };
          ROLE.leak.look(f, a < 0.7 ? 'wow' : 'glad', { y: -h + (a > 4.4 ? 6 * (1 - p.sy) * 4 : 0), cy: -h, cx: 10 * sin(a * 2), rot: 0.16 * sin(a * 2.2) * seg(a, 0.3, 0.8) * (1 - seg(a, 4, 4.4)), dry: a > 0.3 && a < 4.4 });
          f.shout(pl() ? 'FRUUU!' : 'WHEEE!', 60, 40 - h, 20, a - 0.5, 1.3, { c: BLUE });
        }
      },
      {
        d: 4,
        say: { en: ['Rain, with a chance of ducks.', 'She did say so.'], pl: ['Deszcz, miejscami kaczki.', 'Przecież mówiła.'] },
        noise: (f) => [[0, 'growl', 1, 0.7], ...Array.from({ length: 9 }, (_, i) => [0.62 + i * 0.27, i % 2 ? 'quack' : 'boing', i % 4, 0.65]), [3.2, 'giggle', 0]],
        v: () => 0.5,
        look(f, a) {
          ROLE.leak.look(f, 'wow', { puff: 1 + 0.08 * sin(a * 30) * (a < 3 ? 1 : 0), dry: true, tint: [0.8, 0.82, 0.95] });
          for (let i = 0; i < 9; i++) {
            const u = a - 0.4 - i * 0.27,
              x0 = 94 + 52 * f.r(i, 1),
              s = x0 > 120 ? 1 : -1;
            if (u < 0 || u > 1.7) continue;
            // out of the cloud, off the umbrella, and away
            const v = u - 0.22,
              x = v < 0 ? x0 : x0 + s * (30 + 30 * f.r(i, 2)) * v,
              y = v < 0 ? lerp(-8, 12, (u / 0.22) ** 2) : 12 - 70 * v + 150 * v * v;
            f.pic(i % 4 === 3 ? 'toy-boot' : i % 4 === 1 ? 'toy-sock' : 'toy-duck', x, min(y, 121), { rot: v < 0 ? 0 : y > 121 ? 0 : s * v * 6, sx: s * 0.95, sy: 0.95, a: min(1, (1.7 - u) * 4) });
          }
          f.shout(pl() ? 'KWA KWA KWA!' : 'QUACK QUACK!', 74, 34, 16, a - 0.8, 2, { c: YELLOW });
        }
      },
      {
        d: 5,
        say: { en: ['Brighter later.', 'She has arranged it personally.'], pl: ['Po południu rozpogodzenia.', 'Osobiście załatwiła.'] },
        noise: [[0, 'kiss'], [0.4, 'sparkle'], ...Array.from({ length: 8 }, (_, i) => [0.5 + i * 0.16, 'harp', 63 + [0, 4, 7, 12, 16, 19, 24, 28][i], 0.7]), [2.4, 'la', 70, 0.7], [2.9, 'la', 75, 0.7]],
        v: () => 0.45,
        cues: [[0.8, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 2.4)]],
        look(f, a) {
          const k = ease(seg(a, 0.4, 1.7)),
            v = 0.62 * (1 - seg(a, 4.2, 5)),
            C = [[1.7, 0.35, 0.3], [1.8, 0.85, 0.25], [1.8, 1.6, 0.35], [0.5, 1.5, 0.5], [0.4, 0.95, 1.8], [0.9, 0.5, 1.6]],
            n = 26;
          if (k > 0)
            C.forEach((c, i) => {
              const R = 150 - i * 6.4;
              for (let j = 0; j < n * k; j++) {
                const w0 = PI + (PI * j) / n,
                  w1 = PI + (PI * min(j + 1.04, n * k)) / n;
                f.g.line(100 + cos(w0) * R, 122 + sin(w0) * R * 0.95, 100 + cos(w1) * R, 122 + sin(w1) * R * 0.95, 6.8, c, v, 0, 6.8);
              }
            });
          ROLE.leak.look(f, 'glad', { dry: a > 0.35, tint: [1.25, 1.12, 1.18], cy: -4 * hill(a / 5) });
          if (a > 0.1 && a < 1.2) f.bit('heart', 118, -34 - 16 * a, 17 * over(seg(a, 0.1, 0.3)), INKS[1], 1 - seg(a, 0.9, 1.2));
        }
      }
    ]
  };

  /* ---------- Vacant, straight through the wall ---------- */

  ROLE.ghost = {
    mid: 72,
    ground: 120,
    wide: 72,
    tall: 104,
    v: 40,
    wall: true,
    beat: 2,
    hum: (f, n) => n % 2 && f.noise('hum', 1, 0.2),
    high: (f, t) => 5 + 4 * sin(t * 2.1),
    look(f, pose, o) {
      const q = o || {},
        a = (q.a === undefined ? 0.9 : q.a) * f.fade,
        o1 = { a, s: q.s, sx: q.sx, sy: q.sy, rot: 0.05 * sin(f.now * 2.1) + (q.rot || 0), x: q.x, y: q.y, on: q.on };
      // (in daylight there is not much to see of a ghost, so it is there twice)
      if (pose !== 'wow') f.me(pose, o1);
      f.me(pose, { ...o1, wear: (c) => q.hat === false || pose === 'wow' || hat(f, 'hat-bowler', c, { a: f.fade, y: -(q.tip || 0) }) });
      if (q.case !== false) f.pic('case', 99, 64 + 2 * sin(f.now * 2.1), { rot: 0.12 * sin(f.now * 2.1), a: f.fade });
    },
    acts: [
      {
        d: 3.6,
        say: { en: ['Boo!', 'Sorry. Was that too much?'], pl: ['Buu!', 'Przepraszam. Za głośno?'] },
        noise: [[0, 'hum', 1, 0.6], [0.6, 'boo'], [0.7, 'gasp'], [1.2, 'brr'], [2.3, 'giggle', 0]],
        v: () => 0,
        cues: [
          [0.65, (f, t) => crowd(f, t, ['shiver-0', 'shiver-1'], 1.3, { fps: 12 })],
          [2.0, (f, t) => crowd(f, t, ['laugh'], 1.4)]
        ],
        look(f, a) {
          const big = a < 0.6 ? 1 - 0.3 * seg(a, 0, 0.6) : 1 + 1.0 * over(seg(a, 0.6, 0.8)) * (1 - ease(seg(a, 1.7, 2.1)));
          ROLE.ghost.look(f, a > 0.55 && a < 2 ? 'wow' : a > 2 ? 'glad' : 'rest', { s: big, a: 1, case: a < 0.6 || a > 2.1, rot: a > 0.6 && a < 1.7 ? 0.05 * sin(a * 40) : 0 });
          if (a > 0.6 && a < 2) f.pic('hat-bowler', 72, -40 - 60 * hill(seg(a, 0.6, 2)), { rot: a * 7, sx: 1.1, sy: 1.1 });
          f.shout(pl() ? 'BUUU!' : 'BOOO!', 76, -26, 34, a - 0.62, 1.1, { c: WHITE });
          f.shout(pl() ? 'OJ, SORKI!' : 'OOPS, SORRY!', 80, 8, 14, a - 2.2, 1.2, { c: PINK });
        }
      },
      {
        d: 3.8,
        say: { en: ['Where has it gone?', 'The hat knows the way.'], pl: ['Gdzie się podział?', 'Kapelusz zna drogę.'] },
        noise: [[0, 'slide', 1, 0.6], [0.6, 'hum', 1, 0.4], [1.4, 'hum', 1, 0.4], [2.5, 'pop', 2], [2.6, 'tada']],
        v: () => 1.1,
        look(f, a) {
          const v = a < 2.5 ? 1 - seg(a, 0, 0.5) : over(seg(a, 2.5, 2.7)),
            j = 6 * abs(sin(a * 5.5));
          ROLE.ghost.look(f, a < 2.5 ? 'rest' : 'glad', { a: 0.9 * clamp(v, 0, 1), tip: a < 2.5 ? j : 0, s: a > 2.5 ? 1 + 0.2 * jelly(a - 2.5, 20, 5) : 1 });
          if (a > 0.6 && a < 2.4) f.bit('ask', 106, 22 - 4 * sin(a * 5), 18, [1.8, 1.5, 0.6], 1, { rot: 0.2 * sin(a * 6) });
          f.shout(pl() ? 'A KUKU!' : 'PEEKABOO!', 78, 6, 20, a - 2.55, 1.1, { c: GREEN });
        }
      },
      {
        d: 4.6,
        say: { en: ['Too much air.', 'It happens to the best sheets.'], pl: ['Za dużo powietrza.', 'Zdarza się najlepszym prześcieradłom.'] },
        noise: [[0, 'pump', 0], [0.35, 'pump', 1], [0.7, 'pump', 2], [1.05, 'pump', 3], [1.6, 'pfft'], [2.4, 'pfft', 0, 0.7], [3.7, 'whump', 0, 0.5], [3.9, 'boing', 3]],
        v: () => 0,
        look(f, a) {
          const u = seg(a, 1.6, 3.7),
            s = a < 1.6 ? 1 + 0.17 * min(5, floor(a / 0.35) + over(seg(a % 0.35, 0, 0.2))) : lerp(1.85, 1, u),
            w = u * TAU * 2;
          ROLE.ghost.look(f, a < 1.6 ? 'wow' : u < 1 ? 'wow' : 'glad', {
            s,
            sx: a > 3.7 ? plop(a - 3.7, 0.4).sx : 1,
            sy: a > 3.7 ? plop(a - 3.7, 0.4).sy : 1,
            x: u > 0 && u < 1 ? 90 * sin(w) * (1 - u * 0.5) : 0,
            y: u > 0 && u < 1 ? -90 * hill(u) + 34 * sin(w * 1.5) : 0,
            rot: u > 0 && u < 1 ? w + 1 : 0,
            on: u > 0 && u < 1 ? 'mid' : 'feet',
            case: u === 0 || u === 1
          });
          f.shout(pl() ? 'PFFFFUUU!' : 'PFFFFT!', 74, -14, 22, a - 1.6, 1.5, { c: BLUE });
        }
      }
    ]
  };

  /* ---------- Concha Reyes: every note pushes a little ---------- */

  const toot = (t) => (t / (STEP * 4)) % 1; // one every two seconds
  ROLE.trumpet = {
    mid: 66,
    ground: 124,
    wide: 66,
    tall: 100,
    v: 48,
    faces: -1,
    beat: STEP * 4,
    hum(f) {
      f.play.note('toot', f.x, 53, floor(random() * 4), { v: 0.45 });
      f.puff(104, 58, 1, 0.5);
    },
    pace: (f, t) => 0.35 + 2 * exp(-toot(t) * 4),
    look(f, pose, o) {
      const q = o || {},
        k = exp(-toot(f.now) * 5);
      f.pic('board', 62, 124 - (q.boardY || 0), { rot: q.board || 0 });
      f.me(pose, { rot: (q.rot || 0) - 0.09 * k, y: q.y || 0, sx: q.sx, sy: q.sy });
    },
    acts: [
      {
        d: 2.8,
        say: { en: ['Full blast!', 'It is the quickest way to the station.'], pl: ['Cała naprzód!', 'Tak najszybciej na dworzec.'] },
        noise: [[0, 'gasp'], [0.5, 'toot', 51], [0.5, 'toot', 58], [0.52, 'toot', 63], [0.55, 'fwoosh'], [0.6, 'skid', 0, 0.6]],
        v: (a) => (a < 0.5 ? 0 : 0.5 + 6.6 * exp(-(a - 0.5) * 1.5)),
        cues: [
          [0.5, (f, t) => (f.play.gust(-f.way, 0.9), crowd(f, t, ['cheer-0', 'cheer-1'], 1.8))]
        ],
        tick(f, a) {
          if (a > 0.5 && a < 1.8 && f.each(0.05)) f.puff(108, 56, 1, 1.1 * (2 - a));
        },
        look(f, a) {
          const k = seg(a, 0, 0.45) * (1 - seg(a, 0.5, 0.6));
          ROLE.trumpet.look(f, a < 0.5 ? 'wow' : 'rest', { sx: 1 + 0.25 * k, sy: 1 + 0.1 * k, rot: a > 0.5 ? -0.32 * exp(-(a - 0.5) * 1.6) : 0.06 });
          f.shout(pl() ? 'TRĄĄĄ!' : 'TA-RAAA!', 92, 14, 25, a - 0.5, 1.3, { c: YELLOW });
        }
      },
      {
        d: 3.6,
        say: { en: ['So that’s where it was.', 'It had been missing since Tuesday.'], pl: ['A, tu była!', 'Zaginęła we wtorek.'] },
        noise: [[0.05, 'prrt', 2], [0.65, 'prrt', 0], [1.25, 'prrt', 1], [1.95, 'pop', 0], [1.98, 'quack'], [2.5, 'quack', 0, 0.6], [2.8, 'giggle', 0]],
        v: () => 0,
        cues: [
          [1.95, (f, t) => {
            const [x, y] = f.at(106, 58);
            if (f.add.toy) f.add.toy('duck', x, f.play.L.GY + between(48, 66), t, { vx: -f.way * between(60, 110), vy: 160, y: y });
            f.puff(106, 58, 4, 0.9);
          }]
        ],
        look(f, a) {
          const n = min(2, floor(a / 0.6)),
            k = a < 1.9 ? hill((a % 0.6) / 0.6) * (0.5 + 0.3 * n) : 0;
          ROLE.trumpet.look(f, a < 1.9 ? 'rest' : a < 2.6 ? 'wow' : 'glad', { sx: 1 + 0.14 * k, sy: 1 - 0.07 * k, rot: 0.05 * k * sin(a * 40) });
          // something is on its way
          if (a < 1.95) f.bit('dent', lerp(72, 98, seg(a, 0.2, 1.9)), lerp(58, 58, a), 12 + 9 * k, [1.5, 1.05, 0.35], 0.9);
          f.shout(['PRRT…', 'PRRRT!', pl() ? 'NO DAWAJ!' : 'COME ON!'][n], 100, 26, 14 + 3 * n, (a % 0.6) - 0.03, a < 1.8 ? 0.55 : -1, { c: RED });
          f.shout(pl() ? 'KWAK!' : 'QUACK!', 118, 22, 22, a - 1.98, 1, { c: YELLOW });
        }
      },
      {
        d: 2.4,
        say: { en: ['A kickflip.', 'With brass.'], pl: ['Kickflip!', 'Z trąbką.'] },
        noise: [[0, 'skid', 0, 0.8], [0.25, 'whizz'], [1.1, 'clank', 0, 0.5], [1.15, 'whump', 0, 0.6], [1.3, 'tada']],
        v: () => 2,
        high: (a) => 58 * hill(seg(a, 0.2, 1.1)),
        cues: [[1.1, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 1.6)]],
        look(f, a) {
          const u = seg(a, 0.2, 1.1);
          f.dash(1 - seg(a, 1.2, 2));
          ROLE.trumpet.look(f, 'glad', { board: TAU * ease(u) * 2, boardY: u > 0 && u < 1 ? -10 * hill(u) : 0, rot: u > 0 && u < 1 ? -0.3 * sin(u * TAU) : 0, sx: a > 1.1 ? plop(a - 1.1, 0.3).sx : 1, sy: a > 1.1 ? plop(a - 1.1, 0.3).sy : 1 });
          f.shout('HOP!', 90, 14, 24, a - 0.2, 0.9, { c: GREEN });
        }
      }
    ]
  };

  /* ---------- Teodor Blum, playing all the way ---------- */

  const NOCTURNE = [70, 67, 65, 67, 65, 63, 62, 63, 58];
  ROLE.piano = {
    mid: 106,
    ground: 118,
    wide: 104,
    tall: 90,
    v: 44,
    beat: STEP,
    hum(f, n) {
      f.play.note('toypiano', f.x, 63, [4, 3, 2, 3, 2, 1, 0, 1][n & 7], { v: 0.4 });
      if (n % 3 === 0) f.notes(126, 50, 1);
    },
    pace: (f, t) => 1 + 0.7 * sin((TAU * t) / STEP),
    look(f, pose, o) {
      const q = o || {},
        s = swing(f, 1);
      f.seat('seat-stool', 84, 114);
      f.me(pose, { rot: 0.05 * s + (q.rot || 0), y: q.y || 0 });
      f.pic('upright', 128 + (q.px || 0), 118 - (q.py || 0), { rot: (q.piano || 0) + 0.018 * s, sx: q.fat || 1, sy: (2 - (q.fat || 1)) * (1 + 0.02 * s) });
    },
    acts: [
      {
        d: 4,
        say: { en: ['Presto!', 'It is a nocturne. Just a very quick one.'], pl: ['Presto!', 'To wciąż nokturn. Tylko bardzo szybki.'] },
        noise: (f) => [[0, 'gasp'], ...Array.from({ length: 24 }, (_, i) => [0.4 + i * 0.12, 'toypiano', NOCTURNE[i % 9] + 12 * (floor(i / 9) % 2), 0.6]), [3.4, 'tada']],
        v: (a) => 0.4 + 4 * seg(a, 0.4, 1.2) * (1 - seg(a, 3, 3.8)),
        tick(f, a) {
          if (a > 0.4 && a < 3.3) {
            if (f.each(0.13, 'n')) f.notes(between(90, 130), 44, 1);
            if (f.each(0.12, 'p')) f.puff(76, 112, 1, 0.5);
          }
        },
        look(f, a) {
          const go = seg(a, 0.4, 0.8) * (1 - seg(a, 3, 3.5));
          f.dash(go);
          ROLE.piano.look(f, a < 3.4 ? (floor(a * 9) & 1 ? 'rest' : 'wow') : 'glad', { rot: 0.09 * sin(a * 50) * go, piano: -0.05 * go, fat: 1 + 0.06 * sin(a * 45) * go });
          f.shout('PRESTO!', 104, 14, 22, a - 0.35, 1.6, { c: RED });
          f.shout('BRAWO!', 104, 16, 20, a - 3.4, 0.6, { c: YELLOW });
        }
      },
      {
        d: 3.8,
        say: { en: ['It has wanted to do that for years.', 'Pianos have four legs for a reason.'], pl: ['Marzyło o tym od lat.', 'Pianino nie bez powodu ma nogi.'] },
        noise: [[0, 'neigh'], ...Array.from({ length: 10 }, (_, i) => [0.9 + i * 0.25, 'hoof', i % 2, 0.8]), [3.4, 'clank', 0, 0.4]],
        v: (a) => (a < 0.9 ? 0 : 2.3),
        high: (a) => (a < 0.9 || a > 3.4 ? 0 : 13 * abs(sin((a - 0.9) * TAU))),
        look(f, a) {
          const r = a < 0.9 ? -0.55 * hill(a / 0.9) : a < 3.4 ? 0.12 * sin((a - 0.9) * TAU * 2) : 0;
          // the pianist hangs on
          f.all({ rot: r * 0.7, px: 84 }, () => ROLE.piano.look(f, a < 3.3 ? 'wow' : 'glad', { piano: r, py: a < 0.9 ? 16 * hill(a / 0.9) : 0 }));
          f.shout(pl() ? 'IHAHA!' : 'NEIGH!', 134, 18, 23, a - 0.05, 1.1, { c: YELLOW });
          f.shout(pl() ? 'PATATAJ!' : 'GIDDY-UP!', 100, 8, 18, a - 1.4, 1.7, { c: GREEN });
        }
      },
      {
        d: 3.4,
        say: { en: ['Somebody lives in B flat.', 'It explains the squeak.'], pl: ['Ktoś mieszka w klawiszu B.', 'Stąd to piszczenie.'] },
        noise: [[0, 'clank', 0, 0.5], [0.3, 'toypiano', 70], [0.6, 'squeak', 0], [1.1, 'squeak', 1], [1.6, 'gasp'], [2.0, 'squeak', 2], [2.2, 'giggle', 0]],
        v: () => 0.3,
        look(f, a) {
          const up = over(seg(a, 0.5, 0.75)) * (1 - ease(seg(a, 2.8, 3.1)));
          if (up > 0) f.pic('mouse-peek-' + (a < 1.2 ? 0 : a < 2 ? 1 : 2), 128, 62 - 9 * up, { sx: 1.7, sy: 1.7, rot: 0.1 * sin(a * 6) });
          ROLE.piano.look(f, a < 0.9 ? 'rest' : a < 2.2 ? 'wow' : 'glad', { fat: 1 + 0.12 * jelly(a - 0.3, 22, 5) });
          f.shout(pl() ? 'PIP!' : 'EEK!', 142, 24, 18, a - 0.65, 1.2, { c: PINK });
        }
      }
    ]
  };

  /* ---------- Wren Castellanos, rowing ---------- */

  ROLE.cello = {
    mid: 80,
    ground: 118,
    wide: 66,
    tall: 92,
    v: 44,
    beat: STEP * 2,
    hum: (f, n) => f.play.note('hum', f.x, 39, [0, 2, 1, 3][n & 3], { v: 0.35 }),
    pace: (f) => 0.5 + 1.4 * max(0, swing(f, 1)),
    look(f, pose, o) {
      const q = o || {};
      f.seat('seat-chair', 78, 116);
      f.me(pose, { rot: 0.05 * swing(f, 1) + (q.rot || 0), y: q.y || 0, sx: q.sx });
    },
    acts: [
      {
        d: 4.2,
        say: { en: ['Heave … ho!', 'A bow is only a very thin oar.'], pl: ['Hej … ho!', 'Smyczek to tylko bardzo cienkie wiosło.'] },
        noise: [[0.1, 'hey'], [0.5, 'splash', 0, 0.6], [1.1, 'hey'], [1.5, 'splash', 0, 0.6], [2.1, 'hey'], [2.5, 'splash', 0, 0.6], [3.1, 'hey'], [3.4, 'splash', 0, 0.6]],
        v: (a) => 0.3 + 4.4 * max(0, sin((a - 0.4) * TAU)) ** 2 * (a > 0.4 && a < 4 ? 1 : 0),
        tick(f, a, t) {
          if (a % 1 > 0.45 && a % 1 < 0.7 && f.each(0.05)) {
            const [x, y] = f.at(50, 114);
            f.play.street.crumbs(x, y, t, 4, 90, 120);
          }
        },
        look(f, a) {
          const pull = a % 1 > 0.42;
          f.all({ rot: pull ? -0.13 * hill(((a % 1) - 0.42) / 0.58) : 0.07 }, () => ROLE.cello.look(f, pull ? 'rest' : 'glad'));
          for (let i = 0; i < 4; i++) f.shout(pl() ? ['HEJ…', 'HO!'][+(i % 2)] : ['HEAVE…', 'HO!'][i % 2], 86, 10, 20, a - 0.1 - i, 0.75, { c: [YELLOW, BLUE][i % 2] });
        }
      },
      {
        d: 3.6,
        say: { en: ['Everything trembles.', 'That was the lowest one. Probably.'], pl: ['Wszystko drży.', 'To był najniższy dźwięk. Chyba.'] },
        noise: [[0.1, 'creak', 0, 0.5], [0.6, 'cello', 39], [0.62, 'rumble'], [0.62, 'cello', 27], [1.4, 'clink', 0, 0.6], [2.6, 'whump', 0, 0.5]],
        v: () => 0,
        cues: [
          [0.65, (f, t) => {
            f.play.shake(5);
            for (const w of f.play.stage.order) w.lag += 8 * (w.cur > 0.5 ? 1 : 0.4);
            for (const o of f.play.standing) if (o.gust) o.gust(t, f.way);
            for (const q of f.play.street.kids) q.hit = t;
            crowd(f, t, ['shiver-0', 'shiver-1'], 1.7, { fps: 14 });
          }]
        ],
        look(f, a) {
          const k = seg(a, 0.6, 0.7) * (1 - seg(a, 2, 2.7)),
            j = k * sin(a * 75);
          for (let i = 0; i < 3; i++) {
            const u = seg(a, 0.6 + i * 0.35, 1.7 + i * 0.35);
            if (u > 0 && u < 1) f.bit('rim', 82, 90, 40 + 260 * u, [1.7, 1.3, 0.6], 0.7 * (1 - u));
          }
          f.all({ x: 2.2 * j, sx: 1 + 0.03 * j }, () => ROLE.cello.look(f, a < 0.6 ? 'rest' : a < 2.6 ? 'wow' : 'glad'));
          f.shout('BUUUUMMM…', 84, 6, 26, a - 0.62, 1.9, { c: RED });
        }
      },
      {
        d: 3.6,
        say: { en: ['A pirouette.', 'Nobody has told the cello.'], pl: ['Piruet.', 'Nikt nie uprzedził wiolonczeli.'] },
        noise: [[0, 'skate'], [0.4, 'spin'], [0.5, 'whoo', 0, 0.6], [2.4, 'boing', 0], [2.6, 'tweet', 0, 0.6], [2.9, 'tweet', 1, 0.6]],
        v: () => 0.9,
        look(f, a) {
          const w = a < 2.4 ? 14 * a - 1.6 * a * a : 0;
          ROLE.cello.look(f, a < 2.4 ? 'wow' : 'glad', { rot: a > 2.4 ? 0.13 * sin(a * 7) : 0.05 * sin(a * 9), sx: a < 2.4 ? (cos(w) < 0 ? -1 : 1) * max(0.16, abs(cos(w))) : 1 });
          if (a < 2.3) for (let i = 0; i < 3; i++) f.bit('rim', 80, 60 + i * 26, 96 - 12 * i, [1.5, 1.6, 1.9], 0.22);
          f.birds(79, 26, a - 2.4, 1.2);
          f.shout(pl() ? 'WIIIII!' : 'WHEEEE!', 82, 4, 22, a - 0.3, 1.6, { c: PINK });
        }
      }
    ]
  };

  /* ---------- Lou Marchetti, never on both feet ---------- */

  ROLE.tap = {
    mid: 82,
    ground: 117,
    wide: 54,
    tall: 94,
    v: 46,
    feet: 19,
    beat: STEP / 2,
    hum: (f, n) => f.noise(n % 4 === 3 ? 'heel' : 'toe', 60 + (n & 1), 0.4),
    high: (f) => (f.act ? 0 : 6 * abs(swing(f, 1))),
    look(f, pose, o) {
      const q = o || {},
        n = turnOf(f, 1) & 3;
      f.me(q.pose || (pose === 'glad' ? 'glad' : ['rest', 'wow', 'rest', 'glad'][n]), { rot: 0.09 * swing(f, 2) + (q.rot || 0), sx: q.sx, sy: q.sy, y: q.y, crop: q.crop });
    },
    acts: [
      {
        d: 3.6,
        say: { en: ['Forwards, backwards.', 'It’s the same street.'], pl: ['W przód, czyli w tył.', 'Ulica i tak jest ta sama.'] },
        noise: [[0, 'slide', 1, 0.6], [0.3, 'sparkle'], [1.2, 'slide', 0, 0.6], [2.2, 'slide', 1, 0.6], [2.9, 'tada']],
        v: (a) => (a < 2.9 ? -1.8 : 0),
        cues: [[2.9, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 1.4)]],
        tick(f, a) {
          if (a < 2.8 && f.each(0.06)) {
            const [x, y] = f.at(76, 116);
            f.play.sparks(x, y, 1, pick(INKS), 40);
          }
        },
        look(f, a) {
          const s = floor(a * 3.4) & 1;
          ROLE.tap.look(f, '', { pose: a > 2.9 ? 'glad' : s ? 'rest' : 'glad', rot: a < 2.9 ? 0.16 - 0.09 * swing(f, 2) : -0.06 });
          f.shout(pl() ? 'KSIĘŻYCOWY KROK!' : 'MOONWALK!', 82, 4, pl() ? 14 : 18, a - 0.2, 2, { c: BLUE });
        }
      },
      {
        d: 4.4,
        say: { en: ['A little too fast.', 'The hat is waiting upstairs.'], pl: ['Trochę za szybko.', 'Kapelusz czeka na górze.'] },
        noise: [...Array.from({ length: 13 }, (_, i) => [i * 0.09, i % 3 ? 'toe' : 'heel', 60 + (i % 2), 0.7]), [1.0, 'spin'], [1.2, 'crunch'], [2.7, 'hoot', 0, 0.6], [3.1, 'pop', 0], [3.15, 'tada']],
        v: () => 0,
        tick(f, a, t) {
          if (a > 0.9 && a < 2 && f.each(0.05)) f.play.street.crumbs(f.x, f.y, t, 5, 120, 150);
          if (a > 3.1 && f.each(9)) f.play.street.crumbs(f.x, f.y, t, 20, 160, 170);
        },
        look(f, a) {
          const down = seg(a, 0.9, 1.9),
            up = over(seg(a, 3.1, 3.35)),
            y = 104 * down * (1 - up),
            w = a < 2 ? a * a * 11 : 0;
          if (y < 100) ROLE.tap.look(f, '', { pose: a > 3.1 ? 'glad' : 'wow', y, crop: [-99, -99, 300, 118 - y], sx: a < 2 && a > 0.3 ? (cos(w) < 0 ? -1 : 1) * max(0.2, abs(cos(w))) : 1, rot: a < 2 ? -0.09 * swing(f, 2) : 0 });
          else {
            // all that is left
            const j = a > 2.5 ? 5 * abs(sin(a * 11)) : 0;
            f.me('rest', { y: 74 - j, crop: [-99, -99, 300, 43], on: 'feet' });
            if (a < 2.9) f.bit('ask', 92, 84, 17 * over(seg(a, 2.1, 2.3)), [1.8, 1.5, 0.5], 1, { rot: 0.2 * sin(a * 6) });
          }
          for (let i = 0; i < 7; i++) if (down > 0 && a < 3.4) f.pic('puff-' + (i % 3), 86 + (i - 3) * 9, 116 + (i % 2) * 3, { sx: 0.9 * down, sy: 0.6 * down, rot: i });
          f.shout(pl() ? 'WRRRRR!' : 'WHIRRR!', 78, 2, 20, a - 0.7, 1.1, { c: YELLOW });
          f.shout('TA-DAM!', 78, 0, 23, a - 3.15, 1.1, { c: GREEN });
        }
      },
      {
        d: 3.4,
        say: { en: ['There was a pigeon in the hat.', 'That explains the cooing.'], pl: ['W kapeluszu był gołąb.', 'Stąd to gruchanie.'] },
        noise: [[0.1, 'zip'], [0.35, 'pop', 2], [0.4, 'flap', 1], [0.8, 'coo'], [1.4, 'flap', 0], [2.6, 'boing', 2]],
        v: () => 0.4,
        look(f, a) {
          const u = seg(a, 0.35, 3.2);
          ROLE.tap.look(f, '', { pose: a < 2.6 ? 'wow' : 'glad' });
          if (u > 0 && u < 1) f.pic('pigeon-fly-' + (floor(a * 9) & 1), 80 + 66 * sin(u * TAU) + 40 * u, 22 - 80 * u + 10 * sin(a * 6), { sx: (cos(u * TAU) > -0.2 ? 1 : -1) * 1.35, sy: 1.35 });
          f.shout(pl() ? 'GRUUU!' : 'COOO!', 96, 6, 18, a - 0.7, 1.2, { c: WHITE });
        }
      }
    ]
  };

  /* ---------- Nonna Pia, on two planks ---------- */

  ROLE.knitter = {
    mid: 98,
    ground: 122,
    wide: 86,
    tall: 98,
    v: 58,
    faces: -1,
    beat: STEP,
    hum: (f, n) => f.noise(n % 4 ? 'needle' : 'skate', n & 1, n % 4 ? 0.5 : 0.3),
    pace: (f) => 1 + 0.35 * swing(f, 2),
    look(f, pose, o) {
      const q = o || {};
      // the wool is still tied to her
      if (!q.air) {
        const s = 1.25,
          x = 170 + 6 * swing(f, 2);
        f.g.line(136, 104, x, 108, 1.5, [1.1, 0.22, 0.2], 0.95, 1, 1.5);
        f.pic('yarn', x + 7, 111, { sx: s, sy: s, rot: -f.went / 9 });
      }
      f.pic('skis', 98, 122, { sx: -1.12, sy: 1.12 });
      f.me(pose, { rot: 0.05 * swing(f, 1) + (q.rot || 0), y: q.y || 0 });
    },
    acts: [
      {
        d: 3,
        say: { en: ['Ten points.', 'And she didn’t drop a stitch.'], pl: ['Dziesięć punktów!', 'I ani jednego zgubionego oczka.'] },
        noise: [[0, 'skate'], [0.3, 'whoo', 0, 0.8], [0.35, 'whizz'], [1.5, 'whump'], [1.55, 'boing', 0, 0.6], [1.8, 'tada']],
        v: (a) => (a < 1.5 ? 2.6 : 1),
        high: (a) => 118 * hill(seg(a, 0.25, 1.5)),
        cues: [[1.6, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 1.7)]],
        tick(f, a, t) {
          if (a > 1.5 && f.each(9)) (f.puff(98, 118, 9, 1.1), f.play.street.crumbs(f.x, f.y, t, 16, 110, 160));
        },
        look(f, a) {
          const u = seg(a, 0.25, 1.5),
            p = a > 1.5 ? plop(a - 1.5, 0.3) : { sx: 1, sy: 1 };
          f.all({ rot: -TAU * ease(u), py: u > 0 && u < 1 ? 80 : 122, ...p }, () => ROLE.knitter.look(f, a < 1.5 ? 'wow' : 'glad', { air: a > 0.2 && a < 1.6 }));
          f.shout('HOP!', 60, 14, 23, a - 0.2, 0.9, { c: YELLOW });
          f.shout('10!', 98, 0, 38, a - 1.75, 1.2, { c: GREEN });
        }
      },
      {
        d: 4,
        say: { en: ['It was getting cold.', 'Eleven seconds, bobble included.'], pl: ['Zimno się zrobiło.', 'Jedenaście sekund. Z pomponem.'] },
        noise: [...Array.from({ length: 16 }, (_, i) => [0.1 + i * 0.1, 'needle', i & 1, 0.7]), [1.8, 'whizz', 0, 0.6], [2.5, 'pop', 3], [2.55, 'sparkle'], [2.9, 'giggle', 0]],
        v: () => 0.3,
        begin(f) {
          f.kid = kidsNear(f)[0] || null;
          f.dress = f.kid && pick(QH.COATS.filter((c) => c[1] !== f.kid.dress[1]));
        },
        cues: [
          [2.5, (f, t) => {
            const q = f.kid;
            if (!q) return;
            q.dress = [q.dress[0], f.dress[1]];
            f.play.sparks(q.x, q.y - q.tall * 0.85, 14, null, 90);
            if (!q.busy) q.play(['cheer-0', 'cheer-1'], t, 1.6, { fps: 6 });
          }]
        ],
        look(f, a) {
          const fast = a < 1.75;
          ROLE.knitter.look(f, fast ? 'rest' : 'glad', { rot: fast ? 0.03 * sin(a * 60) : 0 });
          if (fast) for (let i = 0; i < 5; i++) f.bit('spark', 92 + 18 * cos(a * 31 + i * 2), 88 + 12 * sin(a * 27 + i * 3), 13, INKS[i], 0.9, { add: 1, rot: a * 9 });
          if (f.kid && a > 1.75 && a < 2.5) {
            // over to her
            const u = seg(a, 1.75, 2.5),
              [X, Y] = [f.kid.x, f.kid.y - f.kid.tall * 0.92],
              x1 = f.role.mid + ((X - f.x) * f.flip) / f.k,
              y1 = f.role.ground + (Y - f.y) / f.k;
            f.bit('disc', lerp(92, x1, u), lerp(84, y1, u) - 60 * hill(u), 15, QH.lin(f.dress[1]).map((v) => v * 1.4), 1);
            f.bit('rim', lerp(92, x1, u), lerp(84, y1, u) - 60 * hill(u), 16, [1.6, 1.6, 1.6], 0.6);
          }
          f.shout(pl() ? 'GOTOWE!' : 'DONE!', 96, 6, 21, a - 1.7, 1.2, { c: PINK });
        }
      },
      {
        d: 4.2,
        say: { en: ['Asleep.', 'Uphill, too.'], pl: ['Zasnęła.', 'I to pod górkę.'] },
        noise: [[0.2, 'yawn', 0, 0.8], [1.2, 'snooze', 0], [2.6, 'snooze', 0, 0.8], [3.7, 'gasp']],
        v: (a) => (a < 1 ? 0.3 : a < 3.7 ? -0.9 : 0.4),
        look(f, a) {
          ROLE.knitter.look(f, a > 3.7 ? 'wow' : 'rest', { rot: a > 1 && a < 3.7 ? 0.09 * sin(a * 2.2) : 0 });
          if (a > 1 && a < 3.7) zeds(f, 96, 32, 3);
          f.shout(pl() ? 'O!' : 'OH!', 86, 12, 20, a - 3.72, 0.45, { c: YELLOW });
        }
      }
    ]
  };

  /* ---------- the Sørensen twins, still at it ---------- */

  const twin = (f, right, pose, o) => {
    const q = o || {};
    f.all({ px: right ? 139 : 29, py: 117, x: q.x, y: q.y, rot: q.rot, sx: q.sx, sy: q.sy }, () => {
      f.pic('satchel', right ? 153 : 15, 76, { sx: right ? -0.95 : 0.95, sy: 0.95, rot: (right ? 1 : -1) * 0.12 });
      f.me(pose, { crop: right ? [84, -99, 300, 300] : [-99, -99, 84, 300] });
    });
  };
  ROLE.pingpong = {
    mid: 84,
    ground: 117,
    wide: 142,
    tall: 76,
    v: 48,
    beat: STEP * 2,
    hum: (f, n) => (f.noise('bat', n & 1, 0.5), f.noise('table', 0, 0.3, 0.45)),
    ball(f, x, y, s) {
      f.bit('disc', x, y, 7 * (s || 1), [1.9, 1.8, 1.6], 1);
      f.bit('dent', x - 1, y - 1, 3 * (s || 1), [2, 2, 2], 1);
    },
    look(f, pose, o) {
      const q = o || {},
        b = f.now / (STEP * 2),
        u = b % 1,
        j = 5 * abs(swing(f, 0.5)),
        dir = floor(b) & 1;
      twin(f, false, pose, { y: -j, rot: 0.05 * swing(f, 1) });
      twin(f, true, pose, { y: -5 + j, rot: -0.05 * swing(f, 1) });
      if (!q.noball) this.ball(f, lerp(46, 122, dir ? u : 1 - u), 82 - 34 * hill(u));
    },
    acts: [
      {
        d: 5.2,
        say: { en: ['Where is it?', 'It’ll be down again. It always is.'], pl: ['Gdzie ona jest?', 'Zaraz spadnie. Zawsze spada.'] },
        noise: [[0, 'whack', 0], [0.05, 'slide', 0], [1.0, 'hoot', 0, 0.4], [2.5, 'slide', 1], [3.0, 'boing', 0], [3.05, 'whoo', 0, 0.8], [3.9, 'whump', 0, 0.5], [4.1, 'giggle', 0], [4.2, 'giggle', 1]],
        v: () => 0,
        cues: [[3.0, (f, t) => (f.play.shake(3), crowd(f, t, ['laugh'], 1.6))]],
        look(f, a) {
          const y0 = 82 - 460 * seg(a, 0, 0.9),
            land = a - 3,
            h = land > 0 && land < 0.9 ? 78 * hill(land / 0.9) : 0,
            p = land > 0.9 ? plop(land - 0.9, 0.3) : { sx: 1, sy: 1 };
          for (const r of [false, true]) twin(f, r, land > 0 ? 'glad' : a < 0.2 ? 'rest' : 'wow', { y: -h, rot: land > 0 && land < 0.9 ? (r ? -1 : 1) * TAU * (land / 0.9) : 0, ...p });
          if (a < 0.9) ROLE.pingpong.ball(f, 84 + 20 * a, y0);
          if (a > 1 && a < 2.5) for (const x of [29, 139]) f.bit('ask', x, 28 - 3 * sin(a * 5 + x), 18 * over(seg(a, 1, 1.2)), [1.8, 1.5, 0.5], 1, { rot: 0.2 * sin(a * 6 + x) });
          // it has grown up there
          if (a > 2.45) {
            const y = land < 0 ? lerp(-330, 84, seg(a, 2.45, 3) ** 1.6) : 84 - 120 * hill(min(1, land / 1.1)),
              s = land < 0 ? { sx: 1, sy: 1 } : plop(land, 0.4);
            f.pic('toy-ball', 84 + (land > 0 ? 90 * land : 0), y, { sx: 4 * s.sx, sy: 4 * s.sy, rot: a * 4 });
          }
          f.shout(pl() ? 'BACH!' : 'WHACK!', 40, 36, 20, a, 0.8, { c: RED });
          f.shout('BOING!', 84, 20, 30, a - 3, 0.9, { c: YELLOW });
        }
      },
      {
        d: 2.8,
        say: { en: ['Change ends.', 'And back. The other end was colder.'], pl: ['Zmiana stron.', 'I z powrotem. Po tamtej było zimniej.'] },
        noise: [[0.1, 'whizz', 0, 0.6], [0.95, 'whump', 0, 0.4], [1.3, 'whizz', 0, 0.6], [2.15, 'whump', 0, 0.4], [2.3, 'giggle', 1]],
        v: () => 0.7,
        look(f, a) {
          const go = (r) => {
            const u = a < 1.2 ? ease(seg(a, 0.1, 0.95)) : 1 - ease(seg(a, 1.3, 2.15)),
              h = a < 1.2 ? hill(seg(a, 0.1, 0.95)) : hill(seg(a, 1.3, 2.15)),
              top = (a < 1.2) !== r;
            twin(f, r, 'glad', { x: (r ? -110 : 110) * u, y: top ? -72 * h : 0, rot: top ? (r ? -1 : 1) * TAU * u : 0, sy: top ? 1 : 1 - 0.35 * h });
          };
          go(false);
          go(true);
          f.shout('HOP!', 60, 26, 20, a - 0.2, 0.8, { c: GREEN });
          f.shout('HOP!', 108, 26, 20, a - 1.4, 0.8, { c: BLUE });
        }
      },
      {
        d: 4,
        say: { en: ['The bell!', 'Eleven all. To be continued at break.'], pl: ['Dzwonek!', 'Jedenaście do jedenastu. Dokończą na przerwie.'] },
        noise: [[0, 'alarm', 0, 0.8], [0.4, 'gasp'], [0.9, 'patter'], [1.6, 'patter'], [2.3, 'patter'], [0.9, 'whoo', 0, 0.6]],
        v: (a) => (a < 0.8 ? 0 : 1 + 3.4 * (1 - seg(a, 3, 4))),
        tick(f, a) {
          if (a > 0.8 && a < 3.4 && f.each(0.1)) f.puff(a % 0.2 < 0.1 ? 20 : 130, 114, 1, 0.6);
        },
        look(f, a) {
          const run = a > 0.8,
            j = run ? 9 * abs(sin(a * 17)) : 3 * abs(sin(a * 30));
          f.dash(run ? 1 - seg(a, 3, 3.8) : 0);
          twin(f, false, 'wow', { y: -j, rot: run ? 0.2 : 0 });
          twin(f, true, 'wow', { y: -(run ? 9 - j : j), rot: run ? 0.2 : 0 });
          f.shout(pl() ? 'DZYŃ DZYŃ!' : 'DING DING!', 84, 16, 20, a, 0.9, { c: YELLOW });
          f.shout(pl() ? 'BIEGIEM!' : 'RUN!', 84, 14, 21, a - 1, 1.5, { c: RED });
        }
      }
    ]
  };

  /* ---------- Big Anselm, by bath ---------- */

  ROLE.shower = {
    mid: 92,
    ground: 121,
    wide: 118,
    tall: 104,
    v: 42,
    beat: 2,
    hum: (f, n) => (f.noise('tenor', 51 + [0, 4, 7, 12][n & 3], 0.45), f.noise('glub', 0, 0.3, 0.8)),
    rim: 79,
    look(f, pose, o) {
      const q = o || {},
        s = sin(f.now * 2.6),
        j = 0.8 * abs(sin(f.went * 0.15));
      // the man, and in front of him the bath
      if (!q.gone) f.me(pose, { crop: [-99, -99, 400, this.rim - (q.down || 0)], y: -6 - j + (q.down || 0), rot: 0.03 * s, wear: q.wear });
      if (q.between) q.between();
      f.me('rest', { crop: [-99, this.rim, 400, 400], y: -6 - j, rot: 0.018 * s });
      f.wheels(54, 133);
      // some of it goes over the edge
      const u = (f.now * 0.8) % 1;
      for (let i = 0; i < 4; i++) f.bit('dent', 40 - 10 * u - i * 3, 78 - 14 * u + 60 * u * u + i * 2, 5.5 - i, [0.75, 1.15, 1.55], 0.9 * (1 - u));
    },
    acts: [
      {
        d: 4.2,
        say: { en: ['Full steam ahead!', 'The lifeguard is on his way. So is the water.'], pl: ['Cała naprzód!', 'Ratownik już jedzie. Woda też.'] },
        noise: [[0, 'splash'], [0.1, 'putt'], [1.0, 'putt'], [2.0, 'putt'], [0.3, 'fwoosh'], [0.6, 'whoo', 0, 0.7], [2.9, 'splash', 0, 0.8], [3.4, 'quack']],
        v: (a) => 0.3 + 4.6 * seg(a, 0.2, 0.9) * (1 - ease(seg(a, 2.8, 3.8))),
        tick(f, a, t) {
          if (a > 0.3 && a < 3 && f.each(0.06)) {
            const [x, y] = f.at(30, 118);
            f.play.street.crumbs(x, y, t, 3, 100, 90);
          }
        },
        look(f, a) {
          const go = seg(a, 0.2, 0.7) * (1 - seg(a, 2.8, 3.4));
          for (let i = 0; i < 18; i++) {
            const u = (a * 2.3 + i / 18) % 1,
              s = f.r(i, 1);
            if (go > 0) f.bit('dent', 42 - (60 + 60 * s) * u, 108 - (70 + 50 * s) * u + 96 * u * u, 13 * (1 - 0.6 * u), [0.8, 1.2, 1.6], 0.9 * go);
          }
          f.dash(go);
          f.all({ rot: -0.17 * go + 0.02 * sin(a * 40) * go, px: 54 }, () => ROLE.shower.look(f, a < 3.2 ? 'wow' : 'glad'));
          f.shout(pl() ? 'BRRRUM!' : 'VROOOM!', 92, 6, 24, a - 0.25, 1.6, { c: BLUE });
        }
      },
      {
        d: 5,
        say: { en: ['Where did he go?', 'It isn’t even that deep.'], pl: ['Gdzie on jest?', 'Przecież tu nie jest głęboko.'] },
        noise: [[0, 'gasp'], [0.35, 'splash'], [0.8, 'glub'], [1.4, 'bubble', 0], [1.8, 'bubble', 2], [2.2, 'bubble', 1], [2.6, 'glub', 0, 0.8], [3.4, 'splash'], [3.5, 'tada']],
        v: () => 0.7,
        look(f, a) {
          const under = a > 0.3 && a < 3.4,
            d = a < 3.4 ? 80 * ease(seg(a, 0.25, 0.5)) : 80 * (1 - over(seg(a, 3.4, 3.65)));
          ROLE.shower.look(f, a < 1 ? 'wow' : 'glad', {
            down: d,
            wear: a > 3.45 ? (c) => (f.pic('hat-diver', c[0], c[1], { sx: 1.05, sy: 1.05 }), f.pic('toy-duck', c[0], c[1] - 19, { rot: 0.12 * sin(a * 8) })) : null,
            between: under && (() => {
              // only the brush is still looking round
              const k = over(seg(a, 1.1, 1.4)) * (1 - seg(a, 3, 3.3)),
                x = 92 + 26 * sin(a * 1.9);
              if (k > 0) f.pic('brush', x, 78 - 26 * k, { rot: PI / 2, sx: 0.8, sy: 0.8 });
              if (k > 0) f.bit('disc', x + 3, 74 - 26 * k, 6, [0.2, 0.25, 0.35], 1);
            })
          });
          if (under) for (let i = 0; i < 7; i++) {
            const u = (a * 0.9 + i / 7) % 1;
            bubble(f, 66 + 52 * f.r(i, 4), 74 - 46 * u, 5 * (0.5 + f.r(i, 5)) * min(1, u * 5), min(1, (1 - u) * 4));
          }
          if (a > 0.3) spout(f, 14, a - 0.32, 92, 72, 0, -140, 200, 7);
          if (a > 3.4) spout(f, 16, a - 3.4, 92, 72, 0, -150, 190, 7);
          f.shout(pl() ? 'PLUM!' : 'SPLASH!', 92, 18, 24, a - 0.35, 0.8, { c: BLUE });
          f.shout('TA-DAM!', 92, 2, 22, a - 3.55, 1.2, { c: YELLOW });
        }
      },
      {
        d: 4.6,
        say: { en: ['Thar she blows!', 'A whale of a time. For the duck, mostly.'], pl: ['Uwaga, wieloryb!', 'Kaczka jest zachwycona.'] },
        noise: [[0, 'glub'], [0.5, 'spray', 0], [0.9, 'spray', 1], [1.3, 'spray', 2], [1.7, 'spray', 0], [2.1, 'spray', 1], [2.5, 'spray', 2], [0.7, 'quack'], [1.6, 'quack', 0, 0.7], [3.4, 'splash'], [3.5, 'quack']],
        v: () => 0.6,
        look(f, a) {
          const h = 92 * over(seg(a, 0.45, 0.9)) * (1 - ease(seg(a, 2.9, 3.4))) + (a > 0.9 && a < 2.9 ? 7 * sin(a * 7) : 0),
            x = 92,
            y0 = 30;
          ROLE.shower.look(f, a < 0.5 ? 'wow' : 'glad');
          if (h > 2) {
            const { g } = f;
            for (let i = -3; i <= 3; i++) g.line(x + i * 1.6, y0, x + i * 2.6, y0 - h, 4.4, [0.75, 1.15, 1.6], 0.42, 0, 5.5);
            for (let i = 0; i < 16; i++) {
              const u = (a * 1.7 + i / 16) % 1,
                s = i % 2 ? 1 : -1;
              f.bit('dent', x + s * (6 + 40 * u * f.r(i, 2)), y0 - h - 12 * hill(u * 1.4) + (h + 20) * u * u, 6 * (1 - 0.4 * u), [0.8, 1.2, 1.6], 0.95);
            }
            f.pic('toy-duck', x, y0 - h + 4, { sx: 1.25, sy: 1.25, rot: 0.25 * sin(a * 6) });
          }
          f.shout(pl() ? 'FONTANNA!' : 'WHOOSH!', 92, 24, 18, a - 0.5, 1.1, { c: BLUE });
          f.shout(pl() ? 'KWAAAK!' : 'QUAAACK!', 132, y0 - h - 6, 15, a - 1.7, 1.1, { c: YELLOW });
        }
      }
    ]
  };

  /* ---------- the Pikes, in their company car ---------- */

  ROLE.fish = {
    mid: 87,
    ground: 118,
    wide: 90,
    tall: 94,
    v: 42,
    beat: 1,
    hum: (f, n) => (f.noise('bubble', n % 3, 0.35), n % 3 === 0 && f.noise('wheels', 1, 0.2)),
    look(f, pose, o) {
      const q = o || {},
        s = 0.8,
        b = 2.2 * sin(f.now * 1.7);
      f.pic('bowl-back', 87, 118);
      if (!q.gone) f.me(pose, { on: 'mid', x: (q.x || 0) + 1.5 * sin(f.now * 1.1), y: -6 + b + (q.y || 0), s: s * (q.s || 1), sx: q.sx, rot: 0.05 * sin(f.now * 1.7 + 1) + (q.rot || 0) });
      for (let i = 0; i < 4; i++) {
        const u = (f.now * 0.5 + i / 4) % 1;
        bubble(f, 112 + 5 * sin(u * 7 + i), 78 - 40 * u, 3 * min(1, u * 4), min(1, (1 - u) * 4) * 0.9);
      }
      f.pic('bowl-front', 87, 118);
    },
    acts: [
      {
        d: 3,
        say: { en: ['A quick breath of air.', 'Water, he says, is better.'], pl: ['Łyk świeżego powietrza.', 'Woda jednak lepsza.'] },
        noise: [[0, 'splash'], [0.1, 'slide', 0], [0.7, 'slide', 1], [1.35, 'splash'], [1.5, 'glub'], [2.0, 'giggle', 0]],
        v: () => 1,
        cues: [[1.4, (f, t) => crowd(f, t, ['laugh'], 1.4)]],
        look(f, a) {
          const u = seg(a, 0.05, 1.35);
          if (u > 0 && u < 1) {
            f.pic('bowl-back', 87, 118);
            f.pic('bowl-front', 87, 118);
            f.me('wow', { on: 'mid', y: -6 - 128 * hill(u), x: 20 * sin(u * TAU), rot: TAU * u * 1.5 * 0.667, s: 0.95 });
          } else ROLE.fish.look(f, 'glad', { sx: 1 + 0.25 * jelly(a - 1.35, 20, 4) });
          if (a < 1.2) spout(f, 14, a, 87, 40, 0, -120, 170, 7);
          if (a > 1.35) spout(f, 18, a - 1.35, 87, 40, 0, -150, 210, 8);
          f.shout('HOP!', 60, 14, 22, a - 0.05, 0.8, { c: GREEN });
          f.shout(pl() ? 'PLUSK!' : 'SPLASH!', 92, 14, 26, a - 1.38, 0.9, { c: BLUE });
        }
      },
      {
        d: 5.4,
        say: { en: ['Somebody has been picked up.', 'Bubbles are the lifts of the sea.'], pl: ['Ktoś tu odlatuje.', 'Bąbelki to takie morskie windy.'] },
        noise: [[0, 'glub'], [0.3, 'bubble', 0], [0.6, 'bubble', 1], [0.9, 'bubble', 2], [1.7, 'gasp'], [4.62, 'pop', 0], [4.9, 'giggle', 0]],
        v: (a) => (a < 1 ? 0 : 0.15),
        begin(f) {
          f.kid = kidsNear(f, 420)[0] || null;
          f.r1 = 0;
        },
        cues: [
          [1.7, (f) => {
            const q = f.kid,
              { stage } = f.play;
            if (!q) return;
            const y0 = q.y;
            borrow(f, q, 3.3, (u, k, t) => {
              const h = u < 0.88 ? 100 * ease(u / 0.88) : 100 * (1 - ((u - 0.88) / 0.12) ** 2);
              k.lift = h + (u < 0.88 ? 3 * sin(t * 3) : 0);
              k.tilt = u < 0.88 ? 0.22 * sin(t * 2.2) : 0;
              if (!k.act && u < 0.85) k.play(['cheer-0', 'cheer-1'], t, 3, { fps: 4, stay: true });
              if (u > 0.88 && !k.popped) {
                k.popped = true;
                f.play.sparks(k.x, y0 - 130, 12, [0.8, 1.2, 1.6], 110);
                k.play(['laugh'], t, 1.5);
              }
            }, (g, art, u, k, t) => {
              if (u > 0.88) return void (k.popped = u < 1 ? k.popped : false);
              k.popped = false;
              const r = 52 * stage.big * over(min(1, u * 12)),
                y = k.y - k.lift - k.tall * 0.5,
                w = 0.03 * sin(t * 9);
              QH.bits.draw(g, 'disc', k.x, y, r * 2 * (1 + w), r * 2 * (1 - w), [0.7, 1.0, 1.3], 0.18, { rot: 0 });
              QH.bits.draw(g, 'rim', k.x, y, r * 2.1 * (1 + w), r * 2.1 * (1 - w), [1.1, 1.4, 1.7], 0.85, { rot: 0 });
              QH.bits.draw(g, 'dent', k.x - r * 0.42, y - r * 0.45, r * 0.6, r * 0.42, [2, 2, 2], 0.85, { rot: -0.6 });
            });
          }]
        ],
        look(f, a) {
          ROLE.fish.look(f, a < 1 ? 'wow' : 'glad');
          const q = f.kid;
          if (a < 1) bubble(f, 104, 56 - 22 * a, 16 * over(a), 1);
          else if (a < 1.7 && q) {
            const u = ease(seg(a, 1, 1.7)),
              x1 = f.role.mid + ((q.x - f.x) * f.flip) / f.k,
              y1 = f.role.ground + (q.y - q.tall * 0.5 - f.y) / f.k;
            bubble(f, lerp(104, x1, u), lerp(34, y1, u) - 40 * hill(u), lerp(16, 40, u), 1);
          } else if (a < 1.7) bubble(f, 104, 34 - 90 * (a - 1), 16, 1 - seg(a, 1.5, 1.7));
          f.shout('BLUB!', 80, 10, 20, a - 0.1, 0.8, { c: BLUE });
        }
      },
      {
        d: 3.8,
        say: { en: ['Rush hour.', 'Always the same roundabout.'], pl: ['Godzina szczytu.', 'I ciągle to samo rondo.'] },
        noise: [[0, 'spin'], [0.4, 'glub'], [1.2, 'glub', 0, 0.8], [1.8, 'spin', 0, 0.7], [2.9, 'boing', 1], [3.0, 'tweet', 2, 0.6]],
        v: () => 0.6,
        look(f, a) {
          const w = a < 2.8 ? a * a * 3.4 : 0,
            c = cos(w);
          f.all({ rot: a < 2.8 ? 0.06 * sin(w) : 0 }, () => ROLE.fish.look(f, a < 2.8 ? 'wow' : 'glad', a < 2.8 ? { x: 15 * sin(w), sx: (c < 0 ? -1 : 1) * max(0.35, abs(c)), s: 0.85 } : { rot: 0.2 * sin(a * 7) }));
          if (a < 2.8) for (let i = 0; i < 3; i++) f.bit('rim', 87, 50 + i * 13, 66 - i * 6, [1.0, 1.4, 1.7], 0.3, { rot: w + i });
          f.birds(87, 26, a - 2.85, 0.95);
          f.shout(pl() ? 'WIIIIIR!' : 'WHIRRRL!', 87, 6, 20, a - 0.4, 1.8, { c: BLUE });
        }
      }
    ]
  };

  /* ---------- Oriane Duval, and guests ---------- */

  // The glasses on her table, and where they stand. Three more have got down and hop along behind.
  const CUPS = [19.5, 36, 52, 115.5, 131.5, 148.5];
  const glass = (f, x, y, i, r, s) => {
    const { g } = f,
      k = s || 1,
      c = CUPS[i % 6],
      hi = 'day@glasses:front';
    g.push();
    g.move(x, y);
    g.turn(r || 0);
    g.scale(k, k);
    g.move(-c, -83);
    f.pic(f.near && f.art.has(hi, 4) ? hi : 'day:glasses:front', 0, 0, { crop: [c - 6.3, 62, c + 6.3, 82.8] });
    g.pop();
  };
  const HOPS = [-9, -25, -41];
  ROLE.glasses = {
    mid: 84,
    ground: 118,
    wide: 166,
    tail: 50,
    tall: 104,
    v: 38,
    beat: STEP,
    hum: (f, n) => f.play.note('glass', f.x, 75, [0, 2, 4, 2, 5, 4, 2, 1][n & 7], { v: 0.3 }),
    look(f, pose, o) {
      const q = o || {},
        tip = f.now % 4 < 0.3 && !f.act ? hill((f.now % 4) / 0.3) : 0;
      if (tip > 0 && f.each(1, 'h')) f.noise('hic', 0, 0.5);
      if (!q.alone) HOPS.forEach((x, i) => glass(f, x, 118 - 11 * abs(sin(PI * (f.now / STEP) + i * 0.7)), i + 2, 0.16 * sin(f.now * 6 + i), 1.25));
      f.wheels(15, 153);
      f.me(pose, { free: true, crop: q.up ? undefined : [-99, -99, 300, 107], y: -7 * tip + (q.y || 0), rot: 0.035 * swing(f, 2) + (q.rot || 0), sx: q.sx, sy: (q.sy || 1) * (1 + 0.05 * tip), wear: (c) => q.bare || hat(f, 'hat-cake', c, { y: -4 * tip, rot: 0.05 * swing(f, 2) }) });
      f.front();
    },
    acts: [
      {
        d: 3.2,
        say: { en: ['Hic.', 'That was the good year.'], pl: ['Hyk!', 'To był ten dobry rocznik.'] },
        noise: [[0.1, 'gasp'], [0.5, 'hic', 1], [0.55, 'boing', 1], [1.6, 'clink', 0], [1.75, 'clink', 0, 0.8], [1.9, 'clink', 0, 0.6], [2.1, 'squish'], [2.3, 'giggle', 0]],
        v: () => 0.4,
        cues: [[0.5, (f, t) => (f.play.shake(3), crowd(f, t, ['laugh'], 2))]],
        look(f, a) {
          const u = seg(a, 0.5, 1.6),
            h = 96 * hill(u);
          HOPS.forEach((x, i) => {
            const v = seg(a, 0.5, 1.45 + i * 0.12);
            glass(f, x, 118 - (70 + 17 * i) * hill(v), i + 2, v > 0 && v < 1 ? TAU * v * (i % 2 ? 1 : -1) : 0, 1.25);
          });
          ROLE.glasses.look(f, a < 0.5 ? 'rest' : a < 1.7 ? 'wow' : 'glad', { alone: true, up: h > 6, y: -h, sy: a < 0.5 ? 1 - 0.14 * seg(a, 0.1, 0.5) : a > 1.6 ? plop(a - 1.6, 0.3).sy : 1.06, bare: a > 0.5 && a < 1.95 });
          // the cake stays up there a little longer
          if (a > 0.5 && a < 1.95) f.pic('hat-cake', 85, 14 - 135 * hill(seg(a, 0.5, 1.95)), { rot: 0.5 * sin(a * 9) });
          f.shout(pl() ? 'HIIIK!' : 'HIIIC!', 116, 20, 30, a - 0.5, 1, { c: PINK });
        }
      },
      {
        d: 3.8,
        say: { en: ['Cheers!', 'Speech! No? Then not.'], pl: ['Na zdrowie!', 'Przemowa! Nie? To nie.'] },
        noise: [[0, 'zip', 0, 0.6], [0.7, 'clink'], [1.1, 'clink'], [1.5, 'clink'], [1.55, 'tada'], [1.9, 'sparkle'], [3.0, 'clink', 0, 0.6]],
        v: () => 0.2,
        cues: [[1.5, (f, t) => {
          const [x, y] = f.at(84, 10);
          for (let i = 0; i < 4; i++) f.play.sparks(x, y, 7, INKS[i], 150);
          crowd(f, t, ['cheer-0', 'cheer-1'], 1.7);
        }]],
        look(f, a) {
          const up = ease(seg(a, 0, 0.6)) * (1 - ease(seg(a, 2.9, 3.5))),
            ring = (back) => {
              for (let i = 0; i < 3; i++) {
                const w = a * 3 + (i * TAU) / 3,
                  R = 44 - 26 * hill(seg((a * 2.5) % 1, 0, 0.5)) * (a > 0.6 && a < 1.7 ? 1 : 0);
                if (sin(w) < 0 !== back) continue;
                glass(f, lerp(HOPS[i], 84 + cos(w) * R, up), lerp(118, 50 + sin(w) * 9, up), i + 2, 0.25 * cos(w) * up, lerp(1.25, 1.35, up));
              }
            };
          ring(true);
          ROLE.glasses.look(f, 'glad', { alone: true, y: -3 * abs(sin(a * 6)) });
          ring(false);
          f.shout(pl() ? 'NA ZDROWIE!' : 'CHEERS!', 84, -4, 21, a - 1.45, 1.4, { c: YELLOW });
        }
      },
      {
        d: 3.8,
        say: { en: ['The high one.', 'All the windows know it, too.'], pl: ['Ten najwyższy.', 'Wszystkie szyby też go znają.'] },
        noise: [[0, 'gasp'], [0.45, 'la', 75], [0.45, 'glass', 87, 0.8], [0.9, 'la', 82], [0.9, 'glass', 94, 0.8], [1.5, 'rattle', 0, 0.7], [1.9, 'rattle', 0, 0.5], [2.9, 'twinkle']],
        v: () => 0,
        cues: [
          [0.9, (f, t) => {
            for (const w of f.play.stage.order) w.lag += 6;
            crowd(f, t, ['gasp'], 1.8);
          }]
        ],
        look(f, a) {
          const k = seg(a, 0.45, 0.6) * (1 - seg(a, 2.4, 2.8));
          for (let i = 0; i < 4; i++) {
            const u = (a * 1.2 + i / 4) % 1;
            if (k > 0) f.bit('rim', 86, 44, 20 + 190 * u, [1.7, 1.4, 1.8], 0.55 * (1 - u) * k);
          }
          HOPS.forEach((x, i) => glass(f, x + 1.6 * k * sin(a * 70 + i), 118, i + 2, 0.06 * k * sin(a * 60 + i * 2), 1.25));
          ROLE.glasses.look(f, a < 2.6 ? 'wow' : 'glad', { alone: true, sy: 1 + 0.12 * k + 0.02 * k * sin(a * 44), sx: 1 - 0.07 * k });
          if (a > 2.8) twinkle(f, 19, 66, a - 2.9);
          f.shout('LAAAAAAA!', 118, 2, 22, a - 0.45, 2, { c: PINK });
        }
      }
    ]
  };

  /* ---------- June drives ---------- */

  ROLE.cradle = {
    mid: 72,
    ground: 117,
    wide: 88,
    tall: 60,
    size: 1.28,
    pose: 'glad',
    v: 46,
    beat: STEP * 2,
    hum: (f, n) => (f.noise('creak', n & 1, 0.25), n % 3 === 1 && f.noise('giggle', 0, 0.35)),
    look(f, pose, o) {
      const q = o || {},
        r = 0.13 * swing(f, 1);
      // the passengers
      f.g.line(62, 106, 30, 112, 1.3, [1.0, 0.35, 0.3], 0.9, 1, 1.3);
      f.pic('toy-teddy-' + (turnOf(f, 1) & 1), 44, 117 - 3 * abs(swing(f, 1)), { sx: 0.95, sy: 0.95 });
      f.pic('toy-duck', 24, 117 - 3 * abs(swing(f, 1.5)), { sx: 0.95, sy: 0.95 });
      f.me(pose, { rot: r + (q.rot || 0), y: q.y || 0, sx: q.sx, sy: q.sy });
    },
    acts: [
      {
        d: 3.8,
        say: { en: ['Brum brum!', 'No licence. No teeth, either.'], pl: ['Brum, brum!', 'Bez prawa jazdy. Bez zębów zresztą też.'] },
        noise: [[0, 'giggle', 0], [0.4, 'putt'], [0.7, 'fwoosh'], [0.8, 'skid'], [1.3, 'putt'], [2.2, 'putt'], [1.0, 'whoo', 0, 0.7], [3.0, 'giggle', 0]],
        v: (a) => (a < 0.7 ? 0 : 0.6 + 5.4 * (1 - ease(seg(a, 2.4, 3.6)))),
        tick(f, a) {
          if (a > 0.7 && a < 2.8 && f.each(0.07)) f.puff(56, 113, 1, 0.8);
        },
        look(f, a) {
          const go = seg(a, 0.7, 0.9) * (1 - seg(a, 2.4, 3.2));
          f.dash(go);
          if (go > 0) for (let i = 0; i < 3; i++) f.bit('flame', 54 - 7 * i, 104 + 3 * sin(a * 40 + i * 2), 22 - 5 * i + 4 * sin(a * 50 + i), [2, 1.1, 0.35], go, { add: 1, rot: PI / 2 });
          f.all({ rot: -0.42 * go * (0.8 + 0.2 * sin(a * 11)), px: 66, py: 115 }, () => f.me(a < 0.7 ? 'wow' : 'glad', { rot: a < 0.7 ? 0.05 * sin(a * 60) : 0 }));
          f.shout('BRUM BRUM!', 84, 46, 20, a - 0.5, 1.8, { c: RED });
        }
      },
      {
        d: 3.6,
        say: { en: ['Sharing.', 'With everybody, all at once.'], pl: ['Trzeba się dzielić.', 'Ze wszystkimi naraz.'] },
        noise: [[0, 'giggle', 0], [0.5, 'whizz', 0, 0.6], [0.9, 'whizz', 0, 0.6], [1.3, 'whizz', 0, 0.6], [2.2, 'giggle', 0]],
        v: () => 0.2,
        cues: ['teddy', 'ball', 'sweet'].map((n, i) => [
          0.5 + i * 0.4,
          (f, t) => {
            const [x, y] = f.at(78, 76);
            if (f.add.toy) f.add.toy(n, x, f.play.L.GY + between(46, 72), t, { vx: (i % 2 ? -1 : 1) * between(50, 120), vy: 190, y });
          }
        ]),
        look(f, a) {
          const k = a > 0.45 && a < 1.7 ? hill(((a - 0.45) % 0.4) / 0.4) : 0;
          ROLE.cradle.look(f, 'glad', { rot: -0.16 * k, y: -4 * k });
          f.shout(pl() ? 'MASZ!' : 'YOURS!', 92, 48, 17, a - 0.5, 1.5, { c: GREEN });
        }
      },
      {
        d: 3.4,
        say: { en: ['She’s been saving that one up.', 'Everybody is terribly proud.'], pl: ['Długo na to czekała.', 'Wszyscy są strasznie dumni.'] },
        noise: [[0.1, 'gulp'], [0.75, 'burp', 0], [0.8, 'rumble', 0, 0.4], [2.0, 'giggle', 0], [2.3, 'giggle', 1]],
        v: () => 0,
        cues: [[0.8, (f, t) => (f.play.gust(f.way, 1.2), crowd(f, t, ['laugh'], 2.2))]],
        look(f, a) {
          const k = seg(a, 0.2, 0.7) * (1 - seg(a, 0.75, 0.9)),
            v = seg(a, 0.75, 0.9) * (1 - seg(a, 1.5, 1.9));
          ROLE.cradle.look(f, a < 0.75 ? 'wow' : 'glad', { sx: 1 + 0.12 * k, sy: 1 + 0.12 * k, rot: v * 0.05 * sin(a * 50) - 0.1 * v });
          for (let i = 0; i < 3; i++) {
            const u = seg(a, 0.75 + i * 0.16, 1.7 + i * 0.16);
            if (u > 0 && u < 1) f.bit('rim', 78 + 60 * u, 76, 16 + 90 * u, [0.9, 1.7, 0.7], 0.8 * (1 - u));
          }
          f.shout(pl() ? 'BEEEEK!' : 'BUUURP!', 92, 42, 27, a - 0.75, 1.3, { c: GREEN });
        }
      }
    ]
  };

  /* ---------- Uncle Bela has himself driven ---------- */

  const CREW = [16, 50, 84, 118, 152];
  ROLE.snorer = {
    mid: 84,
    ground: 121,
    wide: 166,
    tall: 84,
    v: 34,
    beat: 1,
    hum: (f, n) => (f.noise('patter', 0, 0.35), n % 4 === 0 && f.noise('snooze', 0, 0.35)),
    look(f, pose, o) {
      const q = o || {},
        n = floor(f.went / 4.5),
        j = 1.6 * abs(sin(f.went * 0.28)),
        b = ['rest', 'wow', 'rest', 'glad'][floor(f.now / 0.6) & 3];
      CREW.forEach((x, i) => f.pic(q.stare ? 'mouse-peek-2' : 'mouse-run-' + ((n + i) & 3), x, 121 + (i % 2), { sx: 1.4, sy: 1.4 }));
      f.me(q.belly || b, { y: -2.5 - j - (q.up || 0), rot: 0.014 * sin(f.went * 0.13) + (q.rot || 0) });
      if (!q.awake) zeds(f, 46, 48 - (q.up || 0), 3);
    },
    acts: [
      {
        d: 4.6,
        say: { en: ['He is his own engine.', 'Breathe in. Breathe out. Hold tight.'], pl: ['Sam sobie silnikiem.', 'Wdech. Wydech. Trzymać się!'] },
        noise: [[0, 'snooze', 0], [1.15, 'fwoosh'], [1.2, 'squeak', 0], [1.3, 'squeak', 1], [2.4, 'snooze', 0], [3.55, 'fwoosh', 0, 0.7]],
        v: (a) => (a % 2.4 < 1.15 ? -0.3 : 0.4 + 5.4 * exp(-((a % 2.4) - 1.15) * 2.2)),
        look(f, a) {
          const u = a % 2.4,
            inh = ease(seg(u, 0, 1.05)) * (1 - seg(u, 1.15, 1.35));
          f.dash(seg(u, 1.15, 1.25) * (1 - seg(u, 1.6, 2.2)));
          f.all({ sx: 1 - 0.05 * inh, sy: 1 + 0.12 * inh, rot: u > 1.15 ? -0.07 * exp(-(u - 1.15) * 3) : 0, px: 20 }, () => ROLE.snorer.look(f, '', { belly: u < 0.3 ? 'rest' : u < 1.2 ? 'wow' : 'glad' }));
          f.shout(pl() ? 'CHRRRRR…' : 'SNOOORE …', 60, 24, 19, a % 2.4, 1.05, { c: BLUE });
          f.shout(pl() ? 'FIUUUU!' : 'WHOOOSH!', 100, 22, 21, (a % 2.4) - 1.15, 0.9, { c: YELLOW });
        }
      },
      {
        d: 4.4,
        say: { en: ['Oops.', 'He didn’t notice. Carry on.'], pl: ['Ups.', 'Nie zauważył. Niesiemy dalej.'] },
        noise: [[0, 'squeak', 2], [0.35, 'slide', 1, 0.6], [0.6, 'whump'], [0.65, 'rattle', 0, 0.6], [1.2, 'squeak', 0], [1.5, 'squeak', 1], [2.2, 'snooze', 0, 0.7], [3.1, 'hey', 0, 0.4], [3.3, 'patter']],
        v: (a) => (a < 0.2 || a > 3.8 ? 0.6 : 0),
        cues: [[0.6, (f) => (f.play.shake(4), f.puff(84, 116, 8, 1))]],
        look(f, a) {
          const down = over(seg(a, 0.2, 0.62)) * (1 - ease(seg(a, 3.1, 3.5))),
            stare = a > 0.6 && a < 3.1;
          // the crew looks at one another
          if (stare) {
            f.me(a < 1.9 ? 'glad' : ['rest', 'wow'][floor(a * 1.6) & 1], { y: -1, rot: 0.03 * jelly(a - 0.6, 24, 4) });
            zeds(f, 46, 60, 3);
            CREW.forEach((x, i) => f.pic('mouse-peek-' + ((floor(a * 3 + i) & 1) + 1), x, 124, { sx: 1.55, sy: 1.55, rot: 0.1 * sin(a * 5 + i) }));
            for (let i = 0; i < 5; i++) if (a > 0.8 && a < 2) f.bit('bang', CREW[i], 92 - 3 * sin(a * 6 + i), 13, [2, 1.2, 0.4], 1);
          } else ROLE.snorer.look(f, '', { rot: 0.1 * down * (a < 1 ? 1 : 0), up: -11 * down });
          f.shout('PIP!', 60, 20, 17, a - 0.05, 0.6, { c: PINK });
          f.shout(pl() ? 'ŁUBUDU!' : 'THUMP!', 92, 22, 25, a - 0.6, 0.9, { c: RED });
          f.shout(pl() ? 'HEJ HOP!' : 'HEAVE HO!', 92, 18, 19, a - 3.05, 1, { c: GREEN });
        }
      },
      {
        d: 4.4,
        say: { en: ['Hip hip!', 'It’s somebody’s birthday. Not his.'], pl: ['Hop, siup!', 'Ktoś ma urodziny. Nie on.'] },
        noise: [0, 1, 2].flatMap((i) => [[0.35 + i * 1.1, 'hey', 0, 0.8], [0.4 + i * 1.1, 'boing', i, 0.7], [1.35 + i * 1.1, 'whump', 0, 0.35]]).concat([[3.8, 'snooze', 0]]),
        v: () => 0,
        look(f, a) {
          const i = floor((a - 0.35) / 1.1),
            u = i >= 0 && i < 3 ? (a - 0.35 - i * 1.1) / 1.1 : 0,
            h = (46 + 26 * i) * hill(min(1, u / 0.9));
          ROLE.snorer.look(f, '', { up: h, rot: u ? 0.12 * sin(u * TAU) * (i % 2 ? 1 : -1) : 0, belly: h > 8 ? 'wow' : 'rest' });
          for (let j = 0; j < 3; j++) f.shout('HOP!', 50 + 34 * j, 24, 18 + 3 * j, a - 0.35 - j * 1.1, 0.8, { c: [YELLOW, GREEN, PINK][j] });
        }
      }
    ]
  };

  /* ---------- Biscuit takes himself for a walk ---------- */

  ROLE.dog = {
    mid: 0,
    ground: 0,
    wide: 56,
    tall: 52,
    size: 1.12,
    need: 'dog-walk-0',
    v: 52,
    feet: 15,
    beat: 2,
    hum: (f, n) => n % 3 === 1 && f.noise('pant', 0, 0.3),
    look(f) {
      f.pic('dog-walk-' + (floor(max(0, f.went) / 3.2) % 6), 0, 0);
    },
    acts: [
      {
        d: 6.6,
        say: { en: ['A ball!', 'That’s a ball. Is that a ball? That’s a ball.'], pl: ['Piłka!', 'To piłka. Czy to piłka? To piłka.'] },
        noise: [[0, 'bark', 0], [0.4, 'bark', 1], [0.85, 'whoosh'], [1.1, 'patter'], [1.7, 'patter'], [2.25, 'munch', 0, 0.6], [2.6, 'patter'], [3.2, 'patter'], [4.0, 'boing', 1, 0.6], [4.2, 'bark', 2], [5.05, 'brr', 0, 0.7], [5.3, 'splat', 0, 0.5]],
        v: () => 0,
        begin(f) {
          const { L, stage } = f.play;
          f.x0 = f.x;
          // there is more room on one side than on the other
          f.dir = f.x > L.W * 0.62 ? -1 : f.x < L.W * 0.38 ? 1 : f.way;
          f.bx = clamp(f.x + f.dir * min(330, stage.L.W * 0.4), 40, L.W - 40);
          f.dir = f.bx > f.x ? 1 : -1;
          f.kid = kidsNear(f)[0] || null;
        },
        cues: [
          [0.8, (f, t) => {
            const q = f.kid,
              { street } = f.play,
              from = q ? [q.x, q.y - q.tall * 0.95] : [f.x0, f.y - 90];
            if (q && !q.busy) {
              q.thrown = t;
              q.side = f.dir;
            }
            street.lob(from, [f.bx, f.y - 4], t + 0.1, t + 0.95, (T) => street.crumbs(f.bx, f.y, T, 6));
          }],
          [4.0, (f, t) => crowd(f, t, ['laugh'], 1.2)],
          [5.05, (f, t) => {
            for (let i = 0; i < 5; i++) f.play.in(i * 0.12, (T) => f.play.street.crumbs(f.x + between(-20, 20), f.y - 30 * f.k, T, 9, 120, 190));
            f.play.in(0.35, (T) => crowd(f, T, ['shiver-0', 'shiver-1'], 1.1, { fps: 12 }));
          }]
        ],
        tick(f, a) {
          const was = f.x;
          if (a < 2.35) f.x = lerp(f.x0, f.bx - f.dir * 16, ease(seg(a, 1.0, 2.25)));
          else f.x = lerp(f.bx - f.dir * 16, f.x0, ease(seg(a, 2.5, 3.9)));
          f.went += abs(f.x - was) / f.k;
        },
        look(f, a) {
          const to = f.dir * f.flip,
            run = 'dog-run-' + (floor(f.went / 19) & 3);
          if (a < 0.95) f.pic(a % 0.4 < 0.22 ? 'dog-bark' : 'dog-sit', 0, -4 * hill((a % 0.4) / 0.22), { sx: to });
          else if (a < 2.2) f.pic(run, 0, 0, { sx: to });
          else if (a < 2.5) f.pic('dog-ball', 0, 0, { sx: to });
          else if (a < 3.9) {
            f.pic(run, 0, 0, { sx: -to });
            f.pic('toy-ball', -to * 25, -28, { sx: 0.62, sy: 0.62 });
          } else if (a < 5) {
            const u = seg(a, 4, 4.5);
            f.pic(a < 4.15 ? 'dog-ball' : a % 0.36 < 0.2 ? 'dog-bark' : 'dog-sit', 0, 0, { sx: to });
            if (a > 4.1) f.pic('toy-ball', to * (26 + 10 * u), -5 - 12 * abs(sin(u * 7)) * (1 - u), { sx: 0.62, sy: 0.62 });
          } else if (a < 6) f.pic('dog-shake-' + (floor(a * 15) & 1), 0, 0, { sx: to });
          else f.pic('dog-sit', 0, 0, { sx: to });
          f.shout(pl() ? 'HAU! HAU!' : 'WOOF! WOOF!', to * 14, -70, 19, a, 0.95, { c: YELLOW });
          f.shout(pl() ? 'JESZCZE!' : 'AGAIN!', to * 14, -70, 18, a - 4.15, 0.85, { c: GREEN });
          f.shout(pl() ? 'BRRRR!' : 'BRRRR!', 0, -66, 19, a - 5.05, 0.9, { c: BLUE });
        }
      },
      {
        d: 3,
        say: { en: ['He can sing, too.', 'It’s the one about the postman.'], pl: ['On też śpiewa.', 'To ta piosenka o listonoszu.'] },
        noise: [[0.1, 'howl', 67], [1.3, 'howl', 72, 0.8], [2.3, 'bark', 2]],
        v: () => 0,
        cues: [[1.4, (f, t) => crowd(f, t, ['laugh'], 1.4)]],
        look(f, a) {
          const k = hill(seg(a, 0.1, 1.2)) + hill(seg(a, 1.3, 2.3));
          f.pic(a > 2.3 ? 'dog-bark' : 'dog-sit', 0, 0, { rot: -0.42 * min(1, k), sy: 1 + 0.08 * k });
          if (k > 0.2) for (let i = 0; i < 3; i++) {
            const u = (a * 1.1 + i / 3) % 1;
            f.bit(i & 1 ? 'n1' : 'n2', 12 + 30 * u, -56 - 34 * u, 15, INKS[i], min(1, (1 - u) * 3), { rot: 0.3 * sin(a * 5 + i) });
          }
          f.shout(pl() ? 'AUUUUU!' : 'AWOOOO!', 6, -76, 23, a - 0.15, 2, { c: BLUE });
        }
      },
      {
        d: 3.4,
        say: { en: ['That tail again.', 'One day he’ll get it.'], pl: ['Znowu ten ogon.', 'Kiedyś go złapie.'] },
        noise: [[0, 'bark', 1], [0.3, 'spin'], [0.9, 'patter'], [1.5, 'patter'], [2.4, 'whump', 0, 0.4], [2.5, 'tweet', 1, 0.6], [2.8, 'pant']],
        v: () => 0,
        tick(f, a, t) {
          if (a > 0.3 && a < 2.3 && f.each(0.12)) f.play.street.crumbs(f.x + between(-24, 24), f.y, t, 3, 60, 90);
        },
        look(f, a) {
          const w = a < 2.4 ? 9 * a + 2 * a * a : 0;
          if (a < 2.4) f.pic('dog-run-' + (floor(a * 13) & 3), 16 * sin(w), 3 * cos(w), { sx: (cos(w) < 0 ? -1 : 1) * max(0.3, abs(cos(w))) });
          else f.pic('dog-sit', 0, 0, { rot: 0.12 * sin(a * 9), sy: plop(a - 2.4, 0.3).sy });
          if (a < 2.4) f.bit('rim', 0, -16, 74 + 8 * sin(a * 9), [1.6, 1.7, 1.9], 0.25);
          f.birds(2, -48, a - 2.45, 0.95);
        }
      }
    ]
  };

  /* ---------- Commander Yates (ret.), bound for Reykjavík ---------- */

  const MORSE = [1, 0, 1, 0, 2, 0, 1, 1, 1, 2, 0, 0, 0, 1];
  ROLE.morse = {
    mid: 62,
    ground: 118,
    wide: 102,
    tall: 88,
    v: 44,
    beat: STEP / 2,
    hum: (f, n) => MORSE[n % 14] < 2 && n % 28 < 14 && f.noise('beep', 70, 0.22),
    look(f, pose, o) {
      const q = o || {},
        j = 0.8 * abs(sin(f.went * 0.2));
      // the luggage follows
      f.g.line(48, 100, 24, 88, 1.6, [0.75, 0.5, 0.3], 1, 1, 1.6);
      f.all({ px: 18, py: 118, rot: 0.05 * sin(f.went * 0.13) + (q.trunk || 0), y: -(q.trunkY || 0) }, () => {
        if (q.friend) q.friend();
        f.pic('trunk', 18, 82, { sy: q.trunkS || 1 });
        f.wheels(6, 30);
      });
      f.seat('seat-office', 70, 114);
      f.me(pose, { y: -j + (q.y || 0), rot: 0.02 * sin(f.now * 2) + (q.rot || 0) });
      if (f.back) f.pic('penguin-walk-' + (floor(f.went / 3) & 3), -16, 118, { sx: 1.35, sy: 1.35 });
    },
    acts: [
      {
        d: 4.8,
        say: { en: ['“Reykjavík, are you there?”', 'He is. He has made tea.'], pl: ['„Reykjavík, słyszysz mnie?”', 'Słyszy. Zrobił już herbatę.'] },
        noise: [...MORSE.map((m, i) => (m < 2 ? [0.1 + i * 0.15, 'beep', 70, 0.8] : [0.1, 'tick', 1, 0.2])), [2.6, 'faraway', 75, 0.9], [2.9, 'faraway', 75, 0.9], [3.2, 'faraway', 70, 0.9], [3.7, 'whoo', 0, 0.4]],
        v: () => 0.5,
        look(f, a) {
          ROLE.morse.look(f, a < 2.3 ? 'rest' : 'glad');
          MORSE.forEach((m, i) => {
            const u = a - 0.1 - i * 0.15,
              x = 100 + 46 * u + 7 * sin(u * 5),
              y = 76 - 66 * u;
            if (m > 1 || u < 0 || u > 2.2) return;
            if (m) f.g.line(x - 7, y, x + 7, y, 5, INKS[i % 6], min(1, (2.2 - u) * 2), 0, 5);
            else f.bit('disc', x, y, 8, INKS[i % 6], min(1, (2.2 - u) * 2));
          });
          if (a > 2.5) for (let i = 0; i < 3; i++) {
            // and an answer, from very far away
            const u = seg(a, 2.5 + i * 0.25, 3.5 + i * 0.25);
            if (u > 0 && u < 1) f.bit('heart', lerp(190, 78, u), lerp(-90, 34, u) - 12 * sin(u * PI), 15, INKS[1], min(1, u * 5, (1 - u) * 6));
          }
          f.shout(pl() ? 'HALO!' : 'HELLO!', 140, -40, 19, a - 2.6, 1.1, { c: BLUE });
        }
      },
      {
        d: 4.4,
        say: { en: ['It isn’t only socks in there.', 'He gets cold feet, poor thing.'], pl: ['W walizce są nie tylko skarpetki.', 'Ktoś bardzo nie lubi zostawać sam.'] },
        noise: [[0, 'thud', 0, 0.6], [0.3, 'thud', 0, 0.6], [0.7, 'creak', 1], [0.9, 'pop', 1], [1.0, 'honk', 0], [1.6, 'honk', 1], [2.6, 'gasp'], [3.3, 'shutdoor', 0, 0.4], [3.5, 'giggle', 0]],
        v: () => 0.2,
        look(f, a) {
          const up = over(seg(a, 0.85, 1.1)) * (1 - ease(seg(a, 3.05, 3.3)));
          ROLE.morse.look(f, a < 1 ? 'rest' : a < 3.4 ? 'wow' : 'glad', {
            trunkY: a < 0.8 ? 7 * abs(sin(a * 11)) : 0,
            trunk: a < 0.8 ? 0.1 * sin(a * 22) : 0,
            friend: () => up > 0 && f.pic('penguin-flap-' + (floor(a * 6) & 1), 18, 126 - 46 * up, { sx: 1.25, sy: 1.25 })
          });
          f.shout('HONK!', 22, 30, 20, a - 1, 1.2, { c: YELLOW });
        }
      },
      {
        d: 3,
        say: { en: ['Ahoy!', 'Everybody salutes. Even the lamp post, a little.'], pl: ['Ahoj!', 'Wszyscy salutują. Latarnia też, troszeczkę.'] },
        noise: [[0.1, 'toot', 46], [0.1, 'toot', 53], [0.9, 'toot', 46, 0.7], [0.9, 'toot', 53, 0.7], [1.6, 'hey']],
        v: () => 0.8,
        cues: [[0.5, (f, t) => {
          crowd(f, t, ['wave-0', 'wave-1'], 2);
          for (const c of f.add.commute.list) c.smile = t + 2.4;
        }]],
        look(f, a) {
          ROLE.morse.look(f, 'glad', { y: -5 * abs(sin(a * 6)) });
          f.shout(pl() ? 'AHOJ!' : 'AHOY!', 70, 14, 25, a - 0.15, 1.6, { c: BLUE });
        }
      }
    ]
  };

  /* ---------- the Okonkwos, one two three ---------- */

  ROLE.gramophone = {
    mid: 102,
    ground: 117,
    wide: 62,
    tall: 90,
    v: 36,
    beat: STEP,
    hum: (f, n) => f.play.note(n % 3 ? 'pizz' : 'hum', f.x, n % 3 ? 55 : 39, [0, 2, 3][n % 3], { v: 0.3 }),
    look(f, pose, o) {
      const q = o || {},
        w = (PI * f.now) / (STEP * 4),
        c = cos(w),
        n = f.now / STEP;
      // they turn, and the shopping turns with them
      f.all({ sx: q.flat || (c < 0 ? -1 : 1) * max(0.32, sqrt(abs(c))), rot: 0.06 * sin(w * 2), y: -4 * abs(sin((PI * n) / 1.5)) }, () => {
        f.me(pose, { y: q.y || 0, rot: q.rot || 0 });
        if (!q.nobag) f.pic('shopping', 79, 76, { sx: 0.8, sy: 0.8, rot: 0.2 * sin(w * 2 + 1) });
      });
    },
    acts: [
      {
        d: 5,
        say: { en: ['It still works.', 'Since 1961.'], pl: ['Wciąż działa.', 'Od 1961 roku.'] },
        noise: [[0, 'kiss'], [0.4, 'slide', 0, 0.6], ...Array.from({ length: 9 }, (_, i) => [0.6 + i * 0.33, 'musicbox', 63 + [0, 4, 7, 12, 11, 7, 9, 7, 4][i], 0.7]), [4.4, 'slide', 1, 0.4]],
        v: () => 0.6,
        high: (a) => 74 * hill(seg(a, 0.3, 4.7)) ** 0.7,
        cues: [[0.8, (f, t) => crowd(f, t, ['ew'], 1.6)]],
        look(f, a) {
          ROLE.gramophone.look(f, 'wow', { nobag: false });
          for (let i = 0; i < 9; i++) {
            const u = (a * 0.55 + i / 9) % 1;
            f.bit('heart', 102 + 66 * (f.r(i, 1) - 0.5) + 8 * sin(a * 3 + i), 110 - 120 * u, 9 + 11 * f.r(i, 2), INKS[i % 2 ? 1 : 4], min(1, u * 5, (1 - u) * 3) * min(1, (5 - a) * 2), { rot: 0.2 * sin(a * 2 + i) });
          }
        }
      },
      {
        d: 4,
        say: { en: ['Everybody mind the skirt!', 'They have been told to slow down since 1974.'], pl: ['Uwaga na spódnicę!', 'Prosili ich, żeby zwolnili. W 1974 roku.'] },
        noise: [[0, 'spin'], [0.6, 'fwoosh', 0, 0.7], [1.2, 'spin'], [2.1, 'fwoosh', 0, 0.5], [2.8, 'boing', 0], [2.95, 'tweet', 0, 0.6], [3.2, 'tweet', 2, 0.6], [3.4, 'giggle', 1]],
        v: (a) => (a < 2.7 ? 1.7 : 0),
        cues: [[0.8, (f) => f.play.gust(f.way, 0.9)]],
        tick(f, a, t) {
          if (a > 0.5 && a < 2.7 && f.each(0.05)) f.play.street.crumbs(f.x + between(-40, 40), f.y, t, 3, 150, 130);
        },
        look(f, a) {
          const w = a < 2.7 ? 6 * a + 5 * a * a : 0,
            k = seg(a, 0.4, 1) * (1 - seg(a, 2.4, 2.7));
          for (let i = 0; i < 5; i++) if (k > 0) f.bit('rim', 102 + 7 * sin(a * 11 + i), 112 - i * 21, (54 + i * 17) * (0.9 + 0.1 * sin(a * 17 + i)), [1.5, 1.6, 1.9], 0.34 * k);
          if (a < 2.7) ROLE.gramophone.look(f, 'glad', { flat: (cos(w) < 0 ? -1 : 1) * max(0.25, abs(cos(w))) });
          else f.me('glad', { rot: 0.13 * sin(a * 8) });
          f.birds(90, 28, a - 2.75, 1.2);
          f.shout(pl() ? 'RAZ DWA TRZY!' : 'ONE TWO THREE!', 102, 6, 18, a - 0.3, 1.8, { c: YELLOW });
        }
      },
      {
        d: 3.2,
        say: { en: ['And dip.', 'The leeks are fine.'], pl: ['I odchylenie.', 'Porom nic nie jest.'] },
        noise: [[0.2, 'zip', 0, 0.6], [0.6, 'tada'], [1.2, 'kiss'], [1.7, 'sparkle', 0, 0.7], [2.4, 'zip', 1, 0.6]],
        v: () => 0,
        cues: [[0.9, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 1.8)]],
        look(f, a) {
          const k = over(seg(a, 0.2, 0.6)) * (1 - ease(seg(a, 2.4, 2.8)));
          ROLE.gramophone.look(f, 'rest', { flat: 1, rot: 0.62 * k });
          if (a > 1.1 && a < 2.4) f.bit('heart', 132, 30 - 20 * (a - 1.1), 34 * over(seg(a, 1.1, 1.35)), INKS[1], 1 - seg(a, 2.1, 2.4));
          f.shout('OLÉ!', 96, 4, 24, a - 0.5, 1.4, { c: RED });
        }
      }
    ]
  };

  /* ---------- Miss Achterberg is being walked ---------- */

  ROLE.plants = {
    mid: 98,
    ground: 118,
    wide: 130,
    tall: 98,
    v: 40,
    beat: 1,
    hum: (f, n) => (n % 3 === 2 ? f.noise('snap', 0, 0.45) : n % 3 === 0 && f.noise('wheels', 2, 0.2)),
    pace: (f, t) => 0.55 + 1.1 * max(0, sin(t * PI)) ** 2,
    look(f, pose, o) {
      const q = o || {},
        pull = max(0, sin(f.now * PI)) ** 2,
        s = q.big || 1,
        n = q.plant === undefined ? (f.now % 3 > 2 && f.now % 3 < 2.22 ? 1 : 0) : q.plant,
        px = 136 + 3 * pull;
      if (!q.free) f.g.line(76, 64, px - 14 * s, 118 - 30 * s, 1.8, [0.95, 0.3, 0.25], 1, 1, 1.8);
      if (!q.gone) f.me(pose, { rot: -0.09 - 0.1 * pull + (q.rot || 0), x: (q.x || 0) - 2 * pull, y: q.y || 0, wear: q.wear, on: q.on });
      f.pic('plant-' + n, px + (q.px || 0), 118, { sx: s * (q.fat || 1), sy: s * (2 - (q.fat || 1)), rot: 0.05 * sin(f.now * 3) + (q.tip || 0) });
      if (pull > 0.4 && !q.gone && !f.act) f.bit('dent', 50 - 8 * pull, 114, 9 * pull, [1.6, 1.7, 1.9], 0.8);
    },
    acts: [
      {
        d: 5,
        say: { en: ['It only wanted a hug.', 'It has no arms. It makes do.'], pl: ['Chciała się tylko przytulić.', 'Nie ma rąk. Jakoś sobie radzi.'] },
        noise: [[0, 'growl', 0, 0.6], [0.4, 'gasp'], [0.65, 'snap', 1], [1.0, 'munch'], [1.5, 'munch'], [2.0, 'munch'], [2.6, 'gulp'], [3.1, 'yuck', 0], [3.35, 'ptui'], [4.0, 'boing', 1], [4.3, 'giggle', 1]],
        v: () => 0,
        look(f, a) {
          const lunge = over(seg(a, 0.45, 0.65)) * (1 - ease(seg(a, 0.75, 1.05))),
            u = seg(a, 3.35, 4.05),
            eaten = a > 0.66 && a < 3.35;
          ROLE.plants.look(f, a < 0.7 ? 'wow' : 'glad', {
            free: eaten || (u > 0 && u < 1),
            gone: eaten || (u > 0 && u < 1),
            plant: a < 0.45 ? 0 : a < 0.75 ? 1 : a < 3.1 ? 2 : a < 3.7 ? 1 : 0,
            px: -52 * lunge,
            tip: -0.45 * lunge - (a > 3.3 ? 0.35 * hill(seg(a, 3.3, 3.7)) : 0),
            fat: a > 0.75 && a < 3.1 ? 1.1 + 0.07 * sin(a * 13) : 1,
            big: a < 0.75 ? 1 + 0.2 * lunge : 1,
            wear: a > 4 ? (c) => hat(f, 'hat-pot', c) : null
          });
          if (u > 0 && u < 1) f.me('wow', { on: 'mid', x: 74 * (1 - u), y: -30 * (1 - u) - 60 * hill(u), rot: -TAU * 1.5 * (1 - u) * 0.667, s: lerp(0.6, 1, u), wear: (c) => hat(f, 'hat-pot', c) });
          // two boots
          if (a > 0.7 && a < 2.5) for (let i = 0; i < 2; i++) f.pic('toy-boot', 150 + i * 9, 72 - 10 * i + 3 * sin(a * 16 + i * 2), { rot: 1.9 + 0.5 * sin(a * 18 + i * 3), sx: 0.7, sy: 0.7 });
          f.shout(pl() ? 'CHAPS!' : 'CHOMP!', 100, 14, 26, a - 0.6, 0.8, { c: GREEN });
          f.shout(pl() ? 'MNIAM MNIAM' : 'YUM YUM', 128, 18, 17, a - 1.4, 1.2, { c: YELLOW });
          f.shout('PTUI!', 116, 12, 26, a - 3.35, 0.9, { c: PINK });
        }
      },
      {
        d: 4.4,
        say: { en: ['Never after breakfast.', 'It’s on the packet.'], pl: ['Nigdy po śniadaniu.', 'Tak jest napisane na nawozie.'] },
        noise: [[0, 'spray', 0], [0.35, 'spray', 1], [0.7, 'spray', 2], [1.1, 'creak', 0], [1.4, 'slide', 0], [2.4, 'burp', 0], [3.1, 'slide', 1], [3.7, 'giggle', 0]],
        v: () => 0,
        cues: [[2.4, (f, t) => (f.play.gust(f.way, 0.8), crowd(f, t, ['laugh'], 1.8))]],
        look(f, a) {
          const g = 1 + 0.95 * over(seg(a, 1.1, 1.6)) * (1 - ease(seg(a, 3.0, 3.6)));
          ROLE.plants.look(f, a < 1.2 ? 'rest' : a < 3.2 ? 'wow' : 'glad', { big: g, plant: a > 2.35 && a < 3 ? 1 : 0, fat: 1 + 0.05 * jelly(a - 1.3, 18, 3) });
          if (a < 1.05) for (let i = 0; i < 12; i++) {
            const u = (a * 2.9 + i / 12) % 1;
            f.bit('dent', 82 + 42 * u, 70 + (f.r(i, 1) - 0.5) * 26 * u + 8 * u * u, 6, [0.75, 1.15, 1.6], 0.9 * (1 - u * 0.6));
          }
          f.shout(pl() ? 'PSIK PSIK!' : 'PSST PSST!', 104, 30, 14, a - 0.05, 0.95, { c: BLUE });
          f.shout(pl() ? 'BEEEEK!' : 'BUUURP!', 104, 2, 30, a - 2.4, 1, { c: GREEN });
        }
      },
      {
        d: 4,
        say: { en: ['Found on the way.', 'It eats what it’s given. And what it isn’t.'], pl: ['Znalezione po drodze.', 'Zjada, co dostanie. I czego nie dostanie, też.'] },
        noise: [[0, 'snap', 0], [0.3, 'yuck', 1], [0.7, 'ptui'], [1.1, 'snap', 1], [1.5, 'ptui', 0, 0.8], [1.9, 'snap', 0], [2.3, 'ptui', 0, 0.8], [3.0, 'burp', 0, 0.6]],
        v: () => 0.4,
        cues: ['boot', 'sock', 'orange'].map((n, i) => [
          0.7 + i * 0.8,
          (f, t) => {
            const [x, y] = f.at(150, 66);
            if (f.add.toy) f.add.toy(n, x, f.play.L.GY + between(44, 72), t, { vx: f.way * between(-30, 90), vy: 200, y });
          }
        ]),
        look(f, a) {
          const u = (a - 0.1) % 0.8;
          ROLE.plants.look(f, 'wow', { plant: a < 2.7 ? (u < 0.4 ? 2 : 1) : a < 3.4 ? 1 : 0, tip: a < 2.7 && u > 0.5 ? 0.25 * hill((u - 0.5) / 0.3) : 0, fat: u < 0.4 ? 1.08 : 1 });
          f.shout(pl() ? 'FUJ!' : 'YUCK!', 134, 14, 19, a - 0.3, 0.6, { c: GREEN });
          f.shout(pl() ? 'FUJ!' : 'YUCK!', 134, 14, 21, a - 1.1, 0.6, { c: YELLOW });
          f.shout(pl() ? 'O, DOBRE.' : 'OH, NICE.', 134, 14, 17, a - 2.9, 0.95, { c: PINK });
        }
      }
    ]
  };

  /* ---------- there is nobody in this tent ---------- */

  ROLE.tent = {
    mid: 85,
    ground: 125,
    wide: 114,
    tall: 104,
    v: 42,
    beat: STEP,
    hum: (f, n) => (f.noise('step', n & 1, 0.5), n % 8 === 0 && f.play.note('toypiano', f.x, 63, 2, { v: 0.35 })),
    look(f, pose, o) {
      const q = o || {},
        w = f.went * 0.24,
        flat = q.flat || 1;
      for (let i = 0; i < 4; i++) f.pic('toy-boot', 45 + i * 27 + 5 * sin(w + i * 2.1), 125 - 5 * max(0, cos(w + i * 2.1)), { sx: 1.1, sy: 1.1, rot: 0.2 * cos(w + i * 2.1) });
      f.me(pose, { y: -3 - 1.6 * abs(sin(w)) + (q.y || 0), rot: 0.035 * sin(w) + (q.rot || 0), sx: q.sx, sy: flat, s: q.s });
    },
    acts: [
      {
        d: 3.6,
        say: { en: ['A dinosaur, on an expedition.', 'It has brought sandwiches.'], pl: ['Dinozaur na wyprawie.', 'Ma ze sobą kanapki.'] },
        noise: [[0, 'step', 0], [0.4, 'growl', 1], [0.55, 'boo', 0, 0.6], [0.9, 'gasp'], [2.2, 'giggle', 0]],
        v: () => 0,
        cues: [
          [0.5, (f, t) => (f.play.shake(4), crowd(f, t, ['shiver-0', 'shiver-1'], 1.4, { fps: 12 }))],
          [2.0, (f, t) => crowd(f, t, ['laugh'], 1.5)]
        ],
        look(f, a) {
          const k = over(seg(a, 0.35, 0.55)) * (1 - ease(seg(a, 1.9, 2.3)));
          ROLE.tent.look(f, a < 0.35 ? 'rest' : a < 2.2 ? 'wow' : 'glad', { s: 1 + 0.34 * k, rot: 0.03 * k * sin(a * 45) });
          f.shout(pl() ? 'ŁAAAAR!' : 'RAAAWR!', 88, -14, 32, a - 0.45, 1.4, { c: RED });
          f.shout(pl() ? 'TO TYLKO JA!' : 'IT’S ONLY ME!', 88, 14, 16, a - 2.3, 1.2, { c: GREEN });
        }
      },
      {
        d: 3.6,
        say: { en: ['Which way is north?', 'He has been round the lamp post twice.'], pl: ['Którędy na północ?', 'Dwa razy okrążył już latarnię.'] },
        noise: [[0, 'ratchet', 0, 0.6], [0.5, 'pop', 2], [1.0, 'hoot', 0, 0.5], [1.8, 'slide', 0, 0.5], [2.6, 'zip'], [2.8, 'patter']],
        v: (a) => (a < 0.5 ? 0.6 : a < 2.6 ? 0 : -1.4),
        look(f, a) {
          ROLE.tent.look(f, a > 0.5 && a < 2.6 ? 'glad' : 'rest', { rot: a > 0.5 && a < 2.6 ? 0.07 * sin(a * 3) : 0 });
          if (a > 0.6 && a < 2.6) for (const s of [-1, 1]) f.bit('ask', 88 + s * 34, 60 - 5 * sin(a * 5 + s), 19 * over(seg(a, 0.6, 0.8)), [1.8, 1.5, 0.5], 1, { rot: 0.2 * s });
          f.shout(pl() ? 'TAM!' : 'THAT WAY!', 88, 14, 21, a - 2.55, 0.9, { c: YELLOW });
        }
      },
      {
        d: 4.2,
        say: { en: ['Camp, for five minutes.', 'Explorers need a rest.'], pl: ['Biwak. Na pięć minut.', 'Odkrywca też musi odpocząć.'] },
        noise: [[0, 'whew', 78], [0.35, 'whump', 0, 0.6], [0.5, 'poof', 0, 0.6], [1.0, 'snooze', 1], [2.7, 'alarm', 0, 0.6], [3.3, 'boing', 1], [3.4, 'zip']],
        v: (a) => (a > 3.6 ? 1.5 : 0),
        cues: [[0.35, (f) => f.puff(85, 118, 7, 0.9)]],
        look(f, a) {
          const k = ease(seg(a, 0.2, 0.42)) * (1 - over(seg(a, 3.3, 3.55)));
          ROLE.tent.look(f, 'rest', { flat: 1 - 0.76 * k + (k > 0.9 ? 0.03 * sin(a * 2.6) : 0), sx: 1 + 0.12 * k });
          if (a > 0.9 && a < 2.7) zeds(f, 90, 84, 3);
          f.shout(pl() ? 'UFF!' : 'PHEW!', 86, 20, 20, a - 0.05, 0.7, { c: BLUE });
          f.shout(pl() ? 'DALEJ!' : 'ONWARD!', 86, 10, 21, a - 3.35, 0.8, { c: GREEN });
        }
      }
    ]
  };

  /* ---------- Stretch Johansson: the bass is a pogo stick ---------- */

  const hop = (t) => abs(sin((PI * t) / (STEP * 2)));
  ROLE.bass = {
    mid: 88,
    ground: 119,
    wide: 62,
    tall: 108,
    v: 46,
    beat: STEP * 2,
    hum(f, n) {
      f.noise('boing', n & 1, 0.45);
      f.play.note('pizz', f.x, 34, [0, 1, 2, 1][n & 3], { v: 0.6 });
      f.play.street.crumbs(f.x, f.y, f.now0, 5, 50, 90);
    },
    pace: (f, t) => 0.4 + 1.0 * hop(t),
    high: (f, t) => (f.act ? 0 : 42 * hop(t) ** 0.9),
    look(f, pose, o) {
      const q = o || {},
        h = f.act ? 1 : hop(f.now),
        s = f.act ? 0 : 0.13 * max(0, 1 - h * 4);
      f.all({ px: 98, sx: (q.sx || 1) * (1 + s * 0.7), sy: (q.sy || 1) * (1 - s), rot: q.rot || 0, y: q.y || 0 }, () => f.me(pose === 'rest' && h > 0.75 && !f.act ? 'glad' : pose, { wear: q.wear }));
    },
    acts: [
      {
        d: 4.6,
        say: { en: ['He’ll be back.', 'The bass always comes down again.'], pl: ['Zaraz wróci.', 'Kontrabas zawsze spada na cztery struny.'] },
        noise: [[0, 'creak', 0], [0.45, 'boing', 0], [0.5, 'whizz', 0, 0.7], [1.5, 'tweet', 0, 0.6], [2.4, 'slide', 1], [3.2, 'whump'], [3.25, 'boing', 1], [3.7, 'coo']],
        v: () => 0,
        high: (a) => (a < 0.45 ? 0 : 560 * hill(seg(a, 0.45, 3.2)) ** 0.8),
        cues: [
          [0.6, (f, t) => crowd(f, t, ['point'], 2.4)],
          [3.2, (f, t) => {
            f.play.shake(5);
            f.play.street.crumbs(f.x, f.y, t, 26, 170, 190);
            for (const q of f.play.street.kids) q.hit = t;
            for (const w of f.play.stage.order) w.lag += 4;
          }]
        ],
        look(f, a) {
          const k = seg(a, 0, 0.4) * (1 - seg(a, 0.45, 0.5)),
            p = a > 3.2 ? plop(a - 3.2, 0.45) : { sx: 1, sy: 1 };
          ROLE.bass.look(f, a < 3.2 ? 'wow' : 'glad', { sx: (1 + 0.25 * k) * p.sx, sy: (1 - 0.32 * k) * p.sy, wear: a > 1.6 ? (c) => f.pic('pigeon-sit', c[0] - 2, c[1] - 24, { sx: 1.2, sy: 1.2 }) : null });
          f.shout('BOING!', 90, 0, 32, a - 0.45, 0.9, { c: YELLOW });
          f.shout(pl() ? 'GRU?' : 'COO?', 70, -4, 18, a - 3.7, 0.85, { c: WHITE });
        }
      },
      {
        d: 3.8,
        say: { en: ['Downhill.', 'It isn’t even a hill.'], pl: ['Z górki na pazurki.', 'A tu nawet nie ma górki.'] },
        noise: [[0, 'slip', 0], [0.3, 'whump', 0, 0.5], [0.45, 'skate'], [0.6, 'whoo', 0, 0.9], [1.4, 'skate', 0, 0.8], [3.0, 'skid', 0, 0.6], [3.3, 'boing', 2]],
        v: (a) => (a < 0.35 ? 0.5 : 0.8 + 3.8 * (1 - ease(seg(a, 2.2, 3.2)))),
        tick(f, a) {
          if (a > 0.4 && a < 3 && f.each(0.07)) f.puff(60, 116, 1, 0.7);
        },
        look(f, a) {
          const k = ease(seg(a, 0.05, 0.35)) * (1 - over(seg(a, 3.1, 3.4)));
          f.dash(seg(a, 0.4, 0.7) * (1 - seg(a, 2.4, 3)));
          // flat on the bass, feet first
          f.all({ rot: 1.42 * k + 0.03 * sin(a * 19) * k, px: 92, py: 112, x: -26 * k }, () => f.me(k > 0.4 ? 'wow' : 'glad'));
          f.shout(pl() ? 'WIIIIIUUU!' : 'WHEEEEEE!', 88, 40, 23, a - 0.4, 1.9, { c: BLUE });
        }
      },
      {
        d: 4.2,
        say: { en: ['He can sleep anywhere.', 'It’s the only way to get any.'], pl: ['Śpi, gdzie popadnie.', 'Inaczej by się nie wyspał.'] },
        noise: [[0, 'yawn', 0, 0.8], [1.0, 'snooze', 0], [2.6, 'snooze', 0, 0.7], [3.3, 'slip', 1], [3.4, 'gasp']],
        v: () => 0,
        look(f, a) {
          const fall = a < 3.3 ? 0.42 * ease(seg(a, 0.9, 3.3)) : 0.42 * (1 - over(seg(a, 3.3, 3.6)));
          ROLE.bass.look(f, a > 3.3 ? 'wow' : 'rest', { rot: -fall });
          if (a > 0.8 && a < 3.3) zeds(f, 70 - 40 * fall, 20 + 14 * fall, 3);
          f.shout(pl() ? 'HOPLA!' : 'WHOOPS!', 88, 4, 20, a - 3.32, 0.8, { c: RED });
        }
      }
    ]
  };

  /* ---------- Yusuf Demir and the kettle ---------- */

  ROLE.accordion = {
    mid: 94,
    ground: 118,
    wide: 126,
    tall: 90,
    v: 42,
    beat: STEP * 2,
    hum: (f, n) => (f.play.note('reeds', f.x, 58, [0, 2, 1, 3][n & 3], { v: 0.35 }), f.puff(140, 60, 1, 0.45)),
    pace: (f) => 1 + 0.75 * swing(f, 2),
    look(f, pose, o) {
      const q = o || {},
        s = 1 + 0.07 * swing(f, 1);
      f.seat('seat-stool', 71, 114);
      f.me(pose, { on: 'feet', sx: (q.sx || 1) * s, sy: (q.sy || 1) * (2 - s), y: q.y || 0 });
      f.pic('teacart', 128, 118, { rot: 0.02 * sin(f.went * 0.2) + (q.cart || 0), sx: q.fat || 1, sy: 2 - (q.fat || 1) });
    },
    acts: [
      {
        d: 5.2,
        say: { en: ['Tea!', 'Nobody says no. Nobody has ever been asked.'], pl: ['Herbatka!', 'Nikt nie odmawia. Nikogo zresztą nie pyta.'] },
        noise: [[0, 'whistle', 0, 0.7], [0.4, 'clink'], [0.9, 'whizz', 0, 0.5], [1.7, 'pop', 1], [2.2, 'slurp', 0], [2.8, 'slurp', 1], [3.6, 'whew', 62], [4.1, 'giggle', 0]],
        v: () => 0.15,
        begin(f) {
          f.guests = kidsNear(f).slice(0, 2);
        },
        cues: [
          [1.75, (f, t) => {
            for (const q of f.guests) if (!q.busy) q.play(['eat-0', 'eat-1'], t, 2.6, { fps: 2.5, way: f.x > q.x ? 1 : -1 });
          }],
          [3.5, (f) => {
            for (const q of f.guests) {
              f.play.puff(q.x, q.y - q.tall * 0.75, 3, 'front', 0.7, [1.2, 1.1, 1.05]);
              f.play.float('heart', q.x, q.y - q.tall, INKS[1], 2);
            }
          }]
        ],
        look(f, a) {
          ROLE.accordion.look(f, a < 0.6 ? 'wow' : 'glad', { fat: 1 + 0.08 * jelly(a, 26, 3) });
          if (a < 1) for (let i = 0; i < 6; i++) {
            const u = (a * 1.8 + i / 6) % 1;
            f.pic('puff-' + (i % 3), 142 + 10 * sin(u * 5 + i), 58 - 40 * u, { sx: 0.5 + u, sy: 0.5 + u, a: 0.8 * (1 - u), rot: i });
          }
          f.guests.forEach((q, i) => {
            const u = ease(seg(a, 0.8 + i * 0.1, 1.7)),
              drink = a > 1.7,
              X = drink ? q.x + (f.x > q.x ? 1 : -1) * 9 : q.x,
              x1 = f.role.mid + ((X - f.x) * f.flip) / f.k,
              y1 = f.role.ground + (q.y - q.tall * 0.52 - f.y) / f.k;
            if (a < 0.75 || a > 3.5) return;
            f.pic('mug', lerp(128, x1, u), lerp(76, y1, u) - 62 * hill(u) + (drink ? 1.5 * sin(a * 6) : 0), { sx: 1, sy: 1, rot: drink ? -0.35 * hill((a % 0.6) / 0.6) : 0.25 * sin(a * 9) });
          });
          f.shout(pl() ? 'HERBATKI?' : 'TEA?', 100, 12, 21, a - 0.4, 1.4, { c: YELLOW });
          f.shout('AAAH!', 100, 14, 19, a - 3.6, 1.1, { c: PINK });
        }
      },
      {
        d: 4.4,
        say: { en: ['The kettle is in a hurry.', 'Departing from the pavement: the tea train.'], pl: ['Czajnik się spieszy.', 'Pociąg herbaciany odjeżdża z chodnika.'] },
        noise: [[0, 'whistle'], [0.7, 'train'], [1.7, 'train', 0, 0.9], [2.7, 'train', 0, 0.6], [3.8, 'pfft', 0, 0.5]],
        v: (a) => 0.3 + 3.9 * seg(a, 0.5, 1.2) * (1 - ease(seg(a, 3, 4.1))),
        cues: [[0.8, (f, t) => crowd(f, t, ['cheer-0', 'cheer-1'], 2)]],
        tick(f, a) {
          if (a > 0.3 && a < 3.6 && f.each(0.12)) f.puff(142, 56, 1, 1.0);
        },
        look(f, a) {
          const go = seg(a, 0.5, 0.9) * (1 - seg(a, 3, 3.8)),
            c = sin(a * 26);
          f.dash(go);
          f.all({ y: -1.5 * abs(c) * go }, () => ROLE.accordion.look(f, a < 3.4 ? 'wow' : 'glad', { sx: 1 + 0.1 * c * go, cart: -0.08 * go, fat: 1 + 0.05 * c * go }));
          f.shout(pl() ? 'CIUCH CIUCH!' : 'CHOO CHOO!', 96, 6, 21, a - 0.6, 2, { c: RED });
        }
      },
      {
        d: 3.8,
        say: { en: ['It goes on for a bit.', 'He bought it by the metre.'], pl: ['Trochę się ciągnie.', 'Kupiony na metry.'] },
        noise: [[0, 'creak', 0], [0.3, 'reeds', 58], [0.7, 'reeds', 63], [1.1, 'reeds', 67], [1.5, 'reeds', 70], [2.3, 'boing', 0], [2.35, 'honk', 1], [2.7, 'reeds', 75, 0.6]],
        v: () => 0,
        look(f, a) {
          const k = ease(seg(a, 0.1, 2.2)) * (a < 2.3 ? 1 : 0),
            j = a > 2.3 ? 0.3 * jelly(a - 2.3, 22, 3.4) : 0,
            b = f.body('rest'),
            pull = 74 * k,
            C = b.mid[0];
          f.seat('seat-stool', 71, 114);
          if (k > 0) {
            // the man stays where he is, his two ends go for a walk, and there are folds all the way
            const n = 2 + floor(pull / 5);
            f.me('wow', { crop: [C - 19, -99, C + 19, 300] });
            for (let i = 0; i <= n; i++) f.pic('accordion:mini-wow', lerp(-pull, pull, i / n), 0, { crop: [C - 5, 58, C + 5, 88] });
            f.me('wow', { x: -pull, crop: [-99, 54, C - 4, 93] });
            f.me('wow', { x: pull, crop: [C + 4, 54, 300, 93] });
          } else f.me('glad', { sx: 1 + j, sy: 1 - j });
          f.pic('teacart', 128 + (a < 2.3 ? pull * 0.9 : 66 * (1 - ease(seg(a, 2.5, 3.6)))), 118, { rot: a < 2.3 ? 0.04 * sin(a * 9) : 0 });
          f.shout(pl() ? 'IIIIIIIII…' : 'EEEEEEEEE …', 72, 14, 20, a - 0.3, 1.9, { c: BLUE });
          f.shout('BOING!', 72, 10, 28, a - 2.32, 1, { c: YELLOW });
        }
      }
    ]
  };

  /* ================= who is out there just now ================= */

  QH.ROLE = ROLE;
  QH.commute = function (play, add) {
    const list = [];
    let side = random() < 0.5 ? 1 : -1;
    const enter = (id, back) => {
      const { L } = play,
        lanes = [L.GY + 43, L.GY + 80],
        busy = lanes.map((y) => list.filter((c) => c.lane === y).length),
        lane = lanes[busy[0] === busy[1] ? floor(random() * 2) : busy[0] < busy[1] ? 0 : 1];
      // (usually the other way than the last one)
      if (random() < 0.7) side = -side;
      const c = new Commuter(play, add, id, side, lane, back);
      if (c.phase === 'wall') {
        // (doors are for people)
        const q = L.cells[id];
        c.x = q.x + 84;
        c.y = c.y0 = q.y + 128;
      }
      const step = c.step;
      c.step = (t, dt) => {
        const ok = step.call(c, t, dt);
        if (ok === false) list.splice(list.indexOf(c), 1);
        return ok;
      };
      list.push(c);
      return play.enter(c);
    };
    add.commute = {
      list,
      ready: (id) => !!ROLE[id] && play.art.has(ROLE[id].need || id + ':mini-rest', 1),
      // Off to work.
      go(id) {
        return this.ready(id) ? enter(id, false) : add.day.gone(id);
      },
      // Home again, from one side or the other.
      come(id) {
        return this.ready(id) ? enter(id, true) : add.day.home(id);
      },
      clear() {
        for (const c of list) {
          const i = play.street.actors.indexOf(c);
          if (i >= 0) play.street.actors.splice(i, 1);
        }
        list.length = 0;
      }
    };
    return add.commute;
  };

  /* ================= Mr. Osgood gets his own back ================= */

  // Seven o'clock, the biggest drum in the world, and nobody can say a word. After
  // that he sweeps the street, which is what he is for.
  QH.drummer = function (play, add, D, T) {
    const { stage, street, art } = play,
      { L } = play;
    if (!art.has('osgood-drum-0', 1)) return null;
    const N = 12,
      first = T + 3,
      k = 1.2 * stage.big,
      door = L.door.x + L.door.w / 2,
      lo = L.W * 0.13,
      hi = L.W * 0.87,
      step = (art.info('osgood-drum-0').stride || 39) * k,
      sweep = (art.info('osgood-sweep-0').stride || 17) * k * 1.5;
    D.door(T + 0.15, 2.7);
    play.in(0.1, () => play.noise('patter', door, { v: 0.4 }));
    const ACTS = [
      {
        d: 4.4,
        say: { en: ['Quiet hours are over.', 'So now he can finally sleep.'], pl: ['Koniec ciszy nocnej.', 'Wreszcie może spokojnie pospać.'] },
        noise: [[0, 'yawn', 0, 0.8], [0.9, 'snooze', 0], [2.4, 'snooze', 0, 0.8], [3.6, 'slip', 0, 0.8], [3.75, 'gasp']]
      },
      {
        d: 4,
        say: { en: ['He does have a sense of humour.', 'It only works in daylight.'], pl: ['On jednak ma poczucie humoru.', 'Działa tylko za dnia.'] },
        noise: [[0, 'hey'], [0.3, 'twang', 58], [0.8, 'twang', 63], [1.3, 'twang', 67], [1.8, 'twang', 70], [2.3, 'twang', 75], [3, 'tada']]
      },
      {
        d: 4.6,
        say: { en: ['A little too thorough.', 'The snow has swept him.'], pl: ['Trochę się zapędził.', 'To śnieg zamiótł jego.'] },
        noise: [[0, 'scrub', 0], [0.4, 'scrub', 1], [0.8, 'scrub', 0], [1.2, 'scrub', 1], [1.5, 'whump', 0, 0.7], [2.6, 'brr'], [3.3, 'pop', 0], [3.35, 'hey'], [3.6, 'giggle', 1]]
      }
    ];
    const o = {
      kind: 'osgood',
      x: door,
      y: L.GY - 2,
      way: L.door.x > L.W / 2 ? -1 : 1,
      size: 0.8,
      mode: 'drum',
      beat: 0, // how many there have been
      hit: -9,
      went: 0,
      n: 0,
      act: null,
      hide: false,
      step(t, dt) {
        const u = t - T - 0.5;
        if (u < 0 || this.hide) return true;
        const e = ease(clamp(u / 1.5, 0, 1)),
          lane = this.mode === 'drum' ? L.GY + 56 : L.GY + 31;
        if (this.mode === 'drum') {
          this.y = lerp(L.GY - 2, lane, e);
          this.size = lerp(0.8, 1, e);
          if (u > 0.5) this.x += this.way * step * dt * (t < first ? 0.5 : 1);
          if ((this.way > 0 && this.x > hi) || (this.way < 0 && this.x < lo)) this.turn(t);
          if (this.beat < N && t >= first + this.beat) this.bang(t);
          if (this.beat >= N && t > first + N - 1 + 0.55) {
            // the last one was a little too good
            this.mode = 'leap';
            this.since = t;
            play.noise('whoo', this.x, { v: 0.6 });
          }
          return true;
        }
        if (this.mode === 'leap') {
          if (t - this.since > 1.5) {
            this.mode = 'sweep';
            play.puff(this.x, this.y - 30, 7, 'front', 1.5);
            play.noise('poof', this.x);
          }
          return true;
        }
        this.y += (lane - this.y) * (1 - exp(-dt / 0.6));
        if (this.act) {
          const a = t - this.since;
          if (a > this.act.d) this.act = null;
          else if (this.act === ACTS[2] && a < 1.5 && random() < dt * 40) street.crumbs(this.x + between(-30, 30), this.y, t, 4, 130, 140);
          return true;
        }
        if (D.eve) {
          // and he locks up
          const to = door - this.x;
          this.way = sign(to) || 1;
          this.x += this.way * min(abs(to), 130 * dt);
          this.went += 130 * dt;
          if (abs(to) < 2) {
            if (!this.gone) (this.gone = t), D.door(t, 1.2);
            this.y = lerp(L.GY + 31, L.GY - 2, clamp((t - this.gone) / 0.7, 0, 1));
            this.size = lerp(1, 0.8, clamp((t - this.gone) / 0.7, 0, 1));
            return t - this.gone < 0.8;
          }
          return true;
        }
        this.x += this.way * sweep * dt;
        this.went += sweep * dt;
        if ((this.way > 0 && this.x > L.W * 0.95) || (this.way < 0 && this.x < L.W * 0.05)) this.turn(t);
        const n = floor(this.went / sweep);
        if (n !== this.stroke) {
          this.stroke = n;
          const x = this.x + this.way * 34 * k;
          street.crumbs(x, this.y, t, 4, 26, 70);
          if (n % 3 === 0) play.noise('scrub', x, { m: n & 1, v: 0.16 });
          // everything has to be nice and smooth
          street.prints = street.prints.filter((p) => abs(p[0] - x) > 26 || abs(p[1] - this.y) > 16);
          street.dents = street.dents.filter((p) => abs(p[0] - x) > 26 || abs(p[1] - this.y) > 16);
        }
        return true;
      },
      turn(t) {
        this.way = -this.way;
        this.turned = t;
      },
      bang(t) {
        const p = art.pt('osgood-drum-0', 'hit') || [10, -36],
          x = this.x + this.way * p[0] * k,
          y = this.y + p[1] * k;
        this.hit = t;
        D.boom(x, this.beat++);
        this.ring = [x, y];
        street.crumbs(this.x, this.y, t, 6, 60, 130);
        for (const q of street.kids) if (!q.home && !q.gone) q.hit = t;
        if (this.beat <= 3 || this.beat === N) add.cry('BOOM!', 'BUM!', x, y - 84, this.beat === N ? 44 : 34, ['#ff5a4a', '#ffd23f', '#5ac8ff'][this.beat % 3], 0.8);
      },
      draw(g, a, t) {
        const u = t - T - 0.5;
        if (u < 0 || this.hide) return;
        const s = k * this.size,
          v = min(1, u * 4) * (this.gone ? 1 - clamp((t - this.gone - 0.4) / 0.4, 0, 1) : 1),
          flip = t - (this.turned || -9) < 0.3 ? abs(cos((PI * (t - this.turned)) / 0.3)) * 0.8 + 0.2 : 1;
        QH.shadow(g, this.x, this.y, 34 * s, 0.55 * v, stage.dawn);
        if (this.mode === 'drum') {
          const z = t - this.hit,
            j = t < first ? 0 : 3.4 * abs(sin(PI * (t - first))),
            n = t < first ? floor(u * 3) & 3 : floor((((t - first) % 1) + 1) % 1 * 4);
          a.draw('osgood-drum-' + n, this.x, this.y - j, { sx: s * this.way * flip, sy: s, a: v, rot: this.way * 0.03 * sin(PI * 2 * (t - first)) });
          if (z < 0.7 && this.ring)
            for (let i = 0; i < 2; i++) {
              const w = clamp((z - i * 0.12) / 0.55, 0, 1);
              if (w > 0 && w < 1) QH.bits.draw(g, 'rim', this.ring[0], this.ring[1], 40 + 330 * w, 40 + 330 * w, [2, 1.7, 0.8], 0.6 * (1 - w), { rot: 0 });
            }
          return;
        }
        if (this.mode === 'leap') {
          const w = t - this.since,
            h = 70 * hill(w / 1.1),
            p = w > 1.1 ? plop(w - 1.1, 0.35) : { sx: 1, sy: 1 };
          a.draw('osgood-cheer', this.x, this.y - h * k, { sx: s * this.way * p.sx, sy: s * p.sy, rot: w < 1.1 ? 0.12 * sin(w * 14) : 0 });
          return;
        }
        const b = this.act && t - this.since;
        if (this.act === ACTS[0]) {
          const lean = 0.2 * ease(seg(b, 0.6, 3.5)) * (1 - over(seg(b, 3.6, 3.8)));
          a.draw(b < 3.7 ? 'osgood-sweep-1' : 'osgood-cheer', this.x, this.y, { sx: s * this.way, sy: s * (1 + 0.012 * sin(b * 2.6)), rot: this.way * lean });
          if (b > 0.7 && b < 3.5)
            for (let i = 0; i < 3; i++) {
              const w = (b * 0.42 + i / 3) % 1;
              QH.bits.draw(g, 'zed', this.x + this.way * (30 + 10 * w), this.y - (82 + 30 * w) * k, (9 + 11 * w) * k, (9 + 11 * w) * k, [1.2, 1.25, 1.6], min(1, w * 6, (1 - w) * 3), { rot: 0.2 * sin(w * 5) });
            }
          return;
        }
        if (this.act === ACTS[1]) {
          const c = cos(b * PI);
          a.draw('osgood-cheer', this.x, this.y - 13 * abs(sin(b * PI * 2)), { sx: s * (c < 0 ? -1 : 1) * max(0.3, sqrt(abs(c))), sy: s, rot: 0.1 * sin(b * 6) });
          if (t > (this.note || 0)) {
            this.note = t + 0.3;
            play.notes(this.x, this.y - 88 * k, 1);
          }
          return;
        }
        if (this.act === ACTS[2]) {
          const heap = over(seg(b, 0.3, 1.5)) * (1 - over(seg(b, 3.3, 3.5))),
            out = b > 3.3;
          if (b < 1.5 || out) a.draw(out ? 'osgood-cheer' : 'osgood-sweep-' + (floor(b * 20) & 3), this.x, this.y - (out ? 34 * hill(seg(b, 3.3, 3.8)) : 0), { sx: s * this.way * (!out && floor(b * 5) & 1 ? -1 : 1), sy: s });
          if (b >= 1.4 && !out) {
            const w = b > 2.5 ? 0.05 * sin(b * 50) : 0;
            a.draw('snowman-whole', this.x, this.y, { sx: 1.05 * k, sy: 1.05 * k * (1 + 0.1 * jelly(b - 1.5, 20, 5)), rot: w });
          }
          if (heap > 0.02 && b < 2)
            for (let i = 0; i < 9; i++) a.draw('puff-' + (i % 3), this.x + (i - 4) * 11 * k, this.y - (10 + (i % 3) * 22 * heap) * k, { sx: 1.7 * k * heap * (1 - seg(b, 1.5, 2)), sy: 1.7 * k * heap * (1 - seg(b, 1.5, 2)), rot: i + b, a: 0.95 });
          if (b > 3.3 && b < 3.9) for (let i = 0; i < 8; i++) a.draw('lump-' + (i % 3), this.x + (i - 3.5) * 60 * (b - 3.3) * k, this.y - 60 * k - (120 * (b - 3.3) - 260 * (b - 3.3) ** 2) * k, { rot: b * 9 + i, sx: 1.1, sy: 1.1 });
          return;
        }
        a.draw('osgood-sweep-' + (floor((((this.went / sweep) % 1) + 1) * 4) & 3), this.x, this.y, { sx: s * this.way * flip, sy: s, a: v });
      },
      over(x, y) {
        return t0() > T + 0.6 && !this.hide && abs(x - this.x) < 34 * k && y < this.y + 6 && y > this.y - 92 * k;
      },
      tap(t, x, y) {
        play.sparks(x, y, 5, INKS[0], 50);
        if (this.mode !== 'sweep' || this.act) {
          // he has waited for this all night. One more can't hurt
          play.noise('boom', this.x, { m: this.n++ % 3, v: 0.6 });
          this.hit = t;
          this.ring = [this.x, this.y - 40 * k];
          return;
        }
        const w = (this.act = ACTS[this.n++ % 3]),
          s = w.say[QH.lang];
        this.since = t;
        for (const [at, n, m, v] of w.noise) play.noise(n, this.x, { in: at, m, v });
        play.say({ flat: L.cells.broom.flat, title: s[0], line: s[1] }, w.d + 1.5);
        if (w === ACTS[1]) for (const q of street.kids) if (!q.busy) q.play(['cheer-0', 'cheer-1'], t + 0.5, 2.4, { fps: 6 });
      }
    };
    const t0 = () => play.clock();
    D.osgood = o;
    return play.enter(o);
  };
})(typeof window !== 'undefined' ? window : globalThis);
