'use strict';
// All positions are in CSS pixels. Letters keep their destination across a
// rotation. The current is a temporary displacement, so nothing can get lost.
const labels={
 turtle:['Tilly the turtle','Żółw Tosia'],jelly:['Jellybean','Meduza Mela'],
 puffer:['Pip the puffer','Rozdymka Puszek'],crab:['Hermie the crab','Krab Pustelnik'],
 shrimp:['The stamp twins','Krewetki bliźniaczki'],whale:['Willa the whale','Wieloryb Wanda'],
 postie:['Oona, postmaster','Listonoszka Ola'],grass:['Play the sea grass','Zagraj na trawie morskiej'],
 parcel:['Open a parcel','Otwórz paczkę'],
 quiet:['Quiet reef','Cicha rafa'],reset:['Start again','Od początku'],sound:['Mute','Wycisz'],
 lang:['Po polsku','In English'],friends:['Reef post office','Poczta na rafie']
};
const pics=[['A little love','Trochę miłości'],['Pocket sunshine','Słońce do kieszonki'],['A sleepy moon','Śpiący księżyc'],['A sea flower','Morski kwiatek']];
const replies={
 turtle:[['A garden in the post!','Ogródek w kopercie!'],['A loop for you!','Fikołek dla ciebie!'],['Flowers for the neighbours.','Kwiaty dla sąsiadów.']],
 jelly:[['A pocketful of stars.','Kieszonka pełna gwiazd.'],['A little northern light.','Odrobina zorzy.'],['The sea is twinkling!','Morze mruga!']],
 puffer:[['Ah… ah… bubble-choo!','A… a… bąbel-psik!'],['Rounder than a bubble!','Okrąglejsza od bańki!'],['A gust of giggles!','Podmuch chichotu!']],
 crab:[['It fits perfectly!','Pasuje jak ulał!'],['An upstairs bedroom!','Sypialnia na piętrze!'],['Home sweet shell.','Wszędzie dobrze, w muszli najlepiej.']],
 shrimp:[['Stamp! Stamp!','Bęc! Bęc!'],['One more for luck.','Jeszcze raz na szczęście.'],['Even the bubbles got stamps.','Nawet bąbelki mają znaczki!']],
 whale:[['A heart as big as the sea.','Serce wielkie jak morze.'],['A wreath of your pictures!','Wianek z twoich obrazków!'],['A sky full of mail!','Całe niebo w listach!']]
};
const ids=Object.keys(replies),cast={},mail=[],bits=[],album=[],fingers=new Map();
const pointer={x:0,y:0},streams=[];
const post={};
const home=['Who gets a letter?','Do kogo wyślemy list?'];
const sleepLine=['Hush… the reef is asleep.','Ciii… rafa śpi.'];
const fresh=()=>({n:0,poke:-20,got:-20,pic:0,tick:-20,blew:true,strikes:0});
ids.forEach((id,i)=>cast[id]={id,seed:1.55+i*2.85,...fresh()});
let quiet=false,muted=false,pl=navigator.language.startsWith('pl'),words=home,until=0;
let idle=0,lastSeal=-2,lastSwipe=-1,lastFrame=-1,flight=0;
function preference(key,value){
 try{
  if(value===undefined)return localStorage.getItem('whale-mail.'+key);
  localStorage.setItem('whale-mail.'+key,value)
 }catch{}
}
const requestedLanguage=new URLSearchParams(location.search).get('lang');
pl=(['pl','en'].includes(requestedLanguage)?requestedLanguage:preference('lang')|| (pl?'pl':'en'))==='pl';
muted=preference('mute')==='on';audio.mute(muted);
function say(pair,time=3){
 words=pair;until=T+time;
 const p=$('caption');
 if(p.textContent===pair[+pl])return;
 p.textContent=pair[+pl];p.classList.remove('tell');void p.offsetWidth;p.classList.add('tell')
}
function reset(){
 Object.assign(post,{pic:0,seq:0,pick:-5,tap:-5,delight:-5,letters:0,gifts:0,hops:0,seeds:0});
 flowers.length=presents.length=0;
 mail.length=album.length=bits.length=streams.length=0;fingers.clear();lastSeal=-2;flight=0;
 for(const a of Object.values(cast))Object.assign(a,fresh());
 quiet=false;dusk=0;idle=T;audio.night(false);audio.hush();
 resetExtras();say(home);position();names()
}
function rest(b){
 quiet=b;idle=T;audio.night(b);
 if(b){audio.hush();settle();bits.length=streams.length=0;fingers.clear()}
 say(b?sleepLine:home);names()
}
function select(i){
 post.pic=i;post.pick=T;post.tap=T;
 const c=counter(i);burst(c.x,c.y,7,i);audio.pluck(5+i,c.x);
 say(pics[i]);names()
}
function desk(){return {x:W*.5+K*.169,y:base-K*.147}}
function preview(){
 return {x:W*(tall?.50:.477)+16*U*sin(clock*.81),y:H*(tall?.318:.259)+12*U*cos(clock*1.52),r:max(25,U*43)}
}
function send(id){
 const a=cast[id];a.poke=T;post.tap=T;
 if(id==='shrimp')a.strikes=0;
 audio.pop(a.x,3+ids.indexOf(id),.86);burst(a.x,a.y,6);
 // A bounded queue lets both hands play. A tap in a busy crowd still
 // tickles the animal, and gives its flying envelope another little push.
 if(mail.length>=12||mail.filter(m=>m.id===id&&m.leg==='wait').length>=2){
  for(const m of mail)if(m.id===id)m.vy-=240*U;
  return
 }
 const {x,y}=desk();
 mail.push({id,pic:post.pic,leg:'wait',born:T,p:0,n:flight++,x,y,ox:0,oy:0,vx:0,vy:0,echo:false});
 post.pic=(post.pic+1)%4;post.pick=T;names();
 say([['Off to Tilly!','List do Tosi!'],['For Jellybean!','Dla Meli!'],['Post for Pip!','Poczta dla Puszka!'],['Dear Hermie…','Drogi Pustelniku…'],['Special delivery!','Przesyłka specjalna!'],['Dear Willa…','Droga Wando…']][ids.indexOf(id)],2.3)
}
function destination(a){
 const x=a.id==='whale'?a.nose+42*a.s:a.x+(a.id==='turtle'?61:a.id==='puffer'?-24:0)*a.s;
 return {x,y:a.y+(a.id==='whale'?41:5)*a.s}
}
function receive(m){
 const a=cast[m.id];
 a.got=T;a.pic=m.pic;a.n++;
 album.push(m.pic);if(album.length>8)album.shift();
 post.letters++;
 say(replies[m.id][(a.n-1)%3]);
 burst(m.x,m.y,14,m.pic);audio.pop(m.x,5);audio.pluck(3+ids.indexOf(a.id),m.x,.83,.08);
 m.leg='open';m.born=T;m.p=0;m.vx=m.vy=m.ox=m.oy=0;
 const seal=({turtle:3,jelly:2,puffer:1,crab:0})[a.id]??m.pic;
 m.returnPic=a.n%3===1?seal:a.n%3===2?m.pic:(m.pic+seal+1)%4;
 give(a,m);reply(a,m)
}
function advanceMail(dt){
 let busy=mail.some(m=>m.leg==='seal');
 for(let i=0;i<mail.length;i++){
  const m=mail[i],a=cast[m.id],start=desk(),end=destination(a);
  if(m.leg==='wait'){
   if(busy||T-lastSeal<.49)continue;
   m.leg='seal';m.born=lastSeal=T;busy=true
  }
  const life=T-m.born;
  if(m.leg==='seal'){
   m.x=start.x;m.y=start.y;m.p=clamp(life/.48);
   if(m.p>=.45&&!m.sealed){audio.stamp(m.x);m.sealed=true;burst(m.x,m.y,7)}
   if(m.p>=1){m.leg='out';m.born=T;m.p=0;audio.pop(m.x,5,.65)}
   continue
  }
  if(m.leg==='open'){
   m.x=end.x;m.y=end.y;
   if(life>.65){m.leg='back';m.born=T;m.p=0}
   continue
  }
  const back=m.leg==='back',p=m.p=clamp(life/(back?1.83:2.08)),h=sin(p*PI);
  const target=back?{x:W/2-K*.362,y:base-K*.221}:end,origin=back?end:start;
  // A spring accepts an impulse from a fingertip or a neighbour's reply.
  // Subtle different bends keep outgoing and returning post apart.
  for(const s of streams){
   if(!s.curl)continue;
   const dx=m.x-s.x,dy=m.y-s.y,d=max(16,hypot(dx,dy));
   const force=clamp(1-d/max(105,220*U))*clamp(1-(T-s.time)/1.3);
   m.vx+=force*dt*U*(-dy*s.curl-dx*.29)/d*2450;
   m.vy+=force*dt*U*(dx*s.curl-dy*.29)/d*2450
  }
  const k=exp(-dt*3.2);
  m.vx=(m.vx-m.ox*dt*14)*k;m.vy=(m.vy-m.oy*dt*14)*k;
  m.ox=clamp(m.ox+dt*m.vx,-U*215,U*215);m.oy=clamp(m.oy+dt*m.vy,-U*230,U*230);
  const t=mix(p,ease(p),.52),rise=min(H*.235,(back?114:165)*U);
  const drift=reduced?0:sin(tau*p*1.78+m.n)*23*U;
  m.x=clamp(mix(origin.x,target.x,t)+(drift+U*(back?45:-26))*h+m.ox*clamp((1-p)*4),24,W-24);
  m.y=clamp(mix(origin.y,target.y,t)-h*(rise-drift*.53)+m.oy*clamp((1-p)*4),30,H-30);
  if(T-(m.trail||0)>.093){
   m.trail=T;fleck('soap',m.x,m.y,rand(-26,26),rand(-53,-25),rand(3,8),.9);
   if(m.echo)fleck('spark',m.x,m.y,rand(-58,58),-38,8,.64)
  }
  if(p===1){
   if(!back)receive(m);
   else{
    sow(m);post.delight=T;audio.pluck(6+m.returnPic,m.x,.68);
    burst(m.x,m.y,11,m.returnPic);mail.splice(i--,1)
   }
  }
 }
}
function drawMail(){
 if(!mail.length&&!quiet&&T-show.born>7){
  const {x,y,r}=preview();
  soap(x,y,r,clock,true);letter(x,y,r/44,-.15+.12*sin(clock*1.63),post.pic);
  for(let i=0;i<3;i++)soap(x-r*.74+i*r*.21,y+r*(1.15+i*.36),r*(.16-i*.048),i)
 }
 for(const m of mail){
  if(m.leg==='wait'||m.leg==='open'||m.leg==='seal')continue;
  const back=m.leg==='back',since=T-m.toss;
  const puff=m.echo==='puffer'?1+.51*sin(PI*clamp(since/1.26)):1;
  const r=max(23,U*(back?32:42))*(.72+.28*sin(m.p*PI))*puff;
  if(m.echo==='jelly'||m.echo==='whale')halo(m.x,m.y,r*2.35,m.echo==='jelly'?'#ff8afbc9':'#ffe367bd');
  soap(m.x,m.y,r,clock+m.n,true);
  if(back)picture(m.returnPic,m.x,m.y,r/22,.15*sin(T*6));
  else letter(m.x,m.y,r/42,.22*sin(T*5+m.n)+(m.echo==='crab'&&!reduced?tau*ease(since/.85):0),m.pic);
  if(m.echo==='shrimp')stamp(m.pic,m.x+r*.61,m.y-r*.41,r*.75,.35);
  if(m.echo==='turtle')picture(3,m.x-r*.61,m.y-r*.67,r/32,T*3)
 }
}
function fleck(kind,x,y,vx,vy,r,life,pic=0){
 if(bits.length>=164)bits.shift();
 bits.push({kind,x,y,vx:vx*U,vy:vy*U,r:r*U,born:T,life,pic})
}
function burst(x,y,n,pic){
 for(let i=0;i<n;i++){
  const a=i*tau/n,speed=rand(45,180);
  fleck(i%4===0&&pic!=null?'pic':i%2?'spark':'soap',x,y,cos(a)*speed,sin(a)*speed-34,rand(4,11),rand(.52,1.27),pic)
 }
}
function particles(){
 for(const b of bits){
  const age=T-b.born,p=age/b.life,f=(1-exp(-2.2*age))*.455;
  const x=b.x+b.vx*f+sin(5*age)*U*4,y=b.y+b.vy*f-41*age*U;
  const r=b.r*(1-.5*p);
  fade(1-p*p,()=>{
   if(b.kind==='pic')picture(b.pic,x,y,r/12,age*.86);
   else if(b.kind==='soap')soap(x,y,r,age);
   else shine(x,y,r,'#fffed0')
  })
 }
}
// A pair of ribbons curl into a little eddy at the end of each stroke.
function trace(from,to,dx,dy,length){
 const s=from.stroke||(from.stroke={points:[{x:from.x,y:from.y,at:T}],length:0,curl:0,time:T});
 if(!s.length){
  if(streams.length>=8)streams.shift();
  streams.push(s)
 }
 s.length+=length;s.time=T;
 const last=s.points.at(-1),angle=Math.atan2(dy,dx);
 if(last.a!=null)s.turn=(s.turn||0)+sin(angle-last.a);
 s.a=angle;s.x=to.x;s.y=to.y;
 if(s.points.length>42)s.points.shift();
 s.points.push({x:to.x,y:to.y,at:T,a:angle})
}
function drawCurrents(){
 for(let i=streams.length-1;i>=0;i--){
  const s=streams[i],age=T-s.time;
  if(age>1.3){streams.splice(i,1);continue}
  fade(1-ease(age/.86),()=>{
   for(const side of [-1,1]){
    g.beginPath();
    let first=true;
    for(const point of s.points){
     const t=T-point.at;
     if(t>.85)continue;
     const d=side*(4+16*t+sin(t*12)*3)*U;
     const a=point.a??s.a;
     const x=point.x-sin(a)*d,y=point.y+cos(a)*d-23*t*U;
     if(first)g.moveTo(x,y);else g.lineTo(x,y);
     first=false
    }
    fill(null,side>0?'#99ffffad':'#ffffdadb',(side>0?4.7:2.1)*U)
   }
  });
  if(!s.curl)continue;
  const spin=s.a+age*s.curl*3.3;
  const radius=max(24,56*U)*(.75+.6*ease(age*2));
  fade(1-ease(age/1.3),()=>{
   for(let j=0;j<3;j++){
    const a=spin+j*tau/3,r=radius*(1-.09*j);
    g.beginPath();
    for(let n=0;n<=22;n++){
     const u=n/22,b=a+u*s.curl*4.8;
     g.lineTo(s.x+cos(b)*r*u,s.y+sin(b)*r*u)
    }
    fill(null,j?'#bcffff8a':'#ffffe9d9',U*(j?2:3));
    soap(s.x+cos(a+4.8*s.curl)*r,s.y+sin(a+4.8*s.curl)*r,5.3*U,T)
   }
  })
 }
}
// Only the thin trace of the finger is sampled. A swift swipe still crosses
// everything between the two delivered pointer events.
function sweep(from,to){
 const dx=to.x-from.x,dy=to.y-from.y,l=hypot(dx,dy);
 if(l<1)return;
 trace(from,to,dx,dy,l);strum(from,to);
 if(T-show.born<6.8){
  for(const b of show.beads){
   if(b.i%2||b.p<.91)continue;
   const u=clamp(((b.x-from.x)*dx+(b.y-from.y)*dy)/(l*l));
   if(hypot(from.x+dx*u-b.x,from.y+dy*u-b.y)<max(16,b.r*1.25))playBead(b)
  }
 }
 for(const m of mail){
  if(m.leg!=='out'&&m.leg!=='back')continue;
  const u=clamp(((m.x-from.x)*dx+(m.y-from.y)*dy)/(l*l));
  const dist=hypot(from.x+dx*u-m.x,from.y+dy*u-m.y);
  const weight=clamp(1-dist/max(74,175*U));
  const force=min(10,280*U/l)*weight;
  m.vx+=(dx-dy*.48)*force;m.vy+=(dy+dx*.48)*force
 }
 for(let i=0;i<min(10,l/10);i++){
  const u=i/max(1,min(10,l/10));
  fleck(i%2?'spark':'soap',from.x+dx*u,from.y+dy*u,-dy/l*85,dx/l*85-25,rand(3,9),.77)
 }
 if(T-lastSwipe>.16){lastSwipe=T;audio.pop(to.x,clamp(floor(9-6*to.y/H),2,9),.23)}
}
function tap(id){
 audio.start();idle=T;
 if(quiet)rest(false);
 if(id in cast)send(id);
 else if(id==='postie')send(ids[post.seq++%ids.length]);
 else if(id==='parcel')unwrap();
 else if(id==='grass')pluck(blades[post.seq++%blades.length],1);
 else if(id==='guest')turnGuest();
 else if(id.startsWith('stamp'))select(+id.slice(-1))
}
function hit(x,y){
 const inside=(cx,cy,w,h=w)=>((x-cx)/w)**2+((y-cy)/h)**2<=1;
 for(let i=0;i<4;i++){
  const c=counter(i);
  if(abs(x-c.x)<c.size*.57&&abs(y-c.y)<max(23,c.size*.72))return 'stamp'+i
 }
 if(T-clam.born<6.4){
  const p=shellPoint();
  if(inside(p.x,p.y-21*p.s,44*p.s,55*p.s))return 'shell'
 }
 // Presents and visitors can pass right over an animal. Reserve the middle
 // of the animal for the child who immediately wants to send another letter.
 for(const a of Object.values(cast)){
  if(inside(a.x,a.y,max(15,a.rx*a.s*.46),max(13,a.ry*a.s*.41)))return a.id
 }
 const bead=findBead(x,y);
 if(bead)return {bead};
 if(!quiet&&(inside(visitor.x,visitor.y,max(26,U*43))||visitor.train.some(v=>inside(v.x,v.y,max(19,U*22)))))return 'guest';
 const treasure=trinket(x,y);
 if(treasure)return treasure;
 for(const a of Object.values(cast)){
  if(inside(a.x,a.y,max(25,a.rx*a.s),max(25,a.ry*a.s)))return a.id
 }
 const b=preview();
 if(!mail.length&&T-show.born>7&&inside(b.x,b.y,b.r*1.25))return 'postie';
 if(inside(W/2,base-K*.323,K*.49,K*.371))return 'postie';
 if(x<W*.153||x>W*.847){
  const blade=blades.find(b=>{const p=grassPoint(b);return abs(x-p.x)<max(12,W*.011)&&y>p.y-12});
  if(blade)return blade
 }
 if(onRay(x,y)||y<.193*H)return 'ray';
 if(y>H*.853)return 'shell';
 return null
}
function press(e){
 if(e.button>0)return;
 audio.start();idle=T;
 const x=pointer.x=e.clientX,y=pointer.y=e.clientY;
 fingers.set(e.pointerId,{x,y});canvas.setPointerCapture?.(e.pointerId);
 const m=mail.find(b=>(b.leg==='out'||b.leg==='back')&&hypot(b.x-x,b.y-y)<max(24,43*U));
 const h=hit(x,y);
 if(quiet)rest(false);
 // At either end of the journey a bubble can sit right on a nose or
 // stamp. Keep those taps available even as the letter departs.
 const direct=typeof h==='string'&&(h in cast||h.startsWith('stamp'));
 if(h?.bead)playBead(h.bead);
 else if(m&&!direct){
  m.vy=-540*U;m.vx=(m.x>x?1:-1)*275*U;
  burst(x,y,7);audio.pop(x,7);
 }else if(h==='ray')summonRay(x);
 else if(h==='shell')dig(x);
 else if(typeof h==='string')tap(h);
 else if(h?.hat)catchHat(h.hat);
 else if(h?.flower!=null)bloom(h.flower);
 else if(h)pluck(h,1);
 else{
  // Empty water makes its own bubbles. Both edges can summon a visitor.
  if((x<.1*W||x>.9*W)&&y<H*.74){
   visitor.dir=x<W/2?1:-1;visitor.born=T-1.6;visitor.taps=0
  }
  burst(x,y,8);audio.pop(x,clamp(floor(9-6*y/H),2,9));
 }
}
function move(e){
 const x=pointer.x=e.clientX,y=pointer.y=e.clientY;
 const last=fingers.get(e.pointerId);
 if(last){
  if(hypot(last.x-x,last.y-y)<2)return;
  idle=T;sweep(last,pointer);last.x=x;last.y=y
 }else canvas.style.cursor=hit(x,y)?'pointer':'default'
}
function release(e){
 const s=fingers.get(e.pointerId)?.stroke;
 if(s&&e.type==='pointerup'&&T-s.time<.31&&s.length>max(33,55*U)){
  s.curl=sign(s.turn||cos(s.a))||1;s.time=T;
  audio.pop(s.x,6,.45)
 }
 fingers.delete(e.pointerId)
}
canvas.addEventListener('pointerdown',press);
canvas.addEventListener('pointermove',move);
canvas.addEventListener('pointerup',release);
canvas.addEventListener('pointercancel',release);
canvas.addEventListener('lostpointercapture',release);
document.addEventListener('touchend',audio.start,{passive:true});
document.addEventListener('contextmenu',e=>e.preventDefault());
const targets={};
for(const id of [...ids,'postie','parcel','grass','stamp0','stamp1','stamp2','stamp3']){
 const b=targets[id]=document.createElement('button');
 b.type='button';b.addEventListener('click',()=>tap(id));$('friends').appendChild(b)
}
function names(){
 document.documentElement.lang=pl?'pl':'en';
 $('lang').textContent=pl?'EN':'PL';
 for(const [id,pair] of Object.entries(labels)){
  const el=targets[id]||$(id);
  el.setAttribute('aria-label',pair[+pl]);
  if(el.parentElement===$('keys'))el.title=pair[+pl]
 }
 for(let i=0;i<4;i++){
  const b=targets['stamp'+i];
  b.setAttribute('aria-pressed',String(i===post.pic));b.setAttribute('aria-label',pics[i][+pl])
 }
 $('sound').setAttribute('aria-pressed',String(muted));
 $('quiet').setAttribute('aria-pressed',String(quiet))
}
// Keyboard and screen reader access mirrors the painted controls. The canvas
// owns pointer input, including a sweep directly across one of these regions.
function touchTargets(){
 function put(id,x,y,w,h=w){
  const b=targets[id];b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px'
 }
 for(const a of Object.values(cast))put(a.id,a.x,a.y,1.8*a.rx*a.s,1.8*a.ry*a.s);
 put('postie',W*.5,base-.25*K,K*.36,K*.25);put('grass',.075*W,.9*H,.14*W,.19*H);
 put('parcel',W/2+.382*K,base-.11*K,.16*K);
 for(let i=0;i<4;i++){const c=counter(i);put('stamp'+i,c.x,c.y,c.size)}
}
for(const id of ['reset','sound','lang','quiet'])$(id).addEventListener('click',()=>{
 audio.start();idle=T;
 if(id==='reset')reset();
 if(id==='sound'){
  muted=!muted;audio.mute(muted);preference('mute',muted?'on':'off');
  if(!muted)audio.pluck(6,W*.75)
 }
 if(id==='lang'){
  pl=!pl;preference('lang',pl?'pl':'en');say(words,max(1.3,until-T))
 }
 if(id==='quiet'){rest(!quiet);audio.pluck(quiet?1:6,W*.64)}
 names()
});
function swim(dt){
 clock+=dt*(quiet?.25:reduced?.38:1);
 dusk+=((quiet?1:0)-dusk)*(1-exp(-dt*3.1));
 if(!quiet)T+=dt;
 position();
 if(!quiet){
  advanceMail(dt);tricks();
  for(let i=bits.length-1;i>=0;i--)if(T-bits[i].born>bits[i].life)bits.splice(i,1);
  if(T>until&&words!==home)say(home)
 }
}
function frame(ms){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 const elapsed=lastFrame<0?0:ms-lastFrame;
 const interval=quiet&&dusk>.99?100:mail.length||streams.length||bits.length||T-idle<5||T-show.born<7?32:64;
 if(lastFrame>=0&&elapsed<interval)return;
 lastFrame=ms;
 swim(min(.08,elapsed*.001));paint()
}
function fit(){fingers.clear();streams.length=bits.length=0;layout();touchTargets()}
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{lastFrame=-1;fingers.clear()});
fit();reset();requestAnimationFrame(frame);
