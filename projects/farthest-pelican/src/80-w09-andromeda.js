/* ───────────────────────── panel 10 · Andromeda · 2.5 million light-years ─────────────────────────
   The road is a causeway of hydrogen. There really is one, a faint bridge of gas between Andromeda and its
   neighbour. It runs past the reader, swings round behind the rider and climbs to the rim of the galaxy. */
WORLDS.push({
  id: 'andromeda', light: { sun: norm([.30, .52, .80]), lit: [1, .985, .97], shd: [.50, .50, .80], ink: hex('#12122e'), amb: [.38, .40, .72], fog: hex('#23235a'), fogP: [14, .0042, .78, 0] }, air: 0, grav: .02, wind: 0, lamp: 1,
  sky: `
  /* a spiral drawn the way an engraver would: flat tones for the disc, pen lines that follow the arms, dust in solid ink */
  vec3 spiral(vec3 c0,vec3 r,vec3 S,float roll,float tilt,float R,float spin,float hand,float big){ S=normalize(S); float k=dot(r,S); if(k<.6) return c0; vec3 X=normalize(cross(vec3(0.,1.,0.),-S)),U=cross(-S,X); vec2 q=vec2(dot(r,X),dot(r,U))/k/R; float cr=cos(roll),sr=sin(roll); q=mat2(cr,-sr,sr,cr)*q; vec2 d=vec2(q.x,q.y/tilt); float rho=length(d); if(rho>1.5) return c0; vec3 c=c0;
    float th=atan(d.y,d.x)*hand, n=fbm(d*2.7+3.), m=fbm3(d*10.+n*3.), lr=log(rho+.045); float ph=th*2.-lr*6.4+spin+(n-.5)*2.4; float arm=.5+.5*cos(ph), env=smoothstep(1.18,.22,rho), rag=(m-.5);
    c=mix(c,vec3(.135,.130,.345),edge(env+rag*.34-.075)); c=mix(c,vec3(.200,.190,.480),edge(env+arm*.20+rag*.40-.30));
    float lit=arm*(.62+.38*env)+env*.52+rag*.62; c=mix(c,vec3(.330,.330,.700),edge(lit-.80)); c=mix(c,vec3(.545,.520,.880),edge(lit-.99)); c=mix(c,mix(vec3(.80,.76,.97),vec3(1.,.80,.70),smoothstep(.62,.22,rho)),edge(lit-1.16)); c=mix(c,vec3(1.,.915,.800),edge(lit-1.36));
    float pl=rule(ph*1.2732,.75)*smoothstep(1.02,.80,rho)*smoothstep(.10,.24,rho); c=mix(c,vec3(.085,.075,.215),pl*.42*big);
    /* the bulge, a lamp behind the dust */
    float bul=length(q*vec2(1.,1.95))-.050*arm*smoothstep(.02,.16,rho)-.040*rag; c=mix(c,vec3(1.,.800,.680),edge(.150-bul)); c=mix(c,vec3(1.,.880,.735),edge(.100-bul)); c=mix(c,vec3(1.,.960,.860),edge(.052-bul)); c=mix(c,vec3(1.,.998,.965),edge(.020-bul)); c=mix(c,vec3(.42,.22,.30),rule(ph*1.2732,.6)*smoothstep(.10,.17,rho)*smoothstep(.40,.30,rho)*edge(.165-bul)*.35*big);
    float near=smoothstep(.05,-.10,q.y/tilt); float lane=cos(ph+1.55+(n-.5)*.9), wide=mix(.955,.80,smoothstep(.10,.55,rho))+.10*smoothstep(.75,1.05,rho)+rag*.36; float on=smoothstep(mix(.40,.115,near),mix(.52,.17,near),rho)*step(rho,1.04); c=mix(c,vec3(.080,.070,.205),edge(lane-wide)*on);
    c=mix(c,vec3(.93,.92,1.),stars(r,mix(120.,210.,big),clamp(env*.55+arm*.35,0.,.9),.70)*step(rho,1.12)); c=mix(c,vec3(1.,.975,.92),stars(r.yzx,120.,clamp(env*.40,0.,.8),1.)*big*step(rho,1.1)); c=mix(c,vec3(1.,.47,.58),stars(r.zxy,74.,clamp((arm-.62)*1.5,0.,.62),1.5)*big*smoothstep(.22,.34,rho)*smoothstep(1.0,.86,rho));
    return mix(c0,c,step(rho,1.3)); }
  vec3 fuzz(vec3 c,vec3 r,vec3 S,float R,float sq,float roll,vec3 a,vec3 b){ S=normalize(S); float k=dot(r,S); if(k<.9) return c; vec3 X=normalize(cross(vec3(0.,1.,0.),-S)),U=cross(-S,X); vec2 q=vec2(dot(r,X),dot(r,U))/R; float cr=cos(roll),sr=sin(roll); q=mat2(cr,-sr,sr,cr)*q; float d=length(q*vec2(1.,sq)), on=step(d,1.6); c=mix(c,a,edge(1.-d)*.7*on); c=mix(c,mix(a,b,.6),edge(.66-d)*on); c=mix(c,b,edge(.34-d)*on); return c; }
  vec3 sky(vec3 r){ float e=el(r), a=az(r); vec3 c=mix(vec3(.105,.100,.265),vec3(.052,.050,.155),smoothstep(-.05,.5,abs(e))); c=mix(c,vec3(.080,.076,.215),edge(fbm(vec2(a*2.1+3.,e*4.))-.56)*.8); c=mix(c,vec3(.80,.80,1.),stars(r,34.,.40,.95)); c=mix(c,vec3(1.,.90,.82),stars(r.zxy,60.,.26,.8)*.8);
    for(int i=0;i<18;i++){ float f=float(i); vec3 S=vec3(sin(f*2.4)*1.5,-.16+.44*h11(f+3.),-1.); c=fuzz(c,r,S,mix(.0035,.0085,h11(f)),mix(1.2,3.4,h11(f+7.)),f*1.7,vec3(.36,.33,.60),vec3(.93,.84,.86)); }
    c=spiral(c,r,vec3(mix(.120,-.026,uSlim),mix(.062,.030,uSlim),-1.),mix(.36,.62,uSlim),.30,mix(.345,.225,uSlim),-uT*.010,1.,1.); c=fuzz(c,r,vec3(-.098,-.064,-1.),.0125,1.15,.2,vec3(.62,.50,.62),vec3(1.,.93,.80)); c=fuzz(c,r,vec3(.300,.018,-1.),.021,1.9,-.5,vec3(.55,.48,.66),vec3(1.,.92,.82)); c=spiral(c,r,vec3(-.66,.085,-1.),-.55,.60,.105,uT*.012+2.,-1.,0.); return c; }`,
  setup() {
    this.i = { road: new Instances(300), far: new Instances(760), star: new Instances(130) }; const g = new Geo(), p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, R = i & 1 ? .30 : 1; p.push([R * cos(a), R * sin(a)]); } this.star4 = g.ink('#fff3d0', 'glow', 1, 0).poly(p, .12).build('star4');
    /* the way ahead, by arc length from the rider */
    const K = [[0, 0, 0], [12, 0, 0], [34, 0, -5], [62, -.2, -26], [78, -.4, -58], [70, -.3, -92], [44, .1, -118], [21, .8, -146], [15, 2.0, -184], [36, 4.2, -226], [66, 7.4, -262], [94, 12.5, -300]], W = this.way = []; let s = 0, q = K[0];
    for (let i = 0; i <= 600; i++) { const v = spline(K, i / 600); s += len(sub(v, q)); W.push([s, ...v]); q = v; }
  },
  /* position and size of the road s metres ahead */
  along(s) { if (s <= 6) return [s, this.road(s), 0]; const W = this.way; let a = 0, b = W.length - 1; while (b - a > 1) { const m = a + b >> 1; W[m][0] < s ? a = m : b = m; } const t = clamp((s - W[a][0]) / (W[b][0] - W[a][0] || 1)), p = W[a], q = W[b]; return [mix(p[1], q[1], t), mix(p[2], q[2], t) + this.road(s) * smooth(26, 8, s), mix(p[3], q[3], t)]; },
  road: x => .26 * sin(x * .11 + .6) * smooth(2.5, 16, abs(x)) - .0012 * x * x * smooth(4, 30, max(-x, 0)),
  draw(X, t) {
    const { i } = this, end = this.way[this.way.length - 1][0] - 2, tint = (x, w) => { const p = smooth(.28, .95, noise1(x * .21) + .40 * noise1(x * .83 + 9)), k = .955 + .075 * w; return lerp3([.655, .715, 1], [.95, .735, .885], p).map(v => min(v * k, 1)); }; i.road.clear(); i.far.clear(); i.star.clear();
    const lane = [[0, .40, .33], [-.46, .46, .38], [.44, .46, .36], [-1.0, .62, .44], [.95, .58, .40], [-1.7, .90, .50], [1.55, .74, .48], [2.2, .95, .52]];
    lane.forEach(([z, dx, r0], j) => scatter(X, dx, 11, (n, x) => { const h = hash2(n, j + 5), r = r0 * mix(.72, 1.25, h) * (j ? 1 : .95), y = this.road(x), top = j === 0 ? .022 : j < 3 ? -.03 - .09 * h : -.10 - .13 * h - max(z - .9, 0) * .16, w = hash2(n + 9, j); i.road.add(mChain(mT(x + (h - .5) * dx * .7, y + top - r * .9, z + (w - .5) * .22), mS(r * 1.12, r * .9, r)), tint(n * dx + z * 1.7, w)); }));
    /* further off, fewer and larger puffs, handed on along the bend */
    for (const [s0, s1, dx, r0, wide, j] of [[10.5, 60, 1.1, .62, 1.35, 20], [58, 150, 1.9, .95, 1.7, 40], [148, end, 2.6, 1.15, 1.7, 60]]) for (let n = ceil((X + s0) / dx); n * dx - X < s1; n++) for (let k = 0; k < 4; k++) { const s = n * dx - X, h = hash2(n, j + k), w = hash2(n + 9, j + k), p = this.along(s + (h - .5) * dx), u = this.along(s + 1.5), dir = norm([u[0] - p[0], 0, u[2] - p[2]]), o = ((k + .5) / 4 - .5) * wide * 1.9 + (w - .5) * .8, r = r0 * mix(.50, 1.25, h * h) * (1 + s * .0018) * smooth(end, end - 90, s); i.far.add(mChain(mT(p[0] - dir[2] * o, p[1] - r * .8 + (hash2(n + 3, j + k) - .6) * .5, p[2] + dir[0] * o), mS(r * 1.1, r * .72, r * 1.1)), tint(n * dx + 40, w)); }
    scatter(X, 1.05, 26, (n, x) => { const h = hash(n + 5), z = h > .3 ? -mix(1.6, 9, hash(n + 1)) : mix(.8, 2.4, hash(n + 1)), s = mix(.018, .055, pow(hash(n + 2), 2)) * (1 + max(-z, 0) * .08); i.star.add(mChain(mT(x + h, this.road(x) + mix(-.7, 2.1, hash(n + 3)) * (z > 0 ? .3 : 1), z), mRZ(.15 * sin(t + n)), mS(s * (1 + .2 * sin(t * 2.2 + n * 3)))), [1, .95, .80]); });
    i.road.upload(); i.far.upload(); i.star.upload(); Stage.sky(this); drawParts([{ g: ballFar(), i: i.far }], { hull: 1.6, pen: 0 }); drawParts([{ g: ball(), i: i.road }], { hull: 2.0, pen: 0 }); drawParts([{ g: this.star4, i: i.star }], { hull: 0, pen: 0 });
  }
});
