/* Travellers outside the clockwork. Each carries something a finger can
   catch, even after its owner has flown away. */
'use strict';
const Visitors = (() => {
  const { tau, sin, cos, gold, ink, linear, radial, disk, oval, line, path, put, glow, star, bead } = Paint;
  const ivory = '#fff4c8',
    amber = '#ffbc4c',
    coral = '#ff6756',
    teal = '#1ed6be';
  const lines = [
    [
      ['A cat is fishing for stars', 'Kotek łowi gwiazdki'],
      ['A whole net of stars!', 'Cała sieć gwiazd!'],
      ['A star for your pocket', 'Gwiazdka do kieszeni']
    ],
    [
      ['A fish in the Milky Way', 'Rybka na Drodze Mlecznej'],
      ['A mouthful of bubbles', 'Pełne usta baniek'],
      ['Pop!', 'Pyk!']
    ],
    [
      ['A moth with lanterns', 'Ćma z latarenkami'],
      ['A garden in the sky', 'Ogródek na niebie'],
      ['A flower for you', 'Kwiatek dla ciebie']
    ]
  ];

  function cat(g, t, bounce, n) {
    put(g, 0, 0, 1, 0.1 * sin(t * 2.7) + bounce * 0.16);
    glow(g, -6, 9, 65, '#ffc156', 0.5);
    // A pendulum moon, striped tail and little blue scarf.
    put(g, -14, 8, 1, sin(t * 4) * 0.26);
    path(g, 'M0 -4 C-18 -4 -21 19 -31 9 Q-39 -2 -32 -11', null, ink, 11);
    path(g, 'M0 -4 C-18 -4 -21 19 -31 9 Q-39 -2 -32 -11', null, '#f88732', 8.4);
    path(g, 'M-24 6 L-21 13 M-34 2 L-29 1 M-31 -5 L-36 -7', null, '#a34132', 3);
    g.restore();
    path(
      g,
      'M-38 -28 A41 40 0 0 0 38 3 Q7 30 -38 -28Z',
      linear(g, -33, -19, -12, 32, ['#ed9532', '#fff9bd', '#ffd344', '#ba5931']),
      ivory,
      1.3
    );
    path(g, 'M-37 -24 Q-34 18 2 28 Q-30 20 -37 -24', '#fff5a2');
    oval(g, -7, 7, 17, 11, '#eb662d');
    put(g, -6, -10 - 3 * bounce, 1, 0.15 * sin(t * 2));
    path(
      g,
      'M-19 -2 L-20 -19 L-8 -12 Q0 -15 8 -12 L19 -19 L19 -2 Q24 17 0 17 Q-24 17 -19 -2Z',
      radial(g, -4, -11, 32, ['#ffce65', '#ff973f', '#bf4729']),
      ink,
      1.4
    );
    path(g, 'M-17 -14 L-11 -10 L-17 -5Z M17 -14 L11 -10 L17 -5Z', '#e56154');
    path(g, 'M-6 -12 Q0 4 5 -12 M-19 -3 L-12 0 L-19 1 M19 -3 L12 0 L19 1', '#af442d');
    oval(g, 0, 7, 12, 8, '#ffe7af');
    for (const s of [-1, 1]) {
      put(g, s * 8, 2, s, 0, 1);
      if (!bounce && n % 2 === 0) path(g, 'M-3 -1 Q0 3 3 -1', null, ink, 2.2);
      else {
        oval(g, 0, 0, 2.6, 3.8, ink);
        disk(g, -1, -1, 0.91, '#fff');
      }
      path(g, 'M5 4 L15 1 M5 6 L14 7', null, ivory, 1);
      g.restore();
    }
    path(g, 'M-4 7 Q-2 9 0 6 Q2 9 4 7', null, ink, 1.3);
    disk(g, 0, 4, 1.9, ink);
    g.restore();
    path(g, 'M-20 1 Q-7 8 8 2 L11 8 Q0 17 -22 8Z', teal, '#0e625d', 1.3);
    bead(g, 2, 9, 3.8);
    put(g, 8, 10, 1, 0.12 * sin(t * 3) - bounce * 0.73);
    line(g, [0, 0, 34, -32], '#60352b', 3.3);
    line(g, [0, -1, 34, -33], amber, 1.6);
    put(g, 34, -33, 1, 0.19 * sin(t * 3) - 0.12 * sin(t * 1.5) + bounce * 0.7);
    line(g, [0, 0, 0, 44], ivory, 0.8);
    glow(g, 0, 44, 21, '#ffd64b', 0.65);
    star(g, 0, 44, 12, '#fff8a5');
    g.restore();
    g.restore();
    oval(g, 11, 8, 6, 5, ivory, '#713216', 1);
    g.restore();
  }

  function koi(g, t, bounce, n) {
    put(g, 0, 0, 1, 0.17 * sin(2 * t) - 0.35 * bounce);
    const fin = linear(g, -44, -14, -27, 25, ['#ffcf53', '#ff6363', '#a32f58']);
    put(g, -20, 0, 1, 0.39 * sin(4 * t), 0.86 + 0.25 * cos(4 * t));
    path(g, 'M4 -2 Q-15 -28 -37 -20 Q-33 -5 -19 -1 Q-35 2 -39 24 Q-12 25 4 2Z', fin, amber, 1.2);
    path(g, 'M0 0 Q-19 -4 -30 -17 M-6 -2 L-26 -7 M-4 1 Q-24 6 -33 19 M-13 12 L-30 16', null, '#ffe398', 1.2);
    g.restore();
    path(g, 'M-18 -8 Q-12 -33 7 -25 Q13 -16 22 -13 M-14 3 Q-17 24 -29 25 Q-9 34 8 13', fin, amber, 1.2);
    const body = radial(g, 7, -9, 33, ['#fff1c8', '#ffad60', '#eb4d41', '#ae2155']);
    path(g, 'M-29 0 C-11 -30 32 -24 35 -2 C36 14 2 33 -29 0Z', body, amber, 1.5);
    path(g, 'M-25 1 Q-6 10 2 0 Q10 -6 15 1 Q24 9 34 2 Q11 34 -25 1', '#ffedc5');
    for (let i = 0; i < 4; i++) {
      put(g, -14 + 6 * i, -4 + 0.5 * cos(t + i), 1);
      path(g, 'M0 -7 Q-7 0 0 5 M4 -1 Q-3 6 4 10', null, '#fff0a59e', 1.2);
      g.restore();
    }
    put(g, 3, 7, 1, 0.55 * sin(t * 4));
    path(g, 'M2 -2 Q-26 -6 -27 13 Q-1 16 2 -2Z', coral, amber, 1.3);
    path(g, 'M-20 10 L-1 -1 M-19 5 L-1 -1', null, ivory, 0.92);
    g.restore();
    disk(g, 20, -5, 6.1, ink, ivory, 1.8);
    disk(g, 22, -7, 2.2, 'white');
    oval(g, 19, 4, 4, 2.4, '#ff7789');
    oval(g, 33, 1, 1.4 + 3 * bounce, 2 + 3 * bounce, ink, coral, 1.4);
    for (let i = 0; i < 3; i++) {
      const a = (t * 0.8 + i / 3) % 1;
      bubble(g, 35 + 31 * a, 1 - a * a * 33, (1 - a) * 7 + 1);
    }
    g.restore();
  }

  function moth(g, t, bounce, n) {
    put(g, 0, 0, 1, 0.15 * sin(t * 4));
    for (const s of [-1, 1]) {
      put(g, 0, 0, s, 0, 1);
      put(g, 0, 0, 0.81 + 0.27 * sin(t * 9), 0.1 * cos(t * 9) + bounce * 0.22, 1);
      const wing = radial(
        g,
        26,
        -12,
        38,
        n % 2 ? [ivory, '#ea87f9', '#7635ab', '#381353'] : [ivory, teal, '#00749d', '#211f63']
      );
      path(g, 'M3 -4 Q12 24 33 18 C52 10 34 8 37 34 Q25 18 16 35 Q0 42 3 -4Z', wing, amber, 1.6);
      path(g, 'M4 -4 Q26 -44 51 -33 C39 -28 58 1 36 7 Q22 14 4 -4Z', wing, amber, 1.6);
      path(g, 'M3 -3 Q43 2 47 -30 M4 -3 L25 -21 M6 2 Q11 24 30 24', null, '#ffed97ac', 1.1);
      bead(g, 29, -12, 6, n % 2 ? '#ff9bb5' : '#0d859a');
      star(g, 16, 19, 7, ivory);
      g.restore();
      path(g, 'M2 -9 Q7 -26 18 -25', null, amber, 1.4);
      glow(g, 18, -25, 14, '#ffd563', 0.7);
      disk(g, 18, -25, 3, ivory);
      g.restore();
    }
    oval(g, 0, 6, 6, 17, '#612d4a', amber, 1.3);
    bead(g, 0, 9, 4.2);
    glow(g, 0, 23, 24, '#ffb244', 0.8);
    star(g, 0, 23, 10, ivory);
    disk(g, 0, -6, 11, ivory, '#aa4e23', 1.2);
    put(g, 0, -5, 0.34);
    Worlds.face(g, t, 0, bounce > 0.3, 1);
    g.restore();
    g.restore();
  }
  function bubble(g, x, y, r) {
    disk(g, x, y, r, radial(g, x, y, r, ['#87edff16', '#8cdeff28', '#a0e2ff99']), '#bbfeff', 1.2);
    disk(g, x - r * 0.4, y - r * 0.51, r * 0.21, 'white');
  }
  function paint(g, v, t, u) {
    const { x, y, k, dir, hit, n } = v;
    const jump = Math.max(0, 1 - (t - hit) / 1.4);
    const bounce = Math.abs(sin(jump * 8)) * jump,
      s = u * 1.05 * (1 + bounce * 0.33);
    put(g, x, y, s * dir, 0.12 * sin(t * 1.2 + k), s);
    glow(g, 0, 0, 81, ['#ffae46', '#f4796d', '#67ffe3'][k], 0.29);
    [cat, koi, moth][k](g, t, bounce, n);
    g.restore();
  }
  function drop(g, d, t, u) {
    const { x, y, k } = d,
      r = (11 + 2 * sin(t * 4 + d.id)) * u;
    glow(g, x, y, 2.5 * r, ['#ffb431', '#86faff', '#ff9ed6'][k], 0.52);
    if (k === 0) star(g, x, y, r * 1.4, '#fff7a4', t);
    else if (k === 1) bubble(g, x, y, r);
    else Worlds.flower(g, x, y, r, t, '#ffbadf');
  }
  function company(say, burst, award) {
    let v = null,
      drops = [],
      next = 10,
      sequence = 0;
    function reset(t) {
      v = null;
      drops = [];
      next = t + 14;
    }
    function visit(t, w, h, u, position) {
      const k = sequence++ % 3;
      const dir = position ? (position.x < w / 2 ? 1 : -1) : sequence % 2 ? 1 : -1;
      const y = position ? Math.min(h * 0.83, Math.max(h * 0.18, position.y)) : h * [0.195, 0.77, 0.25][k];
      const x = position ? Math.min(w - 50 * u, Math.max(50 * u, position.x)) : dir === 1 ? -55 * u : w + 55 * u;
      v = { k, dir, x, y, base: y, origin: x, n: 0, hit: -10, entered: t, wait: position ? 2 : 0 };
      next = t + 27;
      if (position) {
        burst(x, y, ivory, 14);
        say(lines[k][0]);
        Chimes.note(k + 3, 0.14, 0.01, 4);
        Chimes.note(k + 6, 0.14, 0.18, 4);
      }
    }
    function scatter(t, w, h, u, count) {
      const { x, y, k } = v;
      for (let j = 0; j < count; j++) {
        const a = (tau * j) / count + t;
        const margin = 44 * u;
        const clamp = (a, b) => Math.max(margin, Math.min(b - margin, a));
        drops.push({
          x,
          y,
          k,
          id: j,
          start: t,
          ax: x,
          ay: y,
          bx: clamp(x + (88 + 12 * j) * u * cos(a), w),
          by: clamp(y + (99 + 7 * j) * u * sin(a), h)
        });
      }
      drops = drops.slice(-13);
    }
    function tick(t, dt, w, h, u, quiet) {
      if (!quiet && t >= next) visit(t, w, h, u);
      if (v) {
        const { dir, k, base } = v;
        const travel = dir === 1 ? v.x : w - v.x;
        const slowed = t - v.hit < 1.6 || t - v.entered < v.wait;
        v.x += ((dir * dt * (w + 110 * u)) / 14) * (slowed ? 0.08 : 1);
        v.y =
          base +
          u * (13 * sin(t * 1.6) + 10 * sin(t * 2.7 + k)) +
          (k === 2
            ? (base < h * 0.5 ? 1 : -1) * h * 0.44 * Math.sin((((v.x - v.origin) * dir) / w) * Math.PI)
            : 0);
        v.y = Math.max(50 * u, Math.min(h - 50 * u, v.y));
        if (!v.gift && travel > w * 0.39 && travel < w * 0.68) {
          scatter(t, w, h, u, 3);
          v.gift = true;
        }
        if (travel > w + 72 * u) v = null;
      }
      drops = drops.filter((d) => t - d.start < 6);
      for (const d of drops) {
        const age = t - d.start,
          f = 1 - (1 - Math.min(age / 0.89, 1)) ** 3;
        d.x = d.ax + (d.bx - d.ax) * f + 7 * u * sin(t * 2 + d.id);
        d.y = d.ay + (d.by - d.ay) * f + u * (7 * cos(t * 2 + d.id) + (d.k === 1 ? -5 : 6) * age);
      }
    }
    function target(x, y, u) {
      const near = (d) => Math.hypot(x - d.x, y - d.y);
      if (v && near(v) < Math.max(30, 46 * u)) return v;
      return drops.find((d) => near(d) < Math.max(22, 20 * u));
    }
    function touch(d, t, w, h, u) {
      if (d.id === undefined) {
        if (d !== v) {
          visit(t, w, h, u, d);
          return;
        }
        v.n++;
        v.hit = t;
        say(lines[d.k][1]);
        scatter(t, w, h, u, 5);
        for (let i = 0; i < 4; i++) Chimes.note(6 + i, 0.11, 0.08 * i, d.k + 1, -0.38);
      } else {
        drops = drops.filter((p) => p !== d);
        burst(d.x, d.y, [amber, '#9bffff', '#ff96e2'][d.k], 13, d.k === 2 ? 1 : 0);
        Chimes.note(6 + d.id, 0.15, 0, d.k, d.k === 1 ? -0.61 : 0.16);
        award(d);
        say(lines[d.k][2]);
      }
    }
    function draw(g, t, u) {
      for (const d of drops) {
        const age = t - d.start;
        g.save();
        g.globalAlpha = Math.min(1, age * 4, 6 - age);
        drop(g, d, t, u);
        g.restore();
      }
      if (v) paint(g, v, t, u);
    }
    return { visit, tick, target, touch, reset, draw };
  }
  return { company };
})();
