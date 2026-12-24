// Presses everything on the real page, with a mouse, a keyboard and two fingers.
//   npm install --no-save playwright-core
//   node projects/quiet-hours/test/browser.mjs            about half a minute, in Google Chrome
//   node projects/quiet-hours/test/browser.mjs --night    also rings every bell and waits for the morning
//   QH_BROWSER=webkit node ...                            the same in Safari's engine
import { SITE, open, serve, sleep } from '../tools/page.mjs';

let failures = 0;
const check = (good, what, seen) => {
  if (!good) failures++;
  console.log(good ? 'ok  ' : 'FAIL', what, good || seen === undefined ? '' : JSON.stringify(seen));
};

const caption = (page) => page.evaluate(() => `${document.getElementById('who').textContent} ${document.getElementById('line').textContent}`);
const awake = (page) => page.evaluate(() => QH.debug.perf.awake.size);
const zoom = (page) => page.evaluate(() => QH.debug.stage.cam.z / QH.debug.stage.rest.z);
// Turns a place in the picture into a place on the screen. `where` runs in the page and gets the layout, the street and the stage.
const spot = (page, where) =>
  page.evaluate((source) => {
    const { stage, street } = QH.debug;
    const [x, y] = new Function('return ' + source)()(stage.L, street, stage);
    return [stage.cam.sx(x), stage.cam.sy(y)];
  }, String(where));

const site = await serve();

/* ---------- with a mouse and a keyboard ---------- */
{
  const { browser, page, problems } = await open();
  await page.goto(site.url);
  await sleep(1200);
  const click = async (where, wait = 1300) => {
    const [x, y] = await spot(page, where);
    await page.mouse.click(x, y);
    await sleep(wait);
  };

  await click((L) => [L.door.x + L.door.w / 2, L.door.y + 60]);
  check(/Locked/.test(await caption(page)), 'the front door is locked', await caption(page));
  await click((L) => [L.shop.x + 60, L.shop.y + 60]);
  check(/Opens at six/.test(await caption(page)), 'the bakery opens at six', await caption(page));
  await click((L) => [L.snowman.x, L.snowman.y - 30]);
  check(/Not a resident/.test(await caption(page)), 'the snowman is not a resident', await caption(page));
  await click((L) => [L.home.x + 30, L.home.y + 20]);
  check(/Ground floor/.test(await caption(page)), 'your own window', await caption(page));
  await click((L, street) => [street.cat.x, street.cat.y - 12]);
  check(/Nobody’s cat/.test(await caption(page)), 'nobody’s cat', await caption(page));
  check((await awake(page)) === 1, 'none of that wakes anybody', await awake(page));

  await click((L) => [L.cells.tap.x + 80, L.cells.tap.y + 60]);
  check((await awake(page)) === 2 && /Lou Marchetti/.test(await caption(page)), 'a snowball at a window wakes who lives there', await caption(page));
  await click((L) => [L.cells.tap.x + 80, L.cells.tap.y + 60]);
  check((await awake(page)) === 1 && /both shoes/.test(await caption(page)), 'and a second one lets them sleep', await caption(page));
  const marks = () => page.evaluate(() => QH.debug.street.marks.length);
  const clean = await marks();
  await click((L) => [L.cells.tap.x - 18, L.cells.tap.y - 20], 1600); // between four windows
  check((await marks()) === clean + 1 && (await awake(page)) === 1, 'a miss leaves a mark on the wall and wakes nobody', [clean, await marks(), await awake(page)]);

  await page.evaluate(() => document.activeElement.blur());
  await page.focus('#flat-cello');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await sleep(300);
  const focused = await page.evaluate(() => document.activeElement.dataset.id);
  check(focused === 'broom' && /Mr. Osgood/.test(await caption(page)), 'arrow keys move between windows, and the caption follows', [focused, await caption(page)]);
  await page.keyboard.press('Enter');
  await sleep(1300);
  check((await awake(page)) === 2, 'Enter throws', await awake(page));
  await page.keyboard.press('z');
  await sleep(1200);
  check((await zoom(page)) > 1.4, 'z leans in', await zoom(page));
  await page.keyboard.press('Escape');
  await sleep(1200);
  check(Math.abs((await zoom(page)) - 1) < 0.01, 'Escape steps back', await zoom(page));
  await page.keyboard.press('m');
  check((await page.textContent('#mute')) === 'Sound off', 'm turns the sound off');
  await page.keyboard.press('m');

  const [x, y] = await spot(page, (L) => [L.cells.clock.x + 80, L.cells.clock.y + 60]);
  await page.mouse.move(x, y);
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, -120);
    await sleep(30);
  }
  await sleep(1000);
  check((await zoom(page)) > 1.8, 'the wheel zooms', await zoom(page));
  const count = await awake(page);
  await page.mouse.down();
  await page.mouse.move(x + 140, y + 40, { steps: 8 });
  await page.mouse.up();
  await sleep(700);
  check((await awake(page)) === count, 'dragging looks around and throws nothing');
  await page.keyboard.press('Escape');
  await sleep(900);

  await page.click('#bells');
  await sleep(2600);
  check((await awake(page)) > 3, 'the bells wake people one after another', await awake(page));
  await page.click('#hush');
  await sleep(3800);
  check((await awake(page)) === 0, 'lights out, even while the bells are ringing', await awake(page));
  await page.setViewportSize({ width: 500, height: 900 });
  await sleep(900);
  check((await page.evaluate(() => QH.debug.stage.L.kind)) === 'tall', 'a tall window gets a tall house');
  await click((L) => [L.cells.bass.x + 80, L.cells.bass.y + 60]);
  check((await awake(page)) === 1, 'and it still works', await awake(page));
  check(problems.length === 0, 'no errors', problems);
  await browser.close();
}

/* ---------- with fingers ---------- */
{
  const { browser, page, problems } = await open({ width: 390, height: 844, scale: 2, touch: true });
  await page.goto(site.url);
  await sleep(1000);
  const [x, y] = await spot(page, (L) => [L.cells.piano.x + 80, L.cells.piano.y + 60]);
  await page.touchscreen.tap(x, y);
  await sleep(1500);
  check(await page.evaluate(() => QH.debug.perf.awake.has('piano')), 'a tap throws');
  if (process.env.QH_BROWSER !== 'webkit') {
    const chrome = await page.context().newCDPSession(page);
    const touch = (type, ...points) => chrome.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([px, py], id) => ({ x: px, y: py, id })) });
    await touch('touchStart', [150, 400], [240, 400]);
    for (let i = 1; i <= 10; i++) {
      await touch('touchMove', [150 - i * 9, 400 - i * 4], [240 + i * 9, 400 + i * 4]);
      await sleep(16);
    }
    await touch('touchEnd');
    await sleep(900);
    check((await zoom(page)) > 1.6 && (await awake(page)) === 2, 'a pinch zooms and throws nothing', await zoom(page));
  }
  check(problems.length === 0, 'no errors on a phone', problems);
  await browser.close();
}

/* ---------- opened straight from the folder, where a worker isn't allowed ---------- */
{
  const { browser, page } = await open({ width: 800, height: 600 });
  await page.goto('file://' + SITE + 'index.html');
  await sleep(1500);
  const [x, y] = await spot(page, (L) => [L.cells.piano.x + 80, L.cells.piano.y + 60]);
  await page.mouse.click(x, y);
  await sleep(6000);
  const sound = await page.evaluate(() => ({ state: QH.debug.engine.ctx?.state, cooked: QH.debug.engine.cooked, dropped: QH.debug.engine.dropped }));
  check(sound.state === 'running' && sound.cooked > 10, 'it plays from a file as well', sound);
  await browser.close();
}

/* ---------- one whole night ---------- */
if (process.argv.includes('--night')) {
  const { browser, page, problems } = await open({ width: 1440, height: 900 });
  await page.goto(site.url);
  await sleep(1200);
  await page.click('#bells');
  let state;
  for (let i = 0; i < 60; i++) {
    await sleep(4000);
    state = await page.evaluate(() => ({ phase: QH.debug.phase, awake: QH.debug.perf.awake.size, dropped: QH.debug.engine.dropped }));
    if (state.phase === 'morning') break;
  }
  check(state.phase === 'morning', 'everybody up, and the sun comes up', state);
  // A busy computer may miss one now and then.
  check(state.dropped < 5, `with ${state.dropped} notes dropped`, state);
  await sleep(4000);
  await page.click('#again');
  await sleep(4000);
  check((await page.evaluate(() => QH.debug.phase)) === 'night', 'and then another night');
  check(problems.length === 0, 'no errors all night', problems);
  await browser.close();
}

site.close();
console.log(failures ? `${failures} failed` : 'all good');
process.exit(failures ? 1 : 0);
