/* ═══ 4. Cloth textures ═══════════════════════════════════════════════════════
   Every woven row is painted once, thread by thread, into a pair of textures.
   After that the cloth costs no more to draw than a photograph would.         */

const T_SUN = 0, T_SUNRAW = 1, T_SKY = 2, T_CELLS = 3, T_ROWS = 4, T_BAKEA = 5, T_BAKEB = 6, T_HOLES = 7, T_SCRAPS = 8;
const MARGIN = 2;                       // room at each side for the yarn to turn round
const PITCH = 2 / ENDS;                 // the cloth is 2 units wide
const ROW = PITCH * ASPECT;

class Cloth {
  constructor(px, maxRows) {
    this.px = px; this.limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 16384); this.max = maxRows = Math.min(maxRows, Math.floor(this.limit / 6)); this.cap = 0; this.rows = []; this.lo = 0; this.hi = 0;
    this.bake = makeProgram('bake', FULLSCREEN_VS, BAKE_FS);
    this.vao = makeVao(makeBuffer(new Float32Array([-1, -1, 3, -1, -1, 3])), [[0, 2]]); // one triangle, bigger than the page
    this.cells = new Uint8Array(ENDS * maxRows * 4);
    this.rowData = new Uint8Array(maxRows * 4);
    this.cellTex = makeTexture(T_CELLS, ENDS, maxRows, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.cells, { filter: gl.NEAREST });
    this.rowTex = makeTexture(T_ROWS, 1, maxRows, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.rowData, { filter: gl.NEAREST });
    this.grow(256);
  }
  get W() { return (ENDS + MARGIN * 2) * this.px; }
  get rowPx() { return this.px * ASPECT; }
  get texScale() { return [1 / (ENDS + MARGIN * 2), 1 / this.cap]; }
  grow(rows) { // textures double as the cloth gets longer
    let cap = Math.max(this.cap, 256); while (cap < rows) cap *= 2; cap = Math.min(cap, this.max);
    while (cap * this.rowPx > this.limit && this.px > 4) this.px -= 2;
    if (this.fbo) { gl.deleteFramebuffer(this.fbo); gl.deleteTexture(this.a); gl.deleteTexture(this.b); }
    this.cap = cap; this.H = cap * this.rowPx;
    const opt = { min: gl.LINEAR_MIPMAP_LINEAR };
    this.a = makeTexture(T_BAKEA, this.W, this.H, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, null, opt); this.sharpen();
    this.b = makeTexture(T_BAKEB, this.W, this.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, opt); this.sharpen();
    this.fbo = makeTarget([this.a, this.b]);
    this.lo = 0; this.hi = this.cap;
  }
  sharpen() {
    const x = gl.getExtension('EXT_texture_filter_anisotropic');
    if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  put(j, row) { // describe one row to the graphics card
    if (j >= this.max) return;
    this.rows[j] = row;
    this.rowData.set([Math.max(row.yarn, 0), 0, 0, row.kind === PICK ? 255 : row.kind === HEM ? 128 : 0], j * 4);
    if (row.kind === PICK) {
      const at = j * ENDS * 4;
      for (let i = 0; i < ENDS;) { // runs of threads that are all over, or all under
        const o = !lifted(row, i); let k = i; while (k < ENDS && !lifted(row, k) === o) k++;
        for (let e = i; e < k; e++) { const q = at + e * 4; this.cells[q] = o ? 255 : 0; this.cells[q + 1] = e - i; this.cells[q + 2] = k - 1 - e; }
        i = k;
      }
    } else this.cells.fill(0, j * ENDS * 4, (j + 1) * ENDS * 4);
    this.touch(j, j + 1);
  }
  touch(a, b) { if (this.lo >= this.hi) { this.lo = a; this.hi = b; } else { this.lo = Math.min(this.lo, a); this.hi = Math.max(this.hi, b); } }
  push(row) { this.put(this.rows.length, row); }
  pop() { const j = this.rows.length - 1; this.put(j, { kind: BARE, byte: 255, yarn: 0 }); this.rows.pop(); }
  load(rows) {
    const was = this.rows.length; this.rows = [];
    if (rows.length > this.cap) this.grow(rows.length);
    rows.forEach((r, j) => this.put(j, r));
    for (let j = rows.length; j < Math.min(was, this.max); j++) { this.put(j, { kind: BARE, byte: 255, yarn: 0 }); }
    this.rows.length = rows.length;
  }
  colours(c) { this.look = { uWarp: c.warp, uYarns: c.yarns }; this.touch(0, this.cap); }
  uniforms() { return { uCells: T_CELLS, uRows: T_ROWS, uGrid: [ENDS, this.cap], uAspect: ASPECT, uMargin: MARGIN, uTexScale: this.texScale, uBakeA: T_BAKEA, uBakeB: T_BAKEB, ...this.look }; }
  flush() {
    if (this.lo >= this.hi || !this.look) return false;
    if (this.rows.length > this.cap) this.grow(this.rows.length);
    const a = Math.max(0, this.lo - 2), b = Math.min(this.cap, this.hi + 2);
    gl.activeTexture(gl.TEXTURE0 + T_CELLS); gl.bindTexture(gl.TEXTURE_2D, this.cellTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, ENDS, b - a, gl.RGBA, gl.UNSIGNED_BYTE, this.cells, a * ENDS * 4);
    gl.activeTexture(gl.TEXTURE0 + T_ROWS); gl.bindTexture(gl.TEXTURE_2D, this.rowTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, 1, b - a, gl.RGBA, gl.UNSIGNED_BYTE, this.rowData, a * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.W, this.H);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a * this.rowPx, this.W, (b - a) * this.rowPx);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this.bake.use({ ...this.uniforms(), uCellPx: [this.px, this.rowPx], uFlip: 0 });
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (const [u, t] of [[T_BAKEA, this.a], [T_BAKEB, this.b]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
    this.lo = this.hi = 0;
    return true;
  }
}
