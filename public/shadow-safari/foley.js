/* Gesture-unlocked miniature foley. Short envelopes leave room for busy fingers. */
(() => {
  'use strict';
  let ctx, bus, quiet=false;
  function unlock() {
    if (quiet) return;
    try {
      if (!ctx) {
        ctx=new AudioContext();
        bus=ctx.createGain(); bus.gain.value=.45; bus.connect(ctx.destination);
      }
      if(ctx.state !== 'running') ctx.resume().catch(()=>{});
    } catch { /* The stage is also playable without audio. */ }
  }
  function pip(hz,to,dur,volume=.18,delay=0,kind='sine') {
    if (!bus || quiet || document.hidden) return;
    const t=ctx.currentTime+delay, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=kind;
    osc.frequency.setValueAtTime(hz,t); osc.frequency.exponentialRampToValueAtTime(to,t+dur*.78);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
    osc.connect(gain);gain.connect(bus);
    osc.start(t);osc.stop(t+dur+.01);
  }
  function effect(id,j=0) {
    const k=1+(j%4)*.06;
    if(id===0) { pip(361*k,86,.18,.33,0,'triangle');pip(232*k,92,.14,.23,.162); }
    if(id===1) { pip(250,820*k,.18); pip(480,1390*k,.2,.11,.13); }
    if(id===2) {
      pip(159,335*k,.51,.23,0,'triangle'); pip(315,672*k,.46,.085,.02,'triangle');
      pip(343*k,210,.39,.2,.29,'triangle');
    }
    if(id===3) for(let i=0;i<6;i++) pip(580+i*90,890+i*130,.28,.085,i*.045);
    if(id===4) { pip(430,104,.5,.26);pip(173,533,.26,.23,.28); }
    if(id==='pop') pip(326*k,1030*k,.15,.13);
    if(id==='lamp') { pip(681*k,669*k,.76,.14);pip(1321*k,1342*k,.42,.05); }
    if(id==='tap') { pip(145,57,.29,.41);pip(310,96,.07,.17,0,'triangle'); }
    if(id==='flit') for(let i=0;i<3;i++) pip(707,1704,.1,.07,.097*i);
  }
  function mute(v) {
    quiet=v;
    if(bus) bus.gain.setTargetAtTime(v?0:.45,ctx.currentTime,.01);
    if (!v) { unlock(); effect('lamp'); }
  }
  Fort.foley={unlock,mute,effect};
})();
