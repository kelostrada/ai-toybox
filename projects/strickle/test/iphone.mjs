// In silent mode an iPhone mutes the sounds a page makes for itself, but not its media. So the page asks to count as media.
// No computer can check what then comes out of the phone. This checks what the page asks of it, on a stand-in in Chrome.
import assert from 'node:assert/strict';
import test from 'node:test';
import { open, playwright, skip } from '../chrome.mjs';

function standIn(framed) {
  let type = 'auto', away = false; const Player = Audio; window.players = [];
  Object.defineProperty(navigator, 'audioSession', { value: { get type() { return type; }, set type(v) { if (!framed) type = v; } } }); // framed by another site, it ignores the request
  window.Audio = function (src) { const player = new Player(src); players.push(player); return player; };
  Object.defineProperty(document, 'hidden', { get: () => away });
  window.leave = (v) => { away = v; document.dispatchEvent(new Event('visibilitychange')); };
}
const state = () => ({ session: navigator.audioSession.type, sound: app.sound.ctx.state, players: players.map((p) => (p.paused ? 'paused' : 'playing')) });

test('an iPhone in silent mode still rings', { skip, timeout: 60000 }, async (t) => {
  const { chrome, url } = await open(t), phone = await chrome.newContext(playwright.devices['iPhone 15']);
  const tapped = async (framed) => {
    const page = await phone.newPage(); await page.addInitScript(standIn, framed); await page.goto(url); await page.waitForTimeout(1200);
    const stage = await page.locator('#stage').boundingBox(); await page.touchscreen.tap(stage.x + stage.width * .55, stage.y + stage.height * .55); await page.waitForTimeout(300);
    return page;
  };
  await t.test('it is asked to treat the page as media', async () => {
    const page = await tapped(false);
    assert.deepEqual(await page.evaluate(state), { session: 'playback', sound: 'running', players: [] }); await page.close();
  });
  const page = await tapped(true);
  await t.test('where it won’t, a player looping silence does the same job', async () => {
    assert.deepEqual(await page.evaluate(state), { session: 'auto', sound: 'running', players: ['playing'] });
  });
  await t.test('it goes quiet when you leave, and the six wait for you', async () => {
    const rung = () => page.evaluate(() => app.tower.state.rung);
    await page.locator('#lookto').tap(); await page.waitForFunction(() => app.tower.state.rung > 5);
    await page.evaluate(() => leave(true)); await page.waitForTimeout(300); const left = await rung(); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(state), { session: 'auto', sound: 'suspended', players: ['paused'] });
    await page.evaluate(() => leave(false)); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(state), { session: 'auto', sound: 'running', players: ['playing'] }); assert.ok(await rung() > left);
  });
});
