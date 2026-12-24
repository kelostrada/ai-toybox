// The solver against shapes whose notes are known from a formula.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FEM } from '../page.mjs';

const nu = 0.3, radius = 0.5, thick = 0.01;
const close = (got, want, percent, what) => assert.ok(Math.abs(got / want - 1) * 100 < percent, `${what}: got ${got}, expected ${want}`);

function tube(elements, height) { // three nodes through the wall, two steps up it for each element
  const rows = 2 * elements + 1, R = new Float64Array(rows * 3), Z = new Float64Array(rows * 3);
  for (let i = 0; i < rows; i++) for (let k = 0; k < 3; k++) { R[i * 3 + k] = radius + thick * (k - 1) / 2; Z[i * 3 + k] = height * (1 - i / (rows - 1)); }
  const mesh = { ne: elements, R, Z, sign: 1 };
  let sys = FEM.assemble(mesh, nu);
  if (!sys.ok) { mesh.sign = -1; sys = FEM.assemble(mesh, nu); }
  assert.ok(sys.ok);
  return sys;
}
const lowest = (sys, n) => Math.sqrt(FEM.modes(sys, n, 3, null, 40, { clamp: 0, shift: 1e-3 })[0].w2);

test('a thin free ring bends in its own plane as the textbook says', () => {
  const height = 0.02, sys = tube(4, height);
  close(sys.volume, 2 * Math.PI * radius * thick * height, 1e-6, 'volume');
  for (const n of [2, 3, 4, 5]) close(lowest(sys, n), Math.sqrt(thick ** 2 / 12 / radius ** 4 * n * n * (n * n - 1) ** 2 / (n * n + 1)), 0.2, `n = ${n}`);
});

test("a long thin cylinder follows Rayleigh's formula", () => {
  const sys = tube(20, 2);
  for (const n of [2, 3, 4]) close(lowest(sys, n), Math.sqrt(thick ** 2 / 12 / (1 - nu * nu) / radius ** 4 * n * n * (n * n - 1) ** 2 / (n * n + 1)), 0.5, `n = ${n}`);
});
