/* Each pair shares a little stage business, whichever friend arrived first.
   Blocking is in a 590 x 350 proscenium. A third friend joins a game of catch. */
(() => {
  'use strict';
  const { PI, TAU, sin, cos, abs, min, smooth, bounce } = Fort;
  const lines = {
    '01': ['Catch the carrot!', 'Łap marchewkę!'],
    '02': ['One cup, two noses.', 'Dwa nosy, jedna filiżanka.'],
    '03': ['A feather for my snout!', 'Piórko na nos!'],
    '04': ['A yo-yo made of yarn.', 'Jojo z włóczki.'],
    12: ['A bubble big enough for a bunny.', 'Bańka w sam raz dla królika.'],
    13: ['A parasol for long ears.', 'Parasolka na długie uszy.'],
    14: ['Hop aboard the snail!', 'Wsiadamy na ślimaka!'],
    23: ['A shower of little stars.', 'Deszczyk z gwiazdek.'],
    24: ['A swing for a snail!', 'Huśtawka dla ślimaka!'],
    34: ['A tail makes a wonderful sail.', 'Ogon to świetny żagiel.'],
    moon: ['Who threw the moon?', 'Kto rzucił księżycem?']
  };
  Fort.pair = (cast, t) => {
    const key =
      cast.length === 3
        ? 'moon'
        : cast
            .map((a) => a.id)
            .sort()
            .join('');
    return { key, start: t, caption: lines[key], hit: -9, spinAt: -9, token: null, landed: 0 };
  };
  Fort.blocking = (story, L, cast, t, bx, by) => {
    const key = story.key,
      span = L.base - L.top;
    const s = min(span / 357, (L.W * (L.small ? 0.9 : 0.79)) / 595) * (1 + (0.2 * (by - L.mid)) / span);
    const x = L.W * 0.5 + (bx - L.W * 0.5) * (L.small ? 0.1 : 0.24),
      y = L.mid + 13 + (by - L.mid) * 0.32;
    const age = t - story.start,
      a = age * 2.15,
      bump = bounce(t - story.hit, 11, 2.1);
    const positions = {};
    const set = (id, X, Y, k, flip = false, lean = 0) => (positions[id] = { X: x + X * s, Y: y + Y * s, k: k * s, flip, lean });
    const ids = cast.map((a) => a.id).sort();
    const flight = abs(sin(a)),
      wide = key === 'moon';
    let X = -76 * cos(a),
      Y = -19 - 79 * flight,
      rotate = sin(a) * 0.58;
    if (wide) {
      ids.forEach((id, i) => set(id, (i - 1) * 191, 43 - abs(sin(a + i)) * 14, 0.49, i === 2, 0.06 * cos(a + i)));
      X = -142 * cos(a);
      Y = -45 - 70 * flight;
    } else {
      const [l, r] = ids;
      const dip = 8 * cos(a);
      set(l, -158, 30 + dip, 0.7, false, 0.08 * cos(a));
      set(r, 153, 29 - dip, 0.76, true, -0.085 * cos(a));
      switch (key) {
        case '02':
          X = -61 * cos(a) - 4;
          Y = -42 - 62 * flight - 19 * cos(a + PI);
          break;
        case '04':
          X = -23 + sin(a) * 24;
          Y = -9 + 77 * cos(a);
          rotate = -cos(a) * 3;
          break;
        case '12':
          X = -121 + sin(a * 0.7) * 21;
          Y = -36 + cos(a * 1.1) * 34 - 38 * bump;
          set(2, 135, 38, 0.85, true, 0.07 * sin(a));
          set(1, X, Y + 8, 0.51, false, sin(a * 0.74) * 0.22 + bump * 0.34);
          break;
        case '13':
          X = -132 + sin(a) * 21;
          Y = -93 + cos(a) * 25;
          set(1, X, Y + 123, 0.68, false, 0.08 * sin(a));
          set(3, 110, 27, 0.88, true, 0.04 * cos(a));
          rotate = sin(a) * 0.1;
          break;
        case '14':
          X = sin(a * 0.53) * 76;
          Y = 35 + 6 * sin(2 * a);
          set(4, X, Y + 18, 0.93, false, -0.04 * cos(a));
          set(1, X - 20, Y - 104 - abs(sin(a * 1.8)) * (10 + 42 * abs(bump)), 0.47, false, -0.1 * cos(a));
          X -= 19;
          Y -= 112;
          break;
        case '23':
          X = -2 + cos(a) * 58;
          Y = -95 + 31 * sin(2 * a);
          break;
        case '24':
          set(2, -125, 34, 0.86, false, 0.02 * cos(a));
          X = 123 + sin(a) * 42;
          Y = 42 + cos(a * 2) * 9 - 10 * bump;
          set(4, X, Y, 0.61, true, -sin(a) * 0.2);
          break;
        case '34':
          X = sin(a * 0.55) * 56;
          Y = sin(a) * 12 - 24 * bump;
          set(3, X - 50, Y - 19, 0.76, false, 0.09 * sin(a));
          set(4, X + 86, Y + 27, 0.46, false, 0.07 * sin(a));
          break;
      }
    }
    const token = { x: x + X * s, y: y + (Y + (key === '34' ? 83 : 0)) * s, r: (key === '34' ? 74 : 52) * s };
    story.token = age > 0.5 ? token : null;
    return { s, x, y, X, Y, positions, key, rotate, age, bump, a };
  };
  Fort.sceneProp = (p, act, things, story, front) => {
    const { c, place, end, oval, line, path, star, box, glow } = p;
    const { s, x, y, key, rotate, X, Y, age, bump, a } = act;
    const plum = '#482344',
      gold = '#ffd664',
      rose = '#ee6848',
      pool = '#25878d';
    if (key === '14') return;
    place(x, y, 0, s);
    c.globalAlpha = smooth(0.3, 0.83, age);
    if (!front && key === '24') {
      line('M20 -45 Q39 -125 127 -100 L' + (X - 50) + ' ' + (Y + 56) + ' h94 L127 -100', plum, 3.8);
      for (let i = 0; i < 3; i++) star(127 + (i - 1) * 23, -102 + abs(i - 1) * 9, i === 1 ? 20 : 9, rose, 5, a * 0.45, 0.5, plum, 2);
      box(X - 56, Y + 54, 114, 10, 5, plum);
      star(20, -45, 15, rose, 5, a);
    }
    if (!front && key === '04') line('M-34 -21 Q-10 -119 ' + X + ' ' + Y, plum, 2.5);
    if (!front && key === '12') {
      glow(X, Y, 117, 116, '#fffbed9c', '#ffffe0b0', '#ffb96a00');
      for (let j = 0; j < 4; j++) oval(-37 - j * 18, -53 + 12 * cos(a + j), 5 + j * 3, 5 + j * 3, '#fffddd6a', 0, '#bc5c44', 2);
    }
    if (!front && key === '13') line('M' + X + ' ' + (Y + 7) + ' v112', plum, 5);
    if (!front) {
      end();
      return;
    }
    if (key === '34') {
      for (let j = 0; j < 3; j++) {
        const w = sin(a + j) * 20;
        line('M' + (w - 214) + ' ' + (Y + 116 + j * 11) + ' q70 9 184 2 t211 2', '#a942396d', 4);
      }
      place(X, Y, 0.05 * sin(a));
      path('M-163 53 L169 53 Q143 115 68 116 H-80 Q-139 116 -163 53', plum);
      line('M-154 61 H161', gold, 4);
      for (let i = -2; i <= 2; i++) star(i * 46, 88, 10, gold, 5, a / 3);
      line('M140 57 V-43', plum, 5);
      path('M141 -42 Q169 -64 201 -46 L191 -34 L203 -19 Q163 -31 141 -13Z', rose, plum, 3);
      star(171, -38, 11, gold);
      end();
      end();
      return;
    }
    const spin = (1 - smooth(0, 1.08, age - story.spinAt)) * TAU;
    place(X, Y, rotate + spin, 1 + 0.32 * bump);
    if (key === '12') {
      oval(0, 0, 85, 87, '#fff4d22b', 0, '#b65143b0', 3);
      oval(0, 0, 81, 83, null, 0, '#fffada', 4);
      line('M-66 -30 Q-58 -52 -32 -65 M44 58 l12 -11', '#fff', 7);
      star(71, -42, 17, '#ffffe6', 4, a, 0.26);
    } else if (key === '13') {
      path('M-96 6 Q-21 -81 96 6 Q64 -5 46 8 Q27 -6 0 11 Q-19 -5 -41 8 Q-58 -6 -96 6', rose, plum, 4);
      path('M-45 5 Q-29 -21 0 -36 Q36 -19 46 5 Q23 -5 0 9 Q-14 -5 -45 5', gold);
      oval(0, -38, 7, 7, pool, 0, plum, 3);
    } else if (key === '01') {
      path('M-4 49 Q-43 -28 -1 -26 Q43 -27 -4 49', rose, plum, 3);
      for (let i = -1; i <= 1; i++) oval(i * 9, -37, 6, 16, pool, i * 0.62, plum, 2.4);
      line('M-17 -11 l17 1 M6 1 l9 2 M-9 13 l9 2', plum, 3);
    } else if (key === '02' || key === '04') {
      c.drawImage(things[key === '02' ? 2 : 4], -60, -43, 120, 87);
    } else if (key === '03') {
      place(0, 0, 0.4);
      path('M-5 34 Q-50 -43 -3 -59 Q37 -37 -5 34Z', pool, plum, 3.5);
      oval(-6, -32, 13, 16, gold);
      oval(-6, -32, 7, 10, plum);
      line('M-8 51 L-4 -21', plum, 3.3);
      end();
    } else if (key === '23') {
      for (let i = 0; i < 8; i++) {
        const b = i * 0.79 + a * 0.67;
        star(sin(b) * 45, cos(b) * 22, i % 2 ? 7 : 13, rose, 5, b, 0.54, plum, 2);
      }
      star(0, 0, 24, gold, 5, a, 0.58, plum, 3);
    } else if (key === 'moon') {
      path('M9 -37 C-24 -20 -10 32 34 15 A39 39 0 1 1 9 -37Z', gold, plum, 3.5);
      line('M-26 -4 q4 8 11 0 M-19 10 q4 7 11 2', plum, 2.8);
      star(16, -9, 16, rose, 5, a, 0.55, plum, 2);
    }
    end();
    end();
  };
})();
