import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
const engine = process.env.BROWSER==='webkit' ? webkit : chromium
const browser = await engine.launch(engine===chromium ? {channel:'chrome'} : {})
const revision = process.env.REVISION
const sizes = [{width:568,height:320},{width:1280,height:800},{width:1024,height:768},{width:844,height:390},{width:390,height:844},{width:375,height:667},{width:430,height:932}]
try {
  await Promise.all(sizes.map(async viewport=>{
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport,deviceScaleFactor:2})
    page.setDefaultTimeout(5000)
    if (revision) {
      for (const [file,contentType] of [['index.html','text/html'],['trainer.js','application/javascript'],['style.css','text/css']]) {
        const body = execFileSync('git',['show',revision+':public/first-moves/'+file])
        await page.route('**/first-moves/'+(file==='index.html'?'':file+'*'),r=>r.fulfill({body,contentType}))
      }
    }
    await page.goto('http://127.0.0.1:18731/first-moves/')
    await page.fill('#name','Test-'+Date.now()+viewport.width)
    await page.tap('#welcome button')
    await page.tap('#statsNav')
    await page.tap('[data-line=italian][data-side=w]')
    await page.evaluate(()=>{
      const sample = () => {
        const {x,y,width,height} = document.querySelector('#board').getBoundingClientRect()
        const frame = JSON.stringify([x,y,width,height,visualViewport.scale].map(n=>Math.round(n)))
        if (window.framesSeen.at(-1)!==frame) window.framesSeen.push(frame)
        requestAnimationFrame(sample)
      }
      window.framesSeen=[]
      sample()
    })
    for (const key of ['e2','e4','g1','f3','f1','c4']) {
      await page.waitForSelector('#board.interactive')
      await page.tap('[data-square='+key+']')
    }
    await page.waitForSelector('#feedback.star')
    const frames = await page.evaluate(()=>window.framesSeen)
    console.log(engine.name(),revision||'local',viewport,frames)
    await page.close()
    if (!revision) {
      assert.equal(frames.length,1)
      const [x,y,w,h]=JSON.parse(frames[0])
      assert.ok(x>=0 && y>=0 && x+w<=viewport.width && y+h<=viewport.height)
    }
  }))
} finally { await browser.close() }
