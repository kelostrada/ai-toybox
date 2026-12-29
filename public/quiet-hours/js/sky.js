/* Quiet Hours: the sky, the town behind, and the snow in front.

   `dawn` runs from 0 (the longest night of the year) to 1 (the morning after).
   The moon is the real one: whatever phase it is in outside, it is in here. It
   also has a face, which the one outside keeps to itself. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash,
    lin = QH.lin;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, abs, max, min, exp, hypot, pow, round } = Math;

  // Linear colours at a few moments, blended between.
  const tone = (...stops) => {
    const s = stops.map(([t, col]) => [t, lin(col)]);
    return (d) => {
      for (let i = 1; i < s.length; i++)
        if (d <= s[i][0]) {
          const k = clamp((d - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1);
          return [0, 1, 2].map((j) => lerp(s[i - 1][1][j], s[i][1][j], k));
        }
      return s[s.length - 1][1];
    };
  };
  const SKY = [
    tone([0, '#0b1536'], [0.25, '#17204e'], [0.55, '#3d4a86'], [1, '#7fb0de']),
    tone([0, '#182657'], [0.25, '#35366f'], [0.55, '#8d6f9f'], [1, '#aed0ea']),
    tone([0, '#303d7c'], [0.25, '#79527f'], [0.55, '#e59a92'], [1, '#f0e0d0']),
    tone([0, '#575a98'], [0.25, '#c4737a'], [0.55, '#fbc48c'], [1, '#fdeed0'])
  ];
  // what the light far away does to things that are far away
  const FAR = tone([0, '#5a6cab'], [0.25, '#8a6c98'], [0.55, '#e0a8a4'], [1, '#f6f2ee']);
  const CLOUD = tone([0, '#6a7ab4'], [0.25, '#b07f97'], [0.55, '#ffc8ac'], [1, '#ffffff']);
  const LAMPLIT = [1.5, 0.95, 0.42];

  // 0 is new, 0.5 is full. Good to a few hours, which is good enough for a window.
  QH.moonPhase = function (ms) {
    const days = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
    return (((days / 29.530588853) % 1) + 1) % 1;
  };
  // The dark part of the moon, as a picture to lay over it.
  function shade(phase) {
    const k = document.createElement('canvas'),
      S = 256,
      r = S / 2 - 2;
    k.width = k.height = S;
    const c = k.getContext('2d'),
      side = phase < 0.5 ? 1 : -1,
      q = cos(phase * TAU);
    c.translate(S / 2, S / 2);
    c.filter = 'blur(3px)';
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(0, 0, r, -PI / 2, PI / 2, side > 0);
    c.ellipse(0, 0, max(0.001, abs(q) * r), r, 0, PI / 2, -PI / 2, q > 0 !== side > 0);
    c.closePath();
    c.fill();
    c.filter = 'none';
    c.globalCompositeOperation = 'destination-in';
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    return k;
  }

  class Sky {
    constructor(stage) {
      this.stage = stage;
      this.stars = [];
      this.phase = 0.5;
      this.moon = { x: 0, y: 0, r: 40, face: 'sleep', until: 0, cap: 1, bob: -9, dx: 0, dy: 0 };
      this.path = []; // stars that have been touched, in order
      this.clouds = [
        { p: 'cloud-a', x: 0.12, y: 0.3, v: 1, k: 1 },
        { p: 'cloud-b', x: 0.55, y: 0.12, v: 0.7, k: 0.8 },
        { p: 'cloud-c', x: 0.86, y: 0.36, v: 1.2, k: 0.9 },
        { p: 'cloud-face-0', x: 0.93, y: 0.2, v: 0.5, k: 1, face: true, state: 0, until: 0, blow: -9 }
      ];
      this.windows = [];
      this.bell = { hit: -99, v: 0 };
      this.first = { x: 0, y: 0, r: 20, hit: -99, spin: 0, v: 0, at: [-99, -99] };
      this.sun = { x: 0, y: 0, r: 40, face: 'smile', until: 0, bob: -9, spin: 0, turbo: -9, shades: 0, dance: -9, at: [-999, -999] };
      this.mill = { a: 0, v: 0.35 };
      this.sails = [];
      this.aurora = 0;
      this.auroraWant = 0;
      this.night = null;
    }
    forget() {
      this.night = null;
      this.curtain = null;
    }
    // Everything here is measured in pixels of the page, as seen when nobody leans in.
    resize() {
      const { vw, vh, rest, L } = this.stage;
      this.vw = vw;
      this.vh = vh;
      this.rest = rest;
      this.L = L;
      const n = min(420, round((vw * vh) / 4200));
      this.stars = [];
      for (let i = 0; i < n; i++) {
        const y = pow(h(i, 2, 31), 1.35),
          big = pow(h(i, 3, 31), 4);
        this.stars.push({
          x: h(i, 1, 31) * vw,
          y: y * vh * 0.8,
          r: 0.7 + 1.25 * big,
          k: h(i, 4, 31) * 40,
          a: (1 - y * 0.8) * (0.4 + 0.6 * h(i, 5, 31)),
          warm: h(i, 4, 31) > 0.75,
          hit: -99
        });
      }
      this.path = [];
      const roomy = vw > vh,
        top = rest.sy(-118),
        m = this.moon;
      m.r = clamp(min(vw, vh) * 0.062, 25, 62);
      const free = rest.sx(-50);
      if (roomy) {
        m.r = min(m.r, max(24, free * 0.36));
        m.x = max(m.r * 1.35, free * 0.5);
        m.y = max(m.r * 2.2, vh * 0.17);
      } else {
        m.r = min(m.r, max(24, top * 0.33));
        m.x = vw - m.r * 1.75;
        // (the nightcap is as tall as the moon)
        m.y = max(m.r * 2.2, top * 0.48);
      }
      // The first star hangs on the other side.
      const f = this.first,
        gap = vw - rest.sx(L.W + 40);
      f.r = roomy ? clamp(min(gap * 0.13, vh * 0.036), 13, 30) : clamp(top * 0.11, 12, 24);
      f.x = roomy ? min(vw - f.r * 1.8, vw - gap * 0.5) : vw * 0.15;
      f.y = roomy ? max(f.r * 2.4, vh * 0.2) : max(f.r * 2.4, top * 0.46);
      // By day the sun has that place.
      const s = this.sun;
      s.r = roomy ? clamp(min(vw, vh) * 0.066, 26, max(28, gap * 0.29)) : clamp(top * 0.27, 26, 64);
      s.x = roomy ? min(vw - s.r * 1.5, vw - gap * 0.5) : max(s.r * 1.7, vw * 0.18);
      s.y = roomy ? max(s.r * 1.9, vh * 0.2) : max(s.r * 1.8, top * 0.46);
      this.phase = QH.moonPhase(Date.now());
      for (const s of this.stars) s.covered = s.x > rest.sx(48) && s.x < rest.sx(L.W - 48) && s.y > rest.sy(0);
      this.town = this.streets();
      this.night = null;
    }
    // The town, as far as one can see to either side: strips a and b in turn.
    streets() {
      const { box, L } = this.stage,
        k = L.wide ? 1.32 : 1.2,
        w = 1200 * k,
        y = L.GY - 66,
        x0 = L.W / 2 - w * (L.wide ? 1 : 0.86),
        S = [];
      for (let i = floor((box.x0 - x0) / w); x0 + i * w < box.x1; i++) S.push({ n: ((i % 2) + 2) % 2 ? 'b' : 'a', x: x0 + i * w, i });
      return { k, w, y, S };
    }
    // Windows of the town that somebody has lit, by strip and number.
    lit(key, i) {
      const o = this.lights || (this.lights = new Map());
      if (!o.has(key)) o.set(key, { on: h(i, key.length, 7) < 0.34 ? 1 : 0, hit: -99 });
      return o.get(key);
    }
    // From the page to the sky: it moves less than the house does.
    drift(cam) {
      const { vw, vh, rest } = this,
        k = pow(cam.z / rest.z, 0.3),
        ox = (cam.x - rest.x) * rest.z * 0.22 * k,
        oy = (cam.y - rest.y) * rest.z * 0.22 * k,
        lim = (o, s) => clamp(o, -(s * k - s) / 2, (s * k - s) / 2);
      return { k, x: vw / 2 - lim(ox, vw) - (vw / 2) * k, y: vh / 2 - lim(oy, vh) - (vh / 2) * k };
    }
    at(sx, sy) {
      const d = this.drift(this.stage.cam);
      return [(sx - d.x) / d.k, (sy - d.y) / d.k];
    }

    draw(g, art, cam, d, t, liveEdges) {
      const { vw, vh, rest, L } = this,
        dpr = this.stage.dpr,
        q = this.drift(cam),
        hor = rest.sy(L.GY),
        dt = min(0.2, t - (this.last || t)),
        edgeDt = this.liveEdges ? min(0.1, t - this.liveEdges) : dt;
      this.last = t;
      this.liveEdges = 0;
      g.view(dpr * q.k, dpr * q.k, dpr * q.x, dpr * q.y);
      const c = SKY.map((f) => f(d)),
        wash = this.stage.wash,
        y = [-40, hor * 0.42, hor * 0.78, hor, vh + 60];
      for (const p of c) for (let i = 0; i < 3; i++) p[i] += wash[i] * 0.1;
      for (let i = 0; i < 4; i++) g.fade(-60, y[i], vw + 120, y[i + 1] - y[i] + 0.5, c[i], 1, c[min(3, i + 1)], 1);
      const sa = clamp(1 - d * 2.4, 0, 1);
      if (this.aurora > 0.003 && sa && this.curtain)
        g.quad(this.curtain.t, 0, 0, vw, vh, 0, 0, 1, 1, [1, 1, 1], this.aurora * sa, 6, 1);
      if (sa > 0) this.drawStars(g, t, sa);
      this.drawMoon(g, art, t, d);
      if (!liveEdges) {
        this.drawFirst(g, art, t, edgeDt, d);
        this.drawSun(g, art, t, edgeDt, d);
      }
      this.drawClouds(g, art, t, dt, d);
      // the town stands in the house's units
      g.push();
      g.move(rest.sx(0), rest.sy(0));
      g.scale(rest.z, rest.z);
      this.drawTown(g, art, t, edgeDt, d, liveEdges);
      g.pop();
    }

    // At rest on a wide screen these objects are clear of the house. Keep
    // them moving between updates of the much larger sky and town textures.
    drawEdges(g, art, t, dt, d) {
      this.liveEdges = t;
      this.stage.page();
      this.drawFirst(g, art, t, dt, d);
      this.drawSun(g, art, t, dt, d);
      this.stage.world();
      this.turnMill(dt);
      for (const { x, y, o } of this.sails) art.draw('mill-sails', x, y, { ...o, rot: this.mill.a });
    }

    drawStars(g, t, sa) {
      const sparkle = this.stage.sparkle || 0,
        cool = [0.75, 0.85, 1.15],
        warm = [1.15, 0.9, 0.55];
      this.stars.forEach((s, i) => {
        if (s.covered && !this.stage.level && this.stage.still && !s.held) return;
        const tw = 0.5 + 0.5 * sin(t * (0.7 + (s.k % 7) * 0.22) + s.k),
          e = t - s.hit,
          pop = e >= 0 && e < 3 ? exp(-e * 1.4) : 0,
          held = s.held ? 0.8 : 0,
          a = sa * s.a * (0.35 + 0.65 * tw) + held + pop * 1.6 + (i % 9 ? 0 : sparkle * 0.7),
          c = s.warm ? warm : cool,
          r = s.r * (1 + 1.6 * pop + held);
        g.glow(s.x, s.y, r * 1.9, c, min(2, a * 1.1));
        if (s.r > 1.5 || pop > 0.02 || held || (sparkle > 0.2 && i % 9 === 0)) {
          const w = r * (7 + 10 * pop + sparkle * 5);
          QH.bits.draw(g, 'spark', s.x, s.y, w, w, c, min(1.4, a * 0.6), { rot: pop * 1.5, add: 1 });
        }
      });
      // lines between the stars that belong together
      for (let i = 1; i < this.path.length; i++) {
        const a = this.path[i - 1],
          b = this.path[i],
          k = ease(clamp((t - b.hit) / 0.35, 0, 1)),
          fade = this.pathEnd ? clamp(1 - (t - this.pathEnd) / 2.4, 0, 1) : 1;
        g.line(a.x, a.y, lerp(a.x, b.x, k), lerp(a.y, b.y, k), 2.4, [0.8, 0.9, 1.3], 0.5 * fade * sa, 1);
      }
      if (this.pathEnd && t - this.pathEnd > 2.4) {
        for (const s of this.path) s.held = 0;
        this.path = [];
        this.pathEnd = 0;
      }
    }

    // The light is soft and moves slowly. Blend its overlapping bands on a
    // small surface before the stars and the moon go on at full resolution.
    prepareLights(g, t, dawn) {
      if (this.aurora <= 0.003 || dawn >= 1 / 2.4) return;
      const k = min(0.5, 400 / this.vw, 400 / this.vh),
        w = round(this.vw * k), h = round(this.vh * k);
      if (!this.curtain || this.curtain.w !== w || this.curtain.h !== h) {
        g.forget(this.curtain);
        this.curtain = g.target(w, h);
      } else if (t >= this.litAt && t - this.litAt < 1 / 15) return;
      this.litAt = t;
      g.begin(this.curtain, w / this.vw, h / this.vh, 0, 0, [0, 0, 0]);
      this.lights3(g, t, 1);
      g.flush();
    }
    // Curtains of green and violet, hung from nowhere.
    lights3(g, t, v) {
      const { vw, vh } = this,
        n = 46;
      for (let b = 0; b < 3; b++) {
        const Y = vh * (0.13 + 0.1 * b),
          H = vh * (0.3 - 0.05 * b);
        for (let i = 0; i < n; i++) {
          const u = i / n,
            q = u * 7 + b * 2.1 + t * (0.11 + b * 0.05),
            x = u * vw * 1.1 - vw * 0.05 + sin(q * 1.3 + t * 0.2) * vw * 0.03,
            y = Y + sin(q) * vh * 0.05 + sin(q * 2.7 + t * 0.3) * vh * 0.018,
            a = v * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(u * 23 + t * 0.9 + b), 2)) * sin(PI * clamp(u * 1.1, 0, 1)),
            w = (vw / n) * 3.4,
            lo = b === 1 ? [0.05, 0.5, 0.34] : [0.04, 0.62, 0.2],
            hi = b === 2 ? [0.42, 0.08, 0.5] : [0.16, 0.12, 0.5];
          // soft all round, tall, and brightest at the hem
          g.quad(g.white.t, x - w / 2, y - H * 1.15, w, H * 1.4, 0, 0, 1, 1, hi, 0.3 * a, 3, 1);
          g.quad(g.white.t, x - w / 2, y - H * 0.62, w, H * 0.8, 0, 0, 1, 1, lo, 0.42 * a, 3, 1);
          g.quad(g.white.t, x - w * 0.4, y - H * 0.16, w * 0.8, H * 0.24, 0, 0, 1, 1, lo, 0.4 * a, 3, 1);
        }
      }
    }

    drawMoon(g, art, t, d) {
      const m = this.moon,
        low = m.low || 0;
      if (low >= 1) return;
      const a = clamp(1 - d * 0.9, 0.1, 1) * (1 - low),
        b = t - m.bob,
        hop = b >= 0 && b < 1.4 ? sin(b * 9) * exp(-b * 3) : 0,
        x = m.x + m.dx,
        y = m.y + m.dy + d * 30 - hop * m.r * 0.16 + low * low * this.vh * 0.8,
        k = m.r / 48,
        lit = (1 - cos(this.phase * TAU)) / 2;
      g.glow(x, y, m.r * 5.6, [0.5, 0.58, 0.95], 0.2 * a * (0.35 + 0.65 * lit));
      g.glow(x, y, m.r * 2.1, [0.85, 0.8, 0.7], 0.3 * a * (0.35 + 0.65 * lit));
      // by day it is still there, only very pale
      const p = clamp(d * 1.5 - 0.4, 0, 1),
        c = [lerp(1.18, 1.0, p), lerp(1.12, 1.12, p), lerp(0.98, 1.9, p)],
        o = { lit: 0, tint: c, sx: k * (1 + hop * 0.05), sy: k * (1 - hop * 0.05), rot: -0.14 + hop * 0.12, a: lerp(1, 0.5, p) * (1 - low) };
      if (!art.draw('moon-' + m.face, x, y, o)) QH.bits.draw(g, 'disc', x, y, m.r * 2.04, m.r * 2.04, c, 1, { rot: 0 });
      if (lit < 0.97 && p < 1) {
        // on a moonless night it keeps its face in the dark
        if (!this.night) this.night = g.texture(shade(this.phase));
        const r = m.r * 1.02;
        g.push();
        g.move(x, y);
        g.turn(-0.32);
        g.quad(this.night.t, -r, -r, r * 2, r * 2, 0, 0, 1, 1, SKY[0](d).map((v, i) => v * 1.5 + [0.004, 0.006, 0.02][i]), 0.8 * (1 - p), 0, 0);
        g.pop();
      }
      if (m.cap > 0.01) art.draw('moon-cap', x, y - (1 - ease(m.cap)) * m.r * 5, { ...o, a: min(1, m.cap * 2) * o.a, rot: o.rot + (1 - m.cap) * 1.2 });
    }
    // A star of gold foil on a thread. Everybody looks for it on Christmas Eve.
    drawFirst(g, art, t, dt, d) {
      const f = this.first,
        a = clamp(1 - d * 1.5, 0, 1),
        e = t - f.hit,
        kick = e >= 0 && e < 6 ? exp(-e * 0.8) : 0,
        swing = 0.03 * sin(t * 0.83) + 0.2 * kick * sin(e * 3.3),
        len = f.y + 90,
        x = f.x + sin(swing) * len,
        y = cos(swing) * len - 90 + 9 * kick * sin(e * 11),
        k = f.r / 9;
      f.at = [x, y];
      f.v *= exp(-dt * 0.9);
      f.spin += f.v * dt;
      if (abs(f.v) < 1.2) f.spin += (round(f.spin / PI) * PI - f.spin) * (1 - exp(-dt * 3)); // it comes to rest facing us
      if (a <= 0) return;
      const tw = 0.5 + 0.5 * sin(t * 1.9),
        w = f.r * (6.2 + 1.3 * tw + 7 * kick);
      g.line(f.x, -90, x, y - f.r * 0.8, 1.1, [0.5, 0.55, 0.85], 0.55 * a, 0);
      g.glow(x, y, f.r * (9 + 3 * kick), [1.1, 0.85, 0.55], (0.05 + 0.02 * tw + 0.12 * kick) * a);
      g.glow(x, y, f.r * (3.2 + 2 * kick), [1.2, 0.92, 0.5], (0.12 + 0.06 * tw + 0.4 * kick) * a);
      QH.bits.draw(g, 'spark', x, y, w, w, [1.4, 1.12, 0.6], (0.55 + 0.25 * tw + kick) * a, { rot: 0, add: 1 });
      const c = cos(f.spin);
      art.draw('foilstar-0', x, y, { lit: 0, tint: [1.55, 1.4, 1.05], a, sx: k * (abs(c) < 0.1 ? 0.1 : c), sy: k, rot: -swing });
    }
    // The sun comes up behind the town, wide awake, and looks at everybody.
    drawSun(g, art, t, dt, d) {
      const s = this.sun,
        u = clamp((d - 0.42) / 0.5, 0, 1);
      s.at = [-999, -999];
      if (u <= 0) return;
      const b = t - s.bob,
        hop = b >= 0 && b < 2 ? sin(b * 9) * exp(-b * 2.6) : 0,
        j = t - s.dance,
        jig = j >= 0 && j < 2.6 ? sin(j * 12.5) * 0.16 : 0,
        x = s.x,
        y = lerp(this.rest.sy(this.L.GY) * 0.86, s.y, ease(u)) - hop * s.r * 0.16 - abs(jig) * s.r * 0.6,
        k = s.r / 43,
        w = k * (1 + 0.035 * sin(t * 2.1) + 0.1 * abs(hop));
      s.at = [x, y];
      s.spin += dt * (0.13 + 4 * exp(-max(0, t - s.turbo) * 1.1) * (t - s.turbo < 5 ? 1 : 0));
      g.glow(x, y, s.r * 7.5, [1.1, 0.8, 0.42], 0.3 * u);
      g.glow(x, y, s.r * 3, [1.2, 0.92, 0.5], 0.4 * u);
      art.draw('sun-rays', x, y, { lit: 0, rot: s.spin, sx: w, sy: w, tint: [1.1, 1.04, 0.95] });
      const o = { lit: 0, tint: [1.12, 1.08, 1.02], sx: k * (1 + hop * 0.05), sy: k * (1 - hop * 0.05), rot: hop * 0.12 + jig + 0.04 * sin(t * 0.9) };
      if (!art.draw('sun-' + s.face, x, y, o) && !art.draw('sun-smile', x, y, o)) QH.bits.draw(g, 'disc', x, y, s.r * 2, s.r * 2, [1.3, 1.02, 0.4], 1, { rot: 0 });
      if (s.shades) {
        const a = clamp((t - s.shades) / 0.5, 0, 1),
          z = k * 2.25;
        art.draw('shades', x + sin(o.rot) * s.r * 0.12, y - s.r * 0.12 - (1 - ease(a)) * s.r * 2.6, { lit: 0, tint: [1.1, 1.1, 1.1], sx: z, sy: z, rot: o.rot + (1 - a) * 1.4, a: min(1, a * 4) });
      }
    }
    overSun(x, y) {
      const s = this.sun;
      return this.stage.dawn > 0.7 && hypot(x - s.at[0], y - s.at[1]) < s.r * 1.45;
    }
    overFirst(x, y) {
      const f = this.first;
      return this.stage.dawn < 0.6 && hypot(x - f.at[0], y - f.at[1]) < max(30, f.r * 1.7);
    }
    overMoon(x, y) {
      const m = this.moon;
      return !m.low && hypot(x - m.x - m.dx, y - m.y - m.dy) < m.r * 1.25;
    }

    drawClouds(g, art, t, dt, d) {
      const { vw, vh } = this,
        s = clamp(min(vw, vh) / 900, 0.5, 1.25),
        c = CLOUD(d),
        w = this.stage.wash;
      for (const q of this.clouds) {
        const span = vw + 460 * s;
        q.x = (q.x + (dt * 5.5 * q.v * s) / span) % 1;
        const x = q.x * span - 230 * s,
          y = q.y * vh * 0.62 + sin(t * 0.21 + q.v * 9) * 4,
          p = q.face ? 'cloud-face-' + q.state : q.p,
          b = t - (q.blow || -9),
          puff = b > 0 && b < 1.2 ? sin((b / 1.2) * PI) * 0.12 : 0,
          j = t - (q.hit || -9),
          jig = j > 0 && j < 1.2 ? sin(j * 14) * exp(-j * 3.4) : 0;
        q.at = [x, y, 62 * s * q.k];
        // by daylight one can see that some of them are sheep
        if (d > 0.75 && !q.face && q.p !== 'cloud-a' && art.has('cloudsheep-0', 6)) {
          const v = clamp((d - 0.75) / 0.2, 0, 1),
            z = s * q.k * 1.5,
            m = (q.way || 1) * z;
          q.sheep = true;
          art.draw('cloudsheep-' + (t - (q.hit || -9) < 1.3 ? 1 : 0), x, y + 2 * sin(t * 1.3 + q.v * 5) - 16 * abs(jig), { lit: 0, tint: [1.02 * c[0] + 0.1, 1.02 * c[1] + 0.1, 1.02 * c[2] + 0.1], a: v, sx: m * (1 + jig * 0.1), sy: z * (1 - jig * 0.1), rot: jig * 0.1 });
          if (v >= 1) continue;
        } else q.sheep = false;
        art.draw(p, x, y + 18 * s * q.k, { lit: 0, tint: [c[0] + w[0] * 0.5, c[1] + w[1] * 0.5, c[2] + w[2] * 0.5], a: 0.94, sx: s * q.k * (1 + puff + jig * 0.06), sy: s * q.k * (1 + puff - jig * 0.06), rot: jig * 0.05 });
      }
    }
    overCloud(x, y) {
      return this.clouds.find((q) => q.at && abs(x - q.at[0]) < q.at[2] && abs(y - q.at[1]) < q.at[2] * 0.5);
    }

    turnMill(dt) {
      this.mill.a += this.mill.v * dt;
      this.mill.v += (0.35 - this.mill.v) * (1 - exp(-dt / 2.5));
    }
    drawTown(g, art, t, dt, d, liveEdges) {
      const { k, y, S } = this.town,
        c = FAR(d),
        w = this.stage.wash,
        tint = [c[0] + w[0] * 0.5, c[1] + w[1] * 0.5, c[2] + w[2] * 0.5],
        dark = clamp(1 - d * 2.2, 0, 1);
      this.panes = [];
      this.sails.length = 0;
      if (!liveEdges) this.turnMill(dt);
      for (const s of S) {
        const n = 'town-' + s.n,
          o = { lit: 0, tint, sx: k, sy: k };
        if (!art.draw(n, s.x, y, o)) continue;
        const p = art.info(n).pts || {};
        if (p.mill) {
          const X = s.x + p.mill[0] * k,
            Y = y + p.mill[1] * k;
          this.millAt = [X, Y];
          if (liveEdges && (X < -70 || X > this.L.W + 70)) this.sails.push({ x: X, y: Y, o });
          else art.draw('mill-sails', X, Y, { ...o, rot: this.mill.a });
        }
        if (p.bell) {
          const X = s.x + p.bell[0] * k,
            Y = y + p.bell[1] * k,
            e = t - this.bell.hit;
          this.bellAt = [X, Y];
          art.draw('church-bell', X, Y, { ...o, rot: e < 9 ? 0.75 * sin(e * 4.2) * exp(-e * 0.42) : 0 });
        }
        for (let i = 0; p['w' + i]; i++) {
          const [a, b] = p['w' + i],
            X = s.x + a * k,
            Y = y + b * k,
            q = this.lit(s.i + ':' + i, i * 31 + s.i),
            e = t - q.hit,
            pop = e >= 0 && e < 2 ? exp(-e * 2.4) : 0,
            v = (q.on ? 0.85 : 0) + pop;
          this.panes.push([X, Y, q, i, s.i]);
          if (!this.stage.level && this.stage.still && X > 50 && X < this.L.W - 50 && Y > 0) continue;
          if (v * dark > 0.02) {
            g.rect(X - 3.5 * k, Y - 5 * k, 7 * k, 10 * k, LAMPLIT, min(1, v) * dark, 0, 0);
            g.glow(X, Y, 15 * k * (1 + pop), LAMPLIT, 0.16 * v * dark);
          }
        }
      }
      for (const s of S) art.draw('hill-' + s.n, s.x, y + 6, { lit: 0, tint: [tint[0] * 1.08, tint[1] * 1.08, tint[2] * 1.08], sx: k, sy: k });
      // mist along the ground
      const f = SKY[3](d);
      g.fade(S[0].x - 100, y - 190, S.length * 1200 * k + 200, 200, f, 0, f, lerp(0.42, 0.2, d));
    }
    // A window of the town near (x, y), in the house's units as seen at rest.
    pane(x, y, reach) {
      let best = null,
        m = reach || 15;
      for (const p of this.panes || []) {
        const e = hypot(p[0] - x, p[1] - y);
        if (e < m) {
          m = e;
          best = p;
        }
      }
      return best;
    }
    // The nearest star to a place on the sky.
    star(x, y, reach) {
      let best = null,
        m = reach || 26;
      for (const s of this.stars) {
        const e = hypot(s.x - x, s.y - y) - s.r * 3;
        if (e < m) {
          m = e;
          best = s;
        }
      }
      return best;
    }
  }
  QH.Sky = Sky;

  /* ---------- falling ---------- */

  class Snow {
    constructor(n) {
      this.f = [];
      this.gust = 0;
      this.lift = 0; // somebody has shaken it,
      this.thick = 0; // and now there is snow everywhere
      this.shift = 0;
      this.fall = 0;
      for (let i = 0; i < n; i++)
        this.f.push({
          x: h(i, 1, 71),
          y: h(i, 2, 71),
          z: 0.45 + 0.55 * pow(h(i, 3, 71), 1.6),
          k: h(i, 4, 71) * TAU,
          s: 0.6 + 0.8 * h(i, 5, 71)
        });
    }
    // Flakes take the colour of whatever light they are falling past.
    draw(g, view, cam, t, amount, dt) {
      const { rest } = view,
        k = pow(cam.z / rest.z, 0.5),
        n = floor(this.f.length * min(1, amount * (0.62 + 0.38 * min(1, this.gust)))),
        wind = 7 * sin(t * 0.11) + 4 * sin(t * 0.37);
      this.gust *= exp(-dt / 1.6);
      this.shift += dt * (wind * 0.14 + this.gust * 260 * (this.way || 1));
      this.lift *= exp(-dt / 0.9);
      this.thick = max(this.lift, this.thick * exp(-dt / 3.5));
      this.fall += dt * (1 + this.gust * 1.4 - this.lift * 22);
      const size = k * min(1.3, max(0.85, rest.z * 1.2));
      // Epoch seconds lose sub-minute changes in the vertex shader's float.
      if (this.start === undefined) this.start = t;
      g.snow(this, view, t - this.start, n, k, size);
    }
  }
  QH.Snow = Snow;
})(typeof window !== 'undefined' ? window : globalThis);
