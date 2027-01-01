import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'

const engine = process.env.BROWSER==='webkit' ? webkit : chromium
const browser = await engine.launch(engine===chromium ? {channel:'chrome'} : {})
try {
  const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  page.setDefaultTimeout(5000)
  const cdp = engine===chromium && await page.context().newCDPSession(page)
  // Exercise both ways a home-screen launch can be reported.
  await page.addInitScript(ios=>{
    if (ios) Object.defineProperty(navigator,'standalone',{value:true})
    else {
      const query = window.matchMedia.bind(window)
      window.matchMedia = media=>query(media==='(display-mode: standalone)'?'all':media)
    }
  },engine===webkit)
  await page.goto('http://127.0.0.1:18731/first-moves/')
  async function size([width,height,top=0,bottom=0,side=0]) {
    await page.setViewportSize({width,height})
    if (cdp) await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom,left:side,right:side}})
    else await page.evaluate(({top,bottom,side})=>{
      document.body.style.padding=top+'px '+side+'px '+bottom+'px'
      document.body.style.setProperty('--vertical-insets',(top+bottom)+'px')
    },{top,bottom,side})
  }
  const phone = [390,844,47,34]
  await size(phone)
  const board = ()=>page.locator('#board').boundingBox()
  const positions = ()=>page.evaluate(()=>[
    scrollX,scrollY,visualViewport.offsetTop,...['body','main','.lesson','#feedback'].map(q=>document.querySelector(q).scrollTop)
  ])
  const still = async()=>assert.deepEqual(await positions(),[0,0,0,0,0,0,0])
  async function swipe(x,y,dx,dy) {
    // Mobile WebKit exposes taps and pointer drags but no synthetic touch swipes.
    if (!cdp) {
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+dx,y+dy,{steps:8})
      return page.mouse.up()
    }
    const touch = (type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',[{x,y}])
    for (let n=1;n<=10;n++) await touch('touchMove',[{x:x+n*dx/10,y:y+n*dy/10}])
    await touch('touchEnd',[])
    await page.waitForTimeout(100)
  }
  async function scroll(selector) {
    const panel = page.locator(selector)
    const {x,y,width,height} = await panel.boundingBox()
    assert.equal(await panel.evaluate(el=>getComputedStyle(el).overflowY),'auto')
    if (cdp) await swipe(x+width/2,y+height*.7,0,-Math.min(180,height*.6))
    else await panel.evaluate(el=>el.scrollBy(0,180))
    assert.ok(await panel.evaluate(el=>el.scrollTop>0),selector)
    assert.equal(await page.evaluate(()=>window.scrollY),0)
  }
  await page.fill('#name','App-'+Date.now()+engine.name())
  await page.tap('#welcome button')
  await page.tap('#statsNav')
  await scroll('main')
  await page.tap('#trainNav')
  await still()
  await page.tap('#statsNav')
  await page.tap('[data-line=italian][data-side=w]')
  const screens=[phone,[375,812,44,34],[430,932,59,34],[390,700],[375,667,20],[320,568,20],
    [568,320],[844,390,0,21,47],[932,430,0,21,59],[768,1024,24,20],[1024,768,24,20],[900,600,24,20]]
  for (const screen of screens) {
    await size(screen)
    const [width,height,top=0,bottom=0,side=0] = screen
    const metrics = await page.evaluate(()=>['html','body','main','.lesson','#feedback'].map(q=>{
      const el = document.querySelector(q)
      return [el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]
    }))
    assert.ok(metrics.flat().every(n=>n<=1),screen+' '+JSON.stringify(metrics))
    for (const selector of ['#board','#hint','#next','#about']) {
      const r = await page.locator(selector).boundingBox()
      assert.ok(r.y>=top && r.x>=side && r.y+r.height<=height-bottom+1 && r.x+r.width<=width-side+1,screen+' '+selector)
    }
  }
  await size(phone)
  const initial = await board()
  // A native link or image drag onto the board can navigate away in WebKit.
  assert.ok(await page.locator('.brand,.brand img').evaluateAll(nodes=>nodes.every(node=>!node.draggable)))
  await swipe(32,70,0,210)
  assert.equal(await page.textContent('#title'),'Italian Game')
  await swipe(135,640,0,-180)
  await swipe(6,365,110,-115)
  await still()
  assert.deepEqual(await board(),initial)
  const pawn = await page.locator('[data-square=e2]').boundingBox()
  // Miss e4 by one file, then immediately retry with the same pawn.
  await swipe(pawn.x+pawn.width/2,pawn.y+pawn.height/2,pawn.width,-2*pawn.height)
  assert.equal(await page.locator('#board.interactive [data-square=e2][data-piece=wp]').count(),1)
  assert.equal(await page.locator('.wrong,.guide').count(),0)
  await swipe(pawn.x+pawn.width/2,pawn.y+pawn.height/2,0,-2*pawn.height)
  await page.waitForSelector('[data-square=e4][data-piece=wp]')
  await page.waitForSelector('#board.interactive')
  await still()
  assert.deepEqual(await board(),initial)
  await page.tap('#statsNav')
  await page.tap('.brand')
  await page.waitForSelector('#board.interactive')
  assert.equal(await page.locator('[data-square=e4]').getAttribute('data-piece'),'wp')
  await page.tap('#about')
  await scroll('#help')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#help',{state:'hidden'})
  await page.evaluate(()=>document.querySelector('#feedback span').textContent='Long explanation. '.repeat(60))
  await scroll('#feedback')
  assert.deepEqual(await board(),initial)
  await page.tap('#hint')
  await still()
  console.log(engine.name(),'passed installed layout, scroll boundaries, piece drag, progress, help and overflow text')
} finally { await browser.close() }
