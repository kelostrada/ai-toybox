import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  page.setDefaultTimeout(5000)
  const shot = id => process.env.SHOTS && page.screenshot({path:'/tmp/fm-'+id+'.png',fullPage:true})
  const check = async (label) => {
    const {width,height} = page.viewportSize()
    await shot(label+'-'+width+'-'+height)
    const result = await page.evaluate(() => ({
      width:document.body.scrollWidth,
      bottom:document.querySelector('#next').getBoundingClientRect().bottom + scrollY,
      board:document.querySelector('#board').getBoundingClientRect().width
    }))
    console.log(label,width,height,result)
    assert.ok(result.width<=width)
    assert.ok(result.bottom<=height+1)
    if (width<500) assert.ok(result.board>=width*.92)
  }
  await page.goto('http://127.0.0.1:18731/first-moves/')
  await page.waitForSelector('.piece')
  await shot('phone-login')
  await page.fill('#name','Test-'+Date.now())
  await page.tap('#welcome button')
  await page.waitForSelector('#board.interactive')
  const sizes = [{width:390,height:844},{width:390,height:700},{width:320,height:568},{width:360,height:640},{width:412,height:732}]
  for (const size of sizes) {
    await page.setViewportSize(size)
    await check('discover')
  }
  await page.tap('#statsNav')
  await page.tap('[data-line=scandi][data-side=w]')
  await page.tap('#learn')
  for (const size of sizes) {
    await page.setViewportSize(size)
    await check('learn')
  }
  for(const key of ['e2','e4','e4','d5','b1','c3']){
    await page.waitForSelector('#board.interactive')
    await page.tap('[data-square='+key+']')
  }
  await page.waitForSelector('#feedback.check')
  for (const size of sizes) {
    await page.setViewportSize(size)
    await check('complete')
  }
  await page.tap('#notes')
  await shot('recap')
  await page.tap('#recap .close')
  await page.tap('#hint')
  await page.waitForSelector('#recall[aria-pressed=true]')
  assert.equal(await page.textContent('#title'),'Scandinavian Defense')
} finally { await browser.close() }
