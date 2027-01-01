import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'

const engine=process.env.BROWSER==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
const screens=[[390,844,47,34],[393,852,59,34],[375,812,44,34],[430,932,59,34],[390,700],
  [375,667,20],[320,568,20],[568,320],[844,390,0,21,47],[932,430,0,21,59],
  [768,1024,24,20],[1024,768,24,20],[900,600,24,20],[1280,800],[1280,650]]
try{
 const page=await browser.newPage({locale:'pl-PL',isMobile:true,hasTouch:true,viewport:{width:393,height:852}})
 const errors=[]
 page.setDefaultTimeout(5000)
 page.on('pageerror',err=>errors.push(err))
 await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
 await page.goto('http://127.0.0.1:18731/first-moves/')
 await page.fill('#name','map'+Date.now()+engine.name())
 await page.tap('#welcome button')
 await page.tap('#puzzlesNav')
 async function pick(n) {
   await page.tap('#allLevels')
   await page.tap('#puzzleBody [data-stop="'+n+'"]')
 }
 async function size([width,height,top=0,bottom=0,side=0]){
   await page.setViewportSize({width,height})
   await page.evaluate(({top,bottom,side})=>{
     document.body.style.padding=top+'px '+side+'px '+bottom+'px'
     document.body.style.setProperty('--vertical-insets',(top+bottom)+'px')
   },{top,bottom,side})
 }
 async function check(id) {
   for(const screen of screens) {
     await size(screen)
     const issues=await page.evaluate(()=>{
       const box=el=>el.getBoundingClientRect()
       const main=box(document.querySelector('main'))
       const problems=[]
       for(const el of document.querySelectorAll('body,main,.top,nav,.trailChapter,.trailFooter,.taskActions,.taskPanel,.taskTop,#taskTitle,#puzzles')) {
         if(el.scrollHeight-el.clientHeight>2 || el.scrollWidth-el.clientWidth>2) problems.push([el.className || el.nodeName,el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth])
       }
       for(const el of document.querySelectorAll('.stop,.taskActions button,.startButtons button,.taskTop button,#puzzleBoard,.trailTop,.trailChoice,.trailChapter')){
         const r=box(el)
         if(r.left<main.left-1 || r.right>main.right+1 || r.top<main.top-1 || r.bottom>main.bottom+1) problems.push([el.id || el.className,'off screen',r.x,r.y,r.width,r.height])
       }
       if(document.querySelector('nav').getBoundingClientRect().right>document.querySelector('#account').getBoundingClientRect().left) problems.push('nav overlap')
       return problems
     })
     if(issues.length) errors.push({id,screen,issues})
   }
 }
 await check('map')
 await pick(1)
 await page.tap('#playPuzzle')
 await check('first')
 await page.tap('#puzzleHint')
 await page.tap('#puzzleBoard [data-square=a1]')
 await page.tap('#puzzleBoard [data-square=a6]')
 await page.waitForSelector('#puzzleNext')
 await check('solved')
 await page.tap('#puzzleBack')
 await pick(21)
 await check('long titles')
 await page.tap('#playPuzzle')
 await page.waitForSelector('#puzzleBoard.interactive')
 await check('advanced')
 await page.tap('#puzzleHint')
 await page.tap('#puzzleHint')
 await check('hint')
 await page.tap('#account')
 await page.tap('#menuLanguage [data-lang=en]')
 await page.tap('#done')
 await check('EN')
 assert.deepEqual(errors,[])
 console.log(engine.name(),'passed puzzle layout on',screens.length,'screens, including installed safe areas')
}finally{await browser.close()}
