/* ═══ 12. The page ════════════════════════════════════════════════════════════ */

const ADA = 'we may say most aptly that the Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.';
const $ = id => document.getElementById(id), root = document.documentElement;

const BASKETS = [
  { id: 'market', accent: '#c4243f', name: 'Market day', paper: '#c9b9d9', paint: '#bba6d0', warp: '#e4d9c2', line: '#2a2350', ink: '#2a2350', yarns: ['#c4243f', '#1f6a94', '#e8871a', '#4f7a34', '#efb91f', '#7b3f86'], notes: [71, 69, 66, 64, 62, 57, 50, 45] },
  { id: 'midnight', accent: '#c0476a', name: 'Midnight', paper: '#27357d', paint: '#2f409a', warp: '#2b3a86', line: '#f3ecd9', ink: '#eef0ff', yarns: ['#f0e8d8', '#8fc3e8', '#f2a7b4', '#e9c75a', '#c9d4ff', '#7fd0b5'], notes: [70, 68, 63, 62, 60, 55, 48, 43] },
  { id: 'marigold', accent: '#c9301f', name: 'Marigold', paper: '#efa92b', paint: '#e39a1c', warp: '#f3e9d2', line: '#5a1530', ink: '#4a1028', yarns: ['#c9301f', '#1d6e73', '#e4578a', '#2f5a9c', '#8a3b1e', '#d9741a'], notes: [74, 72, 69, 67, 64, 60, 53, 48] },
  { id: 'rose', accent: '#b3163a', name: 'Rose garden', paper: '#e9a3a4', paint: '#dc8f93', warp: '#f2e6d6', line: '#214a3c', ink: '#3d1226', yarns: ['#b3163a', '#2f7a55', '#e46a3c', '#7a2350', '#f2c14a', '#3f6fa3'], notes: [73, 71, 68, 66, 64, 59, 52, 47] },
];
const WOODCOL = linHex('#d6aa78'), STEEL = [.55, .55, .58], BLACK = [.05, .05, .06];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sorry = t => { $('sorry').textContent = t; $('sorry').hidden = false; document.documentElement.classList.add('broken'); };
let stage; try { stage = new Stage($('stage')); } catch (e) { sorry('This loom is drawn with WebGL 2, which this browser does not offer or has switched off. It runs in any current Chrome, Edge, Firefox or Safari.'); throw e; }
$('stage').addEventListener('webglcontextlost', () => sorry('The graphics card let go of the loom. Reload the page to pick it up again.'));
const cloth = new Cloth(Math.min(screen.width, screen.height) < 600 ? 8 : 10, 1024), loom = new Loom(), sound = new Sound(), line = new WashLine(), weaver = new Weaver(loom, cloth, sound), swarm = new Swarm();
weaver.calm = line.calm = calm;

const state = {
  mode: 'loom', blend: 0, night: 0, dark: false, basket: null, text: '', made: null, dirty: true, redress: false,
  zoom: 1, zoomTo: 1, off: [0, 0], offTo: [0, 0], ptr: null, ptrT: -9, lamp: [0, LINE_Y - 1, LINE_Z + .50], playing: null, mending: false, hover: -1, now: 0,
};
let look = null, lookFrom = null, lookT = 1;

const dyes = b => ({ paper: linHex(b.paper), paint: linHex(b.paint), warp: linHex(b.warp), yarns: [...b.yarns, b.line].map(linHex) });
function useBasket(b, first) {
  state.basket = b; const r = document.documentElement.style, light = parseInt(b.warp.slice(1, 3), 16) > 128;
  for (const [k, v] of Object.entries({ paper: b.paper, ink: b.ink, accent: b.accent, warp: light ? b.warp : b.line, 'label-ink': light ? b.line : b.paper })) r.setProperty('--' + k, v);
  lookFrom = first ? null : look; look = dyes(b); lookT = first ? 1 : 0;
  cloth.colours({ warp: look.warp, yarns: look.yarns.flat() }); sound.tune(b.notes); state.dirty = true;
}

/* ── The loom as you find it ─────────────────────────────────────────────── */
const KEEP_HEAD = 3, hems = n => Array.from({ length: n }, () => ({ kind: HEM, byte: 255, yarn: -1, word: -1, ch: -1 }));
const headRows = weaveText('', { open: true, head: KEEP_HEAD }).rows.length;
function dressLoom(first) { // someone was here before you and left the end of their cloth on the loom
  const old = weaveText(ADA, { open: true, head: 3 }), N = 130, cut = old.rows.length - N, fresh = weaveText(state.text, { open: true, head: KEEP_HEAD });
  const under = first ? [...plain(4), ...old.rows.slice(-N), ...hems(2), ...plain(5)] : plain(130);
  const border = fresh.rows.slice(0, headRows), long = fresh.rows.length > headRows + 40; weaver.dress(calm || long ? [...under, ...border] : under, calm || long ? [] : border);
  if (long) { const most = fresh.rows.slice(headRows, -36); weaver.want(most); for (const r of most) cloth.push(r); weaver.good = cloth.rows.length; loom.slide = cloth.rows.length; }
  state.sampleWords = first ? old.words.map(w => ({ ...w, r0: w.r0 - cut + 4, r1: w.r1 - cut + 4, sample: true })).filter(w => w.r0 > 4) : [];
  loom.bare = weaver.asleep = false; retext();
}
function retext() {
  const t = weaveText(state.text, { open: true, head: KEEP_HEAD }), d = weaver.keep - headRows;
  weaver.want(t.rows.slice(headRows)); state.words = t.words.map(w => ({ ...w, r0: w.r0 + d, r1: w.r1 + d })); state.chars = t.chars; state.dirty = true;
}

/* ── Camera ───────────────────────────────────────────────────────────────── */
const FOV = 25 * Math.PI / 180, TANF = Math.tan(FOV / 2);
function fitView(at, dir, points, rect, W, H) { // stand just far enough back for every point to fall inside rect
  const box = d => {
    const vp = m4.mul(m4.persp(FOV, W / H, .1, 60), m4.look(v3.add(at, v3.mul(dir, d)), at)); let a = 9, b = -9, c = 9, e = -9;
    for (const p of points) { const q = m4.apply(vp, p), x = q[0] / q[3], y = q[1] / q[3]; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); } return [a, b, c, e];
  };
  const w = (rect.r - rect.l) / W * 2, h = (rect.b - rect.t) / H * 2; let lo = 2.4, hi = 40;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, q = box(m); (q[1] - q[0] > w || q[3] - q[2] > h) ? lo = m : hi = m; }
  const q = box(hi); return { at, dir, dist: hi, shift: [(rect.l + rect.r) / W - 1 - (q[0] + q[1]) / 2, 1 - (rect.t + rect.b) / H - (q[2] + q[3]) / 2] };
}
function loomView(W, H) {
  const tall = clamp((H / W - .75) / .9), el = mix(48, 60, tall) * Math.PI / 180, room = W > 1000 ? 178 : W > 560 ? 112 : 10, pts = [];
  for (const s of [-1.29, 1.29]) pts.push([s, -.075, BEAM + .08], [s, -.20, BEAM + .08], [s, .56, -1.15]);
  return { ...fitView([0, -.05, .15], [0, Math.sin(el), Math.cos(el)], pts, { l: room, r: W - room, t: W > 760 ? 14 : 58, b: H - ($('bench').offsetHeight || 168) - 14 }, W, H), reach: [1, .8] };
}
function lineView(W, H) {
  const top = W > 760 ? 78 : 60, bottom = H - ($('rail').offsetHeight || 168) - 18, h = Math.max(120, bottom - top), pad = Math.min(60, W * .05);
  const full = line.len + .7, wide = Math.min(full, Math.max((W - pad * 2) / h * 2.62 * 2.1, 1.7)), pts = [];
  for (const s of [-wide / 2, wide / 2]) pts.push([s, LINE_Y + .12, LINE_Z], [s, LINE_Y - 2.34, LINE_Z]);
  return { ...fitView([0, LINE_Y - 1.1, LINE_Z], v3.norm([0, .015, 1]), pts, { l: pad, r: W - pad, t: top, b: bottom }, W, H), reach: [full / 2, 1.25], wide };
}
// look closer, and slide about; offsets are measured across the picture in world units
function limitOffset(o, z, base) { const wide = base.wide ? base.wide / 2 : 1.25, x = Math.max(0, base.reach[0] - wide / z + (z > 1.02 ? .1 : 0)), y = base.reach[1] * (1 - 1 / z); return [clamp(o[0], -x, x), clamp(o[1], -y, y)]; }
function aim(base, z, o) {
  const right = v3.norm(v3.cross([0, 1, 0], base.dir)), up = v3.cross(base.dir, right), at = v3.add(base.at, v3.add(v3.mul(right, o[0]), v3.mul(up, o[1])));
  return { eye: v3.add(at, v3.mul(base.dir, base.dist / z)), at, shift: base.shift, fov: FOV };
}
const mixView = (a, b, t) => ({ eye: v3.mix(a.eye, b.eye, t), at: v3.mix(a.at, b.at, t), fov: FOV, shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] });
function across(x, y, base) { return [(x / innerWidth * 2 - 1 - base.shift[0]) * TANF * innerWidth / innerHeight, (1 - y / innerHeight * 2 - base.shift[1]) * TANF]; }
function zoomAt(x, y, k) {
  const b = state.base, z = clamp(state.zoomTo * k, 1, 7), q = across(x, y, b), d = b.dist * (1 / state.zoomTo - 1 / z);
  state.offTo = limitOffset([state.offTo[0] + q[0] * d, state.offTo[1] + q[1] * d], z, b); state.zoomTo = z; state.dirty = true;
}
function slideBy(dx, dy) { const b = state.base, k = b.dist / state.zoomTo * 2 * TANF / innerHeight; state.offTo = limitOffset([state.offTo[0] - dx * k, state.offTo[1] + dy * k], state.zoomTo, b); state.dirty = true; }

function lightFor(t, L, view, wide, night) {
  const paper = L.paper, lum = v3.dot(paper, [.3, .55, .15]), dark = clamp((.16 - lum) / .13), cx = t > .5 ? view.at[0] : 0, half = mix(2.9, clamp(wide / 2 / state.zoom + 1.3, 2.4, 9), t);
  const day = 1 - ease(night * 1.8), lamp = ease((night - .45) / .5), sun = mix(1, .92, t) * mix(1, 1.28, dark) * day, sky = mix(1, 1.35, dark) * mix(1, 1.28, t);
  return {
    sun: v3.norm(v3.mix(v3.norm([-.64, .74, -.22]), v3.norm([-.50, .46, .73]), t)), sky: v3.norm(v3.mix([.05, 1, .12], [.1, .55, .83], t)), centre: v3.mix([0, 0, -.2], [cx, LINE_Y - 1.1, LINE_Z - .3], t), half: [half, half],
    spread: mix(.050, .060, t), skySize: mix(.34, .5, t), sunCol: [1.36, 1.29, 1.17].map(v => v * sun), skyCol: [.40, .40, .47].map((v, i) => v * sky * mix([.035, .045, .105][i], 1, day)), bounce: paper.map((v, i) => (v * .52 + .02) * mix([.03, .035, .075][i], 1, day)),
    exposure: 1, paper, pool: t < .5 ? [-.5, 0, 0, .60] : [cx - 1, LINE_Y - .6, WALL, .70], byLamp: night > .5, lamp: [...state.lamp, lamp * .50], lampCol: [1, .63, .29],
    slots: [L.paint, WOODCOL, STEEL, L.yarns[0], paper, BLACK].flat(),
  };
}

// How plain paper looks where the words stand; their halo has to match it.
function paperAt(light, n, at) {
  const nl = Math.max(0, v3.dot(n, light.sun)) ** 1.12, up = v3.dot(n, light.sky) * .5 + .5, d = v3.sub(at, light.pool), dim = mix(1.06, light.pool[3], ease((Math.hypot(d[0] * .21, d[1] * .24, d[2] * .24) - .2) / .8));
  return 'rgb(' + light.paper.map((v, i) => { let c = v * dim * (light.sunCol[i] * nl + mix(light.bounce[i], light.skyCol[i], up)); c = c * (1 + c * .12) / (1 + c * .55) * 1.18; return Math.round(255 * clamp(c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)); }).join() + ')';
}
let halo = '';

/* ── Words beside the cloth, and the letter in the shafts ─────────────────── */
stage.pxAt = p => { const a = stage.project(p), b = stage.project([p[0] + .1, p[1], p[2]]); return Math.hypot(a[0] - b[0], a[1] - b[1]) * 10; };
const bandEls = new Map();
function placeBands(show) {
  const seen = new Set();
  if (show > .02 && !loom.bare && innerWidth >= 560) for (const w of [...state.sampleWords, ...state.words]) {
    const top = Math.min(w.r1, cloth.rows.length - 1), z = (loom.slide - (w.r0 + top + 1) / 2) * ROW;
    if (top < w.r0 || z > BEAM - .02 || z < 0) continue;
    const key = (w.sample ? 's' : 'u') + w.r0; seen.add(key); let el = bandEls.get(key);
    if (!el) { el = document.createElement('span'); $('bands').append(el); bandEls.set(key, el); }
    if (el._t !== w.text) el.textContent = el._t = w.text;
    const at = [-1.325, -.05, z], p = stage.project(at), k = stage.pxAt(at) / 330, fade = clamp((BEAM - .02 - z) / .16) * clamp(z / .02 + .4) * show;
    el.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-100%,-50%) scale(${clamp(k, innerWidth > 760 ? .68 : .86, 1.35).toFixed(3)})`; el.style.opacity = fade.toFixed(2);
  }
  for (const [k, el] of bandEls) if (!seen.has(k)) { el.remove(); bandEls.delete(k); }
}
const bitsEl = $('bits'), bigEl = bitsEl.firstElementChild, bitEls = [...bitsEl.querySelectorAll('i')]; let bitsOn = 0;
weaver.onRow = (row, undo) => {
  if (row.kind !== PICK || row.ch < 0 || row.part === 'back' || undo) return;
  const c = state.chars[row.ch]; bigEl.textContent = c === ' ' ? '␣' : c === '\n' ? '↵' : c; bitsOn = 1;
  bitEls.forEach((el, s) => { const u = row.byte >> s & 1; el.textContent = u; el.classList.toggle('up', !!u); });
};
function placeBits(show) {
  const o = innerWidth < 560 ? 0 : show * bitsOn; bitsEl.style.opacity = o; if (o < .02) return;
  const X = 1.355, size = clamp(stage.pxAt([X, .4, -.9]) * .044, 11, 20); let my = 0, mx = 0;
  bitEls.forEach((el, s) => { const p = stage.project([X, .37 + loom.lift[s] * LIFT * .35, shaftZ(s)]); el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(0,-50%)`; el.style.fontSize = size + 'px'; my += stage.project([X, .37, shaftZ(s)])[1] / 8; mx = Math.max(mx, p[0]); });
  bigEl.style.transform = `translate(${(mx + size + 8).toFixed(1)}px,${my.toFixed(1)}px) translate(0,-54%)`;
}

/* ── Text ─────────────────────────────────────────────────────────────────── */
const field = $('text'), MAXROWS = Math.min(960, cloth.max - 64), rowsFor = t => weaveText(t, { head: 4 }).rows.length;
function takeText() {
  let t = field.value; if (rowsFor(t) > MAXROWS) { const c = [...t]; while (c.length && rowsFor(c.join('')) > MAXROWS) c.splice(-Math.max(1, c.length >> 5)); t = field.value = c.join(''); }
  state.text = t; const left = Math.max(0, Math.floor((MAXROWS - rowsFor(t)) / 2.4));
  $('hint').textContent = !t ? 'Each letter is one throw of the shuttle.' : left < 2 ? 'That is all the warp there is.' : left < 40 ? `Nearly out of warp. Room for about ${left} more letters.`
    : /\S\s/u.test(t) ? 'Backspace unpicks. Cut it off when it says what you want.' : 'Press space and the loom weaves the word back again.';
  if (!CSS.supports('field-sizing', 'content')) { field.style.height = 'auto'; field.style.height = field.scrollHeight + 'px'; }
}
field.addEventListener('input', () => { state.copy = null; takeText(); retext(); sound.wake(); });
for (const tap of ['touchend', 'click']) addEventListener(tap, e => { if (e.target !== $('sound')) sound.wake(); }, { capture: true, passive: true }); // a phone only lets sound start during a tap
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.rest(); else if (sound.ctx) sound.wake(); });
addEventListener('keydown', e => {
  sound.wake(); if (document.querySelector('dialog[open]')) return;
  if (state.mode === 'line') { if (e.key === 'Escape') toLoom(); return; }
  const a = document.activeElement, idle = !a || a === document.body || a === $('stage');
  if (a === field || e.metaKey || e.ctrlKey || (!idle && (e.key.length > 1 || e.key === ' '))) return;
  if (e.key.length === 1 || e.key === 'Backspace') field.focus();
});

/* ── Off the loom ─────────────────────────────────────────────────────────── */
function hangUp(made, text) {
  state.made = made; line.holes = null; line.mark = null; cloth.load(made.rows); line.hang(made.rows.length); if (calm) line.settle(5);
  state.zoomTo = 1; state.offTo = [-99, 0]; state.lost = null; state.ruined = false; showReading();
}
function cut() {
  if (state.mode === 'line') return;
  sound.wake(); sound.snip(); state.mode = 'line'; state.redress = false; loom.bare = weaver.asleep = true; $('bench').hidden = true; $('rail').hidden = false; field.blur();
  hangUp(weaveText(state.text.trim() ? state.text : ADA)); state.off = [0, 0];
}
function toLoom() {
  stopPlay(); lights(true); state.mode = 'loom'; state.redress = true; state.zoomTo = 1; state.offTo = [0, 0]; $('rail').hidden = true; $('bench').hidden = false; line.mark = null; line.grab = null; field.focus({ preventScroll: true });
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function showReading() {
  const box = $('reading'), { chars, words, rows } = state.made; box.textContent = ''; state.charEls = []; let at = 0;
  words.forEach((w, i) => {
    if (w.ch0 > at) box.append(chars.slice(at, w.ch0).join(''));
    const s = document.createElement('span'); s.dataset.w = i; for (let c = w.ch0; c <= w.ch1; c++) { const e = document.createElement('i'); e.textContent = chars[c]; state.charEls[c] = e; s.append(e); } box.append(s); at = w.ch1 + 1;
  });
  $('facts').textContent = `${plural(words.length, 'word')}, ${plural(chars.filter(c => /\S/u.test(c)).length, 'letter')}, ${rows.filter(r => r.kind === PICK).length} throws of the shuttle. ${line.len + .8 > lineView(innerWidth, innerHeight).wide + .2 ? 'It runs off the edge, so drag the wall to follow it.' : matchMedia('(hover: none)').matches ? 'Pull at it, or pinch to see the threads.' : 'Pull at it, or scroll in to see the threads.'}`;
  buttons();
}
function buttons() {
  $('moths').textContent = state.dark ? 'Shoo the moths out' : 'Let the moths in'; $('darn').hidden = !(line.holes?.any && !state.mending && !state.ruined); $('play').textContent = state.playing ? 'Stop' : 'Play it';
}
function wordAt(V) { const r = Math.floor(V), i = state.made.words.findIndex(w => r >= w.r0 && r <= w.r1); return i; }
function point(i) { // light up a word in the sentence and in the cloth together
  if (state.hover === i) return; state.hover = i; for (const s of $('reading').querySelectorAll('span')) s.classList.toggle('on', +s.dataset.w === i);
  const w = state.made?.words[i]; if (!state.playing) line.mark = w ? [w.r0, w.r1 + 1, .32, 0] : null;
}

/* ── Playing the cloth ────────────────────────────────────────────────────── */
const TEMPO = 10.5; // rows a second
function play(from = 0, to = state.made.rows.length) {
  if (state.playing) return stopPlay(); sound.wake();
  state.playing = { r: from, shown: from, to, before: 0, t0: null, wait: 0 }; buttons();
}
function stopPlay() { if (!state.playing) return; state.playing = null; line.mark = null; state.hover = -2; point(-1); buttons(); }
function playTick(dt) {
  const p = state.playing; if (!p) return; const live = sound.ready, clock = live ? sound.ctx.currentTime : state.now;
  if (p.live !== live || clock - p.clock > .5) Object.assign(p, { live, t0: null, wait: 0 }); p.clock = clock; // the sound came or went, or its clock ran on while nobody was looking: carry on from the same row
  if (p.t0 === null) { if (!live && sound.on && (p.wait += dt) < .5) return; p.t0 = clock + .08 - p.r / TEMPO; }
  while (p.r < p.to && p.t0 + p.r / TEMPO < clock + .13) {
    const row = state.made.rows[p.r]; if (row.kind === PICK && rowAlive(p.r)) { sound.strum(row.byte, { gain: row.part === 'back' ? .72 : 1, before: p.before, down: row.part === 'back', when: Math.max(0, p.t0 + p.r / TEMPO - clock) }); p.before = row.byte; } else p.before = 0; p.r++;
  }
  const at = Math.floor((clock - p.t0) * TEMPO); if (at >= p.to) return stopPlay();
  if (at !== p.shown && at >= 0) { p.shown = at; line.mark = [at, at + 1, 1.3, 0]; const i = wordAt(at); for (const s of $('reading').querySelectorAll('span')) s.classList.toggle('on', +s.dataset.w === i); }
  const b = state.base; if (b?.wide && b.reach[0] * 2 > b.wide / state.zoomTo + .1) state.offTo = limitOffset([(at / state.made.rows.length - .5) * line.span, state.offTo[1]], state.zoomTo, b);
}
const rowAlive = r => { if (!line.holes?.any) return true; for (let e = 0; e < ENDS; e += 2) if (!line.holes.gone(r, e)) return true; return false; };

/* ── Moths ────────────────────────────────────────────────────────────────── */
function lights(on) {
  if (state.dark === !on) return; state.dark = !on; document.documentElement.classList.toggle('night', state.dark);
  if (state.dark) { state.zoomTo = 1; swarm.start(line); line.grab = null; } else { swarm.stop(); if (line.holes?.any) { swarm.changed = false; measure(); } } buttons();
}
// Which letters can still be read? A letter survives while every one of its eight
// shafts still shows somewhere along either of its rows, and the key does too.
function measure() {
  const { rows, chars } = state.made, H = line.holes, cell = (r, e) => !rows[r] || H.gone(r, e) ? 0 : lifted(rows[r], e) ? 1 : -1;
  const read = readCloth(cell, rows.length), bits = chars.map(() => ({}));
  rows.forEach((row, r) => { if (row.ch < 0) return; const m = bits[row.ch]; let b = m[row.nth || 0] || 0; if (read) for (let e = 0; e < ENDS && b !== 255; e++) if (read.shaftOf[e] >= 0 && !H.gone(r, e)) b |= 1 << read.shaftOf[e]; m[row.nth || 0] = b; });
  state.lost = new Set(chars.map((c, i) => /\s/u.test(c) || Object.values(bits[i]).every(b => b === 255) ? -1 : i).filter(i => i >= 0)); state.keyGone = !read;
  state.charEls.forEach((el, i) => el.classList.toggle('gone', state.lost.has(i)));
  const pc = Math.round(H.share * 100), n = state.lost.size; state.ruined = n >= chars.filter(c => /\S/u.test(c)).length;
  $('facts').textContent = pc < 1 ? 'Moths come to the light. Your pointer is the lamp.' : `${pc}% eaten. ` + (state.ruined ? state.keyGone && pc < 90 ? 'They have had the diamonds, and without the key nobody can read the rest.' : 'There is nothing left to read, or to darn.' : n ? `${plural(n, 'letter')} gone for good.` : 'Every letter can still be read.');
}
function darn() { // weave back whatever can still be read
  lights(true); stopPlay(); measure(); sound.wake(); sound.mended(); const made = state.made, chars = made.chars.map((c, i) => state.lost.has(i) ? '_' : c), text = chars.join(''), n = state.lost.size, next = weaveText(text);
  if (state.text.trim() || n) { state.text = text; field.value = text; takeText(); }
  const same = next.rows.length === made.rows.length; state.mending = same; state.made = next;
  if (same) cloth.load(next.rows); else hangUp(next); showReading();
  $('facts').textContent = n ? `Darned. ${plural(n, 'letter')} could not be read, so there is a gap in ${n === 1 ? 'its' : 'their'} place.` : 'Darned, from nothing but the threads that were left.';
}

/* ── A picture to keep ─────────────────────────────────────────────────────── */
const camera = new Camera(stage, cloth);
function takePicture(opt) { // always by daylight, whatever the moths are doing
  const rows = state.made.rows.length, light = lightFor(1, look, { at: [0, 0, 0] }, 4, 0);
  Object.assign(light, { sun: v3.norm([-.50, .52, .62]), pool: [0, 0, 0, 1.06], spread: .05 });
  return camera.shoot({ rows, light, warp: look.warp, holes: line.holes?.any ? line.holes : null, holeScale: line.holeScale, ...opt });
}

async function showPicture() {
  const b = $('save'); if (b.disabled) return; b.disabled = true; b.textContent = 'Laying it flat'; stopPlay();
  try {
    await new Promise(r => setTimeout(r, 30)); const c = await takePicture(), px = c.getContext('2d').getImageData(4, 4, 1, 1).data, ratio = c.width / c.height, img = $('shot');
    state.shot = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); if (img.src) URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(state.shot); await img.decode().catch(() => { });
    img.alt = `Woven cloth that says: ${state.made.chars.join('')}`; $('picture').style.setProperty('--sheet', `rgb(${px[0]},${px[1]},${px[2]})`); $('picture').style.setProperty('--ink', state.basket.ink);
    img.style.cssText = ratio < 1.7 ? `height:min(52dvh,${Math.round(560 / Math.max(ratio, .8))}px);width:auto;max-width:100%;object-fit:contain` : `width:max(100%,${Math.round(190 * ratio)}px);height:auto`;
    $('kept').textContent = tip; $('picture').showModal();
  } finally { b.disabled = false; b.textContent = 'Save a picture'; }
}

/* ── Files out ────────────────────────────────────────────────────────────── */
// On claude.ai the page may only hand files over through the viewer's own prompt; opened from disk it can save by itself.
const inFrame = !!window.claude?.use, vault = inFrame ? window.claude.use('downloads').catch(() => null) : Promise.resolve({ async save({ filename, data }) { const a = document.createElement('a'), u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/plain' })); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); return { status: 'saved' }; } });
let tip = '', asked = false; vault.then(v => { asked = true; if (!v) { $('keep').hidden = $('wif').hidden = true; tip = 'To keep it, right-click the picture, or press and hold it.'; $('kept').textContent = tip; } });
const fileName = () => unaccent(state.made.chars.join('').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 5).join('-').slice(0, 48).replace(/-$/, '') || 'cloth';
async function save(filename, data, tell, done) {
  if (!asked) tell('One moment.');
  try { const v = await vault; if (!v) throw 0; await v.save({ filename, data }); tell(done); }
  catch (e) { tell(e?.code === 'declined' ? 'Not saved.' : e?.code === 'rate_limited' ? 'There is already a file waiting for your answer.' : 'This view cannot save files. Open the page in a browser to save.'); }
}
$('save').addEventListener('click', showPicture);
$('keep').addEventListener('click', () => save(fileName() + '.jpg', state.shot, t => $('kept').textContent = t, 'Saved.'));
$('wif').addEventListener('click', () => { const b = state.basket, t = weaveFile(state.made, state.made.chars.join(''), { warp: b.warp, yarns: b.yarns, line: b.line });
  save(fileName() + (inFrame ? '.wif.txt' : '.wif'), t, m => $('facts').textContent = m, inFrame ? 'Saved as text. Take the .txt off its name and weaving programs will open it.' : 'Saved. Weaving programs will open it.'); });

/* ── Cloth in, from a picture ─────────────────────────────────────────────── */
async function copyFrom(file) {
  if (!file) return; const say = t => $('hint').textContent = t; if (state.mode === 'line') toLoom(); state.copy = null; say('Looking for the diamonds.');
  let got = null; try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 8192 / Math.max(bmp.width, bmp.height), Math.sqrt(16e6 / (bmp.width * bmp.height))), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height); await new Promise(r => setTimeout(r, 30)); got = readPicture(x.getImageData(0, 0, c.width, c.height));
  } catch { say('That file does not open as a picture.'); return; }
  const gap = /[\x00-\x09\x0b-\x1f\x7f\ufffd]/, chars = [...(got?.text.trimEnd() || '')], lost = chars.filter(c => gap.test(c)).length, text = chars.map(c => gap.test(c) ? '_' : c).join('');
  if (!text.trim() || lost > chars.filter(c => /\S/u.test(c)).length * .6) { say('No cloth to read in that picture. It needs a diamond border, because that is the key.'); return; }
  if (got.px < 1.9 && lost > 2) { say('That picture is too small to follow every thread. Try the full-size one.'); return; }
  const ycc = h => { const [r, g, b] = hexRgb(h).map(v => v * 255), Y = r * .3 + g * .59 + b * .11; return [(b - Y) * .85, (r - Y) * 1.05]; }, far = (a, c) => Math.hypot(a[1] - c[0], a[2] - c[1]);
  const best = BASKETS.map(b => [far(got.paper, ycc(b.paper)) + far(got.warp, ycc(b.warp)), b]).sort((a, b) => a[0] - b[0])[0]; if (best[0] < 90) chooseBasket(best[1]);
  field.value = ''; takeText(); retext(); field.blur(); state.copy = { chars: [...text], i: 0, t: 0, lost, thin: got.gone > .6 }; say('Copying it out.');
}
function copyTick(dt) { // the loom types it out for you, no faster than it can weave
  const c = state.copy; if (!c || state.mode !== 'loom' || state.blend > .1) return; c.t += dt * (weaver.left > 14 ? 0 : c.chars.length > 160 ? 60 : 18); let n = Math.floor(c.t); if (!n) return; c.t -= n;
  while (n-- > 0 && c.i < c.chars.length) field.value += c.chars[c.i++]; takeText(); retext(); $('hint').textContent = 'Copying it out.';
  if (c.i >= c.chars.length) { state.copy = null; $('hint').textContent = c.lost ? `Copied, with ${plural(c.lost, 'gap')} where the threads were past reading.` : c.thin ? 'Copied from what little was left, so check it for slips.' : 'Copied, letter for letter, from the picture.'; }
}
$('file').addEventListener('change', e => { copyFrom(e.target.files[0]); e.target.value = ''; });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); copyFrom(f); } });
let over = 0; const holds = e => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', e => { if (holds(e)) { over++; document.documentElement.classList.add('dropping'); } });
addEventListener('dragleave', e => { if (holds(e) && --over <= 0) { over = 0; document.documentElement.classList.remove('dropping'); } });
addEventListener('dragover', e => { if (holds(e)) e.preventDefault(); });
addEventListener('drop', e => { if (!holds(e)) return; e.preventDefault(); over = 0; document.documentElement.classList.remove('dropping'); for (const d of document.querySelectorAll('dialog[open]')) d.close(); copyFrom(e.dataTransfer.files[0]); });

/* ── How it works: a weaver's draft of one of your own words ──────────────── */
function drawDraft() {
  const words = weaveText(state.text).words.filter(w => /^[\x21-\x7e]{2,7}$/.test(w.text)), word = words.length ? words[words.length - 1].text : 'moth', rows = weaveText(word).rows.filter(r => r.word === 0), N = 29, S = 14, L = 166, top = 8 * 9 + 16, b = state.basket;
  const put = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`; let o = '';
  for (let e = 0; e < N; e++) { o += `<line x1="${L + (e + .5) * S}" x2="${L + (e + .5) * S}" y1="0" y2="${top - 4}" stroke="var(--ink)" stroke-opacity=".2"/>` + put(L + e * S + 3.5, (7 - THREADING[e]) * 9 + 1, S - 7, 7, 'var(--ink)', ' rx="1.5"'); }
  rows.forEach((r, i) => { const y = top + i * S * 1.5;
    o += `<text x="12" y="${y + 16}" font-size="19" font-weight="800" text-anchor="middle"></text>` + [...Array(8).keys()].map(s => { const u = r.byte >> 7 - s & 1; return `<text x="${38 + s * 15}" y="${y + 15.5}" font-size="14" text-anchor="middle" font-weight="${u ? 800 : 400}" fill-opacity="${u ? 1 : .62}">${u}</text>`; }).join('');
    o += put(L, y, N * S, S * 1.5, b.warp); for (let e = 0; e < N; e++) { if (lifted(r, e)) { o += `<line x1="${L + (e + .5) * S}" x2="${L + (e + .5) * S}" y1="${y}" y2="${y + S * 1.5}" stroke="${b.line}" stroke-opacity=".16" stroke-width="1"/>`; continue; } let k = e; while (k + 1 < N && !lifted(r, k + 1)) k++; o += put(L + e * S + .7, y + 1.6, (k - e + 1) * S - 1.4, S * 1.5 - 3.2, b.yarns[r.yarn], ' rx="5"'); e = k; } });
  const svg = $('draft'); svg.setAttribute('viewBox', `0 0 ${L + N * S} ${top + rows.length * S * 1.5}`); svg.innerHTML = o; svg.setAttribute('aria-label', `Weaving draft of the word ${word}`);
  const chars = [...word]; [...svg.querySelectorAll('text[font-size="19"]')].forEach((t, i) => t.textContent = chars[i < chars.length ? i : 2 * chars.length - 2 - i]);
  $('draft-says').textContent = `“${word}”, the way a weaver would draw it. The zigzag on top says which shaft each thread hangs on. Every row below is one letter, its eight bits, and what they do to the threads.`;
}
$('how').addEventListener('click', () => { drawDraft(); $('about').showModal(); $('about').scrollTop = 0; });
for (const d of document.querySelectorAll('dialog')) { d.querySelector('.close').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }); }

/* ── Pointer ──────────────────────────────────────────────────────────────── */
// Seen whole, the cloth is there to be pulled. Seen close, a drag moves you along it instead.
const canvas = $('stage'), touches = new Map(), close = () => state.zoomTo > 1.25; let drag = null, lastEnd = null;
canvas.addEventListener('pointerdown', e => {
  sound.wake(); canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); state.ptr = [e.clientX, e.clientY]; state.ptrT = state.now;
  if (touches.size === 2) { drag = null; line.grab = null; return; }
  if (state.mode === 'line' && state.blend > .9 && !state.dark && !close()) { const h = line.pick(e.clientX, e.clientY, stage); if (h) { line.hold(h); if (line.grab) { drag = { grab: h, d: line.p[2] }; canvas.style.cursor = 'grabbing'; return; } } }
  drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (close() && !state.dark) canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  const was = touches.get(e.pointerId); state.ptr = [e.clientX, e.clientY]; state.ptrT = state.now; state.ptrNew = true;
  if (touches.size === 2 && was) { const [a, b] = [...touches.entries()].map(([id, p]) => id === e.pointerId ? null : p).filter(Boolean).concat([[e.clientX, e.clientY]]); const d0 = Math.hypot(was[0] - a[0], was[1] - a[1]), d1 = Math.hypot(b[0] - a[0], b[1] - a[1]); slideBy((b[0] - was[0]) / 2, (b[1] - was[1]) / 2); if (d0 > 5) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d1 / d0); }
  else if (drag && !drag.grab && was) { slideBy(e.clientX - was[0], e.clientY - was[1]); drag.moved += Math.abs(e.clientX - was[0]); }
  if (was) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (state.mode === 'loom') strumWarp(e.clientX, e.clientY);
});
function letGo(e) { touches.delete(e.pointerId); if (drag) canvas.style.cursor = close() && !state.dark ? 'grab' : ''; state.ptrNew = true; drag = null; line.grab = null; if (e.type === 'pointerup' && state.mode === 'loom') field.focus({ preventScroll: true }); }
canvas.addEventListener('pointerup', letGo); canvas.addEventListener('pointercancel', letGo); canvas.addEventListener('pointerleave', () => { lastEnd = null; if (state.mode === 'line') point(-1); });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) slideBy(-(e.deltaX || e.deltaY), 0); else zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022))); }, { passive: false });
function strumWarp(x, y) { // the warp is a harp: run the pointer across it
  const { eye, dir } = stage.ray(x, y), w = (.02 - eye[1]) / dir[1], X = eye[0] + dir[0] * w, Z = eye[2] + dir[2] * w;
  if (Z > -.01 || Z < shaftZ(0) + .06 || Math.abs(X) > 1.0) { lastEnd = null; return; }
  const e = clamp(Math.floor((X + 1) / PITCH), 0, ENDS - 1); if (lastEnd !== null && e !== lastEnd) {
    const step = Math.sign(e - lastEnd), n = Math.abs(e - lastEnd), skip = Math.max(1, Math.ceil(n / 4));
    for (let k = 1; k <= n; k++) { const q = lastEnd + step * k; loom.hand[q] = 1; loom.handT[q] = 0; if (k % skip === 0 && sound.ready) sound.play(sound.strings[THREADING[q]], { gain: .16, pan: endX(q) * .7, wet: .6, when: k / n * .02 }); }
    weaver.idle = Math.min(weaver.idle, .56); state.dirty = true;
  }
  lastEnd = e;
}

/* ── Frame ────────────────────────────────────────────────────────────────── */
let last = 0, quality = Math.min(devicePixelRatio || 1, 2), slow = 0;
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, raw = now - last; last = now;
  if (raw > .026 && raw < .2 && document.visibilityState === 'visible') { if (++slow > 50 && quality > .8) { quality = Math.max(.8, quality - .25); slow = 0; } } else slow = Math.max(0, slow - 1);
  tick(Math.min(raw, .05));
}
function tick(dt) {
  const W = innerWidth, H = innerHeight, goal = state.mode === 'loom' ? 0 : 1; state.now += dt;
  state.blend = calm ? goal : clamp(state.blend + Math.sign(goal - state.blend) * dt / 1.5); const t = ease(state.blend);
  state.night = clamp(state.night + (state.dark ? 1 : -1) * dt / 1.3); if (lookT < 1) lookT = Math.min(1, lookT + dt / .6);
  if (state.redress && state.blend < .55) { state.redress = false; line.len = 0; dressLoom(false); }
  copyTick(dt); if (state.blend < 1) { weaver.update(dt); loom.fade(dt); }
  bitsOn = weaver.idle > 2.2 ? Math.max(0, bitsOn - dt * 1.6) : bitsOn;
  const resting = state.mode === 'loom' && state.blend === 0 && weaver.still && !state.copy && lookT >= 1 && bitsOn <= 0 && !loom.humming && Math.abs(state.zoom - state.zoomTo) < .001;
  if (resting && !state.dirty) return; state.dirty = false;

  root.classList.toggle('near', close()); stage.resize(quality); const showLine = state.blend > 0 && line.len > 0, a = loomView(W, H), b = showLine ? lineView(W, H) : a, base = state.base = state.mode === 'line' && showLine ? b : a;
  state.offTo = limitOffset(state.offTo, state.zoomTo, base); if (state.blend < .5 && state.mode === 'line') state.off = [...state.offTo];
  const k = calm ? 1 : 1 - Math.exp(-dt * 11), kz = calm ? 1 : 1 - Math.exp(-dt * 14); state.zoom *= Math.pow(state.zoomTo / state.zoom, kz); state.off = state.off.map((v, i) => mix(v, state.offTo[i], state.playing ? 1 - Math.exp(-dt * 3) : k));
  const view = mixView(state.mode === 'loom' ? aim(a, state.zoom, state.off) : aim(a, 1, [0, 0]), state.mode === 'line' ? aim(b, state.zoom, state.off) : aim(b, 1, [0, 0]), t);
  const L = lookFrom && lookT < 1 ? { paper: v3.mix(lookFrom.paper, look.paper, ease(lookT)), paint: v3.mix(lookFrom.paint, look.paint, ease(lookT)), warp: v3.mix(lookFrom.warp, look.warp, ease(lookT)), yarns: look.yarns } : look;

  if (showLine) {
    if (stage.vp && state.ptr) { // the hand and the lamp follow the pointer
      const { eye, dir } = stage.ray(...state.ptr);
      if (drag?.grab && line.grab) line.grab.to = v3.add(eye, v3.mul(dir, drag.grab.w * .97));
      else if (state.mode === 'line' && state.blend > .9 && state.ptrNew && !state.dark && !state.playing && !drag) { const h = line.pick(...state.ptr, stage); point(h ? wordAt(h.V) : -1); canvas.style.cursor = h || close() ? 'grab' : ''; state.ptrNew = false; }
      if (state.dark && state.now - state.ptrT < 5) { const w = (LINE_Z + .50 - eye[2]) / dir[2]; state.lampTo = v3.add(eye, v3.mul(dir, w)); }
    }
    if (state.dark && (state.now - state.ptrT >= 5 || !state.lampTo)) state.lampTo = [Math.sin(state.now * .23) * Math.min(line.span * .38, base.wide * .4) + state.off[0], LINE_Y - 1.05 + Math.sin(state.now * .37) * .55, LINE_Z + .50];
    if (state.lampTo) state.lamp = v3.mix(state.lamp, state.lampTo, 1 - Math.exp(-dt * 9));
    line.wind = mix(.8, .28, state.night); line.update(dt); if (state.night > 0 || swarm.list.length) swarm.update(dt, state.lamp, sound, state.night); if (state.night > .5) sound.crickets(dt, state.night); line.holes?.fall(dt);
    if (swarm.changed && !state.mending && state.now - (state.measured || 0) > .3) { state.measured = state.now; swarm.changed = false; measure(); buttons(); }
    if (state.mending && !line.holes?.mend(Math.exp(-dt * 3.2))) { state.mending = false; line.holes = null; buttons(); }
    playTick(dt);
  }
  const light = lightFor(t, L, view, b.wide || 4, state.night), scene = { solids: [], threads: [], cloths: [] }, add = s => { for (const k in scene) scene[k].push(...s[k]); };
  if (t < .999) add(loom.scene(L.warp, L.yarns[Math.max(0, weaver.bob)], [L.paint, WOODCOL, STEEL, L.yarns[0], L.paper, BLACK]));
  if (showLine) { add(line.scene(L.warp, light.slots)); scene.solids.push(...swarm.solids()); }
  stage.draw(view, light, scene, cloth);
  const h = t < .5 ? paperAt(light, [0, 1, 0], [0, FLOOR, 2.2]) : paperAt(light, [0, 0, 1], [view.at[0], LINE_Y - 3, WALL]); if (h !== halo) root.style.setProperty('--wall', halo = h);
  const glow = $('lamp'); glow.style.opacity = light.byLamp ? ease((state.night - .5) / .4) : 0; if (light.byLamp) { const p = stage.project(state.lamp); glow.style.transform = `translate(${p[0]}px,${p[1]}px)`; } const show = state.mode === 'loom' ? 1 - t * 3 : 0; placeBands(show); placeBits(show);
}

/* ── Controls ─────────────────────────────────────────────────────────────── */
$('yarns').insertAdjacentHTML('beforeend', BASKETS.map((b, i) => `<label title="${b.name}"><input type="radio" name="yarn" value="${b.id}" ${i ? '' : 'checked'} aria-label="${b.name}"><span style="background:linear-gradient(${b.yarns.slice(0, 5).map((c, k) => `${c} ${k * 20}% ${k * 20 + 20}%`).join(',')})"></span></label>`).join(''));
$('yarns').addEventListener('change', e => useBasket(BASKETS.find(b => b.id === e.target.value)));
function chooseBasket(b) { document.querySelector(`#yarns [value=${b.id}]`).checked = true; if (b !== state.basket) useBasket(b); }
$('sound').addEventListener('click', () => { const on = !sound.on; sound.mute(!on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); });
$('cut').addEventListener('click', cut); $('back').addEventListener('click', toLoom); $('play').addEventListener('click', () => play()); $('moths').addEventListener('click', () => { sound.wake(); lights(state.dark); }); $('darn').addEventListener('click', darn);
$('reading').addEventListener('pointerover', e => { const s = e.target.closest('span'); if (!state.playing && !state.dark) point(s ? +s.dataset.w : -1); });
$('reading').addEventListener('pointerleave', () => point(-1));
$('reading').addEventListener('click', e => { const s = e.target.closest('span'); if (s && !state.dark) { stopPlay(); const w = state.made.words[+s.dataset.w]; play(w.r0, w.r1 + 1); } });
addEventListener('resize', () => state.dirty = true); document.fonts?.ready.then(() => state.dirty = true);

// a dark page starts with the midnight yarns, until you pick your own
const night = matchMedia('(prefers-color-scheme: dark)'), darkPage = () => root.dataset.theme ? root.dataset.theme === 'dark' : night.matches; let picked = false;
const follow = () => { if (!picked && state.basket !== BASKETS[+darkPage()]) chooseBasket(BASKETS[+darkPage()]); };
new MutationObserver(follow).observe(root, { attributeFilter: ['data-theme'] }); night.addEventListener('change', follow);
$('yarns').addEventListener('change', () => picked = true);

useBasket(BASKETS[+darkPage()], true); $('yarns').querySelectorAll('input')[+darkPage()].checked = true; dressLoom(true);
// a new version of the page reloads it for everyone; whatever was being typed comes back
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ text: state.text, basket: picked ? state.basket.id : '' }));
const recall = d => { if (d?.basket) { picked = true; chooseBasket(BASKETS.find(b => b.id === d.basket) || state.basket); } if (d?.text && !state.text) { field.value = d.text; takeText(); dressLoom(false); } };
hot?.ready ? hot.ready(recall) : recall(hot?.data);
requestAnimationFrame(frame);

// for the console, if you like to look behind the cloth
window.__sc = { takePicture, readPicture, state, stage, cloth, loom, weaver, line, sound, swarm, tick, useBasket, BASKETS, field, weaveText, readCloth, cut, toLoom, lights, darn, play, measure, copyFrom };
