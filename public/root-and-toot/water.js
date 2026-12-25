// The dirt keeps the order of the finger's journey, including loops and uphill bits.
(function (garden) {
  'use strict';
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const mix = (a, b, t) => ({x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t});

  function track(points, data = {}) {
    const path = [points[0]], at = [0];
    for (const p of points.slice(1)) {
      const d = distance(p, path.at(-1));
      if (d < .01) continue;
      path.push(p);
      at.push(at.at(-1) + d);
    }
    return {...data, path, at, length: at.at(-1), forks: []};
  }

  function along({path, at, length}, d) {
    if (d <= 0) return path[0];
    if (d >= length) return path.at(-1);
    let lo = 0, hi = at.length - 1;
    while (hi > lo + 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] <= d) lo = mid;
      else hi = mid;
    }
    return mix(path[lo], path[hi], (d-at[lo])/(at[hi]-at[lo]));
  }

  // Closest point anywhere along the curve, including between fast pointer events.
  function nearest({path, at}, p) {
    let best2 = Infinity, atBest = 0;
    if(path.length===1)return {gap:distance(path[0],p),d:0};
    for (let i=1; i<path.length; i++) {
      const a=path[i-1], b=path[i], len=at[i]-at[i-1];
      const u = ((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(len*len);
      const t = Math.max(0, Math.min(1, u));
      const dx=a.x+(b.x-a.x)*t-p.x, dy=a.y+(b.y-a.y)*t-p.y;
      const gap2=dx*dx+dy*dy;
      if(gap2<best2){best2=gap2;atBest=at[i-1]+t*len;}
    }
    return {gap:Math.sqrt(best2),d:atBest};
  }

  // Editing one channel only needs to check junctions with that channel.
  function connect(routes, reach, added=null) {
    for (const from of routes) {
      from.forks = added ? from.forks.filter(f=>routes.includes(f.to)) : [];
      for (const to of routes) {
        if(added && from!==added && to!==added)continue;
        if(from===to || !(from.dug || to.dug))continue;
        let inside = false;
        for (let d=0; d<from.length; d+=reach) {
          const hit = nearest(to, along(from,d));
          if (!inside && hit.gap <= reach && hit.d < to.length-reach) {
            from.forks.push({d, to, start:hit.d});
          }
          inside = hit.gap <= reach*1.6;
        }
      }
      from.forks.sort((a,b)=>a.d-b.d);
    }
  }

  // Read eight beats from the finger's line. Higher earth sings higher notes.
  // The number of bends offsets the rhythm of the player at the far end.
  function melody(r, ceiling, floor, width) {
    const notes=[];
    let turns=0,previous=0;
    for(let i=0;i<8;i++){
      const p=along(r,r.length*i/7), q=along(r,r.length*(i+1)/7);
      const side=Math.sign(q.x-p.x);
      if(previous && side && previous!==side)turns++;
      if(side)previous=side;
      const height=Math.max(0,Math.min(1,(floor-p.y)/(floor-ceiling)));
      notes.push(Math.min(7,Math.round(height*5+2*p.x/width)));
    }
    return {notes,offset:(turns+Math.round(r.length*4/width))%8};
  }

  // A cubic root, also used to make the leap from the cloud to a tunnel mouth.
  function curve(a, b, c, d, n=32) {
    return Array.from({length:n+1}, (_,i) => {
      const t=i/n, mid=mix(b,c,t);
      return mix(mix(mix(a,b,t),mid,t), mix(mid,mix(c,d,t),t), t);
    });
  }
  garden.water = {track, along, nearest, distance, mix, curve, connect, melody};
})(globalThis.RT ||= {});
