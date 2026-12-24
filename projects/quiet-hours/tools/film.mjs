// Films the real page with its real sound, one frame at a time, however slow the computer is.
//   node projects/quiet-hours/tools/film.mjs [out.mp4] [seconds]     needs playwright-core, Google Chrome and ffmpeg
//
// The page is given its own time: Date, performance.now, animation frames and timers all follow the film, and an
// OfflineAudioContext stands in for the loudspeaker. It is stopped at every frame, so picture and sound can't drift apart.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { open, serve, sleep } from './page.mjs';

const [out = 'quiet-hours.mp4', seconds = '72'] = process.argv.slice(2);
const FPS = 30;
const LENGTH = Number(seconds);
const SIZE = { width: 1280, height: 800 };

// Eleven minutes past two on the longest night, moved to where the tune and the end of the film fit together.
const BAR = 4;
let bar = Math.floor(new Date('2026-12-22T02:11:00').getTime() / 1000 / BAR);
while (bar % 16 !== 2) bar++;
const START = bar * BAR;

/* ---------- what happens ---------- */

const cues = [];
const at = (time, code) => cues.push([time, code]);
// Look at a window, throw, look away again.
const wake = (time, id, x, y) => {
  at(time - 0.45, `QH.debug.stage.hover = '${id}'`);
  at(time, `QH.debug.knock('${id}', ${x}, ${y})`);
  at(time + 1.1, `if (QH.debug.stage.hover === '${id}') QH.debug.stage.hover = null`);
};
const visit = (time, id, length) => {
  at(time, `QH.debug.stage.leanIn('${id}')`);
  at(time + 0.35, `QH.debug.say({ flat: QH.debug.stage.L.cells['${id}'].flat, title: QH.CAST['${id}'].name, line: QH.CAST['${id}'].up }, ${length - 0.35})`);
};
const back = (time) => at(time, 'QH.debug.stage.back()');

at(0, 'QH.debug.engine.start()');
wake(1.6, 'bass', 90, 60);
wake(3.9, 'piano', 70, 56);
wake(6, 'cello', 96, 64);
wake(8, 'glasses', 84, 60);
// The tap dancer, and then the ceiling of the man underneath.
wake(10, 'tap', 60, 58);
at(10.95, "QH.debug.stage.leanIn('tap')");
at(13.55, "QH.debug.knock('broom', 100, 50)");
at(13.9, "QH.debug.stage.leanIn('broom')");
back(18.6);
at(19.3, 'QH.debug.ring()');
visit(31.5, 'ghost', 4);
visit(35.5, 'dog', 4);
visit(39.5, 'fish', 4);
visit(43.5, 'snorer', 4);
back(47.5);
cues.sort((a, b) => a[0] - b[0]);

/* ---------- a page that lives in film time ---------- */

function takeOverTime({ START, LENGTH, FPS }) {
  const RATE = 48000;
  const RealDate = Date;
  const realFrame = window.requestAnimationFrame.bind(window);
  // Audio can only be stopped between blocks of 128 samples, and not at zero.
  const moment = (n) => Math.max(n / FPS, 128 / RATE);
  let time = 0;
  let waiting = [];
  const timers = [];

  performance.now = () => time * 1000;
  Object.defineProperty(performance, 'timeOrigin', { value: START * 1000, configurable: true });
  window.Date = class extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super((START + time) * 1000);
    }
    static now() {
      return (START + time) * 1000;
    }
  };
  window.requestAnimationFrame = (f) => waiting.push(f);
  window.setInterval = (f, ms) => timers.push({ f, every: ms / 1000, next: 0 });

  const audio = new OfflineAudioContext(2, Math.ceil(RATE * (LENGTH + 0.5)), RATE);
  const goOn = OfflineAudioContext.prototype.resume.bind(audio);
  Object.defineProperty(audio, 'state', { get: () => 'running' });
  audio.resume = () => Promise.resolve();
  window.AudioContext = function () {
    return audio;
  };

  let finished;
  let samples;
  window.film = {
    async begin() {
      const stop = audio.suspend(moment(0));
      finished = audio.startRendering();
      await stop;
    },
    async frame(n, code) {
      time = moment(n);
      for (const line of code) (0, eval)(line);
      for (const timer of timers)
        if (time >= timer.next) {
          timer.next = time + timer.every - 0.02;
          timer.f();
        }
      const now = waiting;
      waiting = [];
      for (const f of now) f(time * 1000);
      await new Promise((done) => realFrame(done));
    },
    async advance(n, last) {
      const stop = last ? null : audio.suspend(moment(n + 1));
      goOn();
      await stop;
    },
    async sound() {
      const buffer = await finished;
      const [left, right] = [buffer.getChannelData(0), buffer.getChannelData(1)];
      const both = new Int16Array(left.length * 2);
      const limit = (x) => Math.max(-1, Math.min(1, x)) * 32767;
      for (let i = 0; i < left.length; i++) {
        both[2 * i] = limit(left[i]);
        both[2 * i + 1] = limit(right[i]);
      }
      samples = new Uint8Array(both.buffer);
      return samples.length;
    },
    part(from, length) {
      let text = '';
      const bytes = samples.subarray(from, from + length);
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      return btoa(text);
    },
  };
}

/* ---------- filming ---------- */

const folder = mkdtempSync(join(tmpdir(), 'quiet-hours-'));
const silent = join(folder, 'silent.mp4');
const raw = join(folder, 'sound.s16');
const site = await serve();
const { browser, page, problems } = await open({ ...SIZE, args: ['--force-color-profile=srgb'] });
await page.addInitScript(takeOverTime, { START, LENGTH, FPS });
await page.goto(site.url, { waitUntil: 'networkidle' });
await sleep(2000);
const chrome = await page.context().newCDPSession(page);

const encoder = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const encoded = new Promise((done) => encoder.on('close', done));

const frames = LENGTH * FPS;
await page.evaluate(() => film.begin());
for (let n = 0; n < frames; n++) {
  const code = [];
  while (cues.length && cues[0][0] <= n / FPS) code.push(cues.shift()[1]);
  await page.evaluate(([n, code]) => film.frame(n, code), [n, code]);
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
  if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await new Promise((done) => encoder.stdin.once('drain', done));
  if (n % (FPS * 5) === 0) console.log(`${n / FPS} s of ${LENGTH}, ${await page.evaluate(() => QH.debug.perf.awake.size)} awake`);
  await page.evaluate(([n, last]) => film.advance(n, last), [n, n === frames - 1]);
}
encoder.stdin.end();
await encoded;

const length = await page.evaluate(() => film.sound());
const parts = [];
for (let from = 0; from < length; from += 3e6) parts.push(Buffer.from(await page.evaluate((from) => film.part(from, 3e6), from), 'base64'));
writeFileSync(raw, Buffer.concat(parts));
await browser.close();
site.close();

execFileSync('ffmpeg', [
  ...['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, '-t', String(LENGTH)],
  ...['-vf', `fade=t=out:st=${LENGTH - 2}:d=2`, '-af', `afade=t=out:st=${LENGTH - 3}:d=3`],
  ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out],
]);
rmSync(folder, { recursive: true });
console.log(out, problems.length ? problems : '');
