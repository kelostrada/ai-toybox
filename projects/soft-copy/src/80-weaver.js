/* ═══ 8. The weaver ═══════════════════════════════════════════════════════════
   Keeps the cloth in step with the text. Anything you do to the text, typing,
   pasting, deleting from the middle, comes down to two moves: unpick rows that
   are no longer right, then throw the ones that are missing.                  */

const sameRow = (a, b) => a.kind === b.kind && a.byte === b.byte && a.yarn === b.yarn;
const plain = n => Array.from({ length: n }, () => ({ kind: BARE, byte: 255, yarn: 0, word: -1, ch: -1 }));

class Weaver {
  constructor(loom, cloth, sound) {
    Object.assign(this, { loom, cloth, sound, plan: [], good: 0, job: null, side: -1, bob: 0, tab: 0, idle: 9, park: 1, before: 0, calm: false, asleep: false });
    this.onRow = () => { };
  }
  // what is already on the loom when you sit down, and what it weaves by itself before you start; neither is ever unpicked
  dress(rows, soon = []) { this.cloth.load(rows); this.plan = [...rows, ...soon]; this.keep = this.plan.length; this.good = rows.length; this.job = null; this.loom.slide = rows.length; }
  want(rows) {
    this.plan = this.plan.slice(0, this.keep).concat(rows);
    const w = this.cloth.rows; let c = Math.min(this.keep, w.length); while (c < w.length && c < this.plan.length && sameRow(w[c], this.plan[c])) { w[c] = this.plan[c]; c++; }
    this.good = c;
  }
  get left() { const n = this.cloth.rows.length; return n - this.good + this.plan.length - this.good; }
  get busy() { return !!this.job || this.left > 0; }
  next() {
    const w = this.cloth.rows, n = this.left; if (!n) return null;
    const undo = w.length > this.good, row = undo ? w[w.length - 1] : this.plan[w.length];
    let dur = n <= 2 ? .17 : n <= 16 ? .082 : n <= 48 ? .046 : n <= 90 ? .018 : .006; if (w.length < this.keep && n < 40) dur = .10; if (row.kind !== PICK) dur *= .5; if (undo) dur *= .6;
    const job = { row, undo, t: 0, dur, beat: false, from: [...this.loom.lift], dir: -this.side };
    const quiet = n > 60 ? .35 : n > 16 ? .6 : 1;
    if (row.kind === PICK) {
      this.bob = row.yarn;
      if (undo) { this.sound.strum(row.byte, { gain: .35, down: true, all: true }); this.before = 0; }
      else {
        this.sound.strum(row.byte, { gain: (row.part === 'back' ? .62 : row.part === 'space' ? .8 : row.part === 'key' ? .7 : 1) * quiet, down: row.part === 'back', before: row.part === 'out' && row.nth === 0 ? this.before & 0xE0 : this.before, all: row.part === 'out' });
        this.before = row.byte;
        for (let s = 0; s < 8; s++) if (row.byte >> s & 1) { this.loom.wob[s] = 1; this.loom.phase[s] = 0; }
      }
      if (dur > .05) { this.sound.thud(quiet); this.sound.shuttle(job.dir, dur * .6); }
    } else this.before = 0;
    if (undo) { this.cloth.pop(); }
    this.onRow(row, undo);
    return job;
  }
  update(dt) {
    const L = this.loom; let guard = 0, left = dt;
    if (this.asleep) { this.job = null; left = 0; }
    while (left > 0 && guard++ < 14) {
      if (!this.job) { this.job = this.next(); if (!this.job) break; }
      const j = this.job, step = Math.min(left, j.dur - j.t); j.t += step; left -= step;
      const p = j.t / j.dur, pick = j.row.kind === PICK;
      const up = s => pick ? j.row.byte >> s & 1 : (s + this.tab) & 1;
      const k = ease(p / .26); for (let s = 0; s < 8; s++) L.lift[s] = mix(j.from[s], up(s), k);
      if (pick) { const q = ease((p - .10) / .55), d = j.undo ? -j.dir : j.dir; L.shuttleAt = mix(-j.dir, j.dir, q) * 1.30; L.turn = p < .80 ? -j.dir : j.dir; }
      L.swing = p < .55 ? 0 : p < .82 ? ease((p - .55) / .27) : 1 - ease((p - .82) / .18); if (!pick || j.undo) L.swing *= .55;
      if (!j.beat && p >= .80) {
        j.beat = true;
        if (!j.undo) { // the text may have changed while the shuttle was on its way; a row nobody wants any more goes in, and is unpicked next
          const at = this.cloth.rows.length, due = this.good === at && this.plan[at], right = due && sameRow(j.row, due);
          this.cloth.push(right ? due : j.row); if (right) this.good++;
        }
        if (pick) this.side = j.dir; else this.tab ^= 1;
        this.sound.clack((pick ? 1 : .45) * (j.undo ? .5 : 1) * (this.left > 16 ? .45 : 1));
      }
      if (j.t >= j.dur - 1e-6) this.job = null;
      this.idle = 0;
    }
    this.idle += dt;
    const settle = 1 - Math.exp(-dt * (this.left > 16 ? 60 : 26)); if (!this.asleep) L.slide += (this.cloth.rows.length - L.slide) * settle;
    if (!this.job) { const f = 1 - Math.exp(-dt * 9); for (let s = 0; s < 8; s++) L.lift[s] += ((this.idle > .5 ? 0 : L.lift[s]) - L.lift[s]) * f; L.swing *= Math.exp(-dt * 14); }
    for (let s = 0; s < 8; s++) { L.wob[s] *= Math.exp(-dt * 6.5); L.phase[s] += dt * 125; if (this.calm) L.wob[s] = 0; }
    this.park = clamp(this.park + (this.idle > .55 ? dt / .4 : -dt / .05)); L.park = ease(this.park); L.parkSide = this.side;
    if (!this.job) { L.shuttleAt = this.side * 1.30; L.turn = this.side; }
  }
  get still() { return !this.busy && this.park >= 1 && this.idle > 1.4 && Math.abs(this.loom.slide - this.cloth.rows.length) < .002; }
}
