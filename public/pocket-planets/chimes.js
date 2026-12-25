/* A little music box. No recorded loop: each pin plays its own colour of
   glass, and the distance between pins is the child's choice. */
'use strict';
const Chimes = (() => {
  let ac, bus, output, noise, enabled=true;
  const scale=[0,2,4,7,9];

  function wake() {
    if(!enabled) return;
    if(!ac) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) return;
      try { ac=new Context(); } catch { return; }
      bus=ac.createGain();
      output=ac.createGain(); output.gain.value=.58;
      const limit=ac.createDynamicsCompressor();
      limit.threshold.value=-16; limit.ratio.value=5;
      bus.connect(limit); limit.connect(output); output.connect(ac.destination);
      const echo=ac.createDelay(), send=ac.createGain();
      echo.delayTime.value=.27; send.gain.value=.18;
      bus.connect(echo); echo.connect(send); send.connect(limit);
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.68),ac.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    // A note can already be queued while resume() is settling on a phone.
    if(ac.state!=='running') ac.resume().catch(()=>{});
  }
  function note(key,amp=.14,delay=0,kind=0,bend=0,pan=0) {
    if(!enabled || !ac || document.hidden) return;
    const t=ac.currentTime+.006+delay;
    const freq=220*2**(Math.floor(key/5)+scale[(key%5+5)%5]/12);
    const length=[1.45,.54,1.08,.87,1.8,1.27][kind];
    let out=bus;
    if(pan && ac.createStereoPanner) {
      out=ac.createStereoPanner();out.pan.value=pan*.54;out.connect(bus);
    }
    for(let i=0;i<2;i++) {
      const oscillator=ac.createOscillator(), envelope=ac.createGain();
      const f=freq*(i?[3.01,2,4.01,2,3.98,2.01][kind]:1);
      oscillator.frequency.setValueAtTime(f*(1+bend),t);
      oscillator.frequency.exponentialRampToValueAtTime(f,t+.1);
      const a=amp*(i?.19:1), end=t+length*(i?.49:1);
      envelope.gain.setValueAtTime(0,t);
      envelope.gain.linearRampToValueAtTime(a,t+(kind===5?.048:.009));
      envelope.gain.exponentialRampToValueAtTime(.0001,end);
      oscillator.connect(envelope); envelope.connect(out);
      oscillator.start(t); oscillator.stop(end+.02);
    }
  }

  // An inhalation and a sneeze, the four sails, a soft gas flame. These
  // are short sweeps of the same small patch of air.
  function puff(offset,attack,duration,from,to,amount) {
    if(!enabled || !ac || document.hidden) return;
    const t=ac.currentTime+offset+.006;
    const air=ac.createBufferSource(), filter=ac.createBiquadFilter(), env=ac.createGain();
    air.buffer=noise;
    filter.type='bandpass';filter.Q.value=.76;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amount,t+attack);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    air.connect(filter);filter.connect(env);env.connect(bus);
    air.start(t);air.stop(t+duration);
  }
  function trick(k,key,action) {
    note(key,.145,0,k,k===3?-.63:-.08);
    if(k===0) {
      note(key-5,.14,.08,5,-.32);note(key+2,.12,.34,0);
    } else if(k===1) {
      puff(0,.15,.25,430,1900,.17);
      puff(.2,.013,.59,2900,290,.39);
      note(key-3,.23,.22,1,1.5);
    } else if(k===2) {
      for(let i=0;i<4;i++) {
        const d=.08+.123*i;
        puff(d,.016,.15,750,210,.17);note(key+i,.09,d,k,.03);
      }
    } else if(k===3) {
      note(key+2,.13,.18,k,-.58);note(key+3,.13,.42,k,-.5);
    } else if(k===4) {
      note(key+5,.11,.08,k,-.31);note(key+2,.1,.3,4,.03);
    } else {
      puff(0,.2,.65,160,770,.27);note(key+2,.18,.12,k,-.18);
    }
    note(key+action+1,.105,.52,k);
  }
  function toggle(value) {
    enabled=value;
    if(enabled) wake();
    if(ac) output.gain.setTargetAtTime(enabled?.58:0,ac.currentTime,.009);
  }
  function nap() { if(ac && ac.state==='running') ac.suspend().catch(()=>{}); }
  return {wake,note,trick,toggle,nap,get enabled(){return enabled;},get started(){return !!ac;}};
})();
