/* Quiet Hours: the prop room.

   Every picture was photographed on its own and packed into sheets (art/pack.py);
   art-index.js knows where each one is. Sheets are fetched when somebody asks for
   them: the house first, then who is awake, then everybody who might come by. */
(function (root) {
  'use strict';
  const QH = root.QH,
    { sin, cos } = Math;
  const WHITE = [1, 1, 1];

  class Art {
    constructor(gl, base, tag) {
      this.gl = gl;
      this.base = base;
      this.tag = tag || '';
      this.at = QH.ART.at;
      this.sheets = QH.ART.sheets.map(([name, w, h]) => ({ name, w, h, tex: null, state: 0, used: 0 }));
      this.by = {};
      for (const s of this.sheets) this.by[s.name] = s;
      this.line = [];
      this.busy = 0;
      this.done = 0;
      this.now = 0;
      this.waiting = [];
      // On a telephone everything is small, and there is less room to put it.
      const d = root.screen,
        side = d ? Math.min(d.width, d.height) : 999,
        hand = side < 560 || (side < 1100 && ((root.navigator && navigator.maxTouchPoints > 1) || 'ontouchend' in document));
      this.scale = side < 560 ? 0.62 : 1;
      this.small = side < 560 ? 0.62 : hand ? 0.8 : 1; // for what moves about outside
      this.thrifty = !!hand;
    }
    // Ask for a sheet. Smaller numbers come first.
    want(name, rank) {
      const s = this.by[name];
      if (!s || s.state > 0) {
        if (s && s.state === 1 && rank < s.rank) s.rank = rank;
        return s;
      }
      s.state = 1;
      s.rank = rank === undefined ? 5 : rank;
      this.line.push(s);
      this.next();
      return s;
    }
    next() {
      while (this.busy < 4 && this.line.length) {
        this.line.sort((a, b) => a.rank - b.rank);
        const s = this.line.shift();
        this.busy++;
        this.fetch(s)
          .then((src) => {
            s.src = src;
            this.waiting.push(s);
          })
          .catch((e) => {
            s.state = -1;
            s.tries = (s.tries || 0) + 1;
            if (s.tries < 4) setTimeout(() => ((s.state = 0), this.want(s.name, s.rank)), 1500 * s.tries);
            else console.warn('quiet hours: no picture', s.name, e && e.message);
          })
          .finally(() => {
            this.busy--;
            this.next();
          });
      }
    }
    async fetch(s) {
      const url = this.base + s.name + '.webp' + this.tag;
      if (root.createImageBitmap && root.fetch && !/^file:/.test(location.href)) {
        const r = await fetch(url);
        if (!r.ok) throw new Error(r.status);
        const b = await r.blob();
        try {
          const o = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' };
          const k = s.name.endsWith('-hi') ? 1 : s.name.startsWith('s-') ? this.small : this.scale;
          if (k < 1) Object.assign(o, { resizeWidth: Math.round(s.w * k), resizeHeight: Math.round(s.h * k), resizeQuality: 'high' });
          return await createImageBitmap(b, o);
        } catch (e) {
          // an older browser that does not know the options
        }
        return await this.image(URL.createObjectURL(b), true);
      }
      return await this.image(url);
    }
    async image(url, free) {
      const i = new Image();
      i.decoding = 'async';
      i.src = url;
      await i.decode();
      if (free) setTimeout(() => URL.revokeObjectURL(url), 9000);
      return i;
    }
    // Once a frame: hand at most one new picture to the graphics card, so that nothing stutters.
    step(t, all) {
      this.now = t;
      let n = all ? 99 : 1;
      while (n-- && this.waiting.length) {
        this.waiting.sort((a, b) => a.rank - b.rank);
        const s = this.waiting.shift(),
          bitmap = root.ImageBitmap && s.src instanceof ImageBitmap;
        s.tex = this.gl.texture(s.src, { ready: bitmap, mips: !/^(house|ground)/.test(s.name) || true });
        if (bitmap) s.src.close();
        s.src = null;
        s.state = 2;
        s.used = t;
        this.done++;
      }
    }
    // Give back the memory of sheets nobody has looked at for a while.
    tidy(match, keep, secs) {
      const l = this.sheets.filter((s) => s.state === 2 && match(s.name) && this.now - s.used > secs).sort((a, b) => a.used - b.used);
      const have = this.sheets.filter((s) => s.state === 2 && match(s.name)).length;
      for (const s of l.slice(0, Math.max(0, have - keep))) {
        this.gl.drop(s.tex);
        s.tex = null;
        s.state = 0;
      }
    }
    // The graphics card forgot everything (it happens when a tablet sleeps).
    lost() {
      for (const s of this.sheets) {
        s.tex = null;
        if (s.state === 2) s.state = 0;
      }
    }
    // Is this picture ready? Asking for it also orders it, and keeps it for a while.
    has(name, rank) {
      const p = this.at[name];
      if (!p) return false;
      const s = this.sheets[p[0]];
      if (s.state === 2) {
        s.used = this.now;
        return true;
      }
      if (s.state === 0) this.want(s.name, rank);
      return false;
    }
    info(name) {
      const p = this.at[name];
      return p ? p[8] || {} : {};
    }
    // A named point of a picture, or nothing.
    pt(name, key) {
      const q = this.info(name).pts;
      return q && q[key] ? q[key] : null;
    }
    size(name) {
      const p = this.at[name];
      return p ? [p[3] / p[7], p[4] / p[7]] : [0, 0];
    }
    // Draw a picture with its origin at (x, y).
    // o: tint, a, lit (1), add, rot, sx, sy, crop [x0, y0, x1, y1] in units from the origin
    draw(name, x, y, o) {
      const p = this.at[name];
      if (!p) return false;
      const s = this.sheets[p[0]];
      if (s.state !== 2) {
        if (s.state === 0) this.want(s.name, 2);
        return false;
      }
      s.used = this.now;
      const q = o || WHITE,
        g = this.gl,
        k = p[7],
        t = s.tex;
      let x0 = p[5],
        y0 = p[6],
        x1 = x0 + p[3] / k,
        y1 = y0 + p[4] / k,
        u0 = p[1] / s.w,
        v0 = p[2] / s.h,
        u1 = (p[1] + p[3]) / s.w,
        v1 = (p[2] + p[4]) / s.h;
      if (q.crop) {
        const [a, b, c, d] = q.crop,
          ku = (u1 - u0) / (x1 - x0),
          kv = (v1 - v0) / (y1 - y0);
        if (a > x0) ((u0 += (a - x0) * ku), (x0 = a));
        if (b > y0) ((v0 += (b - y0) * kv), (y0 = b));
        if (c < x1) ((u1 -= (x1 - c) * ku), (x1 = c));
        if (d < y1) ((v1 -= (y1 - d) * kv), (y1 = d));
        if (x1 <= x0 || y1 <= y0) return true;
      }
      const c = q.tint || WHITE,
        a = q.a === undefined ? 1 : q.a,
        lit = q.lit === undefined ? 1 : q.lit,
        add = q.add || 0,
        sx = q.sx === undefined ? 1 : q.sx,
        sy = q.sy === undefined ? 1 : q.sy;
      if (a <= 0) return true;
      x0 *= sx;
      x1 *= sx;
      y0 *= sy;
      y1 *= sy;
      if (q.rot) {
        const C = cos(q.rot),
          S = sin(q.rot);
        g.face(
          t.t,
          x + x0 * C - y0 * S,
          y + x0 * S + y0 * C,
          u0,
          v0,
          x + x1 * C - y0 * S,
          y + x1 * S + y0 * C,
          u1,
          v0,
          x + x1 * C - y1 * S,
          y + x1 * S + y1 * C,
          u1,
          v1,
          x + x0 * C - y1 * S,
          y + x0 * S + y1 * C,
          u0,
          v1,
          c[0],
          c[1],
          c[2],
          a,
          lit,
          add
        );
      } else g.face(t.t, x + x0, y + y0, u0, v0, x + x1, y + y0, u1, v0, x + x1, y + y1, u1, v1, x + x0, y + y1, u0, v1, c[0], c[1], c[2], a, lit, add);
      return true;
    }
    // Where a picture is on its sheet, for whoever wants to bend it: {t, u0, v0, u1, v1, x0, y0, x1, y1}
    patch(name) {
      const p = this.at[name];
      if (!p) return null;
      const s = this.sheets[p[0]];
      if (s.state !== 2) {
        if (s.state === 0) this.want(s.name, 4);
        return null;
      }
      s.used = this.now;
      const t = s.tex,
        k = p[7];
      return {
        t: t.t,
        u0: p[1] / s.w,
        v0: p[2] / s.h,
        u1: (p[1] + p[3]) / s.w,
        v1: (p[2] + p[4]) / s.h,
        x0: p[5],
        y0: p[6],
        x1: p[5] + p[3] / k,
        y1: p[6] + p[4] / k
      };
    }
    get loading() {
      return this.line.length + this.busy + this.waiting.length;
    }
  }
  QH.Art = Art;
})(typeof window !== 'undefined' ? window : globalThis);
