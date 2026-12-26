// Every sound is worked out from scratch, so every sound can go wrong. Run with: node --test projects/quiet-hours/test/sound.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { QH, RATE, START, awake } from '../tools/load.mjs';

const { SOUNDS, LOOPS, HALF, makeSound, mtof } = QH.synth;

// One example of each kind of event that comes up in 64 bars, and then the noises of the street.
const examples = new Map();
const perf = awake(QH.PART_IDS);
for (let bar = START; bar < START + 64; bar++)
  for (const id of QH.PART_IDS) for (const event of perf.events(id, bar)) if (!examples.has(event.k)) examples.set(event.k, event);
for (const kind of Object.keys(SOUNDS)) if (!examples.has(kind)) examples.set(kind, { k: kind, m: 0, v: 0.7 });

for (const [kind, event] of examples)
  test(`sound: ${kind}`, () => {
    const { data, rate } = makeSound(RATE, event);
    let peak = 0;
    for (const x of data) {
      assert.ok(Number.isFinite(x), 'not a number');
      peak = Math.max(peak, Math.abs(x));
    }
    assert.ok(rate > 0 && data.length > 0, 'empty');
    assert.ok(peak > 0.01, `silent (peak ${peak})`);
    assert.ok(peak < 1.6, `far too loud (peak ${peak})`);
  });

// What the scenes ask for, read from their source: [when, 'name', which one, how loud] and noise('name', x, { m: which one }).
// A sound that needs a note and does not get one is made of NaN, and a browser that has to play that stays silent for good.
const js = new URL('../../../public/quiet-hours/js/', import.meta.url);
const asked = new Map();
for (const file of readdirSync(js)) {
  if (['score.js', 'synth.js', 'fx.js', 'fx2.js', 'engine.js', 'kitchen.js', 'art-index.js'].includes(file)) continue;
  const source = readFileSync(new URL(file, js), 'utf8');
  const ask = (name, which, at) => {
    const m = which === undefined ? undefined : Number(which);
    // (a note that is worked out on the spot can't be read from here)
    if (!SOUNDS[name] || Number.isNaN(m)) return;
    const key = m === undefined ? name : `${name} ${m}`;
    if (!asked.has(key)) asked.set(key, { name, m, at: `${file}:${source.slice(0, at).split('\n').length}` });
  };
  for (const x of source.matchAll(/\[[^[\]'"]+,\s*'([a-z]+\d?)'\s*(?:,\s*([^,\]]+))?\s*[,\]]/g)) ask(x[1], x[2], x.index);
  for (const x of source.matchAll(/\.noise\(\s*'([a-z]+\d?)'\s*,[^,;]+(?:,\s*\{([^}]*)\})?\s*\)/g))
    ask(x[1], x[2]?.match(/\bm: ([^,}]+)/)?.[1], x.index);
  // Tunes: note('name', ...). Which notes they are is worked out on the spot, so ask for one in the middle.
  for (const x of source.matchAll(/\.note\(\s*'([a-z]+\d?)'/g)) ask(x[1], '60', x.index);
}

test(`the ${asked.size} noises the scenes ask for`, () => {
  assert.ok(asked.size > 200, 'hardly any found');
  for (const [key, { name, m, at }] of asked) {
    const event = QH.solo(name, { m });
    let peak = 0;
    for (const x of SOUNDS[name](HALF.has(name) ? RATE / 2 : RATE, event)) {
      assert.ok(Number.isFinite(x), `${key} (${at}) is not made of numbers`);
      peak = Math.max(peak, Math.abs(x));
    }
    assert.ok(peak > 0.01, `${key} (${at}) is silent`);
    if (/mtof\(e\.m|m: e\.m/.test(SOUNDS[name])) assert.ok(event.m === undefined || event.m >= 30, `${key} (${at}) is too low for anybody to hear`);
  }
});

for (const kind of Object.keys(LOOPS))
  test(`loop: ${kind}`, () => {
    const data = LOOPS[kind](RATE / 2);
    assert.ok(data.length > 0 && data.every(Number.isFinite));
    assert.ok(data.some((x) => Math.abs(x) > 0.001));
  });

for (const id of ['cello', 'shower', 'trumpet', 'ghost', 'gramophone'])
  test(`${id} is in tune, near enough`, () => {
    const off = [];
    for (let bar = 0; bar < 16; bar++) {
      const event = awake([id])
        .events(id, START + bar)
        .find((e) => e.notes);
      const { data, rate } = makeSound(RATE, event);
      for (const note of event.notes) {
        if (note.d < 4) continue;
        // Compare the middle of the note with itself, a little later: the best match is one period.
        const wanted = mtof(note.m);
        const from = Math.floor(((note.g + note.d * 0.62) / 6) * rate);
        const span = Math.floor(rate * 0.09);
        let best = 0;
        let period = 0;
        for (let lag = Math.floor((rate / wanted) * 0.9); lag <= Math.ceil((rate / wanted) * 1.1); lag++) {
          let match = 0;
          for (let i = 0; i < span; i++) match += data[from + i] * data[from + i + lag];
          if (match > best) [best, period] = [match, lag];
        }
        off.push(1200 * Math.log2(rate / period / wanted));
      }
    }
    const mean = off.reduce((a, b) => a + b, 0) / off.length;
    assert.ok(Math.abs(mean) < 20, `${mean.toFixed(0)} cents off on average`);
  });
