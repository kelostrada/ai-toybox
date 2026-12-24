/* app.js — one bell, and everything you can do to it. */
(function (root) {
  'use strict';
  const { Chalk: K, Profile, Tuner, Voice, Music, Sound, SHAPES } = root;
  const $ = (s) => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const shot = /[?&]shot/.test(location.search);

  /* what each shape is, how big it usually comes, and what you hit it with */
  const KINDS = {
    church: { name: 'Church bell', D: 0.702, hard: 1, loose: 0 },
    major: { name: 'Major third', D: 0.702, hard: 1, loose: 0 },
    sugarloaf: { name: 'Sugarloaf', D: 0.62, hard: 1, loose: 0 },
    beehive: { name: 'Beehive', D: 0.55, hard: 1, loose: 0 },
    bonsho: { name: 'Bonshō', D: 1.2, hard: 0.22, loose: 0.3 },
    handbell: { name: 'Handbell', D: 0.13, hard: 0.55, loose: 0.3 },
    bowl: { name: 'Singing bowl', D: 0.21, hard: 0.30, loose: 1, strike: 0.95 },
    glass: { name: 'Wine glass', D: 0.078, hard: 0.35, loose: 1, strike: 0.95, mat: 'glass' },
    gong: { name: 'Gong', D: 0.86, hard: 0.16, loose: 1, strike: 0.42 },
  };
  const LOOK = { // fresh-cut colour, weathered colour
    bronze: [[246, 206, 124], [116, 164, 151]], iron: [[168, 172, 172], [128, 140, 134]], steel: [[214, 222, 226], [136, 162, 164]], silver: [[238, 240, 240], [148, 172, 170]],
    lead: [[142, 150, 164], [122, 144, 148]], glass: [[206, 240, 226], [152, 196, 184]], ice: [[228, 244, 250], [164, 200, 202]],
  };
  const MAT = {}; for (const k in Voice.MATERIALS) MAT[k] = Object.assign({ metal: LOOK[k][0], body: LOOK[k][1] }, Voice.MATERIALS[k]);
  const mixMat = (a, b, t) => { const o = {}; for (const k of ['E', 'rho', 'Q']) o[k] = Math.exp(mix(Math.log(a[k]), Math.log(b[k]), t)); o.nu = mix(a.nu, b.nu, t); for (const k of ['metal', 'body']) o[k] = a[k].map((v, i) => mix(v, b[k][i], t)); return o; };
  const typed = (s) => ({ r: Float64Array.from(s.r), z: Float64Array.from(s.z), t: Float64Array.from(s.t) });
  const mixShape = (a, b, t) => { const o = Profile.clone(a); for (const k of ['r', 'z', 't']) for (let i = 0; i < o[k].length; i++) o[k][i] = mix(a[k][i], b[k][i], t); return o; };

  const app = {
    shot, dprCap: 2, ref: 1, sound: Sound.Engine(), shape: typed(SHAPES.church), D: 0.702, kind: 'church', mat: 'bronze', matNow: MAT.bronze, feel: Object.assign({}, KINDS.church),
    five: [], voice: null, voiceId: 0, shownParts: [], kg: 0, moving: null, ideal: [.25, .5, .6, .75, 1], undo: [], KINDS, MAT, listeners: [],
  };
  const cost = []; let room = null, warm = null, lastFull = 0, fullCost = 14, dirtyHash = false, changedAt = 0; const SIGNED = 'CLAVDE ME FECIT · MMXXVI'; let text = SIGNED;

  /* ---------- physics ---------- */
  const toHz = () => Math.sqrt(app.matNow.E / app.matNow.rho) / (2 * Math.PI * app.D);
  function full() {
    const t = performance.now(), v = Voice.voice(app.shape, { mat: app.matNow, D: app.D, hard: app.feel.hard, loose: app.feel.loose, strike: app.feel.strike }); if (!v) return false;
    fullCost = mix(fullCost, performance.now() - t, .3); lastFull = performance.now();
    app.voice = v; app.voiceId++; app.kg = v.mass; app.five = v.five.map((p) => { const q = v.parts.find((r) => r.n === p.n && r.i === p.i); return { n: p.n, i: p.i, f: p.f, x: p.x, w: p.w, amp: q ? q.amp : 0, alpha: q ? q.alpha : 9 }; });
    const seen = new Set(app.five.map((p) => p.n + '.' + p.i)), more = v.parts.filter((p) => p.n > 1 && !seen.has(p.n + '.' + p.i)).sort((a, b) => b.amp - a.amp).slice(0, 3);
    app.shownParts = app.five.map((p) => ({ n: p.n, i: p.i, f: p.f, x: p.x, sign: 1 })).concat(more.map((p) => ({ n: p.n, i: p.i, f: p.f, x: p.x, sign: 1 })));
    app.sound.setVoice(v); app.heard = Music.heard(v.parts); app.mesh = v.mesh; return true;
  }
  /* between full solves, slide every partial with the family it belongs to */
  function quick(st) {
    const h = toHz(), r = {}; st.w.forEach((w, i) => { const p = Tuner.FIVE[i], old = app.five[i].f, f = w * h; r[p.n] = r[p.n] ? [r[p.n][0], f / old] : [f / old]; app.five[i].f = f; app.five[i].x = st.list[i].x; app.five[i].w = w; });
    for (const p of app.voice.parts) { const q = r[p.n]; p.f *= q ? q[Math.min(p.i, q.length - 1)] : r[4][0]; } app.voice.prime = app.five[1].f; app.heard = Music.heard(app.voice.parts); app.sound.setVoice(app.voice);
  }
  function setShape(s) {
    const t = performance.now(), st = Tuner.partials(s, app.matNow.nu, Tuner.FIVE, 24, warm); if (!st) return false; warm = st; cost.push(performance.now() - t);
    app.shape = s; if (!app.voice || performance.now() - lastFull > Math.max(50, fullCost * 3.2)) full(); else quick(st);
    room && room.shapeChanged(); readout(); return true;
  }
  function setSize(D) { app.D = clamp(D, 0.05, 7.5); if (performance.now() - lastFull > Math.max(50, fullCost * 3)) full(); else { const h = toHz(), k = h * app.five[1].w / app.five[1].f; for (const p of app.five) p.f *= k; for (const p of app.voice.parts) p.f *= k; app.kg *= 1 / (k * k * k); app.heard = { ...app.heard, f: app.heard.f * k }; app.sound.setVoice(app.voice); } readout(); room.redraw(); }
  function settle() { full(); readout(); room.shapeChanged(); room.redraw(); dirtyHash = true; app.listeners.forEach((f) => f()); }

  /* ---------- bending a note ---------- */
  let rt = null;
  function retuneTo(i, target, base) { // called every frame while a string is held
    const h = Math.log(toHz()), tg = base.map((b, k) => (k === i ? target : b) - h), tol = base.map((_, k) => (k === i ? 0.0007 : 0.0016));
    const err = Math.abs(target - Math.log(app.five[i].f)); if (err < 2e-4 && !rt) return;
    const r = Tuner.step(app.shape, app.matNow.nu, Tuner.FIVE, tg, { tol, sigA: .035, sigB: .010, ell: 1.15, maxStep: .008 }, warm && warm.shape === app.shape ? warm : null);
    if (r && !r.stuck) { r.state.shape = r.shape; warm = r.state; app.shape = r.shape; if (performance.now() - lastFull > Math.max(60, fullCost * 3.5)) full(); else quick(r.state); room.shapeChanged(); readout(); }
  }
  /* walk the whole profile to a set of ratios, a few steps a frame, so you can watch */
  function chase(ratios) {
    pushUndo(); app.sound.start(); if (!app.anyLevel()) app.sound.strike(.5); app.sound.hold(1); const base = Math.log(app.five[4].w); say(''); app.moving = { kind: 'chase', from: app.five.map((p) => Math.log(p.w)), target: ratios.map((q) => base + Math.log(q)), n: 0, t0: performance.now(), best: 9 };
  }
  function nudge(i, d) { pushUndo('nudge' + i); const b = app.five.map((p) => Math.log(p.f)), t = b[i] + d; for (let k = 0; k < 6; k++) retuneTo(i, t, b); settle(); app.sound.strike(.5, null); }

  /* ---------- morphing between shapes ---------- */
  function morph(to, ms, done) { app.moving = { kind: 'morph', t0: performance.now(), ms: ms || 1100, a: { shape: app.shape, D: app.D, mat: app.matNow, hard: app.feel.hard, loose: app.feel.loose, strike: app.feel.strike }, b: to, done }; }
  function pick(kind) {
    const k = KINDS[kind], m = k.mat || (app.mat === 'glass' && KINDS[app.kind] && KINDS[app.kind].mat ? 'bronze' : app.mat); pushUndo(); app.sound.start(); firstTouch(); if (!app.anyLevel()) app.sound.strike(.45); app.sound.hold(.9); app.kind = kind; app.mat = m;
    morph({ shape: typed(SHAPES[kind]), D: k.D, mat: MAT[m], hard: k.hard, loose: k.loose, strike: k.strike }, 1300, () => { app.sound.hold(0); app.sound.strike(.75); }); marks();
  }
  function cast(m) { if (m === app.mat) { app.sound.start(); app.sound.strike(.7); return; } pushUndo(); app.sound.start(); firstTouch(); app.sound.hold(.7); app.mat = m; morph({ shape: app.shape, D: app.D, mat: MAT[m], hard: app.feel.hard, loose: app.feel.loose, strike: app.feel.strike }, 600, () => { app.sound.hold(0); app.sound.strike(.8); }); marks(); }
  function animate(now) {
    const m = app.moving; if (!m) return;
    if (m.kind === 'morph') {
      const t = clamp((now - m.t0) / m.ms, 0, 1), e = ease(t), a = m.a, b = m.b; app.D = Math.exp(mix(Math.log(a.D), Math.log(b.D), e)); app.matNow = t >= 1 ? b.mat : mixMat(a.mat, b.mat, e);
      app.feel = { hard: mix(a.hard, b.hard, e), loose: mix(a.loose, b.loose, e), strike: e > .5 ? b.strike : a.strike }; const s = t >= 1 ? b.shape : mixShape(a.shape, b.shape, e); if (!setShape(s)) app.shape = s;
      if (t >= 1) { app.moving = null; settle(); m.done && m.done(); }
    } else {
      const u = clamp((now - m.t0) / 1300, 0, 1), goal = m.target.map((v, i) => mix(m.from[i], v, ease(u))), r = Tuner.step(app.shape, app.matNow.nu, Tuner.FIVE, goal, { tol: .0008, sigA: .04, sigB: .009, ell: 1.1, maxStep: .0042 }, warm && warm.shape === app.shape ? warm : null); if (u >= 1) m.n++;
      if (r && !r.stuck) { r.state.shape = r.shape; warm = r.state; app.shape = r.shape; if (performance.now() - lastFull > Math.max(60, fullCost * 3.5)) full(); else quick(r.state); room.shapeChanged(); readout(); if (u >= 1) { if (r.err < m.best - 1e-5) { m.best = r.err; m.stale = 0; } else m.stale = (m.stale || 0) + 1; } }
      if (u >= 1 && (!r || r.stuck || r.err < 2.5e-4 || m.n > 260 || m.stale > 40)) { app.moving = null; settle(); app.sound.hold(0); app.sound.strike(.8); if (r && r.err > .004) say('That is as close as this shape will go.'); }
    }
  }

  /* ---------- undo ---------- */
  let lastTag = '';
  function pushUndo(tag) { if (tag && tag === lastTag && performance.now() - (pushUndo.t || 0) < 1200) { pushUndo.t = performance.now(); return; } lastTag = tag || ''; pushUndo.t = performance.now(); app.undo.push({ shape: Profile.clone(app.shape), D: app.D, mat: app.mat, kind: app.kind, feel: Object.assign({}, app.feel) }); if (app.undo.length > 80) app.undo.shift(); $('#undo').disabled = false; }
  function undo() { const u = app.undo.pop(); if (!u) return; app.sound.start(); app.mat = u.mat; app.kind = u.kind; morph({ shape: u.shape, D: u.D, mat: MAT[u.mat], hard: u.feel.hard, loose: u.feel.loose, strike: u.feel.strike }, 420, () => { app.sound.hold(0); app.sound.strike(.5); }); $('#undo').disabled = !app.undo.length; marks(); }

  /* ---------- words on the page ---------- */
  function readout() {
    if (!app.heard) return; const n = Music.note(app.heard.f), el = $('#note'); if (readout.t !== n.text) { readout.t = n.text; Music.engrave(el, n); }
    const w = $('#why'), t = app.heard.virtual ? 'Your ear makes it up, from the nominal and two notes above that. Move the prime and it stays put.' : 'No trick this time. It is the strongest note in the metal.'; if (w.textContent !== t) w.textContent = t;
  }
  let sayT = 0; function say(t) { const s = $('#say'); s.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { s.textContent = ''; }, 4200); }
  function marks() { document.querySelectorAll('#shapes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === app.kind)); document.querySelectorAll('#metals button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === app.mat)); }
  function bench() {
    const W = 58, box = $('#shapes');
    for (const k in KINDS) {
      const s = Profile.sample(typed(SHAPES[k]), 60), top = Math.max(...s.zo), sc = Math.min(W * .92, 60 / (top + .06)), b = document.createElement('button'); b.type = 'button'; b.dataset.k = k;
      const P = (g, r, z) => `${(W / 2 + g * r * sc).toFixed(1)} ${(68 - (z + .02) * sc).toFixed(1)}`, side = (g) => { const a = []; for (let i = 0; i <= 60; i++) a.push(P(g, s.ro[i], s.zo[i])); for (let i = 60; i >= 0; i--) a.push(P(g, s.ri[i], s.zi[i])); return 'M' + a.join('L') + 'Z'; };
      const right = []; for (let i = 0; i <= 60; i++) right.push(P(1, s.ro[i], s.zo[i])); const yT = 68 - (top + .02) * sc;
      b.innerHTML = `<svg viewBox="0 0 ${W} 72" width="${W}" height="72" aria-hidden="true"><path class="hook" d="M${W / 2} 0V${yT.toFixed(1)}"/><path class="skin" d="M${W / 2} ${yT.toFixed(1)}L${right.join('L')}L${W / 2} ${P(1, 0, s.zi[60]).split(' ')[1]}Z"/><path class="cut" d="${side(-1)}"/></svg><span></span>`; b.querySelector('span').textContent = KINDS[k].name; b.onclick = () => pick(k); box.append(b);
    }
    for (const k in MAT) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = k === 'bronze' ? 'Bronze' : MAT[k].name.replace('Cast ', '').replace(/^./, (c) => c.toUpperCase()); b.style.setProperty('--m', `rgb(${MAT[k].metal.join()})`); b.onclick = () => cast(k); $('#metals').append(b); }
    marks();
  }

  /* the inscription, as a height map to wrap round the shoulder */
  function inscribe() {
    const cv = inscribe.c || (inscribe.c = document.createElement('canvas')); cv.width = 4096; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 128); x.save(); x.translate(0, 128); x.scale(1, -1); // rows run crown → lip
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; let size = 104; const face = () => `${size}px "Uncial Antiqua", serif`; x.font = face(); const t = text.toUpperCase(), gap = 7; const width = () => { let w = 0; for (const c of t) w += x.measureText(c).width + gap; return w + 118; }; let w = width(); if (w > 3900) { size *= 3900 / w; x.font = face(); w = width(); }
    let X = 2048 - w / 2; const c = X + 44, cy = 64, a = 38; x.beginPath(); for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2, C = Math.cos(r), S = Math.sin(r), q = (u, v) => [c + u * C - v * S, cy + u * S + v * C]; x.moveTo(...q(3, 4)); x.quadraticCurveTo(...q(a * .5, 6), ...q(a, a * .62)); x.lineTo(...q(a, -a * .62)); x.quadraticCurveTo(...q(a * .5, -6), ...q(3, -4)); } x.fill(); X += 118;
    if (t.trim()) for (const ch of t) { x.fillText(ch, X, 64 + size * .345); X += x.measureText(ch).width + gap; } x.restore();
    // the shader reads rows from the top of the band down, so flip once more
    const f = document.createElement('canvas'); f.width = 4096; f.height = 128; const y = f.getContext('2d'); y.translate(0, 128); y.scale(1, -1); y.drawImage(cv, 0, 0); app.inscription = f; app.textW = w / 4096; app.text = text.trim(); room.setText(f); room.shapeChanged(); app.listeners.forEach((g) => g('text'));
    if (!inscribe.far && /[\u0100-\u024f\u1e00-\u1eff]/.test(text) && document.fonts) document.fonts.load('40px "Uncial Antiqua"', text).then(() => { inscribe.far = true; inscribe(); }, () => {});
  }

  /* ---------- a bell in the address bar, inscription and all: letters, digits and hyphens only ---------- */
  const spell = (t) => [...new TextEncoder().encode(t)].map((b) => { const c = String.fromCharCode(b); return /[A-Za-y0-9]/.test(c) ? c : c === ' ' ? '-' : 'z' + b.toString(16).padStart(2, '0'); }).join('');
  const unspell = (s) => { const b = []; for (let i = 0; i < s.length; i++) { if (s[i] === '-') b.push(32); else if (s[i] === 'z') { b.push(parseInt(s.slice(i + 1, i + 3), 16) || 63); i += 2; } else b.push(s.charCodeAt(i)); } return [...new TextDecoder().decode(new Uint8Array(b))].slice(0, 44).join(''); };
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', B62 = AB.length, two = (v, a, b) => { const q = Math.round(clamp((v - a) / (b - a), 0, 1) * (B62 * B62 - 1)); return AB[(q / B62) | 0] + AB[q % B62]; }, un = (s, i, a, b) => { const q = AB.indexOf(s[i]) * B62 + AB.indexOf(s[i + 1]); return a + q / (B62 * B62 - 1) * (b - a); };
  const mats = Object.keys(MAT), kinds = Object.keys(KINDS);
  function encode() { let s = 'bell-' + AB[mats.indexOf(app.mat)] + AB[kinds.indexOf(app.kind)] + two(Math.log(app.D), -4, 2.1); for (let i = 0; i < 12; i++) s += two(app.shape.r[i], 0, .75) + two(app.shape.z[i], -.3, 1.5) + two(app.shape.t[i], 0, .18); return text === SIGNED ? s : s + '-' + spell(text); }
  function decode(h) { const g = /^#?bell-([A-Za-z0-9]{76})(?:-([A-Za-z0-9-]*))?$/.exec(h); if (!g) return null; const s = g[1], o = { text: g[2] == null ? SIGNED : unspell(g[2]), mat: mats[AB.indexOf(s[0])], kind: kinds[AB.indexOf(s[1])], D: Math.exp(un(s, 2, -4, 2.1)), shape: { r: new Float64Array(12), z: new Float64Array(12), t: new Float64Array(12) } }; if (!o.mat || !o.kind) return null; for (let i = 0; i < 12; i++) { o.shape.r[i] = Math.max(Profile.R0, un(s, 4 + i * 6, 0, .75)); o.shape.z[i] = un(s, 6 + i * 6, -.3, 1.5); o.shape.t[i] = Math.max(.008, un(s, 8 + i * 6, 0, .18)); } return Tuner.partials(o.shape, MAT[o.mat].nu, Tuner.FIVE, 24) ? o : null; }
  function wear(o) { app.shape = o.shape; app.D = o.D; app.mat = o.mat; app.kind = o.kind; app.matNow = MAT[o.mat]; const k = KINDS[o.kind]; app.feel = { hard: k.hard, loose: k.loose, strike: k.strike }; }
  let mine = ''; function putHash() { if (!dirtyHash || app.moving || room.busyHands || performance.now() - changedAt < 500) return; dirtyHash = false; const c = encode(); if (c !== mine) address(c); }
  function address(c) { mine = c; try { location.replace(location.href.split('#')[0] + '#' + c); } catch (e) { /* some frames refuse */ } } // whole, in case the page has a base somewhere else

  let touched = false; function firstTouch() { touched = true; }
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => { if (touched && app.sound.ctx) app.sound.start(); }, { capture: true, passive: true }); // phones only let sound begin as a finger lifts
  Object.assign(app, { address, setShape, setSize, settle, retuneTo, nudge, pushUndo, firstTouch, say, pick, cast, chase, undoNow: undo, strikeAt: (u) => app.voice && Voice.struckAt(app.voice, u), energyOf: (i) => Tuner.strain(app.mesh, app.matNow.nu, app.five[i].x.length === app.mesh.R.length * 3 ? app.five[i] : app.voice.five[i]), anyLevel() { for (const p of app.shownParts) if (app.sound.level(p.n, p.i) > .004) return true; return false; }, encode, decode });

  /* ---------- go ---------- */
  const o = decode(location.hash); if (o) { wear(o); mine = encode(); }
  full(); room = root.Room(app); app.room = room;
  if (!room) { const p = document.createElement('p'); p.textContent = 'The bell is drawn with WebGL 2, and this browser has it switched off. Nothing here will ring without it.'; $('#head').append(p); return; }
  bench(); readout();
  const css = document.documentElement.style; css.setProperty('--paper', `url(${K.paper(340)})`); css.setProperty('--paper-dark', `url(${K.paper(340, true)})`);
  $('#undo').onclick = undo; $('#true').onclick = () => { app.ideal = [.25, .5, .6, .75, 1]; chase(app.ideal); }; $('#major').onclick = () => { app.ideal = [.25, .5, .625, .75, 1]; chase(app.ideal); };
  const inp = $('#text'), engrave = (t) => { inp.value = text = t; inscribe(); }; inp.addEventListener('input', () => { text = inp.value; inscribe(); dirtyHash = true; changedAt = performance.now(); }); inp.addEventListener('focus', () => { room.focusText = true; }); inp.addEventListener('blur', () => { room.focusText = false; }); if (o) inp.value = o.text; text = inp.value;
  let tower = null, ate = ''; addEventListener('keyup', (e) => { if (e.key === ate) { ate = ''; e.preventDefault(); } }); addEventListener('keydown', (e) => { const t = e.target; if (/INPUT|TEXTAREA/.test(t.tagName) || t.tagName === 'BUTTON' && !/^[1-6]$/.test(e.key) && !(e.key === ' ' && tower && tower.state.mine) || t.getAttribute('role') === 'slider' || t.id === 'grip') { if (!(e.key === 'z' && (e.metaKey || e.ctrlKey) && t.tagName !== 'INPUT')) return; } if (tower && app.where > .5 && tower.key(e)) { e.preventDefault(); ate = e.key; return; } if (e.key === ' ' && (app.where || 0) < .5) { e.preventDefault(); room.pull(1); } else if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); } });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === mine) return; const b = decode(h); if (b) { mine = h; pushUndo(); app.mat = b.mat; app.kind = b.kind; const k = KINDS[b.kind]; morph({ shape: b.shape, D: b.D, mat: MAT[b.mat], hard: k.hard, loose: k.loose, strike: k.strike }, 900); marks(); if (b.text !== text) engrave(b.text); } });

  let rs = 0; const relayout = () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { room.layout(); app.listeners.forEach((f) => f('layout')); }); };
  const ro = new ResizeObserver(relayout); ro.observe($('#room')); ro.observe($('#stage'));
  const io = new IntersectionObserver((es) => { for (const e of es) room.visible = e.isIntersecting; }, { rootMargin: '60px' }); io.observe($('#room'));
  room.layout(); (document.fonts ? Promise.all([document.fonts.load('40px "Uncial Antiqua"'), document.fonts.load('600 16px Texturina')]) : Promise.resolve()).then(() => { inscribe(); room.redraw(); }).catch(() => inscribe());

  const extras = []; app.each = (f) => extras.push(f); let last = performance.now();
  let quiet = 0; const sounding = () => app.anyLevel() || tower && tower.ringing || field && field.tolling;
  document.addEventListener('visibilitychange', () => {
    const phone = app.sound.iphone;
    if (document.hidden) { if (phone || !(tower && tower.ringing)) app.sound.suspend(); } // a tab can ring on behind the others, but not a phone in a pocket
    else if (app.sound.ctx && touched && (!phone || sounding())) app.sound.start(); // you may have put other music on meanwhile
  });
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  setInterval(() => { // let the sound card rest when nothing is sounding; keep the claim about speed honest
    if (app.sound.running && !sounding()) { if (++quiet > 20) app.sound.suspend(); } else quiet = 0;
    if (cost.length > 12) { cost.sort((a, b) => a - b); const m = Math.max(1, Math.round(cost[cost.length >> 1])); cost.length = 0; $('#ms').textContent = words[m] || m; } }, 2000);
  function loop(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; animate(now); room.frame(now, dt); for (const f of extras) f(now, dt); putHash(); requestAnimationFrame(loop); }
  /* downstairs */
  tower = root.Tower && root.Tower(app); app.tower = tower;
  if (tower) { app.listeners.push(tower.changed); app.each(tower.frame); ro.observe($('#t-stage')); new IntersectionObserver((es) => { for (const e of es) tower.visible = e.isIntersecting; }, { rootMargin: '0px 0px -12% 0px' }).observe($('#tower')); tower.layout(); }
  const field = root.Field && root.Field(app); app.field = field; app.blow = (v) => field && field.blow(v);
  if (field) { app.each(field.frame); app.listeners.push((t) => { if (t === 'layout') field.layout(); }); ro.observe($('#f-scene')); new IntersectionObserver((es) => { for (const e of es) field.visible = e.isIntersecting; }, { rootMargin: '0px 0px -30% 0px' }).observe($('#f-scene')); field.layout(); }
  /* where you are listening from: whichever floor fills most of the window, even when the window is somebody else's */
  const floors = ['#room', '#tower', '#field'].map($), share = new Map(); app.where = 0;
  const eyes = new IntersectionObserver((es) => { for (const e of es) share.set(e.target, e.intersectionRect.height); let a = 0, b = 0; floors.forEach((el, i) => { const h = share.get(el) || 0; a += h; b += h * i; }); if (!a) return; const q = b / a, k = Math.floor(q), p = k + clamp((q - k - .25) * 2, 0, 1); if (Math.abs(p - app.where) > .004) { app.where = p; app.sound.setPlace(p); } }, { threshold: Array.from({ length: 41 }, (_, i) => i / 40) }); floors.forEach((el) => eyes.observe(el));
  requestAnimationFrame(loop);
  const hot = root.claude && root.claude.hot; if (hot && hot.snapshot) { hot.snapshot(() => ({ bell: encode(), text })); hot.ready && hot.ready((d) => { if (d && d.bell && !o) { const b = decode(d.bell); if (b) { wear(b); settle(); marks(); } } if (d && d.text != null) engrave(d.text); }); }
  root.app = app;
})(window);
