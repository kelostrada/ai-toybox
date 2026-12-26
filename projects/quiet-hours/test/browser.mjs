// Plays with the real page: with a mouse, a keyboard and two fingers.
//   npm install --no-save playwright-core
//   node projects/quiet-hours/test/browser.mjs             about a minute, in Google Chrome
//   node projects/quiet-hours/test/browser.mjs --jokes     also everybody's joke, by night and by day
//   node projects/quiet-hours/test/browser.mjs --day       also a day: walks, too many snowballs, the whole street, the evening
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
// Which of the three distances it is, and whether the picture has got there: far, closer, very close.
const near = (page) =>
  page.evaluate(() => {
    const { level, steps, cam } = QH.debug.stage;
    return Math.abs(cam.z / steps[level] - 1) < 0.03 ? level : `on the way to ${level}`;
  });
const looksAt = (page) => page.evaluate(() => [QH.debug.stage.goal.x, QH.debug.stage.goal.y]);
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
  const seen = [];
  for (const key of ['z', 'z', 'z', 'z', 'Escape']) {
    await page.keyboard.press(key);
    await sleep(1400);
    seen.push(await near(page));
  }
  check(String(seen) === '1,2,0,1,0', 'z comes closer, very close and back again, Escape steps back', seen);
  await page.keyboard.press('m');
  check(await page.evaluate(() => QH.debug.engine.muted), 'm turns the sound off');
  await page.keyboard.press('m');

  const [x, y] = await spot(page, (L) => [L.cells.clock.x + 80, L.cells.clock.y + 60]);
  await page.mouse.move(x, y);
  const notches = [];
  for (const way of [-120, -120, -120, 120]) {
    await page.mouse.wheel(0, way);
    await sleep(1200);
    notches.push(await near(page));
  }
  check(String(notches) === '1,2,2,1', 'one notch of the wheel is one step', notches);
  const from = await looksAt(page);
  await page.mouse.move(1270, 400, { steps: 8 });
  await sleep(1200);
  const along = await looksAt(page);
  check(along[0] > from[0] + 40, 'at the edge the mouse pushes the picture along', { from, along });
  await page.mouse.move(640, 400, { steps: 8 });
  await sleep(800);
  const still = await looksAt(page);
  await page.mouse.down();
  await page.mouse.move(840, 440, { steps: 12 });
  await page.mouse.up();
  await sleep(300);
  const pulled = await looksAt(page);
  check(pulled[0] < still[0] - 40, 'and it can be pulled back', { still, pulled });
  await page.keyboard.press('Escape');
  await sleep(1400);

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
    await sleep(1400);
    check((await near(page)) > 0, 'a pinch comes closer', await near(page));
  }
  check(problems.length === 0, 'no errors on a phone', problems);
  await browser.close();
}

/* ---------- on a slow line ---------- */
{
  const { browser, page, problems } = await open();
  // The girls' other faces are on a sheet of their own, and that one takes its time.
  let send;
  const late = new Promise((done) => (send = done));
  await page.route(/s-girlplay/, async (route) => {
    await late;
    await route.continue();
  });
  await visit(page, site.url);
  const meanwhile = await page.evaluate(async () => {
    const { kids } = QH.debug.street;
    const { stand } = QH.Kid.prototype;
    let blank = 0;
    QH.Kid.prototype.stand = function (...rest) {
      blank++;
      stand.apply(this, rest);
    };
    for (const kid of kids) kid.play(['gasp'], QH.clock(), 30);
    await new Promise((done) => setTimeout(done, 1000));
    return { blank, faces: kids.map((kid) => kid.seen) };
  });
  send();
  const came = await until(page, () => QH.debug.street.kids.every((kid) => kid.seen === 'gasp'), null, 20);
  check(!meanwhile.blank && !meanwhile.faces.includes('gasp') && came, 'whoever waits for a new face keeps the old one', { ...meanwhile, came });
  check(problems.length === 0, 'no errors on a slow line', problems);
  await browser.close();
}

/* ---------- everybody's joke ---------- */
// Straight to seven o'clock, until all of them are up.
const getUp = async (page) => {
  await page.evaluate(() => QH.debug.morning());
  return until(page, () => QH.debug.day.calm, null, 90);
};

for (const [joke, title] of wants('jokes') ? Object.entries({ gag: 'all 24 have a joke by night', scene: 'and all but the caretaker have another one by day' }) : []) {
  const { browser, page, problems } = await open();
  await visit(page, site.url, 'lang=en&awake=all');
  await page.evaluate(() => (QH.debug.visitors.next = Infinity));
  if (joke === 'scene') await getUp(page);
  // All of them at the same time. Does everybody stop again?
  const wrong = await page.evaluate(async (joke) => {
    const { stage, perf } = QH.debug;
    const wrong = [];
    time.hold();
    for (const w of stage.order) {
      if (joke === 'gag' && !perf.awake.has(w.id)) QH.debug.light(w.id, QH.clock());
      if (joke === 'scene' && !QH.MORNING[w.id]) continue;
      await time.go(0.3);
      w.gag = w.fun = null;
      if (!QH.debug[joke](w.id)) wrong.push(`${w.id} has no joke`);
    }
    await time.go(16);
    return [...wrong, ...stage.order.filter((w) => w.busy(QH.clock())).map(({ id }) => `${id} does not stop`)];
  }, joke);
  check(!wrong.length && !problems.length, title, { wrong, problems });
  await browser.close();
}

/* ---------- one day, most of it in fast motion ---------- */
if (wants('day')) {
  const { browser, page, problems } = await open({ width: 1180, height: 820 });
  await visit(page, site.url);
  await page.click('#sun');
  await says(page, /Already/, 'the sun gets up early if somebody asks');
  check(await until(page, () => QH.debug.day.on, null, 40), 'seven o’clock');
  check(await until(page, () => QH.debug.day.calm, null, 60), 'the drum gets everybody up');
  await page.evaluate(() => {
    // From now on nobody comes by unless we say so.
    QH.debug.visitors.next = Infinity;
    time.hold();
  });

  // In a calm house nothing happens until somebody touches a window.
  const restless = await page.evaluate(async () => {
    const { stage, day } = QH.debug;
    const restless = new Set();
    for (let i = 0; i < 40; i++) {
      await time.go(0.5, 1 / 15);
      for (const w of stage.order) if (day.flat[w.id].where === 'home' && w.busy(QH.clock())) restless.add(w.id);
    }
    return [...restless];
  });
  check(!restless.length, 'nothing happens in the rooms on its own', restless);

  // Out of the door they come, and leave an empty room behind. In the street everybody can be touched as well.
  const strolls = await page.evaluate(async () => {
    const { stage, day, add } = QH.debug;
    const { walkers } = add;
    const people = Object.keys(day.flat).filter((id) => QH.ART.at[`w-${id}-walk-0`] || id === 'dog');
    const wrong = [];
    for (const id of people) {
      const walker = () => walkers.list.find((w) => w.id === id && w.mode === 'walk');
      for (let i = 0; i < 80 && day.flat[id].where !== 'home'; i++) await time.go(1, 1 / 15);
      walkers.send(id);
      for (let i = 0; i < 80 && !walker(); i++) await time.go(0.5, 1 / 15);
      if (!walker()) {
        wrong.push(`${id} does not come out`);
        continue;
      }
      const { life, day: room } = stage.windows[id];
      if (life || !room.open || day.flat[id].where !== 'out') wrong.push(`${id} is out, but the room is not empty`);
      const { x, y } = walker();
      walker().tap(QH.clock(), x, y - 30);
      await time.go(3, 1 / 15);
    }
    return { people: people.length, wrong };
  });
  check(strolls.people === 19 && !strolls.wrong.length && !problems.length, 'nineteen of them go for a walk, and their rooms are empty', { ...strolls, problems: problems.splice(0) });

  // Somebody is out, and it snows in their room.
  const storm = await page.evaluate(async () => {
    const { stage, day, add } = QH.debug;
    const { walkers } = add;
    const story = [];
    for (let i = 0; i < 120 && (walkers.list.length || day.count('up')); i++) await time.go(1, 1 / 15);
    const id = Object.keys(day.flat).find((id) => id !== 'broom' && id !== 'dog' && day.flat[id].where === 'home' && QH.ART.at[`w-${id}-walk-0`]);
    const w = stage.windows[id];
    walkers.send(id);
    for (let i = 0; i < 80 && !walkers.list.some((o) => o.id === id && o.mode === 'walk'); i++) await time.go(0.5, 1 / 15);
    for (let i = 0; i < 4; i++) {
      day.poke(id, 40 + i * 28, 60);
      await time.go(0.9, 1 / 15);
    }
    story.push(w.day.snow ? 'snow' : 'no snow');
    for (let i = 0; i < 100 && day.flat[id].where !== 'home'; i++) {
      await time.go(0.4, 1 / 15);
      const now = walkers.list.some((o) => o.id === id && o.tale) ? 'shouts' : w.fun && w.fun.name === 'am-back' ? 'sweeps' : '';
      if (now && !story.includes(now)) story.push(now);
    }
    story.push(day.flat[id].where, w.day.snow ? 'snow' : 'clean');
    return story;
  });
  check(String(storm) === 'snow,shouts,sweeps,home,clean' && !problems.length, 'too many snowballs, and they come running, shout, and throw the snow out again', { storm, problems: problems.splice(0) });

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

  await page.evaluate(async () => {
    const { day, add } = QH.debug;
    for (const id of ['clock', 'piano', 'tap', 'glasses']) add.walkers.send(id);
    for (let i = 0; i < 80 && day.count('dressing'); i++) await time.go(0.5, 1 / 15);
    time.run();
  });
  check(await heard(page), 'and it can still be heard');
  await page.click('#again', { force: true });
  await says(page, /getting dark/, 'evening');
  check(await until(page, () => !QH.debug.day.on || !QH.debug.stage.order.some((w) => w.day.open), null, 60), 'whoever is out comes home, and they draw the curtains');
  check(await until(page, () => QH.debug.phase === 'night' && !QH.debug.add.walkers.list.length, null, 30), 'and the night begins again', await page.evaluate(() => QH.debug.phase));
  check(problems.length === 0, 'no errors all day', problems);
  await browser.close();
}

/* ---------- anything can happen at any moment ---------- */
for (const time_ of wants('play') ? ['night', 'day'] : []) {
  const minutes = Number(process.argv[process.argv.indexOf('--play') + 1]) || 3;
  const { browser, page, problems } = await open({ width: 1200, touch: true });
  await visit(page, site.url, 'lang=en&awake=all');
  await page.mouse.click(600, 5); // no page may make a noise before it has been touched
  if (time_ === 'day') await getUp(page);
  const odd = await page.evaluate(
    async ([minutes, byDay]) => {
      const { stage, street, add, perf, day } = QH.debug;
      const { L } = stage;
      const any = (list) => list[Math.floor(Math.random() * list.length)] || { tap() {} };
      const touch = (thing) => thing.tap(QH.clock(), thing.x, thing.y - 40);
      const window_ = (id) => QH.debug.tap(L.cells[id].x + 30 + Math.random() * 110, L.cells[id].y + 30 + Math.random() * 70);
      // (three of these, and whoever lives there comes running)
      const snowIn = (id) => id.length && [30, 70, 110].forEach((x) => day.poke(id, x, 60));
      const toys = ['sweet', 'orange', 'teddy', 'duck', 'drum', 'train', 'robot', 'jack', 'dancer', 'kite', 'sock', 'boot', 'ball'];
      const always = [
        [10, () => window_(any(L.order))],
        [16, () => add.toy(any(toys), 40 + Math.random() * (L.W - 80), L.GY + 30 + Math.random() * 50, QH.clock(), { vx: 0, vy: -60, y: L.GY + 50 })],
        [18, () => touch(any(street.actors.filter((a) => a.kind === 'toy' && !a.with && !a.eaten)))],
        [4, () => add.sled.tap(QH.clock())],
        [2, () => add.bench.tap(QH.clock())],
        [5, () => add.kid(any(street.kids), QH.clock())],
        [2, () => QH.debug.tap(stage.box.x0 + Math.random() * (stage.box.x1 - stage.box.x0), stage.box.y0 + Math.random() * (stage.box.y1 - stage.box.y0))],
        [2, () => QH.debug.closer(Math.floor(Math.random() * 3), Math.random() * stage.vw, Math.random() * stage.vh)],
      ];
      const night = [
        [34, () => window_(any([...perf.awake, 'clock']))],
        [1, () => QH.debug.hush()],
        [1, () => QH.debug.ring()],
        [1, () => QH.debug.tap(L.door.x + L.door.w / 2, L.GY - 30)],
      ];
      const morning = [
        [20, () => window_(any(L.order))],
        [5, () => add.walkers.send(any(L.order.filter((id) => QH.ART.at[`w-${id}-walk-0`])))],
        [8, () => touch(any(add.walkers.list))],
        [5, () => snowIn(any(L.order.filter((id) => day.on && day.flat[id].where === 'out')))],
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
        for (const { id, x, y } of add.walkers.list) {
          if (![x, y].every(Number.isFinite)) odd.add(`${id} is nowhere`);
          if (day.flat[id].where === 'home') odd.add(`${id} is at home and outside`);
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
