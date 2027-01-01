import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'

const base = process.env.FIRST_MOVES_URL || 'http://127.0.0.1:18731/first-moves/'
if (new URL(base).hostname!=='127.0.0.1') throw Error('Run against local test data only')
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1366,height:840}})
  const errors = []
  page.on('pageerror',err=>errors.push(err))
  page.on('response',resp=>{if (!resp.ok()) errors.push(new Error(resp.url()+' '+resp.status()))})
  await page.goto(base)
  const click = id => page.locator('#'+id).click()
  const shot = id => process.env.SHOTS && page.screenshot({path:'/tmp/fm-'+id+'.png',fullPage:true})
  const moves = async (...pairs)=>{
    for (const pair of pairs) {
      await page.waitForSelector('#board.interactive')
      for (const square of pair.match(/../g)) await page.locator('[data-square='+square+']').click()
    }
  }
  await page.waitForSelector('.piece')
  await shot('welcome')
  const name = 'Test-'+Date.now()
  await page.fill('#name',name)
  await page.press('#name','Enter')
  await page.waitForSelector('#board.interactive')
  await shot('main')
  await click('plan')
  await page.click('[data-track=mix]')
  await page.click('[data-start=discover]')
  await click('statsNav')
  await page.click('[data-line=italian][data-side=w]')
  await moves('a2a3')
  await page.waitForSelector('.wrong')
  await moves('e2e4','g1f3','f1c4')
  await page.waitForSelector('#feedback.check')
  await click('statsNav')
  await page.click('[data-expand=italian]')
  assert.match(await page.locator('.focus').innerText(),/Italian Game as White/)
  const detail = await page.locator('#details-italian').innerText()
  assert.match(detail,/3 correct · 1 mistake · 0 hints/)
  assert.match(detail,/Last miss a2 → a3/)
  assert.match(detail,/Pawn e2 → e4/)
  if (process.env.SHOTS) {
    await page.setViewportSize({width:1140,height:1180})
    await page.screenshot({path:'/tmp/fm-results.png'})
    await page.setViewportSize({width:360,height:800})
    assert.equal(await page.evaluate(()=>document.body.scrollWidth),360)
    await page.screenshot({path:'/tmp/fm-results-mobile.png'})
    await page.setViewportSize({width:1366,height:840})
  }
  await page.click('[data-line=spanish][data-side=b]')
  await moves('e7e5')
  await page.waitForSelector('#board.interactive')
  await shot('black')
  await page.setViewportSize({width:390,height:844})
  await shot('phone')
  await moves('b8c6','a7a6','g8f6','f8e7')
  await page.waitForSelector('#feedback.star')
  await page.waitForTimeout(300)
  await page.reload()
  await click('statsNav')
  await page.waitForSelector('.summary')
  await page.waitForTimeout(150)
  assert.deepEqual(errors,[])
  const counts = await page.locator('.summary b').allTextContents()
  assert.deepEqual(counts.slice(1),['2','88%','1'])
  console.log('Passed both colors, correction, castling, completion and persistence.',counts)
} finally { await browser.close() }
