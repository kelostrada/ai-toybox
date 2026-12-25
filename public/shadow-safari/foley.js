/* Each touch has its own moving air, felt or brass. No audio context before
   the first gesture. A single damped bus keeps a whole handful of taps soft. */
(() => {
  'use strict';
  let ctx,bus,hiss,quiet=false,pan=0;
  function unlock() {
    if (quiet) return;
    try {
      if (!ctx) {
        ctx=new AudioContext();
        bus=ctx.createGain(); bus.gain.value=.49;
        const cushion=ctx.createDynamicsCompressor();
        cushion.threshold.value=-16; cushion.ratio.value=7; cushion.knee.value=9;
        cushion.attack.value=.004; cushion.release.value=.13;
        bus.connect(cushion);cushion.connect(ctx.destination);
        hiss=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.6),ctx.sampleRate);
        const data=hiss.getChannelData(0);
        for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      }
      if(ctx.state !== 'running') ctx.resume().catch(()=>{});
    } catch { /* The stage is also playable without audio. */ }
  }
  function play(node,src,t,dur,volume) {
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
    node.connect(gain);
    if(pan && ctx.createStereoPanner){
      const lr=ctx.createStereoPanner();lr.pan.value=pan;gain.connect(lr);lr.connect(bus);
    } else gain.connect(bus);
    src.start(t);src.stop(t+dur+.01);
  }
  function pip(hz,to,dur,volume=.18,delay=0,kind='sine') {
    const t=ctx.currentTime+delay, osc=ctx.createOscillator();
    osc.type=kind;
    osc.frequency.setValueAtTime(hz,t); osc.frequency.exponentialRampToValueAtTime(to,t+dur*.78);
    play(osc,osc,t,dur,volume);
  }
  function breath(hz,to,dur,volume,delay=0) {
    const t=ctx.currentTime+delay,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=hiss; filter.type='bandpass';filter.Q.value=.85;
    filter.frequency.setValueAtTime(hz,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+dur);
    src.connect(filter);play(filter,src,t,dur,volume);
  }
  function effect(id,j=0,x=.5) {
    if(!hiss || quiet || document.hidden)return;
    const k=1+(j%4)*.06;
    pan=(x-.5)*1.12;
    if(id===0) {
      // Running a thumb along a comb.
      for(let i=0;i<6;i++) pip(440*k+i*81,187*k+i*66,.08,.105,i*.022,'triangle');
      pip(183*k,61,.19,.31,.16);breath(980,327,.11,.25,.16);
    }
    if(id===1) {
      pip(250,820*k,.18); pip(480,1390*k,.2,.11,.13);
      breath(1400,240,.29,.17,.22);pip(173,70,.2,.27,.25);
    }
    if(id===2) {
      pip(1337,1282,.46,.075);pip(2600,2619,.21,.03);
      pip(159,335*k,.51,.23,.05,'triangle');pip(315,672*k,.46,.09,.07,'triangle');
      pip(343*k,210,.39,.2,.34,'triangle');breath(800,335,.41,.13,.32);
    }
    if(id===3) {
      breath(423,3214,.49,.21);
      for(let i=0;i<6;i++) pip(580+i*90,890+i*130,.28,.085,i*.045);
    }
    if(id===4) { pip(430,104,.5,.26);pip(173,533,.26,.23,.28);breath(810,273,.44,.28); }
    if(id==='pop') pip(326*k,1030*k,.15,.13);
    if(id==='lamp') {
      const bell=490+42*j;
      pip(bell,bell*.995,.74,.15);pip(2.61*bell,2.6*bell,.42,.045);pip(bell*.5,bell*.5,.34,.07);
    }
    if(id==='tap') { pip(145,57,.29,.41);pip(310,96,.07,.17,0,'triangle');breath(900,240,.17,.22); }
    if(id==='flit') for(let i=0;i<3;i++) pip(707,1704,.1,.07,.097*i);
    if(id==='puff') {breath(650,209,.41,.37);pip(221,76,.17,.23);}
    if(id==='zip') {breath(1430,720,.44,.21);for(let i=0;i<8;i++) pip(180+i*42,90+i*37,.08,.102,i*.032,'triangle');}
    if(id==='squeak') {pip(761,1692*k,.16,.098);pip(1347*k,924,.18,.08,.12);}
  }
  function mute(v) {
    quiet=v;
    if(bus) bus.gain.setTargetAtTime(v?0:.49,ctx.currentTime,.01);
    if (!v) { unlock();effect('lamp'); }
  }
  Fort.foley={unlock,mute,effect};
})();
