// A butterfly can ride a nose. A ripe mango bounces between friends.
// Points on a puppet follow the head even in the middle of a jump.
let bug=null,fruit=null,nextVisit=3.3,shells=0;
const fish=[],bubbles=[],sand=[],bells=Array(8).fill(-10);
function perch(d,where='crown'){
  const po=d.pose,r=po.tilt;
  const [x,y]=where==='nose'?[12,-2]:where==='mouth'?[13,47]:
    [0,[-102,-120,-156,-96,-125][d.id]];
  const z=po.head*d.s;
  return {x:po.px+(x*cos(r)-y*sin(r))*z*d.dir,y:po.py+(y*cos(r)+x*sin(r))*z}
}
function wipeVisitors(){
  fruit=bug=null;fish.length=bubbles.length=sand.length=0;
  nextVisit=time+4;shells=0;bells.fill(-10);
  for(const d of dinos){d.achoo=d.catchAt=d.chomp=-20;d.hat=null}
}
function flyTo(x,y,target=null){
  bug={x,y,fromX:x,fromY:y,start:time,target};
  nextVisit=time+rnd(12,21)
}
function wingPair(x,y,s,r,flap){
  at(x,y,r,s);
  for(const side of [-1,1]){
    at(0,0,0,side*(.56+.42*flap),1);
    shape('M1 0 C22 -53 57 -38 33 -9 Q52 11 22 17 Q8 21 1 4Z',linear(2,-11,42,-5,'#b0fbe8','#27cdee','#3857d4'),'#313263',3.6);
    stroke('M2 -1 Q21 -14 33 -9 M0 3L24 9','#274694',2.5);
    oval(26,-20,6.8,5.3,'#fff6bb',-.44);
    oval(19,5,4,3,'#ffe898');
    curve(0,-8,-2,-19,8,-20,'#382039',2.4);
    end()
  }
  oval(0,0,4.7,13,'#362242');oval(0,-9,6.1,6.2,'#432346');
  oval(-2,-11,1.8,1.8,'#ffffcd');end()
}
function flutter(){
  if(quiet||show||reduce)return;
  if(!bug&&time>=nextVisit)flyTo(-40*U,.26*H);
  if(!bug)return;
  const b=bug,t=time-b.start;
  let u,resting=false;
  if(b.target&&!b.target.sleep&&!b.target.egg&&b.target.pose){
    const p=perch(b.target,'nose');
    u=clamp(t/1.26);
    b.x=mix(b.fromX,p.x,ease(u))+32*U*sin(t*9)*arch(u);
    b.y=mix(b.fromY,p.y,ease(u))-U*130*arch(u);
    resting=u===1;
    if(resting&&t>2.23){
      const d=b.target;
      d.achoo=time;
      sound.voice(290,655,.35,.08,d.x/W,0,'sine',.16);
      later(.29,()=>{
        if(d.sleep||d.egg)return;
        const nose=perch(d,'nose');
        scatter(nose.x,nose.y,14,'flower',.8);
        sound.voice(3710,610,.5,.28,d.x/W,0,'air',.02);
        sound.voice(668,234,.26,.12,d.x/W);
        if(!show)say('sneeze');
      },'gag');
      b.target=null;b.start=time;b.fromX=b.x;b.fromY=b.y;
    }
  }else{
    u=clamp(t/9);
    const route=tall?.19:.235;
    b.x=mix(b.fromX,W+40*U,u)+U*34*sin(t*3);
    b.y=mix(b.fromY,route*H,ease(u*4))+(sin(t*3.1)+sin(t*1.6))*25*U;
    if(t>=9){bug=null;return}
  }
  wingPair(b.x,b.y,U*(tall?1.15:.94),.25*sin(t*2),cos(time*(resting?6:23)))
}
function catchButterfly(x,y){
  const friends=dinos.filter(d=>!d.sleep&&!d.egg&&d!==bug?.target);
  const target=pick(friends)||dinos[1];
  flyTo(x,y,target);
  say('butterfly');
  sound.voice(680,1340,.32,.068,x/W);sound.voice(880,1390,.24,.048,x/W,.15)
}
function serve(x,y,from){
  const opts=dinos.filter(d=>d!==from&&!d.sleep&&!d.egg&&d.id!==3);
  const target=opts.sort((l,r)=>abs(l.x-x)-abs(r.x-x))[0]||from;
  if(!target)return;
  fruit={x,y,x0:x,y0:y,target,t:time,hops:0};
  sound.voice(335,690,.27,.11,x/W)
}
function mango(){
  if(!fruit||show||quiet)return;
  const a=fruit,d=a.target;
  if(d.sleep||d.egg||!d.pose){fruit=null;return}
  const swallow=a.hops>=2;
  const p=perch(d,swallow?'mouth':'crown');
  const endY=p.y-(swallow?0:24*U),u=clamp((time-a.t)/.87);
  a.x=mix(a.x0,p.x,u);
  a.y=mix(a.y0,endY,u)-4*u*(1-u)*min(U*198,min(a.y0,endY)*.71);
  const drop=swallow?1-.6*ease((u-.83)/.17):1;
  at(a.x,a.y,(u-.72)*5,U*drop);
  oval(0,0,27,34,ball(-10,-20,51,'#ffee83','#ffbf1b','#fb6723','#d73e2e'),-.32,'#893a2c',2.7);
  oval(-10,-16,10,5,'#fffaafae',-.54);
  leaf(-7,-30,1.03,.82);end();
  if(u===1){
    d.catchAt=time;
    if(swallow){
      d.chomp=time;fruit=null;
      scatter(p.x,p.y,6,'heart',.73);sound.bubbles(a.x/W,.85);
      if(!show)say('munch');
    }else{
      const options=dinos.filter(o=>o!==d&&!o.sleep&&!o.egg&&o.id!==3);
      a.x0=a.x;a.y0=a.y;a.t=time;a.target=pick(options)||d;a.hops++;
      sound.voice(179,513,.23,.17,a.x/W);
      scatter(a.x,a.y,6,'star',.68)
    }
  }
}
function leap(x,howMany=1){
  for(let i=0;i<howMany;i++){
    const dir=x>W*.5?-1:1;
    fish.push({x,y:(tall?.469:.598)*H,t:time+i*.2,dir,
      s:U*rnd(.76,1.08),dist:rnd(85,170)*U*dir,high:rnd(82,154)*U,col:pick(['#ff8b38','#ff6880','#e4c037','#65deba'])})
  }
  if(fish.length>10)fish.splice(0,fish.length-10)
}
function bubble(x,y,n=4){
  for(let i=0;i<n;i++)bubbles.push({x,y,t:time+i*.16,s:rnd(20,37)*U,r:rnd(-1,1)});
  if(bubbles.length>14)bubbles.splice(0,bubbles.length-14)
}
function splash(){
  for(let i=fish.length-1;i>=0;i--){
    const f=fish[i],u=(time-f.t)/1.01;
    if(u<0)continue;
    const x=f.x+u*f.dist,y=f.y-4*u*(1-u)*f.high;
    if(u>=1){
      fish.splice(i,1);ring(x,f.y,.83,'#fcfff2',true);scatter(x,f.y,6,'water',.68);sound.bubbles(x/W,.28);continue
    }
    f.tx=x;f.ty=y;
    at(x,y,0,f.dir*f.s,f.s);
    c.rotate(atan2((u-.5)*8*f.high,abs(f.dist)));
    const paint=grad(-15,19,'#fff5b4',f.col,'#cf453c');
    at(-22,0,sin(u*33)*.58);
    shape('M0 0Q-25 -37 -18 -1Q-26 30 0 0',paint,'#9b4533',2);end();
    oval(0,0,26,17,paint,0,'#9b4533',2.3);
    curve(-11,-13,-2,2,-13,13,'#ffedac',5);
    oval(11,-4,6,6,'#361c35');oval(9,-6,2,2,'#fff');
    curve(13,5,18,10,23,4,'#893539',2.1);
    end()
  }
}
function drifting(){
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i],u=(time-b.t)/4.3;
    if(u<0)continue;
    if(u>=1){bubbles.splice(i,1);continue}
    const x=b.x+(sin(u*9)*32+b.r*u*164)*U,y=b.y-u*410*U;
    b.tx=x;b.ty=y;
    const s=b.s*clamp(u*11)*clamp((1-u)*6);
    at(x,y,0,s);
    oval(0,0,1,1,linear(-.7,-1,.6,1,'#ffead69d','#e3ffff28','#5adceb8b','#ffc7fead'),0,'#eaffff',.065);
    stroke('M-.81 -.21 Q-.7 -.67 -.31 -.77','#fff',.14);
    oval(.43,.58,.21,.08,'#fff5bc',-.61);
    end()
  }
}
function guestAt(x,y){
  const near=(a,b,r)=>hypot(a-x,b-y)<max(21,U*r);
  for(const b of bubbles)if(near(b.tx,b.ty,39))return {type:'pop',item:b};
  if(bug&&!show&&!quiet&&!reduce&&near(bug.x,bug.y,47))return {type:'butterfly'};
  if(fruit&&!show&&near(fruit.x,fruit.y,42))return {type:'mango'};
  for(const f of fish)if(near(f.tx,f.ty,38))return {type:'fish',item:f};
  return null
}
function greet(guest,x,y){
  if(guest.type==='butterfly'){catchButterfly(x,y);return}
  if(guest.type==='mango'){serve(x,y,fruit.target);say('catch');return}
  if(guest.type==='pop'){
    bubbles.splice(bubbles.indexOf(guest.item),1);say('pop');
    scatter(x,y,7,'star',.65);
    sound.voice(430,1046,.16,.17,x/W)
  }else{
    fish.splice(fish.indexOf(guest.item),1);
    say('fish');bubble(x,y,4);leap(x,2);sound.bubbles(x/W)
  }
}
function playFern(x,y){
  const side=x>W/2?1:0,ix=clamp(floor(4*(y/H-.38)/.46),0,3)+4*side;
  if(time-bells[ix]>.15){
    bells[ix]=time;
    sound.plip([8,6,4,2,9,7,5,3][ix],x/W);
    scatter(x,y,6,'leaf',.77);
  }
}
function fiddleheads(){
  for(let i=0;i<8;i++){
    const age=time-bells[i];
    if(age>2.8)continue;
    const side=i>3?-1:1;
    const grow=ease(age/.18)*(1-ease((age-2)/.8));
    at(side===1?0:W,(.47+i%4*.11)*H,side*(sin(age*14)*.19-.26),U*side*grow,U*grow);
    const line='M-10 38 Q57 -44 90 -21 C126 0 82 32 77 5 Q76 -5 89 -4';
    stroke(line,'#236847',15);stroke(line,'#a2db50',8);
    leaf(20,5,1.06,1.03);leaf(43,-12,.89,-.83);
    flower(93,-5,1.31+sin(age*9)*.13,age*.54,pollen[i%5]);end()
  }
}
function putFoot(x,y,r=0){
  sand.push({x,y,r,t:time});
  if(sand.length>45)sand.shift()
}
function footprints(){
  while(sand.length&&time-sand[0].t>5.3)sand.shift();
  for(const o of sand){
    const age=time-o.t;
    at(o.x,o.y,o.r,U*(1+.25*arch(age/.22)));
    c.globalAlpha=.53*(1-ease((age-2.85)/2.45));
    print(0,3,1.18,0,'#fffbc2');print(0,0,1.15,0,'#a45429');end()
  }
}

function crown(d){
  const age=time-d.hat.start;
  if(age>8.6){d.hat=null;return}
  const dest=perch(d),u=ease(age/.77);
  const x=mix(d.hat.fromX,dest.x,u),y=mix(d.hat.fromY,dest.y,u)-arch(u)*112*U;
  const s=d.s*d.pose.head*(1-ease((age-8)/.6));
  at(x,y,d.pose.tilt*d.dir+(1-u)*PI,s);
  for(let i=-2;i<=2;i++){
    leaf(i*25,i*i*4,.71,i*.5);
    flower(i*25,i*i*4,i===0?1.32:1,i*.7,[pollen[1],pollen[0],pollen[2],pollen[0],pollen[1]][i+2])
  }
  end()
}
function trick(d,a){
  if(d.count<3||d.count%2===0)return;
  const count=d.count;
  // A repeated poke gets a small skit. A sweep still gets the stage to itself.
  later(.16,()=>{
    if(a.draw||d.sleep||show||!d.pose)return;
    const start=perch(d);
    const skill=(d.id+floor((count-3)/2))%5;
    if(skill===0){
      const other=dinos.find(o=>o!==d&&!o.sleep&&!o.egg);
      if(other){
        other.hat={start:time,fromX:start.x,fromY:start.y};
        scatter(start.x,start.y,8,'flower',.75);say('crown')
      }
    }else if(skill===1){
      serve(start.x,start.y,d);say('catch')
    }else if(skill===2){
      const nose=perch(d,'nose');
      bubble(nose.x,nose.y,7);sound.bubbles(d.x/W);say('bubbles')
    }else if(skill===3&&!reduce){
      flyTo(start.x,start.y,d);say('butterfly')
    }else{
      const side=d.dir===1?.06:.94;
      for(let j=0;j<4;j++)later(.105*j,()=>playFern(W*side,H*(.79-.11*j)),'gag');
      leap(side*W,2);say('fish')
    }
  },'gag')
}
