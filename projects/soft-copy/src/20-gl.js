/* ═══ 2. Small maths and WebGL helpers ═══════════════════════════════════════ */

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => a.map((x, i) => mix(x, b[i], t)),
};
const m4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(fov, asp, n, f, sx = 0, sy = 0) { // sx, sy slide the picture like a shift lens, in NDC
    const t = 1 / Math.tan(fov / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  },
  ortho(l, r, b, t, n, f) {
    return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
  },
  look(eye, at, up = [0, 1, 0]) {
    const z = v3.norm(v3.sub(eye, at)), x = v3.norm(v3.cross(up, z)), y = v3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, eye), -v3.dot(y, eye), -v3.dot(z, eye), 1]);
  },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  scale: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  apply(m, p) { // point -> clip, returns [x, y, z, w]
    return [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  },
  inv(m) {
    const a = Array.from(m), o = Array.from(m4.id());
    for (let i = 0; i < 4; i++) {
      let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[i * 4 + r]) > Math.abs(a[i * 4 + p])) p = r;
      for (let c = 0; c < 4; c++) { [a[c * 4 + i], a[c * 4 + p]] = [a[c * 4 + p], a[c * 4 + i]];[o[c * 4 + i], o[c * 4 + p]] = [o[c * 4 + p], o[c * 4 + i]]; }
      const d = 1 / a[i * 4 + i];
      for (let c = 0; c < 4; c++) { a[c * 4 + i] *= d; o[c * 4 + i] *= d; }
      for (let r = 0; r < 4; r++) if (r !== i) {
        const f = a[i * 4 + r];
        for (let c = 0; c < 4; c++) { a[c * 4 + r] -= f * a[c * 4 + i]; o[c * 4 + r] -= f * o[c * 4 + i]; }
      }
    }
    return new Float32Array(o);
  },
};
const chain = (...ms) => ms.reduce(m4.mul);

const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const toLinear = c => c.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const linHex = h => toLinear(hexRgb(h));

let gl = null;

function makeProgram(name, vs, fs) {
  const p = gl.createProgram(), kind = { [gl.VERTEX_SHADER]: vs, [gl.FRAGMENT_SHADER]: fs };
  for (const t of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n' + kind[t]);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
  const set = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const u = gl.getActiveUniform(p, i), key = u.name.replace(/\[0\]$/, ''), loc = gl.getUniformLocation(p, u.name);
    set[key] = u.type === gl.FLOAT ? (u.size > 1 ? v => gl.uniform1fv(loc, v) : v => gl.uniform1f(loc, v))
      : u.type === gl.FLOAT_VEC2 ? v => gl.uniform2fv(loc, v)
      : u.type === gl.FLOAT_VEC3 ? v => gl.uniform3fv(loc, v)
      : u.type === gl.FLOAT_VEC4 ? v => gl.uniform4fv(loc, v)
      : u.type === gl.FLOAT_MAT4 ? v => gl.uniformMatrix4fv(loc, false, v)
      : v => gl.uniform1i(loc, v);
  }
  return { id: p, use(vals) { gl.useProgram(p); for (const k in vals) set[k]?.(vals[k]); return this; } };
}

// layout: [[location, size, divisor?], …], tightly packed floats
function makeVao(buffer, layout, index) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let off = 0; const stride = layout.reduce((s, l) => s + l[1], 0) * 4;
  for (const [loc, size, div = 0] of layout) {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
    gl.vertexAttribDivisor(loc, div); off += size * 4;
  }
  if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bindVertexArray(null);
  return vao;
}
function makeBuffer(data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) {
  const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b;
}
function makeTexture(unit, w, h, internal, format, type, data, { filter = gl.LINEAR, min = filter, wrap = gl.CLAMP_TO_EDGE } = {}) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}
function makeTarget(textures, depth) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers(textures.length ? textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
  if (!textures.length) gl.readBuffer(gl.NONE);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) throw new Error('framebuffer incomplete');
  return f;
}

/* Solid shapes: rounded boxes, rollers and turned profiles, gathered into one
   buffer per moving part. Vertex = position, normal, local position (for wood
   grain, long axis first) and a material slot.                               */
const PAINT = 0, WOOD = 1, METAL = 2, YARN = 3, PAPER = 4, DARK = 5;
class Shape {
  constructor() { this.v = []; this.i = []; }
  vert(p, n, l, slot) { this.v.push(...p, ...n, ...l, slot); return this.v.length / 10 - 1; }
  grid(nu, nv, fn, slot, flip = false) {
    const base = this.v.length / 10;
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const [p, n, l] = fn(a / nu, b / nv, a, b); this.vert(p, n, l || p, slot); }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
      const q = base + a * (nv + 1) + b, r = q + nv + 1;
      flip ? this.i.push(q, q + 1, r, r, q + 1, r + 1) : this.i.push(q, r, q + 1, r, r + 1, q + 1);
    }
    return this;
  }
  box(c, h, r, slot, m = null) { // centre, half sizes, corner radius
    const s = 3, n = 2 * s + 1, long = h.indexOf(Math.max(...h));
    const off = i => i <= s ? [-1, i / s - 1] : [1, (i - s - 1) / s];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3;
      this.grid(n, n, (_, __, a, b) => {
        const [su, ou] = off(a), [sw, ow] = off(b), o = [0, 0, 0], p = [0, 0, 0];
        o[ax] = sg; o[u] = ou; o[w] = ow; const nn = v3.norm(o);
        p[ax] = sg * (h[ax] - r); p[u] = su * (h[u] - r); p[w] = sw * (h[w] - r);
        let q = v3.add(p, v3.mul(nn, r)), nr = nn; const l = [q[long], q[(long + 1) % 3], q[(long + 2) % 3]];
        if (m) { const t = m4.apply(m, q), z = m4.apply(m, [0, 0, 0]); q = t.slice(0, 3); const e = m4.apply(m, nn); nr = v3.norm([e[0] - z[0], e[1] - z[1], e[2] - z[2]]); }
        return [v3.add(q, c), nr, v3.add(l, [c[0] * 3.1 + c[2] * 7.7, c[1] * 5.3, c[2] * 1.9])];
      }, slot, sg < 0);
    }
    return this;
  }
  // something turned on a lathe: profile [[x along, radius], …] about the x axis
  turned(c, prof, slot, { seg = 28, squash = [1, 1], lift = () => 0 } = {}) {
    const n = prof.length - 1;
    return this.grid(n, seg, (_, t, a) => {
      const [x, r] = prof[a], p0 = prof[Math.max(0, a - 1)], p1 = prof[Math.min(n, a + 1)], ang = t * Math.PI * 2;
      const dx = p1[0] - p0[0], dr = p1[1] - p0[1], cs = Math.cos(ang), sn = Math.sin(ang);
      const nr = v3.norm([-dr, dx * cs / squash[0], dx * sn / squash[1]]);
      return [[c[0] + x, c[1] + r * cs * squash[0] + lift(x), c[2] + r * sn * squash[1]], nr, [x, r * cs, r * sn]];
    }, slot, true);
  }
  roller(c, radius, half, slot) {
    const b = Math.min(radius * .35, .02), k = Math.SQRT1_2;
    return this.turned(c, [[-half, 0], [-half, radius - b], [-half + b * (1 - k), radius - b * (1 - k)], [-half + b, radius], [half - b, radius], [half - b * (1 - k), radius - b * (1 - k)], [half, radius - b], [half, 0]], slot);
  }
  done() {
    const vb = makeBuffer(new Float32Array(this.v)), ib = makeBuffer(new Uint32Array(this.i), gl.ELEMENT_ARRAY_BUFFER);
    return { vao: makeVao(vb, [[0, 3], [1, 3], [2, 3], [3, 1]], ib), count: this.i.length };
  }
}
