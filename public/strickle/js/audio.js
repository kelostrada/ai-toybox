/* audio.js — the bell as a bank of dying sine waves.
 *
 * Every partial is a pair of oscillators a hair apart, because no real casting
 * is perfectly round and the two halves of each mode disagree slightly: that
 * slow warble is the sound of imperfection. Shape changes glide the pitches of
 * whatever is still ringing. The ring of six plays one rendered strike at six
 * speeds, which is not a shortcut: a bell scaled down by 2/3 *is* the same bell
 * played 3/2 as fast.
 */
(function (root) {
  'use strict';
  const hash = (n, i, k) => { const x = Math.sin(n * 127.1 + i * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };

  // per-partial character: how far the pair is split and where the blow falls between them
  function split(n, i, luck) {
    const w = n < 4 && i < 2 ? 0.00022 : 0.0011;
    const a = hash(n, i, luck) + hash(n, i, luck + 3);
    const psi = Math.pow(Math.cos((0.08 + 0.34 * hash(n, i, luck + 7)) * Math.PI), 2);
    return { d: n === 0 ? 0 : w * a, a: psi, b: 1 - psi };
  }

  function loud(parts) { let s = 0; for (const p of parts) s += p.amp * p.amp; return 1 / Math.sqrt(s || 1); }

  function impulse(ctx, dur, tau, lp0, lp1, echoes, seed) {
    const sr = ctx.sampleRate, n = Math.floor(sr * dur), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let y = 0, z = 0, s = seed + c * 97 + 1;
      for (let i = 0; i < n; i++) {
        s = (s * 16807) % 2147483647; const t = i / sr, k = lp0 * Math.exp(-t / (dur * 0.3)) + lp1;
        const a = 1 - Math.exp(-2 * Math.PI * k / sr); y += a * ((s / 1073741823.5 - 1) * Math.exp(-t / tau) - y); z += a * (y - z); d[i] = z;
      }
      for (const [t, g, w] of echoes) { const o = Math.floor((t + c * w) * sr); let e = 0, s2 = seed * 3 + c + Math.floor(t * 1000); for (let i = 0; i < sr * 0.09 && o + i < n; i++) { s2 = (s2 * 16807) % 2147483647; e += 0.12 * ((s2 / 1073741823.5 - 1) - e); d[o + i] += g * e * Math.exp(-i / (sr * 0.018)); } }
      let m = 0; for (let i = 0; i < n; i++) m += d[i] * d[i]; m = 1 / Math.sqrt(m); for (let i = 0; i < n; i++) d[i] *= m;
    }
    return b;
  }

  /* In silent mode an iPhone mutes the sounds a page makes for itself, but not its media. So the page asks to
   * count as media. Framed by another site it may not ask, and there a player looping silence does the same.
   */
  const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; // an iPad says it is a Mac
  function asMedia() { const s = navigator.audioSession; if (s && s.type !== 'playback') s.type = 'playback'; return !!s && s.type === 'playback'; }

  /* oscillator bank on any (live or offline) context */
  function bank(ctx, out, luck) {
    const V = new Map(); let norm = 1;
    function get(p) {
      const k = p.n + '.' + p.i; let v = V.get(k);
      if (!v) {
        const s = split(p.n, p.i, luck), g = ctx.createGain(); g.gain.value = 0; g.connect(out);
        const mk = (det, a) => { const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.value = p.f * (1 + det); h.gain.value = a; o.connect(h).connect(g); o.start(ctx.currentTime + 0.0001); return o; };
        v = { k, p, s, g, o1: mk(0, s.a), o2: mk(s.d, s.b), L: 0, T: 0, t0: 0, tau: 1, on: true }; V.set(k, v);
      }
      return v;
    }
    const level = (v, t) => (t <= v.t0 ? v.L : v.T + (v.L - v.T) * Math.exp(-(t - v.t0) / v.tau));
    function env(v, t, peak, target, tau, rise) {
      const L = level(v, t), g = v.g.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(L, t);
      if (rise) { g.linearRampToValueAtTime(peak, t + rise); g.setTargetAtTime(target, t + rise, tau); v.L = peak; v.t0 = t + rise; } else { g.setTargetAtTime(target, t, tau); v.L = L; v.t0 = t; }
      v.T = target; v.tau = tau;
    }
    return { V, get, level, env, set norm(x) { norm = x; }, get norm() { return norm; } };
  }

  function Engine() {
    let ctx = null, B = null, bus, master, roomLP, roomHP, dry, wetRoom, wetVale, out, noise, wind, ringBus, place = 0, voice = null, holding = 0, solo = null, lastLoud = 0, hush = null;
    function wake() {
      if (!asMedia() && iphone) {
        if (!hush) { hush = new Audio(URL.createObjectURL(wav(ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)))); hush.loop = hush.disableRemotePlayback = true; }
        if (hush.paused) hush.play().catch(() => {}); // refused until a finger lifts, and so is the sound
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    }
    const E = {
      iphone,
      get ctx() { return ctx; }, get running() { return !!ctx && ctx.state === 'running'; },
      start() {
        if (ctx) { wake(); return; }
        const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
        asMedia(); ctx = new AC({ latencyHint: 'interactive' });
        bus = ctx.createGain(); bus.gain.value = 0.34; ringBus = ctx.createGain(); ringBus.gain.value = 0.30;
        master = ctx.createGain(); master.channelCount = 2; master.channelCountMode = 'explicit'; roomLP = ctx.createBiquadFilter(); roomLP.type = 'lowpass'; roomLP.frequency.value = 15000; roomLP.Q.value = 0.3;
        dry = ctx.createGain(); wetRoom = ctx.createGain(); wetVale = ctx.createGain();
        const cRoom = ctx.createConvolver(), cVale = ctx.createConvolver(); cRoom.normalize = cVale.normalize = false;
        cRoom.buffer = impulse(ctx, 1.7, 0.30, 7000, 900, [], 11);
        cVale.buffer = impulse(ctx, 4.2, 0.95, 2200, 320, [[0.31, 1.5, 0.011], [0.58, 0.95, -0.017], [0.97, 0.7, 0.02], [1.55, 0.42, -0.02]], 29);
        out = ctx.createDynamicsCompressor(); out.threshold.value = -9; out.knee.value = 9; out.ratio.value = 6; out.attack.value = 0.002; out.release.value = 0.25;
        bus.connect(master); ringBus.connect(master); master.connect(roomLP);
        roomLP.connect(dry).connect(out); roomLP.connect(cRoom).connect(wetRoom).connect(out); roomLP.connect(cVale).connect(wetVale).connect(out); out.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate); { const d = noise.getChannelData(0); let s = 5; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } }
        { const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5; const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 0.07; lg.gain.value = 170; l.connect(lg).connect(f.frequency); l.start(); wind = ctx.createGain(); wind.gain.value = 0; n.connect(f).connect(wind).connect(ctx.destination); n.start(); }
        B = bank(ctx, bus, E.luck); if (voice) { const v = voice; voice = null; E.setVoice(v); } E.setPlace(place, true); wake();
      },
      luck: 4,
      /* new physics: glide whatever is sounding to where it now belongs */
      setVoice(v) {
        voice = v; if (!ctx) return; const t = ctx.currentTime, seen = new Set(), N = loud(v.parts); B.norm = N;
        const top = v.parts.slice().sort((a, b) => b.amp - a.amp)[0].amp * 0.004;
        for (const p of v.parts) {
          const k = p.n + '.' + p.i; if ((p.amp < top || p.f > 18000) && !B.V.has(k)) continue; if (p.f > 18000) continue; seen.add(k); const x = B.get(p); x.p = p; // nobody will miss what is above 18 kHz
          x.o1.frequency.setTargetAtTime(p.f, t, 0.028); x.o2.frequency.setTargetAtTime(p.f * (1 + x.s.d), t, 0.028);
          if (holding) hold(x, t); else if (B.level(x, t) > 1e-4) B.env(x, t, 0, 0, 1 / p.alpha);
        }
        for (const x of B.V.values()) if (!seen.has(x.k) && B.level(x, t) > 1e-4) B.env(x, t, 0, 0, 0.05);
      },
      strike(vel, only, amps) {
        if (!ctx || !voice) return; if (ctx.state !== 'running') wake();
        const t = ctx.currentTime + 0.004, src = amps || voice.parts; solo = only || null;
        const N = only ? 1 : loud(src);
        for (const p of src) {
          const k = p.n + '.' + p.i, x = B.V.get(k); if (!x || p.f > 18000) continue; const L = B.level(x, t);
          if (only) { if (k === only) { B.env(x, t, Math.max(L, 0.75 * vel), 0, 1 / p.alpha, 0.012); } else if (L > 1e-4) B.env(x, t, 0, 0, 0.04); continue; }
          const a = p.amp * N * vel * (0.55 + 0.45 / (1 + Math.pow(p.f / 2500 * (1.25 - Math.min(1, vel)), 2))); // a harder blow is a brighter one
          B.env(x, t, Math.sqrt(L * L + a * a), 0, 1 / p.alpha, Math.min(0.003, 0.25 / p.f) + 0.0006);
        }
        if (!only) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = Math.min(5200, voice.prime * 5 + 900); f.Q.value = 0.8; g.gain.setValueAtTime(0.10 * vel, t); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.028); s.connect(f).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + 0.05); }
        lastLoud = vel; E.lastStrike = performance.now();
      },
      /* while you are working the metal it keeps singing, as if rubbed */
      hold(on) {
        holding = on; if (!ctx || !voice) return; const t = ctx.currentTime;
        for (const x of B.V.values()) if (on) hold(x, t); else if (B.level(x, t) > 1e-4) B.env(x, t, 0, 0, 1 / x.p.alpha);
      },
      get holding() { return holding; },
      level(n, i) { if (!ctx || !B) return 0; const x = B.V.get(n + '.' + i); return x ? B.level(x, ctx.currentTime) : 0; },
      silence(t60) { if (!ctx) return; const t = ctx.currentTime; for (const x of B.V.values()) if (B.level(x, t) > 1e-5) B.env(x, t, 0, 0, (t60 || 0.4) / 6.9); },
      /* 0 beside the bell · 1 in the ringing room below · 2 across the valley */
      setPlace(p, now) {
        place = p; if (!ctx) return; const t = ctx.currentTime, k = now ? 0.001 : 0.18, mix = (a, b, c) => (p < 1 ? a + (b - a) * p : b + (c - b) * (p - 1));
        const lg = (a, b, c) => Math.exp(mix(Math.log(a), Math.log(b), Math.log(c)));
        roomLP.frequency.setTargetAtTime(lg(15000, 3400, 1900), t, k); dry.gain.setTargetAtTime(mix(0.92, 0.80, 0.32), t, k);
        wetRoom.gain.setTargetAtTime(mix(0.20, 0.34, 0.0), t, k); wetVale.gain.setTargetAtTime(mix(0.0, 0.01, 0.15), t, k); wind.gain.setTargetAtTime(mix(0, 0, 0.026), t, k * 4);
      },
      setVolume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
      /* one whole strike, rendered off to the side */
      async render(v, secs, sr) {
        const O = root.OfflineAudioContext || root.webkitOfflineAudioContext, rate = sr || (ctx ? ctx.sampleRate : 44100), c = new O(1, Math.floor(secs * rate), rate);
        const g = c.createGain(); g.gain.value = 0.5; g.connect(c.destination); const b = bank(c, g, E.luck), N = loud(v.parts), top = Math.max(...v.parts.map((p) => p.amp)) * 0.004;
        for (const p of v.parts) if (p.amp > top && p.f < 18000) { const x = b.get(p); b.env(x, 0.002, p.amp * N, 0, 1 / p.alpha, Math.min(0.003, 0.25 / p.f) + 0.0006); }
        const fade = secs - 0.4; g.gain.setValueAtTime(0.5, fade); g.gain.linearRampToValueAtTime(0, secs);
        return c.startRendering();
      },
      ringAt(buffer, rate, when, vel, pan) {
        if (!ctx) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = vel; s.connect(g);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(ringBus); } else g.connect(ringBus);
        s.start(when); return { s, g };
      },
      /* metal going into a mould: the note of the filling rises as the space left gets smaller */
      pour(secs) {
        if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + .1, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(170, t); f.frequency.exponentialRampToValueAtTime(900, t + secs); h.type = 'lowpass'; h.frequency.value = 1500;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + .25); g.gain.setValueAtTime(.8, t + secs * .8); g.gain.exponentialRampToValueAtTime(1e-3, t + secs + .5); s.connect(f).connect(h).connect(g).connect(bus); s.start(t); s.stop(t + secs + .6);
      },
      suspend() { if (hush) hush.pause(); if (ctx && ctx.state !== 'suspended') ctx.suspend().catch(() => {}); }, // a phone call leaves it 'interrupted'
    };
    function hold(x, t) { const p = x.p, main = p.n >= 2 && p.i === 0 || p.n < 4 && p.i < 2; const a = holding * Math.min(0.5, Math.pow(p.amp * B.norm, 0.75) * (main ? 0.5 : 0.10) + (main && p.n < 5 ? 0.05 : 0)); B.env(x, t, 0, a, 0.09); }
    return E;
  }

  /* 16-bit mono WAV from an AudioBuffer */
  function wav(buf) {
    const d = buf.getChannelData(0), n = d.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); const g = 30000 / (m || 1);
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, d[i] * g, true);
    return new Blob([b], { type: 'audio/wav' });
  }
  root.Sound = { Engine, wav };
})(window);
