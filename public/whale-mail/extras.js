'use strict';
// The twins and their little treadle press.
function shrimp(a){
 const [dx,dy,lid]=looks(a),age=T-max(a.poke,a.got);
 const push=age<.78?sin(PI*age/.39)**4:0;
 for(const k of [-1,1])pose(k*55,0,-k,-k*.08,()=>{
  const bob=sin(clock*4+k)*3+push*7;
  pose(0,bob,1,.1*sin(clock*4-k),()=>{
   bend(-12,10,-54,8,-49,48,-18,36,'#a8363d',23);
   bend(-12,10,-54,8,-49,48,-18,36,'#ff815e',19);
   bend(-24,4,-21,6,-23,14,-19,17,cream,5);
   bend(-44,11,-39,19,-34,19,-30,20,cream,5);
   line('M-25 34Q-3 15 -7 33Q17 44 -23 42','#fe5845','#ab3536',1.8);
   for(let j=0;j<2;j++){
    bend(3+j*9,-11,-4,-42-j*13,-54,-64,-43+j*14,-33,'#fa5c4d',2.4);
    dot(-43+j*14,-33,3,'#fff78c')
   }
   oval(-2,-3,27,24,ball(-5,-19,42,'#ffce98','#ff8566','#e93646'),'#af3738',2);
   eye(-10,-8,8,dx,dy,lid);eye(10,-9,8,dx,dy,lid);mouth(3,5,.75,push>.45);
   bend(12,13,35,17,23,-25,45,-17+18*push,'#e53731',7);
   dot(43,-17+18*push,6,'#ffad6e')
  })
 },1);
 line('M-30 30H30L35 40H-35Z','#ed8545','#853734',2);
 line('M-24 27V-14L24 -14V27',null,'#135582',6);
 line('M-18 25H18',null,cream,5);
 pose(0,push*25,1,0,()=>{
  line('M-10 -25H10L6 0H-6Z','#f59d32','#903638',2);
  line('M-19 -5H19V3H-19Z','#f8273e','#942b41',2);
  oval(0,-26,20,9,wash(-35,18,'#ffae43','#ee3749'),'#b2332c',2)
 });
}
const blades=Array.from({length:14},(_,i)=>({i,at:-10,direction:1}));
function grassPoint(b){
 const n=b.i%7;
 return {x:W*(b.i<7?.018+n*.018:.982-n*.018),y:H-(112+sin(1.81*n)*28+(6-n)*16)*U}
}
function grass(){
 for(const b of blades){
  const n=b.i%7,age=T-b.at,{x,y}=grassPoint(b),h=H-y;
  const sway=U*(sin(2*clock+n*1.3)*9+42*wob(age,17)*b.direction);
  const c=n%2?'#26ca98':'#50e0c3';
  const w=(tall?5.5:9)*U;
  g.beginPath();g.moveTo(x-w,H);
  g.bezierCurveTo(x-25*U,H-.58*h,x+sway+19*U,y+.25*h,x+sway,y);
  g.bezierCurveTo(x+sway+45*U,y+.39*h,x-6*U,H-.51*h,x+w,H);
  fill(wash(y,h,age<.5?'#fff39b':c,n%2?'#078d80':'#147080','#0c4275'),'#15778d',1.4*U);
  dot(x+sway,y,4.7*U,age<.5?'#ffeb69':'#acffd4');
  if(age<1)halo(x+sway,y,22*U,'#ffff94af')
 }
}
function pluck(b,dir){
 if(T-b.at<.15)return;
 b.at=T;b.direction=dir;
 const {x,y}=grassPoint(b);
 audio.pluck(3+(b.i<7?b.i:16-b.i),x,.79);burst(x,y,5,post.pic)
}
function strum(from,to){
 const d=to.x-from.x;
 for(const b of blades){
  const {x,y}=grassPoint(b);
  const u=d?clamp((x-from.x)/d):1;
  if(abs(x-mix(from.x,to.x,u))<max(W*.009,6)&&mix(from.y,to.y,u)>y-10)pluck(b,sign(d)||1)
 }
}
let visitor;
function resetExtras(){
 show.born=-30;show.beads=[];show.photos=[];visitor={born:T-2,dir:1,last:-5,x:-200,y:0,taps:0,train:[]};
 resetVisitors();
 blades.forEach(b=>b.at=-10)
}
function settle(){show.born=-30;visitor.born=T+6}
function scatter(a){
 for(const m of mail){
  if(m.leg!=='back'&&m.leg!=='out')continue;
  const kick={jelly:[470,-340],puffer:[-730,-260],whale:[-510,410],shrimp:[130,-260],turtle:[310,-315],crab:[-360,-195]}[a.id];
  m.vx+=kick[0]*U;m.vy+=kick[1]*U;
  m.echo=a.id;m.toss=T
 }
}
// Cues use the same local time as the press and the puffed cheeks. No
// delayed callback survives a reset, and all three stop during a nap.
function tricks(){
 const twins=cast.shrimp,age=T-max(twins.poke,twins.got);
 if(age<.75&&age>=.185+twins.strikes*.39){
  twins.strikes++;audio.stamp(twins.x,true);
  burst(twins.x,twins.y+23*twins.s,6,twins.pic);
  scatter(twins)
 }
 const pip=cast.puffer;
 if(!pip.blew&&T-pip.got>=.49){
  pip.blew=true;
  audio.puff(pip.x);scatter(pip);
  for(let i=0;i<11;i++)fleck('soap',pip.x-30*pip.s,pip.y+16*pip.s,-rand(190,510),rand(-100,185),rand(7,17),1.4);
  cast.jelly.tick=T
 }
}
function reply(a,m){
 if(a.id==='puffer')a.blew=false;
 else if(a.id==='shrimp')a.strikes=0;
 else scatter(a);
 if(a.id==='whale'||(post.letters%5===0&&T-show.born>6)){
  sing(a.id==='whale'?(a.n-1)%3:post.letters/5%3)
 }
}
function souvenirs(){
 // Little picture pearls settle on the shell as more mail arrives.
 for(let i=0;i<album.length;i++){
  const u=i/7;
  const x=W/2+K*(u-.5)*.49,y=base-K*(.47+.107*u-.017*sin(u*PI));
  const size=K*.025;
  dot(x,y,size,'#fffbd9','#cb7445',1.1);picture(album[i],x,y,size/18,.13*sin(clock+i))
 }
}
function gifts(){
 const pip=cast.puffer;
 const sneeze=T-pip.got-.48;
 if(sneeze>0&&sneeze<.79){
  const p=ease(sneeze/.79);
  fade(1-p,()=>{
   const x=pip.x-42*pip.s-p*W*.52,y=pip.y+12*pip.s;
   for(let i=0;i<3;i++)oval(x+i*21*U,y,U*(11+p*34),U*(19+p*74),'#ceffff1c','#f3ffffbb',U*3)
  })
 }
 const j=T-cast.jelly.got;
 if(j<5){
  fade(sin(j*PI/5)*.6,()=>{
   for(let i=0;i<7;i++){
    const x=(i+.47)*W/7;
    bend(x,0,x+sin(T+i)*120*U,H*.31,x+100*U,H*.32,x-30*U,H*.68,
     wash(0,H*.68,'#ffffff00',i%2?'#a1fefab5':'#ffd1ffc1','#c170ff00'),38*U)
   }
  })
 }
 for(const a of Object.values(cast)){
  const age=T-a.got;
  if(a.id==='whale'||age>4.5||quiet)continue;
  const count=a.id==='shrimp'?2:8;
  fade(1-ease((age-3)/1.5),()=>{
   for(let i=0;i<count;i++){
    const angle=i*tau/count+age*(a.n%2?.9:-1.1);
    const r=(40+80*ease(age))*U;
    const x=a.x+r*cos(angle),y=a.y+sin(angle)*r*.58-age*21*U;
    if(a.id==='turtle')picture(3,x,y,U*(.65+.22*sin(age+i)),angle);
    if(a.id==='jelly')shine(x,y,U*(7+3*sin(i+6*age)));
    if(a.id==='crab'&&i<3)letter(x,y,U*.45,angle,a.pic);
    if(a.id==='puffer')soap(x,y,U*(9+5*sin(age+i)),age);
    if(a.id==='shrimp')stamp(i?a.pic:(a.pic+1)%4,x,y,27*U,.32*sin(age*4+i))
   }
  })
 }
}
// A small courier slips in from either edge. A touch turns it around.
function guest(){
 visitor.train.length=0;
 if(T-visitor.born>20){visitor.dir*=-1;visitor.born=T;visitor.taps=0}
 const p=(T-visitor.born)/14;
 if(quiet||p<0||p>1){visitor.x=-500;return}
 const {dir}=visitor;
 const x=visitor.x=mix(-55*U,W+55*U,dir===1?p:1-p);
 const y=visitor.y=H*(tall?.52:.405)+24*U*sin(clock*2.7)+18*U*sin(p*9);
 for(let i=0;i<min(5,visitor.taps);i++){
  const u=x-dir*(62+i*43)*U,v=y+18*U*sin(clock*3-1.6*i);
  visitor.train.push({x:u,y:v});
  pose(u,v,.62*U*dir,.2*cos(clock*4+i),()=>{
   line('M-16 0L-34 -14Q-41 0 -33 15Z','#ffba45','#d94d3d',2);
   oval(0,0,23,17,wash(-17,34,cream,stampColors[(i+1)%4]),'#764572',1.8);
   eye(10,-2,7,dir,0,0);mouth(12,7,.38);
   stamp((i+post.pic)%4,-10,-14,23,-.33)
  },.62*U)
 }
 pose(x,y,U*dir,.12*sin(T*3),()=>{
  pose(-28,0,1,.24*sin(clock*9),()=>line('M4 0Q-25 -35 -16 -2Q-22 31 4 0', '#ff7845','#b33939',2));
  oval(0,0,30,18,wash(-18,36,'#ffdf69','#ff6f42','#ec3935'),'#b33f44',2);
  line('M-12 -15Q-22 0 -12 15M3 -17Q-5 0 3 17',null,cream,6);
  eye(15,-3,7,dir,0,T-visitor.last<.37);mouth(20,8,.47);
  if(visitor.taps)letter(-7,-17,.49,-.28,post.pic)
 },U)
}
function turnGuest(){
 visitor.born=T-(14-(T-visitor.born));visitor.dir*=-1;visitor.last=T;visitor.taps++;
 burst(visitor.x,visitor.y,8,post.pic);audio.pop(visitor.x,8);
 say(['A very small express train!','Malutki pociąg ekspresowy!'])
}
