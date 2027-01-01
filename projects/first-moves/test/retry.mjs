import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({channel:'chrome'})
const base = 'http://127.0.0.1:18731/first-moves/'
const name = 'Lost-response-'+Date.now()
const player = async () => (await fetch(base+'api.php',{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})).json()
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors = []
  page.on('pageerror',err=>errors.push(err))
  page.setDefaultTimeout(7500)
  async function move(from,to) {
    await page.waitForSelector('#board.interactive')
    await page.tap('[data-square='+from+']')
    await page.tap('[data-square='+to+']')
  }
  await page.goto(base)
  await page.fill('#name',name)
  await page.tap('#welcome button')
  await page.tap('#statsNav')
  await page.tap('[data-line=italian][data-side=w]')
  let lost = false
  await page.route('**/first-moves/api.php',async route=>{
    if (!lost && route.request().postDataJSON().events.length) {
      lost = true
      await route.fetch() // Server committed the batch. Lose the response.
    }
    await route.abort()
  })
  await move('e2','e4')
  await page.waitForSelector('#sync:visible')
  assert.equal((await player()).revision,1)
  await move('g1','h3')
  await move('g1','g3')
  assert.equal(await page.locator('.guide').count(),1)
  await move('g1','f3')
  await move('f1','c4')
  await page.waitForSelector('#feedback.check')
  await page.reload()
  await page.waitForSelector('#sync:visible')
  const queued = () => page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':event:')).length)
  assert.equal(await queued(),4)
  await page.unroute('**/first-moves/api.php')
  await page.tap('#sync')
  await page.waitForSelector('#sync',{state:'hidden'})
  assert.equal(await queued(),0)
  const restored = await player()
  assert.equal(restored.revision,4)
  const s = restored.lines['italian.w']
  assert.equal(s.tests,3)
  assert.equal(s.first,2)
  assert.equal(s.mistakes,1)
  assert.equal(s.completed,1)
  assert.equal(s.clean,0)
  // The saved miss can be drilled offline. Its first try must also survive
  // a committed request whose response never reached the browser.
  await page.tap('#drill')
  await page.waitForSelector('#drill[aria-pressed=true]')
  await page.route('**/first-moves/api.php',async route=>{
    if (route.request().postDataJSON().events.length) await route.fetch()
    await route.abort()
  })
  await move('g1','f3')
  await page.waitForSelector('#sync:visible')
  assert.equal((await player()).drills['italian.w.1'].first,1)
  await page.reload()
  await page.waitForSelector('#sync:visible')
  await page.waitForSelector('#drill[aria-pressed=true]')
  assert.equal(await queued(),1)
  await page.unroute('**/first-moves/api.php')
  await page.tap('#sync')
  await page.waitForSelector('#sync',{state:'hidden'})
  assert.equal(await queued(),0)
  const practiced = await player()
  assert.equal(practiced.revision,5)
  assert.equal(practiced.drills['italian.w.1'].tests,1)
  assert.deepEqual(practiced.lines,restored.lines)
  assert.equal(practiced.rating,restored.rating)
  await page.tap('#account')
  await page.tap('#switch')
  await page.fill('#name','Fresh-'+Date.now())
  await page.tap('#welcome button')
  await page.tap('#statsNav')
  assert.deepEqual(await page.locator('.summary b').allTextContents(),['300','0','—','0'])
  const second = await browser.newPage()
  await second.goto(base)
  await second.fill('#name',name)
  await second.click('#welcome button')
  await second.click('#statsNav')
  assert.deepEqual((await second.locator('.summary b').allTextContents()).slice(1),['1','67%','0'])
  assert.deepEqual(errors,[])
  console.log('Recovered a lost response and offline moves after reload. Same-name and switched profiles passed.')
} finally { await browser.close() }
