import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { repertoire } from '../src/training.js'

const base = 'http://127.0.0.1:18731/first-moves/'
const engine = process.env.BROWSER==='webkit' ? webkit : chromium
const browser = await engine.launch(engine===chromium ? {channel:'chrome'} : {})
try {
  await Promise.all(['w','b'].map(async side=>{
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:700}})
    page.setDefaultTimeout(7500)
    const errors = []
    const shot = id => process.env.SHOTS && page.screenshot({path:'/tmp/fm-'+id+'-'+side+'.png'})
    page.on('pageerror',err=>errors.push(err))
    page.on('response',resp=>{if (!resp.ok()) errors.push(new Error(resp.url()+' '+resp.status()))})
    const name='Course-'+Date.now()+side+engine.name()
    await page.goto(base)
    await page.fill('#name',name)
    await page.tap('#welcome button')
    await page.tap('#statsNav')
    assert.match(await page.textContent('.course'),/5 openings in practice/)
    await page.tap('[data-line=italian][data-side='+side+']')
    const getLine=id=>repertoire.find(l=>l.id===id)
    const basic=getLine('italian'),main=getLine('italian-quiet')
    const branch=getLine(side==='w'?'italian-counters':'italian-open')
    async function play(line,mode) {
      await page.waitForSelector('#'+mode+'[aria-pressed=true]')
      for(let i=Number(side==='b');i<line.plies.length;i+=2) {
        const {from,to} = line.plies[i]
        await page.waitForSelector('#board.interactive')
        const expected = line.moves.slice(0,i)
        assert.deepEqual(await page.locator('#history span').allTextContents(),expected)
        assert.equal(await page.locator('#meter span').count(),line.moves.length/2)
        assert.equal(await page.locator('.guide').count(),Number(mode==='learn'))
        if (i===line.fork+1) {
          assert.match(await page.innerText('#feedback'),/instead of/)
          assert.ok(await page.locator('#meter span').nth(Math.floor(i/2)).evaluate(el=>el.classList.contains('newMoves')))
          await shot('fork')
        }
        await page.tap('[data-square='+from+']')
        await page.tap('[data-square='+to+']')
      }
      await page.waitForSelector(mode==='learn'?'#feedback.check':'#feedback.star')
      assert.deepEqual(await page.locator('#history span').allTextContents(),line.moves)
    }
    await play(basic,'recall')
    assert.equal(await page.textContent('#hint'),'Replay')
    await page.tap('#hint')
    await play(basic,'recall')
    await page.getByText('Go deeper',{exact:true}).waitFor()
    await shot('clean')
    await page.tap('#hint')
    await play(main,'learn')
    await page.tap('#hint')
    await play(main,'recall')
    await page.getByText('New reply',{exact:true}).waitFor()
    await page.tap('#hint')
    await page.waitForSelector('#learn[aria-pressed=true]')
    await page.tap('#recall')
    await play(branch,'recall')
    await page.tap('#statsNav')
    await page.tap('[data-expand=italian]')
    await page.tap('[data-expand='+branch.id+']')
    const details=page.locator('#details-'+branch.id)
    await details.scrollIntoViewIfNeeded()
    assert.match(await details.innerText(),/1 completed · 1 clean/)
    await shot('continuations')
    await page.setViewportSize({width:320,height:568})
    await page.tap('[data-expand=italian-quiet]')
    assert.equal(await page.evaluate(()=>document.body.scrollWidth),320)
    await page.tap('[data-line=italian-quiet][data-side='+side+']')
    assert.equal(await page.textContent('#subtitle'),main.variation)
    assert.deepEqual(errors,[])
    console.log(engine.name(),side,'passed starter, longer lesson, recall, changed reply and library replay')
    await page.close()
  }))
} finally { await browser.close() }
