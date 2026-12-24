/* Anatomy and plumage. FG.genome(n) turns a plate number into a complete
   description of a bird: proportions, pigments and markings. Nothing here
   draws anything; draw.js reads the result, and names.js describes it. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = root.FG;

  /* Body plans. Lengths are in drawing units (the body is ~100 wide);
     angles in degrees, negative = upward. */
  const MORPHS = {
    songbird: {
      w: 26, rx: [44, 54], ry: [29, 35], k: [0.15, 0.24], tilt: [-34, -14],
      hr: [19, 23], neckLen: [22, 28], neckAng: [-64, -44], neckS: 0, neckX: 0.45,
      eye: [0.19, 0.25], beaks: { cone: 4, needle: 2.5 }, beakAng: [-12, 8],
      tails: { square: 3, forked: 2, wedge: 1.5, cocked: 1.2, fan: 0.6 }, tailLen: [1.0, 1.45],
      legLen: [20, 26], stance: { perch: 1 }, crest: 0.16, cm: [10, 22],
    },
    puff: {
      w: 12, rx: [40, 46], ry: [35, 41], k: [0.04, 0.12], tilt: [-18, -4],
      hr: [21, 25], neckLen: [15, 20], neckAng: [-52, -34], neckS: 0, neckX: 0.5,
      eye: [0.2, 0.27], beaks: { cone: 3, needle: 1.5 }, beakAng: [-8, 10],
      tails: { stub: 3, cocked: 2, square: 1 }, tailLen: [0.55, 0.85],
      legLen: [13, 18], stance: { perch: 2, stand: 1 }, crest: 0.22, cm: [8, 13],
    },
    wader: {
      w: 12, rx: [46, 56], ry: [25, 31], k: [0.14, 0.22], tilt: [-14, -2],
      hr: [14, 17], neckLen: [50, 84], neckAng: [-74, -54], neckS: 1, neckX: 0.62,
      eye: [0.18, 0.23], beaks: { dagger: 3, sickle: 2.5, spatula: 1.5, needle: 1 }, beakAng: [0, 22],
      tails: { stub: 3, square: 1 }, tailLen: [0.5, 0.8],
      legLen: [72, 104], stance: { wade: 3, stand: 1 }, crest: 0.25, cm: [38, 120],
    },
    longtail: {
      w: 10, rx: [40, 48], ry: [27, 32], k: [0.15, 0.24], tilt: [-36, -20],
      hr: [18, 21], neckLen: [21, 26], neckAng: [-62, -44], neckS: 0, neckX: 0.45,
      eye: [0.19, 0.24], beaks: { cone: 2, needle: 3 }, beakAng: [-12, 6],
      tails: { streamers: 3, racket: 2.2, longwedge: 2, lyre: 1.4 }, tailLen: [2.3, 3.4],
      legLen: [18, 24], stance: { perch: 1 }, crest: 0.3, cm: [24, 60],
    },
    duck: {
      w: 9, rx: [56, 66], ry: [29, 34], k: [0.04, 0.12], tilt: [-5, 4],
      hr: [17, 20], neckLen: [26, 44], neckAng: [-80, -60], neckS: 0.35, neckX: 0.6,
      eye: [0.17, 0.22], beaks: { spoon: 5, cone: 0.5 }, beakAng: [4, 16],
      tails: { cocked: 2, stub: 2, curl: 1.4 }, tailLen: [0.42, 0.62],
      legLen: [0, 0], stance: { swim: 1 }, crest: 0.22, cm: [34, 70],
    },
    hummer: {
      w: 8, rx: [28, 33], ry: [17, 20], k: [0.2, 0.26], tilt: [-48, -30],
      hr: [13, 15], neckLen: [17, 21], neckAng: [-46, -30], neckS: 0, neckX: 0.5,
      eye: [0.2, 0.25], beaks: { needle: 3, sickle: 2 }, beakAng: [-6, 12], longBeak: true,
      tails: { forked: 2, square: 1, racket: 1.2, fan: 1 }, tailLen: [1.0, 1.5],
      legLen: [10, 13], stance: { hover: 3, perch: 1 }, crest: 0.2, cm: [6, 11],
    },
    raptor: {
      w: 8, rx: [48, 56], ry: [31, 37], k: [0.13, 0.2], tilt: [-64, -50],
      hr: [19, 22], neckLen: [24, 30], neckAng: [-78, -62], neckS: 0, neckX: 0.5,
      eye: [0.2, 0.24], beaks: { hook: 1 }, beakAng: [8, 20],
      tails: { square: 2, wedge: 1 }, tailLen: [0.9, 1.25],
      legLen: [22, 28], stance: { perch: 1 }, crest: 0.15, cm: [30, 80],
    },
    bigbill: {
      w: 8, rx: [48, 56], ry: [32, 38], k: [0.14, 0.22], tilt: [-38, -22],
      hr: [20, 24], neckLen: [24, 30], neckAng: [-62, -46], neckS: 0, neckX: 0.45,
      eye: [0.2, 0.25], beaks: { big: 1 }, beakAng: [6, 18],
      tails: { square: 2, wedge: 2 }, tailLen: [1.0, 1.4],
      legLen: [20, 26], stance: { perch: 1 }, crest: 0.14, cm: [30, 65],
    },
    runner: {
      w: 7, rx: [46, 54], ry: [30, 36], k: [0.12, 0.2], tilt: [-12, 2],
      hr: [16, 19], neckLen: [28, 42], neckAng: [-72, -54], neckS: 0.25, neckX: 0.55,
      eye: [0.2, 0.25], beaks: { cone: 2, needle: 1, sickle: 0.7 }, beakAng: [0, 16],
      tails: { cocked: 2, wedge: 2, fan: 1.2, stub: 1 }, tailLen: [0.7, 1.2],
      legLen: [42, 58], stance: { stand: 1 }, crest: 0.45, cm: [20, 60],
    },
  };

  /* Bill shapes: length and depth as multiples of head radius. */
  const BEAKS = {
    cone: { len: [0.65, 0.95], depth: [0.48, 0.66] },
    needle: { len: [1.0, 1.6], depth: [0.2, 0.28] },
    dagger: { len: [2.6, 4.2], depth: [0.5, 0.66] },
    sickle: { len: [2.6, 4.6], depth: [0.3, 0.42], curve: [0.28, 0.45] },
    hook: { len: [0.9, 1.1], depth: [0.74, 0.88] },
    spoon: { len: [1.25, 1.6], depth: [0.5, 0.62] },
    spatula: { len: [3.0, 4.2], depth: [0.3, 0.38] },
    big: { len: [2.6, 3.8], depth: [1.0, 1.3], curve: [0.12, 0.22] },
  };

  /* Pigments. `prose` is how the text describes the colour. */
  const BACKS = [
    { k: 'olive', prose: 'olive', L: 0.53, C: 0.075, h: 112, w: 3 },
    { k: 'moss', prose: 'moss-green', L: 0.5, C: 0.09, h: 135, w: 2 },
    { k: 'slate', prose: 'slate-grey', L: 0.5, C: 0.035, h: 250, w: 3 },
    { k: 'ash', prose: 'ash-grey', L: 0.68, C: 0.012, h: 250, w: 2 },
    { k: 'umber', prose: 'umber-brown', L: 0.43, C: 0.055, h: 62, w: 3 },
    { k: 'chestnut', prose: 'chestnut', L: 0.47, C: 0.105, h: 45, w: 2.5 },
    { k: 'tawny', prose: 'tawny', L: 0.7, C: 0.085, h: 75, w: 2 },
    { k: 'soot', prose: 'sooty black', L: 0.29, C: 0.015, h: 280, w: 2 },
    { k: 'indigo', prose: 'indigo', L: 0.38, C: 0.11, h: 268, w: 2 },
    { k: 'teal', prose: 'teal', L: 0.52, C: 0.085, h: 200, w: 2.5 },
    { k: 'cobalt', prose: 'cobalt-blue', L: 0.52, C: 0.16, h: 256, w: 2 },
    { k: 'leaf', prose: 'leaf-green', L: 0.62, C: 0.15, h: 145, w: 2 },
    { k: 'brick', prose: 'brick-red', L: 0.54, C: 0.15, h: 33, w: 1.6 },
    { k: 'plum', prose: 'plum', L: 0.42, C: 0.1, h: 340, w: 1.6 },
    { k: 'snow', prose: 'white', L: 0.955, C: 0.008, h: 95, w: 1.6 },
    { k: 'mustard', prose: 'mustard-yellow', L: 0.76, C: 0.14, h: 92, w: 1.4 },
    { k: 'rosewood', prose: 'dusky pink', L: 0.68, C: 0.09, h: 12, w: 1.4 },
    { k: 'sky', prose: 'powder-blue', L: 0.74, C: 0.08, h: 235, w: 1.6 },
  ];

  const BELLIES = [
    { k: 'white', prose: 'white', L: 0.965, C: 0.008, h: 95, w: 5 },
    { k: 'cream', prose: 'cream', L: 0.94, C: 0.04, h: 92, w: 4 },
    { k: 'buff', prose: 'buff', L: 0.87, C: 0.07, h: 76, w: 4 },
    { k: 'lemon', prose: 'lemon-yellow', L: 0.91, C: 0.13, h: 102, w: 2.5 },
    { k: 'apricot', prose: 'apricot', L: 0.8, C: 0.11, h: 62, w: 2.5 },
    { k: 'rufous', prose: 'rufous', L: 0.62, C: 0.135, h: 47, w: 2.5 },
    { k: 'pearl', prose: 'pearl-grey', L: 0.86, C: 0.012, h: 250, w: 2.5 },
    { k: 'blush', prose: 'blush-pink', L: 0.87, C: 0.06, h: 14, w: 1.5 },
    { k: 'black', prose: 'black', L: 0.25, C: 0.015, h: 280, w: 1 },
  ];

  /* Accents carry the roots used to build scientific names. */
  const ACCENTS = [
    { k: 'saffron', name: 'Saffron', L: 0.8, C: 0.165, h: 84, la: 'flavi', gr: 'xantho' },
    { k: 'vermilion', name: 'Vermilion', L: 0.63, C: 0.215, h: 33, la: 'igni', gr: 'pyrrho' },
    { k: 'scarlet', name: 'Scarlet', L: 0.58, C: 0.225, h: 25, la: 'rubri', gr: 'erythro' },
    { k: 'cobalt', name: 'Cobalt', L: 0.5, C: 0.18, h: 260, la: 'caerulei', gr: 'cyano' },
    { k: 'azure', name: 'Azure', L: 0.7, C: 0.13, h: 238, la: 'cyanei', gr: 'cyano' },
    { k: 'emerald', name: 'Emerald', L: 0.66, C: 0.17, h: 152, la: 'viridi', gr: 'chloro' },
    { k: 'rose', name: 'Rose', L: 0.72, C: 0.15, h: 5, la: 'rosei', gr: 'rhodo' },
    { k: 'violet', name: 'Violet', L: 0.53, C: 0.18, h: 300, la: 'violi', gr: 'porphyro' },
    { k: 'golden', name: 'Golden', L: 0.84, C: 0.16, h: 95, la: 'auri', gr: 'chryso' },
    { k: 'turquoise', name: 'Turquoise', L: 0.74, C: 0.115, h: 195, la: 'glauci', gr: 'glauco' },
    { k: 'tangerine', name: 'Tangerine', L: 0.74, C: 0.17, h: 58, la: 'aurantii', gr: 'pyrrho' },
    { k: 'lilac', name: 'Lilac', L: 0.75, C: 0.1, h: 305, la: 'lilaci', gr: 'porphyro' },
    { k: 'coral', name: 'Coral', L: 0.72, C: 0.155, h: 28, la: 'coralli', gr: 'phoenico' },
  ];
  const WHITE = { k: 'white', name: 'White', prose: 'white', L: 0.97, C: 0.005, h: 95, la: 'albi', gr: 'leuco' };
  const BLACK = { k: 'black', name: 'Black', prose: 'black', L: 0.22, C: 0.015, h: 280, la: 'nigri', gr: 'melano' };

  const BILLS = [
    { k: 'black', prose: 'black', L: 0.27, C: 0.015, h: 270, w: 4 },
    { k: 'horn', prose: 'horn-coloured', L: 0.8, C: 0.055, h: 85, w: 2.5 },
    { k: 'yellow', prose: 'yellow', L: 0.84, C: 0.16, h: 90, w: 2.5 },
    { k: 'orange', prose: 'orange', L: 0.73, C: 0.175, h: 56, w: 2 },
    { k: 'red', prose: 'red', L: 0.6, C: 0.21, h: 28, w: 1.5 },
    { k: 'pink', prose: 'pink', L: 0.8, C: 0.075, h: 15, w: 1.5 },
    { k: 'bluegrey', prose: 'blue-grey', L: 0.62, C: 0.04, h: 240, w: 1.5 },
  ];
  const LEGS = [
    { k: 'grey', prose: 'dark grey', L: 0.36, C: 0.015, h: 260, w: 4 },
    { k: 'pink', prose: 'flesh-pink', L: 0.74, C: 0.085, h: 18, w: 3 },
    { k: 'yellow', prose: 'yellow', L: 0.8, C: 0.15, h: 88, w: 2 },
    { k: 'orange', prose: 'orange', L: 0.7, C: 0.17, h: 52, w: 2 },
    { k: 'red', prose: 'coral-red', L: 0.6, C: 0.2, h: 28, w: 1.2 },
    { k: 'bluegrey', prose: 'blue-grey', L: 0.6, C: 0.045, h: 240, w: 1.5 },
  ];
  const IRISES = [
    { k: 'dark', w: 12 },
    { k: 'yellow', prose: 'yellow', L: 0.88, C: 0.17, h: 95, w: 2 },
    { k: 'red', prose: 'red', L: 0.6, C: 0.22, h: 28, w: 1.2 },
    { k: 'white', prose: 'white', L: 0.97, C: 0.005, h: 95, w: 1.2 },
    { k: 'ice', prose: 'pale blue', L: 0.86, C: 0.07, h: 225, w: 0.8 },
  ];

  FG.genome = function (n) {
    const rs = FG.rng('shape:' + n);
    const rc = FG.rng('colour:' + n);

    /* ---- anatomy ---- */
    const morphName = rs.weighted(Object.fromEntries(Object.entries(MORPHS).map(([k, v]) => [k, v.w])));
    const M = MORPHS[morphName];
    const m = {
      rx: rs.in(M.rx), ry: rs.in(M.ry), k: rs.in(M.k), tilt: rs.in(M.tilt),
      hr: rs.in(M.hr), neckLen: rs.in(M.neckLen), neckAng: rs.in(M.neckAng),
      neckS: M.neckS, neckX: M.neckX, eye: rs.in(M.eye), legLen: rs.in(M.legLen),
    };
    const stance = rs.weighted(M.stance);

    const beakType = rs.weighted(M.beaks);
    const BK = BEAKS[beakType];
    const beak = {
      type: beakType,
      len: rs.in(BK.len) * m.hr * (M.longBeak ? 2.3 : 1),
      depth: rs.in(BK.depth) * m.hr * (M.longBeak ? 1.1 : 1),
      curve: BK.curve ? rs.in(BK.curve) : 0,
      ang: rs.in(M.beakAng),
    };
    if (M.longBeak && beakType === 'sickle') beak.len *= 0.36;

    const tailType = rs.weighted(M.tails);
    const tail = { type: tailType, len: rs.in(M.tailLen) * m.rx, lift: rs.range(-6, 10) };
    if (tailType === 'cocked') tail.lift = rs.range(48, 82);
    if (tailType === 'curl') tail.lift = rs.range(20, 40);
    if (morphName === 'duck' && tailType === 'stub') tail.lift = rs.range(10, 28);

    let crest = null;
    if (rs.chance(M.crest)) {
      crest = rs.weighted(
        morphName === 'runner' ? { plume: 3, tuft: 1, fan: 1, pins: 1 }
        : morphName === 'wader' ? { tuft: 2, pins: 2, fan: 0.6, plume: 0.4 }
        : { tuft: 3, fan: 1.6, plume: 1, pins: 0.8 }
      );
    }

    const lengthCm = Math.round(rs.in(M.cm));

    /* ---- pigments ---- */
    const back = rc.weighted(BACKS);
    let belly = null;
    for (let i = 0; i < 12 && !belly; i++) {
      const b = rc.weighted(BELLIES);
      if (FG.contrast(b, back) > 0.14) belly = b;
    }
    belly = belly || BELLIES[0];
    const selfColoured = rc.chance(0.14); // underparts same as upperparts
    let accent = null;
    for (let i = 0; i < 20 && !accent; i++) {
      const a = rc.pick(ACCENTS);
      if (FG.contrast(a, back) > 0.17 && FG.contrast(a, belly) > 0.13) accent = a;
    }
    accent = accent || ACCENTS[0];
    const dark = { ...BLACK, h: back.h, C: 0.02 };
    const darkBird = back.L < 0.4;
    const paleBird = back.L > 0.85;

    let wing = FG.shade(back, -rc.range(0.07, 0.13));
    let wingStyle = 'shade';
    if (paleBird) { wing = { L: 0.8, C: 0.012, h: 250 }; wingStyle = 'grey'; }
    else if (rc.chance(0.16) && !darkBird) { wing = FG.shade(dark, 0.06); wingStyle = 'dark'; }

    /* ---- markings: pick a head scheme, then independent extras ---- */
    const scheme = rc.weighted({
      plain: 14, capped: 22, masked: 16, hooded: 13, bibbed: 13, collared: 6, cheeked: 8, browed: 8,
    });
    const k = {
      scheme, cap: null, mask: false, brow: false, cheek: null, throat: null, collar: null, hood: null,
      underparts: selfColoured ? 'none' : rc.weighted({ full: 5, belly: 3 }),
      bellyMarks: null, wingBars: 0, panel: false, wingTips: false, tailTips: null, tailBands: false,
      eyeRing: null,
    };
    const lightDetail = darkBird ? WHITE : dark; // what shows up against the head
    if (scheme === 'capped') {
      k.cap = rc.chance(0.6) ? 'accent' : 'dark';
      if (darkBird) k.cap = 'accent';
      if (rc.chance(0.4)) k.brow = true;
      if (rc.chance(0.3) && !darkBird) k.mask = true;
    } else if (scheme === 'masked') {
      k.mask = true;
      if (rc.chance(0.65)) k.brow = true;
      if (rc.chance(0.3)) k.cap = 'accent';
    } else if (scheme === 'hooded') {
      k.hood = rc.chance(0.5) && !darkBird ? 'dark' : 'accent';
      if (k.underparts === 'full') k.underparts = 'belly';
      if (rc.chance(0.25)) k.collar = 'white';
    } else if (scheme === 'bibbed') {
      k.throat = rc.chance(0.75) ? 'accent' : 'dark';
      if (darkBird) k.throat = 'accent';
      if (rc.chance(0.3)) k.cap = k.throat;
    } else if (scheme === 'collared') {
      k.collar = rc.weighted({ white: 2, accent: 2, dark: darkBird ? 0 : 1.5 });
    } else if (scheme === 'cheeked') {
      k.cheek = rc.chance(0.6) ? 'accent' : 'white';
      if (rc.chance(0.5)) k.cap = darkBird ? 'accent' : 'dark';
    } else if (scheme === 'browed') {
      k.brow = true;
    }
    if (darkBird) k.mask = false;

    const earthy = back.C < 0.1 && !darkBird && !paleBird;
    if (!selfColoured && belly.L > 0.75 && rc.chance(earthy ? 0.42 : 0.2)) {
      k.bellyMarks = rc.weighted({ streaks: 3, spots: 3, bars: 1.6, scallops: 1.6 });
    }
    if (rc.chance(0.3)) k.wingBars = rc.chance(0.6) ? 2 : 1;
    if (!k.wingBars && rc.chance(0.2)) k.panel = true;
    k.wingTips = wingStyle !== 'dark' && rc.chance(paleBird ? 0.85 : 0.5);
    if (rc.chance(0.18)) k.tailTips = rc.chance(0.6) ? 'white' : 'accent';
    if (morphName === 'raptor' && rc.chance(0.6)) { k.tailBands = true; k.tailTips = null; }
    if (rc.chance(0.16)) k.eyeRing = rc.weighted({ white: 3, accent: 1.4, yellow: 1 });
    if (k.mask) k.eyeRing = null;

    let iris = rc.weighted(IRISES);
    if (morphName === 'raptor' && iris.k === 'dark' && rc.chance(0.7)) iris = IRISES[1];

    let bill = rc.weighted(BILLS);
    if (morphName === 'bigbill') bill = rc.pick(BILLS.filter((b) => b.C > 0.1));
    if (morphName === 'raptor') bill = BILLS[0];
    const billTip = morphName === 'bigbill' || rc.chance(0.12)
      ? rc.pick([{ ...dark, prose: 'black' }, { ...accent, prose: accent.name.toLowerCase() }, BILLS[4], BILLS[2]].filter((p) => FG.contrast(p, bill) > 0.2)) || { ...dark, prose: 'black' }
      : null;
    let legs = rc.weighted(LEGS);

    const haloHue = accent.C > 0.03
      ? (accent.h + 180 + rc.range(-45, 45) + 360) % 360
      : (back.h + 180) % 360;

    /* ---- setting ---- */
    const rp = FG.rng('perch:' + n);
    const perch = {
      slope: rp.range(-0.07, 0.07),
      twigAt: rp.sign() * rp.range(58, 92),
      twigUp: rp.chance(0.7),
      foliage: rp.weighted({ leaves: 4, berries: 1.6, blossom: 1.4, bare: 1.5 }),
      reeds: rp.chance(0.55),
      seed: rp.int(1, 1e6),
    };

    return {
      n, morphName, m, stance, beak, tail, crest, lengthCm,
      flip: rs.chance(0.5),
      col: {
        back, belly: selfColoured ? back : belly, accent, dark, wing, bill, billTip, legs, iris,
        white: WHITE, black: BLACK, wingStyle, selfColoured, darkBird, paleBird,
      },
      marks: k, haloHue, perch,
    };
  };

  FG.MORPHS = MORPHS;
  FG.PIGMENTS = { BACKS, BELLIES, ACCENTS, WHITE, BLACK };
})();
