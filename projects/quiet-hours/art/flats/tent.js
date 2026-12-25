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
