/* ───────────────────────── renderer ───────────────────────── */
gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); resetInstanceDefaults();
const PROG = {
  toon: makeProgram(VS_TOON, FS_TOON, 'toon'), hull: makeProgram(VS_HULL, FS_HULL, 'hull'), pen: makeProgram(VS_PEN, FS_PEN, 'pen'),
  depth: makeProgram(VS_DEPTH, FS_DEPTH, 'depth'), penDepth: makeProgram(VS_PEN, 'in vec3 vW; void main(){}', 'penDepth')
};
/* paper: fibre and tooth, tiled over the whole page */
const paperTex = (() => { const n = 512, d = new Uint8Array(n * n * 4), g = new Float32Array(n * n); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n * n; i++) g[i] = r(); const at = (x, y) => g[(y & 511) * 512 + (x & 511)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, f = (at(x, y) + at(x + 1, y) + at(x, y + 1) + at(x + 1, y + 1)) / 4, q = (at(x >> 1, y >> 1) + at((x + 1) >> 1, y >> 1)) / 2, fib = (at(x >> 3, y) + at((x >> 3) + 1, y) + at(x, y >> 3)) / 3; d[o] = clamp(.5 + (f - .5) * 1.5 + (q - .5) * .4) * 255; d[o + 1] = clamp(.5 + (fib - .5) * 1.1) * 255; d[o + 2] = at(x, y) * 255; d[o + 3] = 255; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; })();
const SHN = 2048;
const shadowMaps = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHN, SHN);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, m: mI() }; });
const labelTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, labelTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

/* one frame's drawing state */
const V = { vp: mI(), ivp: mI(), eye: [0, 0, 5], res: [1, 1], org: [0, 0], px: 2, t: 0, gut: [0, 0, 1], A: null, B: null, thin: [6, .45], slot: [0, 1], shadows: true };
/* 0 in a wide panel, 1 in a tall one: skies are recomposed so the thing worth seeing stays in frame */
const slim = () => smooth(1.35, .75, V.res[0] / V.res[1]);
const two = (a, b) => [...a, ...b];
function setLight(u) {
  const a = V.A, b = V.B || V.A;
  gl.uniform3fv(u.uSun, two(a.sun, b.sun)); gl.uniform3fv(u.uLit, two(a.lit, b.lit)); gl.uniform3fv(u.uShd, two(a.shd, b.shd)); gl.uniform3fv(u.uInk, two(a.ink, b.ink)); gl.uniform3fv(u.uAmb, two(a.amb, b.amb)); gl.uniform3fv(u.uFogC, two(a.fog, b.fog)); gl.uniform4fv(u.uFogP, two(a.fogP, b.fogP));
  gl.uniform3fv(u.uGut, V.gut); gl.uniform3fv(u.uEye, V.eye); gl.uniform1i(u.uShA, 1 + V.slot[0]); gl.uniform1i(u.uShB, 1 + V.slot[1]); gl.uniformMatrix4fv(u.uShM, false, two(shadowMaps[V.slot[0]].m, shadowMaps[V.slot[1]].m)); gl.uniform1f(u.uShOn, V.shadows ? 1 : 0);
}
function frameUniforms(prog) {
  const u = use(prog); gl.uniformMatrix4fv(u.uVP, false, V.vp); gl.uniform2fv(u.uRes, V.res); gl.uniform1f(u.uPx, V.px); gl.uniform1i(u.uPaper, 0); if (u.uT) gl.uniform1f(u.uT, V.t); if (u.uX) gl.uniform1f(u.uX, V.x); if (u.uSlim) gl.uniform1f(u.uSlim, slim()); if (u.uThin) gl.uniform2fv(u.uThin, V.thin); if (u.uEyeV) gl.uniform3fv(u.uEyeV, V.eye);
  if (u.uSun || u.uInk || u.uShA || u.uFogC) setLight(u); if (u.uLabels) gl.uniform1i(u.uLabels, 3); if (u.uTint) gl.uniform4f(u.uTint, 0, 0, 0, 0); return u;
}
function bindTextures() {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paperTex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowMaps[0].t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadowMaps[1].t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, labelTex); gl.activeTexture(gl.TEXTURE0);
}
/* parts: [{ g: mesh or limb, m: matrix, i: instances, noInk, noShadow }] */
const IDENT = mI();
function drawParts(parts, { hull = 2.6, pen = 1.5, only } = {}) {
  let u = frameUniforms(PROG.toon); for (const q of parts) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); if (q.tint) gl.uniform4fv(u.uTint, q.tint); if (q.pouch && P.glow > .003) gl.uniform1f(u.uGlow, P.glow); q.g.draw(q.i); if (q.pouch) gl.uniform1f(u.uGlow, 0); if (q.tint) gl.uniform4f(u.uTint, 0, 0, 0, 0); }
  if (hull) { u = frameUniforms(PROG.hull); gl.uniform1f(u.uHull, hull); gl.cullFace(gl.FRONT); for (const q of parts) if (!q.noInk) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.draw(q.i); } gl.cullFace(gl.BACK); }
  if (pen) { u = frameUniforms(PROG.pen); gl.uniform1f(u.uPen, pen); gl.uniform4f(u.uPenC, 0, 0, 0, 0); gl.uniform1f(u.uPenA, 1); gl.disable(gl.CULL_FACE);
    for (const q of parts) if (q.g.lines && q.fade === undefined) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); if (q.penC) gl.uniform4fv(u.uPenC, q.penC); q.g.lines.draw(q.i); if (q.penC) gl.uniform4f(u.uPenC, 0, 0, 0, 0); }
    if (parts.some(q => q.fade !== undefined)) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const q of parts) if (q.fade > .01) { gl.uniform1f(u.uPenA, q.fade); gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.lines.draw(q.i); } gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(u.uPenA, 1); }
    gl.enable(gl.CULL_FACE); }
}
function shadowPass(slot, sun, parts, centre = [.03, .85, 0], radius = 1.42) {
  const s = shadowMaps[slot], up = abs(sun[1]) > .95 ? [1, 0, 0] : [0, 1, 0], v = mLook(mad(centre, sun, 5), centre, up); s.m = mMul(mOrtho(-radius, radius, -radius, radius, .1, 16), v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, SHN, SHN); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
  let u = use(PROG.depth); gl.uniformMatrix4fv(u.uVP, false, s.m); for (const q of parts) if (!q.noShadow) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.draw(q.i); }
  u = use(PROG.penDepth); gl.uniformMatrix4fv(u.uVP, false, s.m); gl.uniform2f(u.uRes, SHN, SHN); gl.uniform1f(u.uPx, 1); gl.uniform1f(u.uPen, 4.2); gl.uniform2f(u.uThin, 1, 1); gl.uniform3fv(u.uEyeV, mad(centre, sun, 5));
  for (const q of parts) if (q.g.lines && !q.noShadow) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.lines.draw(q.i); }
  gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
