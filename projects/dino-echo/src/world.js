const particles=[],ripples=[],traces=[];
let vent={x:0,y:0,s:1},hic=-10;
const inks=['#188a82','#ef7928','#9150b9','#ea5367','#61953a'];
function scatter(x,y,n,what='dust',force=1,ink){
  const count=reduce?Math.ceil(n*.38):n;
  for(let i=0;i<count;i++){
    const floral=what==='flower';
    const speed=force*rnd(.65,1.3);
    particles.push({x,y,vx:rnd(-165,165)*speed*U,vy:-rnd(floral?175:55,floral?430:235)*speed*U,
      g:(floral?518:480)*U,s:rnd(.53,1.27)*U*sqrt(force),r:rnd(0,TAU),w:rnd(-6,6),age:0,
      life:rnd(.65,1.18)*(floral?2.45:1),what,ink:ink||pick(pollen)})
  }
  if(particles.length>390)particles.splice(0,particles.length-390)
}
function ring(x,y,r=1,col='#fffeed',flat=false){
  ripples.push({x,y,r:r*U,col,t:time,flat});
}
function floaters(){
  for(let i=ripples.length-1;i>=0;i--){
    const o=ripples[i],p=(time-o.t)/.72;
    if(p>=1){ripples.splice(i,1);continue}
    const r=o.r*(13+94*sqrt(p));
    at(o.x,o.y,0,1,o.flat?.22:1);c.globalAlpha=(1-p)**2;
    oval(0,0,r,r,null,0,o.col,6*U);end()
  }
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i],a=p.age+=dt;
    if(a>=p.life){particles.splice(i,1);continue}
    p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*p.w;
    const f=clamp(3-3*a/p.life);
    at(p.x,p.y,p.r,p.s*f);c.globalAlpha*=f;
    if(p.what==='flower')flower(0,0,1,0,p.ink);
    else if(p.what==='dust')oval(0,0,13,9,ball(0,0,14,'#fffadaea','#f7bc8300'));
    else if(p.what==='water'){
      oval(0,0,6,9,'#73deedc9',0,'#e1ffff',1.8);oval(-1,-3,2,2,'#fff')
    }else if(p.what==='leaf')leaf(0,0,.7);
    else if(p.what==='heart')shape('M0 13 C-37 -9 -7 -23 0 -8 C11 -25 32 -9 0 13','#ff7685','#fff5c3',2);
    else star(0,0,11,p.ink);
    end()
  }
}
function puff(x,y,s){
  at(x,y,0,s);c.globalAlpha*=.78;
  halo(0,0,36,23,'#fffcedf7');
  for(let i=-1;i<=1;i++)oval(15*i,-7+abs(i)*6,12,10,'#fff6deca');
  end()
}
function mountains(){
  const T=time*.8,age=time-hic;
  const {x,y,s}=vent;
  const power=arch(age/.24),f=arch((age-.18)/.52);
  at(x,y,0,s);
  const a=T*.58%1,b=(a+.5)%1;
  for(const u of [a,b]){
    c.save();c.globalAlpha=sin(u*PI)*.69;
    puff(38*u+sin(u*13)*8,-15-87*u,u+.46);end()
  }
  // The volcano has been practising its very serious face.
  at(0,85+power*7-f*8,0,1+power*.18,1-power*.24);
  for(let j of [-1,1]){
    halo(j*53,6,18,8,'#ff8368b9');
    curve(j*34-9,-14,j*34,-17,j*34+9,-14,'#6e463d',3);
    if(f>.1||T%5>4.8||quiet)curve(j*35-8,-2,j*35,8,j*35+8,-2,'#5b3738',4);
    else {
      oval(j*35,0,5.3,7.3,'#553336');
      oval(j*35-1,-3,1.9,1.9,'#fffadd')
    }
  }
  if(f>0)oval(0,7,8*f+3,9*f+1,'#753539');
  else curve(-8,8,0,10,8,8,'#5a3736',3);
  end();end();
  const lake=tall?.457:.587,falls=tall?.774:.826;
  for(let i=0;i<55;i++){
    const u=(i*.382+.04+T*.004)%.89+.047;
    const y=lake+sin(i*35+T*.59)*(tall?.022:.021);
    const alpha=sin(2*T+i*23)**6;
    if(alpha>.03){
      c.globalAlpha=alpha*.94;
      oval(u*W,y*H,(3+alpha*8)*U,1.1*U,'#ffffeb');
      if(i%5===1)star(u*W,y*H,6*U,'#fffce7')
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<23;i++){
    const u=(T*(1.14+i%4*.11)+i*.63)%1;
    const x=(falls+(tall?.041:.03)*(1-u)+.023*sin(i*34))*W;
    const y=(lake-(tall?.119:.164)+(tall?.098:.148)*u)*H;
    c.globalAlpha=.5*arch(u);
    oval(x,y,1.7*U,7*U,'#f1ffff',.34);
  }
  c.globalAlpha=1;
  for(let i=0;i<26;i++){
    const x=(.5+.47*sin(i*14+T*.065))*W,y=(.42+.32*cos(i*3+T*.11))*H;
    const bright=.5+.5*sin(i+T*1.52);
    c.globalAlpha=bright*.87;
    halo(x,y,9*U,9*U,'#fffeca9a');oval(x,y,2*U,2*U,'#fffacf')
  }
  c.globalAlpha=1
}
function erupt(n=20){
  hic=time;
  scatter(vent.x,vent.y,n,'flower',1.08);scatter(vent.x,vent.y,12,'star',1.2);
  sound.voice(175,76,.47,.29,.34,0,'triangle');
  sound.voice(220,670,.26,.16,.34,.105);
  sound.bubbles(.32,.68)
}
function ribbon(points,col,alpha=1){
  if(points.length<2)return;
  c.save();
  c.globalAlpha*=alpha;
  c.beginPath();for(const p of points)c.lineTo(p.x,p.y);
  c.lineWidth=12*U;c.strokeStyle='#fffbda';c.stroke();c.lineWidth=6*U;c.strokeStyle=col;c.stroke();
  const last=points[points.length-1];
  star(last.x,last.y,18*U,'#fff8c6',time*3);
  oval(last.x,last.y,5*U,5*U,col);
  end()
}
// Each friend draws an exact, scaled copy. Fit the whole gesture into
// a patch of air above the eyes. Screen orientation never changes its shape.
function echoRibbon(d,a){
  let xmin=0,xmax=0,ymin=0,ymax=0;
  for(const p of a.pts){
    xmin=min(xmin,p.x);xmax=max(xmax,p.x);ymin=min(ymin,p.y);ymax=max(ymax,p.y)
  }
  const scale=d.s*min(3,180/max(1,xmax-xmin),116/max(1,ymax-ymin));
  const top=(d.pose?.py??d.y)-[99,116,146,73,109][d.id]*d.s;
  const x=d.x+homeX[d.id]*d.s*d.dir-(xmin+xmax)*.5*scale;
  const y=max(U*25-ymin*scale,top-ymax*scale-10*U);
  traces.push({a,start:time,x,y,scale,col:inks[d.id]})
}
function trails(){
  for(let i=traces.length-1;i>=0;i--){
    const r=traces[i],u=time-r.start;
    if(u>r.a.length+.72){traces.splice(i,1);continue}
    const points=[];
    for(const p of r.a.pts){
      if(p.t>u)break;
      points.push({x:r.x+p.x*r.scale,y:r.y+p.y*r.scale})
    }
    const p=pointAt(r.a,u);
    points.push({x:r.x+p.x*r.scale,y:r.y+p.y*r.scale});
    ribbon(points,r.col,1-ease((u-r.a.length)/.72))
  }
  for(const ptr of fingers.values())if(ptr.a.draw)ribbon(ptr.a.pts.map(p=>({x:ptr.x+p.x*U,y:ptr.y+p.y*U})),inks[ptr.a.lead])
}
function zeds(d){
  const po=d.pose;
  for(let i=0;i<3;i++){
    const u=(time*.44+i/3)%1;
    at(po.px+(77+21*sin(u*6))*d.s,po.py-(40+139*u)*d.s,.27-.42*u,(.5+u)*d.s);
    c.globalAlpha=sin(u*PI);
    stroke('M-8 -10 H9 L-9 10 H9','#424466',9);stroke('M-8 -10 H9 L-9 10 H9','#ffefc0',4);end()
  }
}
function landscapeHit(x,y){
  if(abs(x-logo.x)<300*logo.s&&abs(y-logo.y)<61*logo.s)return 'title';
  if(abs(x-vent.x)<127*vent.s&&abs(y-vent.y-55*vent.s)<101*vent.s)return 'crater';
  const edge=tall?.057:.097;
  if(x/W<edge||x/W>1-edge)return 'bush';
  if(abs(y/H-(tall?.456:.587))<.035 || x/W>.72&&x/W<.92 && y/H>(tall?.317:.39)&&y/H<.56)return 'water';
  if(x/W<.122||x/W>.88)return 'bush';
  if(y/H<(tall?.45:.56))return 'sky';
  return 'sand'
}
function touchWorld(key,x,y){
  if(key==='crater'){erupt();say('hic')}
  if(key==='title'){
    chime=time;scatter(x,y,10,'leaf');say('title');
    for(let i=0;i<8;i++)later(.07*i,()=>sound.plip((i+2)%8+1,.32+i*.05,.54),'gag')
  }
  if(key==='bush'){
    playFern(x,y);scatter(x,y,10,'flower',.7);say('flowers');
    if(++shells%2===1){
      serve(x,y);say('catch')
    }else {
      const d=dinos[x<W/2?0:2];d.hat={start:time,fromX:x,fromY:y};say('crown')
    }
  }
  if(key==='water'){
    scatter(x,y,15,'water');sound.bubbles(x/W);ring(x,y,1.3,'#ccfffd',true);say('water');
    leap(x,3);bubble(x,y,4)
  }
  if(key==='sky'){
    scatter(x,y,9,'star');say('sky');
    if(!reduce&&!show)flyTo(x,y)
  }
  if(key==='sand'){putFoot(x,y,rnd(-.43,.43));scatter(x,y,9);ring(x,y,1,'#fff0c4',true);say('sand')}
  sound.plip(floor(9-7*y/H),x/W)
}
function drawTrack(){
  const {x,y,u}=track;
  at(x,y,0,u);
  const n=memory.length;
  bloomBadge();
  for(let i=0;i<8;i++){
    const pos=(i-3.5)*43,y=i%2?7:-5,col=i<n?inks[memory[i].lead]:'#a75a31';
    const beat=memory[i]&&memory[i]===pulse?arch((time-pulsed)/.47):0;
    if(beat)halo(pos,y-11*beat,34*beat,34*beat,'#fffcdfff');
    at(pos,y-12*beat,i%2?1.82:1.26,.87+beat*.4);
    c.globalAlpha=n<=i?.23:1;
    print(0,2,1.08,0,'#fff3c9');
    print(0,0,1,0,col);
    if(memory[i]?.draw)stroke('M-6 4Q-4 -1 0 4T6 4','#fffbda',2.4);
    end()
  }
  if(n){
    at(205,0,-.08,.96+.05*sin(time*4));
    oval(0,3,26,26,'#984d27');
    oval(0,0,26,26,grad(-24,22,'#ffeb89','#ffb523','#f68124'),0,'#fff3bb',3);
    shape('M-7 -12 Q-9 -13 -9 -9 L-9 10 Q-9 14 -5 12 L13 2 Q16 0 13 -2Z','#77401f');
    end()
  }
  end()
}

// In nap mode even the volcano dozes off. The fireflies never make a sound.
function evening(){
  rest=mix(rest,quiet?1:0,1-exp(-dt*(quiet?1.65:4)));
  if(rest<.01)return;
  c.save();
  c.globalAlpha=rest;
  c.fillStyle=grad(0,H,'#261755ac','#62346774','#33205791');
  c.fillRect(0,0,W,H);
  for(let i=0;i<42;i++){
    const u=time*.45+i*78.23,amp=.5+.5*sin(u*3.4);
    const x=(.5+.49*sin(1.38*i+.11*sin(u)))*W;
    const y=(.46+.36*cos(12*i+.15*sin(u*2)))*H;
    c.globalAlpha=rest*amp;
    halo(x,y,22*U,22*U,'#ffe4679c');
    oval(x,y,3.8*U,3.8*U,'#ffec7f');oval(x,y,2*U,2*U,'#fffde2')
  }
  end()
}
