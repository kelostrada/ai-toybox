/* ───────────────────────── geometry ─────────────────────────
   Everything in the comic is built here from code: solids, plus the ink that
   outlines them. Each finished mesh carries
     · triangles, drawn once flat-shaded and once inflated in ink (the contour)
     · strokes, one per sharp edge or explicit pen line, at constant pixel width */
const MAT = { matte: 0, gloss: 1, chrome: 2, glow: 3, skin: 4, feather: 5, pouch: 6, bill: 7, plain: 8, cloud: 9, glass: 10, scarf: 11, label: 12, wood: 13, planet: 14 };

class Geo {
  constructor() { this.v = []; this.idx = []; this.tc = []; this.seg = []; this.stack = [mI()]; this.c = [1, 1, 1]; this.mt = 0; this.ow = 1; this.crease = 1; this.pen = .8; }
  get M() { return this.stack[this.stack.length - 1]; }
  at(m, fn) { this.stack.push(mMul(this.M, m)); fn(this); this.stack.pop(); return this; }
  ink(color, mat = 'matte', weight = 1, crease = 1) { this.c = Array.isArray(color) ? color : hex(color); this.mt = MAT[mat]; this.ow = weight; this.crease = crease; return this; }
  vert(p, n, u = 0, v = 0) {
    const M = this.M, P = mPt(M, p), N = norm(mDir(M, n)), c = this.c;
    this.v.push([P[0], P[1], P[2], N[0], N[1], N[2], c[0], c[1], c[2], this.mt, u, v, this.ow]);
    return this.v.length - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); this.tc.push(this.crease); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  stroke(a, b, w = 1) { this.seg.push([...mPt(this.M, a), ...mPt(this.M, b), w]); return this; }
  polyline(pts, w = 1) { for (let i = 1; i < pts.length; i++) this.stroke(pts[i - 1], pts[i], w); return this; }

  box(w, h, d, x = 0, y = 0, z = 0) {
    const X = w / 2, Y = h / 2, Z = d / 2, F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    const S = [X, Y, Z];
    for (const [n, a, b] of F) {
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => this.vert([x + (n[0] + a[0] * s + b[0] * t) * S[0], y + (n[1] + a[1] * s + b[1] * t) * S[1], z + (n[2] + a[2] * s + b[2] * t) * S[2]], n, s * .5 + .5, t * .5 + .5));
      this.quad(...q);
    }
    return this;
  }
  /* Surface of revolution about y. profile: [[radius, y], …] bottom to top. Repeat a point for a hard edge. */
  lathe(profile, seg = 24, a0 = 0, a1 = TAU) {
    const n = profile.length, rows = [];
    for (let k = 0; k < n; k++) {
      const p = profile[k], prev = profile[max(k - 1, 0)], next = profile[min(k + 1, n - 1)];
      const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) < 1e-7;
      let A = same(prev, p) ? p : prev, B = same(next, p) ? p : next;
      if (A === p && B === p) { A = prev; B = next; }
      const ny = -(B[0] - A[0]), nr = B[1] - A[1], l = hypot(ny, nr) || 1, row = [];
      for (let j = 0; j <= seg; j++) {
        const a = a0 + (a1 - a0) * j / seg;
        row.push(this.vert([p[0] * cos(a), p[1], p[0] * sin(a)], [nr / l * cos(a), ny / l, nr / l * sin(a)], j / seg, k / (n - 1)));
      }
      rows.push(row);
    }
    for (let k = 0; k < n - 1; k++) {
      const [p, q] = [profile[k], profile[k + 1]];
      if (abs(p[0] - q[0]) + abs(p[1] - q[1]) < 1e-7) continue;
      for (let j = 0; j < seg; j++) {
        if (p[0] > 1e-6) this.tri(rows[k][j], rows[k + 1][j + 1], rows[k][j + 1]);
        if (q[0] > 1e-6) this.tri(rows[k][j], rows[k + 1][j], rows[k + 1][j + 1]);
      }
    }
    return this;
  }
  cyl(r0, r1, h, seg = 16) { return this.lathe([[0, 0], [r0, 0], [r0, 0], [r1, h], [r1, h], [0, h]], seg); }
  sphere(r = 1, seg = 24, rings = 14) {
    const p = []; for (let i = 0; i <= rings; i++) { const a = -PI / 2 + PI * i / rings; p.push([max(cos(a) * r, 0), sin(a) * r]); }
    return this.lathe(p, seg);
  }
  torus(R, r, seg = 48, sides = 10, ry = r) {
    const row = [];
    for (let i = 0; i <= seg; i++) { const a = TAU * i / seg, c = cos(a), s = sin(a), q = []; for (let j = 0; j <= sides; j++) { const b = TAU * j / sides; q.push(this.vert([(R + r * cos(b)) * c, (R + r * cos(b)) * s, ry * sin(b)], [cos(b) * c, cos(b) * s, sin(b)], i / seg, j / sides)); } row.push(q); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) this.quad(row[i][j], row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]);
    return this;
  }
  /* Tube along points. r: number or t → number | [r across, r along `up`]. */
  tube(path, r, seg = 10, { up = [0, 0, 1], caps = true, closed = false } = {}) {
    const n = path.length, rows = []; let U = null;
    for (let k = 0; k < n; k++) {
      const T = norm(closed ? sub(path[(k + 1) % n], path[(k - 1 + n) % n]) : sub(path[min(k + 1, n - 1)], path[max(k - 1, 0)]));
      if (!U) U = up; let S = cross(T, U); if (len(S) < 1e-3) S = cross(T, [0, 1, .01]); S = norm(S); U = norm(cross(S, T));
      const t = k / (n - 1), R = typeof r === 'function' ? r(t) : r, a = R.length ? R[0] : R, b = R.length ? R[1] : R, row = [];
      for (let j = 0; j <= seg; j++) { const g = TAU * j / seg, c = cos(g), s = sin(g); row.push(this.vert([path[k][0] + S[0] * a * c + U[0] * b * s, path[k][1] + S[1] * a * c + U[1] * b * s, path[k][2] + S[2] * a * c + U[2] * b * s], [S[0] * c / a + U[0] * s / b, S[1] * c / a + U[1] * s / b, S[2] * c / a + U[2] * s / b], j / seg, t)); }
      rows.push(row);
    }
    const last = closed ? n : n - 1;
    for (let k = 0; k < last; k++) for (let j = 0; j < seg; j++) { const p = rows[k], q = rows[(k + 1) % n]; this.quad(p[j], q[j], q[j + 1], p[j + 1]); }
    if (caps && !closed) for (const [k, sgn] of [[0, -1], [n - 1, 1]]) {
      const T = mul(norm(sub(path[min(k + 1, n - 1)], path[max(k - 1, 0)])), sgn), c = this.vert(path[k], T);
      const ring = []; const M = this.M; this.stack.push(mI());
      for (let j = 0; j <= seg; j++) { const p = this.v[rows[k][j]]; ring.push(this.vert([p[0], p[1], p[2]], mDir(M, T))); }
      this.stack.pop();
      for (let j = 0; j < seg; j++) sgn > 0 ? this.tri(c, ring[j + 1], ring[j]) : this.tri(c, ring[j], ring[j + 1]);
    }
    return this;
  }
  /* Extruded annulus in the xy plane; ro / ri may be functions of angle. */
  ring(ri, ro, depth, seg = 48, a0 = 0, a1 = TAU) {
    const I = typeof ri === 'function' ? ri : () => ri, O = typeof ro === 'function' ? ro : () => ro, z = depth / 2;
    const make = (f, zz, n) => { const r = []; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, R = f(a); r.push(this.vert([R * cos(a), R * sin(a), zz], n(a))); } return r; };
    const fo = make(O, z, () => [0, 0, 1]), fi = make(I, z, () => [0, 0, 1]), bo = make(O, -z, () => [0, 0, -1]), bi = make(I, -z, () => [0, 0, -1]);
    const on = a => [cos(a), sin(a), 0], inn = a => [-cos(a), -sin(a), 0];
    const wo = make(O, z, on), wb = make(O, -z, on), vo = make(I, z, inn), vb = make(I, -z, inn);
    for (let i = 0; i < seg; i++) { this.quad(fi[i], fo[i], fo[i + 1], fi[i + 1]); this.quad(bi[i], bi[i + 1], bo[i + 1], bo[i]); this.quad(wo[i], wb[i], wb[i + 1], wo[i + 1]); this.quad(vo[i], vo[i + 1], vb[i + 1], vb[i]); }
    if (abs(a1 - a0) < TAU - .01) for (const [k, s] of [[0, 1], [seg, -1]]) {
      const a = a0 + (a1 - a0) * k / seg, n = [sin(a) * s, -cos(a) * s, 0], p = [[I(a), z], [O(a), z], [O(a), -z], [I(a), -z]].map(([r, zz]) => this.vert([r * cos(a), r * sin(a), zz], n));
      s > 0 ? this.quad(p[0], p[3], p[2], p[1]) : this.quad(p[0], p[1], p[2], p[3]);
    }
    return this;
  }
  /* Extruded polygon in the xy plane (any simple outline, counter-clockwise). */
  poly(pts, depth = .01) {
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    const n = pts.length, z = depth / 2, f = pts.map(p => this.vert([p[0], p[1], z], [0, 0, 1], p[0], p[1])), b = pts.map(p => this.vert([p[0], p[1], -z], [0, 0, -1], p[0], p[1]));
    let r = pts.map((_, i) => i), guard = 0; const X = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
    while (r.length > 2 && guard++ < 4000) for (let i = 0; i < r.length; i++) {
      const A = r[(i + r.length - 1) % r.length], B = r[i], C = r[(i + 1) % r.length], a = pts[A], c = pts[B], d = pts[C];
      if (X(a, c, d) <= 0) { if (guard > 3000 || abs(X(a, c, d)) < 1e-12) { r.splice(i, 1); break; } continue; }
      if (r.some(k => k !== A && k !== B && k !== C && X(a, c, pts[k]) > 0 && X(c, d, pts[k]) > 0 && X(d, a, pts[k]) > 0)) continue;
      this.tri(f[A], f[B], f[C]); this.tri(b[A], b[C], b[B]); r.splice(i, 1); break;
    }
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], nn = [q[1] - p[1], p[0] - q[0], 0]; this.quad(this.vert([p[0], p[1], z], nn), this.vert([p[0], p[1], -z], nn), this.vert([q[0], q[1], -z], nn), this.vert([q[0], q[1], z], nn)); }
    return this;
  }
  /* Skin over rows of points; normals from neighbouring points. wrap: rows are closed loops. */
  skin(rows, wrap = true, flip = false) {
    const R = rows.length, S = rows[0].length, id = [], sg = flip ? -1 : 1;
    for (let i = 0; i < R; i++) { const row = []; for (let j = 0; j < S; j++) {
      const a = rows[min(i + 1, R - 1)][j], b = rows[max(i - 1, 0)][j], c = wrap ? rows[i][(j + 1) % S] : rows[i][min(j + 1, S - 1)], d = wrap ? rows[i][(j - 1 + S) % S] : rows[i][max(j - 1, 0)];
      let n = cross(sub(c, d), sub(a, b)); if (len(n) < 1e-9) n = sub(rows[i][j], rows[min(i + 1, R - 1)][j]);
      row.push(this.vert(rows[i][j], mul(norm(n), sg), j / S, i / (R - 1)));
    } id.push(row); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < (wrap ? S : S - 1); j++) { const k = (j + 1) % S; flip ? this.quad(id[i][j], id[i + 1][j], id[i + 1][k], id[i][k]) : this.quad(id[i][j], id[i][k], id[i + 1][k], id[i + 1][j]); }
    return this;
  }
  build(name) { return new Mesh(this, name); }
}

const packN = x => max(-127, min(127, round(x * 127)));
class Mesh {
  constructor(g, name = '') {
    this.name = name; const N = g.v.length, buf = new ArrayBuffer(N * STRIDE), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf);
    /* weld by position: outline directions and sharp edges need to know who shares a corner */
    const key = new Map(), weld = new Int32Array(N), on = []; let count = 0;
    for (let i = 0; i < N; i++) { const p = g.v[i], k = round(p[0] * 2e4) + ',' + round(p[1] * 2e4) + ',' + round(p[2] * 2e4); let w = key.get(k); if (w === undefined) { w = count++; key.set(k, w); on.push([0, 0, 0]); } weld[i] = w; }
    const edges = new Map(), I = g.idx;
    for (let t = 0; t < I.length; t += 3) {
      const P = [g.v[I[t]], g.v[I[t + 1]], g.v[I[t + 2]]], e1 = sub(P[1], P[0]), e2 = sub(P[2], P[0]), fn = cross(e1, e2), a = len(fn); if (a < 1e-14) continue;
      const n = mul(fn, 1 / a);
      for (let k = 0; k < 3; k++) {
        const A = P[k], B = P[(k + 1) % 3], C = P[(k + 2) % 3], ang = acos(clamp(dot(norm(sub(B, A)), norm(sub(C, A))), -1, 1)), o = on[weld[I[t + k]]];
        o[0] += n[0] * ang; o[1] += n[1] * ang; o[2] += n[2] * ang;
        if (g.tc[t / 3]) { const x = weld[I[t + k]], y = weld[I[t + (k + 1) % 3]]; if (x !== y) { const ek = x < y ? x * 1e7 + y : y * 1e7 + x, q = edges.get(ek); if (q) q.push(n); else edges.set(ek, [A, B, n]); } }
      }
    }
    for (let i = 0; i < N; i++) {
      const p = g.v[i], o = norm(on[weld[i]]), q = i * STRIDE;
      f[q / 4] = p[0]; f[q / 4 + 1] = p[1]; f[q / 4 + 2] = p[2];
      for (let k = 0; k < 3; k++) { b[q + 12 + k] = packN(p[3 + k]); b[q + 16 + k] = packN(o[k]); u[q + 20 + k] = clamp(p[6 + k]) * 255; }
      b[q + 19] = packN(clamp(p[12] / 2)); u[q + 23] = p[9]; f[q / 4 + 6] = p[10]; f[q / 4 + 7] = p[11];
    }
    this.vbo = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const ia = N > 65535 ? new Uint32Array(I) : new Uint16Array(I); this.itype = N > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    this.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ia, gl.STATIC_DRAW); this.count = I.length;
    /* strokes */
    const S = g.seg.slice(), cut = cos(38 * DEG);
    for (const [A, B, n, m] of edges.values()) if (!m || dot(n, m) < cut) S.push([A[0], A[1], A[2], B[0], B[1], B[2], g.pen]);
    this.lines = S.length ? new Strokes(S) : null; this.vaos = new Map();
  }
  vao(inst) {
    let v = this.vaos.get(inst); if (v) return v;
    v = gl.createVertexArray(); gl.bindVertexArray(v); bindMeshAttribs(this.vbo); if (inst) bindInstanceAttribs(inst.buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null);
    this.vaos.set(inst, v); return v;
  }
  draw(inst) {
    if (inst && !inst.n) return; gl.bindVertexArray(this.vao(inst));
    inst ? gl.drawElementsInstanced(gl.TRIANGLES, this.count, this.itype, 0, inst.n) : gl.drawElements(gl.TRIANGLES, this.count, this.itype, 0);
  }
}
/* Pen strokes: each segment becomes a screen-space quad. 0: a + width · 1: b + end · 2: side */
class Strokes {
  constructor(S, dynamic) {
    this.n = S.length; const d = new Float32Array(S.length * 4 * 9), ia = new Uint32Array(S.length * 6);
    S.forEach((s, i) => { for (let k = 0; k < 4; k++) d.set([s[0], s[1], s[2], s[6], s[3], s[4], s[5], k > 1 ? 1 : 0, k & 1 ? 1 : -1], (i * 4 + k) * 9); ia.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); });
    this.data = d; gl.bindVertexArray(null);
    this.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, d, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    this.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ia, gl.STATIC_DRAW); this.vaos = new Map();
  }
  set(i, a, b) { const d = this.data; for (let k = 0; k < 4; k++) { const o = (i * 4 + k) * 9; d[o] = a[0]; d[o + 1] = a[1]; d[o + 2] = a[2]; d[o + 4] = b[0]; d[o + 5] = b[1]; d[o + 6] = b[2]; } }
  upload() { gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data); }
  vao(inst) {
    let v = this.vaos.get(inst); if (v) return v; v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 16); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 32);
    if (inst) bindInstanceAttribs(inst.buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null); this.vaos.set(inst, v); return v;
  }
  draw(inst) {
    if (inst && !inst.n) return; gl.bindVertexArray(this.vao(inst));
    inst ? gl.drawElementsInstanced(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_INT, 0, inst.n) : gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_INT, 0);
  }
}
/* A closed tube whose rings are rewritten every frame: neck, legs, scarf, pouch, bill. */
class Limb {
  constructor(rings, sides, color, mat = 'matte', weight = 1) {
    this.R = rings; this.S = sides; const N = rings * (sides + 1) + 2; this.N = N;
    this.pos = new Float32Array(N * 3); this.nrm = new Float32Array(N * 3); this.buf = new ArrayBuffer(N * STRIDE); this.f = new Float32Array(this.buf); this.b = new Int8Array(this.buf); const u = new Uint8Array(this.buf), c = hex(color);
    for (let i = 0; i < N; i++) { const q = i * STRIDE; for (let k = 0; k < 3; k++) u[q + 20 + k] = c[k] * 255; u[q + 23] = MAT[mat]; this.b[q + 19] = packN(clamp(weight / 2)); const r = floor(i / (sides + 1)), s = i % (sides + 1); this.f[q / 4 + 6] = i >= N - 2 ? 0 : s / sides; this.f[q / 4 + 7] = i === N - 2 ? 0 : i === N - 1 ? 1 : r / (rings - 1); }
    const I = []; for (let r = 0; r < rings - 1; r++) for (let s = 0; s < sides; s++) { const a = r * (sides + 1) + s, b = a + sides + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    for (let s = 0; s < sides; s++) { I.push(N - 2, s + 1, s); const o = (rings - 1) * (sides + 1); I.push(N - 1, o + s, o + s + 1); }
    gl.bindVertexArray(null); this.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, this.buf, gl.DYNAMIC_DRAW);
    this.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); this.count = I.length;
    this.v = gl.createVertexArray(); gl.bindVertexArray(this.v); bindMeshAttribs(this.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bindVertexArray(null);
  }
  put(r, s, x, y, z) { const o = (r * (this.S + 1) + s) * 3, p = this.pos; p[o] = x; p[o + 1] = y; p[o + 2] = z; if (s === 0) { const q = o + this.S * 3; p[q] = x; p[q + 1] = y; p[q + 2] = z; } }
  /* ring r: centre, side axis, up axis, half-width, half-height above, half-height below */
  oval(r, c, S, U, w, h, d = h, sq = 1) {
    for (let s = 0; s < this.S; s++) { const a = TAU * s / this.S; let x = cos(a), y = sin(a); if (sq !== 1) { x = sign(x) * pow(abs(x), sq); y = sign(y) * pow(abs(y), sq); } const k = y > 0 ? h : d; this.put(r, s, c[0] + S[0] * w * x + U[0] * k * y, c[1] + S[1] * w * x + U[1] * k * y, c[2] + S[2] * w * x + U[2] * k * y); }
  }
  finish() {
    const { R, S, pos: p, nrm: n, f, b, N } = this, W = S + 1;
    for (const [cap, r] of [[N - 2, 0], [N - 1, R - 1]]) { let x = 0, y = 0, z = 0; for (let s = 0; s < S; s++) { const o = (r * W + s) * 3; x += p[o]; y += p[o + 1]; z += p[o + 2]; } p[cap * 3] = x / S; p[cap * 3 + 1] = y / S; p[cap * 3 + 2] = z / S; }
    for (let r = 0; r < R; r++) for (let s = 0; s <= S; s++) {
      const a = (min(r + 1, R - 1) * W + s) * 3, e = (max(r - 1, 0) * W + s) * 3, c = (r * W + (s + 1 > S ? 1 : s + 1)) * 3, d = (r * W + (s === 0 ? S - 1 : s - 1)) * 3;
      const ax = p[a] - p[e], ay = p[a + 1] - p[e + 1], az = p[a + 2] - p[e + 2], cx = p[c] - p[d], cy = p[c + 1] - p[d + 1], cz = p[c + 2] - p[d + 2];
      let x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax; const l = hypot(x, y, z) || 1, o = (r * W + s) * 3; n[o] = x / l; n[o + 1] = y / l; n[o + 2] = z / l;
    }
    for (const [cap, r, q] of [[N - 2, 0, 1], [N - 1, R - 1, R - 2]]) { const i = r * W * 3, x = p[cap * 3] - (p[q * W * 3] + p[(q * W + (S >> 1)) * 3]) / 2, y = p[cap * 3 + 1] - (p[q * W * 3 + 1] + p[(q * W + (S >> 1)) * 3 + 1]) / 2, z = p[cap * 3 + 2] - (p[q * W * 3 + 2] + p[(q * W + (S >> 1)) * 3 + 2]) / 2, l = hypot(x, y, z) || 1; n[cap * 3] = x / l; n[cap * 3 + 1] = y / l; n[cap * 3 + 2] = z / l; }
    for (let i = 0; i < N; i++) { const o = i * 3, q = i * 8, k = i * STRIDE; f[q] = p[o]; f[q + 1] = p[o + 1]; f[q + 2] = p[o + 2]; b[k + 12] = b[k + 16] = packN(n[o]); b[k + 13] = b[k + 17] = packN(n[o + 1]); b[k + 14] = b[k + 18] = packN(n[o + 2]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf);
  }
  draw() { gl.bindVertexArray(this.v); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); }
}
