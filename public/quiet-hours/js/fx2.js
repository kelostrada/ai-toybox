/* Quiet Hours: the noises of the day.

   What there is to hear once the quiet hours are over: a cockerel, the biggest drum
   in the world, toothbrushes, pancakes, a tram. As in fx.js there are no recordings:
   one throat does everybody who has one, the rest is struck, blown, rubbed or shaken.

   `e.m` is the number of a variant, counted from 0; past the last one it starts again.
   What has a pitch sits in E flat major.
     the yard   crow 2 (he can do it, he has a cold), cluck 3 (bok, thinking, an egg!),
                baa 3 (small, large, all of them), pant, bark 3 (one, two, come and play),
                ribbit
     people     gargle 3 (each goes on where the last one stopped), lift, hum2 4 (a man,
                a woman, a child, somebody very low), sunny 3 (the sun: giggles, ooh,
                sneezes), whoo, slip 2 (one foot, both feet), gulp
     bathroom   alarm, boom 3 (E flat, B flat, the big one), march, scrub 2 (front teeth,
                back teeth), spit, slurp 2 (hot, nearly empty), twinkle, hair
     kitchen    sizzle, flip 2 (up, down), toast, whack 2, puffs, squeegee 2, snap 2, flash
     street     putt, scrape, chime 2 (question, answer), trambell 2, tram, wheels 3,
                skate, rolling, crumble

   Made to follow itself without a seam: alarm (0.9 s), putt (1 s), march (2 s),
   hum2 (2 s), pant (0.9 s), scrub (0.6 s), wheels (0.8 s). A tram comes and goes: the
   next one starts 1.4 s after the last. A chime rings on for a while, but its two bars
   are over after 3 s. */
(function (root) {
  'use strict';
  const QH = root.QH;
  const { SOUNDS, LEVEL, HALF, rng, mtof } = QH.synth;
  const { TAU, clamp, biquad, buf, norm, fadeEnd, modal, burst } = QH.synth.kit;

  /* ---------- tools ---------- */

  // Most of these live in fx.js as well, which keeps them to itself.

  const which = (e, n) => Math.abs(Math.round(e.m || 0)) % n;
  const kind = (e, list) => list[which(e, list.length)];

  // A line through points [time, value], rounded at the corners. It has to be
  // asked for times in order. A plain number or a function will do as well.
  function path(p) {
    if (typeof p === 'function') return p;
    if (typeof p === 'number') return () => p;
    let i = 0;
    return (t) => {
      while (i < p.length - 2 && t >= p[i + 1][0]) i++;
      const a = p[i],
        b = p[i + 1] || a,
        u = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1);
      return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u);
    };
  }

  const lay = (out, x, gain, at) => {
    const s0 = Math.floor(at || 0),
      n = Math.min(x.length, out.length - s0);
    for (let i = 0; i < n; i++) out[s0 + i] += x[i] * gain;
    return out;
  };

  // Every noise leaves through here: no lean to one side, no click at either end.
  function done(out, sr, peak, tail) {
    const R = 1 - (TAU * 22) / sr,
      k = Math.floor(sr * 0.0004);
    let x1 = 0,
      y1 = 0;
    for (let i = 0; i < out.length; i++) {
      y1 = out[i] - x1 + R * y1;
      x1 = out[i];
      out[i] = i < k ? (y1 * i) / k : y1;
    }
    return fadeEnd(norm(out, peak || 0.8), sr, tail || 0.02);
  }

  // Or through here, if it is going to follow itself: whatever still rings after `d`
  // seconds rings at the beginning already, and both ends are tucked in, a hair's breadth.
  function around(out, sr, d, peak) {
    const n = Math.round(sr * d),
      turn = new Float32Array(n),
      R = 1 - (TAU * 22) / sr,
      k = Math.floor(sr * 0.0015);
    for (let i = 0; i < out.length; i++) turn[i % n] += out[i];
    let x1 = 0,
      y1 = 0;
    // once round to get going, once round for good
    for (let i = -n; i < n; i++) {
      const x = turn[i < 0 ? i + n : i];
      y1 = x - x1 + R * y1;
      x1 = x;
      if (i >= 0) turn[i] = y1;
    }
    norm(turn, peak || 0.8);
    for (let i = 0; i < k; i++) {
      const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / k);
      turn[i] *= w;
      turn[n - 1 - i] *= w;
    }
    return turn;
  }
  // How loud a noise has to be that lasts `x` seconds longer than its round, so that
  // its end and its beginning add up to the same noise as everywhere else.
  const ends = (d, x, amp) => (t) => amp(t % d) * (t < x ? Math.sin((Math.PI * t) / x / 2) : t > d ? Math.cos((Math.PI * Math.min(1, (t - d) / x)) / 2) : 1);

  // One thing struck many times: the blows go into the same ringing metal, so
  // they add up or cancel out as they would. Modes as in `modal`, hits [time, force].
  function ring(out, sr, modes, hits) {
    for (const [f, a, tau] of modes) {
      if (f >= sr * 0.47) continue;
      const w = (TAU * f) / sr,
        R = Math.exp(-1 / (tau * sr)),
        c = 2 * R * Math.cos(w),
        r2 = R * R,
        kick = (a * Math.sin(w)) / R;
      let y1 = 0,
        y2 = 0,
        h = 0,
        next = Math.floor(hits[0][0] * sr);
      for (let i = next; i < out.length; i++) {
        while (i === next) {
          y2 -= kick * hits[h][1];
          next = ++h < hits.length ? Math.max(i, Math.floor(hits[h][0] * sr)) : -1;
        }
        const y = c * y1 - r2 * y2;
        out[i] += y1;
        y2 = y1;
        y1 = y;
      }
    }
    return out;
  }

  // Moving air: noise through one resonance that may wander. `low` lets the
  // bottom through, `lid` keeps the hiss in, `chop` cuts it into so many teeth
  // a second.
  function gust(out, sr, o) {
    const K = 32,
      r = rng(o.seed || 1),
      s0 = Math.floor((o.at || 0) * sr),
      n = Math.min(out.length - s0, Math.ceil((o.d * sr) / K) * K);
    const f = path(o.f),
      amp = path(o.amp),
      chop = o.chop ? path(o.chop) : null,
      sharp = o.sharp || 4,
      low = o.low || 0,
      lid = o.lid ? biquad('lp', sr, o.lid, 0.6) : null,
      k = 1 / (o.q || 1);
    let a = 0,
      s1 = 0,
      s2 = 0,
      ph = 0;
    for (let i = 0; i < n; i += K) {
      const t = i / sr,
        g = Math.tan((Math.PI * clamp(f(t), 20, sr * 0.45)) / sr),
        h = 1 / (1 + g * (g + k)),
        a1 = amp(t + K / sr),
        step = chop ? chop(t) / sr : 0;
      for (let j = 0; j < K && i + j < n; j++) {
        const bp = h * (s1 + g * (r() * 2 - 1 - s2)),
          lp = s2 + g * bp;
        s1 = 2 * bp - s1;
        s2 = 2 * lp - s2;
        let y = bp * k * (1 - low) + lp * low;
        if (lid) y = lid(y);
        y *= a + ((a1 - a) * j) / K;
        if (chop) {
          ph += step;
          if (ph >= 1) ph -= 1;
          y *= Math.min(1, ph * 9) * Math.exp(-ph * sharp);
        }
        out[s0 + i + j] += y;
      }
      a = a1;
    }
    return out;
  }

  // Somebody blowing across the top of something: a sine, its overtones, and
  // breath that has caught the same pitch.
  function blow(out, sr, o) {
    const K = 32,
      r = rng(o.seed || 2),
      s0 = Math.floor((o.at || 0) * sr),
      n = Math.min(out.length - s0, Math.ceil((o.d * sr) / K) * K);
    const tune = path(o.tune),
      amp = path(o.amp),
      air = path(o.air || 0),
      tones = o.tones || [1, 0.06],
      vib = o.vib || [5, 0],
      k = 1 / (o.q || 10);
    let ph = 0,
      inc = 0,
      a = 0,
      s1 = 0,
      s2 = 0;
    for (let i = 0; i < n; i += K) {
      const t = i / sr,
        f = mtof(tune(t) + (vib[1] * Math.sin(TAU * vib[0] * t)) / 100),
        inc1 = (TAU * f) / sr,
        inc0 = inc || inc1,
        a1 = amp(t + K / sr),
        b = air(t);
      const g = Math.tan((Math.PI * Math.min(f, sr * 0.45)) / sr),
        h = 1 / (1 + g * (g + k));
      for (let j = 0; j < K && i + j < n; j++) {
        const u = j / K;
        ph += inc0 + (inc1 - inc0) * u;
        const c2 = 2 * Math.cos(ph);
        let was = 0,
          now = Math.sin(ph),
          s = 0;
        for (let q = 0; q < tones.length; q++) {
          s += tones[q] * now;
          const next = c2 * now - was;
          was = now;
          now = next;
        }
        if (b) {
          const bp = h * (s1 + g * (r() * 2 - 1 - s2)),
            lp = s2 + g * bp;
          s1 = 2 * bp - s1;
          s2 = 2 * lp - s2;
          s += bp * k * b * 6;
        }
        out[s0 + i + j] += s * (a + (a1 - a) * u);
      }
      inc = inc1;
      a = a1;
    }
    return out;
  }

  // A bubble, a drop, a cork: a short sine that climbs as the hole closes.
  // `up` is how many semitones it climbs while it can be heard.
  function plip(out, sr, o) {
    const s0 = Math.floor((o.at || 0) * sr),
      att = o.att || 0.002,
      n = Math.min(out.length - s0, Math.ceil((att + o.tau * 7) * sr));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      ph += ((TAU * o.f) / sr) * Math.pow(2, (o.up * Math.min(1.5, t / (o.tau * 4))) / 12);
      out[s0 + i] += o.gain * Math.sin(ph) * Math.min(1, t / att) * Math.exp(-Math.max(0, t - att) / o.tau);
    }
    return out;
  }

  /* ---------- the throat ---------- */

  // Where a grown man's four resonances are for each sound he can make, and
  // how much of it goes through his nose. Capitals are the short vowels.
  const MOUTH = {
    a: [760, 1200, 2550, 3500],
    A: [640, 1190, 2450, 3450],
    E: [680, 1720, 2450, 3500],
    e: [510, 1880, 2550, 3550],
    I: [390, 1990, 2600, 3600],
    i: [285, 2250, 2950, 3650],
    o: [500, 860, 2450, 3400],
    u: [320, 800, 2250, 3300],
    '@': [500, 1400, 2450, 3450],
    m: [260, 1000, 2200, 3300, 1],
    n: [270, 1500, 2500, 3500, 1],
    r: [350, 1150, 1650, 3000, 0.1],
    w: [290, 640, 2200, 3200],
    b: [230, 780, 2150, 3300, 0.2],
    d: [250, 1700, 2650, 3500, 0.2],
    g: [250, 1850, 2250, 3400, 0.2]
  };
  const jaw = (pts) => {
    const list = pts.map(([t, s]) => [t, typeof s === 'string' ? MOUTH[s] : s]),
      now = [0, 0, 0, 0, 0];
    let i = 0;
    return (t) => {
      while (i < list.length - 2 && t >= list[i + 1][0]) i++;
      const [t0, a] = list[i],
        [t1, b] = list[i + 1] || list[i],
        u = clamp((t - t0) / (t1 - t0 || 1), 0, 1),
        s = u * u * (3 - 2 * u);
      for (let k = 0; k < 5; k++) now[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * s;
      return now;
    };
  };

  // Two cords that open and shut, some breath that gets past them, and a mouth
  // that moves. `size`: 1 is a man, 1.3 a child, 1.9 a hen. `voice`, `breath`,
  // `tune`, `rough` and `mouth` are paths; `shake` stirs the voice (and lets the
  // breath through whenever it closes it); `wet` moves the first two resonances.
  const ABOVE = [4400, 5500, 6700],
    WIDTH = [80, 100, 150, 230, 320, 600, 900],
    TUBES = WIDTH.length;
  function throat(sr, dur, o) {
    const out = buf(sr, dur),
      n = out.length,
      K = Math.round(sr / 1000),
      r = rng(o.seed || 1);
    const size = o.size || 1,
      oq = o.oq || 0.62,
      jit = o.jit === undefined ? 0.01 : o.jit,
      wide = (o.bw || 1) * Math.sqrt(size),
      vib = o.vib || [5.5, 0, 0],
      dark = 1 - Math.exp((-TAU * (o.tilt || 4000)) / sr);
    const voice = path(o.voice),
      breath = path(o.breath === undefined ? 0.04 : o.breath),
      tune = path(o.tune),
      rough = path(o.rough || 0),
      mouth = jaw(o.mouth);
    const A = new Float64Array(TUBES),
      B = new Float64Array(TUBES),
      C = new Float64Array(TUBES),
      z1 = new Float64Array(TUBES),
      z2 = new Float64Array(TUBES);
    let ph = 0.7,
      inc = 0,
      v = 0,
      b = 0,
      lp = 0,
      alt = 1,
      per = 1,
      amp = 1,
      drift = 0,
      vph = 0;
    for (let i = 0; i < n; i += K) {
      const t = i / sr,
        F = mouth(t),
        s = o.shake ? o.shake(t) : 1,
        wet = o.wet ? o.wet(t) : 1,
        rasp = rough(t);
      drift += (r() * 2 - 1 - drift) * 0.04;
      vph += (TAU * vib[0] * K) / sr;
      const bend = vib[1] * Math.sin(vph) * clamp((t - vib[2]) / 0.2, 0, 1) + (o.wander === undefined ? 45 : o.wander) * drift,
        f0 = mtof(tune(t) + bend / 100),
        inc1 = f0 / sr,
        inc0 = inc || inc1,
        v1 = voice(t) * s * (1 - 0.4 * F[4]),
        b1 = breath(t) * (o.shake ? 1.5 - s : 1) * 0.5 + 1e-7;
      for (let k = 0; k < TUBES; k++) {
        const f = (k < 4 ? F[k] : ABOVE[k - 4]) * size * (k < 2 ? wet : 1),
          w = Math.min(k ? f : Math.max(f, f0 * 1.04), sr * 0.46),
          R = Math.exp((-Math.PI * WIDTH[k] * wide * (1 + (k ? 1.6 : 0.4) * F[4])) / sr);
        C[k] = -R * R;
        B[k] = 2 * R * Math.cos((TAU * w) / sr);
        A[k] = 1 - B[k] - C[k];
      }
      for (let j = 0; j < K && i + j < n; j++) {
        const u = j / K,
          step = (inc0 + (inc1 - inc0) * u) * per,
          vv = v + (v1 - v) * u;
        ph += step;
        if (ph >= 1) {
          ph -= 1;
          alt = -alt;
          per = 1 + jit * (r() * 2 - 1);
          amp = 1 + rasp * (0.7 * alt + 0.6 * (r() - 0.5));
        }
        // Air through the cords, differentiated: a slow swell and a sudden stop.
        // The stop falls between two samples; the last lines put it there.
        const x = ph / oq,
          c = (ph - oq) / step;
        let g = x < 1 ? x * (2 - 3 * x) : 0;
        if (c >= 0) {
          if (c < 1) g -= 0.5 * (1 - c) * (1 - c);
        } else if (c > -1) g += 0.5 * (1 + c) * (1 + c);
        lp += (g * amp - lp) * dark;
        let y = lp * vv + (r() * 2 - 1) * (b + (b1 - b) * u) * (x < 1 ? 1 : 1 - 0.6 * Math.min(1, vv));
        for (let k = 0; k < TUBES; k++) {
          const q = A[k] * y + B[k] * z1[k] + C[k] * z2[k];
          z2[k] = z1[k];
          z1[k] = y = q;
        }
        out[i + j] = y;
      }
      inc = inc1;
      v = v1;
      b = b1;
    }
    // whatever comes next, this one is over
    return fadeEnd(o.even ? even(out, sr, o.even) : out, sr, 0.006);
  }

  // Some vowels ring far louder than others. This asks them to be reasonable:
  // 0 leaves everything as it is, 1 makes all of it equally loud.
  function even(out, sr, k) {
    const n = out.length,
      env = new Float32Array(n),
      c = Math.exp(-1 / (0.012 * sr));
    let s = 0,
      top = 1e-12;
    for (let i = 0; i < n; i++) env[i] = s = out[i] * out[i] + (s - out[i] * out[i]) * c;
    for (let i = n - 1; i >= 0; i--) {
      env[i] = s = env[i] + (s - env[i]) * c;
      if (s > top) top = s;
    }
    let g = 1;
    for (let i = 0; i < n; i += 16) {
      const g1 = Math.pow(env[i] / top + 0.002, -k / 2);
      if (!i) g = g1;
      for (let j = 0; j < 16 && i + j < n; j++) out[i + j] *= g + ((g1 - g) * j) / 16;
      g = g1;
    }
    return out;
  }

  /* ---------- the yard ---------- */

  // Ku, ku, RY, kuuu. B flat, E flat, B flat, and a G he can hold for as long as he
  // likes. Then there is the same cockerel with a cold: RY goes over the edge, he
  // climbs back up, and something in his chest has the last word.
  // The first ku is said with a small mouth: with a large one it sounds an octave up.
  const KU = [346, 1745, 2450, 3450],
    KO = [512, 1298, 2450, 3450],
    RY = [469, 1605, 2550, 3500],
    KUU = [553, 1203, 2450, 3450],
    UUH = [513, 1428, 2450, 3450];
  SOUNDS.crow = (sr, e) => {
    const cold = which(e, 2),
      out = buf(sr, cold ? 2.2 : 1.7),
      roll = (t) => (t > 0.385 && t < 0.462 ? 1 - 0.77 * Math.pow(Math.sin((Math.PI * (t - 0.385)) / 0.0385), 2) : 1);
    lay(
      out,
      norm(
        throat(sr, 1.7, {
          size: 2.04,
          seed: 514,
          oq: 0.49,
          tilt: 3813,
          bw: 0.702,
          jit: 0.0354,
          wander: cold ? 40 : 16,
          rough: cold ? [[0, 0.06], [0.17, 0.06], [0.22, 0.12], [0.7, 0.12], [1, 0.3], [1.5, 0.6]] : [[0, 0.06], [0.17, 0.06], [0.22, 0.117], [1.1, 0.117], [1.4, 0.06], [1.6, 0]],
          mouth: [
            [0, 'g'], [0.02, 'g'], [0.055, KU], [0.14, KU], [0.18, 'g'], [0.212, 'g'], [0.245, KO], [0.335, KO], [0.385, 'r'], [0.45, 'r'],
            [0.52, RY], [0.68, RY], [0.735, 'g'], [0.775, 'g'], [0.83, KUU], [1.1, UUH], [1.45, UUH], [1.7, KU]
          ],
          voice: [
            [0, 0], [0.02, 0], [0.04, 0.75], [0.12, 0.7], [0.165, 0.092], [0.21, 0.092], [0.23, 0.85], [0.33, 0.8], [0.38, 0.6], [0.47, 0.85], [0.53, 1],
            ...(cold ? [[0.585, 1], [0.597, 0.3], [0.65, 0.35], [0.662, 0.9], [0.7, 0.85]] : [[0.67, 0.95]]),
            [0.735, 0.092], [0.775, 0.092], [0.8, 0.85],
            ...(cold ? [[1, 0.95], [1.2, 0.75], [1.32, 0.8], [1.52, 0.35], [1.63, 0]] : [[1.1, 1], [1.36, 0.82], [1.56, 0.204], [1.69, 0]])
          ],
          breath: cold ? [[0, 0.086], [0.58, 0.1], [0.6, 0.4], [0.66, 0.1], [1.1, 0.12], [1.5, 0.35], [1.68, 0]] : [[0, 0.086], [1.4, 0.129], [1.69, 0]],
          tune: [
            [0, 67], [0.05, 70], [0.12, 70], [0.17, 68], [0.21, 72], [0.25, 75], [0.33, 75], [0.38, 74], [0.47, 76], [0.56, 82],
            ...(cold ? [[0.588, 82.4], [0.597, 69], [0.65, 68], [0.66, 85], [0.71, 83]] : [[0.67, 82.2]]),
            [0.73, 80], [0.78, 79], [0.85, 79],
            ...(cold ? [[0.98, 79.4], [1.08, 75.5], [1.18, 78.6], [1.3, 72], [1.42, 74], [1.62, 60]] : [[1.29, 79], [1.46, 76.3], [1.7, 70.7]])
          ],
          vib: cold ? [7.5, 50, 0.85] : [7.1, 7, 0.92],
          shake: roll,
          even: 0.37
        }),
        0.9
      ),
      1
    );
    for (const [at, g] of [[0.02, 0.8], [0.21, 0.9], [0.776, 1]]) burst(out, sr, { at, f: 2300, q: 1.2, tau: 0.009, att: 0.001, gain: 0.15 * g, seed: 502 });
    if (cold) for (const [at, g, m] of [[1.68, 0.8, 63], [1.92, 0.65, 60]]) lay(out, norm(cough(sr, 1.75, m, 503 + m), 1), g, at * sr);
    return done(out, sr, 0.75, 0.03);
  };
  // Ahem.
  const cough = (sr, size, m, seed) =>
    throat(sr, 0.24, {
      size,
      seed,
      oq: 0.62,
      rough: 0.5,
      jit: 0.06,
      tilt: 3600,
      bw: 1.6,
      mouth: [[0, 'g'], [0.01, 'g'], [0.045, 'A'], [0.23, '@']],
      voice: [[0, 0], [0.01, 0], [0.022, 0.6], [0.07, 0.35], [0.14, 0]],
      breath: [[0, 0], [0.008, 0], [0.016, 0.9], [0.06, 0.5], [0.13, 0.2], [0.23, 0]],
      tune: [[0, m + 3], [0.2, m - 6]]
    });

  /* ---------- talking ---------- */

  // What a beak does before it opens: the shape of the mouth, how long it stays there, how
  // long it takes to leave, how much voice there is meanwhile, and the noise it makes on the
  // way out [frequency, q, decay, loudness].
  const LIPS = {
    b: ['b', 0.03, 0.03, 0.25, [800, 0.8, 0.005, 0.25]],
    g: ['g', 0.035, 0.04, 0.25, [1700, 1.2, 0.007, 0.2]]
  };

  // Talk in syllables: [consonant, vowels, seconds, pitches, how loud]. A syllable
  // without vowels is a pause.
  function babble(sr, words, o) {
    const mouth = [],
      voice = [[0, 0]],
      breath = [[0, 0]],
      tune = [],
      bits = [],
      air = o.air || 0.04,
      root2 = Math.sqrt(o.size || 1);
    let t = 0.006;
    words.forEach(([c, vowels, d, pitch, loud = 1], i) => {
      const end = t + d;
      if (!vowels) {
        t = end;
        return;
      }
      const [shape, hold, move, hums, bit] = LIPS[c],
        quick = Math.min(1, d / 0.16),
        on = t + hold * quick,
        open = on + move * quick,
        after = words[i + 1],
        each = (end - open) / vowels.length;
      mouth.push([t, shape], [on, shape]);
      for (let k = 0; k < vowels.length; k++) mouth.push([open + each * k, vowels[k]], [open + each * (k + 0.55), vowels[k]]);
      voice.push([t, hums * loud * (i ? 1 : 0.6)], [on, hums * loud], [on + 0.02, loud], [on + (end - on) * 0.55, loud * 0.9]);
      if (!after) voice.push([end + 0.045, 0]);
      else if (!after[1]) voice.push([end - 0.012, 0]);
      else voice.push([end - 0.028, loud * 0.6]);
      breath.push([t, air], [on, air], [open + 0.012, air], [end - 0.02, air]);
      pitch.forEach((m, k) => tune.push([on + ((end - on) * k) / Math.max(1, pitch.length - 1), m]));
      bits.push([on, bit, loud]);
      t = end;
    });
    breath.push([t + 0.04, 0]);
    const out = norm(throat(sr, t + 0.05, { even: 0.45, ...o, mouth, voice, breath, tune }), 1);
    bits.forEach(([at, [f, q, tau, gain], loud], i) => burst(out, sr, { at, f: f * root2, q, tau, att: 0.001, gain: gain * loud, seed: 100 + i }));
    return out;
  }

  // Bok, bok, bok. Booook? Bok... bok... bok. And: bok, bok, bok-bok, ba-GAAAWK?
  // She had no idea she could do that.
  const bok = (m, loud = 1, d = 0.09) => ['b', 'og', d, [m - 1, m + 2, m - 2], loud],
    wait = (d) => ['', '', d],
    CLUCKS = [
      [bok(63), wait(0.088), bok(65, 0.9), wait(0.053), bok(63)],
      [['b', 'oog', 0.3, [58, 60, 63, 67, 63], 0.9], wait(0.14), bok(63), wait(0.088), bok(63, 0.85), wait(0.114), bok(58)],
      [
        bok(63), wait(0.088), bok(63), wait(0.07), bok(65, 1, 0.081), wait(0.053), bok(67, 1, 0.081), wait(0.044),
        ['b', 'o', 0.085, [67, 69]], ['g', 'A@A', 0.44, [72, 77, 75, 76, 80], 1.2]
      ]
    ];
  SOUNDS.cluck = (sr, e) =>
    done(babble(sr, kind(e, CLUCKS), { size: 2.14, seed: 511, oq: 0.34, rough: 0.2, jit: 0.045, tilt: 3700, air: 0.17, wander: 40, bw: 0.73, even: 0.46 }), sr, 0.75, 0.02);

  // Me-e-e-eh. The lip that trembles does it to the pitch as well.
  function bleat(sr, d, m, size, rate, seed) {
    const depth = path([[0, 0.46], [0.14, 0.46], [0.26, 0.48], [d, 0.52]]),
      tune = path([[0, m - 3.7], [0.1, m + 0.6], [d * 0.6, m], [d, m - 1.5]]);
    let ph = 0,
      was = 0;
    const shake = (t) => {
      ph += (t - was) * rate * (1 - 0.15 * (t / d));
      was = t;
      return 1 - depth(t) * Math.pow(0.5 - 0.5 * Math.cos(TAU * ph), 1.9);
    };
    return norm(
      throat(sr, d, {
        size,
        seed,
        oq: 0.45,
        rough: 0.05,
        jit: 0.021,
        tilt: 4800,
        bw: 1.18,
        wander: 30,
        mouth: [[0, 'm'], [0.04, 'm'], [0.11, 'E'], [d * 0.6, 'E'], [d, '@']],
        voice: [[0, 0], [0.03, 0.55], [0.06, 0.6], [0.12, 1], [d * 0.55, 0.9], [d - 0.12, 0.6], [d - 0.01, 0]],
        breath: [[0, 0], [0.1, 0.05], [d - 0.1, 0.08], [d - 0.01, 0]],
        // it is the loud moments one hears the pitch of
        tune: (t) => tune(t) + 1.2 * Math.cos(TAU * ph) - 1,
        shake,
        even: 0.3
      }),
      1
    );
  }
  // All of them: [when, how long, pitch, size, tremble, how near]
  const FLOCK = [
    [0, 0.85, 51, 0.93, 8.2, 1], [0.25, 0.58, 67, 1.37, 10.9, 0.4], [0.52, 0.97, 58, 1.12, 9.4, 0.52], [0.77, 0.53, 70, 1.46, 11.4, 0.34], [0.12, 0.7, 63, 1.24, 10, 0.16],
    [0.93, 0.6, 55, 1.05, 9, 0.22]
  ];
  SOUNDS.baa = (sr, e) => {
    const n = which(e, 3);
    if (n < 2) return done(n ? bleat(sr, 0.95, 55, 1.03, 8.6, 522) : bleat(sr, 0.62, 70, 1.46, 11, 521), sr, 0.75, 0.03);
    const out = buf(sr, 1.55);
    FLOCK.forEach(([at, d, m, size, rate, g], i) => lay(out, bleat(sr, d, m, size, rate, 530 + i), g, at * sr));
    return done(out, sr, 0.75, 0.04);
  };

  // Hah, hah, hah, hah. Out over the whole tongue, in past what is left of the room.
  SOUNDS.pant = (sr) => {
    const beat = 0.225,
      mouth = [],
      voice = [[0, 0]],
      breath = [[0, 0]],
      tune = [];
    for (let i = 0; i < 4; i++) {
      const t = beat * i,
        g = [1, 0.85, 0.95, 0.88][i];
      mouth.push([t, '@'], [t + 0.1, 'A'], [t + 0.13, 'E'], [t + 0.2, '@']);
      voice.push([t + 0.008, 0], [t + 0.035, 0.03 * g], [t + 0.09, 0]);
      breath.push([t + 0.004, 0.02], [t + 0.03, g], [t + 0.07, 0.6 * g], [t + 0.112, 0.03], [t + 0.13, 0.05], [t + 0.165, 0.27 * g], [t + 0.215, 0.02]);
      tune.push([t, 60], [t + 0.04, 65], [t + 0.12, 58]);
    }
    return around(throat(sr, 0.9, { size: 1.45, seed: 541, tilt: 2600, bw: 2.1, mouth, voice, breath, tune }), sr, 0.9, 0.7);
  };

  // Wau! He means it well.
  const wau = (sr, k, seed) =>
    norm(
      throat(sr, 0.26, {
        size: 1.17,
        seed,
        oq: 0.44,
        rough: 0.13,
        jit: 0.055,
        tilt: 4700,
        bw: 1.5,
        mouth: [[0, 'w'], [0.02, 'w'], [0.055, 'A'], [0.1, 'o'], [0.23, 'u']],
        voice: [[0, 0], [0.008, 0.6], [0.045, 1], [0.1, 0.85], [0.23, 0]],
        breath: [[0, 0.28], [0.05, 0.56], [0.14, 0.4], [0.23, 0]],
        tune: [[0, 51 + k], [0.065, 63 + k], [0.105, 62 + k], [0.23, 50 + k]]
      }),
      1
    );
  // Wau; wau, wau; and rrrr-wau, with his bottom in the air.
  SOUNDS.bark = (sr, e) => {
    const n = which(e, 3),
      out = buf(sr, [0.26, 0.56, 0.6][n]);
    if (n === 2) {
      lay(
        out,
        norm(
          throat(sr, 0.33, {
            size: 1.17,
            seed: 551,
            oq: 0.44,
            rough: 0.3,
            jit: 0.03,
            tilt: 2600,
            bw: 1.2,
            mouth: [[0, 'r'], [0.2, 'r'], [0.33, 'w']],
            voice: [[0, 0], [0.04, 0.7], [0.2, 0.9], [0.32, 0]],
            breath: 0.12,
            tune: [[0, 41], [0.2, 46], [0.33, 51]],
            shake: (t) => 1 - 0.6 * Math.pow(Math.sin(Math.PI * 24 * t), 2)
          }),
          1
        ),
        0.42
      );
      lay(out, wau(sr, 4, 552), 1, 0.33 * sr);
    } else {
      lay(out, wau(sr, 0, 553), 1);
      if (n) lay(out, wau(sr, 2, 554), 0.95, 0.3 * sr);
    }
    return done(out, sr, 0.8, 0.02);
  };

  // Rib-bit. A comb, drawn along a very small barrel.
  SOUNDS.ribbit = (sr) =>
    done(
      throat(sr, 0.58, {
        size: 2.01,
        seed: 561,
        oq: 0.2,
        jit: 0.008,
        rough: 0.26,
        wander: 30,
        tilt: 5800,
        bw: 0.56,
        breath: 0.043,
        mouth: [[0, 'o'], [0.03, 'o'], [0.27, '@'], [0.29, 'b'], [0.36, 'b'], [0.39, '@'], [0.54, 'e']],
        voice: [[0, 0], [0.015, 0.8], [0.22, 1], [0.27, 0], [0.36, 0], [0.375, 1], [0.49, 0.9], [0.54, 0]],
        tune: [[0, 39], [0.27, 49], [0.36, 50], [0.54, 53]],
        even: 0.3
      }),
      sr,
      0.8,
      0.02
    );

  /* ---------- people ---------- */

  // Head back, mouth open, and a tune. Each one goes on where the last one stopped, and
  // the third gets there. The bubbles come when they like; between two of them the voice
  // gets through.
  const GARGLES = [[58, 63, 67], [63, 67, 70], [67, 70, 75]];
  SOUNDS.gargle = (sr, e) => {
    const [a, b, c] = kind(e, GARGLES),
      out = buf(sr, 1.2),
      r = rng(571 + which(e, 3)),
      pops = [];
    for (let t = 0.03; t < 1.12; t += 0.027 + 0.036 * r()) pops.push([t, 0.55 + 0.45 * r()]);
    let i = 0,
      now = 0;
    const near = (t) => {
        while (i < pops.length - 1 && t > (pops[i][0] + pops[i + 1][0]) / 2) i++;
        const u = (t - pops[i][0]) / 0.0183;
        return pops[i][1] * Math.exp(-u * u);
      },
      wet = (t) => {
        let y = 0;
        for (const [at, g] of pops) if (t > at - 0.02 && t < at + 0.05) y += g * Math.exp(-Math.abs(t - at - 0.006) / 0.009);
        return Math.min(1.2, y);
      };
    lay(
      out,
      norm(
        throat(sr, 1.2, {
          size: 1.3,
          seed: 572,
          oq: 0.58,
          rough: 0.14,
          jit: 0.022,
          tilt: 3300,
          bw: 1.95,
          wander: 25,
          mouth: [[0, 'o'], [0.08, 'a'], [1.1, 'a'], [1.2, 'o']],
          voice: [[0, 0], [0.05, 0.8], [0.3, 1], [0.345, 0.7], [0.4, 1], [0.66, 0.95], [0.7, 0.7], [0.75, 1], [1, 0.9], [1.17, 0]],
          breath: [[0, 0], [0.05, 0.3], [1, 0.36], [1.18, 0]],
          tune: [[0, a - 2], [0.06, a], [0.32, a], [0.37, b], [0.66, b], [0.71, c], [1.05, c], [1.19, c - 1.5]],
          vib: [6, 20, 0.8],
          shake: (t) => 1 - 0.92 * (now = near(t)),
          wet: () => 1 - 0.2 * now
        }),
        0.8
      ),
      1
    );
    for (const [at, g] of pops) plip(out, sr, { at: at - 0.004, f: 356 * Math.pow(2, 1.3 * r()), up: 8, tau: 0.008 + 0.007 * r(), att: 0.003, gain: 0.19 * g });
    gust(out, sr, { d: 1.18, f: 1180, q: 0.8, lid: 3800, amp: (t) => 0.22 * wet(t) * clamp((1.17 - t) / 0.1, 0, 1), seed: 573 });
    return done(out, sr, 0.75, 0.03);
  };
  // Hhhnnnnnnnng... hah! It weighs a hundred. It says so.
  SOUNDS.lift = (sr) => {
    const depth = path([[0, 0.05], [0.3, 0.25], [0.7, 0.62], [0.8, 0.44]]);
    return done(
      throat(sr, 1.1, {
        size: 1.1,
        seed: 581,
        oq: 0.57,
        rough: [[0, 0.14], [0.5, 0.45], [0.78, 0.54], [0.84, 0.05]],
        jit: 0.041,
        tilt: 4500,
        wander: 40,
        mouth: [[0, '@'], [0.42, '@'], [0.62, 'A'], [0.78, 'E'], [0.835, 'E'], [0.875, 'A'], [1.1, '@']],
        voice: [[0, 0], [0.04, 0.6], [0.4, 0.85], [0.7, 1], [0.8, 0.9], [0.828, 0], [0.862, 0], [0.88, 0.48], [0.95, 0.24], [1.03, 0]],
        breath: [[0, 0.3], [0.05, 0.3], [0.7, 0.52], [0.83, 0.02], [0.86, 1.4], [0.93, 1], [1.09, 0]],
        tune: [[0, 46], [0.25, 48], [0.55, 52], [0.72, 57], [0.79, 63], [0.83, 66], [0.87, 57], [1.05, 48]],
        shake: (t) => 1 - depth(t) * Math.pow(Math.sin(Math.PI * 14 * t), 2),
        even: 0.4
      }),
      sr,
      0.75,
      0.03
    );
  };
  // On the way to work, two seconds at a time, in twelve little steps. They fit over E flat,
  // and over each other. [step, how many, pitch]
  const WAYS = [
    // a man with a briefcase: hm hm-hmm
    {
      say: 'mnm', dip: 0.43, hold: 0.78, slide: 0.038, puff: 0.18, air: 0.017,
      who: { size: 1, tilt: 3900, oq: 0.475, vib: [6.4, 26, 0.1], wander: 50, jit: 0.02, rough: 0.07, bw: 0.61 },
      tune: [[0, 2, 58], [2, 1, 58], [3, 2, 55], [5, 1, 56], [6, 2, 58], [8, 1, 60], [9, 2.4, 58]]
    },
    // a woman, who would rather dance: doo, bi-doo
    {
      say: 'duu', dip: 0.24, hold: 0.87, slide: 0.06, puff: 0.46, air: 0.12,
      who: { size: 1.29, tilt: 2600, oq: 0.71, vib: [5.1, 21, 0.1], wander: 30, jit: 0.02, rough: 0.1, bw: 0.74 },
      tune: [[0, 2, 67], [2, 1, 70], [3, 2, 75], [5, 1, 72], [6, 1, 70], [7, 1, 67], [8, 1, 65], [9, 2.4, 63]]
    },
    // a child with a satchel: na-na-na naa-na
    {
      say: 'nAA', loud: 0.55, dip: 0.79, hold: 0.31, slide: 0.028, puff: 0.07, air: 0.04,
      who: { size: 1.5, tilt: 2900, oq: 0.78, vib: [6.3, 11, 0.1], wander: 34, jit: 0.029, rough: 0.11, bw: 1.15 },
      tune: [[0, 1, 75], [1, 1, 75], [2, 1, 75], [3, 2, 79], [5, 1, 77], [6, 2, 75], [8, 1, 72], [9, 2.3, 70]]
    },
    // and somebody from the cellar: pum, pum, pum-pum-pum
    {
      say: 'bum', dip: 0, hold: 0.9, slide: 0.043, puff: 0.08, air: 0.18, stop: true,
      who: { size: 1, tilt: 3450, oq: 0.585, vib: [6.5, 30, 0.1], wander: 42, jit: 0.011, rough: 0.063, bw: 0.7 },
      tune: [[0, 2.4, 51], [3, 2.4, 46], [6, 1.6, 51], [8, 1, 53], [9, 1.7, 55], [11, 0.8, 46]]
    }
  ];
  SOUNDS.hum2 = (sr, e) => {
    const { say, loud, dip, hold, slide, puff, air, stop, who, tune } = kind(e, WAYS),
      [lips, open, shut] = say,
      mouth = [[0, lips]],
      voice = [[0, 0]],
      breath = [[0, 0]],
      pitch = [],
      U = 1 / 6;
    for (const [g, n, m] of tune) {
      const t = 0.012 + g * U,
        end = t + n * U;
      if (stop) mouth.push([t - 0.05, lips], [t, lips], [t + 0.04, open], [t + (end - t) * 0.4, open], [t + (end - t) * 0.65, shut]);
      else mouth.push([t - 0.03, lips], [t + (lips === 'n' ? 0.025 : 0.005), lips], [t + 0.06, open], [end - 0.05, shut]);
      voice.push([t - 0.006, dip], [t + 0.03, 1], [t + (end - t) * 0.6, 0.85], [end - 0.03, stop || n > 2.2 ? 0 : hold]);
      breath.push([t - 0.012, air], [t, puff], [t + 0.05, air]);
      pitch.push([t - 0.008, pitch.length ? pitch[pitch.length - 1][1] : m - 1], [t + slide, m], [end - 0.025, m]);
    }
    // the last breath goes out before the next bar comes in
    breath.push([1.9, air], [1.97, 0]);
    const out = norm(throat(sr, 2, { ...who, seed: 591 + which(e, 4), even: 0.4, mouth, voice, breath, tune: pitch }), 1);
    if (lips === 'd' || stop)
      for (const [g] of tune) burst(out, sr, { at: 0.012 + g * U, f: stop ? 700 : 2600, q: 0.9, tau: 0.006, att: 0.001, gain: stop ? 0.22 : 0.07, seed: 595 });
    return done(out, sr, loud || 0.75, 0.03);
  };
  // A "ha" is a short voice with a longer breath in front of it, and it falls over its
  // own feet. [vowel, when, how long, pitch, how loud]
  function laugh(sr, d, has, o) {
    const mouth = [],
      voice = [[0, 0]],
      breath = [[0, 0]],
      tune = [];
    for (const [v, at, len, m, g] of has) {
      mouth.push([at - 0.03, v], [at + len, v]);
      voice.push([at - 0.01, 0], [at + 0.016, g], [at + len * 0.55, g * 0.85], [at + len, 0]);
      breath.push([at - 0.035, o.puff * g], [at + 0.004, o.puff * g], [at + 0.03, o.air], [at + len * 0.8, o.air]);
      tune.push([at - 0.01, m + 0.5 + o.kick], [at + len * 0.35, m + o.kick * 0.5], [at + len, m - o.fall]);
    }
    breath.push([d - 0.02, 0]);
    return throat(sr, d, { mouth, voice, breath, tune, even: 0.35, ...o });
  }

  // The sun. The same throat as everybody, only that there is more of it: an octave
  // further down it says the same again, and something glitters on top.
  const shine = (out, sr, list) => {
    for (const [at, m, g] of list) modal(out, sr, [[mtof(m), g, 0.16], [mtof(m) * 1.003, g * 0.5, 0.2], [mtof(m) * 2.76, g * 0.1, 0.05]], 0.003, at);
    return out;
  };
  SOUNDS.sunny = (sr, e) => {
    const n = which(e, 3);
    if (n === 0) {
      const has = [
          ['E', 0.045, 0.085, 67, 0.85], ['E', 0.205, 0.085, 70, 1], ['E', 0.37, 0.085, 75, 1], ['E', 0.535, 0.085, 75, 1], ['E', 0.7, 0.085, 72, 0.9],
          ['E', 0.865, 0.085, 70, 0.75], ['E', 1.03, 0.13, 67, 0.6]
        ],
        o = { size: 1.2, oq: 0.68, tilt: 3300, bw: 1.4, jit: 0.018, rough: 0.1, puff: 0.16, air: 0.32, kick: 3.8, fall: 5.4 },
        out = norm(laugh(sr, 1.2, has, { ...o, seed: 601 }), 0.8);
      lay(out, norm(laugh(sr, 1.2, has.map(([v, at, len, m, g]) => [v, at + 0.006, len, m - 12, g]), { ...o, size: 1.02, tilt: 2300, seed: 602 }), 0.8), 0.45);
      shine(out, sr, [[0.21, 94, 0.05], [0.375, 99, 0.06], [0.54, 103, 0.06], [0.7, 106, 0.05], [0.87, 99, 0.04], [1.03, 94, 0.03]]);
      return done(out, sr, 0.75, 0.03);
    }
    if (n === 1) {
      const O = [475, 980, 2350, 3350],
        d = 0.62,
        say = (k, size, seed) =>
          norm(
            throat(sr, d, {
              size,
              seed,
              oq: 0.62,
              jit: 0.016,
              tilt: 4400,
              rough: 0.16,
              bw: 1.2,
              mouth: [[0, 'u'], [0.08, 'u'], [0.2, O], [0.45, 'u'], [d, 'u']],
              voice: [[0, 0], [0.05, 0.75], [0.2, 1], [0.43, 0.75], [d - 0.02, 0]],
              breath: [[0, 0.17], [0.06, 0.24], [0.45, 0.2], [d - 0.01, 0]],
              tune: [[0, 63 + k], [0.07, 64 + k], [0.2, 75 + k], [0.3, 74.4 + k], [d, 60 + k]],
              wander: 20,
              even: 0.3
            }),
            0.8
          ),
        out = say(0, 1.23, 603);
      lay(out, say(-12, 1.06, 604), 0.7);
      shine(out, sr, [[0.2, 99, 0.03], [0.27, 103, 0.03], [0.34, 106, 0.025]]);
      return done(out, sr, 0.75, 0.03);
    }
    // ah... aah... TSHOO, and every ray stands on end
    const d = 1.5,
      say = (k, size, seed) =>
        norm(
          throat(sr, d, {
            size,
            seed,
            oq: 0.49,
            jit: 0.025,
            tilt: 4000,
            bw: 1.15,
            rough: 0.04,
            mouth: [[0, 'A'], [0.16, 'a'], [0.3, 'A'], [0.58, 'a'], [0.68, 'I'], [0.8, 'i'], [0.88, '@'], [1.2, 'o'], [1.45, 'u']],
            voice: [[0, 0], [0.04, 0.16], [0.15, 0.22], [0.2, 0], [0.3, 0], [0.35, 0.19], [0.56, 0.32], [0.61, 0], [0.75, 0], [0.785, 1], [0.93, 0.9], [1.07, 0]],
            breath: [[0, 0.27], [0.14, 0.54], [0.21, 0], [0.3, 0.27], [0.55, 0.64], [0.63, 0], [0.75, 0.1], [0.8, 0.88], [1.05, 0.62], [1.25, 0]],
            tune: [[0, 59 + k], [0.17, 63 + k], [0.3, 61 + k], [0.6, 68 + k], [0.76, 75 + k], [0.84, 73 + k], [1.05, 66 + k], [1.45, 57 + k]],
            even: 0.3
          }),
          0.8
        ),
      out = say(0, 1.27, 605);
    lay(out, say(-12, 1.09, 606), 0.4);
    gust(out, sr, { at: 0.675, d: 0.114, f: [[0, 4000], [0.114, 3000]], q: 1.2, lid: 4800, amp: [[0, 0], [0.014, 1.45], [0.057, 1.16], [0.109, 0]], seed: 607 });
    gust(out, sr, { at: 0.77, d: 0.6, f: [[0, 1100], [0.12, 800], [0.6, 300]], q: 0.8, low: 0.6, amp: [[0, 0], [0.05, 0.56], [0.22, 0.28], [0.59, 0]], seed: 608 });
    shine(out, sr, [[0.8, 111, 0.02], [0.85, 106, 0.028], [0.91, 108, 0.02], [0.98, 103, 0.03], [1.06, 99, 0.03], [1.15, 101, 0.028], [1.24, 94, 0.028]]);
    return done(out, sr, 0.8, 0.05);
  };

  // Whooooo! Ten on one sledge, and only one of them can steer.
  const SLEDGE = [58, 63, 67, 70, 75, 65, 72, 79, 62, 74];
  SOUNDS.whoo = (sr) => {
    const out = buf(sr, 1.2),
      r = rng(27);
    SLEDGE.forEach((m, i) => {
      const hi = m + 2.16 * (r() - 0.5),
        late = 0.185 * r(),
        d = 1.18 - late - 0.06 * r(),
        at = 0.31 + 0.16 * (r() - 0.5);
      lay(
        out,
        norm(
          throat(sr, d, {
            size: 0.98 + 0.066 * i,
            seed: 611 + i,
            oq: 0.55 + 0.1 * (r() - 0.5),
            tilt: 2780,
            wander: 142,
            jit: 0.023,
            rough: 0.02 * r(),
            bw: 1.37,
            mouth: [[0, 'w'], [0.06, 'w'], [0.2, 'u'], [0.5, 'EAo'[i % 3]], [0.8, 'u'], [d, 'u']],
            voice: [[0, 0], [0.05, 0.5], [0.16, 0.85], [0.45, 1], [0.8, 0.75], [d - 0.01, 0]],
            breath: [[0, 0.1], [0.2, 0.37], [0.8, 0.59], [d - 0.01, 0]],
            tune: [[0, hi - 9 + 4 * r()], [0.14, hi - 5 + 2 * r()], [at, hi], [at + 0.2, hi - 1.5 * r()], [d, hi - 6.44 * (0.6 + 0.8 * r())]],
            vib: [5 + 3 * r(), 35 * r(), 0.15],
            even: 0.35
          }),
          1
        ),
        0.6 + 0.4 * r(),
        late * sr
      );
    });
    norm(out, 0.85);
    gust(out, sr, { d: 1.19, f: [[0, 500], [0.45, 1100], [1.19, 450]], q: 1, lid: 3000, amp: [[0, 0], [0.4, 0.16], [0.8, 0.11], [1.18, 0]], seed: 617 });
    return done(out, sr, 0.75, 0.04);
  };

  // Somebody sits down in the snow, all at once.
  const sit = (out, sr, at, g) => {
    const r = rng(646);
    gust(out, sr, { at, d: 0.31, f: [[0, 560], [0.05, 340], [0.3, 150]], q: 0.7, low: 0.84, amp: [[0, 0], [0.038, 0.95 * g], [0.085, 0.45 * g], [0.3, 0]], seed: 647 });
    gust(out, sr, { at: at + 0.004, d: 0.3, f: [[0, 1600], [0.3, 1000]], q: 0.7, lid: 3200, amp: [[0, 0], [0.045, 0.11 * g], [0.14, 0.05 * g], [0.29, 0]], seed: 648 });
    plip(out, sr, { at, f: 117, up: -5, tau: 0.045, att: 0.035, gain: 0.35 * g });
    for (let i = 0; i < 25; i++) burst(out, sr, { at: at + 0.03 + 0.2 * Math.pow(r(), 1.5), f: 900 + 900 * r(), q: 1.5, tau: 0.005, att: 0.0015, gain: 0.13 * g * (1 - i / 25), seed: 650 + i });
  };

  // Whoops: one foot, and somebody who has noticed. Or both feet, for quite a while,
  // then somebody who has noticed, then snow.
  SOUNDS.slip = (sr, e) => {
    const say = (d, o) => norm(throat(sr, d, { size: 1.3, seed: 645, oq: 0.45, tilt: 4600, bw: 1.1, jit: 0.008, even: 0.35, ...o }), 0.8);
    if (which(e, 2) === 0) {
      const out = buf(sr, 0.55),
        d = 0.42;
      gust(out, sr, { d: 0.3, f: [[0, 1300], [0.2, 2700], [0.3, 3100]], q: 1.4, lid: 5000, amp: [[0, 0], [0.02, 0.29], [0.15, 0.2], [0.29, 0]], seed: 620 });
      lay(
        out,
        say(d, {
          mouth: [[0, 'w'], [0.05, 'w'], [0.12, '@'], [0.262, '@'], [0.312, 'b'], [d, 'b']],
          voice: [[0, 0], [0.03, 0.55], [0.1, 0.9], [0.262, 1], [0.312, 0]],
          breath: [[0, 0.03], [d - 0.12, 0.045], [d - 0.08, 0]],
          tune: [[0, 60], [0.08, 64], [0.25, 72], [0.312, 73]]
        }),
        1,
        0.03 * sr
      );
      // ps
      burst(out, sr, { at: 0.357, f: 920, q: 0.8, tau: 0.005, att: 0.0008, gain: 0.27, seed: 648 });
      gust(out, sr, { at: 0.36, d: 0.11, f: [[0, 4200], [0.1, 3400]], q: 1.2, lid: 6500, amp: [[0, 0], [0.02, 0.3], [0.06, 0.24], [0.108, 0]], seed: 649 });
      return done(out, sr, 0.75, 0.03);
    }
    const out = buf(sr, 1.32),
      d = 0.52;
    let at = 0.004;
    for (let i = 0; i < 8; i++) {
      const g = 0.6 + 0.4 * Math.sin((Math.PI * (i + 1)) / 9);
      gust(out, sr, { at, d: 0.05, f: [[0, 1500 + 300 * (i % 2)], [0.05, 2500]], q: 1.6, lid: 4500, amp: [[0, 0], [0.008, 0.5 * g], [0.048, 0]], seed: 621 + i });
      burst(out, sr, { at, type: 'lp', f: 600, q: 0.8, tau: 0.008, att: 0.002, gain: 0.35 * g, seed: 631 + i });
      blow(out, sr, { at: at + 0.006, d: 0.035, seed: 640 + i, tune: [[0, 86 + (i % 2)], [0.035, 91]], amp: [[0, 0], [0.008, 0.08 * g], [0.034, 0]], tones: [1, 0.3], air: 0.2 });
      at += 0.074 - 0.0035 * i;
    }
    lay(
      out,
      say(d, {
        mouth: [[0, 'w'], [0.05, 'w'], [0.16, 'o'], [0.32, 'a'], [d, 'A']],
        voice: [[0, 0], [0.03, 0.6], [0.14, 1], [0.38, 0.9], [d - 0.01, 0]],
        breath: [[0, 0.06], [d - 0.12, 0.1], [d - 0.01, 0]],
        tune: [[0, 60], [0.12, 67], [0.28, 77], [0.38, 76], [d, 65]]
      }),
      1,
      0.5 * sr
    );
    // pfff
    sit(out, sr, 1, 0.52);
    return done(out, sr, 0.75, 0.03);
  };

  // G-lp. Down it goes.
  SOUNDS.gulp = (sr) => {
    const out = buf(sr, 0.36);
    burst(out, sr, { f: 1300, q: 1, tau: 0.004, att: 0.0008, gain: 0.3, seed: 651 });
    plip(out, sr, { at: 0.004, f: 330, up: -10, tau: 0.022, att: 0.004, gain: 0.7 });
    lay(
      out,
      norm(
        throat(sr, 0.12, {
          size: 1.05,
          seed: 652,
          tilt: 1800,
          mouth: [[0, 'g'], [0.03, 'o'], [0.08, 'u'], [0.12, 'b']],
          voice: [[0, 0], [0.012, 0.8], [0.06, 0.7], [0.11, 0]],
          tune: [[0, 55], [0.05, 51], [0.12, 44]]
        }),
        0.55
      ),
      1,
      0.006 * sr
    );
    plip(out, sr, { at: 0.15, f: 196, up: 14, tau: 0.032, att: 0.008, gain: 1 });
    plip(out, sr, { at: 0.156, f: 392, up: 13, tau: 0.016, att: 0.006, gain: 0.16 });
    return done(out, sr, 0.8, 0.02);
  };

  /* ---------- seven o'clock ---------- */

  // Two fat bells and a hammer that cannot make up its mind. It dances on the bedside
  // table while it does this, and can go on for as long as anybody lets it.
  SOUNDS.alarm = (sr) => {
    const d = 0.9,
      n = 18,
      out = buf(sr, d + 1.1),
      r = rng(661),
      left = [],
      right = [],
      taps = [];
    for (let i = 0; i < n; i++) {
      const at = 0.0022 + (d * i) / n + (i ? 0.0104 * (r() - 0.5) : 0),
        g = (0.76 + 0.24 * Math.sin((Math.PI * (i + 0.5)) / n)) * (0.85 + 0.3 * r());
      (i % 2 ? right : left).push([at, g]);
      taps.push([at, g]);
    }
    for (const [m, hits] of [[91, left], [94, right]]) {
      const f = mtof(m);
      ring(out, sr, [[f, 1, 0.13], [f * 1.0045, 0.5, 0.18], [f * 2.04, 0.6, 0.07], [f * 3.59, 0.14, 0.03], [f * 5.9, 0.05, 0.016]], hits);
    }
    // the hammer itself, the case it lives in, and the feet
    ring(out, sr, [[2090, 0.54, 0.004], [1130, 0.72, 0.006], [480, 0.63, 0.01]], taps);
    taps.forEach(([at, g], i) => burst(out, sr, { at: at + 0.003, f: 1500, q: 1.2, tau: 0.012, att: 0.003, gain: 0.7 * g, seed: 670 + i }));
    ring(out, sr, [[233, 0.9, 0.02], [392, 0.5, 0.012], [830, 0.3, 0.006]], [[0.02, 1], [0.245, 0.75], [0.47, 0.95], [0.695, 0.7]]);
    return around(out, sr, d, 0.7);
  };
  // A skin: the note sinks a little as it calms down, and the felt gets there a moment
  // before the note does. tones: [ratio, how loud, how long]
  function skin(out, sr, o) {
    const s0 = Math.floor(o.at * sr),
      f = mtof(o.m),
      n = Math.min(out.length - s0, Math.floor(o.tau * 7 * sr)),
      phase = o.tones.map(() => 0);
    for (let i = 0; i < n; i++) {
      const t = i / sr,
        w = ((TAU * f) / sr) * (1 + o.bend * Math.exp(-t / 0.018) + 0.035 * Math.exp(-t / 0.16));
      let s = 0;
      for (let k = 0; k < phase.length; k++) {
        const [ratio, a, len] = o.tones[k];
        phase[k] += w * ratio;
        s += a * Math.sin(phase[k]) * Math.exp(-t / (o.tau * len));
      }
      out[s0 + i] += o.g * s * Math.min(1, t / o.att);
    }
    return out;
  }
  const BELLY = [[1, 1, 1], [1.59, 0.62, 0.28], [1.99, 0.52, 0.22], [2.3, 0.32, 0.16], [3.01, 0.25, 0.12], [4.05, 0.15, 0.08]];

  // The biggest drum in the world, and a man in slippers. E flat; B flat; and the one
  // where he took a run-up, and some of the ceiling came along.
  SOUNDS.boom = (sr, e) => {
    const k = which(e, 3),
      big = k === 2,
      out = buf(sr, big ? 1.6 : 1.2),
      r = rng(671 + k);
    skin(out, sr, { at: 0, m: k === 1 ? 46 : 39, g: 1, tau: [0.24, 0.2, 0.33][k], att: 0.0045, bend: big ? 1 : 0.8, tones: BELLY });
    // the mallet comes back for a moment
    if (big) skin(out, sr, { at: 0.17, m: 39, g: 0.3, tau: 0.2, att: 0.006, bend: 0.3, tones: BELLY });
    // all that air
    gust(out, sr, { d: 0.42, f: [[0, 380], [0.05, 210], [0.42, 100]], q: 0.7, low: 0.95, amp: [[0, 0], [0.01, big ? 1.4 : 1], [0.07, big ? 0.7 : 0.48], [0.41, 0]], seed: 672 + k });
    // and a slipper, if we are honest: felt on skin
    burst(out, sr, { type: 'lp', f: 640, q: 0.7, tau: 0.024, att: 0.003, gain: 2.3, seed: 675 });
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(1.15 * out[i] + 0.12) - 0.1194;
    norm(out, 0.9);
    // and the dust of a good many years
    const d = out.length / sr;
    gust(out, sr, { at: 0.015, d: d - 0.03, f: [[0, 1900], [0.4, 1500], [d, 1100]], q: 0.6, lid: 3200, amp: [[0, 0], [0.05, big ? 0.07 : 0.036], [0.3, 0.025], [d - 0.04, 0]], seed: 676 });
    for (let i = 0; i < (big ? 16 : 5); i++) {
      const p = r();
      burst(out, sr, { at: 0.16 + (d - 0.35) * p, f: 1100 + 1900 * r(), q: 2, tau: 0.003 + 0.004 * r(), att: 0.001, gain: (big ? 0.12 : 0.06) * (1 - 0.6 * p) * (0.4 + 0.6 * r()), seed: 680 + i });
    }
    return done(out, sr, 0.92, 0.12);
  };

  // One bar for one man who plays everything himself. The last beat has a cork in it.
  // [step, how loud]: twelve steps to the bar, as when they hum on the way to work.
  SOUNDS.march = (sr) => {
    const out = buf(sr, 2.6),
      U = 1 / 6,
      T0 = 0.003,
      snare = (at, g, seed) => {
        modal(out, sr, [[233, 0.5 * g, 0.045], [373, 0.3 * g, 0.03], [499, 0.2 * g, 0.022], [840, 0.12 * g, 0.012]], 0.0008, at);
        burst(out, sr, { at, f: 1500, q: 0.7, tau: 0.006, att: 0.0008, gain: 0.4 * g, seed });
        burst(out, sr, { at, f: 2700, q: 0.6, tau: 0.035 + 0.02 * g, att: 0.002, gain: 0.42 * g, seed: seed + 50 });
      };
    for (const [u, m, g] of [[0, 39, 1], [6, 46, 0.85], [6, 34, 0.5]]) {
      skin(out, sr, { at: T0 + u * U, m, g: 0.8 * g, tau: 0.13, att: 0.004, bend: 0.5, tones: BELLY });
      gust(out, sr, { at: T0 + u * U, d: 0.2, f: [[0, 420], [0.05, 230], [0.2, 120]], q: 0.7, low: 0.95, amp: [[0, 0], [0.01, 1.1 * g], [0.06, 0.4 * g], [0.19, 0]], seed: 690 + u });
    }
    [[2, 0.34], [3, 0.8], [5, 0.34], [8, 0.34], [9, 0.85], [10, 0.4], [11, 0.5]].forEach(([u, g], i) => {
      const at = T0 + u * U;
      // the strong ones trip over the doorstep first
      if (g > 0.7) for (const [early, h] of [[0.05, 0.2], [0.026, 0.28]]) snare(at - early, h, 700 + 3 * i);
      snare(at, g, 701 + 3 * i);
    });
    // pok
    plip(out, sr, { at: T0 + 10.5 * U, f: mtof(75) * 0.97, up: 1.2, tau: 0.026, att: 0.0012, gain: 0.55 });
    plip(out, sr, { at: T0 + 11 * U, f: mtof(82) * 0.97, up: 1.2, tau: 0.024, att: 0.0012, gain: 0.6 });
    return around(out, sr, 2, 0.85);
  };

  /* ---------- the bathroom ---------- */

  // Shicka-shicka, with foam. Front teeth, properly; and the ones at the back, in a hurry.
  const BRUSH = [
    { n: 4, seed: 714, fro: 0.9, soft: 1.28, bristles: [2680, 1.15, 2.03], lid: 4487, mouth: [1234, 1.33, 4.23, 1], foam: 0.32 },
    { n: 6, seed: 712, fro: 0.86, soft: 0.8, bristles: [3000, 1.09, 2.9], lid: 4300, mouth: [780, 1.22, 4.7, 0.45], foam: 0.035 }
  ];
  SOUNDS.scrub = (sr, e) => {
    const { n, seed, fro, soft, bristles, lid, mouth, foam } = kind(e, BRUSH),
      d = 0.6,
      l = d / n,
      out = buf(sr, d + 0.05),
      r = rng(seed);
    for (let i = 0; i < n; i++) {
      const g = i % 2 ? fro : 1,
        amp = (h) => (t) => h * g * Math.pow(Math.sin(Math.PI * clamp(t / l, 0, 1)), soft),
        way = (f, k) => (i % 2 ? [[0, f * k], [l, f]] : [[0, f], [l, f * k]]);
      gust(out, sr, { at: i * l, d: l, f: way(bristles[0], bristles[1]), q: bristles[2], lid, amp: amp(0.6), seed: 712 + i });
      gust(out, sr, { at: i * l, d: l, f: way(mouth[0], mouth[1]), q: mouth[2], amp: amp(mouth[3]), seed: 720 + i });
    }
    for (let i = 0; i < 14; i++)
      plip(out, sr, { at: 0.02 + 0.52 * r(), f: 600 * Math.pow(2, 1.2 * r()), up: 7, tau: 0.005 + 0.005 * r(), gain: foam * (0.4 + 0.6 * r()) });
    return around(out, sr, d, 0.6);
  };
  // Ptt. And into the basin.
  SOUNDS.spit = (sr) => {
    const out = buf(sr, 0.6),
      r = rng(731);
    burst(out, sr, { type: 'lp', f: 1300, q: 0.8, tau: 0.007, att: 0.0008, gain: 0.8, seed: 732 });
    gust(out, sr, { at: 0.002, d: 0.08, f: [[0, 3500], [0.08, 2300]], q: 1.3, lid: 5500, amp: [[0, 0], [0.006, 0.75], [0.032, 0.45], [0.078, 0]], seed: 733 });
    gust(out, sr, { at: 0.2, d: 0.22, f: [[0, 1700], [0.22, 850]], q: 0.7, low: 0.3, lid: 4500, amp: [[0, 0], [0.006, 0.5], [0.04, 0.18], [0.21, 0]], seed: 734 });
    plip(out, sr, { at: 0.205, f: 415, up: 9, tau: 0.02, att: 0.003, gain: 0.36 });
    for (let i = 0; i < 9; i++) {
      const p = r();
      plip(out, sr, { at: 0.22 + 0.27 * p, f: 700 * Math.pow(2, 1.2 * r()), up: 5, tau: 0.004 + 0.006 * r(), gain: 0.16 * (1 - 0.7 * p) * (0.4 + 0.6 * r()) });
    }
    return done(out, sr, 0.75, 0.03);
  };

  // Sssrrrlp. Hot; and through a straw, down where there is mostly air.
  const SIPS = [
    { d: 0.62, f: [[0, 626], [0.35, 1010], [0.62, 1560]], swell: [[0, 0], [0.05, 0.55], [0.4, 1], [0.59, 0.9], [0.62, 0]], every: 0.018, deep: 0.62, quick: 0.62, drops: 16, end: 440 },
    { d: 0.95, f: [[0, 520], [0.3, 760], [0.6, 600], [0.95, 980]], swell: [[0, 0], [0.03, 0.8], [0.5, 1], [0.8, 0.85], [0.95, 0]], every: 0.034, deep: 0.95, quick: 0.4, drops: 22, end: 330 }
  ];
  SOUNDS.slurp = (sr, e) => {
    const { d, f, swell, every, deep, quick, drops, end } = kind(e, SIPS),
      out = buf(sr, d + 0.16),
      r = rng(741 + which(e, 2));
    // lips, air and soup take turns
    const bubbly = (h) => {
      const all = path(swell);
      let next = 0,
        level = 0.7,
        to = 0.7;
      return (t) => {
        if (t >= next) {
          next = t + every * (0.45 + 1.1 * r());
          to = 1 - deep * r();
        }
        level += (to - level) * quick;
        return h * all(t) * level;
      };
    };
    gust(out, sr, { d, f, q: 4.2, low: 0.17, amp: bubbly(1), seed: 742 });
    gust(out, sr, { d, f: f.map(([t, x]) => [t, x * 1.8]), q: 2.7, lid: 3800, amp: bubbly(1.38), seed: 743 });
    norm(out, 0.8);
    for (let i = 0; i < drops; i++) plip(out, sr, { at: 0.04 + (d - 0.12) * r(), f: 260 * Math.pow(2, 1.4 * r()), up: 9, tau: 0.01 + 0.01 * r(), att: 0.003, gain: 0.13 + 0.14 * r() });
    // p
    plip(out, sr, { at: d - 0.01, f: end, up: 9, tau: 0.02, att: 0.002, gain: 0.6 });
    burst(out, sr, { at: d - 0.01, f: 1100, q: 0.8, tau: 0.005, att: 0.0008, gain: 0.3, seed: 744 });
    return done(out, sr, 0.75, 0.03);
  };

  // Ting. One tooth, very clean.
  SOUNDS.twinkle = (sr) => {
    const f = mtof(99),
      out = buf(sr, 0.9);
    modal(out, sr, [[mtof(94), 0.3, 0.05]], 0.001);
    modal(out, sr, [[f, 1, 0.14], [f * 1.0058, 0.8, 0.17], [f * 2.28, 0.4, 0.07], [f * 3.05, 0.18, 0.035], [f * 0.5, 0.1, 0.08]], 0.001, 0.045);
    burst(out, sr, { at: 0.045, f: 5200, q: 1.4, tau: 0.02, att: 0.003, gain: 0.14, seed: 751 });
    // it goes on looking at itself for a moment
    [103, 106, 111].forEach((m, i) => modal(out, sr, [[mtof(m), 0.13 * (1 - 0.25 * i), 0.09]], 0.002, 0.16 + 0.075 * i));
    return done(out, sr, 0.65, 0.15);
  };

  // Click, up to speed, across the wig and back, click, and off.
  SOUNDS.hair = (sr) => {
    const d = 1.2,
      out = buf(sr, d),
      amp = (g) => [[0, 0], [0.03, 0.12 * g], [0.24, g], [0.95, g], [1.19, 0]],
      sweep = (a, b) => [[0, a * 0.5], [0.24, a], [0.5, b], [0.76, a], [0.95, b], [1.2, a * 0.5]];
    blow(out, sr, { d: 1.19, seed: 761, tune: [[0, 46], [0.24, 63], [0.94, 63], [1.19, 49]], amp: amp(0.055), tones: [1, 0.3, 0.1], air: 0.25, q: 6, vib: [7, 9] });
    gust(out, sr, { d: 1.19, f: sweep(1300, 1480), q: 1.9, low: 0.2, lid: 4900, amp: amp(0.55), seed: 762 });
    gust(out, sr, { d: 1.19, f: sweep(2350, 2700), q: 2.2, lid: 5000, amp: amp(0.22), seed: 763 });
    modal(out, sr, [[1500, 0.2, 0.006], [620, 0.3, 0.01]], 0.0005, 0.002);
    modal(out, sr, [[1200, 0.16, 0.006], [520, 0.25, 0.01]], 0.0005, 0.95);
    return done(out, sr, 0.6, 0.03);
  };

  /* ---------- the kitchen ---------- */

  // Butter first. A hiss with a thousand tiny quarrels in it.
  SOUNDS.sizzle = (sr) => {
    const d = 1.1,
      out = buf(sr, d),
      r = rng(771),
      hot = biquad('bp', sr, 4000, 0.45),
      lid = biquad('lp', sr, 6000, 0.6),
      pan = biquad('lp', sr, 420, 0.7),
      amp = path([[0, 0], [0.05, 1], [0.2, 0.85], [0.8, 0.68], [d - 0.02, 0]]),
      fade = Math.exp(-1 / (0.0012 * sr));
    let spat = 0,
      g = 1,
      to = 1;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      if (r() < (900 * (1 - 0.4 * t)) / sr) spat = Math.max(spat, Math.pow(r(), 3));
      spat *= fade;
      if (r() < 40 / sr) to = 0.8 + 0.4 * r();
      g += (to - g) * (52 / sr);
      const x = r() * 2 - 1;
      out[i] = (lid(hot(x)) * (1 + 1.8 * spat) + 0.15 * pan(x)) * g * amp(t);
    }
    norm(out, 0.8);
    // it was cold when it went in
    gust(out, sr, { d: 0.35, f: [[0, 800], [0.1, 480], [0.35, 320]], q: 0.8, low: 0.5, amp: [[0, 0], [0.05, 0.2], [0.15, 0.08], [0.34, 0]], seed: 773 });
    return done(out, sr, 0.6, 0.04);
  };

  // A pancake: fwup-fwup-fwup, three times over; and flap.
  SOUNDS.flip = (sr, e) => {
    if (which(e, 2) === 0) {
      const out = buf(sr, 0.56),
        amp = path([[0, 0], [0.04, 1], [0.3, 0.75], [0.54, 0]]),
        turn = (t) => 0.3 + 0.7 * Math.pow(0.5 - 0.5 * Math.cos(TAU * (6.2 * t + 2.4 * t * t)), 0.7);
      gust(out, sr, { d: 0.55, f: [[0, 380], [0.3, 1150], [0.55, 1500]], q: 1.3, low: 0.2, amp: (t) => amp(t) * turn(t), seed: 791 });
      burst(out, sr, { f: 700, q: 0.8, tau: 0.012, att: 0.002, gain: 0.5, seed: 792 });
      modal(out, sr, [[466, 0.16, 0.05], [1130, 0.08, 0.03]], 0.001);
      blow(out, sr, { d: 0.5, seed: 793, tune: [[0, 58], [0.5, 79]], amp: [[0, 0], [0.05, 0.16], [0.3, 0.12], [0.49, 0]], tones: [1, 0.12], air: 0.4, q: 5 });
      return done(out, sr, 0.4, 0.03);
    }
    // fl-lap
    const out = buf(sr, 0.4);
    for (const [at, g] of [[0, 1], [0.05, 0.48], [0.085, 0.16]]) {
      burst(out, sr, { at, type: 'lp', f: 1440, q: 0.7, tau: 0.03, att: 0.007, gain: 1.2 * g, seed: 794 });
      gust(out, sr, { at, d: 0.09, f: [[0, 940], [0.09, 400]], q: 1.2, low: 0.4, amp: [[0, 0], [0.006, 1.46 * g], [0.03, 0.64 * g], [0.088, 0]], seed: 795 });
      plip(out, sr, { at, f: 134, up: -7, tau: 0.022, att: 0.003, gain: 0.21 * g });
    }
    gust(out, sr, { at: 0.02, d: 0.36, f: 3800, q: 0.7, lid: 6000, amp: [[0, 0], [0.03, 0.06], [0.35, 0]], seed: 796 });
    return done(out, sr, 0.8, 0.03);
  };

  // Clack, and boing-oing.
  SOUNDS.toast = (sr) => {
    const out = buf(sr, 0.62),
      hits = [[0, 1], [0.062, 0.28], [0.102, 0.18], [0.13, 0.1]];
    ring(out, sr, [[587, 0.95, 0.02], [1400, 0.8, 0.012], [2220, 0.5, 0.008], [3500, 0.18, 0.004], [196, 0.8, 0.03]], hits);
    burst(out, sr, { f: 1700, q: 0.7, tau: 0.006, att: 0.0008, gain: 1.6, seed: 801 });
    for (const [ratio, g, tau] of [[0, 0.36, 0.1], [19.02, 0.1, 0.06]])
      blow(out, sr, {
        at: 0.012,
        d: 0.58,
        seed: 802,
        tune: (t) => 63 + ratio + (4 * Math.sin(TAU * (17 * t - 5 * t * t)) + 5 * Math.exp(-t / 0.02)) * Math.exp(-t / 0.16),
        amp: (t) => g * Math.min(1, t / 0.006) * Math.exp(-t / tau) * clamp((0.57 - t) / 0.1, 0, 1),
        tones: ratio ? [1, 0.3] : [1, 0.55, 0.3, 0.32, 0.14, 0.12]
      });
    // and two slices
    gust(out, sr, { at: 0.004, d: 0.16, f: [[0, 600], [0.16, 1500]], q: 1, lid: 3500, amp: [[0, 0], [0.02, 0.32], [0.15, 0]], seed: 803 });
    return done(out, sr, 0.8, 0.05);
  };

  // A pillow, politely. And a pillow, and what it did next.
  SOUNDS.whack = (sr, e) => {
    const k = which(e, 2),
      out = buf(sr, k ? 0.5 : 0.36),
      len = k ? 0.3 : 0.2,
      f = k ? 900 : 1340;
    gust(out, sr, { d: len, f: [[0, f], [0.04, f * 0.6], [len, f * 0.26]], q: 0.7, low: 0.9, amp: [[0, 0], [k ? 0.018 : 0.007, 1], [k ? 0.075 : 0.06, 0.5], [len - 0.01, 0]], seed: 811 + k });
    plip(out, sr, { f: k ? 87 : 98, up: -7, tau: k ? 0.05 : 0.035, att: 0.004, gain: 0.5 });
    burst(out, sr, { f: 1030, q: 0.7, tau: k ? 0.012 : 0.0075, att: k ? 0.005 : 0.002, gain: 0.48, seed: 813 + k });
    // cloth, coming along behind
    gust(out, sr, { at: 0.02, d: k ? 0.45 : 0.3, f: [[0, 1600], [0.3, 1000]], q: 0.8, lid: 3200, amp: [[0, 0], [0.03, 0.27], [0.1, 0.12], [k ? 0.44 : 0.29, 0]], seed: 815 + k });
    if (k) gust(out, sr, { at: 0.17, d: 0.18, f: [[0, 700], [0.18, 240]], q: 0.8, low: 0.9, amp: [[0, 0], [0.014, 0.34], [0.17, 0]], seed: 817 });
    return done(out, sr, 0.8, 0.04);
  };

  // Paff! And then it snows, indoors.
  SOUNDS.puffs = (sr) => {
    const d = 1.2,
      out = buf(sr, d),
      r = rng(821),
      n = 9;
    burst(out, sr, { type: 'lp', f: 950, q: 0.7, tau: 0.018, att: 0.005, gain: 0.67, seed: 822 });
    plip(out, sr, { f: 175, up: -6, tau: 0.03, att: 0.005, gain: 0.35 });
    gust(out, sr, { d: 0.6, f: [[0, 700], [0.05, 1150], [0.6, 630]], q: 0.7, low: 0.3, lid: 4000, amp: [[0, 0], [0.032, 0.85], [0.1, 0.41], [0.59, 0]], seed: 823 });
    // feathers, one by one: each of them falls in little swings
    for (let i = 0; i < n; i++) {
      const at = 0.08 + 0.85 * Math.pow(i / n, 1.1),
        g = 0.27 * (1 - 0.6 * (i / n)) * (0.6 + 0.4 * r()),
        f = 1400 * (1 + r()),
        w = 0.19 * (0.8 + 0.5 * r());
      gust(out, sr, { at, d: w, f: [[0, f], [w / 2, f * 1.35], [w, f * 0.9]], q: 2.4, lid: 5000, amp: (t) => g * Math.pow(Math.sin(Math.PI * clamp(t / w, 0, 1)), 1.5) * (0.77 + 0.23 * Math.sin(TAU * 37 * t)), seed: 824 + i });
    }
    return done(out, sr, 0.75, 0.05);
  };

  // Rubber, or oil that is missing: it sticks and lets go, never quite evenly.
  function squeal(out, sr, at, d, pitches, o) {
    const r = rng(o.seed),
      line = path(pitches.map((m, k) => [(d * k) / (pitches.length - 1), m]));
    let slip = 0;
    blow(out, sr, {
      at,
      d,
      seed: o.seed + 1,
      tune: (t) => {
        slip += (r() * 2 - 1 - slip) * o.quick;
        return line(t) + o.slip * slip;
      },
      amp: o.amp.map(([t, a]) => [t * d, a * o.g]),
      tones: o.tones,
      air: o.air,
      q: 4,
      vib: o.vib
    });
  }

  // Wet glass and rubber. Eek-eeeek; and eek, ook.
  const WIPES = [
    { strokes: [[0, 0.17, [84, 88]], [0.19, 0.24, [87, 92, 91]]], how: { slip: 5.9, quick: 0.216, air: 0.112, vib: [25.7, 74], tones: [1, 0.45, 0.55, 0.22, 0.2, 0.12] } },
    { strokes: [[0, 0.22, [84, 90, 88]], [0.29, 0.25, [87, 82, 79]]], how: { slip: 4.4, quick: 0.2, air: 0.36, vib: [21, 90], tones: [1, 0.45, 0.55, 0.22, 0.2, 0.12] } }
  ];
  SOUNDS.squeegee = (sr, e) => {
    const { strokes, how } = kind(e, WIPES),
      [last, len] = strokes[strokes.length - 1],
      out = buf(sr, last + len + 0.06);
    strokes.forEach(([at, d, p], i) => {
      squeal(out, sr, at, d, p, { ...how, seed: 842 + 3 * i, g: 1, amp: [[0, 0], [0.08, 0.8], [0.5, 1], [0.85, 0.7], [1, 0]] });
      gust(out, sr, { at, d: d + 0.03, f: [[0, 900], [d, 1700]], q: 1.2, lid: 4000, amp: [[0, 0], [0.02, 0.45], [d * 0.8, 0.32], [d + 0.02, 0]], seed: 850 + i });
    });
    return done(out, sr, 0.6, 0.02);
  };

  // Clap! It was only a biscuit. And: clap-clap, and down.
  const bite = (out, sr, at, g, m) => {
    const f = mtof(m);
    modal(out, sr, [[f, 0.9 * g, 0.02], [f * 2.1, 0.5 * g, 0.011], [f * 3.4, 0.25 * g, 0.006], [f * 0.5, 0.5 * g, 0.022]], 0.0008, at);
    burst(out, sr, { at, f: 1500, q: 0.7, tau: 0.006, att: 0.0008, gain: 0.7 * g, seed: 851 + m });
    plip(out, sr, { at: at + 0.004, f: f * 0.62, up: -8, tau: 0.02, att: 0.003, gain: 0.5 * g });
    // the other teeth
    for (let i = 1; i < 4; i++) modal(out, sr, [[f * (2.6 + 0.5 * i), 0.14 * g, 0.004]], 0.0004, at + 0.007 * i);
  };
  SOUNDS.snap = (sr, e) => {
    const twice = which(e, 2),
      out = buf(sr, twice ? 0.62 : 0.28);
    bite(out, sr, 0, 1, 75);
    if (twice) {
      bite(out, sr, 0.15, 0.85, 70);
      plip(out, sr, { at: 0.33, f: 311, up: -9, tau: 0.02, att: 0.005, gain: 0.4 });
      plip(out, sr, { at: 0.4, f: 208, up: 13, tau: 0.03, att: 0.007, gain: 0.55 });
    }
    return done(out, sr, 0.8, 0.03);
  };

  // Ka-chick, fff, and a small thing inside goes on to the next picture.
  SOUNDS.flash = (sr) => {
    const out = buf(sr, 0.6);
    [[0, 1], [0.094, 0.6]].forEach(([at, g], i) => {
      modal(out, sr, [[930 + 180 * i, 0.7 * g, 0.009], [2200, 0.45 * g, 0.006], [390, 0.75 * g, 0.012]], 0.0004, at);
      burst(out, sr, { at, f: 2800, q: 0.8, tau: 0.008, att: 0.0008, gain: g, seed: 861 + i });
    });
    gust(out, sr, { at: 0.096, d: 0.26, f: [[0, 2400], [0.26, 800]], q: 0.7, low: 0.3, lid: 4500, amp: [[0, 0], [0.012, 0.3], [0.06, 0.14], [0.25, 0]], seed: 863 });
    for (let i = 0; i < 10; i++) burst(out, sr, { at: 0.24 + 0.03 * i, f: 1500 + 70 * i, q: 1.4, tau: 0.004, att: 0.001, gain: i % 2 ? 0.13 : 0.18, seed: 870 + i });
    return done(out, sr, 0.7, 0.03);
  };

  /* ---------- the street ---------- */

  // Putt-putt-putt, putt-putt-putt. Nine to the second, and every third one means it.
  SOUNDS.putt = (sr) => {
    const out = buf(sr, 1.15),
      r = rng(19),
      hits = [];
    for (let i = 0; i < 9; i++) {
      const at = 0.003 + i / 9 + (i ? 0.0084 * (r() - 0.5) : 0),
        g = (i % 3 ? 0.6 : 1) * (0.843 + 0.314 * r());
      hits.push([at, g]);
      plip(out, sr, { at, f: 107, up: -5, tau: 0.0264, att: 0.003, gain: 0.72 * g });
      burst(out, sr, { at, f: 389, q: 1.1, tau: 0.0166, att: 0.002, gain: 1.37 * g, seed: 872 + i });
      burst(out, sr, { at, f: 1260, q: 0.8, tau: 0.004, att: 0.001, gain: 0.65 * g, seed: 882 + i });
      // the valve has a rattle
      modal(out, sr, [[1865, 0.24, 0.007], [2960, 0.127, 0.004]], 0.0005, at + 0.039);
    }
    // the exhaust pipe, which happens to be in B flat, something that goes round and round,
    // and the bonnet, which does not like any of it
    ring(out, sr, [[233, 0.394, 0.0126], [466, 0.348, 0.0092], [704, 0.232, 0.0067], [1174, 0.116, 0.0038]], hits);
    gust(out, sr, { d: 1.06, f: 1500, q: 1, lid: 2930, amp: ends(1, 0.06, () => 0.25), seed: 890 });
    gust(out, sr, { d: 1.06, f: 240, q: 0.8, low: 0.8, amp: ends(1, 0.06, (t) => 0.65 * (0.6 + 0.4 * Math.cos(TAU * 9 * t))), seed: 891 });
    return around(out, sr, 1, 0.75);
  };
  // The big red blade: snow, some street under the snow, and iron that hums along.
  SOUNDS.scrape = (sr) => {
    const d = 1.2,
      out = buf(sr, d),
      r = rng(891),
      push = [[0, 0], [0.12, 0.9], [0.6, 1], [0.95, 0.85], [d - 0.01, 0]],
      hard = path(push),
      hum = path(push),
      deep = path(push),
      blade = [[311, 26, 1], [523, 30, 0.7], [784, 34, 0.44], [1245, 40, 0.32]].map(([f, q, g]) => [biquad('bp', sr, f, q), g]);
    let grip = 0.8,
      to = 0.8;
    const drag = (t) => {
      if (r() < 0.38) to = 0.37 + 0.63 * r();
      grip += (to - grip) * 0.69;
      return hard(t) * grip;
    };
    gust(out, sr, { d: d - 0.005, f: [[0, 1260], [0.3, 1800], [0.7, 1565], [d, 1040]], q: 1.4, low: 0.45, lid: 3150, amp: drag, seed: 892 });
    gust(out, sr, { d: d - 0.005, f: 210, q: 0.9, low: 0.7, amp: (t) => 0.73 * deep(t), seed: 893 });
    for (let i = 0; i < out.length; i++) {
      const x = (r() * 2 - 1) * hum(i / sr);
      for (const [f, g] of blade) out[i] += f(x) * g * 1.5;
    }
    // what it is all about: snow
    for (let i = 0; i < 160; i++) burst(out, sr, { at: 0.06 + (d - 0.22) * r(), f: 1370 * (0.6 + 0.9 * r()), q: 1.6, tau: 0.004 + 0.005 * r(), att: 0.0012, gain: 0.73 * (0.3 + 0.7 * r()), seed: 895 + i });
    return done(out, sr, 0.65, 0.05);
  };

  // The ice-cream van knows one song, and it is ours: the first two bars of what the house
  // has been humming all night, as a waltz, and for number 1 the climb from the end of it,
  // brought home. [step, pitch, how loud], six steps to the second.
  const CHIMES = [
    [
      [0, 79, 1], [3, 82, 0.9], [5, 84, 0.85], [6, 82, 1], [9, 79, 0.95], [12, 75, 0.85], [14, 77, 0.8], [15, 79, 1],
      [0, 63, 0.5], [3, 70, 0.3], [6, 70, 0.32], [9, 58, 0.5], [12, 67, 0.3], [15, 63, 0.45], [16, 70, 0.3], [17, 75, 0.35]
    ],
    [
      [0, 70, 0.95], [3, 75, 0.95], [5, 79, 0.85], [6, 82, 1], [8, 80, 0.8], [9, 79, 0.95], [12, 77, 0.85], [14, 74, 0.8], [15, 75, 1],
      [0, 63, 0.5], [3, 67, 0.3], [6, 63, 0.4], [9, 58, 0.5], [12, 65, 0.3], [15, 63, 0.5], [16, 67, 0.3], [17, 70, 0.3]
    ]
  ];
  SOUNDS.chime = (sr, e) => {
    const d = 3.3,
      dry = buf(sr, d),
      out = buf(sr, d),
      r = rng(901);
    for (const [g, m, v] of kind(e, CHIMES)) {
      const f = mtof(m),
        s = Math.pow(2, (75 - m) / 26);
      modal(dry, sr, [[f, v, 0.34 * s], [f * 1.0018, v * 0.4, 0.46 * s], [f * 2.0, v * 0.16, 0.2 * s], [f * 3.01, v * 0.2, 0.09 * s], [f * 6.27, v * 0.1, 0.03]], 0.001, 0.02 + g / 6);
      burst(dry, sr, { at: 0.02 + g / 6, f: 2600, q: 1, tau: 0.003, att: 0.0006, gain: 0.12 * v, seed: m });
    }
    norm(dry, 1);
    // The battery is not what it was, and the loudspeaker is a tin with a grudge.
    const hp = biquad('hp', sr, 430, 0.8),
      tin = biquad('pk', sr, 1250, 1.4, 6),
      nose = biquad('pk', sr, 2500, 2, 5),
      lp = biquad('lp', sr, 3300, 0.8),
      buzz = biquad('bp', sr, 1900, 1);
    let loud = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr,
        p = i - sr * (0.0011 * (1 - Math.cos(TAU * 0.8 * t)) + 0.00012 * (1 - Math.cos(TAU * 6.3 * t))),
        a = Math.max(0, Math.floor(p)),
        x = dry[a] + ((dry[a + 1] || 0) - dry[a]) * clamp(p - a, 0, 1);
      loud += (Math.abs(x) - loud) * 0.002;
      const paper = buzz((r() * 2 - 1) * Math.max(0, x - 0.25) * 1.6);
      out[i] = lp(nose(tin(hp(Math.tanh(2.1 * x) + paper * 0.7 + (r() * 2 - 1) * (0.006 + 0.02 * loud)))));
    }
    return done(out, sr, 0.7, 0.25);
  };

  // Ding-ding: mind the doors. And a little lower, for coming home.
  SOUNDS.trambell = (sr, e) => {
    const k = which(e, 2),
      f = mtof(k ? 79 : 82),
      out = buf(sr, k ? 1.25 : 1.1),
      hits = k ? [[0, 0.9], [0.31, 1]] : [[0, 0.9], [0.19, 1]];
    ring(out, sr, [[f, 0.64, 0.24], [f * 1.0028, 0.35, 0.32], [f * 2.02, 0.33, 0.14], [f * 2.63, 0.64, 0.092], [f * 3.86, 0.15, 0.05], [f * 5.24, 0.2, 0.028], [f * 0.5, 0.15, 0.05]], hits);
    for (const [at, g] of hits) burst(out, sr, { at, f: 1700, q: 0.8, tau: 0.005, att: 0.0008, gain: 0.74 * g, seed: 911 });
    return done(out, sr, 0.7, 0.25);
  };

  // Ta-dam, ta-dam. Two axles, a joint, two axles, a joint. It comes in and goes out over
  // 0.2 s: the next one laid over the end of this one (every 1.4 s) makes a longer journey.
  SOUNDS.tram = (sr) => {
    const d = 1.6,
      x = 0.2,
      out = buf(sr, d),
      both = (g) => (t) => g * (t < x ? Math.sin((Math.PI * t) / x / 2) : t > d - x ? Math.cos((Math.PI * Math.min(1, (t - d + x) / x)) / 2) : 1);
    gust(out, sr, { d, f: 128, q: 0.8, low: 0.9, lid: 1065, amp: both(1.05), seed: 921 });
    gust(out, sr, { d, f: 652, q: 1.32, low: 0.2, lid: 2400, amp: both(0.97), seed: 922 });
    // the wheels, singing to themselves
    blow(out, sr, { d, seed: 923, tune: [[0, 94], [0.5, 94.4], [1, 93.8], [d, 94]], amp: both(0.06), tones: [1, 0.2], air: 0.8, q: 14, vib: [13, 12] });
    [[0.25, 1], [0.421, 0.85], [0.95, 1], [1.121, 0.85]].forEach(([at, g], i) => {
      modal(out, sr, [[92, 0.21 * g, 0.05], [147, 0.16 * g, 0.045], [262, 0.31 * g, 0.03], [648, 1.28 * g, 0.01], [1587, 0.37 * g, 0.01], [2618, 0.4 * g, 0.012]], 0.0118, at);
      burst(out, sr, { at, type: 'lp', f: 1700, q: 0.7, tau: 0.0255, att: 0.0118, gain: 0.82 * g, seed: 924 + i });
    });
    return done(out, sr, 0.75, 0.02);
  };

  // A castor that wants oil. An office chair, twice round; something heavy, twice; and
  // a tea trolley, three times, with glasses on it. Squeaks: [when, how long, pitches]
  const CASTORS = [
    { bed: [900, 0.28], bump: [460, 0.17], turns: 2, squeaks: [[0.03, 0.095, [91, 94, 90]], [0.43, 0.095, [91, 94, 90]]] },
    { bed: [520, 0.34], bump: [175, 0.45], turns: 2, squeaks: [[0.04, 0.17, [79, 84, 82]], [0.44, 0.2, [84, 82, 77]]] },
    { bed: [900, 0.24], bump: [262, 0.3], turns: 3, squeaks: [[0.03, 0.08, [91, 94, 93]], [0.297, 0.08, [91, 94, 93]], [0.563, 0.08, [91, 94, 93]]], glasses: true }
  ];
  SOUNDS.wheels = (sr, e) => {
    const { bed, bump, turns, squeaks, glasses } = kind(e, CASTORS),
      d = 0.8,
      out = buf(sr, 1.3),
      r = rng(931 + which(e, 3)),
      once = d / turns;
    gust(out, sr, { d: d + 0.06, f: bed[0], q: 1.1, low: 0.2, lid: 3200, amp: ends(d, 0.06, (t) => bed[1] * (0.55 + 0.45 * Math.cos(TAU * (t / once - 0.18)))), seed: 932 });
    for (let i = 0; i < turns; i++) {
      const at = 0.003 + once * i;
      modal(out, sr, [[bump[0], bump[1], 0.014], [bump[0] * 2.3, bump[1] * 0.4, 0.008]], 0.001, at);
      burst(out, sr, { at, type: 'lp', f: 900, q: 0.8, tau: 0.007, att: 0.0015, gain: bump[1], seed: 935 + i });
    }
    squeaks.forEach(([at, len, p], i) =>
      squeal(out, sr, at, len, p, { seed: 940 + 2 * i, g: 0.42, slip: 1.7, quick: 0.35, air: 0.13, vib: [29, 120], tones: [1, 0.6, 0.4, 0.3, 0.2], amp: [[0, 0], [0.25, 1], [0.65, 0.8], [1, 0]] })
    );
    if (glasses)
      for (let i = 0; i < 9; i++) {
        const f = mtof([94, 99, 103][i % 3]) * (1 + 0.01 * (r() - 0.5));
        modal(out, sr, [[f, 0.05 + 0.07 * r(), 0.06], [f * 2.32, 0.03, 0.025]], 0.0008, 0.03 + 0.085 * i + 0.02 * r());
      }
    return around(out, sr, d, 0.6);
  };

  // One foot, one short curve, and a little ice that did not want to stay.
  SOUNDS.skate = (sr) => {
    const d = 0.75,
      out = buf(sr, d + 0.05),
      r = rng(951),
      edge = path([[0, 0], [0.07, 0.3], [0.28, 1], [0.42, 0.6], [d - 0.01, 0]]);
    let rag = 1;
    gust(out, sr, {
      d, f: [[0, 730], [0.18, 1330], [0.38, 1600], [d, 1190]], q: 1.5, lid: 5800, seed: 952,
      amp: (t) => edge(t) * (0.14 + 0.86 * (rag += (r() * 2 - rag) * 0.4))
    });
    gust(out, sr, { d, f: [[0, 420], [0.3, 760], [d, 380]], q: 1.2, low: 0.3, amp: [[0, 0], [0.08, 0.22], [0.28, 0.58], [d - 0.01, 0]], seed: 953 });
    blow(out, sr, { d, seed: 954, tune: [[0, 84], [0.28, 91], [d, 86]], amp: [[0, 0], [0.11, 0.018], [0.28, 0.045], [d - 0.02, 0]], air: 0.7, q: 9, vib: [19, 24] });
    for (let i = 0; i < 14; i++) burst(out, sr, { at: 0.2 + 0.4 * r(), f: 1600 + 2000 * r(), q: 1.8, tau: 0.002 + 0.003 * r(), att: 0.0008, gain: 0.25 * r(), seed: 960 + i });
    return done(out, sr, 0.6, 0.04);
  };

  // It has picked up a boot, a carrot and somebody's hat, and it is coming this way.
  SOUNDS.rolling = (sr) => {
    const d = 1.6,
      out = buf(sr, d),
      r = rng(961),
      near = path([[0, 0], [0.1, 0.12], [0.8, 0.42], [1.4, 1], [1.5, 0.9], [d - 0.01, 0]]);
    let ph = 0,
      was = 0;
    const turn = (t) => {
      ph += (t - was) * (2.2 + 2.2 * t);
      was = t;
      return near(t) * (0.6 + 0.4 * Math.cos(TAU * ph));
    };
    gust(out, sr, { d: d - 0.005, f: [[0, 130], [1.4, 260], [d, 200]], q: 0.8, low: 0.9, lid: 1300, amp: turn, seed: 962 });
    const air = (t) => Math.max(0, Math.sin((Math.PI / 2) * clamp(t / 1.42, 0, 1)) * clamp((d - 0.01 - t) / 0.16, 0, 1));
    gust(out, sr, { d: d - 0.005, f: [[0, 500], [1.4, 1100], [d, 800]], q: 0.7, lid: 2300, amp: (t) => 0.26 * Math.pow(air(t), 1.6), seed: 963 });
    // once round, and there is the boot again
    let t = 0.1,
      q = 0;
    for (let i = 0; t < 1.45; i++) {
      const g = Math.pow(t / 1.5, 1.2);
      skin(out, sr, { at: t, m: 39, g: 0.55 * g, tau: 0.07, att: 0.008, bend: 0.3, tones: BELLY.slice(0, 4) });
      burst(out, sr, { at: t, type: 'lp', f: 420, q: 0.8, tau: 0.02, att: 0.006, gain: 0.7 * g, seed: 964 + i });
      while (q < i + 1 && t < 2) {
        q += 0.005 * (2.2 + 2.2 * t);
        t += 0.005;
      }
    }
    for (let i = 0; i < 34; i++) {
      const p = Math.pow(r(), 0.55);
      burst(out, sr, { at: 0.08 + 1.36 * p, f: 700 + 1100 * r(), q: 1.8, tau: 0.004 + 0.004 * r(), att: 0.0012, gain: 0.32 * p * p * (0.4 + 0.6 * r()), seed: 980 + i });
    }
    return done(out, sr, 0.75, 0.04);
  };

  // Pflumpf. Then the pieces, and the crumbs of the pieces. [when, how heavy, how long]
  // Every lump leans on the snow for a moment before it gives way, grain by grain.
  const LUMPS = [[0.002, 1, 0.112], [0.28, 0.28, 0.032], [0.406, 0.33, 0.026], [0.54, 0.16, 0.077], [0.626, 0.27, 0.064], [0.69, 0.255, 0.079], [0.864, 0.11, 0.075]];
  SOUNDS.crumble = (sr) => {
    const out = buf(sr, 1.1),
      r = rng(32),
      lean = 0.028,
      give = (u, len) => (u > 0 ? Math.min(1, u / lean) * Math.exp(-Math.max(0, u - lean) / len) : 0),
      weight = (t) => LUMPS.reduce((most, [at, g, len]) => Math.max(most, g * give(t - at, len)), 0);
    LUMPS.forEach(([at, g, len], i) => {
      const d = len * 4 + lean;
      gust(out, sr, {
        at, d, f: [[0, 492 * (1 + 0.5 * at)], [len * 4, 221]], q: 0.7, low: 0.9, seed: 1012 + i,
        amp: (t) => 1.09 * g * give(t, len * 0.7) * clamp((d - t) / 0.02, 0, 1)
      });
    });
    let t = 0.004;
    for (let i = 0; i < 300; i++) {
      t -= Math.log(1 - 0.999 * r()) / (431 * (0.04 + weight(t)));
      if (t > 1.03) break;
      const f = (613 + 741 * r()) * (1 + 0.5 * t);
      burst(out, sr, { at: t, f, q: 1.5, tau: 0.0027 * (0.6 + 0.8 * r()), att: 0.0012, gain: 1.14 * (0.05 + Math.pow(weight(t), 0.7)) * (0.15 + 0.85 * Math.pow(r(), 1.2)), seed: 1100 + i });
    }
    return done(out, sr, 0.8, 0.05);
  };

  /* ---------- housekeeping ---------- */

  // Nothing worth hearing up there, so these are made at half the rate.
  for (const k of ['boom', 'hum2', 'whoo', 'rolling', 'tram']) HALF.add(k);

  // How loud each of them is against the others: measured, not heard. The dog is still
  // the loudest thing in the street, except for himself.
  Object.assign(LEVEL, {
    crow: 0.35, cluck: 0.3, baa: 0.27, pant: 0.17, bark: 0.42, ribbit: 0.25,
    gargle: 0.3, lift: 0.3, hum2: 0.2, sunny: 0.3, whoo: 0.3, slip: 0.28, gulp: 0.45,
    alarm: 0.33, boom: 0.8, march: 0.6, scrub: 0.2, spit: 0.27, slurp: 0.17, twinkle: 0.35, hair: 0.21,
    sizzle: 0.24, flip: 0.25, toast: 0.45, whack: 0.5, puffs: 0.28, squeegee: 0.13, snap: 0.6, flash: 0.5,
    putt: 0.3, scrape: 0.16, chime: 0.28, trambell: 0.3, tram: 0.32, wheels: 0.22, skate: 0.18, rolling: 0.44, crumble: 0.24
  });

  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
