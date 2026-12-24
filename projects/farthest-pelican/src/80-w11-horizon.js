/* ───────────────────────── panel 12 · the cosmic event horizon · 16.7 billion light-years ─────────────────────────
   Nothing is drawn here because nothing can get here. One line of ink, and it is still wet. */
const PAPER = hex('#f6f0e2');
WORLDS.push({
  id: 'horizon', light: { sun: norm([-.30, .80, .52]), lit: [1, 1, 1], shd: [.82, .83, .92], ink: hex('#1d2136'), amb: [.8, .8, .9], fog: PAPER, fogP: [10, .05, 1, 0] }, air: 0, grav: 1, wind: 0,
  sky: `vec3 sky(vec3 r){ return vec3(${PAPER.map(v => v.toFixed(4)).join(',')}); }`,
  ground: `uniform float uTip; vec3 ground(vec2 p,vec3 w,float s){ vec3 c=vec3(${PAPER.map(v => v.toFixed(4)).join(',')}); c=mix(c*vec3(.885,.890,.925),c,s); return c; }`,
  setup() { this.line = new Strokes(Array.from({ length: 240 }, () => [0, 0, 0, 0, 0, 0, 1]), true); this.nib = new Geo().ink('#1d2136', 'plain', 0, 0).sphere(1, 12, 8).build('nib'); this.i = { drop: new Instances(12) }; },
  tip: .74,
  draw(X, t) {
    const n = 240, L = this.line, a = -26, b = min(this.tip + STOP - X, 24), y = x => .0035 * sin((x + X) * 5.1) * noise1((x + X) * 1.7) - .001; for (let i = 0; i < n; i++) { const x0 = mix(a, b, i / n), x1 = mix(a, b, (i + 1) / n); L.set(i, [x0, y(x0), 0], [x1, y(x1), 0]); } L.upload();
    Stage.sky(this); Stage.ground(this, -.002, -400, 14, 900); const u = frameUniforms(PROG.pen); gl.uniformMatrix4fv(u.uM, false, IDENT); gl.uniform1f(u.uPen, 3.1); gl.uniform4f(u.uPenC, .114, .129, .212, 1); gl.uniform1f(u.uPenA, 1); gl.disable(gl.CULL_FACE); L.draw(); gl.enable(gl.CULL_FACE);
    const { drop } = this.i; drop.clear(); drop.add(mChain(mT(b + .004, y(b) + .001, 0), mS(.0085))); drop.upload(); drawParts([{ g: this.nib, i: drop }], { hull: 0, pen: 0 });
  }
});
