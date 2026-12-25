/* Quiet Hours: the day after.

   At seven quiet hours are over, and Mr. Osgood has been waiting for that all
   night. Everybody gets up (morning.js) and goes to work, one after the other
   and each in their own way (commute.js). While they are out their flats are not
   as empty as they should be (secret.js), and other things come along the street
   than by night (daystreet.js). When you have had enough, the tram brings them
   all home again. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, ceil, min, max, abs, exp, hypot, random } = Math;
  const { pick, between, INKS, wob } = QH;
  const BEAT = QH.BAR / 4;
  // a little too far, and back
  const over = (k) => {
    k = clamp(k, 0, 1) - 1;
    return 1 + 2.9 * k * k * k + 1.9 * k * k;
  };

  // What only comes out by day, and how urgent it is.
  const SHEETS = [
    ['day-rooms', 2],
    ['day-folk', 2],
    ['s-wheels', 3],
    ['s-morning', 3],
    ['s-daystreet', 3]
  ];

  // `game` is what main.js lends: prank, toss, say, silly, comeOut, inBed, night
  QH.daytime = function (play, add, game) {
    const { stage, street, engine } = play,
      { flock } = play,
      { silly } = game;

    const D = (add.day = {
      silly,
      on: false, // from the cockerel until the tram has gone
      eve: 0, // since when it has been getting dark
      calm: false, // everybody is up
      flat: {}, // id -> { id, where: bed, home, leaving, out, coming; since, until, taps }
      line: [], // what happens when

      at(t, fn) {
        this.line.push({ t, fn });
        this.line.sort((a, b) => a.t - b.t);
      },
      // The pictures and noises of the day are not needed before the sun comes up.
      fetch() {
        for (const [n, r] of SHEETS) if (stage.art.by[n]) stage.art.want(n, r);
        engine.stock([['crow', 0], ['boom', 0], ['boom', 1], ['boom', 2], ['march'], ['alarm']], 20);
      },
      ready() {
        return stage.art.has('day:clock', 1) && stage.art.has('clock:mini-rest', 1);
      },

      /* ---------- seven o'clock ---------- */

      begin(t) {
        if (this.on) return;
        this.on = true;
        this.eve = 0;
        this.calm = false;
        this.line = [];
        this.next = 1e12;
        for (const w of stage.order) {
          w.day = { open: false };
          w.life = w.fun = w.gag = null;
          w.awake = w.away = false;
          w.lamp = 0;
          this.flat[w.id] = { id: w.id, where: 'bed', since: t, until: 0, taps: 0 };
        }
        // (he has been up for hours)
        this.flat.broom.where = 'out';
        this.flat.broom.until = 1e12;
        const T = ceil((t + 0.6) / BEAT) * BEAT;
        this.at(T, () => rooster.come(T));
        this.at(T + 1.2, () => rooster.crow(play.clock()));
        this.at(T + 4, () => this.march(T + 4));
      },
      // From the ground up, two at a time, whenever he hits it.
      march(T) {
        const line = stage.L.order.filter((id) => id !== 'broom').sort((a, b) => this.rank(b) - this.rank(a));
        play.say('seven', 9);
        this.drummer = QH.drummer ? QH.drummer(play, add, this, T) : null;
        const first = T + 3;
        engine.perf.setParade(true, play.clock());
        engine.band(['drum'], first);
        line.forEach((id, i) => this.at(first + floor(i / 2) * BEAT + (i % 2) * 0.08, () => this.rise(id, play.clock())));
        const n = ceil(line.length / 2);
        this.at(first + n * BEAT, () => {
          stage.windows.broom.day.open = stage.windows.broom.awake = true;
          this.live('broom', 'secret');
        });
        this.at(first + 2 * BEAT, () => game.inBed() && game.comeOut());
        this.at(first + 4 * BEAT, () => engine.band(['drum', 'oom'], play.clock()));
        this.at(first + 8 * BEAT, () => engine.band(['drum', 'oom', 'pah'], play.clock()));
        this.at(first + n * BEAT, () => {
          this.calm = true;
          this.next = play.clock() + 9;
          engine.perf.setParade(false, play.clock());
          engine.band(['drum', 'oom', 'pah', 'tune'], play.clock());
          play.say('up', 7);
          game.settle('day2');
        });
        if (!this.drummer) for (let i = 0; i < n; i++) this.at(first + i * BEAT, () => this.boom(stage.L.door.x, i));
      },
      rank(id) {
        const q = stage.L.cells[id];
        return q.row * 6 + q.col + h(q.col, q.row, 9) * 6;
      },
      // The biggest drum in the world.
      boom(x, i) {
        play.noise('boom', x, { m: i % 3 });
        play.shake(3);
        for (const w of stage.order) w.lag += 2.4 * (w.cur > 0.5 ? 1 : 0.4) * (i % 2 ? 1 : -1);
      },
      // Out of bed.
      rise(id, t) {
        const f = this.flat[id],
          w = stage.windows[id];
        if (!f || f.where !== 'bed') return;
        f.where = 'home';
        f.since = t;
        w.awake = true;
        w.hit = t;
        w.day.open = true;
        play.noise('curtain', w.q.x + 84, { v: 0.7 });
        this.act(id, 'am-up', t);
        this.at(t + 1.3, () => f.where === 'home' && this.live(id, 'home'));
      },

      /* ---------- what goes on in the flats ---------- */

      act(id, name, t, o) {
        const w = stage.windows[id];
        if (!QH.SKITS[name]) return null;
        w.fun = new QH.Fun(w, name, t, silly, o);
        QH.stockSkit && QH.stockSkit(play, w.fun);
        return w.fun;
      },
      // Something that goes on and on: whoever is at home does what they do every morning, and when nobody is ...
      live(id, what) {
        const w = stage.windows[id],
          f = this.flat[id],
          home = what === 'home',
          l = (home ? QH.MORNING : QH.SECRETS) || {},
          names = (l[id] || l.any || []).filter((n) => QH.SKITS[n]);
        w.day.glass = false;
        if (!names.length) return (w.life = home ? new QH.Fun(w, 'am-idle', play.clock(), silly) : null);
        // the first thing in the morning is always the same; what goes on when they are out is not
        const k = home ? 'habit' : 'secret',
          was = f[k],
          n = names.length;
        f[k] = was === undefined ? (home ? 0 : floor(random() * 7)) : was + 1;
        // (if possible not the same as somewhere else in the house; but nobody has the same breakfast twice running)
        const on = new Set(stage.order.filter((o) => o !== w && o.life).map((o) => o.life.name));
        for (let i = 0; i < (home && was !== undefined ? n - 1 : n); i++)
          if (!on.has(names[(f[k] + i) % n])) {
            f[k] += i;
            break;
          }
        w.life = new QH.Fun(w, names[f[k] % n], play.clock(), silly);
        w.day.glass = !!w.life.def.glass;
        return w.life;
      },
      homes() {
        const t = play.clock();
        return stage.L.order.filter((id) => this.flat[id].where === 'home' && !stage.windows[id].busy(t));
      },
      count(where) {
        let n = 0;
        for (const id in this.flat) if (this.flat[id].where === where) n++;
        return n;
      },
      // A finger on a window.
      poke(id, dx, dy) {
        const f = this.flat[id],
          w = stage.windows[id],
          q = w.q,
          t = play.clock(),
          x = q.x + clamp(dx === undefined ? 84 : dx, 14, 154),
          y = q.y + clamp(dy === undefined ? 60 : dy, 16, 106);
        if (this.eve || f.where === 'bed') {
          // still asleep. Not for long
          const T = game.toss(x, y, 1, (u) => {
            w.splat(x - q.x, y - q.y, u, floor(u * 60) % 999);
            street.crumbs(x, y, u, 10);
            if (!this.eve) this.rise(id, u);
          });
          void T;
          return;
        }
        if (f.where === 'home') {
          if (w.busy(t)) {
            w.lag += 5;
            for (const k of [w.fun, w.life]) if (k) k.bump = t;
            play.noise('boing', x, { m: 3, v: 0.45 });
            return;
          }
          // their own joke, one of the others, their own again ...
          if (f.taps++ % 2 === 0 && this.oops(id, t, x - q.x, y - q.y)) return;
          for (let i = 0; i < 2; i++) {
            const n = QH.sillyFor(w, silly);
            if (n) return game.prank(id, n, t);
          }
          this.oops(id, t, x - q.x, y - q.y);
          return;
        }
        // nobody at home ... or is there?
        if (w.busy(t)) return void ((w.lag += 5), play.noise('boing', x, { m: 3, v: 0.45 }));
        if (this.oops(id, t, x - q.x, y - q.y)) return;
        game.toss(x, y, 0.8, (u) => {
          street.crumbs(x, y, u, 10, 60);
          if (w.life || f.where !== 'out') return;
          w.fun = QH.SKITS['am-nobody'] ? new QH.Fun(w, 'am-nobody', u, silly, { X: x - q.x, Y: y - q.y }) : null;
          play.noise('squeak', x, { m: floor(random() * 3), in: 0.4 });
        });
      },
      // Whatever is going on in there goes wrong.
      oops(id, t, dx, dy) {
        const w = stage.windows[id],
          f = this.flat[id],
          l = w.life;
        if (!l || !l.def.tap || l.def.tap(l, t, dx, dy) === false) return false;
        const say = l.def.say && l.def.say[QH.lang];
        if (say && say[0]) play.say({ flat: w.q.flat, title: say[0], line: say[1] }, max(5, (l.def.last || 0) + 1.5));
        play.notes(w.q.x + dx, w.q.y + dy, 2);
        // the third time it would only be half as funny
        const home = f.where === 'home';
        if (l.n >= 2 && l.def.last && ((home ? QH.MORNING : QH.SECRETS)[id] || []).length > 1) {
          const next = t + l.def.last - 0.12;
          if (home) play.noise('poof', w.q.x + 84, { at: next, v: 0.6 }), (l.next = next);
          this.at(t + l.def.last + 0.1, () => {
            if (w.life !== l) return;
            const n = this.live(id, home ? 'home' : 'secret');
            if (home) Object.assign(n, { next, seed: l.seed });
          });
        }
        return true;
      },
      // What the caption says about a flat.
      about(id) {
        const { flat } = stage.L.cells[id],
          f = this.flat[id],
          T = QH.T.day[id] || ['', ''],
          name = QH.T.flats[id][0];
        if (f.where === 'bed') return { flat, title: name, line: QH.T.flats[id][2] };
        return { flat, title: name, line: f.where === 'home' ? T[0] : T[1] };
      },

      /* ---------- off to work, and home again ---------- */

      leave(id, t) {
        const f = this.flat[id],
          w = stage.windows[id];
        if (f.where !== 'home') return false;
        f.where = 'leaving';
        f.since = t;
        w.life = null;
        this.act(id, 'am-bye', t);
        this.at(t + 1.7, () => {
          if (f.where === 'leaving' || f.where === 'out') this.at(play.clock() + between(1.5, 5), () => f.where !== 'home' && !this.eve && this.live(id, 'secret'));
        });
        // (not everybody needs a door)
        if (!(QH.ROLE[id] || {}).wall) this.door(t + 2.1, 1.7);
        this.at(t + 2.5, () => {
          if (this.eve) return;
          add.commute.go(id, play.clock());
          play.say(this.about(id), 6);
        });
        return true;
      },
      // They have gone round the corner.
      gone(id) {
        const f = this.flat[id];
        f.where = 'out';
        f.since = play.clock();
        f.until = f.since + between(45, 100);
      },
      // And there they are again.
      back(id, t) {
        const f = this.flat[id];
        if (f.where !== 'out') return false;
        f.where = 'coming';
        f.since = t;
        add.commute.come(id, t);
        return true;
      },
      home(id, how) {
        const f = this.flat[id],
          w = stage.windows[id],
          t = play.clock();
        f.where = 'home';
        f.since = t;
        const l = w.life;
        w.life = null;
        // whoever was in there has to be quick
        if (l && l.def.flee) {
          w.fun = l;
          l.def.flee(l, t);
          l.d = t - l.t + 1.1;
          this.at(t + 1.1, () => f.where === 'home' && (this.act(id, 'am-back', play.clock()), this.live(id, 'home')));
        } else {
          this.act(id, how || 'am-back', t);
          this.live(id, 'home');
        }
      },
      door(t, secs) {
        this.at(t, () => {
          if (!street.doorWant) play.noise('latch', stage.L.door.x + 34, { v: 0.7 });
          street.doorWant = 1;
          this.open = play.clock() + secs;
        });
        this.at(t + secs + 0.05, () => {
          if (play.clock() < this.open || !street.doorWant) return;
          street.doorWant = 0;
          play.noise('shutdoor', stage.L.door.x + 34, { v: 0.5 });
        });
      },

      /* ---------- a step of the day ---------- */

      step(t, dt) {
        while (this.line.length && this.line[0].t <= t) QH.safe(this.line.shift().fn);
        if (!this.on) return;
        if (this.eve || !this.calm || t < this.next) return;
        // One more on the way, or one more on the way back.
        const c = add.commute,
          crowd = c ? c.list.length : 9,
          room = stage.L.wide ? 3 : 2;
        if (crowd >= room) return void (this.next = t + 1.2);
        const homes = this.homes().filter((id) => t - this.flat[id].since > 9),
          outs = stage.L.order.filter((id) => this.flat[id].where === 'out' && t > this.flat[id].until),
          n = this.count('home');
        if (homes.length && (n > 9 || (n > 4 && random() < 0.5))) {
          // whoever has been touched may stay a little longer
          homes.sort((a, b) => this.flat[a].since + (this.flat[a].taps ? 8 : 0) - this.flat[b].since - (this.flat[b].taps ? 8 : 0) + (random() - 0.5) * 6);
          this.leave(homes[0], t);
          this.next = t + (n > 14 ? between(4.6, 6.4) : between(8, 13));
        } else if (outs.length) {
          this.back(pick(outs), t);
          this.next = t + between(7, 12);
        } else this.next = t + 3;
      },

      /* ---------- a finger on the sky ---------- */

      // Somebody small comes flying to have a look.
      sky(t, x, y) {
        const way = x > stage.L.W / 2 ? -1 : 1,
          n = (this.birds = (this.birds || 0) + 1);
        play.note('marimba', x, 67, n % 9, { v: 0.6 });
        if (n % 5 === 0 && stage.art.has('toy-kite', 3)) {
          play.noise('whizz', x, { v: 0.5 });
          return void flock.add('sky', { p: 'toy-kite', x, y: y + 60, vx: 46 * way, vy: -70, t, d: 5, s: 1.3, sway: 14, beat: 2, rot: 0.3 * way, fade: 6, lit: 0, c: [0.95, 0.92, 0.9] });
        }
        play.noise('tweet', x, { m: n % 4, v: 0.7 });
        const o = { kind: 'bird', x: x - way * 40, y: y + 26, t, k: random() * 6, step: (T) => T - o.t < 5, draw(g, art, T) {
          const a = T - this.t,
            u = clamp(a / 0.5, 0, 1),
            X = this.x + way * (40 * u + max(0, a - 0.5) * 105),
            Y = this.y - 26 * u - max(0, a - 0.5) * 34 + 9 * sin(a * 5 + this.k);
          art.draw('robin-fly-' + (floor(a * 12) & 1), X, Y, { sx: 1.5 * way, sy: 1.5, a: min(1, a * 6, (5 - a) * 2) });
        } };
        play.soar(o);
      },

      /* ---------- evening ---------- */

      evening(t) {
        if (this.eve) return this.night();
        this.eve = t;
        this.line = [];
        this.calm = false;
        play.say('eve', 7);
        game.settle('eve');
        street.doorWant = 0;
        sun.face('yawn', t, 2);
        play.noise('yawn', 0, { m: 0 });
        engine.band(['oom', 'tune'], t);
        const T = add.tram ? add.tram.bring(t, stage.L.order.filter((id) => this.flat[id].where !== 'home' && this.flat[id].where !== 'bed')) : t + 5;
        // one window after the other
        const l = stage.L.order.slice().sort((a, b) => this.rank(a) - this.rank(b));
        l.forEach((id, i) =>
          this.at(T + i * 0.13, () => {
            const w = stage.windows[id];
            w.day.open = false;
            w.life = w.fun = null;
            w.awake = false;
            if (i % 3 === 0) play.noise('curtain', w.q.x + 84, { v: 0.5 });
          })
        );
        this.at(T + 1, () => engine.band([], play.clock()));
        this.at(T + 24 * 0.13 + 1.4, () => this.night());
      },
      night() {
        this.stop();
        game.night();
      },
      // The night (or somebody who could not wait) takes over.
      stop() {
        this.on = false;
        this.eve = 0;
        this.line = [];
        engine.band([], play.clock());
        for (const w of stage.order) {
          if (!w.day) continue;
          w.day = w.life = w.fun = null;
          w.awake = false;
          w.off = -99;
          w.lamp = w.sash = 0;
          w.cur = w.was = 1;
        }
        rooster.t = 0;
        if (add.commute) add.commute.clear();
        if (add.daystreet) add.daystreet.clear();
        this.drummer = null;
      },
      // How light it is: 1, and in the evening less and less.
      get light() {
        return this.eve ? clamp(1 - (play.clock() - this.eve - 1.5) / 9, 0, 1) : 1;
      }
    });

    /* ---------- the cockerel ---------- */

    const rooster = (add.rooster = {
      kind: 'rooster',
      t: 0,
      sang: -9,
      n: 0,
      get x() {
        // (where the sign on the roof leaves room)
        return play.L.W * (play.L.wide ? 0.3 : 0.79);
      },
      get y() {
        return -27;
      },
      come(t) {
        this.t = t;
        this.n = 0;
        play.noise('flap', this.x, { m: 0 });
      },
      crow(t) {
        if (t - this.sang < 1.9) return;
        const n = this.n++;
        this.sang = t;
        this.crack = n % 3 === 2;
        play.noise('crow', this.x, { m: this.crack ? 1 : 0, in: 0.36 });
        play.in(0.4, () => add.cry('COCK-A-DOODLE-DOO!', 'KUKURYKU!', this.x + (play.L.wide ? 90 : -120), this.y - 74, 34, '#ffd23f', 1.8));
        play.in(0.5, () => play.notes(this.x + 14, this.y - 40, 5));
        if (this.crack)
          play.in(1.9, (T) => {
            // that was a bit too hard
            play.noise('cluck', this.x, { m: 2 });
            play.noise('pop', this.x, { m: 2, in: 0.2 });
            this.egg = T;
            play.tell('egg', 5, 30);
            flock.add('front', {
              p: 'egg', x: this.x, y: this.y - 6, vx: 30, vy: -120, g: 420, t: T + 0.2, d: 6, s: 1.7, spin: 7, floor: play.L.GY + 40,
              land: (Z, X, Y) => {
                play.noise('squish', X);
                play.sparks(X, Y, 8, INKS[0], 60);
                for (const k of street.kids) if (abs(k.x - X) < 60 && !k.home) add.bonk(k, Z);
              }
            });
          });
      },
      draw(g, art, t) {
        if (!this.t || t < this.t) return;
        const u = t - this.t,
          a = t - this.sang,
          up = over(u / 0.5),
          k = 1.45,
          p = a < 0.36 ? 1 : a < 1.95 ? 2 : 0,
          j = p === 2 ? 0.05 * sin(a * 34) : 0,
          leave = D.eve ? clamp((t - D.eve - 1) / 0.7, 0, 1) : 0;
        if (leave >= 1) return;
        art.draw('rooster-' + p, this.x, this.y + (1 - up) * 62 + leave * leave * 70 - (p === 2 ? 3 : 0), { sx: k * (1 - j), sy: k * (1 + j + (p === 1 ? 0.06 * sin((a / 0.36) * PI) : 0)), rot: 0.02 * sin(t * 2) + j * 0.5 });
      },
      over(x, y) {
        return this.t && !D.eve && abs(x - this.x) < 28 && y < this.y + 4 && y > this.y - 54;
      },
      tap(t) {
        this.crow(t);
        for (const k of street.kids) if (!k.busy) k.play(['point'], t, 1.6, { way: this.x > k.x ? 1 : -1 });
      }
    });
    play.wall.unshift(rooster);

    /* ---------- the sun ---------- */

    const sky = stage.sky,
      hx = (x) => stage.rest.wx(x),
      hy = (y) => stage.rest.wy(y);
    const sun = (add.sun = {
      kind: 'sun',
      n: 0,
      over: (x, y, X, Y) => sky.overSun(X, Y),
      face(f, t, secs) {
        sky.sun.face = f;
        sky.sun.until = t + secs;
      },
      step(t) {
        const s = sky.sun;
        if (t < s.until) return;
        s.face = D.eve ? 'yawn' : t % 9 < 0.2 ? 'wink' : 'smile';
      },
      hit(t) {
        const s = sky.sun,
          x = hx(s.x),
          y = hy(s.y),
          r = s.r / stage.rest.z,
          k = this.n++ % 6;
        s.bob = t;
        play.sparks(x, y, 10, [1.6, 1.3, 0.6], 90, 'sky');
        // a snowball does not last long up there
        play.noise('sizzle', x, { v: 0.5 });
        play.puff(x + r * 0.2, y - r * 0.2, 4, 'sky', 0.8);
        if (k === 0) {
          this.face('laugh', t, 2);
          play.noise('sunny', x, { m: 0 });
          play.notes(x, y - r, 5, 'sky');
          play.tell('sun', 6, 20);
        } else if (k === 1) {
          s.shades = t;
          this.face('smile', t, 3);
          play.noise('boing', x, { m: 2 });
          play.noise('pop', x, { m: 4, in: 0.5 });
          play.tell('shades', 5, 20);
        } else if (k === 2) {
          this.face('wow', t, 1.2);
          play.noise('sunny', x, { m: 1 });
          s.turbo = t;
        } else if (k === 3) {
          s.shades = 0;
          this.face('sneeze', t, 1.9);
          play.noise('sunny', x, { m: 2 });
          play.say('sunsneeze', 5);
          play.in(0.8, (T) => {
            s.bob = T;
            play.gust(s.x < sky.vw / 2 ? 1 : -1, 1.5);
            play.puff(x - (s.x < sky.vw / 2 ? -1 : 1) * r, y + 8, 8, 'sky', 1.6, [1.3, 1.2, 0.95]);
            for (const q of street.kids) if (!q.busy) q.play(['laugh'], T, 1.4);
          });
        } else if (k === 4) {
          // it tickles back
          this.face('wink', t, 1.8);
          play.noise('twinkle', x);
          for (const q of street.kids)
            if (!q.home && !q.gone) {
              play.soar({ t, step: (T) => T - t < 1.5, draw: (g, art, T) => {
                const a = T - t,
                  v = min(1, a * 5, (1.5 - a) * 3) * 0.4;
                g.line(x, y, q.x, q.y - q.tall * 0.6, 12, [1.5, 1.15, 0.45], v, 1, 34);
              } });
              if (!q.busy) q.play(['laugh'], t + 0.3, 1.6);
              play.noise('giggle', q.x, { m: q.off < 0 ? 0 : 1, in: 0.3 + random() * 0.3 });
            }
        } else {
          this.face('laugh', t, 2.6);
          s.dance = t;
          for (let i = 0; i < 8; i++) play.note('la', x, 63, [0, 2, 4, 5, 4, 5, 6, 7][i], { in: 0.1 + i * 0.25, v: 0.5 });
          play.notes(x, y - r, 6, 'sky');
        }
      }
    });
    play.high.unshift(sun);

    void cos;
    void exp;
    void hypot;
    void wob;
    void lerp;
    void ease;
    return D;
  };
})(typeof window !== 'undefined' ? window : globalThis);
