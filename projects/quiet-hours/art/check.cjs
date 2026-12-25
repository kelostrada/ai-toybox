// node check.cjs <room>[,room] [--strip]   Runs a flat's stage directions against ten minutes of the real score.
const fs = require('fs'), path = require('path');
const J = path.join(__dirname, '..', '..', '..', 'public', 'quiet-hours', 'js');
const QH = require(path.join(J, 'score.js')); require(path.join(J, 'reader.js')); require(path.join(J, 'puppet.js'));
const src = (id) => fs.readFileSync(path.join(__dirname, 'flats', id + '.js'), 'utf8');
const load = (id) => { QH.rooms = QH.rooms || {}; QH.flat = (k, o) => (QH.rooms[k] = o); new Function('QH', `'use strict';const P=QH.P,h=QH.hash;const { lerp, clamp, ease, TAU } = P;const { sin, cos, PI, abs, min, max, floor, exp } = Math;\n` + src(id))(QH); return QH.rooms[id]; };
globalThis.QH = QH; require(path.join(J, 'synth.js')); require(path.join(J, 'fx.js'));
const SOUNDS = Object.keys(QH.synth.SOUNDS);
const ctx = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
let bad = 0;
const T0 = 1000 * 16 * QH.BAR;

function run(id) {
  const say = (m) => { bad++; console.log(`  ${id}: ${m}`); };
  const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', id + '.json'))), R = load(id), seen = {}, order = [];
  if (!R) return say('no QH.flat(...) with this name');
  for (const k of ['glow', 'lamp', 'pose', 'gag']) if (!R[k]) say('missing ' + k);
  for (const mode of ['alone', 'everybody']) {
    const perf = new QH.Performance(), all = mode === 'alone' ? [id] : QH.PART_IDS;
    all.forEach((q) => perf.wake(q, T0));
    const s = new QH.Reader(perf, id); s.gag = -1;
    let now = {};
    const put = (l, i) => { if (!(l in meta.layers)) throw new Error(`there is no layer '${l}'`); if (!(i >= 0 && i < meta.layers[l] && i === Math.floor(i))) throw new Error(`layer '${l}' has no pose ${i}`); now[l] = i; (seen[l] = seen[l] || new Set()).add(i); };
    for (let t = T0; t < T0 + (mode === 'alone' ? 600 : 200); t += 1 / 24) {
      s.at(t, T0); now = {};
      try { R.pose(s, put); if (R.air) R.air(ctx(), s); } catch (e) { return say(`${mode}, ${(t - T0).toFixed(2)}s: ${e.message}`); }
      if (mode === 'alone' && t - T0 < 32) order.push(now);
    }
    // the surprise, what else there is to laugh at, and what the room does when its owner is out
    if (mode === 'alone')
      for (QH.lang of ['pl', 'en']) for (const [name, g, away, joke] of [['gag', R.gag, false, 0], ...(R.more || []).map((g, i) => [`more ${i}`, g, false, i + 1]), ...(R.out ? [['out', R.out, true, 0]] : [])]) {
        if (!g) continue;
        s.away = away; s.joke = joke;
        try {
          if (away) for (let t = 0; t < 60; t += 1 / 24) { s.gag = -1; s.at(T0 + t, T0); R.pose(s, put); if (R.air) R.air(ctx(), s); }
          for (let k = 0; k <= 1; k += 0.01) { s.gag = k; s.at(T0 + 100 + k * g.d, T0); R.pose(s, put); if (R.air) R.air(ctx(), s); }
        } catch (e) { return say(`${name} at ${s.gag.toFixed(2)}: ${e.message}`); }
        if (!(g.d >= 1 && g.d <= 6)) say(`${name}.d should be 1..6 seconds`);
        if (!g.say || g.say.length !== 2) say(`${name}.say needs two lines`);
        for (const [at, n] of g.sound || []) if (!SOUNDS.includes(n)) say(`no sound called '${n}'`); else if (at > g.d) say(`sound '${n}' comes after ${name}`);
        s.gag = -1; s.away = false; s.joke = 0;
      }
    perf.sleep(id, T0 + 50); s.at(T0 + 60, T0); if (R.dark) R.dark(ctx(), s);
  }
  for (const l in meta.layers) for (let i = 0; i < meta.layers[l]; i++) if (!(seen[l] && seen[l].has(i))) say(`pose ${l}-${i} is never used`);
  let n = 0; for (let i = 1; i < order.length; i++) if (JSON.stringify(order[i]) !== JSON.stringify(order[i - 1])) n++;
  console.log(`${id}: ${Object.entries(meta.layers).map(([k, v]) => k + ' x' + v).join(', ')}; the picture changes ${(n / 32).toFixed(1)} times a second`);
}

// Two bars, twelve pictures a second... every other one shown.
async function strip(id) {
  const L = require('./browser.cjs');
  const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', id + '.json'))), tiny = path.join(__dirname, 'out', 'tiny'), img = {};
  const get = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(tiny, id + (f === 'base' ? '' : '-' + f) + '.png')).toString('base64');
  img.base = get('base'); for (const l in meta.layers) for (let i = 0; i < meta.layers[l]; i++) img[l + '-' + i] = get(l + '-' + i);
  const { b, p } = await L.open({ w: 1500, h: 1000 });
  for (const f of ['score', 'reader', 'puppet']) await p.addScriptTag({ path: path.join(J, f + '.js') });
  const d = await p.evaluate(async (id, img, src, T0, cut) => {
    QH.rooms = {}; QH.flat = (k, o) => (QH.rooms[k] = o);
    new Function(`'use strict';const P=QH.P,h=QH.hash;const { lerp, clamp, ease, TAU } = P;const { sin, cos, PI, abs, min, max, floor, exp } = Math;\n` + src)();
    const I = {}; for (const k in img) { const i = new Image(); i.src = img[k]; await i.decode(); I[k] = i; }
    const w = I.base.width, hh = I.base.height, px = (i) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: hh }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return [c, x, x.getImageData(0, 0, w, hh)]; };
    const B = px(I.base)[2].data, patch = {};
    for (const k in I) if (k !== 'base') { const [c, x, D] = px(I[k]), d = D.data, q = cut[k.replace(/-\d+$/, '')]; for (let i = 0; i < d.length; i += 4) { const e = Math.max(Math.abs(d[i] - B[i]), Math.abs(d[i + 1] - B[i + 1]), Math.abs(d[i + 2] - B[i + 2])), X = ((i / 4) % w) / w * 168, Y = Math.floor(i / 4 / w) / hh * 122; d[i + 3] = e < 9 || (q && (X < q[0] || Y < q[1] || X > q[2] || Y > q[3])) ? 0 : 255; } x.putImageData(D, 0, 0); patch[k] = c; }
    const n = 48, cols = 6, W = 246, H = 179, out = Object.assign(document.createElement('canvas'), { width: cols * W, height: (n / cols) * H }), c = out.getContext('2d');
    const perf = new QH.Performance(); perf.wake(id, T0); const s = new QH.Reader(perf, id), R = QH.rooms[id]; s.gag = -1;
    for (let t = T0; t < T0 + 24; t += 1 / 24) { s.at(t, T0); R.pose(s, () => {}); }
    for (let i = 0; i < n; i++) {
      const gag = i >= n - 12, k = gag ? (i - (n - 12)) / 11 : 0, t = T0 + 24 + (gag ? 8 + k * R.gag.d : (i * 8) / (n - 12)); s.gag = gag ? k : -1; s.at(t, T0);
      c.save(); c.translate((i % cols) * W, Math.floor(i / cols) * H); c.beginPath(); c.rect(0, 0, W - 3, H - 3); c.clip(); c.scale(W / 168, W / 168); c.drawImage(I.base, 0, 0, 168, 122);
      R.pose(s, (l, f) => c.drawImage(patch[l + '-' + f], 0, 0, 168, 122)); if (R.air) R.air(c, s);
      c.fillStyle = gag ? '#ff5a4a' : '#fff'; c.font = '700 8px sans-serif'; c.fillText(gag ? 'gag ' + k.toFixed(2) : 'beat ' + (s.bar % 16) + ':' + s.beat.toFixed(1), 4, 10); c.restore();
    }
    return out.toDataURL('image/jpeg', 0.86);
  }, id, img, src(id), T0, meta.cut || {});
  const f = path.join(__dirname, 'out', id + '-strip.jpg'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f); await b.close();
}
(async () => { for (const id of process.argv[2].split(',')) { run(id); if (process.argv.includes('--strip')) await strip(id); } process.exit(bad ? 1 : 0); })();
