/* ───────────────────────── sound ─────────────────────────
   Silent until the Sound button is pressed, and no recordings: every noise is made here.
   Where there is air the ride has a sea, a wind and a small dance band. Where there is none, all that is left is
   what comes up through the bicycle: ticks, thumps, and the same tune, slowly, as if hummed to oneself. */
const Sound = (() => {
  const S = { on: false, ctx: null }; let C, G, noise, tap, beat = 0, next = 0, ticks = 0, boards = 0, gullAt = 1.5, band = 0, turn = 0, asked = -1e9, lost = false;
  const now = () => S.clock ? S.clock() : C.currentTime, running = () => S.clock || C.state === 'running', hz = n => 440 * pow(2, (n - 69) / 12);
  const midi = s => 12 * (+s.slice(-1) + 1) + 'C D EF G A B'.indexOf(s[0]) + (s[1] === '#' ? 1 : 0);
  /* the tune: a waltz in A minor. note:beats, one bar between strokes */
  const BARS = `E5:1.5 F5:.5 E5:1|C5:2 A4:1|F5:1.5 G5:.5 F5:1|D5:2 A4:1|G#4:1 B4:1 D5:1|F5:2 E5:1|C5:1 B4:1 C5:1|A4:2 -:1
    |E5:1.5 F5:.5 E5:1|A5:2 G5:1|F5:1.5 E5:.5 F5:1|D5:3|E5:1 C5:1 A4:1|B4:1 C5:1 G#4:1|A4:3|A4:1 B4:1 D5:1
    |G5:1.5 A5:.5 G5:1|E5:2 C5:1|F5:1.5 G5:.5 F5:1|D5:2 B4:1|A5:1 G5:1 F5:1|E5:2 G5:1|F#5:1 D#5:1 B4:1|E5:3
    |E5:1.5 F5:.5 E5:1|A5:2 G5:1|F5:1.5 E5:.5 F5:1|D5:3|E5:1 C5:1 A4:1|B4:1 C5:1 G#4:1|A4:3|-:3`.split('|').map(b => { let t = 0; return b.trim().split(/\s+/).map(n => { const [p, l] = n.split(':'), o = { t, l: +l, n: p === '-' ? 0 : midi(p) }; t += +l; return o; }); });
  const CHORDS = 'Am Am Dm Dm E7 E7 Am Am Am A7 Dm Dm Am E7 Am G7 C C G7 G7 F C B7 E7 Am A7 Dm Dm Am E7 Am E7'.split(' ');
  const HAND = { Am: 'A2 E2 A3 C4 E4', Dm: 'D3 A2 A3 D4 F4', E7: 'E2 B2 G#3 D4 E4', A7: 'A2 E2 G3 C#4 E4', G7: 'G2 D3 F3 B3 D4', C: 'C3 G2 G3 C4 E4', F: 'F2 C3 A3 C4 F4', B7: 'B2 F#2 A3 D#4 F#4' }; for (const k in HAND) HAND[k] = HAND[k].split(' ').map(midi);

  /* ── the desk ── */
  function open(ctx) {
    C = S.ctx = ctx; const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; }, filter = (type, f, q, to) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    const press = C.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 5; press.connect(C.destination); G = { gain, filter }; G.main = gain(0, press);
    /* a hall with four seconds of tail, for the places that are larger than halls */
    const hall = C.createConvolver(), n = C.sampleRate * 4, ir = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const k = i / n; low += ((Math.random() * 2 - 1) - low) * mix(.7, .12, sqrt(k)); d[i] = low * pow(1 - k, 2.6) * (i < 400 ? i / 400 : 1); } } hall.buffer = ir; hall.connect(gain(.55, G.main)); G.hall = hall;
    G.band = gain(0, G.main); G.bandHall = gain(.10, hall); G.band.connect(G.bandHall); G.toy = gain(0, G.main); G.toy.connect(gain(.9, hall));
    /* noises off: in a vacuum they arrive through the frame, with the top taken away */
    G.frame = filter('lowpass', 16000, .3, G.main); G.fx = gain(1, G.frame); G.air = gain(1, G.main); G.air.connect(gain(.18, hall));
    noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } tap = C.createBuffer(1, 260, C.sampleRate); { const d = tap.getChannelData(0); for (let i = 0; i < 260; i++) d[i] = (Math.random() * 2 - 1) * pow(1 - i / 260, 3); }
    const bed = (type, f, q) => { const g = gain(0, G.main), b = filter(type, f, q, g), s = C.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(b); s.start(0, Math.random()); return { g: g.gain, f: b.frequency }; }; G.sea = bed('lowpass', 500, .4); G.hiss = bed('bandpass', 2600, .5); G.wind = bed('bandpass', 420, 1.1); G.tyre = bed('lowpass', 190, .7); G.chain = bed('bandpass', 3400, 2.2);
    G.reed = C.createPeriodicWave(new Float32Array(14), new Float32Array([0, 1, .55, .42, .30, .24, .15, .12, .09, .07, .05, .04, .03, .02])); next = now() + .12;
  }
  const slide = (p, v, tc = .12) => p.setTargetAtTime(v, now(), tc);
  /* every gain starts at 0, not at its default 1: a source may start one sample before its envelope does */
  /* one oscillator with a shape: [[seconds, level], …], and optionally a glide in pitch */
  function tone(to, f, t, env, { type = 'sine', wave, detune = 0, glide } = {}) {
    const o = C.createOscillator(), g = C.createGain(); if (wave) o.setPeriodicWave(wave); else o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; if (glide) for (const [s, v] of glide) o.frequency.exponentialRampToValueAtTime(v, t + s);
    g.gain.value = 0; g.gain.setValueAtTime(0, t); for (const [s, v] of env) v > .0005 ? g.gain.linearRampToValueAtTime(v, t + s) : g.gain.exponentialRampToValueAtTime(.0004, t + s); o.connect(g); g.connect(to); o.start(t); o.stop(t + env[env.length - 1][0] + .02);
  }
  function burst(to, t, len, type, f0, f1, q, v) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .25); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + len + .02); }
  function click(to, t, f, q, v) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = tap; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b); b.connect(g); g.connect(to); s.start(t); }

  /* ── the players ── */
  const reeds = (n, t, len, v) => { for (const d of [-11, 1, 12]) tone(G.band, hz(n), t, [[.035, v], [max(len - .05, .05), v * .8], [len + .05, 0]], { wave: G.reed, detune: d }); };
  const pluck = (n, t, v) => { tone(G.band, hz(n), t, [[.008, v], [.10, v * .55], [.42, 0]], { type: 'triangle' }); tone(G.band, hz(n) * 2, t, [[.005, v * .22], [.12, 0]]); };
  const chime = (to, n, t, v, len = 2.4) => { tone(to, hz(n), t, [[.004, v], [.25, v * .42], [len, 0]]); tone(to, hz(n) * 4.02, t, [[.002, v * .22], [.30, 0]]); tone(to, hz(n) * 2, t, [[.003, v * .16], [len * .5, 0]]); };
  function playBeat(b, t, spb) {
    const i = floor(b / 3) % BARS.length, q = b % 3, H = HAND[CHORDS[i]];
    for (const o of BARS[i]) if (o.n && o.t >= q && o.t < q + 1) { const at = t + (o.t - q) * spb; reeds(o.n, at, o.l * spb * .94, .052); if (i > 15 && i < 24) reeds(o.n - 12, at, o.l * spb * .9, .020); chime(G.toy, o.n + 12, at, .060); }
    if (q === 0) { pluck(H[i & 1], t, .30); if (!(i & 1)) for (const [n, v] of [[H[0], .050], [H[3], .022], [H[4], .018]]) tone(G.toy, hz(n), t, [[spb * 2, v], [spb * 4, v], [spb * 7.5, 0]], { type: 'triangle' }); } else for (const n of H.slice(2)) reeds(n, t, spb * .42, .015);
  }
  function gull(t) { const p = C.createStereoPanner ? C.createStereoPanner() : null, g = C.createGain(); g.gain.value = .5; if (p) { p.pan.value = Math.random() * 1.6 - .8; g.connect(p); p.connect(G.air); } else g.connect(G.air); const f = G.filter('bandpass', 1900, 2.4, g), n = 3 + floor(Math.random() * 4), up = .9 + Math.random() * .3; let at = t; for (let i = 0; i < n; i++) { const l = mix(.34, .16, i / n) * (i ? 1 : 1.5), v = .085 * mix(1, .5, i / n); tone(f, 820 * up, at, [[.03, v], [l * .6, v * .8], [l, 0]], { type: 'sawtooth', glide: [[l * .3, 1480 * up], [l, 900 * up]] }); at += l + .05 + .05 * Math.random(); } }

  /* ── things that happen ── */
  const NOTES = [69, 71, 73, 76, 78, 81, 83, 85, 88, 90, 93];
  listeners.push((what, x) => {
    if (!S.on || !C || !(running() || performance.now() - asked < 400)) return; const t = now() + .005, air = WORLDS[App.leg].air;
    if (what === 'bell') { if (x > .1) for (let i = 0; i < 9; i++) { const at = t + i * .046 + (i > 4 ? .10 : 0), v = .085 * x * (i % 5 ? .6 : 1); for (const [f, a, l] of [[2140, 1, .5], [2162, .8, .5], [4390, .5, .28], [6870, .3, .14]]) tone(G.air, f, at, [[.002, v * a], [l, 0]]); } else { click(G.fx, t, 700, 2, 1.1); click(G.fx, t + .07, 640, 2, .7); } }
    else if (what === 'catch') { tone(G.fx, 330, t, [[.02, .34], [.10, .20], [.20, 0]], { glide: [[.06, 170], [.12, 420], [.20, 120]] }); burst(G.fx, t, .12, 'lowpass', 900, 200, 1, .25); if (air < .2) chime(G.toy, 81 + 2 * (x % 3), t + .05, .05); }
    else if (what === 'land') { tone(G.fx, 105, t, [[.006, min(.5, x * .3)], [.18, 0]], { glide: [[.15, 46]] }); click(G.fx, t, 1500, 1.2, min(1, x * .5)); }
    else if (what === 'hop') burst(G.fx, t, .22, 'bandpass', 400, 1300, 1.2, .16);
    else if (what === 'arrive') { burst(G.main, t, .34, 'bandpass', 2600, 5200, .8, .10); burst(G.main, t + .12, .20, 'highpass', 3000, 6000, .5, .05); }
    else if (what === 'clack') { click(G.main, t, 1900, 3, 1.6); click(G.main, t + .012, 820, 5, 1.8); tone(G.main, 610, t, [[.002, .05], [.16, 0]]); }
    else if (what === 'answer') { chime(G.main, 81, t, .10, 3); G.toy.gain.cancelScheduledValues(t); }
    else if (what === 'launch') { tone(G.main, 300, t, [[.008, .14], [.07, 0]], { glide: [[.06, 760]] }); chime(G.main, NOTES[10 - x], t + .02, .085, 2.2); }
  });

  /* ── once a frame ── */
  S.tick = dt => {
    if (!S.on || !C || dt <= 0 || !running()) return; const t = now(), W = WORLDS[App.leg], end = App.leg === LAST, sea = App.page || App.leg ? 0 : 1, done = App.fin > FIN.first + 11 * FIN.gap + FIN.fly - .1, page = App.page, v = App.v, coast = App.A.s.drive ? 1 - clamp(App.A.s.drive[0]) : 0;
    const air = page ? .5 : W.air, was = band; band = App.fin >= 0 ? (done ? 1 : 0) : end ? 0 : 1; if (band && !was) { beat = 0; next = max(next, t + .06); }
    const full = done ? 1 : page ? .7 : smooth(.12, .85, W.air), play = band && !App.paused ? 1 : 0;
    if (!(turn = (turn + 1) % 3)) {                       // the faders move twenty times a second, which is plenty
      slide(G.band.gain, play * full, .5); slide(G.toy.gain, play * (1 - full * .75), .6); slide(G.frame.frequency, end ? 15000 : mix(380, 15000, pow(air, .6)), .2);
      const swell = .5 + .5 * sin(App.time * .62) * sin(App.time * .23 + 1); slide(G.sea.g, sea * (.10 + .10 * swell), .5); slide(G.sea.f, 320 + 420 * swell, .5); slide(G.hiss.g, sea * .016 * swell * swell, .4); slide(G.wind.g, (end || page ? 0 : (W.wind || 0) * .10 * (.6 + .4 * noise1(App.time * .7)) * (1 + App.push)), .3); slide(G.wind.f, 330 + 190 * noise1(App.time * .4) + 160 * App.push, .4);
      const roll = clamp(v / CRUISE, 0, 2) * (page ? .15 : App.B.air ? .05 : 1); slide(G.tyre.g, roll * (W.air ? .10 : .055), .08); slide(G.chain.g, roll * (1 - coast) * .010 * W.air * (.6 + .4 * sin(App.A.crank * 2)), .04);
    }
    /* the freewheel only ticks when nobody is pedalling; the planks of the pier always do */
    const each = (k, rate, fn) => { let c = k + rate * dt; while (c >= 1) { c -= 1; fn(t + dt * (1 - c / max(rate * dt, 1e-6)) + .01); } return c; };
    if (!page) { ticks = each(ticks, coast > .5 && v > .3 ? v / BIKE.R / TAU * 18 : 0, at => click(G.fx, at, 3300, 6, W.air ? .20 : .5)); boards = each(boards, App.leg === 0 && !App.B.air ? v / .158 : 0, at => click(G.fx, at, 260, 1.4, .30)); }
    if (sea && t > gullAt) { gull(t + .05); gullAt = t + 3 + 5 * Math.random(); }
    if (next < t - .3) next = t + .05; while (band && next < t + .16) { const spb = 60 / mix(76, 170, full); playBeat(beat, next, spb); beat = (beat + 1) % (BARS.length * 3); next += spb; } if (!band) next = max(next, t + .05);
  };

  /* ── the loudspeaker ──
     An iPhone in silent mode mutes the sounds a page makes by itself, but not the media it plays, so the ride asks to count as media.
     Inside another site's frame the phone ignores that, and a player looping silence does the same job. Media also stops the music of
     other apps and plays on behind a locked screen, so the phone gets its speaker back whenever the ride goes quiet. */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let quiet;       // an iPad calls itself a Mac
  /* a second of nothing, as a WAV file: a header of eleven numbers, then n samples of 8 bits, at the desk's own rate */
  const silence = n => new Blob([Uint32Array.of(0x46464952, n + 36, 0x45564157, 0x20746d66, 16, 0x10001, n, n, 0x80001, 0x61746164, n), new Uint8Array(n).fill(128)], { type: 'audio/wav' });
  function claim(on) {
    if (!IOS) return; const phone = navigator.audioSession, type = on ? 'playback' : 'auto'; try { if (phone && phone.type !== type) phone.type = type; } catch { }
    if (!on) { if (quiet) { quiet.pause(); quiet.muted = true; } return; }       // paused is not enough: the phone lets go only of a player that is muted too
    if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: document.title });       // what Control Centre calls it
    if (!C || (phone && phone.type === type)) return; if (!quiet) { quiet = new Audio(URL.createObjectURL(silence(C.sampleRate))); quiet.loop = quiet.disableRemotePlayback = true; }
    quiet.muted = false; if (quiet.paused) quiet.play().catch(() => { });
  }
  const going = () => S.on && !App.paused && !document.hidden;
  const settle = () => {
    if (!C || S.clock) return;
    if (going()) { claim(true); asked = performance.now(); C.resume(); next = max(next, C.currentTime + .08); slide(G.main.gain, 1.25, .15); }
    else if (S.on || document.hidden) { C.suspend(); claim(false); }
    else { slide(G.main.gain, 0, .05); setTimeout(() => { if (!S.on) { C.suspend(); claim(false); } }, 300); }
  };
  /* A call, another app or a pulled plug can stop the sound without asking. The next tap or key brings it back, and so does the Sound button. */
  const wake = e => { if (C && !S.clock && going() && C.state !== 'running' && !e.target.closest?.('#sound')) settle(); }; addEventListener('pointerup', wake, true); addEventListener('keydown', wake, true);
  S.toggle = () => {
    if (lost && going()) { lost = false; settle(); return true; }
    S.on = !S.on; if (S.on && !C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) { S.on = false; return false; } claim(true); open(new A({ latencyHint: 'interactive' })); C.onstatechange = () => { lost = C.state !== 'running' && going(); }; } settle(); return S.on;
  };
  /* for rendering a film: same desk, no loudspeaker */
  S.record = (ctx, clock) => { S.clock = clock; S.on = true; open(ctx); G.main.gain.value = 1.25; };
  listeners.push(what => { if (what === 'pause') settle(); }); document.addEventListener('visibilitychange', settle);
  return S;
})();
