const words={
  hello:['Pokaż nam swój taniec!','Show us your dance!'],
  stomp:['Mała łapka. Wielkie TUP!','Tiny foot. BIG stomp!'],
  hop:['Kto połknął sprężynkę?','Who swallowed a spring?'],
  wag:['Ogonek też tańczy!','The tail knows this one!'],
  bow:['Kłaniam się… własnym stopom.','A bow for my toes!'],
  hic:['Hik! Znów te kwiatki.','Hic! Flowers again.'],
  title:['Echo, echo, echo…','Echo, echo, echo…'],
  flowers:['Paprocie mają łaskotki!','Ticklish ferns!'],
  sky:['Łapiemy iskierki!','Catch the sparkles!'],
  water:['Plusk do tańca!','A splash in the dance!'],
  sand:['O, tu było tupnięcie!','A stomp goes here!'],
  scribble:['Zakręćmy ogonkami!','Wiggle those tails!'],
  copy:['Teraz my!','Our turn!'],
  play:['Jeszcze raz!','One more time!'],
  held:['Ciii… mała drzemka.','Shh… a little nap.'],
  quiet:['Słodkich snów, maluchy.','Sweet dreams, little ones.'],
  wake:['A kuku!','Peekaboo!'],
  hint:['Narysuj palcem zawijasa.','Draw a squiggle with your finger.'],
  replay:['Ślady pamiętają twój taniec.','The tracks remember your dance.'],
  rest:['Przytul palcem do snu.','Hold a little one for a nap.'],
  mute:['Bez dźwięku','Mute'],lang:['English','Polski'],nap:['Drzemka','Nap'],reset:['Od nowa','Start over'],
  track:['Powtórz taniec','Replay the dance'],
  fly:['Piórko tańczy w powietrzu!','Flicker dances on air!'],
  tiny:['Okruszek już tupie!','Crumb can stomp!'],
  egg:['Kto tam puka?','Who’s knocking?'],
  butterfly:['Usiadł mi na nosie!','Right on my nose!'],
  sneeze:['A… a… psik!','Ah… ah… CHOO!'],
  catch:['Łap mango!','Catch the mango!'],
  munch:['Mniam. Jeszcze jedno?','Yum. Another one?'],
  fish:['Rybki też tańczą!','Dancing fish!'],
  pop:['Pyk!','Pop!'],
  crown:['Wianek dla ciebie!','A crown for you!'],
  bubbles:['Kto dmucha bańki?','Who’s blowing bubbles?'],
  eggs:[['Jajko w różowe kropki','Jajko w zielone kropki'],['Pink egg','Green egg']],
  bloom:['Cała dolina tańczy z tobą!','The valley knows your dance!'],
  together:['Okruszku… delikatnie!','Gently, Crumb!'],
  encore:['Kwiat prosi o bis!','Tap the flower for an encore!'],
  names:[['Fala','Tuptuś','Figa','Piórko','Okruszek'],['Wavy','Pip','Fig','Flicker','Crumb']]
};
let lang=0,captionKey='',captionUntil=0,focus=null,track,serial=0,echoAt=0,answering=false;
let pulse=null,pulsed=0,lastInput=0,steps=0;
const fingers=new Map(), memory=[], phrase=[], jobs=[];
const dinos=[0,1,2,3,4].map(id=>({
  id,dir:id===2||id===3?-1:1,nap:0,sleep:false,count:0,move:null,
  egg:id>2,crack:-10,born:-10
}));
const backToFront=[dinos[0],dinos[2],dinos[1],dinos[4],dinos[3]];
const everybodyAsleep=()=>dinos.every(d=>d.egg||d.sleep);
function remember(key,val){try{localStorage.setItem('dino-'+key,val)}catch{}}
function read(key){try{return localStorage.getItem('dino-'+key)}catch{return null}}
function say(key,dur=2.3){
  captionUntil=time+dur;
  if(captionKey===key)return;
  captionKey=key;
  const text=$('caption');
  text.textContent=words[key][lang];
  text.classList.remove('pop');void text.offsetWidth;text.classList.add('pop')
}
function labels(){
  document.documentElement.lang=lang?'en':'pl';$('lang').textContent=lang?'PL':'EN';
  for(const name of ['lang','mute','nap','reset','track']){
    const b=$(name);b.title=words[name][lang];b.setAttribute('aria-label',b.title)
  }
  for(const d of dinos){
    d.key.setAttribute('aria-label',d.egg?words.eggs[lang][d.id-3]:words.names[lang][d.id]);
    d.key.setAttribute('aria-pressed',!d.egg&&!d.sleep);
  }
  $('mute').setAttribute('aria-pressed',sound.muted);
  $('nap').setAttribute('aria-pressed',quiet);
  $('track').disabled=!memory.length;
  $('bloom').hidden=!earned;$('bloom').disabled=!!show;
  $('bloom').setAttribute('aria-label',words.encore[lang]);
}
function keyNode(id,act){
  const button=document.createElement('button');button.id=id;
  button.addEventListener('click',()=>{sound.enable();act()});
  $('keys').appendChild(button);return button
}
function place(button,x,y,w,h){
  Object.assign(button.style,{left:(x-w/2)+'px',top:(y-h/2)+'px',width:w+'px',height:h+'px'})
}
function placePerformer(d){
  if(d.egg)place(d.key,d.nestX,d.nestY-50*d.nestS,117*d.nestS,120*d.nestS);
  else place(d.key,d.x,d.y+homeY[d.id]*d.s*.66,204*d.s,234*d.s)
}
function resize(){
  W=window.innerWidth;H=window.innerHeight;tall=W<=H;
  dpr=min(window.devicePixelRatio||1,2,sqrt(3500000/(W*H)));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
  U=tall?min(W/775,H/1200):min(W/1410,H/840);
  const layout=tall?[[.244,.61,.90],[.49,.795,1.08],[.756,.608,.89]]:[[.228,.751,.93],[.494,.804,1.11],[.773,.751,1]];
  positionChicks();
  for(const d of dinos){
    if(d.id<3){
      const [x,y,s]=layout[d.id];d.x=x*W;d.y=y*H;d.s=U*s;
    }
    placePerformer(d)
  }
  const inset=Math.max(0,$('left').getBoundingClientRect().top-18);
  logo={x:W*.5,y:tall?max(.125*H,77+inset):H*.115,s:tall?min(W/960,H/1300):min(W/1620,H/870)};
  vent={x:W*(tall?.327:.356),y:H*(tall?.25:.295),s:tall?min(W/685,H/1150):min(W/1560,H/830)};
  const margin=max(0,H-$('caption').getBoundingClientRect().bottom-.018*H);
  track={x:W*.5,y:H*(tall?.865:.875)-margin*.63,u:tall?min(W/555,H/970):min(W/1030,H/811)};
  place($('track'),track.x+20*track.u,track.y,400*track.u,65*track.u);
  place($('bloom'),track.x-207*track.u,track.y,68*track.u,68*track.u);
  traces.length=0;particles.length=0;ripples.length=0;
  cancelTouches();wipeVisitors();
}
function getFocus(d){
  if(fruit&&!show)return fruit;
  if(bug?.target&&!show)return bug;
  if(focus&&time-focus.t<2.3)return focus;
  if(time%9>6.8){
    const friend=dinos[d.id===1?((floor(time/9)%2)*2):1];
    return {x:friend.x,y:friend.y-190*friend.s}
  }
  return {x:d.x,y:d.y+homeY[d.id]*d.s}
}
function attend(x,y){focus={x,y,t:time}}
function later(delay,fn,tag='echo'){
  jobs.push({at:time+delay,fn,tag})
}
function stopEcho(){
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].tag==='echo')jobs.splice(i,1);
  essentialStop();
}
function essentialStop(){echoAt=0;answering=false;traces.length=0}
function setQuiet(value){
  quiet=value;
  for(const d of dinos){d.sleep=quiet;d.move=null}
  labels()
}
function cancelTouches(){fingers.clear()}
function reset(){
  jobs.length=memory.length=phrase.length=particles.length=traces.length=ripples.length=0;
  wipeVisitors();
  pulse=focus=null;steps=0;hic=chime=rumble=-10;earned=false;clearShow();
  for(const d of dinos){d.count=0;d.egg=d.id>2;d.born=d.crack=-10;d.nap=0}
  positionChicks();for(const d of dinos)placePerformer(d);
  cancelTouches();stopEcho();setQuiet(false);sound.hush();say('hello');lastInput=time
}
function nap(){
  cancelTouches();stopEcho();clearShow();jobs.length=phrase.length=0;sound.hush();
  for(const d of dinos)if(d.egg)d.crack=-10;
  wipeVisitors();particles.length=ripples.length=0;
  setQuiet(!quiet);say(quiet?'quiet':'wake');lastInput=time
}
function land(d,a,level){
  if(d.sleep||d.egg||a.draw)return;
  if(d.id===3){scatter(d.x,d.y,5,'star',.57);return}
  if(d.id===4&&a.type===0){
    rumble=time;scatter(d.x,d.y,10,'leaf',.77);
    ring(d.x,d.y,2.4,'#fffae8',true);
  }
  const x=d.x-(d.id===1?19:31)*d.s*d.dir;
  sound.step(x/W,level*(d.id===1||d.id===4?1.12:.64));
  ring(x,d.y,1.38,'#fff6ce',true);
  scatter(x,d.y,level>.72?12:6,'dust',.9);
}
function move(d,a,direct=false,tag='echo'){
  if(d.sleep||d.egg)return;
  d.move={a,start:time,direct};
  const v=direct?.95:.53;
  sound.chirp(d.id,a.type,d.x/W,v);
  if(a.draw){
    traces.push({a,start:time,x:d.pose?.px??d.x,y:(d.pose?.py??d.y)-89*d.s,
      scale:d.s*.85*min(1,152/a.extent),col:inks[d.id]});
  }else if(a.type<2){
    later(a.type===0?.31:.62,()=>land(d,a,v),direct?'direct':tag)
  }else if(!direct)scatter(d.x,d.y-235*d.s,4,'star',.72,inks[d.id]);
}
function echoMove(a,tag='echo'){
  pulse=a;pulsed=time;
  for(const d of dinos){
    const skew=[.048,0,.097,.022,.13][d.id];
    later(skew,()=>move(d,a,false,tag),tag)
  }
  if(a.draw)for(const p of a.tones)later(p.t,()=>sound.plip(p.n,.5,.75),tag)
}
function answer(sequence,replay=false){
  if(!sequence.length)return;
  stopEcho();
  if(everybodyAsleep())setQuiet(false);
  const cues=arrange([...sequence].sort((a,b)=>a.t-b.t));
  answering=true;
  if(replay||sequence.length>1)say(replay?'play':'copy');
  for(const {a,offset} of cues)later(offset,()=>echoMove(a));
  const finish=max(...cues.map(({a,offset})=>offset+a.length))+.92;
  later(finish,()=>{answering=false});
}
function replay(){
  if(!memory.length)return;
  cancelTouches();clearShow();phrase.length=0;lastInput=time;
  if(!earned&&memory.length===8)sprout();else answer(memory,true);
  labels()
}
function hit(x,y){
  for(let i=backToFront.length-1;i>=0;i--){
    const d=backToFront[i];
    if(d.egg){
      if(hypot(x-d.nestX,y-d.nestY+45*d.nestS)<max(30,d.nestS*64))return d
    }else if(hitPuppet(d,x,y))return d
  }
  return null
}
function onTrack(x,y){
  const a=(x-track.x)/track.u;
  return memory.length&&a>=-186&&a<250&&abs(y-track.y)<max(18,34*track.u)
}
function begin(id,x,y,selected){
  sound.enable();lastInput=time;
  if(!selected&&earned&&abs(x-track.x+207*track.u)<max(18,34*track.u)&&abs(y-track.y)<max(18,34*track.u)){
    if(show)replay();else sprout();
    return
  }
  if(!selected&&onTrack(x,y)){replay();return}
  if(!show)stopEcho();attend(x,y);
  const guest=!selected&&guestAt(x,y);
  const chosen=selected||(!guest&&hit(x,y)),d=chosen||dinos[x<W*.345?0:x>W*.655?2:1];
  const wake=d.sleep;
  d.sleep=false;quiet=false;
  let type=chosen?(d.count++ + [1,0,2,1,0][d.id])%4:(y>H*.66?0:1);
  if(chosen&&!d.egg&&d.id!==3&&y>d.y-52*d.s)type=0;
  const a={lead:d.id,t:time,type,draw:false,length:0,extent:1,pts:[{x:0,y:0,t:0}],tones:[],order:++serial};
  fingers.set(id,{a,x,y,d,chosen,hold:false,noteAt:0,fxAt:0});
  ring(x,y,.62);
  if(d.egg){
    say('egg');crack(d)
  }else if(guest)greet(guest,x,y);
  else if(chosen){
    say(wake?'wake':['stomp','hop','wag','bow'][type]);
    scatter(x,y,5,'star',.67);
    if(!wake&&!show)trick(d,a)
  }else touchWorld(landscapeHit(x,y),x,y);
  move(d,a,true);labels()
}
function slide(id,x,y){
  const ptr=fingers.get(id);
  if(!ptr||ptr.hold)return;
  attend(x,y);lastInput=time;
  const {a}=ptr,q={x:(x-ptr.x)/U,y:(y-ptr.y)/U,t:time-a.t},delta=hypot(q.x,q.y);
  if(!a.draw&&delta*U<max(7,10*U))return;
  if(!a.draw){a.draw=true;say('scribble')}
  const prev=a.pts[a.pts.length-1];
  if(q.t>9||hypot(q.x-prev.x,q.y-prev.y)<1)return;
  if(q.t-prev.t<.009&&a.pts.length>1)a.pts.pop();
  a.extent=max(a.extent,delta);a.length=q.t;a.pts.push(q);
  if(time>=ptr.noteAt){
    const n=clamp(Math.round(9-y/H*7+x/W),1,10);
    a.tones.push({n,t:q.t});sound.plip(n,x/W,.79);ptr.noteAt=time+.093
  }
  if(time>=ptr.fxAt){
    const place=landscapeHit(x,y),water=place==='water',visit=guestAt(x,y);
    if(visit?.type==='pop')greet(visit,x,y);
    if(place==='bush')playFern(x,y);
    if(place==='sand'&&(!ptr.print||hypot(ptr.print.x-x,ptr.print.y-y)>37*U)){
      const bearing=atan2(q.y-prev.y,q.x-prev.x)+PI*.5;
      const side=sand.length%2?7:-7;
      putFoot(x+side*U*cos(bearing),y+side*U*sin(bearing),bearing);ptr.print={x,y}
    }
    scatter(x,y,2,water?'water':'star',.54);
    ptr.fxAt=time+.046
  }
}
function release(id,abort=false){
  const ptr=fingers.get(id);if(!ptr)return;
  fingers.delete(id);
  if(!abort&&!ptr.hold){
    const {a}=ptr;
    if(a.draw)traces.push({a,start:a.t,x:ptr.x,y:ptr.y,scale:U,col:inks[a.lead]});
    memory.push(a);phrase.push(a);
    if(memory.length>8)memory.shift();
    if(phrase.length>8)phrase.shift();
    pulse=a;pulsed=time;steps++;
    labels()
  }
  if(!fingers.size&&phrase.length)echoAt=time+.68
}
function tick(){
  for(const ptr of fingers.values()){
    const {a,d}=ptr;
    if(ptr.chosen&&!d.egg&&!ptr.hold&&!a.draw&&time-a.t>.74){
      d.sleep=true;ptr.hold=true;d.move=null;
      quiet=everybodyAsleep();labels();
      scatter(d.pose.px,d.pose.py-62*d.s,4,'heart',.6);
      say(quiet?'quiet':'held');
      sound.voice(319,129,.41,.13,d.x/W);
    }
    if(a.draw)a.length=min(9,time-a.t);
  }
  if(!show&&!fingers.size&&echoAt&&time>=echoAt){
    if(memory.length===8&&!earned)sprout();
    else answer(phrase);
    phrase.length=0
  }
  for(let i=0;i<jobs.length;){
    if(jobs[i].at>time){i++;continue}
    const item=jobs.splice(i,1)[0];item.fn()
  }
  if(captionUntil&&time>=captionUntil&&!fingers.size&&!answering&&!show){
    const help=steps===0?'hello':['hint','replay','rest'][(steps-1)%3];
    say(quiet?'quiet':help);captionUntil=0
  }
}
function init(){
  lang=Number(read('lang')==='1');sound.volume(read('mute')==='1');
  for(const d of dinos)d.key=keyNode('dino'+d.id,()=>{begin('key',d.x,d.y+d.s*homeY[d.id],d);release('key')});
  keyNode('track',replay);keyNode('bloom',sprout);
  $('lang').onclick=()=>{
    lang=1-lang;remember('lang',lang);labels();
    const key=captionKey;captionKey='';say(key)
  };
  $('mute').onclick=()=>{
    sound.enable();sound.volume(!sound.muted);remember('mute',+sound.muted);
    if(!sound.muted)sound.plip(5);
    labels()
  };
  $('reset').onclick=reset;$('nap').onclick=nap;
  window.addEventListener('pointerdown',sound.enable,{capture:true});
  // On iOS the trusted touchend is also an opportunity to resume an interrupted audio session.
  window.addEventListener('touchend',sound.enable,{passive:true,capture:true});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    begin(e.pointerId,e.clientX,e.clientY)
  });
  canvas.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId))slide(e.pointerId,e.clientX,e.clientY);
    else if(e.pointerType==='mouse'){
      const x=e.clientX,y=e.clientY;
      canvas.style.cursor=hit(x,y)||onTrack(x,y)||guestAt(x,y)?'pointer':'crosshair';attend(x,y)
    }
  });
  canvas.addEventListener('pointerup',e=>release(e.pointerId));
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>release(e.pointerId,true));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelTouches();stopEcho();clearShow();phrase.length=jobs.length=0;
      for(const d of dinos)if(d.egg)d.crack=-10;
      sound.hush();labels()
    }
  });
  labels();say('hello');resize()
}
let previous=performance.now(),lastDraw=-1;
function frame(now){
  requestAnimationFrame(frame);
  const elapsed=max(0,(now-previous)/1000);
  previous=now;
  if(document.hidden)return;
  time+=min(elapsed,.25);
  const idle=!answering&&!fingers.size&&!jobs.length&&time-lastInput>4;
  if(time-lastDraw<(idle?(quiet?1/18:1/32):1/64))return;
  dt=min(.08,time-lastDraw);lastDraw=time;
  tick();
  c.clearRect(0,0,W,H);
  positionChicks();
  for(const d of dinos.slice(3))if(!d.egg&&document.activeElement===d.key)placePerformer(d);
  const shake=reduce?0:arch((time-rumble)/.45)*sin((time-rumble)*46)*5*U;
  at(0,shake);
  mountains();bigBloom();splash();footprints();sign();
  for(const d of backToFront)if(!d.egg){poseFor(d);if(d.id!==3)shade(d)}
  for(const d of backToFront){
    if(d.id>=3)drawEgg(d);
    if(!d.egg){puppet(d);if(d.sleep)zeds(d);if(d.hat)crown(d)}
  }
  end();
  fiddleheads();drawTrack();trails();floaters();drifting();mango();flutter()
}
init();frame(performance.now());
