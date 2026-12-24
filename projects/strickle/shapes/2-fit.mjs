// Step 2. A tracing is only good to a pixel or two, so nudge it until hum, prime, tierce, quint and nominal are the
// notes the paper measured. The result is the church bell in the page.
import { fileURLToPath } from 'url';
import { Profile, Tuner, round, typed } from '../page.mjs';
import { DIAMETER, FIVE, HZ, NU, RHO } from './measured.mjs';
import { stations } from './1-trace.mjs';

const start = typed(stations), want = FIVE.map((f) => Math.log(f / HZ));
let shape = Profile.clone(start), state = null, steps = 0, step;
do {
  step = Tuner.step(shape, NU, Tuner.FIVE, want, { sigA: 0.006, sigB: 0.004, ell: 1, maxStep: 0.004 }, state);
  shape = step.shape; state = step.state; steps++;
} while (step.err >= 2e-4 && !step.stuck && steps < 30);

export const church = round(shape);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const most = (f) => (Math.max(...Array.from(start.r, (_, i) => f(i))) * DIAMETER * 1000).toFixed(1);
  console.log(church);
  console.log(`${steps} steps, ${state.w.map((w) => (w * HZ).toFixed(1)).join(' ')} Hz, ${(state.sys.volume * DIAMETER ** 3 * RHO).toFixed(1)} kg`);
  console.log(`moved ${most((i) => Math.hypot(shape.r[i] - start.r[i], shape.z[i] - start.z[i]))} mm at most, thickness changed ${most((i) => Math.abs(shape.t[i] - start.t[i]))} mm at most`);
}
