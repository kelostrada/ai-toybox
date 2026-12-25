/* Throwing profiles. Heights and radii are in the same units on the wheel.
   The shelf keeps this little cross section, including the child's fingerprints. */
(function (W) {
  'use strict';
  const {min, max, floor, round, exp, sin, PI} = Math;
  const clamp = (x, a=0, b=1) => max(a,min(b,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const shapes = [
    // height, radii from lip to foot
    [265, 100,98,125,146,153,151,140,119,82], // honey pot
    [307, 65,53,57,79,118,134,126,104,75],   // pear
    [153, 170,167,163,156,147,135,118,97,68], // big bowl
    [276, 120,113,99,93,105,130,135,114,80],
    [210, 115,112,112,111,109,106,100,92,76],
    [310, 87,80,74,63,69,92,111,99,64],
    [206, 75,65,101,133,145,141,121,96,62],
    [127, 67,62,69,77,80,81,75,60,44],       // little milk jug
    [292, 145,133,119,111,108,94,82,85,101]
  ];
  const N=48;
  function spline(a,u) {
    const x=clamp(u)*(a.length-1), i=min(a.length-2,floor(x)), t=x-i;
    const p=a[max(0,i-1)], q=a[i], r=a[i+1], s=a[min(a.length-1,i+2)];
    return q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p)));
  }
  function reshape(pot,kind) {
    const [h,...r]=shapes[kind];
    pot.h=h;
    pot.r=Array.from({length:N+1},(_,i)=>spline(r,i/N));
    pot.kind=kind;
    return pot;
  }
  function make(kind=0,color=2,pattern=0,ears=2,feet=1,face=0) {
    return reshape({color,pattern,ears,feet,face,strokes:[]},kind);
  }
  // The thumb rides the surface. Keep the centre of contact soft even near
  // the top, and limit overhang so a continuous ring can always be seen.
  function press(pot,u,target,pressure=1) {
    const {r,h}=pot;
    const width=clamp(43/h,.135,.29);
    const delta=clamp(target,34,179)-spline(r,u);
    const old=r.slice();
    for(let i=0;i<=N;i++) {
      const t=i/N, d=(t-u)/width;
      const clay=old[i]+delta*exp(-.77*d*d)*pressure;
      r[i]=clamp(clay,i===N?41:34,179-23*clamp((t-.86)/.14));
    }
    const step=h/N*2.35, centre=round(clamp(u)*N);
    for(const dir of [-1,1]) {
      for(let i=centre+dir;i>=0 && i<=N;i+=dir) {
        const near=r[i-dir];
        r[i]=clamp(r[i],near-step,near+step);
      }
    }
    return pot;
  }
  function voice(p) {
    // A wide belly resonates lower. A slender neck draws out the note.
    const volume=p.r.reduce((v,r)=>v+r*r,0)/p.r.length*p.h;
    const neck=p.r[0]/max(...p.r);
    const step=clamp(round(10-8.6*Math.sqrt(volume/5900000)),0,11);
    return {step,neck,weight:clamp(volume/5500000,.06,1),
      breath:.25+.58*(1-neck), bounce:mix(1.25,.78,clamp(volume/5200000))};
  }
  Object.assign(W,{clamp,mix,spline,shapes,make,reshape,press,voice});
})(globalThis.Pots=globalThis.Pots||{});
