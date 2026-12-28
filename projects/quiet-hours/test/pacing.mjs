// Counts how often the house is drawn: seldom while nobody touches it, often while somebody does.
//   node projects/quiet-hours/test/pacing.mjs          about a minute, in Google Chrome
import { open, serve, sleep, visit } from '../tools/page.mjs';

let failures = 0;
const check = (good, what, seen) => {
  if (!good) failures++;
  console.log(good ? 'ok  ' : 'FAIL', what, JSON.stringify(seen));
};

// A screen that refreshes `hz` times a second, whatever this computer has. And a page that can be hidden.
const screen = (hz) => `(() => {
  let waiting = [], n = 0, hidden = false;
  const start = performance.now();
  window.requestAnimationFrame = (f) => waiting.push(f);
  setInterval(() => {
    const tick = Math.floor((performance.now() - start) * ${hz} / 1000);
    if (tick <= n) return;
    n = tick;
    const now = waiting;
    waiting = [];
    for (const f of now) f(start + n * 1000 / ${hz});
  }, 1);
  Object.defineProperty(document, 'hidden', { get: () => hidden });
  window.hide = (b) => { hidden = b; document.dispatchEvent(new Event('visibilitychange')); };
  // Drawing itself is not what is measured here, and this computer may have no graphics card.
  addEventListener('DOMContentLoaded', () => {
    const { stage } = QH.debug, { draw } = stage;
    window.draws = 0;
    stage.draw = function (t, dt, reader) {
      window.draws++;
      if (!window.light) return draw.call(this, t, dt, reader);
      this.frame++;
      this.watchPace(dt);
    };
  });
})()`;

const rate = (page, ms = 1500) =>
  page.evaluate(async (ms) => {
    const n = draws, t = performance.now();
    await new Promise((done) => setTimeout(done, ms));
    return Math.round(((draws - n) * 1000) / (performance.now() - t));
  }, ms);

const site = await serve();
for (const hz of [60, 120]) {
  const { browser, page, problems } = await open({ init: screen(hz) });
  await visit(page, site.url);
  await page.evaluate(() => {
    QH.debug.visitors.next = Infinity;
    window.light = true;
  });
  await sleep(3500);
  const quality = await page.evaluate(() => QH.debug.stage.quality);
  const idle = await rate(page, 9000);
  check(idle >= 26 && idle <= 32, `${hz} Hz: about 30 while nobody touches it`, idle);
  const after = await page.evaluate(() => [QH.debug.stage.quality, QH.debug.stage.pace]);
  check(after[0] === quality && after[1] < 24, `${hz} Hz: and that does not make the picture coarser`, after);

  await page.evaluate(() => QH.debug.stage.setQuality(0.8));
  await sleep(10000);
  const coarse = await page.evaluate(() => QH.debug.stage.quality);
  check(coarse === 0.8, `${hz} Hz: nor finer, as nobody knows yet whether there is time for that`, coarse);
  await page.evaluate(() => QH.debug.stage.setQuality(1));

  await page.mouse.move(300, 300);
  const moving = await rate(page);
  check(moving >= 50 && moving <= 63, `${hz} Hz: about 60 after the mouse has moved`, moving);
  await sleep(2000);
  await page.mouse.down();
  await sleep(3000);
  const holding = await rate(page);
  check(holding >= 50 && holding <= 63, `${hz} Hz: and for as long as a finger is down`, holding);
  await page.mouse.up();
  await sleep(3000);
  const again = await rate(page);
  check(again >= 26 && again <= 32, `${hz} Hz: then 30 again`, again);
  await page.keyboard.press('z');
  const zooming = await rate(page, 600);
  check(zooming >= 48 && zooming <= 65, `${hz} Hz: 60 while coming closer`, zooming);

  await page.evaluate(() => hide(true));
  const hidden = await rate(page, 500);
  await page.evaluate(() => hide(false));
  const back = await rate(page, 500);
  check(hidden === 0 && back > 20, `${hz} Hz: nothing in the background, and it goes on afterwards`, { hidden, back });
  check(!problems.length, `${hz} Hz: no errors`, problems);
  await browser.close();
}
site.close();
console.log(failures ? `${failures} failed` : 'all good');
process.exit(failures ? 1 : 0);
