/* ═══ 9. The washing line ═════════════════════════════════════════════════════
   Finished cloth is hung sideways, so the text runs left to right again. It is
   a sheet of points held together by lengths that must not change, pegged at
   the top and blown about by a little wind.                                   */

const LINE_Y = 4.95, LINE_Z = WALL + .82;

class WashLine {
  constructor() {
    const peg = new Shape();
    for (const s of [-1, 1]) {
      peg.box([0, .012, s * .017], [.021, .098, .0125], .007, WOOD, m4.rotX(s * -.055));
      peg.box([0, .078, s * .0245], [.021, .034, .0125], .007, WOOD, m4.rotX(s * .13));
    }
    peg.roller([0, .030, 0], .0165, .027, METAL);
    this.peg = peg.done(); this.threads = new Threads(1600); this.rope = new Threads(80); this.rope.noShadow = true; this.holes = null; this.gust = 0; this.time = 0; this.grab = null; this.calm = false;
    this.wind = 1;
  }
  hang(rows) {
    this.rows = rows; this.len = rows * ROW; const H = 2 + MARGIN * 2 * PITCH, gap = Math.max(.058, this.len / 150);
    const nx = this.nx = Math.max(8, Math.round(this.len / gap)) + 1, ny = this.ny = Math.round(H / Math.max(gap, .058)) + 1, n = nx * ny;
    this.dx = this.len / (nx - 1); this.dy = H / (ny - 1); this.height = H;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.v = new Float32Array(n * 11);
    // pegs: one every so often, always one at each end
    const count = Math.max(2, Math.round(this.len / .78) + 1); this.pins = [];
    for (let k = 0; k < count; k++) { const c = Math.round(k / (count - 1) * (nx - 1 - 2)) + 1; this.pins.push({ i: c, u: c / (nx - 1) }); }
    this.span = this.len * .972; this.open = 0; this.age = 0;
    // it arrives bunched up at one end and is drawn out along the line like a curtain
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const o = (j * nx + i) * 3; this.p[o] = this.pinX(i / (nx - 1), 0) + Math.sin(i * 1.3) * .012; this.p[o + 1] = LINE_Y - .03 - j * this.dy; this.p[o + 2] = LINE_Z + Math.sin(i * 1.15) * .13;
    }
    this.q.set(this.p);
    const idx = []; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    if (this.vb) { gl.deleteBuffer(this.vb); gl.deleteBuffer(this.ib); gl.deleteVertexArray(this.vao); }
    this.vb = makeBuffer(this.v, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.ib = makeBuffer(new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER);
    this.vao = makeVao(this.vb, [[0, 3], [1, 3], [2, 3], [3, 2]], this.ib); this.count = idx.length;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = (j * nx + i) * 11; this.v[o + 9] = -MARGIN + j / (ny - 1) * (ENDS + 2 * MARGIN); this.v[o + 10] = i / (nx - 1) * rows; }
    this.tassel = Array.from({ length: ENDS * 2 }, () => [0, 0, 0, 0]);
    this.acc = 0;
  }
  ropeY(x) { const h = Math.max(this.span * .5, 1) + 2; return LINE_Y - .16 * (1 - (x / h) ** 2); }
  pinX(u, open) { return mix((u * .16 - .5) * this.span, (u - .5) * this.span, open); }
  settle(secs) { for (let t = 0; t < secs; t += 1 / 60) this.update(1 / 60); }
  update(dt) {
    this.acc = Math.min(this.acc + dt, 1 / 20); const h = 1 / 120;
    while (this.acc >= h) { this.acc -= h; this.step(h); }
    this.mesh();
  }
  step(h) {
    const { p, q, nx, ny } = this; this.time += h; this.age += h; const t = this.time;
    this.open = this.calm ? 1 : easeOut((this.age - .15) / 1.35);
    this.gust *= 1 - h * .9;
    const w = this.calm ? 0 : this.wind, drag = 1 - h * 1.5, g = 7.5 * h * h;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i, o = a * 3, l = i > 0 ? o - 3 : o, r = i < nx - 1 ? o + 3 : o, u = j > 0 ? o - nx * 3 : o, d = j < ny - 1 ? o + nx * 3 : o;
      // wind pushes along the normal of each patch of cloth
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      let nxx = ay * bz - az * by, nyy = az * bx - ax * bz, nzz = ax * by - ay * bx; const m = 1 / (Math.hypot(nxx, nyy, nzz) || 1); nxx *= m; nyy *= m; nzz *= m;
      const x = p[o], y = p[o + 1], wave = Math.sin(x * 1.15 - t * 1.55 + y * .7) + .6 * Math.sin(x * 2.3 - t * 2.35 + 1.7 + y * 1.6) + .35 * Math.sin(x * .45 - t * .62);
      const wx = (.55 + .35 * Math.sin(t * .31)) * w, wz = (wave * .62 + .18 + this.gust * 2.2 * Math.sin(x * .8 + t * 3.1)) * w, f = (nxx * wx + nzz * wz) * 4.6 * h * h;
      for (let k = 0; k < 3; k++) { const v = (p[o + k] - q[o + k]) * drag; q[o + k] = p[o + k]; p[o + k] += v + (k === 0 ? nxx : k === 1 ? nyy : nzz) * f; }
      p[o + 1] -= g;
    }
    const link = (a, b, rest, k) => {
      const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (d - rest) / d * .5 * k;
      p[A] += x * f; p[A + 1] += y * f; p[A + 2] += z * f; p[B] -= x * f; p[B + 1] -= y * f; p[B + 2] -= z * f;
    };
    const { dx, dy } = this, dg = Math.hypot(dx, dy);
    for (let it = 0; it < 9; it++) {
      const flip = it & 1;
      for (let jj = 0; jj < ny; jj++) { const j = flip ? ny - 1 - jj : jj; for (let i = 0; i < nx; i++) {
        const a = j * nx + i;
        if (i < nx - 1) link(a, a + 1, dx, 1);
        if (j < ny - 1) link(a, a + nx, dy, 1);
        if (it % 3 === 0) {
          if (i < nx - 1 && j < ny - 1) { link(a, a + nx + 1, dg, .5); link(a + 1, a + nx, dg, .5); }
          if (i < nx - 2) link(a, a + 2, dx * 2, .16); if (j < ny - 2) link(a, a + nx * 2, dy * 2, .10);
        }
      } }
      for (const s of this.pins) {
        const x = this.pinX(s.u, this.open), y = this.ropeY(x) - .02;
        for (const [o2, k] of [[0, 1], [-1, .9], [1, .9]]) { const o = (s.i + o2) * 3; if (s.i + o2 < 0 || s.i + o2 >= nx) continue; p[o] = mix(p[o], x + o2 * dx * .99, k); p[o + 1] = mix(p[o + 1], y - Math.abs(o2) * .004, k); p[o + 2] = mix(p[o + 2], LINE_Z, k); }
        s.x = x; s.y = y;
      }
      if (this.grab) { // a hand on the cloth
        const G = this.grab; for (const [a, k] of G.near) { const o = a * 3; for (let c = 0; c < 3; c++) p[o + c] = mix(p[o + c], G.to[c] + G.off[a][c], k); }
      }
    }
    for (let o = 2; o < p.length; o += 3) if (p[o] < WALL + .03) { p[o] = WALL + .03; }
  }
  mesh() {
    const { p, v, nx, ny } = this;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i, o = a * 3, z = a * 11, l = i > 0 ? o - 3 : o, r = i < nx - 1 ? o + 3 : o, u = j > 0 ? o - nx * 3 : o, d = j < ny - 1 ? o + nx * 3 : o;
      let tx = p[d] - p[u], ty = p[d + 1] - p[u + 1], tz = p[d + 2] - p[u + 2]; const bx = p[r] - p[l], by = p[r + 1] - p[l + 1], bz = p[r + 2] - p[l + 2];
      let x = ty * bz - tz * by, y = tz * bx - tx * bz, w = tx * by - ty * bx; const m = 1 / (Math.hypot(x, y, w) || 1), s = 1 / (Math.hypot(tx, ty, tz) || 1);
      v[z] = p[o]; v[z + 1] = p[o + 1]; v[z + 2] = p[o + 2]; v[z + 3] = x * m; v[z + 4] = y * m; v[z + 5] = w * m; v[z + 6] = tx * s; v[z + 7] = ty * s; v[z + 8] = tz * s;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v);
  }
  at(U, V) { // point on the cloth for warp thread U, row V
    const fx = clamp(V / this.rows) * (this.nx - 1), fy = clamp((U + MARGIN) / (ENDS + 2 * MARGIN)) * (this.ny - 1), i = Math.min(fx | 0, this.nx - 2), j = Math.min(fy | 0, this.ny - 2), a = fx - i, b = fy - j, p = this.p, o = (j * this.nx + i) * 3, d = this.nx * 3;
    return [0, 1, 2].map(k => mix(mix(p[o + k], p[o + 3 + k], a), mix(p[o + d + k], p[o + d + 3 + k], a), b));
  }
  // what is under the pointer: a point in the page -> warp thread, row and world position
  pick(x, y, stage) {
    const { nx, ny, p } = this, s = this.scr = this.scr && this.scr.length === nx * ny * 3 ? this.scr : new Float32Array(nx * ny * 3);
    for (let a = 0; a < nx * ny; a++) { const q = stage.project([p[a * 3], p[a * 3 + 1], p[a * 3 + 2]]); s[a * 3] = q[0]; s[a * 3 + 1] = q[1]; s[a * 3 + 2] = q[2]; }
    let best = null; const tri = (a, b, c, i, j, up) => {
      const A = a * 3, B = b * 3, C = c * 3, x0 = s[A], y0 = s[A + 1], x1 = s[B] - x0, y1 = s[B + 1] - y0, x2 = s[C] - x0, y2 = s[C + 1] - y0, D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-6) return;
      const u = ((x - x0) * y2 - x2 * (y - y0)) / D, v = (x1 * (y - y0) - (x - x0) * y1) / D; if (u < 0 || v < 0 || u + v > 1) return;
      const w = s[A + 2] * (1 - u - v) + s[B + 2] * u + s[C + 2] * v; if (best && best.w <= w) return;
      const fx = up ? i + u : i + 1 - v, fy = up ? j + v : j + 1 - u; // up: a,b(right),c(down); else d,c.. see calls
      best = { w, V: fx / (nx - 1) * this.rows, U: -MARGIN + fy / (ny - 1) * (ENDS + 2 * MARGIN), world: [0, 1, 2].map(k => p[A + k] * (1 - u - v) + p[B + k] * u + p[C + k] * v) };
    };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; tri(a, a + 1, a + nx, i, j, true); tri(a + nx + 1, a + 1, a + nx, i, j, false); }
    return best;
  }
  hold(hit) { // take hold of the cloth around a point
    const near = [], off = {}, { p, nx, ny } = this;
    for (let a = nx; a < nx * ny; a++) { const o = a * 3, d = Math.hypot(p[o] - hit.world[0], p[o + 1] - hit.world[1], p[o + 2] - hit.world[2]); if (d < .20) { near.push([a, .55 * (1 - d / .20) + .08]); off[a] = [p[o] - hit.world[0], p[o + 1] - hit.world[1], p[o + 2] - hit.world[2]]; } }
    this.grab = near.length ? { near, off, to: hit.world.slice(), w: hit.w } : null;
  }
  scene(warp, slots, night = 0) {
    const T = this.threads, K = this.rope; T.clear(); K.clear(); const L = this.span / 2 + 9, rope = [.80, .77, .70], n = 64;
    for (let k = 0; k < n; k++) { const a = mix(-L, L, k / n), b = mix(-L, L, (k + 1) / n); K.add(a, this.ropeY(a), LINE_Z, b, this.ropeY(b), LINE_Z, rope, .0135, 1); } K.upload();
    // fringe: the cut ends of the warp, hanging off the two short sides
    const t = this.time, r = PITCH * .34;
    for (let side = 0; side < 2; side++) for (let e = 0; e < ENDS; e++) {
      if (this.holes?.any && this.holes.gone(side ? this.rows - 1 : 0, e)) continue; const a = this.at(e + .5, side ? this.rows : 0), b = this.at(e + .5, side ? this.rows - 3 : 3), out = v3.norm(v3.sub(a, b)), s = this.tassel[side * ENDS + e], k = Math.sin(e * 12.9898) * 43758.5453, rnd = k - Math.floor(k);
      const lag = s[3] ? .16 : 1; const sway = this.calm ? 0 : .010 * Math.sin(t * 2.1 + e * .21) + .006 * Math.sin(t * 3.7 + e * .7);
      const want = [a[0] + out[0] * .055 + (rnd - .5) * .022, a[1] - .135 - rnd * .035, a[2] + out[2] * .05 + (rnd - .5) * .05 + sway]; for (let c = 0; c < 3; c++) s[c] = mix(s[c], want[c], lag); s[3] = 1;
      const m = [a[0] + out[0] * .040, a[1] + out[1] * .04 - .018, a[2] + out[2] * .04]; const f = 1 - .10 * rnd;
      T.add(a[0], a[1], a[2], m[0], m[1], m[2], warp, r, 1); T.add(m[0], m[1], m[2], s[0], s[1], s[2], warp.map(v => v * f), r, 1);
    }
    T.upload();
    const solids = this.pins.map((s, k) => [this.peg, chain(m4.move(s.x, s.y + .005, LINE_Z), m4.rotZ(Math.sin(k * 7.3) * .06), m4.rotY(Math.sin(k * 3.1) * .10))]);
    return { solids, threads: [T, K], cloths: [{ vao: this.vao, count: this.count, slide: 0, thin: 1, mark: this.mark, holes: !!this.holes?.any, holeScale: this.holeScale }, ...(this.holes?.scraps || []).map(s => ({ vao: s.vao, count: s.count, thin: 1, scrap: s.id, move: s.move }))] };
  }
}
