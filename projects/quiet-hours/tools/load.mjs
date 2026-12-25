// The score, the synthesiser and the engine that lies between them load without a browser. This does it in Node.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const js = new URL('../../../public/quiet-hours/js/', import.meta.url);

globalThis.QH = {};
for (const file of ['score.js', 'synth.js', 'fx.js', 'fx2.js', 'engine.js']) require(fileURLToPath(new URL(file, js)));
export const { QH } = globalThis;

export const RATE = 48000;

// A whole number of sixteen-bar forms after the epoch, so tests always start at the top of the tune.
export const START = 445000000 - (445000000 % 16);

// A performance with these residents awake.
export function awake(ids) {
  const perf = new QH.Performance();
  for (const id of ids) perf.awake.add(id);
  return perf;
}
