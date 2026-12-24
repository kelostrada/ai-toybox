// Opens the page in Chrome and tries what a visitor can do. Takes about half a minute.
// usage: node tools/check.mjs [address]     (without an address it opens the page in public/)
import { chromium } from 'playwright-core';

const address = process.argv[2] || new URL('../../../public/farthest-pelican/index.html', import.meta.url).href;
const browser = await chromium.launch({ channel: 'chrome', args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] });
const until = (page, test, seconds = 10) => page.waitForFunction(test, null, { polling: 50, timeout: seconds * 1000 }).then(() => true, () => false);

const checks = {
  async links(visit, ok) {
    const page = await visit('#mars');
    ok('#mars opens on Mars', await until(page, () => pelican.App.leg === 4));
    await page.evaluate(() => { location.hash = '#andromeda'; });
    ok('another # rides on to Andromeda', await until(page, () => pelican.App.leg === 9));
    const lost = await visit('#nowhere');
    ok('an unknown # starts at the pier', await lost.evaluate(() => pelican.App.leg === 0));
  },

  async keys(visit, ok) {
    const page = await visit(), press = key => page.keyboard.press(key);
    await press('ArrowRight'); ok('→ goes to the next panel', await until(page, () => pelican.App.leg === 1));
    await press('ArrowLeft'); ok('← goes back', await until(page, () => pelican.App.leg === 0 && pelican.App.u > .1));
    await page.keyboard.down('Shift'); ok('Shift pedals harder', await until(page, () => pelican.App.v > 6)); await page.keyboard.up('Shift');
    await press('b'); ok('b rings the bell', await page.locator('.shout').count() > 0);
    await press('ArrowUp'); ok('↑ hops', await until(page, () => pelican.App.B.y > .1, 2));
    await press('p'); ok('p pauses', await page.evaluate(() => pelican.App.paused));
    await press(' '); ok('space rides on', await page.evaluate(() => !pelican.App.paused));
    await press('Escape'); ok('Esc opens the whole page', await until(page, () => pelican.App.page && pelican.App.z > .98));
  },

  async sound(visit, ok) {
    const page = await visit('', {}, () => {                                      // listen in on whatever reaches the speakers
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (to, ...rest) { if (to === this.context.destination && !window.ear) { window.ear = this.context.createAnalyser(); connect.call(this, window.ear); } return connect.call(this, to, ...rest); };
      window.loudness = () => { const wave = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(wave); return Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length); };
    });
    const state = () => page.evaluate(() => pelican.Sound.ctx && pelican.Sound.ctx.state);
    ok('silent until asked', !await state());
    await page.click('#sound'); ok('Sound makes sound', await until(page, () => window.ear && loudness() > .01));
    await page.click('#pause'); ok('Pause stops it', await until(page, () => pelican.Sound.ctx.state === 'suspended'));
    await page.click('#pause'); ok('Ride brings it back', await until(page, () => pelican.Sound.ctx.state === 'running'));
    await page.click('#sound'); ok('Sound switches it off', await until(page, () => pelican.Sound.ctx.state === 'suspended'));
  },

  async finale(visit, ok) {
    const page = await visit();
    await page.evaluate(() => pelican.rideTo(11));
    ok('the last panel opens into the whole page', await until(page, () => pelican.App.page && pelican.App.z > .98 && document.getElementById('whole').textContent === 'Ride again', 40));
    await page.click('#whole'); ok('Ride again starts at the pier', await until(page, () => !pelican.App.page && pelican.App.leg === 0));
  },

  async phone(visit, ok) {
    const page = await visit('', { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#keys button')].every(b => { const r = b.getBoundingClientRect(); return r.height >= 40 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    ok('the ride and its buttons fit', await fits());
    await page.tap('#whole'); await until(page, () => pelican.App.page && pelican.App.z > .98); ok('so does the whole page', await fits());
  },

  async calm(visit, ok) {
    const page = await visit('', { reducedMotion: 'reduce' }), still = await page.evaluate(() => pelican.App.paused);
    ok('waits when motion is unwelcome', still && await page.textContent('#pause') === 'Ride');
    await page.click('#pause'); ok('and rides when asked', await until(page, () => !pelican.App.paused && pelican.App.v > 1));
  }
};

let failed = 0;
await Promise.all(Object.entries(checks).map(async ([name, check]) => {
  const lines = [], pages = [], ok = (what, good, why = '') => { failed += !good; lines.push((good ? '  ok    ' : '  FAIL  ') + what + (why && ': ' + why)); };
  const visit = async (hash = '', options = {}, first) => {
    const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, ...options })).newPage(); pages.push(page);
    page.on('pageerror', e => ok('no errors', false, e.message)); page.on('console', m => m.type() === 'error' && ok('nothing red in the console', false, m.text()));
    if (first) await page.addInitScript(first);
    await page.goto(address + hash); await page.waitForFunction(() => window.pelican && pelican.App.T && document.getElementById('far').textContent); return page;
  };
  try { await check(visit, ok); for (const page of pages) if (await page.evaluate(() => pelican.gl.getError())) ok('no WebGL errors', false); } catch (e) { ok('ran to the end', false, e.message.split('\n')[0]); }
  console.log([name, ...lines].join('\n'));
}));
await browser.close();
console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
