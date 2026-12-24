/* The illustrator. FG.draw(genome) returns an SVG string: a cut-paper bird
   built from an egg (body), a circle (head), and ribbons (everything else). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = root.FG;

  const TAU = Math.PI * 2;
  const rad = (d) => (d * Math.PI) / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const rot = (p, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const hyp = (a) => Math.hypot(a[0], a[1]);
  const unit = (a) => { const l = hyp(a) || 1; return [a[0] / l, a[1] / l]; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const f1 = (v) => String(Math.round(v * 10) / 10);
  const P = (p) => f1(p[0]) + ' ' + f1(p[1]);
  const poly = (pts) => 'M' + pts.map(P).join('L') + 'Z';
  const line = (pts) => 'M' + pts.map(P).join('L');

  function cubic(p0, p1, p2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = 1 - t;
      const a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
      out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
    }
    return out;
  }
  function quad(p0, p1, p2, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = 1 - t;
      out.push([s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1]]);
    }
    return out;
  }

  /* Offset a centre line by a varying half-width. L is the side to the
     right of travel (in screen space), R the other. */
  function ribbonSides(centre, halfWidth) {
    const L = [], R = [], n = centre.length;
    for (let i = 0; i < n; i++) {
      const d = unit(sub(centre[Math.min(n - 1, i + 1)], centre[Math.max(0, i - 1)]));
      const nrm = [-d[1], d[0]];
      const w = halfWidth(i / (n - 1));
      L.push(add(centre[i], mul(nrm, w)));
      R.push(sub(centre[i], mul(nrm, w)));
    }
    return { L, R };
  }
  function ribbon(centre, halfWidth) {
    const s = ribbonSides(centre, halfWidth);
    return s.L.concat(s.R.reverse());
  }

  /* A feather: a straight (or sagging, or bending) strip with a round tip.
     t0..t1 selects a slice of it, for coloured tips and bands. */
  function feather(base, ang, length, w, o) {
    o = o || {};
    const t0 = o.t0 || 0, t1 = o.t1 == null ? 1 : o.t1;
    const cap = o.cap == null ? 0.16 : o.cap;
    const dir = polar(1, ang), side = [-dir[1], dir[0]];
    /* even steps along the shaft, then even steps of angle round the tip */
    let ts = [];
    for (let i = 0; i <= 10; i++) ts.push((i / 10) * (1 - cap));
    if (cap > 0) for (let j = 1; j <= 8; j++) ts.push(1 - cap + cap * Math.sin((j / 8) * Math.PI * 0.5));
    ts = [t0, ...ts.filter((t) => t > t0 + 1e-4 && t < t1 - 1e-4), t1];
    const pts = ts.map((t) => {
      let p = add(base, mul(dir, length * t));
      if (o.sag) p = add(p, [0, o.sag * t * t]);
      if (o.bend) p = add(p, mul(side, o.bend * Math.pow(t, 2.4)));
      return p;
    });
    const width = (t) => {
      let ww = o.shape ? w * o.shape(t) : w * lerp(0.62, 1, Math.min(1, t / 0.3));
      if (cap > 0 && t > 1 - cap) {
        const x = (t - (1 - cap)) / cap;
        ww *= Math.sqrt(Math.max(0, 1 - x * x));
      }
      return ww;
    };
    const L = [], R = [];
    pts.forEach((p, i) => {
      const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      const nrm = [-d[1], d[0]], ww = width(ts[i]);
      L.push(add(p, mul(nrm, ww)));
      R.push(sub(p, mul(nrm, ww)));
    });
    return L.concat(R.reverse());
  }
  const leafShape = (t) => Math.sin(Math.PI * Math.pow(t, 0.62));

  function beakProfile(type, L, D, curve) {
    const cap = (t, s) => (t < s ? 1 : Math.sqrt(Math.max(0, 1 - ((t - s) / (1 - s)) ** 2)));
    switch (type) {
      case 'needle': {
        const w = (t) => D * 0.5 * Math.pow(1 - t, 0.7);
        return { c: (t) => D * 0.25 * t * t, up: w, lo: w, end: 1 };
      }
      case 'dagger':
        return { c: () => 0, up: (t) => D * 0.52 * Math.pow(1 - t, 0.85), lo: (t) => D * 0.46 * Math.pow(1 - t, 1.0), end: 1 };
      case 'sickle': {
        const w = (t) => D * 0.5 * Math.pow(1 - t, 0.6);
        return { c: (t) => L * curve * t * t, up: w, lo: w, end: 1 };
      }
      case 'hook':
        return {
          c: (t) => L * 0.62 * Math.pow(t, 2.8),
          up: (t) => D * 0.56 * Math.pow(1 - t, 0.42),
          lo: (t) => D * 0.4 * Math.pow(Math.max(0, 1 - t / 0.74), 0.8),
          end: 0.74,
        };
      case 'spoon':
        return {
          c: (t) => -D * 0.2 * t * t,
          up: (t) => D * 0.56 * (1 - 0.5 * t) * cap(t, 0.8),
          lo: (t) => D * 0.24 * cap(t, 0.8),
          end: 1,
        };
      case 'spatula': {
        const w = (t) => (D * 0.36 * (1 - 0.35 * t) + D * 0.95 * Math.exp(-(((t - 0.87) / 0.1) ** 2))) * cap(t, 0.9);
        return { c: () => 0, up: w, lo: (t) => w(t) * 0.8, end: 1 };
      }
      case 'big':
        return {
          c: (t) => L * curve * t * t,
          up: (t) => D * 0.58 * Math.pow(1 - Math.pow(t, 2.4), 0.62),
          lo: (t) => D * 0.42 * Math.pow(1 - Math.pow(t, 1.7), 0.75),
          end: 1,
        };
      default: // cone
        return { c: (t) => D * 0.1 * t * t, up: (t) => D * 0.56 * Math.pow(1 - t, 0.8), lo: (t) => D * 0.44 * Math.pow(1 - t, 0.95), end: 1 };
    }
  }

  let uid = 0;

  /* how far each kind of bill opens when singing, in degrees */
  const GAPE = { cone: 28, needle: 18, dagger: 12, sickle: 10, hook: 22, spoon: 18, spatula: 9, big: 12 };

  FG.draw = function (g) {
    const id = 'fg' + ++uid;
    const m = g.m, c = g.col, k = g.marks, stance = g.stance;
    const hex = FG.css;
    const rd = FG.rng('deco:' + g.perch.seed);

    const col = {
      back: hex(c.back), belly: hex(c.belly), accent: hex(c.accent), dark: hex(c.dark),
      wing: hex(c.wing), wingDark: hex(FG.shade(c.wing, c.paleBird ? -0.5 : -0.11)),
      bill: hex(c.bill), billLo: hex(FG.shade(c.bill, -0.08)), legs: hex(c.legs),
      white: hex(c.white), black: hex(c.black), yellow: '#f0c63c',
    };
    const named = (key) => col[key] || col.back;

    const T = rad(m.tilt), hr = m.hr;
    const eggLocal = (t) => [m.rx * Math.cos(t), m.ry * Math.sin(t) * (1 + m.k * Math.cos(t))];
    const eggAt = (t) => rot(eggLocal(t), T);
    const B = (x, y) => rot([x * m.rx, y * m.ry], T);
    const insideEgg = (p) => {
      const q = rot(p, -T), x = q[0] / m.rx;
      if (Math.abs(x) >= 1) return false;
      return Math.abs(q[1]) < m.ry * Math.sqrt(1 - x * x) * (1 + m.k * x);
    };

    const ext = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    const see = (pts) => {
      for (const p of pts) {
        if (p[0] < ext.x0) ext.x0 = p[0];
        if (p[0] > ext.x1) ext.x1 = p[0];
        if (p[1] < ext.y0) ext.y0 = p[1];
        if (p[1] > ext.y1) ext.y1 = p[1];
      }
      return pts;
    };

    /* ---------- skeleton ---------- */
    const bodyPts = [];
    for (let i = 0; i < 44; i++) bodyPts.push(eggAt((i / 44) * TAU));
    see(bodyPts);
    const shoulder = B(m.neckX, -0.35);
    const head = add(shoulder, polar(m.neckLen, rad(m.neckAng)));
    see([[head[0] - hr, head[1] - hr], [head[0] + hr, head[1] + hr]]);

    const nb = B(m.neckX - 0.22, 0.02);
    const nd = unit(sub(head, nb)), nfront = [-nd[1], nd[0]], nL = hyp(sub(head, nb));
    const neckC = cubic(
      nb,
      add(add(nb, mul(nd, nL * 0.33)), mul(nfront, nL * 0.24 * m.neckS)),
      add(add(nb, mul(nd, nL * 0.68)), mul(nfront, -nL * 0.2 * m.neckS)),
      head, 20
    );
    const wb = m.ry * 0.74, wh = hr * 0.8, np = 1 + (nL / hr) * 0.75;
    const neckW = (t) => wh + (wb - wh) * Math.pow(1 - t, np);
    const neckSides = ribbonSides(neckC, neckW);
    const neckPts = neckSides.L.concat(neckSides.R.slice().reverse());
    see(neckPts);

    /* head frame: u points along the bill, v points down the face */
    const ba = rad(g.beak.ang);
    const u = [Math.cos(ba), Math.sin(ba)], v = [-u[1], u[0]];
    const H = (x, y) => add(head, add(mul(u, x), mul(v, y)));

    const back = [], mid = [], front = [], defs = [];

    /* ---------- bill ---------- */
    const BL = g.beak.len, BD = g.beak.depth;
    const prof = beakProfile(g.beak.type, BL, BD, g.beak.curve);
    const b0 = H(hr * 0.74, hr * 0.06);
    const cpt = (t) => add(b0, add(mul(u, BL * t), mul(v, prof.c(t))));
    const mandible = (side, t0, t1) => {
      const n = 14, centre = [], edge = [];
      for (let i = 0; i <= n; i++) centre.push(cpt(lerp(t0, t1, i / n)));
      for (let i = n; i >= 0; i--) {
        const t = lerp(t0, t1, i / n);
        edge.push(add(cpt(t), mul(v, side * (side < 0 ? prof.up(t) : prof.lo(t)))));
      }
      return centre.concat(edge);
    };
    const upper = see(mandible(-1, 0, 1));
    const lower = see(mandible(1, 0, prof.end));
    let upExtra = '', loExtra = '';
    if (g.beak.type === 'hook') {
      upExtra += `<path d="${poly(mandible(-1, 0, 0.36))}" fill="${col.yellow}"/>`;
    }
    if (c.billTip) {
      const tip = hex(c.billTip);
      upExtra += `<path d="${poly(mandible(-1, 0.64, 1))}" fill="${tip}"/>`;
      loExtra += `<path d="${poly(mandible(1, 0.64 * prof.end, prof.end))}" fill="${tip}"/>`;
    }
    if (g.beak.type === 'big') {
      upExtra += `<path d="${poly(mandible(-1, 0.05, 0.13))}" fill="${col.dark}"/>`;
      loExtra += `<path d="${poly(mandible(1, 0.05, 0.13))}" fill="${col.dark}"/>`;
    }
    const pivot = P(b0);
    const beakSvg =
      `<g class="fg-mand-lo" data-pivot="${pivot}"><path d="${poly(lower)}" fill="${col.billLo}"/>${loExtra}</g>` +
      `<g class="fg-mand-up" data-pivot="${pivot}"><path d="${poly(upper)}" fill="${col.bill}"/>${upExtra}</g>`;

    /* ---------- tail ---------- */
    const tb = B(-0.8, 0.02);
    const ta = T + Math.PI + rad(g.tail.lift);
    const fw = m.ry * 0.34;
    const tl = g.tail.len;
    const tailCols = [col.wing, col.wingDark];
    const tailSvg = [];
    const tipCol = k.tailTips ? named(k.tailTips) : null;
    const addFeather = (offDeg, lenF, wF, fill, o) => {
      const a = ta + rad(offDeg);
      const pts = see(feather(tb, a, tl * lenF, fw * wF, o));
      tailSvg.push(`<path d="${poly(pts)}" fill="${fill}"/>`);
      if (tipCol && !(o && o.noTip)) {
        tailSvg.push(`<path d="${poly(feather(tb, a, tl * lenF, fw * wF, { ...o, t0: 0.8, t1: 1 }))}" fill="${tipCol}"/>`);
      }
      if (k.tailBands) {
        for (const [a0, a1] of [[0.3, 0.42], [0.56, 0.68], [0.82, 0.93]]) {
          tailSvg.push(`<path d="${poly(feather(tb, a, tl * lenF, fw * wF, { ...o, t0: a0, t1: a1 }))}" fill="${col.dark}" opacity=".8"/>`);
        }
      }
    };
    const fan = (offs, lens, wF) => offs.forEach((o, i) => addFeather(o, lens[i] == null ? 1 : lens[i], wF || 1, tailCols[i % 2]));
    const streamCol = rd.chance(0.55) ? col.accent : col.wingDark;
    switch (g.tail.type) {
      case 'forked': fan([-10, -3.5, 3.5, 10], [1, 0.7, 0.7, 1], 0.8); break;
      case 'wedge': fan([-9, 9, 0], [0.7, 0.7, 1]); break;
      case 'longwedge': fan([-7, 7, -3.5, 3.5, 0], [0.42, 0.42, 0.68, 0.68, 1], 0.95); break;
      case 'fan': fan([-32, -19, -6, 6, 19, 32], [0.8, 0.86, 0.9, 0.9, 0.86, 0.8], 0.72); break;
      case 'stub': fan([-8, 8], [1, 1], 0.9); break;
      case 'curl': {
        fan([-8, 8], [1, 1], 0.9);
        const r = m.ry * 0.3, c0 = add(tb, polar(tl * 0.45, ta));
        const arc = [];
        for (let i = 0; i <= 14; i++) {
          const a = ta + Math.PI * 0.5 + (i / 14) * Math.PI * 1.25;
          arc.push(add(add(c0, polar(r, ta - Math.PI / 2)), polar(r * (1 - i * 0.02), a + Math.PI)));
        }
        tailSvg.push(`<path d="${line(see(arc))}" fill="none" stroke="${col.dark}" stroke-width="${f1(m.ry * 0.13)}" stroke-linecap="round"/>`);
        break;
      }
      case 'streamers':
      case 'racket': {
        const baseF = (m.rx * 1.0) / tl;
        fan([-7, 0, 7], [baseF, baseF * 1.05, baseF]);
        const isR = g.tail.type === 'racket';
        const shape = isR
          ? (t) => 0.14 + (t > 0.8 ? 0.95 * Math.pow(Math.sin((Math.PI * (t - 0.8)) / 0.2), 0.7) : 0)
          : (t) => 0.3 * (1 - 0.35 * t);
        for (const off of [-5, 5]) {
          const pts = see(feather(tb, ta + rad(off), tl, fw, { shape, cap: isR ? 0 : 0.05, sag: tl * (0.16 + 0.05 * off / 5) }));
          tailSvg.push(`<path d="${poly(pts)}" fill="${streamCol}"/>`);
        }
        break;
      }
      case 'lyre': {
        const baseF = (m.rx * 1.05) / tl;
        fan([-6, 0, 6], [baseF, baseF * 1.05, baseF]);
        for (const s of [-1, 1]) {
          const pts = see(feather(tb, ta + rad(s * 6), tl * 0.86, fw * 0.5, { bend: s * tl * 0.26, cap: 0.2, sag: tl * 0.05 }));
          tailSvg.push(`<path d="${poly(pts)}" fill="${streamCol}"/>`);
        }
        break;
      }
      default: fan([-6.5, 6.5, 0], [1, 1, 1]); // square, cocked
    }

    /* ---------- legs and setting ---------- */
    let lowest = bodyPts[0];
    for (const p of bodyPts) if (p[1] > lowest[1]) lowest = p;
    const hipX = lowest[0] * 0.6 + 4, hipY = lowest[1] - m.ry * 0.4;
    const legW = clamp(m.ry * 0.075, 1.5, 2.8);
    const legStroke = `fill="none" stroke="${col.legs}" stroke-width="${f1(legW)}" stroke-linecap="round" stroke-linejoin="round"`;
    const legsSvg = [], settingBack = [], settingFront = [];
    let baseY = null;
    const beakTip = cpt(1);

    if (stance === 'perch') {
      const perchY = lowest[1] + m.legLen * 0.55;
      const br = clamp(m.ry * 0.15, 3.2, 5.6);
      for (const dx of [-5, 8]) {
        const fx = hipX + dx + 2, fy = perchY;
        legsSvg.push(`<path d="${line([[hipX + dx, hipY], [fx, fy]])}" ${legStroke}/>`);
        legsSvg.push(`<path d="M${P([fx - 4.6, fy + 3])}L${P([fx, fy])}L${P([fx + 5.6, fy + 2.6])}M${P([fx, fy])}L${P([fx + 2.4, fy + 5])}" ${legStroke}/>`);
      }
      see([[hipX - 10, perchY + br * 2], [hipX + 14, perchY + br * 2]]);
      /* the branch runs off both edges of the plate */
      const by = (x) => perchY + br + g.perch.slope * (x - hipX) + 0.00035 * (x - hipX) ** 2;
      const bpts = [];
      for (let x = -620; x <= 620; x += 40) bpts.push([x, by(x)]);
      settingBack.push(`<path d="${poly(ribbon(bpts, (t) => br * lerp(1.15, 0.8, t)))}" class="fg-branch"/>`);
      /* twig with foliage */
      const tx = hipX + g.perch.twigAt;
      const dirUp = g.perch.twigUp ? -1 : 1;
      const lean = g.perch.twigAt > 0 ? 1 : -1;
      const t0 = [tx, by(tx)];
      const t1 = add(t0, [lean * rd.range(18, 30), dirUp * rd.range(30, 44)]);
      const tm = add(mul(add(t0, t1), 0.5), [lean * -6, 0]);
      const twig = quad(t0, tm, t1, 10);
      settingBack.push(`<path d="${poly(ribbon(twig, (t) => lerp(br * 0.5, 0.9, t)))}" class="fg-branch"/>`);
      const tang = Math.atan2(t1[1] - tm[1], t1[0] - tm[0]);
      if (g.perch.foliage === 'leaves') {
        const spots = [[1, 0], [0.62, 1], [0.34, -1], [0.82, -1]];
        for (const [tt, side] of spots.slice(0, rd.int(3, 4))) {
          const at = twig[Math.round(tt * 10)];
          const a = tang + side * rd.range(0.6, 1.0);
          settingBack.push(`<path d="${poly(feather(at, a, rd.range(17, 24), rd.range(5.2, 6.8), { shape: leafShape, cap: 0 }))}" class="fg-leaf"/>`);
        }
      } else if (g.perch.foliage === 'berries') {
        for (let i = 0; i < 5; i++) {
          const at = add(t1, [rd.range(-7, 7), rd.range(-3, 9)]);
          settingBack.push(`<circle cx="${f1(at[0])}" cy="${f1(at[1])}" r="${f1(rd.range(3, 4.2))}" fill="${col.accent}"/>`);
        }
        settingBack.push(`<path d="${poly(feather(twig[5], tang - lean * 0.9, 20, 6, { shape: leafShape, cap: 0 }))}" class="fg-leaf"/>`);
      } else if (g.perch.foliage === 'blossom') {
        for (const at of [t1, twig[5]]) {
          for (let i = 0; i < 5; i++) {
            const p = add(at, polar(4.6, (i / 5) * TAU + 0.3));
            settingBack.push(`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3.5" class="fg-petal"/>`);
          }
          settingBack.push(`<circle cx="${f1(at[0])}" cy="${f1(at[1])}" r="2.4" fill="${col.yellow}"/>`);
        }
      }
    } else if (stance === 'stand' || stance === 'wade') {
      const footY = lowest[1] + m.legLen * 0.82;
      const wade = stance === 'wade';
      const wy = footY - m.legLen * 0.2;
      baseY = wade ? wy : footY;
      for (const [dx, bendK] of [[-7, 0.1], [8, 0.04]]) {
        const hx = hipX + dx;
        const knee = [hx - m.legLen * bendK, lerp(hipY, footY, 0.52)];
        const foot = [hx + 2, wade ? wy + 4 : footY];
        legsSvg.push(`<path d="${line([[hx, hipY], knee, foot])}" ${legStroke}/>`);
        if (wade) {
          settingFront.push(`<ellipse cx="${f1(foot[0])}" cy="${f1(wy + 2)}" rx="9" ry="2.1" class="fg-ripple"/>`);
        } else {
          legsSvg.push(`<path d="M${P([foot[0] - 5, foot[1] + 0.6])}L${P(foot)}L${P([foot[0] + 10, foot[1] + 0.4])}M${P(foot)}L${P([foot[0] + 7.5, foot[1] + 3])}" ${legStroke}/>`);
        }
      }
      see([[hipX - 16, baseY], [hipX + 20, baseY]]);
      if (wade) {
        if (g.perch.reeds) {
          const side = -1;
          for (let i = 0; i < 5; i++) {
            const rx = hipX + side * rd.range(64, 132), top = wy - rd.range(70, 150), lean = rd.range(-10, 10);
            settingBack.push(`<path d="M${P([rx, wy + 4])}Q${P([rx + lean * 0.3, lerp(wy, top, 0.5)])} ${P([rx + lean, top])}" class="fg-reed"/>`);
            if (i % 2 === 0) settingBack.push(`<rect x="${f1(rx + lean - 3.2)}" y="${f1(top - 2)}" width="6.4" height="19" rx="3.2" class="fg-cattail"/>`);
          }
        }
        settingBack.push(`<rect x="-700" y="${f1(wy)}" width="1400" height="700" class="fg-water"/>`);
        for (let i = 0; i < 6; i++) {
          const x = hipX + rd.range(-150, 150), y = wy + rd.range(10, 46), w = rd.range(10, 26);
          settingBack.push(`<path d="M${P([x, y])}h${f1(w)}" class="fg-ripple"/>`);
        }
      } else {
        const gy = (x) => footY + 1.5 + 0.0011 * (x - hipX) ** 2;
        const gp = [];
        for (let x = -620; x <= 620; x += 31) gp.push([x, gy(x)]);
        settingBack.push(`<path d="${line(gp)}L620 900L-620 900Z" class="fg-land"/>`);
        for (let i = 0; i < 5; i++) {
          const x = hipX + rd.sign() * rd.range(34, 140), y = gy(x) + 1;
          for (const a of [-0.45, 0, 0.4]) {
            const hgt = rd.range(8, 15);
            settingBack.push(`<path d="M${P([x, y])}l${f1(Math.sin(a) * hgt)} ${f1(-Math.cos(a) * hgt)}" class="fg-grass"/>`);
          }
          if (i < 2 && g.perch.foliage !== 'bare') {
            const fh = rd.range(16, 24);
            settingBack.push(`<path d="M${P([x + 7, y])}v${f1(-fh)}" class="fg-grass"/><circle cx="${f1(x + 7)}" cy="${f1(y - fh)}" r="3.2" fill="${col.accent}"/>`);
          }
        }
      }
    } else if (stance === 'swim') {
      const wy = Math.max(...bodyPts.map((p) => p[1])) - m.ry * 0.62;
      baseY = wy;
      settingFront.push(`<rect x="-700" y="${f1(wy)}" width="1400" height="700" class="fg-water"/>`);
      settingFront.push(`<path d="M${P([-m.rx * 1.15, wy + 3])}h${f1(m.rx * 2.5)}" class="fg-ripple"/>`);
      settingFront.push(`<path d="M${P([-m.rx * 1.7, wy + 9])}h${f1(m.rx * 1.1)}M${P([m.rx * 0.2, wy + 10])}h${f1(m.rx * 1.3)}" class="fg-ripple"/>`);
      for (let i = 0; i < 5; i++) {
        const x = rd.range(-170, 170), y = wy + rd.range(20, 60), w = rd.range(10, 26);
        settingFront.push(`<path d="M${P([x, y])}h${f1(w)}" class="fg-ripple"/>`);
      }
    } else if (stance === 'hover') {
      const fc = add(beakTip, mul(u, 7));
      const stemEnd = [fc[0] + 26, fc[1] + 320];
      settingBack.push(`<path d="M${P(fc)}Q${P([fc[0] + 34, fc[1] + 60])} ${P(stemEnd)}" class="fg-stem"/>`);
      for (const [tt, s] of [[0.18, 1], [0.3, -1]]) {
        const at = [fc[0] + 34 * tt * 1.6, fc[1] + 320 * tt];
        settingBack.push(`<path d="${poly(feather(at, Math.PI / 2 - s * 1.05, 24, 7, { shape: leafShape, cap: 0 }))}" class="fg-leaf"/>`);
      }
      for (let i = 0; i < 5; i++) {
        const a = ba + (i - 2) * 0.62;
        settingBack.push(`<path d="${poly(feather(fc, a, 17, 6.2, { shape: leafShape, cap: 0 }))}" fill="${col.accent}"/>`);
      }
      settingBack.push(`<circle cx="${f1(fc[0])}" cy="${f1(fc[1])}" r="3.4" fill="${col.yellow}"/>`);
      see([[fc[0] + 16, fc[1] - 12], [fc[0] + 16, fc[1] + 14]]);
      /* blurred wings, raised over the back */
      const wroot = B(0.22, -0.4);
      for (const [off, op] of [[-128, 0.34], [-96, 0.55]]) {
        const pts = see(feather(wroot, T + rad(off), m.rx * 2.05, m.rx * 0.34, { shape: leafShape, cap: 0 }));
        back.push(`<path d="${poly(pts)}" fill="${col.wing}" opacity="${op}"/>`);
      }
    }

    /* ---------- crest ---------- */
    const crestSvg = [];
    if (g.crest) {
      const ca = rad(g.beak.ang - 112);
      const crown = add(head, polar(hr * 0.7, ca));
      const crestCol = k.cap ? named(k.cap) : k.hood ? named(k.hood) : rd.chance(0.5) ? col.accent : col.back;
      if (g.crest === 'tuft') {
        [[-30, 1.3], [-10, 1.08], [12, 0.8]].forEach(([off, lf], i) => {
          const pts = see(feather(crown, ca + rad(off - 14), hr * lf, hr * 0.2, { shape: leafShape, cap: 0 }));
          crestSvg.push(`<path d="${poly(pts)}" fill="${i === 1 ? crestCol : col.wingDark}"/>`);
        });
      } else if (g.crest === 'fan') {
        for (let i = 0; i < 6; i++) {
          const a = ca + rad(-58 + i * 19);
          const pts = see(feather(crown, a, hr * 1.2, hr * 0.13, { cap: 0.3 }));
          crestSvg.push(`<path d="${poly(pts)}" fill="${crestCol}"/>`);
          const tip = add(crown, polar(hr * 1.14, a));
          crestSvg.push(`<circle cx="${f1(tip[0])}" cy="${f1(tip[1])}" r="${f1(hr * 0.1)}" fill="${col.dark}"/>`);
        }
      } else if (g.crest === 'plume') {
        const p1 = add(crown, polar(hr * 1.25, ca + rad(8)));
        const p2 = add(p1, mul(u, hr * 0.95));
        const pts = see(ribbon(quad(crown, p1, p2, 14), (t) => 1.1 + (t > 0.62 ? 3.2 * Math.sin((Math.PI * (t - 0.62)) / 0.38) : 0)));
        crestSvg.push(`<path d="${poly(pts)}" fill="${col.dark}"/>`);
      } else if (g.crest === 'pins') {
        for (let i = 0; i < 6; i++) {
          const a = ca + rad(-52 + i * 18);
          const tip = add(crown, polar(hr * (1.0 + 0.12 * Math.sin(i * 2.1)), a));
          see([tip]);
          crestSvg.push(`<path d="${line([crown, tip])}" fill="none" stroke="${col.dark}" stroke-width="1"/>`);
          crestSvg.push(`<circle cx="${f1(tip[0])}" cy="${f1(tip[1])}" r="${f1(hr * 0.11)}" fill="${col.accent}"/>`);
        }
      }
    }

    /* ---------- body ---------- */
    const bodyD = poly(bodyPts), neckD = poly(neckPts);
    const headCirc = `<circle cx="${f1(head[0])}" cy="${f1(head[1])}" r="${f1(hr)}"`;
    defs.push(`<clipPath id="${id}s"><path d="${bodyD}"/><path d="${neckD}"/>${headCirc}/></clipPath>`);
    defs.push(`<clipPath id="${id}h">${headCirc}/></clipPath>`);
    const body = [];
    body.push(`<path d="${neckD}" fill="${col.back}"/><path d="${bodyD}" fill="${col.back}"/>${headCirc} fill="${col.back}"/>`);

    /* underparts: a thick stroke along the front edge, clipped to the bird */
    const frontLine = (from) => {
      const pts = [];
      for (let i = 0; i <= 26; i++) pts.push(eggAt(lerp(from, 2.62, i / 26)));
      return pts;
    };
    const wBody = m.ry * 1.2, wHead = hr * 1.0;
    if (k.underparts !== 'none' && !c.selfColoured) {
      const sil = `clip-path="url(#${id}s)"`;
      const strokeAttr = (w) => `fill="none" stroke="${col.belly}" stroke-width="${f1(w)}" stroke-linejoin="round" stroke-linecap="round" ${sil}`;
      if (k.underparts === 'full') {
        /* chin, down the front of the neck, then round the belly */
        const chin = H(hr * 0.62, hr * 0.78);
        const nf = neckSides.L;
        const run = [];
        let exit = -1;
        for (let i = 0; i < nf.length; i++) {
          if (exit < 0 && !insideEgg(nf[i])) exit = i;
          if (exit >= 0 && hyp(sub(nf[i], head)) > hr * 0.9) run.push(nf[i]);
        }
        run.reverse();
        let from = -0.3;
        if (run.length) {
          const q = rot(run[run.length - 1], -T);
          from = clamp(Math.atan2(q[1] / m.ry, q[0] / m.rx), -1.2, 0.3);
        }
        const neckLine = [chin].concat(run, [eggAt(from)]);
        body.push(`<path d="${line(neckLine)}" ${strokeAttr(wHead)}/>`);
        body.push(`<path d="${line(frontLine(from))}" ${strokeAttr(wBody)}/>`);
      } else {
        body.push(`<path d="${line(frontLine(0.28))}" ${strokeAttr(wBody)}/>`);
      }
    }

    /* belly marks sit inside the underparts band */
    if (k.bellyMarks) {
      const rm = FG.rng('marks:' + g.n);
      const markCol = c.back.L < 0.6 ? col.back : col.wingDark;
      const sil = `clip-path="url(#${id}s)"`;
      const marks = [];
      const axis = polar(1, T + Math.PI);
      const at = (t, depth) => {
        const p = eggAt(t);
        const inward = unit(sub([0, 0], p));
        return add(p, mul(inward, depth * wBody * 0.5));
      };
      if (k.bellyMarks === 'bars') {
        /* short dashes that follow the curve of the belly, in three rows */
        [0.2, 0.5, 0.8].forEach((depth, row) => {
          for (let t = 0.34 + row * 0.07; t < 2.25; t += 0.2) {
            marks.push(`<path d="${line([at(t - 0.06, depth), at(t, depth - 0.03), at(t + 0.06, depth)])}" stroke="${markCol}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
          }
        });
      } else {
        const count = k.bellyMarks === 'spots' ? 22 : 18;
        for (let i = 0; i < count; i++) {
          const p = at(lerp(0.3, 2.2, (i + rm.range(0.1, 0.9)) / count), [0.2, 0.52, 0.8][i % 3] + rm.range(-0.08, 0.08));
          if (k.bellyMarks === 'spots') {
            marks.push(`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rm.range(1.5, 2.4))}" fill="${markCol}"/>`);
          } else if (k.bellyMarks === 'streaks') {
            const q = add(p, mul(axis, rm.range(5, 8.5)));
            marks.push(`<path d="${line([p, q])}" stroke="${markCol}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`);
          } else {
            const a = T + Math.PI;
            const p0 = add(p, polar(3.2, a - 1.5)), p1 = add(p, polar(3.4, a)), p2 = add(p, polar(3.2, a + 1.5));
            marks.push(`<path d="M${P(p0)}Q${P(p1)} ${P(p2)}" stroke="${markCol}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
          }
        }
      }
      body.push(`<g ${sil} opacity=".82">${marks.join('')}</g>`);
    }

    /* hood, collar, bib */
    if (k.hood) {
      const hc = named(k.hood);
      const cut = clamp(1 - (hr * 1.5) / nL, 0.35, 0.8);
      const hoodNeck = [];
      neckC.forEach((p, i) => { if (i / (neckC.length - 1) >= cut) hoodNeck.push(p); });
      if (hoodNeck.length > 1) {
        const span = 1 - cut;
        body.push(`<path d="${poly(ribbon(hoodNeck, (t) => neckW(cut + t * span) + 0.4))}" fill="${hc}"/>`);
      }
      body.push(`${headCirc} fill="${hc}"/>`);
    }
    if (k.collar) {
      body.push(`<circle cx="${f1(head[0])}" cy="${f1(head[1])}" r="${f1(hr * 1.13)}" fill="none" stroke="${named(k.collar)}" stroke-width="${f1(hr * 0.27)}" clip-path="url(#${id}s)"/>`);
      body.push(`${headCirc} fill="${k.hood ? named(k.hood) : col.back}"/>`);
      if (k.underparts === 'full' && !k.hood && !c.selfColoured) {
        const chin = H(hr * 0.62, hr * 0.78);
        body.push(`<circle cx="${f1(chin[0])}" cy="${f1(chin[1])}" r="${f1(hr * 0.5)}" fill="${col.belly}" clip-path="url(#${id}h)"/>`);
      }
    }
    if (k.throat) {
      const at = H(hr * 0.5, hr * 0.8);
      body.push(`<circle cx="${f1(at[0])}" cy="${f1(at[1])}" r="${f1(hr * 0.66)}" fill="${named(k.throat)}" clip-path="url(#${id}s)"/>`);
    }

    /* ---------- wing ---------- */
    const wingSvg = [];
    if (stance !== 'hover') {
      const wp = [
        ...cubic(B(0.55, -0.3), B(0.25, -0.86), B(-0.55, -0.62), B(-1.08, 0.1), 12),
        ...cubic(B(-1.08, 0.1), B(-0.6, 0.46), B(0.1, 0.64), B(0.5, 0.22), 12),
        ...cubic(B(0.5, 0.22), B(0.63, 0.06), B(0.63, -0.14), B(0.55, -0.3), 5),
      ];
      see(wp);
      defs.push(`<clipPath id="${id}w"><path d="${poly(wp)}"/></clipPath>`);
      const wclip = `clip-path="url(#${id}w)"`;
      wingSvg.push(`<path d="${poly(wp)}" fill="${col.wing}"/>`);
      if (k.wingTips) {
        /* primaries: long dark feathers folded along the lower edge */
        for (let i = 0; i < 4; i++) {
          const from = B(-0.02 - i * 0.05, 0.34 - i * 0.2);
          const to = B(-1.12 + i * 0.13, 0.13 - i * 0.03);
          const d = sub(to, from);
          wingSvg.push(`<path d="${poly(feather(from, Math.atan2(d[1], d[0]), hyp(d), m.ry * 0.15, { cap: 0.22 }))}" fill="${i % 2 ? col.wingDark : hex(FG.shade(c.wing, c.paleBird ? -0.42 : -0.16))}" ${wclip}/>`);
        }
      }
      const featherLine = c.paleBird && !k.wingTips ? hex(FG.shade(c.wing, -0.12)) : col.wingDark;
      for (let i = 0; i < 3; i++) {
        const y = 0.36 - i * 0.2;
        wingSvg.push(`<path d="M${P(B(0.12, y))}Q${P(B(-0.45, y + 0.02))} ${P(B(-1.06, 0.1))}" fill="none" stroke="${featherLine}" stroke-width="1.3" opacity=".6" ${wclip}/>`);
      }
      if (k.panel) {
        const pc = B(-0.28, 0.1);
        wingSvg.push(`<ellipse cx="${f1(pc[0])}" cy="${f1(pc[1])}" rx="${f1(m.rx * 0.33)}" ry="${f1(m.ry * 0.2)}" transform="rotate(${f1(m.tilt + 8)} ${P(pc)})" fill="${col.accent}" ${wclip}/>`);
      }
      const barCol = c.belly.L > 0.8 && !c.selfColoured ? col.belly : col.white;
      for (let i = 0; i < k.wingBars; i++) {
        const x = 0.14 - i * 0.27;
        wingSvg.push(`<path d="${line([B(x, -0.8), B(x - 0.1, 0.8)])}" stroke="${barCol}" stroke-width="${f1(m.rx * 0.08)}" fill="none" ${wclip}/>`);
      }
    }

    /* ---------- face ---------- */
    const face = [];
    const hclip = `clip-path="url(#${id}h)"`;
    const eyeAt = H(hr * 0.34, -hr * 0.14), er = hr * m.eye;
    if (k.cap) {
      face.push(`<path d="${poly([H(-1.3 * hr, -1.3 * hr), H(1.3 * hr, -1.3 * hr), H(1.3 * hr, -0.36 * hr), H(0, -0.4 * hr), H(-1.3 * hr, -0.2 * hr)])}" fill="${named(k.cap)}" ${hclip}/>`);
    }
    if (k.cheek) {
      const at = H(-hr * 0.12, hr * 0.34);
      face.push(`<circle cx="${f1(at[0])}" cy="${f1(at[1])}" r="${f1(hr * 0.33)}" fill="${named(k.cheek)}"/>`);
    }
    if (k.mask) {
      const ey = -hr * 0.14, hh = hr * 0.24;
      face.push(`<path d="${poly([H(1.1 * hr, ey - hh * 0.7), H(1.1 * hr, ey + hh * 0.8), H(-0.1 * hr, ey + hh * 1.05), H(-1.15 * hr, ey + hh * 0.2), H(-0.2 * hr, ey - hh)])}" fill="${col.dark}" ${hclip}/>`);
    }
    if (k.brow) {
      const browCol = c.back.L > 0.8 ? col.dark : col.white;
      const off = k.mask ? er * 0.2 : 0;
      face.push(`<path d="M${P(H(hr * 0.86, -hr * 0.3 - off))}Q${P(H(hr * 0.2, -hr * 0.62 - off))} ${P(H(-hr * 0.95, -hr * 0.36 - off))}" fill="none" stroke="${browCol}" stroke-width="${f1(hr * 0.14)}" stroke-linecap="round" ${hclip}/>`);
    }
    const eye = [];
    const faceTone = k.mask ? c.dark : k.hood ? (k.hood === 'dark' ? c.dark : c.accent) : c.back;
    if (k.eyeRing) eye.push(`<circle cx="${f1(eyeAt[0])}" cy="${f1(eyeAt[1])}" r="${f1(er * 1.5)}" fill="${named(k.eyeRing)}"/>`);
    else if (faceTone.L < 0.42 && c.iris.k === 'dark') {
      /* a dark eye on a dark face needs a paler rim to read at all */
      eye.push(`<circle cx="${f1(eyeAt[0])}" cy="${f1(eyeAt[1])}" r="${f1(er * 1.3)}" fill="${hex(FG.shade(faceTone, 0.3))}"/>`);
    }
    if (c.iris.k !== 'dark') {
      eye.push(`<circle cx="${f1(eyeAt[0])}" cy="${f1(eyeAt[1])}" r="${f1(er * 1.08)}" fill="${hex(c.iris)}"/>`);
      eye.push(`<circle cx="${f1(eyeAt[0])}" cy="${f1(eyeAt[1])}" r="${f1(er * 0.58)}" fill="#16181d"/>`);
    } else {
      eye.push(`<circle cx="${f1(eyeAt[0])}" cy="${f1(eyeAt[1])}" r="${f1(er)}" fill="#16181d"/>`);
    }
    eye.push(`<circle cx="${f1(eyeAt[0] - er * 0.3)}" cy="${f1(eyeAt[1] - er * 0.34)}" r="${f1(er * 0.3)}" fill="#fff"/>`);
    let brow = '';
    if (g.morphName === 'raptor') {
      brow = `<path d="${line([H(hr * 0.34 - er * 2, -hr * 0.14 - er * 1.75), H(hr * 0.34 + er * 1.9, -hr * 0.14 - er * 0.75)])}" stroke="${k.hood ? named(k.hood) : k.cap ? named(k.cap) : col.back}" stroke-width="${f1(er * 1.5)}" stroke-linecap="round" fill="none"/>`;
    }

    /* ---------- framing ---------- */
    if (stance === 'swim') ext.y1 = baseY;
    const bw = ext.x1 - ext.x0, bh = ext.y1 - ext.y0;
    const cx = (ext.x0 + ext.x1) / 2, cy = (ext.y0 + ext.y1) / 2;
    let s = Math.min(1.72, 232 / bw, 216 / bh);
    let ty = 148;
    if (baseY != null) {
      const target = stance === 'swim' ? 200 : 244;
      s = Math.min(s, (target - 34) / (baseY - ext.y0));
      ty = target - s * (baseY - cy);
    }
    const sx = g.flip ? -s : s;

    const layers = [
      settingBack.join(''), tailSvg.join(''), back.join(''), legsSvg.join(''), crestSvg.join(''), beakSvg,
      body.join(''), wingSvg.join(''), face.join(''), brow,
      `<g class="fg-eye">${eye.join('')}</g>`, settingFront.join(''),
    ].join('');

    return (
      `<svg class="fg-bird" viewBox="0 0 300 300" aria-hidden="true" data-gape="${GAPE[g.beak.type] || 18}" style="--halo-h:${f1(g.haloHue)};--blink:-${f1(rd.range(0, 6))}s">` +
      `<defs>${defs.join('')}</defs>` +
      `<circle class="fg-halo" cx="150" cy="140" r="102"/>` +
      `<g transform="translate(150 ${f1(ty)}) scale(${sx.toFixed(3)} ${s.toFixed(3)}) translate(${f1(-cx)} ${f1(-cy)})">${layers}</g>` +
      `</svg>`
    );
  };

  /* ---------- the egg ---------- */

  FG.drawEgg = function (egg) {
    const id = 'eg' + ++uid;
    const r = FG.rng('egg:' + egg.seed);
    const w = 31, h = 41, cx = 50, cy = 52;
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * TAU;
      pts.push([cx + w * Math.sin(t) * (1 - 0.16 * Math.cos(t)), cy - h * Math.cos(t)]);
    }
    const ground = FG.css(egg.ground), ink = FG.css(egg.ink);
    const marks = [];
    const dot = (x, y, rr, op) => marks.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${ink}" opacity="${f1(op)}"/>`);
    if (egg.mark === 'speckled') {
      for (let i = 0; i < 80; i++) dot(r.range(16, 84), r.range(8, 96), r.range(0.45, 1.3), r.range(0.45, 0.9));
    } else if (egg.mark === 'blotched') {
      for (let i = 0; i < 15; i++) {
        const x = r.range(18, 82), y = r.range(12, 94);
        marks.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r.range(2.5, 6.5))}" ry="${f1(r.range(1.8, 4.5))}" transform="rotate(${f1(r.range(0, 180))} ${f1(x)} ${f1(y)})" fill="${ink}" opacity="${f1(r.range(0.5, 0.85))}"/>`);
      }
      for (let i = 0; i < 22; i++) dot(r.range(16, 84), r.range(8, 96), r.range(0.5, 1.2), 0.7);
    } else if (egg.mark === 'wreathed') {
      for (let i = 0; i < 70; i++) dot(r.range(14, 86), cy + h * 0.42 + r.range(-9, 9) + r.range(-4, 4), r.range(0.6, 2.2), r.range(0.5, 0.9));
      for (let i = 0; i < 14; i++) dot(r.range(18, 82), r.range(10, 60), r.range(0.4, 0.9), 0.6);
    } else if (egg.mark === 'scrawled') {
      for (let i = 0; i < 8; i++) {
        let x = r.range(18, 70), y = r.range(14, 90), d = `M${f1(x)} ${f1(y)}`;
        for (let j = 0; j < 5; j++) {
          const nx = x + r.range(-4, 12), ny = y + r.range(-8, 8);
          d += `Q${f1(x + r.range(-7, 9))} ${f1(y + r.range(-9, 9))} ${f1(nx)} ${f1(ny)}`;
          x = nx; y = ny;
        }
        marks.push(`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f1(r.range(0.6, 1.2))}" stroke-linecap="round" opacity=".8"/>`);
      }
    } else if (egg.mark === 'plaid') {
      for (let v = 12; v < 100; v += 9) {
        marks.push(`<path d="M0 ${v}H100" stroke="${ink}" stroke-width="2.4" opacity=".3"/><path d="M${v} 0V104" stroke="${ink}" stroke-width="2.4" opacity=".3"/>`);
        marks.push(`<path d="M0 ${v + 3.6}H100M${v + 3.6} 0V104" stroke="${ink}" stroke-width=".6" opacity=".55"/>`);
      }
    }
    return (
      `<svg class="fg-egg" viewBox="14 7 72 91" aria-hidden="true">` +
      `<defs><clipPath id="${id}"><path d="${poly(pts)}"/></clipPath></defs>` +
      `<path d="${poly(pts)}" fill="${ground}"/>` +
      `<g clip-path="url(#${id})">${marks.join('')}` +
      `<ellipse cx="38" cy="34" rx="12" ry="19" fill="#fff" opacity=".2" transform="rotate(18 38 34)"/>` +
      `<path d="M50 6C80 20 96 70 62 98C92 80 90 30 50 6Z" fill="#000" opacity=".09"/></g>` +
      `</svg>`
    );
  };
})();
