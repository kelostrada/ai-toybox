import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const url=process.env.SITE||new URL('../../../public/dino-echo/index.html',import.meta.url).href;
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:+process.argv[2]||1080,height:+process.argv[3]||620}});
  page.on('pageerror',err=>{console.error(err);process.exitCode=1});
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(330);
  const shot=async label=>page.screenshot({path:'node_modules/.shots/'+label+'.png'});
  await shot(process.argv[4]||'wide');
  if(process.argv[5]){
    const {width:w,height:h}=page.viewportSize();
    const tap=(x,y)=>page.mouse.click(w*x,h*y);
    await tap(.49,.59);await page.waitForTimeout(250);await tap(.26,.55);await page.waitForTimeout(334);
    await tap(.349,.321);await page.waitForTimeout(277);
    console.log(await page.locator('#caption').textContent());
    await shot('dance');
    await page.waitForTimeout(975);await shot('echo');
  }
} finally {await browser.close()}
