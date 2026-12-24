/* The loom as you would hear it from the bench. Nothing is recorded: wood is a few quickly damped tones and a click,
   the shuttle is filtered noise crossing from ear to ear, the beater is a low thud with the reed rattling after it.
   Each treadle has a note of its own, D F A C, so the sentence is also a tune. At night it all plays backwards. */
const NOTES=[146.83,174.61,220,261.63];
class LoomSound {
  constructor(ctx){
    const C=this.ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    this.out=C.createGain(); this.out.gain.value=ctx?1:0; this.bus=C.createGain(); this.bus.gain.value=.9;
    const squeeze=C.createDynamicsCompressor(); squeeze.threshold.value=-15; squeeze.ratio.value=3.5; squeeze.attack.value=.003; squeeze.release.value=.14;
    const room=C.createConvolver(), wet=C.createGain(); wet.gain.value=.30; room.buffer=this.#noise(.55,(t,ch)=>Math.exp(-t*11)*(t<.004?0:1)*(1+.6*Math.exp(-Math.pow((t-.021-.006*ch)/.002,2))));
    this.bus.connect(squeeze); this.bus.connect(room); room.connect(wet); wet.connect(squeeze); squeeze.connect(this.out); this.out.connect(C.destination);
    this.hiss=this.#noise(2,()=>1);
  }
  #noise(seconds,shape){ const C=this.ctx, n=Math.floor(C.sampleRate*seconds), b=C.createBuffer(2,n,C.sampleRate); for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*shape(i/C.sampleRate,ch); } return b; }
  get now(){ return this.clock!=null?this.clock:this.ctx.currentTime+.012; }
  wake(){ this.ctx.resume&&this.ctx.resume(); clearTimeout(this.nap); this.out.gain.cancelScheduledValues(0); this.out.gain.setTargetAtTime(1,this.ctx.currentTime,.05); }
  hush(){ this.out.gain.cancelScheduledValues(0); this.out.gain.setTargetAtTime(0,this.ctx.currentTime,.06); this.nap=setTimeout(()=>this.ctx.suspend(),500); }
  #pan(x){ const p=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null; if(!p) return this.bus; p.pan.value=x; p.connect(this.bus); return p; }
  /* struck: loud at once, then dying away. Backwards: swelling out of nothing and stopping dead */
  #env(when,peak,decay,back){ const g=this.ctx.createGain(), a=g.gain; if(back){ const n=Math.min(.22,decay*.8); a.setValueAtTime(.0001,when); a.exponentialRampToValueAtTime(peak,when+n); a.linearRampToValueAtTime(0,when+n+.006); return [g,when+n+.02]; } a.setValueAtTime(0,when); a.linearRampToValueAtTime(peak,when+.0015); a.exponentialRampToValueAtTime(peak*.001,when+decay); return [g,when+decay+.01]; }
  #tone(f,when,peak,decay,to,back,drop){ if(peak<.0006) return; const o=this.ctx.createOscillator(), [g,end]=this.#env(when,peak,decay,back); o.frequency.setValueAtTime(f*(drop||1),when); if(drop) o.frequency.exponentialRampToValueAtTime(f,when+.05); o.connect(g); g.connect(to); o.start(when); o.stop(end); }
  #puff(when,peak,decay,type,f,q,to,back){ if(peak<.0006) return; const s=this.ctx.createBufferSource(), b=this.ctx.createBiquadFilter(), [g,end]=this.#env(when,peak,decay,back); s.buffer=this.hiss; b.type=type; b.frequency.value=f; b.Q.value=q; s.connect(b); b.connect(g); g.connect(to); s.start(when,Math.random()*1.5); s.stop(end); }
  /* one treadle: a wooden bar with its note in it */
  treadle(b,when,gain,back){ const f=NOTES[b], p=this.#pan((b-1.5)*.16); this.#tone(f,when,.20*gain,.46,p,back); this.#tone(f*2,when,.10*gain,.30,p,back); this.#tone(f*3.93,when,.13*gain,.16,p,back); this.#tone(f*9.1,when,.055*gain,.06,p,back); if(!back) this.#puff(when,.42*gain,.022,'bandpass',1700,.7,p); }
  tabby(odd,when,gain,back){ const p=this.#pan(odd?-.12:.12), f=odd?392:440; this.#tone(f*1.6,when,.09*gain,.055,p,back); this.#tone(f*3.7,when,.05*gain,.035,p,back); if(!back) this.#puff(when,.26*gain,.016,'bandpass',1500,.8,p); }
  heddles(when,gain){ this.#puff(when,.055*gain,.08,'highpass',3000,.5,this.bus); }
  shuttle(when,time,dir,gain){ if(gain<.02) return; const C=this.ctx, s=C.createBufferSource(), b=C.createBiquadFilter(), g=C.createGain(), p=C.createStereoPanner?C.createStereoPanner():C.createGain(); s.buffer=this.hiss; b.type='bandpass'; b.Q.value=1.1; b.frequency.setValueAtTime(900,when); b.frequency.linearRampToValueAtTime(2100,when+time*.7); g.gain.setValueAtTime(0,when); g.gain.linearRampToValueAtTime(.30*gain,when+time*.35); g.gain.linearRampToValueAtTime(.20*gain,when+time*.9); g.gain.linearRampToValueAtTime(0,when+time+.012); if(p.pan){ p.pan.setValueAtTime(-.75*dir,when); p.pan.linearRampToValueAtTime(.75*dir,when+time); } s.connect(b); b.connect(g); g.connect(p); p.connect(this.bus); s.start(when,Math.random()*1.2); s.stop(when+time+.03); }
  caught(when,dir,gain){ const p=this.#pan(.75*dir); this.#tone(760,when,.13*gain,.05,p); this.#tone(1890,when,.08*gain,.03,p); this.#puff(when,.34*gain,.014,'bandpass',2800,.9,p); }
  beater(when,gain){ this.#tone(74,when,.34*gain,.16,this.bus,false,1.7); this.#tone(188,when,.20*gain,.09,this.bus); this.#tone(431,when,.09*gain,.05,this.bus); this.#puff(when,.50*gain,.045,'bandpass',620,.6,this.bus); this.#puff(when+.006,.20*gain,.10,'bandpass',3300,2,this.bus); }
  strike(s){ if(this.ctx.state==='running'||this.clock!=null) this.treadle(s,this.now,.8); }
  /* the loom has moved from row a to row b in dt seconds: play whatever it passed on the way */
  follow(D,a,b,dt,still){
    if(still||a===b) return; const back=b<a, lo=Math.min(a,b), hi=Math.max(a,b), rate=(hi-lo)/dt, fast=smooth(5,11,rate), t0=this.now, n=D.weft.length;
    for(let row=Math.floor(lo);row<=Math.floor(hi);row++) for(const [at,what] of LoomSound.score){ const x=row+at; if(x<=lo||x>hi) continue; if(x>=D.rows) continue;
      const when=t0+(back? hi-x : x-lo)/(hi-lo)*dt, dir=(row&1)?-1:1, block=D.weft[((row%n)+n)%n].b, soft=mix(1,.5,fast);
      if(back){ if(what==='pattern') this.treadle(block,when,mix(.85,.6,fast),true); else if(what==='plain'&&fast<.5) this.tabby(row&1,when,.7,true); else if(what==='fly'&&fast<.5) this.shuttle(when,.20/rate,-dir,.55); continue; }
      if(what==='pattern'){ this.treadle(block,when,mix(1,.8,fast)); if(fast<.5) this.heddles(when+.02,1); }
      else if(what==='plain'){ if(fast<.9) this.tabby(row&1,when,1-fast); }
      else if(what==='fly'){ if(fast<.8) this.shuttle(when,.20/rate,dir,1-fast); }
      else if(what==='catch'){ if(fast<.8) this.caught(when,dir,1-fast); }
      else if(what==='beat') this.beater(when,at<.5? soft : soft*.8*(1-fast)); }
  }
}
/* when things happen within a row, matching pose() in loom.js: the dyed throw, then the plain one */
LoomSound.score=[[.02,'pattern'],[.09,'fly'],[.29,'catch'],[.377,'beat'],[.52,'plain'],[.59,'fly'],[.79,'catch'],[.877,'beat']];
