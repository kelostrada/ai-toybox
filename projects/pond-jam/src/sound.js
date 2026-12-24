/* Each voice is built out of a changing vowel, a short mallet attack and a little
   breath. Render the source wave once so playing a chord is cheap on a phone. */
const vowels=[
  // Two resonances for the opening and closing shapes of the mouth, duration, glide
  [620,1260,420,910,.54,.145],
  [520,1680,815,1520,.49,.108],
  [980,1730,610,1080,.42,.134],
  [720,2450,470,1980,.41,.091],
  [270,880,380,970,.69,.19],
  [680,1250,490,930,.60,.153],
  [490,1160,715,1260,.53,.127],
  [690,1660,510,1390,.49,.104]
];
const hz = n => 440*pow(2,(n-69)/12);
function singerWave(ctx,idx){
  let [a,b,e,f,length,bend]=vowels[idx],fund=hz(cast[idx].midi);
  const rate=ctx.sampleRate, count=floor((length+.91)*rate);
  const buffer=ctx.createBuffer(1,count,rate),out=buffer.getChannelData(0);
  let seed=randomSource(178+idx),phase=0,air=0;
  let chime=[.36,.37,.45,.32,.085,.15,.23,.26][idx];
  let ring=[2,2,2,2,2,3,2,2][idx],vocal=[.7,.74,.56,.67,.91,.89,.76,.76][idx];
  let glide=[.15,.24,.065,-.36,.26,.18,-.21,.23][idx];
  let br=[.87,.74,.72,1.07,1.2,1.14,1,.78][idx];
  const d=TAU*fund*ring;
  let peaks=[],total=0;
  const response=(n,F1,F2)=>{
    const x=n*fund;
    return (n===1?.92:0)+ (n===2?.26:.0)+.42/pow(n,1.3)+
      (1.14*exp(-(((x-F1)/(110+F1*.14))**2))+.42*exp(-(((x-F2)/248)**2)))/pow(n,.53)
  };
  for(let n=1;n<min(26,3300/fund);n++){
    let left=response(n,a,b),right=response(n,e,f);
    peaks.push([n,left,right,seed()*.61]);total+=left+right;
  }
  let level=[.65,.61,.58,.54,1,.80,.71,.67][idx]*(2.7/total);
  for(let j=0;j<count;j++){
    let t=j/rate, u=t/length;
    let pitch=1-bend*exp(-t*51)+.018*exp(-(((t-.053)/.031)**2))+
      .006*sin((4.1+idx*.34)*TAU*t)*clamp(t*9)-.042*pow(clamp(u),3);
    pitch+=glide*exp(-20*t)*sin(45*t+1.9);
    if(idx===7)pitch+=.23*exp(-(((t-.112)/.022)**2));
    if(idx===1)pitch+=.024*sin(t*34)*clamp(t*16);
    phase+=TAU*fund*pitch/rate;
    let voice=0;
    let mouth=1-exp(-t*11);
    if (u<1.02) for(let k=0;k<peaks.length;k++){
      let [n,l,r,p]=peaks[k];voice+=sin(phase*n+p)*(l+(r-l)*mouth);
    }
    let plink=.29*sin(phase*2.013)+.168*sin(phase*3.99)+.103*sin(phase*5.22);
    air=.62*air+.38*(seed()-.5);
    let bump=clamp(t*120)*exp(-21*t)*(plink+air*.22);
    let env=(1-exp(-t*83))*exp(-u*2.75)*(1-clamp((u-.57)/.44));
    if(idx===7)env*=1-.88*exp(-(((t-.084)/.026)**2))+.53*exp(-(((t-.135)/.026)**2));
    if(idx===0)voice=.55*voice+.65*sin(phase)+.18*sin(phase*2);
    let body=vocal*level*voice*env*(1+.068*sin(t*92+idx));
    let tone=t*d;
    let bell=sin(tone)+.52*sin(tone*1.003)+.31*sin(tone*1.999)*exp(-2*t)+.13*sin(tone*3.007)*exp(-3*t)+.12*sin(tone*2.995)*exp(-1.5*t);
    let glass=chime*bell*clamp(t*36)*exp(-t*4.92*br)
      +.17*sin(TAU*t*fund*1.001)*clamp(t*56)*exp(-t*6.7);
    out[j]=Math.tanh((body+glass+bump)*1.12)*.81*clamp((count-j)/840)
  }
  return buffer
}
function drumWave(ctx,k){
  let rate=ctx.sampleRate,n=floor([.56,.31,.16,.29][k]*rate),b=ctx.createBuffer(1,n,rate),out=b.getChannelData(0);
  let low=0,last=0,phase=0,noise=randomSource(960-k*37);
  for(let j=0;j<n;j++){
    let t=j/rate,w=noise()*2-1;
    low+=.35*(w-low);let high=w-last;last=w;
    if(k===0){
      phase+=TAU*(51+101*exp(-46*t))/rate;
      out[j]=Math.tanh(1.47*sin(phase))*exp(-9*t)*.89+high*.078*exp(-t*141)
    }else if(k===1){
      let rim=(sin(TAU*342*t)+.64*sin(TAU*582*t)+.53*sin(TAU*867*t))*exp(-35*t);
      out[j]=.235*rim+.39*(low+.18*w)*exp(-17*t)+.07*high*exp(-30*t)
    }else if(k===2){
      out[j]=high*.28*exp(-36*t)+.11*high*exp(-65*abs(t-.021));
    }else{
      out[j]=.4*(sin(TAU*862*t)+sin(TAU*1267*t)*.51)*exp(-24*t)+.17*low*exp(-78*t)
    }
    out[j]*=clamp(j/60)*clamp((n-j)/150);
  }
  return b
}
function reverb(ctx){
  let rate=ctx.sampleRate,frames=floor(rate*1.33),ir=ctx.createBuffer(2,frames,rate),noise=randomSource(1017);
  for(let k=0;k<2;k++){
    let p=ir.getChannelData(k),v=0;
    for(let i=0;i<frames;i++){
      let t=i/rate;v=v*.51+.49*(noise()*2-1);
      p[i]=v*clamp((t-.012)*63)*exp(-4.9*t)
    }
    for(let time of [.027,.041,.063,.101,.161])
      p[floor((time+noise()*.004)*rate)]+=.9-time*3;
  }
  return ir
}
let bank=null,live=null,muted=false;
function makeBank(ctx){
  return {voices:cast.map((_,i)=>singerWave(ctx,i)), drums:[0,1,2,3].map(i=>drumWave(ctx,i)), room:reverb(ctx)}
}
function makeStudio(ctx,samples){
  let mix=ctx.createGain(),room=ctx.createConvolver(),wet=ctx.createGain(),comp=ctx.createDynamicsCompressor(),volume=ctx.createGain();
  room.buffer=samples.room.sampleRate===ctx.sampleRate?samples.room:reverb(ctx);wet.gain.value=.58;
  comp.threshold.value=-16;comp.knee.value=14;comp.ratio.value=4.2;
  comp.attack.value=.004;comp.release.value=.13;
  room.connect(wet);wet.connect(mix);mix.connect(comp);comp.connect(volume);volume.connect(ctx.destination);
  volume.gain.value=.85;
  const running=new Map();
  function fire(buf,time,level,pan,rate,send,part){
    let source=ctx.createBufferSource(), gain=ctx.createGain();
    let balance=ctx.createStereoPanner();
    source.buffer=buf;source.playbackRate.value=rate;
    gain.gain.value=level;balance.pan.value=pan;
    source.connect(gain);gain.connect(balance);balance.connect(mix);
    if(send){let fx=ctx.createGain();fx.gain.value=send;balance.connect(fx);fx.connect(room)}
    source.start(time);
    if(part!==undefined){
      running.set(source,{time,part,gain});
      source.onended=()=>running.delete(source)
    }
  }
  function sing(i,time,level=1,transpose=0,part){
    fire(samples.voices[i],time,level*.66,[-.28,-.11,.12,.3,-.05,-.13,.14,.27][i],pow(2,transpose/12),i===4?.28:.9,part)
  }
  function hit(i,time,level,pitch=1){fire(samples.drums[i],time,level*.50,[0,.12,-.18,.24][i],pitch,[0,.54,.3,.86][i],-1)}
  function silence(part){
    let now=ctx.currentTime;
    running.forEach(({time,gain,part:id},src)=>{
      if(part!==undefined&&part!==id)return;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(.0001,now,.013);
      src.stop(max(time,now+.071))
    })
  }
  return {ctx,volume,sing,hit,silence}
}
/* Ask for a music session on the first musical gesture. WebKit's automatic
   category can silence a running Web Audio graph on an iPhone. */
const appleTouch=/iPhone|iPad|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let mediaRoute=null,preferMedia=null,restTimer=0,waitingForTouch=false;
function requestMusic(){
  try{
    const session=navigator.audioSession;
    if(!session)return false;
    if(session.type!=='playback')session.type='playback';
    return session.type==='playback'
  }catch{return false}
}
function routeLabel(){
  $('route').textContent=(muted?'Unmute and try ':'Try ')+(preferMedia?'direct output':'media output')
}
// The fallback carries the actual mix, including live notes, through an
// inline audio player. Only one output is connected at any time.
function directOutput(){
  waitingForTouch=false;
  if(!mediaRoute)return;
  const {player,node}=mediaRoute;
  mediaRoute=null;
  player.onerror=null;player.pause();player.srcObject=null;player.remove();
  for(const tr of node.stream.getTracks())tr.stop();
  live.volume.disconnect();live.volume.connect(live.ctx.destination)
}
function mediaFailed(route){
  if(route!==mediaRoute)return;
  directOutput();preferMedia=false;routeLabel();
  notice('Media unavailable • using direct sound')
}
function playMedia(){
  // On iPhone the start of a touch can precede permission to play media.
  // Wait for that same touch to end instead of marking the output broken.
  waitingForTouch=appleTouch&&!mediaRoute&&navigator.userActivation?.isActive===false;
  if(waitingForTouch)return;
  try{
    if(!mediaRoute){
      const node=live.ctx.createMediaStreamDestination(),player=new Audio();
      const route=mediaRoute={node,player};
      player.setAttribute('playsinline','');
      player.hidden=true;player.onerror=()=>mediaFailed(route);
      document.body.appendChild(player);
      player.srcObject=node.stream;
      live.volume.disconnect();live.volume.connect(node)
    }
    const route=mediaRoute;
    if(route.player.paused)route.player.play()?.catch(()=>mediaFailed(route))
  }catch{mediaFailed(mediaRoute)}
}
function restOutput(){
  clearTimeout(restTimer);
  if(!live||playing)return;
  directOutput();
  if(appleTouch){
    try{if(navigator.audioSession?.type==='playback')navigator.audioSession.type='auto'}catch{}
  }
}
function afterSound(){
  clearTimeout(restTimer);
  if(appleTouch||mediaRoute)restTimer=setTimeout(restOutput,3400)
}
function resumeAudio(){
  if(!live)return;
  if(live.ctx.state!=='running'){
    live.ctx.resume().catch(()=>{if(live.ctx.state!=='running')notice('Tap Play to start sound')})
  }
}
function wake(){
  const requested=requestMusic();
  if(!live){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){notice('Open Pond Jam in a browser with sound support.');return false}
    const ctx=new Context({latencyHint:'interactive'});
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    if(!bank)bank=makeBank(ctx);
    live=makeStudio(ctx,bank);
    if(muted)live.volume.gain.value=0;
    ctx.onstatechange=()=>{if(ctx.state==='interrupted'&&!document.hidden)resumeAudio()};
  }
  if(preferMedia===null){
    preferMedia=appleTouch&&!requested&&!!live.ctx.createMediaStreamDestination;routeLabel()
  }
  resumeAudio();
  if(preferMedia)playMedia();
  afterSound();
  return true
}
// A touch can first qualify as a user gesture at touchend on mobile.
document.addEventListener('touchend',()=>{
  if(live&&!document.hidden&&(live.ctx.state!=='running'||waitingForTouch||mediaRoute?.player.paused)){
    requestMusic();resumeAudio();
    if(preferMedia)playMedia()
  }
},{capture:true,passive:true});
function switchRoute(){
  $('guide').close();
  preferMedia=!preferMedia;
  if(!preferMedia)directOutput();
  if(muted)toggleMute();
  routeLabel();
  if(!wake())return;
  const at=live.ctx.currentTime+.09;
  for(const [j,i] of [6,0,2].entries())live.sing(i,at+j*.15,.78);
  notice(preferMedia?'Media output • three test notes':'Direct output • three test notes')
}
