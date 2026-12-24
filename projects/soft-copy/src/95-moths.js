/* ═══ 10. Moths ═══════════════════════════════════════════════════════════════
   The lights go out and your pointer becomes a lamp. Moths come to it, settle
   on the cloth and eat. (Strictly, grown clothes moths avoid the light and
   never eat. It is their children who go for the wool. These ones are in a
   hurry.)

   Holes live in a small map, a few points per thread, that both the picture and
   the reading use. What the moths have eaten is really gone.                 */

const HU = 3, HV = 4; // hole map points per warp thread, per row

class Holes {
  constructor(line) {
    const rows = this.rows = line.rows; this.line = line; this.pegs = line.pins.map(p => p.u * rows); this.scraps = []; this.ids = new Uint8Array(ENDS * rows); this.id = 0; this.w = ENDS * HU; this.h = rows * HV; this.map = new Uint8Array(this.w * this.h); this.any = false; this.share = 0;
    if (Holes.tex) gl.deleteTexture(Holes.tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.tex = Holes.tex = makeTexture(T_HOLES, this.w, this.h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.map);
    if (Holes.idTex) gl.deleteTexture(Holes.idTex); this.idTex = Holes.idTex = makeTexture(T_SCRAPS, ENDS, rows, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.ids, { filter: gl.NEAREST });
    this.count = 0;
  }
  cedar(U, V) { return U < 8 && this.pegs.some(p => Math.hypot(U, (V - p) * ASPECT) < 8); } // moths cannot stand the pegs
  bite(U, V, r, seed) {
    const cx = U * HU, cy = V * HV, R = r * HU, x0 = Math.max(0, Math.floor(cx - R * 1.4 - 2)), x1 = Math.min(this.w, Math.ceil(cx + R * 1.4 + 2)), ry = R * HV / HU / ASPECT, y0 = Math.max(0, Math.floor(cy - ry * 1.4 - 2)), y1 = Math.min(this.h, Math.ceil(cy + ry * 1.4 + 2));
    if (x0 >= x1 || y0 >= y1) return;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = (x + .5 - cx) / R, dy = (y + .5 - cy) / ry, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), edge = 1 + .07 * Math.sin(a * 2 + seed) + .07 * Math.sin(a * 3 + seed * 1.9) + .05 * Math.sin(a * 7 + seed * 2.7), m = Math.round(clamp((edge - d) * R / 4 + .5) * 255), o = y * this.w + x;
      if (m > this.map[o] && !(x < 8 * HU && this.cedar(x / HU, y / HV))) { if (this.map[o] <= 140 && m > 140) this.count++; this.map[o] = m; }
    }
    this.upload(y0, y1); this.any = true; this.share = this.count / this.map.length;
  }
  upload(y0 = 0, y1 = this.h) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE0 + T_HOLES); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, this.w, y1 - y0, gl.RED, gl.UNSIGNED_BYTE, this.map, y0 * this.w); }
  mend(k) { let any = false; for (let i = 0; i < this.map.length; i++) if (this.map[i]) { this.map[i] = Math.max(0, this.map[i] * k - 2); if (this.map[i] > 60) any = true; } this.upload(); return any; }
  // Anything no longer joined to a peg by at least one thread comes down.
  cutLoose() {
    const { rows } = this, n = rows * ENDS, seen = new Uint8Array(n), q = new Int32Array(n), gone = i => this.gone(i / ENDS | 0, i % ENDS), out = [];
    const flood = seeds => { let a = 0, b = 0; for (const s of seeds) if (!seen[s] && !gone(s)) { seen[s] = 1; q[b++] = s; } while (a < b) { const i = q[a++], e = i % ENDS; for (const j of [e > 0 ? i - 1 : -1, e < ENDS - 1 ? i + 1 : -1, i - ENDS, i + ENDS]) if (j >= 0 && j < n && !seen[j] && !gone(j)) { seen[j] = 1; q[b++] = j; } } return q.slice(0, b); };
    flood(this.pegs.flatMap(p => [-2, -1, 0, 1, 2].flatMap(d => [0, 1, 2].map(e => clamp(Math.round(p) + d, 0, rows - 1) * ENDS + e))));
    const held = seen.slice(); for (let i = 0; i < n; i++) if (!seen[i] && !gone(i)) out.push(flood([i]));
    const wipe = c => { let did = false; const r = c / ENDS | 0, e = c % ENDS; for (let y = r * HV; y < (r + 1) * HV; y++) for (let x = e * HU; x < (e + 1) * HU; x++) { const o = y * this.w + x; if (this.map[o] < 255) { if (this.map[o] <= 140) this.count++; this.map[o] = 255; did = true; } } return did; };
    // fluff at the edge of old holes goes too, once there is no cloth beside it
    let fluff = false; for (let i = 0; i < n; i++) if (!held[i]) { const e = i % ENDS; let by = false; for (let a = -1; a <= 1 && !by; a++) for (let b = -1; b <= 1; b++) { const j = i + a * ENDS + b; if (e + b >= 0 && e + b < ENDS && j >= 0 && j < n && held[j]) { by = true; break; } } if (!by && gone(i) && wipe(i)) fluff = true; }
    if (!out.length) { if (fluff) this.upload(); return 0; }
    let big = 0; for (const cells of out) {
      if (cells.length > 14 && this.scraps.length < 24) { this.scraps.push(this.scrap(cells)); big = Math.max(big, cells.length); }
      cells.forEach(wipe);
    }
    this.upload(); this.uploadIds(); this.share = this.count / this.map.length; return big;
  }
  uploadIds() { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE0 + T_SCRAPS); gl.bindTexture(gl.TEXTURE_2D, this.idTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ENDS, this.rows, gl.RED, gl.UNSIGNED_BYTE, this.ids); }
  scrap(cells) { // a copy of that bit of the sheet as it hangs now, free to fall
    const L = this.line, id = this.id = this.id % 250 + 1; let r0 = 1e9, r1 = 0, e0 = 1e9, e1 = 0; for (const c of cells) { const r = c / ENDS | 0, e = c % ENDS; this.ids[c] = id; r0 = Math.min(r0, r); r1 = Math.max(r1, r); e0 = Math.min(e0, e); e1 = Math.max(e1, e); }
    const col = r => r / L.rows * (L.nx - 1), row = e => (e + MARGIN) / (ENDS + 2 * MARGIN) * (L.ny - 1), i0 = Math.floor(col(r0)), i1 = Math.min(L.nx - 1, Math.ceil(col(r1 + 1))), j0 = Math.floor(row(e0 - (e0 ? 0 : MARGIN))), j1 = Math.min(L.ny - 1, Math.ceil(row(e1 + 1 + (e1 === ENDS - 1 ? MARGIN : 0)))), v = [], ix = [], w = i1 - i0 + 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (j * L.nx + i) * 11; v.push(...L.v.subarray(o, o + 11)); if (i < i1 && j < j1) { const a = (j - j0) * w + i - i0; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
    const vb = makeBuffer(new Float32Array(v)), ib = makeBuffer(new Uint32Array(ix), gl.ELEMENT_ARRAY_BUFFER), size = cells.length, rnd = () => Math.random() * 2 - 1;
    return { id, cells, vb, ib, vao: makeVao(vb, [[0, 3], [1, 3], [2, 3], [3, 2]], ib), count: ix.length, at: L.at((e0 + e1 + 1) / 2, (r0 + r1 + 1) / 2), t: 0, spin: v3.mul([rnd(), rnd() * .7, rnd()], 2.4 / Math.sqrt(1 + size / 500)), drift: rnd() * .25, sway: Math.random() * 6, top: 2.1 + Math.min(1.6, size / 1500) };
  }
  fall(dt) {
    for (const s of this.scraps) {
      const t = s.t += dt, y = s.top * (t + (Math.exp(-2.6 * t) - 1) / 2.6), x = s.drift * t + .10 * (Math.sin(t * 3 + s.sway) - Math.sin(s.sway)), z = Math.min(.5, t * .35), k = Math.min(1, t * 1.4) * t;
      s.move = chain(m4.move(s.at[0] + x, s.at[1] - y, s.at[2] + z), m4.rotZ(s.spin[2] * k * .5), m4.rotX(s.spin[0] * k), m4.rotY(s.spin[1] * k), m4.move(-s.at[0], -s.at[1], -s.at[2])); s.done = y > 7;
    }
    if (this.scraps.some(s => s.done)) { for (const s of this.scraps) if (s.done) { for (const c of s.cells) if (this.ids[c] === s.id) this.ids[c] = 0; gl.deleteBuffer(s.vb); gl.deleteBuffer(s.ib); gl.deleteVertexArray(s.vao); } this.scraps = this.scraps.filter(s => !s.done); this.uploadIds(); }
  }
  gone(row, end) { return this.map[(row * HV + 2) * this.w + end * HU + 1] > 140; }
}

class Moth {
  constructor(swarm, lamp) {
    const a = Math.random() * 6.28; this.swarm = swarm; this.pos = [lamp[0] + Math.cos(a) * 2.6, lamp[1] + Math.sin(a) * 1.6 + .5, LINE_Z + .7]; this.vel = [0, 0, 0]; this.mode = 'fly'; this.t = 1.2 + Math.random() * 2.2;
    this.seed = Math.random() * 100; this.size = .050 + Math.random() * .022; this.turn = Math.random() * 6; this.flap = 0; this.up = [0, 0, 1]; this.spot = null;
  }
  update(dt, lamp, cloth, sound, night) {
    const s = this.seed, T = this.swarm.time; this.t -= dt;
    if (this.mode === 'leave') { this.vel = v3.add(this.vel, [Math.cos(s) * 5 * dt, 4.5 * dt, 1.2 * dt]); this.pos = v3.add(this.pos, v3.mul(this.vel, dt)); this.flap += dt * 62; this.turn = Math.atan2(this.vel[1], this.vel[0]); this.gone = (this.away = (this.away || 0) + dt) > 2.2; return; }
    if (this.mode === 'fly') {
      const goal = [lamp[0] + Math.sin(T * 1.9 + s) * .42 + Math.sin(T * 4.3 + s * 2) * .16, lamp[1] + Math.cos(T * 1.6 + s * 1.7) * .34 + Math.sin(T * 5.1 + s * 3) * .12, LINE_Z + .30 + .16 * Math.sin(T * 1.3 + s)];
      const pull = v3.sub(goal, this.pos), jit = [Math.sin(T * 11 + s * 5), Math.cos(T * 13 + s * 7), Math.sin(T * 9 + s)];
      this.vel = v3.add(v3.mul(this.vel, 1 - 2.4 * dt), v3.add(v3.mul(pull, 7.5 * dt), v3.mul(jit, 3.4 * dt))); this.pos = v3.add(this.pos, v3.mul(this.vel, dt));
      this.flap += dt * 62; const want = Math.atan2(this.vel[1], this.vel[0]); this.turn += Math.atan2(Math.sin(want - this.turn), Math.cos(want - this.turn)) * Math.min(1, dt * 6);
      this.up = v3.norm([Math.sin(T * 6 + s) * .5, Math.cos(T * 5 + s) * .4 - .2, 1]);
      if (this.t < 0 && night > .8) { const h = this.swarm.target(lamp); if (h) { this.spot = h; this.mode = 'land'; this.t = 1.6; } else this.t = .6; }
    } else if (this.mode === 'land') {
      const [U, V] = this.spot, at = cloth.at(U, V), to = [at[0], at[1], at[2] + .012], d = v3.sub(to, this.pos), far = Math.hypot(...d);
      this.vel = v3.add(v3.mul(this.vel, 1 - 6 * dt), v3.mul(d, 34 * dt)); this.pos = v3.add(this.pos, v3.mul(this.vel, dt)); this.flap += dt * 55; this.up = v3.norm(v3.mix(this.up, [0, 0, 1], dt * 5));
      if (far < .03 || this.t < 0) { this.mode = 'eat'; this.t = 1.3 + Math.random() * 2.1; this.r = 0; this.full = 1.8 + Math.random() ** 2 * 5 + this.swarm.appetite * (.35 + Math.random() * .75); this.turn += (Math.random() - .5); }
    } else {
      const [U, V] = this.spot, at = cloth.at(U + Math.sin(T * .9 + s) * this.r * .5, V + Math.cos(T * .7 + s) * this.r * .3); this.pos = [at[0], at[1], at[2] + .014]; this.vel = [0, .3, .8];
      this.r = Math.min(this.full, this.r + dt * (2.0 + this.swarm.appetite * .55)); cloth.holes.bite(U, V, this.r, s); this.swarm.changed = true;
      if ((this.bit = (this.bit || .1) - dt) < 0) { this.bit = .22 + sound.dice() * .5; sound.nibble(clamp((this.pos[0] - lamp[0]) * .7, -1, 1)); }
      this.flap += dt * 5; this.turn += Math.sin(T * 3 + s) * dt * .4;
      if (this.t < 0) { this.mode = 'fly'; this.t = .5 + Math.random() * 1.4; if (Math.random() < .5) sound.flutter(clamp((this.pos[0] - lamp[0]) * .6, -1, 1), .8); }
    }
  }
  matrix() { // body along +x turned to its heading, wings in the plane facing `up`
    const c = Math.cos(this.turn), n = Math.sin(this.turn), f = v3.norm([c, n, 0]), up = this.up, r = v3.norm(v3.cross(f, up)), g = v3.cross(up, r), z = this.size;
    return new Float32Array([g[0] * z, g[1] * z, g[2] * z, 0, up[0] * z, up[1] * z, up[2] * z, 0, r[0] * z, r[1] * z, r[2] * z, 0, ...this.pos, 1]);
  }
}

class Swarm {
  constructor() {
    const body = new Shape(), wing = new Shape();
    body.turned([0, 0, 0], [[-.95, 0], [-.85, .07], [-.45, .15], [0, .17], [.22, .19], [.40, .14], [.46, .11], [.60, .12], [.70, .05], [.72, 0]], WOOD, { seg: 12 });
    for (const s of [-1, 1]) body.turned([.66, .03, s * .10], [[0, .012], [.5, .007], [.52, 0]], DARK, { seg: 5, lift: x => x * .3 });
    // one side's wings, lying in the x-z plane; the other side is mirrored
    const leaf = (pts, slot, y) => { const o = v3.mul(pts.reduce((a, b) => v3.add(a, b)), 1 / pts.length), k = wing.v.length / 10; wing.vert([o[0], y + .02, o[2]], [0, 1, 0], o, slot); for (const p of pts) wing.vert([p[0], y, p[2]], [0, 1, 0], p, slot); for (let i = 0; i < pts.length; i++) wing.i.push(k, k + 1 + i, k + 1 + (i + 1) % pts.length); };
    const curve = (ctrl, n = 7) => { const out = []; for (let i = 0; i < ctrl.length; i++) { const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(d => ctrl[(i + d + ctrl.length) % ctrl.length]); for (let t = 0; t < n; t++) { const u = t / n; out.push([0, 1].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3))); } } return out.map(p => [p[0], 0, p[1]]); };
    const dot = (x, z, r) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.283) * r, 0, z + Math.sin(i / 12 * 6.283) * r]);
    leaf(curve([[-.12, .05], [-.38, .45], [-.92, .82], [-1.12, .62], [-.98, .26], [-.55, .05]]), PAPER, -.02);
    leaf(curve([[.34, .06], [.52, .60], [.60, 1.18], [.42, 1.46], [.02, 1.30], [-.30, .74], [-.16, .12]]), PAINT, 0);
    leaf(curve([[.47, .92], [.44, 1.24], [.24, 1.30], [-.06, 1.10], [-.20, .84], [.08, .98]]), METAL, .035);
    leaf(dot(.24, .66, .115), DARK, .045); leaf(dot(.26, .67, .045), PAINT, .058);
    this.body = body.done(); this.wing = wing.done(); this.list = []; this.time = 0; this.appetite = 0; this.changed = false; this.on = false; this.next = 0;
    this.slots = [linHex('#e8d6ae'), linHex('#8d6a45'), linHex('#a27a4c'), linHex('#caa873'), linHex('#dcc598'), linHex('#3a2618')].flat();
  }
  start(cloth) { this.on = true; this.cloth = cloth; this.next = .9; this.appetite = 0; if (!cloth.holes) { cloth.holes = new Holes(cloth); cloth.holeScale = [1 / ENDS, 1 / cloth.rows]; } }
  stop() { this.on = false; for (const m of this.list) m.mode = 'leave'; }
  target(lamp) { // somewhere uneaten, in the light
    const c = this.cloth; let best = null, bd = 9;
    for (let i = 0; i < 26; i++) { const U = Math.random() * ENDS, V = Math.random() * c.rows; if (U < 13 || c.holes.gone(V | 0, U | 0)) continue; const p = c.at(U, V), d = Math.hypot(p[0] - lamp[0], p[1] - lamp[1]) + Math.random() * .16; if (d < bd) { bd = d; best = [U, V]; } }
    return bd < .95 ? best : null;
  }
  update(dt, lamp, sound, night) {
    this.time += dt; this.appetite = Math.min(8, this.appetite + dt * .17);
    if (this.on && night > .6 && (this.next -= dt) < 0 && this.list.length < clamp(this.cloth.rows / 20, 5, 16)) { this.list.push(new Moth(this, lamp)); this.next = this.list.length < 4 ? .45 : 1.1; sound.flutter((Math.random() - .5) * 1.6, 1); }
    for (const m of this.list) m.update(dt, lamp, this.cloth, sound, night); this.list = this.list.filter(m => !m.gone);
    if (this.changed && (this.check = (this.check || 0) - dt) < 0) { this.check = .3; const n = this.cloth.holes.cutLoose(); if (n > 60) sound.flop(Math.min(1, n / 2500)); }
  }
  solids() {
    const out = [];
    for (const m of this.list) {
      const M = m.matrix(), a = m.mode === 'eat' ? .16 + .14 * Math.sin(m.flap) : .25 + .95 * Math.sin(m.flap);
      out.push([this.body, M, this.slots]);
      for (const s of [1, -1]) out.push([this.wing, chain(M, m4.scale(1, 1, s), m4.rotX(-a)), this.slots]);
    }
    return out;
  }
}
