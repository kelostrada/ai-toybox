/* A little music box. No recorded loop: each pin plays its own colour of
   glass, and the distance between pins is the child's choice. */
'use strict';
const Chimes = (() => {
  let ac,
    bus,
    output,
    noise,
    enabled = true;
  const scale = [0, 2, 4, 7, 9];

  function wake() {
    if (!enabled) return;
    if (!ac) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ac = new Context();
      } catch {
        return;
      }
      bus = ac.createGain();
      output = ac.createGain();
      output.gain.value = 0.58;
      const limit = ac.createDynamicsCompressor();
      limit.threshold.value = -16;
      limit.ratio.value = 5;
      bus.connect(limit);
      limit.connect(output);
      output.connect(ac.destination);
      const echo = ac.createDelay(),
        send = ac.createGain();
      echo.delayTime.value = 0.27;
      send.gain.value = 0.18;
      bus.connect(echo);
      echo.connect(send);
      send.connect(limit);
      noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.68), ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    // A note can already be queued while resume() is settling on a phone.
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function note(key, amp = 0.14, delay = 0, kind = 0, bend = 0, pan = 0) {
    if (!enabled || !ac || document.hidden) return;
    const t = ac.currentTime + 0.006 + delay;
    const freq = 220 * 2 ** (Math.floor(key / 5) + scale[((key % 5) + 5) % 5] / 12);
    const length = [1.45, 0.54, 1.08, 0.87, 1.8, 1.27][kind];
    let out = bus;
    if (pan && ac.createStereoPanner) {
      out = ac.createStereoPanner();
      out.pan.value = pan * 0.54;
      out.connect(bus);
    }
    for (let i = 0; i < 2; i++) {
      const oscillator = ac.createOscillator(),
        envelope = ac.createGain();
      const f = freq * (i ? [3.01, 2, 4.01, 2, 3.98, 2.01][kind] : 1);
      oscillator.frequency.setValueAtTime(f * (1 + bend), t);
      oscillator.frequency.exponentialRampToValueAtTime(f, t + 0.1);
      const a = amp * (i ? 0.19 : 1),
        end = t + length * (i ? 0.49 : 1);
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(a, t + (kind === 5 ? 0.048 : 0.009));
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(envelope);
      envelope.connect(out);
      oscillator.start(t);
      oscillator.stop(end + 0.02);
    }
  }

  // An inhalation and a sneeze, the four sails, a soft gas flame. These
  // are short sweeps of the same small patch of air.
  function puff(offset, attack, duration, from, to, amount) {
    if (!enabled || !ac || document.hidden) return;
    const t = ac.currentTime + offset + 0.006;
    const air = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      env = ac.createGain();
    air.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = 0.76;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + duration);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(amount, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    air.connect(filter);
    filter.connect(env);
    env.connect(bus);
    air.start(t);
    air.stop(t + duration);
  }
  function trick(k, key, action) {
    note(key, 0.145, 0, k, k === 3 ? -0.63 : -0.08);
    if (k === 0) {
      note(key - 5, 0.14, 0.08, 5, -0.32);
      note(key + 2, 0.12, 0.34, 0);
    } else if (k === 1) {
      puff(0, 0.15, 0.25, 430, 1900, 0.17);
      puff(0.2, 0.013, 0.59, 2900, 290, 0.39);
      note(key - 3, 0.23, 0.22, 1, 1.5);
    } else if (k === 2) {
      for (let i = 0; i < 4; i++) {
        const d = 0.08 + 0.123 * i;
        puff(d, 0.016, 0.15, 750, 210, 0.17);
        note(key + i, 0.09, d, k, 0.03);
      }
    } else if (k === 3) {
      note(key + 2, 0.13, 0.18, k, -0.58);
      note(key + 3, 0.13, 0.42, k, -0.5);
    } else if (k === 4) {
      note(key + 5, 0.11, 0.08, k, -0.31);
      note(key + 2, 0.1, 0.3, 4, 0.03);
    } else {
      puff(0, 0.2, 0.65, 160, 770, 0.27);
      note(key + 2, 0.18, 0.12, k, -0.18);
    }
    note(key + action + 1, 0.105, 0.52, k);
  }
  function toggle(value) {
    enabled = value;
    if (enabled) wake();
    if (ac) output.gain.setTargetAtTime(enabled ? 0.58 : 0, ac.currentTime, 0.009);
  }
  function nap() {
    if (ac && ac.state === 'running') ac.suspend().catch(() => {});
  }
  return {
    wake,
    note,
    trick,
    toggle,
    nap,
    get enabled() {
      return enabled;
    },
    get started() {
      return !!ac;
    }
  };
})();
