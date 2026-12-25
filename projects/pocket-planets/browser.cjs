/* Silent, isolated browser checks. Run with Node and playwright-core.
   Step the animation clock without changing what the production code draws. */
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_DIR || 'playwright-core');
const root = join(__dirname, '../../public/pocket-planets/');
const local = pathToFileURL(root + '/').href;
const source = process.env.PP_URL || local + 'index.html';
const capture = process.env.CAPTURE;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.P_BROWSER,
    headless: true,
    args: ['--mute-audio']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 480 }, hasTouch: true, locale: 'en' });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (resp) => {
      if (resp.status() >= 400 && resp.url().startsWith(source)) errors.push(resp.url());
    });
    await page.addInitScript(() => {
      let frame,
        time = 0;
      window.requestAnimationFrame = (fn) => {
        frame = fn;
      };
      window.advance = (n) => {
        for (let i = 0; i < n; i++) frame((time += 75));
      };
    });
    const advance = (n) => page.evaluate((n) => window.advance(n), n);
    const caption = () => page.locator('#caption').textContent();
    const click = (x, y) => page.touchscreen.tap(x, y);
    async function shot(name) {
      if (capture) await page.screenshot({ path: join(capture, name + '.png') });
    }
    await page.goto(source);
    assert.deepEqual(errors, []);
    assert.match(await caption(), /loop/);
    await page.locator('#lang').tap();
    assert.match(await caption(), /pętel/);
    await page.locator('#sound').tap();
    assert.equal(await page.locator('#sound').getAttribute('aria-label'), 'Włącz dźwięk');
    await page.reload();
    assert.equal(await page.locator('#sound').getAttribute('aria-label'), 'Włącz dźwięk');
    await page.locator('#lang').tap();
    await page.locator('#sound').tap();
    for (let i = 0; i < 6; i++) {
      // Reset, then put the chosen world right under the tip of a finger.
      await page.locator('#reset').tap();
      for (let j = 0; j < i; j++) await click(90 + 82 * (j % 3), 165 + 150 * Math.floor(j / 3));
      await click(705, 187);
      assert.match(await caption(), [/sea/, /volcano/, /wind/, /mushroom/, /star/, /balloon/][i]);
      await advance(5);
      await page.mouse.move(705, 187);
      await page.mouse.down();
      const names = new Set();
      for (let j = 0; j < 3; j++) {
        await advance(j === 0 ? 13 : 36);
        names.add(await caption());
        if (capture && (j === 1 || (j === 0 && i === 0))) await shot('planet-' + i + '-' + j);
      }
      assert.equal(names.size, 3, 'each world has three different tricks');
      await page.mouse.up();
      await advance(5);
    }
    await page.locator('#reset').tap();
    await page.mouse.move(140, 321);
    await page.mouse.down();
    for (let i = 0; i < 32; i++)
      await page.mouse.move(240 + 100 * Math.sin(i * 0.2), 236 + 85 * Math.cos(i * 0.2) + 15 * Math.cos(i * 0.8));
    await page.mouse.up();
    assert.match(await caption(), /at sea/);
    await page.locator('#gift').tap();
    await advance(9);
    await click(422, 247);
    assert.match(await caption(), /conducting/);
    await advance(104);
    assert.match(await caption(), /sky sing/);
    await page.locator('#reset').tap();
    assert.match(await caption(), /loop/);
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1280, 720]
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        ([w, h]) => document.querySelector('#glass').width === w && document.querySelector('#glass').height === h,
        [width, height],
        { polling: 25, timeout: 2000 }
      );
      await click(width * 0.25, height * 0.25);
      await advance(5);
      await page.locator('#gift').tap();
      await advance(5);
      await shot('at-' + width);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await page.locator('#reset').tap();
    }
    const kinds = new Set();
    for (let i = 0; i < 3; i++) {
      await page.locator('#reset').tap();
      await click(116, 644);
      kinds.add(await caption());
      await advance(7);
      await click(120, 607);
      assert.match(await caption(), /net of stars|mouthful|garden in the sky/);
      await advance(12);
      if (capture)
        await page.screenshot({
          path: join(capture, 'guest-' + i + '.png'),
          clip: { x: 0, y: 392, width: 420, height: 328 }
        });
    }
    assert.equal(kinds.size, 3);
    await click(17, 360);
    assert.match(await caption(), /slow/);
    await click(1264, 360);
    assert.match(await caption(), /quicker/);
    await click(22, 22);
    assert.match(await caption(), /Violet/);
    assert.deepEqual(errors, []);
    console.log(
      'Six worlds, 18 encores, gestures, concert, language, mute, persistence, replay and rotation passed.'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
