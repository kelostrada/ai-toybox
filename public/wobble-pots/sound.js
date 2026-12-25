/* Each touch excites a few modes of a clay vessel. No playback or samples. */
(function(W) {
  'use strict';
  let ctx,bus,level,off=false;
  const scale=[0,2,4,7,9],hz=n=>164.81*Math.pow(2,(scale[(n%5+5)%5]+12*Math.floor(n/5))/12);
  function unlock(mute=false) {
    off=mute;
    if(!ctx && !mute) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      ctx=new Context();
      level=ctx.createGain();level.gain.value=.64;
      bus=ctx.createDynamicsCompressor();bus.threshold.value=-16;bus.ratio.value=5;
      bus.connect(level);level.connect(ctx.destination);
    }
    if(!ctx)return;
    if(ctx.state!=='running'&&!mute)ctx.resume().catch(()=>{});
    level.gain.setTargetAtTime(mute?0:.64,ctx.currentTime,.015);
  }
  function partial(freq,duration,volume,sweep=1,delay=0,attack=.011,type='sine'){
    if(!ctx||off||ctx.state!=='running')return;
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
  }
  function pop(n=2,delay=0) {
    partial(hz(n),.21,.17,.48,delay);
    partial(hz(n)*1.99,.23,.069,.71,delay+.02);
  }
  function brush(t,n){
    partial(140+t*320+n*12,.18,.062,.76,0,.026,'triangle');
    partial(440+470*t,.12,.028,1.4);
  }
  W.audio={unlock,note,pop,brush,hz};
})(Pots);
