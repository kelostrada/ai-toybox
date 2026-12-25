import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const url=process.env.SITE||new URL('../../../public/dino-echo/index.html',import.meta.url).href;
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const w=+process.argv[2]||840,h=+process.argv[3]||480;
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(url);
  const wait=t=>page.waitForTimeout(t);
  const shot=async label=>{if(process.argv[2])await page.screenshot({path:'node_modules/.shots/'+label+'.png'})};
  const tap=async (x,y)=>page.touchscreen.tap(x*w,y*h);
  const has=async text=>assert.ok((await page.locator('#caption').textContent()).includes(text),await page.locator('#caption').textContent());
  const press=async id=>page.locator(id).getAttribute('aria-pressed');
  const tall=w<=h;
  if(!process.env.COVER)await page.click('#mute');
  await tap(.146,tall?.74:.81);
  await has('puka');
  await wait(600);assert.equal(await press('#dino4'),'true');
  await tap(.855,tall?.74:.81);
  await wait(1750);assert.equal(await press('#dino3'),'true');
  await shot('hatched');
  for(const [x,y,t] of [[.5,.62,280],[.245,.49,340],[.75,.54,245],[.24,.5,165],[.5,.62,500]]){await tap(x,y);await wait(t)}
  await page.mouse.move(.48*w,.645*h);await page.mouse.down();
  for(const [x,y] of [[.44,.52],[.49,.4],[.59,.48],[.64,.35]])await page.mouse.move(x*w,y*h,{steps:5});
  await page.mouse.up();
  await wait(890);await has('dolina');
  await wait(2120);await shot('festival');
  if(process.env.COVER){await wait(975);await shot('joy');await wait(710);await shot('rainbow')}
  await page.waitForFunction(()=>document.querySelector('#bloom').disabled===false,null,{timeout:12000});
  await has('bis');await shot('complete');
  const flower=await page.locator('#bloom').boundingBox();
  await page.touchscreen.tap(flower.x+flower.width/2,flower.y+flower.height/2);
  await has('dolina');
  await page.click('#reset');
  await wait(500);await has('taniec');
  assert.equal(await press('#dino4'),'false');
  assert.equal(await page.locator('#bloom').isHidden(),true);
  assert.deepEqual(errors,[]);
  console.log(w,h,'two hatchlings, free gestures, full finale, encore and mid-show reset passed');
}finally{await browser.close()}
