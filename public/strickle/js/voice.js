/* voice.js — from mode shapes to something you can hear.
 *
 * Each mode is struck (how much does the metal move where the clapper lands?),
 * radiates (how well does that shape push air?) and dies away (friction in the
 * metal + energy carried off as sound). All three come from the mode itself.
 *
 * Far field of a vibrating body of revolution, ring by ring:
 *   I_n(θ) = ∫ w(s) J_n(k r sinθ) e^{-i k z cosθ} r ds
 */
(function (root) {
  'use strict';
  const { FEM, Profile } = root;
  const AIR = { rho: 1.2, c: 343 };

  /* What the bell is made of. Q is the metal's own reluctance to stop. */
  const MATERIALS = {
    bronze: { name: 'Bell bronze', E: 103e9, nu: 0.38, rho: 8850, Q: 5200 },
    iron: { name: 'Cast iron', E: 110e9, nu: 0.27, rho: 7200, Q: 700 },
    steel: { name: 'Steel', E: 205e9, nu: 0.29, rho: 7850, Q: 5000 },
    silver: { name: 'Silver', E: 76e9, nu: 0.37, rho: 10490, Q: 3000 },
    lead: { name: 'Lead', E: 16e9, nu: 0.44, rho: 11340, Q: 45 },
    glass: { name: 'Glass', E: 65e9, nu: 0.22, rho: 2500, Q: 1700 },
    ice: { name: 'Ice', E: 9.3e9, nu: 0.33, rho: 917, Q: 320 },
  };

  // J_n(x) for n = 0..nmax, by downward recurrence (Miller)
  function bessel(nmax, x, out) {
    if (x < 1e-8) { out.fill(0); out[0] = 1; return out; }
    const m = 2 * ((Math.max(nmax, x) + 14 + Math.sqrt(40 * Math.max(nmax, x))) >> 1);
    let jp = 0, j = 1e-30, sum = 0;
    out.fill(0);
    for (let k = m; k > 0; k--) {
      const jm = 2 * k / x * j - jp; jp = j; j = jm;
      if (Math.abs(j) > 1e60) { j *= 1e-60; jp *= 1e-60; sum *= 1e-60; for (let i = 0; i <= nmax; i++) out[i] *= 1e-60; }
      if (k - 1 <= nmax) out[k - 1] = j;
      if (((k - 1) & 1) === 0) sum += (k - 1 === 0 ? 1 : 2) * j;
    }
    for (let i = 0; i <= nmax; i++) out[i] /= sum;
    return out;
  }

  const TH = [], TW = []; // Gauss–Legendre-ish polar angles 0..π (midpoint in cosθ)
  { const K = 14; for (let i = 0; i < K; i++) { TH.push(Math.acos(1 - 2 * (i + 0.5) / K)); TW.push(2 / K); } }

  /* Station (0..1 along the wall) where a clapper would hit: the thickest part. */
  function soundbow(shape) {
    const S = Profile.sample(shape, 60);
    let best = 0, at = 0.85;
    for (let k = 30; k < 60; k++) {
      const t = Math.hypot(S.ro[k] - S.ri[k], S.zo[k] - S.zi[k]);
      if (t > best * 1.0001) { best = t; at = k / 60; }
    }
    return Math.min(0.97, at);
  }

  /* shape → every partial worth hearing.
   * opts: { mat, D (m), strike (0..1 along the wall), ne, nmax, span (× prime),
   *         hard: what it is hit with (1 = iron clapper, 0.2 = a log on a rope),
   *         loose: 0 = bolted to a headstock, 1 = hanging free } */
  function voice(shape, opts) {
    const o = Object.assign({ mat: MATERIALS.bronze, D: 0.702, ne: 24, nmax: 13, span: 11, hard: 1, loose: 0, strike: null }, opts);
    const { E, nu, rho, Q } = o.mat, D = o.D;
    const mesh = Profile.mesh(shape, o.ne);
    const sys = FEM.assemble(mesh, nu);
    if (!sys.ok) return null;
    const cE = Math.sqrt(E / rho), toHz = cE / (2 * Math.PI * D);
    const nS = 2 * o.ne + 1, S = mesh.S;

    // outward normal × r ds on the outer face
    const nr = new Float64Array(nS), nz = new Float64Array(nS), da = new Float64Array(nS);
    for (let k = 0; k < nS; k++) {
      const a = Math.max(0, k - 1), b = Math.min(nS - 1, k + 1);
      const tx = S.ro[b] - S.ro[a], tz = S.zo[b] - S.zo[a], l = Math.hypot(tx, tz) || 1;
      nr[k] = -tz / l; nz[k] = tx / l;
      da[k] = S.ro[k] * l / (b - a) * (k === 0 || k === nS - 1 ? 0.5 : 1);
    }
    const zc = 0.35; // phase centre
    const st = (o.strike == null ? soundbow(shape) : o.strike) * (nS - 1);
    const s0 = Math.min(nS - 2, Math.floor(st)), sf = st - s0;

    // the blow: contact time scales with size; harder clapper, shorter contact
    const fc = 3000 * Math.pow(0.702 / D, 0.6) * o.hard;
    const near = 0.05; // you are standing next to it, so shapes that radiate badly are still heard a little

    const raw = [];
    let prime = null;
    for (let n = 0; n <= o.nmax; n++) {
      const want = n < 2 ? 5 : n < 4 ? 9 : n < 7 ? 7 : n < 10 ? 5 : 3;
      const ms = FEM.modes(sys, n, want, null, 2 * want + 10);
      if (!ms) { if (n < 2) continue; return null; }
      for (let i = 0; i < ms.length; i++) {
        const w = Math.sqrt(Math.max(1e-12, ms[i].w2));
        if (n === 2 && i === 1) prime = w;
        raw.push({ n, i, w, x: ms[i].x });
      }
    }
    const J = new Float64Array(o.nmax + 1);
    // Bessel table per frequency is the expensive bit; bucket on a log grid of k.
    const out = [];
    let area = 0; for (let k = 0; k < nS; k++) area += da[k];
    const low = raw.find((m) => m.n === 2 && m.i === 0).w, top = Math.max(prime * o.span, low * 24);
    for (const m of raw) {
      if (m.w > top) continue;
      const f = m.w * toHz; if (f > 13000 || f < 18) continue;
      const kD = 2 * Math.PI * f / AIR.c * D;
      // normal displacement on the outer face and at the strike point
      const wn = new Float64Array(nS);
      for (let k = 0; k < nS; k++) { const d = (k * 3 + 2) * 3; wn[k] = m.x[d] * nr[k] + m.x[d + 2] * nz[k]; }
      const phi = wn[s0] * (1 - sf) + wn[s0 + 1] * sf;
      let tot = 0, front = 0, fw = 0, rms = 0;
      for (let k = 0; k < nS; k++) rms += wn[k] * wn[k] * da[k];
      rms = rms * area; // (∫w²dA)(∫dA): what a perfectly efficient radiator of this size would give
      for (let q = 0; q < TH.length; q++) {
        const st = Math.sin(TH[q]), ct = Math.cos(TH[q]);
        let re = 0, im = 0;
        for (let k = 0; k < nS; k++) {
          bessel1(m.n, kD * S.ro[k] * st, J);
          const a = wn[k] * J[m.n] * da[k], ph = -kD * (S.zo[k] - zc) * ct;
          re += a * Math.cos(ph); im += a * Math.sin(ph);
        }
        const p2 = re * re + im * im;
        tot += p2 * TW[q];
        const ww = TW[q] * Math.exp(-Math.pow((TH[q] - 1.75) / 0.6, 2)); // a listener below and to the side
        front += p2 * ww; fw += ww;
      }
      const omega = 2 * Math.PI * f;
      // radiation damping (see header); ×RAD accounts for the inside face and baffling
      const RAD = 1.9;
      const aRad = RAD * AIR.rho * AIR.c * kD * kD / D * tot / (8 * rho);
      let aInt = omega / (2 * Q), gain = 1;
      if (m.n < 2) { gain = (m.n ? 1 : 0.5) * (0.22 + 0.78 * o.loose); aInt += (1 - o.loose) * omega / 240; } // a headstock swallows these
      const pulse = 1 / Math.pow(1 + Math.pow(f / fc, 2), 0.8) / (1 + Math.pow(f / 8000, 4));
      const base = gain * pulse * omega * Math.sqrt(front / fw + near * near * rms) / 1e4, amp = base * Math.abs(phi);
      out.push({ n: m.n, i: m.i, f, amp, base, wn, alpha: aRad + aInt, Q: omega / (2 * (aRad + aInt)), w: m.w, sign: phi < 0 ? -1 : 1, x: m.x });
    }
    out.sort((a, b) => a.f - b.f);
    const five = root.Tuner.FIVE.map((p) => { const m = raw.find((q) => q.n === p.n && q.i === p.i); return { n: p.n, i: p.i, f: m.w * toHz, x: m.x, w: m.w }; });
    return { parts: out, five, mesh, sys, toHz, prime: prime * toHz, mass: sys.volume * D * D * D * rho, strike: st / (nS - 1), nr, nz };
  }
  /* the same bell, hit somewhere else: u = 0 at the crown … 1 at the lip */
  function struckAt(v, u) {
    const nS = v.nr.length, s = u * (nS - 1), a = Math.min(nS - 2, s | 0), g = s - a;
    return v.parts.map((p) => Object.assign({}, p, { amp: p.base * Math.abs(p.wn[a] * (1 - g) + p.wn[a + 1] * g) }));
  }
  const tmp = new Float64Array(64);
  function bessel1(n, x, J) {
    // small-argument shortcut keeps this fast where a mode barely radiates
    if (x < 0.35 * n) {
      let t = 1; const h = x / 2; for (let i = 1; i <= n; i++) t *= h / i;
      J[n] = t * (1 - h * h / (n + 1)); return;
    }
    bessel(n, x, tmp); J[n] = tmp[n];
  }

  root.Voice = { voice, struckAt, MATERIALS, soundbow, bessel };
})(typeof window !== 'undefined' ? window : globalThis);
