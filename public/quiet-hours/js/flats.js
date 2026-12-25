/* Quiet Hours: who does what, and when.

   The pictures come out of a miniature puppet theatre (see art/ in the project).
   Every flat has a resting picture and a few layers of poses laid over it; this
   file only decides which pose is up, by asking the Reader what is being played.
     pose(s, put)  put('layer', number) for every layer that is not at rest
     air(c, s)     steam, light, notes: drawn on top
     dark(c, s)    what can be made out when the lamp is off
     gag           what happens when you lean in and tap */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, abs, min, max, floor, exp } = Math;
  QH.rooms = {};
  QH.flat = (id, o) => (QH.rooms[id] = o);

  // Yusuf Demir. The kettle is always on
  QH.flat('accordion', {
    glow: [120, 240, 230],
    lamp: [58, 18, 150],
    pose(s, put) {
      if (s.gag >= 0) {
        // the kettle has had enough
        put('man', s.gag < 0.62 ? 5 : s.gag < 0.9 ? 6 : 2);
        put('kettle', s.gag < 0.62 ? 1 + (floor(s.t * 14) % 2) : 0);
        s.mem.boil = 1;
        return;
      }
      // push for one chord, pull for the next
      const l = s.last('reeds'),
        push = l.e ? l.e.push : 1,
        k = l.e ? ease(clamp(l.age / (l.e.d * QH.SIX), 0, 1)) : 0;
      put('man', min(4, floor((push > 0 ? 1 - k : k) * 5)));
      const boil = s.last('kettle').age < 2.2 ? 1 : 0.25;
      s.mem.boil = (s.mem.boil || 0) + (boil - (s.mem.boil || 0)) * 0.1;
      if (s.mem.boil > 0.6) put('kettle', floor(s.t * 12) % 2);
    },
    air(c, s) {
      const b = s.mem.boil || 0;
      for (let i = 0; i < 7; i++) {
        const k = (s.t * (0.35 + b * 0.6) + i / 7) % 1;
        P.glowAt(c, 119 - k * (6 + b * 16), 57 - k * 34, 3 + k * 10, '255,255,255', (0.3 + 0.55 * b) * (1 - k) * min(1, k * 6));
      }
      P.glowAt(c, 134, 101, 22, '255,140,60', 0.10 + 0.05 * sin(s.t * 3));
      for (let i = 0; i < 2; i++) {
        const k = (s.t * 0.3 + i / 2) % 1;
        P.glowAt(c, 18 + sin(k * 6 + i) * 1.4, 76 - k * 13, 1.5 + k * 3, '255,255,255', 0.4 * (1 - k) * min(1, k * 5));
      }
    },
    dark(c, s) {
      P.glowAt(c, 134, 70, 16, '90,150,255', 0.45);
      P.glowAt(c, 134, 101, 18, '255,130,50', 0.35);
    },
    gag: { d: 3.6, say: ['It’s ready.', 'It has been ready since 1998.'], sound: [[0, 'whistle'], [0.9, 'rattle'], [2.3, 'pop']] },
  });

  // Ida Quist has found one more star than last night. Is counting again
  const CHART = [[90, 110], [170, 170], [260, 130], [350, 210], [330, 330], [450, 380], [560, 330], [610, 200], [520, 120], [430, 160]].map(([x, y]) => [101.4 + (x / 720) * 45.1, 14.7 + (y / 520) * 32.6]);
  QH.flat('astronomer', {
    glow: [255, 74, 58],
    lamp: [142, 66, 138],
    pose(s, put) {
      if (s.gag >= 0) {
        const g = s.gag * 4;
        put('ida', g < 0.5 ? 0 : g < 1.35 ? 5 : g < 2.3 ? 6 : 7);
        return;
      }
      // one finger for every star, and a fist just before it
      const l = s.last('star'),
        n = s.next('star');
      if (n.eta < 0.13) return put('ida', 0);
      if (l.age < 1.15) put('ida', 1 + ((l.i % 64) % 4));
      else if (l.age < 1.3) put('ida', 0);
    },
    air(c, s) {
      const star = (x, y, r, a, col) => {
        const p = [];
        for (let i = 0; i < 10; i++) {
          const q = (i * PI) / 5 + a,
            k = i % 2 ? r * 0.48 : r;
          p.push(x + sin(q) * k, y - cos(q) * k);
        }
        P.poly(c, p, col);
      };
      const l = s.last('star');
      if (l.e && s.gag < 0.12) {
        const a = exp(-l.age / 0.7),
          [x, y] = CHART[l.e.m % CHART.length];
        P.glowAt(c, x, y, 13, '255,232,200', a);
        star(x, y, 1.6 + 2.2 * a, 0, `rgba(255,246,220,${min(1, a * 1.6)})`);
        P.glowAt(c, 45, 17, 20, '190,210,255', a * 0.7);
      }
      P.glowAt(c, 146, 66, 34, '255,80,56', 0.34 + 0.03 * sin(s.t * 2));
      // the tea
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 0.28 + i / 3) % 1;
        P.glowAt(c, 135 + sin(k * 6 + i * 2) * 1.6, 72 - k * 15, 1.8 + k * 3.2, '255,236,224', 0.34 * (1 - k) * min(1, k * 5));
      }
      if (s.gag >= 0) {
        const g = s.gag * 4,
          [x, y] = CHART[6];
        if (g < 3.7) P.circ(c, x, y, 2.5, 'rgba(28,30,78,.92)');
        if (g < 0.5) {
          // off the hook, and down
          const k = g / 0.5,
            yy = y + (74 - y) * k * k;
          P.glowAt(c, x, yy, 13, '255,226,130', 0.9);
          for (let i = 1; i < 6; i++) P.glowAt(c, x + sin(i * 5) * 0.8, yy - i * 4.2 * k, 3.2 - i * 0.4, '255,236,170', 0.6 * (1 - i / 6));
          star(x - 0.4, yy, 3.6, g * 9, 'rgba(255,226,120,1)');
          star(x - 0.4, yy, 1.9, g * 9, 'rgba(255,250,220,1)');
        }
        const drops = (t0, n, v, x0, y0) => {
          const t = g - t0;
          if (t < 0 || t > 0.75) return;
          for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n - 0.5,
              px = x0 + u * v * 1.7 * t,
              py = y0 - (v - abs(u) * v * 0.8) * t + 95 * t * t;
            P.ell(c, px, py, 1.15 * (1 - t * 0.8), 1.5 * (1 - t * 0.8), 'rgba(176,96,48,.9)');
            P.circ(c, px - 0.35, py - 0.45, 0.4 * (1 - t * 0.8), 'rgba(255,226,190,.9)');
          }
        };
        drops(0.5, 9, 48, 135.5, 73);
        drops(2.3, 5, 26, 134, 62);
        // under the milk something is still shining
        if (g > 0.5 && g < 2.3) P.glowAt(c, 135.5, 73, 9 + sin(g * 9) * 1.5, '255,214,110', 0.75);
        if (g >= 2.3) {
          P.glowAt(c, 131.6, 44, 21 + 2 * sin(g * 8), '255,228,140', 0.55);
          for (let i = 0; i < 7; i++) {
            const a = i * 0.9 + g * 0.9,
              r = 9 + 2.4 * sin(g * 7 + i * 2);
            P.glowAt(c, 131.6 + cos(a) * r, 44 + sin(a) * r, 1.7, '255,250,220', 0.9 * (0.5 + 0.5 * sin(g * 11 + i * 3)));
          }
        }
      }
    },
    dark(c, s) {
      P.glowAt(c, 146, 66, 10, '255,60,50', 0.22 + 0.05 * sin(s.t * 2));
    },
    gag: { d: 4, say: ['Plop.', 'One more, with milk.'], sound: [[0, 'slide', 1], [0.5, 'splash'], [0.65, 'gasp'], [2.3, 'tada'], [2.7, 'giggle']] },
  });

  // Stretch Johansson sleeps around it
  QH.flat('bass', {
    glow: [255, 160, 110],
    lamp: [36, 30, 158],
    pose(s, put) {
      if (s.gag >= 0) {
        // a string goes, and so does the hat
        const k = s.gag;
        if (k < 0.95) put('man', k < 0.32 ? 6 : k < 0.56 ? 7 : k < 0.62 || (k > 0.7 && k < 0.76) ? 7 : 8);
        return;
      }
      // where on the neck: low, middle, high
      const at = (e) => (e ? (e.m < 36 ? 0 : e.m < 39 ? 1 : 2) : 1),
        l = s.last('pizz'),
        n = s.next('pizz'),
        i = at(l.e) * 2;
      if (n.eta < 0.36) put('man', at(n.e) * 2 + 1);
      else if (l.age < 0.26) put('man', i);
      else if (l.age < 1) put('man', i + 1);
    },
    air(c, s) {
      const l = s.last('pizz');
      if (s.gag >= 0) {
        const k = s.gag;
        // it goes on humming for a while
        if (k < 0.32) for (let i = 0; i < 3; i++) P.arc(c, 101, 40, 9 + i * 6 + k * 40, -1.1, 1.1, 1, `rgba(255,240,205,${0.5 * (1 - k / 0.32)})`);
        if (k > 0.56 && k < 0.95)
          for (let i = 0; i < 3; i++) {
            const q = (k * 5 + i / 3) % 1,
              x = 84 + q * 22 + sin(q * 7 + i) * 3,
              y = 15 - q * 8 + i * 2,
              a = 0.8 * sin(q * PI);
            P.ell(c, x, y, 1.7, 1.3, `rgba(255,246,214,${a})`, -0.4);
            P.seg(c, x + 1.5, y - 0.4, x + 1.5, y - 6, 0.7, `rgba(255,246,214,${a})`);
          }
        return;
      }
      const ring = l.e ? exp(-l.age / 0.7) : 0;
      if (ring > 0.04) {
        // the string that was plucked, a blur between the nut and the bridge
        const sway = l.age < 0.26 ? [-1, 1, 0.2] : l.age < 1 ? [0.5, -0.5, -0.7] : [0, 0, 0],
          j = l.e.m < 36 ? 0 : l.e.m < 39 ? 1 : 2,
          a = 0.045 + 0.035 * sway[j],
          k = (l.e.m % 4) * 0.92 - 1.4;
        const x0 = 99.6 + 92.7 * a + k * 0.9,
          x1 = 99.7 + 36.5 * a + k * 1.45,
          w = 2.1 * ring * sin(s.t * 47);
        for (const q of [1, 0.4, -0.5, -1]) P.curve(c, [x0, 26.5, (x0 + x1) / 2 + w * q, 56, x1, 83], 0.5, `rgba(255,246,220,${0.42 * ring + 0.08})`);
      }
      if (l.age < 0.7) for (let i = 0; i < 2; i++) P.arc(c, 98, 88, 28 + i * 6 + l.age * 26, -0.62, 0.62, 1.1, `rgba(255,236,205,${0.42 * (1 - l.age / 0.7)})`);
    },
    dark(c, s) {
      // only the brass on the pegs, and a clock
      P.glowAt(c, 12.5, 92, 7, '190,255,190', 0.16 + 0.03 * sin(s.t * 2));
    },
    gag: { d: 4, say: ['Boing.', 'The subtenant. She likes the low notes.'], sound: [[0, 'boing'], [0.12, 'pop'], [1.35, 'gasp'], [2.3, 'tweet'], [3.0, 'tweet']] },
  });

  // Mr. Osgood is complaining, unfortunately in time
  QH.flat('broom', {
    glow: [214, 226, 96],
    lamp: [128, 30, 134],
    pose(s, put) {
      const n = s.next('thud'),
        l = s.last('thud');
      // the lamp has been swinging since 1998
      const A = s.gag >= 0 ? 1.6 * exp(-s.gag * 2.4) : s.pulse('thud', 0.9) + 0.7 * s.other('tap', 'heel', 0.5),
        w = sin(s.t * 5.2) * A;
      if (abs(w) > 0.24) put('lamp', w < 0 ? 0 : 1);
      if (s.away) {
        // he is downstairs at the door, with the bear. The broom knows what to do
        put('bear', 0);
        put('sign', QH.lang === 'pl' ? 1 : 0);
        // unless somebody is looking
        if (s.gag >= 0) return put('man', s.gag < 0.04 ? 11 : s.gag < 0.8 ? 12 : s.gag < 0.9 ? 9 : 8);
        return put('man', l.age < 0.15 ? 10 : n.eta < 0.3 ? 9 : l.age < 0.46 ? 11 : 8);
      }
      if (s.gag >= 0) {
        const g = s.gag * 5;
        put('man', g < 0.3 ? 1 : g < 0.55 ? 2 : g < 1.9 ? 5 : g < 2.05 ? 6 : g < 2.2 ? 5 : g < 3.1 ? 6 : g < 3.5 ? 7 : g < 3.75 ? 6 : 7);
        return;
      }
      if (l.age < 0.14) return put('man', 2);
      if (n.eta < 0.24) return put('man', 1);
      if (n.eta < 0.42) return put('man', 0);
      if (l.age < 0.62) return put('man', 3);
      // for one moment it is quiet. Is it?
      if (l.age > 1 && s.other('tap', 'heel', 0.35) < 0.3) put('man', 4);
    },
    air(c, s) {
      P.glowAt(c, 128, 28, 44, '255,246,190', 0.26 + 0.03 * sin(s.t * 5.2));
      const l = s.last('thud');
      if (s.gag < 0) {
        if (l.age < 1.1)
          for (let i = 0; i < 15; i++) {
            const a = h(l.i, i, 1),
              g = h(l.i, i, 2),
              y = 7 + 60 * l.age * l.age * (0.7 + g) + l.age * 8,
              k = max(0, 1 - l.age / 1.1);
            P.circ(c, 69.5 + (a - 0.5) * 34 * (0.5 + l.age), y, 0.5 + g * 1.05, `rgba(255,252,238,${0.92 * k})`);
          }
        if (l.age < 0.17) {
          const k = 1 - l.age / 0.17;
          for (let i = -3; i <= 3; i++) if (i) P.seg(c, 69.5 + i * 3.6, 8 + abs(i) * 0.3, 69.5 + i * (5 + 2.6 * (1 - k)), 8 + (10 - abs(i) * 2) * (1.3 - 0.5 * k), 1.0, `rgba(255,255,240,${0.85 * k})`);
        }
        P.glowAt(c, 69.5, 9, 12, '255,252,238', 0.5 * exp(-l.age * 5));
      } else if (!s.away) {
        // it all comes down at once
        const g = s.gag * 5 - 0.42;
        if (g > 0) {
          const a = g < 0.09 ? g / 0.09 : exp(-max(0, g - 0.3) * 2);
          for (let i = 0; i < 30; i++) {
            const x = 53 + (h(i, 1) - 0.5) * (56 + 30 * min(1, g)),
              y = lerp(4, 118, h(i, 2)) + (h(i, 3) - 0.5) * 8 * g + 5 * min(1, g);
            P.glowAt(c, x, y, 21 + 14 * h(i, 4) + 9 * min(1.2, g), '250,246,234', min(1, 1.3 * a) * (0.7 + 0.3 * h(i, 5)));
          }
          for (let i = 0; i < 22; i++) {
            const v = 0.6 + h(i, 6),
              y = 6 + 95 * g * g * v + 14 * g;
            if (y < 116) P.circ(c, 56 + (h(i, 7) - 0.5) * 62, y, 0.8 + 1.9 * h(i, 8), 'rgba(255,253,244,.95)');
          }
          // and a little more, whenever Lou moves
          for (let i = 0; i < 6; i++) {
            const k = (s.t * 0.9 + i / 6) % 1;
            if (g > 1.4) P.circ(c, 70 + h(i, 9) * 12, 16 + 70 * k * k, 0.5 + 0.6 * h(i, 10), `rgba(255,253,244,${0.85 * (1 - k)})`);
          }
        }
      }
      const k = s.other('tap', 'heel', 0.25);
      if (k > 0.1) for (let i = 0; i < 6; i++) P.circ(c, 44 + i * 22 + 4 * h(i, 11), 13 + (1 - k) * 22, 0.55 + 0.4 * h(i, 12), `rgba(255,252,236,${0.85 * k})`);
    },
    dark(c, s) {
      // the alarm clock, which does not need the light on
      P.glowAt(c, 17.5, 48, 6, '190,255,170', 0.24);
    },
    out: { d: 3.6, say: ['Just a broom.', 'Mr. Osgood is downstairs, at the door.'], sound: [[0.06, 'thud'], [0.16, 'creak'], [2.9, 'squeak'], [3.25, 'boing']] },
    gag: { d: 5, say: ['Well. There you are.', 'He did ask Lou to come down.'], sound: [[0.3, 'thud'], [0.5, 'crash'], [1.9, 'squeak'], [2.2, 'gasp'], [3.4, 'boing']] },
  });

  // Wren Castellanos tunes to the fridge. The fridge is tuned by somebody
  QH.flat('cello', {
    glow: [255, 120, 128],
    lamp: [66, 18, 150],
    pose(s, put) {
      if (s.gag >= 0) {
        const g = s.gag * 5;
        put('wren', g < 2.9 ? 8 : 9);
        if (g > 0.25 && g < 4.75) put('fridge', g < 0.95 ? 0 : g < 2.1 ? 1 : g < 4.2 ? 2 + (floor(s.t * 5) % 2) : g < 4.45 ? 1 : 0);
        return;
      }
      const n = s.note(),
        dir = n ? (n.i % 2 ? 1 : -1) : s.mem.d || 1;
      if (n) {
        s.mem.d = dir;
        s.mem.low = n.m >= 54;
      }
      // one bow for every note, the whole length of it
      s.mem.b = (s.mem.b || 0) + ((n ? lerp(-1, 1, n.p) * dir : 0) - (s.mem.b || 0)) * 0.35;
      const b = clamp((s.mem.b + 1) / 2, 0, 1);
      if (s.mem.low) return put('wren', 4 + min(3, floor(b * 4)));
      const i = min(4, floor(b * 5));
      if (i !== 2) put('wren', i < 2 ? i : i - 1);
    },
    air(c, s) {
      P.glowAt(c, 66, 17, 46, '255,232,200', 0.2);
      // the fridge, holding its B flat
      const open = s.gag > 0.05 && s.gag < 0.95;
      if (!open) {
        const a = 0.4 + 0.16 * sin(s.t * 6);
        for (let i = 0; i < 3; i++) {
          const x = 117.5 - i * 3.6 + 0.35 * sin(s.t * 19 + i),
            r = 4.6 + i * 1.5;
          P.curve(c, [x, 78 - r, x - 1.6 - i * 0.3, 78, x, 78 + r], 0.95, `rgba(224,255,246,${a * (1 - i * 0.27)})`);
        }
      } else P.glowAt(c, 141, 84, 40, '214,244,255', 0.2);
    },
    dark(c, s) {
      // still holding the note
      P.glowAt(c, 141, 74, 26, '170,255,230', 0.17 + 0.05 * sin(s.t * 6));
    },
    gag: { d: 5, say: ['So that’s who hums.', 'He likes it in B flat.'], sound: [[0.2, 'creak'], [0.95, 'paper'], [2.1, 'honk'], [2.9, 'giggle'], [4.7, 'thud']] },
  });

  // O. Halvorsen, who has not slept since they repaired the clock
  QH.flat('clock', {
    glow: [255, 186, 88],
    lamp: [92, 26, 150],
    pose(s, put) {
      // all the way right on the tick, all the way left on the tock
      const w = cos(PI * s.t),
        i = min(6, floor((w + 1) * 3.5));
      if (i !== 3) put('pendulum', i < 3 ? i : i - 1);
      if (s.gag >= 0) {
        // out it comes, says it twice, and is asleep again before he is
        const g = s.gag * 3.6;
        if (g < 1.5) put('cuckoo', g % 0.75 < 0.42 ? 0 : 1);
        else if (g < 3.35) put('cuckoo', 2);
        put('man', g < 0.08 ? 3 : g < 1.15 ? 5 : g < 2.7 ? 6 : 3);
        return;
      }
      // Every fourth bar he nearly makes it. Then it says tick
      if (s.bar % 4 === 2 && s.beat > 1.6) return put('man', 4);
      const j = min(4, floor((cos(PI * (s.t - 0.07)) + 1) * 2.5));
      if (j !== 2) put('man', j < 2 ? j : j - 1);
    },
    air(c, s) {
      // the right time
      const d = new Date(),
        m = d.getMinutes() + d.getSeconds() / 60,
        u = (d.getHours() % 12) + m / 60,
        k = s.t % 1,
        q = floor(s.t) + (k < 0.22 ? 0.35 * exp(-k * 16) * cos(k * 50) : 0),
        X = 130,
        Y = 36.8;
      const hand = (a, l, w, col, b) => {
        a = a * TAU - PI / 2;
        P.seg(c, X - cos(a) * b, Y - sin(a) * b, X + cos(a) * l, Y + sin(a) * l, w, col);
      };
      c.save();
      c.translate(0.5, 0.7);
      hand(u / 12, 5.2, 1.7, 'rgba(90,50,30,.28)', 1.2);
      hand(m / 60, 8.3, 1.2, 'rgba(90,50,30,.28)', 1.4);
      c.restore();
      hand(u / 12, 5.2, 1.6, 'rgba(48,26,34,.92)', 1.2);
      hand(m / 60, 8.3, 1.1, 'rgba(48,26,34,.92)', 1.4);
      hand((q % 60) / 60, 8.8, 0.45, 'rgba(200,64,47,.95)', 2.2);
      P.circ(c, X, Y, 1.25, 'rgba(48,26,34,1)');
      P.circ(c, X - 0.3, Y - 0.3, 0.4, 'rgba(255,220,160,.8)');
      P.glowAt(c, 97, 13, 40, '255,226,150', 0.2);
      // the sheep went out like a light. So did the cuckoo
      const z = (x, y, n, a) => {
        for (let i = 0; i < 3; i++) {
          const p = (s.t * 0.28 + i / 3) % 1,
            r = (1.3 + p * 2.2) * n,
            px = x + p * 9 * n + sin(p * 7 + i) * 1.2,
            py = y - p * 17 * n;
          P.path(c, [px, py, px + r, py - r * 0.12, px, py + r, px + r, py + r * 0.88], 0.6 * n, `rgba(255,248,230,${a * min(1, p * 5) * (1 - p)})`);
        }
      };
      z(27, 99, 1, 0.8);
      if (s.gag > 0.45 && s.gag < 0.93) z(103, 35, 1, 0.9);
    },
    dark(c, s) {
      // a little brass, not moving
      P.glowAt(c, 128, 81, 9, '255,206,120', 0.12 + 0.02 * sin(s.t));
    },
    gag: { d: 3.6, say: ['Cuckoo.', 'It can’t sleep in there either.'], sound: [[0, 'boing'], [0.05, 'tweet'], [0.2, 'gasp'], [0.75, 'tweet'], [1.7, 'yawn'], [3.35, 'clink']] },
  });

  // Sam, Noor and June. June is asleep. Nobody dares stop
  QH.flat('cradle', {
    glow: [190, 170, 255],
    lamp: [84, 78, 128],
    pose(s, put) {
      if (s.gag >= 0) {
        put('family', s.gag < 0.40 ? 6 : s.gag < 0.76 ? 7 : 8);
        return;
      }
      // there and back in two beats, and the handle goes round once
      put('family', floor(((s.t / 2) % 1) * 6) % 6);
      // the mobile drifts from beat to beat
      const m = [-1, 2, 3, 2, -1, 1, 0, 1][floor(s.t) % 8];
      if (m >= 0) put('mobile', m);
    },
    air(c, s) {
      // the night light throws specks of itself round the room
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + s.t * 0.06,
          d = 20 + ((i * 37) % 74),
          x = 84 + cos(a) * d * 1.15,
          y = 52 + sin(a) * d * 0.7;
        if (y > 102 || y < 6) continue;
        const k = 0.20 + 0.12 * sin(s.t + i);
        P.ell(c, x, y, 1.5 + (i % 3) * 0.6, 1.2 + (i % 3) * 0.5, `rgba(255,246,214,${k})`, a);
        P.glowAt(c, x, y, 4 + (i % 3), '255,240,200', k);
      }
      // what comes out of the box
      for (const q of s.list) {
        const k = s.t - q.at - 0;
        if (q.e.k !== 'musicbox' || q.e.notes || k < 0 || k > 1.3) continue;
        const u = h(q.i, 2, 7),
          x = 41 + (u - 0.35) * 20 * k + sin(k * 6 + u * 6) * 1.5,
          y = 82 - k * 28,
          a = min(1, k * 8) * (1 - k / 1.3);
        P.glowAt(c, x, y, 5, '255,232,160', 0.6 * a);
        P.ell(c, x, y, 1.25, 0.95, `rgba(255,250,226,${0.95 * a})`, -0.4);
        P.seg(c, x + 1.0, y - 0.2, x + 1.0, y - 4.2, 0.45, `rgba(255,250,226,${0.95 * a})`);
        P.seg(c, x + 1.0, y - 4.2, x + 2.6, y - 3.2, 0.6, `rgba(255,250,226,${0.95 * a})`);
      }
      // Noor
      if (!(s.gag >= 0 && s.gag < 0.76))
        for (let i = 0; i < 2; i++) {
          const k = (s.t * 0.25 + i / 2) % 1,
            x = 110 - k * 9 + sin(k * 7) * 1.5,
            y = 40 - k * 20,
            z = 1.8 + k * 2.4;
          P.path(c, [x, y, x + z, y, x, y + z * 1.15, x + z, y + z * 1.15], 0.8, `rgba(255,250,240,${0.75 * sin(k * PI)})`);
        }
      P.glowAt(c, 153, 80, 34, '255,196,150', 0.30 + 0.02 * sin(s.t * 2));
      P.glowAt(c, 84, 84, 50, '255,232,200', 0.14);
    },
    dark(c, s) {
      P.glowAt(c, 153, 79, 24, '255,120,96', 0.42 + 0.03 * sin(s.t * 1.4));
      P.glowAt(c, 153, 88, 9, '255,220,160', 0.4);
      P.glowAt(c, 24.5, 24, 9, '255,243,207', 0.3);
    },
    gag: { d: 4.8, say: ['Nobody move.', 'She thinks it’s a game. It is not a game.'], sound: [[0.05, 'boing'], [0.25, 'gasp'], [1.95, 'giggle'], [2.8, 'giggle'], [3.75, 'yawn']] },
  });

  // Biscuit. Home alone
  QH.flat('dog', {
    glow: [120, 170, 255],
    lamp: [30, 74, 158],
    pose(s, put) {
      if (s.gag >= 0) {
        const k = s.gag;
        put('dog', k < 0.17 ? 6 : k < 0.50 ? 7 : k < 0.58 ? 6 : 8);
        if (k > 0.58) put('tail', floor(s.t * 9) % 2);
        return;
      }
      const a = s.last('howl'),
        w = s.last('woof'),
        na = s.next('howl'),
        nw = s.next('woof'),
        on = a.age < 2.1;
      if (on) put('dog', a.age < 0.13 || a.age > 1.88 ? 2 : 3 + (floor(a.age * 3.4) % 2));
      else if (w.age < 0.17) put('dog', 5);
      // down first, then up
      else if (na.eta < 0.34 || nw.eta < 0.14) put('dog', 1);
      // was that all right?
      else if (a.age < 3.1 || (w.age > 0.3 && w.age < 1.3) || (s.bar % 4 === 0 && s.beat > 1.5 && s.beat < 2.75)) put('dog', 0);
      const g = sin(s.t * PI * (on ? 1 : 4));
      if (abs(g) > 0.38) put('tail', g > 0 ? 1 : 0);
    },
    air(c, s) {
      // whatever is on, he is watching it
      const f = 0.75 + 0.25 * sin(s.t * 7.3) * sin(s.t * 3.1) + (h(floor(s.t * 5), 3, 3) - 0.5) * 0.2;
      for (let i = 0; i < 6; i++) P.poly(c, [36, 81 + i, 172, 14 + i * 8, 172, 124 - i * 3, 36, 97 - i], `rgba(176,212,255,${0.02 * f})`);
      P.glowAt(c, 30, 88, 62, '176,214,255', 0.42 * f);
      P.glowAt(c, 29, 88, 13, '235,245,255', 0.35 * f);
      P.glowAt(c, 151, 30, 26, '255,214,150', 0.28);
      // what the neighbours get
      const a = s.last('howl');
      if (a.age < 2.1 && !(s.gag >= 0))
        for (let i = 0; i < 3; i++) {
          const k = (a.age * 0.8 + i / 3) % 1;
          P.arc(c, 78, 40, 6 + k * 22, PI + 0.32, PI * 1.5 + 0.12, 1.1, `rgba(235,244,255,${0.7 * (1 - k)})`);
        }
      // hot breath
      if (s.gag > 0.62)
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 1.6 + i / 3) % 1;
          P.glowAt(c, 97 + (i - 1) * 3, 53 + k * 7, 2 + k * 4, '255,255,255', 0.25 * (1 - k));
        }
    },
    dark(c, s) {
      // somebody is watching you from the sofa
      if (sin(s.t * 0.9) > -0.85)
        for (const x of [82, 92]) {
          P.glowAt(c, x, 44, 5, '190,255,210', 0.3);
          P.ell(c, x, 44, 1.5, 1.9, 'rgba(190,255,210,.75)');
        }
      P.glowAt(c, 32, 100, 4, '255,70,60', 0.5);
    },
    gag: { d: 3.8, say: ['It wasn’t him.', 'He was asked to guard the sofa. It put up a fight.'], sound: [[0.05, 'squeak'], [0.65, 'boing'], [2.2, 'woof'], [2.6, 'woof']] },
  });

  // The Pikes. Flooded in March. They decided to stay
  QH.flat('fish', {
    glow: [70, 190, 255],
    lamp: [120, 30, 150],
    pose(s, put) {
      if (s.gag >= 0) {
        // Mrs. Pike has seen you
        const k = s.gag;
        if (k < 0.86) put('kiss', k < 0.12 ? 0 : k < 0.40 ? 1 : k < 0.64 ? 2 : k < 0.75 ? 1 : 0);
        else put('dad', 2);
        if (k > 0.40) s.mem.lips = s.t;
        return;
      }
      // the evening edition; now and then a remark
      const g = s.last('glub'),
        n = s.next('glub');
      if (g.age < 0.55 || n.eta < 0.06) put('dad', 1);
      else if (g.age < 1.7) put('dad', 2);
      else if (floor(s.t) % 2) put('dad', 0);
      // up and down the room, one stroke to a beat
      const m = floor(s.beat) % 4;
      if (m) put('mum', m - 1);
      // once round the lamp in a bar
      const k = floor((s.beat / 4) * 6) % 6;
      if (k) put('kids', k - 1);
      if (floor(s.beat * 2) % 2) put('duck', 0);
    },
    air(c, s) {
      const t = s.t;
      // light from above, in soft planks
      for (let i = 0; i < 6; i++) {
        const x = i * 34 + sin(t * 0.3 + i) * 12 - 10,
          a = 0.035 + 0.018 * sin(t * 0.8 + i * 2);
        for (const w of [0, 2.5, 5]) P.poly(c, [x + w, 7, x + 14 - w, 7, x - 8 - w * 1.4, 122, x - 36 + w * 1.4, 122], `rgba(215,250,255,${a})`);
      }
      for (let i = 0; i < 6; i++) P.glowAt(c, 14 + i * 29 + sin(t * 0.7 + i * 2) * 8, 113 + sin(t + i) * 2, 8 + 3 * sin(t * 1.1 + i), '255,255,225', 0.22);
      // bubbles: his, theirs, the mouse's
      const bub = (x, y, r, a) => {
        P.glowAt(c, x, y, r * 1.5, '225,250,255', 0.35 * a);
        P.arc(c, x, y, r, 0, TAU, 0.6, `rgba(235,252,255,${0.85 * a})`);
        P.circ(c, x - r * 0.35, y - r * 0.35, r * 0.24, `rgba(255,255,255,${0.95 * a})`);
      };
      for (const q of s.list) {
        const age = t - q.at,
          his = q.e.k === 'glub';
        if (age < 0 || age > 2.6) continue;
        const sx = his ? 95 : 20 + h(q.i, 1, 1) * 128,
          sy = his ? 68 : 106;
        for (let i = 0; i < (his ? 3 : 4); i++) {
          const d = age - i * (his ? 0.16 : 0.09);
          if (d < 0) continue;
          const y = sy - d * 42;
          if (y > 9) bub(sx + sin(d * 7 + i) * 3 + i * 2, y, (his ? 3.4 - i * 0.7 : 1.3 + h(q.i, i, 2) * 1.6) * min(1, d * 6), 1);
        }
      }
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.33 + i / 2) % 1;
        bub(94.5 + sin(k * 9) * 1.2, 90 - k * 60, 0.9 * min(1, k * 8), min(1, (1 - k) * 4));
      }
      P.glowAt(c, 137, 48, 42, '255,236,170', 0.42);
      // hearts, and what stays on the window
      if (s.gag > 0.40)
        for (let i = 0; i < 5; i++) {
          const k = (s.gag - 0.40) * 1.9 - i * 0.1;
          if (k < 0 || k > 1) continue;
          const x = 60 + i * 12 + sin(k * 8 + i) * 3,
            y = 66 - k * 54 - (i % 2) * 6,
            r = 3.4 * min(1, k * 6);
          c.beginPath();
          c.moveTo(x, y + r);
          c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
          c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r);
          c.fillStyle = `rgba(255,96,130,${0.85 * min(1, (1 - k) * 4)})`;
          c.fill();
        }
      const l = s.mem.lips === undefined ? 0 : clamp(1 - (t - s.mem.lips) / 7, 0, 1);
      if (l > 0 && !(s.gag >= 0 && s.gag < 0.64)) {
        c.save();
        c.translate(83, 78);
        c.rotate(-0.26);
        for (const [k, a] of [[0.97, 0.18], [0.89, 0.56]]) {
          const up = [-13, 0.2, -9, -4.6, -4.4, -7.8, 0, -5.2, 4.4, -7.8, 9, -4.6, 13, 0.2, 6, -1.7, 0, -0.9, -6, -1.7],
            low = [-11.6, 1.6, -5.6, 0.9, 0, 1.9, 5.6, 0.9, 11.6, 1.6, 7.6, 6.6, 0, 9, -7.6, 6.6];
          for (const q of [up, low]) P.blob(c, q.map((v) => v * k), `rgba(226,32,74,${a * l})`);
        }
        // lipstick never prints evenly
        for (let i = -5; i <= 5; i++) {
          const x = i * 1.8,
            e = 1 - abs(i) / 7.5;
          P.seg(c, x, -2, x * 1.1, -2 - 3.4 * e, 0.45, `rgba(255,150,170,${0.26 * l})`);
          P.seg(c, x, 2.2, x * 1.06, 2.2 + 4.2 * e, 0.45, `rgba(255,150,170,${0.26 * l})`);
        }
        c.restore();
      }
    },
    dark(c, s) {
      P.glowAt(c, 90, 70, 76, '40,150,220', 0.3);
      // a fin goes past
      const x = ((s.t * 11) % 230) - 30,
        y = 62 + sin(s.t) * 6,
        w = sin(s.t * 4),
        col = 'rgba(11,33,64,.5)';
      P.blob(c, [x + 17, y, x + 10, y - 7, x - 2, y - 9, x - 13, y - 4 + w * 0.5, x - 26, y - 8 + w * 3, x - 23, y + w * 2, x - 26, y + 8 + w * 3, x - 13, y + 4 + w * 0.5, x - 2, y + 9, x + 10, y + 7], col);
      P.blob(c, [x + 5, y - 8, x - 2, y - 14, x - 10, y - 10 - w, x - 7, y - 6], col);
    },
    gag: { d: 4.4, say: ['Mwah.', 'Mrs. Pike is a hugger. Be glad of the glass.'], sound: [[0.1, 'bubble'], [0.55, 'boing'], [1.76, 'kiss'], [2.9, 'bubble'], [3.8, 'bubble']] },
  });

  // Vacant since 1974. Plays the one instrument you don't have to touch
  QH.flat('ghost', {
    glow: [170, 255, 214],
    lamp: [70, 56, 130],
    pose(s, put) {
      const flip = floor(s.t * 2) % 2;
      if (s.gag >= 0) {
        const g = s.gag * 4.2;
        if (g < 0.35) put('ghost', 0);
        else if (g < 1.5) put('ghost', 10);
        else if (g < 3.35) put('ghost', 11);
        else put('ghost', 12);
        // nobody was more surprised than his admirer
        if (g > 0.35 && g < 1.05) put('mini', 2);
        else if (g > 2) put('mini', flip);
        return;
      }
      const n = s.note(),
        m = n ? n.m : s.mem.m || 78;
      s.mem.m = (s.mem.m || 78) + (m - (s.mem.m || 78)) * 0.2;
      if (n) {
        // the higher the note, the nearer the hand
        const k = min(3, floor(clamp((s.mem.m - 70) / 22, 0, 0.99) * 4));
        put('ghost', 2 + k * 2 + flip);
      } else {
        const b = floor((sin(s.t * 1.4) + 1) * 1.499);
        if (b !== 1) put('ghost', b ? 1 : 0);
      }
      const w = floor(s.t) % 2;
      if (s.has('ghost') && s.up > 1.5) put('mini', w);
    },
    air(c, s) {
      const v = s.gag < 0 ? s.voice() : 0;
      P.glowAt(c, 66, 54 + sin(s.t * 1.4) * 3, 58, '214,255,232', 0.16 + 0.12 * v);
      P.glowAt(c, 104, 18, 30, '255,232,170', 0.22);
      // dust, which has the right of residence
      for (let i = 0; i < 9; i++) {
        const x = 14 + ((h(i, 8, 1) * 140 + s.t * (0.8 + h(i, 8, 2))) % 140),
          y = 20 + h(i, 8, 3) * 76 + sin(s.t * 0.5 + i * 2) * 4;
        P.circ(c, x, y, 0.35 + h(i, 8, 4) * 0.35, `rgba(255,250,220,${0.28 + 0.2 * sin(s.t * 0.9 + i)})`);
      }
      if (v > 0.05)
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.9 + i / 3) % 1;
          c.beginPath();
          c.arc(124, 38, 4 + k * 22, 0, TAU);
          c.lineWidth = 0.9;
          c.strokeStyle = `rgba(240,255,246,${0.6 * v * (1 - k)})`;
          c.stroke();
        }
      if (s.gag >= 0) {
        const g = s.gag * 4.2,
          a = g - 0.35;
        // here he is
        if (a > 0 && a < 0.45)
          for (let i = 0; i < 14; i++) {
            const q = (i / 14) * TAU + 0.2,
              r = 34 + a * 34;
            P.seg(c, 66 + cos(q) * r, 50 + sin(q) * r * 0.95, 66 + cos(q) * (r + 7), 50 + sin(q) * (r + 7) * 0.95, 1.3, `rgba(255,252,226,${0.85 * (1 - a / 0.45)})`);
          }
        if (g > 1.6 && g < 3.3) P.glowAt(c, 65, 58, 20, '255,120,140', 0.2 * sin(((g - 1.6) / 1.7) * PI));
      }
    },
    dark(c, s) {
      const a = 0.1 + 0.07 * sin(s.t * 0.7);
      P.glowAt(c, 68 + sin(s.t * 0.3) * 20, 56, 26, '190,255,226', a);
      // the other tenant is reading
      P.glowAt(c, 89, 102, 6, '255,190,90', 0.3);
    },
    gag: { d: 4.2, say: ['Boo.', 'Sorry. It has been a while.'], sound: [[0.35, 'boo'], [0.4, 'squeak'], [1.55, 'gasp'], [2, 'giggle'], [3.4, 'pop']] },
  });

  // Oriane Duval. Dinner for eight
  QH.flat('glasses', {
    glow: [226, 130, 190],
    lamp: [84, 40, 140],
    pose(s, put) {
      if (s.gag >= 0) {
        // she tastes the instrument
        put('lady', s.gag < 0.34 ? 8 : s.gag < 0.64 ? 9 : 10);
        s.mem.sw = 0;
        return;
      }
      const g = s.last('glass'),
        n = s.next('glass'),
        d = g.e ? g.e.d * QH.SIX : 0;
      // the hand is there just before the note, then goes round and round the rim while it sings
      if (n.eta < 0.16) put('lady', (n.e.glass % 4) * 2);
      else if (g.age < d + 0.3) put('lady', (g.e.glass % 4) * 2 + (floor(g.age * 3 + 0.5) % 2));
      s.mem.sw = g.e ? ease(g.age / 0.5) * clamp((d + 0.4 - g.age) / 0.5, 0, 1) : 0;
      s.mem.gx = g.e ? [36, 52, 116, 132][g.e.glass % 4] : 52;
    },
    air(c, s) {
      // candles are never quite still
      const f = (x, y, r, a) => P.glowAt(c, x + 0.5 * sin(s.t * 5 + x), y - 0.5 * abs(sin(s.t * 7 + x)), r * (1 + 0.10 * sin(s.t * 11 + x) + 0.07 * sin(s.t * 23 + x * 2)), '255,214,120', a);
      for (const x of [71.5, 96.5]) { f(x, 65, 5, 0.75); f(x, 65, 17, 0.42); }
      for (const [x, y] of [[66, 8.3], [71, 10.5], [80, 7], [88, 11], [97, 8.3], [101, 10.5]]) f(x, y, 5.5, 0.6);
      P.glowAt(c, 84, 60, 52, '255,214,150', 0.20 + 0.02 * sin(s.t * 12));
      P.glowAt(c, 84, 9, 40, '255,220,160', 0.24);
      // the note, standing on the glass
      const w = s.mem.sw || 0;
      if (w > 0.03) {
        P.glowAt(c, s.mem.gx, 69, 20, '255,190,236', 0.75 * w);
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 0.7 + i / 3) % 1;
          c.beginPath();
          c.ellipse(s.mem.gx, 62 - k * 15, 5.4 + k * 13, 1.4 + k * 3.4, 0, 0, TAU);
          c.lineWidth = 0.7;
          c.strokeStyle = `rgba(255,232,250,${0.7 * w * (1 - k)})`;
          c.stroke();
        }
      }
      // hic
      const k = (s.gag - 0.35) / 0.42;
      if (k > 0 && k < 1) {
        const u = 1 - (1 - k) * (1 - k),
          x = 84 + 24 * u + sin(k * 9) * 1.6,
          y = 47 - 26 * u,
          r = 1.5 + 6.2 * min(1, k * 2.2);
        P.glowAt(c, x, y, r * 1.6, '255,225,250', 0.45);
        P.arc(c, x, y, r, 0, TAU, 0.6, 'rgba(255,255,255,.85)');
        P.arc(c, x, y, r * 0.74, 3.5, 4.5, 0.8, 'rgba(255,190,235,.9)');
        P.arc(c, x, y, r * 0.74, 0.5, 1.2, 0.6, 'rgba(190,235,255,.8)');
        P.ell(c, x - r * 0.14, y + r * 0.34, r * 0.27, r * 0.2, 'rgba(110,30,84,.9)', -0.3);
        P.seg(c, x + r * 0.10, y + r * 0.30, x + r * 0.10, y - r * 0.46, 0.7, 'rgba(110,30,84,.9)');
        P.curve(c, [x + r * 0.10, y - r * 0.46, x + r * 0.34, y - r * 0.24, x + r * 0.36, y + r * 0.02], 0.7, 'rgba(110,30,84,.9)');
      } else if (k >= 1 && k < 1.18) {
        const q = (k - 1) / 0.18;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.2;
          P.seg(c, 108.6 + cos(a) * (7.5 + q * 3), 21 + sin(a) * (7.5 + q * 3), 108.6 + cos(a) * (9 + q * 5), 21 + sin(a) * (9 + q * 5), 0.8, `rgba(255,240,252,${0.9 * (1 - q)})`);
        }
      }
    },
    dark(c, s) {
      // two candles nobody blew out
      for (const x of [71.5, 96.5]) {
        P.glowAt(c, x, 66, 16 + sin(s.t * 6 + x), '255,176,90', 0.42);
        P.glowAt(c, x, 66, 3, '255,230,170', 0.6);
      }
    },
    gag: { d: 4, say: ['Hic.', 'That was an A flat. A good year.'], sound: [[0.15, 'clink'], [1.4, 'squeak'], [1.5, 'bubble'], [3.08, 'pop'], [3.15, 'giggle']] },
  });

  // The Okonkwos, married in 1961. The record skips, and they have learned where
  (() => {
    const heart = (c, x, y, r, col) => {
        c.beginPath();
        c.moveTo(x, y + r);
        c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.4, x, y - r * 0.45);
        c.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.7, y - r * 0.1, x, y + r);
        c.fillStyle = col;
        c.fill();
      },
      quaver = (c, x, y, a) => {
        const col = `rgba(255,244,210,${a})`;
        P.ell(c, x, y, 2.1, 1.6, col, -0.4);
        P.seg(c, x + 1.9, y - 0.6, x + 1.9, y - 8, 0.8, col);
        P.seg(c, x + 1.9, y - 8, x + 4.6, y - 6, 1, col);
      };

    QH.flat('gramophone', {
      glow: [255, 112, 72],
      lamp: [150, 44, 158],
      pose(s, put) {
        const sk = s.last('skip'),
          half = floor(s.t * 2 + 1e-6);
        // the horn breathes in time, and a mouse goes round on the record
        if (s.gag >= 0 ? s.gag < 0.07 : sk.age < 0.24) put('horn', 3);
        else {
          const j = (half + 1) % 4;
          if (j) put('horn', j - 1);
        }
        if (s.gag >= 0) {
          // at last: the scratch
          const k = s.gag * 5;
          if (k < 0.35) put('pair', 8);
          else if (k < 1.35) put('pair', 9);
          else if (k < 2.3) put('pair', 10);
          else if (k < 4.1) put('pair', 11);
          else if (k < 4.75) put('pair', 10);
          return;
        }
        // once round in a bar: down on the beat, up on the toes after it.
        // On the last bar of eight the needle jumps back, and so do they.
        if (sk.age < 1) put('pair', sk.age < 0.24 ? 8 : sk.age < 0.5 ? 0 : 1);
        else put('pair', half % 8);
      },
      air(c, s) {
        P.glowAt(c, 152, 44, 44, '255,226,150', 0.26 + 0.05 * exp(-(s.t % 1) / 0.25));
        if (s.gag >= 0) {
          const k = s.gag * 5 - 2.4;
          if (k > 0)
            for (let i = 0; i < 7; i++) {
              const q = k * 0.62 - i * 0.13;
              if (q <= 0 || q >= 1) continue;
              const x = 108 + (i % 2 ? 1 : -1) * (3 + i * 1.9) * (0.4 + q) + sin(q * 8 + i) * 2,
                y = 50 - q * 36,
                r = (2.1 + (i % 3) * 0.7) * min(1, q * 6),
                a = min(1, (1 - q) * 2.6);
              heart(c, x, y, r * 1.28, `rgba(255,240,214,${a})`);
              heart(c, x, y, r, `rgba(226,48,52,${a})`);
            }
          return;
        }
        if (s.note())
          for (let i = 0; i < 3; i++) {
            const k = (s.t * 0.36 + i / 3) % 1;
            quaver(c, 46 + k * 34 + sin(k * 7 + i) * 4, 26 - k * 12 + sin(s.t * 2 + i) * 2, 0.85 * sin(k * PI));
          }
      },
      dark() {},
      gag: { d: 5, say: ['The scratch.', 'They could buy a new record. They never will.'], sound: [[0, 'zip'], [0.4, 'slide', 1], [1.35, 'gasp'], [2.35, 'kiss'], [3.3, 'giggle']] },
    });
  })();

  // Nonna Pia has not been told when to stop
  QH.flat('knitter', {
    glow: [255, 170, 150],
    lamp: [142, 38, 142],
    pose(s, put) {
      // forward, back; and a stitch on every needle
      const r = sin(PI * s.t),
        up = s.last('needle').i % 2;
      const knit = () => {
        const k = r > 0.45 ? 3 + up : r < -0.45 ? 1 + up : up ? 0 : -1;
        if (k >= 0) put('nonna', k);
      };
      if (s.gag < 0) return knit();
      const g = s.gag * 5;
      if (g < 0.9) knit();
      else put('nonna', g < 2.75 ? 5 : 6);
      put('pile', g < 1.45 ? floor(s.t * 7) % 2 : g < 2.6 ? 2 : g < 3.4 ? 3 : g < 3.75 ? 2 : 3);
    },
    air(c, s) {
      P.glowAt(c, 150, 38, 46, '255,232,184', 0.3 + 0.015 * sin(s.t * 2));
      if (s.gag > 0.52)
        for (let i = 0; i < 5; i++) {
          const k = (s.gag - 0.52) / 0.42 - i * 0.13;
          if (k <= 0 || k >= 1) continue;
          const x = 56 + i * 3.4 + 3 * sin(k * 5 + i * 2),
            y = 72 - 34 * k,
            r = 1.9 + 0.6 * (i % 3),
            a = min(1, k * 6) * min(1, (1 - k) * 2.2);
          P.circ(c, x - r * 0.55, y, r * 0.72, `rgba(214,38,70,${a})`);
          P.circ(c, x + r * 0.55, y, r * 0.72, `rgba(214,38,70,${a})`);
          P.poly(c, [x - r * 1.2, y + r * 0.25, x + r * 1.2, y + r * 0.25, x, y + r * 1.75], `rgba(214,38,70,${a})`);
        }
    },
    dark(c, s) {
      P.glowAt(c, 150, 42, 16, '255,186,110', 0.12 + 0.02 * sin(s.t * 0.9));
    },
    gag: { d: 5, say: ['Ah. A knot.', 'It fits, so it stays.'], sound: [[0.1, 'squeak'], [0.8, 'gasp'], [1.45, 'pop'], [2.6, 'meow'], [3.5, 'purr']] },
  });

  // Mrs. Adeyemi. The roof leaks in E flat; she conducts
  QH.flat('leak', {
    glow: [150, 190, 255],
    lamp: [108, 34, 142],
    pose(s, put) {
      const drip = (k) => (e) => e.pot === k,
        sits = () => put('duck', s.last(drip(0)).age < 0.2 ? 2 : 3);
      s.mem.tip = [154.4, 34.2];
      if (s.gag >= 0) {
        const g = s.gag * 4.4;
        s.mem.duck = g > 1.3;
        if (g > 0.12) put('duck', g < 1.05 ? 0 : g < 1.3 ? 1 : g < 1.55 ? 2 : floor(g * 2.6) % 2 ? 3 : 2);
        if (g > 0.3 && g < 1.75) {
          put('lady', 4);
          s.mem.tip = [160.6, 41];
        } else if (g >= 1.75 && g < 4.1) put('lady', 5);
        return;
      }
      // He is staying
      if (s.mem.duck) sits();
      const l = s.last('drip'),
        n = s.next('drip');
      if (l.age < 0.4) {
        put('lady', 1 + l.e.pot);
        s.mem.tip = [
          [148.8, 30.4],
          [154.4, 33.3],
          [159.6, 38.6],
        ][l.e.pot];
      } else if (n.eta < 0.34) put('lady', 0);
    },
    air(c, s) {
      P.glowAt(c, 154, 54, 42, '255,232,170', 0.24);
      const g = s.gag * 4.4,
        T = s.mem.tip || [154.4, 34.2],
        drop = (x, y, long) => {
          P.blob(c, [x, y - 2.6 - long, x + 1.5, y, x, y + 1.7, x - 1.5, y], 'rgba(206,234,252,.88)');
          P.circ(c, x - 0.45, y + 0.2, 0.42, 'rgba(255,255,255,.95)');
        },
        bead = (x, y, n) => P.ell(c, x, y, 0.8 + 0.4 * n, 0.8 + 1.2 * n, 'rgba(206,234,252,.85)');
      const busy = s.gag >= 0 && g < 1.4,
        POTS = [
          [24, s.mem.duck ? 13 : 18, s.mem.duck ? 91 : 101.5, 7],
          [56, 17, 110, 9],
          [148, 17.5, 110.5, 11],
        ];
      POTS.forEach(([x, y0, y1, w], k) => {
        if (k === 0 && busy) return;
        const nx = s.next((e) => e.pot === k),
          l = s.last((e) => e.pot === k),
          fall = 0.42;
        if (k < 2) {
          if (nx.eta < fall) {
            const q = 1 - nx.eta / fall;
            drop(x, y0 + (y1 - y0) * q * q, 3 * q);
          } else bead(x, y0, clamp(1.4 - nx.eta, 0, 1));
        } else {
          // this one goes by way of the umbrella
          if (nx.eta < fall) {
            const q = 1 - nx.eta / fall;
            drop(T[0] - q * 0.8, T[1] + 1 + (y1 - T[1]) * q * q, 3 * q);
          } else if (nx.eta < 1.1) {
            const q = (1.1 - nx.eta) / (1.1 - fall);
            bead(lerp(x, T[0], q), 21.8 + (T[1] - 21.8) * q ** 1.7, 0.4 + 0.5 * q);
          } else if (nx.eta < 1.2) drop(x, lerp(21.8, y0, (nx.eta - 1.1) / 0.1), 0);
          else bead(x, y0, clamp(2.2 - nx.eta, 0, 1));
        }
        if (l.age < 0.7) {
          const a = 1 - l.age / 0.7,
            X = k === 2 ? 153 : x;
          c.beginPath();
          c.ellipse(X, y1, min(w, 2 + l.age * 14), min(w, 2 + l.age * 14) * 0.2, 0, 0, TAU);
          c.lineWidth = 0.8;
          c.strokeStyle = `rgba(230,246,255,${0.8 * a})`;
          c.stroke();
          for (let i = -2; i <= 2; i++) P.circ(c, X + i * (1 + l.age * (7 + (i & 1) * 4)), y1 - (i % 2 ? 60 : 44 - abs(i) * 6) * l.age * (1 - l.age * 1.6) - 1, (i % 2 ? 1.1 : 0.7) * a, 'rgba(226,244,255,.92)');
        }
      });
      if (s.gag >= 0) {
        // plaster first
        const a = g - 0.12;
        if (a > 0 && a < 1.2)
          for (let i = 0; i < 9; i++) {
            const t = a - h(i, 5, 1) * 0.4;
            if (t > 0 && t < 0.8) P.circ(c, 24 + (h(i, 5, 2) - 0.5) * 20 + (h(i, 5, 3) - 0.5) * 9 * t, 12 + 150 * t * t, 0.6 + h(i, 5, 4) * 0.7, 'rgba(240,232,212,.9)');
          }
        // then the bath
        const b = g - 1.3;
        if (b > 0 && b < 0.8)
          for (let i = 0; i < 18; i++) {
            const u = (i + 0.5) / 18 - 0.5,
              up = (1 - abs(u) * 1.1) * (46 + h(i, 6, 1) * 58),
              r = (0.8 + h(i, 6, 2) * 1.1) * (1 - b);
            P.ell(c, 24 + u * (52 + h(i, 6, 3) * 34) * b, 99 - up * b + 135 * b * b, r, r * 1.35, 'rgba(214,240,255,.9)');
          }
      }
    },
    dark(c, s) {
      const k = (s.t % 2.4) / 0.5;
      if (k < 1) P.ell(c, 24, 17 + 84 * k * k, 0.9, 2, 'rgba(190,215,255,.5)');
      else if (k < 2.2) P.arc(c, 24, 101, 2 + (k - 1) * 4, PI * 1.1, PI * 1.9, 0.5, `rgba(190,215,255,${0.32 * (1 - (k - 1) / 1.2)})`);
    },
    gag: { d: 4.4, say: ['Quack.', 'Upstairs would like it back.'], sound: [[0, 'creak'], [0.2, 'squeak'], [0.75, 'squeak'], [1.05, 'pop'], [1.3, 'splash'], [1.6, 'squeak'], [2, 'giggle']] },
  });

  // Commander Yates (ret.), calling Reykjavik
  QH.flat('morse', {
    glow: [255, 150, 66],
    lamp: [102, 62, 132],
    pose(s, put) {
      const b = s.last('beep'),
        f = s.last('faraway'),
        len = (q) => (q.e ? q.e.d * QH.SIX : 0);
      const down = b.age < len(b),
        hear = f.age < len(f),
        listening = f.age < 3 || s.next('faraway').eta < 0.8;
      s.mem.down = down;
      s.mem.hear = hear;
      s.mem.n = (s.mem.n || 0) + ((down ? 1 : hear ? 0.7 : 0.08) - (s.mem.n || 0)) * 0.3;
      if (s.gag >= 0) {
        // the man in Reykjavik turns out to be a puffin
        const k = s.gag;
        if (k < 0.95) put('puffin', k < 0.16 || k > 0.88 ? 0 : k < 0.56 ? 1 : 2);
        if (k > 0.1 && k < 0.94) put('man', k < 0.42 ? 6 : 7);
        return;
      }
      // sending: he leans over on every beat, and the key goes down with every dot and dash
      if (!listening) {
        const side = floor(s.t) % 2;
        if (down) put('man', side ? 2 : 0);
        else if (side) put('man', 1);
        return;
      }
      // listening: a hand on the headphones, and his eyebrows spell it out
      put('man', hear ? 4 + (floor(f.i / 2) % 2) : 3);
    },
    air(c, s) {
      const { hear, n } = s.mem,
        down = s.mem.down && s.gag < 0;
      // valves warm up with the signal
      for (let i = 0; i < 4; i++) P.glowAt(c, 128 + i * 8.5, 52, 7 + n * 6, '255,150,60', 0.16 + n * 0.5);
      P.glowAt(c, 141, 53, 34, '255,140,50', 0.08 + n * 0.16);
      for (const [x, v] of [
        [129.4, down ? n : 0.08],
        [153.5, hear ? n * 1.3 : 0.08]
      ]) {
        const a = lerp(-0.85, 0.85, min(1, v));
        P.glowAt(c, x, 69, 8, '255,200,120', 0.12 + 0.3 * v);
        P.seg(c, x, 73, x + sin(a) * 6.4, 73 - cos(a) * 6.4, 0.7, '#a82a1a');
      }
      // the two ends of the line
      P.glowAt(c, 48.7, 30.6, down ? 10 : 4, '255,90,60', down ? 0.9 : 0.2);
      P.glowAt(c, 39.8, 22.3, hear ? 10 : 4, '255,240,170', hear ? 0.95 : 0.15);
      // dots and dashes on their way up the aerial, or down it
      if (s.gag < 0)
        for (const q of s.list) {
          const age = s.t - q.at,
            k = age / 2.1;
          if (k < 0 || k > 1) continue;
          const out = q.e.k === 'beep',
            u = out ? k : 1 - k,
            x = lerp(97, 156, u),
            y = lerp(77, 26, u) - 12 * sin(u * PI) + sin(q.i + age * 4) * 1.2,
            w = q.e.d > 1 ? 2.6 : 0.01,
            al = 0.85 * sin(k * PI);
          P.glowAt(c, x, y, 4.5, '255,220,140', al * 0.5);
          P.seg(c, x - w, y, x + w, y, 1.7, `rgba(255,${out ? 236 : 250},${out ? 180 : 225},${al})`);
        }
      // tea
      for (let i = 0; i < 2; i++) {
        const k = (s.t * 0.3 + i / 2) % 1;
        P.glowAt(c, 112.4 + sin(k * 6 + i) * 1.6, 77 - k * 14, 1.6 + k * 3.4, '255,250,240', 0.4 * (1 - k) * min(1, k * 5));
      }
      P.glowAt(c, 44, 76, 20, '255,200,110', 0.14 + 0.03 * sin(s.t * 9) + 0.02 * sin(s.t * 23));
    },
    dark(c, s) {
      P.glowAt(c, 136.5, 52, 8, '255,140,50', 0.5 + 0.06 * sin(s.t * 1.3));
      P.circ(c, 136.5, 52, 0.8, '#ffc070');
    },
    gag: { d: 4.2, say: ['So that’s him.', 'They had both pictured somebody taller.'], sound: [[0, 'rattle'], [0.6, 'honk'], [1.1, 'gasp'], [2.3, 'paper']] },
  });

  // P. Lovelock, page 412. The detective is still in the bath
  QH.flat('novelist', {
    glow: [190, 232, 120],
    lamp: [122, 58, 128],
    pose(s, put) {
      // pages that did not work out
      const b = min(3, floor(s.up / 30));
      if (b > 0) put('balls', b - 1);
      if (s.gag >= 0) {
        const g = s.gag * 4.4;
        put('man', g < 0.3 ? 8 : g < 1.45 ? 9 : g < 1.95 ? 10 : g < 2.2 ? 9 : g < 4.05 ? 10 : 8);
        return;
      }
      // The carriage creeps along as the line fills and flies home after the bell
      const cr = s.last('carriage'),
        di = s.last('ding');
      if (cr.age < 0.42) return put('man', 7);
      if (di.age < 0.52) return put('man', 6);
      const key = s.last((e) => e.k === 'key' || e.k === 'space'),
        line = ((s.t / (QH.BAR * 2)) % 1) * (48 / 42);
      if (key.e) put('man', min(2, floor(line * 3)) * 2 + (key.i % 2));
    },
    air(c, s) {
      P.glowAt(c, 124, 64, 36, '238,255,190', 0.3);
      for (let i = 0; i < 3; i++) {
        const k = (s.t * 0.3 + i / 3) % 1;
        P.glowAt(c, 124 + sin(k * 6 + i * 2) * 1.5, 71 - k * 15, 1.7 + k * 3, '255,255,240', 0.36 * (1 - k) * min(1, k * 5));
      }
      const di = s.last('ding');
      if (s.gag < 0 && di.age < 0.4) {
        // the bell
        for (let i = 0; i < 5; i++) {
          const a = -2.5 + i * 0.45,
            r = 4 + di.age * 16;
          P.seg(c, 117 + cos(a) * r, 65 + sin(a) * r, 117 + cos(a) * (r + 2.4), 65 + sin(a) * (r + 2.4), 0.8, `rgba(255,236,170,${0.9 * (1 - di.age / 0.4)})`);
        }
      }
      if (s.gag >= 0) {
        // bath water, and what comes with it
        const g = s.gag * 4.4;
        for (let i = 0; i < 12; i++) {
          const t = g - 0.2 - (i % 6) * 0.42;
          if (t < 0 || t > 1.9) continue;
          const r = 1.3 + h(i, 3, 1) * 2.4,
            x = 96 + h(i, 3, 2) * 24 + sin(t * 3 + i) * 2.4,
            y = 52 - t * (14 + h(i, 3, 3) * 10),
            a = min(1, t * 5) * min(1, (1.9 - t) * 4);
          P.circ(c, x, y, r, `rgba(210,240,255,${0.16 * a})`);
          P.arc(c, x, y, r, 0, TAU, 0.35, `rgba(255,255,255,${0.6 * a})`);
          P.arc(c, x, y, r * 0.68, -2.7, -1.7, 0.55, `rgba(255,255,255,${0.9 * a})`);
        }
        const t = g - 0.25;
        if (t > 0 && t < 0.7)
          for (let i = 0; i < 9; i++) {
            const u = (i + 0.5) / 9 - 0.5;
            P.ell(c, 106 + u * 72 * t, 52 - (40 - abs(u) * 34) * t + 92 * t * t, 1 * (1 - t), 1.4 * (1 - t), 'rgba(214,240,255,.9)');
          }
      }
    },
    dark(c, s) {
      // the lamp is still warm, and somebody is still in the bath
      P.glowAt(c, 124, 62, 9, '150,240,140', 0.13);
      for (let i = 0; i < 2; i++) {
        const k = (s.t * 0.13 + i / 2) % 1;
        P.arc(c, 106 + sin(k * 9 + i) * 2, 62 - k * 30, 1.2 + i * 0.5, 0, TAU, 0.4, `rgba(200,240,220,${0.32 * sin(k * PI)})`);
      }
    },
    gag: { d: 4.4, say: ['Do you mind?', 'He has been in there since chapter two.'], sound: [[0, 'bubble'], [0.25, 'splash'], [0.4, 'gasp'], [1.45, 'squeak'], [2.2, 'squeak'], [4.05, 'bubble']] },
  });

  // Teodor Blum knows one nocturne. Somebody else in the flat knows it, too
  QH.flat('piano', {
    glow: [255, 196, 96],
    lamp: [104, 30, 138],
    pose(s, put) {
      // the metronome goes all the way over between two beats
      const w = sin(PI * s.t);
      if (abs(w) > 0.35) put('tick', w < 0 ? 0 : 1);
      if (s.gag >= 0) {
        const g = s.gag * 4.6;
        if (g > 0.15) put('mouse', g < 0.6 ? 0 : g < 1.5 ? 1 : g < 2.3 ? 2 : g < 2.9 ? 1 : g < 3.6 ? 2 : g < 4.2 ? 1 : 0);
        put('man', g < 0.15 ? 3 : g < 1.7 ? 6 : 7 + (floor(s.t * 7) % 2));
        return;
      }
      const bass = (e) => e.hand === 0 && e.v > 0.4,
        one = (e) => e.hand === 0 && e.v > 0.5,
        tune = (e) => e.hand === 1;
      // both hands up before the bar, and down with it
      if (s.next(one).eta < 0.36) return put('man', 4);
      if (s.last(one).age < 0.3) return put('man', 5);
      if (s.next(tune).eta < 0.16) return put('man', 1);
      if (s.next(bass).eta < 0.2) return put('man', 0);
      const b = floor(s.beat);
      if (b === 0) put('man', 3);
      else if (b === 2) put('man', 2);
    },
    air(c, s) {
      [[98.1, 34.4], [104, 30.2], [110, 36.4]].forEach(([x, y], i) => {
        const f = 0.5 + 0.5 * sin(s.t * (9 + i * 2.3) + i * 2) * sin(s.t * 5.1 + i);
        P.glowAt(c, x + 0.4 * sin(s.t * 6 + i), y - 0.6, 7 + 2 * f, '255,222,140', 0.42 + 0.2 * f);
      });
      P.glowAt(c, 104, 31, 48, '255,200,110', 0.17 + 0.035 * sin(s.t * 11) * sin(s.t * 3.7));
      // applause is only polite with flowers
      if (s.gag > 0.62)
        for (let i = 0; i < 7; i++) {
          const k = (s.gag - 0.62 - i * 0.03) / 0.2;
          if (k <= 0 || k >= 1) continue;
          const x = lerp(84 + h(i, 1) * 8, 120 + h(i, 2) * 14, k),
            y = lerp(60, 38 + h(i, 3) * 4, k) - 60 * k * (1 - k),
            a = min(1, (1 - k) * 5);
          P.circ(c, x, y, 1.5, `rgba(232,78,92,${a})`);
          P.circ(c, x + 0.6, y - 0.5, 0.7, `rgba(255,176,170,${a * 0.9})`);
          P.seg(c, x - 0.8, y + 1.2, x - 2.2, y + 3.6, 0.7, `rgba(90,130,60,${a * 0.9})`);
        }
    },
    dark(c, s) {
      P.glowAt(c, 104, 32, 10, '255,170,80', 0.3 + 0.05 * sin(s.t * 7) * sin(s.t * 2.3));
    },
    gag: { d: 4.6, say: ['The real maestro.', 'He only turns the pages.'], sound: [[0.1, 'squeak'], [0.65, 'tada'], [1.0, 'gasp'], [1.9, 'clink'], [2.6, 'squeak']] },
  });

  // The Sørensen twins. First to eleven, two clear points
  QH.flat('pingpong', {
    glow: [120, 236, 214],
    lamp: [84, 16, 146],
    pose(s, put) {
      const M = s.mem;
      if (s.gag >= 0) {
        const g = s.gag * 4.6;
        put('left', g < 0.35 ? 1 : g < 0.75 ? 2 : 3);
        put('right', g < 0.52 ? 0 : g < 1.7 ? 5 : g < 2.3 ? 6 : g < 3 ? 5 : g < 3.4 ? 6 : g < 3.9 ? 5 : 4);
        if (g > 0.4) put('cat', 1);
        // straight in, and out again when he has thought about it
        M.ball = g < 0.35 ? [lerp(58, 53.5, g / 0.35), lerp(56, 77, g / 0.35), 0] : g < 0.52 ? [lerp(54, 139.8, (g - 0.35) / 0.17), lerp(77, 68.6, (g - 0.35) / 0.17), 0] : g > 3.9 ? [139.8 - 62 * (g - 3.9), 68.6 - 34 * (g - 3.9) + 130 * (g - 3.9) * (g - 3.9), 0] : null;
        return;
      }
      // Where the ball is follows from the hits on either side of it.
      const bk = (e) => e.k === 'bat' || e.k === 'table' || e.k === 'floor',
        a = s.last(bk),
        b = s.next(bk);
      const spot = (q) => {
        if (!q) return null;
        if (q.k === 'bat') return [q.side ? 114.5 : 53.5, 77];
        if (q.k === 'table') return [q.side ? 108 : 60, 84];
        return q.side ? [lerp(144, 164, clamp((q.g - 18) / 5, 0, 1)), 114.5] : [lerp(24, 4, clamp((q.g - 12) / 10, 0, 1)), 114.5];
      };
      const A = spot(a.e),
        B = spot(b.e);
      M.ball = null;
      if (A && B) {
        const T = a.age + b.eta,
          p = clamp(a.age / T, 0, 1),
          low = a.e.k === 'floor' || b.e.k === 'floor',
          k = low ? 30 * T * T * 4 : a.e.k === 'bat' ? 26 : 11;
        M.ball = [lerp(A[0], B[0], p), lerp(A[1], B[1], p) - k * 4 * p * (1 - p) * (a.e.k === 'floor' ? min(1, T * 2.2) : 1), low ? 0 : 1];
      }
      if (M.ball) put('cat', M.ball[0] < 84 ? 0 : 1);
      const miss = a.e && a.e.k === 'floor';
      for (const k of [0, 1]) {
        const f = (e) => e.k === 'bat' && e.side === k,
          nx = s.next(f),
          la = s.last(f),
          me = k ? 'right' : 'left';
        if (miss) put(me, a.e.side === k ? 4 : 3);
        else if (la.age < 0.24) put(me, 2);
        else if (nx.eta < 0.42) put(me, 1);
        else if (sin(TAU * s.t + k * PI) > 0) put(me, 0);
      }
    },
    air(c, s) {
      P.glowAt(c, 40, 13, 34, '255,240,200', 0.2);
      P.glowAt(c, 128, 13, 34, '255,240,200', 0.2);
      const b = s.mem.ball;
      if (b) {
        if (b[2]) {
          // its shadow on the table
          c.save();
          c.translate(b[0], 86.2);
          c.scale(1, 0.32);
          P.glowAt(c, 0, 0, 4.6, '8,40,30', 0.55 * clamp(1 - (84 - b[1]) / 40, 0.25, 1));
          c.restore();
        }
        const r = 2.7,
          g = c.createRadialGradient(b[0] - 0.9, b[1] - 1, 0.2, b[0], b[1], r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.6, '#fdf6e6');
        g.addColorStop(1, '#d9c9b4');
        c.fillStyle = g;
        c.beginPath();
        c.arc(b[0], b[1], r, 0, TAU);
        c.fill();
      }
      // The score, which nobody remembers starting.
      const games = floor(s.bar / 8) - floor(s.since / QH.BAR / 8),
        odd = floor(s.bar / 8) % 2,
        L1 = 4085 + ((games + 1 - odd) >> 1),
        R1 = 4085 + ((games + odd) >> 1);
      c.font = '700 14px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,196,96,.35)';
      c.fillText(String(L1), 70.6, 24.9, 23);
      c.fillText(String(R1), 97.8, 24.9, 23);
      c.fillStyle = '#ffdc92';
      c.fillText(String(L1), 70.4, 24.5, 23);
      c.fillText(String(R1), 97.6, 24.5, 23);
    },
    dark(c, s) {
      // the scoreboard is never switched off
      P.glowAt(c, 75, 11.5, 6, '255,212,90', 0.26);
      P.glowAt(c, 93, 11.5, 6, '255,120,84', 0.26);
    },
    gag: { d: 4.6, say: ['In!', 'The umpire saw it quite clearly.'], sound: [[0.35, 'clink'], [0.52, 'pop'], [0.9, 'giggle'], [2.3, 'gasp'], [3.9, 'pop']] },
  });

  // Miss Achterberg talks to them. Lately it is more of a conversation
  (() => {
    // one path, so that a half transparent cloud has no seams
    const puffs = (c, x, y, k, col) => {
      c.beginPath();
      for (const [a, b, r] of [[-8, 1, 4.6], [-3, -3, 6], [4, -2, 5.4], [9, 1.4, 4], [1, 2, 5], [-4, 2.4, 4.2], [6, 2.6, 4]]) {
        c.moveTo(x + (a + r) * k, y + b * k);
        c.arc(x + a * k, y + b * k, r * k, 0, TAU);
      }
      c.fillStyle = col;
      c.fill();
    };

    QH.flat('plants', {
      glow: [150, 255, 140],
      lamp: [96, 30, 150],
      pose(s, put) {
        // the shelf likes this one
        if (s.t % 1 < 0.5) put('shelf', floor(s.t) % 2);
        if (s.gag >= 0) {
          const k = s.gag * 5.6;
          if (k < 0.35) put('her', 0), put('trap', 0);
          else if (k < 5.35) put('her', k < 1.05 ? 6 : k < 2 ? 7 : k < 2.9 ? 8 : k < 3.6 ? 9 : 10);
          return;
        }
        const n = s.next('spray'),
          l = s.last('spray');
        if (n.eta < 0.34) put('her', 0), put('trap', 0);
        else if (l.age < 0.2) put('her', 1), put('trap', 0);
        else if (l.age < 0.67) put('trap', 1);
        else if (l.age < 1.17) put('her', 4), put('trap', l.i % 2 ? 3 : 2);
        else put('her', [2, 5, 3][l.i % 3]);
      },
      air(c, s) {
        P.glowAt(c, 136, 58, 40, '255,120,210', 0.14);
        P.glowAt(c, 80, 14, 40, '255,240,190', 0.22);
        if (s.gag >= 0) {
          const k = s.gag * 5.6 - 2.95;
          if (k <= 0) return;
          // its own weather
          const q = 1 - exp(-k * 2.2),
            a = min(1, k * 5) * min(1, (2.65 - k) * 2.5),
            x = lerp(97, 107, q) + sin(k * 3) * 1.2,
            y = lerp(58, 34, q),
            z = lerp(0.35, 1.05, min(1, k * 1.7));
          if (a <= 0) return;
          if (k > 1)
            for (let i = 0; i < 9; i++) {
              const f = (k * 1.9 + QH.hash(i, 3)) % 1,
                dx = x - 8 + i * 2.1;
              P.seg(c, dx, y + 5 + f * 13, dx - 0.4, y + 7.4 + f * 13, 0.8, `rgba(214,242,255,${0.9 * a * min(1, (k - 1) * 3) * (1 - f * f)})`);
            }
          puffs(c, x, y + 1.3 * z, z, `rgba(176,204,226,${a})`);
          puffs(c, x, y, z, `rgba(252,254,255,${a})`);
          return;
        }
        const l = s.last('spray');
        if (l.age < 0.75)
          for (let i = 0; i < 26; i++) {
            const a = QH.hash(l.i, i, 1) - 0.5,
              d = 0.25 + 0.75 * QH.hash(l.i, i, 2),
              q = 1 - exp(-l.age * 7);
            P.circ(c, 91 + d * 25 * q, 52.5 + (a * 24 + 6) * q * d + l.age * l.age * 22, 0.55 + 0.45 * QH.hash(l.i, i, 3), `rgba(236,255,255,${0.95 * (1 - l.age / 0.75)})`);
          }
      },
      dark(c, s) {
        P.glowAt(c, 136, 58, 36, '255,90,200', 0.2 + 0.03 * sin(s.t));
      },
      gag: { d: 5.6, say: ['Burp.', 'She has never been so proud.'], sound: [[0.35, 'pop'], [0.5, 'gasp'], [2.05, 'bubble'], [2.95, 'burp'], [3.9, 'giggle']] },
    });
  })();

  // Big Anselm. Hot water since two o'clock
  QH.flat('shower', {
    glow: [206, 255, 232],
    lamp: [78, 18, 148],
    pose(s, put) {
      if (s.gag >= 0) {
        // sculpture first, then the unveiling. The duck gets one too
        put('man', s.gag < 0.46 ? 6 + (floor(s.t * 7) % 2) : 8);
        if (s.gag > 0.60) put('duck', 2);
        return;
      }
      const n = s.note(),
        v = s.voice(),
        right = sin((s.t * PI) / 2) > 0 ? 1 : 0;
      // long notes open up: small mouth first, then the arm goes out
      const big = n && n.d > 0.45 && n.age > 0.10 && v > 0.45;
      put('man', v < 0.10 ? right : (big ? 4 : 2) + right);
      if (v > 0.1) {
        // (in the small pose to the left his elbow is over the duck's head: it listens)
        if (floor(s.t * 7) % 2 && (big || right)) put('duck', 0);
      } else if (floor(s.beat) % 2) put('duck', 1);
    },
    air(c, s) {
      // water, from the rose to the foam
      for (let i = 0; i < 5; i++) P.glowAt(c, 116.3, 31 + i * 10, 7 + i * 1.6, '235,255,250', 0.16);
      for (let i = 0; i < 39; i++) {
        const q = (s.t * 2.2 + i * 0.37) % 1,
          k = (i % 13) - 6,
          x = 116 + k * 1.15,
          x2 = 116.5 + k * 2.1,
          y = 25.5 + q * 48;
        P.seg(c, lerp(x, x2, q), y, lerp(x, x2, q + 0.14), y + 6.5, 0.4, `rgba(244,255,255,${(0.3 + 0.2 * (i % 2)) * min(1, (1 - q) * 5)})`);
      }
      for (let i = 0; i < 5; i++) {
        const k = (s.t * 2.1 + i / 5) % 1;
        P.glowAt(c, 107 + i * 4.6, 77 - k * 3, 2 + k * 3, '255,255,255', 0.4 * (1 - k));
      }
      // steam
      for (let i = 0; i < 8; i++) {
        const k = (s.t * 0.09 + i / 8) % 1;
        P.glowAt(c, 36 + i * 15 + sin(s.t * 0.5 + i) * 7, 82 - k * 78, 15 + k * 14, '255,255,255', 0.34 * sin(k * PI));
      }
      // a soap bubble for every note he is proud of
      for (const q of s.list) {
        if (!q.e.notes) continue;
        for (let k = 0; k < q.e.notes.length; k++) {
          const age = s.t - q.t0 - q.e.notes[k].g * QH.SIX;
          if (age < 0 || age > 2.4 || q.e.notes[k].d * QH.SIX < 0.4) continue;
          const u = h(q.i, k, 5),
            x = 66 + u * 74 + sin(age * 2.4 + k) * 3,
            y = 76 - age * 26,
            r = (1.6 + u * 1.7) * min(1, age * 5),
            a = min(1, (2.4 - age) * 5);
          P.glowAt(c, x, y, r * 1.5, '255,240,250', 0.4 * a);
          P.arc(c, x, y, r, 0, TAU, 0.4, `rgba(255,255,255,${0.75 * a})`);
          P.arc(c, x, y, r * 0.68, 0.3, 1.3, 0.5, `rgba(255,170,212,${0.8 * a})`);
          P.circ(c, x - r * 0.36, y - r * 0.4, r * 0.22, `rgba(255,255,255,${0.95 * a})`);
        }
      }
      P.glowAt(c, 61, 15, 44, '255,240,205', 0.32);
      if (s.gag > 0.46) {
        // ta-daa
        for (let i = 0; i < 7; i++) {
          const k = (s.gag * 3.4 + i * 0.29) % 1,
            a = -PI / 2 + (i - 3) * 0.36,
            x = 95 + cos(a) * 34,
            y = 44 + sin(a) * 36,
            r = 2.6 * sin(k * PI);
          P.glowAt(c, x, y, r * 2.4, '255,255,235', 0.8 * sin(k * PI));
          P.seg(c, x - r, y, x + r, y, 0.4, 'rgba(255,255,255,.8)');
          P.seg(c, x, y - r, x, y + r, 0.4, 'rgba(255,255,255,.8)');
        }
      }
    },
    dark(c, s) {
      // the pipes are still warm, and the duck keeps watch
      P.glowAt(c, 134, 70, 20, '255,150,80', 0.3);
      P.glowAt(c, 57, 79, 13, '255,214,80', 0.36 + 0.05 * sin(s.t * 1.3));
    },
    gag: { d: 3.8, say: ['Voilà.', 'He had it in 1983 as well. It was hair, then.'], sound: [[0.05, 'squeak'], [0.55, 'squeak'], [1.1, 'squeak'], [1.75, 'tada'], [2.4, 'squeak'], [2.8, 'giggle']] },
  });

  // Uncle Bela. You turned his light on. He did not notice
  QH.flat('snorer', {
    glow: [255, 240, 170],
    lamp: [92, 14, 150],
    pose(s, put) {
      // in for one bar, out for the next
      const ph = (s.t / (QH.BAR * 2)) % 1,
        inh = ph < 0.5,
        br = inh ? ease(ph / 0.46) : 1 - ease((ph - 0.5) / 0.4);
      s.mem.br = br;
      s.mem.ph = ph;
      let n = br > 0.88 ? 3 : br < 0.10 ? 0 : -1;
      if (n < 0) n = inh ? (br < 0.34 ? 1 : br < 0.58 ? -1 : 2) : br > 0.5 ? 4 : 5;
      const k = s.gag;
      // while the sheep is in the air everything holds its breath, even the clocks
      if (k > 0.22 && k < 0.60) return put('leap', k < 0.34 ? 0 : k < 0.48 ? 1 : 2);
      if (n >= 0) put('bela', n);
      // drrrring, drrrring
      if (s.beat % 1 < 0.72) put('clocks', floor(s.t * 14) % 2);
      if (k >= 0) put('sheep', k < 0.4 ? 0 : 1);
    },
    air(c, s) {
      const br = s.mem.br || 0,
        ph = s.mem.ph || 0;
      // the feather goes up and down like the tide
      const fy = lerp(63, 27, 1 - br) + sin(s.t * 3) * 1.4,
        fx = 46 + sin(s.t * 1.9) * 5;
      c.save();
      c.translate(fx, fy);
      c.rotate(0.5 * sin(s.t * 1.9));
      P.blob(c, [-6.5, 0, -2, -2.5, 5, -1.5, 7.5, 0, 5, 1.7, -2, 2.1], 'rgba(255,255,255,.94)');
      P.blob(c, [-6, 0.4, -2, 1.2, 5, 0.9, 5, 1.7, -2, 2.1], 'rgba(150,160,190,.35)');
      for (let i = 0; i < 5; i++) P.seg(c, -3 + i * 2, 0.1, -4 + i * 2, i % 2 ? 1.5 : -1.7, 0.25, 'rgba(150,150,170,.5)');
      P.seg(c, -9, 0.5, 6, 0, 0.45, 'rgba(190,176,150,.95)');
      c.restore();
      if (ph < 0.5)
        for (let i = 0; i < 3; i++) {
          const k = clamp(ph * 2.2 - i * 0.24, 0, 1);
          if (k <= 0 || k >= 1) continue;
          const x = 54 + i * 9 + k * 12,
            y = 62 - k * 30,
            z = 3.4 + i * 1.7;
          P.path(c, [x, y, x + z, y, x, y + z * 1.2, x + z, y + z * 1.2], 1.4, `rgba(82,62,118,${0.8 * sin(k * PI)})`);
        }
      else
        for (let i = 0; i < 3; i++) {
          // whew
          const k = clamp((ph - 0.5) * 3 - i * 0.18, 0, 1);
          if (k > 0 && k < 1) P.glowAt(c, 46 + i * 2 + k * 10, 70 - k * 20, 3 + k * 7, '255,255,255', 0.5 * sin(k * PI));
        }
      if (!(s.gag > 0.22 && s.gag < 0.60) && s.beat % 1 < 0.72)
        for (const [x, k] of [[109.5, 0], [129, 1], [148.5, 2]])
          for (const d of [-1, 1]) {
            const a = 0.35 + 0.35 * sin(s.t * 40 + k + d);
            for (const r of [11.5, 13.6]) P.arc(c, x, 29, r, d > 0 ? -1.15 : PI + 0.45, d > 0 ? -0.45 : PI + 1.15, 0.7, `rgba(176,62,44,${a})`);
          }
      P.glowAt(c, 86, 13, 50, '255,246,210', 0.34);
    },
    dark(c, s) {
      // luminous hands, all three of them wrong
      for (const [x, a, b] of [[109.5, 2.6, 0.6], [129, 0.4, 2.1], [148.5, 1.2, 4.4]]) {
        const w = floor(s.t * 14) % 2 && s.beat % 1 < 0.72 ? 0.5 : 0;
        P.glowAt(c, x + w, 32, 9, '150,255,190', 0.22);
        P.seg(c, x + w, 32, x + w + cos(a) * 4, 32 + sin(a) * 4, 0.8, 'rgba(180,255,205,.6)');
        P.seg(c, x + w, 32, x + w + cos(b) * 5.4, 32 + sin(b) * 5.4, 0.6, 'rgba(180,255,205,.6)');
      }
    },
    gag: { d: 4, say: ['One.', 'He has been on one since nine o’clock.'], sound: [[0.1, 'squeak'], [0.86, 'boing'], [1.4, 'slide', 1], [2.4, 'thud'], [2.75, 'squeak']] },
  });

  // Lou Marchetti believes the flat below is empty
  QH.flat('tap', {
    glow: [255, 236, 170],
    lamp: [84, 14, 140],
    pose(s, put) {
      const any = () => true,
        big = (e) => e.k === 'heel' && e.v > 0.8,
        n = s.next(any),
        l = s.last(any);
      if (s.gag >= 0) {
        const g = s.gag * 4.8;
        put('lou', g < 0.22 ? 4 : g < 2.5 ? 7 : 8);
        // the shoe knows the number by heart
        if (g > 0.22) put('shoe', g < 0.62 || s.next(big).eta < 0.2 ? 0 : 1 + (l.i % 2));
        return;
      }
      // Every foot rises before its own beat, and lands on it.
      const nb = s.next(big),
        lb = s.last(big);
      if (lb.age < 0.3) return put('lou', 5);
      if (nb.eta < 0.26 && l.age > 0.07) return put('lou', 4);
      if (l.age < 0.1) return put('lou', l.e.foot);
      if (n.e && n.eta < 0.17) return put('lou', 2 + n.e.foot);
      if (l.age < 0.34) return put('lou', l.e.foot);
      // nothing to do for half a second: good evening
      if (s.bar % 4 === 1 && s.beat < 1) put('lou', 6);
    },
    air(c, s) {
      P.glowAt(c, 84, 13, 46, '255,248,214', 0.26);
      const l = s.last(() => true),
        hit = l.age < 0.16 && s.gag < 0 ? 1 - l.age / 0.16 : 0;
      if (hit > 0 && l.e) {
        const H = l.e.k === 'heel' && l.e.v > 0.8;
        for (const x of H ? [71, 103] : [l.e.foot ? 103 : 71])
          for (let i = -2; i <= 2; i++) if (i) P.seg(c, x + i * 4.4, 113.4, x + i * (5.4 + 4.4 * (1 - hit)), 113.4 - (3 - abs(i)) * (H ? 5.4 : 3.6) * (1.2 - 0.5 * hit), 1.0, `rgba(255,250,226,${0.85 * hit})`);
        if (H) for (let i = 0; i < 6; i++) P.glowAt(c, 87 + (i - 2.5) * 9, 114 - (1 - hit) * 3, 5 + 5 * (1 - hit), '255,240,214', 0.32 * hit);
      }
      // somebody underneath is knocking
      const k = s.other('broom', 'thud', 0.22);
      if (k > 0.08) for (let i = 0; i < 6; i++) P.glowAt(c, 58 + (h(i, 7) - 0.5) * 20, 110 - (1 - k) * (5 + 9 * h(i, 8)), 2 + 3 * (1 - k), '255,244,220', 0.7 * k);
      if (s.gag > 0.13) {
        const a = s.pulse(() => true, 0.12);
        for (let i = -1; i <= 1; i += 2) P.seg(c, 130 + i * 9, 113, 130 + i * 12.5, 113 - 4 * a, 1, `rgba(255,250,226,${0.8 * a})`);
        if (s.gag < 0.52) {
          // it has been a long week for that sock
          const u = 1 - ((s.t * 1.3) % 1);
          for (let i = 0; i < 2; i++) P.curve(c, [111 + i * 5, 86 - (1 - u) * 6, 113 + i * 5, 83 - (1 - u) * 6, 111 + i * 5, 80 - (1 - u) * 6, 113 + i * 5, 77 - (1 - u) * 6], 0.8, `rgba(190,220,140,${0.6 * u})`);
        }
      }
    },
    dark(c, s) {
      // asleep with both shoes on
      P.glowAt(c, 80, 113, 6, '255,232,190', 0.16);
      P.glowAt(c, 90, 113, 6, '255,232,190', 0.12);
    },
    gag: { d: 4.8, say: ['The shoe goes on.', 'He always said it had talent.'], sound: [[0.05, 'boing'], [0.25, 'slide', 1], [0.62, 'thud'], [1.0, 'gasp'], [2.6, 'giggle']] },
  });

  // Milo, aged six. Should be asleep. Has a torch, a blanket and a toy piano
  (() => {
    const quaver = (c, x, y, col) => {
      P.ell(c, x, y, 2, 1.5, col, -0.4);
      P.seg(c, x + 1.8, y - 0.6, x + 1.8, y - 7.6, 0.8, col);
      P.seg(c, x + 1.8, y - 7.6, x + 4.4, y - 5.6, 1, col);
    };

    QH.flat('tent', {
      glow: [255, 206, 100],
      lamp: [84, 84, 96],
      pose(s, put) {
        if (s.gag >= 0) {
          // there is a dinosaur in there
          const k = s.gag * 5.4;
          if (k < 0.45) put('milo', 4);
          else if (k < 3.1) put('milo', (k > 1.2 && k < 1.75) || (k > 2.05 && k < 2.75) ? 7 : 6);
          else if (k < 5.25) put('milo', k < 4.25 ? 8 : 9);
          return;
        }
        const l = s.last('toypiano'),
          n = s.next('toypiano'),
          m = s.mem;
        if (l.e && l.e.oops && l.age < 0.45) return put('milo', 4);
        // nothing to play for a while: what did the wall just say?
        if (l.age > 0.62 && l.age + n.eta > 1.1) {
          m.big = l.i + 1;
          return put('milo', n.eta < 0.36 ? 2 : 5);
        }
        if (l.i === m.big && l.age < 0.4) return put('milo', 3);
        if (l.e) put('milo', l.i % 2);
      },
      air(c, s) {
        P.glowAt(c, 90, 76, 74, '255,204,110', 0.13 + 0.015 * sin(s.t * 5));
        if (s.gag >= 0) {
          // very quietly
          const k = s.gag * 5.4;
          for (const [t0, x0] of [[1.2, 113], [2.05, 118]]) {
            const q = (k - t0) / 1.15;
            if (q <= 0 || q >= 1) continue;
            c.save();
            c.translate(x0 + q * 7, 41 - q * 15);
            c.rotate(-0.12 + 0.05 * sin(k * 14));
            c.font = 'italic 8px "Sorts Mill Goudy", Georgia, serif';
            c.textAlign = 'center';
            c.fillStyle = `rgba(255,240,196,${min(1, q * 6) * min(1, (1 - q) * 2.5)})`;
            c.fillText('roar', 0, 0);
            c.restore();
          }
          return;
        }
        const l = s.last('toypiano');
        if (!l.e) return;
        if (l.e.oops && l.age < 0.45) {
          const col = 'rgba(96,40,24,.85)';
          P.seg(c, 82, 52, 85.6, 47.6, 1.3, col);
          P.seg(c, 86, 57.4, 91, 55.4, 1.3, col);
          return;
        }
        if (l.age < 1.2) {
          const k = l.age / 1.2;
          quaver(c, 103 + (l.i % 4) * 5 + sin(k * 6) * 3, 38 - k * 20, `rgba(255,238,178,${min(1, l.age * 12) * (1 - k * k)})`);
        }
      },
      dark(c, s) {
        const q = s.t % 9;
        for (const [x, y] of [[31, 11], [62, 13], [110, 15], [127, 27]]) P.circ(c, x, y, 1.2, 'rgba(180,240,160,.35)');
        // asleep, except when nobody is looking
        if (q < 0.7) P.glowAt(c, 88, 78, 44, '255,206,100', 0.3 * sin((q / 0.7) * PI));
      },
      gag: { d: 5.4, say: ['Roar. Quietly.', 'Dinosaurs should be asleep by eight.'], sound: [[0.4, 'paper'], [1.2, 'snore', 39], [3.1, 'pop'], [4.25, 'giggle']] },
    });
  })();

  // Concha Reyes practises into the wardrobe, out of consideration
  QH.flat('trumpet', {
    glow: [255, 138, 60],
    lamp: [54, 20, 150],
    pose(s, put) {
      if (s.gag >= 0) {
        const g = s.gag * 4.6;
        // one good one, and somebody opens the door from the inside
        put('concha', g < 0.12 ? 0 : g < 0.6 ? 5 + (floor(g * 10) % 2) : g < 1.75 ? 7 : 8);
        if (g > 0.55 && g < 4.25) put('cat', g < 0.7 ? 0 : g < 2.3 ? 1 : g < 3.6 ? 2 : 1);
        return;
      }
      const n = s.note();
      if (n) {
        const k = n.m < 69 ? 0 : n.m < 74 ? 1 : 2;
        // the coats go flat on every note, then flap
        put('concha', 1 + k * 2 + (n.age < 0.24 ? 0 : floor((n.age - 0.24) * 4) % 2 ? 0 : 1));
      } else {
        // a breath, if there is another one coming
        let eta = 9;
        for (const q of s.list) for (const m of q.e.notes || []) if (q.t0 + m.g * QH.SIX > s.t) eta = min(eta, q.t0 + m.g * QH.SIX - s.t);
        // or she lifts it, thinks of the neighbours, and lowers it again
        if (eta < 0.42 || (eta > 1.6 && s.bar % 2 && s.beat > 1 && s.beat < 2.2)) put('concha', 0);
      }
      // Somebody would like a word
      if (s.bar % 4 === 3 && s.beat > 0.5 && s.beat < 2.6) put('cat', 0);
    },
    air(c, s) {
      P.glowAt(c, 47, 17, 46, '255,232,170', 0.26);
      const v = s.gag < 0 ? s.voice() : s.gag * 4.6 < 0.6 ? 1 : 0,
        n = s.note();
      if (v > 0.1) {
        // it comes out of the bell and into the wool
        const y = n ? [64, 50, 37][n.m < 69 ? 0 : n.m < 74 ? 1 : 2] : 37;
        for (let i = 0; i < 3; i++) {
          const k = (s.t * 1.7 + i / 3) % 1;
          P.arc(c, 101 + k * 15, y, 4 + k * 9, -0.75, 0.75, 1.1 * (1 - k) + 0.3, `rgba(255,240,200,${0.62 * v * (1 - k) * min(1, k * 6)})`);
        }
        // moths and fluff
        for (let i = 0; i < 7; i++) {
          const k = (s.t * 0.55 + i / 7) % 1;
          P.circ(c, 106 + h(i, 4, 1) * 16 + k * 16, y + 6 - k * 24 + (h(i, 4, 2) - 0.5) * 26 + sin(k * 9 + i) * 2, 0.5 + h(i, 4, 3) * 0.6, `rgba(255,244,220,${0.75 * v * (1 - k) * min(1, k * 5)})`);
        }
      }
    },
    dark(c, s) {
      // two small moons in the wardrobe. They blink
      const k = s.t % 5.2,
        o = k < 0.16 ? 0.12 : 1;
      P.glowAt(c, 147, 52, 9, '222,240,130', 0.12);
      for (const x of [144.4, 149.6]) P.ell(c, x, 52, 1.15, 1.25 * o, 'rgba(222,240,130,.5)');
    },
    gag: { d: 4.6, say: ['Not a fan.', 'He only moved in there for the quiet.'], sound: [[0.1, 'honk'], [0.6, 'creak'], [0.8, 'meow'], [1.05, 'gasp'], [2.5, 'meow'], [4.2, 'creak'], [4.35, 'thud']] },
  });
})(typeof window !== 'undefined' ? window : globalThis);
