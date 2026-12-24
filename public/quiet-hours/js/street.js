/* Quiet Hours: everything out of doors that moves.

   You, your arm, the cat, the scarf, the ivy, the front door, and the small
   window on the ground floor with your keys in it. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { OW, OH, CH, CORN } = QH.dim;
  const { sin, cos, PI, floor, min, max, abs, exp, hypot, sign } = Math;

  /* ---------- a person in a coat, seen from behind ---------- */

  // coat, scarf, hat, trim, hair, skin, and what you would call it
  QH.COATS = [
    ['#e3a72f', '#c8302f', '#2f7f86', '#f7efe0', '#5a3424', '#e8b48c', 'yellow'],
    ['#5f86c4', '#f2c14a', '#8a3f6a', '#f7efe0', '#2a1a22', '#a8703f', 'blue'],
    ['#8fae5c', '#f7efe0', '#c8503a', '#f2c14a', '#b5763f', '#f2c9a4', 'green'],
    ['#c8503a', '#2f7f86', '#f2c14a', '#fff6e8', '#2a1a22', '#7a4a30', 'red'],
    ['#a58ac8', '#c8302f', '#33466b', '#f7efe0', '#d9ae5a', '#f0c4a0', 'lilac'],
    ['#3f8a7a', '#f08a5a', '#f7efe0', '#c8302f', '#5a3424', '#c98f62', 'teal'],
    ['#e58ab0', '#4a5a9a', '#f7efe0', '#f2c14a', '#3a2030', '#8f5a38', 'pink']
  ];
  // o: dir -1..1 where they are looking, arm 0..1 through a throw (or -1), side, walk phase or null, stoop 0..1, ball
  function person(c, x, y, o) {
    const [coat, scarf, hat, trim, hair, skin] = o.coat,
      side = o.side || 1,
      w = o.walk,
      st = o.stoop || 0,
      sway = o.sway || 0,
      k = o.size || 1;
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (!P.mono) P.ell(c, 0, 1, 19, 3.6, 'rgba(40,50,110,.3)');
    const la = w === null || w === undefined ? 0 : sin(w) * 5,
      lb = -la,
      lu = w ? max(0, cos(w)) * 3 : 0,
      ld = w ? max(0, -cos(w)) * 3 : 0;
    P.seg(c, -5, -24 + st * 6, -6 + la, -5 - lu, 8, '#3d4468');
    P.seg(c, 5, -24 + st * 6, 6 + lb, -5 - ld, 8, '#46507a');
    P.blob(c, [-11 + la, 0 - lu, -11 + la, -7 - lu, -2 + la, -8 - lu, -1 + la, 0 - lu], '#6b3f2c');
    P.blob(c, [1 + lb, 0 - ld, 2 + lb, -8 - ld, 11 + lb, -7 - ld, 11 + lb, 0 - ld], '#7a4a34');
    c.translate(0, st * 9);
    c.rotate(sway * 0.03 + st * 0.1 * side);
    // arms behind the coat first
    const a = o.arm === undefined ? -1 : o.arm;
    const rest = (s) => [s * 15.5, -28.6 + st * 8];
    let hand = rest(side),
      el = -side;
    if (a >= 0) {
      const K = [
        [0, side * 17, -31],
        [0.22, side * 25, -66],
        [0.36, side * 19, -84],
        [0.5, side * 5, -93],
        [0.72, -side * 9, -58],
        [1, side * 17, -31]
      ];
      for (let i = 1; i < K.length; i++)
        if (a <= K[i][0]) {
          const u = ease((a - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
          hand = [lerp(K[i - 1][1], K[i][1], u), lerp(K[i - 1][2], K[i][2], u)];
          break;
        }
    }
    if (st > 0.05) hand = [side * (14 + st * 6), -31 + st * 22];
    P.limb(c, -side * 11, -57, rest(-side)[0], rest(-side)[1], 15, 14, side, 8.4, coat, { hand: trim, r: 4 });
    // coat
    P.blob(c, [-10, -64, 10, -64, 14, -54, 15, -38, 19, -17, 0, -14, -19, -17, -15, -38, -14, -54], coat);
    if (!P.mono) {
      P.curve(c, [0, -60, 0.6, -40, 0, -15], 0.9, 'rgba(90,40,10,.38)');
      P.blob(c, [7, -62, 13, -54, 14, -38, 18.4, -18, 10, -16, 9, -40], 'rgba(120,50,20,.14)');
      P.seg(c, -8.6, -41, 8.6, -41, 3.6, 'rgba(120,60,10,.35)');
      P.circ(c, -6.4, -41, 1.2, trim);
      P.circ(c, 6.4, -41, 1.2, trim);
    }
    P.limb(c, side * 11, -57, hand[0], hand[1], 15.5, 15, el, 8.8, coat, { hand: trim, r: 4.2 });
    if (o.ball && a < 0) P.circ(c, hand[0] + side * 1.5, hand[1] - 3, 4.6, '#ffffff');
    if (a >= 0 && a < 0.4) P.circ(c, hand[0], hand[1] - 3, 4.6, '#ffffff');
    // head: hat, hair, a little cheek when they turn
    const d = o.dir || 0,
      hy = -73 + (o.nod || 0);
    P.ell(c, d * 1.2, hy + 2, 8.6, 8.6, hair);
    if (abs(d) > 0.25) {
      P.ell(c, d * 5.4, hy + 2.2, 3.4, 4.6, skin);
      P.ell(c, d * 8.6, hy + 2.8, 1.7, 1.3, skin);
      if (!P.mono) P.ell(c, d * 5.6, hy + 4.2, 1.9, 1.2, 'rgba(226,81,63,.45)');
    }
    P.blob(c, [-9.4, hy + 0.6, -9.2, hy - 6, -4.6, hy - 11.6, 0, hy - 12.8, 4.6, hy - 11.6, 9.2, hy - 6, 9.4, hy + 0.6, 0, hy + 1.4], hat);
    P.seg(c, -8.2, hy, 8.2, hy, 4.2, trim);
    P.circ(c, sin((o.t || 0) * 2) * 0.6, hy - 14.4, 3.6, trim);
    // scarf, in whatever wind there is
    const wind = sin((o.t || 0) * 1.7) * 3 + sin((o.t || 0) * 0.6) * 2;
    P.curve(c, [-3, -62, -7 - wind * 0.3, -52, -8 - wind, -40, -9 - wind * 1.6, -30], 6.4, scarf);
    if (!P.mono) P.curve(c, [-8 - wind * 0.9, -41, -8.4 - wind * 1.2, -36], 6.4, trim);
    P.ell(c, 0, -63.4, 9.8, 4.6, scarf);
    P.ell(c, 0, -65, 8.4, 3, scarf);
    c.restore();
    return [x + hand[0] * k, y + (hand[1] - 3) * k];
  }

  /* ---------- nobody's cat ---------- */

  function cat(c, x, y, o) {
    const k = '#241d30',
      d = o.dir,
      t = o.t;
    c.save();
    c.translate(x, y);
    c.scale(d, 1);
    if (o.tilt) c.rotate(o.tilt);
    if (o.pose === 'sit') {
      const tw = sin(t * PI * 0.5) * 6;
      P.curve(c, [-7, -2, -13, 2, -15 - tw * 0.2, 9, -12 - tw, 17], 2.6, k);
      P.blob(c, [-9, 0, -9.6, -7, -5, -15, 1, -19, 5, -16, 6, -8, 7, 0], k);
      P.ell(c, 5.6, -0.8, 3, 1.5, k);
    } else {
      const w = t * 9,
        tw = sin(t * 3) * 2;
      P.curve(c, [-11, -11, -17, -14, -20 + tw, -21, -18 + tw, -27], 2.5, k);
      P.blob(c, [-12, -8, -10, -14, 0, -13.4, 9, -14.6, 12, -10, 9, -6, 0, -7, -10, -5.6], k);
      for (const [u, q] of [
        [-9, 0],
        [-7, PI],
        [7, PI * 0.5],
        [9, PI * 1.5]
      ])
        P.seg(c, u, -8, u + (o.pose === 'leap' ? (u > 0 ? 5 : -5) : sin(w + q) * 3.4), o.pose === 'leap' ? -3 : -max(0, cos(w + q)) * 1.6, 2.4, k);
    }
    const hx = o.pose === 'sit' ? 3 : 13,
      hy = o.pose === 'sit' ? -23.4 : -17,
      turn = o.look || 0;
    P.ell(c, hx, hy, 6.2, 5.4, k);
    P.poly(c, [hx - 5.6, hy - 2, hx - 4.8, hy - 9.4, hx - 0.8, hy - 4.4], k);
    P.poly(c, [hx + 5.6, hy - 2, hx + 4.8, hy - 9.4, hx + 0.8, hy - 4.4], k);
    // moonlight along the back
    P.path(c, [hx - 4.8, hy - 9, hx - 5.8, hy - 2.4], 0.7, 'rgba(190,205,255,.8)');
    if (o.pose === 'sit') P.curve(c, [-9.4, -6, -5.6, -14.4, -2, -18], 0.8, 'rgba(190,205,255,.75)');
    else P.curve(c, [-10, -14, 0, -13.6, 7, -14.6], 0.8, 'rgba(190,205,255,.75)');
    P.light(null);
    if (t % 5.3 > 0.16)
      for (const e of [-2.2, 2.4]) {
        P.ell(c, hx + e + turn, hy - 0.4, 1.35, 1.5, '#d8f27a');
        P.ell(c, hx + e + turn * 1.3, hy - 0.4, 0.45, 1.3, '#1a1420');
      }
    if (o.say > 0) {
      P.poly(c, [hx - 0.8, hy + 2, hx + 1.8, hy + 2, hx + 0.5, hy + 4.2], '#e58a9a');
    }
    c.restore();
  }

  class Street {
    constructor(stage) {
      this.stage = stage;
      this.balls = [];
      this.bits = [];
      this.marks = [];
      this.prints = [];
      this.others = new Map();
      this.scarf = 0;
      this.ivy = 0;
      this.door = 0;
      this.doorWant = 0;
      this.osgood = 0;
      this.bakery = 0;
      this.moonHit = null;
      this.home = { lit: 0, coat: 0, who: -1 };
      this.awake = 0;
      this.you = { x: 0, y: 0, goal: 0, dir: 0, thrown: -9, side: 1, walk: 0, moving: 0, gone: 0, coat: QH.COATS[0], last: 0 };
      this.cat = { row: 1, x: 300, y: 0, goal: null, pose: 'sit', dir: 1, until: 0, say: 0, leap: null };
    }
    // The window has a new size. Only if that means a different house does anybody have to move.
    plant(L) {
      const y = this.you,
        old = this.L;
      this.L = L;
      if (old && old.kind === L.kind) return;
      for (const o of [y, ...this.others.values()]) {
        o.x = o.goal = o.home ? L.door.x + L.door.w / 2 : old ? (o.goal / old.W) * L.W : L.stand;
        o.y = L.GY + 58 + (o.off || 0);
      }
      this.marks = [];
      this.prints = [];
      this.balls = [];
      this.cat.leap = null;
      const q = L.cells.dog;
      this.cat.row = q.row - 1 < 0 ? 0 : q.row - 1;
      const at = L.order.map((id) => L.cells[id]).find((u) => u.row === this.cat.row && u.col === 1);
      this.sit(at);
      // the way the ivy means to go
      const v = L.cells.plants,
        x0 = v.x - 18;
      this.vine = [];
      for (let i = 0; i <= 60; i++) {
        const y0 = v.y + OH + 10 - i * 11;
        this.vine.push([x0 + 7 * sin(i * 0.55) + 3 * sin(i * 1.3 + 1), max(y0, CH + 26)]);
        if (y0 < CH + 26) break;
      }
      // and one arm that found the ledge
      this.vine2 = [];
      const ly = this.ledge(max(1, v.row - 2)) + 3,
        j = max(
          0,
          this.vine.findIndex((q) => q[1] <= ly + 6)
        ),
        [bx] = this.vine[j];
      for (let i = 0; i < 44; i++) this.vine2.push([bx + i * 11, ly + 3 + 2.4 * sin(i * 0.8) + 7 * exp(-i * 0.8)]);
    }

    /* ---------- throwing ---------- */

    // Where the ball leaves your hand, and how long it needs to get to (x, y).
    hand() {
      const y = this.you;
      return [y.x + y.side * 12, y.y - 98];
    }
    flight(x, y) {
      const [a, b] = this.hand();
      return clamp(0.3 + hypot(x - a, y - b) / 1700, 0.36, 0.9);
    }
    // Throw at (x, y) so that it lands at time `t1`.
    throwAt(x, y, t, t1, land, who) {
      const you = who || this.you;
      you.side = x >= you.x ? 1 : -1;
      you.dir = clamp((x - you.x) / 260, -1, 1);
      you.thrown = t;
      you.look = [x, y];
      const from = [you.x + you.side * 12, you.y - 98],
        t0 = t + 0.13;
      this.balls.push({ a: from, b: [x, y], t0, t1: max(t1, t0 + 0.12), land, k: h(floor(t * 60), 1, 1), far: y < -90 });
      if (!who) {
        const want = lerp(this.L.stand, x, 0.55);
        you.goal = clamp(want, this.L.W * 0.3, this.L.W * 0.74);
        if (abs(you.goal - this.L.lamp) < 34) you.goal += you.goal > this.L.lamp ? 34 : -34;
        you.wait = t + 1.1;
      }
    }
    crumbs(x, y, t, n, up) {
      for (let i = 0; i < n; i++) {
        const s = floor(t * 1000) + i;
        this.bits.push({ x, y, vx: (h(s, i, 1) - 0.5) * 90, vy: -(up || 30) * h(s, i, 2) - 10, t, r: 0.8 + 1.9 * h(s, i, 3) });
      }
      if (this.bits.length > 160) this.bits.splice(0, this.bits.length - 160);
    }
    mark(x, y, t) {
      this.marks.push({ x, y, t, k: floor(t * 977) % 9999 });
      if (this.marks.length > 14) this.marks.shift();
      this.crumbs(x, y, t, 9);
    }

    overPerson(x, y) {
      for (const [k, o] of this.others) if (o.gone < 0.5 && o.fade > 0.5 && abs(x - o.x) < 16 && y < o.y + 5 && y > o.y - 92) return k;
      return null;
    }
    overSnowman(x, y) {
      const s = this.L.snowman;
      return abs(x - s.x) < 18 && y < s.y + 5 && y > s.y - 64;
    }
    // In through the front door, quickly enough to be there before it closes.
    goIn(o, t) {
      const d = this.L.door;
      o.goal = d.x + d.w / 2;
      o.wait = 0;
      o.home = t + 0.2;
      o.pace = max(54, abs(o.goal - o.x) / 3.2);
    }
    // The night starts again. The scarf and the ivy do not.
    reset() {
      const y = this.you,
        L = this.L;
      Object.assign(y, { x: L.stand, goal: L.stand, y: L.GY + 58, size: 1, gone: 0, home: 0, pace: 0, dir: 0, moving: 0 });
      this.doorWant = 0;
      this.osgood = 0;
      this.bakeryWant = 0;
      this.home = { lit: this.home.lit, want: 0, coat: 0, who: -1 };
      this.marks = [];
    }

    /* ---------- the cat ---------- */

    ledge(row) {
      const L = this.L;
      return row === 0 ? CH - 3 : (row + 1) * CH + CORN - 5;
    }
    sill(q) {
      return q.y + OH + 0.6;
    }
    sit(q) {
      const k = this.cat;
      k.row = q.row;
      k.x = q.x + 26 + 110 * h(q.row, q.col, 9);
      k.y = this.sill(q);
      k.pose = 'sit';
      k.on = q;
      k.goal = null;
    }
    prowl(t, dt) {
      const k = this.cat,
        st = this.stage,
        L = this.L;
      if (k.say > 0) k.say -= dt;
      if (k.leap) {
        const u = (t - k.leap.t) / k.leap.d;
        if (u >= 1) {
          k.x = k.leap.x1;
          k.y = k.leap.y1;
          k.row = k.leap.row;
          k.leap = null;
        } else {
          k.x = lerp(k.leap.x0, k.leap.x1, u);
          k.y = lerp(k.leap.y0, k.leap.y1, u) - sin(u * PI) * k.leap.up;
          k.pose = 'leap';
        }
        return;
      }
      if (!k.goal) {
        if (t > k.until) {
          const pool = st.order.filter((w) => w.q !== k.on && abs(w.q.row - k.row) <= 1 && !QH.balconies[L.kind].includes(w.id)),
            dark = pool.filter((w) => !w.awake),
            from = dark.length ? dark : pool;
          if (from.length) {
            const w = from[floor(h(floor(t), 5, 77) * from.length)];
            k.goal = w.q;
            k.on = null;
          }
          k.until = t + 14 + 16 * h(floor(t), 6, 77);
        }
        return;
      }
      const hop = (x1, y1, row, up, d) => {
        k.leap = { x0: k.x, y0: k.y, x1, y1, row, t, d, up };
        if (x1 !== k.x) k.dir = sign(x1 - k.x);
      };
      const q = k.goal,
        lane = this.ledge(k.row),
        tx = q.x + 26 + 110 * h(q.row, q.col, 9);
      if (abs(k.y - lane) > 1 && !(k.row === q.row && abs(k.x - tx) < 2)) return hop(k.x + k.dir * 8, lane, k.row, 5, 0.28);
      if (k.row !== q.row) {
        const pier = q.x - 18;
        if (abs(k.x - pier) > 3) return this.pad(pier, dt);
        return hop(k.x + 10, this.ledge(q.row), q.row, q.row < k.row ? 20 : 8, 0.55);
      }
      if (abs(k.x - tx) > 2) return this.pad(tx, dt);
      hop(tx, this.sill(q), q.row, 9, 0.3);
      k.goal = null;
      k.on = q;
      k.settle = true;
      k.until = t + 14 + 16 * h(floor(t), 6, 78);
    }
    pad(x, dt) {
      const k = this.cat;
      k.pose = 'walk';
      k.dir = sign(x - k.x) || 1;
      k.x += k.dir * min(abs(x - k.x), 46 * dt);
    }
    overCat(x, y) {
      const k = this.cat;
      return abs(x - k.x) < 17 && y < k.y + 6 && y > k.y - 34;
    }

    /* ---------- one step of everything ---------- */

    step(t, dt, awake) {
      this.awake = awake;
      const bar = QH.BAR,
        w = this.stage.windows,
        y = this.you;
      if (w.knitter.awake) this.scarf = min(420, this.scarf + (dt / bar) * 5.2);
      if (w.plants.awake) this.ivy = min(1, this.ivy + dt / (bar * 60));
      this.door += (this.doorWant - this.door) * (1 - exp(-dt / 0.16));
      for (const q of [y, ...this.others.values()]) {
        const go = q.goal - q.x;
        q.moving = 0;
        if (abs(go) > 2 && t > (q.wait || 0) && t - q.thrown > 0.7) {
          const pace = q.pace || 52,
            v = min(abs(go), pace * dt);
          q.x += sign(go) * v;
          q.walk += dt * 8.4 * Math.sqrt(pace / 52);
          q.moving = 1;
          q.dir += (sign(go) * 0.9 - q.dir) * 0.1;
          q.trod = (q.trod || 0) + v;
          if (q.trod > 13) {
            q.trod = 0;
            q.foot = !q.foot;
            this.prints.push([q.x + (q.foot ? 5 : -5), q.y + (q.foot ? 1 : -1.5), t]);
            if (this.prints.length > 90) this.prints.shift();
          }
        } else if (t - q.thrown > 2.5) q.dir += ((q.idle ? q.idle(t) : 0) - q.dir) * 0.04;
      }
      this.prowl(t, dt);
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (t >= b.t1) {
          this.balls.splice(i, 1);
          if (b.land) b.land(t, b);
        }
      }
    }

    /* ---------- drawing ---------- */

    behind(c, t) {
      // smoke, more of it the later it gets
      const { W } = this.L,
        st = this.stage,
        from =
          this.L.kind === 'wide'
            ? [
                [W * 0.085 + 9, -84],
                [W * 0.845 + 23, -92],
                [W * 0.945 + 9, -72]
              ]
            : [
                [W * 0.07 + 9, -82],
                [W * 0.88 + 23, -88]
              ],
        n = 5 + min(7, floor(this.awake / 3));
      const a = st.light.at(W / 2, -110);
      from.forEach(([x, y], j) => {
        for (let i = 0; i < n; i++) {
          const k = (t * 0.05 + i / n + j * 0.37) % 1;
          P.circ(
            c,
            x + k * 46 + sin(k * 9 + i + j) * 7 * k,
            y - k * 92,
            3 + k * 17,
            `rgba(${min(255, 90 + a[0] * 170) | 0},${min(255, 96 + a[1] * 160) | 0},${min(255, 130 + a[2] * 130) | 0},${0.2 * (1 - k) * min(1, k * 8)})`
          );
        }
      });
    }

    front(c, t) {
      const st = this.stage,
        L = this.L,
        at = (x, y) => P.light(st.light.at(x, y)),
        snowy = (x, y) => P.light(st.light.at(x, y).map((v) => 0.32 + 0.72 * v));
      // snowballs that missed
      for (const m of this.marks) {
        const age = t - m.t,
          a = clamp(1.6 - age / 40, 0, 1);
        if (a <= 0) continue;
        snowy(m.x, m.y);
        c.save();
        c.globalAlpha = a;
        for (const [k, d, col] of [
          [0.92, 1.4, 'rgba(20,16,60,.3)'],
          [0.92, 0, '#dbe3f4'],
          [0.6, -2, '#ffffff']
        ])
          QH.lump(c, m.x + d * 0.8, m.y + d, k, m.k, P.ink(col), 0);
        for (let i = 0; i < 7; i++) {
          const z = h(m.k, i, 2) * TAU,
            d = 14 + 10 * h(m.k, i, 3);
          P.circ(c, m.x + cos(z) * d, m.y + sin(z) * d, 0.7 + 1.3 * h(m.k, i, 4), '#e6ecf8');
        }
        c.restore();
      }
      this.drawIvy(c, t, at);
      this.drawDoor(c, t, at);
      this.drawBells(c, t);
      this.drawHome(c, t, at);
      this.drawBakery(c, t, at);
      this.drawScarf(c, t, at);
      const m = L.snowman,
        b = t - (this.bump || -9),
        hop = b >= 0 && b < 0.7 ? sin((b / 0.7) * PI) * exp(-b * 3) : 0;
      at(m.x, m.y - 30);
      c.save();
      c.translate(m.x, m.y);
      c.rotate(b < 1.2 ? 0.12 * sin(b * 22) * exp(-b * 4) : 0);
      c.translate(-m.x, -m.y - hop * 7);
      QH.snowman(c, m.x, m.y);
      c.restore();
      // footprints
      for (const [x, y, q] of this.prints) {
        const a = clamp(1 - (t - q) / 70, 0, 1) * 0.28;
        if (a > 0.01) P.ell(c, x, y, 3.4, 1.5, `rgba(30,40,110,${a})`);
      }
      const k = this.cat;
      at(k.x, k.y - 12);
      cat(c, k.x, k.y, {
        t,
        dir: k.dir,
        pose: k.leap ? 'leap' : k.goal ? 'walk' : 'sit',
        say: k.say,
        look: sin(t * 0.7) * 0.7,
        tilt: k.leap ? 0.16 * sign(k.leap.y1 - k.leap.y0) : 0
      });
      for (const o of [...this.others.values(), this.you].sort((a, b) => a.y - b.y)) this.drawPerson(c, o, t, at);
      P.light(null);
    }
    drawPerson(c, o, t, at) {
      if (o.gone >= 1) return;
      const u = t - o.thrown,
        arm = u >= 0 && u < 0.5 ? u / 0.5 : -1,
        stoop = u > 0.75 && u < 1.35 ? sin(((u - 0.75) / 0.6) * PI) : 0,
        music = this.awake > 3 ? min(1, this.awake / 14) : 0,
        z = t - (o.bump || -9),
        hit = z >= 0 && z < 1 ? exp(-z * 5) : 0;
      at(o.x, o.y - 40);
      c.save();
      if (o.gone > 0) c.globalAlpha = 1 - o.gone;
      if (o.fade !== undefined) c.globalAlpha *= o.fade;
      person(c, o.x, o.y - abs(sin(z * 9)) * 5 * hit, {
        t: t + (o.k || 0),
        coat: o.coat,
        side: o.side,
        dir: o.dir,
        arm,
        stoop,
        ball: u > 1.1 || u < 0,
        walk: o.moving ? o.walk : null,
        sway: sin(t * PI * 0.5) * 1.2 * music + sin(z * 24) * 5 * hit,
        nod: abs(sin(t * PI)) * -1.2 * music,
        size: o.size || 1
      });
      c.restore();
      // breath
      const b = (t * 0.25 + (o.k || 0) * 0.3) % 1;
      if (b < 0.45 && !o.gone) {
        const q = b / 0.45;
        P.light(null);
        P.ell(c, o.x + (6 + q * 12) * (o.dir >= 0 ? 1 : -1), o.y - 72 - q * 9, 2 + q * 6, 1.4 + q * 3.6, `rgba(225,235,255,${0.3 * (1 - q)})`);
      }
    }
    drawScarf(c, t, at) {
      if (this.scarf < 3) return;
      const L = this.L,
        q = L.cells.knitter,
        x0 = q.x + 122,
        y0 = q.y + OH + 1,
        drop = L.GY + 8 - y0,
        hang = min(this.scarf, drop),
        n = max(2, floor(hang / 9)),
        sw = (v) => sin(t * 0.9 + v * 0.02) * 2.6 * (v / drop) * (this.scarf < drop ? 1 : 0.5),
        S = QH.SCARF;
      const seg = hang / n;
      for (let i = 0; i < n; i++) {
        const a = i * seg,
          b = a + seg + 0.6,
          xa = x0 + sw(a),
          xb = x0 + sw(b);
        if (i % 3 === 0) at(x0, y0 + a);
        P.poly(c, [xa - 6.4, y0 + a, xa + 6.4, y0 + a, xb + 6.4, y0 + b, xb - 6.4, y0 + b], S[floor((this.scarf - a) / 18 + 40) % S.length]);
      }
      if (hang > 12) {
        P.poly(c, [x0 - 6.4, y0, x0 + 6.4, y0, x0 + 6.4, y0 + 4, x0 - 6.4, y0 + 4], 'rgba(40,10,40,.3)');
        c.beginPath();
        for (let v = 4; v < hang; v += 3) {
          const x = x0 + sw(v);
          c.moveTo(x - 6, y0 + v);
          c.lineTo(x + 6, y0 + v);
        }
        c.lineWidth = 0.4;
        c.strokeStyle = 'rgba(50,10,40,.28)';
        c.stroke();
      }
      const rest = this.scarf - drop;
      if (rest < 0) {
        const x = x0 + sw(hang),
          y = y0 + hang;
        for (let i = -2; i <= 2; i++) P.seg(c, x + i * 2.7, y, x + i * 2.7 + sin(t * 2 + i) * 0.6, y + 5, 1, S[2]);
      } else {
        at(x0, L.GY + 8);
        const m = min(9, 1 + floor(rest / 22));
        for (let i = 0; i < m; i++) {
          const r = 11 + (m - i) * 2.6;
          P.ell(c, x0 + (i % 2 ? 3 : -3), L.GY + 9 - i * 3.6, r, 3.8, S[(i * 3 + 1) % S.length]);
          P.ell(c, x0 + (i % 2 ? 3 : -3), L.GY + 7.8 - i * 3.6, r - 2, 2.2, S[(i * 3 + 2) % S.length]);
        }
      }
    }
    drawIvy(c, t, at) {
      if (this.ivy <= 0) return;
      const grow = (pts, k, seed) => {
        const n = k * (pts.length - 1);
        if (n <= 0.2) return;
        const p = [];
        for (let i = 0; i <= floor(n); i++) p.push(pts[i][0], pts[i][1]);
        const f = n - floor(n),
          a = pts[floor(n)],
          b = pts[min(pts.length - 1, floor(n) + 1)];
        p.push(lerp(a[0], b[0], f), lerp(a[1], b[1], f));
        at(pts[0][0], pts[0][1]);
        P.curve(c, p, 2, '#4a7a3f');
        for (let i = 0; i < n; i++) {
          const [x, y] = pts[i],
            s = clamp((n - i) / 4, 0, 1) * (5 + 3.4 * h(seed, i, 1));
          if (i % 4 === 0) at(x, y);
          for (const v of [-1, 1]) {
            if (h(seed, i, v + 3) < 0.2) continue;
            const q = -PI / 2 + v * (0.9 + 0.5 * h(seed, i, 2)) + 0.05 * sin(t + i),
              u = x + cos(q) * s,
              w = y + sin(q) * s;
            P.blob(
              c,
              [
                x,
                y,
                u - sin(q) * s * 0.55,
                w + cos(q) * s * 0.55,
                u + cos(q) * s * 0.7,
                w + sin(q) * s * 0.7,
                u + sin(q) * s * 0.55,
                w - cos(q) * s * 0.55
              ],
              ['#4f9a4a', '#6fb85a', '#3f8a4a'][(i + v + 1) % 3]
            );
          }
        }
      };
      grow(this.vine, min(1, this.ivy * 1.5), 5);
      grow(this.vine2, clamp(this.ivy * 2 - 0.8, 0, 1), 6);
    }
    drawDoor(c, t, at) {
      const L = this.L,
        d = L.door,
        k = this.door,
        top = d.y + 20;
      c.save();
      c.beginPath();
      c.rect(d.x, d.y, d.w, d.h);
      c.clip();
      if (k > 0.01) {
        const g = c.createLinearGradient(0, d.y, 0, d.y + d.h);
        g.addColorStop(0, '#f7d28a');
        g.addColorStop(1, '#e8a552');
        c.fillStyle = g;
        c.fillRect(d.x, d.y, d.w, d.h);
        P.rect(c, d.x, d.y + d.h - 12, d.w, 12, '#8f4a3a');
        for (let i = 0; i < 5; i++) P.rect(c, d.x + d.w * 0.46 + i * 7, d.y + d.h - 16 - i * 8, d.w, 9, i % 2 ? '#c98a5a' : '#b5764a');
        P.path(c, [d.x + d.w * 0.44, d.y + d.h - 34, d.x + d.w, d.y + d.h - 78], 2, '#7a3f2a');
        P.pendant(c, d.x + 20, d.y + 6, '#fff3d0', '#fffbe6', 0);
        if (this.osgood > 0) {
          // Mr. Osgood, in slippers
          const x = d.x + 20 - (1 - this.osgood) * 30,
            y = d.y + d.h - 3;
          c.save();
          c.translate(x, y);
          c.scale(0.92, 0.92);
          P.seg(c, -5, -22, -6, -4, 7, '#e9e4d8');
          P.seg(c, 5, -22, 5, -4, 7, '#e9e4d8');
          P.ell(c, -4, -2, 6, 2.8, '#8a3f4a');
          P.ell(c, 7, -2, 6, 2.8, '#8a3f4a');
          P.torso(c, 0, -54, 0, -24, 21, 20, '#e9e4d8');
          for (let i = 0; i < 6; i++) P.seg(c, -9 + i * 0.4, -52 + i * 5.4, 9 - i * 0.2, -52 + i * 5.4, 1.4, '#8aa0b8');
          P.limb(c, -9, -50, -15, -30, 12, 12, 1, 6, '#dcd6c8', { hand: '#e8b48c', r: 3 });
          P.seg(c, -15, -2, -15, -70, 2, '#a8743c');
          P.head(c, 1, -68, {
            r: 9.6,
            dir: 0.35,
            skin: '#e8b48c',
            style: 'tufts',
            hair: '#c9c2b8',
            eyes: 'squint',
            brow: 0.9,
            browCol: '#9a938a',
            mouth: 'frown',
            tache: '#c9c2b8',
            flush: 0.4
          });
          c.restore();
        }
      }
      // the leaf swings in
      const w = lerp(d.w, 9, ease(k));
      at(d.x + d.w / 2, d.y + 60);
      P.rect(c, d.x, d.y, d.w, 20, k > 0.3 ? 'rgba(0,0,0,0)' : '#1b2440');
      P.rect(c, d.x, top - 2, d.w, 3, '#f0e2cf');
      c.save();
      c.translate(d.x + d.w, 0);
      c.scale(-w / d.w, 1);
      P.rect(c, 0, top, d.w, d.h - 20, '#2f6f5c');
      P.rect(c, 0, top, 2, d.h, '#24574a');
      for (const [x, y, ww, hh] of [
        [8, 8, 22, 30],
        [38, 8, 22, 30],
        [8, 46, 22, 28],
        [38, 46, 22, 28]
      ]) {
        P.rect(c, x, top + y, ww, hh, '#24574a');
        P.rect(c, x + 2, top + y + 2, ww - 3, hh - 3, '#3a7f6a');
      }
      P.circ(c, 8, top + 44, 2.4, '#e6c27a');
      P.rr(c, 27, top + 40, 14, 3.6, 1, '#c9a05a');
      const wx = 34,
        wy = top + 20;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        P.circ(c, wx + cos(a) * 9, wy + sin(a) * 9, 3.6, i % 2 ? '#3f8a4a' : '#57a35a');
      }
      for (const a of [0.6, 1.9, 3.4, 4.9]) P.circ(c, wx + cos(a) * 9.4, wy + sin(a) * 9.4, 1.6, '#d8402f');
      P.poly(c, [wx, wy + 9, wx - 6, wy + 14, wx - 5, wy + 6], '#d8402f');
      P.poly(c, [wx, wy + 9, wx + 6, wy + 14, wx + 5, wy + 6], '#d8402f');
      c.restore();
      c.fillStyle = P.ink('#f2cf8a');
      c.font = '700 14px "Sofia Sans Condensed","Arial Narrow",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('24', d.x + d.w / 2, d.y + 10);
      c.fillStyle = 'rgba(14,6,24,.3)';
      c.fillRect(d.x, d.y, 3, d.h);
      c.fillRect(d.x, d.y, d.w, 3);
      c.restore();
      P.light(null);
    }
    drawBells(c, t) {
      const L = this.L,
        n = L.panel,
        st = this.stage,
        dx = (n.w - 5) / 4,
        dy = (n.h - 5) / 6;
      L.order.forEach((id, i) => {
        const w = st.windows[id],
          r = floor((i / 24) * 6),
          k = i % 4,
          x = n.x + 2.5 + dx * (k + 0.5),
          y = n.y + 2.5 + dy * (r + 0.5);
        if (w.awake) {
          P.circ(c, x, y, 1.9, '#ffe9a8');
          P.glowAt(c, x, y, 5, '255,210,120', 0.6);
        } else {
          P.light(st.light.at(x, y));
          P.circ(c, x, y, 1.6, '#f3e9da');
          P.light(null);
        }
      });
      void t;
    }
    // Your own window. The keys are on the hook.
    drawHome(c, t, at) {
      const m = this.L.home,
        H = this.home,
        l = H.lit;
      at(m.x + m.w / 2, m.y - 6);
      c.save();
      c.translate(m.x, m.y);
      c.beginPath();
      c.rect(0, 0, m.w, m.h);
      c.clip();
      const amb = this.stage.light.at(m.x + m.w / 2, m.y - 10);
      P.light(l > 0.02 ? [lerp(amb[0] * 0.5, 1, l), lerp(amb[1] * 0.5, 1, l), lerp(amb[2] * 0.6, 1, l)] : [amb[0] * 0.5, amb[1] * 0.5, amb[2] * 0.6]);
      P.rect(c, 0, 0, m.w, m.h, '#8fb0a4');
      for (let x = 3; x < m.w; x += 9) P.rect(c, x, 0, 3, m.h, '#86a69a');
      P.rect(c, 0, 47, m.w, 9, '#a8684a');
      P.rect(c, 10, 10, 34, 2.4, '#7a4a34');
      for (const x of [16, 27, 38]) P.path(c, [x, 12, x, 16, x + 2, 16.4], 1.1, '#3a2a30');
      // bed, lamp, a book face down
      P.rr(c, 52, 36, 40, 14, 3, '#c8503a');
      P.rr(c, 74, 31, 17, 9, 3, '#fff6e8');
      P.rect(c, 50, 46, 42, 4, '#7a4a34');
      P.shade(c, 66, 16, 5, 11, 8, '#ffd98a', l > 0.3 ? '#fffbe0' : null);
      P.seg(c, 66, 24, 66, 30, 1, '#7a4a34');
      P.rect(c, 60, 30, 12, 2, '#7a4a34');
      const [coat, scarf, , , hair, skin] = this.you.coat;
      if (H.coat > 0) {
        P.blob(c, [34, 17, 42, 17, 45, 36, 31, 36], coat);
        P.curve(c, [36, 17, 34, 24, 35, 32], 2.4, scarf);
      }
      if (H.who >= 0) {
        const x = lerp(-10, 24, ease(H.who));
        P.torso(c, x, 24, x, 42, 12, 11, '#f7efe0');
        P.seg(c, x - 2, 42, x - 2, 50, 4, '#46507a');
        P.seg(c, x + 3, 42, x + 3, 50, 4, '#46507a');
        P.head(c, x + 0.6, 15.6, { r: 6, dir: 0.6, skin, style: 'bob', hair, eyes: H.who > 0.98 ? 'closed' : 'dot', mouth: 'smile', flush: 0.6 });
        P.limb(c, x + 4, 26, x + 11, 24, 7, 7, 1, 3.4, '#f7efe0', { hand: skin, r: 1.9 });
      }
      // keys
      P.light(null);
      const g = 0.55 + 0.45 * max(0, sin(t * 1.1)),
        kx = 16 + sin(t * 1.3) * 0.3;
      if (H.who < 0 || H.who < 0.9) {
        P.arc(c, kx + 1.6, 18.6, 2, 0, TAU, 0.9, '#f2cf7d');
        P.seg(c, kx + 1, 20, kx, 27, 1.1, '#f2cf7d');
        P.seg(c, kx, 27, kx + 1.8, 27, 0.9, '#f2cf7d');
        P.seg(c, kx + 2.4, 20, kx + 4, 26, 1.1, '#d9ae5a');
        P.seg(c, kx + 4, 26, kx + 5.4, 25.4, 0.9, '#d9ae5a');
        if (l < 0.5) {
          P.glowAt(c, kx + 2, 21, 13, '255,214,130', 0.5 * g);
        }
      }
      if (l < 0.99) {
        c.fillStyle = `rgba(150,180,255,${0.08 * (1 - l)})`;
        c.beginPath();
        c.moveTo(34, 0);
        c.lineTo(48, 0);
        c.lineTo(22, m.h);
        c.lineTo(8, m.h);
        c.fill();
      }
      at(m.x + m.w / 2, m.y - 6);
      P.rect(c, 0, 0, m.w, 2.4, '#f3e9da');
      P.rect(c, 0, m.h - 2.4, m.w, 2.4, '#f3e9da');
      P.rect(c, 0, 0, 2.4, m.h, '#f3e9da');
      P.rect(c, m.w - 2.4, 0, 2.4, m.h, '#f3e9da');
      P.rect(c, m.w / 2 - 1.2, 0, 2.4, m.h, '#f3e9da');
      c.restore();
      P.light(null);
    }
    drawBakery(c, t, at) {
      const b = this.L.shop,
        k = this.bakery;
      if (k < 0.01) return;
      const x = b.x + 10,
        y = b.y + 40,
        w = b.w - 74,
        hh = b.h - 50,
        up = hh * ease(k);
      c.save();
      c.beginPath();
      c.rect(x, y + hh - up, w, up);
      c.clip();
      const g = c.createLinearGradient(0, y, 0, y + hh);
      g.addColorStop(0, '#ffe2a0');
      g.addColorStop(1, '#f2b25e');
      c.fillStyle = g;
      c.fillRect(x, y, w, hh);
      for (const v of [16, 34]) P.rect(c, x, y + v, w, 2, '#a8683a');
      for (let i = 0; i * 17 < w; i++) {
        const u = x + 9 + i * 17;
        if (i % 2) {
          P.ell(c, u, y + 12, 7, 4.4, '#c9813f');
          P.path(c, [u - 3, y + 9.6, u - 1, y + 13], 0.8, '#f2d09a');
          P.path(c, [u + 1, y + 9.4, u + 3, y + 13], 0.8, '#f2d09a');
        } else for (const v of [-3, 0, 3]) P.seg(c, u + v, y + 15, u + v + 1, y + 2, 2.6, '#d9974e');
        P.arc(c, u, y + 33, 4.6, PI, TAU, 3.4, '#cf8a42');
      }
      c.restore();
      void t;
      void at;
    }
    // Drawn last, on top of the glow.
    over(c, t, dt) {
      const st = this.stage;
      for (const b of this.balls) {
        if (t < b.t0) continue;
        const u = clamp((t - b.t0) / (b.t1 - b.t0), 0, 1),
          lift = min(120, 24 + hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) * 0.14);
        const at = (q) => [lerp(b.a[0], b.b[0], q), lerp(b.a[1], b.b[1], q) - sin(q * PI) * lift];
        const [x, y] = at(u),
          r = lerp(5.6, b.far ? 1.6 : 3.8, u);
        for (let i = 1; i < 6; i++) {
          const q = u - i * 0.035;
          if (q > 0) {
            const [a, d] = at(q);
            P.circ(c, a + sin(i * 9 + b.k * 9) * 2, d + i * 0.8, r * 0.42 * (1 - i / 7), `rgba(235,242,255,${0.6 - i * 0.09})`);
          }
        }
        const l = st.light.at(x, y);
        P.circ(c, x, y, r, `rgb(${min(255, 150 + l[0] * 120) | 0},${min(255, 165 + l[1] * 110) | 0},${min(255, 205 + l[2] * 60) | 0})`);
        P.circ(c, x - r * 0.25, y - r * 0.3, r * 0.5, 'rgba(255,255,255,.6)');
      }
      for (let i = this.bits.length - 1; i >= 0; i--) {
        const q = this.bits[i],
          a = t - q.t;
        if (a > 1.5 || a < 0) {
          this.bits.splice(i, 1);
          continue;
        }
        const x = q.x + q.vx * a,
          y = q.y + q.vy * a + 150 * a * a;
        if (y > this.L.GY + 40) continue;
        P.circ(c, x, y, q.r * (1 - a * 0.4), `rgba(240,246,255,${0.95 - a * 0.6})`);
      }
      // with company, a reminder of which one is you
      const y = this.you,
        a = clamp((this.tag || 0) - t, 0, 1) * clamp(t - (this.tag || 0) + 7, 0, 1);
      if (a > 0 && !y.gone) {
        const f = max(20, 19 / st.cam.z),
          v = y.y - 100 + sin(t * 3) * 1.5;
        c.save();
        c.globalAlpha = a;
        c.font = `italic ${f}px "Sorts Mill Goudy",Georgia,serif`;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.lineJoin = 'round';
        c.lineWidth = f * 0.3;
        c.strokeStyle = 'rgba(16,24,62,.75)';
        c.strokeText('you', y.x, v);
        c.fillStyle = '#fff1d6';
        c.fillText('you', y.x, v);
        c.restore();
      }
      void dt;
    }
  }
  QH.Street = Street;
  QH.person = person;
  QH.drawCat = cat;
})(typeof window !== 'undefined' ? window : globalThis);
