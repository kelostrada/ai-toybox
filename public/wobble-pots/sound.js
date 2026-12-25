/* Each touch excites a few modes of a clay vessel. No playback or samples. */
(function(W) {
  'use strict';
  let ctx,bus,level,foam,off=false;
  // A short puff of air for clay slip, bristles and skidding feet.
  function hiss(hz,length=.16,gain=.056,delay=0) {
    if(!ctx||off)return;
    if(!foam){
      foam=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.54),ctx.sampleRate);
      const data=foam.getChannelData(0);
      for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
    }
    const start=ctx.currentTime+delay;
    const o=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    o.buffer=foam;f.type='bandpass';f.Q.value=1.6;
    f.frequency.setValueAtTime(hz,start);
    f.frequency.exponentialRampToValueAtTime(hz*.56,start+length);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(gain,start+.01);
    g.gain.exponentialRampToValueAtTime(.0001,start+length);
    o.connect(f);f.connect(g);g.connect(bus);o.start(start);o.stop(start+length);
  }
  const scale=[0,2,4,7,9],hz=n=>164.81*Math.pow(2,(scale[(n%5+5)%5]+12*Math.floor(n/5))/12);
  function unlock(mute=false) {
    off=mute;
    if(!ctx && !mute) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{ctx=new Context()}catch{return}
      level=ctx.createGain();level.gain.value=.64;
      bus=ctx.createDynamicsCompressor();bus.threshold.value=-16;bus.ratio.value=5;
      bus.connect(level);level.connect(ctx.destination);
    }
    if(!ctx)return;
    if(ctx.state!=='running'&&!mute)ctx.resume().catch(()=>{});
    level.gain.setTargetAtTime(mute?0:.64,ctx.currentTime,.015);
  }
  function partial(freq,duration,volume,sweep=1,delay=0,attack=.011,type='sine'){
    if(!ctx||off||ctx.state==='closed')return;
    const time=ctx.currentTime+delay;
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq*sweep,time);
    o.frequency.exponentialRampToValueAtTime(freq,time+duration*.33);
    g.gain.setValueAtTime(.0001,time);
    g.gain.exponentialRampToValueAtTime(volume,time+attack);
    g.gain.exponentialRampToValueAtTime(.0001,time+duration);
    o.connect(g);g.connect(bus);o.start(time);o.stop(time+duration+.01);
  }
  function note(p,n=0,delay=0) {
    const {neck,step,breath}=W.voice(p),f=hz(step+n);
    partial(f,.58+breath,.28,.89+neck*.08,delay,.026);
    partial(f*2,.48+breath,.088,.96,delay,.032);
    partial(f*(2.86+neck*.16),.32,.048,1,delay);
    partial(f*.51,.13,.06,1.8,delay);
    partial(f*4.18,.117,.027,1.019,delay);
    if(p.feet)hiss(960,.091,.07,delay+.025);
  }
  function pop(n=2,delay=0) {
    partial(hz(n),.21,.17,.48,delay);
    partial(hz(n)*1.99,.23,.069,.71,delay+.02);
  }
  function thud(weight,delay=0){
    partial(117-weight*46,.22,.209,1.67,delay);
    hiss(750,.14,.12,delay);
  }
  function chime(n,delay=0) {
    const f=hz(5+n);
    for(const [ratio,gain,len] of [[1,.13,1.26],[2.013,.044,.84],[3.32,.014,.39]])
      partial(f*ratio,len,gain,1.002,delay,.005);
  }
  function chirp(n) {
    for(let i=0;i<3;i++){
      const f=hz(11+i+n);
      partial(f,.152,.058,1.31,i*.104,.018);
      partial(f*1.98,.089,.022,.81,i*.104);
    }
  }
  function meow(){
    for(let i=1;i<=3;i++){
      partial(420*i,.236,.1/i,.58,0,.043);
      partial(244*i,.41,.098/i,1.74,.148,.055);
    }
    hiss(560,.48,.12,.16);
  }
  function brush(t,n){
    hiss(700+1500*t,.23,.09);
    partial(140+t*320+n*12,.18,.062,.76,0,.026,'triangle');
    partial(440+470*t,.12,.028,1.4);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden)ctx.suspend().catch(()=>{});
    else if(!off)ctx.resume().catch(()=>{});
  });
  W.audio={unlock,note,pop,brush,hz,thud,chime,hiss,chirp,meow};
})(Pots);
