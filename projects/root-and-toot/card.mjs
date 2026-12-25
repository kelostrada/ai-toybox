// Capture the actual game by touching it. No special rendering path.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:1260,height:720},deviceScaleFactor:2/3,hasTouch:true});
  const time=new Date('2025-08-03T08:00:00Z');
  await page.clock.install({time});
  await page.clock.pauseAt(new Date(+time+1000));
  await page.goto(new URL('../../public/root-and-toot/index.html?lang=en',import.meta.url).href);
  const tap=(x,y)=>page.touchscreen.tap(x*1260,y*720);
  const advance=ms=>page.clock.runFor(ms);
  await tap(.136,.35);await tap(.38,.35);
  await tap(.865,.35);
  await advance(1540);
  await tap(.944,.55);await tap(.658,.786);
  await advance(340);
  await tap(.5,.113);
  await advance(2150);
  const png=await page.screenshot({path:process.argv[2]||'gameplay.png'});
  assert.equal(png.readUInt32BE(16),840);
  assert.equal(png.readUInt32BE(20),480);
} finally { await browser.close(); }
