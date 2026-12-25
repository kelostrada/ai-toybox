// Each test gets a disposable, muted headless browser. Fulfil requests straight
// from the public tree unless an HTTPS test address was supplied.
import {chromium, webkit} from 'playwright'
import {fileURLToPath} from 'node:url'
import {join,basename} from 'node:path'
import assert from 'node:assert/strict'
export const dir=fileURLToPath(new URL('../../../public/sock-circus/',import.meta.url))
const url=process.env.SOCK_URL||'http://localhost/sock-circus/'

export async function play(viewport,test,options={},before) {
  const apple=process.env.SOCK_ENGINE==='webkit'
  const browser=await (apple?webkit:chromium).launch({
    executablePath:process.env.SOCK_BROWSER,
    headless:true,args:apple?[]:['--mute-audio']
  })
  const errors=[]
  try {
    const page=await browser.newPage({viewport,deviceScaleFactor:1,...options})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url()+' '+r.status())})
    if(!process.env.SOCK_URL) await page.route('http://localhost/sock-circus/**',route=>{
      const path=new URL(route.request().url()).pathname
      return route.fulfill({path:join(dir,path.endsWith('/')?'index.html':basename(path))})
    })
    if(before) await before(page)
    await page.goto(url)
    await page.waitForSelector('#ring[data-ready]',{timeout:10000})
    await test(page)
  } finally {
    await browser.close()
    assert.deepEqual(errors,[])
  }
}
