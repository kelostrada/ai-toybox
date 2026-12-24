/* Quiet Hours: the paper theatre.

   A small kit for cutting people and furniture out of flat colour. Everything
   is drawn with Canvas 2D in room units: a window is 168 wide and 122 high and
   a standing adult is about 84.

   When `P.mono` is set, every shape comes out in that one colour. That is how
   the shadows on the walls are made: the same puppet, cut from darker paper. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});
  const TAU = Math.PI * 2;
  const P = { mono: null };

  /* Paper is the colour of the light that falls on it. `P.light([r, g, b])`
     sets that light for whatever is drawn next, `P.light(null)` lifts it. */
  let lamp = null;
  const lamps = new Map();
  const parse = (s) => {
    if (s[0] === '#')
      return s.length === 4
        ? [1, 2, 3].map((i) => parseInt(s[i] + s[i], 16)).concat(1)
        : [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).concat(1);
    const v = s
      .slice(s.indexOf('(') + 1, -1)
      .split(',')
      .map(Number);
    return v.length === 3 ? v.concat(1) : v;
  };
  P.light = (rgb) => {
    if (!rgb) {
      lamp = null;
      return;
    }
    const q = rgb.map((v) => Math.round(Math.min(1.25, Math.max(0, v)) * 28)),
      key = q[0] * 4096 + q[1] * 64 + q[2];
    if (lamps.size > 300) lamps.clear();
    if (!lamps.has(key)) lamps.set(key, { q: q.map((v) => v / 28), seen: new Map() });
    lamp = lamps.get(key);
  };
  const ink = (col) => {
    if (P.mono) return P.mono;
    if (!lamp || typeof col !== 'string') return col;
    let out = lamp.seen.get(col);
    if (!out) {
      const [r, g, b, a] = parse(col),
        k = lamp.q,
        m = (v, i) => Math.min(255, Math.round(v * k[i]));
      out = `rgba(${m(r, 0)},${m(g, 1)},${m(b, 2)},${a})`;
      lamp.seen.set(col, out);
    }
    return out;
  };
  P.ink = ink;

  const fill = (c, col) => {
    c.fillStyle = ink(col);
    c.fill();
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ease = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ---------- shapes ---------- */

  P.rect = (c, x, y, w, h, col) => {
    c.fillStyle = ink(col);
    c.fillRect(x, y, w, h);
  };
  P.rr = (c, x, y, w, h, r, col) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(c, col);
  };
  P.circ = (c, x, y, r, col) => {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    fill(c, col);
  };
  P.ell = (c, x, y, rx, ry, col, rot) => {
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, TAU);
    fill(c, col);
  };
  P.poly = (c, p, col) => {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    fill(c, col);
  };
  P.seg = (c, x1, y1, x2, y2, w, col, cap) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.lineWidth = w;
    c.lineCap = cap || 'round';
    c.strokeStyle = ink(col);
    c.stroke();
  };
  P.path = (c, p, w, col, closed) => {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    if (closed) c.closePath();
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink(col);
    c.stroke();
  };
  P.arc = (c, x, y, r, a, b, w, col) => {
    c.beginPath();
    c.arc(x, y, r, a, b);
    c.lineWidth = w;
    c.lineCap = 'round';
    c.strokeStyle = ink(col);
    c.stroke();
  };

  function trace(c, p, closed) {
    const n = p.length / 2,
      ix = (i) => (closed ? ((i % n) + n) % n : clamp(i, 0, n - 1));
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = ix(i - 1) * 2,
        b = ix(i) * 2,
        d = ix(i + 1) * 2,
        e = ix(i + 2) * 2;
      c.bezierCurveTo(
        p[b] + (p[d] - p[a]) / 6,
        p[b + 1] + (p[d + 1] - p[a + 1]) / 6,
        p[d] - (p[e] - p[b]) / 6,
        p[d + 1] - (p[e + 1] - p[b + 1]) / 6,
        p[d],
        p[d + 1]
      );
    }
    if (closed) c.closePath();
  }
  // A closed shape with soft corners through the given points.
  P.blob = (c, p, col) => {
    trace(c, p, true);
    fill(c, col);
  };
  P.curve = (c, p, w, col) => {
    trace(c, p, false);
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink(col);
    c.stroke();
  };
  P.trace = trace;

  // The skin around two circles: torsos, thighs, bottles, bass drums.
  P.hull = (c, x1, y1, r1, x2, y2, r2, col) => {
    const d = Math.hypot(x2 - x1, y2 - y1) || 0.001;
    if (d <= Math.abs(r1 - r2)) return P.circ(c, r1 > r2 ? x1 : x2, r1 > r2 ? y1 : y2, Math.max(r1, r2), col);
    const a = Math.atan2(y2 - y1, x2 - x1),
      b = Math.acos((r1 - r2) / d);
    c.beginPath();
    c.arc(x1, y1, r1, a + b, a - b + TAU);
    c.arc(x2, y2, r2, a - b, a + b);
    c.closePath();
    fill(c, col);
  };

  /* ---------- people ---------- */

  // Two bones and a hinge. `side` picks which way the elbow or the knee goes.
  P.limb = (c, x1, y1, x2, y2, a, b, side, w, col, o) => {
    o = o || {};
    let dx = x2 - x1,
      dy = y2 - y1,
      d = Math.hypot(dx, dy) || 0.001;
    const max = (a + b) * 0.995;
    if (d > max) {
      x2 = x1 + (dx / d) * max;
      y2 = y1 + (dy / d) * max;
      dx = x2 - x1;
      dy = y2 - y1;
      d = max;
    }
    const k = (a * a - b * b + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, a * a - k * k));
    const ex = x1 + (dx / d) * k - (side * dy * h) / d,
      ey = y1 + (dy / d) * k + (side * dx * h) / d;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (o.lower) {
      P.seg(c, ex, ey, x2, y2, o.lowerW || w * 0.8, o.lower);
      P.seg(c, x1, y1, ex, ey, w, col);
    } else {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(ex, ey);
      c.lineTo(x2, y2);
      c.lineWidth = w;
      c.strokeStyle = ink(col);
      c.stroke();
    }
    if (o.hand) P.circ(c, x2, y2, o.r || w * 0.56, o.hand);
    if (o.shoe) {
      const s = o.dir || 1;
      P.ell(c, x2 + s * 2.6, y2 + 0.6, 5, 2.5, o.shoe);
    }
    return { ex, ey, x: x2, y: y2 };
  };

  // Shoulders at (sx, sy), hips at (hx, hy).
  P.torso = (c, sx, sy, hx, hy, ws, wh, col) => {
    P.hull(c, sx, sy + ws * 0.42, ws * 0.5, hx, hy, wh * 0.5, col);
    const a = Math.atan2(hy - sy, hx - sx) - Math.PI / 2,
      u = Math.cos(a),
      v = Math.sin(a),
      k = ws * 0.34;
    P.seg(c, sx - u * k, sy + 2 - v * k, sx + u * k, sy + 2 + v * k, ws * 0.42, col);
  };

  const HAIR = {
    cap(c, d, col, top, side) {
      const yl = d > 0 ? lerp(-0.05, side, d) : -0.05,
        yr = d < 0 ? lerp(-0.05, side, -d) : -0.05;
      P.blob(
        c,
        [
          -1.03,
          yl,
          -1.02,
          -0.45,
          -0.62,
          -0.93 * top,
          0,
          -1.12 * top,
          0.62,
          -0.93 * top,
          1.02,
          -0.45,
          1.03,
          yr,
          0.72 + 0.1 * d,
          -0.3,
          0.3 + 0.35 * d,
          -0.6,
          -0.25 + 0.35 * d,
          -0.56,
          -0.72 + 0.1 * d,
          -0.3
        ],
        col
      );
    },
    short(c, d, col) {
      HAIR.cap(c, d, col, 1, 0.35);
    },
    slick(c, d, col) {
      HAIR.cap(c, d, col, 0.94, 0.5);
    },
    tall(c, d, col) {
      HAIR.cap(c, d, col, 1.32, 0.4);
    },
    bun(c, d, col) {
      P.circ(c, -d * 0.55, -1.18 + Math.abs(d) * 0.18, 0.44, col);
      HAIR.cap(c, d, col, 1, 0.45);
    },
    bob(c, d, col) {
      HAIR.cap(c, d, col, 1.06, 0.8);
    },
    bowl(c, d, col) {
      P.blob(
        c,
        [-1.1, 0.1, -1.05, -0.5, -0.6, -1.05, 0, -1.2, 0.6, -1.05, 1.05, -0.5, 1.1, 0.1, 0.8, 0.12, 0.7, -0.28, 0, -0.34, -0.7, -0.28, -0.8, 0.12],
        col
      );
    },
    spike(c, d, col) {
      HAIR.cap(c, d, col, 0.95, 0.3);
      for (let i = -2; i <= 2; i++)
        P.poly(
          c,
          [i * 0.34 - 0.24, -0.82 + Math.abs(i) * 0.1, i * 0.42, -1.42 + Math.abs(i) * 0.16, i * 0.34 + 0.24, -0.82 + Math.abs(i) * 0.1],
          col
        );
    },
    curly(c, d, col) {
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (1.02 + (i / 8) * 0.96);
        P.circ(c, Math.cos(a) * 0.95 - d * 0.12, Math.sin(a) * 0.92, 0.36, col);
      }
      if (Math.abs(d) > 0.5) P.circ(c, -d * 0.8, 0.12, 0.32, col);
      HAIR.cap(c, d, col, 1, 0.4);
    },
    afro(c, d, col) {
      P.blob(
        c,
        [
          -1.3,
          0.2,
          -1.48,
          -0.5,
          -0.95,
          -1.42,
          -d * 0.1,
          -1.72,
          0.95,
          -1.42,
          1.48,
          -0.5,
          1.3,
          0.2,
          0.9,
          -0.12,
          0.5 + 0.2 * d,
          -0.56,
          0.2 * d,
          -0.66,
          -0.5 + 0.2 * d,
          -0.56,
          -0.9,
          -0.12
        ],
        col
      );
    },
    tufts(c, d, col) {
      if (d < 0.6) P.circ(c, 0.98 - Math.max(0, d) * 0.4, -0.02, 0.28, col);
      if (d > -0.6) P.circ(c, -0.98 - Math.min(0, d) * 0.4, -0.02, 0.28, col);
      if (Math.abs(d) > 0.5) P.ell(c, -d * 0.8, 0.05, 0.36, 0.42, col);
    },
    none() {}
  };
  const HAIR_BACK = {
    bob(c, d, col) {
      P.blob(
        c,
        [
          -1.12,
          -0.3,
          -1.1 - d * 0.1,
          0.5,
          -0.8 - d * 0.2,
          0.98,
          0 - d * 0.4,
          1.0,
          0.8 - d * 0.5,
          0.92,
          1.1 - Math.max(0, d) * 0.5,
          0.4,
          1.08,
          -0.3,
          0,
          -1.1
        ],
        col
      );
    },
    long(c, d, col) {
      P.blob(
        c,
        [
          -1.1,
          -0.3,
          -1.2 - d * 0.2,
          0.8,
          -1.05 - d * 0.35,
          1.9,
          -0.3 - d * 0.5,
          2.1,
          0.6 - d * 0.7,
          1.8,
          1.1 - Math.max(0, d) * 0.7,
          0.6,
          1.08,
          -0.3,
          0,
          -1.1
        ],
        col
      );
    },
    pony(c, d, col) {
      P.blob(c, [-d * 0.7, -0.75, -d * 1.5, -0.7, -d * 1.95, 0.1, -d * 1.75, 1.0, -d * 1.5, 0.4, -d * 1.1, -0.2], col);
    },
    afro(c, d, col) {
      P.circ(c, -d * 0.14, -0.3, 1.42, col);
    }
  };
  HAIR.long = HAIR.short;
  HAIR.pony = HAIR.slick;

  /* A head. dir: -1 looks left, 0 at us, 1 right.
     eyes: closed, open, wide, dot, squint, dead. brow: 1 is cross, -1 is worried. mouth: none, smile, flat, o (with `gape` 0..1), frown. */
  P.head = (c, x, y, o) => {
    const r = o.r || 8.4,
      d = o.dir || 0,
      ad = Math.abs(d),
      sk = o.skin || '#e8b48c',
      dk = o.line || 'rgba(60,24,30,.85)';
    c.save();
    c.translate(x, y);
    if (o.tilt) c.rotate(o.tilt);
    c.scale(r, r);
    const back = HAIR_BACK[o.style];
    if (back) back(c, d, o.hair);
    if (o.behind) o.behind(c, d);
    // neck
    if (o.neck !== false) P.rr(c, -0.3 - d * 0.08, 0.6, 0.62, 0.95, 0.15, o.neck || sk);
    // skull, a little jaw, ears, nose
    P.ell(c, 0, 0, 0.98, 1.0, sk);
    P.ell(c, d * 0.14, 0.34, 0.76, 0.72, sk);
    if (d < 0.6) P.ell(c, 0.98 - Math.max(0, d) * 0.55, 0.08, 0.17, 0.24, sk);
    if (d > -0.6) P.ell(c, -0.98 - Math.min(0, d) * 0.55, 0.08, 0.17, 0.24, sk);
    if (ad > 0.45) P.ell(c, d * 1.0, 0.16, 0.24, 0.17, sk);
    if (!P.mono) {
      if (ad > 0.45) {
        c.save();
        c.globalAlpha *= 0.22;
        P.ell(c, -d * 0.2, 0.12, 0.13, 0.19, '#7a2a2a');
        c.restore();
      }
      const fx = d * 0.36,
        sp = 0.38 * (1 - 0.42 * ad),
        ey = -0.02;
      const eyes = ad > 0.8 ? [d * 0.5] : [fx - sp, fx + sp];
      const flush = o.flush === undefined ? 0.3 : o.flush;
      if (flush) {
        c.save();
        c.globalAlpha *= flush;
        for (const e of ad > 0.8 ? [d * 0.42] : [fx - sp * 1.35, fx + sp * 1.35]) P.ell(c, e, 0.32, 0.25, 0.17, '#e2513f');
        c.restore();
      }
      const kind = o.eyes || 'closed';
      for (const e of eyes) {
        if (kind === 'closed') P.arc(c, e, ey - 0.06, 0.17, 0.35, Math.PI - 0.35, 0.09, dk);
        else if (kind === 'squint') P.path(c, [e - 0.16, ey, e + 0.16, ey], 0.1, dk);
        else if (kind === 'dot') P.circ(c, e, ey, 0.1, dk);
        else if (kind === 'dead') {
          P.path(c, [e - 0.12, ey - 0.12, e + 0.12, ey + 0.12], 0.08, dk);
          P.path(c, [e + 0.12, ey - 0.12, e - 0.12, ey + 0.12], 0.08, dk);
        } else {
          const w = kind === 'wide' ? 0.29 : 0.21;
          if (o.bags) P.arc(c, e, ey + 0.1, w * 0.95, 0.3, Math.PI - 0.3, 0.1, 'rgba(110,60,90,.55)');
          P.ell(c, e, ey, w, w * 1.05, '#fff8ea');
          const lx = clamp(o.look ? o.look[0] : 0, -1, 1),
            ly = clamp(o.look ? o.look[1] : 0, -1, 1);
          P.circ(c, e + lx * w * 0.5, ey + ly * w * 0.5, w * 0.48, '#2a1a22');
        }
      }
      if (o.brow !== undefined)
        for (const e of eyes) {
          const s = ad > 0.8 ? -d : Math.sign(e - fx) || 1;
          P.path(c, [e - 0.2, -0.36 + s * o.brow * 0.14, e + 0.2, -0.36 - s * o.brow * 0.14], 0.12, o.browCol || dk);
        }
      if (ad <= 0.45) P.path(c, [fx + 0.02, 0.1, fx + 0.07 + d * 0.1, 0.24, fx - 0.03, 0.26], 0.07, 'rgba(120,50,40,.5)');
      const mx = fx * 1.15 + d * 0.08,
        my = 0.55,
        g = o.gape || 0;
      if (o.mouth === 'smile') P.arc(c, mx, my - 0.16, 0.22, 0.35, Math.PI - 0.35, 0.09, dk);
      else if (o.mouth === 'frown') P.arc(c, mx, my + 0.2, 0.2, Math.PI + 0.5, TAU - 0.5, 0.09, dk);
      else if (o.mouth === 'flat') P.path(c, [mx - 0.15, my, mx + 0.15, my], 0.09, dk);
      else if (o.mouth === 'o') P.ell(c, mx, my + g * 0.06, 0.11 + g * 0.12, 0.07 + g * 0.27, '#5a1a24');
    } else if (o.mouth === 'o' && ad > 0.45) {
      /* shadows keep their mouths shut */
    }
    if (o.beard) {
      P.blob(
        c,
        [
          -0.95 + d * 0.3,
          0.12,
          -0.8 + d * 0.2,
          0.8,
          -0.3 + d * 0.3,
          1.25,
          0.3 + d * 0.3,
          1.25,
          0.8 + d * 0.2,
          0.8,
          0.95 + d * 0.1,
          0.12,
          0.45 + d * 0.36,
          0.42,
          d * 0.42,
          0.34,
          -0.45 + d * 0.36,
          0.42
        ],
        o.beard
      );
      if (o.mouth === 'o' && !P.mono) P.ell(c, d * 0.45, 0.66, 0.12 + (o.gape || 0) * 0.1, 0.07 + (o.gape || 0) * 0.18, '#5a1a24');
    }
    if (o.tache)
      P.blob(
        c,
        [
          d * 0.42 - 0.45,
          0.5,
          d * 0.42 - 0.2,
          0.3,
          d * 0.42,
          0.36,
          d * 0.42 + 0.2,
          0.3,
          d * 0.42 + 0.45,
          0.5,
          d * 0.42 + 0.15,
          0.5,
          d * 0.42,
          0.44,
          d * 0.42 - 0.15,
          0.5
        ],
        o.tache
      );
    (HAIR[o.style] || HAIR.none)(c, d, o.hair);
    if (o.specs && !P.mono) {
      const fx = d * 0.36,
        sp = 0.4 * (1 - 0.42 * ad);
      for (const e of ad > 0.8 ? [d * 0.55] : [fx - sp, fx + sp]) P.arc(c, e, 0, 0.29, 0, TAU, 0.08, o.specs);
      P.path(c, ad > 0.8 ? [d * 0.26, -0.02, -d * 0.2, -0.05] : [fx - sp + 0.28, -0.02, fx + sp - 0.28, -0.02], 0.08, o.specs);
    }
    if (o.over) o.over(c, d);
    c.restore();
  };

  // Hats and things for `over`, in head units.
  P.nightcap = (col, trim, sway) => (c, d) => {
    const s = sway || 0,
      k = d >= 0 ? -1 : 1;
    P.blob(
      c,
      [
        k * 0.2,
        -1.5,
        k * 1.1,
        -1.55,
        k * 1.75 + s,
        -0.95,
        k * 1.95 + s * 1.6,
        -0.1,
        k * 1.6 + s * 1.4,
        -0.2,
        k * 1.3 + s * 0.5,
        -0.75,
        k * 0.75,
        -0.8
      ],
      col
    );
    P.blob(c, [-1.04, -0.42, -0.98, -0.95, -0.55, -1.42, 0, -1.56, 0.55, -1.4, 0.98, -0.95, 1.04, -0.42], col);
    P.seg(c, -0.93, -0.46, 0.93, -0.46, 0.36, trim);
    P.circ(c, k * 1.8 + s * 1.6, 0.04, 0.27, trim);
  };
  P.bowler = (col, band) => (c) => {
    P.blob(c, [-0.86, -0.62, -0.84, -1.2, -0.45, -1.62, 0, -1.7, 0.45, -1.62, 0.84, -1.2, 0.86, -0.62], col);
    P.seg(c, -0.8, -0.72, 0.8, -0.72, 0.2, band, 'butt');
    P.seg(c, -1.25, -0.56, 1.25, -0.56, 0.2, col);
  };
  P.phones = (col) => (c, d) => {
    P.arc(c, 0, -0.1, 1.12, Math.PI * 1.02, Math.PI * 1.98, 0.17, col);
    if (Math.abs(d) > 0.5) P.ell(c, -d * 0.12, 0.08, 0.34, 0.42, col);
    else {
      P.ell(c, -1.06, 0.08, 0.22, 0.4, col);
      P.ell(c, 1.06, 0.08, 0.22, 0.4, col);
    }
  };
  P.beanie = (col, trim) => (c, d) => {
    P.blob(c, [-1.04, -0.35, -0.95, -0.95, -0.4, -1.32, 0.4, -1.32, 0.95, -0.95, 1.04, -0.35, 0.4, -0.42, -0.4, -0.42], col);
    P.seg(c, -0.95, -0.4, 0.95, -0.4, 0.32, trim);
    P.circ(c, 0, -1.42, 0.26, trim);
  };

  /* ---------- rooms ---------- */

  // Walls and floor, with a wallpaper. Drawn once and kept as a picture.
  P.shell = (c, o) => {
    const fy = o.floorY || 104;
    P.rect(c, -2, -2, 172, fy + 3, o.wall);
    const p = o.paper,
      q = o.ink;
    c.save();
    c.beginPath();
    c.rect(-2, -2, 172, fy + 2);
    c.clip();
    if (p === 'stripe') for (let x = 3; x < 170; x += 11) P.rect(c, x, 0, 4.5, fy, q);
    else if (p === 'pin') for (let x = 4; x < 170; x += 7) P.rect(c, x, 0, 0.9, fy, q);
    else if (p === 'dots') {
      for (let j = 0; j * 9 < fy; j++) for (let i = 0; i < 20; i++) P.circ(c, i * 9 + (j % 2) * 4.5, j * 9 + 4, 1.1, q);
    } else if (p === 'diamond') {
      for (let j = 0; j * 12 < fy + 12; j++)
        for (let i = 0; i < 18; i++) {
          const x = i * 12 + (j % 2) * 6,
            y = j * 12;
          P.poly(c, [x, y - 4, x + 2.6, y, x, y + 4, x - 2.6, y], q);
        }
    } else if (p === 'floral') {
      for (let j = 0; j * 15 < fy; j++)
        for (let i = 0; i < 13; i++) {
          const x = i * 15 + (j % 2) * 7.5 + 2,
            y = j * 15 + 7;
          for (let k = 0; k < 5; k++) P.circ(c, x + Math.cos(k * 1.257) * 2.1, y + Math.sin(k * 1.257) * 2.1, 1.35, q);
          P.circ(c, x, y, 1, o.ink2 || o.wall);
          P.seg(c, x + 3, y + 3.5, x + 5, y + 5.5, 0.9, q);
        }
    } else if (p === 'damask') {
      for (let j = 0; j * 22 < fy + 10; j++)
        for (let i = 0; i < 10; i++) {
          const x = i * 20 + (j % 2) * 10,
            y = j * 22 + 6;
          P.blob(c, [x, y - 8, x + 3, y - 3, x + 6, y, x + 2, y + 2, x, y + 8, x - 2, y + 2, x - 6, y, x - 3, y - 3], q);
        }
    } else if (p === 'tile') {
      for (let x = 0; x < 172; x += 12) P.rect(c, x, 0, 0.8, fy, q);
      for (let y = 2; y < fy; y += 12) P.rect(c, 0, y, 170, 0.8, q);
    } else if (p === 'plank') {
      for (let x = 0; x < 172; x += 15) P.rect(c, x, 0, 1, fy, q);
    } else if (p === 'panel') {
      for (let x = 6; x < 170; x += 40) {
        c.strokeStyle = q;
        c.lineWidth = 1.1;
        c.strokeRect(x, 8, 32, fy - 46);
        c.strokeRect(x, fy - 32, 32, 22);
      }
    }
    c.restore();
    P.rect(c, -2, fy, 172, 124 - fy, o.floor);
    if (o.boards) {
      for (let i = 0; i < 9; i++) P.seg(c, 84 + (i - 4) * 17, fy, 84 + (i - 4) * 27, 124, 0.8, o.boards, 'butt');
    }
    if (o.checks)
      for (let r = 0; r < 3; r++) {
        const y0 = fy + [0, 4, 10][r],
          y1 = fy + [4, 10, 19][r],
          w0 = 9 + r * 2.4,
          w1 = 9 + (r + 1) * 2.4;
        for (let i = -10; i < 10; i++)
          if ((i + r) & 1) P.poly(c, [84 + i * w0, y0, 84 + (i + 1) * w0, y0, 84 + (i + 1) * w1, y1, 84 + i * w1, y1], o.checks);
      }
    if (o.skirt) {
      P.rect(c, -2, fy - 5, 172, 5, o.skirt);
      P.rect(c, -2, fy - 5.6, 172, 0.8, 'rgba(255,255,255,.18)');
    }
    P.rect(c, -2, fy, 172, 1.4, 'rgba(20,8,20,.28)');
  };

  P.frame = (c, x, y, w, h, wood, mat, tilt, art) => {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (tilt) c.rotate(tilt);
    P.rect(c, -w / 2 + 1.2, -h / 2 + 1.6, w, h, 'rgba(20,8,20,.25)');
    P.rect(c, -w / 2, -h / 2, w, h, wood);
    P.rect(c, -w / 2 + 1.6, -h / 2 + 1.6, w - 3.2, h - 3.2, mat);
    if (art) {
      c.beginPath();
      c.rect(-w / 2 + 1.6, -h / 2 + 1.6, w - 3.2, h - 3.2);
      c.clip();
      art(c, w - 3.2, h - 3.2);
    }
    c.restore();
  };
  P.rug = (c, x, y, rx, ry, col, trim) => {
    P.ell(c, x, y, rx, ry, trim);
    P.ell(c, x, y, rx - 3, ry - 1.4, col);
  };
  P.shade = (c, x, y, w1, w2, h, col, glow) => {
    P.poly(c, [x - w1 / 2, y, x + w1 / 2, y, x + w2 / 2, y + h, x - w2 / 2, y + h], col);
    if (glow) P.rect(c, x - w2 / 2 + 1, y + h - 1.4, w2 - 2, 1.6, glow);
  };
  P.floorlamp = (c, x, y, h, col, glow, stem) => {
    P.seg(c, x, y, x, y - h + 10, 1.6, stem || '#5b3a2a');
    P.ell(c, x, y, 7, 2, stem || '#5b3a2a');
    P.shade(c, x, y - h, 9, 19, 14, col, glow);
  };
  P.pendant = (c, x, y, col, glow, a) => {
    c.save();
    c.translate(x, -4);
    c.rotate(a || 0);
    P.seg(c, 0, 0, 0, y + 4, 0.9, '#2a2030');
    P.shade(c, 0, y + 3, 5, 22, 9, col, glow);
    P.circ(c, 0, y + 13, 2.6, '#fff4cf');
    c.restore();
  };
  P.flame = (c, x, y, t, k) => {
    const f = 1 + 0.12 * Math.sin(t * 11 + k) + 0.08 * Math.sin(t * 23 + k * 2),
      s = 0.5 * Math.sin(t * 5 + k);
    P.blob(c, [x, y, x + 1.4, y - 1.8, x + s, y - 6 * f, x - 1.4, y - 1.8], '#ffd66b');
    P.blob(c, [x, y - 0.4, x + 0.7, y - 1.6, x + s * 0.5, y - 3.4 * f, x - 0.7, y - 1.6], '#fff6da');
  };
  P.glowAt = (c, x, y, r, rgb, a) => {
    if (P.mono || a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.35, `rgba(${rgb},${a * 0.42})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  P.lerp = lerp;
  P.clamp = clamp;
  P.ease = ease;
  P.TAU = TAU;
  QH.P = P;
})(typeof window !== 'undefined' ? window : globalThis);
