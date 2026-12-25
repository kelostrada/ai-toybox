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
