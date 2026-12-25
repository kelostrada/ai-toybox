/* Each touch has its own moving air, felt or brass. No audio context before
   the first gesture. A single damped bus keeps a whole handful of taps soft. */
(() => {
  'use strict';
  let ctx,
    bus,
    hiss,
    quiet = false,
    pan = 0;
  function unlock() {
    if (quiet) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bus = ctx.createGain();
        bus.gain.value = 0.49;
        const cushion = ctx.createDynamicsCompressor();
        cushion.threshold.value = -16;
        cushion.ratio.value = 7;
        cushion.knee.value = 9;
        cushion.attack.value = 0.004;
        cushion.release.value = 0.13;
        bus.connect(cushion);
        cushion.connect(ctx.destination);
        hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      /* The stage is also playable without audio. */
    }
  }
  function play(node, src, t, dur, volume) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(gain);
    if (pan && ctx.createStereoPanner) {
      const lr = ctx.createStereoPanner();
      lr.pan.value = pan;
      gain.connect(lr);
      lr.connect(bus);
    } else gain.connect(bus);
    src.start(t);
    src.stop(t + dur + 0.01);
  }
  function pip(hz, to, dur, volume = 0.18, delay = 0, kind = 'sine') {
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator();
    osc.type = kind;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.78);
    play(osc, osc, t, dur, volume);
  }
  function breath(hz, to, dur, volume, delay = 0) {
    const t = ctx.currentTime + delay,
      src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = hiss;
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    src.connect(filter);
    play(filter, src, t, dur, volume);
  }
  function effect(id, j = 0, x = 0.5) {
    if (!hiss || quiet || document.hidden) return;
    const k = 1 + (j % 4) * 0.06;
    pan = (x - 0.5) * 1.12;
    if (id === 0) {
      // Running a thumb along a comb.
      for (let i = 0; i < 6; i++) pip(440 * k + i * 81, 187 * k + i * 66, 0.08, 0.105, i * 0.022, 'triangle');
      pip(183 * k, 61, 0.19, 0.31, 0.16);
      breath(980, 327, 0.11, 0.25, 0.16);
    }
    if (id === 1) {
      pip(250, 820 * k, 0.18);
      pip(480, 1390 * k, 0.2, 0.11, 0.13);
      breath(1400, 240, 0.29, 0.17, 0.22);
      pip(173, 70, 0.2, 0.27, 0.25);
    }
    if (id === 2) {
      pip(1337, 1282, 0.46, 0.075);
      pip(2600, 2619, 0.21, 0.03);
      pip(159, 335 * k, 0.51, 0.23, 0.05, 'triangle');
      pip(315, 672 * k, 0.46, 0.09, 0.07, 'triangle');
      pip(343 * k, 210, 0.39, 0.2, 0.34, 'triangle');
      breath(800, 335, 0.41, 0.13, 0.32);
    }
    if (id === 3) {
      breath(423, 3214, 0.49, 0.21);
      for (let i = 0; i < 6; i++) pip(580 + i * 90, 890 + i * 130, 0.28, 0.085, i * 0.045);
    }
    if (id === 4) {
      pip(430, 104, 0.5, 0.26);
      pip(173, 533, 0.26, 0.23, 0.28);
      breath(810, 273, 0.44, 0.28);
    }
    if (id === 'pop') pip(326 * k, 1030 * k, 0.15, 0.13);
    if (id === 'lamp') {
      const bell = 490 + 42 * j;
      pip(bell, bell * 0.995, 0.74, 0.15);
      pip(2.61 * bell, 2.6 * bell, 0.42, 0.045);
      pip(bell * 0.5, bell * 0.5, 0.34, 0.07);
    }
    if (id === 'tap') {
      pip(145, 57, 0.29, 0.41);
      pip(310, 96, 0.07, 0.17, 0, 'triangle');
      breath(900, 240, 0.17, 0.22);
    }
    if (id === 'flit') for (let i = 0; i < 3; i++) pip(707, 1704, 0.1, 0.07, 0.097 * i);
    if (id === 'puff') {
      breath(650, 209, 0.41, 0.37);
      pip(221, 76, 0.17, 0.23);
    }
    if (id === 'zip') {
      breath(1430, 720, 0.44, 0.21);
      for (let i = 0; i < 8; i++) pip(180 + i * 42, 90 + i * 37, 0.08, 0.102, i * 0.032, 'triangle');
    }
    if (id === 'squeak') {
      pip(761, 1692 * k, 0.16, 0.098);
      pip(1347 * k, 924, 0.18, 0.08, 0.12);
    }
  }
  function mute(v) {
    quiet = v;
    if (bus) bus.gain.setTargetAtTime(v ? 0 : 0.49, ctx.currentTime, 0.01);
    if (!v) {
      unlock();
      effect('lamp');
    }
  }
  Fort.foley = { unlock, mute, effect };
})();
