// Device-sized interaction checks, always headless. No AudioNode can reach
// the speakers directly. The meter taps the mix just before the test silencer.
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const url=process.env.WHALE_URL||new URL('../../public/whale-mail/index.html',import.meta.url).href;
const snapshots=new URL('node_modules/.cache/reef/',import.meta.url);
await mkdir(snapshots,{recursive:true});
const browser=await engine.launch({headless:true,args:engine===chromium?['--mute-audio']:[]});
const page=await browser.newPage({
 viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en-GB',deviceScaleFactor:1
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
try{
 await page.goto(url,{waitUntil:'load'});
 await page.evaluate(()=>document.fonts.ready);
 await wait(90);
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
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
