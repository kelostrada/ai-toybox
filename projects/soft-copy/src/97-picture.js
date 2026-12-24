/* ═══ 11. Pictures ════════════════════════════════════════════════════════════
   The cloth is laid flat on the paper and photographed from straight above by
   the same renderer that draws the page, one tile at a time.                  */

class Camera {
  constructor(stage, cloth) { this.stage = stage; this.cloth = cloth; this.threads = new Threads(ENDS * 8 + 8); }
  lay(rows, warp, holes) { // a sheet that has not been ironed quite flat, and its fringe combed out
    const L = rows * ROW, H = 2 + MARGIN * 2 * PITCH, z0 = WALL + .035, y0 = this.y = 6, nx = Math.max(8, Math.round(L * 9)), ny = 18, v = [], idx = [], T = this.threads;
    const h = (x, y) => .010 * Math.sin(x * 2.1 + y * 1.3 + .6) * Math.sin(y * 2.2 - x * .7) + .006 * Math.sin(x * 4.7 - y * 3.1), e = .01;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = (i / nx - .5) * L, y = (.5 - j / ny) * H, n = v3.norm([-(h(x + e, y) - h(x, y)) / e, -(h(x, y + e) - h(x, y)) / e, 1]);
      v.push(x, y0 + y, z0 + h(x, y) * .6, ...n, 0, -1, 0, -MARGIN + j / ny * (ENDS + 2 * MARGIN), i / nx * rows);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    if (this.vb) { gl.deleteBuffer(this.vb); gl.deleteBuffer(this.ib); gl.deleteVertexArray(this.vao); }
    this.vb = makeBuffer(new Float32Array(v)); this.ib = makeBuffer(new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER); this.vao = makeVao(this.vb, [[0, 3], [1, 3], [2, 3], [3, 2]], this.ib); this.count = idx.length;
    T.clear();
    for (const s of [-1, 1]) for (let i = 0; i < ENDS; i++) {
      if (holes?.gone(s < 0 ? 0 : rows - 1, i)) continue;
      const q = Math.sin(i * 12.9898 + s) * 43758.5453, a = q - Math.floor(q), b = (a * 17.31) % 1, len = PITCH * (FRINGE - 2.6 * a), bend = (b - .5) * PITCH * 2.6 + Math.sin(i * .23 + s) * PITCH * .8, y = y0 + 1 - (i + .5) * PITCH;
      let p = [s * (L / 2 - PITCH * .3), y, z0 + .004];
      for (let k = 1; k <= 4; k++) { const t = k / 4, n = [s * (L / 2 + len * t), y + bend * t * t, z0 - .024 * ease(t * 1.4)]; T.add(...p, ...n, warp.map(c => c * (1 - .08 * a)), PITCH * .35, 1); p = n; }
    }
    T.upload(); this.wide = L + 2 * (FRINGE + BORDER) * PITCH; this.high = 2 + 2 * (BORDER + 1) * PITCH;
  }
  async shoot({ rows, light, warp, holes, holeScale, max = 8000, area = 15e6 }, step = () => { }) {
    this.lay(rows, warp, holes); const { stage, cloth, wide, high, y: y0 } = this;
    const px = Math.min(10 / PITCH, max / Math.max(wide, high), Math.sqrt(area / (wide * high))), W = Math.floor(wide * px), H = Math.floor(high * px), S = Math.min(1024, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    const buf = (format, samples) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, S, S); return r; };
    const frame = parts => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (const [at, r] of parts) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return f; };
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), made = [buf(gl.RGBA8, n), buf(gl.DEPTH_COMPONENT24, n), buf(gl.RGBA8, 0)], many = frame([[gl.COLOR_ATTACHMENT0, made[0]], [gl.DEPTH_ATTACHMENT, made[1]]]), one = frame([[gl.COLOR_ATTACHMENT0, made[2]]]);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d'), raw = new Uint8Array(S * S * 4), vp = stage.vp;
    const scene = { solids: [], threads: [this.threads], cloths: [{ vao: this.vao, count: this.count, slide: 0, thin: 0, holes: !!holes?.any, holeScale }] }, half = S / px / 2;
    for (let ty = 0; ty < H; ty += S) for (let tx = 0; tx < W; tx += S) {
      const cx = -wide / 2 + (tx + S / 2) / px, cy = y0 + high / 2 - (ty + S / 2) / px;
      stage.draw({ eye: [cx, cy, WALL + 5], at: [cx, cy, WALL], ortho: [-half, half, -half, half, 1, 8] }, { ...light, centre: [cx, cy, WALL], half: [half + .5, half + .5] }, scene, cloth, { fbo: many, w: S, h: S });
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, one); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, raw); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const img = new ImageData(S, S); for (let y = 0; y < S; y++) img.data.set(raw.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
      ctx.putImageData(img, tx, ty); stage.vp = vp; step(); await new Promise(r => setTimeout(r));
    }
    for (const r of made) gl.deleteRenderbuffer(r); gl.deleteFramebuffer(many); gl.deleteFramebuffer(one);
    return canvas;
  }
}
