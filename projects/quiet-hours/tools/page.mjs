// Serves the published files on this computer and opens them in a browser that has no window.
// Needs playwright-core (npm install --no-save playwright-core) and Google Chrome,
// or QH_BROWSER=webkit after "npx playwright-core install webkit".
// QH_URL=<address> looks at a page on the web instead of the files here.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE = fileURLToPath(new URL('../../../public/quiet-hours/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };

export async function serve() {
  if (process.env.QH_URL) return { url: process.env.QH_URL, close() {} };
  const server = http.createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = normalize(join(SITE, path === '/' ? 'index.html' : path));
    try {
      if (!file.startsWith(SITE.endsWith(sep) ? SITE : SITE + sep)) throw new Error('outside');
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': TYPES[extname(file)] || 'text/plain' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

// Gives the page a clock that can be stopped (hold), moved on by so many seconds, frame by frame (go), and let loose again (run).
function clockwork() {
  const real = performance.now.bind(performance);
  let held = null;
  let shift = 0;
  performance.now = () => (held === null ? real() + shift : held);
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => raf(stamp => fn(held === null ? stamp + shift : held));
  Date.now = () => performance.timeOrigin + performance.now();
  window.time = {
    hold: () => (held = performance.now()),
    run: () => ([shift, held] = [held - real(), null]),
    go: (seconds, step = 1 / 20) =>
      new Promise((done) => {
        const goal = held + seconds * 1000;
        const next = () => {
          if (held >= goal - 0.01) return requestAnimationFrame(() => done());
          held = Math.min(goal, held + step * 1000);
          requestAnimationFrame(next);
        };
        next();
      }),
  };
}

// Chrome has a switch for keeping quiet, Safari's engine has none. So whatever goes to the loudspeaker there goes through
// a tap that is shut. (Who wants to listen can still do so in front of it.)
function hush() {
  const { connect } = AudioNode.prototype;
  const taps = new WeakMap();
  AudioNode.prototype.connect = function (to, ...rest) {
    const { context } = this;
    if (to !== context.destination || context instanceof OfflineAudioContext) return connect.call(this, to, ...rest);
    if (!taps.has(context)) {
      const tap = context.createGain();
      tap.gain.value = 0;
      connect.call(tap, to);
      taps.set(context, tap);
    }
    connect.call(this, taps.get(context), ...rest);
    return to;
  };
}

export async function open({ width = 1280, height = 800, scale = 1, touch = false, args = [], init } = {}) {
  const { chromium, webkit } = await import('playwright-core');
  const browser =
    process.env.QH_BROWSER === 'webkit'
      ? await webkit.launch()
      : await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', ...args] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const problems = [];
  // The page goes on when something stumbles, but it says so.
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => (message.type() === 'error' || /quiet hours/i.test(message.text())) && problems.push(message.text()));
  if (process.env.QH_BROWSER === 'webkit') await page.addInitScript(hush);
  await page.addInitScript(init || clockwork);
  return { browser, page, problems };
}

// Goes to the house and waits until the curtain is up. `query` is for example 'lang=pl&awake=all'.
export async function visit(page, url, query = 'lang=en') {
  await page.goto(url + '?' + query);
  await page.waitForFunction(() => window.QH?.debug && document.body.classList.contains('here') && QH.debug.stage.veil === 0, null, { timeout: 60000 });
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
