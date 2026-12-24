// Serves the published files on this computer and opens them in a browser that has no window.
// Needs playwright-core (npm install --no-save playwright-core) and Google Chrome,
// or QH_BROWSER=webkit after "npx playwright-core install webkit".
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE = fileURLToPath(new URL('../../../public/quiet-hours/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };

export async function serve() {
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

export async function open({ width = 1280, height = 800, scale = 1, touch = false, args = [] } = {}) {
  const { chromium, webkit } = await import('playwright-core');
  const browser =
    process.env.QH_BROWSER === 'webkit'
      ? await webkit.launch()
      : await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', ...args] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  return { browser, page, problems };
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
