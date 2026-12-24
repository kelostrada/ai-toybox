/* ═══ 7. Sound ════════════════════════════════════════════════════════════════
   The warp is 127 strings under tension, so the loom is also a harp. Every
   shaft has a note. Small letters all share their top three bits, which leaves
   five that change: those five get a pentatonic scale, so any word is in tune.
   The two bits every small letter has in common are the root and the fifth.   */

const POCKET = /iP(hone|ad|od)/.test(navigator.userAgent) || (/^Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1); // an iPad calls itself a Mac

function silence(rate) { // one second of it, as a WAV file
  const b = new Uint8Array(44 + rate).fill(128), v = new DataView(b.buffer), word = (at, s) => { for (let i = 0; i < 4; i++) b[at + i] = s.charCodeAt(i); };
  word(0, 'RIFF'); v.setUint32(4, 36 + rate, true); word(8, 'WAVE');
  word(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  word(36, 'data'); v.setUint32(40, rate, true);
  return new Blob([b], { type: 'audio/wav' });
}

class Sound {
  constructor() { this.on = true; this.ctx = null; this.notes = [71, 69, 66, 64, 62, 57, 50, 45]; this.last = 0; this.seed = 1843; }
  dice() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; } // the night has its own, so muting it never changes what the moths do
  wake() {
    if (!this.on) return; const heard = this.ask('playback');
    if (!this.ctx) { try { this.build(); } catch { this.on = false; return; } }
    if (this.ctx.state !== 'running') this.ctx.resume()?.catch(() => { }); // suspended, or interrupted by a phone call
    if (POCKET && !heard) this.loop();
  }
  mute(m) {
    this.on = !m; clearTimeout(this.nap); if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .03);
    if (!m) return this.wake(); this.rest(); this.nap = setTimeout(() => this.ctx?.suspend(), 3000); // when the last string has died away
  }
  rest() { this.ask('auto'); this.quiet?.pause(); } // other apps may have the phone's speaker back
  /* In silent mode an iPhone mutes the sounds a page makes by itself, but not the
     media it plays, so the page asks to count as media. Inside another site's frame
     the phone ignores that; there, a player looping silence does the same job.   */
  ask(type) { const phone = navigator.audioSession; try { if (phone && phone.type !== type) phone.type = type; } catch { } return phone?.type === type; }
  loop() {
    if (!this.quiet) { this.quiet = new Audio(URL.createObjectURL(silence(this.ctx.sampleRate))); this.quiet.loop = this.quiet.disableRemotePlayback = true; }
    if (this.quiet.paused) this.quiet.play().catch(() => { });
  }
  build() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const squash = c.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 4; squash.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = .85; this.master.connect(squash);
    // a small wooden room
    const n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 - .42 * t; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * Math.pow(1 - t, 3.2) * (i < 300 ? i / 300 : 1); } }
    const room = c.createConvolver(); room.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = .55; this.wet.connect(room); room.connect(this.master);
    this.tune(this.notes);
    this.clacks = [0, 1, 2, 3].map(k => this.wood(k));
    const hiss = c.createBuffer(1, c.sampleRate, c.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1; this.hiss = hiss;
    // two crickets somewhere out in the dark: four short pulses to a chirp
    this.chirps = [4380, 4920].map(f => { const sr = c.sampleRate, b = c.createBuffer(1, sr * .19 | 0, sr), d = b.getChannelData(0), len = sr * .026 | 0; for (let p = 0; p < 4; p++) for (let i = 0, at = p * .043 * sr | 0; i < len; i++) d[at + i] = Math.sin(6.2832 * f * (1 - i / len * .012) * i / sr) * Math.sin(Math.PI * i / len) ** 1.5 * (.45 + .18 * p); return b; }); this.wait = [.6, 1.7];
  }
  tune(notes) { this.notes = notes; if (this.ctx) this.strings = notes.map(m => this.string(440 * 2 ** ((m - 69) / 12))); }
  string(f) { // Karplus–Strong: a burst of noise going round a loop the length of one wave
    const c = this.ctx, sr = c.sampleRate, D = sr / f, L = Math.floor(D - .8), dl = D - .5 - L, ap = (1 - dl) / (1 + dl);
    const secs = 2.6, n = sr * secs | 0, buf = c.createBuffer(1, n, sr), out = buf.getChannelData(0), line = new Float32Array(L);
    let a = 0, b = 0; const soft = clamp(f / 1500, .10, .42);
    for (let i = 0; i < L; i++) { a += ((Math.random() * 2 - 1) - a) * soft; b += (a - b) * .7; line[i] = b; }
    const at = L * .19 | 0, ex = line.map((v, i) => v - .8 * line[(i + at) % L]); let pk = 0; for (const v of ex) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < L; i++) line[i] = ex[i] / pk;
    const rho = Math.pow(10, -3 * D / (sr * clamp(420 / f + .7, 1.1, 3.2))); let p = 0, prev = 0, x1 = 0, y1 = 0;
    for (let i = 0; i < n; i++) {
      const v = line[p], lp = (v + prev) * .5 * rho; prev = v;
      const y = ap * lp + x1 - ap * y1; x1 = lp; y1 = y; line[p] = y; p = (p + 1) % L;
      out[i] = v * Math.min(1, i / 40) * Math.min(1, (n - i) / 4000);
    }
    return buf;
  }
  wood(k) {
    const c = this.ctx, sr = c.sampleRate, n = sr * .16 | 0, b = c.createBuffer(1, n, sr), d = b.getChannelData(0), s = 1 + k * .045;
    const modes = [[196, .5, .030], [342, .8, .026], [611, .55, .018], [988, .32, .012], [1630, .18, .007]];
    for (let i = 0; i < n; i++) { const t = i / sr; let v = (Math.random() * 2 - 1) * Math.exp(-t / .0022) * .7; for (const [f, g, q] of modes) v += g * Math.sin(6.2832 * f * s * t + k) * Math.exp(-t / q); d[i] = v * .45; }
    return b;
  }
  play(buf, { gain = 1, rate = 1, pan = 0, when = 0, wet = 0, filter } = {}) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + when;
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = gain; p.pan.value = clamp(pan, -1, 1);
    let tail = s; if (filter) { const f = c.createBiquadFilter(); f.type = filter[0]; f.frequency.value = filter[1]; f.Q.value = filter[2] || .7; s.connect(f); tail = f; }
    tail.connect(g); g.connect(p); p.connect(this.master); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.wet); }
    s.start(t); return { s, g, p, t };
  }
  get ready() { return this.on && this.ctx && this.ctx.state === 'running'; }
  /* One row of cloth as a strum. `before` is the row played last: a shaft that
     simply stays up keeps ringing instead of being struck again.              */
  strum(byte, { gain = 1, before = 0, down = false, pan = 0, all = false, when = 0 } = {}) {
    if (!this.ready) return; const now = this.ctx.currentTime; if (!when && now - this.last < .024) return; this.last = now;
    let bits = [0, 1, 2, 3, 4].filter(s => byte >> s & 1);
    const fresh = bits.filter(s => !(before >> s & 1)); if (!all && fresh.length) bits = fresh;
    for (const s of [5, 6, 7]) if ((byte >> s & 1) && !(before >> s & 1)) bits.push(s);
    bits.sort((a, b) => down ? a - b : b - a);
    bits.forEach((s, i) => this.play(this.strings[s], { gain: gain * (s > 4 ? .34 : .30) / Math.sqrt(Math.max(1, bits.length * .6)), rate: 1 + (Math.random() - .5) * .0025, when: when + i * .011, pan: pan + (s - 3.5) * -.08, wet: .5 }));
  }
  clack(gain = 1) { if (this.ready && this.ctx.currentTime - (this.lastClack || 0) > .03 && (this.lastClack = this.ctx.currentTime)) this.play(this.clacks[Math.random() * 4 | 0], { gain: .30 * gain, rate: .94 + Math.random() * .12, wet: .22 }); }
  thud(gain = 1) { if (this.ready) this.play(this.clacks[3], { gain: .12 * gain, rate: .5 + Math.random() * .05, wet: .1, filter: ['lowpass', 420] }); }
  shuttle(dir, dur) {
    if (!this.ready) return; const c = this.ctx, v = this.play(this.hiss, { gain: 0, rate: .7, pan: -dir * .6, filter: ['bandpass', 1500, 1.1] });
    v.g.gain.linearRampToValueAtTime(.030, v.t + dur * .4); v.g.gain.linearRampToValueAtTime(0, v.t + dur); v.p.pan.linearRampToValueAtTime(dir * .6, v.t + dur); v.s.stop(v.t + dur + .02);
  }
  snip() {
    if (!this.ready) return;
    for (const w of [0, .17]) { const v = this.play(this.hiss, { gain: 0, when: w, rate: 1, filter: ['highpass', 3800, .9], wet: .2 }); v.g.gain.linearRampToValueAtTime(.10, v.t + .075); v.g.gain.linearRampToValueAtTime(0, v.t + .09); v.s.stop(v.t + .12); this.play(this.clacks[0], { gain: .16, rate: 3.1, when: w + .085 }); }
  }
  flutter(pan = 0, gain = 1) {
    if (!this.ready) return; const v = this.play(this.hiss, { gain: 0, rate: .6, pan, filter: ['bandpass', 760, .8], wet: .25 });
    for (let i = 0; i < 9; i++) { v.g.gain.linearRampToValueAtTime(.28 * gain * (1 - i / 9), v.t + i * .034 + .008); v.g.gain.linearRampToValueAtTime(.008, v.t + i * .034 + .03); } v.s.stop(v.t + .34);
  }
  nibble(pan = 0) { // very small teeth
    if (!this.ready || this.ctx.currentTime - (this.lastBite || 0) < .05) return; this.lastBite = this.ctx.currentTime;
    for (let i = 0, w = 0; i < 3; i++, w += .045 + this.dice() * .04) { const v = this.play(this.hiss, { gain: 0, when: w, pan, rate: .8 + this.dice() * .5, filter: ['bandpass', 2300 + this.dice() * 1500, 2.2], wet: .12 }); v.g.gain.linearRampToValueAtTime(.15 + this.dice() * .10, v.t + .003); v.g.gain.linearRampToValueAtTime(0, v.t + .016); v.s.stop(v.t + .02); }
  }
  flop(size = 1) { // a scrap lets go
    if (!this.ready) return; const v = this.play(this.hiss, { gain: 0, rate: .5, filter: ['lowpass', 620, .5], wet: .4 }); v.g.gain.linearRampToValueAtTime(.34 * size + .10, v.t + .05); v.g.gain.exponentialRampToValueAtTime(.001, v.t + .42); v.s.stop(v.t + .45);
  }
  crickets(dt, night) {
    if (this.ready) this.wait = this.wait.map((w, k) => { if ((w -= dt) > 0) return w; this.play(this.chirps[k], { gain: [.056, .030][k] * night, pan: [-.7, .8][k], wet: [.5, 1.2][k], rate: 1 + (this.dice() - .5) * .006 }); return this.dice() < .09 ? 1.6 + this.dice() * 2.5 : [.46, .39][k] + this.dice() * .03; });
  }
  mended() { if (this.ready) for (let k = 0; k < 8; k++) this.play(this.strings[7 - k], { gain: .24, when: .04 + k * .075, pan: (k - 3.5) * .1, wet: .8 }); }
}
