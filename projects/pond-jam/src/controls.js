const icons={
  play:'<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z"/>',
  pause:'<rect x="5" y="3" width="4.4" height="18" rx="1.5" fill="currentColor"/><rect x="14.6" y="3" width="4.4" height="18" rx="1.5" fill="currentColor"/>',
  record:'<circle cx="12" cy="12" r="7" fill="currentColor"/>',
  left:'<path d="M15 5L8 12L15 19" stroke-width="3"/>',right:'<path d="M9 5L16 12L9 19" stroke-width="3"/>',
  caret:'<path d="M5 9L12 16L19 9" stroke-width="3.3"/>',
  sound:'<path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
  silent:'<path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor"/><path d="M16 9L22 15M22 9L16 15"/>',
  down:'<path d="M12 3V15M7 10L12 15L17 10M4 16V19Q4 21 6 21H18Q20 21 20 19V16"/>',
  help:'<path d="M7.4 8Q7.4 4 12 4C18 4 18.5 10 14 12Q12 13 12 15" stroke-width="2.8"/><circle cx="12" cy="20" r="1.6" stroke="none" fill="currentColor"/>',
  grid:Array.from({length:9},(_,i)=>'<rect x="'+(i%3*8+1)+'" y="'+(floor(i/3)*8+1)+'" width="5.6" height="5.6" rx="1.6" fill="currentColor" stroke="none"/>').join(''),
  tempo:'<path d="M15 7L14 3H10L4 21H20L18 14M9 16L21 4M15 7L18 10"/><path d="M6 16H18"/>',
  x:'<path d="M6 6L18 18M6 18L18 6"/>',plus:'<path d="M5 12H19M12 5V19"/>',minus:'<path d="M5 12H19"/>',
  undo:'<path d="M4 11L10 5M4 11L10 17M4 11H15Q21 11 21 17V19"/>',
  clear:'<path d="M3 6H21M9 6V3H15V6M5 6L7 21H17L19 6M10 10L10.5 17M14 10L13.5 17"/>',
  drum:'<ellipse cx="12" cy="10" rx="9" ry="3"/><path d="M3 10V18C4 22 20 22 21 18V10M5 2L10 8M20 2L14 9M6 19L10 14L14 20L18 13"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1" stroke-width="3.1"/>'
};
function icon(el,key){
  el.querySelector('svg')?.remove();
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1">'+icons[key]+'</svg>')
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
$('box').classList.add('closed');
$('progress').innerHTML='<i></i>'.repeat(16);
$('title').textContent=library[0].name;
let selected=0,song=library[0],playing=false,recording=false,editing=false;
let nextStep=0,nextAt=0,currentStep=-1,tickTimer=0,visuals=[],lastBeat=-1;
let page=0,split=false,toastTimer,stroke=null,take=null;
let historyBySong=new Map(),paintedStep=-1,previousProgress=-2;
const leds=Array.from($('progress').children);
const nowSec=()=>performance.now()*.001;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const setPressed=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
const expand=(el,yes)=>el.setAttribute('aria-expanded',String(yes));
function notice(message){
  $('toast').textContent=message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2100)
}
function updateButtons(){
  $('play').querySelector('span').textContent=playing?'Pause':'Play';
  icon($('play'),playing?'pause':'play');setPressed($('rec'),recording);
  $('rec').title=recording?'Finish recording':'Add notes to the loop';
  setPressed($('drums'),song.drums);
  $('undo').disabled=!historyBySong.get(song)?.length;
  $('clear').disabled=!song.grid.some(r=>r.includes(true));
  $('save').disabled=rendering||(!song.drums&&!song.grid.some((r,i)=>!song.mutes[i]&&r.includes(true)));
}
function progress(step){
  if(previousProgress===step)return;
  previousProgress=step;
  leds.forEach((led,i)=>{
    led.className=step<0?'':i===floor(step/2)?'lit':i<floor(step/2)?'done':''
  });
  column(step)
}
function column(step){
  if(!editing||paintedStep===step)return;
  if(paintedStep>=0)cells.forEach(r=>r[paintedStep]?.classList.remove('current'));
  if(step>=0)cells.forEach(r=>r[step]?.classList.add('current'));
  paintedStep=step;
  if(split){
    $('barA').classList.toggle('now',step>=0&&step<16);
    $('barB').classList.toggle('now',step>=16)
  }
}
function snapshot(){
  return {grid:song.grid.map(r=>r.slice()),drums:song.drums,mutes:song.mutes.slice()}
}
function remember(state=snapshot()){
  if(!historyBySong.has(song))historyBySong.set(song,[]);
  const list=historyBySong.get(song);
  list.push(state);
  if(list.length>60)list.shift();
  $('undo').disabled=false
}
function undo(){
  let prev=historyBySong.get(song)?.pop();
  if(!prev)return;
  endTake();Object.assign(song,prev);rebuildGrid();updateButtons()
}
function tempo(n){
  song.bpm=clamp(round(n),55,160);
  $('rate').textContent=song.bpm;
  $('tempo').value=song.bpm;
  $('speed').textContent=song.bpm+' BPM'
}
function selectTrack(index){
  const wasPlaying=playing;
  stop(true);
  selected=(index+library.length)%library.length;
  song=library[selected];page=0;tempo(song.bpm);
  $('title').textContent=song.name;
  $('track').setAttribute('aria-label',song.name+', choose tune');
  closeBubbles();rebuildGrid();updateButtons();
  if(wasPlaying)start()
}
function rollTune(){
  library.push(compose());selectTrack(library.length-1);
  if(!playing)start()
}
function showSongs(){
  let list=$('choices');list.replaceChildren();
  library.forEach((s,i)=>{
    let item=document.createElement('button');item.textContent=s.name;
    item.setAttribute('aria-current',String(i===selected));
    item.onclick=()=>{selectTrack(i);$('track').focus({preventScroll:true})};
    list.append(item)
  });
  list.scrollTop=max(0,(list.children[selected]?.offsetTop||0)-55);
}
function closeBubbles(except){
  for(const [id,parent] of [['songlist','track'],['tempobox','bpm']]){
    if(except&&($(id).contains(except)||$(parent).contains(except)))continue;
    $(id).hidden=true; expand($(parent),false)
  }
}
function toggleBubble(id,parent){
  closeBubbles($(parent));
  let open=$(id).hidden;
  $(id).hidden=!open; expand($(parent),open);
  if(open&&id==='songlist')showSongs()
}
function toggleMute(){
  muted=!muted;routeLabel();
  if(!muted&&live)wake();
  if(live)live.volume.gain.setTargetAtTime(muted?0:.85,live.ctx.currentTime,.017);
  icon($('mute'),muted?'silent':'sound');
  $('mute').title=(muted?'Unmute':'Mute')+' sound (M)';
  $('mute').setAttribute('aria-label',$('mute').title)
}
/* A short lookahead schedules sounds on the audio clock. Canvas frames consume
   the same timestamps. No sound timing depends on how fast we can paint. */
function tick(){
  if(!playing)return;
  const now=live.ctx.currentTime;
  if(nextAt<now-.13)nextAt=now+.018;
  while(nextAt<now+.093){
    const hits=[];
    beat(live,song,nextStep,nextAt,(i,level)=>hits.push([i,level]));
    if(recording&&!song.drums&&nextStep%2===0)live.hit(3,nextAt,.17,nextStep%8===0?1.32:.92);
    visuals.push({time:nextAt,step:nextStep,hits});
    nextAt+=stepLength(song,nextStep);nextStep=(nextStep+1)%STEPS;
  }
}
function start(){
  if(playing)return;
  if(!wake())return;
  playing=true;nextAt=live.ctx.currentTime+.037;
  lastBeat=-1;tick();clearInterval(tickTimer);tickTimer=setInterval(tick,24);
  updateButtons()
}
function endTake(){
  recording=false;take=null
}
function stop(reset=false){
  clearInterval(tickTimer);playing=false;endTake();
  if(live){live.silence();afterSound()}
  if(visuals.length)nextStep=visuals[0].step;
  visuals=[];
  if(reset){currentStep=-1;nextStep=0;progress(-1)}
  updateButtons()
}
function togglePlay(){if(playing)stop();else start()}
function toggleRecord(){
  if(recording){endTake();notice('Recording off')}
  else {
    recording=true;take=snapshot();
    if(!playing)start();
    if(!playing){endTake();return}
    notice('Recording • tap frogs to add notes')
  }
  updateButtons()
}
function recordNote(f){
  // Include queued steps when quantizing. A note just before the downbeat
  // belongs to the next pass, even across the end of bar four.
  const now=live.ctx.currentTime;
  let idx=nextStep,error=abs(nextAt-now);
  if(lastBeat>=0&&abs(lastBeat-now)<error){idx=currentStep;error=abs(lastBeat-now)}
  for(const q of visuals)if(abs(q.time-now)<error){idx=q.step;error=abs(q.time-now)}
  if(song.grid[f.i][idx]&&!song.mutes[f.i])return;
  if(take){remember(take);take=null}
  song.grid[f.i][idx]=true;
  if(song.mutes[f.i]){song.mutes[f.i]=false;refreshRow(f.i)}
  refreshCell(f.i,idx);updateButtons()
}
function liveNote(f){
  if(!wake())return;
  live.sing(f.i,live.ctx.currentTime+.002);
  animateNote(f,1.08,nowSec());
  if(recording)recordNote(f);
}
function syncSteps(now){
  if(!live||!playing)return;
  let time=live.ctx.currentTime;
  while(visuals.length&&visuals[0].time<=time+.004){
    const event=visuals.shift();
    lastBeat=event.time;currentStep=event.step;
    if(time-lastBeat<.28)event.hits.forEach(([i,level])=>animateNote(cast[i],level,now));
    progress(currentStep)
  }
}
let rendering=false;
async function saveLoop(){
  if(rendering)return;
  rendering=true;endTake();updateButtons();
  const copy={...song,...snapshot()};
  notice('Mixing your loop…');
  try {
    let file=await bounce(copy);
    let link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='Pond Jam - '+copy.name+' - '+copy.bpm+' BPM.wav';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    notice('WAV ready • '+copy.bpm+' BPM')
  }catch(e){console.error(e);notice('Couldn’t render audio in this browser.')}
  finally{rendering=false;updateButtons()}
}
/* Step editor. A whole stroke, or a take recorded over several bars, is one undo. */
let cells=cast.map(()=>[]),rowkeys=[];
function refreshCell(i,j){
  let cell=cells[i][j];
  if(!cell)return;
  setPressed(cell,song.grid[i][j]);
  cell.classList.toggle('quiet',song.mutes[i])
}
function refreshRow(i){
  if(!rowkeys[i])return;
  setPressed(rowkeys[i],song.mutes[i]);
  rowkeys[i].title=(song.mutes[i]?'Unmute ':'Mute ')+cast[i].name;
  rowkeys[i].setAttribute('aria-label',rowkeys[i].title);
  for(let j=0;j<STEPS;j++)refreshCell(i,j)
}
function newButton(clr,cls,label){
  let btn=document.createElement('button');btn.className=cls;
  btn.style.setProperty('--frog',clr);
  btn.setAttribute('aria-label',label);
  $('editor-grid').append(btn);
  return btn
}
function rebuildGrid(){
  if(!editing)return;
  split=$('box').clientWidth<=860;
  $('editor-grid').replaceChildren();cells=cast.map(()=>[]);rowkeys=[];
  $('barswitch').hidden=!split;
  setPressed($('barA'),!page);setPressed($('barB'),!!page);
  for(const f of cast){
    let i=f.i;
    let key=rowkeys[i]=newButton(f.color,'rowkey',f.name);
    key.textContent=f.key;
    key.onclick=()=>{
      if(recording)endTake();
      remember();song.mutes[i]=!song.mutes[i];
      if(song.mutes[i]&&live)live.silence(i);
      refreshRow(i);updateButtons()
    };
    for(let n=0;n<(split?16:32);n++){
      let j=split?page*16+n:n;
      let btn=cells[i][j]=newButton(f.color,
        'cell'+(j%4===0?' tick':'')+(n>0&&n%8===0?' measure':''),
        f.name+', bar '+(floor(j/8)+1)+', step '+(j%8+1));
      btn.dataset.i=i;btn.dataset.j=j;
      btn.onclick=e=>{if(e.detail===0)beginStroke(btn,-1);stroke=null}
    }
    refreshRow(i)
  }
  paintedStep=-2;column(currentStep)
}
function drawStep(i,j){
  if(!stroke||song.grid[i][j]===stroke.on)return;
  song.grid[i][j]=stroke.on;refreshCell(i,j);
  if(stroke.on&&!song.mutes[i]&&(!playing||stroke.lastRow!==i)){
    if(wake())live.sing(i,live.ctx.currentTime,.78);
    animateNote(cast[i],.78,nowSec())
  }
  stroke.lastRow=i;updateButtons()
}
function beginStroke(cell,pointer){
  if(recording)endTake();
  const i=+cell.dataset.i,j=+cell.dataset.j;
  remember();stroke={pointer,on:!song.grid[i][j],i,j};
  drawStep(i,j)
}
$('editor-grid').addEventListener('pointerdown',e=>{
  if(e.button!==0||stroke||!e.target.matches('.cell'))return;
  e.preventDefault();
  beginStroke(e.target,e.pointerId);
  $('editor-grid').setPointerCapture(e.pointerId)
});
$('editor-grid').addEventListener('pointermove',e=>{
  if(stroke?.pointer!==e.pointerId)return;
  let cell=document.elementFromPoint(e.clientX,e.clientY);
  if(!cell?.matches('.cell'))return;
  let i=+cell.dataset.i,j=+cell.dataset.j;
  let n=max(abs(i-stroke.i),abs(j-stroke.j));
  for(let k=1;k<=n;k++)
    drawStep(round(stroke.i+(i-stroke.i)*k/n),round(stroke.j+(j-stroke.j)*k/n));
  stroke.i=i;stroke.j=j
});
$('editor-grid').addEventListener('lostpointercapture',()=>stroke=null);
function toggleEditor(){
  editing=!editing;$('box').classList.toggle('closed',!editing);
  expand($('edit'),editing);
  $('editor').hidden=!editing;
  $('edit').querySelector('span').textContent=editing?'Done':'Edit';
  if(editing){
    page=currentStep>=16?1:0;rebuildGrid();
    requestAnimationFrame(()=>$('editor').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'}))
  }
}
function doClear(){
  if(recording)endTake();
  remember();song.grid=empty();song.mutes=Array(8).fill(false);
  if(live)for(const f of cast)live.silence(f.i);
  rebuildGrid();updateButtons()
}
function toggleDrums(){
  if(recording)endTake();
  remember();song.drums=!song.drums;
  if(!song.drums&&live)live.silence(-1);
  updateButtons()
}
function help(){
  closeBubbles();
  if($('guide').open)$('guide').close();
  else $('guide').showModal()
}
document.addEventListener('pointerdown',e=>closeBubbles(e.target),true);
const actions={
  play:togglePlay,rec:toggleRecord,prev:()=>selectTrack(selected-1),next:()=>selectTrack(selected+1),
  track:()=>toggleBubble('songlist','track'), bpm:()=>toggleBubble('tempobox','bpm'),
  slower:()=>tempo(song.bpm-1),faster:()=>tempo(song.bpm+1),
  edit:toggleEditor,dice:rollTune,make:rollTune,undo,clear:doClear,drums:toggleDrums,
  barA:()=>{page=0;rebuildGrid()},barB:()=>{page=1;rebuildGrid()},
  save:saveLoop,route:switchRoute,mute:toggleMute,help,gotit:help,close:help
};
for(const [id,action] of Object.entries(actions))$(id).onclick=action;
$('tempo').oninput=e=>tempo(+e.target.value);
