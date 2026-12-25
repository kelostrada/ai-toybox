/* A pin goes round the wire at constant speed, even when the finger that
   drew the wire stopped to think. Coordinates are fractions of the glass. */
'use strict';
const Tracks = (() => {
  const turn = Math.PI * 2,
    { sin, cos } = Math;
  const wrap = (t) => t - Math.floor(t);

  function oval(cx, cy, rx, ry, rise, start = 0, direction = 1) {
    return Array.from({ length: 120 }, (_, i) => {
      const a = start + (direction * turn * i) / 120;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a) + rise * Math.cos(a)];
    });
  }

  // Put the planet at the exact tap. The opposite shore is on the other
  // side of the glass, so even taps in the corner make generous loops.
  function through(x, y, i) {
    const s = i % 2 ? -1 : 1;
    const dx = x - 0.5,
      dy = y - 0.51;
    const f = Math.max(0.02, Math.hypot(dx, dy));
    const r = Math.min(0.38, f * 0.46 + 0.15);
    const a = f > 0.05 ? Math.atan2(dy, dx) : i * 2.4;
    const ux = r * Math.cos(a),
      uy = r * Math.sin(a);
    const cx = x - ux,
      cy = y - uy;
    const ratio = 0.52 + 0.08 * (i % 3);
    const vx = -uy * s * ratio,
      vy = ux * s * ratio;
    // Bend back at the rim, preserving the width even for a corner tap.
    const tuck = (c, x) => {
      const lo = Math.min(0.12, c),
        hi = Math.max(0.88, c);
      return x < lo
        ? Math.max(c < 0.09 ? c : 0.09, lo + 0.03 * Math.tanh((x - lo) / 0.03))
        : x > hi
          ? Math.min(c > 0.91 ? c : 0.91, hi + 0.03 * Math.tanh((x - hi) / 0.03))
          : x;
    };
    return Array.from({ length: 120 }, (_, j) => {
      const b = (turn * j) / 120;
      return [
        tuck(x, cx + ux * Math.cos(b) + vx * Math.sin(b)),
        tuck(y, cy + uy * Math.cos(b) + vy * Math.sin(b))
      ];
    });
  }

  function petal(k) {
    return Array.from({ length: 180 }, (_, i) => {
      const a = (i / 180) * turn,
        r = 0.83 + 0.17 * cos(5 * a);
      if (k === 1) return [0.5 + 0.36 * cos(a), 0.52 + 0.208 * sin(2 * a)];
      if (k === 2) return [0.5 + 0.342 * r * cos(a), 0.52 + 0.31 * r * sin(a)];
      if (k === 3)
        return [
          0.5 + 0.31 * sin(a) ** 3,
          0.495 - 0.017 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))
        ];
      return [
        0.5 + 0.302 * cos(a) + 0.045 * sin(3 * a),
        0.515 + 0.223 * sin(a) - 0.041 * cos(4 * a) + 0.055 * cos(a)
      ];
    });
  }
  function wire(points, w, h) {
    const pts = points.map(([x, y]) => ({ x: x * w, y: y * h, d: 0 }));
    pts.push({ ...pts[0] });
    let length = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i],
        q = pts[i - 1];
      p.d = length += Math.hypot(p.x - q.x, p.y - q.y);
    }
    function at(t) {
      let l = 0,
        r = pts.length - 1;
      const d = wrap(t) * length;
      while (r - l > 1) {
        const mid = (l + r) >> 1;
        if (pts[mid].d > d) r = mid;
        else l = mid;
      }
      const a = pts[l],
        b = pts[r],
        u = (d - a.d) / (b.d - a.d || 1);
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    }
    return { pts, length, at };
  }

  // An open scribble returns by a different road, tangent at both ends.
  // Leave the entire original gesture alone, including all its little kinks.
  function close(points, w, h) {
    const last = points.length - 1,
      a = points[last],
      b = points[0];
    const d = Math.hypot((a[0] - b[0]) * w, (a[1] - b[1]) * h);
    if (d < 12) return points;
    const tangent = (p, q) => {
      const x = (p[0] - q[0]) * w,
        y = (p[1] - q[1]) * h;
      const k = Math.min(d * 0.42, Math.min(w, h) * 0.21) / (Math.hypot(x, y) || 1);
      return [(k * x) / w, (k * y) / h];
    };
    const j = Math.min(4, last);
    const va = tangent(a, points[last - j]),
      vb = tangent(b, points[j]);
    const bow = Math.min(1, d / Math.min(w, h)) * 0.26;
    const sign = (a[1] - b[1]) * (1 - a[0] - b[0]) + (b[0] - a[0]) * (1 - a[1] - b[1]) > 0 ? 1 : -1;
    const side = [(a[1] - b[1]) * sign * bow, (b[0] - a[0]) * sign * bow];
    const extra = [];
    for (let i = 1; i < 36; i++) {
      const t = i / 36,
        u = 1 - t;
      extra.push(
        a.map((p, k) =>
          Math.min(
            0.97,
            Math.max(
              0.03,
              u * u * u * p + 3 * u * t * (u * (p + va[k]) + t * (b[k] + vb[k]) + side[k]) + t * t * t * b[k]
            )
          )
        )
      );
    }
    return points.concat(extra);
  }

  function crossings(a, b, gap) {
    const found = [];
    for (let i = 1; i < a.pts.length; i++) {
      const p = a.pts[i - 1],
        q = a.pts[i];
      const dx = q.x - p.x,
        dy = q.y - p.y;
      for (let j = 1; j < b.pts.length; j++) {
        const r = b.pts[j - 1],
          s = b.pts[j];
        if (
          Math.max(p.x, q.x) < Math.min(r.x, s.x) ||
          Math.min(p.x, q.x) > Math.max(r.x, s.x) ||
          Math.max(p.y, q.y) < Math.min(r.y, s.y) ||
          Math.min(p.y, q.y) > Math.max(r.y, s.y)
        )
          continue;
        const ex = s.x - r.x,
          ey = s.y - r.y;
        const det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-8) continue;
        const u = ((r.x - p.x) * ey - (r.y - p.y) * ex) / det;
        const v = ((r.x - p.x) * dy - (r.y - p.y) * dx) / det;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        const x = p.x + u * dx,
          y = p.y + u * dy;
        if (found.some((k) => Math.hypot(x - k.x, y - k.y) < gap)) continue;
        found.push({ x, y, ta: (p.d + u * (q.d - p.d)) / a.length, tb: (r.d + v * (s.d - r.d)) / b.length });
        if (found.length === 10) return found;
      }
    }
    return found;
  }
  // Sample an equal share of time and distance. A lingering finger brings
  // the pins closer. A swift flourish spreads them out. Fill in the journey
  // home at the average speed of the hand.
  function pins(wire, times, count, h, kind) {
    const { pts, length, at } = wire;
    const end = times.length - 1,
      span = times[end] - times[0];
    const hand = end > 0 && span > 80 && pts[end].d > 0;
    const ticks = pts.map((p, i) => {
      const fraction = p.d / length;
      return hand && i <= end
        ? 0.48 * fraction + 0.52 * ((times[i] - times[0]) / span) * (pts[end].d / length)
        : fraction;
    });
    let cursor = 1;
    return Array.from({ length: count }, (_, i) => {
      const target = i / count;
      while (cursor < ticks.length - 1 && ticks[cursor] < target) cursor++;
      const a = pts[cursor - 1],
        b = pts[cursor];
      const u = (target - ticks[cursor - 1]) / (ticks[cursor] - ticks[cursor - 1] || 1);
      const phase = (a.d + (b.d - a.d) * u) / length;
      const { x, y } = at(phase);
      return { phase, x, y, key: 1 + (kind % 3) + Math.round((1 - y / h) * 7) };
    });
  }
  return { oval, through, petal, wire, close, crossings, wrap, pins };
})();
if (typeof module !== 'undefined') module.exports = Tracks;
