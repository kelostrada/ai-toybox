// Run the contents of the actual IPK as a local page without a network or
// a file-access override. Chrome is a smoke test, not a physical LG remote.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const here = fileURLToPath(new URL('.', import.meta.url));
const info = JSON.parse(readFileSync(join(here, 'appinfo.json')));
const ipk = join(here, 'build', info.id + '_' + info.version + '_all.ipk');
const tmp = mkdtempSync(join(tmpdir(), 'quiet-hours-'));
const app = join(tmp, 'usr/palm/applications', info.id);
let browser;
try {
  const data = execFileSync('ar', ['p', ipk, 'data.tar.gz'], { maxBuffer: 128 << 20 });
  execFileSync('tar', ['-xzf', '-', '-C', tmp], { input: data });
  const manifest = JSON.parse(readFileSync(join(app, 'appinfo.json')));
  assert.equal(manifest.id, info.id);
  assert.equal(manifest.version, info.version);
  for (const key of ['icon', 'largeIcon', 'main']) assert.ok(existsSync(join(app, manifest[key])));

  browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'pl-PL', offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || /quiet hours|GL_INVALID|WebGL: INVALID_/i.test(m.text())) errors.push(m.text().slice(0, 256));
  });
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  const evaluate = fn => page.evaluate(fn);
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 12000 });
  const key = name => page.keyboard.press(name);
  const centre = id => page.evaluate(id => {
    const { cam, L } = QH.debug.stage, q = L.cells[id];
    return [cam.sx(q.x + L.OW / 2), cam.sy(q.y + L.OH / 2)];
  }, id);
  const shot = name => process.env.QH_SHOTS && page.screenshot({ path: join(process.env.QH_SHOTS, name + '.png') });

  if (process.env.QH_SDR) await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name.includes('color_buffer') ? null : get.call(this, name);
    };
  });
  await page.goto(pathToFileURL(join(app, manifest.main)).href);
  await until(() => window.QH?.debug?.stage.veil === 0 && QH.debug.engine.ready);
  assert.ok(await evaluate(() => QH.debug.engine.tv && QH.debug.engine.ahead >= 0.7));
  await until(() => document.getElementById('line').textContent.includes('OK'));
  assert.equal(await evaluate(() => QH.lang), 'pl');
  assert.equal(await evaluate(() => document.querySelectorAll('.flat').length), 24);
  const sheets = await evaluate(() => QH.ART.sheets.map(([name]) => name));
  assert.ok(sheets.length);
  for (const name of sheets) {
    assert.ok(existsSync(join(app, 'art', name + '.webp.js')), name);
  }
  await evaluate(() => {
    const { visitors, engine, street } = QH.debug;
    visitors.next = QH.clock() + 1e5;
    window.ear = engine.ctx.createAnalyser();
    engine.out.connect(ear);
    window.throws = 0;
    for (const k of ['throwAt', 'lob']) {
      const toss = street[k];
      street[k] = function (...args) { window.throws++; return toss.apply(this, args); };
    }
  });
  await page.waitForTimeout(500);
  await shot('house');
  console.log('OK  offline artwork, worker, 24 rooms, Polish captions');
  const movement = await evaluate(async () => {
    const s = QH.debug.stage, w = s.windows.clock;
    let previous, last, error = 0, clock = 0, mill = 0, star = 0;
    // Vary the work before each game callback. Only the time of the
    // refresh should affect the animation, even if delivery is uneven.
    const real = performance.now.bind(performance);
    let offset = 0;
    performance.now = () => real() + offset;
    try {
      for (let i = 0; i <= 90; i++) {
        offset = i % 2 ? 7 : 0;
        const stamp = await new Promise(requestAnimationFrame);
        const values = [s.art.now, w.when, s.sky.mill.a, s.sky.first.at[0]];
        if (previous) {
          error = Math.max(error, Math.abs((values[0] - previous[0]) * 1000 - (stamp - last)));
          if (values[1] !== previous[1]) clock++;
          if (values[2] !== previous[2]) mill++;
          if (values[3] !== previous[3]) star++;
        }
        previous = values;
        last = stamp;
      }
    } finally {
      delete performance.now;
    }
    return { error, clock, mill, star };
  });
  assert.ok(movement.error < 0.01 && movement.clock >= 10, JSON.stringify(movement));
  assert.equal(movement.mill, 90);
  assert.equal(movement.star, 90);
  console.log('OK  animation follows refresh time, with continuous star and windmill motion');
  const cached = await evaluate(async () => {
    const { stage } = QH.debug, { g } = stage;
    let patches = 0, full = 0, presented = 0, stale = null;
    const snapshot = () => {
      const { gl, picture: { w, h, f } } = g;
      const pixels = new Uint8Array(w * h * 4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      return pixels;
    };
    const original = g.backdrop, exterior = g.exterior;
    let skyChanged = false;
    g.exterior = function (...args) {
      skyChanged = true;
      return exterior.apply(this, args);
    };
    stage.lastScene = null;
    g.backdrop = function (o, repaint) {
      if (repaint) full++;
      else patches += this.dirty;
      original.call(this, o, repaint);
      presented++;
      if (stale === null && !repaint && skyChanged && this.dirty && full > 0) {
        // The same layers composed all at once must match the patched image,
        // apart from one level of dithering and subpixel rounding.
        const partial = snapshot();
        original.call(this, o, true);
        const all = snapshot();
        stale = 0;
        for (let i = 0; i < all.length; i++) if (Math.abs(partial[i] - all[i]) > 3) stale++;
      }
    };
    const first = stage.frame;
    try {
      for (let i = 0; i < 32; i++) await new Promise(requestAnimationFrame);
    } finally {
      g.backdrop = original;
      g.exterior = exterior;
    }
    return { full, patches, presented, frames: stage.frame - first, stale, hdr: g.hdr, error: g.gl.getError() };
  });
  assert.equal(cached.error, 0);
  assert.equal(cached.stale, 0, JSON.stringify(cached));
  if (process.env.QH_SDR) assert.equal(cached.hdr, false);
  assert.ok(cached.presented > 0 && cached.presented === cached.frames);
  assert.ok(cached.full > 0 && cached.full < cached.frames && cached.patches > 0, JSON.stringify(cached));
  console.log('OK  retained picture refreshes individual windows and presents every frame');

  const counter = page.locator('#tv-fps');
  await until(() => /^[1-9]\d* FPS$/.test(document.getElementById('tv-fps')?.textContent));
  assert.ok(await counter.isVisible());
  assert.equal(await counter.getAttribute('data-resolution'), '1080p');
  assert.equal(await counter.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
  await evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { keyCode: 406, bubbles: true })));
  assert.ok(await counter.isHidden());
  await key('0');
  assert.ok(await counter.isVisible());
  console.log('OK  frame rate visible, click-through and switchable with Blue or 0');
  await key('9');
  const sample = page.locator('#tv-sample');
  assert.ok(await sample.isVisible());
  assert.equal(await sample.evaluate(el => getComputedStyle(el).pointerEvents), 'none');

  const pos = await centre('tap');
  await page.mouse.move(...pos);
  await until(() => QH.debug.stage.hover === 'tap');
  await page.mouse.click(...pos);
  await until(() => QH.debug.perf.awake.has('tap') && !QH.debug.stage.windows.tap.aimed);
  assert.equal(await evaluate(() => window.throws), 1);
  await until(() => {
    const samples = new Float32Array(ear.fftSize);
    ear.getFloatTimeDomainData(samples);
    return samples.some(x => Math.abs(x) > 0.001);
  });
  await page.mouse.click(...pos);
  await until(() => QH.debug.stage.windows.tap.busy(QH.clock()));
  await page.mouse.down();
  await until(() => !QH.debug.perf.awake.has('tap'));
  await page.mouse.up();
  const other = await centre('piano');
  await page.evaluate(([clientX, clientY]) => document.getElementById('stage')
    .dispatchEvent(new MouseEvent('click', { clientX, clientY, bubbles: true })), other);
  await until(() => QH.debug.perf.awake.has('piano'));
  assert.equal(await evaluate(() => window.throws), 2);
  console.log('OK  pointer, one throw per click, sound signal, second tap, hold, click-only input');

  const mouseOnly = (type, [clientX, clientY]) => page.evaluate(({type, clientX, clientY}) => {
    document.getElementById('stage').dispatchEvent(new MouseEvent(type, {clientX, clientY, bubbles: true}));
  }, {type, clientX, clientY});
  const next = await centre('ghost');
  for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) await mouseOnly(type, next);
  await until(() => QH.debug.perf.awake.has('ghost') && !QH.debug.stage.windows.ghost.aimed);
  assert.equal(await evaluate(() => window.throws), 3);
  await page.keyboard.down('Enter');
  await until(() => !QH.debug.perf.awake.has('ghost'));
  await page.keyboard.up('Enter');
  console.log('OK  mouse-only press and release, pointer with separate OK key');

  await page.mouse.move(...await centre('clock'));
  for (const n of [1, 2]) {
    await page.mouse.wheel(0, -120);
    await until(n => QH.debug.stage.level === n && QH.debug.stage.still > 0.1 && history.state?.near, n);
    await page.waitForTimeout(400);
  }
  await until(() => {
    const s = QH.debug.stage;
    return s.detail && !s.art.loading && s.art.sheets.some(sheet => sheet.name.endsWith('-hi') && sheet.state === 2);
  });
  await shot('close');
  // Simulate frames slower than 90 ms and a sustained recovery. Camera,
  // pointer coordinates and the HTML surface must not change in either case.
  const scaling = await evaluate(() => {
    const s = QH.debug.stage;
    const view = () => [s.goal.x, s.goal.y, s.level, s.cam.sx(646), innerWidth, innerHeight];
    const before = view();
    const pace = s.pace;
    s.pace = 80;
    for (let i = 0; i < 50; i++) s.watchPace(0.1);
    const low = s.g.wh.slice();
    s.pace = 16;
    for (let i = 0; i < 1100; i++) s.watchPace(0.016);
    s.pace = pace;
    return { before, after: view(), low, high: s.g.wh.slice() };
  });
  assert.deepEqual(scaling.low, [1600, 900]);
  assert.deepEqual(scaling.high, [1920, 1080]);
  assert.deepEqual(scaling.before, scaling.after);
  console.log('OK  adaptive resolution keeps camera and pointer coordinates stable');
  const start = await evaluate(() => QH.debug.stage.goal.x);
  await page.mouse.move(1917, 450, { steps: 4 });
  await until(start => QH.debug.stage.goal.x > start + 30, start);
  await page.mouse.move(910, 455);
  await page.waitForTimeout(650);
  const before = await evaluate(() => QH.debug.stage.goal.x);
  await page.mouse.down();
  await page.mouse.move(1250, 490, { steps: 12 });
  await page.mouse.up();
  await until(before => QH.debug.stage.goal.x < before - 25, before);
  await evaluate(() => history.back());
  await until(() => !QH.debug.stage.close && !history.state?.near && QH.debug.stage.still > 0.1);
  console.log('OK  three distances, edge pan, drag and webOS history Back');
  await page.waitForFunction(() => /[\d.]+ FPS · [\d–]+p\np95 [\d.]+ ms\n>25 ms × \d+/.test(document.getElementById('tv-sample').textContent), null, { timeout: 20000 });
  console.log('OK  15-second sample from the app', (await sample.textContent()).replaceAll('\n', ', '));
  await key('9');
  assert.ok(await sample.isHidden());

  await page.mouse.move(...await centre('novelist'));
  await key('ArrowRight');
  assert.equal(await evaluate(() => QH.debug.stage.focus), 'leak');
  await key('Enter');
  await until(() => QH.debug.perf.awake.has('leak') && !QH.debug.stage.windows.leak.aimed);
  await page.keyboard.down('Enter');
  await until(() => !QH.debug.perf.awake.has('leak'));
  await page.keyboard.up('Enter');
  for (let i = 0; i < 4; i++) await key('ArrowDown');
  await until(() => document.activeElement.closest('#controls'));
  for (let i = 0; i < 8; i++) await key('ArrowRight');
  assert.equal(await evaluate(() => document.activeElement.id), 'tongue');
  await key('Enter');
  assert.equal(await evaluate(() => QH.lang), 'en');
  await key('ArrowLeft');
  await key('Enter');
  assert.ok(await evaluate(() => QH.debug.engine.muted));
  await shot('controls');
  await key('Enter');
  await key('ArrowUp');
  assert.ok(await evaluate(() => QH.debug.stage.focus));
  await page.mouse.move(...await centre('trumpet'));
  await until(() => !QH.debug.stage.focus && QH.debug.stage.hover === 'trumpet');
  await evaluate(() => document.dispatchEvent(new CustomEvent('cursorStateChange', { detail: { visibility: false } })));
  assert.equal(await evaluate(() => QH.debug.stage.hover), null);
  console.log('OK  five-way room and control navigation, hold, English, mute, pointer takeover');

  const background = hidden => page.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await background(true);
  await until(() => QH.debug.engine.ctx.state === 'suspended');
  await background(false);
  await until(() => QH.debug.engine.ctx.state === 'running');
  console.log('OK  suspend and resume sound on app visibility changes');

  await page.locator('#lean').click();
  await until(() => history.state?.near);
  await evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { keyCode: 461, bubbles: true })));
  await until(() => !QH.debug.stage.close && !history.state?.near);
  await page.locator('#bells').click();
  await until(() => QH.debug.perf.awake.size === 24 && QH.debug.phase === 'tutti');
  const { draws, uploads, error } = await evaluate(async () => {
    const g = QH.debug.stage.g, gl = g.gl;
    let uploads = 0;
    const original = gl.bufferData;
    gl.bufferData = function (...args) {
      uploads++;
      return original.apply(this, args);
    };
    await new Promise(requestAnimationFrame);
    uploads = 0;
    await new Promise(requestAnimationFrame);
    gl.bufferData = original;
    return { draws: g.draws, uploads, error: gl.getError() };
  });
  assert.equal(error, 0);
  assert.ok(uploads > 0 && uploads < draws / 2, JSON.stringify({ uploads, draws }));
  console.log('OK  ' + draws + ' draws with ' + uploads + ' vertex uploads in the concert frame');
  await page.mouse.move(30, 30);
  await page.waitForTimeout(3000);
  assert.ok(await evaluate(() => !QH.debug.stage.g.gl.isContextLost() && QH.debug.engine.ready));
  await shot('concert');
  await evaluate(() => {
    const { sky } = QH.debug.stage;
    sky.aurora = sky.auroraWant = 1;
  });
  await until(() => QH.debug.stage.sky.curtain && QH.debug.stage.sign.cache);
  await shot('northern-lights');
  assert.equal(await evaluate(() => QH.debug.stage.g.gl.getError()), 0);
  console.log('OK  all 24 neighbours in the concert');
  await page.setViewportSize({ width: 1280, height: 720 });
  await until(() => QH.debug.stage.vw === 1280);
  await evaluate(() => QH.debug.morning());
  await until(() => document.body.classList.contains('day') && QH.debug.day.on);
  await page.mouse.click(...await centre('piano'));
  await page.waitForTimeout(1200);
  await shot('morning');
  await until(() => QH.debug.day.flat.piano.where === 'home' && !QH.debug.stage.windows.piano.busy(QH.clock()));
  await page.mouse.click(...await centre('piano'));
  await until(() => QH.debug.stage.windows.piano.fun?.name === QH.MORNING.piano);
  assert.ok(await evaluate(() => {
    const { day, stage } = QH.debug, w = stage.windows.piano, scene = w.fun;
    day.poke('piano', 27, 60);
    if (w.fun !== scene || w.gag || w.lookX !== 27) return false;
    w.fun = null;
    day.flat.piano.again = 0;
    day.poke('piano', 135, 60);
    return w.fun?.name === QH.MORNING.piano && !w.gag;
  }));
  console.log('OK  repeat daytime taps preserve the scene and never switch to a night room');
  assert.ok(await evaluate(() => QH.debug.stage.art.sheets.some(s => s.name.startsWith('day-') && s.state === 2)));
  assert.ok(await evaluate(() => QH.debug.stage.art.sheets.every(s => s.state !== -1)));
  assert.deepEqual(errors, []);
  console.log('OK  keycode Back, 720p, daytime artwork and no network requests or script errors');
} finally {
  await browser?.close();
  rmSync(tmp, { recursive: true, force: true });
}
