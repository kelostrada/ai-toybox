/* ───────────────────────── panel 11 · the Deep Field · 10 billion light-years ─────────────────────────
   A field, then. Every flower is a galaxy. The sky is a photographic plate, where stars are always black. */
WORLDS.push({
  id: 'deep-field', light: { sun: norm([-.40, .74, .54]), lit: [1, 1, .985], shd: [.80, .80, .92], ink: hex('#2a2c50'), amb: [.7, .72, .88], fog: hex('#f6e3cf'), fogP: [9, .021, .96, 0] }, air: .2, grav: .7, wind: .35, rake: .05,
  bump: x => .010 * noise1(x * 1.6) + .004 * noise1(x * 5.3),
  sky: `
  vec3 blot(vec3 c,vec3 r,float f){ vec3 S=normalize(vec3(sin(f*2.63)*1.7,.035+.42*h11(f+3.),-1.)); float k=dot(r,S); if(k<.95) return c; vec3 X=normalize(cross(vec3(0.,1.,0.),-S)),U=cross(-S,X); float R=mix(.006,.019,pow(h11(f+1.),2.)); vec2 q=vec2(dot(r,X),dot(r,U))/R; float a=f*1.9; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; q.y*=mix(1.1,3.,h11(f+5.)); float d=length(q); if(d>1.6) return c; vec3 c0=c; float th=atan(q.y,q.x); vec3 t=h11(f+8.)>.5?vec3(.90,.55,.50):vec3(.45,.55,.82); c=mix(c,mix(c,t,.35),edge(1.-d)); float sp=cos(th*2.-log(d+.1)*5.); c=mix(c,t*.75,edge(sp-.25)*edge(.95-d)*.75); c=mix(c,uSkyInk,edge(.22-d)); return mix(c0,c,step(d,1.25)); }
  vec3 sky(vec3 r){ float e=el(r); vec3 c=mix(vec3(.975,.860,.780),vec3(.965,.915,.850),smoothstep(-.01,.10,e)); c=mix(c,vec3(.950,.930,.880),smoothstep(.08,.35,e)); float neb=fbm(vec2(az(r)*2.6,e*6.)+3.); c=mix(c,vec3(.895,.840,.870),edge(neb-.56)*.55); c=mix(c,vec3(.840,.800,.870),edge(neb-.63)*.5);
    c=mix(c,uSkyInk,stars(r,30.,.62,1.15)*.95); c=mix(c,uSkyInk,stars(r.yzx,62.,.45,.9)*.85); for(int i=0;i<26;i++) c=blot(c,r,float(i)); return c; }`.replace(/uSkyInk/g, 'vec3(.165,.172,.314)'),
  ground: `
  vec3 ground(vec2 p,vec3 w,float s){ float z=length(w-uEye); float n=fbm3(p*vec2(.16,.30)); vec3 c=vec3(.560,.720,.600); c=mix(c,vec3(.675,.800,.650),edge(n-.44)); c=mix(c,vec3(.480,.645,.570),edge(.33-n)); c=mix(c,vec3(.790,.860,.700),edge(n-.60));
    /* blades of grass, drawn standing up */
    if(z<34.){ for(int k=0;k<3;k++){ float f=float(k); vec2 g=p*vec2(mix(9.,3.6,f*.5),mix(4.6,1.6,f*.5)); g.x+=h11(floor(g.y)+f*7.)*5.; vec2 i=floor(g), q=fract(g)-.5; float h=h21(i+f*31.); float lean=(h-.35)*.5+.10*sin(uT*1.3+p.x*.6); float d=q.x-lean*(q.y+.5)*(q.y+.5); float on=step(h21(i+f*17.+3.),.46)*step(-.42,q.y)*step(q.y,.18+.25*h); float fade=smoothstep(mix(9.,34.,f*.5),mix(5.,17.,f*.5),z); c=mix(c,uInk[0],pen(d,.8)*on*fade*.62); } }
    return mix(c*vec3(.70,.72,.88),c,s); }`,
  strip: `
  float ridge(float x){ float k=float(uK), s=mix(20.,110.,k*.5); return s*(.05+.13*vn(vec2(x/s*.8+k*9.,k))+.03*vn(vec2(x/s*2.7,k+4.)))+(k<.5?.25*vn(vec2(x*2.4,1.)):0.); }
  vec3 face(vec2 p,float h,float sl){ float k=float(uK), s=mix(20.,110.,k*.5); vec3 a=mix(vec3(.590,.740,.620),vec3(.760,.800,.740),k*.5), b=mix(vec3(.680,.800,.660),vec3(.830,.845,.780),k*.5); vec3 c=mix(a,b,edge(fbm3(p/s*vec2(4.,9.)+k*3.)-.47)); vec2 g=p/s*vec2(34.,60.); vec2 i=floor(g), q=fract(g)-.5; float H=h21(i+k*9.); float d=length(q-(h22(i)-.5)*.5); vec3 t=H>.86?vec3(.93,.50,.48):H>.78?vec3(.98,.78,.36):H>.72?vec3(.42,.52,.86):vec3(1.,.97,.90); c=mix(c,t,edge(mix(.10,.24,H)-d)*step(.58,H)); c=mix(c,uInk[0],hatch(p.x*1.3+p.y*.5,.45)*edge(-sl-.05)*.22); return c; }`,
  setup() {
    const m = this.m = {}, K = 40;
    /* a spiral on a stem; the disc's own shader branch draws the arms */
    { const g = new Geo(); g.ink('#ffffff', 'planet', .9, 0); const row = (r, y) => Array.from({ length: K + 1 }, (_, j) => { const a = TAU * j / K; return g.vert([r * cos(a), y + .10 * (1 - r) * (y > 0 ? 1 : .2), r * sin(a)], [0, y > 0 ? 1 : -1, 0], j / K, r); }); const T = [0, .25, .5, .75, .94, 1].map(r => row(max(r, 1e-4), .028)), B = [0, .5, 1].map(r => row(max(r, 1e-4), -.028)); for (const [R, up] of [[T, 1], [B, 0]]) for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < K; j++) up ? g.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]) : g.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1]); const eT = T[T.length - 1], eB = B[B.length - 1]; for (let j = 0; j < K; j++) g.quad(eT[j], eT[j + 1], eB[j + 1], eB[j]); m.disc = g.build('galaxy'); }
    { const g = new Geo(), p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([.07 * sin(t * 2.2) * t, t, 0]); } g.ink('#5f8f78', 'plain', .7, 0).tube(p, t => mix(.020, .012, t), 5); g.ink('#6fa286', 'plain', .7, 0); for (const [y, s] of [[.24, 1], [.42, -1]]) { const rows = []; for (let i = 0; i <= 6; i++) { const t = i / 6, w = .055 * sin(clamp(t * .92 + .06) * PI), row = []; for (let j = 0; j < 6; j++) { const a = TAU * j / 6; row.push([s * t * .26, y + t * .16 - t * t * .10 + .006 * sin(a), w * cos(a)]); } rows.push(row); } g.skin(rows, true, s > 0 ? false : true); } m.stem = g.build('stem'); }
    { const g = new Geo(); g.ink('#fff6e4', 'matte', .8, 0).sphere(1, 20, 12); const r = RNG(9); for (let i = 0; i < 70; i++) { const d = norm([r(-1, 1), r(-1, 1), r(-1, 1)]); g.stroke(mul(d, 1.0), mul(d, 1.42), .55); } m.clock = g.build('elliptical'); }
    this.i = { disc: new Instances(560), stem: new Instances(640), clock: new Instances(90) };
  },
  tints: ['#f2797a', '#f7b04a', '#6f8fe0', '#fff1d8', '#b79be6', '#f59fb4', '#8fc4ea'].map(h => hex(h)),
  bloom(i, n, x, z, h, s, t) { const c = this.tints[floor(hash(n * 1.9 + 3) * 7) % 7], sway = .05 * sin(t * 1.2 + n) + .03 * sin(t * 2.7 + n * 2), base = [x, -z * this.rake - .01, z], M = mChain(mT(base), mRZ(sway - .06 + (hash(n + 21) - .5) * .22), mRX((hash(n + 22) - .4) * .25)); i.stem.add(mMul(M, mS(h, h, h)), [.42 + .1 * hash(n), .64, .53]);
    const topP = mPt(M, [.07 * sin(2.2) * h, h, 0]); if (hash(n * 2.7) > .88) i.clock.add(mMul(mT(topP), mS(s * .46)), [1, .94, .82]); else { const tl = mix(.25, 1.25, hash(n + 23)), az = (hash(n + 24) - .5) * 1.5; i.disc.add(mChain(mT(topP), mRY(az), mRX(tl), mRY(n * 1.3 + t * mix(.10, .35, hash(n + 25))), mS(s, s, s)), c, [0, hash(n + 26) > .5 ? 1 : -1, 0, hash(n + 27)]); } },
  draw(X, t) {
    const { m, i } = this; for (const k in i) i[k].clear();
    for (const [z0, z1, dx, L, a] of [[-1.05, -2.2, .30, 11, 0], [-2.2, -4.5, .30, 14, 200], [-4.5, -9, .42, 20, 400], [-9, -18, .62, 32, 600], [-18, -34, 1.1, 52, 800]]) scatter(X, dx, L, (n, x) => { const h = hash(n * 1.13 + a), k = hash(n + a + 5); this.bloom(i, n + a, x + h * dx, mix(z0, z1, k), mix(.22, .72, hash(n + a + 7)) * (a ? 1.1 : .8), mix(.075, .20, pow(hash(n + a + 9), 1.6)) * (1 + a * .0009), t); });
    scatter(X, .75, 9, (n, x) => { const h = hash(n + 990); if (h > .35) this.bloom(i, n + 1000, x + h * .5, mix(1.05, 2.4, hash(n + 991)), mix(.10, .24, hash(n + 992)), mix(.06, .11, hash(n + 993)), t); });
    for (const k in i) i[k].upload(); Stage.sky(this); Stage.strip(this, 2, -420, -40, 60, 3800); Stage.strip(this, 1, -170, -20, 40, 1600); Stage.strip(this, 0, -66, -10, 30, 700); Stage.ground(this, -.004, -300, 14, 900);
    const P = [{ g: m.stem, i: i.stem }, { g: m.disc, i: i.disc }, { g: m.clock, i: i.clock }]; drawParts(P, { hull: 1.7, pen: .8 });
  }
});
