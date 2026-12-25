/* Quiet Hours: small change.

   Tiny things that are easier to draw than to photograph: frost, sparkles, notes,
   the dent a finger leaves in the snow. Painted once onto one sheet, in white,
   and coloured when they are used. */
(function (root) {
  'use strict';
  const QH = root.QH,
    h = QH.hash,
    TAU = Math.PI * 2;
  const { sin, cos, PI, min, abs } = Math;
  const S = 1024;

  // name: [x, y, w, h] on the sheet, and how to draw it into a box of that size
  const AT = {};
  const draw = {};
  const add = (name, x, y, w, hh, fn) => {
    AT[name] = [x, y, w, hh];
    draw[name] = fn;
  };

  function fern(c, x, y, a, l, w, k) {
    if (l < 5 || k > 3) return;
    const n = 7;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    let u = x,
      v = y,
      q = a;
    const at = [];
    for (let i = 0; i < n; i++) {
      q += (h(x | 0, i, k + 7) - 0.5) * 0.22;
      u += (cos(q) * l) / n;
      v += (sin(q) * l) / n;
      c.lineTo(u, v);
      at.push([u, v, q]);
    }
    c.stroke();
    at.forEach(([X, Y, Q], i) => {
      const m = l * 0.42 * (1 - i / (n + 1));
      fern(c, X, Y, Q - 0.85, m, w * 0.62, k + 1);
      fern(c, X, Y, Q + 0.85, m, w * 0.62, k + 1);
    });
  }
  for (const i of [0, 1])
    add('frost' + i, 2, 2 + i * 134, 640, 128, (c, w, hh) => {
      c.strokeStyle = 'rgba(255,255,255,.75)';
      c.lineCap = 'round';
      for (let j = 0; j < 9; j++) {
        const side = j % 2,
          r = h(j, i, 21),
          x = side ? w - 4 - r * r * 170 : 4 + r * r * 170;
        fern(c, x, hh + 2, -PI / 2 + (side ? -1 : 1) * (0.15 + 0.8 * h(j, i, 22)), 40 + 62 * h(j, i, 23), 2.6, 0);
      }
      const g = c.createLinearGradient(0, hh * 0.45, 0, hh);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,.5)');
      c.globalCompositeOperation = 'source-atop';
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = g;
      for (const x of [0, w]) {
        c.beginPath();
        c.ellipse(x, hh, 130, 44, 0, 0, TAU);
        c.fill();
      }
    });
  // a four-pointed twinkle
  add('spark', 650, 2, 124, 124, (c, w) => {
    const m = w / 2,
      g = c.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,255,255,.8)');
    g.addColorStop(0.3, 'rgba(255,255,255,.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - PI / 2,
        r = i % 2 ? m * 0.12 : m;
      c.lineTo(m + cos(a) * r, m + sin(a) * r);
    }
    c.fill();
    c.beginPath();
    c.arc(m, m, m * 0.3, 0, TAU);
    c.fill();
  });
  // the tail of something that flies: bright in front (on the right), thin behind
  add('tail', 780, 440, 120, 40, (c, w, hh) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, hh / 2);
    c.quadraticCurveTo(w * 0.7, hh * 0.24, w - hh * 0.3, hh * 0.2);
    c.arc(w - hh * 0.32, hh / 2, hh * 0.3, -PI / 2, PI / 2);
    c.quadraticCurveTo(w * 0.7, hh * 0.76, 0, hh / 2);
    c.fill();
  });
  // a round hollow in the snow, and its rim
  add('dent', 780, 2, 124, 124, (c, w) => {
    const m = w / 2,
      g = c.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.55, 'rgba(255,255,255,.75)');
    g.addColorStop(0.8, 'rgba(255,255,255,.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  add('rim', 650, 134, 124, 124, (c, w) => {
    const m = w / 2,
      g = c.createRadialGradient(m, m, m * 0.5, m, m, m);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,255,255,.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  add('disc', 780, 134, 124, 124, (c, w) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2 - 2, 0, TAU);
    c.fill();
  });
  // one boot
  add('boot', 910, 2, 60, 110, (c, w, hh) => {
    c.fillStyle = 'rgba(255,255,255,.92)';
    c.beginPath();
    c.ellipse(w * 0.5, hh * 0.34, w * 0.34, hh * 0.29, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(w * 0.5, hh * 0.8, w * 0.27, hh * 0.16, 0, 0, TAU);
    c.fill();
  });
  const NOTE = {
    n1(c, w) {
      c.beginPath();
      c.ellipse(w * 0.36, w * 0.76, w * 0.19, w * 0.14, -0.4, 0, TAU);
      c.fill();
      c.fillRect(w * 0.49, w * 0.16, w * 0.065, w * 0.6);
      c.beginPath();
      c.moveTo(w * 0.5, w * 0.14);
      c.quadraticCurveTo(w * 0.62, w * 0.34, w * 0.8, w * 0.42);
      c.quadraticCurveTo(w * 0.84, w * 0.56, w * 0.74, w * 0.66);
      c.quadraticCurveTo(w * 0.78, w * 0.46, w * 0.5, w * 0.38);
      c.fill();
    },
    n2(c, w) {
      for (const [x, y] of [
        [0.24, 0.78],
        [0.68, 0.7]
      ]) {
        c.beginPath();
        c.ellipse(w * x, w * y, w * 0.16, w * 0.12, -0.4, 0, TAU);
        c.fill();
        c.fillRect(w * (x + 0.1), w * (y - 0.54), w * 0.06, w * 0.54);
      }
      c.beginPath();
      c.moveTo(w * 0.34, w * 0.24);
      c.lineTo(w * 0.84, w * 0.14);
      c.lineTo(w * 0.84, w * 0.3);
      c.lineTo(w * 0.34, w * 0.4);
      c.fill();
    },
    heart(c, w) {
      c.beginPath();
      c.moveTo(w * 0.5, w * 0.88);
      c.bezierCurveTo(w * -0.1, w * 0.46, w * 0.16, w * 0.02, w * 0.5, w * 0.3);
      c.bezierCurveTo(w * 0.84, w * 0.02, w * 1.1, w * 0.46, w * 0.5, w * 0.88);
      c.fill();
    },
    zed(c, w) {
      c.lineWidth = w * 0.13;
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      c.moveTo(w * 0.24, w * 0.2);
      c.lineTo(w * 0.76, w * 0.2);
      c.lineTo(w * 0.24, w * 0.8);
      c.lineTo(w * 0.76, w * 0.8);
      c.stroke();
    },
    bang(c, w) {
      c.beginPath();
      c.moveTo(w * 0.38, w * 0.08);
      c.lineTo(w * 0.62, w * 0.08);
      c.lineTo(w * 0.55, w * 0.64);
      c.lineTo(w * 0.45, w * 0.64);
      c.fill();
      c.beginPath();
      c.arc(w * 0.5, w * 0.83, w * 0.1, 0, TAU);
      c.fill();
    },
    ask(c, w) {
      c.lineWidth = w * 0.14;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(w * 0.5, w * 0.32, w * 0.2, -PI, PI * 0.42);
      c.quadraticCurveTo(w * 0.5, w * 0.54, w * 0.5, w * 0.64);
      c.stroke();
      c.beginPath();
      c.arc(w * 0.5, w * 0.86, w * 0.09, 0, TAU);
      c.fill();
    }
  };
  Object.keys(NOTE).forEach((k, i) =>
    add(k, 2 + i * 128, 272, 120, 120, (c, w) => {
      c.fillStyle = c.strokeStyle = '#fff';
      NOTE[k](c, w);
    })
  );
  // a tongue of flame, pointing up; its foot is at the bottom of the box
  add('flame', 780, 272, 90, 150, (c, w, hh) => {
    const g = c.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, 'rgba(255,255,255,.0)');
    g.addColorStop(0.35, 'rgba(255,255,255,.7)');
    g.addColorStop(0.8, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,.7)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(w / 2, 4);
    c.bezierCurveTo(w * 0.62, hh * 0.4, w * 1.02, hh * 0.56, w * 0.9, hh * 0.82);
    c.quadraticCurveTo(w * 0.8, hh, w * 0.5, hh - 2);
    c.quadraticCurveTo(w * 0.2, hh, w * 0.1, hh * 0.82);
    c.bezierCurveTo(w * -0.02, hh * 0.56, w * 0.38, hh * 0.4, w / 2, 4);
    c.fill();
  });
  // a flower, for where the unicorn has been
  add('daisy', 880, 272, 100, 100, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(m, m);
      c.rotate((i / 9) * TAU);
      c.beginPath();
      c.ellipse(0, -m * 0.58, m * 0.17, m * 0.38, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  });
  // a flat snow star
  add('star5', 880, 380, 100, 100, (c, w) => {
    const m = w / 2;
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2,
        r = i % 2 ? m * 0.42 : m * 0.94;
      c.lineTo(m + cos(a) * r, m + sin(a) * r);
    }
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#fff';
    c.fill();
  });
  // an unevenly filled circle for the light and dark side of the moon is made in sky.js

  class Bits {
    constructor(gl) {
      const k = document.createElement('canvas');
      k.width = k.height = S;
      const c = k.getContext('2d');
      for (const n in AT) {
        const [x, y, w, hh] = AT[n];
        c.save();
        c.beginPath();
        c.rect(x, y, w, hh);
        c.clip();
        c.translate(x, y);
        draw[n](c, w, hh);
        c.restore();
      }
      this.tex = gl.texture(k);
    }
    // Stretched over a box, or round a middle when `rot` is given.
    draw(g, name, x, y, w, hh, c, a, o) {
      const [X, Y, W, H] = AT[name],
        q = o || {},
        t = this.tex,
        u0 = X / S,
        v0 = Y / S,
        u1 = (X + W) / S,
        v1 = (Y + H) / S,
        lit = q.lit || 0,
        add = q.add || 0;
      if (q.rot === undefined) return g.face(t.t, x, y, u0, v0, x + w, y, u1, v0, x + w, y + hh, u1, v1, x, y + hh, u0, v1, c[0], c[1], c[2], a, lit, add);
      const C = cos(q.rot),
        s = sin(q.rot),
        p = w / 2,
        r = hh / 2;
      g.face(
        t.t,
        x - p * C + r * s,
        y - p * s - r * C,
        u0,
        v0,
        x + p * C + r * s,
        y + p * s - r * C,
        u1,
        v0,
        x + p * C - r * s,
        y + p * s + r * C,
        u1,
        v1,
        x - p * C - r * s,
        y - p * s + r * C,
        u0,
        v1,
        c[0],
        c[1],
        c[2],
        a,
        lit,
        add
      );
    }
  }
  QH.Bits = Bits;
  void min;
  void abs;
})(typeof window !== 'undefined' ? window : globalThis);
