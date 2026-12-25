// Run the real scripts with a silent, non-rendering host. No browser, device
// or network access. Only selected animation frames issue drawing commands.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInContext, createContext } from 'node:vm';
const site = new URL('../../public/whale-mail/', import.meta.url);
const file = path => readFileSync(new URL(path,site),'utf8');
const read = file('index.html');
const noop=()=>{};
function finite(...args) {
  for (const x of args) if (typeof x==='number') assert(Number.isFinite(x));
}
function gradient(...args) {
  finite(...args);
  return {addColorStop(n,c){finite(n);assert.equal(typeof c,'string')}};
}
const ctx={
  globalAlpha:1, createLinearGradient:gradient,createRadialGradient:gradient,
  beginPath:noop,moveTo:finite,lineTo:finite,bezierCurveTo:finite,arc:finite,ellipse:finite,
  save:noop,restore:noop,stroke:noop,fill:noop,clearRect:finite,fillRect:finite,
  rect:finite,strokeRect:finite,drawImage:finite,setTransform:finite,translate:finite,scale:finite,rotate:finite
};
function node(){
  const handlers={};
  return {style:{},classList:{add:noop,remove:noop},getContext:()=>ctx,
    appendChild(n){n.parentElement=this},setAttribute(k,v){this[k]=v},
    addEventListener(k,f){handlers[k]=f},emit(k,e){handlers[k](e)}};
}
let notes=0;
function audioNode(){
  const parameter={setValueAtTime:finite,linearRampToValueAtTime:finite,exponentialRampToValueAtTime:finite,setTargetAtTime:finite};
  return {frequency:parameter,gain:parameter,delayTime:parameter,threshold:parameter,ratio:parameter,pan:parameter,
    connect:noop,start(){notes++},stop:finite};
}
class SilentAudio{
  state='running';currentTime=1;sampleRate=200;destination={};
  createGain=audioNode;createDynamicsCompressor=audioNode;createOscillator=audioNode;
  createBiquadFilter=audioNode;createBufferSource=audioNode;createDelay=audioNode;createStereoPanner=audioNode;
  createBuffer(){return {getChannelData:()=>new Float32Array(10)}}
  resume(){return Promise.resolve()}
}
const elements=Object.fromEntries([...read.matchAll(/ id="(\w+)"/g)].map(([,id])=>[id,node()]));
const document={...node(),documentElement:{},getElementById:id=>elements[id],createElement:node};
const env=createContext({URLSearchParams,location:{search:''},navigator:{language:'en'},document,window:{...node(),AudioContext:SilentAudio},
  innerWidth:1440,innerHeight:900,devicePixelRatio:2,Image:class {naturalWidth=1457},
  Path2D:class {},requestAnimationFrame:noop,matchMedia:()=>({matches:false})});
const run=code=>runInContext(code,env);
for (const [,path] of read.matchAll(/<script src="([\w.]+)\?v=[^"]+"/g))
  runInContext(file(path),env,{filename:path});
assert.equal(run('ids.length'),6);
function pointer(type,x,y){
  elements.reef.emit(type,{clientX:x,clientY:y,pointerId:1,button:0})
}
function tap(p){
  const [x,y]=run('['+p+'.x,'+p+'.y]');
  pointer('pointerdown',x,y);pointer('pointerup',x,y)
}
// Skip the spaces between significant events, without rendering a movie.
function step(dt){run('T+='+dt+';position();advanceMail('+Math.min(.04,dt)+')')}
function delivery(id){
  tap('cast.'+id);
  assert.equal(run('mail.at(-1)?.id'),id);
  step(.03);step(.24);run('paint()');step(.25);step(1);
  assert.equal(run('mail[0].leg'),'out');
  const [x,y]=run('[mail[0].x,mail[0].y]');
  pointer('pointerdown',x-24,y);pointer('pointermove',x+48,y+4);pointer('pointerup',x+48,y+4);
  assert.ok(run('Math.abs(mail[0].vx)+Math.abs(mail[0].vy)>0'));
  step(1.11);assert.equal(run('mail[0].leg'),'open');
  step(.9);step(.88);run('paint()');
  assert.equal(run('mail[0].leg'),'back');
  step(1);assert.equal(run('mail.length'),0);
}
run('frame(0)');assert.equal(notes,0);
tap('counter(2)');assert.equal(run('post.pic'),2);
delivery('crab');assert.equal(run('cast.crab.pic'),2);
delivery('crab');assert.equal(run('cast.crab.n'),2);
delivery('turtle');delivery('jelly');delivery('puffer');
assert.equal(run('show.photos.length'),5);
delivery('shrimp');delivery('whale');
assert.equal(run('show.photos.length'),7);
assert.ok(notes>0);
elements.sound.emit('click');const before=notes;
tap('counter(1)');assert.equal(notes,before);
elements.lang.emit('click');assert.equal(document.documentElement.lang,'pl');
elements.quiet.emit('click');assert.ok(run('quiet'));
elements.reset.emit('click');assert.ok(run('!quiet && muted && pl && !album.length && !mail.length'));
for (const [w,h] of [[390,844],[844,390],[320,568],[768,1024],[1180,820]]){
  env.innerWidth=w;env.innerHeight=h;run('fit();reset();paint()');
  for(const id of run('ids'))assert.equal(run('hit(cast.'+id+'.x,cast.'+id+'.y)'),id,w+' '+id);
  for(let i=0;i<4;i++)assert.equal(run('hit(counter('+i+').x,counter('+i+').y)'),'stamp'+i);
}
tap('cast.turtle');tap('cast.puffer');assert.equal(run('mail.length'),2);
elements.reset.emit('click');assert.equal(run('mail.length'),0);
// The very first frame of a reply is directly over the addressee.
tap('cast.crab');step(.03);step(.49);step(2.1);step(.66);step(.01);
assert.equal(run('mail[0].leg'),'back');
tap('cast.crab');assert.equal(run('mail[1].id'),'crab');
console.log('Whale Mail passed the silent script, interaction and layout checks.');
