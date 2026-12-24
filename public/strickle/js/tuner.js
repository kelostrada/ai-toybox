/* tuner.js — bend the note and the bronze follows.
 *
 * For a mode φ, Rayleigh's quotient λ = strain energy / kinetic energy is
 * stationary, so to first order you can deform the wall, keep φ frozen, and
 * read off how the note moves. That gives a cheap Jacobian; a damped
 * least-norm step (with a prior that likes smooth, gentle deformations) then
 * walks the profile toward whatever partials you ask for.
 */
(function (root) {
  'use strict';
  const { FEM, Profile } = root;
  const T_MIN = 0.011, T_MAX = 0.17;

  /* strain (U) and kinetic (T) energy of given nodal fields on a mesh */
  function energies(mesh, nu, list) {
    const { ne, R, Z } = mesh, GP = FEM.GP;
    const lam = nu / ((1 + nu) * (1 - 2 * nu)), mu = 1 / (2 * (1 + nu));
    const K = list.length, U = new Float64Array(K), T = new Float64Array(K);
    const Nr = new Float64Array(9), Nz = new Float64Array(9);
    let ok = true;
    for (let e = 0; e < ne; e++) {
      const n0 = e * 6;
      for (let g = 0; g < 9; g++) {
        const gp = GP[g], N = gp.N;
        let r = 0, ra = 0, rb = 0, za = 0, zb = 0;
        for (let i = 0; i < 9; i++) {
          const x = R[n0 + i], y = Z[n0 + i];
          r += N[i] * x; ra += gp.Na[i] * x; rb += gp.Nb[i] * x; za += gp.Na[i] * y; zb += gp.Nb[i] * y;
        }
        const det = ra * zb - rb * za;
        if (!(det * mesh.sign > 1e-9)) ok = false;
        const inv = 1 / det, wt = gp.w * Math.abs(det) * r, ir = 1 / r;
        for (let i = 0; i < 9; i++) {
          Nr[i] = (gp.Na[i] * zb - gp.Nb[i] * za) * inv;
          Nz[i] = (-gp.Na[i] * rb + gp.Nb[i] * ra) * inv;
        }
        for (let k = 0; k < K; k++) {
          const x = list[k].x, n = list[k].n;
          let u = 0, v = 0, w = 0, ur = 0, uz = 0, vr = 0, vz = 0, wr = 0, wz = 0;
          for (let i = 0, d = n0 * 3; i < 9; i++, d += 3) {
            const a = x[d], b = x[d + 1], c = x[d + 2], Ni = N[i], ri = Nr[i], zi = Nz[i];
            u += Ni * a; v += Ni * b; w += Ni * c;
            ur += ri * a; vr += ri * b; wr += ri * c;
            uz += zi * a; vz += zi * b; wz += zi * c;
          }
          const e1 = ur, e2 = (u + n * v) * ir, e3 = wz, g1 = uz + wr, g2 = vr - (n * u + v) * ir, g3 = vz - n * w * ir;
          const tr = e1 + e2 + e3;
          U[k] += wt * (lam * tr * tr + 2 * mu * (e1 * e1 + e2 * e2 + e3 * e3) + mu * (g1 * g1 + g2 * g2 + g3 * g3));
          T[k] += wt * (u * u + v * v + w * w);
        }
      }
    }
    return { U, T, ok };
  }

  // The five partials founders tune, as (n, index within n)
  const FIVE = [
    { key: 'hum', n: 2, i: 0 }, { key: 'prime', n: 2, i: 1 }, { key: 'tierce', n: 3, i: 0 },
    { key: 'quint', n: 3, i: 1 }, { key: 'nominal', n: 4, i: 0 },
  ];

  /* ω for a set of partials; returns the raw modes too. */
  function partials(shape, nu, set, ne, warm) {
    const mesh = Profile.mesh(shape, ne || 24);
    const sys = FEM.assemble(mesh, nu);
    if (!sys.ok) return null;
    const need = {};
    for (const p of set) need[p.n] = Math.max(need[p.n] || 0, p.i + 1);
    const byN = {};
    for (const n in need) {
      const st = warm && warm.byN[n] && warm.byN[n].length && warm.byN[n][0].x.length === sys.N ? warm.byN[n].map((m) => m.x) : null;
      const m = FEM.modes(sys, +n, need[n], st, 2 * need[n] + 8);
      if (!m || m.length < need[n]) return null;
      byN[n] = m;
    }
    const list = set.map((p) => byN[p.n][p.i]);
    return { mesh, sys, byN, list, w: list.map((m) => Math.sqrt(Math.max(m.w2, 1e-12))) };
  }

  /* Move station i by a along its outward normal, and thicken it by b. */
  function perturb(shape, F, i, a, b) {
    const s = Profile.clone(shape);
    if (a) { s.r[i] -= a * F.nx[i]; s.z[i] -= a * F.nz[i]; }
    if (b) s.t[i] += b;
    return s;
  }

  function solveSym(A, b) { // tiny dense Cholesky-free Gaussian elimination
    const n = b.length, M = A.map((r, i) => Float64Array.from([...r, b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = new Float64Array(n);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }

  /* One step toward target ln ω for each partial in `set`.
   * opts: { sigA: freedom of the shape, sigB: freedom of the thickness, ell: smoothness (stations),
   *         weight: per-partial tolerance in ln units, maxStep } */
  function step(shape, nu, set, target, opts, state) {
    const o = Object.assign({ sigA: 0.03, sigB: 0.012, ell: 1.3, tol: 0.0006, maxStep: 0.012, ne: 24, home: null, pull: 0 }, opts);
    const st = state || partials(shape, nu, set, o.ne);
    if (!st) return null;
    const m = shape.r.length, first = 2; // crown plate stays put
    const F = Profile.faces(shape), P = set.length;
    const base = energies(st.mesh, nu, st.list);
    const J = Array.from({ length: P }, () => new Float64Array(2 * m));
    const h = 2e-4;
    for (let i = first; i < m; i++) for (let kind = 0; kind < 2; kind++) {
      const s = kind ? perturb(shape, F, i, 0, h) : perturb(shape, F, i, h, 0);
      const e = energies(Profile.mesh(s, o.ne), nu, st.list);
      for (let k = 0; k < P; k++) {
        const l0 = base.U[k] / base.T[k], l1 = e.U[k] / e.T[k];
        J[k][kind * m + i] = 0.5 * (l1 - l0) / l0 / h; // d ln ω / d param
      }
    }
    // prior covariance: smooth in station index, position and thickness independent
    const cov = (a, b) => {
      const ka = a >= m, kb = b >= m; if (ka !== kb) return 0;
      const i = a % m, j = b % m, d = (i - j) / o.ell;
      const g = Math.exp(-0.5 * d * d);
      if (ka) return o.sigB * o.sigB * g * Math.sqrt(tw(i) * tw(j));
      return o.sigA * o.sigA * g * (i === m - 1 || j === m - 1 ? 0.35 : 1);
    };
    const tw = (i) => Math.max(0.25, shape.t[i] / 0.04); // thick places may change more
    const idx = []; for (let i = first; i < m; i++) idx.push(i); for (let i = first; i < m; i++) idx.push(m + i);
    const CJ = Array.from({ length: P }, () => new Float64Array(2 * m));
    for (let k = 0; k < P; k++) for (const a of idx) { let s = 0; for (const b of idx) s += cov(a, b) * J[k][b]; CJ[k][a] = s; }
    const G = Array.from({ length: P }, (_, k) => Float64Array.from({ length: P }, (_, l) => { let s = 0; for (const a of idx) s += J[k][a] * CJ[l][a]; return s + (k === l ? Math.pow(Array.isArray(o.tol) ? o.tol[k] : o.tol, 2) : 0); }));
    const res = target.map((t, k) => t - Math.log(st.w[k]));
    const y = solveSym(G, res);
    const d = new Float64Array(2 * m);
    let mx = 0;
    for (const a of idx) { for (let k = 0; k < P; k++) d[a] += CJ[k][a] * y[k]; mx = Math.max(mx, Math.abs(d[a]) * (a >= m ? 1.6 : 1)); }
    let g = mx > o.maxStep ? o.maxStep / mx : 1;
    for (let tries = 0; tries < 5; tries++, g *= 0.4) {
      const s = Profile.clone(shape);
      for (let i = first; i < m; i++) {
        s.r[i] -= g * d[i] * F.nx[i]; s.z[i] -= g * d[i] * F.nz[i];
        s.t[i] = Math.min(T_MAX, Math.max(T_MIN, s.t[i] + g * d[m + i]));
        s.r[i] = Math.max(0.03, s.r[i]);
      }
      const nx = partials(s, nu, set, o.ne, st);
      if (nx) return { shape: s, state: nx, res, err: Math.max(...target.map((t, k) => Math.abs(t - Math.log(nx.w[k])))), J };
    }
    return { shape, state: st, res, err: Math.max(...res.map(Math.abs)), stuck: true, J };
  }

  /* where in the wall a mode stores its energy: 0..1 at each station × (inside, middle, outside) */
  function strain(mesh, nu, mode) {
    const { ne, R, Z } = mesh, GP = FEM.GP, ns = 2 * ne + 1, v = new Float32Array(ns * 3), c = new Float32Array(ns * 3);
    const lam = nu / ((1 + nu) * (1 - 2 * nu)), mu = 1 / (2 * (1 + nu)), x = mode.x, n = mode.n; let top = 0;
    for (let e = 0; e < ne; e++) for (let g = 0; g < 9; g++) {
      const gp = GP[g], n0 = e * 6; let r = 0, ra = 0, rb = 0, za = 0, zb = 0;
      for (let i = 0; i < 9; i++) { r += gp.N[i] * R[n0 + i]; ra += gp.Na[i] * R[n0 + i]; rb += gp.Nb[i] * R[n0 + i]; za += gp.Na[i] * Z[n0 + i]; zb += gp.Nb[i] * Z[n0 + i]; }
      const inv = 1 / (ra * zb - rb * za), ir = 1 / r; let u = 0, w = 0, q = 0, ur = 0, uz = 0, vr = 0, vz = 0, wr = 0, wz = 0;
      for (let i = 0, d = n0 * 3; i < 9; i++, d += 3) { const nr = (gp.Na[i] * zb - gp.Nb[i] * za) * inv, nz = (-gp.Na[i] * rb + gp.Nb[i] * ra) * inv; u += gp.N[i] * x[d]; q += gp.N[i] * x[d + 1]; w += gp.N[i] * x[d + 2]; ur += nr * x[d]; vr += nr * x[d + 1]; wr += nr * x[d + 2]; uz += nz * x[d]; vz += nz * x[d + 1]; wz += nz * x[d + 2]; }
      const e2 = (u + n * q) * ir, g1 = uz + wr, g2 = vr - (n * u + q) * ir, g3 = vz - n * w * ir, tr = ur + e2 + wz, E = lam * tr * tr + 2 * mu * (ur * ur + e2 * e2 + wz * wz) + mu * (g1 * g1 + g2 * g2 + g3 * g3);
      const k = (e * 2 + ((g / 3) | 0)) * 3 + g % 3; v[k] += E; c[k]++;
    }
    for (let k = 0; k < v.length; k++) { v[k] /= c[k] || 1; top = Math.max(top, v[k]); } for (let k = 0; k < v.length; k++) v[k] /= top || 1;
    return { ns, v };
  }

  root.Tuner = { strain, FIVE, partials, step, energies, T_MIN, T_MAX };
})(typeof window !== 'undefined' ? window : globalThis);
