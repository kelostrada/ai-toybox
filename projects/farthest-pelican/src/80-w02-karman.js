/* ───────────────────────── panel 3 · the Kármán line · 100 km ───────────────────────── */
WORLDS.push({
  id: 'edge-of-space', light: { sun: norm([.70, .34, .60]), lit: [1, 1, .985], shd: [.42, .56, .80], ink: hex('#0a0f26'), amb: [.3, .5, .6], fog: hex('#1b3f63'), fogP: [30, .01, 0, 0] }, air: .25, grav: .9, wind: .3,
  sky: `
  /* a curtain of light hung along a folded path; where it turns edge-on the folds overlap and brighten */
  float pathA(float s,float k){ return mix(-1.60,1.60,s)+.33*sin(s*15.+k*2.4+uT*.10)+.028*sin(s*37.-k+uT*.07); }
  vec3 curtain(vec3 c,float a,float e,float k,float lift,float tall,float amt){ if(e<lift-.13||e>lift+.44) return c;                                   /* only the folds near this bearing can matter */
    int i0=max(int((a+1.6-.37)*30.),0), i1=min(int((a+1.6+.37)*30.)+1,96); float a0=pathA(float(i0)/96.,k);
    for(int i=i0;i<i1;i++){ float s1=float(i+1)/96., a1=pathA(s1,k); if((a-a0)*(a-a1)<=0.){ float f=(a-a0)/(a1-a0), s=(float(i)+f)/96.; float turn=clamp(2.8/(abs(a1-a0)*96.+.42),.62,2.6), end=smoothstep(.01,.06,s)*smoothstep(.99,.94,s);
        float near=sin(s*15.+k*2.4+uT*.10); float base=lift-.036*near+.022*sin(s*6.+k)+.10*(s-.5)*(k-2.);   /* the path swings toward us and away again, so the hem of each fold curls */
          float H=tall*(.55+.65*vn(vec2(s*7.+k*5.,k)))*(.75+.4*s); float q=(e-base)/H; if(q>-.06&&q<1.){ float ray=vn(vec2(s*210.+k*31.,uT*.35+k)), slow=vn(vec2(s*34.+k*11.,uT*.12)); float top=mix(.45,1.,ray)*mix(.6,1.,slow);
          float body=smoothstep(-.05,.02,q)*smoothstep(top,top*.10,q)*mix(.45,1.,ray); vec3 g=mix(vec3(.62,.97,.74),vec3(.20,.74,.66),smoothstep(.03,.30,q)); g=mix(g,vec3(.44,.34,.74),smoothstep(.28,.80,q)); c=mix(c,g,clamp(body*turn*amt,0.,.94)*end);
          float ln=rule(s*230.,.8); c=mix(c,mix(vec3(.90,1.,.92),g,smoothstep(0.,.55,q)),ln*smoothstep(-.03,.0,q)*smoothstep(top*.95,top*.6,q)*.55*amt*end); } } a0=a1; }
    return c; }
  vec3 sky(vec3 r){ float e=el(r), a=az(r); vec3 c=mix(vec3(.055,.075,.20),vec3(.030,.035,.115),smoothstep(0.,.5,e)); c=mix(c,vec3(1.,.98,.92),stars(r,34.,.42,1.)); c=mix(c,vec3(.80,.88,1.),stars(r,70.,.25,.8)*.8);
    float limb=-.082-.15*(a-.05)*(a-.05); float d=e-limb;
    c=mix(c,vec3(.06,.17,.40),edge(.085-d)); c=mix(c,vec3(.07,.29,.58),edge(.052-d)); c=mix(c,vec3(.16,.51,.79),edge(.029-d)); c=mix(c,vec3(.50,.81,.92),edge(.0135-d)); c=mix(c,vec3(.90,.98,.95),edge(.0048-d));
    if(d>0.){ c=curtain(c,a,e,1.3,.070,.17,.62); c=curtain(c,a,e,2.6,.016,.22,1.); }
    if(d<0.){ float t=-d; float v=1./(t+.060); vec2 p=vec2((a-.05)*v*2.3+uX*.010,v*1.05); vec3 sea=mix(vec3(.115,.42,.70),vec3(.055,.20,.46),smoothstep(0.,.22,t)); float land=fbm(p*.55+11.); float f=smoothstep(.56,.57,land); vec3 s=mix(sea,mix(vec3(.70,.66,.44),vec3(.40,.55,.38),smoothstep(.6,.72,land)),f); s=mix(s,vec3(.05,.10,.25),pen(land-.565,.7)*.6); vec2 w=p*vec2(.8,1.7)+vec2(fbm3(p*.8),fbm3(p*.8+5.))*1.8; float cl=fbm(w*.9+3.); s=mix(s,vec3(.70,.83,.93),smoothstep(.50,.51,cl)); s=mix(s,vec3(.97,.99,1.),smoothstep(.555,.565,cl)); s=mix(s,vec3(.06,.13,.32),pen(cl-.505,.6)*.45); c=mix(c,s,edge(-d)); }
    c=mix(c,vec3(.04,.06,.16),pen(d,1.)); return c; }`,
  setup() {
    const m = this.m = {}, g = new Geo(); g.ink('#dfe4ea', 'matte', 1, 1).box(21, .55, .55); for (const s of [-1, 1]) for (const x of [6.6, 9.9]) for (const k of [-1, 1]) { g.ink('#e9a53a', 'matte', .9, 1).at(mT(s * x, 0, k * 3.7), g => { g.box(2.1, .06, 5.9); g.ink('#8c5a22', 'plain', 0, 0); for (let i = 1; i < 8; i++) g.stroke([-1.05, .035, -2.95 + i * .74], [1.05, .035, -2.95 + i * .74], .5).stroke([-1.05, -.035, -2.95 + i * .74], [1.05, -.035, -2.95 + i * .74], .5); g.stroke([0, .036, -2.95], [0, .036, 2.95], .7).stroke([0, -.036, -2.95], [0, -.036, 2.95], .7); }); }
    g.ink('#f4f1ea', 'matte', 1, 1); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.at(mT(s * (2.5 + i * .72), -.3, 1.9), g => g.box(.62, .05, 3.2)); const can = (x, y, z, r, L, ax, c) => { g.ink(c || '#eef0f0', 'matte', 1, 1).at(mMul(mT(x, y, z), ax), g => g.lathe([[0, -L / 2], [r * .6, -L / 2], [r, -L / 2 + r * .3], [r, L / 2 - r * .3], [r * .6, L / 2], [0, L / 2]], 14)); };
    can(0, -.95, -1.6, .62, 3.6, mRX(PI / 2)); can(0, -.95, 2.1, .60, 3.2, mRX(PI / 2), '#dcd5c4'); can(0, -.95, 5.0, .52, 2.2, mRX(PI / 2), '#cfd8dd'); can(1.35, -.95, -2.6, .55, 2.0, mRZ(PI / 2)); can(-1.6, -.95, -2.6, .55, 2.6, mRZ(PI / 2), '#e6dfcf'); can(0, -1.85, .4, .30, 1.3, mI(), '#cfd8dd'); m.iss = g.build('iss');
    this.i = { road: new Instances(120), iss: new Instances(1) };
  },
  road: x => .55 * sin(x * .061) * smooth(3, 26, abs(x)) - .0014 * x * x * smooth(4, 40, abs(x)),
  draw(X, t) {
    const { m, i } = this; layRoad(i.road, X, 44, this.road, n => mod(n, 2) ? [.93, .30, .20] : [1, .985, .95]);
    i.iss.clear(); i.iss.add(mChain(mT(33 - (X - 20) * .58, 8.3, -64), mRZ(-.30), mRY(.42 + t * .012), mRX(1.02), mS(.80))); i.iss.upload();
    Stage.sky(this); drawParts([{ g: m.iss, i: i.iss }], { hull: 1.7, pen: 1 }); drawParts([{ g: slab(), i: i.road }], { hull: 2.4, pen: 1.1 });
  }
});
