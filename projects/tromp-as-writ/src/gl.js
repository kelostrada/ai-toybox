/* Just enough WebGL2 and vector maths for this page. World axes: x across the loom, y up, d away from the weaver. */
const V = {
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; },
};
const M4 = {
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; },
  look(eye,at){ const f=V.norm(V.sub(at,eye)), r=V.norm(V.cross([0,1,0],f)), u=V.cross(f,r);
    return new Float32Array([r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -V.dot(r,eye),-V.dot(u,eye),V.dot(f,eye),1]); },
  /* pinhole camera given in pixels: focal length f, principal point (cx,cy) measured from the top left */
  pinhole(f,cx,cy,w,h,near,far){ return new Float32Array([2*f/w,0,0,0, 0,2*f/h,0,0, -(2*cx/w-1),-(1-2*cy/h),-(far+near)/(far-near),-1, 0,0,-2*far*near/(far-near),0]); },
  ortho(r,t,near,far){ return new Float32Array([1/r,0,0,0, 0,1/t,0,0, 0,0,-2/(far-near),0, 0,0,-(far+near)/(far-near),1]); },
  apply(m,p){ const x=p[0],y=p[1],z=p[2]; return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14], m[3]*x+m[7]*y+m[11]*z+m[15]]; },
  /* translate to p, tilting by a about the x axis */
  place(p,a){ const c=Math.cos(a),s=Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, p[0],p[1],p[2],1]); },
};
function makeProgram(gl, name, vs, fs, attribs){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type); gl.shaderSource(s,'#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n'+src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name+': '+gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  (attribs||[]).forEach((a,i)=>gl.bindAttribLocation(p,i,a));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name+': '+gl.getProgramInfoLog(p));
  const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;
  for(let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i); u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name); }
  return {p,u};
}
