/* ───────────────────────── the ride ─────────────────────────
   track   which panels lie on the road, and how far along we are
   body    the bicycle on uneven ground, in whatever gravity the panel has
   act     one performance of the pelican: springs, pedals, gaze, pouch                */
const spring = (o, k, to, w, dt) => {                                    // critically damped, stable at any step
  const s = o[k] || (o[k] = [to, 0]), h = min(dt, .1), f = 1 + 2 * h * w, a = h * w * w, d = 1 / (f + h * a);
  const x = (f * s[0] + h * s[1] + h * a * to) * d, v = (s[1] + a * (to - s[0])) * d; s[0] = x; s[1] = v; return x;
};
const wobble = (o, k, to, w, z, dt) => {                                 // the same, but it overshoots
  const s = o[k] || (o[k] = [to, 0]), n = 4, h = min(dt, .1) / n; for (let i = 0; i < n; i++) { s[1] += (w * w * (to - s[0]) - 2 * z * w * s[1]) * h; s[0] += s[1] * h; } return s[0];
};

/* ── track ── */
const segment = (leg, x0, a, loop) => ({ leg, x0, a, b: loop ? a + loop[1] - x0 : leg === LAST ? 1e9 : a + LEGS[leg].len - x0 });
const newTrack = (leg, x = 0, loop = null) => extend({ S: 0, loop, segs: [segment(leg, x, 0, loop)] });
function extend(T) {
  for (;;) { const l = T.segs[T.segs.length - 1]; if (l.b - T.S > 60) break; T.segs.push(T.loop ? segment(l.leg, T.loop[0], l.b, T.loop) : segment(l.leg + 1, 0, l.b)); }
  while (T.segs.length > 1 && T.S - T.segs[0].b > 30) T.segs.shift(); return T;
}
const segAt = (T, S = T.S) => T.segs.find(s => S < s.b) || T.segs[T.segs.length - 1];
const localX = (T, s = segAt(T)) => T.S - s.a + s.x0;
/* the road is paper: a new panel can be laid just out of sight and ridden into */
function cutTo(T, leg, x, ahead) { const S = T.S + ahead, s = segAt(T, S); s.b = S; T.segs.length = T.segs.indexOf(s) + 1; T.segs.push(segment(leg, x, S, T.loop)); return extend(T); }

/* ── body ── */
const newBody = () => ({ y: 0, vy: 0, pitch: 0, air: false, sq: 0, sv: 0, mound: -1 });
const gravityOf = W => max(W.grav, .045) * 9.81;                          // a floor, or a hop on Saturn's rings would take the rest of the ride
function hop(B, W, k = 1) { if (B.air && B.y - (B.gy || 0) > .05) return false;                          // rattling over gravel still counts as riding
  const g = gravityOf(W); B.vy = max(B.vy, 0) + sqrt(2 * g * clamp(.20 / pow(max(W.grav, .05), .85), .20, .95)) * k; B.air = true; B.y += .001; return true; }
function rideOn(B, leg, X, v, dt) {
  const W = WORLDS[leg], L = LEGS[leg].len, edge = leg === LAST ? 1 : smooth(-1, 2.5, X) * smooth(L + 1, L - 2.5, X), h = W.bump ? x => W.bump(x) * edge : () => 0, g = gravityOf(W);
  const yr = h(X - .46), yf = h(X + .52), gy = (yr + yf) / 2, slope = atan2(yf - yr, .98); let hit = 0; B.gy = gy;
  if (W.mounds) for (const c of W.mounds) if (X > c - 1.1 && X < c && B.mound !== c && v > 2.5) { B.mound = c; hop(B, W, .92); }
  if (!B.air) { const fall = B.y + B.vy * dt - .5 * g * dt * dt; if (B.vy > .12 && fall > gy + .0015) { B.air = true; B.y = fall; B.vy -= g * dt; } else { B.vy = dt > 0 ? clamp((gy - B.y) / dt, -3, 3) : 0; B.y = gy; } }
  else { B.y += B.vy * dt - .5 * g * dt * dt; B.vy -= g * dt; if (B.y <= gy) { hit = max(0, -B.vy); B.y = gy; B.vy = 0; B.air = false; B.sv -= min(hit, 2.4) * .55; } }
  B.pitch = damp(B.pitch, B.air ? clamp(B.vy * .10, -.10, .17) : slope, B.air ? 2.6 : 20, dt);
  for (let i = 0; i < 3; i++) { B.sv += (-260 * B.sq - 15 * B.sv) * dt / 3; B.sq += B.sv * dt / 3; }
  return hit;
}

/* ── act ── */
const P = Pelican.P;
const newAct = () => ({ soft: Pelican.fresh(), t: 0, wheel: 0, crank: .4, spin: 0, drive: 1, hy: 0, blink: 1.6, lid: 9, s: {}, prev: null, pv: null });
const cloneAct = A => { const c = o => Array.isArray(o) ? o.map(c) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, c(v)])) : o; return c(A); };
/* q: { v, W, B, spread, coast, yaw, nod, reach, jaw, vol, glow, push, kick, slow } */
function perform(A, dt, q) {
  const { W, B, v } = q, s = A.s, push = q.push || 0; Pelican.wear(A.soft); A.t += dt; P.t = A.t;
  P.air = spring(s, 'air', W.air, 5, dt); P.grav = spring(s, 'grav', W.grav, 5, dt); P.wind = spring(s, 'wind', (W.wind || 0) * mix(.25, 1, clamp(v / CRUISE)) * (1 + .5 * push), 4, dt);
  A.spin = v / BIKE.R; A.wheel += A.spin * dt;
  /* freewheel: with no hands there is no pedalling either; the cranks settle level */
  const drive = spring(s, 'drive', q.coast || v < .3 ? 0 : 1, 6, dt), turn = A.spin * dt * BIKE.T2 / BIKE.T1; if (drive > .5) A.crank += turn * drive; else { const rest = ceil((A.crank - .02) / PI) * PI; A.crank += min(turn, (rest - A.crank) * min(1, dt * 7) + turn * drive); }
  P.crank = A.crank; const c = A.crank, work = drive * clamp(v / 3);
  P.sway = work * (.075 + .05 * push) * sin(c); P.bob = work * .004 * cos(2 * c) + B.sq * .55;
  /* birds keep their heads still while everything under them moves */
  A.hy = damp(A.hy, B.y, 4.5, dt); const still = clamp((A.hy - B.y) * .8, -.075, .055), tired = .5 + .5 * sin(A.t * .37);
  const yaw = spring(s, 'yaw', q.yaw || 0, 13, dt), nod = spring(s, 'nod', (q.nod || 0) - .05 * push, 13, dt), reach = q.reach || [0, 0, 0];
  P.head = [spring(s, 'hx', reach[0] + .045 * push - .02 * (q.spread || 0), 11, dt), still + spring(s, 'hyy', reach[1] - .045 * push, 11, dt) - .010 * cos(2 * c + .6) * work, spring(s, 'hz', reach[2], 11, dt) - P.sway * .10];
  P.yaw = yaw + .035 * sin(A.t * .83) + .02 * noise1(A.t * 1.7); P.nod = nod - B.pitch * .85 + .025 * noise1(A.t * .9 + 4); P.tilt = .04 * noise1(A.t * .6 + 9);
  P.jaw = clamp(spring(s, 'jaw', q.jaw || 0, 24, dt)); P.vol = max(0, wobble(s, 'vol', q.vol || 0, 13, .32, dt)); P.glow = spring(s, 'glow', q.glow || 0, 5, dt);
  P.spread = spring(s, 'spread', q.spread || 0, 4.2, dt); P.flap = P.spread * (.16 * sin(A.t * 1.7) + .10 * noise1(A.t * 1.3)) + (q.flap || 0);
  A.blink -= dt; if (A.blink < 0) { A.lid = 0; A.blink = hash(A.t) > .8 ? .28 : 1.8 + 3.4 * hash(A.t + 7); } if (q.wink) { A.lid = 0; A.blink = 2.4; } A.lid += dt; P.blink = smooth(0, .055, A.lid) * smooth(.19, .10, A.lid); P.look = [clamp(-yaw * .5, -1, 1), 0];
  const weave = P.spread * .8 + .35; Rider.lean = spring(s, 'lean', q.kick ? -.062 * q.kick : 0, 9, dt) - work * .014 * sin(c) + (v > .5 ? .022 * weave * noise1(A.t * .8) : 0); Rider.steer = (v > .3 ? .055 * weave * noise1(A.t * .8 + .5) + work * .010 * sin(c + .4) : spring(s, 'st', 0, 5, dt)) + (q.kick ? .10 * q.kick : 0);
  Rider.wheel = A.wheel; Rider.spin = A.spin; Rider.kick = q.kick || 0; Rider.y = B.y; Rider.pitch = B.pitch; Rider.build(dt);
  /* the pouch swings with whatever the head has just done */
  if (dt > 0) { const h = [P.headM[12], P.headM[13] + B.y, P.headM[14]], pv = A.prev ? mul(sub(h, A.prev), 1 / dt) : [0, 0, 0], ac = A.pv ? mul(sub(pv, A.pv), 1 / dt) : [0, 0, 0]; A.prev = h; A.pv = pv; const k = min(1, 26 / (len(ac) || 1)); Pelican.slosh(dt, mul(ac, k * .55)); }
}
/* put a finished performance in front of a different background */
function standIn(A, B, kick = 0) { Rider.y = B.y; Rider.pitch = B.pitch; Rider.wheel = A.wheel; Rider.spin = A.spin; Rider.kick = kick; return Rider.place(); }

/* where the bird is looking at progress u, unless something is flying at it */
const gaze = (l, u) => { for (const [a, b, yaw, nod] of l.look) if (u > a && u < b) return [yaw, nod]; return [0, 0]; };
const wings = (l, u) => l.spread ? smooth(l.spread[0], l.spread[1], u) * smooth(l.spread[3], l.spread[2], u) : 0;
const caught = (leg, X) => leg >= ITEMS.length ? ITEMS.length : leg + (X > ITEMS[leg].at ? 1 : 0);
/* the thing in the air, if any: seconds until it lands in the bill */
const incoming = (leg, X, v) => { const it = ITEMS[leg]; if (!it) return null; const tau = (it.at - X) / max(v, 2.4); return tau > -.25 && tau < it.T + .35 ? { it, k: leg, tau } : null; };
function flightPos(c, end) { const { it, tau } = c, k = clamp(1 - tau / it.T), e = it.arc ? k : 1 - pow(1 - k, 1.15), p = lerp3(it.from, end, e); p[1] += it.arc * 4 * k * (1 - k); return p; }
function flightMat(c, end, t) { const { it, tau } = c, p = flightPos(c, end), k = clamp(1 - tau / it.T), s = it.size * mix(1, it.shrink || 1, smooth(.45, 1, k)) * smooth(-.06, .02, tau) * (it.shrink ? 1 : smooth(it.T, it.T - .12, tau)), w = it.spin; return mChain(mT(p), mRZ(w[2] * (tau - .1)), mRX((it.tilt || 0) + w[0] * tau), mRY(w[1] * tau + (it.tilt ? .3 : 0)), mS(max(s, 1e-3))); }
