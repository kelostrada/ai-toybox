// Plays with the real page: with a mouse, a keyboard and two fingers.
//   npm install --no-save playwright-core
//   node projects/quiet-hours/test/browser.mjs             about a minute, in Google Chrome
//   node projects/quiet-hours/test/browser.mjs --skits     also everything silly that can happen, in every flat
//   node projects/quiet-hours/test/browser.mjs --day       also a day: all of the breakfasts, everybody's way to work, the whole street
//   node projects/quiet-hours/test/browser.mjs --play 3    also three minutes of touching anything at any moment, by night and by day
//   node projects/quiet-hours/test/browser.mjs --night     also a whole night until the morning, and round again
//   QH_BROWSER=webkit node ...                             the same in Safari's engine
//   QH_URL=https://... node ...                            the same with a page on the web
import { open, serve, sleep, visit } from '../tools/page.mjs';

const wants = (name) => process.argv.includes('--' + name);
let failures = 0;
const check = (good, what, seen) => {
  if (!good) failures++;
  console.log(good ? 'ok  ' : 'FAIL', what, good || seen === undefined ? '' : JSON.stringify(seen));
};

const caption = (page) => page.evaluate(() => `${document.getElementById('who').textContent} ${document.getElementById('line').textContent}`);
// The words fade in, so give them a moment.
const says = async (page, words, what) => {
  let seen;
  for (let i = 0; i < 30 && !words.test((seen = await caption(page))); i++) await sleep(100);
  check(words.test(seen), what, seen);
};
const awake = (page) => page.evaluate(() => QH.debug.perf.awake.size);
const zoom = (page) => page.evaluate(() => QH.debug.stage.cam.z / QH.debug.stage.rest.z);
const until = async (page, f, arg, seconds = 6) => {
  for (let i = 0; i < seconds * 10; i++) {
    if (await page.evaluate(f, arg)) return true;
    await sleep(100);
  }
  return false;
};
// Turns a place in the picture into a place on the screen. `where` runs in the page and gets the plan of the house, the street and the stage.
const spot = (page, where) =>
  page.evaluate((source) => {
    const { stage, street } = QH.debug;
    const [x, y] = new Function('return ' + source)()(stage.L, street, stage);
    return [stage.cam.sx(x), stage.cam.sy(y)];
  }, String(where));

// One sound that is not made of numbers, and a browser stays silent for good. So is there still something to hear?
const heard = (page) =>
  page.evaluate(async () => {
    const { engine } = QH.debug;
    if (!engine.ctx) return false;
    const ear = engine.ctx.createAnalyser();
    const sound = new Float32Array(ear.fftSize);
    engine.out.connect(ear);
    let loudest = 0;
    for (let i = 0; i < 50 && loudest < 0.01; i++) {
      if (i % 10 === 0) engine.play('boing', { m: 1 });
      await new Promise((done) => setTimeout(done, 100));
      ear.getFloatTimeDomainData(sound);
      for (const x of sound) if (x > loudest) loudest = x;
    }
    return loudest >= 0.01;
  });

const site = await serve();

/* ---------- with a mouse and a keyboard ---------- */
{
  const { browser, page, problems } = await open();
  await visit(page, site.url);
  // Nobody comes by while we are testing.
  await page.evaluate(() => (QH.debug.visitors.next = QH.clock() + 1e6));
  const click = async (where, wait = 700) => {
    const [x, y] = await spot(page, where);
    await page.mouse.click(x, y);
    await sleep(wait);
  };
  const start = await awake(page);

  await click((L) => [L.door.x + L.door.w / 2, L.door.y + 60]);
  await says(page, /Locked/, 'the front door is locked');
  await click((L) => [L.at.snowman.x, L.at.snowman.y - 30]);
  await says(page, /Not a resident/, 'the snowman is not a resident');
  // (it does not wait for anybody)
  for (let i = 0; i < 6 && !/Nobody’s cat|“/.test(await caption(page)); i++) await click((L, street) => [street.cat.x, street.cat.y - 12]);
  await says(page, /Nobody’s cat|“/, 'nobody’s cat');
  check((await awake(page)) === start, 'none of that wakes anybody', await awake(page));

  await click((L) => [L.cells.tap.x + 80, L.cells.tap.y + 60]);
  check(await until(page, () => QH.debug.perf.awake.has('tap')), 'a snowball at a window wakes who lives there');
  await says(page, /Lou Marchetti/, 'and the caption says who it is');
  await sleep(2000);
  await click((L) => [L.cells.tap.x + 80, L.cells.tap.y + 60]);
  check(await until(page, () => QH.debug.stage.windows.tap.busy(QH.clock())), 'somebody who is awake does something funny');
  check((await awake(page)) === start + 1, 'and stays awake', await awake(page));

  await page.focus('#flat-glasses');
  await page.keyboard.press('ArrowRight');
  await sleep(300);
  const neighbours = await page.evaluate(() => {
    const { cells, order } = QH.debug.stage.L;
    return { focused: document.activeElement.dataset.id, right: order.find((id) => cells[id].row === cells.glasses.row && cells[id].col === cells.glasses.col + 1) };
  });
  check(neighbours.focused === neighbours.right, 'arrow keys move between the windows', neighbours);
  await page.keyboard.press('Enter');
  check(await until(page, (id) => QH.debug.perf.awake.has(id), neighbours.right), 'Enter throws');
  await page.keyboard.press('z');
  await sleep(1400);
  check((await zoom(page)) > 1.4, 'z leans in', await zoom(page));
  await page.keyboard.press('Escape');
  await sleep(1400);
  check(Math.abs((await zoom(page)) - 1) < 0.02, 'Escape steps back', await zoom(page));
  await page.keyboard.press('m');
  check(await page.evaluate(() => QH.debug.engine.muted), 'm turns the sound off');
  await page.keyboard.press('m');

  const [x, y] = await spot(page, (L) => [L.cells.clock.x + 80, L.cells.clock.y + 60]);
  await page.mouse.move(x, y);
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, -120);
    await sleep(30);
  }
  await sleep(1000);
  check((await zoom(page)) > 1.5, 'the wheel zooms', await zoom(page));
  await page.keyboard.press('Escape');
  await sleep(1000);

  /* what lies in the snow */
  for (const kind of ['sweet', 'teddy', 'drum']) {
    await page.evaluate((kind) => {
      const { add, stage } = QH.debug;
      add.toy(kind, stage.L.W / 2, stage.L.GY + 50, QH.clock(), { vx: 0, vy: -60, y: stage.L.GY + 50 });
    }, kind);
    await sleep(1200);
    await page.evaluate((kind) => {
      const toy = QH.debug.street.actors.find((a) => a.toy === kind);
      toy.tap(QH.clock(), toy.x, toy.y);
    }, kind);
    const began = await until(page, () => QH.debug.street.kids.some((k) => k.treat));
    const ended = await until(page, () => !QH.debug.street.kids.some((k) => k.treat), null, 40);
    check(began && ended, `somebody plays with the ${kind}, until they have had enough`, { began, ended });
  }

  await page.click('#bells');
  check(await until(page, () => QH.debug.perf.awake.size > 6, null, 12), 'the bells wake people one after another', await awake(page));
  await page.click('#hush');
  check(await until(page, () => QH.debug.perf.awake.size === 0, null, 12), 'lights out, even while the bells are ringing', await awake(page));
  await page.click('#tongue');
  await sleep(300);
  check((await page.title()) === 'Cisza nocna', 'it also speaks Polish', await page.title());
  await page.setViewportSize({ width: 500, height: 900 });
  await sleep(1500);
  check((await page.evaluate(() => QH.debug.stage.L.kind)) === 'tall', 'a tall window gets a tall house');
  check(problems.length === 0, 'no errors', problems);
  await browser.close();
}

/* ---------- with fingers ---------- */
{
  const { browser, page, problems } = await open({ width: 390, height: 844, scale: 2, touch: true });
  await visit(page, site.url);
  const [x, y] = await spot(page, (L) => [L.cells.piano.x + 80, L.cells.piano.y + 60]);
  await page.touchscreen.tap(x, y);
  check(await until(page, () => QH.debug.perf.awake.has('piano')), 'a tap throws');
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
    check((await zoom(page)) > 1.5, 'a pinch zooms', await zoom(page));
  }
  check(problems.length === 0, 'no errors on a phone', problems);
  await browser.close();
}

/* ---------- everything silly, in every flat ---------- */
if (wants('skits')) {
  const { browser, page, problems } = await open();
  await visit(page, site.url, 'lang=en&awake=all');
  await page.evaluate(() => (QH.debug.visitors.next = QH.clock() + 1e6));
  const suits = await page.evaluate(() => QH.SUITS);
  for (const [id, names] of Object.entries(suits)) {
    await page.evaluate((id) => !QH.debug.perf.awake.has(id) && QH.debug.light(id, QH.clock()), id);
    await until(page, (id) => QH.debug.stage.art.has(id + ':cut-rest', 0), id, 20);
    await sleep(300);
    const hung = [];
    for (const name of names.filter(Boolean)) {
      const left = await page.evaluate(
        async ([id, name]) => {
          const window_ = QH.debug.stage.windows[id];
          window_.gag = window_.fun = null;
          time.hold();
          QH.debug.prank(id, name);
          for (let i = 0; i < 60 && !window_.fun; i++) await time.go(0.05);
          await time.go(QH.SKITS[name].d + 0.3);
          time.run();
          return !!window_.fun;
        },
        [id, name]
      );
      if (left) hung.push(name);
    }
    check(!hung.length && !problems.length, `${id}: ${names.filter(Boolean).join(', ')}`, { hung, problems: problems.splice(0) });
  }
  await browser.close();
}

/* ---------- one day, most of it in fast motion ---------- */
if (wants('day')) {
  const { browser, page, problems } = await open({ width: 1180, height: 820 });
  await visit(page, site.url);
  await page.click('#sun');
  await says(page, /Already/, 'the sun gets up early if somebody asks');
  check(await until(page, () => QH.debug.day.on, null, 40), 'seven o’clock');
  const up = await page.evaluate(async () => {
    const { day, visitors } = QH.debug;
    for (const end = performance.now() + 60000; !day.calm && performance.now() < end; ) await new Promise(requestAnimationFrame);
    const { calm } = day;
    // From now on nobody comes or goes unless we say so. (The street wakes up a frame later, and might send a tram for them.)
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    day.next = visitors.next = Infinity;
    time.hold();
    return calm;
  });
  check(up, 'the drum gets everybody up');

  // Show every scene once, in all the flats at the same time, and touch it.
  for (const [what, list, title] of [['home', 'MORNING', 'whatever they do in the morning goes wrong'], ['secret', 'SECRETS', 'so does whatever happens when nobody is at home']]) {
    const still = await page.evaluate(
      async ([what, list]) => {
        const { day, stage } = QH.debug;
        const still = [];
        for (let n = Math.max(...Object.values(QH[list]).map((names) => names.length)); n > 0; n--) {
          for (const { id } of stage.order) day.live(id, what);
          await time.go(1.5);
          const seen = stage.order.filter(({ id, life }) => life && life.def.tap && !day.oops(id, QH.clock(), 84, 60)).map(({ life }) => life.name);
          still.push(...seen);
          await time.go(7);
        }
        return still;
      },
      [what, list]
    );
    check(!still.length && !problems.length, title, { still, problems: problems.splice(0) });
  }

  // Twice is funny. After that they think of something else.
  const stuck = await page.evaluate(async () => {
    const { day, stage } = QH.debug;
    const some = stage.order.filter(({ id }) => QH.MORNING[id].length > 1);
    const first = some.map(({ id }) => day.live(id, 'home').name);
    for (let i = 0; i < 2; i++) {
      for (const { id } of some) day.oops(id, QH.clock(), 84, 60);
      await time.go(7, 1 / 15);
    }
    return some.filter(({ life }, i) => life.name === first[i]).map(({ id }) => id);
  });
  check(!stuck.length && !problems.length, 'and after the second time they do something else', { stuck, problems: problems.splice(0) });

  const lost = await page.evaluate(async () => {
    const { day, stage } = QH.debug;
    const lost = [];
    const wait = async (ids, where) => {
      for (let i = 0; i < 200 && ids.some((id) => day.flat[id].where !== where); i++) await time.go(0.5, 1 / 15);
      lost.push(...ids.filter((id) => day.flat[id].where !== where).map((id) => `${id} is not ${where}`));
    };
    const all = stage.L.order.filter((id) => day.flat[id].where === 'home');
    const missing = stage.L.order.filter((id) => id !== 'broom' && !all.includes(id)).map((id) => `${id} was not at home but ${day.flat[id].where}`);
    for (let i = 0; i < all.length; i += 4) {
      const some = all.slice(i, i + 4);
      for (const id of some) day.leave(id, QH.clock());
      await wait(some, 'out');
      for (const id of some) day.back(id, QH.clock());
      await wait(some, 'home');
    }
    return [...missing, ...lost];
  });
  check(!lost.length && !problems.length, 'all of them get to work and home again', { lost, problems: problems.splice(0) });

  for (const name of ['van', 'plough', 'kulig', 'goal', 'bigball', 'ducks', 'war', 'tram']) {
    const [came, left] = await page.evaluate(async (name) => {
      const { visitors, street } = QH.debug;
      const busy = () => street.actors.some((a) => a.byday) || street.kids.some((kid) => kid.treat);
      visitors.run(name);
      let came = false;
      for (let i = 0; i < 20 && !came; i++) (came = busy()), await time.go(0.5, 1 / 15);
      // (the match goes on for as long as somebody wants to play, so stop in time)
      for (let i = 0; i < 200 && busy(); i++) {
        if (i < 24 && i % 6 === 0) street.actors.filter((a) => a.byday && a.tap).forEach((a) => a.tap(QH.clock(), a.x, a.y - 40));
        await time.go(0.5, 1 / 15);
      }
      return [came, !busy()];
    }, name);
    check(came && left && !problems.length, `${name}: comes, can be touched and goes again`, { came, left, problems: problems.splice(0) });
  }

  await page.evaluate(() => time.run());
  check(await heard(page), 'and it can still be heard');
  await page.click('#again', { force: true });
  await says(page, /getting dark/, 'evening');
  check(await until(page, () => QH.debug.phase === 'night', null, 40), 'and the night begins again', await page.evaluate(() => QH.debug.phase));
  check(problems.length === 0, 'no errors all day', problems);
  await browser.close();
}

/* ---------- anything can happen at any moment ---------- */
for (const time_ of wants('play') ? ['night', 'day'] : []) {
  const minutes = Number(process.argv[process.argv.indexOf('--play') + 1]) || 3;
  const { browser, page, problems } = await open({ width: 1200, touch: true });
  await visit(page, site.url, 'lang=en&awake=all');
  await page.mouse.click(600, 5); // no page may make a noise before it has been touched
  if (time_ === 'day') {
    await page.evaluate(() => QH.debug.morning());
    await until(page, () => QH.debug.day.calm, null, 90);
  }
  const odd = await page.evaluate(
    async ([minutes, byDay]) => {
      const { stage, street, add, perf, day } = QH.debug;
      const { L } = stage;
      const any = (list) => list[Math.floor(Math.random() * list.length)] || { tap() {} };
      const touch = (thing) => thing.tap(QH.clock(), thing.x, thing.y - 40);
      const window_ = (id) => QH.debug.tap(L.cells[id].x + 30 + Math.random() * 110, L.cells[id].y + 30 + Math.random() * 70);
      const toys = ['sweet', 'orange', 'teddy', 'duck', 'drum', 'train', 'robot', 'jack', 'dancer', 'kite', 'sock', 'boot', 'ball'];
      const always = [
        [10, () => window_(any(L.order))],
        [16, () => add.toy(any(toys), 40 + Math.random() * (L.W - 80), L.GY + 30 + Math.random() * 50, QH.clock(), { vx: 0, vy: -60, y: L.GY + 50 })],
        [18, () => touch(any(street.actors.filter((a) => a.kind === 'toy' && !a.with && !a.eaten)))],
        [4, () => add.sled.tap(QH.clock())],
        [2, () => add.bench.tap(QH.clock())],
        [5, () => add.kid(any(street.kids), QH.clock())],
        [2, () => QH.debug.tap(stage.box.x0 + Math.random() * (stage.box.x1 - stage.box.x0), stage.box.y0 + Math.random() * (stage.box.y1 - stage.box.y0))],
        [1, () => (stage.close ? stage.back() : stage.leanIn(any(L.order)))],
      ];
      const night = [
        [34, () => window_(any([...perf.awake, 'clock']))],
        [1, () => QH.debug.hush()],
        [1, () => QH.debug.ring()],
        [1, () => QH.debug.tap(L.door.x + L.door.w / 2, L.GY - 30)],
      ];
      const morning = [
        [20, () => window_(any(L.order))],
        [12, () => touch(any(add.commute.list.filter((c) => c.phase === 'go')))],
        [12, () => touch(any(street.actors.filter((a) => a.byday && a.tap)))],
        [3, () => day.osgood && touch(day.osgood)],
        [3, () => add.sun.hit(QH.clock())],
        [3, () => add.snowman.tap(QH.clock(), add.snowman.X, add.snowman.y - 40)],
        [3, () => QH.debug.visitors.surprise(true)],
        [1, () => add.rooster.tap(QH.clock())],
      ];
      const things = [...always, ...(byDay ? morning : night)];
      const odd = new Set();
      time.hold();
      for (let t = 0; t < minutes * 60; ) {
        let dice = Math.random() * things.reduce((sum, [weight]) => sum + weight, 0);
        things.find(([weight]) => (dice -= weight) < 0)[1]();
        const wait = 0.15 + Math.random() * 1.1;
        await time.go(wait, 1 / 15);
        t += wait;
        for (const kid of street.kids) {
          if (![kid.x, kid.y, kid.lift, kid.tilt || 0].every(Number.isFinite)) odd.add(`${kid.name} is nowhere`);
          if (!kid.treat && !kid.seat && !add.sled.has(kid) && kid.lift > 0.01) odd.add(`${kid.name} floats`);
          if (kid.hide && !kid.treat) odd.add(`${kid.name} has vanished`);
        }
        for (const { id, fun } of stage.order.map((w) => ({ id: w.id, fun: w.fun }))) if (fun && QH.clock() > fun.t + fun.d + 1.5) odd.add(`${fun.name} does not end in ${id}`);
      }
      return [...odd];
    },
    [minutes, time_ === 'day']
  );
  check(!odd.length && !problems.length, `${minutes} minutes of touching everything by ${time_}`, { odd, problems });
  await page.evaluate(() => time.run());
  check(await heard(page), 'and it can still be heard');
  await browser.close();
}

/* ---------- one whole night, and round again ---------- */
if (wants('night')) {
  const { browser, page, problems } = await open({ width: 1180, height: 820 });
  await visit(page, site.url);
  const phase = async (name, seconds) => check(await until(page, (name) => QH.debug.phase === name, name, seconds), `then comes: ${name}`, await page.evaluate(() => QH.debug.phase));
  await page.click('#bells');
  await phase('tutti', 60);
  await phase('open', 90);
  await sleep(2500);
  await page.click('#enter', { force: true }); // it won't keep still
  await phase('dawn', 20);
  await phase('morning', 120);
  check(await until(page, () => QH.debug.day.on, null, 40), 'and at seven it is day');
  check(await heard(page), 'and it can still be heard');
  await page.click('#again', { force: true });
  await phase('night', 40);
  check(problems.length === 0, 'no errors all night', problems);
  await browser.close();
}

site.close();
console.log(failures ? `${failures} failed` : 'all good');
process.exit(failures ? 1 : 0);
