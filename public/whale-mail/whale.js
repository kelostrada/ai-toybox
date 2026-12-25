'use strict';
// Lay out a string of bubbles by distance along the curve. Equal angles
// would bunch them up at the cleft and point of the heart.
function garland(form){
 const steps=240,curve=[];
 let length=0;
 for(let i=0;i<=steps;i++){
  const h=tau*i/steps;
  let x=sin(h),y=-cos(h);
  if(form===0){
   x=sin(h)**3;
   y=-(13*cos(h)-5*cos(2*h)-2*cos(3*h)-cos(4*h))/16-.14
  }else if(form===1){
   const f=.983+.105*cos(8*h);
   x*=f;y*=f*.91
  }else{
   const f=.86+.27*cos(h*5);
   x*=f;y*=f
  }
  if(i)length+=hypot(x-curve[i-1].x,y-curve[i-1].y);
  curve.push({x,y,length})
 }
 let j=0;
 return Array.from({length:form===2?40:32},(_,i)=>{
  const mark=length*i/(form===2?40:32);
  while(j<steps-1&&curve[j+1].length<mark)j++;
  const first=curve[j],last=curve[j+1],u=(mark-first.length)/(last.length-first.length);
  return [mix(first.x,last.x,u),mix(first.y,last.y,u)]
 })
}
const designs=[0,1,2].map(garland);
const show={born:-30,photos:[],form:0,beads:[]};
function sing(form){
 show.photos=album.slice();show.born=T;show.form=form;
 show.beads=designs[form].map(([dx,dy],i)=>({
  dx,dy,i,pic:show.photos[floor(i/2)%show.photos.length],
  touched:-5,lit:false,p:0
 }));
 cast.whale.poke=T;audio.call(cast.whale.x);
 say(replies.whale[form],5.9)
}
function playBead(b){
 if(T-b.touched<.32)return;
 b.touched=T;
 burst(b.x,b.y,6,b.pic);
 audio.pluck(4+b.pic+(b.i%4?3:0),b.x,.72);
 fleck('pic',b.x,b.y,rand(-38,38),-182,19,1.33,b.pic)
}
function findBead(x,y){
 if(T-show.born>6.8||quiet)return;
 return show.beads.find(b=>b.i%2===0&&b.p>.91&&hypot(x-b.x,y-b.y)<max(17,b.r*1.28))
}
function whaleReply(){
 const age=T-show.born;
 if(age>=7||quiet||!show.beads.length)return;
 const a=cast.whale,beads=show.beads;
 const radius=min(W*.286,H*.255),cy=H*(tall?.353:.347);
 const pulse=1+.025*sin(T*3.1);
 const fromX=a.nose+42*a.s,fromY=a.y+40*a.s;
 const alpha=1-ease((age-5.45)/1.55);
 const lift=ease((age-5.5)/1.55);
 for(const b of beads){
  const u=b.i/beads.length;
  const p=b.p=ease((age-u*1.4)/1.5);
  const ang=show.form===1?age*.21:sin(age*1.44)*.046;
  const dx=b.dx*cos(ang)-b.dy*sin(ang),dy=b.dy*cos(ang)+b.dx*sin(ang);
  const r=radius*(pulse+.27*lift);
  b.x=mix(fromX,W*.5+r*dx,p)-sin(p*PI)*r*.28;
  b.y=mix(fromY,cy+r*dy,p)-sin(p*PI)*r*.46-lift*r*(.4+sin(u*32)*.44);
  b.r=min(26*U,radius*(show.form===2?.114:.14))*(.44+.56*p);
  if(!b.lit&&p===1){
   b.lit=true;
   if(b.i%8===0)audio.pluck(5+b.pic,b.x,.3);
   if(b.i%2===0)fleck('spark',b.x,b.y,dx*70,dy*70,13,.83)
  }
 }
 fade(alpha,()=>{
  const ready=ease((age-1.6)/1.34);
  fade(ready*(1-lift),()=>{
   halo(W*.5,cy,radius*1.48,'#256dbe52');
   g.beginPath();
   for(const b of beads)g.lineTo(b.x,b.y);
   g.lineTo(beads[0].x,beads[0].y);
   fill('#0e639e2e','#5f5cc474',U*13);
   fill(null,'#b7fff8bc',U*7);fill(null,'#fffada',U*2.35)
  });
  for(const b of beads){
   if(b.p<.01)continue;
   if(b.i%2){
    shine(b.x,b.y,b.r*(.28+sin(T*5+b.i)*.14),'#fffbc1');
    continue
   }
   const r=b.r*(1+.58*wob(T-b.touched));
   halo(b.x,b.y,r*1.63,'#fff799a3');
   dot(b.x,b.y,r*.87,stampPapers[b.pic]+'d9');
   soap(b.x,b.y,r,T+b.i);
   picture(b.pic,b.x,b.y,r/21,.14*sin(b.i+T));
   if(T-b.touched<.64){
    const t=(T-b.touched)/.64;
    fade(1-t,()=>dot(b.x,b.y,r*(1+1.6*t),null,cream,2.4*U))
   }
  }
 })
}
