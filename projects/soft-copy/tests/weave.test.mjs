// Text to cloth and back, and the file for real looms. Run with: node --test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const source = fs.readFileSync(new URL('../src/10-weave.js', import.meta.url), 'utf8');
const { weaveText, readCloth, weaveFile, lifted, THREADING, ENDS, PICK } = new Function(source + '\nreturn { weaveText, readCloth, weaveFile, lifted, THREADING, ENDS, PICK };')();

const ADA = 'we may say most aptly that the Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.';
// what somebody looking at the cloth can see: 1 a raised thread, -1 wool, 0 a hole
const look = (rows, hole = () => false) => (row, end) => !rows[row] || hole(row, end) ? 0 : lifted(rows[row], end) ? 1 : -1;

test('the threading mirrors itself and can weave plain cloth too', () => {
  const shafts = [...THREADING];
  assert.equal(shafts.length, ENDS);
  assert.deepEqual(shafts, shafts.toReversed());
  for (let i = 1; i < ENDS; i++) assert.equal((shafts[i] ^ shafts[i - 1]) & 1, 1, `ends ${i - 1} and ${i} sit on shafts of the same parity`);
});

for (const text of ['love', 'x', 'ÿ', 'a  b', 'line one\nline two', 'zażółć gęślą jaźń', '日本語のテキスト', '🧵 to 🧶', '1234567890 !@#$%^&*()', ADA]) {
  test(`reads back ${JSON.stringify(text.slice(0, 40))}`, () => {
    const { rows } = weaveText(text);
    assert.equal(readCloth(look(rows), rows.length)?.text, text);
  });
}

test('reads back with 30% of the cloth eaten', () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const { rows } = weaveText(ADA), eaten = new Uint8Array(rows.length * ENDS);
  for (let n = 0; n < eaten.length * .3;) {
    const y = random() * rows.length, x = random() * ENDS, r = 2 + random() * 7;
    for (let row = Math.max(0, Math.floor(y - r)); row < Math.min(rows.length, y + r); row++) {
      for (let end = Math.max(0, Math.floor(x - r * 1.5)); end < Math.min(ENDS, x + r * 1.5); end++) {
        const i = row * ENDS + end;
        if (!eaten[i] && ((row - y) / r) ** 2 + ((end - x) / r / 1.5) ** 2 < 1) { eaten[i] = 1; n++; }
      }
    }
  }
  assert.equal(readCloth(look(rows, (row, end) => eaten[row * ENDS + end]), rows.length)?.text, ADA);
});

test('no wool floats over more than 13 threads', () => {
  for (const row of weaveText(ADA).rows.filter(r => r.kind === PICK)) {
    for (let end = 0, float = 0; end < ENDS; end++) {
      float = lifted(row, end) ? 0 : float + 1;
      assert.ok(float <= 13, `a float of ${float}`);
    }
  }
});

const WOOL = { warp: '#e6dcc6', yarns: ['#c4243f', '#1f6a94', '#e8871a', '#4f7a34', '#efb91f', '#6b3a72'], line: '#2a2350' };

test('the loom file says the same as the cloth', () => {
  const cloth = weaveText(ADA), file = weaveFile(cloth, ADA, WOOL);
  const wif = {};
  let section;
  for (const line of file.split('\r\n').filter(Boolean)) {
    if (line.startsWith('[')) section = wif[line.slice(1, -1)] = new Map();
    else section.set(line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1));
  }
  assert.equal(wif.WIF.get('Version'), '1.1');
  for (const name of wif.CONTENTS.keys()) assert.ok(wif[name], `[${name}] is promised but missing`);
  assert.equal(+wif.WARP.get('Threads'), ENDS);
  assert.deepEqual([...wif.THREADING.values()].map(Number), [...THREADING].map(shaft => shaft + 1));
  assert.equal(+wif.WEFT.get('Threads'), wif.LIFTPLAN.size);
  const picks = [...wif.LIFTPLAN].map(([n, shafts]) => ({ byte: shafts.split(',').reduce((sum, s) => sum | 1 << s - 1, 0), wool: wif['WEFT COLORS'].get(n) !== '1' }));
  assert.deepEqual(picks.filter(p => p.wool).map(p => p.byte), cloth.rows.filter(r => r.kind === PICK).map(r => r.byte));
  for (let i = 1; i < picks.length; i++) assert.ok(!(picks[i].wool && picks[i - 1].wool), 'two rows of wool with no plain weave between them');
});

test('the loom file spells its title in letters a loom from 1997 knows', () => {
  for (const [text, title] of [['Zażółć gęślą\njaźń', 'Zazolc gesla jazn'], ['Ærø – “½ Straße”', 'AEro - "1/2 Strasse"'], ['🧵 to 🧶', '? to ?']]) {
    assert.equal(weaveFile(weaveText(text), text, WOOL).match(/^Title=(.*)$/m)[1], title);
  }
});
