/* Everything the visitor touches, and the clock that runs the loom. */
{
const $=id=>document.getElementById(id), root=document.documentElement;
const bench=$('bench'), glEl=$('gl'), sheet=$('sheet'), pen=sheet.getContext('2d'), warpEl=$('warp'), weftEl=$('weft'), echo=$('echo'), status=$('status');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const DYES=[['madder','#9f3126'],['weld','#c99a1c'],['indigo','#29477c'],['cochineal','#8d1c4c'],['walnut','#5c3b27'],['logwood','#432e60'],['weld over indigo','#3d6447']];
const DAY ={ ink:[.067,.106,.169], line:[.067,.106,.169], white:[.975,.965,.93], shade:[.20,.17,.20], thread:[.965,.95,.90] };
const NITE={ ink:[.028,.045,.095], line:[.62,.72,.84], white:[1,.80,.50], shade:[.045,.065,.125], thread:[1,.93,.80] };
const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)/255), lin=h=>hex(h).map(v=>Math.pow(v,2.2));
const count=n=>['no','one','two','three','four','five','six'][n]||n;

/* what the visitor has chosen */
const S={ text:'every letter crosses every other letter', cross:'', hand:0, dye:0, view:'loom', night:false, paused:calm.matches, hurry:false, sound:false };
const KEEP='tromp-as-writ', keep=()=>{ try{ localStorage.setItem(KEEP,JSON.stringify({text:S.text,cross:S.cross,hand:S.hand,dye:S.dye})); }catch(e){} };

/* what is going on right now */
let D, stage=null, loom, hang, sound=null, saver=null;
const note=new Notation();
let t=0, speed=0;            // rows woven, rows a second
let slide=-1, wait=0;        // an old web running off the loom; a breath before the new one starts
let press=null, held=false;  // the key just struck; a finger on the loom
let night=0, dyeNow=lin(DYES[0][1]), at=null, hung=null, visible=true, W=0, H=0, quality=1, greeting=true, lastRow=-1, lastLine='';

/* ---------- the page itself ---------- */
$('pots').innerHTML=DYES.map(([n,c],i)=>`<label title="${n}"><input type="radio" name="dye" id="dye-${i}" value="${i}" aria-label="${n}"${i===0?' checked':''}><i style="--c:${c}"></i></label>`).join('');
const laid=laidPaper(); root.style.setProperty('--laid',`url(${laid.toDataURL('image/png')})`);

function say(){ // the sentence, one span to a letter, drawn behind its own transparent text box
  echo.textContent=''; echo.classList.toggle('empty',!S.text);
  if(!S.text) echo.append(warpEl.placeholder);
  for(const g of graphemes(S.text)){ const s=document.createElement('span'); s.textContent=g; echo.append(s); }
  echo.append('\u200b');
}
function mark(on){ [...echo.children].forEach((s,i)=>s.classList.toggle('on',on(i))); }
function fit(){ // the sentence fills its line, or takes two or three on a small screen
  const w=Math.min(1180,bench.clientWidth-2*parseFloat(getComputedStyle($('words')).paddingLeft))-12, n=Math.max(10,graphemes(S.text||warpEl.placeholder).length);
  const lines=w<460?3:w<800?2:1, cap=innerHeight<720?44:w<460?40:62;
  let f=Math.min(cap, w*(lines>1?lines*.86:1)/(n*.372)); if(lines===1&&f<34) f=Math.min(cap*.74,w*1.8/(n*.372));
  $('say').style.setProperty('--fs',Math.max(20,f).toFixed(1)+'px');
  weftEl.style.setProperty('--w',Math.max(3.4,graphemes(weftEl.value||'itself').length*.46+.9)+'em');
}
function layout(){
  if(!stage) return;
  const r=bench.getBoundingClientRect(), foot=$('words').offsetHeight, head=bench.querySelector('header').offsetHeight, d=Math.min(2,devicePixelRatio||1);
  W=r.width; H=r.height; bench.style.setProperty('--foot',foot+'px'); stage.resize(W,H,d*quality);
  const side=Math.max(6,W*.02); layout.rect={x:side,y:head+2,w:W-2*side,h:H-foot-head-2,ay:.62}; layout.tight=W<700;
  if(sheet.width!==Math.round(W*d)||sheet.height!==Math.round(H*d)){ sheet.width=Math.round(W*d); sheet.height=Math.round(H*d); }
  pen.setTransform(d,0,0,d,0,0);
}

/* ---------- the line of text under the picture ---------- */
const act=(label,fn)=>{ const b=document.createElement('button'); b.className='act'; b.textContent=label; b.onclick=fn; return b; };
function tell(words,...buttons){ const s=document.createElement('span'), b=document.createElement('span'); s.textContent=words; b.className='acts'; b.append(...buttons.filter(Boolean)); status.replaceChildren(...(b.firstChild?[s,b]:[s])); }
function report(){
  const row=Math.min(D.rows,Math.floor(t)), over=t>=D.rows, bare=t<=0, busy=slide>=0||wait>0;
  let words, buttons, state;
  if(S.view==='loom'){
    state=[S.view,S.night,S.paused,S.hurry,over&&!busy,bare&&!busy,greeting,busy].join();
    const go=S.paused? act('Weave',()=>{ S.paused=false; }) : act('Rest',()=>{ S.paused=true; }), fast=S.paused? null : S.hurry? act('Slow down',()=>{ S.hurry=false; }) : act('Hurry',()=>{ S.hurry=true; });
    if(greeting) words='These words are the threads. Write your own.', buttons=[go,fast];
    else if(busy) words='Threading the loom with your words', buttons=[go,fast];
    else if(S.night&&bare) words='Nothing left to unpick. Put out the lamp and it starts again.', buttons=[];
    else if(S.night) words=`Unpicking by lamplight, ${row} ${row===1?'row':'rows'} left`, buttons=[go,fast];
    else if(over) words=`Finished, ${D.rows} rows long.`, buttons=[act('Take it off the loom',()=>show('cloth'))];
    else words=S.paused?`Resting at row ${row} of ${D.rows}`:`Weaving row ${row+1} of ${D.rows}`, buttons=[go,fast];
  } else {
    state=[S.view,!!saver].join();
    const R=at&&reading(D,at.i,at.j);
    if(S.view==='cloth') words=R?spoken(R):`${D.ends} threads wide, ${D.rows} rows long`, buttons=[saver&&act('Save a picture',savePicture)];
    else words=R?spoken(R):D.crossed?'One text along the top, the other down the side, and how they cross':'The sentence along the top, the sentence down the side, and how they cross', buttons=[saver?act('Save it for a real loom',saveDraft):act('Copy it for a real loom',copyDraft)];
  }
  if(report.hold>performance.now()) return;
  if(state!==report.state){ report.state=state; lastLine=words; const had=status.contains(document.activeElement); tell(words,...buttons); if(had) (status.querySelector('button')||warpEl).focus({preventScroll:true}); if(S.view==='loom') $('live').textContent=words; }
  else if(words!==lastLine){ lastLine=words; status.firstChild.textContent=words; }
}
function announce(words,ms=4200){ report.hold=0; report.state=''; tell(words); $('live').textContent=words; report.hold=performance.now()+ms; }
const letterOf=x=>`${x.inc?'an extra thread by ':''}the ${x.g} of “${x.w}”`;
function spoken(R){
  if(!R.warp||!R.weft) return 'Plain threads. Write something and they turn into letters.';
  const top=R.over?'dyed yarn on top':'white on top', a=letterOf(R.warp), A=a[0].toUpperCase()+a.slice(1);
  return R.same? `${A} meets itself, ${top}` : `${A} crosses ${letterOf(R.weft)}, ${top}`;
}
function look(i,j){ // put the glass, or the crosshair, on one crossing
  const maxI=S.view==='draft'?D.once:D.ends, maxJ=S.view==='draft'?D.onceWeft:D.rows; i=clamp(i,0,maxI-1); j=clamp(j,0,maxJ-1);
  if(at&&at.i===i&&at.j===j) return; at={i,j}; hang.at=S.view==='cloth'?at:null; note.last=at;
  if(S.view==='cloth') hang.clear();
  const R=reading(D,i,j); mark(k=>!!((R.warp&&R.warp.k===k)||(!D.crossed&&R.weft&&R.weft.k===k)));
}

/* ---------- changes ---------- */
function load(){ stage.setDraft(D); loom.web0={ends:D.ends,per:stage.per}; slide=-1; speed=0; t=S.night?D.rows:0; if(calm.matches) t=opening(); }
const opening=()=>Math.floor(Math.min(D.rows*.55,58));
function weave(){ // the words, or the scale, have changed
  D=makeDraft(S.text,S.cross,S.hand); at=null; note.last=null;
  $('handsay').textContent=`${count(D.hand)} ${D.hand===1?'thread':'threads'} to a letter`; $('finer').disabled=D.hand<=1; $('bolder').disabled=D.hand>=6;
  $('trod').textContent=D.crossed?'The second text, trodden as it is written.':'The same words again in the same order: tromp as writ.';
  keep(); explain(D); if(!stage) return;
  loom.setDraft(D); hang.at=null; if(!calm.matches) S.paused=false;
  if(S.view!=='loom'||calm.matches) load();
  else { if(slide<0){ if(t<1.5) load(); else slide=0; } wait=.65; }
  if(S.view==='cloth') hung=null;
  tail();
}
/* the strip of cloth at the foot of the page is only drawn while somebody can see it */
let tailSeen=false, tailDue=0;
function tail(){ clearTimeout(tailDue); tailDue=setTimeout(()=>{ if(!tailSeen||!hang) return; hang.strip($('tail'),D,S.night?1:0,lin(DYES[S.dye][1])); layout(); },120); }
function strike(ch){ const s=shaftOf(ch||''); if(s>=0){ press={s,a:1}; sound&&sound.strike(s); } }
warpEl.addEventListener('input',e=>{ const v=warpEl.value.replace(/[\r\n]+/g,' '); if(v!==warpEl.value) warpEl.value=v; greeting=false; S.text=v; say(); fit(); layout(); strike(e.data&&graphemes(e.data).pop()); weave(); });
weftEl.addEventListener('input',e=>{ greeting=false; S.cross=weftEl.value.trim(); fit(); strike(e.data&&graphemes(e.data).pop()); weave(); });
for(const el of [warpEl,weftEl]) el.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } });
warpEl.addEventListener('focus',()=>{ $('say').classList.add('touched'); });
$('pots').addEventListener('change',e=>{ S.dye=+e.target.value; dyed(); keep(); tail(); });
function dyed(){ $('dyename').textContent=DYES[S.dye][0]; root.style.setProperty('--dye',DYES[S.dye][1]); }
$('finer').onclick=()=>{ S.hand=Math.max(1,D.hand-1); weave(); };
$('bolder').onclick=()=>{ S.hand=Math.min(6,D.hand+1); weave(); };
$('lamp').onclick=()=>{ S.night=!S.night; greeting=false; if(S.paused&&!calm.matches) S.paused=false; speed=0; lamp(); tail(); };
function lamp(){ root.classList.toggle('night',S.night); $('lamp').setAttribute('aria-pressed',S.night); $('lamp').textContent=S.night?'Put out the lamp':'Light the lamp'; }
$('sound').onclick=()=>{ S.sound=!S.sound; if(S.sound){ try{ sound=sound||new LoomSound(); sound.wake(); }catch(e){ S.sound=false; announce('This browser will not play the sound.'); } } else if(sound) sound.hush(); $('sound').setAttribute('aria-pressed',S.sound); $('sound').textContent=S.sound?'Hush it':'Hear it'; };

function show(view){
  if(view!==S.view&&slide>=0) load();
  S.view=view; bench.dataset.view=view; at=null; hang.at=null; note.last=null; hung=null; hang.fresh=true; mark(()=>false); lastRow=-1; report.hold=0; report.state='';
  glEl.hidden=view==='draft'; sheet.hidden=view==='loom'; $('legend').hidden=view!=='draft';
  const hand=view==='cloth'?glEl:view==='draft'?sheet:null; for(const c of [glEl,sheet]) c===hand? c.setAttribute('tabindex','0') : c.removeAttribute('tabindex');
  for(const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.dataset.view===view);
  layout();
}
document.querySelector('nav').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) show(b.dataset.view); });

/* ---------- pointer and arrow keys on the picture ---------- */
const spot=e=>{ const r=bench.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
let px=0, py=0;
glEl.addEventListener('touchstart',e=>{ if(S.view!=='cloth') return; const r=bench.getBoundingClientRect(), f=e.touches[0]; if(hang.pick(f.clientX-r.left,f.clientY-r.top)) e.preventDefault(); },{passive:false});
glEl.addEventListener('pointerdown',e=>{
  if(S.view==='loom'){ held=true; return; }
  const [x,y]=spot(e), hit=hang.pick(x,y); if(!hit) return;
  hang.hold(x,y,hit); glEl.setPointerCapture(e.pointerId); lookAt(hit); e.preventDefault();
});
glEl.addEventListener('pointermove',e=>{
  if(S.view!=='cloth'||hung!==D) return; const [x,y]=spot(e);
  if(hang.grab) hang.drag(x,y); else { const hit=hang.pick(x,y); if(hit){ if(e.pointerType==='mouse') hang.brush(x,y,x-px,y-py); lookAt(hit); } glEl.classList.toggle('over',!!hit); }
  px=x; py=y;
});
const lookAt=hit=>look(Math.floor(hit.u*D.ends),Math.floor((1-hit.v)*D.rows));
for(const n of ['pointerup','pointercancel','blur']) addEventListener(n,()=>{ held=false; if(hang) hang.grab=null; });
for(const n of ['pointermove','pointerdown']) sheet.addEventListener(n,e=>{ const h=note.pick(...spot(e)); if(h) look(h.i,h.j); });
for(const c of [glEl,sheet]) c.addEventListener('keydown',e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]; if(!d||S.view==='loom') return;
  e.preventDefault(); const k=e.shiftKey?6:1, down=S.view==='draft'?-1:1; if(!at) look(D.once>>1,D.onceWeft>>1); else look(at.i+d[0]*k,at.j+d[1]*k*down);
  clearTimeout(look.say); look.say=setTimeout(()=>{ $('live').textContent=spoken(reading(D,at.i,at.j)); },350);
});

/* ---------- taking it away ---------- */
const slug=()=>(graphemes(S.text).map(g=>g.normalize('NFD').replace(/\p{M}/gu,'')).join('').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40).replace(/-$/,''))||'tromp-as-writ';
async function save(filename,blob,done){
  try{ await saver(filename,blob); announce(done); }
  catch(e){ const c=e&&e.code; if(c==='declined') announce('Not saved.',2200); else if(c==='rate_limited') announce('One at a time. Try again in a moment.'); else { saver=null; announce('This view cannot save files. Open the page in a browser on a computer to save it.'); } }
}
async function savePicture(){ const c=poster({stage,hang,D,look:stage.look,laid,text:S.text,cross:S.cross,dye:DYES[S.dye][0]}); hung=null; hang.fresh=false; layout(); c.toBlob(b=>save(slug()+'.png',b,'Saved the picture.'),'image/png'); }
async function saveDraft(){ const name=slug(), chart=await new Promise(r=>printable(D,DYES[S.dye]).toBlob(r,'image/png')); save(name+'.zip',await zip([[name+'.wif',makeWIF(D,...DYES[S.dye])],[name+'.png',chart]]),'Saved. Inside are a WIF file for weaving software and a chart to print.'); }
async function copyDraft(){
  const wif=makeWIF(D,...DYES[S.dye]); let ok=true;
  try{ await navigator.clipboard.writeText(wif); }
  catch(e){ const box=document.createElement('textarea'), was=document.activeElement; box.value=wif; box.className='vh'; document.body.append(box); box.select(); try{ ok=document.execCommand('copy'); }catch(x){ ok=false; } box.remove(); if(was) was.focus({preventScroll:true}); }   // inside a frame the newer way is often switched off
  announce(ok?'Copied. Paste it into a text file and name it with .wif at the end.':'This browser would not copy it.',ok?6000:4200);
}
function findSaver(){ // on claude.ai the page has to ask; opened as a plain file it can simply offer a link
  if(!window.claude){ saver=(name,blob)=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),20000); return Promise.resolve(); }; return; }
  if(window.claude.use) window.claude.use('downloads').then(d=>{ if(d) saver=(filename,data)=>d.save({filename,data}); },()=>{});
}

/* ---------- time ---------- */
let last=0, slow=0;
function frame(now){
  requestAnimationFrame(frame);
  const real=(now-last)/1000||.016, dt=Math.min(.05,real); last=now;
  if(!visible||document.hidden){ sound&&sound.rest(); return; }
  if(!calm.matches){ slow=mix(slow,real>.2?.016:real,.02); if(slow>.030&&quality>.5&&now>5000){ quality*=.8; slow=.016; layout(); } }   // a tired machine gets a coarser picture, not a jerky one
  // day and night, and the dye taking
  night=calm.matches? (S.night?1:0) : night+clamp((S.night?1:0)-night,-dt/1.3,dt/1.3);
  const n=smooth(0,1,night), K=stage.look; K.night=n; for(const k in DAY) K[k]=DAY[k].map((a,i)=>mix(a,NITE[k][i],n));
  const want=lin(DYES[S.dye][1]); dyeNow=dyeNow.map((a,i)=>a+(want[i]-a)*(1-Math.exp(-dt*7))); K.dye=dyeNow;
  const accent=hex(DYES[S.dye][1]).map((c,i)=>mix(c,mix(c,[1,.72,.52][i],.45),n));
  if(greeting&&now-start.at>16000) greeting=false;
  if(press){ press.a-=dt*4.2; if(press.a<=0) press=null; }
  ({loom:atLoom,cloth:atWall,draft:onPaper})[S.view](dt,now,accent);
  report();
}
function atLoom(dt,now,accent){
  const from=t;
  if(slide>=0){ slide+=dt*(1.6+slide*4.6); if(slide>9) load(); }        // an edited sentence cuts the old web off, and it runs away over the beam
  else if(wait>0) wait-=dt;
  else if(!S.paused){ const top=held||S.hurry?15:2.3, k=held||S.hurry?3:speed>top?2.5:.6; speed+=(top-speed)*(1-Math.exp(-dt*k)); t=clamp(t+(S.night?-1:1)*Math.max(speed,.5)*dt,0,D.rows); if(t<=0||t>=D.rows) speed=0; }
  const idle=slide>=0||wait>0; if(S.sound&&sound) sound.follow(D,from,t,dt,idle||S.paused);
  const row=Math.floor(t), n=D.weft.length, cur=D.weft[((row%n)+n)%n].k;
  if(row!==lastRow&&!idle){ lastRow=row; mark(i=>!D.crossed&&i===cur&&t>0&&t<D.rows); }
  loom.camera(layout.rect,layout.tight); loom.draw(t,{accent,slide:Math.max(0,slide),press,idle});
}
function atWall(dt,now,accent){
  const r={...layout.rect,y:layout.rect.y+6,h:layout.rect.h-6};
  if(hung!==D){ hung=D; hang.setDraft(D); }
  hang.camera(r,W,H); hang.step(dt,now/1000,calm.matches);
  if(!at&&hang.age>1.1) look(Math.min(D.ends-8,(D.ends>D.warp.length?D.warp.length:D.warp.length>>1)+Math.min(9,D.once>>2)),Math.floor(D.rows*.62));
  hang.draw(now/1000); pen.clearRect(0,0,W,H); if(hang.at) drawGlass(pen,hang,D,stage.look,css(accent));
}
function onPaper(dt,now,accent){
  pen.clearRect(0,0,W,H); const g=note.place({x:layout.rect.x+4,y:layout.rect.y+10,w:layout.rect.w-8,h:layout.rect.h-18},D);
  note.draw(pen,D,stage.look,css(accent),at); note.legend($('legend'),W,$('plate').offsetTop);
}

/* ---------- beginning ---------- */
function build(){ stage=new Stage(glEl); loom=new Loom(stage); hang=new Hang(stage); }
async function start(saved){
  try{ const o=JSON.parse(localStorage.getItem(KEEP))||{}; for(const k of ['text','cross']) if(typeof o[k]==='string') S[k]=o[k].slice(0,140); if(DYES[o.dye]) S.dye=o.dye; if(o.hand>=1&&o.hand<=6) S.hand=Math.round(o.hand); }catch(e){}
  if(saved&&saved.text!=null) Object.assign(S,saved,{sound:false});
  warpEl.value=S.text; weftEl.value=S.cross; $('dye-'+S.dye).checked=true; dyed(); lamp(); say(); fit(); findSaver();
  try{ await Promise.race([Promise.all(['40px "Jacquard 24"','40px "Jacquard 12"','18px "IM Fell English"','italic 18px "IM Fell English"'].map(f=>document.fonts.load(f,'aął'))),new Promise(r=>setTimeout(r,1500))]); }catch(e){}
  try{ build(); }catch(e){ console.error(e); bench.classList.add('failed'); $('fail').hidden=false; stage=null; weave(); new ResizeObserver(()=>{ fit(); explain(D); }).observe(bench); return; }
  glEl.addEventListener('webglcontextlost',e=>{ e.preventDefault(); visible=false; });
  glEl.addEventListener('webglcontextrestored',()=>{ const was=t; build(); stage.resize(1,1,1); layout(); loom.setDraft(D); load(); t=was; hung=null; hang.fresh=true; visible=true; });
  layout(); D=makeDraft(S.text,S.cross,S.hand); loom.setDraft(D); load(); weave(); wait=0; night=S.night?1:0; dyeNow=lin(DYES[S.dye][1]);
  t=S.t!=null?Math.min(S.t,D.rows):opening(); fit(); show(S.view);
  new ResizeObserver(()=>{ fit(); layout(); explain(D); tail(); }).observe(bench);
  new ResizeObserver(()=>layout()).observe($('words'));
  new IntersectionObserver(es=>{ tailSeen=es[0].isIntersecting; if(tailSeen) tail(); },{rootMargin:'300px'}).observe($('tail'));
  new IntersectionObserver(es=>{ visible=es[0].isIntersecting; },{threshold:.02}).observe(bench);
  start.at=performance.now(); requestAnimationFrame(frame); window.__ready=true;
}
window.__app={S,get t(){return t},set t(x){t=x},show,get D(){return D},get hang(){return hang},get quality(){return quality}};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot) hot.snapshot(()=>({...S,t}));
if(hot&&hot.ready) hot.ready(start); else start(hot&&hot.data);
}
