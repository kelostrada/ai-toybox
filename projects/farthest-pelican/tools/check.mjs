// Opens the page in Chrome and tries what a visitor can do, then in Safari's engine as an iPhone. Takes about half a minute.
// usage: node tools/check.mjs [address]     (without an address it opens the page in public/)
import { chromium, webkit, devices } from 'playwright-core';
import { readFile } from 'node:fs/promises';

const address = process.argv[2] || new URL('../../../public/farthest-pelican/index.html', import.meta.url).href;
const chrome = await chromium.launch({ channel: 'chrome', args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] }), safari = await webkit.launch().catch(() => null);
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
      const start = AudioBufferSourceNode.prototype.start; window.started = 0; AudioBufferSourceNode.prototype.start = function (...when) { window.started++; return start.apply(this, when); };
      window.loudness = () => { const wave = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(wave); return Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length); };
    });
    const state = () => page.evaluate(() => pelican.Sound.ctx && pelican.Sound.ctx.state);
    ok('silent until asked', !await state());
    await page.click('#sound'); ok('Sound makes sound', await until(page, () => window.ear && loudness() > .01));
    await page.click('#pause'); ok('Pause stops it', await until(page, () => pelican.Sound.ctx.state === 'suspended'));
    await page.click('#pause'); ok('Ride brings it back', await until(page, () => pelican.Sound.ctx.state === 'running'));
    const call = () => page.evaluate(async () => { await pelican.Sound.ctx.suspend(); const before = started; await new Promise(done => setTimeout(done, 600)); return started - before; });     // stops the sound from outside while the ride goes on
    ok('a phone call leaves no sounds waiting', await call() === 0);
    await page.mouse.click(600, 200); ok('the next tap brings the sound back', await until(page, () => pelican.Sound.ctx.state === 'running'));
    await call(); await page.click('#sound'); ok('so does the Sound button', await until(page, () => pelican.Sound.ctx.state === 'running'));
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

  /* In silent mode an iPhone mutes a page unless its sound counts as media: by asking, or by way of a player where asking is not allowed. */
  async iphone(visit, ok) {
    const page = await visit('', devices['iPhone 15'], () => { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.player = this; return play.call(this); }; });
    const asked = () => navigator.audioSession.type === 'playback' && !window.player, letGo = () => navigator.audioSession.type === 'auto' && (!window.player || (player.paused && player.muted)), stopped = () => pelican.Sound.ctx.state === 'suspended';
    const tryIt = async (where, ride, media) => {
      await ride.tap('#sound'); ok(where + ': sound counts as media', await until(ride, media) && await until(ride, () => pelican.Sound.ctx.state === 'running'));
      await ride.tap('#pause'); ok(where + ': Pause gives the speaker back', await until(ride, stopped) && await ride.evaluate(letGo));
      await ride.tap('#pause'); ok(where + ': Ride takes it again', await until(ride, media));
      await ride.tap('#sound'); ok(where + ': switching off gives it back too', await until(ride, stopped) && await ride.evaluate(letGo));
    };
    await tryIt('its own page', page, asked);
    const html = address.startsWith('file:') ? await readFile(new URL(address), 'utf8') : await (await fetch(address)).text();
    await page.setContent('<meta name="viewport" content="width=device-width"><iframe sandbox="allow-scripts" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>');
    await page.locator('iframe').evaluate((frame, html) => { frame.srcdoc = html; }, html.slice(0, html.indexOf('</script>') + 9));       // without what a host adds after our own script
    const ride = page.frames()[1]; await ready(ride);
    await tryIt('inside another page', ride, () => navigator.audioSession.type === 'auto' && window.player && !player.paused && !player.muted && player.currentTime > 0);
  },

  async calm(visit, ok) {
    const page = await visit('', { reducedMotion: 'reduce' }), still = await page.evaluate(() => pelican.App.paused);
    ok('waits when motion is unwelcome', still && await page.textContent('#pause') === 'Ride');
    await page.click('#pause'); ok('and rides when asked', await until(page, () => !pelican.App.paused && pelican.App.v > 1));
  }
};

let failed = 0; const ready = page => page.waitForFunction(() => window.pelican && pelican.App.T && document.getElementById('far').textContent);
await Promise.all(Object.entries(checks).map(async ([name, check]) => {
  const browser = name === 'iphone' ? safari : chrome; if (!browser) return console.log(name + "\n  skipped: it needs Safari's engine, from npx playwright-core install webkit");
  const lines = [], pages = [], ok = (what, good, why = '') => { failed += !good; lines.push((good ? '  ok    ' : '  FAIL  ') + what + (why && ': ' + why)); };
  const visit = async (hash = '', options = {}, first) => {
    const page = await (await browser.newContext({ viewport: { width: 1200, height: 760 }, ...options })).newPage(); pages.push(page);
    page.on('pageerror', e => ok('no errors', false, e.message)); page.on('console', m => m.type() === 'error' && ok('nothing red in the console', false, m.text()));
    if (first) await page.addInitScript(first);
    await page.goto(address + hash); await ready(page); return page;
  };
  try { await check(visit, ok); for (const frame of pages.flatMap(page => page.frames())) if (await frame.evaluate(() => window.pelican && pelican.gl.getError())) ok('no WebGL errors', false); } catch (e) { ok('ran to the end', false, e.message.split('\n')[0]); }
  console.log([name, ...lines].join('\n'));
}));
await chrome.close(); await safari?.close();
console.log(failed ? failed + ' failed' : safari ? 'all good' : 'all good, apart from the iPhone that was skipped'); process.exit(failed ? 1 : 0);
