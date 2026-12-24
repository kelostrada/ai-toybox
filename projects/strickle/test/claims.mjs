// What the notes at the foot of the page say about its accuracy, worked out from the bell it ships.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FEM, Profile, SHAPES, Voice, typed } from '../page.mjs';
import { DIAMETER, HZ, MEASURED, NU, RHO, WEIGHT } from '../shapes/measured.mjs';

const tuned = new Set(['2.0', '2.1', '3.0', '3.1', '4.0']), church = typed(SHAPES.church);
const sys = FEM.assemble(Profile.mesh(church, 40), NU), off = {};
for (const n in MEASURED) FEM.modes(sys, +n, MEASURED[n].length, null, 40).forEach((q, i) => { off[`${n}.${i}`] = (Math.sqrt(q.w2) * HZ / MEASURED[n][i] - 1) * 100; });

test('it comes out 15 kg light', () => {
  assert.equal(Math.round(WEIGHT - sys.volume * DIAMETER ** 3 * RHO), 15);
});
test('five notes are tuned to the real bell', () => {
  for (const k of tuned) assert.ok(Math.abs(off[k]) < 0.1, `${k} is ${off[k].toFixed(3)}% out`);
});
test('of 32 more notes, 30 land within 3%', (t) => {
  const rest = Object.keys(off).filter((k) => !tuned.has(k)).map((k) => Math.abs(off[k])).sort((a, b) => a - b);
  t.diagnostic(`median ${rest[rest.length >> 1].toFixed(2)}%, worst ${rest.at(-1).toFixed(2)}%`);
  assert.equal(rest.length, 32);
  assert.equal(rest.filter((x) => x <= 3).length, 30);
});
test('the page cuts the bell into 24 rings', () => {
  assert.equal(Voice.voice(church, { mat: Voice.MATERIALS.bronze, D: DIAMETER }).mesh.ne, 24);
});
