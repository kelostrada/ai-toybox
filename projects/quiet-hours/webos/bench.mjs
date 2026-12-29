// Compare the actual offline webOS packages on one machine. CPU throttling
// and software rendering are separate stress tests. Neither emulates an LG.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const here = fileURLToPath(new URL('.', import.meta.url));
const info = JSON.parse(readFileSync(join(here, 'appinfo.json')));
const packages = process.argv.slice(2);
if (!packages.length) packages.push(join(here, 'build', info.id + '_' + info.version + '_all.ipk'));
const rate = Number(process.env.QH_RATE || 1);
const seconds = Number(process.env.QH_SECONDS || 12);
const height = Number(process.env.QH_HEIGHT || 1080);
const scene = process.env.QH_SCENE || 'house';
const software = process.env.QH_GPU === 'swiftshader';
const vsync = process.env.QH_VSYNC === '1';
const serial = process.env.QH_SERIAL === '1';
assert.ok(['house', 'concert', 'day', 'zoom'].includes(scene));
assert.ok([720, 810, 900, 990, 1080].includes(height) && rate >= 1 && seconds > 0);
const args = ['--mute-audio', '--autoplay-policy=no-user-gesture-required'];
if (software) args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader');
if (!vsync) args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');

for (const file of packages) {
  const tmp = mkdtempSync(join(tmpdir(), 'quiet-hours-perf-'));
  let browser;
  try {
    const data = execFileSync('ar', ['p', file, 'data.tar.gz'], { maxBuffer: 128 << 20 });
    execFileSync('tar', ['-xzf', '-', '-C', tmp], { input: data });
    const app = join(tmp, 'usr/palm/applications', info.id);
    const { version } = JSON.parse(readFileSync(join(app, 'appinfo.json')));
    browser = await chromium.launch({ channel: 'chrome', args });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, offline: true, locale: 'pl-PL' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' || /quiet hours:|INVALID_|WebGL:|GL_INVALID/i.test(m.text())) errors.push(m.text().slice(0, 240));
    });
    await page.goto(pathToFileURL(join(app, 'index.html')).href + '?awake=all');
    await page.waitForFunction(() => window.QH?.debug?.stage.veil === 0 && QH.debug.engine.ready);
    await page.evaluate(({ height, scene }) => {
      const d = QH.debug;
      d.visitors.next = Infinity;
      d.stage.setQuality(height / (d.stage.maxDpr * d.stage.vh));
      // Lock resolution for both builds so a slow run cannot do less work.
      d.stage.watchPace = () => {};
      d.engine.start();
      if (scene === 'day') d.morning();
      if (scene === 'zoom') d.stage.leanIn('clock', 2);
    }, { height, scene });
    await page.waitForFunction(scene => {
      const d = QH.debug;
      return !d.stage.art.loading && d.engine.ctx.state === 'running' && d.stage.still > 0.3 &&
        d.engine.asked.size < 12 && (scene !== 'day' || d.day.calm);
    }, scene, { timeout: 60000 });
    await page.waitForTimeout(1400);
    if (rate > 1) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    }
    await page.waitForTimeout(1200);
    if (scene === 'concert') {
      await page.evaluate(() => QH.debug.ring());
      await page.waitForFunction(() => QH.debug.perf.awake.size === 24);
    }
    const result = await page.evaluate(async ({ seconds, serial }) => {
      const d = QH.debug, { stage, engine } = d, g = stage.g, gl = g.gl;
      const pixel = new Uint8Array(4);
      const drain = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const frames = [], times = [], draws = [], quads = [];
      const draw = stage.draw;
      const counters = () => [engine.dropped, engine.jumps, engine.hurried];
      const before = counters(), awake = d.perf.awake.size, startPhase = d.phase;
      const start = await new Promise(resolve => requestAnimationFrame(() => { drain(); resolve(performance.now()); }));
      let last = start;
      const end = await new Promise(resolve => {
        stage.draw = function (...args) {
          const begin = performance.now();
          draw.apply(this, args);
          if (serial) drain();
          const now = performance.now();
          frames.push(now - last);
          times.push(now - begin);
          draws.push(g.draws);
          quads.push(g.quads);
          last = now;
          if (now - start < seconds * 1000) return;
          stage.draw = draw;
          // Normally drain only at the boundaries so CPU and GPU can
          // overlap. Optional serial mode also requires a pixel every draw.
          drain();
          resolve(performance.now());
        };
      });
      const round = x => Math.round(x * 100) / 100;
      const average = a => round(a.reduce((sum, n) => sum + n, 0) / a.length);
      const stats = a => {
        a.sort((x, y) => x - y);
        const p = q => round(a[Math.ceil(q * a.length) - 1]);
        return { mean: average(a), p50: p(.5), p95: p(.95), p99: p(.99) };
      };
      const [dropped, jumps, hurried] = counters().map((n, i) => n - before[i]);
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        pixels: g.wh, awake: [awake, d.perf.awake.size], phase: [startPhase, d.phase],
        frames: frames.length, ms: round(end - start), fps: round(frames.length * 1000 / (end - start)),
        intervalMs: stats(frames), drawMs: stats(times), over25ms: frames.filter(n => n > 25).length,
        draws: average(draws), quads: average(quads), dropped, jumps, hurried,
        audio: engine.ctx.state, glError: gl.getError(), lost: gl.isContextLost()
      };
    }, { seconds, serial });
    console.log(JSON.stringify({ version, scene, rate, vsync, serial, ...result }));
    assert.equal(result.pixels[1], height);
    if (scene === 'house') assert.deepEqual(result.awake, [23, 23]);
    if (scene === 'concert') assert.equal(result.awake[0], 24);
    assert.deepEqual(errors.slice(0, 5), []);
    assert.ok(!result.glError && !result.lost && result.audio === 'running');
  } finally {
    await browser?.close();
    rmSync(tmp, { recursive: true, force: true });
  }
}
