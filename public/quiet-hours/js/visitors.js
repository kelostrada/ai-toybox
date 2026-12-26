/* Quiet Hours: the sky one can touch, and everybody who might come by.

   Every now and then something happens in the street without anybody asking for
   it. Or because somebody pressed the button that says so. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, sign, random } = Math;
  const { pick, between, INKS, Walker, wob } = QH;
  const { CH, OW, OH, CORN } = QH.dim;
  const BAR = QH.BAR,
    BEAT = BAR / 4,
    SIX = QH.SIX;
  // the next sixteenth (or whatever) after t
  const next = (t, step) => (floor(t / step) + 1) * step;

  /* ================= the sky ================= */

  QH.skyplay = function (play, add) {
    const { stage, street } = play,
      sky = stage.sky,
      { flock } = play,
      moon = sky.moon;
    // from the sky's pixels to the house's units, and back
    const hx = (x) => stage.rest.wx(x),
      hy = (y) => stage.rest.wy(y);

    /* ---------- the moon ---------- */

    const m = (add.moon = {
      kind: 'moon',
      awake: 0,
      look: [0, 0],
      over: (x, y, X, Y) => sky.overMoon(X, Y),
      face(f, t, secs) {
        moon.face = f;
        moon.until = t + secs;
      },
      step(t, dt) {
        // (it has the day off)
        const off = add.day && add.day.on ? 1 : 0;
        moon.low = clamp((moon.low || 0) + clamp(off - (moon.low || 0), -dt / 3, dt / 7), 0, 1);
        moon.cap += ((this.bare ? 0 : 1) - moon.cap) * (1 - exp(-dt / 0.2));
        if (moon.cap < 0.01 && this.bare) moon.cap = 0;
        if (this.bare && t > this.bare + 34) this.bare = 0;
        if (t < moon.until) return;
        if (t > this.awake) {
          if (moon.face !== 'sleep') moon.face = 'sleep';
          if (t > (this.zed || 0)) {
            this.zed = t + 3.4;
            if (stage.dawn < 0.4 && t > 4) flock.add('sky', { b: 'zed', x: hx(moon.x + moon.r * 0.7), y: hy(moon.y - moon.r * 0.6), vx: 9, vy: -13, t, d: 2.6, s: 9, s1: 20, sway: 4, c: [0.9, 0.95, 1.3], a: 0.7, pop: 0.3 });
          }
          return;
        }
        // awake: it follows your finger with its eyes, and blinks
        const [X, Y] = this.look,
          a = X - moon.x,
          b = Y - moon.y,
          near = hypot(a, b) < moon.r * 1.6;
        moon.face = t % 4.7 < 0.14 ? 'sleep' : near ? 'open' : abs(a) > abs(b) * 0.8 ? (a > 0 ? 'right' : 'left') : b > 0 ? 'down' : 'open';
      },
      // A snowball has arrived up there.
      hit(t) {
        const n = (this.n = (this.n || 0) + 1),
          x = hx(moon.x),
          y = hy(moon.y),
          r = moon.r / stage.rest.z,
          up = t < this.awake;
        moon.bob = t;
        this.awake = t + 15;
        play.sparks(x, y, 8, [1.3, 1.2, 0.9], 70, 'sky');
        play.puff(x, y - r * 0.4, 3, 'sky', 0.7);
        if (!up) {
          this.face('yawn', t, 1.5);
          play.noise('yawn', x, { m: 0 });
          play.say({ flat: '', title: QH.T.say.moon[0], line: this.line() }, 6);
          return;
        }
        const k = n % 5;
        if (k === 2) this.sneeze(t);
        else if (k === 3) {
          this.face('tickled', t, 2);
          play.noise('giggle', x, { m: 3 });
          play.notes(x, y - r, 4, 'sky');
        } else if (k === 4 && !this.bare) {
          // there goes the nightcap
          this.bare = t;
          this.face('wide', t, 2);
          play.noise('gasp', x);
          play.noise('slide', x, { m: 1, in: 0.2 });
          play.tell('cap', 6, 30);
          const s = add.snowman;
          if (s && play.art.has('moon-cap', 2))
            play.in(1.4, (T) => {
              s.cap = T;
              play.in(0.9, (Z) => {
                s.hit = Z;
                play.noise('boing', s.X, { m: 0 });
              });
            });
        } else if (k === 0) {
          this.face('wink', t, 1.2);
          play.noise('pop', x, { m: 4 });
          play.float('heart', x, y - r, INKS[1], 3);
        } else {
          this.face('happy', t, 2.6);
          for (let i = 0; i < 6; i++) play.note('la', x, 60, [0, 2, 4, 3, 5, 4][i], { at: next(t, SIX) + i * 2 * SIX, v: 0.5 });
          play.notes(x, y - r, 5, 'sky');
        }
      },
      sneeze(t) {
        const x = hx(moon.x);
        this.face('sneeze-0', t, 1.25);
        play.noise('sneeze', x, { m: 1 });
        play.say('sneeze', 5);
        play.in(1.25, (T) => {
          this.face('sneeze-1', T, 0.9);
          moon.bob = T;
          play.gust(moon.x < sky.vw / 2 ? 1 : -1, 1.6);
          play.puff(x + (moon.x < sky.vw / 2 ? 1 : -1) * 40, hy(moon.y) + 14, 9, 'sky', 1.6);
          for (const k of street.kids) if (!k.home && !k.seat) k.play(['shiver-0', 'shiver-1'], T, 1.4, { fps: 12 });
          if (random() < 0.5) this.bare = T;
        });
      },
      line() {
        return QH.T.phase.find((n) => sky.phase < n[0])[1];
      }
    });
    play.high.push(m);

    /* ---------- clouds ---------- */

    add.cloud = {
      kind: 'cloud',
      over(x, y, X, Y) {
        return (this.on = sky.overCloud(X, Y));
      },
      step(t) {
        for (const c of sky.clouds) if (c.face && c.state && t > c.until) c.state = 0;
      },
      hit(c, t) {
        const x = hx(c.at[0]),
          y = hy(c.at[1]),
          w = c.at[2] / stage.rest.z;
        c.hit = t;
        c.n = (c.n || 0) + 1;
        play.puff(x, y, 5, 'sky', 1.3);
        if (c.face) {
          c.state = 1;
          c.until = t + 5;
          play.noise(c.n % 2 ? 'yawn' : 'growl', x, { m: 0, rate: 1.25 });
          play.in(1.3, (T) => {
            c.state = 2;
            c.until = T + 2;
            c.blow = T;
            play.noise('whizz', x, { v: 0.6, rate: 0.5 });
            play.in(0.5, () => {
              play.gust(c.at[0] < sky.vw / 2 ? 1 : -1, 1.2);
              play.tell('gust', 4, 30);
            });
          });
          return;
        }
        // it had some snow left
        play.noise('poof', x);
        for (let i = 0; i < 16; i++) flock.add('front', { p: 'flake-' + floor(random() * 4), x: x + between(-w, w) * 0.8, y: y + 10, vx: between(-10, 10), vy: between(40, 85), t: t + random() * 1.1, d: between(3.5, 6), s: between(0.9, 1.6), spin: between(-1, 1), sway: 14, beat: 1.6, k: random() * 6, tint: 1, c: [1.6, 1.6, 1.7], fade: 5 });
        for (let i = 0; i < 9; i++) play.note('glock', x + between(-w, w), 79, 11 - i, { at: next(t, SIX) + i * SIX, v: 0.5 });
      }
    };

    /* ---------- stars: every one is a note ---------- */

    add.star = {
      touch(X, Y, t, reach) {
        const p = sky.path,
          tap = reach > 30;
        let s = sky.star(X, Y, tap ? 26 : reach);
        if (!s) {
          if (!tap) return null;
          // there was none here: now there is
          this.made = (this.made || 0) + 1;
          if (this.made > 70) sky.stars.splice(sky.stars.findIndex((q) => q.new), 1);
          s = { x: X, y: Y, r: between(1.2, 2.1), k: random() * 40, a: 0.95, warm: random() > 0.6, hit: -99, new: true };
          sky.stars.push(s);
        }
        if (sky.pathEnd || (s.held && !(p.length > 3 && s === p[0]))) {
          // while a picture is being played, or when it is in there already, a star only rings
          if (t - s.hit < (tap ? 0.07 : 0.4)) return null;
          s.hit = t;
          play.noise('star', hx(X), { m: QH.Tune.rung(t, 74, s.held ? s.note : floor(random() * 9)), v: 0.6 });
          return s;
        }
        const again = s === p[0];
        s.hit = t;
        s.held = 1;
        s.note = p.length;
        p.push(s);
        this.last = t;
        play.noise('star', hx(X), { m: QH.Tune.rung(t, 74, p.length - 1), v: 0.9 });
        if (p.length === 2) play.tell('star', 5, 90);
        if (again || p.length > 13) this.finish(t);
        return s;
      },
      step(t) {
        if (sky.path.length && !sky.pathEnd && t - this.last > 2.2) this.finish(t);
      },
      finish(t) {
        const p = sky.path,
          n = p.length;
        sky.pathEnd = t + (n > 4 ? n * SIX + 1.6 : 0.2);
        if (n < 5) return;
        // it plays itself once more, and then something falls
        const t0 = next(t + 0.1, SIX);
        p.forEach((s, i) => {
          play.noise('star', hx(s.x), { m: QH.Tune.rung(t0, 74, i), at: t0 + i * SIX, v: 0.8 });
          play.in(t0 - t + i * SIX, (T) => {
            s.hit = T;
            play.sparks(hx(s.x), hy(s.y), 3, null, 30, 'sky');
          });
        });
        play.in(t0 - t + n * SIX, () => comet(play.clock()));
      }
    };
    play.high.push(add.star);

    /* ---------- the one that everybody is waiting for ---------- */

    add.first = {
      kind: 'first',
      over: (x, y, X, Y) => sky.overFirst(X, Y),
      // On Christmas Eve nobody may sit down to supper before somebody has seen it.
      eve() {
        const d = new Date();
        return d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26;
      },
      hit(t) {
        const f = sky.first,
          x = hx(f.at[0]),
          y = hy(f.at[1]),
          n = (this.n = (this.n || 0) + 1);
        f.hit = t;
        f.v = min(30, f.v + 17);
        play.sparks(x, y, 16, [1.5, 1.2, 0.6], 100, 'sky');
        play.noise('sparkle', x);
        for (let i = 0; i < 8; i++) play.note('glock', x, 74, n % 2 ? i * 2 : 14 - i * 2, { at: next(t, SIX) + i * SIX, v: 0.6 });
        play.tell(this.eve() ? 'first' : 'north', 7, 20);
        for (const k of street.kids) if (!k.busy) k.play(n % 3 ? ['point'] : ['cheer-0', 'cheer-1'], t, 1.9, { way: x > k.x ? 1 : -1, fps: 6 });
      }
    };
    play.high.push(add.first);

    function comet(t) {
      const { vw, vh } = sky,
        a = [hx(vw * between(-0.05, 0.3)), hy(vh * between(-0.02, 0.1))],
        b = [a[0] + between(520, 860), a[1] + between(210, 330)];
      play.noise('whizz', a[0], { v: 0.6, rate: 0.7 });
      play.noise('sparkle', a[0], { in: 0.25 });
      play.tell('comet', 6, 20);
      for (const k of street.kids) if (!k.busy) k.play(['point'], t, 2, { way: 1 });
      play.soar({
        t,
        draw(g, art, T) {
          const u = (T - this.t) / 2;
          if (u < 0 || u > 1) return;
          const x = lerp(a[0], b[0], u),
            y = lerp(a[1], b[1], u * (0.8 + 0.2 * u)),
            v = min(1, u * 6, (1 - u) * 4);
          g.glow(x, y, 60, [1.2, 1.1, 0.8], 0.4 * v);
          art.draw('comet', x, y, { a: v, tint: [2, 1.9, 1.6], sx: 1.5, sy: 1.5, rot: 0.38 - PI / 5 }) || QH.bits.draw(g, 'spark', x, y, 60, 60, [1.6, 1.4, 1], v, { rot: T * 3, add: 1 });
          if (T - (this.p || 0) > 0.02) {
            this.p = T;
            flock.add('front', { b: 'spark', x: x + between(-5, 5), y: y + between(-5, 5), vx: between(-20, 0), vy: between(-6, 14), t: T, d: between(0.6, 1.5), s: between(8, 18), s1: 2, c: pick(INKS), add: 1, spin: 2 });
          }
        },
        step(T) {
          return T - this.t < 2.1;
        }
      });
    }
    add.comet = comet;

    /* ---------- the town on the hill ---------- */

    add.town = {
      kind: 'town',
      over(x, y) {
        const GY = play.L.GY;
        if (y > GY || y < GY - 330) return false;
        const b = sky.bellAt,
          w = sky.millAt;
        this.on = null;
        if (b && hypot(x - b[0], y - b[1] - 6) < 24) this.on = 'bell';
        else if (w && hypot(x - w[0], y - w[1]) < 48) this.on = 'mill';
        else {
          const p = sky.pane(x, y, y > GY - 240 ? 34 : 18);
          if (p) this.on = p;
        }
        return !!this.on;
      },
      tap(t) {
        const o = this.on;
        if (o === 'bell') return this.ring(t);
        if (o === 'mill') {
          sky.mill.v = min(16, sky.mill.v + 7);
          play.noise('creak', sky.millAt[0], { m: 1 });
          play.noise('spin', sky.millAt[0], { v: 0.7, rate: 0.7 });
          play.tell('mill', 4, 60);
          return;
        }
        if (o) this.light(o, t);
      },
      light(p, t) {
        const q = p[2];
        if (t - q.hit < 0.16) return;
        q.on = q.on ? 0 : 1;
        q.hit = t;
        play.note('marimba', p[0], 55, floor(((p[0] - stage.box.x0) / (stage.box.x1 - stage.box.x0)) * 13), { v: 0.85 });
        play.sparks(p[0], p[1], 3, INKS[0], 24, 'sky');
      },
      ring(t) {
        const b = sky.bellAt;
        sky.bell.hit = t;
        play.note('bell', b[0], 44, floor(random() * 4));
        play.noise('bell', b[0], { m: QH.Tune.rung(t, 46, 1), in: BEAT, v: 0.6 });
        if (t > (this.owl || 0)) {
          this.owl = t + 24;
          play.in(0.5, (T) => owl(b[0], b[1], T));
          play.tell('church', 5, 60);
        }
      },
      strum(ax, ay, bx, by) {
        const t = play.clock();
        let any = false;
        for (const p of sky.panes || []) {
          if (p[0] < min(ax, bx) || p[0] > max(ax, bx) || t - p[2].hit < 0.2) continue;
          if (p[0] > 0 && p[0] < play.L.W) continue;
          const y = ay + ((by - ay) * (p[0] - ax)) / (bx - ax || 1);
          if (abs(y - p[1]) < 13) {
            this.light(p, t);
            any = true;
          }
        }
        return any;
      }
    };
    play.high.push(add.town);
    // The clouds are in front of the stars, and the town is in front of everything up there.
    play.high.push(add.cloud);

    // Out of the belfry, round the moon, down to the aerial, and a few questions.
    function owl(x, y, t) {
      if (!play.art.has('owl-fly-0', 1)) return play.noise('hoot', x, { m: 0 });
      const L = play.L,
        seat = [L.aerial.x, L.aerial.y - 78],
        far = [lerp(x, seat[0], 0.4), min(y, seat[1]) - 70];
      play.noise('flap', x, { m: 1 });
      play.soar({
        kind: 'owl',
        x,
        y,
        t,
        say: -9,
        n: 0,
        step(T) {
          const u = (T - this.t) / 3.2;
          if (this.off) {
            const v = (T - this.off) / 3;
            this.x = lerp(seat[0], seat[0] + 500, v * v);
            this.y = lerp(seat[1], seat[1] - 420, v);
            this.k = 1;
            return v < 1;
          }
          if (u < 1) {
            const q = 1 - u;
            this.k = seat[0] > x ? 1 : -1;
            this.x = q * q * x + 2 * u * q * far[0] + u * u * seat[0];
            this.y = q * q * y + 2 * u * q * far[1] + u * u * seat[1];
          } else {
            if (!this.sat) {
              this.sat = T;
              this.tap(T);
            }
            this.x = seat[0];
            this.y = seat[1];
            if (T - this.sat > 26) this.leave(T);
          }
          return true;
        },
        leave(T) {
          this.off = T;
          play.noise('flap', this.x, { m: 0 });
        },
        draw(g, art, T) {
          if (this.off || !this.sat) return art.draw('owl-fly-' + [0, 1, 2, 1][floor(T * 8) % 4], this.x, this.y, { sx: this.k || 1 });
          const a = T - this.say;
          art.draw('owl-' + (a < 1.1 ? this.pose || 'hoot' : T % 5 < 0.16 ? 'blink' : 'sit'), this.x, this.y);
        },
        over(X, Y) {
          return !!this.sat && !this.off && hypot(X - this.x, Y - this.y + 13) < 21;
        },
        tap(T) {
          this.say = T;
          const n = this.n++ % 5;
          this.pose = ['hoot', 'tilt', 'round', 'wink', 'hoot'][n];
          if (n && play.talk('owl', this.x, this.y - 24, 4)) return;
          play.noise(n === 2 ? 'creak' : 'hoot', this.x, { m: n % 3 });
          if (n === 0 || n === 4) play.float('ask', this.x + 10, this.y - 24, INKS[0], 1);
          if (n === 0) play.tell('owl', 4, 60);
          if (n === 4) play.in(1.5, (Z) => this.leave(Z));
        }
      });
    }
    add.owl = owl;
    // done with
    play.high.push({
      step() {
        for (let i = play.high.length - 1; i >= 0; i--) if (play.high[i].done) play.high.splice(i, 1);
      }
    });
    void CH;
  };

  /* ================= everybody who comes by ================= */

  QH.visitors = function (play, add, game) {
    const { stage, street } = play,
      { flock } = play,
      sky = stage.sky;
    const side = () => (random() < 0.5 ? 1 : -1),
      has = (...l) => l.map((n) => play.art.has(n, 3)).every(Boolean),
      middle = () => play.L.W / 2;
    // Whoever comes by is closer to us than the house is.
    const BIG = () => 1.22 * stage.big;
    // The smallest are a little larger than life: small fingers have to find them.
    const SIZE = { penguin: 1.28, hedgehog: 1.35, dach: 1.2, squirrel: 1.2 };
    const walker = (o) => {
      const w = new Walker(play, { ...o, k: (o.k || 1) * (SIZE[o.kind] || 1) * BIG() });
      if (w.x === undefined) w.x = QH.edge(stage, w.way, w.wide);
      return play.enter(w);
    };
    // Everybody looks.
    const point = (t, x) => {
      for (const k of street.kids) if (!k.busy) k.play(['point'], t, 1.8, { way: x > k.x ? 1 : -1 });
    };

    const E = {}; // name -> { need: pictures, go: (t) => how long it takes }

    /* ---------- Father Christmas, on time ---------- */

    E.sleigh = {
      need: ['sleigh-0', 'reindeer-0', 'present-red'],
      go(t) {
        const way = side(),
          b = stage.box,
          y = max(b.y0 + 108, -190),
          n = 4,
          k = 1.5,
          x0 = way > 0 ? b.x0 - 90 : b.x1 + 90,
          x1 = way > 0 ? b.x1 + 330 : b.x0 - 330,
          d = 10;
        play.tell('sleigh', 6, 0);
        for (let i = 0; i < 9; i++) play.noise('jingle', lerp(x0, x1, i / 9), { m: i % 3, in: i, v: 0.8 });
        play.noise('hoho', middle(), { in: 3.4 });
        const drops = [0.3, 0.45, 0.6, 0.72].map((u) => ({ u, x: 0 }));
        play.in(1.4, (T) => point(T, middle()));
        play.soar({
          t,
          kind: 'sleigh',
          x: x0,
          y,
          at(T, lag) {
            const u = (T - this.t - lag) / d;
            return [lerp(x0, x1, u), y - sin(clamp(u, 0, 1) * PI) * 26 + sin((T - lag) * 2.1) * 9];
          },
          step(T) {
            const u = (T - this.t) / d;
            [this.x, this.y] = this.at(T, 0);
            for (const q of drops)
              if (!q.done && u > q.u) {
                q.done = true;
                const X = clamp(this.x, 60, play.L.W - 60);
                add.present(X, this.y + 30, play.L.GY + between(30, 80), T);
                play.noise('whizz', X, { v: 0.35 });
              }
            return u < 1;
          },
          draw(g, art, T) {
            const v = 0.36,
              pos = [];
            for (let i = 0; i < n; i++) pos.push(this.at(T, -((i + 1) * 0.36 * (1720 / abs(x1 - x0)) + 0.16)));
            const s = this.at(T, 0),
              rein = (nm, p) => {
                const q = art.pt(nm, 'rein') || [0, -12];
                return [p[0] + q[0] * way * k, p[1] + q[1] * k];
              };
            let from = rein('sleigh-0', s);
            for (let i = 0; i < n; i++) {
              const a = rein('reindeer-0', pos[i]);
              g.line(from[0], from[1], a[0], a[1], 1.2, [0.6, 0.35, 0.15], 0.9, 0);
              from = a;
            }
            for (let i = 0; i < n; i++) {
              const nm = (i === n - 1 ? 'reindeer-red-' : 'reindeer-') + (floor(T * 9 + i * 1.3) % 4);
              art.draw(nm, pos[i][0], pos[i][1], { sx: way * k, sy: k, lit: 2, tint: [3, 2.8, 2.5] });
              if (i === n - 1) {
                const q = art.pt(nm, 'nose') || [20, -20];
                g.glow(pos[i][0] + q[0] * way * k, pos[i][1] + q[1] * k, 15, [1.8, 0.25, 0.15], 0.9);
              }
            }
            art.draw('sleigh-' + (floor(T * 3) & 1), s[0], s[1], { sx: way * k, sy: k, lit: 2, tint: [3, 2.8, 2.5] });
            if (T - (this.p || 0) > v * 0.1) {
              this.p = T;
              flock.add('front', { b: 'spark', x: s[0] - way * 40 + between(-8, 8), y: s[1] + between(-14, 6), vx: -way * 20, vy: between(4, 22), t: T, d: between(0.8, 1.7), s: between(7, 15), s1: 2, c: pick(INKS), add: 1, spin: 2 });
            }
          },
          over(X, Y) {
            return abs(X - this.x - way * 110) < 200 && abs(Y - this.y + 24) < 46;
          },
          tap(T) {
            play.noise('hoho', this.x);
            add.present(clamp(this.x, 60, play.L.W - 60), this.y + 30, play.L.GY + between(30, 80), T);
          }
        });
        return 14;
      }
    };
    /* ---------- Father Christmas, not on time ---------- */

    E.santa = {
      need: ['santa-legs-0', 'santa-pop-0'],
      go(t) {
        const l = add.pots.l.slice().sort((a, b) => b.y - a.y),
          o = l[0];
        if (!o || o.stuck) return 0;
        o.stuck = true;
        play.noise('rumble', o.x, { v: 0.5 });
        play.noise('hoho', o.x, { in: 0.6, rate: 0.85, v: 0.6 });
        play.tell('santa', 6, 0);
        play.puff(o.x, o.y, 8, 'sky', 1.2, [0.4, 0.4, 0.45]);
        const s = {
          kind: 'santa',
          t,
          pop: 0,
          n: 0,
          back(g, art, T) {
            const a = T - this.t,
              k = 1.2;
            if (!this.pop) {
              const u = ease(clamp(a / 0.8, 0, 1)),
                f = T - (this.hit || -9) < 0.7 ? 14 : 5;
              art.draw('santa-legs-' + [0, 1, 2, 1][floor(T * f) % 4], o.x + sin(T * f) * 1.4, o.y + 3 + (1 - u) * 34, { sx: k, sy: k, rot: 0.06 * sin(T * f * 0.7) });
            } else {
              const b = T - this.pop,
                u = b < 0.25 ? ease(b / 0.25) : b > 8 ? 1 - ease((b - 8) / 0.6) : 1;
              art.draw('santa-pop-' + (floor(T * 4) & 1), o.x, o.y + 3 + (1 - u) * 40, { sx: k, sy: k * (1 + 0.08 * wob(b, 16, 3)) });
            }
          },
          step(T) {
            if (this.pop ? T - this.pop > 8.6 : T - this.t > 30) {
              const i = play.wall.indexOf(this);
              if (i >= 0) play.wall.splice(i, 1);
              o.stuck = false;
              if (!this.pop) play.noise('pop', o.x, { m: 0 });
              play.puff(o.x, o.y, 8, 'sky', 1.3, [0.5, 0.5, 0.55]);
            }
          },
          over: (x, y) => abs(x - o.x) < 30 && y < o.y + 10 && y > o.y - 60,
          tap(T) {
            this.hit = T;
            this.n++;
            if (this.pop) {
              play.noise('hoho', o.x);
              add.present(clamp(o.x + between(-160, 60), 60, play.L.W - 60), o.y - 20, play.L.GY + between(30, 80), T);
              return;
            }
            if (this.n < 3) {
              play.noise('squeak', o.x, { m: this.n, rate: 0.6 });
              play.noise('giggle', o.x, { m: 3, rate: 0.8 });
              play.puff(o.x, o.y, 3, 'sky', 0.8, [0.5, 0.5, 0.55]);
              return;
            }
            this.pop = T;
            play.noise('pop', o.x, { m: 0 });
            play.noise('hoho', o.x, { in: 0.5 });
            play.puff(o.x, o.y, 14, 'sky', 1.7, [0.35, 0.35, 0.4]);
            play.sparks(o.x, o.y - 20, 16, INKS[0], 110);
          }
        };
        play.wall.unshift(s);
        return 12;
      }
    };

    /* ---------- a polar bear on a bicycle ---------- */

    E.bear = {
      need: ['bear-bike-0'],
      go(t) {
        const way = 1,
          w = walker({ kind: 'bear', walk: 'bear-bike', n: 4, v: 92, way, y: play.L.GY + 72, tall: 64, wide: 62, trail: 9, foot: 0.35, stride: 40 });
        play.noise('bikebell', 0, { m: 0 });
        play.noise('bikebell', 0, { m: 1, in: 0.4 });
        for (let i = 0; i < 6; i++) play.noise('spin', w.x, { in: i * 2, v: 0.35 });
        play.in(2.6, () => play.tell('bear', 6, 0));
        w.picture = (T) => (T - (w.greet || -9) < 1.5 ? 'bear-wave' : 'bear-bike-' + (floor(w.phase * 4) % 4));
        w.think = (T) => {
          if (!w.met && abs(w.x - street.kids[0].x) < 90) {
            w.met = true;
            w.greet = T;
            play.noise('growl', w.x, { m: 1, rate: 0.8 });
            for (const k of street.kids) if (!k.busy) k.play(['wave-0', 'wave-1'], T, 2, { fps: 5 });
          }
        };
        w.tap = (T) => {
          w.greet = T;
          w.hop = T;
          w.v = min(220, w.v + 30);
          play.noise('bikebell', w.x, { m: 1 });
          play.noise('growl', w.x, { m: 0, rate: 0.8, in: 0.15 });
          play.notes(w.x, w.y - 60 * w.k, 2);
        };
        void t;
        return 14;
      }
    };

    /* ---------- a unicorn out for a walk ---------- */

    E.unicorn = {
      need: ['unicorn-walk-0', 'unicorn-look'],
      go() {
        const way = side(),
          w = walker({ kind: 'unicorn', walk: 'unicorn-walk', n: 6, v: 56, way, y: play.L.GY + 48, tall: 78, wide: 74, rest: ['unicorn-look'], trail: 17, foot: 0.7 });
        const horn = () => {
          const q = play.art.pt('unicorn-look', 'horn') || [24, -72];
          return [w.x + q[0] * way * w.k, w.y + q[1] * w.k];
        };
        w.onwalk = (T) => {
          // flowers grow where it has been
          if (T - (w.f || 0) > 0.62) {
            w.f = T;
            const x = w.x - way * 24,
              y = w.y + between(-4, 5);
            flock.add('wall', { b: 'daisy', x, y, t: T, d: 16, s: between(9, 13), c: pick([[1.5, 1.45, 1.4], [1.6, 0.8, 1.1], [0.9, 1.1, 1.7]]), lit: 1, pop: 0.5, rot: random() * 6 });
            play.note('harp', w.x, 63, (w.i = (w.i || 0) + 1) % 9, { v: 0.45 });
          }
          if (T - (w.h || 0) > 0.16) {
            w.h = T;
            play.noise('hoof', w.x, { m: (w.c = !w.c) ? 0 : 1, v: 0.35, rate: between(0.95, 1.05) });
          }
        };
        w.think = (T) => {
          if (!w.stood && abs(w.x - middle()) < 6) {
            w.stood = true;
            w.stop = T + 3.4;
            play.tell('unicorn', 6, 0);
            play.noise('sparkle', w.x);
          }
          if (random() < 0.12) {
            const [x, y] = horn();
            flock.add('front', { b: 'spark', x, y, vx: between(-20, 20), vy: between(-24, 6), t: T, d: 1, s: between(8, 15), s1: 2, c: pick(INKS), add: 1, spin: 2 });
          }
        };
        w.tap = (T) => {
          w.stop = T + 1.6;
          w.n2 = (w.n2 || 0) + 1;
          w.rest = [w.n2 % 2 ? 'unicorn-rear' : 'unicorn-bow'];
          play.in(1.6, () => (w.rest = ['unicorn-look']));
          play.noise('neigh', w.x, { m: w.n2 % 2 });
          const [x, y] = horn();
          for (let i = 0; i < 5; i++) play.in(i * 0.09, () => play.sparks(x, y, 7, INKS[i], 130));
          for (let i = 0; i < 8; i++) play.note('harp', w.x, 60, i, { at: next(T, SIX) + i * SIX * 0.5, v: 0.7 });
        };
        return 20;
      }
    };

    /* ---------- a dachshund, all of it ---------- */

    E.dach = {
      need: ['dach-front-0', 'dach-mid', 'dach-back-0'],
      go() {
        const way = 1,
          y = play.L.GY + 80,
          len = floor(between(7, 12));
        const w = walker({ kind: 'dach', walk: 'dach-front', n: 4, v: 78, way, y, tall: 34, wide: 40, stride: 26 });
        w.len = 1 + len;
        const K = w.k;
        play.noise('yip', w.x, { m: 0 });
        play.in(5, () => play.tell('dach', 6, 0));
        w.step = function (T, dt) {
          if (T >= this.stop) {
            this.x += this.v * dt;
            this.phase = (this.phase + (this.v * dt) / (26 * K)) % 1;
          }
          if (T > (this.pat || 0)) {
            this.pat = T + 0.13;
            play.noise('step', this.x - random() * 200, { m: 0, v: 0.4 });
          }
          return this.x - (this.len + 2) * 40 * K < max(stage.box.x1, play.L.W) + 60;
        };
        w.draw = function (g, art, T) {
          const f = floor(this.phase * 4) % 4,
            bark = T - (this.hit || -9) < 0.5,
            wave = (i) => 1.8 * sin(this.phase * PI * 2 - i * 0.7) + 7 * wob(T - (this.hit || -9) - i * 0.05, 14, 2.6);
          const edge = -(art.size('dach-front-0')[0] / 2 || 20),
            a = art.info('dach-front-0'),
            cut = art.at['dach-front-0'] ? art.at['dach-front-0'][5] : edge;
          void a;
          g.push();
          g.move(this.x, this.y);
          g.scale(K, K);
          g.move(-this.x, -this.y);
          QH.shadow(g, this.x, this.y, 18, 0.5, stage.dawn);
          const x = this.x + cut + 1;
          for (let i = 0; i < this.len; i++) {
            // (the origin of a piece is its hind end)
            const Y = this.y - wave(i + 1),
              A = Math.atan2(wave(i + 1) - wave(i), 40);
            art.draw('dach-mid', x - 40 * (i + 1), Y, { rot: A, sx: 1.03 });
            if (i % 2) QH.shadow(g, x - 40 * i, this.y, 24, 0.28, stage.dawn);
          }
          const bx = x - 40 * this.len,
            r = art.at['dach-back-0'] ? art.at['dach-back-0'][5] + art.size('dach-back-0')[0] : 20;
          QH.shadow(g, bx - r, this.y, 18, 0.5, stage.dawn);
          art.draw('dach-back-' + ((f + 2) % 4), bx - r + 1, this.y - wave(this.len));
          art.draw(bark ? 'dach-bark' : 'dach-front-' + f, this.x, this.y - wave(0));
          g.pop();
        };
        w.over = function (X, Y) {
          return X < this.x + 26 * K && X > this.x - (this.len + 1.5) * 40 * K && Y < this.y + 8 && Y > this.y - 40 * K;
        };
        w.tap = function (T, X) {
          this.hit = T;
          // the further back, the later it notices
          const late = (this.x - X) / 400;
          if (X > this.x - 20 && play.talk('dog', this.x, this.y - 34 * K, 2)) return (this.stop = T + 1.2);
          play.note('twang', X, 40, floor(late * 7), { v: 0.7 });
          play.in(late, () => play.noise('yip', this.x, { m: floor(random() * 3) }));
          this.len = min(26, this.len + 1);
          play.float('heart', X, this.y - 34 * K, INKS[1], 2);
        };
        return 16;
      }
    };

    /* ---------- a penguin with a suitcase ---------- */

    E.penguin = {
      need: ['penguin-walk-0', 'penguin-bow'],
      go() {
        const way = side(),
          w = walker({ kind: 'penguin', walk: 'penguin-walk', n: 4, v: 38, way, y: play.L.GY + 54, tall: 42, wide: 26, rest: ['penguin-bow'], trail: 9, foot: 0.5, stride: 22 });
        w.think = (T) => {
          const k = street.kids[way > 0 ? 0 : 1];
          if (!w.asked && abs(w.x - (k.x - way * 56 * stage.big)) < 5) {
            w.asked = true;
            w.stop = T + 2.6;
            play.noise('talk', w.x, { m: 7 });
            play.float('ask', w.x, w.y - 46 * w.k, INKS[0], 2);
            play.tell('penguin', 6, 0);
            for (const q of street.kids) if (!q.busy) q.play(['point'], T + 1.4, 1.8, { way });
          }
          if (w.slide) {
            w.v = min(330, w.v + 420 * 0.016);
            if (random() < 0.4) street.crumbs(w.x - way * 16, w.y, T, 2, 26, 50);
          }
        };
        const pic = w.picture.bind(w);
        w.picture = (T) => (w.slide ? 'penguin-slide' : pic(T));
        w.tap = (T) => {
          w.k2 = (w.k2 || 0) + 1;
          if (!w.slide && w.k2 === 1 && play.talk('penguin', w.x, w.y - 42 * w.k, 7)) return;
          if (w.k2 > 1) {
            w.slide = true;
            w.stop = 0;
            w.v = 150;
            play.noise('skid', w.x);
            play.noise('hey', w.x, { v: 0.6 });
          } else {
            w.stop = T + 1.4;
            w.hop = T;
            play.noise('squeak', w.x, { m: 0, rate: 0.7 });
          }
        };
        return 18;
      }
    };

    /* ---------- hedgehogs ---------- */

    E.hedgehog = {
      need: ['hedgehog-walk-0', 'hedgehog-ball'],
      go() {
        const way = side();
        for (let i = 0; i < 3; i++) {
          const s = [1.15, 0.82, 0.64][i],
            w = walker({ kind: 'hedgehog', walk: 'hedgehog-walk', n: 4, v: 32, way, y: play.L.GY + 68 + i * 4, tall: 22, wide: 32, k: s, x: QH.edge(stage, way, 40) - way * (i ? 46 + i * 44 : 0), trail: 8, foot: 0.35, stride: 18 });
          const k = w.k;
          w.tap = (T) => {
            if (!w.ball && play.talk('hedgehog', w.x, w.y - 24 * k, 5)) return;
            w.ball = T;
            w.stop = T + 2.4;
            w.dir = way * between(40, 150);
            play.noise('boing', w.x, { m: i + 1 });
            play.noise('squeak', w.x, { m: i, in: 0.1 });
          };
          const draw = w.draw.bind(w);
          w.draw = (g, art, T) => {
            const a = T - (w.ball || -99);
            if (a > 2.4) return draw(g, art, T);
            if (a > 1.7) return art.draw('hedgehog-peek', w.x, w.y, { sx: k * way, sy: k });
            w.x += (w.dir * (1 - a / 1.7) * 0.016 * 1.4);
            QH.shadow(g, w.x, w.y, 13 * k, 0.5, stage.dawn);
            art.draw('hedgehog-ball', w.x, w.y - 11 * k - abs(sin(a * 7)) * 22 * exp(-a * 1.6), { rot: (a * w.dir) / (11 * k), sx: k, sy: k });
          };
        }
        play.in(4, () => play.tell('hedgehog', 6, 0));
        return 16;
      }
    };

    /* ---------- that was somebody's nose ---------- */

    E.squirrel = {
      need: ['squirrel-run-0', 'squirrel-carrot', 'squirrel-off-0', 'snowman-base'],
      go() {
        const s = add.snowman;
        if (!s.nose || s.off) return 0;
        const from = play.L.at.tree.x,
          way = s.X > from ? 1 : -1;
        const w = walker({ kind: 'squirrel', walk: 'squirrel-run', n: 3, v: 105, way, x: from, y: s.y + 3, tall: 26, wide: 30, stride: 30, sh: 0.4 });
        w.lift = 60;
        w.think = (T, dt) => {
          if (w.state === undefined) {
            w.lift = max(0, w.lift - 90 * dt);
            if (abs(w.x - s.X) < 8) {
              w.state = 1;
              w.t1 = T;
              w.stop = T + 1.5;
              play.noise('chirp', w.x, { m: 0 });
            }
          } else if (w.state === 1) {
            // up he goes
            const u = clamp((T - w.t1) / 0.6, 0, 1);
            w.lift = ease(u) * 62;
            if (u === 1 && s.nose) {
              s.nose = 0;
              s.grow = T + 26;
              s.face = 'wide';
              s.until = T + 3;
              s.hit = T;
              play.noise('pop', w.x, { m: 1 });
              play.noise('gasp', w.x, { in: 0.1 });
              play.tell('squirrel', 6, 0);
            }
            if (T > w.t1 + 1.4) {
              w.state = 2;
              w.walk = 'squirrel-off';
              w.way = -way;
              w.v = 150;
            }
          } else {
            w.lift = max(0, w.lift - 150 * dt);
            if (!w.sat && abs(w.x - street.mid) < 30) {
              w.sat = true;
              w.stop = T + 2.2;
              play.noise('chirp', w.x, { m: 1 });
            }
          }
        };
        w.rest = ['squirrel-carrot'];
        w.tap = (T) => {
          play.noise('chirp', w.x, { m: 1 });
          w.hop = T;
          w.stop = 0;
          if (w.state === 2) w.v = 210;
        };
        return 12;
      }
    };

    /* ---------- carol singers ---------- */

    E.carol = {
      need: ['star-walk-0', 'king-walk-0', 'angel-walk-0', 'turon-walk-0'],
      go(t) {
        const way = 1,
          who = ['star', 'king', 'angel', 'turon'],
          y = play.L.GY + 40,
          stopAt = play.L.wide ? middle() + 130 : middle() + 120,
          L = [];
        for (let i = 0; i < 4; i++) {
          const w = walker({ kind: 'carol', walk: who[i] + '-walk', n: 4, v: 80, way, y: y + (i % 2) * 5, tall: 74, wide: 34, x: QH.edge(stage, way, 40) - (i * 47 + (i === 3 ? 16 : 0)) * BIG(), rest: [who[i] + '-sing-0', who[i] + '-sing-1'], trail: 15, foot: 0.6, fps: 3 });
          w.i = i;
          L.push(w);
          w.tap = (T) => {
            w.hop = T;
            const m = [67, 63, 72, 41][i];
            if (i === 3) {
              play.noise('clank', w.x);
              play.noise('neigh', w.x, { m: 1, rate: 0.8 });
            } else play.note('la', w.x, m, 0);
            play.notes(w.x, w.y - 70 * w.k, 3);
          };
        }
        const lead = L[0];
        lead.think = (T) => {
          if (!lead.sung && lead.x > stopAt) {
            lead.sung = true;
            const t0 = next(T + 0.2, BEAT * 2),
              secs = BAR * 3 + (t0 - T);
            for (const w of L) w.stop = T + secs;
            sing(t0, L);
            play.tell('carol', 7, 0);
            for (const k of street.kids) if (!k.busy) dance(k, 10);
          }
        };
        const dance = add.dance;
        lead.over_ = null;
        const draw = lead.draw.bind(lead);
        lead.draw = (g, art, T) => {
          draw(g, art, T);
          const q = art.pt(lead.picture(T), 'top') || art.pt('star-walk-0', 'top') || [6, -96],
            x = lead.x + q[0] * way * lead.k,
            Y = lead.y + q[1] * lead.k - (T - lead.hop < 0.6 ? sin(((T - lead.hop) / 0.6) * PI) * 12 : 0);
          g.glow(x, Y, 60, [1.3, 0.9, 0.4], 0.4);
          stage.spot(x, Y, 46, [1, 0.7, 0.3], 0.5);
          art.draw('carol-star', x, Y, { rot: T * (T < lead.stop ? 1.7 : 0.6), tint: [1.5, 1.4, 1.2], sx: lead.k, sy: lead.k });
        };
        void t;
        return 24;
      }
    };
    // The tune of the house, in three parts, with a drum and the bell round the goat's neck.
    function sing(t0, L) {
      const tune = [0, 2, 3, 2, 4, 3, 2, 0, 1, 2, 3, 5, 4, 3, 2, 1, 2, 0];
      const step = (BAR * 3) / tune.length;
      tune.forEach((n, i) => {
        const at = t0 + i * step;
        play.note('la', L[0].x, 67, n, { at, v: 0.85 });
        if (i % 2 === 0) play.note('la', L[1].x, 60, n, { at, v: 0.6 });
        if (i % 3 === 0) play.note('la', L[2].x, 72, n, { at, v: 0.5 });
      });
      for (let i = 0; i < 12; i++) {
        play.noise('jingle', L[3].x, { m: i % 3, at: t0 + i * BEAT, v: 0.6 });
        if (i % 2 === 0) play.noise('drum', L[3].x, { m: 0, at: t0 + i * BEAT, v: 0.6 });
        play.in(max(0, t0 + i * BEAT - play.clock()), () => play.notes(L[i % 3].x, L[0].y - 78 * L[0].k, 1));
      }
    }

    /* ---------- a small dragon ---------- */

    E.dragon = {
      need: ['dragon-fly-0', 'dragon-sit-0', 'dragon-fire'],
      go(t) {
        const L = play.L,
          seat = [L.W * (L.wide ? 0.62 : 0.55), CH + CORN - 21],
          from = [stage.box.x1 + 60, seat[1] - 220];
        play.noise('flap', from[0], { m: 1 });
        play.in(2.2, () => play.tell('dragon', 6, 0));
        const K = 1.7;
        play.soar({
          kind: 'dragon',
          t,
          x: from[0],
          y: from[1],
          fire: -9,
          n: 0,
          way: -1,
          step(T) {
            const u = (T - this.t) / 3;
            if (this.off) {
              const v = (T - this.off) / 3.4;
              this.x = lerp(seat[0], stage.box.x0 - 90, v);
              this.y = seat[1] - sin(v * 2) * 130 + sin(T * 6) * 7;
              this.way = -1;
              return v < 1;
            }
            if (u < 1) {
              this.x = lerp(from[0], seat[0], ease(u));
              this.y = lerp(from[1], seat[1], ease(u)) + sin(T * 7) * 9 * (1 - u);
              if (T > (this.f || 0)) {
                this.f = T + 0.42;
                play.noise('flap', this.x, { m: 0, v: 0.6 });
              }
            } else if (!this.sat) {
              this.sat = T;
              this.way = 1;
              play.in(1, (Z) => this.tap(Z));
            } else if (T - this.sat > 17) {
              this.off = T;
              play.noise('flap', this.x, { m: 1 });
            }
            return true;
          },
          draw(g, art, T) {
            const a = T - this.fire;
            if (!this.sat || this.off) return art.draw('dragon-fly-' + (floor(T * 9) % 4), this.x, this.y, { sx: this.way * K, sy: K });
            const p = a >= 0 && a < 0.55 ? 'dragon-puff' : a >= 0.55 && a < 1.7 ? 'dragon-fire' : 'dragon-sit-' + (floor(T * 1.6) & 1);
            art.draw(p, this.x, this.y, { sx: this.way * K, sy: K });
            if (a >= 0.55 && a < 1.7) {
              const q = art.pt('dragon-fire', 'mouth') || [14, -18],
                X = this.x + q[0] * this.way * K,
                Y = this.y + q[1] * K,
                k = min(1, (a - 0.55) * 7, (1.7 - a) * 4) * K;
              for (let i = 0; i < 3; i++) QH.bits.draw(g, 'flame', X + this.way * (13 + i * 5) * k, Y + sin(T * 40 + i) * 1.4, (15 - i * 3) * k, (44 - i * 9) * k, [[2, 0.6, 0.12], [2, 1.1, 0.25], [2.2, 1.9, 0.9]][i], 0.9, { rot: (this.way * PI) / 2, add: 1 });
              g.glow(X + this.way * 18, Y, 60, [1.6, 0.7, 0.2], 0.4 * k);
              stage.spot(X + this.way * 24, Y, 60, [1, 0.45, 0.12], 0.9 * k);
            }
          },
          over(X, Y) {
            return !this.off && hypot(X - this.x, Y - this.y + 13 * K) < 25 * K;
          },
          tap(T) {
            if (T - this.fire < 1.7) return;
            this.fire = T;
            this.n++;
            if (this.sat) this.sat = max(this.sat, T - 9);
            if (this.n % 3 === 0) {
              // hiccups
              this.fire = -9;
              play.noise('sneeze', this.x, { m: 0 });
              play.puff(this.x + 16 * this.way * K, this.y - 18 * K, 5, 'front', 0.8);
              return;
            }
            play.noise('fwoosh', this.x, { in: 0.55 });
            play.noise('giggle', this.x, { m: 1, in: 1.7 });
          }
        });
        return 22;
      }
    };

    /* ---------- a sheep in a balloon ---------- */

    E.balloon = {
      need: ['balloon-trip'],
      go(t) {
        const way = side(),
          b = stage.box,
          x0 = way > 0 ? b.x0 - 60 : b.x1 + 60,
          x1 = way > 0 ? b.x1 + 80 : b.x0 - 80,
          d = 30,
          K = 1.45;
        play.in(4, () => play.tell('balloon', 6, 0));
        play.soar({
          kind: 'balloon',
          t,
          x: x0,
          y: 0,
          up: 0,
          step(T, dt) {
            const u = (T - this.t) / d;
            this.up += ((this.lift || 0) - this.up) * (1 - exp(-dt / 0.8));
            this.lift = (this.lift || 0) * exp(-dt / 5);
            this.x = lerp(x0, x1, u) + stage.snow.gust * 30;
            this.y = max(b.y0 + 24 + 122 * K, -50) + sin(T * 0.6) * 12 - this.up;
            return u < 1;
          },
          draw(g, art, T) {
            // (by night there is a lamp in it)
            const l = [3.2, 3, 2.8].map((c) => lerp(c, 1.25, stage.dawn)),
              f = max(0, 1 - (T - (this.hit || -9)) / 0.8);
            art.draw('balloon-trip', this.x, this.y, { rot: 0.05 * sin(T * 0.9) + 0.1 * wob(T - (this.hit || -9), 7, 1.5), lit: 2, tint: l, sx: K, sy: K });
            g.glow(this.x, this.y - 30 * K, 40 * K, [1.6, 0.8, 0.25], 0.12 * (1 - stage.dawn) + 0.6 * f);
          },
          over(X, Y) {
            return abs(X - this.x) < 44 * K && Y < this.y + 10 && Y > this.y - 122 * K;
          },
          tap(T) {
            this.hit = T;
            this.lift = (this.lift || 0) + 60;
            this.n = (this.n || 0) + 1;
            play.noise('fwoosh', this.x);
            play.note('toot', this.x, 48, this.n % 4, { in: 0.25 });
            if (this.n % 2) add.toy(pick(['balloon-red', 'balloon-yellow', 'balloon-blue']), this.x, this.y + 10, T);
            else play.lumps(this.x, this.y, 3, 10, play.L.GY + 20);
          }
        });
        return 16;
      }
    };

    /* ---------- lights in the sky ---------- */

    E.aurora = {
      need: [],
      go() {
        sky.auroraWant = 1;
        play.tell('aurora', 6, 0);
        for (let i = 0; i < 16; i++) play.note('harp', middle() + (i - 8) * 60, 55, [0, 2, 4, 6, 7, 6, 4, 2][i % 8] + (i > 7 ? 1 : 0), { at: next(play.clock(), BEAT) + i * BEAT, v: 0.4 });
        play.in(24, () => (sky.auroraWant = 0));
        point(play.clock(), sky.moon.x);
        return 16;
      }
    };
    E.fireworks = {
      need: [],
      go(t) {
        play.tell('fireworks', 6, 0);
        const { vw, vh } = sky;
        for (let i = 0; i < 9; i++) play.in(i * 0.75 + random() * 0.4, (T) => rocket(vw * between(0.05, 0.95), vh * between(0.1, 0.36), T));
        play.in(1, (T) => point(T, middle() + 200));
        void t;
        return 10;
      }
    };
    // A rocket to a place on the sky (in its own pixels).
    function rocket(X, Y, t) {
      const x = stage.rest.wx(X),
        y = stage.rest.wy(Y),
        c = pick(INKS),
        c2 = pick(INKS),
        kind = floor(random() * 3),
        y0 = play.L.GY - 120;
      play.noise('whizz', x, { v: 0.4 });
      flock.add('front', { b: 'spark', x, y: y0, vy: (y - y0) / 0.8, t, d: 0.8, s: 14, s1: 7, c: [1.8, 1.4, 0.8], add: 1, spin: 6, fade: 20 });
      for (let i = 0; i < 12; i++) flock.add('front', { b: 'spark', x: x + between(-2, 2), y: lerp(y0, y, i / 12), vy: 14, t: t + (0.8 * i) / 12, d: 0.6, s: 7, s1: 2, c: [1.5, 0.9, 0.4], add: 1 });
      play.in(0.8, (T) => {
        play.noise('bang', x, { m: floor(random() * 3), v: 0.7 });
        const n = kind === 2 ? 60 : 52,
          R = between(330, 470);
        stage.spot(x, y, 260, c, 1.1);
        flock.add('front', { b: 'spark', x, y, t: T, d: 0.35, s: 250, s1: 60, c: [1.6, 1.5, 1.3], add: 1, spin: 1 });
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI * 2,
            v = kind === 1 ? R * (0.72 + 0.28 * cos(a * 5)) : kind === 2 ? R * [1, 0.68, 0.36][i % 3] : R * (0.35 + 0.65 * Math.sqrt(random())),
            far = between(1.4, 2.3);
          flock.add('front', { b: 'spark', x, y, vx: cos(a) * v, vy: sin(a) * v, g: 70, drag: 1.9, t: T, d: far, s: between(24, 36), s1: 10, c: (kind === 2 ? i % 3 : i % 2) ? c : c2, add: 1, spin: 3, tail: 0.2, fade: 2.4 });
          // and what is left of it glitters on the way down
          if (i % 2) flock.add('front', { b: 'spark', x: x + (cos(a) * v * 0.88) / 1.9, y: y + (sin(a) * v * 0.88) / 1.9 + 24, vx: between(-12, 12), vy: 26, g: 34, t: T + far * 0.62, d: between(0.7, 1.5), s: between(14, 26), s1: 4, c: [1.7, 1.55, 1.2], add: 1, blink: between(16, 30), k: i });
        }
        game.flash(c, 0.2);
      });
    }
    add.rocket = rocket;
    E.comet = {
      need: [],
      go(t) {
        add.comet(t);
        play.in(0.9, (T) => add.comet(T));
        return 5;
      }
    };

    /* ---------- a fuse ---------- */

    E.dark = {
      need: [],
      ok: () => stage.order.filter((w) => w.awake).length > 2 && play.phase() === 'night',
      go(t) {
        play.noise('clank', middle(), { v: 0.6 });
        play.noise('zip', middle(), { m: 1 });
        game.fuse(t, 3.6);
        play.tell('dark', 5, 0);
        play.in(0.5, () => play.noise('gasp', middle()));
        play.in(1.4, () => play.noise('boo', middle(), { v: 0.7 }));
        play.in(3.6, () => {
          play.noise('hey', middle());
          play.noise('pop', middle(), { m: 3 });
          for (const k of street.kids) add.cheer(k);
        });
        return 6;
      }
    };

    /* ---------- a snowball with ambitions ---------- */

    E.ball = {
      need: ['ball-big'],
      go(t) {
        const way = 1,
          b = stage.box,
          y = play.L.GY + 58,
          o = {
            kind: 'ball',
            x: min(b.x0, 0) - 40,
            y,
            k: 0.35,
            a: 0,
            v: 150,
            step(T, dt) {
              if (this.burst) return T - this.burst < 0.05;
              this.x += this.v * dt * way;
              this.k = min(2.6, this.k + dt * 0.34);
              this.a += (this.v * dt) / (22 * this.k);
              if (T > (this.r || 0)) {
                this.r = T + 0.3;
                play.noise('crunch', this.x, { m: 0, v: 0.5, rate: 1.2 - this.k * 0.3 });
                street.dent(this.x, this.y + 1, 7 * this.k, T);
              }
              for (const k of street.kids)
                if (!k.home && !k.gone && !k.seat && abs(k.x - this.x) < 20 * this.k + 6 && !this['h' + k.name]) {
                  // straight through, and up in the air
                  this['h' + k.name] = 1;
                  k.hop = T;
                  k.play(['cheer-1'], T, 0.8);
                  k.toss = T;
                  play.noise('boing', k.x, { m: k.off < 0 ? 1 : 2 });
                  play.noise('giggle', k.x, { m: k.off < 0 ? 0 : 1, in: 0.5 });
                }
              if (this.x > play.L.at.tree.x - 60) this.pop(T);
              return true;
            },
            pop(T) {
              if (this.burst) return;
              this.burst = T;
              play.noise('whump', this.x);
              play.noise('poof', this.x);
              play.shake(6);
              play.puff(this.x, this.y - 30, 14, 'front', 1.8);
              street.crumbs(this.x, this.y - 30, T, 40, 150, 260);
              add.tree.gust(T);
              const x = this.x;
              if (play.art.has('penguin-flap-0', 1)) {
                const w = walker({ kind: 'penguin', walk: 'penguin-walk', n: 4, v: 34, way: 1, x, y: this.y + 2, tall: 42, wide: 26, rest: ['penguin-flap-0', 'penguin-flap-1'], fps: 9, trail: 9, foot: 0.5, stride: 22 });
                w.stop = T + 2.4;
                w.hop = T;
                w.tap = (Z) => {
                  w.hop = Z;
                  play.noise('squeak', w.x, { m: 0, rate: 0.7 });
                };
              }
            },
            draw(g, art) {
              if (this.burst) return;
              QH.shadow(g, this.x, this.y, 22 * this.k, 0.6, stage.dawn);
              const r = 22 * this.k,
                c = cos(this.a),
                s = sin(this.a);
              // its picture stands on the ground, so turn it round its middle
              art.draw('ball-big', this.x - r * s * 1, this.y - r + r * c, { rot: this.a, sx: this.k, sy: this.k });
            },
            over(X, Y) {
              return !this.burst && hypot(X - this.x, Y - this.y + 22 * this.k) < 22 * this.k + 8;
            },
            tap(T) {
              this.pop(T);
            }
          };
        void t;
        play.enter(o);
        play.noise('rumble', 0, { v: 0.6 });
        return 9;
      }
    };

    /* ---------- the small ones ---------- */

    E.parade = {
      need: ['mouse-run-0'],
      go(t) {
        const o = pick(add.mice.l);
        if (!o) return 0;
        play.tell('mouse', 5, 0);
        add.mice.parade(t, o);
        return 7;
      }
    };
    E.wind = {
      need: [],
      go(t) {
        if (add.day && add.day.on) {
          // by day it does not come from the moon
          play.noise('whizz', middle(), { v: 0.6, rate: 0.5 });
          play.gust(side(), 1.5);
          play.tell('gust', 4, 0);
          return 4;
        }
        add.moon.awake = t + 12;
        add.moon.sneeze(t);
        return 6;
      }
    };
    E.ginger = {
      need: ['ginger-run-0', 'baker-0'],
      ok: () => !street.shutterWant,
      go(t) {
        add.bakery.open(t, 14);
        play.in(1.6, (T) => add.ginger(T));
        return 12;
      }
    };
    E.rabbits = {
      need: ['rabbit-up'],
      go(t) {
        const l = add.mounds.filter((m) => !m.none),
          t0 = next(t, BEAT);
        for (let i = 0; i < l.length * 3; i++)
          play.in(t0 - t + i * BEAT * 0.5, (T) => {
            const m = l[(i * 2 + floor(i / l.length)) % l.length];
            m.who = 'rabbit';
            m.t0 = T - (T - m.t0 < 5 ? 1.2 : 0);
            play.note('marimba', m.x, 60, m.i * 2, { v: 0.8 });
            play.noise('pop', m.x, { m: m.i, v: 0.5 });
            street.crumbs(m.x, m.y - 4, T, 6, 60);
          });
        play.tell('rabbit', 5, 0);
        return 10;
      }
    };
    E.pigeons = {
      need: ['pigeon-sit'],
      go(t) {
        add.pigeons.come(t);
        play.noise('flap', play.L.at.bench.x, { m: 1 });
        return 5;
      }
    };
    E.owl = {
      need: ['owl-fly-0'],
      ok: () => !!sky.bellAt,
      go(t) {
        add.town.ring(t);
        return 9;
      }
    };
    E.neon = {
      need: [],
      go(t) {
        const t0 = next(t, SIX);
        [0, 2, 4, 6, 8, 9, 7, 5, 3, 1, 0, 3, 6, 9].forEach((i, n) => play.in(t0 - t + n * SIX, (T) => add.neon.poke(i, T)));
        return 4;
      }
    };
    E.post = {
      need: ['paperbird-0'],
      go(t) {
        add.post.tap(t);
        play.in(0.9, (T) => add.post.tap(T + 2));
        return 6;
      }
    };
    E.cellar = {
      need: ['cellar-sing'],
      go(t) {
        const o = pick(add.cellar.l);
        add.cellar.n = 2;
        add.cellar.tap(t, o.x + 10, o.y + 8);
        return 9;
      }
    };
    E.roof = {
      need: ['lump-0'],
      go(t) {
        add.roof.tap(t, street.mid + between(-20, 20));
        return 4;
      }
    };

    /* ---------- who is next ---------- */

    const GRAND = ['sleigh', 'bear', 'unicorn', 'dach', 'carol', 'dragon', 'santa', 'fireworks', 'balloon', 'aurora', 'penguin', 'ball'],
      SMALL = ['hedgehog', 'squirrel', 'parade', 'wind', 'ginger', 'rabbits', 'pigeons', 'owl', 'neon', 'post', 'cellar', 'roof', 'comet', 'dark'],
      // By day somebody comes along the street now and then (most of them live in daystreet.js).
      // The rest only come out of the parcel: they take the two of you away from what you are doing.
      GRAND2 = ['van', 'plough', 'kulig', 'ducks', 'tram', 'dach', 'balloon'],
      SMALL2 = ['hedgehog', 'squirrel', 'wind', 'ginger', 'rabbits', 'pigeons', 'post', 'roof'],
      PARCEL = [...GRAND2, 'goal', 'bigball', 'war'],
      // who comes through the air instead of along the street
      HIGH = { sleigh: 1, dragon: 1, fireworks: 1, balloon: 1, aurora: 1, comet: 1, owl: 1, wind: 1, neon: 1, roof: 1, squirrel: 1, dark: 1 };
    const shuffle = (l) => {
      const a = l.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const ALL = { night: [GRAND, SMALL], day: [GRAND2, SMALL2], parcel: [PARCEL, SMALL2] },
      bag = { night: [[], []], day: [['van', ...shuffle(GRAND2.slice(1))], []], parcel: [[], []] };
    // Nothing comes by itself where nobody would notice.
    const seen = (name) => {
      const { cam } = stage;
      if (!stage.close) return true;
      return HIGH[name] ? cam.wy(0) < -40 : cam.wy(stage.vh * 0.86) > play.L.GY + 44;
    };
    const V = (add.visitors = {
      E,
      busy: 0,
      next: 0,
      // Something happens now. `asked` means somebody wanted a surprise, and gets one of the better ones.
      surprise(asked) {
        const t = play.clock(),
          D = add.day,
          sun = !!(D && D.on);
        // (first they have to get up; and in the evening the tram has the street to itself)
        if (sun ? !D.calm || D.eve : play.phase() === 'morning') return null;
        const when = !sun ? 'night' : asked ? 'parcel' : 'day';
        for (let tries = 0; tries < 26; tries++) {
          const n = asked || random() < (sun ? 0.55 : 0.45) ? 0 : 1;
          if (!bag[when][n].length) bag[when][n] = shuffle(ALL[when][n].filter((k) => k !== this.last));
          const list = bag[when][n],
            name = list.shift(),
            e = E[name];
          if (!e) continue;
          if ((!asked && !seen(name)) || !has(...e.need) || (e.ok && !e.ok())) {
            list.push(name);
            continue;
          }
          const d = e.go(t);
          if (!d) continue;
          this.last = name;
          this.busy = t + d;
          this.next = t + d + (sun ? between(30, 55) : between(20, 40));
          return name;
        }
        return null;
      },
      run(name) {
        const t = play.clock();
        has(...E[name].need);
        this.last = name;
        return E[name].go(t);
      },
      step(t, dt) {
        sky.aurora += (sky.auroraWant - sky.aurora) * (1 - exp(-dt / 2.2));
        if (sky.aurora < 0.002) sky.aurora = 0;
        if (!this.next) this.next = t + 26;
        if (t > this.next && t > this.busy) {
          if (play.phase() === 'dawn' || document.hidden) this.next = t + 12;
          else if (!this.surprise(false)) this.next = t + 10;
        }
      }
    });
    void OW;
    void OH;
    void sign;
    return V;
  };
})(typeof window !== 'undefined' ? window : globalThis);
