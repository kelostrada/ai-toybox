/* ───────────────────────── start ───────────────────────── */
let begun = false;
function begin(at = {}) {
  const hash = LEGS.findIndex(l => '#' + l.id === location.hash), i = at.leg ?? max(hash, 0), x = at.x ?? (i ? 1.5 : 0); prepare(i, true);
  App.T = newTrack(i, x); App.v = i ? CRUISE : 0; (at.seen || []).forEach((v, k) => App.seen[k] = v); App.seen[i] = 1; App.leg = i; App.u = x / LEGS[i].len; App.lg = log10(max(metresAt(i, App.u), .01)); shotAt(i + App.u).forEach((v, k) => App.cam[k] = [v, 0]);
  layout(); drawLabels(); App.route(); App.dt = 1 / 60; for (let n = 0; n < 40; n++) { App.v = i ? CRUISE : 0; App.T.S = 0; step(1 / 60); } App.T.S = 0; App.T.segs[0].x0 = x; remember(); if (calm.matches && !at.leg) pause(true); else refresh();
  begun = true; requestAnimationFrame(tick);
}
let last = 0;
function tick(now) {
  requestAnimationFrame(tick); const gap = (now - last) / 1000; last = now; if (document.hidden) return; pace(gap);
  const dt = App.dt = App.paused ? 0 : gap > .5 ? 1 / 60 : max(gap, 0);                                         // half a second is a hidden tab, not a slow one
  if (App.paused && !App.dirty && !App.user.down && App.still) return; App.dirty = false; App.still = App.paused;
  if (dt > 0) { const n = ceil(dt / .026); for (let k = 0; k < n; k++) step(dt / n); remember(); }
  render(); placeCaptions(); dials(); Sound.tick(dt);
  /* the next place is prepared while this one is on screen, the rest one by one after that */
  if (App.time > 1.2) { const next = [App.leg + 1, App.leg - 1].concat(LEGS.map((_, k) => k)).find(k => WORLDS[k] && App.ready[k] < 2); if (next !== undefined && App.time - (App.lastPrep || 0) > (App.ready[next] ? .5 : .12)) { prepare(next); App.lastPrep = App.time; } }
}
/* Give up a few pixels before giving up smoothness. Runs before the frame is drawn, because resizing a canvas clears it. */
const Pace = { avg: 1 / 60, t: 0, wait: 1.3, was: 0, from: 1, rest: 4, up: 4, climbed: false };
function pace(gap) {
  const p = Pace; if (App.paused || gap > .5) return; p.avg += (gap - p.avg) * (1 - exp(-gap / .4)); p.t += gap; if (p.t < p.wait) return;
  const slow = p.avg > .0245; let to = App.res; p.wait = 1.3;
  if (p.was && p.avg > p.was * .93) { to = p.from; p.was = 0; p.wait = p.rest *= 3; }                            // fewer pixels did not help, so it was not the pixels: leave them alone for a while
  else if (slow) { if (p.climbed) p.up *= 4; p.climbed = false; if (to > .4) { p.was = p.avg; p.from = to; to = max(.4, to * clamp(sqrt(.0165 / p.avg), .6, .9)); } }
  else { p.was = 0; p.climbed = false; if (to < 1 && p.t > p.up) { to = min(1, to * 1.25); p.climbed = true; } }      // smooth again: ask for more, and after a refusal wait four times as long
  if (to !== App.res) { App.res = to; p.t = 0; layout(); }
}
const refit = () => { const W = canvas.width, H = canvas.height; layout(); App.dirty = true; App.still = false; if (begun && (canvas.width !== W || canvas.height !== H)) render(); };
addEventListener('resize', refit); new ResizeObserver(refit).observe(book);
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());
window.pelican = { Sound, App, step, render, remember, begin, layout, tick, rideTo, wholePage, enter, again, ring, hop: () => hop(App.B, WORLDS[App.leg]), P, Rider, V, gl, shout, placeCaptions, dials, prepare };
const boot = data => (document.fonts ? Promise.race([document.fonts.load('40px Mansalva'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => begin(data || {}));
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ leg: App.leg, x: localX(App.T), seen: App.seen }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
