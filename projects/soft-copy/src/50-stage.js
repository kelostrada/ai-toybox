/* ═══ 5. The stage ════════════════════════════════════════════════════════════
   One long sheet of coloured paper, one sun, one soft sky.                    */

class Threads { // a batch of loose threads
  constructor(max) {
    this.data = new Float32Array(max * 13); this.n = 0; this.max = max;
    const strip = []; for (let i = 0; i <= 12; i++) strip.push(i / 12, -1, i / 12, 1);
    const quad = makeBuffer(new Float32Array(strip)); this.buf = makeBuffer(this.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    this.vao = makeVao(this.buf, [[1, 3, 1], [2, 3, 1], [3, 3, 1], [4, 4, 1]]);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }
  clear() { this.n = 0; }
  add(ax, ay, az, bx, by, bz, c, r, kind = 1, wob = 0, ph = 0) {
    if (this.n >= this.max) return; const d = this.data; let o = this.n++ * 13;
    d[o++] = ax; d[o++] = ay; d[o++] = az; d[o++] = bx; d[o++] = by; d[o++] = bz; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = r; d[o++] = wob; d[o++] = ph; d[o] = kind;
  }
  upload() { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 13); }
  draw() { if (!this.n) return; gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 26, this.n); }
}

const FLOOR = -0.46, WALL = -4.2, STILL = m4.id();
const loose = c => ({ uMove: c.move || STILL, uScraps: T_SCRAPS, uScrap: c.scrap || 0 });

class Stage {
  constructor(canvas) {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas;
    this.solid = makeProgram('solid', SOLID_VS, SOLID_FS);
    this.thread = makeProgram('thread', THREAD_VS, THREAD_FS);
    this.clothP = makeProgram('cloth', CLOTH_VS, CLOTH_FS);
    this.solidD = makeProgram('solidD', SOLID_VS, DEPTH_FS);
    this.threadD = makeProgram('threadD', THREAD_VS, DEPTH_FS);
    this.clothD = makeProgram('clothD', CLOTH_VS, CLOTH_DEPTH_FS);
    this.sun = this.shadow(2048, T_SUN, T_SUNRAW); this.sky = this.shadow(1024, T_SKY);
    this.paper = this.makePaper();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  shadow(size, unit, rawUnit) {
    const t = makeTexture(unit, size, size, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, { filter: gl.LINEAR });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    if (rawUnit !== undefined) { // the same map again, read as plain numbers
      gl.activeTexture(gl.TEXTURE0 + rawUnit); gl.bindTexture(gl.TEXTURE_2D, t);
      const s = gl.createSampler(); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(s, p, gl.NEAREST);
      gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.NONE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindSampler(rawUnit, s);
    }
    return { fbo: makeTarget([], t), size };
  }
  makePaper() { // floor, a smooth sweep, then wall
    const s = new Shape(), prof = [[FLOOR, 7, 1, 0]], R = 1.6;
    for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; prof.push([FLOOR + R - R * Math.cos(a), WALL + R - R * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    prof.push([14, WALL, 0, 1]);
    s.grid(prof.length - 1, 1, (u, v, a, b) => { const [y, z, ny, nz] = prof[a]; return [[b ? 24 : -24, y, z], [0, ny, nz]]; }, PAPER, true);
    return s.done();
  }
  resize(scale) {
    const w = Math.max(1, Math.round(this.canvas.clientWidth * scale)), h = Math.max(1, Math.round(this.canvas.clientHeight * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }
  /* view: {eye, at, fov, shift:[x,y]}, light: {sun, sky, ...}, scene: {solids:[[shape, matrix, slots?]], threads:[], cloth:{vao,count,slide,...}} */
  lightMatrix(dir, centre, half, depth) {
    const eye = v3.add(centre, v3.mul(dir, depth * .5)), up = Math.abs(dir[1]) > .9 ? [0, 0, -1] : [0, 1, 0];
    return m4.mul(m4.ortho(-half[0], half[0], -half[1], half[1], 0, depth), m4.look(eye, centre, up));
  }
  casters(scene, vp, dir, cloth) {
    this.solidD.use({ uVP: vp });
    for (const [shape, m, , opt] of scene.solids) { if (opt?.noShadow) continue; this.solidD.use({ uModel: m }); gl.bindVertexArray(shape.vao); gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_INT, 0); }
    this.threadD.use({ uVP: vp, uEye: [...dir, 0], uPx: 0 }); for (const t of scene.threads) if (!t.noShadow) t.draw();
    for (const c of scene.cloths) { this.clothD.use({ ...cloth.uniforms(), uVP: vp, uSlide: c.slide || 0, uHoles: T_HOLES, uHoley: c.holes ? 1 : 0, uHoleScale: c.holeScale || [1, 1], ...loose(c) }); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0); }
  }
  draw(view, light, scene, cloth, target = null) {
    cloth.flush();
    const W = target ? target.w : this.canvas.width, H = target ? target.h : this.canvas.height;
    const V = m4.look(view.eye, view.at, view.up), PR = view.ortho ? m4.ortho(...view.ortho) : m4.persp(view.fov, W / H, .3, 40, ...(view.shift || [0, 0]));
    const vp = this.vp = m4.mul(PR, V), eye = view.ortho ? [...v3.norm(v3.sub(view.eye, view.at)), 0] : [...view.eye, 1];
    const lampOn = light.byLamp, sunVP = lampOn ? m4.mul(m4.persp(2.72, 1, .07, 9), m4.look(light.lamp.slice(0, 3), v3.add(light.lamp.slice(0, 3), [0, 0, -1]))) : this.lightMatrix(light.sun, light.centre, light.half, 12), skyVP = this.lightMatrix(light.sky, light.centre, light.half, 12);
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 3);
    for (const [map, m, d] of [[this.sun, sunVP, lampOn ? [0, 0, 1] : light.sun], [this.sky, skyVP, light.sky]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, map.fbo); gl.viewport(0, 0, map.size, map.size); gl.clear(gl.DEPTH_BUFFER_BIT); this.casters(scene, m, d, cloth);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null); gl.viewport(0, 0, W, H);
    const bg = light.paper; gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const k = 1 / (2 * light.half[0]);
    const lit = {
      uVP: vp, uEye: eye, uSunDir: light.sun, uSunCol: light.sunCol, uSkyDir: light.sky, uSkyCol: light.skyCol, uBounce: light.bounce, uSunVP: sunVP, uSkyVP: skyVP,
      uSoft: [light.spread * 12 * k, .0011, .065 * k * 2, light.skySize * k], uSunMap: T_SUN, uSunRaw: T_SUNRAW, uSkyMap: T_SKY, uExposure: light.exposure, uLamp: light.lamp || [0, 0, 0, 0], uLampCol: light.lampCol || [0, 0, 0], uByLamp: lampOn ? 1 : 0,
    };
    this.solid.use({ ...lit, uPool: light.pool, uSlots: light.slots, uModel: m4.id() });
    gl.bindVertexArray(this.paper.vao); gl.drawElements(gl.TRIANGLES, this.paper.count, gl.UNSIGNED_INT, 0);
    for (const [shape, m, slots] of scene.solids) { this.solid.use({ uModel: m, uSlots: slots || light.slots }); gl.bindVertexArray(shape.vao); gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_INT, 0); }
    this.thread.use({ ...lit, uPx: view.ortho ? 0 : 2 * Math.tan(view.fov / 2) / H * .9 }); for (const t of scene.threads) t.draw();
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (const c of scene.cloths) {
      this.clothP.use({ ...lit, ...cloth.uniforms(), uFlip: 1, uSlide: c.slide || 0, uHoles: T_HOLES, uHoley: c.holes ? 1 : 0, uHoleScale: c.holeScale || [1, 1], uMark: c.mark || [0, 0, 0, 0], uThin: c.thin || 0, ...loose(c) });
      gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(null);
  }
  ray(x, y) { // CSS pixel -> eye and direction, scaled so that eye + dir * w lies w in front of the camera
    const i = m4.inv(this.vp), nx = x / this.canvas.clientWidth * 2 - 1, ny = 1 - y / this.canvas.clientHeight * 2, a = m4.apply(i, [nx, ny, -1]), b = m4.apply(i, [nx, ny, 1]);
    const p = [0, 1, 2].map(k => a[k] / a[3]), q = [0, 1, 2].map(k => b[k] / b[3]), d = v3.sub(q, p), wp = m4.apply(this.vp, p)[3], wq = m4.apply(this.vp, q)[3], dir = v3.mul(d, 1 / (wq - wp));
    return { eye: v3.sub(p, v3.mul(dir, wp)), dir };
  }
  project(p) { // world point -> CSS pixels in the canvas
    const c = m4.apply(this.vp, p); return [(c[0] / c[3] * .5 + .5) * this.canvas.clientWidth, (.5 - c[1] / c[3] * .5) * this.canvas.clientHeight, c[3]];
  }
}
