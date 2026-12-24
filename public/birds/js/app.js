/* The reading room: routing between the sheet of plates and a single plate,
   playing songs, drawing sonograms and maps, and running the dawn chorus. */
(function () {
  const FG = window.FG;
  const PER_VOLUME = 12, MAX_PLATE = 9999999;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = (n) => n.toLocaleString('en-GB');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const stillness = matchMedia('(prefers-reduced-motion: reduce)');

  const view = { index: $('#view-index'), plate: $('#view-plate') };
  let route = { kind: 'volume', n: 1 };

  /* ---------- the eggshell the page is printed on ---------- */

  function speckle() {
    const S = 520, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d'), r = FG.rng('eggshell');
    for (let i = 0; i < 240; i++) {
      const blotch = r.chance(0.08);
      const px = r.range(0, S), py = r.range(0, S);
      const rx = blotch ? r.range(3, 6.5) : r.range(0.5, 2.3), ry = rx * r.range(0.55, 1), turn = r.range(0, Math.PI);
      x.fillStyle = `rgba(92, 60, 34, ${blotch ? r.range(0.04, 0.09) : r.range(0.07, 0.26)})`;
      /* draw each fleck on all nine neighbours so the tile repeats seamlessly */
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        x.beginPath();
        x.ellipse(px + ox, py + oy, rx, ry, turn, 0, Math.PI * 2);
        x.fill();
      }
    }
    document.documentElement.style.setProperty('--speckle', `url(${c.toDataURL('image/png')})`);
  }

  /* ---------- sound ---------- */

  let ctx = null, bus = null;
  const sampleCache = new Map(), bufferCache = new Map();

  function remember(cache, key, make, limit) {
    if (!cache.has(key)) {
      if (cache.size >= limit) cache.delete(cache.keys().next().value);
      cache.set(key, make());
    }
    return cache.get(key);
  }
  const samplesFor = (n) => remember(sampleCache, n, () => FG.synth(FG.profile(n).song, FG.SAMPLE_RATE), 40);

  /* A woodland clearing, more or less: filtered noise dying away. */
  function impulse() {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.9);
    const buf = ctx.createBuffer(2, len, sr), r = FG.rng('clearing');
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let soft = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        soft += (r() * 2 - 1 - soft) * 0.35;
        d[i] = soft * Math.pow(1 - i / len, 2.2) * Math.exp(-t * 2.6) * Math.min(1, t / 0.012);
      }
    }
    return buf;
  }

  /* Must be called from a click: browsers only start audio on a gesture. */
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const out = ctx.createGain();
      out.gain.value = 0.85;
      out.connect(ctx.destination);
      const verb = ctx.createConvolver();
      verb.buffer = impulse();
      const wet = ctx.createGain();
      wet.gain.value = 0.3;
      verb.connect(wet);
      wet.connect(out);
      bus = { out, verb };
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function bufferFor(n) {
    return remember(bufferCache, n, () => {
      const samples = samplesFor(n);
      const b = ctx.createBuffer(1, samples.length, FG.SAMPLE_RATE);
      b.getChannelData(0).set(samples);
      return b;
    }, 40);
  }

  /* Ears are sharpest around 3 to 5 kHz, where small birds sing, so high
     voices are turned down and low ones up. */
  function loudness(song) {
    const octaves = Math.log2(clamp(song.base, 700, 6500) / 700) / Math.log2(6500 / 700);
    return 0.95 - 0.5 * octaves;
  }

  /* `near` is 0..1: a distant bird is quieter, but its echo is not, so it
     sounds further off rather than merely fainter. */
  function voice(n, when, o) {
    const near = o.near == null ? 1 : o.near;
    const level = loudness(FG.profile(n).song) * (0.3 + 0.7 * near);
    const src = ctx.createBufferSource();
    src.buffer = bufferFor(n);
    src.playbackRate.value = o.rate || 1;
    const gain = ctx.createGain();
    gain.gain.value = 1;
    src.connect(gain);
    let tail = gain;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = o.pan || 0;
      gain.connect(pan);
      tail = pan;
    }
    const dry = ctx.createGain(), send = ctx.createGain();
    dry.gain.value = level;
    send.gain.value = level * (1.6 - 0.9 * near);
    tail.connect(dry); dry.connect(bus.out);
    tail.connect(send); send.connect(bus.verb);
    src.start(when);
    return { src, gain };
  }

  function hush(v) {
    try {
      v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      v.src.stop(ctx.currentTime + 0.25);
    } catch (e) { /* already stopped */ }
  }

  /* ---------- singers: anything currently opening its bill ---------- */

  const singers = new Set();
  let frame = 0;

  function setGape(svg, open) {
    const up = svg.querySelector('.fg-mand-up'), lo = svg.querySelector('.fg-mand-lo');
    if (!up || !lo) return;
    if (open < 0.01) {
      up.removeAttribute('transform');
      lo.removeAttribute('transform');
      return;
    }
    const max = Number(svg.dataset.gape) || 18, pivot = up.dataset.pivot;
    up.setAttribute('transform', `rotate(${(-open * max * 0.3).toFixed(2)} ${pivot})`);
    lo.setAttribute('transform', `rotate(${(open * max * 0.7).toFixed(2)} ${pivot})`);
  }

  function retire(s, natural) {
    singers.delete(s);
    setGape(s.svg, 0);
    s.host.classList.remove('is-singing', 'is-playing');
    if (s.head) s.head.style.left = '0%';
    if (!natural) hush(s.voice);
    if (s.done) s.done(natural);
  }

  function tick() {
    frame = 0;
    const t = ctx.currentTime;
    for (const s of [...singers]) {
      const pos = (t - s.startAt) * s.rate; // seconds into the song
      if (pos > s.total + 0.05) { retire(s, true); continue; }
      const target = pos < 0 ? 0 : FG.gape(s.song, pos);
      s.open += (target - s.open) * 0.5;
      if (!stillness.matches) setGape(s.svg, s.open);
      if (s.head) s.head.style.left = clamp(pos / s.total, 0, 1) * 100 + '%';
    }
    if (singers.size) frame = requestAnimationFrame(tick);
  }

  function sing(n, host, o) {
    if (ctx.state !== 'running') return null; // sound has not been allowed to start
    const song = FG.profile(n).song;
    const startAt = ctx.currentTime + 0.07;
    const s = {
      n, host, svg: $('.fg-bird', host), song, startAt, open: 0,
      rate: o.rate || 1, total: song.dur + 0.05, head: o.head || null, done: o.done || null,
      voice: voice(n, startAt, o),
    };
    host.classList.add('is-singing');
    singers.add(s);
    if (!frame) frame = requestAnimationFrame(tick);
    return s;
  }

  /* ---------- the dawn chorus ---------- */

  let chorus = null;

  function later(fn, ms) {
    const id = setTimeout(() => {
      if (!chorus) return;
      chorus.timers.delete(id);
      fn();
    }, ms);
    chorus.timers.add(id);
  }

  function startChorus() {
    try { audio(); } catch (e) { return; }
    stopAll();
    chorus = { timers: new Set() };
    const cards = [...view.index.querySelectorAll('.card')].sort(() => Math.random() - 0.5);
    cards.forEach((card, i) => {
      const n = Number(card.dataset.n);
      /* each bird keeps its own distance and a slightly personal pitch */
      const own = { near: rand(0.15, 0.9), rate: rand(0.97, 1.03) };
      const turn = () => {
        const box = card.getBoundingClientRect();
        const pan = clamp(((box.left + box.width / 2) / window.innerWidth) * 2 - 1, -1, 1) * 0.85;
        const s = sing(n, card, { ...own, pan, done: (natural) => { if (natural && chorus) later(turn, rand(3000, 11000)); } });
        if (!s) later(turn, 400);
      };
      /* one bird starts; the rest join a few at a time, as at first light */
      later(turn, i === 0 ? 120 : 600 + i * rand(900, 1600));
    });
    chorusButton(true);
  }

  function stopChorus() {
    if (!chorus) return;
    for (const id of chorus.timers) clearTimeout(id);
    chorus = null;
    for (const s of [...singers]) retire(s, false);
    chorusButton(false);
  }

  function chorusButton(on) {
    const b = $('#chorus');
    if (!b) return;
    b.innerHTML = on ? '<span class="sq"></span>Stop the chorus' : '<span class="tri"></span>Start the dawn chorus';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function stopAll() {
    if (chorus) stopChorus();
    for (const s of [...singers]) retire(s, false);
  }

  /* ---------- the sheet of twelve ---------- */

  function renderIndex(vol) {
    const first = (vol - 1) * PER_VOLUME + 1, lastVol = Math.ceil(MAX_PLATE / PER_VOLUME);
    let cards = '';
    for (let n = first; n < first + PER_VOLUME && n <= MAX_PLATE; n++) {
      const p = FG.profile(n);
      cards +=
        `<li><a class="card" href="#plate-${n}" data-n="${n}">` +
        `<span class="card-no label">${fmt(n)}</span>${FG.draw(p.g)}` +
        `<span class="card-text"><span class="card-name display">${esc(p.common)}</span>` +
        `<span class="card-latin">${esc(p.genus)} ${esc(p.species)}</span></span></a></li>`;
    }
    view.index.innerHTML =
      `<div class="sheet-head">` +
      `<h2 class="display" id="sheet-title">Volume ${fmt(vol)}<span>Plates ${fmt(first)} to ${fmt(Math.min(MAX_PLATE, first + PER_VOLUME - 1))}</span></h2>` +
      `<div class="sheet-tools">` +
      `<button class="btn btn-yolk" type="button" id="chorus" aria-pressed="false"><span class="tri"></span>Start the dawn chorus</button>` +
      `<a class="btn" ${vol > 1 ? `href="#volume-${vol - 1}"` : 'aria-disabled="true"'}>Previous volume</a>` +
      `<a class="btn" ${vol < lastVol ? `href="#volume-${vol + 1}"` : 'aria-disabled="true"'}>Next volume</a>` +
      `</div></div><ol class="sheet">${cards}</ol>`;
    $('#chorus').addEventListener('click', () => (chorus ? stopChorus() : startChorus()));
  }

  /* ---------- a single plate ---------- */

  const STATUS = [
    ['EX', 'Extinct'], ['EW', 'Extinct in the wild'], ['CR', 'Critically endangered'], ['EN', 'Endangered'],
    ['VU', 'Vulnerable'], ['NT', 'Near threatened'], ['LC', 'Least concern'], ['NE', 'Never existed'],
  ];
  const POSES = {
    perch: 'Adult, perched.', hover: 'Adult at a flower.', swim: 'Adult on the water.',
    wade: 'Adult, wading.', stand: 'Adult on open ground.',
  };

  function renderPlate(n) {
    const p = FG.profile(n), g = p.g, song = p.song, t = p.text;
    const vol = Math.ceil(n / PER_VOLUME), total = song.dur + 0.05;
    const step = total > 4 ? 1 : 0.5;
    let ticks = '';
    for (let s = 0; s <= total - 0.12; s += step) ticks += `<span style="left:${((s / total) * 100).toFixed(2)}%">${s === 0 ? '0 s' : s}</span>`;
    const labels = FG.MAP.LABELS.map((l) =>
      `<span${l.peak ? ' class="peak"' : ''} style="left:${((l.x / FG.MAP.WORLD_W) * 100).toFixed(1)}%;top:${(l.y * 100).toFixed(1)}%">${esc(l.name)}</span>`).join('');
    const chips = STATUS.map(([code, word]) =>
      `<li${code === 'NE' ? ' class="is-it"' : ''}><abbr title="${word}">${code}</abbr></li>`).join('');
    const similar = p.similar
      ? `<p class="similar">Similar species: <a href="#plate-${p.similar}">${esc(FG.profile(p.similar).common)}</a> (plate ${fmt(p.similar)}), ${esc(t.similarQuip)}.</p>`
      : '';

    view.plate.innerHTML =
      `<nav class="plate-nav" aria-label="Plates">` +
      `<a class="btn" href="#volume-${vol}">All of volume ${fmt(vol)}</a><div>` +
      `<a class="btn" ${n > 1 ? `href="#plate-${n - 1}"` : 'aria-disabled="true"'}>Previous plate</a>` +
      `<a class="btn" ${n < MAX_PLATE ? `href="#plate-${n + 1}"` : 'aria-disabled="true"'}>Next plate</a>` +
      `</div></nav>` +
      `<div class="plate">` +
      `<header class="plate-head"><p class="label">Plate ${fmt(n)} · ${esc(p.family.en)} (${esc(p.family.la)})</p>` +
      `<h2 class="display">${esc(p.common)}</h2>` +
      `<p class="binomial"><i>${esc(p.genus)} ${esc(p.species)}</i> <span>${esc(p.authority)}</span></p></header>` +

      /* figures: on a wide screen these form the left column; on a narrow
         one the CSS interleaves them with the notes they illustrate */
      `<div class="plate-figures">` +
      `<figure class="fig-bird"><div class="plate-card" id="plate-card">${FG.draw(g)}</div>` +
      `<figcaption><b>Fig. 1</b>${POSES[g.stance]} Not to scale, or to anything.</figcaption></figure>` +
      `<figure class="fig-song" id="sono"><div class="sono-bar">` +
      `<button class="btn btn-yolk" type="button" id="sing" aria-pressed="false"><span class="tri"></span>Play the song</button>` +
      `<span class="label">${song.dur.toFixed(1)} seconds</span></div>` +
      `<div class="sono-plot"><div class="sono-y"><span>${song.fmax / 1000} kHz</span><span>${song.fmax / 2000}</span><span>0</span></div>` +
      `<div class="sono-frame"><canvas id="sono-canvas" role="img" aria-label="Sonogram of the song: ${esc(t.voice.phon)}"></canvas><div class="sono-head" id="sono-head"></div></div>` +
      `<div class="sono-x">${ticks}</div></div>` +
      `<figcaption><b>Fig. 2</b>Sonogram: pitch against time, measured from the same sound the button plays.</figcaption></figure>` +
      `<figure class="fig-map"><div class="map-frame"><canvas id="map" role="img" aria-label="Map of the Conjecture Isles with this bird’s range shaded"></canvas>${labels}</div>` +
      `<figcaption><b>Fig. 3</b>The Conjecture Isles, with this bird’s range in yolk. Scale uncertain.</figcaption></figure>` +
      `</div>` +

      `<div class="plate-text">` +
      `<dl class="stats">` +
      `<div><dt class="label">Length</dt><dd>${p.stats.length}</dd></div>` +
      `<div><dt class="label">Wingspan</dt><dd>${p.stats.wingspan}</dd></div>` +
      `<div><dt class="label">Weight</dt><dd>${p.stats.mass}<small>${esc(p.stats.massLike)}</small></dd></div>` +
      `<div><dt class="label">Clutch</dt><dd>${p.stats.clutch}<small>${p.stats.clutch === '1' ? 'egg' : 'eggs'}</small></dd></div>` +
      `</dl>` +
      `<section class="note note-id"><h3 class="label">Identification</h3><p>${esc(t.id)}</p></section>` +
      `<section class="note note-voice"><h3 class="label">Voice</h3><p>${esc(t.voice.lead)} <span class="phon">${esc(t.voice.phon)}.</span> ${esc(t.voice.rest)}</p></section>` +
      `<section class="note note-habits with-egg"><h3 class="label">Habits</h3><p>${esc(t.habits)}</p>` +
      `<figure class="egg">${FG.drawEgg(p.egg)}<figcaption>Egg</figcaption></figure></section>` +
      `<section class="note note-range"><h3 class="label">Range</h3><p>${esc(t.range)}</p></section>` +
      `<section class="note note-status"><h3 class="label">Status</h3><ul class="scale">${chips}</ul>` +
      `<p>Never existed (NE). ${esc(t.status)}</p></section>` +
      similar +
      `</div></div>`;

    $('#sing').addEventListener('click', () => togglePlateSong(n));
    paintFigures();
  }

  function paintFigures() {
    if (route.kind !== 'plate') return;
    const p = FG.profile(route.n);
    const map = $('#map'), sono = $('#sono-canvas');
    if (map) FG.drawMap(map, p.habitat);
    if (sono) paintSonogram(sono, route.n);
  }

  function paintSonogram(canvas, n) {
    const song = FG.profile(n).song, samples = samplesFor(n);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = clamp(Math.round((canvas.clientWidth || 480) * dpr), 240, 900);
    const H = Math.round((canvas.clientHeight || 148) * dpr);
    canvas.width = W; canvas.height = H;
    const g2 = canvas.getContext('2d', { willReadFrequently: true });
    /* let the canvas resolve the ink token to RGB */
    g2.fillStyle = getComputedStyle(canvas).color;
    g2.fillRect(0, 0, 1, 1);
    const ink = g2.getImageData(0, 0, 1, 1).data;
    const grid = FG.sonogram(samples, FG.SAMPLE_RATE, W, H, song.fmax);
    const img = g2.createImageData(W, H);
    for (let i = 0; i < grid.length; i++) {
      img.data[i * 4] = ink[0];
      img.data[i * 4 + 1] = ink[1];
      img.data[i * 4 + 2] = ink[2];
      img.data[i * 4 + 3] = Math.round(grid[i] * 255);
    }
    g2.putImageData(img, 0, 0);
  }

  function togglePlateSong(n) {
    const button = $('#sing'), figure = $('#sono'), card = $('#plate-card');
    const mine = [...singers].find((s) => s.host === card);
    if (mine) { retire(mine, false); return; }
    try { audio(); } catch (e) { return; }
    stopAll();
    const label = (on) => {
      button.innerHTML = on ? '<span class="sq"></span>Stop' : '<span class="tri"></span>Play the song';
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      figure.classList.toggle('is-playing', on);
    };
    const begin = () => {
      if (!button.isConnected || route.n !== n) return;
      if (sing(n, card, { head: $('#sono-head'), done: () => { if (button.isConnected) label(false); } })) label(true);
    };
    /* the first click also wakes the audio engine, which can take a moment */
    if (ctx.state === 'running') begin();
    else ctx.resume().then(begin, () => {});
  }

  /* ---------- routing ---------- */

  function parse(hash) {
    const m = /^#(plate|volume)-(\d{1,7})$/.exec(hash || '');
    if (!m) return { kind: 'volume', n: 1 };
    const n = Number(m[2]);
    if (m[1] === 'plate') return { kind: 'plate', n: clamp(n, 1, MAX_PLATE) };
    return { kind: 'volume', n: clamp(n, 1, Math.ceil(MAX_PLATE / PER_VOLUME)) };
  }

  function show() {
    stopAll();
    route = parse(location.hash);
    const plate = route.kind === 'plate';
    view.index.hidden = plate;
    view.plate.hidden = !plate;
    document.body.classList.toggle('on-plate', plate);
    if (plate) {
      view.index.innerHTML = '';
      renderPlate(route.n);
    } else {
      view.plate.innerHTML = '';
      renderIndex(route.n);
    }
    window.scrollTo(0, 0);
  }

  function go(hash) {
    if (location.hash === hash) show();
    else location.hash = hash;
  }

  $('#jump').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Math.floor(Number($('#plate-no').value));
    if (n >= 1 && n <= MAX_PLATE) go('#plate-' + n);
  });
  $('#any').addEventListener('click', () => go('#plate-' + (1 + Math.floor(Math.random() * 99999))));

  window.addEventListener('hashchange', show);
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const max = route.kind === 'plate' ? MAX_PLATE : Math.ceil(MAX_PLATE / PER_VOLUME);
    const next = route.n + d;
    if (next >= 1 && next <= max) go(`#${route.kind}-${next}`);
  });

  /* the canvases are painted in theme colours, so repaint when those change */
  let pending = 0;
  const repaint = () => { clearTimeout(pending); pending = setTimeout(paintFigures, 120); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', repaint);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaint);

  /* keep the open plate across a republish */
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ hash: location.hash }));
  function start(saved) {
    speckle();
    if (!location.hash && saved && /^#(plate|volume)-\d{1,7}$/.test(saved.hash || '')) location.hash = saved.hash;
    show();
  }
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});
})();
