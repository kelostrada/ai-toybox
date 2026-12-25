/* Replay real browser touch events and inspect what went to the painter.
   The production scripts have no test hook or alternate animation path. */
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_DIR || 'playwright-core');
const source = process.env.PP_URL || pathToFileURL(join(__dirname, '../../public/pocket-planets/index.html')).href;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.P_BROWSER,
    headless: true,
    args: ['--mute-audio']
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: 'en'
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      let frame,
        time = 0;
      window.requestAnimationFrame = (fn) => {
        frame = fn;
      };
      window.advance = (n) => {
        for (let i = 0; i < n; i++) {
          window.painted = [];
          frame((time += 60));
        }
      };
    });
    await page.goto(source);
    await page.evaluate(() => {
      const draw = Worlds.draw;
      Worlds.draw = (g, p, ...args) => {
        window.painted.push(p);
        return draw(g, p, ...args);
      };
    });
    const advance = (n) => page.evaluate((n) => window.advance(n), n);
    const count = () => page.evaluate(() => window.painted.length);
    const tap = (x, y) => page.touchscreen.tap(x, y);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, p) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
    const reset = async () => {
      await page.locator('#reset').tap();
      await advance(1);
    };
    const track = async (cx, cy, dx, dy) => {
      const sample = Array.from({ length: 17 }, (_, i) => [
        Math.round(cx + dx * Math.cos((i * Math.PI) / 8)),
        Math.round(cy + dy * Math.sin((i * Math.PI) / 8))
      ]);
      await touch('touchStart', sample[0]);
      for (const p of sample.slice(1)) await touch('touchMove', p);
      await touch('touchEnd');
      await advance(5);
      const points = await page.evaluate(() => window.painted.at(-1).pts);
      for (const [x, y] of sample) {
        assert.ok(
          points.some(([a, b]) => Math.hypot(a * 390 - x, b * 844 - y) < 2),
          'touch point preserved'
        );
      }
    };
    await advance(1);
    assert.equal(await count(), 3);
    await reset();
    assert.equal(await count(), 0);
    await track(143, 286, 90, 90);
    await track(247, 286, 90, 90);
    assert.equal(await count(), 2);
    const { x, y } = await page.evaluate(() => Tracks.crossings(painted[0].wire, painted[1].wire, 15)[0]);
    for (const text of [/moon/, /bubbles/, /garlands/]) {
      await tap(x, y);
      assert.match(await page.locator('#caption').textContent(), text);
      await advance(1);
    }
    const position = () => page.evaluate(() => ({ x: painted[1].x, y: painted[1].y }));
    const start = await position();
    for (let i = 1; i <= 3; i++) {
      const current = await position();
      await tap(current.x, current.y);
      await advance(2);
      assert.equal(await page.evaluate(() => painted[1].hits), i);
    }
    await advance(34);
    const after = await position();
    assert.ok(Math.hypot(start.x - after.x, start.y - after.y) > 10);
    await touch('touchStart', [81, 619]);
    await touch('touchMove', [166, 655]);
    await touch('touchCancel');
    await advance(1);
    assert.equal(await count(), 2, 'a cancelled gesture left no planet');
    await reset();
    // A blank replay button restores the original three.
    await reset();
    assert.equal(await count(), 3);
    await reset();
    assert.equal(await count(), 0);
    for (const x of [103, 161, 229, 287]) await tap(x, x === 103 || x === 287 ? 140 : 100);
    assert.match(await page.locator('#caption').textContent(), /heard the bells/);
    await advance(2);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => document.querySelector('#glass').width > 800, null, {
      polling: 25,
      timeout: 2000
    });
    await tap(146, 223);
    await advance(6);
    assert.equal(await count(), 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector('#glass').width < 400, null, {
      polling: 25,
      timeout: 2000
    });
    await advance(1);
    assert.equal(await count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      'Touch paths, all three crossing gifts, repeated taps, motion, cancellation, replay, bells and rotation passed.'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
