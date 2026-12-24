// Uses the built page in a real browser: type, cut, save, let the moths in, darn, read the
// saved picture back, and then poke at everything at random. Any error on the page fails it.
//
//   npm install --no-save playwright && npx playwright install
//   node tests/browser.mjs [chromium|webkit|firefox] [seconds of poking] [seed]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import playwright from 'playwright';

const [name = 'chromium', seconds = 20, firstSeed = 11] = process.argv.slice(2);
const site = new URL('../../../public/soft-copy/', import.meta.url);
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const SAYS = 'zażółć gęślą jaźń';

const browser = await playwright[name].launch({
  // without these, headless browsers draw without the graphics card, or refuse WebGL altogether
  args: name === 'chromium' && process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [],
  firefoxUserPrefs: name === 'firefox' ? { 'webgl.force-enabled': true } : undefined,
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
await context.route('https://loom.test/**', route => {
  const file = new URL('.' + new URL(route.request().url()).pathname.replace(/\/$/, '/index.html'), site);
  if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file.pathname)] });
});
const page = await context.newPage(), errors = [], did = [];
page.on('pageerror', error => errors.push(`${error.message} (after ${did.slice(-5).join(', ') || 'opening'})`));

/* ── The whole journey ─────────────────────────────────────────────────────── */
const until = (selector, start) => page.waitForFunction(([s, t]) => document.querySelector(s).textContent.includes(t), [selector, start], { timeout: 20000 });
const download = async selector => (await Promise.all([page.waitForEvent('download'), page.click(selector)]))[0];

async function journey() {
  await page.goto('https://loom.test/');
  await page.fill('#text', SAYS);
  await page.waitForFunction(() => !__sc.weaver.busy);
  await page.click('#cut');
  await until('#facts', '3 words, 15 letters');
  assert.equal((await download('#wif')).suggestedFilename(), 'zazolc-gesla-jazn.wif');

  await page.click('#save');
  await page.waitForSelector('#picture[open]');
  const picture = fs.readFileSync(await (await download('#keep')).path());
  await page.click('#picture .close');

  await page.click('#moths');
  await page.mouse.move(640, 330); // the pointer is the lamp
  await until('#facts', '% eaten');
  await page.click('#darn');
  await until('#facts', 'Darned');

  await page.click('#back');
  await page.setInputFiles('#file', { name: 'cloth.jpg', mimeType: 'image/jpeg', buffer: picture });
  await until('#hint', 'Copied');
  assert.equal(await page.inputValue('#text'), SAYS);
  return picture;
}

/* ── Poking at random ──────────────────────────────────────────────────────── */
let seed = +firstSeed;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = list => list[random() * list.length | 0], somewhere = () => [random() * 1280, random() * 640];
const reachable = selector => page.evaluate(s => {
  const el = document.querySelector(s), dialog = document.querySelector('dialog[open]');
  return el.checkVisibility() && !el.disabled && (!dialog || dialog.contains(el));
}, selector);
const press = selector => async () => { if (await reachable(selector)) await page.click(selector, { timeout: 1500 }).catch(() => { }); };
const write = act => async () => { if (await reachable('#text')) { await page.focus('#text'); await act(); } };

function pokes(picture) {
  return {
    type: write(() => page.keyboard.type(pick(['moth ', 'wool', 'żółw ', 'a', ' ', 'the loom ']), { delay: random() * 60 })),
    correct: write(async () => { await page.keyboard.type(pick('abcdef')); for (let n = random() * 4; n > 0; n--) await page.keyboard.press('Backspace'); }),
    replace: write(() => page.fill('#text', pick(['', 'q', 'l o v e', '🧵 to 🧶', 'this sentence is a blanket', 'word '.repeat(60)]))),
    copy: () => page.setInputFiles('#file', { name: 'cloth.jpg', mimeType: 'image/jpeg', buffer: picture }),
    drag: async () => { await page.mouse.move(...somewhere()); await page.mouse.down(); for (let i = 0; i < 6; i++) await page.mouse.move(...somewhere()); await page.mouse.up(); },
    zoom: async () => { await page.mouse.move(640, 320); await page.mouse.wheel(0, (random() - .5) * 1600); },
    resize: () => page.setViewportSize({ width: 760 + random() * 640 | 0, height: 560 + random() * 320 | 0 }),
    close: () => page.evaluate(() => document.querySelector('dialog[open] .close')?.click()),
    rest: () => page.waitForTimeout(random() * 900),
    cut: press('#cut'), back: press('#back'), play: press('#play'), moths: press('#moths'), darn: press('#darn'), save: press('#save'), how: press('#how'), sound: press('#sound'),
  };
}

try {
  const picture = await journey(), actions = pokes(picture), names = [...Object.keys(actions), 'type', 'correct', 'correct', 'replace', 'copy', 'cut', 'back', 'close', 'rest'];
  console.log(`${name}: the journey works`);
  for (const end = Date.now() + seconds * 1000; Date.now() < end;) { did.push(pick(names)); await actions[did.at(-1)](); }
  const running = await page.evaluate(async () => { const before = __sc.state.now; await new Promise(done => setTimeout(done, 500)); return __sc.state.now > before; });
  assert.ok(running, 'the loom has stopped');
  assert.deepEqual([...new Set(errors)], []);
  console.log(`${name}: ${did.length} random pokes, no errors`);
} finally {
  await browser.close();
}
