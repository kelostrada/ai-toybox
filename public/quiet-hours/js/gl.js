/* Quiet Hours: the projector.

   The house and everybody in it are small models, photographed in plain
   daylight. The night is made here: every picture is turned back into linear
   light, multiplied by whatever lamps reach that spot, and added up in a
   buffer that knows brighter than white. A lens at the end lets the bright
   things glow a little and squeezes it all onto the screen.

   Positions are in the house's own units (see plan.js), y down. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});
  const { sin, cos, max, min, ceil, floor, hypot, pow } = Math;

  const lin1 = (v) => (v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4));
  const seen = new Map();
  // '#rrggbb' to linear light
  const lin = (hex) => {
    let c = seen.get(hex);
    if (!c) seen.set(hex, (c = [1, 3, 5].map((i) => lin1(parseInt(hex.slice(i, i + 2), 16) / 255))));
    return c;
  };
  QH.lin = lin;
  QH.lin1 = lin1;

  const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
  const VS = `#version 300 es
layout(location=0) in vec2 aPos;
layout(location=1) in vec2 aUv;
layout(location=2) in vec4 aCol;
layout(location=3) in vec2 aMode;
uniform vec4 uView;
uniform float uGain;
out vec2 vUv;
out vec4 vCol;
flat out vec2 vMode;
out vec2 vPos;
void main() {
  gl_Position = vec4(aPos * uView.xy + uView.zw, 0., 1.);
  vUv = aUv;
  vCol = vec4(aCol.rgb * uGain, aCol.a);
  vMode = aMode;
  vPos = aPos;
}`;
  // The lens and the sprites in front of the retained picture use the
  // same shoulder, saturation and sRGB transfer.
  const TONE = `
vec3 tone(vec3 c, vec2 uv, float dark, float saturation) {
  vec2 v = (uv - .5) * vec2(1., .86);
  c *= 1. - dark * smoothstep(.25, .95, dot(v,v) * 2.3);
  vec3 h = max(c - .72, 0.);
  c = min(c, vec3(.72)) + .28 * (1. - exp(-h / .28));
  c = mix(vec3(dot(c, vec3(.26, .64, .1))), c, saturation);
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
}`;
  const COLOUR = (display) => display ? TONE + `
uniform vec4 uScreen;
vec4 colour(vec3 c, float a, float add) {
  c = tone(c * uScreen.x, gl_FragCoord.xy * uScreen.zw, uScreen.y, 1.08);
  return vec4(c * a, a * (1. - add));
}` : `
vec4 colour(vec3 c, float a, float add) { return vec4(c * a, a * (1. - add)); }`;

  // A static seed per flake. A gust can bring three sheets of snow through
  // at once without streaming hundreds of transformed rectangles per frame.
  const SNOW = HEAD + `
layout(location=0) in vec3 aSeed;
layout(location=1) in vec2 aSway;
uniform vec4 uWind, uCamera, uSize, uGrid;
uniform vec2 uPixels;
uniform sampler2D uAll;
out vec4 vFlake;
out vec3 vPoint;
void main() {
  float z = aSeed.z;
  vec2 p = (aSeed.xy + float(gl_InstanceID) * vec2(.37, .61)) * uSize.xy;
  p.x += uWind.x * (.5 + z) + sin(uWind.z * aSway.y + aSway.x) * 9. * z;
  p.y += uWind.y * (18. + 34. * z);
  p = mod(p - uCamera.xy * z, uSize.xy) - .5 * uSize.xy;
  vec2 clip = p * uSize.zw;
  gl_Position = vec4(clip.x, uCamera.z * clip.y, 0., 1.);
  // Keep the exact centre, including the fraction of a pixel. The point
  // primitive only supplies a conservative box for the fragment shader.
  float diameter = (1. + 1.7 * z) * uCamera.w;
  vPoint = vec3((gl_Position.xy * .5 + .5) * uPixels, diameter * .5);
  gl_PointSize = ceil(diameter) + 2.;
  vec3 light = textureLod(uAll, uGrid.xy + p * uGrid.zw, 0.).rgb;
  float opacity = (.4 + .6 * z) * (gl_InstanceID == 0 ? 1. : uWind.w);
  vFlake = vec4(vec3(2.1, 2.1, 2.) * light, opacity);
}`;
  const FLAKE = (display) => HEAD + COLOUR(display) + `
in vec4 vFlake;
in vec3 vPoint;
out vec4 o;
void main() {
  float dist = length(gl_FragCoord.xy - vPoint.xy);
  float r = dist / vPoint.z;
  float a = mix(.9, .75, min(1., r / .55));
  a = mix(a, .18, clamp((r - .55) / .25, 0., 1.));
  float coverage = 1. - smoothstep(vPoint.z - .6, vPoint.z + .6, dist);
  o = colour(vFlake.rgb, a * coverage * vFlake.a, 0.);
}`;

  // What aMode.x means: 0 its own light, 1 lit by every lamp, 2 lit by the sky only (house and ground, which
  // get their lamplight from the light passes), 3 a soft glow, 4 a sharper one, 5 a thin soft line, 6 a picture
  // that is linear light already.
  const FS = (display) =>
    HEAD +
    `in vec2 vUv;
in vec4 vCol;
flat in vec2 vMode;
in vec2 vPos;
uniform sampler2D uTex;
uniform sampler2D uAll;
uniform sampler2D uSky;
uniform vec4 uGrid;
uniform vec4 uCoat;
uniform vec3 uHat;
out vec4 o;
${COLOUR(display)}
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
void main() {
  float m = vMode.x;
  if (m > 5.5) {
    o = vec4(texture(uTex, vUv).rgb * vCol.rgb * vCol.a, 0.);
    return;
  }
  if (m > 2.5) {
    float a;
    if (m < 4.5) {
      vec2 r = vUv * 2. - 1.;
      float d2 = min(1., dot(r, r));
      float q = 1. - d2;
      a = m < 3.5 ? q * q : q * q / (1. + 40. * d2);
    } else {
      float d = abs(vUv.y * 2. - 1.);
      a = smoothstep(1., .35, d);
    }
    a *= vCol.a;
    o = colour(vCol.rgb, a, vMode.y);
    return;
  }
  // Recover some fine edges in the painted sheets at the middle zoom.
  vec4 t = texture(uTex, vUv, -.38);
  if (t.a == 0.) { o = vec4(0.); return; }
  vec3 c = toLinear(min(vec3(1.), t.rgb / max(t.a, .002)));
  if (uCoat.a > 0.) {
    // half green, half blue and no red at all: those are their eyes
    float m = max(c.g, c.b), e = smoothstep(.35, .6, (min(c.g, c.b) - c.r) / max(m, .0001));
    float g = max(0., c.g - max(c.r, c.b));
    c = c - vec3(0., g, 0.) + g * uCoat.rgb;
    float b = max(0., c.b - max(c.r, c.g));
    c = c - vec3(0., 0., b) + b * uHat;
    c = mix(c, m * vec3(.16, .5, 1.1), e);
  }
  vec2 u = (vPos - uGrid.xy) * uGrid.zw;
  vec3 L = m < .5 ? vec3(1.) : m < 1.5 ? textureLod(uAll, u, 0.).rgb : textureLod(uSky, u, 0.).rgb;
  float a = t.a * vCol.a;
  o = colour(c * vCol.rgb * L, a, vMode.y);
}`;
  const QUAD = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  vUv = p * .5 + .5;
  gl_Position = vec4(p, 0., 1.);
}`;
  // The retained picture is in screen coordinates. Redraw only the tiles
  // that changed, using the exact same lens as the full frame.
  const TILES = `#version 300 es
// One tile per room and four strips around the house.
uniform vec4 uBox[28];
out vec2 vUv;
void main() {
  vec4 b = uBox[gl_InstanceID];
  vUv = mix(b.xy, b.zw, vec2(gl_VertexID & 1, gl_VertexID >> 1));
  gl_Position = vec4(vUv * 2. - 1., 0., 1.);
}`;
  const PLATES = `
uniform sampler2D uRooms;
uniform sampler2D uWall;
uniform float uRoomPeak;
vec3 layers(vec2 p) {
  vec4 a = texture(uRooms, p), b = texture(uWall, p);
  vec3 base = a.rgb * uRoomPeak + (1. - a.a) * texture(uTex, p).rgb;
  return b.rgb + (1. - b.a) * base;
}`;
  const DOWN = (layers) =>
    HEAD +
    `in vec2 vUv;
uniform sampler2D uTex;
uniform vec4 uP;
out vec4 o;
${layers ? PLATES : ''}
void main() {
  vec2 d = uP.xy;
  vec3 c = ${layers ? '4. * layers(vUv)' : `texture(uTex, vUv + d * vec2(-1., -1.)).rgb + texture(uTex, vUv + d * vec2(1., -1.)).rgb
         + texture(uTex, vUv + d * vec2(-1., 1.)).rgb + texture(uTex, vUv + d).rgb`};
  c = min(c * .25, vec3(6.));
  c = mix(vec3(0.), c, greaterThanEqual(c, vec3(0.)));
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * max(0., l - uP.z) / max(l, .0001), 1.);
}`;
  const BLUR =
    HEAD +
    `in vec2 vUv;
uniform sampler2D uTex;
uniform vec4 uP;
out vec4 o;
void main() {
  vec2 d = uP.xy;
  o = vec4(texture(uTex, vUv).rgb * .1964 + (texture(uTex, vUv + d * 1.411764).rgb + texture(uTex, vUv - d * 1.411764).rgb) * .2969
    + (texture(uTex, vUv + d * 3.294117).rgb + texture(uTex, vUv - d * 3.294117).rgb) * .0945
    + (texture(uTex, vUv + d * 5.176470).rgb + texture(uTex, vUv - d * 5.176470).rgb) * .0104, 1.);
}`;
  const LENS = (layers) =>
    HEAD +
    `in vec2 vUv;
uniform sampler2D uTex;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform vec4 uP;
uniform vec4 uQ;
out vec4 o;
${layers ? PLATES : ''}
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uP.w) * 43758.5453); }
${TONE}
void main() {
  vec2 u = vec2(vUv.x, 1. - vUv.y);
  vec3 c = ${layers ? 'layers(u)' : 'texture(uTex, u).rgb'} * uP.x + (texture(uB1, u).rgb * .55 + texture(uB2, u).rgb * .75) * uP.y;
  o = vec4(tone(c, vUv, uP.z, uQ.x) + (rnd(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

  const STRIDE = 10,
    RUN = 5,
    MANY = 3000;

  class Gl {
    constructor(canvas) {
      const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default', preserveDrawingBuffer: false });
      if (!gl) throw new Error('no webgl2');
      this.gl = gl;
      this.canvas = canvas;
      const f32 = gl.getExtension('EXT_color_buffer_float'),
        f16 = gl.getExtension('EXT_color_buffer_half_float');
      this.hdr = !!(f32 || f16);
      this.v = new Float32Array(MANY * 4 * STRIDE);
      this.runs = [];
      this.from = 0;
      this.n = 0;
      this.now = null;
      this.stack = [];
      this.m = [1, 0, 0, 1, 0, 0];
      this.build();
      this.wh = [2, 2];
    }
    build() {
      const gl = this.gl;
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const prog = (vs, fs, names) => {
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
        const u = {};
        for (const n of names) u[n] = gl.getUniformLocation(p, n);
        return { p, u };
      };
      const common = ['uView', 'uGain', 'uTex', 'uAll', 'uSky', 'uGrid', 'uCoat', 'uHat'];
      this.main = prog(VS, FS(false), common);
      this.down = prog(QUAD, DOWN(false), ['uTex', 'uP']);
      this.blur = prog(QUAD, BLUR, ['uTex', 'uP']);
      // Some TV browsers expose only sRGB render targets. They can still
      // retain the house. Keep the low-memory path for older mobile GPUs.
      this.retained = this.hdr || !!QH.tv;
      const inputs = ['uTex', 'uB1', 'uB2', 'uP', 'uQ'];
      this.lens = prog(QUAD, LENS(false), inputs);
      if (this.retained) {
        // On the TV use four bytes per room pixel instead of eight. Store
        // linear colour at half gain in sRGB so lamp highlights survive.
        // Alpha stays linear and unscaled for premultiplied blending.
        this.roomPeak = QH.tv ? 2 : 1;
        const layers = ['uRooms', 'uWall', 'uRoomPeak'];
        this.actor = prog(VS, FS(true), [...common, 'uScreen']);
        this.mix = prog(TILES, LENS(true), [...inputs, ...layers, 'uBox']);
        this.small = prog(QUAD, DOWN(true), ['uTex', 'uP', ...layers]);
        this.tiles = new Float32Array(28 * 4);
      }
      const uniforms = ['uAll', 'uWind', 'uCamera', 'uSize', 'uPixels', 'uGrid', 'uScreen'];
      this.flakes = prog(SNOW, FLAKE(this.retained), uniforms);
      this.flakeVAO = null;
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      this.vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      // The first flush supplies the storage for this attribute layout.
      [2, 2, 4, 2].reduce((at, n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4);
        return at + n;
      }, 0);
      const ix = new Uint16Array(MANY * 6);
      for (let i = 0; i < MANY; i++) ix.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.none = gl.createVertexArray();
      this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      this.white = this.texture({ w: 1, h: 1, data: new Uint8Array([255, 255, 255, 255]) });
      this.grid = null;
    }

    /* ---------- pictures ---------- */

    // From an image, a canvas, a bitmap (premultiplied already) or {w, h, data}.
    texture(src, o) {
      const gl = this.gl,
        t = gl.createTexture(),
        q = o || {};
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !q.ready);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      const w = src.w || src.naturalWidth || src.width,
        h = src.h || src.naturalHeight || src.height;
      if (src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      const mips = q.mips !== false && w > 4;
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.held = null;
      return { t, w, h };
    }
    // Put a canvas into a texture that is used again and again.
    refill(tex, canvas) {
      const gl = this.gl;
      if (tex.t && (this.now === tex.t || this.runs.includes(tex.t))) this.flush();
      gl.activeTexture(gl.TEXTURE0);
      if (!tex.t) {
        tex.t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex.t);
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
      } else gl.bindTexture(gl.TEXTURE_2D, tex.t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (tex.w === canvas.width && tex.h === canvas.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        tex.w = canvas.width;
        tex.h = canvas.height;
      }
      this.held = null;
      return tex;
    }
    drop(tex) {
      if (!tex || !tex.t) return;
      if (this.now === tex.t || this.runs.includes(tex.t)) {
        // (some of it may still be waiting to be drawn)
        this.flush();
        this.now = null;
      }
      this.gl.deleteTexture(tex.t);
      this.held = null;
    }
    // Somewhere to draw that is not the screen.
    target(w, h, filter, format = 'light') {
      const gl = this.gl,
        t = gl.createTexture(),
        f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (format === 'display') gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      else if (this.hdr && format === 'light') gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      else gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, w, h);
      const q = filter === 'near' ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, q);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.hdr) {
        this.hdr = false;
        gl.deleteTexture(t);
        gl.deleteFramebuffer(f);
        return this.target(w, h, filter, format);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.held = null;
      return { f, t, w, h };
    }
    forget(q) {
      if (!q) return;
      this.gl.deleteTexture(q.t);
      this.gl.deleteFramebuffer(q.f);
    }

    resize(w, h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.wh = [w, h];
      for (const k of ['scene', 'b1', 'b1x', 'b2', 'b2x', 'rooms', 'wall', 'picture']) this.forget(this[k]);
      this.scene = this.target(w, h, 'near');
      if (this.retained) {
        this.rooms = this.target(w, h, 'near', QH.tv ? 'srgb' : 'light');
        this.wall = this.target(w, h, 'near');
        this.picture = this.target(w, h, 'near', 'display');
        this.screen = { w, h, f: null };
      }
      const a = max(2, ceil(w / 4)),
        b = max(2, ceil(h / 4));
      this.b1 = this.target(a, b);
      this.b1x = this.target(a, b);
      const c = max(2, ceil(w / 14)),
        d = max(2, ceil(h / 14));
      this.b2 = this.target(c, d);
      this.b2x = this.target(c, d);
    }

    /* ---------- light ---------- */

    // Two coarse maps of how much light there is: from everything, and from the sky alone.
    light(g) {
      const gl = this.gl;
      this.flush();
      if (!this.grid || this.grid.w !== g.w || this.grid.h !== g.h) {
        if (this.grid) {
          gl.deleteTexture(this.grid.a);
          gl.deleteTexture(this.grid.b);
        }
        const mk = () => {
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, g.w, g.h);
          for (const [k, v] of [
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
            [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
          ])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
          return t;
        };
        gl.activeTexture(gl.TEXTURE0);
        this.grid = { w: g.w, h: g.h, a: mk(), b: mk() };
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, this.grid.a);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, g.w, g.h, gl.RGBA, gl.FLOAT, g.all);
      gl.bindTexture(gl.TEXTURE_2D, this.grid.b);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, g.w, g.h, gl.RGBA, gl.FLOAT, g.sky);
      this.gridAt = [g.x0 - g.cell / 2, g.y0 - g.cell / 2, 1 / (g.w * g.cell), 1 / (g.h * g.cell)];
      this.held = null;
    }

    /* ---------- drawing ---------- */

    // Start drawing into a target. The view is given as scale and offset in its pixels.
    begin(to, zx, zy, ox, oy, clear) {
      const gl = this.gl,
        w = to.w,
        h = to.h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      if (clear) {
        gl.clearColor(clear[0], clear[1], clear[2], clear[3] ?? 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.program = to === this.screen ? this.actor : this.main;
      gl.useProgram(this.program.p);
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      const u = this.program.u;
      gl.uniform1f(u.uGain, to === this.rooms ? 1 / this.roomPeak : 1);
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uAll, 1);
      gl.uniform1i(u.uSky, 2);
      if (this.grid) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.grid.a);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.grid.b);
        gl.uniform4fv(u.uGrid, this.gridAt);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(u.uCoat, 0, 0, 0, 0);
      gl.uniform3f(u.uHat, 0, 0, 0);
      this.dress = this.applied = this.crop = null;
      this.size = [w, h];
      if (!this.retained) this.draws = this.quads = 0;
      this.now = null;
      this.held = null;
      this.n = this.from = this.runs.length = 0;
      this.m = [1, 0, 0, 1, 0, 0];
      this.stack.length = 0;
      this.view(zx, zy, ox, oy);
    }
    view(zx, zy, ox, oy) {
      this.flush();
      const [w, h] = this.size;
      this.eye = [zx, zy, ox, oy];
      // targets are upside down for WebGL and for us alike, so only the picture on the glass is turned over, by the lens
      const flip = this.program === this.actor ? -1 : 1;
      this.gl.uniform4f(this.program.u.uView, (2 * zx) / w, flip * (2 * zy) / h, (2 * ox) / w - 1, flip * ((2 * oy) / h - 1));
    }
    // From now on nothing shows outside this part of the view. clip() with nothing takes it away again.
    clip(x, y, w, h) {
      this.endRun();
      if (x === undefined) {
        this.crop = null;
        return;
      }
      const [zx, zy, ox, oy] = this.eye,
        x0 = floor(x * zx + ox),
        y0 = floor(y * zy + oy);
      const y1 = ceil((y + h) * zy + oy);
      this.crop = [x0, this.program === this.actor ? this.size[1] - y1 : y0, max(0, ceil((x + w) * zx + ox) - x0), max(0, y1 - y0)];
    }
    // Record clipping and costumes alongside texture changes. All the
    // residents share a single vertex upload, even with separate scissors.
    endRun() {
      if (this.n > this.from) this.runs.push(this.now, this.from, this.n - this.from, this.dress, this.crop);
      this.from = this.n;
    }
    flush() {
      if (!this.n) return;
      const { gl, runs } = this;
      this.endRun();
      // Reusing offset zero of a large allocation stalled the LG GPU while
      // it was still reading the previous draw. Stream just the used slice.
      gl.bufferData(gl.ARRAY_BUFFER, this.v, gl.STREAM_DRAW, 0, this.n * 4 * STRIDE);
      gl.activeTexture(gl.TEXTURE0);
      let crop = null;
      for (let i = 0; i < runs.length; i += RUN) {
        const dress = runs[i + 3], box = runs[i + 4];
        if (this.applied !== dress) {
          const u = this.program.u;
          if (dress) {
            const [a, b] = dress;
            gl.uniform4f(u.uCoat, a[0] / 0.62, a[1] / 0.62, a[2] / 0.62, 1);
            gl.uniform3f(u.uHat, b[0] / 0.72, b[1] / 0.72, b[2] / 0.72);
          } else gl.uniform4f(u.uCoat, 0, 0, 0, 0);
          this.applied = dress;
        }
        if (crop !== box) {
          if (!box) gl.disable(gl.SCISSOR_TEST);
          else {
            if (!crop) gl.enable(gl.SCISSOR_TEST);
            gl.scissor(box[0], box[1], box[2], box[3]);
          }
          crop = box;
        }
        if (this.held !== runs[i]) gl.bindTexture(gl.TEXTURE_2D, (this.held = runs[i]));
        gl.drawElements(gl.TRIANGLES, runs[i + 2] * 6, gl.UNSIGNED_SHORT, runs[i + 1] * 6 * 2);
        this.draws++;
      }
      if (crop) gl.disable(gl.SCISSOR_TEST);
      this.quads += this.n;
      this.n = this.from = runs.length = 0;
    }
    use(t) {
      if (this.now !== t) {
        this.endRun();
        this.now = t;
      }
    }
    // Keep a copy of static geometry in world coordinates. Only record a
    // continuous stretch, with no view, clip, uniform or buffer changes.
    record(draw) {
      this.endRun();
      const start = this.n, first = this.runs.length, draws = this.draws;
      draw();
      if (draws !== this.draws) return null;
      this.endRun();
      return {
        white: this.white,
        vertices: this.v.slice(start * 4 * STRIDE, this.n * 4 * STRIDE),
        runs: this.runs.slice(first),
        count: this.n - start
      };
    }
    replay(batch) {
      if (this.n + batch.count > MANY) this.flush();
      this.v.set(batch.vertices, this.n * 4 * STRIDE);
      for (let i = 0; i < batch.runs.length; i += RUN) {
        this.use(batch.runs[i]);
        this.n += batch.runs[i + 2];
      }
    }
    // Pure green becomes this coat, pure blue this hat (see art/briefs/f.md). dye() with nothing goes back to normal.
    dye(coat, hat) {
      if (!coat && !this.dress) return;
      this.endRun();
      this.dress = coat ? [lin(coat), lin(hat)] : null;
    }
    push() {
      this.stack.push(this.m);
      this.m = this.m.slice();
    }
    pop() {
      this.m = this.stack.pop();
    }
    move(x, y) {
      const m = this.m;
      m[4] += m[0] * x + m[2] * y;
      m[5] += m[1] * x + m[3] * y;
    }
    turn(a) {
      if (!a) return;
      const m = this.m,
        c = cos(a),
        s = sin(a),
        [p, q, r, t] = m;
      m[0] = p * c + r * s;
      m[1] = q * c + t * s;
      m[2] = r * c - p * s;
      m[3] = t * c - q * s;
    }
    scale(x, y) {
      const m = this.m;
      m[0] *= x;
      m[1] *= x;
      m[2] *= y;
      m[3] *= y;
    }
    // Four corners in order, with their places in the picture.
    face(t, x0, y0, u0, v0, x1, y1, u1, v1, x2, y2, u2, v2, x3, y3, u3, v3, r, g, b, a, lit, add) {
      // (what is not a number would light up half the house)
      const sum = x0 + y0 + x1 + y1 + x2 + y2 + x3 + y3 + r + g + b + a;
      if (sum !== sum) return;
      this.use(t);
      if (this.n >= MANY) this.flush();
      const v = this.v,
        m = this.m,
        [p, q, s, w, e, f] = m;
      let k = this.n * 4 * STRIDE;
      const put = (x, y, U, V) => {
        v[k] = p * x + s * y + e;
        v[k + 1] = q * x + w * y + f;
        v[k + 2] = U;
        v[k + 3] = V;
        v[k + 4] = r;
        v[k + 5] = g;
        v[k + 6] = b;
        v[k + 7] = a;
        v[k + 8] = lit;
        v[k + 9] = add;
        k += STRIDE;
      };
      put(x0, y0, u0, v0);
      put(x1, y1, u1, v1);
      put(x2, y2, u2, v2);
      put(x3, y3, u3, v3);
      this.n++;
    }
    quad(tex, x, y, w, h, u0, v0, u1, v1, c, a, lit, add) {
      this.face(tex, x, y, u0, v0, x + w, y, u1, v0, x + w, y + h, u1, v1, x, y + h, u0, v1, c[0], c[1], c[2], a, lit, add);
    }
    rect(x, y, w, h, c, a, lit, add) {
      this.quad(this.white.t, x, y, w, h, 0.5, 0.5, 0.5, 0.5, c, a === undefined ? 1 : a, lit || 0, add || 0);
    }
    // Two colours, top to bottom or left to right.
    fade(x, y, w, h, c0, a0, c1, a1, side, lit, add) {
      if (this.now !== this.white.t) this.use(this.white.t);
      if (this.n >= MANY) this.flush();
      const v = this.v,
        [p, q, s, z, e, f] = this.m;
      let k = this.n * 4 * STRIDE;
      const put = (X, Y, c, a) => {
        v[k] = p * X + s * Y + e;
        v[k + 1] = q * X + z * Y + f;
        v[k + 2] = v[k + 3] = 0.5;
        v[k + 4] = c[0];
        v[k + 5] = c[1];
        v[k + 6] = c[2];
        v[k + 7] = a;
        v[k + 8] = lit || 0;
        v[k + 9] = add || 0;
        k += STRIDE;
      };
      put(x, y, c0, a0);
      put(x + w, y, side ? c1 : c0, side ? a1 : a0);
      put(x + w, y + h, c1, a1);
      put(x, y + h, side ? c0 : c1, side ? a0 : a1);
      this.n++;
    }
    glow(x, y, r, c, a, sharp) {
      this.quad(this.now || this.white.t, x - r, y - r, r * 2, r * 2, 0, 0, 1, 1, c, a, sharp ? 4 : 3, 1);
    }
    // A soft blot: shadows, mostly.
    blot(x, y, rx, ry, c, a) {
      this.quad(this.now || this.white.t, x - rx, y - ry, rx * 2, ry * 2, 0, 0, 1, 1, c, a, 3, 0);
    }
    line(x0, y0, x1, y1, w, c, a, add, w1) {
      const d = hypot(x1 - x0, y1 - y0) || 1,
        nx = (-(y1 - y0) / d) * w * 0.5,
        ny = ((x1 - x0) / d) * w * 0.5,
        k = w1 === undefined ? 1 : w1 / w;
      this.face(
        this.now || this.white.t,
        x0 + nx,
        y0 + ny,
        0,
        0,
        x1 + nx * k,
        y1 + ny * k,
        1,
        0,
        x1 - nx * k,
        y1 - ny * k,
        1,
        1,
        x0 - nx,
        y0 - ny,
        0,
        1,
        c[0],
        c[1],
        c[2],
        a,
        5,
        add || 0
      );
    }

    /* ---------- the lens ---------- */

    pass(p, to, tex, x, y, z, w) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
      gl.viewport(0, 0, to ? to.w : this.wh[0], to ? to.h : this.wh[1]);
      gl.useProgram(p.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex.t);
      gl.uniform1i(p.u.uTex, 0);
      gl.uniform4f(p.u.uP, x, y, z, w);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    snow(snow, view, t, n, k, size) {
      if (!n) return;
      this.flush();
      const { gl, flakes, gridAt } = this, { cam, rest, vw, vh, dpr } = view;
      if (!this.flakeVAO) {
        this.flakeVAO = gl.createVertexArray();
        gl.bindVertexArray(this.flakeVAO);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(snow.f.flatMap(f => [f.x, f.y, f.z, f.k, f.s])), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      } else gl.bindVertexArray(this.flakeVAO);
      gl.useProgram(flakes.p);
      const u = flakes.u;
      gl.uniform1i(u.uAll, 1);
      gl.uniform4f(u.uGrid, (cam.x - gridAt[0]) * gridAt[2], (cam.y - gridAt[1]) * gridAt[3], gridAt[2] / cam.z, gridAt[3] / cam.z);
      gl.uniform4f(u.uWind, snow.shift, snow.fall * k, t, min(1, snow.thick * 1.6));
      gl.uniform4f(u.uCamera, (cam.x - rest.x) * cam.z * 0.5, (cam.y - rest.y) * cam.z * 0.5, this.retained ? -1 : 1, size * 2.5 * dpr);
      gl.uniform4f(u.uSize, vw * 1.1, vh * 1.08, 2 / vw, 2 / vh);
      gl.uniform2f(u.uPixels, this.wh[0], this.wh[1]);
      if (this.retained) gl.uniform4f(u.uScreen, this.exposure, this.dark, 1 / this.wh[0], 1 / this.wh[1]);
      gl.drawArraysInstanced(gl.POINTS, 0, n, snow.thick > 0.03 ? 3 : 1);
      this.draws++;
      gl.bindVertexArray(this.vao);
      gl.useProgram(this.program.p);
    }
    damage(x, y, w, h) {
      const [zx, zy, ox, oy] = this.eye, [width, height] = this.wh;
      const i = this.dirty++ * 4;
      // Room gutters do not overlap. Clear each rectangle before its first
      // quad is queued, so transparent arch edges and splats cannot build up.
      const left = floor(x * zx + ox), top = floor(y * zy + oy);
      const right = ceil((x + w) * zx + ox), bottom = ceil((y + h) * zy + oy);
      if (!this.cleanRooms) {
        const { gl } = this;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(left, top, right - left, bottom - top);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.SCISSOR_TEST);
      }
      this.tiles[i] = left / width;
      this.tiles[i + 1] = 1 - bottom / height;
      this.tiles[i + 2] = right / width;
      this.tiles[i + 3] = 1 - top / height;
    }
    // The floors above the shops are opaque once the rooms have been
    // painted. Changes behind them only show around the four outer edges.
    exterior(left, top, right, bottom) {
      const x0 = max(0, min(1, left)), x1 = max(0, min(1, right));
      const y0 = 1 - max(0, min(1, bottom)), y1 = 1 - max(0, min(1, top));
      this.tiles.set([0, 0, x0, 1, x1, 0, 1, 1, x0, 0, x1, y0, x0, y1, x1, 1], this.dirty * 4);
      this.dirty += 4;
    }
    backdrop(o, repaint) {
      const gl = this.gl, [w, h] = this.wh;
      if (repaint) {
        this.dirty = 1;
        this.tiles.set([0, 0, 1, 1]);
      }
      if (this.dirty) this.finish(o);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.picture.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      this.begin(this.screen, 1, 1, 0, 0);
      this.exposure = o.exposure;
      this.dark = o.dark;
      gl.uniform4f(this.actor.u.uScreen, o.exposure, o.dark, 1 / w, 1 / h);
    }
    finish(o) {
      const gl = this.gl,
        { scene, b1, b1x, b2, b2x } = this;
      this.flush();
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.none);
      if (this.retained) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, this.rooms.t);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, this.wall.t);
      }
      if (!this.retained || o.bloomDue) {
        if (this.retained) this.plates(this.small);
        this.bloom(o);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.retained ? this.picture.f : null);
      gl.viewport(0, 0, this.wh[0], this.wh[1]);
      const lens = this.retained ? this.mix : this.lens;
      const { p, u } = lens;
      if (this.retained) this.plates(lens);
      else gl.useProgram(p);
      [scene, b1, b2].forEach((q, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, q.t);
      });
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uB1, 1);
      gl.uniform1i(u.uB2, 2);
      gl.uniform4f(u.uP, o.exposure || 1, o.bloom === undefined ? 1 : o.bloom, o.dark || 0, (o.t || 0) % 61);
      gl.uniform4f(u.uQ, o.colour === undefined ? 1.06 : o.colour, 0, 0, 0);
      if (this.retained) {
        gl.uniform4fv(u.uBox, this.tiles, 0, this.dirty * 4);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dirty);
      } else gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.held = null;
    }
    plates({ p, u }) {
      const gl = this.gl;
      gl.useProgram(p);
      gl.uniform1i(u.uRooms, 3);
      gl.uniform1i(u.uWall, 4);
      gl.uniform1f(u.uRoomPeak, this.roomPeak);
    }
    bloom(o) {
      const { scene, b1, b1x, b2, b2x } = this;
      this.pass(this.retained ? this.small : this.down, b1, scene, 1 / scene.w, 1 / scene.h, o.over === undefined ? 0.55 : o.over, 0);
      this.pass(this.blur, b1x, b1, 1 / b1.w, 0, 0, 0);
      this.pass(this.blur, b1, b1x, 0, 1 / b1.h, 0, 0);
      this.pass(this.down, b2, b1, 1 / b1.w, 1 / b1.h, 0, 0);
      this.pass(this.blur, b2x, b2, 1.6 / b2.w, 0, 0, 0);
      this.pass(this.blur, b2, b2x, 0, 1.6 / b2.h, 0, 0);
    }
  }
  QH.Gl = Gl;
  void floor;
  void min;
})(typeof window !== 'undefined' ? window : globalThis);
