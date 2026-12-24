/* fem.js — how a bell rings.
 *
 * A bell is a body of revolution, so any way it can vibrate splits into
 *     radial  u = U(r,z) cos nθ
 *     axial   w = W(r,z) cos nθ
 *     around  v = V(r,z) sin nθ
 * for n = 0, 1, 2, … That turns a 3-D elasticity problem into a small 2-D one
 * on the cross-section for each n: nine-node quadrilaterals, one through the
 * thickness, N along the wall. The matrices are narrow-banded, so factoring
 * and solving takes well under a millisecond, and the whole bell can be
 * recomputed while you are still dragging it.
 *
 * Works in units of the mouth diameter (D = 1), wave speed sqrt(E/ρ) = 1.
 * Real frequencies are  f = ω/(2π) · sqrt(E/ρ) / D.
 */
(function (root) {
  'use strict';

  const G3 = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)];
  const W3 = [5 / 9, 8 / 9, 5 / 9];

  // 1-D quadratic Lagrange shape functions on [-1, 0, 1]
  const L = (x) => [0.5 * x * (x - 1), 1 - x * x, 0.5 * x * (x + 1)];
  const dL = (x) => [x - 0.5, -2 * x, x + 0.5];

  // Precompute biquadratic shape functions at the 3×3 Gauss points.
  const GP = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = L(G3[i]), da = dL(G3[i]), b = L(G3[j]), db = dL(G3[j]);
    const N = new Float64Array(9), Na = new Float64Array(9), Nb = new Float64Array(9);
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) {
      N[p * 3 + q] = a[p] * b[q];
      Na[p * 3 + q] = da[p] * b[q];
      Nb[p * 3 + q] = a[p] * db[q];
    }
    GP.push({ N, Na, Nb, w: W3[i] * W3[j] });
  }

  const BW = 27; // half-bandwidth incl. diagonal: 3 stations × 3 nodes × 3 dof

  /* mesh: { ne, R: Float64Array, Z: Float64Array } with node = station*3 + layer,
   * station 0 at the crown, layer 0 inside … 2 outside.
   * Returns banded K = A + nB + n²C and M for unit E and ρ. */
  function assemble(mesh, nu) {
    const { ne, R, Z } = mesh;
    const nn = (2 * ne + 1) * 3, N = nn * 3;
    const A = new Float64Array(N * BW), B = new Float64Array(N * BW),
      C = new Float64Array(N * BW), M = new Float64Array(N * BW);
    const lam = nu / ((1 + nu) * (1 - 2 * nu)), mu = 1 / (2 * (1 + nu)), c1 = lam + 2 * mu;
    const Nr = new Float64Array(9), Nz = new Float64Array(9), Nq = new Float64Array(9);
    let ok = true, volume = 0;

    for (let e = 0; e < ne; e++) {
      const n0 = e * 6; // first node of this element
      for (let g = 0; g < 9; g++) {
        const gp = GP[g];
        let r = 0, ra = 0, rb = 0, za = 0, zb = 0;
        for (let i = 0; i < 9; i++) {
          const x = R[n0 + i], y = Z[n0 + i];
          r += gp.N[i] * x; ra += gp.Na[i] * x; rb += gp.Nb[i] * x;
          za += gp.Na[i] * y; zb += gp.Nb[i] * y;
        }
        const det = ra * zb - rb * za;
        const J = Math.abs(det);
        if (!(det * mesh.sign > 1e-9) || r <= 0) ok = false;
        const inv = 1 / det, wt = gp.w * J * r;
        volume += wt;
        for (let i = 0; i < 9; i++) {
          Nr[i] = (gp.Na[i] * zb - gp.Nb[i] * za) * inv;
          Nz[i] = (-gp.Na[i] * rb + gp.Nb[i] * ra) * inv;
          Nq[i] = gp.N[i] / r;
        }
        for (let i = 0; i < 9; i++) {
          const ri = Nr[i], zi = Nz[i], qi = Nq[i], Ni = gp.N[i];
          const I = (n0 + i) * 3;
          for (let j = 0; j <= i; j++) {
            const rj = Nr[j], zj = Nz[j], qj = Nq[j];
            const Jd = (n0 + j) * 3;
            const m = Ni * gp.N[j] * wt;
            // rows I (U_i), I+1 (V_i), I+2 (W_i); columns Jd.. ; store lower band: a[row*BW + (row-col)]
            const o = I - Jd; // >= 0
            const u = I * BW, v = (I + 1) * BW, w = (I + 2) * BW;
            // U_i U_j
            A[u + o] += wt * (c1 * (ri * rj + qi * qj) + lam * (ri * qj + qi * rj) + mu * zi * zj);
            C[u + o] += wt * mu * qi * qj;
            // V_i V_j
            A[v + o] += wt * mu * ((ri - qi) * (rj - qj) + zi * zj);
            C[v + o] += wt * c1 * qi * qj;
            // W_i W_j
            A[w + o] += wt * (c1 * zi * zj + mu * ri * rj);
            C[w + o] += wt * mu * qi * qj;
            // V_i U_j  (row I+1, col Jd)
            B[v + o + 1] += wt * (lam * rj * qi + c1 * qj * qi - mu * qj * (ri - qi));
            // W_i U_j  (row I+2, col Jd)
            A[w + o + 2] += wt * (lam * (rj + qj) * zi + mu * zj * ri);
            // W_i V_j  (row I+2, col Jd+1)
            B[w + o + 1] += wt * (lam * qj * zi - mu * zj * qi);
            if (o > 0) {
              // U_i V_j (row I, col Jd+1)
              B[u + o - 1] += wt * (lam * ri * qj + c1 * qi * qj - mu * qi * (rj - qj));
              // U_i W_j (row I, col Jd+2)
              A[u + o - 2] += wt * (lam * (ri + qi) * zj + mu * zi * rj);
              // V_i W_j (row I+1, col Jd+2)
              B[v + o - 1] += wt * (lam * qi * zj - mu * zi * qj);
            }
            M[u + o] += m; M[v + o] += m; M[w + o] += m;
          }
        }
      }
    }
    return { N, nn, A, B, C, M, ok, volume: volume * 2 * Math.PI };
  }

  /* Banded Cholesky of K_n (+ shift·M), clamping the crown nodes. */
  function factor(sys, n, shift, clamp) {
    const { N, A, B, C, M } = sys, n2 = n * n;
    const F = new Float64Array(N * BW);
    for (let i = 0; i < N * BW; i++) F[i] = A[i] + n * B[i] + n2 * C[i] + shift * M[i];
    for (let k = 0; k < clamp; k++) {
      for (let j = 0; j < BW; j++) {
        F[k * BW + j] = 0;
        if (k + j < N) F[(k + j) * BW + j] = 0;
      }
      F[k * BW] = 1;
    }
    for (let i = 0; i < N; i++) {
      const iR = i * BW, j0 = Math.max(0, i - BW + 1);
      for (let j = j0; j <= i; j++) {
        const jR = j * BW, k0 = Math.max(j0, j - BW + 1);
        let s = F[iR + i - j];
        for (let k = k0; k < j; k++) s -= F[iR + i - k] * F[jR + j - k];
        if (i === j) {
          if (!(s > 0)) return null;
          F[iR] = Math.sqrt(s);
        } else F[iR + i - j] = s / F[jR];
      }
    }
    return F;
  }

  function solve(F, N, x) {
    for (let i = 0; i < N; i++) {
      const iR = i * BW, j0 = Math.max(0, i - BW + 1);
      let s = x[i];
      for (let j = j0; j < i; j++) s -= F[iR + i - j] * x[j];
      x[i] = s / F[iR];
    }
    for (let i = N - 1; i >= 0; i--) {
      const v = (x[i] /= F[i * BW]);
      const iR = i * BW, j0 = Math.max(0, i - BW + 1);
      for (let j = j0; j < i; j++) x[j] -= F[iR + i - j] * v;
    }
  }

  function mulBand(S, N, x, y) {
    y.fill(0);
    for (let i = 0; i < N; i++) {
      const iR = i * BW, j0 = Math.max(0, i - BW + 1), xi = x[i];
      let s = S[iR] * xi;
      for (let j = j0; j < i; j++) {
        const a = S[iR + i - j];
        s += a * x[j];
        y[j] += a * xi;
      }
      y[i] += s;
    }
  }

  /* Eigen-decomposition of a small symmetric tridiagonal matrix (implicit QL). */
  function tridiag(d, e) {
    const n = d.length, z = [];
    for (let i = 0; i < n; i++) { z.push(new Float64Array(n)); z[i][i] = 1; }
    e = Float64Array.from(e); d = Float64Array.from(d);
    for (let l = 0; l < n; l++) {
      let iter = 0, m;
      do {
        for (m = l; m < n - 1; m++) {
          const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
          if (Math.abs(e[m]) <= 1e-15 * dd) break;
        }
        if (m !== l) {
          if (iter++ === 60) break;
          let g = (d[l + 1] - d[l]) / (2 * e[l]), r = Math.hypot(g, 1);
          g = d[m] - d[l] + e[l] / (g + (g >= 0 ? Math.abs(r) : -Math.abs(r)));
          let s = 1, c = 1, p = 0, i;
          for (i = m - 1; i >= l; i--) {
            let f = s * e[i]; const b = c * e[i];
            r = Math.hypot(f, g); e[i + 1] = r;
            if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
            s = f / r; c = g / r; g = d[i + 1] - p;
            r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b;
            for (let k = 0; k < n; k++) {
              f = z[k][i + 1]; z[k][i + 1] = s * z[k][i] + c * f; z[k][i] = c * z[k][i] - s * f;
            }
          }
          if (r === 0 && i >= l) continue;
          d[l] -= p; e[l] = g; e[m] = 0;
        }
      } while (m !== l);
    }
    return { d, z };
  }

  /* Lowest `want` modes for circumferential number n, by shift-invert Lanczos
   * with full reorthogonalisation. `start` (optional) warm-starts from old modes. */
  function modes(sys, n, want, start, steps, opt) {
    const { N, M } = sys, clamp = opt && opt.clamp != null ? opt.clamp : 9;
    const shift = opt && opt.shift != null ? opt.shift : 0;
    const F = factor(sys, n, shift, clamp);
    if (!F) return null;
    const m = Math.min(steps || (2 * want + 14), N - clamp);
    const Q = [], MQ = [], al = [], be = [];
    let q = new Float64Array(N);
    if (start) for (const s of start) for (let i = 0; i < N; i++) q[i] += s[i];
    for (let i = clamp; i < N; i++) q[i] += (start ? 0.02 : 1) * Math.sin(1.7 * i + 0.3 * (i % 3) + 1) ;
    for (let i = 0; i < clamp; i++) q[i] = 0;
    let Mq = new Float64Array(N);
    mulBand(M, N, q, Mq);
    let nrm = 0; for (let i = 0; i < N; i++) nrm += q[i] * Mq[i];
    nrm = 1 / Math.sqrt(nrm);
    for (let i = 0; i < N; i++) { q[i] *= nrm; Mq[i] *= nrm; }
    for (let k = 0; k < m; k++) {
      Q.push(q); MQ.push(Mq);
      const w = Float64Array.from(Mq);
      for (let i = 0; i < clamp; i++) w[i] = 0;
      solve(F, N, w);
      let a = 0; for (let i = 0; i < N; i++) a += w[i] * Mq[i];
      al.push(a);
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= k; j++) {
        const Mj = MQ[j], qj = Q[j];
        let s = 0; for (let i = 0; i < N; i++) s += w[i] * Mj[i];
        for (let i = 0; i < N; i++) w[i] -= s * qj[i];
      }
      const Mw = new Float64Array(N);
      mulBand(M, N, w, Mw);
      let b = 0; for (let i = 0; i < N; i++) b += w[i] * Mw[i];
      b = Math.sqrt(Math.max(b, 0));
      if (k === m - 1 || b < 1e-14) break;
      be.push(b);
      const ib = 1 / b;
      for (let i = 0; i < N; i++) { w[i] *= ib; Mw[i] *= ib; }
      q = w; Mq = Mw;
    }
    const k = Q.length;
    const T = tridiag(al, be.concat([0]).slice(0, k));
    const order = Array.from({ length: k }, (_, i) => i).sort((a, b) => T.d[b] - T.d[a]);
    const out = [];
    for (let t = 0; t < Math.min(want, k); t++) {
      const c = order[t], th = T.d[c];
      if (!(th > 0)) break;
      const x = new Float64Array(N);
      for (let j = 0; j < k; j++) {
        const s = T.z[j][c], qj = Q[j];
        if (Math.abs(s) > 1e-14) for (let i = 0; i < N; i++) x[i] += s * qj[i];
      }
      out.push({ n, w2: 1 / th - shift, x }); // x is M-normalised (without the factor π)
    }
    return out;
  }

  root.FEM = { assemble, modes, factor, solve, mulBand, GP, BW };
})(typeof window !== 'undefined' ? window : globalThis);
