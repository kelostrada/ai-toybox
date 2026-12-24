/* Quiet Hours: what happens when.

   Keeps track of who is up, aims your arm, runs the end of the night, and
   writes the captions. */
(function () {
  'use strict';
  const QH = window.QH,
    { BAR, CAST, SAY, clock } = QH,
    $ = (id) => document.getElementById(id);
  const { floor, ceil, min, max, abs, hypot } = Math,
    clamp = QH.P.clamp,
    lerp = QH.P.lerp,
    ease = QH.P.ease;
  const EIGHTH = BAR / 12,
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    coarse = matchMedia('(pointer: coarse)');

  const perf = new QH.Performance(),
    engine = new QH.Engine(perf),
    stage = new QH.Stage($('stage')),
    street = new QH.Street(stage),
    readers = {};
  for (const id of QH.PART_IDS) readers[id] = new QH.Reader(perf, id);
  let now = clock(),
    last = now,
    phase = 'night',
    flats = {},
    touched = 'clock',
    told = {},
    agenda = [],
    seed = 1;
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
  const about = (id, awake) => ({ flat: stage.L.cells[id].flat, title: CAST[id].name, line: awake ? CAST[id].up : CAST[id].down });
  // What the caption says while you point at a window. It must not give anything
  // away before the snowball has landed.
  const glance = (id) => () => about(id, perf.awake.has(id) && stage.windows[id].hit <= clock());
  const words = (k) => ({ flat: '', title: SAY[k][0], line: SAY[k][1] });
  // Something happened. Show it for a while, then go back to what was there.
  function say(o, secs) {
    if (typeof o === 'string') o = words(o);
    put(o);
    hold = clock() + (secs || 5);
  }
  function idle() {
    if (clock() < hold) return;
    const o = typeof peek === 'function' ? peek() : peek || rest;
    if (o) put(o);
  }
  const settle = (o) => {
    rest = typeof o === 'string' ? words(o) : o;
  };

  /* ---------- waking and hushing ---------- */

  const button = (id) => flats[id],
    together = QH.together;
  // `heard` means somebody else did it, and told us.
  const tell = (id, on, T) => {
    if (phase === 'night') together.toggled(id, on, T);
  };
  function light(id, T, heard) {
    const w = stage.windows[id];
    if (perf.awake.has(id)) return;
    perf.wake(id, T);
    w.awake = true;
    w.hit = T;
    w.slam = 0;
    w.dirty = true;
    engine.wake(id, T);
    engine.play('lampon', { at: T + 0.05, pan: pan(id) });
    engine.play('curtain', { at: T + 0.18, pan: pan(id) });
    if (!w.sealed) engine.play('rattle', { at: T + 0.32, pan: pan(id), v: 0.55 });
    button(id).setAttribute('aria-pressed', 'true');
    if (!heard) tell(id, 1, T);
    count(T);
  }
  function dim(id, T, quiet, heard) {
    const w = stage.windows[id];
    if (!perf.awake.has(id)) return;
    perf.sleep(id, T);
    w.awake = false;
    w.off = T;
    w.dirty = true;
    engine.sleep(id, T);
    if (!quiet) engine.play('rattle', { at: T, pan: pan(id), v: 0.4 });
    engine.play('lampoff', { at: T + 0.55, pan: pan(id) });
    button(id).setAttribute('aria-pressed', 'false');
    if (!heard) tell(id, 0, T);
  }
  const pan = (id) => {
    const q = stage.L.cells[id];
    return clamp((stage.cam.sx(q.x + 84) / stage.vw) * 2 - 1, -1, 1) * 0.75;
  };

  function count(T) {
    const n = up();
    if (n === 12 && !told.half) {
      told.half = 1;
      at(T + 6, () => phase === 'night' && abs(up() - 12) < 5 && say('half', 7));
    }
    if (n === 24 && phase === 'night') finale(together.last(T));
  }

  const side = (x) => clamp((stage.cam.sx(x) / stage.vw) * 2 - 1, -1, 1);
  const thump = (T, x, v) => engine.play('splat', { at: T, pan: side(x) * 0.75, v });
  // What a snowball does where it lands, whoever threw it.
  function burst(kind, ref, x, y, t, k) {
    const L = stage.L;
    if (kind === 'flat') {
      const q = L.cells[ref],
        w = stage.windows[ref];
      if (w.sash > 0.5 && !w.sealed) street.crumbs(x, y, t, 8, 60);
      else w.splat(x - q.x, y - q.y, t, k);
      street.crumbs(x, y, t, 10);
      return;
    }
    if (kind === 'peer') {
      const o = ref === 'you' ? street.you : street.others.get(ref);
      if (o) o.bump = t;
      street.crumbs(x, y, t, 18, 60);
      return;
    }
    if (street.overSnowman(x, y)) {
      street.bump = t;
      street.crumbs(x, y, t, 14);
      return;
    }
    if (y > L.GY + 6) street.crumbs(x, y, t, 12);
    else if (y > -20 && x > 0 && x < L.W) street.mark(x, y, t);
  }
  // Throw something at (x, y). It lands on an eighth note.
  function toss(kind, ref, x, y, v, then) {
    engine.start();
    const t = clock(),
      T = ceil((t + street.flight(x, y)) / EIGHTH) * EIGHTH,
      k = seed++,
      L = stage.L,
      q = L.cells[ref];
    street.throwAt(x, y, t, T, (u) => {
      burst(kind, ref, x, y, u, k);
      if (then) then(u);
    });
    engine.play('whoosh', { at: t + 0.07, v: 0.8, pan: side(street.you.x) * 0.5 });
    if (v) thump(T, x, v);
    if (kind === 'flat') together.threw(kind, ref, x - q.x, y - q.y, T);
    else together.threw(kind, ref, x / L.W, y / L.GY, T);
    return T;
  }
  // Somebody else threw something.
  function incoming(id, o, b, atYou) {
    const L = stage.L,
      t = clock();
    let x = b.x * L.W,
      y = b.y * L.GY,
      ref = b.ref;
    if (b.kind === 'flat') {
      const q = L.cells[ref];
      if (!q) return;
      x = q.x + clamp(b.x, 14, 154);
      y = q.y + clamp(b.y, 16, 106);
    }
    if (b.kind === 'peer') {
      const who = atYou ? street.you : street.others.get(ref);
      if (!who || who.gone >= 1) return;
      ref = atYou ? 'you' : ref;
      x = who.x;
      y = who.y - 50;
    }
    const T = b.T > t + 0.2 && b.T < t + 2 ? b.T : t + 0.34;
    o.goal = o.goal || o.x;
    street.throwAt(
      x,
      y,
      t,
      T,
      (u) => {
        burst(b.kind, ref, x, y, u, b.n);
        if (atYou) say('hit', 5);
      },
      o
    );
    engine.play('whoosh', { at: t + 0.07, v: 0.4, pan: side(o.x) * 0.5 });
    if (y > -20) thump(T, x, atYou ? 1 : 0.6);
  }

  // A snowball at somebody's window. dx, dy are measured from its top left corner.
  function knock(id, dx, dy) {
    const q = stage.L.cells[id],
      w = stage.windows[id];
    touched = id;
    if (phase === 'morning') {
      say('let', 5);
      return;
    }
    dx = clamp(dx === undefined ? 40 + 88 * QH.hash(seed, 1, 1) : dx, 14, 154);
    dy = clamp(dy === undefined ? 34 + 56 * QH.hash(seed, 2, 1) : dy, 16, 106);
    const wasUp = perf.awake.has(id),
      free = phase === 'night' && !w.aimed;
    const T = toss('flat', id, q.x + dx, q.y + dy, 1, (t) => {
      w.aimed = false;
      if (free && phase === 'night') {
        if (wasUp) dim(id, t, true);
        say(about(id, !wasUp), wasUp ? 5 : 9);
      }
    });
    if (free) {
      w.aimed = true;
      if (wasUp) {
        w.slam = T - 0.13;
        engine.play('rattle', { at: T - 0.13, pan: pan(id), v: 0.5 });
      } else light(id, T);
    } else if (phase !== 'night' && !told.late) {
      told.late = 1;
      say('late', 6);
    }
  }

  /* ---------- the other things you can hit ---------- */

  function poke(p, sx, sy) {
    const L = stage.L,
      x = stage.cam.wx(sx),
      y = stage.cam.wy(sy),
      who = street.overPerson(x, y);
    if (street.overCat(x, y)) {
      engine.start();
      street.cat.say = 0.7;
      engine.play('meow', { m: floor(clock()) % 3, pan: clamp((sx / stage.vw) * 2 - 1, -1, 1) * 0.7 });
      say('cat', 5);
      street.cat.until = clock() + 1;
      return;
    }
    if (who && phase !== 'morning') {
      const o = street.others.get(who);
      toss('peer', who, o.x, o.y - 50, 1, () => say('got', 5));
      return;
    }
    if (p.kind === 'window') return knock(p.id, p.x, p.y);
    if (p.kind === 'home') {
      engine.start();
      say(inBed() ? 'bed' : 'home', 6);
      return;
    }
    if (phase === 'morning') {
      say(p.kind === 'bakery' ? 'open' : 'let', 5);
      return;
    }
    if (p.kind === 'bells') return ring();
    const air = (v, then) => toss('air', '', x, y, v, then);
    if (p.kind === 'door' || p.kind === 'bakery') air(1, () => say(p.kind, 6));
    else if (p.kind === 'moon') air(0, () => say({ flat: '', title: SAY.moon[0], line: moonLine() }, 6));
    else if (street.overSnowman(x, y)) air(0.7, () => say('snowman', 6));
    else air(y > L.GY + 6 ? 0.4 : y > -20 && x > 0 && x < L.W ? 0.8 : 0);
  }
  function moonLine() {
    const p = stage.sky.phase,
      names = [
        [0.03, 'New, and hard to hit.'],
        [0.22, 'A waxing crescent tonight.'],
        [0.28, 'First quarter tonight.'],
        [0.47, 'Waxing, nearly full.'],
        [0.53, 'Full tonight.'],
        [0.72, 'Waning, still bright.'],
        [0.78, 'Last quarter tonight.'],
        [0.97, 'A thin one, on its way out.'],
        [1.01, 'New, and hard to hit.']
      ];
    return names.find((n) => p < n[0])[1];
  }

  /* ---------- everybody, nobody ---------- */

  function ring() {
    engine.start();
    if (phase !== 'night') return;
    if (ring.busy > clock()) return;
    const list = stage.L.order.filter((id) => !perf.awake.has(id));
    if (!list.length) return;
    // from the ground up, a little out of order, up a scale that suits every chord
    list.sort((a, b) => {
      const A = stage.L.cells[a],
        B = stage.L.cells[b];
      return B.row * 6 + B.col + QH.hash(B.col, B.row, 3) * 5 - (A.row * 6 + A.col + QH.hash(A.col, A.row, 3) * 5);
    });
    const T0 = ceil((clock() + 0.7) / (EIGHTH * 3)) * EIGHTH * 3,
      scale = [63, 65, 67, 70, 72];
    ring.busy = T0 + list.length * EIGHTH;
    list.forEach((id, i) => {
      const T = T0 + i * EIGHTH,
        m = scale[i % 5] + 12 * floor(i / 5);
      at(T - 0.62, () => {
        if (phase !== 'night') return;
        light(id, T);
        engine.play('star', { m: min(m, 108), at: T, v: 0.9, pan: pan(id) });
      });
    });
    street.you.dir = 0.8;
    const o = { flat: '', title: 'All of them, then.', line: 'Twenty-four bells, one finger.' };
    say(o, 5);
    settle(o);
    // in case somebody goes back to bed before everybody is up
    at(ring.busy + 3, () => phase === 'night' && settle(hello()));
  }
  function hush() {
    engine.start();
    if (phase !== 'night') return;
    const list = [...perf.awake],
      T0 = clock() + 0.05;
    if (!list.length) return;
    // whoever was still ringing bells stops
    agenda = [];
    ring.busy = 0;
    list.forEach((id, i) => at(T0 + i * 0.11, () => dim(id, clock(), i % 4 > 0)));
    say('hush', 5);
    settle(hello());
  }

  /* ---------- the end of the night ---------- */

  let show = null;
  function finale(T) {
    phase = 'dawn';
    $('controls').classList.add('late');
    const first = ceil(T / BAR) + 1,
      end = ceil((first + 6) / 8) * 8,
      E = end * BAR,
      tutti = () => perf.setFinale(true, clock());
    show = { from: first * BAR, end: E };
    at(T + 3, () => {
      say('all', 9);
      settle(words('all'));
      tutti();
    });
    if (stage.close) at(T + 5, () => stage.back());
    // The buzzer is in B flat. It has been waiting all night for somebody to resolve it.
    engine.play('buzzer', { at: E - 2, pan: 0, v: 1 });
    at(E - 2, () => {
      hold = 0;
    });
    at(E - 0.02, () => {
      engine.play('latch', { at: E });
      perf.setFinale(false, clock());
      dim('broom', E, true);
      street.doorWant = 1;
      stage.hall.want = 1;
      say('buzz', 9);
    });
    at(E + 0.5, () => {
      street.osgood = 0.001;
    });
    at(E + 1.6, () => {
      street.goIn(street.you, clock());
      together.wentIn();
    });
    const last8 = ['clock', 'cello', 'piano', 'cradle', 'astronomer', 'glasses', 'accordion', 'ghost'],
      early = stage.L.order
        .filter((id) => !last8.includes(id) && id !== 'broom')
        .sort((a, b) => QH.hash(QH.PART_IDS.indexOf(a), 3, 8) - QH.hash(QH.PART_IDS.indexOf(b), 3, 8)),
      order = early.concat(last8.reverse());
    const step = (8 * BAR) / order.length;
    order.forEach((id, i) => {
      const t = E + 2 * BAR + ceil((i * step) / EIGHTH) * EIGHTH;
      at(t, () => dim(id, clock(), i % 3 > 0));
    });
    at(E + 9, () => {
      street.doorWant = 0;
      engine.play('shutdoor', { v: 0.8 });
      settle('in');
      hold = 0;
    });
    at(E + 9.4, () => {
      stage.hall.want = 0;
      street.osgood = 0;
    });
    at(E + 2 * BAR, () => {
      stage.post.want = 0;
    });
    at(E + 3 * BAR, () => {
      street.bakeryWant = 1;
      stage.bake.want = 1;
    });
    at(E + 10 * BAR + 1.5, () => {
      stage.mine.want = 1;
      engine.play('lampon', { pan: 0.4 });
      street.home.want = 1;
      street.home.who = 0;
      settle({ flat: '', title: '', line: '' });
    });
    at(E + 10 * BAR + 4, () => {
      street.home.coat = 1;
    });
    at(E + 12 * BAR, () => {
      stage.mine.want = 0;
      street.home.want = 0;
      engine.play('lampoff', { pan: 0.4 });
    });
    at(E + 12 * BAR + 2, () => {
      phase = 'morning';
      settle('morning');
      say('morning', 1);
      document.body.classList.add('over');
    });
  }
  function again() {
    agenda = [];
    show = null;
    phase = 'night';
    told = { half: 1 };
    document.body.classList.remove('over');
    $('controls').classList.remove('late');
    stage.back();
    perf.setFinale(false, clock());
    street.reset();
    stage.post.want = 1;
    stage.bake.want = 0;
    stage.mine.want = 0;
    stage.hall.want = 0;
    turning = stage.dawn;
    hold = 0;
    settle(hello());
    together.anew();
    at(clock() + 1, together.apply);
  }
  const hello = () => (coarse.matches ? 'touch' : 'start');
  let turning = 0;
  function sunrise(t, dt) {
    if (!show) {
      if (turning > 0) {
        turning = max(0, turning - dt / 2.4);
        stage.dawn = ease(turning);
      }
      return;
    }
    const a = clamp((t - show.from) / (show.end - show.from), 0, 1),
      b = clamp((t - show.end) / (11 * BAR), 0, 1),
      want = 0.56 * ease(a) * 0.9 + 0.056 * a + 0.44 * ease(b);
    stage.dawn += clamp(want - stage.dawn, -dt / 3, dt / 3);
  }
  // Through the front door, and gone.
  function enter(o, t, dt) {
    if (!o.home || t <= o.home || abs(o.goal - o.x) > 3 || o.gone >= 1) return;
    const L = stage.L;
    o.y += (L.GY - 2 - o.y) * (1 - Math.exp(-dt / 0.55));
    o.size = lerp(0.94, 1, clamp((o.y - L.GY) / 58, 0, 1));
    o.walk += dt * 8;
    o.moving = 1;
    if (o.y < L.GY + 5) o.gone = min(1, o.gone + dt / 0.5);
  }

  /* ---------- looking, pointing, pressing ---------- */

  const el = $('stage'),
    touch = new Map();
  let drag = null,
    pinch = null,
    moved = 0;
  const spot = (e) => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function over(sx, sy) {
    const p = stage.pick(sx, sy),
      x = stage.cam.wx(sx),
      y = stage.cam.wy(sy),
      c = street.overCat(x, y),
      who = !c && street.overPerson(x, y);
    el.style.cursor = c || who || p.kind !== 'air' || street.overSnowman(x, y) ? 'pointer' : 'crosshair';
    if (p.kind === 'window' && !c && !who) {
      stage.hover = p.id;
      peek = glance(p.id);
    } else {
      stage.hover = null;
      peek = c
        ? words('cat')
        : who
          ? { flat: '', title: `Somebody in a ${QH.COATS[max(0, QH.COATS.indexOf(street.others.get(who).coat))][6]} coat.`, line: 'Also locked out.' }
          : p.kind === 'home'
            ? words(inBed() ? 'bed' : 'home')
            : null;
    }
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const [x, y] = spot(e);
    touch.set(e.pointerId, [x, y]);
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {
      /* fine */
    }
    moved = 0;
    if (touch.size === 1) drag = { x, y, gx: stage.goal.x, gy: stage.goal.y };
    else if (touch.size === 2) {
      const [a, b] = [...touch.values()];
      pinch = { d: hypot(a[0] - b[0], a[1] - b[1]), z: stage.goal.z, wx: stage.cam.wx((a[0] + b[0]) / 2), wy: stage.cam.wy((a[1] + b[1]) / 2) };
      moved = 99;
    }
  });
  el.addEventListener('pointermove', (e) => {
    const [x, y] = spot(e);
    if (!touch.has(e.pointerId)) {
      if (e.pointerType !== 'touch') over(x, y);
      return;
    }
    touch.set(e.pointerId, [x, y]);
    if (pinch && touch.size === 2) {
      const [a, b] = [...touch.values()],
        z = clamp((pinch.z * hypot(a[0] - b[0], a[1] - b[1])) / max(20, pinch.d), stage.rest.z, stage.zmax()),
        mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2;
      stage.look(pinch.wx - (mx - stage.vw / 2) / z, pinch.wy - (my - stage.vh / 2) / z, z);
    } else if (drag) {
      moved = max(moved, hypot(x - drag.x, y - drag.y));
      if (moved > 8 && stage.close) {
        stage.hover = null;
        el.style.cursor = 'grabbing';
        stage.look(drag.gx - (x - drag.x) / stage.goal.z, drag.gy - (y - drag.y) / stage.goal.z, stage.goal.z);
      }
    }
  });
  const lift = (e) => {
    const had = touch.delete(e.pointerId),
      [x, y] = spot(e);
    if (touch.size < 2) pinch = null;
    if (!had || e.type === 'pointercancel') {
      drag = null;
      return;
    }
    if (touch.size === 0) {
      if (moved < 9) {
        poke(stage.pick(x, y), x, y);
        if (e.pointerType === 'touch') {
          stage.hover = null;
          peek = null;
        }
      }
      drag = null;
      if (e.pointerType !== 'touch') over(x, y);
    }
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  el.addEventListener('pointerleave', () => {
    stage.hover = null;
    peek = null;
  });
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const [x, y] = spot(e),
        g = stage.goal;
      if (!e.ctrlKey && stage.close && abs(e.deltaX) > abs(e.deltaY)) {
        stage.look(g.x + e.deltaX / g.z, g.y, g.z);
        return;
      }
      const z = clamp(g.z * Math.exp(-clamp(e.deltaY, -160, 160) * (e.ctrlKey ? 0.012 : 0.0024)), stage.rest.z, stage.zmax()),
        wx = (x - stage.vw / 2) / g.z + g.x,
        wy = (y - stage.vh / 2) / g.z + g.y;
      stage.look(wx - (x - stage.vw / 2) / z, wy - (y - stage.vh / 2) / z, z);
    },
    { passive: false }
  );

  function lean() {
    if (stage.close) stage.back();
    else {
      stage.leanIn(stage.hover || stage.focus || touched);
      settle(rest);
    }
  }
  $('bells').addEventListener('click', ring);
  $('hush').addEventListener('click', hush);
  $('lean').addEventListener('click', lean);
  $('again').addEventListener('click', again);
  function mute(b) {
    engine.mute(b);
    $('mute').textContent = b ? 'Sound off' : 'Sound on';
    try {
      localStorage.setItem('quiet-hours:mute', b ? '1' : '');
    } catch (e) {
      /* no matter */
    }
  }
  $('mute').addEventListener('click', () => {
    engine.start();
    mute(!engine.muted);
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const f = document.activeElement,
      id = f && f.dataset && f.dataset.id;
    if (e.key === 'Escape') {
      stage.back();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      mute(!engine.muted);
      return;
    }
    if (e.key === 'z' || e.key === 'Z') {
      lean();
      return;
    }
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!d) return;
    const L = stage.L,
      q = L.cells[id || touched],
      r = clamp(q.row + (id ? d[0] : 0), 0, L.rows - 1),
      k = clamp(q.col + (id ? d[1] : 0), 0, L.cols - 1),
      next = L.order.find((o) => L.cells[o].row === r && L.cells[o].col === k);
    flats[next].focus();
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
        b.addEventListener('click', () => knock(id));
        b.addEventListener('focus', () => {
          if (!b.matches(':focus-visible')) return;
          stage.focus = touched = id;
          peek = glance(id);
          hold = 0;
          if (stage.close) stage.leanIn(id);
        });
        b.addEventListener('blur', () => {
          stage.focus = null;
          peek = null;
        });
      }
      const q = L.cells[id];
      b.setAttribute('aria-label', `Flat ${q.flat}, ${CAST[id].name}`);
      b.style.left = q.x + 'px';
      b.style.top = q.y + 'px';
      b.tabIndex = i && document.activeElement !== b ? -1 : 0;
      g.appendChild(b);
    });
  }

  /* ---------- the clock that runs it all ---------- */

  let nextPlace = 0,
    tf = '';
  function frame() {
    requestAnimationFrame(frame);
    now = clock();
    const dt = clamp(now - last, 0, 0.1);
    last = now;
    while (agenda.length && agenda[0].t <= now) agenda.shift().fn();
    sunrise(now, dt);
    stage.follow(dt, calm.matches);
    const n = up(),
      s = readers.astronomer;
    street.step(now, dt, n);
    if (street.osgood > 0 && street.osgood < 1) street.osgood = min(1, street.osgood + dt / 0.7);
    street.bakery += ((street.bakeryWant || 0) - street.bakery) * (1 - Math.exp(-dt / 0.7));
    street.home.lit += ((street.home.want || 0) - street.home.lit) * (1 - Math.exp(-dt / 0.08));
    if (street.home.who >= 0) street.home.who = min(1, street.home.who + dt / 2.2);
    enter(street.you, now, dt);
    for (const o of street.others.values()) enter(o, now, dt);
    together.step(now, dt);
    stage.neon.want = stage.sign.step(n, now, dt, phase === 'morning' || (show && now > show.end + 9 * BAR));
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
        f = clamp((r - 1) / (stage.zmax() / stage.rest.z - 1), 0, 1);
      engine.place(
        stage.order.map((w) => {
          const X = cam.sx(w.q.x + 84),
            Y = cam.sy(w.q.y + 61),
            d = max(abs(X / stage.vw - 0.5), abs(Y / stage.vh - 0.5)) * 2,
            near = r < 1.03 ? 1 : d < 0.75 ? 1 + f : lerp(1, clamp(1.25 - d * 0.42, 0.12, 0.8), f);
          return { id: w.id, pan: ((X / stage.vw) * 2 - 1) * 0.8, near, open: w.sealed ? 0.72 * (1 - w.cur) : w.sash * 0.92 + 0.08 * (1 - w.cur) };
        }),
        n,
        stage.dawn
      );
      idle();
      document.body.classList.toggle('day', stage.dawn > 0.5);
      document.body.classList.toggle('near', stage.close);
      $('lean').textContent = stage.close ? 'Step back' : 'Lean in';
      $('bells').disabled = n === 24;
      $('hush').disabled = n === 0;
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

  function boot(d) {
    d = d || {};
    stage.behind = (c, t) => street.behind(c, t);
    stage.front = (c, t, dt) => street.front(c, t, dt);
    stage.over = (c, t, dt) => street.over(c, t, dt);
    stage.onresize = (L) => {
      street.plant(L);
      lay(L);
    };
    fit();
    stage.post.want = stage.post.level = 1;
    const awake = Array.isArray(d.awake) && d.awake.length ? d.awake.filter((id) => CAST[id]) : ['clock'],
      t = clock();
    for (const id of awake.slice(0, 23)) {
      perf.wake(id, t - 60);
      const w = stage.windows[id];
      w.awake = true;
      w.hit = t - 60;
      w.lamp = 1;
      w.cur = 0;
      w.sash = w.sealed ? 0 : 1;
      flats[id].setAttribute('aria-pressed', 'true');
    }
    if (d.scarf) street.scarf = clamp(+d.scarf || 0, 0, 420);
    if (d.ivy) street.ivy = clamp(+d.ivy || 0, 0, 1);
    let quiet = '';
    try {
      quiet = localStorage.getItem('quiet-hours:mute') || '';
    } catch (e) {
      /* no matter */
    }
    if (quiet) mute(true);
    settle(hello());
    engine.prepare();
    last = clock();
    requestAnimationFrame(frame);
    const still = () => {
      stage.snowing = calm.matches ? 0.3 : 1;
    };
    still();
    calm.addEventListener('change', still);
    together.join({ perf, stage, street, light, dim, say, incoming, phase: () => phase });
  }
  // For anybody who opens the console to see what is under the floorboards: try QH.debug.ring().
  QH.debug = {
    perf,
    engine,
    stage,
    street,
    readers,
    knock,
    ring,
    hush,
    again,
    finale,
    light,
    dim,
    at,
    say,
    get phase() {
      return phase;
    },
    get show() {
      return show;
    },
    set shift(v) {
      if (show) {
        show.from -= v;
        show.end -= v;
      }
      for (const a of agenda) a.t -= v;
    }
  };
  // The signs on the house are painted once, so wait a moment for the lettering.
  const letters =
    document.fonts && document.fonts.load
      ? Promise.race([
          Promise.all([document.fonts.load('700 14px "Sofia Sans Condensed"'), document.fonts.load('italic 20px "Sorts Mill Goudy"')]),
          new Promise((r) => setTimeout(r, 1500))
        ]).catch(() => {})
      : Promise.resolve();
  window.claude?.hot?.snapshot?.(() => ({ awake: phase === 'night' ? [...perf.awake] : [], scarf: street.scarf, ivy: street.ivy }));
  const start = (d) => letters.then(() => boot(d));
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
})();
