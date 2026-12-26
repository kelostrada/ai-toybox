/* Quiet Hours: the neighbours go out.

   By day somebody draws the curtain now and then, puts a coat on, comes out of the
   front door and walks to the end of the street. As long as they are gone, nobody is
   in that room. They come back on foot or with the 24, and through the same door. And
   whoever throws too many snowballs into an empty room will see them a good deal sooner. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, ceil, min, max, abs, exp, round, sign, random } = Math;
  const { pick, between, INKS } = QH;
  const { seg, jelly } = QH.kit;
  const BEAT = QH.BAR / 4;
  const RED = '#ff5a4a',
    BLUE = '#5ac8ff',
    PINK = '#ff7ac0',
    GREEN = '#a6e34a',
    GOLD = '#ffd23f';

  /* ---------- who goes out ---------- */

  // voice: how high it is; hello: what they say; ouch: what they find when there is snow in
  // the room; wide: how much of the street they take up. (Four of them never leave the house.)
  const HELLO = ['GOOD MORNING!', 'DZIEŃ DOBRY!'];
  const WHO = {
    accordion: { voice: 0.8, ouch: ['MY TEA HAS GONE COLD!', 'HERBATA MI WYSTYGŁA!'] },
    bass: { voice: 0.72, hello: ['HEJ!', 'HEJ!'], ouch: ['MY SLIPPERS!', 'MOJE KAPCIE!'] },
    cello: { voice: 0.82, hello: ['HI THERE!', 'CZEŚĆ!'], ouch: ['THE FRIDGE IS COLD!', 'LODÓWKA MARZNIE!'] },
    clock: { voice: 0.86, ouch: ['MY CLOCK HAS A COLD!', 'ZEGAR MA KATAR!'] },
    knitter: { voice: 1.12, wide: 20, ouch: ['MY WOOL!', 'MOJA WEŁNA!'] },
    trumpet: { voice: 1.12, hello: ['HOLA!', 'HOLA!'], ouch: ['EVEN IN THE WARDROBE!', 'NAWET W SZAFIE!'] },
    pingpong: { voice: 1.35, wide: 27, hello: ['HEJ! HEJ!', 'HEJ! HEJ!'], ouch: ['THAT WAS OUT!', 'TO BYŁ AUT!'] },
    tent: { voice: 1.42, hello: ['RAWR!', 'WRRR!'], ouch: ['MY TENT IS AN IGLOO!', 'MAM W POKOJU IGLOO!'] },
    plants: { voice: 1.15, ouch: ['THE FERN IS COLD!', 'PAPROTCE ZIMNO!'] },
    leak: { voice: 1.02, ouch: ['NOW IT SNOWS AS WELL!', 'TERAZ JESZCZE ŚNIEG!'] },
    shower: { voice: 0.74, wide: 21, hello: ['MORNING!', 'DZIEŃ DOBRY!'], ouch: ['SNOW IN THE BATH!', 'ŚNIEG W WANNIE!'] },
    tap: { voice: 0.98, hello: ['GOOD DAY TO YOU!', 'MOJE USZANOWANIE!'], ouch: ['MY DANCE FLOOR!', 'MÓJ PARKIET!'] },
    gramophone: { voice: 0.92, wide: 30, ouch: ['THE RECORD IS FROZEN!', 'PŁYTA ZAMARZŁA!'] },
    cradle: { voice: 1, wide: 42, hello: ['GOO GOO!', 'GU GU!'], ouch: ['SHHH! THE BABY!', 'CIII! DZIECKO!'] },
    glasses: { voice: 1.06, ouch: ['I ORDERED NO ICE!', 'NIE ZAMAWIAŁAM LODU!'] },
    morse: { voice: 0.72, hello: ['AHOY!', 'AHOJ!'], ouch: ['SNOW ON BOARD!', 'ŚNIEG NA POKŁADZIE!'] },
    novelist: { voice: 0.88, hello: ['OH! GOOD MORNING!', 'O! DZIEŃ DOBRY!'], ouch: ['PAGE 413 IS WET!', 'STRONA 413 ZAMOKŁA!'] },
    piano: { voice: 0.82, ouch: ['SNOW IN THE PIANO!', 'ŚNIEG W PIANINIE!'] },
    dog: { voice: 1, wide: 20, hello: ['WOOF!', 'HAU!'], ouch: ['WOOF?', 'HAU?'] }
  };
  // Mr. Osgood is outside anyway, all day long. But he has a window as well.
  const JANITOR = { voice: 0.72, ouch: ['BUT I SWEPT IN HERE!', 'PRZECIEŻ TU ZAMIATAŁEM!'] };
  // Whoever goes first should be somebody one likes to see.
  const FIRST = ['pingpong', 'tent', 'cradle', 'dog', 'bass', 'leak'];
  // The dog has pictures of his own, and Mr. Osgood never lets go of his broom.
  const PAWS = { hi: 'dog-bark', stand: 'dog-sit', slip: 'dog-shake-0', 'cross-0': 'dog-bark', 'cross-1': 'dog-sit' },
    BROOM = { hi: 'osgood-cheer', 'cross-0': 'osgood-cheer', 'cross-1': 'osgood-sweep-1' };
  const picture = (id, p) => (id === 'dog' ? PAWS[p] || 'dog-' + p : id === 'broom' ? BROOM[p] || 'osgood-sweep-' + p.slice(-1) : 'w-' + id + '-' + (p === 'stand' ? 'walk-1' : p.replace('run', 'walk')));
  const frames = (id, run) => (id === 'dog' ? (run ? 4 : 6) : 4);

  const SAY = {
    en: {
      dressing: ['', 'Hat, scarf, gloves. And off we go.'],
      lead: ['', 'Looking for the lead. He can do the rest himself.'],
      stairs: ['', 'Back again. First the snow has to come off the boots.'],
      indoors: ['It is snowing in there.', 'Somebody is going to be very surprised.'],
      uhoh: ['Uh-oh.', 'Somebody has noticed.'],
      sweep: ['What goes in must come out.', 'That is how it is with snow.']
    },
    pl: {
      dressing: ['', 'Jeszcze tylko czapka, szalik i rękawiczki.'],
      lead: ['', 'Szuka smyczy. Z resztą poradzi sobie sam.'],
      stairs: ['', 'Już z powrotem. Trzeba tylko otrzepać buty.'],
      indoors: ['W pokoju pada śnieg!', 'Ktoś się bardzo zdziwi.'],
      uhoh: ['O-oo!', 'Ktoś to zauważył.'],
      sweep: ['Kto do okna śnieg wrzuca,', 'temu na głowę wraca.']
    }
  };
  for (const l in SAY) Object.assign(QH.TEXT[l].say, SAY[l]);

  /* ---------- and what they find ---------- */

  // Somebody comes in with their coat still on, and there is a heap of snow in the room.
  // Out it goes, the same way. (n: how many armfuls; dig: when they begin; each: how long one takes)
  QH.SKITS['am-back'] = {
    d: 9,
    noise: [],
    inside(f, u) {
      const { id, n, dig, each } = f,
        dog = id === 'dog',
        broom = id === 'broom',
        k = dog ? 1.5 : 1.06,
        H = QH.kit.H,
        i = floor((u - dig) / each),
        q = (u - dig) / each - i,
        busy = i >= 0 && i < n,
        z = u - dig - n * each,
        in_ = seg(u, 0.05, 0.8),
        o = { sx: k, sy: k, rot: 0.2 * jelly(f.now - f.bump, 21, 5) },
        room = 'day' + (f.near ? '@' : ':') + id + ':left';
      let x = lerp(-50, 70, in_),
        y = H + (dog ? -1 : 7),
        p;
      f.room();
      if (f.art.at[room]) f.pic(room, 0, 0);
      f.w.drift(f.art, 0, 0, f.tint, false);
      if (in_ < 1) p = 'walk-' + (floor(u * 9) % 4);
      else if (i < 0) {
        // what is this?
        p = floor(u * (dog ? 2.5 : 4)) & 1 ? 'cross-0' : 'cross-1';
        y -= 4 * abs(sin(u * 8));
      } else if (busy && dog) {
        // (he has always known how to do this)
        p = 'run-' + (floor(u * 15) & 3);
        o.sx = -k;
        x += 26 + 2 * sin(u * 40);
      } else if (busy && broom) {
        // (and he does it for a living)
        p = 'run-' + (floor(u * 17) & 3);
        x += 3 * sin(u * 34);
      } else if (busy) {
        p = q < 0.45 ? 'cross-0' : 'cross-1';
        o.rot += q < 0.45 ? -0.16 * ease(q / 0.45) : 0.24 * (1 - ease(seg(q, 0.5, 1)));
      } else {
        p = 'hi';
        y -= 7 * abs(sin(z * 7)) * (z < 1.6 ? 1 : 0);
      }
      f.pic(picture(id, p), x, y, o);
      if (busy && !dog && !broom && q < 0.45) {
        const [hx, hy] = f.art.pt(picture(id, 'cross-0'), 'hand') || [18, -64],
          c = f.tint.map((v) => v * 1.2);
        f.pic('lump-1', x + hx * k, y + hy * k - 6, { sx: 1.25, sy: 1.5, tint: c, rot: 0.2 * sin(u * 20) });
      }
      f.w.drift(f.art, 0, 0, f.tint, true);
      const a = u - 0.85;
      if (a > 0 && a < 0.9) for (const s of [-1, 1]) f.bit('bang', x + s * 27, 26, 24 * min(1, a * 7) * (1 - seg(a, 0.7, 0.9)), s > 0 ? [2, 0.7, 0.35] : [2, 1.5, 0.35], 1, { rot: 0.25 * s });
      if (f.now - f.bump < 1.2) f.pic('splat-0', x + 6, y - (dog ? 34 : 62) * k + 9 * (f.now - f.bump), { sx: 0.7, sy: 0.75, tint: [1.25, 1.25, 1.25], a: min(1, (1.2 - f.now + f.bump) * 4) });
    }
  };

  QH.walkers = function (play, add, game) {
    const { stage, street, flock } = play,
      { art } = stage;
    if (!art.at['w-clock-walk-0']) return;
    const { Tale, stars } = add.daystreet,
      big = () => stage.big,
      GY = () => play.L.GY,
      door = () => play.L.door.x + play.L.door.w / 2,
      SMALL = 0.84; // as far away as the doorstep

    /* ================= the two of you ================= */

    const at = (k) => !k.home && !k.gone && !k.out && !k.hide,
      idle = (k) => at(k) && !k.treat && !k.seat && !add.sled.has(k);
    // Whoever has nothing better to do.
    const girls = (poses, t, secs, x, o) => {
      for (const k of street.kids) if (idle(k) && !(k.act && k.act.poses[0] === 'hit')) k.play(poses, t, secs, { fps: 5, way: x > k.x ? 1 : -1, ...(o || {}) });
    };
    const giggle = (late, v) => {
      for (const k of street.kids) if (at(k)) play.noise('giggle', k.x, { m: k.off < 0 ? 0 : 1, in: late + random() * 0.25, v: v || 0.8 });
    };
    // Everybody laughs in their own way.
    const laughter = (id, x, t) => {
      const { voice: v } = WHO[id] || JANITOR;
      if (id === 'dog') for (let i = 0; i < 2; i++) play.noise('bark', x, { m: i, at: t + i * 0.3 });
      else if (id === 'broom') play.noise('hoho', x, { at: t, rate: 0.88 });
      else play.noise('giggle', x, { m: v > 1.3 ? 1 : v > 1.01 ? 2 : 3, at: t, rate: v > 1.3 ? 0.92 : 0.45 + 0.6 * v });
    };
    const nearest = (x, ok) => street.kids.filter(ok || idle).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
    const seen = (x, y) => {
      const { cam, vw, vh } = stage,
        X = cam.sx(x),
        Y = cam.sy(y);
      return X > 0 && X < vw && Y > 0 && Y < vh;
    };

    /* ================= somebody out for a walk ================= */

    class Neighbour {
      // mode: door (coming out), walk, run, in (going in)
      constructor(id, x, y, o) {
        Object.assign(this, { kind: 'neighbour', id, who: WHO[id], x, y, goal: x, way: 1, lane: GY() + 47, size: 1, a: 1, mode: 'walk', pace: 1, went: random(), halt: 0, hit: -9, turned: -9, n: 0, now: play.clock(), t0: 0, act: null, tale: null, leap: null, then: null, look: null, hide: false, dead: false, met: false, moving: false }, o);
        this.k = (id === 'dog' ? 1.25 : 1.1) * big();
        this.stride = (art.info(picture(id, 'walk-0')).stride || 42) * this.k;
        this.tall = -art.at[picture(id, id === 'dog' ? 'walk-0' : 'hi')][6] * this.k;
        this.wide = (this.who.wide || 17) * this.k;
      }
      get speed() {
        // (everybody takes about as many steps; some of them are longer)
        return (this.id === 'dog' ? 62 * this.k : this.stride * 1.28) * this.pace;
      }
      get fast() {
        return this.pace > (this.id === 'dog' ? 1.5 : 2.6);
      }
      get there() {
        return abs(this.goal - this.x) < 2;
      }
      // Where a part of them is just now: top, face, hand.
      spot(key) {
        const q = art.pt(picture(this.id, this.pose(this.now)), key) || [0, -this.tall / this.k];
        return [this.x + q[0] * this.way * this.k * this.size, this.y - this.up(this.now) + q[1] * this.k * this.size];
      }
      up(t) {
        const l = this.leap,
          u = l ? (t - l.t) / l.d : 2,
          // (from a step, or up and down again)
          h = u < 0 || u > 1 ? 0 : l.down ? l.h * (1 - u * u) : l.h * 4 * u * (1 - u);
        return h + (this.bob && t < this.bob.end ? this.bob.h * abs(sin((PI * t) / this.bob.p)) : 0);
      }

      /* what a story about them is told with */

      tell(gen) {
        this.act = null;
        this.tale = new Tale(this, gen.call(this));
      }
      show(l, secs, o) {
        this.act = { l: [].concat(l), t: this.now, end: this.now + secs, fps: 4, ...(o || {}) };
      }
      noise(k, o) {
        play.noise(k, this.x, { at: this.now + ((o && o.in) || 0), ...(o || {}) });
      }
      voice(k, o) {
        this.noise(k, { rate: this.who.voice, ...(o || {}) });
      }
      laugh(late) {
        laughter(this.id, this.x, this.now + (late || 0));
      }
      note(k, low, n, late, v) {
        play.note(k, this.x, low, n, { at: this.now + late, v });
      }
      // (nobody can say two things at once)
      cry(l, size, colour, secs) {
        const w = 60 + size * 3,
          old = this.word;
        if (old) old.d = min(old.d, play.clock() - old.t + 0.1);
        this.word = add.cry(l[0], l[1], clamp(this.x, w, play.L.W - w), this.y - this.tall - 20 * big(), size, colour, secs || 1.2);
      }
      // Turn round, if whoever is at `x` stands behind them.
      face(x) {
        if (x > this.x === this.way > 0) return;
        this.way = -this.way;
        this.turned = this.now;
      }
      hop(h, d) {
        this.leap = { t: this.now, h: h * big(), d: d || 0.35 };
      }
      sway(a, p, secs, h) {
        this.rock = { a, p, end: this.now + secs };
        if (h) this.bob = { h: h * big(), p, end: this.now + secs };
      }
      // The band plays two steps to the second. How long until the next one?
      beat() {
        const h = BEAT / 2;
        return ceil((this.now + 0.04) / h) * h - this.now;
      }
      girls(poses, secs, late, o) {
        girls(poses, this.now + (late || 0), secs, this.x, o);
      }
      run(x, pace) {
        this.act = null;
        this.halt = 0;
        this.goal = x;
        this.pace = pace;
      }

      /* one step */

      step(t, dt) {
        if (this.dead) return false;
        this.now = t;
        if (this.tale && !this.tale.step(t)) {
          this.tale = null;
          this.look = null;
        }
        this.now = t;
        if (this.act && t >= this.act.end) this.act = null;
        if (this.mode === 'door') this.emerge(t, dt);
        else if (this.mode === 'in') this.vanish(t, dt);
        else this.go(t, dt);
        return !this.dead;
      }
      // Out of the front door, and down the step.
      emerge(t, dt) {
        const u = clamp((t - this.t0) / 1.4, 0, 1);
        this.a = min(1, u * 5);
        this.size = lerp(SMALL, 1, u);
        this.y = lerp(GY() - 2, this.lane, ease(u));
        this.x += this.way * this.speed * dt * ease(seg(u, 0.35, 1));
        this.moving = u > 0;
        this.went += dt * 1.25;
        if (u >= 1) this.mode = 'walk';
      }
      // Up the step, and in.
      vanish(t, dt) {
        const y0 = GY() - 2;
        this.y = max(y0, this.y - 62 * dt * max(1, this.pace * 0.7));
        this.size = lerp(SMALL, 1, clamp((this.y - y0) / (this.lane - y0), 0, 1));
        this.moving = true;
        this.went += dt * 1.25;
        if (this.y < y0 + 9) this.a -= dt / 0.3;
        if (this.a > 0) return;
        this.leave();
        N.climb(this.id, t);
      }
      leave() {
        this.dead = this.hide = true;
        N.list = N.list.filter((o) => o !== this);
      }
      go(t, dt) {
        const to = this.goal - this.x,
          far = abs(to);
        this.y += (this.lane - this.y) * (1 - exp(-dt / 0.35));
        this.moving = false;
        if (this.act || t < this.halt) return;
        if (far < 2) {
          // (a few steps in the middle of a story are not the end of the street)
          if (this.tale) return;
          const f = this.then;
          this.then = null;
          if (f) f(t, this);
          return;
        }
        if (sign(to) !== this.way) {
          this.way = sign(to);
          this.turned = t;
        }
        if (this.knock && far < this.speed * 0.4) {
          this.knock = false;
          add.day.door(t, 2.1);
        }
        const v = min(far, this.speed * dt),
          st = this.fast && this.id === 'dog' ? 76 * this.k : this.stride;
        this.x += this.way * v;
        this.moving = true;
        this.went += min(v / st, dt * 3.4);
        this.trod = (this.trod || 0) + v;
        if (this.trod > this.stride / 2) {
          this.trod = 0;
          this.foot = !this.foot;
          street.print(this.x, this.y + (this.foot ? 1.7 : -1.7), this.way > 0 ? 0 : PI, t, 0.75);
          if (this.fast) street.crumbs(this.x - this.way * 8, this.y, t, 3, 40, 60);
        }
        if (this.mode === 'walk' && !this.tale) this.meet();
      }
      // One says good morning.
      meet() {
        if (this.met || abs(this.x - street.mid) > 92 * big() + this.wide || add.day.eve) return;
        this.met = true;
        const l = street.kids.filter((k) => idle(k) && !k.busy);
        if (l.length && random() < 0.8) this.tell(this.greet);
      }

      /* what they look like */

      pose(t) {
        const a = this.act;
        if (a) {
          const i = a.beats ? floor(t / (BEAT * a.beats)) : floor(max(0, t - a.t) * a.fps);
          return a.l[a.once ? min(i, a.l.length - 1) : i % a.l.length];
        }
        if (!this.moving) return 'stand';
        const n = frames(this.id, this.fast);
        return (this.fast ? 'run-' : 'walk-') + (floor(this.went * n) % n);
      }
      draw(g, a, t) {
        if (this.hide || this.a <= 0 || (this.mode === 'door' && t < this.t0)) return;
        const s = this.k * this.size,
          z = 0.13 * jelly(t - this.hit, 21, 5),
          f = t - this.turned < 0.24 ? max(0.2, abs(cos((PI * (t - this.turned)) / 0.24))) : 1,
          up = this.up(t),
          r = this.rock && t < this.rock.end ? this.rock.a * sin((PI * t) / this.rock.p) : 0;
        QH.shadow(g, this.x, this.y, this.wide * 1.1 * this.size * clamp(1 - up / 120, 0.5, 1), 0.55 * this.a, stage.dawn);
        a.draw(picture(this.id, this.pose(t)), this.x, this.y - up, { sx: s * this.way * f * (1 + z), sy: s * (1 - z), a: this.a, rot: r + (this.fast && this.moving ? 0.1 * this.way : 0) });
        if (this.look) this.look(g, a, t);
      }
      over(x, y) {
        return !this.hide && this.a > 0.5 && abs(x - this.x) < this.wide + 7 && y < this.y + 7 && y > this.y - this.tall - 8;
      }

      /* a finger on them */

      tap(t, x, y) {
        play.sparks(x, y, 5, INKS[0], 50);
        this.now = t;
        if (this.mode !== 'walk' || this.tale || t < this.aimed || add.day.eve) {
          // one thing at a time
          this.hit = t;
          this.voice('hey', { v: 0.35 });
          if (add.day.eve && !this.said) (this.said = true), this.cry(['GOOD NIGHT!', 'DOBRANOC!'], 20, BLUE, 1.2);
          return;
        }
        this.met = true;
        play.say(add.day.about(this.id), 5.5);
        const n = this.n++ % 3;
        if (n === 1) return this.ball(t);
        this.tell(n ? this.greet : TRICKS[this.id]);
      }
      // That was a hat.
      ball(t) {
        this.halt = this.aimed = t + 1.4;
        const Y = this.y - this.tall * 0.76;
        game.toss(this.x, Y, 0.8, (u) => {
          if (this.dead) return;
          this.halt = this.aimed = 0;
          this.now = u;
          street.crumbs(this.x, Y, u, 14, 60);
          if (this.mode === 'walk') this.tell(this.id === 'dog' ? this.snap : this.ouch);
        });
      }
      *greet() {
        if (this.id === 'dog') return void (yield* this.pat());
        this.show('hi', 1.5);
        this.cry(this.who.hello || HELLO, 20, GREEN, 1.4);
        if (this.id === 'cradle') this.noise('giggle', { m: 1, rate: 1.5, v: 0.6 });
        else if (this.id === 'tent') this.noise('growl', { m: 0, rate: 1.5, v: 0.6 });
        else this.voice('hey', { v: 0.6 });
        this.girls(['wave-0', 'wave-1'], 1.7, 0.3);
        yield 1.5;
        play.float('heart', this.x, this.y - this.tall, INKS[1], 2);
        yield 0.1;
      }
      // Down, up again, and one back.
      *ouch() {
        this.show('slip', 1.7);
        this.hop(17, 0.32);
        this.noise('slip', { m: 1, v: 0.7 });
        this.noise('thud', { in: 0.3, v: 0.7 });
        stars(this.x, this.y - this.tall * 0.86, 1.6);
        this.girls(['laugh'], 1.5, 0.3);
        giggle(0.4);
        yield 1.7;
        const k = nearest(this.x);
        if (k) this.face(k.x);
        this.show(['cross-0', 'cross-1'], 1, { fps: 5 });
        this.cry(this.id === 'cradle' ? ['SHHH!', 'CIII!'] : ['HEY!', 'HEJ!'], 25, RED, 1);
        this.voice('hey');
        yield 1;
        if (k) {
          this.show('cross-1', 0.55);
          this.noise('whoosh', { v: 0.8 });
          street.lob(this.spot('hand'), [k.x, k.y - k.tall * 0.86], this.now + 0.05, this.now + 0.5, (u) => {
            play.noise('splat', k.x);
            add.bonk(k, u);
          });
          yield 0.6;
        }
        this.show('hi', 1.5);
        this.laugh();
        this.sway(0.05, 0.16, 1.4, 4);
        yield 1.5;
      }
      // He thinks that was for him.
      *snap() {
        this.show('run-1', 0.5);
        this.hop(34, 0.5);
        this.noise('snap', { m: 0 });
        this.noise('munch', { in: 0.15 });
        this.cry(['SNAP!', 'KŁAP!'], 24, GOLD, 0.9);
        yield 0.55;
        this.show('sit', 1.3);
        play.float('ask', this.x + this.way * 10, this.y - this.tall - 8, INKS[0], 1, 17);
        this.girls(['laugh'], 1.4, 0.2);
        giggle(0.3);
        yield 1.3;
        // it was all water. Out with it
        this.show(['shake-0', 'shake-1'], 1.1, { fps: 13 });
        this.noise('patter', { v: 0.7 });
        for (let i = 0; i < 5; i++) play.in(i * 0.18, (t) => street.crumbs(this.x, this.y - this.tall * 0.6, t, 9, 90, 260));
        yield 0.35;
        this.girls(['shiver-0', 'shiver-1'], 0.8, 0, { fps: 12 });
        yield 0.85;
        this.noise('bark', { m: 2 });
        this.girls(['laugh'], 1.2);
        giggle(0.1);
        this.show('bark', 0.5);
        yield 0.5;
      }
      *pat() {
        const k = nearest(this.x),
          back = this.goal;
        if (k && abs(k.x - this.x) < 420 * big()) {
          this.run(k.x + (this.x > k.x ? 40 : -40) * big(), 2.2);
          yield [() => this.there, 4];
        }
        this.show('sit', 2.2);
        this.noise('pant', { v: 0.7 });
        if (k && idle(k)) k.play(['stoop'], this.now, 1.2, { way: this.x > k.x ? 1 : -1 });
        yield 0.5;
        play.float('heart', this.x, this.y - this.tall, INKS[1], 4);
        this.noise('bark', { m: 2, in: 0.7 });
        yield 1.7;
        this.pace = 1;
        this.goal = back;
      }

      /* ---------- somebody has filled their room with snow ---------- */

      *storm() {
        const b = big(),
          g = nearest(this.x, at),
          X = g ? g.x : street.mid,
          s = this.x < X ? 1 : -1,
          dog = this.id === 'dog',
          t0 = this.now;
        this.mode = 'run';
        this.met = true;
        this.lane = GY() + 50;
        this.cry(dog ? ['WOOF! WOOF!', 'HAU! HAU!'] : ['HEY! HEY!', 'HEJ! HEJ!'], 30, RED, 1.4);
        if (dog) for (let i = 0; i < 3; i++) this.noise('bark', { m: i & 1, in: i * 0.35 });
        else this.voice('hey'), this.voice('hey', { in: 0.7 });
        this.noise('patter', { in: 0.3 });
        this.girls(['gasp'], 1.6, 0, { way: -s });
        play.tell('uhoh', 5, 0);
        this.run(X - s * (56 * b + this.wide), 4.2);
        yield [() => this.there, 9];
        this.face(X);
        this.noise('skid', { v: 0.7 });
        street.crumbs(this.x + s * 14, this.y, play.clock(), 14, 60, 120);
        // (whoever has been standing next to them already finishes one sentence before the next)
        const rest = 1 - (this.now - t0);
        if (rest > 0) {
          this.show('cross-1', rest);
          yield rest;
        }
        if (dog) {
          // it must be a game
          for (let i = 0; i < 3; i++) {
            this.show(['bark', 'run-0'], 0.5, { fps: 4 });
            this.hop(16, 0.4);
            this.noise('bark', { m: i & 1 });
            if (i === 1) giggle(0.1), this.girls(['laugh'], 1.4);
            yield 0.55;
          }
        } else {
          this.show(['cross-0', 'cross-1'], 2.5, { fps: 4 });
          this.cry(this.id === 'cradle' ? ['SHHHHH!', 'CIIIII!'] : ['THAT’S MY WINDOW!', 'TO MOJE OKNO!'], 24, RED, 1.6);
          this.voice('talk', { m: 7, rate: this.who.voice * 0.9 });
          this.voice('hey', { in: 0.9, rate: this.who.voice * 0.9 });
          this.sway(0.05, 0.11, 2.4, 3);
          this.girls(['gasp'], 0.9, 0, { way: -s });
          yield 1.2;
          this.girls(['laugh'], 1.5, 0, { way: -s });
          giggle(0.1);
          yield 1.3;
        }
        // home, and without looking where one puts one's feet
        const far = abs(door() - this.x);
        if (!dog && far > 130 * b) {
          this.run(door(), 2);
          for (let i = 0; i < 3; i++) this.noise('thud', { in: i * 0.3, v: 0.3 });
          yield [() => abs(door() - this.x) < far * 0.5, 5];
          this.show('slip', 1.4);
          this.hop(15, 0.3);
          this.noise('slip', { m: 1 });
          this.noise('thud', { in: 0.28 });
          stars(this.x, this.y - this.tall * 0.86, 1.3);
          this.girls(['laugh'], 1.6, 0.2);
          giggle(0.3);
          yield 1.4;
          this.cry(['HMPH!', 'HMPF!'], 20, RED, 0.8);
        }
        this.home(dog ? 3.4 : 2);
      }
      // To the door, and in.
      home(pace) {
        this.goal = door();
        this.pace = pace || 1;
        this.knock = true;
        this.then = () => (this.mode = 'in');
      }
    }

    /* ================= everybody can do something ================= */

    // It has to do with what they do at night, and nobody needs more than a coat for it.
    const TRICKS = {
      *accordion() {
        yield this.beat();
        this.cry(['HOP-SA-SA!', 'HOPSASA!'], 24, GOLD, 1.6);
        this.show(['hi', 'walk-1', 'hi', 'walk-3'], 4, { beats: 0.5 });
        this.sway(0.06, 0.5, 4, 7);
        [0, 2, 3, 2, 1, 3, 4, 3].forEach((n, i) => this.note('reeds', 55, n, i * 0.5, 0.55));
        this.girls(['dance-0', 'dance-1', 'dance-2', 'dance-3'], 4, 0, { fps: 0, beats: 0.5 });
        play.notes(this.x, this.y - this.tall, 6);
        yield 4;
      },
      *bass() {
        yield this.beat();
        this.cry(['BOM, BOM, BOM!', 'BUM, BUM, BUM!'], 24, BLUE, 1.7);
        this.show(['walk-1', 'hi'], 3.5, { beats: 0.5 });
        [0, 2, 1, 2, 0, 3, 2].forEach((n, i) => {
          this.note('pizz', 31, n, i * 0.5, 1);
          // one can feel that in the snow
          play.in(this.now + i * 0.5 - play.clock(), (t) => {
            this.hit = t;
            for (const k of street.kids) if (at(k)) k.hit = t;
            street.crumbs(this.x, this.y, t, 5, 40, 90);
          });
        });
        yield 1.2;
        giggle(0);
        yield 2.3;
      },
      *cello() {
        this.show('hi', 2.3);
        this.sway(0.05, 0.8, 2.3);
        [[0, 0], [2, 0.75], [4, 1.5]].forEach(([n, w]) => this.note('cello', 48, n, w, 0.9));
        play.notes(this.x, this.y - this.tall, 4);
        yield 2.3;
        // the cat has always wanted to sing the second voice
        const c = street.cat,
          y = c.y - 48;
        c.play(['meow'], this.now, 1);
        play.noise('meow', c.x, { m: 1 });
        add.cry('MEEEOW!', 'MIAAAU!', c.x, y, 20, GOLD, 1.2);
        this.girls(['point', 'laugh', 'laugh'], 1.6, 0, { fps: 1.6, once: true, way: undefined });
        giggle(0.6);
        yield 1.2;
        this.show('hi', 0.8);
        this.laugh();
        yield 0.8;
      },
      *clock() {
        this.cry(['RRRRING!', 'DRRRRYŃ!'], 28, RED, 1.7);
        this.noise('alarm');
        this.noise('alarm', { in: 0.9 });
        this.show('walk-1', 0.6);
        this.sway(0.05, 0.05, 1.7, 2);
        this.girls(['gasp'], 1.6);
        yield 0.6;
        // it always frightens him most
        this.show('slip', 1.2);
        this.hop(26, 0.4);
        yield 1.2;
        this.show('hi', 1.4);
        this.laugh();
        this.cry(['BREAKFAST!', 'ŚNIADANIE!'], 19, GOLD, 1.2);
        this.girls(['laugh'], 1.3);
        giggle(0.2);
        yield 1.4;
      },
      // It rolls away, and somebody brings it back.
      *knitter() {
        const k = nearest(this.x),
          b = big(),
          x0 = this.x + this.way * 16 * b,
          x1 = k ? k.x + (this.x > k.x ? 18 : -18) * b : x0 + this.way * 130 * b,
          t0 = this.now,
          d = 0.5 + abs(x1 - x0) / (260 * b),
          y1 = k ? k.y : this.y + 6;
        let gone = false;
        this.cry(['OH! MY WOOL!', 'OJ! WEŁNA!'], 20, RED, 1.3);
        this.voice('gasp', { v: 0.7 });
        this.show('hi', d + 1.9);
        this.noise('rolling', { v: 0.5 });
        this.look = (g, a, t) => {
          if (gone) return;
          const u = ease(clamp((t - t0) / d, 0, 1)),
            x = lerp(x0, x1, u),
            y = lerp(this.y, y1, u) - 9 * b;
          g.line(x0, this.y - 26 * b, x, y + 7 * b, 1.6, [1.3, 0.35, 0.3], 0.95, 1);
          a.draw('yarn', x, y, { sx: 1.35 * b, sy: 1.35 * b, rot: (x - x0) / (11 * b) });
        };
        yield d;
        if (k && idle(k)) {
          k.play(['stoop'], this.now, 0.6, { way: this.x > k.x ? 1 : -1 });
          yield 0.6;
          gone = true;
          k.play(['throw', 'through'], this.now, 0.5, { fps: 4, once: true, way: this.x > k.x ? 1 : -1 });
          street.lob([x1, y1 - 30 * b], [this.x, this.y - this.tall * 0.62], this.now, this.now + 0.55, () => play.noise('pop', this.x, { m: 3 }));
          Object.assign(street.balls[street.balls.length - 1], { pic: 'yarn', r: 1.5 * b, spin: 9 });
          yield 0.6;
        } else yield 1.2;
        gone = true;
        this.show('hi', 1.3);
        this.cry(['THANK YOU, DEAR!', 'DZIĘKUJĘ, KOCHANIE!'], 19, GREEN, 1.4);
        play.float('heart', this.x, this.y - this.tall, INKS[1], 4);
        this.girls(['cheer-0', 'cheer-1'], 1.1);
        yield 1.3;
      },
      *trumpet() {
        yield this.beat();
        this.cry(['TOOT-A-TOOT!', 'TRU-TU-TU!'], 25, GOLD, 1.5);
        this.show('hi', 2);
        [0, 0, 0, 2, 4].forEach((n, i) => this.note('toot', 58, n, [0, 0.25, 0.5, 0.75, 1.25][i], 0.8));
        play.notes(this.x, this.y - this.tall, 5);
        this.girls(['cheer-0', 'cheer-1'], 1.6);
        yield 1.45;
        // up on the ledge something has been waiting for just that note
        const y = this.y - this.tall;
        play.lumps(this.x, y - 150, 9, 22, this.y - 6);
        this.noise('slide', { m: 1, v: 0.6 });
        yield 0.75;
        this.show('slip', 1.3);
        this.noise('whump', { v: 0.8 });
        play.puff(this.x, y + 10, 5, 'front', 1);
        this.girls(['laugh'], 1.7);
        giggle(0.15);
        yield 1.3;
        this.show('hi', 1);
        this.laugh();
        yield 1;
      },
      // It is always the same. The ball goes up, and it comes down in somebody.
      *pingpong() {
        const b = big(),
          k = nearest(this.x),
          f = art.pt(picture('pingpong', 'hi'), 'face') || [12, -52],
          hand = art.pt(picture('pingpong', 'hi'), 'hand') || [30, -60],
          at_ = (p) => [this.x + p[0] * this.way * this.k, this.y + p[1] * this.k],
          t0 = this.now,
          up = 0.42;
        let mode = 0,
          out = 0;
        this.show('hi', 3.2);
        for (let i = 0; i < 3; i++) this.noise('bat', { m: i, in: i * up });
        this.noise('whistle', { in: 3 * up, v: 0.5 });
        this.look = (g, a, t) => {
          let x, y;
          if (mode === 0) {
            const u = (t - t0) / up,
              i = min(3, floor(u)),
              q = i < 3 ? u - i : clamp((t - t0 - 3 * up) / 1.05, 0, 1),
              [hx, hy] = at_(hand),
              [fx, fy] = at_([f[0], f[1] + 7]);
            x = i < 3 ? hx : lerp(hx, fx, q);
            y = i < 3 ? hy - 6 - 150 * b * q * (1 - q) : lerp(hy, fy, q) - 520 * b * q * (1 - q);
          } else if (mode === 2 && t < out + 1.1) {
            const q = t - out,
              s = (k && k.x > this.x) || (!k && this.way > 0) ? 1 : -1,
              [fx, fy] = at_([f[0], f[1] + 7]);
            x = fx + s * 150 * b * q;
            y = fy - 230 * b * q + 330 * b * q * q;
          } else return;
          QH.bits.draw(g, 'disc', x, y, 12 * b, 12 * b, [1.9, 0.75, 0.2], 1, { rot: 0 });
          QH.bits.draw(g, 'dent', x - 2 * b, y - 2.2 * b, 4.4 * b, 4.4 * b, [2, 1.8, 1.5], 0.9, { rot: 0 });
        };
        yield 3 * up + 1.05;
        mode = 1;
        this.noise('gulp');
        this.cry(['GULP!', 'GLUP!'], 25, GOLD, 0.9);
        this.show('slip', 1.1);
        this.girls(['gasp'], 0.9);
        yield 1.1;
        mode = 2;
        out = this.now;
        this.noise('pop', { m: 0 });
        this.noise('boing', { m: 1, in: 0.05 });
        this.cry(['PLOP!', 'PLUM!'], 27, PINK, 0.9);
        this.show('hi', 1.5);
        this.girls(['laugh'], 1.5, 0.15);
        giggle(0.2);
        this.laugh(0.4);
        yield 1.5;
      },
      *tent() {
        this.show(['cross-0', 'cross-1'], 1.3, { fps: 5 });
        this.cry(['RAAAWR!', 'WRAAAU!'], 32, GREEN, 1.3);
        this.noise('growl', { m: 1, rate: 1.25 });
        this.sway(0.07, 0.12, 1.2, 4);
        this.girls(['gasp'], 1.1);
        yield 1.4;
        // that is something two can do
        const k = nearest(this.x);
        if (k) {
          k.play(['bleh-0', 'bleh-1'], this.now, 1.1, { fps: 6, way: this.x > k.x ? 1 : -1 });
          play.noise('growl', k.x, { m: 0, rate: 1.7 });
          add.cry('RAAAWR!', 'WRAAAU!', k.x, k.y - k.tall - 24, 28, PINK, 1.1);
          yield 0.25;
          this.show('slip', 1.5);
          this.hop(20, 0.34);
          this.noise('gasp', { rate: 1.3 });
          this.noise('thud', { in: 0.33, v: 0.6 });
          yield 1.2;
          giggle(0);
          this.girls(['laugh'], 1.4);
          yield 0.3;
        }
        this.show('hi', 1.2);
        this.noise('giggle', { m: 1, rate: 0.9 });
        yield 1.2;
      },
      // Lately it has been more of a conversation.
      *plants() {
        const b = big();
        this.show('hi', 3.6);
        this.voice('hey', { v: 0.5 });
        this.cry(['SAY HELLO!', 'POWIEDZ „CZEŚĆ”!'], 19, BLUE, 1.4);
        yield 1.4;
        const x = this.x - this.way * 9 * this.k,
          y = this.y - this.tall * 0.52,
          t0 = this.now;
        this.noise('squeak', { m: 1, rate: 1.2 });
        add.cry('HELLO!', 'CZEŚĆ!', x, y - 26 * b, 14, GREEN, 1.3);
        this.look = (g, a, t) => {
          const u = t - t0;
          if (u < 2) QH.bits.draw(g, 'daisy', x, y - 12 * b, 15 * b * min(1, u * 5) * (1 + 0.2 * jelly(u, 15, 3)), 15 * b * min(1, u * 5), [1.7, 1.5, 1.6], 1, { rot: 0.4 * sin(t * 4) });
        };
        this.noise('pop', { m: 4, in: 0.05 });
        this.girls(['gasp', 'wave-0', 'wave-1', 'wave-0', 'wave-1'], 2.1, 0, { fps: 3, once: true });
        giggle(0.7);
        yield 1;
        play.float('heart', x, y - 20 * b, INKS[1], 3);
        yield 1.2;
      },
      // Whoever has an umbrella has to shake it.
      *leak() {
        const b = big();
        this.show(['walk-1', 'walk-3'], 1, { fps: 14 });
        this.sway(0.09, 0.06, 1);
        this.cry(['DRIP, DRIP!', 'KAP, KAP!'], 24, BLUE, 1.3);
        this.noise('splash', { v: 0.7 });
        for (let i = 0; i < 4; i++) this.noise('drop', { m: i, in: 0.15 + i * 0.16 });
        const x = this.x - this.way * 12 * this.k,
          y = this.y - this.tall * 0.86;
        for (let i = 0; i < 34; i++) {
          const w = -PI * random(),
            v = between(90, 240) * b;
          flock.add('front', { b: 'dent', x, y, vx: cos(w) * v, vy: sin(w) * v, g: 420, t: this.now + random() * 0.8, d: 1.3, s: between(4, 8) * b, c: [0.6, 1.05, 1.6], lit: 1 });
        }
        yield 0.5;
        this.girls(['shiver-0', 'shiver-1'], 1.2, 0, { fps: 12 });
        yield 0.7;
        giggle(0.2);
        this.show('hi', 1.4);
        this.laugh();
        yield 0.6;
        this.girls(['laugh'], 1.2);
        yield 0.8;
      },
      // The street has a very good echo. The bathroom has a better one.
      *shower() {
        const b = big();
        yield this.beat();
        this.show('hi', 3);
        this.sway(0.06, 0.5, 3, 4);
        this.cry(['LA, LA, LAAA!', 'LA, LA, LAAA!'], 25, BLUE, 1.8);
        [[0, 0], [2, 0.5], [4, 1], [3, 2]].forEach(([n, w]) => this.note('tenor', 48, n, w, 0.9));
        for (let i = 0; i < 12; i++) flock.add('front', { b: 'rim', x: this.x + between(-30, 30) * b, y: this.y - between(20, 90) * b, vx: between(-10, 10), vy: -between(24, 50), t: this.now + i * 0.2, d: between(1.6, 2.6), s: between(8, 18) * b, sway: 8, k: random() * 6, c: [1.1, 1.4, 1.7], pop: 0.15 });
        this.girls(['cheer-0', 'cheer-1'], 2.4, 0.4);
        yield 3;
        // (the duck comes from the bath as well)
        this.show('walk-1', 0.9);
        this.noise('quack', { rate: 1.5 });
        this.cry(['QUACK!', 'KWA!'], 18, GOLD, 0.9);
        this.girls(['laugh'], 1.2);
        giggle(0.2);
        yield 0.9;
      },
      *tap() {
        yield this.beat();
        this.show(['walk-0', 'walk-1', 'walk-2', 'walk-3'], 3, { fps: 12 });
        this.sway(0.05, 0.25, 3, 6);
        this.cry(['TAP-TAPPITY-TAP!', 'STUK-PUK, STUK-PUK!'], 21, GOLD, 1.8);
        // (not even snow helps against these shoes)
        [0, 0.17, 0.33, 0.5, 0.75, 1, 1.17, 1.33, 1.5, 1.75, 2, 2.17, 2.33, 2.5, 2.67].forEach((w, i) => this.noise(i % 3 ? 'toe' : 'heel', { m: i, in: w, v: 0.9 }));
        this.girls(['dance-0', 'dance-1', 'dance-2', 'dance-3'], 3, 0.5, { fps: 0, beats: 0.25 });
        for (let i = 0; i < 6; i++) play.in(i * 0.5, (t) => street.crumbs(this.x, this.y, t, 5, 50, 100));
        yield 3;
        this.show('hi', 1.4);
        this.noise('tada');
        play.sparks(this.x, this.y - this.tall * 0.8, 12, INKS[0], 110);
        this.girls(['cheer-0', 'cheer-1'], 1.3);
        yield 1.4;
      },
      // One, two, three. One, two, three.
      *gramophone() {
        yield this.beat();
        const t0 = this.now,
          x0 = this.x;
        this.show(['walk-1', 'walk-0', 'walk-3', 'walk-2'], 5, { fps: 3 });
        this.sway(0.07, 1, 5, 4);
        for (let i = 0; i < 5; i++) {
          this.note('pizz', 34, i & 1 ? 2 : 0, i, 0.7);
          for (const q of [1, 2]) this.note('musicbox', 67, 2 + ((i + q) % 3), i + q / 3, 0.6);
          this.note('musicbox', 79, [0, 2, 1, 3, 4][i], i, 0.8);
        }
        this.cry(['ONE, TWO, THREE!', 'RAZ, DWA, TRZY!'], 20, PINK, 1.8);
        this.look = (g, a, t) => {
          this.x = x0 + 26 * big() * sin((PI * (t - t0)) / 2.5);
        };
        this.girls(['hug-0', 'hug-1'], 1.2, 0.6, { fps: 2 });
        yield 1.4;
        this.girls(['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], 3, 0, { fps: 6 });
        play.float('heart', this.x, this.y - this.tall, INKS[1], 5);
        yield 3.6;
      },
      // Two of the three are asleep on their feet.
      *cradle() {
        this.show('walk-1', 0.7);
        this.noise('giggle', { m: 1, rate: 1.55 });
        this.noise('jingle', { m: 1, v: 0.5 });
        this.cry(['HEE, HEE, HEE!', 'HI, HI, HI!'], 19, PINK, 1.2);
        this.sway(0.03, 0.12, 0.7);
        yield 0.7;
        this.show(['cross-0', 'cross-1'], 1.8, { fps: 3 });
        this.cry(['SHHHHH!', 'CIIIII!'], 27, BLUE, 1.5);
        this.noise('pfft', { v: 0.5 });
        this.girls(['back-0'], 1.7);
        yield 1.9;
        // now it is quiet. For once
        this.show('walk-1', 0.9);
        yield 0.9;
        this.noise('giggle', { m: 0, rate: 1.6 });
        this.noise('squeak', { m: 0, in: 0.5 });
        this.cry(['GOO!', 'A GU!'], 26, PINK, 1.2);
        play.float('heart', this.x + this.way * 24 * this.k, this.y - this.tall * 0.6, INKS[1], 3);
        this.show('hi', 1.5);
        this.girls(['laugh'], 1.4, 0.2);
        giggle(0.3);
        this.laugh(0.4);
        yield 1.5;
      },
      *glasses() {
        yield this.beat();
        this.show(['walk-1', 'walk-3'], 2.6, { beats: 0.5 });
        this.sway(0.06, 0.5, 2.6, 5);
        [0, 2, 4, 5, 4, 2, 3, 6].forEach((n, i) => {
          this.note('glock', 72, n, i * 0.33, 0.6);
          this.noise('clink', { m: i, in: i * 0.33, v: 0.7 });
        });
        play.notes(this.x, this.y - this.tall, 5);
        this.girls(['dance-0', 'dance-1', 'dance-2', 'dance-3'], 2.6, 0, { fps: 0, beats: 0.5 });
        yield 2.7;
        this.show('hi', 1.5);
        this.cry(['CHEERS!', 'NA ZDROWIE!'], 22, GOLD, 1.4);
        this.noise('glass', { m: 74, v: 0.8 });
        this.noise('hic', { m: 0, in: 0.7, rate: 1.1 });
        this.girls(['cheer-0', 'cheer-1'], 1.3);
        giggle(0.8);
        yield 1.5;
      },
      *morse() {
        this.show('hi', 1.3);
        this.cry(['ALL HANDS ON DECK!', 'CAŁA ZAŁOGA NA POKŁAD!'], 20, BLUE, 1.6);
        this.voice('hey');
        yield 0.9;
        // dot, dash. It means something in Reykjavík
        [0, 0.2, 0.4, 0.7, 1.05, 1.4, 1.75, 1.95, 2.15].forEach((w, i) => this.noise('beep', { m: i > 2 && i < 6 ? 75 : 79, in: w, v: 0.9 }));
        this.girls(['wave-0'], 1.2, 0, { fps: 1 });
        yield 0.5;
        // full speed ahead, and the crew comes along
        const back = this.goal;
        for (const s of [1, -1]) {
          this.goal = this.x + s * 64 * big();
          this.pace = 1.7;
          this.act = null;
          yield [() => this.there, 2];
        }
        this.girls(['walk-0', 'walk-2', 'walk-4'], 0.5, 0, { fps: 6 });
        this.goal = back;
        this.pace = 1;
        this.show('hi', 1.2);
        this.laugh();
        this.girls(['cheer-0', 'cheer-1'], 1.2);
        yield 1.2;
      },
      // He writes faster than he can hold on to it.
      *novelist() {
        const b = big(),
          l = [];
        this.cry(['MY NOVEL!', 'MOJA POWIEŚĆ!'], 23, RED, 1.4);
        this.noise('paper', { m: 1 });
        this.noise('whizz', { v: 0.4 });
        this.show('slip', 1.5);
        this.hop(12, 0.3);
        const x0 = this.x,
          y0 = this.y - this.tall * 0.5,
          t0 = this.now;
        for (let i = 0; i < 7; i++) l.push([between(-120, 120) * b, -between(20, 130) * b, random() * 6, random() < 0.5 ? 1 : -1]);
        this.look = (g, a, t) => {
          // up they go; and back they come, because the story is not finished yet
          const u = t - t0,
            q = u < 2.2 ? 1 - exp(-u * 1.8) : 1 - ease(seg(u, 2.2, 3.3));
          l.forEach(([dx, dy, w, s], i) => {
            const e = clamp(q - i * 0.02, 0, 1);
            if (e > 0.02) a.draw('page', x0 + dx * e + 9 * sin(u * 3 + w), y0 + dy * e + 5 * sin(u * 4 + w), { sx: 1.3 * b, sy: 1.3 * b, rot: 0.6 * sin(u * 3 * s + w), tint: [1.1, 1.1, 1.1] });
          });
        };
        this.girls(['cheer-0', 'cheer-1'], 2, 0.3);
        giggle(0.5);
        yield 1.5;
        this.show(['cross-0', 'cross-1'], 1.1, { fps: 4 });
        yield 1.1;
        this.noise('paper', { m: 0 });
        yield 0.7;
        this.show('hi', 1.3);
        this.cry(['… AND THE END!', '…I KONIEC!'], 19, GOLD, 1.3);
        this.voice('hey', { v: 0.6 });
        yield 1.3;
      },
      *piano() {
        yield this.beat();
        this.show(['hi', 'walk-1'], 4, { beats: 0.5 });
        this.sway(0.06, 0.5, 4, 3);
        // (he does not need a piano for it)
        [0, 2, 4, 6, 7, 6, 4, 2, 1, 3, 5, 7, 8, 7, 5, 9].forEach((n, i) => this.note('piano', 58, n, i * 0.25, 0.8));
        this.cry(['PLINK, PLONK!', 'PLIM, PLUM!'], 22, PINK, 1.6);
        play.notes(this.x, this.y - this.tall, 7);
        this.girls(['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], 3.6, 0.3, { fps: 5 });
        yield 4;
        this.show('hi', 1);
        this.girls(['cheer-0', 'cheer-1'], 1);
        yield 1;
      },
      *dog() {
        for (let i = 0; i < 3; i++) {
          this.show('bark', 0.34);
          this.hop(10, 0.3);
          this.noise('bark', { m: i & 1 });
          this.cry(this.who.hello, 20 + 3 * i, GOLD, 0.6);
          yield 0.45;
        }
        this.show('sit', 1.6);
        this.noise('pant', { v: 0.7 });
        this.girls(['laugh'], 1.4);
        giggle(0.1);
        play.float('heart', this.x, this.y - this.tall, INKS[1], 3);
        yield 1.6;
      }
    };

    /* ================= who is where ================= */

    const floors = (id) => play.L.rows - play.L.cells[id].row,
      flat = (id) => add.day.flat[id];
    let later = [], // what happens to somebody in a moment
      away = [], // who is in town, and until when
      queue = [], // who goes next
      next = 0,
      told = {},
      rested = {}, // who has only just come back, and will not go out again before then
      rage = null; // who is on their way back because of the snow
    const soon = (t, id, fn) => later.push({ t, id, fn }),
      drop = (id) => (later = later.filter((q) => q.id !== id));
    const shuffle = (l) =>
      l
        .map((v) => [random(), v])
        .sort((a, b) => a[0] - b[0])
        .map((q) => q[1]);
    const where = (id, w) => {
      const f = flat(id);
      f.where = w;
      f.since = play.clock();
    };
    const curtain = (id, open) => {
      const w = stage.windows[id];
      if (!w.day || w.day.open === open) return;
      w.day.open = open;
      play.noise('curtain', w.q.x + 84, { v: 0.6 });
    };
    // Drawing the curtain is the last thing one sees of them, before one sees them again.
    function dress(id, t) {
      const w = stage.windows[id],
        x = w.q.x + 84;
      where(id, 'dressing');
      curtain(id, false);
      play.noise('zip', x, { m: 0, in: 1, v: 0.5 });
      play.noise('patter', x, { in: 1.4, v: 0.3 });
      soon(t + 0.9, id, () => (w.life = w.fun = null));
      soon(t + 2.3, id, (T) => {
        // that is an empty room
        where(id, 'out');
        curtain(id, true);
        soon(T + 0.7 + floors(id) * 0.4, id, () => goOut(id));
      });
    }
    function goOut(id) {
      const t = play.clock();
      // after you! (and after whoever is just getting off the tram)
      if (N.list.some((o) => o.mode !== 'walk' || abs(o.x - door()) < 70 * big()) || street.actors.some((o) => o.kind === 'tram' && o.who.some((p) => p && p.id))) return soon(t + 0.6, id, () => goOut(id));
      // (rather past the two of you than away from you)
      const way = (street.mid > door() ? 1 : -1) * (random() < 0.72 ? 1 : -1);
      add.day.door(t, 1.5);
      out(id, door(), GY() - 2, { mode: 'door', a: 0, size: SMALL, t0: t + 0.3, way, goal: QH.edge(stage, -way, 80 * big()), then: gone });
      if (!told[id] && game.quiet() && (!stage.close || seen(door(), GY()))) {
        told[id] = true;
        play.say(add.day.about(id), 5.5);
      }
    }
    function out(id, x, y, o) {
      const n = new Neighbour(id, x, y, o);
      n.goal = o.goal === undefined ? x : o.goal;
      N.list.push(n);
      return play.enter(n);
    }
    // Round the corner.
    function gone(t, o) {
      o.leave();
      away.push({ id: o.id, t: t + between(40, 90), way: random() < 0.7 ? -o.way : o.way });
    }
    function comeBack(a, t) {
      away.splice(away.indexOf(a), 1);
      const o = out(a.id, QH.edge(stage, a.way, 80 * big()), GY() + 47, { way: a.way });
      o.now = t;
      o.home();
      return o;
    }
    // Up the stairs and in at the door of the flat, at `T`.
    function upstairs(id, T) {
      where(id, 'up');
      soon(T, id, (t) => {
        const w = stage.windows[id],
          s = w.day.snow;
        if (s && s.heap > 0.5 && !add.day.eve) return sweep(id, t);
        settle(id, t);
      });
    }
    // Off with the coat.
    function settle(id, t) {
      const w = stage.windows[id],
        broom = id === 'broom';
      if (rage && rage.id === id) rage = null;
      curtain(id, false);
      soon(t + 0.9, id, () => {
        w.day.snow = null;
        w.fun = null;
        if (!broom) add.day.live(id);
      });
      soon(t + 1.9, id, (T) => {
        // (he goes straight out again)
        where(id, broom ? 'out' : 'home');
        if (broom && !add.day.eve) add.day.osgood.back(T + 0.4);
        rested[id] = T + 50;
        // (in the evening it stays as it is)
        if (!add.day.eve) curtain(id, true);
      });
    }
    // Whoever lives here comes in, and it has been snowing.
    function sweep(id, t) {
      const w = stage.windows[id],
        { q } = w,
        s = w.day.snow,
        me = WHO[id] || JANITOR,
        mad = !!(rage && rage.id === id),
        n = clamp(round(s.heap), 1, 3),
        x = q.x + 84,
        each = 0.72,
        dig = mad ? 2.3 : 1.9,
        end = dig + n * each,
        f = add.day.act(id, 'am-back', t),
        dog = id === 'dog',
        say = (l, size, c, secs) => add.cry(l[0], l[1], clamp(x, 60 + size * 5, play.L.W - 60 - size * 5), max(-6, q.y - 4), size, c, secs);
      // (longer than they need: the curtain has to be drawn before they can go)
      Object.assign(f, { n, dig, each, d: end + 3.3 });
      play.noise('patter', x, { v: 0.4 });
      soon(t + 0.85, id, () => {
        play.noise('gasp', x, { rate: me.voice });
        say(me.ouch, 21, RED, 1.7);
        play.noise(dog ? 'bark' : 'hey', x, { in: 0.35, rate: me.voice, m: 0 });
      });
      for (let i = 0; i < n; i++)
        soon(t + dig + (i + 0.45) * each, id, (T) => {
          const last = i === n - 1,
            l = street.kids.filter(at),
            who = last ? l : l.length ? [l[i % l.length]] : [];
          s.heap = last ? 0 : s.heap * (1 - 1 / (n - i));
          if (last) s.clean = T;
          play.noise('whoosh', x, { v: 0.9 });
          w.lag -= 4;
          // whoever has thrown it in gets it back
          const throw_ = (X, Y, r, land) => {
            street.lob([x + 12, q.y + 52], [X, Y], T, T + 0.62, land);
            street.balls[street.balls.length - 1].r = r;
          };
          for (const k of who)
            throw_(k.x, k.y - k.tall * 0.9 - k.lift, last ? 3.4 : 2.4, (u) => {
              play.noise(last ? 'whump' : 'splat', k.x);
              if (at(k)) add.bonk(k, u);
              street.crumbs(k.x, k.y - k.tall, u, 14, 60, 130);
              if (last) play.lumps(k.x, k.y - k.tall - 26, 4, 16, k.y);
            });
          if (!who.length || last) throw_(x + between(-20, 20), GY() + 30, 2.6, (u) => street.crumbs(x, GY() + 30, u, 16, 70, 160));
        });
      soon(t + end + 0.25, id, (T) => {
        laughter(id, x, T);
        say(dog ? me.hello : ['HA, HA, HA!', 'HA, HA, HA!'], 25, GOLD, 1.6);
        if (mad) play.tell('sweep', 6.5, 0);
        girls(['laugh'], T + 0.8, 1.5, x);
        giggle(1.1);
      });
      soon(t + end + 2.2, id, (T) => settle(id, T));
    }

    const N = (add.walkers = {
      list: [], // who can be seen out here just now
      // Whoever would like a lift home from town: at most `n` of them.
      riders(n) {
        const l = away
          .slice()
          .sort((a, b) => a.t - b.t)
          .slice(0, n);
        away = away.filter((a) => !l.includes(a));
        return l.map((a) => a.id);
      },
      // The 24 stops, and somebody gets off, at (x, y).
      alight(id, x, y) {
        const t = play.clock(),
          o = out(id, x, y, { lane: y, way: 1, now: t, halt: t + 0.45, leap: { t, d: 0.35, h: 15 * big(), down: true } });
        play.noise('step', x, { m: 0, in: 0.33 });
        o.home(add.day.eve ? 1.3 : 1.1);
      },
      // They have missed the stop. (Nobody gets lost: they were home all the time.)
      lost(id, t) {
        drop(id);
        if (add.day.on && flat(id) && flat(id).where === 'out') upstairs(id, t + 0.5);
      },
      // It is getting dark. Whoever can see the house walks home; the others take the tram, and that is their names.
      evening(t) {
        for (const id in WHO) {
          const f = flat(id);
          if (!f) continue;
          if (f.where === 'dressing') {
            // then not
            drop(id);
            add.day.live(id);
            where(id, 'home');
          } else if (f.where === 'out' && later.some((q) => q.id === id)) {
            // still on the stairs
            drop(id);
            upstairs(id, t + 0.6);
          }
        }
        rage = null;
        for (const o of N.list) {
          if (o.mode === 'in') continue;
          o.act = o.tale = o.look = null;
          o.halt = 0;
          if (o.mode === 'run') o.mode = 'walk';
          o.home(2.1);
        }
        const ids = shuffle(away.map((a) => a.id));
        away = [];
        while (ids.length > 6) N.lost(ids.pop(), t);
        return ids;
      },
      // How long until the last of those who are walking home is in.
      within() {
        return N.list.reduce((s, o) => max(s, abs(door() - o.x) / o.speed + 3.2), 0);
      },
      // Send somebody out. (Nobody does that but QH.debug.)
      send(id) {
        if (flat(id).where === 'home') dress(id, play.clock());
      },
      // Somebody else is on the stairs.
      climb(id, t) {
        upstairs(id, t + 0.5 + floors(id) * 0.4);
      },
      // A snowball has flown into an empty room.
      hit(id, t, dx, dy) {
        const w = stage.windows[id],
          s = w.day.snow || (w.day.snow = { heap: 0, k: 0, l: [], hits: [], clean: 0 });
        s.heap = min(5, s.heap + 1);
        s.l.push({ x: dx, y: dy, t, k: floor(t * 977) % 99 });
        if (s.l.length > 6) s.l.shift();
        s.hits = s.hits.filter((u) => t - u < 18).concat(t);
        play.noise('squish', w.q.x + dx, { v: 0.5 });
        if (s.heap === 2) play.tell('indoors', 5, 20);
        if (s.hits.length >= 3 && !rage) storm(id, t);
      },
      clear() {
        for (const o of N.list) o.dead = o.hide = true;
        N.list = [];
        later = [];
        away = [];
        queue = [];
        told = {};
        rested = {};
        next = 0;
        rage = null;
      }
    });
    // That does it.
    function storm(id, t) {
      const o = N.list.find((q) => q.id === id),
        a = away.find((q) => q.id === id),
        V = add.visitors;
      if (id === 'broom') {
        const O = add.day.osgood;
        if (!O || !O.storm(t)) return;
        rage = { id, t };
        V.next = max(V.next, t + 24);
        play.tell('uhoh', 5, 0);
        girls(['gasp'], t, 1.5, O.x);
        play.in(2.2, (T) => girls(['laugh'], T, 1.6, O.x));
        giggle(2.3);
        return;
      }
      if (!o && !a) {
        if (!later.some((q) => q.id === id)) return; // (in the tram)
        // they have not got further than the stairs
        rage = { id, t };
        drop(id);
        return upstairs(id, t + 1.2);
      }
      rage = { id, t };
      V.next = max(V.next, t + 24);
      if (stage.close && !seen(street.mid, GY() + 40)) {
        // nobody would see them come. They are simply there
        if (a) away.splice(away.indexOf(a), 1);
        if (o) o.leave();
        return upstairs(id, t + 1.6);
      }
      if (o && o.mode === 'in') return;
      const q = o || comeBack(a, t);
      if (q.mode === 'door') Object.assign(q, { a: 1, size: 1 });
      q.then = null;
      q.now = t;
      q.tell(q.storm);
    }
    // Who would like some fresh air?
    function depart(t) {
      if (!queue.length) {
        const f = pick(FIRST);
        queue = [f, ...shuffle(Object.keys(WHO).filter((id) => id !== f))];
      }
      const i = queue.findIndex((id) => {
        const f = flat(id),
          w = stage.windows[id];
        if (!f || f.where !== 'home' || t < (rested[id] || 0) || w.busy(t) || w.gag || stage.hover === id || t - w.point < 12) return false;
        // (not somebody who is being looked at)
        return !(stage.close && w.seen);
      });
      if (i < 0) return false;
      dress(queue.splice(i, 1)[0], t);
      return true;
    }
    play.wall.push({
      kind: 'walkers',
      step(t, dt) {
        const D = add.day;
        if (!D || !D.on) {
          if (N.list.length || later.length || away.length) N.clear();
          return;
        }
        for (let i = 0; i < later.length; i++)
          if (later[i].t <= t) {
            const [q] = later.splice(i--, 1);
            QH.safe(() => q.fn(t));
          }
        // (whoever stumbles out there is home again)
        for (const o of N.list.slice())
          if (!street.actors.includes(o)) {
            o.leave();
            N.lost(o.id, t);
          }
        for (const w of stage.order) if (w.day && w.day.snow) w.day.snow.k += (w.day.snow.heap - w.day.snow.k) * (1 - exp(-dt / 0.13));
        if (rage && t - rage.t > 60) rage = null;
        if (!D.calm || D.eve) {
          next = 0;
          return;
        }
        if (!next) next = t + 7;
        const n = N.list.length;
        // Whoever has been away long enough comes back,
        const a = n < 2 && away.find((q) => t > q.t);
        if (a) comeBack(a, t);
        // and whoever has been sitting at home long enough goes out. Not everybody at once, and
        // not while there is something bigger to look at.
        if (t < next) return;
        next = t + 3;
        if (n > 1 || rage || later.length || away.length + n > 3 || t < add.visitors.busy) return;
        if (stage.close && !seen(door(), GY() - 20)) return;
        if (depart(t)) next = t + between(19, 32);
      },
      plant(L, fresh) {
        if (!add.day || !add.day.on) return;
        // (the street has become longer, or shorter)
        if (fresh === false) return void N.list.forEach((o) => o.then === gone && (o.goal = QH.edge(stage, -o.way, 80 * big())));
        // The house has another shape. Everybody has been in all the time.
        N.clear();
        for (const id in add.day.flat) {
          const f = flat(id),
            w = stage.windows[id];
          if (f.where === 'bed') continue;
          where(id, id === 'broom' ? 'out' : 'home');
          w.day = { open: add.day.eve ? w.day.open : id !== 'broom' || add.day.calm };
        }
      }
    });
    return N;
  };
})(typeof window !== 'undefined' ? window : globalThis);
