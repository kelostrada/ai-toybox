/* Quiet Hours: one window.

   Each window keeps its own picture and repaints it when it has a reason to.
   Asleep: whatever hangs there, the sash, the frost, and what little can be
   made out behind. Awake: the sash goes up and the room is a stage. */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, floor, min, max, exp } = Math;
  const W = 168,
    H = 122;

  const sheet = (w, hh) => {
    const k = document.createElement('canvas');
    k.width = Math.max(1, Math.ceil(w));
    k.height = Math.max(1, Math.ceil(hh));
    return k;
  };
  const shadowed = 0.75;

  /* ---------- what hangs in the window ---------- */

  // How far the left piece reaches and where the right one starts.
  const PART = {
    leak: [6, 44],
    fish: [30, 138],
    ghost: [58, 112],
    tent: [66, 104],
    bass: [168, 168],
    morse: [84, 84],
    dog: [84, 84],
    plants: [84, 84],
    accordion: [84, 84]
  };

  function star(c, x, y, r, col) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2,
        m = i % 2 ? r * 0.45 : r;
      p.push(x + cos(a) * m, y + sin(a) * m);
    }
    P.poly(c, p, col);
  }

  const PATTERN = {
    plain() {},
    stripe(c, q, x0, x1) {
      for (let x = x0 + 4; x < x1; x += 12) P.rect(c, x, 0, 5, H, q);
    },
    dots(c, q, x0, x1) {
      for (let j = 0; j < 12; j++) for (let x = x0 + 5 + (j % 2) * 6; x < x1; x += 12) P.circ(c, x, 8 + j * 10, 2.2, q);
    },
    check(c, q, x0, x1) {
      c.save();
      c.globalAlpha = 0.6;
      for (let x = x0; x < x1; x += 14) P.rect(c, x, 0, 7, H, q);
      for (let y = 0; y < H; y += 14) P.rect(c, x0, y, x1 - x0, 7, q);
      c.restore();
    },
    stars(c, q, x0, x1) {
      for (let j = 0; j < 7; j++) for (let x = x0 + 8 + (j % 2) * 11; x < x1; x += 22) star(c, x, 12 + j * 17, 3.6, q);
    },
    floral(c, q, x0, x1) {
      for (let j = 0; j < 8; j++)
        for (let x = x0 + 8 + (j % 2) * 10; x < x1; x += 20) {
          const y = 10 + j * 15;
          for (let k = 0; k < 5; k++) P.circ(c, x + cos(k * 1.257) * 2.8, y + sin(k * 1.257) * 2.8, 1.9, q);
          P.circ(c, x, y, 1.4, '#ffe6b0');
        }
    },
    waves(c, q, x0, x1) {
      for (let y = 8; y < H; y += 13) {
        const p = [];
        for (let x = x0 - 6; x <= x1 + 6; x += 6) p.push(x, y + (floor((x - x0) / 6) % 2 ? 2.4 : -2.4));
        P.curve(c, p, 2.2, q);
      }
    },
    fish(c, q, x0, x1) {
      for (let j = 0; j < 7; j++)
        for (let x = x0 + 9 + (j % 2) * 12; x < x1; x += 24) {
          const y = 12 + j * 17;
          P.ell(c, x, y, 5, 2.8, q);
          P.poly(c, [x + 4, y, x + 8.4, y - 3, x + 8.4, y + 3], q);
          P.circ(c, x - 2.6, y - 0.6, 0.7, '#fff');
        }
    },
    rockets(c, q, x0, x1) {
      for (let j = 0; j < 5; j++)
        for (let x = x0 + 11 + (j % 2) * 13; x < x1; x += 27) {
          const y = 16 + j * 25;
          P.blob(c, [x, y - 9, x + 3.6, y - 2, x + 3, y + 5, x - 3, y + 5, x - 3.6, y - 2], q);
          P.poly(c, [x - 3, y + 2, x - 6, y + 7, x - 2, y + 5], '#e0503a');
          P.poly(c, [x + 3, y + 2, x + 6, y + 7, x + 2, y + 5], '#e0503a');
          P.circ(c, x, y - 2, 1.4, '#fff');
          star(c, x + 12, y + 9, 1.8, '#fff6d8');
        }
    },
    lace(c, q, x0, x1) {
      for (let j = 0; j < 9; j++)
        for (let x = x0 + 6 + (j % 2) * 7; x < x1; x += 14) {
          const y = 8 + j * 14;
          P.arc(c, x, y, 4, 0, TAU, 0.7, q);
          for (let k = 0; k < 6; k++) P.circ(c, x + cos(k) * 2.2, y + sin(k) * 2.2, 0.7, q);
        }
      for (let x = x0; x < x1; x += 8) P.arc(c, x + 4, H - 6, 4, 0, PI, 1.1, q);
    }
  };

  function folds(c, x0, x1, seed, deep) {
    let x = x0;
    for (let i = 0; x < x1; i++) {
      const w = 6 + 7 * h(seed, i, 3),
        g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, `rgba(40,10,40,${0.26 * deep})`);
      g.addColorStop(0.45, 'rgba(255,255,255,.13)');
      g.addColorStop(1, `rgba(40,10,40,${0.2 * deep})`);
      c.fillStyle = g;
      c.fillRect(x, 0, min(w, x1 - x), H);
      x += w;
    }
  }

  function paintDrape(c, id) {
    const [kind, col, col2, pat] = QH.CAST[id].drape,
      seed = QH.PART_IDS.indexOf(id) + 3,
      [a, b] = PART[id] || [83, 85];
    const panel = (x0, x1) => {
      if (x1 - x0 < 1) return;
      c.save();
      c.beginPath();
      c.rect(x0, 0, x1 - x0, H);
      c.clip();
      P.rect(c, x0, 0, x1 - x0, H, col);
      PATTERN[pat](c, col2, x0, x1);
      folds(c, x0, x1, seed + x0, 1);
      if (pat === 'plain') {
        P.rect(c, x0, H - 14, x1 - x0, 3, col2);
        P.rect(c, x0, H - 9, x1 - x0, 1.2, col2);
      }
      c.restore();
    };
    if (kind === 'drape') {
      panel(0, a);
      panel(b, W);
      P.rect(c, 0, 2, W, 2.2, '#b08a4a');
      for (let x = 5; x < W; x += 13) if (x < a || x > b) P.arc(c, x, 4.4, 2, 0, TAU, 0.8, '#d9b26a');
    } else if (kind === 'rags') {
      c.save();
      c.globalAlpha = 0.86;
      const l = [0, 0, a, 0];
      for (let i = 0; i <= 8; i++) l.push(a - (a / 8) * i + 3 * sin(i * 3), 70 + 44 * h(i, 5, 5) - (i % 2) * 12);
      P.poly(c, l, col);
      const r = [W, 0, b, 0];
      for (let i = 0; i <= 7; i++) r.push(b + ((W - b) / 7) * i, 58 + 50 * h(i, 6, 5) - (i % 2) * 14);
      P.poly(c, r, col);
      c.globalCompositeOperation = 'source-atop';
      folds(c, 0, W, seed, 1.2);
      c.restore();
      P.rect(c, 0, 2, W, 1.6, '#6a7466');
      // To let, since 1974
      c.save();
      c.translate(86, 78);
      c.rotate(-0.06);
      P.rr(c, -21, -13, 42, 26, 1.6, '#f3ecd8');
      c.fillStyle = '#b5402f';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '700 14px "Sofia Sans Condensed","Arial Narrow",sans-serif';
      c.fillText('TO LET', 0, -3);
      c.fillStyle = '#6a6458';
      c.font = '600 6px "Sofia Sans Condensed","Arial Narrow",sans-serif';
      c.fillText('since 1974', 0, 7);
      c.restore();
      for (let i = 0; i < 5; i++) {
        const q = (i / 4) * PI * 0.5;
        P.seg(c, W, 0, W - cos(q) * 34, sin(q) * 34, 0.4, 'rgba(255,255,255,.5)');
      }
      for (const r2 of [12, 21, 30]) P.arc(c, W, 0, r2, PI / 2, PI, 0.4, 'rgba(255,255,255,.5)');
    } else if (kind === 'blind') {
      P.rect(c, 5, 0, W - 10, H - 8, col);
      c.save();
      c.beginPath();
      c.rect(5, 0, W - 10, H - 8);
      c.clip();
      if (pat === 'flag') {
        // signal flags: Q, H
        for (const [x, k] of [
          [48, 0],
          [98, 1]
        ]) {
          P.rr(c, x - 13, 40, 34, 28, 1, col2);
          if (k) {
            P.rect(c, x + 4, 41.4, 15.6, 25.2, '#c8402f');
          } else P.rect(c, x - 11.6, 41.4, 31.2, 25.2, '#f2c14a');
        }
      } else PATTERN[pat](c, col2, 5, W - 5);
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(40,10,40,.3)');
      g.addColorStop(0.2, 'rgba(255,255,255,.08)');
      g.addColorStop(1, 'rgba(40,10,40,.12)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.restore();
      P.rect(c, 5, H - 11, W - 10, 3.4, '#8f6a42');
      P.seg(c, 84, H - 8, 84, H - 2, 0.8, '#e6d3a0');
      P.arc(c, 84, H - 0.4, 1.8, 0, TAU, 0.8, '#e6d3a0');
    } else if (kind === 'slats') {
      for (let y = 5, i = 0; y < H - 2; y += 6.2, i++) {
        const bad = pat === 'chewed' && y > 44 && y < 72,
          dy = bad ? (i % 2 ? 5 : -3) : 0;
        const part = (x0, x1, d) => {
          P.poly(c, [x0, y, x1, y + d, x1, y + 4.6 + d, x0, y + 4.6], col);
          P.poly(c, [x0, y + 3.4, x1, y + 3.4 + d, x1, y + 4.8 + d, x0, y + 4.8], col2);
        };
        if (bad) {
          part(4, 78, dy * 0.5);
          part(110, W - 4, -dy * 0.3);
        } else part(4, W - 4, 0);
      }
      for (const x of [34, 134]) P.seg(c, x, 2, x, H - 4, 0.8, col2);
      P.rect(c, 3, 0, W - 6, 5, col);
    } else if (kind === 'lace') {
      c.save();
      c.globalAlpha = 0.9;
      panel(0, 83);
      panel(85, W);
      c.restore();
      for (const [x0, k] of [
        [0, 1],
        [W, -1]
      ])
        P.blob(c, [x0, 0, x0 + k * 34, 0, x0 + k * 30, 40, x0 + k * 16, 74, x0 + k * 12, 122, x0, 122], col2);
      P.rect(c, 0, 1, W, 2.4, '#b08a4a');
    } else if (kind === 'sheet') {
      P.blob(c, [-4, 5, 30, 9, 84, 4, 138, 10, 174, 5, 174, 128, -4, 128], col);
      for (const x of [20, 58, 97, 140]) {
        P.seg(c, x, 8, x + 5, H, 1.4, 'rgba(60,80,120,.22)');
      }
      P.rect(c, 0, 92, W, 3, col2);
      P.rect(c, 0, 97, W, 1.4, col2);
      for (const x of [12, 60, 108, 156]) {
        P.rect(c, x - 1.6, 2, 3.2, 9, '#c9a05a');
      }
      P.seg(c, 0, 5, W, 5, 0.8, '#6a5a50');
    } else if (kind === 'cafe') {
      c.save();
      c.translate(0, 52);
      panel(0, 83);
      panel(85, W);
      c.restore();
      P.rect(c, 0, 52, W, 2, '#b08a4a');
      c.save();
      c.beginPath();
      c.rect(0, 0, W, 17);
      c.clip();
      panel(0, W);
      c.restore();
      for (let x = 0; x < W; x += 14) P.arc(c, x + 7, 17, 6.6, 0, PI, 1.6, col2);
      P.poly(c, [52, 52, 62, 52, 60.6, 40, 53.4, 40], '#c8603a');
      for (let i = -2; i <= 2; i++) P.seg(c, 57, 41, 57 + i * 4, 28 + Math.abs(i) * 2, 1.8, '#4f9a5a');
    } else if (kind === 'leaves') {
      for (const [x, y, a2, k, q] of [
        [-4, 118, -0.9, 1.5, 0],
        [30, 126, -1.5, 1.7, 1],
        [66, 124, -1.9, 1.3, 0],
        [98, 126, -1.3, 1.5, 1],
        [136, 124, -1.8, 1.7, 0],
        [172, 118, -2.3, 1.5, 1],
        [-4, 40, 0.2, 1.3, 1],
        [172, 44, 2.9, 1.3, 0],
        [20, -4, 1.2, 1.2, 0],
        [148, -4, 1.9, 1.2, 1],
        [84, -6, 1.5, 0.9, 0]
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(a2);
        c.scale(k, k);
        P.blob(c, [0, 0, 5, -12, 18, -16, 33, -9, 42, 0, 33, 9, 18, 16, 5, 12], q ? col : '#2f6440');
        for (const [u, v] of [
          [14, 1],
          [22, 1],
          [30, 1],
          [14, -1],
          [22, -1],
          [30, -1]
        ])
          P.seg(c, u - 5, 0, u, v * 8, 0.8, col2);
        P.seg(c, 0, 0, 38, 0, 1, col2);
        c.restore();
      }
    }
  }
  const MOVE = { drape: 'split', rags: 'split', lace: 'split', sheet: 'split', cafe: 'split', leaves: 'split', blind: 'roll', slats: 'stack' };

  // Snow that has hit something: a middle and a ring of lobes, sagging as it slides.
  function lump(c, x, y, k, seed, col, slide) {
    c.beginPath();
    c.ellipse(x, y + slide * 0.9, 9.4 * k, 8.8 * k + slide * 0.25, 0, 0, TAU);
    for (let i = 0; i < 9; i++) {
      const z = ((i + 0.7 * h(seed, i, 1)) / 9) * TAU,
        d = (7.4 + 5.6 * h(seed, i, 2)) * k,
        r = (3 + 2.7 * h(seed, i, 3)) * k,
        u = x + cos(z) * d,
        v = y + sin(z) * d + slide * (0.8 + 0.55 * sin(z));
      c.moveTo(u + r, v);
      c.arc(u, v, r, 0, TAU);
    }
    c.fillStyle = col;
    c.fill();
  }

  /* ---------- the window ---------- */

  class Window {
    constructor(q) {
      this.id = q.id;
      this.q = q;
      this.R = QH.rooms[q.id];
      this.awake = false;
      this.lamp = 0;
      this.sash = 0;
      this.cur = 1;
      this.hit = -99;
      this.off = -99;
      this.slam = 0;
      this.splats = [];
      this.ps = 0;
      this.pic = sheet(1, 1);
      this.ctx = this.pic.getContext('2d');
      this.bk = null;
      this.sh = sheet(W * shadowed, H * shadowed);
      this.shc = this.sh.getContext('2d');
      this.dirty = true;
      this.turn = 0;
      this.when = -1;
      this.level = 0;
      this.sealed = q.id === 'fish';
    }
    // Drawings are kept at the size they are being looked at.
    size(ps) {
      this.ps = ps;
      this.pic.width = Math.ceil(W * ps);
      this.pic.height = Math.ceil(H * ps);
      this.bk = sheet(W * ps, H * ps);
      const b = this.bk.getContext('2d');
      b.scale(ps, ps);
      this.R.back(b);
      this.dr = sheet(W * ps, H * ps);
      const d = this.dr.getContext('2d');
      d.scale(ps, ps);
      paintDrape(d, this.id);
      const [lx, ly, lr] = this.R.lamp,
        g = this.ctx.createRadialGradient(lx, ly, lr * 0.18, lx, ly, lr);
      g.addColorStop(0, '#fff');
      g.addColorStop(1, this.R.dim);
      this.fall = g;
      this.dirty = true;
    }
    // Let lamp, curtain and sash catch up with whether anybody is awake.
    step(t, dt) {
      const go = (k, to, tau) => {
        const v = this[k],
          n = v + (to - v) * (1 - exp(-dt / tau));
        this[k] = Math.abs(to - n) < 0.002 ? to : n;
      };
      const a = t - this.hit,
        z = t - this.off;
      if (this.awake) {
        if (this.slam && t >= this.slam) {
          go('sash', 0, 0.028);
        } else if (a >= 0) {
          this.lamp = a < 0.05 ? 0.75 : a < 0.12 ? 0.12 : a < 0.17 ? 0.7 : a < 0.23 ? 0.3 : 1;
          if (a > 0.16) go('cur', 0, 0.13);
          if (a > 0.34) go('sash', this.sealed ? 0 : 1, 0.14);
        }
      } else if (z >= 0) {
        this.slam = 0;
        go('sash', 0, 0.05);
        if (z > 0.22) go('cur', 1, 0.12);
        if (z > 0.55) go('lamp', 0, 0.05);
      }
      this.level = this.lamp * (1 - 0.72 * this.cur);
      return this.lamp > 0 || this.cur < 1 || this.sash > 0;
    }
    get live() {
      return this.awake || this.lamp > 0 || this.cur < 1 || this.sash > 0;
    }
    splat(x, y, t, seed) {
      this.splats.push({ x, y, t, seed });
      if (this.splats.length > 4) this.splats.shift();
      this.dirty = true;
    }

    // `s` is this resident's Reader, already moved to now. `amb` is the light outside.
    paint(s, t, amb, dawn, half) {
      const c = this.ctx,
        ps = this.ps,
        R = this.R,
        { lamp, cur, sash } = this;
      c.setTransform(ps, 0, 0, ps, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      const seen = lamp > 0.004 || cur < 0.99;
      if (seen) {
        c.drawImage(this.bk, 0, 0, W, H);
        if (this.awake || lamp > 0.01) {
          if (!half) {
            const sc = this.shc;
            sc.setTransform(shadowed, 0, 0, shadowed, 0, 0);
            sc.clearRect(0, 0, W, H);
            sc.translate(R.cast[1], R.cast[2]);
            P.mono = '#14061c';
            R.play(sc, s);
            P.mono = null;
          }
          c.globalAlpha = 0.3;
          c.drawImage(this.sh, 0, 0, W, H);
          c.globalAlpha = 1;
          R.play(c, s);
        }
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = this.fall;
        c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'source-over';
        if (this.awake && R.air) R.air(c, s);
        if (lamp < 0.995) {
          c.fillStyle = `rgba(6,9,26,${0.93 * (1 - lamp)})`;
          c.fillRect(0, 0, W, H);
        }
      } else {
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0a0f24');
        g.addColorStop(1, '#131a38');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      }
      // whatever hangs there, lit from both sides
      const [gr, gg, gb] = R.glow,
        back = lamp * 0.95,
        tr = min(1, amb[0] + (gr / 255) * back),
        tg = min(1, amb[1] + (gg / 255) * back),
        tb = min(1, amb[2] + (gb / 255) * back),
        tint = `rgb(${(tr * 255) | 0},${(tg * 255) | 0},${(tb * 255) | 0})`;
      const move = MOVE[QH.CAST[this.id].drape[0]],
        [a, b] = PART[this.id] || [84, 84];
      const wash = (x, y, w, hh) => {
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = tint;
        c.fillRect(x, y, w, hh);
        c.globalCompositeOperation = 'source-over';
      };
      const pull = 0.5 + 0.5 * cur;
      if (move === 'split') {
        const l = lerp(this.id === 'leaves' ? 0 : 8, a, cur),
          r = lerp(8, W - b, cur);
        if (a > 0) {
          c.drawImage(this.dr, 0, 0, a * ps, H * ps, 0, 0, l, H);
          wash(0, 0, l, H);
        }
        if (b < W) {
          c.drawImage(this.dr, b * ps, 0, (W - b) * ps, H * ps, W - r, 0, r, H);
          wash(W - r, 0, r, H);
        }
        if (cur < 0.7) {
          c.fillStyle = `rgba(20,6,30,${0.22 * (1 - cur)})`;
          c.fillRect(l, 0, 2.4, H);
          c.fillRect(W - r - 2.4, 0, 2.4, H);
        }
      } else if (move === 'roll') {
        const y = -(1 - cur) * (H - 14);
        c.drawImage(this.dr, 0, y, W, H);
        wash(0, 0, W, H + y);
        if (cur < 0.9) P.rr(c, 4, -2, W - 8, 6.4, 3, `rgb(${(200 * tr) | 0},${(186 * tg) | 0},${(160 * tb) | 0})`);
      } else {
        const hh = lerp(9, H, cur);
        c.drawImage(this.dr, 0, 0, W, hh);
        wash(0, 0, W, hh);
      }
      if (!this.awake && lamp < 0.2 && R.dark && cur > 0.6) {
        c.globalAlpha = (1 - lamp) * clamp(1 - dawn * 1.6, 0, 1);
        R.dark(c, s);
        c.globalAlpha = 1;
      }

      // sash, glass, frost
      const up = -sash * (H + 6);
      if (sash < 0.995 || this.sealed) {
        c.save();
        c.translate(0, up);
        // the sky, in the glass
        const g = c.createLinearGradient(0, 0, W, H),
          glare = lerp(0.12, 0.42, clamp(dawn * 1.4, 0, 1)) * (1 - 0.75 * lamp),
          warm = dawn > 0.02;
        g.addColorStop(0, warm ? `rgba(255,214,190,${glare})` : `rgba(170,196,255,${glare})`);
        g.addColorStop(0.5, `rgba(190,205,255,${glare * 0.25})`);
        g.addColorStop(1, warm ? `rgba(255,190,150,${glare * 0.8})` : `rgba(120,150,230,${glare * 0.5})`);
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        c.fillStyle = `rgba(225,235,255,${glare * 0.5})`;
        for (const x of [22, 104]) {
          c.beginPath();
          c.moveTo(x + 22, 4);
          c.lineTo(x + 36, 4);
          c.lineTo(x - 2, 118);
          c.lineTo(x - 16, 118);
          c.fill();
        }
        c.beginPath();
        c.moveTo(62, 4);
        c.lineTo(66, 4);
        c.lineTo(28, 118);
        c.lineTo(24, 118);
        c.fill();
        const k = (n) => `rgb(${min(255, 246 * n * tr) | 0},${min(255, 234 * n * tg) | 0},${min(255, 216 * n * tb) | 0})`,
          f = k(0.96),
          fd = k(0.68);
        if (this.sealed) {
          P.rect(c, 0, 0, W, 5, f);
          P.rect(c, 0, H - 5, W, 5, f);
          P.rect(c, 0, 0, 5, H, f);
          P.rect(c, W - 5, 0, 5, H, f);
          for (const [x, y] of [
            [8, 10],
            [8, H - 8],
            [W - 8, 10],
            [W - 8, H - 8],
            [W / 2, H - 2.6],
            [2.6, H / 2],
            [W - 2.6, H / 2]
          ])
            P.circ(c, x, y, 1.5, fd);
        } else {
          P.rect(c, 0, 5, W, 1.6, fd);
          P.rect(c, 0, 0, W, 5, f);
          P.rect(c, 0, H - 6, W, 6, f);
          P.rect(c, 0, 0, 5, H, f);
          P.rect(c, W - 5, 0, 5, H, f);
          P.rect(c, 82, 0, 4, H, f);
          P.rect(c, 86, 0, 1, H, fd);
          P.rect(c, 0, 50, W, 5, f);
          P.rect(c, 0, 55, W, 1.2, fd);
        }
        // frost in the corners
        c.save();
        c.globalAlpha = 0.55 * (1 - 0.6 * lamp);
        c.strokeStyle = `rgb(${min(255, 90 + 200 * tr) | 0},${min(255, 100 + 190 * tg) | 0},${min(255, 120 + 160 * tb) | 0})`;
        c.lineWidth = 0.7;
        for (const [x, y, sx] of [
          [5, H - 6, 1],
          [W - 5, H - 6, -1],
          [81, H - 6, -1]
        ]) {
          if (h(this.q.col, this.q.row, x | 0) < 0.35) continue;
          for (let i = 0; i < 6; i++) {
            const q = (i / 5) * PI * 0.5,
              l = 7 + 9 * h(i, x | 0, 3);
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + sx * cos(q) * l, y - sin(q) * l);
            for (const m of [0.45, 0.7]) {
              const u = x + sx * cos(q) * l * m,
                v = y - sin(q) * l * m;
              c.moveTo(u, v);
              c.lineTo(u + sx * cos(q + 0.7) * 3, v - sin(q + 0.7) * 3);
              c.moveTo(u, v);
              c.lineTo(u + sx * cos(q - 0.7) * 3, v - sin(q - 0.7) * 3);
            }
            c.stroke();
          }
        }
        c.restore();
        // direct hits
        for (const q of this.splats) {
          const age = t - q.t;
          if (age < 0) continue;
          const slide = min(16, age * 0.9),
            al = clamp(1.25 - age / 26, 0, 1);
          if (al <= 0) continue;
          c.globalAlpha = al;
          const snow = (v) => `rgb(${min(255, 104 + v + 175 * tr) | 0},${min(255, 118 + v + 160 * tg) | 0},${min(255, 142 + v + 130 * tb) | 0})`,
            pop = min(1, 0.6 + age * 6),
            slush = snow(4);
          for (let i = 0; i < 11; i++) {
            const z = h(q.seed, i, 4) * TAU,
              d = (17 + 15 * h(q.seed, i, 5)) * pop,
              x = q.x + cos(z) * d,
              y = q.y + sin(z) * d + slide * 0.6,
              r = 0.6 + 1.7 * h(q.seed, i, 6) * h(q.seed, i, 7);
            P.seg(c, x, y, x + cos(z) * r * 1.6, y + sin(z) * r * 1.6, r * 2, slush);
          }
          // it starts to run as it melts
          for (let i = 0; i < 3; i++) {
            const x = q.x - 7 + i * 7 + 4 * h(q.seed, i, 8),
              l = slide * (1.1 + 1.7 * h(q.seed, i, 9));
            P.seg(c, x, q.y + 6 + slide, x + 0.4, q.y + 9 + slide + l, 2.3 - i * 0.3, slush);
          }
          for (const [k, d, col] of [
            [1, 1.4, 'rgba(24,26,74,.24)'],
            [1, 0, slush],
            [0.7, -2, snow(34)],
            [0.36, -4, snow(70)]
          ])
            lump(c, q.x + d * 0.8, q.y + d, k * pop, q.seed, col, slide);
          c.globalAlpha = 1;
        }
        c.restore();
      }
      // the depth of the wall
      const g2 = c.createLinearGradient(0, 0, 0, 9);
      g2.addColorStop(0, 'rgba(16,6,28,.55)');
      g2.addColorStop(1, 'rgba(16,6,28,0)');
      c.fillStyle = g2;
      c.fillRect(0, 0, W, 9);
      if (this.q.arch) {
        c.save();
        QH.opening(c, true);
        c.lineWidth = 7;
        c.strokeStyle = 'rgba(16,6,28,.3)';
        c.stroke();
        c.restore();
      }
      c.fillStyle = 'rgba(16,6,28,.28)';
      c.fillRect(0, 0, 1.6, H);
      c.fillRect(W - 1.6, 0, 1.6, H);
      this.when = t;
      this.dirty = false;
      this.seenTint = tint;
      void pull;
    }
  }
  QH.Window = Window;
  QH.lump = lump;
  QH.paintDrape = paintDrape;
})(typeof window !== 'undefined' ? window : globalThis);
