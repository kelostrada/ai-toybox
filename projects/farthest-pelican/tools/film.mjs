// Films the whole ride with sound: 2:48 at 1920 × 1080, 60 frames a second. Every frame is stepped by hand, so the film
// comes out the same however slow the computer is. Several browsers film a piece each and one more renders the sound.
// usage: node tools/film.mjs [film.mp4] [seconds] [browsers]     needs Google Chrome and ffmpeg
import { chromium } from 'playwright-core';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const film = resolve(process.argv[2] || 'the-farthest-pelican.mp4'), seconds = +(process.argv[3] || 168), crew = +(process.argv[4] || 7);
const FPS = 60, W = 1200, H = 675, SCALE = 1.6, RATE = 48000, dir = mkdtempSync(join(tmpdir(), 'pelican-'));
const address = new URL('../../../public/farthest-pelican/index.html', import.meta.url).href;

async function open() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE }); page.setDefaultTimeout(300000);
  page.on('pageerror', e => { console.error(e.message); process.exit(1); });
  await page.addInitScript(() => { window.requestAnimationFrame = () => 1; });                               // the page never moves by itself
  await page.goto(address); await page.waitForFunction(() => window.pelican && pelican.App.time > 0 && document.fonts.status === 'loaded', null, { polling: 100 });
  await page.evaluate(() => {
    for (let i = 0; i < 12; i++) pelican.prepare(i, true);
    /* what the film does with its hands: the bell and the hop, tied to places on the road so that picture and sound agree */
    const { App, ring, hop } = pelican, plan = [[0, .27, ring], [2, .36, ring], [3, .27, hop], [4, .30, ring], [5, .22, hop]], done = new Set();
    window.hands = () => plan.forEach(([leg, u, act], i) => { if (!done.has(i) && App.leg === leg && App.u >= u && App.u < u + .1) { done.add(i); act(); } });
  });
  return { browser, page };
}

/* Frames from…to. The ride up to `from` is stepped through without drawing, so the pieces join exactly. */
async function piece(file, from, to) {
  const { browser, page } = await open();
  await page.addStyleTag({ content: '#keys{display:none!important} #route{display:flex!important;flex:0 1 560px!important;margin:0!important} #strip{justify-content:space-between!important}' });
  await page.evaluate(FPS => {
    const { App, step, remember, render, placeCaptions, dials } = pelican, timers = [], born = new WeakMap(); let n = 0; const now = () => n * 1000 / FPS;
    window.setTimeout = (f, ms = 0) => timers.push({ f, at: now() + ms }); window.clearTimeout = () => {};
    const one = () => { App.dt = 1 / FPS; hands(); step(App.dt); remember(); n++; for (let i = timers.length; i--;) if (timers[i].at <= now()) timers.splice(i, 1)[0].f(); };
    const show = () => { render(); placeCaptions(); dials(); for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, now()); a.pause(); } const t = now() - born.get(a); if (t >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = t; } };
    show(); window.goTo = (k, draw) => { while (n < k) one(); if (draw) show(); };
  }, FPS);
  const lead = Math.max(0, from - FPS); await page.evaluate(k => goTo(k), lead); for (let k = lead; k < from; k += 4) await page.evaluate(k => goTo(k, true), k);
  const colour = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'], camera = await page.context().newCDPSession(page);
  const tape = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', 10, '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', ...colour, file].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((yes, no) => { tape.on('error', no); tape.on('close', code => code ? no(new Error('ffmpeg stopped with ' + code)) : yes()); });
  for (let k = from; k < to; k++) {
    await page.evaluate(k => goTo(k, true), k); const { data } = await camera.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true, clip: { x: 0, y: 0, width: W, height: H, scale: SCALE } });
    if (!tape.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => tape.stdin.once('drain', r));
  }
  tape.stdin.end(); await done; await browser.close(); console.log('filmed', from / FPS, 'to', to / FPS, 's');
}

/* The same ride with the same hands, played into a file instead of the speakers. */
async function sound(file) {
  const { browser, page } = await open();
  const parts = await page.evaluate(async ([seconds, FPS, RATE]) => {
    const { App, Sound, step, remember, render } = pelican, ctx = new OfflineAudioContext(2, seconds * RATE, RATE); let t = 0; Sound.record(ctx, () => t); render();
    for (let i = 0; i < seconds * FPS; i++) { App.dt = 1 / FPS; hands(); step(App.dt); remember(); if (i % 6 === 0) render(); Sound.tick(App.dt); t += App.dt; }
    const tape = await ctx.startRendering(), L = tape.getChannelData(0), R = tape.getChannelData(1), both = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { both[i * 2] = L[i]; both[i * 2 + 1] = R[i]; }
    const bytes = new Uint8Array(both.buffer), parts = []; for (let i = 0; i < bytes.length; i += 24576) parts.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))); return parts;
  }, [seconds, FPS, RATE]);
  await browser.close(); writeFileSync(file, Buffer.concat(parts.map(p => Buffer.from(p, 'base64')))); console.log('sound ready');
}

/* Joins the pieces, levels the sound and fades out to paper. */
function finish(pieces, tape) {
  const run = args => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args].map(String), { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-800)); return r.stderr; };
  const pcm = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', tape], level = 'loudnorm=I=-17:TP=-1.5:LRA=14', list = join(dir, 'list.txt'); writeFileSync(list, pieces.map(p => `file '${p}'`).join('\n'));
  const m = JSON.parse(run([...pcm, '-af', level + ':print_format=json', '-f', 'null', '-']).match(/\{[^{}]*\}/)[0]);
  run(['-y', '-f', 'concat', '-safe', 0, '-i', list, ...pcm, '-vf', `fade=t=out:st=${seconds - 1.4}:d=1.4:color=0xF6F0E2`,
    '-af', `${level}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,afade=t=out:st=${seconds - 2.4}:d=2.4,aresample=${RATE}`,
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', 21, '-g', 120, '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', film]);
}

try {
  const frames = Math.round(seconds * FPS), cut = i => Math.round(frames * i / crew), pieces = Array.from({ length: crew }, (_, i) => join(dir, i + '.mp4')), tape = join(dir, 'sound.f32');
  await Promise.all([sound(tape), ...pieces.map((file, i) => piece(file, cut(i), cut(i + 1)))]); finish(pieces, tape); console.log(film);
} finally { rmSync(dir, { recursive: true, force: true }); }
