let look={x:600,y:350,active:false};
function useLayer(id,init=true){
  const el=$(id);
  if(init){el.width=round(W*density);el.height=round(H*density)}
  c=el.getContext('2d');
  c.setTransform(el.width/W,0,0,el.height/H,0,0);
  c.lineCap=c.lineJoin='round'
}
function prepare(){
  let w=$('pond').clientWidth;
  narrow=$('box').clientWidth<=530; small=w<900;
  W=narrow?820:1200; H=narrow?1064:711;water=narrow?246:213;
  density=clamp(w/W*window.devicePixelRatio,1,2.4);
  arrangeFrogs();
  useLayer('scene');scenery();signature();
  useLayer('frame');foreground();
  useLayer('grain');paper($('grain'));
  useLayer('band');paint(performance.now()*.001)
}
let particles=[],moonAt=-100,stars=[],cascade=[],moonOver=false,mouseIndex=-1,fastUntil=0;
let idleTime=0,lastPaint=-1,visible=true;
const targets=$('targets');
function target(id,label){
  const button=document.createElement('button');
  button.id=id;button.setAttribute('aria-label',label);
  targets.append(button);
  return button
}
const moonButton=target('moon','Play the moon');
const pads=cast.map(f=>{
  const b=target('voice'+f.key,'Play '+f.name+' ('+f.key+')');
  b.dataset.frog=f.i;b.setAttribute('aria-keyshortcuts',f.key);
  return b
});
function setBounds(el,x,y,w,h){
  Object.assign(el.style,{left:(100*x/W)+'%',top:(100*y/H)+'%',width:(100*w/W)+'%',height:(100*h/H)+'%'})
}
function positionButtons(){
  for(const f of cast){
    let high=[245,205,224,175,166,219,192,226][f.i]*f.z;
    let low=57*f.z;
    setBounds(pads[f.i],f.x,f.y+(low-high)*.5,262*f.z,high+low)
  }
  setBounds(moonButton,moonX,moonY,narrow?105:108,narrow?105:108)
}
function animateNote(f,level,now){
  f.at=now;f.level=level;fastUntil=now+1;
  if(reduced.matches)return;
  // Little droplets leave the pad and fall back under gravity.
  let dir=(f.x>W*.81?-1:f.x<W*.22?1:Math.random()<.5?1:-1);
  let loose=f.i===0||f.i===7;
  particles.push({x:f.x+dir*(loose?125:99)*f.z,y:f.y-114*f.z,start:now,dir,
     size:1.04+Math.random()*.43,color:Math.random()<.45?f.light:'#ffe576',n:Math.random()<.5?1:2});
  for(let i=0;i<5;i++){
    let side=(i%2===0?1:-1),x=f.x+side*(94+Math.random()*21)*f.z;
    particles.push({x,y:f.y-3,start:now+Math.random()*.09,vx:side*(20+Math.random()*59),vy:95+Math.random()*91,
      n:0,size:2.1+Math.random()*2.2,color:i%2?'#b6fffa':'#7edfd8'})
  }
}
function drawParticles(now){
  if(!particles.length)return;
  particles=particles.filter(p=>{
    const a=now-p.start;
    if(a<0)return true;
    if(p.n){
      if(a>.89)return false;
      const t=a/.89,x=p.x+p.dir*(sin(5.5*t)*12+26*t),y=p.y-119*t;
      let s=p.size*clamp(t*9)*min(1,2.1-2.1*t);
      c.globalAlpha=clamp((1-t)*3);
      let rot=p.dir*(.16+.2*cos(5.5*t));
      note(x,y+3,s,ink,rot,p.n===2);note(x,y,s,p.color,rot,p.n===2);
      glint(x-17*p.dir,y-9,6*s,cream)
    }else{
      let h=a*(p.vy-356*a);
      if(h<0)return false;
      c.globalAlpha=clamp((.55-a)*4);
      oval(p.x+p.vx*a,p.y-h,p.size,p.size*1.35,p.color,null,0,p.vx*.008)
    }
    c.globalAlpha=1;
    return true
  });
}
function moonSong(){
  const now=nowSec();
  if(now-moonAt<1.6||!wake())return;
  moonAt=now;fastUntil=now+4;
  const melody=[4,5,6,7,0,1,2,3,2,0,1,7,6,0,2];
  cascade=[];stars=[];
  melody.forEach((i,j)=>{
    let t=j*.107;
    live.sing(i,live.ctx.currentTime+t,.61,j>11?12:0);
    cascade.push({at:now+t,i})
  });
  for(let i=0;i<19;i++)stars.push([Math.random()*W,Math.random()*water*.44,Math.random()*1.8,Math.random()*4+3])
}
function drawMoon(now){
  let a=now-moonAt;
  if(moonOver||a<3)halo(moonX,moonY,88,'#fff9cf',.3);
  if(a<3||moonOver){
    place(moonX,moonY,narrow?.92:1);
    c.globalAlpha=a<3?clamp(min(1,a*8,3-a)*1.5):.75;
    oval(-27,6,7,4.6,'#ffa290');oval(27,6,7,4.6,'#ffa290');
    path('M-25 -5 Q-19 -14 -13 -5 M13 -5 Q19 -14 25 -5 M-8 5 Q0 16 8 5',null,'#935331',3.3);
    pop()
  }
  if(reduced.matches||a>3.1)return;
  for(let [x,y,start,r] of stars){
    let u=(a-start)*1.25;if(u<=0||u>=1)continue;
    let xx=x+u*W*.27,yy=y+u*117;
    for(let i=0;i<22;i++){
      let f=i/22;c.globalAlpha=(1-f)*sin(u*PI)*.74;
      dot(xx-f*W*.12,yy-f*52,r*.52*(1-f),cream)
    }
    c.globalAlpha=sin(u*PI);glint(xx,yy,r*1.67,'#fff8c2',.81,a);
  }
  c.globalAlpha=1
}
function paint(now){
  c.clearRect(0,0,W,H);
  let t=reduced.matches?0:now;
  syncSteps(now);
  while(cascade.length&&cascade[0].at<=now){let e=cascade.shift();if(now-e.at<.3)animateNote(cast[e.i],.81,now)}
  ambient(t);drawMoon(now);
  for(const f of cast){
    let highlight=(mouseIndex===f.i||pads[f.i].matches(':focus-visible'))?1:0;
    f.hover+=(highlight-f.hover)*.34;
    drawFrog(f,t,now)
  }
  drawParticles(now)
}
function animate(ms){
  requestAnimationFrame(animate);
  if(!visible)return;
  const now=ms*.001;
  let gap=now<fastUntil||playing?.014:reduced.matches?.12:.033;
  if(now-lastPaint<gap-.001)return;
  lastPaint=now;paint(now)
}
/* A captured pointer can glide across the whole instrument. Separate pointers
   and keyboard keys can hold the same frog without cutting each other off. */
const touches=new Map(),held=new Set();
function finger(id,i){
  const before=touches.get(id);
  if(before===i)return;
  if(before!==undefined)cast[before].down=max(0,cast[before].down-1);
  if(i===undefined){touches.delete(id);return}
  touches.set(id,i);cast[i].down++;liveNote(cast[i])
}
function updateLook(e){
  const b=targets.getBoundingClientRect();
  look={x:W*(e.clientX-b.left)/b.width,y:H*(e.clientY-b.top)/b.height,active:true};
}
function atPoint(x,y){
  let el=document.elementFromPoint(x,y);
  let i=el?.dataset.frog;
  return i===undefined?undefined:Number(i)
}
targets.addEventListener('pointermove',e=>{
  updateLook(e);
  let i=atPoint(e.clientX,e.clientY);
  if(e.pointerType!=='touch'){
    let next=i??-1;if(next!==mouseIndex)fastUntil=nowSec()+.32;
    mouseIndex=next;moonOver=e.target===moonButton
  }
  if(held.has(e.pointerId))finger(e.pointerId,i)
});
targets.addEventListener('pointerleave',()=>{mouseIndex=-1;look.active=false;moonOver=false});
targets.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target===moonButton)return;
  const i=e.target.dataset.frog;
  if(i===undefined)return;
  e.preventDefault();updateLook(e);
  e.target.setPointerCapture(e.pointerId);held.add(e.pointerId);
  finger(e.pointerId,Number(i))
});
function release(e){
  if(!held.has(e.pointerId))return;
  finger(e.pointerId);held.delete(e.pointerId);
  if(e.pointerType==='touch')look.active=false
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])targets.addEventListener(type,release);
moonButton.onclick=moonSong;
pads.forEach((b,i)=>b.onclick=e=>{if(!e.detail)liveNote(cast[i])});
let tabFocus=false;
document.addEventListener('pointerdown',()=>tabFocus=false,true);
window.addEventListener('keydown',e=>{
  if(e.key==='Tab')tabFocus=true;
  if(e.isComposing)return;
  if(e.key==='Escape'){closeBubbles();return}
  if($('guide').open)return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    if(!e.repeat&&!e.shiftKey&&historyBySong.get(song)?.length){e.preventDefault();undo()}return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Space'||e.key===' '){
    if(tabFocus&&e.target.matches('button,input'))return;
    e.preventDefault();if(!e.repeat)togglePlay();return
  }
  if(e.repeat)return;
  if(e.key==='?'){help();return}
  if(e.key.toUpperCase()==='M'){toggleMute();return}
  const i=keys.indexOf(e.key.toUpperCase());
  if(i>=0){e.preventDefault();finger('k'+(e.code||e.key.toUpperCase()),i)}
});
window.addEventListener('keyup',e=>finger('k'+(e.code||e.key.toUpperCase())));
function releaseAll(){held.clear();touches.clear();stroke=null;cast.forEach(f=>f.down=0);mouseIndex=-1;look.active=false;moonOver=false}
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){releaseAll();if(playing)stop();restOutput()}
});
if('IntersectionObserver' in window)new IntersectionObserver(items=>visible=items[0].isIntersecting).observe($('box'));
let lastWidth=0,lastBox=0;
function resize(){
  let width=$('pond').clientWidth;
  if(!width||(lastWidth===width&&lastBox===$('box').clientWidth))return;
  lastBox=$('box').clientWidth;
  lastWidth=width;prepare();positionButtons();
  if(editing&&split!==(lastBox<=860))rebuildGrid()
}
resize();
new ResizeObserver(resize).observe($('pond'));
selectTrack(0);
requestAnimationFrame(animate);
// Warm the sample bank without starting an audio output device.
function warm(){
  if(!bank&&window.OfflineAudioContext){
    try{bank=makeBank(new OfflineAudioContext(1,1,44100))}catch{}
  }
}
if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1500});
else setTimeout(warm,180);
