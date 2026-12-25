'use strict';
// The two sides of the garden fill in alternately. Each flower remembers the
// picture that came home. Picking one sends another copy up through the water.
const flowers = [], presents = [];
const stems = [.052,.104,.044,.091];
function blossom(index){
 const k=floor(index/2);
 const x=W*(index%2?1-stems[k]:stems[k]);
 const y=H*(tall?[.62,.678,.737,.783][k]:[.646,.714,.798,.87][k]);
 const r=min(max(13,25*U),W*.047);
 return {x:x+sin(clock*1.6+k)*r*.15,y,r}
}
function sow(m){
 const i=post.seeds++%8;
 flowers[i]={pic:m.pic,born:T,pluck:-3,ring:false}
}
function garden(){
 flowers.forEach((f,i)=>{
  const {x,y,r}=blossom(i),age=T-f.born;
  const dir=i%2?-1:1;
  if(age<.87){
   const p=ease(age/.87);
   const cx=mix(W/2-.362*K,x,p);
   const cy=mix(base-.221*K,y,p)-H*.124*sin(PI*p);
   halo(cx,cy,2.1*r,'#fff9a79c');
   picture(f.pic,cx,cy,r/17,sin(p*PI)*dir*.51);
   return
  }
  if(!f.ring){
   f.ring=true;
   burst(x,y,6,f.pic);audio.pluck(7+f.pic,x,.5)
  }
  const life=age-.87;
  const reach=ease(life/.41);
  const tilt=sin(clock*1.7+i)*.12+wob(T-f.pluck)*.57;
  const stemY=H+r,dy=stemY-y;
  const cx=x-dir*r*.49;
  for(const [color,width] of [['#065775',.31],['#2cb491',.18]]){
   bend(cx,stemY,cx-r*dir*2,y+dy*.5,x+dir*r*1.66,y+dy*.35,x,y,color,r*width)
  }
  pose(x,y,r/22*reach,tilt,()=>{
   for(const k of [-1,1]) {
    oval(k*9,27,6,13,k<0?'#13a580':'#50df87','#06746c',1.8,k*.88);
    oval(k*8,27,1,7,'#c7ff9f91',null,0,k*.88)
   }
   if(dusk>.05||life<1||T-f.pluck<1.6)halo(0,0,49,'#fff598c1');
   pose(0,0,1+.26*wob(life)+.29*wob(T-f.pluck),0,()=>{
    for(let n=0;n<6;n++)pose(0,0,1,n*PI/3,()=>{
     oval(0,-14,9,11,wash(-25,20,stampPapers[f.pic],stampColors[f.pic]),cream,1)
    });
    dot(0,0,16,cream);
    picture(f.pic,0,0,.9)
   })
  })
 })
}
function bloom(i){
 const f=flowers[i],{x,y}=blossom(i);
 f.pluck=T;
 audio.pluck(4+f.pic,x,.89);audio.pop(x,f.pic+6,.38);
 burst(x,y,8,f.pic);
 fleck('pic',x,y,rand(-35,35),-150,19,2.35,f.pic);
 post.pic=f.pic;post.pick=T;names();
 say(pics[f.pic],1.7)
}
// A ridiculously small hat travels to another address. It can be caught
// in flight or flicked from a friend's head, as many times as you like.
const neighbours={
 turtle:['jelly','puffer','shrimp'], jelly:['turtle','crab','puffer'],
 puffer:['crab','jelly','turtle'], crab:['shrimp','puffer','jelly'],
 shrimp:['turtle','crab','puffer'], whale:['puffer','turtle','jelly']
};
const costumes={
 turtle:['flowers','crown','flowers'],jelly:['lamp','cap','lamp'],
 puffer:['crown','flowers','cap'],crab:['boat','crown','boat'],
 shrimp:['cap','boat','cap']
};
function head(a){
 const [x,y]={
  turtle:[47,-43],jelly:[0,-51],puffer:[0,T-a.got<2?-83:-56],
  shrimp:[a.n%2?55:-55,-27],crab:[-11,-34]
 }[a.id];
 return {x:a.x+x*a.s,y:a.y+y*a.s}
}
function passHat(from,to,kind,pic,delay=0){
 if(presents.length>=4)presents.shift();
 const old=presents.findIndex(p=>p.to===to);
 if(old>=0)presents.splice(old,1);
 presents.push({u:from.x/W,v:from.y/H,to,kind,pic,born:T+delay,x:from.x,y:from.y,landed:false})
}
function give(a,m){
 if(a.id==='whale')return;
 const k=(a.n-1)%3;
 passHat(a,neighbours[a.id][k],costumes[a.id][k],m.pic,.49)
}
function catchHat(p){
 presents.splice(presents.indexOf(p),1);
 const choices=neighbours[p.to];
 const next=choices[post.hops++%choices.length];
 passHat(p,next,p.kind,p.pic);
 cast[p.to].tick=T;
 burst(p.x,p.y,5,p.pic);audio.pop(p.x,7);
 say(['Pass the hat!','Podaj kapelusz!'],1.7)
}
function unwrap(){
 const i=post.gifts++%5;
 const x=W/2+.386*K,y=base-.115*K;
 passHat({x,y},['crab','jelly','puffer','turtle','shrimp'][i],['lamp','crown','boat','cap','flowers'][i],post.pic);
 burst(x,y,11,post.pic);audio.pluck(6+post.pic,x);
 say(['Someone ordered a hat.','Ktoś zamawiał kapelusz?'],2.2)
}
function drawHat(kind,pic){
 if(kind==='flowers'){
  line('M-28 1Q0 -17 28 1',null,'#157953',6);
  for(let n=-2;n<=2;n++){
   dot(n*13,-10+n*n*2,9,'#fffae5');
   picture(n?3:pic,n*13,-10+n*n*2,.63,n*.2)
  }
 }else if(kind==='crown'){
  line('M-25 -22L-11 -12L0 -29L12 -12L26 -22L20 0Q0 -6 -20 0Z',wash(-29,29,'#fff9b8','#ffce21','#ff831c'),'#aa492e',2);
  for(const [x,y] of [[-25,-22],[0,-29],[26,-22]])dot(x,y,3.8,'#fff8a0','#de892f',1.3);
  dot(0,-12,7,'#fffbdd');picture(pic,0,-12,.44)
 }else if(kind==='boat'){
  line('M-19 -9L-4 -31L17 -8','#fffce5','#b46537',2);
  line('M-31 -18L31 -18L19 0H-19Z',wash(-19,19,'#fff299','#fffbdc'),'#ae5833',2);
  line('M-30 -17L8 -6L30 -17M-18 0L6 -7',null,'#e29a5b',2);
  picture(pic,3,-10,.6)
 }else if(kind==='cap'){
  line('M-18 -26Q-11 -36 16 -29L15 -4H-13Z',wash(-28,26,'#8861bc','#262c5b'),'#392151',2);
  line('M-14 -12H15V-5H-14Z','#ff944e');
  oval(0,-3,27,5,'#22325d','#f69b49',1.3);
  stamp(pic,2,-16,16,-.15)
 }else{
  halo(0,-13,36,'#ffb3ed85');
  for(let n=-2;n<=2;n++)bend(n*8,-8,n*8+9,4,n*8-5,-4,n*9,4+4*sin(clock*4+n),'#ffd7fa',4);
  line('M-24 -9C-24 -39 24 -39 24 -9Q8 -2 -24 -9',wash(-34,28,'#fff3cf','#f798d6','#aa62f0'),'#a43e85',1.7);
  for(const k of [-1,1])dot(k*9,-19,2.5,ink);
  mouth(0,-16,.45);
  picture(pic,-14,-28,.56)
 }
}
function hats(){
 for(let i=presents.length-1;i>=0;i--){
  const p=presents[i],age=T-p.born;
  if(age<0)continue;
  if(age>19){presents.splice(i,1);continue}
  const a=cast[p.to],dest=head(a),u=ease(age/1.08),lift=sin(u*PI);
  const s=max(U,.54);
  p.x=mix(p.u*W,dest.x,u);
  p.y=max(45*s,mix(p.v*H,dest.y,u)-lift*min(173*U,H*.17));
  if(!p.landed&&u>=1){
   p.landed=true;a.tick=T;
   audio.pluck(5+p.pic,a.x,.56);burst(p.x,p.y,6)
  }
  const bounce=abs(wob(age-1.08))*18;
  const turn=a.n%3===2&&T-a.got<1.48;
  const hide=(turn||T-a.poke<.33)&&p.landed;
  fade((1-ease(age-18))*(hide?.2:1),()=>{
   pose(p.x,p.y-bounce*s,s*(1+lift*.28),.1*sin(clock*2+a.seed)+lift*.5,()=>drawHat(p.kind,p.pic))
  })
 }
}
function trinket(x,y){
 for(let i=presents.length-1;i>=0;i--){
  const p=presents[i];
  if(T>p.born&&hypot(x-p.x,y-p.y+13*U)<max(17,30*U))return {hat:p}
 }
 for(let i=0;i<flowers.length;i++){
  const p=blossom(i);
  if(T-flowers[i].born>.87&&hypot(x-p.x,y-p.y)<max(16,p.r*1.22))return {flower:i}
 }
 if(Math.abs(x-W/2-.382*K)<.081*K&&Math.abs(y-base+.11*K)<.088*K)return 'parcel';
}
