/* Four eight-step measures. Letters in one step sound together. */
const STEPS=32, keys=cast.map(f=>f.key), order=[4,5,6,7,0,1,2,3];
const row=()=>Array(STEPS).fill(false), empty=()=>cast.map(row);
function tune(name,bpm,feel,music,drums=true){
  const grid=empty();
  if(music){
    const steps=music.trim().split(/\s+/);
    if(steps.length!==STEPS)throw Error('Missing beat in '+name);
    steps.forEach((s,j)=>{for(const key of s)if(keys.includes(key))grid[keys.indexOf(key)][j]=true})
  }
  return {name,bpm,feel,grid,drums,mutes:Array(8).fill(false)}
}
const library=[
  tune('Moonlit Hop',98,0,`
     AD  -   F   Q    SW  -   F   -
     AD  -   R   E    SQ  -   -   F
     AW  -   E   W    SD  -   Q   F
     AQ  F   D   -    SQ  -   F   Q
  `),
  tune('Lily Pad Disco',119,1,`
     A   DF  -   Q    S   Q   W   F
     A   FE  A   R    SQ  -   F   D
     A   FQ  -   Q    S   FW  -   E
     A   R   WE  F    SQ  D   -   F
  `),
  tune('Firefly Tea',74,2,`
     AD  -   -   F    Q   -   W   -
     SE  -   -   Q    -   D   F   -
     AW  -   -   Q    F   -   D   -
     SF  -   Q   -    R   -   E   -
  `,false),
  tune('Puddle Parade',108,3,`
     AR  E   W   Q    SF  -   D   F
     AQ  F   Q   W    SE  -   E   -
     AF  D   F   Q    SW  E   R   -
     AQ  -   DF  -    S   Q   F   D
  `),
  tune('My Loop',96,0,'',false)
];
const swing=[.105,.024,.073,.15];
const stepTime=(bpm)=>30/bpm;
function stepLength(song,idx){return stepTime(song.bpm)*(1+(idx%2===0?1:-1)*swing[song.feel])}
function compose(){
  // Repeat a short melodic idea with a reply and a little turnaround.
  const roll=n=>floor(Math.random()*n),pick=a=>a[roll(a.length)];
  let name=pick(['Misty','Bubble','Sleepy','Cricket','Dandelion','Moss','Acorn','Ginger','Velvet','Lotus','Tadpole','Peach'])+
    ' '+pick(['Jig','Boogie','Club','Swing','Stroll','Hop','Shuffle','Blues','Pop','Groove']);
  const s=tune(name,78+roll(41),roll(4),'');
  const lead=[6,7,0,1,2,3],phrase=Array.from({length:8},(_,i)=>(i===0||Math.random()>.43)?roll(5):-1);
  let bass=pick([[4,5,4,5],[4,4,5,4],[4,5,5,4]]),sync=pick([3,4,5]);
  for(let m=0;m<4;m++){
    const a=8*m;
    s.grid[bass[m]][a]=true;s.grid[bass[m]===4?5:4][a+sync]=true;
    if(roll(2))s.grid[6][a+2]=true;
    for(let i=0;i<8;i++){
      let v=phrase[i];
      if(m===1||m===3){if(roll(3)>0 && v>=0)v=min(5,v+1);else if(i>4)v=pick([-1,1,2,3])}
      if(m===2&&roll(4)===1)v=roll(5);
      if(m===3&&i>=5)v=[1,0,-1][i-5];
      if(v>=0)s.grid[lead[v]][a+i]=true
    }
  }
  return s
}
function beat(studio,s,i,at,onSing){
  for(const f of cast){
    if(!s.mutes[f.i]&&s.grid[f.i][i]){
      const level=(i%4===0?1:i%2===0?.92:.82)*(f.i===4?1.06:1);
      studio.sing(f.i,at,level,0,f.i);
      if(onSing)onSing(f.i,level)
    }
  }
  if(!s.drums)return;
  let k=i%8,m=floor(i/8),v=s.feel;
  const kick=[[0,5],[0,2,4,6],[0],[0,3,5]][v];
  if(kick.includes(k)|| (m===3&&k===7&&v===0))studio.hit(0,at,k===0?.78:.54);
  if(k===2||k===6)studio.hit(1,at,v===2?.41:.66,k===6?1.02:.98);
  if(k%2===1||v===1)studio.hit(2,at,k%2===1?.37:.16,.92+(i%5)*.045);
  if((m%2===1&&k===7)||(v===3&&k===1))studio.hit(3,at,.29,m===3?.79:1);
  if((v===1||m===3)&&k===7)studio.hit(2,at+stepLength(s,i)*.52,.23,1.12)
}
/* Render two cycles and keep the second. Its opening contains the reverb
   tail of the first cycle, so even the room loops with the frogs. */
async function bounce(song){
  const rate=44100,n=round(rate*STEPS*stepTime(song.bpm));
  const ctx=new OfflineAudioContext(2,2*n+1024,rate);
  const studio=makeStudio(ctx,bank||makeBank(ctx));
  for(let loop=0;loop<2;loop++){
    let at=n*loop/rate;
    for(let i=0;i<STEPS;i++){
      beat(studio,song,i,at); at+=stepLength(song,i)
    }
  }
  let result=await ctx.startRendering();
  let bytes=new ArrayBuffer(44+n*4),d=new DataView(bytes);
  const word=(p,v)=>d.setUint16(p,v,true),long=(p,v)=>d.setUint32(p,v,true);
  const label=(p,str)=>{for(let i=0;i<str.length;i++)d.setUint8(p+i,str.charCodeAt(i))};
  label(0,'RIFF');long(4,n*4+36);label(8,'WAVEfmt ');long(16,16);word(20,1);word(22,2);
  long(24,rate);long(28,rate*4);word(32,4);word(34,16);label(36,'data');long(40,4*n);
  let channels=[result.getChannelData(0),result.getChannelData(1)];
  let peak=0.1;
  for(let ch of channels)for(let i=0;i<n;i++)peak=max(peak,abs(ch[n+i]));
  let level=min(2.4,.938/peak);
  for(let ch=0;ch<2;ch++)for(let i=0;i<n;i++)
    d.setInt16(44+4*i+ch*2,round(32767*level*channels[ch][n+i]),true);
  return new Blob([bytes],{type:'audio/wav'})
}
