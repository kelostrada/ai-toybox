// Short, gesture-driven Web Audio voices. No samples or backing track.
(function(G){
  'use strict';
  let ctx, output, mix, hiss, muted=false;
  const scale=[0,2,4,7,9],voices=new Set();
  const hz=n=>130.813*2**(Math.floor(n/5)+scale[(n%5+5)%5]/12);
  function silence(){
    if(!ctx)return;
    for(const node of voices) node.stop();
    voices.clear();
  }
  function unlock(){
    if(muted)return;
    try {
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio();
        output=ctx.createGain(); output.gain.value=.56;
        mix=ctx.createDynamicsCompressor();
        mix.threshold.value=-16; mix.knee.value=8; mix.ratio.value=7;
        mix.connect(output).connect(ctx.destination);
        const delay=ctx.createDelay(),echo=ctx.createGain();
        delay.delayTime.value=.146; echo.gain.value=.12;
        mix.connect(delay).connect(echo).connect(output);
        hiss=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate);
        const data=hiss.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    }catch{ muted=true; }
  }
  function mute(on){
    muted=on;
    if(ctx)output.gain.setTargetAtTime(on?0:.56,ctx.currentTime,.018);
    if(on)silence();
    else unlock();
  }
  function play(kind,n=0,v=1){
    if(muted||!ctx||!mix||document.hidden||voices.size>60)return;
    const time=ctx.currentTime+.004, f=hz(n);
    function tone(wave,f0,f1,len,amp,attack=.011,lag=0,cut=0){
      const start=time+lag,end=start+len;
      const osc=wave==='dust'?ctx.createBufferSource():ctx.createOscillator(),gain=ctx.createGain();
      if(wave==='dust')osc.buffer=hiss;
      else{
        osc.type=wave;
        osc.frequency.setValueAtTime(f0,start);
        osc.frequency.exponentialRampToValueAtTime(f1,start+Math.min(.11,len*.5));
      }
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.linearRampToValueAtTime(amp*v,start+attack);
      gain.gain.exponentialRampToValueAtTime(.0001,end);
      if(cut){
        const filter=ctx.createBiquadFilter();
        filter.type=wave==='dust'?'bandpass':'lowpass';
        filter.frequency.value=cut;
        osc.connect(filter).connect(gain);
      }else osc.connect(gain);
      gain.connect(mix); voices.add(osc);
      osc.onended=()=>voices.delete(osc);
      osc.start(start); osc.stop(end+.004);
    }
    switch(kind){
      case 0: // puff of low brass
        tone('sawtooth',f*.44,f*.5,.65,.16,.042,0,f*2.7);
        tone('sine',f*.53,f*.5,.63,.24,.036);
        tone('triangle',f*1.1,f,.41,.13,.021);
        break;
      case 1:
        tone('triangle',f*1.75,f*2,.4,.18,.013);
        tone('sine',f*4.25,f*4,.28,.05);
        break;
      case 2:
        tone('sine',f*2.69,f*3,.41,.115,.032);
        tone('dust',0,0,.2,.04,.018,0,f*3);
        break;
      case 3:
        for(let i=1;i<=3;i++)tone('sine',f*i*1.98,f*i*2,.8/i,.125/(i*i),.009);
        break;
      case 4: play(0,n,v); break;
      case 5:
        tone('sawtooth',f*(n%2?.72:1.27),f,.58,.104,.04,0,f*4);
        tone('sine',f*1.22,f,.6,.16,.033);
        break;
      case 6:
        tone('sine',n%2?343:220,n%2?144:82,.28,.28,.004);
        tone('dust',0,0,.136,.14,.003,0,n%2?1440:640);
        break;
      case 'water':
        tone('sine',f*.84,f*2.65,.23,.118,.008);
        tone('sine',f*3.1,f*3,.16,.04,.005,.04);
        break;
      case 'dig':
        tone('dust',0,0,.12,.17,.005,0,500+f*2);
        tone('triangle',f,.5*f,.09,.07,.008);
        break;
    }
  }
  G.sound={unlock,mute,play,silence};
})(globalThis.RT);
