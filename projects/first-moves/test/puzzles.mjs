import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const local='http://127.0.0.1:18731/first-moves/'
const live=process.env.FM_PUBLIC==='1'
const engine=process.env.BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
const id=()=>randomBytes(12).toString('hex')
const name=id()
const profile=async()=> (await fetch(local+'api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})).json()
function pack(n) {
  return JSON.parse(readFileSync(new URL('../../../public/first-moves/puzzles/L'+n+'.json',import.meta.url)))
}
const alternate=Object.entries(pack(12)).find(([,row])=>row[4][0][1].includes(' '))
const double=Object.entries(pack(18))[0]
const master=Object.entries(pack(35))[0]
try{
  const page=await browser.newPage({locale:'pl-PL',isMobile:true,hasTouch:true,viewport:{width:393,height:852}})
  page.setDefaultTimeout(5800)
  await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
  const errors=[]
  let lose=false,lost=false,offline=false,tryPack=true
  page.on('pageerror',err=>errors.push(err))
  await page.route('**/*',async r=>{
    const req=r.request(),url=req.url()
    if(url.endsWith('/api.php')) {
      if(offline) return r.abort()
      const response=await fetch(local+'api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:req.postData()})
      assert.equal(response.status,200)
      if(lose && JSON.parse(req.postData()).events.length) {
        lose=false;lost=true;offline=true
        return r.abort()
      }
      return r.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
    }
    if(req.method()!=='GET') return r.abort()
    if(url.endsWith('/puzzles/L9.json') && tryPack){tryPack=false;return r.abort()}
    // Pin exact examples for the tactics part, verifying the shipped files.
    for(const [level,[key,data]] of [[12,alternate],[18,double],[35,master]]) {
      if(!url.endsWith('/puzzles/L'+level+'.json')) continue
      const response=await r.fetch()
      assert.deepEqual((await response.json())[key],data)
      return r.fulfill({json:{[key]:data}})
    }
    return r.continue()
  })
  const ready=()=>page.waitForSelector('#puzzleBoard.interactive')
  const sync=async()=>page.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.includes(':event:')))
  const login=async who=>{await page.fill('#name',who);await page.tap('#welcome button');await page.waitForSelector('nav')}
  const square=key=>page.locator('#puzzleBoard [data-square='+key+']')
  const move=async uci=>{
    await ready()
    await square(uci.slice(0,2)).tap()
    await square(uci.slice(2,4)).tap()
    if(uci.length===5) await page.tap('[data-promote='+uci[4]+']')
  }
  const jump=async n=>{
    await page.tap('#allLevels')
    await page.tap('#puzzleBody [data-stop="'+n+'"]')
    await page.tap('#playPuzzle')
  }
  const won=()=>page.waitForSelector('#puzzleNext')
  const back=()=>page.tap('#puzzleBack')
  const change=async code=>{
    await page.tap('#account')
    await page.tap('#menuLanguage [data-lang='+code+']')
    await page.tap('#done')
  }
  await page.goto(live?'https://api.kelostrada.pl/ai/first-moves/':local)
  await login(name)
  await page.tap('#statsNav')
  await page.tap('[data-line=italian][data-side=w]')
  await page.tap('#board [data-square=e2]')
  await page.tap('#board [data-square=e4]')
  await page.waitForSelector('#board.interactive')
  await sync()
  let before=await profile()
  await page.tap('#puzzlesNav')
  assert.equal(await page.locator('.stop').count(),6)
  await page.tap('#playPuzzle')
  await ready()
  const rect=await page.locator('#puzzleBoard').boundingBox()
  await page.tap('#puzzleInfo')
  assert.match(await page.textContent('#puzzleDialog'),/Wieża nie przeskakuje/)
  await page.tap('#understood')
  await move('a1b3') // illegal drops are ignored
  assert.deepEqual(await profile(),before)
  await move('a1b1')
  await page.waitForSelector('#taskNote.miss')
  await ready()
  assert.equal(await square('a1').getAttribute('data-piece'),'wr')
  await page.tap('#puzzleHint')
  assert.equal(await page.locator('#puzzleBoard .hinted').count(),1)
  await page.tap('#puzzleHint')
  await page.waitForSelector('#puzzleBoard .guide')
  await change('en')
  assert.match(await page.textContent('#taskNote'),/Rook a1/)
  await change('pl')
  assert.deepEqual(await page.locator('#puzzleBoard').boundingBox(),rect)
  await move('a1a6')
  await won()
  assert.match(await page.textContent('#taskStatus'),/5 XP/)
  await sync()
  assert.equal((await profile()).puzzles.hints,1)
  await page.tap('#puzzleReview')
  await page.tap('#replayPlay')
  await page.tap('#replayNext')
  assert.match(await page.textContent('#taskNote'),/Wxa6/)
  await page.tap('#reviewDone')
  await back()
  await page.tap('#reviewPuzzles')
  await move('a1a6')
  await won()
  await page.tap('#puzzleNext')
  await page.waitForSelector('#playPuzzle')
  assert.equal(await page.locator('#reviewPuzzles').count(),0)
  await page.tap('#playPuzzle')
  for(const uci of ['d7h7','f3f7','h5b5']) {
    await move(uci)
    await won()
    if(uci==='h5b5') assert.match(await page.textContent('#taskTitle'),/ukończony/)
    await page.tap('#puzzleNext')
  }
  await page.waitForSelector('.stop.passed[data-stop="1"]')
  assert.equal(await page.getAttribute('.stop[aria-pressed=true]','data-stop'),'2')
  await sync()
  const first=await profile()
  assert.equal(first.puzzles.solved,5)
  assert.equal(first.puzzles.levels.L1.seen.length,4)
  assert.equal(first.puzzles.streak,4)
  await page.reload()
  await page.waitForSelector('.stop.passed')
  assert.equal(await page.getAttribute('.stop[aria-pressed=true]','data-stop'),'2')
  await jump(9)
  await page.tap('#loadAgain')
  await move('e1g1')
  await won()
  assert.equal(await square('f1').getAttribute('data-piece'),'wr')
  await back()
  await jump(10)
  await move('e7e8n')
  await page.waitForSelector('#taskNote.miss')
  await move('e7e8q')
  await won()
  assert.equal(await square('e8').getAttribute('data-piece'),'wq')
  await back()
  await jump(11)
  await move('e5d6')
  await won()
  assert.equal(await square('d5').getAttribute('data-piece'),'')
  await back()
  await jump(12)
  await move(alternate[1][4][0][1].split(' ')[1])
  await won()
  assert.match(await page.textContent('#taskNote'),/Mat!/)
  await back()
  // The reload above created a fresh opening. Play one move before testing
  // that navigation keeps both boards in place.
  await page.tap('#statsNav')
  await page.tap('[data-line=italian][data-side=w]')
  await page.tap('#board [data-square=e2]')
  await page.tap('#board [data-square=e4]')
  await page.waitForSelector('#board.interactive')
  await sync()
  before=await profile()
  await page.tap('#puzzlesNav')
  await jump(18)
  const moves=double[1][2].split(' ')
  await move(moves[0])
  await ready()
  assert.equal(await page.locator('#taskMeter .filled').count(),1)
  await page.tap('#trainNav')
  assert.equal(await page.getAttribute('#board [data-square=e4]','data-piece'),'wp')
  await page.tap('#puzzlesNav')
  await move(moves[2])
  await won()
  await sync()
  await back()
  await jump(35)
  await ready()
  const count=(await profile()).revision
  lose=true
  for(const uci of master[1][2].split(' ').filter((_,i)=>!(i%2))) await move(uci)
  await won()
  assert.equal(lost,true)
  await page.waitForSelector('#sync')
  assert.match(await page.textContent('#puzzleLevel'),/1\/6/)
  offline=false
  await page.tap('#sync')
  await sync()
  const result=await profile()
  assert.equal(result.revision,count+4)
  assert.equal(result.puzzles.solved,11)
  assert.equal(result.puzzles.mistakes,2)
  assert.equal(result.puzzles.clean,9)
  assert.equal(result.rating,before.rating)
  assert.deepEqual(result.lines,before.lines)
  assert.deepEqual(result.drills,before.drills)
  await page.tap('#statsNav')
  assert.match(await page.textContent('.puzzleReport'),/Rozwiązane · 11/)
  await page.tap('[data-puzzles=review]')
  await ready()
  assert.match(await page.textContent('#taskTitle'),/Promocja/)
  await page.tap('#account')
  await page.tap('#switch')
  await login(id())
  await page.tap('#puzzlesNav')
  assert.equal(await page.locator('.stop.passed').count(),0)
  assert.equal(await page.textContent('.trailTotals span:last-child'),'0 XP')
  assert.deepEqual(errors,[])
  console.log(engine.name(),live?'public':'local','passed puzzles, reviews, retries, level progression and special moves with local API.')
}finally{await browser.close()}
