/* Quiet Hours: getting up.

   What goes on behind the windows between seven o'clock and the front door.
   Everybody has a way of their own to begin the day, and goes on with it for as
   long as nobody pokes them. Then it goes wrong.

   These are skits like the ones in silly.js, but most of them have no end:
     loop     what it looks like, over and over
     oops     and when somebody has poked them, `a` seconds ago
     d        how long that takes
     out      what of it happens in front of the house
     noise    [when, what, which one, how loud] */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, random } = Math;
  const { seg, hill, over, jelly, plop, mix, pl, W, H, CX, CY, RED, BLUE, PINK, GREEN, YELLOW } = QH.kit;
  const SKITS = QH.SKITS;

  // The band plays two steps to the second, and everybody moves to it whether they know it or not.
  const STEP = QH.BAR / 8;
  // How far into a round of `n` steps we are, 0 .. 1; and which round it is.
  const beat = (f, n) => (((f.now / (STEP * (n || 1))) % 1) + 1) % 1;
  const turn = (f, n) => floor(f.now / (STEP * (n || 1)));
  const swing = (f, n) => sin((PI * f.now) / (STEP * (n || 1)));

  function scene(name, o) {
    const since = (f) => f.now - (f.hit === undefined ? -1e9 : f.hit);
    SKITS[name] = Object.assign({ air: false }, o, {
      d: 1e9,
      last: o.d,
      inside(f, u) {
        const a = since(f);
        if (a >= 0 && a < o.d) o.oops(f, a, u);
        else o.loop(f, u);
        // (on to something else, in a cloud)
        if (f.next) f.poof(f.b.mid[0], f.b.mid[1], f.now - f.next, 1.3);
      },
      outside:
        o.out &&
        ((f) => {
          const a = since(f);
          if (a >= 0 && a < o.d) o.out(f, a);
        }),
      tap(f, t, x, y) {
        const { play } = f.game,
          X = f.w.q.x + CX;
        f.hit = t;
        f.until = t + o.d;
        f.n = (f.n || 0) + 1;
        f.seed = floor(random() * 9973);
        f.at = [x, y];
        for (const [at, k, m, v] of typeof o.noise === 'function' ? o.noise(f) : o.noise) play.noise(k, X, { in: at, m, v });
        for (const [at, fn] of o.cues || []) play.in(at, () => f.w.life === f && fn(f));
        return true;
      }
    });
  }
  QH.scene = scene;

  /* ---------- odds and ends ---------- */

  const zeds = (f, x, y, n) => {
    for (let i = 0; i < (n || 3); i++) {
      const k = (f.now * 0.42 + i / (n || 3)) % 1;
      f.bit('zed', x + 5 * sin(k * 7 + i) + 9 * k, y - 26 * k, 7 + 9 * k, [1.2, 1.25, 1.6], min(1, k * 6, (1 - k) * 3), { rot: 0.2 * sin(k * 5) });
    }
  };
  // One you can look through.
  const bubble = (f, x, y, r, a, c) => {
    const k = c || [0.75, 1.0, 1.25];
    f.bit('disc', x, y, r * 2, k, 0.16 * a);
    f.bit('rim', x, y, r * 2.15, [k[0] * 1.3, k[1] * 1.25, k[2] * 1.2], 0.75 * a);
    f.bit('dent', x - r * 0.38, y - r * 0.4, r * 0.62, [1.7, 1.8, 1.9], 0.9 * a);
  };
  // `n` of them on their way up from (x, y).
  const fizz = (f, n, x, y, wide, up, r, c) => {
    for (let i = 0; i < n; i++) {
      const k = (f.now * (0.35 + 0.3 * f.r(i, 3)) + f.r(i, 4)) % 1;
      bubble(f, x + (f.r(i, 5) - 0.5) * wide + 4 * sin(k * 8 + i), y - up * k, r * (0.45 + 0.75 * f.r(i, 6)) * min(1, k * 5), min(1, (1 - k) * 5), c);
    }
  };
  // Water that jumps out of something and comes down again.
  const spout = (f, n, a, x, y, vx, vy, wide, s) => {
    for (let i = 0; i < n; i++) {
      const X = x + (vx + (f.r(i, 11) - 0.5) * wide) * a,
        Y = y + (vy + (f.r(i, 12) - 0.5) * wide) * a + 230 * a * a;
      f.bit('dent', X, Y, (s || 6) * (0.6 + 0.7 * f.r(i, 13)), [0.75, 1.15, 1.5], 0.95);
    }
  };
  const mouth = ([x, y, r]) => [x, y + r * 0.47];
  // Something that sits on a head.
  const hat = (f, name, [x, y, r], o) => {
    const q = o || {},
      k = (r / 10.8) * (q.s || 1);
    f.pic(name, x + (q.x || 0), y - r * 1.02 + (q.y || 0), { sx: k * (q.sx || 1), sy: k * (q.sy || 1), rot: q.rot || 0, a: q.a });
  };
  const HATS = ['hat-bowler', 'hat-crown', 'hat-chef', 'hat-pot', 'hat-top', 'hat-lamp', 'hat-cake'];
  // The side on which there is more room.
  const free = (f) => (f.b.face[0] < CX ? 1 : -1);
  // The big foam at the end of every wash: it comes up from the sill, and is gone with one POP.
  const flood = (f, k) => {
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 8; i++) {
        const y = lerp(H + 26 + row * 24, 6 + row * 26, over(k)),
          x = (i + (row % 2) * 0.5) * 24 - 2 + 3 * sin(f.now * 5 + i * 2 + row);
        f.pic('puff-' + ((i + row) % 3), x, y, { sx: 1.75, sy: 1.6, rot: i * 1.7 + row, tint: mix(f.tint, [1.15, 1.2, 1.3], 0.55) });
      }
  };
  const twinkle = (f, x, y, a) => {
    if (a < 0 || a > 0.6) return;
    const k = hill(a / 0.6);
    f.bit('spark', x, y, 34 * k, [2, 1.9, 1.5], 1, { add: 1, rot: a * 2 });
    f.bit('spark', x, y, 18 * k, [2, 2, 2], 1, { add: 1, rot: -a * 3 });
  };

  // (others need these as well)
  Object.assign(QH.kit, { STEP, zeds, bubble, fizz, spout, mouth, hat, HATS, twinkle });

  /* ---------- up, out, and home again ---------- */

  // BOOM.
  SKITS['am-up'] = {
    d: 1.35,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f, u) {
      const k = seg(u, 0.05, 0.36),
        b = f.body('wow');
      f.room();
      f.me(u < 0.85 ? 'wow' : 'rest', { y: 128 * (1 - over(k)), ...(u > 0.36 ? plop(u - 0.36, 0.28) : { sx: 0.93, sy: 1.1 }), free: k < 1 });
      const a = u - 0.42;
      if (a > 0 && a < 0.7) {
        const z = 21 * over(a / 0.16) * (1 - seg(a, 0.55, 0.7)),
          [x, y, r] = b.face;
        for (const s of [-1, 1]) f.bit('bang', clamp(x + s * (r + 15), 12, W - 12), max(14, y - r - 2), z, s > 0 ? [2, 0.7, 0.35] : [2, 1.5, 0.35], 1, { rot: 0.28 * s });
      }
    }
  };

  // Hat on, off we go. Whoever has furniture with them takes it down the stairs, one step at a time.
  const HEAVY = { shower: 1, clock: 1, snorer: 1, cradle: 1, tent: 1, fish: 1, glasses: 1, pingpong: 1 };
  SKITS['am-bye'] = {
    d: 2.6,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f, u) {
      const s = free(f),
        go = seg(u, 1.0, 1.75);
      f.room();
      if (u < 1.0) f.me('glad', { rot: 0.07 * sin(u * 12.6), y: -7 * abs(sin(u * PI * 2)) });
      else if (go < 1) {
        if (HEAVY[f.id]) f.me('glad', { y: 132 * (floor(go * 4) + ease(min(1, (go * 4) % 1) * 1.6)) * 0.25, rot: 0.06 * sin(go * 25), free: f.id !== 'glasses' });
        else {
          const x = s * (170 * go * go);
          f.me('glad', { x, y: -5 * abs(sin(u * 14)), rot: s * 0.16 * go, way: 1, free: true });
          if (go < 0.7) f.poof(f.b.feet[0], f.b.feet[1] - 4, go * 0.8, 0.45);
        }
      }
      const [x, y] = f.b.face;
      f.shout(pl() ? 'PA PA!' : 'BYE-BYE!', x + s * 42, max(24, y - 16), 13, u - 0.12, 0.85, { c: YELLOW });
    }
  };

  SKITS['am-back'] = {
    d: 1.5,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f, u) {
      const s = free(f),
        k = seg(u, 0, 0.5);
      f.room();
      if (HEAVY[f.id]) f.me('glad', { y: 130 * (1 - over(k)), ...(k >= 1 ? plop(u - 0.5, 0.22) : {}), free: k < 1 && f.id !== 'glasses' });
      else f.me('glad', { x: s * 170 * (1 - ease(k)) ** 1.5, rot: s * -0.2 * jelly(u - 0.35, 12, 4), y: -6 * abs(sin(u * 13)) * (1 - k), ...(k >= 1 ? plop(u - 0.5, 0.16) : {}), free: k < 1 });
      f.shout(pl() ? 'JESTEM!' : 'I’M HOME!', CX, 22, 13, u - 0.45, 0.95, { c: GREEN });
    }
  };

  // Somebody small has a look who is knocking.
  SKITS['am-nobody'] = {
    d: 2.4,
    air: false,
    noise: [],
    say: { en: ['Nobody at home.', 'Except for one.'], pl: ['Nikogo nie ma w domu.', 'No, prawie nikogo.'] },
    inside(f, u) {
      f.room();
      const x = clamp(f.X === undefined ? 84 : f.X, 24, 144),
        up = over(seg(u, 0.35, 0.6)) * (1 - ease(seg(u, 1.95, 2.2))),
        n = u < 0.9 ? 0 : u < 1.3 ? 1 : 2;
      f.pic('mouse-peek-' + n, x, H + 34 - 38 * up, { sx: 2.5, sy: 2.5, rot: 0.08 * sin(u * 5) });
      if (up > 0.5) f.bit('ask', x + 24, 78, 17 * min(1, up), [1.9, 1.5, 0.5], 1, { rot: 0.12 * sin(u * 6) });
    }
  };

  SKITS['am-idle'] = {
    d: 1e9,
    air: false,
    noise: [],
    say: { en: ['', ''], pl: ['', ''] },
    inside(f) {
      f.room();
      f.me('rest', { sy: 1 + 0.012 * swing(f, 2) });
    }
  };

  /* ---------- what anybody does ---------- */

  scene('am-brush', {
    d: 3.9,
    noise: [[0, 'scrub', 0], [0.55, 'scrub', 1], [1.05, 'scrub', 0], [1.2, 'bubble', 1], [1.45, 'squish'], [1.6, 'gargle', 0, 0.6], [2.62, 'pop', 0], [2.66, 'spit', 0, 0.7], [2.95, 'twinkle'], [3.2, 'giggle', 0, 0.7]],
    say: { en: ['Up, down, and round the back.', 'There is no such thing as too much toothpaste.'], pl: ['Góra, dół, szuru-buru!', 'Za dużo pasty? Nie ma czegoś takiego.'] },
    loop(f, u) {
      const b = swing(f, 0.5),
        k = 0.7 + 0.35 * min(1, (u % 8) / 5);
      f.room();
      f.me('rest', {
        rot: 0.022 * b,
        wear: (c) => {
          const [x, y] = mouth(c);
          f.pic('foam-0', x, y, { sx: k, sy: k });
          f.pic('brush', x + 3.6 * b, y, { sx: 0.85, sy: 0.85, rot: -0.16 + 0.05 * b });
        }
      });
    },
    oops(f, a) {
      const b = sin(a * 42),
        k = seg(a, 0.2, 1.4),
        gone = a > 2.62;
      f.room();
      f.me(gone ? 'glad' : 'wow', {
        rot: gone ? 0 : 0.05 * b,
        ...(gone ? plop(a - 2.62, 0.25) : {}),
        wear: (c) => {
          const [x, y] = mouth(c);
          if (gone) return;
          const s = 0.8 + 1.1 * k;
          f.pic(k < 0.35 ? 'foam-1' : 'foam-2', x, y + 4 * k, { sx: k < 0.35 ? s : s * 0.72, sy: k < 0.35 ? s : s * 0.72 });
          f.pic('brush', x + 6 * b, y, { sx: 0.95, sy: 0.95, rot: -0.16 + 0.12 * b });
        }
      });
      if (a > 1.15 && !gone) flood(f, seg(a, 1.15, 2.1));
      if (gone) {
        f.bits(16, a - 2.62, CX, 60, 120, (i, X, Y, rot, s) => bubble(f, X, Y, 6 * s, 1));
        const [x, y] = mouth(f.body('glad').face);
        twinkle(f, x + 3, y - 1, a - 2.95);
      }
      f.shout(pl() ? 'SZURU BURU!' : 'SCRUB SCRUB!', CX, 100, 17, a - 0.05, 1.1, { c: BLUE });
      f.shout(pl() ? 'BLUB!' : 'BLUB!', CX, 58, 30, a - 1.75, 0.85, { c: BLUE });
      f.shout(pl() ? 'BŁYSK!' : 'TING!', CX + free(f) * 40, 30, 17, a - 3.0, 0.8, { c: YELLOW });
    }
  });

  // Up it goes, and down it comes. Mostly.
  const flip = (f, X, Y, k, side, high) => {
    const y = Y - 5 - high * 4 * k * (1 - k),
      n = [2, 1, 0, 1][floor(k * 7.99) % 4];
    f.pic('pancake-' + n, X, y, { sx: 0.95 * (floor(k * 4) % 2 ? -1 : 1), sy: 0.95, rot: side * 0.5 * sin(k * TAU) });
  };
  const panAt = (f) => {
    const s = free(f);
    return [clamp(f.b.face[0] + s * 44, 26, W - 26), min(f.b.face[1] + 36, 98), s];
  };
  scene('am-pancake', {
    d: 4.5,
    noise: [[0, 'flip', 0], [0.05, 'whizz', 0, 0.6], [0.42, 'splat', 0, 0.5], [0.9, 'gasp', 0, 0.5], [1.42, 'flip', 1], [1.44, 'squish'], [2.3, 'munch'], [2.62, 'munch'], [2.94, 'munch'], [3.26, 'gulp'], [3.7, 'burp', 0]],
    say: { en: ['What goes up …', '… is breakfast.'], pl: ['Naleśnik do góry …', '… a potem prosto na nos.'] },
    base(f) {
      // some people cannot even make breakfast without dancing
      return f.id === 'gramophone' ? { x: 9 * swing(f, 3), rot: 0.05 * swing(f, 1.5), y: -3 * abs(swing(f, 1)) } : { rot: 0.02 * swing(f, 2), sy: 1 + 0.015 * swing(f, 1) };
    },
    loop(f) {
      const [X, Y, s] = panAt(f),
        k = beat(f, 2),
        dip = 4 * exp(-k * 9) - 3 * exp(-(1 - k) * 14);
      f.room();
      f.me('rest', this.base(f));
      flip(f, X, Y + dip, k, s, 62);
      f.pic('pan', X, Y + dip, { sx: -s, sy: 1, rot: s * 0.1 * exp(-(1 - k) * 12) });
    },
    oops(f, a) {
      const [X, Y, s] = panAt(f),
        fall = seg(a, 1.2, 1.42),
        on = a >= 1.42 && a < 3.4,
        c = f.body(on || a < 0.4 ? 'rest' : 'wow').face;
      f.room();
      // still up there
      if (a > 0.36 && a < 1.2) f.pic('pancake-2', X, 3 + 2 * seg(a, 0.8, 1.2) * abs(sin(a * 22)), { sx: 1.15, sy: 0.32 });
      const bite = floor(seg(a, 2.3, 3.5) * 4),
        eat = on && a > 2.2 ? 0.05 * abs(sin(a * 10)) : 0;
      f.me(a < 0.4 ? 'rest' : on ? 'rest' : a < 1.42 ? 'wow' : 'glad', {
        ...(on ? plop(a - 1.42, 0.3) : {}),
        rot: on && a > 1.7 && a < 2.3 ? 0.07 * sin(a * 24) : a > 0.4 && a < 1.42 ? -0.09 * free(f) : 0,
        wear: ([x, y, r]) => {
          if (!on) return;
          const z = (r / 10.5) * [1, 0.8, 0.58, 0.34, 0][bite] * (1 + eat + 0.2 * jelly(a - 1.42, 20, 6));
          if (z > 0) f.pic('pancake-mask', x, y + 1, { sx: z, sy: z });
        }
      });
      if (a < 0.36) f.pic('pancake-1', X, Y - 8 - 330 * a, { rot: a * 20 });
      if (fall > 0 && fall < 1) f.pic('pancake-0', lerp(X, c[0], fall), lerp(4, c[1], fall * fall), { rot: fall * 3, sx: 1.1, sy: 1.1 });
      f.pic('pan', X, Y + 2 + 5 * jelly(a, 14, 5), { sx: -s, sy: 1, rot: s * 0.3 * jelly(a, 12, 4) });
      f.shout(pl() ? 'PLASK!' : 'SPLAT!', c[0] + s * 40, 26, 20, a - 1.42, 0.75, { c: RED });
      f.shout('MMMF!', c[0] + s * 40, 30, 14, a - 1.95, 0.6, { c: BLUE });
      f.shout(pl() ? 'MNIAM!' : 'YUM!', c[0] + s * 40, 28, 18, a - 3.45, 0.9, { c: GREEN });
    }
  });

  scene('am-toast', {
    d: 3.8,
    noise: (f) => [[0, 'toast'], ...[0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5].map((t, i) => [t, i % 2 ? 'boing' : 'toast', i % 2 ? (i >> 1) % 4 : 0, 0.55]), [1.8, 'clank'], [2.0, 'pop', 3], [2.45, 'munch'], [2.75, 'munch'], [3.1, 'giggle', 0]],
    say: { en: ['Ping! Ping! Ping!', 'It only has the one setting.'], pl: ['Pyk! Pyk! Pyk!', 'Ten toster nie umie powoli.'] },
    // (it stands on the sill)
    at: (f) => (free(f) > 0 ? 136 : 32),
    loop(f) {
      const X = this.at(f),
        k = beat(f, 6),
        s = free(f),
        shake = k < 0.72 ? k : 0,
        c = f.b.face,
        [mx, my] = mouth(c),
        q = seg(k, 0.74, 0.92);
      f.room();
      f.me(k > 0.9 || k < 0.35 ? 'glad' : 'rest', {
        rot: 0.02 * swing(f, 1),
        wear: () => {
          // what is left of the last one
          if (k < 0.4) f.pic('toast', mx + s * 3, my + 2, { sx: 0.95 * (1 - floor(k * 10) * 0.22), sy: 0.95 * (1 - floor(k * 10) * 0.22) });
        }
      });
      if (q > 0) f.pic('toast', lerp(X, mx + s * 3, q), lerp(92, my + 2, q) - 52 * hill(q), { rot: -s * q * TAU, sx: 1.05, sy: 1.05 });
      f.pic(k > 0.73 && k < 0.98 ? 'toaster-up' : 'toaster', X + 1.3 * shake * sin(f.now * 60), H - 3 - 6 * hill(seg(k, 0.73, 0.86)), { sx: 1.5, sy: 1.5 * (1 - 0.1 * shake), rot: 0.05 * shake * sin(f.now * 47) });
    },
    oops(f, a) {
      const X = this.at(f),
        s = free(f),
        c = f.body('wow').face;
      f.room();
      f.me(a < 2 ? 'wow' : 'glad', {
        rot: a < 1.7 ? 0.05 * sin(a * 21) : 0,
        y: a < 1.7 ? -4 * abs(sin(a * 15)) : 0,
        ...(a > 2 ? plop(a - 2, 0.25) : {}),
        wear: ([x, y, r]) => {
          const [mx, my] = mouth([x, y, r]);
          if (a > 2) f.pic('toast', mx, my + 1, { sx: 1.05 * (1 - floor(seg(a, 2.35, 3.3) * 3.99) * 0.25), sy: 1.05 * (1 - floor(seg(a, 2.35, 3.3) * 3.99) * 0.25) });
          if (a > 1.8) f.pic('toast-burnt', x, y - r * 1.5, { rot: 0.16 * jelly(a - 1.8, 12, 3) + 0.1, sx: 1.05, sy: 0.9 });
        }
      });
      // eight of them, and none where it should be
      for (let i = 0; i < 9; i++) {
        const t0 = 0.02 + i * 0.19,
          q = a - t0;
        if (q < 0) continue;
        const vx = -s * (26 + 120 * f.r(i, 1)),
          x = X + vx * q,
          y = 90 - (190 + 60 * f.r(i, 2)) * q + 215 * q * q;
        if (y < 145 && !(i === 8 && a > 1.8)) f.pic(i % 3 === 2 ? 'toast-burnt' : 'toast', x, max(8, y), { rot: q * (5 + 7 * f.r(i, 3)) * -s, sx: 1.1, sy: 1.1 });
      }
      const j = a < 1.75 ? 1 : 0;
      f.pic(j && a % 0.19 < 0.1 ? 'toaster-up' : 'toaster', X + 2.4 * j * sin(a * 70), H - 3 - 9 * j * abs(sin(a * 16.5)), { sx: 1.5, sy: 1.5, rot: 0.14 * j * sin(a * 33) });
      if (a > 1.7) for (let i = 0; i < 3; i++) f.pic('puff-' + i, X + 6 * sin(a * 3 + i), 84 - 26 * ((a * 0.5 + i / 3) % 1), { a: 0.7 * (1 - ((a * 0.5 + i / 3) % 1)), sx: 0.7, sy: 0.7, tint: f.tint.map((v) => v * 0.5) });
      for (let i = 0; i < 4; i++) f.shout(pl() ? 'PYK!' : 'PING!', CX + (i % 2 ? 34 : -34), 26 + 14 * (i % 3), 16, a - i * 0.42, 0.5, { c: [RED, YELLOW, GREEN, BLUE][i] });
      f.shout(pl() ? 'CHRUP!' : 'CRUNCH!', c[0] + s * 42, 28, 17, a - 2.42, 0.9, { c: YELLOW });
    }
  });

  // Every hat there is.
  scene('am-hats', {
    d: 4.4,
    noise: [...[0, 1, 2, 3, 4, 5, 6].map((i) => [0.1 + i * 0.2, 'pop', i % 6, 0.8]), [1.5, 'creak', 0], [1.75, 'cluck', 0], [2.0, 'creak', 1], [2.6, 'boing', 0], [2.65, 'crash', 0, 0.6], [2.7, 'cluck', 2], [3.3, 'thud', 0, 0.6], [3.5, 'giggle', 1]],
    say: { en: ['A little too much?', 'The hen does not think so.'], pl: ['Nie za dużo?', 'Kura uważa, że w sam raz.'] },
    loop(f) {
      const n = turn(f, 4),
        k = beat(f, 4),
        drop = seg(k, 0, 0.12),
        off = seg(k, 0.88, 1),
        s = free(f);
      f.room();
      f.me(k > 0.14 && k < 0.6 ? 'glad' : 'rest', {
        ...(k > 0.12 ? plop((k - 0.12) * 2, 0.14) : {}),
        rot: 0.025 * swing(f, 1),
        wear: (c) => hat(f, HATS[((n % 7) + 7) % 7], c, { y: -70 * (1 - drop * drop) - 46 * hill(off * 0.6), x: s * 120 * off, rot: s * off * 4 + (drop < 1 ? 0.3 : 0.05 * swing(f, 1)) })
      });
    },
    oops(f, a) {
      const n = min(7, floor((a - 0.02) / 0.2) + 1),
        burst = a - 2.6,
        // seven hats are heavy
        down = 6.4 * min(n, a / 0.2) * (1 - over(seg(a, 2.6, 2.8))),
        b = f.body('wow');
      f.room();
      f.me(a < 2.6 ? 'wow' : 'glad', {
        y: down,
        sx: 1 + 0.004 * down,
        sy: 1 - 0.0035 * down,
        ...(burst > 0.15 ? plop(burst - 0.15, 0.3) : {}),
        free: f.id !== 'glasses' && down > 20,
        wear: ([x, y, r]) => {
          if (burst > 0) return void (burst > 0.7 && hat(f, 'hat-hen-' + (burst < 1 ? 1 : 0), [x, y, r], { y: -50 * (1 - seg(burst, 0.7, 0.9)), sy: 1 + 0.15 * jelly(burst - 0.9, 18, 5) }));
          let Y = 0;
          const lean = 0.9 * sin(a * 4.2) * seg(a, 0.6, 2.4);
          for (let i = 0; i < n; i++) {
            const q = seg(a, 0.02 + i * 0.2 - 0.1, 0.02 + i * 0.2 + 0.1);
            hat(f, HATS[i], [x, y, r], { x: lean * i * i * 0.42, y: Y - 50 * (1 - q * q), rot: lean * 0.05 * i });
            Y -= [9, 9, 15, 14, 14, 12, 12][i] * (r / 10.8);
          }
          if (a > 1.55) hat(f, 'hat-hen-0', [x, y, r], { x: lean * 21, y: Y - 40 * (1 - seg(a, 1.55, 1.75)), rot: lean * 0.3 });
        }
      });
      if (burst > 0) f.bits(7, burst, b.face[0], b.face[1], 150, (i, X, Y, rot) => f.pic(HATS[i], X, Y, { rot }));
      f.shout(pl() ? 'JESZCZE!' : 'MORE!', CX, 104, 16, a - 0.7, 0.8, { c: PINK });
      f.shout(pl() ? 'BUCH!' : 'BOING!', CX, 40, 26, burst, 0.8, { c: RED });
    }
  });

  // A nest is a nest.
  scene('am-hen', {
    d: 4.2,
    noise: [[0, 'cluck', 1], [0.35, 'cluck', 0], [0.75, 'cluck', 2], [1.25, 'pop', 2], [1.6, 'gasp'], [2.3, 'slide', 1, 0.7], [2.75, 'squish', 0, 0.9], [2.9, 'cluck', 1], [3.3, 'giggle', 0]],
    say: { en: ['She has moved in.', 'The rent is one egg a day.'], pl: ['Wprowadziła się.', 'Za czynsz płaci jajkiem.'] },
    loop(f) {
      const k = swing(f, 2);
      f.room();
      f.me('rest', { rot: 0.03 * swing(f, 1), wear: (c) => hat(f, 'hat-hen-0', c, { rot: -0.06 * k, x: k, sy: 1 + 0.04 * swing(f, 0.5) }) });
    },
    oops(f, a) {
      const s = free(f),
        up = hill(seg(a, 0.7, 1.3)) * 16,
        roll = seg(a, 1.9, 2.35),
        fall = seg(a, 2.35, 2.75),
        c = f.body('wow').face;
      f.room();
      f.me(a < 0.9 ? 'rest' : a < 3.2 ? 'wow' : 'glad', {
        rot: a > 2.75 ? 0 : 0.05 * sin(a * 9),
        wear: ([x, y, r]) => {
          const k = r / 10.8,
            top = y - r * 1.02;
          if (a > 1.2 && a < 2.35) f.pic('egg', x + s * roll * 15, top + 2 + roll * roll * 6, { sx: 1.7 * k, sy: 1.7 * k, rot: s * roll * 3 });
          hat(f, a > 0.68 && a < 1.7 ? 'hat-hen-1' : 'hat-hen-0', [x, y, r], { y: -up - (a > 1.2 && a < 2.1 ? 9 : 0), sx: 1 + 0.05 * sin(a * 40) * (a < 0.7 ? 1 : 0) });
        }
      });
      if (fall > 0 && fall < 1) f.pic('egg', c[0] + s * (15 + 14 * fall), lerp(c[1] - 6, 114, fall * fall), { sx: 1.7, sy: 1.7, rot: s * (3 + fall * 8) });
      if (fall >= 1) {
        // sunny side up
        const z = over(seg(a, 2.75, 2.95)),
          X = c[0] + s * 29;
        f.g.blot(X, 113, 15 * z, 4.4 * z, mix(f.tint, [1.5, 1.5, 1.45], 0.7), 1);
        f.bit('dent', X, 111, 9 * z, [1.9, 1.15, 0.2], 1);
      }
      f.shout(pl() ? 'KO KO…' : 'CLUCK…', c[0] + s * 44, 30, 13, a, 0.65, { c: YELLOW });
      f.shout(pl() ? 'JAJKO!' : 'EGG!', c[0] + s * 44, 28, 20, a - 1.25, 0.85, { c: RED });
    }
  });

  /* ---------- and what only one of them does ---------- */

  // The alarm clock was up first.
  scene('am-alarm', {
    d: 4.5,
    noise: [[0, 'whoosh', 0, 0.8], [0.26, 'whack', 0], [0.5, 'squeak', 3, 0.7], [0.85, 'whoosh', 0, 0.8], [1.12, 'whack', 1], [1.15, 'puffs'], [1.62, 'boing', 1], [1.75, 'alarm'], [2.6, 'alarm'], [3.55, 'pop', 2], [3.75, 'yawn', 0, 0.8]],
    say: { en: ['Drrring!', 'The alarm clock was up first. It always is.'], pl: ['Drrryń!', 'Budzik wstał pierwszy. Jak zawsze.'] },
    clock(f, x, y, s, rot, ring) {
      f.pic('alarm-' + ((ring ? floor(f.now * 24) : turn(f, 1)) & 1), x, y, { sx: s, sy: s, rot: rot || 0 });
    },
    loop(f) {
      const k = beat(f, 1),
        n = turn(f, 1);
      f.room();
      f.me('rest', { rot: 0.01 * swing(f, 1) });
      this.clock(f, 71 + 11 * [0, 1, 0, -1][n & 3] + 11 * ([1, -1, -1, 1][n & 3] * ease(k)), 73 - 9 * hill(k), 1.05 * (1 + 0.06 * hill(k)), 0.13 * swing(f, 1));
    },
    oops(f, a) {
      const ring = a > 1.7 && a < 3.5,
        [x, y, r] = f.b.face,
        sw = a < 0.8 ? seg(a, 0, 0.27) : seg(a, 0.82, 1.12),
        back = a < 0.8 ? seg(a, 0.45, 0.8) : seg(a, 1.3, 1.6),
        p = lerp(-2.3, 0.75, sw * sw) * (1 - back) - 2.3 * back;
      let X, Y, rot = 0;
      if (a < 0.26) [X, Y] = [71, 73];
      else if (a < 0.55) {
        const q = seg(a, 0.2, 0.55);
        [X, Y, rot] = [lerp(71, 50, q), 73 - 40 * hill(q), -q * TAU];
      } else if (a < 1.08) [X, Y] = [50, 73 - 3 * abs(sin(a * 14))];
      else if (a < 1.62) {
        const q = seg(a, 1.08, 1.62);
        [X, Y, rot] = [lerp(50, x, q), lerp(73, y - r * 1.25, q) - 24 * hill(q), q * TAU];
      } else if (a < 3.55) [X, Y, rot] = [x + 1.5 * sin(a * 60), y - r * 1.25, 0.12 * sin(a * 50)];
      else {
        const q = seg(a, 3.55, 4);
        [X, Y, rot] = [lerp(x, 71, q), lerp(y - r * 1.25, 73, q) - 14 * hill(q), q * TAU];
      }
      f.room({ x: ring ? 0.8 * sin(a * 71) : 0 });
      f.me(ring || a < 0.3 ? 'wow' : a < 3.5 ? 'rest' : 'glad', { x: ring ? 1.8 * sin(a * 64) : 0, y: ring ? -abs(sin(a * 31)) : 0, rot: ring ? 0.02 * sin(a * 47) : 0 });
      if (a < 1.62) f.pic('pillow', 53, 62, { rot: p, sx: 1.2, sy: 1.2 });
      this.clock(f, X, Y, 1.05, rot, ring);
      if (a > 1.12) f.bits(12, (a - 1.12) * 0.55, 78, 66, 120, (i, Xx, Yy, q, s) => f.pic('feather-' + (i % 2), Xx, Yy, { rot: q, sx: 1.4 * s, sy: 1.4 * s }));
      f.shout(pl() ? 'BACH!' : 'WHAP!', 104, 44, 17, a - 0.26, 0.45, { c: PINK });
      f.shout(pl() ? 'BACH!' : 'WHAP!', 112, 60, 20, a - 1.12, 0.5, { c: PINK });
      for (let i = 0; i < 3; i++) f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', 108, 30 + 12 * i, 20, a - 1.75 - i * 0.55, 0.6, { c: [RED, YELLOW, BLUE][i] });
    }
  });

  // Home from the night shift, both of them.
  scene('am-moon', {
    d: 4,
    noise: [[0, 'gasp', 0, 0.7], [0.3, 'pfft', 0, 0.4], [1.5, 'yawn', 0], [2.6, 'yawn', 1, 0.7], [3.3, 'snooze', 0, 0.7]],
    say: { en: ['Shhh.', 'They have both been up all night.'], pl: ['Ćśśś!', 'Oboje pracowali całą noc.'] },
    moon(f, face, s, rot) {
      f.pic('pillow', 8, 114, { sx: 2.1, sy: 1.5, rot: -0.03 });
      f.pic('moon-' + face, 38, 86, { sx: 0.68 * s, sy: 0.68 * (2 - s), rot });
    },
    loop(f) {
      const k = sin(f.now * 1.5);
      f.room();
      this.moon(f, 'sleep', 1 + 0.015 * k, -0.16 + 0.02 * k);
      f.me('rest', { rot: 0.03 + 0.02 * k, sy: 1 + 0.012 * k });
      zeds(f, 52, 50, 3);
      zeds(f, 122, 46, 2);
    },
    oops(f, a) {
      f.room();
      this.moon(f, a < 1.4 ? 'wide' : a < 2.4 ? 'yawn' : a < 2.9 ? 'wink' : 'sleep', 1 + 0.1 * jelly(a, 18, 4) + (a > 1.4 && a < 2.4 ? 0.05 * hill(a - 1.4) : 0), -0.16 * seg(a, 2.6, 3.4));
      f.me(a < 1.4 ? 'wow' : a < 2.5 ? 'glad' : 'rest', { rot: a < 1.4 ? 0.04 * sin(a * 20) : 0.03 * seg(a, 2.6, 3.4) });
      f.shout(pl() ? 'ĆŚŚŚ!' : 'SHHH!', 92, 24, 22, a - 0.28, 1.1, { c: BLUE });
      if (a > 2.9) zeds(f, 52, 50, 3);
    }
  });

  // The fourth cup.
  scene('am-coffee', {
    d: 5,
    noise: [[0, 'slurp', 0], [0.5, 'gulp'], [0.75, 'boing', 1], [0.95, 'ratchet'], [1.15, 'ding'], [1.35, 'ratchet'], [1.55, 'paper', 0], [1.75, 'ratchet'], [1.95, 'ding'], [2.15, 'ratchet'], [2.35, 'paper', 1], [2.55, 'ding'], [2.7, 'ratchet'], [3.3, 'slide', 1], [3.65, 'thud'], [3.7, 'ding', 0, 0.8], [4.1, 'snooze', 0]],
    say: { en: ['The fourth cup.', 'Chapters nine to thirty-one, all before breakfast.'], pl: ['Czwarta kawa.', 'Rozdziały od dziewiątego do trzydziestego. Jeszcze przed śniadaniem.'] },
    loop(f) {
      const k = beat(f, 8),
        sip = k < 0.3,
        jit = k > 0.32 && k < 0.62 ? 1 : 0;
      f.room();
      f.me(jit ? 'wow' : 'rest', {
        x: jit * 1.2 * sin(f.now * 75),
        rot: sip ? -0.07 * hill(k / 0.3) : 0,
        wear: ([x, y, r]) => {
          const q = sip ? hill(k / 0.3) : 0;
          f.pic('mug', lerp(x + r * 2.2, x + r * 1.15, q), lerp(y + r * 2, y + r * 0.62, q), { rot: -0.85 * q, sx: 1.05, sy: 1.05 });
        }
      });
      if (!sip) for (let i = 0; i < 3; i++) {
        const q = (f.now * 0.6 + i / 3) % 1;
        f.pic('puff-' + i, 100 + 4 * sin(q * 6 + i), 62 - 24 * q, { sx: 0.35 + 0.4 * q, sy: 0.35 + 0.4 * q, a: 0.5 * hill(q) });
      }
    },
    oops(f, a) {
      const mad = a > 0.75 && a < 3.1,
        drink = hill(seg(a, 0, 0.7)),
        drop = seg(a, 3.35, 3.65);
      f.room({ x: mad ? 0.6 * sin(a * 90) : 0 });
      if (mad) for (const s of [-1, 1]) f.me('wow', { x: s * 6 * sin(a * 37), a: 0.35, free: true });
      f.me(a < 0.7 ? 'rest' : a < 3.35 ? 'wow' : 'rest', {
        x: mad ? 2.2 * sin(a * 88) : 0,
        y: mad ? -1.5 * abs(sin(a * 60)) : 0,
        rot: a < 0.75 ? -0.16 * drink : drop > 0 ? 0.42 * drop * drop + 0.03 * jelly(a - 3.65, 14, 4) : 0,
        sy: 1 + (mad ? 0.05 * sin(a * 33) : 0),
        wear: ([x, y, r]) => a < 0.75 && f.pic('mug', x + r * 1.1, y + r * 0.5, { rot: -1.5 * drink, sx: 1.2, sy: 1.2 })
      });
      // page after page after page
      for (let i = 0; i < 24; i++) {
        const q = a - 0.85 - i * 0.092;
        if (q < 0 || q > 1.7) continue;
        const vx = (f.r(i, 1) - 0.55) * 150;
        f.pic('page', 100 + vx * q + 7 * sin(q * 7 + i), 62 - (150 + 50 * f.r(i, 2)) * q + 120 * q * q, { rot: q * (f.r(i, 3) - 0.5) * 12, sx: 1.15, sy: 1.15 });
      }
      for (let i = 0; i < 4; i++) f.shout(pl() ? 'STUK STUK!' : 'CLACK CLACK!', CX + (i % 2 ? 30 : -30), 102 - 8 * i, 14, a - 0.9 - i * 0.52, 0.6, { c: [YELLOW, GREEN, BLUE, PINK][i] });
      f.shout('BAM!', 110, 40, 20, a - 3.65, 0.5, { c: RED });
      if (a > 4.0) zeds(f, 104, 58, 3);
    }
  });

  // It rains indoors, so one dresses for it.
  const WRAPS = 10;
  scene('am-rain', {
    d: 4.7,
    noise: [...[...Array(WRAPS).keys()].map((i) => [0.08 + i * 0.2, i % 2 ? 'zip' : 'whoosh', i % 2, i % 2 ? 0.5 : 0.35]), [2.3, 'hum', 46, 0.5], [2.75, 'gasp', 0, 0.7], [3.05, 'sneeze', 0], [3.1, 'boing', 0], [3.6, 'giggle', 0]],
    say: { en: ['It is a bit fresh in here.', 'One more scarf, and one can go outside.'], pl: ['Trochę tu wieje.', 'Jeszcze jeden szalik i można wychodzić.'] },
    drops(f, n) {
      for (let i = 0; i < n; i++) {
        const k = (f.now * (0.9 + 0.4 * f.r(i, 1)) + f.r(i, 2)) % 1,
          x = 90 + 62 * ((i + f.r(i + floor(f.now), 3)) / n),
          top = 14 + 12 * ((x - 121) / 32) ** 2;
        if (k < 0.5) f.bit('dent', x, lerp(-6, top, (k * 2) ** 1.6), 4, [0.8, 1.2, 1.6], 1);
        else {
          const q = (k - 0.5) * 2;
          for (const s of [-1, 1]) f.bit('dent', x + s * 9 * q, top - 9 * q + 14 * q * q, 2.6, [0.9, 1.3, 1.7], 1 - q);
        }
      }
    },
    loop(f) {
      const k = beat(f, 8),
        n = floor(k * 5);
      f.room();
      f.me(k * 5 - n < 0.3 ? 'glad' : 'rest', {
        rot: 0.02 * swing(f, 2),
        wear: (c) => {
          const [x, y] = mouth(c),
            z = [1.15, 0.9, 0.66, 0.4, 0][n];
          if (z) f.pic('toast', x - 9, y + 5, { sx: z, sy: z, rot: 0.2 });
        }
      });
      this.drops(f, 6);
    },
    oops(f, a) {
      const n = min(WRAPS, floor((a - 0.02) / 0.2)),
        off = a - 3.05,
        shake = a > 2.7 && off < 0 ? sin(a * 60) : 0,
        [x, y] = f.b.face;
      f.room();
      f.me(off < 0 ? (n < 8 ? 'wow' : 'rest') : 'glad', { x: shake, rot: off < 0 && n < WRAPS ? 0.05 * sin(a * 31) : 0, ...(off > 0 ? plop(off, 0.3) : {}) });
      const at = (i) => [x - 1 + 1.5 * sin(i * 2), lerp(y + 53, y + 6, i / (WRAPS - 1))];
      if (off < 0)
        for (let i = 0; i <= n && i < WRAPS; i++) {
          const q = ease(seg(a, 0.02 + i * 0.2, 0.2 + i * 0.2)),
            [X, Y] = at(i);
          f.pic('wrap-' + (i % 3), X + shake + (1 - q) * (i % 2 ? 46 : -46), Y, { sx: 0.35 + 0.65 * q, sy: 1, rot: 0.05 * sin(i * 3) });
        }
      else
        for (let i = 0; i < WRAPS; i++) {
          const [X, Y] = at(i),
            w = (i % 2 ? 1 : -1) * (60 + 120 * f.r(i, 5));
          f.pic('wrap-' + (i % 3), X + w * off, Y - (90 + 50 * f.r(i, 6)) * off + 230 * off * off, { rot: off * w * 0.09, a: 1 - seg(off, 0.9, 1.2) });
        }
      this.drops(f, 6);
      f.shout('MMF?', 48, 44, 14, a - 2.2, 0.6, { c: BLUE });
      f.shout(pl() ? 'A PSIK!' : 'ATCHOO!', 52, 56, 24, off, 0.95, { c: RED });
    }
  });

  // Hats, and somebody they do not stay on.
  scene('am-ghost', {
    d: 4.6,
    noise: [[0.1, 'hum', 46, 0.6], [0.8, 'pop', 0], [0.95, 'pop', 1], [1.1, 'pop', 2], [1.25, 'pop', 3], [1.4, 'pop', 4], [1.6, 'tada'], [2.75, 'slide', 1, 0.7], [3.05, 'clank', 0, 0.7], [3.12, 'thud', 0, 0.6], [3.2, 'crash', 0, 0.4], [3.5, 'boo'], [3.9, 'giggle', 1]],
    say: { en: ['They will not stay on.', 'It is not the hats.'], pl: ['Żaden nie pasuje.', 'To nie wina kapeluszy.'] },
    // (it is all head, more or less)
    head: [69, 47, 12.5],
    loop(f) {
      const k = beat(f, 6),
        n = ((turn(f, 6) % 5) + 5) % 5,
        [x, y, r] = this.head,
        on = seg(k, 0, 0.1),
        through = seg(k, 0.34, 0.74),
        bob = 3 * sin(f.now * 2);
      f.room();
      f.me(k > 0.36 && k < 0.85 ? 'wow' : 'rest', { y: bob });
      const Y = k < 0.34 ? y - r - 60 * (1 - on * on) + bob : lerp(y - r + bob, 116, through * through);
      hat(f, HATS[n], [x, Y + r * 1.02, r], { rot: through * 0.5, sy: 1 + (k > 0.74 ? 0.3 * jelly((k - 0.74) * 3, 20, 6) - 0.1 : 0), a: 1 - seg(k, 0.9, 1) });
    },
    oops(f, a) {
      const [x, y, r] = this.head,
        fall = a - 2.7,
        s = a < 0.75 ? 0.05 * sin(a * 55) : 0;
      f.room();
      f.me(a < 0.8 ? 'wow' : a < 2.7 ? 'glad' : a < 3.5 ? 'wow' : 'rest', { y: a < 0.75 ? -3 * a : 0, sx: 1 - s, sy: 1 + s });
      let Y = 0;
      for (let i = 0; i < 5; i++) {
        const q = seg(a, 0.72 + i * 0.15, 0.86 + i * 0.15),
          up = Y;
        Y -= [9, 9, 15, 14, 14][i];
        if (q <= 0) continue;
        if (fall < 0) hat(f, HATS[i], [x, y, r], { y: up - 50 * (1 - q), x: 1.2 * i * sin(a * 5), rot: 0.03 * i * sin(a * 5) });
        else {
          const v = min(1, (fall / (0.38 + 0.05 * i)) ** 2),
            X = x + (i - 2) * 13 * v;
          hat(f, HATS[i], [X, lerp(y + up, 116 + r * 1.02, v), r], { rot: v * (i - 2) * 0.35, sy: 1 + (v >= 1 ? 0.25 * jelly(fall - 0.4, 22, 5) : 0) });
        }
      }
      f.shout('MMMMM…', 122, 40, 14, a - 0.05, 0.65, { c: BLUE });
      f.shout('TA-DAM!', 124, 34, 19, a - 1.6, 1.0, { c: YELLOW });
      f.shout(pl() ? 'ŁUP!' : 'CLONK!', 122, 84, 20, a - 3.08, 0.6, { c: RED });
      f.shout(pl() ? 'BUU…' : 'BOO…', 122, 40, 14, a - 3.6, 0.8, { c: '#d9b0ff' });
    }
  });

  // One gargles before one plays.
  scene('am-gargle', {
    d: 4.4,
    noise: [[0, 'gulp'], [0.25, 'gargle', 0], [0.75, 'gargle', 1, 0.8], [1.1, 'honk', 0], [1.15, 'splash'], [1.6, 'splash', 0, 0.7], [2.0, 'gargle', 2, 0.6], [2.7, 'squeak', 2], [3.0, 'pop', 0], [3.05, 'quack'], [3.5, 'quack', 0, 0.7], [3.7, 'giggle', 0]],
    say: { en: ['You forgot to swallow.', 'So that is where the duck was.'], pl: ['Najpierw się połyka, potem się gra.', 'A więc to tam była kaczka.'] },
    loop(f) {
      const k = beat(f, 8),
        drink = k < 0.22,
        gar = k > 0.26 && k < 0.8;
      f.room();
      f.me(gar ? 'glad' : 'rest', {
        rot: drink ? -0.1 * hill(k / 0.22) : gar ? -0.13 + 0.02 * sin(f.now * 38) : 0,
        wear: (c) => {
          const [x, y] = mouth(c);
          if (drink) f.pic('mug', x - 8, y + 2 + 14 * (1 - hill(k / 0.22)), { sx: -1, sy: 1, rot: 0.9 * hill(k / 0.22) });
          if (gar) {
            for (let i = 0; i < 5; i++) {
              const q = (f.now * 2.3 + i / 5) % 1;
              bubble(f, x + 5 * sin(i * 2.4) + 2 * sin(q * 9), y - 3 - 13 * q, 2.6 * hill(q) + 0.4, 1);
            }
          }
        }
      });
      if (gar)
        for (let i = 0; i < 3; i++) {
          const q = (k - 0.26) * 3.4 - i * 0.5;
          if (q > 0 && q < 1) f.bit(i % 2 ? 'n2' : 'n1', 40 - 10 * q + 4 * sin(q * 6), 30 - 20 * q, 15, [0.6, 1.1, 1.7], min(1, (1 - q) * 3), { rot: 0.2 * sin(q * 5) });
        }
    },
    // the bell of the trumpet
    bell: [98, 53],
    wet(f, a) {
      for (let w = 0; w < 9; w++) {
        const q = a - 1.12 - w * 0.17;
        if (q > 0 && q < 0.9) spout(f, 7, q, this.bell[0], this.bell[1], 120, -100, 90, 7);
      }
    },
    oops(f, a) {
      const blow = a > 1.1 && a < 2.7,
        puff = seg(a, 0.3, 1.05) * (1 - seg(a, 1.1, 1.3));
      f.room();
      f.me(a < 1.1 ? 'rest' : a < 3 ? 'wow' : 'glad', { rot: blow ? 0.05 * sin(a * 44) - 0.05 : -0.12 * puff, sx: 1 + 0.07 * puff, sy: 1 + 0.03 * puff });
      if (f.w.sealed || a < 1.12) this.wet(f, a);
      const d = a - 3;
      if (d > 0) f.pic('toy-duck', this.bell[0] + 46 * d, this.bell[1] - 90 * d + 210 * d * d * (d < 0.62 ? 1 : 0) + (d >= 0.62 ? 25 : 0), { sx: 1.6, sy: 1.6, rot: d < 0.62 ? d * 9 : 0, a: 1 - seg(d, 1.1, 1.4) });
      else if (a > 2.55) f.me('wow', { sx: 1 + 0.05 * sin(a * 60), rot: 0.04 * sin(a * 50) });
      f.shout('GLU GLU GLU!', 118, 30, 14, a - 0.3, 0.8, { c: BLUE });
      f.shout(pl() ? 'CHLUST!' : 'SPLOOSH!', 112, 92, 22, a - 1.15, 0.9, { c: BLUE });
      f.shout(pl() ? 'KWAK!' : 'QUACK!', 124, 28, 20, a - 3.05, 0.9, { c: YELLOW });
    },
    out(f, a) {
      if (!f.w.sealed) this.wet(f, a);
    }
  });

  // This takes longer than the nocturne.
  scene('am-wig', {
    d: 4.4,
    noise: [[0, 'hair'], [0.9, 'hair', 0, 1], [1.7, 'creak', 0], [2.3, 'bang', 0, 0.5], [2.32, 'pop', 0], [2.4, 'poof'], [2.8, 'gasp'], [3.1, 'tweet', 1], [3.5, 'tweet', 3], [3.8, 'giggle', 0]],
    say: { en: ['Just a little volume.', 'There is a robin in it now.'], pl: ['Tylko trochę objętości.', 'Teraz mieszka tam rudzik.'] },
    dryer(f, u, x, y) {
      f.pic('dryer', x + 1.2 * sin(u * 30), y + 0.8 * sin(u * 37), { sx: 1.1, sy: 1.1, rot: 0.12 * sin(u * 4) });
      for (let i = 0; i < 4; i++) {
        const q = (u * 2.6 + i / 4) % 1;
        f.g.line(x - 2 - 13 * q, y + (i - 1.5) * 3.4, x - 8 - 15 * q, y + (i - 1.5) * 4, 1.5, [1.5, 1.6, 1.8], 0.7 * hill(q), 1);
      }
    },
    loop(f) {
      const k = beat(f, 10),
        z = k < 0.86 ? lerp(0.5, 0.98, ease(k / 0.86)) : lerp(0.98, 0.5, over(seg(k, 0.86, 0.92)));
      f.room();
      f.me(k > 0.7 && k < 0.9 ? 'glad' : 'rest', {
        rot: 0.02 * swing(f, 2),
        wear: ([x, y, r]) => f.pic('wig-0', x - 1, y - r * 0.92, { sx: z * (1 + 0.03 * sin(f.now * 21)), sy: z * (1 + 0.04 * sin(f.now * 17)), rot: -0.05 + 0.03 * sin(f.now * 13) })
      });
      const [x, y] = f.b.face;
      if (k < 0.84) this.dryer(f, f.now, x + 32 + 5 * z, y - 10 - 5 * swing(f, 3));
    },
    big(f, a) {
      const [x, y, r] = f.b.face,
        z = lerp(0.95, 3.5, ease(seg(a, 0.15, 2.2)));
      f.pic('wig-1', x - 1, y - r * 0.92, { sx: z * (1 + 0.02 * sin(a * 21)), sy: z * (1 + 0.03 * sin(a * 17)), rot: 0.04 * sin(a * 9) });
    },
    oops(f, a) {
      const [x, y] = f.b.face,
        pop = a - 2.3;
      f.room();
      f.me(a < 1 ? 'glad' : a < 3.2 ? 'wow' : 'glad', {
        ...(pop > 0 ? plop(pop, 0.3) : { sy: 1 + 0.03 * sin(a * 30) }),
        wear: ([X, Y, r]) => {
          if (pop < 0) return;
          const z = 0.62 + 0.1 * jelly(pop, 20, 5);
          f.pic('wig-1', X - 1, Y - r * 0.92, { sx: z, sy: z, rot: 0.1 * jelly(pop, 13, 3) });
          if (pop > 0.55) f.pic(pop % 0.5 < 0.25 ? 'robin-sing' : 'robin-sit', X, Y - r * 1.75 + 14 * (1 - over(seg(pop, 0.55, 0.75))), { sx: 1.1, sy: 1.1 });
        }
      });
      if (pop < 0) {
        this.big(f, a);
        this.dryer(f, a * 1.5, min(150, x + 34 + 22 * a), y - 8);
      } else {
        f.bits(18, pop, CX, 40, 170, (i, X, Y, rot, s) => f.bit('disc', X, Y, 13 * s, QH.INKS[i % 6], 1 - seg(pop, 0.8, 1.2), { rot }));
        f.poof(CX, 40, pop, 1.6);
      }
      f.shout(pl() ? 'WIUUUU!' : 'WHIRRRR!', 118, 100, 16, a - 0.1, 0.9, { c: BLUE });
      f.shout(pl() ? 'BUM!' : 'BANG!', CX, 50, 30, pop, 0.7, { c: PINK });
    },
    out(f, a) {
      // it does not stay in the room
      if (a > 1.3 && a < 2.3) {
        f.tint = [1.05, 1.02, 1];
        this.big(f, a);
      }
    }
  });

  // Never through a straw.
  scene('am-milk', {
    d: 4.6,
    noise: [[0, 'slurp', 1], [0.4, 'bubble', 0], [0.75, 'bubble', 1], [1.05, 'bubble', 2], [1.35, 'pump', 1], [1.75, 'pump', 2], [2.0, 'boing', 0, 0.6], [2.75, 'pop', 0], [2.78, 'splash'], [3.1, 'thud'], [3.12, 'squish'], [3.6, 'burp', 0], [3.95, 'giggle', 0]],
    say: { en: ['Never blow into the straw.', 'Breakfast is now also on the ceiling.'], pl: ['Nie dmucha się w słomkę!', 'Teraz śniadanie jest też na suficie.'] },
    glass(f, [x, y]) {
      f.pic('milk', x + 5, y + 25, { sx: 1.05, sy: 1.05, rot: -0.06 });
    },
    loop(f) {
      const c = mouth(f.b.face),
        k = beat(f, 4);
      f.room();
      f.me(k > 0.7 ? 'glad' : 'rest', { rot: 0.015 * swing(f, 1), sx: 1 + 0.02 * hill(k), wear: (q) => this.glass(f, mouth(q)) });
      fizz(f, 6, c[0] + 7, c[1] + 6, 10, 34, 4, [1.35, 1.3, 1.25]);
    },
    oops(f, a) {
      const blow = seg(a, 0.2, 2.0),
        up = ease(seg(a, 1.5, 2.5)) * (1 - seg(a, 2.75, 3.08) ** 2),
        R = 4 + 40 * blow * blow,
        y = -26 * up,
        [mx, my] = mouth(f.b.face),
        off = a - 2.75;
      f.room();
      f.me(a < 1.4 ? 'rest' : off < 0.6 ? 'wow' : 'glad', {
        y,
        rot: 0.05 * sin(a * 7) * up,
        ...(a > 3.08 ? plop(a - 3.08, 0.36) : {}),
        free: up > 0.2,
        wear: (c) => {
          const m = mouth(c);
          if (off < 0) this.glass(f, m);
          else f.pic('foam-0', m[0], m[1] - 2, { sx: 0.95, sy: 0.6 });
        }
      });
      if (off < 0 && a > 0.2) bubble(f, mx + 6 + 10 * blow, my + 2 + y - R * 0.55, R, 1, [1.45, 1.4, 1.35]);
      if (off > 0) {
        f.bits(16, off, mx + 14, my - 34, 160, (i, X, Y, rot, s) => f.bit('dent', X, Y, 8 * s, [1.7, 1.68, 1.6], 1));
        const spots = [[30, 26, 1.1], [120, 18, 1.3], [142, 60, 0.9], [52, 12, 0.8]];
        spots.forEach(([X, Y, s], i) => f.pic('splat-' + (i % 3), X, Y + 7 * off, { sx: s, sy: s * (1 + 0.1 * off), rot: i * 2, a: (1 - seg(a, 4.1, 4.6)) * min(1, off * 12), tint: mix(f.tint, [1.3, 1.28, 1.22], 0.6) }));
      }
      f.shout('BUL BUL BUL', 126, 96, 14, a - 0.4, 0.9, { c: BLUE });
      f.shout(pl() ? 'PLUM!' : 'POP!', CX, 34, 28, off, 0.7, { c: PINK });
      f.shout(pl() ? 'BEEK!' : 'BURP!', 126, 40, 16, a - 3.6, 0.8, { c: GREEN });
    }
  });

  // And one, and two, and three.
  scene('am-gym', {
    d: 4.3,
    noise: [[0, 'creak', 0], [0.1, 'slide', 0], [0.9, 'boing', 0], [1.0, 'slide', 1], [1.3, 'clank'], [1.75, 'spin'], [2.0, 'whizz'], [2.9, 'thud'], [3.0, 'tada'], [3.2, 'sparkle']],
    say: { en: ['And stretch …', 'He used to be a rubber band.'], pl: ['I rozciągamy się …', 'Kiedyś był gumką recepturką.'] },
    loop(f) {
      const n = ((turn(f, 1) % 8) + 8) % 8,
        k = beat(f, 1);
      f.room();
      if (n < 4) f.me(n % 2 ? 'glad' : 'wow', { y: -13 * hill(k), sx: 1 + 0.1 * hill(k), sy: 1 + 0.05 * hill(k) - 0.12 * exp(-k * 9), way: n % 2 ? -1 : 1 });
      else f.me(n % 2 ? 'rest' : 'glad', { sy: n % 2 ? lerp(0.72, 1, ease(k)) : lerp(1, 0.72, ease(k)), sx: n % 2 ? lerp(1.18, 1, ease(k)) : lerp(1, 1.18, ease(k)) });
      if (n >= 4 || n % 2 === 0) f.shout(String((n % 4) + 1), 34, 28, 17, k * 0.5, 0.42, { c: [YELLOW, GREEN, BLUE, PINK][n % 4] });
    },
    oops(f, a) {
      const b = f.b;
      f.room();
      if (a < 0.9) {
        const k = over(seg(a, 0.08, 0.4)) * (1 + 0.05 * sin(a * 26));
        f.me('wow', { sx: lerp(1, 2.5, k), sy: lerp(1, 0.42, k), free: true });
      } else if (a < 1.75) {
        const k = over(seg(a, 0.9, 1.25)) * (1 + 0.04 * sin(a * 26));
        f.me('wow', { sx: lerp(2.5, 0.5, k), sy: lerp(0.42, 1.26, k), free: true });
      } else if (a < 2.9) {
        // three cartwheels, there and back
        const k = seg(a, 1.75, 2.9);
        f.who(f.id, floor(a * 9) % 2 ? 'glad' : 'wow', { on: 'mid', x: 44 * sin(k * TAU), y: -4 - 10 * abs(sin(k * PI * 3)), rot: k * TAU * 3 });
      } else {
        f.me('glad', { ...plop(a - 2.9, 0.34) });
        f.shout('TA-DAM!', CX, 24, 22, a - 3.0, 1.2, { c: YELLOW });
        const q = a - 3;
        if (q > 0 && q < 0.8) for (let i = 0; i < 10; i++) f.bit('star5', b.mid[0] + cos(i * 0.63) * (20 + 80 * q), 58 + sin(i * 0.63) * (20 + 60 * q), 13 * (1 - q), QH.INKS[i % 6], 1, { rot: q * 5 + i });
      }
      f.shout(pl() ? 'I WSZERZ!' : 'AND WIDE!', CX, 30, 15, a - 0.15, 0.7, { c: GREEN });
      f.shout(pl() ? 'I WZWYŻ!' : 'AND TALL!', 126, 84, 15, a - 1.0, 0.7, { c: BLUE });
    }
  });

  // Before the knitting.
  scene('am-lift', {
    d: 5,
    noise: [[0, 'lift'], [0.55, 'spin'], [1.0, 'spin'], [1.6, 'whizz'], [2.0, 'whistle'], [2.85, 'slide', 1, 0.7], [3.0, 'bang', 0, 0.9], [3.03, 'crash', 0, 0.8], [3.1, 'whump'], [3.6, 'gasp', 0, 0.6], [3.9, 'giggle', 1]],
    cues: [[3.0, (f) => {
      const { play, stage } = f.game;
      play.shake(9);
      for (const w of stage.order) w.lag += 3 * (w.q.row > f.w.q.row ? 1 : -1);
    }]],
    say: { en: ['One hundred kilos.', 'And then a row of knitting.'], pl: ['Sto kilo.', 'A potem rządek na drutach.'] },
    loop(f) {
      const k = beat(f, 4),
        up = k < 0.32 ? over(k / 0.32) : k < 0.62 ? 1 : 1 - ease(seg(k, 0.62, 0.86)),
        t = up > 0.9 ? 0.8 * sin(f.now * 40) : 0;
      f.room();
      f.me(up > 0.6 ? 'glad' : 'rest', { rot: 0.05 * swing(f, 2), sy: 1 - 0.05 * (1 - up) });
      f.pic('barbell', 98 + t * 0.4, lerp(82, 17, up), { rot: 0.025 * sin(f.now * 7) + 0.004 * t, sx: 0.95, sy: 0.95 });
    },
    oops(f, a) {
      f.room({ y: 4 * jelly(a - 3.0, 36, 5) });
      const up = a > 1.6 && a < 3;
      f.me(a < 0.5 ? 'rest' : a < 2.6 ? 'glad' : a < 3.7 ? 'wow' : 'glad', { rot: 0.05 * sin(a * 6), x: a > 2.7 ? 12 * ease(seg(a, 2.7, 2.95)) * (1 - seg(a, 3.6, 4)) : 0, y: 3 * jelly(a - 3, 30, 5) });
      if (a < 0.5) f.pic('barbell', 98, lerp(82, 15, over(a / 0.45)), { sx: 0.95, sy: 0.95 });
      else if (a < 1.6) {
        // on one finger
        const w = 18 * (a - 0.5) ** 1.4,
          c = cos(w);
        f.pic('barbell', 98, 14, { sx: 0.95 * (abs(c) < 0.12 ? 0.12 : c), sy: 0.95, rot: 0.06 * sin(a * 9) });
      } else if (up) {
        const q = a - 1.6;
        if (q < 0.4) f.pic('barbell', 98, 14 - 340 * q, { rot: q * 14 });
        else if (a > 2.86) f.pic('barbell', 48, lerp(-40, 96, seg(a, 2.86, 3) ** 1.5), { rot: 0.35 });
      } else {
        f.pic('barbell', 48, 98, { rot: 0.35 - 0.05 * jelly(a - 3, 20, 4) });
        f.poof(48, 104, a - 3, 1.3);
      }
      if (a > 1.75 && a < 2.8) for (let i = 0; i < 2; i++) {
        const q = (a - 1.8 - i * 0.4) / 0.6;
        if (q > 0 && q < 1) f.bit('n1', 122 + 12 * q, 44 - 22 * q, 14, [1.6, 1.2, 0.5], min(1, (1 - q) * 3));
      }
      f.shout(pl() ? 'I HOP!' : 'HUP!', 40, 40, 19, a - 0.2, 0.7, { c: GREEN });
      f.shout(pl() ? 'ŁUBUDU!' : 'KABOOM!', CX, 44, 28, a - 3.0, 1.0, { c: RED });
    }
  });

  // Eleven all.
  scene('am-pillows', {
    d: 4.4,
    noise: [...[0, 1, 2, 3, 4, 5].map((i) => [0.06 + i * 0.22, 'whack', i % 2, 0.8]), [0.3, 'giggle', 0, 0.6], [0.85, 'giggle', 1, 0.6], [1.5, 'whoosh'], [1.62, 'bang', 0, 0.5], [1.65, 'puffs'], [2.1, 'meow', 1], [2.6, 'sneeze', 1], [3.2, 'giggle', 0], [3.5, 'giggle', 1]],
    say: { en: ['Eleven all.', 'The pillows have resigned.'], pl: ['Jedenaście do jedenastu.', 'Poduszki się poddały.'] },
    // the two of them move on their own, the table does not
    pair(f, pose, l, r) {
      f.me(pose, { crop: [52, -99, 116, 400], free: true });
      f.me(pose, { crop: [-99, -99, 52, 400], x: l[0], rot: 0, y: l[1] || 0, free: true });
      f.me(pose, { crop: [116, -99, 400, 400], x: r[0], y: r[1] || 0, free: true });
    },
    loop(f) {
      const k = beat(f, 2),
        n = turn(f, 2) & 1,
        hit = 5 * exp(-k * 7),
        back = [n ? -hit : 0, 0],
        there = [n ? 0 : hit, 0];
      f.room();
      this.pair(f, 'rest', back, there);
      const p = n ? 1 - k : k;
      f.pic('pillow', lerp(38, 122, p), 66 - 40 * hill(k), { on: 'mid', rot: (n ? -1 : 1) * k * TAU, sx: 1.15, sy: 1.15 });
      if (k < 0.5) f.bits(4, k * 0.8, n ? 138 : 30, 60, 60, (i, X, Y, rot, s) => f.pic('feather-' + (i % 2), X, Y, { rot, sx: 1.4 * s, sy: 1.4 * s, a: 1 - k * 2 }));
    },
    oops(f, a) {
      const n = floor(a / 0.22),
        q = a / 0.22 - n,
        burst = a - 1.62;
      f.room();
      const j = a < 1.4 ? 7 * exp(-q * 4) : 0;
      this.pair(f, burst < 0 ? 'wow' : 'glad', [n % 2 ? -j : 0, burst > 0 ? -4 * abs(sin(a * 9)) : 0], [n % 2 ? 0 : j, burst > 0 ? -4 * abs(sin(a * 9 + 1)) : 0]);
      if (a < 1.32)
        for (const s of [0, 1]) {
          const p = (n + s) % 2 ? 1 - q : q;
          f.pic('pillow', lerp(38, 122, p), 66 - (30 + 20 * s) * hill(q), { rot: a * 20 * (s ? 1 : -1), sx: 1.15, sy: 1.15 });
        }
      else if (burst < 0) {
        const p = ease(seg(a, 1.32, 1.62));
        f.pic('pillow', lerp(38, 72, p), 60 - 22 * hill(p * 0.6), { rot: p * 5, sx: 1.2, sy: 1.2 });
        f.pic('pillow', lerp(130, 96, p), 60 - 22 * hill(p * 0.6), { rot: -p * 5, sx: 1.2, sy: 1.2 });
      } else {
        f.poof(CX, 46, burst, 1.5);
        for (let i = 0; i < 46; i++) {
          const w = f.r(i, 1) * TAU,
            v = 30 + 90 * f.r(i, 2),
            out = 1 - exp(-burst * 3),
            x = CX + cos(w) * v * out + 7 * sin(burst * 3 + i),
            y = 46 + sin(w) * v * out * 0.6 + 16 * burst * burst * (0.5 + f.r(i, 3)) + 10 * burst;
          if (y < 126) f.pic('feather-' + (i % 2), x, y, { rot: sin(burst * 2.4 + i) * 1.2 + i, sx: 1.7, sy: 1.7 });
        }
      }
      f.shout(pl() ? 'BACH! BACH!' : 'WHAP! WHAP!', CX, 24, 17, a - 0.1, 1.0, { c: YELLOW });
      f.shout(pl() ? 'PUCH!' : 'POOF!', CX, 30, 26, burst, 0.8, { c: PINK });
    }
  });

  // Fresh, and rather jolly.
  scene('am-shave', {
    d: 6,
    noise: [[0, 'spray', 0], [0.3, 'spray', 1], [0.6, 'spray', 2], [0.95, 'hoho'], [1.15, 'jingle', 0], [1.5, 'pop', 1], [1.7, 'pop', 3], [1.9, 'pop', 5], [2.75, 'gasp'], [2.95, 'splash'], [3.2, 'glub'], [3.6, 'bubble', 0], [4.0, 'bubble', 2], [4.5, 'splash', 0, 0.8], [4.6, 'quack'], [5.1, 'giggle', 0]],
    say: { en: ['Ho ho ho!', 'He is only shaving.'], pl: ['Ho, ho, ho!', 'On się tylko goli.'] },
    rim: 79,
    // the man, and in front of him the bath
    tub(f, pose, down, wear) {
      f.me(pose, { crop: [-99, -99, 400, this.rim], y: down, wear, free: true });
      f.me('rest', { crop: [-99, this.rim, 400, 400], free: true });
    },
    loop(f) {
      const k = swing(f, 1),
        z = 1 + 0.05 * swing(f, 0.5);
      f.room();
      f.me('rest', {
        rot: 0.008 * k,
        wear: (c) => {
          const [x, y] = mouth(c);
          f.pic('foam-1', x, y, { sx: z, sy: z });
          f.pic('brush', x + 10 * k, y + 7 + 3 * swing(f, 0.5), { sx: -0.8, sy: 0.8, rot: 0.3 + 0.15 * k });
        }
      });
      fizz(f, 5, 92, 78, 90, 60, 4.5);
    },
    oops(f, a) {
      const dive = a > 2.9 && a < 4.5,
        d = a < 4.5 ? 78 * ease(seg(a, 2.88, 3.12)) : 78 * (1 - over(seg(a, 4.5, 4.72))),
        ho = a > 0.95 && a < 2.6;
      f.room();
      // out of the bath, one after the other
      ['red', 'green', 'gold'].forEach((n, i) => {
        const q = a - 1.5 - i * 0.2;
        if (q > 0 && q < 1.3) f.pic('present-' + n, 92 + (i - 1) * 46 + (i - 1) * 24 * q, 82 - 150 * q + 160 * q * q, { rot: (i - 1) * q * 3 + 0.2, sx: 0.95, sy: 0.95 });
      });
      this.tub(f, a < 0.9 ? 'wow' : ho ? 'glad' : 'rest', d + (ho ? -3 * abs(sin(a * 15)) : 0), (c) => {
        const [x, y] = mouth(c);
        if (a < 2.9) {
          const k = over(seg(a, 0.1, 0.8));
          f.pic('foam-2', x, y + 2, { sx: lerp(0.5, 0.95, k), sy: lerp(0.5, 0.95, k) * (1 + (ho ? 0.05 * sin(a * 30) : 0)) });
        }
        if (a > 4.4) {
          f.pic('hat-diver', c[0], c[1], { sx: 1.05, sy: 1.05 });
          f.pic('toy-duck', c[0], c[1] - 19, { sx: 0.95, sy: 0.95, rot: 0.12 * sin(a * 8) });
        }
      });
      if (dive) {
        // the beard could not come along
        f.pic('foam-2', 94 + 4 * sin(a * 3), 78 + 2 * sin(a * 6), { sx: 0.9, sy: 0.7 });
        fizz(f, 9, 92, 76, 60, 50, 6);
      }
      if (a > 2.9) spout(f, 14, a - 2.92, 92, 74, 0, -150, 190, 7);
      if (a > 4.5) spout(f, 14, a - 4.5, 92, 74, 0, -130, 170, 7);
      for (let i = 0; i < 3; i++) f.shout('HO!', 34 + 50 * i, 30 + 5 * (i % 2), 20, a - 0.98 - i * 0.24, 1.3 - i * 0.24, { c: [RED, YELLOW, GREEN][i] });
      f.shout(pl() ? 'PLUM!' : 'SPLASH!', 40, 52, 20, a - 2.95, 0.7, { c: BLUE });
      f.shout(pl() ? 'KWAK!' : 'QUACK!', 136, 34, 16, a - 4.65, 0.8, { c: YELLOW });
    }
  });

  // Two hundred teeth, and all of them under water.
  scene('am-fish', {
    d: 4.8,
    noise: [[0, 'scrub', 0], [0.5, 'scrub', 1], [1.0, 'bubble', 0], [1.3, 'pump', 0, 0.6], [1.7, 'pump', 2, 0.6], [2.1, 'glub'], [3.2, 'pop', 0], [3.45, 'squish'], [3.6, 'twinkle'], [4.0, 'giggle', 0, 0.7]],
    say: { en: ['Two hundred teeth.', 'It takes them until noon.'], pl: ['Dwieście zębów.', 'Do południa zdążą.'] },
    at: [97, 76],
    loop(f) {
      const b = swing(f, 0.5),
        [x, y] = this.at;
      f.room();
      f.me('rest', { y: 2 * sin(f.now * 1.7), rot: 0.02 * b, on: 'mid' });
      f.pic('foam-0', x, y + 2 * sin(f.now * 1.7), { sx: 0.8, sy: 0.8 });
      f.pic('brush', x + 4 * b, y + 2 * sin(f.now * 1.7), { sx: 0.95, sy: 0.95, rot: -0.55 + 0.05 * b });
      fizz(f, 8, x + 4, y - 4, 26, 74, 4);
    },
    oops(f, a) {
      const k = seg(a, 0.9, 2.0),
        up = ease(seg(a, 1.7, 3.0)),
        off = a - 3.2,
        fall = seg(a, 3.2, 3.45),
        b = f.b,
        y = off < 0 ? -24 * up + 2 * sin(a * 5) * up : -24 * (1 - fall * fall),
        m = [b.mid[0], b.mid[1]];
      f.room();
      f.me(a < 0.9 ? 'glad' : off < 0.5 ? 'wow' : 'glad', { on: 'mid', y, rot: up * 0.3 * sin(a * 2.4) * (1 - fall), ...(off > 0.25 ? plop(off - 0.25, 0.3) : {}) });
      if (a < 0.95) {
        const q = sin(a * 44);
        f.pic(a < 0.5 ? 'foam-0' : 'foam-1', this.at[0], this.at[1], { sx: 1 + 0.3 * a, sy: 1 + 0.3 * a });
        f.pic('brush', this.at[0] + 6 * q, this.at[1], { rot: -0.55 + 0.1 * q });
        fizz(f, 12, this.at[0], this.at[1], 50, 80, 6);
      }
      if (off < 0 && k > 0) bubble(f, m[0] + lerp(12, 0, k), m[1] + y, (8 + 38 * over(k)) * (1 + 0.02 * sin(a * 11)), 1, [0.9, 1.2, 1.35]);
      if (off > 0) {
        for (let i = 0; i < 14; i++) bubble(f, m[0] + cos(i * 0.45) * (30 + 70 * off), m[1] - 24 + sin(i * 0.45) * (30 + 60 * off), 5 * (1 - seg(off, 0.2, 0.8)), 1);
        twinkle(f, this.at[0] + 2, this.at[1] - 2, off - 0.4);
      }
      f.shout(pl() ? 'SZURU BURU!' : 'SCRUB SCRUB!', CX, 104, 16, a - 0.05, 0.85, { c: BLUE });
      f.shout(pl() ? 'PYK!' : 'POP!', 122, 34, 26, off, 0.6, { c: PINK });
      f.shout(pl() ? 'BŁYSK!' : 'TING!', 126, 44, 17, off - 0.6, 0.8, { c: YELLOW });
    }
  });

  // Again! Again!
  scene('am-baby', {
    d: 5,
    noise: [[0, 'giggle', 1, 0.8], [0.3, 'creak', 0, 0.7], [0.75, 'creak', 1, 0.7], [1.2, 'creak', 0], [1.6, 'whoosh'], [1.75, 'giggle', 1], [2.0, 'whizz'], [2.3, 'giggle', 0], [3.0, 'thud'], [3.05, 'squeak', 1], [3.4, 'giggle', 1], [4.0, 'giggle', 0]],
    say: { en: ['Again!', 'She has been awake since five.'], pl: ['Jeszcze raz!', 'Nie śpi od piątej rano.'] },
    loop(f) {
      const s = swing(f, 2);
      f.room();
      f.me(abs(s) > 0.8 ? 'glad' : 'rest', { rot: 0.13 * s, y: -2 * abs(s) });
      // she has company
      const k = beat(f, 2);
      f.pic('toy-teddy-' + (turn(f, 1) & 1), 34, 114 - 9 * hill(k), { sx: 1.25, sy: 1.25, rot: 0.1 * swing(f, 2) });
      f.pic('toy-duck', 140, 116 - 9 * hill((k + 0.5) % 1), { sx: -1.2, sy: 1.2 });
    },
    oops(f, a) {
      const b = f.b,
        spin = seg(a, 1.6, 2.95),
        rock = a < 1.6 ? lerp(0.15, 0.75, a / 1.6) * sin(a * 7.5) : 0;
      f.room();
      const fly = (n, i, s) => {
        const w = i * 2.1 + (a < 1.6 ? 0 : spin * TAU * 2),
          r = 58 * ease(seg(a, 0.9, 1.7)) * (1 - ease(seg(a, 2.9, 3.4))),
          X = lerp([34, 140, 24][i], b.mid[0] + cos(w) * r * 1.1, seg(a, 0.8, 1.4) * (1 - seg(a, 2.95, 3.3))),
          Y = lerp([112, 114, 112][i], 58 + sin(w) * r * 0.75, seg(a, 0.8, 1.4) * (1 - seg(a, 2.95, 3.3)));
        f.pic(n, X, Y, { rot: w, sx: s, sy: s });
      };
      if (a < 1.6) f.me('glad', { rot: rock, y: -8 * abs(rock) });
      else if (spin < 1) f.me(floor(a * 6) % 2 ? 'glad' : 'wow', { on: 'mid', y: -30 * hill(spin), rot: ease(spin) * TAU * 2 });
      else f.me('glad', { ...plop(a - 2.95, 0.34), rot: 0.1 * sin(a * 9) * seg(a, 3.3, 3.6) });
      fly('toy-teddy-0', 0, 1.25);
      fly('toy-duck', 1, 1.2);
      if (a > 0.8 && a < 3.4) fly('toy-ball', 2, 1.1);
      f.shout(pl() ? 'HI HI!' : 'HEE HEE!', 40, 40, 16, a - 0.05, 0.9, { c: PINK });
      f.shout(pl() ? 'WIIII!' : 'WHEEE!', CX, 22, 24, a - 1.65, 1.2, { c: BLUE });
      f.shout(pl() ? 'JESZCZE!' : 'AGAIN!', CX, 34, 24, a - 3.35, 1.4, { c: YELLOW });
    }
  });

  // He has three of them, to be on the safe side.
  scene('am-snore', {
    d: 5.6,
    noise: [[0, 'alarm'], [0.8, 'alarm', 0, 0.8], [1.45, 'snooze', 0], [1.75, 'pop', 1], [2.0, 'pop', 3], [2.25, 'pop', 5], [2.5, 'alarm', 0, 0.35], [3.3, 'alarm', 0, 0.35], [3.75, 'whoosh'], [3.8, 'pfft'], [3.9, 'boing', 0, 0.7], [4.1, 'boing', 2, 0.7], [4.4, 'snooze', 1]],
    say: { en: ['Nothing.', 'All three alarm clocks have been swallowed.'], pl: ['I nic.', 'Połknął wszystkie trzy budziki.'] },
    mouth: [43, 74],
    spots: [
      [76, 60],
      [98, 55],
      [121, 62]
    ],
    loop(f) {
      const s = sin((f.now * PI) / 2);
      f.room();
      f.me(s > 0 ? 'rest' : 'glad', { sy: 1 + 0.035 * s });
      this.spots.forEach(([x, y], i) => {
        const k = beat(f, 1),
          n = turn(f, 1) + i;
        f.pic('alarm-' + (n & 1), x + (n & 1 ? 3 : -3), y - 1.5 * s - (n & 1 ? 8 : 5) * hill(k), { sx: 0.82, sy: 0.82, rot: 0.14 * (n & 1 ? 1 : -1) });
      });
      zeds(f, 52, 58, 3);
    },
    oops(f, a) {
      const [mx, my] = this.mouth,
        inn = seg(a, 1.45, 2.3),
        full = a > 2.3 && a < 3.75,
        z = 1 + 0.1 * ease(inn) * (1 - over(seg(a, 3.75, 4)));
      f.room({ x: a < 1.4 ? 0.8 * sin(a * 80) : 0 });
      f.me(a < 1.4 ? 'wow' : a < 3.75 ? 'rest' : 'glad', { sy: z + (full ? 0.02 * sin(a * 70) : 0), sx: 1 + (full ? 0.01 * sin(a * 63) : 0) });
      this.spots.forEach(([x, y], i) => {
        const go = seg(a, 1.4 + i * 0.25, 1.75 + i * 0.25),
          out = a - 3.78 - i * 0.12,
          n = floor(a * 24 + i) & 1;
        if (go < 1) f.pic('alarm-' + n, lerp(x, mx, ease(go)) + (a < 1.4 ? 1.6 * sin(a * 66 + i) : 0), lerp(y, my, ease(go)) - (a < 1.4 ? 12 * abs(sin(a * 11 + i)) : 16 * hill(go)), { sx: 0.82 * (1 - 0.85 * go), sy: 0.82 * (1 - 0.6 * go), rot: go * 5 });
        else if (out > 0) f.pic('alarm-' + n, mx + (70 + 45 * i) * out, my - (150 + 24 * i) * out + 95 * out * out, { sx: 0.82 * min(1, 0.3 + out * 4), sy: 0.82 * min(1, 0.3 + out * 4), rot: out * 8 });
      });
      if (full) f.bit('n1', 104 + 3 * sin(a * 50), 40, 13, [1.6, 0.6, 0.4], 0.8, { rot: 0.3 * sin(a * 40) });
      f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', CX, 24, 24, a - 0.02, 1.25, { c: RED });
      f.shout('CHRRRRR…', 104, 32, 18, a - 1.5, 1.0, { c: BLUE });
      f.shout('drrr…', 104, 34, 11, a - 2.6, 1.0, { c: PINK });
      f.shout(pl() ? 'PFFFFU!' : 'PFFFFT!', 92, 100, 20, a - 3.78, 0.9, { c: GREEN });
      if (a > 4.6) zeds(f, 52, 58, 3);
    }
  });

  // Somebody else's breakfast.
  scene('am-sausage', {
    d: 5.2,
    noise: [[0, 'yip'], [0.2, 'slurp', 1], [0.55, 'munch'], [0.85, 'slurp', 0], [1.2, 'munch'], [1.5, 'slurp', 1], [1.85, 'munch'], [2.2, 'skid', 0, 0.8], [2.35, 'meow', 2], [2.9, 'bark', 0], [3.35, 'meow', 0], [3.8, 'boing', 0], [3.85, 'thud'], [4.2, 'bark', 1], [4.5, 'pant']],
    say: { en: ['It just keeps going.', 'There was a cat on the other end.'], pl: ['Końca nie widać …', 'Na drugim końcu był kot.'] },
    mouth: [80, 56],
    LEN: 46,
    // the string hangs out of his mouth to the left; `cut` of it has gone already
    string(f, x, y, cut, n, sag) {
      for (let i = 0; i < n; i++) {
        const from = i ? 0 : cut;
        f.g.push();
        f.g.move(x - (i ? this.LEN * i - cut : 0), y + (sag || 0) * i);
        f.g.scale(-1, 1);
        f.g.turn(0.16 + 0.05 * sin(f.now * 6 + i));
        f.pic('sausages', -from, 0, { crop: [from, -60, 90, 60] });
        f.g.pop();
      }
    },
    loop(f) {
      const k = beat(f, 10),
        n = floor(k * 6),
        q = k * 6 - n,
        [x, y] = this.mouth;
      f.room();
      f.me(q > 0.5 ? 'glad' : 'rest', { rot: 0.03 * swing(f, 1), y: -2 * abs(swing(f, 1)) });
      if (n < 5) this.string(f, x, y - 2 * abs(swing(f, 1)), min(this.LEN - 2, (n + ease(seg(q, 0, 0.35))) * 9.4), 1);
    },
    oops(f, a) {
      const [x, y] = this.mouth,
        tug = floor(a / 0.33) + ease(seg(a % 0.33, 0, 0.2)),
        cat = a - 2.25,
        snap = a - 3.8;
      f.room();
      const pull = a < 2.25 ? 1 : 0;
      f.me(a < 2.25 ? 'glad' : snap < 0 ? 'wow' : 'glad', { rot: pull * 0.09 * sin((a / 0.33) * PI * 2) + (snap > 0 ? 0.35 * jelly(snap, 9, 3) : 0), x: snap > 0 ? 14 * jelly(snap, 8, 3) : 0 });
      if (a < 2.25) this.string(f, x, y, (tug * 31) % this.LEN, 3, 3);
      else if (snap < 0) {
        this.string(f, x, y, 4, 1);
        const q = ease(seg(cat, 0, 0.35)),
          X = lerp(-30, x - 62, q);
        f.pic(cat < 0.7 ? 'cat-up' : a > 3.3 ? 'cat-meow' : 'cat-sit-0', X, 96, { sx: 1.05, sy: 1.05, rot: 0.06 * sin(a * 12) * (1 - seg(cat, 0.5, 0.8)) });
      } else f.pic('cat-leap', x - 62 - 210 * snap, 74 - 70 * snap + 120 * snap * snap, { sx: -1.05, sy: 1.05 });
      f.shout(pl() ? 'CIĄGNIJ!' : 'PULL!', 44, 26, 16, a - 0.1, 0.9, { c: YELLOW });
      if (cat > 0.4 && snap < 0) f.bit('ask', 64, 22, 18 * over(seg(cat, 0.4, 0.6)), [1.9, 1.5, 0.5], 1);
      f.shout(pl() ? 'MIAU!' : 'MEOW!', 40, 34, 18, snap, 0.7, { c: PINK });
    }
  });

  // It likes toast. And plates. And ...
  scene('am-plant', {
    d: 5.6,
    noise: [[0, 'creak', 1], [0.35, 'snap', 0], [0.42, 'gulp'], [0.8, 'munch'], [1.15, 'munch'], [1.5, 'munch'], [1.85, 'munch'], [2.3, 'hum', 46, 0.6], [2.75, 'ptui'], [2.8, 'whizz', 0, 0.6], [3.05, 'thud'], [3.1, 'squish'], [3.9, 'burp', 0], [4.5, 'giggle', 0]],
    say: { en: ['It spat her out again.', 'Too much vanilla.'], pl: ['Wypluła ją.', 'Za dużo cukru.'] },
    x: 130,
    loop(f) {
      const k = beat(f, 6),
        fly = seg(k, 0.06, 0.28),
        n = k < 0.02 ? 0 : k < 0.29 ? 1 : k < 0.8 ? 2 : 0,
        chew = k > 0.3 && k < 0.8 ? 0.06 * sin(f.now * 25) : 0;
      f.room();
      f.me(k < 0.3 ? 'glad' : 'rest', { rot: k < 0.1 ? 0.06 * hill(k * 10) : 0 });
      f.pic('plant-' + n, this.x, 118, { sx: -1 * (1 + chew), sy: 1 - chew, rot: 0.05 * swing(f, 2) - (n === 1 ? 0.12 : 0) });
      if (fly > 0 && fly < 1) f.pic('toast', lerp(84, 116, fly), lerp(68, 62, fly) - 34 * hill(fly), { rot: fly * 7, sx: 1.05, sy: 1.05 });
    },
    oops(f, a) {
      const b = f.b,
        eaten = a > 0.38 && a < 2.75,
        lean = a < 0.38 ? ease(a / 0.38) : a < 2.75 ? 1 : 1 - ease(seg(a, 2.75, 3.0)),
        X = lerp(this.x, 84, lean),
        z = lerp(1, 1.42, lean),
        chew = a > 0.6 && a < 2.3 ? 0.08 * sin(a * 18) : 0,
        n = a < 0.38 ? 1 : a < 2.35 ? 2 : a < 2.75 ? 0 : a < 3.0 ? 1 : a > 3.85 && a < 4.5 ? 1 : 0,
        d = a - 2.75;
      f.room();
      if (!eaten) {
        if (d < 0) f.me('wow', { rot: -0.06 * lean });
        else {
          const q = seg(d, 0, 0.3);
          f.me(d < 1.1 ? 'wow' : 'glad', q < 1 ? { on: 'mid', x: 40 * (1 - q), y: -26 * hill(q), rot: -TAU * (1 - q), free: true } : { ...plop(d - 0.3, 0.38), wear: ([x, y, r]) => hat(f, 'hat-pot', [x, y, r], { s: 0.9 }) });
        }
      }
      const h2 = 74 * z;
      f.pic('plant-' + n, X, 119, { sx: -z * (1 + chew), sy: z * (1 - chew) * (a > 3.85 ? 1 + 0.1 * hill(seg(a, 3.85, 4.4)) : 1), rot: -0.1 * lean + 0.03 * sin(a * 9) });
      // only the boots are left
      if (eaten && a < 2.4) {
        const mx = X - 18 * z,
          my = 119 - h2 * 0.68;
        f.who(f.id, 'wow', { crop: [-99, 97, 400, 400], on: 'feet', x: mx - b.feet[0] - 10, y: my - b.feet[1] + 2 * sin(a * 21), rot: 1.5 + 0.25 * sin(a * 17), s: 0.95 });
      }
      f.shout(pl() ? 'CHAPS!' : 'CHOMP!', 40, 30, 24, a - 0.36, 0.7, { c: GREEN });
      f.shout('MNIAM MNIAM', 48, 100, 15, a - 1.15, 1.1, { c: YELLOW });
      f.shout('PTUI!', 110, 34, 24, d, 0.65, { c: PINK });
      f.shout(pl() ? 'BEEEEK!' : 'BUUURP!', 104, 28, 24, a - 3.9, 1.0, { c: GREEN });
    }
  });

  // Five more minutes.
  scene('am-tent', {
    d: 5.2,
    noise: [[0, 'alarm'], [0.7, 'gasp'], [0.85, 'alarm', 0, 0.8], [1.35, 'patter'], [1.9, 'patter'], [2.45, 'yawn', 1], [2.5, 'talk', 3], [3.2, 'pfft', 0, 0.7], [3.4, 'whump', 0, 0.6], [4.1, 'snooze', 0, 0.7]],
    say: { en: ['Five more minutes.', 'The tent has gone back to bed.'], pl: ['Jeszcze pięć minut …', 'Namiot poszedł z powrotem spać.'] },
    loop(f) {
      const k = sin(f.now * 1.6);
      f.room();
      f.me('rest', { sy: 1 + 0.025 * k, sx: 1 - 0.012 * k });
      zeds(f, 92, 26, 3);
      f.pic('alarm-' + (turn(f, 1) & 1), 17, 116 - 6 * hill(beat(f, 1)), { sx: 0.95, sy: 0.95, rot: 0.1 * swing(f, 1) });
    },
    oops(f, a) {
      const walk = a > 1.3 && a < 2.4,
        x = 26 * ease(seg(a, 1.3, 2.4)) * (1 - ease(seg(a, 4.6, 5.2))),
        flat = seg(a, 3.2, 3.5) * (1 - ease(seg(a, 4.5, 5))),
        jump = a > 0.68 && a < 1.2 ? hill((a - 0.68) / 0.5) * 16 : 0,
        X = 17 + 14 * ease(seg(a, 0.6, 1.2)) * (1 - seg(a, 2.6, 3.2));
      f.room();
      f.me(a < 0.68 ? 'rest' : a < 2.4 ? 'wow' : 'glad', { x, y: -jump - (walk ? 7 * abs(sin(a * 14)) : 0), rot: walk ? 0.07 * sin(a * 14) : 0, sy: (1 - 0.6 * flat) * (1 + 0.1 * jelly(a - 3.5, 18, 5)), sx: 1 + 0.16 * flat, free: true });
      const ring = a < 1.7;
      f.pic('alarm-' + ((ring ? floor(a * 24) : turn(f, 1)) & 1), X + (ring ? 1.5 * sin(a * 63) : 0), 116 - (ring ? 7 * abs(sin(a * 16)) : 0), { sx: 1.1, sy: 1.1, rot: ring ? 0.12 * sin(a * 50) : 0 });
      f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', 60, 26, 20, a - 0.02, 0.8, { c: RED });
      f.shout(pl() ? 'JESZCZE 5 MINUT!' : '5 MORE MINUTES!', CX, 24, 16, a - 2.4, 1.7, { c: YELLOW });
      if (a > 3.9) zeds(f, 100, 58, 3);
    }
  });

  // Late. Or?
  scene('am-late', {
    d: 5.4,
    noise: [[0, 'gasp'], [0.1, 'boing', 0], [0.25, 'bang', 0, 0.6], [0.3, 'clank'], [0.95, 'patter'], [1.4, 'patter'], [1.9, 'patter'], [2.4, 'patter'], [2.75, 'skid'], [3.1, 'tick', 0, 1], [3.35, 'tock', 0, 1], [3.6, 'tick', 0, 1], [4.2, 'yawn', 0], [4.8, 'snooze', 0, 0.7]],
    say: { en: ['Late!', 'Then again, there is no rehearsal today.'], pl: ['Zaspałem!', 'Chociaż … dzisiaj nie ma próby.'] },
    loop(f) {
      const k = sin(f.now * 1.5);
      f.room();
      f.me('rest', { rot: 0.045 + 0.02 * k, sy: 1 + 0.012 * k });
      zeds(f, 88, 24, 3);
    },
    oops(f, a) {
      const b = f.b,
        half = b.w / 2;
      f.room({ y: 3 * jelly(a - 0.25, 40, 7) });
      const stuff = ([x, y, r]) => {
        const m = mouth([x, y, r]);
        f.pic('toast', m[0], m[1] + 1, { sx: 1.05, sy: 1.05, rot: 0.2 });
        f.pic('hat-pot', x, y - r * 2, { sx: 1.05, sy: 1.05, rot: 0.14 * sin(a * 16) });
      };
      if (a < 0.95) {
        const up = a < 0.25 ? ease(a / 0.25) : 1 - seg(a, 0.42, 0.62) ** 2;
        f.me('wow', { y: -14 * up, sy: a > 0.25 && a < 0.5 ? 0.86 : a > 0.62 ? plop(a - 0.62, 0.3).sy : 1.03, sx: a > 0.25 && a < 0.5 ? 1.14 : 1, free: true });
      } else if (a < 1.65) {
        const p = seg(a, 0.95, 1.65);
        f.me('wow', { x: (W + half) * p * p, y: -5 * abs(sin(a * 18)), rot: 0.14, free: true });
      } else if (a < 2.75) {
        const p = seg(a, 1.75, 2.75);
        f.me('wow', { x: lerp(-W - half * 0.4, 0, ease(p)), y: -5 * abs(sin(a * 18)) * (1 - seg(p, 0.85, 1)), rot: 0.12 * (1 - p), wear: stuff, free: true });
      } else f.me(a < 4.1 ? 'rest' : 'glad', { rot: 0.12 * jelly(a - 2.75, 11, 4) + 0.045 * seg(a, 4.3, 5), wear: a < 4.4 ? stuff : null });
      f.birds(b.face[0], 20, a - 0.35, 0.6);
      f.shout(pl() ? 'ZASPAŁEM!' : 'I’M LATE!', CX, 96, 21, a - 0.03, 0.95, { c: RED });
      if (a > 2.95 && a < 4.2) f.bit('ask', 116, 28, 24 * over(seg(a, 2.95, 3.15)), [1.9, 1.5, 0.5], 1, { rot: 0.1 * sin(a * 6) });
      f.shout(pl() ? 'AHA…' : 'OH…', 118, 60, 14, a - 3.7, 0.8, { c: BLUE });
      if (a > 4.6) zeds(f, 88, 24, 3);
    }
  });

  // Until one can see one's face in it.
  scene('am-panes', {
    glass: true,
    d: 4.3,
    noise: [[0, 'squeegee', 0], [0.45, 'squish'], [0.9, 'squeegee', 1], [1.5, 'squeak', 1], [1.9, 'squeegee', 0], [2.35, 'squeegee', 1], [2.95, 'pop', 1], [3.1, 'boing', 1, 0.7], [3.4, 'giggle', 0]],
    say: { en: ['Very clean.', 'So clean that he did not see it.'], pl: ['Bardzo czysta szyba.', 'Tak czysta, że jej nie widać.'] },
    loop(f) {
      // down in rows, and what is behind the rubber is clean
      const k = beat(f, 16),
        row = floor(k * 4),
        q = k * 4 - row,
        x = row % 2 ? lerp(150, 18, ease(q)) : lerp(18, 150, ease(q)),
        y = 30 + row * 26;
      f.room();
      f.me(row % 2 ? 'rest' : 'glad', { x: 8 * (x / CX - 1), rot: 0.04 * (x / CX - 1) });
      for (let i = 0; i < 44; i++) {
        const X = 8 + 152 * f.r(i, 1),
          Y = 8 + 104 * f.r(i, 2),
          r = clamp(floor((Y - 4) / 26), 0, 3),
          wiped = r < row || (r === row && (row % 2 ? X > x : X < x));
        if (!wiped) f.bit('dent', X, Y + 3 * q * f.r(i, 4), 6 + 8 * f.r(i, 3), [1.35, 1.42, 1.5], 0.85);
      }
      f.pic('squeegee', x, y + 16, { sx: 1.25, sy: 1.25, rot: (row % 2 ? -1 : 1) * 0.35 });
    },
    oops(f, a) {
      const [x, y, r] = f.body('wow').face,
        on = over(seg(a, 0.25, 0.48)) * (1 - ease(seg(a, 2.9, 3.15))),
        slide = ease(seg(a, 1.3, 2.8)),
        z = lerp(1, 2.7, on),
        Y = lerp(y, 48 + 40 * slide, on),
        X = lerp(x, CX + 3 * sin(a * 5) * slide, on);
      f.room();
      f.me(a < 3.2 ? 'wow' : 'glad', { on: 'face', x: X - x, y: Y - y, s: z, sx: 1 + 0.12 * on, sy: 1 - 0.06 * on, rot: 0.1 * sin(a * 3) * on * slide, free: true });
      if (on > 0.8) {
        // nose, and breath
        const R = r * z;
        f.bit('disc', X, Y + R * 0.16, R * 0.62, mix(f.tint, [1.35, 0.75, 0.62], 0.75), 0.95);
        f.bit('dent', X - R * 0.05, Y + R * 0.1, R * 0.4, [1.5, 0.95, 0.8], 0.9);
        const fog = seg(a, 0.6, 1.6) * (1 - seg(a, 2.6, 2.9));
        f.bit('dent', X, Y + R * 0.72, R * 2.1 * (0.6 + 0.4 * fog), [1.3, 1.35, 1.45], 0.55 * fog);
        // and where he has been
        if (slide > 0.05) f.g.line(X, 48, X, Y, 14, [1.4, 1.45, 1.5], 0.35, 0, 24);
      }
      f.shout(pl() ? 'BĘC!' : 'BONK!', 34, 30, 22, a - 0.45, 0.65, { c: RED });
      f.shout(pl() ? 'SKRZYYYP…' : 'SQUEEEAK…', 126, 34, 15, a - 1.4, 1.2, { c: BLUE });
    }
  });

  // Breakfast at forty fathoms.
  scene('am-dive', {
    d: 6,
    noise: [[0, 'pop', 2], [0.1, 'splash'], [0.5, 'glub'], [1.0, 'bubble', 0], [1.4, 'bubble', 2], [1.8, 'quack', 0, 0.8], [2.4, 'glub', 0, 0.8], [2.9, 'honk', 2, 0.6], [3.7, 'pop', 0], [3.75, 'gargle', 0], [4.4, 'slurp', 1], [4.9, 'thud'], [5.0, 'squish'], [5.3, 'giggle', 0]],
    say: { en: ['Dive! Dive!', 'Who pulled out the plug?'], pl: ['Zanurzenie!', 'A kto wyciągnął korek?'] },
    loop(f) {
      const k = swing(f, 2);
      f.room();
      f.me('rest', { rot: 0.015 * k, wear: ([x, y]) => f.pic('hat-diver', x, y - 1, { sx: 1, sy: 1, rot: 0.03 * k }) });
      const [x, y] = f.b.face;
      fizz(f, 5, x + 12, y - 12, 14, 34, 3.6);
      f.pic('mug', 100, 72 - 7 * hill(seg(beat(f, 8), 0.1, 0.4)), { rot: -0.3 * hill(seg(beat(f, 8), 0.1, 0.4)) });
    },
    oops(f, a) {
      const full = ease(seg(a, 0.1, 1.5)) * (1 - ease(seg(a, 3.75, 4.85))),
        top = lerp(128, 26, full),
        out = seg(a, 3.75, 4.85),
        fl = full * (1 + 0.1 * sin(a * 3)),
        b = f.b;
      f.room();
      f.me(a < 0.4 || out > 0 ? 'wow' : 'glad', {
        on: 'mid',
        y: -16 * fl,
        x: 6 * sin(a * 2) * full,
        rot: out > 0 && out < 1 ? ease(out) * TAU : 0.09 * sin(a * 2.4) * full,
        s: out > 0 && out < 1 ? 1 - 0.25 * hill(out) : 1,
        ...(a > 4.85 ? plop(a - 4.85, 0.3) : {}),
        free: full > 0.3,
        wear: ([x, y]) => f.pic('hat-diver', x, y - 1, {})
      });
      if (full > 0.02) {
        // the water, and whoever came in with it
        const p = seg(a, 1.6, 3.6);
        if (p > 0 && p < 1) f.pic('penguin-slide', lerp(200, -40, p), 96 + 6 * sin(a * 5), { sx: -1.1, sy: 1.1, rot: 0.1 * sin(a * 4) });
        fizz(f, 10, 84, 122, 150, 100 * full, 4.5);
        f.g.fade(-4, top, W + 8, H - top + 4, [0.12, 0.42, 0.62], 0.42, [0.03, 0.16, 0.42], 0.66, 0);
        for (let i = 0; i < 12; i++) f.bit('dent', -4 + i * 16 + 5 * sin(a * 3 + i), top + 1.4 * sin(a * 5 + i * 1.7), 13, [1.1, 1.5, 1.7], 0.6);
        f.pic('toy-duck', 128 + 8 * sin(a * 1.3) - 50 * out, top + 5 + 1.5 * sin(a * 4), { sx: 1.35, sy: 1.35, rot: 0.14 * sin(a * 3) + out * 6 });
      }
      f.shout(pl() ? 'BUL BUL!' : 'GLUG GLUG!', 128, 92, 17, a - 0.55, 1.0, { c: BLUE });
      f.shout(pl() ? 'SIORB!' : 'SLURP!', CX, 44, 22, a - 3.8, 0.9, { c: GREEN });
      void b;
    }
  });

  /* ---------- who does what ---------- */

  // The first one is what they do every morning; the others when they feel like it.
  QH.MORNING = {
    accordion: ['am-panes', 'am-toast', 'am-brush'],
    astronomer: ['am-moon'],
    bass: ['am-late', 'am-pancake', 'am-hen'],
    broom: ['am-idle'],
    cello: ['am-milk', 'am-brush', 'am-toast'],
    clock: ['am-alarm', 'am-hats'],
    cradle: ['am-baby'],
    dog: ['am-sausage'],
    fish: ['am-fish'],
    ghost: ['am-ghost'],
    glasses: ['am-hats', 'am-toast'],
    gramophone: ['am-pancake', 'am-hats'],
    knitter: ['am-lift', 'am-hen', 'am-toast'],
    leak: ['am-rain', 'am-brush', 'am-pancake'],
    morse: ['am-dive', 'am-toast'],
    novelist: ['am-coffee', 'am-brush', 'am-hen'],
    piano: ['am-wig', 'am-toast', 'am-hats'],
    pingpong: ['am-pillows'],
    plants: ['am-plant', 'am-hen', 'am-brush'],
    shower: ['am-shave', 'am-hats'],
    snorer: ['am-snore'],
    tap: ['am-gym', 'am-pancake', 'am-hats'],
    tent: ['am-tent'],
    trumpet: ['am-gargle', 'am-brush', 'am-hen']
  };
  void CY;
})(typeof window !== 'undefined' ? window : globalThis);
