import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const url=process.env.SITE||new URL('../../../public/dino-echo/index.html',import.meta.url).href;
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:960,height:540},hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url);
  const wait=t=>page.waitForTimeout(t);
  const shot=async label=>{if(process.env.PICTURES)await page.screenshot({path:'node_modules/.shots/'+label+'.png'})};
  const tap=async (x,y)=>page.touchscreen.tap(x,y);
  const has=async text=>assert.ok((await page.locator('#caption').textContent()).includes(text),await page.locator('#caption').textContent());
  await page.click('#lang');
  await tap(580,128);await wait(70);await tap(589,130);await has('nose');
  await wait(1650);await shot('bug');
  await wait(1100);await has('CHOO');
  await page.click('#reset');
  await tap(622,321);await has('splash');
  await wait(395);await shot('fish');
  await tap(621,311);await has('Pop');
  await page.click('#reset');
  await tap(39,251);await has('mango');
  await wait(640);await shot('mango');
  await tap(41,312);await has('crown');
  await wait(2210);await has('Yum');await shot('crown');
  await page.click('#reset');
  await page.mouse.move(225,183);await page.mouse.down();
  for(let i=0;i<30;i++){
    const u=i/29;
    await page.mouse.move(225+u*392,183+65*Math.sin(10*u));
  }
  await shot('stroke');await page.mouse.up();
  await wait(1070);await shot('answer');
  await page.click('#reset');
  for(let i=0;i<3;i++){await tap(488,298);await wait(220)}
  await has('mango');
  await page.click('#nap');await wait(500);await shot('nap');
  assert.deepEqual(errors,[]);
  console.log('Butterfly and sneeze, fish, bubble, fern, mango, flower crown, stroke, repeated tap and nap passed');
}finally{await browser.close()}
