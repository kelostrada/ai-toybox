/* The microscope. One WebGL program lights the ice the way Julius Rheinberg lit specimens in
   the 1890s: a coloured ground, and coloured light arriving from the sides, so that every
   slope in the ice takes the colour of the lamp it leans towards. */
const LAMPS = { // ground (centre, edge), air the crystal has dried, ice, the four lamps around it, and a colour to point with
  ultra: { name: 'Blue',   ground: ['#2f4cc4', '#17288a'], dry: '#13236f', ice: '#e9f0ff', lamps: ['#ffffff', '#2b57d8', '#ffacca', '#92ecff'], mark: '#ffd25e' },
  wine:  { name: 'Red',    ground: ['#93233f', '#5a142b'], dry: '#4b0f22', ice: '#f8f0ff', lamps: ['#fffdfa', '#7d479c', '#ffb488', '#bfe6ff'], mark: '#ffd25e' },
  teal:  { name: 'Green',  ground: ['#137b80', '#085058'], dry: '#064550', ice: '#e6fffa', lamps: ['#fffdf2', '#2272a0', '#ffc0a0', '#b4f7ee'], mark: '#ffcf6b' },
  plum:  { name: 'Violet', ground: ['#6a3b68', '#3f2349'], dry: '#37193f', ice: '#f1eaff', lamps: ['#fff8ec', '#5a45a8', '#ffa08c', '#b9d4ff'], mark: '#ffd25e' },
  rust:  { name: 'Orange', ground: ['#c9602e', '#833318'], dry: '#6b2a13', ice: '#f2f6ff', lamps: ['#ffffff', '#6f5aa6', '#ffd9a0', '#bfeaff'], mark: '#8defff' },
};
const core = SnowCore(), { WIDTH } = core;
const palette = name => { const l = LAMPS[name]; return [...l.ground, l.dry, l.ice, ...l.lamps, l.mark].map(core.hex); };
const blend = (p, q, t) => p.map((c, i) => c.map((v, k) => v + (q[i][k] - v) * t));
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D F; uniform vec2 px, ctr; uniform float ppc, N;
uniform vec3 g0, g1, shade, cI, cA, cB, cC, cD, cH; uniform float ground, clock, dim, rim; uniform vec2 reach; uniform vec3 hot; uniform vec4 T;
out vec4 o;
const float S3 = 1.7320508075688772, K = 1.0471975511965976;
vec4 site(ivec2 q){                       // any lattice site, looked up in the one wedge we store
  int i=q.x, j=q.y; if(j<0){i+=j;j=-j;} if(j>i){int t=i;i=j;j=t;} if(j<0){i+=j;j=-j;}
  return float(i+j)>N ? vec4(0.,0.,1.,0.) : texelFetch(F, ivec2(j+1,i), 0);
}
void main(){
  vec2 p=(gl_FragCoord.xy-ctr)/ppc, X=p.yx;                         // one arm points up
  vec2 s=vec2(X.x<0.?-1.:1., X.y<0.?-1.:1.); X*=s;                  // fold into the wedge
  float r=length(X), a=r>0.?atan(X.y,X.x):0., rot=0., fl=1.;
  if(a>K){ a-=K; rot=K; } if(a>K*.5){ a=K-a; fl=-1.; } X=r*vec2(cos(a),sin(a));
  float fj=X.y*2./S3, fi=X.x-fj*.5; ivec2 c0=ivec2(floor(vec2(fi,fj)+.5));
  float sw=0., h=0., v=0., hh=0.; vec2 g=vec2(0.), gw=vec2(0.);
  for(int u=-2;u<=2;u++) for(int w=-2;w<=2;w++){
    ivec2 q=c0+ivec2(u,w); vec2 d=vec2(float(q.x)+float(q.y)*.5, float(q.y)*S3*.5)-X; float r2=dot(d,d); if(r2>3.6) continue;
    float k=exp(-2.*r2); vec4 t=site(q); if(t.a>clock) t.x=0.;
    sw+=k; h+=k*t.x; v+=k*t.z; g+=4.*d*k*t.x; gw+=4.*d*k; if(t.x>0.&&t.y>=hot.x&&t.y<=hot.y) hh+=k; }
  h/=sw; v/=sw; hh/=sw; g=(g-h*gw)/sw;                               // smooth thickness and its slope
  if(fl<0.) g=vec2(.5*g.x+.5*S3*g.y, .5*S3*g.x-.5*g.y);              // unfold the slope again
  g=vec2(cos(rot)*g.x-sin(rot)*g.y, sin(rot)*g.x+cos(rot)*g.y)*s; g=g.yx;
  float m=length(g), az=m>1e-5?atan(g.y,g.x):0.;
  float dry=1.-smoothstep(0.,1.,v);                                  // where the crystal has used up the vapour
  if(reach.y>0.) dry*=1.-smoothstep(reach.x,reach.y,r);
  if(rim>0.) dry*=1.-smoothstep(.74,1.,length(gl_FragCoord.xy-ctr)/rim);
  float ice=smoothstep(0.,.9,h), ring=.96*(1.-exp(-m*T.x)), k=ice*(T.y+T.z*min(h,4.));
  vec4 c=max(vec4(0.), .5+.5*cos(az-vec4(2.25,-.89,4.,.5)));
  float wA=pow(c.x,1.3), wB=c.y*c.y, wC=.75*c.z*c.z*c.z, wD=.75*c.w*c.w*c.w;
  vec3 lamp=(cA*wA+cB*wB+cC*wC+cD*wD)/(wA+wB+wC+wD);
  float spec=pow(max(0.,dot(normalize(vec3(-g*.6,1.)), normalize(vec3(-.45,.62,.64)))),30.);
  vec3 film=.14*cos(vec3(0.,2.1,4.2)+h*4.2); film-=dot(film,vec3(.299,.587,.114));   // thin-film colour, same brightness
  vec3 body=(cI+film)*k*(1.-ring)+lamp*ring+vec3(spec*ice*T.w);
  float al=1.-(1.-k)*(1.-ring);
  body=mix(body, cH*(dot(body,vec3(.299,.587,.114))*1.1+ice*.42), hh*hot.z);   // the letter you point at
  float lit=mix(1., dim, 1.-hh*hot.z);
  vec3 rgb=body*lit; float A=al*lit; A=max(A, max(rgb.r,max(rgb.g,rgb.b)));
  rgb+=shade*dry*(1.-A); A=1.-(1.-A)*(1.-dry);
  if(ground>.5){ rgb+=mix(g0,g1,smoothstep(0.,1.05,length(gl_FragCoord.xy-px*.5)/length(px*.5)))*(1.-A); A=1.; }
  o=vec4(min(rgb,vec3(1.)),min(A,1.));
}`;
class Microscope {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) throw new Error('This browser has no WebGL 2');
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = this.p = gl.createProgram();
    const vs = make(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.),0.,1.); }'), fs = make(gl.FRAGMENT_SHADER, FRAGMENT);
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p) || 'The shader did not link');
    gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); this.u = new Map();
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }
  loc(n) { let l = this.u.get(n); if (l === undefined) this.u.set(n, l = this.gl.getUniformLocation(this.p, n)); return l; }
  load(ice) { const { gl } = this, rows = ice.length / 4 / WIDTH; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WIDTH, rows, 0, gl.RGBA, gl.FLOAT, ice); }
  draw(colours, { ppc, x, y, ground = 0, clock = 1e9, dim = 1, hot = [1, 0, 0], rim = 0, reach = [0, 0], white = false }) {
    const { gl, cv } = this, f = (n, v) => gl.uniform1f(this.loc(n), v), t = core.LIGHT; gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(this.loc('px'), cv.width, cv.height); gl.uniform2f(this.loc('ctr'), x ?? cv.width / 2, y ?? cv.height / 2); gl.uniform3fv(this.loc('hot'), hot); gl.uniform4f(this.loc('T'), t.ring, t.base, t.gain, t.spec);
    f('ppc', ppc); f('N', core.MAXR); f('ground', ground); f('clock', clock); f('dim', dim); f('rim', rim); gl.uniform2fv(this.loc('reach'), reach);
    ['g0', 'g1', 'shade', 'cI', 'cA', 'cB', 'cC', 'cD'].forEach((n, i) => gl.uniform3fv(this.loc(n), colours[i])); gl.uniform3fv(this.loc('cH'), white ? [1, 1, 1] : colours[8]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
