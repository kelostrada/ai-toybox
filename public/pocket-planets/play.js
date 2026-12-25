'use strict';
(() => {
  const { tau, sin, cos, disk, star, line, glow, put, path } = Paint;
  const { min, max, hypot, floor } = Math;
  const $ = (id) => document.getElementById(id);
  const surface = $('glass'),
    g = surface.getContext('2d'),
    main = document.querySelector('main');
  const keep = (k, v) => {
    try {
      if (v !== undefined) localStorage.setItem('pp-' + k, v);
      return localStorage.getItem('pp-' + k);
    } catch {
      return null;
    }
  };
  let pl = (new URLSearchParams(location.search).get('lang') || keep('lang') || navigator.language).startsWith(
    'pl'
  );
  if (keep('quiet') === '1') Chimes.toggle(false);
  const hint = ['Draw a loop with your finger', 'Narysuj pętelkę palcem'];
  const labels = [
    ['A little light at sea', 'Światełko na morzu'],
    ['A tickle in the volcano', 'Coś łaskocze wulkan'],
    ['A pocketful of wind', 'Wiatr w kieszeni'],
    ['Who lives under that mushroom?', 'Kto mieszka pod grzybkiem?'],
    ['I spy a star!', 'Widzę gwiazdkę!'],
    ['Up in a marmalade balloon', 'Balonem po marmoladę']
  ];
  const again = [
    [
      ['Land ahoy!', 'Ziemia na horyzoncie!'],
      ['Gulls for tea!', 'Mewy na herbatce!'],
      ['A beam just for you', 'Promyczek dla ciebie']
    ],
    [
      ['Ah… ah… achoo!', 'A… a… apsik!'],
      ['Candyfloss smoke!', 'Dym z waty cukrowej!'],
      ['A shower of sparks', 'Deszczyk iskier']
    ],
    [
      ['A little faster!', 'Jeszcze szybciej!'],
      ['Petals everywhere!', 'Ile płatków!'],
      ['The wind is dancing', 'Wiatr tańczy']
    ],
    [
      ['Boing!', 'Hop!'],
      ['Someone’s all ears', 'Ktoś tu nadstawia uszu'],
      ['Peekaboo!', 'A kuku!']
    ],
    [
      ['A star up close', 'Gwiazdka z bliska'],
      ['I see you!', 'Widzę cię!'],
      ['Make a wish', 'Pomyśl życzenie']
    ],
    [
      ['All aboard!', 'Wsiadamy!'],
      ['Tickling the clouds', 'Łaskoczemy chmurki'],
      ['A basket of sunshine', 'Koszyk słońca']
    ]
  ];
  let words = hint,
    until = 0,
    focus = null,
    zoom = 0;
  let giftNo = 0,
    tempo = 1,
    tint = 0,
    guide = null,
    duets = 0,
    bells = [];
  const guests = Visitors.company(say, burst, award);
  let t = 0,
    w,
    h,
    u,
    stars = [],
    worlds = [],
    joints = [],
    particles = [],
    bridges = [],
    pointer = null;
  let serial = 0,
    next = 3,
    concert = -20,
    beat = -1,
    mouseX = 0,
    lastAction = 0;
  const choose = (pair) => pair[pl ? 1 : 0];
  function say(pair, d = 3) {
    words = pair;
    until = t + d;
    $('caption').textContent = choose(pair);
  }
  function award(d) {
    if (!worlds.length) spawn(Tracks.through(d.x / w, d.y / h, next));
    const dist = (p) => hypot(p.x - d.x, p.y - d.y);
    const p = worlds.reduce((p, q) => (dist(p) < dist(q) ? p : q));
    p.prize = d.k;
    p.prizeAt = t;
    if (d.k === 0) p.moon = true;
    burst(p.x, p.y, tone(p), 8);
    Chimes.note(p.note, 0.11, 0.14, p.k);
  }
  function language() {
    document.documentElement.lang = pl ? 'pl' : 'en';
    document.title = document.querySelector('h1').textContent = choose(['Pocket Planets', 'Małe planety']);
    $('lang').textContent = pl ? 'EN' : 'PL';
    $('caption').textContent = choose(words);
    for (const [id, pair] of Object.entries({
      lang: ['Po polsku', 'In English'],
      reset: ['Start again', 'Od nowa'],
      gift: ['Surprise!', 'Niespodzianka!'],
      sound: Chimes.enabled ? ['Mute', 'Wycisz'] : ['Sound on', 'Włącz dźwięk'],
      glass: hint
    })) {
      $(id).setAttribute('aria-label', choose(pair));
      if (id !== 'glass') $(id).title = choose(pair);
    }
    $('sound').classList.toggle('muted', !Chimes.enabled);
  }
  function resize() {
    const rect = main.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    if (!w || !h) return;
    u = min(1.65, max(0.56, min(w / (h > w * 1.3 ? 645 : 840), h / 658)));
    main.style.setProperty('--s', min(1.45, u));
    const dpr = min(devicePixelRatio || 1, 2.4, Math.sqrt(3000000 / (w * h)));
    for (const id of ['sky', 'glass', 'rim']) {
      const c = $(id);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const ctx = c.getContext('2d');
      ctx.scale(c.width / w, c.height / h);
      ctx.lineCap = ctx.lineJoin = 'round';
    }
    const sky = $('sky').getContext('2d');
    stars = Case.atlas(sky, w, h, u);
    Case.clouds(sky, w, h, u);
    Case.rim($('rim').getContext('2d'), w, h, u);
    bells = Case.hang(w, h, u);
    mouseX = w * 0.5;
    guests.reset(t - 4);
    guide = Tracks.wire(Tracks.petal(0), w, h);
    for (const p of worlds) fit(p);
    joints = [];
    bridges = [];
    particles = [];
    pointer = null;
    focus = null;
    zoom = 0;
    for (let i = 0; i < worlds.length; i++) join(worlds[i], i);
  }
  const tone = (p) => Worlds.palettes[p.k][4];
  function fit(p) {
    p.wire = Tracks.wire(p.pts, w, h);
    p.r = (p.k === 0 ? 54 : 50) * u;
    Object.assign(p, p.wire.at(p.phase));
    if (!p.period) p.period = min(32, max(6, Math.round(p.wire.length / (93 * u) / 2) * 2));
    p.pins = Tracks.pins(p.wire, p.times, min(10, max(3, Math.round(p.period / 2.5))), h, p.k);
    const track = new Path2D();
    for (const q of p.wire.pts) track.lineTo(q.x, q.y);
    track.closePath();
    p.track = track;
    p.flower = Concert.flower(p.wire);
  }
  function join(a, index) {
    for (let i = 0; i < index; i++) {
      const b = worlds[i];
      for (const knot of Tracks.crossings(a.wire, b.wire, 30 * u)) joints.push({ ...knot, a, b, lit: -20 });
    }
  }
  function spawn(pts, k = next++ % 6, phase = 0, start = false, times = []) {
    if (worlds.length === 8) {
      const old = worlds.shift();
      if (old === focus) {
        focus = null;
        zoom = 0;
      }
      bridges = bridges.filter((b) => b.a !== old && b.b !== old);
      burst(old.x, old.y, tone(old), 15);
      joints = joints.filter((j) => j.a !== old && j.b !== old);
    }
    const p = {
      id: ++serial,
      k,
      pts,
      phase,
      times,
      depth: 1,
      born: start ? -5 : t,
      hits: 0,
      hit: -10,
      spin: 0,
      hello: -8,
      blink: -8,
      moon: false,
      prizeAt: -30
    };
    fit(p);
    p.note = (k % 5) + 1 + Math.round((1 - p.y / h) * 3);
    join(p, worlds.length);
    worlds.push(p);
    if (!start) {
      say(labels[k]);
      burst(p.x, p.y, tone(p), 19);
      Chimes.note(p.note, 0.18, 0, k, -0.16);
      Chimes.note(p.note + 2, 0.12, 0.17, k);
    }
    return p;
  }
  function initial() {
    spawn(Tracks.oval(0.5, 0.52, 0.352, 0.183, 0.192, Math.PI, 1), 0, 0, true);
    spawn(Tracks.oval(0.5, 0.52, 0.36, 0.19, -0.165, 0, 1), 1, 0, true);
    spawn(Tracks.oval(0.5, 0.52, 0.258, 0.27, 0.018, 1.07, 1), 2, 0, true);
    say(hint, 8);
  }
  function burst(x, y, c, count, shape = 0) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * tau,
        speed = (35 + Math.random() * 124) * u;
      particles.push({
        x,
        y,
        vx: speed * cos(angle),
        vy: speed * sin(angle) - 35 * u,
        c: i % 3 ? c : '#fff3ae',
        shape,
        born: t,
        life: 0.66 + Math.random() * 0.91,
        r: (2 + Math.random() * 7) * u
      });
    }
    if (particles.length > 390) particles.splice(0, particles.length - 390);
  }
  function prank(p) {
    const action = p.hits++ % 3;
    say(again[p.k][action]);
    p.hit = t;
    burst(p.x, p.y - p.r, p.k === 1 ? '#ff8b38' : tone(p), 22);
    Chimes.trick(p.k, p.note, action);
  }
  function celebrate() {
    if (!worlds.length) spawn(Tracks.oval(0.5, 0.52, 0.35, 0.21, 0.17), next++ % 6);
    concert = t;
    beat = -1;
    for (const p of worlds) p.solo = null;
    say(['The sun is conducting!', 'Słońce dyryguje!'], 7.65);
    burst(w * 0.5, h * 0.515, '#ffb343', 40);
    Chimes.note(0, 0.18);
  }
  function gift() {
    Chimes.wake();
    lastAction = t;
    const i = giftNo++;
    if (i % 2 === 0 || !worlds.length) spawn(Tracks.petal(floor(i / 2) % 4));
    else guests.visit(t, w, h, u, { x: w * (i % 4 === 1 ? 0.26 : 0.74), y: h * 0.53 });
  }
  function ring(b, x) {
    b.hit = t;
    b.tilt = x < b.x ? -1 : 1;
    const key = [3, 6, 8, 10][b.i];
    Chimes.note(key, 0.17, 0, 0, 0, (b.x / w) * 2 - 1);
    burst(b.x, b.y, '#ffec8b', 9);
    b.played = true;
    if (bells.every((b) => b.played)) {
      for (const bell of bells) bell.played = false;
      guests.visit(t, w, h, u, { x: w * 0.75, y: h * 0.68 });
      say(['Someone heard the bells!', 'Ktoś usłyszał dzwonki!']);
    }
  }
  function bellAt(x, y) {
    return bells.find(
      (b) =>
        hypot(b.x - x, b.y - y) < max(20, 18 * b.size) ||
        (y < b.y && Math.abs(x - b.base - ((b.x - b.base) * y) / b.y) < 10)
    );
  }
  function reset() {
    Chimes.wake();
    const empty = !worlds.length;
    concert = -20;
    joints = [];
    bridges = [];
    particles = [];
    pointer = null;
    focus = null;
    zoom = 0;
    worlds.forEach((p, i) => {
      burst(p.x, p.y, tone(p), 12);
      Chimes.note(8 - i, 0.12, i * 0.08, p.k);
    });
    bells = Case.hang(w, h, u);
    worlds = [];
    next = 0;
    lastAction = t;
    say(hint, 10);
    guests.reset(t);
    tempo = 1;
    giftNo = 0;
    duets = 0;
    tint = 0;
    $('sky').style.filter = '';
    for (const s of stars) delete s.struck;
    if (empty) {
      initial();
      worlds.forEach((p, i) => {
        p.born = t;
        Chimes.note(p.note, 0.11, i * 0.15, p.k);
      });
    }
  }
  function mute() {
    Chimes.toggle(!Chimes.enabled);
    keep('quiet', Chimes.enabled ? '0' : '1');
    language();
    Chimes.note(6);
  }
  $('sound').onclick = mute;
  $('gift').onclick = gift;
  $('reset').onclick = reset;
  $('lang').onclick = () => {
    pl = !pl;
    keep('lang', pl ? 'pl' : 'en');
    language();
    Chimes.wake();
    Chimes.note(8, 0.1);
  };
  function locate(e) {
    const b = surface.getBoundingClientRect();
    return { x: min(w - 2, max(2, e.clientX - b.left)), y: min(h - 2, max(2, e.clientY - b.top)) };
  }
  function hit(x, y) {
    const visitor = guests.target(x, y, u);
    if (visitor) return { guest: visitor };
    if (focus && t - focus.hit < 1.6 && hypot(x - focus.x, y - focus.y) < focus.r * focus.depth * 1.15)
      return focus;
    for (let i = worlds.length - 1; i >= 0; i--) {
      const p = worlds[i];
      const r = p.r * p.depth;
      if (hypot(p.x - x, p.y - y) < r + 4 || (Math.abs(p.x - x) < r * 0.75 && p.y > y && p.y - y < 2.1 * r))
        return p;
      const m = p.passenger;
      if (m && hypot(m.x - x, m.y - y) < max(18, m.r * 1.5)) return { moon: p };
    }
    if (hypot(x - w * 0.5, y - h * 0.515) < 83 * u) return 'sun';
    const dx = min(x, w - x),
      dy = min(y, h - y);
    if (dx < 35 * u && dy < 35 * u) return 'gem';
    if (dx < 34 * u && Math.abs(y - h * 0.5) < 47 * u) return 'key';
    if ((Math.abs(x - 0.5 * w) < 100 * u && y < 41 * u) || (h - y < (143 - (dx / u) * 0.38) * u && dx < 290 * u))
      return 'cloud';
    if (Math.abs(x - 0.5 * w) < 140 * u && h - y < max(39 * u, 33)) return 'caption';
    const bell = bellAt(x, y);
    if (bell) return { bell };
    const j = joints.find((j) => hypot(j.x - x, j.y - y) < max(12, 10 * u));
    if (j) return { j };
    for (const planet of worlds) {
      const pin = planet.pins.find((q) => hypot(q.x - x, q.y - y) < max(7, 6 * u));
      if (pin) return { planet, pin };
    }
    const s = stars.find((s) => hypot(s.x - x, s.y - y) < max(13, s.r * 1.25));
    if (s) return { star: s };
  }
  surface.onpointerdown = (e) => {
    if (pointer || e.button !== 0) return;
    Chimes.wake();
    surface.setPointerCapture(e.pointerId);
    const { x, y } = locate(e);
    lastAction = t;
    const target = hit(x, y);
    pointer = {
      id: e.pointerId,
      x,
      y,
      born: t,
      target,
      pts: [[x / w, y / h]],
      times: [e.timeStamp],
      length: 0,
      stamp: -1,
      drawing: false,
      holding: false,
      startX: x,
      startY: y
    };
    if (target?.wire) {
      if (target !== focus) zoom = 0;
      focus = target;
    }
  };
  function sample(e) {
    const { x, y } = locate(e);
    mouseX = x;
    const m = pointer;
    if (!m || m.holding || e.pointerId !== m.id) return;
    if (!m.drawing && hypot(x - m.startX, y - m.startY) > max(9, 10 * u)) m.drawing = true;
    const d = hypot(x - m.x, y - m.y);
    if (d < 2) return;
    if (m.pts.length > 1200) {
      // A very long scribble still reaches the fingertip. Thin out the
      // earlier samples in pairs, keeping both ends and their timing.
      const keepEven = (_, i) => i % 2 === 0;
      m.pts = m.pts.filter(keepEven);
      m.times = m.times.filter(keepEven);
      m.length = Tracks.wire(m.pts, w, h).pts[m.pts.length - 1].d;
    }
    m.x = x;
    m.y = y;
    m.length += d;
    m.pts.push([x / w, y / h]);
    m.times.push(e.timeStamp);
    const bell = bellAt(x, y);
    if (bell && m.drawing && t - bell.hit > 0.2) ring(bell, x);
    if (m.drawing && t - m.stamp > 0.1) {
      m.stamp = t;
      Chimes.note(floor(11 - (y / h) * 8), 0.065, 0, next % 6);
      burst(x, y, '#ffe693', 2);
    }
  }
  surface.onpointermove = (e) => {
    if (pointer && e.getCoalescedEvents) for (const point of e.getCoalescedEvents()) sample(point);
    sample(e);
  };
  surface.onpointerup = (e) => {
    const m = pointer;
    if (!m || e.pointerId !== m.id) return;
    sample(e);
    pointer = null;
    lastAction = t;
    if (m.holding) return;
    if (m.drawing) {
      const pts = Tracks.close(m.pts, w, h);
      const line = Tracks.wire(pts, w, h);
      spawn(pts, next++ % 6, m.length / line.length, false, m.times);
    } else tap(m);
  };
  function tap({ target, x, y }) {
    if (target === 'sun') celebrate();
    else if (target?.wire) prank(target);
    else if (target?.bell) ring(target.bell, x);
    else if (target?.pin) {
      const { pin, planet } = target;
      pin.last = planet.blink = t;
      Chimes.note(pin.key, 0.19, 0, planet.k, 0, (x / w) * 2 - 1);
      burst(pin.x, pin.y, tone(planet), 11);
    } else if (target?.moon) {
      const p = target.moon;
      p.wave = t;
      say(['A little moon loops the loop!', 'Księżyc fika koziołka!']);
      burst(x, y, '#ffc079', 14, 1);
      Chimes.note(p.note + 2, 0.16, 0, 3, -0.56);
      Chimes.note(p.note + 4, 0.15, 0.22, 3, -0.41);
    } else if (target?.guest) guests.touch(target.guest, t, w, h, u);
    else if (target === 'key') {
      const rate = x < w / 2 ? 0.46 : 1.75;
      tempo = tempo === rate ? 1 : rate;
      say(
        tempo === 1
          ? ['Just right', 'W sam raz']
          : tempo > 1
            ? ['A little quicker!', 'Żwawiej!']
            : ['Soft and slow', 'Powolutku']
      );
      [3, 5, 7].forEach((n, i) => Chimes.note(n, 0.11, (i * 0.15) / tempo, 1));
      burst(x, y, '#ffc156', 17);
    } else if (target === 'gem') {
      tint = (tint + 1) % 4;
      $('sky').style.filter = 'hue-rotate(' + [0, 51, -42, 116][tint] + 'deg)';
      say(
        [
          ['Midnight blue', 'Granatowa noc'],
          ['Violet hour', 'Fioletowa godzina'],
          ['Sea of stars', 'Morze gwiazd'],
          ['A splash of cherry', 'Wiśniowy plusk']
        ][tint]
      );
      burst(x, y, '#8fefff', 28);
      Chimes.note(6 + tint);
    } else if (target === 'cloud') guests.visit(t, w, h, u, { x, y });
    else if (target === 'caption') {
      if (words === hint) spawn(Tracks.petal(0));
      else if (words[0].includes('sun')) celebrate();
      else if (focus && worlds.includes(focus)) prank(focus);
      else gift();
    } else if (target?.j) {
      const j = target.j;
      meet(j.a, j.b, j.x, j.y, true);
      j.lit = t;
    } else {
      const p = spawn(Tracks.through(x / w, y / h, next));
      if (target?.star) {
        const s = target.star;
        s.struck = t;
        p.prize = s.i % 3;
        p.prizeAt = t;
        for (let i = 0; i < 4; i++) Chimes.note(p.note + i, 0.095, 0.15 + i * 0.092, 4);
      }
    }
  }
  surface.onlostpointercapture = surface.onpointercancel = (e) => {
    if (pointer?.id === e.pointerId) pointer = null;
  };
  surface.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'KeyS') gift();
    if (e.code === 'KeyM') mute();
    if (e.code === 'KeyR') reset();
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      Chimes.wake();
      celebrate();
    }
  });

  function meet(a, b, x, y, invited = false) {
    if (!invited && t - max(a.hello, b.hello) < 4) return;
    a.hello = b.hello = t;
    const type = duets++ % 3;
    let message;
    if (type === 0) {
      const p = a.moon ? b : a;
      p.moon = true;
      message = ['A moon has come along!', 'Księżyc leci z nami!'];
    } else {
      a.prizeAt = b.prizeAt = t;
      a.prize = b.prize = type;
      message =
        type === 1
          ? ['A bridge of bubbles', 'Most z baniek']
          : ['Two garlands of flowers', 'Dwa wianki z kwiatów'];
    }
    a.friend = b.x;
    b.friend = a.x;
    bridges.push({ a, b, born: t, type });
    burst(x, y, '#ffcf6d', 12, 1);
    Chimes.note(a.note, 0.083, 0, a.k);
    Chimes.note(b.note, 0.086, 0.2, b.k);
    if (invited || t > until) say(message);
  }
  function step(dt, party) {
    // A held planet becomes a magnifying glass. A child can keep a
    // finger still and watch the three little performances in succession.
    if (
      pointer &&
      !pointer.drawing &&
      focus &&
      pointer.target === focus &&
      t - pointer.born > 0.38 &&
      (!pointer.holding || t - focus.hit > 2.65)
    ) {
      pointer.holding = true;
      prank(focus);
    }
    zoom = min(1, max(0, zoom + dt * (pointer?.holding ? 3.7 : -4.8)));
    const elapsed = t - concert;
    guests.tick(t, dt, w, h, u, party > 0 || zoom > 0 || !!pointer);
    if (elapsed >= 0 && elapsed < 8 && floor(elapsed * 4) > beat && worlds.length) {
      beat = floor(elapsed * 4);
      // Round robin through the children's drawings, one new pin each
      // time a player comes round. Follow the last four with a low answer.
      const p = worlds[beat % worlds.length],
        round = floor(beat / worlds.length);
      const q = p.pins[(round + p.hits) % p.pins.length];
      Chimes.note(q.key, 0.155, 0, p.k, 0, (q.x / w) * 2 - 1);
      if (beat % 4 === 0) Chimes.note(q.key - 7, 0.18, 0, 5);
      if (bells.length && beat % 2 === 0) bells[(beat / 2) % 4].hit = t;
      if (beat % 8 === 7) Chimes.note(q.key + 2, 0.095, 0.123, p.k);
      if (beat === 30) [0, 2, 4, 5].forEach((key, i) => Chimes.note(key, 0.125, i * 0.115, 0));
      p.solo = { x: q.x, y: q.y, at: elapsed };
      p.blink = q.last = t;
      burst(q.x, q.y, tone(p), beat < 26 ? 6 : 23);
      if (beat === 30) say(['You made the sky sing', 'Niebo śpiewa dla ciebie']);
    }
    for (const p of worlds) {
      if (t - p.hit < 2.2) p.spin += dt * 6 * (1 - (t - p.hit) / 2.2);
      const still = pointer?.target === p && !pointer.drawing;
      const speed = still ? 0 : t - p.hit < 1.55 ? 0.105 : t - p.hello < 1.1 ? 0.39 : 1;
      p.delta = (dt / p.period) * speed * (1 + party * 0.85) * tempo;
      p.phase = Tracks.wrap(p.phase + p.delta);
      Object.assign(p, p.wire.at(p.phase));
      for (const pin of p.pins) {
        if (Tracks.wrap(p.phase - pin.phase) < p.delta && !party && !pointer?.holding) {
          pin.last = t;
          if (t - p.blink > 0.27) {
            Chimes.note(pin.key, worlds.length > 5 ? 0.067 : 0.093, 0, p.k, 0, (pin.x / w) * 2 - 1);
            p.blink = t;
          }
        }
      }
    }
    for (const j of joints) {
      const { a, b, x, y, ta, tb } = j;
      const first = Tracks.wrap(a.phase - ta) < a.delta,
        second = Tracks.wrap(b.phase - tb) < b.delta;
      if (first || second) {
        const arrive = first ? a : b;
        if ((first && second) || (j.last && j.last !== arrive && t - j.lit < 3.6)) meet(a, b, x, y);
        j.lit = t;
        j.last = arrive;
      }
    }
    // Keep every centre exactly on its own wire. A receding planet
    // becomes a little smaller when a closer one passes in front.
    const size = 1 - 0.042 * max(0, worlds.length - 4);
    for (let i = 0; i < worlds.length; i++) {
      const p = worlds[i];
      let depth = size;
      for (let j = i + 1; j < worlds.length; j++) {
        const b = worlds[j],
          d = hypot(p.x - b.x, p.y - b.y);
        depth = min(depth, size * (0.77 + 0.23 * min(1, d / (p.r + b.r))));
      }
      p.depth += (depth - p.depth) * (1 - Math.exp(-dt * 5));
    }
    bridges = bridges.filter((b) => t - b.born < 2.5);
    particles = particles.filter((p) => t - p.born < p.life);
    if (t > until)
      say(
        !worlds.length
          ? hint
          : [
              hint,
              ['Tap the sun to play together', 'Dotknij słońca i zagrajmy'],
              ['Hold a planet to peek inside', 'Przytrzymaj planetę i zerknij']
            ][floor(t / 7) % 3],
        7
      );
  }

  function orbit(p, party) {
    const c = tone(p);
    g.save();
    g.strokeStyle = c;
    g.globalAlpha = (worlds.length > 5 ? 0.31 : 0.62) + party * 0.19;
    g.lineWidth = max(1.1, 1.7 * u);
    g.stroke(p.track);
    g.lineWidth = u * 6;
    g.globalAlpha = 0.064;
    g.stroke(p.track);
    g.globalAlpha = 0.7;
    const n = min(88, max(10, floor(p.wire.length / (23 * u))));
    for (let i = 0; i < n; i++) {
      const q = p.wire.at(i / n);
      disk(g, q.x, q.y, (i % 4 ? 1.18 : 2.05) * u, '#ffe6a3');
    }
    for (const pin of p.pins) {
      const strike = max(0, 1 - (t - (pin.last ?? -10)) / 0.82);
      g.globalAlpha = 0.92;
      if (strike) {
        glow(g, pin.x, pin.y, 45 * u, c, strike * 0.7);
        star(g, pin.x, pin.y, 24 * strike * u, '#fff6b8', t);
      }
      disk(g, pin.x, pin.y, (2.75 + 2 * strike) * u, c, '#fff2bb', u);
    }
    for (let i = 1; i <= 27; i++) {
      const q = p.wire.at(p.phase - (i * 6 * u) / p.wire.length);
      g.globalAlpha = (28 - i) / 27;
      disk(g, q.x, q.y, (4.2 - i * 0.115) * u, c);
      if (i % 5 === 0) star(g, q.x, q.y, 8 * u, '#fff291');
    }
    g.restore();
  }

  function draw(party) {
    g.clearRect(0, 0, w, h);
    for (const s of stars) {
      star(g, s.x, s.y, s.r * (0.81 + 0.29 * sin(t * 1.6 + s.i)), s.c);
      if (t - s.struck < 2.8) {
        const age = t - s.struck;
        put(g, s.x, s.y, u * min(1, age * 3), age * 0.36);
        g.globalAlpha = min(1, 2.8 - age);
        for (let i = 0; i < 7; i++) {
          const a = (tau * i) / 7,
            b = a + (tau * 3) / 7;
          line(g, [70 * cos(a), 70 * sin(a), 70 * cos(b), 70 * sin(b)], '#ffe7949e', 1.25);
          star(g, 70 * cos(a), 70 * sin(a), 10, '#fffba5', a);
        }
        g.restore();
      }
    }
    for (const bell of bells) Case.chime(g, bell, t, party);
    Concert.sky(g, worlds, t - concert, w, h, u);
    for (const p of worlds) orbit(p, party);
    for (const j of joints) {
      const lit = t - j.lit < 3.6;
      const size = worlds.length > 5 ? 0.74 : 1;
      if (lit) glow(g, j.x, j.y, 25 * u * size, '#ffbc4c', 0.61);
      star(g, j.x, j.y, (lit ? 14 : 7) * u * size, '#ffe398', t * 0.34);
    }
    for (const { a, b, born, type } of bridges) {
      const f = sin(((t - born) / 2.5) * Math.PI);
      g.save();
      g.globalAlpha = f;
      const y = min(a.y, b.y) - 94 * u;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.quadraticCurveTo((a.x + b.x) * 0.5, y + i * 9 * u, b.x, b.y);
        g.lineWidth = 2.2 * u;
        g.strokeStyle = ['#ff9174', '#fff4ab', '#63fff2'][i];
        g.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const q = max(0, min(1, (t - born) * 0.58 - i * 0.17)),
          m = 1 - q;
        const x = a.x * m + b.x * q,
          height = a.y * m * m + 2 * m * q * y + b.y * q * q;
        if (type === 1) disk(g, x, height, 8 * u, '#7cdaff6e', '#adfffc', 1.4 * u);
        else if (type === 2) Worlds.flower(g, x, height, 10 * u, t + i, i % 2 ? '#ff8fd8' : '#fff4bf');
        else if (!i) Worlds.moon(g, x, height, 13 * u, t);
        else star(g, x, height, 10 * f * u, '#fff5b9', t);
      }
      g.restore();
    }
    Worlds.sun(g, w * 0.5, h * 0.515, u * 52, t, party, (mouseX / w) * 2 - 1);
    for (const p of worlds) {
      if (p === focus && zoom > 0) continue;
      if (t - p.blink < 0.6) glow(g, p.x, p.y, 110 * u, tone(p), 0.42 * (1 - (t - p.blink) / 0.6));
      Worlds.draw(g, p, t, Math.tanh(((t - p.hello < 1.6 ? p.friend : mouseX) - p.x) / 150), party);
    }
    for (const p of particles) {
      const a = t - p.born,
        s = 1 - a / p.life;
      const x = p.x + p.vx * a,
        y = p.y + p.vy * a + 53 * u * a * a;
      if (p.shape) {
        put(g, x, y, p.r * s);
        path(g, 'M0 1 C-2 -1 -1 -1.6 0 -.5 C1 -1.6 2 -1 0 1', '#ff87a1');
        g.restore();
      } else star(g, x, y, p.r * s, p.c, a * 3);
    }
    guests.draw(g, t, u);
    // When the child pauses, a shooting star shows the drawing gesture.
    const demo = ((t - lastAction) % 23) - (worlds.length ? 4.5 : 1);
    if (!pointer && demo > 0 && demo < 3.8 && !party && !zoom) {
      const f = min(1, demo / 2.5);
      g.save();
      g.globalAlpha = min(0.82, demo * 3, 3.8 - demo);
      g.setLineDash([6 * u, 8 * u]);
      g.beginPath();
      for (const p of guide.pts) if (p.d <= guide.length * f) g.lineTo(p.x, p.y);
      g.lineWidth = max(2 * u, 1.8);
      g.strokeStyle = '#fff7bd';
      g.stroke();
      const p = guide.at(f);
      glow(g, p.x, p.y, 31 * u, '#ffb938');
      star(g, p.x, p.y, 21 * u, '#fff4be', demo * 3);
      g.restore();
    }
    if (zoom && focus) {
      const z = zoom * zoom * (3 - 2 * zoom),
        r = focus.r;
      const radius = min(r * 2.7, w * 0.195, h * 0.145);
      const x = focus.x + (w * 0.5 - focus.x) * z,
        y = focus.y + (h * 0.555 - focus.y) * z;
      g.fillStyle = 'rgba(4,8,31,' + 0.65 * z + ')';
      g.fillRect(0, 0, w, h);
      const size = r + (radius - r) * z;
      g.save();
      g.globalAlpha = z;
      disk(g, x, y - size * 0.5, size * 2.44, '#191b4233', '#ffa74b', u);
      disk(g, x, y - size * 0.5, size * 2.39, null, '#ffecaa88', u * 2);
      for (let i = 0; i < 32; i++) {
        const a = t * 0.22 + (i * tau) / 32;
        star(
          g,
          x + cos(a) * size * 2.39,
          y - size * 0.5 + sin(a) * size * 2.39,
          (i % 4 ? 4 : 11) * u,
          '#ffe19b',
          a
        );
      }
      g.restore();
      Worlds.draw(g, { ...focus, x, y, r: size, depth: 1 }, t, 0, party);
    }
    if (pointer && !pointer.holding) {
      g.beginPath();
      for (const [x, y] of pointer.pts) g.lineTo(x * w, y * h);
      g.strokeStyle = '#ffae4d57';
      g.lineWidth = 10 * u;
      g.stroke();
      g.strokeStyle = '#fff0ab';
      g.lineWidth = 3 * u;
      g.stroke();
      glow(g, pointer.x, pointer.y, 32 * u, '#ffae43');
      star(g, pointer.x, pointer.y, 17 * u, '#fffac9');
    }
  }
  let last = 0;
  function tick(now) {
    if (now - last < 15) {
      requestAnimationFrame(tick);
      return;
    }
    const dt = min(0.08, (now - last) / 1000);
    last = now;
    t += dt;
    const party = max(0, min(1, (t - concert) * 2, 8.5 - (t - concert)));
    step(dt, party);
    draw(party);
    requestAnimationFrame(tick);
  }
  language();
  resize();
  initial();
  draw(0);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Chimes.nap();
    else {
      last = performance.now();
      if (Chimes.started) Chimes.wake();
    }
  });
  requestAnimationFrame(tick);
})();
