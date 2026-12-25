// Track in table coordinates. Each row is a set of connected cubic Béziers.
// Distances live on the tabletop, so a car has the same wheelbase in a bend.
(function (root) {
  'use strict';
  function curve(points, sx, sy) {
    const path = [];
    let length = 0;
    for (let i=0; i<points.length-2; i+=6) {
      for (let j=i?1:0; j<=64; ++j) {
        const t=j/64, u=1-t;
        const coord=k=>u*u*u*points[k]+3*t*u*u*points[k+2]+3*t*t*u*points[k+4]+t*t*t*points[k+6];
        const x=coord(i)*sx, y=coord(i+1)*sy, prev=path[path.length-1];
        if (prev) length+=Math.hypot(x-prev.x,(y-prev.y)/.6);
        path.push({x,y,d:length});
      }
    }
    function at(distance) {
      let lo=0, hi=path.length-1;
      while (hi-lo>1) {
        const m=(lo+hi)>>1;
        if (path[m].d<distance) lo=m;
        else hi=m;
      }
      const a=path[lo], b=path[hi], t=Math.max(0,Math.min(1,(distance-a.d)/(b.d-a.d)));
      return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2((b.y-a.y)/.6,b.x-a.x)};
    }
    return {path,length,at};
  }
  function railway(portrait=false, sx=1, sy=1) {
    // Leave room for the brass key above the bridge on a short screen.
    const bridge=Math.max(portrait?177:138,165/sy);
    const sections=portrait ? [
      [[578,1410, 813,1410, 766,1260, 755,1176]],
      [[755,1176, 757,1085, 830,1092, 830,934, 830,790, 756,767, 756,638],
       [755,1176, 732,1084, 578,1090, 578,934, 578,772, 756,765, 756,638]],
      [[756,638, 756,603, 756,570, 756,520]],
      [[756,520, 756,312, 787,bridge, 480,bridge, 173,bridge, 204,312, 204,520],
       [756,520, 756,401, 602,419, 480,419, 358,419, 204,401, 204,520]],
      [[204,520, 204,570, 204,603, 204,638]],
      [[204,638, 204,765, 93,790, 93,934, 93,1092, 203,1085, 205,1176],
       [204,638, 204,765, 338,774, 338,934, 338,1090, 228,1084, 205,1176]],
      [[205,1176, 194,1260, 168,1410, 390,1410, 450,1410, 490,1410, 578,1410]]
    ] : [
      [[918,752, 1000,752, 1055,746, 1112,733]],
      [[1112,733, 1253,711, 1455,714, 1455,497, 1455,283, 1254,267, 1132,254],
       [1112,733, 1218,708, 1207,600, 1207,497, 1207,361, 1252,279, 1132,254]],
      [[1132,254, 1098,248, 1066,243, 1030,241]],
      [[1030,241, 922,229, 962,bridge, 800,bridge, 638,bridge, 678,229, 570,241],
       [1030,241, 912,231, 926,298, 800,298, 674,298, 688,231, 570,241]],
      [[570,241, 534,243, 502,248, 468,254]],
      [[468,254, 346,267, 145,283, 145,497, 145,714, 347,711, 488,733],
       [468,254, 348,279, 393,361, 393,497, 393,600, 382,708, 488,733]],
      [[488,733, 600,756, 742,752, 918,752]]
    ];
    return sections.map((options,i)=>options.map((points,j)=>({
      ...curve(points,sx,sy),i,j,stop:i%2?i-1+j:-1
    })));
  }
  // Latch the path when the front arrives. A child can throw a switch under
  // a moving wagon and all its wheels will still follow the locomotive.
  class Train {
    constructor(map) {
      this.map=map;
      this.switches=[0,0,0];
      this.taken=this.switches.slice();
      this.index=0;
      this.d=0;
    }
    pick(i) { return this.map[i][i%2?this.taken[(i-1)/2]:0]; }
    resize(next) {
      const t=this.d/this.pick(this.index).length;
      this.map=next;
      this.d=t*this.pick(this.index).length;
    }
    locate(back=0) {
      let i=this.index, d=this.d-back;
      while (d<0) {
        i=(i+this.map.length-1)%this.map.length;
        d+=this.pick(i).length;
      }
      const rail=this.pick(i);
      return {...rail.at(d),stop:rail.stop,section:i,f:d/rail.length};
    }
    advance(step,call) {
      while (step>0) {
        const rail=this.pick(this.index), before=this.d;
        this.d=Math.min(rail.length,before+step);
        step-=this.d-before;
        if (rail.stop>=0 && before<rail.length/2 && this.d>=rail.length/2) call(rail.stop);
        if (this.d<rail.length) return;
        this.index=(this.index+1)%this.map.length;
        this.d=0;
        if (!this.index) { call(-1); return; }
        if (this.index%2) {
          const k=(this.index-1)/2;
          this.taken[k]=this.switches[k];
        }
      }
    }
  }
  root.PancakeRails={railway,Train};
})(globalThis);
