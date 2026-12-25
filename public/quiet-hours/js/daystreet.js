/* Quiet Hours: what comes along the street by day.

   An ice-cream van, a snow plough, a sleigh ride, a goalkeeper, a snowball that
   collects neighbours, a duck who has the right of way, a battle against the first
   floor, and the 24, which brings everybody home. Each of them is a small story: a
   generator that says what happens now, and yields the seconds until the next
   thing or something to wait for. Whoever takes one of the two of you along has
   to look after her, and bring her back. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, atan, random } = Math;
  const { pick, between, INKS } = QH;
  const { seg, hill, over, jelly, plop } = QH.kit;
  const BEAT = QH.BAR / 4;
  const RED = '#ff5a4a',
    BLUE = '#5ac8ff',
    PINK = '#ff7ac0',
    GREEN = '#a6e34a',
    GOLD = '#ffd23f',
    WHITE = '#fff6e8';
  const SNOW = [1.12, 1.16, 1.25];
  const side = () => (random() < 0.5 ? 1 : -1);
  const pl = () => QH.lang === 'pl';

  /* ---------- the captions ---------- */

  const SAY = {
    en: {
      van: ['Ice cream!', 'In this weather? Especially in this weather.'],
      crown: ['That was meant for a hand.', 'Vanilla suits everybody.'],
      plough: ['The plough is coming.', 'Climb on. He is going your way, wherever that is.'],
      wheelie: ['On two wheels!', 'They did not teach him that at plough school.'],
      pepper: ['That was pepper.', 'The tin says salt. It has always said salt.'],
      kulig: ['A sleigh ride!', 'Hold on tight. The reindeer likes ramps.'],
      goal: ['Penalties!', 'He has never let one in. It is his first day.'],
      bigball: ['It started very small.', 'Now there are neighbours in it.'],
      ducks: ['Make way for ducks.', 'Everybody stops. Even the bathtub.'],
      kwa: ['Quack.', 'Pass it on.'],
      war: ['Snowball fight!', 'Downstairs against upstairs. You have more snow.'],
      draw: ['A draw.', 'Both sides are soaked.'],
      tram: ['Number 24.', 'Some get off, some get on, and nobody uses the stairs.'],
      ice: ['Careful, slippery.', 'That is the whole point.'],
      atlast: ['Ice, at last!', 'He has been asking the way all night.'],
      sheep: ['Baa.', 'That was not a cloud.'],
      sign: ['Loud hours.', 'From seven till ten. He painted it himself, and told nobody.'],
      melt: ['A little too sunny.', 'He will pull himself together in a moment.'],
      float: ['And off he goes.', 'He only wanted to see the roof.']
    },
    pl: {
      van: ['Lody, lody, lody!', 'W taką pogodę? Zwłaszcza w taką pogodę.'],
      crown: ['To miało trafić do ręki.', 'Waniliowe pasuje do wszystkiego.'],
      plough: ['Jedzie pług!', 'Wskakujcie. I tak jedzie w waszą stronę.'],
      wheelie: ['Na dwóch kołach!', 'Tego w szkole dla pługów nie uczą.'],
      pepper: ['To był pieprz.', 'Na puszce jest napisane „sól”. Zawsze tak było.'],
      kulig: ['Kulig!', 'Trzymajcie się mocno. Renifer lubi skocznie.'],
      goal: ['Rzuty karne!', 'Jeszcze nigdy nie wpuścił gola. To jego pierwszy dzień.'],
      bigball: ['Zaczęło się od małej śnieżki.', 'A teraz są w niej sąsiedzi.'],
      ducks: ['Kaczki mają pierwszeństwo!', 'Wszyscy stoją. Nawet wanna.'],
      kwa: ['Kwa.', 'Podaj dalej.'],
      war: ['Bitwa na śnieżki!', 'Dół kontra góra. Wy macie więcej śniegu.'],
      draw: ['Remis!', 'Obie drużyny są całe mokre.'],
      tram: ['Dwudziestka czwórka.', 'Jedni wysiadają, drudzy wsiadają, a schodów nikt nie używa.'],
      ice: ['Uwaga, ślisko!', 'I właśnie o to chodzi.'],
      atlast: ['Nareszcie lód!', 'Całą noc pytał o drogę.'],
      sheep: ['Beee!', 'To wcale nie była chmura.'],
      sign: ['Głośne godziny.', 'Od siódmej do dwudziestej drugiej. Sam ją namalował i nikomu nie powiedział.'],
      melt: ['Trochę za dużo słońca.', 'Zaraz się pozbiera.'],
      float: ['Odleciał!', 'Chciał tylko zobaczyć dach.']
    }
  };
  for (const l in SAY) Object.assign(QH.TEXT[l].say, SAY[l]);

  /* ---------- what goes on behind the windows meanwhile ---------- */

  // In through the window, on both feet.
  QH.SKITS['am-hop'] = {
    d: 1.5,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f, u) {
      f.room();
      f.me(u < 0.12 ? 'wow' : 'glad', { ...plop(u, 0.5), y: -16 * hill(seg(u, 0.22, 0.5)) });
      if (u < 0.4) f.poof(f.b.feet[0], f.b.feet[1] - 4, u * 2.2, 0.7);
      f.shout(pl() ? 'JESTEM!' : 'I’M HOME!', 84, 22, 13, u - 0.3, 1.1, { c: GREEN });
    }
  };
  // Upstairs has very little snow, and uses it well. (`got`: when they were hit last)
  QH.SKITS['am-war'] = {
    d: 13,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f, u) {
      const z = f.now - (f.got || -9),
        [x, y, r] = f.b.face,
        j = z < 1.3 ? 0 : -8 * abs(sin(u * 7 + f.seed));
      f.room();
      f.me(z < 1.3 ? 'wow' : 'glad', { y: j, rot: z < 1.3 ? 0.4 * jelly(z, 22, 4) : 0.07 * sin(u * 8 + f.seed) });
      if (z < 1.6) f.pic('splat-' + (f.seed % 3), x, y + z * 9, { sx: (r / 11) * 0.72, sy: (r / 11) * (0.72 + z * 0.1), tint: [1.25, 1.25, 1.25], a: min(1, (1.6 - z) * 3) });
    }
  };

  QH.daystreet = function (play, add) {
    const { stage, street, flock } = play,
      { E } = add.visitors,
      GY = () => play.L.GY,
      W = () => play.L.W,
      big = () => stage.big,
      commuters = () => (add.commute ? add.commute.list : []);

    /* ================= who does what with whom ================= */

    /* ---------- one thing after the other ---------- */

    class Tale {
      constructor(me, gen) {
        this.me = me;
        this.gen = gen;
        this.wake = play.clock();
        this.until = null;
      }
      step(t) {
        for (let i = 0; i < 24; i++) {
          if (this.until) {
            if (!this.until(t) && t < this.limit) return true;
            this.until = null;
            this.wake = t;
          }
          if (t < this.wake) return true;
          this.me.now = this.wake;
          const { value: v, done } = this.gen.next();
          if (done) return false;
          // (nobody waits for ever)
          if (typeof v === 'function') (this.until = v), (this.limit = t + 8);
          else if (Array.isArray(v)) (this.until = v[0]), (this.limit = t + v[1]);
          else this.wake += v;
        }
        return true;
      }
    }

    /* ---------- the two of you, taken along ---------- */

    const young = (k) => (k.off < 0 ? 0 : 1);
    const free = (k) => !k.home && !k.gone && !k.out && !k.hide && !k.treat && !add.sled.has(k) && (!k.away || !!k.seat);
    // From now on she is where `me` says. (Whoever pokes her finds that she has something in hand: treats.js)
    function take(k, me) {
      if (!free(k)) return false;
      if (k.seat) add.up(k, play.clock());
      return !!Object.assign(k, { treat: me, away: true, act: null, then: null, wait: 0, goal: k.x, lift: 0, tilt: 0 });
    }
    const has = (k, me) => k.treat === me && !k.home;
    function give(k, me) {
      if (k.treat !== me) return;
      Object.assign(k, { treat: null, away: false, act: null, then: null, wait: 0, pace: 0, lift: 0, tilt: 0, hide: false });
      if (!k.home) k.goal = street.mid + k.off;
    }
    const run = (k, x, pace) => {
      k.act = null;
      k.wait = 0;
      k.goal = clamp(x, 16, W() - 16);
      k.pace = pace || clamp(abs(k.goal - k.x) / 0.9, 95, 440);
    };
    const there = (k) => abs(k.goal - k.x) <= 3;
    const giggle = (k, late, v) => play.noise('giggle', k.x, { m: young(k), in: late || 0, v: v === undefined ? 0.8 : v });
    // Whoever is not in it has something to say about it.
    const crowd = (poses, t, secs, x, o) => {
      for (const k of street.kids) if (!k.busy && !k.seat) k.play(poses, t, secs, { fps: 5, way: x > k.x ? 1 : -1, ...(o || {}) });
    };
    // Through the air: to (x, y), `h` high, in `d` seconds.
    const airs = [];
    function fling(k, me, x, y, h, d, o) {
      airs.push({ k, me, x0: k.x, y0: k.y, z0: k.lift, x1: x, y1: y, h, d, t: play.clock(), spin: 0, ...(o || {}) });
    }
    function aloft(t) {
      for (let i = airs.length - 1; i >= 0; i--) {
        const a = airs[i],
          { k } = a;
        if (!has(k, a.me)) {
          airs.splice(i, 1);
          continue;
        }
        const u = clamp((t - a.t) / a.d, 0, 1);
        k.x = k.goal = lerp(a.x0, a.x1, u);
        k.y = lerp(a.y0, a.y1, u);
        k.lift = lerp(a.z0, a.z1 || 0, u) + 4 * a.h * u * (1 - u);
        k.tilt = a.spin * u;
        if (u < 1) continue;
        airs.splice(i, 1);
        k.tilt = 0;
        if (a.then) a.then(t, k);
      }
    }
    // She sits down harder than she meant to.
    function tumble(k, t, secs) {
      k.play(['plop'], t, secs);
      play.noise('thud', k.x);
      street.crumbs(k.x, k.y, t, 14, 70);
      stars(k.x, k.y - k.tall * 0.75, secs);
      giggle(k, 0.6);
    }
    function stars(x, y, secs) {
      const t = play.clock();
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        flock.add('front', { b: 'star5', x: x + cos(a) * 17 * big(), y: y + sin(a) * 5, t, d: secs, s: 10 * big(), sway: 9, beat: 5, k: a, spin: 3, c: INKS[0], pop: 0.12, fade: 5 });
      }
    }

    /* ---------- on somebody's head ---------- */

    const hats = [];
    // Where the top of somebody's head is just now.
    function head(who, t) {
      if (who === add.snowman) return [who.X, who.y - 82];
      if (!who.role) return add.treat.kit.spot(who, 'top', t);
      if (!who.art) return [who.x, who.y - 90 * who.k];
      const f = who.body('rest').face;
      return who.at(f[0], f[1] - f[2] * 0.85);
    }
    function crown(who, pic, secs) {
      const i = hats.findIndex((h) => h.who === who);
      if (i >= 0) hats.splice(i, 1);
      hats.push({ who, pic, t: play.clock(), d: secs, drip: 0 });
    }
    stage.on('front', (g, art, t) => {
      for (let i = hats.length - 1; i >= 0; i--) {
        const h = hats[i],
          u = t - h.t,
          { who } = h;
        if (u > h.d || who.hide || who.dead || who.gone >= 1) {
          if (u > h.d && !who.hide && !who.dead) play.noise('slurp', who.x === undefined ? who.X : who.x, { m: 0, v: 0.6 });
          hats.splice(i, 1);
          continue;
        }
        const [x, y] = head(who, t),
          s = (who.role ? 1.05 * who.k : 1.45 * big()) * (1 - 0.35 * seg(u, 1, h.d)),
          w = 0.5 * jelly(u, 13, 2.6);
        // it stands on its head, on somebody else's
        art.draw(h.pic, x, y - 15 * s, { rot: PI + 0.18 + w * 0.5, sx: s * (1 + 0.3 * jelly(u, 20, 6)), sy: s * (1 - 0.3 * jelly(u, 20, 6)) });
        if (t > h.drip) {
          h.drip = t + between(0.35, 0.8);
          flock.add('front', { b: 'dent', x: x + between(-9, 9) * s, y: y + 3, vy: 12, g: 90, t, d: 0.9, s: 4.5 * s, c: pick([[1.5, 0.75, 0.95], [1.5, 1.4, 1.0], [0.9, 1.4, 0.95]]), lit: 1 });
        }
      }
    });
    // Throw something to land on somebody's head.
    function toss(who, pic, from, t) {
      const T = t + 0.6,
        [x, y] = head(who, t),
        on = who.role ? who.way * who.role.v * big() * 0.6 * (t < who.halt ? 0 : 1) : 0;
      street.lob(from, [x + on, y], t + 0.02, T, (u) => {
        crown(who, pic, 8);
        play.noise('squish', x);
        play.sparks(x + on, y, 8, INKS[1], 60);
        add.cry('SPLAT!', 'PLASK!', x + on, y - 30 * big(), 20, PINK, 0.9);
        if (who.role) who.smile = u + 2;
        else if (who.dress) {
          who.hit = u;
          if (!who.busy) who.play(['hit', 'hit', 'laugh'], u, 1.8, { fps: 2, once: true });
          giggle(who, 0.4);
        } else who.hit = u;
      });
      Object.assign(street.balls[street.balls.length - 1], { pic, r: 1.5 * big(), lift: 0.6, spin: 9 });
      play.noise('whizz', from[0], { v: 0.5 });
    }
    // Whoever is out here and has a head, the nearest first.
    const heads = (x) =>
      street.kids
        .filter((k) => !k.home && !k.gone && !k.hide)
        .concat(commuters().filter((c) => c.phase === 'go' && !c.hide && c.x > 20 && c.x < W() - 20))
        .sort((a, b) => abs(a.x - x) - abs(b.x - x));

    /* ---------- something with an engine, or at least with wheels ---------- */

    const enter = (o) => {
      o.byday = true;
      return play.enter(o);
    };
    class Machine {
      constructor(o) {
        Object.assign(this, { way: 1, v: 0, want: 0, cruise: 200, lazy: 0.5, brake: 2, size: 1.15, front: 80, rear: 80, high: 110, went: 0, rot: 0, lift: 0, hit: -9, n: 0, stopAt: null, there: 0 });
        Object.defineProperties(this, Object.getOwnPropertyDescriptors(o));
        this.k = this.size * big();
        this.now = play.clock();
        this.due = {};
        if (this.x === undefined) this.x = this.entry();
        if (this.story) this.tale = new Tale(this, this.story());
      }
      entry() {
        return QH.edge(stage, this.way, this.front * this.k);
      }
      // A point of its picture, out here in the street.
      at(x, y) {
        const c = cos(this.rot),
          s = sin(this.rot),
          X = x * this.way * this.k,
          Y = y * this.k;
        return [this.x + X * c - Y * s, this.y - this.lift + X * s + Y * c];
      }
      noise(k, o) {
        play.noise(k, this.x, o);
      }
      // True once every so many seconds.
      each(secs, key) {
        const t = play.clock();
        if (t < (this.due[key] || 0)) return false;
        this.due[key] = t + secs;
        return true;
      }
      drive(t, dt) {
        if (this.stopAt !== null) {
          const left = (this.stopAt - this.x) * this.way;
          this.v = min(this.v + 420 * dt * big(), this.cruise, max(14, left * this.brake));
          if (left < 1.2) {
            this.stopAt = null;
            this.v = this.want = 0;
            this.there = t;
          }
        } else this.v += (this.want - this.v) * (1 - exp(-dt / this.lazy));
        const d = this.v * dt;
        this.x += this.way * d;
        this.went += d;
        return d;
      }
      step(t, dt) {
        try {
          if (this.done) return this.end(t);
          const d = this.drive(t, dt);
          if (this.tale && !this.tale.step(t)) this.tale = null;
          if (this.run) this.run(t, dt, d);
          const b = stage.box,
            far = this.rear * this.k + 40;
          if (this.way > 0 ? this.x > max(b.x1, W()) + far : this.x < min(b.x0, 0) - far) if (!this.again || !this.again(t)) return this.end(t);
          return true;
        } catch (e) {
          console.warn('quiet hours:', this.kind, e);
          return this.end(t);
        }
      }
      // (and everybody gets their children back)
      end(t) {
        for (const k of street.kids) give(k, this);
        for (const c of commuters()) if (c.held === this) (c.held = null), (c.hide = false);
        if (this.close) this.close(t);
        return false;
      }
      over(x, y) {
        const [l, r] = this.way > 0 ? [this.rear, this.front] : [this.front, this.rear];
        return x > this.x - l * this.k && x < this.x + r * this.k && y < this.y + 8 - this.lift && y > this.y - this.lift - this.high * this.k;
      }
    }
    // Something the two of you do that needs nobody else.
    function scene(o) {
      const me = { kind: 'scene', x: 0, y: GY(), now: play.clock(), ...o };
      const tale = new Tale(me, me.story());
      me.step = (t, dt) => {
        let on = false;
        try {
          if (me.run) me.run(t, dt);
          on = tale.step(t);
        } catch (e) {
          console.warn('quiet hours: scene', e);
        }
        if (!on) for (const k of street.kids) give(k, me);
        return on;
      };
      if (!me.draw) me.draw = () => {};
      return enter(me);
    }

    /* ================= who comes along ================= */

    /* ---------- a penguin with an ice-cream van ---------- */

    E.van = {
      need: ['van-0', 'van-1', 'cone'],
      go() {
        const way = side(),
          b = big();
        enter(
          new Machine({
            kind: 'van',
            way,
            y: GY() + 46,
            high: 122,
            cruise: 260 * b,
            until: 0,
            serve: -9,
            jig: -99,
            burp: -99,
            met: new Set(),
            *story() {
              const { k } = this;
              for (let i = 0; i < 3; i++) this.noise('chime', { m: i & 1, in: i * 3, v: 0.9 });
              this.stopAt = clamp(street.mid - way * (38 * k + 26 * b), 88 * k, W() - 88 * k);
              yield [() => this.there, 14];
              play.tell('van', 7, 0);
              add.cry('ICE CREAM!', 'LODY, LODY!', this.x, this.y - 140 * k, 26, PINK, 1.8);
              this.noise('bikebell', { m: 1 });
              this.until = this.now + 13;
              const l = street.kids.filter((q) => take(q, this)).sort((p, q) => abs(p.x - this.x) - abs(q.x - this.x));
              l.forEach((q, i) => run(q, this.x + way * (40 * k + i * 54 * b)));
              for (let i = 0; i < l.length; i++) {
                const q = l[i];
                yield () => !has(q, this) || there(q);
                if (!has(q, this)) continue;
                q.goal = q.x;
                q.play(['cheer-0', 'cheer-1'], this.now, 1.2, { fps: 5, way: -way });
                giggle(q);
                yield 0.4;
                this.serve = this.now;
                this.noise('pop', { m: 1 });
                yield 0.45;
                give(q, this);
                add.treat.hand(i ? 'lolly' : 'cone', q, this.at(16, -30));
                yield 0.4;
              }
              yield [(t) => t > this.until, 60];
              this.noise('honk', { m: 0 });
              this.noise('chime', { m: 0, in: 0.6, v: 0.9 });
              this.lazy = 0.9;
              this.want = 270 * b;
            },
            run(t) {
              if (this.v > 30 && this.each(0.2, 'smoke')) {
                const [x, y] = this.at(-80, -7);
                play.puff(x, y, 1, 'front', 0.5);
              }
              // whoever passes gets one as well, whether they want it or not
              if (!this.there || t > this.until) return;
              for (const c of commuters()) {
                if (c.phase !== 'go' || c.hide || this.met.has(c) || abs(c.x - this.x) > 30 * this.k) continue;
                this.met.add(c);
                if (random() < 0.75) this.give(c, t);
              }
            },
            give(who, t) {
              this.serve = t;
              toss(who, 'cone', this.at(16, -30), t);
            },
            draw(g, art, t) {
              const { k } = this,
                u = (t - this.jig) / BEAT,
                jig = u < 8 ? 1 : 0,
                w = 0.05 * jelly(t - this.hit, 18, 4) + 0.2 * jelly(t - this.burp, 16, 3);
              this.lift = (13 * k * abs(sin(PI * u)) + 0) * jig + 1.6 * abs(sin(this.went * 0.05)) * min(1, this.v / 60);
              this.rot = 0.07 * sin(PI * u) * jig;
              QH.shadow(g, this.x, this.y, 80 * k, 0.6, stage.dawn);
              art.draw('van-' + (t - this.serve < 0.8 ? 1 : 0), this.x, this.y - this.lift, { sx: way * k * (1 + w), sy: k * (1 - w), rot: this.rot });
            },
            tap(t, x, y) {
              this.hit = t;
              this.until = max(this.until, t + 5);
              play.sparks(x, y, 6, INKS[1], 60);
              const n = this.n++ % 4;
              if (n === 0) {
                this.noise('honk', { m: 1 });
                this.give(heads(this.x)[0] || add.snowman, t);
                play.tell('crown', 5, 20);
              } else if (n === 1) {
                // everything there is, all at once
                this.noise('fwoosh', { v: 0.7 });
                add.cry('ICE CREAM RAIN!', 'LODOWY DESZCZ!', this.x, this.y - 150 * this.k, 24, BLUE, 1.6);
                for (let i = 0; i < 7; i++)
                  play.in(i * 0.09, (T) => {
                    const [a, c] = this.at(-14, -112);
                    add.toy(pick(['cone', 'lolly', 'cone', 'lolly', 'sweet']), a, c, T, { y: GY() + between(56, 92), vx: between(-200, 200), vy: -between(150, 260) });
                    this.noise('pop', { m: i % 6, v: 0.7 });
                  });
              } else if (n === 2) {
                this.jig = t;
                this.noise('chime', { m: 0 });
                for (const q of street.kids) add.dance(q, 8);
                for (const c of commuters()) for (let i = 0; i < 4; i++) play.in(i * BEAT * 2, (T) => c.phase === 'go' && (c.leapt = { t: T, d: 0.6, h: 16 }));
                play.notes(this.x, this.y - 126 * this.k, 5);
              } else {
                // one for the seller
                this.noise('gulp');
                this.burp = t + 0.75;
                this.noise('burp', { in: 0.75 });
                play.in(0.75, () => {
                  const [a, c] = this.at(-6, -44);
                  add.cry('BUUURP!', 'BEEEK!', this.x, this.y - 140 * this.k, 29, GREEN, 1.3);
                  play.puff(a, c, 5, 'front', 1, [1.1, 1.3, 0.8]);
                  crowd(['laugh'], play.clock(), 1.6, this.x);
                  street.kids.forEach((q, i) => giggle(q, 0.2 + i * 0.2));
                });
              }
            }
          })
        );
        return 24;
      }
    };

    /* ---------- a polar bear with a snow plough ---------- */

    E.plough = {
      need: ['plough-0', 'plough-1', 'puff-0', 'lump-0'],
      go() {
        const way = side(),
          b = big();
        const heapOf = (me) => (12 + 40 * me.heap) * me.k;
        enter(
          new Machine({
            kind: 'plough',
            way,
            y: GY() + 84,
            high: 98,
            front: 100,
            rear: 84,
            v: 130 * b,
            want: 108 * b,
            heap: 0.25,
            riders: [],
            wave: -9,
            spray: -9,
            flip: -9,
            sneeze: -99,
            *story() {
              yield 0.4;
              this.noise('honk', { m: 2 });
              yield [() => (this.x - W() * (way > 0 ? 0.03 : 0.97)) * way > 0, 9];
              play.tell('plough', 7, 0);
            },
            run(t, dt, d) {
              const { k } = this,
                [nose] = this.at(80, 0),
                back = this.x - way * 80 * k,
                fast = this.v / (108 * b);
              if (this.each(1, 'putt')) this.noise('putt', { v: 0.55, rate: clamp(0.8 + 0.2 * fast, 0.8, 1.4) });
              if (this.each(1.15, 'scrape')) this.noise('scrape', { v: 0.35 });
              this.heap = min(1.25, this.heap + d / (W() * 0.8));
              if (this.each(0.12, 'spray')) street.crumbs(nose + way * 8, this.y, t, 2, 46, 60);
              // behind him everything is as good as new, and salted
              const gone = (x) => (x - nose) * way < 0 && (x - back) * way > -30;
              street.prints = street.prints.filter((p) => !gone(p[0]) || abs(p[1] - this.y) > 26);
              street.dents = street.dents.filter((p) => !gone(p[0]) || abs(p[1] - this.y) > 26);
              if (this.each(0.07, 'salt')) flock.add('front', { b: 'dent', x: this.x - way * 74 * k, y: this.y - 34 * k, vx: -way * between(10, 60), vy: between(-30, 10), g: 260, t, d: 2, s: between(2.4, 3.8), c: [1.4, 1.4, 1.5], floor: this.y + between(-6, 8) });
              // whoever is in front of it is on it
              const inside = (nose - W() * (way > 0 ? 0.8 : 0.2)) * way < 0;
              for (const q of street.kids) {
                if (!inside || !free(q) || (q.x - nose) * way > 14 * b || (q.x - nose) * way < -50 * k) continue;
                if (!take(q, this)) continue;
                this.riders.push({ q, t, x: q.x, y: q.y });
                play.noise('whoo', q.x, { v: 0.7, rate: young(q) ? 1.2 : 1.05 });
                if (this.riders.length === 1) add.cry('ALL ABOARD!', 'WSIADAĆ!', q.x, q.y - 130 * b, 22, GOLD, 1.2);
              }
              const top = heapOf(this);
              this.riders = this.riders.filter((r, i) => {
                const { q } = r;
                if (!has(q, this)) return false;
                if ((nose - W() * (way > 0 ? 0.88 : 0.12)) * way > 0 && t - r.t > 1) {
                  // this is as far as she goes
                  q.play(['cheer-1'], t, 0.7, { way });
                  play.noise('hey', q.x, { v: 0.6, in: i * 0.12 });
                  fling(q, this, clamp(nose - way * (90 + 40 * i) * b, 30, W() - 30), GY() + 66, 46 * b, 0.62, {
                    then: (T) => {
                      play.noise('thud', q.x, { v: 0.6 });
                      street.crumbs(q.x, q.y, T, 10, 60);
                      give(q, this);
                      add.cheer(q);
                    }
                  });
                  return false;
                }
                const u = ease(seg(t, r.t, r.t + 0.42)),
                  x1 = nose + way * ((young(q) ? 20 : -12) * b),
                  j = 2.4 * sin(t * 23 + i * 2) * fast;
                q.x = q.goal = lerp(r.x, x1, u);
                q.y = lerp(r.y, this.y + 0.6 + i * 0.1, u);
                q.lift = (top - 6 + j) * u + 46 * b * hill(u) + this.lift + max(0, this.airs || 0);
                q.tilt = 0.05 * sin(t * 9 + i) + this.rot * 0.6;
                if (!q.act || q.act.end < t + 0.2) q.play(u < 1 || t - this.flip < 1.4 || t - this.spray < 1.4 ? ['cheer-0', 'cheer-1'] : ['ride'], t, u < 1 ? 0.5 : 0.7, { fps: 6, way });
                return true;
              });
              // some jump over it, and some are given a lift
              for (const c of commuters()) {
                if (c.phase !== 'go' || c.hide || abs(c.y - this.y) > 20) continue;
                const half = c.role.wide * 0.42 * c.k,
                  gap = (c.x - this.x) * way - half;
                if (c.way === way) {
                  if ((c.x - nose) * way < half && (c.x - this.x) * way > -10) {
                    c.x = nose + way * half;
                    c.smile = t + 0.5;
                    if (!c.leapt && random() < dt * 2) c.leapt = { t, d: 0.35, h: 6 };
                  }
                } else if (!c.leapt && gap < 104 * k && gap > 0) {
                  c.leapt = { t, d: clamp((190 * k + half * 2) / (this.v + c.role.v * b), 0.9, 2.3), h: 122 * (k / c.k) };
                  c.noise('boing', 2);
                  c.smile = t + 2;
                }
              }
              // and lost property
              for (const o of street.actors) {
                if (o.kind !== 'toy' || o.with || abs(o.y - this.y) > 46) continue;
                const z = (o.x - nose) * way;
                if (z > 0 || z < -60) continue;
                o.x = nose + way * between(0, 5);
                if (o.z === 0) o.vz = between(30, 110);
              }
            },
            draw(g, art, t) {
              const { k } = this,
                a = t - this.flip,
                up = seg(a, 0, 0.35) * (1 - seg(a, 1.05, 1.3)),
                z = t - this.sneeze,
                r = 1.3 * abs(sin(this.went * 0.09));
              this.rot = -way * (0.34 * over(up) * (up > 0 ? 1 : 0) + 0.012 * sin(t * 21));
              this.lift = r + (z > 0 && z < 0.5 ? 26 * k * hill(z / 0.5) : 0);
              QH.shadow(g, this.x, this.y, 86 * k, 0.6, stage.dawn);
              const w = 0.05 * jelly(t - this.hit, 18, 4);
              art.draw('plough-' + (t - this.wave < 1.6 ? 1 : 0), this.x, this.y - this.lift, { sx: way * k * (1 + w), sy: k * (1 - w), rot: this.rot });
              const [lx, ly] = this.at(-17, -90),
                f = 0.5 + 0.5 * sin(t * 9);
              g.glow(lx, ly, 26 * k, [1.8, 0.75, 0.12], 0.7 * f);
              // what he has got together so far
              const h = this.heap,
                n = 9;
              for (let i = 0; i < n; i++) {
                const row = i < 4 ? 0 : i < 7 ? 1 : 2,
                  c = row === 0 ? i - 1.5 : row === 1 ? i - 5 : (i - 7.5) * 0.9,
                  [x, y] = this.at(86 + c * 19 * h, -5 - row * 15 * h);
                art.draw('puff-' + (i % 3), x, y + 1.5 * sin(t * 17 + i * 1.7), { sx: 1.25 * k * h, sy: 1.15 * k * h, rot: i * 1.3 + this.went * 0.02, tint: SNOW });
              }
              if (t - this.spray < 1.7 && floor(t * 60) % 2 === 0) {
                const [x, y] = this.at(14, -66);
                for (let i = 0; i < 2; i++) flock.add('front', { b: 'dent', x, y, vx: -way * between(20, 150), vy: -between(190, 330), g: 420, t, d: 2.4, s: between(4, 9), c: [1.5, 1.5, 1.6], floor: GY() + between(20, 100) });
              }
            },
            tap(t, x, y) {
              this.hit = t;
              play.sparks(x, y, 6, INKS[0], 60);
              const n = this.n++ % 3;
              if (n === 0) {
                this.wave = t;
                this.spray = t + 0.1;
                this.noise('honk', { m: 2 });
                this.noise('fwoosh', { in: 0.1 });
                this.noise('growl', { m: 1, rate: 0.8, in: 0.35 });
                add.cry('TOOOT!', 'TUUUT!', this.x, this.y - 118 * this.k, 27, GOLD, 1.1);
                crowd(['cheer-0', 'cheer-1'], t, 1.6, this.x);
              } else if (n === 1) {
                this.flip = t;
                this.noise('whoo');
                this.noise('putt', { rate: 1.6 });
                this.noise('whump', { in: 1.2 });
                play.in(1.2, (T) => {
                  play.shake(6);
                  street.crumbs(this.at(60, 0)[0], this.y, T, 26, 90, 190);
                });
                play.tell('wheelie', 5, 15);
                for (const r of this.riders) r.q.act = null;
              } else {
                // it says salt on it
                const [a, c] = this.at(-66, -44);
                play.puff(a, c, 9, 'front', 1.5, [0.5, 0.46, 0.42]);
                this.noise('sneeze', { m: 1, in: 0.1 });
                this.sneeze = t + 1.25;
                play.tell('pepper', 6, 15);
                play.in(1.25, (T) => {
                  add.cry('ATISHOO!', 'A PSIK!', this.x, this.y - 120 * this.k, 32, WHITE, 1.2);
                  play.gust(way, 1);
                  play.puff(...this.at(20, -52), 7, 'front', 1.3);
                  for (const q of street.kids) if (!q.home && !q.hide) (q.hit = T), play.noise('sneeze', q.x, { m: 0, in: 0.5 + 0.3 * young(q), rate: 1.2 });
                });
              }
            }
          })
        );
        return 15;
      }
    };

    /* ---------- a sleigh ride, with a ramp ---------- */

    E.kulig = {
      need: ['reindeer-0', 'reindeer-red-0', 'sled', 'ramp', 'penguin-flap-0', 'toy-teddy-0'],
      go() {
        const way = side(),
          b = big(),
          kr = 1.3 * b,
          LIP = 78;
        enter(
          new Machine({
            kind: 'kulig',
            way,
            y: GY() + 71,
            high: 70,
            front: 40,
            rear: 270,
            cruise: 280 * b,
            lap: 0,
            up: 0, // how much of the ramp there is
            red: -9,
            cars: [
              { gap: 0, deer: true },
              { gap: 80 * b },
              { gap: 146 * b },
              { gap: 212 * b, pic: ['penguin-flap-0', 'penguin-flap-1'], s: 1.15 },
              { gap: 272 * b, pic: ['toy-teddy-0', 'toy-teddy-1'], s: 1.55 }
            ],
            // How high the track is at x, and how steep.
            track(x) {
              if (this.up < 0.98) return [0, 0];
              const d = way * (x - this.ramp);
              if (d <= 0) return [0, 0];
              if (d < LIP * kr) {
                const u = d / (LIP * kr);
                return [30 * kr * u ** 1.62, 0.62 * u ** 0.62];
              }
              const s = d - LIP * kr,
                z = 30 * kr + 0.62 * s - (0.00435 * s * s) / b;
              return z > 0 ? [z, 0.62 - (0.0087 * s) / b] : [0, 0];
            },
            *story() {
              const M = street.mid;
              this.ramp = W() * 0.5 - way * 0.52 * LIP * kr;
              this.stopAt = clamp(M + way * 113 * b, way > 0 ? 300 * b : 30 * b, way > 0 ? W() - 24 * b : W() - 300 * b);
              yield [() => this.there, 14];
              play.tell('kulig', 7, 0);
              this.noise('neigh', { m: 1, v: 0.7 });
              const l = street.kids.filter((q) => take(q, this)).sort((p, q) => (q.x - p.x) * way);
              l.forEach((q, i) => {
                this.cars[i + 1].q = q;
                run(q, this.x - way * this.cars[i + 1].gap);
              });
              for (const c of this.cars) {
                if (!c.q) continue;
                yield () => !has(c.q, this) || there(c.q);
                if (!has(c.q, this)) continue;
                const { q } = c;
                q.play(['cheer-1'], this.now, 0.5, { way });
                play.noise('hey', q.x, { v: 0.6 });
                fling(q, this, this.x - way * c.gap - way * 5 * b, this.y + 0.5, 26 * b, 0.4, { z1: 13 * b, then: () => ((c.on = true), play.noise('creak', q.x, { m: 1, v: 0.6 })) });
              }
              yield 0.7;
              this.noise('jingle', { m: 1 });
              this.noise('hey', { v: 0.8, rate: 0.8 });
              this.lazy = 1.1;
              this.want = 470 * b;
              yield [() => this.lap === 1, 14];
              // while they were round the corner somebody has been busy
              this.rise = this.now;
              play.noise('ratchet', this.ramp);
              play.noise('boing', this.ramp, { m: 1, in: 0.35 });
              yield [() => this.lap === 2, 14];
              yield [() => this.lap === 3, 14];
              this.sink = this.now;
              play.noise('slide', this.ramp, { m: 1, v: 0.6 });
              this.cruise = 380 * b;
              this.there = 0;
              this.stopAt = clamp(M + way * 113 * b, way > 0 ? 300 * b : 30 * b, way > 0 ? W() - 24 * b : W() - 300 * b);
              yield [() => this.there, 14];
              for (const c of this.cars) {
                if (!c.q || !has(c.q, this)) continue;
                const { q } = c;
                c.on = false;
                q.play(['cheer-0', 'cheer-1'], this.now, 1.4, { fps: 5 });
                fling(q, this, q.x, GY() + 86, 30 * b, 0.45, { then: () => (give(q, this), play.noise('thud', q.x, { v: 0.4 }), add.cheer(q)) });
                giggle(q, 0.2);
                yield 0.25;
              }
              yield 0.9;
              crowd(['wave-0', 'wave-1'], this.now, 2, this.x);
              this.noise('jingle', { m: 1 });
              this.want = 330 * b;
              this.last = true;
            },
            again() {
              if (this.last || this.lap >= 3) return false;
              this.lap++;
              this.x = this.entry();
              this.v = this.want;
              return true;
            },
            run(t, dt) {
              this.up = this.rise ? over(seg(t, this.rise, this.rise + 0.5)) * (1 - ease(seg(t, this.sink || 1e12, (this.sink || 1e12) + 0.5))) : 0;
              const fast = this.v / (470 * b);
              this.cars.forEach((c, i) => {
                const was = c.z || 0;
                c.x = this.x - way * c.gap;
                [c.z, c.slope] = this.track(c.x);
                c.fly = way * (c.x - this.ramp) > LIP * kr && c.z > 0;
                if (was > 4 && c.z === 0) {
                  c.hit = t;
                  if (i < 3) play.noise('whump', c.x, { v: 0.5 });
                  street.crumbs(c.x, this.y, t, 12, 60, 130);
                }
                if (c.fly && !c.flew && i === 1 && c.q) {
                  add.cry('WHEEEE!', 'JUHUUU!', c.x + way * 60 * b, this.y - 150 * b, 27, GOLD, 1.2);
                  play.noise('whoo', c.x, { v: 0.9, rate: 1.15 });
                  giggle(c.q, 0.3);
                }
                c.flew = c.fly;
                if (!c.q || !c.on || !has(c.q, this)) return;
                const { q } = c,
                  r = -way * atan(c.slope || 0),
                  float = c.fly ? 9 * b : 0;
                c.air = lerp(c.air || 0, float, 1 - exp(-dt * 9));
                q.x = q.goal = c.x - way * 5 * b * cos(r) + 13 * b * sin(r);
                q.y = this.y + 0.5 + i * 0.05;
                q.lift = c.z + 13 * b * cos(r) + way * 5 * b * sin(r) + c.air + 1.4 * abs(sin(t * 19 + i)) * fast;
                q.tilt = r - way * 0.06 * fast;
                const pose = c.fly ? 'cheer-1' : 'ride';
                if (!q.act || q.act.poses[0] !== pose || q.act.end < t + 0.1) q.play([pose], t, 0.6, { way });
              });
              if (this.v > 40) {
                if (this.each(clamp(30 / (this.v / b), 0.09, 0.3), 'hoof') && !this.cars[0].fly) this.noise('hoof', { m: (this.foot = !this.foot) ? 0 : 1, v: 0.35 });
                if (this.each(0.5, 'bells')) this.noise('jingle', { m: 2, v: 0.35 });
                if (this.each(0.07, 'dust')) for (const c of this.cars) if (!c.z && random() < 0.6) street.crumbs(c.x - way * 20 * b, this.y, t, 2, 24, 40);
              }
            },
            draw(g, art, t) {
              const { cars } = this,
                n = floor(this.went / (15 * b)) & 3,
                put = (c, x, y, k) => {
                  // a point of something that is on the track
                  const r = -way * atan(c.slope || 0),
                    X = x * way * k,
                    Y = y * k;
                  return [c.x + X * cos(r) - Y * sin(r), this.y - c.z + X * sin(r) + Y * cos(r)];
                };
              if (this.up > 0) {
                QH.shadow(g, this.ramp + way * 45 * kr, this.y + 2, 46 * kr, 0.45 * this.up, stage.dawn);
                art.draw('ramp', this.ramp, this.y + 3, { sx: way * kr, sy: kr * this.up });
              }
              if (cars[0].x === undefined) return;
              const deer = cars[0],
                kd = 1.35 * b;
              for (let i = cars.length - 1; i > 0; i--) {
                const c = cars[i],
                  r = -way * atan(c.slope || 0),
                  w = 0.18 * jelly(t - (c.hit || -9), 20, 6),
                  p = art.info(this.red > t ? 'reindeer-red-' + n : 'reindeer-' + n).pts || {},
                  f = i === 1 ? put(deer, ...(p.rein || [3, -30]).slice(0, 2), kd) : put(cars[i - 1], -26, -8, b),
                  a = put(c, 24, -8, b);
                g.line(f[0], f[1], (f[0] + a[0]) / 2, (f[1] + a[1]) / 2 + 3 * b, 2, [0.5, 0.16, 0.1], 1, 0);
                g.line((f[0] + a[0]) / 2, (f[1] + a[1]) / 2 + 3 * b, a[0], a[1], 2, [0.5, 0.16, 0.1], 1, 0);
                QH.shadow(g, c.x, this.y, 32 * b, 0.5 * clamp(1 - c.z / (130 * b), 0.2, 1), stage.dawn);
                if (c.pic) {
                  const up = (c.air2 = lerp(c.air2 || 0, c.fly ? 14 * b : 0, 0.16)),
                    [x, y] = put(c, -5, -11, b);
                  art.draw(c.pic[floor(t * (c.fly || t < this.red ? 9 : 2)) & 1], x, y - up + 2 * w, { sx: way * c.s * b * (1 + w), sy: c.s * b * (1 - w), rot: r + (c.fly ? 0.25 * sin(t * 9 + i) : 0) });
                }
                art.draw('sled', c.x, this.y - c.z, { sx: way * b, sy: b, rot: r });
              }
              const r = -way * atan(deer.slope || 0),
                hop = this.v > 60 && !deer.z ? 3 * b * abs(sin((this.went / (15 * b)) * PI * 0.5)) : 0;
              QH.shadow(g, deer.x, this.y, 26 * b, 0.5 * clamp(1 - deer.z / (130 * b), 0.2, 1), stage.dawn);
              art.draw((t < this.red ? 'reindeer-red-' : 'reindeer-') + (deer.fly ? 2 : this.v < 20 ? 0 : n), deer.x, this.y - deer.z - hop, { sx: way * kd, sy: kd, rot: r + 0.1 * jelly(t - this.hit, 18, 4) });
              if (t < this.red) {
                const q = (art.info('reindeer-red-' + n).pts || {}).nose || [17, -38],
                  [x, y] = put(deer, q[0], q[1], kd);
                g.glow(x, y - hop, 34 * b, [2, 0.25, 0.15], 0.75);
              }
            },
            over(x, y) {
              return this.cars.some((c) => c.x !== undefined && abs(x - c.x) < 34 * b && y < this.y + 8 - c.z && y > this.y - c.z - (c.deer ? 76 : 50) * b);
            },
            tap(t, x, y) {
              this.hit = t;
              this.red = t + 3.5;
              this.want = min(700 * b, this.want * 1.16);
              play.sparks(x, y, 8, INKS[1], 80);
              this.noise('neigh', { m: this.n++ & 1, v: 0.8 });
              this.noise('jingle', { m: 0, in: 0.1 });
              for (const c of this.cars) (c.hit = t), c.q && has(c.q, this) && giggle(c.q, 0.2 + random() * 0.3);
              if (this.n % 2) add.cry('FASTER!', 'SZYBCIEJ!', this.x - way * 110 * b, this.y - 120 * b, 24, RED, 1);
            }
          })
        );
        return 26;
      }
    };

    /* ---------- a goalkeeper on his first day ---------- */

    E.goal = {
      need: ['goal', 'penguin-walk-0', 'penguin-flap-0', 'penguin-slide', 'toy-ball', 'parasol'],
      go() {
        const way = side(),
          b = big(),
          kg = 1.5 * b;
        const me = new Machine({
          kind: 'goal',
          way,
          y: GY() + 37,
          size: 1.5,
          high: 70,
          front: 66,
          rear: 66,
          cruise: 170 * b,
          shots: 3,
          i: floor(random() * 4),
          keep: { x: 0, z: 0, rot: 0, act: '', t: -9 },
          *story() {
            const far = 68 * kg;
            this.stopAt = clamp(street.mid + (street.mid < W() / 2 ? 1 : -1) * 150 * b, far + 10, W() - far - 10);
            yield [() => this.there, 16];
            this.noise('thud');
            this.noise('ratchet', { in: 0.1, v: 0.6 });
            this.set = this.now;
            play.tell('goal', 7, 0);
            // the two of them take turns
            const Y = min(GY() + 110, stage.box.y1 - 60),
              l = street.kids.filter((q) => take(q, this));
            this.team = l;
            if (l.length) {
              ball = this.ball = shot(this.x, Y + 4);
              while (this.shots > 0) {
                this.shots--;
                const n = this.i++,
                  q = l.filter((o) => has(o, this))[n % l.length] || l.find((o) => has(o, this));
                if (!q) break;
                const mate = l.find((o) => o !== q && has(o, this)),
                  s = n & 1 ? -1 : 1,
                  x0 = this.x + s * 16 * b;
                ball.roll(x0, Y + 4);
                this.spot(q, x0 - s * 22 * b, Y);
                if (mate) this.spot(mate, this.x - s * 118 * b, Y - 12);
                yield () => there(q);
                q.goal = q.x;
                q.play(['wind'], this.now, 0.5, { way: s });
                yield [() => ball.rests, 2];
                yield 0.42;
                q.play(['kick'], this.now, 0.5, { way: s });
                play.noise('boing', q.x, { m: 0 });
                play.noise('whoosh', q.x);
                yield 0.1;
                yield* this.shoot(n % 4, q, mate, x0, Y, s);
                if (this.shots <= 0) yield 0.5;
              }
              for (const q of l) give(q, this);
              for (const q of l) add.cheer(q);
            }
            this.off = this.now;
            this.keep.act = '';
            ball && (ball.done = true);
            this.noise('squeak', { m: 1, rate: 0.7 });
            this.lazy = 0.8;
            this.want = 130 * b;
          },
          // She goes to that place, a little nearer to us than usual.
          spot(q, x, y) {
            run(q, x);
            q.lane = y;
          },
          keeper(act, s) {
            Object.assign(this.keep, { act, t: this.now, s: s || 1 });
          },
          *shoot(kind, q, mate, x0, Y, s) {
            const X = this.x,
              y = this.y,
              yes = (en, po) => {
                add.cry(en || 'GOAL!', po || 'GOOOL!', X, y - 96 * kg, 36, GREEN, 1.7);
                play.noise('tada', X, { in: 0.05 });
                play.noise('hey', X, { v: 0.8 });
                for (const o of [q, mate]) if (o && has(o, this)) o.play(['cheer-0', 'cheer-1'], this.now, 1.7, { fps: 6 }), giggle(o, 0.3);
                for (const w of stage.order) if (w.day && w.day.open) w.lag += 6 * side();
                for (let i = 0; i < 4; i++) play.sparks(X + (i - 1.5) * 34 * kg, y - 60 * kg, 7, INKS[i], 90);
                if (add.sun) add.sun.face('laugh', this.now, 1.8);
              };
            if (kind === 0) {
              // he guesses the other corner
              ball.fly(X + s * 34 * kg, y + 1, 36 * kg, 0.5, 14 * kg);
              yield 0.12;
              this.keeper('dive', -s);
              yield 0.38;
              yes();
              play.noise('thud', X, { v: 0.5 });
              ball.fly(X + s * 30 * kg, y - 4, 0, 0.42, 2);
              yield 0.5;
              play.noise('whump', X, { v: 0.4 });
              yield 1.4;
            } else if (kind === 1) {
              // off his stomach, on to her head, and in
              ball.fly(X, y + 4, 15 * kg, 0.42, 10 * kg);
              yield 0.42;
              this.keeper('belly', s);
              play.noise('boing', X, { m: 3 });
              ball.fly(q.x, Y, q.tall * 0.95, 0.5, 20 * kg);
              yield 0.5;
              play.noise('boing', q.x, { m: 1 });
              q.hit = this.now;
              q.play(['hit'], this.now, 0.6);
              stars(q.x, q.y - q.tall, 1);
              add.cry('OUCH!', 'AUĆ!', q.x, q.y - q.tall - 24, 20, RED, 0.7);
              ball.fly(X + s * 10 * kg, y + 1, 40 * kg, 0.75, 74 * kg);
              yield 0.75;
              this.keeper('look', s);
              yes('A HEADER!', 'GŁÓWKĄ! GOOOL!');
              ball.fly(X + s * 14 * kg, y - 3, 0, 0.4, 2);
              yield 1.9;
            } else if (kind === 2) {
              // he holds it. It does not hold him
              ball.fly(X, y + 4, 18 * kg, 0.4, 8 * kg);
              yield 0.4;
              this.keeper('away', s);
              ball.hide = true;
              play.noise('boing', X, { m: 0 });
              play.noise('whoo', X);
              play.noise('slide', X, { m: 0, in: 0.1 });
              add.cry('GOT IIIIIT!', 'MAAAAM!', X, y - 60 * kg, 26, BLUE, 1.1);
              for (const o of [q, mate]) if (o && has(o, this)) o.play(['point'], this.now + 0.2, 3.6, { way: X > o.x ? 1 : -1 });
              yield 0.95;
              play.noise('twinkle', X);
              play.sparks(X, stage.box.y0 + 70, 9, INKS[0], 60);
              yield 1.2;
              // it is a long way down, but he is well equipped
              play.noise('slide', X, { m: 1, rate: 0.5 });
              yield 2.5;
              play.noise('squeak', X, { m: 0, rate: 0.8 });
              ball.hide = false;
              ball.at(X + 12 * kg, y + 6);
              yield 0.6;
            } else {
              // off one post, and the other, and the first one again
              const l = [[-1, 30], [1, 40], [-1, 50], [1, 34]];
              let d = 0.42;
              for (let i = 0; i < 4; i++) {
                ball.fly(X + l[i][0] * 56 * kg, y + 2, l[i][1] * kg, d, 6 * kg);
                yield d;
                this.post = this.now;
                play.noise('boing', X, { m: i % 4 });
                play.note('marimba', X, 60, i * 2);
                d = 0.3;
              }
              ball.fly(X, y + 4, 47 * kg, 0.4, 26 * kg);
              yield 0.4;
              this.keeper('balance', s);
              ball.spin = 9;
              add.cry('OOOH!', 'OOOCH!', X, y - 96 * kg, 30, GOLD, 1.5);
              play.noise('drum', X, { m: 2 });
              play.noise('ratchet', X, { in: 0.1 });
              for (const o of [q, mate]) if (o && has(o, this)) o.play(['gasp'], this.now, 1.6, { way: X > o.x ? 1 : -1 });
              yield 1.7;
              ball.spin = 0;
              this.keeper('look', s);
              yes('OWN GOAL!', 'SAMOBÓJ!');
              ball.fly(X - s * 12 * kg, y - 3, 0, 0.45, 6 * kg);
              yield 1.7;
            }
            this.keeper('');
          },
          run(t, dt) {
            for (const q of this.team || []) if (has(q, this) && q.lane) q.y += (q.lane - q.y) * (1 - exp(-dt / 0.22));
            if (!this.there && this.each(0.3, 'steps')) this.noise('step', { v: 0.4 });
          },
          draw(g, art, t) {
            const { k, keep } = this,
              u = t - keep.t,
              going = !this.there || this.off,
              j = going ? 9 * k + 2 * k * abs(sin(t * 9)) : 0,
              p = t - (this.post || -9),
              set = this.set ? jelly(t - this.set, 18, 5) : 0;
            QH.shadow(g, this.x - 58 * k, this.y, 10 * k, 0.5, stage.dawn);
            QH.shadow(g, this.x + 58 * k, this.y, 10 * k, 0.5, stage.dawn);
            this.lift = j;
            const goal = () => art.draw('goal', this.x, this.y - j, { sx: k * (1 + 0.05 * jelly(p, 24, 5)), sy: k * (1 - 0.1 * set), rot: going ? 0.06 * sin(t * 4.5) : 0.02 * jelly(p, 30, 5) });
            // the keeper
            let x = 0,
              z = 0,
              rot = 0,
              pic = 'penguin-walk-' + (floor(t * 8) & 3),
              s = 1,
              q = 0;
            const { act } = keep;
            if (going) x = 0;
            else if (act === 'dive') {
              const e = ease(seg(u, 0.05, 0.45)),
                back = ease(seg(u, 1.5, 1.8));
              x = keep.s * 40 * e * (1 - back);
              z = 24 * hill(seg(u, 0.05, 0.5));
              rot = keep.s * 1.5 * e * (1 - back);
              s = keep.s;
              pic = 'penguin-flap-' + (floor(t * 12) & 1);
              if (u > 0.5 && back === 0) z = 5;
            } else if (act === 'belly') {
              pic = 'penguin-flap-0';
              q = 0.45 * jelly(u, 19, 4);
            } else if (act === 'look') {
              pic = 'penguin-bow';
              s = u % 0.7 < 0.35 ? 1 : -1;
            } else if (act === 'balance') {
              x = 5 * sin(t * 7);
              rot = 0.09 * sin(t * 7);
              pic = 'penguin-flap-' + (floor(t * 6) & 1);
            } else if (act === 'away') {
              const down = seg(u, 2.0, 4.5);
              pic = 'penguin-flap-' + (floor(t * 11) & 1);
              if (u < 1) {
                z = 620 * u * u;
                rot = keep.s * u * 11;
              } else {
                z = 520 * (1 - down);
                x = 22 * sin(down * 9) * (1 - down);
                rot = 0.16 * cos(down * 9) * (1 - down);
                if (u > 1.9 && down < 1) art.draw('parasol', this.x + (x + 9) * k, this.y - (z + 24) * k, { sx: k * 0.95, sy: k * 0.95, rot });
              }
              if (z * k > this.y - stage.box.y0 + 60) pic = null;
            } else {
              // ready for anything
              x = 15 * sin(t * 2.7);
              s = cos(t * 2.7) > 0 ? 1 : -1;
              if (t % 2.2 < 0.5) (pic = 'penguin-flap-' + (floor(t * 10) & 1)), (z = 6 * hill((t % 2.2) / 0.5));
            }
            if (!going) goal();
            if (pic) {
              QH.shadow(g, this.x + x * k, this.y + 2, 14 * k, 0.5 * clamp(1 - z / 90, 0.15, 1), stage.dawn);
              art.draw(pic, this.x + x * k, this.y + 2 - z * k, { sx: (going ? way : s) * k * (1 + q), sy: k * (1 - q), rot });
            }
            if (going) goal();
          },
          over(x, y) {
            return abs(x - this.x) < 66 * this.k && y < this.y + 8 && y > this.y - 70 * this.k;
          },
          tap(t, x, y) {
            this.hit = this.post = t;
            play.sparks(x, y, 6, INKS[3], 60);
            this.noise('squeak', { m: this.n++ % 4, rate: 0.8 });
            if (this.there && !this.off && this.shots < 3) this.shots++;
            else this.noise('boing', { m: 2, v: 0.5 });
          },
          close() {
            if (this.ball) this.ball.done = true;
          }
        });
        let ball = null;
        // The ball: where it lies, how high it is, and where it is going.
        const shot = (x, y) =>
          enter({
            kind: 'shot',
            x: x + way * 200 * b,
            y,
            z: 0,
            a: 0,
            spin: 0,
            f: null,
            get rests() {
              return !this.f;
            },
            at(X, Y) {
              Object.assign(this, { x: X, y: Y, z: 0, f: null });
            },
            fly(x1, y1, z1, d, h) {
              this.f = { x0: this.x, y0: this.y, z0: this.z, x1, y1, z1, d, h, t: play.clock() };
            },
            roll(x1, y1) {
              this.fly(x1, y1, 0, clamp(hypot(x1 - this.x, y1 - this.y) / (330 * b), 0.2, 0.8), 0);
            },
            step(t, dt) {
              const { f } = this;
              if (f) {
                const u = clamp((t - f.t) / f.d, 0, 1),
                  x0 = this.x;
                this.x = lerp(f.x0, f.x1, u);
                this.y = lerp(f.y0, f.y1, u);
                this.z = lerp(f.z0, f.z1, u) + 4 * f.h * u * (1 - u);
                this.a += (this.x - x0) / 11 + dt * 6 * (f.h > 0 ? 1 : 0);
                if (u >= 1) this.f = null;
              }
              this.a += this.spin * dt;
              return !this.done && street.actors.includes(me);
            },
            draw(g, art) {
              if (this.hide) return;
              // (the further away, the smaller)
              const s = 1.45 * b * clamp(1 - (GY() + 110 - this.y) * 0.0027, 0.7, 1);
              QH.shadow(g, this.x, this.y, 10 * s, 0.5 * clamp(1 - this.z / 200, 0.2, 1), stage.dawn);
              art.draw('toy-ball', this.x, this.y - this.z - 7.5 * s, { rot: this.a, sx: s, sy: s });
            }
          });
        enter(me);
        return 24;
      }
    };

    /* ---------- a snowball that collects neighbours ---------- */

    E.bigball = {
      need: ['bigball', 'puff-0', 'lump-0'],
      go() {
        const way = side(),
          b = big(),
          R = 46;
        enter(
          new Machine({
            kind: 'bigball',
            way,
            y: GY() + 72,
            size: 1,
            front: 40,
            rear: 90,
            v: 210 * b,
            want: 205 * b,
            s: 0.3 * b,
            a: 0,
            z: 0,
            vz: 0,
            stuck: [],
            get r() {
              return R * this.s;
            },
            run(t, dt, d) {
              this.s = min(1.5 * b, 0.3 * b + (1.2 * b * this.went) / (W() * 0.72));
              this.a += (way * d) / this.r;
              if (this.z > 0 || this.vz > 0) {
                this.vz -= 900 * dt;
                this.z += this.vz * dt;
                if (this.z <= 0) {
                  this.z = this.vz = 0;
                  this.hit = t;
                  this.noise('whump', { v: 0.7 });
                  play.shake(3);
                  street.crumbs(this.x, this.y, t, 18, 70, 160);
                }
              }
              if (this.each(1.5, 'roll')) this.noise('rolling', { v: 0.5, rate: clamp(1.5 - this.s * 0.4, 0.7, 1.4) });
              if (this.each(0.09, 'crumbs') && !this.z) street.crumbs(this.x - way * this.r * 0.5, this.y, t, 2, 40, 70);
              if (this.went > 260 * b && !this.told) (this.told = true), play.tell('bigball', 7, 0);
              if (this.z < 20) {
                const near = (x) => (x - this.x) * way < this.r * 0.8 && (x - this.x) * way > -this.r * 0.2;
                for (const q of street.kids)
                  if (near(q.x) && take(q, this)) {
                    q.hide = true;
                    this.catch(t, { q });
                    play.noise('whoo', q.x, { v: 0.8, rate: young(q) ? 1.25 : 1.1 });
                  }
                for (const c of commuters())
                  if (c.phase === 'go' && !c.hide && near(c.x)) {
                    c.hide = true;
                    c.held = this;
                    this.catch(t, { c });
                    play.noise('gasp', c.x);
                  }
                const o = add.day.osgood;
                if (o && !o.hide && !o.gone && o.mode === 'sweep' && near(o.x) && !add.day.eve) {
                  o.hide = true;
                  this.catch(t, { o });
                  play.noise('gasp', o.x);
                  add.cry('MY SNOW!', 'MÓJ ŚNIEG!', o.x, this.y - 150 * b, 22, RED, 1.2);
                }
                for (const y of street.actors)
                  if (y.kind === 'toy' && !y.with && !y.eaten && near(y.x)) {
                    y.eaten = true;
                    this.catch(t, { toy: y.toy });
                  }
              }
              const L = play.L,
                end = way > 0 ? L.at.tree.x - this.r * 0.8 : W() * 0.1 + this.r * 0.5;
              if ((this.x - end) * way > 0) this.burst(t);
            },
            catch(t, o) {
              // in front, a little above the ground; from there it goes down, round and up again
              o.a = way * between(1.25, 1.5) - this.a;
              o.t = t;
              this.stuck.push(o);
              play.noise('pop', this.x, { m: this.stuck.length % 6 });
              play.noise('squish', this.x, { v: 0.6 });
              street.crumbs(this.x + way * this.r * 0.8, this.y - 20, t, 10, 60);
            },
            burst(t) {
              if (this.done) return;
              this.done = true;
              const { x } = this,
                y = this.y - this.r - this.z;
              this.noise('boom', { m: 2 });
              this.noise('whump');
              this.noise('poof', { in: 0.03 });
              play.shake(9);
              add.cry('KABOOM!', 'BUUUM!', x, y - 40, 42, RED, 1.5);
              play.puff(x, y, 18, 'front', 2.4);
              street.crumbs(x, y, t, 60, 190, 420);
              play.lumps(x, y - 30, 8, 60, this.y);
              if (way > 0) add.tree.gust(t);
              for (const w of stage.order) w.lag += 5 * side();
              const n = this.stuck.length;
              this.stuck.forEach((o, i) => {
                const to = clamp(x + (i - (n - 1) / 2) * 62 * b + between(-10, 10), 40, W() - 40),
                  from = this.x + sin(o.a + this.a) * this.r * 0.7,
                  z = max(20, this.r + cos(o.a + this.a) * this.r * 0.8 + this.z);
                if (o.q && has(o.q, this)) {
                  const { q } = o;
                  // from here on a story of its own looks after her
                  give(q, this);
                  scene({
                    *story() {
                      if (!take(q, this)) return;
                      Object.assign(q, { x: from, goal: from, lift: z });
                      q.play(['gasp'], this.now, 1);
                      fling(q, this, to, GY() + 84, 70 * b, 0.75, { spin: way * PI * 2 });
                      yield 0.76;
                      q.lift = 0;
                      tumble(q, this.now, 2.2);
                      yield 2.1;
                      q.play(['laugh'], this.now, 1);
                      giggle(q);
                      yield 0.9;
                    }
                  });
                } else if (o.c && o.c.held === this) {
                  const { c } = o;
                  c.held = null;
                  c.hide = false;
                  c.x = to;
                  c.leapt = { t, d: 0.8, h: 90 };
                  c.slid = { t, d: 1.5, n: 2 };
                  c.halt = t + 2.2;
                  c.smile = t + 3;
                  play.in(0.85, () => stars(c.x, c.y - 96 * c.k, 1.4));
                } else if (o.o) {
                  Object.assign(o.o, { hide: false, x: to });
                  play.in(0.05, () => o.o.shaken && o.o.shaken(play.clock()));
                } else if (o.toy) add.toy(o.toy, from, y, t, { y: GY() + between(56, 92), vx: between(-160, 160), vy: -between(120, 240) });
              });
              // there is always something nice in the middle
              for (let i = 0; i < 2; i++) add.toy(pick(add.TOYS.filter((q) => !add.TOY[q].fly)), x, y, t, { y: GY() + between(58, 90), vx: between(-120, 120), vy: -between(160, 260) });
              street.kids.forEach((q, i) => giggle(q, 1 + i * 0.3));
            },
            close() {
              const o = this.stuck.find((s) => s.o);
              if (o) o.o.hide = false;
            },
            draw(g, art, t) {
              const { s, r } = this,
                Y = this.y - r - this.z,
                w = 0.12 * jelly(t - this.hit, 17, 5);
              QH.shadow(g, this.x, this.y, r * 0.95, 0.65 * clamp(1 - this.z / 200, 0.3, 1), stage.dawn);
              // they stick out all round, and are rather flat for as long as they are underneath
              for (const o of this.stuck) {
                const a = o.a + this.a,
                  f = 1 - 0.8 * max(0, -cos(a)) ** 1.6,
                  p = o.c;
                g.push();
                g.move(this.x, Y);
                g.turn(a);
                g.move(0, -r * 0.86);
                g.scale(1, f * over(min(1, (t - o.t) * 5)));
                if (o.q) {
                  g.dye(o.q.dress[0], o.q.dress[1]);
                  art.draw(o.q.name + (floor(t * 5 + o.a) & 1 ? '-gasp' : '-cheer-1'), 0, 0, { sx: way * b, sy: b });
                  g.dye();
                } else if (p) {
                  const k = p.k * 0.86;
                  g.scale(k, k);
                  g.move(-p.role.mid, -p.role.ground);
                  art.draw(p.id + ':mini-wow', 0, 0) || art.draw(p.id + ':mini-rest', 0, 0);
                } else if (o.o) art.draw('osgood-cheer', 0, 0, { sx: 1.1 * b, sy: 1.1 * b });
                else {
                  const T = add.TOY[o.toy];
                  add.treat.kit.draw(art, o.toy, 0, 4, t, { size: 1.2 * b, on: true, frame: 0 });
                  void T;
                }
                g.pop();
              }
              art.draw('bigball', this.x, Y, { rot: this.a, sx: s * (1 + w), sy: s * (1 - w) });
            },
            over(x, y) {
              return hypot(x - this.x, y - this.y + this.r + this.z) < this.r + 16 * b;
            },
            tap(t, x, y) {
              play.sparks(x, y, 7, INKS[2], 70);
              if (++this.n >= 3) return this.burst(t);
              this.vz = 330 * b;
              this.z += 1;
              this.want *= 1.12;
              this.noise('boing', { m: this.n });
              for (const o of this.stuck) if (o.q) giggle(o.q, random() * 0.3);
            }
          })
        );
        return 11;
      }
    };

    /* ---------- a duck who has the right of way ---------- */

    E.ducks = {
      need: ['duck-walk-0', 'duckling-walk-0', 'duckling-slip'],
      go() {
        const way = side(),
          b = big(),
          kd = 1.6 * b,
          ks = 1.75 * b,
          N = 5;
        const quack = (x, y, s, m) => {
          play.noise('quack', x, { rate: m, v: 0.8 });
          add.cry('QUACK', 'KWA', x, y, s, GOLD, 0.7);
        };
        enter(
          new Machine({
            kind: 'ducks',
            way,
            y: GY() + 72,
            size: 1,
            front: 40,
            rear: 330,
            v: 74 * b,
            want: 74 * b,
            lazy: 0.25,
            // the small ones, and how far behind her
            l: Array.from({ length: N }, (_, i) => ({ i, x: 0, dx: 0, dy: 0, ph: random(), hop: -9, back: 0, gap: (38 + i * 21) * b })),
            team: [],
            wave: -9,
            wild: -9,
            jig: -99,
            slipAt: W() * between(0.3, 0.6),
            slip: null,
            *story() {
              yield 0.2;
              quack(this.x + way * 60, this.y - 66 * b, 18, 1);
              yield [() => (this.x - W() * (way > 0 ? 0.08 : 0.92)) * way > 0, 12];
              play.tell('ducks', 7, 0);
              this.noise('whistle', { v: 0.5 });
            },
            run(t, dt, d) {
              const u = t - this.wild,
                dancing = t - this.jig < 8 * BEAT;
              this.want = dancing || u < 1.9 ? 0 : 74 * b;
              const walked = d / b;
              this.ph = (this.ph || 0) + walked / (9.7 * 1.6);
              for (const q of this.l) {
                // a day out can be too much for the last one
                if (q.i === N - 1 && !this.slip && (this.x - way * q.gap - this.slipAt) * way > 0) {
                  this.slip = { t, x: this.x - way * q.gap };
                  play.noise('slip', q.x, { m: 0, rate: 1.4 });
                  play.noise('squeak', q.x, { m: 2, in: 0.5 });
                  play.in(1.3, () => add.cry('WAIT FOR ME!', 'CZEKAJCIEEE!', this.slip.x, this.y - 44 * b, 17, WHITE, 1.4));
                }
                const wild = u < 1.9 ? hill(seg(u, 0, 1.9)) : 0,
                  was = q.x;
                let x = this.x - way * q.gap + q.dx * wild,
                  y = this.y + (q.i % 2 ? 3 : -2) + q.dy * wild;
                if (q.i === N - 1 && this.slip) {
                  // he sits down, slides a little, and then he has to hurry
                  const s = t - this.slip.t;
                  if (s < 1.9) x = this.slip.x + way * 26 * b * (1 - exp(-s * 3));
                  else {
                    const left = (x - q.x) * way;
                    if (left > 4 && !q.caught) x = q.x + way * min(left, 200 * b * dt);
                    else q.caught = true;
                  }
                }
                q.sits = q.i === N - 1 && this.slip && t - this.slip.t < 1.9;
                q.x = x;
                q.y = y;
                q.dir = abs(x - was) > 0.05 ? (x > was ? 1 : -1) : q.dir || way;
                q.ph += min(abs(x - was) / (4.3 * ks), dt * 4);
              }
              // Everybody else waits.
              const tail = this.x - way * (this.team.length ? 210 : 150) * b;
              for (const c of commuters()) {
                if (c.phase !== 'go' || c.hide || t < c.halt - 0.3) continue;
                const z = (c.x - this.x) * way;
                if (z < 230 * b && (c.x - tail) * way > 0 && this.x > 0 && this.x < W()) {
                  c.halt = t + 0.4;
                  if (!c.honked) (c.honked = true), c.noise('bikebell', floor(random() * 2), 0.6), (c.smile = t + 3);
                }
              }
              // and whoever has nothing to do goes along behind
              const over_ = (this.x - W() * (way > 0 ? 0.9 : 0.1)) * way > 0;
              for (const q of street.kids) {
                if (!over_ && free(q) && (this.x - q.x) * way > 150 * b && (this.x - q.x) * way < 330 * b && take(q, this)) {
                  this.team.push(q);
                  giggle(q);
                }
              }
              this.team = this.team.filter((q, i) => {
                if (!has(q, this)) return false;
                if (over_) {
                  give(q, this);
                  q.play(['wave-0', 'wave-1'], t, 1.8, { fps: 5, way });
                  return false;
                }
                const x = this.x - way * (164 + i * 44) * b,
                  left = (x - q.x) * way;
                q.wait = 0;
                q.act = dancing ? q.act : null;
                if (left > 2 && !dancing) {
                  q.goal = x;
                  q.pace = left > 30 ? 190 * b : 86 * b;
                } else q.goal = q.x;
                // they know how it is done
                q.tilt = 0.15 * sin(t * 9 + i * 2) * (dancing ? 0 : 1);
                q.y += (this.y + 2 + i - q.y) * (1 - exp(-dt / 0.3));
                return true;
              });
              if (this.each(2.6, 'kwa') && t - this.wave > 2.5) quack(this.x, this.y - 58 * b, 13, 1 + 0.1 * random());
            },
            draw(g, art, t) {
              const beat = (t - this.jig) / BEAT,
                dancing = beat < 8,
                hopOf = (i) => {
                  const w = t - this.wave - i * 0.17;
                  return (w > 0 && w < 0.45 ? 20 * b * hill(w / 0.45) : 0) + (dancing ? 9 * b * abs(sin(PI * beat + i * 0.5)) : 0);
                },
                spin = (i) => (dancing && beat > 3 && beat < 5 ? cos(PI * (beat - 3) * 2 + i * 0) : 1);
              const z = hopOf(0),
                flap = t - this.wild < 1.9 ? 0.12 * sin(t * 30) : 0;
              for (const q of this.l) {
                const h = hopOf(q.i + 1),
                  c = spin(q.i);
                QH.shadow(g, q.x, q.y, 7 * ks, 0.45 * clamp(1 - h / 60, 0.3, 1), stage.dawn);
                if (q.sits) {
                  const s = t - this.slip.t;
                  art.draw('duckling-slip', q.x, q.y, { sx: way * ks * (s < 0.9 ? cos(s * 14) : 1), sy: ks, rot: 0.3 * jelly(s, 12, 2) });
                } else art.draw('duckling-walk-' + (floor(q.ph * 4) & 3), q.x, q.y - h, { sx: q.dir * ks * (abs(c) < 0.15 ? 0.15 : c), sy: ks, rot: dancing ? 0.2 * sin(PI * beat) : 0.07 * sin(q.ph * 6.3) });
              }
              QH.shadow(g, this.x, this.y, 13 * kd, 0.5 * clamp(1 - z / 60, 0.3, 1), stage.dawn);
              const c = spin(0);
              art.draw('duck-walk-' + (floor(this.ph * 4) & 3), this.x, this.y - z, { sx: way * kd * (abs(c) < 0.15 ? 0.15 : c) * (1 + flap), sy: kd * (1 - flap), rot: dancing ? 0.16 * sin(PI * beat) : 0.05 * sin(this.ph * 6.3) });
            },
            over(x, y) {
              if (hypot(x - this.x, (y - this.y + 20 * b) * 0.8) < 34 * b) return true;
              return this.l.some((q) => abs(x - q.x) < 15 * b && y < q.y + 6 && y > q.y - 34 * b);
            },
            tap(t, x, y) {
              play.sparks(x, y, 5, INKS[0], 50);
              const n = this.n++ % 3;
              if (n === 0) {
                this.wave = t;
                play.tell('kwa', 5, 15);
                quack(this.x, this.y - 66 * b, 23, 0.9);
                this.l.forEach((q, i) => play.in((i + 1) * 0.17, () => quack(q.x, q.y - (40 + 6 * (i & 1)) * b, 13, 1.35 + i * 0.09)));
                this.team.forEach((q, i) =>
                  play.in((N + 1 + i) * 0.17, (T) => {
                    add.cry('QUACK!', 'KWA!', q.x, q.y - q.tall - 20, 22, PINK, 0.9);
                    play.noise('hey', q.x, { v: 0.7, rate: 1.2 });
                    q.hit = T;
                  })
                );
              } else if (n === 1) {
                this.wild = t;
                this.noise('patter');
                this.noise('flap', { m: 1 });
                this.l.forEach((q, i) => {
                  q.dx = between(50, 130) * b * (i % 2 ? 1 : -1);
                  q.dy = between(-24, 34);
                  play.noise('chirp', q.x, { m: i & 1, in: i * 0.12, rate: 1.2 });
                });
                play.in(1, () => quack(this.x, this.y - 66 * b, 24, 0.8));
              } else {
                this.jig = t;
                for (let i = 0; i < 8; i++) play.note('toot', this.x, 48, [0, 2, 4, 2, 5, 4, 2, 0][i], { in: i * BEAT, v: 0.6 });
                for (let i = 0; i < 8; i++) this.noise('drum', { m: i & 1, in: i * BEAT, v: 0.5 });
                for (const q of this.team) q.play(['dance-0', 'dance-1', 'dance-2', 'dance-3'], t, 8 * BEAT, { beats: 0.5 });
                play.notes(this.x, this.y - 60 * b, 5);
              }
            }
          })
        );
        return 20;
      }
    };

    /* ---------- upstairs against downstairs ---------- */

    E.war = {
      need: ['splat-0', 'puff-0'],
      ok: () => add.day.homes().length > 3 && street.kids.some(free),
      go() {
        const D = add.day,
          b = big(),
          D0 = 11;
        play.tell('war', 7, 0);
        play.noise('whistle', W() / 2);
        play.noise('march', W() / 2, { in: 0.3, v: 0.5 });
        const up = D.homes()
          .sort(() => random() - 0.5)
          .slice(0, 7);
        const t0 = play.clock(),
          skits = new Map(up.map((id) => [id, D.act(id, 'am-war', t0)]));
        scene({
          kind: 'war',
          *story() {
            for (const q of street.kids) if (free(q)) q.play(['cheer-0', 'cheer-1'], this.now, 1, { fps: 6 });
            yield 0.7;
            let n = 0;
            while (this.now < t0 + D0) {
              const t = this.now,
                id = pick(up),
                w = stage.windows[id],
                f = skits.get(id),
                x0 = w.q.x + 84,
                y0 = w.q.y + 74;
              if (f && w.fun === f) {
                // down it comes
                const l = street.kids.filter((q) => !q.home && !q.gone && !q.hide),
                  q = pick(l),
                  hit = q && random() < 0.55,
                  x = q ? q.x + (hit ? 0 : side() * between(34, 80)) : W() / 2,
                  y = q ? (hit ? q.y - q.tall * 0.8 - q.lift : q.y + between(-4, 14)) : GY() + 60;
                play.noise('whoosh', x0, { v: 0.6 });
                street.lob([x0, y0], [x, y], t, t + 0.55, (T) => {
                  play.noise('splat', x, { v: 0.8 });
                  street.crumbs(x, y, T, 12, 60);
                  if (!hit) return street.dent(x, y, 8, T);
                  q.hit = T;
                  if (!q.busy) q.play(['hit'], T, 0.45);
                  giggle(q, 0.15, 0.6);
                });
              }
              yield 0.24;
              const k = pick(street.kids.filter((q) => free(q) && play.clock() - q.thrown > 0.4 && !(q.act && q.act.poses[0] === 'hit'))),
                aim = pick(up);
              if (k) {
                const v = stage.windows[aim],
                  face = stage.art.pt(aim + ':cut-rest', 'face') || [84, 50],
                  x = v.q.x + face[0],
                  y = v.q.y + face[1],
                  T = play.clock() + street.flight(k, x, y);
                street.throwAt(k, x, y, play.clock(), T, (u) => {
                  play.noise('splat', x);
                  street.crumbs(x, y, u, 10, 60);
                  const g = skits.get(aim);
                  if (g && v.fun === g) g.got = u;
                  v.lag += 4;
                  play.noise(pick(['gasp', 'giggle']), x, { m: 2 + floor(random() * 2), v: 0.6 });
                });
                play.noise('whoosh', k.x, { v: 0.7 });
              }
              yield 0.3 - 0.012 * min(12, n++);
            }
            // and then all of them at once
            const [p, q] = street.kids,
              x = (p.x + q.x) / 2;
            play.noise('slide', x, { m: 0 });
            up.forEach((id, i) => {
              const { q: c } = stage.windows[id];
              street.lob([c.x + 84, c.y + 74], [x + (i - 3) * 13 * b, GY() + 40], this.now + i * 0.03, this.now + 0.8, (T) => street.crumbs(x, GY() + 40, T, 12, 90, 200));
              street.balls[street.balls.length - 1].r = 2;
            });
            yield 0.8;
            play.noise('whump', x);
            play.shake(6);
            play.puff(x, GY() + 30, 14, 'front', 2);
            play.lumps(x, GY() - 20, 6, 50, GY() + 60);
            for (const o of street.kids) if (free(o)) add.bonk(o, this.now);
            add.cry('A DRAW!', 'REMIS!', x, GY() - 90 * b, 32, GOLD, 1.8);
            play.noise('tada', x, { in: 0.3 });
            play.say('draw', 6);
            yield 0.5;
          }
        });
        return 13;
      }
    };

    /* ---------- the 24 ---------- */

    // Where the middles of its windows and doors are.
    const SEATS = [-136.5, -97.5, -58.5, -19.5, 19.5, 58.5, 97.5, 136.5];
    const ZOO = [
      { pic: ['penguin-walk-0', 'penguin-flap-0'], s: 1.25, y: -47 },
      { pic: ['rabbit-up', 'rabbit-wave'], s: 1.35, y: -52 },
      { pic: ['toy-teddy-0', 'toy-teddy-1'], s: 1.7, y: -54 },
      { pic: ['hedgehog-peek', 'hedgehog-peek'], s: 1.3, y: -56 },
      { pic: ['duck-walk-0', 'duck-walk-2'], s: 1.45, y: -52 },
      { pic: ['snowman-head-smile', 'snowman-head-happy'], s: 0.95, y: -58 }
    ];
    // Somebody comes through the air, head over heels: from, to (their middle), and then what?
    function vault(id, from, to, d, s0, s1, then) {
      const t0 = play.clock(),
        spin = side() * PI * 2;
      play.noise('boing', from[0], { m: floor(random() * 4), v: 0.5 });
      play.noise('whizz', from[0], { v: 0.35 });
      play.soar({
        kind: 'vault',
        step(t) {
          if (t - t0 < d) return true;
          if (then) then(t);
          return false;
        },
        draw(g, art, t) {
          const u = clamp((t - t0) / d, 0, 1),
            n = art.has(id + ':mini-wow', 2) ? id + ':mini-wow' : id + ':mini-rest',
            p = art.at[n];
          if (!p) return;
          const mx = p[5] + p[3] / p[7] / 2,
            my = p[6] + p[4] / p[7] / 2,
            s = lerp(s0, s1, u);
          g.push();
          g.move(lerp(from[0], to[0], u), lerp(from[1], to[1], u) - 4 * (60 + 0.16 * abs(from[1] - to[1])) * u * (1 - u));
          g.turn(spin * ease(u));
          g.scale(s, s);
          g.move(-mx, -my);
          art.draw(n, 0, 0);
          g.pop();
        }
      });
    }
    const middle = (id) => {
      const p = stage.art.at[id + ':mini-rest'],
        { q } = stage.windows[id];
      return p ? [q.x + p[5] + p[3] / p[7] / 2, q.y + p[6] + p[4] / p[7] / 2] : [q.x + 84, q.y + 70];
    };
    class Tram extends Machine {
      constructor(o) {
        super({ kind: 'tram', way: 1, y: GY() + 50, size: 1.2, high: 130, front: 178, rear: 178, brake: 2.4, cruise: 520 * big(), who: SEATS.map(() => null), jig: -99, duck: -99, jolt: -9, ...o });
      }
      seat(i) {
        return this.at(SEATS[i], -62);
      }
      run(t) {
        if (this.v > 60 && this.each(1.35, 'hum')) this.noise('tram', { v: 0.5 });
        const b = stage.box;
        this.rails = clamp((this.rails || 0) + 0.03, 0, 1);
        void b;
        void t;
      }
      // Somebody gets off, straight into their own room.
      off(i, id, then) {
        this.who[i] = null;
        this.jolt = play.clock();
        vault(id, this.seat(i), middle(id), 0.75, 0.9 * this.k, 1, (t) => {
          play.noise('pop', middle(id)[0], { m: i % 6, v: 0.7 });
          if (then) then(t);
        });
      }
      // One of you gets off again.
      drop(n) {
        const { q } = this.who[n];
        this.who[n] = null;
        if (!has(q, this)) return;
        q.hide = false;
        q.x = q.goal = this.at(SEATS[n], 0)[0];
        q.y = this.y + 1;
        q.lift = 14 * this.k;
        q.play(['cheer-1'], play.clock(), 0.6);
        fling(q, this, q.x, GY() + 66, 26 * big(), 0.45, { then: () => (give(q, this), add.cheer(q), giggle(q)) });
      }
      // There is another one behind it.
      hurry(t) {
        const b = stage.box,
          seen = this.x > max(b.x0, 0) && this.x < min(b.x1, W());
        this.who.forEach((p, n) => p && p.q && seen && this.drop(n));
        this.tale = this.stopAt = null;
        this.last = true;
        this.lazy = 0.3;
        this.want = 900 * big();
        this.noise('trambell', { m: 1 });
        // (whoever waited for it has to wait no longer)
        const l = street.kids.filter((q) => has(q, this) && !airs.some((a) => a.k === q));
        for (const q of l) {
          if (q.hide) q.x = clamp(this.x, min(b.x0, 0) - 40, max(b.x1, W()) + 40);
          give(q, this);
        }
        void t;
      }
      draw(g, art, t) {
        const { k } = this,
          u = (t - this.jig) / BEAT,
          jig = u < 8,
          hide = t - this.duck;
        this.lift = 1.2 * abs(sin(this.went * 0.06)) * min(1, this.v / 80) + (jig ? 8 * k * abs(sin(PI * u)) : 0);
        this.rot = jig ? 0.035 * sin(PI * u) : 0.012 * jelly(t - this.jolt, 14, 3);
        const b = stage.box;
        // (one never sees the rails when it is not there)
        for (const y of [this.y - 3, this.y + 3]) g.line(b.x0 - 20, y, b.x1 + 20, y, 1.6, [0.42, 0.47, 0.62], 0.55 * (this.rails || 0), 0);
        QH.shadow(g, this.x, this.y, 178 * k, 0.65, stage.dawn);
        const o = { sx: k, sy: k, rot: this.rot },
          Y = this.y - this.lift;
        art.draw('tram-back', this.x, Y, o);
        this.who.forEach((p, i) => {
          if (!p) return;
          // now and then all of them are gone
          const down = hide > 0 && hide < 2 ? 44 * k * ease(seg(hide, i * 0.04, 0.2 + i * 0.04)) * (1 - over(seg(hide, 1.5 + i * 0.05, 1.7 + i * 0.05))) : 0,
            [x, y] = this.at(SEATS[i], -76),
            j = 2 * k * abs(sin(t * 2.3 + i * 1.9)) + (p.t ? 8 * k * jelly(t - p.t, 12, 4) : 0);
          if (p.q) {
            g.dye(p.q.dress[0], p.q.dress[1]);
            const [fx, fy] = this.at(SEATS[i], -14);
            art.draw(p.q.name + '-' + (floor(t * 5 + i) & 1 ? 'wave-1' : 'wave-0'), fx, fy + down - j * 0.5, { sx: big(), sy: big() });
            g.dye();
          } else if (p.pic) {
            const [fx, fy] = this.at(SEATS[i], p.y + 14);
            art.draw(p.pic[t % 3.1 < 0.6 + i * 0.1 ? 1 : 0], fx, fy + down - j, { sx: p.s * k * 0.95, sy: p.s * k * 0.95 });
          } else {
            const n = p.id + (floor(t * 0.6 + i * 0.37) % 3 ? ':mini-rest' : ':mini-glad'),
              m = art.has(n, 2) ? n : p.id + ':mini-rest',
              f = (art.info(p.id + ':cut-rest').pts || {}).face || art.pt(p.id + ':cut-rest', 'face') || [84, 50, 11],
              s = (0.92 * k * 11) / clamp(f[2] || 11, 9, 13);
            g.push();
            g.move(x, y + down - j);
            g.scale(s, s);
            g.move(-f[0], -f[1]);
            art.draw(m, 0, 0, { crop: [f[0] - 21, -99, f[0] + 21, f[1] + 62] });
            g.pop();
          }
        });
        art.draw('tram-front', this.x, Y, o);
      }
      tap(t, x, y) {
        play.sparks(x, y, 6, INKS[0], 60);
        this.jolt = t;
        const n = this.n++ % 3;
        this.noise('trambell', { m: n & 1 });
        if (n === 0) {
          add.cry('DING DING!', 'DZYŃ, DZYŃ!', this.x, this.y - 150 * this.k, 26, GOLD, 1.2);
          for (const p of this.who) if (p) p.t = t + random() * 0.2;
        } else if (n === 1) {
          this.duck = t;
          this.noise('gasp', { in: 0.05 });
          this.noise('giggle', { m: 2, in: 0.9 });
          add.cry('TICKETS, PLEASE!', 'BILETY DO KONTROLI!', this.x, this.y - 150 * this.k, 21, RED, 1.6);
        } else {
          this.jig = t;
          for (let i = 0; i < 8; i++) play.note('toot', this.x, 43, [0, 4, 2, 4, 0, 4, 2, 4][i], { in: i * BEAT, v: 0.6 });
          play.notes(this.x, this.y - 130 * this.k, 5);
          for (const q of street.kids) add.dance(q, 8);
        }
      }
    }

    E.tram = {
      need: ['tram-front', 'tram-back'],
      ok: () => !street.actors.some((o) => o.kind === 'tram'),
      go() {
        const D = add.day,
          b = big(),
          order = stage.L.order,
          outs = order.filter((id) => id !== 'broom' && D.flat[id].where === 'out' && !D.flat[id].busy).sort(() => random() - 0.5),
          zoo = ZOO.filter((z) => stage.art.has(z.pic[0], 3)).sort(() => random() - 0.5);
        // who is in it: animals, and whoever wants to get off here
        const off = outs.slice(0, 3),
          who = SEATS.map(() => null),
          seats = [0, 2, 3, 4, 5, 7].sort(() => random() - 0.5);
        for (const id of off) {
          D.flat[id].where = 'riding';
          who[seats.pop()] = { id };
        }
        while (seats.length > 1 && zoo.length) who[seats.pop()] = zoo.pop();
        enter(
          new Tram({
            who,
            *story() {
              this.noise('trambell', { m: 0 });
              this.noise('trambell', { m: 1, in: 1.3 });
              const X = clamp(W() * 0.5, 182 * this.k * 0.5, W());
              this.stopAt = X;
              yield [() => this.there, 14];
              this.noise('pfft');
              play.tell('tram', 7, 0);
              yield 0.35;
              for (let i = 0; i < 8; i++) {
                const p = this.who[i];
                if (!p || !p.id || !off.includes(p.id)) continue;
                this.off(i, p.id, () => D.flat[p.id].where === 'riding' && D.home(p.id, 'am-hop'));
                yield 0.45;
              }
              // the other way round: from the window into the tram
              const homes = D.homes().filter((id) => !off.includes(id) && play.clock() - D.flat[id].since > 6);
              for (const id of D.count('home') > 7 && !D.eve ? homes.slice(0, 2) : []) {
                const i = [1, 6, 0, 2, 3, 4, 5, 7].find((n) => !this.who[n] && n !== 1 && n !== 6);
                if (i === undefined) break;
                const w = stage.windows[id],
                  f = D.flat[id];
                f.where = 'riding';
                f.since = this.now;
                w.life = w.fun = null;
                vault(id, middle(id), this.seat(i), 0.75, 1, 0.9 * this.k, (t) => {
                  if (this.done) return D.gone(id);
                  this.who[i] = { id, t };
                  this.jolt = t;
                  play.noise('thud', this.x, { v: 0.5 });
                  D.gone(id);
                  D.at(t + between(2, 5), () => f.where === 'out' && !D.eve && D.live(id, 'secret'));
                });
                yield 0.5;
              }
              // once round the town, please
              const l = street.kids.filter((q) => take(q, this));
              this.team = l;
              l.forEach((q, i) => run(q, this.at(SEATS[(i ? 6 : 1)], 0)[0]));
              for (const [i, q] of l.entries()) {
                yield () => !has(q, this) || there(q);
                if (!has(q, this)) continue;
                q.play(['cheer-1'], this.now, 0.6);
                play.noise('hey', q.x, { v: 0.6 });
                fling(q, this, q.x, this.y + 1, 30 * b, 0.4, {
                  z1: 14 * this.k,
                  then: (t) => {
                    q.hide = true;
                    this.who[i ? 6 : 1] = { q, t };
                    this.jolt = t;
                  }
                });
              }
              yield 0.9;
              this.noise('trambell', { m: 1 });
              this.lazy = 1.1;
              this.want = 420 * b;
              if (!l.length) return void (this.last = true);
              yield [() => this.lap, 16];
              this.there = 0;
              this.stopAt = X;
              yield [() => this.there, 14];
              this.noise('pfft');
              yield 0.3;
              for (const n of [1, 6]) {
                if (!this.who[n] || !this.who[n].q) continue;
                this.drop(n);
                yield 0.3;
              }
              yield 0.7;
              crowd(['wave-0', 'wave-1'], this.now, 2, this.x + 400);
              this.noise('trambell', { m: 0 });
              this.last = true;
              this.want = 420 * b;
            },
            again() {
              // round the corner some of them have changed places
              for (const q of this.team || []) if (has(q, this)) q.x = q.goal = this.x;
              if (this.last || this.lap) return false;
              this.lap = 1;
              this.x = this.entry();
              const o = this.who,
                s = [0, 2, 3, 4, 5, 7],
                p = s.map((i) => o[i]);
              s.forEach((i, n) => (o[i] = p[(n + 2) % s.length]));
              return true;
            },
            close() {
              // (whoever is still in it has at least got away from here)
              for (const id of off) if (D.flat[id] && D.flat[id].where === 'riding') D.gone(id);
            }
          })
        );
        return 24;
      }
    };

    add.tram = {
      // In the evening it brings everybody home. Returns when the last of them is in.
      bring(t, ids) {
        const D = add.day,
          list = ids.filter((id) => id !== 'broom'),
          quick = (id, at) => D.at(at, () => D.flat[id].where !== 'home' && D.home(id, 'am-hop'));
        // those who have only just left turn round on the doorstep
        const late = [],
          walking = new Map(commuters().map((c) => [c.id, c]));
        for (const id of list) {
          const c = walking.get(id);
          if (c && !c.hide && c.phase === 'go') {
            c.back = false;
            D.at(t + 0.5 + random() * 2, () => {
              if (c.dead || D.flat[id].where === 'home') return;
              c.dead = c.hide = true;
              D.flat[id].where = 'riding';
              vault(id, [c.x, c.y - 48 * c.k], middle(id), 0.75, c.k, 1, () => D.home(id, 'am-hop'));
            });
          } else if (c) (c.dead = c.hide = true), quick(id, t + 0.3);
          else if (D.flat[id].where === 'leaving') quick(id, t + 0.2);
          else late.push(id);
        }
        for (const id of late) D.flat[id].where = 'riding';
        const art = stage.art;
        if (!art.has('tram-front', 1) || !art.has('tram-back', 1)) {
          late.forEach((id, i) => quick(id, t + 0.6 + i * 0.12));
          return t + 1.4 + late.length * 0.12 + 1.6;
        }
        // whoever was still under way in something else is brought back
        for (const o of street.actors) if (o.byday && o.kind !== 'tram' && o.want !== undefined && o.kind !== 'goal') (o.stopAt = null), (o.want = max(o.want, 420 * big())), (o.lazy = 0.6);
        const gap = min(0.2, 3 / max(1, late.length)),
          T = t + 3.5,
          before = street.actors.filter((o) => o.kind === 'tram');
        for (const o of before) o.hurry(t);
        // (never two on the same bit of rail)
        const from = before.reduce((x, o) => min(x, o.x - 400 * big()), QH.edge(stage, 1, 178 * 1.2 * big()));
        if (!late.length) {
          // everybody is at home. The animals have had a lovely day out all the same
          const zoo = ZOO.filter((z) => art.has(z.pic[0], 3)).sort(() => random() - 0.5);
          enter(
            new Tram({
              evening: true,
              x: from,
              who: SEATS.map((_, i) => (i === 1 || i === 6 ? null : zoo.pop() || null)),
              *story() {
                this.v = this.want = 430 * big();
                this.noise('trambell', { m: 0 });
                this.noise('trambell', { m: 1, in: 1.2 });
                yield 1;
                crowd(['wave-0', 'wave-1'], this.now, 2.4, W() / 2);
              }
            })
          );
          return t + 3.4;
        }
        enter(
          new Tram({
            evening: true,
            x: from,
            cruise: 640 * big(),
            brake: 3,
            who: SEATS.map((_, i) => (late[i] ? { id: late[i] } : null)),
            *story() {
              this.noise('trambell', { m: 0 });
              this.noise('trambell', { m: 1, in: 1.2 });
              this.stopAt = W() * 0.5;
              yield [() => this.there, 3.4];
              this.noise('pfft');
              crowd(['wave-0', 'wave-1'], this.now, 2.4, this.x);
              for (let i = 0; i < late.length; i++) {
                const id = late[i],
                  s = i % 8;
                this.off(s, id, () => D.flat[id].where === 'riding' && D.home(id, 'am-hop'));
                // and the next one moves up
                if (late[i + 8]) this.who[s] = { id: late[i + 8], t: this.now };
                yield gap;
              }
              yield 0.9;
              this.noise('trambell', { m: 1 });
              this.lazy = 0.9;
              this.want = 560 * big();
            }
          })
        );
        return T + late.length * gap + 2.2;
      }
    };

    /* ================= what is always there by day ================= */

    /* ---------- a place where the street is all ice ---------- */

    const puddle = play.stand({
      kind: 'puddle',
      on: 0,
      n: 0,
      hit: -9,
      get y() {
        // (below everybody who stands on it)
        return GY() + 56;
      },
      get k() {
        return 1.3 * big();
      },
      spot() {
        return play.L.wide ? [W() * 0.665, GY() + 88] : [W() * 0.74, GY() + 88];
      },
      step(t, dt) {
        const D = add.day;
        this.on = clamp(this.on + (D && D.on && D.calm ? dt * 2 : -dt * 2), 0, 1);
        if (this.on < 1) return;
        const [X, Y] = this.spot();
        for (const c of commuters()) {
          if (c.phase !== 'go' || c.hide || c.iced || abs(c.y - Y) > 20 || abs(c.x - X) > 22) continue;
          c.iced = true;
          if (random() < 0.4) continue;
          // that was not in the timetable
          c.slid = { t, d: 1.7, n: 2 + floor(random() * 2) };
          c.noise('slip', 0);
          c.noise('skate', 0, 0.6, 0.3);
          c.noise(pick(['gasp', 'whoo']), 0, 0.7);
          add.cry('WHOOPS!', pick(['OJOJOJ!', 'OJEEEJ!', 'UUUPS!']), c.x, c.y - 122 * c.k, 22, BLUE, 1.2);
          c.smile = t + 2.6;
        }
      },
      draw(g, art, t) {
        if (this.on <= 0) return;
        const [X, Y] = this.spot(),
          s = this.k * over(this.on);
        art.draw('ice', X, Y, { sx: s, sy: s * (1 + 0.05 * jelly(t - this.hit, 20, 5)) });
        const q = (t * 0.31) % 1;
        if (q < 0.25) QH.bits.draw(g, 'spark', X - 34 * s + 60 * s * ((floor(t * 0.31) * 0.618) % 1), Y - 3 * s, 20 * hill(q * 4), 20 * hill(q * 4), [1.6, 1.8, 2.2], 1, { rot: t, add: 1 });
      },
      over(x, y) {
        const [X, Y] = this.spot();
        return this.on > 0.9 && hypot((x - X) / 50, (y - Y) / 14) < this.k;
      },
      tap(t, x, y) {
        this.hit = t;
        play.noise('skate', x, { v: 0.6 });
        street.crumbs(x, y, t, 6, 40);
        const [X, Y] = this.spot(),
          b = big(),
          half = 42 * this.k,
          l = street.kids.filter(free).sort((p, q) => abs(p.x - X) - abs(q.x - X));
        const n = this.n++ % 4;
        play.tell('ice', 5, 60);
        if (n === 2 || !l.length) return this.penguin(t, X, Y);
        const pair = n === 3 && l.length > 1;
        scene({
          *story() {
            const team = (pair ? l : [l.find((q) => q !== puddle.last) || l[0]]).filter((q) => take(q, this));
            if (!team.length) return;
            puddle.last = team[0];
            this.team = team;
            const s = pair ? 1 : team[0].x < X ? 1 : -1;
            team.forEach((q, i) => {
              q.s = i ? -s : s;
              run(q, X - q.s * (half + 26 * b));
            });
            for (const q of team) yield () => !has(q, this) || there(q);
            const slide = (q, x1, d) => {
              q.play(['cheer-1'], this.now, d + 0.2, { way: q.s });
              play.noise('skate', q.x);
              play.noise('whoo', q.x, { v: 0.6, rate: young(q) ? 1.2 : 1.05 });
              this.go = this.go || [];
              this.go.push({ q, x0: q.x, x1, d, t: this.now });
            };
            if (pair) {
              // both at once, from both sides. It can only go wrong
              add.cry('LOOK OUT!', 'UWAGA!', X, Y - 120 * b, 22, RED, 0.9);
              for (const q of team) slide(q, X - q.s * 13 * b, 0.6);
              yield 0.6;
              play.noise('boing', X, { m: 3 });
              play.noise('whump', X, { v: 0.6 });
              add.cry('BONK!', 'BĘC!', X, Y - 104 * b, 30, GOLD, 1);
              this.go = [];
              for (const q of team) if (has(q, this)) (q.tilt = 0), q.play(['cheer-0'], this.now, 0.5, { way: q.s }), fling(q, this, X - q.s * 34 * b, Y, 22 * b, 0.35, { then: (T) => tumble(q, T, 2) });
              yield 2.3;
              for (const q of team) if (has(q, this)) q.play(['laugh'], this.now, 1.1, { way: q.s });
              yield 1;
              return;
            }
            const q = team[0];
            if (n === 0) {
              slide(q, X + s * (half + 34 * b), 0.95);
              add.cry('WHEEE!', 'JUHUUU!', X, Y - 116 * b, 24, GOLD, 1.1);
              yield 1;
              q.tilt = 0;
              giggle(q);
              q.play(['cheer-0', 'cheer-1'], this.now, 0.9, { fps: 6 });
              yield 0.8;
              return;
            }
            // like on television
            slide(q, X, 0.7);
            yield 0.7;
            this.go = [];
            q.tilt = 0;
            q.play(['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], this.now, 2.5, { fps: 15 });
            play.noise('skate', X, { v: 0.6 });
            for (let i = 0; i < 10; i++) play.note('harp', X, 60, [0, 2, 4, 5, 7, 5, 7, 9, 7, 9][i], { in: i * 0.23, v: 0.7 });
            for (let i = 0; i < 9; i++) play.in(i * 0.25, () => play.sparks(X, Y - q.tall * 0.6, 5, INKS[i % 6], 110));
            yield 2.5;
            play.noise('tada', X);
            tumble(q, this.now, 1.8);
            yield 1.8;
          },
          run(t) {
            for (const q of this.team || []) if (has(q, this) && there(q)) q.y += (Y + 2 - q.y) * 0.2;
            for (const a of this.go || []) {
              if (!has(a.q, this)) continue;
              const u = clamp((t - a.t) / a.d, 0, 1);
              a.q.x = a.q.goal = lerp(a.x0, a.x1, u);
              a.q.tilt = -a.q.s * 0.2 * hill(u);
            }
          }
        });
      },
      // Somebody has been looking for this for a long time.
      penguin(t, X, Y) {
        const way = side(),
          k = 1.45 * big(),
          x0 = QH.edge(stage, way, 40);
        play.tell('atlast', 6, 10);
        play.noise('skid', x0, { v: 0.7 });
        play.noise('whoo', X, { in: 0.3, v: 0.7, rate: 1.3 });
        enter({
          kind: 'slider',
          y: Y + 3,
          x: x0,
          t,
          d: abs(X - x0) / (560 * big()),
          step(T) {
            const u = T - this.t,
              a = u - this.d;
            if (a < 0) {
              this.x = lerp(x0, X, u / this.d);
              if (random() < 0.4) street.crumbs(this.x, this.y, T, 2, 20, 40);
              return true;
            }
            if (!this.spun) {
              this.spun = true;
              play.noise('skate', X);
              play.noise('sparkle', X, { in: 0.4 });
            }
            if (a < 2) this.x = X;
            else {
              if (!this.bowed) (this.bowed = true), play.noise('tada', X, { v: 0.7 }), crowd(['cheer-0', 'cheer-1'], T, 1.6, X);
              if (a > 3.2) this.x = X + way * 460 * big() * (a - 3.2) ** 1.4;
            }
            return a < 3.2 || (way > 0 ? this.x < stage.box.x1 + 60 : this.x > stage.box.x0 - 60);
          },
          draw(g, art, T) {
            const a = T - this.t - this.d;
            QH.shadow(g, this.x, this.y, 20 * k, 0.5, stage.dawn);
            if (a < 0 || a > 3.2) return art.draw('penguin-slide', this.x, this.y, { sx: way * k, sy: k });
            if (a < 2) {
              // round and round
              const c = cos(a * 13 * (1 - a * 0.2));
              return art.draw('penguin-flap-' + (floor(T * 9) & 1), this.x, this.y, { sx: k * (abs(c) < 0.2 ? 0.2 : c), sy: k });
            }
            art.draw('penguin-bow', this.x, this.y, { sx: way * k, sy: k * (1 + 0.1 * jelly(a - 2, 16, 4)) });
          },
          over(x, y) {
            return abs(x - this.x) < 22 * k && y < this.y + 6 && y > this.y - 44 * k;
          },
          tap(T) {
            play.noise('squeak', this.x, { m: 0, rate: 0.7 });
            play.float('heart', this.x, this.y - 50 * k, INKS[1], 2);
            void T;
          }
        });
      }
    });
    add.puddle = puddle;

    /* ---------- that was not a cloud ---------- */

    const cloudy = add.cloud.hit;
    add.cloud.hit = function (c, t) {
      if (!c.sheep) return cloudy.call(this, c, t);
      const x = stage.rest.wx(c.at[0]),
        y = stage.rest.wy(c.at[1]),
        n = (c.n = (c.n || 0) + 1);
      c.hit = t;
      play.puff(x, y, 4, 'sky', 1.2);
      play.noise('baa', x, { m: n % 2 });
      add.cry('BAAA!', 'BEEE!', x, y - 34, 22, WHITE, 1.1);
      play.tell('sheep', 5, 25);
      const w = c.at[2] / stage.rest.z;
      for (let i = 0; i < 12; i++) flock.add('front', { b: 'dent', x: x + between(-w, w) * 0.7, y: y + 12, vx: between(-12, 12), vy: between(20, 50), t: t + random() * 0.6, d: between(3, 5), s: between(7, 13), c: [1.35, 1.35, 1.4], sway: 16, beat: 1.5, k: random() * 6, a: 0.9, fade: 4 });
      if (n % 3 === 0) {
        // the whole flock answers, one after the other
        const l = stage.sky.clouds.filter((q) => q.sheep && q !== c);
        l.forEach((q, i) =>
          play.in(0.6 + i * 0.35, (T) => {
            q.hit = T;
            const X = stage.rest.wx(q.at[0]);
            play.noise('baa', X, { m: (i + 1) % 3, v: 0.8 });
            add.cry('BAA!', 'BE!', X, stage.rest.wy(q.at[1]) - 30, 17, WHITE, 0.9);
          })
        );
      }
    };

    /* ================= what the two of you do with it ================= */

    const { spot, grip, scraps } = add.treat.kit;
    const CREAM = [
      [1.5, 0.75, 0.95],
      [1.5, 1.4, 1.0],
      [0.9, 1.4, 0.95]
    ];
    // Something on somebody's face, for as long as `on` says so.
    const masks = [];
    stage.on('front', (g, art, t) => {
      for (let i = masks.length - 1; i >= 0; i--) {
        const m = masks[i],
          u = t - m.t;
        if (u > m.d || m.k.hide || m.k.gone >= 1) {
          masks.splice(i, 1);
          continue;
        }
        const [x, y] = spot(m.k, 'mouth', t),
          s = m.s * over(min(1, u * 5)) * clamp((m.d - u) * 4, 0, 1);
        art.draw(m.pic, x, y, { sx: s, sy: s, rot: m.k.tilt || 0, tint: SNOW });
      }
    });
    // Lick by lick: first there is less ice cream, then there is less cone.
    function lick(s, secs, fps) {
      const { k } = s,
        t0 = s.now,
        z = 1.35 * k.big;
      s.pose(k, ['eat-0', 'eat-1'], secs, { fps });
      s.look = (g, art, t) => {
        const u = clamp((t - t0) / secs, 0, 1),
          [x, y] = spot(k, 'mouth', t);
        art.draw(s.kind, x + s.way * 2, y + 9 * z, { sx: s.way * z, sy: z, rot: 0.06 * sin(t * 11), crop: [-99, lerp(-20, s.kind === 'cone' ? -5 : -1, u), 99, 99] });
      };
    }
    // All over her face.
    function* beard(s) {
      yield* s.fetch();
      const { k } = s;
      lick(s, 2.3, 4);
      for (let i = 0; i < 4; i++) s.noise('slurp', k, { m: 0, in: i * 0.56, v: 0.8, rate: 1.1 });
      for (let i = 0; i < 6; i++)
        s.in(0.3 + i * 0.35, (t) => {
          const [x, y] = spot(k, 'mouth', t);
          scraps(x, y + 4, 2, CREAM, 4);
        });
      yield 2.3;
      s.look = null;
      s.noise('munch', k);
      yield 0.5;
      s.eat();
      masks.push({ k, pic: 'foam-1', s: 0.92 * k.big, t: s.now, d: 4.2 });
      s.noise('pop', k, { m: 2 });
      s.pose(k, ['laugh'], 0.9);
      yield 0.5;
      s.noise('hoho', k, { rate: 1.45 });
      s.cry(pl() ? 'HO, HO, HO!' : 'HO HO HO!', k, 25, WHITE, 1.8);
      s.say(['Ho ho ho!', 'That is a lot of cream for one so small.'], ['Ho, ho, ho!', 'Broda ze śmietany. Zupełnie jak Mikołaj.']);
      s.pose(k, ['wave-0', 'wave-1'], 2.2, { fps: 5 });
      s.crowd(['point', 'laugh', 'laugh'], 0.4, 2);
      yield 2.2;
      s.pose(k, ['tongue'], 1);
      s.noise('slurp', k, { m: 1 });
      yield 0.9;
    }
    // Too fast.
    function* freeze(s) {
      yield* s.fetch();
      const { k } = s,
        b = k.big;
      lick(s, 0.95, 11);
      s.noise('slurp', k, { m: 1, rate: 1.3 });
      yield 0.95;
      s.eat();
      s.pose(k, ['gasp'], 0.6);
      s.noise('gasp', k);
      yield 0.5;
      s.pose(k, ['shiver-0', 'shiver-1'], 0.75, { fps: 22 });
      s.noise('brr', k);
      s.cry('BRRRR!', k, 24, BLUE, 1);
      yield 0.65;
      // from the boots up
      const t0 = s.now,
        H = k.tall * 1.16,
        w = 27 * b;
      let gone = 0;
      const block = play.enter({
        kind: 'block',
        get y() {
          return k.y + 0.3;
        },
        step: (t) => !gone && t - t0 < 9 && k.treat === s,
        draw(g, art, t) {
          const u = over(seg(t, t0, t0 + 0.45)),
            x = k.x,
            y = k.y - k.lift + 3,
            h = H * u,
            d = 11 * b,
            r = k.tilt || 0;
          g.push();
          g.move(x, y);
          g.turn(r);
          const face = (p, c, a) => g.face(g.white.t, p[0], p[1], 0.5, 0.5, p[2], p[3], 0.5, 0.5, p[4], p[5], 0.5, 0.5, p[6], p[7], 0.5, 0.5, c[0], c[1], c[2], a, 1, 0);
          face([-w, -h, w, -h, w, 0, -w, 0], [0.62, 1.0, 1.35], 0.5);
          face([-w, -h, -w + d, -h - d * 0.8, w + d, -h - d * 0.8, w, -h], [1.3, 1.55, 1.7], 0.8);
          face([w, -h, w + d, -h - d * 0.8, w + d, -d * 0.8, w, 0], [0.38, 0.72, 1.1], 0.65);
          for (const [x0, y0, x1, y1] of [[-w, -h, w, -h], [w, -h, w, 0], [w, -h, w + d, -h - d * 0.8], [-w, -h, -w, 0], [-w, 0, w, 0]]) g.line(x0, y0, x1, y1, 2.2, [1.7, 1.8, 1.9], 0.8, 0);
          g.line(-w * 0.7, -h * 0.82, -w * 0.7, -h * 0.45, 4.5, [2, 2, 2], 0.75, 0);
          g.line(-w * 0.45, -h * 0.82, -w * 0.45, -h * 0.66, 3, [2, 2, 2], 0.6, 0);
          g.pop();
          void art;
        },
        over(X, Y) {
          return abs(X - k.x) < w + 6 && Y < k.y + 8 && Y > k.y - H - 12;
        },
        tap(t) {
          this.n = (this.n || 0) + 1;
          play.noise('clink', k.x, { m: this.n % 3 });
          k.hit = t;
        }
      });
      s.noise('snap', k, { m: 1 });
      s.noise('twinkle', k, { in: 0.2, v: 0.7 });
      s.pose(k, ['gasp'], 6);
      s.say(['Frozen solid.', 'She says it was worth it.'], ['Zamarzła na kość!', 'Mówi, że było warto.']);
      yield 0.8;
      // it does not stop her
      for (let i = 0; i < 3; i++) {
        s.leap(k, 15 * b, 0.34, s.way * 17 * b);
        yield 0.35;
        s.noise('thud', k, { v: 0.7 });
        s.noise('clink', k, { m: i, v: 0.6 });
        street.crumbs(k.x, k.y, play.clock(), 7, 40);
      }
      const o = s.invite();
      if (o) {
        yield* s.run(o, k.x + (o.x > k.x ? 1 : -1) * 50 * b);
        s.pose(o, ['point'], 1.1, { way: k.x > o.x ? 1 : -1 });
        for (let i = 0; i < 3; i++) s.noise('clink', k, { m: i, in: 0.15 + i * 0.25 });
        s.in(0.65, (t) => (k.hit = t));
        yield 0.95;
      } else yield 1;
      gone = 1;
      block.eaten = true;
      s.noise('crash', k, { v: 0.6 });
      s.noise('snap', k, { m: 0 });
      s.noise('crumble', k, { v: 0.8 });
      s.cry(pl() ? 'TRZASK!' : 'CRACK!', k, 28, BLUE, 1);
      const t = play.clock();
      for (let i = 0; i < 16; i++)
        flock.add('front', { p: 'lump-' + (i % 3), x: k.x + between(-w, w), y: k.y - between(4, H), vx: between(-120, 120), vy: -between(20, 170), g: 520, t, d: 2, s: between(0.4, 0.95) * b, rot: random() * 6, spin: between(-6, 6), c: [0.75, 1.15, 1.6], floor: k.y + between(-4, 16), land: (T, X, Y) => street.crumbs(X, Y, T, 3, 26, 40) });
      s.pose(k, ['cheer-0', 'cheer-1'], 1.5, { fps: 6 });
      s.giggle(k, 0.2);
      if (o) s.pose(o, ['laugh'], 1.5, { way: k.x > o.x ? 1 : -1 }), s.giggle(o, 0.5);
      yield 1.5;
    }
    // The other way up.
    function* horn(s) {
      yield* s.fetch();
      const { k } = s,
        b = k.big,
        z = 1.35 * b;
      s.pose(k, ['lift'], 0.6);
      yield 0.45;
      const t0 = s.now;
      s.look = (g, art, t) => {
        const [x, y] = spot(k, 'top', t),
          j = jelly(t - t0, 17, 4),
          m = seg(t, t0 + 1, t0 + 5.4);
        art.draw('cone', x + s.way * 4 * b, y - 11 * z + 5 * m * z, { sx: s.way * z * (1 + 0.3 * j), sy: z * (1 - 0.3 * j), rot: PI + s.way * 0.22 + (k.tilt || 0) });
      };
      s.noise('squish', k);
      s.pose(k, ['cheer-1'], 0.7);
      s.noise('neigh', k, { m: 1, rate: 1.25 });
      s.cry(pl() ? 'IHAHA!' : 'NEEEIGH!', k, 25, PINK, 1.2);
      s.say(['A unicorn!', 'Vanilla, strawberry and pistachio.'], ['Jednorożec!', 'Waniliowo-truskawkowo-pistacjowy.']);
      yield 0.75;
      // off at a gallop
      let n = 0;
      s.tick = (t) => {
        k.lift = 9 * b * abs(sin(t * 12.5));
        k.tilt = 0.09 * sin(t * 12.5);
        if (floor(t * 8) === n) return;
        n = floor(t * 8);
        play.noise('hoof', k.x, { m: n & 1, v: 0.6 });
        flock.add('front', { b: 'spark', x: k.x - (k.way || 1) * 14, y: k.y - between(10, 60) * b, vx: -(k.way || 1) * 30, vy: -8, t, d: 1.1, s: 17, s1: 3, c: INKS[n % 6], add: 1, spin: 2 });
        if (n % 3 === 0) flock.add('wall', { b: 'daisy', x: k.x - (k.way || 1) * 20, y: k.y + between(0, 6), t, d: 9, s: between(9, 13), c: pick([[1.5, 1.45, 1.4], [1.6, 0.8, 1.1], [0.9, 1.1, 1.7]]), lit: 1, pop: 0.4, rot: random() * 6 });
      };
      const X = play.L.W,
        x0 = clamp(k.x, X * 0.32, X * 0.68);
      s.clear = [x0 - X * 0.2, x0 + X * 0.2];
      for (const d of [0.2, -0.2, 0.12]) yield* s.run(k, x0 + s.way * d * X, 300 * b);
      s.tick = null;
      k.lift = k.tilt = 0;
      s.pose(k, ['stoop'], 0.7);
      s.noise('neigh', k, { m: 0, rate: 1.3, v: 0.7 });
      yield 0.7;
      // and now it is getting warm
      s.look = null;
      s.eat();
      masks.push({ k, pic: 'foam-0', s: 1.25 * b, t: s.now, d: 2.4 });
      s.noise('squish', k);
      s.pose(k, ['tongue'], 2);
      s.noise('slurp', k, { m: 0, in: 0.3 });
      s.noise('slurp', k, { m: 1, in: 1.1 });
      s.crowd(['laugh'], 0.2, 1.6);
      yield 2;
      s.giggle(k);
      s.pose(k, ['laugh'], 0.8);
      yield 0.7;
    }
    // It was very cold, and now it holds on to her.
    function* stuck(s) {
      yield* s.fetch();
      const { k } = s,
        b = k.big,
        z = 1.5 * b;
      let far = 0;
      s.look = (g, art, t) => {
        const [mx, my] = spot(k, 'mouth', t),
          x = mx + s.way * (6 + far) * b,
          y = my + (5 + far * 0.12) * b;
        g.line(mx, my + 2 * b, x, y, max(2.6, 6 - far * 0.05) * b, [1.35, 0.3, 0.42], 1, 0);
        art.draw('lolly', x + s.way * 3 * b, y + 6 * b, { sx: s.way * z, sy: z, rot: s.way * (0.5 + far * 0.006) });
      };
      s.pose(k, ['eat-0'], 0.8);
      s.noise('slurp', k, { m: 0 });
      yield 0.75;
      s.pose(k, ['gasp'], 0.7);
      s.noise('gasp', k);
      yield 0.5;
      const to = (x, secs) => {
        const f0 = far,
          t0 = s.now;
        s.tick = (t) => {
          far = lerp(f0, x, ease(clamp((t - t0) / secs, 0, 1)));
        };
      };
      s.say(['“Helf! Ith thtuck!”', 'Sisters are for pulling.'], ['„Fomofy! Fykleił fię!”', 'Od czego się ma siostrę.']);
      s.cry(pl() ? 'EEEEE!' : 'AAAAH!', k, 20, RED, 1);
      for (let i = 0; i < 2; i++) {
        s.pose(k, ['bleh-0'], 0.7);
        to(26, 0.6);
        s.noise('slide', k, { m: 0, rate: 1.1 + i * 0.15 });
        yield 0.65;
        to(0, 0.09);
        s.noise('boing', k, { m: i });
        k.hit = s.now;
        yield 0.35;
      }
      const o = s.invite();
      if (o) {
        yield* s.run(o, k.x + s.way * 66 * b);
        s.pose(o, ['hug-0', 'hug-1'], 1.5, { fps: 6, way: -s.way });
        s.noise('hey', o, { v: 0.6 });
      }
      s.pose(k, ['bleh-0', 'bleh-1'], 1.4, { fps: 5 });
      to(56, 1.2);
      s.noise('slide', k, { m: 0, rate: 0.75 });
      yield 1.3;
      // it lets go
      s.tick = null;
      s.look = null;
      s.noise('pop', k, { m: 0 });
      s.noise('boing', k, { m: 3, in: 0.04 });
      s.cry(pl() ? 'PLOP!' : 'PLOP!', k, 32, GOLD, 1);
      const from = [k.x + s.way * 40 * b, k.y - k.tall * 0.6];
      s.eat();
      for (const q of o ? [k, o] : [k]) {
        const w = q === k ? -s.way : s.way;
        s.leap(q, 20 * b, 0.35, w * 26 * b);
        s.pose(q, ['plop'], 2, { way: -w });
        s.stars(q, 1.6);
        s.giggle(q, 0.7);
      }
      const T = play.clock() + 1.3,
        up = o || k;
      // and where is it now?
      street.lob(from, [up.x + (o ? s.way : -s.way) * 26 * b, up.y - up.tall * 0.62], play.clock(), T, () => {
        crown(up, 'lolly', 4);
        play.noise('squish', up.x);
      });
      Object.assign(street.balls[street.balls.length - 1], { pic: 'lolly', r: 1.6 * b, lift: 2.4, spin: 11 });
      yield 0.35;
      s.noise('thud', k);
      street.crumbs(k.x, k.y, play.clock(), 14, 70);
      yield 2.1;
    }
    // It works from the inside.
    function* rainbow(s) {
      yield* s.fetch();
      const { k } = s;
      lick(s, 1.6, 5);
      for (let i = 0; i < 3; i++) s.noise('slurp', k, { m: 0, in: i * 0.5, rate: 1.15 });
      yield 1.6;
      s.look = null;
      s.noise('munch', k);
      s.eat();
      s.say(['Rainbow flavour.', 'It works from the inside.'], ['Smak: tęcza.', 'Działa od środka.']);
      s.pose(k, ['gasp'], 0.6);
      yield 0.4;
      s.cry(pl() ? 'OOO!' : 'OOOH!', k, 24, PINK, 1);
      s.pose(k, ['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], 3.1, { fps: 9 });
      const n = floor(random() * 10);
      for (let i = 0; i < 12; i++)
        s.in(i * 0.25, (t) => {
          k.dress = QH.COATS[(n + i) % QH.COATS.length].slice();
          play.note('marimba', k.x, 60, i, { v: 0.7 });
          play.sparks(k.x, k.y - k.tall * 0.55, 6, INKS[i % 6], 90);
          void t;
        });
      s.crowd(['cheer-0', 'cheer-1'], 0.4, 2.6);
      yield 3.1;
      s.noise('burp', k, { rate: 1.3 });
      for (let i = 0; i < 6; i++) flock.add('front', { b: 'rim', x: k.x + s.way * 12, y: k.y - k.tall * 0.6, vx: s.way * between(10, 50), vy: -between(20, 60), t: play.clock() + i * 0.07, d: 1.6, s: 9, s1: 20, c: INKS[i], pop: 0.1 });
      s.pose(k, ['laugh'], 1.2);
      s.giggle(k, 0.5);
      yield 1.2;
    }
    void grip;
    add.treat.WAYS.cone = [beard, freeze, horn];
    add.treat.WAYS.lolly = [stuck, rainbow];

    /* ================= a step of it ================= */

    let idle = 0,
      calm = false;
    // When nobody touches anything, they find something to do by themselves.
    function fidget(t) {
      idle = t + between(6, 12);
      const l = street.kids.filter((k) => free(k) && !k.busy && !k.seat);
      if (!l.length) return;
      const k = pick(l),
        o = l.find((q) => q !== k);
      switch (floor(random() * 7)) {
        case 0:
          if (o) for (const q of l) add.dance(q, 8);
          break;
        case 1:
          k.play(['tongue'], t, 2.2);
          break;
        case 2: {
          // good morning, up there
          const id = pick(add.day.homes());
          if (!id) break;
          const { q } = stage.windows[id];
          k.play(['wave-0', 'wave-1'], t, 1.8, { fps: 5, way: q.x + 84 > k.x ? 1 : -1 });
          if (stage.windows[id].life) stage.windows[id].life.bump = t + 0.4;
          break;
        }
        case 3:
          k.play(['twirl-0', 'twirl-1', 'twirl-2', 'twirl-3'], t, 1.6, { fps: 9 });
          break;
        case 4:
          if (o) {
            k.play(['point'], t, 1.4, { way: k.x > W() / 2 ? -1 : 1 });
            o.play(['laugh'], t + 0.5, 1.4);
          }
          break;
        case 5:
          for (const q of l) q.play(['cheer-0', 'cheer-1'], t, 1.3, { fps: 4 });
          break;
        default:
          k.play(['stoop'], t, 1.1);
      }
    }
    play.wall.push({
      kind: 'daystreet',
      step(t) {
        aloft(t);
        const D = add.day;
        if (!D) return;
        if (D.calm !== calm) {
          calm = D.calm;
          if (calm) {
            // everybody is up: the snowman puts on his glasses, and the sign comes down
            add.snowman.cool = t + 1.2;
            add.plaque.sunny = t + 0.6;
            play.noise('creak', play.L.plaque.x, { m: 0, in: 0.6 });
            play.noise('clank', play.L.plaque.x, { in: 1.05 });
            play.noise('boing', play.L.at.snowman.x, { m: 2, in: 1.2, v: 0.6 });
            add.visitors.next = t + 9;
            add.visitors.busy = 0;
            idle = t + 8;
          }
        }
        if (D.on && calm && t > idle) fidget(t);
      },
      plant(L, fresh) {
        if (fresh !== false) add.daystreet.clear();
      }
    });

    add.daystreet = {
      Machine,
      take,
      give,
      free,
      crown,
      scene,
      // Night falls, or the house has changed its shape.
      clear() {
        const t = play.clock();
        for (const o of street.actors)
          if (o.byday) {
            o.byday = false;
            if (o.end) o.end(t);
            // (out of the list the next time round)
            o.step = () => false;
            o.draw = () => {};
            o.over = null;
          }
        for (const k of street.kids) if (k.treat && !add.treat.going.includes(k.treat)) give(k, k.treat);
        airs.length = hats.length = masks.length = 0;
        const D = add.day,
          o = D && D.osgood;
        if (o) o.hide = false;
        // (whoever was in the tram, or half way through a window)
        if (D && D.on) for (const id in D.flat) if (D.flat[id].where === 'riding') D.eve ? D.home(id) : D.gone(id);
        if (!D || !D.on) {
          Object.assign(add.snowman, { cool: 0, sunny: 0, melt: -99, flight: -99 });
          add.plaque.sunny = 0;
          puddle.on = 0;
        }
        play.fly.splice(0, play.fly.length, ...play.fly.filter((q) => q.kind !== 'vault'));
      }
    };
    return add.daystreet;
  };
})(typeof window !== 'undefined' ? window : globalThis);
