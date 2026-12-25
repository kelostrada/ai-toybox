/* Quiet Hours: the sounds.

   No samples. Every instrument, drip, snore and ping-pong ball is worked out
   here as plain numbers, one Float32Array at a time. Each entry in SOUNDS
   takes a sample rate and an event from the score and returns mono audio.
   Nothing in this file touches the Web Audio API, so it also runs in Node. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});
  const TAU = Math.PI * 2;
  const SIX = QH.SIX || 1 / 6;

  // (whoever forgets to say which note gets an A)
  const mtof = (m) => 440 * Math.pow(2, ((m === undefined ? 69 : m) - 69) / 12);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- building blocks ---------- */

  function biquad(type, sr, f, q, gain) {
    const w = (TAU * Math.min(f, sr * 0.47)) / sr,
      cs = Math.cos(w),
      al = Math.sin(w) / (2 * q);
    let b0,
      b1,
      b2,
      a0 = 1 + al,
      a1 = -2 * cs,
      a2 = 1 - al;
    if (type === 'lp') {
      b1 = 1 - cs;
      b0 = b2 = b1 / 2;
    } else if (type === 'hp') {
      b1 = -(1 + cs);
      b0 = b2 = -b1 / 2;
    } else if (type === 'bp') {
      b0 = al;
      b1 = 0;
      b2 = -al;
    } else {
      const A = Math.pow(10, gain / 40);
      b0 = 1 + al * A;
      b1 = -2 * cs;
      b2 = 1 - al * A;
      a0 = 1 + al / A;
      a2 = 1 - al / A;
    }
    b0 /= a0;
    b1 /= a0;
    b2 /= a0;
    a1 /= a0;
    a2 /= a0;
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    return (x) => {
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    };
  }

  const buf = (sr, dur) => new Float32Array(Math.max(8, Math.ceil(sr * dur)));

  function norm(out, peak) {
    let p = 0;
    for (let i = 0; i < out.length; i++) {
      const a = Math.abs(out[i]);
      if (a > p) p = a;
    }
    if (p > 0) {
      const g = (peak || 0.9) / p;
      for (let i = 0; i < out.length; i++) out[i] *= g;
    }
    return out;
  }

  function fadeEnd(out, sr, dur) {
    const n = Math.min(out.length, Math.floor(sr * (dur || 0.01)));
    for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n;
    return out;
  }

  // Struck things. Each mode is [frequency, amplitude, decay time]; a two-pole
  // resonator rings each one for two multiplications a sample.
  function modal(out, sr, modes, attack, at) {
    const s0 = Math.floor((at || 0) * sr),
      tmpAttack = Math.floor((attack || 0) * sr);
    for (const [f, a, tau] of modes) {
      if (f >= sr * 0.47 || a === 0) continue;
      const w = (TAU * f) / sr,
        r = Math.exp(-1 / (tau * sr)),
        c = 2 * r * Math.cos(w),
        r2 = r * r;
      let y1 = 0,
        y2 = (-a * Math.sin(w)) / r;
      const len = Math.min(out.length - s0, Math.ceil(tau * sr * 9));
      for (let i = 0; i < len; i++) {
        const y = c * y1 - r2 * y2;
        out[s0 + i] += i < tmpAttack ? y1 * Math.sin((Math.PI / 2) * (i / tmpAttack)) : y1;
        y2 = y1;
        y1 = y;
      }
    }
    return out;
  }

  // A puff of filtered noise with a soft front and an exponential tail.
  function burst(out, sr, o) {
    const r = rng(o.seed || 7),
      f1 = biquad(o.type || 'bp', sr, o.f, o.q || 1);
    const s0 = Math.floor((o.at || 0) * sr),
      att = (o.att || 0.001) * sr,
      tau = o.tau * sr;
    const len = Math.min(out.length - s0, Math.ceil(att + tau * 8));
    for (let i = 0; i < len; i++) {
      const env = i < att ? i / att : Math.exp(-(i - att) / tau);
      out[s0 + i] += f1(r() * 2 - 1) * env * o.gain;
    }
    return out;
  }

  /* ---------- wavetables for bowed, blown and sung sounds ---------- */

  const SIZE = 2048;
  const tables = new Map();
  function table(name, m, shape) {
    const key = name + '@' + Math.round(m * 2);
    let t = tables.get(key);
    if (t) return t;
    const f0 = mtof(m),
      N = Math.min(64, Math.floor(8800 / f0));
    t = new Float32Array(SIZE + 1);
    for (let n = 1; n <= N; n++) {
      const a = shape(n * f0, n);
      if (a < 0.0004) continue;
      const w = (TAU * n) / SIZE,
        c = 2 * Math.cos(w);
      let y1 = 0,
        y2 = -Math.sin(w);
      for (let i = 0; i < SIZE; i++) {
        t[i] += a * y1;
        const y = c * y1 - y2;
        y2 = y1;
        y1 = y;
      }
    }
    let e = 0;
    for (let i = 0; i < SIZE; i++) e += t[i] * t[i];
    const g = 0.22 / Math.sqrt(e / SIZE || 1);
    for (let i = 0; i < SIZE; i++) t[i] *= g;
    t[SIZE] = t[0];
    tables.set(key, t);
    return t;
  }
  const hump = (f, at, w) => Math.exp(-Math.pow((f - at) / w, 2));
  const vowel = (list) => (f) => {
    let h = 1;
    for (const [F, bw] of list) {
      const x = f / F;
      h /= Math.sqrt(Math.pow(1 - x * x, 2) + Math.pow((x * bw) / F, 2));
    }
    return h;
  };

  // One player, one line. Pitch glides between notes, the bow or the breath
  // never quite holds still, and the tone opens as each note gets going.
  function line(sr, dur, notes, o) {
    const out = buf(sr, dur),
      n = out.length,
      K = 32,
      r = rng(o.seed || 3);
    const airF = o.air ? biquad('bp', sr, o.air[0], o.air[1]) : null,
      airG = o.air ? o.air[2] : 0;
    const k = K / sr,
      ease = (s) => 1 - Math.exp(-k / s);
    const eAtt = ease(o.att),
      eRel = ease(o.rel),
      eGlide = ease(o.glide);
    let idx = -1,
      cur = null,
      dark = null,
      bright = null,
      oldD = null,
      oldB = null,
      xf = 1;
    let pitch = 0,
      ph = r() * SIZE,
      inc = 0,
      amp = 0,
      ampWas = 0,
      mix = 0,
      since = 0,
      w1 = 0,
      w2 = 0,
      a1 = 0,
      vph = r() * TAU;
    for (let i = 0; i < n; i += K) {
      const t = i / sr;
      while (idx + 1 < notes.length && t >= notes[idx + 1].t) {
        const prev = cur;
        cur = notes[++idx];
        const joined = prev && cur.t - (prev.t + prev.d) < 0.05;
        oldD = dark;
        oldB = bright;
        dark = o.dark(cur.m);
        bright = o.bright(cur.m);
        xf = oldD ? 0 : 1;
        if (!joined) pitch = cur.m - (o.scoop || 0);
        since = t;
      }
      if (!cur) continue;
      const age = t - since,
        p = age / cur.d,
        on = age < cur.d;
      let target = on ? cur.v * (o.shape ? o.shape(p, cur) : 1) : 0;
      if (on && o.dip && age < o.dip[0]) target *= 1 - o.dip[1];
      amp += (target - amp) * (target > amp ? eAtt : eRel);
      pitch += (cur.m - pitch) * eGlide;
      w1 += (r() - 0.5 - w1 * 0.02) * 0.1;
      w2 += (w1 - w2) * 0.05;
      a1 += (r() - 0.5 - a1) * 0.03;
      vph += TAU * o.vib[0] * k * (1 + 0.08 * w2);
      const depth = o.vib[1] * (1 - Math.exp(-Math.max(0, age - o.vib[2]) / 0.28));
      const bend = o.contour ? o.contour(p, age) : 0;
      const f = mtof(pitch + bend + (depth * Math.sin(vph) + (o.wander || 4) * w2) / 100 + (o.wow ? o.wow(t) : 0));
      const incT = (f * SIZE) / sr,
        inc0 = inc || incT;
      const ampT = amp * (1 + (o.flutter || 0.12) * a1),
        amp0 = ampWas;
      const mixT = clamp(o.open ? o.open(p, age, cur) : 0.5, 0, 1),
        mix0 = mix;
      const end = Math.min(K, n - i);
      for (let j = 0; j < end; j++) {
        const u = j / K;
        inc = inc0 + (incT - inc0) * u;
        ph += inc;
        if (ph >= SIZE) ph -= SIZE;
        const ii = ph | 0,
          fr = ph - ii,
          m2 = mix0 + (mixT - mix0) * u;
        let s = (dark[ii] + (dark[ii + 1] - dark[ii]) * fr) * (1 - m2) + (bright[ii] + (bright[ii + 1] - bright[ii]) * fr) * m2;
        if (xf < 1) {
          const q = (oldD[ii] + (oldD[ii + 1] - oldD[ii]) * fr) * (1 - m2) + (oldB[ii] + (oldB[ii + 1] - oldB[ii]) * fr) * m2;
          s = q + (s - q) * xf;
          xf += 1 / 300;
        }
        const g = amp0 + (ampT - amp0) * u;
        if (airF) s += airF(r() * 2 - 1) * airG;
        out[i + j] = s * g;
      }
      inc = incT;
      mix = mixT;
      ampWas = ampT;
    }
    return fadeEnd(out, sr, 0.03);
  }

  // Score notes (in sixteenths) to seconds.
  const secs = (notes) => notes.map((x) => ({ t: x.g * SIX, d: x.d * SIX * 0.985, m: x.m, v: x.v }));

  // A small tiled bathroom: four combs and two all-passes.
  function tiles(out, sr, wet) {
    const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((d) => ({ b: new Float32Array(Math.floor(d * sr)), i: 0, lp: 0 }));
    const alls = [0.005, 0.0017].map((d) => ({ b: new Float32Array(Math.floor(d * sr)), i: 0 }));
    for (let i = 0; i < out.length; i++) {
      const x = out[i];
      let y = 0;
      for (const c of combs) {
        const z = c.b[c.i];
        c.lp += (z - c.lp) * 0.62;
        c.b[c.i] = x + c.lp * 0.8;
        if (++c.i >= c.b.length) c.i = 0;
        y += z;
      }
      y *= 0.25;
      for (const a of alls) {
        const z = a.b[a.i],
          v = y + z * 0.6;
        a.b[a.i] = v;
        if (++a.i >= a.b.length) a.i = 0;
        y = z - v * 0.6;
      }
      out[i] = x * (1 - wet * 0.4) + y * wet;
    }
    return out;
  }

  /* ---------- the instruments ---------- */

  const SOUNDS = {};

  // An upright with felt between the hammers and the strings.
  SOUNDS.piano = (sr, e) => {
    const m = e.m,
      v = clamp(e.v, 0.15, 1),
      f0 = mtof(m),
      r = rng(m * 97 + 5);
    const B = 0.00016 * Math.pow(2, (m - 40) / 9),
      T0 = 3.9 * Math.pow(2, -(m - 36) / 18);
    const out = buf(sr, Math.min(4.6, T0 * 1.5 + 0.5)),
      modes = [],
      cut = 520 + 1900 * v;
    for (let n = 1; n <= 20; n++) {
      const f = f0 * n * Math.sqrt(1 + B * n * n);
      if (f > 6000) break;
      const a = ((Math.abs(Math.sin(Math.PI * n * 0.123)) + 0.1) / Math.pow(n, 0.5)) * Math.exp(-f / cut);
      const tau = T0 / (1 + 0.16 * (n - 1) + f / 2400);
      modes.push([f * (1 + 0.0004 * (r() - 0.5)), a * 0.6, tau * 0.32]);
      modes.push([f * (1 + 0.0004 * (r() - 0.5)) + 0.18 + 0.2 * r(), a * 0.4, tau]);
    }
    modal(out, sr, modes, 0.006);
    norm(out, 0.8);
    burst(out, sr, { f: 420, q: 0.8, tau: 0.018, att: 0.003, gain: 0.16 * v + 0.03, seed: m });
    modal(
      out,
      sr,
      [
        [105, 0.05, 0.035],
        [173, 0.03, 0.03]
      ],
      0.002
    );
    return fadeEnd(out, sr, 0.08);
  };

  // Double bass, plucked: a string loop with a slightly lazy finger.
  SOUNDS.pizz = (sr, e) => {
    const f0 = mtof(e.m),
      out = buf(sr, 1.9),
      r = rng(e.m * 31 + 1),
      n = out.length;
    const damp = 0.34,
      N = sr / f0 - (1 - damp) / damp - 0.5,
      L = Math.ceil(N) + 4;
    const d = new Float32Array(L),
      lpX = biquad('lp', sr, 620 + 500 * e.v, 0.6);
    const pl = Math.floor(N * 0.19),
      ex = Math.floor(N);
    let w = 0,
      lp = 0;
    const g = Math.pow(0.001, 1 / (f0 * 2.6));
    for (let i = 0; i < n; i++) {
      let rd = w - N;
      while (rd < 0) rd += L;
      const a = rd | 0,
        fr = rd - a,
        s = d[a % L] + (d[(a + 1) % L] - d[a % L]) * fr;
      lp += damp * (s - lp);
      let x = 0;
      if (i < ex) {
        const tri = i < pl ? i / pl : 1 - (i - pl) / (ex - pl);
        x = lpX((tri - 0.5) * 1.1 + (r() - 0.5) * 0.35);
      }
      const y = x + lp * g;
      d[w] = y;
      if (++w >= L) w = 0;
      out[i] = y;
    }
    const b1 = biquad('pk', sr, 98, 1.6, 4),
      b2 = biquad('pk', sr, 205, 1.4, 5),
      b3 = biquad('pk', sr, 640, 1.2, 4),
      hp = biquad('hp', sr, 38, 0.7);
    for (let i = 0; i < n; i++) out[i] = hp(b3(b2(b1(out[i])))) * Math.min(1, i / (sr * 0.004));
    norm(out, 0.85);
    burst(out, sr, { f: 900, q: 0.7, tau: 0.007, gain: 0.12, seed: e.m });
    return fadeEnd(out, sr, 0.25);
  };

  const cBody = (f) =>
    ((1 + 1.2 * hump(f, 215, 60) + 1.0 * hump(f, 440, 110) + 0.5 * hump(f, 760, 170) + 0.8 * hump(f, 2100, 700)) * (f / (f + 60))) /
    (1 + Math.pow(f / 3300, 3));
  SOUNDS.cello = (sr, e) =>
    line(sr, 4.35, secs(e.notes), {
      dark: (m) => table('cd', m, (f, n) => (cBody(f) / n) * Math.exp(-f / 850)),
      bright: (m) => table('cb', m, (f, n) => (cBody(f) / Math.pow(n, 0.9)) * Math.exp(-f / 2700)),
      vib: [5.3, 17, 0.22],
      glide: 0.028,
      att: 0.07,
      rel: 0.11,
      dip: [0.05, 0.5],
      wander: 5,
      flutter: 0.2,
      seed: e.notes.length ? e.notes[0].m : 1,
      air: [1900, 0.8, 0.03],
      open: (p, age) => 0.2 + 0.5 * Math.min(1, age / 0.5) * (1 - 0.55 * p),
      shape: (p, c) => (c.d > 0.9 ? 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, p * 1.15)) : 0.9)
    });

  // The tenor in 2nd-floor plumbing.
  const oo = vowel([
    [345, 75],
    [830, 95],
    [2450, 140],
    [3300, 200]
  ]);
  const ah = vowel([
    [640, 95],
    [1090, 110],
    [2600, 150],
    [3350, 220]
  ]);
  SOUNDS.tenor = (sr, e) =>
    tiles(
      line(sr, 4.6, secs(e.notes), {
        dark: (m) => table('to', m, (f, n) => oo(f) / Math.pow(n, 1.05)),
        bright: (m) => table('ta', m, (f, n) => ah(f) / Math.pow(n, 1.0)),
        vib: [5.5, 34, 0.3],
        glide: 0.045,
        att: 0.06,
        rel: 0.1,
        dip: [0.05, 0.45],
        scoop: 0.9,
        wander: 9,
        flutter: 0.16,
        seed: 21,
        air: [2400, 0.7, 0.022],
        open: (p, age, c) => (c.d > 0.6 ? 0.12 + 0.62 * Math.sin(Math.PI * Math.min(1, p * 1.1)) : 0.25),
        shape: (p) => 0.8 + 0.2 * Math.sin(Math.PI * p)
      }),
      sr,
      0.5
    );

  // Trumpet, played into a wardrobe full of winter coats.
  SOUNDS.trumpet = (sr, e) => {
    const out = line(sr, 4.35, secs(e.notes), {
      dark: (m) => table('pd', m, (f) => Math.exp(-f / 620)),
      bright: (m) => table('pb', m, (f) => (0.45 + 1.2 * hump(f, 1150, 520)) * Math.exp(-f / 2100)),
      vib: [5.1, 15, 0.34],
      glide: 0.02,
      att: 0.028,
      rel: 0.06,
      dip: [0.035, 0.75],
      scoop: 0.5,
      wander: 4,
      flutter: 0.1,
      seed: 33,
      air: [1500, 0.9, 0.018],
      open: (p, age) => 0.25 + 0.55 * Math.exp(-age / 0.16) + 0.25 * p,
      shape: (p) => 0.86 + 0.14 * Math.exp(-p * 5)
    });
    const wool = biquad('lp', sr, 1750, 0.8),
      box = biquad('pk', sr, 520, 1.6, 4);
    for (let i = 0; i < out.length; i++) out[i] = box(wool(out[i]));
    return out;
  };

  SOUNDS.theremin = (sr, e) =>
    line(sr, 4.6, secs(e.notes), {
      dark: (m) => table('gd', m, (f, n) => [0, 1, 0.045, 0.02][n] || 0),
      bright: (m) => table('gb', m, (f, n) => [0, 1, 0.16, 0.07, 0.03][n] || 0),
      vib: [6.0, 38, 0.06],
      glide: 0.085,
      att: 0.14,
      rel: 0.2,
      dip: [0.03, 0.2],
      scoop: 3.5,
      wander: 9,
      flutter: 0.1,
      seed: 44,
      open: (p) => 0.35 * Math.sin(Math.PI * p),
      shape: (p) => 0.7 + 0.3 * Math.sin(Math.PI * p)
    });

  // A dance band from 1961, as remembered by a groove.
  SOUNDS.orchestra = (sr, e) => {
    const dur = 4.3,
      wow = (t) => 0.07 * Math.sin(TAU * t) + 0.03 * Math.sin(TAU * 2 * t + 1);
    const sBody = (f) => 1 + hump(f, 620, 300) + 0.9 * hump(f, 1700, 700);
    const opt = (seed, det) => ({
      dark: (m) => table('od', m, (f, n) => (sBody(f) / n) * Math.exp(-f / 1500)),
      bright: (m) => table('ob', m, (f, n) => (sBody(f) / Math.pow(n, 0.8)) * Math.exp(-f / 3000)),
      vib: [5.6, 22, 0.12],
      glide: 0.04,
      att: 0.06,
      rel: 0.09,
      dip: [0.04, 0.4],
      wander: 7,
      flutter: 0.2,
      seed,
      wow: (t) => wow(t) + det,
      open: () => 0.55
    });
    const sum = line(sr, dur, secs(e.notes), opt(51, 0.05));
    for (const [v, seed, det, g] of [
      [e.notes, 52, -0.06, 0.8],
      [e.second, 53, 0.02, 0.9],
      [e.third, 54, -0.03, 0.9]
    ]) {
      const l = line(sr, dur, secs(v), opt(seed, det));
      for (let i = 0; i < sum.length; i++) sum[i] += l[i] * g;
    }
    const hp = biquad('hp', sr, 330, 0.8),
      lp = biquad('lp', sr, 2700, 0.9),
      pk = biquad('pk', sr, 1050, 1.2, 5);
    for (let i = 0; i < sum.length; i++) sum[i] = Math.tanh(pk(lp(hp(sum[i]))) * 1.6) * 0.55;
    return sum;
  };

  SOUNDS.reeds = (sr, e) => {
    const dur = e.d * SIX,
      out = buf(sr, dur + 0.35),
      n = out.length,
      r = rng(e.chord[0] + e.push * 7 + 40);
    const click = r;
    e.chord.forEach((m, i) => {
      const t = table('acc', m, (f, k) => (Math.exp(-f / 2300) * (1 + 0.7 * hump(f, 950, 420))) / Math.pow(k, 0.75));
      for (const det of [-0.045, 0.05]) {
        const inc = (mtof(m + det + (r() - 0.5) * 0.02) * SIZE) / sr;
        let ph = r() * SIZE;
        for (let s = 0; s < n; s++) {
          ph += inc;
          if (ph >= SIZE) ph -= SIZE;
          const a = ph | 0;
          out[s] += (t[a] + (t[a + 1] - t[a]) * (ph - a)) * (i === 0 ? 0.8 : 1);
        }
      }
    });
    for (let s = 0; s < n; s++) {
      const t = s / sr,
        a = Math.min(1, t / 0.16),
        p = Math.min(1, t / dur);
      const rel = t > dur - 0.08 ? Math.max(0, 1 - (t - dur + 0.08) / 0.3) : 1;
      out[s] *= a * a * (3 - 2 * a) * rel * rel * (0.7 + 0.3 * Math.sin(Math.PI * p)) * (1 + 0.03 * Math.sin(TAU * 5.2 * t));
    }
    norm(out, 0.7);
    burst(out, sr, { f: 1300, q: 1, tau: 0.004, gain: 0.05, seed: 5 + Math.floor(click() * 99) });
    return out;
  };

  SOUNDS.kettle = (sr, e) => {
    const dur = 2.3,
      out = buf(sr, dur),
      r = rng(9),
      f0 = mtof(e.m),
      bp = biquad('bp', sr, f0, 14),
      hs = biquad('hp', sr, 3000, 0.7);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        up = 1 - Math.exp(-t / 0.42),
        f = f0 * Math.pow(2, (-9 * (1 - up)) / 12) * (1 + 0.002 * Math.sin(TAU * 13 * t));
      ph += (TAU * f) / sr;
      const env = Math.min(1, t / 0.7) * Math.min(1, (dur - t) / 0.5),
        x = r() * 2 - 1;
      out[i] = env * (0.5 * Math.sin(ph) + 0.1 * Math.sin(2 * ph) + 1.6 * bp(x) + 0.05 * hs(x));
    }
    return norm(out, 0.6);
  };

  /* ---------- small bright things ---------- */

  SOUNDS.musicbox = (sr, e) => {
    const f = mtof(e.m),
      s = Math.pow(2, -(e.m - 72) / 26),
      out = buf(sr, 2.2);
    modal(
      out,
      sr,
      [
        [f, 1, 0.75 * s],
        [f * 1.0016, 0.35, 0.95 * s],
        [f * 2.0, 0.09, 0.4 * s],
        [f * 3.01, 0.13, 0.2 * s],
        [f * 6.27, 0.2, 0.05],
        [f * 9.6, 0.05, 0.02]
      ],
      0.0008
    );
    burst(out, sr, { f: 4200, q: 1.2, tau: 0.003, gain: 0.16, seed: e.m });
    return fadeEnd(norm(out, 0.8), sr, 0.2);
  };

  SOUNDS.star = (sr, e) => {
    const f = mtof(e.m),
      out = buf(sr, 2.8);
    modal(
      out,
      sr,
      [
        [f, 1, 0.95],
        [f * 1.0011, 0.5, 1.2],
        [f * 2.0, 0.05, 0.6],
        [f * 4.02, 0.16, 0.22],
        [f * 10.1, 0.05, 0.05]
      ],
      0.002
    );
    return fadeEnd(norm(out, 0.7), sr, 0.4);
  };

  SOUNDS.toypiano = (sr, e) => {
    const r = rng(e.m * 13),
      f = mtof(e.m + (r() - 0.5) * 0.22),
      out = buf(sr, 1.1);
    modal(
      out,
      sr,
      [
        [f, 1, 0.3],
        [f * 2.76, 0.36, 0.13],
        [f * 5.4, 0.16, 0.05],
        [f * 8.93, 0.06, 0.03],
        [f * 0.5, 0.05, 0.1]
      ],
      0.0006
    );
    burst(out, sr, { f: 1900, q: 1.5, tau: 0.006, gain: 0.35, seed: e.m });
    modal(
      out,
      sr,
      [
        [330, 0.22, 0.02],
        [610, 0.14, 0.012]
      ],
      0
    );
    return fadeEnd(norm(out, 0.8), sr, 0.1);
  };

  SOUNDS.glass = (sr, e) => {
    const dur = e.d * SIX + 0.9,
      f = mtof(e.m),
      out = buf(sr, dur),
      r = rng(e.m),
      bp = biquad('bp', sr, f, 26);
    let ph = 0,
      slow = 0;
    const rate = 3.6 + r(),
      p0 = r() * TAU,
      hold = e.d * SIX;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        x = r() * 2 - 1;
      slow += (x - slow) * 0.0006;
      ph += ((TAU * f) / sr) * (1 + 0.004 * slow);
      const a = Math.min(1, t / 0.7),
        env = a * a * (3 - 2 * a) * (t > hold ? Math.exp(-(t - hold) / 0.22) : 1);
      const rub = 1 + 0.16 * Math.sin(TAU * rate * t + p0) + 3 * slow;
      out[i] = env * rub * (Math.sin(ph) + 0.05 * Math.sin(2 * ph) + 0.025 * Math.sin(3 * ph) + 0.5 * bp(x));
    }
    return fadeEnd(norm(out, 0.7), sr, 0.05);
  };

  // Water into a saucepan, a bucket and a cake tin.
  SOUNDS.drip = (sr, e) => {
    const f = mtof(e.m),
      out = buf(sr, 1.2),
      k = [
        [0.42, 2.31, 3.9],
        [0.26, 2.05, 3.2],
        [0.6, 2.75, 5.1]
      ][e.pot || 0];
    modal(
      out,
      sr,
      [
        [f, 0.55, k[0]],
        [f * 1.004, 0.25, k[0] * 1.2],
        [f * k[1], 0.2, k[0] * 0.4],
        [f * k[2], 0.12, k[0] * 0.18]
      ],
      0.002,
      0.012
    );
    let ph = 0;
    for (let i = 0; i < sr * 0.16; i++) {
      const t = i / sr;
      ph += (TAU * f * (0.94 + 0.5 * (1 - Math.exp(-t / 0.03)))) / sr;
      out[i] += 0.7 * Math.sin(ph) * Math.min(1, t / 0.003) * Math.exp(-t / 0.026);
    }
    return fadeEnd(norm(out, 0.8), sr, 0.1);
  };

  /* ---------- percussion found around the house ---------- */

  const hit = (dur, modes, noise, peak) => (sr, e) => {
    const out = buf(sr, dur),
      r = rng((e.m || 0) * 17 + 3),
      k = 1 + 0.07 * (r() - 0.5);
    modal(
      out,
      sr,
      modes.map(([f, a, t]) => [f * k * (1 + 0.03 * (r() - 0.5)), a * (0.85 + 0.3 * r()), t]),
      0
    );
    for (const nz of noise || []) burst(out, sr, { ...nz, seed: (e.m || 0) * 5 + 11 });
    return fadeEnd(norm(out, peak || 0.85), sr, 0.005);
  };
  SOUNDS.tick = hit(
    0.16,
    [
      [2150, 0.8, 0.0055],
      [3400, 0.5, 0.004],
      [1240, 0.5, 0.01],
      [470, 0.55, 0.022],
      [215, 0.4, 0.035]
    ],
    [{ f: 3000, tau: 0.0015, gain: 0.7 }]
  );
  SOUNDS.tock = hit(
    0.18,
    [
      [1690, 0.8, 0.0065],
      [2700, 0.45, 0.004],
      [960, 0.55, 0.012],
      [385, 0.6, 0.025],
      [180, 0.45, 0.04]
    ],
    [{ f: 2300, tau: 0.0015, gain: 0.7 }]
  );
  SOUNDS.toe = hit(
    0.12,
    [
      [3100, 0.7, 0.003],
      [1900, 0.7, 0.005],
      [640, 0.7, 0.012],
      [310, 0.5, 0.02]
    ],
    [{ f: 4200, tau: 0.002, gain: 0.8 }]
  );
  SOUNDS.heel = hit(
    0.2,
    [
      [1650, 0.5, 0.005],
      [540, 0.9, 0.014],
      [190, 0.9, 0.032],
      [98, 0.6, 0.045]
    ],
    [{ f: 2600, tau: 0.003, gain: 0.7 }]
  );
  SOUNDS.needle = hit(
    0.06,
    [
      [4300, 0.8, 0.0045],
      [5900, 0.5, 0.003],
      [2700, 0.5, 0.005],
      [1500, 0.3, 0.007]
    ],
    [{ f: 6000, tau: 0.001, gain: 0.3 }],
    0.7
  );
  SOUNDS.key = hit(
    0.11,
    [
      [1900, 0.6, 0.006],
      [3100, 0.45, 0.005],
      [780, 0.6, 0.012],
      [240, 0.5, 0.02]
    ],
    [
      { f: 3600, q: 0.7, tau: 0.0028, gain: 1.1 },
      { f: 1500, tau: 0.004, gain: 0.4, at: 0.034 }
    ],
    0.8
  );
  SOUNDS.space = hit(
    0.14,
    [
      [1200, 0.4, 0.007],
      [520, 0.7, 0.016],
      [170, 0.7, 0.03]
    ],
    [{ f: 1800, q: 0.7, tau: 0.004, gain: 0.8 }],
    0.7
  );
  SOUNDS.bat = hit(
    0.12,
    [
      [1040, 1, 0.011],
      [1890, 0.4, 0.006],
      [395, 0.45, 0.02],
      [2900, 0.2, 0.003]
    ],
    [{ f: 1500, tau: 0.003, gain: 0.4 }]
  );
  SOUNDS.table = hit(
    0.1,
    [
      [1480, 1, 0.012],
      [735, 0.6, 0.015],
      [2650, 0.35, 0.004]
    ],
    [{ f: 2200, tau: 0.002, gain: 0.3 }],
    0.75
  );
  SOUNDS.floor = hit(
    0.09,
    [
      [1220, 1, 0.009],
      [610, 0.5, 0.012],
      [2300, 0.3, 0.004]
    ],
    [{ f: 1800, tau: 0.002, gain: 0.3 }],
    0.75
  );
  SOUNDS.ding = (sr) => {
    const f = mtof(94),
      out = buf(sr, 1.8);
    modal(
      out,
      sr,
      [
        [f, 1, 0.55],
        [f * 1.003, 0.4, 0.7],
        [f * 2.76, 0.3, 0.2],
        [f * 5.4, 0.16, 0.08]
      ],
      0.0005
    );
    return fadeEnd(norm(out, 0.7), sr, 0.2);
  };
  SOUNDS.carriage = (sr) => {
    const out = buf(sr, 0.62);
    for (let i = 0; i < 17; i++)
      burst(out, sr, { at: 0.33 * Math.pow(i / 17, 0.8), f: 2300 + i * 45, q: 2, tau: 0.004, gain: 0.35 + 0.01 * i, seed: i + 3 });
    burst(out, sr, { at: 0.36, f: 900, q: 0.8, tau: 0.02, gain: 1.2, seed: 77 });
    modal(
      out,
      sr,
      [
        [210, 0.4, 0.04],
        [640, 0.3, 0.02]
      ],
      0,
      0.36
    );
    return norm(out, 0.75);
  };

  // A broom handle, a ceiling, and a little plaster.
  SOUNDS.thud = (sr, e) => {
    const out = buf(sr, 0.7),
      r = rng(12);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      ph += (TAU * (56 + 74 * Math.exp(-t / 0.02))) / sr;
      out[i] = Math.sin(ph) * Math.exp(-t / 0.12) * Math.min(1, t / 0.002);
    }
    burst(out, sr, { type: 'lp', f: 480, q: 0.8, tau: 0.022, gain: 0.8, seed: 4 });
    modal(
      out,
      sr,
      [
        [196, 0.3, 0.05],
        [330, 0.2, 0.03],
        [810, 0.08, 0.012]
      ],
      0
    );
    for (let i = 0; i < 9; i++)
      burst(out, sr, { at: 0.07 + 0.3 * r() * r(), f: 3200 + 3000 * r(), q: 3, tau: 0.006, gain: 0.05 * r(), seed: 20 + i });
    return fadeEnd(norm(out, 0.9), sr, 0.1);
  };

  SOUNDS.spray = (sr, e) => {
    const out = buf(sr, 0.3);
    burst(out, sr, { type: 'hp', f: 4300 + 500 * (e.m || 0), q: 0.8, att: 0.012, tau: 0.034, gain: 0.7, seed: 60 + (e.m || 0) });
    burst(out, sr, { f: 6800, q: 1.4, att: 0.02, tau: 0.045, gain: 0.7, seed: 61 });
    burst(out, sr, { f: 1500, q: 2, tau: 0.004, gain: 0.35, seed: 62 });
    return norm(out, 0.7);
  };

  SOUNDS.bubbles = (sr, e) => {
    const r = rng(80 + e.m * 7),
      n = 3 + (e.m % 4) + 1,
      out = buf(sr, 0.75);
    let at = 0;
    for (let k = 0; k < n; k++) {
      const f = 330 * Math.pow(2, r() * 1.6),
        d = 0.03 + 0.04 * r(),
        g = 0.4 + 0.6 * r(),
        s0 = Math.floor(at * sr);
      let ph = 0;
      for (let i = 0; i < sr * d * 5 && s0 + i < out.length; i++) {
        const t = i / sr;
        ph += (TAU * f * (1 + (0.55 * t) / d)) / sr;
        out[s0 + i] += g * Math.sin(ph) * Math.min(1, t / 0.004) * Math.exp(-t / d);
      }
      at += 0.035 + 0.09 * r();
    }
    return fadeEnd(norm(out, 0.7), sr, 0.02);
  };

  SOUNDS.glub = (sr) => {
    const out = buf(sr, 0.5);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        a = t < 0.13 ? t : t - 0.13,
        f = t < 0.13 ? 150 + 1300 * a : 190 + 1700 * a;
      ph += (TAU * f) / sr;
      out[i] = Math.sin(ph) * Math.exp(-a / 0.05) * Math.min(1, a / 0.008);
    }
    return norm(out, 0.8);
  };

  /* ---------- creatures ---------- */

  const howlV = vowel([
    [620, 150],
    [1250, 170],
    [2500, 300]
  ]);
  SOUNDS.howl = (sr, e) =>
    line(sr, 2.6, [{ t: 0.02, d: 1.85, m: e.m, v: 0.9 }], {
      dark: (m) => table('hd', m, (f, n) => Math.exp(-f / 700)),
      bright: (m) => table('hb', m, (f, n) => howlV(f) / Math.pow(n, 1.1)),
      vib: [5.2, 24, 0.5],
      glide: 0.03,
      att: 0.09,
      rel: 0.14,
      wander: 16,
      flutter: 0.25,
      seed: 71,
      air: [1300, 0.8, 0.02],
      contour: (p) => -8 * Math.exp(-p / 0.07) - 5 * Math.pow(Math.max(0, (p - 0.78) / 0.22), 1.6),
      open: (p) => 0.15 + 0.75 * Math.sin(Math.PI * Math.min(1, p * 1.2)),
      shape: (p) => 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, p * 1.05))
    });
  SOUNDS.woof = (sr, e) => {
    const out = buf(sr, 0.28),
      f1 = biquad('bp', sr, 620, 2),
      f2 = biquad('bp', sr, 1250, 3),
      r = rng(5 + e.m);
    let ph = 0;
    const k = [1, 0.92, 0.8][e.m || 0];
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        f = k * (190 + 230 * Math.exp(-t / 0.05));
      ph += f / sr;
      if (ph > 1) ph -= 1;
      const x = (ph * 2 - 1 + (r() - 0.5) * 0.9) * Math.min(1, t / 0.008) * Math.exp(-Math.max(0, t - 0.04) / 0.045);
      out[i] = f1(x) + 0.7 * f2(x) + 0.12 * x;
    }
    return norm(out, 0.8);
  };

  // A snore is a very low reed. This one is tuned to the root of the chord.
  SOUNDS.snore = (sr, e) => {
    const dur = 3.7,
      out = buf(sr, dur),
      r = rng(e.m * 3),
      f0 = mtof(e.m) / 2;
    const a = biquad('bp', sr, 210, 1.6),
      b = biquad('bp', sr, 520, 2.4),
      c = biquad('bp', sr, 1350, 3);
    let ph = 0,
      jit = 1,
      since = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        p = t / dur;
      ph += (f0 * jit) / sr;
      since += 1 / sr;
      if (ph >= 1) {
        ph -= 1;
        jit = 1 + 0.025 * (r() - 0.5);
        since = 0;
      }
      const flap = Math.exp(-since / 0.0045) - 0.6 * Math.exp(-since / 0.0016),
        hiss = (r() * 2 - 1) * (0.05 + 0.4 * Math.exp(-since / 0.009));
      const env = Math.pow(Math.sin((Math.PI * Math.min(1, p * 1.06)) / 1), 1.3) * (0.4 + 0.6 * p) * (p > 0.93 ? Math.max(0, (1 - p) / 0.07) : 1);
      const x = (flap * 1.5 + hiss) * env;
      out[i] = 1.6 * a(x) + 1.1 * b(x) + 0.35 * c(x);
    }
    return fadeEnd(norm(out, 0.85), sr, 0.03);
  };
  SOUNDS.whew = (sr, e) => {
    const dur = 2.4,
      out = buf(sr, dur),
      r = rng(8),
      bp = biquad('bp', sr, 950, 1.1),
      f0 = mtof(e.m);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        p = t / dur,
        env = Math.min(1, t / 0.25) * Math.pow(1 - p, 1.4);
      ph += (TAU * f0 * Math.pow(2, (1.5 * Math.exp(-t / 0.2) - 4 * p * p) / 12) * (1 + 0.004 * Math.sin(TAU * 6 * t))) / sr;
      out[i] = env * (0.32 * Math.sin(ph) + 0.55 * bp(r() * 2 - 1));
    }
    return norm(out, 0.6);
  };

  /* ---------- the wireless ---------- */

  SOUNDS.beep = (sr, e) => {
    const d = e.d * SIX * 0.96,
      out = buf(sr, d + 0.02),
      f = mtof(e.m);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        env = Math.min(1, t / 0.007) * clamp((d - t) / 0.009, 0, 1);
      out[i] = 0.6 * env * (Math.sin(TAU * f * t) + 0.12 * Math.sin(TAU * 2 * f * t) + 0.05 * Math.sin(TAU * 3 * f * t));
    }
    return out;
  };
  SOUNDS.faraway = (sr, e) => {
    const out = SOUNDS.beep(sr, e),
      r = rng(3 + e.d),
      bp = biquad('bp', sr, 1100, 1.4);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      out[i] =
        out[i] * (0.62 + 0.3 * Math.sin(TAU * 1.7 * t + e.g)) +
        0.3 * bp(r() * 2 - 1) * Math.min(1, t / 0.01) * clamp((out.length / sr - t) / 0.02, 0, 1);
    }
    return out;
  };
  SOUNDS.skip = (sr) => {
    const out = buf(sr, 0.12);
    burst(out, sr, { type: 'lp', f: 900, q: 0.8, tau: 0.012, gain: 1, seed: 4 });
    burst(out, sr, { f: 2600, q: 1, tau: 0.004, gain: 0.8, seed: 6 });
    return norm(out, 0.7);
  };

  /* ---------- the street, the stairwell, the morning ---------- */

  SOUNDS.whoosh = (sr) => {
    const out = buf(sr, 0.42),
      r = rng(2);
    let lp = 0,
      bp = 0;
    for (let i = 0; i < out.length; i++) {
      const p = i / out.length,
        w = 2 * Math.sin((Math.PI * (500 + 1500 * Math.sin(Math.PI * p))) / sr);
      const x = r() * 2 - 1,
        hp = x - lp - 0.9 * bp;
      bp += w * hp;
      lp += w * bp;
      out[i] = bp * Math.pow(Math.sin(Math.PI * p), 2);
    }
    return norm(out, 0.5);
  };
  SOUNDS.splat = (sr) => {
    const out = buf(sr, 0.5),
      r = rng(17);
    burst(out, sr, { type: 'lp', f: 1500, q: 0.7, tau: 0.03, gain: 1, seed: 9 });
    burst(out, sr, { f: 3400, q: 0.6, tau: 0.016, gain: 0.35, seed: 10 });
    modal(
      out,
      sr,
      [
        [1720, 0.14, 0.014],
        [860, 0.22, 0.02],
        [290, 0.3, 0.03]
      ],
      0
    );
    for (let i = 0; i < 12; i++) burst(out, sr, { at: 0.03 + 0.25 * r(), f: 2500 + 3500 * r(), q: 2, tau: 0.004, gain: 0.09 * r(), seed: 30 + i });
    return norm(out, 0.85);
  };
  SOUNDS.lampon = hit(
    0.08,
    [
      [2400, 0.7, 0.003],
      [1150, 0.8, 0.006],
      [420, 0.4, 0.01]
    ],
    [{ f: 3400, tau: 0.0015, gain: 0.8 }],
    0.7
  );
  SOUNDS.lampoff = hit(
    0.08,
    [
      [1800, 0.7, 0.003],
      [860, 0.8, 0.006],
      [330, 0.4, 0.012]
    ],
    [{ f: 2600, tau: 0.0015, gain: 0.8 }],
    0.7
  );
  SOUNDS.curtain = (sr) => {
    const out = buf(sr, 0.6),
      r = rng(5),
      bp = biquad('bp', sr, 2600, 0.7);
    for (let i = 0; i < out.length; i++) {
      const p = i / out.length;
      out[i] = bp(r() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.pow(p, 0.7)), 1.5) * (0.8 + 0.2 * Math.sin(p * 90));
    }
    return norm(out, 0.4);
  };
  SOUNDS.crunch = (sr, e) => {
    const out = buf(sr, 0.26),
      r = rng(200 + (e.m || 0));
    for (let i = 0; i < 16; i++)
      burst(out, sr, { at: 0.13 * r(), f: 900 + 2600 * r(), q: 1.4, tau: 0.007, gain: 0.3 + 0.5 * r(), seed: 90 + i + (e.m || 0) * 20 });
    burst(out, sr, { type: 'lp', f: 380, q: 0.7, tau: 0.03, att: 0.01, gain: 0.7, seed: 6 });
    return norm(out, 0.6);
  };
  SOUNDS.rattle = (sr) => {
    const out = buf(sr, 0.7);
    [0, 0.09, 0.2, 0.31, 0.38].forEach((at, i) => {
      modal(
        out,
        sr,
        [
          [340, 0.5, 0.03],
          [910, 0.4, 0.014],
          [2100, 0.35, 0.02],
          [3300, 0.2, 0.012],
          [130, 0.6, 0.04]
        ],
        0,
        at
      );
      burst(out, sr, { at, f: 1500, q: 0.8, tau: 0.008, gain: 0.6, seed: i + 1 });
    });
    return norm(out, 0.8);
  };
  // The buzzer happens to be in B flat, the dominant. The door resolves it.
  SOUNDS.buzzer = (sr) => {
    const dur = 1.9,
      out = buf(sr, dur),
      f = mtof(46),
      bp = biquad('pk', sr, 1100, 1.2, 9),
      lp = biquad('lp', sr, 3200, 0.7),
      r = rng(1);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      ph += (f * (1 + 0.004 * (r() - 0.5))) / sr;
      if (ph > 1) ph -= 1;
      const s = (ph < 0.38 ? 1 : -0.6) * (0.75 + 0.25 * Math.sin(TAU * f * 0.5 * t));
      out[i] = lp(bp(s)) * Math.min(1, t / 0.01) * clamp((dur - t) / 0.02, 0, 1);
    }
    return norm(out, 0.6);
  };
  SOUNDS.latch = (sr) => {
    const out = buf(sr, 0.8);
    modal(
      out,
      sr,
      [
        [880, 0.5, 0.02],
        [1900, 0.4, 0.012],
        [260, 0.7, 0.05],
        [118, 0.8, 0.07]
      ],
      0
    );
    burst(out, sr, { f: 1400, q: 0.8, tau: 0.008, gain: 0.8, seed: 2 });
    return norm(out, 0.8);
  };
  SOUNDS.shutdoor = (sr) => {
    const out = buf(sr, 1.0);
    modal(
      out,
      sr,
      [
        [74, 1, 0.16],
        [121, 0.8, 0.1],
        [212, 0.5, 0.06],
        [530, 0.25, 0.03]
      ],
      0.002
    );
    burst(out, sr, { type: 'lp', f: 700, q: 0.7, tau: 0.04, gain: 0.9, seed: 3 });
    return fadeEnd(norm(out, 0.9), sr, 0.1);
  };
  const mewV = vowel([
    [820, 160],
    [1500, 200],
    [2900, 300]
  ]);
  SOUNDS.meow = (sr, e) => {
    const kinds = [
      [0.42, 74, [3, 5, -3]],
      [0.3, 76, [-2, 4, 2]],
      [0.62, 72, [2, 6, -5]]
    ][(e.m || 0) % 3];
    const [d, m, [a, b, c]] = kinds;
    return line(sr, d + 0.25, [{ t: 0.01, d, m, v: 0.9 }], {
      dark: (q) => table('md', q, (f) => Math.exp(-f / 1000)),
      bright: (q) => table('mb', q, (f, n) => mewV(f) / n),
      vib: [22, 30, 0],
      glide: 0.02,
      att: 0.03,
      rel: 0.06,
      wander: 12,
      flutter: 0.3,
      seed: 90 + (e.m || 0),
      air: [2600, 0.8, 0.04],
      contour: (p) => a + (b - a) * Math.sin(Math.PI * Math.min(1, p * 1.2) * 0.5) + (c - b) * p * p,
      open: (p) => Math.sin(Math.PI * Math.min(1, p)),
      shape: (p) => Math.sin(Math.PI * Math.min(1, p * 0.95 + 0.05))
    });
  };

  /* ---------- loops: weather, water, dust ---------- */

  const seamless = (out, sr, x) => {
    // Fold the tail over the head so the loop has no seam.
    const n = Math.floor(sr * x),
      len = out.length - n,
      res = out.slice(0, len);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      res[i] = out[i] * Math.sqrt(p) + out[len + i] * Math.sqrt(1 - p);
    }
    return res;
  };
  const LOOPS = {
    wind(sr) {
      const dur = 13,
        out = buf(sr, dur),
        r = rng(100);
      let lp = 0,
        lp2 = 0,
        bp = 0,
        l = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / sr,
          g = 0.55 + 0.45 * Math.sin((TAU * t) / 12) * Math.sin((TAU * t) / 4 + 1),
          x = r() * 2 - 1;
        lp += (x - lp) * 0.035;
        lp2 += (lp - lp2) * 0.06;
        const w = 2 * Math.sin((Math.PI * (420 + 260 * g)) / sr),
          hp = lp - l - 0.25 * bp;
        bp += w * hp;
        l += w * bp;
        out[i] = lp2 * 1.2 + bp * 0.5 * g;
      }
      return norm(seamless(out, sr, 1), 0.6);
    },
    water(sr) {
      const dur = 5,
        out = buf(sr, dur),
        r = rng(101),
        a = biquad('bp', sr, 1500, 0.5),
        b = biquad('hp', sr, 3800, 0.6);
      for (let i = 0; i < out.length; i++) {
        const x = r() * 2 - 1;
        out[i] = a(x) * 0.8 + b(x) * 0.35 + (r() < 0.0006 ? (r() - 0.5) * 1.2 : 0);
      }
      return norm(seamless(out, sr, 0.8), 0.5);
    },
    crackle(sr) {
      // The record turns once a second. The scratch comes round with it.
      const out = buf(sr, 4),
        r = rng(102),
        hs = biquad('bp', sr, 3200, 0.6);
      for (let i = 0; i < out.length; i++) out[i] = hs(r() * 2 - 1) * 0.035;
      for (let k = 0; k < 90; k++) {
        const g = Math.pow(r(), 3) * 0.5;
        modal(out, sr, [[1200 + 3800 * r(), g, 0.0007 + 0.001 * r()]], 0, r() * 3.98);
      }
      for (let k = 0; k < 4; k++)
        modal(
          out,
          sr,
          [
            [1700, 0.35, 0.0015],
            [520, 0.3, 0.004]
          ],
          0,
          k + 0.31
        );
      return norm(out, 0.6);
    },
    ether(sr) {
      const out = buf(sr, 7),
        r = rng(103),
        a = biquad('bp', sr, 1700, 0.7);
      let ph = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / sr;
        ph += (TAU * (2100 + 500 * Math.sin((TAU * t) / 6) + 90 * Math.sin(TAU * 0.5 * t))) / sr;
        out[i] = a(r() * 2 - 1) * (0.6 + 0.4 * Math.sin((TAU * t) / 3)) + 0.018 * Math.sin(ph) * (0.5 + 0.5 * Math.sin((TAU * t) / 2));
      }
      return norm(seamless(out, sr, 1), 0.4);
    },
    purr(sr) {
      const out = buf(sr, 3.2),
        r = rng(104),
        a = biquad('bp', sr, 130, 1.2),
        b = biquad('bp', sr, 420, 1.2);
      for (let i = 0; i < out.length; i++) {
        const t = i / sr,
          inh = t % 1.6 < 0.75,
          rate = inh ? 27 : 23,
          x = (r() * 2 - 1) * Math.pow(Math.max(0, Math.sin(TAU * rate * t)), 2) * (inh ? 0.75 : 1);
        out[i] = a(x) * 1.6 + b(x) * 0.4;
      }
      return norm(out, 0.6);
    },
    birds(sr) {
      // Three birds and a wood pigeon. They start before the light does.
      const out = buf(sr, 15),
        r = rng(105);
      const chirp = (at, f0, f1, d, g, fm) => {
        let ph = 0;
        const s0 = Math.floor(at * sr),
          n = Math.floor(d * sr);
        for (let i = 0; i < n && s0 + i < out.length; i++) {
          const p = i / n,
            f = f0 + (f1 - f0) * p + fm * Math.sin(TAU * p * 3);
          ph += (TAU * f) / sr;
          out[s0 + i] += g * Math.sin(ph) * Math.pow(Math.sin(Math.PI * p), 1.4);
        }
      };
      let at = 0.4;
      while (at < 14) {
        const kind = r();
        if (kind < 0.45) {
          const base = 3000 + 900 * r();
          for (let k = 0; k < 3 + r() * 4; k++) {
            chirp(at, base * (1 + 0.2 * r()), base * (0.85 + 0.35 * r()), 0.06 + 0.07 * r(), 0.3 + 0.2 * r(), 160);
            at += 0.12 + 0.06 * r();
          }
        } else if (kind < 0.8) {
          for (let k = 0; k < 2; k++) {
            chirp(at, 4300, 3500, 0.1, 0.22, 0);
            chirp(at + 0.13, 3600, 3700, 0.13, 0.2, 0);
            at += 0.3;
          }
        } else
          for (let k = 0; k < 9; k++) {
            chirp(at, 5200, 4700, 0.035, 0.12, 0);
            at += 0.055;
          }
        at += 0.35 + 1.1 * r();
      }
      for (const s of [2.2, 9.4])
        for (const [d, l] of [
          [0, 0.24],
          [0.34, 0.5],
          [0.95, 0.42],
          [1.5, 0.2],
          [1.75, 0.26]
        ])
          chirp(s + d, 470, 440, l, 0.3, 6);
      return norm(out, 0.6);
    }
  };

  // A courtyard with snow on the ground: early slaps, then a dark short tail.
  function courtyard(sr, seconds) {
    return [0, 1].map((side) => {
      const r = rng(300 + side),
        out = buf(sr, seconds);
      let lp = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / sr,
          c = 0.06 + 0.5 * Math.exp(-t / 0.35);
        lp += (r() * 2 - 1 - lp) * c;
        out[i] = lp * Math.exp(-t / 0.62) * Math.min(1, t / 0.012) * (1.25 - 0.5 * Math.min(1, t));
      }
      for (const [ms, g] of side
        ? [
            [19, 0.5],
            [41, 0.42],
            [67, 0.3],
            [103, 0.2]
          ]
        : [
            [23, 0.5],
            [37, 0.42],
            [59, 0.32],
            [96, 0.22]
          ]) {
        const s = Math.floor((ms / 1000) * sr);
        for (let j = 0; j < 40; j++) out[s + j] += g * (1 - j / 40) * (r() * 0.6 + 0.4) * 0.6;
      }
      const hp = biquad('hp', sr, 160, 0.7);
      let e = 0;
      for (let i = 0; i < out.length; i++) {
        out[i] = hp(out[i]);
        e += out[i] * out[i];
      }
      const g = 1 / Math.sqrt(e);
      for (let i = 0; i < out.length; i++) out[i] *= g;
      return fadeEnd(out, sr, 0.2);
    });
  }

  // Dark instruments are made at half the sample rate: half the work, half the
  // memory, and nothing lost that a coat or a bathroom door would let through.
  const HALF = new Set(['piano', 'cello', 'tenor', 'trumpet', 'theremin', 'orchestra', 'snore', 'reeds', 'pizz', 'howl', 'glass', 'whew', 'thud']);

  // Loudness of each sound against the others, set by measuring rather than by ear.
  const LEVEL = {
    tick: 0.85,
    tock: 0.88,
    star: 0.28,
    key: 0.63,
    space: 0.65,
    ding: 0.35,
    carriage: 0.6,
    drip: 0.5,
    theremin: 0.5,
    trumpet: 0.54,
    piano: 1.08,
    cello: 0.68,
    heel: 0.88,
    toe: 1.3,
    thud: 0.71,
    needle: 0.95,
    bat: 0.82,
    table: 1.0,
    floor: 0.97,
    tenor: 0.83,
    bubbles: 0.39,
    glub: 0.4,
    glass: 0.215,
    musicbox: 0.47,
    snore: 0.63,
    whew: 0.5,
    woof: 0.78,
    howl: 0.59,
    beep: 0.19,
    faraway: 0.2,
    orchestra: 0.4,
    skip: 1.0,
    spray: 0.53,
    toypiano: 0.64,
    pizz: 0.95,
    reeds: 0.68,
    kettle: 0.29,
    whoosh: 0.3,
    splat: 0.6,
    lampon: 0.4,
    lampoff: 0.4,
    curtain: 0.22,
    crunch: 0.22,
    rattle: 0.55,
    buzzer: 0.36,
    latch: 0.55,
    shutdoor: 0.65,
    meow: 0.4
  };

  function soundKey(e) {
    if (e.notes) {
      const s = (l) => l.map((n) => n.g + '.' + n.d + '.' + n.m + '.' + Math.round(n.v * 10)).join(',');
      return e.k + ':' + s(e.notes) + (e.second ? '/' + s(e.second) + '/' + s(e.third) : '');
    }
    if (e.chord) return e.k + ':' + e.chord.join(',') + ':' + e.d + ':' + e.push;
    const long = e.k === 'glass' || e.k === 'beep' || e.k === 'faraway' ? ':' + e.d : '';
    const soft = e.k === 'piano' || e.k === 'pizz' ? ':' + (e.v > 0.55 ? 'f' : e.v > 0.35 ? 'm' : 'p') : '';
    return e.k + ':' + (e.m === undefined ? 0 : e.m) + ':' + (e.pot || 0) + long + soft;
  }
  function makeSound(sr, e) {
    const rate = HALF.has(e.k) ? sr / 2 : sr,
      data = SOUNDS[e.k](rate, e);
    // A single sample that is not a number would silence every filter behind it for good.
    for (let i = 0; i < data.length; i++) if (!Number.isFinite(data[i])) data[i] = 0;
    return { data, rate };
  }

  QH.synth = { SOUNDS, LOOPS, LEVEL, HALF, courtyard, soundKey, makeSound, mtof, rng };
  QH.synth.kit = { TAU, SIZE, clamp, biquad, buf, norm, fadeEnd, modal, burst, table, hump, vowel, line, tiles, hit };
  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : globalThis);
