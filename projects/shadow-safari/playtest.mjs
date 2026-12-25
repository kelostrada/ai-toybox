/* Run against the files on disk or pass a deployed URL as SAFARI_URL.
   Drive the real controls and scene. Advance the theatre clock independently
   of Web Audio so the parade needs only a handful of small frames. */
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
const engine = process.env.SAFARI_WEBKIT ? webkit : chromium;
const url = process.env.SAFARI_URL || new URL('../../public/shadow-safari/index.html', import.meta.url).href;
const browser = await engine.launch({
  headless: true,
  executablePath: process.env.SAFARI_BINARY || undefined,
  args: engine === chromium ? ['--mute-audio', '--disable-gpu'] : []
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 590 }, locale: 'en-GB', hasTouch: true });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/shadow-safari/')) errors.push(r.status() + ' ' + r.url());
  });
  page.on('requestfailed', (r) => {
    if (r.url().includes('/shadow-safari/')) errors.push(r.url() + ' failed');
  });
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const schedule = window.requestAnimationFrame.bind(window);
    let frame,
      clock = 0;
    window.requestAnimationFrame = (f) => {
      if (f.name !== 'frame') return schedule(f);
      frame = f;
      return 0;
    };
    window.step = (n) => {
      while (n-- > 0) frame((clock += 64));
    };
    // Put the meter after the last audio processor and a zero gain stage
    // between the meter and the output. Never send the test to the speakers.
    const wire = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination, ...args) {
      if (destination === this.context.destination) {
        const meter = this.context.createAnalyser();
        meter.fftSize = 4096;
        const silence = this.context.createGain();
        silence.gain.value = 0;
        wire.call(this, meter);
        wire.call(meter, silence);
        wire.call(silence, destination);
        window.signal = () => {
          const data = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(data);
          return { state: meter.context.state, peak: data.reduce((a, v) => Math.max(a, Math.abs(v)), 0) };
        };
        return destination;
      }
      return wire.call(this, destination, ...args);
    };
  });
  const advance = async (n = 1) => page.evaluate((n) => window.step(n), n);
  const caption = () => page.locator('#words').textContent();
  const press = (key) => page.keyboard.press(key);
  const point = async (i) => {
    const b = await page.locator('#thing' + i).boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const poke = async (i) => {
    await page.touchscreen.tap(...(await point(i)));
    await advance();
  };
  const go = async (lang) => {
    await page.goto(url + '?lang=' + lang, { waitUntil: 'load', timeout: 20000 });
    assert.deepEqual(errors, []);
    await advance();
  };
  await go('en');
  const start = await caption();
  assert.match(start, /Shine/);
  assert.equal(await page.evaluate(() => typeof window.signal), 'undefined');
  await poke(2);
  assert.match(await caption(), /tea/);
  await page.waitForFunction(() => window.signal?.().peak > 0.001);
  const sounding = await page.evaluate(() => signal());
  assert.equal(sounding.state, 'running');
  assert.ok(Number.isFinite(sounding.peak) && sounding.peak <= 1);
  await page.locator('#sound').tap();
  await page.waitForTimeout(330);
  await poke(2);
  const muted = await page.evaluate(() => signal().peak);
  assert.ok(muted < 0.0001, 'mute should reach silence');
  assert.match(await caption(), /Tiptoe/);
  await poke(2);
  assert.match(await caption(), /crown/);
  await page.locator('#language').tap();
  assert.match(await caption(), /Korona/);
  await page.locator('#again').tap();
  assert.match(await caption(), /Poświeć/);
  await go('pl');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true');
  await poke(0);
  assert.match(await caption(), /Grzebień/);
  await press('l');
  console.log('Audio and languages', sounding, 'muted peak', muted);
  // Phone portrait, including a continuous drag too quick to deliver a
  // separate browser event for every prop, and rotation during a duet.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await press('r');
  await poke(2);
  // Read the actual drawing transform to check that the light has room
  // to steer, turn and enlarge a shadow on the narrow sheet.
  await page.evaluate(() => {
    const draw = Fort.puppet;
    Fort.puppet = (ctx, ...args) => {
      const m = ctx.getTransform();
      window.pose = { x: m.e, angle: Math.atan2(m.b, m.a), scale: Math.hypot(m.a, m.b) };
      draw(ctx, ...args);
    };
  });
  const dragTo = async (x, y) => {
    await page.mouse.move(x, y, { steps: 5 });
    await advance(15);
    return page.evaluate(() => pose);
  };
  await page.mouse.move(...(await point(2)));
  await page.mouse.down();
  const left = await dragTo(61, 294);
  const right = await dragTo(323, 294);
  const near = await dragTo(201, 445);
  await page.mouse.up();
  await advance(4);
  assert.ok(right.x - left.x > 70 && right.angle - left.angle > 0.13);
  assert.ok(near.scale > 1.18 * right.scale);
  await press('r');
  await poke(1);
  await poke(2);
  await advance(18);
  assert.match(await caption(), /bubble/);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await advance(3);
  assert.match(await caption(), /bubble/);
  await page.mouse.move(...(await point(1)));
  await page.mouse.down();
  await advance(13);
  assert.match(await caption(), /Just you/);
  await page.mouse.move(640, 153, { steps: 4 });
  await page.mouse.up();
  await advance(4);
  await press('r');
  await page.mouse.move(...(await point(0)));
  await page.mouse.down();
  await page.mouse.move(...(await point(4)));
  await page.mouse.up();
  await advance();
  assert.match(await caption(), /moon/);
  await poke(0);
  assert.match(await caption(), /yo-yo/);
  const titles = new Set();
  for (let i = 0; i < 5; i++)
    for (let j = i + 1; j < 5; j++) {
      await press('r');
      await poke(i);
      await poke(j);
      titles.add(await caption());
      await advance(3);
    }
  assert.equal(titles.size, 10);
  console.log('Portrait, landscape, hold, swipe and all ten pairings passed');
  // Exercise the peripheral props and the weather after the fifth bulb.
  await press('r');
  await page.mouse.click(51, 185);
  await advance(12);
  await page.mouse.click(121, 209);
  await advance();
  assert.match(await caption(), /squeaked/);
  await page.mouse.move(143, 56);
  await page.mouse.down();
  await page.mouse.move(737, 54, { steps: 25 });
  await page.mouse.up();
  await advance(5);
  assert.match(await caption(), /pocketful|little sun/);
  await page.locator('#lucky').tap();
  assert.notEqual(await caption(), start);
  await page.locator('#parade').tap();
  await advance(3);
  assert.equal(await page.locator('#parade').getAttribute('aria-pressed'), 'true');
  await page.locator('#again').tap();
  await advance();
  assert.equal(await caption(), start);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await press('p');
  await advance(150);
  assert.match(await caption(), /tucked/);
  await poke(4);
  assert.match(await caption(), /yarn/);
  await press('m');
  await poke(0);
  await page.waitForFunction(() => window.signal?.().peak > 0.001);
  assert.deepEqual(errors, []);
  console.log('Mouse, lights, surprise, reset, full parade and sound recovery passed');
} finally {
  await browser.close();
}
