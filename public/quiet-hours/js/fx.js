/* Quiet Hours: the noises.

   Everything in and around the house that can be poked, rung, tickled or
   dropped. As in synth.js there are no recordings. One throat with four
   resonances does all the animals and all the people; the rest is struck,
   blown, plucked or poured, much as it would be on a kitchen table.

   `e.m` is a MIDI pitch for whatever plays along with the house:
     bell marimba pan harp glock twang la toot hum
   and the number of a variant for everything else, counted from 0; past the last
   one it starts again. What has a pitch sits in E flat major.
     animals  hoot 3, coo, tweet 6, squeak 4, purr, yip 3, neigh 2, growl 4, flap 2,
              hoof 2, chirp 2, talk 9 (cat, cat, dog, mouse, owl, hedgehog, rabbit,
              penguin, pigeon)
     people   giggle 4 (two girls, a mother, a father), gasp, sneeze 2 (small, huge),
              snooze 2, yawn, burp, kiss, munch, boo, hoho, brr, hey, hic 2 (small, huge),
              yuck 2 (eww, bleh), ptui, patter
     things   boing 4, pop 6, slide 2 (up, down), whistle, splash, drop 4, bubble 3,
              squish, clink 3, clank, crash, paper 2 (crumple, page), honk 3, tada,
              zip 2 (up, down), creak 3 (door, tree, cupboard), poof, fwoosh, whizz,
              bang 3, sparkle, whump, rumble, skid, step 2, shutter, flapdoor,
              bikebell 2, jingle 3, spin, ratchet, drum 3, train, quack, robot 2,
              tick 2 (the one in the score, a small alarm clock), pump 3, pfft,
              prrt 3 (a kitchen chair, an armchair, a stool) */
(function (root) {
  'use strict';
  const QH = root.QH;
  const { SOUNDS, LEVEL, HALF, rng, mtof } = QH.synth;
  const { TAU, SIZE, clamp, biquad, buf, norm, fadeEnd, modal, burst, table, hump, line, hit } = QH.synth.kit;

  /* ---------- tools ---------- */

  // Twenty strings on a balcony and a whole street of icicles count upwards until
  // only bats can hear them. What is above `top` comes down by octaves: that still
  // fits the chord, and is kinder to small ears.
  const note = (e, m, top) => {
    let p = e.m === undefined ? m : e.m;
    while (p > top) p -= 12;
    return p;
  };
  const which = (e, n) => Math.abs(Math.round(e.m || 0)) % n;
  const kind = (e, list) => list[which(e, list.length)];

  // Ears are lazy at the bottom, and tablets are worse: a row of notes only sounds
  // even if every so many semitones up it is made half as big.
  const lean = (up, half) => 0.92 * Math.pow(0.5, Math.max(0, up) / half);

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
    l: [350, 1100, 2750, 3500, 0.25],
    r: [350, 1150, 1650, 3000, 0.1],
    w: [290, 640, 2200, 3200],
    j: [270, 2150, 3000, 3700],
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
  // that moves. `size`: 1 is a man, 1.3 a child, 2 a mouse. `voice`, `breath`,
  // `tune` and `mouth` are paths; `shake` stirs the voice (and lets the breath
  // through whenever it closes it).
  // Above the four that move there are three that don't, or it sounds like a scarf.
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
      rough = o.rough || 0,
      wide = (o.bw || 1) * Math.sqrt(size),
      vib = o.vib || [5.5, 0, 0],
      dark = 1 - Math.exp((-TAU * (o.tilt || 4000)) / sr);
    const voice = path(o.voice),
      breath = path(o.breath === undefined ? 0.04 : o.breath),
      tune = path(o.tune),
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
        s = o.shake ? o.shake(t) : 1;
      drift += (r() * 2 - 1 - drift) * 0.04;
      vph += (TAU * vib[0] * K) / sr;
      const bend = vib[1] * Math.sin(vph) * clamp((t - vib[2]) / 0.2, 0, 1) + (o.wander === undefined ? 45 : o.wander) * drift,
        f0 = mtof(tune(t) + bend / 100),
        inc1 = f0 / sr,
        inc0 = inc || inc1,
        v1 = voice(t) * s * (1 - 0.4 * F[4]),
        b1 = breath(t) * (o.shake ? 1.5 - s : 1) * 0.5 + 1e-7;
      for (let k = 0; k < TUBES; k++) {
        const f = (k < 4 ? F[k] : ABOVE[k - 4]) * size,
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
          amp = 1 + rough * (0.7 * alt + 0.6 * (r() - 0.5));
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

  /* ---------- things that play along ---------- */

  // The bell of the small church on the hill. Every partial is two partials that
  // disagree by less than a hertz, because nobody has ever cast a round bell.
  SOUNDS.bell = (sr, e) => {
    const m = note(e, 51),
      f = mtof(m),
      s = Math.pow(2, (51 - m) / 36),
      r = rng(m * 11 + 2),
      out = buf(sr, 4.1),
      modes = [];
    for (const [ratio, a, tau] of [
      [0.503, 0.5, 1.5], [1, 0.75, 1.25], [1.19, 0.42, 1], [1.5, 0.14, 0.7], [2.003, 1, 0.85], [2.51, 0.2, 0.4], [2.67, 0.12, 0.36],
      [3.01, 0.42, 0.45], [4.1, 0.24, 0.28], [5.3, 0.12, 0.17], [6.6, 0.06, 0.1]
    ]) {
      const off = 0.15 + 0.3 * r();
      modes.push([f * ratio - off, a * 0.62, tau * s], [f * ratio + off, a * 0.38, tau * s * 1.15]);
    }
    norm(modal(out, sr, modes, 0.003), 1);
    burst(out, sr, { type: 'lp', f: 1300, q: 0.7, tau: 0.014, att: 0.003, gain: 0.22, seed: m });
    return done(out, sr, lean(m - 44, 15), 1.1);
  };

  // Rosewood over a tube, and a ball of wool on a stick.
  SOUNDS.marimba = (sr, e) => {
    const m = note(e, 63, 96),
      f = mtof(m),
      s = Math.pow(2, (63 - m) / 18),
      out = buf(sr, 0.9);
    modal(out, sr, [[f, 1, clamp(0.21 * s, 0.07, 0.3)], [f * 3.95, 0.2, clamp(0.05 * s, 0.015, 0.09)], [f * 9.3, 0.06, 0.014]], 0.0014);
    burst(out, sr, { type: 'lp', f: 700 + f * 0.6, q: 0.7, tau: 0.007, att: 0.0015, gain: 0.3, seed: m });
    return done(out, sr, lean(m - 50, 26), 0.25);
  };

  // One puff on a pan flute. The pipe is shut at the bottom, so it is mostly
  // odd overtones; the first thing out of it is always "ff".
  SOUNDS.pan = (sr, e) => {
    const m = note(e, 70, 96),
      out = buf(sr, 0.6),
      low = clamp((74 - m) / 24, 0, 1);
    blow(out, sr, {
      d: 0.6,
      seed: m,
      tune: [[0, m - 0.7], [0.045, m], [0.4, m], [0.6, m - 0.35]],
      amp: [[0, 0], [0.028, 1], [0.12, 0.75], [0.3, 0.42], [0.46, 0.14], [0.59, 0]],
      tones: [1, 0.05, 0.12 + 0.12 * low, 0.015, 0.03 + 0.05 * low],
      air: [[0, 1], [0.08, 0.6], [0.5, 0.9]],
      q: 6
    });
    gust(out, sr, {
      d: 0.55,
      seed: m + 9,
      q: 0.8,
      lid: 5500,
      f: [[0, 2600], [0.08, 1900], [0.5, 1500]],
      amp: [[0, 0], [0.01, 1.7], [0.05, 0.75], [0.3, 0.42], [0.54, 0]]
    });
    return done(out, sr, lean(m - 50, 54), 0.03);
  };

  // A string pulled in the middle by something soft.
  SOUNDS.harp = (sr, e) => {
    const m = note(e, 63, 103),
      f0 = mtof(m),
      T = 0.75 * Math.pow(2, (55 - m) / 30),
      out = buf(sr, 1.4),
      modes = [];
    for (let n = 1; n <= 16; n++) {
      const f = f0 * n * Math.sqrt(1 + 0.00006 * n * n);
      if (f > 8000) break;
      const a = (Math.abs(Math.sin(Math.PI * n * 0.37)) / Math.pow(n, 0.8)) * Math.exp(-f / (1300 + f0 * 2.4)),
        tau = T / (1 + 0.2 * (n - 1) + f / 5000);
      modes.push([f, a * 0.6, tau * 0.4], [f * 1.0005, a * 0.4, tau]);
    }
    norm(modal(out, sr, modes, 0.0016), 1);
    burst(out, sr, { f: 1500, q: 0.7, tau: 0.005, att: 0.001, gain: 0.12, seed: m });
    modal(out, sr, [[196, 0.07, 0.05], [311, 0.06, 0.04]], 0.002);
    return done(out, sr, lean(m - 44, 42), 0.35);
  };

  // Icicles. Glass bars would do, but these grew here.
  SOUNDS.glock = (sr, e) => {
    const m = note(e, 87, 108),
      f = mtof(m),
      s = Math.pow(2, (87 - m) / 24),
      r = rng(m * 7 + 1),
      out = buf(sr, 1.2);
    modal(
      out,
      sr,
      [[f, 1, 0.3 * s], [f + Math.min(4, f * 0.0024), 0.4, 0.36 * s], [f * 2.756, 0.24, 0.13 * s], [f * 5.404, 0.1, 0.05 * s], [f * 0.5, 0.06, 0.03]],
      0.0006
    );
    burst(out, sr, { type: 'hp', f: 5200, q: 0.8, tau: 0.0022, gain: 0.22, seed: m });
    // a little frost comes off
    for (let i = 0; i < 5; i++) modal(out, sr, [[clamp(f * (4 + 5 * r()), 5000, 11000), 0.035, 0.02 + 0.02 * r()]], 0.001, 0.03 + 0.2 * r());
    return done(out, sr, 0.75, 0.25);
  };

  // Something long and thin that has been bent and let go: a buzz whose pitch and
  // whose vowel both swing until it has calmed down on the note.
  function sproing(sr, m, o) {
    const out = buf(sr, o.d),
      n = out.length,
      K = 16,
      t0 = table(o.name, m, o.wave),
      k = 1 / o.q;
    let ph = 0,
      inc = 0,
      s1 = 0,
      s2 = 0,
      a = 0;
    for (let i = 0; i < n; i += K) {
      const t = i / sr,
        swing = Math.sin(TAU * (o.rate[0] * t + o.rate[1] * t * t)) * Math.exp(-t / o.calm),
        inc1 = (mtof(m + o.bend * swing + o.jump * Math.exp(-t / 0.022)) * SIZE) / sr,
        inc0 = inc || inc1,
        fc = o.vowel[0] * Math.pow(2, o.vowel[1] * swing - o.vowel[2] * Math.exp(-t / 0.05)),
        g = Math.tan((Math.PI * Math.min(fc, sr * 0.4)) / sr),
        h = 1 / (1 + g * (g + k)),
        a1 = Math.min(1, (t + K / sr) / 0.003) * Math.exp(-t / o.tau) * (1 + 0.3 * swing);
      for (let j = 0; j < K && i + j < n; j++) {
        const u = j / K;
        ph += inc0 + (inc1 - inc0) * u;
        if (ph >= SIZE) ph -= SIZE;
        const q = ph | 0,
          x = t0[q] + (t0[q + 1] - t0[q]) * (ph - q),
          bp = h * (s1 + g * (x - s2)),
          lp = s2 + g * bp;
        s1 = 2 * bp - s1;
        s2 = 2 * lp - s2;
        out[i + j] = (bp * k * o.mix + lp * o.low + x * o.dry) * (a + (a1 - a) * u);
      }
      inc = inc1;
      a = a1;
    }
    return out;
  }

  // The aerial on the roof. It gets two channels and one note.
  SOUNDS.twang = (sr, e) => {
    const m = note(e, 51),
      f = mtof(m),
      out = sproing(sr, m, {
        name: 'fx-rod',
        wave: (q, n) => Math.pow(n, -0.45) * Math.exp(-q / 3200),
        d: 0.9,
        rate: [8, 5],
        calm: 0.2,
        bend: 1.5,
        jump: 1.5,
        vowel: [950, 1.1, 0.8],
        q: 3,
        mix: 1.3,
        low: 0.15,
        dry: 0.2,
        tau: 0.27
      });
    modal(out, sr, [[f * 6.27, 0.07, 0.07], [f * 17.55, 0.03, 0.03], [2489, 0.03, 0.05]], 0.0006);
    return done(out, sr, lean(m - 40, 34), 0.12);
  };

  // "La." A child who has been told to stand up straight for this.
  SOUNDS.la = (sr, e) => {
    const m = note(e, 67, 87),
      out = throat(sr, 0.8, {
        size: 1.28,
        seed: m * 3 + 1,
        oq: 0.66,
        tilt: 3200,
        bw: 1.15,
        mouth: [[0, 'l'], [0.05, 'l'], [0.12, 'a'], [0.55, 'a'], [0.8, 'A']],
        voice: [[0, 0], [0.03, 0.55], [0.06, 0.6], [0.13, 1], [0.45, 0.85], [0.62, 0.55], [0.79, 0]],
        breath: [[0, 0.02], [0.2, 0.06], [0.6, 0.07], [0.8, 0]],
        tune: [[0, m - 0.8], [0.1, m], [0.62, m], [0.8, m - 0.4]],
        vib: [5.6, 16, 0.24],
        wander: 22
      });
    return done(out, sr, 0.75, 0.03);
  };

  // A low horn with its mouth full of cake.
  SOUNDS.toot = (sr, e) => {
    const m = note(e, 46);
    return done(
      line(sr, 0.45, [{ t: 0, d: 0.32, m, v: 0.9 }], {
        dark: (q) => table('fx-td', q, (f) => (0.5 + hump(f, 260, 160)) * Math.exp(-f / 420)),
        bright: (q) => table('fx-tb', q, (f) => (0.4 + 1.3 * hump(f, 430, 190) + 0.4 * hump(f, 900, 260)) * Math.exp(-f / 1000)),
        vib: [7, 12, 0.12],
        glide: 0.016,
        att: 0.014,
        rel: 0.035,
        scoop: 3,
        wander: 5,
        flutter: 0.1,
        seed: m,
        air: [700, 0.7, 0.03],
        contour: (p) => -2.2 * Math.pow(clamp((p - 0.86) / 0.5, 0, 1), 1.2),
        open: (p) => 0.35 + 0.6 * Math.sin(Math.PI * clamp(p * 1.15, 0, 1)),
        shape: (p) => 0.8 + 0.2 * Math.sin(Math.PI * clamp(p, 0, 1))
      }),
      sr,
      lean(m - 36, 34),
      0.03
    );
  };

  // The one who lives in the cellar has a lovely voice, and mostly says "mm-wah".
  SOUNDS.hum = (sr, e) => {
    const m = note(e, 46),
      out = throat(sr, 0.8, {
        size: 0.84,
        seed: m * 5 + 2,
        oq: 0.6,
        rough: 0.1,
        tilt: 2600,
        mouth: [[0, 'm'], [0.2, 'm'], [0.27, 'w'], [0.4, 'a'], [0.6, 'a'], [0.8, '@']],
        voice: [[0, 0], [0.03, 1], [0.2, 1], [0.27, 0.7], [0.38, 1], [0.6, 0.75], [0.79, 0]],
        breath: 0.03,
        tune: [[0, m - 1.2], [0.07, m], [0.2, m], [0.27, m - 0.7], [0.36, m], [0.66, m], [0.8, m - 1]],
        vib: [5, 22, 0.34],
        wander: 20
      });
    return done(out, sr, lean(m - 38, 50), 0.03);
  };

  /* ---------- animals ---------- */

  // The owl. Nearly a sine; the rest is feathers.
  const HOOTS = [
    // hoo-hoo, both in B flat
    {
      d: 0.95,
      tune: [[0, 68], [0.07, 70], [0.2, 70], [0.27, 69], [0.36, 68.4], [0.45, 70], [0.75, 70], [0.93, 68.6]],
      amp: [[0, 0], [0.055, 0.8], [0.18, 0.7], [0.27, 0], [0.34, 0], [0.42, 1], [0.62, 0.8], [0.92, 0]]
    },
    // hoo
    {
      d: 0.6,
      tune: [[0, 65.5], [0.08, 67], [0.4, 67], [0.6, 65.5]],
      amp: [[0, 0], [0.07, 1], [0.3, 0.8], [0.58, 0]]
    },
    // hoo-oo-ooo? It would like to know.
    {
      d: 1.2,
      tune: [[0, 68.5], [0.09, 70], [0.32, 70], [0.55, 67], [0.7, 67], [1, 74], [1.18, 75.6]],
      amp: [[0, 0], [0.08, 0.8], [0.3, 0.75], [0.52, 0.5], [0.85, 1], [1.05, 0.7], [1.18, 0]]
    }
  ];
  SOUNDS.hoot = (sr, e) => {
    const h = kind(e, HOOTS),
      out = buf(sr, h.d);
    blow(out, sr, { ...h, seed: 11, tones: [1, 0.09, 0.035, 0.008], air: 0.22, q: 5, vib: [9, 14] });
    return done(out, sr, 0.75, 0.02);
  };

  // The pigeon: a roll, a hill, and a slope back home.
  SOUNDS.coo = (sr) => {
    const out = buf(sr, 1.05),
      roll = path([[0, 0.85], [0.26, 0.85], [0.32, 0.1], [0.66, 0.1], [0.7, 0.45], [0.86, 0.1]]),
      amp = path([[0, 0], [0.05, 0.7], [0.26, 0.8], [0.31, 0.12], [0.39, 1], [0.58, 0.8], [0.65, 0.12], [0.73, 0.95], [0.85, 0.7], [1.03, 0]]);
    blow(out, sr, {
      d: 1.04,
      seed: 5,
      tune: [[0, 62.4], [0.26, 64.5], [0.4, 70], [0.56, 70.3], [0.66, 67], [0.76, 67.6], [1.03, 63]],
      amp: (t) => {
        const k = Math.pow(0.5 - 0.5 * Math.cos(TAU * 25 * t), 0.8);
        return amp(t) * (1 - roll(t) * k);
      },
      tones: [1, 0.14, 0.06, 0.02],
      air: 0.16,
      q: 4
    });
    return done(out, sr, 0.75, 0.02);
  };

  // Small birds. [when, how long, from, to] in MIDI pitches.
  const TWEETS = [
    [[0, 0.085, 98, 104], [0.13, 0.11, 99, 106]],
    [
      [0, 0.045, 104, 101], [0.052, 0.045, 104, 101], [0.104, 0.045, 104, 101], [0.156, 0.045, 104, 101], [0.208, 0.045, 104, 101],
      [0.27, 0.12, 99, 106]
    ],
    [[0, 0.1, 106, 105.6], [0.125, 0.13, 101, 100], [0.3, 0.1, 106, 105.6], [0.425, 0.14, 101, 99]],
    [[0, 0.055, 107, 97], [0.2, 0.055, 107, 97], [0.285, 0.06, 108, 97]],
    [[0, 0.055, 108, 107], [0.075, 0.055, 106, 105], [0.15, 0.055, 103, 102], [0.225, 0.055, 101, 100], [0.305, 0.15, 99, 102.5]],
    [[0, 0.19, 99, 99.6], [0.215, 0.17, 98, 108]]
  ];
  SOUNDS.tweet = (sr, e) => {
    const list = kind(e, TWEETS),
      [at, d] = list[list.length - 1],
      out = buf(sr, at + d + 0.03);
    list.forEach(([t, len, a, b], i) =>
      blow(out, sr, {
        at: t,
        d: len,
        seed: i + 3,
        tune: [[0, a], [len, b]],
        amp: (s) => Math.pow(Math.sin(Math.PI * clamp(s / len, 0, 1)), 1.2) * (0.8 + 0.2 * (i % 2)),
        tones: [1, 0.05],
        air: 0.05,
        vib: len > 0.16 ? [24, 26] : [0, 0]
      })
    );
    return done(out, sr, 0.6, 0.01);
  };

  // Eek. A mouse, or a bath duck, or a chair: whoever is asked.
  const SQUEAKS = [
    [[0, 0.15, [83, 90.5, 89, 84]]], [[0, 0.1, [84, 89, 86]], [0.14, 0.14, [86, 92, 87]]], [[0, 0.3, [82, 84, 83, 85, 91]]],
    [[0, 0.07, [87, 89]], [0.105, 0.07, [87, 89]], [0.215, 0.15, [86, 91, 95]]]
  ];
  SOUNDS.squeak = (sr, e) => {
    const list = kind(e, SQUEAKS),
      [at, d] = list[list.length - 1],
      out = buf(sr, at + d + 0.03);
    list.forEach(([t, len, p], i) =>
      blow(out, sr, {
        at: t,
        d: len,
        seed: i + 8,
        tune: p.map((m, k) => [(len * k) / (p.length - 1), m]),
        amp: [[0, 0], [Math.min(0.018, len * 0.25), 1], [len * 0.6, 0.75], [len, 0]],
        tones: [1, 0.42, 0.3, 0.1, 0.04],
        air: 0.12,
        vib: [31, 22]
      })
    );
    return done(out, sr, 0.6, 0.012);
  };

  // In, and out again. Twenty-five small doors a second.
  SOUNDS.purr = (sr) => {
    const d = 1.5,
      out = buf(sr, d),
      rate = [[0, 27], [0.7, 28], [0.76, 23], [1.5, 22]],
      amp = (g) => [[0, 0], [0.012, 0.55 * g], [0.12, 0.7 * g], [0.55, 0.7 * g], [0.72, 0.12 * g], [0.9, g], [1.2, 0.9 * g], [1.49, 0]];
    gust(out, sr, { d, f: 230, q: 1, low: 0.7, amp: amp(1), chop: rate, sharp: 3.2, seed: 4 });
    gust(out, sr, { d, f: 560, q: 1.8, low: 0.75, amp: amp(0.6), chop: rate, sharp: 4, seed: 5 });
    // and a chest to do it in
    const beat = path(rate),
      swell = path(amp(1)),
      hits = [];
    for (let t = 0.002; t < d - 0.03; t += 1 / beat(t)) hits.push([t, swell(t)]);
    ring(out, sr, [[117, 0.22, 0.012], [233, 0.42, 0.009], [392, 0.42, 0.006], [690, 0.3, 0.004]], hits);
    return done(out, sr, 0.7, 0.03);
  };

  // A small long dog, who thinks he is a big one.
  const yap = (sr, k, seed) =>
    throat(sr, 0.17, {
      size: 1.42,
      seed,
      oq: 0.55,
      rough: 0.16,
      jit: 0.02,
      tilt: 5000,
      bw: 1.2,
      mouth: [[0, 'I'], [0.035, 'E'], [0.09, 'A'], [0.16, 'u']],
      voice: [[0, 0], [0.008, 1], [0.06, 0.8], [0.15, 0]],
      breath: [[0, 0.3], [0.05, 0.22], [0.16, 0]],
      tune: [[0, 66 + k], [0.035, 74 + k], [0.08, 72 + k], [0.16, 62 + k]]
    });
  SOUNDS.yip = (sr, e) => {
    const n = which(e, 3),
      out = buf(sr, [0.18, 0.4, 0.52][n]);
    if (n === 2)
      // Hm? Hmm? Yip!
      lay(
        out,
        throat(sr, 0.33, {
          size: 1.42,
          seed: 9,
          tilt: 1800,
          mouth: [[0, 'm'], [0.2, 'n'], [0.32, 'I']],
          voice: [[0, 0], [0.05, 0.8], [0.13, 0.35], [0.2, 0.9], [0.32, 0]],
          breath: 0.05,
          tune: [[0, 67], [0.09, 72], [0.14, 68], [0.32, 79]]
        }),
        0.8
      );
    lay(out, yap(sr, n === 1 ? -1 : 0, 4 + n), 1, n === 2 ? 0.34 * sr : 0);
    if (n === 1) lay(out, yap(sr, 2, 7), 1.05, 0.215 * sr);
    return done(out, sr, 0.8, 0.015);
  };

  // Half a whinny, and then it finds itself funny.
  SOUNDS.neigh = (sr, e) => {
    const b = which(e, 2),
      d = b ? 1.05 : 1.25,
      depth = path([[0, 0.15], [0.25, 0.45], [0.55, 0.93], [d, 0.93]]);
    let ph = 0,
      was = 0;
    const shake = (t) => {
      ph += (t - was) * (b ? 9.5 : 11.5 - 2.5 * t);
      was = t;
      return 1 - depth(t) * Math.pow(0.5 - 0.5 * Math.cos(TAU * ph), 0.7);
    };
    const tune = path(
      b
        ? [[0, 70], [0.1, 79], [0.3, 75], [0.5, 78], [0.8, 70], [d, 63]]
        : [[0, 72], [0.12, 82], [0.35, 79], [0.7, 72], [1, 65], [d, 58]]
    );
    const out = throat(sr, d, {
      size: 1.12,
      seed: 31 + b,
      oq: 0.6,
      rough: 0.08,
      tilt: 4200,
      mouth: [[0, 'i'], [0.2, 'I'], [0.55, 'E'], [0.9, '@'], [d, 'u']],
      voice: [[0, 0], [0.05, 0.7], [0.2, 0.85], [0.6, 1], [d - 0.25, 0.9], [d - 0.06, 0]],
      breath: [[0, 0.05], [0.3, 0.1], [0.7, 0.24], [d - 0.2, 0.2], [d, 0]],
      tune: (t) => tune(t) + 0.9 * Math.sin(TAU * ph),
      shake,
      even: 0.5
    });
    norm(out, 1);
    // brrf, through the lips
    gust(out, sr, {
      at: d - 0.36,
      d: 0.35,
      f: [[0, 700], [0.35, 330]],
      q: 0.9,
      chop: [[0, 26], [0.35, 17]],
      sharp: 3,
      amp: [[0, 0], [0.07, 0.75], [0.2, 0.5], [0.35, 0]],
      seed: 3
    });
    return done(out, sr, b ? 0.75 : 0.68, 0.02);
  };

  // Down in the cellar. It meant to growl and it came out as a question.
  const GROWLS = [
    // wuah?
    {
      d: 0.72,
      mouth: [[0, 'w'], [0.1, 'u'], [0.3, 'a'], [0.55, 'a'], [0.72, 'A']],
      voice: [[0, 0], [0.05, 0.7], [0.26, 1], [0.5, 0.9], [0.7, 0]],
      tune: [[0, 39], [0.25, 41], [0.45, 46], [0.7, 52]]
    },
    // mrr-woh.
    {
      d: 0.85,
      mouth: [[0, 'm'], [0.26, 'm'], [0.36, 'w'], [0.5, 'o'], [0.85, 'u']],
      voice: [[0, 0], [0.05, 0.9], [0.28, 0.9], [0.34, 0.55], [0.46, 1], [0.65, 0.8], [0.84, 0]],
      tune: [[0, 41], [0.25, 43], [0.45, 46], [0.85, 39]],
      roll: [0, 0.3],
      peak: 0.92
    },
    // wuh? wuh?
    {
      d: 0.78,
      mouth: [[0, 'w'], [0.06, 'w'], [0.15, 'A'], [0.26, 'A'], [0.36, 'w'], [0.44, 'w'], [0.55, 'a'], [0.78, 'a']],
      voice: [[0, 0], [0.05, 0.7], [0.13, 1], [0.24, 0.7], [0.31, 0], [0.38, 0], [0.43, 0.7], [0.53, 1], [0.64, 0.8], [0.77, 0]],
      tune: [[0, 39], [0.14, 43], [0.28, 46], [0.38, 41], [0.54, 46], [0.77, 53]]
    },
    // hrooo-aah... oh.
    {
      d: 1.1,
      mouth: [[0, 'u'], [0.35, 'o'], [0.6, 'a'], [0.8, 'a'], [1.1, 'o']],
      voice: [[0, 0], [0.05, 0.7], [0.4, 0.9], [0.62, 1], [0.8, 0.8], [1.08, 0]],
      tune: [[0, 36], [0.3, 41], [0.6, 46], [0.8, 44], [1.1, 38]],
      roll: [0, 0.38]
    }
  ];
  SOUNDS.growl = (sr, e) => {
    const g = kind(e, GROWLS),
      [a, b] = g.roll || [0, 0];
    return done(
      throat(sr, g.d, {
        size: 0.8,
        seed: 41,
        oq: 0.56,
        rough: 0.32,
        jit: 0.025,
        tilt: 3000,
        even: 0.35,
        breath: 0.09,
        mouth: g.mouth,
        voice: g.voice,
        tune: g.tune,
        shake: (t) => (t > a && t < b ? 1 - 0.55 * Math.pow(Math.sin(Math.PI * 21 * t), 2) : 1)
      }),
      sr,
      g.peak || 0.68,
      0.02
    );
  };

  // Wings: something small leaving in a hurry, something big leaving in its own time.
  SOUNDS.flap = (sr, e) => {
    const big = which(e, 2),
      out = buf(sr, big ? 0.85 : 0.6),
      n = big ? 4 : 8,
      r = rng(52 + big);
    for (let i = 0; i < n; i++) {
      const at = big ? 0.2 * i : 0.066 * i + 0.004 * r(),
        g = big ? 1 - 0.14 * i : (1 - 0.095 * i) * (0.85 + 0.3 * r()),
        d = big ? 0.19 : 0.085;
      // down
      gust(out, sr, {
        at,
        d,
        f: [[0, big ? 260 : 520], [d * 0.35, big ? 620 : 1150], [d, big ? 240 : 420]],
        q: 0.8,
        low: 0.85,
        amp: [[0, 0], [d * 0.3, g], [d * 0.55, g * 0.35], [d, 0]],
        seed: 60 + i
      });
      // and the feathers
      burst(out, sr, { at: at + d * 0.25, f: big ? 2300 : 3600, q: 0.8, att: 0.012, tau: big ? 0.022 : 0.01, gain: 0.1 * g, seed: 80 + i });
    }
    return done(out, sr, 0.7, 0.03);
  };

  // Two halves of a coconut: clip, clop.
  SOUNDS.hoof = (sr, e) => {
    const b = which(e, 2),
      f = mtof(b ? 75 : 82),
      out = buf(sr, 0.2);
    modal(out, sr, [[f, 1, 0.02], [f * 1.62, 0.35, 0.011], [f * 2.7, 0.22, 0.006], [f * 0.52, 0.35, 0.017], [b ? 170 : 208, 0.4, 0.024]], 0.0004);
    burst(out, sr, { f: b ? 1500 : 1900, q: 0.8, tau: 0.003, att: 0.0006, gain: 0.5, seed: 14 + b });
    return done(out, sr, b ? 0.85 : 0.68, 0.02);
  };

  // The squirrel is cross, or the squirrel is counting nuts.
  SOUNDS.chirp = (sr, e) => {
    const b = which(e, 2),
      out = buf(sr, b ? 0.62 : 0.44),
      n = b ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const at = b ? 0.047 * i : [0, 0.1, 0.19, 0.3][i],
        g = b ? 0.55 + 0.05 * i : 1 - 0.07 * i;
      blow(out, sr, {
        at,
        d: b ? 0.04 : 0.06,
        seed: 20 + i,
        tune: [[0, 101 + (i % 2)], [b ? 0.04 : 0.05, 87]],
        amp: [[0, 0], [0.005, g], [0.018, g * 0.5], [b ? 0.038 : 0.058, 0]],
        tones: [1, 0.35, 0.12],
        air: 0.3,
        q: 2
      });
      burst(out, sr, { at, f: 2400, q: 0.9, tau: 0.006, att: 0.002, gain: 0.5 * g, seed: 30 + i });
    }
    if (b)
      blow(out, sr, {
        at: 0.42,
        d: 0.17,
        seed: 40,
        tune: [[0, 91], [0.05, 94], [0.17, 102]],
        amp: [[0, 0], [0.02, 0.8], [0.1, 0.7], [0.17, 0]],
        tones: [1, 0.3, 0.1],
        air: 0.1
      });
    return done(out, sr, b ? 0.5 : 0.74, 0.012);
  };

  /* ---------- talking ---------- */

  // What a consonant does: the shape of the mouth, how long it stays there, how
  // long it takes to leave, how much voice and how much breath, and the noise it
  // makes on the way out [frequency, q, decay, loudness, (attack: a hiss)].
  const LIPS = {
    '': [null, 0, 0.03, 0.35, 0],
    m: ['m', 0.055, 0.04, 0.9, 0],
    n: ['n', 0.05, 0.04, 0.9, 0],
    l: ['l', 0.04, 0.05, 0.75, 0],
    r: ['r', 0.045, 0.06, 0.75, 0],
    R: ['r', 0.1, 0.045, 0.95, 0.05],
    w: ['w', 0.035, 0.065, 0.75, 0],
    j: ['j', 0.03, 0.065, 0.75, 0],
    b: ['b', 0.04, 0.035, 0.25, 0, [800, 0.8, 0.005, 0.25]],
    d: ['d', 0.035, 0.04, 0.25, 0, [3000, 1, 0.005, 0.18]],
    g: ['g', 0.04, 0.045, 0.25, 0, [1700, 1.2, 0.007, 0.2]],
    p: ['b', 0.05, 0.03, 0, 0.35, [900, 0.8, 0.007, 0.35]],
    t: ['d', 0.05, 0.035, 0, 0.3, [3600, 1, 0.009, 0.3]],
    k: ['g', 0.05, 0.045, 0, 0.3, [1800, 1.2, 0.011, 0.32]],
    h: [null, 0.06, 0.03, 0, 0.4],
    f: ['b', 0.07, 0.035, 0, 0.06, [2200, 0.6, 0.02, 0.09, 0.045]]
  };

  // Talk in syllables: [consonant, vowels, seconds, pitches, how loud]. A syllable
  // without vowels is a pause.
  function babble(sr, words, o) {
    const mouth = [],
      voice = [[0, 0]],
      breath = [[0, 0]],
      tune = [],
      bits = [],
      rolls = [],
      air = o.air || 0.04,
      root2 = Math.sqrt(o.size || 1);
    let t = 0.006;
    words.forEach(([c, vowels, d, pitch, loud = 1], i) => {
      const end = t + d;
      if (!vowels) {
        t = end;
        return;
      }
      const [shape, hold, move, hums, puff, bit] = LIPS[c],
        quick = Math.min(1, d / 0.16),
        on = t + (i || hums ? hold * quick : puff && shape ? 0.004 : hold * 0.5),
        open = on + move * quick,
        after = words[i + 1],
        stop = !after || !after[1] || o.clipped,
        each = (end - open) / vowels.length;
      mouth.push([t, shape || vowels[0]], [on, shape || vowels[0]]);
      for (let k = 0; k < vowels.length; k++) mouth.push([open + each * k, vowels[k]], [open + each * (k + 0.55), vowels[k]]);
      voice.push([t, hums * loud * (i ? 1 : 0.6)], [on, hums * loud], [on + 0.02, loud], [on + (end - on) * 0.55, loud * 0.9]);
      if (!after) voice.push([end + 0.045, 0]);
      else if (stop) voice.push([end - 0.012, 0]);
      else voice.push([end - 0.028, loud * 0.6]);
      breath.push([t, puff && shape ? 0 : air + puff], [on, air + puff], [open + 0.012, air], [end - 0.02, air]);
      pitch.forEach((m, k) => tune.push([on + ((end - on) * k) / Math.max(1, pitch.length - 1), m]));
      if (bit) bits.push([bit[4] ? t : on, bit, loud]);
      if (c === 'R') rolls.push([t, on + 0.02]);
      t = end;
    });
    breath.push([t + 0.04, 0]);
    const out = norm(
      throat(sr, t + 0.05, {
        even: 0.45,
        ...o,
        mouth,
        voice,
        breath,
        tune,
        shake: rolls.length ? (s) => (rolls.some(([a, b]) => s > a && s < b) ? 1 - 0.8 * Math.pow(Math.sin(Math.PI * 27 * s), 2) : 1) : null
      }),
      1
    );
    bits.forEach(([at, [f, q, tau, gain, att], loud], i) =>
      burst(out, sr, { at, f: f * root2, q, tau, att: att || 0.001, gain: gain * loud, seed: 100 + i })
    );
    return out;
  }

  // On Christmas Eve they can. Nobody has ever caught a word of it.
  const TALK = [
    // a cat, pleased with herself
    {
      size: 1.5, tilt: 2400, oq: 0.7, air: 0.09, wander: 40, bw: 1.2,
      words: [['m', 'iau', 0.34, [63, 69, 67]], ['n', 'a', 0.17, [65, 63]], ['r', 'au', 0.27, [67, 70, 65]], ['m', 'ia', 0.32, [63, 62, 58]]]
    },
    // a cat, who has seen that you have cheese
    {
      size: 1.55, tilt: 2400, oq: 0.7, air: 0.1, wander: 40, bw: 1.2,
      words: [
        ['m', 'i', 0.16, [70, 72]], ['j', 'au', 0.3, [72, 74, 67]], ['', '', 0.05],
        ['n', 'I', 0.14, [65, 67]], ['w', 'aui', 0.45, [67, 65, 70, 77]]
      ]
    },
    // a dog, who would never lie to you
    {
      size: 1.08, tilt: 3400, oq: 0.55, rough: 0.16, air: 0.07, jit: 0.015,
      words: [
        ['w', 'o', 0.17, [53, 55]], ['r', 'a', 0.16, [55, 53]], ['', '', 0.05],
        ['w', 'au', 0.28, [58, 60, 56], 1.1], ['r', 'a', 0.17, [55, 54]], ['w', 'o', 0.24, [53, 51, 48]]
      ]
    },
    // a mouse, with a great deal to report
    {
      size: 1.9, tilt: 6000, oq: 0.66, air: 0.06, wander: 60, bw: 1.3,
      words: [
        ['p', 'i', 0.115, [82, 84]], ['t', 'i', 0.1, [84, 84]], ['m', 'I', 0.105, [82, 80]], ['t', 'i', 0.105, [84, 86]], ['', '', 0.04],
        ['w', 'i', 0.13, [87, 84]], ['t', 'e', 0.1, [82, 82]], ['p', 'i', 0.1, [84, 84]], ['t', 'I', 0.1, [82, 82]], ['m', 'i', 0.17, [84, 91]]
      ]
    },
    // an owl. It has thought about this.
    {
      size: 1.02, tilt: 1700, oq: 0.72, air: 0.12, wander: 25, vib: [5, 14, 0.1],
      words: [
        ['h', 'u', 0.3, [60, 63, 61]], ['', '', 0.07],
        ['w', 'uo', 0.33, [58, 63, 60]], ['h', 'o', 0.15, [58, 58], 0.8], ['m', 'um', 0.36, [57, 56, 55]]
      ]
    },
    // a hedgehog, mostly into its own scarf
    {
      size: 1.35, tilt: 1100, oq: 0.68, air: 0.1, wander: 50, bw: 1.3,
      words: [
        ['m', '@', 0.13, [58, 57]], ['b', 'u', 0.12, [57, 58]], ['m', '@m', 0.17, [58, 57]], ['n', 'u', 0.11, [57, 56]], ['b', '@', 0.12, [56, 58]],
        ['m', 'um', 0.21, [60, 56]], ['f', '@m', 0.24, [55, 53, 51]]
      ]
    },
    // a rabbit, who has to be somewhere else
    {
      size: 1.62, tilt: 5000, oq: 0.68, air: 0.09, wander: 40, bw: 1.2,
      words: [
        ['t', 'e', 0.09, [74, 75]], ['p', 'a', 0.085, [75, 75]], ['t', 'i', 0.085, [77, 77]], ['f', 'e', 0.11, [75, 74]],
        ['n', 'e', 0.085, [72, 72]], ['t', 'a', 0.085, [74, 74]], ['k', 'i', 0.09, [75, 75]], ['p', 'a', 0.085, [77, 77]],
        ['t', 'e', 0.085, [79, 79]], ['t', 'i', 0.09, [77, 77]], ['n', 'a', 0.15, [75, 70]]
      ]
    },
    // a penguin: ladies and gentlemen
    {
      size: 1.18, tilt: 4500, oq: 0.46, air: 0.03, wander: 15, bw: 0.85, clipped: true, nasal: 7,
      words: [
        ['k', 'e', 0.17, [63, 63]], ['d', 'e', 0.16, [63, 63]], ['k', 'a', 0.18, [65, 64]],
        ['m', 'e', 0.17, [67, 65]], ['t', 'o', 0.16, [63, 62]], ['R', 'e', 0.31, [62, 60, 58]]
      ]
    },
    // a pigeon. Well!
    {
      size: 1.3, tilt: 1900, oq: 0.64, air: 0.08, wander: 30,
      words: [
        ['R', 'u', 0.25, [65, 68]], ['k', 'u', 0.14, [67, 72]], ['', '', 0.05],
        ['R', 'uo', 0.3, [68, 75, 67], 1.1], ['g', 'u', 0.13, [65, 65]], ['h', '@m', 0.26, [67, 63, 58], 0.9]
      ]
    }
  ];
  SOUNDS.talk = (sr, e) => {
    const who = kind(e, TALK),
      out = babble(sr, who.words, { ...who, seed: 200 + which(e, 9) });
    if (who.nasal) {
      const honk = biquad('pk', sr, 1050, 1.6, who.nasal);
      for (let i = 0; i < out.length; i++) out[i] = honk(out[i]);
    }
    return done(out, sr, 0.75, 0.02);
  };

  /* ---------- people ---------- */

  // A "ha" is a short voice with a longer breath in front of it.
  // [vowel, when, how long, pitch, how loud]
  function laugh(sr, d, has, o) {
    const mouth = [],
      voice = [[0, 0]],
      breath = [[0, 0]],
      tune = [];
    for (const [v, at, len, m, g] of has) {
      mouth.push([at - 0.03, v], [at + len, v]);
      voice.push([at - 0.01, 0], [at + 0.016, g], [at + len * 0.55, g * 0.85], [at + len, 0]);
      breath.push([at - 0.035, 0.34 * g], [at + 0.004, 0.34 * g], [at + 0.03, 0.07], [at + len * 0.8, 0.08]);
      tune.push([at - 0.01, m + 0.5], [at + len * 0.35, m], [at + len, m - 2]);
    }
    breath.push([d - 0.02, 0]);
    return throat(sr, d, { mouth, voice, breath, tune, even: 0.35, ...o });
  }
  const GIGGLES = [
    // the small one, who can't stop
    [
      0.9,
      { size: 1.36, tilt: 4500, oq: 0.68, seed: 71 },
      [
        ['I', 0.045, 0.075, 75, 0.9], ['i', 0.175, 0.075, 79, 1], ['i', 0.3, 0.075, 77, 1],
        ['I', 0.43, 0.075, 75, 0.9], ['I', 0.57, 0.075, 74, 0.75], ['I', 0.72, 0.09, 70, 0.55]
      ]
    ],
    // the big one, who has started it
    [
      1.02,
      { size: 1.24, tilt: 4200, oq: 0.62, seed: 72 },
      [
        ['e', 0.045, 0.09, 70, 0.8], ['E', 0.2, 0.09, 72, 1], ['E', 0.35, 0.09, 74, 1],
        ['e', 0.5, 0.09, 72, 0.9], ['e', 0.655, 0.09, 67, 0.7], ['i', 0.86, 0.13, 81, 0.4]
      ]
    ],
    // a mother
    [
      0.95,
      { size: 1.15, tilt: 3200, oq: 0.68, seed: 73 },
      [['a', 0.05, 0.1, 65, 0.9], ['a', 0.215, 0.1, 67, 1], ['a', 0.38, 0.1, 65, 0.9], ['A', 0.55, 0.1, 63, 0.75], ['A', 0.73, 0.13, 58, 0.55]]
    ],
    // a father
    [
      1,
      { size: 0.98, tilt: 3000, oq: 0.6, rough: 0.06, seed: 74 },
      [['A', 0.05, 0.11, 51, 0.9], ['A', 0.23, 0.11, 53, 1], ['a', 0.41, 0.11, 51, 1], ['A', 0.59, 0.11, 49, 0.8], ['A', 0.78, 0.15, 46, 0.6]]
    ]
  ];
  SOUNDS.giggle = (sr, e) => {
    const [d, o, has] = kind(e, GIGGLES);
    return done(laugh(sr, d, has, o), sr, 0.75, 0.02);
  };

  // The wrong way round: air in, louder and brighter, and then a full stop.
  SOUNDS.gasp = (sr) =>
    done(
      throat(sr, 0.4, {
        size: 1.24,
        seed: 21,
        tilt: 5000,
        oq: 0.8,
        mouth: [[0, 'u'], [0.12, 'A'], [0.3, 'a']],
        breath: [[0, 0], [0.015, 0.3], [0.1, 0.45], [0.24, 0.95], [0.3, 1], [0.345, 0]],
        voice: [[0, 0], [0.1, 0.05], [0.26, 0.3], [0.33, 0]],
        tune: [[0, 67], [0.32, 77]]
      }),
      sr,
      0.7,
      0.03
    );

  // Number 1 is the moon's. It takes three goes, and there is weather in it.
  SOUNDS.sneeze = (sr, e) => {
    if (which(e, 2) === 0) {
      const out = norm(
        throat(sr, 0.66, {
          size: 1.34,
          seed: 81,
          tilt: 4500,
          mouth: [[0, 'A'], [0.15, 'a'], [0.27, 'I'], [0.36, 'i'], [0.44, 'i'], [0.62, 'u']],
          voice: [[0, 0], [0.03, 0.45], [0.13, 0.6], [0.17, 0], [0.32, 0], [0.36, 1], [0.46, 0.7], [0.6, 0]],
          breath: [[0, 0.05], [0.12, 0.3], [0.18, 0], [0.32, 0.1], [0.4, 0.15], [0.62, 0]],
          tune: [[0, 67], [0.16, 74], [0.33, 79], [0.42, 75], [0.6, 67]],
          even: 0.3
        }),
        0.9
      );
      gust(out, sr, {
        at: 0.265,
        d: 0.13,
        f: [[0, 3400], [0.13, 2700]],
        q: 1.3,
        amp: [[0, 0], [0.012, 0.55], [0.05, 0.4], [0.12, 0]],
        seed: 5
      });
      return done(out, sr, 0.6, 0.03);
    }
    const d = 2.35,
      out = norm(
        throat(sr, d, {
          size: 0.86,
          seed: 82,
          tilt: 3400,
          rough: 0.05,
          mouth: [[0, 'A'], [0.3, 'a'], [0.42, 'A'], [0.72, 'a'], [0.84, 'A'], [1.3, 'E'], [1.52, 'i'], [1.62, 'i'], [1.8, 'u'], [2.3, 'u']],
          voice: [
            [0, 0], [0.05, 0.3], [0.22, 0.45], [0.3, 0], [0.42, 0], [0.48, 0.4], [0.66, 0.6], [0.74, 0], [0.86, 0], [0.93, 0.5], [1.26, 0.85],
            [1.34, 0], [1.56, 0], [1.61, 1], [1.78, 0.8], [2.3, 0]
          ],
          breath: [
            [0, 0.05], [0.22, 0.3], [0.32, 0], [0.42, 0.05], [0.66, 0.35], [0.76, 0], [0.86, 0.05], [1.25, 0.45], [1.36, 0], [1.55, 0], [1.62, 0.25],
            [1.95, 0.2], [2.3, 0]
          ],
          tune: [[0, 48], [0.28, 53], [0.42, 51], [0.72, 58], [0.86, 55], [1.3, 67], [1.56, 65], [1.68, 63], [1.9, 51], [2.3, 41]],
          even: 0.3
        }),
        0.9
      );
    // tsh
    gust(out, sr, {
      at: 1.47,
      d: 0.2,
      f: [[0, 2700], [0.2, 1700]],
      q: 1.1,
      amp: [[0, 0], [0.03, 0.5], [0.1, 0.4], [0.2, 0]],
      seed: 6
    });
    // and everything that was not tied down
    gust(out, sr, {
      at: 1.55,
      d: 0.8,
      f: [[0, 1100], [0.15, 900], [0.8, 260]],
      q: 0.8,
      low: 0.7,
      amp: [[0, 0], [0.07, 1.5], [0.3, 0.85], [0.79, 0]],
      seed: 7
    });
    return done(out, sr, 0.95, 0.05);
  };

  // A snore for the stage: up like a saw, down like a kettle. Next door somebody
  // smaller does it too, and lets it out through the lips.
  const SNORES = [
    { up: [[0, 27], [0.35, 33], [0.62, 39]], nose: [260, 620, 1450] },
    { up: [[0, 35], [0.3, 40], [0.62, 46]], nose: [380, 880, 1950] }
  ];
  SOUNDS.snooze = (sr, e) => {
    const { up, nose } = kind(e, SNORES),
      out = buf(sr, 1.42),
      r = rng(33),
      f0 = path(up),
      env = path([[0, 0], [0.01, 0.4], [0.5, 1], [0.64, 0]]),
      a = biquad('bp', sr, nose[0], 1.5),
      b = biquad('bp', sr, nose[1], 2.4),
      c = biquad('bp', sr, nose[2], 3);
    let ph = 0.9,
      since = 0,
      jit = 1,
      f = 0,
      g = 0;
    for (let i = 0; i < sr * 0.7; i++) {
      const t = i / sr;
      if (i % 32 === 0) {
        f = mtof(f0(t)) / sr;
        g = env(t);
      }
      ph += f * jit;
      since += 1 / sr;
      if (ph >= 1) {
        ph -= 1;
        jit = 1 + 0.05 * (r() - 0.5);
        since = 0;
      }
      const x = (1.5 * (Math.exp(-since / 0.004) - 0.6 * Math.exp(-since / 0.0014)) + (r() * 2 - 1) * (0.05 + 0.42 * Math.exp(-since / 0.008))) * g;
      out[i] = 1.4 * a(x) + 1.4 * b(x) + 0.5 * c(x);
    }
    norm(out, 0.85);
    if (which(e, 2)) {
      // p-p-p-pooh
      const flap = { at: 0.76, d: 0.64, chop: [[0, 21], [0.3, 17], [0.62, 10]] },
        pooh = buf(sr, 1.42);
      gust(pooh, sr, { ...flap, f: [[0, 560], [0.6, 400]], q: 2, low: 0.4, sharp: 5, amp: [[0, 0], [0.03, 1], [0.25, 0.8], [0.63, 0]], seed: 35 });
      gust(pooh, sr, { ...flap, f: 1500, q: 1, sharp: 2.5, lid: 3000, amp: [[0, 0], [0.05, 0.09], [0.4, 0.13], [0.63, 0]], seed: 36 });
      lay(out, norm(pooh, 0.62), 1);
      return done(out, sr, 0.8, 0.03);
    }
    // the lips let go
    burst(out, sr, { at: 0.75, type: 'lp', f: 900, q: 0.8, tau: 0.01, att: 0.002, gain: 0.35, seed: 3 });
    blow(out, sr, {
      at: 0.755,
      d: 0.64,
      seed: 34,
      tune: [[0, 80], [0.06, 87], [0.25, 85], [0.62, 75]],
      amp: [[0, 0], [0.05, 0.3], [0.3, 0.26], [0.63, 0]],
      tones: [1, 0.05, 0.02],
      air: 0.5,
      q: 5,
      vib: [6, 18]
    });
    return done(out, sr, 0.8, 0.03);
  };

  SOUNDS.yawn = (sr) =>
    done(
      throat(sr, 1.5, {
        size: 1.2,
        seed: 51,
        oq: 0.72,
        tilt: 2600,
        mouth: [[0, '@'], [0.35, 'a'], [0.8, 'a'], [1.1, 'o'], [1.33, 'u'], [1.44, 'm']],
        voice: [[0, 0], [0.08, 0.25], [0.4, 0.8], [0.75, 0.9], [1.1, 0.6], [1.36, 0.35], [1.48, 0]],
        breath: [[0, 0], [0.05, 0.3], [0.35, 0.28], [0.8, 0.2], [1.1, 0.24], [1.35, 0.1], [1.48, 0]],
        tune: [[0, 63], [0.4, 71], [0.7, 70], [1.15, 62], [1.5, 56]],
        vib: [4.2, 24, 0.3],
        wander: 40,
        even: 0.4
      }),
      sr,
      0.75,
      0.03
    );

  // Pardon.
  SOUNDS.burp = (sr) => {
    const out = norm(
      throat(sr, 0.46, {
        size: 1.02,
        seed: 61,
        oq: 0.5,
        rough: 0.45,
        jit: 0.09,
        wander: 90,
        tilt: 2800,
        breath: 0.1,
        mouth: [[0, 'u'], [0.07, 'o'], [0.2, 'a'], [0.33, 'o'], [0.41, 'b']],
        voice: [[0, 0], [0.015, 0.9], [0.2, 1], [0.33, 0.85], [0.41, 0]],
        tune: [[0, 34], [0.1, 41], [0.24, 46], [0.41, 39]],
        even: 0.3
      }),
      0.9
    );
    plip(out, sr, { at: 0.41, f: 233, up: 9, tau: 0.012, gain: 0.25 });
    return done(out, sr, 0.8, 0.015);
  };

  // Mm-wah.
  SOUNDS.kiss = (sr) => {
    const out = norm(
      throat(sr, 0.5, {
        size: 1.16,
        seed: 91,
        tilt: 3400,
        mouth: [[0, 'm'], [0.15, 'm'], [0.2, 'w'], [0.28, 'a'], [0.48, 'A']],
        voice: [[0, 0], [0.025, 0.7], [0.12, 0.8], [0.155, 0], [0.195, 0], [0.23, 1], [0.32, 0.75], [0.48, 0]],
        breath: [[0, 0.03], [0.19, 0.05], [0.23, 0.14], [0.45, 0.1], [0.49, 0]],
        tune: [[0, 65], [0.13, 70], [0.2, 72], [0.3, 70], [0.48, 63]],
        even: 0.3
      }),
      0.75
    );
    // the kiss itself: lips that were stuck and no longer are
    blow(out, sr, {
      at: 0.155,
      d: 0.05,
      seed: 92,
      tune: [[0, 87], [0.045, 101]],
      amp: [[0, 0], [0.012, 0.3], [0.03, 0.55], [0.048, 0]],
      tones: [1, 0.25],
      air: 0.15,
      q: 3
    });
    burst(out, sr, { at: 0.198, f: 1500, q: 0.9, tau: 0.007, att: 0.0008, gain: 0.8, seed: 93 });
    return done(out, sr, 0.8, 0.02);
  };

  // Nom. Nom, nom. A bun, and it is still warm.
  SOUNDS.munch = (sr) => {
    const out = babble(sr, [['n', 'om', 0.2, [67, 70]], ['n', 'om', 0.2, [70, 67]], ['n', '@m', 0.3, [67, 65, 63]]], {
        size: 1.36, tilt: 2600, oq: 0.68, air: 0.05, wander: 30, bw: 1.2, seed: 96
      }),
      r = rng(97);
    // teeth, three times, and crumbs
    for (const at of [0.012, 0.212, 0.412]) {
      burst(out, sr, { at, type: 'lp', f: 520, q: 0.8, tau: 0.014, att: 0.003, gain: 0.5, seed: 98 });
      for (let i = 0; i < 7; i++)
        burst(out, sr, {
          at: at + 0.055 * r(), f: 1300 + 1500 * r(), q: 1.6, tau: 0.004 + 0.004 * r(), att: 0.001, gain: 0.16 + 0.2 * r(), seed: 300 + i
        });
    }
    return done(out, sr, 0.75, 0.03);
  };

  // He practises in front of a mirror, which doesn't help.
  SOUNDS.boo = (sr) => {
    const out = norm(
      throat(sr, 1.1, {
        size: 1.12,
        seed: 101,
        oq: 0.76,
        tilt: 1500,
        mouth: [[0, 'b'], [0.035, 'b'], [0.09, 'u'], [0.7, 'u'], [0.95, 'o'], [1.1, 'u']],
        voice: [[0, 0], [0.03, 0.25], [0.08, 1], [0.4, 0.8], [0.75, 0.9], [1.08, 0]],
        breath: [[0, 0], [0.05, 0.3], [0.15, 0.16], [0.9, 0.22], [1.08, 0]],
        tune: [[0, 66], [0.1, 70], [0.42, 70], [0.62, 67], [0.9, 75], [1.1, 74]],
        vib: [6.2, 55, 0.12],
        wander: 20,
        even: 0.3
      }),
      0.85
    );
    burst(out, sr, { at: 0.032, type: 'lp', f: 700, q: 0.8, tau: 0.008, att: 0.001, gain: 0.3, seed: 4 });
    // a draught
    gust(out, sr, {
      d: 1.09,
      f: [[0, 500], [0.4, 700], [0.6, 560], [0.95, 1000], [1.09, 800]],
      q: 5,
      amp: [[0, 0], [0.2, 0.22], [0.9, 0.3], [1.08, 0]],
      seed: 5
    });
    return done(out, sr, 0.75, 0.03);
  };

  // Three of them, from a long way down, and the last one has the most jam in it.
  SOUNDS.hoho = (sr) => {
    const out = laugh(sr, 1.32, [['o', 0.055, 0.21, 53, 0.95], ['o', 0.43, 0.21, 51, 1], ['o', 0.81, 0.4, 46, 1]], {
      size: 0.93,
      seed: 111,
      oq: 0.56,
      tilt: 3400,
      rough: 0.05,
      vib: [5.4, 14, 0.8]
    });
    const belly = biquad('pk', sr, 165, 1, 5);
    for (let i = 0; i < out.length; i++) out[i] = belly(out[i]);
    return done(out, sr, 0.8, 0.03);
  };

  // Brrr. And the teeth.
  SOUNDS.brr = (sr) => {
    const lips = (t) => Math.pow(0.5 - 0.5 * Math.cos(TAU * 23 * t), 1.1),
      out = norm(
        throat(sr, 1.02, {
          size: 1.28,
          seed: 121,
          tilt: 3000,
          mouth: [[0, 'b'], [0.06, 'w'], [0.5, 'u'], [0.74, '@']],
          voice: [[0, 0], [0.03, 0.8], [0.3, 1], [0.62, 0.8], [0.76, 0]],
          breath: [[0, 0.05], [0.1, 0.14], [0.6, 0.16], [0.76, 0]],
          tune: (() => {
            const p = path([[0, 65], [0.2, 68], [0.75, 62]]);
            return (t) => p(t) + 1.1 * Math.sin(TAU * 7.6 * t);
          })(),
          shake: (t) => 1 - 0.85 * lips(t),
          even: 0.25
        }),
        0.85
      );
    gust(out, sr, {
      d: 0.75,
      f: 900,
      q: 0.8,
      low: 0.4,
      chop: 23,
      sharp: 4,
      amp: [[0, 0], [0.05, 0.4], [0.6, 0.35], [0.75, 0]],
      seed: 6
    });
    for (let i = 0; i < 5; i++)
      modal(out, sr, [[1480 + 60 * (i % 2), 0.4, 0.005], [2650, 0.25, 0.003], [690, 0.2, 0.008]], 0, 0.765 + 0.047 * i);
    return done(out, sr, 0.75, 0.02);
  };

  /* ---------- what children find funny ---------- */

  // Something soft that flaps while air gets out of it: a row of little pops, each
  // of them ringing in three places, none quite on time.
  // d, tune, amp, nose (the three places), slack (how badly it keeps time), wet
  function flutter(out, sr, o) {
    const r = rng(o.seed),
      f0 = path(o.tune),
      env = path(o.amp),
      s0 = Math.floor((o.at || 0) * sr),
      n = Math.min(out.length - s0, Math.floor(o.d * sr)),
      tubes = o.nose.map((f, i) => biquad('bp', sr, f, 1.6 + i * 0.9));
    let ph = 0.95,
      f = 0,
      g = 0,
      jit = 1,
      amp = 1,
      since = 1;
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        f = mtof(f0(i / sr)) / sr;
        g = env(i / sr);
      }
      ph += f * jit;
      since += 1 / sr;
      if (ph >= 1) {
        ph -= 1;
        jit = 1 + o.slack * (r() * 2 - 1);
        amp = 0.55 + 0.45 * r();
        since = 0;
      }
      const x = amp * g * (1.6 * (Math.exp(-since / 0.0032) - 0.7 * Math.exp(-since / 0.0011)) + (r() * 2 - 1) * o.wet * Math.exp(-since / 0.006));
      out[s0 + i] += tubes[0](x) * 1.3 + tubes[1](x) + tubes[2](x) * 0.55;
    }
    return out;
  }

  // It was the chair. There are three chairs: a kitchen chair, an armchair that
  // has been waiting for this all evening, and a very small stool.
  const CHAIRS = [
    { d: 0.5, tune: [[0, 41], [0.07, 47], [0.28, 45], [0.5, 37]], amp: [[0, 0], [0.012, 1], [0.3, 0.85], [0.42, 0.7], [0.495, 0]], nose: [310, 780, 1700], slack: 0.14, wet: 0.3, seed: 401 },
    {
      d: 1.2,
      tune: [[0, 38], [0.14, 45], [0.36, 40], [0.55, 47], [0.78, 41], [0.96, 49], [1.2, 34]],
      amp: [[0, 0], [0.015, 0.9], [0.3, 0.75], [0.42, 1], [0.7, 0.8], [0.86, 0.55], [0.98, 0.95], [1.19, 0]],
      nose: [280, 700, 1500], slack: 0.17, wet: 0.34, seed: 402
    },
    { d: 0.34, tune: [[0, 63], [0.12, 67], [0.24, 72], [0.34, 79]], amp: [[0, 0], [0.01, 0.8], [0.2, 1], [0.33, 0]], nose: [640, 1450, 2700], slack: 0.07, wet: 0.16, seed: 403 }
  ];
  SOUNDS.prrt = (sr, e) => {
    const c = kind(e, CHAIRS);
    return done(flutter(buf(sr, c.d + 0.05), sr, c), sr, 0.85, 0.02);
  };

  // A balloon that nobody has tied up, three times round the room. The rubber
  // lips sing; the longer it goes on, the less they feel like it.
  SOUNDS.pfft = (sr) => {
    const d = 1.75,
      out = buf(sr, d + 0.06);
    flutter(out, sr, {
      d,
      tune: [[0, 79], [0.12, 86], [0.4, 80], [0.6, 85], [0.85, 76], [1.05, 80], [1.3, 66], [1.5, 60], [1.75, 40]],
      amp: [[0, 0], [0.03, 0.9], [0.3, 0.6], [0.55, 1], [0.8, 0.6], [1.1, 0.95], [1.35, 0.7], [1.55, 0.8], [1.74, 0]],
      nose: [880, 1750, 3000],
      slack: 0.09,
      wet: 0.22,
      seed: 411
    });
    norm(out, 0.8);
    gust(out, sr, {
      d,
      f: [[0, 1500], [0.15, 3200], [0.4, 2100], [0.62, 3300], [0.9, 1900], [1.1, 2600], [1.75, 900]],
      q: 1.1,
      amp: [[0, 0], [0.02, 0.5], [0.35, 0.28], [0.6, 0.5], [0.85, 0.25], [1.1, 0.4], [1.5, 0.25], [1.74, 0]],
      seed: 412
    });
    return done(out, sr, 0.75, 0.03);
  };

  // A hiccup: up, and a door shut on it. Number 1 brings the ceiling down.
  const HICS = [
    [0.22, [[0, 65], [0.05, 74], [0.1, 77]], 0.1, 1.28],
    [0.34, [[0, 58], [0.07, 72], [0.17, 82]], 0.17, 1.12]
  ];
  SOUNDS.hic = (sr, e) => {
    const [d, tune, end, size] = kind(e, HICS),
      out = norm(
        throat(sr, d, {
          size,
          seed: 421,
          tilt: 4300,
          oq: 0.58,
          mouth: [[0, 'I'], [end * 0.4, 'i'], [end, 'I'], [d, '@']],
          voice: [[0, 0], [0.012, 0.35], [end * 0.6, 1], [end - 0.004, 0.9], [end + 0.004, 0]],
          breath: [[0, 0.3], [end * 0.5, 0.18], [end, 0.05], [end + 0.03, 0], [end + 0.06, 0.12], [d - 0.01, 0]],
          tune,
          even: 0.25
        }),
        0.85
      );
    plip(out, sr, { at: end, f: 330, up: 5, tau: 0.012, att: 0.001, gain: 0.4 });
    burst(out, sr, { at: end, type: 'lp', f: 900, q: 0.8, tau: 0.006, att: 0.0008, gain: 0.35, seed: 5 });
    return done(out, sr, 0.8, 0.02);
  };

  // A bicycle pump. Every time there is less room for what is coming.
  SOUNDS.pump = (sr, e) => {
    const k = Math.pow(2, (4 * which(e, 3)) / 12),
      out = buf(sr, 0.4);
    gust(out, sr, {
      d: 0.31,
      f: [[0, 420 * k], [0.24, 1500 * k], [0.31, 1700 * k]],
      q: 1.8,
      low: 0.25,
      amp: [[0, 0], [0.03, 0.35], [0.22, 1], [0.3, 0]],
      seed: 431
    });
    blow(out, sr, {
      d: 0.31,
      seed: 432,
      tune: [[0, 58 + 4 * which(e, 3)], [0.29, 75 + 4 * which(e, 3)]],
      amp: [[0, 0], [0.05, 0.1], [0.25, 0.3], [0.305, 0]],
      tones: [1, 0.3, 0.12],
      air: 0.3,
      q: 5
    });
    modal(out, sr, [[260 * k, 0.6, 0.02], [610 * k, 0.3, 0.012]], 0.001, 0.305);
    plip(out, sr, { at: 0.31, f: 440 * k, up: 6, tau: 0.018, att: 0.001, gain: 0.5 });
    return done(out, sr, 0.75, 0.02);
  };

  // Very small feet, in a hurry.
  SOUNDS.patter = (sr) => {
    const out = buf(sr, 0.98),
      r = rng(441),
      n = 15;
    for (let i = 0; i < n; i++) {
      const at = 0.004 + (0.9 * i) / n + 0.006 * r(),
        g = (0.55 + 0.45 * Math.sin((Math.PI * (i + 1)) / (n + 1))) * (i % 2 ? 0.75 : 1),
        f = (i % 2 ? 980 : 830) * (1 + 0.05 * r());
      modal(out, sr, [[f, 0.7 * g, 0.011], [f * 2.3, 0.25 * g, 0.006], [f * 0.42, 0.4 * g, 0.014]], 0.0008, at);
      burst(out, sr, { at, f: 2300, q: 0.8, tau: 0.003, att: 0.0006, gain: 0.3 * g, seed: 442 + i });
    }
    return done(out, sr, 0.7, 0.02);
  };

  // Yuck! And with the tongue out: bleeeh.
  SOUNDS.yuck = (sr, e) => {
    if (which(e, 2) === 0)
      return done(
        throat(sr, 0.78, {
          size: 1.3,
          seed: 451,
          tilt: 4200,
          oq: 0.58,
          mouth: [[0, 'i'], [0.28, 'I'], [0.46, 'u'], [0.66, 'o'], [0.78, '@']],
          voice: [[0, 0], [0.03, 0.9], [0.3, 1], [0.6, 0.8], [0.77, 0]],
          breath: [[0, 0.08], [0.3, 0.06], [0.7, 0.14], [0.77, 0]],
          tune: [[0, 74], [0.12, 79], [0.36, 77], [0.6, 68], [0.78, 62]],
          vib: [7, 40, 0.1],
          wander: 50,
          even: 0.3
        }),
        sr,
        0.75,
        0.02
      );
    const tongue = (t) => (t < 0.16 ? 1 : 1 - 0.6 * Math.pow(0.5 - 0.5 * Math.cos(TAU * 15 * t), 2));
    return done(
      throat(sr, 0.86, {
        size: 1.3,
        seed: 452,
        tilt: 3800,
        oq: 0.56,
        rough: 0.12,
        mouth: [[0, 'b'], [0.05, 'b'], [0.09, 'l'], [0.15, 'l'], [0.24, 'E'], [0.6, 'E'], [0.84, 'A']],
        voice: [[0, 0.3], [0.04, 0.3], [0.09, 0.8], [0.25, 1], [0.6, 0.85], [0.84, 0]],
        breath: [[0, 0], [0.06, 0.12], [0.2, 0.05], [0.7, 0.12], [0.84, 0]],
        tune: [[0, 67], [0.1, 72], [0.3, 70], [0.6, 65], [0.86, 58]],
        shake: tongue,
        wander: 60,
        even: 0.3
      }),
      sr,
      0.75,
      0.02
    );
  };

  // A pip, on its way.
  SOUNDS.ptui = (sr) => {
    const out = buf(sr, 0.3);
    burst(out, sr, { type: 'lp', f: 1100, q: 0.8, tau: 0.009, att: 0.0008, gain: 1, seed: 461 });
    gust(out, sr, { d: 0.09, f: [[0, 2600], [0.09, 1500]], q: 1.2, amp: [[0, 0.5], [0.01, 0.9], [0.04, 0.35], [0.088, 0]], seed: 462 });
    lay(
      out,
      norm(
        throat(sr, 0.19, {
          size: 1.36,
          seed: 463,
          tilt: 4200,
          mouth: [[0, 'u'], [0.05, 'u'], [0.12, 'i'], [0.19, 'I']],
          voice: [[0, 0], [0.012, 0.9], [0.1, 0.8], [0.18, 0]],
          breath: [[0, 0.3], [0.03, 0.1], [0.18, 0]],
          tune: [[0, 74], [0.08, 79], [0.19, 72]]
        }),
        0.7
      ),
      1,
      0.03 * sr
    );
    return done(out, sr, 0.75, 0.02);
  };

  // Everybody on the pavement at once: an E flat chord, more or less.
  const CROWD = [
    // pitch, size, late by, how loud
    [46, 0.98, 0, 0.8],
    [51, 1.02, 0.03, 0.8],
    [58, 1.12, 0.012, 0.9],
    [63, 1.18, 0.045, 0.9],
    [67, 1.3, 0.005, 0.9],
    [70, 1.36, 0.035, 0.8],
    [75, 1.44, 0.055, 0.6]
  ];
  SOUNDS.hey = (sr) => {
    const out = buf(sr, 0.82);
    CROWD.forEach(([m, size, late, g], i) => {
      const d = 0.7 + 0.05 * (i % 3) - late;
      const one = throat(sr, d, {
        size,
        seed: 130 + i,
        tilt: 3600,
        wander: 60,
        jit: 0.014,
        mouth: [[0, 'E'], [0.16, 'e'], [0.36, 'I'], [d, 'i']],
        voice: [[0, 0], [0.035, 0], [0.075, 0.8], [0.2, 1], [0.38, 0.7], [d - 0.02, 0]],
        breath: [[0, 0], [0.02, 0.4], [0.05, 0.35], [0.09, 0.08], [d - 0.02, 0]],
        tune: [[0, m - 3], [0.14, m + 1], [0.24, m], [d, m - 4]]
      });
      lay(out, norm(one, 1), g, late * sr);
    });
    return done(out, sr, 0.75, 0.05);
  };

  /* ---------- things that jump, pop and slide ---------- */

  SOUNDS.boing = (sr, e) =>
    done(
      sproing(sr, kind(e, [51, 55, 58, 63]), {
        name: 'fx-coil',
        wave: (q, n) => Math.pow(n, -0.7) * Math.exp(-q / 1900),
        d: 0.66,
        rate: [8.5, -2],
        calm: 0.17,
        bend: 2.4,
        jump: -8,
        vowel: [980, 0.75, 1.5],
        q: 2.6,
        mix: 1.2,
        low: 0.5,
        dry: 0.08,
        tau: 0.16
      }),
      sr,
      kind(e, [0.85, 0.77, 0.74, 0.65]),
      0.08
    );

  // Corks, up the black keys more or less.
  SOUNDS.pop = (sr, e) => {
    const f = mtof(kind(e, [75, 77, 79, 82, 84, 87])),
      out = buf(sr, 0.17);
    plip(out, sr, { f: f * 0.97, up: 1.2, tau: 0.021, att: 0.0012, gain: 1 });
    plip(out, sr, { f: f * 0.5, up: 5, tau: 0.009, att: 0.001, gain: 0.45 });
    burst(out, sr, { f: 2600, q: 0.8, tau: 0.0018, att: 0.0005, gain: 0.3, seed: 5 });
    return done(out, sr, 0.8, 0.02);
  };

  SOUNDS.slide = (sr, e) => {
    const down = which(e, 2),
      out = buf(sr, 0.52);
    blow(out, sr, {
      d: 0.51,
      seed: 7,
      tune: down
        ? [[0, 86.5], [0.07, 87], [0.46, 75], [0.51, 74.6]]
        : [[0, 74.6], [0.05, 75], [0.44, 87], [0.51, 87.2]],
      amp: [[0, 0], [0.03, 0.9], [0.25, 0.8], [0.42, 1], [0.505, 0]],
      tones: [1, 0.04, 0.13, 0.01, 0.03],
      air: 0.3,
      q: 6,
      vib: [6.5, 14]
    });
    return done(out, sr, 0.65, 0.01);
  };

  // The kettle arrives at its opinion. Two holes in the lid, a third apart.
  SOUNDS.whistle = (sr) => {
    const out = buf(sr, 1.02),
      amp = [[0, 0], [0.03, 0.15], [0.5, 0.6], [0.74, 1], [0.86, 0.85], [1.01, 0]];
    for (const [m, g, s] of [[87, 1, 1], [91, 0.7, 2]])
      blow(out, sr, {
        d: 1.01,
        seed: s,
        tune: [[0, m - 14], [0.3, m - 7], [0.7, m], [0.88, m], [1.01, m - 3]],
        amp: amp.map(([t, a]) => [t, a * g]),
        tones: [1, 0.09],
        air: 0.35,
        q: 9,
        vib: [13, 9]
      });
    gust(out, sr, {
      d: 1.01,
      f: [[0, 1800], [0.8, 4200]],
      q: 0.6,
      amp: amp.map(([t, a]) => [t, a * 0.35 + (t > 0 && t < 1 ? 0.05 : 0)]),
      seed: 3
    });
    return done(out, sr, 0.6, 0.02);
  };

  /* ---------- wet things ---------- */

  SOUNDS.splash = (sr) => {
    const out = buf(sr, 0.95),
      r = rng(44);
    burst(out, sr, { type: 'lp', f: 1900, q: 0.7, tau: 0.045, att: 0.005, gain: 1.5, seed: 1 });
    // the hole it makes, closing
    plip(out, sr, { at: 0.045, f: 156, up: 14, tau: 0.05, att: 0.012, gain: 0.55 });
    plip(out, sr, { at: 0.12, f: 311, up: 9, tau: 0.03, att: 0.006, gain: 0.3 });
    gust(out, sr, {
      at: 0.02,
      d: 0.8,
      f: [[0, 900], [0.1, 1900], [0.8, 1200]],
      q: 0.7,
      lid: 5200,
      amp: [[0, 0], [0.05, 1.05], [0.2, 0.5], [0.78, 0]],
      seed: 2
    });
    // and what went up comes down
    for (let i = 0; i < 26; i++) {
      const p = r();
      plip(out, sr, { at: 0.16 + 0.62 * p, f: 900 + 1900 * r(), up: 5, tau: 0.007 + 0.009 * r(), gain: 0.34 * (1 - 0.7 * p) * (0.4 + 0.6 * r()) });
    }
    return done(out, sr, 0.8, 0.05);
  };

  SOUNDS.drop = (sr, e) => {
    const f = mtof(kind(e, [82, 87, 91, 94])),
      out = buf(sr, 0.26);
    burst(out, sr, { f: 3600, q: 0.8, tau: 0.0015, att: 0.0005, gain: 0.2, seed: 6 });
    plip(out, sr, { at: 0.006, f, up: 3.5, tau: 0.026, att: 0.003, gain: 1 });
    plip(out, sr, { at: 0.088, f: f * 1.335, up: 3, tau: 0.014, att: 0.002, gain: 0.22 });
    return done(out, sr, 0.75, 0.02);
  };

  // Bloop.
  const BLOOPS = [
    [[0, 63, 0.055, 1]],
    [[0, 58, 0.05, 0.9], [0.13, 67, 0.045, 1]],
    [[0, 63, 0.03, 0.7], [0.085, 67, 0.03, 0.85], [0.165, 70, 0.028, 0.9], [0.25, 75, 0.035, 1]]
  ];
  SOUNDS.bubble = (sr, e) => {
    const list = kind(e, BLOOPS),
      [at, , last] = list[list.length - 1],
      out = buf(sr, at + last * 6);
    for (const [t, m, tau, gain] of list) {
      plip(out, sr, { at: t, f: mtof(m), up: 11, tau, att: 0.009, gain });
      plip(out, sr, { at: t + 0.004, f: mtof(m) * 2, up: 10, tau: tau * 0.5, att: 0.006, gain: gain * 0.14 });
    }
    return done(out, sr, kind(e, [0.88, 0.8, 0.62]), 0.02);
  };

  SOUNDS.squish = (sr) => {
    const out = buf(sr, 0.4),
      wet = (t) => 0.55 + 0.45 * Math.sin(TAU * (19 * t + 26 * t * t));
    const amp = path([[0, 0], [0.03, 0.9], [0.1, 0.6], [0.2, 1], [0.38, 0]]);
    gust(out, sr, {
      d: 0.39,
      f: [[0, 420], [0.07, 1150], [0.14, 560], [0.25, 1500], [0.39, 700]],
      q: 4.5,
      amp: (t) => amp(t) * wet(t),
      seed: 12
    });
    gust(out, sr, {
      d: 0.39,
      f: [[0, 220], [0.1, 420], [0.2, 260], [0.39, 180]],
      q: 1.4,
      low: 0.6,
      amp: [[0, 0], [0.02, 0.7], [0.12, 0.35], [0.22, 0.5], [0.38, 0]],
      seed: 13
    });
    plip(out, sr, { at: 0.05, f: 392, up: 9, tau: 0.02, gain: 0.3 });
    plip(out, sr, { at: 0.21, f: 466, up: 12, tau: 0.022, gain: 0.35 });
    plip(out, sr, { at: 0.285, f: 622, up: 9, tau: 0.014, gain: 0.25 });
    return done(out, sr, 0.75, 0.02);
  };

  /* ---------- kitchen and street ---------- */

  const tumbler = (sr, out, m, g, at) => {
    const f = mtof(m);
    modal(
      out,
      sr,
      [[f, g, 0.15], [f * 1.004, g * 0.5, 0.2], [f * 2.32, g * 0.3, 0.075], [f * 4.2, g * 0.1, 0.03], [f * 0.47, g * 0.08, 0.02]],
      0.0005,
      at
    );
  };
  // Cheers. [pitch, how loud, when]
  const TOASTS = [
    [[94, 1, 0], [99, 0.75, 0.001], [94, 0.3, 0.034]], [[91, 1, 0], [99, 0.6, 0.001], [91, 0.25, 0.028], [99, 0.2, 0.052]],
    [[99, 0.8, 0], [103, 0.5, 0.001], [94, 1, 0.13], [99, 0.6, 0.131]]
  ];
  SOUNDS.clink = (sr, e) => {
    const out = buf(sr, 0.75);
    for (const [m, g, at] of kind(e, TOASTS)) {
      tumbler(sr, out, m, g, at);
      burst(out, sr, { at, f: 5200, q: 1, tau: 0.0018, att: 0.0004, gain: 0.14 * g, seed: m });
    }
    return done(out, sr, kind(e, [0.72, 0.62, 0.58]), 0.15);
  };

  SOUNDS.clank = (sr) => {
    const out = buf(sr, 0.62);
    ring(
      out,
      sr,
      [[622, 1, 0.1], [627, 0.4, 0.14], [1398, 0.6, 0.075], [2090, 0.4, 0.05], [3130, 0.2, 0.03], [311, 0.35, 0.05]],
      [[0, 1], [0.092, 0.3], [0.146, 0.12]]
    );
    burst(out, sr, { f: 1700, q: 0.8, tau: 0.005, att: 0.0008, gain: 0.5, seed: 8 });
    return done(out, sr, 0.8, 0.12);
  };

  // Two pots, a pan and a lid take the stairs. [pitch, partials, decay, landings]
  const PANS = [
    [58, [1, 2.05, 3.4, 5.1, 7.3], 0.075, [[0, 1], [0.215, 0.8], [0.46, 0.85], [0.7, 0.5]]],
    [63, [1, 2.4, 4.1, 6.2], 0.09, [[0.085, 0.8], [0.3, 0.9], [0.56, 0.7], [0.79, 0.4]]],
    [70, [1, 2.2, 3.7, 5.4], 0.07, [[0.15, 0.6], [0.385, 0.7], [0.63, 0.6]]],
    [
      82, [1, 1.52, 2.33, 3.4], 0.1,
      [[0.05, 0.3], [0.34, 0.4], [0.66, 0.4], [0.765, 0.25], [0.835, 0.22], [0.89, 0.19], [0.932, 0.16], [0.966, 0.13], [0.993, 0.1]]
    ]
  ];
  SOUNDS.crash = (sr) => {
    const out = buf(sr, 1.2),
      r = rng(19);
    for (const [m, partials, tau, hits] of PANS)
      ring(out, sr, partials.map((p, i) => [mtof(m) * p * (1 + 0.01 * (r() - 0.5)), 0.8 / Math.pow(i + 1, 0.55), tau / Math.pow(p, 0.35)]), hits);
    // the stairs
    for (let i = 0; i < 7; i++) {
      const at = [0, 0.085, 0.215, 0.3, 0.46, 0.56, 0.7][i];
      modal(out, sr, [[148 + 9 * i, 0.55, 0.035], [410, 0.25, 0.014]], 0.001, at);
      burst(out, sr, { at, f: 1300, q: 0.7, tau: 0.007, att: 0.001, gain: 0.35, seed: 40 + i });
    }
    const felt = biquad('lp', sr, 4200, 0.6);
    for (let i = 0; i < out.length; i++) out[i] = felt(out[i]);
    return done(out, sr, 0.8, 0.12);
  };

  // A letter being opened; a page being turned.
  SOUNDS.paper = (sr, e) => {
    const page = which(e, 2),
      d = page ? 0.42 : 0.55,
      out = buf(sr, d),
      r = rng(70 + page),
      n = page ? 16 : 46;
    gust(out, sr, {
      d: d - 0.01,
      f: page
        ? [[0, 700], [0.2, 2300], [0.41, 1100]]
        : 1900,
      q: 0.8,
      lid: 5000,
      amp: page
        ? [[0, 0], [0.02, 0.12], [0.15, 0.4], [0.23, 0.55], [0.4, 0]]
        : [[0, 0], [0.02, 0.2], [0.12, 0.06], [0.2, 0.18], [0.33, 0.05], [0.42, 0.12], [0.54, 0]],
      seed: 71 + page
    });
    for (let i = 0; i < n; i++) {
      const p = r(),
        at = page ? 0.2 + 0.13 * p * p : 0.005 + (d - 0.06) * (0.33 * Math.floor(3 * p) + 0.3 * r() * r());
      burst(out, sr, { at, f: 1200 + 2700 * r(), q: 1.8, tau: 0.0015 + 0.004 * r(), att: 0.0006, gain: 0.2 + 1.1 * Math.pow(r(), 2), seed: 300 + i });
    }
    return done(out, sr, page ? 0.55 : 0.88, 0.03);
  };

  // A rubber bulb, a reed and a brass flower on the handlebar.
  // [when, how long, pitches]
  const HONKS = [[[0, 0.36, [56, 58, 58, 55]]], [[0, 0.13, [61.5, 63, 62.5]], [0.17, 0.34, [57, 58, 58, 54.5]]], [[0, 0.24, [66, 70, 69, 66]]]];
  SOUNDS.honk = (sr, e) => {
    const list = kind(e, HONKS),
      [at, len] = list[list.length - 1],
      out = buf(sr, at + len + 0.2),
      small = which(e, 3) === 2 ? 1.25 : 1,
      reed = [600, 1180, 2250, 3300],
      flower = [820, 1420, 2500, 3500];
    for (const [t, d, p] of list)
      lay(
        out,
        norm(
          throat(sr, d + 0.03, {
            size: small,
            seed: 140 + p.length,
            oq: 0.46,
            tilt: 3300,
            jit: 0.006,
            wander: 14,
            breath: 0.05,
            mouth: [[0, reed], [0.05, flower], [d * 0.7, flower], [d, reed]],
            voice: [[0, 0], [0.016, 1], [d * 0.65, 0.85], [d, 0]],
            tune: p.map((m, k) => [[0, 0.04, d * 0.66, d][k], m])
          }),
          0.9
        ),
        1,
        t * sr
      );
    // the bulb breathes in again
    gust(out, sr, {
      at: at + len + 0.01,
      d: 0.17,
      f: [[0, 700], [0.17, 1500]],
      q: 2,
      amp: [[0, 0], [0.05, 0.1], [0.16, 0]],
      seed: 15
    });
    return done(out, sr, 0.75, 0.02);
  };

  // Ta, and then daa. Four tin trumpets out of a cracker.
  SOUNDS.tada = (sr) => {
    const out = buf(sr, 1.05);
    [[58, 63], [62, 67], [65, 70], [70, 75]].forEach(([ta, da], i) =>
      lay(
        out,
        line(
          sr,
          1.03,
          [{ t: 0.004 * i, d: 0.105, m: ta, v: 0.8 }, { t: 0.175 + 0.004 * i, d: 0.66, m: da, v: 0.95 }],
          {
            dark: (m) => table('fx-ad', m < 66 ? 62 : 70, (f) => (0.5 + hump(f, 900, 500)) * Math.exp(-f / 1000)),
            bright: (m) => table('fx-ab', m < 66 ? 62 : 70, (f) => (0.4 + 1.2 * hump(f, 1350, 600)) * Math.exp(-f / 2300)),
            vib: [5.8, 20, 0.28],
            glide: 0.012,
            att: 0.014,
            rel: 0.045,
            scoop: 0.8,
            wander: 6,
            flutter: 0.14,
            seed: 150 + i,
            air: [1800, 0.8, 0.02],
            open: (p, age) => 0.3 + 0.5 * Math.exp(-age / 0.12) + 0.3 * clamp(p, 0, 1),
            shape: (p) => 0.75 + 0.25 * Math.sin(Math.PI * clamp(0.25 + 0.7 * p, 0, 1))
          }
        ),
        i === 3 ? 1 : 0.8
      )
    );
    norm(out, 0.9);
    // and somebody has the triangle
    modal(out, sr, [[mtof(99), 0.07, 0.25], [mtof(99) * 2.4, 0.04, 0.16]], 0.001, 0.176);
    return done(out, sr, 0.75, 0.06);
  };

  SOUNDS.zip = (sr, e) => {
    const down = which(e, 2),
      d = down ? 0.3 : 0.34,
      out = buf(sr, d + 0.03),
      rate = down
        ? [[0, 260], [d, 90]]
        : [[0, 95], [d, 290]],
      amp = (g) => [[0, 0], [0.02, g], [d * 0.7, g * 0.9], [d, 0]];
    gust(out, sr, {
      d,
      f: down
        ? [[0, 2900], [d, 1200]]
        : [[0, 1200], [d, 3000]],
      q: 2,
      lid: 6000,
      amp: amp(1),
      chop: rate,
      sharp: 3.5,
      seed: 160
    });
    gust(out, sr, { d, f: 700, q: 1, low: 0.3, amp: amp(0.35), chop: rate, sharp: 4, seed: 161 });
    // the little metal stop
    if (!down)
      modal(out, sr, [[2489, 0.2, 0.006], [1245, 0.18, 0.008]], 0.0004, d - 0.012);
    return done(out, sr, 0.65, 0.02);
  };

  // Wood on wood, sticking and letting go, sticking and letting go.
  const CREAKS = [
    // a door that has been meaning to be oiled
    {
      d: 0.8,
      rate: [[0, 34], [0.16, 66], [0.36, 150], [0.52, 224], [0.64, 178], [0.8, 58]],
      wood: [[466, 0.8, 0.012], [830, 1, 0.01], [1310, 0.7, 0.007], [2050, 0.3, 0.005], [3050, 0.1, 0.003]]
    },
    // a tree, thinking
    {
      d: 1.05,
      rate: [[0, 17], [0.35, 33], [0.6, 26], [0.8, 38], [1.03, 15]],
      wood: [[156, 0.6, 0.03], [311, 1, 0.022], [545, 0.7, 0.014], [1120, 0.3, 0.007]]
    },
    // a cupboard, quickly
    { d: 0.42, rate: [[0, 120], [0.16, 205], [0.4, 262]], wood: [[700, 0.6, 0.009], [1245, 1, 0.008], [1860, 0.5, 0.005], [2900, 0.18, 0.003]] }
  ];
  SOUNDS.creak = (sr, e) => {
    const { d, rate, wood } = kind(e, CREAKS),
      out = buf(sr, d + 0.06),
      r = rng(170 + which(e, 3)),
      f = path(rate),
      hits = [];
    for (let t = 0.002; t < d; t += (1 + 0.16 * (r() - 0.5)) / f(t))
      hits.push([t, Math.pow(Math.sin(Math.PI * clamp(t / d, 0.02, 0.98)), 0.6) * (0.7 + 0.5 * r())]);
    ring(out, sr, wood, hits);
    return done(out, sr, kind(e, [0.6, 0.92, 0.46]), 0.03);
  };

  /* ---------- air, fire and snow ---------- */

  SOUNDS.poof = (sr) => {
    const out = buf(sr, 0.5);
    gust(out, sr, {
      d: 0.48,
      f: [[0, 1500], [0.06, 800], [0.48, 260]],
      q: 0.7,
      low: 0.8,
      amp: [[0, 0], [0.018, 1], [0.09, 0.5], [0.25, 0.16], [0.47, 0]],
      seed: 180
    });
    plip(out, sr, { f: 156, up: -6, tau: 0.045, att: 0.008, gain: 0.35 });
    // what is left of the magic
    [103, 99, 94].forEach((m, i) => modal(out, sr, [[mtof(m), 0.03, 0.07]], 0.004, 0.09 + 0.06 * i));
    return done(out, sr, 0.75, 0.04);
  };

  // A very small dragon with a very big idea.
  SOUNDS.fwoosh = (sr) => {
    const out = buf(sr, 0.82),
      r = rng(181);
    let lick = 0,
      next = 0;
    const amp = path([[0, 0], [0.05, 0.55], [0.16, 1], [0.45, 0.7], [0.8, 0]]),
      flame = (t) => {
        if (t >= next) {
          next = t + 0.03 + 0.04 * r();
          lick = 0.45 + 0.55 * r();
        }
        return lick;
      };
    let soft = 0.7;
    gust(out, sr, {
      d: 0.81,
      f: [[0, 380], [0.14, 950], [0.4, 700], [0.81, 300]],
      q: 1.1,
      low: 0.6,
      lid: 3000,
      amp: (t) => {
        soft += (flame(t) - soft) * 0.06;
        return amp(t) * soft;
      },
      seed: 182
    });
    gust(out, sr, {
      d: 0.7,
      f: [[0, 1100], [0.15, 2000], [0.7, 1000]],
      q: 0.7,
      lid: 3800,
      amp: [[0, 0], [0.12, 0.28], [0.4, 0.14], [0.69, 0]],
      seed: 183
    });
    // hic
    plip(out, sr, { at: 0.004, f: 233, up: 10, tau: 0.018, gain: 0.25 });
    return done(out, sr, 0.75, 0.05);
  };

  SOUNDS.whizz = (sr) => {
    const out = buf(sr, 0.86);
    blow(out, sr, {
      d: 0.84,
      seed: 190,
      tune: [[0, 68], [0.12, 73], [0.84, 91]],
      amp: [[0, 0], [0.05, 0.55], [0.3, 0.6], [0.6, 0.3], [0.83, 0]],
      tones: [1, 0.14, 0.05],
      air: 0.5,
      q: 4,
      vib: [17, 45]
    });
    gust(out, sr, {
      d: 0.84,
      f: [[0, 700], [0.1, 1900], [0.84, 3300]],
      q: 0.8,
      amp: [[0, 0], [0.03, 0.8], [0.14, 0.4], [0.5, 0.15], [0.83, 0]],
      lid: 5000,
      seed: 191
    });
    return done(out, sr, 0.65, 0.03);
  };

  // Fireworks on the other side of the hill: a cushion, its echo, and some gravel.
  SOUNDS.bang = (sr, e) => {
    const k = which(e, 3),
      out = buf(sr, 1.2),
      r = rng(195 + k);
    const boom = (at, g, f) => {
      gust(out, sr, {
        at,
        d: 0.55,
        f: [[0, f * 1.7], [0.06, f], [0.55, f * 0.45]],
        q: 0.7,
        low: 0.95,
        amp: [[0, 0], [0.014, g], [0.07, g * 0.55], [0.25, g * 0.2], [0.54, 0]],
        seed: 196 + Math.floor(at * 100)
      });
      plip(out, sr, { at, f: f * 0.42, up: -6, tau: 0.055, att: 0.01, gain: g * 0.3 });
    };
    if (k === 0) {
      boom(0, 1, 460);
      boom(0.15, 0.32, 300);
      boom(0.27, 0.16, 240);
    } else if (k === 1) {
      boom(0, 0.75, 560);
      boom(0.17, 1, 420);
      boom(0.34, 0.25, 280);
    } else {
      boom(0, 0.9, 760);
      boom(0.13, 0.25, 430);
    }
    const n = [26, 20, 40][k];
    for (let i = 0; i < n; i++) {
      const p = Math.pow(r(), 0.8);
      burst(out, sr, {
        at: 0.24 + 0.86 * p, f: 1300 + 2100 * r(), q: 2.2, tau: 0.002 + 0.004 * r(), att: 0.0008,
        gain: (0.3 + 0.7 * r()) * (1 - 0.75 * p), seed: 400 + i
      });
    }
    return done(out, sr, [0.85, 0.85, 0.55][k], 0.08);
  };

  // Glitter. It starts at the top of the scale and lands wherever it likes.
  const GLITTER = [111, 108, 106, 103, 101, 99, 96, 94, 91, 89, 87];
  SOUNDS.sparkle = (sr) => {
    const out = buf(sr, 1.25),
      r = rng(205);
    for (let i = 0; i < 34; i++) {
      const p = i / 34,
        f = mtof(GLITTER[Math.min(10, Math.floor(p * 8.2 + 2.8 * r()))]),
        tau = 0.035 + 0.05 * r() + 0.03 * p,
        g = (0.35 + 0.65 * r()) * (1 - 0.55 * p);
      modal(out, sr, [[f, g, tau], [f * 2.76, g * 0.12, tau * 0.35]], 0.0012, 0.95 * Math.pow(p, 0.92) + 0.02 * r());
    }
    return done(out, sr, 0.6, 0.1);
  };

  // Flump. All of it at once.
  SOUNDS.whump = (sr) => {
    const out = buf(sr, 0.85),
      r = rng(210);
    gust(out, sr, {
      d: 0.5,
      f: [[0, 760], [0.05, 470], [0.5, 170]],
      q: 0.7,
      low: 0.95,
      amp: [[0, 0], [0.022, 1], [0.09, 0.55], [0.25, 0.2], [0.49, 0]],
      seed: 211
    });
    plip(out, sr, { f: 139, up: -7, tau: 0.06, att: 0.012, gain: 0.38 });
    gust(out, sr, {
      at: 0.02,
      d: 0.78,
      f: [[0, 1700], [0.78, 900]],
      q: 0.6,
      lid: 3600,
      amp: [[0, 0], [0.05, 0.22], [0.2, 0.12], [0.76, 0]],
      seed: 212
    });
    for (let i = 0; i < 9; i++)
      burst(out, sr, { at: 0.13 + 0.5 * r(), type: 'lp', f: 420 + 500 * r(), q: 0.8, tau: 0.01, att: 0.003, gain: 0.1 + 0.22 * r(), seed: 213 + i });
    return done(out, sr, 0.8, 0.06);
  };

  // The roof has had enough of its blanket.
  SOUNDS.rumble = (sr) => {
    const out = buf(sr, 1.05),
      r = rng(220),
      amp = path([[0, 0], [0.06, 0.25], [0.35, 0.55], [0.75, 1], [0.95, 0.4], [1.04, 0]]);
    let shove = 0.7,
      to = 0.7;
    gust(out, sr, {
      d: 1.04,
      f: [[0, 260], [0.6, 400], [1.04, 200]],
      q: 0.9,
      low: 0.9,
      lid: 1800,
      amp: (t) => {
        if (r() < 0.03) to = 0.35 + 0.65 * r();
        shove += (to - shove) * 0.08;
        return amp(t) * shove;
      },
      seed: 221
    });
    gust(out, sr, {
      d: 1.04,
      f: [[0, 800], [0.75, 1400], [1.04, 900]],
      q: 0.7,
      lid: 2600,
      amp: [[0, 0], [0.1, 0.14], [0.75, 0.34], [1.03, 0]],
      seed: 222
    });
    for (let i = 0; i < 12; i++)
      burst(out, sr, {
        at: 0.1 + 0.8 * Math.pow(r(), 0.7), type: 'lp', f: 300 + 300 * r(), q: 0.9, tau: 0.014, att: 0.004,
        gain: 0.15 + 0.35 * r(), seed: 223 + i
      });
    return done(out, sr, 0.75, 0.04);
  };

  // Socks on the frozen pond.
  SOUNDS.skid = (sr) => {
    const out = buf(sr, 0.72);
    gust(out, sr, {
      d: 0.71,
      f: [[0, 1900], [0.12, 2500], [0.7, 1000]],
      q: 1.3,
      lid: 4800,
      amp: [[0, 0], [0.035, 1], [0.2, 0.62], [0.7, 0]],
      seed: 230
    });
    gust(out, sr, {
      d: 0.7,
      f: [[0, 620], [0.7, 330]],
      q: 1.4,
      low: 0.3,
      amp: [[0, 0], [0.04, 0.45], [0.3, 0.3], [0.69, 0]],
      seed: 231
    });
    // ice sings a little
    blow(out, sr, {
      d: 0.62,
      seed: 232,
      tune: [[0, 94], [0.15, 91], [0.6, 82]],
      amp: [[0, 0], [0.05, 0.1], [0.3, 0.07], [0.61, 0]],
      air: 0.6,
      q: 8,
      vib: [23, 30]
    });
    return done(out, sr, 0.6, 0.03);
  };

  // One boot. Snow gives way a crumb at a time, first at the heel.
  SOUNDS.step = (sr, e) => {
    const b = which(e, 2),
      out = buf(sr, 0.27),
      r = rng(240 + b);
    for (let i = 0; i < 22; i++) {
      const toe = i > 11,
        p = r();
      burst(out, sr, {
        at: 0.004 + (toe ? 0.105 + 0.075 * p : 0.07 * p), f: (b ? 820 : 980) + 900 * r(), q: 1.8, tau: 0.004 + 0.004 * r(), att: 0.001,
        gain: (toe ? 0.35 : 0.5) * (0.35 + 0.65 * r()), seed: 241 + i + 40 * b
      });
    }
    burst(out, sr, { type: 'lp', f: 300, q: 0.8, tau: 0.026, att: 0.01, gain: 0.7, seed: 242 + b });
    burst(out, sr, { at: 0.1, type: 'lp', f: 260, q: 0.8, tau: 0.022, att: 0.01, gain: 0.4, seed: 244 + b });
    return done(out, sr, b ? 0.72 : 0.5, 0.03);
  };

  /* ---------- things with a mechanism ---------- */

  SOUNDS.shutter = (sr) => {
    const out = buf(sr, 0.95),
      r = rng(250),
      n = 19;
    for (let i = 0; i < n; i++) {
      const at = 0.76 * Math.pow(i / n, 0.86),
        k = 1 + 0.18 * (r() - 0.5) - 0.12 * (i / n);
      modal(out, sr, [[430 * k, 0.5, 0.014], [980 * k, 0.6, 0.008], [1720 * k, 0.4, 0.005], [2700 * k, 0.15, 0.003]], 0.0004, at);
      burst(out, sr, { at, f: 1900, q: 0.8, tau: 0.004, att: 0.0008, gain: 0.35 * (0.6 + 0.6 * r()), seed: 251 + i });
    }
    // and down it sits
    modal(out, sr, [[117, 1, 0.05], [233, 0.8, 0.035], [520, 0.4, 0.018], [1100, 0.25, 0.008]], 0.001, 0.785);
    burst(out, sr, { at: 0.785, type: 'lp', f: 1100, q: 0.7, tau: 0.014, att: 0.001, gain: 0.6, seed: 270 });
    return done(out, sr, 0.8, 0.04);
  };

  // Eek, clack, ack, ck.
  SOUNDS.flapdoor = (sr) => {
    const out = buf(sr, 0.5);
    blow(out, sr, {
      d: 0.085,
      seed: 280,
      tune: [[0, 88], [0.08, 93]],
      amp: [[0, 0], [0.02, 0.09], [0.06, 0.07], [0.084, 0]],
      tones: [1, 0.4, 0.2],
      air: 0.3,
      vib: [38, 60]
    });
    const hits = [[0.1, 1], [0.185, 0.42], [0.24, 0.22], [0.275, 0.11]];
    ring(out, sr, [[466, 0.7, 0.022], [1130, 0.8, 0.018], [1870, 0.5, 0.013], [3150, 0.22, 0.007], [208, 0.5, 0.03]], hits);
    hits.forEach(([at, g], i) => burst(out, sr, { at, f: 1500, q: 0.7, tau: 0.005, att: 0.0006, gain: 0.5 * g, seed: 281 + i }));
    return done(out, sr, 0.8, 0.05);
  };

  // Out of the way, please.
  SOUNDS.bikebell = (sr, e) => {
    const twice = which(e, 2),
      out = buf(sr, twice ? 1.1 : 0.8),
      r = rng(290),
      hits = [];
    for (const s of twice ? [0, 0.36] : [0])
      for (let i = 0; i < 8; i++) hits.push([s + i * (0.032 + 0.0012 * i), (i % 2 ? 0.55 : 0.9) * (1 - 0.06 * i) * (0.85 + 0.3 * r())]);
    const f = mtof(99);
    ring(out, sr, [[f, 1, 0.17], [f * 1.0033, 0.5, 0.22], [f * 2.18, 0.28, 0.08], [f * 3.4, 0.1, 0.035], [f * 0.375, 0.1, 0.02]], hits);
    return done(out, sr, 0.65, 0.15);
  };

  // Sleigh bells: a dozen little ones on a strap, none of them quite together.
  // One shake each: [when, how hard], and what the bells are tuned to.
  const SHAKES = [
    { d: 0.46, peak: 0.68, shake: [[0, 1], [0.07, 0.55], [0.135, 0.25]], notes: [99, 101, 103, 106, 108, 111] },
    { d: 0.46, peak: 0.62, shake: [[0, 1], [0.08, 0.55], [0.135, 0.25]], notes: [98, 101, 103, 106, 110, 113] },
    { d: 0.62, peak: 0.5, shake: [[0, 0.8], [0.075, 0.4], [0.19, 1], [0.27, 0.4]], notes: [99, 101, 103, 106, 108, 111] }
  ];
  SOUNDS.jingle = (sr, e) => {
    const { d, peak, shake, notes } = kind(e, SHAKES),
      out = buf(sr, d),
      r = rng(300 + which(e, 3));
    for (let i = 0; i < 12; i++) {
      const f = mtof(notes[i % 6] + 0.7 * (r() - 0.5)),
        hits = shake.map(([at, g]) => [at + 0.026 * r(), g * (0.3 + 0.7 * r())]).sort((a, b) => a[0] - b[0]),
        g = 0.5 + 0.5 * r(),
        tau = 0.045 + 0.035 * r();
      ring(out, sr, [[f, g, tau], [f * 1.61, g * 0.4, tau * 0.6], [f * 0.51, g * 0.12, 0.012]], hits);
    }
    return done(out, sr, peak, 0.06);
  };

  // tickticktick tick tick  tick   tick
  SOUNDS.spin = (sr) => {
    const out = buf(sr, 1.24),
      hits = [];
    for (let t = 0.001, gap = 0.021; t < 1.18; t += gap, gap *= 1.1) hits.push([t, 1 - 0.45 * t]);
    ring(out, sr, [[932, 0.4, 0.009], [1865, 0.7, 0.0065], [2960, 0.5, 0.0045], [4350, 0.2, 0.003]], hits);
    gust(out, sr, {
      d: 0.9,
      f: [[0, 900], [0.9, 350]],
      q: 0.7,
      low: 0.4,
      amp: [[0, 0], [0.03, 0.12], [0.4, 0.05], [0.89, 0]],
      seed: 310
    });
    return done(out, sr, 0.7, 0.02);
  };

  // A tin frog, being wound up. Every turn is a bit harder than the last.
  SOUNDS.ratchet = (sr) => {
    const out = buf(sr, 0.98);
    [0, 0.235, 0.475, 0.72].forEach((at, turn) => {
      const hits = [],
        k = Math.pow(2, turn / 12),
        n = 9;
      for (let i = 0; i < n; i++) hits.push([at + 0.0185 * i * (1 + 0.02 * turn), 0.65 + 0.35 * Math.sin((Math.PI * (i + 1)) / (n + 1))]);
      ring(out, sr, [[622 * k, 0.6, 0.008], [1480 * k, 0.7, 0.0055], [2350 * k, 0.45, 0.004], [3700 * k, 0.15, 0.002]], hits);
    });
    return done(out, sr, 0.7, 0.04);
  };

  // A tin drum: the big side, the small side, the side with the wires.
  SOUNDS.drum = (sr, e) => {
    const k = which(e, 3),
      f = mtof([46, 55, 58][k]),
      out = buf(sr, [0.55, 0.42, 0.32][k]),
      tau = [0.12, 0.09, 0.05][k];
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      ph += (TAU * f * (1 + 0.55 * Math.exp(-t / 0.016))) / sr;
      out[i] = Math.sin(ph) * Math.min(1, t / 0.0015) * Math.exp(-t / tau);
    }
    modal(out, sr, [[f * 1.6, 0.4, tau * 0.6], [f * 2.14, 0.3, tau * 0.45], [f * 2.65, 0.22, tau * 0.35], [f * 3.6, 0.14, tau * 0.22]], 0.0008);
    burst(out, sr, { f: [900, 1300, 1800][k], q: 0.7, tau: 0.005, att: 0.0006, gain: 0.5, seed: 320 + k });
    if (k === 2) {
      burst(out, sr, { f: 3000, q: 0.6, tau: 0.05, att: 0.002, gain: 0.55, seed: 323 });
      burst(out, sr, { f: 1500, q: 0.9, tau: 0.06, att: 0.003, gain: 0.35, seed: 324 });
    }
    return done(out, sr, [0.92, 0.7, 0.42][k], 0.05);
  };

  // Chuff, chuff, and a whistle with three notes in it.
  SOUNDS.train = (sr) => {
    const out = buf(sr, 1.2);
    for (const [at, g] of [[0, 1], [0.225, 0.85]]) {
      gust(out, sr, {
        at,
        d: 0.19,
        f: [[0, 700], [0.03, 1500], [0.19, 650]],
        q: 0.8,
        low: 0.35,
        amp: [[0, 0], [0.016, 1.7 * g], [0.06, 0.8 * g], [0.185, 0]],
        lid: 5000,
        seed: 330 + Math.round(at * 10)
      });
      plip(out, sr, { at, f: 175, up: -4, tau: 0.03, att: 0.005, gain: 0.35 * g });
    }
    [75, 79, 82].forEach((m, i) =>
      blow(out, sr, {
        at: 0.46,
        d: 0.71,
        seed: 335 + i,
        tune: [[0, m - 2.5], [0.07, m], [0.52, m], [0.7, m - 1.6]],
        amp: [[0, 0], [0.05, 0.26], [0.2, 0.21], [0.52, 0.23], [0.7, 0]],
        tones: [1, 0.12, 0.05],
        air: 0.35,
        q: 5,
        vib: [5.5, 7]
      })
    );
    return done(out, sr, 0.7, 0.03);
  };

  // It lives in the bath and has opinions.
  SOUNDS.quack = (sr) => {
    const beak = [780, 1650, 2700, 3600],
      out = norm(
        throat(sr, 0.27, {
          size: 1.22,
          seed: 340,
          oq: 0.42,
          tilt: 4200,
          rough: 0.12,
          jit: 0.012,
          bw: 0.9,
          breath: 0.08,
          mouth: [[0, 'w'], [0.05, beak], [0.17, beak], [0.25, 'g']],
          voice: [[0, 0], [0.012, 0.8], [0.06, 1], [0.17, 0.8], [0.245, 0]],
          tune: [[0, 61], [0.05, 65], [0.14, 63], [0.25, 58]]
        }),
        0.9
      ),
      all = buf(sr, 0.46);
    lay(all, out, 1);
    // and the air goes back in
    blow(all, sr, {
      at: 0.27,
      d: 0.16,
      seed: 341,
      tune: [[0, 84], [0.12, 91], [0.16, 91]],
      amp: [[0, 0], [0.03, 0.14], [0.11, 0.1], [0.158, 0]],
      tones: [1, 0.35, 0.1],
      air: 0.6,
      q: 3
    });
    return done(all, sr, 0.75, 0.015);
  };

  // Bi-di-di-bip! And: bee... boo, bwip?
  const BLEEPS = [
    [[0, 0.075, [75, 75]], [0.09, 0.075, [79, 79]], [0.18, 0.075, [82, 82]], [0.27, 0.17, [87, 87]]],
    [[0, 0.17, [79, 75]], [0.21, 0.15, [70, 70]], [0.4, 0.23, [67, 66, 79]]]
  ];
  SOUNDS.robot = (sr, e) => {
    const list = kind(e, BLEEPS),
      [at, d] = list[list.length - 1],
      out = buf(sr, at + d + 0.03);
    list.forEach(([t, len, p], i) =>
      blow(out, sr, {
        at: t,
        d: len,
        seed: 350 + i,
        tune: p.map((m, k) => [(len * k) / (p.length - 1), m]),
        amp: [[0, 0], [0.007, 1], [len * 0.5, 0.8], [len - 0.012, 0.65], [len, 0]],
        tones: [1, 0.06, 0.3, 0.02, 0.12, 0, 0.04],
        vib: [31, 38]
      })
    );
    return done(out, sr, 0.6, 0.015);
  };

  // The clock in the score has `tick` to itself: with no number, or 0, nothing
  // about it changes. Number 1 is a small alarm clock that travels.
  const clock = SOUNDS.tick,
    travelling = hit(
      0.1,
      [[3150, 0.7, 0.004], [4650, 0.35, 0.0025], [1560, 0.55, 0.007], [760, 0.35, 0.012]],
      [{ f: 4000, tau: 0.0012, gain: 0.6 }],
      0.6
    );
  SOUNDS.tick = (sr, e) => (which(e, 2) ? travelling : clock)(sr, e);

  /* ---------- housekeeping ---------- */

  // Nothing worth hearing up there, so these are made at half the rate.
  for (const k of ['bell', 'toot', 'la', 'hum', 'hoot', 'coo', 'growl', 'gasp', 'yawn', 'burp', 'boo', 'hoho', 'hey', 'honk', 'prrt', 'yuck']) HALF.add(k);

  // How loud each of them is against the others: measured, not heard, and set
  // between a light switch and a splat. Nothing here is louder than the dog.
  Object.assign(LEVEL, {
    bell: 1, marimba: 0.8, pan: 0.26, harp: 0.38, glock: 0.3, twang: 0.41, la: 0.23, toot: 0.36, hum: 0.32,
    hoot: 0.23, coo: 0.2, tweet: 0.23, squeak: 0.17, purr: 0.51, yip: 0.31, neigh: 0.34, growl: 0.49, flap: 0.19, hoof: 0.45, chirp: 0.25, talk: 0.28,
    giggle: 0.27, gasp: 0.16, sneeze: 0.3, snooze: 0.31, yawn: 0.22, burp: 0.34, kiss: 0.18, munch: 0.21, boo: 0.3, hoho: 0.57, brr: 0.39, hey: 0.44,
    boing: 0.51, pop: 0.53, slide: 0.18, whistle: 0.2, splash: 0.29, drop: 0.33, bubble: 0.41, squish: 0.26, clink: 0.27, clank: 0.38, crash: 0.66,
    paper: 0.18, honk: 0.33, tada: 0.33, zip: 0.27, creak: 0.31,
    poof: 0.33, fwoosh: 0.25, whizz: 0.21, bang: 0.63, sparkle: 0.27, whump: 0.6, rumble: 0.24, skid: 0.19, step: 0.12,
    shutter: 0.63, flapdoor: 0.37, bikebell: 0.25, jingle: 0.36, spin: 0.25, ratchet: 0.29, drum: 0.99, train: 0.33, quack: 0.22, robot: 0.15,
    prrt: 0.4, pfft: 0.3, hic: 0.3, pump: 0.27, patter: 0.4, yuck: 0.2, ptui: 0.22
  });

  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
