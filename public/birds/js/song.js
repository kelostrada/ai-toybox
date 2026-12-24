/* Voice. A song is composed as a list of notes (start, length, pitch contour),
   rendered to audio samples by adding sine waves, and then analysed with a
   short-time Fourier transform to draw the sonogram. The sonogram is therefore
   a measurement of the sound you hear, not a drawing of the intended notes. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = root.FG;
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Which sounds each body plan makes, and how high. Hz. */
  const VOICES = {
    songbird: { f: [2800, 5200], phrases: [2, 4], kinds: { whistle: 4, slur: 2, chips: 2.5, trill: 3, buzz: 1.4, jumble: 2.5 } },
    puff: { f: [3200, 5600], phrases: [2, 3], kinds: { whistle: 3, slur: 2, chips: 3, trill: 2, jumble: 1.5 } },
    longtail: { f: [2200, 4200], phrases: [2, 4], kinds: { whistle: 4, slur: 3, jumble: 2, trill: 1.5, buzz: 1 } },
    hummer: { f: [5600, 7000], phrases: [2, 3], kinds: { chips: 4, trill: 3, buzz: 2.5 } },
    wader: { f: [1500, 2700], phrases: [1, 3], kinds: { whistle: 3, slur: 3, trill: 1.5, croak: 1.5 } },
    duck: { f: [520, 880], phrases: [1, 2], kinds: { quack: 5, croak: 1, hoot: 1 } },
    raptor: { f: [1900, 3000], phrases: [1, 2], kinds: { scream: 4, chips: 2.5, whistle: 1.5 } },
    bigbill: { f: [800, 1500], phrases: [1, 3], kinds: { croak: 3, slur: 3, hoot: 2 } },
    runner: { f: [900, 2000], phrases: [2, 3], kinds: { hoot: 3, whistle: 3, chips: 2, trill: 1.5 } },
  };

  const NUM = ['no', 'a single', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  const reg = (f) => (f > 4500 ? 0 : f > 2000 ? 1 : 2); // high, mid, low register

  const SYL = {
    whistle: {
      up: ['tswee', 'tooee', 'hoo-eep'], down: ['tseeu', 'peeoo', 'kyow'],
      flat: ['seee', 'peee', 'hooo'], arch: ['tseeoo', 'wheeoo', 'whoo-oo'],
    },
    slur: ['tsi-weeoo', 'wee-oo', 'kwa-oo'],
    chips: [['tsip', 'tsik'], ['chip', 'pit', 'chek'], ['kek', 'tok']],
    trillFast: ['tsirrrrrr', 'prrrrrrt', 'krrrrrrk'],
    trillSlow: ['si', 'tu', 'ko'],
    buzz: ['zzzeeee', 'zhreeee', 'bzzzrrt'],
    jumble: ['tsidle-eedle-ee', 'wurdle-eedle-oo', 'burble-urble-ob'],
    hoot: ['hoo', 'hoo', 'hoo'],
    croak: ['kraak', 'graak', 'awwk'],
    quack: ['wek', 'mep', 'quack'],
    scream: ['pseeeeoo', 'keeeeee-arr', 'kyaaaaar'],
  };

  /* Each phrase builder appends notes at time t and returns what it made. */
  const BUILD = {
    whistle(r, f, t, notes) {
      const n = r.weighted({ 1: 2, 2: 3, 3: 3, 4: 1.5 }) | 0;
      const shape = r.weighted({ up: 3, down: 3, flat: 2, arch: 2 });
      const dur = r.range(0.14, 0.4), gap = r.range(0.06, 0.14), depth = r.range(0.08, 0.3);
      const step = r.pick([1, 1, 0.94, 1.06, 0.9]);
      let ff = f;
      for (let i = 0; i < n; i++) {
        const c = shape === 'up' ? [[0, ff * (1 - depth)], [1, ff]]
          : shape === 'down' ? [[0, ff], [1, ff * (1 - depth)]]
          : shape === 'flat' ? [[0, ff * 0.99], [1, ff]]
          : [[0, ff * (1 - depth)], [0.45, ff], [1, ff * (1 - depth * 0.8)]];
        notes.push({ t, d: dur, f: c, a: 0.9, h2: f < 2000 ? 0.22 : 0.06 });
        t += dur + gap;
        ff *= step;
      }
      const adj = { up: 'rising', down: 'falling', flat: 'level', arch: 'mellow' }[shape];
      return {
        t, beats: n, long: false,
        phon: Array(n).fill(SYL.whistle[shape][reg(f)]).join(SYL.whistle[shape][reg(f)].includes('-') ? ', ' : '-'),
        desc: `${NUM[n]} ${adj} whistle${n > 1 ? 's' : ''}`,
      };
    },
    slur(r, f, t, notes) {
      const n = r.int(1, 3), dur = r.range(0.26, 0.48), gap = r.range(0.1, 0.2), depth = r.range(0.25, 0.42);
      const upFirst = r.chance(0.7);
      for (let i = 0; i < n; i++) {
        const c = upFirst
          ? [[0, f * (1 - depth)], [0.35, f * 1.05], [0.5, f], [1, f * (1 - depth * 1.1)]]
          : [[0, f], [0.45, f * (1 - depth)], [1, f * 1.04]];
        notes.push({ t, d: dur, f: c, a: 0.9, h2: f < 2000 ? 0.3 : 0.08 });
        t += dur + gap;
      }
      return {
        t, beats: n * 2, long: false,
        phon: Array(n).fill(SYL.slur[reg(f)]).join(', '),
        desc: `${NUM[n]} two-part whistle${n > 1 ? 's' : ''}`,
      };
    },
    chips(r, f, t, notes) {
      const n = r.int(2, 6), dur = r.range(0.03, 0.055), gap = r.range(0.07, 0.13);
      const top = Math.min(f * 1.6, 9000);
      for (let i = 0; i < n; i++) {
        notes.push({ t, d: dur, f: [[0, top], [1, f * 0.9]], a: 0.85, h2: 0.1 });
        t += dur + gap;
      }
      const s = r.pick(SYL.chips[reg(f)]);
      return { t, beats: n, long: false, phon: Array(n).fill(s).join('-'), desc: `${NUM[n]} sharp chips` };
    },
    trill(r, f, t, notes) {
      const rate = r.range(13, 34), dur = r.range(0.45, 1.1), drift = r.range(0.86, 1.14);
      const n = Math.round(rate * dur), el = 0.58 / rate, up = r.chance(0.35);
      const swell = r.pick([[0.5, 1], [1, 0.5], [0.8, 0.8]]);
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1), ff = f * lerp(1, drift, u);
        notes.push({
          t: t + i / rate, d: el, a: 0.8 * lerp(swell[0], swell[1], u), h2: 0.08,
          f: up ? [[0, ff * 0.82], [1, ff * 1.06]] : [[0, ff * 1.2], [1, ff * 0.86]],
        });
      }
      t += dur + 0.05;
      const slow = rate < 19;
      return {
        t, beats: 1, long: true,
        phon: slow ? Array(Math.min(n, 7)).fill(SYL.trillSlow[reg(f)]).join('-') : SYL.trillFast[reg(f)],
        desc: slow ? 'a slow, deliberate rattle' : r.pick(['a dry trill', 'a rapid trill', 'a tight, ringing trill']),
      };
    },
    buzz(r, f, t, notes) {
      const dur = r.range(0.32, 0.75), drift = r.range(0.9, 1.12);
      notes.push({
        t, d: dur, f: [[0, f * 0.9], [1, f * 0.9 * drift]], a: 0.75, h2: 0.2,
        fmRate: r.range(95, 170), fmDepth: r.range(0.08, 0.16),
      });
      t += dur + 0.06;
      return { t, beats: 1, long: true, phon: SYL.buzz[reg(f)], desc: r.pick(['a nasal buzz', 'an insect-like buzz', 'a drawn-out wheeze']) };
    },
    jumble(r, f, t, notes) {
      const n = r.int(6, 11);
      for (let i = 0; i < n; i++) {
        const dur = r.range(0.05, 0.11), ff = f * r.range(0.68, 1.32), bend = r.range(0.8, 1.25);
        notes.push({ t, d: dur, f: [[0, ff], [1, ff * bend]], a: 0.8, h2: 0.07 });
        t += dur + r.range(0.015, 0.045);
      }
      t += 0.05;
      return { t, beats: 3, long: false, phon: SYL.jumble[reg(f)], desc: r.pick(['a hurried jumble of notes', 'a rambling warble', 'a short, scratchy warble']) };
    },
    hoot(r, f, t, notes) {
      const n = r.int(2, 5), short = r.range(0.16, 0.24), longD = r.range(0.34, 0.5);
      const lastLong = r.chance(0.6);
      const parts = [];
      for (let i = 0; i < n; i++) {
        const isLong = lastLong && i === n - 1, dur = isLong ? longD : short;
        notes.push({ t, d: dur, f: [[0, f * 0.94], [0.3, f], [1, f * 0.93]], a: 0.9, h2: 0.3, h3: 0.1 });
        parts.push(isLong ? 'hoooo' : 'hoo');
        t += dur + (i === n - 2 && lastLong ? 0.2 : 0.11);
      }
      return { t, beats: n, long: lastLong, phon: parts.join('-'), desc: `${NUM[n]} hollow hoots` };
    },
    croak(r, f, t, notes) {
      const n = r.int(1, 3), dur = r.range(0.2, 0.42), ff = f * 0.8;
      for (let i = 0; i < n; i++) {
        notes.push({
          t, d: dur, f: [[0, ff * 1.08], [1, ff * 0.9]], a: 0.85, h2: 0.55, h3: 0.3,
          fmRate: r.range(48, 82), fmDepth: r.range(0.16, 0.28),
        });
        t += dur + 0.16;
      }
      return {
        t, beats: n, long: false, phon: Array(n).fill(SYL.croak[reg(f)]).join(' '),
        desc: n === 1 ? 'a single gruff croak' : `${NUM[n]} gruff croaks`,
      };
    },
    quack(r, f, t, notes) {
      const n = r.int(2, 6), dur = r.range(0.12, 0.19), gap = r.range(0.06, 0.11), s = r.pick(SYL.quack);
      const parts = [];
      for (let i = 0; i < n; i++) {
        const fall = 1 - i * 0.035;
        notes.push({
          t, d: dur * (i === 0 ? 1.35 : 1), f: [[0, f * 1.1 * fall], [0.25, f * 1.22 * fall], [1, f * 0.95 * fall]],
          a: 0.9 * (1 - i * 0.07), h2: 0.7, h3: 0.45, h4: 0.25, fmRate: r.range(105, 150), fmDepth: 0.1,
        });
        parts.push(i === 0 ? s.toUpperCase() : s);
        t += dur + gap;
      }
      return { t, beats: n, long: false, phon: parts.join('-'), desc: `a falling series of ${NUM[n]} quacks` };
    },
    scream(r, f, t, notes) {
      const n = r.chance(0.3) ? 2 : 1, dur = r.range(0.6, 1.05);
      for (let i = 0; i < n; i++) {
        notes.push({
          t, d: dur, f: [[0, f * 1.02], [0.12, f * 1.25], [1, f * 0.78]], a: 0.9, h2: 0.34, h3: 0.12,
          fmRate: 31, fmDepth: 0.018,
        });
        t += dur + 0.3;
      }
      return {
        t, beats: n, long: true, phon: Array(n).fill(SYL.scream[reg(f)]).join(', '),
        desc: n === 1 ? 'a long, falling scream' : 'two long, falling screams',
      };
    },
  };

  const cache = new Map();

  FG.song = function (g) {
    if (cache.has(g.n)) return cache.get(g.n);
    const r = FG.rng('song:' + g.n);
    const V = VOICES[g.morphName];
    /* bigger birds sing lower, within their family's range */
    const M = FG.MORPHS[g.morphName];
    const sizeT = (g.lengthCm - M.cm[0]) / Math.max(1, M.cm[1] - M.cm[0]);
    const base = lerp(V.f[1], V.f[0], clamp(sizeT + r.range(-0.25, 0.25), 0, 1));

    const count = r.int(V.phrases[0], V.phrases[1]);
    const notes = [], parts = [];
    let t = 0.06, last = null;
    for (let i = 0; i < count; i++) {
      let kind = r.weighted(V.kinds);
      for (let tries = 0; tries < 6 && kind === last; tries++) kind = r.weighted(V.kinds);
      last = kind;
      const f = base * r.pick([1, 1, 0.84, 1.19, 0.75]);
      const made = BUILD[kind](r, f, t, notes);
      t = made.t + r.range(0.04, 0.14);
      parts.push(made);
    }
    const dur = Math.max(...notes.map((n) => n.t + n.d)) + 0.12;
    let top = 0;
    for (const n of notes) for (const p of n.f) top = Math.max(top, p[1] * (1 + (n.fmDepth || 0)));
    const fmax = top * 1.45 < 4000 ? 4000 : top * 1.3 < 8000 ? 8000 : 12000;

    const descs = parts.map((p) => p.desc);
    let desc = descs[0];
    if (descs.length === 2) desc += `, then ${descs[1]}`;
    else if (descs.length > 2) desc = descs.slice(0, -1).join(', ') + `, ending in ${descs[descs.length - 1]}`;
    desc = desc[0].toUpperCase() + desc.slice(1);

    const song = {
      notes, dur, fmax, base,
      desc,
      phon: parts.map((p) => p.phon).join(', '),
      beats: parts.reduce((s, p) => s + p.beats, 0),
      endsLong: parts[parts.length - 1].long,
    };
    cache.set(g.n, song);
    return song;
  };

  /* ---------- synthesis ---------- */

  FG.SAMPLE_RATE = 44100;

  FG.synth = function (song, sr) {
    sr = sr || FG.SAMPLE_RATE;
    const out = new Float32Array(Math.ceil((song.dur + 0.05) * sr));
    for (const n of song.notes) {
      const i0 = Math.floor(n.t * sr), len = Math.max(8, Math.floor(n.d * sr));
      const att = Math.max(4, Math.min(0.012, n.d * 0.25) * sr);
      const rel = Math.max(4, Math.min(0.03, n.d * 0.4) * sr);
      const pts = n.f, top = Math.max(...pts.map((p) => p[1]));
      const h2 = n.h2 || 0, h3 = top * 3 < sr * 0.45 ? n.h3 || 0 : 0, h4 = top * 4 < sr * 0.45 ? n.h4 || 0 : 0;
      const norm = n.a / (1 + h2 + h3 + h4);
      let ph = 0, pm = 0, seg = 0;
      for (let i = 0; i < len && i0 + i < out.length; i++) {
        const uu = i / len;
        while (seg < pts.length - 2 && uu > pts[seg + 1][0]) seg++;
        const a = pts[seg], b = pts[seg + 1];
        let k = clamp((uu - a[0]) / (b[0] - a[0] || 1), 0, 1);
        k = lerp(k, k * k * (3 - 2 * k), 0.7); // round the corners of the contour
        let f = a[1] * Math.pow(b[1] / a[1], k); // glide evenly in pitch, not in Hz
        if (n.fmRate) {
          pm += (TAU * n.fmRate) / sr;
          f *= 1 + n.fmDepth * Math.sin(pm);
        }
        ph += (TAU * f) / sr;
        let env = i < att ? i / att : i > len - rel ? (len - i) / rel : 1;
        env = env * env * (3 - 2 * env);
        let s = Math.sin(ph);
        if (h2) s += h2 * Math.sin(2 * ph);
        if (h3) s += h3 * Math.sin(3 * ph);
        if (h4) s += h4 * Math.sin(4 * ph);
        out[i0 + i] += s * env * norm;
      }
    }
    let peak = 0;
    for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
    const gain = peak > 0 ? 0.82 / peak : 1;
    for (let i = 0; i < out.length; i++) out[i] *= gain;
    return out;
  };

  /* ---------- analysis ---------- */

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, ang = -TAU / size;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += size) {
        let cr = 1, ci = 0;
        for (let j = 0; j < half; j++) {
          const a = i + j, b = a + half;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = nr;
        }
      }
    }
  }

  /* Returns a width x height grid of ink densities 0..1, low frequencies at
     the bottom. `win` samples per analysis frame, zero-padded for smoothness. */
  FG.sonogram = function (samples, sr, width, height, fmax) {
    const win = 512, size = 1024;
    const hann = new Float32Array(win);
    for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos((TAU * i) / (win - 1));
    const re = new Float32Array(size), im = new Float32Array(size);
    const grid = new Float32Array(width * height);
    const bins = Math.min(size / 2, Math.floor((fmax / sr) * size));
    let peak = 1e-9;
    const col = new Float32Array(bins);
    for (let x = 0; x < width; x++) {
      const centre = Math.floor((x / (width - 1)) * (samples.length - 1));
      re.fill(0); im.fill(0);
      for (let i = 0; i < win; i++) {
        const s = centre - win / 2 + i;
        re[i] = s >= 0 && s < samples.length ? samples[s] * hann[i] : 0;
      }
      fft(re, im);
      for (let b = 0; b < bins; b++) col[b] = Math.hypot(re[b], im[b]);
      for (let y = 0; y < height; y++) {
        const fb = ((height - 1 - y) / (height - 1)) * (bins - 1);
        const b0 = Math.floor(fb), b1 = Math.min(bins - 1, b0 + 1);
        const v = lerp(col[b0], col[b1], fb - b0);
        grid[y * width + x] = v;
        if (v > peak) peak = v;
      }
    }
    const floorDb = -36;
    for (let i = 0; i < grid.length; i++) {
      const db = 20 * Math.log10(grid[i] / peak + 1e-9);
      grid[i] = Math.pow(clamp((db - floorDb) / -floorDb, 0, 1), 1.35);
    }
    return grid;
  };

  /* How open the bill is at time t (seconds into the song), 0..1. */
  FG.gape = function (song, t) {
    let open = 0;
    for (const n of song.notes) {
      if (t < n.t - 0.03 || t > n.t + n.d + 0.05) continue;
      const k = t < n.t ? (t - (n.t - 0.03)) / 0.03 : t > n.t + n.d ? 1 - (t - n.t - n.d) / 0.05 : 1;
      open = Math.max(open, k * n.a);
    }
    return open;
  };
})();
