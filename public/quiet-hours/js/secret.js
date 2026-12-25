/* Quiet Hours: nobody at home.

   Somebody has gone to work, the door falls shut, and the flat takes a deep
   breath. This is what goes on in there until the key turns in the lock again.
   Whoever touches the window catches them at it.

   The scenes are made like the ones in morning.js, only that nobody in them pays
   any rent:
     cast     who is in there and what they do, over and over
     oops     they have been seen, `a` seconds ago
     d        how long it takes until they have calmed down
     again    they have all been scattered by then, and come back in
     left     who is always the last one out
   All of them can come in, go out, and go out in a hurry. That is done once, for
   everybody, in `dash`. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, min, max, abs, exp, sqrt, atan2 } = Math;
  const { seg, hill, over, jelly, plop, mix, pl, W, H, CX, CY, RED, BLUE, PINK, GREEN, YELLOW, STEP, zeds, bubble, fizz, spout, hat, HATS, twinkle } = QH.kit;
  const { lin } = QH;

  // (the same three as in morning.js: how far into a round of `n` steps, which round, and to and fro)
  const beat = (f, n) => (((f.now / (STEP * (n || 1))) % 1) + 1) % 1;
  const turn = (f, n) => floor(f.now / (STEP * (n || 1)));
  const swing = (f, n) => sin((PI * f.now) / (STEP * (n || 1)));

  /* ---------- in, out, and out in a hurry ---------- */

  // What they run with: pictures, how many there are, and how far down the feet are if they were rolled up.
  const LEGS = {
    penguin: ['penguin-walk-', 4],
    mouse: ['mouse-run-', 4],
    cat: ['cat-walk-', 6],
    dog: ['dog-run-', 4],
    ginger: ['ginger-run-', 4],
    squirrel: ['squirrel-run-', 3],
    hedgehog: ['hedgehog-walk-', 4],
    duck: ['duck-walk-', 4],
    duckling: ['duckling-walk-', 4],
    unicorn: ['unicorn-walk-', 6],
    turon: ['turon-walk-', 4],
    reindeer: ['reindeer-red-', 4],
    owl: ['owl-fly-', 3],
    pigeon: ['pigeon-fly-', 2],
    robin: ['robin-fly-', 2],
    dragon: ['dragon-fly-', 4]
  };
  const IN = 0.7;
  // Whoever lives here comes in on the side where there is more room (morning.js), so the others leave on the other one.
  const exit = (f) => (f.b.face[0] < CX ? -1 : 1);
  // How far somebody has got who has been running for `k` seconds.
  const run = (k) => 60 * k + 560 * k * k;

  // Everybody out, `a` seconds after somebody has said so. Below zero they are still on their way in.
  // `draw` is the scene as it always is; what it draws is caught here and sent to the door.
  function dash(f, a, draw, o) {
    const { g } = f,
      q = o || {},
      out = a >= 0,
      way = exit(f),
      base = g.m[4],
      { pic, bit, front, room } = f,
      here = out ? 1 - seg(a, 0.1, 0.42) : 1 - seg(-a, 0, IN * 0.8);
    let block = 0,
      up = 0;
    const stay = (fn, ...l) => {
      g.push();
      g.m[4] -= block;
      g.m[5] += up;
      const r = fn.apply(f, l);
      g.pop();
      return r;
    };
    f.here = q.solid ? 1 : here;
    g.push();
    f.room = (p) => {
      stay(room, p);
      const k = max(0, out ? a - 0.24 : -a - 0.06);
      g.m[4] += way * run(k) - block;
      block = f.slid = g.m[4] - base;
      if (!q.solid || up) return;
      up = (out ? 13 * hill(a / 0.16) : 0) + (k > 0 ? 8 * abs(sin(k * 17)) : 0);
      g.m[5] -= up;
    };
    f.pic = (name, x, y, p) => {
      const l = p || {};
      // the furniture does not run
      if (/^(day|drape)/.test(name)) return stay(pic, name, x, y, l);
      if (l.stay) return stay(pic, name, x, y, { ...l, a: (l.a === undefined ? 1 : l.a) * here });
      // (all in one piece, whatever it is made of)
      if (q.solid) return pic.call(f, name, x, y, l);
      const m = g.m,
        X = clamp(m[0] * x + m[2] * y + m[4] - block - base, 0, W),
        far = way > 0 ? 1 - X / W : X / W,
        // (a hat is always a little behind)
        k = q.whole ? max(0, out ? a - 0.24 : -a - 0.06) : max(0, out ? a - 0.14 - 0.22 * far - (/^(hat|wig|shades)/.test(name) ? 0.05 : 0) : -a - 0.12 * far),
        legs = !q.whole && k > 0 && !l.crop && LEGS[name.split('-')[0]],
        flip = (out ? way : -way) * (m[0] < 0 ? -1 : 1);
      g.push();
      g.m[4] += way * run(k) - block;
      g.m[5] -= (out ? 13 * hill(a / 0.16) : 0) + (k > 0 ? 8 * abs(sin(k * 17 + X)) : 0);
      const r = legs
        ? pic.call(f, legs[0] + (floor(f.now * 15 + X * 0.2) % legs[1]), x, y + (name === 'hedgehog-ball' ? 13 * abs(l.sy || 1) : 0), { ...l, rot: 0.1 * flip, sx: flip * abs(l.sx || 1), sy: abs(l.sy || 1) })
        : pic.call(f, name, x, y, l);
      g.pop();
      return r;
    };
    f.bit = (name, x, y, s, c, v, p) => bit.call(f, name, x, y, s, c, v * f.here, p);
    f.front = () => stay(front);
    f.shout = () => {};
    try {
      draw();
    } finally {
      for (const k of ['room', 'pic', 'bit', 'front', 'shout']) delete f[k];
      f.here = 1;
      f.slid = 0;
    }
    g.pop();
    if (!out) return;
    // nothing but dust
    for (let i = 0; i < 5; i++) {
      const k = (a - 0.26 - i * 0.06) / 0.5;
      if (k > 0 && k < 1) f.pic('puff-' + (i % 3), CX + way * (i * 32 - 62) + way * 14 * k, 108 - 10 * k, { sx: 0.8 + k, sy: 0.7 + 0.8 * k, rot: i + k, a: 0.8 * (1 - k), tint: [1.05, 1, 0.95] });
    }
    for (let i = 0; i < 4; i++) {
      const k = seg(a, 0.22 + i * 0.07, 0.56 + i * 0.07),
        x = CX + way * (260 * k - 130);
      if (k > 0 && k < 1) g.line(x, 34 + i * 19, x - way * 56, 34 + i * 19, 2.4, [1.3, 1.3, 1.35], 0.55 * hill(k), 0, 0.5);
    }
    if (!q.left) return;
    f.shout(pl() ? f.one(['KLUCZE!', 'W NOGI!', 'WRACA!', 'CHODU!'], 5) : f.one(['KEYS!', 'LEG IT!', 'SCRAM!', 'RUN!'], 5), CX, 28, 23, a - 0.03, 0.72, { c: f.one([RED, YELLOW, PINK], 6) });
    // and one of them has not been listening
    const k = seg(a, 0.42, 0.56),
      z = max(0, a - 0.88),
      s = q.size || 1.9,
      [n, m] = LEGS[q.left.split('-')[0]] || [q.left, 0];
    if (k > 0) f.pic(z > 0 && m ? n + (floor(a * 24) % m) : q.left, CX - way * 22 + way * 3400 * z * z, lerp(64, 113, k * k) - (z > 0 ? 5 * abs(sin(a * 30)) : 0), { sx: (a < 0.72 ? -way : way) * s * plop(a - 0.56, 0.3).sx, sy: s * plop(a - 0.56, 0.3).sy });
    if (a > 0.6 && z <= 0) f.bit('ask', CX - way * 22, 113 - 21 * s, 15, [1.9, 1.5, 0.5], 1);
  }

  const RUN = [[0, 'latch', 0, 1], [0.05, 'gasp', 0, 0.6], [0.2, 'patter', 0, 0.9], [0.3, 'whoosh', 0, 0.6], [0.56, 'pop', 1, 0.5], [0.86, 'squeak', 2, 0.6]];

  function secret(name, o) {
    const loop = o.loop || function (f, u) {
        f.room();
        this.cast(f, u);
      },
      { oops, out, d, whole, solid } = o,
      how = { whole, solid },
      LAST = 0.55;
    QH.scene(name, {
      left: 'mouse-run-0',
      ...o,
      last: d,
      loop(f, u) {
        const all = () => loop.call(this, f, u),
          b = f.hit === undefined ? 1e9 : f.now - f.hit - d;
        f.here = 1;
        if (f.away !== undefined) dash(f, f.now - f.away, all, this);
        else if (f.hit === undefined && u < IN) dash(f, u - IN, all, how);
        // twice is enough: they make room for somebody else (day.js sees to that)
        else if (f.n > 1 && b < 0.6) dash(f, (b + LAST) * 1.5, all, how);
        else if (f.n > 1 && b < 0.6 + IN) dash(f, b - 0.6 - IN, all, how);
        else all();
      },
      oops(f, a, u) {
        const all = () => oops.call(this, f, a, u);
        f.here = 1;
        if (f.away !== undefined) dash(f, f.now - f.away, all, this);
        else if (f.n > 1 && a > d - LAST) dash(f, (a - d + LAST) * 1.5, all, how);
        else if (this.again && a > d - IN) dash(f, a - d, () => loop.call(this, f, u), how);
        else all();
      },
      out: out && function (f, a) {
        if (f.away === undefined) out.call(this, f, a);
      },
      flee(f, t) {
        const { play } = f.game;
        f.away = t;
        for (const [at, k, m, v] of RUN) play.noise(k, f.w.q.x + CX, { in: at, m, v });
      }
    });
  }

  /* ---------- odds and ends ---------- */

  const nth = (n, m) => ((n % m) + m) % m;
  const WHITE = [0.95, 0.95, 0.97],
    PINK2 = [1.9, 0.75, 1.25],
    BLACK = [0.012, 0.01, 0.02],
    INK = [0.02, 0.004, 0.05];
  // Everything here is painted in the light of the room.
  const dyed = (f, c) => [c[0] * f.tint[0], c[1] * f.tint[1], c[2] * f.tint[2]];
  // An egg shape, a soft one, four corners and a stick: for what nobody has made a model of.
  const oval = (f, x, y, w, h, c, a, rot) => QH.bits.draw(f.g, 'disc', x, y, w, h, dyed(f, c), (a === undefined ? 1 : a) * f.here, { rot: rot || 0 });
  const soft = (f, x, y, w, h, c, a, rot) => QH.bits.draw(f.g, 'dent', x, y, w, h, dyed(f, c), (a === undefined ? 1 : a) * f.here, { rot: rot || 0 });
  const slab = (f, p, c, a) => {
    const [r, u, b] = dyed(f, c);
    f.g.face(f.g.white.t, p[0], p[1], 0.5, 0.5, p[2], p[3], 0.5, 0.5, p[4], p[5], 0.5, 0.5, p[6], p[7], 0.5, 0.5, r, u, b, (a === undefined ? 1 : a) * f.here, 0, 0);
  };
  const rod = (f, x0, y0, x1, y1, w, c, a) => {
    const k = dyed(f, c),
      v = (a === undefined ? 1 : a) * f.here;
    f.g.line(x0, y0, x1, y1, w, k, v);
    f.g.line(x0 - w * 0.16, y0 - w * 0.16, x1 - w * 0.16, y1 - w * 0.16, w * 0.34, k.map((u) => u * 1.5 + 0.05), 0.7 * v);
  };
  // What keeps somebody on the floor.
  const foot = (f, x, y, r, a) => f.g.blot(x, y, r, r * 0.2, INK, (a === undefined ? 0.42 : a) * f.here);

  // A line through all these points, to be walked along at an even pace: 0 is the beginning, 1 the end.
  const along = (l) => {
    const p = [],
      n = l.length - 1;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [l[max(0, i - 1)], l[i], l[i + 1], l[min(n, i + 2)]];
      for (let j = 0; j < 9; j++) {
        const t = j / 9;
        p.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
      }
    }
    p.push(l[n]);
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return (k) => {
      const w = k * s[s.length - 1];
      let i = 1;
      while (i < p.length - 1 && s[i] < w) i++;
      const t = (w - s[i - 1]) / (s[i] - s[i - 1]);
      return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)];
    };
  };

  // A small cloud, for when there is enough to look at already (the big one is in silly.js).
  const cloud = (f, x, y, a, z, c) => {
    if (a < 0 || a > 0.8) return;
    const k = a / 0.8,
      q = sqrt(k);
    for (let i = 0; i < 7; i++) {
      const w = i * 2.4 + f.seed,
        r = (12 + 32 * q) * z * (i > 4 ? 0.3 : 1);
      f.pic('puff-' + (i % 3), x + cos(w) * r, y + sin(w) * r * 0.85, { sx: z * (1.1 + 1.5 * q), sy: z * (1.1 + 1.5 * q), rot: w + k, a: min(1, (1 - k) * 1.7), tint: c || [1, 0.96, 1.05] });
    }
  };

  // Something thin that hangs between two hands.
  const thread = (f, x0, y0, x1, y1, sag, c, w) => {
    const k = dyed(f, c);
    let X = x0,
      Y = y0;
    for (let i = 1; i <= 8; i++) {
      const A = lerp(x0, x1, i / 8),
        B = lerp(y0, y1, i / 8) + sag * hill(i / 8);
      f.g.line(X, Y, A, B, w || 1.6, k, f.here);
      [X, Y] = [A, B];
    }
  };
  // The furniture of this flat, or a piece of it, drawn once more: whoever is behind it is behind it.
  const piece = (f, l, x, y, o) => f.pic('day' + (f.near ? '@' : ':') + f.id, x || 0, y || 0, { ...(o || {}), crop: l });
  // Cut out along the edges, so that it can be moved without taking half the wall along: [four corners, four corners ...]
  const cut = (f, l, x, y) => {
    const p = f.art.patch('day' + (f.near ? '@' : ':') + f.id),
      [r, u, b] = f.tint;
    if (!p) return;
    const U = (v) => p.u0 + ((p.u1 - p.u0) * (v - p.x0)) / (p.x1 - p.x0),
      V = (v) => p.v0 + ((p.v1 - p.v0) * (v - p.y0)) / (p.y1 - p.y0),
      X = x || 0,
      Y = y || 0;
    for (const q of l) f.g.face(p.t, q[0] + X, q[1] + Y, U(q[0]), V(q[1]), q[2] + X, q[3] + Y, U(q[2]), V(q[3]), q[4] + X, q[5] + Y, U(q[4]), V(q[5]), q[6] + X, q[7] + Y, U(q[6]), V(q[7]), r, u, b, 1, 0, 0);
  };

  // Down at the bottom, but not behind the railings.
  const low = (f) => (f.game.play.L.balconies.includes(f.id) ? 86 : 101);

  // How long it has been quiet again.
  const since = (f, d) => (f.hit === undefined ? 1e9 : f.now - f.hit - d);

  // Statues! Everybody just as they were when the window was touched.
  const still = (f, fn, late) => {
    const t = f.now;
    f.now = f.hit + (late || 0);
    fn();
    f.now = t;
  };
  // The only things that still move are the eyes. [x, y, how big] of them, wherever they can be seen:
  const EYES = {
    'penguin-flap-0': [[1.6, -32.1, 2.7], [6.7, -32.5, 2.4]],
    'penguin-walk-0': [[0.9, -25.8, 2.6], [5.1, -27, 2.2]],
    'cat-sit-0': [[-1, -21.2, 3], [7.1, -22.2, 2.8]],
    'cat-walk-0': [[16, -20.2, 2.8], [21.8, -21.6, 2.3]],
    'cat-arch': [[13.4, -16.4, 2.9], [20.1, -18.4, 2.4]],
    'turon-sing-0': [[9, -52, 3.6], [17, -53.4, 3.4]],
    'turon-walk-0': [[18.4, -53.2, 3.4], [24.4, -54.8, 2.8]],
    'reindeer-red-0': [[10, -38.6, 2.2], [14, -39.6, 1.8]],
    'squirrel-sit': [[2, -14.3, 1.9], [5.6, -15.3, 1.6]],
    'rabbit-up': [[-1, -12.7, 2.2], [6, -13.7, 2]],
    'pigeon-sit': [[3.4, -11.8, 1.6]],
    'mouse-run-0': [[6, -7.3, 1.5]],
    'dragon-sit-0': [[2, -17.6, 2.9], [6.4, -18.3, 2.4]],
    'owl-sit': [[-3, -15.6, 3.2], [4.5, -16, 3.1]]
  };
  const peep = (f, name, x, y, o, look) => {
    const q = o || {},
      { g } = f,
      l = EYES[name];
    f.pic(name, x, y, o);
    if (!l || look === undefined) return;
    g.push();
    g.move(x, y);
    g.turn(q.rot || 0);
    g.scale(q.sx || 1, q.sy || 1);
    for (const [X, Y, r] of l) {
      oval(f, X, Y, r * 2.1, r * 2.1, WHITE);
      oval(f, X + r * 0.48 * look, Y + r * 0.1, r * 1.1, r * 1.15, BLACK);
    }
    g.pop();
  };
  // Is anybody looking? Left ... right ... left.
  const glance = (a) => (a < 0.3 ? 0 : [-1, 1, 0, -1, 1][floor((a - 0.3) / 0.42) % 5]);
  // ! and !
  const startle = (f, a, ...at) => {
    if (a < 0 || a > 0.62) return;
    const z = 22 * over(a / 0.14) * (1 - seg(a, 0.48, 0.62));
    at.forEach(([x, y], i) => f.bit('bang', clamp(x, 12, W - 12), max(14, y), z, i % 2 ? [2, 1.5, 0.35] : [2, 0.7, 0.35], 1, { rot: 0.24 * (i % 2 ? 1 : -1) }));
  };
  // It gets warm when one must not move.
  const sweat = (f, x, y, a) => {
    if (a > 0 && a < 0.9) f.bit('dent', x + 3 * a, y + 22 * a * a, 6 * min(1, a * 6), [0.7, 1.25, 1.7], min(1, (0.9 - a) * 5));
  };

  /* ---------- wherever there is a floor ---------- */

  // Somebody has left the tap running, and the window open.
  secret('se-ice', {
    d: 4.9,
    left: 'duckling-slip',
    noise: [[0, 'gasp'], [0.12, 'skid', 0, 0.5], [0.35, 'slide', 1, 0.6], [1.0, 'honk', 0, 0.6], [2.32, 'boing', 1], [2.4, 'honk', 1, 0.7], [2.95, 'crash', 0, 0.7], [3.0, 'spin'], [3.95, 'pop', 2], [4.1, 'giggle', 1]],
    say: { en: ['Nobody move!', 'That is easier said than done.'], pl: ['Raz, dwa, trzy, Baba Jaga patrzy!', 'Na lodzie to wcale nie takie proste.'] },
    // One of them, with a toothbrush. `w` is how far back it is swung.
    player(f, x, y, way, name, w, o, look) {
      const { g } = f,
        q = o || {};
      foot(f, x, 113, 20);
      g.push();
      g.move(x, y - 27);
      g.turn(q.rot || 0);
      g.scale(way * 1.42 * (q.sx || 1), 1.42 * (q.sy || 1));
      g.move(0, 19);
      peep(f, name, 0, 0, null, look);
      g.move(4, -14);
      g.turn(w);
      f.pic('brush', 17, 11, { sx: -0.66, sy: 0.66, rot: 0.62 });
      g.pop();
    },
    // It has a passenger.
    puck(f, x, y, s, n, rot) {
      if (s <= 0.02) return;
      const { g } = f;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(s, s);
      oval(f, 0, 1.5, 27, 9, BLACK);
      oval(f, 0, 0, 27, 8, [0.09, 0.09, 0.13]);
      f.pic('mouse-peek-' + n, 0, 0.5, { sx: 1.5, sy: 1.5 });
      g.pop();
    },
    // [x, y, which mouse, how far round]
    shot(k) {
      const back = seg(k, 0.25, 0.75);
      return k < 0.25 ? [lerp(66, 116, k * 4), 110, 2, 0.08] : [lerp(116, 66, back), 110 - 46 * hill(back) - 5 * hill(seg(k, 0.75, 0.86)), 1, -TAU * back];
    },
    // the one on the right: [x, y, how far his is swung]
    other: (f, k) => [138 - 5 * hill(k * 2), 111 - 5 * abs(swing(f, 1)), -0.3 - 0.5 * hill(seg(k, 0.2, 0.42))],
    swung: (k) => (k < 0.06 ? lerp(0, -1, k / 0.06) : k < 0.4 ? -1 + ease(seg(k, 0.1, 0.4)) : k < 0.78 ? 0 : k < 0.94 ? 1.7 * ease(seg(k, 0.78, 0.94)) : 1.7 * (1 - seg(k, 0.94, 1))),
    // and one of them is only passing through
    slider(f, q, y) {
      if (q < 1) f.pic('penguin-slide', lerp(-60, 220, q), y, { sx: 1.1, sy: 1.1, rot: 0.05 * sin(f.now * 9) });
    },
    cast(f, u, z) {
      const s = z === undefined ? 1 : z,
        k = beat(f, 4),
        [x, y, n, r] = this.shot(k);
      f.pic('ice', CX, 106, { sx: 1.78, sy: 1.3, stay: 1 });
      this.slider(f, beat(f, 8) * 1.7, 101 + 60 * (1 - s));
      const [ox, oy, ow] = this.other(f, k);
      this.player(f, ox, oy, -1, k > 0.2 && k < 0.5 ? 'penguin-flap-1' : 'penguin-flap-0', ow, plop((k - 0.25) * 2, 0.24));
      this.player(f, 38 + 3 * hill(seg(k, 0, 0.3)), 113, 1, k > 0.1 && k < 0.6 ? 'penguin-flap-1' : 'penguin-walk-0', this.swung(k), { rot: k > 0.78 ? -0.13 * seg(k, 0.78, 0.94) * (1 - seg(k, 0.94, 1)) : 0.1 * exp(-k * 12) });
      this.puck(f, x, y, s, n, r);
    },
    oops(f, a) {
      const old = { now: f.hit },
        k0 = beat(old, 4),
        [px, py, pn, pr] = this.shot(k0),
        [ox, oy, ow] = this.other(old, k0),
        was = 1 - ease(seg(a, 0, 0.3)),
        slow = seg(a, 0.1, 2.35),
        bump = seg(a, 2.35, 2.95),
        q = a - 2.95,
        w = 23 * q - 8 * q * q,
        home = ease(seg(a, 3.95, 4.5)),
        up = 22 * hill(seg(a, 3.95, 4.5));
      f.room({ y: 3 * jelly(a - 2.95, 34, 6) });
      if (a > 4.5) return this.cast(f, 0, over(seg(a, 4.5, 4.8)));
      f.pic('ice', CX, 106, { sx: 1.78, sy: 1.3, stay: 1 });
      const mid = (s) => CX + s * 17 * cos(w) * (1 - home);
      if (q < 0) {
        this.slider(f, beat(old, 8) * 1.7 + a * 0.425, 101);
        this.player(f, bump ? lerp(26, 70, bump) : lerp(lerp(138, 26, slow), ox, was), lerp(105, oy, was), -1, a < 0.1 ? 'penguin-flap-0' : 'penguin-bow', lerp(-2.1, ow, was * was), { rot: bump ? 0.3 * hill(bump * 0.6) : (1 - was) * (-0.2 + 0.03 * sin(a * 5)), ...(bump ? plop(a - 2.35, 0.3) : {}) });
        this.puck(f, lerp(84 + 16 * sin(a * 1.5), px, was), lerp(110, py, 1 - seg(a, 0, 0.3) ** 2), 1, a < 0.3 ? pn : 0, lerp(0.1 * sin(a * 3), pr < -PI ? pr + TAU : pr, was));
        this.player(f, bump ? lerp(144, 98, bump) : lerp(38, 144, slow), 113, 1, 'penguin-flap-0', lerp(-2.5, this.swung(k0), was * was), { rot: bump ? -0.3 * hill(bump * 0.6) : (1 - was) * (0.12 + 0.03 * sin(a * 6)), ...(bump ? plop(a - 2.35, 0.3) : {}) }, glance(a));
        // and one who did not even try
        const z = seg(a, 0.95, 2.1);
        if (z > 0 && z < 1) f.pic('penguin-slide', lerp(-40, 212, z), 115, { sx: 1.35 * cos(a * 8), sy: 1.35 });
      } else {
        const both = [-1, 1].sort((s, t) => s * sin(w) - t * sin(w));
        for (const s of both)
          if (home > 0) this.player(f, lerp(mid(s), s < 0 ? 38 : 138, home), 113 - up, -s, 'penguin-flap-1', 0, { rot: s * TAU * home });
          else this.player(f, mid(s), 109 + 4 * s * sin(w) - 8 * hill(q), cos(w * 1.5 + s) > 0 ? 1 : -1, 'penguin-flap-0', -1 + s, { rot: 0.24 * sin(a * 17 + s) });
        if (home <= 0) f.birds(CX, 42, q, 1);
        this.puck(f, 84 + 30 * sin(q * 5), 100 - 70 * hill(q / 1.4), 1 - seg(a, 4.2, 4.5), 2, q * 11);
      }
      startle(f, a, [38, 40], [138, 40]);
      f.shout(pl() ? 'STOP!' : 'FREEZE!', CX, 26, 22, a - 0.12, 0.8, { c: RED });
      f.shout(pl() ? 'NIE DA SIĘ!' : 'CAN’T STOP!', CX, 26, 19, a - 1.15, 0.95, { c: BLUE });
      for (const s of [-1, 1]) f.shout(pl() ? 'BĘC!' : 'BONK!', CX + s * 54, 32, 17, a - 2.35, 0.5, { c: YELLOW });
      f.shout(pl() ? 'ŁUBUDU!' : 'CRASH!', CX, 24, 27, q, 0.85, { c: PINK });
    }
  });

  // A slide, and one can eat it.
  secret('se-cheese', {
    d: 6.2,
    again: 1,
    noise: [[0, 'squeak', 2], [0.8, 'munch'], [1.3, 'munch'], [1.85, 'gulp'], [2.3, 'pop', 1], [3.35, 'creak', 0, 0.5], [3.6, 'burp'], [3.75, 'whizz', 0, 0.8], [5.0, 'slip', 0, 0.7], [5.6, 'giggle', 1]],
    say: { en: ['Cheese? What cheese?', 'They have never heard of it.'], pl: ['Ser? Jaki ser?', 'Pierwsze słyszą.'] },
    // From the tip on the left to the rind on the right. `k` is how much of it has been eaten.
    wedge(f, k) {
      const x = lerp(24, 118, k),
        h = lerp(66, 12, k),
        r = 134,
        y = 114,
        n = 18,
        A = lin('#ffd257'),
        B = lin('#f2a21c'),
        T = lin('#ffe58c');
      foot(f, (x + r) / 2, y + 1, (r - x) * 0.6);
      slab(f, [r, y - h, r + 13, y - h - 7, r + 13, y - 7, r, y], lin('#c9701a'));
      slab(f, [x, y, r, y - h, r + 13, y - h - 7, x + 15, y - 6], T);
      for (let i = 0; i < n; i++) {
        const p = i / n,
          q = (i + 1) / n;
        slab(f, [lerp(x, r, p), y - h * p, lerp(x, r, q), y - h * q, lerp(x, r, q), y, lerp(x, r, p), y], mix(A, B, p * 0.8));
      }
      // (this is what takes the stairs off the slope)
      f.g.line(x, y, r, y - h, 1.6, dyed(f, lin('#fff0b0')), f.here);
      f.g.line(r, y - h, r, y, 1.4, dyed(f, lin('#ffdf80')), 0.8 * f.here);
      for (const [X, Y, d] of [[74, 105, 9], [97, 86, 8], [122, 68, 9], [126, 105, 8], [52, 109, 6]])
        if (X > x + 12 && y - Y < h * ((X - x) / (r - x)) - d * 0.4) {
          oval(f, X, Y, d * 1.35, d, lin('#b86a10'));
          oval(f, X + 0.8, Y + 1, d * 1.05, d * 0.7, lin('#e39a24'));
        }
    },
    hole: [108, 95],
    // somebody lives in it
    tenant(f, n) {
      const [x, y] = this.hole;
      oval(f, x, y, 30, 25, lin('#a55c0c'));
      oval(f, x + 1.5, y + 1.5, 25, 20, lin('#6e3806'));
      f.pic('mouse-peek-' + n, x, y + 11, { sx: 1.75, sy: 1.75 * (1 + 0.05 * swing(f, 0.5)) });
    },
    // `k` is how far down, and up again, `to` how much they are already looking forward to their supper
    rider(f, k, to) {
      const S = 1.85,
        top = [142, 42],
        end = [34, 104],
        at = (n, x, y, o) => f.pic(n, lerp(x, 88, to || 0), lerp(y, 96, to || 0), o);
      if (k < 0.34) {
        const q = (k / 0.34) ** 1.5,
          x = lerp(top[0], end[0], q),
          y = lerp(top[1], end[1], q);
        at('toast', x, y - 2, { sx: 2, sy: 0.55, rot: -0.53 });
        at('mouse-run-' + (k < 0.06 ? 0 : 1), x + 1, y - 4, { sx: -S, sy: S, rot: -0.53 + 0.1 * sin(k * 60) });
      } else if (k < 0.46) {
        const q = (k - 0.34) / 0.12,
          x = lerp(end[0], 16, q);
        at('toast', x + 8 * q, lerp(102, 98, q) - 30 * hill(q), { sx: lerp(2, 1.7, q), sy: 0.57 + 0.9 * hill(q), rot: lerp(-0.53, -TAU, q) });
        at('mouse-run-1', x, lerp(end[1] - 4, 117, q) - 22 * hill(q), { sx: -S, sy: S, rot: lerp(-0.53, -TAU, q) });
      } else if (k < 0.86) {
        // back to the ladder, with the board on one's head
        const x = lerp(16, 158, (k - 0.46) / 0.4);
        at('mouse-run-' + (floor(f.now * 13) & 3), x, 117, { sx: S, sy: S });
        at('toast', x + 8, 98 - 2 * abs(sin(f.now * 20)), { sx: 1.7, sy: 0.6, rot: 0.12 * sin(f.now * 20) });
      } else {
        const q = (k - 0.86) / 0.14;
        at('toast', lerp(166, top[0], q), lerp(98, top[1] - 2, q) - 26 * hill(q), { sx: lerp(1.7, 2, q), sy: 0.6, rot: -0.53 * q });
        at('mouse-run-1', lerp(158, top[0] + 1, q), lerp(117, top[1] - 4, q) - 16 * hill(q), { sx: -S, sy: S, rot: 1.1 * hill(q) - 0.53 * q });
      }
    },
    cast(f, u, to) {
      this.wedge(f, 0);
      this.tenant(f, [0, 1, 2, 1][turn(f, 2) & 3]);
      if (beat(f, 2) < 0.4 && turn(f, 2) & 1) f.bits(5, beat(f, 2) * 0.8, this.hole[0], this.hole[1] + 4, 50, (i, x, y, r, s) => f.bit('disc', x, y, 3.6 * s, lin('#ffd257'), 1));
      const l = [0, 1, 2].map((i) => beat({ now: f.now + i * STEP * 2 }, 6));
      // whoever is running along the front is in front
      for (const front of [false, true]) for (const k of l) if ((k > 0.44 && k < 0.88) === front) this.rider(f, k, to);
    },
    // Nobody will ever know exactly what goes on in there. `s` is how big it is, `v` how much of it can be seen.
    supper(f, a, eat, s, v) {
      for (let i = 0; i < 6; i++) {
        const w = a * 13 + (i * TAU) / 6,
          x = lerp(74, 118, eat) + 46 * s * cos(w) * (1 - 0.35 * eat),
          y = 92 + 16 * sin(w * 1.3) - 14 * eat;
        f.pic('puff-' + (i % 3), x, y, { sx: 1.7 * s, sy: 1.6 * s, rot: w, a: 0.85 * v, tint: mix(f.tint, [1.3, 1.1, 0.6], 0.5) });
        if (i % 2 && v >= 1 && s >= 1) f.pic('mouse-run-' + (floor(a * 16 + i) & 3), x + 8, y + 6, { sx: (sin(w) > 0 ? -1 : 1) * 1.6, sy: 1.6, rot: 0.6 * sin(w * 1.7) });
      }
    },
    // Three times as wide as before.
    fat(f, x, y, s, n, w) {
      const { g } = f;
      foot(f, x, 114, 22 * s);
      g.push();
      g.move(x, y);
      g.scale(s * (1 + w), s * (1 - w));
      rod(f, 14, -5, 25, -9, 2.4, lin('#d98a94'));
      for (const q of [-1, 1]) oval(f, q * 9, -1.5, 11, 5.5, lin('#e8a0a8'));
      oval(f, 0, -15, 40, 31, lin('#8d8681'));
      soft(f, 1, -12, 32, 25, lin('#c9c1ba'), 0.9);
      f.pic('mouse-peek-' + n, 0, -20, { sx: 1.9, sy: 1.9 });
      g.pop();
    },
    oops(f, a) {
      const eat = seg(a, 0.86, 1.9),
        bite = floor(eat * 5) / 5 + 0.2 * over(((eat * 5) % 1) * 1.4),
        full = a - 1.95,
        puff = seg(a, 3.0, 3.6),
        off = a - 3.62;
      f.room();
      f.shout(pl() ? 'SER?' : 'CHEESE?', CX, 26, 20, a - 0.42, 0.6, { c: YELLOW });
      if (a < 0.86) {
        // (everybody at once)
        still(f, () => this.cast(f, 0, seg(a, 0.7, 0.86) ** 2));
        if (a > 0.7) this.supper(f, a, 0, over(seg(a, 0.7, 0.86)), 1);
        return startle(f, a, [30, 60], [84, 36], [140, 26]);
      }
      if (eat < 1) {
        this.wedge(f, min(1, bite));
        if (bite < 0.45) this.tenant(f, 2);
        this.supper(f, a, eat, 1, 1);
        f.bits(12, (a * 2.3) % 0.7, 90, 96, 110, (i, x, y, r, s) => f.bit('disc', x, y, 6 * s, lin(i % 2 ? '#ffd257' : '#f2a21c'), 1));
      } else if (off < 0) {
        const w = 0.09 * jelly(full, 15, 2.2);
        [34, 84, 134].forEach((x, i) => {
          const me = i === 1 ? puff : 0;
          this.fat(f, x, 114, 1 + 0.42 * me * me + (me ? 0.03 * sin(a * 40) : 0), a < 2.55 ? 0 : me ? 1 : 2, w * (i % 2 ? -1 : 1) + 0.02 * sin(a * 5 + i));
        });
        for (let i = 0; i < 3; i++) {
          const q = (a - 2.6 - i * 0.18) / 0.8;
          if (q > 0 && q < 1) f.bit(i % 2 ? 'n2' : 'n1', [34, 134, 34][i] + 12 * sin(q * 5), 62 - 24 * q, 15, [0.6, 1.1, 1.7], min(1, (1 - q) * 3));
        }
        if (a < 2.2) this.supper(f, a, 1, 1 + 2 * (a - 1.9), 1 - seg(a, 1.9, 2.2));
      } else {
        // The other two are blown over, and the one in the middle goes off like a balloon.
        for (const s of [-1, 1]) this.fat(f, CX + s * (50 + 190 * off * off + 40 * off), 114 - 30 * abs(sin(off * 6)), 1 - 0.2 * min(1, off), 0, 0.1 * sin(off * 20));
        const z = lerp(1.35, 0.5, min(1, off / 1.4)),
          { g } = f;
        if (off < 1.5) {
          g.push();
          g.move(CX + 58 * sin(off * 8.5), 74 + 44 * sin(off * 11.5 + 0.6) - 30 * off);
          g.turn(off * 15);
          this.fat(f, 0, 16, z, 1, 0);
          g.pop();
          for (let i = 0; i < 6; i++) {
            const t = off - i * 0.05;
            if (t > 0) f.pic('puff-' + (i % 3), CX + 58 * sin(t * 8.5), 74 + 44 * sin(t * 11.5 + 0.6) - 30 * t, { sx: 0.3 + i * 0.1, sy: 0.3 + i * 0.1, a: 0.6 - i * 0.09 });
          }
        }
      }
      f.shout(pl() ? 'JAKI SER?' : 'WHAT CHEESE?', CX, 36, 20, a - 2.5, 0.95, { c: YELLOW });
      f.shout(pl() ? 'BEEEK!' : 'BUUURP!', CX, 26, 27, off, 0.75, { c: GREEN });
      f.shout('PFFFFFF…', CX, low(f) - 5, 17, off - 0.6, 0.9, { c: BLUE });
    }
  });

  // The hedgehog insists.
  secret('se-bowling', {
    d: 5,
    left: 'hedgehog-walk-0',
    size: 1.1,
    noise: [[0, 'skid', 0, 0.6], [0.5, 'creak', 0, 0.6], [1.4, 'creak', 2, 0.8], [2.0, 'whack', 0], [2.2, 'whack', 1], [2.6, 'gasp'], [2.9, 'honk', 1], [3.45, 'slide', 1, 0.7], [4.1, 'whump', 0, 0.6], [4.6, 'giggle', 0]],
    say: { en: ['Strike!', 'The hedgehog insists on being the ball.'], pl: ['Wszystkie dziewięć!', 'No, trzy. Za to jeż sam chciał być kulą.'] },
    X: [104, 127, 150],
    ball(f, x, y, rot) {
      foot(f, x, 113, 21);
      f.pic('hedgehog-ball', x, y, { sx: 1.6, sy: 1.6, rot });
    },
    pin(f, i, y, rot, name, o, look) {
      const q = o || {},
        x = this.X[i] + (q.x || 0);
      if (y > 100) foot(f, x, 113, 16);
      // (they fall over their feet, and spin round their middle)
      const { g } = f;
      g.push();
      g.move(x, y);
      if (q.mid) g.move(0, -27);
      g.turn(rot);
      if (q.mid) g.move(0, 27);
      g.scale(-1.36 * (q.sx || 1), 1.36 * (q.sy || 1));
      peep(f, name, 0, 0, null, look === undefined ? undefined : -look);
      g.pop();
    },
    HIT: 0.375,
    // how far through the air each of them is
    air(k, i) {
      const q = seg(k, this.HIT + i * 0.012, 0.66 + i * 0.03);
      return q < 1 ? q : 0;
    },
    fly(f, i, q) {
      this.pin(f, i, 113 - [44, 62, 50][i] * hill(q), TAU * (i === 1 ? -1 : 1) * q, 'penguin-flap-0', { mid: 1, x: (i - 1) * 10 * hill(q) });
    },
    // where the hedgehog is, and how far he has turned
    roll(k) {
      const spin = seg(k, 0, 0.25),
        go = seg(k, 0.25, this.HIT),
        back = ease(seg(k, 0.42, 0.72));
      return [k < this.HIT ? lerp(28 - 7 * hill(spin), 84, go * go) : lerp(84, 28, back), 92 - (k < 0.25 ? 3 * abs(sin(spin * 20)) : 0) - 9 * hill(seg(k, this.HIT, 0.46)), k < 0.25 ? 26 * spin * spin : k < this.HIT ? 26 + 5.4 * go * go : 31.4 - 31.4 * back];
    },
    cast(f) {
      const k = beat(f, 8),
        hit = this.HIT,
        spin = seg(k, 0, 0.25);
      for (let i = 2; i >= 0; i--) {
        const q = this.air(k, i),
          down = k - 0.66 - i * 0.03;
        if (q > 0) this.fly(f, i, q);
        else this.pin(f, i, 113 - (k > 0.8 ? 6 * abs(swing(f, 0.5)) : 0), 0, k < hit ? 'penguin-walk-0' : turn(f, 0.5) & 1 ? 'penguin-flap-0' : 'penguin-flap-1', { ...(down > 0 ? plop(down * 4, 0.3) : {}), x: k < hit && spin > 0.5 ? 0.8 * sin(f.now * 50 + i) : 0 });
      }
      this.ball(f, ...this.roll(k));
      if (spin > 0.2 && spin < 1) for (let i = 0; i < 3; i++) f.pic('puff-' + i, 14 - 12 * ((f.now * 3 + i / 3) % 1), 110, { sx: 0.7, sy: 0.6, a: 1 - ((f.now * 3 + i / 3) % 1) });
      if (k > hit && k < hit + 0.13) f.shout(pl() ? 'TRACH!' : 'STRIKE!', CX - 6, 26, 22, (k - hit) * 4, 0.52, { c: YELLOW });
    },
    oops(f, a) {
      // the one in the middle is not quite sure
      const w = a < 2 ? 0.34 * (a / 2) ** 2 * sin(a * 9.4) : 0,
        i2 = seg(a, 1.85, 2.05) ** 2,
        i1 = seg(a, 2.0, 2.2) ** 2,
        up = a - 2.85,
        down = seg(a, 3.75, 4.05) ** 2,
        land = a - 4.05,
        rise = over(seg(a, 4.1, 4.5)),
        home = ease(seg(a, 4.3, 4.72)),
        k0 = beat({ now: f.hit }, 8),
        r0 = this.roll(k0),
        was = 1 - ease(seg(a, 0, 0.35)),
        // where the next round is by now
        r1 = this.roll(beat(f, 8)),
        next = ease(seg(a, 4.55, 5)),
        X = lerp(lerp(lerp(28, 60, ease(seg(a, 0.1, 1.9)) * (1 - home)), r0[0], was), r1[0], next),
        step = ease(seg(a, 2.2, 2.65)) * (1 - home);
      f.room({ y: 2.6 * jelly(land, 36, 6) });
      // Whoever is still in the air comes down first, and at the end they are up there again before anybody has noticed.
      const kd = beat({ now: f.hit + this.d }, 8),
        up1 = (i) => (a < 0.36 ? (this.air(k0, i) ? lerp(this.air(k0, i), 1, a / 0.36) : 0) : a > 4.5 && this.air(kd, i) ? this.air(beat(f, 8), i) * ease(seg(a, i ? 4.5 : 4.72, i ? 4.85 : 5)) : 0);
      // Two of them topple to the right, one against the other. The third steps back in horror, and that is where the hedgehog is.
      if (up1(2)) this.fly(f, 2, up1(2));
      else this.pin(f, 2, 113, (0.3 * i1 + 0.05 * jelly(a - 2.2, 22, 5)) * (1 - rise), 'penguin-walk-0', null, a < 2 ? -1 : a < 4 ? -0.6 : undefined);
      if (up1(1)) this.fly(f, 1, up1(1));
      else this.pin(f, 1, 113, w + (0.5 * i2 + 0.07 * jelly(a - 2.05, 22, 5)) * (1 - rise), a > 1.7 && a < 4.2 ? 'penguin-flap-0' : 'penguin-walk-0', null, a > 0.45 && a < 1.7 ? glance(a) : a > 2.3 && a < 4 ? 0 : undefined);
      if (up < 0) {
        this.ball(f, X, lerp(92, r0[1], was), lerp((X - 28) / 21, r0[2] % TAU, was));
        if (up1(0)) this.fly(f, 0, up1(0));
        else this.pin(f, 0, 113 - 5 * abs(sin(step * 9)) + 4 * seg(a, 2.7, 2.85), -0.45 * seg(a, 2.6, 2.85), a > 2.5 ? 'penguin-flap-1' : 'penguin-walk-0', { x: -26 * step }, a > 0.4 && a < 2.5 ? 1 : undefined);
      } else {
        // it went in rather deep
        if (land < 0) oval(f, X + 16, 112, 34 * seg(a, 3.3, 4.05), 8 * seg(a, 3.3, 4.05), INK, 0.5);
        const awake = land < 0.25;
        f.pic(awake ? 'hedgehog-peek' : 'hedgehog-ball', X, awake ? 113 : lerp(92, r1[1], next), { sx: 1.6 * plop(up, 0.35).sx, sy: 1.6 * plop(up, 0.35).sy, rot: awake ? 0.05 * sin(a * 9) : lerp((X - 60) / 21, r1[2] % TAU, next) });
        const x = -26 * (1 - home);
        // (twice round in the air, and down on his feet)
        if (land < 0) this.pin(f, 0, up < 0.5 ? 113 - 350 * up : lerp(-70, 113, down), (up / 1.2) * 2 * TAU, 'penguin-flap-0', { mid: 1, x });
        else if (up1(0) && home >= 1) this.fly(f, 0, up1(0));
        else this.pin(f, 0, 113 - 14 * hill(home), -TAU * home, 'penguin-flap-' + (land < 0.3 ? 0 : 1), { mid: home > 0, x, ...plop(land, 0.42) });
        if (land > 0 && land < 1) f.birds(this.X[0] + x, 44, land, 0.8);
      }
      startle(f, a, [28, 58], [127, 40]);
      for (const i of [0, 2]) if (a < 2.4) sweat(f, this.X[i] + 8, 60, (a % 1.1) - 0.2 * i);
      f.shout(pl() ? 'NIE RUSZAĆ!' : 'DON’T MOVE!', CX - 10, 28, 18, a - 0.35, 0.95, { c: BLUE });
      f.shout(pl() ? 'OJ, OJ…' : 'UH-OH…', CX - 20, 28, 18, a - 1.5, 0.6, { c: PINK });
      f.shout(pl() ? 'AUUUU!' : 'YEEOUCH!', 122, 26, pl() ? 25 : 20, up, 0.95, { c: RED });
      f.shout(pl() ? 'BĘC!' : 'THUD!', CX - 34, 30, 20, land, 0.6, { c: YELLOW });
    }
  });

  // Three of them, and one ticket.
  const coat = {
    // From the bottom up. `lean` is how badly it is going, `lift` how far the hat is off, `lump` who has the hiccups.
    N: 6,
    tower(f, x, o) {
      const q = o || {},
        way = q.way || 1,
        lean = q.lean || 0,
        n = this.N,
        // (they duck a little when the hat goes up, the window is not that high)
        step = 9.4 - min(1.3, 0.1 * (q.lift || 0)),
        at = (i) => [x + lean * i * i * 0.55, 96 - i * step + abs(lean) * i * 0.1];
      foot(f, x, 113, 24);
      f.pic('penguin-walk-' + (q.walk === undefined ? 0 : nth(q.walk, 4)), x - 2 * way, 113, { sx: 1.4 * way, sy: 1.4 });
      // the cat goes in from above, or one sees where it ends
      const [hx, hy] = at(n),
        tilt = lean * 0.07,
        { g } = f;
      g.push();
      g.move(hx, hy + 6);
      g.turn(tilt);
      g.scale(way * 1.5, 1.5);
      f.pic(q.face || 'cat-sit-0', -3, 14 - (q.neck || 0), { crop: [-20, -40, 20, -13] });
      g.pop();
      for (let i = 0; i < n; i++) {
        const [X, Y] = at(i),
          fat = 1 + 0.36 * max(0, 1 - abs((q.lump === undefined ? -9 : q.lump) - i) / 1.2);
        f.pic('wrap-' + (i % 3), X, Y, { sx: (0.98 - 0.05 * abs(i - 2)) * fat, sy: 0.94, rot: tilt * (i / n) + 0.02 * sin(i * 3) });
      }
      g.push();
      g.move(hx, hy + 6);
      g.turn(tilt);
      g.scale(way * 1.5, 1.5);
      f.pic('shades', 0, -7.6 - (q.neck || 0), { sx: 0.74, sy: 0.74 });
      const up = q.lift || 0;
      if (up > 2) f.pic('mouse-peek-' + (q.mouse || 0), -1, -13 - min(4, up * 0.3), { sx: 1.1, sy: 1.1 * min(1, (up - 1.5) / 5) });
      f.pic('hat-bowler', -1, -19.5 - up - (q.neck || 0), { sx: 0.66, sy: 0.66, rot: -0.03 * up });
      g.pop();
      return [hx, hy];
    }
  };
  secret('se-coat', {
    ...coat,
    d: 5.4,
    left: 'hedgehog-walk-0',
    size: 1.1,
    noise: [[0, 'skid', 0, 0.5], [0.35, 'talk', 5, 0.9], [1.35, 'hic', 0], [2.0, 'hic', 1], [2.35, 'creak', 1], [2.75, 'creak', 2], [3.2, 'slide', 1, 0.8], [3.5, 'whump'], [3.55, 'meow', 2], [4.95, 'talk', 5, 0.8]],
    say: { en: ['Good morning.', 'A perfectly ordinary neighbour. Nothing to see.'], pl: ['Dzień dobry.', 'Zwyczajny sąsiad. Nic ciekawego.'] },
    // `hand`: who is holding the lead, if anybody is; `off`: how far he has run
    dog(f, w, hand, n, off) {
      const way = w.nose,
        X = clamp(w.x + w.side * 52, 20, 148) + way * (off || 0),
        y = 113;
      if (hand) f.g.line(hand[0] + w.way * 18, hand[1] + 34, X - way * 12, y - 18, 1.7, dyed(f, lin('#e8472f')), f.here);
      else rod(f, X - way * 12, y - 18, X - way * 44, y - 1, 1.5, lin('#e8472f'));
      foot(f, X, y, 20);
      f.pic('hedgehog-walk-' + n, X, y - (off ? 4 * abs(sin(off * 0.2)) : 0), { sx: 1.05 * way, sy: 1.05 });
    },
    // up and down with the dog, who has to run round them whenever they turn
    walk(f) {
      const k = beat(f, 16),
        k1 = k < 0.02 ? k + 1 : k,
        way = k < 0.48 || k >= 0.98 ? 1 : -1,
        go = (k > 0.02 && k < 0.44) || (k > 0.52 && k < 0.94),
        side = k1 < 0.75 ? lerp(1, -1, ease(seg(k1, 0.445, 0.515))) : lerp(-1, 1, ease(seg(k1, 0.945, 1.015)));
      return { side, nose: k1 > 0.445 && k1 < 0.945 ? -1 : 1, x: lerp(56, 112, k < 0.5 ? ease(seg(k, 0.02, 0.44)) : 1 - ease(seg(k, 0.52, 0.94))), way, walk: go ? turn(f, 0.5) : 0, lean: 0.5 * swing(f, 2) * way, lift: 13 * hill(seg(beat(f, 8), 0.3, 0.62)) };
    },
    cast(f) {
      const w = this.walk(f);
      this.dog(f, w, this.tower(f, w.x, { ...w, mouse: 2 }), nth(turn(f, 0.5), 4));
      if (w.lift > 0) f.shout(pl() ? 'DZIEŃ DOBRY!' : 'GOOD DAY!', CX, low(f), 14, (beat(f, 8) - 0.3) * 4, 1.25, { c: GREEN });
    },
    oops(f, a) {
      const fall = seg(a, 3.15, 3.5),
        back = 1 - ease(seg(a, 4.45, 4.85)),
        k = min(fall ** 2, back),
        w0 = this.walk({ now: f.hit }),
        w1 = this.walk(f),
        was = 1 - seg(a, 0, 0.18),
        // (they fall in the middle of the room, there is more of it)
        x = lerp(a < 4 ? w0.x : w1.x, 84, k),
        { way } = a < 4 ? w0 : w1,
        side = w0.x < 84 ? 138 : 30,
        lump = a < 1.3 ? undefined : a < 1.75 ? lerp(-1, 7, (a - 1.3) / 0.45) : a < 1.95 ? undefined : a < 2.3 ? lerp(-1, 7, (a - 1.95) / 0.35) : undefined,
        neck = 9 * hill(seg(a, 1.7, 1.95)) + 12 * hill(seg(a, 2.27, 2.5)),
        lean = a < 2.3 ? w0.lean * was : a <= 3.15 ? 2.2 * (a - 2.3) * sin((a - 2.3) * 11) : 0,
        lift = a < 1 ? max(w0.lift * was, 14 * hill(seg(a, 0.3, 1.0))) : 0,
        n0 = nth(turn({ now: f.hit }, 0.5), 4);
      f.room({ y: 2.4 * jelly(a - 3.5, 38, 6) });
      if (a >= 4.85) {
        // one hopes nobody has noticed
        this.dog(f, w1, this.tower(f, w1.x, { ...w1, lean: w1.lean * seg(a, 4.85, 5.3), lift: max(w1.lift * seg(a, 4.85, 5.1), 13 * hill(seg(a, 4.88, 5.38))), mouse: 2 }), nth(turn(f, 0.5), 4));
      } else if (a < 3.15) {
        this.dog(f, w0, this.tower(f, x, { way, walk: a < 0.1 ? w0.walk : 0, lift, mouse: 0, lump, neck, lean, face: neck > 2 ? 'cat-meow' : 'cat-sit-0' }), a < 0.1 ? n0 : 0);
      } else {
        // The dog has seen it coming.
        const off = a < 4 ? 150 * seg(a, 3.15, 3.6) ** 2 : 150 * (1 - ease(seg(a, 4.3, 4.85)));
        if (off < 145) this.dog(f, a < 4 ? w0 : w1, null, floor(a * 16) & 3, off);
        // What was inside: a penguin, a rabbit, a cat.
        foot(f, x, 113, 60 * k);
        for (let i = 0; i < 6; i++) f.pic('wrap-' + (i % 3), x + k * (i - 2.5) * 27, lerp(96 - i * 9.4, 107 + 3 * (i % 2), k) - 26 * hill(fall) * (i % 2), { sx: 0.95, sy: 0.94, rot: k * (i - 2.5) * 0.5 });
        const j = a > 3.5 ? jelly(a - 3.5, 20, 4) : 0,
          look = a > 3.7 ? glance(a - 3.7) : 0;
        peep(f, 'penguin-flap-0', x - 2 * way - 42 * k, 111, { sx: 1.4 * way, sy: 1.4 * (1 + 0.1 * j) }, look * way);
        peep(f, 'rabbit-up', x + 2 * way, lerp(84, 112, k), { sx: 1.5 * way, sy: 1.5 * (1 - 0.14 * j) }, look * way);
        peep(f, 'cat-sit-0', lerp(x - 4.5 * way, x + 44, k), lerp(66, 106, k) - 16 * hill(fall), { sx: 1.45 * way, sy: 1.45 * (1 + 0.12 * j) }, look * way);
        f.pic('shades', lerp(x, x + 1, k), lerp(28, 86, k), { sx: 1.05, sy: 1.05, rot: -0.25 * k });
        f.pic('hat-bowler', lerp(x, x - 40, k), lerp(10, 52, k) - 34 * hill(fall), { sx: 0.95, sy: 0.95, rot: 0.2 * k });
        f.pic('mouse-peek-' + (a > 3.9 ? 2 : 0), lerp(x, x + 46, k), lerp(20, 62, k), { sx: 1.45, sy: 1.45, a: min(1, k * 3) });
      }
      startle(f, a, [w0.x - 38, 30], [w0.x + 38, 30]);
      f.shout(pl() ? 'DZIEŃ DOBRY!' : 'GOOD DAY!', CX, low(f), 16, a - 0.3, 0.95, { c: GREEN });
      f.shout(pl() ? 'HYK!' : 'HIC!', side, 46, 19, a - 1.72, 0.45, { c: PINK });
      f.shout(pl() ? 'HYK!' : 'HIC!', side, 34, 23, a - 2.28, 0.5, { c: PINK });
      f.shout(pl() ? 'OJ… OJ…' : 'WHOA…', CX, low(f), 17, a - 2.65, 0.5, { c: BLUE });
      f.shout(pl() ? 'ŁUP!' : 'FLOP!', CX, 26, 27, a - 3.5, 0.7, { c: RED });
      f.shout(pl() ? 'DZIEŃ DOBRY!' : 'GOOD DAY!', CX, low(f), 16, a - 4.9, 0.5, { c: GREEN });
    }
  });

  // He came with the carol singers, and stayed for lunch.
  secret('se-goat', {
    d: 5.4,
    left: 'toy-boot',
    size: 1.6,
    noise: [[0, 'gulp'], [0.4, 'whoosh', 0, 0.8], [1.3, 'talk', 6, 0.7], [1.75, 'hic', 1], [2.4, 'sneeze', 0], [2.7, 'whoosh'], [2.95, 'skid', 0, 0.8], [3.35, 'baa', 2], [4.2, 'zip', 1], [4.6, 'baa', 0]],
    say: { en: ['The goat is still here.', 'He was only going to try the curtains.'], pl: ['Turoń został na obiad.', 'Zasłonka była podobno pyszna.'] },
    // This flat's own curtain, bent along whatever line there is: `line(k)` gives [x, y, half its width] from the top to the end.
    cloth(f, from, len, n, line) {
      const p = f.art.patch('drape-' + f.id);
      if (!p) return;
      const [r, u, b] = f.tint,
        U = (v) => p.u0 + ((p.u1 - p.u0) * (v - p.x0)) / (p.x1 - p.x0),
        V = (v) => p.v0 + ((p.v1 - p.v0) * (v - p.y0)) / (p.y1 - p.y0),
        at = (k) => {
          const [x, y, w] = line(k),
            [x1, y1] = line(k + 0.01),
            d = Math.hypot(x1 - x, y1 - y) || 1,
            X = (-(y1 - y) / d) * w,
            Y = ((x1 - x) / d) * w;
          return [x + X, y + Y, x - X, y - Y];
        };
      let A = at(0);
      for (let i = 0; i < n; i++) {
        const B = at((i + 1) / n),
          v = 1 - 0.16 * sin((i / n) * 9 + f.now * 3),
          v0 = V(clamp(from + (len * i) / n, 1, 119)),
          v1 = V(clamp(from + (len * (i + 1)) / n, 1, 119));
        f.g.face(p.t, A[2], A[3], U(166), v0, A[0], A[1], U(92), v0, B[0], B[1], U(92), v1, B[2], B[3], U(166), v1, r * v, u * v, b * v, 1, 0, 0);
        A = B;
      }
    },
    goat(f, x, n, o) {
      foot(f, x, 113, 34);
      peep(f, n, x, 111, { sx: 1.32, sy: 1.32, ...(o || {}) }, o && o.look);
    },
    // `down`: how far the curtain has come down by now, `dx`: how far he still has to go
    cast(f, u, down, dx) {
      const k = beat(f, 8),
        chew = beat(f, 1),
        up = down === undefined ? 0 : 1 - down,
        tug = seg(k, 0.8, 0.9) * (1 - seg(k, 0.9, 1)),
        eaten = k < 0.8 ? 9 * (floor(k * 8) + ease(chew)) : 58 * (1 - over(seg(k, 0.84, 1))),
        jaw = k < 0.8 && chew < 0.5 ? 1 : 0,
        x = 60 - 7 * tug + (dx || 0),
        rot = -0.13 * tug + 0.035 * swing(f, 1),
        m = [x + 22 - 6 * tug, 55 + 2 * sin(f.now * 12) - 5 * tug];
      if (up < 1) this.cloth(f, 62 - eaten, 58, 14, (q) => {
        // straight down, and round the corner to him
        const t = ease(q);
        return [lerp(143, m[0], t ** 1.7) + 3 * sin(q * 7 + f.now * 4) * q * (1 - q) * 4, lerp(-3 - 70 * up, m[1] - 60 * up, q) + 26 * hill(q) * t, lerp(25, 5, ease(min(1, q * 1.15)))];
      });
      this.goat(f, x, 'turon-sing-' + jaw, { rot, sy: 1.32 * (1 + 0.025 * sin(chew * TAU)) });
    },
    // two people, really
    half(f, front, x, name, o) {
      const { g } = f,
        q = o || {};
      foot(f, x, 113, 22);
      g.push();
      g.move(x, 111);
      g.turn(q.rot || 0);
      g.scale((q.way || 1) * 1.32, 1.32);
      if (!front) oval(f, -3, -27, 13, 30, [0.05, 0.02, 0.01]);
      f.pic(name, 0, q.y || 0, { crop: front ? [-3, -80, 60, 9] : [-60, -80, -3, 9] });
      if (front) oval(f, -3.5, -27, 9, 29, [0.05, 0.02, 0.01]);
      g.pop();
    },
    oops(f, a) {
      const over1 = seg(a, 0.4, 0.62),
        off = a - 2.68,
        apart = off < 0 ? 0 : 36 * (over(seg(a, 2.68, 2.98)) - ease(seg(a, 3.75, 4.2))),
        snap = a - 4.2,
        x = 60 + 24 * ease(seg(a, 0.4, 0.75));
      f.room();
      if (a < 0.4) {
        still(f, () => this.cast(f));
      } else if (off < 0) {
        // Nobody here. Only a curtain. It wears boots.
        const w = 2.2 * sin(a * 3) + (a > 1.7 ? 7 * jelly(a - 1.75, 26, 6) : 0),
          puff = 1 + 0.16 * hill(seg(a, 2.15, 2.66)) + 0.05 * jelly(a - 1.75, 26, 6);
        this.goat(f, x, 'turon-sing-0', { rot: 0.02 * sin(a * 3) });
        this.cloth(f, 2, 112, 22, (q) => [x + w * q * q + 3, lerp(lerp(-90, 27, over(over1)), 101 + 1.5 * sin(a * 3), q), (17 + 25 * sqrt(q) + 2 * sin(q * 12 + a * 3) * q) * puff]);
        // the horns have found a way out, and so have the eyes
        if (over1 >= 1) {
          f.pic('turon-sing-0', x, 111, { sx: 1.32, sy: 1.32, crop: [-1, -70, 6, -57], rot: 0.02 * sin(a * 3) });
          f.pic('turon-sing-0', x, 111, { sx: 1.32, sy: 1.32, crop: [11, -70, 21, -58], rot: 0.02 * sin(a * 3) });
          const g2 = a > 1.05 ? glance(a - 0.9) : 0;
          for (const [i, X] of [[0, 9], [1, 17]]) if (a > 0.95) {
            const X1 = x + X * 1.32,
              Y1 = 111 - (52 + i * 1.4) * 1.32,
              open = min(1, (a - 0.95) * 8) * (a % 1.3 > 1.22 ? 0.15 : 1);
            oval(f, X1, Y1, 11.5, 11.5 * open, INK);
            oval(f, X1, Y1, 9.6, 9.6 * open, WHITE);
            oval(f, X1 + 2.2 * g2, Y1, 4.8, 5 * open, BLACK);
          }
        }
      } else if (snap < 0) {
        const lost = a > 3.05 && a < 3.75,
          hop = off < 0.3 ? 9 * hill(off / 0.3) : a > 3.75 ? 5 * abs(sin(a * 22)) : 0,
          n = 'turon-walk-' + (off < 0.3 || a > 3.75 ? floor(a * 14) & 3 : 0);
        this.half(f, 0, x - apart - 2, n, { y: -hop, rot: off < 0.3 ? -0.2 * hill(off / 0.3) : 0 });
        this.half(f, 1, x + apart, n, { y: -hop, way: lost ? -1 : 1, rot: off < 0.3 ? 0.2 * hill(off / 0.3) : 0 });
        if (lost) for (const s of [0, 1]) f.bit('ask', x + (s ? apart + 8 : -apart - 14), s ? 14 : 34, 20 * over((a - 3.05) / 0.15), [1.9, 1.5, 0.5], 1, { rot: 0.12 * sin(a * 9 + s) });
        // back where it belongs, what is left of it
        if (off < 0.5) this.cloth(f, 2, 100, 8, (q) => [lerp(x, 150, off * 2) + 20 * sin(q * 5 + a * 9), lerp(30, -110, off * 2) + 70 * q, 34 + 8 * sin(q * 6)]);
      } else if (a > 4.9) this.cast(f, 0, ease(seg(a, 4.95, 5.35)), 24 * (1 - ease(seg(a, 4.9, 5.35))));
      else {
        this.goat(f, x, snap > 0.35 && snap < 0.8 ? 'turon-sing-1' : 'turon-sing-0', { sx: 1.32 * plop(snap, 0.3).sx, sy: 1.32 * plop(snap, 0.3).sy, rot: 0.1 * jelly(snap, 14, 4) });
      }
      startle(f, a, [62, 14], [104, 20]);
      f.shout(pl() ? 'FIRANKA.' : 'A CURTAIN.', x + 2, low(f), 16, a - 1.1, 1.0, { c: BLUE });
      f.shout(pl() ? 'HYK!' : 'HIC!', 138, 60, 15, a - 1.75, 0.45, { c: PINK });
      f.shout(pl() ? 'A PSIK!' : 'ATCHOO!', CX, 26, 26, off, 0.8, { c: RED });
      f.shout(pl() ? 'BEEE!' : 'BAAA!', 130, 40, 19, a - 4.55, 0.7, { c: GREEN });
    }
  });

  // An egg as big as that is nobody's fault. (x, y) is what it stands on, `split` how far it has cracked.
  const egg = (f, x, y, rot, s, split, top) => {
    const { g } = f;
    g.push();
    g.move(x, y);
    g.turn(rot);
    g.scale(s, s);
    oval(f, 0, -24, 51, 48, lin('#f3d9b8'));
    oval(f, 0, -31, 45, 62, lin('#f3d9b8'));
    soft(f, 5, -18, 40, 30, lin('#d29a68'), 0.5);
    soft(f, -7, -39, 24, 32, lin('#fffaf0'), 0.8);
    for (const [X, Y, r] of [[12, -44, 3.4], [16, -28, 2.6], [-15, -20, 3.2], [-3, -52, 2.4], [4, -30, 2], [-18, -34, 2.2], [9, -12, 3]]) oval(f, X, Y, r * 1.2, r, lin('#c98a56'), 0.85);
    if (split > 0) {
      const l = [[-22, -34], [-15, -40], [-9, -31], [-2, -39], [5, -30], [11, -38], [16, -31], [22, -36]];
      for (let i = 0; i < 7 * split; i++) g.line(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], 1.9, dyed(f, lin('#5a3416')), f.here);
      if (split > 0.6) for (const [A, B, C, D] of [[-9, -31, -12, -22], [5, -30, 9, -21], [-2, -39, 0, -48]]) g.line(A, B, C, D, 1.5, dyed(f, lin('#5a3416')), f.here);
    }
    if (top) top();
    g.pop();
  };
  secret('se-egg', {
    d: 5.8,
    again: 1,
    left: 'duckling-walk-0',
    size: 2.2,
    noise: [[0, 'cluck', 1], [0.8, 'tick', 0, 1], [1.05, 'tick', 1, 1], [1.5, 'toe'], [2.0, 'crunch', 0, 0.8], [2.35, 'crunch'], [2.68, 'poof'], [2.95, 'quack'], [3.35, 'cluck', 2], [4.2, 'thud']],
    say: { en: ['It’s a duck.', 'Nobody says a word. Family is family.'], pl: ['To kaczka.', 'Nikt nic nie mówi. Rodzina to rodzina.'] },
    father(f, x, way, rot, n) {
      foot(f, x, 113, 18);
      f.pic('rooster-' + (n || 0), x, 113 - (rot ? 8 * hill(abs(rot)) : 0), { sx: 1.3 * way, sy: 1.3, rot: rot || 0 });
    },
    // he has been going up and down like this since Tuesday
    pace(f) {
      const k = beat(f, 8),
        p = k < 0.5 ? ease(k * 2) : ease(2 - k * 2);
      return [lerp(26, 52, p), k < 0.5 ? 1 : -1];
    },
    cast(f) {
      const s = swing(f, 2),
        flap = turn(f, 1) % 4 === 3;
      foot(f, CX, 114, 32);
      egg(f, CX + 4 * s, 114, 0.09 * s, 1, 0, () => f.pic('hat-hen-' + (flap ? 1 : 0), 0, -61 - (flap ? 7 * hill(beat(f, 1)) : 0), { sx: 1.35, sy: 1.35 * (1 + 0.05 * swing(f, 0.5)), rot: -0.12 * s }));
      foot(f, 141, 113, 20);
      f.pic('hat-hen-0', 141, 109, { sx: -1.2, sy: 1.2 * (1 + 0.04 * swing(f, 0.5)), rot: 0.05 * swing(f, 1) });
      f.pic('alarm-' + (turn(f, 1) & 1), 117, 116, { sx: 0.72, sy: 0.72, rot: 0.08 * swing(f, 1) });
      const [x, way] = this.pace(f);
      this.father(f, x, way, 0, 0);
    },
    oops(f, a) {
      const drop = seg(a, 0.25, 0.42),
        knock = a > 1.5 && a < 2.68 ? 1 : 0,
        out = a - 2.68,
        off = seg(a, 4.7, 5.15) ** 2 * 230 * exit(f),
        faint = seg(a, 3.95, 4.2) ** 2,
        on = (a > 0.8 && a < 1.05) || (a > 1.25 && a < 1.4);
      f.room();
      const [px] = this.pace({ now: f.hit }),
        s0 = swing({ now: f.hit }, 2) * (1 - ease(seg(a, 0, 0.2))),
        X = lerp(px, 27, ease(seg(a, 0.1, 0.4))) + 20 * ease(seg(a, 2.7, 3.2)),
        D = CX + 7 * seg(a, 2.68, 3);
      // The clock has stopped. When he comes out, it is the first thing that goes.
      if (out < 0.5) f.pic('alarm-0', 117 + 160 * max(0, out), 116 - 260 * max(0, out) + 200 * max(0, out) ** 2, { sx: 0.72, sy: 0.72, rot: 16 * max(0, out) + knock * 0.05 * sin(a * 39) });
      if (out < 0) {
        foot(f, CX, 114, 32);
        egg(f, CX + 4 * s0, 114, 0.09 * s0 + knock * 0.07 * sin(a * 47), 1 + knock * 0.02 * sin(a * 33), a < 1.95 ? 0 : a < 2.3 ? 0.45 : 1, () => drop < 1 && f.pic('hat-hen-1', 0, -61, { sx: 1.35, sy: 1.35 }));
        // It is a lamp. Look, one can even switch it on.
        f.pic('hat-lamp', CX - 1 + knock * 2 * sin(a * 41), lerp(-40, 46, drop * drop) - knock * 7 * abs(sin(a * 13)), { sx: 2.05, sy: 2.05 * plop(a - 0.42, 0.24).sy, rot: knock * 0.06 * sin(a * 13), tint: on ? [1.5, 1.35, 1.0] : f.tint });
        if (on) f.g.glow(CX, 66, 78, [1.4, 0.9, 0.35], 0.5);
      } else {
        const z = 3.5 * over(seg(out, 0, 0.2)),
          lamp = seg(out, 0, 0.62),
          lean = -0.1 * ease(seg(a, 3.45, 3.7)) * (1 - seg(a, 4.4, 4.6)),
          hop = off ? 6 * abs(sin(a * 16)) : 0;
        f.poof(CX, 82, out, 1.25, [1.2, 1.12, 1]);
        foot(f, D + off, 114, 26);
        f.g.push();
        f.g.move(D + off, 114 - hop);
        f.g.turn(lean);
        f.pic('duckling-walk-' + (off ? floor(a * 14) & 3 : 0), 0, 0, { sx: z * (off ? exit(f) : lean ? -1 : 1), sy: z * (1 + 0.06 * sin(a * 8)) });
        f.g.pop();
        f.pic('hat-lamp', D + off + 58 * lean, lerp(46, 56, lamp) - 62 * hill(lamp) - hop, { sx: lerp(2.05, 1.25, min(1, lamp * 2)), sy: lerp(2.05, 1.25, min(1, lamp * 2)) * (lamp >= 1 ? plop(out - 0.62, 0.2).sy : 1), rot: lamp * TAU + lean });
        f.bits(12, out, CX, 74, 150, (i, x, y, r, s) => {
          oval(f, x, y, 15 * s, 8 * s, lin(i % 2 ? '#f3d9b8' : '#fff3e0'), 1, r);
        });
      }
      const hop = off ? 7 * abs(sin(a * 17)) : 0,
        q = seg(out, 0, 0.5);
      // the hen has come down, one way or another
      if (out > 0) f.pic('hat-hen-' + (q < 1 || (a > 3.3 && a < 3.6) ? 1 : 0), lerp(CX, 118, q) + off + 6, lerp(50, 109, q * q) - 34 * hill(q) - hop, { sx: -1.25, sy: 1.25 });
      foot(f, 143 + off, 113, 20);
      f.pic('hat-hen-' + (a < 0.3 || (a > 2.68 && a < 3) ? 1 : 0), 148 + off, 109 - hop, { sx: -1.2, sy: 1.2 });
      this.father(f, X + off, 1, -1.45 * faint * (1 - over(seg(a, 4.55, 4.75))), out > 0 && out < 0.3 ? 2 : a < 0.4 ? 1 : 0);
      if (a > 3.3 && a < 3.95) for (const [x, y] of [[X + 8, 58], [146, 70]]) f.bit('ask', x, y, 19 * over((a - 3.3) / 0.15), [1.9, 1.5, 0.5], 1, { rot: 0.12 * sin(a * 7 + x) });
      if (a > 4.25 && a < 5) for (let i = 0; i < 4; i++) {
        const k = seg(a, 4.25 + i * 0.09, 4.85 + i * 0.09);
        if (k > 0 && k < 1) f.bit('heart', CX - 32 + i * 22 + 5 * sin(k * 6 + i), 54 - 34 * k, 13, [1.9, 0.5, 0.8], min(1, (1 - k) * 3));
      }
      startle(f, a, [X + 10, 50], [146, 66]);
      f.shout(pl() ? 'LAMPA.' : 'A LAMP.', 30, 34, 15, a - 0.8, 0.85, { c: YELLOW });
      f.shout(pl() ? 'PUK PUK!' : 'KNOCK KNOCK', 134, 36, 15, a - 1.6, 0.7, { c: BLUE });
      f.shout(pl() ? 'KWAK!' : 'QUACK!', CX, 26, 24, a - 2.95, 0.55, { c: YELLOW });
      f.shout(pl() ? 'TATA?' : 'DADDY?', CX - 4, 26, 21, a - 3.65, 0.8, { c: PINK });
    }
  });

  // One of them has a balloon, and he is a hedgehog.
  secret('se-balloon', {
    d: 5.6,
    left: 'toy-balloon-red',
    size: 1.5,
    noise: [[0, 'gasp', 0, 0.6], [0.9, 'squeak', 0, 0.6], [1.5, 'squeak', 1, 0.6], [2.1, 'squeak', 3, 0.6], [2.7, 'whew', 63], [3.05, 'tweet', 1], [3.4, 'bang', 0, 0.8], [4.05, 'tada', 0, 0.8], [4.35, 'thud'], [5.0, 'giggle', 0]],
    say: { en: ['Careful …', 'Somebody has given the hedgehog a balloon.'], pl: ['Ostrożnie …', 'Jeż dostał balonik.'] },
    balloon(f, c, x, y, s, squash) {
      // (y is the lower end of the balloon, not of the string)
      f.pic('toy-balloon-' + c, x, y + 10 * s, { sx: s * (1 + (squash || 0)), sy: s * (1 - (squash || 0)), crop: [-20, -40, 20, -9] });
    },
    owner(f, sx, sy) {
      foot(f, 56, 113, 32);
      f.pic('hedgehog-walk-0', 56, 113, { sx: 1.7 * (sx || 1), sy: 1.7 * (sy || 1) });
    },
    string(f, x, y) {
      const g = f.g,
        c = dyed(f, WHITE);
      let X = 78,
        Y = 103;
      for (let i = 1; i <= 8; i++) {
        const k = i / 8,
          A = lerp(78, x, k) + 6 * sin(k * PI) + 1.5 * sin(k * 9 + f.now * 3),
          B = lerp(103, y, k);
        g.line(X, Y, A, B, 1.3, c, 0.9 * f.here);
        X = A;
        Y = B;
      }
    },
    // `fear`: how close it is, `down`: lying on their backs already
    crowd(f, fear, down, blow) {
      const l = [
        ['mouse', 102, 1.9],
        ['rabbit', 124, 1.5],
        ['penguin', 148, 1.35]
      ];
      l.forEach(([n, x, s], i) => {
        const b = blow > 0 ? hill(blow * 1.4 - i * 0.08) : 0,
          back = (down || 0) * 1.5,
          shut = fear > 0.62,
          name = n === 'mouse' ? 'mouse-run-0' : n === 'rabbit' ? (shut ? 'rabbit-wave' : 'rabbit-up') : shut ? 'penguin-flap-1' : 'penguin-walk-0',
          mid = n === 'mouse' ? 7 : n === 'rabbit' ? 13 : 19,
          { g } = f,
          X = x + 9 * fear * fear + 10 * b;
        foot(f, X, 113, mid);
        g.push();
        g.move(X, 113 - mid * s * (1 - 0.45 * (down || 0)) - 46 * b);
        g.turn(back + 0.18 * fear + (blow > 0 ? TAU * seg(blow, 0, 0.62 + i * 0.05) : 0));
        g.scale(-s, s * (1 - 0.1 * fear * (n === 'mouse' ? 2.5 : 1)));
        f.pic(name, 0, mid, {});
        g.pop();
        if (shut && !down && !blow) sweat(f, X + 9, 113 - mid * 2 * s + 6, (f.now * 0.9 + i * 0.3) % 1);
      });
    },
    at(f) {
      // down it comes, and up again
      const k = hill(beat(f, 8)) ** 3;
      return [64 + 7 * swing(f, 3), lerp(44, 70, k) + 2 * swing(f, 1), k];
    },
    cast(f) {
      const [x, y, k] = this.at(f);
      this.crowd(f, k);
      this.owner(f, 1, 1 + 0.02 * swing(f, 1));
      this.string(f, x, y);
      this.balloon(f, 'red', x, y, 2.1);
    },
    oops(f, a) {
      const [x0, y0] = this.at({ now: f.hit }),
        k = [0.9, 1.5, 2.1].reduce((s, t) => s + ease(seg(a, t, t + 0.18)) / 3, 0),
        y = lerp(y0, 80, k) + 0.8 * sin(a * 6),
        x = lerp(x0, 58, ease(seg(a, 0.5, 1.4))),
        off = a - 3.4,
        more = over(seg(a, 4.05, 4.3)),
        home = ease(seg(a, 5.0, 5.6));
      f.room();
      this.crowd(f, off > 0 ? 0 : max(k * 0.95, a < 0.5 ? this.at({ now: f.hit })[2] : 0) * (a > 2.75 && a < 3.38 ? 0.3 : 1), off > 0 ? seg(a, 4.3, 4.5) ** 2 * (1 - home) : 0, off > 0 && off < 0.9 ? off : 0);
      if (off < 0) {
        this.owner(f, 1, 1 + 0.04 * jelly(a - 2.28, 14, 3));
        this.string(f, x, y);
        this.balloon(f, 'red', x, y, 2.1, 0.13 * seg(a, 2.2, 2.35) + 0.03 * jelly(a - 2.28, 16, 2));
        if (a > 3.0) {
          const q = ease(seg(a, 3.0, 3.36));
          f.pic(q < 1 ? 'robin-fly-' + (floor(a * 14) & 1) : 'robin-sit', lerp(150, x, q), lerp(-10, y - 31, q), { sx: -1.5, sy: 1.5 });
        }
      } else {
        // every single prickle stands on end
        const z = off < 0.6 ? 0.24 * exp(-off * 5) * (1 + 0.4 * sin(off * 50)) : 0;
        for (const [c, X, Y, i] of [['yellow', 40, 56, 0], ['blue', 92, 52, 1], ['red', 66, 40, 2]])
          if (more > 0) {
            const up = i < 2 ? 130 * seg(a, 4.95, 5.6) ** 2 : 0,
              [lx, ly] = this.at(f),
              A = i < 2 ? lerp(66, X, more) + 5 * sin(a * 3 + i) : lerp(X, lx, home),
              B = i < 2 ? lerp(104, Y, more) - up : lerp(lerp(104, Y, more), ly, home);
            if (i === 2 || up < 40) this.string(f, A, B);
            this.balloon(f, c, A, B, 2.1 * max(0.02, more));
          }
        this.owner(f, 1 + z, 1 + z * 1.2);
        f.bits(22, off, 58, 58, 170, (i, X, Y, r, s) => f.bit(i % 3 ? 'disc' : 'star5', X, Y, 9 * s, QH.INKS[i % 6], 1 - seg(off, 0.9, 1.3), { rot: r }));
        if (off < 0.8) f.pic('robin-fly-' + (floor(a * 18) & 1), 58 + 60 * off, 50 - 150 * off + 90 * off * off, { sx: 1.5, sy: 1.5, rot: off * 13 });
      }
      startle(f, a, [104, 70], [148, 38]);
      f.shout(pl() ? 'ĆŚŚŚ!' : 'SHHH!', 126, 40, 18, a - 0.12, 0.85, { c: BLUE });
      f.shout(pl() ? 'UFFF…' : 'PHEW…', 126, 40, 17, a - 2.62, 0.7, { c: GREEN });
      f.shout(pl() ? 'BUM!' : 'BANG!', CX, 34, 34, off, 0.65, { c: RED });
      f.shout(pl() ? 'MAM WIĘCEJ!' : 'GOT MORE!', 120, 26, 16, a - 4.1, 0.95, { c: YELLOW });
    }
  });

  /* ---------- what lies about in the nursery ---------- */

  // Left, left, and nobody here has more than two left feet.
  const TOYS = [
    // name, how tall and how wide, and how it falls over
    ['toy-teddy-', 21, 18, -1.45],
    ['toy-robot-', 23, 18, 1.5],
    ['toy-dancer-', 26, 17, -1.35],
    ['toy-train', 17, 26, PI],
    ['toy-duck', 16, 17, 2.7],
    ['toy-jack-', 14, 16, 0]
  ];
  secret('se-parade', {
    d: 5,
    left: 'toy-duck',
    size: 1.7,
    noise: [[0, 'squeak', 0], [0.46, 'clank', 0, 0.6], [0.56, 'musicbox', 75, 0.6], [0.8, 'thud', 0, 0.5], [1.6, 'boing', 0], [1.65, 'tada', 0, 0.8], [2.55, 'creak', 0], [3.3, 'drum', 0, 0.7], [3.7, 'drum', 1, 0.8], [4.05, 'toot', 63]],
    say: { en: ['Just toys.', 'Look at them. Not one of them moves.'], pl: ['To tylko zabawki.', 'Leżą sobie. Jak to zabawki.'] },
    at(f, i) {
      const w = -TAU * (beat(f, 24) + i / 6);
      return [CX + 60 * cos(w), 101 + 10 * sin(w), 1.6 + 0.36 * sin(w), sin(w) > 0 ? 1 : -1];
    },
    toy(f, i, x, y, s, way, rot, o) {
      const { g } = f,
        q = o || {},
        [name, tall, wide] = TOYS[i],
        n = q.n !== undefined ? q.n : i === 2 ? turn(f, 0.5) & 3 : i === 5 ? 0 : turn(f, 1) & 1,
        lie = abs(sin(rot || 0)),
        mid = tall / 2;
      foot(f, x, y + 1, wide * s * 0.62);
      g.push();
      // standing on its feet, on its side, or on its head
      g.move(x, y - s * lerp(mid, wide / 2, lie));
      g.turn(rot || 0);
      g.scale(s * way * (q.sx || 1), s * (q.sy || 1));
      f.pic(/-$/.test(name) ? name + n : name, 0, mid);
      if (i === 0 && !q.nodrum) f.pic('toy-drum', 9, mid + 0.5, { sx: 0.85, sy: 0.85 });
      g.pop();
      // the engine lets off steam
      if (i === 3 && abs(rot || 0) < 0.1) for (let j = 0; j < 2; j++) {
        const k = (f.now * 1.1 + j / 2) % 1;
        f.pic('puff-' + j, x + way * 5 * s - way * 12 * k, y - 17 * s - 20 * k, { sx: 0.3 + 0.5 * k, sy: 0.3 + 0.5 * k, a: 0.8 * (1 - k) });
      }
    },
    // where the bear has his drum (the middle of it), and a drum
    lap(x, y, s, way, rot) {
      const [, tall, wide] = TOYS[0],
        [X, Y, c, d] = [9 * s * way, 6.7 * s, cos(rot), sin(rot)];
      return [x + X * c - Y * d, y - s * lerp(tall / 2, wide / 2, abs(d)) + X * d + Y * c];
    },
    drum(f, x, y, s, rot) {
      const { g } = f;
      g.push();
      g.move(x, y);
      g.turn(rot);
      f.pic('toy-drum', 0, 4.35 * s, { sx: 0.85 * s, sy: 0.85 * s });
      g.pop();
    },
    // `from`: they are still on their way back; `lost`: and so is the drum
    cast(f, u, from, lost) {
      const l = [0, 1, 2, 3, 4, 5].map((i) => {
        let [x, y, s, way] = this.at(f, i),
          rot = 0;
        if (from) {
          const [k, p] = from(i);
          x = lerp(p[0], x, k);
          y = lerp(p[1], y, k) - 16 * hill(k);
          s = lerp(p[2], s, k);
          rot = TOYS[i][3] * (1 - ease(seg(k, 0, 0.7)));
          if (k < 0.5) way = p[3];
        }
        return [i, x, y, s, way, rot];
      });
      l.sort((p, q) => p[2] - q[2]);
      for (const [i, x, y, s, way, rot] of l) {
        const p = [x, y - (i === 3 ? 1 : 6) * abs(swing(f, 1)), s, way, rot + 0.07 * swing(f, 1) * (i === 3 ? 0.4 : 1)];
        this.toy(f, i, ...p, i === 5 ? { n: turn(f, 2) & 1, sy: 1 + 0.06 * swing(f, 0.5) } : { nodrum: lost });
        if (!i && lost) lost(s, p[4], ...this.lap(...p));
      }
    },
    oops(f, a) {
      const old = { now: f.hit },
        up = a - 4.05,
        // the drum rolls off to where there is most room
        b = this.at(old, 0),
        far = b[0] > CX ? -1 : 1,
        d0 = this.lap(...b, TOYS[0][3]),
        end = [CX + 64 * far, 114 - 8.5 * b[2]];
      f.room();
      if (up > 0) {
        const k = ease(seg(up, 0, 0.5));
        this.cast(f, 0, (i) => [ease(seg(up, i * 0.05, 0.55 + i * 0.05)), this.at(old, i)], k < 1 && ((s, r, x, y) => this.drum(f, lerp(end[0], x, k), lerp(end[1], y, k) - 34 * hill(k), lerp(b[2], s, k), lerp(far * 9 - 1.45, TAU * far + r, k))));
      } else {
        const l = [0, 1, 2, 3, 4, 5].map((i) => [i, ...this.at(old, i)]).sort((p, q) => p[2] - q[2]);
        for (const [i, x, y, s, way] of l) {
          const t = a - 0.3 - i * 0.1,
            k = seg(t, 0, 0.16) ** 2,
            up2 = 11 * hill(a / 0.24);
          if (i === 5) {
            // somebody has not been told
            const p = a - 1.6,
              n = p < 0 ? 0 : p < 0.06 ? 1 : p < 1.05 ? 2 : p < 1.35 ? 1 : 0,
              z = 1.75;
            this.toy(f, i, lerp(x, clamp(x, 34, 134), seg(a, 0.2, 0.6)), y - up2, lerp(s, z, seg(a, 0.3, 1.5)), p > 0.45 && p < 0.75 ? -way : way, a > 1.1 && p < 0 ? 0.05 * sin(a * 40) : 0, { n, sy: n === 2 ? 1 + 0.35 * jelly(p, 22, 5) : 1 - 0.25 * seg(p, 0.75, 1.05) * (p < 1.35 ? 1 : 0) });
          } else this.toy(f, i, x, y - up2, s, way, TOYS[i][3] * k + 0.1 * jelly(t - 0.16, 26, 6), { n: i === 2 && t > 0 && t < 2.2 ? floor(a * (6 - 2 * t)) & 3 : 0, nodrum: a > 3.25 });
        }
        // the drum has had enough
        if (a > 3.25) {
          const k = seg(a, 3.25, 4.0);
          this.drum(f, lerp(d0[0], end[0], k), lerp(d0[1], end[1], min(1, k * 3)) - 12 * abs(sin(k * 3 * PI)) * (1 - 0.4 * k), b[2], far * 9 * k - 1.45);
        }
      }
      startle(f, a, [44, 50], [124, 50]);
      f.shout('TA-DAM!', CX, 26, 24, a - 1.62, 0.85, { c: YELLOW });
      f.shout(pl() ? 'OJ.' : 'OOPS.', CX, 28, 15, a - 2.55, 0.7, { c: BLUE });
      for (let i = 0; i < 3; i++) f.shout(pl() ? 'BUM!' : 'BOM!', 42 + 40 * i, 32 + 7 * (i & 1), 17, a - 3.3 - i * 0.2, 0.32, { c: PINK });
      f.shout(pl() ? 'MARSZ!' : 'MARCH!', CX, 26, 24, up, 0.85, { c: GREEN });
    }
  });

  // Up quickly, down slowly.
  secret('se-teddy', {
    d: 5.2,
    left: 'toy-teddy-1',
    size: 1.7,
    noise: [[0, 'gasp'], [0.6, 'tick', 0, 1], [1.0, 'tock', 0, 1], [1.45, 'slide', 1, 0.7], [1.75, 'drum', 0], [2.2, 'drum', 1], [2.65, 'drum', 2], [3.2, 'rumble', 0, 0.7], [3.85, 'bang', 1, 0.6], [4.0, 'giggle', 1]],
    say: { en: ['Cloudy, with some teddies.', 'Clearing up by teatime.'], pl: ['Przelotne misie.', 'Po południu przejaśnienia.'] },
    drum(f, w) {
      foot(f, CX, 115, 34);
      f.pic('toy-drum', CX, 114, { sx: 2.7 * (1 + (w || 0) * 0.5), sy: 2.3 * (1 - (w || 0)) });
    },
    // hanging on, `y` is where his feet are, `open` how far his parasol is
    bear(f, x, y, rot, open) {
      const { g } = f;
      g.push();
      g.move(x, y);
      g.turn(rot);
      if (open > 0) f.pic('parasol', 7, -13, { sx: 0.68 * (0.15 + 0.85 * open), sy: 0.68 * (1.2 - 0.2 * open), rot: -0.1, a: min(1, open * 5) });
      f.pic('toy-teddy-1', 0, 0, { sx: 1.45, sy: 1.45 });
      g.pop();
    },
    X: [30, 134, 82],
    // [x, y, how open, how far round, on his way up]
    at(f, i) {
      const k = beat({ now: f.now + i * STEP * 4 }, 12),
        w = this.X[i] - CX,
        q = seg(k, 0.2, 1),
        s = sin(q * 11 + i);
      if (k < 0.2) return [CX + w * k * 5, lerp(88, 42, ease(k * 5)), 0, k * 5 * TAU * (w < 0 ? -1 : 1), 1];
      return [CX + w * (1 - q ** 3) + 8 * s * (1 - q) * min(1, q * 9), lerp(42, 92, q), over(seg(q, 0, 0.09)) * (1 - seg(q, 0.93, 1)), 0.22 * s * (1 - q * 0.6) * min(1, q * 9), 0];
    },
    cast(f, u, from) {
      const w = beat(f, 4);
      this.drum(f, 0.16 * cos(w * 30) * exp(-w * 9));
      for (let i = 0; i < 3; i++) {
        const [x, y, open, r] = this.at(f, i);
        this.bear(f, x, from === undefined ? y : lerp(-70, y, from), r, open);
      }
    },
    oops(f, a) {
      const old = { now: f.hit },
        boom = a - 3.85;
      f.room({ y: 2 * jelly(boom, 40, 6) });
      if (a > 4.45) return this.cast(f, 0, ease(seg(a, 4.45, 5.2)));
      const land = [0, 1, 2].map((i) => 1.75 + i * 0.45),
        hit = land.reduce((s, t) => s + jelly(a - t, 24, 6), 0),
        load = seg(a, 3.1, 3.85);
      const bears = [];
      for (let i = 0; i < 3; i++) {
        const [x0, y0, o0, r0, up] = this.at(old, i),
          // whoever was still on his way up may arrive first
          s = ease(seg(a, 0, 0.35)),
          x = up ? lerp(x0, this.X[i], s) : x0,
          y = up ? lerp(y0, 42, s) : y0,
          t = land[i],
          q = seg(a, t - 0.28, t) ** 2,
          Y = lerp(y, [90, 74, 58][i], q),
          X = lerp(x, CX + [0, 3, -3][i], q);
        if (boom > 0) bears.push([X + (i - 1) * 90 * boom, Y - 420 * boom, boom * 14 * (i - 1 || 1), 0]);
        else bears.push([X + load * 1.4 * sin(a * 50 + i), Y + 12 * ease(load) + 3 * hit, a < t - 0.28 ? (up ? lerp(r0, r0 < 0 ? -TAU : TAU, s) : r0 * (1 - 0.7 * s)) + (a > t - 0.6 ? 0.1 * sin(a * 40) : 0) : (i - 1) * 0.08, a > t - 0.28 ? 0 : lerp(o0, 1, s)]);
        // the parasol was not told either
        const p = seg(a, t - 0.28, t + 0.9);
        if (p > 0 && boom < 0) f.pic('parasol', x + 7 + (i - 1) * 40 * p, y - 13 - 38 * p + 5 * sin(p * 8), { sx: 0.68, sy: 0.68, rot: 0.3 * sin(p * 9), a: 1 - seg(p, 0.7, 1) });
      }
      this.drum(f, boom > 0 ? 0.3 * jelly(boom, 26, 5) : 0.1 * hit + 0.22 * ease(load));
      for (const p of bears) this.bear(f, ...p);
      if (a > 0.55 && a < 1.5) bears.forEach(([x, y], i) => f.bit('bang', x + 17, y - 26, 15 * over((a - 0.55 - i * 0.1) / 0.15), [2, 1.5, 0.35], 1, { rot: 0.2 }));
      if (boom > 0) f.poof(CX, 88, boom, 1.0);
      f.shout(pl() ? 'NIE PATRZEĆ!' : 'DON’T LOOK!', CX, low(f), 16, a - 0.1, 0.65, { c: BLUE });
      f.shout(pl() ? 'W DÓŁ!' : 'DOWN!', CX, low(f), 20, a - 0.85, 0.6, { c: BLUE });
      for (let i = 0; i < 3; i++) f.shout(pl() ? 'BUM!' : 'BOM!', [34, 134, 34][i], 40 + 8 * i, 19, a - land[i], 0.4, { c: [YELLOW, GREEN, PINK][i] });
      f.shout(pl() ? 'WIIII!' : 'WHEEE!', CX, 34, 28, boom - 0.05, 0.7, { c: RED });
    }
  });

  /* ---------- and what only goes on in one of the flats, or two ---------- */

  // Two of them have landed. The third is still in orbit.
  secret('se-moon', {
    d: 5.6,
    left: 'mouse-run-0',
    size: 2.1,
    noise: [[0, 'gasp', 0, 0.6], [0.55, 'yawn', 0, 0.6], [1.05, 'tick', 0, 1], [1.4, 'tock', 0, 1], [1.7, 'giggle', 0], [1.95, 'sneeze', 1], [3.55, 'whizz', 0, 0.8], [3.9, 'beep'], [4.15, 'beep'], [4.4, 'snooze', 1, 0.7]],
    say: { en: ['One small step for a mouse.', 'The moon is ticklish.'], pl: ['To mały krok dla myszy.', 'A księżyc ma łaskotki.'] },
    M: [100, 92],
    R: 45,
    // a mouse in a diving helmet; its feet are at (x, y)
    astro(f, x, y, rot, way, n, s) {
      const { g } = f,
        z = s || 1.7;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(way * z, z);
      f.pic('mouse-run-' + n, 0, 0);
      f.pic('hat-diver', 6.2, -8, { sx: 0.44, sy: 0.44 });
      g.pop();
    },
    // so far round, and so high above it
    over(phi, up, sway) {
      const [x, y] = this.M;
      return [x + (this.R + up) * sin(phi) + (sway || 0), y - (this.R + up) * cos(phi)];
    },
    flag(f, phi, up, rot, a) {
      const [x, y] = this.over(phi, up || 0),
        { g } = f;
      g.push();
      g.move(x, y);
      g.turn(phi + (rot || 0));
      rod(f, 0, 3, 0, -34, 2.4, lin('#e9e2d6'), a);
      for (let i = 0; i < 6; i++) {
        const w = (k) => 1.8 * sin(k * 1.1 - f.now * 5) * (k / 6);
        slab(f, [i * 4.4, -34 + w(i), (i + 1) * 4.4, -34 + w(i + 1), (i + 1) * 4.4, -18 + w(i + 1), i * 4.4, -18 + w(i)], mix(lin('#ffc93a'), lin('#f0a020'), (i & 1) * 0.6), a);
      }
      oval(f, 9, -28, 4.4, 4, lin('#b86a10'), a);
      oval(f, 18, -23.5, 5.2, 4.6, lin('#b86a10'), a);
      g.pop();
    },
    // slowly, there is not much holding them down
    walk(f, i) {
      const k = beat({ now: f.now + i * STEP * 8 }, 16),
        q = (k * 7) % 1;
      return [lerp(-2.25, 2.25, k), 16 * hill(q) + 0.4, q > 0.08 && q < 0.9 ? 1 : 0];
    },
    orbit(f) {
      const w = f.now * 0.7;
      return [34 + 8 * sin(w), 36 + 9 * cos(w * 1.3), 0.7 * sin(w * 0.9) - 0.4];
    },
    rope(f, x0, y0, x1, y1) {
      const c = dyed(f, WHITE);
      let X = x0,
        Y = y0;
      for (let i = 1; i <= 7; i++) {
        const k = i / 7,
          A = lerp(x0, x1, k),
          B = lerp(y0, y1, k) + 9 * hill(k) + 3 * sin(k * 9 + f.now * 2);
        f.g.line(X, Y, A, B, 1.5, c, 0.85 * f.here);
        [X, Y] = [A, B];
      }
    },
    moon(f, face, s, y, rot) {
      f.pic('moon-' + face, this.M[0], this.M[1] + (y || 0), { sx: 0.93 * (s || 1), sy: 0.93 * (2 - (s || 1)), rot: rot || 0 });
    },
    cast(f) {
      const b = 1 + 0.012 * sin(f.now * 1.6),
        [ox, oy, or] = this.orbit(f);
      this.rope(f, ox + 8, oy - 4, ...this.over(-0.62, -3));
      this.flag(f, 0.02);
      this.moon(f, 'sleep', b);
      for (const i of [0, 1]) {
        const [phi, up, n] = this.walk(f, i);
        this.astro(f, ...this.over(phi, up), phi, 1, n);
      }
      this.astro(f, ox, oy, or, 1, 1, 1.55);
      zeds(f, 142, 62, 2);
    },
    oops(f, a) {
      const old = { now: f.hit },
        ha = a > 1.65 && a < 2.7,
        in1 = a - 2.75,
        // aah ... aah ... tshoo: 0.75 seconds after she begins
        off = a - 3.5,
        s = ha ? 1 + 0.035 * sin(a * 42) : off > 0 && off < 0.5 ? 1 + 0.2 * jelly(off, 24, 6) : in1 > 0 && off < 0 ? 1 + 0.07 * (in1 / 0.75) : 1,
        face = a < 0.5 ? 'sleep' : a < 0.95 ? 'wide' : a < 1.3 ? 'left' : a < 1.65 ? 'right' : ha ? 'tickled' : off < 0 ? 'sneeze-0' : off < 0.42 ? 'sneeze-1' : a < 4.35 ? 'wink' : 'sleep',
        shy = seg(a, 0.45, 0.6) * (1 - seg(a, 1.5, 1.65)),
        [ox, oy, or] = this.orbit(f),
        back = ease(seg(a, 4.55, 5.6));
      f.room({ x: ha ? 0.8 * sin(a * 60) : 0 });
      if (off < 0) this.rope(f, ox + 8, oy - 4, ...this.over(-0.62, -3));
      if (off < 0) this.flag(f, 0.02, ha ? 2 * abs(sin(a * 21)) : 0, ha ? 0.2 * sin(a * 30) : 0);
      else if (off < 0.8) this.flag(f, 0.02 + off * 0.5, 210 * off, off * 11);
      else if (back > 0) this.flag(f, 0.02, 90 * (1 - back), 0);
      this.moon(f, face, s, ha ? 2 * sin(a * 33) : 0, ha ? 0.05 * sin(a * 24) : 0);
      for (const i of [0, 1]) {
        const [p0, u0] = this.walk(old, i),
          [p1, u1, n1] = this.walk(f, i);
        if (off < 0) {
          // They stand as still as one can on somebody who is awake. And then they do not.
          const phi = lerp(p0, clamp(p0, -0.95, 0.95), ease(seg(a, 0.95, 1.6))),
            j = ha ? 15 * abs(sin(a * 13 + i * 1.3)) : 0,
            suck = ease(seg(in1, 0.1, 0.72)),
            [x, y] = this.over(phi, lerp(u0, 0, seg(a, 0.1, 0.5)) + j);
          this.astro(f, lerp(x, this.M[0] + (i ? 13 : -13), suck), lerp(y, this.M[1] + 4, suck), phi + (ha ? 0.5 * sin(a * 19 + i) : 0) + suck * 1.4, 1, ha ? floor(a * 12) & 3 : 0, 1.7 * (1 - 0.1 * shy));
        } else if (off < 0.7) {
          const w = i ? 1 : -1;
          this.astro(f, this.M[0] + w * (14 + 150 * off), this.M[1] - 10 - 330 * off + 60 * off * off, w * off * 16, w, 1, 1.7 + off);
        } else if (back > 0) this.astro(f, ...this.over(p1, u1 + 110 * (1 - back)), p1 + (1 - back), 1, n1);
      }
      if (off < 0) this.astro(f, ox, oy, or, 1, ha ? floor(a * 12) & 3 : 1, 1.55);
      else {
        // (his rope has gone)
        const k = off < 1 ? off : 0,
          z = ease(seg(a, 4.55, 5.5));
        if (off < 1) this.astro(f, ox - 30 * k, oy - 160 * k, or - k * 12, 1, 1, 1.55);
        else if (z > 0) {
          this.rope(f, lerp(-10, ox + 8, z), lerp(-30, oy - 4, z), ...this.over(-0.62, -3));
          this.astro(f, lerp(-18, ox, z), lerp(-26, oy, z), or, 1, 1, 1.55);
        }
      }
      if (off > 0 && off < 0.6) for (let i = 0; i < 9; i++) f.pic('puff-' + (i % 3), this.M[0] + (i - 4) * (6 + 60 * off), this.M[1] + 14 - 90 * off * (1 - abs(i - 4) * 0.12), { sx: 0.6 + 1.6 * off, sy: 0.6 + 1.6 * off, a: 0.8 * (1 - off / 0.6), rot: i });
      if (a > 4.6) zeds(f, 142, 62, 2);
      startle(f, a, [66, 22], [134, 22]);
      f.shout(pl() ? 'HI HI HI!' : 'HEE HEE!', 40, 88, 20, a - 1.68, 0.95, { c: PINK });
      f.shout(pl() ? 'A… A…' : 'AH… AH…', 40, 70, 17, a - 2.8, 0.68, { c: BLUE });
      f.shout(pl() ? 'A PSIK!' : 'ATCHOO!', CX, 30, 29, off, 0.85, { c: RED });
      f.shout('HOUSTON…', 40, 30, 13, a - 4.5, 0.9, { c: GREEN });
    }
  });

  // Tail first, and in the end he looks out at the bottom on the left.
  const PRETZEL = along([[118, 99], [100, 85], [84, 70], [63, 48], [46, 37], [29, 47], [25, 67], [38, 91], [60, 102], [84, 105], [108, 102], [130, 91], [143, 67], [139, 47], [122, 37], [105, 48], [84, 70], [68, 85], [50, 99]]);
  // All of him.
  const LONG = {
    // the way round the room: along the floor, up, along the ceiling, down
    X0: 11,
    X1: 157,
    Y0: 8,
    Y1: 113,
    R: 31,
    Z: 1.28, // how big he is
    get straight() {
      return [this.X1 - this.X0 - 2 * this.R, this.Y1 - this.Y0 - 2 * this.R];
    },
    get round() {
      const [w, h] = this.straight;
      return 2 * (w + h) + TAU * this.R;
    },
    // where his feet are, `s` along it
    way(s) {
      const { X0, X1, Y0, Y1, R } = this,
        [w, h] = this.straight,
        q = (R * PI) / 2;
      s = nth(s, this.round);
      const bend = (cx, cy, a0, u) => [cx + R * cos(a0 - u / R), cy + R * sin(a0 - u / R)];
      if (s < w) return [X0 + R + s, Y1];
      if ((s -= w) < q) return bend(X1 - R, Y1 - R, PI / 2, s);
      if ((s -= q) < h) return [X1, Y1 - R - s];
      if ((s -= h) < q) return bend(X1 - R, Y0 + R, 0, s);
      if ((s -= q) < w) return [X1 - R - s, Y0];
      if ((s -= w) < q) return bend(X0 + R, Y0 + R, -PI / 2, s);
      if ((s -= q) < h) return [X0, Y0 + R + s];
      return bend(X0 + R, Y1 - R, PI, s - h);
    },
    // Pieces of one strip, bent. `at(r)`: a point r behind his nose; `from` .. `to` of him is knitwear.
    belly(f, at, from, to, wave) {
      const p = f.art.patch('dach-mid');
      if (!p) return;
      const Z = this.Z,
        n = Math.ceil((to - from) / 8.6),
        d = (to - from) / n,
        [r, u, b] = f.tint,
        tile = 40 * Z,
        edge = (t) => {
          const [x, y] = at(t),
            [x1, y1] = at(t - 1),
            l = Math.hypot(x1 - x, y1 - y) || 1,
            // forwards, and up as he sees it
            tx = (x1 - x) / l,
            ty = (y1 - y) / l,
            w = wave ? wave(t) : 0;
          return [x + ty * (18.1 * Z + w), y - tx * (18.1 * Z + w), x + ty * (5.9 * Z + w), y - tx * (5.9 * Z + w)];
        };
      let A = edge(to);
      for (let i = n; i > 0; i--) {
        const B = edge(from + (i - 1) * d),
          m0 = nth(from - i * d, tile) / tile,
          m1 = m0 + d / tile,
          put = (a, b2, u0, u1) => f.g.face(p.t, a[0], a[1], lerp(p.u0, p.u1, u0), p.v0, b2[0], b2[1], lerp(p.u0, p.u1, u1), p.v0, b2[2], b2[3], lerp(p.u0, p.u1, u1), p.v1, a[2], a[3], lerp(p.u0, p.u1, u0), p.v1, r, u, b, 1, 0, 0);
        if (m1 <= 1) put(A, B, m0, m1);
        else {
          const k = (1 - m0) / (m1 - m0),
            M = A.map((v, j) => lerp(v, B[j], k));
          put(A, M, m0, 1);
          put(M, B, 0, m1 - 1);
        }
        A = B;
      }
    },
    // The front of him (`k` 1) or the back (-1). It begins at `j`, where the knitwear ends, and does not bend.
    end(f, name, at, j, k, rot, wave, up) {
      const l = 13 * this.Z,
        p = at(j),
        q = at(j - k * l),
        t = atan2((q[1] - p[1]) * k, (q[0] - p[0]) * k),
        w = (wave ? wave(j) : 0) * up;
      f.pic(name, p[0] + k * l * cos(t) + sin(t) * w, p[1] + k * l * sin(t) - cos(t) * w, { sx: this.Z, sy: this.Z * up, rot: t + (rot || 0) });
    },
    // `long`: how much there is of him between the front and the back
    all(f, at, long, o) {
      const q = o || {},
        Z = this.Z,
        a = 13 * Z,
        b = a + long;
      this.belly(f, at, a - 1, b + 1, q.wave);
      this.end(f, 'dach-back-' + (q.n === undefined ? 0 : (q.n + 2) & 3), at, b, -1, q.wag, q.wave, q.up || 1);
      this.end(f, q.bark ? 'dach-bark' : 'dach-front-' + (q.n || 0), at, a, 1, q.nod, q.wave, q.up || 1);
    }
  };
  secret('se-dach', {
    ...LONG,
    whole: 1,
    d: 6,
    left: 'toy-ball',
    size: 1.4,
    noise: [[0, 'yip', 0], [0.5, 'puffs', 0, 0.7], [1.35, 'yip', 1, 0.7], [1.75, 'bark', 0], [2.3, 'whizz'], [3.2, 'bark', 1, 0.7], [3.6, 'twang', 39], [3.65, 'boing', 2], [4.2, 'pant'], [5.3, 'yip', 2]],
    say: { en: ['Haven’t we met?', 'He has been round twice.'], pl: ['My się chyba znamy?', 'Jamnik. Cały. W kółko.'] },
    LEN: 318,
    get speed() {
      return this.round / (STEP * 16);
    },
    waves: (f, s) => 1.6 * sin(s * 0.07 + f.now * 9),
    // she has been watching for a while
    cat(f, x, y, spin, name, z) {
      const s = 1.22 * (z === undefined ? 1 : z);
      foot(f, 84, 97, 16 * s, 0.3);
      f.pic(name || (y < 46 ? 'cat-up' : 'cat-sit-0'), 84, 92, { sx: (spin === undefined ? (x > 84 ? 1 : -1) : spin) * s, sy: s });
    },
    cast(f) {
      const s = f.now * this.speed,
        at = (r) => this.way(s - r);
      this.cat(f, ...at(0));
      this.all(f, at, this.LEN, { n: floor(s / 9) & 3, wave: (r) => this.waves(f, -r) });
    },
    oops(f, a) {
      const { round, speed, Z } = this,
        full = this.LEN + 26 * Z,
        s0 = f.hit * speed,
        // round and round, until his middle is in the middle: that is how one makes a pretzel
        far = nth((this.straight[0] + full) / 2 - s0, round) + 2 * round,
        free = 5.2,
        rest = (f.hit + free) * speed,
        q = seg(a, 1.75, 3.62),
        // (and out of it on the shorter side)
        s = a < free ? s0 + far * q * q : f.now * speed - (nth(rest - s0 - far + round / 2, round) - round / 2) * (1 - ease(seg(a, free, 5.9))),
        near = 40 * (a < free ? ease(seg(a, 0.35, 1.2)) : 1 - ease(seg(a, free, 5.9))),
        knot = ease(seg(a, 3.3, 3.62)) * (1 - ease(seg(a, free, free + 0.4))),
        fast = q > 0 && knot < 0.5 && a < free,
        jig = 0.07 * jelly(a - 3.62, 17, 2.2) + 0.12 * hill(seg(a, 5, 5.35)),
        at = (r) => {
          const p = this.way(s + near * (1 - clamp(r / full, 0, 1)) - r);
          if (!knot) return p;
          const [x, y] = PRETZEL(1 - r / full);
          return [lerp(p[0], CX + (x - CX) * (1 + jig), knot), lerp(p[1], 70 + (y - 70) * (1 - jig) + 2 * abs(swing(f, 1)), knot)];
        },
        [x, y] = at(0);
      f.room();
      // (she ducks when it gets tight, and then she washes)
      const duck = 1 - ease(seg(a, 3.3, 3.45)) + over(seg(a, 3.95, 4.2));
      if (duck > 0.02) this.cat(f, x, y, fast ? (this.way(s0 + 40)[0] > 84 ? 1 : -1) * cos((a - 1.75) * (6 + 14 * q)) : undefined, knot > 0.5 || a > 3.9 && a < 5.4 ? 'cat-lick-' + (turn(f, 0.5) & 1) : fast && q > 0.4 ? 'cat-meow' : null, duck);
      if (knot > 0.5) foot(f, CX, 112, 60);
      if (fast && q > 0.4) for (let i = 0; i < 7; i++) {
        // (one can hardly see him)
        const [X, Y] = this.way(s - i * 62 - 26),
          [X1, Y1] = this.way(s - i * 62);
        f.g.line(X, Y, X1, Y1, 3, [1.4, 1.4, 1.5], 0.45, 0, 1);
      }
      this.all(f, at, this.LEN, {
        n: q <= 0 || q >= 1 ? 0 : floor(a * 18) & 3,
        up: clamp((0.5 - knot) * 4, -1, 1) || 0.01,
        bark: (q > 0 && a < 2.2) || (a > 4.0 && a < 5 && a % 0.5 < 0.25),
        wag: a > 0.9 && q <= 0 ? 0.28 * sin(a * 22) : knot > 0.5 ? 0.3 * sin(a * 16) : 0,
        nod: a > 0.35 && a < 1.25 ? 0.1 * sin(a * 24) : knot > 0.5 ? 0.1 * sin(a * 6) : 0,
        // on his feet, or right in the middle of the line
        wave: (r) => (a < 3 || a > 5.6 ? 1.6 * sin(-r * 0.07 + a * 9) * (1 - knot) : 0) - 12 * Z * knot
      });
      if (q <= 0 && a > 1.0) f.bit('ask', clamp(x + (x > CX ? -28 : 28), 20, 148), clamp(y + (y > CY ? -30 : 30), 20, 104), 24 * over((a - 1.0) / 0.16), [1.9, 1.5, 0.5], 1, { rot: 0.12 * sin(a * 7) });
      if (knot > 0.95) f.birds(CX, 24, a - 3.7, 1.2);
      f.shout(pl() ? 'NIUCH NIUCH' : 'SNIFF SNIFF', CX, 58, 14, a - 0.45, 0.65, { c: BLUE });
      f.shout(pl() ? 'HAU!' : 'WOOF!', CX, 50, 26, a - 1.75, 0.55, { c: YELLOW });
      f.shout(pl() ? 'PRECEL!' : 'PRETZEL!', CX, 20, 25, a - 3.7, 1.2, { c: PINK });
    }
  });

  // The small ones were only going to sweep.
  secret('se-brooms', {
    d: 5.2,
    left: 'toy-sock',
    size: 1.4,
    noise: [[0, 'gasp', 0, 0.6], [0.6, 'whack', 1, 0.7], [0.72, 'clank', 0, 0.7], [0.86, 'whack', 0, 0.6], [2.47, 'sneeze', 0], [2.78, 'fwoosh'], [3.0, 'spin', 0, 0.8], [3.9, 'harp', 63], [4.1, 'harp', 67], [4.3, 'harp', 70]],
    say: { en: ['Swan Lake.', 'A little dusty in the second act.'], pl: ['Jezioro łabędzie.', 'W drugim akcie trochę się kurzy.'] },
    // Standing on her bristles at (x, y). `turn`: which way she faces, `wing`: the arms, `eye`: 0 shut, 1 open.
    broom(f, x, y, rot, o) {
      const { g } = f,
        q = o || {},
        z = q.s || 1.12,
        t = q.turn === undefined ? 1 : q.turn;
      foot(f, x, 113, 15 * z);
      g.push();
      g.move(x, y);
      if (q.mid) g.move(0, -30 * z);
      g.turn(rot || 0);
      if (q.mid) g.move(0, 30 * z);
      g.scale(z, z);
      if (q.wing !== undefined) for (const s of [-1, 1]) f.pic('feather-0', s * 2 * t, -39, { sx: s * 3.1 * (abs(t) * 0.8 + 0.2), sy: 3, rot: s * (0.1 - 0.9 * q.wing), tint: dyed(f, [1.25, 1.2, 1.25]) });
      rod(f, 0, -20, 0, -62, 3.6, lin('#c98a4b'));
      oval(f, 0, -62, 3.8, 3.4, lin('#c98a4b'));
      g.push();
      g.move(0, -23);
      g.scale(q.skirt || 1, 1);
      g.turn(2.457);
      f.pic('osgood-cheer', -33.5, 86.5, { crop: [29.5, -109, 56, -82.3] });
      g.pop();
      for (const s of [-1, 1]) {
        const X = s * 3.3 * abs(t) + 1.2 * t,
          e = q.eye === undefined ? 1 : q.eye;
        if (e) {
          oval(f, X, -52, 6.2, 7 * e, WHITE);
          oval(f, X + 1.2 * (q.look === undefined ? t : q.look), -51.6, 2.9, 3.4 * e, BLACK);
        } else oval(f, X, -51, 5, 1.3, INK);
      }
      if (q.crown) f.pic('hat-crown', 0, -61, { sx: 0.42, sy: 0.42 });
      g.pop();
    },
    X: [27, 57, 111, 141],
    // [x, y, rot, turn, skirt] of the four, and of the prima
    step(f, i) {
      const k = beat(f, 8),
        s = swing(f, 1);
      if (i < 4) {
        const spin = seg(k, 0.75, 1);
        return [this.X[i] + 9 * swing(f, 2), 108 - 8 * abs(s), 0.17 * s, spin > 0 ? cos(spin * TAU) : 1, 1.05 + 0.18 * abs(s) + 0.35 * hill(spin)];
      }
      const leap = hill(seg(k, 0.05, 0.3)) + hill(seg(k, 0.4, 0.65)),
        x = CX + 26 * (k < 0.35 ? lerp(-1, 1, ease(seg(k, 0.05, 0.3))) : k < 0.7 ? lerp(1, -1, ease(seg(k, 0.4, 0.65))) : -1 + ease(seg(k, 0.7, 0.8)) - ease(seg(k, 0.92, 1)));
      return [x, 113 - 24 * leap, (k < 0.35 ? 0.32 : -0.32) * leap, k > 0.7 ? cos(seg(k, 0.7, 1) * TAU * 3) : k < 0.35 ? 1 : -1, 1.1 + 0.45 * leap + 0.6 * hill(seg(k, 0.68, 1))];
    },
    prima(f, x, y, rot, o) {
      this.broom(f, x, y, rot, { s: 1.42, crown: 1, wing: 0.5 + 0.5 * abs(swing(f, 1)), ...o });
    },
    flute(f, n) {
      f.pic('mouse-flute', 21, 115 - 2 * abs(swing(f, 0.5)), { sx: 1.7, sy: 1.7, rot: 0.06 * swing(f, 1) });
      const k = beat(f, 2);
      if (n) f.bit(turn(f, 2) & 1 ? 'n1' : 'n2', 32 + 14 * k, 88 - 34 * k, 15, mix(PINK2, [0.6, 1.1, 1.8], turn(f, 2) & 1), min(1, (1 - k) * 3));
    },
    cast(f) {
      for (let i = 0; i < 4; i++) {
        const [x, y, r, turn1, skirt] = this.step(f, i);
        this.broom(f, x, y, r, { turn: turn1, skirt, eye: beat(f, 7) < 0.05 ? 0.2 : 1, wing: 0.25 + 0.3 * abs(swing(f, 1)) });
      }
      const [x, y, r, t, skirt] = this.step(f, 4);
      this.prima(f, x, y, r, { turn: t, skirt });
      const b = beat(f, 1);
      for (const i of [0, 2, 3]) f.pic('puff-' + (i % 3), this.X[i] + 9 * swing(f, 2) - 8, 111 - 4 * b, { sx: 0.5 + 0.6 * b, sy: 0.4 + 0.4 * b, a: 0.55 * (1 - b), tint: [1.1, 0.95, 0.75] });
      this.flute(f, 1);
    },
    oops(f, a) {
      const old = { now: f.hit },
        off = a - 2.75,
        land = seg(a, 3.55, 3.85),
        end = ease(seg(a, 4.7, 5.2)),
        R = [1.44, 1.22, -1.24, -1.43],
        was = 1 - ease(seg(a, 0, 0.25)),
        { X } = this;
      f.room();
      const draw = [];
      for (let i = 0; i < 5; i++) {
        const [x0, y0, r0, t0, s0] = this.step(old, i),
          Z = i < 4 ? 1.12 : 1.42,
          // Down they go. Brooms do that. One of them forgets.
          q = i < 4 ? seg(a, 0.4 + 0.13 * i, 0.62 + 0.13 * i) ** 2 : 0,
          j = i < 4 ? 0.1 * jelly(a - 0.62 - 0.13 * i, 22, 5) * -Math.sign(R[i]) : 0,
          fallen = i < 4 ? [lerp(x0, X[i] + (i < 2 ? -4 : 4), q), lerp(y0, 111 - (i === 1 || i === 2 ? 1 : 0), seg(a, 0.2, 0.5)), lerp(r0, R[i], q) + j, lerp(1, t0, was)] : [lerp(x0, CX, ease(seg(a, 0.35, 0.7))), lerp(y0, 113, seg(a, 0.2, 0.4)), lerp(r0, 0, seg(a, 0.2, 0.5)) + 0.05 * sin(a * 5) * seg(a, 0.8, 1.2) - 0.24 * seg(a, 2.2, 2.7), lerp(1, t0, was)];
        let p = fallen,
          o;
        if (off < 0) {
          o = i < 4 ? { eye: a < 0.4 ? 1 : 0, wing: 0.4 * (1 - seg(q, 0, 0.3)) } : { look: a > 0.8 && a < 2.1 ? glance(a - 0.8) : 0, eye: a > 2.15 ? 0.35 : 1, wing: was * (0.5 + 0.5 * abs(swing(old, 1))) };
          o.skirt = lerp(1, s0, was);
        } else {
          // atchoo
          const w = 9 * off - 2.2 * off * off + (i * TAU) / 5,
            row = [18, 50, 118, 150, CX][i],
            bow = 0.5 * hill(seg(a, 3.95, 4.65)) * (i < 2 ? 1 : i < 4 ? -1 : 0.7),
            up = ease(seg(off, 0, 0.2)),
            h = 30 * Z,
            // (from now on they turn round their middle, and that is where it is)
            from = [fallen[0] + h * sin(fallen[2]), fallen[1] + h * (1 - cos(fallen[2])), fallen[2], 1],
            fly = [CX + 58 * cos(w), 92 + 17 * sin(w) - 12 * hill(off / 0.9), off * 14 + i, cos(off * 11 + i)],
            l = this.step(f, i);
          p = from.map((v, k) => lerp(lerp(v, fly[k], up), [row, i < 4 ? 109 : 113, 0, 1][k], land));
          p[2] += bow;
          p = p.map((v, k) => lerp(v, l[k], end));
          o = { eye: land > 0.9 && bow ? 0 : 1, wing: lerp(0.9 * up, i < 4 ? 0.25 + 0.3 * abs(swing(f, 1)) : 0.5 + 0.5 * abs(swing(f, 1)), end), mid: land < 1, skirt: lerp(1 + 0.5 * up, l[4], land) };
        }
        draw.push([off > 0 && land < 1 ? p[1] : i, i, p, o]);
      }
      draw.sort((u, v) => u[0] - v[0]);
      for (const [, i, p, o] of draw) (i < 4 ? this.broom : this.prima).call(this, f, p[0], p[1], p[2], { turn: p[3], ...o });
      this.flute(f, a > 3.9);
      if (off > 0 && off < 1.3) for (let i = 0; i < 9; i++) {
        const k = min(1, off / 1.3),
          w = i * 0.7 + off * 5;
        f.pic('puff-' + (i % 3), CX + (18 + 70 * sqrt(k)) * cos(w), 84 + (8 + 26 * sqrt(k)) * sin(w), { sx: 1.2 + 2 * k, sy: 1.1 + 1.7 * k, rot: w, a: 0.85 * (1 - k), tint: [1.05, 0.9, 0.68] });
      }
      // from the gallery
      if (a > 3.85) for (let i = 0; i < 7; i++) {
        const k = a - 3.85 - i * 0.07;
        if (k > 0 && k < 1.1) f.bit('daisy', 20 + i * 21 + 6 * sin(k * 5 + i), -6 + 118 * min(1, k * 1.25), 13, [1.6, 1.55, 1.4], min(1, (1.1 - k) * 5), { rot: k * 5 + i });
      }
      startle(f, a, [27, 26], [141, 26]);
      f.shout(pl() ? 'MIOTŁA.' : 'A BROOM.', 126, 34, 17, a - 1.0, 0.95, { c: BLUE });
      f.shout(pl() ? 'A… A…' : 'AH… AH…', 126, 34, 17, a - 2.15, 0.6, { c: BLUE });
      f.shout(pl() ? 'A PSIK!' : 'ATCHOO!', CX, 28, 28, off, 0.8, { c: RED });
      f.shout(pl() ? 'BRAWO!' : 'BRAVO!', CX, 24, 22, a - 3.95, 0.8, { c: PINK });
    }
  });

  // Somebody is under there.
  secret('se-pea', {
    d: 5.9,
    left: 'hedgehog-walk-0',
    size: 1.1,
    noise: [[0, 'meow', 2, 0.6], [0.6, 'talk', 3, 0.7], [1.0, 'whoosh', 0, 0.6], [1.7, 'whoosh', 0, 0.5], [2.27, 'squish'], [2.33, 'meow', 0], [2.95, 'yawn'], [3.8, 'puffs'], [5.2, 'whump', 0, 0.6], [5.5, 'purr']],
    say: { en: ['The princess and the hedgehog.', 'Five pillows, and still something prickles.'], pl: ['Księżniczka na jeżu.', 'Pięć poduszek, a i tak coś uwiera.'] },
    DYE: ['#ff8f9a', '#7cc4ff', '#ffd95e', '#b79cff', '#86dd97'],
    pillow(f, i, x, y, rot, thin) {
      const { g } = f,
        c = lin(this.DYE[i]),
        dark = c.map((v) => v * 0.62),
        w = 41 - (i % 2) * 2;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(1, thin || 1);
      for (const s of [-1, 1]) {
        oval(f, s * w, 0, 15, 11.4, dark);
        oval(f, s * w, -0.9, 13.6, 9.4, c);
      }
      slab(f, [-w, -5.7, w, -5.7, w, 5.7, -w, 5.7], dark);
      slab(f, [-w, -5.6, w, -5.6, w, 3.2, -w, 3.2], c);
      for (let j = 0; j < 6; j++) slab(f, [-w + 5 + j * 13.4, -5.6, -w + 10 + j * 13.4, -5.6, -w + 10 + j * 13.4, 3.2, -w + 5 + j * 13.4, 3.2], WHITE, 0.55);
      slab(f, [-w, -5.6, w, -5.6, w, -3.8, -w, -3.8], WHITE, 0.28);
      g.pop();
    },
    // where pillow `i` lies; `s` is how flat they are
    at(f, i, s) {
      const lean = 1.3 * swing(f, 2),
        breath = 1.6 * sin(f.now * 2.6);
      return [CX + lean * (i + 1) ** 2 * 0.24, 80 - breath - i * 10.2 * (s || 1), lean * (i + 1) * 0.012];
    },
    hog(f, s) {
      foot(f, CX, 113, 24);
      f.pic('hedgehog-ball', CX, 98, { sx: 1.3 * (1 - 0.03 * sin(f.now * 2.6)) * (s ? s.sx : 1), sy: 1.3 * (1 + 0.04 * sin(f.now * 2.6)) * (s ? s.sy : 1) });
    },
    mouse(f, s, n, rot, z) {
      f.pic('mouse-run-' + n, CX + s * 45, 114, { sx: -s * 1.9, sy: 1.9 * (z === undefined ? 1 : z), rot: s * (rot === undefined ? 0.5 : rot) });
    },
    // which way she lies. She turns over all the time.
    side(f) {
      const k = seg(beat(f, 4), 0.02, 0.24),
        way = turn(f, 4) & 1 ? -1 : 1;
      return [k < 1 ? -way * cos(k * PI) : way, 9 * hill(k)];
    },
    asleep(f, s) {
      const [x, y, r] = this.at(f, 4, s),
        [way, up] = this.side(f),
        { g } = f;
      g.push();
      g.move(x, y - 4 - up);
      g.turn(r);
      f.pic('cat-sleep-' + (sin(f.now * 2) > 0 ? 1 : 0), 0, 0, { sx: 1.36 * way, sy: 1.36 });
      f.pic('hat-crown', 17 * way, -15, { sx: 0.42, sy: 0.42, rot: 0.3 * way });
      g.pop();
    },
    cast(f) {
      const s = swing(f, 2);
      this.hog(f);
      for (const w of [-1, 1]) this.mouse(f, w, s * w > 0 ? floor(f.now * 12) & 3 : 0, 0.5 + 0.12 * s * w);
      for (let i = 0; i < 5; i++) this.pillow(f, i, ...this.at(f, i));
      this.asleep(f);
      zeds(f, 130, 26, 2);
    },
    oops(f, a) {
      const { g } = f,
        sit = a - 2.27,
        drop = a - 5.2,
        gone = (i) => 1.0 + (4 - i) * 0.19, // from the top
        back = (i) => 3.75 + i * 0.24,
        flat = lerp(1, 0.62, ease(seg(a, 0.35, 0.6)));
      f.room();
      if (a < 0.35) still(f, () => this.cast(f));
      else if (a > 5.2) {
        // home again, and nothing prickles
        const j = 1 - 0.3 * jelly(drop, 17, 4);
        this.hog(f, plop(drop, 0.2));
        for (const w of [-1, 1]) this.mouse(f, w, 0);
        for (let i = 0; i < 5; i++) this.pillow(f, i, ...this.at(f, i, j), 1);
        this.asleep(f, j);
        f.bits(8, drop, CX, 36, 90, (i, x, y, r) => f.pic('feather-' + (i % 2), x, y, { rot: r, sx: 1.5, sy: 1.5, a: 1 - seg(drop, 0.35, 0.65) }));
      } else {
        const up = sit > 0.05 && a > 2.9 && a < 3.7;
        if (up) {
          // good morning
          f.pic('hedgehog-walk-0', CX - 2, 113, { sx: (a < 3.3 ? -1 : 1) * 1.45, sy: 1.45 * plop(a - 2.9, 0.3).sy });
          foot(f, CX, 114, 26);
        } else this.hog(f, sit > 0 && sit < 0.6 ? plop(sit, 0.45) : plop(a < 3.7 ? a - 0.35 : a - 3.7, 0.2));
        let top = 82;
        const fly = [];
        for (let i = 0; i < 5; i++) {
          const q = (a - gone(i)) / 0.45,
            r = (a - back(i)) / 0.26,
            s = i % 2 ? 1 : -1,
            // they come down on whoever was helping
            pile = [CX + s * 53, 106 - 7 * (i < 1 ? 2 : i < 3 ? 1 : 0), s * 0.14 * ((i % 3) - 1)],
            here = this.at(f, i, flat);
          if (q <= 0) {
            this.pillow(f, i, ...here, flat);
            top = here[1] - 5;
          } else if (r >= 1) {
            this.pillow(f, i, ...this.at(f, i), plop(a - back(i) - 0.26, 0.3).sy);
          } else {
            const z = q < 1 ? q : 1 - max(0, r),
              from = q < 1 ? here : this.at(f, i);
            fly.push([i, lerp(from[0], pile[0], z), lerp(from[1], pile[1], z) - 46 * hill(z), pile[2] * z + s * TAU * z * (z < 1 ? 1 : 0)]);
          }
        }
        for (const w of [-1, 1]) {
          const flop = w > 0 ? 1.36 : 1.55;
          if (a < flop + 0.1 || a > 4.4) this.mouse(f, w, a > 0.35 && a < 1.2 ? 1 : 0, a > 1.2 && a < 4 ? 0 : 0.4, a < 4 ? 1 - 0.8 * seg(a, flop, flop + 0.1) : over(seg(a, 4.4, 4.6)));
        }
        // (they are all right)
        for (const l of fly.reverse()) this.pillow(f, ...l);
        if (a > 1.7 && a < 4.2) for (const w of [-1, 1]) f.pic('mouse-peek-' + (a > 2.9 ? 2 : 0), CX + w * 58, w < 0 ? 85 : 92, { sx: 1.5, sy: 1.5 * over(seg(a, 1.75, 1.95)) * (1 - seg(a, 4.08, 4.2)) });
        if (sit < 0) {
          // she is digging
          const w = a > 1 && a < 1.95 ? 0.12 * sin(a * 40) : 0;
          g.push();
          g.move(CX, top + 3 - 14 * hill(seg(a, 1.98, 2.27)));
          g.turn(w);
          peep(f, a < 1 ? 'cat-sit-0' : 'cat-walk-0', a < 1 ? 0 : -6, 0, { sx: 1.2 * plop(a - 0.35, 0.3).sx, sy: 1.2 * plop(a - 0.35, 0.3).sy }, a < 1 ? glance(a) : 0);
          f.pic('hat-crown', a < 1 ? 3 : 16, a < 1 ? -39 : -33, { sx: 0.5, sy: 0.5, rot: 0.15 });
          g.pop();
        } else {
          // the ceiling is a good place, nobody lives there
          const q = min(1, sit / 0.16),
            fall = seg(a, 5.0, 5.2) ** 2,
            j = 0.8 * sin(a * 70) * (a < 4.8 ? 1 : 0);
          f.pic(fall > 0 ? 'cat-meow' : 'cat-arch', CX + j, fall > 0 ? lerp(40, 38, fall) : lerp(80, 3, q), { sx: 1.3, sy: (q < 0.5 || fall > 0 ? 1 : -1) * 1.3 });
          // (the crown is down there, and she will want it back)
          const c = seg(a, 2.5, 2.9),
            c0 = 1 - ease(seg(sit, 0, 0.18)),
            u = ease(seg(a, 4.75, 5.2)),
            [w, , r] = this.at(f, 4),
            [way] = this.side(f);
          f.pic('hat-crown', lerp(CX + 30 - 14 * c0, w + 17 * way, u), lerp(lerp(30 + 21 * c0, 106, c * c), 20, u) - 16 * hill(u), { sx: lerp(0.5, 0.42, u), sy: lerp(0.5, 0.42, u), rot: lerp(c * 6, TAU + 0.3 * way + r, u) });
          if (sit < 0.5) f.bits(7, sit, CX, 84, 120, (i, x, y, r, s) => f.bit('star5', x, y, 12 * s, [1.9, 1.5, 0.4], 1 - sit * 2, { rot: r }));
        }
      }
      startle(f, a, [44, 30], [124, 30]);
      f.shout(pl() ? 'COŚ KŁUJE!' : 'IT PRICKLES!', CX, low(f), 18, a - 0.5, 0.85, { c: BLUE });
      f.shout(pl() ? 'AUUUU!' : 'YEEOUCH!', CX, 62, 28, sit, 0.8, { c: RED });
      f.shout(pl() ? 'DZIEŃ DOBRY!' : 'GOOD MORNING!', CX, 66, 15, a - 3.0, 0.75, { c: GREEN });
    }
  });

  // The nearest beach they could find.
  secret('se-fridge', {
    d: 5.6,
    left: 'lolly',
    size: 1.6,
    noise: [[0, 'honk', 1, 0.6], [0.3, 'patter'], [1.05, 'whump', 0, 0.8], [1.35, 'brr'], [2.0, 'gasp', 0, 0.8], [2.44, 'sneeze', 0], [2.74, 'fwoosh'], [3.2, 'pop', 2], [4.4, 'pop', 0], [4.5, 'giggle', 1]],
    say: { en: ['Freeze!', 'He is rather good at that.'], pl: ['Ani drgnij!', 'Akurat w tym jest niezły.'] },
    Z: 0.7,
    // All of it, open: `k` is how far.
    open(f, k) {
      const s = lerp(1, -0.33, k);
      if (k <= 0) return;
      const n = 6,
        A = lin('#f4fcff'),
        B = lin('#a9d6e6');
      slab(f, [121, 37, 158, 37, 158, 109, 121, 109], lin('#79b8a4'));
      for (let i = 0; i < n; i++) slab(f, [lerp(123.5, 139, i / n), lerp(39.5, 46, i / n), lerp(156, 141, i / n), lerp(39.5, 46, i / n), lerp(156, 141, i / n), lerp(107, 98, i / n), lerp(123.5, 139, i / n), lerp(107, 98, i / n)], mix(B, A, i / n));
      f.g.glow(139.5, 44, 26, [0.9, 1.1, 1.2], 0.5 * k * f.here);
      return s;
    },
    door(f, k) {
      const s = lerp(1, -0.33, k);
      if (s > 0 && k > 0) f.pic('day' + (f.near ? '@' : ':') + 'cello', 159 * (1 - s), 0, { sx: s, sy: 1, crop: [120.5, 36, 159, 110] });
    },
    // He lives in there. `head`: his face, or nothing at all.
    snowman(f, face, o) {
      const { g } = f,
        q = o || {},
        w = q.wave || 0;
      g.push();
      g.move(140, 107);
      g.scale(this.Z, this.Z * (q.sy || 1));
      f.pic('snowman-base', 0, 0);
      f.pic('snowman-arm-r', 13, -47, { sx: 0.6, sy: 0.9, rot: -0.7 });
      f.pic('snowman-mid', 0, -30);
      f.pic('snowman-arm-l', -13, -47, { rot: 0.5 * w });
      if (face) this.head(f, face, 0, -55, q.rot);
      f.pic('snowman-scarf', 0, -55);
      g.pop();
    },
    head(f, face, x, y, rot) {
      const { g } = f;
      g.push();
      g.move(x, y - 9);
      g.turn(rot || 0);
      g.move(0, 9);
      f.pic('snowman-head-' + face, 0, 0);
      f.pic('snowman-nose', 0, -7);
      f.pic('snowman-hat', 1, -17, { sx: 0.9, sy: 0.9 });
      g.pop();
    },
    cool(f, a) {
      if (a < 0.02) return;
      for (let i = 0; i < 6; i++) {
        const k = (f.now * 0.22 + i / 6) % 1;
        f.pic('puff-' + (i % 3), lerp(132, 24, k), 110 + 3 * sin(i * 2 + k * 5), { sx: 1.2 + 1.5 * k, sy: 0.5 + 0.5 * k, a: 0.6 * hill(k) * a, tint: [1, 1.12, 1.25] });
      }
    },
    parasol(f, k) {
      f.pic('parasol', lerp(38, 140, k), lerp(110, 92, k) - 26 * hill(k), { sx: 1.12 * (1 - 0.7 * k), sy: 1.12 * (1 - 0.4 * k), rot: -0.1 + 1.6 * k });
    },
    // on his towel, wherever that is
    sunbather(f, x, up, rot, s) {
      const { g } = f;
      g.push();
      g.move(x, 111.5 - (up || 0));
      g.turn(rot || 0);
      g.scale(s || 1, s || 1);
      f.pic('wrap-1', 0, 0, { sx: 1.35, sy: 0.55 });
      f.pic('penguin-slide', 0, -0.5, { sx: 1.2, sy: 1.2 * (1 + 0.02 * sin(f.now * 2)) });
      f.pic('shades', 17, -21, { sx: 0.72, sy: 0.72, rot: 0.1 });
      g.pop();
    },
    // `ice`: how far away her ice cream is
    bather(f, x, y, n, o) {
      const q = o || {},
        s = q.sx || 1;
      if (y > 100) foot(f, x, 113, 17);
      f.pic(n, x, y, { sx: 1.3 * s, sy: 1.3 * (q.sy || 1) });
      f.pic('cone', x + 14 * s, y - 28 - (n === 'penguin-flap-0' ? 8 : 0) - (q.ice || 0), { sx: 1.15 * s, sy: 1.15 * s, rot: 0.07 * (q.ice || 0) });
    },
    // she jumps for the ball
    hop(k) {
      return 9 * hill(seg(k, 0.8, 1)) + 4 * (hill(seg(k, 0.86, 1)) + hill(seg(k, 0, 0.14)));
    },
    // there and back in four steps
    ball(f, k) {
      const there = k < 0.5,
        q = there ? k * 2 : k * 2 - 1;
      return [there ? lerp(96, 131, q) : lerp(131, 96, q), 62 - 30 * hill(q) + (there ? 0 : 2), k * TAU];
    },
    cast(f) {
      const k = beat(f, 4),
        [x, y, r] = this.ball(f, k);
      this.open(f, 1);
      this.snowman(f, k > 0.4 && k < 0.7 ? 'happy' : k < 0.4 ? 'left' : 'smile', { wave: 0.5 + 0.5 * swing(f, 1), sy: 1 - 0.09 * exp(-abs(k - 0.5) * 24), rot: -0.24 * hill(seg(k, 0.42, 0.62)) });
      this.cool(f, 1);
      this.parasol(f, 0);
      this.sunbather(f, 40);
      this.bather(f, 90, 113 - this.hop(k), k > 0.75 || k < 0.2 ? 'penguin-flap-0' : 'penguin-walk-0', { sy: 1 + 0.01 * this.hop(k) });
      f.pic('toy-ball', x, y, { sx: 1.3, sy: 1.3, rot: r });
    },
    oops(f, a) {
      const bang = a - 1.05,
        off = a - 2.72,
        shut = over(seg(a, 0.92, 1.06)),
        in1 = seg(a, 0.42, 0.85),
        in2 = seg(a, 0.35, 0.72),
        sag = seg(a, 2.0, 2.7),
        tremble = bang > 0 && off < 0 ? 0.012 + 0.03 * sag : 0,
        k0 = beat({ now: f.hit }, 4),
        ball0 = this.ball(f, k0),
        cool = 1 - seg(a, 0.6, 1) + seg(a, 5, 5.6);
      f.room({ y: 2 * jelly(bang, 40, 7) + 3 * jelly(off, 36, 6) });
      if (off < 0) {
        const all = () => {
          this.snowman(f, a < 0.9 ? 'wide' : 'right', { rot: -0.24 * hill(seg(k0, 0.42, 0.62)) * (1 - seg(a, 0, 0.15)) });
          // (it is a big fridge)
          if (in2 > 0) this.bather(f, lerp(90, 139, in2), lerp(113, 107, in2) - 16 * hill(in2), 'penguin-walk-' + (in2 < 1 ? floor(a * 16) & 3 : 0), { sx: 1 - 0.35 * in2, sy: 1 - 0.25 * in2 });
          if (in1 > 0) this.sunbather(f, lerp(40, 138, ease(in1)), 3 * in1 + 20 * hill(in1), -0.3 * hill(in1), 1 - 0.5 * in1);
        };
        if (shut < 1) {
          this.open(f, 1);
          all();
          if (a < 0.9) this.parasol(f, 0);
          else this.parasol(f, seg(a, 0.88, 1.05));
          if (in1 <= 0) this.sunbather(f, 40);
          if (in2 <= 0) this.bather(f, 90, 113 - this.hop(k0) * (1 - seg(a, 0, 0.12)), 'penguin-flap-0');
          this.door(f, 1 - shut);
        }
        if (bang > 0) {
          // Nobody here. Only a fridge. It shivers.
          const s = 1 + 0.05 * jelly(bang, 26, 6) + 0.1 * sag * sag;
          f.pic('day' + (f.near ? '@' : ':') + 'cello', 140 - 140 * s + 0.6 * sin(a * 90) * (tremble ? 1 : 0), 110 - 110 * (1 - 0.6 * (s - 1)), { sx: s, sy: 1 - 0.6 * (s - 1), rot: 0, crop: [119, 23, 160, 110.5] });
          for (const i of [0, 1, 2]) {
            const k = (a * 0.8 + i / 3) % 1;
            f.pic('puff-' + i, lerp(122, 92, k), 108 - 6 * k, { sx: 0.6 + k, sy: 0.4 + 0.5 * k, a: 0.6 * (1 - k), tint: [1, 1.1, 1.25] });
          }
          if (a < 1.75) f.bits(5, bang * 0.8, 120, 70, 60, (i, x, y, r, z) => f.pic('flake-' + (i % 4), x, y, { rot: r, sx: 0.7 * z, sy: 0.7 * z, a: 1 - seg(bang, 0.35, 0.68) }));
        }
        this.cool(f, cool);
        const z = seg(a, 0, 0.7);
        if (z < 1) f.pic('toy-ball', ball0[0] - 40 * z, lerp(ball0[1], 104, z * z) - 14 * abs(sin(z * 7)) * z, { sx: 1.3, sy: 1.3, rot: ball0[2] - z * 5 });
        else f.pic('toy-ball', ball0[0] - 40, 104, { sx: 1.3, sy: 1.3, rot: ball0[2] - 5 });
      } else {
        if (off < 0.6) f.pic('toy-ball', ball0[0] - 40 - 330 * off, 104 - 90 * off, { sx: 1.3, sy: 1.3, rot: ball0[2] - 5 - 22 * off });
        const melt = ease(seg(a, 4.75, 5.5)),
          deep = over(seg(off, 0, 0.4)) * (1 - melt),
          fly = seg(a, 2.76, 3.25),
          back = seg(a, 4.05, 4.42),
          k1 = beat(f, 4),
          body = a > 4.42 ? (a < 5 ? 'happy' : k1 > 0.4 && k1 < 0.7 ? 'happy' : k1 < 0.4 ? 'left' : 'smile') : null;
        this.open(f, 1);
        this.snowman(f, body, { wave: a < 4.42 ? sin(a * 14) : 0.5 + 0.5 * swing(f, 1) * seg(a, 5.1, 5.5), sy: 1 - 0.12 * jelly(a - 4.42, 20, 5) - 0.09 * exp(-abs(k1 - 0.5) * 24) * seg(a, 5.1, 5.5), rot: -0.24 * hill(seg(k1, 0.42, 0.62)) * seg(a, 5.1, 5.5) });
        this.cool(f, cool);
        this.parasol(f, 1 - over(seg(a, 2.8, 3.2)));
        // everything that was in there
        if (deep > 0.02) for (let i = 0; i < 5; i++) f.pic('lump-' + (i % 3), 128 - i * 25, 114 + 2 * (i % 2), { sx: (2 + 0.5 * (i % 2)) * deep, sy: (1.25 + 0.35 * ((i + 1) % 2)) * deep, a: min(1, deep * 2) });
        const p1 = over(seg(a, 2.76, 3.2)),
          up = seg(a, 3.3, 3.55);
        // one comes to rest on his towel, and the other one on her feet
        f.pic('wrap-1', 40, 111.5, { sx: 1.35 * p1, sy: 0.55 });
        f.pic('penguin-slide', lerp(134, 40, p1), 111 - 10 * hill(p1), { sx: 1.2 * (melt > 0.5 ? 1 : -1), sy: 1.2 });
        if (melt > 0.5) f.pic('shades', 57, 90.5 - 40 * (1 - seg(melt, 0.5, 0.9) ** 2), { sx: 0.72, sy: 0.72, rot: 0.1, a: seg(melt, 0.5, 0.7) });
        if (up <= 0) f.pic('penguin-slide', lerp(136, 90, p1), 112 - 30 * hill(p1), { sx: -1.25, sy: 1.25, rot: -TAU * (1 - p1) });
        else this.bather(f, 90, 113 - 8 * hill(up) - 8 * hill(seg(a, 3.9, 4.15)) - this.hop(beat(f, 4)) * seg(a, 5.2, 5.5), (a > 3.9 && a < 4.5) || (a > 5.2 && (k1 > 0.75 || k1 < 0.2)) ? 'penguin-flap-0' : 'penguin-walk-0', { ...plop(a - 3.55, 0.2), ice: 110 * (1 - seg(a, 3.5, 3.95) ** 2) });
        // and his head
        if (!body) {
          const c = back > 0 ? [lerp(70, 140, back), lerp(100, 107 - 55 * this.Z, back) - 40 * hill(back), TAU * back] : [lerp(140, 70, fly), lerp(68, 100, fly) - 44 * hill(fly), -TAU * 2 * fly];
          f.g.push();
          f.g.move(c[0], c[1]);
          f.g.scale(this.Z * 1.15, this.Z * 1.15);
          this.head(f, a < 3.6 ? 'wide' : a < 4.05 ? 'sad' : 'happy', 0, 0, c[2]);
          f.g.pop();
        }
        if (melt > 0) {
          const q = this.ball(f, beat(f, 4));
          f.pic('toy-ball', q[0], q[1] - 70 * (1 - melt), { sx: 1.3, sy: 1.3, rot: q[2], a: min(1, melt * 2) });
        }
        if (off < 1.3) f.bits(5, off, 122, 74, 170, (i, x, y, r, s) => f.pic('flake-' + (i % 4), x - 30 * off, y, { rot: r, sx: 1.5 * s, sy: 1.5 * s }));
        cloud(f, 122, 76, off * 1.2, 1.15, [1.05, 1.12, 1.2]);
      }
      startle(f, a, [92, 36], [30, 40]);
      f.shout(pl() ? 'CHOWAĆ SIĘ!' : 'HIDE!', 62, 26, 18, a - 0.2, 0.65, { c: YELLOW });
      f.shout('BRRRR…', 70, 60, 20, a - 1.3, 0.65, { c: BLUE });
      f.shout(pl() ? 'A… A…' : 'AH… AH…', 70, 60, 20, a - 2.05, 0.62, { c: BLUE });
      f.shout(pl() ? 'A PSIK!' : 'ATCHOO!', 74, 34, 28, off, 0.8, { c: RED });
      f.shout(pl() ? 'OJ.' : 'OH DEAR.', 70, 60, 17, a - 3.45, 0.55, { c: BLUE });
      f.shout(pl() ? 'DZIĘKUJĘ!' : 'THANK YOU!', 70, 34, 17, a - 4.45, 0.75, { c: GREEN });
    }
  });

  // One has to put them somewhere for the winter.
  secret('se-nuts', {
    d: 5.8,
    left: 'squirrel-run-0',
    size: 1.3,
    noise: [[0, 'squeak', 2], [0.75, 'tick'], [1.0, 'tock'], [1.3, 'coo'], [2.0, 'bell', 51], [2.4, 'bell', 51], [2.8, 'bell', 51], [3.2, 'boom', 1], [3.3, 'crumble'], [3.6, 'giggle', 2]],
    say: { en: ['Thirteen o’clock.', 'Somebody keeps the winter in there.'], pl: ['Bije trzynasta.', 'Ktoś trzyma w zegarze zapasy na zimę.'] },
    HOLE: [129, 17],
    nut(f, x, y, s, rot) {
      const { g } = f;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(s, s);
      oval(f, 0, 1, 10, 12, lin('#d08434'));
      oval(f, 0, -3.6, 11.5, 6.4, lin('#6b3f18'));
      g.pop();
    },
    // the little door, and what one sees behind the glass; `k` full
    clock(f, k, jig) {
      const n = 11,
        [x, y] = this.HOLE;
      oval(f, x, y, 10, 11.5, INK);
      const top = lerp(92, 62, k);
      if (k > 0.05) slab(f, [117, top + 3, 140.5, top + 3, 140.5, 92.5, 117, 92.5], lin('#7a4417'));
      for (let i = 0; i < n; i++) {
        const row = floor(i / 4),
          Y = top + 3 + row * 9.6;
        if (Y < 90) this.nut(f, 120.5 + (i % 4) * 5.7 + (row % 2) * 1.6, Y - (row ? 0 : (jig || 0) * abs(sin(i * 2))), 0.78, sin(i * 5) * 1.2);
      }
    },
    // from him to her, and from her to the top
    way(k) {
      if (k < 0.5) {
        const q = k * 2;
        return [lerp(52, 88, q), lerp(76, 66, q) - 34 * hill(q), q * 5];
      }
      const q = k * 2 - 1;
      return [lerp(88, this.HOLE[0], q), lerp(66, this.HOLE[1], q) - 22 * hill(q), 5 + q * 6];
    },
    // Him and her. `m`: how much of a show they make of it.
    pair(f, m) {
      const k = beat(f, 2),
        flip = seg(k, 0, 0.42),
        r = TAU * ease(flip);
      // he stands on the sheep. It does not mind.
      f.pic('squirrel-sit', 38, 105 - m * (6 * hill(seg(k, 0.86, 1)) + 3 * exp(-k * 10)), { sx: 1.35, sy: 1.35 * (1 + 0.08 * m * hill(seg(k, 0.7, 1))) });
      foot(f, 86, 113, 20);
      f.g.push();
      f.g.move(84, 91 - 12 * m * (hill(seg(k, 0.76, 1) * 0.5) + (k < 0.42 ? hill(0.5 + flip * 0.5) : 0)));
      f.g.turn((turn(f, 2) & 1 ? -1 : 1) * m * (r > PI ? r - TAU : r));
      f.pic('squirrel-sit', 0, 22, { sx: 1.45, sy: 1.45 * (1 - 0.12 * m * hill(seg(k, 0.42, 0.76))) });
      f.g.pop();
    },
    cast(f) {
      const k = beat(f, 2),
        gulp = exp(-k * 9);
      this.clock(f, 0.86, 5 * gulp);
      this.pair(f, 1);
      for (const d of [0, 0.5]) this.nut(f, ...((l) => [l[0], l[1], 1.05, l[2]])(this.way((k * 0.5 + d) % 1)));
      const drop = seg(k, 0, 0.3);
      if (drop < 1) this.nut(f, 129, lerp(52, 64, drop * drop), 0.8, drop * 4);
      if (gulp > 0.1) f.bit('spark', 129, 16, 26 * gulp, [1.8, 1.3, 0.5], gulp, { add: 1 });
    },
    oops(f, a) {
      const k0 = beat({ now: f.hit }, 2) * 0.5,
        bong = [2.0, 2.4, 2.8],
        off = a - 3.2,
        ring = bong.reduce((s, t) => s + jelly(a - t, 40, 7), 0),
        shake = a > 1.8 && off < 0 ? 0.02 * ring + 0.012 * seg(a, 2.6, 3.2) * sin(a * 80) : 0,
        back = ease(seg(a, 4.7, 5.6)),
        { g } = f,
        full = off < 0 ? 0.86 : lerp(0, 0.86, back),
        heap = off < 0 ? 0 : over(seg(off, 0.05, 0.6)) * (1 - back);
      f.room({ y: 2.6 * jelly(off, 36, 6) });
      // The clock is not feeling well. (A second one, exactly on top of the first.)
      g.push();
      g.move(129, 108);
      g.turn(shake);
      const fat = 1 + 0.08 * seg(a, 2.7, 3.2) * (off < 0 ? 1 : 0) + 0.06 * jelly(off, 24, 6);
      g.scale(fat, 1);
      g.move(-129, -108);
      if (a > 1.8 && a < 4.4) f.pic('day' + (f.near ? '@' : ':') + 'clock', 0, 0, { crop: [110, 5, 149, 108] });
      this.clock(f, full, 6 * abs(ring));
      // cuckoo
      const cu = hill(seg(a, 1.2, 1.75));
      if (cu > 0) f.pic('squirrel-sit', 129 - 18 * cu, 40 - 7 * cu, { sx: -0.85 * cu, sy: 0.85 * cu, crop: [-20, -30, 12, -6] });
      g.pop();
      // (one of the nuts has gone past them both)
      if (off < 0) {
        const p = this.way(k0 + 0.5),
          q = seg(a, 0.1, 0.5);
        this.nut(f, p[0] - 14 * q, lerp(p[1], 111, q * q) - 9 * hill(seg(a, 0.5, 0.75)), 1.05, p[2] - 5 * q);
      }
      if (a < 0.42) {
        still(f, () => this.pair(f, 1 - ease(seg(a, 0, 0.2))));
        const p = this.way(k0),
          q = seg(a, 0.1, 0.42) ** 2;
        this.nut(f, lerp(p[0], 90, q), lerp(p[1], 66, q), 1.05, p[2]);
      } else if (off < 0) {
        // one is an ornament, and the other one is the pendulum
        const hop = seg(a, 0.45, 0.75),
          w = 0.42 * sin((a - 0.75) * 6.3);
        const q = seg(a, 0.42, 0.9);
        if (q < 1) this.nut(f, 90 + 26 * q, 66 - 26 * hill(q) + 44 * q * q, 1.05, 9 * q);
        f.pic('squirrel-sit', 38, 105, { sx: 1.35, sy: 1.35 * plop(a - 0.42, 0.1).sy });
        f.pic('hat-pot', 41, lerp(-24, 72, seg(a, 0.42, 0.66) ** 2) - 3 * hill(seg(a, 0.66, 0.8)), { sx: 0.75, sy: 0.75 });
        if (hop < 1) f.pic('squirrel-off-1', lerp(84, 126, hop), lerp(100, 76, hop) - 26 * hill(hop), { sx: 1.35, sy: 1.35, rot: -2.2 * hop });
        else {
          g.push();
          g.move(128.5, 52);
          g.turn(w + shake * 6);
          rod(f, 0, 0, 0, 14, 2, lin('#d9a43a'));
          g.turn(PI);
          f.pic('squirrel-sit', 9, -8, { sx: 1.2, sy: 1.2 });
          g.pop();
        }
        for (let i = 0; i < 3; i++) {
          // it cannot keep them down any more
          const t = a - bong[i];
          if (t > 0 && t < 0.8) this.nut(f, 129 - 90 * t, 17 + 190 * t * t - 40 * t, 1.1, t * 12);
        }
      } else {
        const l = seg(a, 4.4, 4.8),
          surf = seg(off, 0.1, 0.75),
          // they take up again when the music lets them
          k = beat(f, 2),
          wait = k > 0.42 && k < 0.76 ? 0 : (k + 0.24) % 1;
        if (off < 0.7) f.pic('hat-pot', 41 - 40 * off, 72 - 230 * off + 160 * off * off, { sx: 0.75, sy: 0.75, rot: -9 * off });
        // out they come
        for (let i = 0; i < 10 && off < 1.3; i++) {
          const t = off - f.r(i, 1) * 0.3;
          if (t > 0) this.nut(f, 128 - (70 + 110 * f.r(i, 2)) * t * (i % 5 ? 1 : -0.3), 74 - (120 + 70 * f.r(i, 3)) * t + 210 * t * t, 1.1, t * 9 + i);
        }
        if (heap > 0.03) {
          const X = 84,
            h = 42 * heap;
          for (const s of [1, 0.75, 0.5]) oval(f, X + 14 * (1 - s), 118, 172 * s, h * (2.5 - 1.3 * s), mix(lin('#5a3210'), lin('#8a4f1d'), 1 - s));
          for (let i = 0; i < 9; i++) {
            const u = (i + 0.5) / 9,
              x = X + (u - 0.5) * 150;
            if (heap > 0.12) this.nut(f, x, 116 - h * sqrt(max(0, 1 - (2 * u - 1) ** 2)) * (0.55 + 0.4 * (i % 2)) + 3, 1.35 * seg(heap, 0.12, 0.4), i * 1.9);
          }
        }
        // whee
        const tilt = 0.24 * sin(off * 9) * (1 - l);
        if (l < 1) {
          f.pic('hat-pot', lerp(128, 72, surf), lerp(66, 82, surf) - 28 * hill(surf) + 4, { sx: 1.15, sy: 0.42, rot: PI + tilt });
          f.pic('squirrel-sit', lerp(128, 70, surf), lerp(66, 79, surf) - 28 * hill(surf) - 20 * hill(l), { sx: -1.4, sy: 1.4, rot: tilt - TAU * l });
          f.pic('squirrel-off-0', lerp(38, 30, surf), lerp(105, 84, surf) - 24 * abs(sin(off * 5)), { sx: 1.3, sy: 1.3, rot: 0.3 * sin(off * 7) });
        } else {
          const run1 = seg(a, 4.8, 5.0);
          f.pic('hat-pot', 72, 86 + 26 * back, { sx: 1.15 * (1 - back), sy: 0.42 * (1 - back), rot: PI });
          if (run1 < 1) {
            f.pic('squirrel-run-' + (floor(a * 14) % 3), lerp(70, 84, run1), lerp(70, 113, run1 * run1), { sx: 1.45, sy: 1.45 });
            // (this is as high as he had jumped)
            f.pic('squirrel-sit', lerp(30, 38, run1), lerp(60, 105, run1 * run1), { sx: 1.35, sy: 1.35 });
          } else this.pair(f, a - wait > 5 ? 1 : 0);
          for (const d of [0, 0.5]) this.nut(f, ...((q) => [q[0], q[1], 1.05 * seg(a, 5.4, 5.75), q[2]])(this.way((k * 0.5 + d) % 1)));
          for (let i = 0; i < 6; i++) {
            const t = seg(a, 4.8 + i * 0.1, 5.15 + i * 0.1);
            if (t > 0 && t < 1) this.nut(f, lerp(30 + i * 16, 129, t), lerp(100, 17, t) - 26 * hill(t), 1.05, t * 9);
          }
        }
      }
      startle(f, a, [40, 50], [86, 50]);
      f.shout(pl() ? 'TIK… TAK…' : 'TICK… TOCK…', 70, 30, 15, a - 0.72, 0.6, { c: BLUE });
      f.shout(pl() ? 'KU-KU!' : 'CUCKOO!', 72, 30, 21, a - 1.3, 0.6, { c: YELLOW });
      ['11!', '12!', '13?!'].forEach((s, i) => f.shout(s, 64 + i * 8, 40, 24 + i * 5, a - bong[i], i < 2 ? 0.4 : 0.5, { c: [GREEN, BLUE, RED][i] }));
      f.shout(pl() ? 'JUHUUU!' : 'YIPPEE!', 74, 26, 25, off - 0.35, 0.85, { c: PINK });
    }
  });

  // All day long they have to hang about on a shelf.
  secret('se-tag', {
    d: 5.6,
    left: 'alarm-0',
    size: 1,
    noise: [[0, 'gasp', 0, 0.5], [0.42, 'clank', 0, 0.6], [0.75, 'tick'], [1.0, 'tick', 1], [1.25, 'tick'], [1.9, 'alarm'], [2.4, 'bikebell', 1], [2.7, 'bell', 82], [3.7, 'thud'], [4.0, 'snooze', 0]],
    say: { en: ['How time flies.', 'On foot, as it turns out.'], pl: ['Ale ten czas leci.', 'I to na piechotę.'] },
    X: [33, 84, 135],
    DYE: [[1.05, 0.9, 0.95], [0.8, 1.05, 1.25], [1.25, 1.15, 0.7]],
    Z: 1.55,
    // In one of the flats three of them are on the shelf. Not now.
    shelf(f) {
      if (f.id !== 'snorer' || (f.away !== undefined && f.now - f.away > 0.5)) return;
      const n = 'day' + (f.near ? '@' : ':') + 'snorer';
      f.pic(n, 0, 19 - 9 * 1.93, { sy: 1.93, crop: [98.5, 9, 161, 19], tint: f.tint.map((v) => v * 1.055) });
      f.pic(n, 0, 38.2 - 48 * 0.32, { sy: 0.32, crop: [98.5, 48, 161, 56] });
    },
    one(f, i, x, y, rot, o) {
      const q = o || {},
        { g } = f,
        z = this.Z;
      if (y > 60 && !q.up) foot(f, x, 113, 21 * (1 - seg(113 - y, 0, 60) * 0.6));
      g.push();
      g.move(x, y - 23);
      g.turn(rot || 0);
      g.move(0, 23);
      f.pic('alarm-' + (q.n || 0), 0, 0, { sx: z * (q.sx || 1), sy: z * (q.sy || 1), tint: dyed(f, this.DYE[i]) });
      g.pop();
    },
    // The first in the line jumps over the others, and they move up.
    place(f, i) {
      const n = turn(f, 3),
        k = beat(f, 3),
        s = nth(i - n, 3);
      if (!s) {
        const q = seg(k, 0.12, 0.66);
        return [lerp(this.X[0], this.X[2], q), 113 - 66 * hill(q), TAU * q, { n: q > 0 && q < 1 ? floor(f.now * 14) & 1 : 0, ...(q <= 0 ? { sy: 1 - 0.22 * hill(k / 0.12), sx: 1 + 0.16 * hill(k / 0.12) } : q >= 1 ? plop((k - 0.66) * 1.6, 0.26) : {}) }];
      }
      const over1 = s === 1 ? 0.3 : 0.52,
        duck = hill(seg(k, over1 - 0.16, over1 + 0.14)),
        q = ease(seg(k, 0.7, 0.96));
      return [lerp(this.X[s], this.X[s - 1], q), 113 - 7 * hill(q), -0.1 * hill(q), { sy: 1 - 0.24 * duck, sx: 1 + 0.16 * duck }];
    },
    cast(f) {
      this.shelf(f);
      const l = [0, 1, 2].map((i) => [i, this.place(f, i)]).sort((a, b) => b[1][1] - a[1][1]);
      for (const [i, p] of l) this.one(f, i, ...p);
      const q = seg(beat(f, 3), 0.66, 0.9);
      if (q > 0 && q < 1) for (const s of [-1, 1]) f.pic('puff-' + (s > 0 ? 1 : 0), this.X[2] + s * (14 + 14 * q), 110, { sx: 0.6 + 0.7 * q, sy: 0.5 + 0.5 * q, a: 0.7 * (1 - q) });
    },
    oops(f, a) {
      const old = { now: f.hit },
        // the middle one first, and then the others: it is catching
        start = [2.35, 1.9, 2.65],
        nap = a - 3.75,
        l = [];
      f.room();
      this.shelf(f);
      for (let i = 0; i < 3; i++) {
        const p = this.place(old, i),
          q = seg(a, 0.12, 0.42) ** 2,
          X = this.X[i],
          t = a - start[i],
          sleepy = [[58, 113, -0.32], [110, 113, 0.3], [84, 78, 1.35]][i];
        if (a < 0.42) l.push([i, lerp(p[0], X, q), lerp(p[1], 113, q), nth(p[2] + PI, TAU) * (1 - q) - PI * (1 - q), 0]);
        else if (t < 0) {
          // tick ... tock ... It is all he can do not to.
          const hold = seg(a, 1.1, start[i]) * (i === 1 ? 1 : 0.5),
            tick = floor((a - 0.42) * 4) % 2 ? 1 : -1;
          l.push([i, X + 1.4 * hold * sin(a * 90), 113, 0.045 * tick * (1 - hold), { ...plop(a - 0.42, 0.16), sx: 1 + 0.1 * hold }]);
        } else if (nap < 0) {
          const w = t * (5.2 + i),
            go = min(1, t * 3);
          l.push([i, lerp(X, CX + 58 * sin(w * 1.1 + i * 2), go), lerp(113, 88 - 30 * abs(sin(w * 1.7 + i)), go), 0.35 * sin(w * 9) * go + w * 1.2 * go, { n: floor(a * 22) & 1, up: 1 }]);
        } else {
          // Just five more minutes.
          const w = start[i],
            r = (3.75 - w) * (5.2 + i),
            q1 = seg(nap, 0, 0.26 + 0.07 * i) ** 1.5,
            up = ease(seg(a, 5.0, 5.55)),
            e = this.place(f, i),
            // (whoever is turning a somersault at the moment turns it from here)
            r1 = this.place({ now: f.hit + 5 }, i)[2],
            x0 = CX + 58 * sin(r * 1.1 + i * 2),
            y0 = 88 - 30 * abs(sin(r * 1.7 + i)),
            j = jelly(nap - 0.26 - 0.07 * i, 18, 5);
          l.push([i, lerp(lerp(x0, sleepy[0], q1), e[0], up), lerp(lerp(y0, sleepy[1], q1), e[1], up) - 26 * hill(up), lerp(lerp(nth(r * 1.2, TAU), sleepy[2], q1) - r1 * seg(nap, 0, 1), 0, up) + (up > 0 ? e[2] : r1 * seg(nap, 0, 1)), { sy: (1 - 0.12 * j) * (1 + 0.02 * sin(a * 3 + i)), up: i === 2 }]);
        }
      }
      for (const p of l) this.one(f, ...p);
      if (nap > 0.35 && a < 5.05) {
        // (eyes shut)
        for (const [i, x, y, rot] of l) {
          f.g.push();
          f.g.move(x, y - 23);
          f.g.turn(rot);
          for (const s of [-1, 1]) {
            oval(f, s * 5.2 + 0.5, -1, 9.6, 9.8, mix(lin('#fff3da'), this.DYE[i], 0.3));
            oval(f, s * 5.2 + 0.5, 0.8, 8, 1.6, INK);
          }
          f.g.pop();
        }
        zeds(f, 126, 52, 3);
      }
      for (let i = 0; i < 3; i++) {
        const t = a - start[i];
        if (t > 0 && nap < 0) for (let j = 0; j < 3; j++) {
          const k = (t * 2.6 + j / 3) % 1;
          f.bit('rim', l[i][1], l[i][2] - 23, 40 + 44 * k, [[2, 0.8, 0.6], [0.7, 1.3, 2], [1.9, 1.5, 0.5]][i], 0.55 * (1 - k));
        }
      }
      sweat(f, 100, 74, a - 1.1);
      sweat(f, 68, 74, a - 1.5);
      startle(f, a, [33, 40], [135, 40]);
      f.shout(pl() ? 'TIK. TAK.' : 'TICK. TOCK.', CX, 40, 17, a - 0.62, 0.95, { c: BLUE });
      f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', CX, 34, 27, a - 1.92, 0.75, { c: RED });
      f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', 60, 62, 20, a - 2.7, 0.6, { c: YELLOW });
      f.shout(pl() ? 'DRRRYŃ!' : 'DRRRING!', 112, 32, 20, a - 3.0, 0.6, { c: GREEN });
      f.shout(pl() ? '5 MINUT…' : '5 MINUTES…', 56, 40, 17, a - 4.1, 0.95, { c: PINK });
    }
  });

  // There is a film on.
  secret('se-sofa', {
    d: 5.9,
    left: 'mouse-run-0',
    noise: [[0, 'gasp'], [0.45, 'boing', 1, 0.6], [0.95, 'bark', 2, 0.7], [1.75, 'meow', 1], [2.6, 'pop', 0], [2.75, 'pop', 1], [2.9, 'pop', 2], [3.0, 'fwoosh'], [4.2, 'munch'], [5.2, 'burp']],
    say: { en: ['“Woof.”', 'Not bad, for a cat.'], pl: ['„Hau.”', 'Nieźle. Jak na kota.'] },
    piece(f, l) {
      f.pic('day' + (f.near ? '@' : ':') + f.id, 0, 0, { crop: l });
    },
    // who sits where: what, x, y, size, where the glasses go, how big those are
    ROW: [
      ['cat-sit-0', 65, 101, 1.4, 4, -29, 0.95],
      ['hedgehog-walk-0', 94, 101, 1.25, 14.5, -13.5, 0.72],
      ['owl-sit', 115, 99, 1.5, 0.6, -23.4, 0.84],
      ['reindeer-red-1', 152, 114, 1.42, 17, -54, 0.95]
    ],
    // down: 1 is behind the sofa
    row(f, i, o) {
      const q = o || {},
        [n, x, y, z, X, Y, s] = this.ROW[i],
        { g } = f;
      g.push();
      g.move(x, y + 58 * (q.down || 0) - (q.hop || 0));
      g.turn(q.rot || 0);
      // the television is on the left
      f.pic(q.n || n, 0, 0, { sx: -z * (q.sx || 1), sy: z * (q.sy || 1) });
      if (!q.bare) f.pic('shades', -X, Y - (q.late || 0), { sx: -s, sy: s });
      g.pop();
    },
    corn(f, x, y, s, rot) {
      f.pic('puff-' + (floor(abs(rot * 3)) % 3), x, y, { sx: 0.42 * s, sy: 0.42 * s, rot, tint: dyed(f, [1.12, 1.02, 0.72]) });
    },
    cast(f) {
      const s = swing(f, 2),
        light = 0.16 + 0.1 * sin(f.now * 13) * sin(f.now * 7.3);
      for (const i of [3, 2, 1, 0]) this.row(f, i, { rot: 0.16 * s, hop: 4 * abs(swing(f, 1)), sy: 1 + 0.04 * swing(f, 0.5) });
      // (their feet are in the sofa)
      this.piece(f, [47, 95, 168, 112]);
      f.g.glow(30, 87, 46, [0.5, 0.85, 1.5], light * f.here);
      this.pops(f, 0);
      f.pic('hat-bowler', 100, 111, { sx: 1.05, sy: 1.05, rot: PI });
      for (let i = 0; i < 4; i++) this.corn(f, 91 + i * 6, 107 - 2.5 * (i % 2), 1.1, i * 2);
    },
    // popcorn, one on every beat. (`spill`: how long nobody has been catching it)
    pops(f, spill) {
      for (let j = 0; j < 4; j++) {
        const k = beat({ now: f.now + (j * STEP) / 2 }, 2),
          i = nth(turn({ now: f.now + (j * STEP) / 2 }, 2) + j, 4),
          [, x, y, z, X, Y] = this.ROW[i];
        if (k < 0.8 && k * STEP * 2 < since(f, this.d)) this.corn(f, lerp(100, x - X * 0.9 - 4, k / 0.8), lerp(112, y + Y + 9 * z, k / 0.8) - 40 * hill(k / 0.8) + (spill ? 260 * spill * spill : 0), 1, k * 6 + j);
      }
    },
    oops(f, a) {
      const down = (i) => over(seg(a, 0.28 + i * 0.04, 0.52 + i * 0.04)) * (1 - over(seg(a, 2.96 + 0.05 * i, 3.24 + 0.05 * i))),
        pop = a - 2.6,
        sea = over(seg(a, 2.9, 3.5)) * (1 - ease(seg(a, 3.95, 5.1))),
        warm = seg(a, 1.9, 2.6) * (1 - seg(a, 2.7, 3.1)),
        ears = 1 - seg(a, 2.55, 2.75),
        slip = seg(a, 1.7, 1.95),
        home = ease(seg(a, 5.1, 5.9)),
        // as if nothing had happened
        sit = (i) => ({ hop: a > 3.3 ? lerp(3 * abs(sin(a * 9 + i)) * seg(a, 3.3, 3.5), 4 * abs(swing(f, 1)), home) : 0, rot: 0.16 * swing(f, 2) * home, sy: 1 + 0.04 * swing(f, 0.5) * home }),
        { g } = f;
      f.room({ y: 1.4 * jelly(pop - 0.3, 34, 5) });
      if (a < 0.28) still(f, () => this.cast(f));
      else {
        for (const i of [3, 2, 1]) this.row(f, i, { down: i === 3 ? down(i) * 0.62 : down(i), bare: i === 3 && a < 2.85 && a > 0.56, late: i !== 3 ? 0 : a > 2.8 ? 110 * (1 - seg(a, 2.85, 3.12) ** 2) : -90 * seg(a, 0.28, 0.56) ** 2, ...sit(i) });
        // Something is still sticking out.
        const lamp = over(seg(a, 0.55, 0.8)) * (1 - seg(a, 2.85, 3.05));
        if (lamp > 0) f.pic('hat-lamp', 134, lerp(-20, 44, lamp), { sx: 1.35, sy: 1.35, rot: 0.05 * sin(a * 6) });
        if (a < 2.96) this.piece(f, [47, 55.5, 168, 112]);
        if (warm > 0) f.g.glow(130, 82, 20 + 26 * warm, [2.4, 0.35, 0.15], (0.6 + 0.4 * sin(a * 20)) * warm);
        // The dog.
        const dog = seg(a, 0.35, 0.5) * ears;
        const me = sit(0);
        g.push();
        g.move(65, 101 - 5 * hill(seg(a, 0.35, 0.6)) - me.hop * seg(a, 4, 4.4));
        g.turn(me.rot);
        g.scale(1, me.sy);
        peep(f, a > 1.72 && a < 2.3 ? 'cat-meow' : 'cat-sit-0', 0, 0, { sx: (a < 2.95 ? 1 : -1) * 1.4, sy: 1.4 * plop(a - 0.5, 0.14).sy }, a > 0.5 && a < 1.7 ? glance(a - 0.2) : a > 2.3 && a < 2.9 ? 1 : undefined);
        if (a > 2.95) f.pic('shades', -4, -29 - 70 * (1 - seg(a, 2.95, 3.15) ** 2), { sx: -0.95, sy: 0.95 });
        if (dog > 0) for (const s of [-1, 1]) f.pic('toy-sock', 4 + s * 17 + (s > 0 ? 9 * slip : 0), -19 + (s > 0 ? 17 * slip ** 2 : 0) + 1.5 * sin(a * 7 + s), { sx: s * 1.35, sy: 1.75 * dog, rot: -s * 0.1 + (s > 0 ? slip * 1.3 : 0) });
        g.pop();
        // (dogs do not wear those)
        const t = a - 0.28;
        if (t < 0.9) f.pic('shades', 61 - 75 * t, 72 - 190 * t + 330 * t * t, { sx: -0.95, sy: 0.95, rot: -9 * t });
        this.piece(f, [47, 95, 168, 112]);
        if (a < 0.8) still(f, () => this.pops(f, a - 0.28));
        if (sea < 0.9) f.pic('hat-bowler', 100, 111 - 3 * abs(sin(a * 40)) * seg(a, 2.3, 2.6) * (pop < 1 ? 1 : 0), { sx: 1.05, sy: 1.05, rot: PI });
        if (pop < 0 || sea < 0.1) for (let i = 0; i < 4; i++) this.corn(f, 91 + i * 6, 107 - 2.5 * (i % 2) - 5 * warm * abs(sin(a * 30 + i)), 1.1, i * 2);
        // A nose like that is as good as a stove.
        if (pop > 0 && pop < 1.3) for (let i = 0; i < 8; i++) {
          const t = pop - i * 0.045;
          if (t > 0) this.corn(f, 100 + (f.r(i, 1) - 0.5) * 210 * t, 106 - (170 + 90 * f.r(i, 2)) * t + 260 * t * t, 1.6 + f.r(i, 3), t * 8 + i);
        }
        if (sea > 0.02) for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) {
          const w = i * 1.7 + j * 3;
          f.pic('puff-' + ((i + j) % 3), 4 + i * 30 + j * 13 + 2 * sin(a * 3 + w), 118 - 34 * sea * (1 - 0.45 * j) + 3 * sin(a * 5 + w), { sx: 1.95, sy: 1.6, rot: w, a: min(1, sea * 4), tint: dyed(f, j ? [1.14, 1.05, 0.78] : [1.02, 0.92, 0.62]) });
        }
      }
      startle(f, a, [68, 40], [128, 28]);
      f.shout(pl() ? 'HAU.' : 'WOOF.', 68, 40, 22, a - 0.95, 0.7, { c: YELLOW });
      f.shout(pl() ? 'MIAU!' : 'MEOW!', 68, 38, 19, a - 1.76, 0.6, { c: PINK });
      f.shout(pl() ? 'OJ.' : 'OOPS.', 34, 56, 16, a - 2.38, 0.4, { c: BLUE });
      f.shout(pl() ? 'PYK! PYK! PYK!' : 'POP! POP! POP!', CX, 32, 21, a - 2.85, 0.9, { c: RED });
      f.shout(pl() ? 'CHRUP CHRUP' : 'CRUNCH MUNCH', CX, 32, 18, a - 4.1, 0.95, { c: GREEN });
    }
  });

  // Synchronised swimming. It is the breathing that makes it difficult.
  secret('se-star', {
    d: 5.6,
    left: 'penguin-slide',
    size: 1,
    noise: [[0, 'gasp', 0], [0.5, 'squish'], [0.95, 'bubble', 0], [1.5, 'bubble', 1], [2.15, 'puffs'], [2.5, 'pfft'], [2.55, 'whizz'], [3.5, 'thud'], [4.0, 'bubble', 2], [4.7, 'splash', 0, 0.6]],
    say: { en: ['Only a starfish.', 'One of its arms is holding its breath.'], pl: ['To tylko rozgwiazda.', 'Jedno ramię właśnie wstrzymuje oddech.'] },
    AT: [84, 60],
    // One arm of it: a penguin with his head outside.
    arm(f, x, y, w, r, o) {
      const { g } = f,
        q = o || {},
        z = 1.04 * (q.s || 1);
      g.push();
      g.move(x, y);
      g.turn(w);
      g.move(r, 0);
      g.turn(q.rot || 0);
      f.pic('penguin-slide', 0, 12 * z, { sx: z * (q.sx || 1), sy: z * (q.sy || 1), tint: q.tint ? mix(f.tint, q.tint, q.dye) : f.tint });
      g.pop();
    },
    trail(f, x, y, n, wide) {
      for (let i = 0; i < n; i++) {
        const k = (f.now * 0.5 + i / n) % 1;
        bubble(f, x + wide * sin(i * 2.4) + 4 * sin(k * 7 + i), y - 60 * k, 3.6 * (0.6 + 0.6 * ((i * 0.37) % 1)), min(1, (1 - k) * 3));
      }
    },
    // [turned, how far out, each of them turned]
    show(f, i) {
      const k = beat(f, 16),
        w = (f.now * 0.55) % TAU,
        out1 = 28 + 4 * swing(f, 1),
        roll = seg(k, 0.5 + i * 0.045, 0.72 + i * 0.045);
      return [w + (i * TAU) / 5, out1 + 5 * hill(seg(k, 0.46, 1)), TAU * ease(roll), f.now * 0.55 + (i * TAU) / 5 + TAU * (turn(f, 16) + ease(roll))];
    },
    cast(f) {
      const [x, y] = [this.AT[0], this.AT[1] + 3 * swing(f, 3)];
      f.g.glow(x, y, 78, [0.45, 0.95, 1.1], 0.34 * f.here);
      this.trail(f, x, y, 6, 44);
      for (let i = 0; i < 5; i++) {
        const [w, r, rot] = this.show(f, i);
        this.arm(f, x, y, w, r, { rot });
      }
      // (this is what they are all holding on to)
      f.pic('toy-ball', x, y, { sx: 1.05, sy: 1.05, rot: f.now });
    },
    oops(f, a) {
      const old = { now: f.hit },
        pfff = a - 2.5,
        dizzy = a - 3.5,
        home = ease(seg(a, 4.4, 5.6)),
        sink = ease(seg(a, 0.7, 2.2)),
        hold = seg(a, 1.7, 2.5),
        { g } = f;
      f.room({ y: 2 * jelly(dizzy, 34, 6) });
      const w0 = this.show(old, 0)[0],
        // one arm straight up, as in the picture books
        w1 = w0 + (nth(-PI / 2 - w0 + PI / 5, TAU / 5) - PI / 5) * ease(seg(a, 0.2, 0.6));
      if (dizzy < 0) {
        const t = max(0, pfff),
          x = CX + (t ? 52 * sin(t * 6.4) : 0) + (a > 0.6 ? 1.4 * sin(a * 2.2) : 0),
          y = lerp(this.AT[1] + 3 * swing(old, 3), 72, sink) + (t ? 26 * sin(t * 9.5) - 8 : 0),
          spin = 17 * t + 9 * t * t,
          r = lerp(this.show(old, 0)[1], 21, over(seg(a, 0.2, 0.5))) + 5 * min(1, t * 4),
          dye = seg(a, 0.3, 0.7) * (1 - seg(t, 0, 0.3));
        if (t) for (let i = 0; i < 9; i++) {
          const q = t - i * 0.045;
          if (q > 0) bubble(f, CX + 52 * sin(q * 6.4) + 10 * sin(i * 3), y + (26 * sin(q * 9.5) - 26 * sin(t * 9.5)) + 9 * cos(i * 2), 7 - i * 0.5, 1 - i * 0.1);
        }
        for (let i = 0; i < 5; i++) {
          // one of them has not breathed in
          const me = i === 2 ? hold : 0;
          const [, , roll] = this.show(old, i);
          this.arm(f, x, y, w1 + spin + (i * TAU) / 5, r + (me ? 0.9 * sin(a * 70) : 0), { tint: me > 0.1 ? [1.9, 0.5, 0.5] : [1.95, 0.95, 0.45], dye: dye * 0.72, s: 1 + 0.3 * me * me * (t ? 0 : 1), rot: (roll > 0 ? lerp(roll, TAU, ease(seg(a, 0, 0.25))) : 0) + 0.06 * sin(a * 3 + i) * (t ? 0 : seg(a, 0, 0.3)) });
        }
        // (that is a dressing-gown, five times)
        const suit = over(seg(a, 0.35, 0.65)) * (1 - seg(t, 0, 0.16));
        if (suit > 0) for (let i = 0; i < 5; i++) {
          const w = w1 + spin + (i * TAU) / 5 + 0.05 * sin(a * 3 + i),
            [c1, s1] = [cos(w), sin(w)],
            R = r - 2;
          oval(f, x + R * c1, y + R * s1, 43 * suit, 23 * suit, lin('#d9681f'), 1, w);
          oval(f, x + R * c1 - 0.6, y + R * s1 - 0.8, 39 * suit, 19 * suit, lin('#f79a45'), 1, w);
          for (const d of [6, 14]) oval(f, x + (R + d - 6) * c1, y + (R + d - 6) * s1, 4.2, 4.2, lin('#ffd08a'), suit);
        }
        // a friendly face, or somebody might ask
        const e = over(seg(a, 0.6, 0.85)) * (1 - seg(t, 0, 0.12)),
          look = a > 1.05 ? glance(a - 0.9) : 0;
        if (e > 0) {
          g.push();
          g.move(x, y);
          g.scale(e, e);
          oval(f, 0, 1, 29, 26, lin('#f79a45'));
          for (const s of [-1, 1]) {
            oval(f, s * 5, -2.6, 9, 10 * (a % 1.1 > 1.02 ? 0.15 : 1), WHITE);
            oval(f, s * 5 + 1.6 * look, -2.4, 4.2, 5 * (a % 1.1 > 1.02 ? 0.15 : 1), BLACK);
          }
          for (let i = 0; i < 5; i++) oval(f, (i - 2) * 2.3, 6.4 - 0.55 * (i - 2) ** 2, 2.8, 2, INK);
          g.pop();
        }
        if (a < 0.6) f.pic('toy-ball', x, y - 170 * a * a, { sx: 1.05, sy: 1.05, rot: a * 9 });
      } else {
        this.trail(f, CX, 70, 5, 50);
        const t0 = 1;
        for (let i = 0; i < 5; i++) {
          const w = w1 + 26 * t0 + (i * TAU) / 5,
            q = over(min(1, dizzy / 0.5)),
            [w2, r2, , all] = this.show(f, i),
            // each of them on his back, somewhere
            X = lerp(CX + 52 * sin(6.4), 24 + i * 30, q),
            Y = lerp(72 + 26 * sin(9.5) - 8, 48 + 34 * (i % 2) + 5 * sin(a * 3 + i), q),
            ex = this.AT[0] + r2 * cos(w2),
            ey = this.AT[1] + 3 * swing(f, 3) + r2 * sin(w2),
            way = i % 2 ? 1 : -1,
            // (the shorter way round, and once they have set out they keep to it)
            m = Math.round((w + 3 + 0.54 * way - this.show({ now: f.hit + 4.4 }, i)[3]) / TAU);
          this.arm(f, lerp(X, ex, home), lerp(Y, ey, home), lerp(w + 3 * q + 0.6 * dizzy * way, all + TAU * m, home), 0);
        }
        f.birds(CX, 40, dizzy, 1);
        if (home > 0) f.pic('toy-ball', this.AT[0], lerp(-20, this.AT[1] + 3 * swing(f, 3), over(home)), { sx: 1.05, sy: 1.05, rot: f.now });
      }
      startle(f, a, [44, 30], [128, 34]);
      f.shout(pl() ? 'ROZGWIAZDA.' : 'STARFISH.', CX, 24, 18, a - 0.75, 1.0, { c: YELLOW });
      f.shout('MMMMF…', 132, 40, 15, a - 1.85, 0.6, { c: BLUE });
      f.shout('PFFFFFFF!', CX, 26, 26, pfff, 0.85, { c: RED });
      f.shout(pl() ? 'BUM!' : 'BONK!', CX, 28, 24, dizzy, 0.6, { c: YELLOW });
    }
  });

  // She blows them, they ride in them.
  secret('se-lift', {
    d: 5.6,
    left: 'mouse-run-0',
    noise: [[0, 'hic', 0], [0.4, 'gasp', 0], [0.95, 'pump', 1], [1.3, 'pump', 0], [1.7, 'lift'], [2.75, 'pop', 3], [2.85, 'slide', 1, 0.7], [3.2, 'whump', 0, 0.7], [3.3, 'boing', 1], [3.9, 'squeak', 1]],
    say: { en: ['Going up.', 'Please mind the ceiling.'], pl: ['Winda jedzie w górę.', 'Prosimy uważać na sufit.'] },
    // in the armchair, and the helmet is a size too large
    cat(f, y, o) {
      const q = o || {},
        s = 1.22 * (q.s || 1),
        { g } = f;
      g.push();
      g.move(75, 101 + y);
      f.pic(q.n || 'cat-sit-0', -3, 0, { sx: 1.42, sy: 1.42 });
      g.move(0, -31);
      g.turn(q.rot || 0);
      f.pic('hat-diver', 0, 0, { sx: s, sy: s * (q.sy || 1) });
      g.pop();
    },
    // The armchair, along its seams. (Down on the right somebody is holding on.)
    CHAIR: [
      [64, 56, 83, 56, 88, 57.6, 60, 57.6],
      [60, 57.4, 88, 57.4, 94.6, 63, 56.4, 63],
      [56.4, 62.8, 94.6, 62.8, 97, 80, 55.2, 80],
      [48.2, 84.6, 53.5, 79.6, 97, 79.6, 102.6, 84.6],
      [48, 84.4, 102.9, 84.4, 102.9, 90.5, 48, 90.5],
      [50.2, 90.3, 101.3, 90.3, 101, 106.4, 50.4, 106.4],
      [52, 106.2, 99.4, 106.2, 97.4, 110, 53.4, 110],
      [88.8, 109.6, 97, 109.6, 96, 117.6, 89.8, 117.6]
    ],
    seat(f, y) {
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      cut(f, [[48, 86, 102.9, 86, 102.9, 90.5, 48, 90.5], ...this.CHAIR.slice(5)], 0, y);
      f.g.pop();
    },
    // One mouse, all the way round: in, up, out, down again under an umbrella, and to the back of the queue.
    ride(f, i) {
      const k = beat({ now: f.now + i * STEP * 5 }, 15);
      if (k < 0.1) return { n: 0, x: lerp(150, 122, k / 0.1), y: 113, run: 1, way: -1 };
      if (k < 0.24) {
        const q = seg(k, 0.1, 0.24);
        return { n: 1, x: 118, y: lerp(113, 88, ease(q)), r: 15 * over(q), way: -1, from: q };
      }
      if (k < 0.6) {
        const q = seg(k, 0.24, 0.6);
        return { n: 2, x: 118 + 9 * sin(q * 9), y: lerp(88, 24, q), r: 15 + 0.6 * sin(f.now * 9), way: -1 };
      }
      if (k < 0.64) return { n: 3, x: 118 + 9 * sin(9), y: 24, pop: seg(k, 0.6, 0.64), way: -1 };
      const q = seg(k, 0.64, 1);
      return { n: 4, x: lerp(121.7, 150, q) + 6 * sin(q * 14) * (1 - q), y: lerp(24, 113, q), way: 1, sway: 0.25 * cos(q * 14) * (1 - q), open: over(seg(q, 0, 0.09)) * (1 - seg(q, 0.93, 1)) };
    },
    mouse(f, m) {
      const c = [m.x, m.y];
      if (m.n === 4 && m.open > 0) f.pic('parasol', c[0], c[1] - 8, { sx: 0.45 * (0.15 + 0.85 * m.open), sy: 0.45 * (1.2 - 0.2 * m.open), rot: m.sway, a: min(1, m.open * 5) });
      f.pic(m.run ? 'mouse-run-' + (floor(f.now * 12) & 3) : m.n === 2 ? 'mouse-peek-' + (1 + (turn(f, 0.5) & 1)) : 'mouse-run-0', c[0], c[1] + (m.n === 2 ? 6 : m.n === 1 ? 4 * m.from : 0), { sx: 1.35 * (m.way || 1), sy: 1.35, rot: m.sway || 0 });
      if (m.r) bubble(f, c[0], c[1] - 2 * (m.from === undefined ? 1 : m.from), m.r, 1);
      if (m.pop !== undefined) f.bit('rim', c[0], c[1], 32 + 22 * m.pop, [1.2, 1.4, 1.6], 1 - m.pop);
    },
    cast(f) {
      const l = [0, 1, 2].map((i) => this.ride(f, i)),
        blow = l.find((m) => m.n === 1),
        p = blow ? hill(blow.from) : 0;
      this.cat(f, 0, { rot: 0.05 * swing(f, 2) + 0.1 * p, s: 1 + 0.05 * p, sy: 1 - 0.05 * p });
      this.seat(f);
      fizz(f, 5, 62, 50, 16, 44, 3.4);
      for (const m of l) this.mouse(f, m);
    },
    oops(f, a) {
      const old = { now: f.hit },
        grow = ease(seg(a, 0.85, 1.65)),
        up = ease(seg(a, 1.75, 2.72)),
        pop = a - 2.75,
        fall = seg(a, 2.82, 3.2) ** 2,
        land = a - 3.2,
        y = -46 * up * (1 - fall) - 9 * hill(seg(a, 3.2, 3.5)) + (up > 0 && pop < 0 ? 2 * sin(a * 9) : 0),
        off = y < -0.5,
        end = seg(a, 4.7, 5.6),
        { g } = f;
      f.room({ y: 2.6 * jelly(land, 36, 6) });
      if (off) {
        // (what is behind an armchair: more wall, and more sand)
        piece(f, [47, 45, 104, 54], 0, 54 - 45 * 5.2, { sy: 5.2 });
        piece(f, [35, 96.5, 45.6, 114.5], 47 - 35 * 5.4, 0, { sx: 5.4 });
        piece(f, [67, 110.5, 84, 119], 20, 0);
        foot(f, 75, 110, 34 * (1 + y / 90));
        cut(f, this.CHAIR, 0, y);
      }
      if (a < 0.35) return still(f, () => this.cast(f)), startle(f, a, [50, 34], [118, 40]), f.shout(pl() ? 'HYK!' : 'HIC!', 40, 34, 20, a, 0.5, { c: PINK });
      const gasp = hill(seg(a, 0.35, 0.95));
      this.cat(f, y, { n: land > 0.1 && land < 1 ? 'cat-blink' : 'cat-sit-0', s: 1 + 0.14 * gasp - 0.05 * grow * (pop < 0 ? 1 : 0), rot: land > 0 ? PI * (1 - ease(seg(a, 4.1, 4.5))) + 0.1 * jelly(land, 18, 3) : 0.1 * sin(a * 9) * gasp, sy: 1 + 0.12 * jelly(land, 22, 5) });
      this.seat(f, y);
      if (land > 0 && land < 1) f.birds(75, 32, land, 1);
      // Everybody in.
      for (let i = 0; i < 3; i++) {
        const m = this.ride(old, i),
          q = ease(seg(a, 0.85, 1.6)),
          spot = [[42, 98], [104, 100], [96, 54]][i],
          s = pop - 0.05 * i;
        // (whoever has been up already lets go of his parasol)
        const gone = a - 0.35 - 0.1 * i;
        if (m.n === 4 && gone < 0.8) f.pic('parasol', m.x + 14 * max(0, gone), m.y - 8 - 110 * max(0, gone) ** 2 - 20 * max(0, gone), { sx: 0.45, sy: 0.45, rot: m.sway + max(0, gone), a: 1 - seg(gone, 0.5, 0.8) });
        if (pop < 0) this.mouse(f, { n: 1, x: lerp(m.x, spot[0], q), y: lerp(m.y, spot[1], q) + y * (q < 1 ? 0 : 1) - 5 * hill(q), way: i ? -1 : 1, from: 0 });
        else if (a < 4.4) this.mouse(f, { n: 4, x: spot[0] + (i ? 12 : -8) * min(1, s) + 5 * sin(a * 4 + i), y: min(113, spot[1] - 46 + 66 * max(0, s) + i * 5), way: i ? -1 : 1, sway: 0.25 * cos(a * 4 + i), open: over(seg(s, 0, 0.2)) * (1 - seg(a, 4.2, 4.4)) });
        else {
          // a little late for their turn
          const e = this.ride(f, i),
            z = ease(seg(a, 4.4, 5.6)),
            x0 = spot[0] + (i ? 12 : -8) + 5 * sin(17.6 + i);
          this.mouse(f, z < 1 ? { ...e, r: 0, pop: undefined, n: z < 0.5 ? 0 : e.n, open: e.open * seg(z, 0.5, 0.95), x: lerp(x0, e.x, z), y: lerp(113, e.y, z), run: 1 } : e);
        }
      }
      if (grow > 0 && pop < 0) {
        const r = 58 * grow + 1.6 * sin(a * 11) * grow;
        g.push();
        g.move(lerp(106, 74, grow), lerp(78, 80, grow) + y);
        g.scale(1 + 0.03 * sin(a * 8), 1 - 0.03 * sin(a * 8));
        // (the small ones are too soft for this size)
        oval(f, 0, 0, r * 2, r * 2, [0.7, 1.1, 1.4], 0.16);
        for (let i = 0; i < 36; i++) {
          const w0 = (i * TAU) / 36,
            w2 = ((i + 1) * TAU) / 36,
            v = 0.5 + 0.35 * sin(w0 * 2 + a * 3);
          f.g.line(r * cos(w0), r * sin(w0), r * cos(w2), r * sin(w2), 2.6, [1.2 + 0.4 * v, 1.4, 1.75 - 0.3 * v], 0.9);
          if (i > 19 && i < 25) f.g.line(r * 0.86 * cos(w0), r * 0.86 * sin(w0), r * 0.86 * cos(w2), r * 0.86 * sin(w2), 5, WHITE, 0.75);
        }
        g.pop();
      }
      if (pop > 0) {
        f.bits(8, pop, 74, 40, 150, (i, x, y1, r, s) => y1 - 20 * pop < 118 && bubble(f, x, y1 - 20 * pop, 7 * s, 1));
        if (pop < 0.2) f.bit('rim', 74, 36, 130 + 200 * pop, [1.3, 1.6, 1.9], 1 - pop * 5);
      }
      if (land > 0 && land < 0.6) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) f.pic('puff-' + i, 75 + s * (24 + (40 + i * 24) * land), 108 - 8 * i, { sx: 0.8 + land, sy: 0.7 + land, a: 1 - land / 0.6, tint: [1.3, 1.1, 0.8] });
      if (end > 0) fizz(f, 5, 62, 50, 16, 44, 3.4 * end);
      f.shout(pl() ? 'WINDA!' : 'GOING UP!', CX, 104, 20, a - 1.55, 0.95, { c: BLUE });
      f.shout(pl() ? 'PYK!' : 'POP!', CX, 30, 29, pop, 0.6, { c: PINK });
      f.shout(pl() ? 'PARTER.' : 'GROUND FLOOR.', CX, 26, 18, a - 3.45, 0.95, { c: GREEN });
    }
  });

  // It began with one.
  secret('se-hats', {
    d: 5.4,
    left: 'rabbit-wave',
    size: 1.2,
    noise: [[0, 'gasp', 0, 0.6], [0.8, 'patter', 0, 0.7], [1.75, 'hic', 0], [2.1, 'hic', 1], [2.45, 'pop', 1], [2.75, 'pop', 2], [3.05, 'pop', 3], [3.35, 'pop', 4], [3.7, 'boing', 1], [4.95, 'burp']],
    say: { en: ['It started with one rabbit.', 'They are good at multiplying.'], pl: ['Zaczęło się od jednego królika.', 'Króliki są dobre z mnożenia.'] },
    X: [31, 84, 137],
    Z: 1.5,
    TOP: 74,
    hat(f, i, o) {
      const q = o || {},
        x = this.X[i] + (q.x || 0),
        s = 1.32;
      foot(f, x, 113, 24);
      f.g.push();
      f.g.move(x, 113 - (q.hop || 0));
      f.g.turn(q.rot || 0);
      f.g.scale(q.sx || 1, q.sy || 1);
      oval(f, 0, this.TOP - 113, 34 * s, 7, INK);
      f.pic('hat-bowler', 0, this.TOP - 113, { sx: i === 1 ? -1.5 : 1.5, sy: 1.9, rot: PI, tint: i === 1 ? dyed(f, [2.2, 0.62, 0.5]) : f.tint });
      f.g.pop();
    },
    // `k` of the way out of hat `i`
    peeks(f, i, k, n, o) {
      const q = o || {};
      if (k <= 0) return;
      f.pic(n || 'rabbit-peek', this.X[i] + (q.x || 0), this.TOP + 34 * this.Z * 0.66 * (1 - k) + 3 - (q.hop || 0), { sx: this.Z * (q.sx || 1), sy: this.Z * (q.sy || 1), rot: q.rot || 0, crop: [-12, -40, 14, (-34 * 0.66 * (1 - k) - 3) + 2] });
    },
    // over their heads: from hat to hat
    leap(f, k, from, to, i) {
      const // (there is not much room in a hat)
        z = 0.25 + 0.75 * min(seg(k, 0, 0.13), 1 - seg(k, 0.87, 1)),
        s = this.Z * 0.92 * z,
        way = to > from ? 1 : -1;
      f.g.push();
      f.g.move(lerp(this.X[from], this.X[to], k), this.TOP + 9 * (1 - z) - 47 * hill(k));
      f.g.turn(way * TAU * k);
      f.pic(i & 1 ? 'rabbit-wave' : 'rabbit-up', 0, 21 * z, { sx: way * s, sy: s });
      f.g.pop();
    },
    // how far out whoever is at home in hat `i`
    // (just before he jumps, and just after somebody else has come in, he has other things to do)
    nosy(f, i) {
      const t = f.now / STEP;
      let free = 1;
      for (let m = floor(t) - 2; m < t + 1; m++) {
        const [from, to] = this.PLAN[nth(m, 6)];
        if (from === i) free = min(free, m > t ? (m - t) * 3 : t - m < 1.6 ? 0 : (t - m - 1.6) * 3);
        if (to === i) free = min(free, abs(t - m - 1.6) * 3);
      }
      return min(1, free) * over(min(1, 1.4 * hill(seg(beat({ now: f.now + i * STEP * 1.3 }, 4), 0.2, 0.8))));
    },
    PLAN: [[0, 1], [1, 2], [2, 0], [0, 2], [2, 1], [1, 0]],
    cast(f) {
      const n = turn(f, 1),
        k = beat(f, 1),
        quiet = since(f, this.d),
        busy = [];
      // a new one on every beat, and each is in the air for one and a half
      for (const j of [1, 0]) {
        const q = (k + j) / 1.6,
          [from, to] = this.PLAN[nth(n - j, 6)];
        // (nobody comes out of thin air)
        if (q < 1 && (k + j) * STEP < quiet) {
          this.leap(f, q, from, to, n - j);
          busy.push(from);
        }
      }
      for (let i = 0; i < 3; i++) {
        if (!busy.includes(i)) this.peeks(f, i, this.nosy(f, i) * seg(quiet, 0, 0.3), 'rabbit-peek', { rot: 0.1 * swing(f, 1) });
        const hit = this.PLAN[nth(n - 1, 6)][1] === i ? exp(-abs(k - 0.6) * 12) : 0;
        this.hat(f, i, { sy: 1 - 0.13 * hit, sx: 1 + 0.08 * hit, rot: 0.03 * swing(f, 1) * (i - 1) });
      }
    },
    oops(f, a) {
      const n = turn({ now: f.hit }, 1),
        k0 = beat({ now: f.hit }, 1),
        burst = a - 2.45,
        in1 = a - 4.35,
        tip = a > 0.75 && a < 1.65;
      f.room({ y: 1.5 * jelly(a - 3.35, 34, 5) });
      for (let i = 0; i < 3; i++) {
        // Three hats. On tiptoe.
        const step = seg(a, 0.75, 1.15) + seg(a, 1.25, 1.65),
          x = -7 * step * (1 - ease(seg(a, 1.7, 2.1))),
          hop = tip ? 6 * abs(sin(a * 15.7 + i * 0.5)) : 0,
          hic = 0.5 * jelly(a - 1.75, 26, 8) + 0.7 * jelly(a - 2.1, 26, 8);
        const ears = a > 0.42 && a < 2.45 ? over(seg(a, 0.42, 0.6)) * (1 - seg(a, 2.37, 2.45)) : 0;
        if (a < 0.3) {
          const [from, to] = this.PLAN[nth(n - i, 6)],
            q = (k0 + i) / 1.6;
          if (i < 2 && q < 1) this.leap(f, q + (1 - q) * ease(a / 0.3), from, to, n - i);
          // (whoever was only having a look)
          const out = [0, 1].some((j) => (k0 + j) / 1.6 < 1 && this.PLAN[nth(n - j, 6)][0] === i);
          if (!out) this.peeks(f, i, this.nosy({ now: f.hit }, i) * (1 - seg(a, 0, 0.16)), 'rabbit-peek', { rot: 0.1 * swing({ now: f.hit }, 1) });
        } else if (ears) f.pic('rabbit-ears', this.X[i] + x, this.TOP + 3 - hop, { sx: 2.1, sy: 2.1 * ears * (1 + 0.1 * sin(a * 9 + i)), rot: 0.08 * sin(a * 5 + i) });
        if (a > 0.95 && a < 2.4) {
          // somebody has a look
          const l = hill(seg(a, 1.15 + i * 0.12, 1.75 + i * 0.12));
          if (l > 0 && i === 1) this.peeks(f, i, 0.7 * l, 'rabbit-peek', { x, hop });
        }
        const pump = burst > 0 && in1 < 0 ? 0.13 * abs(sin(burst * 10.5 + i)) : 0,
          gulp = in1 > 0 ? 0.22 * hill(seg(in1, 0.2, 0.7)) + 0.12 * jelly(in1 - 0.7, 22, 5) : 0;
        this.hat(f, i, { x, hop, sy: 1 + 0.3 * hic + pump - gulp * 0.6, sx: 1 - 0.18 * hic - pump * 0.5 + gulp, rot: 0.05 * hic * (i - 1) + (tip ? 0.06 * sin(a * 15.7 + i) : 0) });
        // (hats do not usually have feet)
        if (tip) for (const s of [-1, 1]) oval(f, this.X[i] + x + s * 8 + 3 * sin(a * 31 + s), 113 - 2 * max(0, sin(a * 31 + s * 2)), 12, 6, lin('#f4ead9'));
      }
      if (burst > 0 && in1 < 0.6) {
        // 1, 2, 4, 8 ...
        const N = 15;
        for (let i = 0; i < N; i++) {
          const born = i < 1 ? 0 : i < 3 ? 0.3 : i < 7 ? 0.6 : 0.9,
            t = burst - born - (i % 4) * 0.03;
          if (t <= 0) continue;
          const from = this.X[i % 3],
            X = 14 + ((i * 53) % 141),
            Y = 112 - (i % 3) * 13,
            go = min(1, t / 0.62),
            // they stay for a moment, and hop
            hop = go >= 1 ? 9 * abs(sin(a * 8 + i)) : 0,
            back = ease(seg(in1, (i % 5) * 0.05, 0.38 + (i % 5) * 0.05)),
            x = lerp(lerp(from, X, go), from, back),
            y = lerp(lerp(this.TOP + 10, Y, go) - 70 * hill(go) - hop, this.TOP, back) - 26 * hill(back),
            s = 1.18 * (1 - 0.75 * back) * (0.3 + 0.7 * seg(go, 0, 0.16));
          f.pic(['rabbit-up', 'rabbit-wave'][(i + floor(a * 4)) & 1], x, y, { sx: s * (i & 1 ? -1 : 1), sy: s, rot: go < 1 ? TAU * go * (i & 1 ? 1 : -1) : back * 5 });
        }
      }
      startle(f, a, [31, 40], [137, 40]);
      f.shout(pl() ? 'KAPELUSZE.' : 'ONLY HATS.', CX, 30, 18, a - 0.55, 0.95, { c: BLUE });
      f.shout(pl() ? 'HYK!' : 'HIC!', CX, 34, 22, a - 1.76, 0.5, { c: PINK });
      ['1!', '2!', '4!', '8!'].forEach((s, i) => f.shout(s, 36 + i * 32, 28 + (i % 2) * 8, 22 + i * 3, burst - i * 0.3, 0.34, { c: [GREEN, BLUE, YELLOW, RED][i] }));
      f.shout(pl() ? 'ZA DUŻO!' : 'TOO MANY!', CX, 26, 23, a - 3.75, 0.65, { c: RED });
      f.shout(pl() ? 'BEK!' : 'BURP!', CX, 40, 21, a - 4.95, 0.45, { c: GREEN });
    }
  });

  // Eight places, and nobody has ever come.
  secret('se-dinner', {
    d: 5.8,
    left: 'hat-cake',
    size: 1,
    noise: [[0, 'clink', 0, 0.6], [0.5, 'whack', 1, 0.6], [1.75, 'hic', 0], [2.05, 'glass', 63], [2.2, 'glass', 67], [2.35, 'glass', 70], [2.55, 'hic', 1], [3.35, 'squish'], [3.9, 'giggle', 2], [4.4, 'munch']],
    say: { en: ['Dinner for eight.', 'They did come. Just not at eight.'], pl: ['Kolacja na osiem osób.', 'A jednak przyszli. Tylko nie na ósmą.'] },
    // who, x, y, size, where the party hat goes, and which way they look
    ROW: [
      ['penguin-flap-0', 25, 96, 1.36, 3.4, -40, 1],
      ['cat-sit-0', 56, 95, 1.4, 1.5, -34, 1],
      ['turon-sing-0', 90, 112, 1.12, 5, -58, -1],
      ['dach-front-0', 119, 91, 1.4, 6, -27, -1],
      ['penguin-flap-0', 146, 96, 1.36, 3.4, -40, -1]
    ],
    guest(f, i, o, look) {
      const q = o || {},
        [n, x, y, z, X, Y, way] = this.ROW[i],
        { g } = f;
      g.push();
      g.move(x, y - (q.up || 0));
      g.turn(q.rot || 0);
      g.scale(way, 1);
      const s = { sx: z * (q.sx || 1), sy: z * (q.sy || 1) };
      if (EYES[n] && look !== undefined) peep(f, n, 0, 0, s, look * way);
      else f.pic(q.n || n, 0, 0, s);
      // a paper hat. (One can also eat it.)
      if (n !== 'turon-sing-0') f.pic('cone', X * z, (Y + 1) * z * (q.sy || 1), { sx: 1.05, sy: -1.05, rot: 0.1, crop: [-6, -8, 8, 6], tint: dyed(f, [[1.6, 0.6, 0.7], [0.6, 1.1, 1.7], WHITE, [1.7, 1.4, 0.4], [0.7, 1.5, 0.7]][i]) });
      g.pop();
    },
    cake(f, x, y, o) {
      f.pic('hat-cake', x, y, { sx: 0.95, sy: 0.95, ...(o || {}) });
    },
    // how much guest `i` is looking forward to it, now that it is at `x`
    mood(f, i, x, m) {
      const near = max(0, 1 - abs(this.ROW[i][1] - x) / 24);
      return { rot: m * (0.09 * swing(f, 2) * (i % 2 ? 1 : -1) + clamp((x - this.ROW[i][1]) / 90, -0.1, 0.1)), up: m * (3 * abs(swing(f, 1)) + 5 * near), sy: 1 + 0.05 * near * m };
    },
    // It goes along the table, and everybody has a look at it.
    cast(f) {
      const k = beat(f, 16),
        p = k < 0.5 ? k * 2 : 2 - k * 2,
        x = lerp(22, 148, ease(p));
      for (let i = 0; i < 5; i++) this.guest(f, i, this.mood(f, i, x, 1));
      f.front();
      this.cake(f, x, 82 - 5 * abs(swing(f, 0.5)), { rot: 0.12 * swing(f, 1) });
    },
    // One hangs it round them, and it is art.
    frame(f, y, rot, a) {
      const { g } = f,
        l = [15, 16, 153, 107],
        w = 7;
      g.push();
      g.move(84, 60 + y);
      g.turn(rot || 0);
      g.move(-84, -60);
      const [x0, y0, x1, y1] = l;
      for (const [k, c] of [[0, '#8a5a12'], [1.4, '#f2c14a'], [w - 2.6, '#a86f1c'], [w - 1.2, '#ffe39a']]) {
        const c1 = lin(c),
          t = k === 0 ? 0 : k;
        slab(f, [x0 - w + t, y0 - w + t, x1 + w - t, y0 - w + t, x1, y0, x0, y0], c1, a);
        slab(f, [x0 - w + t, y0 - w + t, x0, y0, x0, y1, x0 - w + t, y1 + w - t], c1.map((v) => v * 0.8), a);
        slab(f, [x1 + w - t, y0 - w + t, x1, y0, x1, y1, x1 + w - t, y1 + w - t], c1.map((v) => v * 0.7), a);
        slab(f, [x0, y1, x1, y1, x1 + w - t, y1 + w - t, x0 - w + t, y1 + w - t], c1.map((v) => v * 0.6), a);
      }
      // (soft along the edges: no stairs when it hangs crooked)
      for (const [d, c] of [[w, '#7a4e10'], [0, '#e9c468']]) {
        const p = [[x0 - d, y0 - d], [x1 + d, y0 - d], [x1 + d, y1 + d], [x0 - d, y1 + d]];
        p.forEach(([x, y2], i) => g.line(x, y2, ...p[(i + 1) & 3], 1.9, dyed(f, lin(c)), a));
      }
      g.pop();
    },
    oops(f, a) {
      const old = { now: f.hit },
        k0 = beat(old, 16),
        x0 = lerp(22, 148, ease(k0 < 0.5 ? k0 * 2 : 2 - k0 * 2)),
        k1 = beat(f, 16),
        x1 = lerp(22, 148, ease(k1 < 0.5 ? k1 * 2 : 2 - k1 * 2)),
        still1 = a < 1.7,
        fall = a - 3.35,
        eat = seg(a, 4.2, 5),
        at = (i) => 1.75 + i * 0.15;
      f.room({ y: 1.6 * jelly(a - 0.5, 36, 7) + 1.6 * jelly(fall, 34, 6) });
      for (let i = 0; i < 5; i++) {
        const h = a - at(i),
          hop = h > 0 && h < 0.4 ? 13 * hill(h / 0.4) : 0,
          h2 = a - 2.55 - 0.03 * abs(i - 2),
          hop2 = h2 > 0 && h2 < 0.4 ? 18 * hill(h2 / 0.4) : 0,
          laugh = fall > 0.45 && a < 5 ? 1 : 0,
          me = i === 0 && fall > 0,
          m = a < 1 ? this.mood(old, i, x0, 1 - ease(seg(a, 0, 0.2))) : this.mood(f, i, x1, ease(seg(a, 5.2, 5.75)));
        this.guest(
          f,
          i,
          { up: m.up + hop + hop2 + (laugh && !me ? 3 * abs(sin(a * 17 + i)) : 0), rot: m.rot + (laugh && !me ? 0.09 * sin(a * 17 + i * 2) : 0), n: i === 2 && ((h > 0 && h < 0.3) || laugh) ? 'turon-sing-1' : i === 0 && h2 > 0 && h2 < 0.5 ? 'penguin-flap-1' : undefined, ...(me ? plop(fall, 0.3) : {}) },
          still1 && a > 0.5 ? glance(a - 0.4) : fall > 0 && a < 4 && !me ? (i ? -1 : 0) : undefined
        );
      }
      f.front();
      // Still life with penguins.
      if (a > 0.3) this.frame(f, a < 0.5 ? -130 * (1 - seg(a, 0.3, 0.5) ** 2) : 130 * seg(a, 3.4, 3.8) ** 2, a > 1.7 ? 0.05 * jelly(a - 1.75, 24, 4) + 0.06 * jelly(a - 2.55, 24, 4) + 0.3 * seg(a, 3.35, 3.8) : 0, 1);
      // The cake is not nailed down either.
      const up = seg(a, 2.6, 3.35);
      let c;
      if (a < 1.75) c = [x0, 82, 0];
      else if (a < 2.6) c = [lerp(x0, 100, ease(seg(a, 1.75, 2.6))), 82 - 14 * abs(sin(seg(a, 1.75, 2.6) * PI * 3)), 0.2 * sin(a * 12)];
      else if (up < 1) c = [lerp(100, 29, up), lerp(82, 45, up) - 70 * hill(up * 0.94), TAU * up];
      if (c) this.cake(f, c[0], c[1], { rot: c[2] });
      else if (eat < 1) {
        f.g.push();
        f.g.move(29, 45);
        f.g.turn(0.06 * sin(a * 7));
        this.cake(f, 0, 0, { sx: 0.95 * (1 - eat) * plop(fall, 0.5).sx, sy: 0.95 * (1 - eat) * plop(fall, 0.5).sy });
        f.g.pop();
        if (fall < 0.8) f.bits(9, fall, 29, 42, 80, (i, x, y, r, s) => f.bit('dent', x, y, 9 * s, [[1.7, 1.6, 1.5], [1.9, 0.6, 0.8]][i & 1], 1));
      }
      if (a > 5) this.cake(f, x1, 82 - 100 * (1 - over(seg(a, 5, 5.6))) - 5 * abs(swing(f, 0.5)) * seg(a, 5.5, 5.8), { rot: 0.12 * swing(f, 1) * seg(a, 5.5, 5.8) });
      startle(f, a, [25, 34], [146, 34]);
      f.shout(pl() ? 'MARTWA NATURA.' : 'STILL LIFE.', CX, 100, 17, a - 0.62, 1.0, { c: YELLOW });
      f.shout(pl() ? 'HYK!' : 'HIC!', 34, 32, 18, a - 1.75, 0.42, { c: PINK });
      f.shout(pl() ? 'HYK!' : 'HIC!', 132, 30, 22, a - 2.3, 0.4, { c: PINK });
      f.shout(pl() ? 'PLASK!' : 'SPLAT!', 60, 26, 25, fall, 0.7, { c: RED });
      f.shout(pl() ? 'SMACZNEGO!' : 'BON APPÉTIT!', CX, 100, 19, a - 4.25, 0.85, { c: GREEN });
    }
  });

  // Everything in the wardrobe, once.
  secret('se-catwalk', {
    d: 5.8,
    left: 'hat-crown',
    size: 0.9,
    noise: [[0, 'shutter'], [0.3, 'skid', 0, 0.6], [0.62, 'flash'], [1.08, 'flash', 0, 0.8], [1.6, 'meow', 2], [1.85, 'rumble', 0, 0.7], [2.72, 'bang', 0], [3.7, 'tada'], [3.9, 'flash'], [4.2, 'shutter']],
    say: { en: ['The catwalk.', 'So that is what it is for.'], pl: ['Pokaz mody.', 'Kocie ruchy ma się od urodzenia.'] },
    // Who, how many pictures, how big, and what they are wearing: [what, x, y, how big, tilted]
    MODELS: [
      ['cat-walk-', 6, 1.36, [['hat-crown', 17, -33, 0.72, 0]]],
      ['duck-walk-', 4, 1.6, [['hat-chef', 7, -25, 0.55, 0.1], ['wrap-0', 4, -13, 0.34, 0.3]]],
      ['hedgehog-walk-', 4, 1.6, [['hat-lamp', 11, -20, 0.85, 0.12]]],
      ['cat-walk-', 6, 1.36, [['wig-1', 17, -24, 0.52, 0]]],
      ['turon-walk-', 4, 1.12, [['shades', 21, -53.5, 0.75, 0.05], ['wrap-2', 10, -41, 0.7, 0.35]]],
      ['cat-walk-', 6, 1.36, [['hat-hen-0', 17, -32, 0.62, 0]]],
      ['ginger-run-', 4, 2, [['hat-bowler', 0, -20, 0.52, -0.1]]]
    ],
    carpet(f, x0, x1) {
      if (x1 - x0 < 2) return;
      const c = lin('#c81f45');
      slab(f, [x0, 104, x1, 104, x1, 118, x0, 118], c.map((v) => v * 0.8));
      slab(f, [x0, 106, x1, 106, x1, 116, x0, 116], c);
      for (const y of [105.2, 116.4]) f.g.line(x0, y, x1, y, 1.3, dyed(f, lin('#f5c64a')), f.here);
    },
    model(f, m, x, y, n, o) {
      const [name, frames, z, l] = this.MODELS[m],
        q = o || {},
        { g } = f;
      foot(f, x, 112, 22);
      g.push();
      g.move(x, y);
      g.turn(q.rot || 0);
      g.scale(z * (q.sx === undefined ? 1 : q.sx), z * (q.sy || 1));
      f.pic(name + nth(n, frames), 0, 0);
      for (const [h, X, Y, s, r] of l) f.pic(h, X, Y, { sx: s, sy: s, rot: r });
      g.pop();
    },
    // The gentlemen of the press.
    press(f, i, flash) {
      const s = i ? -1 : 1,
        x = i ? 149 : 19,
        { g } = f;
      g.push();
      g.move(x, 116 - (flash > 0 ? 3 * flash : 0));
      g.scale(s * 1.75, 1.75);
      f.pic('mouse-run-0', 0, 0);
      slab(f, [6, -13, 16, -13, 16, -5.5, 6, -5.5], [0.03, 0.03, 0.05]);
      slab(f, [8.5, -15, 12, -15, 12, -13, 8.5, -13], [0.1, 0.1, 0.14]);
      oval(f, 15.5, -9, 5, 6, [0.3, 0.32, 0.4]);
      oval(f, 16.2, -9, 3, 4, [0.05, 0.12, 0.3]);
      g.pop();
      if (flash > 0) {
        f.bit('spark', x + s * 20, 88, 64 * flash, [2.2, 2.2, 2.4], flash, { add: 1, rot: flash });
        f.g.glow(x + s * 26, 84, 74, [1.5, 1.5, 1.7], 0.3 * flash * f.here);
      }
    },
    // [where, out of the way, turning round] of the one who came `j` before this one
    walk(k, j) {
      const q = (k + j) / 1.8,
        x = q < 0.3 ? lerp(-44, CX, ease(q / 0.3) * 0.5 + over(q / 0.3) * 0.5) : q < 0.52 ? CX : lerp(CX, 216, ease(seg(q, 0.52, 0.96) * 0.5) * 2);
      return [q < 1 ? x : 999, q < 0.28 || q > 0.54, seg(q, 0.32, 0.5)];
    },
    // `late`: they are still behind the curtain
    show(f, late) {
      const n = turn(f, 4),
        k = beat(f, 4),
        quiet = since(f, this.d);
      for (const j of [1, 0]) {
        const [x, go, show] = this.walk(k, j);
        // (and whoever ought to have been long past has missed it)
        if (x < 230 && (k + j) * STEP * 4 - quiet < 1.9) this.model(f, nth(n - j, 7), lerp(x, -60, late || 0), 112 - (go ? 3 * abs(swing(f, 0.5)) : 0) - 9 * hill(show), go ? floor(f.now * 11) : 0, { sx: show > 0 && show < 1 ? cos(show * TAU) : 1, rot: go ? 0.05 * swing(f, 0.5) : 0, sy: 1 + 0.05 * hill(show) });
      }
    },
    cast(f) {
      const k = beat(f, 4);
      this.carpet(f, -4, 172);
      this.show(f);
      for (const i of [0, 1]) this.press(f, i, exp(-abs(k - (i ? 0.64 : 0.76)) * 26) + exp(-abs(k - (i ? 0.88 : 0.97)) * 26));
    },
    // A piece of carpet with somebody in it.
    roll(f, x, r, rot) {
      const { g } = f,
        c = lin('#c81f45'),
        y = 114 - r;
      foot(f, x, 114, r);
      oval(f, x, y, r * 2, r * 2, c.map((v) => v * 0.7));
      for (let i = 0; i < 3; i++) {
        oval(f, x + (i % 2 ? 0.8 : -0.8), y, r * (1.86 - i * 0.42), r * (1.86 - i * 0.42), lin('#f5c64a'));
        oval(f, x, y, r * (1.8 - i * 0.42), r * (1.8 - i * 0.42), c.map((v) => v * (1 - i * 0.16)));
      }
      g.push();
      g.move(x, y);
      g.turn(rot);
      f.pic('cat-meow', -3, 35, { sx: 1.4, sy: 1.4, crop: [-14, -36, 15, -11] });
      g.pop();
      g.push();
      g.move(x, y);
      g.turn(rot + 2.4);
      f.pic('cat-walk-0', 8, -r + 46, { sx: 1.3, sy: 1.3, crop: [-22, -36, -9, -20] });
      g.pop();
    },
    POSE: ['cat-sit-0', 'cat-up', 'cat-arch', 'cat-happy'],
    HEAD: [[2, -33], [3, -35], [17, -29], [2, -33]],
    oops(f, a) {
      const old = { now: f.hit },
        n = turn(old, 4),
        k = beat(old, 4),
        gone = max(0, a - 0.2),
        pose = floor((a - 0.6) / 0.24),
        wheel = seg(a, 1.85, 2.72),
        bang = a - 2.72,
        out1 = ease(seg(a, 3.45, 4.35)),
        { g } = f,
        flash = (l) => l.reduce((s, t) => s + (a > t ? exp(-(a - t) * 9) : 0), 0);
      f.room({ y: 2.4 * jelly(bang, 36, 6) });
      const x = lerp(20, 146, wheel ** 1.4);
      this.carpet(f, bang > 0 ? lerp(172, -4, ease(seg(a, 4.2, 4.8))) : wheel > 0 ? x : -4, 172);
      // make room, here comes somebody important
      if (a < 0.8) for (const j of [1, 0]) {
        const [x0, , show] = this.walk(k, j);
        if (x0 < 230) this.model(f, nth(n - j, 7), x0 + (x0 > CX - 1 ? 1 : -1) * 460 * gone * gone * 2, 112 - 9 * hill(show) * (1 - seg(a, 0, 0.15)), 0, { sx: show > 0 && show < 1 ? cos(show * TAU) : 1 });
      }
      if (a > 0.3 && a < 1.6) {
        const s = seg(a, 0.3, 0.58),
          p = nth(max(0, pose), 4),
          [X, Y] = this.HEAD[p],
          j = plop((a - 0.6) % 0.24, 0.16);
        foot(f, CX, 112, 24);
        g.push();
        g.move(lerp(-40, CX - (p === 2 ? 12 : 0), over(s)), 106);
        g.scale(1.5 * (max(0, pose) & 1 ? -1 : 1) * j.sx, 1.5 * j.sy);
        f.pic(this.POSE[p], 0, p === 2 ? 3 : 0);
        f.pic(HATS[nth(max(0, pose) * 2 + 1, 7)], X, Y, { sx: 0.68, sy: 0.68, rot: 0.08 });
        g.pop();
      } else if (a >= 1.6 && wheel <= 0) {
        // One should look where one is walking.
        const q = seg(a, 1.6, 1.85);
        g.push();
        g.move(lerp(CX, 24, q), 108 - 22 * hill(q));
        g.turn(-TAU * 0.8 * q);
        f.pic('cat-meow', 0, 14, { sx: 1.4, sy: 1.4 });
        g.pop();
      } else if (wheel > 0 && bang < 0) this.roll(f, x, lerp(9, 25, wheel), 14 * wheel);
      if (bang > 0) {
        if (a < 3.5) this.roll(f, 144, 25 * (1 - ease(seg(a, 3.3, 3.5))), 14 + 0.3 * jelly(bang, 20, 5));
        // and down it all comes
        for (let i = 0; i < 9; i++) {
          const t = bang - 0.05 * i,
            q = min(1, t / 0.42);
          if (t > 0 && a < 4.5) f.pic(i < 6 ? HATS[i] : 'wrap-' + (i - 6), 140 - i * 13.5, lerp(-24, 108 - 5 * (i % 3), q * q) - 7 * hill(seg(t, 0.42, 0.62)), { sx: 0.85, sy: 0.85, rot: (1 - q) * 4 + (i - 4) * 0.12, a: 1 - seg(a, 4.2, 4.5) });
        }
        if (a > 5.15) this.show(f, 1 - ease(seg(a, 5.15, 5.8)));
        if (out1 > 0 && a < 5.2) {
          // This season one wears everything.
          const X = lerp(142, 72, out1) - 150 * seg(a, 4.6, 5.2) ** 2,
            walks = out1 < 1 || a > 4.6,
            up = 5 * abs(sin(a * 9)) * (walks ? 1 : 0),
            w = 0.05 * sin(a * 9);
          foot(f, X, 113, 26);
          g.push();
          g.move(X, 111 - up);
          g.scale(-1.42, 1.42);
          f.pic('cat-walk-' + (walks ? floor(a * 12) % 6 : 0), 0, 0);
          for (let i = 0; i < 3; i++) f.pic('wrap-' + i, -9 + i * 9, -16, { sx: 0.4, sy: 1.05, rot: PI / 2 });
          f.pic('shades', 19, -21, { sx: 0.62, sy: 0.62 });
          ['hat-crown', 'hat-bowler', 'hat-chef', 'hat-cake', 'hat-hen-1'].forEach((h, i) => f.pic(h, 17 + w * i * i * 3, -32 - i * 8.6, { sx: 0.64 - 0.05 * i, sy: 0.6 - 0.05 * i, rot: w * i }));
          g.pop();
        }
      }
      this.press(f, 0, flash([0.62, 1.08, 1.56, 3.9, 4.4]));
      this.press(f, 1, flash([0.02, 0.86, 1.32, 3.72, 4.18]));
      f.shout(pl() ? 'TUTAJ!' : 'OVER HERE!', 40, 40, 15, a - 0.7, 0.7, { c: BLUE });
      f.shout(pl() ? 'UŚMIECH!' : 'SMILE!', 130, 40, 15, a - 0.95, 0.65, { c: YELLOW });
      f.shout(pl() ? 'OJ…' : 'OOPS…', CX, 36, 20, a - 1.65, 0.6, { c: PINK });
      f.shout(pl() ? 'ŁUP!' : 'CRASH!', 104, 36, 27, bang, 0.65, { c: RED });
      f.shout(pl() ? 'KRZYK MODY!' : 'SO CHIC!', 118, 30, 18, a - 3.85, 0.95, { c: PINK });
    }
  });

  // They have been standing on different shelves for years.
  secret('se-waltz', {
    d: 5.9,
    left: 'toy-drum',
    size: 1.5,
    noise: [[0, 'ratchet', 0, 0.6], [0.28, 'skip'], [0.62, 'skip'], [0.96, 'skip'], [1.3, 'skip'], [1.64, 'skip'], [1.9, 'robot', 0], [2.5, 'whizz'], [4.05, 'tada'], [4.3, 'kiss', 0, 0.7]],
    say: { en: ['The record skips.', 'They do not mind at all.'], pl: ['Płyta się zacina.', 'Im to wcale nie przeszkadza.'] },
    C: [97, 110],
    Z: 2.5,
    toy(f, who, x, y, face, o) {
      const q = o || {},
        z = this.Z * (q.s || 1);
      foot(f, x, 112, 20);
      f.pic(who ? 'toy-dancer-' + nth(q.n || 0, 4) : 'toy-robot-' + (q.n ? 1 : 0), x, y, { sx: z * face, sy: z * (q.sy || 1), rot: q.rot || 0 });
    },
    // One turn in two bars, and up on two and three. [x, y, which way they look]
    at(i, w, t, R) {
      const v = w + i * PI;
      return [this.C[0] + R * cos(v), this.C[1] + 4 * sin(v) - 6 * hill(seg(nth(t / STEP, 3) / 3, 0.25, 1)), clamp(-cos(v + (i ? 0.3 : -0.3)) * 5, -1, 1)];
    },
    pair(f, w, t, R, lean) {
      for (const i of sin(w) > 0 ? [1, 0] : [0, 1]) this.toy(f, i, ...this.at(i, w, t, R), { s: 1 + 0.06 * sin(w + i * PI), rot: (lean || 0.07) * cos(w + i * PI), n: i ? floor(t * 6) : floor(t / STEP) & 1 });
    },
    // The horn enjoys it too.
    horn(f, k, n, wild) {
      const s = 1 + 0.07 * k;
      piece(f, [18, 14, 57, 52], 38 * (1 - s), 50 * (1 - s), { sx: s, sy: s });
      for (let i = 0; i < n; i++) {
        const q = (f.now * (wild ? 1.6 : 0.5) + i / n) % 1;
        f.bit(i & 1 ? 'n1' : 'n2', 36 + 74 * q, 34 - 22 * hill(q * 0.7) + 6 * sin(q * 9 + i * 2), 13 + 5 * q, [[1.9, 0.8, 1.2], [0.7, 1.2, 1.9], [1.8, 1.4, 0.4]][i % 3], min(1, q * 8, (1 - q) * 4), { rot: 0.3 * sin(q * 7 + i) });
      }
    },
    spin: (t) => (t * TAU) / (STEP * 6),
    cast(f) {
      this.horn(f, exp(-beat(f, 1) * 5), 4);
      this.pair(f, this.spin(f.now), f.now, 21);
      const k = beat(f, 6);
      f.bit('heart', this.C[0] + 5 * sin(k * 9), 44 - 30 * k, 11 + 6 * k, [2, 0.6, 0.9], min(1, k * 6, (1 - k) * 3));
    },
    oops(f, a) {
      const w0 = this.spin(f.hit + 0.25),
        stuck = a >= 0.25 && a < 1.9,
        s = (a - 0.25) % 0.34,
        fix = seg(a, 1.9, 2.3),
        kick = a - 2.35,
        fast = a - 2.6,
        dip = ease(seg(a, 3.9, 4.15)) * (1 - ease(seg(a, 5.0, 5.85))),
        // four times round, and he ends where he has begun
        whirl = (t) => PI + 7 * t + 8.6 * t * t;
      f.room();
      if (kick > 0) {
        const j = 5 * jelly(kick, 26, 5);
        piece(f, [12, 14, 58, 108], j, -abs(j) * 0.8);
      }
      if (a < 0.25) {
        this.horn(f, 0, 4);
        this.pair(f, this.spin(f.now), f.now, 21);
      } else if (stuck) {
        // tarara- tarara- tarara-
        const jerk = s < 0.2 ? s : 0.2 - (s - 0.2) * 1.4;
        this.horn(f, s < 0.06 ? 1.6 : 0, 0);
        this.pair(f, w0 + 1.9 * jerk, f.hit + 0.25 + s, 21, s < 0.07 ? 0.21 : 0.07);
        for (let i = 0; i < 3; i++) if (s > i * 0.05) f.bit('n1', 62 + i * 12, 30 - i * 5, 15, [1.9, 0.7, 0.6], 0.9 * (1 - s / 0.34), { rot: (s < 0.12 ? 0.3 : -0.3) * (i + 1) });
      } else if (fast < 0) {
        // He knows about machines.
        const q = ease(fix),
          [r, d] = [0, 1].map((i) => this.at(i, w0 + 0.14, f.hit + 0.54, 21)),
          x = lerp(r[0], 68, q) + 5 * seg(a, 2.42, 2.6),
          lean = kick < 0 ? 0.3 * seg(a, 2.1, 2.25) - 0.75 * seg(a, 2.27, 2.35) : -0.45 * (1 - seg(a, 2.35, 2.6));
        this.horn(f, 0, 0);
        this.toy(f, 1, lerp(d[0], 121, q), lerp(d[1], 110, q), -1, { n: 0 });
        this.toy(f, 0, x, lerp(r[1], 110, q) - 7 * abs(sin(fix * 9)) * (fix < 1 ? 1 : 0), -1, { n: floor(a * 8) & 1, rot: lean });
        if (kick > 0) f.bits(6, kick, 48, 92, 110, (i, X, Y, r, z) => f.bit('star5', X, Y, 12 * z, [1.9, 1.5, 0.4], 1, { rot: r }));
      } else {
        const t = min(fast, 1.35),
          w = whirl(t),
          v = min(1, fast * 4);
        this.horn(f, a < 3.95 ? 0.6 + 0.6 * sin(a * 40) : exp(-beat(f, 1) * 5) * seg(a, 5, 5.6), a < 3.95 ? 8 : a > 5 ? 4 : 0, a < 3.95);
        if (dip < 0.02 && a < 4.2) {
          for (let i = 0; i < 6; i++) {
            const u = w * 1.4 + i;
            f.bit('rim', this.C[0], 58 + i * 9 + 3 * sin(u), 62 + 20 * sin(i + a * 9), [1.3, 1.3, 1.5], 0.24 * v);
          }
          this.pair(f, w, a * 3, lerp(24, 19, v), 0.2);
          f.bits(8, (fast * 1.3) % 0.8, this.C[0], 70, 130, (i, X, Y, r, z) => f.bit(i & 1 ? 'heart' : 'spark', X, Y, 13 * z, [2, 0.7, 1], 0.9, { rot: r, add: i & 1 ? 0 : 1 }));
        } else {
          // ... and hold it.
          const e = this.spin(f.now),
            hold = 0.05 * sin(a * 9) * dip,
            p = (i, x, y, face, rot) => {
              // (down from the one round, and up into the next)
              const q = a > 5 ? this.at(i, e, f.now, 21) : this.at(i, w, a * 3, 19);
              return [lerp(q[0], x, dip), lerp(q[1], y, dip), a > 5 && dip < 0.5 ? q[2] : face, rot * dip + (a > 5 ? 0.07 * cos(e + i * PI) * (1 - dip) : 0)];
            },
            R = p(0, 68, 110, 1, 0.22 + hold),
            D = p(1, 96, 109, -1, 0.92 + hold);
          this.toy(f, 1, D[0], D[1], D[2], { rot: D[3], n: 0 });
          this.toy(f, 0, R[0], R[1], R[2], { rot: R[3], n: 1 });
          if (dip > 0.5) f.bit('heart', 92, 42 - 4 * sin(a * 6), 26 * over(seg(a, 4.1, 4.4)), [2, 0.55, 0.85], 1, { rot: 0.1 * sin(a * 5) });
        }
      }
      for (let i = 0; i < 3; i++) f.shout(pl() ? 'TRAM-TA…' : 'OOM-PAH…', [118, 104, 126][i], [34, 26, 42][i], 14 + i, a - 0.3 - i * 0.5, 0.42, { c: [BLUE, GREEN, YELLOW][i] });
      f.shout(pl() ? 'BĘC!' : 'CLONK!', 70, 40, 23, kick, 0.5, { c: RED });
      f.shout(pl() ? 'ZA SZYBKO!' : 'TOO FAST!', 100, 24, 20, a - 2.85, 0.95, { c: YELLOW });
      f.shout(pl() ? 'OCH!' : 'OH!', 130, 34, 21, a - 4.2, 0.7, { c: PINK });
    }
  });

  // One of them had only wanted to play with the ball.
  secret('se-wool', {
    d: 5.6,
    left: 'yarn',
    size: 1.6,
    noise: [[0, 'gasp', 0, 0.6], [0.5, 'pop', 0], [1.5, 'twang', 51], [1.6, 'whizz'], [2.6, 'whizz', 0, 0.8], [3.1, 'meow', 1, 0.7], [3.4, 'meow', 2, 0.7], [4.0, 'whack', 0], [4.3, 'puffs'], [4.75, 'boing', 1]],
    say: { en: ['Fifteen metres of wool.', 'There are two cats in there somewhere.'], pl: ['Piętnaście metrów wełny.', 'Gdzieś tam są dwa koty.'] },
    X: [44, 122],
    COAT: [null, [0.56, 0.64, 1.3]],
    // A cat in a sack of scarves. `n`: how many rings are left.
    sack(f, i, x, y, o, look) {
      const q = o || {},
        { g } = f,
        n = q.n === undefined ? 5 : q.n,
        s = q.sx === undefined ? 1 : q.sx,
        tint = this.COAT[i] ? dyed(f, this.COAT[i]) : f.tint;
      foot(f, x, 113, 23);
      g.push();
      g.move(x, y);
      g.turn(q.rot || 0);
      g.scale(s * (i ? -1 : 1), q.sy || 1);
      if (n < 5) f.pic('cat-sit-0', -3, 0, { sx: 1.42, sy: 1.42, tint });
      for (let j = 0; j < min(5, Math.ceil(n)); j++) f.pic('wrap-' + ((j + i) % 3), 0, -5.5 - j * 7.4, { sx: 0.86 - 0.05 * abs(j - 1), sy: 0.86, rot: 0.06 * sin(j * 3 + i), a: j < floor(n) ? 1 : n % 1 });
      if (n > 2.5) peep(f, q.n1 || 'cat-sit-0', -3, 2, { sx: 1.42, sy: 1.42, crop: [-20, -40, 20, -14.5], tint }, look);
      g.pop();
    },
    wool: lin('#e8452f'),
    ball(f, k) {
      const there = k < 0.5,
        q = (k % 0.5) * 2;
      return [lerp(there ? 48 : 118, there ? 118 : 48, q), 45 - 33 * hill(q), k * TAU * 2];
    },
    // They jump when it comes. [how high, how tall, how crooked]
    hop(f, i) {
      const t = ((beat(f, 4) + (i ? 0.62 : 0.12)) % 1) / 0.24,
        up = t < 1 ? hill(t) : 0;
      return [13 * up + (t < 1 ? 0 : 5 * abs(swing(f, 1)) * min(1, (t - 1) * 3, (1 / 0.24 - t) * 3)), 1 + 0.07 * up - (t > 1 && t < 1.8 ? 0.09 * hill((t - 1) / 0.8) : 0), 0.08 * swing(f, 2) * (i ? -1 : 1)];
    },
    cast(f) {
      const [x, y, r] = this.ball(f, beat(f, 4));
      thread(f, x, y, 136, 104, 30, this.wool, 1.7);
      for (const i of [0, 1]) {
        const [up, sy, rot] = this.hop(f, i);
        this.sack(f, i, this.X[i], 113 - up, { sy, rot, n1: up > 5 ? 'cat-happy' : 'cat-sit-0' });
      }
      f.pic('yarn', x, y, { sx: 1.25, sy: 1.25, rot: r });
    },
    oops(f, a) {
      const old = { now: f.hit },
        [bx, by, br] = this.ball(old, beat(old, 4)),
        pull = seg(a, 1.5, 3),
        w = 26 * pull * pull,
        free = a - 3,
        bump = a - 4,
        puff = a - 4.25;
      f.room({ x: 1.5 * jelly(bump, 40, 7) });
      const heap = over(seg(a, 1.7, 3.1)) * (1 - seg(a, 4.3, 4.5));
      if (puff > 0.35) this.cast(f);
      else {
        // what they were wearing
        if (heap > 0) for (let i = 0; i < 12; i++) {
          const c = [lin('#e8452f'), lin('#f5b62e'), lin('#1f9d8f')][i % 3];
          QH.bits.draw(f.g, 'rim', CX + (i - 5.5) * 9 + 5 * sin(i * 4), 106 - 9 * ((i * 0.37) % 1) * heap, (26 + 9 * sin(i * 5)) * heap, 20 * heap, dyed(f, c), 0.95 * f.here, { rot: i });
        }
        for (const i of [0, 1]) {
          const X = this.X[i],
            s = i ? -1 : 1;
          if (free < 0) {
            const n = 5 * (1 - seg(a, 1.7, 2.95)),
              turning = pull > 0,
              was = 1 - ease(seg(a, 0, 0.18)),
              [up, , tilt] = this.hop(old, i);
            if (turning) thread(f, X + 12 * sin(w + i), 100 - n * 7, CX, 104, -6 - 20 * hill(pull), [lin('#e8452f'), lin('#1f9d8f')][i], 2);
            this.sack(f, i, X + (a > 1.15 && !turning ? 1.4 * sin(a * 60) : 0), 113 - (turning ? 5 * abs(sin(w)) : up * was), { n: turning ? n : 5, sx: turning ? cos(w * s) : 1, sy: a < 0.5 ? 1 : 1 - 0.1 * jelly(a - 0.5, 24, 6) * (i ? 1 : 0), rot: turning ? 0.09 * sin(w * 0.7) : tilt * was }, a > 0.35 && !turning ? glance(a) : undefined);
            if (turning && n % 1 < 0.5) f.pic('wrap-' + ((floor(n) + i) % 3), X + s * 60 * (1 - (n % 1) * 2) * 0.6, 84 - n * 6 - 16 * hill(1 - (n % 1) * 2), { sx: 0.86, sy: 0.7, rot: s * 3 * (1 - (n % 1) * 2), a: (n % 1) * 2 });
          } else {
            // The floor is still turning.
            const q = seg(a, 3.55, 4),
              x = lerp(X + 9 * sin(a * 5 + i * 2), CX - s * 22, q * q),
              back = bump > 0 ? -s * 20 * over(min(1, bump * 5)) : 0,
              { g } = f,
              tint = this.COAT[i] ? dyed(f, this.COAT[i]) : f.tint;
            foot(f, x + back, 113, 24);
            g.push();
            g.move(x + back, 112);
            g.turn(bump > 0 ? -s * 0.5 * over(min(1, bump * 5)) : 0.22 * sin(a * 6 + i * 2));
            peep(f, bump > 0 ? 'cat-sit-0' : 'cat-walk-0', 0, 0, { sx: s * 1.38, sy: 1.38, tint }, sin(a * 11 + i * 3));
            g.pop();
            f.birds(x + back + s * 20 * (bump > 0 ? 0.3 : 1), 58, free + i * 0.3, 2);
          }
        }
        const drop = seg(a, 0.1, 0.5),
          roll = seg(a, 0.5, 1.4);
        if (a < 1.5) thread(f, lerp(bx, CX, roll), lerp(by, roll > 0 ? 106 : 44, drop * drop), 136, 104, 30 * (1 - pull) * (1 - seg(a, 1.0, 1.5)), this.wool, 1.7);
        f.pic('yarn', lerp(lerp(bx, 118, drop), CX, roll), lerp(lerp(by, 38, drop * drop), 104, roll * roll) - 12 * hill(roll) * (roll < 1 ? 1 : 0), { sx: 1.25, sy: 1.25, rot: br - 6 * roll + w });
      }
      cloud(f, CX, 84, puff * 1.2, 1.4, [1.1, 1.05, 1.1]);
      startle(f, a, [44, 26], [122, 26]);
      f.shout(pl() ? 'SZALIKI.' : 'TWO SCARVES.', CX, 28, 18, a - 0.65, 0.85, { c: BLUE });
      f.shout(pl() ? 'ZIUUUU!' : 'WHEEEE!', CX, 26, 24, a - 1.75, 0.95, { c: YELLOW });
      f.shout(pl() ? 'BĘC!' : 'BONK!', CX, 34, 24, bump, 0.5, { c: RED });
    }
  });

  // Birthdays are always sooner than one thinks.
  secret('se-monster', {
    d: 5.8,
    solid: 1,
    left: 'yarn',
    size: 1.6,
    noise: [[0, 'growl', 1, 0.6], [0.6, 'gulp'], [1.0, 'chirp', 0, 0.6], [1.15, 'yip', 1, 0.8], [1.95, 'hum2', 3, 0.6], [2.75, 'hic', 1], [3.1, 'burp'], [3.3, 'whizz', 0, 0.7], [3.85, 'squish'], [4.0, 'giggle', 2]],
    say: { en: ['Four sleeves.', 'It is a surprise. Not a word to the dachshund.'], pl: ['Cztery rękawy.', 'To niespodzianka. Ani słowa jamnikowi.'] },
    FUR: lin('#6a45c9'),
    // The face is a picture. What is under it has been made out of the left cheek, many times over.
    fur(f, l) {
      const p = f.art.patch('cellar-peek');
      if (!p) return;
      const [r, u, b] = f.tint,
        U = (x) => p.u0 + ((p.u1 - p.u0) * (x - p.x0)) / (p.x1 - p.x0),
        V = (y) => p.v0 + ((p.v1 - p.v0) * (y - p.y0)) / (p.y1 - p.y0),
        cols = 6;
      for (let i = 0; i < l.length - 1; i++) {
        const [y0, w0] = l[i],
          [y1, w1] = l[i + 1],
          [v0, v1] = i & 1 ? [V(16.4), V(8)] : [V(8), V(16.4)];
        for (let j = 0; j < cols; j++) {
          const k0 = (j / cols) * 2 - 1,
            k1 = ((j + 1) / cols) * 2 - 1,
            [u0, u1] = j & 1 ? [U(8), U(1)] : [U(1), U(8)],
            d = (1 - 0.34 * abs((k0 + k1) / 2) ** 3) * (1 - 0.2 * (i / l.length));
          f.g.face(p.t, w0 * k0, y0, u0, v0, w0 * k1, y0, u1, v0, w1 * k1, y1, u1, v1, w1 * k0, y1, u0, v1, r * d, u * d, b * d, f.here, 0, 0);
        }
      }
    },
    BODY: [[-60, 40], [-42, 52], [-22, 59], [-4, 57], [3, 50]],
    beast(f, face, o) {
      const q = o || {},
        { g } = f,
        s = 2.75;
      g.push();
      g.move(CX, 113);
      g.turn(q.rot || 0);
      g.scale(q.sx || 1, q.sy || 1);
      foot(f, 0, 1, 62);
      for (const w of [-1, 1]) oval(f, w * 47, -24, 30, 56, this.FUR.map((v) => v * 0.7), 1, w * -0.12);
      this.fur(f, this.BODY);
      soft(f, 0, -20, 74, 44, [0.75, 0.55, 1.5], 0.3);
      g.move(0, -95 + (q.sink || 0));
      f.pic('cellar-' + face, -17 * s, 0, { sx: s, sy: s });
      g.pop();
    },
    paw(f, x, y, s, rot) {
      f.pic('cellar-fingers', x - 4.4 * s, y - 12.5 * s, { sx: s, sy: s, rot: rot || 0, crop: [0, 7, 9, 18] });
    },
    DYE: ['#e8452f', '#f7c23c', '#1f9d8f', '#f4ead9'],
    // Two for the front, two for the back. (x, y) is the middle of the collar.
    jumper(f, x, y, k, o) {
      const q = o || {},
        { g } = f,
        n = 5,
        w = 33;
      if (k <= 0.02) return;
      g.push();
      g.move(x, y);
      g.turn(q.rot || 0);
      g.scale((q.sx || 1) * (0.3 + 0.7 * k), (q.sy || 1) * k);
      const sleeves = [[-1, 9, 0.62], [1, 9, 0.62], [-1, 31, 0.95], [1, 31, 0.95]];
      for (const [s, Y, r] of sleeves) {
        const t = r + 0.16 * sin(f.now * 5 + Y + s) + (q.arms || 0);
        for (let j = 3; j >= 0; j--) {
          const d = 8 * j,
            c = lin(this.DYE[(j + 1) % 4]);
          rod(f, s * (w - 3 + d * cos(t)), Y + d * sin(t), s * (w - 3 + (d + 8.6) * cos(t)), Y + (d + 8.6) * sin(t), 13.5 - j * 0.7, c);
        }
      }
      for (let j = 0; j < n; j++) {
        const c = lin(this.DYE[j % 4]),
          Y = j * 8.6;
        slab(f, [-w, Y, w, Y, w, Y + 8.9, -w, Y + 8.9], c);
        slab(f, [-w, Y + 6.6, w, Y + 6.6, w, Y + 8.9, -w, Y + 8.9], c.map((v) => v * 0.7));
        for (let i = 0; i < 8; i++) f.g.line(-w + 4 + i * 8.3, Y + 1.5, -w + 7 + i * 8.3, Y + 6, 1.5, dyed(f, c.map((v) => v * 1.5 + 0.05)), 0.6 * f.here);
      }
      oval(f, 0, 0, 34, 9, lin('#8f1f14'));
      oval(f, 0, 1.6, 27, 5, lin('#3a0c08'));
      g.pop();
    },
    needles(f, k, low1) {
      const c = lin('#ffd98a');
      for (const s of [-1, 1]) {
        const x = CX + s * (39 - 3 * k),
          y = 66 + s * 3 * k + (low1 || 0);
        rod(f, x + s * 10, y - 7, CX - s * 9, y - 5 + s * 2 * k, 2.6, c);
        oval(f, x + s * 10, y - 7, 6, 6, lin('#e8452f'));
        this.paw(f, x, y + 4, 2.1, s * 0.3);
      }
    },
    cast(f) {
      const s = swing(f, 0.5),
        [x, y] = [138, 97 - 3 * abs(swing(f, 1))];
      this.beast(f, turn(f, 4) & 1 ? 'sing' : 'grin', { rot: 0.035 * swing(f, 2), sy: 1 + 0.02 * swing(f, 1) });
      this.jumper(f, CX, 64, 1, { rot: 0.03 * swing(f, 2) });
      this.needles(f, s);
      thread(f, CX + 30, 66, x, y, 26, lin('#e8452f'), 1.8);
      f.pic('yarn', x, y, { sx: 1.3, sy: 1.3, rot: f.now * 2 });
    },
    // the one it is for
    dog(f, x, hop, o) {
      const q = o || {},
        z = 1.05,
        n = floor(f.now * 11) & 3,
        y = 114 - hop;
      foot(f, x - 28, 114, 46);
      f.pic('dach-back-' + n, x - 63 * z, y, { sx: z, sy: z });
      f.pic('dach-mid', x - 51 * z, y, { sx: z, sy: z });
      f.pic(q.bark ? 'dach-bark' : 'dach-front-' + n, x, y, { sx: z, sy: z, rot: q.nod || 0 });
    },
    oops(f, a) {
      const eat = seg(a, 0.4, 0.95),
        full = seg(a, 0.6, 0.95) * (1 - seg(a, 3.05, 3.3)),
        walk = seg(a, 1.0, 2.75),
        out1 = a - 3.1,
        fly = seg(a, 3.1, 3.85),
        on = a - 3.85,
        home = ease(seg(a, 5.05, 5.7)),
        hic = jelly(a - 2.75, 24, 6),
        chew = full > 0 && a < 1.0 ? 0.06 * sin(a * 40) : 0;
      f.room();
      if (a < 0.3) return still(f, () => this.cast(f)), startle(f, a, [40, 26], [130, 26]);
      // (the wool goes and hides by itself)
      const away = a - 0.3;
      if (away < 0.8) f.pic('yarn', 138 + 70 * away * away + 12 * away, min(107, 96 + 90 * away * away), { sx: 1.3, sy: 1.3, rot: f.hit * 2 + 9 * away });
      const face = a < 1 ? 'paw' : a < 2.7 ? 'peek' : out1 < 0 ? 'paw' : on < 0 ? 'peek' : on < 1.1 ? 'grin' : 'sing';
      this.beast(f, face, { sx: 1 + 0.12 * full + chew + 0.05 * hic, sy: 1 - 0.05 * full - chew * 0.5 - 0.07 * hic + 0.06 * jelly(out1, 22, 5), rot: on > 0.2 ? 0.05 * sin(a * 7) * (1 - home) : 0, sink: 4 * hill(on * 3) });
      // cheeks
      if (full > 0) for (const s of [-1, 1]) {
        oval(f, CX + s * 33, 53, 25 * full, 21 * full, this.FUR.map((v) => v * 1.25));
        oval(f, CX + s * 34, 53, 13 * full, 9 * full, [1.0, 0.28, 0.5], 0.5);
      }
      if (eat < 1) {
        this.jumper(f, CX, lerp(64, 50, eat), 1 - eat * 0.98, { arms: -1.2 * eat });
        for (const s of [-1, 1]) this.paw(f, CX + s * 34 * (1 - 0.5 * eat), 66 - 8 * eat, 2.1, s * 0.3);
      } else if (out1 < 0) {
        // One bit does not want to go in.
        if (a < 2.7) for (const s of [-1, 1]) this.paw(f, CX + s * lerp(17, 24, over(seg(a, 0.95, 1.15))), lerp(58, 84, over(seg(a, 0.95, 1.15))), 2.1 * (1 - seg(a, 2.55, 2.7)), s * 0.2);
        if (a > 1.0 && a < 3) thread(f, CX + 9, 58, CX + 17 + 2 * sin(a * 5), 72, 4, lin('#e8452f'), 2);
        if (a > 1.95 && a < 2.7) for (let i = 0; i < 2; i++) {
          const k = (a * 1.4 + i / 2) % 1;
          f.bit(i ? 'n1' : 'n2', 128 + 10 * k, 40 - 20 * k, 14, [0.7, 1.2, 1.9], hill(k), { rot: 0.2 });
        }
      } else {
        const x = CX + 34 * hill(fly),
          y = on < 0 ? lerp(56, 15, fly) - 50 * hill(fly) : 15;
        // (and then it is taken off again, there is still a little to do)
        const was = 1 - home;
        this.jumper(f, x, lerp(y, 64, home), on < 0 ? lerp(0.3, 0.74, fly) : lerp(0.74, 1, home), { rot: on < 0 ? TAU * fly : 0.05 * sin(a * 7) * was + 0.03 * swing(f, 2) * home, arms: on < 0 ? 0.5 * sin(a * 20) : (0.35 + 0.24 * sin(a * 7)) * was, sy: on > 0 ? lerp(0.5 * plop(on, 0.3).sy, 1, home) : 1, sx: lerp(1.12, 1, home) });
        if (home > 0) this.needles(f, swing(f, 0.5) * home, 52 * (1 - ease(seg(a, 5.05, 5.5))));
      }
      if (home > 0.4) f.pic('yarn', 138, 97 - 3 * abs(swing(f, 1)), { sx: 1.3 * seg(home, 0.4, 1), sy: 1.3 * seg(home, 0.4, 1), rot: f.now * 2 });
      if (walk > 0 && walk < 1) {
        // Good morning. Is anything the matter?
        const x = walk < 0.45 ? lerp(-34, 92, ease(walk / 0.45)) : walk < 0.66 ? 92 : lerp(92, 262, ease(seg(walk, 0.66, 1) * 0.5) * 2);
        this.dog(f, x, 0, { nod: walk > 0.45 && walk < 0.66 ? -0.24 : 0, bark: a > 1.75 && a < 2.05 });
        if (walk > 0.45 && walk < 0.7) f.bit('ask', x + 24, 66, 20, [1.9, 1.5, 0.5], 1, { rot: 0.12 * sin(a * 8) });
      }
      f.shout(pl() ? 'GLUP!' : 'GULP!', 128, 28, 20, a - 0.62, 0.45, { c: YELLOW });
      f.shout(pl() ? 'NIC, NIC.' : 'NOTHING.', 130, 28, 16, a - 1.5, 0.75, { c: BLUE });
      f.shout(pl() ? 'HYK!' : 'HIC!', 38, 30, 20, a - 2.75, 0.4, { c: PINK });
      f.shout(pl() ? 'PTFUU!' : 'PTOO!', 38, 34, 24, out1, 0.6, { c: RED });
      f.shout(pl() ? 'PASUJE!' : 'IT FITS!', CX, 100, 21, on - 0.1, 0.95, { c: GREEN });
    }
  });

  // Outside it was too cold for it.
  secret('se-rain', {
    d: 5.6,
    left: 'duckling-walk-0',
    size: 1.6,
    noise: [[0, 'drip', 75], [0.3, 'drip', 72], [0.6, 'drip', 70], [1.2, 'creak', 2], [1.55, 'quack', 0, 0.6], [2.0, 'splash'], [2.9, 'glub'], [3.3, 'quack'], [3.9, 'spit'], [4.4, 'giggle', 1]],
    say: { en: ['Dancing in the rain.', 'Indoors. Outside it was too cold.'], pl: ['Deszczowa piosenka.', 'W domu. Na dworze za zimno.'] },
    drops(f, n, x, y) {
      for (let i = 0; i < n; i++) {
        const k = (f.now * 1.5 + i * 0.37) % 1,
          X = 14 + ((i * 47 + floor(f.now * 1.5 + i * 0.37) * 29) % 142),
          // the umbrella keeps some of them
          end = abs(X - x) < 25 ? y : 113;
        if (k < 0.72) f.bit('tail', X, lerp(12, end, k / 0.72), 9, [0.7, 1.15, 1.6], 0.9);
        else f.bit('rim', X, end, 18 * (k - 0.6), [1, 1.4, 1.8], 1 - (k - 0.72) / 0.28);
      }
    },
    // step, step, step, hop. And back again.
    step(f) {
      const k = beat(f, 16),
        there = k < 0.5,
        q = (k % 0.5) * 2,
        hop = hill(seg(q, 0.78, 0.98));
      return { x: lerp(there ? 52 : 118, there ? 118 : 52, ease(min(1, q / 0.8))), way: there ? 1 : -1, hop, go: q < 0.78, q };
    },
    singer(f, x, y, way, n, rot, o) {
      const { g } = f,
        q = o || {};
      foot(f, x, 113, 20);
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(way, 1);
      if (!q.bare) f.pic('parasol', 12 + 90 * (q.away || 0), -26 - 70 * (q.away || 0), { sx: 0.92 * (q.spin || 1), sy: 0.92, rot: (q.tilt || 0) + 3 * (q.away || 0) });
      f.pic(n, 0, 0, { sx: 1.42 * (q.sx || 1), sy: 1.42 * (q.sy || 1), tint: q.tint || f.tint });
      g.pop();
    },
    // Duckling `i` is always a little late, and when he turns round it has to run. [x, y, which way]
    tail(f, i) {
      const l = this.step({ now: f.now - 0.42 - i * 0.24 }),
        round = seg(l.q, 0, 0.17);
      return [l.x - l.way * lerp(-1, 1, ease(round)) * (26 + i * 12), 114 - 12 * hill(beat({ now: f.now + i * STEP * 0.5 }, 1)), round < 0.9 ? -l.way : l.way];
    },
    // how high he is, and how far he leans
    dance(f, p) {
      return [24 * p.hop + (p.go ? 5 * abs(swing(f, 1)) : 0), p.hop > 0 ? 0.25 * p.hop : 0.06 * swing(f, 1)];
    },
    cast(f) {
      const p = this.step(f),
        [up, lean] = this.dance(f, p),
        w = 0.2 * swing(f, 1);
      for (let i = 2; i >= 0; i--) {
        const [x, y, way] = this.tail(f, i),
          t = beat({ now: f.now + i * STEP * 0.5 }, 1);
        f.pic('duckling-walk-' + (floor(f.now * 9 + i) & 3), x, y, { sx: way * 1.65, sy: 1.65 });
        if (t < 0.24) for (const s of [-1, 1]) f.bit('dent', x + s * (5 + 30 * t), 111 - 50 * t + 150 * t * t, 5, [0.75, 1.2, 1.6], 1 - t * 4);
      }
      this.singer(f, p.x, 113 - up, p.way, p.hop > 0.1 ? 'penguin-flap-1' : p.go ? 'penguin-walk-' + (floor(f.now * 8) & 3) : 'penguin-flap-0', lean, { tilt: w, spin: 0.9 + 0.1 * sin(f.now * 6) });
      this.drops(f, 11, p.x + p.way * 12, 113 - 26 - 52);
      const k = beat(f, 2);
      f.bit(turn(f, 2) & 1 ? 'n1' : 'n2', p.x + p.way * (30 + 10 * k), 56 - 34 * k, 16, [1.9, 1.1, 1.5], min(1, (1 - k) * 3), { rot: 0.2 * sin(k * 8) });
    },
    oops(f, a) {
      const then = { now: f.hit },
        old = this.step(then),
        [up0, lean0] = this.dance(then, old),
        was = 1 - ease(seg(a, 0, 0.22)),
        fall = a - 2,
        sag = ease(seg(a, 0.35, 1.9)) * (1 - seg(a, 1.98, 2.05)),
        give = ease(seg(a, 1.25, 1.7)),
        level = fall < 0 ? 122 : lerp(118, 78, over(seg(a, 2.1, 2.6))) + 44 * ease(seg(a, 3.7, 4.7)),
        home = ease(seg(a, 4.8, 5.6)),
        l = this.step(f),
        blue = [0.35, 0.75, 1.15];
      f.room({ y: 2.4 * jelly(fall, 32, 5) });
      const x = lerp(lerp(old.x, CX, ease(seg(a, 0.2, 0.7))), l.x, home);
      // The ceiling has had enough.
      if (sag > 0) {
        const w = 0.6 * sin(a * 12) * sag;
        soft(f, CX, 6, 150 * sag, 70 * sag, INK, 0.35);
        oval(f, CX + w, 2, 118 * sag + 10, 88 * sag, lin('#a9bccb'));
        oval(f, CX + w - 2, 0, 108 * sag + 8, 82 * sag, lin('#dbe6ee'));
        soft(f, CX - 14, 12 * sag, 50 * sag, 26 * sag, WHITE, 0.8);
        const k = (a * 1.6) % 1;
        f.bit('dent', CX + w, lerp(46, 100, k * k), 9, [0.7, 1.2, 1.7], sag > 0.5 ? 1 : 0);
      }
      if (fall < 0) {
        for (let i = 2; i >= 0; i--) {
          const q = ease(seg(a, 0.3 + i * 0.1, 0.9 + i * 0.1)),
            [x0, y0, way] = this.tail(then, i);
          f.pic('duckling-walk-0', lerp(x0, 26 + i * 13, q), lerp(114, y0, was) - 8 * abs(sin(q * 9)), { sx: 1.65 * (q < 1 && x0 > 26 + i * 13 && q > 0 ? -1 : q < 1 ? way : 1), sy: 1.65 });
        }
        // ladies first
        const px = lerp(x + old.way * 12 + 26 * sin(lean0 * was), 39, give),
          py = lerp(87, 92, give) - 14 * hill(give) - up0 * was;
        f.pic('parasol', px, py, { sx: 0.92, sy: 0.92, rot: 0.1 * sin(a * 7) * (1 - give) * (1 - was) + was * (lean0 + old.way * 0.2 * swing(then, 1)) });
        this.singer(f, x, 113 - up0 * was, a < 0.7 ? old.way : 1, a > 1.25 ? 'penguin-walk-0' : 'penguin-flap-0', lean0 * was, { bare: 1, sy: a > 1.7 ? 0.94 : 1 });
        this.drops(f, 7, px, py - 50);
        if (a > 0.9) sweat(f, x + 10, 60, a - 0.95);
      } else {
        const wet = 1 - ease(seg(a, 4.2, 4.8)),
          sit = fall < 0.75;
        const [up1, lean1] = this.dance(f, l);
        this.singer(f, x, 113 - 10 * hill(seg(a, 3.15, 3.5)) - up1 * home, home > 0.2 ? l.way : 1, home > 0.2 ? 'penguin-walk-' + (floor(a * 8) & 3) : a > 3.9 && a < 4.35 ? 'penguin-flap-1' : 'penguin-walk-0', lean1 * home, { bare: home < 0.2, away: 1 - ease(seg(home, 0.2, 0.95)), tilt: 0.2 * swing(f, 1) * home, sx: sit ? 1.22 : 1 + 0.12 * jelly(fall - 0.75, 20, 5), sy: sit ? 0.72 : 1 - 0.12 * jelly(fall - 0.75, 20, 5), tint: mix(f.tint, [0.75, 0.95, 1.2], 0.5 * wet) });
        // One of them swims, and climbs on top of him. There it is dry.
        const d = over(seg(a, 3.15, 3.4)),
          sx1 = lerp(52, x + 4, ease(seg(a, 2.15, 3.0))),
          sy1 = lerp(min(114, level + 6 + 2 * sin(a * 6)), 63 - 5 * abs(sin(a * 8)), d) - 22 * hill(seg(a, 3.15, 3.4));
        if (a <= 4.75) f.pic('duckling-walk-' + (d > 0 ? floor(a * 9) & 3 : 0), sx1, sy1, { sx: 1.6 * (d >= 1 && a % 1 > 0.5 ? -1 : 1), sy: 1.6 });
        // The others have a boat.
        const turned = ease(seg(fall, 0.03, 0.32)),
          bx = lerp(39, 20 + 86 * (a - 2.35), turned),
          by = lerp(116, level - 2 + 2.4 * sin(a * 6), turned) - 12 * hill(turned),
          roll = 0.14 * sin(a * 5) * turned;
        if (bx < 205) {
          f.g.push();
          f.g.move(bx, by);
          f.g.turn(roll);
          for (const i of [0, 1]) f.pic('duckling-walk-0', lerp(-13 + i * 13, -9 + i * 17, turned), -2, { sx: 1.6, sy: 1.6 });
          f.pic('parasol', 0, lerp(-24, -40, turned) - 20 * hill(turned), { sx: lerp(0.92, 0.95, turned), sy: lerp(0.92, 0.8, turned), rot: PI * turned });
          f.g.pop();
        }
        if (level < 118) {
          const c = dyed(f, blue);
          for (let i = 0; i < 12; i++) {
            const h = (j) => level + 2.6 * sin(j * 1.1 + a * 7) * (level < 100 ? 1 : 0.4);
            slab(f, [i * 14, h(i), i * 14 + 14, h(i + 1), i * 14 + 14, 122, i * 14, 122], blue, 0.62);
            f.g.line(i * 14, h(i), i * 14 + 14, h(i + 1), 2.2, c.map((v) => v * 1.4 + 0.3), 0.9 * f.here);
          }
        }
        // from the ceiling, all of it
        const col = 1 - seg(fall, 0.3, 0.55);
        if (col > 0) {
          const top = 122 * seg(fall, 0.22, 0.5),
            low1 = 122 * seg(fall, 0, 0.1);
          slab(f, [CX - 34 * col, top, CX + 34 * col, top, CX + 42 * col, low1, CX - 42 * col, low1], blue, 0.85);
          slab(f, [CX - 20 * col, top, CX - 6 * col, top, CX - 4 * col, low1, CX - 26 * col, low1], [0.8, 1.3, 1.7], 0.7);
        }
        if (fall < 0.8) {
          spout(f, 14, fall, CX, 104, 0, -110, 260, 9);
          for (let i = 0; i < 6; i++) f.pic('puff-' + (i % 3), CX + (i - 2.5) * (16 + 60 * fall), 108 - 26 * hill(min(1, fall / 0.8)), { sx: 1.2 + fall, sy: 1.1 + fall, a: 0.85 * (1 - fall / 0.8), tint: [0.85, 1.15, 1.4] });
        }
        const sp = a - 3.9;
        if (sp > 0 && sp < 0.6) for (let i = 0; i < 9; i++) {
          const t = sp - i * 0.03;
          if (t > 0) f.bit('dent', x + 12 + 90 * t, 76 - 120 * t + 260 * t * t, 6, [0.75, 1.2, 1.6], 1);
        }
        if (home > 0.3) this.drops(f, 5, x, 50);
        // and back on foot
        for (let i = 2; i >= 0; i--) {
          const top = i > 1,
            q = ease(seg(a, top ? 4.75 : 4.6 + i * 0.08, 5.6)),
            [ex, ey, way] = this.tail(f, i),
            x0 = top ? sx1 : 186;
          if (q > 0) f.pic('duckling-walk-' + (floor(f.now * 14 + i) & 3), lerp(x0, ex, q), lerp(top ? sy1 : 114, ey, q) - (top ? 14 * hill(q) : 0), { sx: (q < 0.9 && !top ? -1 : way) * 1.65, sy: 1.65 });
        }
      }
      startle(f, a, [44, 40], [126, 40]);
      f.shout(pl() ? 'KAP… KAP…' : 'DRIP… DRIP…', 130, 62, 15, a - 0.4, 0.9, { c: BLUE });
      f.shout(pl() ? 'PROSZĘ!' : 'AFTER YOU!', 40, 36, 15, a - 1.35, 0.6, { c: GREEN });
      f.shout(pl() ? 'CHLUST!' : 'SPLOOSH!', CX, 40, 30, fall, 0.75, { c: BLUE });
      f.shout(pl() ? 'KWAK!' : 'QUACK!', 128, 36, 21, a - 3.3, 0.7, { c: YELLOW });
    }
  });

  // Long wave goes a long way.
  secret('se-phone', {
    d: 5.6,
    left: 'megaphone',
    size: 1.2,
    noise: [[0, 'rattle'], [0.35, 'beep', 0, 0.6], [0.7, 'beep', 0, 0.6], [1.05, 'honk', 1], [1.1, 'fwoosh'], [2.45, 'pop', 1], [2.6, 'pop', 2], [2.75, 'pop', 3], [3.25, 'honk', 2], [4.2, 'kiss']],
    say: { en: ['Hello? South Pole?', 'His mother wants to know if he is wearing a scarf.'], pl: ['Halo? Biegun południowy?', 'Mama pyta, czy nosi szalik.'] },
    X: [94, 66, 42, 20],
    // They stand on the desk.
    one(f, i, x, y, n, o, look) {
      const q = o || {},
        z = 1.22 - i * 0.06,
        { g } = f;
      foot(f, x, 85, 13);
      g.push();
      g.move(x, y);
      g.turn(q.rot || 0);
      g.scale(z * (q.sx || 1), z * (q.sy || 1));
      peep(f, n, 0, 0, null, look);
      if (q.scarf) {
        g.push();
        g.move(2, -17.5);
        g.scale(q.scarf, q.scarf);
        f.pic('wrap-' + (i % 3), 0, 0, { sx: 0.5, sy: 0.55, rot: 0.06 });
        rod(f, -7, 2.5, -10 - 2 * sin(f.now * 6 + i), 12.5, 5, [lin('#c8322c'), lin('#e0a52a'), lin('#2a9a8c')][i % 3]);
        g.pop();
      }
      if (q.horn) {
        g.push();
        // (sometimes it is still on its way back)
        const far = q.far || 0;
        g.move(9 - 100 * far, -25 - 40 * hill(far * 0.6));
        g.turn(q.horn - 1 + 8 * far);
        f.pic('megaphone', 0, 0, { sx: 1.02, sy: 1.02 });
        g.pop();
      }
      g.pop();
    },
    // the needles, and what goes on in the valves
    set(f, k) {
      for (const [x, y] of [[128.5, 73], [153, 73]]) {
        const w = -0.9 + 1.8 * clamp(k + 0.08 * sin(f.now * 31 + x), 0, 1);
        f.g.line(x, y, x + 7.5 * sin(w), y - 7.5 * cos(w), 1.3, dyed(f, lin('#d8261c')), f.here);
      }
      for (let i = 0; i < 4; i++) f.g.glow(127.6 + i * 8.6, 51, 11, [2.2, 1.0, 0.3], k * (0.6 + 0.4 * sin(f.now * 19 + i * 2)) * f.here);
    },
    // What it sounds like from here.
    waves(f, x, way, k, c) {
      for (let i = 0; i < 3; i++) {
        const q = k - i * 0.16;
        if (q > 0 && q < 0.6) {
          const r = 8 + 40 * q,
            a = 1 - q / 0.6;
          for (let j = -2; j < 2; j++) f.g.line(x + way * r * cos(j * 0.32), 54 + r * sin(j * 0.32), x + way * r * cos((j + 1) * 0.32), 54 + r * sin((j + 1) * 0.32), 2.6, c, a * f.here);
        }
      }
    },
    cast(f) {
      const k = beat(f, 4),
        call = k < 0.5,
        s = hill(seg(k, 0, 0.12)) + hill(seg(k, 0.2, 0.32));
      this.set(f, call ? 0.25 + 0.5 * s : 0.35 + 0.3 * abs(sin(f.now * 9)));
      for (let i = 3; i > 0; i--) {
        // How much longer?
        const t = beat({ now: f.now + i * 0.21 }, 2);
        this.one(f, i, this.X[i], 84 - 4 * hill(seg(t, 0, 0.3)), i === 2 && turn(f, 4) & 1 ? 'penguin-flap-' + (turn(f, 0.5) & 1) : 'penguin-walk-0', { rot: 0.07 * sin(f.now * 3 + i * 2), sx: i === 3 && turn(f, 6) & 1 ? -1 : 1 });
      }
      this.one(f, 0, this.X[0], 84 - 3 * s, call ? 'penguin-flap-1' : 'penguin-walk-0', { rot: call ? 0.12 * s - 0.05 : 0.12, horn: call ? 1 - 0.12 * s : 1.5, sy: 1 + 0.05 * s });
      if (call) this.waves(f, 122, 0.55, k * 2, [1.9, 1.6, 0.5]);
      if (k < 0.36) f.shout(pl() ? 'HALO?' : 'HELLO?', 104, 24, 17, k * 2, 0.62, { c: YELLOW });
    },
    oops(f, a) {
      const blow = seg(a, 1.05, 1.25) * (1 - seg(a, 2.1, 2.4)),
        back = ease(seg(a, 4.9, 5.6)),
        ring = a < 1.05 ? 0.5 * seg(a, 0.3, 1.05) : blow,
        yes = hill(seg(a, 3.2, 3.6));
      f.room({ x: blow ? 0.9 * sin(a * 70) * blow : 0 });
      // It is a good set, but it was not built for her.
      const s = 1 + 0.07 * ring * sin(a * 46);
      if (ring > 0) piece(f, [118.5, 37, 161, 85.5], 140 * (1 - s) + ring * sin(a * 90), 85 * (1 - s) - 1.5 * ring, { sx: s, sy: s });
      this.set(f, a < 1.05 ? 0.35 + ring : 0.3 + 0.7 * blow);
      for (let i = 3; i >= 0; i--) {
        const w = a * 26 + i,
          sc = seg(a, 2.45 + i * 0.15, 2.6 + i * 0.15),
          x = this.X[i] - 9 * blow - (i < 1 ? 5 : 0) * blow;
        this.one(
          f,
          i,
          x,
          84 - 8 * yes - (blow ? 2 * abs(sin(w)) * blow : 0),
          blow > 0.2 ? 'penguin-flap-0' : yes > 0.1 || (a > 4.2 && a < 4.8 && i < 1) ? 'penguin-flap-1' : 'penguin-walk-0',
          { rot: -0.55 * blow - 0.04 * sin(w) * blow + (a > 0.3 && a < 1.05 ? 0.16 * seg(a, 0.3, 0.8) : 0), horn: i ? 0 : a < 1.05 ? 1.5 : a < 1.2 ? 1.5 - 6 * (a - 1.05) : a > 4.7 ? 1.5 : 0, far: a > 4.7 ? 1 - ease(seg(a, 4.7, 5.25)) : 0, scarf: sc > 0 ? over(sc) * (1 - back) : 0, sx: 1 + (sc > 0 && sc < 1 ? 0.12 * hill(sc) : 0) },
          a > 0.35 && a < 1.05 ? 1 : a > 2.2 && a < 3.1 ? (i % 2 ? -1 : 1) : undefined
        );
      }
      if (a > 1.2 && a < 1.9) {
        const t = (a - 1.2) / 0.7;
        f.pic('megaphone', 85 - 120 * t, 51 - 40 * hill(t), { sx: 1.24, sy: 1.24, rot: -0.9 - 9 * t });
      }
      if (blow > 0) {
        for (let j = 0; j < 2; j++) this.waves(f, 120, -1.5, ((a * 1.6 + j / 2) % 1) * 1.1, [2, 0.9, 0.6]);
        for (let i = 0; i < 7; i++) {
          const k = (a * 2.4 + i * 0.29) % 1;
          f.g.line(118 - 116 * k, 26 + i * 9.5, 100 - 116 * k, 26 + i * 9.5 + 2 * sin(i), 2, [1.5, 1.5, 1.6], 0.6 * blow * hill(k), 0, 0.5);
        }
      }
      // and one of these
      const kiss = seg(a, 4.2, 4.75);
      if (kiss > 0 && kiss < 1) f.bit('heart', lerp(124, 98, kiss), lerp(58, 46, kiss) - 18 * hill(kiss), 15 + 24 * kiss, [2.1, 0.45, 0.75], min(1, (1 - kiss) * 5), { rot: 0.2 * sin(a * 9) });
      startle(f, a, [66, 26], [104, 20]);
      f.shout('KRRRR…', 126, 28, 17, a - 0.4, 0.6, { c: GREEN });
      f.shout(pl() ? 'A SZALIK?!' : 'YOUR SCARF?!', 78, 24, 26, a - 1.05, 1.1, { c: RED });
      f.shout(pl() ? 'TAK, MAMO!' : 'YES, MUM!', 62, 24, 21, a - 3.2, 0.85, { c: BLUE });
      f.shout(pl() ? 'CMOK!' : 'MWAH!', 128, 28, 19, a - 4.2, 0.65, { c: PINK });
    }
  });

  // Books, `n` of them, one on top of the other. (There are enough of them in that flat.)
  const DYE = ['#b8322a', '#2c5d9b', '#d99a2b', '#3b7a4b', '#7a3b8a'];
  const tomes = (f, x, n, z) => {
    foot(f, x, 113, 30 * (z || 1));
    for (let i = 0; i < n; i++) {
      const y = 113 - i * 8.4,
        w = (23 - ((i * 7) % 5)) * (z || 1),
        o = x + ((i * 5) % 7) - 3,
        c = lin(DYE[i % 5]);
      slab(f, [o - w, y - 8.2, o + w, y - 8.2, o + w, y, o - w, y], c);
      slab(f, [o + w - 5, y - 7, o + w + 0.8, y - 7, o + w + 0.8, y - 1.2, o + w - 5, y - 1.2], [0.8, 0.76, 0.66]);
      for (const s of [-0.7, -0.45]) slab(f, [o + w * s, y - 8.2, o + w * s + 2, y - 8.2, o + w * s + 2, y, o + w * s, y], lin('#f0c65a'));
    }
  };

  // It is a very good book. One cannot put it down.
  secret('se-owl', {
    d: 6,
    left: 'mouse-run-0',
    noise: [[0, 'paper', 0], [0.35, 'hoot', 0, 0.6], [1.15, 'creak', 1], [1.75, 'creak', 2, 0.8], [2.35, 'step', 0], [2.6, 'step', 1], [2.95, 'boo'], [3.05, 'squeak', 3], [3.1, 'flap', 1], [4.2, 'giggle', 1]],
    say: { en: ['Page 413.', 'The detective is getting out of the bath.'], pl: ['Strona 413.', 'Detektyw wychodzi z wanny.'] },
    // The book is held up; `open` is 0 .. 1, `page` turns.
    book(f, x, y, open, page, rot) {
      const { g } = f,
        w = 21 * open;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      for (const s of [-1, 1]) {
        slab(f, [0, 2, s * (w + 1.5), -2, s * (w + 1.5), 24, 0, 28], lin('#8f2430').map((v) => v * (s > 0 ? 1 : 0.8)));
        slab(f, [0, 0.5, s * w, -3, s * w, 21.5, 0, 25.5], mix([0.86, 0.82, 0.72], [0.7, 0.65, 0.55], s > 0 ? 0 : 0.4));
        for (let i = 0; i < 4 && open > 0.4; i++) f.g.line(s * 3, 6 + i * 4.6, s * (w - 4), 3.4 + i * 4.6, 1.1, dyed(f, [0.16, 0.13, 0.12]), 0.55 * f.here);
      }
      if (page > 0 && page < 1) {
        const c = cos(page * PI);
        slab(f, [0, 0.5, c * w, -3 - 9 * hill(page), c * w, 21.5 - 9 * hill(page), 0, 25.5], [1, 0.96, 0.86]);
      }
      g.pop();
    },
    owl(f, name, y, o) {
      const q = o || {};
      f.pic(name, 44, 72 + y, { sx: 1.95 * (q.sx || 1), sy: 1.95 * (q.sy || 1), rot: q.rot || 0 });
      if (!q.bare) f.pic('shades', 44.5, 72 + y - 30 * (q.sy || 1) + (q.nose || 0), { sx: 1.1, sy: 0.95, rot: 0.04 });
    },
    // who has come: picture, x, y, size
    ROW: [['pigeon-sit', 92, 113, 1.75], ['mouse-run-0', 114, 113, 1.75], ['pigeon-coo', 133, 113, 1.75], ['hedgehog-walk-0', 152, 113, 1]],
    HI: [['robin-sit', 100, 79, 1.7], ['pigeon-sit', 130, 79, 1.5]],
    crowd(f, o) {
      const q = o || {};
      [...this.HI, ...this.ROW].forEach(([n, x, y, z], i) => {
        const up = q.up ? q.up(i) : 0;
        if (y > 100) foot(f, x, 114, 12);
        f.pic(q.fly && LEGS[n.split('-')[0]] ? LEGS[n.split('-')[0]][0] + (floor(f.now * 16 + i) % LEGS[n.split('-')[0]][1]) : n, x + (q.x ? q.x(i) : 0), y - up, { sx: -z, sy: z * (q.sy || 1), rot: q.rot ? q.rot(i) : 0 });
      });
    },
    // They lean in, further and further, and then: ooo! (`m`: how much they mean it)
    mood(f, m) {
      const k = beat(f, 8),
        lean = ease(seg(k, 0.3, 0.55)) * (1 - ease(seg(k, 0.62, 0.7))) * m,
        ooh = hill(seg(k, 0.62, 0.78)) * m,
        s = swing(f, 1) * m;
      return { x: () => -5 * lean, rot: (i) => -0.16 * lean + 0.05 * s * (i % 2 ? 1 : -1), up: (i) => 14 * ooh * (i % 2 ? 1 : 0.7) + 2 * abs(s), ooh };
    },
    cast(f) {
      const k = beat(f, 8),
        mood = this.mood(f, 1);
      tomes(f, 44, 5);
      this.owl(f, k > 0.58 && k < 0.72 ? 'owl-hoot' : 'owl-sit', 1.5 * swing(f, 1), { rot: 0.05 * swing(f, 2), nose: 3 });
      this.book(f, 48, 54 + 1.5 * swing(f, 1), 1, seg(k, 0.86, 0.99), 0.06 * swing(f, 2));
      this.crowd(f, mood);
      if (mood.ooh > 0) f.shout('OOO!', 116, 48, 18, (k - 0.62) * 4, 0.6, { c: YELLOW });
    },
    oops(f, a) {
      const night = seg(a, 0.7, 0.95) * (1 - seg(a, 2.93, 2.98)),
        boo = a - 2.95,
        up = boo > 0 ? hill(min(1, boo / 0.62)) : 0,
        fall = seg(a, 3.25, 3.6),
        home = ease(seg(a, 5.2, 5.9)),
        near = ease(seg(a, 1.1, 2.7)) * (boo < 0 ? 1 : 0),
        m = a < 1 ? this.mood({ now: f.hit }, 1 - ease(seg(a, 0, 0.25))) : this.mood(f, ease(seg(a, 5.4, 6)));
      f.room({ y: 1.8 * jelly(boo - 0.62, 32, 6) });
      tomes(f, 44, 5);
      if (a < 0.3) still(f, () => this.owl(f, 'owl-sit', 0, { nose: 3 }));
      else if (boo < 0) this.owl(f, a < 0.7 ? 'owl-round' : 'owl-hoot', 0, { nose: a < 0.7 ? 6 : 3, sy: 1 + 0.05 * near });
      else if (home <= 0.5) {
        // He had not read that far himself.
        const q = min(1, boo / 0.5);
        f.pic(q < 1 || fall < 1 ? 'owl-fly-' + (floor(a * 18) % 3) : 'owl-blink', 44 + 8 * sin(boo * 9) * (1 - fall), 72 - 15 * hill(boo / 0.62) * (boo < 0.62 ? 1 : 0), { sx: 1.95, sy: 1.95 * plop(boo - 0.62, 0.2).sy });
        // (the glasses go down there, and he has to fetch them)
        const u = ease(seg(home, 0, 0.5));
        f.pic('shades', lerp(lerp(44.5, 78, fall), 44.5, u), lerp(lerp(42, 108, fall * fall), 45, u) - 24 * hill(fall) - 20 * hill(u), { sx: 1.1, sy: 0.95, rot: fall * 5 + (TAU - 4.96) * u });
      } else this.owl(f, 'owl-sit', 0, { nose: 3 });
      const down = seg(a, 2.98, 3.4);
      if (boo < 0) this.book(f, 48, 54, 1, 0, 0);
      else this.book(f, lerp(lerp(48, 74, down), 48, home), lerp(lerp(54, 94, down * down), 54, home) - 26 * hill(down) - 22 * hill(home), 1 - 0.65 * down * (1 - home), 0, 2.6 * down * (1 - home));
      this.crowd(f, {
        fly: boo > 0 && boo < 0.8,
        x: (i) => m.x(i) + (boo < 0 ? -9 * near : (i % 2 ? 1 : -1) * 9 * up + (home < 1 && boo > 0.7 ? 1.2 * sin(a * 40 + i) * (1 - seg(boo, 0.7, 1.4)) : 0)),
        rot: (i) => m.rot(i) + (boo < 0 ? -0.16 * near : (i % 2 ? 1 : -1) * 0.5 * up),
        up: (i) => m.up(i) + (boo < 0 ? 0 : (52 + 12 * (i % 3)) * up + (a > 4.1 && a < 5.3 ? 9 * abs(sin(a * 9 + i)) : 0)),
        sy: boo < 0 ? 1 - 0.08 * near : 1
      });
      if (boo > 0 && boo < 1.5) f.bits(10, boo, 112, 66, 120, (i, x, y, r) => f.pic('feather-' + (i % 2), x, min(112, y - 30 * boo), { rot: r, sx: 1.8, sy: 1.8, a: 1 - seg(boo, 1, 1.5) }));
      if (night > 0) {
        // the light goes out, and that is when it becomes interesting
        slab(f, [0, 0, W, 0, W, H, 0, H], [0.004, 0.003, 0.02], 0.93 * night);
        const blink = a % 1.05 > 0.98 ? 0.1 : 1,
          eye = (x, y, r, look) => {
            oval(f, x, y, r * 2, r * 2 * blink, [0.95, 0.85, 0.35], night);
            oval(f, x + look * r * 0.45, y, r * 0.9, r * 1.1 * blink, BLACK, night);
          };
        for (const s of [-1, 1]) eye(44.5 + s * 9.5, 42 - 2 * near, 7.4 + 2.4 * near, 0.7);
        [[96, 66, 2.6], [126, 65, 2.6], [89, 92, 3], [106, 99, 2.4], [129, 92, 3], [141, 98, 2.4]].forEach(([x, y, r], i) => {
          for (const s of [-1, 1]) eye(x - 9 * near + s * r * 1.25 + (near > 0.6 ? 0.6 * sin(a * 50 + i) : 0), y, r * (1 + 0.35 * near), -1);
        });
        if (night >= 1) for (const [t, x] of [[2.35, 78], [2.6, 66]]) if (a > t) f.shout(pl() ? 'STUK.' : 'KNOCK.', x + 20, 24 + (t > 2.5 ? 12 : 0), 14, a - t, 0.3, { c: GREEN });
      }
      if (boo > 0 && boo < 0.12) slab(f, [0, 0, W, 0, W, H, 0, H], [1.4, 1.4, 1.5], 0.8 * (1 - boo / 0.12));
      f.shout(pl() ? 'A WTEDY…' : 'AND THEN…', CX, 26, 19, a - 1.05, 1.15, { c: BLUE });
      f.shout(pl() ? 'BUUU!' : 'BOO!', CX - 8, 34, 34, boo, 0.8, { c: RED });
      f.shout(pl() ? 'JESZCZE RAZ!' : 'AGAIN!', 116, 36, 19, a - 4.15, 1.0, { c: YELLOW });
    }
  });

  // The master has left the lid open.
  secret('se-boogie', {
    d: 6,
    left: 'mouse-flute',
    size: 1.8,
    noise: [[0.55, 'toypiano', 75], [0.95, 'toypiano', 82], [1.35, 'toypiano', 79], [1.75, 'toypiano', 87], [2.15, 'twang', 39], [2.45, 'twang', 46], [2.6, 'twang', 39], [2.8, 'trumpet', 70], [3.55, 'spin'], [4.4, 'tada']],
    say: { en: ['That is not the nocturne.', 'At last.'], pl: ['To nie jest nokturn.', 'Nareszcie.'] },
    // Where it used to stand: more wallpaper, a skirting board, and the rest of the rug.
    gap(f) {
      const o = { a: f.here };
      for (let i = 1; i < 4; i++) piece(f, [142, 24, 158.45, 96.4], -16.4 * i, 0, { ...o, tint: dyed(f, [1 + 0.055 * i, 1 + 0.05 * i, 1 + 0.08 * i]) });
      piece(f, [139.9, 96, 145.4, 120], 76.4 - 139.9 * 12, 0, { ...o, sx: 12 });
      // (the sun gets as far as this)
      for (const i of [1, 2]) piece(f, [67.6, 24, 76.5, 43], 8.85 * i, 0, o);
      piece(f, [60, 43, 76.5, 106.5], 16.4, 0, o);
      piece(f, [70, 107.4, 84, 121], 76 - 70 * 3, 0, { ...o, sx: 3 });
      foot(f, 113, 112, 42, 0.75);
    },
    // Everything that is made of piano, cut out along its edges.
    WOOD: [
      [96.2, 50.8, 117, 52.8, 117, 78, 96.2, 73],
      [96.2, 83, 117, 86, 117, 112, 96.2, 107],
      [86.5, 80.6, 90.5, 81.8, 90.4, 108.2, 86.7, 107.6],
      [93.8, 48.7, 117, 49.3, 117, 53.2, 94.4, 51],
      [86.1, 72.2, 106, 76.8, 106, 86.6, 86.1, 80.8],
      [116.7, 53, 139.2, 53.4, 139.4, 114.2, 116.7, 116.4],
      [117, 49.3, 141.4, 50, 140.2, 54, 117, 54],
      [105.6, 76.8, 119, 76.6, 119, 87.2, 105.6, 87],
      [105.5, 86, 109.4, 86, 109, 117.8, 105.6, 117.8]
    ],
    LIGHT: [
      [96.6, 32.6, 99.8, 32.6, 100.1, 43, 96.3, 43],
      [102.4, 28.2, 105.7, 28.2, 105.8, 40.6, 102.3, 40.6],
      [108.6, 34.2, 111.8, 34.2, 111.9, 43, 108.4, 43],
      [96.3, 42.4, 100.4, 42.4, 104, 45.2, 103, 47],
      [107.9, 42.4, 111.9, 42.4, 105, 47, 104, 45.2],
      [102.5, 40, 105.7, 40, 108.2, 49.2, 100, 49.2]
    ],
    TICK: [[128.9, 30.6, 134.6, 30.6, 137.5, 49.6, 125.2, 49.6]],
    // The piano, as soon as nobody is looking.
    piano(f, x, y, rot, o) {
      const q = o || {},
        k = f.here,
        { g } = f;
      g.push();
      g.move(114 + x * k - (f.slid || 0), 116 + y * k);
      g.turn((rot || 0) * k);
      g.scale(lerp(1, q.sx || 1, k), lerp(1, q.sy || 1, k));
      g.move(-114, -116);
      cut(f, this.WOOD);
      // what was standing on it has got to look after itself
      const j = (q.jump || 0) * k;
      cut(f, this.LIGHT, 0, -j);
      cut(f, this.TICK, 0, -j * 1.4);
      if (q.tick) f.g.line(131.4, 46.6 - j * 1.4, 131.4 + 5.4 * q.tick, 34.5 - j * 1.4, 1.1, dyed(f, INK), k);
      // the keys
      for (let i = 0; i < 7; i++) {
        const v = q.keys ? max(0, sin(f.now * 12.6 + i * 2.1)) : q.key === i ? 1 : 0;
        if (v > 0.05) slab(f, [87 + i * 2.7, 74.8 + i * 0.72 + 2.2 * v, 89.4 + i * 2.7, 75.4 + i * 0.72 + 2.2 * v, 89.4 + i * 2.7, 79 + i * 0.72 + 2 * v, 87 + i * 2.7, 78.4 + i * 0.72 + 2 * v], [1.05, 1, 0.9]);
      }
      const e = q.eye === undefined ? 1 : q.eye;
      for (const s of [0, 1]) {
        const X = 119 + s * 14.5,
          Y = 68;
        if (e === 'glad') {
          // so happy that nothing can be seen
          for (let i = 0; i < 7; i++) f.g.line(X - 6 * cos((i * PI) / 7), Y + 2 - 7 * sin((i * PI) / 7), X - 6 * cos(((i + 1) * PI) / 7), Y + 2 - 7 * sin(((i + 1) * PI) / 7), 2.6, WHITE, k);
        } else if (e > 0.02) {
          oval(f, X, Y, 14, 15 * max(0.12, e), INK);
          oval(f, X, Y, 12.4, 13.4 * max(0.06, e), WHITE);
          if (e > 0.3) oval(f, X + 2.6 * (q.look || 0), Y + 0.6, 6, 7 * e, BLACK);
        }
      }
      // (it has always had the teeth for it)
      const m = q.smile || 0;
      if (m > 0) {
        oval(f, 126, 87, 22, 13 * m, INK);
        oval(f, 126, 85.4, 18.6, 5.4 * m, WHITE);
        oval(f, 126, 91, 10.4, 4 * m, [1.1, 0.2, 0.28]);
      }
      g.pop();
    },
    mice(f, k, wild) {
      for (let i = 0; i < 3; i++) {
        const t = f.now * (wild ? 9 : 6.28) + i * 2.1,
          up = (wild ? 16 : 9) * abs(sin(t));
        foot(f, 21 + i * 25, 113, 13);
        f.pic(i === 1 ? 'mouse-flute' : 'mouse-run-' + (up > 5 ? 1 : 0), 21 + i * 25 + 4 * sin(t * 0.5) * min(1, k), 113 - up * k, { sx: (sin(t * 0.5) > 0 ? -1 : 1) * 1.75, sy: 1.75, rot: 0.28 * sin(t * 0.5) * k });
      }
    },
    notes(f, n, v, a) {
      for (let i = 0; i < n; i++) {
        const k = (f.now * v + i / n) % 1;
        f.bit(i & 1 ? 'n1' : 'n2', 92 - (26 + 36 * ((i * 0.37) % 1)) * k + 6 * sin(k * 7 + i), 70 - 58 * k, 13 + 7 * k, [[1.9, 0.8, 1.2], [0.7, 1.2, 1.9], [1.8, 1.4, 0.4], [0.6, 1.7, 0.8]][i % 4], min(1, k * 8, (1 - k) * 4) * (a === undefined ? 1 : a), { rot: 0.3 * sin(k * 8 + i) });
      }
    },
    cast(f) {
      const s = swing(f, 1);
      this.gap(f);
      this.piano(f, 5 * swing(f, 2), -6 * abs(s), 0.05 * s, { sy: 1 + 0.035 * abs(s), jump: 5 * abs(swing(f, 0.5)), tick: swing(f, 1), keys: 1, look: -1, smile: 0.7 + 0.3 * abs(s), eye: beat(f, 9) < 0.03 ? 0.1 : 1 });
      this.mice(f, 1);
      this.notes(f, 5, 0.55);
    },
    oops(f, a) {
      const good = a < 2.15,
        key = [0.55, 0.95, 1.35, 1.75].findIndex((t) => a > t && a < t + 0.3),
        wink = a > 1.95 && a < 2.75,
        go = a - 2.75,
        pose = ease(seg(a, 4.3, 4.5)) * (1 - ease(seg(a, 5.2, 5.9)));
      f.room({ y: go > 0 && go < 1.6 ? 1.2 * abs(sin(a * 14)) : 0 });
      this.gap(f);
      if (go < 0) {
        // One does play the nocturne here. One has never played anything else.
        const tap = a > 2.1 ? abs(sin((a - 2.1) * 12)) : 0,
          was = 1 - ease(seg(a, 0, 0.18)),
          s0 = swing({ now: f.hit }, 1);
        this.piano(f, 5 * swing({ now: f.hit }, 2) * was, -2.5 * tap - 6 * abs(s0) * was, 0.015 * tap + 0.05 * s0 * was, { eye: a < 0.25 ? 1 : wink ? 0.9 * seg(a, 1.95, 2.1) : 0, look: a < 0.25 ? 0 : a < 2.4 ? 1 : -1, key: key < 0 ? -1 : key * 2, tick: 0.02, jump: a < 0.3 ? 9 * hill(a / 0.3) : 2 * tap, smile: a > 2.45 ? 0.5 * seg(a, 2.45, 2.7) : 0 });
        for (let i = 0; i < 4; i++) {
          const t = a - [0.55, 0.95, 1.35, 1.75][i];
          if (t > 0 && t < 0.9) f.bit('n1', 84 - 18 * t, 66 - 26 * t, 15, [0.65, 0.75, 1.2], min(1, (0.9 - t) * 3), { rot: -0.2 });
        }
        // (the band is at prayer)
        if (a < 0.18) still(f, () => this.mice(f, was));
        else for (let i = 0; i < 3; i++) {
          foot(f, 21 + i * 25, 113, 13);
          f.pic(i === 1 ? 'mouse-flute' : 'mouse-run-0', 21 + i * 25, 113 - (a > 2.2 ? 3 * abs(sin(a * 12 + i)) : 0), { sx: (a > 2.1 ? 1 : i ? -1 : 1) * 1.75, sy: 1.75 });
        }
      } else {
        const t = go,
          turn1 = seg(t, 0.7, 1.4),
          home = ease(seg(a, 5.2, 5.95)),
          c = turn1 > 0 && turn1 < 1 ? cos(turn1 * TAU * 2) : 1,
          s = swing(f, 1),
          x = lerp(-16 * abs(sin(t * 2.2)) * (1 - pose), 5 * swing(f, 2), home),
          y = lerp(-15 * abs(sin(t * 7)) * (1 - pose), -6 * abs(s), home);
        if (a < 4.4) this.notes(f, 9, 1.3, min(seg(go, 0, 0.3), 1 - seg(a, 4.2, 4.4)));
        else this.notes(f, 5, 0.55, seg(a, 4.8, 5.2));
        this.piano(f, x, y - 26 * hill(turn1), lerp(0.13 * sin(t * 7) * (1 - pose) - 0.09 * pose, 0.05 * s, home), {
          sx: abs(c) < 0.1 ? 0.1 : c,
          sy: 1 + lerp(0.07 * sin(t * 14) * (1 - pose), 0.035 * abs(s), home),
          keys: 1,
          jump: a < 4.4 ? 14 * abs(sin(t * 9)) : 5 * abs(swing(f, 0.5)),
          tick: lerp(sin(t * 9), swing(f, 1), home),
          look: -1,
          smile: 1,
          eye: pose > 0.3 ? 'glad' : 1
        });
        this.mice(f, a < 4.4 ? 1.5 * min(seg(go, 0, 0.25), 1 - seg(a, 4.2, 4.4)) : ease(seg(a, 4.9, 5.4)), a < 4.4);
        // the nocturnes have waited for this a long time as well
        if (a < 4.9) for (let i = 0; i < 6; i++) {
          const k = max(0, t * 0.7 - i * 0.12) % 1;
          if (k > 0) f.pic('page', 24 + 44 * sin(i * 2.3 + k * 3), 104 - 100 * k, { sx: 1.2 * cos(t * 6 + i), sy: 1.2, rot: t * 2 + i, a: min(1, k * 6, (1 - k) * 5) * (1 - seg(a, 4.4, 4.85)), tint: dyed(f, [0.75, 0.85, 1.4]) });
        }
      }
      startle(f, a, [98, 20], [46, 80]);
      f.shout('PLIM…', 60, 40, 15, a - 0.55, 0.65, { c: BLUE });
      f.shout('PLIM…', 74, 30, 15, a - 1.35, 0.55, { c: BLUE });
      f.shout('BUM!', 60, 34, 20, a - 2.15, 0.3, { c: YELLOW });
      f.shout('BUM BUM!', 58, 34, 22, a - 2.45, 0.3, { c: YELLOW });
      f.shout(pl() ? 'BUGI!' : 'BOOGIE!', 60, 28, 30, a - 2.8, 1.2, { c: RED });
      f.shout('TA-DAM!', 58, 30, 24, a - 4.4, 0.8, { c: PINK });
    }
  });

  // Everything the master of the house has thrown away gets used.
  secret('se-draft', {
    d: 6.2,
    left: 'mouse-run-0',
    noise: [[0, 'gasp', 0, 0.6], [1.0, 'pop', 0, 0.5], [1.15, 'pop', 1, 0.5], [2.5, 'creak', 1], [2.85, 'crumble', 0, 0.8], [3.15, 'whump'], [3.95, 'pop', 2], [4.1, 'pop', 3], [4.25, 'pop', 4], [5.1, 'whoosh', 0, 0.6]],
    say: { en: ['A first draft.', 'It flies rather well.'], pl: ['Pierwszy szkic.', 'Lata całkiem nieźle.'] },
    // who throws, where from, and how high they come up for it
    TEAM: [
      { x: 27, y: 62, n: 'penguin' },
      { x: 125, y: 62, n: 'cat' },
      { x: 53, y: 62, n: 'penguin' },
      { x: 151, y: 50, n: 'mouse' }
    ],
    // `d` steps after their last throw: up for the next one, and down again, quickly
    up: (d) => (d > 3.4 ? ease((d - 3.4) / 0.45) : d < 0.2 ? 1 : d < 0.6 ? lerp(1, -1, (d - 0.2) / 0.4) : d < 1.3 ? -1 : d < 1.8 ? lerp(-1, 0, (d - 1.3) / 0.5) : 0),
    ball(f, x, y, r, rot) {
      oval(f, x, y + 0.6, r * 2.3, r * 2.1, [0.2, 0.2, 0.3], 0.5);
      f.pic('lump-0', x, y, { sx: r / 5.2, sy: r / 3.6, rot, crop: [-6, -5, 7, 5] });
      for (let i = 0; i < 3; i++) f.g.line(x + r * 0.55 * cos(rot + i * 2.1), y + r * 0.5 * sin(rot + i * 2.1), x - r * 0.3 * cos(rot + i * 2.1 + 0.7), y - r * 0.3 * sin(rot + i * 2.1 + 0.7), 0.8, dyed(f, [0.42, 0.42, 0.5]), 0.7 * f.here);
    },
    // Everybody in their trench. `h(i)` is how far they are out of it, `o` a stack of paper that will not stand still.
    trench(f, h, o) {
      const q = o || {},
        s = f.here;
      for (const i of [0, 2]) {
        const { x } = this.TEAM[i],
          k = h(i);
        // (all the way down there is nothing to be seen of them)
        if (k > -1) f.pic(k > 0.5 ? 'penguin-flap-0' : 'penguin-walk-0', x + (q.x ? q.x(i) : 0), 113 - 15 * k, { sx: 1.3, sy: 1.3, rot: q.shake ? 0.02 * sin(f.now * 60 + i) : 0 });
        f.pic('hat-pot', x + (q.x ? q.x(i) : 0) + (k > 0.5 ? 4 : 2), (k > 0.5 ? 59.5 : 65.5) - 15 * k, { sx: 0.86, sy: 0.8, rot: i ? -0.1 : 0.1 });
      }
      tomes(f, 39, 4, 1.38);
      // (the lamp has been moved to safety)
      piece(f, [60.5, 48, 85, 81.4], 52.3, 0, { a: s });
      if (q.lean || q.gone) piece(f, [60.5, 42, 84.5, 81.6], 79.5, 0);
      const c = h(1);
      if (q.out) q.out();
      else f.pic(c > 0.5 ? 'cat-meow' : 'cat-sit-0', this.TEAM[1].x + (q.x ? q.x(1) : 0), 108 - (c > 0 ? 9 : 24) * c, { sx: -1.62, sy: 1.62 });
      f.pic('hat-bowler', this.TEAM[1].x - 3 + (q.x ? q.x(1) : 0), 54 - (c > 0 ? 9 : 24) * c, { sx: -0.98, sy: 0.92, rot: 0.1 });
      piece(f, [85.4, 81, 168, 114]);
      cut(f, [[88.6, 64, 118.8, 65, 117.6, 83, 88.8, 82.6], [99.4, 48.6, 112.6, 48.8, 111, 66, 98.4, 66]], -(f.slid || 0));
      this.pile(f, q.lean || 0, q.gone || 0);
      const m = h(3);
      // (and one of them on top of it)
      if (!q.gone) f.pic(m > 0.4 ? 'mouse-peek-2' : 'mouse-peek-0', this.TEAM[3].x + (q.x ? q.x(3) : 0) + 26 * (q.lean || 0), 55 - 5 * max(0, m), { sx: -1.8, sy: 1.8 * (m < 0 ? 1 + 0.35 * m : 1), rot: -0.5 * (q.lean || 0) });
    },
    // The work of eleven years. The higher up, the less it cares for the desk.
    pile(f, lean, gone) {
      if ((!lean && !gone) || gone >= 1) return;
      const n = 6;
      for (let i = 0; i < n; i++) {
        const y1 = 82.4 - (i * 34.4) / n,
          y0 = y1 - 34.4 / n - 0.3,
          at = (k) => 30 * lean * (k / n) ** 1.7 + 1.6 * sin(f.now * 21 + k) * min(1, abs(lean) * 4) - (f.slid || 0);
        const p = f.art.patch('day' + (f.near ? '@' : ':') + f.id);
        if (!p) return;
        const U = (v) => p.u0 + ((p.u1 - p.u0) * (v - p.x0)) / (p.x1 - p.x0),
          V = (v) => p.v0 + ((p.v1 - p.v0) * (v - p.y0)) / (p.y1 - p.y0),
          [r, u, b] = f.tint,
          l = i === n - 1 ? [142.4, 150] : [140.6, 162.4];
        f.g.face(p.t, l[0] + at(i + 1), y0, U(l[0]), V(y0), l[1] + at(i + 1), y0, U(l[1]), V(y0), l[1] + at(i), y1, U(l[1]), V(y1), l[0] + at(i), y1, U(l[0]), V(y1), r, u, b, 1 - gone, 0, 0);
      }
    },
    // One in the air on every beat.
    volley(f, late) {
      const n = turn(f, 1),
        k = beat(f, 1);
      for (let j = 0; j < 3; j++) {
        // (after the great avalanche they have to begin again)
        if (late === undefined && (k + j) * STEP > since(f, this.d)) continue;
        const i = nth(n - j, 4),
          a = k + j,
          { x, y } = this.TEAM[i],
          way = i % 2 ? -1 : 1,
          q = a / 1.5,
          to = i % 2 ? 12 + 9 * (i % 3) : 158 - 5 * i,
          X = lerp(x + way * 8, to, min(1, q)),
          Y = lerp(y - 12, 70, min(1, q)) - 34 * hill(min(1, q)) + (q > 1 ? 60 * (q - 1) ** 2 * 4 : 0) + (late ? 250 * late * late : 0);
        if (Y > 138) continue;
        const z = (1 - seg(Y, 111, 138)) * min(1, 0.25 + a * 6);
        // (the mouse writes the better sentences)
        if (i === 3) f.pic('paperbird-' + [0, 1, 2, 1][floor(f.now * 14) & 3], X, min(110, Y), { sx: -1.7 * z, sy: 1.7 * z, rot: -0.35 * cos(PI * min(1, q)) });
        else {
          for (let e = 1; e < 4 && q < 1; e++) f.g.line(X - way * e * 7, Y + e * (q < 0.5 ? 5 : -4), X - way * (e * 7 + 4), Y + e * (q < 0.5 ? 6.5 : -5), 1.8, [1.2, 1.2, 1.1], (0.5 - e * 0.12) * f.here);
          this.ball(f, X, min(111, Y), 6.8 * z, a * 5 * way);
        }
      }
    },
    cast(f) {
      const c = beat(f, 4) * 4;
      this.trench(f, (i) => this.up(nth(c - i, 4)));
      this.volley(f);
    },
    // Snow, in a manner of speaking.
    heap(f, k, a) {
      if (k <= 0) return;
      const c = dyed(f, [1.02, 0.98, 0.9]);
      for (const [n, x, w, h] of [[1, 84, 2.9, 2.2], [2, 28, 2.4, 2.9], [0, 146, 2.5, 3.2], [2, 104, 2.4, 2.1]]) f.pic('mound-' + n, x, 114 + 44 * (1 - k), { sx: w, sy: h * k, tint: c });
      slab(f, [0, 112 + 44 * (1 - k), W, 112 + 44 * (1 - k), W, 126, 0, 126], [0.8, 0.77, 0.72]);
      for (let i = 0; i < 9; i++) {
        const x = 5 + ((i * 47) % 160),
          y = 114 - (x < 62 ? 34 * hill((x + 26) / 108) : x > 118 ? 34 * hill((x - 102) / 88) : 26) + ((i * 31) % 38) + 44 * (1 - k);
        if (y < 124) f.pic('page', x, y, { sx: 1.7 * (i % 2 ? 1 : -1), sy: 1.5, rot: i * 1.9 + 0.05 * sin(a * 5 + i) });
      }
    },
    // Four heads out of the snow, and then back to where they belong: over the wall, in one jump.
    // `behind`: those who have got across already (the cat, or everybody else).
    heads(f, a, behind, puss) {
      [[25, 132, 'penguin-flap-0', 1.35, 0], [58, 134, 'penguin-flap-0', 1.35, 2], [100, 130, 'cat-happy', 1.75, 1]].forEach(([x, y, n, s, who], i) => {
        const k = over(seg(a, 3.9 + i * 0.14, 4.1 + i * 0.14)),
          q = seg(a, 5.02 + i * 0.09, 5.5 + i * 0.09),
          cat = i > 1,
          x1 = lerp(x, this.TEAM[who].x, q),
          y1 = lerp(y - 33 * k - (a > 4.5 ? 4 * abs(sin(a * 9 + i)) : 0), cat ? 132 : 128, q) - (cat ? 37 : 40) * hill(q),
          z = lerp(s, cat ? 1.62 : 1.3, q);
        if (k <= 0 || q >= 1 || q > 0.5 !== behind || (behind && cat !== puss)) return;
        f.pic(n, x1, y1, { sx: (cat ? -1 : 1) * z, sy: z, rot: 0.08 * sin(a * 9 + i) });
        // not everybody has noticed what they are wearing
        f.pic('page', x1 + [5, 5, -6][i], y1 - [59, 59, 58][i] * (z / s), { sx: 1.5, sy: 0.85, rot: 1.45 });
      });
    },
    // The mouse has got a flag. It stays where it is, and the novel grows back underneath.
    flag(f, a, gone, m) {
      const k = over(seg(a, 4.32, 4.52)),
        q = ease(seg(a, 5.0, 5.7)),
        x = lerp(142, 151, q),
        y = lerp(110 - 28 * k - (a > 4.5 ? 4 * abs(sin(a * 9 + 3)) : 0) * (1 - q), 55, a > 5.5 ? 1 - gone : 0),
        z = lerp(2.5, 1.8, q),
        l = 1 - seg(a, 5.0, 5.28);
      if (k <= 0) return;
      if (l > 0) {
        const w = 3 * sin(a * 11) * l;
        rod(f, x + 9, y - 4, x + 9 + 3 * l, y - 4 - 46 * l, 1.7, lin('#a5713a'));
        slab(f, [x + 9 + 3 * l, y - 4 - 46 * l, x + 9 - 23 * l, y - 4 - 44 * l + w, x + 9 - 22 * l, y - 4 - 27 * l + w, x + 9 + 2 * l, y - 4 - 29 * l], WHITE);
      }
      f.pic(a < 5.35 ? 'mouse-peek-2' : 'mouse-peek-0', x, y, { sx: -z, sy: z * lerp(1, 1 + 0.35 * min(0, m), q), rot: 0.08 * sin(a * 9 + 3) * (1 - q) });
    },
    oops(f, a, u) {
      const c0 = beat({ now: f.hit }, 4) * 4,
        hide = seg(a, 0.95, 1.15),
        look = seg(a, 1.55, 1.75),
        lean = a < 2.1 ? 0 : a < 2.85 ? 0.22 * jelly(a - 2.1, 9, -1.2) : 0.5 + 3 * seg(a, 2.85, 3.1),
        gone = a > 5.55 ? 1 - ease(seg(a, 5.55, 5.9)) : seg(a, 2.95, 3.12),
        fall = a - 2.9,
        up = ease(seg(a, 2.95, 3.35)) * (1 - ease(seg(a, 5.0, 5.6))),
        home = a > 5;
      f.room({ y: 2.2 * jelly(a - 3.2, 38, 7) });
      const old = (i) => this.up(nth(c0 - i, 4)),
        now = (i) => this.up(nth(beat(f, 4) * 4 - i, 4)),
        h = (i) => {
          if (home) return lerp(-1, now(i), seg(a, 5.68, 6.2));
          if (a > 2.95) return -1;
          return lerp(old(i), look > 0 ? -1 + 0.72 * look : -1.35, hide);
        };
      this.heads(f, a, true, false);
      this.trench(f, h, { lean: home ? (gone > 0 ? 0.001 : 0) : gone < 1 ? lean : 0, gone, shake: a > 2.3 && a < 2.95, out: a > 3.4 && a < 5.68 && (() => this.heads(f, a, true, true)) });
      if (a < 1.5) {
        // (paper that has been thrown before anybody was looking hangs in the air for a moment)
        still(f, () => this.volley(f, seg(a, 0.85, 1.5) * 0.65));
      }
      startle(f, a, [40, 44], [125, 30]);
      f.shout(pl() ? 'KTO, MY?' : 'WHO, US?', CX - 8, 34, 19, a - 1.6, 0.75, { c: GREEN });
      f.shout(pl() ? 'OJ…' : 'UH-OH…', 122, 26, 17, a - 2.42, 0.5, { c: BLUE });
      this.heads(f, a, false);
      if (gone > 0) this.flag(f, a, gone, h(3));
      // Here comes the rest of the novel.
      this.heap(f, up, a);
      if (fall > 0 && fall < 1.25)
        for (let i = 0; i < 9; i++) {
          const t = fall - 0.032 * i,
            k = t / 0.8;
          if (k > 0 && k < 1) f.pic('page', lerp(150, 4 + ((i * 53) % 150), ease(k)), 58 - 46 * hill(k) * (0.5 + f.r(i, 1)) + 46 * k * k, { sx: 1.8 * cos(t * 9 + i), sy: 1.8, rot: t * 6 + i });
        }
      // and back on the desk with it, before anybody asks
      if (a > 5.0 && a < 5.95)
        for (let i = 0; i < 9; i++) {
          const k = seg(a, 5.0 + i * 0.04, 5.55 + i * 0.04);
          if (k > 0 && k < 1) f.pic('page', lerp(8 + ((i * 53) % 146), 151, ease(k)), lerp(96, 72 - i * 2, k) - 40 * hill(k), { sx: 1.4 * cos(k * 8 + i), sy: 1.4 * (1 - 0.6 * k), rot: k * 7 + i });
        }
      f.shout(pl() ? 'SZUUUP!' : 'WHOOOSH!', CX, 30, 30, a - 3.0, 0.85, { c: RED });
      f.shout(pl() ? 'REMIS!' : 'A DRAW!', CX, 34, 25, a - 4.35, 0.85, { c: YELLOW });
    }
  });

  // One does not look into a salon.
  secret('se-wig', {
    d: 6.6,
    left: 'duckling-walk-0',
    size: 2.4,
    noise: [[0, 'gasp', 0, 0.6], [0.36, 'curtain'], [0.95, 'snap', 0], [1.3, 'hair', 0, 0.7], [1.65, 'snap', 1], [2.1, 'spray'], [2.6, 'cluck', 1], [3.32, 'tada'], [5.2, 'whump', 0, 0.5], [5.4, 'giggle', 1]],
    say: { en: ['Don’t look!', 'It isn’t finished yet.'], pl: ['Nie patrzeć!', 'Fryzura jeszcze nieskończona.'] },
    Z: 1.12,
    // [what, x and y from the middle of the face, how big]
    LOOKS: [
      ['wig-0', 0, -13, 1.35],
      ['hat-lamp', 0, -20, 1.35],
      ['wig-1', 0, -13, 1.35],
      ['hat-hen-0', 0, -21, 1.25],
      ['hat-diver', 0, 1, 1.75],
      ['hat-cake', 0, -21, 1.3]
    ],
    model(f, o) {
      const q = o || {},
        z = this.Z,
        { g } = f;
      foot(f, 50, 113, 30);
      g.push();
      g.move(50, 113);
      g.turn(q.rot || 0);
      g.scale(q.sx || 1, q.sy || 1);
      f.pic('unicorn-look', 0, 0, { sx: z, sy: z });
      if (q.wear) q.wear(17 * z, -47 * z);
      g.pop();
    },
    salon(f, o) {
      const q = o || {},
        s = swing(f, 1),
        x = q.x || 0;
      foot(f, 122 + x, 113, 18);
      f.pic(q.n || 'penguin-flap-0', 122 + x, 113 - (q.hop || 0), { sx: -1.3, sy: 1.3 * (q.sy || 1), rot: 0.04 * s });
      const z = q.dry || 0;
      if (z > 0) {
        const w = 0.12 * sin(f.now * 9);
        f.pic('dryer', 99 + x + 16 * (1 - z), 70 + 2 * s + 16 * (1 - z), { sx: 0.95 * z, sy: 0.95 * z, rot: w + 1.2 * (1 - z) });
        for (let i = 0; i < 4; i++) {
          const k = (f.now * 2.4 + i * 0.25) % 1;
          f.g.line(96 + x - 14 * k, 68 + (i - 1.5) * (3 + 6 * k), 86 + x - 14 * k, 67 + (i - 1.5) * (4.4 + 7 * k), 1.8, [1.3, 1.35, 1.45], 0.75 * hill(k) * f.here * z * z, 0, 0.4);
        }
      }
      foot(f, 150, 113, 10);
      f.pic('duckling-walk-' + (q.duck || 0), 150, 113 - (q.jump || 0), { sx: -2.3, sy: 2.3, rot: q.no || 0 });
    },
    // What is being tried on. It comes from above, and is on its way until `on`.
    look(f, X, Y, on) {
      const k = beat(f, 4),
        [name, x, y, s] = this.LOOKS[nth(turn(f, 4), 6)],
        off = seg(k, 0.88, 1);
      f.pic(name, X + x + 90 * off * off, Y + y - 68 * (1 - min(on, over(seg(k, 0, 0.12)))) - 34 * hill(off * 0.6), { sx: s, sy: s, rot: 5 * off * off, a: 1 - seg(off, 0.7, 1) });
    },
    dry: (k) => ease(min(seg(k, 0.02, 0.09), 1 - seg(k, 0.36, 0.43))),
    cast(f) {
      const k = beat(f, 4),
        no = seg(k, 0.45, 0.78);
      this.model(f, {
        rot: 0.03 * swing(f, 1),
        ...(k < 0.4 ? { sy: 1 - 0.07 * hill(seg(k, 0.08, 0.2)) } : {}),
        wear: (X, Y) => this.look(f, X, Y, 1)
      });
      this.salon(f, { n: k > 0.4 && k < 0.85 ? 'penguin-walk-0' : 'penguin-flap-0', no: 0.3 * sin(no * TAU * 2) * (no < 1 ? 1 : 0), dry: this.dry(k) });
      if (k < 0.2) for (let i = 0; i < 3; i++) twinkle(f, 40 + i * 28, [40, 22, 46][i], k * 2 - i * 0.08);
      f.shout(pl() ? 'NIE.' : 'NO.', 140, 60, 17, (k - 0.48) * 2, 0.65, { c: BLUE });
    },
    // The curtain of the house. Whatever is going on behind it has elbows.
    drape(f, k, push) {
      const name = 'drape-' + f.id,
        z = lerp(0.107, 1, k),
        l = push || [],
        at = (x, left) => {
          let X = left ? x * z : W - (W - x) * z;
          for (const [c, p] of l) {
            const v = (x - c) / 15;
            X += 13 * p * v * exp(-v * v);
          }
          return X;
        };
      // (in one piece wherever nobody is leaning against it)
      const near = (x) => l.some(([c]) => x > c - 34 && x < c + 27);
      for (let i = 0; i < 24; ) {
        let j = i + 1;
        while (j < 24 && j !== 12 && !near(i * 7) && !near(j * 7)) j++;
        const x0 = i * 7,
          x1 = j * 7,
          a = at(x0, i < 12),
          b = at(x1, i < 12),
          s = (b - a) / (x1 - x0);
        f.pic(name, a - x0 * s, 0, { sx: s + 0.004, crop: [x0, 0, x1, H] });
        i = j;
      }
      for (const [c, p, y] of l) {
        soft(f, c + 9, y + 5, 40, 58, INK, 0.5 * p);
        soft(f, c - 3, y - 3, 36, 52, [1.5, 0.35, 0.6], 0.62 * p);
        soft(f, c - 7, y - 9, 15, 22, [2, 1, 1.2], 0.5 * p);
      }
    },
    oops(f, a) {
      const key = f.away === undefined ? 0 : ease(seg(f.now - f.away, 0.2, 0.55)),
        shut = (a < 1.5 ? over(seg(a, 0.36, 0.62)) : 1 - ease(seg(a, 3.2, 3.42))) * (1 - key),
        show = a > 1.5,
        tip = a - 4.75,
        fall = seg(a, 4.95, 5.25),
        end = ease(seg(a, 6.1, 6.32));
      f.room();
      if (shut >= 1) {
        // (nobody can see them now)
      } else if (!show) {
        still(f, () => this.cast(f));
      } else {
        // All of it. At once.
        const w = 0.03 * sin(a * 5) + 0.05 * jelly(a - 3.35, 15, 3),
          bow = 1 - 0.1 * (1 - fall);
        this.model(f, {
          rot: w,
          sy: fall < 1 ? bow : 1 - 0.1 * jelly(a - 5.25, 20, 5),
          wear: (X, Y) => {
            if (a > 6.12) this.look(f, X, Y, over(seg(a, 6.12, 6.5)));
            // Down it comes: the wig to one, the cake to another, and the hen has wings.
            const t = fall * fall,
              u = max(0, a - 4.95),
              lean = 0.14 * (tip > 0 ? hill(min(1, tip / 0.4)) : 0);
            if (u < 0.7) f.pic('hat-hen-' + (u > 0 ? floor(a * 16) & 1 : a % 0.9 > 0.6 ? 1 : 0), X + 4 + 5 * sin(a * 6 - 0.4) + 8 * lean / 0.14 + 40 * u, Y - 49 - 60 * u - 160 * u * u, { sx: 0.68, sy: 0.62, rot: 0.14 * sin(a * 6 - 0.4) + lean });
            if (fall >= 1) return;
            f.g.push();
            f.g.move(lerp(X, 67.5, t), lerp(Y, -38.8, t) - 26 * hill(fall));
            f.g.turn(0.9 * sin(PI * t) + lean);
            f.pic('wig-1', 0, -13 * lerp(1, 0.68, t), { sx: 1.35 * lerp(1, 0.68, t), sy: 1.3 * lerp(1, 0.7, t) });
            f.g.pop();
            f.pic('hat-cake', lerp(X + 3 + 3 * sin(a * 6) + 5 * lean / 0.14, 96, t), lerp(Y - 37, -39, t) - 34 * hill(fall), { sx: lerp(1.05, 0.8, t), sy: lerp(0.95, 0.8, t), rot: lerp(0.08 * sin(a * 6) + lean, -0.1, t) });
          }
        });
        const suits = fall >= 1 && end < 1,
          up = a > 3.4 && a < 4.7;
        this.salon(f, { dry: this.dry(beat(f, 4)) * seg(a, 6.3, 6.55), n: suits ? 'penguin-walk-0' : 'penguin-flap-0', hop: up ? 7 * abs(sin(a * 8)) : 0, jump: up ? 12 * abs(sin(a * 9)) : 0, sy: suits ? plop(a - 5.25, 0.3).sy : 1, duck: up ? floor(a * 10) & 3 : 0 });
        if (suits) {
          // It has found somebody it suits.
          const s = plop(a - 5.25, 0.3).sy;
          f.pic('wig-1', 117.5, 113 - 42 * 1.3 * s + 7, { sx: 0.92 * (1 - end), sy: 0.92 * s * (1 - end) });
          f.pic('hat-cake', 146, 74, { sx: 0.8 * (1 - end), sy: 0.8 * plop(a - 5.25, 0.3).sy * (1 - end), rot: -0.1 });
          for (let i = 0; i < 2; i++) f.bit('heart', 74 + 14 * i, 40 - 26 * seg(a, 5.35 + i * 0.15, 6.2) - i * 5, 12, [1.9, 0.5, 0.8], hill(seg(a, 5.35 + i * 0.15, 6.2)));
        }
        cloud(f, 122, 70, (a - 6.0) * 1.35, 0.95);
        if (a > 3.3 && a < 4.6) for (let i = 0; i < 4; i++) twinkle(f, [30, 92, 58, 104][i], [30, 24, 12, 52][i], ((a - 3.3 + i * 0.17) % 0.65) * 0.95);
      }
      if (shut > 0) {
        const thud = [[0.9, 46, 74], [1.3, 118, 56], [1.62, 72, 88], [1.95, 36, 46], [2.3, 108, 92], [2.62, 62, 42], [2.9, 96, 70]],
          l = a > 0.7 ? thud.map(([t, x, y]) => [x, a > t && a < t + 0.42 ? hill((a - t) / 0.42) * 1.15 * (1 - key) : 0, y]).filter((q) => q[1] > 0.02) : [];
        this.drape(f, shut, l);
        // what is left over comes over the top
        if (a > 0.9 && a < 3.2)
          f.bits(8, (a - 1.0) % 0.75, a < 1.75 ? 60 : a < 2.5 ? 108 : 80, 14, 60, (i, x, y, r, s) => (i % 2 ? f.bit('daisy', x, y, 9 * s, [1.5, 1.4, 1.2], 1, { rot: r }) : f.pic('puff-' + (i % 3), x, y, { sx: 0.4 * s, sy: 0.4 * s, rot: r, tint: [[1.6, 0.8, 1.1], [0.8, 1.1, 1.6]][(i >> 1) & 1] })));
        f.shout(pl() ? 'NIE PATRZEĆ!' : 'DON’T LOOK!', CX, 50, 23, a - 0.62, 0.95, { c: YELLOW });
        f.shout(pl() ? 'CIACH!' : 'SNIP!', 48, 78, 17, a - 1.62, 0.45, { c: BLUE });
        f.shout(pl() ? 'PSSSYT!' : 'PSSSHT!', 114, 60, 18, a - 2.1, 0.5, { c: GREEN });
        f.shout('KO?!', 74, 34, 19, a - 2.62, 0.5, { c: PINK });
      }
      startle(f, a, [92, 26], [140, 60]);
      f.shout('TA-DAM!', 120, 30, 25, a - 3.36, 1.1, { c: RED });
      f.shout(pl() ? 'PASUJE CI!' : 'IT SUITS YOU!', 58, 26, 18, a - 5.3, 0.75, { c: PINK });
    }
  });

  // Eleven all, for the last six years.
  secret('se-pong', {
    d: 6.2,
    left: 'duckling-walk-0',
    size: 2.2,
    noise: [[0, 'clank', 0, 0.5], [0.62, 'gulp'], [1.35, 'hic', 0], [1.55, 'clank', 0, 0.6], [1.95, 'hic', 1], [2.5, 'hic', 0], [2.95, 'burp'], [3.05, 'patter'], [4.72, 'hic', 1, 0.6], [5.0, 'pop', 2]],
    say: { en: ['Still eleven all.', 'The substitutes are doing their best.'], pl: ['Wciąż po jedenaście.', 'Rezerwowi robią, co mogą.'] },
    // The umpire. Made of china, but not blind.
    eyes(f, x, y, o) {
      const q = o || {};
      for (const [X, Y] of [[81.3, 57.9], [86.5, 57.9]]) {
        const t = q.spin === undefined ? atan2(y - Y, x - X) : q.spin * (X > 84 ? -1 : 1);
        f.g.push();
        f.g.m[4] -= f.slid || 0;
        oval(f, X, Y, 5.6, 6.4 * (q.wide || 1), INK);
        oval(f, X, Y, 4.9, 5.7 * (q.wide || 1), lin('#ecd94a'));
        oval(f, X + 1.15 * cos(t), Y + 1.15 * sin(t), 2.5, 3.3, BLACK);
        f.g.pop();
      }
    },
    // Chalk, five and five and one, on both sides.
    score(f) {
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      for (const x of [62, 88.5])
        for (let i = 0; i < 11; i++) {
          const n = floor(i / 5),
            j = i % 5,
            X = x + n * 9 + j * 1.8;
          if (j === 4) f.g.line(x + n * 9 - 1.2, 28, x + n * 9 + 6.6, 20, 0.9, dyed(f, WHITE), 0.85 * f.here);
          else f.g.line(X, 18 + 0.4 * f.r(i, 3), X + 0.4, 30, 0.9, dyed(f, WHITE), 0.85 * f.here);
        }
      f.g.pop();
    },
    // To and fro in two steps: over the net, once on the table, and into the pan.
    ball(f, off) {
      const k = beat({ now: f.now + (off || 0) }, 4) * 2,
        way = k < 1 ? 1 : -1,
        q = k % 1,
        p = q < 0.62 ? q / 0.62 : (q - 0.62) / 0.38,
        x = q < 0.62 ? lerp(-44, 24, p) : lerp(24, 45, p),
        y = q < 0.62 ? lerp(66, 81, p) - 27 * hill(p) : lerp(81, 66, p) - 5 * hill(p);
      return { x: 84 + way * x, y, way, q };
    },
    dot(f, x, y, r) {
      oval(f, x, y, r * 2.4, r * 2.4, INK);
      oval(f, x, y, r * 2, r * 2, WHITE);
    },
    // The one on the left (0) and the one on the right (1). `hit` is how long ago they have had the ball.
    player(f, i, hit, o) {
      const q = o || {},
        s = i ? -1 : 1,
        x = (i ? 145 : 23) + (q.x || 0),
        v = hill(seg(hit, -0.35, 0.35));
      foot(f, x, 113, 19);
      f.pic(q.n || (v > 0.15 ? 'penguin-flap-0' : 'penguin-walk-0'), x, 113 - (q.hop || 0) - 4 * v, { sx: 1.36 * s * (q.sx || 1), sy: 1.36 * (q.sy || 1), rot: s * (0.1 * v + (q.rot || 0)) });
      // (with an egg in it, for in between)
      f.pic('pan', x + s * (16 + 3 * v), 66 + (q.pan || 0) - (q.hop || 0) - 2 * v, { sx: 0.62 * s, sy: 0.72, rot: s * (1.35 - 0.75 * v + (q.drop || 0)) });
    },
    crowd(f, x, o) {
      const q = o || {};
      [[50, 1.7], [70, 1.7], [98, 1.7], [118, 1.7]].forEach(([X, z], i) => {
        const up = q.up ? q.up(i) : 0;
        foot(f, X, 114, 9);
        f.pic('duckling-walk-' + (up > 1 ? 1 + (i & 1) : 0), X, 114.5 - up, { sx: (x > X ? 1 : -1) * z, sy: z, rot: q.rot ? q.rot(i) : 0 });
      });
    },
    cast(f) {
      const b = this.ball(f),
        since = (i) => {
          const k = beat(f, 4) * 2;
          return i ? min(abs(k - 1), 1) : min(k, 2 - k);
        };
      this.score(f);
      this.eyes(f, b.x, b.y);
      this.player(f, 0, since(0));
      this.player(f, 1, since(1));
      for (let i = 1; i < 4; i++) {
        const e = this.ball(f, -0.035 * i);
        oval(f, e.x, e.y, 7 - i, 7 - i, WHITE, 0.32 - 0.07 * i);
      }
      this.dot(f, b.x, b.y, 4);
      this.crowd(f, b.x, { up: () => 2 * abs(swing(f, 1)) });
    },
    // One of many: up out of the beak, to and fro between the walls, and after a while quite still.
    hail(f, i, t) {
      if (t < 0) return null;
      // (where it is going to lie in the end, by way of one wall or both)
      const end = (i * 37 + 9) % 146,
        m = nth(lerp(22, i % 2 ? 292 - end : 292 + end, 1 - exp(-t * 1.3)), 292),
        x = 11 + (m < 146 ? m : 292 - m),
        h = 100 * exp(-t * 0.75) * (0.55 + 0.5 * f.r(i, 2)),
        w = t * (2.6 + f.r(i, 3)) + 0.7;
      return [x, 111 - (t > 3.4 ? 0 : h * abs(sin(w)))];
    },
    oops(f, a) {
      const old = { now: f.hit },
        b = this.ball(old),
        gulp = seg(a, 0.3, 0.66),
        hics = [1.35, 1.95, 2.5],
        burst = a - 2.95,
        last = hics.filter((t) => a > t).pop(),
        jump = last && a < 2.95 ? hill((a - last) / 0.34) : 0,
        cat = a - 4.72,
        home = seg(a, 5.3, 6.2);
      f.room({ y: burst > 0 && burst < 1.3 ? 1.1 * sin(a * 50) * (1 - burst / 1.3) : 0 });
      this.score(f);
      // where the only honest one in this room is looking
      const at = a < 0.66 ? [b.x, b.y] : a < 2.95 ? [23, 68] : home > 0.2 ? [this.ball(f).x, 70] : [84, 130];
      this.eyes(f, at[0], at[1], burst > 0 && cat < 0 && burst < 1.5 ? { spin: a * 15, wide: 1.1 } : cat > -0.35 && cat < 0.5 ? { wide: 1.25 } : {});
      if (cat > 0 && cat < 0.4) oval(f, 84 - (f.slid || 0), 61.6, 3.4 * hill(cat / 0.4), 4 * hill(cat / 0.4), [0.5, 0.06, 0.1]);
      const full = a > 0.66 && a < 2.95;
      this.player(f, 0, a < 0.3 ? 1 : 9, {
        hop: 12 * jump + (burst > 0 && burst < 0.9 ? 5 : 0),
        n: a < 0.66 ? 'penguin-walk-0' : burst > 0 && burst < 0.9 ? 'penguin-flap-1' : jump > 0.2 ? 'penguin-flap-1' : 'penguin-walk-0',
        sx: full ? 1.12 + 0.1 * jelly(a - 0.66, 20, 4) + 0.05 * hics.filter((t) => a > t).length : 1,
        sy: full ? 0.97 + 0.1 * jump : 1,
        rot: burst > 0 && burst < 0.9 ? -0.3 : 0,
        pan: a > 0.66 && home <= 0 ? 6 : 0,
        drop: a > 0.66 && home <= 0 ? 0.5 : 0
      });
      this.player(f, 1, 9, { n: burst > 0 && burst < 1.3 ? 'penguin-bow' : 'penguin-walk-0', hop: a > 1.35 && a < 2.95 ? 5 * jump : 0, drop: burst > 0 && burst < 1.4 ? -0.6 : 0, pan: burst > 0 && burst < 1.4 ? -14 : 0 });
      // The one everybody has been watching ...
      if (a < 0.66) {
        const x = lerp(b.x, 30, ease(gulp)),
          y = lerp(b.y, 77, gulp) - 34 * hill(gulp);
        this.dot(f, x, y, 4);
      }
      // ... and those that were already in there.
      hics.forEach((t, i) => {
        for (let j = 0; j <= i; j++) {
          const k = (a - t - 0.1 * j) / 0.75;
          if (k > 0 && k < 1) this.dot(f, lerp(33, k < 0.5 ? 210 : 60, k), lerp(74, 62, k) - (30 + 16 * j) * hill(k * 1.6 > 1 ? 1 - (k * 1.6 - 1) * 1.6 : k * 1.6), 4);
        }
      });
      if (burst > 0) {
        for (let i = 0; i < 16; i++) {
          const p = this.hail(f, i, burst - 0.04 * i);
          if (p) this.dot(f, p[0] + (home > 0 ? (p[0] > 84 ? 1 : -1) * 190 * home * home : 0), p[1], 4);
        }
      }
      // It comes to the best of umpires.
      if (cat > 0.08) {
        const b1 = this.ball(f),
          k = seg(cat, 0.08, 0.62),
          y = lerp(62, 81, k * k),
          hop = seg(a, 5.34, 5.75),
          l = ease(seg(a, 5.4, 6.1));
        this.dot(f, lerp(84, b1.x, l), lerp(y - 12 * hill(hop) * (l < 1 ? 1 : 0), b1.y, l), 4);
      }
      this.crowd(f, a < 0.3 ? b.x : a < 2.95 ? 20 : a < 4.7 ? 84 + 60 * sin(a * 7) : home > 0.5 ? this.ball(f).x : 84, { up: (i) => (burst > 0 && burst < 1.6 ? 13 * abs(sin(a * 9 + i)) : home > 0 ? 2 * abs(swing(f, 1)) * home : 3 * jump), rot: (i) => (burst > 0 && burst < 1.6 ? 0.2 * sin(a * 11 + i) : 0) });
      startle(f, a, [23, 46], [146, 46]);
      f.shout(pl() ? 'GLUP!' : 'GULP!', 46, 46, 20, a - 0.68, 0.55, { c: YELLOW });
      hics.forEach((t, i) => f.shout(pl() ? 'HYK!' : 'HIC!', 50 + i * 5, 42 - i * 2, 17 + i * 4, a - t, 0.42, { c: [GREEN, BLUE, PINK][i] }));
      f.shout(pl() ? 'SERWIS!' : 'SERVICE!', CX, 28, 30, a - 3.0, 0.95, { c: RED });
      f.shout(pl() ? 'HYK.' : 'HIC.', 110, 52, 15, cat, 0.6, { c: GREEN });
    }
  });

  // They do need light. Nobody has said which kind.
  secret('se-disco', {
    d: 6.6,
    left: 'mouse-run-0',
    noise: [[0, 'gasp', 0, 0.5], [0.3, 'lampon'], [1.5, 'step', 0], [1.9, 'step', 1], [2.25, 'step', 0], [2.7, 'trumpet', 70], [3.22, 'gulp'], [3.75, 'trumpet', 75], [3.85, 'spin', 0, 0.8], [5.15, 'hic', 1]],
    say: { en: ['Photosynthesis.', 'This is what it looks like when nobody is watching.'], pl: ['Fotosynteza.', 'Tak to wygląda, kiedy nikt nie patrzy.'] },
    HUES: [[1.9, 0.25, 0.9], [0.25, 1.1, 1.9], [1.8, 1.3, 0.2], [0.4, 1.7, 0.5], [1.1, 0.4, 1.9]],
    // Everybody who lives on that shelf, cut out along their leaves.
    POTS: [
      { x: 112.6, y: 43.9, l: [[108.6, 37, 117.2, 37, 115.4, 44, 110, 44], [106, 30.6, 118, 26.6, 122, 36, 107.6, 37.4]] },
      { x: 127, y: 43.9, l: [[123, 37, 131, 37, 129.8, 44, 124, 44], [121.6, 24, 131.4, 24, 131.8, 37.6, 122.2, 37.6], [124.6, 20.4, 128.4, 20.4, 131, 25, 122.4, 25], [119, 27.6, 123, 30, 123, 34, 119, 33.4], [130.8, 26, 134.8, 26, 134.8, 32.6, 130.8, 33]] },
      { x: 141, y: 43.9, l: [[136.4, 37, 145.4, 37, 143.6, 44, 137.8, 44], [135.4, 26, 147.4, 26, 144.6, 37.6, 137.4, 37.6]] },
      { x: 132.5, y: 77.6, l: [[131.6, 58, 133.4, 58, 136, 67, 129, 67], [128.8, 66.4, 136.4, 66.4, 136, 71, 129, 71], [127.4, 70, 137.8, 70, 137, 77.8, 128.6, 77.8]] },
      { x: 143, y: 77.6, l: [[139.8, 68.6, 146, 68.6, 146, 73, 139.6, 73], [140.4, 72.4, 145.6, 72.4, 144.6, 77.8, 141.2, 77.8]] },
      { x: 149.4, y: 77.6, l: [[146.8, 68.6, 152.4, 68.6, 152.4, 73, 146.6, 73], [147, 72.4, 152, 72.4, 151, 77.8, 148, 77.8]] }
    ],
    shelf(f, dance) {
      const o = { a: f.here };
      piece(f, [60, 18, 88.5, 43.6], 105.6 - 60 * 1.42, 0, { ...o, sx: 1.42 });
      piece(f, [109, 56, 120, 77], 126.8 - 109 * 2.4, 0, { ...o, sx: 2.4 });
      this.POTS.forEach((p, i) => {
        const [up, rot, flip] = dance(i);
        f.g.push();
        f.g.move(p.x - (f.slid || 0), p.y - up * f.here);
        f.g.turn(rot * f.here);
        f.g.scale(flip === undefined ? 1 : lerp(1, flip, f.here), 1);
        cut(f, p.l, -p.x, -p.y);
        f.g.pop();
      });
    },
    // The other big one has kept its face to itself so far: it is on the pot.
    bass(f, open, look) {
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      for (const x of [11.6, 21.6]) {
        oval(f, x, 96, 8.6, 9.4, INK);
        oval(f, x, 96, 7.4, 8.2, WHITE);
        oval(f, x + 1.7 * look, 96.4, 3.6, 4.4, BLACK);
      }
      oval(f, 16.6, 105.4, 8 + 3 * open, 2 + 7 * open, INK);
      if (open > 0.4) oval(f, 16.6, 106.6, 5.6, 3 * open, [1.2, 0.25, 0.3]);
      f.g.pop();
    },
    mirror(f, x, y, r, spin) {
      const { g } = f;
      oval(f, x, y, r * 2.2, r * 2.2, INK);
      for (let j = 0; j < 6; j++) {
        const p0 = -PI / 2 + (j * PI) / 6,
          p1 = p0 + PI / 6;
        for (let i = 0; i < 9; i++) {
          const w0 = -PI / 2 + ((i + (spin % 1)) * PI) / 9,
            w1 = min(PI / 2, w0 + PI / 9),
            v = 0.35 + 0.75 * (0.5 + 0.5 * sin((i - floor(spin)) * 2.4 + j * 1.7)) ** 2;
          slab(f, [x + r * cos(p0) * sin(w0), y + r * sin(p0), x + r * cos(p0) * sin(w1), y + r * sin(p0), x + r * cos(p1) * sin(w1), y + r * sin(p1), x + r * cos(p1) * sin(w0), y + r * sin(p1)], [v * 0.9, v, v * 1.2]);
        }
      }
      const k = (f.now * 1.7) % 1;
      g.glow(x - r * 0.35, y - r * 0.35, r * (0.9 + 0.5 * hill(k)), [1.5, 1.5, 1.7], 0.8 * f.here);
    },
    // Rays from (x, y), `n` of them, and what they paint on the wall.
    light(f, x, y, k, wide) {
      if (k <= 0) return;
      const { g } = f,
        v = k * f.here;
      for (let i = 0; i < 5; i++) {
        const w = (wide ? wide[0] + (wide[1] * (i - 2)) / 5 + 0.12 * sin(f.now * 5 + i) : (i * TAU) / 5 + f.now * 0.7) + 0.1 * sin(f.now * 2 + i),
          c = this.HUES[i];
        g.line(x + 8 * cos(w), y + 8 * sin(w), x + 190 * cos(w), y + 190 * sin(w), 14, c, 0.34 * v, 1, 56);
      }
      for (let i = 0; i < 12; i++) {
        const w = f.now * 0.7 + i * 2.4,
          r = 26 + 60 * f.r(i, 5);
        g.glow(84 + 1.25 * r * cos(w), 60 + 0.8 * r * sin(w), 8, this.HUES[i % 5], 0.75 * v);
      }
    },
    star(f, x, n, o) {
      const q = o || {},
        z = 0.98,
        at = [[7.5, -69], [4.5, -69.5], [6, -66]][n];
      foot(f, x, 113, 26);
      f.g.push();
      f.g.move(x, 113 - (q.hop || 0));
      f.g.turn(q.rot || 0);
      f.g.scale(q.sx || 1, q.sy || 1);
      f.pic('plant-' + n, 0, 0, { sx: z, sy: z });
      if (!q.bare) f.pic('shades', at[0] * z + (q.slip || 0) * 6, at[1] * z + (q.slip || 0) * 14, { sx: 0.88, sy: 0.88, rot: (n === 1 ? -0.16 : 0) + (q.slip || 0) * 0.7 });
      f.g.pop();
    },
    cast(f) {
      const s = swing(f, 1),
        hop = abs(s),
        x = 74 + 7 * swing(f, 4),
        n = turn(f, 1) % 4 === 3 ? 0 : 1;
      this.shelf(f, (i) => [4.5 * abs(sin(f.now * 6.28 + (i % 2) * 1.57)), 0.16 * sin(f.now * 6.28 + i), i === 3 ? cos(f.now * 3.14) : 1]);
      this.bass(f, hop, swing(f, 2));
      slab(f, [-6, -16, W + 6, -16, W + 6, H + 5, -6, H + 5], [0.02, 0.004, 0.07], 0.45);
      f.g.line(80, 0, 80, 15, 1, dyed(f, WHITE), f.here);
      this.light(f, 80, 24, 1);
      this.mirror(f, 80, 24, 10, f.now * 4);
      this.star(f, x, n, { rot: 0.06 * s, hop: 3 * hop, sy: 1 + 0.04 * hop });
      for (let i = 0; i < 3; i++) {
        const k = (f.now * 0.8 + i / 3) % 1;
        f.bit(i & 1 ? 'n1' : 'n2', x + 24 + 30 * k, 48 - 30 * k + 4 * sin(k * 9 + i), 14, this.HUES[i], min(1, k * 6, (1 - k) * 4), { rot: 0.3 * sin(k * 7) });
      }
    },
    oops(f, a) {
      const on = seg(a, 0.3, 0.34),
        off = seg(a, 2.72, 2.8),
        dark = 1 - on * (1 - off),
        x0 = 74 + 7 * swing({ now: f.hit }, 4),
        x1 = 74 + 7 * swing(f, 4),
        home = ease(seg(a, 5.7, 6.6)),
        x = lerp(lerp(x0, 74, seg(a, 0.35, 0.7)), x1, home),
        tap = [[1.5, 3], [1.9, 3], [2.25, 1], [2.42, 3], [2.55, 0]],
        wild = a > 2.75,
        gulp = a - 3.24,
        show = a > 3.7 && a < 5.15,
        fly = seg(a, 5.15, 5.7);
      f.room();
      if (a < 0.3) return still(f, () => this.cast(f)), startle(f, a, [104, 22], [30, 70]);
      this.shelf(f, (i) => {
        if (wild) {
          const h = lerp(show ? 9 : 5, 4.5, home);
          return [h * abs(sin(f.now * 6.28 + (i % 2) * 1.57)), (show ? 0.3 : 0.16) * sin(f.now * 6.28 + i), i === 3 ? cos(f.now * (show ? 9.42 : 3.14)) : 1];
        }
        // It is always the same one who cannot help it.
        const t = tap.find(([t0, who]) => who === i && a > t0 && a < t0 + 0.2);
        return [t ? 4.5 * hill((a - t[0]) / 0.2) : 0, 0, 1];
      });
      this.bass(f, wild ? abs(swing(f, 1)) : 0, wild ? swing(f, 2) : a < 1.5 ? glance(a) : 1);
      if (dark > 0) slab(f, [-6, -16, W + 6, -16, W + 6, H + 5, -6, H + 5], [0.02, 0.004, 0.07], 0.45 * dark);
      if (show) this.light(f, x + 8, 68, min(1, (a - 3.7) * 6, (5.15 - a) * 6), [-0.55, 2.2]);
      // the ball: up and away, down again much too fast, down the hatch, and back on its hook
      const drop = a - 2.78,
        y = a < 1 ? lerp(24, -26, ease(seg(a, 0.3, 0.55))) : lerp(-26, 28, over(seg(drop, 0, 0.24)));
      if (gulp < 0 || fly > 0.98) {
        const Y = fly > 0.98 ? 24 : y,
          m = seg(a, 3.06, 3.24);
        f.g.line(80, 0, lerp(80, x + 6, m), Y - 10 + 16 * m, 1, dyed(f, WHITE), f.here * (1 - m));
        this.light(f, 80, Y, dark * (fly > 0.98 ? home : 1));
        this.mirror(f, lerp(80, x + 6, m), Y + 36 * m, 10 * (1 - 0.3 * m), f.now * 4);
      }
      const n = gulp > 0 && a < 3.7 ? 2 : a < 2.75 ? 0 : a > 5.7 ? (turn(f, 1) % 4 === 3 ? 0 : 1) : 1;
      const s = swing(f, 1);
      this.star(f, x, n, {
        slip: a < 2.75 ? ease(seg(a, 0.4, 0.8)) : 0,
        rot: gulp > 0 && a < 3.7 ? 0.05 * sin(a * 40) : wild ? (show ? 0.1 * sin(a * 9) : 0.06 * s) : 0.03 * jelly(a - 0.4, 20, 4),
        hop: wild ? (show ? 6 * abs(sin(a * 9)) : 3 * abs(s)) : 0,
        sx: gulp > 0 && a < 3.7 ? 1.05 + 0.08 * jelly(gulp, 22, 3) : 1,
        sy: gulp > 0 && a < 3.7 ? 1 - 0.1 * jelly(gulp, 22, 4) : 1 + (wild ? 0.04 * abs(s) : 0) + 0.12 * jelly(a - 5.15, 20, 6)
      });
      if (show) f.g.glow(x + 8, 68, 17, [1.5, 1.5, 1.7], 0.6);
      if (fly > 0 && fly <= 0.98) this.mirror(f, lerp(x + 8, 80, fly), lerp(68, 24, fly) - 14 * hill(fly), 10, f.now * 4);
      if (a > 0.3 && a < 0.5) for (let i = 0; i < 3; i++) twinkle(f, 80, 14, (a - 0.3) * 2 + i * 0.05);
      f.shout(pl() ? 'SZUM… SZUM…' : 'RUSTLE…', 74, 26, 16, a - 0.75, 0.75, { c: GREEN });
      [1.5, 1.9, 2.3].forEach((t, i) => f.shout(pl() ? 'TUP.' : 'TAP.', 108 - 4 * i, 62 - i * 5, 13 + 2 * i, a - t, 0.3, { c: YELLOW }));
      f.shout(pl() ? 'GLUP!' : 'GULP!', 116, 30, 23, gulp, 0.45, { c: PINK });
      f.shout('DISCO!', 104, 20, 30, a - 3.75, 1.25, { c: YELLOW });
      f.shout(pl() ? 'HYK!' : 'HIC!', 116, 44, 20, a - 5.15, 0.45, { c: GREEN });
    }
  });

  // The baths are open. There is a clock, and there is a reason for it.
  secret('se-bath', {
    d: 7,
    left: 'ginger-run-0',
    size: 1.5,
    noise: [[0, 'gasp', 0, 0.6], [1.15, 'alarm'], [1.5, 'splash', 0, 0.6], [2.2, 'slide', 1, 0.7], [2.9, 'squish'], [3.35, 'hair', 0, 0.8], [4.5, 'ding'], [4.6, 'tada'], [5.35, 'prrt'], [6.2, 'splash', 0, 0.8]],
    say: { en: ['Ten minutes, no more.', 'After that, one goes soft.'], pl: ['Najwyżej dziesięć minut.', 'Potem się mięknie.'] },
    M: [80, 82, 3.6],
    tub(f) {
      const [x, y, z] = this.M;
      foot(f, x + 4, 113, 40);
      f.pic('mug', x, y, { sx: z, sy: z });
    },
    // the front of it, from the edge of the cocoa down
    rim(f) {
      const [x, y, z] = this.M,
        n = 9;
      for (let i = 0; i < n; i++) {
        const x0 = -4.4 + (i * 9.9) / n,
          x1 = x0 + 9.9 / n + 0.05,
          top = -6.9 + 1.5 * sqrt(max(0, 1 - (((x0 + x1) / 2 - 0.55) / 4.95) ** 2));
        f.pic('mug', x, y, { sx: z, sy: z, crop: [x0, top, x1, 9] });
      }
    },
    // One of four, all the way round: in, a good while, out, and to the back of the queue.
    lap(f, i) {
      const k = beat({ now: f.now + i * STEP * 3.5 }, 14);
      if (k < 0.16) {
        const q = k / 0.16;
        return { n: 'ginger-run-1', x: lerp(24, 69, q), y: lerp(113, 80, q) - 84 * hill(q), rot: TAU * ease(q), way: 1, wet: q > 0.88 ? 1 : 0 };
      }
      if (k < 0.66) {
        const q = (k - 0.16) / 0.5;
        return { n: 'ginger-dance-' + (turn(f, 1) & 1), x: 80 - 11 + 24 * q, y: 71 + 9 * exp(-q * 12) + 1.8 * sin(f.now * 6.28 + i), rot: 0.12 * sin(f.now * 3.14 + i), way: 1, wet: 1 };
      }
      if (k < 0.8) {
        const q = (k - 0.66) / 0.14;
        return { n: 'ginger-dance-0', x: lerp(93, 128, q), y: lerp(71, 113, q * q) - 32 * hill(q), rot: 0.5 * hill(q), way: 1, wet: q < 0.2 ? 1 : 0 };
      }
      const q = (k - 0.8) / 0.2;
      return { n: 'ginger-run-' + (floor(f.now * 13) & 3), x: lerp(128, 24, q), y: 109, rot: 0, way: -1, behind: 1 };
    },
    // From here to there; and over the edge, if there is one in between.
    hop(f, p, q, k, h, rim) {
      return k >= 1 ? q : {
        n: rim && k > 0.15 && k < 0.85 ? 'ginger-dance-0' : p.wet && q.wet ? q.n : 'ginger-run-' + (floor(f.now * 13) & 3),
        x: lerp(p.x, q.x, ease(k)),
        y: lerp(p.y, q.y, k) - (rim ? h || 60 : h || 0) * hill(k),
        rot: lerp(p.rot || 0, q.rot || 0, k),
        way: abs(q.x - p.x) < 8 || k > 0.9 ? q.way : q.x > p.x ? 1 : -1,
        wet: k < 0.18 ? p.wet : k > 0.84 ? q.wet : p.wet && q.wet,
        behind: k < 0.4 ? p.behind : k > 0.6 && q.behind
      };
    },
    one(f, p) {
      if (!p.wet && p.y > 90) foot(f, p.x, p.y, 10);
      f.pic(p.n, p.x, p.y, { sx: 1.35 * p.way * (p.sx || 1), sy: 1.35 * (p.sy || 1), rot: p.rot || 0 });
    },
    clock(f, ring) {
      foot(f, 146, 113, 16);
      f.pic('alarm-' + (ring ? floor(f.now * 18) & 1 : 0), 146 + (ring ? 1.6 * sin(f.now * 70) : 0), 113 - (ring ? 3 * abs(sin(f.now * 22)) : 0), { sx: 1.3, sy: 1.3, rot: ring ? 0.08 * sin(f.now * 44) : 0.05 * swing(f, 1) });
    },
    pool(f, l) {
      l.filter((p) => p.behind).forEach((p) => this.one(f, p));
      this.tub(f);
      f.pic('toy-duck', 90 + 3 * sin(f.now * 1.7), 62 + 1.2 * sin(f.now * 3), { sx: -0.8, sy: 0.8, rot: 0.08 * sin(f.now * 2.3) });
      l.filter((p) => p.wet).forEach((p) => this.one(f, p));
      this.rim(f);
      for (let i = 0; i < 3; i++) {
        const k = (f.now * 0.4 + i / 3) % 1;
        f.pic('puff-' + i, 70 + i * 11 + 5 * sin(k * 6 + i), 48 - 34 * k, { sx: 0.45 + 0.5 * k, sy: 0.45 + 0.5 * k, rot: i + k, a: 0.4 * hill(k) });
      }
      l.filter((p) => !p.wet && !p.behind).forEach((p) => this.one(f, p));
    },
    drops(f, n, a, x, y, v) {
      for (let i = 0; i < n; i++) {
        const X = x + (f.r(i, 21) - 0.5) * 70 * a,
          Y = y - (v || 70) * (0.6 + 0.6 * f.r(i, 22)) * a + 200 * a * a,
          r = 5 * (0.6 + 0.6 * f.r(i, 23));
        if (Y < 113) oval(f, X, Y, r, r, lin('#8a5230'));
      }
    },
    cast(f) {
      const l = [0, 1, 2, 3].map((i) => this.lap(f, i));
      this.clock(f);
      this.pool(f, l);
      for (let i = 0; i < 4; i++) {
        const k = beat({ now: f.now + i * STEP * 3.5 }, 14) * 7 - 1.12;
        if (k > 0 && k < 0.6) this.drops(f, 7, k, 80, 60);
      }
    },
    oops(f, a) {
      const old = { now: f.hit },
        ring = a > 1.15 && a < 1.95,
        out = seg(a, 1.3, 1.9),
        land = [[24, 113, 1], [46, 113, 1], [127, 113, -1]],
        soft1 = seg(a, 2.15, 2.95),
        grow = over(seg(a, 3.45, 4.5)),
        fly = seg(a, 5.35, 6.2),
        home = ease(seg(a, 6.1, 7)),
        cheer = a > 4.55 && a < 5.4;
      f.room({ y: 1.6 * jelly(a - 4.5, 34, 6) });
      if (a < 1.15) {
        still(f, () => this.cast(f));
        startle(f, a, [26, 52], [142, 60]);
        f.shout(pl() ? 'CIASTKA.' : 'BISCUITS.', 80, 28, 17, a - 0.4, 0.7, { c: GREEN });
        return;
      }
      this.clock(f, ring);
      // who is nearest to the way out, and who is not
      const l = [0, 1, 2, 3].map((i) => this.lap(old, i)),
        slow = l.reduce((b, p, i) => (p.wet && (b < 0 || p.x < l[b].x) ? i : b), -1),
        me = slow < 0 ? 0 : slow,
        rest = [0, 1, 2, 3].filter((i) => i !== me),
        // (whether he will have to be in or out)
        goal = (i) => this.lap({ now: f.hit + this.d }, i),
        up = (j) => (cheer ? 15 * abs(sin(a * 9 + j)) : a > 4.55 ? 0 : 3 * abs(sin(a * 6 + j)) * seg(a, 1.9, 2.2)),
        all = rest.map((i, j) => {
          const p = { n: cheer ? 'ginger-dance-' + ((floor(a * 5) + j) & 1) : 'ginger-dance-1', x: land[j][0], y: 113 - up(j), way: j < 2 ? 1 : -1 };
          return home > 0 ? this.hop(f, p, this.lap(f, i), home, 60, goal(i).wet) : this.hop(f, l[i], p, out, l[i].wet ? 60 : 14, l[i].wet);
        });
      // the last one
      const inside = soft1 <= 0 || fly >= 1,
        p = l[me];
      if (fly >= 1) all.push(this.hop(f, { n: 'ginger-dance-0', x: 80, y: 70, wet: 1, way: 1 }, this.lap(f, me), ease(seg(a, 6.2, 7)), 60, !goal(me).wet));
      else if (inside) all.push({ n: 'ginger-dance-0', x: lerp(p.x, 78, out), y: lerp(p.y, 71, out) - 6 * seg(a, 1.9, 2.15) + (ring ? 2 * sin(a * 40) : 0), wet: 1, way: 1 });
      this.pool(f, all);
      if (soft1 > 0 && fly < 1) {
        if (soft1 < 1) {
          // over the edge, like a sock over a fence, and down on the outside
          const q = soft1 * soft1;
          f.pic('ginger-dance-0', 77, lerp(66, 114, q) + 6 * hill(soft1), { sx: 1.35 * lerp(1.05, 1.9, q), sy: 1.35 * (1 + 0.75 * hill(soft1) - 0.72 * q), rot: 0.16 * sin(a * 8) * (1 - q) });
          f.shout(pl() ? 'MIĘKNĘ!' : 'GOING SOFT!', CX, 26, 20, a - 2.18, 0.8, { c: PINK });
        } else if (fly <= 0) {
          // Nothing that a little warm air could not put right.
          const w = seg(a, 3.45, 4.5),
            z = lerp(1, 4.1, grow);
          foot(f, 76, 113, 20 + 26 * grow);
          f.pic(w >= 1 ? 'ginger-dance-' + (floor(a * 4) & 1) : 'ginger-dance-0', 76 + (w > 0 && w < 1 ? 1.4 * sin(a * 37) : 0), 114 - (cheer ? 5 * abs(sin(a * 9)) : 0), {
            sx: 1.35 * lerp(2.1, z / 1.25, min(1, w * 2.4)) * (1 + 0.05 * jelly(a - 2.95, 22, 5) + 0.06 * sin(a * 23) * hill(w)),
            sy: 1.35 * lerp(0.26, z / 1.25, w > 0 ? grow : 0) * (1 - 0.06 * sin(a * 23) * hill(w)) * plop(a - 4.5, 0.12).sy,
            rot: w >= 1 ? 0.05 * sin(a * 9) : 0
          });
          if (a > 3.0 && a < 3.4) for (const [x, y] of [[46, 80], [127, 80]]) f.bit('ask', x, y, 15 * over(seg(a, 3.0, 3.15)), [1.9, 1.5, 0.5], 1);
        }
        if (a > 3.2 && a < 4.75) {
          const k = over(seg(a, 3.2, 3.45));
          f.pic('dryer', 116, 84 - 20 * min(1, grow) + 75 * (1 - k) + 90 * seg(a, 4.52, 4.75) ** 2, { sx: 1.25, sy: 1.25, rot: -0.25 + 0.05 * sin(a * 40) });
          if (a > 3.35 && a < 4.5) for (let i = 0; i < 5; i++) {
            const q = (a * 2.6 + i / 5) % 1;
            f.g.line(112 - 22 * q, 84 - 20 * grow + (i - 2) * (2 + 6 * q), 100 - 22 * q, 85 - 20 * grow + (i - 2) * (3 + 8 * q), 2.2, [1.9, 1.1, 0.6], 0.7 * hill(q), 0, 0.5);
          }
        }
      }
      if (fly > 0 && fly < 1) {
        // (there was rather a lot of air in it)
        const z = lerp(3.3, 1, ease(fly)),
          w = fly * 10.5,
          r = 46 * (1 - fly) ** 0.6 * min(1, fly * 6);
        for (let i = 1; i < 6; i++) {
          const q = fly - i * 0.022;
          if (q > 0) f.pic('puff-' + (i % 3), 80 + 46 * (1 - q) ** 0.6 * min(1, q * 6) * sin(q * 10.5), 58 - 30 * (1 - q) * cos(q * 10.5) * min(1, q * 6), { sx: 0.5 + i * 0.08, sy: 0.5 + i * 0.08, rot: i, a: 0.6 - i * 0.09 });
        }
        f.pic('ginger-dance-1', 80 + r * sin(w), lerp(112, 58 - 30 * (1 - fly) * cos(w) * min(1, fly * 6) + 12 * z, min(1, fly * 9)), { sx: 1.35 * z, sy: 1.35 * z, rot: 0.9 * sin(w) });
      }
      for (const [t, x, n] of [[1.35, 80, 8], [6.2, 80, 10]]) if (a > t && a < t + 0.6) this.drops(f, n, a - t, x, 58, 84);
      f.shout(pl() ? 'DRYŃ DRYŃ!' : 'RRRRING!', 112, 34, 22, a - 1.2, 0.72, { c: YELLOW });
      f.shout(pl() ? 'JAK NOWY!' : 'AS GOOD AS NEW!', CX, 22, 23, a - 4.6, 0.8, { c: YELLOW });
      f.shout('PFFFRRT!', 118, 26, 20, a - 5.4, 0.65, { c: BLUE });
    }
  });

  // Breakfast as it used to be made.
  secret('se-toast', {
    d: 6.4,
    left: 'mouse-run-0',
    noise: [[0, 'gasp', 0, 0.6], [0.6, 'squeak', 1, 0.5], [1.2, 'hic', 0], [1.8, 'hic', 1], [2.22, 'sneeze', 0], [2.52, 'fwoosh'], [2.9, 'sizzle', 0, 0.6], [3.7, 'key', 0, 0.5], [3.95, 'key', 0, 0.5], [5.15, 'patter']],
    say: { en: ['How would you like your toast?', 'He only knows one way.'], pl: ['Mocno przypieczone?', 'Inaczej nie umie.'] },
    D: [40, 113, 2.45],
    // The cook. `heat` makes him red.
    cook(f, n, o) {
      const q = o || {},
        [x, y, z] = this.D,
        c = q.soot ? mix(f.tint, [0.05, 0.05, 0.06], q.soot) : q.heat ? mix(f.tint, dyed(f, [2.1, 0.55, 0.4]), q.heat) : f.tint;
      foot(f, x, y, 34);
      f.pic(n, x + (q.x || 0), y - (q.hop || 0), { sx: z * (q.sx || 1), sy: z * (q.sy || 1), rot: q.rot || 0, tint: c });
    },
    // One mouse with one slice. `done`: 0 is bread, 1 is toast, 2 is coal.
    guest(f, x, y, o) {
      const q = o || {},
        w = q.way || -1,
        c = q.soot ? mix(f.tint, [0.05, 0.05, 0.06], q.soot) : f.tint;
      foot(f, x, 113, 13);
      f.pic(q.run ? 'mouse-run-' + (floor(f.now * 13) & 3) : 'mouse-run-0', x, y, { sx: 1.85 * w, sy: 1.85, rot: q.rot || 0, tint: c });
      const d = q.done || 0,
        X = x + 13 * w + (q.dx || 0),
        Y = y - 32 + (q.dy || 0);
      rod(f, x + 8 * w, y - 9, X, Y + 8, 1.5, q.soot > 0.5 ? BLACK : lin('#a5713a'));
      f.pic(d > 1.5 ? 'toast-burnt' : 'toast', X, Y, { sx: 1.35, sy: 1.35, rot: (q.tilt || 0) + 0.06 * sin(f.now * 6 + x), tint: d < 0.5 ? dyed(f, [1.45, 1.6, 2.1]) : f.tint });
    },
    flame(f, x, y, k, far, wide) {
      for (let i = 0; i < 11; i++) {
        const q = (f.now * 3.1 + i / 11) % 1,
          s = 9 + 20 * q;
        f.bit('flame', x + far * q, y - 3 + (f.r(i, 7) - 0.5) * (wide || 14) * q + 1.5 * sin(f.now * 40 + i), s, mix([2, 1.6, 0.4], [2, 0.5, 0.15], q), k * min(1, q * 8) * (1 - q * 0.7), { rot: 1.45 + 0.2 * sin(i + f.now * 30) });
      }
    },
    // `k` is how far he is with the one in front, `s` whether he is quite himself again.
    cast(f, k, s) {
      const fire = seg(k, 0.42, 0.48) * (1 - seg(k, 0.68, 0.74)) * s,
        up = ease(seg(k, 0.78, 1)),
        draw = hill(seg(k, 0.15, 0.45)) * s;
      // the queue moves up
      for (let i = 2; i >= 0; i--) {
        const x = 104 + 25 * (i + 1 - up),
          first = i === 0;
        this.guest(f, first && up < 1 ? lerp(129, 104, up) : x, 113 - (up > 0 && up < 1 ? 5 * abs(sin(up * 9)) : 0), { run: up > 0 && up < 1 });
      }
      const done = seg(k, 0.5, 0.6) > 0.5 ? 2 : 0,
        away = seg(k, 0.76, 1);
      this.guest(f, 104 + 100 * away * away, 113 - 12 * hill(seg(k, 0.7, 0.78)), { done, run: away > 0, way: away > 0 ? 1 : -1, rot: 0.05 * sin(f.now * 50) * fire });
      this.cook(f, k < 0.42 ? (k > 0.12 ? 'dragon-puff' : 'dragon-sit-0') : k < 0.74 && s > 0.3 ? 'dragon-fire' : 'dragon-sit-0', { sx: 1 + 0.08 * draw, sy: 1 + 0.06 * draw, rot: -0.06 * draw + 0.05 * fire, heat: 0.25 * draw });
      if (fire > 0) this.flame(f, 58, 78, fire, 42);
      if (k > 0.6 && k < 1) for (let i = 0; i < 2; i++) f.pic('puff-' + i, 91 + 100 * away * away + i * 5, 62 - 40 * (k - 0.6) - i * 7, { sx: 0.4 + (k - 0.6), sy: 0.4 + (k - 0.6), rot: k * 3 + i, a: 0.7 * (1 - seg(k, 0.6, 1)), tint: [0.35, 0.33, 0.36] });
      f.shout(pl() ? 'NASTĘPNY!' : 'NEXT!', 66, 34, 17, (k - 0.74) * 2, 0.5, { c: GREEN });
    },
    loop(f) {
      f.room();
      this.cast(f, beat(f, 4), 1);
    },
    oops(f, a) {
      const old = beat({ now: f.hit }, 4),
        full = ease(seg(a, 0.35, 2.3)),
        hic = [1.2, 1.8].find((t) => a > t && a < t + 0.3),
        bang = a - 2.5,
        blaze = bang > 0 ? min(1, bang * 12) * (1 - seg(bang, 0.38, 0.55)) : 0,
        soot = seg(bang, 0.12, 0.3) * (1 - seg(a, 5.05, 5.35)),
        shake = a > 4.75 && a < 5.35 ? 0.12 * sin(a * 60) : 0,
        // in the middle of a slice he does not begin again, but with the next one
        T = 5.35,
        k0 = beat({ now: f.hit + T }, 4),
        k1 = k0 > 0.45 && turn(f, 4) === turn({ now: f.hit + T }, 4) ? 0 : beat(f, 4),
        blink = soot > 0.5 && ((a > 3.65 && a < 3.75) || (a > 3.92 && a < 4.02) || (a > 4.5 && a < 4.58)) ? 0.08 : 1;
      if (a < 0.35) {
        f.room();
        still(f, () => this.cast(f, old, 1));
        return startle(f, a, [44, 34], [130, 60]);
      }
      const dust = () => {
        if (a > 5.05 && a < 5.7) for (let i = 0; i < 6; i++) {
          const q = (a - 5.05) / 0.65;
          f.pic('puff-' + (i % 3), [22, 58, 98, 124, 146, 40][i] + 14 * (q * (i % 2 ? 1 : -1)), 96 - 22 * q - (i % 3) * 9, { sx: 0.8 + 0.9 * q, sy: 0.8 + 0.8 * q, rot: i + q, a: 0.85 * (1 - q), tint: [0.22, 0.2, 0.22] });
        }
      };
      if (a >= T) {
        f.room();
        this.cast(f, k1, seg(a, T, T + 0.2));
        return dust();
      }
      f.room({ y: bang > 0 ? 3 * jelly(bang, 44, 6) : 0 });
      if (soot > 0) slab(f, [-6, -16, W + 6, -16, W + 6, H + 5, -6, H + 5], [0.03, 0.02, 0.02], 0.62 * soot);
      // the slices make good shields, as far as they go
      const went = old > 0.74,
        shift = went ? (1 - ease(seg(old, 0.78, 1))) * (1 - ease(seg(a, 0.35, 0.75))) : 0,
        off = seg(old, 0.76, 1) + (a - 0.35) / 0.4;
      // (who has just been served is not going to wait for this)
      if (went && off < 1.4) this.guest(f, 104 + 100 * off * off, 113, { done: 2, run: true, way: 1 });
      for (let i = 3; i >= 0; i--) {
        const hide = seg(a, 0.45, 0.8) * (1 - seg(a, 4.9, 5.3)),
          x = 104 + 25 * (i + shift) + 3 * i * hide,
          y = 113 - (bang > 0 && bang < 0.5 ? 13 * hill(bang / 0.5) : 0);
        if (x > 184) continue;
        this.guest(f, x, y, { done: bang > 0.15 || (i === 0 && old > 0.55 && !went) ? 2 : 0, run: shift > 0, soot, rot: shake + (bang > 0 && bang < 0.5 ? 0.3 * hill(bang / 0.5) : 0), dx: -2 * hide, dy: 13 * hide, tilt: bang > 0.2 && a < 5 ? 0.12 * (i % 2 ? 1 : -1) : 0 });
        if (soot > 0.3)
          for (const s of [0, 6]) {
            oval(f, x - 11.6 + s, y - 14.4, 5, 5 * blink, WHITE, soot);
            if (blink > 0.5) oval(f, x - 12.4 + s, y - 14.2, 2.2, 2.4, BLACK, soot);
          }
      }
      const z = 1 + 0.34 * full * (bang < 0 ? 1 : 0) + (hic ? 0.09 * hill((a - hic) / 0.3) : 0);
      this.cook(f, bang < 0 ? (hic ? 'dragon-fire' : 'dragon-puff') : blaze > 0.05 ? 'dragon-fire' : 'dragon-sit-0', {
        sx: z,
        sy: 1 + (z - 1) * 0.8,
        heat: bang < 0 ? 0.85 * full : 0,
        soot: bang > 0 ? soot : 0,
        x: bang < 0 ? 0.9 * full * sin(a * 55) : -5 * blaze,
        rot: shake + (bang > -0.45 && bang < 0 ? -0.16 * seg(bang, -0.45, -0.1) : 0.09 * blaze),
        hop: hic ? 9 * hill((a - hic) / 0.3) : 0
      });
      if (soot > 0.3)
        for (const [x, r] of [[45, 6.6], [55, 5.6]]) {
          oval(f, x, 69.5, r * 2, r * 2.1 * blink, WHITE, soot);
          if (blink > 0.5) oval(f, x + 1.4, 70, r * 0.8, r * 0.95, BLACK, soot);
        }
      if (hic) this.flame(f, 60, 74, hill((a - hic) / 0.3), 20, 8);
      if (a < 0.5) this.flame(f, 58, 78, seg(old, 0.42, 0.48) * (1 - seg(old, 0.68, 0.74)) * (1 - seg(a, 0.35, 0.5)), 42);
      if (a > 0.8 && a < 2.45) for (let i = 0; i < 4; i++) {
        // where it comes out when the mouth is shut
        const q = (a * 1.9 + i / 4) % 1;
        f.pic('puff-' + (i % 3), (i & 1 ? 26 : 50) + (i & 1 ? -16 : 10) * q, 44 - 22 * q, { sx: 0.25 + 0.4 * q, sy: 0.25 + 0.4 * q, rot: q * 2 + i, a: 0.8 * (1 - q) * full });
      }
      if (blaze > 0) {
        this.flame(f, 60, 74, blaze, 116, 92);
        f.g.glow(100, 70, 120, [1.7, 0.75, 0.2], 0.75 * blaze);
      }
      if (bang > 0.3 && bang < 2.2) for (let i = 0; i < 5; i++) {
        const q = (bang * 0.7 + i / 5) % 1;
        f.pic('puff-' + (i % 3), 24 + i * 31 + 5 * sin(q * 6 + i), 82 - 66 * q, { sx: 0.6 + 0.7 * q, sy: 0.6 + 0.7 * q, rot: i + q, a: 0.6 * hill(q) * (1 - seg(bang, 1.7, 2.2)), tint: [0.3, 0.28, 0.3] });
      }
      dust();
      f.shout(pl() ? 'HYK!' : 'HIC!', 84, 46, 18, a - 1.2, 0.42, { c: YELLOW });
      f.shout('A… A…', 88, 34, 21, a - 1.85, 0.62, { c: BLUE });
      f.shout(pl() ? 'PSIIIK!' : 'CHOOO!', 100, 40, 34, bang, 0.62, { c: RED });
      f.shout(pl() ? 'WYPIECZONE.' : 'WELL DONE.', CX, 34, 20, a - 4.05, 0.85, { c: GREEN });
    }
  });

  // It has been on so many stages that it does not need anybody inside any more.
  secret('se-tap', {
    d: 6.4,
    left: 'mouse-run-0',
    noise: [[0, 'gasp', 0, 0.6], [1.75, 'toe'], [2.05, 'heel'], [2.3, 'toe'], [2.42, 'heel'], [2.75, 'patter'], [3.1, 'trumpet', 70, 0.8], [3.6, 'spin'], [4.3, 'tada'], [5.0, 'giggle', 1, 0.6]],
    say: { en: ['The suit is rehearsing.', 'It knows the steps by heart.'], pl: ['Garnitur ma próbę.', 'Kroki zna na pamięć.'] },
    BODY: [
      [141, 66, 146.6, 64.3, 153.6, 64.3, 159, 66],
      [141, 65.9, 159, 65.9, 159.6, 85, 141, 85]
    ],
    LEFT: [[141.5, 66, 141.5, 83.8, 136.6, 83.8, 136.9, 72.6]],
    RIGHT: [
      [158.6, 66, 163.3, 72.4, 164.2, 84.5, 159.7, 84.5],
      [160.2, 84.3, 163.7, 84.3, 163.4, 87.4, 160.4, 87.4]
    ],
    // The chair with nothing on it.
    chair(f) {
      const o = { a: f.here };
      piece(f, [97, 61.6, 119, 85.4], 135.6 - 97 * 1.12, 0, { ...o, sx: 1.12 });
      piece(f, [164.8, 62, 167.8, 88], 160.2 - 164.8 * 1.9, 0, { ...o, sx: 1.9 });
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      const c = lin('#b9623a');
      rod(f, 142.8, 64, 142, 87, 2.2, c);
      rod(f, 158.2, 64, 158.8, 87, 2.2, c);
      rod(f, 142.8, 65.4, 158.2, 65.4, 3, c);
      rod(f, 142.6, 74, 158.4, 74, 2.4, c);
      rod(f, 140.8, 86.6, 160, 86.6, 2.8, c);
      f.g.pop();
    },
    // `on` is 0 as long as it hangs on the chair, and 1 when it is somebody.
    suit(f, x, y, o) {
      const q = o || {},
        k = (q.on === undefined ? 1 : q.on) * f.here,
        { g } = f,
        z = lerp(1, 1.42, k),
        arm = (l, sx, w) => {
          g.push();
          g.move(sx - 150.3, 67.6 - 85);
          g.turn(w * k);
          cut(f, l, -sx, -67.6);
          if (sx < 150) {
            oval(f, -1.6, 18.2, 4.6, 4.8, INK, k);
            oval(f, -1.6, 18, 3.8, 4, WHITE, k);
          }
          g.pop();
        };
      g.push();
      g.move(lerp(150.3, x, k) - (f.slid || 0) * (1 - k), lerp(85, y, k) - 34 * hill(k) * (k < 1 ? 1 : 0));
      g.turn((q.rot || 0) * k);
      g.scale(z * (q.flip === undefined ? 1 : lerp(1, q.flip, k)), z);
      arm(this.LEFT, 140.8, q.l || 0);
      arm(this.RIGHT, 159.2, q.r || 0);
      cut(f, this.BODY, -150.3, -85);
      if (k > 0) slab(f, [-2.9, -20.6, 2.3, -20.6, 0, -9.6, -0.4, -9.6], lin('#3a1020'), k);
      g.pop();
      // (nobody has ever seen the face. `up`: how far the hat has got from the chair, if that is where it was)
      if (q.bare || (q.up === undefined && k < 0.5)) return;
      const up = q.up === undefined ? 1 : ease(q.up),
        C = cos(q.rot || 0),
        S = sin(q.rot || 0),
        at = (v, X, Y) => [lerp(X, x - v * S * 1.42, up), lerp(Y, y + v * C * 1.42, up) - 10 * hill(up) * (up < 1 ? 1 : 0)],
        s = at(-26.4, 150, 70),
        h = at(-33.6, 150, 55);
      f.pic('shades', s[0], s[1], { sx: 0.8 * (q.flip === undefined ? 1 : q.flip), sy: 0.8, rot: q.rot || 0 });
      f.pic('hat-top', h[0], h[1] - (q.tip || 0), { sx: 0.72 * (q.flip === undefined ? 1 : q.flip), sy: 0.72, rot: (q.rot || 0) + (q.cock || 0) });
    },
    shoe(f, x, y, rot, way) {
      const { g } = f;
      g.push();
      g.move(x, y);
      g.turn(rot || 0);
      g.scale(way || 1, 1);
      slab(f, [-8, -10.4, -1.2, -10.4, 1.6, -3, -8.4, -3], BLACK);
      oval(f, 1, -3.6, 18, 8.4, BLACK);
      oval(f, 1.6, -5, 6.6, 5.6, WHITE);
      oval(f, 7, -4.6, 4, 2.2, [0.55, 0.55, 0.6]);
      slab(f, [-8, -1.5, 9, -1.5, 9, 0.7, -8, 0.7], INK);
      slab(f, [-8, 0.2, -4, 0.2, -4, 2.2, -8, 2.2], INK);
      g.pop();
    },
    // The other four cannot keep still when they hear that.
    CHORUS: [
      [[18.8, 93, 21.2, 93, 22.8, 98, 16, 98], [16, 98, 22.8, 98, 21.4, 104, 15.2, 104], [15.2, 104, 21.4, 104, 20, 107.3, 16.6, 107.3]],
      [[27.4, 93, 30.2, 93, 32.6, 99, 25.4, 99], [25.4, 99, 32.6, 99, 31.6, 106, 25.8, 106], [25.8, 106, 31.4, 106, 30.6, 107.4, 27.2, 107.4]],
      [[40.2, 93, 43, 93, 44.7, 99, 37.4, 99], [37.4, 99, 44.7, 99, 43.4, 106, 37.5, 106], [37.5, 106, 43.4, 106, 42.4, 107.4, 38.8, 107.4]],
      [[48.8, 93, 51.4, 93, 54.6, 99, 47, 99], [47, 99, 54.6, 99, 54, 105.6, 48.2, 105.6], [48.6, 105.6, 54, 105.6, 53.6, 107.4, 50.4, 107.4]]
    ],
    chorus(f, up) {
      piece(f, [33.2, 91.6, 36.2, 108.4], 14.9 - 33.2 * 13.3, 0, { a: f.here, sx: 13.3 });
      this.CHORUS.forEach((l, i) => {
        const x = 19 + i * 10.6,
          [h, w] = up(i);
        f.g.push();
        f.g.move(x - (f.slid || 0), 107 - h * f.here);
        f.g.turn(w * f.here);
        cut(f, l, -x, -107);
        f.g.pop();
      });
    },
    // `t` is where they are in the dance, `v` how wild it is.
    dance(f, x, t, v) {
      for (let i = 0; i < 2; i++) {
        const w = t * TAU + i * PI,
          up = max(0, sin(w)),
          y = 112 - (8 + 5 * v) * up;
        foot(f, x + (i ? 11 : -11), 113, 11);
        this.shoe(f, x + (i ? 11 : -11) + 5 * cos(w) * up, y, (i ? 1 : -1) * 0.5 * up, i ? 1 : -1);
        const land = nth(t + i / 2 - 0.5, 1);
        if (land < 0.22) for (const s of [-1, 1]) f.bit('spark', x + (i ? 11 : -11) + s * (9 + 40 * land), 111 - 16 * land, 9 * (1 - land * 4), [1.9, 1.6, 0.8], 1, { add: 1 });
      }
    },
    cast(f) {
      const s = swing(f, 1),
        x = 92 + 14 * swing(f, 4),
        y = 86 - 4 * abs(swing(f, 0.5)),
        hand = [x + 27, y - 8 + 3 * s];
      this.chorus(f, (i) => [3.4 * max(0, sin(f.now * 6.28 - i * 1.57)), 0.1 * sin(f.now * 6.28 - i)]);
      this.chair(f);
      this.dance(f, x, f.now * 2, 0);
      rod(f, hand[0], hand[1] - 2, hand[0] + 5 - 3 * s, 112, 2, BLACK);
      oval(f, hand[0], hand[1] - 3, 4.4, 4.4, WHITE);
      this.suit(f, x, y, { rot: 0.07 * s, l: 0.75 + 0.55 * s, r: -0.62 + 0.12 * s, cock: 0.08 * swing(f, 2), tip: 2.5 * abs(swing(f, 0.5)) });
    },
    oops(f, a) {
      const old = { now: f.hit },
        x0 = 92 + 14 * swing(old, 4),
        drop = seg(a, 0.35, 0.72),
        rise = seg(a, 2.6, 2.85),
        on = a < 2 ? 1 - ease(drop) : over(rise),
        t = a - 2.75,
        solo = t > 0 && a < 4.3,
        pose = a >= 4.3 && a < 5.35,
        home = ease(seg(a, 5.35, 6.4)),
        s = swing(f, 1),
        x1 = 92 + 14 * swing(f, 4),
        turned = seg(a, 3.55, 4.2);
      f.room({ y: solo ? 1.2 * abs(sin(a * 25)) : 0 });
      if (a < 0.35) return still(f, () => this.cast(f)), startle(f, a, [60, 34], [128, 40]);
      const taps = [1.75, 2.05, 2.3, 2.42];
      this.chorus(f, (i) => (solo || pose ? [6 * abs(sin(a * 10 + i * 0.8)), 0.2 * sin(a * 10 + i)] : home > 0 ? [3.4 * max(0, sin(f.now * 6.28 - i * 1.57)) * home, 0.1 * sin(f.now * 6.28 - i) * home] : [0, 0]));
      this.chair(f);
      const x = solo ? 92 + 34 * sin(t * 3.1) * (1 - 0.5 * turned) : lerp(92 + 34 * sin(4.8) * 0.5, x1, home),
        y = solo ? 86 - 7 * abs(sin(a * 13)) : pose ? lerp(86, 97, ease(seg(a, 4.3, 4.42)) * (1 - ease(seg(a, 5.1, 5.35)))) : 86 - 4 * abs(swing(f, 0.5)) * home;
      if (a < 2.6) {
        // Just a suit. Just a pair of shoes.
        for (let i = 0; i < 2; i++) {
          const p = taps.findIndex((q, n) => a > q && a < q + 0.16 && n % 2 === i),
            up = p < 0 ? 0 : 7 * hill((a - taps[p]) / 0.16),
            X = lerp(x0 + (i ? 11 : -11), [118, 134][i], ease(drop));
          foot(f, X, 113, 11);
          this.shoe(f, X, 112 - 18 * hill(drop) - up, -0.3 * (up / 7), i || drop >= 1 ? 1 : -1);
          if (p >= 0 && a > taps[p] + 0.1) f.bit('spark', X + 10, 109, 11, [1.9, 1.6, 0.8], 1, { add: 1 });
        }
        const q = drop;
        f.pic('hat-top', lerp(x0, 150, ease(q)), lerp(37, 55, q * q) - 20 * hill(q), { sx: 0.72, sy: 0.72 * plop(a - 0.72, 0.2).sy, rot: TAU * ease(q) });
        f.pic('shades', lerp(x0, 150, ease(q)), lerp(48, 70, q * q) - 10 * hill(q), { sx: 0.8, sy: 0.8, rot: -0.12 });
        rod(f, lerp(x0 + 27, 164, q), lerp(78, 70, q), lerp(x0 + 30, 160, q), 112, 2, BLACK);
      } else if (solo) {
        // so fast that there are more of them than there should be
        const h = [x + 27, y - 8];
        for (let i = 0; i < 3; i++) this.dance(f, x, t * 4.4 + i * 0.13, 1);
        const w = a * 17;
        rod(f, h[0] - 21 * cos(w), h[1] - 21 * sin(w), h[0] + 21 * cos(w), h[1] + 21 * sin(w), 2, BLACK);
      } else if (home <= 0) {
        this.shoe(f, x - 25, 112, -0.12, -1);
        this.shoe(f, x + 25, 112, 0.12, 1);
        rod(f, x + 22, y - 38, x + 34, y - 72, 2, BLACK);
      } else {
        this.dance(f, x, f.now * 2, 0);
        rod(f, x + 27, y - 10, x + 32 - 3 * s, 112, 2, BLACK);
      }
      const c = turned > 0 && turned < 1 ? cos(turned * TAU * 2) : 1;
      this.suit(f, a < 2.6 ? x0 : x, y, {
        on,
        bare: a < 2.6,
        up: a < 3 ? seg(a, 2.6, 2.95) : undefined,
        rot: solo ? 0.16 * sin(a * 13) : pose ? -0.12 : 0.07 * s * home,
        l: solo ? 1.3 + 0.9 * sin(a * 13) : pose ? 2.35 : 0.75 * home + 0.55 * s * home,
        r: solo ? -1.2 + 0.8 * sin(a * 13 + 1) : pose ? -2.35 : -0.62 * home,
        flip: abs(c) < 0.12 ? 0.12 : c,
        cock: solo ? 0.2 * sin(a * 9) : 0,
        tip: pose ? 7 * abs(sin(a * 8)) : solo ? 4 * abs(sin(a * 13)) : 2.5 * abs(swing(f, 0.5)) * home
      });
      if (pose || (home > 0 && home < 0.6))
        for (let i = 0; i < 7; i++) {
          const q = seg(a, 4.35 + i * 0.09, 5.35 + i * 0.05);
          if (q > 0 && q < 1) f.bit('daisy', lerp(30, 58 + i * 12, q), 100 - 74 * hill(q * 0.92) + 8 * q, 13, [[1.7, 0.7, 0.9], [1.6, 1.5, 1.3], [1.7, 1.2, 0.4]][i % 3], min(1, (1 - q) * 6), { rot: a * 5 + i });
        }
      f.shout(pl() ? 'JAKI TANIEC?' : 'WHAT DANCE?', 84, 40, 18, a - 0.85, 0.85, { c: GREEN });
      taps.slice(0, 3).forEach((q, i) => f.shout(pl() ? 'STUK.' : 'TAP.', 112 - i * 6, 92 - i * 12, 12 + i * 2, a - q, 0.26, { c: YELLOW }));
      f.shout(pl() ? 'STUKU-PUKU!' : 'TAPPITY-TAP!', CX, 28, 27, a - 2.95, 0.95, { c: RED });
      f.shout('TA-DAM!', 130, 40, 23, a - 4.38, 0.85, { c: PINK });
    }
  });

  // Tonight on this channel: bread.
  secret('se-bread', {
    d: 6.8,
    left: 'pigeon-sit',
    size: 2,
    noise: [[0, 'coo', 0, 0.7], [0.42, 'spray', 0, 0.5], [1.6, 'creak', 0, 0.6], [2.1, 'creak', 1, 0.7], [2.55, 'ding'], [2.68, 'whump', 0, 0.6], [2.8, 'gasp', 0], [3.65, 'munch'], [4.25, 'crunch'], [5.25, 'burp']],
    say: { en: ['It is rising.', 'The audience is holding its breath.'], pl: ['Rośnie.', 'Publiczność wstrzymała oddech.'] },
    // where they sit, how big; the back row first
    SEATS: [
      [20, 85.5, 1.5],
      [44, 106, 1.65],
      [68, 106, 1.65],
      [92, 106, 1.65],
      [32, 113.5, 1.85],
      [58, 113.5, 1.85],
      [84, 113.5, 1.85]
    ],
    bun(f, x, y, w, h) {
      oval(f, x, y, w + 2.4, h + 2.4, [0.16, 0.06, 0.02], 0.85);
      oval(f, x, y, w, h, lin('#a8571c'));
      oval(f, x, y - h * 0.06, w * 0.94, h * 0.86, lin('#cd8031'));
      soft(f, x - w * 0.08, y - h * 0.2, w * 0.86, h * 0.62, [1.35, 0.85, 0.32], 0.7);
      for (let i = -1; i < 2; i++) {
        oval(f, x + i * w * 0.23, y - h * 0.15, w * 0.085, h * 0.5, lin('#8a4412'), 1, 0.5);
        oval(f, x + i * w * 0.23 + w * 0.008, y - h * 0.14, w * 0.06, h * 0.42, lin('#f5dcae'), 1, 0.5);
      }
    },
    // `b` is how far it has got, `open` the door
    oven(f, b, open, empty) {
      const s = f.here;
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      if (open > 0) {
        slab(f, [122, 91, 156, 91, 156, 107, 122, 107], [0.05, 0.025, 0.02]);
        const y = lerp(91, 117, open);
        slab(f, [122, 107, 156, 107, 156 + 5 * open, y, 122 - 5 * open, y], lin('#e9d8b4'));
        slab(f, [127, 107 + (y - 107) * 0.25, 151, 107 + (y - 107) * 0.25, 151 + 3 * open, 107 + (y - 107) * 0.8, 127 - 3 * open, 107 + (y - 107) * 0.8], [0.12, 0.1, 0.1]);
      } else slab(f, [126.6, 93, 144.7, 93, 144.7, 103.9, 126.6, 103.9], [0.16, 0.1, 0.07], s);
      f.g.glow(138, 99, 24, [1.5, 0.6, 0.15], (0.35 + 0.35 * b) * s);
      f.g.pop();
      if (empty) return;
      f.g.push();
      f.g.m[4] -= f.slid || 0;
      const h = 5.6 + 4.6 * b;
      oval(f, 138.6, 103.4 - h / 2, 13.5 + 5 * b, h, lin('#b4611f'));
      oval(f, 138.2, 103 - h / 2 - 0.3, 11.5 + 4.6 * b, h * 0.74, lin('#e08e3c'));
      for (let i = -1; i < 2; i++) oval(f, 138.4 + i * (3 + b), 103 - h / 2 - h * 0.1, 1.5, h * 0.42, lin('#f5dcae'), 1, 0.5);
      if (!open) cut(f, [[144.7, 89.3, 153.2, 89.3, 153.2, 101.5, 144.7, 101.5]]);
      f.g.pop();
    },
    bird(f, i, x, y, o) {
      const q = o || {},
        z = this.SEATS[i][2];
      if (y > 100) foot(f, x, y + 0.5, 12);
      f.pic(q.n || 'pigeon-sit', x, y - (q.up || 0), { sx: z * (q.way || 1) * (q.sx || 1), sy: z * (q.sy || 1), rot: q.rot || 0 });
      // (there is one of those in every cinema)
      if (i === 5 && !q.bare) f.pic('hat-top', x + 7.5 * (q.way || 1) * (q.sx || 1), y - 30.5 * (q.sy || 1) - (q.up || 0) - (q.hat || 0), { sx: 0.6 * (q.way || 1), sy: 0.6, rot: (q.rot || 0) * 1.4 });
    },
    chef(f, up, n) {
      f.pic(n || 'pigeon-peck', 151, 74 - up, { sx: -1.5, sy: 1.5 });
      f.pic('hat-chef', n === 'pigeon-sit' ? 144.5 : 138.6, (n === 'pigeon-sit' ? 50 : 58.5) - up, { sx: -0.46, sy: 0.46, rot: n === 'pigeon-sit' ? 0 : -0.45 });
    },
    // How the programme goes: slowly up, and down again.
    rise(f) {
      const k = beat(f, 8);
      return { k, b: k < 0.56 ? ease(k / 0.56) : 1 - ease(seg(k, 0.66, 0.74)), ooh: hill(seg(k, 0.54, 0.68)), sad: seg(k, 0.74, 0.8) * (1 - seg(k, 0.94, 1)) };
    },
    row(f, e) {
      this.SEATS.forEach(([x, y], i) => this.bird(f, i, x, y, { n: e.sad > 0.4 ? 'pigeon-peck' : e.ooh > 0.2 ? 'pigeon-coo' : 'pigeon-sit', up: 9 * e.ooh * (i % 2 ? 1 : 0.7) + (i === 2 ? 5 * max(0, swing(f, 0.5)) * (e.sad > 0 ? 0 : 1) : 0) + 1.4 * abs(swing({ now: f.now + i * 0.1 }, 1)), rot: 0.1 * e.b * (1 - e.sad), hat: 6 * e.ooh }));
    },
    cast(f) {
      const e = this.rise(f);
      this.oven(f, e.b, 0);
      for (let i = 0; i < 2; i++) {
        const k = (f.now * 0.7 + i / 2) % 1;
        f.pic('puff-' + i, 116 - 10 * k, 54 - 22 * k, { sx: 0.3 + 0.5 * k, sy: 0.3 + 0.5 * k, rot: k + i, a: 0.6 * hill(k) });
      }
      this.chef(f, 1.5 * abs(swing(f, 1)));
      this.row(f, e);
      f.shout('OOO!', 66, 50, 22, (e.k - 0.55) * 4, 0.6, { c: YELLOW });
      f.shout(pl() ? 'OCH…' : 'AWW…', 66, 54, 17, (e.k - 0.76) * 4, 0.75, { c: BLUE });
    },
    oops(f, a) {
      const back = seg(a, 0.35, 0.45) * (1 - seg(a, 1.35, 1.45)),
        more = ease(seg(a, 1.5, 2.55)),
        out = a - 2.62,
        big = out > 0 ? over(seg(out, 0, 0.62)) : 0,
        eat = seg(a, 3.55, 4.65),
        left = 1 - floor(eat * 6.99) / 7,
        fat = seg(a, 3.9, 4.6) * (1 - ease(seg(a, 5.7, 6.5))),
        home = ease(seg(a, 5.8, 6.8)),
        door = over(seg(out, 0, 0.16)) * (1 - ease(seg(a, 5.55, 5.75))),
        full = 3.55,
        done = 4.65,
        e = this.rise(f),
        old = this.rise({ now: f.hit });
      f.room({ x: a > 1.7 && a < 2.6 ? 0.8 * sin(a * 60) * more : 0, y: out > 0 ? 2.4 * jelly(out - 0.1, 36, 6) : 0 });
      if (a < 0.35) return still(f, () => (this.oven(f, old.b, 0), this.chef(f, 0), this.row(f, old))), startle(f, a, [36, 56], [100, 60]);
      this.oven(f, out > 0 ? e.b * home : lerp(old.b, 1.35, more), out > 0 ? door : 0, out > 0 && door > 0.02);
      this.chef(f, a < 1.45 ? 0 : out > 0 && a < 4.6 ? 6 * abs(sin(a * 11)) : 1.5 * abs(swing(f, 1)), a > 0.35 && a < 5.8 ? 'pigeon-sit' : undefined);
      // Here it is. All of it.
      const w = lerp(24, 122, big) * (0.35 + 0.65 * left),
        h = lerp(10, 70, big) * (0.35 + 0.65 * left),
        x = lerp(138, 98, big) - 10 * (1 - left),
        y = lerp(100, 113 - h / 2, min(1, big));
      if (out > 0 && eat < 1) this.bun(f, x + (eat > 0 ? 1.5 * sin(a * 47) : 0), y, w * (1 + 0.04 * jelly(out - 0.6, 20, 4)), h);
      // everybody at once, from everywhere
      const feast = (i, t) => {
        const c = t * 5.5 + i * 0.9,
          w1 = -PI * ((i + 0.5) / 7),
          p = hill((c % 1) * 0.98);
        return [x + (w / 2 + 6 + 10 * p) * cos(w1), min(113, y + (h / 2) * sin(w1) + 12 - 12 * p), p, cos(w1) > 0 ? -1 : 1];
      };
      this.SEATS.forEach(([x0, y0], i) => {
        const push = out > 0 ? min(1, big) * (1 - seg(eat, 0, 0.12)) : 0,
          x1 = [10, 14, 22, 30, 12, 24, 34][i],
          y1 = [58, 88, 74, 92, 113, 106, 113][i];
        let X = lerp(x0, x1, push),
          Y = lerp(y0, y1, push),
          o = {};
        if (eat > 0 && a < done) {
          const [Xe, Ye, p, way] = feast(i, a),
            q = ease(seg(a, full, full + 0.22));
          o = { n: p > 0.5 || q < 1 ? 'pigeon-fly-' + (floor(a * 14 + i) & 1) : 'pigeon-peck', way, bare: 1 };
          X = lerp(x1, Xe, q);
          Y = lerp(y1, Ye, q);
        } else if (a >= done) {
          const [Xe, Ye] = feast(i, done),
            q = seg(a, done, done + 0.25);
          X = lerp(Xe, x0, ease(q));
          Y = lerp(Ye, y0, q * q);
          const hic = i === 5 ? hill(seg(a, 5.25, 5.5)) : 0;
          o = { n: hic > 0 ? 'pigeon-sit' : home > 0.5 ? (e.sad > 0.4 ? 'pigeon-peck' : e.ooh > 0.2 ? 'pigeon-coo' : 'pigeon-sit') : 'pigeon-coo', up: 9 * hic + home * (9 * e.ooh * (i % 2 ? 1 : 0.7) + (i === 2 ? 5 * max(0, swing(f, 0.5)) * (e.sad > 0 ? 0 : 1) : 0) + 1.4 * abs(swing({ now: f.now + i * 0.1 }, 1))), hat: 9 * hic + 6 * e.ooh * home, rot: 0.1 * e.b * (1 - e.sad) * home, bare: a < 5.02 };
        } else if (out > 0) o = { n: 'pigeon-coo', sx: 1 - 0.3 * push, sy: 1 + 0.22 * push, way: 1, rot: -0.2 * push, hat: 6 * push };
        else o = { n: a < 1.45 ? 'pigeon-sit' : 'pigeon-coo', way: back > 0.5 ? -1 : 1, up: a > 1.5 ? 3 * more * abs(sin(a * 8 + i)) : 4 * hill(seg(a, 0.35, 0.5)), rot: 0.12 * more };
        this.bird(f, i, X, Y, { ...o, sx: (o.sx || 1) * (1 + 0.55 * fat), sy: (o.sy || 1) * (1 + 0.14 * fat) });
      });
      // (a hat has no business at the table)
      const up = a < 4.4 ? seg(a, full, 3.9) : 1 - seg(a, 4.78, 5.02);
      if (a > full && a < 5.02) f.pic('hat-top', a < 4.4 ? 29 + 14 * up : 69.6 - 16 * up, (a < 4.4 ? 63 : 78.7) - 100 * (a < 4.4 ? up * (2 - up) : up), { sx: 0.6, sy: 0.6, rot: 5 * up });
      // what falls off the table
      if (eat > 0.02 && a < 4.95) f.bits(11, (a - 3.55) % 0.5, x, y - 10, 90, (i, X, Y, r, s) => oval(f, X, min(112, Y), 5 * s, 4 * s, lin(i % 2 ? '#cd8031' : '#f0d3a0'), 1, r));
      if (a > 4.6 && a < 6.2) for (let i = 0; i < 6; i++) oval(f, 46 + i * 17 + 5 * f.r(i, 3), 114 + 3 * f.r(i, 4), 3.4, 2.4, lin('#cd8031'), 1 - seg(a, 5.8, 6.2));
      f.shout(pl() ? 'CIII!' : 'SHHH!', 62, 46, 25, a - 0.42, 0.85, { c: BLUE });
      f.shout(pl() ? 'ROŚNIE…' : 'RISING…', 62, 46, 18, a - 1.65, 0.85, { c: GREEN });
      f.shout(pl() ? 'DZYŃ!' : 'DING!', 134, 42, 18, a - 2.55, 0.4, { c: YELLOW });
      f.shout(pl() ? 'BUŁKA!' : 'BREAD!', 92, 28, 33, a - 2.78, 0.8, { c: RED });
      f.shout(pl() ? 'MNIAM MNIAM!' : 'YUM YUM YUM!', CX, 26, 23, a - 3.75, 0.85, { c: YELLOW });
      f.shout(pl() ? 'BEK!' : 'BURP!', 74, 54, 20, a - 5.28, 0.55, { c: PINK });
    }
  });

  /* ---------- who is where ---------- */

  // The first two are at home there (some of them in two or three flats); the others only drop in.
  QH.SECRETS = {
    accordion: ['se-bread', 'se-toast', 'se-bath'],
    astronomer: ['se-moon', 'se-cheese', 'se-balloon'],
    bass: ['se-dach', 'se-bowling', 'se-egg'],
    broom: ['se-brooms', 'se-pea', 'se-goat'],
    cello: ['se-fridge', 'se-ice', 'se-coat'],
    clock: ['se-nuts', 'se-tag', 'se-cheese'],
    cradle: ['se-parade', 'se-teddy', 'se-balloon'],
    dog: ['se-sofa', 'se-egg', 'se-goat'],
    fish: ['se-star', 'se-lift'],
    ghost: ['se-hats', 'se-coat', 'se-cheese'],
    glasses: ['se-dinner', 'se-catwalk', 'se-balloon'],
    gramophone: ['se-waltz', 'se-bowling', 'se-goat'],
    knitter: ['se-wool', 'se-monster', 'se-egg'],
    leak: ['se-rain', 'se-ice', 'se-coat'],
    morse: ['se-phone', 'se-goat', 'se-egg'],
    novelist: ['se-owl', 'se-draft', 'se-cheese'],
    piano: ['se-boogie', 'se-wig', 'se-balloon'],
    pingpong: ['se-pong', 'se-bowling', 'se-ice'],
    plants: ['se-disco', 'se-goat', 'se-egg'],
    shower: ['se-bath', 'se-ice', 'se-bowling'],
    snorer: ['se-tag', 'se-pea', 'se-coat'],
    tap: ['se-tap', 'se-catwalk', 'se-balloon'],
    tent: ['se-toast', 'se-teddy', 'se-parade'],
    trumpet: ['se-catwalk', 'se-coat', 'se-cheese'],
    any: ['se-ice', 'se-cheese', 'se-egg', 'se-goat', 'se-bowling', 'se-coat', 'se-balloon']
  };
})(typeof window !== 'undefined' ? window : globalThis);
