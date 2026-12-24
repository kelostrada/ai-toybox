/* ───────────────────────── math ─────────────────────────
   Column-major 4×4 matrices, plain [x,y,z] vectors.
   World axes: x = direction of travel, y = up, z = toward the reader. */
const { PI, sin, cos, abs, min, max, sqrt, floor, pow, exp, atan2, acos, hypot, sign, round, ceil, log10 } = Math;
const TAU = PI * 2, DEG = PI / 180;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const smoother = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const damp = (a, b, rate, dt) => mix(b, a, exp(-rate * dt));
const mod = (a, n) => ((a % n) + n) % n;
const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const hash2 = (a, b) => hash(a * 1.31 + b * 57.17 + 3.7);
const noise1 = x => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; };

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const slerp3 = (a, b, t) => {           // between directions
  const d = clamp(dot(a, b), -1, 1), th = acos(d);
  if (th < 1e-3) return norm(lerp3(a, b, t));
  const s = sin(th), p = sin((1 - t) * th) / s, q = sin(t * th) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
};

const mI = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mMul = (a, b) => {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const mT = (x, y = 0, z = 0) => Array.isArray(x) ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x[0], x[1], x[2], 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const mS = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const mRX = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const mRY = a => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const mRZ = a => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const mAxis = (u, a) => {
  const [x, y, z] = norm(u), c = cos(a), s = sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0,
    t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
};
const mBasis = (x, y, z, o = [0, 0, 0]) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1];
const mChain = (...m) => m.reduce(mMul);
const mPt = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const mDir = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
const mPersp = (fovy, aspect, n, f, ox = 0, oy = 0) => {      // ox, oy: lens shift in NDC
  const t = 1 / Math.tan(fovy / 2), k = 1 / (n - f);
  return [t / aspect, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (f + n) * k, -1, 0, 0, 2 * f * n * k, 0];
};
const mOrtho = (l, r, b, t, n, f) => [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1];
const mLook = (e, c, u = [0, 1, 0]) => {
  const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
};
const mInv = m => {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g,
    G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
  let t = A * L - B * K + C * J + D * I - E * H + F * G; t = 1 / t;
  return [(f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (o * F - p * E + q * D) * t, (k * E - j * F - l * D) * t,
    (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (p * C - n * F - q * B) * t, (i * F - k * C + l * B) * t,
    (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - o * C + q * A) * t, (j * C - i * E - l * A) * t,
    (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (o * B - n * D - p * A) * t, (i * D - j * B + k * A) * t];
};

/* Catmull-Rom through rows of numbers (any width). */
const spline = (P, t) => {
  const n = P.length - 1, x = clamp(t) * n, i = min(floor(x), n - 1), f = x - i;
  const a = P[max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[min(i + 2, n)];
  const f2 = f * f, f3 = f2 * f, o = [];
  for (let k = 0; k < b.length; k++)
    o.push(.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3));
  return o;
};
/* Two-bone IK: returns the middle joint, bending toward `pole`. */
const ik = (a, c, l1, l2, pole) => {
  const ac = sub(c, a), d = clamp(len(ac), abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4), u = norm(ac);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(l1 * l1 - x * x, 0));
  let v = sub(pole, mul(u, dot(pole, u))); v = norm(v);
  return mad(mad(a, u, x), v, h);
};
const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
