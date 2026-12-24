/* Sent as snow: the page. The crystal, the code and the reader live in core.js; the light in light.js. */
{
const $ = id => document.getElementById(id), body = document.body, root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
const wait = ms => new Promise(r => setTimeout(r, ms)), nextFrame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), dpr = () => Math.min(2.5, devicePixelRatio || 1);
const make = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const mm = f => ((2 * f.tip + 1) * .005).toFixed(1);                                  // one site is about 5 thousandths of a millimetre

/* ---------- A letter and the crystal that says it ---------- */
class Letter {
  constructor() { this.f = new core.Flake().begin(); this.rd = new core.Reader(); this.digits = []; this.chars = []; this.ends = [0]; this.tips = [1]; this.saves = []; }
  beat(d) {
    const { f, rd, digits } = this, k = digits.length;
    if (k % 16 === 0) this.saves[k / 16] ||= { f: new core.Flake().copy(f), rd: rd.clone() };
    const before = rd.st, cloud = f.cloud, ch = rd.push(d); core.beat(f, d); digits.push(d); this.ends.push(f.t); this.tips.push(f.tip);
    if (ch) { core.settle(f, before, rd.st, ch); this.chars.push({ ch, from: (this.chars.at(-1)?.to ?? 0) + 1, to: digits.length, cloud }); }
  }
  add(ch) { if (!core.room(this.f)) return false; for (const d of core.encodeChar(this.rd.st, ch).digits) this.beat(d); return true; }
  back(n) { // thaw to the first n beats
    if (n >= this.digits.length) return; const k = n >> 4, s = this.saves[k], again = this.digits.slice(k * 16, n);
    this.f.copy(s.f); this.rd = s.rd.clone(); this.digits.length = k * 16; this.ends.length = this.tips.length = k * 16 + 1; this.saves.length = k + 1; while (this.chars.length && this.chars.at(-1).to > k * 16) this.chars.pop(); again.forEach(d => this.beat(d));
  }
  follow(digits) { let n = 0; while (n < digits.length && digits[n] === this.digits[n]) n++; this.back(n); for (; n < digits.length; n++) this.beat(digits[n]); }
  get text() { return this.rd.text; }
}

/* ---------- The stage ---------- */
const sky = $('sky'), stage = $('stage'), ice = $('ice'), photo = $('photo'), note = $('note'), box = $('text'), mirror = $('mirror'), said = $('letter');
let scope = null, letter = new Letter(), goal = null, shown = 0, made = -1, frameNow = 30, lock = 0, melted = 0, dirty = true, playing = null, full = false;
let lamp = 'ultra', from = palette(lamp), to = from, lit = 1, S = 600;
const hot = { a: 1, b: 0, v: 0, goal: 0 }; let ghost = 1, ghostGoal = 1;                  // how visible the crystal on the stage is
try { scope = new Microscope(ice); } catch (e) { note.textContent = 'This browser cannot draw the ice: ' + e.message + '.'; }

const measure = () => {
  S = stage.clientWidth; ice.width = ice.height = Math.round(Math.min(2000, S * 1.3 * dpr())); const a = sky.getBoundingClientRect(), b = stage.getBoundingClientRect();
  sky.style.setProperty('--gx', b.left - a.left + S / 2 + 'px'); sky.style.setProperty('--gy', b.top - a.top + S / 2 + 'px'); sky.style.setProperty('--gr', Math.min(S * .7425, a.bottom - b.top - S / 2) + 'px');
  place(); size(); dirty = true;
};
const setLamp = name => {
  from = colours(); to = palette(name); lit = still.matches ? 1 : 0; lamp = name; const l = LAMPS[name]; root.style.setProperty('--g0', l.ground[0]); root.style.setProperty('--g1', l.ground[1]); root.style.setProperty('--dry', l.dry); root.style.setProperty('--mark', l.mark);
  const r = document.querySelector(`#lamps [value=${name}]`); if (r) r.checked = true; dirty = true; drawSteps.later?.();
};
const colours = () => lit >= 1 ? to : blend(from, to, lit * lit * (3 - 2 * lit));
const clockAt = b => { if (b >= letter.digits.length) return 1e9; const k = Math.floor(b), e = letter.ends; return Math.max(0, e[k] - .5 + (b - k) * (e[k + 1] - e[k])); };
const tipAt = b => letter.tips[clamp(Math.ceil(b), 0, letter.tips.length - 1)];

function grow(dt) { // keep the crystal in step with what is written
  if (!goal) return; const { chars, digits } = letter; let k = 0; while (k < goal.length && k < chars.length && chars[k].ch === goal[k]) k++;
  const end = k ? chars[k - 1].to : 0;
  if (digits.length > end) { // something was taken away: thaw back to there first
    if (shown > end && !still.matches) shown = Math.max(end, shown - dt * Math.max(60, (shown - end) * 9)); else { letter.back(end); shown = Math.min(shown, end); full = false; }
    dirty = true; return;
  }
  for (const t0 = performance.now(); k < goal.length && performance.now() - t0 < 9; k++) {
    if (letter.add(goal[k])) { dirty = true; continue; }
    full = true; const p = pieces(goal); while (k && p[k] === '') k--; goal = goal.slice(0, k); box.value = goal.join(''); paper(); break;       // no room: the crystal decides where the letter ends
  }
}
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (sky.getBoundingClientRect().bottom < -50) return;
  snow(dt); if (!scope) return; grow(dt);
  const beats = letter.digits.length;
  if (playing) { playing.at += dt * playing.speed; shown = Math.min(beats, playing.at); follow(shown); dirty = true; if (shown >= beats) endPlay(); }
  else if (shown < beats && !(goal && letter.chars.length && digitsBeyondGoal())) { shown = still.matches ? beats : Math.min(beats, shown + dt * Math.max(11, (beats - shown) / .7)); dirty = true; }
  const want = lock || Math.max(24, tipAt(shown) + 2); if (want !== frameNow) { frameNow = still.matches || lock || Math.abs(want - frameNow) < .03 ? want : frameNow + (want - frameNow) * (1 - Math.exp(-dt * 5)); dirty = true; }
  if (lit < 1) { lit = Math.min(1, lit + dt / .95); dirty = true; }
  if (hot.v !== hot.goal) { hot.v += clamp(hot.goal - hot.v, -dt * 4, dt * 9); dirty = true; }
  if (ghost !== ghostGoal) { ghost += clamp(ghostGoal - ghost, -dt * 2.2, dt * 2.2); ice.style.opacity = ghost; }
  if (dirty) { dirty = false; draw(); }
}
const digitsBeyondGoal = () => letter.chars.length > goal.length;
function draw() {
  if (made !== letter.digits.length + letter.f.t * 1e-7 || drawn !== letter) { scope.load(core.pack(letter.f)); made = letter.digits.length + letter.f.t * 1e-7; drawn = letter; }
  const w = ice.width, tip = tipAt(shown); scope.gl.clearColor(0, 0, 0, 0); scope.gl.clear(scope.gl.COLOR_BUFFER_BIT);
  scope.draw(colours(), { ppc: w / 1.3 * .47 / frameNow, clock: clockAt(shown), hot: [hot.a, hot.b, hot.v], white: body.dataset.mode === 'reading', dim: 1 - .3 * hot.v * (body.dataset.mode !== 'reading'), rim: w / 2, reach: playing ? [tip * .45, tip * 1.3 + 3] : [tip + 4, tip * 1.35 + 30] });
}
let drawn = null;

/* ---------- Words ---------- */
const NAMES = { ' ': 'The space', '\n': 'The new line', '.': 'The full stop', ',': 'The comma' }, AIR = ['mild and dry', 'cold and dry', 'mild and damp', 'cold and damp'];
const joiner = window.Intl?.Segmenter && new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const pieces = chars => { // a heart or a flag is several code points: the first carries the whole sign, the others stay empty
  const text = chars.join(''); if (!joiner || !/[^\n -\u02ff]/.test(text)) return chars;
  return [...joiner.segment(text)].flatMap(({ segment }) => [segment, ...Array([...segment].length - 1).fill('')]);
};
const spans = (el, chars, fresh = Infinity) => { // one span a code point, rebuilt only where it changed
  const all = pieces(chars); let k = 0; while (k < all.length && k < el.childNodes.length && el.childNodes[k].textContent === all[k]) k++;
  while (el.childNodes.length > k) el.lastChild.remove(); for (; k < all.length; k++) { const s = document.createElement('span'); s.textContent = all[k]; s.dataset.i = k; if (k >= fresh) s.className = 'new'; el.append(s); }
};
const head = i => { const kids = live().childNodes; while (i > 0 && kids[i]?.textContent === '') i--; return i; };   // the span that shows code point i
const live = () => body.dataset.mode === 'writing' ? mirror : said;
const size = () => { const n = Math.max(48, body.dataset.mode === 'writing' ? [...box.value].length : said.childNodes.length), step = n <= 62 ? 62 : n <= 100 ? 100 : n <= 145 ? 145 : n, w = $('words').clientWidth || 400; $('words').style.setProperty('--fs', clamp(Math.sqrt(w * Math.min(330, innerHeight * (w < 480 ? .27 : .36)) / (.66 * step)), 21, 47).toFixed(1) + 'px'); };
const facts = () => { const n = pieces([...letter.text]).filter(Boolean).length; return `${n} character${n === 1 ? '' : 's'} in a crystal ${mm(letter.f)}\u00a0mm wide.`; };
let rest = '';                                                                              // what the note says when nothing is pointed at
const say = (t, aloud = t) => { rest = t; if (at < 0) note.textContent = t; $('aloud').textContent = aloud; };   // the note is for the eyes, the other for a screen reader
let at = -1;
function point(i, quick) { // light the ice that froze during character i
  i = head(i); if (i === at) return; const kids = live().childNodes; kids[at]?.classList.remove('on'); at = i; const c = letter.chars[i];
  if (!c) { at = -1; hot.goal = 0; if (note.textContent !== rest) note.textContent = rest; return; }
  let end = i; while (kids[end + 1]?.textContent === '' && letter.chars[end + 1]) end++; const { to } = letter.chars[end];
  kids[i]?.classList.add('on'); hot.a = c.from; hot.b = to; hot.goal = 1; if (quick) hot.v = 1; dirty = true;
  if (!playing && !sweeping) { const name = NAMES[c.ch] || `“${kids[i]?.textContent || c.ch}”`, air = letter.digits.slice(c.from - 1, to).map(d => AIR[d]).filter((a, k, all) => a !== all[k - 1]); note.textContent = `${name} froze in the ${c.cloud} cloud: ${air.length > 3 ? air.slice(0, 3).join(', then ') + ', and so on' : air.join(', then ')}.`; }
}
const follow = b => { const i = head(letter.chars.findIndex(c => b <= c.to)); if (i >= 0 && i !== at) { point(i, true); [...live().childNodes].forEach((s, k) => s.classList.toggle('past', k < i)); ring(letter.chars[i]); } };
const paper = () => { spans(mirror, [...box.value]); size(); };

const siteAt = (x, y) => { // which beat froze the ice under the pointer
  const r = stage.getBoundingClientRect(), k = frameNow / (.47 * r.width), X = Math.abs(y - r.top - r.height / 2) * k, Y = Math.abs(x - r.left - r.width / 2) * k, j = Math.round(Y * 2 / core.S3), i = Math.round(X - Y / core.S3);
  if (i + j < 0 || Math.max(i, j, i + j) > core.MAXR - 4) return 0; const q = letter.f.at(i, j); return letter.f.a[q] ? letter.f.age[q] : 0;
};
function pointer(e) {
  hand.x = e.clientX; hand.y = e.clientY; const m = body.dataset.mode; if (playing || m !== 'read' && m !== 'writing') return; sweeping = 0;
  const s = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.dataset?.i); if (s && live().contains(s)) return point(+s.dataset.i);
  const b = siteAt(e.clientX, e.clientY); point(b && b <= shown ? letter.chars.findIndex(c => b >= c.from && b <= c.to) : -1);
}
const hand = { x: -1e4, y: -1e4 }; let sweeping = 0;
sky.addEventListener('pointermove', pointer); sky.addEventListener('pointerdown', pointer); sky.addEventListener('pointerleave', e => { hand.x = -1e4; if (!playing && e.pointerType !== 'touch') point(-1); });
async function sweep() { // once, to show that every letter has its ring
  if (still.matches) return; const me = sweeping = Math.random(), n = letter.chars.length, step = Math.max(1, n / 60); for (let i = 0; i < n; i += step) { if (sweeping !== me) return; point(Math.floor(i), true); await wait(clamp(2100 / n * step, 16, 110)); }
  if (sweeping === me) { sweeping = 0; point(-1); }
}

const mode = m => { // when the pressed button goes away, the keyboard moves on to the next one
  point(-1); sweeping = 0; endPlay(); const was = document.activeElement, row = was?.closest?.('.do'); body.dataset.mode = m; if (row && !was.offsetParent) row.querySelector('.in-' + m)?.focus({ preventScroll: true }); size();
};

/* ---------- Pictures ---------- */
const place = () => { if (!pic) return; const { w, h, geo } = pic, s = geo ? .47 * S / geo.reach : S / Math.max(w, h), x = geo ? geo.cx + .5 : w / 2, y = geo ? geo.cy + .5 : h / 2; photo.style.transform = `matrix(${s},0,0,${s},${S / 2 - x * s},${S / 2 - y * s})`; };
let pic = null, turn = 0;
const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
const lift = (cv, name) => { // take the ground out of a built-in picture, so the crystal can float
  const { width: w, height: h } = cv, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, [A, B] = LAMPS[name].ground.map(c => core.hex(c).map(v => v * 255)), half = Math.hypot(w, h) / 2, G = [0, 0, 0];
  for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q += 4) {
    let t = Math.min(1, Math.hypot(x + .5 - w / 2, y + .5 - h / 2) / half / 1.05); t = t * t * (3 - 2 * t); let a = 0;
    for (let c = 0; c < 3; c++) { G[c] = A[c] + (B[c] - A[c]) * t; const v = d[q + c] - G[c]; a = Math.max(a, v > 0 ? v / (255 - G[c]) : -v / G[c]); }
    a = Math.max(0, (a - .035) / .965); if (a > 0) for (let c = 0; c < 3; c++) d[q + c] = (d[q + c] - (1 - a) * G[c]) / a; d[q + 3] = a * 255;
  }
  const o = make(w, h); o.getContext('2d').putImageData(im, 0, 0); return o;
};
const POST = LETTERS.map(([name, src], n) => ({ n, name, src, seen: false, ready: null, open() { return this.ready ||= load(src).then(im => { const c = make(im.naturalWidth, im.naturalHeight); c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); this.raw = c; this.cut = lift(c, name); return this; }); } }));

function show(p, { from: box } = {}) { // put a picture on the stage, unread
  pic = p; photo.width = p.w; photo.height = p.h; photo.getContext('2d').drawImage(p.view, 0, 0); photo.className = ''; $('lens').classList.toggle('on', !!p.print); photo.style.opacity = 1; place(); $('aim').classList.remove('on');
  if (box && !still.matches) { const r = stage.getBoundingClientRect(), k = box.width / r.width; photo.animate([{ transform: `translate(${box.left - r.left}px,${box.top - r.top}px) scale(${k}) ` + photo.style.transform }, { transform: photo.style.transform }], { duration: 850, easing: 'cubic-bezier(.25,.75,.2,1)' }); }
}
async function take(p, spot) { // catch a falling letter
  const me = ++turn; stopReading(); await p.open(); if (me !== turn) return; goal = null; ghostGoal = 0; ghost = Math.min(ghost, .6); mode('sealed'); setLamp(p.name); say('');
  $('headline').textContent = p.n ? 'Caught.' : 'This is a letter.'; if (p.n) $('about').textContent = p.seen ? 'You have read this one before, but the page has not kept the words. It only ever keeps the picture.' : 'This one has not been read yet. Like the others, it is only a picture.'; $('read').textContent = p.seen ? 'Read it again' : 'Read it'; $('aloud').textContent = 'Caught.';
  show({ w: p.raw.width, h: p.raw.height, view: p.cut, raw: p.raw, post: p }, { from: spot });
}
async function openPicture(file) {
  const me = ++turn; stopReading(); let im; const url = URL.createObjectURL(file); try { im = await load(url); } catch { mode('sealed'); headline('That is not a picture.', 'The page could not open the file. A PNG, JPEG or screenshot of a crystal will do.'); return; } finally { setTimeout(() => URL.revokeObjectURL(url), 5e3); }
  if (me !== turn) return; let area = { x: 0, y: 0, w: im.naturalWidth, h: im.naturalHeight }; const most = 2600;
  const part = (b, k) => { const c = make(b.w * k, b.h * k), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); return c; };
  if (Math.max(area.w, area.h) > most) { // a very large screenshot: find the lit part on a small copy first, so that the crystal keeps its detail
    const k = 1300 / Math.max(area.w, area.h), c = part(area, k), s = new core.Search({ w: c.width, h: c.height, data: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }, LAMPS), f = s.known > .005 && s.frame(); if (f && f.w > 40 && f.h > 40) area = { x: f.x / k, y: f.y / k, w: f.w / k, h: f.h / k };
  }
  const c = part(area, Math.min(1, most / Math.max(area.w, area.h)));
  goal = null; ghostGoal = 0; show({ w: c.width, h: c.height, view: c, raw: c, print: true }); read();
}
const headline = (h, p, again) => { $('headline').textContent = h; $('about').textContent = p; $('read').textContent = again || 'Try again'; $('aloud').textContent = h + ' ' + p; };

/* ---------- Reading ---------- */
let worker = null, busy = false;
const stopReading = () => { if (busy) { worker?.terminate(); worker = null; busy = false; } };
function decipher(img, tell) { // in a worker, so the snow keeps falling; or in small slices here if there is none
  return new Promise(done => {
    const here = async () => { worker = null; const it = core.decipher(img, LAMPS), me = turn; for (let t = performance.now(); me === turn;) { const r = it.next(); if (r.done) return done(r.value); tell(r.value); if (performance.now() - t > 12) { await nextFrame(); t = performance.now(); } } };
    try {
      worker ||= new Worker(URL.createObjectURL(new Blob([`const core=(${SnowCore})(),LAMPS=${JSON.stringify(LAMPS)};onmessage=e=>{const it=core.decipher(e.data,LAMPS);let r;while(!(r=it.next()).done)postMessage(r.value);postMessage({...r.value,stage:'done'})}`], { type: 'text/javascript' })));
      worker.onmessage = e => e.data.stage === 'done' ? done(e.data) : tell(e.data); worker.onerror = e => { e.preventDefault(); here(); }; worker.postMessage(img);
    } catch { here(); }
  });
}
async function read() {
  const me = ++turn, p = pic; stopReading(); if (!p) return; mode('reading'); said.textContent = ''; say('Looking for the middle of the crystal.'); goal = null;
  const g = p.raw.getContext('2d'), im = g.getImageData(0, 0, p.w, p.h), inbox = []; let end = null, k = 0; const t0 = performance.now(); let took = 0;
  busy = true; decipher({ w: p.w, h: p.h, data: im.data }, m => inbox.push(m)).then(r => { end = r; took = performance.now() - t0; if (me === turn) busy = false; });
  const echo = new Letter();
  while (me === turn) {
    const m = inbox.shift(); if (!m) { if (end) break; await nextFrame(); continue; }
    if (m.stage === 'lamp') { if (m.lamp !== lamp) setLamp(m.lamp); }
    else if (m.stage === 'centre') { p.geo = { cx: m.cx, cy: m.cy, reach: m.reach }; photo.classList.add('move'); place(); $('aim').classList.add('on'); say('Working out how large it is.'); await wait(still.matches ? 0 : 350); }
    else if (m.stage === 'read') {
      if (!k++) { letter = echo; ghost = ghostGoal = 1; ice.style.opacity = 1; photo.style.opacity = .3; say('Growing a second crystal to match it.'); $('aim').classList.remove('on'); }
      echo.follow(m.digits); shown = echo.digits.length; lock = p.geo.reach / m.geo.ppc; hot.a = shown - 2; hot.b = shown; hot.v = hot.goal = .75; dirty = true; spans(said, [...m.text], 0); size(); await wait(still.matches ? 0 : clamp(48 - k * .3, 15, 48));
    }
  }
  if (me !== turn) return;
  if (end.error) return failed(end, p);
  echo.follow(end.digits); shown = echo.digits.length; dirty = true; spans(said, [...end.text], 0); hot.goal = 0; if (p.post) p.post.seen = true;
  await wait(still.matches ? 0 : 450); if (me !== turn) return; photo.style.opacity = 0; lock = 0; mode('read'); const left = POST.filter(q => !q.seen).length;
  const told = `${facts()} Read from the picture alone in ${(took / 1000).toFixed(1)}\u00a0seconds. ` + (p.post && !left ? 'That was the last of the thirteen.' : touch.matches ? 'Touch a character, or the ice, to see where it froze.' : 'Point at a character, or at the ice, to see where it froze.'); say(told, `It says: ${end.text} ${told}`); sweep();
}
function failed(end, p) {
  letter = new Letter(); shown = 0; lock = 0; ghostGoal = 0; photo.style.opacity = 1; $('aim').classList.remove('on'); mode('sealed'); say('');
  const upTo = end.text && end.text.length > 5 && end.fit < 6 ? ` It got as far as “${end.text.slice(0, 40)}”.` : '';
  if (end.error === 'ground') headline('No crystal in this one.', 'None of the five lamp colours are in the picture, so it was probably not grown here.');
  else if (end.error === 'flake') headline('No whole crystal here.', 'The colour is right, but all six arms have to be in the picture.');
  else headline('The ice is hard to read.', `The page found a crystal but lost its way in it.${upTo} A larger or sharper picture may help.`);
}

/* ---------- Writing ---------- */
function write(text = '') {
  ++turn; stopReading(); photo.style.opacity = 0; $('aim').classList.remove('on'); pic = null; letter = new Letter(); shown = 0; lock = 0; frameNow = 24; ghost = still.matches ? 1 : 0; ghostGoal = 1; full = false; box.value = text; goal = [...text]; mode('writing'); paper();
  if (text) { say(''); settleNote(); } else { tellSize(); box.focus({ preventScroll: true }); }   // text is only given when a reload brings a letter back
}
const tellSize = () => { const t = full ? `That is all one crystal can hold: ${facts()}` : box.value ? facts() : 'Every character you type freezes as one more ring.'; say(t, full || !box.value ? t : ''); };
box.addEventListener('input', () => { endPlay(); point(-1); goal = [...box.value.replace(/\r/g, '')]; full = false; paper(); settleNote(); });
let noteTimer; const settleNote = () => { clearInterval(noteTimer); noteTimer = setInterval(() => { if (body.dataset.mode !== 'writing') return clearInterval(noteTimer); if (goal && letter.chars.length === goal.length) { clearInterval(noteTimer); newest(); } }, 40); };
const newest = () => { tellSize(); const n = letter.chars.length; if (n && !full) { point(n - 1); const mine = at; clearTimeout(newest.t); newest.t = setTimeout(() => { if (at === mine) point(-1); }, 1600); } };
async function readBack() { // forget the words, keep the picture, and see
  if (!letter.chars.length) return box.focus(); const raw = picture(1200), view = picture(1200, 0); const g = make(1200); g.getContext('2d', { willReadFrequently: true }).drawImage(raw, 0, 0); show({ w: 1200, h: 1200, view, raw: g }); ghost = 0; ghostGoal = 0; ice.style.opacity = 0; box.value = ''; goal = null; letter = new Letter(); read();
}

/* ---------- Watching it grow ---------- */
function endPlay() { if (!playing) return; playing = null; shown = letter.digits.length; live().classList.remove('later'); body.classList.remove('playing'); point(-1); $('grow').textContent = 'Watch it grow'; }
$('grow').onclick = () => { if (playing) return endPlay(); const n = letter.digits.length; if (!n) return box.focus(); point(-1); sweeping = 0; shown = 0; frameNow = 24; [...live().childNodes].forEach(s => s.classList.remove('past', 'new')); live().classList.add('later'); body.classList.add('playing'); playing = { at: 0, speed: n / clamp(n * .075, 2.5, 13) }; $('grow').textContent = 'Stop'; };
let air = null, ringing = false;                                                            // a glass bell for every character: cloud gives the octave, weather the note
$('sound').onclick = () => { ringing = !ringing; $('sound').setAttribute('aria-pressed', ringing); $('sound').textContent = ringing ? 'Sound is on' : 'Sound is off'; if (ringing) { air ||= hall(); air.ctx.resume?.(); ring({ from: 1, to: 1, cloud: 'star' }); } };
const hall = () => { const ctx = new (window.AudioContext || webkitAudioContext)(), out = ctx.createGain(), echo = ctx.createDelay(1), back = ctx.createGain(), tone = ctx.createBiquadFilter(); out.gain.value = .5; echo.delayTime.value = .31; back.gain.value = .38; tone.type = 'lowpass'; tone.frequency.value = 2600; out.connect(ctx.destination); out.connect(echo); echo.connect(tone); tone.connect(back); back.connect(echo); back.connect(ctx.destination); return { ctx, out }; };
const SCALE = [0, 2, 4, 7, 9]; // no wrong notes
function ring(c) {
  if (!ringing || !air) return; const { ctx, out } = air, t = ctx.currentTime + .01, base = core.NAMES.indexOf(c.cloud), d = letter.digits.slice(c.from - 1, c.to); if (!d.length) d.push(0);
  d.slice(0, 3).forEach((s, k) => { const step = s + base % 5 + k, note = 72 + SCALE[step % 5] + 12 * Math.floor(step / 5) + (base > 5 ? 12 : 0), f = 440 * 2 ** ((note - 69) / 12); for (const [m, g, len] of [[1, .16, 1.5], [2.76, .045, .55], [5.4, .018, .2]]) { const o = ctx.createOscillator(), v = ctx.createGain(), s = t + k * .07; o.frequency.value = f * m; v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(g / (1 + k * .6), s + .004); v.gain.exponentialRampToValueAtTime(1e-4, s + len); o.connect(v).connect(out); o.start(s); o.stop(s + len + .05); } });
}

/* ---------- Taking pictures ---------- */
let lab = null; const bench = () => lab ||= new Microscope(make(16));
const shoot = (f, size, ground, extra = {}) => { const m = bench(); m.cv.width = m.cv.height = size; m.load(core.pack(f)); m.gl.clearColor(0, 0, 0, 0); m.gl.clear(m.gl.COLOR_BUFFER_BIT); m.draw(extra.colours || palette(lamp), { ppc: size * .47 / (f.tip + 2), ground, ...extra }); const c = make(size); c.getContext('2d').drawImage(m.cv, 0, 0); return c; };
const picture = (size, ground = 1) => shoot(letter.f, size, ground);
const vault = window.claude?.use ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null;   // on claude.ai, saving goes through the viewer
$('save').onclick = async () => {
  if (!letter.chars.length) { say('Write something first.'); return box.focus(); }
  const b = $('save'); b.disabled = true; const blob = await new Promise(r => picture(1600).toBlob(r, 'image/png')); b.disabled = false; const name = 'letter.png';
  if (vault) {
    const d = await Promise.race([vault, wait(4000)]); if (!d) return say('This view cannot save files. Take a screenshot of the crystal instead: it can be read just as well.');
    try { await d.save({ filename: name, data: blob }); say('Saved. Whoever opens it on this page can read it.'); } catch (e) { say(e.code === 'declined' ? 'Not saved.' : 'This view could not save it. Take a screenshot of the crystal instead: it can be read just as well.'); }
  } else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); say('Saved as letter.png. Whoever opens it on this page can read it.'); }
};

/* ---------- Falling ---------- */
const fall = $('fall'), side = document.querySelector('.side'), flakes = []; let H = 800, FW = 1200;
const nextLetter = () => { const up = new Set(flakes.map(f => f.p.n)); if (pic?.post) up.add(pic.post.n); return POST.filter(p => !up.has(p.n)).sort((a, b) => a.seen - b.seen || Math.random() - .5)[0]; };
async function dress(f, p) { f.p = p; await p.open(); const c = f.el.firstChild, w = Math.round(f.size * Math.min(2, dpr())); c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(p.cut, 0, 0, w, w); }
const lane = () => { let best = 0, far = -1; for (let k = 0; k < 14; k++) { const x = Math.random() * (FW + 40) - 20; let d = 1e9; for (const f of flakes) d = Math.min(d, Math.abs(f.x - x) + (f.y > H * .35 ? 160 : 0)); if (d > far) { far = d; best = x; } } return best; };
async function begin() {
  H = sky.clientHeight; FW = sky.clientWidth; const count = clamp(Math.round(FW * H / 105000), 5, 11);
  while (flakes.length < count) {
    const z = Math.random(), el = document.createElement('button'), f = { el, z, size: 40 + 62 * z * z + 8 * z, x: 0, y: 0, phase: Math.random() * 7, spin: Math.random() * 360, turn: (Math.random() - .5) * 16, slow: 1, alpha: 0, on: false }; el.className = 'flake'; el.setAttribute('aria-label', 'Catch this one'); el.append(make(1)); el.style.width = el.style.height = f.size + 'px'; el.style.opacity = 0;
    f.x = lane(); f.y = (flakes.length + .5) / count * H * 1.1 - 40; el.onclick = () => grab(f); const p = nextLetter(); flakes.push(f); fall.append(el); await dress(f, p); f.on = true; await nextFrame();
  }
}
function grab(f) { const r = f.el.getBoundingClientRect(), p = f.p, w = f.size, spot = { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - w / 2, width: w }; take(p, spot); renew(f); }
function renew(f) { f.y = -f.size - 20; f.x = lane(); const p = nextLetter(); if (p) dress(f, p); }
function snow(dt) {
  const held = fall.contains(document.activeElement) && document.activeElement.matches(':focus-visible'), top = sky.getBoundingClientRect(), words = side.getBoundingClientRect(), plate = stage.getBoundingClientRect(), cx = plate.left + S / 2, cy = plate.top + S / 2;
  for (const f of flakes) {
    const near = Math.hypot(hand.x - f.cx, hand.y - f.cy) < 46 + f.size / 2, focus = f.el === document.activeElement; f.slow += ((held || still.matches ? 0 : near ? .12 : 1) - f.slow) * Math.min(1, dt * 6);
    f.y += dt * (13 + 24 * f.z) * f.slow; f.phase += dt * f.slow; f.spin += dt * f.turn * f.slow; if (f.y > H + 10 && !focus) renew(f);
    const x = f.x + Math.sin(f.phase * .55) * (14 + 16 * f.z), r = f.size / 2; f.cx = top.left + x + r; f.cy = top.top + f.y + r; f.el.style.transform = `translate3d(${x.toFixed(2)}px,${f.y.toFixed(2)}px,0) rotate(${f.spin.toFixed(2)}deg)`;
    const over = Math.hypot(f.cx - cx, f.cy - cy) < .45 * S || f.cx > words.left - r && f.cx < words.right + r && f.cy > words.top - r && f.cy < words.bottom + r, want = !f.on ? 0 : focus || near && !over ? 1 : (over ? .2 : .55 + .45 * f.z) * clamp((H - f.y - f.size) / 130 + .15, 0, 1);
    if (Math.abs(want - f.alpha) > .004) f.el.style.opacity = f.alpha += (want - f.alpha) * Math.min(1, dt * 3);
  }
}

/* ---------- Below: the clouds, and how reading works ---------- */
const paint = (id, source) => { const c = $(id), w = Math.round(c.clientWidth * dpr()); if (!w) return; c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(source, 0, 0, w, w); };
async function drawClouds() {
  $('clouds').innerHTML = core.NAMES.map(n => `<li><canvas id="cloud-${n}" role="img" aria-label="A crystal from the ${n} cloud"></canvas><b>${[...core.INITIALS[n]].join(' ')}</b><span>${n}</span></li>`).join('');
  for (const n of core.NAMES) { const f = new core.Flake().begin(); for (let k = 0; k < 34; k++) { core.beat(f, k * k % 7 & 3); if (k === 1) f.enter(n); } drawClouds.made[n] = f; await nextFrame(); lightCloud(n); }
}
drawClouds.made = {}; const lightCloud = n => { const w = Math.max(64, Math.round($('cloud-' + n).clientWidth * dpr())); paint('cloud-' + n, shoot(drawClouds.made[n], w, 0, { rim: w / 2 })); };
const WHEEL = a => { const h = (a / Math.PI / 2 + 1) % 1 * 6, f = k => { const v = (k + h) % 6; return clamp(v < 3 ? v : 6 - v, 0, 2) / 2; }; return [f(0), f(4), f(2)]; };
function drawSteps() {
  const w = Math.round($('step1').clientWidth * dpr()); if (!w) return; const word = new Letter(); [...'Snow'].forEach(c => word.add(c)); const { f } = word, R = f.tip + 2.6, s = 480, pal = palette(lamp), raw = shoot(f, s, 1, { ppc: s * .47 / R }), im = raw.getContext('2d').getImageData(0, 0, s, s), Y = new Float32Array(s * s); for (let q = 0; q < s * s; q++) Y[q] = (.299 * im.data[q * 4] + .587 * im.data[q * 4 + 1] + .114 * im.data[q * 4 + 2]) / 255;
  const shade = new core.Shade(LAMPS[lamp]), P = new core.Picture({ w: s, h: s, Y }, { cx: s / 2 - .5, cy: s / 2 - .5, ppc: s * .47 / R }, shade, f.tip + 6); paint('step1', shoot(f, w, 0, { ppc: w * .47 / R }));
  const ppc = w * .47 / R, tints = [pal[4], pal[6], pal[7], pal[3].map((v, k) => v * .55 + pal[0][k] * .45)];
  const chart = (id, colour) => { const c = $(id); c.width = c.height = w; const g = c.getContext('2d'), o = g.createImageData(w, w); for (let y = 0, q = 0; y < w; y++) for (let x = 0; x < w; x++, q += 4) {
    const up = (w / 2 - y - .5) / ppc, side = (x + .5 - w / 2) / ppc, sx = Math.sign(up) || 1, sy = Math.sign(side) || 1; let X = Math.abs(up), Q = Math.abs(side), a = Math.atan2(Q, X), rot = 0, fl = 1; const r = Math.hypot(X, Q); if (a > Math.PI / 3) { a -= Math.PI / 3; rot = Math.PI / 3; } if (a > Math.PI / 6) { a = Math.PI / 3 - a; fl = -1; }
    X = r * Math.cos(a); Q = r * Math.sin(a); const fj = Q * 2 / core.S3, fi = X - fj / 2; let sw = 0, best = 0, own = -1; const t = [0, 0, 0], n = [0, 0, 0, 0]; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const i = Math.round(fi) + u, j = Math.round(fj) + v; if (i + j < 0 || i + j > f.tip + 5) continue; const dx = i + j / 2 - X, dy = j * core.S3 / 2 - Q, k = Math.exp(-1.7 * (dx * dx + dy * dy)), z = f.at(i, j); sw += k; t[0] += k * P.E[z]; t[1] += k * P.zx[z]; t[2] += k * P.zy[z]; if (f.a[z]) n[word.chars.findIndex(c => f.age[z] <= c.to)] += k; if (k > best) { best = k; own = f.a[z] ? word.chars.findIndex(c => f.age[z] <= c.to) : -1; } }
    if (!sw) continue; let gx = t[1] / sw, gy = t[2] / sw; if (fl < 0) [gx, gy] = [.5 * gx + core.S3 / 2 * gy, core.S3 / 2 * gx - .5 * gy]; const cr = Math.cos(rot), sr = Math.sin(rot), ux = (cr * gx - sr * gy) * sx, uy = (sr * gx + cr * gy) * sy, col = colour({ thick: t[0] / sw, slope: Math.hypot(ux, uy), way: Math.atan2(ux, uy), who: n.map(v => v / sw), own }); o.data[q] = col[0] * 255; o.data[q + 1] = col[1] * 255; o.data[q + 2] = col[2] * 255; o.data[q + 3] = 255; }
    g.putImageData(o, 0, 0); };
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * clamp(t, 0, 1)), dark = pal[2];
  chart('step2', p => mix(dark, WHEEL(p.way), Math.sqrt(p.slope * 9))); chart('step3', p => mix(dark, [1, 1, 1], p.thick / 2.9)); chart('step4', p => { let c = dark; p.who.forEach((v, k) => c = mix(c, tints[k], v)); return c; });
  $('rings').querySelectorAll('b').forEach(b => b.remove()); word.chars.forEach((c, n) => { // name each ring, going round the arms; the last is too thin to write on, so its name stands beside it
    let x = 0, m = 0; for (let i = 0; i <= f.tip; i++) { const q = f.at(i, 0), g = f.age[q]; if (f.a[q] && g >= c.from && g <= c.to) { x += i; m++; } } if (!m) return; const last = n === 3, r = n ? (last ? f.tip * .9 : x / m) / R * 47 : 0, a = (n - 1) * Math.PI / 3 + (last ? .42 : 0), b = document.createElement('b'); b.textContent = c.ch; if (last) b.style.color = `rgb(${tints[n % 4].map(v => v * 255 | 0)})`; b.style.left = 50 + r * Math.sin(a) + '%'; b.style.top = 50 - r * Math.cos(a) + '%'; $('rings').append(b); });
}
drawSteps.later = () => { clearTimeout(drawSteps.t); drawSteps.t = setTimeout(() => { if (!scope) return; drawSteps(); for (const n in drawClouds.made) lightCloud(n); }, 250); };

/* ---------- Controls ---------- */
$('lamps').insertAdjacentHTML('beforeend', Object.entries(LAMPS).map(([k, l]) => `<label title="${l.name}"><input type="radio" name="lamp" id="lamp-${k}" value="${k}"><i style="--c:${l.ground[0]};--ring:conic-gradient(from 321deg,${l.lamps[0]},${l.lamps[3]} 100deg,${l.lamps[1]} 180deg,${l.lamps[2]} 260deg,${l.lamps[0]})"></i><span class="hide">${l.name}</span></label>`).join(''));
$('lamps').onchange = e => setLamp(e.target.value);
$('read').onclick = read; $('write').onclick = $('reply').onclick = () => write(); $('check').onclick = readBack; $('stop').onclick = () => { ++turn; stopReading(); letter = new Letter(); shown = 0; lock = 0; ghostGoal = 0; photo.style.opacity = 1; $('aim').classList.remove('on'); say(''); headline('Still sealed.', 'The crystal keeps what it says until somebody reads it.', 'Read it'); mode('sealed'); };
$('again').onclick = () => { const f = flakes.filter(f => f.y > 0 && f.y < H - f.size).sort((a, b) => a.p.seen - b.p.seen || b.z - a.z)[0] || flakes[0]; if (f) grab(f); };
$('open').onclick = () => $('file').click(); $('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openPicture(f); };
addEventListener('paste', e => { const f = [...e.clipboardData?.items || []].find(i => i.type.startsWith('image/'))?.getAsFile(); if (f) { e.preventDefault(); openPicture(f); } });
addEventListener('dragover', e => { e.preventDefault(); if ([...e.dataTransfer.types].includes('Files')) body.classList.add('dragging'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) body.classList.remove('dragging'); });
addEventListener('drop', e => { e.preventDefault(); body.classList.remove('dragging'); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) { scrollTo({ top: 0, behavior: 'smooth' }); openPicture(f); } });
window.visualViewport?.addEventListener('resize', () => { if (innerWidth <= 880) root.style.setProperty('--vh', visualViewport.height + 'px'); });
new ResizeObserver(() => { measure(); const w = sky.clientWidth; H = sky.clientHeight; if (Math.abs(w - FW) > 2) { flakes.forEach(f => f.x *= w / FW); FW = w; drawSteps.later(); } }).observe(stage);

/* ---------- Start ---------- */
const start = async saved => {
  setLamp(LAMPS[saved?.lamp] ? saved.lamp : POST[0].name); measure(); requestAnimationFrame(tick);
  if (saved?.text) write(saved.text); else { ghost = ghostGoal = 0; ice.style.opacity = 0; const p = await POST[0].open(); if (body.dataset.mode === 'sealed' && !pic) show({ w: p.raw.width, h: p.raw.height, view: p.cut, raw: p.raw, post: p }); }
  body.dataset.ready = '1'; await begin(); if (scope) { drawSteps(); await drawClouds(); } body.dataset.ready = '2';
};
window.claude?.hot?.snapshot?.(() => body.dataset.mode === 'writing' ? { text: box.value, lamp } : {});
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
