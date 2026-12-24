// Opens the page in the Google Chrome on this computer, for the tests that need a real browser.
//
// It uses Playwright. Without it, those tests are skipped:
//   npm install --no-save playwright-core
//
// It serves public/ by itself. To try the live page instead, set STRICKLE_URL=https://api.kelostrada.pl/ai/strickle/
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2', svg: 'image/svg+xml', jpg: 'image/jpeg' };
export const playwright = await import('playwright-core').catch(() => null);
export const skip = !playwright && 'playwright-core is not installed';

export async function open(t) { // closes behind itself when the test ends
  let url = process.env.STRICKLE_URL;
  if (!url) {
    const root = new URL('../../public/', import.meta.url);
    const server = createServer(async (ask, answer) => {
      const path = new URL(ask.url, 'http://x').pathname, file = new URL('.' + (path.endsWith('/') ? path + 'index.html' : path), root);
      try { const body = await readFile(file); answer.writeHead(200, { 'content-type': TYPES[file.pathname.split('.').pop()] || 'application/octet-stream' }).end(body); } catch { answer.writeHead(404).end(); }
    });
    await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
    t.after(() => { server.closeAllConnections(); server.close(); });
    url = `http://localhost:${server.address().port}/strickle/`;
  }
  const chrome = await playwright.chromium.launch({ channel: 'chrome' });
  t.after(() => chrome.close());
  return { chrome, url };
}
