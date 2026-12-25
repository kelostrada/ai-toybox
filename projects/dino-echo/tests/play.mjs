import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.SITE||new URL('../../../public/dino-echo/index.html',import.meta.url).href;
const engine=process.env.WEBKIT?webkit:chromium;
const browser=await engine.launch(engine===chromium?{args:['--mute-audio']}:{});
try {
  const page=await browser.newPage({viewport:{width:840,height:480},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',resp=>{if(resp.status()>=400){if(new URL(resp.url()).pathname.startsWith('/cdn-cgi/'))console.warn('Hosting CDN check returned',resp.status());else errors.push(resp.url())}});
  // Analyse the actual output, with a second gain node forcing the test speakers silent.
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(node,...args){
      if(node instanceof AudioDestinationNode){
        const ac=this.context,analyser=ac.createAnalyser();
        analyser.fftSize=2048;
        const sink=ac.createGain();sink.gain.value=0;
        connect.call(this,analyser);connect.call(analyser,sink);connect.call(sink,node);
        window.output=()=>{
          const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);
          return Math.max(...a.map(Math.abs))
        };
        return node;
      }
      return connect.call(this,node,...args);
    };
  });
  const click=async selector=>page.locator(selector).click();
  const tap=async (x,y)=>page.touchscreen.tap(x,y);
  const caption=async()=>page.locator('#caption').textContent();
  const pressed=async id=>page.locator(id).getAttribute('aria-pressed');
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.locator('#valley').evaluate(e=>e.naturalWidth>0));
  assert.equal(await page.locator('#track').isDisabled(),true);
  await tap(428,241);
  assert.match(await caption(),/TUP/);
  await page.waitForFunction(()=>window.output?.()>.001,null,{timeout:1500});
  await tap(434,236);assert.match(await caption(),/sprężynkę/);
  await tap(307,151);assert.match(await caption(),/kwia/);
  await click('#lang');assert.match(await caption(),/Flowers/);
  await page.waitForFunction(()=>document.querySelector('#caption').textContent==='Our turn!',null,{timeout:2300});
  await click('#mute');
  await page.waitForTimeout(200);
  assert.equal(await pressed('#mute'),'true');
  await tap(525,420);assert.match(await caption(),/One more/);
  await page.waitForTimeout(360);
  assert.ok(await page.evaluate(()=>window.output()<.0001));
  await click('#nap');assert.equal(await pressed('#dino1'),'false');
  await tap(420,285);assert.equal(await pressed('#dino1'),'true');
  await page.mouse.move(421,258);await page.mouse.down();await page.waitForTimeout(950);
  assert.equal(await pressed('#dino1'),'false');await page.mouse.up();
  await click('#reset');assert.ok(await page.locator('#track').isDisabled());
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.getElementById('valley').currentSrc.includes('tall'));
  await page.mouse.move(92,395);await page.mouse.down();
  for(const [x,y] of [[145,320],[220,400],[272,295],[322,410]])await page.mouse.move(x,y,{steps:4});
  await page.mouse.up();
  assert.match(await caption(),/Wiggle/);
  assert.equal(await page.locator('#track').isDisabled(),false);
  await page.waitForTimeout(950);
  await click('#reset');
  await page.reload();
  assert.equal(await pressed('#mute'),'true');assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.deepEqual(errors,[]);
  console.log(engine.name(),url,'touch / repeat / volcano / sound / echo / mute / replay / hold / reset / rotate / swipe / preferences passed');
}finally{await browser.close()}
