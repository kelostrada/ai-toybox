// Take an ordinary screenshot at gallery size, after two taps in the sky.
const { chromium } = require(process.env.PW_DIR || 'playwright-core');
const fs = require('node:fs/promises');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const web = join(__dirname, '../../public');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.P_BROWSER,
    headless: true,
    args: ['--mute-audio']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 840, height: 480 }, locale: 'en' });
    // Only advance animation frames on demand for a reproducible shutter time.
    await page.addInitScript(() => {
      let frame,
        time = 0;
      window.requestAnimationFrame = (fn) => {
        frame = fn;
      };
      window.advance = (n) => {
        for (let i = 0; i < n; i++) frame((time += 50));
      };
    });
    await page.goto(pathToFileURL(join(web, 'pocket-planets/index.html')).href);
    await page.mouse.click(222, 332);
    await page.mouse.click(553, 145);
    await page.evaluate(() => advance(12));
    const session = await page.context().newCDPSession(page);
    const { data } = await session.send('Page.captureScreenshot', { format: 'webp', quality: 94 });
    await fs.writeFile(join(web, 'toybox/pocket-planets.webp'), Buffer.from(data, 'base64'));
  } finally {
    await browser.close();
  }
})();
