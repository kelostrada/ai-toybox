// Browser checks run in a private headless process. No audio reaches the speakers.
import assert from 'node:assert/strict';
import {chromium, webkit, firefox} from 'playwright-core';

const base = process.env.RT_URL || new URL('../../public/root-and-toot/index.html',import.meta.url).href;
const engine = process.env.RT_BROWSER || 'chromium';
const browser = await ({chromium, webkit, firefox})[engine].launch({
  headless:true, args:engine==='chromium'?['--mute-audio']:[]
});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'en-GB'});
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('console',m=>{if(m.type()==='error'||/not allowed to start/i.test(m.text()))errors.push(m.text());});
  page.on('response',resp=>{
    if(resp.url().includes('root-and-toot/') && resp.status()>=400)errors.push(resp.url());
  });
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(node,...args){
      if(node===this.context.destination){
        const monitor=this.context.createAnalyser();
        const silent=this.context.createGain();
        silent.gain.value=0;
        connect.call(this,monitor);
        connect.call(monitor,silent);
        connect.call(silent,node);
        window.monitor=monitor;
        return node;
      }
      return connect.call(this,node,...args);
    };
    window.peak=()=>{
      if(!window.monitor)return 0;
      const data=new Float32Array(window.monitor.fftSize);
      window.monitor.getFloatTimeDomainData(data);
      return Math.max(...data.map(Math.abs));
    };
  });
  await page.goto(base+'?lang=pl',{waitUntil:'load'});
  assert.equal(await page.locator('html').getAttribute('lang'),'pl');
  assert.match(await page.locator('#words').innerText(),/korzonka/);
  assert.equal(await page.evaluate(()=>!!window.monitor),false);
  // Observe the actual objects as they are painted. No game-specific test mode.
  await page.evaluate(()=>{
    const V=window.RT.visitors, lights=V.lights, show=V.show;
    V.lights=(l,t,age)=>{
      window.frame={l,t,age};
      return lights(l,t,age);
    };
    V.show=(guest,...rest)=>{window.guest=guest;return show(guest,...rest);};
    const drop=window.RT.sky.drop;
    window.trail=[];
    window.RT.sky.drop=(x,y,s,a)=>{
      if(x!==0)window.trail.push({x,y});
      return drop(x,y,s,a);
    };
  });
  await page.waitForFunction(()=>window.frame?.l?.tall);
  await page.locator('#lang').click();
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  const tap=async(id,i)=>{
    const {x,y}=await page.evaluate(([id,i])=>{
      const l=frame.l,b=l[id][i];return {x:b.x*innerWidth/l.W,y:b.y*innerHeight/l.H};
    },[id,i]);
    await page.touchscreen.tap(x,y);
  };
  await tap('roots',0);
  await page.waitForFunction(()=>peak()>.0001,null,{timeout:1700});
  assert.equal(await page.evaluate(()=>monitor.context.state),'running');
  await tap('roots',0);
  assert.equal(await page.evaluate(()=>frame.l.roots[0].taps),2);
  assert.match(await page.locator('#words').innerText(),/mud/);
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(140);
  await tap('band',1);
  await page.waitForTimeout(80);
  assert.ok(await page.evaluate(()=>peak()<.00001));
  await page.locator('#sound').click();
  await page.waitForFunction(()=>peak()>.0001,null,{timeout:1700});
  await page.locator('#reset').click();
  await page.waitForFunction(()=>frame.l.roots.every(b=>b.count===0));
  assert.match(await page.locator('#words').innerText(),/Tap a root/);
  console.log(engine,'Polish, touch unlock, signal, repeat tap, mute, resume and reset passed');
  if(!process.argv.includes('--short')){
    if(engine==='chromium'){
      const input=await page.context().newCDPSession(page);
      const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
      const a={x:51,y:232,id:1},b={x:332,y:236,id:2};
      await touch('touchStart',a);
      await touch('touchStart',a,b);
      await touch('touchEnd',b);
      await touch('touchEnd');
      await page.waitForFunction(()=>frame.l.roots[0].taps&&frame.l.roots[3].taps,null,{timeout:1200});
      await page.locator('#reset').click();
      await touch('touchStart',{x:95,y:299,id:3});
      for(let j=1;j<=7;j++)await touch('touchMove',{x:95+17*j,y:299+j*12,id:3});
      await touch('touchEnd');
      await page.waitForFunction(()=>document.querySelector('#words').textContent.includes('trickle'),null,{timeout:1000});
      await input.detach();
      await page.locator('#reset').click();
      console.log('Two simultaneous fingers and a touch drag passed');
    }
    await page.evaluate(()=>{window.trail=[];});
    await page.mouse.move(30,320);await page.mouse.down();
    for(const [x,y] of [[110,321],[220,322],[317,335],[325,468]])await page.mouse.move(x,y,{steps:2});
    await page.mouse.up();
    await page.waitForFunction(()=>trail.some(p=>Math.abs(p.y*innerHeight/frame.l.H-321)<5&&p.x*innerWidth/frame.l.W>100),null,{timeout:2000});
    await page.waitForFunction(()=>frame.l.band[2].tune?.notes.length===8,null,{timeout:3600});
    assert.ok(await page.evaluate(()=>frame.l.band.filter(b=>b.count>0).length>=2),'A crossing did not branch');
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>frame.l.W>frame.l.H*2);
    assert.ok(await page.evaluate(()=>!!frame.l.band[2].tune));
    await page.locator('#reset').click();
    await page.waitForFunction(()=>frame.l.band.every(b=>b.tune===null));
    await page.mouse.move(164,282);await page.mouse.down();
    await page.waitForFunction(()=>frame.l.band[0].sleep>frame.t,null,{timeout:2000});
    await page.mouse.up();
    await tap('band',0);
    assert.equal(await page.evaluate(()=>frame.l.band[0].sleep),0);
    await tap('sky',1);
    await page.waitForFunction(()=>frame.l.roots.every(b=>b.hit>0),null,{timeout:3600});
    await page.waitForFunction(()=>frame.age<3,null,{timeout:4000});
    await page.locator('#reset').click();
    await page.waitForFunction(()=>frame.age>80);
    await page.locator('#surprise').click();
    await page.waitForFunction(()=>frame.age<1);
    await page.setViewportSize({width:1120,height:650});
    await page.waitForFunction(()=>frame.l.W>1300&&frame.l.W<1400);
    await page.keyboard.press('r');
    await page.locator('#keys button').nth(3).focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>frame.l.roots[0].taps===1);
    await page.keyboard.press('3');
    await page.waitForFunction(()=>frame.l.roots[2].count===1);
    for(const [x,y] of [[.052,.531],[.344,.734],[.507,.442],[.658,.785],[.944,.549],[.257,.389],[.752,.41]]){
      await page.touchscreen.tap(x*1120,y*650);
    }
    assert.match(await page.locator('#words').innerText(),/lights/);
    await page.keyboard.press('r');
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(()=>frame.l.roots.concat(frame.l.band).every(b=>b.count===0)));
    await page.mouse.move(127,149);await page.mouse.down();
    // A single coalesced move must still strum all four plants.
    await page.mouse.move(975,152,{steps:1});await page.mouse.up();
    await page.waitForFunction(()=>frame.l.roots.every(b=>b.taps>0),null,{timeout:1000});
    await page.waitForFunction(()=>frame.l.roots.every(b=>!!b.flower),null,{timeout:3500});
    const flower=await page.evaluate(()=>{
      const f=frame.l.roots[0].flower;return [f.x*innerWidth/frame.l.W,f.y*innerHeight/frame.l.H];
    });
    await page.touchscreen.tap(...flower);
    assert.match(await page.locator('#words').innerText(),/petal|sunshine/);
    console.log(engine,'leaves and flowers passed');
    console.log(engine,'drawing, splits, melody, rotation, naps, cloud, harvest, replay, keyboard and neighbours passed');
  }
  assert.deepEqual(errors,[]);
  console.log('No script, resource or audio errors');
} finally {
  await browser.close();
}
