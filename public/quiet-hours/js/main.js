/* Quiet Hours: what happens when.

   Keeps track of who is up, passes every finger on to whatever is under it, runs
   the end of the night, and writes the captions. */
(function () {
  'use strict';
  const QH = window.QH,
    { BAR, clock } = QH,
    $ = (id) => document.getElementById(id);
  const { floor, ceil, min, max, abs, hypot, exp } = Math,
    clamp = QH.P.clamp,
    lerp = QH.P.lerp,
    ease = QH.P.ease;
  const EIGHTH = BAR / 12,
    OW = QH.dim.OW,
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    coarse = matchMedia('(pointer: coarse)');
  // Small things worth remembering until next time.
  const keep = {
    get: (k) => {
      try {
        return localStorage.getItem('quiet-hours:' + k) || '';
      } catch (e) {
        return '';
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem('quiet-hours:' + k, v);
      } catch (e) {
        /* no matter */
      }
    }
  };
  const asked = new URLSearchParams(location.search).get('lang') || keep.get('lang');
  QH.speak(asked || (/^pl/i.test((navigator.languages || [navigator.language])[0] || '') ? 'pl' : 'en'));

  const canvas = $('stage'),
    perf = new QH.Performance(),
    engine = new QH.Engine(perf);
  let stage;
  try {
    stage = new QH.Stage(canvas, 'art/', QH.TAG || '');
  } catch (e) {
    document.body.classList.add('blind');
    return;
  }
  stage.words = QH.T.sign;
  const street = new QH.Street(stage),
    readers = {};
  for (const id of QH.PART_IDS) readers[id] = new QH.Reader(perf, id);

  /* night: everything is allowed. tutti: everybody is up, and the sky knows.
     open: the door is, for as long as you like. dawn: in you go. morning. */
  let phase = 'night',
    now = clock(),
    last = now,
    flats = {},
    touched = 'clock',
    told = {},
    agenda = [],
    seed = 1,
    threw = 0,
    lately = now;
  const at = (t, fn) => {
    agenda.push({ t, fn });
    agenda.sort((a, b) => a.t - b.t);
  };
  const up = () => perf.awake.size,
    inBed = () => street.home.who >= 0;

  /* ---------- captions ---------- */

  const cap = $('caption'),
    plaque = $('plaque'),
    who = $('who'),
    line = $('line');
  let shown = '',
    hold = 0,
    rest = null,
    peek = null;
  function put(o) {
    const key = o.flat + '|' + o.title + '|' + o.line;
    if (key === shown) return;
    shown = key;
    plaque.textContent = o.flat || '';
    plaque.hidden = !o.flat;
    who.textContent = o.title;
    line.textContent = o.line;
    cap.classList.remove('in');
    void cap.offsetWidth;
    cap.classList.add('in');
  }
  const about = (id, awake) => {
    if (day.on) return day.about(id);
    const { flat } = stage.L.cells[id],
      out = stage.windows[id].away && QH.T.out[id];
    if (out) return { flat, title: out[0], line: out[1] };
    return { flat, title: QH.T.flats[id][0], line: QH.T.flats[id][awake ? 1 : 2] };
  };
  // What the caption says while you point at a window. It must not give anything
  // away before the snowball has landed.
  const glance = (id) => () => about(id, perf.awake.has(id) && stage.windows[id].hit <= clock());
  const words = (k) => ({ flat: '', title: QH.T.say[k][0], line: QH.T.say[k][1] });
  // Something happened. Show it for a while, then go back to what was there.
  function say(o, secs) {
    if (typeof o === 'string') o = words(o);
    put(o);
    hold = clock() + (secs || 5);
  }
  function idle() {
    if (clock() < hold) return;
    const o = typeof peek === 'function' ? peek() : peek || (typeof rest === 'function' ? rest() : rest);
    if (o) put(o);
  }
  // The words that stand there when nothing else is going on: a key of QH.T.say.
  const settle = (k) => {
    rest = () => words(k);
  };
  const hello = () => (coarse.matches ? 'touch' : 'start');

  /* ---------- the toy box ---------- */

  let flash = [0, 0, 0],
    fuse = null;
  const play = new QH.Play({ stage, street, engine, say, clock, phase: () => phase }),
    add = QH.props(play),
    game = {
      // fireworks, for a moment, on everything
      flash(c, v) {
        flash = flash.map((q, i) => min(0.4, q + c[i] * v));
      },
      fuse(t, secs) {
        fuse = { from: t, to: t + secs };
      }
    };
  QH.treats(play, add);
  QH.skyplay(play, add);
  const visitors = QH.visitors(play, add, game);
  // everything that happens after seven (day.js)
  Object.assign(game, {
    silly: null,
    settle: (k) => settle(k),
    inBed,
    comeOut: () => comeOut(),
    night: () => again(),
    prank: (id, name, t) => prank(id, name, t),
    toss: (x, y, v, then) => toss(x, y, v, then)
  });
  const silly = (game.silly = {
    stage, play,
    get awake() {
      return day.on ? day.homes() : [...perf.awake];
    },
    // Somebody to change places with.
    partner(id) {
      const T = clock(),
        l = this.awake.filter((o) => o !== id && !stage.windows[o].away && !stage.windows[o].busy(T) && stage.art.has(o + (day.on ? ':mini-rest' : ':cut-rest'), 3));
      return l.length ? QH.pick(l) : null;
    }
  });
  if (QH.commute) QH.commute(play, add);
  if (QH.daystreet) QH.daystreet(play, add);
  const day = QH.daytime(play, add, game);
  // whoever has left through the window
  stage.on('front', (g, art, t) => {
    for (const w of stage.order) if (w.fun || w.life) w.outside(g, art, t);
  });

  /* ---------- waking and hushing ---------- */

  const side = (x) => clamp((stage.cam.sx(x) / stage.vw) * 2 - 1, -1, 1),
    pan = (id) => side(stage.L.cells[id].x + 84) * 0.75;
  function light(id, T) {
    const w = stage.windows[id];
    if (perf.awake.has(id)) return;
    perf.wake(id, T);
    w.awake = true;
    w.hit = T;
    w.slam = 0;
    w.press = 0;
    engine.wake(id, T);
    engine.play('lampon', { at: T + 0.05, pan: pan(id) });
    engine.play('curtain', { at: T + 0.18, pan: pan(id) });
    if (!w.sealed) engine.play('rattle', { at: T + 0.32, pan: pan(id), v: 0.55 });
    flats[id].setAttribute('aria-pressed', 'true');
    stage.art.want('r-' + id + '-fun', 4);
    count(T);
  }
  function dim(id, T, quiet) {
    if (!perf.awake.has(id)) return;
    perf.sleep(id, T);
    engine.sleep(id, T);
    lightsOut(id, T, quiet);
  }
  function lightsOut(id, T, quiet) {
    const w = stage.windows[id];
    w.awake = false;
    w.off = T;
    w.press = 0;
    if (!quiet) engine.play('rattle', { at: T, pan: pan(id), v: 0.4 });
    engine.play('lampoff', { at: T + 0.55, pan: pan(id) });
    flats[id].setAttribute('aria-pressed', 'false');
  }
  function count(T) {
    const n = up();
    if (n === 12 && !told.half) {
      told.half = 1;
      at(T + 6, () => phase === 'night' && abs(up() - 12) < 5 && say('half', 7));
    }
    if (n === 24 && phase === 'night') finale(T);
  }
  // Somebody is awake, and has been poked again.
  const ALIAS = { snore: 'snooze' };
  function tickle(id, x, y) {
    const w = stage.windows[id],
      q = stage.L.cells[id],
      t = clock(),
      name = w.away || w.busy(t) ? '' : QH.sillyFor(w, silly);
    touched = id;
    if (name) return prank(id, name, t);
    const d = w.tickle(t);
    if (w.away) here(t);
    if (!d) {
      // still busy with the last one
      w.lag += 5;
      if (w.fun) {
        w.fun.bump = t;
        play.noise('boing', q.x + 84, { m: 3, v: 0.45 });
      } else play.note('marimba', q.x + 84, 60, floor(((x === undefined ? 84 : x) / OW) * 7), { v: 0.7 });
      return;
    }
    for (const [a, k, m] of w.joke.sound || []) engine.play(ALIAS[k] || k, { at: t + a, pan: pan(id), m });
    const l = QH.gagLine(id, w.away);
    say({ flat: q.flat, title: l[0], line: l[1] }, max(5, d + 2));
    play.notes(q.x + (x === undefined ? 84 : x), q.y + min(60, y === undefined ? 40 : y), 2);
    enough(t + d);
  }
  // Now and then a word about how to get rid of them again.
  function enough(t) {
    told.gags = (told.gags || 0) + 1;
    if (told.gags === 2 || told.gags === 9) at(t + 2.2, () => phase === 'night' && say('hold', 6));
  }

  /* ---------- something silly (silly.js) ---------- */

  function prank(id, name, t) {
    const w = stage.windows[id],
      q = stage.L.cells[id],
      def = QH.SKITS[name],
      l = QH.funLine(name);
    if (def.face) {
      // this one needs a snowball
      const [fx, fy] = stage.art.pt(id + ':cut-rest', 'face') || [84, 50];
      w.due = t + 1.2;
      w.due = toss(q.x + fx, q.y + fy, 0.8, (T) => {
        w.due = 0;
        if (w.awake && !w.away && !w.busy(T)) act(id, name, T);
      });
      stock(def, null);
    } else {
      const o = name === 'swap' ? silly.partner(id) : null;
      act(id, name, t, o && { other: o });
      // over there they are just as surprised
      if (o) act(o, name, t, { other: id, still: true });
    }
    say({ flat: q.flat, title: l[0], line: l[1] }, max(5, def.d + 2));
    enough(t + def.d);
  }
  const stock = (def, f) => engine.stock((typeof def.noise === 'function' ? (f ? def.noise(f) : []) : def.noise).map(([, k, m]) => [k, m]), 1);
  function act(id, name, t, o) {
    const w = stage.windows[id],
      def = QH.SKITS[name],
      f = new QH.Fun(w, name, t, silly, o),
      on = (a, fn) => at(t + a, () => w.fun === f && fn());
    w.gag = null;
    w.fun = f;
    for (const [a, fn] of def.cues || []) on(a, () => fn(f));
    if (f.still) return;
    // (a little ahead, so that they are on time)
    for (const [a, k, m, v] of typeof def.noise === 'function' ? def.noise(f) : def.noise) on(a - 0.1, () => engine.play(k, { at: t + a, pan: pan(id), m, v }));
    stock(def, f);
  }
  // You are looking for him up there, and he is standing in the door.
  function here(t) {
    if (phase !== 'open') return;
    const x = stage.L.door.x + 34;
    street.grump = 0;
    at(t + 2.4, () => phase === 'open' && (street.grump = 1));
    play.noise('talk', x, { m: 7, rate: 0.62, in: 0.9 });
    play.notes(x, stage.L.GY - 70, 5);
    for (const k of street.kids) if (!k.busy && !k.seat) k.play(['point'], t + 0.4, 1.8, { way: x > k.x ? 1 : -1 });
  }
  function goodnight(id) {
    const t = clock(),
      q = stage.L.cells[id];
    dim(id, t);
    say({ ...about(id, false) }, 5);
    play.noise('snooze', q.x + 84, { m: 0, in: 0.9, v: 0.7 });
    play.float('zed', q.x + 110, q.y + 30, [0.9, 0.95, 1.3], 3, 15);
  }

  /* ---------- throwing ---------- */

  const thump = (T, x, v) => engine.play('splat', { at: T, pan: side(x) * 0.75, v });
  // Throw something at (x, y). It lands on an eighth note.
  function toss(x, y, v, then) {
    const t = clock(),
      L = stage.L;
    if (!street.kids.some((k) => !k.hide && !k.gone && !k.home && !k.seat && !k.treat)) for (const k of street.kids) if (k.seat && !add.sled.has(k)) add.up(k, t);
    const k = street.thrower(x, t),
      can = !k.hide && !k.gone && !k.home && !k.seat && !k.treat;
    threw++;
    let T;
    if (can) {
      T = ceil((t + street.flight(k, x, y)) / EIGHTH) * EIGHTH;
      street.throwAt(k, x, y, t, T, then);
      engine.play('whoosh', { at: t + 0.07, v: 0.8, pan: side(k.x) * 0.5 });
    } else {
      // nobody has her hands free: then it must have been you
      T = ceil((t + 0.42) / EIGHTH) * EIGHTH;
      street.lob([clamp(x, L.W * 0.2, L.W * 0.8), max(stage.box.y1, L.GY + 100) + 20], [x, y], t, T, then);
      engine.play('whoosh', { at: t, v: 0.8 });
    }
    if (v) thump(T, x, v);
    return T;
  }
  // A snowball at somebody's window. dx, dy are measured from its top left corner.
  function knock(id, dx, dy) {
    const L = stage.L,
      q = L.cells[id],
      w = stage.windows[id],
      k = seed++;
    touched = id;
    dx = clamp(dx === undefined ? 40 + 88 * QH.hash(k, 1, 1) : dx, 14, 154);
    dy = clamp(dy === undefined ? 34 + 56 * QH.hash(k, 2, 1) : dy, 16, 106);
    const x = q.x + dx,
      y = q.y + dy,
      wasUp = perf.awake.has(id),
      free = !w.aimed && !wasUp && (phase === 'night' || phase === 'open');
    const T = toss(x, y, 1, (t) => {
      if (w.sash > 0.5 && !w.sealed) street.crumbs(x, y, t, 8, 60);
      else w.splat(dx, dy, t, k);
      street.crumbs(x, y, t, 10);
      w.lag += 3;
      if (free) {
        w.aimed = false;
        say(about(id, perf.awake.has(id)), 8);
      } else if (phase === 'morning') snore(id, dx);
    });
    if (free) {
      w.aimed = true;
      light(id, T);
    }
  }
  function snore(id, dx) {
    const q = stage.L.cells[id];
    play.noise('snooze', q.x + 84, { m: floor(q.x) % 2, v: 0.8 });
    play.float('zed', q.x + (dx || 84), q.y + 40, [0.25, 0.35, 0.8], 3, 17);
    play.tell('let', 5, 30);
  }

  /* ---------- what is under the finger, and what it does ---------- */

  const spotAt = (sx, sy) => {
    const [X, Y] = stage.sky.at(sx, sy);
    return { x: stage.cam.wx(sx), y: stage.cam.wy(sy), X, Y, o: null };
  };
  const look = (sx, sy, wide) => {
    const p = spotAt(sx, sy);
    p.o = play.find(p.x, p.y, p.X, p.Y, wide ? 17 / stage.cam.z : 0);
    return p;
  };
  // Touch it. Returns what a finger that stays down can go on doing.
  function poke(p) {
    const { o, x, y, X, Y } = p,
      t = clock();
    switch (o.kind) {
      case 'window':
        if (day.on) {
          day.poke(o.id, o.x, o.y);
          return '';
        }
        if (perf.awake.has(o.id) && !stage.windows[o.id].aimed) {
          if (stage.windows[o.id].hit > t) return '';
          tickle(o.id, o.x, o.y);
          return 'window';
        }
        knock(o.id, o.x, o.y);
        return '';
      case 'bells':
        ring();
        return '';
      case 'door':
        if (phase === 'open') goHome();
        else add.door.tap(t);
        return '';
      case 'home':
        if (phase === 'morning' && inBed() && !day.eve) comeOut();
        else add.home(t);
        return '';
      case 'bakery':
        add.bakery.tap(t);
        return '';
      case 'ground':
        add.ground.tap(t, x, y);
        return 'ground';
      case 'plaster':
        toss(x, y, 0.8, (u) => street.mark(x, y, u));
        return '';
      case 'moon':
        toss(x, y, 0, (u) => add.moon.hit(u));
        return '';
      case 'first':
        toss(x, y, 0, (u) => add.first.hit(u));
        return '';
      case 'sun':
        toss(x, y, 0, (u) => add.sun.hit(u));
        return '';
      case 'cloud': {
        const c = add.cloud.on;
        toss(x, y, 0, (u) => add.cloud.hit(c, u));
        return '';
      }
      case 'sky':
        if (day.on) {
          day.sky(t, x, y);
          return '';
        }
        add.star.touch(X, Y, t, 60);
        return 'sky';
      case 'town':
        o.tap(t);
        return 'town';
      default:
        if (o === street.cat) add.cat(t);
        else if (street.kids.includes(o)) add.kid(o, t);
        else if (o.tap) o.tap(t, x, y);
        return '';
    }
  }
  // The finger went on from a to b.
  function smear(mode, a, b) {
    const t = clock();
    if (mode === 'ground') {
      if (b.y > stage.L.GY - 6) add.ground.drag(a.x, a.y, b.x, b.y);
    } else if (mode === 'sky') add.star.touch(b.X, b.Y, t, 24);
    else if (mode === 'town') add.town.strum(a.x, a.y, b.x, b.y);
    if (mode !== 'ground') play.sweep(a.x, a.y, b.x, b.y);
  }

  /* ---------- everybody, nobody ---------- */

  let ringing = 0;
  function ring() {
    if (phase !== 'night' || ringing > clock()) return;
    const list = stage.L.order.filter((id) => !perf.awake.has(id));
    if (!list.length) return;
    // from the ground up, a little out of order, up a scale that suits every chord
    const rank = (id) => {
      const q = stage.L.cells[id];
      return q.row * 6 + q.col + QH.hash(q.col, q.row, 3) * 5;
    };
    list.sort((a, b) => rank(b) - rank(a));
    const T0 = ceil((clock() + 0.7) / (EIGHTH * 3)) * EIGHTH * 3,
      scale = [63, 65, 67, 70, 72];
    ringing = T0 + list.length * EIGHTH;
    list.forEach((id, i) => {
      const T = T0 + i * EIGHTH,
        m = scale[i % 5] + 12 * floor(i / 5);
      at(T - 0.62, () => {
        if (phase !== 'night') return;
        light(id, T);
        engine.play('star', { m: min(m, 108), at: T, v: 0.9, pan: pan(id) });
      });
    });
    for (const k of street.kids) if (!k.busy) k.play(['point'], clock(), 1.6);
    say('ring', 5);
  }
  function hush() {
    if (phase !== 'night' && phase !== 'open') return;
    const list = [...perf.awake],
      T0 = clock() + 0.05;
    if (phase === 'open') shut();
    if (!list.length) return;
    // whoever was still ringing bells stops
    agenda = [];
    ringing = 0;
    list.forEach((id, i) => at(T0 + i * 0.09, () => dim(id, clock(), i % 4 > 0)));
    say('hush', 5);
    settle(hello());
  }

  /* ---------- the end of the night ---------- */

  let show = null,
    lock = null;
  // Everybody is up. They play it once all together, and then somebody has had enough.
  function finale(T) {
    phase = 'tutti';
    const first = ceil(T / BAR) + 1,
      end = first + 6,
      E = end * BAR;
    show = { from: T, end: E, in: 0 };
    settle('all');
    at(T + 3, () => {
      say('all', 9);
      perf.setFinale(true, clock());
    });
    if (stage.close) at(T + 5, () => stage.back());
    at(first * BAR, () => {
      for (const k of street.kids) if (!k.seat && !k.away) add.dance(k, 16);
      const { vw, vh } = stage.sky;
      for (let i = 0; i < 14; i++) at(first * BAR + i * (BAR / 4) + 0.2, () => add.rocket(vw * QH.between(0.06, 0.94), vh * QH.between(0.08, 0.36), clock()));
    });
    at((first + 4) * BAR, () => {
      for (const k of street.kids) if (!k.seat && !k.away) add.dance(k, 8);
    });
    // The buzzer is in B flat. It has been waiting all night for somebody to resolve it.
    engine.play('buzzer', { at: E - 2, pan: 0, v: 1 });
    at(E - 2, () => (hold = 0));
    at(E - 0.02, () => {
      phase = 'open';
      engine.play('latch', { at: E });
      perf.setFinale(false, clock());
      // he leaves the light on, and the broom in charge
      stage.windows.broom.away = true;
      stage.windows.broom.gag = stage.windows.broom.fun = null;
      street.doorWant = 1;
      stage.lamp.hall.want = 1;
      street.grump = 1;
      add.door.showing = 0;
      street.osgood = 0.001;
      say('buzz', 8);
      settle('open2');
      lately = clock();
    });
  }
  // They went back to bed after all.
  function shut() {
    phase = 'night';
    show = null;
    street.doorWant = 0;
    street.osgood = 0;
    stage.lamp.hall.want = 0;
    engine.play('shutdoor', { v: 0.7 });
    setTimeout(() => (stage.windows.broom.away = false), 900);
  }
  // In you go. The house falls asleep again, one window after the other.
  function goHome() {
    if (phase !== 'open') return;
    phase = 'dawn';
    const t = clock(),
      E = ceil(t / BAR + 0.4) * BAR,
      L = stage.L;
    show.in = E;
    street.unseat(t);
    street.grump = 0;
    street.goIn(t);
    play.noise('giggle', L.door.x, { m: 0, in: 0.3 });
    settle('in');
    say('in', 6);
    if (stage.close) stage.back();
    if (navigator.wakeLock)
      navigator.wakeLock
        .request('screen')
        .then((l) => (lock = l))
        .catch(() => {});
    const last8 = ['clock', 'cello', 'piano', 'cradle', 'astronomer', 'glasses', 'accordion', 'ghost'],
      early = L.order.filter((id) => !last8.includes(id) && id !== 'broom').sort((a, b) => QH.hash(QH.PART_IDS.indexOf(a), 3, 8) - QH.hash(QH.PART_IDS.indexOf(b), 3, 8)),
      order = early.concat(last8.reverse());
    at(t + 6.4, () => {
      street.doorWant = 0;
      engine.play('shutdoor', { v: 0.8 });
    });
    at(t + 6.8, () => {
      stage.lamp.hall.want = 0;
      street.osgood = 0;
    });
    order.forEach((id, i) => at(E + ceil((i * 7 * BAR) / order.length / EIGHTH) * EIGHTH, () => dim(id, clock(), i % 3 > 0)));
    // Mr. Osgood climbs back up, and listens. The whole house has to go to bed before he believes it.
    const o = stage.windows.broom;
    at(t + 10.4, () => {
      o.away = false;
      o.gag = o.fun = null;
      if (!perf.awake.has('broom')) return;
      const u = clock();
      perf.sleep('broom', u);
      engine.sleep('broom', u);
      o.hit = u;
      engine.play('lampon', { pan: pan('broom') });
    });
    at(E + 7 * BAR + 0.8, () => o.awake && say({ flat: L.cells.broom.flat, title: QH.T.say.quiet[0], line: QH.T.say.quiet[1] }, 5));
    at(E + 7 * BAR + 3.6, () => o.awake && lightsOut('broom', clock()));
    at(E + 2 * BAR, () => (stage.lamp.post.want = 0));
    at(E + 3 * BAR, () => add.bakery.open(clock(), 0));
    at(E + 8 * BAR + 1, () => {
      stage.lamp.mine.want = 1;
      engine.play('lampon', { pan: 0.4 });
      street.home.who = 0;
      rest = null;
    });
    at(E + 10 * BAR, () => {
      stage.lamp.mine.want = 0;
      engine.play('lampoff', { pan: 0.4 });
    });
    at(E + 3 * BAR, () => day.fetch());
    // seven o'clock
    at(E + 10 * BAR + 6, rise);
    at(E + 10 * BAR + 2, () => {
      phase = 'morning';
      settle('morning');
      say('morning', 6);
      if (lock) lock.release().catch(() => {});
      lock = null;
    });
  }
  // (and if the pictures of the day are still on their way, a little later)
  let late = 0;
  function rise() {
    if (phase !== 'morning' || day.on) return;
    day.fetch();
    if (!day.ready() && late++ < 40) return void at(clock() + 0.5, rise);
    late = 0;
    day.begin(clock());
  }
  // Nobody can sleep with all that snow outside.
  function comeOut() {
    if (!inBed()) return;
    const t = clock();
    play.noise('jingle', stage.L.home.x + 27, { m: 0 });
    play.noise('giggle', stage.L.home.x + 40, { m: 0, in: 0.1 });
    play.noise('giggle', stage.L.home.x + 60, { m: 1, in: 0.5 });
    say('out', 6);
    settle('day');
    street.home.who = -1;
    street.doorWant = 1;
    engine.play('latch', { at: t + 0.7 });
    street.comeOut(t + 0.8);
    at(t + 5, () => {
      if (phase !== 'morning') return;
      street.doorWant = 0;
      engine.play('shutdoor', { v: 0.6 });
    });
  }
  // Somebody cannot wait for the morning.
  function daybreak() {
    if (phase !== 'night' || day.on) return;
    const t = clock();
    agenda = [];
    ringing = 0;
    for (const id of [...perf.awake]) dim(id, t, true);
    phase = 'morning';
    // (as if the night had been and gone)
    show = { from: t - 99, end: t - 60, in: t - 21 };
    stage.back();
    stage.lamp.post.want = 0;
    stage.lamp.mine.want = 0;
    add.bakery.open(t, 0);
    engine.play('twinkle', { v: 0.8 });
    say('early', 6);
    settle('morning');
    day.fetch();
    for (const k of street.kids) if (!k.busy) k.play(['cheer-0', 'cheer-1'], t, 1.4, { fps: 5 });
    at(t + 2.6, rise);
  }
  // By day it takes a tram and a sunset to get there; whoever presses twice is there at once.
  function another() {
    if (day.on) day.evening(clock());
    else again();
  }
  function again() {
    agenda = [];
    show = null;
    if (day.on) day.stop();
    phase = 'night';
    ringing = 0;
    told = { half: 1, gags: told.gags };
    stage.back();
    perf.setFinale(false, clock());
    street.reset();
    add.bakery.close();
    stage.lamp.post.want = 1;
    stage.lamp.mine.want = 0;
    stage.lamp.hall.want = 0;
    stage.windows.broom.away = false;
    if (stage.windows.broom.awake && !perf.awake.has('broom')) lightsOut('broom', clock(), true);
    hold = 0;
    lately = clock();
    settle(hello());
  }
  function sunrise(t, dt) {
    let want = 0;
    if (show) {
      const a = clamp((t - show.from) / (show.end - show.from), 0, 1),
        b = show.in ? clamp((t - show.in) / (9 * BAR), 0, 1) : 0;
      want = (0.17 * ease(a) + 0.83 * (0.55 * ease(min(1, b * 1.6)) + 0.45 * ease(b))) * day.light;
    }
    stage.dawn += clamp(want - stage.dawn, -dt / 2.6, dt / 3);
  }

  /* ---------- looking, pointing, pressing ---------- */

  const hands = new Map();
  let pinch = null;
  const spot = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const PLAIN = { plaster: 1, sky: 1, ground: 1 };
  function over(sx, sy) {
    const p = look(sx, sy),
      o = p.o;
    add.moon.look = [p.X, p.Y];
    canvas.style.cursor = PLAIN[o.kind] ? 'crosshair' : 'pointer';
    stage.hover = o.kind === 'window' ? o.id : null;
    peek = o.kind === 'window' ? glance(o.id) : o.kind === 'home' ? words(inBed() ? 'bed' : 'home') : null;
  }
  const leave = () => {
    stage.hover = null;
    peek = null;
  };
  const LONG = 0.62;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    engine.start();
    lately = clock();
    const [sx, sy] = spot(e),
      p = look(sx, sy, e.pointerType === 'touch'),
      a = { sx, sy, x0: sx, y0: sy, p, t: lately, far: 0, mode: '', kind: e.pointerType };
    add.moon.look = [p.X, p.Y];
    hands.set(e.pointerId, a);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* fine */
    }
    if (hands.size === 2) {
      const [q, r] = [...hands.values()];
      pinch = { d: max(40, hypot(q.sx - r.sx, q.sy - r.sy)), z: stage.goal.z, wx: stage.cam.wx((q.sx + r.sx) / 2), wy: stage.cam.wy((q.sy + r.sy) / 2), on: false };
    } else if (hands.size > 2) pinch = null;
    // From close by a finger may also want to look around, so there it counts when it is lifted.
    if (stage.close) {
      a.pan = { x: stage.goal.x, y: stage.goal.y };
      a.mode = p.o.kind === 'window' && perf.awake.has(p.o.id) ? 'window' : '';
    } else a.mode = poke(p);
    a.id = p.o.id;
  });
  canvas.addEventListener('pointermove', (e) => {
    const [sx, sy] = spot(e),
      a = hands.get(e.pointerId);
    if (!a) {
      if (e.pointerType !== 'touch') over(sx, sy);
      return;
    }
    lately = clock();
    if (pinch && hands.size === 2) {
      a.sx = sx;
      a.sy = sy;
      const [q, r] = [...hands.values()],
        k = hypot(q.sx - r.sx, q.sy - r.sy) / pinch.d;
      if (!pinch.on && (k > 1.22 || k < 0.8)) {
        pinch.on = true;
        pinch.k = k;
        for (const o of hands.values()) o.mode = 'done';
      }
      if (pinch.on) {
        const z = clamp((pinch.z * k) / pinch.k, stage.rest.z, stage.zmax());
        stage.look(pinch.wx - ((q.sx + r.sx) / 2 - stage.vw / 2) / z, pinch.wy - ((q.sy + r.sy) / 2 - stage.vh / 2) / z, z);
        leave();
        return;
      }
    }
    a.far = max(a.far, hypot(sx - a.x0, sy - a.y0));
    if (a.pan) {
      a.sx = sx;
      a.sy = sy;
      if (a.far > 9 && hands.size === 1 && a.mode !== 'done') {
        leave();
        canvas.style.cursor = 'grabbing';
        stage.look(a.pan.x - (sx - a.x0) / stage.goal.z, a.pan.y - (sy - a.y0) / stage.goal.z, stage.goal.z);
      }
      return;
    }
    if (a.mode === 'done') return;
    // fast fingers skip: go in small steps
    const n = max(1, ceil(hypot(sx - a.sx, sy - a.sy) / 22)),
      ax = a.sx,
      ay = a.sy;
    let from = spotAt(ax, ay);
    for (let i = 1; i <= n; i++) {
      const to = spotAt(lerp(ax, sx, i / n), lerp(ay, sy, i / n));
      smear(a.mode, from, to);
      from = to;
    }
    a.sx = sx;
    a.sy = sy;
    add.moon.look = [from.X, from.Y];
  });
  const lift = (e) => {
    const a = hands.get(e.pointerId);
    hands.delete(e.pointerId);
    if (hands.size < 2) pinch = null;
    if (!a) return;
    // (a phone only allows sound once the finger has been lifted)
    engine.start();
    if (a.id && stage.windows[a.id]) stage.windows[a.id].press = 0;
    if (e.type === 'pointercancel') return;
    if (a.pan && a.far < 10 && a.mode !== 'done') {
      const [sx, sy] = spot(e);
      poke(look(sx, sy, e.pointerType === 'touch'));
    }
    if (e.pointerType === 'touch') leave();
    else over(...spot(e));
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', leave);
  // A finger that stays on a lit window puts whoever lives there back to bed.
  function press(t) {
    for (const a of hands.values()) {
      if (a.mode !== 'window' || !a.id) continue;
      const w = stage.windows[a.id],
        u = (t - a.t) / LONG;
      if (a.far > 14 || !perf.awake.has(a.id) || (phase !== 'night' && phase !== 'open')) {
        w.press = 0;
        a.mode = 'done';
        continue;
      }
      w.press = clamp((u - 0.35) / 0.65, 0, 1);
      if (u >= 1) {
        a.mode = 'done';
        w.gag = w.fun = null;
        goodnight(a.id);
      }
    }
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const [x, y] = spot(e),
        g = stage.goal;
      if (!e.ctrlKey && stage.close && abs(e.deltaX) > abs(e.deltaY)) {
        stage.look(g.x + e.deltaX / g.z, g.y, g.z);
        return;
      }
      const z = clamp(g.z * exp(-clamp(e.deltaY, -160, 160) * (e.ctrlKey ? 0.012 : 0.0024)), stage.rest.z, stage.zmax()),
        wx = (x - stage.vw / 2) / g.z + g.x,
        wy = (y - stage.vh / 2) / g.z + g.y;
      stage.look(wx - (x - stage.vw / 2) / z, wy - (y - stage.vh / 2) / z, z);
    },
    { passive: false }
  );
  for (const k of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(k, (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });

  /* ---------- a snow globe ---------- */

  // Shake the tablet, or the window this is in: a few turns, quickly and hard enough.
  // (Tablets that want to ask for permission first are not asked, and tell us nothing.)
  const jog = { way: 0, turns: [], down: [0, 0], at: null };
  function jolt(a, t) {
    const way = a > 1 ? 1 : a < -1 ? -1 : 0;
    if (!way || way === jog.way) return;
    jog.way = way;
    jog.turns = jog.turns.filter((u) => t - u < 1.2).concat(t);
    if (jog.turns.length < 4) return;
    jog.turns = [];
    lately = t;
    add.globe.shake(t, way);
  }
  addEventListener('devicemotion', (e) => {
    const q = e.accelerationIncludingGravity;
    if (!q || q.x === null || q.x === undefined) return;
    // what does not change is only the weight of the tablet
    const v = [q.x, q.y].map((w, i) => w - (jog.down[i] += (w - jog.down[i]) * 0.08));
    jolt((abs(v[0]) > abs(v[1]) ? v[0] : v[1]) / 9, clock());
  });
  function carried(t, dt) {
    const p = [window.screenX || 0, window.screenY || 0],
      q = jog.at || p;
    jog.at = p;
    if (!dt || (p[0] === q[0] && p[1] === q[1])) return;
    const v = p.map((w, i) => (w - q[i]) / dt);
    jolt((abs(v[0]) > abs(v[1]) ? v[0] : v[1]) / 700, t);
    // what is loose stays behind for a moment
    stage.snow.shift -= clamp(p[0] - q[0], -80, 80) * 0.6;
    stage.snow.fall -= clamp(p[1] - q[1], -80, 80) * 0.02;
  }

  /* ---------- the buttons ---------- */

  function lean() {
    if (stage.close) stage.back();
    else {
      stage.leanIn(stage.hover || stage.focus || touched);
      hold = 0;
    }
  }
  let calling = 0;
  function surprise() {
    const t = clock();
    if (t < calling) {
      // one at a time, please
      const x = lerp(stage.L.W * 0.2, stage.L.W * 0.8, Math.random());
      play.sparks(x, stage.L.GY - 60, 18, null, 130);
      play.noise('pop', x, { m: floor(Math.random() * 6) });
      return;
    }
    calling = t + 1.6;
    if (visitors.surprise(true)) return;
    play.sparks(stage.L.W * 0.5, stage.L.GY - 60, 18, null, 130);
    play.noise('pop', stage.L.W * 0.5, { m: 2 });
  }
  function mute(b) {
    engine.mute(b);
    document.body.classList.toggle('mute', b);
    keep.set('mute', b ? '1' : '');
    label();
  }
  const press2 = (id, fn) =>
    $(id).addEventListener('click', () => {
      engine.start();
      lately = clock();
      fn();
    });
  press2('bells', ring);
  press2('hush', hush);
  press2('lean', lean);
  press2('again', another);
  press2('sun', daybreak);
  press2('enter', goHome);
  press2('gift', surprise);
  press2('mute', () => mute(!engine.muted));
  press2('tongue', () => speak(QH.lang === 'pl' ? 'en' : 'pl'));

  // Whatever is written on or about the buttons.
  function label() {
    const { ui } = QH.T,
      name = (id, s) => {
        const b = $(id);
        if (b.title === s) return;
        b.title = s;
        b.setAttribute('aria-label', s);
      };
    name('bells', ui.bells);
    name('hush', ui.hush);
    name('lean', stage.close ? ui.step : ui.lean);
    name('again', ui.again);
    name('sun', ui.sun);
    name('enter', ui.enter);
    name('gift', ui.surprise);
    name('mute', engine.muted ? ui.off : ui.on);
    name('tongue', ui.other);
  }
  function speak(lang) {
    QH.speak(lang);
    keep.set('lang', QH.lang);
    document.documentElement.lang = QH.lang;
    document.title = QH.T.title;
    $('title').textContent = QH.T.title;
    $('tongue').textContent = QH.lang === 'pl' ? 'EN' : 'PL';
    $('flats').setAttribute('aria-label', QH.T.ui.group);
    stage.words = QH.T.sign;
    if (stage.sign) stage.sign.write(QH.T.sign);
    label();
    names();
    hold = 0;
  }
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const f = document.activeElement,
      id = f && f.dataset && f.dataset.id,
      k = e.key.toLowerCase();
    if (k === 'escape') return stage.back();
    if (k === 'm') return mute(!engine.muted);
    if (k === 'z') return lean();
    if (k === 's') {
      engine.start();
      return surprise();
    }
    const d = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k];
    if (!d) return;
    const L = stage.L,
      q = L.cells[id || touched],
      r = clamp(q.row + (id ? d[0] : 0), 0, L.rows - 1),
      c = clamp(q.col + (id ? d[1] : 0), 0, L.cols - 1);
    flats[L.order.find((o) => L.cells[o].row === r && L.cells[o].col === c)].focus();
    e.preventDefault();
  });

  // Twenty-four real buttons lie over the windows, for keyboards and screen readers.
  function lay(L) {
    const g = $('flats');
    L.order.forEach((id, i) => {
      let b = flats[id];
      if (!b) {
        b = flats[id] = document.createElement('button');
        b.type = 'button';
        b.id = 'flat-' + id;
        b.dataset.id = id;
        b.className = 'flat';
        b.setAttribute('aria-pressed', perf.awake.has(id) ? 'true' : 'false');
        b.addEventListener('click', () => {
          engine.start();
          lately = clock();
          if (perf.awake.has(id) && !stage.windows[id].aimed && (phase === 'night' || phase === 'open')) goodnight(id);
          else if (day.on) day.poke(id);
          else knock(id);
        });
        b.addEventListener('focus', () => {
          if (!b.matches(':focus-visible')) return;
          stage.focus = touched = id;
          peek = glance(id);
          hold = 0;
          if (stage.close) stage.leanIn(id);
        });
        b.addEventListener('blur', leave);
        b.addEventListener('blur', () => (stage.focus = null));
      }
      const q = L.cells[id];
      b.style.left = q.x + 'px';
      b.style.top = q.y + 'px';
      b.tabIndex = i && document.activeElement !== b ? -1 : 0;
      g.appendChild(b);
    });
    names();
  }
  function names() {
    for (const id in flats) flats[id].setAttribute('aria-label', QH.T.flat(stage.L.cells[id].flat, QH.T.flats[id][0]));
  }

  /* ---------- somebody who has not found out yet ---------- */

  let nudge = 0;
  function hint(t) {
    const lost = phase === 'night' && threw < 2 && t - lately > 7 && !hands.size && !stage.close && stage.there;
    if (!lost) {
      stage.hint = null;
      return;
    }
    if (t < nudge) return;
    nudge = t + 6;
    const l = stage.L.order.filter((id) => !perf.awake.has(id) && stage.L.cells[id].row > 0);
    if (!l.length) return;
    stage.hint = QH.pick(l);
    const q = stage.L.cells[stage.hint];
    for (const k of street.kids) if (!k.busy) k.play(['point'], t, 2.4, { way: q.x + 84 > k.x ? 1 : -1 });
  }

  /* ---------- the clock that runs it all ---------- */

  let nextPlace = 0,
    burnt = 0, // when more than one or two of them were last up
    tf = '',
    mood = '';
  function frame() {
    requestAnimationFrame(frame);
    now = clock();
    const dt = clamp(now - last, 0, 0.1);
    last = now;
    while (agenda.length && agenda[0].t <= now) QH.safe(agenda.shift().fn);
    sunrise(now, dt);
    stage.follow(dt, calm.matches);
    const n = up(),
      s = readers.astronomer;
    press(now);
    carried(now, dt);
    QH.safe(() => street.step(now, dt, day.calm ? 14 : n));
    QH.safe(() => street.arrive(now));
    if (phase === 'open' && street.osgood > 0) street.osgood = min(1, street.osgood + dt / 0.7);
    QH.safe(() => play.step(now, dt));
    QH.safe(() => visitors.step(now, dt));
    QH.safe(() => day.step(now, dt));
    hint(now);
    // nobody has touched anything for a good while, and it is cold
    if (phase === 'open' && now - lately > 80) goHome();

    const sky = stage.sky;
    for (let i = 0; i < 3; i++) {
      flash[i] *= exp(-dt / 0.24);
      stage.wash[i] = flash[i] + sky.aurora * (1 - stage.dawn) * [0.012, 0.06, 0.036][i];
    }
    let lit = 1;
    if (fuse) {
      const a = now - fuse.from,
        b = fuse.to - now;
      lit = b <= 0 ? 1 : a < 0.35 ? (QH.hash(floor(a * 24), 1, 3) < 0.5 ? 0.2 : 1) : b < 0.5 ? (QH.hash(floor(b * 22), 2, 3) < 0.55 ? 0 : 0.8) : 0;
      if (b <= 0) fuse = null;
    }
    stage.fuse = lit;
    stage.lamp.neon.want = stage.sign.step(n, now, dt, phase === 'morning' || (show && show.in && now > show.in + 6 * BAR));
    stage.sparkle = perf.awake.has('astronomer') ? s.at(now, stage.windows.astronomer.hit).pulse('star', 0.5) : 0;
    stage.draw(now, dt, (id) => readers[id].at(now, stage.windows[id].hit));

    const { cam } = stage,
      m = `translate(${(stage.vw / 2 - cam.x * cam.z).toFixed(2)}px,${(stage.vh / 2 - cam.y * cam.z).toFixed(2)}px) scale(${cam.z.toFixed(4)})`;
    if (m !== tf) {
      tf = m;
      $('flats').style.transform = m;
    }
    if (now > nextPlace) {
      nextPlace = now + 0.09;
      const r = cam.z / stage.rest.z,
        f = clamp((r - 1) / (stage.zmax() / stage.rest.z - 1), 0, 1),
        dead = fuse && now > fuse.from + 0.3 ? 0.0 : 1;
      engine.place(
        stage.order.map((w) => {
          const X = cam.sx(w.q.x + 84),
            Y = cam.sy(w.q.y + 61),
            d = max(abs(X / stage.vw - 0.5), abs(Y / stage.vh - 0.5)) * 2,
            near = r < 1.03 ? 1 : d < 0.75 ? 1 + f : lerp(1, clamp(1.25 - d * 0.42, 0.12, 0.8), f);
          return { id: w.id, pan: ((X / stage.vw) * 2 - 1) * 0.8, near, off: !dead, open: w.sealed ? 0.72 * (1 - w.cur) : w.sash * 0.92 + 0.08 * (1 - w.cur) };
        }),
        n,
        stage.dawn
      );
      if (stage.there) idle();
      if (n > 2) burnt = now;
      const b = document.body.classList,
        want = [phase, now > burnt + 2.5 ? 'asleep' : '', day.eve ? 'eve' : '', stage.dawn > 0.5 ? 'day' : '', stage.close ? 'near' : '', engine.muted ? 'mute' : '', stage.there ? 'here' : ''].filter(Boolean).join(' ');
      if (want !== mood) {
        mood = want;
        b.value = want;
        label();
      }
      $('bells').disabled = n === 24;
      $('hush').disabled = n === 0;
      stage.art.tidy((name) => name.endsWith('-hi'), stage.art.thrifty ? 3 : 5, 12);
      stage.art.tidy((name) => name.endsWith('-fun'), stage.art.thrifty ? 6 : 12, 20);
      // costumes of people who were only passing by
      stage.art.tidy((name) => /^s-(carol|santa|critters|wonders|bakery|girlplay)$/.test(name), day.on ? 6 : 2, 50);
      // what only the night needs, and what only the day does
      stage.art.tidy((name) => (day.on ? /^r-[a-z]+$/ : /^(day-|s-(wheels|morning|daystreet)$)/).test(name), 0, 40);
    }
  }

  let fitted = '';
  function fit() {
    const vw = max(200, innerWidth),
      vh = max(200, innerHeight),
      key = [vw, vh, devicePixelRatio].join();
    if (key === fitted) return;
    fitted = key;
    stage.resize(vw, vh, devicePixelRatio || 1);
  }
  let fitting = 0;
  addEventListener('resize', () => {
    clearTimeout(fitting);
    fitting = setTimeout(fit, 90);
  });
  // A tablet that has been asleep may have to be told everything again.
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => stage.revive());
  document.addEventListener('visibilitychange', () => {
    // (a telephone takes the sound away as well)
    if (!document.hidden && engine.on) engine.start();
  });

  function boot() {
    stage.onresize = (L, fresh) => {
      street.plant(L);
      play.plant(L, fresh);
      lay(L);
    };
    fit();
    stage.lamp.post.want = stage.lamp.post.level = 1;
    const t = clock(),
      q = new URLSearchParams(location.search).get('awake'),
      awake = q === 'all' ? QH.PART_IDS.filter((id) => id !== 'tent') : q ? q.split(',').filter((id) => QH.CAST[id]) : ['clock'];
    for (const id of awake.slice(0, 23)) {
      perf.wake(id, t - 60);
      Object.assign(stage.windows[id], { awake: true, hit: t - 60, lamp: 1, cur: 0, was: 0, sash: id === 'fish' ? 0 : 1 });
      flats[id].setAttribute('aria-pressed', 'true');
    }
    speak(QH.lang);
    if (keep.get('mute')) mute(true);
    put({ flat: '', title: QH.T.ui.wait, line: '' });
    settle(hello());
    engine.prepare();
    last = clock();
    requestAnimationFrame(frame);
    const still = () => {
      stage.snowing = calm.matches ? 0.3 : 1;
    };
    still();
    calm.addEventListener('change', still);
    // what a small finger is likely to want first
    setTimeout(
      () =>
        engine.stock([
          ['poof'], ['pop', 0], ['pop', 2], ['pop', 4], ['boing', 0], ['boing', 1], ['giggle', 0], ['giggle', 1], ['jingle', 0], ['thud'], ['clank'], ['bikebell'], ['tweet', 0], ['squish'], ['hey'], ['yawn', 0], ['creak', 0], ['creak', 1], ['purr'], ['snooze', 0], ['squeak', 0], ['tick', 1], ['paper', 0]
        ]),
      3500
    );
  }
  // For anybody who opens the console to see what is under the floorboards: try QH.debug.ring().
  QH.debug = {
    perf, engine, stage, street, readers, play, add, visitors, day, knock, tickle, prank: (id, name) => prank(id, name, clock()), goodnight, ring, hush, again, finale, goHome, comeOut, light, dim, at, say, surprise, lean, game,
    tap(x, y) {
      return poke(look(stage.cam.sx(x), stage.cam.sy(y)));
    },
    look,
    get phase() {
      return phase;
    },
    get show() {
      return show;
    },
    get agenda() {
      return agenda;
    },
    // Straight to seven o'clock.
    morning() {
      agenda = [];
      for (const id of [...perf.awake]) dim(id, clock(), true);
      const t = clock();
      phase = 'morning';
      show = { from: t - 99, end: t - 60, in: t - 60 };
      stage.dawn = 1;
      stage.lamp.post.want = 0;
      street.home.who = 1;
      for (const k of street.kids) Object.assign(k, { x: stage.L.door.x + 34, gone: 1, home: t - 9, goal: stage.L.door.x + 34 });
      add.bakery.open(t, 0);
      settle('morning');
      rise();
    },
    // Skip ahead in whatever is going on.
    skip(v) {
      for (const a of day.line) a.t -= v;
      if (show) {
        show.from -= v;
        show.end -= v;
        if (show.in) show.in -= v;
      }
      for (const a of agenda) a.t -= v;
    }
  };
  boot();
  // everything has arrived (see index.html)
  try {
    sessionStorage.removeItem('quietHoursAgain');
  } catch (e) {}
})();
