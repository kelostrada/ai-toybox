/* A pour is one clock shared by the tipping jug, the falling notes and
   the answering pot. Work out the spout in local clay coordinates first. */
(function(W) {
  'use strict';
  const {ctx:c,TAU,clamp,mix,voice,grad,glow,begin,end,oval,dot,path,line,star,bloom,leaf,shade,colors,audio}=W;
  const {sin,cos,min,max,abs,PI,floor}=Math;
  const height=p=>p.h+p.r.at(-1)*W.pitch+(p.feet?min(26,p.h*.106):0);
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  function held(d,t) {
    const k=d.k*1.25;
    W.drawPot(d.p,d.lastX,d.lastY+height(d.p)*k*.52,k,{small:true,time:t,tilt:.15*sin(t*8),action:'ooh'});
  }
  function pour(L,s,t,sing,spray) {
    const job=s.pour;
    if(!job)return;
    const {p,origin,start,slot}=job,age=t-start,q=s.pot;
    if(age>=3.06){s.pour=null;return}
    const returning=smooth((age-2.46)/.6), approach=smooth(age/.56)-returning;
    const rest=L.slots[slot]||L.slots[0],home=job.k;
    const X=L.x+q.r[0]*L.k*.17, Y=L.y-height(q)*L.k;
    const edge=L.x+(q.r[0]+22)*L.k, spoutX=min(edge,L.X-153),spoutY=max(65,Y-126*L.k);
    const reach=height(p),spout=p.r[0]+(p.ears===1?52*min(1,p.h/212):0);
    const tilt=-1.05+.054*sin(t*12);
    const scale=min(.72,183/reach,(L.X-spoutX-18)/(reach+spout*.65));
    const dx=(-spout*cos(tilt)+reach*sin(tilt))*scale,dy=(-spout*sin(tilt)-reach*cos(tilt))*scale;
    const x=mix(returning?rest.x:origin.x,spoutX-dx,approach),
      y=mix(returning?rest.y:origin.y,spoutY-dy,approach)-sin(approach*PI)*35;
    const k=mix(returning?home:origin.k,scale,approach);
    const flow=clamp((age-.47)/.41), tail=clamp((age-2.025)/.42);
    const point=f=>[mix(spoutX,X,f)-24*sin(f*PI),mix(spoutY,Y,f*f)-25*sin(f*PI)];
    const ink=colors[p.color][0];
    if(flow>tail){
      const curve=[];
      for(let j=0;j<=32;j++)curve.push(...point(mix(tail,flow,j/32)));
      line(curve,'#fffce7c9',11);line(curve,ink,7);
      for(let i=0;i<8;i++){
        const f=(t*2.15+i/8)%1;
        if(f>=tail&&f<=flow)dot(...point(f),1.85,'#fffad3');
      }
    }
    const rhythm=[0,2,1,4,0,3,-1,0];
    for(let i=0;i<rhythm.length;i++) {
      const phase=(age-.5-.21*i)/.43;
      if(phase<0||phase>1)continue;
      const [a,b]=point(phase);
      begin(a,b,-.32+phase*.49);
      dot(0,-5,13,'#fffadddc');
      oval(-2,1,6.6,4.7,colors[(i+3)%5][2],null,0,-.35);
      path('M3 0V-13L9 -10',null,colors[(i+3)%5][2],3.7);
      end();
    }
    const step=floor((age-.93)/.21);
    if(step>job.step&&step<rhythm.length){
      job.step=step;
      sing(q,X,Y,rhythm[step]);
      audio.pop(voice(p).step+(step%3),.06);
      spray(X,Y,step%2?'#ffeb8a':ink,step===7?16:6,'drop',.62);
    }
    W.drawPot(p,x,y,k,{time:t,tilt:tilt*approach,action:age>2.2?'giggle':'ooh',
      wiggle:sin(age*16)*.36,look:{x:-1,y:1},turn:age*.63});
  }
  // The garland unfurls from the ceiling and the flags dance in order.
  function garland(L,t,f,beat) {
    if(!f)return;
    const n=Math.ceil(L.X/68),a=L.tall?95:58;
    begin(0,-108*(1-f));
    const xy=i=>[L.X*i/n,11+a*.67*sin(PI*i/n)+3*sin(3*t+i*.31)];
    const cord=[];
    for(let i=0;i<=n;i++)cord.push(...xy(i));
    line(cord,'#9b512e',3.6);line(cord,'#ffec93',1.8);
    for(let i=0;i<n;i++){
      const [x,y]=xy(i+.5),active=beat%n===i;
      begin(x,y,sin(i+t*2)*.13+.2*cos(i*PI/n),.79,active?1.19:.85);
      path('M-25 0L1 46L25 0Z',colors[[0,2,1,4,3][i%5]][0],'#fff4bf',1.6);
      if(i%2)bloom(0,14,9,'#fff3be','#f5a12d',5);else star(0,15,12,'#fff9c7');
      end();
    }
    end();
  }
  Object.assign(W,{height,held,pour,garland});
})(Pots);
