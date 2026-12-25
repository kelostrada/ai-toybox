/* There are toys in the margins too. The stitches remember a finger trail,
   and each cushion has a pocket for a small, rather theatrical visitor. */
(() => {
  'use strict';
  const { PI, TAU, sin, cos, abs, clamp, min, max, hypot, mix, smooth, bounce, foley } = Fort;
  Fort.corners = (p, scatter, say) => {
    const { c, path, line, oval, star, place, end, ramp } = p;
    const thread = '#ffe891',
      floss = '#f5b556',
      blue = '#121331',
      ink = '#44223d';
    const trails = [],
      tucks = [];
    let mouse = null,
      next = 0,
      lastDab = -1,
      switches = 0,
      rain = -10,
      flock = [],
      flit = 0,
      mode = 0;
    function reset(t) {
      mouse = null;
      next = t + 8;
      flock = [];
      flit = t;
      mode = 0;
      switches = 0;
      rain = t - 10;
      lastDab = -1;
      trails.length = 0;
      tucks.length = 0;
    }
    function peek(t, L, side) {
      const s = min(1.02, L.W / 930);
      mouse = { s, x: side === 1 ? L.W * 0.144 : L.W * 0.856, y: L.base + 42, side, start: t, hit: t - 3, count: 0 };
      next = t + 18 + 13 * Math.random();
    }
    function hit(x, y, t, L, scene, drag) {
      if (!drag) {
        for (const m of flock) {
          if (hypot(x - m.x, y - m.y) < 44) {
            scatter(x, y, 13, 'heart');
            m.hit = t;
            foley.effect('flit');
            say('A moth in mittens!', 'Ćma w rękawiczkach!');
            return true;
          }
        }
        if (mouse && hypot(x - mouse.x, y - mouse.y) < 82 * mouse.s) {
          const m = mouse;
          m.hit = t;
          m.start = max(t - 1.6, m.start);
          const j = m.count++ % 3;
          foley.effect('squeak', j);
          scatter(m.x, m.y - 44, 10, 'heart');
          say(
            ...[
              ['Who squeaked?', 'Kto pisnął?'],
              ['A very tall hat!', 'Ale wysoki kapelusz!'],
              ['A snack for the star.', 'Przekąska dla gwiazdy.']
            ][j]
          );
          return true;
        }
      }
      const cord = scene.cords.find((o) => abs(x - o.x) < 57 && y > o.y - 46 && y < o.y + 146);
      const bulb = scene.bulbs.find((o) => hypot(x - o.x, y - o.y - 15) < (drag ? 53 : 47));
      if (bulb || cord) {
        const trim = bulb || cord;
        if (!drag || t - trim.hit > 0.26 || !trim.hit) {
          trim.hit = t;
          if (bulb) {
            const j = scene.bulbs.indexOf(bulb);
            foley.effect('lamp', j, j / scene.bulbs.length);
            if (++switches % 5 === 0) {
              rain = t;
              say('A pocketful of suns.', 'Cała kieszeń słoneczek.');
              scene.bulbs.forEach((v, i) => {
                v.wave = t + abs(i - j) * 0.072;
              });
            } else if (!drag) say('A little sun!', 'Małe słoneczko!');
          } else {
            peek(t, L, cord.side);
            foley.effect('zip');
            say('A whiskery visitor!', 'Gość z wąsikami!');
          }
          scatter(trim.x, trim.y + 20, 10);
        }
        return true;
      }
      if (!drag && y > L.base - 93 && y < L.base + 24 && (x < L.W * 0.18 || x > L.W * 0.82)) {
        peek(t, L, x < L.W / 2 ? 1 : -1);
        foley.effect('puff');
        scatter(x, y, 13, 'puff');
        say('Someone in the pillow!', 'Ktoś siedzi w poduszce!');
        return true;
      }
      return false;
    }
    function dab(x, y, t, L, drag) {
      if (!drag || t - lastDab >= 0.04) {
        const last = trails[trails.length - 1];
        const gap = last ? hypot(last.x - x, last.y - y) : 0;
        if (drag && gap < 6) return;
        const u = clamp(y / L.base),
          sx = L.W * (0.25 * (1 - u) ** 2 + 0.294 * (1 - u) * u + 0.213 * u * u);
        const seam = abs(min(x, L.W - x) - sx) < 34 && y < L.base;
        trails.push({ x, y, t, join: drag && gap < 195, seam });
        if (trails.length > 74) trails.shift();
        if (!drag || t - lastDab > 0.2 || (seam && !last?.seam)) {
          tucks.push({ x, y, t, seam });
          if (tucks.length > 6) tucks.shift();
          if (seam) {
            foley.effect('zip');
            say('Pull the golden thread.', 'Pociągnij złotą nitkę.');
          } else if (!drag) foley.effect('puff');
        }
        lastDab = t;
      }
    }
    function folds(t, L) {
      while (tucks.length && t - tucks[0].t > 1.3) tucks.shift();
      for (const pin of tucks) {
        const { x, y, seam } = pin,
          age = t - pin.t,
          dist = age * 188;
        if (seam) {
          for (let j = 0; j < 20; j++) {
            const Y = y + (j - 9.5) * 23;
            if (Y < L.top || Y > L.base) continue;
            const u = Y / L.base,
              sx = L.W * (0.25 * (1 - u) ** 2 + 0.294 * (1 - u) * u + 0.213 * u * u);
            const k = 1 - smooth(8, 81, abs(dist - abs(Y - y)));
            if (k > 0) star(x < L.W / 2 ? sx : L.W - sx, Y, k * 13, thread, 4, 0.1, 0.36);
          }
        }
        const ring = (1 - age / 1.3) ** 2;
        c.globalAlpha = clamp(ring);
        oval(x, y, dist * 0.93 + 10, dist * 0.62 + 6, null, 0.11, '#ffee99be', 4);
        for (let i = 0; i < 11; i++) {
          const angle = (TAU * i) / 11 + 0.22;
          place(x, y, angle, 0.45 + 0.6 * ring + 0.15 * cos(i), 0.56 + 0.21 * sin(i));
          const edge = 109 + 25 * cos(i * 12);
          path('M0 0 L' + edge + ' -19 L' + (edge + 24) + ' 11Z', ramp(1, 0, edge, 0, '#812f593f', '#411e3b00'));
          line('M4 3 Q34 5 ' + edge + ' 12', ramp(0, 0, edge, 0, '#ffe9b680', '#ffcc7100'), 4);
          end();
        }
        c.globalAlpha = 1;
      }
    }
    function guest(t, L) {
      if (t >= next) peek(t, L, mode++ % 2 ? -1 : 1);
      const m = mouse;
      if (!m) return;
      const age = t - m.start,
        k = smooth(0, 0.66, age) * (1 - smooth(6.7, 7.6, age));
      if (age > 7.6) {
        mouse = null;
        return;
      }
      const jump = bounce(t - m.hit, 15, 2.77),
        hat = m.count > 0 ? (m.count - 1) % 3 : 0;
      m.y = L.base + 83 * m.s - k * m.s * (205 + abs(jump) * 35 + 6 * sin(3.9 * t));
      place(m.x, m.y, 0.075 * sin(t * 4) + 0.27 * jump, m.s * m.side, m.s);
      const blush = '#e97865';
      line('M-34 61 C-94 78 -92 -4 -66 12 C-52 24 -85 31 -91 -4', ink, 6);
      oval(0, 67, 48, 60, blue);
      oval(8, 73, 28, 40, '#e2af85');
      for (const j of [-1, 1]) {
        oval(j * 32, -28, 24, 24, ink, 0, floss, 2);
        oval(j * 32, -27, 15, 16, blush);
      }
      path('M-37 -9 C-46 -51 21 -49 33 -21 Q44 -6 67 0 Q57 27 9 28 Q-34 38 -37 -9Z', blue, floss, 2.3);
      if (t % 3.8 < 0.19 || jump > 0.1) line('M8 -8 q8 -10 17 0', thread, 3.8);
      else {
        oval(16, -9, 8, 9, thread);
        oval(18, -8, 5, 6, blue);
        oval(19, -11, 2, 2, '#fffadf');
      }
      oval(65, 0, 7, 6, blush);
      oval(2, 7, 10, 5, '#c3544c');
      for (let j = -1; j < 2; j++) line('M47 6 l31 ' + (j * 7 + 6), thread, 1.8);
      line('M27 13 q9 10 18 2', thread, 2.5);
      if (hat === 1) {
        place(-5, -36, -0.14 + 0.15 * sin(t * 6));
        path('M-25 0 L2 -57 L26 0Z', '#e76e54', ink, 2.7);
        line('M-21 -10 l29 -26 M-5 -3 l20 -18', thread, 5);
        star(2, -56, 13, thread);
        end();
      }
      place(19, 43, -0.32 + sin(t * 6) * 0.3 + 1.6 * jump);
      oval(15, 0, 28, 10, blue);
      if (hat === 2) {
        path('M24 7 L52 -25 L76 8Z', floss, ink, 3);
        oval(46, 0, 4, 4, ink);
        oval(56, -9, 3, 3, ink);
      } else {
        oval(36, -1, 12, 10, blush);
        for (let j = -1; j < 2; j++) oval(42, j * 6, 7, 3, blush, j * 0.42);
      }
      end();
      end();
    }
    function trail(t, L, flutter) {
      while (trails.length && t - trails[0].t > 1.48) trails.shift();
      for (let i = 0; i < trails.length; i++) {
        const pt = trails[i],
          { x, y } = pt,
          last = trails[i - 1];
        const age = t - pt.t;
        c.globalAlpha = 1 - smooth(0.35, 1.48, age);
        if (last && pt.join) {
          c.setLineDash([8, 6]);
          line('M' + last.x + ' ' + last.y + ' L' + x + ' ' + y, thread, 3);
          c.setLineDash([]);
        }
        if (!pt.join || i % 4 === 0) star(x, y, 7 + 4 * sin(age * 7), thread, 4, 0.12, 0.34);
      }
      c.globalAlpha = 1;
      if (rain > 0 && t - rain < 3.2) {
        for (let j = 0; j < 30; j++) {
          const f = clamp((t - rain - j * 0.038) / 2);
          star(
            (((j * 193) % 673) / 673) * L.W + 27 * cos(j + 4 * t),
            mix(L.top, L.base, f),
            sin(PI * f) * (9 + (j % 8)),
            j % 2 ? thread : '#fff1d6',
            5,
            t + j
          );
        }
      }
      if (t > flit + 14) {
        flit = t;
        flock = [0, 1, 2].map((j) => ({ j, hit: -10 }));
      }
      if (t - flit > 10) flock = [];
      for (let m of flock) {
        const { j, hit } = m;
        m.x = L.W * ((t - flit) * 0.13 - 0.11) - j * 48 + 120 * bounce(t - hit, 6, 1);
        m.y = L.mid + sin(t * 3 + j) * 46 + 30 * j - 160 * bounce(t - hit, 5, 1.3);
        flutter(m.x, m.y, 0.64 + 0.16 * j);
      }
    }
    return { reset, hit, dab, folds, guest, trail };
  };
})();
