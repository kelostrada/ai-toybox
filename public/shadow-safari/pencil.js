/* A little path vocabulary, shared by the paper puppets and the fort. */
'use strict';
window.Fort = (() => {
  const { PI, sin, cos, exp, hypot, min, max, abs, atan2 } = Math,
    TAU = 2 * PI;
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  const bounce = (t, speed = 16, decay = 4) => (t < 0 ? 0 : sin(speed * t) * exp(-t * decay));
  function seed(n) {
    return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
  }
  function paper(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    return canvas.getContext('2d');
  }
  function pen(c) {
    c.lineJoin = c.lineCap = 'round';
    function paint(d, fill, stroke, weight = 1) {
      if (fill) {
        c.fillStyle = fill;
        c.fill(d);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = weight;
        c.stroke(d);
      }
    }
    function path(d, ...p) {
      paint(typeof d === 'string' ? new Path2D(d) : d, ...p);
    }
    function line(d, stroke, weight) {
      path(d, null, stroke, weight);
    }
    function oval(x, y, w, h, fill, angle = 0, stroke, weight) {
      const d = new Path2D();
      d.ellipse(x, y, max(0.01, w), max(0.01, h), angle, 0, TAU);
      paint(d, fill, stroke, weight);
    }
    function box(x, y, w, h, r, ...p) {
      const d = new Path2D();
      d.roundRect(x, y, w, h, r);
      paint(d, ...p);
    }
    function star(x, y, r, fill, n = 5, angle = 0, indent = 0.5, stroke, weight) {
      const d = new Path2D();
      for (let i = 0; i < n * 2; ++i) {
        const a = (i * PI) / n + angle,
          s = i % 2 ? r * indent : r;
        d.lineTo(x + s * sin(a), y - s * cos(a));
      }
      d.closePath();
      paint(d, fill, stroke, weight);
    }
    function place(x, y, a = 0, w = 1, h = w) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(w, h);
    }
    function stops(g, colors) {
      colors.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(...s) : g.addColorStop(i / (colors.length - 1), s)));
      return g;
    }
    const ramp = (x, y, X, Y, ...colors) => stops(c.createLinearGradient(x, y, X, Y), colors);
    const radial = (x, y, r, ...colors) => stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
    function glow(x, y, w, h, ...colors) {
      place(x, y, 0, w, h);
      c.fillStyle = radial(0, 0, 1, ...colors);
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    return { c, path, line, oval, box, star, place, end: () => c.restore(), ramp, radial, glow };
  }
  return { PI, TAU, sin, cos, exp, hypot, min, max, abs, atan2, clamp, mix, smooth, bounce, seed, paper, pen };
})();
