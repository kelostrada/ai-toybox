import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { byId } from '../src/training.js'
import { setLanguage } from '../src/i18n.js'
import { notation } from '../src/chess-text.js'

setLanguage('pl')
const local='http://127.0.0.1:18731/first-moves/'
const live=process.env.FM_PUBLIC==='1'
const engine=process.env.BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
try {
  const page=await browser.newPage({locale:'pl-PL',isMobile:true,hasTouch:true,viewport:{width:393,height:852},
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'})
  page.setDefaultTimeout(7500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err))
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{value:false})
    localStorage.setItem('first-moves:v1:side','b') // applies only to Mix
  })
  // Keep synthetic profiles off the public service even in deployment checks.
  if(live) await page.route('**/api.php',async route=>{
    const response=await fetch(local+'api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:route.request().postData()})
    await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  const ready=()=>page.waitForSelector('#board.interactive')
  const history=()=>page.locator('#history span').allTextContents()
  const tap=selector=>page.tap(selector)
  const move=async(from,to)=>{
    await ready()
    await tap('#board [data-square='+from+']')
    await tap('#board [data-square='+to+']')
  }
  async function complete(id,side,mode){
    const line=byId.get(id)
    await page.waitForSelector('#'+mode+'[aria-pressed=true]')
    for(let i=Number(side==='b');i<line.plies.length;i+=2) {
      await ready()
      assert.deepEqual(await history(),line.moves.slice(0,i).map(notation))
      assert.equal(await page.locator('#board .guide').count(),Number(mode==='learn'))
      const {from,to}=line.plies[i]
      await move(from,to)
    }
    await page.waitForSelector('#next.primary')
    assert.deepEqual(await history(),line.moves.map(notation))
    await page.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.includes(':event:')))
  }
  await page.goto(live?'https://api.kelostrada.pl/ai/first-moves/':local)
  await page.fill('#name',randomBytes(12).toString('hex'))
  await tap('#welcome button')
  await ready()
  assert.equal(await page.innerText('#title'),'System londyński')
  assert.equal(await page.isVisible('#discover'),false)
  assert.match(await page.innerText('#feedback'),/d2 → d4/)
  await complete('london','w','learn')
  await tap('#hint')
  await complete('london','w','recall')
  await tap('#next')
  await ready()
  assert.equal(await page.innerText('#title'),'System londyński')
  assert.match(await page.textContent('#status'),/Białe/)
  await tap('#plan')
  assert.equal(await page.locator('[data-example]').count(),16)
  assert.match(await page.innerText('.planCount'),/1\/16/)
  await tap('[data-example=lon-take]')
  await tap('#recall')
  await move('d2','d4')
  await ready()
  assert.match(await page.innerText('#subtitle'),/Obserwuj/)
  await tap('#notes')
  assert.doesNotMatch(await page.innerText('#recapBody'),/c5|Wczesne bicie/)
  await tap('#recap .close')
  await move('c1','f4')
  await ready()
  assert.match(await page.innerText('#subtitle'),/c5 zamiast Sf6/)
  await move('e2','e3')
  await ready()
  assert.deepEqual(await history(),['d4','d5','Gf4','c5','e3','cxd4'])
  await move('g1','f3')
  await ready()
  assert.match(await page.innerText('#feedback'),/e3 → d4/)
  await move('e3','d4')
  await ready()
  assert.deepEqual((await history()).slice(-2),['exd4','Sc6'])
  await tap('#plan')
  await tap('[data-track=solid]')
  assert.equal(await page.locator('[data-example]').count(),17)
  await tap('[data-start=learn]')
  await complete('caro','b','learn')
  await tap('#next')
  await ready()
  assert.deepEqual(await history(),['d4'])
  assert.match(await page.innerText('#feedback'),/d7 → d5/)
  await tap('#plan')
  await tap('[data-example=solid-english]')
  await ready()
  assert.deepEqual(await history(),['c4'])
  assert.match(await page.innerText('#feedback'),/c7 → c6/)
  await page.reload()
  await ready()
  assert.match(await page.textContent('#status'),/Czarne/)
  await tap('#account')
  assert.equal(await page.isVisible('#mixedColor'),false)
  assert.match(await page.innerText('#playerPlan'),/Solidne centrum/)
  await tap('#done')
  await tap('#statsNav')
  assert.match(await page.textContent('[data-route=london] > summary'),/1\/16/)
  await tap('[data-route=london] > summary')
  const branch=page.locator('[data-route=london] > details:has([data-pick=lon-take])')
  await branch.locator('summary').tap()
  assert.match(await branch.innerText(),/g1 → f3/)
  await branch.locator('[data-mode=recall]').tap()
  await ready()
  assert.equal(await page.innerText('#title'),'System londyński')
  await tap('#plan')
  await tap('[data-track=italian]')
  assert.equal(await page.locator('[data-example]').count(),10)
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    assert.ok(await page.locator('#planDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await tap('[data-start=learn]')
  await ready()
  assert.equal(await page.innerText('#title'),'Partia włoska')
  assert.match(await page.innerText('#feedback'),/e2 → e4/)
  await tap('#plan')
  await tap('[data-track=mix]')
  await tap('[data-start=discover]')
  await ready()
  assert.equal(await page.getAttribute('#discover','aria-pressed'),'true')
  assert.match(await page.textContent('#status'),/Czarne/)
  assert.deepEqual(errors,[])
  console.log(engine.name(),live?'public':'local','passed London, branching, Black center, saved plans, stats, Italian and Mix.')
} finally { await browser.close() }
