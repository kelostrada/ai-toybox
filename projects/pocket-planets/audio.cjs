/* Listen only inside an isolated renderer. A zero-gain sink after the analyser
   and the browser's mute switch keep the speakers out of this check. */
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_DIR || 'playwright-core');
const source = process.env.PP_URL || pathToFileURL(join(__dirname, '../../public/pocket-planets/index.html')).href;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.P_BROWSER,
    headless: true,
    args: ['--mute-audio', '--autoplay-policy=user-gesture-required']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (destination, ...args) {
        if (destination !== this.context.destination) return connect.call(this, destination, ...args);
        const sink = this.context.createGain();
        sink.gain.value = 0;
        const meter = this.context.createAnalyser();
        meter.fftSize = 2048;
        window.meter = meter;
        connect.call(this, meter);
        connect.call(meter, sink);
        connect.call(sink, destination);
        return destination;
      };
      window.level = () => {
        if (!window.meter) return -1;
        const data = new Float32Array(window.meter.fftSize);
        window.meter.getFloatTimeDomainData(data);
        return data.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0);
      };
    });
    await page.goto(source);
    assert.equal(await page.evaluate(() => level()), -1, 'No output before a gesture');
    await page.touchscreen.tap(200, 218);
    await page.waitForFunction(() => level() > 0.001, null, { timeout: 2000 });
    const level = () => page.evaluate(() => window.level());
    console.log('First tap', await level());
    await page.locator('#sound').tap();
    await page.waitForTimeout(280);
    assert.ok((await level()) < 0.00002, 'Muted even with echoes ringing');
    await page.touchscreen.tap(422, 201);
    await page.waitForTimeout(160);
    assert.ok((await level()) < 0.00002, 'Playing while muted');
    await page.locator('#sound').tap();
    await page.waitForTimeout(110);
    const concert = await level();
    assert.ok(concert > 0.001 && concert < 1);
    console.log('Concert', concert);
    await page.locator('#reset').tap();
    // Play all six hand-built sounds in succession through the real synth.
    const peaks = await page.evaluate(async () => {
      const results = [];
      for (let k = 0; k < 6; k++) {
        Chimes.trick(k, k + 1, 0);
        await new Promise((resolve) => setTimeout(resolve, 148));
        results.push(window.level());
      }
      return results;
    });
    console.log('Six reactions', peaks);
    for (const peak of peaks) assert.ok(peak > 0.0001 && peak < 1);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
