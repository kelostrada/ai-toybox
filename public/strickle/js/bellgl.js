/* bellgl.js — the bell itself, in WebGL2, shaded with chalk hatching.
 *
 * The wall section goes up as a small texture; the vertex shader spins it
 * round the axis and adds the vibration, so a new shape or a new note costs
 * one texture upload. Strokes follow the turning marks a lathe would leave.
 */
(function (root) {
  'use strict';
  const M = 72;            // stations along the wall
  const MAXM = 8;          // vibration modes shown at once

  const VS = `#version 300 es
  precision highp float; precision highp sampler2D;
  layout(location=0) in vec3 aG;            // station, angle 0..1 (or depth through the wall), part
  uniform sampler2D uProf, uMode, uEn;
  uniform mat4 uVP; uniform vec2 uTh;       // visible angle range
  uniform vec4 uPose;                       // x, y, scale, swing angle
  uniform float uPivot;                     // swing axis height (bell units)
  uniform float uA[${MAXM}]; uniform float uN[${MAXM}]; uniform int uK;
  out vec3 vN, vP, vL; out vec4 vQ; out float vD, vEn; flat out int vPart;
  vec3 rot(vec3 p){ float c=cos(uPose.w), s=sin(uPose.w); return vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); }
  void main(){
    int part=int(aG.z+.5); vPart=part;
    int i=int(aG.x+.5);
    float th, w=0.; vec4 a, b; int ro=0, ri=1;
    vec2 pz, nn; float s; vec2 T;
    if(part<=2){ th=mix(uTh.x,uTh.y,aG.y);
      if(part==0){ a=texelFetch(uProf,ivec2(i,0),0); b=texelFetch(uProf,ivec2(i,2),0); pz=a.xy; nn=a.zw; s=b.x; w=0.; }
      else if(part==2){ a=texelFetch(uProf,ivec2(i,1),0); b=texelFetch(uProf,ivec2(i,2),0); pz=a.xy; nn=a.zw; s=b.y; w=1.; }
      else { a=texelFetch(uProf,ivec2(${M},0),0); b=texelFetch(uProf,ivec2(${M},1),0); w=aG.x; pz=mix(a.xy,b.xy,w); vec2 t=normalize(b.xy-a.xy+1e-6); nn=vec2(-t.y,t.x); if(nn.y>0.)nn=-nn; s=w; i=${M}; }
    } else { th= part==3? uTh.x : uTh.y; w=aG.y; a=texelFetch(uProf,ivec2(i,0),0); b=texelFetch(uProf,ivec2(i,1),0); pz=mix(a.xy,b.xy,w); nn=vec2(0.); s=texelFetch(uProf,ivec2(i,2),0).x; }
    float ct=cos(th), st=sin(th);
    vec3 er=vec3(ct,0.,st), et=vec3(-st,0.,ct), ez=vec3(0.,1.,0.);
    vec3 d=vec3(0.); float dw=0., dwt=0.; float D=0.;
    for(int k=0;k<uK;k++){
      vec3 m=mix(texelFetch(uMode,ivec2(i,2*k),0).xyz, texelFetch(uMode,ivec2(i,2*k+1),0).xyz, w);
      float n=uN[k], cn=cos(n*(th-3.14159265)), sn=sin(n*(th-3.14159265));
      d+=uA[k]*(m.x*cn*er+m.y*sn*et+m.z*cn*ez);
      float nd=m.x*nn.x+m.z*nn.y; D+=uA[k]*nd*cn; dwt+=-uA[k]*n*nd*sn;
    }
    vec3 p=er*pz.x+ez*pz.y+d;
    vec3 N= part<=2 ? normalize(er*nn.x+ez*nn.y - et*dwt/max(pz.x,.05)) : (part==3? -et : et);
    p.y-=uPivot; p=rot(p); vL=p; N=rot(N);
    vP=vec3(uPose.xy,0.)+p*uPose.z; vN=N; vQ=vec4(s,th,pz.x,w); vD=D;
    vEn = part>=3 ? mix(mix(texelFetch(uEn,ivec2(i,2),0).x,texelFetch(uEn,ivec2(i,1),0).x,min(1.,w*2.)),texelFetch(uEn,ivec2(i,0),0).x,max(0.,w*2.-1.)) : 0.;
    gl_Position=uVP*vec4(vP,1.);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec3 vN, vP, vL; in vec4 vQ; in float vD, vEn; flat in int vPart; out vec4 o;
  uniform sampler2D uTooth, uText; uniform vec2 uTile, uOff; uniform vec3 uEye, uSun, uInk, uChalk, uBody, uMetal, uRed;
  uniform float uPitch, uDpr, uFade, uNodal, uShowE, uMolten, uMeltY, uSpin, uLetter; uniform vec4 uBand; // z0, z1, repeat, on
  float g;
  float lay(float c){ const float k=.17; float l=mix(-k,1.+k,clamp(c,0.,1.)); return smoothstep(g-k,g+k,l); }
  float rule(float q,float w){ float d=abs(fract(q)-.5)*2., a=max(fwidth(q)*1.6,1e-4); return (1.-smoothstep(w-a,w+a,d))*smoothstep(.0,.12,w); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float edge(float d,float px){ return 1.-smoothstep(px*.45,px*1.35,abs(d)/max(fwidth(d),1e-6)); }
  void main(){
    g=texture(uTooth,(gl_FragCoord.xy+uOff)/uTile).r;
    vec3 N=normalize(vN), V=normalize(uEye-vP);
    float nv=dot(N,V); 
    vec3 col; float dark=0., white=0., al=1.;
    float px=uDpr;
    if(vPart<=2){
      if(vPart!=1 && nv<0.) N=-N;
      float ndl=dot(N,uSun);
      float wob=(vn(vec2(vQ.y*3.,vQ.x*26.))-.5)*.55+(vn(vec2(vQ.y*11.,vQ.x*60.))-.5)*.22;
      float q=vQ.x/uPitch+wob, id=floor(q);
      float press=.72+.5*vn(vec2(vQ.y*5.+id*1.7,id*.37));
      col=uBody;
      if(vPart==0){
        float t=ndl*.5+.5; 
        vec3 H=normalize(uSun+V); float sp=pow(max(dot(N,H),0.),26.);
        float rim=smoothstep(.72,1.,1.-abs(nv))*smoothstep(.0,.9,N.x);         // light coming back off the wall
        float sh=smoothstep(.74,.16,t)*(1.-.55*rim);
        float hi=smoothstep(.80,1.0,t)*.9+sp*.7+rim*.30;
        dark=max(lay(sh*.62)*.55, lay(rule(q,sh*.95)*press*min(1.,sh*1.9)));
        float q2=(vQ.x*.9+vQ.y*.20)/uPitch*.92+wob;                             // cross-hatch in the deepest part
        dark=max(dark, lay(rule(q2,smoothstep(.55,1.,sh)*.6)*.8));
        white=max(lay(hi*.42)*.75, lay(rule(q+.5,min(.92,hi*.9))*press*min(1.,hi*1.5)));
        // turned mouldings: a pair of raised wires above the soundbow and at the shoulder
        for(int k=0;k<4;k++){ float z=k==0?uBand.x:k==1?uBand.y:k==2?uBand.y+.012:uBand.z; float dd=(vQ.x-z); 
          float e=edge(dd-.0022,px*1.1), f=edge(dd+.0022,px*1.0); if(uBand.w>0.){ dark=max(dark,lay(e*.9)); white=max(white*(1.-e),lay(f*.75)*smoothstep(.1,.5,t)); } }
        if(uBand.w>0. && vQ.x>uBand.x && vQ.x<uBand.y){                          // the inscription, cast in relief
          float v=(vQ.x-uBand.x)/(uBand.y-uBand.x), a0=(fract(.5-(vQ.y-uSpin)/6.28318)-.5)*uLetter;
          vec2 uv=vec2(.5+a0,v), dx=dFdx(uv), dy=dFdy(uv); if(abs(dx.x)>.3)dx=vec2(0.); if(abs(dy.x)>.3)dy=vec2(0.);
          float on=step(abs(a0),.499), m=textureGrad(uText,uv,dx,dy).r*on, m2=textureGrad(uText,uv+vec2(.0011,.050),dx,dy).r*on;
          dark*=.22; white*=.30; dark=max(dark,lay(smoothstep(.15,.8,m)*1.1)); white=max(white*(1.-m),lay(clamp(m2-m,0.,1.)*1.1)); }
      } else if(vPart==2){
        float deep=smoothstep(.0,.75,vL.y*0.+ (1.-smoothstep(.0,.55,vQ.x*0.)) )*0.;
        float t=ndl*.5+.5; float sh=clamp(1.08-t*.72,0.,1.);
        dark=max(lay(sh*.80)*.72, lay(rule(q,.35+sh*.55)*press));
        float q2=(vQ.x*.9-vQ.y*.22)/uPitch*.9+wob; dark=max(dark,lay(rule(q2,sh*.55)*.9));
        white=lay(rule(q+.5,smoothstep(.62,1.,t)*.5)*.6);
      } else {
        float t=ndl*.5+.5; dark=max(lay(.42)*.5,lay(rule(vQ.y*vQ.z/uPitch*.8+wob*.3,.45)*.7)); white=lay(smoothstep(.4,.9,t)*.5);
      }
      // where a mode is at rest: nodal lines, in white, as if you had sprinkled sand
      if(uNodal>0.){ float e=edge(vD,px*1.5); white=max(white,lay(e*uNodal)); }
      // silhouettes and creases
      float sil=edge(nv,px*1.7); dark=max(dark,lay(sil*.95)); white*=1.-sil;
      if(vPart==1){ float e=max(edge(vQ.w,px*1.1),edge(1.-vQ.w,px*1.0)); dark=max(dark,lay(e*.95)); }
      col=mix(col,uInk,dark); col=mix(col,uChalk,white*(1.-dark*.35));
    } else {
      // fresh-cut metal
      float e=max(edge(vQ.w,px*1.45),edge(1.-vQ.w,px*1.45));
      vec2 h=vL.xy; float dia=(h.x*.74+h.y*.70)/uPitch*.62; if(vPart==4) dia=(vL.z*.74+h.y*.7)/uPitch*.62;
      float tw=.30+.12*vn(h*40.);
      col=mix(uMetal*.93,min(vec3(1.),uMetal*1.07),g);
      float en=clamp(vEn,0.,1.)*uShowE;
      dark=lay(rule(dia,tw)*.62)*(1.-uShowE*.8);
      col=mix(col,uMetal*.56,dark*.8);
      col=mix(col,uRed,lay(pow(en,.8)*1.05)*.92);
      if(vPart==4) col*=.86;
      col=mix(col,uInk,lay(e));
    }
    if(uMolten>0.){ // being poured: metal rises in the mould
      float lvl=smoothstep(.012,-.012,vL.y-uMeltY); 
      vec3 hot=mix(vec3(.93,.28,.07),vec3(1.,.93,.62),clamp(.55+.45*g-(1.-uMolten)*.9+.25*(1.-abs(nv)),0.,1.));
      float ring=edge(vL.y-uMeltY,px*2.2);
      vec3 mould=mix(uBody,uInk,lay((edge(nv,px*1.2))*.9+rule(vQ.x/uPitch,.12)*.25));
      vec3 lit=mix(col,hot,uMolten);
      col=mix(mould,lit,lvl); col=mix(col,vec3(1.,.97,.8),ring*step(.02,uMolten)*.9);
      al=mix(max(edge(nv,px*1.2),.16),1.,max(lvl,1.-step(.001,uMolten)));
    }
    al*=uFade; o=vec4(col*al,al);
  }`;

  function build(canvas, opt) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!(opt && opt.keep) });
    if (!gl) return null;
    const NT = (opt && opt.segments) || 160, CW = 6;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const U = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i); U[a.name.replace('[0]', '')] = gl.getUniformLocation(pr, a.name); }

    // geometry: outer face, lip, inner face, then the two cut faces
    const v = [], ix = []; const ranges = {};
    const grid = (nx, ny, f, part) => { const b = v.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const [p, q] = f(i, j); v.push(p, q, part); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = b + i * (ny + 1) + j, c = a + ny + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); } };
    grid(M, NT, (i, j) => [i, j / NT], 0); grid(1, NT, (i, j) => [i, j / NT], 1); grid(M, NT, (i, j) => [i, j / NT], 2); ranges.skin = [0, ix.length];
    let s0 = ix.length; grid(M, CW, (i, j) => [i, j / CW], 3); grid(M, CW, (i, j) => [i, j / CW], 4); ranges.cut = [s0, ix.length - s0];
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);

    const ftex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const tProf = ftex(), tMode = ftex(), tEn = ftex(), tClap = ftex();
    const put = (t, w, h, d) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, d); };
    put(tMode, M + 1, 2 * MAXM, new Float32Array((M + 1) * 2 * MAXM * 4)); put(tEn, M + 1, 3, new Float32Array((M + 1) * 3 * 4));
    const tTooth = gl.createTexture(); let toothSize = 0;
    const setTooth = (d, n) => { toothSize = n; gl.bindTexture(gl.TEXTURE_2D, tTooth); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); };
    const tText = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tText); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const setText = (cv) => { gl.bindTexture(gl.TEXTURE_2D, tText); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };

    /* contour → texture: row 0 outer (r z nr nz), row 1 inner, row 2 arclengths */
    function contour(S, m) {
      const d = new Float32Array((M + 1) * 3 * 4);
      let so = 0, si = 0;
      for (let k = 0; k <= M; k++) {
        const a = Math.max(0, k - 1), b = Math.min(m, k + 1), o = k * 4, q = (M + 1 + k) * 4, w = (2 * (M + 1) + k) * 4;
        let tx = S.ro[b] - S.ro[a], tz = S.zo[b] - S.zo[a], l = Math.hypot(tx, tz) || 1;
        d[o] = S.ro[k]; d[o + 1] = S.zo[k]; d[o + 2] = -tz / l; d[o + 3] = tx / l;
        tx = S.ri[b] - S.ri[a]; tz = S.zi[b] - S.zi[a]; l = Math.hypot(tx, tz) || 1;
        d[q] = S.ri[k]; d[q + 1] = S.zi[k]; d[q + 2] = tz / l; d[q + 3] = -tx / l;
        if (k) { so += Math.hypot(S.ro[k] - S.ro[k - 1], S.zo[k] - S.zo[k - 1]); si += Math.hypot(S.ri[k] - S.ri[k - 1], S.zi[k] - S.zi[k - 1]); }
        d[w] = so; d[w + 1] = si;
      }
      return { d, so, si };
    }
    let cur = null;
    function setShape(shape) { const S = root.Profile.sample(shape, M), c = contour(S, M); put(tProf, M + 1, 3, c.d); cur = { S, len: c.so, d: c.d }; return cur; }

    /* mode shapes: list of {x (FE vector), ns (stations)} normalised so max normal motion = 1 */
    function setModes(list) {
      const d = new Float32Array((M + 1) * 2 * MAXM * 4);
      list.slice(0, MAXM).forEach((m, k) => {
        const ns = m.x.length / 9; let mx = 1e-9;
        for (let i = 0; i < ns; i++) { const p = i * 9 + 6; mx = Math.max(mx, Math.hypot(m.x[p], m.x[p + 2])); }
        const f = (m.sign || 1) / mx;
        for (let i = 0; i <= M; i++) {
          const t = i / M * (ns - 1), a = Math.min(ns - 2, t | 0), g = t - a;
          for (let side = 0; side < 2; side++) { // row 2k outer, 2k+1 inner
            const o = side ? 0 : 6, q = ((2 * k + side) * (M + 1) + i) * 4;
            for (let c = 0; c < 3; c++) d[q + [0, 1, 2][c]] = f * (m.x[a * 9 + o + c] * (1 - g) + m.x[(a + 1) * 9 + o + c] * g);
          }
        }
      });
      put(tMode, M + 1, 2 * MAXM, d);
    }
    function setEnergy(e) { // e: {ns, v: Float32Array(ns*3)} 0..1, layer 0 inside
      const d = new Float32Array((M + 1) * 3 * 4);
      if (e) for (let i = 0; i <= M; i++) { const t = i / M * (e.ns - 1), a = Math.min(e.ns - 2, t | 0), g = t - a; for (let c = 0; c < 3; c++) d[(c * (M + 1) + i) * 4] = e.v[a * 3 + c] * (1 - g) + e.v[(a + 1) * 3 + c] * g; }
      put(tEn, M + 1, 3, d);
    }
    { // the clapper is a little body of revolution too
      const P = [[.0, .60], [.018, .6], [.016, .45], [.017, .30], [.022, .2], [.05, .165], [.062, .125], [.05, .085], [.024, .058], [.02, .02], [.017, -.02], [.0, -.03]];
      const X = P.map((p) => Math.max(.001, p[0])), Z = P.map((p) => p[1]);
      const F = root.Profile.spline(X, Z), S = { ro: new Float64Array(M + 1), zo: new Float64Array(M + 1), ri: new Float64Array(M + 1), zi: new Float64Array(M + 1) }, o = [0, 0];
      for (let k = 0; k <= M; k++) { const u = k / M * (P.length - 1), i = Math.min(P.length - 2, u | 0); root.Profile.at(F, i, u - i, o); S.ro[k] = Math.max(.001, o[0]); S.zo[k] = o[1]; S.ri[k] = S.ro[k] * .5; S.zi[k] = S.zo[k]; }
      put(tClap, M + 1, 3, contour(S, M).d);
    }

    const cam = { vp: new Float32Array(16), eye: [0, 0, 6], w: 1, h: 1 };
    /* camera: ppu = pixels per bell unit at the section plane; cx,cy = where world (0,0) lands */
    function camera(w, h, ppu, cx, cy, yaw, pitch, dist) {
      const f = dist, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      // view rotation R = Rx(pitch)·Ry(yaw)
      const R = [[cyw, 0, -syw], [sp * syw, cp, sp * cyw], [cp * syw, -sp, cp * cyw]];
      const sx = 2 * ppu / w, sy = 2 * ppu / h, ox = 2 * cx / w - 1, oy = 1 - 2 * cy / h, n = f - 3, F = f + 3;
      // clip = [sx f x + ox w', sy f y + oy w', …, w'] with w' = f - z
      const A = (F + n) / (F - n), B = -2 * F * n / (F - n), m = cam.vp;
      for (let c = 0; c < 3; c++) {
        const x = R[0][c], y = R[1][c], z = R[2][c];
        m[c * 4] = sx * f * x - ox * z; m[c * 4 + 1] = sy * f * y - oy * z; m[c * 4 + 2] = -A * z; m[c * 4 + 3] = -z;
      }
      m[12] = ox * f; m[13] = oy * f; m[14] = A * f + B; m[15] = f;
      cam.eye = [R[2][0] * f, R[2][1] * f, R[2][2] * f]; cam.w = w; cam.h = h; cam.R = R; cam.f = f; cam.ppu = ppu; cam.cx = cx; cam.cy = cy;
    }
    function project(x, y, z) { const m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * cam.w, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * cam.h]; }
    function unproject(px, py) { // onto the plane z = 0
      let x = (px - cam.cx) / cam.ppu, y = (cam.cy - py) / cam.ppu;
      for (let i = 0; i < 8; i++) { const [a, b] = project(x, y, 0); x += (px - a) / cam.ppu; y += (b - py) / cam.ppu; }
      return [x, y];
    }

    function begin(dpr) {
      const W = Math.round(cam.w * dpr), H = Math.round(cam.h * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pr); gl.bindVertexArray(vao);
      const bind = (u, t, n) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[n], u); };
      bind(1, tMode, 'uMode'); bind(2, tEn, 'uEn'); bind(3, tTooth, 'uTooth'); bind(4, tText, 'uText'); bind(0, tProf, 'uProf');
      gl.uniformMatrix4fv(U.uVP, false, cam.vp); gl.uniform3fv(U.uEye, cam.eye);
      gl.uniform2f(U.uTile, toothSize, toothSize); gl.uniform1f(U.uDpr, dpr);
      gl.uniform2f(U.uOff, 0, (toothSize - (H % toothSize)) % toothSize);
    }
    /* o: x y scale rot pivot open pitch colours modes{n,a} nodal energy band fade molten meltY clapper */
    function bell(o) {
      const set3 = (n, c) => gl.uniform3f(U[n], c[0] / 255, c[1] / 255, c[2] / 255);
      set3('uInk', o.ink); set3('uChalk', o.chalk); set3('uBody', o.body); set3('uMetal', o.metal); set3('uRed', o.red);
      const l = o.sun || [-0.5, 0.52, 0.69], ll = Math.hypot(...l); gl.uniform3f(U.uSun, l[0] / ll, l[1] / ll, l[2] / ll);
      gl.uniform4f(U.uPose, o.x || 0, o.y || 0, o.scale || 1, o.rot || 0); gl.uniform1f(U.uPivot, o.pivot || 0);
      const A = new Float32Array(MAXM), N = new Float32Array(MAXM), K = o.modes ? Math.min(MAXM, o.modes.length) : 0;
      for (let i = 0; i < K; i++) { A[i] = o.modes[i].a; N[i] = o.modes[i].n; }
      gl.uniform1fv(U.uA, A); gl.uniform1fv(U.uN, N); gl.uniform1i(U.uK, K);
      gl.uniform1f(U.uPitch, o.pitch || 0.0125); gl.uniform1f(U.uFade, o.fade == null ? 1 : o.fade); gl.uniform1f(U.uNodal, o.nodal || 0); gl.uniform1f(U.uShowE, o.energy || 0);
      gl.uniform1f(U.uMolten, o.molten || 0); gl.uniform1f(U.uMeltY, o.meltY == null ? 9 : o.meltY);
      const b = o.band; gl.uniform4f(U.uBand, b ? b[0] : 0, b ? b[1] : 0, b ? b[2] : 0, b ? 1 : 0); gl.uniform1f(U.uSpin, o.spin == null ? 1.5708 : o.spin); gl.uniform1f(U.uLetter, o.letter || 1);
      const open = o.open == null ? 0 : o.open, T0 = Math.PI, T1 = 3 * Math.PI - open * Math.PI / 2;
      gl.uniform2f(U.uTh, T0, T1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tProf);
      gl.drawElements(gl.TRIANGLES, ranges.skin[1], gl.UNSIGNED_INT, 0);
      if (open > 0.002) gl.drawElements(gl.TRIANGLES, ranges.cut[1], gl.UNSIGNED_INT, ranges.cut[0] * 4);
      if (o.clapper != null) {
        gl.bindTexture(gl.TEXTURE_2D, tClap); gl.uniform1i(U.uK, 0); gl.uniform4f(U.uBand, 0, 0, 0, 0); gl.uniform1f(U.uNodal, 0);
        const cs = (o.clapLen || 1), pv = o.clapTop, sc = (o.scale || 1);
        // hang it from the crown staple: that point moves with the bell, then it swings on its own
        const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), dy = pv - (o.pivot || 0);
        gl.uniform4f(U.uPose, (o.x || 0) - s * dy * sc, (o.y || 0) + c * dy * sc, sc * cs, o.clapper); gl.uniform1f(U.uPivot, 0.6);
        gl.uniform2f(U.uTh, 0, 2 * Math.PI); set3('uBody', [o.body[0] * .8, o.body[1] * .8, o.body[2] * .82]);
        gl.drawElements(gl.TRIANGLES, 6 * M * NT, gl.UNSIGNED_INT, 0);
        gl.bindTexture(gl.TEXTURE_2D, tProf);
      }
    }
    return { gl, canvas, setShape, setModes, setEnergy, setTooth, setText, camera, project, unproject, begin, bell, cam, M, MAXM, get cur() { return cur; } };
  }
  /* Phones throw graphics contexts away when they feel like it, so remember what was uploaded and put it back. */
  function BellGL(canvas, opt) {
    let g = build(canvas, opt); if (!g) return null; const kept = {}, out = { canvas, M, MAXM, get gl() { return g.gl; }, get cur() { return g.cur; }, get cam() { return g.cam; } };
    for (const k of ['setShape', 'setModes', 'setEnergy', 'setTooth', 'setText', 'camera']) out[k] = (...a) => { kept[k] = a; return g[k](...a); };
    for (const k of ['project', 'unproject', 'begin', 'bell']) out[k] = (...a) => g[k](...a);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { g = build(canvas, opt); for (const k in kept) g[k](...kept[k]); });
    return out;
  }
  root.BellGL = BellGL;
})(window);
