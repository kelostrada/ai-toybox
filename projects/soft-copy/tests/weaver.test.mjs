// Changes the text at random moments, often with the shuttle in mid-throw. The weaver must
// never throw an error, and once left alone the cloth must say what the text says.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = name => fs.readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const { weaveText, Weaver, plain } = new Function('clamp', 'mix', 'ease', read('10-weave.js') + '\n' + read('80-weaver.js') + '\nreturn { weaveText, Weaver, plain };')(clamp, mix, ease);

let seed = 7;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = list => list[random() * list.length | 0];
const WORDS = ['moth', 'wool ', 'a', ' ', 'zażółć ', 'the loom ', '🧵', 'x', '\n', 'this sentence is a blanket '];

function edit(text) {
  const chars = [...text], what = random();
  if (what < .5) return text + pick(WORDS);
  if (what < .8) return chars.slice(0, -1 - (random() * 3 | 0)).join('');
  if (what < .87) return '';
  chars.splice(random() * chars.length | 0, 1 + random() * 2 | 0, pick(WORDS));
  return chars.join('');
}

const head = 3, headRows = weaveText('', { open: true, head }).rows.length;
const rowsFor = text => weaveText(text, { open: true, head }).rows.slice(headRows);

function session() {
  const nothing = () => { }, eight = () => new Array(8).fill(0);
  const loom = { lift: eight(), wob: eight(), phase: eight(), slide: 0 }, sound = { strum: nothing, thud: nothing, shuttle: nothing, clack: nothing };
  const cloth = { rows: [], load(rows) { this.rows = [...rows]; }, push(row) { this.rows.push(row); }, pop() { return this.rows.pop(); } };
  const weaver = new Weaver(loom, cloth, sound), under = plain(20), border = weaveText('', { open: true, head }).rows.slice(0, headRows);
  weaver.dress(under, border);
  let text = '';
  for (let i = 0; i < 30; i++) {
    text = edit(text); weaver.want(rowsFor(text));
    for (let t = random() ** 2 * .5; t > 0; t -= 1 / 60) weaver.update(1 / 60);
  }
  for (let i = 0; weaver.busy && i < 60 * 40; i++) weaver.update(1 / 60);
  assert.ok(!weaver.busy, 'the weaver never finished');
  const facts = rows => rows.map(r => [r.kind, r.byte, r.yarn, r.word, r.ch].join());
  assert.deepEqual(facts(cloth.rows), facts([...under, ...border, ...rowsFor(text)]), `wrong cloth for ${JSON.stringify(text)}`);
}

test('500 sessions of 30 random edits', () => { for (let i = 0; i < 500; i++) session(); });
