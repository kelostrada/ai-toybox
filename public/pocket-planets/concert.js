/* A flower pressed from a real orbit. Its outline comes from the same
   wire the child drew, including the funny corners and doubled-back bits. */
'use strict';
const Concert = (() => {
  const { tau, sin, cos, put, star, glow, disk, line } = Paint;
  const { min, max } = Math;
  function flower(wire) {
    let l = Infinity,
      r = -Infinity,
      t = Infinity,
      b = -Infinity;
    for (const p of wire.pts) {
      l = min(l, p.x);
      r = max(r, p.x);
      t = min(t, p.y);
      b = max(b, p.y);
    }
    const half = max(1, (r - l) * 0.5, (b - t) * 0.5);
    const petal = new Path2D();
    for (let i = 0; i < 96; i++) {
      const p = wire.at(i / 96);
      petal.lineTo((p.x - (l + r) * 0.5) / half, (p.y - (b + t) * 0.5) / half);
    }
    petal.closePath();
    return petal;
  }

  function firework(g, x, y, age, u, c, k) {
    if (age <= 0 || age > 1.91) return;
    const spread = u * (1 - Math.exp(-3.2 * age));
    const radius = spread * (k % 2 ? 109 : 82);
    put(g, x, y + age * age * 19 * u, 1, 0.09 * k);
    g.globalAlpha = min(1, (1.91 - age) * 0.83);
    glow(g, 0, 0, radius * 1.27, c, 0.25);
    for (let i = 0; i < 18; i++) {
      const d = radius * (i % 2 ? 0.69 : 1);
      const ink = i % 3 ? c : '#fff4ae';
      g.rotate(tau / 18);
      const tail = d * max(0.02, min(0.97, age * 0.82));
      const ray = g.createLinearGradient(0, -tail, 0, -d);
      ray.addColorStop(0, ink + '00');
      ray.addColorStop(1, ink);
      line(g, [0, -tail, 0, -d], ray, 1.9 * u);
      disk(g, 0, -d, 2.1 * u, ink);
      star(g, 0, -d, (i % 3 ? 6 : 11) * u, '#fff7cd', age * 2.7);
      if (age > 0.38) disk(g, 0, -d * 0.68, u * 1.6, ink);
    }
    g.restore();
  }

  function sky(g, worlds, age, w, h, u) {
    if (age <= 0 || age > 10 || !worlds.length) return;
    const color = (p) => Worlds.palettes[p.k][4];
    // At every turn of the mechanism, a different world takes the lead.
    const round = Math.min(3, Math.floor(age / 2));
    const leader = worlds[round % worlds.length];
    const f = age - 2 * round;
    const fade = min(1, f * 3, Math.max(0, 2 - f) * 2.5);
    if (fade > 0) {
      put(g, w * 0.5, h * 0.515, 1, age * 0.38);
      g.globalCompositeOperation = 'lighter';
      glow(g, 0, 0, 290 * u, color(leader), 0.22 * fade);
      const r = u * (112 + 31 * f);
      const shape = leader.flower;
      const count = 5 + (leader.k % 4);
      for (let j = 0; j < count; j++) {
        g.rotate(tau / count);
        put(g, 0, -r, r * 0.68, 0.18 * sin(f * 2), r);
        g.globalAlpha = 0.17 * fade;
        g.strokeStyle = color(leader);
        g.lineWidth = 0.043;
        g.stroke(shape);
        g.globalAlpha = 0.41 * fade;
        g.strokeStyle = '#ffcb71';
        g.lineWidth = 0.009;
        g.stroke(shape);
        g.restore();
        star(g, 0, -r * 1.88, 16 * u * fade, '#fff2ad', f * 2);
      }
      g.restore();
    }
    for (const p of worlds) {
      if (!p.solo) continue;
      const a = age - p.solo.at;
      if (a < 0 || a > 0.62) continue;
      const { x, y } = p.solo,
        cx = w * 0.5,
        cy = h * 0.515,
        q = Math.min(1, a * 3.1);
      put(g, cx, cy, 1);
      g.globalAlpha = 1 - a / 0.62;
      const lx = (x - cx) * q,
        ly = (y - cy) * q;
      const trail = g.createLinearGradient(0, 0, lx, ly);
      trail.addColorStop(0, color(p) + '00');
      trail.addColorStop(1, color(p));
      line(g, [0, 0, lx, ly], trail, u * 4);
      star(g, lx, ly, 16 * u, '#fff8b6', a * 6);
      g.restore();
    }
    const corners = [
      [0.14, 0.32],
      [0.84, 0.23],
      [0.81, 0.68],
      [0.19, 0.67],
      [0.29, 0.21],
      [0.72, 0.26],
      [0.12, 0.51],
      [0.86, 0.52],
      [0.35, 0.72],
      [0.64, 0.72],
      [0.5, 0.24]
    ];
    for (let j = 0; j < corners.length; j++) {
      const when = j < 4 ? 1.13 + j * 1.39 : 6 + (j - 4) * 0.33;
      const [x, y] = corners[j];
      firework(g, x * w, y * h, age - when, u, color(worlds[j % worlds.length]), j);
    }
  }
  return { sky, flower };
})();
