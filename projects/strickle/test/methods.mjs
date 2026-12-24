// The rules of change ringing: every row holds each bell once, no bell moves more than one place between rows,
// no row comes twice, and the last row is the first again.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Music } from '../page.mjs';

const ROUNDS = '012345';
function check(rows, length) {
  const seen = new Set(); let last = [...ROUNDS].map(Number);
  for (const row of rows) {
    const s = row.join('');
    assert.equal([...s].sort().join(''), ROUNDS, `${s} is not a row of six`);
    for (let bell = 0; bell < 6; bell++) assert.ok(Math.abs(row.indexOf(bell) - last.indexOf(bell)) <= 1, `bell ${bell + 1} jumps into ${s}`);
    assert.ok(!seen.has(s), `${s} comes twice`); seen.add(s); last = [...row];
    if (s === ROUNDS) break;
    assert.ok(seen.size <= 720, 'never comes round');
  }
  assert.equal(last.join(''), ROUNDS); assert.equal(seen.size, length);
}

for (const [name, length] of [['hunt', 12], ['bob', 60], ['kent', 120], ['cambridge', 120]]) test(`${name} comes round after ${length} rows`, () => check(Music.rowsOf(Music.METHODS[name]), length));

test('all 720 rows, each once', () => {
  let row = [...ROUNDS].map(Number);
  check(Music.extent().lead.map((change) => (row = Music.apply(row, change))), 720);
});
