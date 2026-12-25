// The wheels keep time. Each pickup adds a player to a small kitchen band.
// All voices, including the little bit of steam, are synthesized locally.
(function(root) {
'use strict';
let ac,bus,limiter,echo,noise,silent,muted=false;
const voices=new Set();
const Hz=m=>440*2**((m-69)/12);
const scale=[48,50,52,55,57,60,62,64,67,69,72,74,76,79,81,84];
const pitch=n=>Hz(scale[Math.max(0,Math.min(15,n))]);
const pluck=[1,.43,.12,.046,.017],cup=[1,.21,.115,.045],flute=[1,.13,.04],wood=[1,.38,.09],felt=[1,.31,.16,.08];
function session(){
  try { if(navigator.audioSession) navigator.audioSession.type='playback'; } catch(_){}
  // Older iOS treats Web Audio alone as a sound effect. Give it a silent
  // inline media session while the page is actively playing.
  if(!navigator.audioSession && /iPhone|iPad|iPod/.test(navigator.userAgent) && !silent){
    const wav=new Uint8Array(8044),v=new DataView(wav.buffer);
    for(const [offset,word] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
      for(let j=0;j<word.length;j++)wav[offset+j]=word.charCodeAt(j);
    for(const [i,n] of [[4,8036],[16,16],[24,8000],[28,8000],[40,8000]])v.setUint32(i,n,true);
    wav[20]=wav[22]=wav[32]=1;wav[34]=8;wav.fill(128,44);
    silent=new Audio(URL.createObjectURL(new Blob([wav],{type:'audio/wav'})));
    silent.loop=true;silent.setAttribute('playsinline','');
  }
  if(silent?.paused)silent.play().catch(()=>{});
}
function start() {
  if(muted||document.hidden)return;
  try {
    if(!ac) {
      session();
      const Context=window.AudioContext||window.webkitAudioContext;
      ac=new Context({latencyHint:'interactive'});
      bus=ac.createGain();bus.gain.value=.78;
      limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-16;limiter.knee.value=13;limiter.ratio.value=5;
      limiter.attack.value=.005;limiter.release.value=.14;
      bus.connect(limiter);limiter.connect(ac.destination);
      const delay=ac.createDelay(.4);delay.delayTime.value=.148;
      echo=ac.createGain();echo.gain.value=.127;
      const shade=ac.createBiquadFilter();shade.frequency.value=3100;
      bus.connect(shade).connect(delay).connect(echo).connect(limiter);
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
      const d=noise.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    if(silent?.paused)session();
    if(ac.state!=='running')ac.resume().catch(()=>{});
    const b=ac.createBufferSource();b.buffer=ac.createBuffer(1,1,ac.sampleRate);
    b.connect(bus);b.start();
  } catch(_) { /* A quiet railway is playable, too. */ }
}
function output(t,d,vol,pan,attack=.006) {
  const gain=ac.createGain(),v=gain.gain;
  v.value=.00001;v.setValueAtTime(.00001,t);v.linearRampToValueAtTime(vol,t+attack);
  v.exponentialRampToValueAtTime(.00003,t+d);
  if(pan&&ac.createStereoPanner){
    const lr=ac.createStereoPanner();lr.pan.value=Math.min(.76,Math.max(-.76,pan));
    gain.connect(lr).connect(bus);
  }else gain.connect(bus);
  return gain;
}
function play(source,t,d){
  voices.add(source);source.onended=()=>voices.delete(source);
  source.start(t);source.stop(t+d+.03);
}
function tone(type,n,vol=.16,pan=0,wait=0,d=.63,slide=0) {
  if(!ac||muted||document.hidden||voices.size>92)return;
  const t=ac.currentTime+.004+wait;
  const partials={cup,pluck,flute,wood,felt}[type]||pluck;
  const freq=pitch(n),attack=type==='flute'?.033:.005;
  for(let i=0;i<partials.length;i++) {
    const o=ac.createOscillator(),life=d/(1+.53*i);
    const f=freq*({cup:[1,2.63,4.14,6.17],wood:[1,2.97,4.99]}[type]?.[i]||i+1);
    o.frequency.setValueAtTime(f*(type==='flute'?.87:1.021),t);
    o.frequency.exponentialRampToValueAtTime(f,t+attack*1.35);
    if(slide)o.frequency.exponentialRampToValueAtTime(f*2**(slide/12),t+life*.59);
    o.connect(output(t,life,vol*partials[i],pan,attack));
    play(o,t,life);
  }
}
function air(vol,pan=0,wait=0,d=.21,freq=2700) {
  if(!ac||muted||document.hidden||voices.size>90)return;
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),t=ac.currentTime+.002+wait;
  src.buffer=noise;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=1.3;
  src.connect(filter).connect(output(t,d,vol,pan));
  play(src,t,d);
}
function whistle(pan=0,n=8){
  air(.14,pan,0,.47);tone('flute',n,.135,pan,0,.45,2);
  tone('flute',n+2,.129,pan,.145,.658,-1);
  tone('flute',n-1,.041,pan,.151,.616);
}
function station(i,pan,k) {
  const n=[7,9,6,8,10,5][i]+k%3;
  if(i===0){air(.16,pan,0,.49);tone('flute',n,.119,pan,.01,.58,5);}
  if(i===1){tone('cup',n,.129,pan,0,.83,-4);tone('wood',n-3,.121,pan,.23,.44,6);}
  if(i===2){air(.16,pan,0,.14,950);tone('pluck',n,.21,pan,.03,.52,8);tone('wood',n+4,.22,pan,.24,.39);}
  if(i===3){tone('felt',n,.21,pan,0,.55,-5);tone('cup',n+2,.121,pan,.12,.92);}
  if(i===4){tone('flute',n,.093,pan,0,.21,6);tone('flute',n+1,.105,pan,.1,.23,5);}
  if(i===5){tone('wood',n,.16,pan,0,.36,-5);tone('wood',n+2,.15,pan,.153,.29,-5);}
}
function wheel(k,foods,pan) {
  const i=k%16;
  if(i%4===0)tone('felt',[0,3,2,1][i/4],.101,-.12,0,.69);
  tone('wood',i%2?7:4,i%2?.026:.059,pan,0,.101,-8);
  if(i%4===2)air(.054,pan,0,.12,2150);
  if(foods.length && [1,6,9,14].includes(i))tone('pluck',foods[0]===0?6:8,.058,.33,0,.38);
  if(foods.length>1&&i%4===3)tone('cup',foods[1]===2?9:10,.039,-.2,0,.52);
  if(foods.length>2 && [2,8,12].includes(i))tone('flute',(foods[2]===4?8:7)+(i===8?1:0),.046,-.39,0,.35);
}
function clear(){
  for(const src of voices)try{src.stop();}catch(_){}
  voices.clear();
}
function mute(flag) {
  muted=flag;
  if(flag){clear();silent?.pause();}
  else start();
  if(bus)bus.gain.setTargetAtTime(flag?0:.78,ac.currentTime,.009);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clear();silent?.pause();ac?.suspend().catch(()=>{});}
  else if(ac&&!muted)start();
});
root.Kitchen={tone,air,start,mute,wheel,whistle,station,clear,get muted(){return muted;}};
})(window);
