(function(){
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('table'),g=canvas.getContext('2d',{alpha:false});
const {sin,cos,PI,exp,abs,min,max,hypot,floor,round,random}=Math,TAU=PI*2;
const {bake,layout,shadow,ellipse,rounded,clamp}=Bakery;
const {Train}=PancakeRails, sound=Kitchen;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const [trays,art]=PancakeArt, images=[];
const names=[
 ['Teapot Tunnel','Tunel pod imbrykiem'],['Spoon Spring','Łyżkopulta'],['Toast Bridge','Most z tostów'],
 ['Jam Junction','Dżemowo'],['Pip’s nest','Gniazdo Pika'],['Butter Bend','Maślany zakręt']
];
const prizes=['cupTea','berry','toast','strawberry','egg','pat0'];
const foodSize=[.42,1.58,.65,1.24,.61,1.06];
const dyes=['#07afae','#6675da','#ec8832','#ee3934','#ffcb2b','#71b665'];
const specials=[
  ['Sunrise tea','Herbatka o świcie'],['Butter on toast','Chrupiący poranek'],
  ['Jammy sunshine','Słońce w słoiku'],['A strawberry picnic','Truskawkowy piknik'],
  ['Blueberry sunrise','Jagodowy świt'],['Blueberry toast','Jagodowa grzanka'],
  ['The berry nest','Owocowe gniazdko'],['A Very Berry Feast','Wielka owocowa uczta']
];
const palettes=['#f94a28','#ffca32','#1bb6b8','#ff8073','#fff3c8','#689f31'];
const script={
  intro:[['Pancake Express','Give the little train a tap.'],['Pancake Express','Dotknij ciuchci. Ruszamy!']],
  ride:[['All aboard!','Next stop, something delicious.'],['Wsiadamy!','Następny przystanek? Coś pysznego.']],
  rest:[['A little snooze','Even the wheels need a nap.'],['Drzemka','Kółka też czasem śpią.']],
  whistle:[['Milo, the driver','Peep peep! Mind those crumbs!'],['Milo, maszynista','Puf, puf! Uwaga na okruszki!']],
  fast:[['Milo, the driver','One more turn of the key!'],['Milo, maszynista','Jeszcze raz przekręcamy kluczyk!']],
  wagon:[['Wobble carriage','One more pancake? Surely it fits.'],['Wagon chybotek','Jeszcze jeden? Zmieści się!']],
  pip:[['Pip','I packed my own eggshell.'],['Pik','Skorupkę mam własną.']],
  sugar:[['The Sugar Twins','The shorter one is the older one.'],['Bliźniaki Cukierki','Ten mniejszy jest starszy.']],
  hitch:[['A stowaway!','There’s room under my hat.'],['Gapowicz!','Pod czapką jest miejsce.']],
  scarves:[['Mimi’s new hat','Is it my colour?'],['Nowa czapka Mimi','Do twarzy mi?']],
  chimes:[['A little round','One cup starts, the others follow.'],['Mały kanon','Kto zacznie, kto powtórzy?']],
  lady:[['Dot','A picnic under a pancake.'],['Kropka','Piknik pod naleśnikiem.']],
  butterBoat:[['Admiral Butter','My boat has a very runny middle.'],['Admirał Masło','Mój okręt ma płynny środek.']],
  saucer:[['Flying saucer','Fresh from the Milky Way.'],['Latający spodek','Prosto z Drogi Mlecznej.']],
  tickle:[['A ticklish engine','My chimney has the hiccups!'],['Łaskotki','Komin ma czkawkę!']],
  bun:[['Bun','My ears are listening for syrup.'],['Kic','Słyszę, jak kapie syrop.']],
  sis:[['Mimi','Save a little for my brother!'],['Mimi','Zostawcie coś dla brata!']],
  stack:[['The leaning tower','Sticky on every floor.'],['Krzywa wieża','Lepi się na każdym piętrze.']],
  bee:[['Bumble','A tiny pilot on a very big errand.'],['Bzyk','Mały pilot w wielkiej sprawie.']],
  napkin:[['Crumb trail','Tiny feet will follow your finger.'],['Okruszki','Małe stópki pobiegną za palcem.']],
  skating:[['Skating lesson','That’s my favourite squiggle!'],['Ślizgawka','To mój ulubiony zawijas!']],
  bell:[['Breakfast bell','Someone heard us!'],['Dzwonek na śniadanie','Ktoś nas usłyszał!']],
  cups:[['The cup choir','Ding, dink, clink!'],['Chór filiżanek','Dzyń, dzyń, brzdęk!']],
  fruit:[['Berry bounce','A little higher!'],['Hop, hop!','Jeszcze wyżej!']],
  pat:[['Butter','I’m just going for a little slide.'],['Masełko','Tylko się troszkę poślizgam.']],
  track:[['Clickety-clack','The rails can sing, too.'],['Stukot kół','Szyny też umieją śpiewać.']],
  fork:[['The fork','A piano with four keys.'],['Widelec','Pianino z czterema klawiszami.']],
  feast:[['Breakfast is served!','A little for everyone.'],['Śniadanie gotowe!','Dla każdego po kawałku.']]
};
const jokes=[
 [['Psssst. There’s a cloud in here!','Pssst! Tu mieszka chmurka!'],['One sugar, two, three…','Jedna kostka, druga, trzecia…'],['The lid has the hiccups.','Pokrywka ma czkawkę.']],
 [['Three, two, one… blueberry!','Trzy, dwa, jeden… jagoda!'],['Catch, Mimi!','Łap, Mimi!'],['A very round astronaut.','Bardzo okrągły kosmonauta.']],
 [['Pop goes the toast!','Tost wyskoczył!'],['A double somersault.','Podwójne salto!'],['Twins!','Bliźniaki!']],
 [['A strawberry escaped!','Truskawka uciekła!'],['Oops. Jam on the ears.','Ojej! Dżem na uszach.'],['One for the road.','Jedna na drogę.']],
 [['Morning, sleepy beak!','Dzień dobry, śpioszku!'],['A hat that fits just right.','Kapelusik jak ulał.'],['Look, no wings!','Patrzcie, bez skrzydeł!']],
 [['Whose little footprints?','Czyje to ślady?'],['Skating without skates.','Na łyżwy bez łyżew!'],['Slippery business.','Ale ślisko!']]
];
const save=(k,v)=>{try {localStorage.setItem('pancake:'+k,v);}catch(_){}};
const read=k=>{try{return localStorage.getItem('pancake:'+k);}catch(_){}};
let pl=(new URLSearchParams(location.search).get('lang')||read('lang')||navigator.language).toLowerCase().startsWith('pl')?1:0;
let L,train,floorArt,ratio,now=0,last=0,run=0,moving=false,started=false,boost=0,rest=0,frameTime=0;
let cart=[],banquet=[],party=-99,extras=0,lastBeat=-1,miles=0,lastSteam=-99,nextVisit=14,guest=null;
let count={},touched={},flags={},callouts=[],bits=[],tosses=[],snacks=[],visits=0,patRun=-99;
let headline=script.intro,until=0,pointers=new Map(),access={},hits=[],layers=[],locs=[],available=false;
let skate=null,prints=[],melody=[],echoes=0;
let meal=[],plates=[],parade=0;
let stowaway=false,bugsAway=false;
const t=id=>now-(touched[id]??-99);
const taps=id=>count[id]||0;
const bump=id=>{touched[id]=now; count[id]=taps(id)+1;};
const wob=(a,speed=17,fall=4)=>sin(a*speed)*exp(-a*fall);
const hop=(a,d=.7)=>sin(PI*clamp(a/d,0,1));
const ease=z=>{z=clamp(z,0,1);return z*z*(3-2*z);};
const pan=x=>(x/L.W-.5)*1.47;
const timer=(delay,act)=>{if(callouts.length<85)callouts.push({at:now+delay,act});};
const center=()=>({x:L.plate.x,y:L.plate.y-143*L.size});
function narrate(line,life=3.1){
  headline=typeof line==='string'?script[line]:line;
  until=now+life; write();
}
function write(){
  const [name,words]=headline[pl];
  $('name').textContent=name;$('words').textContent=words;
  $('story').className=headline===script.intro?'intro':'';
  if(!reduced){void $('story').offsetWidth;$('story').classList.add('pop');}
}
function labels(){
  document.documentElement.lang=pl?'pl':'en';
  $('lang').textContent=pl?'EN':'PL';
  $('ride').classList.toggle('active',!moving);
  $('mute').classList.toggle('active',sound.muted);
  for(const [id,n] of Object.entries({
      ride:moving?['Park the train','Zatrzymaj pociąg']:['Wind up the train','Nakręć pociąg'],
      again:['Start over','Od początku'],bell:['Call a visitor','Zawołaj gościa'],
      mute:sound.muted?['Turn sound on','Włącz dźwięk']:['Mute','Wycisz'],lang:['Polski','English']})){
    $(id).title=n[pl];$(id).setAttribute('aria-label',n[pl]);
  }
  $('mute').setAttribute('aria-pressed',String(sound.muted));
}
function fit(){
  const w=innerWidth,h=innerHeight,p=h>=w;
  const edge=h-$('bell').getBoundingClientRect().bottom;
  const foot=edge+$('bell').offsetHeight+(p?clamp(h*.092,63,107):8);
  L=layout(w,h,Math.min(h*.26,foot));
  if(!train)train=new Train(L.map);else train.resize(L.map);
  ratio=Math.min(2.5,devicePixelRatio||1,Math.sqrt(4000000/(w*h)));
  canvas.width=round(w*ratio);canvas.height=round(h*ratio);
  floorArt=bake(L,ratio);
  bits=[];pointers.clear();skate=null;prints=[];
  const {W,H,U,X,Y,plate,portrait}=L;
  snacks=(portrait?[
    ['coffee',105,189,1.18],['pinkCup',808,140,1.01],['tealCup',874,318,.84],
    ['berry',296,98,1.42],['strawberry',81,351,1.51],['egg',87,1267,1],
    ['berry',645,94,1.24],['strawberry',888,1146,1.37],['fork',387,1177,1.22],
    ['berry',55,1409,1.74],['strawberry',874,1431,1.42],['strawberry',558,344,1.27],['berry',609,361,1.12],['berry',307,590,1.33],['berry',549,1191,1.23],['strawberry',496,1148,1.35]
  ]:[
    ['coffee',158,155,1.53],['pinkCup',1259,124,1.06],['tealCup',1412,172,1.2],
    ['fork',317,127,1.19],['strawberry',58,270,1.29],['berry',258,190,1.17],
    ['strawberry',597,108,1.31],['berry',543,55,1],['berry',557,112,1.45],
    ['egg',1519,56,.87],['berry',1339,64,1.2],['strawberry',35,675,1.22],
    ['berry',103,720,1.07],['berry',1494,702,1.17],['strawberry',1558,641,1.39],
    ['berry',303,551,1],['strawberry',1003,370,1.15],['berry',1091,388,1.08],
    ['berry',502,644,1.14],['berry',549,675,.99],['strawberry',1107,72,1.03]
  ]).map(([name,x,y,size],i)=>({name,x:X(x),y:Y(y),size,id:'side'+i}));
  if(guest)guest=null;
  if(available)draw();
}
function sprite(name,x,y,k=1,angle=0,flip=1){
  if(name==='cupTea'){cup(x,y,k,2,angle);return;}
  if(name==='cube'){cube(x,y,k,angle);return;}
  if(name==='dot'){ladybird(x,y,k,angle);return;}
  const [page,sx,sy,w,h,s,ax,ay]=art[name];
  g.save();g.translate(x,y);
  if(angle)g.rotate(angle);
  g.scale(k*flip,k);g.drawImage(images[page],sx,sy,w,h,-ax*s,-ay*s,w*s,h*s);
  g.restore();
}
function layer(depth,fn){layers.push({depth,fn});}
function hit(id,x,y,rx,ry,fn,label,priority=1) {
  hits.push({id,x,y,rx,ry,fn,label,priority});
}
function disk(x,y,w,h,fill){ellipse(g,x,y,w,h,fill);}
function line(x,y,a,b,w,c){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
}
function grad(x,y,r,colors){
  const c=g.createRadialGradient(x-.32*r,y-.5*r,r*.04,x,y,r);
  colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
}
function glint(x,y,r,c='#fff6ab'){
  g.save();g.translate(x,y);g.fillStyle=c;g.beginPath();
  g.moveTo(0,-r);g.quadraticCurveTo(r*.1,-r*.09,r*.8,0);
  g.quadraticCurveTo(r*.1,r*.09,0,r);g.quadraticCurveTo(-r*.1,r*.09,-r*.8,0);
  g.quadraticCurveTo(-r*.1,-r*.09,0,-r);g.fill();g.restore();
}
function heart(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);g.fillStyle='#ff594c';g.strokeStyle='#fff6dd';g.lineWidth=.14;
  g.beginPath();g.moveTo(0,.84);g.bezierCurveTo(-1.85,-.54,-.58,-1.37,0,-.55);
  g.bezierCurveTo(.58,-1.37,1.85,-.54,0,.84);g.stroke();g.fill();g.restore();
}
function cup(x,y,k,i,a=0){
  g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
  const c=['#cb2614','#f1675d','#089798'][i],d=['#92160d','#b53138','#065d75'][i];
  disk(0,0,81,47,'#9b7952');disk(0,-5,82,47,grad(0,-2,89,['#cfae82','#ffedc5','#fff5d8']));
  disk(0,-6,76,43,c);disk(0,-6,73,41,'#fff0d6');
  for(let n=0;n<22;n++)disk(67*cos(n*TAU/22),-7+36*sin(n*TAU/22),2.2,1.4,c);
  shadow(g,2,-3,58,27,.56);disk(0,-8,32,14,d);disk(0,-11,32,14,c);
  g.strokeStyle=d;g.lineWidth=12;g.beginPath();g.ellipse(59,-46,19,14,-.3,0,TAU);g.stroke();
  g.strokeStyle=c;g.lineWidth=9;g.beginPath();g.ellipse(59,-48,19,14,-.3,0,TAU);g.stroke();
  const enamel=g.createLinearGradient(-53,0,52,-10);['#ffb96f',c,c,d].forEach((e,j)=>enamel.addColorStop([0,.27,.54,1][j],e));
  g.fillStyle=enamel;g.beginPath();g.moveTo(-54,-61);g.bezierCurveTo(-56,15,53,13,54,-61);g.fill();
  for(let j=-2;j<=2;j++)disk(j*17,-20-1.6*j*j,3.8,4.2,'#fff5df');
  disk(0,-60,54,32,'#fffde4');disk(0,-60,49,28,'#d7ad91');
  disk(0,-57,46,24,i===1?'#fff5d7':i===2?'#ba530c':'#663118');
  if(i===2){disk(6,-56,21,12,'#ffb630');disk(6,-56,17,9,'#ffe493');}
  else if(i===0){
    g.save();g.translate(0,-57);g.scale(1,.57);
    for(let n=0;n<3;n++){
      g.fillStyle=n===1?'#c98651':'#ffedcd';g.beginPath();g.moveTo(0,28);
      g.bezierCurveTo(-70,-18,-9,-41,0,-14);g.bezierCurveTo(9,-41,70,-18,0,28);
      g.fill();g.scale(.73,.73);
    }g.restore();
  } else{for(let j=0;j<4;j++)disk(-17+11*j,-50-j*4,4,2.4,'#edc3ab');}
  g.restore();
}
// A pair of sugar lumps with different feet. They turn when they're startled.
function cube(x,y,k,angle=0,baby=false){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
  const accent=baby?'#dc3f20':'#15658b';
  for(const d of [-1,1]){
    disk(10*d,-2,8,5.7,accent);
    g.save();g.translate(19*d,-23);
    g.rotate(d*.68+sin(now*8)*.21);
    disk(0,0,4.7,10,'#e1ac6d');g.restore();
  }
  rounded(g,-20,-39,40,36,9,'#b67339');
  rounded(g,-20,-41,40,35,7,grad(0,-29,26,['#fffdf4','#fff4d9','#e9b880']));
  rounded(g,-19,-44,38,16,6,'#fffef1');
  for(let i=0;i<19;i++)disk(-15+i*19%31,-32-i*5%11,.7,.56,'#e1cea0');
  const blink=(now+(baby?2.16:.052))%3.8<.19;
  for(const d of [-1,1]){
    disk(d*8,-21,2.38,blink?.57:3.26,'#321a10');
    disk(d*13,-16,3,1.8,'#f89579');
  }
  disk(0,-15,2.01,2.37,accent);g.restore();
}
function ladybird(x,y,k,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
  for(const d of [-1,1]){
    for(let i=-1;i<=1;i++)disk(17*d,i*11,7,3.8,'#34222c');
    line(7*d,-16,16*d,-32,2.1,'#291922');disk(d*16,-31,3,3,'#2c1a21');
  }
  disk(0,-14,16,17,'#372333');disk(0,3,21,21,'#2d1f24');
  for(const d of [-1,1]){
    disk(d*6,-23,5,4.8,'#ffffe9');disk(d*6,-24,2.7,3,'#342027');
    g.save();g.translate(d*9,2);g.rotate(-.27*d);
    disk(0,0,10.6,20,grad(0,0,18,['#ff8650','#ee260d','#a12114']));
    for(const i of [-1,0,1])disk(2*(i?1:-1)*d,i*10,3.29,3.8,'#341d21');
    disk(-3,-13,2.77,2.43,'#fff1c2');g.restore();
  }
  g.restore();
}
function fork(x,y,s,a){
  g.save();g.translate(x,y);g.rotate(.26+a);g.scale(s,s);
  const steel=g.createLinearGradient(-17,0,18,0);
  ['#927e6c','#fffcec','#92b1bb','#f9f9ee','#817164'].forEach((c,i)=>steel.addColorStop(i/4,c));
  g.shadowColor='#4f200869';g.shadowOffsetX=4;g.shadowOffsetY=6;g.shadowBlur=6;
  rounded(g,-6,-37,12,120,6,steel);rounded(g,-12,4,24,84,11,'#ea4721');
  rounded(g,-9,9,4,65,2,'#ffc079');disk(2,70,4,4,'#fff4bf');
  rounded(g,-19,-41,38,23,11,steel);g.shadowColor='transparent';
  for(let j=-15;j<=16;j+=10)rounded(g,j-3,-82,6,53,3,steel);
  g.restore();
}

function burst(x,y,n=9,kind='spark',scale=1){
  for(let i=0;i<(reduced?Math.min(n,4):n);i++){
    const a=TAU*(i+random())/n,v=scale*(40+random()*150);
    bits.push({x,y,vx:cos(a)*v,vy:sin(a)*v*.72-96*scale,kind,sz:(6+random()*9)*scale,
      color:palettes[floor(random()*palettes.length)],time:now,d:.53+random()*.59});
  }
}
function steam(x,y,vx=0){
  if(reduced)return;
  bits.push({x,y,vx:vx+random()*32-16,vy:-48-random()*36,sz:12+random()*14,time:now,d:1.04+random()*.34,kind:'steam'});
}
function particles(){
  bits=bits.filter(o=>now-o.time<o.d).slice(-180);
  for(const o of bits){
    const t=now-o.time,f=t/o.d;
    let x=o.x+t*o.vx,y=o.y+t*o.vy,r=o.sz;
    g.globalAlpha=clamp(2-2*f,0,1);
    if(o.kind==='steam'){
      g.globalAlpha=(1-f)*.61;r*=.32+f*1.52;
      disk(x,y,r,r*.86,'#fffdf2');disk(x+r*.76,y+r*.11,r*.57,r*.59,'#fffef6');disk(x-r*.5,y+r*.24,r*.74,r*.69,'#fffaec');
    }else if(o.kind==='heart')heart(x,y,r);
    else if(o.kind==='paper'){
      y+=165*t*t;g.save();g.translate(x,y);g.rotate(t*7+x*.02);g.scale(sin(x+t*6),1);rounded(g,-r*.39,-r*.61,r*.74,r*1.22,2,o.color);g.restore();
    }else if(o.kind==='trail'){
      glint(x,y,r*(1-f),o.color);
    }else{
      y+=114*t*t;
      if(o.kind==='crumb'){disk(x,y,r*.54,r*.4,'#bc6724');disk(x-1,y-2,r*.46,r*.3,'#ffcf6a');}
      else glint(x,y,r*(1-f*.63));
    }
  }
  g.globalAlpha=1;
}
function toss(name,from,to,k,d=.84,height=162,turn=1,land=null) {
  if(tosses.length<30)tosses.push({name,from:{...from},to,k,d,height,turn,land,time:now});
}
function airborne(){
  const old=tosses;tosses=[];
  for(const o of old){
    const f=clamp((now-o.time)/o.d,0,1),dest=o.to(),src=o.from;
    const x=src.x+(dest.x-src.x)*f;
    const room=max(12,min(src.y,dest.y)-76);
    const y=src.y+(dest.y-src.y)*f-aHop(f)*min(o.height,room);
    if(f<1){sprite(o.name,x,y,o.k*(1+.18*sin(f*PI)),TAU*o.turn*f);tosses.push(o);}
    else if(o.land)o.land(dest);
  }
  function aHop(f){return 4*f*(1-f);}
}
function start(){moving=true;started=true;labels();}
function park(){
  moving=false;boost=0;started=true;sound.clear();labels();
  narrate('rest',8);
}
function reset(){
  train=new Train(L.map);
  sound.clear(); run=miles=extras=visits=now=boost=rest=0;
  started=moving=false;lastSteam=party=patRun=-99;lastBeat=-1;
  callouts=[];tosses=[];bits=[];count={};flags={};touched={};guest=null;nextVisit=14;
  cart=[];banquet=[];meal=[];plates=[];parade=0;skate=null;prints=[];melody=[];echoes=0;
  stowaway=bugsAway=false;
  pointers.clear();narrate('intro',99);labels();draw();
}
function pickSwitch(i,val){
  const n=i*2+val;train.switches[i]=val;
  bump('sw'+i);
  const a=L.switches[i],p=pan(a.x);
  sound.tone('wood',val?6:4,.22,p,0,.26,-3);sound.tone('cup',8+i,.088,p,.09,.46);
  burst(a.x,a.y-23,9);
  narrate([[names[n][0],'Click! This way.'],[names[n][1],'Pstryk! Tędy.']]);
}
function swing(i,auto=false){
  const key='s'+i,stop=L.stops[i],p=pan(stop.x);
  if(!auto && train.switches[i>>1]!==i%2)pickSwitch(i>>1,i%2);
  const turn=auto?0:(flags[key]||0)%3;
  if(!auto)flags[key]=turn+1;
  flags['joke'+i]=turn;
  bump(key);sound.station(i,p,turn);
  const a={x:stop.x-(i===3?(L.portrait?113:164)*L.size:0),y:stop.y-53};
  burst(a.x,a.y,7,'spark',.91);
  if(i===0) {
    for(let n=0;n<6;n++)timer(.086*n,()=>{
      const pt=L.stops[0];steam(pt.x,pt.y-117,(n%2?1:-1)*57);
    });
    if(turn===1)for(let n=0;n<3;n++)timer(.15*n,()=>toss('cube',a,()=>snacks[n],1.03,1.07,172,1,()=>clink(n,true)));
    if(turn===2)timer(.41,()=>{sound.whistle(.5,7);bump('s0');});
  }else if(i===1||i===3){
    const to=turn===1?()=>friend(i===1?-1:1):turn===2?()=>locs[2]:center;
    if(!auto){
      toss(prizes[i],{x:a.x+(i===1?62:0),y:a.y},to,foodSize[i],.93,207,turn+1,v=>{
        sound.tone('cup',10-i,.14,pan(v.x));burst(v.x,v.y-14,6,'heart');
        if(turn===1){const id=i===1?'sis':'bun';bump(id);flags[id]=i;}
        else if(turn===2)bump('pip');
        else {bump('stack');sprinkle(i);}
      });
    }
  }else if(i===2&&turn===2){
    timer(.21,()=>sound.station(2,p,0));
    toss('toast',a,()=>L.stops[4],.74,1.08,131,1,d=>{bump('s4');sound.station(4,pan(d.x),1);});
  }else if(i===4){
    if(turn===2)toss('egg',a,center,.68,.96,153,2,d=>{bump('stack');sprinkle(4);sound.tone('wood',5,.13);});
  }else if(i===5)patRun=now;
  if(!auto){
    const lines=jokes[i][turn];narrate(names[i].map((n,j)=>[n,lines[j]]));
  }
}
function sprinkle(food) {
  banquet.push(food);
  if(banquet.length>6)banquet.shift();
}
function seat(n){
  if(n===2){
    const o=locs[2];
    return {x:o.x+46,y:o.y-22};
  }
  const d=n===0?-1:1,friendPos=friend(d);
  return {x:friendPos.x+18*d,y:friendPos.y+46};
}
function serve(n){
  const id=['sis','bun','pip'][n],v=meal[n];
  if(v==null)return;
  toss('little',center(),()=>seat(n),.412,.79,178,n===0?-1:1,d=>{
    bump(id);bump('plate'+n);plates[n]=v;
    burst(d.x,d.y-43,6,'heart');
    sound.tone('cup',9+n,.105,pan(d.x),0,.87);
  });
}
function chorus(){
  const rhythm=[5,7,9,10,8,7,6,5];
  // The pickup order chooses both the instruments and the short answering
  // phrases. Visible cups ring on the offbeats.
  for(let n=0;n<16;n++)timer(.5+n*.283,()=>{
    const v=meal[n%3],p=pan(L.stops[v].x);
    const voice=['flute','cup','pluck','felt','flute','wood'][v];
    const pitch=n===15?10:rhythm[n%8]+(v%2===1?2:0);
    if(moving){
      sound.tone(voice,pitch,.095,p,0,.51);
      if(!(n%4))sound.tone('felt',n===12?3:0,.14,0,0,.88);
      if(n%4===2)clink((n>>2)%3,true);
    }
    if(n%2===0)bump('s'+v);
    if(n===2||n===4||n===6)serve(n/2-1);
    if(n>=8&&n<14&&n%2===1){
      const j=(n-9)/2;
      const dest=seat(j);
      burst(dest.x,dest.y-77,9,'paper',1.24);
      bump(['sis','bun','pip'][j]);
    }
    if(n===15){
      for(const d of [-1,1]) {
        const f=friend(d);
        burst(f.x,f.y-99,13,'heart',1.04);
      }
    }
  });
}
function collect(i){
  if(i===-1){
    rest=6.5;party=now;
    const full=cart.length===3?cart.slice():train.taken.map((s,k)=>s+2*k);
    meal=full;plates=[];parade++;
    banquet=[];extras=0;
    const menu=specials[(full[0]%2)*4+(full[1]%2)*2+full[2]%2];
    sound.whistle(0,7);
    narrate([[menu[0],'Breakfast for everyone!'],[menu[1],'Do stołu, kochani!']],5.8);
    full.forEach((v,j)=>timer(.18+j*.31,()=>{
      const o=locs[1]||L.plate;
      cart.shift();
      toss(prizes[v],{x:o.x,y:o.y-83},center,foodSize[v],.7,148,(j%2?1:-1),d=>{
        sprinkle(v);bump('stack');sound.tone('cup',[7,9,10][j],.13,0,0,.88);
        burst(d.x,d.y-21,14,'paper',1.4);
      });
    }));
    timer(1.6,()=>{
      for(let j=0;j<3;j++)timer(.24*j,()=>{
        const x=L.W*(.23+.27*j);burst(x,L.U*.49,30,'paper',1.92);
        sound.tone('pluck',7+2*j,.16,pan(x));sound.air(.08,pan(x));
      });
      visit(true,(full[0]+full[1]+full[2])%3);
    });
    chorus();
    return;
  }
  swing(i,true);
  narrate([[names[i][0],['A cup to go!','A blueberry on board!','Toasty little passenger.','Strawberry, all aboard!','One egg, sunny side up.','Butter in the dining car!'][i]],
    [names[i][1],['Herbatka na drogę!','Jagoda na pokładzie!','Chrupiący pasażer.','Truskawko, wsiadaj!','Jajko z własnym słońcem.','Masło w wagonie!'][i]]],2.65);
  const a=L.stops[i];
  toss(prizes[i],{x:a.x+(i===1?68:i===3?(L.portrait?-113:-164)*L.size:0),y:a.y-62},()=>({x:locs[1].x,y:locs[1].y-76-cart.length*21}),foodSize[i],.68,151,1,d=>{
    cart.push(i);bump('load');burst(d.x,d.y,7);sound.tone('pluck',8+cart.length,.15,pan(d.x));
  });
}
function clink(i,auto=false){
  const o=snacks[i];if(!o)return;
  bump(o.id);const c=taps(o.id);
  if(i<=2) {
    sound.tone('cup',6+i+(c-1)%3,.19,pan(o.x),0,1.53);
    burst(o.x,o.y-70*o.size,6,'spark');
    if(!auto){
      const clicked='mug'+i;
      bump(clicked);
      if(taps(clicked)%3===2){
        const x=o.x,y=o.y-44;
        const neighbour=(i+1)%3;
        toss('cube',{x,y},()=>snacks[neighbour],1.18,.92,119,1,d=>{
          burst(d.x,d.y-45,6,'spark');clink(neighbour,true);
        });
        narrate('sugar');
      }else if(taps(clicked)%3===0){
        for(let j=1;j<=5;j++)timer(.188*j,()=>clink((i+j)%3,true));
        narrate('chimes');
      }else narrate('cups');
    }
  } else if(o.name==='fork'){
    for(let j=0;j<4;j++)sound.tone('cup',8+j,.105,pan(o.x),j*.072,.819);
    burst(o.x,o.y-36,4);narrate('fork');
  }else{
    sound.tone('pluck',6+(i+c)%6,.147,pan(o.x),0,.41,5);
    if(c%2===0)toss(o.name,o,center,o.size,.87,99,2,d=>{
      sprinkle(o.name==='egg'?4:o.name==='berry'?1:3);sound.tone('wood',6,.15);burst(d.x,d.y,5);
    });
    else burst(o.x,o.y,6);
    narrate('fruit');
  }
}
function visit(auto=false,kind){
  const n=kind??visits%5;visits++;
  guest={birth:now,kind:n,flipped:n%2===1,cycle:0,stay:n===4?14:12};
  if(!auto){sound.tone('cup',10,.171,0,0,1.8);sound.tone('cup',8,.147,0,.15,1.1);narrate('bell');}
  nextVisit=run+24;
}
function nextFrame(dt) {
  now+=dt;
  const old=callouts;callouts=[];
  for(const action of old){if(action.at<=now)action.act();else callouts.push(action);}
  if(started&&now>until&&headline!==script.ride&&headline!==script.rest)narrate(moving?'ride':'rest',30);
  if(!moving)return;
  run+=dt;
  if(run>nextVisit&&!guest)visit(true);
  if(rest>0){
    rest-=dt;
    if(rest<=0){cart=[];narrate('ride');}
    return;
  }
  boost=max(0,boost-dt);
  const step=dt*(reduced?181:243)*(1+.69*min(1,boost))*(L.portrait?1.12:1)*min(1.24,Math.sqrt(L.sx*L.sy));
  train.advance(step,collect);miles+=step;
  const beat=floor(miles/61);
  if(beat!==lastBeat){
    lastBeat=beat;
    sound.wheel(beat,cart,pan(train.locate().x));
    if(echoes&&melody.length&&beat%2) {
      const j=(beat>>1)%melody.length;
      sound.tone('pluck',melody[j],.069,pan(locs[1].x),0,.53);
      if(!locs[1].hidden)burst(locs[1].x,locs[1].y-91,3,'spark',.69);
      if(j===melody.length-1)echoes--;
    }
  }
}

function routes(){
  for(let i=0;i<3;i++){
    const v=train.switches[i],rail=L.map[i*2+1][v],a=t('sw'+i);
    // Warm brass pegs mark a route even with sound turned off.
    const n=round(rail.length/51);
    for(let j=1;j<n;j++){
      const d=(j+.2)*rail.length/n,p=rail.at(d),beam=(now*1.12-j*.094)%1;
      const active=a<1.6&&d/rail.length<a;
      const r=active?8:4.7+1.6*max(0,sin(beam*TAU));
      disk(p.x,p.y-4,r+1.6,r*.78,'#965826');
      disk(p.x,p.y-5,r,r*.79,'#ffb315');
      disk(p.x-1.6,p.y-6,r*.67,r*.6,'#fff6a6');
      if(active)glint(p.x,p.y-7,14);
    }
    const sw=L.switches[i],x=sw.x,y=sw.y,lid='sw'+i;
    const angles=L.portrait?[[ -.8,-2.31],[-2.08,-2.98],[2.25,.78]]:[[-.18,-1.23],[-2.81,2.4],[2.95,1.87]];
    const direction=angles[i][v];
    const hitY=y-26;
    hit(lid,x,hitY,66,61,()=>pickSwitch(i,1-train.switches[i]),(pl?'Zwrotnica, ':'Switch, ')+names[i*2+v][pl],7);
    layer(y+3,()=>{
      const rock=wob(a,20,5),h=1+rock*.13+(reduced?0:.026*sin(now*3+i*2));
      shadow(g,x+10,y+6,64,36);
      disk(x,y+3,49,31,'#632e21');disk(x,y-3,49,31,'#c57b32');
      disk(x,y-7,47,30,grad(x,y-8,43,['#ffe990','#ffcf59','#b46124']));
      disk(x,y-9,38,25,'#4e392e');
      g.save();g.translate(x,y-27+rock*9);g.scale(h,h);
      const paint=[['#ffb377','#fd4a20','#e12712','#9b190e'],['#affbfd','#16bdb7','#018b95','#034f6c'],['#ffef7f','#ffbe1c','#f38c16','#bf460d']][i];
      disk(0,6,40,36,paint[3]);disk(0,-1,40,37,grad(-1,0,40,paint));
      g.strokeStyle='#ffefa68c';g.lineWidth=2;g.beginPath();g.ellipse(0,0,37,34,0,3.54,5.86);g.stroke();
      g.rotate(direction+rock*.69);g.fillStyle='#fffae1';g.strokeStyle='#fffae1';g.lineJoin='round';g.lineWidth=4;
      g.beginPath();g.moveTo(-20,-5);g.lineTo(3,-5);g.lineTo(3,-16);g.lineTo(21,0);g.lineTo(3,16);g.lineTo(3,5);g.lineTo(-20,5);g.closePath();g.stroke();g.fill();g.restore();
    });
  }
}
function station(i){
  const pt=L.stops[i],k='s'+i,x=pt.x,y=pt.y,a=t(k),v=flags['joke'+i]||0;
  let bounce=hop(a),w=wob(a),p=L.portrait;
  const s=i===0?min(.969,L.size):L.size;
  const h=[90,33,13,48,72,48][i],r=[111,94,105,73,71,82][i];
  const approach=min(...locs.map(o=>o.stop===i?hypot(o.x-x,(o.ground-y)*1.47):1000));
  const pass=ease((225-approach)/137);
  const moveX=i===0?(p?-5:-9):i===1&&p?-17:i===3?(p?-113:-164)*s:
    i===4?pass*(p?97:105):i===5?pass*(p?-97:-123):0;
  const moveY=i===2?46*s:i===3?8:i===4?-4:0;
  const X=x+moveX,Y=y+moveY;
  hit(k,X,Y-h*s,r*s,(i===1?65:i===3?64:86)*s,()=>swing(i),names[i][pl],3);
  layer(y+(i===0?57:i===2||i===3?-18:0),()=>{
    g.save();g.translate(X,Y);g.scale(s,s);
    if(i===0){
      shadow(g,7,5,128,63);shadow(g,32,1,132,88,.31);
      g.rotate(w*.043);
      disk(0,5,44,31,'#46252160');
      if(pass>0){
        const rays=g.createRadialGradient(0,18,0,0,18,85);
        rays.addColorStop(0,'#ffb826da');rays.addColorStop(1,'#ffee9500');
        g.globalAlpha=pass;disk(0,18,78,66,rays);g.globalAlpha=1;
      }
      sprite('pot',0,0);
      sprite('lid',0,-110-40*bounce-13*abs(w)-11*pass,1,w*.32+pass*.12*sin(now*13));
      if(!reduced&&floor(now*1.6)!==flags.potSteam){
        flags.potSteam=floor(now*1.6);steam(X+137*s,Y-132*s,25);
      }
    }else if(i===1){
      shadow(g,8,2,98,27,.56);
      sprite('rocker',0,-4,1.08);const alpha=.118+.032*sin(now*2)+wob(a,15,2.8)*.72-.26*pass;
      sprite('spoon',0,-43,1,alpha);
      if(a>.89)sprite('berry',74*cos(alpha),-35+73*sin(alpha),1.85,-.16);
    }else if(i===2){
      shadow(g,9,0,124,39);
      sprite('toaster',0,-1,1.03,w*.058);
      // The short bridge on top of the toaster lifts the whole train.
      for(const row of [-1,1]){
        line(-88,-68+row*14,88,-68+row*14,7,'#653421');
        line(-88,-70+row*14,88,-70+row*14,4,'#f9d783');
      }
      const up=hop(a,.86)*clamp((Y/s-138)/91,.15,1);
      g.save();g.beginPath();g.rect(-190,-340,380,279);g.clip();
      sprite('toast',0,-52+64*pass-91*up,.83,(v===1?2:1)*TAU*clamp(a/.86,0,1)+sin(now*1.9)*.052);
      g.restore();
    }else if(i===3){
      shadow(g,7,-2,75,43);
      sprite('jam',0,-3-18*bounce-12*pass,.88,.082*w);
      sprite('strawberry',-36,-77-28*bounce-12*pass,.8,-.52+w*.31);
    }else if(i===4){
      shadow(g,8,1,69,32);
      sprite('cup',0,0,1.08,w*.12);
      const jump=hop(a,.94);
      const h=-59-jump*66+(reduced?0:3*sin(now*2.7));
      sprite('pip'+(a<.83?1:0),1,h,.99,w*.27+(v===2?TAU*clamp(a/.94,0,1):0));
      sprite('shell',-5,h-97-hop(a,.55)*47,.595,.24+w*.6);
    }else{
      shadow(g,8,5,104,42);
      sprite('dish',0,-5,1.07,.043*w);
    }
    g.restore();
  });
}
// A trail is a tiny musical score. Butter pursues the finger with a short
// elastic delay. A long stroke leaves a tune on the train's next two bars.
function follow(p,x,y){
  if(reduced)return;
  if(!p.route){
    const home=L.stops[5];
    skate=p.route={x:skate?.x??home.x,y:skate?.y??home.y-48,marks:[],
      tail:now,step:0,walked:0,sounded:-1,returning:false};
    p.notes=[];
    patRun=-99;
  }
  if(skate!==p.route)return;
  const marks=skate.marks;
  if(marks.length>42)marks.shift();
  marks.push({x,y});
  skate.tail=now;
  if(skate.returning)skate.returning=false;
}
function skater(home,dt){
  if(!skate)return null;
  const b=skate;
  let target=b.marks[0],distance=0;
  if(!target&&now>b.tail+.42)b.returning=true;
  if(b.returning)target=home;
  if(target){
    const dx=target.x-b.x,dy=target.y-b.y;
    distance=hypot(dx,dy);
    const step=min(distance,dt*(b.returning?800:610+min(1300,distance*2+b.marks.length*36)));
    if(distance>0){
      b.x+=dx*step/distance;b.y+=dy*step/distance;
      b.walked+=step;
    }
    if(b.walked>29&&!b.returning){
      const sign=b.step++%2?-1:1,ang=Math.atan2(dy,dx);
      prints.push({x:b.x-12*sign*sin(ang),y:b.y+10*sign*cos(ang),ang,time:now});
      b.walked=0;
      if(now-b.sounded>.14){
        b.sounded=now;
        sound.tone('wood',b.step%2?7:5,.063,pan(b.x),0,.217,4);
      }
    }
    if(distance<step+1){
      if(b.returning){skate=null;bump('s5');burst(home.x,home.y,6,'crumb');return null;}
      b.marks.shift();
    }
  }
  return {x:b.x,y:b.y,air:b.returning?min(1,distance/105)*44:0};
}
function butter(){
  const o=L.stops[5],a=now-patRun,walk=clamp(a/3.15,0,1);
  const distance=min(...locs.map(v=>v.stop===5?hypot(v.x-o.x,(v.ground-o.y)*1.47):1000));
  const offset=ease((225-distance)/137)*(L.portrait?-97:-123);
  function where(f){
    const u=TAU*f,step=sin(PI*f);
    return {x:o.x+offset*(1-step)+104*sin(u),y:o.y+step*(118+29*cos(u))-44*(1-step)};
  }
  for(let j=1;j<=16;j++){
    const diff=a-j*3.15/17;
    if(diff<0||diff>3.7)continue;
    const pt=where(j/17);
    g.globalAlpha=clamp(2-diff*.55,0,.96);
    disk(pt.x+(j%2?7:-7),pt.y,9,5,'#c67b19');disk(pt.x+(j%2?7:-7),pt.y-2,8,5,'#ffec61');
    g.globalAlpha=1;
  }
  prints=prints.filter(pt=>now-pt.time<3.51).slice(-90);
  for(const stamp of prints){
    g.save();g.translate(stamp.x,stamp.y);g.rotate(stamp.ang);
    g.globalAlpha=clamp(3.51-(now-stamp.time),0,.89);
    disk(-1,1,11,6,'#b17a22');disk(-1,-1,10,6,'#ffec61');
    for(let i=-1;i<=1;i++)disk(13-abs(i)*1.5,i*5,2.4,2.4,'#ffef84');
    g.restore();
  }
  const drawn=skater(where(1),frameTime);
  const pos=drawn||where(walk),w=drawn||walk<1,fx=w?abs(sin(now*13)):0;
  layer(drawn?L.H+5:pos.y+49,()=>{
    if(w)shadow(g,pos.x,pos.y,45,19,.49);
    sprite('pat'+(w?floor(now*7)%2:0),pos.x,pos.y-22*fx-3*cos(now*3)-(pos.air||0),1.51,(w?.23:.063)*sin(now*(w?15:2.4)));
  });
  if(!drawn)hit('pat',pos.x,pos.y-21,55,50,()=>{
    swing(5);narrate('pat');
    if(taps('s5')%2===0)toss('pat1',pos,center,1.36,1.15,223,1,()=>{sprinkle(5);bump('stack');sound.tone('pluck',7);});
  },script.pat[pl][0],5);
  else hit('pat',pos.x,pos.y-21,42,38,()=>{
    burst(pos.x,pos.y-24,8,'heart');
    sound.tone('pluck',9,.113,pan(pos.x),0,.38,5);
  },script.pat[pl][0],1);
}
function friend(side){
  const {plate:p,size:s,portrait}=L;
  return {x:p.x+side*(portrait?173:218)*s,y:p.y+(portrait?12:7)*s};
}
function family(){
  const {plate:p,size:s}=L,x=p.x,y=p.y,beat=now-party,partyHop=beat<5.8?abs(sin(beat*PI*2.14)):0;
  const a=t('stack');
  hit('stack',x,y-55*s,202*s,159*s,()=>{
    bump('stack');sound.tone('felt',5,.22,0,0,.58,5);burst(x,y-111,9,'crumb');
    if(beat<5.4&&meal.length){
      for(let j=0;j<3;j++)timer(.14*j,()=>serve(j));
      narrate('feast');return;
    }
    const which=[1,3,5,0,2,4][(taps('stack')-1)%6];
    toss(prizes[which],{x,y:y-122*s},center,foodSize[which],.84,156,1,pt=>{
      sprinkle(which);burst(pt.x,pt.y,9);sound.tone('cup',9,.129);bump('land');
    });
    narrate('stack');
  },script.stack[pl][0],2);
  layer(y-10,()=>{
    shadow(g,x+11,y+10,229*s,130*s,.67);shadow(g,x+38,y+24,227*s,154*s,.33);
    const fade=wob(a,14,4)*.068,j=hop(a,.59)*23;
    sprite('feast',x,y-j,s,fade);
    const top=y-142*s-j;
    // A small flag of fruit becomes a heap of toppings by the end of the lap.
    const fixed=[[-51,-3,'berry',1.18],[-18,-9,'strawberry',1.44],[27,1,'berry',1.21],[51,6,'berry',.95]];
    for(const [dx,dy,fruit,size] of fixed){
      shadow(g,x+dx*s+8,top+dy*s+1,31*s,16*s,.62);
      sprite(fruit,x+dx*s,top+dy*s,size*s,fruit==='strawberry'?.37:0);
    }
    banquet.forEach((v,n)=>{
      const pos=[[2,24],[-53,23],[57,26],[-31,-8],[40,-7],[7,-23]][n];
      sprite(prizes[v],x+pos[0]*s,top+pos[1]*s,s*foodSize[v]*(1+.17*wob(t('land'))),sin(n*4+now)*.17);
    });
  });
  for(const d of [-1,1]){
    const id=d===-1?'sis':'bun',f=friend(d),time=t(id);
    hit(id,f.x,f.y-49*s,60*s,76*s,()=>{
      bump(id);narrate(id);burst(f.x,f.y-91,7,'heart',.87);
      const k=taps(id);
      sound.tone('flute',d<0?8:10,.109,pan(f.x),0,.41,k%2?4:-4);
      timer(.115,()=>sound.tone('flute',9,.082,pan(f.x),0,.33,-2));
      if(k%3===0){
        const pair=d<0?[3,1]:[1,3];
        narrate('scarves');
        for(let n=0;n<2;n++)timer(n*.22,()=>{
          toss('cake',center(),()=>friend(n?1:-1),.46,.75,134,n?-1:1,pt=>{
            const who=n?'bun':'sis';
            bump('cap'+who);flags[who]=pair[n];
            burst(pt.x,pt.y-98,5);sound.tone('wood',7+2*n,.14,pan(pt.x));
          });
        });
      }else if(k%3===2){
        const pal=d<0?'bun':'sis';
        toss(d<0?'berry':'strawberry',f,()=>friend(-d),1.55,1.13,255,d,pt=>{
          bump(pal);flags[pal]=d<0?1:3;sound.tone('cup',9,.135,pan(pt.x));burst(pt.x,pt.y-79,7);
        });
      }
    },script[id][pl][0],4);
    layer(f.y+1,()=>{
      const h=hop(time,.68)*47+partyHop*23;
      shadow(g,f.x+6,f.y+6,54*s,27*s);
      const body=f.y-h+sin(now*2.9+d)*2;
      sprite(id+(time<.75||partyHop>.4?1:0),f.x,body,1.026*s,.29*wob(time,16,3)-.045*d*sin(now*2));
      const cap=t('cap'+id);
      if(cap<4.2){
        const y=body-(d===1?101:86)*s-abs(wob(cap))*21;
        sprite('cake',f.x,y,.494*s,.077*d);sprite(prizes[flags[id]],f.x,y-8,.738*s);
      }else if(flags[id]!=null&&time<2)sprite(prizes[flags[id]],f.x,body-(d===1?105:88)*s,.98*s);
    });
  }
}
function feast(){
  const clock=now-party;
  if(clock<0||clock>6.5||!meal.length)return;
  const fade=ease(clock/.94)*ease((6.5-clock)/.8);
  const {W,U,plate,size}=L;
  const halo=g.createRadialGradient(plate.x,plate.y-62,93,plate.x,plate.y-62,min(U,W)*.64);
  halo.addColorStop(0,'#ffec8939');halo.addColorStop(.64,'#ffd35407');halo.addColorStop(1,'#963e3020');
  g.globalAlpha=fade;g.fillStyle=halo;g.fillRect(0,0,W,L.H);g.globalAlpha=1;
  // Three places, each served with one thing from the train.
  plates.forEach((v,n)=>{
    if(v==null)return;
    const o=seat(n),age=t('plate'+n),h=(.503+.143*wob(age))*ease((6.18-clock)/.573);
    if(h<=0)return;
    layer(L.H-2,()=>{
      shadow(g,o.x,o.y+5,73,27,.56*h*1.6);
      sprite('plate',o.x,o.y,h);
      sprite('little',o.x,o.y-8*h,h*.837,.035*sin(now*5+n));
      sprite(prizes[v],o.x,o.y-58*h,foodSize[v]*1.49*h,.12*sin(now*5+n));
    });
    hit('plate'+n,o.x,o.y-22,53,45,()=>{
      const diner=['sis','bun','pip'][n];
      plates[n]=null;
      const to=()=>n===2?{x:locs[2].x,y:locs[2].y-79}:friend(n===0?-1:1);
      toss(prizes[v],o,to,foodSize[v],.48,128,1,d=>{
        bump(diner);burst(d.x,d.y-58,12,'heart');sound.tone('felt',7+n,.18,pan(d.x),0,.41,-5);
      });
    },script.feast[pl][0],8);
  });
  layer(L.H+1,()=>{
    const num=L.portrait?11:17,dist=W/(num-1);
    const a=clamp(dist*.71,49,89);
    function height(f){
      return -104+111*fade+56*abs(sin(PI*f*2))*fade;
    }
    // Clip the decorations to the top of the table, clear of the captions.
    g.save();g.globalAlpha=fade;g.beginPath();g.moveTo(0,height(0));
    for(let i=1;i<=64;i++)g.lineTo(W*i/64,height(i/64));
    g.strokeStyle='#764024';g.lineWidth=7;g.stroke();g.strokeStyle='#ffcb6e';g.lineWidth=3.4;g.stroke();
    for(let n=0;n<num;n++){
      const f=n/(num-1),x=f*W,y=height(f);
      const dye=dyes[meal[n%3]],id='flag'+n;
      const rot=sin(clock*6+n)*.097+(height(f+.01)-height(f-.01))/W*35+.63*wob(t(id));
      g.save();g.translate(x,y);g.rotate(rot);g.scale(a,a);
      g.beginPath();g.moveTo(-.5,0);g.lineTo(.5,0);g.lineTo(.08,.91);g.closePath();
      g.fillStyle=dye;g.shadowColor='#7d381c62';g.shadowBlur=6;g.shadowOffsetY=5;g.fill();g.shadowColor='transparent';
      g.lineWidth=.039;g.strokeStyle='#ffe5af';g.stroke();
      glint(0,.307,.157,'#fff6db');g.restore();
      if(fade>.92)hit(id,x,y+.31*a,a/2,36,()=>{
        bump(id);burst(x,y+21,13,'paper');sound.tone('cup',5+n%9,.12,pan(x));
      },script.feast[pl][0],9);
    }
    g.restore();
    for(let i=0;i<13;i++){
      const f=i*TAU/13+clock*.45;
      glint(plate.x+213*size*cos(f),plate.y-63+151*size*sin(f),fade*(8+10*abs(sin(clock*4+i))));
    }
  });
}

function frameId(a,n){
  return (round(-a*n/TAU)%n+n)%n;
}
function no(i){return String(i).padStart(2,'0');}
function cars(){
  const q=L.size,base=clamp(q,1,1.08),roll=moving&&rest<=0;
  locs=[0,157,273].map(d=>{
    const v=train.locate(d*base);
    v.ground=v.y;
    v.y-=9;
    if(v.stop===2)v.y-=18*q*clamp((.36-abs(.5-v.f))/.12,0,1);
    // The tea shrinks each car to fit through the circular doorway. The pot
    // covers the car naturally until the key peeps out beyond its lid.
    const dst=v.ground-L.stops[0].y;
    v.shrink=v.stop===0?ease((165-abs(dst-14))/123):0;
    v.hidden=v.stop===0&&dst<29&&dst>-78;
    v.scale=base*(1-v.shrink*.53)*(1-.156*ease((330-v.ground)/172));
    return v;
  });
  const wheel=sin(miles*.054)*2.1;
  for(let i=0;i<3;i++){
    const o=locs[i],x=o.x,y=o.y,angle=o.angle,id=['loco','wagon','pip'][i];
    const scale=o.scale;
    const bob=((roll?wheel:0)+hop(t(id),.58)*13+sin(now*2+i)*1.3)*scale;
    const h=y-bob;
    const half=abs(cos(angle));
    if(!o.hidden)hit(id,x,h-53*scale,(i===0?67+26*half:59)*scale,(i===0?77:62)*scale,()=>{
      bump(id);
      if(i===0){
        if(!moving)start();
        boost=2.35;sound.whistle(pan(x));burst(x,h-102,7,'spark');
        if(taps(id)%3===0){
          narrate('tickle');
          for(let n=0;n<5;n++)timer(n*.238,()=>{
            const engine=locs[0],sx=engine.x+46*cos(engine.angle);
            sound.air(.16,pan(sx),0,.193,1410);
            sound.tone('flute',6+n,.097,pan(sx),0,.22,6);
            burst(sx,engine.y-104,4,'heart',1.26);
          });
        }else narrate(taps(id)%2?'whistle':'fast');
      }else if(i===1){
        extras=(extras+1)%5;
        sound.tone('pluck',6+extras,.18,pan(x));narrate('wagon');
        toss('cake',{x,y:y-58},()=>locs[1],.46,.63,133,1,()=>{bump('load');});
      }else{
        sound.station(4,pan(x),taps(id)%3);burst(x,y-92,5,'heart');narrate('pip');
        if(taps(id)%2===0)hitch();
      }
    },i===0?script.whistle[pl][0]:script[id][pl][0],6);
    layer(o.ground+2,()=>{
      shadow(g,x+6,o.ground+3,(i===0?70+37*half:69)*scale,(33+13*(1-half))*scale,.56);
      if(i<2&&!locs[i+1].hidden){
        const prev=locs[i+1],dx=prev.x-x,dy=prev.y-y;
        line(x+dx*.38,h+dy*.38-14,x+dx*.724,h+dy*.724-14,10,'#563124');
        line(x+dx*.38,h+dy*.38-16,x+dx*.724,h+dy*.724-16,4,'#e1ae5c');
      }
      if(i===0){
        const lampX=x+cos(angle)*91*scale,lampY=h+(sin(angle)*53-55)*scale;
        if(sin(angle)>-.25){
          const glow=g.createRadialGradient(lampX,lampY,0,lampX,lampY,49);
          glow.addColorStop(0,'#ffec865b');glow.addColorStop(1,'#ffbb1600');
          disk(lampX,lampY,49,49,glow);
        }
        let j=frameId(angle,48);
        if(!j){const u=floor((roll?miles/10:now*.94))%6;if(u)j=47+u;}
        sprite('loco'+no(j),x,h,scale,.025*wob(t(id)));
        if(sin(angle)>-.08){
          const spot=g.createRadialGradient(lampX,lampY,0,lampX,lampY,28*scale);
          spot.addColorStop(0,'#feffa6bd');spot.addColorStop(1,'#ffc50000');
          disk(lampX,lampY,28*scale,28*scale,spot);
        }
        const chimney={x:x+47*scale*cos(angle),y:h+29*scale*sin(angle)-110*scale};
        if(o.shrink<.7&&now-lastSteam>(roll?.137:.52)){
          steam(chimney.x,chimney.y,-cos(angle)*(roll?64:16));lastSteam=now;
        }
      } else {
        const j=frameId(angle,24);
        sprite((i===1?'tub':'car')+no(j),x,h,scale);
        if(i===1){
          const rock=sin(miles*.023)*.104+wob(t('load'))*.208+wob(t(id))*.13;
          sprite('little',x,h-46*scale,.453*scale,rock);
          let level=h-68*scale;
          for(let n=0;n<extras;n++){
            sprite('cake',x+rock*51,level,.439*scale,rock);
            level-=9*scale;
          }
          cart.forEach((v,n)=>{
            sprite(prizes[v],x+sin(n*5+now*4)*(5+n*2)+rock*52,level,foodSize[v]*scale,rock*(n+2));level-=27*scale;
          });
          if(!cart.length)sprite('berry',x-11,level,1.05);
        }else{
          const flip=cos(angle)>.15?1:-1;
          const jump=hop(t(id),.79);
          const dx=(stowaway?16:0)*scale*flip;
          sprite('pip'+(jump>.2?1:0),x+dx,h-(41+jump*51)*scale,.904*scale,.103*sin(now*5)+jump*.49,flip);
          sprite('shell',x+dx+8*scale,h-(122+jump*78)*scale,.46*scale,-.27+jump*1.6);
          if(stowaway)cube(x-27*scale*flip,h-(48+24*jump)*scale,scale,flip*.24*sin(now*7),true);
        }
      }
    });
  }
}
function sugarSeat(){
  const o=snacks[0];
  return {x:o.x+(L.portrait?-14:15),y:o.y+47*o.size};
}
function hitch(){
  if(t('hitch')<.87)return;
  bump('hitch');
  const next=!stowaway;
  stowaway=false;
  narrate(next?'hitch':'sugar');
  const origin=next?sugarSeat():locs[2];
  toss('cube',origin,next?()=>locs[2]:sugarSeat,1.14,.86,127,1,d=>{
    stowaway=next;
    burst(d.x,d.y-32,9,'paper');sound.tone('wood',next?9:7,.151,pan(d.x));
  });
}
function sweethearts(){
  const {x,y}=sugarSeat();
  const angle=t('sugar'),air=hop(angle,.735);
  layer(y+20,()=>{
    shadow(g,x-21,y+2,37,17);
    cube(x-20,y-25*air,1.23,.103*sin(now*3)+wob(angle)*.34);
    if(!stowaway&&t('hitch')>.87){
      shadow(g,x+21,y+1,29,15);
      cube(x+22,y-45*hop(angle-.14,.645),.926,-.108*cos(now*3),true);
    }
  });
  hit('sugar',x,y-9,48,29,()=>{
    bump('sugar');sound.tone('wood',9,.14,pan(x),0,.278,6);
    sound.tone('wood',11,.103,pan(x),.169,.272,-4);
    if(taps('sugar')%2===0)hitch();
    else {narrate('sugar');burst(x,y-48,6,'heart');timer(.31,()=>clink(0,true));}
  },script.sugar[pl][0],4);
  const base=L.portrait?{x:L.X(812),y:L.Y(1322)}:{x:L.X(1387),y:L.Y(778)};
  const a=t('lady'),travel=clamp(a/3.2,0,1),flight=sin(travel*PI);
  const friend=L.switches[0];
  const u=base.x+(friend.x-base.x)*flight+21*sin(now*1.3);
  const v=base.y+(friend.y-99-base.y)*flight+3*cos(now*4.1);
  if(!bugsAway){
    layer(L.H-3,()=>{
      shadow(g,u+7,v+5+flight*59,37,18,.5);
      if(flight>.1){
        disk(u-18,v,17,11,'#fffadae0');disk(u+18,v,17,11,'#fffadae0');
      }
      ladybird(u,v,1.06,1.35*cos(now*1.3)+.12*sin(now*13));
    });
    hit('lady',u,v,35,34,()=>{
      bump('lady');sound.tone('pluck',10,.114,pan(u),0,.518,4);
      narrate('lady');
      if(taps('lady')%2===0){
        bugsAway=true;visit(true,3);
        timer(3.41,()=>{bugsAway=false;});
      }else timer(1.28,()=>{burst(friend.x,friend.y-68,7,'heart');sound.tone('cup',8,.113,pan(friend.x));});
    },script.lady[pl][0],2);
  }
}
function edges(){
  sweethearts();
  snacks.forEach(({name,x,y,size,id},i)=>{
    const a=t(id),b=hop(a,.69);
    const big=i<3,cutlery=name==='fork';
    layer(y-18,()=>{
      if(big){
        shadow(g,x+15,y+4,95*size,60*size,.52);
        cup(x,y-b*23,size,i,wob(a)*.26);
        if(a<.97){
          const cy=y-b*23-59*size;
          for(const d of [-1,1]){
            disk(x+d*16*size,cy,6.8*size,7*size,'#fffefa');
            disk(x+d*16*size,cy+1,4.24*size,4.7*size,'#38241e');
          }
          disk(x,cy+8*size,6*size,7*size*abs(sin(a*11))+.25,'#4e2319');
        }
        if(a<.68)glint(x+43*size,y-89*size,18*b);
        if(!i&&floor(now*1.23)!==flags.mugSteam){
          steam(x-22*size,y-57*size);flags.mugSteam=floor(now*1.23);
        }
      }else if(cutlery)fork(x,y,size,wob(a,21,3.8)*.49);
      else{
        const rx=(name==='egg'?57:name==='berry'?17:24)*size;
        shadow(g,x+5,y+1,rx*1.42,rx*.88);shadow(g,x,y,rx*.74,rx*.38,.59);
        sprite(name,x,y-b*71,size,.64*sin(i*7)+wob(a)*.55+(taps(id)%3===0?TAU*clamp(a/.69,0,1):0));
      }
    });
    hit(id,x,y-(big?31*size:cutlery?0:19),big?78*size:cutlery?41:38,big?64*size:cutlery?88:40,()=>clink(i),
      script[big?'cups':cutlery?'fork':'fruit'][pl][0],big?2:1);
  });
}
function bee(x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);
  for(const d of [-1,1]){
    g.save();g.rotate(d*(.54+.42*sin(now*24)));disk(0,-29,13,22,'#fffdf5');disk(0,-32,8,13,'#c7ebec');g.restore();
  }
  disk(0,0,33,25,'#452422');
  for(const a of [-8,11])disk(a,-2,12,23,grad(a,-2,24,['#fff776','#ffb520','#d57019']));
  disk(-25,-8,20,20,'#4c2b21');
  for(const i of [-1,1]){disk(-31+8*i,-11,4,5,'#fffceb');disk(-32+8*i,-10,2.4,3.3,'#212020');}
  line(-33,-23,-39,-31,2.4,'#362325');disk(-39,-31,4,4,'#3f2825');g.restore();
}
function visitor(){
  if(!guest)return;
  const {kind,birth,stay,cycle}=guest;
  const u=(now-birth)/stay;
  if(u>=1){guest=null;return;}
  const phase=u*TAU,dir=guest.flipped?1:-1;
  const x=L.W/2+dir*(u-.5)*(L.W+184),a=t('guest');
  const y=[1,4].includes(kind)?L.U*(.841+.099*sin(phase)):L.U*(.267+.135*sin(phase)) + cos(phase*3)*38;
  const lift=hop(a,.69)*min(y-88,101);
  const label=['bee','butterBoat','saucer','lady','sugar'][kind];
  layer(L.H+1,()=>{
    if(kind===0){
      shadow(g,x+13,y+101,59,25,.31);bee(x,y-lift,1.28);
      for(let j=0;j<min(4,cycle);j++)bee(x+65+j*44,y-lift*.64+19*sin(now*7-j),.58);
    }else if(kind===1){
      shadow(g,x,y+14,77,31);
      sprite('egg',x,y-lift,1.28);
      sprite('pat1',x,y-24-lift,1.2,.23*sin(now*8)+TAU*clamp(a/.72,0,1));
      if(cycle%2) sprite('shell',x,y-68-lift,.51,-.1);
    }else if(kind===2){
      shadow(g,x+6,y+88,73,28,.26);
      sprite('plate',x,y-lift,.58);
      sprite('toast',x,y-11-lift,.83,.09*sin(now*8)+TAU*clamp(a/.71,0,1));
      for(const d of [-1,1])sprite('berry',x+d*(37+lift*.32),y-15-lift,1.19);
    }else if(kind===3){
      shadow(g,x+4,y+107,62,27,.27);
      line(x,y-lift,x,y-lift-72,6,'#7f361b');
      sprite('cake',x,y-lift-68,.634,cos(now*4)*.105);
      ladybird(x,y-lift,1.37,.54*sin(now*6));
      if(cycle%2)sprite('pat0',x,y-lift-84,1.064,.08);
    }else{
      for(let j=0;j<3;j++){
        const left=x+j*52;
        shadow(g,left,y+3,33,17);
        cube(left,y-8*abs(sin(now*8+j))-hop(a-.115*j,.68)*115,1.27-j*.135,.17*cos(now*9-j),j===1);
      }
    }
    hit('guest',x,y-26-lift,kind===4?115:74,kind===3?92:73,()=>{
      if(!guest)return;
      bump('guest');guest.cycle++;
      const food=[3,5,1,2,4][kind];
      const target=guest.cycle%2?center:()=>locs[1];
      const sharing=guest.cycle%2;
      toss(prizes[food],{x,y},target,foodSize[food],.83,186,1,v=>{
        if(sharing)sprinkle(food);else{extras=min(4,extras+1);bump('load');}
        sound.tone('cup',9,.12);burst(v.x,v.y,8);
      });
      burst(x,y,10,'heart');sound.station((kind+2)%6,pan(x),1);narrate(label);
    },script[label][pl][0],8);
  });
}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.drawImage(floorArt,0,0);
  g.setTransform(ratio*L.scale,0,0,ratio*L.scale,0,0);g.lineCap='round';
  hits=[];layers=[];
  routes();cars();edges();family();butter();visitor();feast();
  for(let i=0;i<6;i++)station(i);
  layers.sort((a,b)=>a.depth-b.depth);for(const l of layers)l.fn();
  airborne();particles();
  frameTime=0;
  if(!available)return;
  accessButtons();
}

function accessButtons(){
  for(const key in access)if(!hits.some(a=>a.id===key)){
    access[key].remove();delete access[key];
  }
  for(const o of hits){
    let el=access[o.id];
    if(!el){
      el=document.createElement('button');access[o.id]=el;
      el.addEventListener('click',()=>{
        awaken();hits.find(a=>a.id===o.id)?.fn();
      });
      $('toys').appendChild(el);
    }
    if(el.getAttribute('aria-label')!==o.label)el.setAttribute('aria-label',o.label);
    const pos=[round(o.x*L.scale),round(o.y*L.scale),round(o.rx*2*L.scale),round(o.ry*2*L.scale)];
    if(el.pos!==pos.join()){
      el.pos=pos.join();el.style.cssText='left:'+pos[0]+'px;top:'+pos[1]+'px;width:'+pos[2]+'px;height:'+pos[3]+'px;';
    }
  }
}
function find(x,y){
  let best,score=-1e6;
  for(const o of hits){
    const R=min(59,19/L.scale);
    const d=hypot((o.x-x)/max(R,o.rx),(o.y-y)/max(R,o.ry));
    const rate=o.priority-2*d;
    if(d<=1&&rate>score){best=o;score=rate;}
  }
  return best;
}
function railAt(x,y){
  let closest,dist=39;
  for(const r of L.map.flat()){
    for(let i=0;i<r.path.length;i+=3){
      const o=r.path[i],d=hypot(o.u-x,o.v-y);
      if(d<dist){dist=d;closest=r;}
    }
  }
  return closest;
}
function stroke(p,x,y,first=false){
  const o=find(x,y);
  if(o){
    if(!p.seen.has(o.id)&&!(o.id==='pat'&&p.route)){
      p.seen.add(o.id);o.fn();
    }
  }else if(first){
    const rail=railAt(x,y);
    if(rail&&rail.stop>=0)pickSwitch(rail.stop>>1,rail.stop%2);
    else{
      narrate(rail?'track':'napkin');
      sound.tone(rail?'wood':'felt',5+floor(8*x/L.W),.156,pan(x));
      if(!rail)follow(p,x,y);
    }
    burst(x,y,10,rail?'spark':'crumb');
  }
  if(!first&&hypot(x-p.px,y-p.py)>19){
    if(!p.route)follow(p,p.px,p.py);
    follow(p,x,y);
    p.px=x;p.py=y;
    burst(x,y,3,'trail',.73);
    if(now-p.at>.083){
      const m=5+clamp(floor(9*(.75*x/L.W+.25*(1-y/L.H))),0,8);
      p.at=now;sound.tone('pluck',m,.096,pan(x),0,.64);
      if(p.notes&&p.notes.length<8)p.notes.push(m);
    }
  }
}
function awaken(){
  sound.start();
  if(!started){start();narrate('ride');}
}
canvas.addEventListener('pointerdown',e=>{
  if(!available||e.button>0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  awaken();
  const x=e.clientX/L.scale,y=e.clientY/L.scale,p={x,y,px:x,py:y,seen:new Set(),at:now};
  pointers.set(e.pointerId,p);
  stroke(p,x,y,true);
});
canvas.addEventListener('pointermove',e=>{
  const x=e.clientX/L.scale,y=e.clientY/L.scale,p=pointers.get(e.pointerId);
  if(!p){
    if(e.pointerType==='mouse')canvas.style.cursor=find(x,y)||railAt(x,y)?'pointer':'default';
    return;
  }
  if(hypot(p.x-x,p.y-y)<7)return;
  const n=clamp(Math.ceil(hypot(p.x-x,p.y-y)/22),1,96);
  for(let i=1;i<=n;i++)stroke(p,p.x+(x-p.x)*i/n,p.y+(y-p.y)*i/n);
  p.x=x;p.y=y;
});
for(const what of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(what,e=>{
  const p=pointers.get(e.pointerId);
  if(p?.notes?.length>=3){
    melody=p.notes;echoes=2;
    if(p.seen.size<2)narrate('skating');
  }
  pointers.delete(e.pointerId);
});
for(const type of ['contextmenu','gesturestart','selectstart','dblclick'])document.addEventListener(type,e=>e.preventDefault());
$('ride').onclick=()=>{
  if(!available)return;
  if(moving){park();return;}
  sound.start();start();sound.whistle(0);narrate('ride');
};
$('bell').onclick=()=>{if(available){awaken();visit();}};
$('again').onclick=()=>{if(available){reset();sound.start();sound.tone('wood',6,.123);}};
$('lang').onclick=()=>{pl=1-pl;save('lang',pl?'pl':'en');write();labels();};
$('mute').onclick=()=>{sound.mute(!sound.muted);save('mute',sound.muted?'y':'n');labels();if(!sound.muted)sound.tone('cup',9,.113);};
if(read('mute')==='y')sound.mute(true);
write();labels();fit();
let fitHandle;
function resize(){cancelAnimationFrame(fitHandle);fitHandle=requestAnimationFrame(fit);}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{last=0;pointers.clear();});
function frame(stamp){
  const ms=stamp-last;
  if(ms>=(moving||bits.length>8||tosses.length||guest?22:47)&&!document.hidden) {
    const dt=last?min(.083,ms*.001):0;last=stamp;
    frameTime=dt;nextFrame(dt);draw();
  }
  requestAnimationFrame(frame);
}
// Expose a read-only snapshot only to the local interaction checks.
if(new URLSearchParams(location.search).has('test'))window.breakfast=()=>({
  now,moving,started,run,cart:[...cart],banquet:[...banquet],party,rest,visits,extras,choices:[...train.switches],
  counts:{...count},section:train.index,distance:train.d,muted:sound.muted,pl,guest:guest?.kind,
  turns:{...flags},trail:bits.length,footprints:prints.length,tune:melody.length,
  parade,plates:[...plates],stowaway,
  objects:hits.map(o=>({id:o.id,x:o.x*L.scale,y:o.y*L.scale}))
});
Promise.all(trays.map((file,i)=>new Promise((resolve,reject)=>{
  const img=images[i]=new Image();
  img.onload=resolve;img.onerror=reject;img.src='art/'+file+'?v='+window.pancakeBuild;
}))).then(()=>{
  available=true;fit();requestAnimationFrame(frame);
}).catch(()=>{
  $('words').textContent=pl?'Brakuje wagonika. Odśwież stronę.':'A wagon went missing. Try reloading.';
});
})();
