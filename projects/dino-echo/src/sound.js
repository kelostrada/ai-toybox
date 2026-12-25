// Touch-driven foley. No recordings, steady beat or backing track.
const sound=(()=>{
  let ac,out,noise,muted=false,serial=0;
  function enable(){
    if(!window.AudioContext&&!window.webkitAudioContext)return;
    try{
      if(!ac){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        const limiter=ac.createDynamicsCompressor();
        limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;
        limiter.attack.value=.003;limiter.release.value=.15;
        limiter.connect(ac.destination);
        out=ac.createGain();out.gain.value=muted?0:.78;out.connect(limiter);
        noise=ac.createBuffer(1,ac.sampleRate*.65,ac.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=random()*2-1;
        const prime=ac.createBufferSource();
        prime.buffer=ac.createBuffer(1,1,ac.sampleRate);prime.connect(out);prime.start();
      }
      if(ac.state!=='running')ac.resume().catch(()=>{});
    }catch{}
  }
  function volume(mute){
    muted=mute;
    if(out)out.gain.setTargetAtTime(mute?0:.78,ac.currentTime,.014)
  }
  function voice(hz,to,dur,vol,x=.5,wait=0,type='sine',attack=.009){
    if(!ac||muted||!out)return;
    const t=ac.currentTime+wait;
    const v=ac.createGain(),p=v.gain;
    p.setValueAtTime(.00001,t);p.exponentialRampToValueAtTime(max(.0001,vol),t+attack);
    p.exponentialRampToValueAtTime(.00001,t+dur);
    if(ac.createStereoPanner){
      const pan=ac.createStereoPanner();pan.pan.value=clamp(x*1.25-.625,-1,1);v.connect(pan);pan.connect(out)
    }else v.connect(out);
    if(type==='air'){
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';
      src.buffer=noise;filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur);
      src.connect(filter);filter.connect(v);src.start(t);src.stop(t+dur);
    }else{
      const osc=ac.createOscillator();osc.type=type;
      osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur*.54);
      osc.connect(v);osc.start(t);osc.stop(t+dur+.02);
    }
  }
  // The pitches share a pentatonic set. Each animal has its own resonances.
  const scale=[196,220,261.63,329.63,392,440,523.25,659.26,784,880,1046.5];
  function chirp(i,type,x,g=1){
    const freq=scale[[3,0,2,6,5][i]+type];
    const f=freq*(i===0?1.06:i===2?.75:i===3?1.25:1);
    voice(f*.78,f*1.07,.38,.20*g,x);
    voice(f*1.83,f*2,.22,.047*g,x,0,'triangle');
    if(i===2)voice(f*3,f*1.5,.20,.062*g,x,.07);
    if(i===0||type===2)voice(f*1.8,f*1.36,.25,.079*g,x,.133);
    if(type===1)voice(f,f*2.7,.45,.074*g,x,.025,'sine',.04);
  }
  function step(x,g=1){
    voice(137,46,.55,.44*g,x,0,'sine',.005);
    voice(280,76,.28,.13*g,x,0,'triangle');
    voice(1100,110,.31,.25*g,x,0,'air');
    voice(740,152,.24,.055*g,x,.068,'air');
  }
  function plip(ix,x=.5,g=1){
    const f=scale[clamp(ix,0,10)];
    voice(f*.95,f,.54,.11*g,x);
    voice(f*2.5,f*2,.21,.03*g,x);
  }
  function bubbles(x,g=1){
    for(let i=0;i<4;i++){const f=rnd(220,650);voice(f,f*2.5,.16,g*.065,x,i*.035)}
  }
  function hush(){
    if(!ac||!out)return;
    const old=out;
    old.gain.cancelScheduledValues(ac.currentTime);old.gain.setTargetAtTime(0,ac.currentTime,.015);
    const id=++serial;
    setTimeout(()=>{if(id===serial)volume(muted)},100);
  }
  return {enable,volume,chirp,plip,bubbles,step,hush,voice,get muted(){return muted}};
})();
