// The page in a real browser: does it ring, does the metal follow a note, can you take your bell home, do the ringers ring?
//
// Uses the Google Chrome on this computer through Playwright. Without it, this test is skipped:
//   npm install --no-save playwright-core
//
// It serves public/ by itself. To try the live page instead, set STRICKLE_URL=https://api.kelostrada.pl/ai/strickle/
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';

const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2', svg: 'image/svg+xml', jpg: 'image/jpeg' };
const playwright = await import('playwright-core').catch(() => null);

test('the page works in Chrome', { skip: !playwright && 'playwright-core is not installed', timeout: 90000 }, async (t) => {
  let url = process.env.STRICKLE_URL;
  if (!url) {
    const root = new URL('../../../public/', import.meta.url);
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
  const visitor = await chrome.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await visitor.newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
  await page.goto(url); await page.waitForTimeout(1200);

  await t.test('a tap on the bell rings it', async () => {
    const stage = await page.locator('#stage').boundingBox();
    await page.mouse.click(stage.x + stage.width * .55, stage.y + stage.height * .55); await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => app.sound.running && app.anyLevel()));
  });
  await t.test('raising the tierce bends the metal, and undo puts it back', async () => {
    const now = () => page.evaluate(() => ({ tierce: app.five[2].f, wall: Array.from(app.shape.r).join() }));
    const start = await now(); await page.focus('#s-tierce');
    for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowUp'); await page.waitForTimeout(400); }
    const bent = await now(); assert.ok(bent.tierce > start.tierce * 1.02, `${start.tierce} to ${bent.tierce} Hz`); assert.notEqual(bent.wall, start.wall);
    while (await page.locator('#undo').isEnabled()) { await page.click('#undo'); await page.waitForTimeout(1100); }
    assert.ok(Math.abs((await now()).tierce - start.tierce) < 0.5);
  });
  await t.test('a copied link opens the same bell', async () => {
    await page.click('#shapes button:has-text("Beehive")'); await page.fill('#text', 'Żółw & Co'); await page.waitForTimeout(1500);
    await page.click('#link'); await page.waitForTimeout(300);
    const friend = await visitor.newPage(); await friend.goto(await page.evaluate(() => navigator.clipboard.readText())); await friend.waitForTimeout(1200);
    assert.deepEqual(await friend.evaluate(() => [app.kind, app.text]), ['beehive', 'Żółw & Co']); await friend.close();
  });
  await t.test('the bell saves as a zip', async () => {
    const [saved] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
    assert.equal(saved.suggestedFilename(), 'my-bell.zip'); assert.ok((await stat(await saved.path())).size > 3e6);
  });
  await t.test('the six raise their bells and ring', async () => {
    await page.click('#lookto'); await page.waitForTimeout(9000);
    assert.equal(await page.evaluate(() => app.tower.mode), 'ringing'); assert.ok(await page.evaluate(() => app.tower.state.rung) >= 6);
  });
  assert.deepEqual(wrong, []);
});
