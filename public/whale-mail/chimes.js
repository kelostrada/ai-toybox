// Short, gesture-driven voices. The graph wakes on a real gesture, including
// touchend on iOS, and can be resumed again after an interruption.
'use strict';
const audio=(()=>{
 let ac,out,voice,noise,muted=false,quiet=false,unlocked=false;
 const tones=[196,220,261.626,329.628,392,440,523.251,659.255,783.991,880,1046.5,1318.51,1567.98];
 function gain(){
  if(!ac)return;
  out.gain.setTargetAtTime(muted?0:quiet?.26:.64,ac.currentTime,.015)
 }
 function start(){
  if(!ac){
   try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    out=ac.createGain();out.gain.value=0;gain();
    const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;
    voice=ac.createGain();voice.connect(out);out.connect(limiter);limiter.connect(ac.destination);
    const echo=ac.createDelay(.6),damp=ac.createBiquadFilter(),send=ac.createGain();
    echo.delayTime.value=.218;damp.frequency.value=1650;send.gain.value=.18;
    voice.connect(echo);echo.connect(damp);damp.connect(send);send.connect(out);send.connect(echo);
    noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=random()*2-1;
   }catch{return}
  }
  if(!unlocked||ac.state!=='running'){
   ac.resume().catch(()=>{});
   const tick=ac.createBufferSource();tick.buffer=ac.createBuffer(1,1,ac.sampleRate);
   tick.connect(out);tick.start(0);unlocked=ac.state==='running'
  }
 }
 function tone(f,end,level,duration,x,delay=0,wave='sine',attack=.008){
  if(!ac||muted||document.hidden||!voice)return;
  const at=ac.currentTime+delay;
  let src;
  if(wave==='noise'){
   src=ac.createBufferSource();src.buffer=noise;
   const filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=f;
   filter.frequency.exponentialRampToValueAtTime(end,at+duration);src.connect(filter);envelope(filter);
  }else{
   src=ac.createOscillator();src.type=wave;src.frequency.setValueAtTime(f,at);src.frequency.exponentialRampToValueAtTime(end,at+duration*.82);
   envelope(src);
  }
  function envelope(node){
   const env=ac.createGain();env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(level,at+attack);
   env.gain.exponentialRampToValueAtTime(.0001,at+duration);
   node.connect(env);
   if(ac.createStereoPanner){
    const pan=ac.createStereoPanner();pan.pan.value=clamp(x/W*1.35-.675,-1,1);env.connect(pan);pan.connect(voice)
   }else env.connect(voice)
  }
  src.start(at);src.stop(at+duration+.02)
 }
 function pluck(n,x,v=1,d=0){
  const f=tones[n%tones.length];tone(f*1.008,f,.17*v,.93,x,d);tone(f*2,f*1.995,.046*v,.49,x,d,'sine',.003);
  tone(1900,380,.062*v,.08,x,d,'noise');
 }
 function pop(x,n=4,v=1){const f=tones[n];tone(f*.65,f*2.35,.2*v,.165,x);tone(1600,3700,.07*v,.09,x,0,'noise')}
 function stamp(x){tone(190,71,.34,.18,x,.005,'triangle');tone(3500,400,.23,.13,x,0,'noise');tone(915,590,.06,.072,x,.057)}
 function call(x){
  tone(104,165,.16,2.1,x,0,'sine',.34);tone(209,330,.05,1.9,x,0,'sine',.27);
  tone(196,101,.15,2.2,x,1.08,'sine',.31);tone(1200,240,.12,.43,x,.06,'noise',.1)
 }
 function hush(){if(!ac)return;voice.gain.setTargetAtTime(0,ac.currentTime,.015);voice.gain.setTargetAtTime(1,ac.currentTime+.14,.08)}
 document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else start()});
 return {start,pop,pluck,stamp,call,hush,mute(b){muted=b;gain()},night(b){quiet=b;gain()}};
})();
