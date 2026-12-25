// Eight prints make the valley bloom. Each cue refers back to one actual
// gesture in the child's phrase. The rainbow grows a flower for that gesture.
let show=null,earned=false,rumble=-100;
function arrange(notes){
  let offset=0;
  return notes.map((a,i)=>{
    const prev=notes[i-1];
    // Long breaks between separate sessions of play can be hours apart.
    if(i)offset+=min(1.38+prev.length,max(0,a.t-prev.t));
    return {a,offset}
  })
}
function clearShow(){
  show=null;
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].tag==='bloom')jobs.splice(i,1)
}
function sprout(){
  if(!memory.length||show)return;
  stopEcho();phrase.length=0;earned=true;
  fruit=bug=null;
  const cues=arrange(memory.slice().sort((a,b)=>a.t-b.t));
  const lead=1.2;
  const length=max(...cues.map(({a,offset})=>offset+a.length))+lead+.92;
  show={start:time,length,cues,beat:-1,hit:-10};
  setQuiet(false);
  say('bloom',length);
  for(const d of dinos)if(d.egg)crack(d);
  chime=time;
  erupt(26);
  for(const [i,{a,offset}] of cues.entries()){
    later(lead+offset,()=>{
      show.beat=i;show.hit=time;
      echoMove(a,'bloom');
      const pin=garland(i);
      scatter(pin.x,pin.y,6,'star',.81,inks[a.lead]);
      scatter(vent.x,vent.y,7,'flower',1.18);hic=time;
      const x=(i%2?.91:.09)*W;
      scatter(x,H*(tall?.45:.58),12,'water',1.64);
      sound.plip([3,5,4,8,7][a.lead],pin.x/W,.85);
    },'bloom')
  }
  later(length,()=>{
    say('together',2.4);chime=time;
    for(const d of dinos){
      if(d.sleep)continue;
      // The smallest foot gives the others a very big lift.
      const stomp=d.id===4;
      later(stomp?0:.19+d.id*.06,()=>move(d,{type:stomp?0:1,draw:false},false,'bloom'),'bloom')
    }
    later(.33,()=>{
      rumble=time;erupt(45);
      for(const x of [.09,.26,.50,.74,.91])scatter(x*W,H*.64,16,'flower',1.47);
      for(const x of [.18,.82])scatter(x*W,H*.41,15,'heart',1.27)
    },'bloom')
  },'bloom');
  later(length+2.55,()=>{
    show=null;lastInput=time;say('encore');
    if(phrase.length)echoAt=time+.4;
    labels()
  },'bloom');
  labels()
}
function garland(i){
  const u=(i+.55)/8.1;
  return {x:W*(.5-.47*cos(u*PI)),y:H*((tall?.5:.621)-(tall?.284:.39)*sin(u*PI))}
}
function bigBloom(){
  if(!show)return;
  const t=time-show.start,progress=clamp(t/1.26),peak=arch((time-show.hit)/.65);
  const height=H*(tall?.5:.621),rise=H*(tall?.284:.39);
  const fade=1-ease((t-show.length-1.42)/1.13);
  at(0,0);c.globalAlpha=fade*progress;
  // Broad coloured bands, and two tails of star-dust joining over the volcano.
  for(const side of [-1,1]){
    at(W*.5,height,0,side,1);
    for(const [j,color] of ['#ff6d8d','#ff9d55','#ffdf55','#94ef84','#78e7f2','#a49df8'].entries()){
      const delta=(3.8-j)*U*10;
      c.beginPath();c.ellipse(0,0,.47*W+delta,rise+delta,0,-1.58*progress,.02);
      c.lineWidth=12*U;c.strokeStyle=color+'e8';c.stroke()
    }
    const a=progress*1.57;
    star(.47*W*cos(a),-rise*sin(a),23*U,'#ffffe8',time*3);
    end()
  }
  for(const [i,cue] of show.cues.entries()){
    const age=t-1.2-cue.offset;
    if(age<0)continue;
    const pos=garland(i);
    const scale=U*(1.74+.3*sin(age*4)+.74*arch(age/.62));
    at(pos.x,pos.y,age*.5,scale);
    leaf(4,4,.9,1.3);
    flower(0,0,1.03,i*.5,inks[cue.a.lead]);end()
  }
  for(let i=0;i<34;i++){
    const u=(t*.247+i*.117)%1, a=i*.76+u*5;
    const x=(.5+.47*sin(27*i))*W+cos(a)*U*38;
    const y=H*(u-.03);
    const s=U*(.7+.3*sin(i)+peak*.21);
    if(i%3)flower(x,y,s,a,pollen[i%5]);
    else star(x,y,15*s,'#fffeca',a)
  }
  end()
}
function bloomBadge(){
  if(!earned)return;
  at(-207,0,sin(time*1.6)*.11);
  halo(0,0,49,49,'#fffbd8fc');
  leaf(-7,15,.91,2.38);leaf(4,20,.85,.39);
  flower(0,0,1.96+.12*sin(time*4),-.14,'#ff6771');
  star(16,-12,6*(sin(time*4)+1),'#fffce7',.3);
  end()
}
