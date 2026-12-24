// How loud is everybody? Prints the loudness of each flat on its own over one round of the tune, loudest first,
// in LUFS (ITU-R BS.1770). Handy after touching a sound: the bass and the tune should lead, and nobody should stick out.
//   node projects/quiet-hours/tools/balance.mjs [flat,flat,...]
import { QH, RATE, START, awake } from './load.mjs';

const { LEVEL, makeSound, soundKey } = QH.synth;
const BARS = 16;

function part(id) {
  const perf = awake([id]);
  const mix = new Float32Array(RATE * QH.BAR * (BARS + 1));
  const kept = new Map();
  for (let bar = 0; bar < BARS; bar++)
    for (const event of perf.events(id, START + bar)) {
      const key = soundKey(event);
      if (!kept.has(key)) kept.set(key, makeSound(RATE, event));
      const { data, rate } = kept.get(key);
      const level = (LEVEL[event.k] ?? 1) * (event.notes ? 1 : (event.v ?? 0.7) ** 1.5);
      const from = Math.round((bar * QH.BAR + event.g * QH.SIX) * RATE);
      // Dull sounds are made at half the rate.
      const step = rate / RATE;
      for (let i = 0; i * step < data.length && from + i < mix.length; i++) mix[from + i] += data[Math.floor(i * step)] * level;
    }
  return mix;
}

// The two filters of the loudness standard, for 48 kHz.
function weigh(x) {
  const y = new Float64Array(x.length);
  let [a1, a2, b1, b2, c1, c2, d1, d2] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const shelf = 1.53512485958697 * x[i] - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2;
    [a2, a1, b2, b1] = [a1, x[i], b1, shelf];
    const high = shelf - 2 * c1 + c2 + 1.99004745483398 * d1 - 0.99007225036621 * d2;
    [c2, c1, d2, d1] = [c1, shelf, d1, high];
    y[i] = high;
  }
  return y;
}

function loudness(x) {
  const y = weigh(x);
  const size = RATE * 0.4;
  const energy = [];
  for (let from = 0; from + size <= y.length; from += size / 4) {
    let sum = 0;
    for (let i = from; i < from + size; i++) sum += y[i] * y[i];
    energy.push(sum / size);
  }
  const lufs = (e) => -0.691 + 10 * Math.log10(e + 1e-12);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const audible = energy.filter((e) => lufs(e) > -70);
  const gate = lufs(mean(audible)) - 10;
  return { overall: lufs(mean(audible.filter((e) => lufs(e) > gate))), loudest: Math.max(...energy.map(lufs)) };
}

const ids = process.argv[2] ? process.argv[2].split(',') : QH.PART_IDS;
const rows = ids.map((id) => ({ id, ...loudness(part(id)) })).sort((a, b) => b.overall - a.overall);
console.log('flat          overall   loudest moment');
for (const { id, overall, loudest } of rows) console.log(id.padEnd(13), overall.toFixed(1).padStart(7), loudest.toFixed(1).padStart(16));
