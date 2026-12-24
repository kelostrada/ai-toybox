/* art.js — everything in the tower that is not the bell, drawn in chalk. */
(function (root) {
  'use strict';
  const K = root.Chalk, TAU = Math.PI * 2;

  /* The sally: a helix of red, white and blue wool. Drawn once, fibre by fibre. */
  const sallies = new Map();
  function sallySprite(h, dpr, tint) {
    const key = Math.round(h) + '|' + dpr + '|' + (tint || 0); let c = sallies.get(key); if (c) return c;
    const w = h * 0.56; c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * 1.12 * dpr); c.w = w; c.h = h * 1.12;
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(w / 2, h * 0.04); x.lineCap = 'round';
    const r = K.rng(31 + (tint || 0)), cols = [K.C.red, K.C.chalk, K.C.blue], N = Math.round(h * 26);
    const L = []; for (let i = 0; i < N; i++) { const y = r(), a = r() * TAU; L.push([y, a, r(), r()]); }
    L.sort((p, q) => Math.cos(p[1]) - Math.cos(q[1])); // back fibres first
    for (const [y, a, u, v] of L) {
      const taper = Math.min(1, Math.pow(y / 0.09, 0.6)) * Math.min(1, Math.pow((1 - y) / 0.10, 0.6));
      const R = h * 0.155 * (0.72 + 0.28 * taper) * (0.80 + 0.32 * u), k = ((y * 4.4 + a / TAU) * 3 % 3 + 3) % 3 | 0, c0 = cols[k], front = Math.cos(a);
      const s = 0.56 + 0.44 * Math.max(0, 0.55 * front - 0.62 * Math.sin(a) + 0.42) + (v - 0.5) * 0.22, X = Math.sin(a) * R, Y = y * h;
      x.strokeStyle = `rgba(${c0.map((q) => Math.min(255, q * s) | 0).join()},${0.72 + 0.28 * front})`; x.lineWidth = Math.max(0.5, h * 0.011);
      x.beginPath(); x.moveTo(X * 0.25, Y); x.quadraticCurveTo(X * 0.75, Y + h * 0.006, X, Y + h * (0.018 + 0.022 * v)); x.stroke();
    }
    sallies.set(key, c); return c;
  }

  /* rope through a list of points; the sally sits between arc lengths s0 and s0+h */
  function rope(ctx, P, w, s0, h, dpr, tint) {
    ctx.lineJoin = ctx.lineCap = 'round';
    const trace = () => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]); };
    trace(); ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = w + 1.6; ctx.stroke();
    trace(); ctx.strokeStyle = 'rgb(226,214,180)'; ctx.lineWidth = w; ctx.stroke();
    ctx.save(); ctx.setLineDash([w * 0.55, w * 0.85]); ctx.lineCap = 'butt'; trace(); ctx.strokeStyle = 'rgba(92,74,48,.75)'; ctx.lineWidth = w * 0.92; ctx.stroke(); ctx.restore();
    if (h > 0) {
      const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const at = (s) => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; };
      const im = sallySprite(h, dpr, tint), n = 9;
      for (let k = 0; k < n; k++) {
        const a = at(s0 + im.h * k / n), b = at(s0 + im.h * (k + 1) / n), an = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2, H = im.height / n;
        ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(an); ctx.drawImage(im, 0, k * H, im.width, Math.min(H + 2 * dpr, im.height - k * H), -im.w / 2, 0, im.w, im.h / n + 2); ctx.restore();
      }
      return at(s0 + im.h * 0.5);
    }
    return null;
  }

  /* the ringing wheel: rim, spokes, and the rope in its groove */
  function wheel(ctx, x, y, R, a, color, press, w) {
    const c = color || 'chalk', p = press || 0.55; w = w || 1.6;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    for (const r of [R, R * 0.955]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); K.stroke(ctx, c, w, p); }
    ctx.beginPath(); ctx.arc(0, 0, R * 0.90, 0, TAU); K.stroke(ctx, c, w * 0.6, p * 0.8);
    const s = R * 0.028; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 4 + Math.PI / 8, C = Math.cos(t), S = Math.sin(t); for (const o of [-s, s]) { ctx.moveTo(-C * R * 0.95 - S * o, -S * R * 0.95 + C * o); ctx.lineTo(C * R * 0.95 - S * o, S * R * 0.95 + C * o); } }
    K.stroke(ctx, c, w * 0.8, p * 0.9);
    ctx.beginPath(); for (let i = 0; i < 32; i++) { const t = i * TAU / 32; ctx.moveTo(Math.cos(t) * R * 0.957, Math.sin(t) * R * 0.957); ctx.lineTo(Math.cos(t + 0.02) * R, Math.sin(t + 0.02) * R); } K.stroke(ctx, c, w * 0.5, p * 0.7);
    ctx.restore();
  }

  /* squared timber between two points */
  function beam(ctx, x0, y0, x1, y1, t, opt) {
    const o = Object.assign({ press: 0.6, seed: 3, fill: 0.0, w: 1.5, color: 'ink', grain: 1 }, opt), L = Math.hypot(x1 - x0, y1 - y0), C = (x1 - x0) / L, S = (y1 - y0) / L, nx = -S * t / 2, ny = C * t / 2;
    const p = new Path2D(); p.moveTo(x0 + nx, y0 + ny); p.lineTo(x1 + nx, y1 + ny); p.lineTo(x1 - nx, y1 - ny); p.lineTo(x0 - nx, y0 - ny); p.closePath();
    if (o.body) { ctx.fillStyle = o.body; ctx.fill(p); }
    if (o.fill) K.fill(ctx, o.color, o.fill, p);
    K.line(ctx, x0 + nx, y0 + ny, x1 + nx, y1 + ny, o.color, o.w, o.press, o.seed); K.line(ctx, x0 - nx, y0 - ny, x1 - nx, y1 - ny, o.color, o.w, o.press, o.seed + 1);
    if (o.ends !== false) { K.line(ctx, x0 + nx, y0 + ny, x0 - nx, y0 - ny, o.color, o.w, o.press, o.seed + 2); K.line(ctx, x1 + nx, y1 + ny, x1 - nx, y1 - ny, o.color, o.w, o.press, o.seed + 3); }
    if (o.grain) { const r = K.rng(o.seed * 91 + 7), n = Math.round(L / 34 * o.grain); ctx.beginPath(); for (let i = 0; i < n; i++) { const u = r() * L, l = 14 + r() * 46, v = (r() - 0.5) * t * 0.74, e = Math.min(L - 3, u + l); if (e <= u) continue; ctx.moveTo(x0 + C * u - S * v, y0 + S * u + C * v); ctx.lineTo(x0 + C * e - S * v, y0 + S * e + C * v); } K.stroke(ctx, o.color, 0.8, o.press * 0.62); }
    return p;
  }

  const shape = (pts, x, y, s, flip) => { // Catmull–Rom closed curve through unit points
    const p = new Path2D(), n = pts.length, X = (i) => x + (flip ? -1 : 1) * pts[(i + n) % n][0] * s, Y = (i) => y - pts[(i + n) % n][1] * s, k = (i) => (pts[(i + n) % n][2] ? 0 : 1 / 6);
    p.moveTo(X(0), Y(0));
    for (let i = 0; i < n; i++) p.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) * k(i), Y(i) + (Y(i + 1) - Y(i - 1)) * k(i), X(i + 1) - (X(i + 2) - X(i)) * k(i + 1), Y(i + 1) - (Y(i + 2) - Y(i)) * k(i + 1), X(i + 1), Y(i + 1));
    p.closePath(); return p;
  };
  const open = (pts, x, y, s) => { const p = new Path2D(); pts.forEach((q, i) => { const X = x + q[0] * s, Y = y - q[1] * s; if (!i) p.moveTo(X, Y); else if (q.length > 2) p.quadraticCurveTo(x + q[2] * s, y - q[3] * s, X, Y); else p.lineTo(X, Y); }); return p; };

  /* a cat, sitting, listening. ear: 0 up … 1 flat back; look: head turn −1…1; tail: phase */
  function cat(ctx, x, y, h, o) {
    const s = h, ear = o.ear || 0, bob = Math.sin((o.t || 0) * 1.7) * 0.006, tw = Math.sin((o.t || 0) * 1.1) * 0.05 + (o.flick || 0) * 0.16;
    const tail = new Path2D(); tail.moveTo(x - 0.20 * s, y - 0.06 * s); tail.bezierCurveTo(x - 0.44 * s, y - 0.01 * s, x - 0.60 * s, y - 0.02 * s, x - 0.63 * s, y - (0.13 + tw * 0.6) * s); tail.bezierCurveTo(x - 0.64 * s, y - (0.21 + tw) * s, x - 0.55 * s, y - (0.24 + tw) * s, x - 0.53 * s, y - (0.17 + tw) * s);
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = s * 0.062; ctx.stroke(tail);
    const body = shape([[.20, 0, 1], [.215, .05], [.185, .17], [.205, .33], [.215, .46], [.13, .60], [-.02, .60], [-.12, .50], [-.205, .33], [-.265, .16], [-.235, .03], [-.17, 0, 1]], x, y, s);
    const hx = x + (0.085 + 0.02 * (o.look || 0)) * s, hy = y - (0.72 + bob) * s, e = ear;
    const head = shape([[-.135, -.02], [-.12, .085], [-.105 - .05 * e, .20 - .105 * e, 1], [-.035, .118], [.045, .118], [.115 + .035 * e, .20 - .115 * e, 1], [.13, .075], [.16, -.01], [.185, -.055], [.13, -.10], [.02, -.115], [-.085, -.095]], hx, hy, s);
    ctx.fillStyle = 'rgb(16,34,31)'; ctx.fill(body); ctx.fill(head);
    K.stroke(ctx, 'ink', 1.2, 0.8, body); K.stroke(ctx, 'ink', 1.2, 0.8, head);
    ctx.save(); ctx.clip(body); K.stroke(ctx, 'chalk', s * 0.012, 0.42, open([[-.20, .06], [-.10, .47, -.25, .30]], x, y, s)); K.stroke(ctx, 'chalk', s * 0.010, 0.34, open([[-.155, .07], [-.075, .42, -.19, .27]], x, y, s)); K.stroke(ctx, 'chalk', s * 0.010, 0.38, open([[.02, .02], [.0, .24, -.17, .16]], x, y, s)); K.stroke(ctx, 'chalk', s * 0.008, 0.36, open([[.135, .02], [.15, .28, .115, .16]], x, y, s)); ctx.restore();
    K.stroke(ctx, 'chalk', s * 0.007, 0.5, open([[-.10, .13 - .05 * e], [-.055, .10, -.075, .13]], hx, hy, s));
    if (o.blink) { K.stroke(ctx, 'chalk', s * 0.008, 0.9, open([[.075, .005], [.125, .01, .10, -.012]], hx, hy, s)); } else { ctx.beginPath(); ctx.ellipse(hx + 0.10 * s, hy - 0.012 * s, s * 0.021, s * (0.017 + 0.006 * e), 0, 0, TAU); ctx.fillStyle = 'rgb(244,206,128)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + 0.107 * s, hy - 0.012 * s, s * (0.006 + 0.007 * e), s * 0.016, 0, 0, TAU); ctx.fillStyle = 'rgb(16,34,31)'; ctx.fill(); }
    const wh = new Path2D(); for (const d of [-.02, .005, .03]) { wh.moveTo(hx + .15 * s, hy + (.045 - d * .4) * s); wh.lineTo(hx + .29 * s, hy + (.04 - d * 2.1) * s); } ctx.strokeStyle = 'rgba(250,248,238,.6)'; ctx.lineWidth = Math.max(0.6, s * 0.004); ctx.stroke(wh);
    if (o.collar !== false) { K.stroke(ctx, 'red', s * 0.024, 0.95, open([[-.055, .585], [.185, .56, .07, .535]], x, y, s)); ctx.beginPath(); ctx.arc(x + .165 * s, y - .535 * s, s * .018, 0, TAU); ctx.fillStyle = 'rgb(244,206,128)'; ctx.fill(); }
  }

  function mouse(ctx, x, y, h, o) {
    const s = h * 1.15, e = o.ear || 0, t = o.t || 0; ctx.lineCap = 'round';
    const tail = new Path2D(); tail.moveTo(x - .36 * s, y - .06 * s); tail.bezierCurveTo(x - .7 * s, y - .01 * s, x - .8 * s, y - (.22 + Math.sin(t * 1.3) * .05) * s, x - 1.02 * s, y - .10 * s); ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = s * .028; ctx.stroke(tail);
    const body = shape([[.52, .22], [.42, .31], [.28, .42], [.08, .52], [-.16, .50], [-.34, .33], [-.40, .13], [-.30, .0, 1], [.24, .0, 1], [.30, .10], [.44, .16]], x, y, s);
    ctx.fillStyle = 'rgb(16,34,31)'; ctx.fill(body); K.stroke(ctx, 'ink', 1.2, .8, body);
    for (const [ex, er] of [[.13, .13], [.225, .105]]) { ctx.beginPath(); ctx.ellipse(x + (ex - e * .05) * s, y - (.52 - e * .05) * s, er * s, er * s * (1 - .35 * e), -.3 - e * .5, 0, TAU); ctx.fillStyle = 'rgb(16,34,31)'; ctx.fill(); K.stroke(ctx, 'chalk', s * .01, .5); }
    ctx.beginPath(); ctx.arc(x + .36 * s, y - .295 * s, s * .022, 0, TAU); ctx.fillStyle = 'rgb(250,248,238)'; ctx.fill(); ctx.beginPath(); ctx.arc(x + .525 * s, y - .222 * s, s * .02, 0, TAU); ctx.fillStyle = 'rgb(178,52,38)'; ctx.fill();
    ctx.save(); ctx.clip(body); K.stroke(ctx, 'chalk', s * .014, .42, open([[-.33, .12], [-.10, .45, -.34, .36]], x, y, s)); K.stroke(ctx, 'chalk', s * .012, .34, open([[-.20, .05], [.02, .30, -.18, .24]], x, y, s)); ctx.restore();
    const wh = new Path2D(); for (const d of [-.05, 0, .05]) { wh.moveTo(x + .47 * s, y - .20 * s); wh.lineTo(x + .66 * s, y - (.20 + d * 1.6) * s); } ctx.strokeStyle = 'rgba(250,248,238,.7)'; ctx.lineWidth = Math.max(.6, s * .008); ctx.stroke(wh);
    ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.moveTo(x + .2 * s, y - .02 * s); ctx.lineTo(x + .29 * s, y - .005 * s); ctx.moveTo(x - .2 * s, y - .01 * s); ctx.lineTo(x - .06 * s, y); ctx.stroke();
  }

  /* A ringer. hands: height of the grip above the floor, in body heights (≈0.45 … 1.25).
   * kit: {coat, scarf, hat, hair, skirt} */
  function ringer(ctx, x, y, h, hands, gx, kit, o) {
    o = o || {}; const s = h, up = Math.max(0, Math.min(1, (hands - 0.55) / 0.7)), dip = (1 - up) * 0.018 + (o.bend || 0), f = o.face || 1;
    const hipY = 0.50 - dip, shY = 0.815 - dip * 1.2 + up * 0.012, lean = (0.02 - up * 0.02) * f, ink = 'rgb(16,34,31)';
    const P = (a, b) => [x + a * s, y - b * s], coat = K.C[kit.coat] || kit.coat;
    ctx.lineCap = ctx.lineJoin = 'round';
    // legs
    ctx.strokeStyle = ink; ctx.lineWidth = s * 0.062; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...P(d * .038, hipY)); ctx.quadraticCurveTo(...P(d * .062 + (o.bend || 0) * f, hipY * .52), ...P(d * .058, .035)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(...P(d * .058 - .012 * f, .018)); ctx.lineTo(...P(d * .058 + .038 * f, .016)); ctx.lineWidth = s * .036; ctx.stroke(); ctx.lineWidth = s * .062; }
    // coat
    const hem = kit.skirt ? hipY - .20 : hipY - .07, W = kit.skirt ? .125 : .098;
    const c = shape([[-.088 + lean, shY - .012], [-.045 + lean, shY + .022], [.045 + lean, shY + .022], [.088 + lean, shY - .012], [.082, hipY + .13], [W, hem, 1], [-W, hem, 1], [-.082, hipY + .13]], x, y, s);
    ctx.fillStyle = `rgb(${coat.join()})`; ctx.fill(c); K.stroke(ctx, 'ink', Math.max(1, s * .008), .8, c);
    ctx.save(); ctx.clip(c); K.fill(ctx, 'ink', .30, shape([[.02 * f, shY + .03], [.12 * f, shY], [.16 * f, hem - .02], [.055 * f, hem - .02]], x, y, s)); K.stroke(ctx, 'chalk', s * .012, .5, open([[-.066 * f + lean, shY - .02], [-.078 * f, hem + .02]], x, y, s)); ctx.restore();
    // head, tipped to follow the rope
    const hx = lean + .012 * f, hy = shY + .098, look = up * .02; const head = new Path2D(); head.ellipse(...P(hx, hy + look * .3), s * .046, s * .058, 0, 0, TAU);
    ctx.fillStyle = 'rgb(236,206,170)'; ctx.fill(head); K.stroke(ctx, 'ink', Math.max(1, s * .007), .8, head);
    const hair = K.C[kit.hair] || kit.hair || K.C.ink; ctx.save(); ctx.clip(head); ctx.fillStyle = `rgb(${hair.join()})`; ctx.beginPath(); ctx.ellipse(...P(hx - .016 * f, hy + .030), s * .056, s * .044, 0, 0, TAU); ctx.fill(); ctx.restore();
    if (kit.bun) { ctx.fillStyle = `rgb(${hair.join()})`; ctx.beginPath(); ctx.arc(...P(hx - .035 * f, hy + .052), s * .022, 0, TAU); ctx.fill(); }
    if (kit.hat) { const q = K.C[kit.hat]; ctx.fillStyle = `rgb(${q.join()})`; const b = shape([[-.054, .022], [-.046, .062], [0, .082], [.046, .062], [.054, .022]], ...P(hx, hy), s); ctx.fill(b); K.stroke(ctx, 'ink', 1, .7, b); if (kit.pom) { ctx.beginPath(); ctx.arc(...P(hx, hy + .092), s * .019, 0, TAU); ctx.fillStyle = 'rgb(250,248,238)'; ctx.fill(); } }
    if (kit.scarf) { ctx.strokeStyle = `rgb(${K.C[kit.scarf].join()})`; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.moveTo(...P(-.045 + lean, shY + .032)); ctx.quadraticCurveTo(...P(lean, shY + .012), ...P(.047 + lean, shY + .034)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(...P(-.02 * f + lean, shY + .02)); ctx.lineTo(...P(-.032 * f + lean, shY - .12)); ctx.stroke(); }
    // arms: two bones each; elbows hang while the hands are low, and swing out as they pass the shoulder
    const u = .172, l = .172, gX = (gx - x) / s, high = Math.max(0, Math.min(1, (hands - .93) / .16));
    for (const d of [-f, f]) {
      const sx = d * .074 + lean, sy = shY - .012; let tx = gX - f * .004, ty = hands + (d === f ? .034 : 0), dx = tx - sx, dy = ty - sy, D = Math.hypot(dx, dy); const m = u + l - .003; if (D > m) { dx *= m / D; dy *= m / D; D = m; tx = sx + dx; ty = sy + dy; }
      const a = Math.acos(Math.max(-1, Math.min(1, (u * u + D * D - l * l) / (2 * u * D)))), b = Math.atan2(dy, dx), lo = b - f * a, hi = b + f * a, A0 = d === f ? lo : lo + (hi - lo) * high, e = [sx + Math.cos(A0) * u, sy + Math.sin(A0) * u];
      if (d !== f && high > 0 && high < 1) { const ux = tx - e[0], uy = ty - e[1], q = Math.hypot(ux, uy) || 1; e[0] = tx - ux / q * l; e[1] = ty - uy / q * l; }
      ctx.beginPath(); ctx.moveTo(...P(sx, sy)); ctx.lineTo(...P(...e)); ctx.lineTo(...P(tx, ty)); ctx.strokeStyle = ink; ctx.lineWidth = s * .056; ctx.stroke(); ctx.strokeStyle = `rgb(${coat.map((v) => Math.min(255, (d === f ? .84 : 1.08) * v + (kit.coat === 'ink' ? 16 : 0))).join()})`; ctx.lineWidth = s * .044; ctx.stroke();
      ctx.beginPath(); ctx.arc(...P(tx, ty), s * .022, 0, TAU); ctx.fillStyle = 'rgb(236,206,170)'; ctx.fill(); K.stroke(ctx, 'ink', 1, .7);
    }
  }

  /* bats: fold 1 = asleep upside down, 0 = flying; flap −1…1 */
  function bat(ctx, x, y, s, fold, flap, tilt) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt || 0); ctx.fillStyle = 'rgb(16,34,31)';
    if (fold > 0.5) { // hanging by the feet, wrapped up
      ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = Math.max(1, s * .035); ctx.beginPath(); for (const d of [-1, 1]) { ctx.moveTo(d * .035 * s, -.01 * s); ctx.lineTo(d * .04 * s, .09 * s); } ctx.stroke();
      ctx.fill(shape([[0, -.03], [.06, -.06], [.11, -.24], [.19, -.46], [.225, -.63], [.13, -.73], [0, -.75], [-.13, -.73], [-.225, -.63], [-.19, -.46], [-.11, -.24], [-.06, -.06]], 0, 0, s));
      ctx.fill(shape([[-.03, -.93, 1], [-.10, -.90], [-.185, -1.13, 1], [-.125, -.83], [-.10, -.74], [0, -.70], [.10, -.74], [.125, -.83], [.185, -1.13, 1], [.10, -.90], [.03, -.93, 1], [0, -.955]], 0, 0, s));
      for (const d of [-1, 1]) { K.stroke(ctx, 'chalk', s * .024, .55, open([[d * .02, -.10], [d * .05, -.68, d * .10, -.38]], 0, 0, s)); K.stroke(ctx, 'chalk', s * .02, .34, open([[d * .07, -.18], [d * .17, -.62, d * .15, -.40]], 0, 0, s)); }
      ctx.fillStyle = 'rgb(244,206,128)'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * .048 * s, .825 * s, Math.max(.8, s * .02), 0, 7); ctx.fill(); }
    } else {
      const f = flap, w = (d) => shape([[0, .10], [d * .30, .22 + f * .30], [d * .52, .26 + f * .50, 1], [d * .98, .02 + f * .62, 1], [d * .74, -.02 + f * .34], [d * .70, -.16 + f * .30, 1], [d * .48, -.04 + f * .20], [d * .40, -.20 + f * .12, 1], [d * .20, -.08], [0, -.12]], 0, 0, s);
      ctx.fill(w(1)); ctx.fill(w(-1)); const b = shape([[0, .20], [.07, .14], [.08, -.06], [0, -.22], [-.08, -.06], [-.07, .14]], 0, 0, s); ctx.fill(b); const h = shape([[-.07, .16], [-.075, .30, 1], [-.02, .24], [.02, .24], [.075, .30, 1], [.07, .16], [0, .10]], 0, 0, s); ctx.fill(h);
      ctx.strokeStyle = 'rgba(250,248,238,.35)'; ctx.lineWidth = Math.max(.6, s * .016); ctx.beginPath(); for (const d of [1, -1]) { ctx.moveTo(d * .06 * s, -.09 * s); ctx.lineTo(d * .50 * s, -(.24 + f * .48) * s); ctx.lineTo(d * .70 * s, (.12 - f * .30) * s); } ctx.stroke();
    }
    ctx.restore();
  }

  /* l = length of the bee; fly 0 sitting … 1 in the air */
  function bee(ctx, x, y, l, o) {
    o = o || {}; const s = l, t = o.t || 0; ctx.save(); ctx.translate(x, y); ctx.rotate(o.tilt || 0); const up = o.fly || 0, ink = 'rgb(16,34,31)';
    ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, s * .022); ctx.beginPath(); for (const k of [-.12, 0, .14]) { ctx.moveTo(k * s, -.16 * s); ctx.quadraticCurveTo((k - .05) * s, -.08 * s, (k - .02 - up * .06) * s, -(up * .05) * s); } ctx.stroke();
    const body = shape([[-.46, .22], [-.34, .42], [-.08, .52], [.16, .46], [.24, .28], [.14, .12], [-.16, .07], [-.38, .11]], 0, 0, s); ctx.fillStyle = 'rgb(244,206,128)'; ctx.fill(body);
    ctx.save(); ctx.clip(body); ctx.strokeStyle = ink; ctx.lineWidth = s * .115; for (const k of [-.40, -.17, .06]) { ctx.beginPath(); ctx.moveTo((k + .03) * s, 0); ctx.quadraticCurveTo((k - .06) * s, -.28 * s, (k + .06) * s, -.6 * s); ctx.stroke(); } K.stroke(ctx, 'chalk', s * .05, .6, open([[-.30, .37], [.12, .42, -.08, .50]], 0, 0, s)); ctx.restore(); K.stroke(ctx, 'ink', Math.max(1.2, s * .022), .95, body);
    const head = shape([[.18, .34], [.27, .42], [.39, .36], [.42, .24], [.33, .15], [.20, .17]], 0, 0, s); ctx.fillStyle = ink; ctx.fill(head); ctx.fillStyle = 'rgb(250,248,238)'; ctx.beginPath(); ctx.arc(.335 * s, -.285 * s, s * .024, 0, 7); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1, s * .02); ctx.beginPath(); ctx.moveTo(.31 * s, -.40 * s); ctx.quadraticCurveTo(.36 * s, -.54 * s, .46 * s, -.53 * s); ctx.moveTo(.36 * s, -.38 * s); ctx.quadraticCurveTo(.44 * s, -.47 * s, .53 * s, -.43 * s); ctx.stroke();
    const f = up > .02 ? Math.sin(t * 88) * .5 : -.55; for (const [k, a] of [[1, .62], [.72, .85]]) { ctx.save(); ctx.translate(.04 * s, -.47 * s); ctx.rotate((up > .02 ? f * .9 : -.62) - (k < 1 ? .42 : 0)); const w = shape([[0, 0], [-.10, .20], [-.08, .44], [.05, .52], [.14, .38], [.10, .16]], 0, 0, s * k); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(250,248,238,.78)'; ctx.fill(w); ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.3); K.stroke(ctx, 'ink', Math.max(1, s * .014), .8, w); ctx.restore(); }
    ctx.restore();
  }

  /* a jug of beer, the going rate for a mistake in 1694 */
  function jug(ctx, x, y, h, i) {
    const s = h, w = ctx.globalAlpha; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(16,34,31)'; ctx.lineWidth = Math.max(1.6, s * .11); ctx.beginPath(); ctx.moveTo(x + .24 * s, y - .70 * s); ctx.bezierCurveTo(x + .58 * s, y - .74 * s, x + .54 * s, y - .26 * s, x + .27 * s, y - .28 * s); ctx.stroke();
    const b = shape([[-.24, .84, 1], [-.20, .68], [-.33, .40], [-.28, .10], [-.22, 0, 1], [.22, 0, 1], [.28, .10], [.33, .40], [.20, .68], [.24, .84, 1]], x, y, s); ctx.fillStyle = 'rgb(150,86,46)'; ctx.fill(b); ctx.save(); ctx.clip(b); K.fill(ctx, 'ink', .34, shape([[.10, .9], [.4, .9], [.4, 0], [.12, 0]], x, y, s)); ctx.restore(); K.stroke(ctx, 'ink', Math.max(1, s * .05), .95, b);
    ctx.fillStyle = 'rgb(250,248,238)'; ctx.beginPath(); for (const [a, r] of [[-.17, .10], [-.02, .13], [.14, .10]]) { ctx.moveTo(x + (a + r) * s, y - .86 * s); ctx.arc(x + a * s, y - .86 * s, r * s, 0, TAU); } ctx.fill(); ctx.globalAlpha = w; ctx.restore();
  }

  root.Art = { bee, jug, sallySprite, rope, wheel, beam, shape, open, cat, mouse, ringer, bat };
})(window);
