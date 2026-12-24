/* ───────────────────────── WebGL2, no libraries ───────────────────────── */
const canvas = document.getElementById('page');
const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
if (!gl) { document.getElementById('sorry').className = ''; document.getElementById('strip').hidden = true; throw new Error('The farthest pelican needs WebGL 2.'); }

const GLSL_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
`;
const quoteLine = (src, log) => { const n = +(/ERROR: 0:(\d+)/.exec(log) || [])[1], l = src.split('\n'); return n ? l.slice(max(0, n - 2), n + 1).map((t, i) => (max(0, n - 2) + i + 1) + ': ' + t).join('\n') : ''; };
function makeProgram(vs, fs, name) {
  const p = gl.createProgram();
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, GLSL_HEAD + src); gl.compileShader(s); gl.attachShader(p, s); return s; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  gl.linkProgram(p);
  const prog = { p, name, u: null };
  prog.ready = () => {                          // finished lazily, so drivers may compile in parallel
    if (prog.u) return prog;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p);
      console.error('shader ' + name + '\n' + log + quoteLine(GLSL_HEAD + (gl.getShaderInfoLog(v) ? vs : fs), log));
      throw new Error('shader ' + name);
    }
    prog.u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i), key = a.name.replace('[0]', '');
      prog.u[key] = gl.getUniformLocation(p, a.name);
    }
    return prog;
  };
  return prog;
}
let bound = null;
const use = prog => { prog.ready(); if (bound !== prog) { gl.useProgram(prog.p); bound = prog; } return prog.u; };

/* Vertex layout shared by every inked mesh.
   0 pos · 1 normal · 2 outline direction + weight · 3 colour + material · 4 uv
   5-7 instance matrix rows · 8 instance colour · 9 instance parameters */
const STRIDE = 32;
function bindMeshAttribs(vbo) {
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, STRIDE, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, true, STRIDE, 16);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, STRIDE, 20);
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, STRIDE, 24);
}
const INST = 20;                                 // floats per instance
function bindInstanceAttribs(ibo) {
  gl.bindBuffer(gl.ARRAY_BUFFER, ibo);
  for (let i = 0; i < 5; i++) {
    gl.enableVertexAttribArray(5 + i);
    gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, INST * 4, i * 16);
    gl.vertexAttribDivisor(5 + i, 1);
  }
}
function resetInstanceDefaults() {               // meshes drawn once read these constants instead
  gl.vertexAttrib4f(5, 1, 0, 0, 0); gl.vertexAttrib4f(6, 0, 1, 0, 0); gl.vertexAttrib4f(7, 0, 0, 1, 0);
  gl.vertexAttrib4f(8, 1, 1, 1, 0); gl.vertexAttrib4f(9, 0, 0, 0, 0);
}
class Instances {
  constructor(capacity) { this.cap = capacity; this.data = new Float32Array(capacity * INST); this.n = 0; this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); }
  clear() { this.n = 0; return this; }
  add(m, col, par) {
    if (this.n >= this.cap) return this;
    const d = this.data, o = this.n++ * INST;
    d[o] = m[0]; d[o + 1] = m[4]; d[o + 2] = m[8]; d[o + 3] = m[12];
    d[o + 4] = m[1]; d[o + 5] = m[5]; d[o + 6] = m[9]; d[o + 7] = m[13];
    d[o + 8] = m[2]; d[o + 9] = m[6]; d[o + 10] = m[10]; d[o + 11] = m[14];
    if (col) { d[o + 12] = col[0]; d[o + 13] = col[1]; d[o + 14] = col[2]; d[o + 15] = col.length > 3 ? col[3] : 1; }
    else { d[o + 12] = d[o + 13] = d[o + 14] = 1; d[o + 15] = 0; }
    if (par) { d[o + 16] = par[0]; d[o + 17] = par[1] || 0; d[o + 18] = par[2] || 0; d[o + 19] = par[3] || 0; }
    else d[o + 16] = d[o + 17] = d[o + 18] = d[o + 19] = 0;
    return this;
  }
  upload() { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); if (this.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * INST); return this; }
}
