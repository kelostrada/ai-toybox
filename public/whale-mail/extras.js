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
const show={born:-30,photos:[],form:0};
let visitor;
function resetExtras(){
 show.born=-30;show.photos=[];visitor={born:T-2,dir:1,last:-5,x:-200,y:0,taps:0};
 blades.forEach(b=>b.at=-10)
}
function settle(){show.born=-30;visitor.born=T+6}
function reply(a,m){
 if(a.id==='puffer'||a.id==='whale'||a.id==='jelly'){
  for(const other of mail){
   if(m===other)continue;
   other.vx+=(a.id==='jelly'?470:-530)*U;
   other.vy+=(a.id==='whale'?410:-340)*U;
   other.echo=true
  }
 }
 if(a.id==='shrimp'){
  for(const letter of mail)letter.echo=true;
  post.pic=(post.pic+1)%4;post.pick=T;names();
 }
 if(a.id==='whale'||(post.letters%5===0&&T-show.born>6)){
  show.photos=album.slice();show.born=T;show.form=a.id==='whale'?(a.n-1)%3:post.letters/5%3;
  cast.whale.poke=T;audio.call(cast.whale.x);
  say(replies.whale[show.form],5)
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
function whaleReply(){
 const age=T-show.born;
 if(age>=7||quiet||!show.photos.length)return;
 const a=cast.whale;
 const radius=min(W*.31,H*.256),cy=H*(tall?.361:.338);
 fade(1-ease((age-5.3)/1.7),()=>{
  for(let i=0;i<28;i++){
   const h=i*tau/28,p=ease((age-i*.047)/1.64);
   if(!p)continue;
   let dx=sin(h),dy=-cos(h);
   if(show.form===0){
    dx=sin(h)**3;dy=-(13*cos(h)-5*cos(2*h)-2*cos(3*h)-cos(4*h))/17-.12
   }else if(show.form===1){
    const l=1+.14*sin(6*h+T*1.9);dx*=l;dy*=l*.79
   }else{
    dx*=1+.17*sin(5*h+T*.6);dy*=1+.17*sin(5*h+T*.6)
   }
   const x=mix(a.nose+42*a.s,W*.5+radius*dx,p);
   const y=mix(a.y+40*a.s,cy+radius*dy,p)-sin(p*PI)*H*.09+6*U*sin(T*3+h);
   const r=(.62+.38*p)*min(21*U,radius*.131);
   if(i%2===0){soap(x,y,r,T+h);picture(show.photos[(i/2)%show.photos.length],x,y,r/20,.24*sin(h+T))}
   else shine(x,y,r*.54,'#fff9b3')
  }
 })
}
// A small courier slips in from either edge. A touch turns it around.
function guest(){
 if(T-visitor.born>20){visitor.dir*=-1;visitor.born=T;visitor.taps=0}
 const p=(T-visitor.born)/14;
 if(quiet||p<0||p>1){visitor.x=-500;return}
 const {dir}=visitor;
 const x=visitor.x=mix(-55*U,W+55*U,dir===1?p:1-p);
 const y=visitor.y=H*(tall?.52:.405)+24*U*sin(clock*2.7)+18*U*sin(p*9);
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
