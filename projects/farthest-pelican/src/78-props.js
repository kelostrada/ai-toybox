/* ───────────────────────── props shared between worlds ───────────────────────── */
const rgb = (h, k = 1) => { const c = hex(h); return [c[0] * k, c[1] * k, c[2] * k]; };
const RNG = seed => { let s = seed * 7919 + 13; return (a = 0, b = 1) => { s = (s * 16807 + 11) % 2147483647; return a + (b - a) * (s / 2147483647); }; };
const once = fn => { let v; return () => v || (v = fn()); };

/* cumulus: a heap of balls. Overlapping contours draw the scallops by themselves. */
const cloudHeap = (seed, n = 15, flat = .5) => { const r = RNG(seed), g = new Geo(); g.ink('#ffffff', 'cloud', 1, 0);
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, h = pow(1 - t * t, .7), R = mix(.24, .52, h) * r(.8, 1.15); g.at(mMul(mT(t * 1.55 + r(-.12, .12), R * .55 + h * r(0, .62), r(-.34, .34)), mS(R, R * r(.86, 1), R)), g => g.sphere(1, 26, 16)); }
  return g.build('cloud'); };
const clouds = once(() => [cloudHeap(1), cloudHeap(2, 19), cloudHeap(3, 12), cloudHeap(4, 23)]);
const ball = once(() => new Geo().ink('#ffffff', 'cloud', 1, 0).sphere(1, 34, 20).build('ball')), ballFar = once(() => new Geo().ink('#ffffff', 'cloud', 1, 0).sphere(1, 18, 11).build('ballFar'));
/* a road for places without ground: one-metre slabs that follow y(x) */
const slab = once(() => { const g = new Geo(); g.ink('#ffffff', 'matte', 1, 1).box(1.002, .034, .36, 0, -.017, 0); return g.build('slab'); });
const layRoad = (inst, X, L, y, paint) => { inst.clear(); scatter(X, 1, L, (n, x) => { const a = y(x), b = y(x + 1), ang = atan2(b - a, 1); inst.add(mChain(mT(x + .5, (a + b) / 2, 0), mRZ(ang), mS(hypot(1, b - a), 1, 1)), paint(n)); }); inst.upload(); };
/* boulder: a dented sphere, faceted enough to catch the pen */
const boulder = (seed, facets = 9, crease = 1) => { const r = RNG(seed), g = new Geo(), P = []; g.ink('#ffffff', 'matte', 1, crease); g.pen = .55;
  const dents = Array.from({ length: facets }, () => [norm([r(-1, 1), r(-.7, 1), r(-1, 1)]), r(.62, .88)]), S = 18, Q = 11; const f = d => { let R = 1; for (const [n, k] of dents) { const c = dot(d, n); if (c > 1e-3) R = min(R, k / c); } return R; };
  const row = i => { const a = -PI / 2 + PI * i / Q, o = []; for (let j = 0; j < S; j++) { const b = TAU * j / S, d = [cos(a) * cos(b), sin(a), cos(a) * sin(b)]; o.push(mul(d, f(d))); } return o; };
  for (let i = 0; i <= Q; i++) P.push(row(i)); const tri = (a, b, c) => { const n = norm(cross(sub(b, a), sub(c, a))); if (!isFinite(n[0]) || len(cross(sub(b, a), sub(c, a))) < 1e-9) return; g.tri(g.vert(a, n), g.vert(b, n), g.vert(c, n)); };
  for (let i = 0; i < Q; i++) for (let j = 0; j < S; j++) { const k = (j + 1) % S; tri(P[i][j], P[i + 1][j], P[i + 1][k]); tri(P[i][j], P[i + 1][k], P[i][k]); } return g.build('boulder'); };
const boulders = once(() => [boulder(3), boulder(8, 12), boulder(21, 7)]);

/* milestones: one little kilometre stone for every power of ten */
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const milestone = once(() => { const g = new Geo(), prof = []; for (let i = 0; i <= 14; i++) { const a = PI * i / 14; prof.push([.17 * cos(a), .36 + .17 * sin(a)]); }
  g.ink('#fffaf0', 'matte', 1, 1).poly([[-.17, 0], [.17, 0], ...prof], .13); const cap = []; for (let i = 0; i <= 14; i++) { const a = PI * i / 14; cap.push([.171 * cos(a), .36 + .171 * sin(a)]); } g.ink('#e4462c', 'matte', 1, 1).poly(cap, .134);
  g.ink('#fffaf0', 'label', 0, 0); const q = [[-.16, .07], [.16, .07], [.16, .34], [-.16, .34]].map(([x, y], i) => g.vert([x, y, .0665], [0, 0, 1], [.0, 1, 1, .0][i], [.0, .0, 1, 1][i])); g.quad(...q); return g.build('milestone'); });
function drawLabels() { const c = document.createElement('canvas'), N = 1536, q = N / 6; c.width = c.height = N; const x = c.getContext('2d'); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#1d2136';
  for (let i = 0; i < 36; i++) { x.setTransform(1 / 1.185, 0, 0, 1, (i % 6 + .5) * q, (floor(i / 6) + .5) * q); const e = String(i), big = '118px ' + LETTERING, small = '76px ' + LETTERING; x.font = big; const w = x.measureText('10').width; x.font = small; const w2 = x.measureText(e).width, X = -(w + w2 + 4) / 2; x.fillText(e, X + w + 4, -22); x.font = big; x.fillText('10', X, 22); x.font = '58px ' + LETTERING; x.fillText('m', -x.measureText('m').width / 2, 92); }
  gl.bindTexture(gl.TEXTURE_2D, labelTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
const LETTERING = '"Mansalva", "Comic Neue", "Comic Sans MS", cursive';
