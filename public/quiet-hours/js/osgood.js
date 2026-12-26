/* Quiet Hours: Mr. Osgood gets his own back.

   Seven o'clock, the biggest drum in the world, and nobody can say a word. When
   everybody is up he carries the drum back in, fetches his broom, and sweeps the
   street until it gets dark, which is what he has been looking forward to all night.
   As long as nobody throws snow in at his own window, that is. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, sqrt, sign, random } = Math;
  const { between, INKS } = QH;
  const { seg, hill, over, jelly, plop } = QH.kit;

  // Three things that can happen to a man with a broom. (`noise`: when, what, which one, how loud)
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
      noise: [[0, 'scrub', 0], [0.4, 'scrub', 1], [0.8, 'scrub', 0], [1.2, 'scrub', 1], [1.5, 'whump', 0, 0.7], [2.6, 'brr'], [3.3, 'thud', 0], [3.35, 'hey'], [3.6, 'giggle', 1]]
    }
  ];

  // T: when he opens the door. The first BOOM is three seconds later.
  QH.drummer = function (play, add, D, T) {
    const { stage, street, art } = play;
    if (!art.has('osgood-drum-0', 1)) return null;
    const N = 12,
      first = T + 3;
    let L, k, door, IN, OUT, LANE, lo, hi, step, sweep;
    // Where everything is. (The house may change its shape while he is out.)
    const measure = () => {
      L = play.L;
      k = 1.2 * stage.big;
      door = L.door.x + L.door.w / 2;
      IN = L.GY - 2; // on the doorstep,
      OUT = L.GY + 56; // out in the street with the drum,
      LANE = L.GY + 31; // and close to the wall with the broom
      lo = L.W * 0.13;
      hi = L.W * 0.87;
      step = (art.info('osgood-drum-0').stride || 39) * k;
      sweep = (art.info('osgood-sweep-0').stride || 17) * k * 1.5;
    };
    measure();
    const now = () => play.clock();
    D.door(T + 0.15, 2.7);
    play.in(0.1, () => play.noise('patter', door, { v: 0.4 }));
    const o = {
      kind: 'osgood',
      x: door,
      y: IN,
      way: L.door.x > L.W / 2 ? -1 : 1,
      size: 0.8,
      mode: 'drum', // drum, cheer, home, inside, out, sweep, gone; and shout, rush, up if there is snow in his flat
      since: T,
      beat: 0, // how many there have been
      hit: -9,
      went: 0,
      n: 0,
      act: null,
      go(mode, t) {
        this.mode = mode;
        this.since = t;
      },
      plant() {
        const { W } = L;
        measure();
        this.x = clamp(this.x / W, 0.06, 0.94) * L.W;
        this.latch = false;
        // (whoever was upstairs is not there any more)
        if (/^(shout|rush|up|out)$/.test(this.mode)) this.go('sweep', now());
        this.y = this.mode === 'sweep' ? LANE : OUT;
        this.size = 1;
      },
      // There is snow in his flat. And he has only just swept there. False if he has no time for that.
      storm(t) {
        if (this.mode !== 'sweep' || D.eve) return false;
        this.act = null;
        this.go('shout', t);
        this.way = street.mid > this.x ? 1 : -1;
        play.noise('hey', this.x, { rate: 0.8 });
        play.noise('hey', this.x, { rate: 0.72, in: 0.75 });
        play.noise('talk', this.x, { m: 7, rate: 0.62, in: 1.1 });
        const x = clamp(this.x, 190, L.W - 190),
          y = this.y - 128 * k;
        add.cry('HEY!', 'HEJ!', x, y, 34, '#ff5a4a', 0.9);
        play.in(1, () => add.cry('THAT’S MY WINDOW!', 'TO MOJE OKNO!', x, y, 26, '#ff5a4a', 1.5));
        return true;
      },
      // All of it is out in the street again, and now he can start from the beginning. Which is not so bad.
      back(t) {
        if (this.mode !== 'up') return;
        this.go('out', t);
        this.x = door;
        D.door(t, 1.6);
        play.in(1.5, () => {
          if (this.mode === 'sweep') add.cry('AND ALL OVER AGAIN!', 'I OD NOWA!', clamp(this.x, 190, L.W - 190), this.y - 112 * k, 22, '#ffd23f', 1.6);
        });
      },
      // To the front door, and up the step. True when he is there.
      home(t, dt, pace, lane) {
        const to = door - this.x;
        if (abs(to) > 2) {
          this.way = sign(to);
          this.x += this.way * min(abs(to), pace * dt);
          this.went += pace * dt;
          this.y += (lane - this.y) * (1 - exp(-dt / 0.6));
          if (abs(to) < pace * 0.5 && !this.latch) {
            this.latch = true;
            D.door(t, 2.4);
          }
          return false;
        }
        this.y = max(IN, this.y - 74 * dt);
        this.went += 60 * dt;
        this.size = lerp(0.8, 1, clamp((this.y - IN) / (lane - IN), 0, 1));
        if (this.y > IN) return false;
        this.latch = false;
        return true;
      },
      step(t, dt) {
        // (at night he has to be up there again)
        if (!D.on) return false;
        const u = t - T - 0.5,
          a = t - this.since;
        if (u < 0) return true;
        if (this.mode === 'drum') {
          const e = ease(clamp(u / 1.5, 0, 1));
          this.y = lerp(IN, OUT, e);
          this.size = lerp(0.8, 1, e);
          if (u > 0.5) this.x += this.way * step * dt * (t < first ? 0.5 : 1);
          if ((this.way > 0 && this.x > hi) || (this.way < 0 && this.x < lo)) this.turn(t);
          if (this.beat < N && t >= first + this.beat) this.bang(t);
          if (this.beat >= N && t > first + N - 1 + 0.6) {
            // the last one was a little too good
            this.go('cheer', t);
            play.noise('hey', this.x, { v: 0.7, rate: 0.8 });
          }
        } else if (this.mode === 'cheer') {
          if (a > 1.6) this.go('home', t);
        } else if (this.mode === 'home') {
          if (this.home(t, dt, 105 * k, OUT)) this.go('inside', t);
        } else if (this.mode === 'inside') {
          if (a > 2.2) {
            this.go('out', t);
            D.door(t, 1.6);
          }
        } else if (this.mode === 'out') {
          const e = ease(clamp(a / 1.2, 0, 1));
          this.y = lerp(IN, LANE, e);
          this.size = lerp(0.8, 1, e);
          this.went += sweep * dt;
          if (a > 1.2) this.go('sweep', t);
        } else if (this.mode === 'shout') {
          if (a > 2.5) this.go('rush', t);
        } else if (this.mode === 'rush') {
          street.crumbs(this.x + this.way * 34 * k, this.y, t, 1, 60, 90);
          if (this.home(t, dt, 250 * k, LANE)) {
            this.go('up', t);
            add.walkers.climb('broom', t);
          }
        } else if (this.mode === 'sweep') this.sweep(t, dt);
        else if (this.mode === 'gone') return a < 1;
        return true;
      },
      sweep(t, dt) {
        this.y += (LANE - this.y) * (1 - exp(-dt / 0.6));
        if (this.act) {
          const a = t - this.did;
          if (a > this.act.d) this.act = null;
          else if (this.act === ACTS[2] && a < 1.5 && random() < dt * 40) street.crumbs(this.x + between(-30, 30), this.y, t, 4, 130, 140);
          return;
        }
        if (D.eve && t > D.till - 4.5) {
          // the last one locks up
          if (this.home(t, dt, 115 * k, LANE)) this.go('gone', t);
          return;
        }
        this.x += this.way * sweep * dt;
        this.went += sweep * dt;
        if ((this.way > 0 && this.x > L.W * 0.95) || (this.way < 0 && this.x < L.W * 0.05)) this.turn(t);
        const n = floor(this.went / sweep);
        if (n === this.stroke) return;
        this.stroke = n;
        const x = this.x + this.way * 34 * k;
        street.crumbs(x, this.y, t, 4, 26, 70);
        if (n % 3 === 0) play.noise('scrub', x, { m: n & 1, v: 0.16 });
        // everything has to be nice and smooth
        street.prints = street.prints.filter((p) => abs(p[0] - x) > 26 || abs(p[1] - this.y) > 16);
        street.dents = street.dents.filter((p) => abs(p[0] - x) > 26 || abs(p[1] - this.y) > 16);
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
        if (u < 0 || this.mode === 'inside' || this.mode === 'up') return;
        const s = k * this.size,
          v = min(1, u * 4) * (this.mode === 'gone' ? 1 - clamp((t - this.since) / 0.4, 0, 1) : this.mode === 'out' ? clamp((t - this.since) * 4, 0, 1) : 1),
          flip = t - (this.turned || -9) < 0.3 ? abs(cos((PI * (t - this.turned)) / 0.3)) * 0.8 + 0.2 : 1;
        if (v <= 0) return;
        QH.shadow(g, this.x, this.y, 34 * s, 0.55 * v, stage.dawn);
        const drum = (n, y, o) => a.draw('osgood-drum-' + n, this.x, this.y - y, { sx: s * this.way * flip, sy: s, a: v, ...(o || {}) });
        if (this.mode === 'drum') {
          const z = t - this.hit,
            on = t >= first;
          drum(on ? floor((((t - first) % 1) + 1) % 1 * 4) : floor(u * 3) & 3, on ? 3.4 * abs(sin(PI * (t - first))) : 0, { rot: this.way * 0.03 * sin(PI * 2 * (t - first)) });
          if (z < 0.7 && this.ring)
            for (let i = 0; i < 2; i++) {
              const w = clamp((z - i * 0.12) / 0.55, 0, 1);
              if (w > 0 && w < 1) QH.bits.draw(g, 'rim', this.ring[0], this.ring[1], 40 + 330 * w, 40 + 330 * w, [2, 1.7, 0.8], 0.6 * (1 - w), { rot: 0 });
            }
          return;
        }
        if (this.mode === 'cheer') {
          // twice, because it was so nice
          const w = (t - this.since) % 0.8;
          return drum(3, 16 * k * hill(w / 0.5), w > 0.5 ? { sx: s * this.way * plop(w - 0.5, 0.12).sx, sy: s * plop(w - 0.5, 0.12).sy } : null);
        }
        if (this.mode === 'home') return drum(floor((this.went / step) * 4) & 3, 0);
        if (this.mode === 'shout') {
          // up and down, and the broom with him
          const w = t - this.since;
          a.draw('osgood-cheer', this.x, this.y - 9 * k * abs(sin(w * 9)), { sx: s * this.way * flip, sy: s, rot: 0.07 * sin(w * 31) });
          return;
        }
        if (this.mode === 'rush') {
          a.draw('osgood-sweep-' + (floor((t - this.since) * 14) & 3), this.x, this.y - 3 * k * abs(sin((t - this.since) * 11)), { sx: s * this.way * flip, sy: s, rot: 0.1 * this.way });
          return;
        }
        const b = this.act && t - this.did,
          { x, y } = this;
        if (this.act === ACTS[0]) {
          const lean = 0.2 * ease(seg(b, 0.6, 3.5)) * (1 - over(seg(b, 3.6, 3.8)));
          a.draw(b < 3.7 ? 'osgood-sweep-1' : 'osgood-cheer', x, y, { sx: s * this.way, sy: s * (1 + 0.012 * sin(b * 2.6)), rot: this.way * lean });
          if (b > 0.7 && b < 3.5)
            for (let i = 0; i < 3; i++) {
              const w = (b * 0.42 + i / 3) % 1;
              QH.bits.draw(g, 'zed', x + this.way * (30 + 10 * w), y - (82 + 30 * w) * k, (9 + 11 * w) * k, (9 + 11 * w) * k, [1.2, 1.25, 1.6], min(1, w * 6, (1 - w) * 3), { rot: 0.2 * sin(w * 5) });
            }
          return;
        }
        if (this.act === ACTS[1]) {
          const c = cos(b * PI);
          a.draw('osgood-cheer', x, y - 13 * abs(sin(b * PI * 2)), { sx: s * (c < 0 ? -1 : 1) * max(0.3, sqrt(abs(c))), sy: s, rot: 0.1 * sin(b * 6) });
          if (t > (this.note || 0)) {
            this.note = t + 0.3;
            play.notes(x, y - 88 * k, 1);
          }
          return;
        }
        if (this.act === ACTS[2]) {
          // he sweeps and sweeps, and the heap grows until only his nose is left
          const out = b > 3.3,
            up = ease(seg(b, 0.2, 1.5)) * (1 - ease(seg(b, 3.3, 4.3))),
            shake = b > 2.4 && !out ? sin(b * 50) : 0,
            heap = (n, dx, sx, sy) => a.draw(n, x + (dx + 1.6 * shake) * k, y + 5, { sx: sx * k * (0.5 + 0.5 * up), sy: sy * k * up * (1 + 0.08 * jelly(b - 1.5, 18, 5)) });
          a.draw(out ? 'osgood-cheer' : 'osgood-sweep-' + (b < 1.5 ? floor(b * 20) & 3 : 1), x + shake * 0.6, y - (out ? 20 * hill(seg(b, 3.3, 3.8)) : 0), { sx: s * this.way, sy: s });
          if (up > 0.02) {
            heap('mound-2', -34, 1.7, 1.9);
            heap('mound-0', 38, 1.9, 1.7);
            heap('snowman-base', 0, 1.9, 1.62);
            heap('mound-1', 4, 2.5, 1.5);
          }
          if (out && b < 4) for (let i = 0; i < 8; i++) a.draw('lump-' + (i % 3), x + (i - 3.5) * 60 * (b - 3.3) * k, y - 60 * k - (120 * (b - 3.3) - 260 * (b - 3.3) ** 2) * k, { rot: b * 9 + i, sx: 1.1, sy: 1.1 });
          return;
        }
        a.draw('osgood-sweep-' + (floor((((this.went / sweep) % 1) + 1) * 4) & 3), x, y, { sx: s * this.way * flip, sy: s, a: v });
      },
      over(x, y) {
        return now() > T + 0.6 && !/^(inside|gone|up)$/.test(this.mode) && abs(x - this.x) < 34 * k && y < this.y + 6 && y > this.y - 92 * k;
      },
      tap(t, x, y) {
        play.sparks(x, y, 5, INKS[0], 50);
        if (/drum|cheer|home/.test(this.mode)) {
          // he has waited for this all night. One more can't hurt
          play.noise('boom', this.x, { m: this.n++ % 3, v: 0.6 });
          this.hit = t;
          this.ring = [this.x, this.y - 40 * k];
          return;
        }
        if (this.mode !== 'sweep' || this.act || D.eve) return void play.noise('hey', this.x, { v: 0.5, rate: 0.8 });
        const w = (this.act = ACTS[this.n++ % 3]),
          s = w.say[QH.lang];
        this.did = t;
        for (const [at, n, m, v] of w.noise) play.noise(n, this.x, { in: at, m, v });
        play.say({ flat: L.cells.broom.flat, title: s[0], line: s[1] }, w.d + 1.5);
        if (w === ACTS[1]) for (const q of street.kids) if (!q.busy) q.play(['cheer-0', 'cheer-1'], t + 0.5, 2.4, { fps: 6 });
      }
    };
    D.osgood = o;
    return play.enter(o);
  };
})(typeof window !== 'undefined' ? window : globalThis);
