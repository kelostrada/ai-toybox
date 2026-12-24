// Takes the picture that is shown when somebody shares the link.
//   node projects/quiet-hours/tools/card.mjs [out.png] [flat,flat,...]     needs playwright-core and Google Chrome
// The published card.jpg is one of these, made smaller:  sips -Z 1200 -s format jpeg -s formatOptions 82 card.png --out card.jpg
import { open, serve, sleep } from './page.mjs';

const [out = 'card.png', flats = 'astronomer,ghost,trumpet,cello,tap,broom,knitter,cradle,glasses,dog,gramophone,plants,bass,accordion'] = process.argv.slice(2);
const site = await serve();
const { browser, page } = await open({ width: 1200, height: 630, scale: 2 });
await page.goto(site.url);
await sleep(1500);
await page.addStyleTag({ content: '.street, #sky { display: none !important }' });
await page.evaluate((ids) => {
  for (const id of ids) if (!QH.debug.perf.awake.has(id)) QH.debug.light(id, Date.now() / 1000);
}, flats.split(','));
await sleep(6500);
await page.screenshot({ path: out });
console.log(out);
await browser.close();
site.close();
