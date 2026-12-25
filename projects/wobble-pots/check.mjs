// Run from any directory with Playwright Core on the module search path.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const pw=require('playwright-core');
const root=new URL('../../public/',import.meta.url);
const url=process.env.POTS_URL||new URL('wobble-pots/index.html',root).href;
const browser=await pw.chromium.launch({executablePath:process.env.POTS_CHROMIUM,args:['--mute-audio']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:840,height:480},hasTouch:true,locale:'en'});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  await page.goto(url);
  await page.waitForFunction(()=>window.Pots?.state?.layout,null,{timeout:5000});
  if(process.argv.includes('--card')){
    await page.waitForFunction(()=>!document.querySelector('#caption').classList.contains('show'));
    await page.waitForTimeout(510);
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
  await drag(-146,-139,-86,-177);
  assert.ok(Math.min(...(await state()).pot.r.slice(19,30))<113);
  await tap('ink',3);
  await drag(-70,-92,84,-128);
  assert.ok((await state()).pot.strokes[0].points.length>6);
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
  for(const [width,height] of [[390,844],[844,390],[1344,760]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>Math.abs(Pots.state.layout.X*Pots.state.layout.S-w)<.1,width);
    for(const b of (await state()).layout.buttons){
      assert.ok(b.x-b.r>=0 && b.y-b.r>=0 && (b.x+b.r)*(await state()).layout.S<=width+.1,b.id+' cut off');
    }
    await tap('surprise');await tap('surprise');await tap('reset');
    await tap('ink',1);await tap('ink',1);
    assert.equal((await state()).pot.color,1);
  }
  assert.deepEqual(errors,[]);
  console.log('Shape, glaze, tools, shelf, language, mute, reload, music and three viewport checks passed');
}finally{await browser.close()}
