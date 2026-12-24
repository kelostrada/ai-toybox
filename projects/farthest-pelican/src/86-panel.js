/* ───────────────────────── panels, gutters, borders ─────────────────────────
   A panel is a window onto the road. Where two places meet there is a gutter: a slanted strip of bare paper
   standing on the road and going by at riding speed. Each side is drawn in its own light, masked by the stencil;
   the rider is drawn last, across both, and changes colour along the line. */
const VS_FULL = `uniform float uZ; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,uZ,1.); }`;
PROG.paper = makeProgram(VS_FULL, G_INK + `uniform vec3 uC; out vec4 o; void main(){ o=print(uC); }`, 'paper');
PROG.mask = makeProgram(VS_FULL, `uniform vec3 uL,uR; out vec4 o; void main(){ if(dot(gl_FragCoord.xy,uL.xy)<uL.z||dot(gl_FragCoord.xy,uR.xy)>uR.z) discard; o=vec4(0.); }`, 'mask');
PROG.gutter = makeProgram(VS_FULL, G_INK + `uniform vec3 uG,uC,uInkC; uniform vec2 uW; out vec4 o; void main(){ float a=abs(dot(gl_FragCoord.xy,uG.xy)-uG.z), k=clamp(uW.x+.5-a,0.,1.); if(k<=0.) discard; o=vec4(mix(print(uC).rgb,uInkC,clamp(a-uW.x+uW.y+.5,0.,1.)),k); }`, 'gutter');
PROG.frame = makeProgram(VS_FULL, `uniform vec4 uRect; uniform vec3 uInkC; uniform float uW; out vec4 o; void main(){ vec2 p=gl_FragCoord.xy; float d=min(min(p.x-uRect.x,uRect.z-p.x),min(p.y-uRect.y,uRect.w-p.y)); o=vec4(uInkC,clamp(uW-d+.5,0.,1.)*clamp(d+.5,0.,1.)); }`, 'frame');
PROG.shape = makeProgram(VS_TOON, `out vec4 o; uniform vec4 uTint; void main(){ o=uTint; }`, 'shape');
const INKC = hex('#1d2136'), full = (prog, z = 0) => { const u = use(prog); if (u.uZ) gl.uniform1f(u.uZ, z); if (u.uPx) gl.uniform1f(u.uPx, V.px); if (u.uPaper) gl.uniform1i(u.uPaper, 0); return u; }, tri = () => { gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); };

/* ── the lens ── a shot is composed for 16:9; narrower panels keep the whole bicycle and gain sky */
const MINW = 2.36;
function lens(c, r, dpr, yaw = 0, pitch = 0) {
  const a = r.w / r.h, H0 = 2 * c[2] * Math.tan(c[5] * DEG / 2), H = max(H0, MINW / a), extra = H - H0, slim = smooth(1.35, .75, a);
  const Y = clamp(c[0] + yaw, -1.0, 1.0), Q = clamp(c[1] + pitch, .008, .62), tx = mix(c[3], .06, slim), t = [tx, c[4], 0], e = [tx + c[2] * sin(Y) * cos(Q), c[4] + c[2] * sin(Q), c[2] * cos(Y) * cos(Q)];
  const vp = mMul(mPersp(2 * Math.atan(H / 2 / c[2]), a, .3, 9000, 0, -.36 * extra / H), mLook(e, t)), ppm = r.h / H;
  return { vp, ivp: mInv(vp), eye: e, ppm, px: dpr * clamp(ppm / dpr * .0026, .42, 1.3) };
}
const project = (l, r, p) => { const m = l.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [r.x + ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * r.w, r.y + ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5 + .5) * r.h, w]; };
/* a gutter at road position x, as a line in window pixels: [normal, distance], and whether the panel sees it (−1 it is off to the left, +1 to the right) */
function gutterLine(l, r, x, half) {
  const a = project(l, r, [x, 0, 0]), b = project(l, r, [x + .20, 2, 0]); if (a[2] < .4 || b[2] < .4) return { g: [1, 0, 0], side: sign(x) };
  const dx = b[0] - a[0], dy = b[1] - a[1], q = hypot(dx, dy) * sign(dy), n = [dy / q, -dx / q], c = n[0] * a[0] + n[1] * a[1], d = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => n[0] * (r.x + i * r.w) + n[1] * (r.y + j * r.h) - c);
  return { g: [n[0], n[1], c], side: d.every(v => v > half) ? -1 : d.every(v => v < -half) ? 1 : 0 };
}

/* ── milestones ── */
const stoneSet = once(() => new Instances(6)), HANGING = { 2: 1, 6: 1, 9: 1 };
function stones(leg, X, t) {
  const I = stoneSet().clear(), W = WORLDS[leg], up = HANGING[leg];
  for (const [x, n] of LEGS[leg].stones) if (abs(x - X) < 16) { const z = up ? -.50 : leg ? -.92 : -1.12; I.add(mChain(mT(x - X, (up ? .06 + .03 * sin(t * .9) : leg === 1 ? .02 : 0) - z * (W.rake || 0) * (up ? 0 : 1), z), mRY(up ? -.16 : -.10), mRZ(up ? .06 * sin(t * .7 + 1) : .015), mS(up ? .86 : 1)), null, [0, n]); }
  return I.n ? [{ g: milestone(), i: I.upload() }] : [];
}

/* ── what is in the bill ── seen through the skin, in the order it was caught: [along the bill, how deep] */
const SLOTS = [[.47, .80], [.30, .62], [.62, .66], [.38, .90], [.46, .50], [.64, .42], [.28, .38], [.54, .66], [.36, .24], [.52, .24], [.42, .10]];
function drawPouch(n, t) {
  if (!n) return; const pouch = { g: Pelican.parts.pouch, m: Rider.M }, D = .062 + .27 * P.vol, F = mMul(Rider.M, P.jawM), set = inPouch(); let u = frameUniforms(PROG.toon);
  gl.enable(gl.STENCIL_TEST); gl.stencilMask(8); gl.stencilFunc(gl.ALWAYS, 8, 8); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.uniformMatrix4fv(u.uM, false, pouch.m); pouch.g.draw();
  gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 8, 8); gl.stencilOp(gl.KEEP, gl.KEEP, gl.ZERO); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
  u = use(PROG.shape); gl.uniformMatrix4fv(u.uVP, false, V.vp);
  for (let k = n - 1; k >= 0; k--) {
    const it = ITEMS[k], [a, d] = SLOTS[k], prof = pow(sin(PI * a), .6), sw = P.pouchP[k % 3], m = mChain(F, mT(.564 * a + sw[0] * .5, -(.012 + D * prof * d) + sw[1] * .6, 0), mRZ(hash(k + 3) * 2 - 1 + sw[0] * 3 + .05 * sin(t * 2 + k)), mRX(it.tilt || 0), mS(it.inside * (k ? 1 : mix(.62, 1, clamp(P.vol * 4)))));
    if (it.light) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(u.uTint, 1, .97, .80, .85 * it.light + .1); } else { gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.uniform4f(u.uTint, .80, .62, .62, 1); }
    for (const q of itemParts(k, m, set, 0).slice(0, 1)) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.draw(q.i); }
  }
  gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.stencilMask(255);
}
function drawTrail(c, end) {
  const T = trail(); for (let i = 0; i < 18; i++) T.set(i, flightPos({ ...c, tau: c.tau + i * .034 }, end), flightPos({ ...c, tau: c.tau + (i + 1) * .034 }, end)); T.upload(); return { g: { lines: T, draw() {} }, noInk: 1, noShadow: 1, noCast: 1, penC: [.86, 1, .95, 1] };
}

/* ── one panel ──
   r: rectangle in device pixels, origin bottom left · clip: the part of it that has been drawn so far
   T: track · l: lens · hero: placed parts · n: catches in the bill · fly: something in the air · edge: [gutter, ink] in pixels */
function drawPanel(r, clip, T, l, hero, { n = 0, fly = null, t = 0, edge, rider = true }) {
  const half = edge[0] / 2, S = T.segs, L = [], h = S.indexOf(segAt(T)); let first = h, last = h;
  for (let i = 0; i < S.length - 1; i++) L[i] = gutterLine(l, r, S[i].b - T.S, half);
  while (first > 0 && L[first - 1].side >= 0) first--; while (last < S.length - 1 && L[last].side <= 0 && last - first < 5) last++;
  while (first < last && L[first].side < 0) first++; while (last > first && L[last - 1].side > 0) last--;
  /* the two lights the rider may be standing in */
  let a = h, b = h, g = [0, 0, 1e9]; if (h > first && T.S - S[h - 1].b < 1.7) { a = h - 1; g = L[a].g; } else if (h < last && S[h].b - T.S < 1.7) { b = h + 1; g = L[h].g; }
  const lamp = i => WORLDS[S[i].leg].light, centre = [.03, .85 + Rider.y, 0], cast = fly ? hero.concat(fly.parts) : hero; shadowPass(0, lamp(a).sun, cast, centre); if (S[a].leg !== S[b].leg) shadowPass(1, lamp(b).sun, cast, centre); const slot = i => i === b && S[a].leg !== S[b].leg ? 1 : 0;

  gl.viewport(r.x, r.y, r.w, r.h); gl.enable(gl.SCISSOR_TEST); gl.scissor(clip.x, clip.y, clip.w, clip.h); gl.stencilMask(255); gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  V.vp = l.vp; V.ivp = l.ivp; V.eye = l.eye; V.res = [r.w, r.h]; V.px = l.px; V.t = t; bindTextures();
  for (let i = first; i <= last; i++) {
    const s = S[i], W = WORLDS[s.leg], X = localX(T, s);
    if (first !== last) {
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, i - first + 1, 7); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.disable(gl.DEPTH_TEST);
      const u = full(PROG.mask); gl.uniform3fv(u.uL, i > first ? L[i - 1].g : [0, 0, -1]); gl.uniform3fv(u.uR, i < last ? L[i].g : [0, 0, 1]); tri();
      gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST); gl.stencilFunc(gl.EQUAL, i - first + 1, 7); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    }
    V.A = W.light; V.B = null; V.gut = [0, 0, 1e9]; V.x = X; V.shadows = rider && (i === a || i === b); V.slot = [slot(i), slot(i)];
    const it = ITEMS[s.leg], taken = !T.loop && it && X > it.at - it.T * 5, extra = stones(s.leg, X, t); W.draw(X, t, hero, { taken, extra }); if (extra.length) { drawParts(extra, { hull: 2.2, pen: 1.2 }); }
  }
  gl.disable(gl.STENCIL_TEST);
  /* bare paper between them, pushed to the back so the rider can cross it */
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.ALWAYS); frameBox(clip, edge[1]);
  for (let i = first; i < last; i++) { const u = full(PROG.gutter, 1); gl.uniform3fv(u.uG, L[i].g); gl.uniform2f(u.uW, half, edge[1]); gl.uniform3fv(u.uC, PAPER); gl.uniform3fv(u.uInkC, INKC); tri(); }
  gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
  if (rider) {
    V.A = lamp(a); V.B = lamp(b); V.gut = g; V.slot = [0, slot(b)]; V.shadows = true; V.x = localX(T); drawParts(hero); if (fly) drawParts(fly.parts, { hull: 2.2, pen: 1.2 }); drawPouch(n, t);
  }
  gl.disable(gl.SCISSOR_TEST);
  return { lines: L, first, last, segs: S };
}
/* the ruled border, just inside a rectangle */
function frameBox(c, w) { const u = full(PROG.frame, 1); gl.uniform4f(u.uRect, c.x, c.y, c.x + c.w, c.y + c.h); gl.uniform3fv(u.uInkC, INKC); gl.uniform1f(u.uW, w); gl.depthMask(false); tri(); gl.depthMask(true); }
function drawPaper(w, h) { gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paperTex); const u = full(PROG.paper); gl.uniform3fv(u.uC, PAPER); tri(); gl.enable(gl.DEPTH_TEST); }
