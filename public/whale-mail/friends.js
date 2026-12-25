'use strict';
// Gaze, anticipation and the quick happy blink when a letter finds a nose.
function looks(a){
 const b=mail.find(m=>m.id===a.id&&m.leg==='out'),p=b||pointer;
 const d=max(36*U,hypot(p.x-a.x,p.y-a.y)),t=T-a.got;
 return [(p.x-a.x)/d,(p.y-a.y)/d,dusk>.72?2:((t<.42||T-a.poke<.11||T-a.tick<.24||(clock+a.seed)%4.8<.14)?1:0),t<1.42||T-a.tick<1]
}
function turtle(a){
 const [dx,dy,lid,happy]=looks(a),wave=sin(clock*3.35);
 pose(7,3,1,-.28+wave*.4,()=>line('M-16 -9C-20 -71 38 -83 26 -51Q12 -24 23 10Z',wash(-63,66,'#bcf766','#3cae72','#007276'),'#196e6d',2));
 line('M-61 7L-101 -6Q-96 12 -66 16', '#88bd56','#116c66',2);
 pose(-63,15,1,-.2-wave*.28,()=>line('M15 0C11 24 -46 41 -31 14Q-9 -16 2 -17Z',wash(-8,37,'#a0d866','#279d69','#08716c'),'#176766',2));
 line('M-80 8C-86 -47 -14 -69 12 -34L34 3Q-7 52 -80 8',wash(-49,81,'#f1e15f','#89b638','#276449'),'#1e644c',2.4);
 line('M-78 3L-58 -7L-53 -30M-58 -7L-42 9L-17 1L-14 -24L-37 -36L-55 -29M-37 -36L-35 -45M-15 -24L2 -33M-17 1L-3 15',null,'#f9d85d',3);
 line('M-66 -21Q-42 -52 -10 -35',null,'#fff29199',4);
 line('M-79 4Q-35 22 17 2L38 -7Q55 13 32 25Q-12 57 -79 12Q-86 10 -79 4',wash(4,36,'#fffa9d','#faac3e','#cf7637'),'#7d6136',2);
 line('M-59 13L-52 26M-31 16L-23 34M-2 15L1 34',null,'#cc7a3d',1.8);
 pose(-6,13,1,-.19-.5*wave,()=>{
  line('M18 1C14 21 -10 61 -33 57Q-47 52 -31 29Q-24 20 -22 5Q-20 -6 -11 -7',wash(-9,69,'#d9ef75','#5cc66b','#0b8074'),'#256958',2);
  for(const [x,y,r] of [[-18,24,4],[-12,14,3],[-25,36,3.8],[-31,44,2.4],[-12,30,2]])dot(x,y,r,'#10846c84')
 });
 pose(47,-9+2*wave,1,.08*dy,()=>{
  line('M-35 10C-43 -16 -22 -41 7 -39C34 -38 39 -19 40 -9C55 10 36 31 6 33Q-28 35 -35 10',ball(-10,-30,65,'#efff92','#98dc54','#2aa977'),'#206f60',2);
  line('M-24 20Q-11 6 14 9L43 5C44 34 -9 43 -24 20','#fff3a7');
  for(const [x,y,r] of [[-24,-19,4],[-15,-26,3.2],[-29,-8,2],[-7,-23,2]])dot(x,y,r,'#3a9d57');
  for(const i of [0,1]){
   const x=i?29:-5;
   eye(x,-4,i?10:12,dx,dy,lid);
   dot(x,-4,i?13:15,'#acffff0e','#273451',2.5);
   arc(x,-4,i?13:15,3.9,5.1,'#ffeb9e',1.7)
   if(T-a.got<1.6&&lid===0)picture(a.pic,x,-4,i?.54:.64)
  }
  line('M10 -5Q13 -9 16 -5M-20 -6L-34 -11',null,ink,2.4);
  oval(-16,11,7,3.3,'#fd8c66');mouth(19,15,1.05,happy);
  dot(24,7,1.2,'#367241');dot(30,7,1.1,'#367241')
 })
}
function puffer(a){
 const [dx,dy,lid,happy]=looks(a),age=T-a.got;
 const puff=age<2.8?ease(age*2.9)*(1-ease((age-1.6)/.88)):0;
 pose(42,0,1,sin(clock*6)*.17,()=>{
  line('M-4 -9C14 -15 34 -42 43 -21Q55 -2 44 24Q37 36 24 23L-6 7',wash(-30,60,'#ffdc62','#ff8327','#f14c24'),'#b4542b',2);
  line('M14 -7L35 -17M13 0L42 1M14 7L34 16',null,'#ffe390',2)
 });
 pose(5,-41,1,.1*sin(clock*5),()=>line('M-20 1Q-9 -37 18 -22Q34 -9 24 9','#ff9d28','#ce6721',2));
 const achoo=abs(wob(age-.48,16));
 pose(12*achoo,0,1+.32*puff-.2*achoo,0,()=>{
  for(let i=0;i<19;i++)pose(0,0,1,i*tau/19,()=>line('M-6 -45Q0 -72 5 -46',wash(-60,9,'#fff298','#e28b2e'),'#c77227',1.4));
  oval(0,0,56,52,ball(-18,-31,82,'#fffba5','#ffcf33','#f78d1a','#db5c21'),'#bc611f',2.2);
  line('M-53 13C-42 5 -12 7 -1 12Q31 26 52 16C38 63 -37 67 -53 13',wash(9,43,'#fff8cd','#ffe9b0','#ffbe74'));
  for(const [x,y,r] of [[-33,-28,3],[-21,-38,4],[-12,-27,2],[4,-34,5],[19,-27,3],[29,-18,5],[40,-8,3],[35,-26,2],[23,-40,2],[15,-14,2]])dot(x,y,r,'#db671999');
  for(const [x,y,r] of [[14,29,2],[22,25,2.8],[29,31,2],[1,40,2],[-22,31,2]])dot(x,y,r,'#efa74699');
  arc(-1,0,48,3.98,4.7,'#fff5b2ab',3.3);
  eye(-39,-6,10,dx,dy,lid);eye(-4,-7,14,dx,dy,lid);
  oval(11,10,9,4,'#ef6952aa');oval(-48,8,5,3,'#ef674c');
  if(puff>.28||happy)oval(-25,13,7,7,ink,'#f6754a',4);else mouth(-25,12,1.05);
  pose(35,8,1,.4*sin(clock*8),()=>{
   line('M-5 0Q15 -23 28 -12Q37 1 24 16Q12 21 -5 0',wash(-14,28,'#ffeb82','#ffb433','#ec5924'),'#d56725',1.75);
   line('M3 0L21 -7M3 2L23 5',null,'#fff197',2)
  })
 },1+.49*puff)
}
function jelly(a){
 const [dx,dy,lid,happy]=looks(a),beat=sin(clock*3.6),t=T-a.got;
 halo(0,5,110,dusk>.3||t<5?'#ff8bffc9':'#d197ff66');
 for(let i=-3;i<=3;i++){
  const x=i*12,y=58+cos(i*3)*11+beat*6,shift=sin(clock*3+i*1.6)*(10+abs(i));
  for(const [w,c] of [[i%2?7:10,'#9543b0'],[i%2?5:8,wash(6,70,'#934fd7','#f390f7','#ffe8d9')],[2,'#ffe4f9bd']])
   bend(x,1,x+shift*1.4,29,x-shift*1.6,y-16,x+shift,y,c,w);
  dot(x+shift,y,i%2?3.5:5,'#ffebb0')
 }
 pose(0,1,1+beat*.06,0,()=>{
  line('M-61 10C-56 -76 45 -82 61 5Q66 26 42 17Q31 32 17 18Q1 35 -15 17Q-30 32 -43 16Q-63 23 -61 10',ball(-17,-44,80,'#ffd9fc','#ee96f5','#c466ed','#7546d2'),'#6a45ae',2.3);
  line('M-50 -11Q-41 -43 -11 -46',null,'#fff7febc',4.3);
  line('M-59 11Q-53 20 -43 13Q-30 25 -15 14Q1 27 17 14Q31 24 42 13Q59 21 60 8',null,'#ffcfef',3.6);
  for(let i=0;i<5;i++){
   const x=sin(i*1.25)*15,y=cos(i*1.25)*8;
   oval(x,y-34,6,3,'#fffcad',null,0,i)
  }
  dot(0,-34,4,'#ff9461');eye(-15,-6,9,dx,dy,lid);eye(21,-6,9,dx,dy,lid);
  mouth(3,3,.75,happy);cheeks(2,4,0);oval(-28,3,7,3.5,'#e55791');oval(33,3,7,3.5,'#e55791')
 },1-beat*.07)
}
function crab(a){
 const [dx,dy,lid,happy]=looks(a),age=T-a.got;
 const shell=a.n>0&&a.n%3!==0, change=ease(age*2);
 pose(23,-17,1,-.08,()=>{
  if(!shell||change<.92){
   line('M-38 31Q-59 -32 -16 -42C21 -54 49 -20 56 33Z',ball(-10,-37,76,'#ffd3ac','#cf79c5','#6a58b5'),'#894992',2);
   line('M35 21Q24 -35 -11 -32C-53 -26 -32 23 -9 8C10 -3 -12 -23 -17 -10',null,'#ffe1ac',7);
   line('M39 10L47 3M25 -21L35 -26',null,'#ffe8cd',4)
  }
  if(shell){
   letter(1,-2-43*(1-change),1.58*change,-.32+sin(age*4)*.1,a.pic);
   if(a.n%3===2)letter(5,-25,.89,.24,(a.pic+1)%4)
  }
 });
 for(const k of [-1,1])pose(-9,10,k,0,()=>{
  for(let i=0;i<3;i++){
   const reach=24+i*11;
   bend(13,12,reach,3,reach+9,13,reach+10,31+3*sin(clock*6+i*2), '#b93933',8);
   bend(13,11,reach,1,reach+9,14,reach+10,30+3*sin(clock*6+i*2), '#ff7752',5)
  }
  pose(41,10,1,-.42+.3*sin(clock*3+k)+.65*wob(age),()=>{
   bend(-16,4,8,19,17,5,19,-9,'#da432a',9);
   line('M14 -4Q-1 -13 7 -34L18 -24L25 -40C53 -12 30 2 14 -4',wash(-34,30,'#ffac60','#ff532e','#ce2134'),'#aa3726',1.9);
   oval(30,-23,2.4,5,'#ffdda0',null,0,-.4)
  })
 },1);
 pose(-13,10,1,.05*dx,()=>{
  oval(0,4,39,24,ball(-10,-11,47,'#ffa04d','#ff4c34','#c2223c'),'#b73632',2);
  oval(0,15,24,10,'#ffbd77');mouth(0,6,1,happy);
  cheeks(23,5,6);
  for(const k of [-1,1]){
   const h=-23+sin(clock*4+k)*3-5*happy;
   bend(k*13,-7,k*13,-16,k*15,h,k*17,h,'#c73d32',10);
   bend(k*13,-7,k*13,-16,k*15,h,k*17,h,'#ff9762',6);
   dot(k*17,h,14,'#ff6847');eye(k*17,h,11.5,dx,dy,lid)
  }
 })
}
// The whale's origin is the tip of her nose. The rest trails beyond the page.
function whale(a){
 const [dx,dy,lid,happy]=looks(a);
 pose(a.nose,a.y,a.s,.03*sin(clock),()=>{
  line('M1 22C-9 -115 153 -142 300 -88S500 -28 601 -80L596 4C436 36 365 37 276 82C132 153 5 102 1 22',ball(113,-97,230,'#68e3eb','#229ccb','#1961b0','#302c82'),'#18598f',2.4);
  line('M2 32C32 55 96 48 135 36C185 20 237 27 286 50C217 104 125 124 64 101Q8 80 2 32',wash(26,87,'#fff6ce','#bbeced','#91bbee'),'#305393',2);
  for(let i=0;i<8;i++){
   const x=17+i*24;
   bend(x,41+6*sin(i*.68),x+6,65,x+27,96,x+57,102-i*i*.58,'#5396b482',2)
  }
  line('M1 29C15 48 60 51 84 32M78 29Q88 27 88 38',null,'#162f64',4.5);
  line('M15 -28Q45 -88 131 -96',null,'#bafff7c4',5);
  for(let i=0;i<26;i++){
   const x=52+(i*83%247),y=-22-abs(sin(i*42))*57+cos(i)*8;
   if(i%5===1)shine(x,y,5,'#c2fff1');else oval(x,y,2+i%5,1.3+i%3,'#9bffe57a',null,0,-.3)
  }
  for(const [x,y,r] of [[37,12,4],[53,3,7],[66,10,3],[164,1,7],[186,2,4],[175,16,3]])dot(x,y,r,'#a5eff67d');
  oval(101,30,18,8,'#ff838a98',null,0,-.16);
  eye(122,3,21,dx,dy,lid);
  bend(103,-26,107,-31-happy*3,119,-35-happy*5,130,-31,'#163d74',4);
  pose(214,38,1,.21*sin(clock*1.6)+.11,()=>{
   line('M-17 3Q20 78 102 100C127 104 82 24 31 -4',wash(-5,99,'#2c8bc8','#1e67ab','#2e3882'),'#1a4b86',2.6);
   line('M8 32Q39 70 95 92',null,'#67c4e5',3)
  })
 })
}
function postie(){
 const x=W*.5,y=base-.258*K,s=K*.00184;
 const m=mail.find(m=>m.leg==='seal'),to=m?cast[m.id]:pointer;
 const dip=m?sin(PI*m.p):0,spin=T-post.tap;
 const dx=clamp((to.x-x)/K*1.9,-1,1),dy=clamp((to.y-y)/K*1.85,-1,1);
 const lid=dusk>.78?2:(clock%4.2<.13||spin<.42||dip>.96)?1:0;
 pose(x,y,s,0,()=>{
  const move=5*sin(2.6*clock)+dip*8-15*wob(spin);
  for(const k of [-1,1])pose(0,0,k,0,()=>{
   for(let j=0;j<2;j++){
    const up=18+sin(5*clock+2*j+k)*8+(j?2:23)+move;
    bend(25,27,64,59,62+j*34,up+13,81+j*29,up,'#982556',18);
    bend(25,27,64,59,62+j*34,up+10,81+j*29,up-2,'#ee4575',15)
   }
  },1);
  pose(dx*5,move,1,.065*dx-.09*dip,()=>{
   oval(0,5,55,49,ball(-18,-31,85,'#ffb18a','#ff6b73','#ef3b6a','#b52164'),'#a9245b',2.2);
   for(const k of [-1,1]){
    eye(25*k,5,12,dx,dy,lid);
    oval(36*k,17,8,4,'#e32557');dot(33*k,16,1.5,'#ffc399')
   }
   mouth(0,16,1.13,spin<2||T-post.delight<1.6);
   for(const [i,j] of [[-35,-16],[-26,-23],[-42,-7],[39,-13],[45,-4]])dot(i,j,2.7,'#ffb298');
   pose(-6,-34-dip*7-13*abs(wob(spin)),1,-.15+wob(spin)*.4,()=>{
    line('M-38 4C-55 -6 -49 -29 -21 -33Q0 -41 22 -35C51 -30 51 -3 39 4Z',wash(-39,41,'#53bff2','#287fc5','#213073'),'#17275b',2.8);
    line('M-40 -3Q0 -15 39 -5L40 5Q0 -3 -41 6Z','#ffba39','#683951',1.7);
    line('M-41 5Q4 -5 43 4Q51 19 9 15Q-22 13 -41 5','#152858');
    line('M-31 -26Q-11 -37 12 -33',null,'#9ce4f7',2);
    letter(0,-18,.41,0,0)
   })
  });
  if(m){
   // The letter travels from her left arm to the pad just before it lands.
   const reach=ease(m.p/.43),lift=26*sin(clock*3.1-1);
   letter(mix(-91,92,reach),mix(lift+5,61,reach)+sin(PI*reach)*28,
    .75+.085*reach,mix(.29,.08,reach),m.pic,m.sealed)
  }
  for(const k of [-1,1])pose(0,0,k,0,()=>{
   let down=8*sin(clock*3+k),lift=26*sin(clock*3.1+k);
   if(k===1&&m) lift=48*dip-15;
   function arm(a,b,c,d,e,h,f,j){
    bend(a,b,c,d,e,h,f,j,'#a0245a',20);
    bend(a,b-2,c,d-2,e,h-2,f,j-2,wash(-17,93,'#ff9879','#ff6273','#dc2763'),16);
    bend(a,b-6,c,d-6,e,h-6,f,j-6,'#ff9b8a',3.3);
   }
   arm(21,34+move,36,32,28,66,50+down,59+down);
   arm(39,26+move,88,67,103,7+lift,89,6+lift);
   for(let i=0;i<3;i++)dot(34+i*4,51+i*4+down*.56,2.7,'#ffd3ab');
   if(k===1){
    pose(92,6+lift,.9,.16-.24*dip,()=>{
     line('M-5 7L-10 -10Q0 -14 10 -10L5 7','#a74e2c','#7d2633',2);
     oval(0,-15,13,9,wash(-24,17,'#ffaf55','#f52b28','#a21b3a'),'#7d2633',2);
     line('M-18 7H18V16H-18Z','#ffae36','#8e412e',2.5);
     line('M-19 18H19',null,ink,5)
    })
   }else if(!m)letter(91,lift+5,.75,-.29,post.pic)
  },1);
 })
}
