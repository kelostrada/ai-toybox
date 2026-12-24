/* chalk.js — black, white and red chalk on toned paper, for 2-D canvas.
 *
 * Everything drawn here goes through one paper-tooth texture that stays put
 * on the page: a mark is only as solid as the pressure that made it, so soft
 * lines break up over the grain the way real chalk does. The WebGL bell uses
 * the same tooth, which is what makes the two look like one drawing.
 */
(function (root) {
  'use strict';
  const SIZE = 256;
  const C = {
    ink: [16, 34, 31], chalk: [250, 248, 238], red: [178, 52, 38], gold: [244, 206, 128],
    blue: [38, 66, 128], deep: [9, 26, 32],
  };

  // deterministic randomness, so the drawing is the same drawing every time
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  let toothData = null, dprNow = 1;
  function tooth(dpr) { // tileable noise, flattened to a uniform histogram
    const n = SIZE, r = rng(20261221), a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = r();
    const blur = (src, rad) => {
      let s = src;
      for (let pass = 0; pass < 2; pass++) {
        const h = new Float32Array(n * n), v = new Float32Array(n * n), w = 2 * rad + 1;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0; for (let k = -rad; k <= rad; k++) t += s[y * n + ((x + k + n) % n)]; h[y * n + x] = t / w; }
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let t = 0; for (let k = -rad; k <= rad; k++) t += h[((y + k + n) % n) * n + x]; v[y * n + x] = t / w; }
        s = v;
      }
      return s;
    };
    const norm = (s) => { let m = 0, q = 0; for (const v of s) m += v; m /= s.length; for (const v of s) q += (v - m) * (v - m); q = Math.sqrt(q / s.length); return s.map((v) => (v - m) / q); };
    const f1 = norm(blur(a, dpr > 1.4 ? 1 : 0) === a ? a : blur(a, 1));
    const b = new Float32Array(n * n); for (let i = 0; i < b.length; i++) b[i] = r();
    const f2 = norm(blur(b, dpr > 1.4 ? 4 : 2));
    const mix = new Float32Array(n * n);
    for (let i = 0; i < mix.length; i++) mix[i] = f1[i] + 0.55 * f2[i];
    const idx = Array.from(mix.keys()).sort((p, q) => mix[p] - mix[q]);
    const out = new Uint8Array(n * n);
    idx.forEach((p, k) => { out[p] = Math.round(255 * k / (idx.length - 1)); });
    return out;
  }

  const cache = new Map();
  function init(dpr) {
    if (toothData && dpr === dprNow) return;
    dprNow = dpr; toothData = tooth(dpr); cache.clear();
  }

  const scratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  /* a CanvasPattern of the given colour, pressed with the given weight (0..1) */
  function pat(ctx, color, press) {
    const p = Math.round(Math.max(0, Math.min(1, press)) * 16) / 16;
    const key = (Array.isArray(color) ? color.join() : color) + '|' + p;
    let t = cache.get(key);
    if (!t) {
      const c = Array.isArray(color) ? color : C[color];
      const cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
      const x = cv.getContext('2d'), im = x.createImageData(SIZE, SIZE), k = 0.2, lv = -k + p * (1 + 2 * k);
      for (let i = 0; i < SIZE * SIZE; i++) {
        const g = toothData[i] / 255; let a = (lv - g + k) / (2 * k); a = a < 0 ? 0 : a > 1 ? 1 : a; a = a * a * (3 - 2 * a);
        im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = a * 255;
      }
      x.putImageData(im, 0, 0);
      t = ctx.createPattern(cv, 'repeat');
      t.setTransform(new DOMMatrix().scale(1 / dprNow));
      cache.set(key, t);
    }
    return t;
  }

  /* stroke the current path like a stick of chalk: a hard core in a soft edge */
  function stroke(ctx, color, w, press, path) {
    const p = press == null ? 0.8 : press;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = pat(ctx, color, p * 0.62); ctx.lineWidth = w * 1.7;
    path ? ctx.stroke(path) : ctx.stroke();
    ctx.strokeStyle = pat(ctx, color, Math.min(1, p * 1.12)); ctx.lineWidth = w * 0.85;
    path ? ctx.stroke(path) : ctx.stroke();
  }
  function fill(ctx, color, press, path) { ctx.fillStyle = pat(ctx, color, press); path ? ctx.fill(path) : ctx.fill(); }

  /* a ruled line with a slightly human hand */
  function line(ctx, x0, y0, x1, y1, color, w, press, seed) {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / 46)), r = rng(((seed || 1) * 7919 + Math.round(x0 * 3 + y0 * 5)) | 1);
    const nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1), A = Math.min(0.9, L / 260);
    ctx.beginPath(); ctx.moveTo(x0, y0);
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
      const t = i / n, o = i === n ? 0 : (r() - 0.5) * 2 * A;
      const x = x0 + (x1 - x0) * t + nx * o, y = y0 + (y1 - y0) * t + ny * o;
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y;
    }
    ctx.lineTo(x1, y1);
    stroke(ctx, color, w, press);
  }

  /* parallel strokes across a clip path */
  function hatch(ctx, clip, box, angle, gap, color, w, press, seed) {
    const [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
    const c = Math.cos(angle), s = Math.sin(angle), r = rng(seed || 5);
    ctx.save(); ctx.clip(clip); ctx.beginPath();
    for (let d = -R; d <= R; d += gap) {
      const j = (r() - 0.5) * gap * 0.35, a = -R * (0.94 + r() * 0.1), b = R * (0.94 + r() * 0.1);
      ctx.moveTo(cx + a * c - (d + j) * s, cy + a * s + (d + j) * c);
      ctx.lineTo(cx + b * c - (d + j) * s, cy + b * s + (d + j) * c);
    }
    ctx.lineCap = 'round'; ctx.strokeStyle = pat(ctx, color, press); ctx.lineWidth = w; ctx.stroke(); ctx.restore();
  }

  /* toned paper: a tile of rag fibres, returned as a data URL for CSS */
  function paper(size, dark) {
    const cv = document.createElement('canvas'), d = 2; cv.width = cv.height = size * d;
    const x = cv.getContext('2d'); x.scale(d, d); const r = rng(77);
    const n = Math.round(size * size / 150);
    for (let i = 0; i < n; i++) {
      const px = r() * size, py = r() * size, a = r() * 6.283, l = 1.5 + Math.pow(r(), 2.2) * 13, b = (r() - 0.5) * l * 0.7, light = r();
      x.lineWidth = 0.3 + r() * 0.5; x.lineCap = 'round';
      const o = dark ? 0.04 + r() * 0.06 : 0.05 + r() * 0.10;
      x.strokeStyle = light < 0.46 ? `rgba(240,250,244,${o})` : light < 0.9 ? `rgba(18,56,52,${o * 0.85})` : `rgba(150,92,48,${o})`;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const X = px + ox * size, Y = py + oy * size; if (X < -20 || Y < -20 || X > size + 20 || Y > size + 20) continue;
        x.beginPath(); x.moveTo(X, Y);
        x.quadraticCurveTo(X + Math.cos(a) * l / 2 - Math.sin(a) * b, Y + Math.sin(a) * l / 2 + Math.cos(a) * b, X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke();
      }
    }
    return cv.toDataURL('image/png');
  }

  root.Chalk = { init, pat, stroke, fill, line, hatch, paper, rng, C, SIZE, tooth: () => toothData };
})(typeof window !== 'undefined' ? window : globalThis);
