/* Quiet Hours: the ears.

   Takes the score, a second or so ahead of time, and turns it into sound.
   There are no recordings anywhere: every buffer is worked out from scratch in
   synth.js, most of them in a worker.

   Song time is the time of day in seconds. Every flat has its own channel, and
   the channel is as muffled as its window is shut. */
(function (root) {
  'use strict';
  const QH = root.QH,
    { BAR, SIX } = QH;
  const { min, max, pow, abs, floor, exp } = Math;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  const AHEAD = 0.5; // how far ahead notes are handed to the audio clock
  // A television is slow to draw and slow to be heard, so it gets more time for both, and a shorter echo.
  const TV = { ahead: 0.75, latency: 0.085 };
  const ECHO = 1.8; // seconds; what comes after that is under one percent of it
  const LATE = 0.06; // a note this late is still played from its beginning
  const PANTRY = 2.7; // how far ahead they are cooked
  const SHELF = 40e6; // bytes of finished sound to keep; the whole piece is a hundred, but takes only two seconds to cook
  // Low things stay dry, thin things may ring.
  const RING = {
    bass: 0.07,
    broom: 0.1,
    snorer: 0.12,
    tap: 0.16,
    clock: 0.16,
    piano: 0.2,
    accordion: 0.17,
    gramophone: 0.18,
    ghost: 0.42,
    astronomer: 0.5,
    glasses: 0.36,
    cradle: 0.36,
    dog: 0.34,
    trumpet: 0.3,
    cello: 0.26,
    shower: 0.3
  };
  // In the house these play whole lines, or notes that are held. From the street everybody gets one note.
  const HELD = { cello: 5, tenor: 5, trumpet: 4, theremin: 6, reeds: 3, glass: 4, beep: 1, faraway: 2 };
  function solo(k, o) {
    const d = (o && o.d) || HELD[k],
      m = o && o.m;
    // (these two have to know how hard they are struck)
    if (k === 'pizz' || k === 'piano') return { k, m: m || 48, d: 3, v: 0.85 };
    if (!d) return { k, m };
    if (k === 'reeds') return { k, chord: [m || 58, (m || 58) + 4, (m || 58) + 7], d, push: 1 };
    if (k === 'glass' || k === 'beep' || k === 'faraway') return { k, m: m || 70, d, g: 0 };
    return { k, notes: [{ g: 0, d, m: m || 57, v: 0.85 }] };
  }
  const LOOPS = { wind: 0.05, water: 0.026, crackle: 0.1, ether: 0.016, birds: 0.09, purr: 0.2 };

  // The time of day, to the millisecond. A laptop that has been asleep wakes up
  // with a slow clock, so it is checked against the wall now and then.
  let slip = 0;
  const frameClock = (stamp) => (performance.timeOrigin + stamp) / 1000 + slip;
  const clock = () => frameClock(performance.now());
  if (root.document)
    setInterval(() => {
      const off = Date.now() / 1000 - clock();
      if (abs(off) > 0.4) slip += off;
    }, 4000);

  class Engine {
    constructor(perf) {
      this.perf = perf;
      this.ctx = null;
      this.on = false;
      this.muted = false;
      this.shelf = new Map();
      this.bytes = 0;
      this.staples = new Set();
      this.asked = new Map();
      this.busy = 0;
      this.late = [];
      this.keys = new WeakMap(); // event -> name of its sound
      this.goals = new Map(); // knob -> where it is going
      this.turning = new Set(); // knobs that are not there yet
      this.strips = {};
      this.loops = {};
      this.skew = 0;
      this.sr = 48000;
      this.cooked = 0;
      this.dropped = 0;
      this.hurried = 0; // notes that came too late for their beginning
      this.jumps = 0; // times the audio clock had to be set again
      this.tv = !!QH.tv;
      this.ahead = this.tv ? TV.ahead : AHEAD;
      this.held = [];
      this.players = []; // who of the band is playing
      this.born = clock();
      try {
        // a phone that is on silent still plays: this is the thing being played with
        if (root.navigator && navigator.audioSession) navigator.audioSession.type = 'playback';
        const A = root.AudioContext || root.webkitAudioContext;
        if (A) {
          this.ctx = new A({ latencyHint: this.tv ? TV.latency : 'balanced' });
          this.sr = this.ctx.sampleRate;
        }
      } catch (e) {
        this.ctx = null;
      }
      try {
        this.cook = new Worker('js/kitchen.js' + (QH.TAG || ''));
        this.cook.onmessage = (m) => this.served(m.data);
        this.cook.onerror = () => {
          this.cook = null;
          this.busy = 0;
          for (const q of this.asked.values()) q.sent = false;
        };
      } catch (e) {
        this.cook = null;
      }
      if (this.ctx) this.wire(this.ctx);
    }

    /* ---------- wiring ---------- */

    wire(ctx) {
      const g = (v) => {
        const n = ctx.createGain();
        n.gain.value = v;
        return n;
      };
      this.dry = g(1);
      this.wet = g(1);
      this.sum = g(1);
      this.out = g(1);
      if (this.tv && ctx.createDelay) {
        // A short reflection in the courtyard. The TV can keep up with a
        // delay and a damped return even when every neighbour is playing.
        const delay = ctx.createDelay(0.2), tone = ctx.createBiquadFilter(), back = g(0.36);
        delay.delayTime.value = 0.083;
        tone.frequency.value = 4900;
        this.wet.connect(delay);
        delay.connect(tone);
        tone.connect(back);
        back.connect(this.sum);
        back.connect(delay);
      } else {
        const ir = QH.synth.courtyard(this.sr, ECHO),
          b = ctx.createBuffer(2, ir[0].length, this.sr);
        b.copyToChannel(ir[0], 0);
        b.copyToChannel(ir[1], 1);
        const yard = ctx.createConvolver();
        yard.normalize = false;
        yard.buffer = b;
        this.wet.connect(yard);
        yard.connect(this.sum);
      }
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 34;
      hp.Q.value = 0.6;
      const sq = ctx.createDynamicsCompressor();
      sq.threshold.value = -15;
      sq.knee.value = 14;
      sq.ratio.value = 2.6;
      sq.attack.value = 0.012;
      sq.release.value = 0.24;
      const lid = ctx.createWaveShaper(),
        n = 2049,
        cv = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1,
          a = abs(x),
          k = 0.66;
        cv[i] = Math.sign(x) * (a < k ? a : k + (0.97 - k) * Math.tanh((a - k) / (0.97 - k)));
      }
      lid.curve = cv;
      this.dry.connect(this.sum);
      this.sum.connect(hp);
      hp.connect(sq);
      sq.connect(lid);
      lid.connect(this.out);
      this.out.connect(ctx.destination);
      this.lid = lid;
      this.world = this.channel(0, 0.24);
      for (const id of QH.PART_IDS)
        this.strips[id] = Object.assign(this.channel(0, RING[id] === undefined ? 0.2 : RING[id]), { from: 0, live: new Map() });
      for (const id in QH.BAND) {
        const s = (this.strips[id] = Object.assign(this.channel(0, 0.13), { from: 0, live: new Map() }));
        s.inp.gain.value = 0;
      }
    }
    channel(pan, ring) {
      const c = this.ctx,
        inp = c.createGain(),
        lp = c.createBiquadFilter(),
        p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(),
        send = c.createGain();
      lp.type = 'lowpass';
      lp.frequency.value = 16000;
      lp.Q.value = 0.4;
      if (p.pan) p.pan.value = pan;
      send.gain.value = ring;
      // Working these out afresh for every single sample is the dearest thing here. Every 128 will do.
      for (const knob of [lp.frequency, p.pan, send.gain])
        try {
          if (knob) knob.automationRate = 'k-rate';
        } catch (e) {
          /* then the dear way */
        }
      inp.connect(lp);
      lp.connect(p);
      p.connect(this.dry);
      p.connect(send);
      send.connect(this.wet);
      return { inp, lp, p, send, ring, filtered: true };
    }
    // At a fully open window there's no glass between us and the player.
    // Leave the filter out of the audio graph until it can be heard again.
    filter(s, hz) {
      const need = hz < (s.filtered ? 16800 : 16000);
      if (need !== s.filtered) {
        if (need) {
          s.inp.disconnect(s.p);
          s.inp.connect(s.lp);
          s.lp.connect(s.p);
        } else {
          s.inp.disconnect(s.lp);
          s.lp.disconnect(s.p);
          s.inp.connect(s.p);
        }
        s.filtered = need;
      }
      if (need) this.turn(s.lp.frequency, hz, 0.07, hz * 0.01);
    }

    // Turn a knob, but only if there is something to turn: one that is on the move costs
    // time on the audio thread, and to the browser it is on the move until it is told to stop.
    turn(knob, goal, tau, near, at) {
      const now = this.ctx.currentTime,
        was = this.goals.get(knob);
      if (was && at === undefined && (was.goal === goal || (goal !== 0 && abs(was.goal - goal) < near))) return;
      const from = max(now, at || 0);
      knob.setTargetAtTime(goal, from, tau);
      this.goals.set(knob, { goal, due: from + 8 * tau });
      this.turning.add(knob);
    }
    rest() {
      const now = this.ctx.currentTime;
      for (const knob of this.turning) {
        const { goal, due } = this.goals.get(knob);
        if (now < due) continue;
        knob.setValueAtTime(goal, now);
        this.turning.delete(knob);
      }
    }

    /* ---------- time ---------- */

    time() {
      return clock();
    }
    // The moment on the audio clock when song time `t` should be heard.
    when(t) {
      // A room may open before the first gesture starts the audio clock.
      // Never schedule its gain change at a wall-clock timestamp.
      return this.skew ? t - this.skew : this.ctx.currentTime + (t - clock());
    }
    settle() {
      const c = this.ctx,
        lag = min(0.4, c.outputLatency || c.baseLatency || 0.01),
        now = clock() - c.currentTime + lag,
        off = abs(now - this.skew);
      if (!this.skew) this.skew = now;
      else if (off < 0.09) {
        this.astray = 0;
        this.skew += (now - this.skew) * 0.02;
      } else {
        // One odd reading is no reason to move the whole band. The audio clock of a television goes in big steps.
        this.astray = this.astray || clock();
        if (off < 1 && clock() - this.astray < 0.25) return;
        this.astray = 0;
        this.skew = now;
        this.jumps++;
        this.recall();
      }
    }
    // The clock has been set again: take back what has not begun, so that it is handed out anew at the right time.
    recall() {
      const soon = this.ctx.currentTime + 0.03;
      for (const s of Object.values(this.strips)) {
        if (!s.live) continue;
        for (const [src, q] of s.live)
          if (q.start > soon) {
            s.from = min(s.from, q.at);
            this.cut(s, src, q);
          }
      }
    }
    // Stop one note, without a click.
    cut(s, src, q) {
      const now = this.ctx.currentTime;
      s.live.delete(src);
      try {
        if (q.start > now + 0.01) {
          src.onended = null;
          src.stop();
          q.g.disconnect();
        } else {
          q.g.gain.cancelScheduledValues(now);
          q.g.gain.setTargetAtTime(0, now, 0.012);
          src.stop(now + 0.1);
        }
      } catch (e) {
        /* already over */
      }
    }
    clear(s) {
      for (const [src, q] of [...s.live]) this.cut(s, src, q);
    }

    // Has to be called from a click.
    start() {
      const c = this.ctx;
      if (!c) return;
      if (c.state !== 'running')
        c.resume()
          .then(() => this.awake())
          .catch(() => {});
      if (this.on) return;
      this.on = true;
      if (c.state === 'running') this.awake();
      for (const id of this.perf.awake) this.strips[id].from = clock() + 0.02;
      for (const k of ['wind']) this.loop(k, LOOPS[k], 3);
      // tabs in the background get a timer that ticks once a second
      this.timer = setInterval(() => this.tick(document.hidden ? 1.4 : this.ahead), 40);
    }
    // The audio clock only starts to run some time after the click.
    awake() {
      const was = this.skew;
      this.skew = this.astray = 0;
      this.settle();
      // After a break the notes from before it are still lying there. Everybody comes in again where the tune is now.
      if (was && abs(this.skew - was) > 0.09) {
        const t = clock();
        this.late = this.late.filter((q) => q.world);
        for (const id of [...this.perf.awake, ...this.players]) {
          const s = this.strips[id];
          if (s.shut) continue;
          this.clear(s);
          s.from = max(t, s.woke || 0);
          this.join(id, s.from);
        }
      }
      const h = this.held;
      this.held = [];
      for (const [k, o] of h) if (clock() - o.at < 0.3) this.play(k, o);
    }
    mute(b) {
      this.muted = b;
      if (this.ctx) this.turn(this.out.gain, b ? 0 : 1, 0.05, 0);
    }

    /* ---------- cooking ---------- */

    // Ask for a sound. `by` is the song time it is wanted at.
    ask(key, job, by) {
      const have = this.shelf.get(key);
      if (have) {
        have.used = by;
        return have;
      }
      const q = this.asked.get(key);
      if (q) {
        q.by = min(q.by, by);
        return null;
      }
      this.asked.set(key, { key, job, by, sent: false });
      return null;
    }
    order(e, by) {
      let key = this.keys.get(e);
      if (!key) this.keys.set(e, (key = QH.synth.soundKey(e)));
      return this.ask(key, { e }, by);
    }
    serve() {
      if (!this.asked.size) return;
      if (this.cook && !this.ready && clock() - this.born > 5) {
        this.cook = null;
        this.busy = 0;
        for (const q of this.asked.values()) q.sent = false;
      }
      const pick = () => {
        let best = null;
        for (const q of this.asked.values()) if (!q.sent && (!best || q.by < best.by)) best = q;
        return best;
      };
      if (this.cook) {
        while (this.busy < 2) {
          const q = pick();
          if (!q) return;
          q.sent = true;
          this.busy++;
          this.cook.postMessage({ key: q.key, sr: this.sr, e: q.job.e, loop: q.job.loop });
        }
        return;
      }
      // No worker here: do the most urgent one or two by hand.
      const t0 = performance.now();
      do {
        const q = pick();
        if (!q) return;
        const l = q.job.loop,
          r = l ? { data: QH.synth.LOOPS[l](this.sr / 2), rate: this.sr / 2 } : QH.synth.makeSound(this.sr, q.job.e);
        this.shelve(q.key, r.data, r.rate, q.by);
      } while (performance.now() - t0 < 5);
    }
    served(m) {
      if (m.ready) {
        this.ready = true;
        return;
      }
      this.busy = max(0, this.busy - 1);
      const q = this.asked.get(m.key);
      this.shelve(m.key, m.data, m.rate, q ? q.by : 0);
      // somebody may be waiting for exactly this one
      if (this.late.length)
        this.late = this.late.filter((l) => {
          if (!l.world || l.key !== m.key) return true;
          if (clock() - l.at < 0.6) this.play(l.world, l.o);
          return false;
        });
      this.serve();
    }
    shelve(key, data, rate, used) {
      this.asked.delete(key);
      this.cooked++;
      const b = new AudioBuffer({ numberOfChannels: 1, length: max(1, data.length), sampleRate: rate });
      b.copyToChannel(data, 0);
      this.shelf.set(key, { b, used, size: data.length * 4, keep: this.staples.has(key) });
      this.bytes += data.length * 4;
      if (this.bytes > SHELF)
        for (const [k, v] of [...this.shelf].sort((a, c) => a[1].used - c[1].used)) {
          if (this.bytes < SHELF * 0.8) break;
          if (!v.keep) {
            this.shelf.delete(k);
            this.bytes -= v.size;
          }
        }
    }
    // Things that will be wanted the moment somebody clicks.
    prepare() {
      const soon = clock();
      for (const [k, m] of [
        ['whoosh'],
        ['splat'],
        ['lampon'],
        ['curtain'],
        ['rattle'],
        ['lampoff'],
        ['meow', 0],
        ['meow', 1],
        ['meow', 2],
        ['crunch', 0],
        ['crunch', 1],
        ['latch'],
        ['buzzer'],
        ['shutdoor']
      ]) {
        this.staples.add(QH.synth.soundKey({ k, m }));
        this.order({ k, m }, soon + 1);
      }
      for (const id of this.perf.awake)
        for (let b = 0; b < 2; b++) for (const e of this.perf.events(id, this.perf.bar(soon) + b)) this.order(e, soon + 0.5);
      this.ask('loop:wind', { loop: 'wind' }, soon + 4);
      this.serve();
    }
    // Things that will be wanted before long. [[name, m], ...]
    stock(list, secs) {
      const t = clock() + (secs || 6);
      list.forEach(([k, m], i) => QH.synth.SOUNDS[k] && this.order(solo(k, { m }), t + i * 0.05));
      this.serve();
    }
    // The same sound a little higher or lower, if that one is ready.
    cousin(k, m) {
      if (m === undefined || m < 30) return null;
      for (const d of [1, -1, 2, -2, 3, -3]) {
        const q = this.shelf.get(k + ':' + (m + d) + ':0');
        if (q) return [q, pow(2, -d / 12)];
      }
      return null;
    }

    /* ---------- playing ---------- */

    fire(id, e, at, limit) {
      const have = this.order(e, at);
      if (!have) return false;
      const s = this.strips[id],
        c = this.ctx,
        src = c.createBufferSource(),
        g = c.createGain(),
        lv = QH.synth.LEVEL[e.k] * (e.notes ? 1 : pow(e.v === undefined ? 0.7 : e.v, 1.5));
      src.buffer = have.b;
      src.connect(g);
      g.connect(s.inp);
      const w = this.when(at),
        now = c.currentTime + 0.004,
        from = max(at, limit || 0),
        skip = max(0, this.when(from) < now ? now - w : from - at);
      if (skip >= have.b.duration - 0.03) return true;
      let st = max(now, w);
      if (skip > LATE) {
        if (!limit) this.hurried++;
        st = max(now, this.when(from));
        g.gain.setValueAtTime(0, st);
        g.gain.linearRampToValueAtTime(lv, st + 0.03);
        src.start(st, skip);
      } else {
        g.gain.value = lv;
        src.start(st);
      }
      s.live.set(src, { g, at: from, start: st });
      src.onended = () => {
        s.live.delete(src);
        g.disconnect();
      };
      return true;
    }
    long(e) {
      return !!(e.notes || e.chord || e.k === 'snore' || e.k === 'march');
    }
    // Somebody is about to be up at time `t`: their first bar may already be under way.
    wake(id, t) {
      if (!this.ctx) return;
      const s = this.strips[id],
        c = this.ctx,
        bar = floor(t / BAR);
      s.from = t;
      s.shut = false;
      s.woke = t;
      s.sweep = 0;
      // (they may have been up a moment ago, and what they were about to play is still there)
      this.clear(s);
      s.inp.gain.cancelScheduledValues(c.currentTime);
      this.turn(s.inp.gain, 1, 0.01, 0, this.when(t) - 0.02);
      for (const b of [bar, bar + 1]) for (const e of this.perf.events(id, b)) this.order(e, max(t, b * BAR + e.g * SIX));
      this.join(id, t);
      this.serve();
    }
    // Long notes that are already under way at time `t` are joined in the middle.
    join(id, t) {
      const bar = floor(t / BAR);
      for (const e of this.perf.events(id, bar)) {
        const at = bar * BAR + e.g * SIX;
        if (at < t && this.long(e) && at + e.d * SIX > t + 0.15) this.late.push({ id, e, at, limit: t });
      }
    }
    sleep(id, t) {
      if (!this.ctx) return;
      const s = this.strips[id],
        w = max(this.ctx.currentTime, this.when(t));
      s.shut = true;
      s.inp.gain.cancelScheduledValues(w);
      this.turn(s.inp.gain, 0, 0.11, 0, w + 0.02);
      for (const src of s.live.keys())
        try {
          src.stop(w + 0.8);
        } catch (e) {
          /* already over */
        }
      this.late = this.late.filter((q) => q.id !== id);
    }
    // The four of the band who play from time `t` on; everybody else stops.
    band(list, t) {
      const was = this.players,
        c = this.ctx;
      this.players = list.slice();
      if (!c) return;
      for (const id in QH.BAND) {
        const s = this.strips[id],
          on = list.includes(id);
        if (on === was.includes(id)) continue;
        const w = max(c.currentTime, this.when(t));
        s.inp.gain.cancelScheduledValues(c.currentTime);
        this.turn(s.inp.gain, on ? QH.BAND[id] : 0, on ? 0.01 : 0.2, 0, w - 0.02);
        if (on) {
          this.clear(s);
          s.from = s.woke = t;
          s.sweep = 0;
          const bar = floor(t / BAR);
          for (const b of [bar, bar + 1]) for (const e of this.perf.events(id, b)) this.order(e, max(t, b * BAR + e.g * SIX));
        }
      }
      this.serve();
    }
    // One sound from the street. o: m, v, d (sixths of a second, for what can be held), at, pan, lp
    play(k, o) {
      const c = this.ctx;
      if (!c || !this.on) return;
      o = o || {};
      const e = solo(k, o),
        at = o.at || clock();
      if (c.state !== 'running') {
        if (this.held.length < 24) this.held.push([k, { ...o, at }]);
        return;
      }
      if (!QH.synth.SOUNDS[k]) return;
      let have = this.order(e, at),
        bend = o.rate || 1;
      if (!have) {
        this.serve();
        const near = this.cousin(k, o.m);
        if (near) {
          have = near[0];
          bend *= near[1];
        } else {
          this.late.push({ world: k, key: QH.synth.soundKey(e), o: { ...o, at }, at });
          return;
        }
      }
      const src = c.createBufferSource(),
        g = c.createGain(),
        p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      src.buffer = have.b;
      g.gain.value = (QH.synth.LEVEL[k] || 0.3) * (o.v === undefined ? 1 : o.v);
      if (p.pan) p.pan.value = clamp(o.pan || 0, -1, 1);
      if (bend !== 1) src.playbackRate.value = bend;
      src.connect(g);
      g.connect(p);
      p.connect(this.world.inp);
      src.start(max(c.currentTime, this.when(at)));
      src.onended = () => p.disconnect();
    }
    loop(k, v, tau) {
      const c = this.ctx;
      if (!c || !this.on) return;
      let l = this.loops[k];
      if (!l) {
        if (v <= 0) return;
        const have = this.ask('loop:' + k, { loop: k }, clock() + 1);
        if (!have) {
          this.want = this.want || {};
          this.want[k] = [v, tau];
          this.serve();
          return;
        }
        have.keep = true;
        const src = c.createBufferSource(),
          g = c.createGain();
        src.buffer = have.b;
        src.loop = true;
        g.gain.value = 0;
        src.connect(g);
        g.connect(k === 'birds' || k === 'wind' ? this.dry : this.world.inp);
        src.start();
        l = this.loops[k] = { src, g };
      }
      if (this.want) delete this.want[k];
      this.turn(l.g.gain, v, tau || 0.5, 0.0005);
    }

    tick(ahead) {
      const c = this.ctx;
      if (!c || !this.on || c.state !== 'running') return;
      this.settle();
      this.rest();
      const t = clock(),
        to = t + (ahead || this.ahead);
      for (const id of [...this.perf.awake, ...this.players]) {
        const s = this.strips[id];
        if (s.shut) continue;
        if (s.from < t - 0.3) s.from = t;
        // There is time enough for this, so not everybody every time.
        if (!(abs(t - s.sweep) < 0.24)) {
          s.sweep = t - (s.sweep ? 0 : Math.random() * 0.2);
          for (let b = floor(t / BAR); b <= floor((t + PANTRY) / BAR); b++)
            for (const e of this.perf.events(id, b)) {
              const at = b * BAR + e.g * SIX;
              if (at > t - 0.05 && at < t + PANTRY) this.order(e, at);
            }
        }
        for (let b = floor(s.from / BAR); b <= floor(to / BAR); b++)
          for (const e of this.perf.events(id, b)) {
            const at = b * BAR + e.g * SIX;
            if (at >= s.from && at < to && !this.fire(id, e, at)) this.late.push({ id, e, at });
          }
        s.from = max(s.from, to);
      }
      // sounds that were not ready in time
      if (this.late.length)
        this.late = this.late.filter((q) => {
          if (q.world) {
            if (this.shelf.has(q.key)) {
              if (t - q.at < 0.6) this.play(q.world, q.o);
              return false;
            }
            return t - q.at < 0.6;
          }
          if (this.fire(q.id, q.e, q.at, q.limit)) return false;
          const keep = this.long(q.e) ? t < q.at + q.e.d * SIX * 0.7 : t < q.at + 0.07;
          if (!keep) this.dropped++;
          return keep;
        });
      if (this.want) for (const k of Object.keys(this.want)) if (this.shelf.has('loop:' + k)) this.loop(k, ...this.want[k]);
      this.serve();
    }

    // Where everything is from where you are standing: called a few times a second.
    place(list, n, day) {
      const c = this.ctx;
      if (!c || !this.on) return;
      const crowd = 0.6 + 0.7 * exp(-(max(1, n + this.players.length) - 1) / 2.2);
      this.turn(this.sum.gain, crowd, 0.4, 0.002);
      for (const { id, pan, near, open, off } of list) {
        const s = this.strips[id];
        if (!this.perf.awake.has(id) || s.shut) continue;
        // `near` 1 is the usual view, more is close by, less is through a wall
        const g = near >= 1 ? 1 + 0.55 * (near - 1) : 0.22 + 0.78 * near;
        this.turn(s.inp.gain, off ? 0 : g * (0.45 + 0.55 * open), 0.09, 0.004);
        const hz = min(17000, 420 * pow(17000 / 420, open) * (near < 1 ? 0.06 + 0.94 * near * near : 1));
        this.filter(s, hz);
        if (s.p.pan) this.turn(s.p.pan, clamp(pan, -0.9, 0.9), 0.1, 0.004);
        this.turn(s.send.gain, s.ring * (near > 1 ? 1 / (1 + (near - 1) * 1.4) : 1), 0.2, 0.002);
      }
      const up = (id) => this.perf.awake.has(id) && !this.strips[id].shut,
        nr = (id) => {
          const q = list.find((x) => x.id === id);
          return q ? (q.near >= 1 ? q.near : q.near * 0.5) * q.open : 0;
        };
      this.loop('wind', LOOPS.wind * (1 - 0.55 * clamp(n / 20, 0, 1)) * (1 - 0.5 * day), 1);
      this.loop('water', up('shower') ? LOOPS.water * nr('shower') : 0, 0.3);
      this.loop('crackle', up('gramophone') ? LOOPS.crackle * nr('gramophone') : 0, 0.2);
      this.loop('ether', up('morse') ? LOOPS.ether * nr('morse') : 0, 0.3);
      this.loop('birds', LOOPS.birds * clamp((day - 0.3) / 0.5, 0, 1) * (n > 8 ? 0.35 : 1), 2);
    }
  }
  QH.Engine = Engine;
  QH.solo = solo;
  QH.clock = clock;
  QH.frameClock = frameClock;
})(typeof window !== 'undefined' ? window : globalThis);
