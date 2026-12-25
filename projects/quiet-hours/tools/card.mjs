// Takes the picture that is shown when somebody shares the link.
//   node projects/quiet-hours/tools/card.mjs [out.png] [flat,flat,...]     needs playwright-core and Google Chrome
// The published card.jpg is one of these, made smaller:  magick card.png -resize 1200x630 -quality 88 card.jpg
import { open, serve, sleep, visit } from './page.mjs';

const [out = 'card.png', flats = 'novelist,astronomer,trumpet,cello,fish,gramophone,morse,pingpong,piano,glasses,tent,bass,plants,accordion'] = process.argv.slice(2);
const site = await serve();
const { browser, page } = await open({ width: 1540, height: 830, scale: 2 });
await visit(page, site.url, 'lang=en&awake=' + flats);
await page.addStyleTag({ content: '.street { display: none !important }' });
await sleep(2500);
await page.evaluate(() => {
  const { street, add, visitors } = QH.debug;
  visitors.next = QH.clock() + 1e6;
  add.moon.look = null;
  street.kids.forEach((kid, i) => kid.play(['point'], QH.clock(), 6, { way: i ? 1 : -1 }));
});
await sleep(700);
await page.screenshot({ path: out, clip: { x: 0, y: 12, width: 1540, height: 808 } });
console.log(out);
await browser.close();
site.close();
