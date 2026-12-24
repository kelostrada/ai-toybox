/* room.js — the bell chamber: one bell, cut open, that you can reshape while it rings. */
(function (root) {
  'use strict';
  const { Chalk: K, Art: A, Profile, FEM, Tuner, Voice, Music } = root;
  const $ = (s) => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const rgb = (c, a) => `rgba(${c.map((v) => v | 0).join()},${a == null ? 1 : a})`;

  const HOLD = 90; // ms a finger must rest before a vertical drag belongs to us and not to the page

  function Room(app) {
    const sec = $('#room'), stage = $('#stage'), lad = $('#strings'), back = $('#back'), front = $('#front'), glc = $('#gl');
    const G = root.BellGL(glc, app.shot ? { keep: true } : null); if (!G) return null;
    const bx = back.getContext('2d'), fx = front.getContext('2d');
    const L = { ready: false }, sleepy = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let dpr = 1, still = null;
    const sw = { th: 0, om: 0, cl: 0, co: 0, side: 0, pull: 0, acc: 0 };           // bell, clapper
    let rope = [], grab = null, hover = null, drag = null, sizing = null, retune = null, open = 1, spin = 0.86, focusText = false, nodal = 0, energy = 0, sel = -1, selShown = -1;
    let S = null, PO = [], PI = [], pivot = 0.88, fit = 1, view = { top: 0.25, span: 2.7 }, spark = [], lastDraw = 0, visible = true, pulled = 0, hint = 1, vt = 0;
    const cat = { ear: 0, look: 0, blink: 0, flick: 0, next: 2 };
    const bats = [0, 1, 2].map((i) => ({ i, fly: 0, t: 0, x: 0, y: 0, f: 0 }));

    /* ---------- layout ---------- */
    function layout() {
      const r = sec.getBoundingClientRect(), q = stage.getBoundingClientRect(), l = lad.getBoundingClientRect();
      dpr = Math.min(app.dprCap, root.devicePixelRatio || 1); K.init(dpr); G.setTooth(K.tooth(), K.SIZE);
      L.W = r.width; L.H = r.height; L.x = q.left - r.left; L.y = q.top - r.top; L.w = q.width; L.h = q.height;
      L.small = L.w < 520; L.under = L.y > 60; L.floor = L.y + L.h; L.ppu = Math.min(L.under ? L.w * (L.small ? 0.71 : 0.80) : (L.w * .545 - 30) / .62, L.under ? (L.h - 98) / 1.56 : L.h * 0.60, 620);
      L.cx = L.x + L.w * (L.small ? 0.46 : 0.455); L.R = L.ppu * 0.62; L.py = L.y + (L.under ? L.R + 10 : L.h * 0.185);
      L.lx = l.left - r.left; L.ly = l.top - r.top; L.lw = l.width; L.lh = l.height;
      for (const c of [back, front]) { c.width = Math.round(L.W * dpr); c.height = Math.round(L.H * dpr); }
      still = null; resetRope(); shapeChanged(); L.ready = true; lastDraw = 0;
    }
    function resetRope() { rope = []; const x = L.cx + L.R, n = 20; const len = ropeLen(); view.ok = false; for (let i = 0; i <= n; i++) rope.push({ x, y: L.py + len * i / n, px: x, py: L.py + len * i / n }); }
    const ropeLen = () => L.floor - L.py - 20 + L.R * sw.th;
    const sallyH = () => clamp(L.ppu * 0.27, 74, 132);
    const sallyAt = () => ropeLen() - sallyH() * 1.5 - (L.small ? 34 : 60); // arc length to the top of the sally

    /* ---------- shape → pixels ---------- */
    function shapeChanged() {
      const c = G.setShape(app.shape); S = c.S; pivot = app.shape.z[0] + 0.072;
      const want = Math.min(1, 0.93 / Math.max(0.5, pivot), 0.56 / Math.max(...S.ro)); fit = app.moving ? mix(fit, want, 0.25) : want;
      const M = G.M, ls = [0]; for (let k = 1; k <= M; k++) ls.push(ls[k - 1] + Math.hypot(S.ro[k] - S.ro[k - 1], S.zo[k] - S.zo[k - 1]));
      const arc = (u) => { let k = 0; while (k < M && S.u[k] < u) k++; return ls[k]; };
      const bh = 0.058, s0 = arc(4.2), rb = S.ro[ls.findIndex((q) => q >= s0 + bh / 2)] || .25; S.band = [s0, s0 + bh, arc(9.15)]; S.letter = Math.max(6.283 * rb / (bh * 32), (app.textW || .6) / .93);
      cam(); const kS = Math.round(app.voice ? app.voice.strike * M : M * 0.9);
      S.rin = S.ri[kS]; S.zs = S.zi[kS]; S.ctop = app.shape.z[0] - app.shape.t[0] - 0.012; S.clen = Math.max(0.12, S.ctop - S.zs) / 0.475; S.ball = 0.062 * S.clen;
      sw.gap = Math.asin(clamp((S.rin - S.ball) / Math.max(0.1, S.ctop - S.zs), 0.12, 0.45)); // capped, or a gong would never be reached
    }
    function cam() {
      const yaw = -0.27 * open - 0.05 * (1 - open);
      G.camera(L.W, L.H, L.ppu * fit, L.cx, L.py, yaw, -0.12, 7.5);
      PO = []; PI = []; for (let k = 0; k <= G.M; k++) { PO.push(G.project(-S.ro[k], S.zo[k] - pivot, 0)); PI.push(G.project(-S.ri[k], S.zi[k] - pivot, 0)); }
    }

    /* ---------- the swing ---------- */
    function pull(power) { app.sound.start(); app.firstTouch(); sw.pull = 0.227 * period(); sw.power = power || 1; hint = Math.min(hint, 0.999); pulled++; }
    const period = () => clamp(1.5 * Math.sqrt(app.D / 0.702), 0.62, 3.3), swing2 = () => Math.pow(2 * Math.PI / period(), 2);
    function physics(dt) {
      const O2 = swing2(), Oc2 = O2 * 1.9, /* a short clapper, so it crosses once each swing */ n = Math.max(1, Math.round(dt / 0.002)), h = dt / n;
      const calm = drag || retune ? 5 : 0, air = Math.min(1, 1.5 / period()); let hit = 0;
      for (let k = 0; k < n; k++) {
        let tq = 0;
        if (grab) { const ys = L.py + sallyAt() + sallyH() * 0.55, e = grab.y - grab.off - ys; if (e > 0) tq = Math.min(1.25, e / 42) * O2 * 0.95; }
        if (sw.pull > 0) { tq += O2 * 0.80 * sw.power; sw.pull -= h; }
        sw.om += (-O2 * Math.sin(sw.th) + tq - (0.34 * air + calm + (grab ? 2.6 : 0)) * sw.om) * h; sw.th += sw.om * h;
        const lim = 1.15; if (Math.abs(sw.th) > lim) { sw.th = Math.sign(sw.th) * lim; sw.om *= -0.2; }
        sw.co += (-Oc2 * Math.sin(sw.cl) - (0.16 * air + calm) * (sw.co - sw.om * 0.15)) * h; sw.cl += sw.co * h;
        const rel = sw.cl - sw.th, g = sw.gap || 0.4;
        if (Math.abs(rel) > g) {
          const s = Math.sign(rel), v = (sw.co - sw.om) * s; sw.cl = sw.th + s * g;
          if (v > 0) { const speed = v * Math.max(0.35, S.ctop - S.zs) * Math.sqrt(app.D / 0.702); if (speed > 0.10) hit = Math.max(hit, speed); sw.co = sw.om - s * v * 0.36; sw.om += s * v * 0.035; sw.side = s; }
        }
      }
      if (hit) blow(clamp(Math.pow(hit / 2.0, 0.9), 0.07, 1.15), sw.side);
      if (Math.abs(sw.th) < 2e-4 && Math.abs(sw.om) < 2e-3 && !grab) { sw.th = sw.om = 0; } if (Math.abs(sw.cl) < 3e-4 && Math.abs(sw.co) < 2e-3) { sw.cl = sw.co = 0; }
    }
    function blow(v, side) {
      app.sound.strike(v); app.blow && app.blow(v); sel = -1; vt = 0;
      const a = G.project(...swing(-side * S.rin, S.zs)); for (let i = 0; i < 9; i++) { const t = Math.random() * 6.28; spark.push({ x: a[0], y: a[1], a: t, r: 6 + Math.random() * 10, l: 8 + Math.random() * 22 * v, t: 0 }); }
      startle(v);
    }
    const swing = (x, z) => { const c = Math.cos(-sw.th), s = Math.sin(-sw.th), y = z - pivot; return [c * x - s * y, s * x + c * y, 0]; };
    function startle(v) { cat.ear = Math.max(cat.ear, clamp(v * 1.4, 0, 1)); cat.look = 1; if (v > 0.55 && !sleepy) for (const b of bats) if (b.fly <= 0) { b.fly = 5.5 + b.i * 1.3 + Math.random() * 2; b.t = -b.i * 0.18; } }

    function ropeStep(dt) {
      const n = rope.length - 1, seg = ropeLen() / n, X = L.cx + L.R; const it = Math.max(1, Math.round(dt / 0.006)), h2 = Math.pow(dt / it, 2);
      const sN = clamp(Math.round((sallyAt() + sallyH() * 0.5) / seg), 1, n - 1);
      const s0 = clamp(Math.floor(sallyAt() / seg), 2, n - 2), s1 = clamp(Math.ceil((sallyAt() + sallyH()) / seg), s0, n - 1);
      for (let q = 0; q < it; q++) {
        for (let i = 1; i <= n; i++) { const p = rope[i], vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 1500 * h2; }
        for (let k = 0; k < 14; k++) {
          rope[0].x = X; rope[0].y = L.py;
          if (grab) { const p = rope[sN]; p.x += (clamp(grab.x, X - 90, X + 90) - p.x) * 0.5; }
          for (let i = 1; i <= n; i++) { const a = rope[i - 1], b = rope[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d * 0.5; if (i > 1) { a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; } else { b.x -= dx * f * 2; b.y -= dy * f * 2; } }
          for (let i = s0; i <= s1; i++) { const a = rope[i - 1], b = rope[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < seg * 1.86) { const f = (seg * 1.86 - d) / d * .5; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; } }
          for (let i = 1; i <= n; i++) if (rope[i].y > L.floor - 3) rope[i].x = clamp(rope[i].x, X - 8, X + 8);
        }
      }
    }

    /* ---------- pointing at the metal ---------- */
    function wallAt(x, y, reach) {
      let best = null, bd = reach || 24;
      for (let k = 6; k <= G.M; k++) {
        const o = PO[k], i = PI[k], dx = o[0] - i[0], dy = o[1] - i[1], l2 = dx * dx + dy * dy, t = ((x - i[0]) * dx + (y - i[1]) * dy) / l2, c = clamp(t, 0, 1), d = Math.hypot(x - i[0] - c * dx, y - i[1] - c * dy);
        if (d < bd) { bd = d; best = { k, t, d, side: t < 0.45 ? 'in' : 'out' }; }
      }
      return best;
    }
    function onBell(x, y) { // which height on the outside is under the pointer?
      const [X, Y] = G.unproject(x, y); const z = Y + pivot; let best = null, bd = 0.03;
      for (let k = 2; k <= G.M; k++) { const d = Math.abs(S.zo[k] - z); if (d < bd && Math.abs(X) <= S.ro[k] + 0.01) { bd = d; best = k; } } return best;
    }
    const local = (e) => { const r = sec.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const calm = () => Math.abs(sw.th) < 0.05 && open > 0.9;

    function down(e) {
      if (e.button) return; const [x, y] = local(e), touch = e.pointerType === 'touch'; app.sound.start(); app.firstTouch();
      const w = calm() && wallAt(x, y, touch ? 34 : 22);
      if (w) {
        if (!touch) { e.preventDefault(); front.setPointerCapture(e.pointerId); }
        drag = { id: e.pointerId, x, y, w, touch, t: performance.now(), shape: Profile.clone(app.shape), u: S.u[w.k], moved: 0 }; const o = PO[w.k], i = PI[w.k], l = Math.hypot(i[0] - o[0], i[1] - o[1]) || 1; drag.n = [(i[0] - o[0]) / l, (i[1] - o[1]) / l]; hover = w; sel = -1;
      } else { const k = onBell(x, y); if (k != null) { drag = { id: e.pointerId, tap: k, x, y }; } }
    }
    function move(e) {
      const [x, y] = local(e);
      if (drag && drag.id === e.pointerId && drag.w) {
        const dx = (x - drag.x) / (L.ppu * fit), dy = -(y - drag.y) / (L.ppu * fit); drag.moved = Math.max(drag.moved, Math.hypot(x - drag.x, y - drag.y));
        if (!drag.live) { if (drag.moved < (drag.touch ? 8 : 3) || drag.touch && performance.now() - drag.t < HOLD && Math.abs(x - drag.x) < Math.abs(y - drag.y)) return; drag.live = true; app.pushUndo(); if (!app.sound.level(3, 0)) app.sound.strike(0.35); app.sound.hold(1); }
        drag.dx = dx / Math.cos(0.27); drag.dy = dy; drag.dirty = true; return;
      }
      if (drag || grab || retune || sizing) return;
      const w = calm() ? wallAt(x, y, 20) : null; if ((w && w.k) !== (hover && hover.k) || (w && w.side) !== (hover && hover.side)) lastDraw = 0;
      hover = w; sec.style.cursor = w ? 'grab' : onBell(x, y) != null ? 'pointer' : '';
    }
    function up(e) {
      if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
      if (d.tap != null || !d.live) { const k = d.tap != null ? d.tap : d.w.k; tap(k, d.x, d.y); } else { app.sound.hold(0); app.settle(); app.sound.strike(0.6); vt = 0; startle(0.3); }
      sec.style.cursor = '';
    }
    function tap(k, x, y, v) { // rap it with a knuckle, just there
      const a = app.strikeAt(k / G.M); if (!a) return; sel = -1; vt = 0; app.sound.strike(v || 0.7, null, a); hint = Math.min(hint, 0.999);
      for (let i = 0; i < 9; i++) spark.push({ x, y, a: i / 9 * 6.28 + Math.random() * 0.4, r: 5 + Math.random() * 6, l: 8 + Math.random() * 14, t: 0 }); startle(0.35);
    }
    function applyDrag() {
      drag.dirty = false; const s = Profile.clone(drag.shape), n = s.r.length, sg = 0.95;
      const push = drag.w.side === 'in' ? (drag.dx * drag.n[0] + -drag.dy * drag.n[1]) : 0;
      for (let i = 2; i < n; i++) {
        const w = Math.exp(-0.5 * Math.pow((i - drag.u) / sg, 2));
        if (drag.w.side === 'in') s.t[i] = clamp(s.t[i] + w * push, Tuner.T_MIN, Tuner.T_MAX);
        else { s.r[i] = clamp(s.r[i] - w * drag.dx, 0.04, 0.72); s.z[i] = clamp(s.z[i] + w * drag.dy, -0.28, 1.45); }
      }
      app.setShape(s);
    }

    /* ---------- strings ---------- */
    const yOf = (f) => L.ly + 18 + (view.top - Math.log2(f / app.ref)) / view.span * (L.lh - 36);
    const fOf = (y) => app.ref * Math.pow(2, view.top - (y - L.ly - 18) / (L.lh - 36) * view.span);
    const els = Tuner.FIVE.map((p, i) => {
      const el = $('#s-' + p.key); let start = null, wait = 0; const pluck = () => { start.live = true; sel = i; app.sound.strike(0.8, p.n + '.' + p.i); vt = 0; };
      el.addEventListener('pointerdown', (e) => {
        if (e.button) return; const y = local(e)[1]; app.sound.start(); app.firstTouch(); start = { y, off: y - yOf(app.five[i].f), moved: 0 };
        if (e.pointerType === 'touch') { wait = setTimeout(() => start && pluck(), HOLD); return; } e.preventDefault(); el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); pluck();
      });
      el.addEventListener('touchmove', (e) => { if (start && start.live && e.cancelable) e.preventDefault(); }, { passive: false });
      el.addEventListener('pointermove', (e) => { if (!start || !start.live) return; const y = local(e)[1]; start.moved = Math.max(start.moved, Math.abs(y - start.y)); if (start.moved > 4) { if (!retune) { app.pushUndo(); app.sound.hold(1); app.sound.strike(0.3); sel = i; retune = { i, base: app.five.map((q) => Math.log(q.f)) }; } retune.y = y - start.off; } });
      const end = () => { clearTimeout(wait); if (!start) return; start = null; if (retune) { retune = null; app.sound.hold(0); app.settle(); app.sound.strike(0.65); vt = 0; } };
      el.addEventListener('pointerup', () => { if (start && !start.live) pluck(); end(); }); el.addEventListener('pointercancel', end);
      el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && !retune && !drag) { sel = i; lastDraw = 0; } }); el.addEventListener('pointerleave', () => { if (!retune && sel === i && !(app.sound.level(p.n, p.i) > 0.01)) { sel = -1; lastDraw = 0; } });
      el.addEventListener('focus', () => { sel = i; }); el.addEventListener('blur', () => { if (sel === i) sel = -1; });
      el.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); app.sound.start(); app.nudge(i, d * (e.shiftKey ? 0.05 : 0.01)); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.sound.start(); app.sound.strike(0.8, p.n + '.' + p.i); vt = 0; } });
      return { el, p, y: 0, note: el.querySelector('b'), hz: el.querySelector('i') };
    });
    function labels() {
      const ys = els.map((e, i) => ({ e, i, y: yOf(app.five[i].f) })).sort((a, b) => a.y - b.y), gap = 27;
      for (let k = 0; k < 6; k++) for (let j = 1; j < ys.length; j++) { const d = ys[j].y - ys[j - 1].y; if (d < gap) { ys[j].y += (gap - d) / 2; ys[j - 1].y -= (gap - d) / 2; } }
      for (const o of ys) { o.e.ly = o.y; o.e.el.style.transform = `translateY(${(o.y - L.ly - 22).toFixed(1)}px)`; }
      els.forEach((e, i) => { const n = Music.note(app.five[i].f), t = `${n.text} ${Music.signed(n.cents)}`; if (e.txt !== t) { e.txt = t; Music.engrave(e.note, n); e.hz.textContent = Music.signed(n.cents); e.el.setAttribute('aria-valuetext', `${n.text} ${n.cents} cents, ${app.five[i].f.toFixed(1)} hertz`); e.el.setAttribute('aria-valuenow', Math.round(app.five[i].f)); } });
    }

    /* ---------- size ---------- */
    const knob = $('#size');
    knob.addEventListener('pointerdown', (e) => { e.preventDefault(); knob.setPointerCapture(e.pointerId); app.sound.start(); app.firstTouch(); sizing = { x: e.clientX, D: app.D }; app.sound.strike(0.35); app.sound.hold(0.8); });
    knob.addEventListener('pointermove', (e) => { if (!sizing) return; if (!sizing.live) { if (Math.abs(e.clientX - sizing.x) < 2) return; sizing.live = true; app.pushUndo(); } app.setSize(sizing.D * Math.exp((e.clientX - sizing.x) / 130)); });
    const sEnd = () => { if (sizing) { sizing = null; app.sound.hold(0); app.settle(); app.sound.strike(0.6); vt = 0; } }; knob.addEventListener('pointerup', sEnd); knob.addEventListener('pointercancel', sEnd);
    knob.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); app.sound.start(); app.pushUndo('size'); app.setSize(app.D * Math.exp(d * 0.05)); app.settle(); app.sound.strike(0.5); vt = 0; } });

    /* ---------- the rope ---------- */
    const grip = $('#grip');
    grip.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); grip.setPointerCapture(e.pointerId); app.sound.start(); app.firstTouch(); const [x, y] = local(e); grab = { x, y, off: y - (L.py + sallyAt() + sallyH() * 0.55), t: performance.now(), m: 0, y0: y }; hint = Math.min(hint, 0.999); sel = -1; });
    grip.addEventListener('pointermove', (e) => { if (grab) { [grab.x, grab.y] = local(e); grab.m = Math.max(grab.m, Math.abs(grab.y - grab.y0)); } });
    const let_go = () => { if (!grab) return; const far = grab.m; grab = null; if (far < 8) return pull(1); pulled++; const a = clamp(.62 + far / 260, .62, 1.02); if (Math.abs(sw.th) < a) sw.om = -Math.sqrt(2 * swing2() * (Math.cos(sw.th) - Math.cos(a))); }; // let go and it heaves back the other way
    grip.addEventListener('pointerup', let_go); grip.addEventListener('pointercancel', () => { grab = null; });
    grip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pull(1); } });
    front.addEventListener('pointerdown', down); front.addEventListener('pointermove', move); front.addEventListener('pointerup', up); front.addEventListener('pointercancel', () => { if (drag && drag.live) { app.sound.hold(0); app.settle(); } drag = hover = null; lastDraw = 0; }); front.addEventListener('pointerleave', () => { if (!drag && hover) { hover = null; lastDraw = 0; } });
    front.addEventListener('touchmove', (e) => { if (drag && drag.w && e.cancelable && (drag.live || performance.now() - drag.t > HOLD)) e.preventDefault(); }, { passive: false });

    /* ---------- drawing ---------- */
    function backdrop() { // timber, floor, rafters: everything that never moves
      const c = document.createElement('canvas'); c.width = back.width; c.height = back.height; const x = c.getContext('2d'); x.scale(dpr, dpr);
      const ink = { color: 'ink' }, sp = L.ppu * 0.80, fl = L.floor, tb = clamp(L.ppu * 0.052, 14, 28);
      // rafters
      A.beam(x, -20, 9, L.W + 20, 9, 18, { ...ink, press: .62, seed: 2, ends: false, fill: .16 });
      // the bell frame: a braced trestle carrying the bearing
      A.beam(x, L.cx, L.py - 4, L.cx - sp, fl, tb, { ...ink, press: .40, seed: 5, w: 1.2 }); A.beam(x, L.cx, L.py - 4, L.cx + sp, fl, tb, { ...ink, press: .40, seed: 8, w: 1.2 });
      const dy = lineY(L.ppu * fit), q1 = [.72, .80, .62].find((q) => Math.abs(L.py + (fl - L.py) * q - dy) > tb + 9) || .62, y1 = L.py + (fl - L.py) * q1, d1 = sp * q1; A.beam(x, L.cx - d1, y1, L.cx + d1, y1, tb * 0.82, { ...ink, press: .34, seed: 11, w: 1.1 });
      // floor: boards on joists, seen in section
      const F = new Path2D(); F.rect(-10, fl, L.W + 20, 24); x.fillStyle = 'rgba(16,34,31,.10)'; x.fill(F); A.beam(x, -20, fl + 12, L.W + 20, fl + 12, 24, { ...ink, press: .82, seed: 21, ends: false, w: 1.8, grain: 1.5 });
      const bs = [...document.querySelectorAll('#shapes button')].map((b) => b.getBoundingClientRect()), ox = sec.getBoundingClientRect().left, row = bs.filter((b) => Math.abs(b.top - bs[0].top) < 9).map((b) => b.left + b.width / 2 - ox), jo = row.length > 1 ? row.map((v, i) => (i ? (v + row[i - 1]) / 2 : v - (row[1] - v) / 2)).concat(row[row.length - 1] + (row[1] - row[0]) / 2) : [L.W * .25, L.W * .75];
      for (const j of jo) { const X = j - 13; const p = new Path2D(); p.rect(X, fl + 25, 26, 26); K.fill(x, 'ink', .10, p); K.hatch(x, p, [X, fl + 25, X + 26, fl + 51], -.78, 4.6, 'ink', 1, .62, (X | 0) + 900); K.line(x, X, fl + 25, X, fl + 51, 'ink', 1.4, .8, X | 0); K.line(x, X + 26, fl + 25, X + 26, fl + 51, 'ink', 1.4, .8, (X | 0) + 1); K.line(x, X, fl + 51, X + 26, fl + 51, 'ink', 1.4, .8, (X | 0) + 2); }
      // trapdoor where the rope goes through
      x.clearRect(L.cx + L.R - 13, fl - 1, 26, 27); x.fillStyle = 'rgba(16,34,31,.72)'; x.fillRect(L.cx + L.R - 13, fl, 26, 24); K.line(x, L.cx + L.R - 13, fl, L.cx + L.R - 13, fl + 24, 'ink', 1.6, .8, 3); K.line(x, L.cx + L.R + 13, fl, L.cx + L.R + 13, fl + 24, 'ink', 1.6, .8, 4);
      still = c;
    }
    function drawBack() {
      if (!still) backdrop(); bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, back.width, back.height); bx.drawImage(still, 0, 0); bx.scale(dpr, dpr);
      A.wheel(bx, L.cx, L.py, L.R, sw.th, 'chalk', .62, L.small ? 1.2 : 1.7); if (L.dimW) bx.clearRect(L.cx - L.dimW / 2 - 8, L.dimY - 13, L.dimW + 16, 26); // figures sit on clear paper
      // shadow on the boards
      const w = L.ppu * fit * 0.5; bx.save(); bx.translate(L.cx - Math.sin(sw.th) * w * 1.2, L.floor + 1); bx.scale(1, .045); bx.beginPath(); bx.arc(0, 0, w * .92, Math.PI, 0); bx.fillStyle = 'rgba(16,34,31,.34)'; bx.fill(); bx.restore();
    }
    function drawBell() {
      cam(); G.begin(dpr); const m = app.matNow, V = vibration();
      G.bell({ pivot, rot: -sw.th, open, spin, pitch: L.small ? 0.021 : 0.0135, ink: K.C.ink, chalk: K.C.chalk, body: m.body, metal: m.metal, red: K.C.red, modes: V, nodal, energy, band: S.band, letter: S.letter, clapper: app.D > 0 ? -sw.cl : null, clapTop: S.ctop, clapLen: S.clen });
    }
    /* what the metal is doing, slowed down a few hundred times and hugely exaggerated */
    let shown = [], shownKey = '';
    function vibration() {
      if (!app.voice) return []; const ps = app.shownParts; if (app.voiceId !== shownKey) { G.setModes(ps); shownKey = app.voiceId; }
      const hum = ps[0] ? ps[0].f : 1; let mx = 0; shown = ps.map((p) => { const l = app.sound.level(p.n, p.i); mx = Math.max(mx, l); return { n: p.n, l, fv: Math.min(7.5, 1.05 * p.f / hum) }; });
      const lift = clamp(mx * 2.4, 0, 1); return shown.map((q) => ({ n: q.n, a: 0.040 * Math.pow(q.l / Math.max(mx, 0.08), 0.7) * Math.pow(lift, 0.6) * Math.cos(6.283 * q.fv * vt) / Math.max(1, Math.pow(q.fv / 2.4, 0.8)) }));
    }

    function drawFront(now) {
      const x = fx; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, L.W, L.H);
      const s = L.ppu * fit, th = sw.th;
      // headstock, turning with the bell
      x.save(); x.translate(L.cx, L.py); x.rotate(th); const hb = s * 0.135, hh = s * 0.105; const hs = new Path2D(); hs.moveTo(-hb, s * 0.074); hs.lineTo(-hb, -hh * .45); hs.quadraticCurveTo(-hb * .9, -hh, 0, -hh); hs.quadraticCurveTo(hb * .9, -hh, hb, -hh * .45); hs.lineTo(hb, s * 0.074); hs.closePath();
      x.fillStyle = rgb([104, 82, 58]); x.fill(hs); K.hatch(x, hs, [-hb, -hh, hb, s * .08], .06, 5, 'ink', 1, .5, 9); x.save(); x.clip(hs); K.stroke(x, 'chalk', 2.2, .5, A.open([[-hb + 5, -s * .06], [-hb + 5, hh * .35], [0, hh - 6, -hb * .8, hh - 5]], 0, 0, 1)); x.restore(); K.stroke(x, 'ink', 1.8, .95, hs);
      for (const d of [-1, 1]) { x.fillStyle = rgb(K.C.ink); x.fillRect(d * hb * .62 - s * .011, -hh * .98, s * .022, hh + s * .074); x.fillRect(d * hb * .62 - s * .022, -hh * 1.12, s * .044, s * .026); }
      x.beginPath(); x.arc(0, 0, s * .036, 0, 7); x.fillStyle = rgb([196, 204, 200]); x.fill(); K.stroke(x, 'ink', 1.6, .95); x.beginPath(); x.arc(0, 0, s * .012, 0, 7); x.fillStyle = rgb(K.C.ink); x.fill(); x.restore();

      if (calm()) wallMarks(x); dimension(x, s); scale(x, s, now);
      // rope: over the wheel, then down
      x.beginPath(); x.arc(L.cx, L.py, L.R, -0.95 + 0 * th, 0); x.strokeStyle = 'rgb(16,34,31)'; x.lineWidth = L.small ? 4.4 : 5.6; x.stroke(); x.strokeStyle = 'rgb(226,214,180)'; x.lineWidth = L.small ? 2.8 : 4; x.stroke();
      x.save(); x.beginPath(); x.rect(0, 0, L.W, L.floor + 22); x.clip(); const c = A.rope(x, rope.map((p) => [p.x, p.y]), L.small ? 3.2 : 4.4, sallyAt(), sallyH(), dpr); x.restore(); if (c) { grip.style.transform = `translate(${(c[0] - 32).toFixed(1)}px,${(c[1] - sallyH() * .62).toFixed(1)}px)`; grip.style.height = (sallyH() * 1.24).toFixed(0) + 'px'; }
      if (hint > 0.02) pullHint(x);
      strings(x, now); roost(x, now);
      for (const p of spark) { const e = 1 - p.t; x.beginPath(); const a = p.r + p.t * 16, b = a + p.l * e; x.moveTo(p.x + Math.cos(p.a) * a, p.y + Math.sin(p.a) * a); x.lineTo(p.x + Math.cos(p.a) * b, p.y + Math.sin(p.a) * b); K.stroke(x, p.t < .5 ? 'chalk' : 'red', 1.8 * e + .4, .95); }
    }
    function pullHint(x) {
      const h = sallyH(), X = rope[0].x - (L.small ? 14 : 30), k = L.small ? 34 : 58; let y = L.small ? L.py + sallyAt() - k - 12 : L.py + sallyAt() + h * 1.05 + 24; if (!L.small && Math.abs(L.dimY - y - k * .56) < 30) y = Math.min(L.floor - 12 - k * .62, L.dimY + 28 - k * .56); x.save(); x.globalAlpha = Math.min(1, hint * 1.4);
      x.beginPath(); x.moveTo(X + 6, y); x.bezierCurveTo(X - 8, y + k * .3, X - 7, y + k * .6, X + 3, y + k); x.moveTo(X + 3, y + k); x.lineTo(X - 9, y + k * .84); x.moveTo(X + 3, y + k); x.lineTo(X + 4, y + k * .74); K.stroke(x, 'ink', 2, .9);
      x.fillStyle = rgb(K.C.ink); x.font = `600 ${L.small ? 16 : 17}px Texturina, serif`; x.textAlign = 'right'; if (L.small) x.fillText('Pull', X + 8, y - 8); else x.fillText('Pull the rope', X - 14, y + k * .62); x.restore();
    }

    function wallMarks(x) { // where you could take hold of it
      const h = drag && drag.w ? drag.w : hover; if (!h) return;
      const k = clamp(h.k, 0, G.M), o = PO[k], i = PI[k], side = h.side, p = side === 'in' ? i : o, q = side === 'in' ? o : i, l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, n = [(p[0] - q[0]) / l, (p[1] - q[1]) / l];
      // the stretch of wall that will move
      x.beginPath(); const P = side === 'in' ? PI : PO; for (let j = Math.max(4, k - 9); j <= Math.min(G.M, k + 9); j++) j === Math.max(4, k - 9) ? x.moveTo(P[j][0], P[j][1]) : x.lineTo(P[j][0], P[j][1]); K.stroke(x, 'red', 3.4, .95);
      const e = 13; x.beginPath(); x.arc(p[0], p[1], 5.2, 0, 7); x.fillStyle = rgb(K.C.chalk); x.fill(); x.strokeStyle = rgb(K.C.ink); x.lineWidth = 1.6; x.stroke();
      const T = Math.hypot(S.ro[k] - S.ri[k], S.zo[k] - S.zi[k]) * app.D * 1000, t = side === 'in' ? `${T < 10 ? T.toFixed(1) : Math.round(T)} mm thick` : `${fmt(2 * S.ro[k] * app.D)} across`;
      x.font = '600 15px Texturina, serif'; const tw = x.measureText(t).width, right = side === 'in', tx = Math.max(L.x + 6, p[0] + n[0] * (e + 9) - (right ? 0 : tw)), ty = clamp(p[1] + n[1] * (e + 9) + 5, 24, L.H - 10); x.fillStyle = 'rgba(134,181,167,.90)'; const rr = new Path2D(); rr.roundRect ? rr.roundRect(tx - 6, ty - 16, tw + 12, 22, 4) : rr.rect(tx - 6, ty - 16, tw + 12, 22); x.fillStyle = rgb(K.C.ink); x.fill(rr); x.fillStyle = rgb(K.C.chalk); x.textAlign = 'left'; x.fillText(t, tx, ty);
    }
    const fmt = (m) => (m < 0.0995 ? `${(m * 1000).toFixed(0)} mm` : m < 1.2 ? `${Math.round(m * 1000)} mm` : `${m.toFixed(2)} m`);

    const lineY = (s) => Math.min(L.floor - 22, L.py + (pivot - Math.min(app.shape.z[11] - .06, S.ctop - S.clen * .63)) * s * 1.012 + 27);
    function dimension(x, s) {
      if (Math.abs(sw.th) > 0.25) { knob.style.opacity = 0; L.dimW = 0; return; } knob.style.opacity = 1; const a = 1 - Math.abs(sw.th) / .25, r = Math.max(...S.ro), y = lineY(s), l = L.cx - r * s, q = L.cx + r * s; L.dimY = y; x.globalAlpha = a; const lip = L.py + (pivot - app.shape.z[11]) * s;
      K.line(x, l, lip + 14, l, y + 8, 'ink', 1, .7, 31); K.line(x, q, lip + 26, q, y + 8, 'ink', 1, .7, 32);
      const t = `${fmt(2 * r * app.D)}`, w = app.kg < 1 ? `${Math.round(app.kg * 1000)} g` : app.kg < 10 ? `${app.kg.toFixed(1)} kg` : app.kg < 9950 ? `${Math.round(app.kg).toLocaleString('en-GB')} kg` : `${(app.kg / 1000).toFixed(1)} tonnes`;
      x.font = `600 ${L.small ? 15 : 17}px Texturina, serif`; const txt = `${t}, ${w}`, tw = x.measureText(txt).width; L.dimW = tw; x.textAlign = 'center'; x.fillStyle = rgb(K.C.ink); x.fillText(txt, L.cx, y + 6);
      K.line(x, l, y, L.cx - tw / 2 - 12, y, 'ink', 1.3, .85, 33); K.line(x, L.cx + tw / 2 + 12, y, q, y, 'ink', 1.3, .85, 34);
      x.beginPath(); x.moveTo(l + 11, y - 4.5); x.lineTo(l, y); x.lineTo(l + 11, y + 4.5); K.stroke(x, 'ink', 1.4, .9);
      x.beginPath(); x.arc(q, y, 8.5, 0, 7); x.fillStyle = rgb(K.C.chalk); x.fill(); x.strokeStyle = rgb(K.C.ink); x.lineWidth = 1.7; x.stroke(); x.beginPath(); x.moveTo(q - 4.6, y); x.lineTo(q + 4.6, y); x.moveTo(q - 4.6, y); x.lineTo(q - 2, y - 2.4); x.moveTo(q - 4.6, y); x.lineTo(q - 2, y + 2.4); x.moveTo(q + 4.6, y); x.lineTo(q + 2, y - 2.4); x.moveTo(q + 4.6, y); x.lineTo(q + 2, y + 2.4); x.lineWidth = 1.4; x.stroke();
      knob.style.transform = `translate(${(q - 22).toFixed(1)}px,${(y - 22).toFixed(1)}px)`; knob.setAttribute('aria-valuetext', txt); knob.setAttribute('aria-valuenow', Math.round(app.D * 1000)); x.globalAlpha = 1;
    }

    const fig = { cur: 'cat', a: 1 };
    function wanted(ppm) { // somebody to compare it with
      const k = L.small ? .56 : 1, c = ppm * .31, m = ppm * .05, h = (n) => (fig.cur === n ? 1.07 : 1);
      if (c * h('cat') < 34) return 'person'; if (c <= 272 * k * h('cat')) return 'cat'; if (m <= 184 * k * h('mouse')) return 'mouse'; return 'bee';
    }
    function scale(x, s, now) {
      const ppm = s / app.D, t = now / 1000, X = Math.max(L.small ? 50 : 96, L.cx - L.ppu * fit * 0.5 - (L.small ? 34 : 92)), y = L.floor + 1; if (fig.a <= .01) return;
      x.globalAlpha = Math.min(1, fig.a);
      if (fig.cur === 'cat') A.cat(x, X - ppm * .31 * .12, y, ppm * .31, { ear: cat.ear, look: cat.look, blink: cat.blink > 0, flick: cat.flick, t });
      else if (fig.cur === 'mouse') A.mouse(x, X, y, ppm * .05, { t, ear: cat.ear });
      else if (fig.cur === 'bee') { const l = ppm * .02, u = bee.up, e = u * u * (3 - 2 * u); A.bee(x, X + Math.sin(t * 1.7) * 34 * e + 6 * e * Math.sin(t * 5.1), y - 2 - e * (70 + 26 * Math.sin(t * 2.3)), l, { fly: e, t, tilt: e * .12 * Math.sin(t * 1.7 + 1.5) }); }
      else { const p = ppm * 1.68, q = Math.min(X, L.cx - L.ppu * fit * .5 - p * .2); A.ringer(x, q, y, p, .50 + .36 * cat.ear, q + p * .05, { coat: 'red', scarf: 'blue', hat: 'blue', pom: 1, hair: [90, 60, 40] }, { face: 1 }); }
      x.globalAlpha = 1;
    }
    const bee = { up: 0, t: 0 };

    function strings(x, now) {
      const a = L.lx + (L.small ? 84 : 92), b = L.lx + L.lw - (L.small ? 84 : 104), five = app.five; labels();
      // where a founder wants them: marks hung from the nominal
      const id = app.ideal, N = five[4].f; id.forEach((q, i) => { const y = yOf(N * q), off = 1200 * Math.log2(five[i].f / (N * q)), ok = Math.abs(off) < 4.5; if (y < L.ly - 6 || y > L.ly + L.lh + 6) return; const X = b + 9; x.beginPath(); x.moveTo(X - 6, y); x.lineTo(X, y - 5.5); x.lineTo(X + 6, y); x.lineTo(X, y + 5.5); x.closePath(); if (ok) { x.fillStyle = rgb(K.C.gold); x.fill(); } x.strokeStyle = rgb(ok ? K.C.ink : K.C.red); x.lineWidth = ok ? 1.6 : 2; x.stroke(); });
      let mx = 0.05; five.forEach((p) => { mx = Math.max(mx, app.sound.level(p.n, p.i)); });
      five.forEach((p, i) => {
        const y = yOf(p.f), l = app.sound.level(p.n, p.i), on = sel === i, amp = clamp(Math.pow(l / mx, .6) * Math.pow(clamp(mx * 2.2, 0, 1), .5), 0, 1) * (L.small ? 6 : 9), ph = Math.cos(6.283 * vt * Math.min(9, 1.05 * p.f / five[0].f)), loops = p.n;
        x.beginPath(); const n = 72; for (let k = 0; k <= n; k++) { const u = k / n, X = a + (b - a) * u, Y = y + Math.sin(u * Math.PI * loops) * amp * ph; k ? x.lineTo(X, Y) : x.moveTo(X, Y); }
        if (amp > 1.2) { x.save(); x.strokeStyle = rgb(K.C.chalk, .16 + .02 * amp); x.lineWidth = 1; for (const g of [-1, 1]) { x.beginPath(); for (let k = 0; k <= n; k++) { const u = k / n, X = a + (b - a) * u, Y = y + Math.sin(u * Math.PI * loops) * amp * g; k ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } x.restore(); x.beginPath(); for (let k = 0; k <= n; k++) { const u = k / n, X = a + (b - a) * u, Y = y + Math.sin(u * Math.PI * loops) * amp * ph; k ? x.lineTo(X, Y) : x.moveTo(X, Y); } }
        K.stroke(x, on ? 'red' : 'chalk', on ? 3 : 2.4, on ? 1 : .9);
        const e = els[i]; if (Math.abs(e.ly - y) > 2) { x.strokeStyle = rgb(K.C.ink, .5); x.lineWidth = 1; x.beginPath(); x.moveTo(a - 12, e.ly); x.lineTo(a - 3, y); x.moveTo(b + 24, y); x.lineTo(b + 30, e.ly); x.stroke(); }
        x.beginPath(); x.arc(a, y, 3.4, 0, 7); x.fillStyle = rgb(K.C.ink); x.fill();
        if (retune && retune.i === i) { const Y = retune.y; x.beginPath(); x.arc((a + b) / 2, Y, 9, 0, 7); x.strokeStyle = rgb(K.C.red); x.lineWidth = 2; x.stroke(); if (Math.abs(Y - y) > 10) { x.setLineDash([3, 5]); x.beginPath(); x.moveTo((a + b) / 2, Y + (y > Y ? 9 : -9)); x.lineTo((a + b) / 2, y); x.stroke(); x.setLineDash([]); } }
      });
    }

    function roost(x, now) {
      const s = L.small ? 34 : 42, home = L.W <= 680 ? [L.W - 72, L.W - 47, L.W - 24] : L.under ? [L.W * .43, L.W * .43 + 23, L.W * .43 + 50] : [L.cx + L.R + 14, L.cx + L.R + 37, L.cx + L.R + 64];
      bats.forEach((b, i) => {
        const hx = home[i], hy = 18;
        if (b.fly > 0 && b.t > 0) {
          const t = b.t, e = clamp(Math.min(t / .9, b.fly / 1.2), 0, 1), k = e * e * (3 - 2 * e), w = L.w * .46, X = L.x + L.w * .5 + Math.sin(t * (1.25 + i * .17) + i * 2.1) * w, Y = L.y + L.h * .20 + Math.sin(t * (2.3 + i * .21) + i) * L.h * .15 + 30; const px = b.x, qx = mix(hx, X, k), qy = mix(hy + 10, Y, k); b.x = qx; b.y = qy;
          A.bat(x, qx, qy, s * 1.35, 0, Math.sin(now / 1000 * (19 + i * 2)) * .9, clamp((qx - px) * .03, -.4, .4));
        } else { b.x = hx; A.bat(x, hx, hy, s, 1, 0, Math.sin(now / 900 + i * 2) * .035); }
      });
    }

    /* ---------- frame ---------- */
    function frame(now, dt) {
      if (!L.ready || !visible) return false;
      if (drag && drag.dirty) applyDrag();
      if (retune && retune.y != null) app.retuneTo(retune.i, Math.log(fOf(retune.y)), retune.base);
      const moving = sw.om || sw.th || sw.cl || sw.co || grab || sw.pull > 0, lv = app.sound.running && app.anyLevel();
      if (moving) physics(Math.min(dt, .05)); ropeStep(Math.min(dt, .033)); if (lv) vt += dt;
      const wantOpen = focusText ? 0 : 1; const o0 = open; open += (wantOpen - open) * (1 - Math.exp(-dt * 6)); if (Math.abs(open - wantOpen) < .002) open = wantOpen; spin += ((focusText ? 1.5708 : 0.86) - spin) * (1 - Math.exp(-dt * 6));
      const wn = sel >= 0 ? 1 : 0; nodal += (wn - nodal) * (1 - Math.exp(-dt * 9)); energy += (wn - energy) * (1 - Math.exp(-dt * 9)); if (sel >= 0 && (selShown !== sel + app.voiceId)) { G.setEnergy(app.energyOf(sel)); selShown = sel + app.voiceId; }
      if (hint < 1 && hint > 0) hint = Math.max(0, hint - dt * 1.2);
      for (const p of spark) p.t += dt * 2.6; spark = spark.filter((p) => p.t < 1);
      cat.ear = Math.max(0, cat.ear - dt * .55); cat.look = Math.max(-1, cat.look - dt * .3); cat.next -= dt; cat.blink -= dt; cat.flick = Math.max(0, cat.flick - dt * 1.4); if (cat.next < 0) { cat.next = 1.6 + Math.random() * 3.6; if (Math.random() < .6) cat.blink = .14; else cat.flick = 1; }
      { const w = wanted(L.ppu * fit / app.D); if (w !== fig.cur) { fig.a -= dt * 7; if (fig.a <= 0) { fig.cur = w; fig.a = 0; } } else fig.a = Math.min(1, fig.a + dt * 7); if (cat.ear > .2) bee.t = 2.6; bee.t -= dt; bee.up = clamp(bee.up + (bee.t > 0 ? dt * 2 : -dt * 1.1), 0, 1); }
      let flying = fig.a < 1 || fig.cur === 'bee' && bee.up > 0; for (const b of bats) if (b.fly > 0) { b.t += dt; b.fly -= dt; flying = true; if (b.fly <= 0) b.t = 0; }
      // fit the five strings to the panel
      const ls = app.five.map((p) => Math.log2(p.f / app.ref)), hi = Math.max(...ls), lo = Math.min(...ls), span = Math.max(2.35, hi - lo + .3), top = (hi + lo) / 2 + span / 2; const kv = retune || drag ? 0 : 1 - Math.exp(-dt * 7); if (!view.ok) { view.top = top; view.span = span; view.ok = true; } const dv = Math.abs(view.top - top) + Math.abs(view.span - span); view.top += (top - view.top) * kv; view.span += (span - view.span) * kv;
      const busy = moving || lv || flying || spark.length || drag || retune || sizing || app.moving || open !== o0 || nodal > .01 && nodal < .99 || (dv > .002 && kv) || hint < 1 && hint > 0;
      if (!busy && now - lastDraw < 90) return false; lastDraw = now;
      drawBack(); drawBell(); drawFront(now); return true;
    }

    return { layout, shapeChanged, frame, G, pull, sw, tap, set visible(v) { visible = v; if (!v) { grab = null; } }, get visible() { return visible; }, set focusText(v) { focusText = v; lastDraw = 0; }, redraw() { lastDraw = 0; }, setText(cv) { G.setText(cv); lastDraw = 0; }, startle, L, get busyHands() { return !!(drag || grab || retune || sizing); }, yOf, fOf, get select() { return sel; }, set select(v) { sel = v; lastDraw = 0; }, wallPoint: (k, side) => (side === 'in' ? PI[k] : PO[k]) };
  }
  root.Room = Room;
})(window);
