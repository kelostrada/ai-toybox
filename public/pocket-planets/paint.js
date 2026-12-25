/* The engraver's tools. Each piece of the case has its own local coordinates. */
'use strict';
const Paint = (() => {
  const tau = Math.PI * 2,
    { cos, sin } = Math;
  const seed = (n) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const gold = ['#6c361c', '#d48838', '#ffe597', '#fff6c1', '#e49d48', '#9c5329', '#ffc969'];
  const ink = '#22132c';
  const colors = (g, list) => {
    list.forEach((v, i) => g.addColorStop(i / (list.length - 1), v));
    return g;
  };
  const linear = (g, x, y, X, Y, list) => colors(g.createLinearGradient(x, y, X, Y), list);
  const radial = (g, x, y, r, list) => colors(g.createRadialGradient(x, y, 0, x, y, r), list);
  function paint(g, c, l, w = 1, p) {
    if (c) {
      g.fillStyle = c;
      p ? g.fill(p) : g.fill();
    }
    if (l) {
      g.strokeStyle = l;
      g.lineWidth = w;
      p ? g.stroke(p) : g.stroke();
    }
  }
  function disk(g, x, y, r, c, l, w) {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    paint(g, c, l, w);
  }
  function oval(g, x, y, a, b, c, l, w, rotation = 0) {
    g.beginPath();
    g.ellipse(x, y, a, b, rotation, 0, tau);
    paint(g, c, l, w);
  }
  function line(g, coords, l, w = 1) {
    g.beginPath();
    g.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
    paint(g, null, l, w);
  }
  const shapes = new Map();
  function path(g, d, c, l, w) {
    if (!shapes.has(d)) shapes.set(d, new Path2D(d));
    paint(g, c, l, w, shapes.get(d));
  }
  function put(g, x, y, r = 1, angle = 0, sy = r) {
    g.save();
    g.translate(x, y);
    if (angle) g.rotate(angle);
    g.scale(r, sy);
  }
  function glow(g, x, y, r, c, a = 1) {
    const before = g.globalAlpha;
    g.globalAlpha *= a;
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, c);
    light.addColorStop(1, c + '00');
    g.fillStyle = light;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.globalAlpha = before;
  }
  function star(g, x, y, r, c, angle = 0) {
    put(g, x, y, r, angle);
    path(g, 'M0 -1 Q.09 -.13 .75 0 Q.09 .12 0 1 Q-.1 .12 -.75 0 Q-.09 -.12 0 -1', c);
    g.restore();
  }
  function bead(g, x, y, r, gem = '#2ad4cb') {
    disk(g, x, y, r * 1.14, '#5c3224');
    disk(g, x, y, r, linear(g, x, y - r, x, y + r, gold));
    disk(g, x, y, r * 0.72, radial(g, x - r * 0.28, y - r * 0.36, r * 1.29, ['#fffbd9', gem, '#191022']));
    disk(g, x - r * 0.28, y - r * 0.38, r * 0.15, '#fffed9');
  }
  return { tau, cos, sin, seed, gold, ink, linear, radial, paint, disk, oval, line, path, put, glow, star, bead };
})();
