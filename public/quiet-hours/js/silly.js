/* Quiet Hours: everything silly.

   Poke somebody who is awake, and something happens to them. Every flat has one
   surprise of its own (flats.js); these are the ones that can happen to anybody.
   They are played with the pictures from art/cutouts.py: the room with nobody in
   it, and whoever lives there on their own, who can then be blown up, shrunk,
   dropped, spun, sneezed against a wall or turned into a duck.

   A skit has some of
     d        how long it takes
     noise    [when, what, which one, how loud], or a function that makes such a list
     cues     [when, what to do]
     inside   what can be seen through the window, `u` seconds into it
     outside  what happens in front of the house
     say      a line or two about it, in both languages */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, ceil, min, max, abs, exp, sqrt, random } = Math;
  const W = 168,
    H = 122,
    CX = 84,
    CY = 61;

  /* ---------- how things move ---------- */

  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  const hill = (k) => sin(PI * clamp(k, 0, 1));
  // a little too far, and back
  const over = (k) => {
    k = clamp(k, 0, 1) - 1;
    return 1 + 2.9 * k * k * k + 1.9 * k * k;
  };
  // a wobble that dies away: how long ago, how fast, how soon it stops
  const jelly = (a, f, k) => (a >= 0 && a * k < 7 ? sin(a * f) * exp(-a * k) : 0);
  // what a landing does to somebody: flat first, then a bit too tall
  const plop = (a, v) => {
    const s = a >= 0 ? (v || 0.34) * cos(a * 21) * exp(-a * 6.5) : 0;
    return { sx: 1 + s * 0.8, sy: 1 - s };
  };
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // The layers of a flat that are whoever lives in it. All the rest goes on without them.
  const THEM = { man: 1, ida: 1, wren: 1, family: 1, dog: 1, tail: 1, dad: 1, kiss: 1, ghost: 1, lady: 1, pair: 1, nonna: 1, left: 1, right: 1, her: 1, bela: 1, lou: 1, milo: 1, concha: 1 };
  const theirs = (id, l) => THEM[l] || (id === 'shower' && l === 'duck');
  // Whose steam, sparks and lamps may stay when they are not there.
  const AIR = { accordion: 1, astronomer: 1, cello: 1, clock: 1, cradle: 1, fish: 1, novelist: 1, plants: 1, shower: 1, trumpet: 1 };
  // Where the face is when there is no head in the usual sense: x, y, r
  const FACE = { dog: [87, 47, 12], fish: [84, 67, 12], ghost: [69, 48, 12], tent: [74, 72, 13] };
  // (in the nursery it is the smallest one who counts)
  const BABY = { rest: [71, 85, 8], wow: [76, 73, 9.5], glad: [78, 73, 9.5] };

  /* ---------- big words ---------- */

  // POP! They are painted once and kept.
  const words = new Map();
  let wordsOf = null;
  function word(g, text, x, y, size, o) {
    const q = o || {},
      col = q.c || '#ffd23f',
      key = text + col;
    if (wordsOf !== g.white) {
      words.clear();
      wordsOf = g.white;
    }
    let w = words.get(key);
    if (!w) {
      const c = document.createElement('canvas'),
        k = c.getContext('2d'),
        font = '700 96px "Quiet Sign", "Arial Narrow", sans-serif';
      k.font = font;
      const len = ceil(k.measureText(text).width) + 64;
      c.width = len;
      c.height = 150;
      k.font = font;
      k.textBaseline = 'middle';
      k.lineJoin = 'round';
      k.translate(32, 78);
      k.lineWidth = 34;
      k.strokeStyle = '#2a1a4a';
      k.strokeText(text, 0, 0);
      k.lineWidth = 15;
      k.strokeStyle = '#ffffff';
      k.strokeText(text, 0, 0);
      // brighter at the top, darker at the bottom, like a balloon
      const f = k.createLinearGradient(0, -36, 0, 40),
        [r, u, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)),
        to = (v, q) => `rgb(${[r, u, b].map((x) => Math.round(x + (v - x) * q)).join()})`;
      f.addColorStop(0, to(255, 0.4));
      f.addColorStop(0.42, col);
      f.addColorStop(1, to(0, 0.16));
      k.fillStyle = f;
      k.fillText(text, 0, 0);
      w = { tex: g.texture(c), k: len / 150 };
      // room for more, but not at the expense of whatever is being said just now
      if (words.size > 60)
        for (const [name, old] of words)
          if (performance.now() - old.used > 4000) {
            g.drop(old.tex);
            words.delete(name);
          }
      words.set(key, w);
    }
    w.used = performance.now();
    const a = q.a === undefined ? 1 : q.a,
      hh = size * 1.5,
      ww = hh * w.k,
      v = q.lit || 0.93;
    if (a <= 0) return;
    if (q.within) {
      // all of it has to be seen, and a curtain hangs on either side
      const m = ww / 2 - hh * 0.07 + 9,
        n = hh * 0.4;
      x = m < CX ? clamp(x, m, W - m) : CX;
      y = clamp(y, n, H - n);
    }
    g.push();
    g.move(x, y);
    g.turn(q.rot || 0);
    g.scale(q.sx || 1, q.sy || 1);
    g.quad(w.tex.t, -ww / 2, -hh / 2, ww, hh, 0, 0, 1, 1, [v, v, v], a, 0, 0);
    g.pop();
  }
  QH.word = word;

  /* ---------- one of them, going on ---------- */

  const bodies = new Map();
  // Where somebody is in their room: feet, middle, face, and how much room they take.
  function body(art, id, pose) {
    const key = id + pose;
    let b = bodies.get(key);
    if (b) return b;
    const p = art.at[id + ':cut-' + pose] || art.at[id + ':cut-rest'],
      x0 = p[5],
      y0 = p[6],
      x1 = x0 + p[3] / p[7],
      y1 = y0 + p[4] / p[7],
      f = (id === 'cradle' && BABY[pose]) || (p[8] && p[8].pts && p[8].pts.face) || FACE[id] || [(x0 + x1) / 2, y0 + 14, 12];
    b = { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, feet: [(x0 + x1) / 2, y1 - 1], mid: [(x0 + x1) / 2, (y0 + y1) / 2], face: f };
    bodies.set(key, b);
    return b;
  }
  // By day they go to work on what they sit on, so even at home it is on wheels: picture, and where its feet are.
  const SEAT = {
    leak: ['seat-arm', 105, 114],
    piano: ['seat-stool', 84, 114],
    accordion: ['seat-stool', 71, 114],
    novelist: ['seat-office', 78, 114],
    morse: ['seat-office', 70, 114],
    cello: ['seat-chair', 78, 114]
  };
  QH.SEAT = SEAT;
  class Fun {
    constructor(w, name, t, game, o) {
      this.w = w;
      this.id = w.id;
      this.name = name;
      this.t = t;
      this.game = game; // stage, play, and who else is awake
      this.def = SKITS[name];
      this.seed = floor(random() * 9973);
      Object.assign(this, o);
      if (this.def.begin) this.def.begin(this);
      this.d = this.def.d;
      this.bump = -9; // when somebody last poked them in the middle of it
      this.within = true; // drawing in the window, and not in front of the house
    }
    r(i, j) {
      return h(this.seed, i, j || 0);
    }
    // One of several, but the same one all the way through.
    one(list, i) {
      return list[floor(this.r(i || 0, 77) * list.length) % list.length];
    }
    body(pose, id) {
      return body(this.art, id || this.id, pose || 'rest');
    }
    get b() {
      return this.body('rest');
    }
    // Get ready for a frame.
    set(g, art, t, near, s, tint) {
      this.g = g;
      this.art = art;
      this.now = t;
      this.near = near;
      this.s = s;
      this.tint = tint;
      return t - this.t;
    }

    /* what there is to draw */

    // The room, with nobody in it. It may be turned over, stretched and pushed about.
    // (By day it is another picture, see art/daylight.py.)
    room(o) {
      const { g, art, id } = this,
        q = o || {},
        z = this.near ? '@' : ':',
        lit = { lit: 0, tint: q.tint || this.tint },
        k = q.s || 1;
      g.push();
      g.move(CX + (q.x || 0), CY + (q.y || 0));
      g.turn(q.rot || 0);
      g.scale(k * (q.sx || 1), k * (q.sy || 1));
      g.move(-CX, -CY);
      if (this.w.day) art.draw('day' + z + id, 0, 0, lit);
      else {
        art.draw(id + (this.near ? '@' : ''), 0, 0, lit);
        art.draw(id + ':gone-' + (q.gone || 0), 0, 0, lit);
        this.w.R.pose(this.s, (l, i) => theirs(id, l) || art.draw(id + z + l + '-' + i, 0, 0, lit));
      }
      g.pop();
    }
    // Somebody. x, y: how far from where they usually are; s, sx, sy: how big; way: -1 looks the other way;
    // on: what stays where it is meanwhile (feet, mid, face).
    who(id, pose, o) {
      const { g, art } = this,
        q = o || {};
      let n = id + ':cut-' + pose;
      if (!art.at[n]) n = id + ':cut-' + (pose = 'rest');
      // By day everybody is about at once: from afar a smaller picture will do.
      const m = id + ':mini-' + pose;
      if (this.w && this.w.day && (!this.near || !art.has(n, 3)) && art.has(m, 1)) n = m;
      else if (!art.has(n, 3)) return false;
      const b = body(art, id, pose),
        [px, py] = b[q.on || 'feet'],
        s = q.s || 1,
        v = 0.24 * jelly(this.now - this.bump, 23, 5.5);
      g.push();
      g.move(px + (q.x || 0), py + (q.y || 0));
      g.turn(q.rot || 0);
      g.scale(s * (q.sx || 1) * (q.way || 1) * (1 + v), s * (q.sy || 1) * (1 - v));
      g.move(-px, -py);
      const how = { lit: q.lit || 0, tint: q.tint || this.tint, a: q.a, crop: q.crop },
        seat = this.w && this.w.day && !q.up && SEAT[id];
      if (seat) art.draw(seat[0], seat[1], seat[2], how);
      if (q.behind) q.behind(b.face, b);
      art.draw(n, 0, 0, how);
      // hats, foam, pancakes: whatever moves along with them
      if (q.wear) q.wear(b.face, b);
      g.pop();
      return true;
    }
    // Whoever lives here. If they sit behind something, it is still in front of them as long as they stay about there.
    me(pose, o) {
      const q = o || {},
        ok = this.who(this.id, pose, q);
      if (!q.free && this.art.at[this.id + ':front'] && !(this.w.day && q.up) && abs(q.x || 0) < 26 && abs(q.y || 0) < 34 && abs((q.s || 1) - 1) < 0.3) this.front();
      return ok;
    }
    front() {
      const n = this.w.day ? 'day' + (this.near ? '@' : ':') + this.id + ':front' : this.id + ':front';
      if (this.art.at[n]) this.art.draw(n, 0, 0, { lit: 0, tint: this.tint });
    }
    pic(name, x, y, o) {
      return this.art.draw(name, x, y, { lit: 0, tint: this.tint, ...(o || {}) });
    }
    bit(name, x, y, s, c, a, o) {
      QH.bits.draw(this.g, name, x, y, s, s, c, a, { rot: 0, ...(o || {}) });
    }
    // A cloud that comes out of nowhere, `a` seconds ago.
    poof(x, y, a, size, c) {
      if (a < 0 || a > 0.9) return;
      const k = a / 0.9,
        z = size || 1;
      for (let i = 0; i < 15; i++) {
        const w = i * 2.4 + this.seed,
          r = (10 + 32 * sqrt(k)) * z * (i > 9 ? 0.12 + 0.07 * (i - 9) : 0.6 + 0.4 * h(i, 3, this.seed));
        this.pic('puff-' + (i % 3), x + cos(w) * r * 0.8, y + sin(w) * r, { sx: z * (0.8 + 1.3 * sqrt(k)), sy: z * (0.8 + 1.3 * sqrt(k)), rot: w + k, a: min(1, (1 - k) * 1.7), tint: c || [1, 0.96, 1.05] });
      }
      if (a < 0.45)
        for (let i = 0; i < 8; i++) {
          const w = (i * TAU) / 8 + this.seed;
          this.bit('spark', x + cos(w) * (14 + 120 * a) * z, y + sin(w) * (14 + 120 * a) * z, 15 * z * (1 - a / 0.45), [1.8, 1.5, 0.7], 1, { add: 1 });
        }
    }
    // Little pieces that jump away and fall down. `draw(i, x, y, rot, size)`
    bits(n, a, x, y, v, draw) {
      for (let i = 0; i < n; i++) {
        const w = -PI / 2 + (this.r(i, 1) - 0.5) * 2.6,
          k = v * (0.5 + 0.6 * this.r(i, 2));
        draw(i, x + cos(w) * k * a, y + sin(w) * k * a + 210 * a * a, a * (this.r(i, 3) - 0.5) * 16, 0.6 + 0.6 * this.r(i, 4));
      }
    }
    // Stars and small birds, round somebody's head.
    birds(x, y, a, d) {
      const v = min(1, a * 5) * min(1, (d - a) * 4);
      if (a < 0 || v <= 0) return;
      for (let pass = 0; pass < 2; pass++)
        for (let i = 0; i < 6; i++) {
          const w = (i * TAU) / 6 + a * 4.6,
            z = sin(w);
          if (z < 0 !== (pass === 0)) continue;
          const X = x + cos(w) * 21,
            Y = y + z * 6 + sin(a * 9 + i) * 1.4,
            s = 0.8 + 0.25 * z;
          if (i % 3 === 0 && this.pic('robin-fly-' + (floor(a * 11 + i) % 2), X, Y + 9, { sx: sin(w) > 0 ? -s : s, sy: s, a: v })) continue;
          this.bit('star5', X, Y, 9.5 * s, [1.7, 1.25, 0.3], v, { rot: a * 3 + i });
        }
    }
    // A big word that jumps up at `a` = 0 and stays for `d` seconds.
    shout(text, x, y, size, a, d, o) {
      if (a < 0 || a > d) return;
      const k = over(a / 0.18) * (1 - 0.6 * ease(seg(a, d - 0.15, d)));
      word(this.g, text, x, y, size * max(0.05, k), { rot: -0.1 + 0.05 * sin(a * 9), a: 1 - seg(a, d - 0.15, d), within: this.within, ...(o || {}) });
    }
  }

  /* ---------- the skits ---------- */

  const pl = () => QH.lang === 'pl';
  const RED = '#ff5a4a',
    BLUE = '#5ac8ff',
    PINK = '#ff7ac0',
    GREEN = '#a6e34a';

  // Who somebody can be turned into: picture, size, what it says
  const SHAPES = [
    ['toy-duck', 4.2, 'quack', 0],
    ['snowman-whole', 0.9, 'brr', 0],
    ['unicorn-look', 1.05, 'neigh', 0],
    ['penguin-flap-0', 1.8, 'honk', 2],
    ['cat-meow', 1.75, 'meow', 0],
    ['rabbit-wave', 2.5, 'squeak', 0],
    ['toy-robot-1', 3.1, 'robot', 0],
    ['dragon-sit-0', 2.7, 'growl', 1],
    ['owl-wink', 2.7, 'hoot', 0],
    ['toy-teddy-1', 3.3, 'yip', 0],
    ['santa-pop-0', 1.8, 'hoho', 0],
    ['hedgehog-peek', 2.7, 'chirp', 0],
    ['bear-wave', 1.3, 'growl', 0],
    ['ginger-dance-0', 3.6, 'giggle', 0]
  ];
  // Who runs off with other people's slippers: pictures, how many, size, noise
  const THIEVES = [
    ['penguin-walk-', 4, 1.15, 'honk', 2],
    ['ginger-run-', 4, 1.7, 'giggle', 1],
    ['mouse-run-', 4, 1.6, 'squeak', 1]
  ];

  const SKITS = {
    // Right in the face. (It starts when the snowball lands, see main.js.)
    snowman: {
      d: 3.7,
      face: true,
      noise: [[0.02, 'squish'], [0.35, 'boing', 1, 0.6], [1.0, 'squeak', 1, 0.7], [1.7, 'rattle', 0, 0.8], [2.3, 'poof'], [2.34, 'pop', 2], [2.7, 'giggle', 0]],
      say: { en: ['Bullseye.', 'A carrot suits everybody.'], pl: ['Prosto w nos!', 'Z marchewką każdemu do twarzy.'] },
      inside(f, u) {
        const shake = u > 1.7 && u < 2.3 ? sin(u * 46) : 0,
          hit = exp(-u / 0.12);
        f.room();
        f.me(u < 2.3 ? 'rest' : u < 3.1 ? 'wow' : 'glad', { rot: -0.13 * hit + 0.05 * shake, sx: 1 + 0.12 * hit, sy: 1 - 0.14 * hit + (u > 2.3 ? 0.12 * jelly(u - 2.3, 20, 6) : 0) });
        const [x, y, r] = f.b.face,
          k = r / 7.2;
        if (u < 2.3) {
          const A = 0.24 * shake + 0.07 * sin(u * 3),
            z = k * (1 + 0.25 * jelly(u, 19, 5)),
            n = u < 0.5 ? 'wide' : u < 0.95 ? 'left' : u < 1.4 ? 'right' : u < 1.7 ? 'happy' : 'sneeze',
            X = x + shake * 2.5,
            Y = y - 2;
          f.pic('snowman-head-' + n, X - sin(A) * 10 * z, Y + cos(A) * 10 * z, { sx: z, sy: z, rot: A });
          f.pic('snowman-nose', X, Y + 0.5, { sx: z, sy: z, rot: A });
          if (u < 0.3) f.poof(x, y, u * 1.5, 0.55);
        } else {
          const a = u - 2.3;
          f.bits(12, a, x, y, 95, (i, X, Y, rot, s) => f.pic('lump-' + (i % 3), X, Y, { sx: s * 0.62, sy: s * 0.62, rot, tint: [1.15, 1.2, 1.35] }));
          f.pic('snowman-nose', x + 46 * a, y - 70 * a + 210 * a * a, { sx: k, sy: k, rot: a * 15 });
          f.poof(x, y, a, 0.6);
        }
        f.shout(pl() ? 'PLASK!' : 'SPLAT!', x + (x < CX ? 44 : -44), 26, 17, u, 0.9, { c: '#4fb4ff' });
      }
    },

    // Somebody forgot to tie the knot.
    balloon: {
      d: 5.3,
      open: true,
      noise: [[0.12, 'pump', 0], [0.57, 'pump', 1], [1.02, 'pump', 2], [1.95, 'boing', 0, 0.7], [2.5, 'pfft'], [4.25, 'thud'], [4.28, 'squish'], [4.45, 'tweet', 1], [4.8, 'tweet', 3]],
      say: { en: ['Pffffffft!', 'Somebody forgot to tie the knot.'], pl: ['Pffffffft!', 'Ktoś zapomniał zawiązać supełek.'] },
      size: (u) => 1 + 0.12 * over(seg(u, 0.12, 0.42)) + 0.13 * over(seg(u, 0.57, 0.87)) + 0.16 * over(seg(u, 1.02, 1.32)),
      inside(f, u) {
        f.room();
        const z = this.size(u);
        if (u < 2.5) {
          const up = ease(seg(u, 1.35, 2.0)),
            bump = jelly(u - 1.95, 17, 5);
          f.me(u < 0.57 ? 'rest' : 'wow', { sx: z * 1.08, sy: z * 0.97, y: -up * 17 + up * 2 * sin(u * 6) + 4 * bump, rot: up * (0.1 * sin(u * 4.4) + 0.12 * bump), free: u > 1.4 });
          f.shout(pl() ? 'FUUU!' : 'PUFF!', 34, 24, 13, u - 0.12, 0.4, { c: BLUE });
          f.shout(pl() ? 'FUUU!' : 'PUFF!', 128, 26, 16, u - 0.57, 0.4, { c: BLUE });
          f.shout(pl() ? 'FUUUU!' : 'PUFFF!', 40, 26, 19, u - 1.02, 0.45, { c: BLUE });
        } else if (u > 4.25) {
          const a = u - 4.25;
          f.me(a < 0.8 ? 'wow' : 'rest', { ...plop(a, 0.42), rot: 0.06 * sin(a * 8) * (1 - seg(a, 0.4, 1)) });
          const [x, y] = f.body('wow').face;
          f.birds(x, y - 13, a, 1.05);
        } else if (!f.w.sealed) f.front();
        if (f.w.sealed && u >= 2.5 && u <= 4.25) this.fly(f, u, 0.42);
      },
      outside(f, u) {
        if (u >= 2.5 && u <= 4.25 && !f.w.sealed) this.fly(f, u, 1);
      },
      // Three times round, letting off air.
      fly(f, u, room) {
        const way = f.w.q.col < f.game.stage.L.cols / 2 ? 1 : -1,
          at = (p) => {
            const a = p * TAU * 2.5,
              r = 118 * room * sin(PI * clamp(p, 0, 1));
            return [way * (sin(a) * r * 1.25 + 60 * room * sin(PI * p)), -(1 - cos(a)) * r * 0.5 + 12 * sin(a * 2) * room, a];
          },
          p = seg(u, 2.5, 4.25),
          b = f.b,
          z = lerp(1.41, 1, p);
        for (let i = 7; i > 0; i--) {
          const q = p - i * 0.022;
          if (q < 0) continue;
          const [x, y] = at(q);
          f.pic('puff-' + (i % 3), b.mid[0] + x, b.mid[1] + y, { sx: 0.5 + i * 0.13, sy: 0.5 + i * 0.13, a: 0.5 * (1 - i / 8), rot: i + u, lit: room === 1 ? 1 : 0, tint: room === 1 ? [1.5, 1.5, 1.7] : f.tint });
        }
        const [x, y, a] = at(p);
        f.who(f.id, 'wow', { on: 'mid', x, y, rot: way * a + 0.35 * sin(u * 31), s: z, lit: room === 1 ? 1 : 0, tint: room === 1 ? [1.35, 1.3, 1.25] : f.tint });
        const P0 = at(max(0, p - 0.03));
        f.shout('PFFFFT!', b.mid[0] + P0[0] - way * 40, b.mid[1] + P0[1] + 46, 18, u - 2.6, 1.3, { c: RED });
      }
    },

    // Three of them, each worse than the one before.
    hiccup: {
      d: 4.1,
      noise: [[0.15, 'hic', 0], [0.55, 'thud', 0, 0.4], [1.15, 'hic', 0], [1.62, 'thud', 0, 0.6], [2.15, 'hic', 1], [2.32, 'crash', 0, 0.5], [2.5, 'gasp'], [3.2, 'slide', 1], [3.42, 'thud'], [3.5, 'giggle', 1]],
      say: { en: ['Hic!', 'They say a good fright helps. Try it.'], pl: ['Hyk! Hyk! HYK!', 'Podobno pomaga, jak ktoś przestraszy. Spróbujcie!'] },
      inside(f, u) {
        const b = f.b,
          top = b.y0 + 13;
        let y = 0,
          rot = 0,
          pose = 'rest',
          sq = { sx: 1, sy: 1 },
          jolt = 0;
        const hop = (t0, d, v) => {
          const k = (u - t0) / d;
          if (k > 0 && k < 1) {
            y = -v * hill(k);
            pose = 'wow';
            sq = { sx: 1 - 0.1 * hill(k), sy: 1 + 0.13 * hill(k) };
          } else if (k >= 1) {
            sq = plop(u - t0 - d, 0.2 + v * 0.004);
            jolt = 1.6 * jelly(u - t0 - d, 40, 9);
          }
        };
        hop(0.15, 0.4, 15);
        if (u > 1.1) hop(1.15, 0.47, 30);
        if (u > 2.1) {
          // and this time the head stays in the ceiling
          const a = u - 2.15;
          pose = a < 1.9 ? 'wow' : 'rest';
          sq = { sx: 1, sy: 1 };
          if (a < 0.17) y = -top * ease(a / 0.17);
          else if (a < 1.05) {
            y = -top;
            rot = 0.09 * sin(u * 24) * (1 - seg(a, 0.8, 1));
            jolt = 2 * jelly(a - 0.17, 50, 9);
          } else if (a < 1.27) y = -top * (1 - seg(a, 1.05, 1.27) ** 2);
          else {
            sq = plop(a - 1.27, 0.45);
            jolt = 2.4 * jelly(a - 1.27, 40, 8);
          }
          if (a < 0) y = 0;
        }
        f.room({ y: jolt });
        f.me(pose, { y, rot, ...sq, on: rot ? 'face' : 'feet', free: y < -8 });
        const a = u - 2.32,
          x = b.face[0];
        if (a > 0 && a < 1.2) f.bits(11, a, x, 4, 34, (i, X, Y, r, s) => f.pic('lump-' + (i % 3), X, Y + 4, { sx: s * 0.4, sy: s * 0.34, rot: r, tint: mix(f.tint, [1.1, 1.05, 1], 0.4) }));
        const side = x < CX ? 1 : -1,
          say = pl() ? 'HYK!' : 'HIC!';
        f.shout(say, x + side * 38, 40, 14, u - 0.15, 0.55, { c: BLUE });
        f.shout(say, x + side * 42, 32, 18, u - 1.15, 0.6, { c: GREEN });
        f.shout(say, x + side * 50, 44, 25, u - 2.15, 0.9, { c: RED });
      }
    },

    // The mouse is delighted.
    tiny: {
      d: 5.2,
      noise: [[0.1, 'slide', 1], [0.75, 'patter'], [1.55, 'squeak', 0], [1.75, 'squeak', 1], [2.2, 'kiss'], [2.5, 'giggle', 0, 0.6], [3.1, 'patter'], [4.0, 'slide', 0], [4.45, 'boing', 0]],
      say: { en: ['Oops.', 'At last, somebody the right size for the mouse.'], pl: ['Ojej, ktoś się skurczył!', 'Myszka nareszcie ma z kim pogadać.'] },
      inside(f, u) {
        const b = f.b,
          [x0, y0] = b.feet,
          way = x0 < CX ? 1 : -1,
          small = 0.36,
          meet = way > 0 ? max(26, 74 - x0) : min(-26, 94 - x0),
          s = u < 4 ? lerp(1, small, over(seg(u, 0.1, 0.55))) : lerp(small, 1, over(seg(u, 4.02, 4.5))),
          Y = min(0, 114 - y0);
        let x = 0,
          run = 0,
          dir = 1;
        if (u > 0.75 && u < 3.1) {
          x = meet * ease(seg(u, 0.75, 1.5));
          run = u < 1.5 ? 1 : 0;
          dir = way;
        } else if (u >= 3.1) {
          x = meet * (1 - ease(seg(u, 3.1, 3.85)));
          run = u < 3.85 ? 1 : 0;
          dir = u < 3.85 ? -way : 1;
        }
        const jump = 8 * hill(seg(u, 1.55, 1.85)) + 4 * hill(seg(u, 2.5, 2.7)) + 4 * hill(seg(u, 2.7, 2.9));
        f.room();
        // the mouse, from the other side
        const mx = way > 0 ? lerp(190, x0 + meet + 25, ease(seg(u, 0.7, 1.5))) : lerp(-22, x0 + meet - 25, ease(seg(u, 0.7, 1.5))),
          out = ease(seg(u, 3.05, 4.0)) * 130 * way,
          mrun = u < 1.5 || u > 3.05,
          mway = u > 3.05 ? way : -way,
          my = y0 + Y + 1 - 7 * hill(seg(u, 1.6, 1.9)) - 4 * hill(seg(u, 2.55, 2.75)) - 4 * hill(seg(u, 2.75, 2.95));
        f.pic(mrun ? 'mouse-run-' + (floor(u * 14) % 4) : 'mouse-flute', mx + out, my, { sx: 1.5 * mway, sy: 1.5 });
        f.me(u < 0.7 || (u > 1.5 && u < 2.2) ? 'wow' : u < 3 ? 'glad' : 'rest', { s, x, y: lerp(0, Y, seg(u, 0.1, 0.5) * (1 - seg(u, 4, 4.4))) - run * 3 * abs(sin(u * 24)) - jump, rot: run * 0.13 * sin(u * 24), way: dir, sy: 1 + (u > 4.45 ? 0.16 * jelly(u - 4.45, 21, 5) : 0), free: u > 0.2 });
        if (u > 2.15 && u < 3.1)
          for (let i = 0; i < 4; i++) {
            const k = (u - 2.15) * 1.1 - i * 0.16;
            if (k > 0 && k < 1) f.pic('deco-heart', x0 + meet + way * 12 + sin(k * 7 + i) * 6, y0 + Y - 24 - 34 * k, { sx: 0.75, sy: 0.75, a: 1 - k, rot: 0.2 * sin(k * 9), tint: [1.5, 0.75, 0.85] });
          }
      }
    },

    // Down behind the sill ... and up again, rather large.
    giant: {
      d: 4.2,
      noise: [[0.05, 'zip', 1], [0.6, 'giggle', 0, 0.5], [1.15, 'whoosh'], [1.22, 'boo'], [1.75, 'giggle', 1], [2.95, 'zip', 1], [3.35, 'zip', 0], [3.6, 'pop', 2]],
      say: { en: ['Peekaboo!', 'You look very small from in here.'], pl: ['A kuku!', 'Stąd jesteście malutkie jak mrówki.'] },
      inside(f, u) {
        f.room();
        if (u < 1.1) f.me('rest', { y: 128 * ease(seg(u, 0.05, 0.35)) });
        else if (u > 3.3) f.me('glad', { y: 128 * (1 - over(seg(u, 3.32, 3.65))) });
        else if (f.art.at[f.id + ':front']) f.front();
        if (f.w.sealed) this.big(f, u);
        // somebody is trying not to laugh
        if (u > 0.4 && u < 1.1) f.shout(pl() ? 'HI HI' : 'HEE HEE', CX, 108, 9, u - 0.45, 0.6, { c: PINK });
      },
      outside(f, u) {
        if (!f.w.sealed) this.big(f, u);
      },
      big(f, u) {
        if (u < 1.12 || u > 3.3) return;
        const pose = u < 1.75 ? 'wow' : 'glad',
          b = f.body(pose),
          [fx, fy, r] = b.face,
          s = 33 / r,
          up = over(seg(u, 1.12, 1.42)) * (1 - ease(seg(u, 2.95, 3.25))),
          y = lerp(190, 60, up),
          rot = 0.07 * sin(u * 5.2) * (u > 1.6 ? 1 : 0),
          sill = 121;
        // nothing of it is to be seen below the sill
        f.who(f.id, pose, { on: 'face', x: CX - fx + 7 * sin(u * 2.6), y: y - fy, s, sy: 1 + 0.06 * jelly(u - 1.42, 22, 4), rot, crop: [-99, -99, 400, fy + (sill - y) / s], tint: f.tint.map((v) => v * 0.78) });
        f.shout(pl() ? 'A KUKU!' : 'PEEKABOO!', CX, -14, 27, u - 1.25, 1.6, { c: '#ffd23f' });
      }
    },

    // Which way is up?
    tumble: {
      d: 5,
      air: false,
      noise: [[0.25, 'creak', 0], [0.4, 'slide', 0], [1.05, 'clank'], [1.45, 'slide', 1], [1.75, 'thud'], [1.85, 'quack'], [2.1, 'gasp'], [2.75, 'creak', 1], [2.9, 'slide', 0], [3.5, 'clank'], [3.75, 'slide', 1], [4.05, 'thud'], [4.2, 'giggle', 0]],
      say: { en: ['Whoa!', 'Who turned the house upside down?'], pl: ['O rety!', 'Kto przewrócił dom do góry nogami?'] },
      inside(f, u) {
        const b = f.b,
          [mx, my] = b.mid,
          a = PI * over(seg(u, 0.3, 1.1)) + PI * over(seg(u, 2.8, 3.55)),
          // big enough to fill the window whichever way it stands
          z = min(1.52, abs(cos(a)) + abs(sin(a)) * (W / H)),
          turn = (x, y, w, k) => {
            const X = (x - CX) * k,
              Y = (y - CY) * k;
            return [CX + X * cos(w) - Y * sin(w), CY + X * sin(w) + Y * cos(w)];
          };
        f.room({ rot: a, s: z });
        let p,
          rot,
          pose = 'wow',
          sq = {},
          k = 1;
        if (u < 1.45) {
          p = turn(mx, my, a, z);
          rot = a;
          k = z;
          pose = u < 0.5 ? 'rest' : 'wow';
        } else if (u < 1.75) {
          // let go
          const q = seg(u, 1.45, 1.75);
          p = [W - mx, lerp(H - my, my, q * q)];
          rot = PI + PI * ease(q);
        } else if (u < 2.8) {
          p = [W - mx, my];
          rot = 0;
          sq = plop(u - 1.75, 0.4);
        } else if (u < 3.75) {
          p = turn(mx, H - my, a, z);
          rot = a - PI;
          k = z;
        } else {
          const q = seg(u, 3.75, 4.05);
          p = [mx, lerp(H - my, my, q * q)];
          rot = q < 1 ? PI + PI * ease(q) : 0;
          sq = plop(u - 4.05, 0.4);
          pose = u > 4.4 ? 'glad' : 'wow';
        }
        // whatever was not nailed down
        const loose = (n, s, x, i) => {
          const t0 = 1.35 + i * 0.09;
          if (u < t0) return;
          let q = (u - t0) / 0.42,
            y = H - 4,
            X = x,
            w = 0;
          if (q < 1) {
            y = lerp(-14, H - 4, q * q);
            w = (1 - q) * 5;
          } else y -= abs(jelly(u - t0 - 0.42, 13, 5)) * 26;
          if (u > 2.8) {
            const v = seg(u, 2.8, 3.3);
            X += 190 * v * v * (i % 2 ? 1 : -1);
            y -= 60 * v;
            w = v * 6;
          }
          if (u < 3.3) f.pic(n, X, y, { sx: s, sy: s, rot: w });
        };
        loose('toy-duck', 1.3, (W - mx + 58) % 150, 1);
        loose('toy-boot', 1.2, (W - mx + 98) % 150, 2);
        loose('toy-ball', 1.1, (W - mx + 40) % 150, 0);
        if (sq.sx) {
          const y = p[1] + b.h / 2;
          f.who(f.id, pose, { on: 'feet', x: p[0] - b.feet[0], y: y - b.feet[1] - 1, ...sq });
        } else f.who(f.id, pose, { on: 'mid', x: p[0] - mx, y: p[1] - my, rot, s: k });
        if (u < 0.3 || u > 3.98) f.front();
        f.shout(pl() ? 'ŁUP!' : 'THUD!', W - mx + (mx < CX ? -46 : 46), 40, 19, u - 1.75, 0.8, { c: RED });
        if (u > 1.9 && u < 2.8) f.birds(W - mx + (b.face[0] - mx), b.face[1] - 13, u - 1.9, 0.9);
      }
    },

    // A... a... A-PSIK!
    pancake: {
      d: 4.6,
      noise: [[0.05, 'gasp', 0, 0.7], [0.6, 'gasp', 0, 1], [1.02, 'sneeze', 0], [1.3, 'fwoosh'], [1.5, 'splat', 0, 1], [1.52, 'clank', 0, 0.5], [2.5, 'squeak', 2, 0.7], [2.95, 'squeak', 3, 0.7], [3.45, 'pop', 4], [3.5, 'boing', 2, 0.7]],
      say: { en: ['Aaa… tchoo!', 'Bless you! Flat as a pancake.'], pl: ['A… a… A PSIK!', 'Na zdrowie! I naleśnik gotowy.'] },
      cues: [
        [
          1.32,
          (f) => {
            const { play } = f.game,
              q = f.w.q;
            f.w.lag -= 14;
            if (!f.w.sealed) {
              play.sparks(q.x + CX, q.y + 60, 16, null, 190);
              play.float('star5', q.x + CX, q.y + 70, [1.6, 1.4, 1.1], 7, 12);
              play.puff(q.x + CX, q.y + 70, 9, 'front', 1.5);
            }
          }
        ]
      ],
      inside(f, u) {
        const b = f.b,
          [fx, fy] = b.face;
        let o,
          jolt = 0,
          pose = 'rest';
        if (u < 1.3) {
          const a = hill(seg(u, 0.05, 0.55)) * 0.55 + seg(u, 0.6, 1.2);
          o = { sx: 1 + 0.05 * a, sy: 1 + 0.09 * a, rot: -0.12 * a * (fx < CX ? 1 : -1) };
          pose = a > 0.25 ? 'wow' : 'rest';
          if (u > 1.2) o = { sx: 1.1, sy: 0.86, y: 3 };
        } else if (u < 3.45) {
          // against the wall, and slowly down
          const k = ease(seg(u, 1.3, 1.48)),
            flat = u > 1.48 ? 1 : 0,
            a = u - 1.48,
            down = ease(seg(u, 2.35, 3.4)),
            y = lerp(my(b), 44, k) + down * 34 - my(b),
            x = lerp(0, CX + (b.mid[0] - CX) * 0.4 - b.mid[0], k);
          jolt = 2.5 * jelly(a, 45, 8);
          pose = 'wow';
          o = { on: 'mid', x, y, s: lerp(1, 0.72, k), sx: flat ? 1.42 + 0.14 * jelly(a, 30, 7) : 1, sy: flat ? 0.8 - 0.1 * jelly(a, 30, 7) : 1, rot: 0.12 * k + (down > 0 && down < 1 ? 0.03 * sin(u * 22) : 0) };
        } else {
          const k = over(seg(u, 3.45, 3.75)),
            x = CX + (b.mid[0] - CX) * 0.4 - b.mid[0];
          pose = u < 4 ? 'wow' : 'glad';
          o = { on: 'feet', x: x * (1 - k), y: -8 * (1 - k), s: lerp(0.72, 1, k), sx: lerp(1.42, 1, k), sy: lerp(0.8, 1, k) + 0.12 * jelly(u - 3.6, 22, 5) };
        }
        f.room({ y: jolt });
        f.me(pose, { ...o, free: u > 1.3 });
        const side = fx < CX ? 1 : -1,
          X = fx + side * 44;
        f.shout('A…', X, fy + 6, 13, u - 0.1, 0.42, { c: BLUE });
        f.shout('A… A…', X, fy, 16, u - 0.62, 0.5, { c: BLUE });
        f.shout(pl() ? 'PSIK!' : 'TCHOO!', CX, 92, 30, u - 1.3, 1.05, { c: RED });
        if (u > 1.3 && u < 2) for (let i = 0; i < 12; i++) f.bit('dent', CX + (f.r(i, 5) - 0.5) * 60 * (1 + 3 * (u - 1.3)), 60 + (f.r(i, 6) - 0.5) * 70 * (1 + 2 * (u - 1.3)), 6, [1.4, 1.5, 1.7], 1 - (u - 1.3) / 0.7);
      }
    },

    // Round and round, until the room goes round by itself.
    dizzy: {
      d: 4.8,
      air: false,
      noise: [[0.05, 'spin'], [0.6, 'whizz'], [1.2, 'spin'], [2.05, 'boing', 1, 0.7], [2.2, 'tweet', 0], [2.6, 'tweet', 2], [3.0, 'tweet', 4], [3.3, 'tweet', 1], [4.2, 'thud', 0, 0.6]],
      say: { en: ['Wheeeee!', 'And now the room won’t stop.'], pl: ['Wiuuuuu!', 'A teraz kręci się cały pokój.'] },
      inside(f, u) {
        const b = f.b;
        if (u < 2.05) {
          const p = seg(u, 0, 2.05),
            a = TAU * 11 * (p * p * 0.6 + p * 0.4),
            x = 20 * sin(u * 4.6) * seg(u, 0.3, 0.8) * (1 - seg(u, 1.8, 2.05));
          f.room();
          const c = cos(a),
            v = seg(u, 0.35, 0.9);
          f.me(floor(a / PI) % 2 ? 'glad' : 'rest', { on: 'mid', x, sx: abs(c) < 0.12 ? 0.12 : c, sy: 1 + 0.04 * v, y: -3 * v, rot: 0.08 * sin(u * 9), free: v > 0 });
          // speed
          for (let i = 0; i < 7; i++) {
            const y = lerp(b.y0 + 8, b.y1 - 4, (i + 0.5) / 7),
              w = (b.w * 0.42 + 9 * sin(i * 2)) * (0.8 + 0.2 * v),
              q = a * 1.1 + i * 1.7;
            for (let j = 0; j < 9; j++) {
              const p0 = q + j * 0.26,
                p1 = p0 + 0.27,
                X = b.mid[0] + x;
              if (sin(p0) < -0.25) continue;
              f.g.line(X + cos(p0) * w, y + sin(p0) * 5, X + cos(p1) * w, y + sin(p1) * 5, 2.1 * (j / 9) + 0.5, [1.6, 1.5, 1.2], 0.7 * v * (j / 9), 1);
            }
          }
        } else {
          const a = u - 2.05,
            v = exp(-a * 0.75) * (1 - seg(a, 1.9, 2.3)),
            r = 0.3 * sin(a * 3.4) * v;
          f.room({ rot: -0.1 * sin(a * 2.9) * v, s: 1 + 0.12 * v });
          f.me(a < 1.9 ? 'wow' : 'rest', { rot: r, x: 24 * sin(a * 2.3) * v, sy: 1 + 0.05 * sin(a * 7) * v, free: true });
          const [x, y] = f.body('wow').face,
            [px, py] = b.feet;
          f.birds(px + (x - px) * cos(r) - (y - 14 - py) * sin(r) + 24 * sin(a * 2.3) * v, py + (y - 14 - py) * cos(r), a, 2.1);
        }
      }
    },

    // Out through the floor, in through the ceiling.
    loop: {
      d: 4.7,
      noise: [[0.05, 'gasp'], [0.32, 'flapdoor'], [0.4, 'slide', 1], [1.3, 'slide', 1], [1.95, 'slide', 1], [2.5, 'slide', 1], [2.95, 'whoosh'], [3.3, 'thud'], [3.33, 'crash', 0, 0.4], [3.5, 'honk', 2, 0.7], [3.9, 'giggle', 0]],
      say: { en: ['Not again!', 'Out through the floor, in through the ceiling.'], pl: ['O nie, znowu!', 'Wypada podłogą, wpada sufitem.'] },
      inside(f, u) {
        const b = f.body('wow'),
          len = b.h + H + 22,
          T0 = 0.38,
          T1 = 3.3,
          p = seg(u, T0, T1),
          way = 4 * len * Math.pow(p, 1.55),
          n = min(3, floor((way + b.y1 + 11) / len)),
          y = u >= T1 ? 0 : ((way + b.y1 + 11) % len) - b.y1 - 11,
          a = u - T1;
        f.room({ y: 2.4 * jelly(a, 40, 8) });
        const hole = u < 0.75 ? ease(seg(u, 0.25, 0.38)) * (1 - seg(u, 0.6, 0.75)) : 0;
        if (hole > 0) f.g.blot(b.feet[0], b.feet[1] + 1, 44 * hole, 11 * hole, [0.01, 0.006, 0.02], 1);
        const others = [null, null, ['penguin-flap-', 1.2, 2], ['cat-leap', 1.15, 0]],
          o = others[n];
        if (o && u < T1) f.pic(o[2] ? o[0] + (floor(u * 12) % 2) : o[0], b.mid[0] + (b.mid[0] < CX ? 1 : -1) * 48, y + b.y1 - 34, { sx: o[1], sy: o[1], rot: 0.3 * sin(u * 9) });
        if (u < T0) f.me('wow', { y: 3 * ease(seg(u, 0.1, 0.38)) });
        else if (u < T1) f.who(f.id, n % 2 ? 'glad' : 'wow', { on: 'mid', y: y, rot: n === 1 ? PI : n === 2 ? 0.45 * sin(u * 8) : 0.2 * sin(u * 13) });
        else f.me(a < 0.9 ? 'wow' : 'glad', plop(a, 0.5));
        // the same way, one floor late
        if (u > T1 + 0.2) {
          const q = u - T1 - 0.2,
            X = b.mid[0] + (b.mid[0] < CX ? 1 : -1) * 46,
            Y = min(1, q / 0.35) ** 2 * 128 - 14;
          f.pic(q < 0.35 ? 'penguin-flap-' + (floor(u * 12) % 2) : q < 0.8 ? 'penguin-bow' : 'penguin-walk-0', X + (q > 0.95 ? (q - 0.95) * 60 * (b.mid[0] < CX ? 1 : -1) : 0), Y, { sx: b.mid[0] < CX ? 1 : -1, sy: 1 });
        }
        if (u > T0 && u < T1) f.shout('AAAAA!', b.mid[0] + (b.mid[0] < CX ? 48 : -48), 22, 15, (u - T0) % 0.97, 0.7, { c: RED });
        const [x, yy] = b.face;
        if (a > 0) f.birds(x, yy - 13, a, 1.2);
      }
    },

    // Somebody's slipper has been stolen.
    chase: {
      d: 5.6,
      begin(f) {
        f.thief = THIEVES[f.id === 'dog' ? 1 : f.id === 'plants' ? 2 : floor(f.r(1) * THIEVES.length)];
      },
      noise: (f) => [[0.15, f.thief[3], f.thief[4]], [0.5, 'gasp'], [0.75, 'patter'], [1.8, 'patter'], [2.1, f.thief[3], f.thief[4]], [2.95, 'patter'], [3.15, f.thief[3], f.thief[4]], [3.3, f.thief[3], f.thief[4]], [3.45, f.thief[3], f.thief[4]], [4.35, 'thud', 0, 0.7], [4.75, 'pop', 1], [4.85, 'boing', 3, 0.7], [4.95, 'giggle', 0]],
      say: { en: ['Stop, thief!', 'That was somebody’s other slipper.'], pl: ['Łapać złodzieja!', 'Porwał komuś kapeć.'] },
      inside(f, u) {
        const [n, m, k] = f.thief,
          b = f.b,
          x0 = b.mid[0],
          y1 = min(118, b.feet[1] + 2),
          bob = abs(sin(u * 17)),
          half = b.w / 2;
        const thief = (x, way, i, boot) => {
          f.pic(n + (floor(u * 15 + i) % m), x, y1 - 1.5 * abs(sin(u * 15 + i)), { sx: k * way, sy: k });
          if (boot) f.pic('toy-boot', x + way * 2, y1 - (n === 'penguin-walk-' ? 44 : n === 'ginger-run-' ? 36 : 24), { sx: 1.1 * way, sy: 1.1, rot: 0.2 * sin(u * 15) });
        };
        const me = (x, way) => f.who(f.id, way > 0 === (floor(u * 3) % 2 > 0) ? 'wow' : 'glad', { x: x - x0, y: -6 * bob, rot: way * 0.13 + 0.07 * sin(u * 17), way });
        f.room();
        if (u < 0.75) {
          thief(lerp(-20, 30, ease(seg(u, 0.1, 0.6))), 1, 0, u > 0.35);
          f.me(u < 0.45 ? 'rest' : 'wow', { y: -9 * hill(seg(u, 0.45, 0.72)) });
        } else if (u < 1.75) {
          const p = seg(u, 0.75, 1.7);
          thief(lerp(30, 240, p), 1, 0, 1);
          me(lerp(x0, x0 + W + half, seg(u, 0.9, 1.75) ** 1.2), 1);
        } else if (u < 2.9) {
          const p = seg(u, 1.8, 2.85);
          thief(lerp(W + 20, -90 - half * 2, p), -1, 0, 1);
          me(lerp(W + 70 + half, -40 - half, p), -1);
        } else if (u < 4.2) {
          // and now there are five of them
          const p = seg(u, 2.95, 4.15);
          me(lerp(-half, W + 130 + half, p), 1);
          for (let i = 0; i < 5; i++) thief(lerp(-half - 60 - i * 27, W + 90 - i * 27, p), 1, i, 0);
        } else {
          const a = u - 4.35,
            drop = seg(u, 4.2, 4.35);
          if (a < 0) f.who(f.id, 'wow', { y: -(1 - drop * drop) * (b.y1 + 8), rot: 0.2 });
          else f.me(u < 5 ? 'wow' : 'glad', a < 0.5 ? plop(a, 0.4) : { sy: 1 - 0.16 * exp(-max(0, u - 4.85) * 9) * (u > 4.85 ? 1 : 0) });
          // here you are, we have finished with it
          const q = seg(u, 4.6, 4.85),
            [fx, fy, r] = b.face;
          if (u > 4.6) f.pic('toy-boot', lerp(W + 14, fx, q), lerp(60, fy - r * 1.15, q) - 30 * hill(q), { sx: 1.35, sy: 1.35, rot: (1 - q) * 7 + (q >= 1 ? 0.12 * jelly(u - 4.85, 16, 4) : 0) });
        }
      }
    },

    // The wrong page of the right book.
    spell: {
      d: 5,
      begin(f) {
        const { art } = f.game.stage,
          l = SHAPES.filter((s) => art.has(s[0], 2)).sort((a, b) => h(f.seed, a[0].length, a[1] * 10) - h(f.seed, b[0].length, b[1] * 10));
        f.shapes = l.length > 2 ? l.slice(0, 3) : SHAPES.slice(0, 3);
      },
      noise: (f) => [[0.02, 'sparkle'], [0.45, 'poof'], ...f.shapes.map((s, i) => [0.6 + i * 1.05, s[2], s[3]]), [1.5, 'poof'], [2.55, 'poof'], [3.6, 'poof'], [3.8, 'gasp'], [4.2, 'giggle', 0]],
      say: { en: ['Abracadabra!', 'Wrong page.'], pl: ['Abrakadabra!', 'Ups. To nie to zaklęcie.'] },
      inside(f, u) {
        const b = f.b,
          [x, y] = b.feet,
          cy = min(b.mid[1], 74),
          n = floor((u - 0.45) / 1.05);
        f.room();
        if (u < 0.45) {
          f.me('rest', { rot: 0.03 * sin(u * 60), sy: 1 + 0.05 * sin(u * 45) * seg(u, 0.1, 0.45) });
          for (let i = 0; i < 10; i++) {
            const a = i * 0.63 + u * 9;
            f.bit('spark', b.mid[0] + cos(a) * 44 * (1 - u), cy + sin(a) * 46 * (1 - u), 14, i % 2 ? [1.8, 1.4, 0.5] : [0.9, 1.3, 1.9], min(1, u * 5), { add: 1, rot: u * 4 });
          }
        } else if (n < 3) {
          const [p, s] = f.shapes[n],
            a = u - 0.45 - n * 1.05,
            z = s * over(seg(a, 0, 0.22)),
            hop = 9 * hill(seg(a, 0.3, 0.55)) + 6 * hill(seg(a, 0.6, 0.8)),
            way = floor(a * 3.2) % 2 ? -1 : 1;
          f.pic(p, clamp(x, 44, 124), min(y, 113) - hop, { sx: z * way * (1 + 0.05 * sin(a * 12)), sy: z * (1 - 0.05 * sin(a * 12)), rot: 0.07 * sin(a * 9) });
        } else {
          const a = u - 3.6;
          f.me(a < 0.75 ? 'wow' : 'glad', { ...plop(a, 0.3) });
        }
        for (let i = 0; i < 4; i++) f.poof(i === 0 || i === 3 ? b.mid[0] : clamp(x, 44, 124), cy, u - 0.45 - i * 1.05, 1.15);
        const w = ['PUF!', 'PUF!', 'PUF!', 'PUF!'];
        for (let i = 0; i < 4; i++) f.shout(pl() ? w[i] : 'POOF!', CX + (i % 2 ? 40 : -40), 24 + 6 * (i % 2), 16, u - 0.47 - i * 1.05, 0.5, { c: [PINK, GREEN, BLUE, '#ffd23f'][i] });
      }
    },

    // Strawberry.
    gum: {
      d: 5,
      noise: [[0.1, 'munch'], [0.5, 'pump', 0, 0.6], [1.1, 'pump', 1, 0.6], [1.7, 'pump', 2, 0.6], [2.75, 'pop', 0], [2.76, 'bang', 0, 0.35], [2.8, 'splat', 0, 0.8], [3.08, 'thud'], [3.6, 'squish'], [4.1, 'munch'], [4.4, 'giggle', 1, 0.7]],
      say: { en: ['Pop!', 'Strawberry. Everywhere.'], pl: ['Pyk!', 'Guma truskawkowa. Teraz jest wszędzie.'] },
      inside(f, u) {
        const b = f.b,
          up = ease(seg(u, 1.5, 2.7)),
          fall = seg(u, 2.8, 3.08),
          y = u < 2.8 ? -24 * up + 1.5 * sin(u * 6) * up : -24 * (1 - fall * fall),
          rot = (u < 2.8 ? 0.08 * sin(u * 3.2) * up : 0) * 1,
          pose = u < 2.75 ? 'rest' : u < 4.2 ? 'wow' : 'glad',
          [fx, fy, r] = f.body(pose).face,
          X = fx,
          Y = fy + r * 0.42 + y;
        f.room();
        f.me(pose, { y, rot, ...(u > 3.08 ? plop(u - 3.08, 0.36) : {}), free: up > 0.3 && u < 3 });
        const pink = [1.5, 0.34, 0.62];
        if (u > 0.4 && u < 2.75) {
          const R = 2 + 26 * ease(seg(u, 0.45, 2.7)) * (1 + 0.03 * sin(u * 15)),
            cy = Y + R * 0.5;
          f.bit('disc', X, cy, R * 2, pink, 0.86);
          f.bit('disc', X - R * 0.02, cy - R * 0.03, R * 1.78, [1.7, 0.5, 0.8], 0.45);
          f.bit('dent', X - R * 0.36, cy - R * 0.4, R * 0.62, [2.2, 1.9, 2], 0.95);
          f.bit('dent', X + R * 0.42, cy + R * 0.46, R * 0.34, [2, 1.5, 1.7], 0.5);
        } else if (u >= 2.75) {
          const a = u - 2.75,
            k = r / 9.5,
            z = k * over(seg(a, 0, 0.12)) * (1 - ease(seg(u, 3.9, 4.5)));
          if (z > 0.02) f.pic('splat-1', fx, fy + y + 1, { sx: z, sy: z * (1 + 0.05 * sin(u * 8)), tint: mix(pink, f.tint, 0.1) });
          if (z > 0.3 && u < 4)
            for (const s of [-1, 1]) {
              // blink
              const open = (u * 1.7) % 1 > 0.18 ? 1 : 0.12;
              f.g.push();
              f.g.move(fx + s * r * 0.36, fy + y - r * 0.12);
              f.g.scale(1, open);
              f.bit('disc', 0, 0, r * 0.52, [1.25, 1.25, 1.2], 1);
              f.bit('disc', r * 0.05, r * 0.03, r * 0.26, [0.02, 0.01, 0.04], 1);
              f.g.pop();
            }
          if (a < 1) f.bits(10, a, fx, fy, 110, (i, x, yy, w, s) => f.pic('splat-' + (i % 3), x, yy, { sx: s * 0.24, sy: s * 0.24, rot: w, tint: pink }));
        }
        f.shout(pl() ? 'PYK!' : 'POP!', fx + (fx < CX ? 46 : -46), 30, 23, u - 2.75, 0.9, { c: PINK });
      }
    },

    // It was the chair.
    prrt: {
      d: 4.3,
      noise: [[0.45, 'prrt', 0], [1.0, 'gasp', 0, 0.7], [2.35, 'prrt', 2], [2.9, 'giggle', 0], [3.05, 'giggle', 1, 0.6]],
      say: { en: ['Prrrt.', 'It was the chair. Honestly.'], pl: ['Prrrt!', 'To krzesło! Naprawdę.'] },
      inside(f, u) {
        const b = f.b,
          up = 13 * hill(seg(u, 0.47, 0.95)) + 5 * hill(seg(u, 2.36, 2.6)),
          look = u > 1.1 && u < 2.3 ? (floor((u - 1.1) / 0.4) % 2 ? -1 : 1) : 1,
          trem = u > 0.45 && u < 0.95 ? 0.05 * sin(u * 95) : u > 2.35 && u < 2.6 ? 0.03 * sin(u * 120) : 0;
        f.room();
        const x = b.mid[0],
          y = min(100, b.y1 - 26),
          side = x < CX ? 1 : -1;
        const cloud = (t0, n, k) => {
          for (let i = 0; i < n; i++) {
            const a = u - t0 - i * 0.05;
            if (a < 0 || a > 2.6) continue;
            const p = a / 2.6,
              q = 1 - exp(-a * 2.4);
            f.pic('puff-' + (i % 3), x + side * (16 + 40 * k * q * (0.6 + 0.6 * f.r(i, 1))) + 5 * sin(a * 3 + i), y - 34 * p * (0.5 + f.r(i, 2)) + (f.r(i, 3) - 0.5) * 18 * q, { sx: k * (0.5 + 1.5 * q), sy: k * (0.5 + 1.4 * q), rot: i + a * 0.5, a: 0.8 * min(1, (1 - p) * 1.6), tint: [0.62, 1.02, 0.28] });
          }
        };
        f.me(u < 1 ? 'rest' : u < 2.75 ? 'wow' : 'glad', { y: -up, rot: trem, way: look, on: up || trem ? 'feet' : 'mid', free: false });
        cloud(0.5, 9, 1);
        cloud(2.38, 3, 0.55);
        f.shout('PRRRT!', x - side * 46, 88, 21, u - 0.5, 0.9, { c: GREEN });
        f.shout('prt', x - side * 40, 94, 11, u - 2.38, 0.6, { c: GREEN });
      }
    },

    // Nobody was supposed to see this.
    disco: {
      d: 5,
      noise: (f) => {
        const S = 0.5,
          t0 = ceil((f.t + 0.35) / S) * S - f.t,
          l = [[0, 'lampoff'], [0.1, 'ratchet', 0, 0.6]];
        for (let i = 0; i < 8; i++) l.push([t0 + i * S, 'drum', i % 2], [t0 + i * S + S / 2, 'tick', 1, 0.6]);
        l.push([t0 + 8 * S, 'tada'], [t0 + 8 * S + 0.1, 'lampon']);
        f.t0 = t0;
        return l;
      },
      say: { en: ['Disco!', 'Nobody was supposed to see this.'], pl: ['Dyskoteka!', 'Tego nikt nie miał zobaczyć.'] },
      inside(f, u) {
        const S = 0.5,
          T0 = f.t0 || 0.5,
          p = (u - T0) / S,
          n = floor(p),
          k = p - n,
          on = seg(u, 0.05, 0.3) * (1 - seg(u, 4.6, 4.95)),
          C = [
            [1.7, 0.45, 1.15],
            [0.4, 1.25, 1.75],
            [1.75, 1.15, 0.3],
            [0.55, 1.5, 0.55]
          ],
          c = mix(C[((n % 4) + 4) % 4], C[(((n + 1) % 4) + 4) % 4], ease(seg(k, 0.75, 1))),
          t = mix(f.tint, c.map((v, i) => v * (0.25 + 0.6 * f.tint[i])), on),
          live = u > T0 && n < 8;
        f.room({ tint: mix(t, [0, 0, 0], 0.35 * on), y: live ? 1.2 * jelly(k * S, 40, 14) : 0 });
        const b = f.b,
          hop = live ? 11 * hill(k) : 0,
          way = live && n % 2 ? -1 : 1,
          pose = live ? (n % 4 < 2 ? 'glad' : 'wow') : u > 4.4 ? 'glad' : 'rest';
        // a small chorus
        if (live)
          for (const s of [-1, 1]) {
            const x = b.mid[0] + s * 46;
            if (x < 6 || x > 162) continue;
            f.who(f.id, n % 4 < 2 ? 'wow' : 'glad', { x: s * 46, y: -4 - 9 * hill((k + 0.5) % 1), s: 0.66 * min(1, (u - T0) * 4), way: -way, rot: s * 0.13 * way, tint: mix(t, [0, 0, 0], 0.2) });
          }
        f.me(pose, { y: -hop, way, rot: live ? 0.12 * way * cos(k * PI) : 0, sx: live ? 1 + 0.05 * cos(k * TAU) : 1, sy: live ? 1 - 0.07 * cos(k * TAU) : 1, tint: mix(t, [1.2, 1.15, 1.1], 0.35 * on), free: live });
        // the ball
        const y = lerp(-20, 17, over(seg(u, 0.05, 0.4))) * on - 20 * (1 - on);
        f.g.line(CX, -4, CX, y - 8, 1, [0.7, 0.7, 0.8], 1);
        f.bit('disc', CX, y, 20, [0.55, 0.6, 0.8], 1);
        for (let i = 0; i < 26; i++) {
          const la = (floor(i / 7) - 1.5) * 0.62,
            lo = ((i * 0.9 + u * 1.6) % PI) - PI / 2,
            X = CX + sin(lo) * cos(la) * 9,
            Y = y + sin(la) * 9;
          f.bit('dent', X, Y, 3.4, i % 3 ? [1.8, 1.9, 2.2] : c.map((v) => v * 1.6), (0.35 + 0.65 * abs(sin(i * 3 + u * 9))) * cos(lo));
        }
        for (let i = 0; i < 20; i++) {
          const a = i * 2.4 + u * 1.1,
            r = 26 + ((i * 41) % 74),
            X = CX + cos(a) * r * 1.05,
            Y = 58 + sin(a) * r * 0.62;
          if (Y > 1 && Y < 121 && X > 1 && X < 167) f.g.glow(X, Y, 6 + (i % 3) * 1.6, C[i % 4], 0.8 * on);
        }
      },
      outside(f, u) {
        f.shout('DISCO!', CX, -12, 27, u - (f.t0 || 0.5), 1.4, { c: PINK });
      }
    },

    // Two people, one mistake.
    swap: {
      d: 4.8,
      noise: [[0.3, 'poof'], [0.34, 'pop', 1], [0.9, 'gasp'], [1.7, 'hey', 0, 0.7], [3.55, 'poof'], [3.6, 'pop', 3], [4.0, 'giggle', 0, 0.7]],
      say: { en: ['Excuse me.', 'This is not my flat.'], pl: ['Eee… dzień dobry?', 'To chyba nie moje mieszkanie.'] },
      inside(f, u) {
        const b = f.b,
          o = f.other,
          there = u >= 0.34 && u < 3.58;
        f.room();
        if (there) {
          const c = f.body('wow', o),
            a = u - 0.34,
            k = min(1, 150 / c.w, 112 / c.h),
            look = a > 0.6 && a < 2.1 ? (floor((a - 0.6) / 0.5) % 2 ? -1 : 1) : 1,
            x = clamp(b.feet[0], c.w * k * 0.5 + 2, W - c.w * k * 0.5 - 2);
          f.who(o, a < 2.2 ? 'wow' : 'glad', { x: x - c.feet[0], y: min(b.feet[1], 116) - c.feet[1], s: k, way: look, ...(a < 0.6 ? { sx: plop(a, 0.3).sx, sy: plop(a, 0.3).sy } : { rot: a > 2.3 ? 0.06 * sin(a * 13) : 0 }) });
          f.shout('?', x + (x < CX ? 1 : -1) * (c.w * k * 0.36 + 14), 26, 25, a - 0.75, 1.3, { c: BLUE });
        } else f.me(u < 0.34 ? 'rest' : u < 4.2 ? 'wow' : 'glad', u > 3.58 ? plop(u - 3.58, 0.3) : { rot: 0.03 * sin(u * 70) });
        f.poof(b.mid[0], min(b.mid[1], 72), u - 0.3, 1.2);
        f.poof(b.mid[0], min(b.mid[1], 72), u - 3.55, 1.2);
      }
    },

    // We are only passing through.
    conga: {
      d: 6.2,
      begin(f) {
        const { stage, awake } = f.game,
          { art } = stage,
          l = awake.filter((id) => id !== f.id && art.has(id + ':cut-rest', 3)).sort((a, b) => h(f.seed, a.length, a.charCodeAt(1)) - h(f.seed, b.length, b.charCodeAt(1))).slice(0, 5);
        f.line = l.map((id) => ({ id }));
        const more = ['penguin-flap-0', 'snowman-whole', 'bear-wave', 'unicorn-look', 'toy-robot-1', 'santa-pop-0'].filter((n) => art.has(n, 3));
        for (const p of more) if (f.line.length < 5) f.line.push({ p, s: (SHAPES.find((s) => s[0] === p) || [0, 1.4])[1] * 0.9 });
        // how far behind the first each of them is
        let x = 0;
        for (const q of f.line) {
          q.w = q.id ? min(110, body(art, q.id, 'rest').w * 0.86) : 60;
          x += q.w / 2;
          q.x = x;
          x += q.w / 2 + 2;
        }
        f.long = x;
      },
      noise: [[0.1, 'toot', 58], [0.5, 'drum', 0], [1.0, 'drum', 1], [1.25, 'honk', 0], [1.5, 'drum', 0], [2.0, 'drum', 1], [2.1, 'giggle', 0], [2.5, 'drum', 0], [2.75, 'honk', 1], [3.0, 'drum', 1], [3.5, 'drum', 0], [3.6, 'giggle', 3], [4.0, 'drum', 1], [4.2, 'honk', 2], [4.5, 'drum', 0], [5.0, 'drum', 1], [5.3, 'tada', 0, 0.7]],
      say: { en: ['Don’t mind us!', 'We’re only passing through.'], pl: ['Przepraszamy!', 'My tylko przechodzimy.'] },
      inside(f, u) {
        const b = f.b,
          all = W + f.long + b.w + 10,
          p = seg(u, 0.35, 5.0),
          head = -4 + all * p,
          beat = u * 2;
        f.room({ y: 0.8 * abs(sin(beat * PI)) });
        // stands there until the last one has passed, and then goes after them
        const tail = head - f.long - b.w / 2,
          mine = tail > b.mid[0] ? tail - b.mid[0] : 0,
          gone = mine > W;
        const hop = (i) => 7 * abs(sin((beat + i * 0.5) * PI)),
          lean = (i) => 0.09 * sin((beat + i * 0.5) * PI);
        if (!mine && u < 5) f.me(u < 0.5 ? 'rest' : 'wow', { s: 0.93, y: -5, way: head > b.mid[0] ? 1 : -1, on: 'mid' });
        for (let i = f.line.length - 1; i >= 0; i--) {
          const q = f.line[i],
            x = head - q.x;
          if (x < -70 || x > W + 70) continue;
          if (q.id) {
            const c = f.body('glad', q.id),
              k = min(1, 104 / c.w, 108 / c.h);
            f.who(q.id, (i + floor(beat)) % 2 ? 'glad' : 'rest', { x: x - c.feet[0], y: 118 - c.feet[1] - hop(i), s: k, rot: lean(i) });
          } else f.pic(q.p, x, 118 - hop(i), { sx: q.s, sy: q.s, rot: lean(i) });
        }
        if (mine && !gone) f.who(f.id, 'glad', { x: mine, y: -hop(1), rot: lean(1) });
        if (u > 5.1) f.me('glad', { x: -(b.x1 + 10) * (1 - over(seg(u, 5.2, 5.7))), y: -5 * hill(seg(u, 5.2, 5.7)), free: u < 5.6 });
        f.shout('CONGA!', CX, 15, 17, u - 0.7, 1.4, { c: '#ffd23f' });
      }
    },

    // Made of jelly.
    jelly: {
      d: 4.2,
      noise: [[0.1, 'creak', 2], [0.45, 'slide', 0], [1.35, 'boing', 0], [1.95, 'boing', 1, 0.6], [2.5, 'boing', 2, 0.4], [3.1, 'giggle', 0]],
      say: { en: ['Wobble wobble.', 'Somebody had jelly for supper.'], pl: ['Dyń, dyń, dyń!', 'Ktoś zjadł na kolację całą galaretkę.'] },
      inside(f, u) {
        const pull = ease(seg(u, 0.1, 1.3)),
          a = u - 1.35,
          v = a > 0 ? cos(a * 15) * exp(-a * 1.35) * (1 - seg(u, 3.7, 4.2)) : 0,
          sy = a > 0 ? 1 - 0.5 * v : 1 + 0.62 * pull,
          sx = a > 0 ? 1 + 0.42 * v : 1 - 0.32 * pull;
        f.room({ sy: a > 0 ? 1 + 0.02 * v : 1, y: 0 });
        f.me(u < 0.2 ? 'rest' : u < 2.9 ? 'wow' : 'glad', { sx, sy: max(0.3, sy), rot: a > 0 ? 0.14 * sin(a * 11) * exp(-a * 1.5) * (1 - seg(u, 3.7, 4.2)) : 0.02 * sin(u * 50) * pull, free: false });
        // whoever pulls is not to be seen
        if (u < 1.35 && u > 0.1) {
          const x = f.b.face[0];
          for (const s of [-1, 1]) f.g.line(x + s * 20, 26, x + s * 20, 8, 2.4, [1.5, 1.4, 1.1], 0.7 * pull, 0);
          for (const s of [-1, 1]) for (const q of [-1, 1]) f.g.line(x + s * 20 + q * 5, 14, x + s * 20, 7, 2.4, [1.5, 1.4, 1.1], 0.7 * pull, 0);
        }
        f.shout('BOING!', f.b.mid[0] < CX ? 124 : 44, 30, 20, a, 0.9, { c: GREEN });
      }
    },

    // One would have been enough.
    clones: {
      d: 5,
      noise: [[0.3, 'pop', 0], [0.36, 'hey', 0, 0.5], [0.62, 'pop', 1], [0.94, 'pop', 2], [1.0, 'hey', 0, 0.5], [1.26, 'pop', 3], [1.58, 'pop', 4], [1.64, 'hey', 0, 0.5], [1.9, 'pop', 5], [2.3, 'giggle', 0], [2.45, 'giggle', 1], [2.6, 'giggle', 2], [3.75, 'zip', 1], [4.1, 'boing', 0], [4.15, 'pop', 0]],
      say: { en: ['Hey! Hey! Hey!', 'One would have been enough.'], pl: ['Hej! Hej! Hej!', 'Jeden by wystarczył.'] },
      inside(f, u) {
        const b = f.b,
          all = [
            [-34, -13, 0.62],
            [34, -13, 0.62],
            [-66, -6, 0.74],
            [66, -6, 0.74],
            [-98, 1, 0.84],
            [98, 1, 0.84]
          ],
          back = ease(seg(u, 3.75, 4.1)),
          wave = (i) => (u > 2.3 && u < 3.7 ? 13 * max(0, sin((u - 2.3) * 7 - i * 0.9)) : 0);
        f.room();
        const poses = ['glad', 'wow', 'rest'];
        all.forEach(([dx, dy, s], i) => {
          const a = u - 0.3 - i * 0.32;
          if (a < 0 || back >= 1) return;
          const x = b.mid[0] + dx * (1 - back);
          if (x < -12 || x > W + 12) return;
          f.who(f.id, poses[(i + floor(u * 2.2)) % 3], { x: dx * (1 - back), y: dy * (1 - back) - wave(i + 1), s: s * over(seg(a, 0, 0.2)), way: i % 2 ? -1 : 1, rot: 0.05 * sin(u * 8 + i * 2) });
          f.poof(x, b.mid[1] + dy, a, 0.5);
        });
        const z = u > 4.1 ? 1 + 0.25 * jelly(u - 4.1, 19, 5) : 1 + 0.1 * back;
        f.me(u < 0.3 ? 'rest' : u < 2.3 ? 'wow' : u < 4.1 ? 'glad' : 'wow', { y: -wave(0), sx: z, sy: 2 - z, free: true });
        f.front();
      }
    },

    // Three. Two. One.
    rocket: {
      d: 7,
      open: true,
      noise: [[0.1, 'drum', 0], [0.65, 'drum', 0], [1.2, 'drum', 0], [1.2, 'rumble'], [1.75, 'whizz'], [1.78, 'fwoosh'], [1.8, 'bang', 0, 0.8], [2.7, 'pop', 5, 0.4], [3.3, 'slide', 1, 0.7], [5.7, 'pop', 1], [5.85, 'thud'], [6.0, 'burp', 0, 0.6], [6.4, 'giggle', 0]],
      say: { en: ['Three. Two. One.', 'Back already. The moon was shut.'], pl: ['Trzy… dwa… jeden…', 'Już z powrotem. Księżyc był zamknięty.'] },
      flame(f, x, y, u, k) {
        for (let i = 0; i < 3; i++) {
          const z = k * (1.05 - i * 0.26) * (1 + 0.16 * sin(u * 61 + i * 2));
          QH.bits.draw(f.g, 'flame', x, y + 17 * z, 24 * z, 44 * z, [[2.4, 0.7, 0.12], [2.6, 1.4, 0.25], [2.8, 2.4, 1.3]][i], 0.95, { rot: PI, add: 1 });
        }
      },
      inside(f, u) {
        const b = f.b,
          [x, y] = b.feet,
          go = seg(u, 1.75, 2.05),
          up = -(b.y1 + 60) * go * go,
          sh = u < 1.8 ? seg(u, 0.2, 1.75) : 0;
        f.room({ x: sh * 1.4 * sin(u * 71), y: sh * 1.1 * sin(u * 83) });
        // smoke along the floor
        if (u > 0.9 && u < 4)
          for (let i = 0; i < 16; i++) {
            const a = u - 1.0 - i * 0.055;
            if (a < 0) continue;
            const k = a / 2.2;
            if (k > 1) continue;
            const s = i % 2 ? 1 : -1;
            f.pic('puff-' + (i % 3), x + s * (8 + 80 * (1 - exp(-a * 2)) * (0.4 + 0.7 * f.r(i, 1))), y - 3 - 26 * k * f.r(i, 2), { sx: 0.8 + 1.6 * k, sy: 0.8 + 1.4 * k, a: 0.85 * (1 - k), rot: i + a, tint: mix(f.tint, [1.1, 1.05, 1], 0.5) });
          }
        if (u < 2.05) {
          if (u > 1.2) this.flame(f, x, y + up - 4, u, u < 1.75 ? 0.5 * seg(u, 1.2, 1.7) : 1.2);
          f.me(u < 0.65 ? 'rest' : 'wow', { x: sh * 1.6 * sin(u * 90), y: up, sy: 1 - 0.1 * seg(u, 1.45, 1.75) * (1 - go) + 0.12 * go, free: go > 0 });
        } else if (u > 5.7) {
          // rather sooty
          const a = u - 5.72,
            clean = ease(seg(u, 6.4, 6.7)),
            soot = mix(f.tint.map((v) => v * 0.2), f.tint, clean);
          f.me(a < 0.75 ? 'wow' : 'glad', { y: a < 0.12 ? -14 * (1 - a / 0.12) : 0, ...(a > 0.12 ? plop(a - 0.12, 0.3) : {}), tint: soot });
          if (u > 6.35) f.poof(b.mid[0], b.mid[1], u - 6.35, 0.9, [0.5, 0.5, 0.55]);
        } else f.front();
        for (let i = 0; i < 3; i++) f.shout(String(3 - i), x + (x < CX ? 52 : -52), 46, 36, u - 0.1 - i * 0.55, 0.5, { c: [GREEN, '#ffd23f', RED][i] });
      },
      outside(f, u) {
        const { stage } = f.game,
          q = f.w.q,
          b = f.b,
          top = stage.box.y0 - q.y; // where the picture ends, seen from here
        if (u > 1.95 && u < 2.85) {
          // out through the roof
          const p = (u - 1.95) / 0.9,
            y = lerp(-q.y - 20, top - 130, p * p * 0.4 + p * 0.6),
            x = b.mid[0];
          for (let i = 0; i < 12; i++) {
            const Y = y + 40 + i * 15;
            if (Y < -q.y + 10) f.pic('puff-' + (i % 3), x + 6 * sin(i * 2 + u * 7), Y, { sx: 0.7 + i * 0.12, sy: 0.7 + i * 0.12, a: 0.8 * (1 - i / 12), rot: i, lit: 1, tint: [1.6, 1.5, 1.5] });
          }
          this.flame(f, x, y + b.h * 0.42, u, 1.3);
          f.who(f.id, 'wow', { on: 'mid', y: y - b.mid[1], rot: 0.05 * sin(u * 30), sy: 1.08, lit: 1, tint: [1.7, 1.45, 1.25] });
        } else if (u > 3.15 && u <= 5.72) {
          // and home, on somebody's balloon
          const p = ease(seg(u, 3.15, 5.72)),
            y = lerp(top - 150, 0, p),
            sw = sin(u * 2.4) * (1 - p),
            x = 46 * sw,
            r = 0.17 * cos(u * 2.4) * (1 - p),
            z = lerp(1, 1, p),
            hx = b.mid[0] + x + (b.face[0] - b.mid[0]),
            hy = b.y0 + y - 2;
          f.g.line(hx + sin(r) * 12, hy + 12, hx + sin(r) * 34 + 2, hy - 34, 1.1, [1.2, 1.1, 1], 0.9, 0);
          f.pic('toy-balloon-red', hx + sin(r) * 34, hy - 22, { sx: 2.5, sy: 2.5, rot: r, lit: 1, tint: [1.5, 1.35, 1.35] });
          f.who(f.id, 'wow', { on: 'mid', x, y, rot: -r, s: z, lit: 1, tint: [0.36, 0.33, 0.36] });
        }
      }
    },

    // Who put out the light?
    peek: {
      d: 4.4,
      air: false,
      noise: [[0.05, 'tick', 0, 1], [0.7, 'squeak', 3, 0.6], [1.3, 'squeak', 2, 0.6], [1.75, 'giggle', 0, 0.7], [2.3, 'tick', 0, 1], [2.34, 'boo'], [3.3, 'slide', 1, 0.8], [3.6, 'thud'], [3.7, 'giggle', 1]],
      say: { en: ['Who’s there?', 'Hanging about, as usual.'], pl: ['Kto zgasił światło?', 'Patrzcie, kto wisi na suficie!'] },
      dark: (u) => (u > 0.05 && u < 2.3 ? 1 : 0),
      inside(f, u) {
        const b = f.b,
          [fx, fy, r] = b.face;
        f.room();
        if (u < 0.05) return void f.me('rest');
        if (u < 2.3) {
          f.g.rect(-2, -2, W + 4, H + 4, [0.004, 0.005, 0.016], 0.965);
          const spots = [
              [fx, fy],
              [clamp(W - fx, 30, 138), 92],
              [clamp(fx + (fx < CX ? 40 : -40), 26, 142), 27]
            ],
            n = u < 0.85 ? 0 : u < 1.45 ? 1 : 2,
            [x, y] = spots[n],
            a = u - [0.2, 0.9, 1.5][n],
            up = n === 2 ? -1 : 1;
          if (a > 0 && !(n < 2 && a > 0.55))
            for (const s of [-1, 1]) {
              const blink = abs(a - 0.27) < 0.05 || abs(a - 0.6) < 0.05 ? 0.1 : 1;
              f.g.push();
              f.g.move(x + s * r * 0.55, y);
              f.g.scale(1, blink * min(1, a * 9));
              f.bit('disc', 0, 0, r * 0.95, [1.35, 1.35, 1.25], 1);
              f.bit('disc', 2.2 * sin(a * 7), up * 0.8, r * 0.46, [0.01, 0.01, 0.03], 1);
              f.g.pop();
            }
          return;
        }
        // there
        const a = u - 2.3,
          c = f.body('wow'),
          drop = seg(u, 3.3, 3.6),
          sw = 0.13 * sin(a * 6) * exp(-a * 0.9);
        if (u < 3.6) {
          const y = lerp(H - c.mid[1] - 2, c.mid[1], drop * drop);
          f.who(f.id, u < 3.2 ? 'glad' : 'wow', { on: 'mid', y: y - c.mid[1], rot: PI + sw + PI * ease(drop) });
        } else f.me(u < 4 ? 'wow' : 'glad', plop(u - 3.6, 0.42));
        f.shout(pl() ? 'BU!' : 'BOO!', c.mid[0] < CX ? 126 : 42, 84, 26, a, 0.95, { c: '#d9b0ff' });
      }
    }
  };
  const my = (b) => b.mid[1];
  QH.SKITS = SKITS;
  // for whoever writes more of them (morning.js, secret.js)
  QH.kit = { seg, hill, over, jelly, plop, mix, body, pl, W, H, CX, CY, RED, BLUE, PINK, GREEN, YELLOW: '#ffd23f' };

  /* ---------- what happens to whom ---------- */

  // '' is the surprise the flat was built with. The further to the front, the better it suits them.
  const SUITS = {
    accordion: ['balloon', '', 'prrt', 'jelly', 'swap', 'snowman', 'conga', 'hiccup', 'spell'],
    astronomer: ['rocket', '', 'snowman', 'tiny', 'swap', 'dizzy', 'giant', 'gum'],
    bass: ['jelly', '', 'loop', 'clones', 'snowman', 'hiccup', 'swap', 'chase'],
    broom: ['prrt', '', 'snowman', 'conga', 'disco', 'balloon', 'swap', 'tumble', 'spell'],
    cello: ['hiccup', '', 'chase', 'gum', 'disco', 'swap', 'giant', 'snowman'],
    clock: ['peek', '', 'rocket', 'loop', 'hiccup', 'spell', 'giant', 'tumble'],
    cradle: ['rocket', '', 'balloon', 'clones', 'giant', 'loop', 'jelly'],
    dog: ['chase', '', 'dizzy', 'prrt', 'spell', 'giant', 'jelly', 'hiccup'],
    fish: ['gum', '', 'clones', 'giant', 'tumble', 'tiny', 'dizzy', 'hiccup'],
    ghost: ['spell', '', 'peek', 'balloon', 'giant', 'clones', 'conga', 'loop'],
    glasses: ['conga', '', 'hiccup', 'giant', 'spell', 'jelly', 'prrt', 'tumble'],
    gramophone: ['disco', '', 'dizzy', 'balloon', 'clones', 'loop', 'swap'],
    knitter: ['tiny', '', 'disco', 'rocket', 'snowman', 'prrt', 'jelly', 'swap'],
    leak: ['pancake', '', 'balloon', 'gum', 'loop', 'swap', 'giant', 'tumble'],
    morse: ['snowman', '', 'pancake', 'hiccup', 'conga', 'swap', 'gum', 'giant'],
    novelist: ['loop', '', 'pancake', 'snowman', 'clones', 'peek', 'spell', 'prrt'],
    piano: ['prrt', '', 'disco', 'snowman', 'jelly', 'pancake', 'clones', 'dizzy'],
    pingpong: ['clones', '', 'spell', 'hiccup', 'dizzy', 'giant', 'swap', 'loop'],
    plants: ['tiny', '', 'pancake', 'snowman', 'gum', 'chase', 'conga', 'dizzy'],
    shower: ['rocket', '', 'swap', 'prrt', 'balloon', 'disco', 'loop', 'snowman'],
    snorer: ['balloon', '', 'loop', 'rocket', 'tumble', 'spell', 'jelly', 'swap'],
    tap: ['dizzy', '', 'chase', 'disco', 'jelly', 'clones', 'loop', 'gum'],
    tent: ['rocket', '', 'jelly', 'disco', 'giant', 'dizzy', 'hiccup'],
    trumpet: ['pancake', '', 'balloon', 'gum', 'hiccup', 'clones', 'disco', 'giant']
  };
  QH.SUITS = SUITS;
  // What it would be this time. (Who else is awake matters for some of them.)
  QH.sillyFor = (w, game) => {
    const l = SUITS[w.id],
      { art } = game.stage;
    if (w.turn === undefined) w.turn = floor(random() * 1.99) * 2; // the first or the third, never the old one
    for (let i = 0; i < l.length; i++) {
      const n = l[w.turn++ % l.length];
      if (!n) return '';
      if (!art.has(w.id + (w.day ? ':mini-rest' : ':cut-rest'), 1)) return '';
      const d = SKITS[n];
      if (w.sealed && (d.open || d.face)) continue;
      if (n === 'swap' && !game.partner(w.id)) continue;
      return n;
    }
    return '';
  };
  QH.Fun = Fun;
  QH.funLine = (name) => (SKITS[name] ? SKITS[name].say[QH.lang] || SKITS[name].say.en : ['', '']);
  QH.funAir = AIR;
})(typeof window !== 'undefined' ? window : globalThis);
