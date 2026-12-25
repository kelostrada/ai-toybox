'use strict';
const office=new Image();office.src='art/nautilus.v1.webp';
const drifters=Array.from({length:155},()=>[random(),random(),random(),random()]);
const shoal=Array.from({length:24},()=>[random(),random(),random()]);
function layout(){
 W=innerWidth;H=innerHeight;tall=W/H<.9;
 const dpr=min(devicePixelRatio||1,2.35,sqrt(3300000/(W*H)));
 canvas.width=round(W*dpr);canvas.height=round(H*dpr);
 g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 g.lineCap='round';g.lineJoin='round';
 U=tall?min(W/600,H/1020):min(H/820,W/1260);
 K=tall?min(.77*W,.515*H):min(.435*W,.65*H);
 // Leave the posties on the sand and their stamps clear of a small thumb.
 base=H*(tall?.815:.887);
 pointer.x=W/2;pointer.y=H*.25;
 const pos=tall?{
  turtle:[.245,.205,.99,107,69], jelly:[.194,.407,.99,70,83],
  puffer:[.796,.413,1,86,67],crab:[.831,.867,.91,86,64],
  shrimp:[.178,.866,.84,110,62]
 }:{
  turtle:[.213,.274,1.08,103,71],jelly:[.158,.554,1.09,73,81],
  puffer:[.785,.52,1.19,86,68],crab:[.78,.814,1.14,86,61],
  shrimp:[.209,.806,1.04,109,66]
 };
 for(const [id,p] of Object.entries(pos)){
  const a=cast[id];[a.u,a.v,a.scale,a.rx,a.ry]=p
 }
 const a=cast.whale;
 a.u=tall?.588:.772;a.v=tall?.218:.255;
 a.scale=max(W*(1-a.u)/540,min((tall?.91:1.04)*U,H*.0011));
 for(const m of mail){m.ox=m.oy=m.vx=m.vy=0}
 position();
}
function position(){
 const age=T-show.born;
 const close=ease(age/1.44)*(1-ease((age-4.1)/2.8))*(reduced?.2:1);
 for(const a of Object.values(cast)){
  const tick=clock*(a.id==='whale'?.69:1.47)+a.seed;
  const rock=reduced?.26:1;
  a.s=a.scale*(a.id==='whale'?1:U);
  a.x=W*a.u+cos(tick*.72)*(a.id==='shrimp'||a.id==='crab'?2:9)*U*rock;
  a.y=H*a.v+sin(tick)*((a.id==='crab'||a.id==='shrimp')?1.5:10)*U*rock;
  if(tall&&(a.id==='jelly'||a.id==='puffer')){
   a.x+=sign(a.x-W/2)*W*.044*close;a.y+=H*.055*close
  }
  if(a.id==='whale'){
   a.s*=1+.38*close;
   a.nose=a.x-W*(.108*close+.018*wob(T-a.poke));
   a.x=a.nose+130*a.s;a.rx=155;a.ry=105;
  }
 }
}
function school(){
 for(let i=0;i<2;i++){
  const p=((clock*.023+i*.55+.41)%1),x=(p*1.52-.26)*W;
  const y=H*(i?.638:.228)+sin(p*10)*H*.04;
  fade(i?.21:.27,()=>{
   for(const [u,v,w] of shoal){
    const s=U*(.6+.81*w)*(i?.92:1);
    pose((i?W-x:x)+U*(u-.5)*313,y+U*((v-.5)*85+19*sin(clock*1.7+u*5)),s,0,()=>{
     oval(0,0,11,4,'#055888');line('M-7 0L-16 -5L-15 6Z','#055888')
    },s)
   }
  });
 }
}
function water(){
 g.clearRect(0,0,W,H);
 const drift=sin(clock*.26);
 // The near and far water move independently of the floor.
 for(let k=0;k<6;k++){
  const x=(tall?.195:.335)*W+sin(k*23)*.09*W;
  const end=x+(k-2.1)*.142*W+.054*W*drift;
  g.beginPath();g.moveTo(x,0);g.lineTo(x+W*.027,0);g.lineTo(end+W*.099,H*.79);g.lineTo(end,H*.79);
  fill(wash(0,H*.76,'#ffffe600','#faffc814','#e2ffff00'))
 }
 school();rayScene();
 for(const [u,v,w,z] of drifters){
  const x=u*W+U*24*sin(clock*.5+v*60),y=H*(1-(v+clock*(.013+.018*z))%1);
  if(w>.92)soap(x,y,(w-.91)*93*U,clock+v*3);
  else if(w>.84)shine(x,y,(2+2*sin(3*clock+u*32))*U,'#ffffcb99');
  else dot(x,y,U*(1.9*w+.58),z>.5?'#fffbd581':'#adfff995')
 }
 for(let i=0;i<9;i++){
  const p=(clock*(.044+.003*i)+i*.371)%1,x=W*p,y=H*(.315+.059*i)+U*28*sin(p*8+i*12);
  fade(sin(p*PI)*.54,()=> {
   bend(x-115*U,y+18*U,x-55*U,y-22*U,x-50*U,y+13*U,x,y,'#b3fffda1',1.45*U);
   dot(x,y,1.88*U,'#efffffcd')
  })
 }
 if(dusk>.002){
  fade(dusk,()=>{
   g.fillStyle=wash(0,H,'#14225db8','#19257297','#14194ba6');g.fillRect(0,0,W,H);
   for(const [u,v,w] of drifters.slice(0,60))shine(u*W,(v*.78+.01)*H,(2.3+2*sin(w*165+clock*2))*U)
  })
 }
}
function friend(a,fn){
 const tick=clock*1.88+a.seed, tap=T-a.poke,got=T-a.got;
 const jump=36*U*(abs(wob(tap,10))+abs(wob(got,10)));
 let tilt=.068*sin(tick)+.23*wob(tap)-.2*wob(got)+.28*wob(T-a.tick);
 const grounded=a.id==='crab'||a.id==='shrimp';
 if(a.n%3===2&&got<1.6&&!grounded&&!reduced)tilt+=tau*ease((got-.25)/1.22);
 if(grounded)shadow(a.x,a.y+46*a.s,106*a.s,14*a.s);
 pose(a.x,a.y-jump*(reduced?.2:1),a.s*(1+.11*wob(tap)),tilt,()=>fn(a),a.s*(1-.12*wob(tap)));
}
function counter(i){
 const step=max(K*.118,min(W*.109,45,K*.147));
 return {x:W*.5+(i-1.5)*step,y:base-K*.070+abs(i-1.5)*step*.064,size:step*.88}
}
function pier(x){
 // In portrait the office stands on piles behind the twins' workbench.
 const rise=H*.055;
 shadow(x,base+rise,K*.46,K*.047);
 for(const d of [-.29,-.125,.125,.29]){
  pose(x+K*d,base,1,0,()=>{
   const w=.026*K;
   g.fillStyle=wash(-w,rise+w,'#482243','#773440','#ae673a');
   g.fillRect(-w,-w,2*w,rise+w);
   bend(-w*.54,-w,-w*.82,rise*.46,-w*.3,rise*.72,-w*.6,rise,'#d58b49',.32*w);
   for(let i=0;i<2;i++)oval(0,rise*.61+i*w*.45,w*1.17,w*.29,'#ffc471','#89402f',.9);
   oval(0,rise,w*1.7,w*.69,'#b4a1ac');
   oval(-w,rise,w,w*.46,'#ffdea1')
  })
 }
 g.fillStyle=wash(base-K*.022,K*.05,'#69334c','#b35322','#673044');
 g.fillRect(x-K*.407,base-K*.022,K*.814,K*.041)
}
function officeScene(){
 const x=W/2,h=K*1080/1457;
 if(tall)pier(x);
 shadow(x,base-3*U,K*.56,K*.063);
 if(office.naturalWidth)g.drawImage(office,x-K/2,base-h,K,h);
 for(const k of [-1,1])halo(x+k*K*.31,base-K*.307,K*.068,dusk>.2?'#ffcd57dc':'#ffe17985');
 const arrival=T-post.delight;
 if(arrival<1){
  const y=base-K*.221;
  fade(1-arrival,()=>{
   halo(x-K*.362,y,K*.14,'#ffff94c5');
   oval(x-K*.362,y,.033*K,.006*K,'#fff697');
   shine(x-K*.362,y-.085*K*ease(arrival*3),K*.03,'#fffde6')
  })
 }
 souvenirs();postie();
 for(let i=0;i<4;i++){
  const {x,y,size}=counter(i),is=post.pic===i;
  const lift=is?size*(.115+.034*sin(4*clock)+.21*wob(T-post.pick)):0;
  if(is)halo(x,y-lift,size*1.08,'#fff688f5');
  shadow(x,y+size*.41,size*.76,size*.32);
  stamp(i,x,y-lift,size*(is?1.09:1),(i-1.5)*.11+.045*sin(clock*2+i));
  if(is) shine(x+size*.51,y-lift-size*.47,size*.128);
 }
}
function paint(){
 water();whale(cast.whale);gifts();grass();garden();
 friend(cast.turtle,turtle);friend(cast.puffer,puffer);friend(cast.jelly,jelly);
 officeScene();friend(cast.crab,crab);friend(cast.shrimp,shrimp);
 hats();guest();shellScene();drawCurrents();drawMail();whaleReply();particles()
}
