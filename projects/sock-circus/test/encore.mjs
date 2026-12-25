import assert from 'node:assert/strict'
import {play} from './stage.mjs'

// A small, silent stage with a manual frame clock. Only the toy's animation
// callback is advanced. Browser automation can still use its usual frames.
async function manual(page) {
  await page.addInitScript(()=>{
    localStorage.setItem('sock-circus-quiet','1')
    const frame=window.requestAnimationFrame.bind(window)
    let now=0, step
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='loop') return frame(fn)
      step=fn
      return 1
    }
    window.advance=seconds=>{
      for(let n=0;n<Math.round(seconds/.06);n++) {
        now+=60
        step(now)
      }
      return document.getElementById('ring').dataset.phase
    }
  })
}
await play({width:504,height:288},async page=>{
  const advance=seconds=>page.evaluate(s=>window.advance(s),seconds)
  const key=k=>page.keyboard.press(k)
  const text=()=>page.textContent('#caption')
  const visit=async (k,caption)=>{
    await key(k)
    assert.equal(await advance(.93),'duet')
    assert.match(await text(),caption)
    assert.equal(await advance(2),'fly')
    assert.equal(await advance(3.9),'ready')
  }
  // Back-to-back inputs before a single redraw.
  await page.mouse.dblclick(252,128)
  assert.equal(await advance(3.2),'ready')
  await page.mouse.dblclick(105,131)
  assert.match(await text(),/hat trick/i)
  await key('r')
  await visit('2',/Pip/)
  await key('4')
  assert.equal(await advance(.96),'duet')
  assert.match(await text(),/Smaller/)
  assert.equal(await advance(5.1),'parade')
  await key('1')
  assert.equal(await advance(9),'ready')
  await key('r')
  await visit('4',/rainbow/)
  await key('r')
  await key('1')
  assert.equal(await advance(3.9),'ready')
  await key('3')
  assert.equal(await advance(.99),'duet')
  assert.match(await text(),/planets/)
  assert.equal(await advance(6.4),'parade')
  await key('r')
  assert.equal(await advance(.1),'ready')
  await key('s');await key('s');await key('s')
  assert.equal(await advance(6.7),'parade')
  await key('r')
  assert.equal(await advance(.1),'ready')
  assert.match(await text(),/Pull a sock/)
  assert.equal(await page.getAttribute('#mute','aria-pressed'),'true')
  console.log('OK: four special pairs, parade, encore, surprise, mid-parade reset and silent replay')
},{locale:'en-GB'},manual)
