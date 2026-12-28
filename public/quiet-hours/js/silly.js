/* Quiet Hours: what a scene behind a window is played with.

   At night everybody has one joke of their own, and it belongs to their picture
   (flats.js). By day the room is one picture (art/daylight.py) and whoever lives in
   it another (art/cutouts.py), so that they can be startled, wear a pancake on their
   nose or fall off a chair. A Fun is one such scene, going on behind one window;
   what happens in it is written in morning.js.

   A scene has some of
     d        how long it takes
     noise    [when, what, which one, how loud]
     inside   what can be seen through the window, `u` seconds into it
     outside  what of it happens in front of the house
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
  class Fun {
    constructor(w, name, t, play, o) {
      this.w = w;
      this.id = w.id;
      this.name = name;
      this.t = t;
      this.play = play;
      this.stage = play.stage;
      this.def = SKITS[name];
      this.seed = floor(random() * 9973);
      Object.assign(this, o);
      if (this.def.begin) this.def.begin(this);
      this.d = this.def.d;
      this.sink = 0; // how far below the window sill everything is that they are about to pick up,
      this.fade = 1; // and how much there still is of it when they have put it away again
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

    // The room, with nobody in it.
    room(o) {
      const q = o || {};
      this.art.draw('day' + (this.near ? '@' : ':') + this.id, q.x || 0, q.y || 0, { lit: 0, tint: this.tint });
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
      if ((!this.near || !art.has(n, 3)) && art.has(m, 1)) n = m;
      else if (!art.has(n, 3)) return false;
      const b = body(art, id, pose),
        [px, py] = b[q.on || 'feet'],
        s = q.s || 1,
        v = 0.24 * jelly(this.now - this.bump, 23, 5.5);
      g.push();
      g.move(px + (q.x || 0), py + (q.y || 0));
      g.turn((q.rot || 0) + (this.lean || 0));
      g.scale(s * (q.sx || 1) * (q.way || 1) * (1 + v), s * (q.sy || 1) * (1 - v));
      g.move(-px, -py);
      if (q.behind) q.behind(b.face, b);
      art.draw(n, 0, 0, { lit: q.lit || 0, tint: q.tint || this.tint, a: q.a, crop: q.crop });
      // hats, foam, pancakes: whatever moves along with them
      if (q.wear) q.wear(b.face, b);
      g.pop();
      return true;
    }
    // Whoever lives here. If they sit behind something, it is still in front of them as long as they stay about there.
    me(pose, o) {
      const q = o || {},
        ok = this.who(this.id, pose, q);
      if (!q.free && abs(q.x || 0) < 26 && abs(q.y || 0) < 34 && abs((q.s || 1) - 1) < 0.3) this.front();
      return ok;
    }
    front() {
      const n = 'day' + (this.near ? '@' : ':') + this.id + ':front';
      if (this.art.at[n]) this.art.draw(n, 0, 0, { lit: 0, tint: this.tint });
    }
    pic(name, x, y, o) {
      const q = { lit: 0, tint: this.tint, ...(o || {}) };
      q.a = (q.a === undefined ? 1 : q.a) * this.fade;
      return this.art.draw(name, x, y + this.sink, q);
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

  // They are written in morning.js, one by one for one room each: whatever happens to
  // somebody has to come from what they are doing just then.
  const SKITS = {};
  QH.SKITS = SKITS;
  QH.kit = { seg, hill, over, jelly, plop, mix, body, pl, W, H, CX, CY, RED, BLUE, PINK, GREEN, YELLOW: '#ffd23f' };

  QH.Fun = Fun;
})(typeof window !== 'undefined' ? window : globalThis);
