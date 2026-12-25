import assert from 'node:assert/strict'
import {play} from './stage.mjs'

// Instrument the final connection only. Audio can't reach a speaker, even in
// an engine without a mute flag. All scheduling and gesture handling is real.
async function quiet(page) {
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    window.outputs=[]
    AudioNode.prototype.connect=function(node,...args){
      if(node===this.context.destination && !(this.context instanceof OfflineAudioContext)) {
        const analyser=this.context.createAnalyser()
        analyser.fftSize=2048
        window.outputs.push(analyser)
        return connect.call(this,analyser,...args)
      }
      return connect.call(this,node,...args)
    }
  })
}

await play({width:840,height:480},async page=>{
  const ring=page.locator('#ring'), caption=()=>page.textContent('#caption')
  const phase=async name=>page.waitForFunction(n=>document.querySelector('#ring').dataset.phase===n,name,{timeout:7000})
  const press=key=>page.keyboard.press(key)
  const tap=(x,y)=>page.touchscreen.tap(x,y)
  const muted=()=>page.getAttribute('#mute','aria-pressed')
  const connections=()=>page.evaluate(()=>outputs.length)
  const fits=async()=>{
    const r=await ring.boundingBox()
    assert.equal(r.width,page.viewportSize().width)
    assert.equal(r.height,page.viewportSize().height)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  }
  await fits()
  await phase('ready')
  assert.equal(await connections(),0)
  assert.match(await caption(),/sock/i)
  await page.mouse.move(413,209);await page.mouse.down()
  await page.mouse.move(484,313,{steps:5});await phase('pull')
  await page.mouse.up();await phase('fly')
  assert.equal(await connections(),1)
  await page.waitForFunction(()=>outputs[0].context.state==='running',null,{timeout:2000})
  await phase('land');await phase('back');await phase('ready')
  await page.click('#mute')
  assert.equal(await muted(),'true')
  await tap(213,356)
  await phase('duet')
  assert.match(await caption(),/Pip/)
  // Rapid touches on the same actor.
  await page.waitForTimeout(540)
  await page.mouse.dblclick(373,190)
  await phase('fly')
  await page.click('#restart')
  await phase('ready')
  assert.equal(await muted(),'true')
  await page.locator('#lang').click()
  assert.equal(await page.title(),'Cyrk Skarpetek')
  assert.match(await caption(),/skarpetk/)
  await page.setViewportSize({width:390,height:844})
  await fits()
  await tap(49,528)
  assert.match(await caption(),/kaczk/)
  await tap(317,468)
  assert.match(await caption(),/Chusteczka/)
  await tap(324,556)
  assert.match(await caption(),/Koszulka/)
  await tap(324,556)
  assert.match(await caption(),/gatki/)
  await press('r')
  await tap(186,373)
  await phase('fly')
  await page.setViewportSize({width:844,height:390})
  await fits()
  await press('r'); await phase('ready')
  await tap(423,179);await phase('fly')
  await press('m')
  assert.equal(await muted(),'false')
  assert.equal(await connections(),1)
  await page.locator('#lang').click()
  await press('r')
  assert.equal(await page.title(),'Sock Circus')
  await page.mouse.move(65,102);await page.mouse.down()
  await page.mouse.move(755,91,{steps:17});await page.mouse.up()
  assert.match(await caption(),/pegs/i)
  for(const key of 'r12341234rsssr') await press(key)
  await phase('ready')
  assert.match(await caption(),/Pull a sock/)
  console.log('OK: pull, arc, landing and return, sound unlock, mute, double tap, replay, PL/EN, touch, rotation, wash, plant, drawers, strum and repeated input')
},{locale:'en-GB',hasTouch:true},quiet)
