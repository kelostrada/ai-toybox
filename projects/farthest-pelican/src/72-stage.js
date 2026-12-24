/* ───────────────────────── stage: the parts of a panel that are not solid objects ─────────────────────────
   sky    a full-screen drawing, one function per world
   ground a plane under the wheels, patterned in the shader
   strip  a cut-out ridge standing at some depth, like scenery flats
   cast   objects squashed along the light to make hard, flat shadows */
const G_PAGE = G_NOISE + G_INK + `uniform float uT,uX,uSlim; uniform vec2 uRes; out vec4 o; const float PI=3.14159265;
float az(vec3 r){ return atan(r.x,-r.z); } float el(vec3 r){ return asin(clamp(r.y,-1.,1.)); }
/* stars as ink dots, laid out on a cube so they never bunch at a pole */
float stars(vec3 r,float k,float dens,float size){ vec3 a=abs(r); vec2 q; float f; if(a.x>a.y&&a.x>a.z){ q=r.yz/a.x; f=r.x>0.?1.:2.; } else if(a.y>a.z){ q=r.xz/a.y; f=r.y>0.?3.:4.; } else { q=r.xy/a.z; f=r.z>0.?5.:6.; }
  q*=k; vec2 i=floor(q),c=fract(q)-.5; vec2 h=h22(i+f*91.7); float on=step(h21(i*1.7+f*13.1),dens); float px=length(fwidth(q))*.7071; float rad=mix(.6,2.1,pow(h21(i+f*7.),6.))*size*uPx; float d=length(c-(h-.5)*.7)/max(px,1e-6); return on*(1.-smoothstep(rad-.6,rad+.6,d))*smoothstep(.5,.3,px); }   /* px jumps where two faces of the cube meet: no stars there */
/* a bank of round heads: returns height of the outline at x */
float heads(float x,float s){ float y=0.; for(int k=0;k<2;k++){ float i=floor(x); for(int j=-1;j<=1;j++){ float c=i+float(j), h=h11(c+s+float(k)*37.); float d=x-(c+.5+(h-.5)*.5), r=.55+.45*h11(c*1.7+s+3.); y=max(y,sqrt(max(r*r-d*d,0.))*(.55+.75*h)*(k==0?1.:.62)); } x=x*2.1+5.3; } return y; }
`;
const VS_PLANE = `uniform mat4 uVP; uniform vec4 uPlane; uniform float uX,uRake; out vec3 vW; out vec2 vP; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 p=vec3(c.x*uPlane.x,uPlane.y,mix(uPlane.z,uPlane.w,c.y*.5+.5)); p.y-=p.z*uRake; vW=p; vP=vec2(p.x+uX,p.z); gl_Position=uVP*vec4(p,1.); }`;
const VS_STRIP = `uniform mat4 uVP; uniform vec4 uStrip; uniform float uX; out vec3 vW; out vec2 vP; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec3 p=vec3((c.x*2.-1.)*uStrip.x,mix(uStrip.y,uStrip.z,c.y),uStrip.w); vW=p; vP=vec2(p.x+uX,p.y); gl_Position=uVP*vec4(p,1.); }`;
const VS_CAST = V_MESH + `uniform vec4 uCast; out vec3 vW; void main(){ vec4 w=uM*vec4(place(aPos),1.); w.xyz-=uCast.xyz*(w.y-uCast.w)/uCast.y; w.y=uCast.w; vW=w.xyz; vec4 c=uVP*w; c.z-=.00006*c.w; gl_Position=c; }`;
const FS_CAST = G_INK + G_LIGHT + `in vec3 vW; out vec4 o; uniform vec4 uTone; uniform vec2 uClip; void main(){ if(vW.z<uClip.x||vW.z>uClip.y) discard; vec3 c=uTone.rgb; float H=hatch(dot(vW,vec3(.55,0.,.83)),.5)*uTone.a; o=print(haze(0,mix(c,uInk[0],H),vW)); }`;
PROG.cast = makeProgram(VS_CAST, FS_CAST, 'cast');
const emptyVAO = gl.createVertexArray();

const Stage = {
  compile(w) {
    if (w.prog) return; w.prog = {};
    w.prog.sky = makeProgram(VS_SKY, G_PAGE + `in vec3 vR; uniform vec3 uEye;\n${w.sky}\nvoid main(){ o=print(sky(normalize(vR))); }`, w.id + ' sky');
    if (w.ground) w.prog.ground = makeProgram(VS_PLANE, G_PAGE + G_LIGHT.replace('uniform vec3 uEye;', 'uniform vec3 uEye;') + `in vec3 vW; in vec2 vP;\n${w.ground}\nvoid main(){ float s=sunlit(0,vW,vec3(0.,1.,0.)); vec3 c=ground(vP,vW,s); o=print(haze(0,c,vW)); }`, w.id + ' ground');
    if (w.strip) w.prog.strip = makeProgram(VS_STRIP, G_PAGE + G_LIGHT + `in vec3 vW; in vec2 vP; uniform int uK;\n${w.strip}\nvoid main(){ float h=ridge(vP.x); float d=vP.y-h, fw=max(fwidth(d),1e-6), W=.95*uPx*clamp(26./abs(vW.z),.42,1.); if(d>fw*(W+1.)) discard; float e=.01*max(abs(vW.z),1.)*.1; float sl=(ridge(vP.x+e)-ridge(vP.x-e))/(2.*e); vec3 c=face(vP,h,sl); float L=1.-smoothstep(W-.6,W+.6,abs(d)/fw); c=mix(c,uInk[0],L); o=print(haze(0,c,vW)); o.a=1.-smoothstep(W-.6,W+.6,d/fw); }`, w.id + ' strip');
  },
  sky(w) { const u = frameUniforms(w.prog.sky); gl.uniformMatrix4fv(u.uIVP, false, V.ivp); gl.uniform3fv(u.uEye, V.eye); if (w.skyU) w.skyU(u); gl.bindVertexArray(emptyVAO); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); },
  ground(w, y = 0, zFar = -900, zNear = 60, half = 900) { const u = frameUniforms(w.prog.ground); gl.uniform4f(u.uPlane, half, y, zNear, zFar); gl.uniform1f(u.uRake, w.rake || 0); if (w.groundU) w.groundU(u); gl.bindVertexArray(emptyVAO); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); },
  strip(w, k, z, y0 = -4, y1 = 60, half = 400) { const u = frameUniforms(w.prog.strip); gl.uniform4f(u.uStrip, half, y0, y1, z); gl.uniform1i(u.uK, k); gl.bindVertexArray(emptyVAO); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE); },
  cast(parts, sun, y, tone, hatchAmt = .25, clip = [-1e5, 1e5]) { const u = frameUniforms(PROG.cast); gl.uniform2fv(u.uClip, clip); gl.uniform4f(u.uCast, sun[0], sun[1], sun[2], y); gl.uniform4f(u.uTone, ...tone, hatchAmt); gl.disable(gl.CULL_FACE); for (const q of parts) if (!q.noCast) { gl.uniformMatrix4fv(u.uM, false, q.m || IDENT); q.g.draw(q.i); } gl.enable(gl.CULL_FACE); }
};
/* Scatter: call fn(cell id, x) for every cell of width dx within ±L of the rider, at scroll X. */
const scatter = (X, dx, L, fn) => { for (let i = floor((X - L) / dx), e = ceil((X + L) / dx); i <= e; i++) fn(i, i * dx - X); };
