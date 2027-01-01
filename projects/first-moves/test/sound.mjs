import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const local='http://127.0.0.1:18731/first-moves/'
const live=process.env.FM_PUBLIC==='1'
const engine=process.env.BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
const clips=['move','capture','check'].map(kind=>{
  const wav=readFileSync(new URL('../src/sounds/'+kind+'.wav',import.meta.url))
  const length=wav.readUInt32LE(wav.indexOf('data')+4)
  return [Math.round(1000*length/wav.readUInt32LE(28)),kind]
})
try {
  const page=await browser.newPage({locale:'pl-PL',isMobile:true,hasTouch:true,viewport:{width:393,height:852},
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'})
  page.setDefaultTimeout(5800)
  const errors=[]
  page.on('pageerror',err=>errors.push(err))
  // Use real decoded samples in both the Safari tab and installed layout.
  await page.addInitScript(entries=>{
    Object.defineProperty(navigator,'standalone',{value:location.search!=='?tab'})
    localStorage.setItem('first-moves:v1:side','w')
    const names=new Map(entries)
    window.heard=[]
    window.mediaPlays=0
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(...args) {
      this.addEventListener('playing',()=>window.mediaPlays++,{once:true})
      return play.apply(this,args)
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      const samples=this.buffer.getChannelData(0)
      const peak=samples.reduce((n,x)=>Math.max(n,Math.abs(x)),0)
      if(this.context.state!=='running' || peak<0.05 || peak>=1) throw Error('Invalid playback')
      heard.push(names.get(Math.round(1000*this.buffer.duration)))
      return start.apply(this,args)
    }
  },clips)
  if(live) await page.route('**/api.php',async route=>{
    const response=await fetch(local+'api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:route.request().postData()})
    await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  // This position starts with a capture and finishes with a mating capture.
  await page.route('**/puzzles/L12.json',async route=>{
    const data=await (await route.fetch()).json()
    await route.fulfill({json:{'05qB7':data['05qB7']}})
  })
  const expectSounds=async(...expected)=>{
    if(expected.length) await page.waitForFunction(n=>heard.length>=n,expected.length)
    assert.deepEqual(await page.evaluate(()=>heard.splice(0)),expected)
  }
  const sq=s=>page.locator('[data-square='+s+']:visible')
  const move=async(a,b)=>{await sq(a).tap();await sq(b).tap()}
  const level=async n=>{
    await page.tap('#allLevels')
    await page.tap('#puzzleBody [data-stop="'+n+'"]')
    await page.tap('#playPuzzle')
    await page.waitForSelector('#puzzleBoard.interactive')
  }
  const url=live?'https://api.kelostrada.pl/ai/first-moves/':local
  await page.goto(url+'?tab')
  await page.fill('#name',randomBytes(12).toString('hex'))
  await page.tap('#welcome button')
  await page.tap('#statsNav')
  await page.tap('[data-line=scandi][data-side=w]')
  await move('e2','e5') // slip
  await move('d2','d4') // legal but rejected
  await page.waitForSelector('#board.interactive')
  await page.tap('#hint')
  await expectSounds()
  await move('e2','e4')
  await expectSounds('move','move')
  await sq('e4').dragTo(sq('d5'))
  await expectSounds('capture','capture')
  await sq('b1').dragTo(sq('c3'))
  await expectSounds('move')
  await page.tap('#puzzlesNav')
  await page.waitForSelector('#board [data-square=a5][data-piece=bq]',{state:'attached'})
  await level(7)
  await move('a1','a8')
  await expectSounds('check')
  await page.tap('#puzzleReview')
  await page.tap('#replayNext')
  await expectSounds('check')
  await page.tap('#puzzleBack')
  await level(12)
  await expectSounds('capture')
  await move('c8','c1')
  await expectSounds('check')
  await page.tap('#account')
  assert.equal(await page.isChecked('#sound'),true)
  await page.tap('#testSound')
  await expectSounds('check')
  if(engine===webkit) assert.equal(await page.evaluate(()=>navigator.audioSession?.type),'playback')
  await page.tap('#sound')
  assert.equal(await page.isDisabled('#testSound'),true)
  if(engine===webkit) assert.equal(await page.evaluate(()=>navigator.audioSession?.type),'auto')
  await page.tap('#done')
  await page.goto(url)
  await page.tap('#account')
  assert.equal(await page.isChecked('#sound'),false)
  await page.tap('#done')
  await level(9)
  await move('e1','g1')
  await page.waitForSelector('#puzzleNext')
  await page.waitForFunction(()=>document.querySelector('#puzzleBoard').getAnimations({subtree:true}).every(a=>a.playState==='finished'))
  await expectSounds()
  await page.tap('#account')
  await page.tap('#sound')
  await expectSounds('move') // preview when enabling
  await page.tap('#done')
  await page.tap('#retryPuzzle')
  await move('e1','g1')
  await expectSounds('move') // castle is one move
  await page.tap('#puzzleBack')
  await page.emulateMedia({reducedMotion:'reduce'})
  await level(11)
  await expectSounds('move')
  await move('e5','d6')
  await expectSounds('capture') // en passant
  await page.addInitScript(()=>{
    window.AudioContext=window.webkitAudioContext=undefined
  })
  await page.reload()
  await level(1)
  await move('a1','a6')
  await page.waitForSelector('#puzzleNext')
  await page.waitForFunction(()=>window.mediaPlays>0)
  await expectSounds()
  assert.deepEqual(errors,[])
  console.log(engine.name(),live?'public':'local','passed chess sounds, replay, mute, special moves and media playback fallback.')
} finally { await browser.close() }
