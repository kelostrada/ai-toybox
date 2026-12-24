// The music, as numbers. Run with: node --test projects/quiet-hours/test/score.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QH, START, awake } from '../tools/load.mjs';

const EVERYBODY = QH.PART_IDS;

test('twenty-four flats, and everybody has something to play', () => {
  assert.equal(EVERYBODY.length, 24);
  for (const id of EVERYBODY) {
    const perf = awake([id]);
    let count = 0;
    for (let bar = 0; bar < 16; bar++) count += perf.events(id, START + bar).length;
    assert.ok(count > 0, `${id} is silent for sixteen bars`);
  }
});

test('events stay inside their bar and have a sensible loudness', () => {
  const perf = awake(EVERYBODY);
  for (let bar = START; bar < START + 64; bar++)
    for (const id of EVERYBODY)
      for (const event of perf.events(id, bar)) {
        assert.ok(event.g >= 0 && event.g < 24, `${id} starts a ${event.k} at ${event.g} in bar ${bar}`);
        assert.ok(event.v === undefined || (event.v > 0 && event.v <= 1), `${id} plays a ${event.k} at loudness ${event.v}`);
      }
});

test('two people who look at the same bar hear the same bar', () => {
  const here = awake(EVERYBODY);
  const there = awake([...EVERYBODY].reverse());
  // One of them has been listening for a while, the other has only just arrived.
  for (let bar = START; bar < START + 40; bar++) EVERYBODY.forEach((id) => here.events(id, bar));
  for (let bar = START + 40; bar < START + 72; bar++)
    for (const id of EVERYBODY) assert.deepEqual(here.events(id, bar), there.events(id, bar), `${id}, bar ${bar}`);
});

test('the tune is handed on every two bars, to somebody who can carry it', () => {
  const perf = awake(EVERYBODY);
  const heard = new Set();
  for (let bar = START; bar < START + 48; bar += 2) {
    const { tune } = perf.roles(bar);
    assert.equal(perf.roles(bar + 1).tune, tune);
    assert.ok(QH.CARRIERS.includes(tune), `${tune} has the tune`);
    heard.add(tune);
  }
  assert.equal(heard.size, QH.CARRIERS.length);
});

test('with all twenty-four awake, hardly anything clashes', () => {
  // How long notes hang in the air after they are played, in sixteenths.
  const RING = { star: 9, musicbox: 7, toypiano: 3, drip: 3, piano: 9 };
  const PITCHED = ['star', 'musicbox', 'toypiano', 'drip', 'piano', 'glass', 'howl', 'pizz'];
  const perf = awake(EVERYBODY);
  let together = 0;
  let rubbing = 0;
  for (let bar = START; bar < START + 32; bar++) {
    const notes = [];
    const add = (from, length, pitch, kind) => notes.push({ from, to: from + Math.max(length, RING[kind] || 0), pitch });
    for (const id of EVERYBODY)
      for (const event of perf.events(id, bar)) {
        if (event.notes) for (const line of [event.notes, event.second || [], event.third || []]) line.forEach((n) => add(n.g, n.d, n.m, event.k));
        else if (event.chord) event.chord.forEach((pitch) => add(event.g, event.d, pitch, event.k));
        else if (PITCHED.includes(event.k)) add(event.g, event.d, event.m, event.k);
      }
    for (let i = 0; i < notes.length; i++)
      for (let j = i + 1; j < notes.length; j++) {
        const overlap = Math.min(notes[i].to, notes[j].to) - Math.max(notes[i].from, notes[j].from);
        if (overlap <= 0) continue;
        together += overlap;
        const gap = Math.abs(notes[i].pitch - notes[j].pitch);
        if (gap === 1 || gap === 13) rubbing += overlap;
      }
  }
  const share = rubbing / together;
  assert.ok(share < 0.02, `${(share * 100).toFixed(1)}% of the time two notes share is a semitone or a minor ninth`);
});
