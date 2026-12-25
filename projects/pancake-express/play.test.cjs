// Browser checks use their own headless context. Capture the final Web Audio
// mix in an analyser connected to a zero-gain sink, never to the speakers.
const { chromium,webkit } = require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const local=pathToFileURL(path.resolve(__dirname,'../../public/pancake-express/index.html')).href;
const target=process.env.TOY||local;
const sizes={desk:[1200,730],phone:[390,844],wide:[844,390],tiny:[320,568],card:[840,480],tablet:[820,1024]};
const at=process.argv[2]||'desk', isPhone=at!=='desk'&&at!=='card';
const [width,height]=sizes[at];
fs.mkdirSync('build',{recursive:true});
(async()=>{
  const safari=process.argv.includes('--webkit');
  const browser=await (safari?webkit:chromium).launch(safari?{}:{args:['--mute-audio','--disable-gpu']});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width,height},hasTouch:isPhone,isMobile:isPhone,deviceScaleFactor:1});
    page.on('pageerror', e=>errors.push(String(e)));
    page.on('response', r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
    await page.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(node,...args){
        if(node===this.context.destination){
          const g=this.context.createGain();g.gain.value=0;
          const a=this.context.createAnalyser();
          connect.call(this,a);connect.call(a,g);connect.call(g,node);
          window.mix=a;return node;
        }
        return connect.call(this,node,...args);
      };
      // Advance the game's own real animation loop between gestures.
      const native=window.requestAnimationFrame.bind(window);
      let stamp=1100,queue=[];
      window.requestAnimationFrame=cb=>cb.name==='frame'?queue.push(cb):native(cb);
      window.step=n=>{for(let i=0;i<n;i++){
        const todo=queue;queue=[];stamp+=80;for(const cb of todo)cb(stamp);
      }};
    });
    await page.goto(target+'?test&lang=en',{waitUntil:'load'});
    await page.waitForFunction(()=>window.breakfast&&breakfast().objects.length>15,null,{timeout:11000});
    await page.evaluate(()=>document.fonts.ready);
    const state=()=>page.evaluate(()=>breakfast());
    const step=n=>page.evaluate(n=>step(n),n);
    const tap=async id=>{
      const o=(await state()).objects.find(a=>a.id===id);
      assert(o,'Missing '+id);
      assert(o.x>0&&o.y>0&&o.x<width&&o.y<height,'Offscreen '+id);
      if(isPhone)await page.touchscreen.tap(o.x,o.y);else await page.mouse.click(o.x,o.y);
      await step(1);
    };
    const screen=async part=>page.screenshot({path:'build/'+at+'-'+part+'.png'});
    await step(2);
    assert.deepEqual(errors,[]);
    if(at==='card'){await step(10);await screen('gallery');return;}
    assert.equal((await state()).moving,false);
    await tap('loco');
    assert((await state()).moving);
    await page.waitForTimeout(117);
    const sound=()=>page.evaluate(()=>{
      if(!window.mix)return null;
      const a=new Float32Array(mix.fftSize);mix.getFloatTimeDomainData(a);
      return [mix.context.state,Math.max(...a.map(Math.abs))];
    });
    const output=await sound();
    console.log(at,safari?'WebKit':'Chromium','first-gesture audio',output);
    assert(output&&output[1]>.0001,'No sound after first tap');
    await page.click('#mute');await step(1);await page.waitForTimeout(345);
    assert((await state()).muted);
    assert((await sound())[1]<.0001,'Mute did not silence the mix');
    await page.click('#lang');await step(1);
    assert.equal(await page.locator('html').getAttribute('lang'),'pl');
    await page.click('#ride');await step(3);
    const parked=(await state()).distance;
    await tap('s1');await tap('s1');
    assert.equal((await state()).counts.s1,2);
    assert.equal((await state()).distance,parked);
    await page.click('#bell');await step(28);
    await tap('guest');assert.equal((await state()).counts.guest,1);
    await page.click('#again');await step(1);
    assert.deepEqual((await state()).counts,{});
    assert.equal((await state()).visits,0);
    assert((await state()).muted);
    for(const id of ['sw0','sw1','sw2'])await tap(id);
    assert.deepEqual((await state()).choices,[1,1,1]);
    if(process.argv.includes('--lap')){
      if(process.argv.includes('--outer')){
        await page.click('#again');await step(1);await page.click('#ride');
      }
      const result=[];
      for(let j=0;j<37;j++){
        await step(12);
        const s=await state();
        if(s.cart.length>result.length)result.push(s.cart.at(-1));
        if([1,2,3,5,7,9,12,14,16].includes(j)&&process.argv.includes('--shots'))await screen('trip'+j);
        if(s.rest>0)break;
      }
      const want=process.argv.includes('--outer')?[0,2,4]:[1,3,5];assert.deepEqual(result,want);
      await step(26);console.log(at,'banquet',(await state()).banquet);
      assert.deepEqual((await state()).banquet,want);
      await step(13);
      const dinner=await state();
      assert.equal(dinner.parade,1);
      assert.deepEqual(dinner.plates,want);
      if(process.argv.includes('--shots'))await screen('feast');
      await tap('flag2');await tap('plate0');assert.equal((await state()).plates[0],null);
      await step(48);assert.equal((await state()).cart.length,0);
    }
    await page.click('#again');await step(1);
    await page.click('#ride');await step(2);await page.click('#ride');await step(1);
    const objs=(await state()).objects;
    const cups=objs.filter(o=>['side0','side1','side2'].includes(o.id));
    await page.mouse.move(cups[0].x,cups[0].y);await page.mouse.down();
    for(const o of cups.slice(1))await page.mouse.move(o.x,o.y,{steps:2});
    await page.mouse.up();await step(1);
    for (const o of cups)assert((await state()).counts[o.id],'Missed sweep '+o.id);
    assert((await state()).trail>5);
    await step(8);
    assert((await state()).footprints>1,'Butter missed the trail');
    await page.mouse.move(width*.13,height*.54);
    await page.mouse.down();
    for(let i=1;i<=9;i++){
      await page.mouse.move(width*(.13+i*.08),height*(.54+.095*Math.sin(i)));
      await step(2);
    }
    await page.mouse.up();
    assert((await state()).tune>=3,'No melody after long sweep');
    if(process.argv.includes('--shots'))await screen('butter');
    await page.click('#again');await step(1);
    assert.equal((await state()).tune,0);
    assert.equal((await state()).footprints,0);
    await page.click('#ride');await page.click('#ride');await step(1);
    for(const id of ['s0','s1','s2','s3','s4','pat','sis','bun','stack','wagon','pip']) {
      const was=(await state()).counts[id]||0;
      await tap(id);
      const n=(await state()).counts;
      assert((id==='pat'?n.s5:n[id])>was,'No response from '+id+' '+JSON.stringify(n));
    }
    if(process.argv.includes('--extras')){
      await page.click('#again');await step(1);
      await tap('sugar');await tap('sugar');await step(12);
      assert.equal((await state()).stowaway,true);
      await page.click('#ride');await step(1);
      await tap('lady');await step(40);await tap('lady');
      assert.equal((await state()).guest,3);
      await page.click('#again');await step(1);
      await page.click('#ride');await step(1);await page.click('#ride');
      for(let kind=0;kind<5;kind++){
        await page.click('#bell');await step(24);
        assert.equal((await state()).guest,kind);
        await tap('guest');await tap('guest');await step(5);
        assert.equal((await state()).counts.guest,2*(kind+1));
      }
      await page.click('#again');await step(1);
      await tap('sw0');await step(29);
      const before=await state();
      await page.setViewportSize({width:height,height:width});
      await page.waitForTimeout(137);
      const after=await state();
      assert.equal(after.section,before.section);
      assert.deepEqual(after.choices,before.choices);
      await step(33);assert.deepEqual((await state()).cart,[1]);
      await page.goto(target+'?test');
      await page.waitForFunction(()=>window.breakfast&&breakfast().objects.length>15);
      assert.equal((await state()).pl,1);
      assert.equal((await state()).muted,true);
      await page.click('#mute');await step(1);
      await page.waitForTimeout(91);
      assert((await sound())[1]>.0001,'No sound after unmute');
      console.log(at,'sugar, five visitors, turn in motion, language and mute memory, sound recovery OK');
    }
    assert.deepEqual(errors,[]);
    console.log(at,'switches, repeat, pause, replay, visitor, swipe, props and passengers OK');
  } finally {if(errors.length)console.log(errors);await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
