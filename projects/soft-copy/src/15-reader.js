/* ═══ 1½. Reading a picture ═══════════════════════════════════════════════════
   Nothing is hidden in the file. The loom looks at a picture of cloth the way a
   weaver would: find the cloth, find the diamonds, then follow every thread.  */

// A picture this loom took always has the same margins, which say where every row is, however little
// is left of the cloth. Failing that, look for the cloth; perhaps the picture was cropped, or turned.
const readPicture = img => readFlat(img, true) || readFlat(img) || readFlat(quarter(img));
function readFlat(img, ours) { // {data, width, height}, RGBA. Returns null when there is no cloth it can read.
  // Cloth is busy and paper is calm, so the busiest stretch each way is the cloth.
  const busy = (im, along, a0, a1, b0, b1) => { // how much brightness jumps about, per line
    const { data: d, width: w } = im, out = new Float32Array(b1 - b0), step = Math.max(1, Math.floor((a1 - a0) / 900)), da = along ? 4 : w * 4;
    for (let b = b0; b < b1; b++) { let s = 0, n = 0; for (let a = a0; a < a1 - 1; a += step) { const i = along ? (b * w + a) * 4 : (a * w + b) * 4; s += Math.abs(d[i] - d[i + da]) + Math.abs(d[i + 1] - d[i + da + 1]) + Math.abs(d[i + 2] - d[i + da + 2]); n++; } out[b - b0] = s / n; }
    return out;
  };
  const stretch = (e, gap) => { // longest run that stays busy, forgiving short calm gaps
    const sorted = [...e].sort((a, b) => a - b), top = sorted[Math.floor(sorted.length * .92)], lim = Math.min(top * .32, Math.max(top * .07, sorted[Math.floor(sorted.length * .05)] * 3)); let best = null, from = -1, seen = -1;
    for (let i = 0; i <= e.length; i++) { if (i < e.length && e[i] > lim) { if (from < 0) from = i; seen = i; } else if (from >= 0 && (i - seen > gap || i === e.length)) { if (!best || seen - from > best[1] - best[0]) best = [from, seen + 1]; from = -1; } }
    return best;
  };
  const extent = im => { const { width: w, height: h } = im, ys = stretch(busy(im, true, 0, w, 0, h), h * .02); if (!ys || ys[1] - ys[0] < 90) return null; const xs = stretch(busy(im, false, ys[0], ys[1], 0, w), (ys[1] - ys[0]) * .03); return xs && { x0: xs[0], x1: xs[1], y0: ys[0], y1: ys[1] }; };
  let im = img, box = null; const size = () => ours ? im.height / (ENDS + 2 * BORDER + 2) : (box = extent(im)) ? (box.y1 - box.y0) / (ENDS + 2) : 0; // one warp thread, in pixels
  let p0 = size(); if (p0 > 5.5) { im = shrink(im, 4.6 / p0); p0 = size(); } if (!p0) return null;
  const { data: D, width: W, height: H } = im, lum = new Float32Array(W * H); for (let i = 0; i < W * H; i++) lum[i] = D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11;
  const at = (x, y) => { x -= .5; y -= .5; const i = x < 0 ? 0 : x >= W - 1 ? W - 2 : x | 0, j = y < 0 ? 0 : y >= H - 1 ? H - 2 : y | 0, a = clamp01(x - i), b = clamp01(y - j), q = j * W + i; return (lum[q] * (1 - a) + lum[q + 1] * a) * (1 - b) + (lum[q + W] * (1 - a) + lum[q + W + 1] * a) * b; };

  const median = a => { a.sort((x, y) => x - y); const m = a.length >> 1; return a.length & 1 ? a[m] : (a[m - 1] + a[m]) / 2; }, away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const ycc = i => { const Y = D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11; return [Y, (D[i + 2] - Y) * .85, (D[i] - Y) * 1.05]; };
  const paper = (() => { const px = []; for (let k = 0; k < 400; k++) px.push(ycc(((k & 1 ? 2 : H - 3) * W + Math.floor(k / 400 * (W - 1))) * 4)); return [0, 1, 2].map(k => median(px.map(v => v[k]))); })();
  const hole = new Uint8Array(W * H), bare = new Uint8Array(W * H); // smooth, and the colour of the paper: a hole, or no cloth at all. `bare` adds its chewed edge
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; let lo = lum[q], hi = lo; for (const o of [-W - 1, -W + 1, W - 1, W + 1, -1, 1, -W, W]) { const v = lum[q + o]; if (v < lo) lo = v; else if (v > hi) hi = v; } if (hi - lo < 9 && Math.abs(lum[q] - paper[0]) < 42 && Math.hypot(lum[q] - paper[0], (D[q * 4 + 2] - lum[q]) * .85 - paper[1], (D[q * 4] - lum[q]) * 1.05 - paper[2]) < 42) hole[q] = 1; }
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const q = y * W + x; if (hole[q] && hole[q - 1] + hole[q + 1] + hole[q - W] + hole[q + W] > 2) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) bare[q + a * W + b] = 1; }

  // The border is always the same 21 rows, so it can be recognised anywhere, whatever its colours.
  const mark = weaveText('', { open: true, head: 0 }).rows.slice(0, 21), sign = mark.map(r => Array.from({ length: ENDS }, (_, e) => lifted(r, e) ? 1 : -1));
  const match = (x, y, p, rp, skip) => { // how sure we are that the border lies here, going only by the threads still in it
    let all = 0, n = 0, a = 0, b = 0, aa = 0, ab = 0;
    for (let r = 0; r < 21; r++) for (let e = r % skip; e < ENDS; e += skip) { const u = x + (r + .5) * rp, w = y + (e + .5) * p, i = u | 0, j = w | 0; all++; if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1 || bare[j * W + i]) continue; const v = at(u, w), t = sign[r][e]; n++; a += v; b += t; aa += v * v; ab += v * t; }
    if (n < all * .02) return 0; const va = aa / n - (a / n) ** 2, vb = 1 - (b / n) ** 2; if (va < 1 || vb < .01) return 0;
    return Math.atanh(Math.min(.999, Math.abs(ab / n - a / n * b / n) / Math.sqrt(va * vb))) ** 2 * Math.sqrt(n / all); // a close match on a scrap beats a loose one on a whole word
  };
  const find = (xa, xb, like = null) => { // `like`: the other border, once found, says how big the threads are and how high they sit
    const top = [], ps = like ? [like.p] : Array.from({ length: 13 }, (_, k) => p0 * (.94 + k * .0075));
    for (const p of ps) for (let y = like ? like.y - p * 7 : box.y0 - p; y < (like ? like.y + p * 7 : box.y0 + p * 6); y += p * .45) for (let x = xa; x <= xb; x += p * .5) {
      const s = match(x, y, p, p * ASPECT, 5); if (!s || (top.length > 4 && s <= top[4].s)) continue;
      const k = top.findIndex(b => Math.abs(b.x - x) < p && Math.abs(b.y - y) < p); if (k >= 0) { if (s <= top[k].s) continue; top.splice(k, 1); }
      top.push({ s, x, y, p }); top.sort((a, b) => b.s - a.s); top.length = Math.min(top.length, 5);
    }
    return top.filter(b => b.s > top[0].s * .3).map(polish).reduce((a, b) => b.s > a.s ? b : a, { s: 0 });
  };
  const polish = b => { let { x, y, p } = b, s = match(x, y, p, p * ASPECT, 1), dx = p * .3, dp = p * .004; while (dx > .01) { let moved = false; for (const [a, c, d] of [[dx, 0, 0], [-dx, 0, 0], [0, dx, 0], [0, -dx, 0], [0, -dp * 64, dp], [0, dp * 64, -dp], [0, 0, dp], [0, 0, -dp]]) { const q = match(x + a, y + c, p + d, (p + d) * ASPECT, 1); if (q > s) { s = q; x += a; y += c; p += d; moved = true; } } if (!moved) { dx *= .5; dp *= .5; } } return { s, x, y, p }; };
  const B = p0 * 21 * ASPECT; let left, right, okL = true, okR = true, rowsApart = 0;
  if (ours) {
    const blankEnd = a => { let c = 0, t = 0; for (let y = 3; y < H - 3; y += 2) for (let x = a + 3; x < a + p0 * BORDER * .6; x += 2) { t++; c += hole[y * W + (x | 0)]; } return c > t * .9; }; if (!blankEnd(0) || !blankEnd(W - p0 * BORDER * .6 - 3)) return null; // cropped
    const x = p0 * (BORDER + FRINGE + 4 * ASPECT), y = p0 * (BORDER + 1); rowsApart = Math.round((W / p0 - 2 * (BORDER + FRINGE)) / ASPECT) - 29; if (rowsApart < 23) return null;
    left = polish({ x, y, p: p0 }); right = polish({ x: W - x - B, y, p: p0 }); const a = left.s > right.s ? left : right, far = rowsApart * a.p * ASPECT;
    if (a.s < .6 || Math.abs(a.p / p0 - 1) > .015 || Math.abs(a.x - (a === left ? x : W - x - B)) > p0 * 3) return null; // not one of ours
    if (left.s < .4) left = { ...right, x: right.x - far }; if (right.s < .4) right = { ...left, x: left.x + far };
  } else {
    const from = box.x0 - p0 * 2, to = box.x1 + p0 * 2 - B, room = p0 * 22, none = { s: 0 };
    left = find(from, Math.min(from + room, to)); right = find(Math.max(to - room, from), to);
    if (left.s && right.s && Math.abs(left.x - right.x) < p0 * 20) { // a short cloth with one border left. Whose end is it? There is wool on the side with the words, and only plain hem on the other
      const a = left.s > right.s ? left : right, tone = r => { const c = [0, 0, 0], x = a.x + (r + .5) * a.p * ASPECT | 0; let n = 0; for (let e = 0; e < ENDS; e++) { const y = a.y + (e + .5) * a.p | 0; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || bare[y * W + x]) continue; ycc((y * W + x) * 4).forEach((v, k) => c[k] += v); n++; } return n > 5 ? c.map(v => v / n) : null; };
      const plain = tone(2) || tone(18) || paper, wool = rows => rows.map(tone).reduce((m, t) => Math.max(m, t ? away(t, plain) : 0), 0), tail = wool([-2, -3, -4]) > wool([22, 23, 24]); left = tail ? none : a; right = tail ? a : none; }
    // knowing one border, look again for what may be left of the other, even past the edge of what looks like cloth
    if (left.s > right.s) { const r = find(Math.max(to - room, left.x + B), to + B, left); if (r.s > right.s) right = r; } else { const l = find(from - B, Math.min(from + room, right.x - B), right); if (l.s > left.s) left = l; }
    okL = left.s > .8; okR = right.s > .8; if (!okL && !okR) return null;
  }
  // rows run from one hem before the first border to one hem after the last
  let X, n, rp, yAt, pAt;
  const crisp = (x0, q, k) => { // with the right spacing, samples fall on the wool and not between two rows
    let on = 0, on2 = 0, off = 0, off2 = 0, c = 0; for (let r = 0; r < k; r++) for (let s = 0; s < 8; s++) { let a = 0, b = 0; for (let e = (s + 7) % 14; e < ENDS; e += 14) { const x = x0 + (r + .5) * q; a += at(x, yAt(x) + (e + .5) * pAt(x)); b += at(x + q / 2, yAt(x) + (e + .5) * pAt(x)); } on += a; on2 += a * a; off += b; off2 += b * b; c++; }
    return (on2 - on * on / c) - (off2 - off * off / c);
  };
  if (okL && okR) { const span = right.x - left.x, guess = rowsApart || Math.round(span / ((left.p + right.p) / 2 * ASPECT)); const m = (right.y - left.y) / (right.x - left.x), mp = (right.p - left.p) / (right.x - left.x); yAt = x => left.y + (x - left.x) * m; pAt = x => left.p + (x - left.x) * mp;
    const slack = Math.min(4, Math.round(guess * (ours ? .003 : .012))); let inner = guess, top = -Infinity; if (guess > 21) for (let k = guess - slack; k <= guess + slack; k++) { const v = crisp(left.x + 21 * span / k, span / k, k - 21); if (v > top) { top = v; inner = k; } }
    rp = span / inner; n = inner + 23; X = left.x - rp; }
  else { const a = okL ? left : right, far = okL ? box.x1 - a.x : a.x - box.x0; rp = a.p * ASPECT; yAt = () => a.y; pAt = () => a.p;
    const k = Math.floor(far / rp) - (okL ? 21 : 0), wide = okL ? 21 : 0; if (k > 6) { let top = -Infinity, best = rp; const step = .2 / (k + wide); for (let j = -Math.ceil(.008 / step); j * step <= .0081; j++) { const q = rp * (1 + j * step), v = crisp(okL ? a.x + 21 * q : a.x - k * q, q, k); if (v > top) { top = v; best = q; } } rp = best; }
    if (okL) { X = a.x - rp; n = Math.round((box.x1 - X) / rp); } else { const m = Math.max(0, Math.round((a.x - box.x0) / rp)); X = a.x - m * rp; n = m + 22; } }

  // colour and calmness of every crossing
  const col = new Float32Array(n * ENDS * 3), rough = new Float32Array(n * ENDS), O = [-.27, 0, .27];
  const dab = (x, y, out) => { x -= .5; y -= .5; const i = clampI(Math.floor(x), W - 1), j = clampI(Math.floor(y), H - 1), a = clamp01(x - i), b = clamp01(y - j), q = (j * W + i) * 4, w = W * 4, c0 = (1 - a) * (1 - b), c1 = a * (1 - b), c2 = (1 - a) * b, c3 = a * b; for (let k = 0; k < 3; k++) out[k] += D[q + k] * c0 + D[q + 4 + k] * c1 + D[q + w + k] * c2 + D[q + w + 4 + k] * c3; };
  for (let r = 0; r < n; r++) { const x = X + (r + .5) * rp, y = yAt(x), p = pAt(x);
    for (let e = 0; e < ENDS; e++) { const q = (r * ENDS + e) * 3, cy = y + (e + .5) * p, c = [0, 0, 0];
      for (const a of O) for (const b of O) dab(x + a * rp, cy + b * p, c); const [R, G, B] = c.map(v => v / 9), Y = R * .3 + G * .59 + B * .11; col[q] = Y; col[q + 1] = (B - Y) * .85; col[q + 2] = (R - Y) * 1.05;
      let lo = 999, hi = -1; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = at(x + a * rp * .3, cy + b * p * .38); lo = Math.min(lo, v); hi = Math.max(hi, v); } rough[r * ENDS + e] = hi - lo;
    } }
  const mid = list => [0, 1, 2].map(k => median(list.map(i => col[i * 3 + k])));
  const rowOf = r => Array.from({ length: ENDS }, (_, e) => r * ENDS + e), hemsAt = [...(okL ? [1] : []), ...(okR ? [n - 22] : [])].flatMap(a => [a + 2, a + 18]), hem = hemsAt.flatMap(rowOf);
  const lively = hem.map(i => rough[i]).sort((a, b) => b - a)[hem.length / 25 | 0] * .45, plain = hem.filter(i => rough[i] > lively), warp = mid(plain), calm = median(plain.map(i => rough[i])) * .38, close = Math.max(14, away(paper, warp) * .5), gone = new Uint8Array(n * ENDS); for (let i = 0; i < n * ENDS; i++) if (rough[i] < calm && away([col[i * 3], col[i * 3 + 1], col[i * 3 + 2]], paper) < close) gone[i] = 1;
  const raw = gone.slice(); for (let r = 0; r < n; r++) for (let e = 0; e < ENDS; e++) { let c = 0, t = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (r + a >= 0 && r + a < n && e + b >= 0 && e + b < ENDS) { t++; c += raw[(r + a) * ENDS + e + b]; } if (gone[r * ENDS + e] && c < t * .5) gone[r * ENDS + e] = 0; }
  const near = new Uint8Array(n * ENDS); for (let r = 0; r < n; r++) for (let e = 0; e < ENDS; e++) if (gone[r * ENDS + e]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (r + a >= 0 && r + a < n && e + b >= 0 && e + b < ENDS) near[(r + a) * ENDS + e + b] = 1; // chewed edges mislead

  // Finding the diamonds told us which shaft every thread hangs on, and threads on one shaft
  // always move together. So ask all sixteen at once, and one moth or one smudge changes nothing.
  const shafts = Array.from({ length: 8 }, (_, s) => [...THREADING.keys()].filter(e => THREADING[e] === s));
  const hue = [], reach = new Float32Array(n), says = new Float32Array(n * 8);
  for (let r = 0; r < n; r++) { hue[r] = shafts.map(es => { const l = es.map(e => r * ENDS + e).filter(i => !gone[i]), good = l.filter(i => !near[i]); return good.length ? mid(good) : l.length ? mid(l) : null; }); reach[r] = Math.max(0, ...hue[r].map(c => c ? away(c, warp) : 0)); }
  const blank = r => r < 0 || r >= n || reach[r] < Math.max(reach[r - 1] || 0, reach[r + 1] || 0, 40) * .42;
  for (let r = 0, end; r < n; r = end) {
    end = r + 1; if (blank(r)) { hue[r].forEach((c, s) => says[r * 8 + s] = c ? 1 : 0); continue; }
    while (!blank(end)) end++; unpick(r, end - r);
  }
  // One word at a time. In a small picture neighbouring threads run together, so a word is
  // fitted as a whole: guess the pattern, measure the blur, improve the guess, and repeat.
  function unpick(r0, m) {
    let top = null; for (let r = r0; r < r0 + m; r++) for (const c of hue[r]) if (c && (!top || away(c, warp) > away(top, warp))) top = c;
    const ax = v3sub(top, warp), len = Math.hypot(...ax) || 1, T = [], twin = r => m & 1 ? m - 1 - r : r, half = m & 1 ? m + 1 >> 1 : m; let w, q;
    for (let r = 0; r < m; r++) T.push(hue[r0 + r].map(c => c ? (ax[0] * (c[0] - warp[0]) + ax[1] * (c[1] - warp[1]) + ax[2] * (c[2] - warp[2])) / len / len : null));
    const first = T.map((row, r) => { // split each row at its widest gap, going by both copies of it
      const v = row.map((x, s) => { const y = T[twin(r)][s]; return x === null ? y ?? 0 : y === null ? x : (x + y) / 2; }), o = [...v].sort((a, b) => a - b); let cut = .5, gap = 0;
      for (let k = 1; k < 8; k++) { const g = (o[k] - o[k - 1]) * (o[k] + o[k - 1] > .4 ? 1 : .5); if (g > gap) { gap = g; cut = (o[k] + o[k - 1]) / 2; } } return v.map(x => x > cut ? 1 : 0);
    });
    const W = (r, s) => r < 0 || r >= m ? 0 : w[r][s < 0 ? 1 : s > 7 ? 6 : s], nextTo = (r, s) => W(r, s - 1) + W(r, s + 1), above = (r, s) => W(r - 1, s) + W(r + 1, s);
    const off = r => { let e = 0; for (let s = 0; s < 8; s++) if (T[r][s] !== null) e += (T[r][s] - q[0] * w[r][s] - q[1] * nextTo(r, s) - q[2] * above(r, s) - q[3]) ** 2; return e; };
    const cost = r => { let e = 0; for (const k of new Set([r - 1, r, r + 1, twin(r) - 1, twin(r), twin(r) + 1])) if (k >= 0 && k < m) e += off(k); return e; };
    const flip = (r, s) => { w[r][s] ^= 1; if (twin(r) !== r) w[twin(r)][s] ^= 1; };
    const settle = guess => {
      q = guess; w = first.map(row => row.slice());
      for (let round = 0; round < 7; round++) {
        if (round) { // least squares: how strong is a thread, and how much of its neighbours shows
          const A = guess.map((g, i) => guess.map((_, j) => i === j ? .8 : 0).concat(g * .8));
          for (let r = 0; r < m; r++) for (let s = 0; s < 8; s++) if (T[r][s] !== null) { const f = [w[r][s], nextTo(r, s), above(r, s), 1]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) A[i][j] += f[i] * f[j]; A[i][4] += f[i] * T[r][s]; } }
          for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 5; j++) A[k][j] -= f * A[i][j]; } q = A.map((row, i) => row[4] / row[i]);
        }
        let moved = false; // try every byte for every row, given its neighbours as they stand
        for (let r = 0; r < half; r++) {
          const was = w[r].slice(), lay = v => { for (let s = 0; s < 8; s++) w[r][s] = v[s]; if (twin(r) !== r) for (let s = 0; s < 8; s++) w[twin(r)][s] = v[s]; }; let least = cost(r) - 1e-6, pick = null;
          for (const v of BYTES) { lay(v); const c = cost(r); if (c < least) { least = c; pick = v; } } lay(pick || was); if (pick) moved = true;
        }
        if (!moved && round) break;
      }
      let e = 0; for (let r = 0; r < m; r++) e += off(r); return { e, w, q };
    };
    const best = [[.82, .08, .03, 0], [.42, .17, .08, .1]].map(settle).reduce((a, b) => b.e < a.e ? b : a); w = best.w; q = best.q;
    for (let r = 0; r < m; r++) for (let s = 0; s < 8; s++) { const was = cost(r); flip(r, s); const sure = (cost(r) - was) / (q[0] * q[0] || 1); flip(r, s); says[(r0 + r) * 8 + s] = (w[r][s] ? -1 : 1) * Math.max(.02, Math.min(1, sure)); }
  }
  const seen = r => { let c = 0; for (let e = 0; e < ENDS; e++) c += !gone[r * ENDS + e]; return c > ENDS * .08; };
  let start = okL ? 23 : 0, stop = okR ? n - 23 : n; if (!okL) while (start < stop && !seen(start)) start++; if (!okR) while (stop > start && !seen(stop - 1)) stop--;
  const got = readCloth((r, e) => r < 0 || r >= n || gone[r * ENDS + e] ? 0 : says[r * 8 + THREADING[e]], n, { shaftOf: THREADING, start, stop });
  return { text: got.text, score: Math.max(left.s, right.s), both: okL && okR, rows: n, px: rp / ASPECT, paper, warp, says, reach, gone: gone.reduce((a, b) => a + b, 0) / gone.length };
}
const v3sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], BYTES = Array.from({ length: 255 }, (_, b) => Array.from({ length: 8 }, (_, s) => b >> s & 1 ? 0 : 1)), clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, clampI = (x, n) => x < 0 ? 0 : x >= n ? n - 1 : x;
function quarter({ data, width: w, height: h }) { const from = new Uint32Array(data.buffer, data.byteOffset, w * h), to = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) to[(w - 1 - x) * h + y] = from[y * w + x]; return { data: new Uint8ClampedArray(to.buffer), width: h, height: w }; }
function shrink({ data, width, height }, k) { // average every source pixel into the smaller picture
  const w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k)), sum = new Float32Array(w * h * 3), cnt = new Float32Array(w * h), out = new Uint8ClampedArray(w * h * 4);
  const xs = new Int32Array(width); for (let x = 0; x < width; x++) xs[x] = Math.min(w - 1, (x + .5) * w / width | 0);
  for (let y = 0; y < height; y++) { const j = Math.min(h - 1, (y + .5) * h / height | 0) * w; for (let x = 0, i = y * width * 4; x < width; x++, i += 4) { const q = j + xs[x]; sum[q * 3] += data[i]; sum[q * 3 + 1] += data[i + 1]; sum[q * 3 + 2] += data[i + 2]; cnt[q]++; } }
  for (let q = 0; q < w * h; q++) { out[q * 4] = sum[q * 3] / cnt[q]; out[q * 4 + 1] = sum[q * 3 + 1] / cnt[q]; out[q * 4 + 2] = sum[q * 3 + 2] / cnt[q]; out[q * 4 + 3] = 255; }
  return { data: out, width: w, height: h };
}
