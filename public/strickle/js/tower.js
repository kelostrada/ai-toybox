/* tower.js — the same bell in six sizes, rung full circle by six people in warm coats.
 *
 * A bell swung mouth-up to mouth-up is a pendulum balanced on its own separatrix,
 * and that motion has a closed form: θ = 4·atan(e^ωt). A whole performance is just
 * those curves added with alternating signs, one for every blow. (Physicists meet
 * the same function as the sine-Gordon kink.)
 */
(function (root) {
  'use strict';
  const { Chalk: K, Art: A, Music, Profile } = root;
  const $ = (s) => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
  const rgb = (c, a) => `rgba(${c.map((v) => v | 0).join()},${a == null ? 1 : a})`;
  const REL = [.6, 2 / 3, .75, .8, .9, 1], RATE = REL.map((q) => .6 / q);   // sizes against the tenor; pitches against the bell upstairs, which rings treble
  const GARTER = 1.15, STRIKE = 1.22;                                        // where the rope is lowest; where the clapper lands, past the bottom
  const LEAD = Math.log(Math.tan((Math.PI + STRIKE) / 4));                   // … and how long that takes, in units of 1/ω
  const KITS = [
    { coat: 'red', scarf: 'blue', hat: 'blue', pom: 1, hair: [90, 60, 40] }, { coat: [60, 92, 84], hair: [60, 44, 30], bun: 1, skirt: 1, scarf: 'red' }, { coat: 'blue', hair: [190, 186, 176] },
    { coat: [120, 84, 52], hat: 'red', hair: 'ink', scarf: 'chalk' }, { coat: 'ink', hair: [150, 82, 40], skirt: 1, scarf: 'gold' }, { coat: [214, 204, 178], hair: [40, 32, 28], hat: 'ink' }];

  function Tower(app) {
    const sec = $('#tower'), stage = $('#t-stage'), back = $('#t-back'), front = $('#t-front'), snd = app.sound;
    const G = root.BellGL($('#t-gl'), { keep: app.shot, segments: 80 }); if (!G) return null;
    const bx = back.getContext('2d'), fx = front.getContext('2d'), L = {}; let dpr = 1, still = null, visible = false, shapeOK = false;
    const bells = REL.map((q, k) => ({ k, q, blows: [], wob: -99, wa: 0, last: null, lit: 0, side: 1, x: 0, R: 0, s: 0, tap: 0 }));
    let mode = 'down', t0 = 0, method = 'hunt', playing = 'hunt', queued = false, standing = false, nextT = 2.05, rows = [], gen = null, T0 = 0, I = .3, rowT = 2.05, plan = 0, endRow = Infinity, calls = [], spoken = null, follow = 1, mine = false, faults = [], good = 0, buffer = null, bufferFor = -1, wantBuffer = true, rendering = false, pour = -1, poured = false, idleAt = 0, slide = 0, sparks = [], cat = { ear: 0, look: 0, blink: 0, next: 2, flick: 0 }, sway = 0, rung = 0, extentLead = null, lastDraw = 0;

    /* ---------- time ---------- */
    let est = 0, lp = performance.now() / 1000;
    function clock() { const p = performance.now() / 1000, d = Math.min(.25, p - lp), c = snd.ctx; lp = p; est += d; if (c && c.state === 'running') { const e = c.currentTime - est; est += Math.abs(e) > .08 ? e : e * .08; } return est; }

    /* ---------- layout ---------- */
    function layout() {
      const W = stage.clientWidth; if (!W) return; const small = W < 640, wt = REL.map((q) => .45 + .55 * q), unit = W / (wt.reduce((a, b) => a + b) + .15); // a little over, for the last ringer's elbow
      const cell = wt.map((v) => v * unit), sT = cell[5] / 1.46, hR = clamp(cell[0] * 1.3, 74, 212), top = 24, lh = small ? 21 : 23;
      L.small = small; L.yP = top + sT + (small ? 12 : 20); L.yc = L.yP + sT + (small ? 8 : 12); L.beam = small ? 15 : 22; L.yf = L.yc + L.beam + hR * 1.47; L.hR = hR; L.lh = lh; L.fy = L.yf + L.beam + (small ? 24 : 34); L.h = L.fy + lh * 5 + (small ? 34 : 44); stage.style.height = L.h + 'px';
      const r = sec.getBoundingClientRect(), q = stage.getBoundingClientRect(); dpr = Math.min(app.dprCap, root.devicePixelRatio || 1); K.init(dpr); G.setTooth(K.tooth(), K.SIZE);
      L.W = r.width; L.H = r.height; L.x = q.left - r.left; L.y = q.top - r.top; L.w = W; for (const n of ['yP', 'yc', 'yf', 'fy']) L[n] += L.y; L.top = L.y; L.P = small ? 31 : 37; L.now = L.x + W * (small ? .30 : .36);
      let x = L.x; bells.forEach((b, k) => { b.s = sT * b.q; b.R = b.s * .60; b.x = x + cell[k] / 2 - b.R * .34; b.rx = b.x + b.R; b.face = k < 3 ? 1 : -1; x += cell[k]; });
      for (const c of [back, front]) { c.width = Math.round(L.W * dpr); c.height = Math.round(L.H * dpr); } still = null; lastDraw = 0; shape(); L.ok = true;
    }
    function shape() {
      const S = G.setShape(app.shape).S, p = app.shape.z[0] + .072; let far = 0, lip = 9; for (let k = 0; k <= G.M; k++) { far = Math.max(far, Math.hypot(S.ro[k], S.zo[k] - p)); lip = Math.min(lip, S.zo[k], S.zi[k]); }
      const kS = Math.round(app.voice.strike * G.M); L.pivot = p; L.fit = 1 / far; L.lip = lip - p; L.zs = S.zi[kS] - p; L.rin = S.ri[kS]; L.ctop = app.shape.z[0] - app.shape.t[0] - .012; L.clen = Math.max(.12, L.ctop - S.zi[kS]) / .475; L.gap = Math.asin(clamp((S.ri[kS] - .062 * L.clen) / Math.max(.1, L.ctop - S.zi[kS]), .12, .8)); shapeOK = true;
      const ls = [0]; for (let k = 1; k <= G.M; k++) ls.push(ls[k - 1] + Math.hypot(S.ro[k] - S.ro[k - 1], S.zo[k] - S.zo[k - 1])); const arc = (u) => { let k = 0; while (k < G.M && S.u[k] < u) k++; return ls[k]; }, s0 = arc(4.2), bh = .058, rb = S.ro[ls.findIndex((q) => q >= s0 + bh / 2)] || .25; L.band = [s0, s0 + bh, arc(9.15)]; L.letter = Math.max(6.283 * rb / (bh * 32), (app.textW || .6) / .93);
    }

    /* ---------- casting ---------- */
    async function render() { // one strike, rendered once; the five bigger bells are the same recording played slower
      if (rendering || bufferFor === app.voiceId) return; rendering = true; const id = app.voiceId;
      try { const long = clamp(3.2 / Math.min(...app.voice.five.map((p, i) => app.five[i].alpha)), 3, 11); buffer = await snd.render(app.voice, long, snd.ctx ? snd.ctx.sampleRate : 44100); bufferFor = id; } catch (e) { buffer = null; bufferFor = id; }
      rendering = false; wantBuffer = false;
    }
    function changed(tag) { if (tag === 'layout') return layout(); if (tag === 'text') { G.setText(app.inscription); shape(); lastDraw = 0; return; } shape(); wantBuffer = true; nextT = 2.05 * clamp(Math.sqrt(app.D / .702), .42, 2.3); if (mode === 'down') { rowT = nextT; poured = false; } /* mid-touch they keep the tempo they set out with */ lastDraw = 0; }

    /* ---------- the conductor ---------- */
    const I0 = () => 2 * rowT / 13, at = (r, p) => T0 + ((r >> 1) * 13 + (r & 1) * 6 + p) * I, om = (b) => 6.64 / rowT * Math.pow(b.q / .8, -.5);
    const course = { rounds: 1e9, hunt: 12, bob: 60, kent: 120, cambridge: 120, extent: 720 };
    function say(t, text, who) { calls.push({ t, text, who: who || 0 }); }
    function start() {
      snd.start(); app.firstTouch(); if (mode === 'ringing' || mode === 'raising') return; const n = clock(); playing = method; queued = standing = false; rowT = nextT; if (wantBuffer) render(); if (!poured) { poured = true; pour = -1; }
      rows = []; gen = null; plan = 0; calls = []; spoken = null; faults = []; good = 0; endRow = playing === 'rounds' ? Infinity : 2 + course[playing] + 2; rung = 0; I = I0(); bells.forEach((b) => { b.blows = []; });
      const up = mode === 'set' ? 0 : 2.7; mode = up ? 'raising' : 'ringing'; t0 = n; bells.forEach((b) => { b.toll = 0; }); const a = n + up; T0 = a + 1.0 + 1.05 * rowT / 2.05 + .25;
      upTo(34); say(n + .05, 'Look to.'); say(a + .15, 'Treble’s going.'); say(a + .95, 'She’s gone.'); if (playing !== 'rounds') say(at(1, 1), `Go, ${Music.METHODS[playing].name}.`.replace('All 720', 'Plain Bob, all of it'), playing === 'extent' ? 5 : 0);
      idleX = null; slide = null; ui();
    }
    function stop() { // finish the whole pull, then stand
      if (mode === 'raising') { standing = true; calls = []; ui(); return; } if (mode !== 'ringing') return; const n = clock(); let r = 0; while (at(r, 5) < n + .25) r++; endRow = Math.min(endRow, r + (r & 1 ? 1 : 2)); if (endRow <= 0) endRow = 2; bells.forEach((b) => { b.blows = b.blows.filter((w) => w.r < endRow); }); rows.length = Math.min(rows.length, endRow); plan = Math.min(plan, endRow); calls = calls.filter((c) => c.t < n); say(at(endRow - 2, 0) - .1 > n ? at(endRow - 2, 0) : n, 'Stand.'); ui();
    }
    const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / .707; };
    function nextRow(r) {
      if (r < 2 || playing === 'rounds') return [0, 1, 2, 3, 4, 5]; if (r >= endRow - 2 && endRow - 4 === course[playing]) return [0, 1, 2, 3, 4, 5];
      if (!gen) { let m = Music.METHODS[playing]; if (playing === 'extent') { extentLead = extentLead || Music.extent(); m = extentLead; } gen = Music.rowsOf(m); } return gen.next().value;
    }
    const upTo = (r) => { const e = Math.min(endRow - 1, r); while (rows.length <= e) rows.push(nextRow(rows.length)); };
    function schedule(n) {
      upTo(Math.ceil((n - T0) / rowT) + 34);
      while (plan < endRow && at(plan, 0) < n + 3.4 + rowT) {
        const r = plan++; upTo(r); const row = rows[r]; row.forEach((b, p) => { const B = bells[b]; B.blows.push({ r, p, s: at(r, p) + gauss() * .010, nom: at(r, p), dir: r & 1 ? -1 : 1, sent: false, done: false }); });
        if (playing === 'extent' && r >= 2 && (r - 2) % 12 === 9) { const c = extentLead.calls[(r - 2 - 9) / 12]; if (c === 'b') say(at(r, 0), 'Bob!', 5); if (c === 's') say(at(r, 0), 'Single!', 5); }
        if (r === endRow - 3 && playing !== 'rounds' && endRow === course[playing] + 4) say(at(r, 3), 'That’s all.', playing === 'extent' ? 5 : 0); if (r === endRow - 1 && endRow === course[playing] + 4) say(at(r, 0), 'Stand.', playing === 'extent' ? 5 : 0);
      }
      for (const b of bells) {
        for (const w of b.blows) {
          const my = mine && b.k === follow; if (w.sent) continue;
          if (my) { if (n > w.nom + I * .80) { w.sent = true; w.late = 1; w.s = n + .02; fault(w, 'missed'); hit(b, w.s, .55); } }
          else if (w.s < n + (document.hidden ? 2.6 : .22)) { w.sent = true; hit(b, w.s, w.dir > 0 ? .92 : 1); }
        }
        for (const w of b.blows) if (w.sent && !w.done && w.s <= n) { w.done = true; b.lit = 1; rung++; land(b, w); }
        while (b.blows.length > 4 && b.blows[1].s < n - 5 && rows.length) { b.blows.shift(); b.blows.shift(); }
      }
      if (plan >= endRow && n > at(endRow - 1, 5) + 1.7 * rowT / 2.05) { mode = 'set'; idleAt = n; finish(); ui(); }
    }
    function hit(b, when, vel) {
      if (!buffer || !snd.ctx) return; const base = RATE[b.k]; if (b.last) { const g = b.last.g.gain; try { g.cancelScheduledValues(when); g.setTargetAtTime(b.last.v * .42, when, .06); } catch (e) { /* gone */ } }
      const v = vel * (.80 + .26 * b.q), h = snd.ringAt(buffer, base * 1.0065, when, v, (b.k - 2.5) * .24); if (!h) return; h.s.playbackRate.setValueAtTime(base * 1.0065, when); h.s.playbackRate.setTargetAtTime(base, when + .01, .17); h.v = v; b.last = h; // the mouth is still swinging toward you
    }
    function land(b, w) { app.blow && app.blow(.45 + .4 * b.q); cat.ear = Math.max(cat.ear, .25); const th = angle(b, w.s) - Math.PI, p = place(b, -Math.sign(w.dir) * L.rin * .95, L.zs, th); for (let i = 0; i < 5; i++) sparks.push({ x: p[0], y: p[1], a: i / 5 * TAU + Math.random(), r: 3, l: b.s * .14, t: 0 }); }
    const place = (b, x, z, th) => { const c = Math.cos(th), s = Math.sin(th), k = b.s * L.fit, X = x * k, Y = -z * k; return [b.x + c * X - s * Y, L.yP + s * X + c * Y]; };

    /* ---------- one of the ropes is yours ---------- */
    function fault(w, why) { w.bad = 1; faults.push(why); cat.ear = 1; count(); }
    function press() {
      if (!mine || mode !== 'ringing') return false; const n = clock(), b = bells[follow], w = b.blows.find((q) => !q.sent && q.nom > n - I * .82 && q.nom < n + I * 1.6); b.tap = 1; if (!w) return true;
      w.sent = true; w.was = w.s; w.s = n + .004; w.at = n; w.err = n - w.nom; hit(b, w.s, .95); if (Math.abs(w.err) > I * .34) fault(w, w.err < 0 ? 'early' : 'late'); else good++; count(); return true;
    }
    const jugs = ['nothing', 'a jug', 'two jugs', 'three jugs', 'four jugs', 'five jugs', 'six jugs', 'seven jugs', 'eight jugs', 'nine jugs', 'ten jugs'];
    const owe = (n) => (n < jugs.length ? jugs[n] : n + ' jugs') + (n ? ' of beer' : '');
    function count() {
      const c = $('#count'); if (mode !== 'ringing' && mode !== 'raising') return; const r = clamp(rows.findIndex((_, i) => at(i, 5) > est), 0, endRow), m = r - 1, tot = course[playing];
      let t = playing === 'rounds' ? (r > 0 ? `Row ${r + 1}` : '') : m > 0 && m <= tot ? `Row ${m} of ${tot}` : m > tot ? 'Home again.' : ''; if (mine) t += (t ? '. ' : '') + (faults.length ? `You owe ${owe(faults.length)}.` : good ? 'You owe nothing yet.' : ''); if (c.textContent !== t) c.textContent = t;
    }
    function finish() {
      const n = Math.max(0, Math.min(rows.length - 2, course[playing] || 0)), whole = endRow === course[playing] + 4, c = $('#count'); let t = '';
      if (mine && good + faults.length) t = `${good + faults.length} blows, ${faults.length ? faults.length : 'no'} fault${faults.length === 1 ? '' : 's'}: you owe ${owe(faults.length)}.`; else if (whole) t = `${n} rows of ${Music.METHODS[playing === 'extent' ? 'bob' : playing].name}, no two the same. All stood.`; c.textContent = t;
    }

    /* ---------- angles ---------- */
    const F = (x) => 4 * Math.atan(Math.exp(clamp(x, -30, 30)));
    function pumped(u, k) { const v = clamp(u, 0, 1); return -Math.PI * Math.pow(smooth(v * .92 + .08 * v), 1.05) * Math.cos(TAU * 2 * Math.pow(1 - v, .78)); }
    function angle(b, n) { // mouth-up 0 … mouth-down π … mouth-up 2π
      let a = 0; const w = om(b);
      if (mode === 'down') a = Math.PI; else if (mode === 'raising') a = Math.PI + pumped((n - t0 - b.k * .05) / 2.4, b.k); else if (mode === 'lowering') a = Math.PI + pumped(1 - (n - t0 - b.k * .05) / 2.6, b.k);
      else for (const q of b.blows) { let s = q.s; if (q.at) s = mix(q.was, q.s, smooth((n - q.at + .02) / .12)); a += q.dir * F(w * (n - s) + LEAD); }
      const c = n - b.wob; if (c < 4) a += b.wa * Math.exp(-1.5 * c) * Math.sin(w * 1.25 * c); return a;
    }
    function lean(b, n) { // which side the clapper rests on
      let prev = -1, cur = -1, s = -99; for (const q of b.blows) { if (q.s - .30 * rowT / 2 < n) { prev = cur; cur = q.dir; s = q.s; } } if (mode === 'down' || mode === 'raising' || mode === 'lowering') { const c = n - b.wob; return c < 4 ? .8 * Math.exp(-1.2 * c) * Math.cos(om(b) * 1.1 * c) : 0; }
      return mix(prev, cur, smooth((n - s + .30 * rowT / 2) / (.30 * rowT / 2)));
    }

    /* ---------- people pulling things ---------- */
    function chime(k, vel) { snd.start(); app.firstTouch(); const n = clock(), b = bells[k]; follow = k; if (wantBuffer || !buffer) { render().then(() => hit(b, clock() + .02, vel || .8)); } else hit(b, n + .01, vel || .8); b.wob = n; b.wa = .30; b.lit = 1; b.tap = 1; cat.ear = Math.max(cat.ear, .5); ui(); }
    let finger = false, used = false; // a finger might only be scrolling past, so it counts when it lifts; unless you are ringing, when it counts at once
    front.addEventListener('pointerdown', (e) => { if (e.button) return; finger = e.pointerType === 'touch'; used = mine && mode === 'ringing' && inside(e); if (used) { e.preventDefault(); press(); } else if (!finger) poke(e); });
    front.addEventListener('click', (e) => { if (finger && !used) poke(e); });
    const inside = (e) => { const r = sec.getBoundingClientRect(), y = e.clientY - r.top; return y > L.top && y < L.y + L.h && e.clientX - r.left > L.x - 20; };
    function poke(e) {
      const r = sec.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!inside(e) || y > L.yf + L.beam) return; let k = 0, d = 1e9; bells.forEach((b) => { const q = Math.abs(x - (y < L.yc ? b.x : b.rx - b.face * L.hR * .10)); if (q < d) { d = q; k = b.k; } });
      if (mode === 'ringing' || mode === 'raising') { follow = k; ui(); } else chime(k);
    }
    front.addEventListener('pointermove', (e) => { const r = sec.getBoundingClientRect(), y = e.clientY - r.top; front.style.cursor = y > L.top && y < L.yf && e.clientX - r.left > L.x ? 'pointer' : ''; });

    function key(e) {
      if (!visible) return false; const d = '123456'.indexOf(e.key); if (e.key.length === 1 && d >= 0) { if (mine && mode === 'ringing') press(); else if (mode === 'ringing' || mode === 'raising') { follow = d; ui(); } else chime(d); return true; }
      if (e.key === ' ') { if (mine && mode === 'ringing') { press(); return true; } if (mode === 'down' || mode === 'set') { start(); return true; } return mine && mode === 'raising'; } return false;
    }

    /* ---------- controls ---------- */
    const box = $('#methods');
    const walk = (m) => { const rows = [[0, 1, 2, 3, 4, 5]], g = Music.rowsOf(m === 'extent' ? Music.METHODS.bob : Music.METHODS[m]), N = 26; for (let i = 1; i < N; i++) rows.push(g.next().value); const path = (b) => 'M' + rows.map((r, i) => `${(2 + i * 3.05).toFixed(1)} ${(2.5 + r.indexOf(b) * 3).toFixed(1)}`).join('L'); return `<svg viewBox="0 0 81 20" width="81" height="20" aria-hidden="true"><path d="${path(1)}" class="b"/><path d="${path(0)}" class="a"/></svg>`; };
    for (const m in Music.METHODS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.setAttribute('role', 'radio'); b.innerHTML = `<span>${Music.METHODS[m].name}</span>${walk(m)}`; b.onclick = () => choose(m); box.append(b); }
    box.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const ks = Object.keys(Music.METHODS), i = (ks.indexOf(method) + d + ks.length) % ks.length; choose(ks[i]); box.children[i].focus(); });
    function choose(m) { const on = mode === 'ringing' || mode === 'raising'; if (m === method && on) return; method = m; if (on) { queued = true; stop(); } else preview(); ui(); } // mid-touch, they stand and set off again in the new one
    let idleX = null;
    function preview() { if (mode === 'ringing' || mode === 'raising') return; playing = method; rows = []; gen = null; endRow = method === 'rounds' ? 64 : 2 + course[method] + 2; for (let r = 0; r < Math.min(endRow, 64); r++) rows.push(nextRow(r)); gen = null; lastDraw = 0; }
    $('#lookto').onclick = () => { if (mode === 'ringing' || mode === 'raising') stop(); else start(); };
    $('#take').onclick = () => { mine = !mine; faults = []; good = 0; snd.start(); ui(); if (mine) $('#count').textContent = mode === 'ringing' ? 'It is yours.' : ''; };
    function ui() {
      const on = (mode === 'ringing' || mode === 'raising') && !standing, b = $('#lookto'); b.textContent = on ? 'Stand' : 'Look to'; const t = $('#take'); t.textContent = mine ? 'Give it back' : `Take rope ${follow + 1}`; t.setAttribute('aria-pressed', mine);
      [...box.children].forEach((c) => { const s = c.dataset.m === method; c.setAttribute('aria-checked', s); c.tabIndex = s ? 0 : -1; }); const h = mine ? `Rope ${follow + 1} is yours. ${root.matchMedia && matchMedia('(hover: none)').matches ? 'Tap the ringers' : 'Press space'} each time a blue bead reaches the mark.` : Music.METHODS[method].blurb; if ($('#blurb').textContent !== h) $('#blurb').textContent = h; lastDraw = 0;
    }

    /* ---------- drawing ---------- */
    function backdrop() {
      const c = document.createElement('canvas'); c.width = back.width; c.height = back.height; const x = c.getContext('2d'); x.scale(dpr, dpr); const bm = L.beam, small = L.small, xr = L.W + 20, xl = small ? -20 : L.x - 34;
      // lamplight on the wall of the ringing room
      const lx = lampX(), ly = L.yc + bm + L.hR * .34, g = x.createRadialGradient(lx, ly, 4, lx, ly, L.hR * 2.6); g.addColorStop(0, 'rgba(250,222,150,.62)'); g.addColorStop(.35, 'rgba(244,206,128,.26)'); g.addColorStop(1, 'rgba(244,206,128,0)'); x.fillStyle = g; x.fillRect(xl, L.yc + bm, xr - xl, L.yf - L.yc - bm);
      // the frame: a trestle for every bell
      bells.forEach((b, i) => { const t = small ? 7 : 12, sp = b.s * .72; for (const d of [-1, 1]) A.beam(x, b.x, L.yP - 2, b.x + d * sp, L.yc, t, { press: .34, seed: 40 + i * 2 + d, w: 1, ends: false }); A.beam(x, b.x - sp * .62, mix(L.yP, L.yc, .62), b.x + sp * .62, mix(L.yP, L.yc, .62), t * .8, { press: .28, seed: 60 + i, w: .9 }); });
      // stonework, a few courses showing through the plaster
      const r = K.rng(77); x.beginPath(); for (let i = 0; i < (small ? 9 : 26); i++) { const X = xl + r() * (xr - xl), Y = L.yc + bm + 14 + r() * (L.yf - L.yc - bm - 40), w = 24 + r() * 26, h = 13; x.moveTo(X, Y); x.lineTo(X + w, Y); x.moveTo(X + w * .5, Y); x.lineTo(X + w * .5, Y + h); x.moveTo(X - 6, Y + h); x.lineTo(X + w * .8, Y + h); } K.stroke(x, 'ink', 1, .24);
      // floors
      for (const [y, s] of [[L.yc, 71], [L.yf, 83]]) { x.fillStyle = 'rgba(16,34,31,.12)'; x.fillRect(xl, y, xr - xl, bm); A.beam(x, xl, y + bm / 2, xr, y + bm / 2, bm, { press: .80, seed: s, ends: false, w: 1.7, grain: 1.4 }); }
      A.beam(x, xl, L.top + (small ? 5 : 8), xr, L.top + (small ? 5 : 8), small ? 9 : 14, { press: .74, seed: 95, ends: false, w: 1.6, grain: 1.3 }); x.fillStyle = 'rgba(16,34,31,.12)'; x.fillRect(xl, L.top + 1, xr - xl, small ? 8 : 14);
      for (const b of bells) { const h = small ? 6 : 9; x.clearRect(b.rx - h, L.yc - 1, h * 2, bm + 2); x.fillStyle = 'rgba(16,34,31,.62)'; x.fillRect(b.rx - h, L.yc, h * 2, bm); }
      if (!small) { K.line(x, xl, L.yc + bm, xl, L.yf, 'ink', 1.8, .8, 9); K.line(x, xl, L.top + 2, xl, L.yc, 'ink', 1.8, .8, 10); }
      // boxes for the short ones, a peg rail for the coats
      still = c;
    }
    const lampX = () => (bells[2].rx + bells[3].rx) / 2;
    function ropeOnWheel(x, b, th) { // over the top at handstroke, round underneath at backstroke
      const g = th - GARTER, R = b.R, px = b.rx, py = L.yP + R * 1.03; x.beginPath(); x.moveTo(px, py);
      if (g <= 0) { x.lineTo(b.x + R, L.yP); x.arc(b.x, L.yP, R, 0, Math.max(g, -5.6), true); } else if (g < 1.5) x.lineTo(b.x + R * Math.cos(g), L.yP + R * Math.sin(g)); else { x.lineTo(b.x, L.yP + R); x.arc(b.x, L.yP, R, Math.PI / 2, Math.min(g, 6)); }
      const w = L.small ? 1.5 : 2.6; x.strokeStyle = 'rgb(16,34,31)'; x.lineWidth = w + 1.5; x.stroke(); x.strokeStyle = 'rgb(226,214,180)'; x.lineWidth = w; x.stroke(); x.beginPath(); x.arc(px, py, w * 1.7, 0, 7); x.fillStyle = rgb(K.C.ink); x.fill();
    }
    function draw(n) {
      const small = L.small, hR = L.hR; if (!still) backdrop();
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, back.width, back.height); bx.drawImage(still, 0, 0); bx.scale(dpr, dpr); const T = bells.map((b) => angle(b, n));
      bells.forEach((b, i) => { A.wheel(bx, b.x, L.yP, b.R, T[i] - Math.PI, 'chalk', .50, small ? .8 : 1.3); ropeOnWheel(bx, b, T[i]); });
      // the bells
      G.camera(L.W, L.H, 100, 0, 0, 0, 0, 40); G.begin(dpr); const m = app.matNow, pt = pour < 0 ? 9 : (n - pour);
      bells.forEach((b, i) => {
        const k = b.s * L.fit, rot = -(T[i] - Math.PI), cl = rot - lean(b, n) * L.gap, u = pour < 0 ? (poured ? 9 : -1) : (pt - (5 - i) * .13) / 1.25, hot = u < 0 ? .001 : clamp(1.45 - u * .55, 0, 1), lvl = mix(L.lip - .02, .10, smooth(u));
        if (u < 0 && pour < 0 && !poured) return ghost(b, k, rot); G.bell({ x: b.x / 100, y: -L.yP / 100, scale: k / 100, pivot: L.pivot, rot, open: 0, spin: 1.5708, pitch: clamp(5.2 / k, .02, .085), ink: K.C.ink, chalk: K.C.chalk, body: m.body, metal: m.metal, red: K.C.red, band: L.band, letter: L.letter, clapper: u > 1.2 ? cl : null, clapTop: L.ctop, clapLen: L.clen, molten: u < 2.6 ? hot : 0, meltY: u < 1 ? lvl : 9 });
      });
      // everything in front
      const x = fx; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, L.W, L.H); let mom = 0;
      bells.forEach((b, i) => { // headstocks
        const th = T[i] - Math.PI, s = b.s * L.fit, hb = s * .15, hh = s * .11; mom += Math.sin(th) * b.q; x.save(); x.translate(b.x, L.yP); x.rotate(th); x.beginPath(); x.moveTo(-hb, s * .072); x.lineTo(-hb, -hh * .4); x.quadraticCurveTo(0, -hh * 1.5, hb, -hh * .4); x.lineTo(hb, s * .072); x.closePath(); x.fillStyle = 'rgb(104,82,58)'; x.fill(); K.stroke(x, 'ink', small ? 1 : 1.5, .95); x.beginPath(); x.arc(0, 0, s * .036, 0, 7); x.fillStyle = 'rgb(196,204,200)'; x.fill(); x.strokeStyle = rgb(K.C.ink); x.lineWidth = 1; x.stroke(); x.restore();
      });
      sway += (mom * .02 - sway) * .06; lamp(x, n);
      bells.forEach((b, i) => ringer(x, b, T[i], n)); pets(x, n, T);
      for (const p of sparks) { const e = 1 - p.t, a = p.r + p.t * p.l * .8, c = a + p.l * e * .7; x.beginPath(); x.moveTo(p.x + Math.cos(p.a) * a, p.y + Math.sin(p.a) * a); x.lineTo(p.x + Math.cos(p.a) * c, p.y + Math.sin(p.a) * c); K.stroke(x, 'chalk', 1.5 * e + .3, .95); }
      frieze(x, n); speech(x, n);
    }
    function ghost(b, k, rot) { G.bell({ x: b.x / 100, y: -L.yP / 100, scale: k / 100, pivot: L.pivot, rot, open: 0, pitch: .05, ink: K.C.ink, chalk: K.C.chalk, body: app.matNow.body, metal: app.matNow.metal, red: K.C.red, molten: .001, meltY: -9 }); }
    function ringer(x, b, th, n) {
      const h = L.hR, f = b.face, base = L.yf + 1, u = clamp((th - GARTER) / (TAU - GARTER), 0, 1), dn = clamp(th / GARTER, 0, 1), idle = mode === 'down' ? 1 : 0;
      const hands = th < GARTER ? mix(1.02, .56, dn) : .56 + .66 * Math.pow(smooth(u * .5) * 2, .9), sH = h * .40, yLow = base - .56 * h, yHand = base - 1.0 * h, yTop = Math.max(L.yc - .42 * h, L.yP + b.R * 1.05 + sH * .56), ys = th < GARTER ? mix(yHand, yLow, dn) : mix(yLow, yTop, Math.pow(u, .92));
      const up = clamp((hands - .55) / .7, 0, 1), px = b.rx - f * h * (.215 - .085 * up), yh = base - (hands + .02) * h, st = ys - sH * .56, sb = ys + sH * .56, slack = Math.max(0, (.80 * h - sH * .5) - Math.abs(yh - sb)), low = Math.min(base - 3, Math.max(sb, yh) + slack * .5), hx = b.rx + f * .004 * h;
      const P = [[b.rx, L.yP + b.R * 1.03], [b.rx, st], [b.rx, ys], [b.rx, sb]]; if (yh > sb + 4 && slack < 8) P.push([hx, yh], [hx + f * 2, yh + h * .10]); else P.push([b.rx + f * 1, mix(sb, low, .5)], [b.rx + f * h * .035, low - h * .03], [b.rx + f * h * .07, low], [b.rx + f * h * .06, mix(low, yh, .5)], [hx, yh]);
      const mineNow = mine && b.k === follow; if (b.k === follow || b.lit > 0) { x.save(); x.beginPath(); x.ellipse(px, base - 1, h * .20, h * .034, 0, 0, TAU); x.fillStyle = b.k === follow ? rgb(K.C.blue, .85) : rgb(K.C.gold, .75 * b.lit); x.fill(); x.restore(); }
      const by = () => A.ringer(x, px, base, h, hands + (idle ? Math.sin(n * 1.1 + b.k * 1.9) * .006 : 0) + (mineNow ? -.03 * b.tap : 0), b.rx, KITS[b.k], { face: f, bend: th < GARTER ? .018 * dn : .018 * Math.max(0, 1 - u * 6) });
      A.rope(x, P, L.small ? 1.6 : 3, st - (L.yP + b.R * 1.03), sH, dpr, b.k); by();
      x.font = `700 ${L.small ? 14 : 17}px Texturina, serif`; x.textAlign = 'center'; const ny = L.yf + L.beam + (L.small ? 13 : 16); x.fillStyle = b.k === follow ? rgb(K.C.blue) : b.k === 0 ? rgb(K.C.red) : rgb(K.C.ink); x.fillText(b.k + 1, px, ny);
    }
    function lamp(x, n) {
      const X = lampX(), y0 = L.yc + L.beam, l = L.hR * .26, s = L.hR * .15; x.save(); x.translate(X, y0); x.rotate(sway + Math.sin(n * .9) * .012); x.strokeStyle = rgb(K.C.ink); x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, l); x.stroke(); x.translate(0, l);
      x.beginPath(); x.moveTo(-s * .16, 0); x.lineTo(s * .16, 0); x.lineTo(s * .44, s * .26); x.lineTo(-s * .44, s * .26); x.closePath(); x.fillStyle = rgb(K.C.ink); x.fill(); x.beginPath(); x.rect(-s * .33, s * .26, s * .66, s * .72); x.fillStyle = 'rgba(255,240,190,.94)'; x.fill(); K.stroke(x, 'ink', 1.6, .95); x.beginPath(); x.moveTo(0, s * .26); x.lineTo(0, s * .98); K.stroke(x, 'ink', 1, .7); x.fillStyle = rgb(K.C.ink); x.fillRect(-s * .42, s * .96, s * .84, s * .11);
      const fl = 1 + .12 * Math.sin(n * 9) + .08 * Math.sin(n * 23); x.beginPath(); x.ellipse(0, s * .70, s * .085, s * .19 * fl, 0, 0, TAU); x.fillStyle = 'rgb(222,120,44)'; x.fill(); x.beginPath(); x.ellipse(0, s * .75, s * .045, s * .10 * fl, 0, 0, TAU); x.fillStyle = 'rgb(255,250,220)'; x.fill(); x.restore();
    }
    function pets(x, n, T) { // the cat watches the wool go up and down; a jug on the floor for every fault
      const h = L.hR * .215, X = lampX() - h * .1, th = T[2], y = th < GARTER ? th / GARTER : 1 - (th - GARTER) / (TAU - GARTER); cat.y = mix(cat.y == null ? y : cat.y, y, .3); A.cat(x, X, L.yf + 1, h, { ear: cat.ear * .8, look: mode === 'down' ? 0 : .9, blink: cat.blink > 0, flick: cat.flick, t: n });
      const j = Math.min(faults.length, 24), g = L.hR * .12; for (let i = 0; i < j; i++) A.jug(x, L.x + (L.small ? 6 : -14) + (i % 12) * g * .92 + (i > 11 ? g * .46 : 0), L.yf + 1 - (i > 11 ? g * .98 : 0), g, i);
    }
    function speech(x, n) {
      for (const c of calls) if (!c.done && c.t <= n) { c.done = true; spoken = { text: c.text, who: c.who, t: n }; } if (!spoken) return; const a = n - spoken.t; if (a > 2.1) { spoken = null; return; }
      const b = bells[spoken.who], px = b.rx - b.face * L.hR * .19, y = L.yf - L.hR * 1.17, e = smooth(a / .12) * (1 - smooth((a - 1.7) / .4)); x.save(); x.globalAlpha = e; x.font = `400 ${L.small ? 15 : 19}px "Uncial Antiqua", serif`; const w = x.measureText(spoken.text).width, X = clamp(px - w * .35, L.small ? 8 : L.x - 20, L.W - w - 14), h = L.small ? 25 : 31; x.fillStyle = rgb(K.C.chalk); x.beginPath(); x.roundRect ? x.roundRect(X - 10, y - h * .72, w + 20, h, 6) : x.rect(X - 10, y - h * .72, w + 20, h); x.moveTo(px - 5, y + h * .26); x.lineTo(px + 7, y + h * .26); x.lineTo(px + 2, y + h * .26 + 9); x.closePath(); x.fill(); x.fillStyle = rgb(K.C.ink); x.textAlign = 'left'; x.fillText(spoken.text, X, y); x.restore();
    }

    /* the line: time runs left to right, so a bell that strikes late is drawn late */
    function frieze(x, n) {
      const P = L.P, live = mode === 'ringing' || mode === 'raising' || (mode === 'set' && T0), px = P / 6.5, small = L.small, x0 = small ? 0 : L.x - 34, x1 = L.W, Y = (p) => L.fy + p * L.lh, X0 = L.x + 6;
      const run = L.now + (T0 - n) / I * px; if (slide == null) slide = X0 - run; if (live) slide *= .93; const off = live ? run + slide : (idleX == null ? X0 : (idleX += (X0 - idleX) * .12)); if (live) idleX = off;
      const c = (r, p) => off + ((r >> 1) * 13 + (r & 1) * 6 + p) * px, cx = (r, p) => { const b = rows[r][p]; if (!live) return c(r, p); const w = bells[b].blows.find((q) => q.r === r); return w && w.at ? off + (w.s - T0) / I * px : c(r, p); };
      const r0 = Math.max(0, Math.floor((x0 - off) / P) - 1), r1 = Math.min(rows.length - 1, Math.ceil((x1 - off) / P) + 1);
      x.save(); x.beginPath(); x.rect(x0, L.fy - 16, x1 - x0, L.lh * 5 + 34); x.clip();
      // lead ends and the whole-pull gaps, faintly
      for (let p = 0; p < 6; p++) { x.fillStyle = 'rgba(250,248,238,.10)'; if (!(p & 1)) x.fillRect(x0, Y(p) - L.lh / 2, x1 - x0, L.lh); }
      const past = (X) => (live && X < L.now ? clamp(1 - (L.now - X) / (L.now - x0) * .75, .2, 1) : 1);
      const thread = (b, col, w) => { x.beginPath(); let on = 0; for (let r = r0; r <= r1; r++) { const p = rows[r].indexOf(b); if (p < 0) continue; const X = cx(r, p); on ? x.lineTo(X, Y(p)) : x.moveTo(X, Y(p)); on = 1; } x.lineJoin = 'round'; K.stroke(x, col, w, 1); };
      if (follow !== 0) thread(0, 'red', small ? 2.4 : 3.2); thread(follow, 'blue', small ? 3 : 4);
      x.font = `600 ${small ? 14 : 16}px Texturina, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let r = r0; r <= r1; r++) for (let p = 0; p < 6; p++) {
        const b = rows[r][p], X = cx(r, p), w = live ? bells[b].blows.find((q) => q.r === r) : null, age = live ? n - (w ? w.s : at(r, p)) : -1, now = age >= 0 && age < .5; if (now) { x.beginPath(); x.arc(X, Y(p), L.lh * .56 * (1 + .25 * (1 - age / .5)), 0, 7); x.fillStyle = rgb(K.C.gold, 1 - age / .5); x.fill(); }
        if (w && w.bad) A.jug(x, X, Y(p) + 8, 17, r); else if (mine && b === follow && !now) { x.globalAlpha = past(X); x.beginPath(); x.arc(X, Y(p), small ? 7.5 : 9.5, 0, 7); x.fillStyle = rgb(K.C.blue); x.fill(); x.strokeStyle = rgb(K.C.chalk); x.lineWidth = 2; x.stroke(); x.globalAlpha = 1; } else if ((b === 0 || b === follow) && !now) continue; else { x.globalAlpha = past(X); x.fillStyle = now ? rgb(K.C.ink) : b === 0 ? rgb(K.C.red) : rgb(K.C.ink); x.fillText(b + 1, X, Y(p) + 1); x.globalAlpha = 1; }
      }
      x.textBaseline = 'alphabetic'; x.restore();
      if (live) { x.beginPath(); x.moveTo(L.now, L.fy - 17); x.lineTo(L.now, Y(5) + 15); K.stroke(x, 'chalk', 2.4, .95); x.beginPath(); x.moveTo(L.now - 6, L.fy - 24); x.lineTo(L.now + 6, L.fy - 24); x.lineTo(L.now, L.fy - 14); x.closePath(); x.fillStyle = rgb(K.C.chalk); x.fill(); }
    }

    /* ---------- frame ---------- */
    function frame(_, dt) {
      if (!L.ok) return; const n = clock();
      if (mode === 'raising') { for (const b of bells) { const u = (n - t0 - b.k * .05) / 2.4, marks = [.40, .62, .82]; while (b.toll < 3 && u > marks[b.toll]) { hit(b, n + .01, .16 + .14 * b.toll); b.toll++; b.lit = .6; } } if (n - t0 > 2.7) { if (standing) { mode = 'set'; idleAt = n; standing = false; ui(); } else mode = 'ringing'; } }
      else if (mode === 'set' && queued) { if (n - idleAt > .7) start(); } else if (mode === 'set' && n - idleAt > 4.5 && !mine) { mode = 'lowering'; t0 = n; } else if (mode === 'lowering' && n - t0 > 3) { mode = 'down'; bells.forEach((b) => { b.blows = []; }); T0 = 0; preview(); }
      if (mode === 'ringing') { if (wantBuffer) render(); schedule(n); if (((_ / 200) | 0) !== count.k) { count.k = (_ / 200) | 0; count(); } }
      if (!visible) return;
      if (!poured && mode === 'down') { if (wantBuffer) render(); poured = true; pour = n + .15; if (snd.pour) snd.pour(1.9); } if (pour >= 0 && n - pour > 4.6) pour = -1;
      for (const p of sparks) p.t += dt * 3; sparks = sparks.filter((p) => p.t < 1); for (const b of bells) { b.lit = Math.max(0, b.lit - dt * 2.4); b.tap = Math.max(0, b.tap - dt * 5); } cat.ear = Math.max(0, cat.ear - dt * .6); cat.next -= dt; cat.blink -= dt; cat.flick = Math.max(0, cat.flick - dt * 1.4); if (cat.next < 0) { cat.next = 1.5 + Math.random() * 3.5; if (Math.random() < .6) cat.blink = .14; else cat.flick = 1; }
      const busy = mode !== 'down' || pour >= 0 || bells.some((b) => n - b.wob < 4 || b.lit > 0) || spoken || idleX != null && Math.abs(idleX - L.x - 6) > .5; if (!busy && _ - lastDraw < 66) return; lastDraw = _; draw(n);
    }
    setInterval(() => { if (document.hidden && snd.running && mode === 'ringing') schedule(clock()); }, 500);
    preview(); ui(); shape(); if (app.inscription) G.setText(app.inscription); changed();
    return { frame, layout, changed, start, stop, key, chime, press, L, bells, choose, get mode() { return mode; }, get visible() { return visible; }, set visible(v) { visible = v; lastDraw = 0; }, get ringing() { return mode === 'ringing' || mode === 'raising'; }, get state() { return { method, follow, mine, faults, good, rows, T0, I, plan, endRow, rung, buffer }; }, G };
  }
  root.Tower = Tower;
})(window);
