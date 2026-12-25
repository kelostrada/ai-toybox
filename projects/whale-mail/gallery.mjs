// Take one native-size frame of an actual round. Chromium never plays audio.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:840,height:480},locale:'en-GB'});
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  await page.goto(new URL('../../public/whale-mail/index.html',import.meta.url).href);
  await page.evaluate(()=>document.fonts.ready);
  assert.deepEqual(errors,[]);
  await page.mouse.click(180,131);
  await page.waitForTimeout(580);
  await page.mouse.click(730,116);
  await page.waitForTimeout(1140);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>mail.filter(m=>m.leg==='out').length),2);
  const cdp=await page.context().newCDPSession(page);
  const frame=await cdp.send('Page.captureScreenshot',{format:'webp',quality:90});
  await writeFile(new URL('../../public/toybox/whale-mail.webp',import.meta.url),Buffer.from(frame.data,'base64'));
} finally { await browser.close() }
