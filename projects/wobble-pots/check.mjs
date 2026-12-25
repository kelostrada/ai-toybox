// Run from any directory with Playwright Core on the module search path.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const pw=require('playwright-core');
const root=new URL('../../public/',import.meta.url);
const url=process.env.POTS_URL||new URL('wobble-pots/index.html',root).href;
const engine=process.env.POTS_BROWSER||'chromium';
const browser=await pw[engine].launch({executablePath:process.env['POTS_'+engine.toUpperCase()],
  args:engine==='chromium'?['--mute-audio']:[]});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:840,height:480},hasTouch:true,locale:'en'});
  // Engines without a mute flag use a disconnected offline sink.
  if(engine!=='chromium')await page.addInitScript(()=>{
    window.AudioContext=function(){return new OfflineAudioContext(1,44100,44100)};
  });
  page.on('pageerror',err=>{console.error(err.message);errors.push(err.message)});
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  await page.goto(url);
  await page.waitForFunction(()=>window.Pots?.state?.turn>0,null,{timeout:5000});
  if(process.argv.includes('--card')){
    // Invite the bird, ask Kropka to try on a bowl and wait for the caption.
    const scenery=await page.evaluate(()=>Pots.state.layout);
    const spot=(x,y)=>page.mouse.click(x*scenery.S,y*scenery.S);
    await spot(scenery.skyX,scenery.skyY);
    for(let i=0;i<2;i++)await spot(scenery.winX+scenery.winW*.73,scenery.winY+scenery.winH-55);
    await page.mouse.move(scenery.x*scenery.S,(scenery.y-134)*scenery.S);
    await page.waitForFunction(()=>!document.querySelector('#caption').classList.contains('show'));
    await page.waitForTimeout(713);
    const pic=await page.screenshot();
    execFileSync('cwebp',['-quiet','-q','92','-m','3','-o',fileURLToPath(new URL('toybox/wobble-pots.webp',root)),'--','-'],{input:pic});
    console.log('Captured 840 × 480');
  }
  const state=()=>page.evaluate(()=>Pots.state);
  async function tap(id,n=0){
    const {layout:L}=await state(),b=L.buttons.find(b=>b.id===id&&b.n===n);
    await page.touchscreen.tap(b.x*L.S,b.y*L.S);
  }
  async function drag(x,y,a,b){
    const {layout:L}=await state(),k=L.S*L.k;
    await page.mouse.move(L.x*L.S+x*k,L.y*L.S+y*k);
    await page.mouse.down();
    await page.mouse.move(L.x*L.S+a*k,L.y*L.S+b*k,{steps:9});
    await page.mouse.up();
  }
  await tap('reset');
  const start=(await state()).layout;
  const onWheel=(x,y)=>[(start.x+x*start.k)*start.S,(start.y+y*start.k)*start.S];
  const catX=Math.min(start.x-250*start.k,start.winX+start.winW*.73);
  for(let i=0;i<3;i++)await page.touchscreen.tap(catX*start.S,(start.winY+start.winH-60)*start.S);
  assert.match(await page.locator('#caption').textContent(),/Achoo/);
  const bellY=(start.shelfY+156+59)*start.S;
  await page.mouse.move((start.shelfX+start.shelfW*.228)*start.S,bellY);
  await page.mouse.down();
  await page.mouse.move((start.shelfX+start.shelfW*.617)*start.S,bellY,{steps:7});
  assert.equal((await state()).drag.bell,'bell2');await page.mouse.up();
  await page.touchscreen.tap(start.snailX*start.S,(start.snailY-30)*start.S);
  assert.match(await page.locator('#caption').textContent(),/shell/);
  await tap('reset');
  await tap('ink',2);
  await page.touchscreen.tap(...onWheel(-45,-104));
  assert.equal((await state()).pot.strokes[0].points.length,202);
  const glaze=start.buttons.find(b=>b.id==='ink'&&b.n===0);
  await page.mouse.move(glaze.x*start.S,glaze.y*start.S);await page.mouse.down();
  await page.mouse.move(...onWheel(22,-127),{steps:10});await page.mouse.up();
  assert.equal((await state()).pot.strokes[1].color,0);
  await tap('reset');
  const jug=start.slots[3];
  await page.touchscreen.tap(jug.x*start.S,(jug.y-32)*start.S);
  await page.waitForFunction(()=>Pots.state.pour?.step>=2,null,{timeout:3500});
  await tap('reset');
  assert.equal((await state()).pour,null);
  await drag(-146,-139,-86,-177);
  assert.ok(Math.min(...(await state()).pot.r.slice(19,30))<113);
  await tap('ink',3);
  await drag(-70,-92,84,-128);
  const stripe=(await state()).pot.strokes[0];
  assert.ok(stripe.points.length>6);
  assert.ok(stripe.returnArc[2]>stripe.returnArc[0]);
  await tap('ears');await tap('feet');await tap('pattern');await tap('face');
  const p=(await state()).pot;
  assert.deepEqual([p.ears,p.feet,p.face,p.pattern],[0,2,1,1]);
  await tap('save');
  await page.waitForFunction(()=>!Pots.state.flight);
  assert.deepEqual((await state()).saved[0],p);
  await tap('music');assert.equal((await state()).choir,true);
  await tap('sound');assert.equal((await state()).mute,true);
  await tap('lang');assert.equal((await state()).lang,'pl');
  await tap('reset');
  assert.equal((await state()).pot.kind,0);
  assert.equal((await state()).choir,false);
  await page.reload();
  await page.waitForFunction(()=>window.Pots?.state?.layout);
  assert.deepEqual((await state()).saved[0],p);
  await page.mouse.move(start.slots[0].x*start.S,(start.slots[0].y-44)*start.S);
  await page.mouse.down();
  await page.waitForFunction(()=>Pots.state.saved.length===2,null,{timeout:3500});
  await page.mouse.up();
  await page.waitForFunction(()=>!Pots.state.flight);
  assert.deepEqual((await state()).pot,p);
  await tap('face');
  assert.notEqual((await state()).pot.face,p.face);
  await page.reload();await page.waitForFunction(()=>window.Pots?.state?.layout);
  assert.deepEqual((await state()).saved[1],p);
  assert.notEqual((await state()).pot.face,p.face);
  await page.mouse.move(start.slots[0].x*start.S,(start.slots[0].y-48)*start.S);
  await page.mouse.down();
  await page.mouse.move(...onWheel(0,-95),{steps:6});await page.mouse.up();
  assert.ok((await state()).pour);
  await tap('reset');
  await drag(0,-308,1,-344);
  assert.ok((await state()).pot.h>287);
  for(const [width,height] of [[390,844],[844,390],[1344,760]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>Math.abs(Pots.state.layout.X*Pots.state.layout.S-w)<.1,width);
    const view=(await state()).layout;
    for(const b of view.buttons){
      assert.ok(b.x-b.r>=0 && b.y-b.r>=0 && (b.x+b.r)*view.S<=width+.1,b.id+' cut off');
    }
    await tap('surprise');await tap('surprise');await tap('reset');
    await tap('ink',1);await tap('ink',1);
    assert.equal((await state()).pot.color,1);
  }
  if(process.argv.includes('--concert')){
    // Exercise a whole second shelf and a complete call-and-response.
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>Pots.state.layout.tall);
    const v=(await state()).layout;
    await tap('reset');
    if(engine==='chromium'){
      const input=await page.context().newCDPSession(page);
      const touch=async (type,x,y)=>input.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchEnd'?[]:[{x:(v.x+v.k*x)*v.S,y:(v.y+v.k*y)*v.S}]
      });
      await touch('touchStart',-147,-167);
      for(let j=1;j<=6;j++)await touch('touchMove',-147+j*11,-167+3*j);
      await touch('touchEnd');
      assert.ok(Math.min(...(await state()).pot.r.slice(19,31))<112);
      await input.detach();
    }
    for(let i=2;i<v.slots.length+1;i++){
      await tap('surprise');await tap('save');
      await page.waitForFunction(()=>!Pots.state.flight);
    }
    assert.equal((await state()).saved.length,v.slots.length+1);
    const pageTurn=()=>page.touchscreen.tap((v.shelfX+v.shelfW*.5)*v.S,(v.shelfY+v.rows*156-110)*v.S);
    await pageTurn();assert.equal((await state()).page,1);
    await pageTurn();assert.equal((await state()).page,0);
    await tap('sound');assert.equal((await state()).mute,false);
    await tap('music');
    await page.waitForFunction(()=>Pots.state.pour!==null,null,{timeout:5500});
    await page.waitForFunction(()=>!Pots.state.choir,null,{timeout:23000});
    assert.match(await page.locator('#caption').textContent(),/Ukłon/);
    await tap('reset');await page.reload();
    await page.waitForFunction(()=>window.Pots?.state?.turn>0);
    assert.deepEqual((await state()).saved.at(-1),p);
    console.log('Second shelf and complete chorus passed');
  }
  // Native synthesis into a private offline buffer, never a speaker.
  if(engine==='chromium'){
  const peaks=await page.evaluate(async ()=>{
    const real=window.AudioContext;
    const context=new OfflineAudioContext(1,44100*2,44100);
    window.AudioContext=function(){return context};
    const script=document.createElement('script');
    const onload=new Promise((res,rej)=>{script.onload=res;script.onerror=rej});
    script.src=document.querySelector('script[src*="sound.js"]').src;
    document.body.appendChild(script);await onload;
    const a=Pots.audio;
    a.unlock(false);
    a.note(Pots.make(7));a.note(Pots.make(2),0,.38);a.chime(4,.59);
    a.brush(.5,3);a.thud(.32);a.pop(5,.67);
    context.suspend(1.04).then(()=>{
      a.unlock(true);a.pop(4,.26);context.resume();
    });
    const samples=(await context.startRendering()).getChannelData(0);
    window.AudioContext=real;
    return [0,.16,.41,.69,1.4].map(t=>samples.slice(44100*t,44100*(t+.14)).reduce((acc,v)=>Math.max(acc,Math.abs(v)),0));
  });
  assert.ok(peaks.every(v=>Number.isFinite(v)&&v<1));
  assert.ok(peaks.slice(0,4).every(v=>v>.001),JSON.stringify(peaks));
  assert.ok(peaks[4]<.001,JSON.stringify(peaks));
  console.log('Offline audio peaks',peaks);
  }
  assert.deepEqual(errors,[]);
  console.log('Shape, glaze, tools, shelf, language, mute, reload, music and three viewport checks passed');
}finally{await browser.close()}
