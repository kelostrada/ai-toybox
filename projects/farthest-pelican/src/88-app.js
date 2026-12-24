/* ───────────────────────── the book: one ride, twelve panels ───────────────────────── */
const $ = id => document.getElementById(id), make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const book = $('book'), inkLayer = $('ink'), cellNav = $('cells'), strip = $('strip'), captions = make('div'); captions.style.cssText = 'position:absolute;overflow:hidden'; inkLayer.append(captions);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const App = {
  w: 1, h: 1, k: 1, res: 1, full: { x: 0, y: 0, w: 1, h: 1 }, cells: LEGS.map(() => null), pad: 14, ready: LEGS.map(() => 0),
  T: newTrack(0), B: newBody(), A: newAct(), v: 0, push: 0, hold: false, skip: 0, time: 0, lg: -2, jump: false, cam: {}, user: { yaw: 0, pitch: 0, down: null }, aim: [0, 0],
  page: false, z: 0, focus: 0, fin: -1, seen: LEGS.map(() => 0), open: LEGS.map(() => 0), burst: [], paused: false, view: null
};
const PAGE = LEGS.map((l, i) => ({ T: newTrack(i, i === LAST ? STOP : l.from, l.loop), B: newBody() }));
const TROUPE = { air: newAct(), space: newAct(), wings: newAct(), rest: newAct() }, troupeOf = i => i === 1 ? 'wings' : i === LAST ? 'rest' : WORLDS[i].air > .15 ? 'air' : 'space';
TROUPE.space.crank = 1.9; TROUPE.wings.t = 5;

/* worlds are built when they are about to be needed; shaders compile in the background meanwhile */
function prepare(i, now) { const W = WORLDS[i]; if (!W || App.ready[i] === 2) return; if (!App.ready[i]) { Stage.compile(W); App.ready[i] = 1; if (!now) return; } W.setup && W.setup(); App.ready[i] = 2; }

/* ── layout, in CSS pixels ── */
function layout() {
  const w = book.clientWidth, h = book.clientHeight; if (!w || !h) return; const low = h <= 480, tight = w < 600 || (w <= 800 && !low), m = clamp(round(min(w, h) * .028), 10, 26), foot = tight ? 114 : low ? 62 : 80;
  App.w = w; App.h = h; const F = App.full = { x: m, y: m, w: w - 2 * m, h: h - m - foot }; App.pad = tight ? 9 : 14; App.gut = clamp(round(min(w, h) * .017), 7, 15);
  Object.assign(strip.style, { left: m + 'px', width: F.w + 'px', top: F.y + F.h + (tight ? 7 : low ? 8 : 14) + 'px' }); captions.style.setProperty('--room', F.w - 2 * App.pad + 'px'); captions.style.setProperty('--size', tight ? '' : clamp(F.h * .0255, 14.5, 18).toFixed(1) + 'px'); captions.style.setProperty('--measure', !tight && F.h < 640 ? '35em' : '25em');
  Object.assign(captions.style, { left: F.x + 'px', top: F.y + 'px', width: F.w + 'px', height: F.h + 'px' });
  const a = F.w / F.h, rows = a > 1.15 ? [[1.22, 1, 1, 1.14], [1.02, 1.32, 1, 1.04], [1.28, 1, 1.08, 1]] : F.w > 540 ? [[1.25, 1, 1], [1, 1.2, 1.05], [1, 1.35, 1], [1.2, 1, 1.05]] : [[1.12, 1], [1, 1.14], [1.12, 1], [1, 1.1], [1.12, 1], [1, 1.06]], g = App.gut, rh = (F.h - g * (rows.length - 1)) / rows.length; let i = 0;
  rows.forEach((r, y) => { const sum = r.reduce((p, q) => p + q), free = F.w - g * (r.length - 1); let x = F.x; for (const q of r) { App.cells[i] = { x, y: F.y + y * (rh + g), w: free * q / sum, h: rh }; const b = cellNav.children[i], c = App.cells[i]; if (b) Object.assign(b.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }); x += c.w + g; i++; } });
  if (cellNav.children[0]) cellNav.children[0].firstChild.textContent = App.cells[0].w < 290 ? LEGS[0].name : LEGS[0].say;   // the opening question needs room
  cellNav.style.setProperty('--end', clamp(App.cells[LAST].h * .115, 16, 24) + 'px');
  for (const e of captions.children) trim(e);
  const k = min(devicePixelRatio || 1, 2) * App.res, W = round(w * k), H = round(h * k); App.k = k; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
}
const dev = r => { const k = App.k, x = round(r.x * k), y = round((App.h - r.y - r.h) * k); return { x, y, w: max(round((r.x + r.w) * k) - x, 1), h: max(round((App.h - r.y) * k) - y, 1) }; };
const mixRect = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const shrink = (r, t) => ({ x: r.x + r.w * (1 - t) / 2, y: r.y + r.h * (1 - t) / 2, w: r.w * t, h: r.h * t });

/* ── camera ── */
const KEYS = LEGS.flatMap((l, i) => l.cam.map(k => [i + k[0], ...k.slice(1)]));
function shotAt(p) { let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] < p) i++; const a = KEYS[i], b = KEYS[i + 1], t = smooth(a[0], b[0], p); return a.slice(1).map((v, k) => mix(v, b[k + 1], t)); }
function moveCamera(dt, to, rate) { to = to.slice(); const y = App.B.y, soon = App.B.air ? y + App.B.vy * .16 : y; to[4] += soon * .62 + max(soon - .35, 0) * .30; to[2] += max(y, 0) * .8; for (let i = 0; i < 6; i++) spring(App.cam, i, to[i], i === 4 ? max(rate * 1.8, 6) : rate, dt); }   // up and down is followed closely, or a jump leaves the frame
const camNow = () => [0, 1, 2, 3, 4, 5].map(i => App.cam[i][0]);
const cellShot = i => { const s = LEGS[i].shot, y = PAGE[i].B.y; return [s[0], s[1], s[2] + max(y, 0) * .4, s[3], s[4] + y * .4, s[5]]; };

/* ── the bird at the end of the line ── t: seconds since the wheels stopped */
const FIN = { open: 6.0, first: 6.45, gap: .17, fly: 1.25, zoom: 6.7 };
function lastAct(t) {
  if (t < .9) return [0, -.05, 0]; if (t < 2.0) return [.0, -.62, 0]; if (t < 2.9) return [.05, .16, 0]; if (t < 3.9) return [2.35, .02, 0]; if (t < 5.75) return [-1.22, .02, 0];
  if (t < FIN.first + 11 * FIN.gap + .35) return [-.28, .66 + .05 * sin(t * 37), t > FIN.open ? 1 : 0]; return idle(t);
}
const idle = t => { const u = mod(t, 11); return u < 2.6 ? [-1.2, .02, 0] : u < 5 ? [2.45, .34, 0] : u < 6.4 ? [.1, .10, 0] : u < 7.6 ? [0, -.55, 0] : [-1.05, .06, 0]; };

/* ── one step of time ── */
function step(dt) {
  const { T, B, A } = App; App.time += dt; let s = segAt(T), leg = s.leg, X = localX(T, s), L = LEGS[leg];
  App.push = damp(App.push, App.hold && !App.page ? 1 : 0, 3.5, dt); App.skip = max(0, App.skip - dt);
  let goal = T.loop ? STROLL : App.skip > 0 ? CRUISE * 2.3 : CRUISE * (1 + 1.2 * App.push); if (leg === LAST) goal = min(goal, sqrt(max(0, 3.4 * (STOP - X))));
  App.v += clamp(goal - App.v, -9 * dt, (App.skip > 0 ? 14 : 2.7) * dt); if (leg === LAST && STOP - X < .012) { App.v = 0; T.S += STOP - X; if (App.fin < 0) { App.fin = 0; say('stop'); } }
  T.S += App.v * dt; extend(T); s = segAt(T); if (s.leg !== leg) { if (App.skip > 0) App.skip = .12; leg = s.leg; L = LEGS[leg]; arrive(leg); } X = localX(T, s); const u = X / L.len;
  const hit = rideOn(B, leg, X, App.v, dt); if (hit > .25) say('land', hit);

  const c = !T.loop && App.fin < 0 ? incoming(leg, X, App.v) : null, [yaw, nod] = gaze(L, u), q = { W: WORLDS[leg], B, v: App.v, push: App.push, yaw, nod, jaw: 0, spread: T.loop && leg === 1 ? 1 : wings(L, u), reach: [0, 0, 0], kick: 0 };
  q.coast = q.spread > .3; let n = App.fin >= 0 ? ITEMS.length - App.burst.length : T.loop ? leg : caught(leg, X);
  if (c) {
    const w = smooth(c.it.T + .35, c.it.T - .30, c.tau) * smooth(-.25, -.02, c.tau), H = mPt(Rider.M, [P.headM[12], P.headM[13], P.headM[14]]), d = sub(flightPos(c, mPt(Rider.M, P.catchP)), H);
    if (c.tau > .24) App.aim = [clamp(atan2(-d[2], d[0]), -1.2, 1.35), clamp(atan2(d[1], hypot(d[0], d[2])) + .27, -.75, .85)];
    q.yaw = mix(q.yaw, App.aim[0], w); q.nod = mix(q.nod, App.aim[1], w); q.jaw = c.tau < .62 && c.tau > -.03 ? 1 : 0; q.reach = [.05 * w, .02 * w, 0];
    if (c.tau <= 0 && App.took !== s) { App.took = s; A.s.nod && (A.s.nod[1] -= 2.6); A.s.vol && (A.s.vol[1] += 1.1); say('catch', c.k); }
  }
  if (App.fin >= 0) {
    const t0 = App.fin, t = App.fin += dt, on = k => t0 < k && t >= k; [q.yaw, q.nod, q.jaw] = lastAct(t); q.kick = smooth(.30, .62, t); if (on(.55)) say('clack'); if (on(4.45) || on(4.85)) q.wink = 1; if (on(4.3)) say('answer');
    if (on(FIN.zoom)) { App.page = true; App.focus = LAST; App.open.fill(0); say('page'); }
    while (App.burst.length < ITEMS.length && t > FIN.first + App.burst.length * FIN.gap) { const k = ITEMS.length - 1 - App.burst.length; App.burst.push({ k, t: 0, from: null }); A.s.nod[1] += 1.5; A.s.vol[1] -= .6; say('launch', k); }
    n = ITEMS.length - App.burst.length;
  }
  q.vol = fill(n); q.glow = glowAt(n); App.n = n; App.fly = c && c.tau > -.02 && c.tau <= c.it.T ? c : null; perform(A, dt, q);

  /* odometer: a steady hand on a logarithmic dial */
  const m = metresAt(leg, T.loop ? .5 : leg === LAST ? X / STOP : u), lg = log10(max(m, .01)), gap = lg - App.lg; if (App.jump) { App.lg += gap * (1 - exp(-dt * 5)); if (abs(gap) < .004) App.jump = false; } else App.lg = lg;
  App.leg = leg; App.u = u;

  /* zoom between a panel and the whole page */
  App.z = clamp(App.z + (App.page ? 1 : -1) * dt / 1.25); moveCamera(dt, App.page ? LEGS[App.focus].shot : shotAt(leg + min(u, 1)), App.page ? 3 : App.skip > 0 ? 2.4 : 1.9);
  const U = App.user; if (!U.down) { U.yaw = damp(U.yaw, 0, 2.6, dt); U.pitch = damp(U.pitch, 0, 2.6, dt); }
  for (const b of App.burst) { b.t += dt; if (b.t > FIN.fly - .10) App.open[b.k] = min(1, App.open[b.k] + dt / .6); }
  if (App.fin > FIN.zoom) App.open[LAST] = 1; if (App.z > 0) stepPage(dt);
}
/* the other eleven keep riding round their own stretch of road */
function stepPage(dt) { PAGE.forEach((c, i) => { if (i === App.focus || !App.open[i]) return; if (i < LAST) { c.T.S += STROLL * dt; extend(c.T); rideOn(c.B, i, localX(c.T), STROLL, dt); } }); }
function arrive(i) { App.seen[i] = 1; App.route && App.route(); prepare(i, true); try { history.replaceState(null, '', '#' + LEGS[i].id); } catch (e) { /* not allowed in some frames */ } say('arrive', i); }

/* ── drawing ── */
const PAGE_LIGHT = { ...WORLDS[LAST].light, sun: norm([-.4, .6, .7]), fogP: [1e9, 0, 0, 0] };
function render() {
  const W = canvas.width, H = canvas.height, z = smoother(0, 1, App.z), edge = z => [App.gut * App.k, mix(2.4, 1.7, z) * App.k]; V.px = App.k; drawPaper(W, H);
  /* the troupe first: it borrows the bird, so the star's pose is rebuilt afterwards */
  if (App.z > 0) {
    const mine = { M: Rider.M }; let used = false;
    for (const who in TROUPE) {
      const list = PAGE.map((c, i) => i).filter(i => i !== App.focus && App.open[i] > 0 && troupeOf(i) === who); if (!list.length) continue; used = true; const A = TROUPE[who], rest = who === 'rest', w = WORLDS[list[0]], g = rest ? idle(App.time) : [.5 * noise1(App.time * .23 + list[0]) + .3, .12 * noise1(App.time * .31), 0];
      perform(A, App.dt, { W: rest ? WORLDS[LAST] : who === 'air' ? WORLDS[0] : w, B: PAGE[list[0]].B, v: rest ? 0 : STROLL, yaw: g[0], nod: g[1], spread: who === 'wings' ? 1 : 0, coast: who === 'wings', kick: rest ? 1 : 0, vol: 0 });
      for (const i of list) { const c = PAGE[i], o = App.open[i]; prepare(i, true); P.vol = rest ? 0 : fill(i); P.glow = rest ? 0 : glowAt(i); Pelican.buildPouch(); const r = dev(App.cells[i]); drawPanel(r, dev(shrink(App.cells[i], smoother(0, 1, o))), c.T, lens(cellShot(i), r, App.k), standIn(A, c.B, rest ? 1 : 0), { n: rest ? 0 : i, t: App.time + i * 7, edge: [App.gut * App.k * .8, edge(1)[1]] }); }
    }
    if (used) { const A = App.A; Pelican.wear(A.soft); Object.assign(P, App.pose); Rider.steer = App.rider.steer; Rider.lean = App.rider.lean; Rider.build(0); }
  }
  const r = dev(mixRect(App.full, App.cells[App.focus], z)), l = App.lens = lens(camNow(), r, App.k, App.user.yaw, App.user.pitch); let fly = null; const hero = standIn(App.A, App.B, App.kick || 0);
  if (App.fly) { const end = mPt(Rider.M, P.catchP); fly = { parts: itemParts(App.fly.k, flightMat(App.fly, end, App.time), itemInst(), App.time) }; if (App.fly.it.trail && App.fly.tau > 0) fly.parts.push(drawTrail(App.fly, end)); }
  App.rect = r; App.view = drawPanel(r, r, App.T, l, hero, { n: App.n, fly, t: App.time, edge: edge(z) });
  if (App.burst.length && App.fin < 20) drawBurst(W, H);
}
/* everything the bird collected, on its way to the panel it came from */
function drawBurst(W, H) {
  const k = App.k, parts = []; V.vp = mOrtho(0, W, 0, H, -3000, 3000); V.eye = [W / 2, H / 2, 1e5]; V.res = [W, H]; V.px = k; V.A = PAGE_LIGHT; V.B = null; V.gut = [0, 0, 1e9]; V.shadows = false; gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); bindTextures();
  for (const b of App.burst) {
    const it = ITEMS[b.k], c = dev(App.cells[b.k]), end = [c.x + c.w / 2, c.y + c.h / 2], q = clamp(b.t / FIN.fly), e = 1 - pow(1 - q, 2.1), m = project(App.lens, App.rect, mPt(Rider.M, P.catchP)); if (!b.from) b.from = m; const from = [mix(m[0], b.from[0], q), mix(m[1], b.from[1], q)], lift = H * (.16 + .12 * hash(b.k + 2)), late = max(0, b.t - FIN.fly), size = it.icon * k * clamp(App.cells[b.k].h / 230, .55, 1.3) * mix(.35, 1, smooth(0, .5, q)) * (1 - smooth(.06, .55, late)); if (size < .01) continue;
    const x = mix(from[0], end[0], e), y = mix(from[1], end[1], e) + lift * 4 * e * (1 - e); parts.push(...itemParts(b.k, mChain(mT(x, y, 200 + b.k * 60), mRZ((1 - q) * 5 * (hash(b.k) - .3) + .1), mRX((it.tilt || 0) + .5), mRY(b.t * 2), mS(size, size, size)), itemInst(), App.time));
  }
  if (parts.length) drawParts(parts, { hull: 2.4, pen: 1.2 });
}
function remember() { App.pose = {}; for (const k of ['t', 'crank', 'wind', 'grav', 'air', 'steer', 'head', 'yaw', 'nod', 'tilt', 'jaw', 'vol', 'glow', 'sway', 'bob', 'spread', 'flap', 'blink', 'look']) App.pose[k] = P[k]; App.rider = { steer: Rider.steer, lean: Rider.lean }; App.kick = Rider.kick; }

/* ── going places ── */
function edgeAhead() { const l = App.lens || lens(camNow(), dev(App.full), App.k), r = dev(App.full); let x = .6; while (x < 9 && gutterLine(l, r, x, 0).side < 1) x += .2; return x + .15; }
function rideTo(i) { i = clamp(i, 0, LAST); prepare(i, true); if (App.page || App.z > 0) return enter(i); if (App.leg === i && i !== LAST && App.u < .9) return; App.fin = -1; App.burst = []; App.jump = true; App.skip = 1.6; cutTo(App.T, i, 0, edgeAhead()); say('leave'); }
/* step out: the panel shrinks into its place on the page */
function wholePage() {
  if (App.page || (App.fin >= 0 && App.fin < FIN.zoom)) return; const T = App.T, near = segAt(T, T.S + 1.2); App.page = true; App.focus = near.leg; App.open = App.seen.map((v, i) => v || i === near.leg ? 1 : 0);
  if (near.leg < LAST) { T.loop = LEGS[near.leg].loop; near.b = near.a - near.x0 + max(T.loop[1], localX(T, near) + 4); T.segs.length = T.segs.indexOf(near) + 1; extend(T); } say('page');
}
/* step in: ride on from exactly what that panel is showing */
function enter(i) {
  prepare(i, true); if (i !== App.focus) {
    const c = PAGE[i], j = App.focus; if (!App.open[i]) { c.T = newTrack(i, i === LAST ? STOP : 6, LEGS[i].loop); c.B = newBody(); App.open[i] = 1; }
    if (j === LAST) PAGE[j].T = newTrack(LAST, STOP); else PAGE[j] = { T: App.T, B: App.B }; App.T = c.T; App.B = c.B; App.A = cloneAct(TROUPE[troupeOf(i)]); App.v = i === LAST ? 0 : STROLL; App.focus = i; cellShot(i).forEach((v, k) => App.cam[k] = [v, 0]); PAGE[i] = { T: newTrack(i, i === LAST ? STOP : LEGS[i].from, LEGS[i].loop), B: newBody() };
  }
  const T = App.T; T.loop = null; if (i < LAST) { const near = segAt(T, T.S + 1.2); near.b = near.a - near.x0 + LEGS[i].len; if (near.b < T.S + 4) near.b = T.S + 4; T.segs.length = T.segs.indexOf(near) + 1; extend(T); App.fin = -1; App.burst = []; } else if (App.fin < 0) App.fin = 0; else App.fin = max(App.fin, 40);
  App.page = false; App.jump = true; App.seen[i] = 1; App.route && App.route(); say('arrive', i);
}
function again() { const T = App.T; if (App.z > 0 || App.page) { PAGE[0] = { T: newTrack(0, 0, LEGS[0].loop), B: newBody() }; App.focus === 0 && (App.T = newTrack(0, 0, LEGS[0].loop)); enter(0); App.v = 0; App.T.segs = [segment(0, 0, App.T.S)]; extend(App.T); } else rideTo(0); App.fin = -1; App.burst = []; }
