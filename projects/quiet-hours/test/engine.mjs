// The engine against a pretend audio clock: who is handed out when, and what happens if that clock misbehaves.
// Run with: node --test projects/quiet-hours/test/engine.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QH, START } from '../tools/load.mjs';

let wall = START * QH.BAR + 0.5;
performance.now = () => wall * 1000 - performance.timeOrigin;
globalThis.document = { hidden: false };
globalThis.AudioBuffer = class {
  constructor({ length, sampleRate }) {
    this.duration = length / sampleRate;
  }
  copyToChannel() {}
};
// Cooking is tested elsewhere. Here every sound is two seconds of nothing.
QH.synth.makeSound = () => ({ data: new Float32Array(200), rate: 100 });
for (const loop of Object.keys(QH.synth.LOOPS)) QH.synth.LOOPS[loop] = () => new Float32Array(200);
QH.synth.courtyard = (rate, seconds) => [0, 1].map(() => new Float32Array(rate * seconds));

class Knob {
  value = 0;
  automationRate = 'a-rate';
  calls = [];
  setTargetAtTime(goal, at, tau) {
    this.calls.push({ goal, at, tau });
  }
  setValueAtTime(goal, at) {
    this.calls.push({ goal, at, rest: true });
  }
  linearRampToValueAtTime() {}
  cancelScheduledValues() {}
}
class Context {
  currentTime = 10;
  outputLatency = 0.128;
  state = 'running';
  sources = [];
  destination = {};
  node = () => {
    const node = { connect() {}, disconnect() {} };
    for (const knob of ['gain', 'frequency', 'Q', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release', 'playbackRate']) node[knob] = new Knob();
    return node;
  };
  createGain = this.node;
  createBiquadFilter = this.node;
  createStereoPanner = this.node;
  createDynamicsCompressor = this.node;
  createWaveShaper = this.node;
  createConvolver = this.node;
  createDelay = () => ({ ...this.node(), delayTime: new Knob() });
  createBuffer = (n, length) => ({ length, copyToChannel() {} });
  createBufferSource = () => {
    const source = this.node();
    source.start = (at, skip = 0) => Object.assign(source, { at, skip });
    source.stop = (at = this.currentTime) => (source.end = at);
    this.sources.push(source);
    return source;
  };
  resume = async () => {
    this.state = 'running';
  };
}

// An engine with these residents, and a way to let time pass for both clocks.
function house(ids, tv) {
  QH.tv = tv ? {} : undefined;
  const perf = new QH.Performance();
  const engine = new QH.Engine(perf);
  const ctx = new Context();
  Object.assign(engine, { ctx, on: true, cook: null });
  engine.wire(ctx);
  for (const id of ids) {
    perf.wake(id, wall);
    engine.wake(id, wall);
  }
  const pass = (seconds, stuck = false, step = 0.04) => {
    for (let t = 0; t < seconds; t += step) {
      wall += step;
      if (!stuck) ctx.currentTime += step;
      engine.tick();
    }
  };
  // Where in the tune each note is heard, leaving out what was taken back before it began.
  const heard = () => ctx.sources.filter((s) => s.at !== undefined && !(s.end <= s.at));
  return { perf, engine, ctx, pass, heard };
}
// How many notes of this resident ought to begin between these two moments.
const written = (perf, id, from, to) => {
  let n = 0;
  for (let bar = perf.bar(from); bar <= perf.bar(to); bar++)
    for (const e of perf.events(id, bar)) if (bar * QH.BAR + e.g * QH.SIX >= from && bar * QH.BAR + e.g * QH.SIX < to) n++;
  return n;
};

for (const tv of [false, true])
  test(`every note once, and early enough${tv ? ', on a television' : ''}`, () => {
    const from = wall;
    const { perf, engine, ctx, pass } = house(['clock', 'tap'], tv);
    const spare = [];
    const { createBufferSource } = ctx;
    ctx.createBufferSource = () => {
      const source = createBufferSource();
      const { start } = source;
      source.start = (at, skip) => {
        spare.push(at - ctx.currentTime);
        start(at, skip);
      };
      return source;
    };
    pass(12);
    const n = ['clock', 'tap'].reduce((sum, id) => sum + written(perf, id, from, wall + engine.ahead), 0);
    assert.equal(ctx.sources.length, n);
    assert.equal(engine.dropped, 0);
    // From then on there is always time left to be held up in.
    assert.ok(Math.min(...spare.slice(8)) > engine.ahead - ctx.outputLatency - 0.1);
  });

test('a room open before the first click stays on the audio timeline', () => {
  const { engine, ctx, pass } = house(['clock'], true);
  const s = engine.strips.clock;
  assert.ok(engine.goals.get(s.inp.gain).due < ctx.currentTime + 1);
  pass(1);
  assert.ok(!engine.turning.has(s.inp.gain));
  const place = (open) => engine.place([{ id: 'clock', pan: 0, near: 1, open }], 1, 0);
  place(1);
  assert.equal(s.filtered, false);
  place(0.5);
  assert.equal(s.filtered, true);
  place(1);
  assert.equal(s.filtered, false);
});

test('knobs come to rest, and stay there', () => {
  const { engine, pass } = house(['clock']);
  const list = [{ id: 'clock', pan: 0.3, near: 1, open: 0.9, off: false }];
  const { lp, p, inp, send } = engine.strips.clock;
  engine.place(list, 1, 0);
  pass(17); // the birds take their time
  assert.equal(engine.turning.size, 0);
  assert.equal(p.pan.calls.at(-1).rest, true);
  assert.equal(p.pan.calls.at(-1).goal, 0.3);
  const count = () => [lp.frequency, p.pan, inp.gain, send.gain].reduce((n, knob) => n + knob.calls.length, 0);
  const before = count();
  for (let i = 0; i < 20; i++) engine.place(list, 1, 0);
  assert.equal(count(), before);
  engine.place([{ ...list[0], pan: -0.3, open: 0.2 }], 1, 0);
  assert.equal(p.pan.calls.at(-1).goal, -0.3);
  assert.ok(count() > before);
  engine.mute(true);
  assert.equal(engine.out.gain.calls.at(-1).goal, 0);
  engine.mute(false);
  assert.equal(engine.out.gain.calls.at(-1).goal, 1);
});

test('whoever is sent to bed and woken again does not play twice', () => {
  const { perf, engine, ctx, pass, heard } = house(['clock']);
  pass(6);
  const { clock } = engine.strips;
  perf.sleep('clock', wall);
  engine.sleep('clock', wall);
  pass(0.12);
  perf.wake('clock', wall);
  engine.wake('clock', wall);
  pass(3);
  const starts = heard().filter((s) => s.at > ctx.currentTime - 2.8).map((s) => s.at.toFixed(2));
  assert.ok(starts.length > 1);
  const most = written(perf, 'clock', wall - 2.9, wall + engine.ahead + 0.1);
  assert.ok(starts.length <= most, `${starts.length} notes instead of ${most}`);
  assert.ok(!clock.shut);
});

test('one odd reading of the audio clock moves nobody, a real gap does', () => {
  const { engine, ctx, pass, heard, perf } = house(['clock', 'tap']);
  pass(4);
  const { skew } = engine;
  ctx.currentTime -= 0.12;
  engine.tick();
  ctx.currentTime += 0.12;
  engine.tick();
  assert.equal(engine.jumps, 0);
  assert.ok(Math.abs(engine.skew - skew) < 0.01);

  pass(0.6, true); // the loudspeaker stood still
  pass(1);
  const mark = ctx.currentTime;
  pass(4);
  assert.ok(engine.jumps >= 1);
  assert.ok(Math.abs(engine.skew - skew - 0.6) < 0.09, String(engine.skew - skew));
  const n = heard().filter((s) => s.at >= mark + 0.5 && s.at < mark + 3.5).length;
  const m = ['clock', 'tap'].reduce((sum, id) => sum + written(perf, id, mark + 0.5 + engine.skew, mark + 3.5 + engine.skew), 0);
  assert.ok(Math.abs(n - m) <= 1, `${n} notes instead of ${m}`);
});

test('after a break the old notes are gone and the tune goes on', async () => {
  const { engine, ctx, pass } = house(['clock', 'tap'], true);
  pass(4);
  const waiting = ctx.sources.filter((s) => s.at > ctx.currentTime + 0.02);
  assert.ok(waiting.length > 0);
  ctx.state = 'suspended';
  pass(30, true);
  engine.start();
  await new Promise((done) => setImmediate(done));
  assert.ok(waiting.every((s) => s.end <= s.at));
  const before = ctx.sources.length;
  pass(2);
  assert.ok(ctx.sources.length > before);
});

test('a tap that is ready sounds at once', () => {
  const { engine, ctx } = house([], true);
  engine.order({ k: 'pop', m: 2 }, wall);
  engine.serve();
  engine.tick();
  engine.play('pop', { m: 2, pan: 0.4 });
  assert.ok(ctx.sources.at(-1).at - ctx.currentTime < 0.01);
});
