/* ───────────────────────── lettering and controls ───────────────────────── */
/* captions belong to their panel: they come in with it and are pushed out by the next gutter */
const boxes = new Map();
function captionFor(s) {
  let e = boxes.get(s); if (e) return e; const L = LEGS[s.leg]; e = make('p', 'caption' + (s.leg === 0 ? ' title' : ''), s.leg === 0 || s.leg === LAST ? L.say : `<b>${L.name}</b>${L.say}`); if (s.leg === LAST && App.fin > 4.3) endCaption(e); captions.append(e); boxes.set(s, e); trim(e); return e;
}
/* as narrow as it can be without needing another line: no lonely last words, no empty right side */
function trim(e) { e.style.width = ''; const h = e.offsetHeight; let b = e.offsetWidth, a = b * .4; while (b - a > 1.5) { const m = (a + b) / 2; e.style.width = m + 'px'; if (e.offsetHeight > h) a = m; else b = m; } e.style.width = ceil(b + 1) + 'px'; }
const endCaption = e => { e.className = 'caption end'; e.textContent = 'This far.'; e.style.width = ''; };
function placeCaptions() {
  const v = App.view, k = App.k, F = App.full, p = App.pad, live = new Set(), hide = App.page || App.z > 0; captions.classList.toggle('quiet', hide); if (!v) return;
  if (!hide) for (let i = v.first; i <= v.last; i++) {
    const s = v.segs[i], e = captionFor(s); live.add(s); const w = e.offsetWidth, h = e.offsetHeight, y = F.y + p, at = (g, side) => ((g[2] + side * App.gut * k / 2 - g[1] * (App.h - y - h / 2) * k) / g[0]) / k, lead = h / 2 * .10;
    const l = i > v.first ? at(v.lines[i - 1].g, 1) + lead : -1e9, r = i < v.last ? at(v.lines[i].g, -1) - lead : 1e9; let x = max(F.x + p, l + p); if (r < x + w + p) x = r - w - p; e.style.transform = `translate(${(x - F.x).toFixed(1)}px,${p}px)`;
  }
  for (const [s, e] of boxes) if (!live.has(s) && !hide) { e.remove(); boxes.delete(s); }
}
/* sound effects, drawn; `at` is a place in the world */
const BURST = '<svg viewBox="0 0 76 60" aria-hidden="true"><path d="M38 6 45 17 58 8 57 21 72 22 61 31 71 42 56 41 55 54 44 45 35 57 30 44 15 51 20 38 4 34 18 27 9 14 26 18Z" fill="#fffdf6" stroke="#1d2136" stroke-width="2.6" stroke-linejoin="round"/></svg>';
function shout(text, at, cls = '', life = .95) {
  const p = project(App.lens, App.rect, at), e = make('span', 'shout ' + cls); text ? e.textContent = text : e.innerHTML = BURST; e.style.setProperty('--life', life + 's'); inkLayer.append(e); const w = e.offsetWidth, h = e.offsetHeight, F = App.full;
  e.style.left = clamp(p[0] / App.k - w / 2, F.x + 4, F.x + F.w - w - 4) + 'px'; e.style.top = clamp(App.h - p[1] / App.k - h / 2, F.y + 4, F.y + F.h - h - 4) + 'px'; setTimeout(() => e.remove(), life * 1000);
}
const inBike = p => mPt(mMul(Rider.M, Rider.steerM), p), airNow = () => WORLDS[App.leg].air;
function ring() {
  if (App.page || App.z > .02) return; const a = airNow(), at = add(inBike(bikeMeshes.bell), [.10, .22, 0]); say('bell', a);
  if (a > .6) shout('DRING!', at); else if (a > .3) shout('dring', at, '', .8); else shout('', at, '', .8);              // no air, no sound
}
listeners.push((what, x) => {
  if (what === 'catch' && airNow() > .3) shout('GLOUP', add(mPt(Rider.M, P.catchP), [.34, .46, 0]), 'wet', .8);
  if (what === 'clack') { const e = boxes.get(segAt(App.T)); e && e.offsetWidth; }
  if (what === 'answer') { const e = boxes.get(segAt(App.T)); if (e) endCaption(e); }
  if (what === 'arrive' || what === 'page' || what === 'stop') refresh();
});

/* ── odometer, route, buttons ── */
const farBox = $('far'), paceBox = $('pace'), routeNav = $('route'), here = make('span'); let farText = '', paceText = '';
here.id = 'here'; here.innerHTML = '<svg viewBox="0 0 34 24" aria-hidden="true"><g fill="none" stroke="#1d2136" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path fill="#f6f0e2" stroke="#f6f0e2" stroke-width="7" d="M7.500 17.500h19M15 14.500 24 8"/><circle cx="8" cy="17" r="5.200" fill="#f6f0e2"/><circle cx="26" cy="17" r="5.200" fill="#f6f0e2"/><path stroke="#e4462c" stroke-width="2.400" d="M8 17 13 9.500H22L15.500 17ZM22 9.500 26 17"/><path d="M11 8.500h4M22 9.500 21 6h3.500"/></g></svg>';
LEGS.forEach((l, i) => {
  const b = make('button', '', `<span>${l.name}</span>`); b.type = 'button'; b.setAttribute('aria-label', `Panel ${i + 1} of 12: ${l.name}, ${l.far}`); b.addEventListener('click', () => { if (App.paused) pause(false); rideTo(i); }); routeNav.append(b);
  const c = make('button', '', `<span>${i === 0 ? l.say : l.name}</span>`); c.type = 'button'; c.setAttribute('aria-label', `Ride in panel ${i + 1}: ${l.name}, ${l.far}`); c.addEventListener('click', () => { if (App.page && App.z > .9) { if (App.paused) pause(false); enter(i); } }); cellNav.append(c); if (i === LAST) c.className = 'last';
});
routeNav.append(here); App.route = () => { LEGS.forEach((l, i) => routeNav.children[i].classList.toggle('seen', !!App.seen[i])); };
const bellKey = $('bell'), soundKey = $('sound'), wholeKey = $('whole'), pauseKey = $('pause'), label = (b, t) => { if (b.textContent !== t) b.textContent = t; };
function refresh() { label(wholeKey, App.page ? (App.fin >= 0 || App.focus === LAST ? 'Ride again' : 'Back to the ride') : 'Whole page'); label(pauseKey, App.paused ? 'Ride' : 'Pause'); bellKey.disabled = App.page; }
function pause(on) { App.paused = on; refresh(); say('pause', on); }
bellKey.addEventListener('click', () => { if (App.paused) pause(false); ring(); });
soundKey.addEventListener('click', () => { const on = Sound.toggle(); soundKey.setAttribute('aria-pressed', on); if (on && App.paused) pause(false); });
wholeKey.addEventListener('click', () => { if (App.paused) pause(false); if (!App.page) wholePage(); else if (App.fin >= 0 || App.focus === LAST) again(); else enter(App.focus); refresh(); });
pauseKey.addEventListener('click', () => pause(!App.paused));
function dials() {
  const m = pow(10, App.lg), a = sayFar(m < .5 ? 0 : m), b = m < .5 ? 'and a long way to go' : sayTime(m) + ' at 18 km/h'; if (a !== farText) farBox.textContent = farText = a; if (b !== paceText) paceBox.textContent = paceText = b;
  const i = App.leg || 0, t = clamp(App.T.loop ? .5 : i === LAST ? 0 : App.u || 0); here.style.left = (100 / 12 * (i + .5 + (i === LAST ? 0 : t))).toFixed(2) + '%';
  const show = App.page && App.z > .985; if (cellNav.hidden === App.page) cellNav.hidden = !App.page; if (App.page) for (let k = 0; k < 12; k++) { const c = cellNav.children[k], on = App.open[k] > .9; c.classList.toggle('blank', !on && App.fin < 0); c.classList.toggle('hide', !show || (App.fin >= 0 && !on)); }
}

/* ── hands on the page ── tap: bell · hold: pedal harder · drag: walk round the bicycle */
canvas.addEventListener('pointerdown', e => { if (App.page || e.button) return; canvas.setPointerCapture(e.pointerId); const U = App.user; U.down = { x: e.clientX, y: e.clientY, yaw: U.yaw, pitch: U.pitch, moved: false, t: performance.now() }; U.timer = setTimeout(() => { if (U.down && !U.down.moved) App.hold = true; }, 240); });
canvas.addEventListener('pointermove', e => { const U = App.user, d = U.down; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && hypot(dx, dy) > 9) { d.moved = true; if (App.hold) App.hold = false; } if (d.moved) { U.yaw = clamp(d.yaw - dx * 2.1 / App.full.w, -1.1, 1.1); U.pitch = clamp(d.pitch + dy * 1.2 / App.full.h, -.1, .55); App.dirty = true; } });
const lift = tap => { const U = App.user, d = U.down; clearTimeout(U.timer); U.down = null; App.hold = false; if (tap && d && !d.moved && performance.now() - d.t < 240) { if (App.paused) pause(false); else ring(); } };
canvas.addEventListener('pointerup', () => lift(true)); canvas.addEventListener('pointercancel', () => lift(false));
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const typing = e.target.closest && e.target.closest('button'), k = e.key; let used = true;
  if (k === 'ArrowRight') App.page ? used = false : rideTo(min(App.leg + 1, LAST)); else if (k === 'ArrowLeft') App.page ? used = false : rideTo(max(App.leg - 1, 0)); else if (k === 'ArrowUp') { if (!App.page && hop(App.B, WORLDS[App.leg])) say('hop'); } else if (k === 'Shift') App.hold = true;
  else if (k === 'b') ring(); else if (k === 'p' || (k === ' ' && !typing)) pause(!App.paused); else if (k === 'Escape' && !App.page) wholePage(); else if (k === 's') soundKey.click(); else used = false; if (used && k !== 'Shift') e.preventDefault();
});
addEventListener('keyup', e => { if (e.key === 'Shift') App.hold = false; }); addEventListener('blur', () => lift(false));
addEventListener('hashchange', () => { const i = LEGS.findIndex(l => '#' + l.id === location.hash); if (i >= 0 && i !== App.leg) rideTo(i); });
