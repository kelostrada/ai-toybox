/* A little music box. No recorded loop: each pin plays its own colour of
   glass, and the distance between pins is the child's choice. */
'use strict';
const Chimes = (() => {
  let ac, bus, enabled=true;
  const scale=[0,2,4,7,9];
  function wake() {
    if(!enabled) return;
    if(!ac) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) return;
      ac=new Context();
      bus=ac.createGain(); bus.gain.value=.58;
      const limit=ac.createDynamicsCompressor();
      limit.threshold.value=-16; limit.ratio.value=5;
      bus.connect(limit); limit.connect(ac.destination);
      const echo=ac.createDelay(), send=ac.createGain();
      echo.delayTime.value=.27; send.gain.value=.18;
      bus.connect(echo); echo.connect(send); send.connect(limit);
    }
    if(ac.state!=='running') ac.resume().catch(()=>{});
  }
  function note(key,amp=.14,delay=0,kind=0,bend=0) {
    if(!enabled || !ac || ac.state!=='running') return;
    const t=ac.currentTime+.006+delay;
    const freq=220*2**(Math.floor(key/5)+scale[(key%5+5)%5]/12);
    const length=[1.45,.54,1.08,.87,1.8,1.27][kind];
    for(let i=0;i<2;i++) {
      const oscillator=ac.createOscillator(), envelope=ac.createGain();
      const f=freq*(i?[3.01,2,4.01,2,3.98,2.01][kind]:1);
      oscillator.frequency.setValueAtTime(f*(1+bend),t);
      oscillator.frequency.exponentialRampToValueAtTime(f,t+.1);
      const a=amp*(i?.19:1), end=t+length*(i?.49:1);
      envelope.gain.setValueAtTime(0,t);
      envelope.gain.linearRampToValueAtTime(a,t+(kind===5?.048:.009));
      envelope.gain.exponentialRampToValueAtTime(.0001,end);
      oscillator.connect(envelope); envelope.connect(bus);
      oscillator.start(t); oscillator.stop(end+.02);
    }
  }
  function toggle(value) {
    enabled=value;
    if(enabled) wake();
    if(ac) bus.gain.setTargetAtTime(enabled?.58:0,ac.currentTime,.015);
  }
  function nap() { if(ac && ac.state==='running') ac.suspend().catch(()=>{}); }
  return {wake,note,toggle,nap,get enabled(){return enabled;}};
})();
