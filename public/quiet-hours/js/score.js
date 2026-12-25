/* Quiet Hours: the score.

   A nocturne in E flat, 12/8, for twenty-four flats. One dotted quarter lasts
   exactly one second, so the grandfather clock is the conductor.

   Everything here is arithmetic on the bar number, and the bar number comes
   from the time of day. Two people who open the page at the same moment, in
   two different cities, are hearing the same bar.

   An event is { g, d, k, m, v }: position and length in sixteenths (24 to the
   bar), the name of a sound in synth.js, a MIDI pitch and a loudness 0..1.
   Sung and bowed parts send one event per bar holding a list of `notes`. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});

  const BAR = 4;
  const SIX = BAR / 24;

  /* ---------- chance, but the same chance for everybody ---------- */

  function hash(a, b, c) {
    let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2545f491) ^ Math.imul((c | 0) + 1, 0x27d4eb2f);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function dice(bar, salt) {
    let i = 0;
    const f = () => hash(bar, salt, i++);
    f.int = (n) => Math.floor(f() * n);
    f.pick = (a) => a[Math.floor(f() * a.length)];
    return f;
  }

  /* ---------- harmony ---------- */

  // Pitch classes: C is 0, E flat is 3. `tones` runs from the most telling
  // note of the chord (its third) to the least.
  const MAJ = [3, 5, 7, 8, 10, 0, 2];
  const ABMAJ = [8, 10, 0, 1, 3, 5, 7];
  const ABMIN = [8, 10, 11, 1, 3, 5, 7];
  const ch = (name, bass, tones, scale) => ({ name, bass, tones, scale: scale || MAJ });
  const C = {
    Eb: ch('E♭maj9', 3, [7, 2, 5, 10]),
    Cm: ch('Cm9', 0, [3, 10, 2, 7]),
    Ab: ch('A♭maj9', 8, [0, 7, 10, 3]),
    Ab6: ch('A♭6/9', 8, [0, 5, 10, 3]),
    Abm: ch('A♭m6', 8, [11, 5, 10, 3], ABMIN),
    Gm: ch('Gm7', 7, [10, 5, 2, 0]),
    C7: ch('C7♭9', 0, [4, 10, 1, 7], [0, 1, 4, 5, 7, 8, 10]),
    Fm: ch('Fm9', 5, [8, 3, 7, 0]),
    Bbs: ch('B♭13sus', 10, [3, 8, 0, 7]),
    Bb: ch('B♭13', 10, [2, 8, 0, 7]),
    Bbm: ch('B♭m9', 10, [1, 8, 0, 5], ABMAJ),
    Eb7: ch('E♭13', 3, [7, 1, 0, 5], ABMAJ),
    Db9: ch('D♭9', 1, [5, 11, 3, 8], ABMIN),
    EbBb: ch('E♭/B♭', 10, [7, 0, 5, 3]),
    F13: ch('F13', 5, [9, 3, 7, 2], [5, 7, 9, 10, 0, 2, 3]),
    Bbf9: ch('B♭7♭9', 10, [2, 8, 11, 5], [3, 5, 7, 8, 10, 11, 2]),
    Eb6: ch('E♭6/9', 3, [7, 0, 5, 10])
  };
  const FORM = [
    [C.Eb],
    [C.Cm],
    [C.Ab],
    [C.Abm],
    [C.Gm],
    [C.C7],
    [C.Fm],
    [C.Bbs, C.Bb],
    [C.Eb],
    [C.Bbm, C.Eb7],
    [C.Ab6],
    [C.Abm, C.Db9],
    [C.EbBb],
    [C.Cm, C.F13],
    [C.Fm, C.Bbf9],
    [C.Eb6]
  ];

  /* ---------- the tune ---------- */

  // The one melody in the building. Nobody taught it to anybody. It is handed
  // from window to window, two bars at a time. [eighth, length, pitch]
  const TUNE = [
    [
      [0, 3, 67],
      [3, 2, 70],
      [5, 1, 72],
      [6, 6, 70]
    ],
    [
      [0, 3, 67],
      [3, 2, 63],
      [5, 1, 65],
      [6, 5, 67]
    ],
    [
      [0, 3, 72],
      [3, 2, 75],
      [5, 1, 77],
      [6, 3, 75],
      [9, 3, 72]
    ],
    [
      [0, 6, 71],
      [6, 3, 70],
      [9, 2, 68]
    ],
    [
      [0, 3, 70],
      [3, 2, 74],
      [5, 1, 75],
      [6, 6, 74]
    ],
    [
      [0, 4, 73],
      [4, 2, 72],
      [6, 3, 70],
      [9, 2, 67]
    ],
    [
      [0, 3, 68],
      [3, 2, 72],
      [5, 1, 70],
      [6, 3, 68],
      [9, 3, 67]
    ],
    [
      [0, 6, 65],
      [9, 1, 65],
      [10, 1, 67],
      [11, 1, 68]
    ],
    [
      [0, 3, 70],
      [3, 5, 79],
      [8, 1, 77],
      [9, 3, 75]
    ],
    [
      [0, 3, 73],
      [3, 2, 77],
      [5, 1, 75],
      [6, 5, 72]
    ],
    [
      [0, 3, 72],
      [3, 5, 80],
      [8, 1, 79],
      [9, 3, 77]
    ],
    [
      [0, 6, 75],
      [6, 3, 73],
      [9, 3, 71]
    ],
    [
      [0, 3, 70],
      [3, 2, 75],
      [5, 1, 79],
      [6, 5, 82],
      [11, 1, 80]
    ],
    [
      [0, 3, 79],
      [3, 3, 75],
      [6, 3, 74],
      [9, 2, 72]
    ],
    [
      [0, 3, 68],
      [3, 2, 72],
      [5, 1, 75],
      [6, 3, 74],
      [9, 3, 71]
    ],
    [[0, 8, 70]]
  ];

  // MIDI note of pitch class `pc` closest to `around`.
  const near = (pc, around) => Math.round((around - pc) / 12) * 12 + pc;
  // The chord's tones folded into the octave that starts at `lo`, low to high.
  const fold = (c, lo, count) =>
    c.tones
      .slice(0, count || 4)
      .map((pc) => lo + ((((pc - lo) % 12) + 12) % 12))
      .sort((a, b) => a - b);
  // The chord without any two tones a semitone apart: for sounds that sustain.
  const calm = (c) => {
    const kept = [];
    for (const pc of c.tones) if (kept.every((q) => ![1, 11].includes(Math.abs(q - pc)))) kept.push(pc);
    return kept;
  };
  const soft = (c, lo, count) =>
    calm(c)
      .slice(0, count || 4)
      .map((pc) => lo + ((((pc - lo) % 12) + 12) % 12))
      .sort((a, b) => a - b);
  // Two octaves of calm chord, for running up and down.
  const run = (c, lo) => soft(c, lo).concat(soft(c, lo + 12));
  // Closest note of the chord's scale, optionally moved by `step` scale steps.
  function scaleNote(c, m, step) {
    const all = [];
    for (let k = 24; k < 108; k++) if (c.scale.includes(k % 12)) all.push(k);
    let best = 0;
    for (let i = 0; i < all.length; i++) if (Math.abs(all[i] - m) < Math.abs(all[best] - m)) best = i;
    return all[Math.max(0, Math.min(all.length - 1, best + (step || 0)))];
  }

  const tuneNotes = (b, shift, v) => TUNE[b].map(([p, l, m]) => ({ g: p * 2, d: l * 2, m: m + (shift || 0), v: v || 0.8 }));

  /* ---------- a real conversation in Morse ---------- */

  const CODE = {
    A: '.-',
    B: '-...',
    C: '-.-.',
    D: '-..',
    E: '.',
    F: '..-.',
    G: '--.',
    H: '....',
    I: '..',
    J: '.---',
    K: '-.-',
    L: '.-..',
    M: '--',
    N: '-.',
    O: '---',
    P: '.--.',
    Q: '--.-',
    R: '.-.',
    S: '...',
    T: '-',
    U: '..-',
    V: '...-',
    W: '.--',
    X: '-..-',
    Y: '-.--',
    Z: '--..'
  };
  function morse(text, padTo) {
    const marks = [];
    let at = 0;
    for (const ch of text) {
      if (ch === ' ') {
        at += 4;
        continue;
      }
      for (const s of CODE[ch]) {
        const d = s === '-' ? 3 : 1;
        marks.push([at, d]);
        at += d + 1;
      }
      at += 2;
    }
    return { marks, length: Math.max(at, padTo) };
  }
  // The commander's half, then the half that comes back from Iceland.
  const SENT = morse('GOOD NIGHT', 120);
  const HEARD = morse('GODA NOTT', 96);
  const AIR = SENT.length + HEARD.length;

  /* ---------- who has the tune ---------- */

  const CARRIERS = ['cello', 'shower', 'trumpet', 'ghost', 'cradle', 'gramophone', 'tent'];
  const FILLERS = ['trumpet', 'shower', 'ghost'];
  const SPARKS = ['astronomer', 'cradle', 'tent'];

  /* ---------- the twenty-four parts ---------- */

  const P = {};

  P.clock = () => [
    { g: 0, k: 'tick', v: 0.85 },
    { g: 6, k: 'tock', v: 0.7 },
    { g: 12, k: 'tick', v: 0.8 },
    { g: 18, k: 'tock', v: 0.7 }
  ];

  P.astronomer = (x) => {
    const r = x.r,
      out = [];
    const pool = run(x.c0, 79),
      pool2 = run(x.c1, 79);
    if (x.spark) {
      // Dotted eighths against the lilt of the bar: stars keep their own time.
      const start = r.pick([0, 3, 6]),
        n = 4 + r.int(3),
        up = r() < 0.62;
      let i = up ? r.int(2) : 4 + r.int(2);
      for (let k = 0; k < n; k++) {
        const g = start + k * 3;
        if (g > 23) break;
        const p = g < 12 ? pool : pool2;
        out.push({ g, d: 6, k: 'star', m: p[Math.max(0, Math.min(p.length - 1, i))], v: 0.5 + 0.3 * r() });
        i += up ? 1 : -1;
        if (r() < 0.2) i += up ? 1 : -1;
      }
    } else {
      const g = r.pick([9, 15, 21]);
      out.push({ g, d: 6, k: 'star', m: r.pick(g < 12 ? pool : pool2), v: 0.4 });
    }
    return out;
  };

  P.novelist = (x) => {
    // Words of believable length at about seventy words a minute.
    const r = x.r,
      out = [],
      second = x.bar % 2 === 1;
    let g = second ? r.int(2) : 2 + r.int(3);
    const end = second ? 18 : 23;
    while (g < end) {
      let len = 2 + r.int(6);
      if (x.n > 14) len = Math.min(len, 4);
      for (let i = 0; i < len && g < end; i++, g++) {
        out.push({ g, d: 1, k: 'key', m: r.int(6), v: (i === 0 ? 0.75 : 0.45) + 0.2 * r() });
      }
      if (g < end) out.push({ g, d: 1, k: 'space', m: r.int(2), v: 0.5 });
      g += 1 + r.int(x.n > 14 ? 5 : 3);
    }
    if (second) {
      out.push({ g: 18, d: 6, k: 'ding', v: 0.6 });
      out.push({ g: 21, d: 3, k: 'carriage', v: 0.6 });
    }
    return out;
  };

  P.leak = (x) => {
    // Three pots, three periods. They agree with each other about once a minute.
    const out = [],
      base = x.bar * 24;
    const pots = [
      [10, 0, 75, 0],
      [14, 5, 70, 1],
      [22, 9, 82, 2]
    ];
    for (const [period, phase, around, pot] of pots) {
      if (x.n > 16 && pot === 1) continue;
      for (let g = 0; g < 24; g++) {
        if ((base + g + phase) % period !== 0) continue;
        const c = g < 12 ? x.c0 : x.c1;
        const pc = c.tones[(pot + Math.floor((base + g) / period)) % 4];
        out.push({ g, d: 3, k: 'drip', m: near(pc, around), pot, v: 0.55 + 0.25 * x.r() });
      }
    }
    return out.sort((a, b) => a.g - b.g);
  };

  P.ghost = (x) => {
    if (x.tune) return [{ g: 0, d: 24, k: 'theremin', notes: tuneNotes(x.b, x.b < 8 ? 12 : 0, 0.75) }];
    if (!x.fill && x.n > 2) return [];
    const a = near(calm(x.c0)[0], 80),
      b = near(calm(x.c1)[1], 82);
    return [
      {
        g: 0,
        d: 24,
        k: 'theremin',
        notes: [
          { g: 2, d: 10, m: a, v: 0.4 },
          { g: 12, d: 10, m: b, v: 0.45 }
        ]
      }
    ];
  };

  P.trumpet = (x) => {
    if (x.tune) return [{ g: 0, d: 24, k: 'trumpet', notes: tuneNotes(x.b, 0, 0.8) }];
    if (x.bar % 2 === 0 || (!x.fill && x.n > 3)) return [];
    // A small answer, once the tune has finished its sentence.
    const r = x.r,
      top = near(x.c1.tones[r.int(3)], 74);
    const shapes = [
      [2, 1, 0],
      [0, 1, 2, 1],
      [-1, 0, 2],
      [3, 2, 0]
    ];
    const s = r.pick(shapes),
      notes = [];
    let g = 12 + 2 * r.int(2);
    s.forEach((step, i) => {
      const last = i === s.length - 1,
        d = last ? 24 - g - 1 : 2;
      if (g < 23) notes.push({ g, d: Math.max(1, d), m: scaleNote(x.c1, top, step), v: 0.55 });
      g += 2;
    });
    return [{ g: 0, d: 24, k: 'trumpet', notes }];
  };

  P.piano = (x) => {
    const out = [],
      thin = x.n > 9;
    // Left hand: bass, chord, chord. It is how nocturnes breathe.
    for (let beat = 0; beat < 4; beat++) {
      const c = beat < 2 ? x.c0 : x.c1,
        g = beat * 6;
      const root = near(c.bass, x.has('bass') ? 48 : 40);
      const low = beat % 2 === 0 ? root : near((c.bass + 7) % 12, root);
      const voic = soft(c, 55, 3);
      if (thin && beat % 2 === 1) {
        out.push({ g: g + 2, d: 4, k: 'piano', m: voic[1], v: 0.24, hand: 0 });
        continue;
      }
      out.push({ g, d: 6, k: 'piano', m: low, v: beat === 0 ? 0.52 : 0.42, hand: 0 });
      out.push({ g: g + 2, d: 3, k: 'piano', m: voic[0], v: 0.27, hand: 0 });
      out.push({ g: g + 2, d: 3, k: 'piano', m: voic[2], v: 0.27, hand: 0 });
      out.push({ g: g + 4, d: 3, k: 'piano', m: voic[1], v: 0.22, hand: 0 });
      if (!thin) out.push({ g: g + 4, d: 3, k: 'piano', m: voic[2], v: 0.2, hand: 0 });
    }
    if (x.tune) {
      for (const n of tuneNotes(x.b, 0, 0.62)) out.push({ ...n, k: 'piano', hand: 1 });
    } else if (x.bar % 2 === 1 || x.n < 4) {
      // Right hand: a few notes in the gap at the end of the bar.
      const pool = fold(x.c1, 74),
        r = x.r,
        st = r.pick([12, 14, 16]);
      const up = r() < 0.5;
      for (let i = 0; i < 3; i++) {
        const g = st + i * 2 + (i === 2 ? r.int(2) * 2 : 0);
        if (g < 24) out.push({ g, d: 4, k: 'piano', m: pool[up ? i : 3 - i], v: 0.32, hand: 1 });
      }
    }
    return out;
  };

  P.cello = (x) => {
    if (x.tune) return [{ g: 0, d: 24, k: 'cello', notes: tuneNotes(x.b, -12, 0.85) }];
    // Otherwise the inside of the chord, one long bow at a time.
    const at = 53,
      a = near(x.c0.tones[x.bar % 2], at),
      notes = [];
    if (x.c0 === x.c1) notes.push({ g: 0, d: 22, m: a, v: 0.5 });
    else {
      let b = near(x.c1.tones[0], a),
        b2 = near(x.c1.tones[1], a);
      notes.push({ g: 0, d: 12, m: a, v: 0.5 });
      notes.push({ g: 12, d: 11, m: Math.abs(b - a) <= Math.abs(b2 - a) ? b : b2, v: 0.5 });
    }
    return [{ g: 0, d: 24, k: 'cello', notes }];
  };

  P.tap = (x) => {
    const pat = [
      ['h0', 't4', 't5', 'H6', 't10', 't16', 't17', 'H18', 't22'],
      ['t4', 't5', 'H6', 't8', 't10', 'h12', 't16', 't17', 'H18'],
      ['h0', 't4', 't5', 'H6', 't10', 't16', 't17', 'H18', 't22'],
      ['t4', 'H6', 't10', 't12', 't13', 't14', 't15', 't16', 't17', 'H18', 'h20', 'H22']
    ][x.bar % 4];
    return pat.map((p) => {
      const kind = p[0],
        g = +p.slice(1);
      return {
        g,
        d: 1,
        k: kind === 't' ? 'toe' : 'heel',
        m: g % 4,
        v: kind === 'H' ? 0.85 : kind === 'h' ? 0.6 : 0.42,
        foot: (g >> 1) % 2
      };
    });
  };

  P.broom = (x) => {
    const pat = [
      [0, 12],
      [0, 10, 12],
      [0, 12],
      [0, 10, 12, 20, 22]
    ][x.bar % 4];
    return pat.map((g) => ({ g, d: 3, k: 'thud', v: g % 12 === 0 ? 0.9 : 0.6 }));
  };

  P.knitter = (x) => {
    const out = [];
    for (let g = 0; g < 24; g += 2) {
      const pos = (g / 2) % 3;
      if (x.n > 12 && pos === 1 && g % 12 !== 2) continue;
      out.push({ g, d: 1, k: 'needle', m: (g / 2) % 4, v: [0.7, 0.32, 0.5][pos] });
    }
    return out;
  };

  P.pingpong = (x) => {
    // Every eighth bar one of them misses, and the ball does what balls do.
    const miss = x.bar % 8 === 7,
      loser = Math.floor(x.bar / 8) % 2,
      out = [];
    for (let beat = 0; beat < (miss ? 2 + loser : 4); beat++) {
      const side = beat % 2;
      out.push({ g: beat * 6, d: 1, k: 'bat', side, m: beat, v: 0.75 });
      out.push({ g: beat * 6 + 4, d: 1, k: 'table', side: 1 - side, m: beat, v: 0.5 });
    }
    if (miss) {
      let g = loser ? 18 : 12,
        gap = loser ? 1.7 : 2.6,
        v = 0.7;
      while (g < 23.4 && gap > 0.22) {
        out.push({ g, d: 1, k: 'floor', side: loser, m: 0, v });
        g += gap;
        gap *= 0.74;
        v *= 0.88;
      }
    }
    return out;
  };

  P.shower = (x) => {
    if (x.tune) return [{ g: 0, d: 24, k: 'tenor', notes: tuneNotes(x.b, -12, 0.85) }];
    if (x.bar % 2 === 0 || (!x.fill && x.n > 3)) return [];
    const a = near(calm(x.c0)[0], 62),
      b = near(calm(x.c1)[1], 60);
    return [
      {
        g: 0,
        d: 24,
        k: 'tenor',
        notes: [
          { g: 6, d: 6, m: a, v: 0.42 },
          { g: 12, d: 10, m: b, v: 0.45 }
        ]
      }
    ];
  };

  P.fish = (x) => {
    const r = x.r,
      out = [],
      n = x.n > 14 ? 2 : 3 + r.int(2);
    for (let i = 0; i < n; i++) {
      out.push({ g: r.int(22) + r() * 0.5, d: 2, k: 'bubbles', m: r.int(6), v: 0.35 + 0.4 * r() });
    }
    if (x.bar % 2 === 1) out.push({ g: 15, d: 3, k: 'glub', m: 0, v: 0.7 });
    return out.sort((a, b) => a.g - b.g);
  };

  P.glasses = (x) => {
    const a = soft(x.c0, 72),
      b = soft(x.c1, 72),
      i = x.bar % 2,
      last = a.length - 1;
    return [
      { g: 0, d: x.c0 === x.c1 ? 20 : 11, k: 'glass', m: a[1], glass: 1, v: 0.6 },
      { g: 6, d: x.c0 === x.c1 ? 18 : 8, k: 'glass', m: a[i ? 0 : last], glass: i ? 0 : last, v: 0.45 },
      { g: 14, d: 10, k: 'glass', m: b[i ? b.length - 1 : 0], glass: i ? b.length - 1 : 0, v: 0.5 }
    ];
  };

  P.cradle = (x) => {
    const out = [];
    if (x.tune) {
      for (const n of tuneNotes(x.b, 12, 0.7)) out.push({ ...n, k: 'musicbox' });
      for (const beat of [1, 3]) {
        const c = beat < 2 ? x.c0 : x.c1,
          v = fold(c, 67);
        out.push({ g: beat * 6, d: 3, k: 'musicbox', m: v[0], v: 0.3 });
        out.push({ g: beat * 6 + 2, d: 3, k: 'musicbox', m: v[2], v: 0.26 });
      }
      return out;
    }
    const r = x.r,
      a = run(x.c0, 79),
      b = run(x.c1, 79);
    if (x.spark) {
      const seq = r.pick([
        [0, 1, 2, 3, 2, 1],
        [3, 2, 1, 0, 1, 2],
        [0, 2, 1, 3, 2, 0]
      ]);
      const st = r.pick([0, 12]);
      seq.forEach((i, k) => out.push({ g: st + k * 2, d: 4, k: 'musicbox', m: (st ? b : a)[i], v: 0.42 - k * 0.02 }));
    } else out.push({ g: r.pick([6, 18]), d: 4, k: 'musicbox', m: r.pick(b.slice(0, 4)), v: 0.3 });
    return out;
  };

  P.snorer = (x) => {
    const m = near(x.c0.bass, 39);
    return x.bar % 2 === 0 ? [{ g: 0, d: 22, k: 'snore', m, v: 0.8 }] : [{ g: 1, d: 16, k: 'whew', m: near(x.c0.tones[0], 74), v: 0.55 }];
  };

  P.dog = (x) => {
    const out = [],
      keen = x.finale || (x.has('trumpet') && x.bar % 4 === 1);
    if (x.bar % 4 === 3 || keen) {
      out.push({ g: 12, d: 11, k: 'howl', m: near(calm(x.c1)[x.bar % 8 === 3 ? 0 : 1], 69), v: 0.7 });
    } else if (x.bar % 8 === 4) {
      out.push({ g: 10, d: 1, k: 'woof', m: 0, v: 0.6 }, { g: 12, d: 1, k: 'woof', m: 1, v: 0.75 });
    } else if (x.bar % 8 === 1 || x.first) out.push({ g: 18, d: 1, k: 'woof', m: 2, v: 0.5 });
    return out;
  };

  P.morse = (x) => {
    const out = [],
      base = (x.bar * 24) % AIR;
    for (const [msg, from, kind] of [
      [SENT, 0, 'beep'],
      [HEARD, SENT.length, 'faraway']
    ]) {
      for (const [at, d] of msg.marks) {
        const g = (from + at - base + AIR) % AIR;
        if (g < 24) out.push({ g, d, k: kind, m: kind === 'beep' ? 82 : 77, v: kind === 'beep' ? 0.6 : 0.5 });
      }
    }
    return out.sort((a, b) => a.g - b.g);
  };

  P.gramophone = (x) => {
    const lead = x.tune,
      r = [];
    // On the last bar of eight the needle jumps, always in the same place.
    const skip = x.bar % 8 === 7;
    let top;
    if (skip) {
      const m = TUNE[x.b][0][2];
      top = [0, 6, 12].map((g) => ({ g, d: 5, m, v: 0.7 })).concat([{ g: 18, d: 5, m: near(calm(x.c1)[0], m), v: 0.6 }]);
      for (const g of [6, 12, 18]) r.push({ g, d: 2, k: 'skip', v: 0.6 });
    } else if (lead) top = tuneNotes(x.b, 0, 0.8);
    else {
      top = [
        { g: 0, d: 12, m: near(calm(x.c0)[1], 70), v: 0.5 },
        { g: 12, d: 11, m: near(calm(x.c1)[2], 70), v: 0.5 }
      ];
    }
    const under = (i) =>
      top.map((n) => {
        const t = soft(n.g < 12 ? x.c0 : x.c1, 56);
        return { ...n, m: t[Math.min(t.length - 1, i)], v: n.v * 0.7 };
      });
    r.push({ g: 0, d: 24, k: 'orchestra', notes: top, second: under(2), third: under(0), lead });
    return r.sort((a, b) => a.g - b.g);
  };

  P.plants = (x) => {
    const pat = x.bar % 4 === 3 ? [4, 10, 14, 16] : x.bar % 2 ? [4, 16, 22] : [4, 16];
    return pat.map((g, i) => ({ g, d: 1, k: 'spray', m: i % 3, v: g % 12 === 4 ? 0.65 : 0.45 }));
  };

  P.tent = (x) => {
    const r = x.r,
      out = [];
    if (x.tune) {
      // Six years old, and nearly right.
      const notes = tuneNotes(x.b, 12, 0.6),
        wrong = r.int(notes.length);
      notes.forEach((n, i) => {
        if (i === wrong && n.d >= 4 && n.g > 0) {
          out.push({ ...n, k: 'toypiano', d: 2, m: scaleNote(n.g < 12 ? x.c0 : x.c1, n.m, r() < 0.5 ? 1 : -1), v: 0.55, oops: true });
          out.push({ ...n, k: 'toypiano', g: n.g + 2, d: n.d - 2, v: 0.65 });
        } else out.push({ ...n, k: 'toypiano' });
      });
      return out;
    }
    // Repeating whatever came through the wall, one step behind.
    const heard = TUNE[x.b].filter((n, i) => i % 2 === 0);
    for (const [p, , m] of heard) {
      if (p * 2 + 2 > 23 || (!x.spark && r() < 0.6)) continue;
      out.push({ g: p * 2 + 2, d: 2, k: 'toypiano', m: m + 12, v: x.spark ? 0.42 : 0.28 });
    }
    if (!out.length) out.push({ g: 14, d: 2, k: 'toypiano', m: near(x.c1.tones[0], 82), v: 0.3 });
    return out;
  };

  P.bass = (x) => {
    const r = x.r,
      out = [],
      root = near(x.c0.bass, 37),
      next = near(x.next.bass, 37);
    out.push({ g: 0, d: 10, k: 'pizz', m: root, v: 0.85 });
    if (x.c0 !== x.c1) out.push({ g: 12, d: 9, k: 'pizz', m: near(x.c1.bass, root), v: 0.75 });
    else out.push({ g: 12, d: 8, k: 'pizz', m: near((x.c0.bass + 7) % 12, root), v: 0.65 });
    if (x.bar % 4 === 3) {
      out.push({ g: 18, d: 3, k: 'pizz', m: scaleNote(x.c1, next, next > root ? -2 : 2), v: 0.6 });
      out.push({ g: 22, d: 2, k: 'pizz', m: next + (next > root ? -1 : 1), v: 0.55 });
    } else if (r() < 0.55) out.push({ g: 22, d: 2, k: 'pizz', m: scaleNote(x.c1, next, r() < 0.5 ? -1 : 1), v: 0.5 });
    return out;
  };

  P.accordion = (x) => {
    const few = x.has('piano') || x.n > 10,
      out = [];
    const a = soft(x.c0, 58, few ? 2 : 3),
      b = soft(x.c1, 58, few ? 2 : 3);
    out.push({ g: 0, d: 12, k: 'reeds', chord: a, v: 0.55, push: 1 });
    out.push({ g: 12, d: 11.5, k: 'reeds', chord: b, v: 0.6, push: -1 });
    if (x.bar % 8 === 6 || x.first) out.push({ g: 12, d: 12, k: 'kettle', m: near(x.c1.tones[3], 94), v: 0.4 });
    return out;
  };

  /* ---------- the band by day ---------- */

  // After seven the same sixteen bars have their boots on: eight steps to the bar
  // instead of four, and the tune goes round among the toys. Four who are not any
  // of the neighbours, so nobody has to be at home for them to play.
  const BAND = {};
  // Two rounds of sixteen bars, two bars at a time: who has the tune, whether the
  // drum marches along, and how much of the rest there is. It has to be able to go on all day,
  // so every now and then most of them put their instruments down.
  const PROGRAMME = [
    [['pan', 0], 1, 1],
    [['pan', 0], 1, 1],
    [['toypiano', 12], 1, 1],
    [['toypiano', 12], 1, 1],
    [['la', 12], 0, 1],
    [['marimba', 0], 0, 1],
    [['glock', 24], 1, 1],
    [['pan', 0, 'glock', 24], 1, 1],
    [['marimba', 0], 0, 0.6],
    [['harp', 12], 0, 0.6],
    [[], 0, 0.6],
    [['toypiano', 12], 0, 0.8],
    [['pan', 0, 'la', 12], 1, 1],
    [['glock', 24], 1, 1],
    [['toypiano', 12, 'pan', 0], 1, 1],
    [['la', 12, 'glock', 24], 1, 1]
  ];
  const programme = (x) => PROGRAMME[(((x.bar >> 1) % 16) + 16) % 16];
  const LOUD = { pan: 0.92, toypiano: 0.52, la: 0.6, marimba: 0.56, glock: 0.62, harp: 0.66 };
  // Where the twelve eighths of a bar go when somebody marches to them.
  const boots = (e) => Math.floor(e / 3) * 6 + [0, 3, 5][e % 3];

  BAND.drum = (x) => {
    if (programme(x)[1] || x.parade) return [0, 12].map((g) => ({ g, d: 12, k: 'march', v: 0.5 }));
    // only a finger on the rim
    return [0, 6, 12, 18].map((g) => ({ g: g + 5, d: 1, k: 'needle', m: g % 4, v: 0.4 }));
  };
  BAND.oom = (x) =>
    [0, 6, 12, 18].map((g) => {
      const c = g < 12 ? x.c0 : x.c1,
        root = near(c.bass, 43),
        m = g % 12 === 0 ? root : near((c.bass + 7) % 12, root - 2),
        soft = programme(x)[2] < 1;
      return { g, d: 3, k: soft ? 'pizz' : 'toot', m, v: soft ? 0.4 : g % 12 ? 0.52 : 0.64 };
    });
  BAND.pah = (x) => {
    const out = [],
      v = 0.34 * programme(x)[2];
    for (const g of [3, 9, 15, 21]) for (const m of soft(g < 12 ? x.c0 : x.c1, 62, 3)) out.push({ g, d: 2, k: 'marimba', m, v });
    // and a small stumble into the next line
    if (x.bar % 4 === 3) out.push({ g: 23, d: 1, k: 'marimba', m: near(x.next.bass, 67) + 1, v: 0.3 });
    return out;
  };
  BAND.tune = (x) => {
    const out = [],
      who = programme(x)[0];
    for (let i = 0; i < who.length; i += 2) {
      const k = who[i],
        up = who[i + 1],
        v = LOUD[k] * (i ? 0.7 : 1),
        put = (g, m, q) => g < 24 && out.push({ g, d: 3, k, m: m + up, v: v * q });
      for (const [e, l, m] of TUNE[x.b]) {
        const g = boots(e),
          d = boots(e + l) - g;
        put(g, m, 1);
        if (i || d < 6) continue;
        // On a toy a long note is over too soon, so it is played again, with a turn in it.
        const c = g + 3 < 12 ? x.c0 : x.c1,
          way = x.r();
        put(g + 3, m, 0.6);
        put(g + 5, way < 0.4 ? scaleNote(c, m, 1) : way < 0.7 ? scaleNote(c, m, -1) : m, 0.5);
        if (d >= 12) {
          const l2 = g + 6 < 12 ? x.c0 : x.c1;
          put(g + 6, m, 0.85);
          put(g + 9, scaleNote(l2, m, 2), 0.6);
          if (d > 12) put(g + 12, m, 0.8);
        }
      }
    }
    return out;
  };

  /* ---------- the performance ---------- */

  const RESIDENTS = Object.keys(P);
  const SALT = {};
  RESIDENTS.concat(Object.keys(BAND)).forEach((id, i) => {
    SALT[id] = 101 + i * 37;
  });

  // Holds who is awake and works out, bar by bar, what each of them plays.
  // A bar's events are decided once and then kept, because the audio and the
  // drawings both read them and have to agree.
  class Performance {
    constructor() {
      this.awake = new Set();
      this.finale = false;
      this.parade = false; // somebody is marching up and down outside
      this.solo = null; // bar -> id that insists on the tune (just woken)
      this.store = new Map(); // bar -> { roles, parts: Map }
    }
    bar(t) {
      return Math.floor(t / BAR);
    }

    _slot(bar) {
      let s = this.store.get(bar);
      if (!s) {
        s = { roles: null, parts: new Map() };
        this.store.set(bar, s);
        if (this.store.size > 12) {
          const old = [...this.store.keys()].sort((a, b) => a - b).slice(0, this.store.size - 10);
          for (const k of old) if (k < bar - 3) this.store.delete(k);
        }
      }
      return s;
    }

    roles(bar) {
      const slot = this._slot(bar);
      if (slot.roles) return slot.roles;
      const phrase = Math.floor(bar / 2);
      const up = CARRIERS.filter((id) => this.awake.has(id));
      let tune = null;
      if (this.solo && phrase <= this.solo.phrase && this.awake.has(this.solo.id)) tune = this.solo.id;
      else if (up.length) tune = up[phrase % up.length];
      else if (this.awake.has('piano')) tune = 'piano';
      const fills = FILLERS.filter((id) => this.awake.has(id) && id !== tune);
      const sparks = SPARKS.filter((id) => this.awake.has(id) && id !== tune);
      slot.roles = {
        tune,
        fill: fills.length ? fills[(phrase + 1) % fills.length] : null,
        spark: sparks.length ? sparks[bar % sparks.length] : null
      };
      return slot.roles;
    }

    events(id, bar, opts) {
      const slot = this._slot(bar);
      if (slot.parts.has(id)) return slot.parts.get(id);
      const roles = this.roles(bar),
        b = ((bar % 16) + 16) % 16,
        form = FORM[b],
        next = FORM[(b + 1) % 16];
      const carrier = CARRIERS.includes(id);
      const x = {
        bar,
        b,
        r: dice(bar, SALT[id]),
        n: this.awake.size,
        c0: form[0],
        c1: form[1] || form[0],
        next: next[0],
        tune: roles.tune === id || (carrier && (this.finale || !!(opts && opts.joining))),
        fill: roles.fill === id,
        spark: roles.spark === id,
        finale: this.finale,
        parade: this.parade,
        first: !!(opts && opts.first),
        has: (o) => this.awake.has(o)
      };
      const list = (P[id] || BAND[id])(x);
      list.sort((a, c) => a.g - c.g);
      slot.parts.set(id, list);
      return list;
    }

    wake(id, t) {
      const bar = this.bar(t);
      this.awake.add(id);
      for (const [k, s] of this.store) {
        if (k >= bar) s.parts.delete(id);
        if (k > bar) {
          s.roles = null;
          s.parts.clear();
        }
      }
      // Whoever has just been woken gets the tune until the phrase after next.
      if (CARRIERS.includes(id)) this.solo = { id, phrase: Math.floor(bar / 2) + 1 };
      this.events(id, bar, { joining: true, first: true });
    }
    sleep(id, t) {
      const bar = this.bar(t);
      this.awake.delete(id);
      for (const [k, s] of this.store)
        if (k > bar) {
          s.roles = null;
          s.parts.clear();
        }
    }
    setFinale(on, t) {
      this.finale = on;
      this.turn(t);
    }
    setParade(on, t) {
      this.parade = on;
      this.turn(t);
    }
    // From the next bar on everything is decided again.
    turn(t) {
      const bar = this.bar(t);
      for (const [k, s] of this.store)
        if (k > bar) {
          s.roles = null;
          s.parts.clear();
        }
    }
  }

  QH.BAR = BAR;
  QH.SIX = SIX;
  QH.hash = hash;
  QH.dice = dice;
  QH.FORM = FORM;
  QH.TUNE = TUNE;
  QH.CARRIERS = CARRIERS;
  QH.PARTS = P;
  QH.PART_IDS = RESIDENTS;
  // how loud each of them is
  QH.BAND = { drum: 3, oom: 1.9, pah: 1.6, tune: 2.2 };
  QH.Performance = Performance;
  if (typeof module !== 'undefined') module.exports = QH;
})(typeof window !== 'undefined' ? window : globalThis);
