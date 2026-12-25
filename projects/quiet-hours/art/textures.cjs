// Prints the wallpapers, posters and pictures that hang in the rooms. node textures.cjs [name...]
const fs = require('fs'), path = require('path');
const L = require('./browser.cjs');
const OUT = path.join(__dirname, 'tex');

function lib() {
  const TAU = Math.PI * 2, { sin, cos, floor, min, max, abs } = Math;
  let sd = 7;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd & 0xffffff) / 0x1000000; };
  const seed = (n) => (sd = n * 7919 + 13);
  const T = {}, S = {};
  const F = '"Sofia Sans Condensed","Arial Narrow",sans-serif';
  // gouache: a colour that was put on in strokes
  function wash(c, w, h, col, k = 0.06, dir = 0) {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 900; i++) {
      const x = rnd() * w, y = rnd() * h, l = 40 + 160 * rnd();
      c.globalAlpha = k * rnd(); c.strokeStyle = rnd() < 0.5 ? '#fff' : '#201018'; c.lineWidth = 2 + 9 * rnd(); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); dir ? c.lineTo(x + l, y + 8 * (rnd() - 0.5)) : c.lineTo(x + 8 * (rnd() - 0.5), y + l); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function grain(c, w, h, k = 0.05) {
    const d = c.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const n = 1 + (rnd() - 0.5) * k * 2; p[i] *= n; p[i + 1] *= n; p[i + 2] *= n; }
    c.putImageData(d, 0, 0);
  }
  const wob = (x) => x + (rnd() - 0.5) * 2.2;
  function blot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = r * (0.93 + 0.14 * rnd()); c[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fill(); }
  function leaf(c, x, y, a, l, w, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w, l, 0); c.quadraticCurveTo(l * 0.5, w, 0, 0); c.fill(); c.restore(); }
  const P = {
    stripes(c, w, h, a, b, o = {}) { const n = o.n || 16, q = w / n; for (let i = 0; i < n; i += 2) { c.fillStyle = b; c.globalAlpha = o.k || 0.8; c.fillRect(i * q + wob(0), 0, q, h); } c.globalAlpha = 1; if (o.pin) for (let i = 0; i <= n; i++) { c.fillStyle = o.pin; c.fillRect(i * q - 2, 0, 4, h); } },
    floral(c, w, h, a, b, o = {}) {
      const n = o.n || 6, q = w / n;
      for (let j = -1; j <= h / q + 1; j++) for (let i = -1; i <= n; i++) {
        const x = (i + (j % 2 ? 0.5 : 0) + 0.5) * q, y = (j + 0.5) * q, r = q * 0.13;
        leaf(c, x, y, 0.9, q * 0.42, q * 0.07, o.leaf || b); leaf(c, x, y, 2.3, q * 0.36, q * 0.06, o.leaf || b);
        for (let k = 0; k < 6; k++) blot(c, x + cos((k * TAU) / 6 + i) * r * 1.35, y + sin((k * TAU) / 6 + i) * r * 1.35, r * 0.86, b);
        blot(c, x, y, r * 0.62, o.eye || '#ffe6b0');
      }
    },
    dots(c, w, h, a, b, o = {}) { const n = o.n || 12, q = w / n; for (let j = 0; j <= h / q + 1; j++) for (let i = -1; i <= n; i++) blot(c, (i + (j % 2 ? 0.5 : 0) + 0.5) * q, (j + 0.5) * q, q * (o.r || 0.13), b); },
    diamonds(c, w, h, a, b, o = {}) { const n = o.n || 10, q = w / n; for (let j = 0; j <= h / q + 1; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0) + 0.5) * q, y = (j + 0.5) * q, r = q * 0.24; c.fillStyle = b; c.beginPath(); c.moveTo(wob(x), y - r * 1.5); c.lineTo(x + r, wob(y)); c.lineTo(wob(x), y + r * 1.5); c.lineTo(x - r, wob(y)); c.fill(); } },
    damask(c, w, h, a, b, o = {}) {
      const n = o.n || 6, q = w / n;
      for (let j = -1; j <= h / q + 1; j++) for (let i = -1; i <= n; i++) {
        const x = (i + (j % 2 ? 0.5 : 0) + 0.5) * q, y = (j + 0.5) * q;
        for (let k = 0; k < 4; k++) { leaf(c, x, y, (k * TAU) / 4 + TAU / 8, q * 0.34, q * 0.09, b); leaf(c, x, y, (k * TAU) / 4, q * 0.46, q * 0.11, b); }
        blot(c, x, y, q * 0.075, a); for (let k = 0; k < 4; k++) blot(c, x + cos((k * TAU) / 4) * q * 0.5, y + sin((k * TAU) / 4) * q * 0.5, q * 0.035, b);
      }
    },
    tiles(c, w, h, a, b, o = {}) { const n = o.n || 14, q = w / n; for (let j = 0; j < h / q; j++) for (let i = 0; i < n; i++) { c.globalAlpha = 0.10 * rnd(); c.fillStyle = rnd() < 0.5 ? '#fff' : '#103030'; c.fillRect(i * q, j * q, q, q); } c.globalAlpha = 1; c.fillStyle = b; for (let i = 0; i <= n; i++) c.fillRect(i * q - q * 0.03, 0, q * 0.06, h); for (let j = 0; j <= h / q; j++) c.fillRect(0, j * q - q * 0.03, w, q * 0.06); },
    planks(c, w, h, a, b, o = {}) { const n = o.n || 10, q = w / n; for (let i = 0; i < n; i++) { c.globalAlpha = 0.18 * rnd(); c.fillStyle = rnd() < 0.5 ? '#fff' : '#200c08'; c.fillRect(i * q, 0, q, h); c.globalAlpha = 0.25; c.strokeStyle = b; c.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const x = i * q + rnd() * q; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 7 * (rnd() - 0.5), h * 0.3, x + 9 * (rnd() - 0.5), h * 0.6, x, h); c.stroke(); } } c.globalAlpha = 1; c.fillStyle = b; for (let i = 0; i <= n; i++) c.fillRect(i * q - 2.5, 0, 5, h); },
    stars(c, w, h, a, b, o = {}) { const n = o.n || 8, q = w / n; for (let j = 0; j <= h / q + 1; j++) for (let i = -1; i <= n; i++) star(c, (i + (j % 2 ? 0.5 : 0) + 0.5) * q, (j + 0.5) * q, q * 0.2, b); },
    check(c, w, h, a, b, o = {}) { const n = o.n || 8, q = w / n; for (let j = 0; j < h / q; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) { c.fillStyle = b; c.fillRect(i * q, j * q, q, q); } },
    plain() {}
  };
  function star(c, x, y, r, col, n = 5) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - TAU / 4, m = i % 2 ? r * 0.45 : r; c.lineTo(x + cos(a) * m, y + sin(a) * m); } c.fill(); }
  const paper = (name, kind, a, b, o) => { S[name] = [1024, 768]; T[name] = (c, w, h) => { wash(c, w, h, a, (o && o.wash) || 0.05); P[kind](c, w, h, a, b, o); grain(c, w, h, 0.04); }; };

  // walls
  paper('w-clock', 'diamonds', '#dba03c', '#c27d2c', { n: 11 });
  paper('w-astronomer', 'planks', '#8f2a2e', '#5e161f', { n: 12 });
  paper('w-novelist', 'stripes', '#3f8a5a', '#33754b', { n: 18, pin: '#2c6641' });
  paper('w-leak', 'dots', '#7fa3c9', '#a8c4de', { n: 13, r: 0.12 });
  paper('w-ghost', 'damask', '#a9cbb8', '#8fb5a2', { n: 6 });
  paper('w-trumpet', 'stripes', '#df7d3c', '#cd6a2e', { n: 18, pin: '#b85a26' });
  paper('w-piano', 'damask', '#d9993f', '#c2822f', { n: 6 });
  paper('w-cello', 'floral', '#cf5f6b', '#e58a8c', { n: 6, leaf: '#b5495a' });
  paper('w-tap', 'plain', '#ecd9a6', '#d9c28a');
  paper('w-broom', 'stripes', '#a9ad52', '#969c44', { n: 18, pin: '#868c3c' });
  paper('w-knitter', 'floral', '#f0b3a6', '#dd8483', { n: 7, leaf: '#d99a8a', eye: '#fff1d6' });
  paper('w-pingpong', 'dots', '#4aa9a4', '#6cc2ba', { n: 14, r: 0.09 });
  paper('w-shower', 'tiles', '#a8ddd0', '#d9f3ea', { n: 12 });
  paper('w-fish', 'stripes', '#1f86ad', '#1a769c', { n: 16, pin: '#176a8e' });
  paper('w-glasses', 'damask', '#8a3f78', '#742f66', { n: 6 });
  paper('w-cradle', 'dots', '#9d8fd0', '#b9aee2', { n: 12, r: 0.10 });
  paper('w-snorer', 'stripes', '#e8dda0', '#d6cb88', { n: 18, pin: '#c9bc78' });
  paper('w-dog', 'diamonds', '#5f86c4', '#4f74b2', { n: 11 });
  paper('w-morse', 'planks', '#9a5f38', '#5e3219', { n: 11 });
  paper('w-gramophone', 'floral', '#c8503a', '#e07a56', { n: 6, leaf: '#a83f2e', eye: '#ffd98a' });
  paper('w-plants', 'stripes', '#3f9a5f', '#358a52', { n: 18, pin: '#2f7c49' });
  paper('w-tent', 'plain', '#33466b', '#ffffff');
  paper('w-bass', 'stripes', '#d9764a', '#c8653c', { n: 18, pin: '#b85833' });
  paper('w-accordion', 'tiles', '#58b5aa', '#a8dcd2', { n: 14 });
  // cloth
  paper('c-check-red', 'check', '#f7efe0', '#d9523f', { n: 8 });
  paper('c-floral-blue', 'floral', '#dfe6f2', '#5f86c4', { n: 6, leaf: '#8fae5c' });
  paper('c-dots-yellow', 'dots', '#f2c14a', '#fff6e0', { n: 12, r: 0.22 });
  paper('c-stars', 'stars', '#3f5fa0', '#ffe08a', { n: 8 });
  paper('c-dots-pink', 'dots', '#fff3e8', '#e58a9a', { n: 12, r: 0.18 });

  // rugs: seen from above, 1024 square
  const rug = (name, cols, kind) => { S[name] = [1024, 1024]; T[name] = (c, w, h) => { const R = w / 2; c.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const r = R * (1 - i / 46); c.fillStyle = cols[kind === 'ring' ? (i < 3 ? 0 : i < 7 ? 1 : i < 9 ? 0 : 2 + (floor(i / 5) % (cols.length - 2))) : floor(i / 4) % cols.length]; c.beginPath(); c.arc(R, R, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,10,20,.25)'; c.lineWidth = 3; c.stroke(); } for (let i = 0; i < 9000; i++) { const a = rnd() * TAU, q = R * Math.sqrt(rnd()); c.globalAlpha = 0.16; c.strokeStyle = rnd() < 0.5 ? '#fff' : '#201018'; c.lineWidth = 2; c.beginPath(); c.arc(R, R, q, a, a + 0.03); c.stroke(); } c.globalAlpha = 1; }; };
  rug('r-red', ['#f2dcb0', '#c8402f', '#a8303a', '#b83a34'], 'ring');
  rug('r-teal', ['#f0b08a', '#2a6a7a', '#1f5a6a', '#27647a'], 'ring');
  rug('r-pink', ['#fff3ee', '#f0b8c4', '#f6d2d6', '#efc2cc'], 'ring');
  rug('r-plum', ['#d9a05a', '#6a2a4a', '#5a2040', '#642646'], 'ring');
  rug('r-braid', ['#c8503a', '#f2c14a', '#2f7f86', '#f7efe0', '#8a3f6a', '#5f86c4']);
  rug('r-brown', ['#e0c090', '#a8623a', '#8f4f30', '#9a5a36'], 'ring');

  // pictures
  const pic = (name, w, h, f) => { S[name] = [w, h]; T[name] = (c) => { f(c, w, h); grain(c, w, h, 0.05); }; };
  pic('p-detective', 420, 520, (c, w, h) => { wash(c, w, h, '#f0dfb8'); blot(c, w / 2, h * 0.42, w * 0.33, '#8a2a52'); c.fillStyle = '#2a1a22'; c.beginPath(); c.ellipse(w / 2, h * 0.36, w * 0.24, 12, 0, 0, TAU); c.fill(); c.fillRect(w * 0.36, h * 0.2, w * 0.28, h * 0.16); c.beginPath(); c.moveTo(w * 0.36, h * 0.42); c.lineTo(w * 0.64, h * 0.42); c.lineTo(w * 0.78, h * 0.68); c.lineTo(w * 0.22, h * 0.68); c.fill(); c.font = `700 56px ${F}`; c.textAlign = 'center'; c.fillText('THE LONG', w / 2, h * 0.81); c.fillText('BATH', w / 2, h * 0.93); });
  pic('p-lady', 360, 440, (c, w, h) => { wash(c, w, h, '#f2e2bc'); c.fillStyle = '#c8503a'; c.beginPath(); c.ellipse(w / 2, h * 0.95, w * 0.42, h * 0.34, 0, 0, TAU); c.fill(); blot(c, w / 2, h * 0.36, w * 0.33, '#2a1a22'); blot(c, w / 2, h * 0.42, w * 0.2, '#a8683f'); });
  pic('p-starchart', 720, 520, (c, w, h) => { wash(c, w, h, '#1a2050', 0.08); c.strokeStyle = 'rgba(230,200,160,.7)'; c.lineWidth = 3; for (const r of [90, 160, 225]) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, TAU); c.stroke(); } for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + cos((i * TAU) / 6) * 225, h / 2 + sin((i * TAU) / 6) * 225); c.globalAlpha = 0.35; c.stroke(); c.globalAlpha = 1; } const q = [[90, 110], [170, 170], [260, 130], [350, 210], [330, 330], [450, 380], [560, 330], [610, 200], [520, 120], [430, 160]]; c.strokeStyle = '#ffd9b0'; c.lineWidth = 4; c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); q.forEach((p, i) => star(c, p[0], p[1], i === 6 ? 24 : 13, '#fff3d8')); for (let i = 0; i < 90; i++) blot(c, rnd() * w, rnd() * h, 1 + 2 * rnd(), '#ffe9d0'); });
  pic('p-trumpet', 420, 540, (c, w, h) => { wash(c, w, h, '#f7e4b8'); blot(c, w / 2, h * 0.42, w * 0.36, '#d9402f'); c.strokeStyle = '#2a1420'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.28, h * 0.72); c.lineTo(w * 0.5, h * 0.2); c.lineTo(w * 0.72, h * 0.72); c.stroke(); c.fillStyle = '#2a1420'; c.font = `700 60px ${F}`; c.textAlign = 'center'; c.fillText('CONCHA', w / 2, h * 0.91); });
  pic('p-portrait-man', 400, 500, (c, w, h) => { wash(c, w, h, '#b07848'); c.fillStyle = '#1f1420'; c.beginPath(); c.ellipse(w / 2, h * 1.0, w * 0.44, h * 0.36, 0, 0, TAU); c.fill(); blot(c, w / 2, h * 0.42, w * 0.23, '#e8b48c'); c.fillStyle = '#1c1218'; c.beginPath(); c.ellipse(w / 2, h * 0.27, w * 0.27, h * 0.12, 0, 0, TAU); c.fill(); c.fillRect(w * 0.24, h * 0.27, w * 0.08, h * 0.16); c.fillRect(w * 0.68, h * 0.27, w * 0.08, h * 0.16); c.strokeStyle = '#1c1218'; c.lineWidth = 8; c.beginPath(); c.moveTo(w * 0.41, h * 0.42); c.lineTo(w * 0.47, h * 0.42); c.moveTo(w * 0.53, h * 0.42); c.lineTo(w * 0.59, h * 0.42); c.moveTo(w * 0.45, h * 0.52); c.lineTo(w * 0.55, h * 0.52); c.stroke(); });
  pic('p-letter', 300, 340, (c, w, h) => { wash(c, w, h, '#f7efe0'); c.strokeStyle = '#7a6a68'; c.lineWidth = 7; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(36, 50 + i * 38); c.lineTo(w - 40 - 60 * rnd(), 50 + i * 38 + 4 * (rnd() - 0.5)); c.stroke(); } });
  pic('p-dancer', 440, 620, (c, w, h) => { wash(c, w, h, '#f7ead0'); c.strokeStyle = '#c8402f'; c.lineWidth = 26; c.strokeRect(13, 13, w - 26, h - 26); blot(c, w / 2, h * 0.42, w * 0.33, '#f0a83a'); c.strokeStyle = '#1f1420'; c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(w * 0.3, h * 0.66); c.lineTo(w * 0.5, h * 0.44); c.lineTo(w * 0.68, h * 0.66); c.moveTo(w * 0.5, h * 0.44); c.lineTo(w * 0.5, h * 0.28); c.moveTo(w * 0.24, h * 0.27); c.lineTo(w * 0.5, h * 0.31); c.lineTo(w * 0.77, h * 0.22); c.stroke(); blot(c, w / 2, h * 0.19, 34, '#1f1420'); c.fillStyle = '#c8402f'; c.font = `700 62px ${F}`; c.textAlign = 'center'; c.fillText('TAP TONIGHT', w / 2, h * 0.86); });
  pic('p-mountains', 520, 400, (c, w, h) => { wash(c, w, h, '#cfe3e0'); const m = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - r, h); c.lineTo(x, y); c.lineTo(x + r, h); c.fill(); }; m(360, 90, 240, '#6f8f90'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(360, 90); c.lineTo(400, 152); c.lineTo(366, 140); c.lineTo(344, 160); c.lineTo(322, 146); c.fill(); m(160, 170, 210, '#8fae98'); });
  pic('p-boat', 520, 400, (c, w, h) => { wash(c, w, h, '#bfe0e2'); c.fillStyle = '#4f9aa8'; c.fillRect(0, h * 0.6, w, h); c.fillStyle = '#8a4a30'; c.beginPath(); c.moveTo(w * 0.3, h * 0.58); c.lineTo(w * 0.72, h * 0.58); c.lineTo(w * 0.62, h * 0.72); c.lineTo(w * 0.38, h * 0.72); c.fill(); c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(w * 0.5, h * 0.12); c.lineTo(w * 0.5, h * 0.54); c.lineTo(w * 0.72, h * 0.54); c.fill(); c.fillStyle = '#e0503a'; c.beginPath(); c.moveTo(w * 0.47, h * 0.2); c.lineTo(w * 0.47, h * 0.54); c.lineTo(w * 0.33, h * 0.54); c.fill(); });
  pic('p-nonna', 400, 500, (c, w, h) => { wash(c, w, h, '#f7e6c4'); c.fillStyle = '#6a2f6a'; c.beginPath(); c.ellipse(w / 2, h, w * 0.4, h * 0.34, 0, 0, TAU); c.fill(); blot(c, w / 2, h * 0.4, w * 0.25, '#e8b48c'); c.fillStyle = '#f2c14a'; c.fillRect(w * 0.28, h * 0.62, w * 0.44, 34); });
  pic('p-baby', 300, 380, (c, w, h) => { wash(c, w, h, '#e6d6c4'); blot(c, w / 2, h * 0.46, w * 0.24, '#d99a78'); c.fillStyle = '#c8402f'; c.fillRect(w * 0.24, h * 0.72, w * 0.52, 44); });
  pic('p-calendar', 340, 480, (c, w, h) => { wash(c, w, h, '#f7efe0'); blot(c, w / 2, h * 0.42, w * 0.33, '#d9402f'); c.fillStyle = '#1f2a4a'; c.fillRect(w * 0.18, h * 0.82, w * 0.64, 20); });
  pic('p-fish1', 520, 380, (c, w, h) => { wash(c, w, h, '#cfe6ea'); fish(c, w * 0.48, h * 0.5, 130, '#c8402f', '#8a2230'); });
  pic('p-fish2', 300, 340, (c, w, h) => { wash(c, w, h, '#dff0ea'); fish(c, w * 0.48, h * 0.5, 74, '#f2a53a', '#c8702a'); });
  function fish(c, x, y, r, a, b) { c.fillStyle = b; c.beginPath(); c.moveTo(x - r * 0.8, y); c.lineTo(x - r * 1.45, y - r * 0.5); c.lineTo(x - r * 1.3, y); c.lineTo(x - r * 1.45, y + r * 0.5); c.fill(); c.beginPath(); c.ellipse(x, y - r * 0.5, r * 0.4, r * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = a; c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, 0, TAU); c.fill(); blot(c, x + r * 0.6, y - r * 0.1, r * 0.16, '#fff'); blot(c, x + r * 0.64, y - r * 0.1, r * 0.08, '#1a1018'); c.strokeStyle = b; c.lineWidth = r * 0.05; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - r * 0.1 - i * r * 0.25, y, r * 0.24, -1, 1); c.stroke(); } }
  pic('p-landscape', 520, 400, (c, w, h) => { wash(c, w, h, '#2f3f86'); blot(c, w * 0.7, h * 0.3, 52, '#fff1c8'); c.fillStyle = '#3f6a5a'; c.beginPath(); c.moveTo(0, h * 0.7); c.quadraticCurveTo(w * 0.3, h * 0.4, w * 0.6, h * 0.72); c.quadraticCurveTo(w * 0.8, h * 0.85, w, h * 0.6); c.lineTo(w, h); c.lineTo(0, h); c.fill(); });
  pic('p-fruit', 520, 400, (c, w, h) => { wash(c, w, h, '#f2dcb0'); c.fillStyle = '#7a2f66'; c.beginPath(); c.ellipse(w / 2, h * 0.72, w * 0.36, h * 0.14, 0, 0, TAU); c.fill(); blot(c, w * 0.38, h * 0.5, 66, '#e07a2a'); blot(c, w * 0.62, h * 0.52, 62, '#c8302f'); blot(c, w * 0.51, h * 0.36, 56, '#7fae4a'); });
  pic('p-dogs', 520, 420, (c, w, h) => { wash(c, w, h, '#f2e6cc'); c.fillStyle = '#c98f5a'; c.beginPath(); c.ellipse(w / 2, h * 0.48, w * 0.22, h * 0.32, 0, 0, TAU); c.fill(); c.fillStyle = '#7a4326'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * w * 0.21, h * 0.5, w * 0.075, h * 0.26, s * 0.15, 0, TAU); c.fill(); blot(c, w / 2 + s * 44, h * 0.42, 15, '#1c1218'); } blot(c, w / 2, h * 0.58, 30, '#1c1218'); c.fillStyle = '#c8402f'; c.fillRect(w * 0.3, h * 0.84, w * 0.4, 28); });
  pic('p-ball', 340, 300, (c, w, h) => { wash(c, w, h, '#f7e6c4'); blot(c, w * 0.42, h * 0.5, 62, '#d99a6a'); blot(c, w * 0.68, h * 0.56, 46, '#c8703a'); });
  pic('p-map', 900, 620, (c, w, h) => { wash(c, w, h, '#4f86a0', 0.06, 1); c.strokeStyle = 'rgba(20,50,70,.45)'; c.lineWidth = 3; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo((i * w) / 8, 0); c.lineTo((i * w) / 8, h); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, (i * h) / 6); c.lineTo(w, (i * h) / 6); c.stroke(); } const land = (p, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); c.strokeStyle = '#8f7a4a'; c.lineWidth = 5; c.stroke(); }; land([0, 0, 260, 0, 240, 90, 170, 170, 190, 260, 110, 380, 60, 520, 0, 420], '#d9c08a'); land([330, 20, 470, 10, 450, 120, 380, 160, 340, 100], '#e2cc98'); land([500, 190, 590, 180, 600, 230, 540, 260, 500, 235], '#e0c88f'); land([720, 120, 780, 90, 830, 0, 900, 0, 900, 460, 820, 420, 860, 300, 760, 260], '#d9c08a'); land([640, 330, 700, 300, 720, 380, 680, 440, 640, 420], '#e2cc98'); c.strokeStyle = '#d9302f'; c.lineWidth = 9; c.setLineDash([22, 14]); c.beginPath(); c.moveTo(550, 220); c.quadraticCurveTo(640, 220, 690, 350); c.stroke(); c.setLineDash([]); blot(c, 550, 220, 17, '#d9302f'); blot(c, 690, 350, 17, '#d9302f'); });
  pic('p-wedding', 420, 480, (c, w, h) => { wash(c, w, h, '#efe0c4'); c.fillStyle = '#1f1a2a'; c.beginPath(); c.ellipse(w * 0.36, h, w * 0.26, h * 0.42, 0, 0, TAU); c.fill(); c.fillStyle = '#fff8ec'; c.beginPath(); c.ellipse(w * 0.68, h, w * 0.26, h * 0.4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(w * 0.68, h * 0.4, w * 0.19, h * 0.22, 0.2, 0, TAU); c.fill(); blot(c, w * 0.36, h * 0.4, 58, '#5a3424'); blot(c, w * 0.66, h * 0.43, 52, '#6a3f2a'); });
  pic('p-couple', 340, 300, (c, w, h) => { wash(c, w, h, '#f7e6c4'); blot(c, w * 0.36, h * 0.5, 50, '#5a3424'); blot(c, w * 0.66, h * 0.52, 46, '#6a3f2a'); });
  pic('p-gig', 420, 560, (c, w, h) => { wash(c, w, h, '#f7ead0'); c.strokeStyle = '#1f4f7a'; c.lineWidth = 30; c.strokeRect(15, 15, w - 30, h - 30); blot(c, w / 2, h * 0.38, w * 0.27, '#1f4f7a'); c.fillStyle = '#f7ead0'; c.fillRect(w / 2 - 9, h * 0.16, 18, h * 0.42); c.fillStyle = '#1f4f7a'; c.font = `700 74px ${F}`; c.textAlign = 'center'; c.fillText('STRETCH', w / 2, h * 0.78); c.font = `700 40px ${F}`; c.fillText('AND HIS BASS', w / 2, h * 0.88); });
  pic('p-newspaper', 640, 820, (c, w, h) => { wash(c, w, h, '#efe8d6'); c.fillStyle = '#2a2430'; c.font = `700 92px ${F}`; c.textAlign = 'center'; c.fillText('THE DAILY TIDE', w / 2, 104); c.fillRect(40, 130, w - 80, 7); c.font = `700 60px ${F}`; c.fillText('STILL WET', w / 2, 206); c.fillStyle = '#8a9aa8'; c.fillRect(60, 240, 250, 190); c.fillStyle = 'rgba(42,36,48,.62)'; for (let col = 0; col < 2; col++) for (let i = 0; i < 26; i++) { const x = 60 + col * 280, y = 250 + i * 21; if (col === 0 && y < 446) continue; c.fillRect(x, y, 230 + 14 * rnd(), 8); } });
  pic('p-drawing', 340, 400, (c, w, h) => { wash(c, w, h, '#fff6ea'); c.strokeStyle = '#3f5fc0'; c.lineWidth = 15; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(60, 300); c.lineTo(130, 180); c.lineTo(190, 260); c.lineTo(280, 110); c.stroke(); blot(c, 260, 80, 30, '#f2b53a'); });
  pic('p-score', 520, 400, (c, w, h) => { wash(c, w, h, '#f7f0e2'); c.strokeStyle = '#3a2a30'; c.fillStyle = '#3a2a30'; for (let j = 0; j < 4; j++) { c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(30, 50 + j * 88 + i * 11); c.lineTo(w - 30, 50 + j * 88 + i * 11); c.stroke(); } for (let i = 0; i < 9; i++) { const x = 80 + i * 48, y = 50 + j * 88 + floor(rnd() * 9) * 5.5; c.beginPath(); c.ellipse(x, y, 9, 7, -0.3, 0, TAU); c.fill(); c.lineWidth = 4; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 8, y - 40); c.stroke(); } } });
  pic('p-page', 400, 520, (c, w, h) => { wash(c, w, h, '#fbf5e8'); c.fillStyle = 'rgba(50,40,50,.7)'; for (let i = 0; i < 17; i++) c.fillRect(44, 56 + i * 26, (i % 5 === 4 ? 150 : 300) + 14 * rnd(), 9); });
  pic('p-clockface', 640, 640, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff6e2'; c.beginPath(); c.arc(320, 320, 318, 0, TAU); c.fill(); c.fillStyle = '#2a1a22'; for (let i = 0; i < 60; i++) { c.save(); c.translate(320, 320); c.rotate((i * TAU) / 60); c.fillRect(-(i % 5 ? 3 : 9), -300, i % 5 ? 6 : 18, i % 5 ? 20 : 46); c.restore(); } c.font = `700 74px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = (i * TAU) / 12; c.fillText(String(i), 320 + sin(a) * 214, 320 - cos(a) * 214 + 4); } });
  pic('p-dial', 300, 200, (c, w, h) => { wash(c, w, h, '#fbeec8'); c.strokeStyle = '#3a2a22'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, h * 1.05, 140, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.2 + 0.075 * i); c.beginPath(); c.moveTo(w / 2 + cos(a) * 140, h * 1.05 + sin(a) * 140); c.lineTo(w / 2 + cos(a) * 160, h * 1.05 + sin(a) * 160); c.stroke(); } });
  pic('p-patchwork', 1024, 1024, (c, w, h) => { const q = ['#c8503a', '#2f7f86', '#7a3f7a', '#e0a24a', '#5f7f4a', '#c86a3a', '#33567a', '#b5405a']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.save(); c.beginPath(); c.rect(i * 128, j * 128, 128, 128); c.clip(); c.translate(i * 128, j * 128); const a = q[(i * 3 + j * 5) % 8], b = q[(i * 5 + j * 2 + 3) % 8]; c.fillStyle = a; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffeccf'; c.globalAlpha = 0.5; const k = (i + j * 3) % 4; if (k === 1) for (let u = 0; u < 5; u++) for (let v = 0; v < 5; v++) blot(c, 14 + u * 26, 14 + v * 26, 6, '#ffeccf'); if (k === 2) for (let u = 0; u < 5; u++) c.fillRect(u * 28, 0, 11, 128); if (k === 3) { c.globalAlpha = 1; c.fillStyle = b; c.fillRect(32, 32, 64, 64); } c.globalAlpha = 1; c.restore(); c.strokeStyle = 'rgba(255,240,215,.75)'; c.lineWidth = 4; c.setLineDash([11, 9]); c.strokeRect(i * 128 + 8, j * 128 + 8, 112, 112); c.setLineDash([]); } });
  return { T, S };
}

(async () => {
  const { b, p } = await L.open({ w: 400, h: 300 });
  await p.setContent('<link href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Condensed:wght@600;700&family=Sorts+Mill+Goudy:ital@1&display=swap" rel="stylesheet"><body style="font-family:Sofia Sans Condensed">x<i style="font-family:Sorts Mill Goudy">x</i>');
  await p.evaluate(() => Promise.all([document.fonts.load('700 20px "Sofia Sans Condensed"'), document.fonts.load('italic 20px "Sorts Mill Goudy"')]));
  await p.evaluate(`window.K=(${lib.toString()})()`);
  const names = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => Object.keys(K.T));
  for (const n of names) {
    const d = await p.evaluate((n) => { const [w, h] = K.S[n], k = document.createElement('canvas'); k.width = w; k.height = h; K.T[n](k.getContext('2d', { willReadFrequently: true }), w, h); return k.toDataURL('image/png'); }, n);
    fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log(names.length + ' textures'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
