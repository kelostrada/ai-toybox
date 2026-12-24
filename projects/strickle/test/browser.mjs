// The page in a real browser: does it ring, does the metal follow a note, can you take your bell home, do the ringers ring?
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import test from 'node:test';
import { open, skip } from '../chrome.mjs';

test('the page works in Chrome', { skip, timeout: 90000 }, async (t) => {
  const { chrome, url } = await open(t);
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
