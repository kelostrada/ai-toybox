/* Quiet Hours: the sky, the town behind, and the snow in front.

   `dawn` runs from 0 (the longest night of the year) to 1 (the morning after).
   The moon is the real one: whatever phase it is in outside, it is in here. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, abs, max, min } = Math;

  /* ---------- colour through the night ---------- */

  const rgb = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const css = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a === undefined ? 1 : a})`;
  // Colours at a few moments, blended between.
  const track = (...stops) => {
    const s = stops.map(([t, col]) => [t, rgb(col)]);
    return (d) => {
      for (let i = 1; i < s.length; i++) if (d <= s[i][0]) return mix(s[i - 1][1], s[i][1], clamp((d - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1));
      return s[s.length - 1][1];
    };
  };
  QH.tone = { rgb, mix, css, track };

  const SKY = [
    track([0, '#0d1738'], [0.25, '#17204e'], [0.55, '#3d4a86'], [1, '#86b2dc']),
    track([0, '#1a2858'], [0.25, '#35366f'], [0.55, '#8d6f9f'], [1, '#b4d0e6']),
    track([0, '#34407c'], [0.25, '#79527f'], [0.55, '#e59a92'], [1, '#f0dccb']),
    track([0, '#635f95'], [0.25, '#c4737a'], [0.55, '#fbc48c'], [1, '#fdeac8'])
  ];
  const FAR = track([0, '#2b3870'], [0.25, '#5a4a78'], [0.55, '#b98aa0'], [1, '#c4c3d8']);
  const NEAR = track([0, '#1c2856'], [0.25, '#3f3866'], [0.55, '#8d6a90'], [1, '#a3a3c2']);
  const ROOFSNOW = track([0, '#4d5e9c'], [0.25, '#8f7398'], [0.55, '#fbd6c4'], [1, '#ffffff']);
  const CLOUD = track([0, '#3a4475'], [0.25, '#94607f'], [0.55, '#ffc0a4'], [1, '#ffffff']);

  /* ---------- the moon ---------- */

  // 0 is new, 0.5 is full. Good to a few hours, which is good enough for a window.
  QH.moonPhase = function (ms) {
    const days = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
    return (((days / 29.530588853) % 1) + 1) % 1;
  };
  function drawMoon(c, x, y, r, phase, a) {
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    c.translate(x, y);
    c.rotate(-0.32);
    const g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 5.4);
    g.addColorStop(0, 'rgba(226,232,255,.36)');
    g.addColorStop(0.24, 'rgba(180,196,255,.13)');
    g.addColorStop(1, 'rgba(160,180,255,0)');
    c.fillStyle = g;
    c.fillRect(-r * 6, -r * 6, r * 12, r * 12);
    P.circ(c, 0, 0, r, 'rgba(70,84,138,.55)');
    // the lit part: half a disc, and half an ellipse added or taken away
    const lit = (1 - cos(phase * TAU)) / 2,
      side = phase < 0.5 ? 1 : -1,
      k = cos(phase * TAU);
    c.beginPath();
    c.arc(0, 0, r, -PI / 2, PI / 2, side < 0);
    c.ellipse(0, 0, max(0.001, abs(k) * r), r, 0, PI / 2, -PI / 2, k > 0 === side > 0);
    c.closePath();
    if (lit > 0.01) {
      c.fillStyle = '#fbf3dc';
      c.fill();
      c.clip();
      for (const [u, v, s, q] of [
        [-0.34, -0.3, 0.3, 0.1],
        [0.16, -0.42, 0.2, 0.1],
        [0.3, 0.02, 0.27, 0.08],
        [-0.2, 0.3, 0.2, 0.09],
        [0.3, 0.52, 0.13, 0.1],
        [-0.58, 0.1, 0.12, 0.09],
        [-0.02, -0.04, 0.12, 0.07]
      ])
        P.circ(c, u * r, v * r, s * r, `rgba(120,116,150,${q * 1.7})`);
      P.circ(c, 0.12 * r, 0.7 * r, 0.05 * r, '#fffdf2');
    }
    c.restore();
  }

  /* ---------- the town ---------- */

  function building(c, x, w, t, kind, col, snow, seed, light) {
    P.rect(c, x, -t, w, t + 6, col);
    const y = -t;
    if (kind === 0) {
      P.poly(c, [x - 4, y, x + w / 2, y - w * 0.42, x + w + 4, y], col);
      P.path(c, [x - 4, y - 1, x + w / 2, y - w * 0.42 - 1, x + w + 4, y - 1], 5, snow);
    } else if (kind === 1) {
      P.poly(c, [x - 2, y, x + 9, y - 30, x + w - 9, y - 30, x + w + 2, y], col);
      P.seg(c, x + 8, y - 31, x + w - 8, y - 31, 5, snow);
    } else if (kind === 2) {
      P.rect(c, x - 3, y - 4, w + 6, 6, col);
      P.seg(c, x - 1, y - 5, x + w + 1, y - 5, 5, snow);
      P.rect(c, x + w * 0.62, y - 26, 12, 24, col);
      P.seg(c, x + w * 0.62, y - 26, x + w * 0.62 + 12, y - 26, 4, snow);
    } else if (kind === 3) {
      // a church, a bit fat
      const m = x + w / 2;
      P.rect(c, m - 13, y - 74, 26, 80, col);
      P.poly(c, [m - 17, y - 72, m, y - 150, m + 17, y - 72], col);
      P.path(c, [m - 15, y - 78, m, y - 148], 3.4, snow);
      P.seg(c, m, y - 150, m, y - 166, 2, col);
      P.seg(c, m - 5, y - 160, m + 5, y - 160, 2, col);
      P.poly(c, [x - 4, y, x + w / 2, y - 26, x + w + 4, y], col);
      P.path(c, [x - 4, y - 1, m - 14, y - 22], 4, snow);
      P.path(c, [x + w + 4, y - 1, m + 14, y - 22], 4, snow);
      if (light > 0) P.circ(c, m, y - 58, 6.4, `rgba(255,220,150,${light})`);
    } else {
      // a gasometer
      for (let i = 0; i <= 5; i++) P.seg(c, x + (w * i) / 5, y - 40, x + (w * i) / 5, y, 1.6, col);
      P.seg(c, x, y - 40, x + w, y - 40, 2.4, col);
      P.seg(c, x, y - 20, x + w, y - 20, 1.2, col);
      P.seg(c, x + 1, y - 42, x + w - 1, y - 42, 2.4, snow);
      P.seg(c, x + 1, y - 1, x + w - 1, y - 1, 5, snow);
    }
    // somebody else who cannot sleep
    if (light > 0)
      for (let i = 0; i < 3; i++)
        if (h(seed, i, 7) < 0.3) {
          const u = x + 8 + h(seed, i, 8) * (w - 24),
            v = y + 16 + floor(h(seed, i, 9) * (t / 30)) * 24;
          P.rect(c, u, v, 8, 11, `rgba(255,206,122,${light * 0.9})`);
        }
  }
  function town(c, x0, x1, d) {
    const light = clamp(1 - d * 2.6, 0, 1),
      far = css(FAR(d)),
      near = css(NEAR(d)),
      snow = css(ROOFSNOW(d)),
      snow2 = css(mix(ROOFSNOW(d), FAR(d), 0.45));
    const from = floor(x0 / 104) - 1,
      to = Math.ceil(x1 / 104) + 1;
    for (let i = from; i <= to; i++) {
      const w = 70 + 60 * h(i, 1, 20),
        t = 250 + 150 * h(i, 2, 20),
        k = i === -2 ? 3 : i === 15 ? 4 : floor(h(i, 3, 20) * 3);
      building(c, i * 104 + 20 * h(i, 4, 20), w, t, k, far, snow2, i + 500, light * 0.7);
    }
    for (let i = from; i <= to; i++) {
      const w = 80 + 50 * h(i, 1, 21),
        t = 130 + 120 * h(i, 2, 21);
      building(c, i * 104 + 40 * h(i, 4, 21) - 30, w, t, floor(h(i, 3, 21) * 3), near, snow, i + 900, light);
    }
  }

  /* ---------- the picture ---------- */

  class Sky {
    constructor() {
      this.pic = document.createElement('canvas');
      this.at = -1;
      this.stars = [];
    }
    // The view at rest: `rest` is the camera that shows the whole house.
    resize(vw, vh, px, rest, L) {
      this.vw = vw;
      this.vh = vh;
      this.px = px;
      this.rest = rest;
      this.L = L;
      this.pic.width = Math.ceil(vw * px);
      this.pic.height = Math.ceil(vh * px);
      this.at = -1;
      const n = Math.round((vw * vh) / 5200);
      this.stars = [];
      for (let i = 0; i < n; i++) {
        const y = Math.pow(h(i, 2, 31), 1.35);
        this.stars.push([
          h(i, 1, 31) * vw,
          y * vh * 0.8,
          0.45 + 1.05 * Math.pow(h(i, 3, 31), 4),
          h(i, 4, 31) * 40,
          (1 - y) * (0.45 + 0.55 * h(i, 5, 31))
        ]);
      }
      const roomy = vw > vh,
        top = rest.sy(-118);
      this.moonR = clamp(min(vw, vh) * 0.043, 17, 40);
      this.moon = roomy
        ? [max(this.moonR * 2.2, rest.sx(-60) * 0.52), max(this.moonR * 2.6, vh * 0.17)]
        : [vw * 0.83, max(this.moonR * 2.4, top * 0.46)];
    }
    paint(d) {
      const { vw, vh, px, rest, L } = this,
        c = this.pic.getContext('2d');
      this.at = d;
      c.setTransform(px, 0, 0, px, 0, 0);
      const hor = rest.sy(L.GY),
        g = c.createLinearGradient(0, 0, 0, hor);
      [0, 0.42, 0.78, 1].forEach((q, i) => g.addColorStop(q, css(SKY[i](d))));
      c.fillStyle = g;
      c.fillRect(0, 0, vw, vh);
      const sa = clamp(1 - d * 2.4, 0, 1);
      if (sa > 0)
        for (const [x, y, r, k, a] of this.stars) {
          c.globalAlpha = a * sa * 0.75;
          c.fillStyle = k > 30 ? '#ffe9c4' : '#dfe8ff';
          c.fillRect(x - r / 2, y - r / 2, r, r);
        }
      c.globalAlpha = 1;
      // long thin clouds, cut with the same scissors as everything else
      const cl = CLOUD(d),
        ca = lerp(0.34, 0.7, ease(d * 1.6));
      for (let i = 0; i < 9; i++) {
        const y = hor * (0.1 + 0.62 * h(i, 1, 44)),
          w = vw * (0.12 + 0.2 * h(i, 2, 44)),
          x = vw * (h(i, 3, 44) * 1.2 - 0.1),
          t = 3 + 7 * h(i, 4, 44);
        P.blob(
          c,
          [
            x - w / 2,
            y,
            x - w * 0.22,
            y - t,
            x,
            y - t * 0.5,
            x + w * 0.2,
            y - t * 1.4,
            x + w / 2,
            y,
            x + w * 0.15,
            y + t * 0.36,
            x - w * 0.2,
            y + t * 0.3
          ],
          css(cl, ca * (0.4 + 0.6 * h(i, 5, 44)))
        );
      }
      c.save();
      c.translate(rest.sx(0), hor + 2);
      c.scale(rest.z, rest.z);
      town(c, rest.wx(0), rest.wx(vw), d);
      c.restore();
      // mist along the ground
      const m = c.createLinearGradient(0, hor - 170 * rest.z, 0, hor);
      m.addColorStop(0, css(SKY[3](d), 0));
      m.addColorStop(1, css(SKY[3](d), 0.55));
      c.fillStyle = m;
      c.fillRect(0, hor - 170 * rest.z, vw, 170 * rest.z);
    }
    draw(c, cam, d, t, sparkle) {
      const { vw, vh, rest } = this;
      if (abs(d - this.at) > 0.004 || (d !== this.at && (d === 0 || d === 1))) this.paint(d);
      // the town is far away, so it moves less than the house does
      const k = Math.pow(cam.z / rest.z, 0.3),
        ox = (cam.x - rest.x) * rest.z * 0.22 * k,
        oy = (cam.y - rest.y) * rest.z * 0.22 * k;
      const lim = (o, s) => clamp(o, -(s * k - s) / 2, (s * k - s) / 2);
      c.save();
      c.translate(vw / 2 - lim(ox, vw), vh / 2 - lim(oy, vh));
      c.scale(k, k);
      c.translate(-vw / 2, -vh / 2);
      c.drawImage(this.pic, 0, 0, vw, vh);
      const sa = clamp(1 - d * 2.4, 0, 1);
      if (sa > 0) {
        c.fillStyle = '#f4f7ff';
        for (let i = 0; i < this.stars.length; i += 6) {
          const [x, y, r, q, a] = this.stars[i],
            tw = 0.5 + 0.5 * sin(t * (0.7 + (q % 7) * 0.22) + q);
          const z = r * (0.8 + 0.7 * tw + (sparkle || 0) * (i % 12 ? 0 : 1.4));
          c.globalAlpha = sa * a * (0.25 + 0.75 * tw);
          c.fillRect(x - z / 2, y - z / 2, z, z);
          if (sparkle > 0.2 && i % 12 === 0) {
            c.globalAlpha = sa * a * sparkle * 0.8;
            c.fillRect(x - z * 1.8, y - 0.3, z * 3.6, 0.6);
            c.fillRect(x - 0.3, y - z * 1.8, 0.6, z * 3.6);
          }
        }
        c.globalAlpha = 1;
      }
      drawMoon(c, this.moon[0], this.moon[1] + d * 30, this.moonR, this.phase === undefined ? 0.45 : this.phase, clamp(1 - d * 0.9, 0.12, 1));
      c.restore();
    }
    overMoon(x, y) {
      return Math.hypot(x - this.moon[0], y - this.moon[1]) < this.moonR * 1.3;
    }
  }
  QH.Sky = Sky;

  /* ---------- falling ---------- */

  class Snow {
    constructor(n) {
      this.f = [];
      for (let i = 0; i < n; i++)
        this.f.push({
          x: h(i, 1, 71),
          y: h(i, 2, 71),
          z: 0.45 + 0.55 * Math.pow(h(i, 3, 71), 1.6),
          k: h(i, 4, 71) * TAU,
          s: 0.6 + 0.8 * h(i, 5, 71)
        });
    }
    // Flakes take the colour of whatever light they are falling past.
    draw(c, view, cam, t, light, amount) {
      const { vw, vh, rest } = view,
        k = Math.pow(cam.z / rest.z, 0.75),
        n = floor(this.f.length * amount),
        wind = 7 * sin(t * 0.11) + 4 * sin(t * 0.37);
      const pw = vw * 1.1,
        ph = vh * 1.08;
      for (let i = 0; i < n; i++) {
        const f = this.f[i],
          fall = (18 + 34 * f.z) * k;
        let x = f.x * pw + (t * wind * 0.12 + sin(t * f.s + f.k) * 9 * f.z) - (cam.x - rest.x) * cam.z * f.z * 0.5,
          y = f.y * ph + t * fall - (cam.y - rest.y) * cam.z * f.z * 0.5;
        x = (((x % pw) + pw) % pw) - vw * 0.05;
        y = (((y % ph) + ph) % ph) - vh * 0.04;
        const r = (0.7 + 1.35 * f.z) * k * min(1.25, max(0.8, rest.z * 1.15));
        const [lr, lg, lb] = light(cam.wx(x), cam.wy(y));
        c.globalAlpha = 0.35 + 0.6 * f.z;
        c.fillStyle = `rgb(${min(255, 96 + lr * 170) | 0},${min(255, 108 + lg * 160) | 0},${min(255, 140 + lb * 130) | 0})`;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  QH.Snow = Snow;
})(typeof window !== 'undefined' ? window : globalThis);
