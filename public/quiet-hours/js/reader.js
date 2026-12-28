/* Quiet Hours: the prompter.

   The drawings never guess what the music is doing. Each room gets a Reader,
   which looks at the same list of events the sound is made from and answers
   small questions: what was just played, what is about to be, how long ago. */
(function (root) {
  'use strict';
  const QH = root.QH;
  const { BAR, SIX } = QH;
  const NEVER = { age: 99, eta: 99, e: null, i: 0 };

  class Reader {
    constructor(perf, id) {
      this.perf = perf;
      this.id = id;
      this.t = 0;
      this.mem = {};
      this.since = 0;
      this.list = [];
    }
    // Move to time `t` (seconds). `since` is when this room woke up.
    at(t, since) {
      const previousStart = this.since;
      this.t = t;
      this.since = since || 0;
      this.bar = Math.floor(t / BAR);
      this.g = (t / BAR - this.bar) * 24;
      this.beat = this.g / 6;
      this.up = t - this.since;
      const out = this.list;
      if (!this.perf.awake.has(this.id)) {
        this.current = null;
        out.length = 0;
        return this;
      }
      // The score replaces these arrays when a neighbour wakes or the
      // arrangement changes. Between changes the event times stay fixed.
      const bar = this.bar;
      const before = bar * BAR >= this.since ? this.perf.events(this.id, bar - 1) : null;
      const current = this.perf.events(this.id, bar);
      const after = this.g > 17 ? this.perf.events(this.id, bar + 1) : null;
      if (previousStart === this.since && this.cachedBar === bar && this.before === before && this.current === current && this.after === after) return this;
      this.cachedBar = bar;
      this.before = before;
      this.current = current;
      this.after = after;
      out.length = 0;
      for (let k = -1; k <= 1; k++) {
        const b = this.bar + k,
          t0 = b * BAR;
        if (t0 + BAR < this.since) continue;
        const ev = k < 0 ? before : k > 0 ? after : current;
        if (!ev) continue;
        for (let i = 0; i < ev.length; i++) {
          const at = t0 + ev[i].g * SIX;
          if (at >= this.since - 0.05) out.push({ e: ev[i], at, i: b * 64 + i, t0 });
        }
      }
      return this;
    }
    _is(kind, x) {
      return typeof kind === 'function' ? kind(x) : x.k === kind;
    }
    last(kind) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const q = this.list[i];
        if (q.at <= this.t && this._is(kind, q.e)) return { e: q.e, age: this.t - q.at, i: q.i };
      }
      return NEVER;
    }
    next(kind) {
      for (const q of this.list) if (q.at > this.t && this._is(kind, q.e)) return { e: q.e, eta: q.at - this.t, i: q.i };
      return NEVER;
    }
    // 1 at the moment of a hit, falling away with time constant `tau`.
    pulse(kind, tau) {
      const l = this.last(kind);
      return l.e ? (l.e.v === undefined ? 1 : Math.min(1, l.e.v * 1.4)) * Math.exp(-l.age / tau) : 0;
    }
    // For sung and bowed parts: the note sounding now, or null.
    note() {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const q = this.list[i];
        if (!q.e.notes || q.t0 > this.t) continue;
        const g = (this.t - q.t0) / SIX;
        for (let k = q.e.notes.length - 1; k >= 0; k--) {
          const n = q.e.notes[k];
          if (g >= n.g) return g < n.g + n.d ? { m: n.m, v: n.v, age: (g - n.g) * SIX, d: n.d * SIX, p: (g - n.g) / n.d, i: q.i * 16 + k } : null;
        }
        if (q.t0 <= this.t - BAR) return null;
      }
      return null;
    }
    // Loudness of the current long note, eased, 0 when resting.
    voice() {
      const n = this.note();
      if (!n) return 0;
      return Math.min(1, n.age / 0.09) * Math.min(1, (n.d - n.age) / 0.12 + 0.2) * (0.6 + 0.5 * n.v);
    }
    get tune() {
      return this.perf.roles(this.bar).tune === this.id || (this.perf.finale && QH.CARRIERS.includes(this.id));
    }
    has(id) {
      return this.perf.awake.has(id);
    }
    // Another resident's hits, for neighbours who share a floor or a ceiling.
    other(id, kind, tau) {
      if (!this.perf.awake.has(id)) return 0;
      const ev = this.perf.events(id, this.bar);
      let best = 99,
        v = 0;
      for (const e of ev)
        if (e.k === kind && e.g <= this.g) {
          best = (this.g - e.g) * SIX;
          v = e.v;
        }
      return best < 90 ? v * Math.exp(-best / tau) : 0;
    }
  }
  QH.Reader = Reader;
  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : globalThis);
