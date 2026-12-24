/* profile.js — the strickle: a wall section described by a few stations.
 *
 * Each station has a point (r, z) on the OUTER face and a wall thickness t
 * measured square to it. Outer and inner faces are centripetal Catmull–Rom
 * curves through those stations, so nothing overshoots when you yank a point.
 * Unit of length: the nominal mouth diameter.
 */
(function (root) {
  'use strict';
  const R0 = 0.012; // small hole on the axis where the bolt goes

  const clone = (s) => ({ r: Float64Array.from(s.r), z: Float64Array.from(s.z), t: Float64Array.from(s.t) });

  /* Centripetal Catmull–Rom through points X,Y (arrays). Returns knots + tangents
   * in Hermite form (Barry–Goldman collapsed), so evaluation is cheap. */
  function spline(X, Y, knots) {
    const n = X.length;
    let k = knots;
    if (!k) {
      k = new Float64Array(n);
      for (let i = 1; i < n; i++) k[i] = k[i - 1] + Math.max(1e-4, Math.pow(Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]), 0.5));
    }
    const mx = new Float64Array(n), my = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) {
      const a = k[i] - k[i - 1], b = k[i + 1] - k[i];
      const w0 = b / (a + b), w1 = a / (a + b);
      mx[i] = w0 * (X[i] - X[i - 1]) / a + w1 * (X[i + 1] - X[i]) / b;
      my[i] = w0 * (Y[i] - Y[i - 1]) / a + w1 * (Y[i + 1] - Y[i]) / b;
    }
    // natural-ish ends: quadratic through the end segment
    const e = (P, m, i, j) => 1.5 * (P[j] - P[i]) / (k[j] - k[i]) - 0.5 * m[j];
    mx[0] = e(X, mx, 0, 1); my[0] = e(Y, my, 0, 1);
    mx[n - 1] = 1.5 * (X[n - 1] - X[n - 2]) / (k[n - 1] - k[n - 2]) - 0.5 * mx[n - 2];
    my[n - 1] = 1.5 * (Y[n - 1] - Y[n - 2]) / (k[n - 1] - k[n - 2]) - 0.5 * my[n - 2];
    return { X, Y, k, mx, my, n };
  }
  function at(s, i, f, out) { // point on segment i at fraction f
    const h = s.k[i + 1] - s.k[i], f2 = f * f, f3 = f2 * f;
    const a = 2 * f3 - 3 * f2 + 1, b = (f3 - 2 * f2 + f) * h, c = -2 * f3 + 3 * f2, d = (f3 - f2) * h;
    out[0] = a * s.X[i] + b * s.mx[i] + c * s.X[i + 1] + d * s.mx[i + 1];
    out[1] = a * s.Y[i] + b * s.my[i] + c * s.Y[i + 1] + d * s.my[i + 1];
    return out;
  }

  /* Build both faces. Inner points sit at outer + t × inward normal. */
  function faces(shape) {
    const n = shape.r.length;
    const O = spline(shape.r, shape.z);
    const ir = new Float64Array(n), iz = new Float64Array(n), nx = new Float64Array(n), nz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let tx = O.mx[i], ty = O.my[i];
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      // walking crown → lip with the axis on the left-hand side: inward normal = (ty, -tx)
      nx[i] = ty; nz[i] = -tx;
      if (i === 0) { nx[i] = 0; nz[i] = -1; }
      ir[i] = Math.max(R0, shape.r[i] + shape.t[i] * nx[i]);
      iz[i] = shape.z[i] + shape.t[i] * nz[i];
    }
    const I = spline(ir, iz, O.k);
    return { O, I, nx, nz, n };
  }

  /* Sample both faces at m+1 stations, evenly spaced along the wall. */
  function sample(shape, m) {
    const F = faces(shape), n = F.n, sub = 14;
    const a = [0, 0], b = [0, 0];
    const tot = (n - 1) * sub;
    const len = new Float64Array(tot + 1);
    let px = 0, py = 0;
    for (let q = 0; q <= tot; q++) {
      const i = Math.min(n - 2, (q / sub) | 0), f = q / sub - i;
      at(F.O, i, f, a); at(F.I, i, f, b);
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
      if (q) len[q] = len[q - 1] + Math.hypot(x - px, y - py);
      px = x; py = y;
    }
    const ro = new Float64Array(m + 1), zo = new Float64Array(m + 1), ri = new Float64Array(m + 1), zi = new Float64Array(m + 1), u = new Float64Array(m + 1);
    let q = 0;
    for (let k = 0; k <= m; k++) {
      const t = len[tot] * k / m;
      while (q < tot - 1 && len[q + 1] < t) q++;
      const g = (t - len[q]) / Math.max(1e-12, len[q + 1] - len[q]);
      const uu = Math.min(n - 1, (q + Math.min(1, Math.max(0, g))) / sub);
      const i = Math.min(n - 2, uu | 0), f = uu - i;
      at(F.O, i, f, a); at(F.I, i, f, b);
      ro[k] = Math.max(R0, a[0]); zo[k] = a[1]; ri[k] = Math.max(R0, b[0]); zi[k] = b[1]; u[k] = uu;
    }
    return { m, ro, zo, ri, zi, u, length: len[tot], faces: F };
  }

  /* Finite-element mesh: ne elements along the wall, one biquadratic through it. */
  function mesh(shape, ne) {
    const S = sample(shape, 2 * ne);
    const R = new Float64Array((2 * ne + 1) * 3), Z = new Float64Array((2 * ne + 1) * 3);
    for (let k = 0; k <= 2 * ne; k++) for (let c = 0; c < 3; c++) {
      R[k * 3 + c] = S.ri[k] + (S.ro[k] - S.ri[k]) * c / 2;
      Z[k * 3 + c] = S.zi[k] + (S.zo[k] - S.zi[k]) * c / 2;
    }
    return { ne, R, Z, sign: 1, S };
  }

  root.Profile = { spline, at, faces, sample, mesh, clone, R0 };
})(typeof window !== 'undefined' ? window : globalThis);
