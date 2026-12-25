// Device-sized interaction checks, always headless. No AudioNode can reach
// the speakers directly. The meter taps the mix just before the test silencer.
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const desktop=process.argv.includes('--desktop');
const url=process.env.WHALE_URL||new URL('../../public/whale-mail/index.html',import.meta.url).href;
const snapshots=new URL('node_modules/.cache/reef/',import.meta.url);
await mkdir(snapshots,{recursive:true});
const browser=await engine.launch({headless:true,args:engine===chromium?['--mute-audio']:[]});
const page=await browser.newPage({
 viewport:desktop?{width:1120,height:670}:{width:390,height:844},
 isMobile:!desktop,hasTouch:!desktop,locale:'en-GB',deviceScaleFactor:1
});
const failures=[];
page.on('pageerror',e=>failures.push(e.message));
page.on('response',r=>{if(r.status()>=400&&r.url().includes('whale-mail/'))failures.push(r.status()+' '+r.url())});
await page.addInitScript(()=>{
 const original=AudioNode.prototype.connect;
 window.signal={peak:0,measure(){return 0}};
 AudioNode.prototype.connect=function(node,...args){
  if(node!==this.context.destination)return original.call(this,node,...args);
  const c=this.context,an=c.createAnalyser(),silencer=c.createGain();
  silencer.gain.value=0;an.fftSize=4096;
  original.call(this,an,...args);original.call(an,silencer);original.call(silencer,node);
  const data=new Float32Array(an.fftSize);
  window.signal={get state(){return c.state},measure(){
    an.getFloatTimeDomainData(data);
    let sum=0;
    for(const sample of data)sum+=sample*sample;
    return Math.sqrt(sum/data.length)
  }};
  return node
 }
});
const snap=async name=>{
 assert.deepEqual(failures,[]);
 await page.screenshot({path:new URL(name+'.png',snapshots).pathname,animations:'disabled'});
};
const actor=async key=>{
 const [x,y]=await page.evaluate(k=>[cast[k].x,cast[k].y],key);
 await page.touchscreen.tap(x,y);
};
const button=id=>page.locator('#'+id).tap();
const resize=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(140)};
const measure=async()=>page.evaluate(()=>signal.measure());
const wait=ms=>page.waitForTimeout(ms);
// For long routes, let the application run its ordinary physics and draw
// just the frame being checked. Input still comes through the real canvas.
const advance=seconds=>page.evaluate(s=>{
 for(let i=0;i<Math.round(30*s);i++)swim(1/30);
 paint()
},seconds);
async function play(){
 await resize(390,844);
 await button('reset');
 await button('lang');
 const at=async fn=>page.touchscreen.tap(...await page.evaluate(fn));
 await at(()=>[W/2+.39*K,base-.12*K]);
 await advance(1.34);
 assert.equal(await page.evaluate(()=>presents.at(-1)?.to),'crab');
 await at(()=>[presents[0].x,presents[0].y-10]);
 assert.equal(await page.evaluate(()=>post.hops),1);
 await at(()=>[counter(2).x,counter(2).y]);
 await actor('crab');await advance(1.15);
 const [x,y]=await page.evaluate(()=>[mail[0].x,mail[0].y]);
 if(engine===chromium){
  const cdp=await page.context().newCDPSession(page);
  const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await finger('touchStart',x,y);
  await finger('touchMove',x-24,y-37);await finger('touchMove',x-65,y-65);
  await finger('touchMove',x-108,y);await finger('touchEnd');
  await cdp.detach()
 }else{
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x-65,y-65,{steps:5});await page.mouse.move(x-108,y,{steps:5});await page.mouse.up()
 }
 assert.ok(await page.evaluate(()=>streams.some(s=>s.curl)&&Math.abs(mail[0].vx)>0));
 await snap('current');await advance(2.1);
 assert.deepEqual(await page.evaluate(()=>[cast.crab.n,cast.crab.pic]),[1,2]);
 await actor('crab');await advance(3.2);
 assert.equal(await page.evaluate(()=>cast.crab.n),2);
 await snap('envelope');
 await at(()=>[blossom(0).x,blossom(0).y]);
 assert.equal(await page.evaluate(()=>post.pic),2);
 await actor('turtle');await actor('jelly');await actor('puffer');
 await advance(6.6);
 assert.equal(await page.evaluate(()=>show.photos.length),5);
 await snap('whale');
 await advance(4.7);await actor('shrimp');await advance(.64);await actor('whale');
 await advance(6.45);
 await snap('heart');
 assert.equal(await page.evaluate(()=>show.photos.length),7);
 await at(()=>[show.beads[0].x,show.beads[0].y]);
 assert.ok(await page.evaluate(()=>T-show.beads[0].touched<.5),'whale bubble plays');
 await advance(4);
 await resize(1100,680);
 await snap('reef');
 await page.mouse.move(7,655);await page.mouse.down();
 await page.mouse.move(170,662,{steps:9});await page.mouse.up();
 assert.ok(await page.evaluate(()=>blades.filter(b=>T-b.at<1).length)>=5);
 await actor('turtle');await advance(.9);
 await button('quiet');await advance(2.3);
 const p=await page.evaluate(()=>mail[0].p);
 await snap('night');
 assert.equal(await page.evaluate(()=>mail[0].p),p);
 await button('quiet');await advance(.24);
 assert.ok(await page.evaluate(()=>mail[0].p)>p);
 await button('reset');
 assert.ok(await page.evaluate(()=>!flowers.length&&!mail.length&&!presents.length&&!album.length));
 console.log('Round trips, currents, gifts, picture garden, strum and whale checked.');
}
async function desktopPlay(){
 const click=async fn=>page.mouse.click(...await page.evaluate(fn));
 await snap('desktop');
 await page.mouse.click(524,74);
 await advance(1.7);
 assert.equal(await page.evaluate(()=>ray.peeks),1);
 await click(()=>[visitor.x,visitor.y]);
 await advance(.48);
 assert.equal(await page.evaluate(()=>visitor.train.length),1);
 await page.mouse.click(342,614);
 await advance(.71);
 await click(()=>[shellPoint().x,shellPoint().y-12]);
 await advance(.19);
 assert.equal(await page.evaluate(()=>clam.n),1);
 await snap('visitors');
 await page.locator('#friends button').first().focus();
 await page.keyboard.press('Space');
 await advance(.66);
 assert.equal(await page.evaluate(()=>mail[0]?.id),'turtle');
 await page.locator('#sound').click();
 await wait(230);assert.ok(await measure()<.00001);
 await page.locator('#sound').click();await wait(82);
 assert.ok(await measure()>.00001,'unmute plays a confirmation');
 await page.locator('#reset').click();
 assert.ok(await page.evaluate(()=>ray.peeks===0&&clam.n===0&&mail.length===0));
 await page.locator('#lang').click();
 await page.locator('#sound').click();
 await page.reload();await wait(70);
 assert.deepEqual(await page.evaluate(()=>[document.documentElement.lang,muted]),['pl',true]);
 console.log('Desktop checked visitors, keyboard, reset, preferences, mute and unmute.');
}
try{
 await page.goto(url,{waitUntil:'load'});
 await page.evaluate(()=>document.fonts.ready);
 await wait(90);
 if(desktop)await desktopPlay();
 else{
 await snap('portrait');
 await actor('crab');await wait(95);
 const pop=await measure();
 await wait(200);
 const thump=await measure();
 console.log('RMS',await page.evaluate(()=>signal.state),{pop,thump});
 await button('lang');
 await resize(844,390);
 await snap('wide');
 console.log('Mail after rotation',await page.evaluate(()=>[document.documentElement.lang,mail.map(m=>[m.id,m.leg,m.p])]));
 await button('sound');await wait(250);
 await actor('jelly');await wait(120);
 assert.ok(Math.max(pop,thump)>0.00005);
 assert.ok(await measure()<0.00001,'mute silences the output');
 await button('reset');
 assert.equal(await page.evaluate(()=>mail.length),0);
 await resize(320,568);
 await snap('small');
 if(process.argv.includes('--play'))await play();
 }
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
