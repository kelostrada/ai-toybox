/* ═══ 1. The weave ═══════════════════════════════════════════════════════════
   An eight-shaft loom raises some of its eight shafts for every throw of the
   shuttle. A byte is eight bits. So one byte of text is exactly one throw:
   where a bit is 1 the shaft goes up and the wool passes underneath; where it
   is 0 the wool lies on top, where you can see it.                           */

const SHAFTS = 8;
const ENDS = 127;                       // warp threads across the cloth
const ASPECT = 1.5;                     // one row of wool is 1.5 warp threads tall
const BARE = 0, HEM = 1, PICK = 2;      // bare warp, plain weave only, plain weave + wool
const LINE = 6;                         // index of the dark "line" yarn; 0..5 are the colours
const FRINGE = 10, BORDER = 15;         // in a picture: the fringe, and the paper around it, both in warp threads
const SPACE = 0x20, NEWLINE = 0x0A;

// Which shaft each warp thread hangs on: 7 6 5 4 3 2 1 0 1 2 3 4 5 6 7 6 …
// Weavers call this a point threading. It is what makes every row a mirror image.
const THREADING = Uint8Array.from({ length: ENDS }, (_, i) => {
  const k = (i + 7) % 14;
  return k < 8 ? k : 14 - k;
});

// The first letter of a word picks its yarn, so the same word is always the
// same colour and alliteration shows. Grouped so English spreads out evenly.
const YARN_GROUPS = ['tjqkg', 'avxu', 'iozn', 'swyl', 'cmfed', 'hbpr'];
function yarnFor(word) {
  const c = [...word.normalize('NFD').toLowerCase()].find(ch => /[\p{L}\p{N}]/u.test(ch)) || word[0] || 'a';
  const g = YARN_GROUPS.findIndex(s => s.includes(c));
  return g >= 0 ? g : c.codePointAt(0) % 6;
}

const utf8 = new TextEncoder();

/* Turn text into a list of rows.
   Each word is woven out and then back again (l-o-v-e-v-o-l), which is how
   weavers make a pattern whole, and which leaves every letter in there twice.
   With `open` set the last word is still being typed: no return, no border.  */
function weaveText(text, { open = false, head = 4 } = {}) {
  const rows = [], words = [];
  const hem = n => { while (n-- > 0) rows.push({ kind: HEM, byte: 255, yarn: -1, word: -1, ch: -1 }); };
  const pick = (byte, yarn, word = -1, ch = -1, part = 'line', nth = 0, of = 1) =>
    rows.push({ kind: PICK, byte, yarn, word, ch, part, nth, of });
  // The border raises each shaft once, there and back. That draws the diamonds,
  // and it is also the key: it tells a reader which shaft every thread hangs on.
  const border = () => {
    pick(0x55, LINE); pick(0xAA, LINE); hem(1);
    for (let k = 0; k < 8; k++) pick(1 << k, LINE, -1, -1, 'key');
    for (let k = 6; k >= 0; k--) pick(1 << k, LINE, -1, -1, 'key');
    hem(1); pick(0xAA, LINE); pick(0x55, LINE);
  };

  hem(head); border(); hem(1);
  const chars = [...(open ? text : text.replace(/\s+$/u, ''))];
  for (let i = 0; i < chars.length;) {
    if (/\s/u.test(chars[i])) {
      pick(chars[i] === '\n' ? NEWLINE : SPACE, LINE, -1, i, 'space'); hem(1); i++;
      continue;
    }
    let j = i; while (j < chars.length && !/\s/u.test(chars[j])) j++;
    const word = chars.slice(i, j).join(''), yarn = yarnFor(word), id = words.length, r0 = rows.length;
    const out = [];
    for (let c = i; c < j; c++) { const b = utf8.encode(chars[c]); b.forEach((byte, n) => out.push([byte, c, n, b.length])); }
    for (const [b, c, n, of] of out) pick(b, yarn, id, c, 'out', n, of);
    const done = !open || j < chars.length;
    if (done) for (const [b, c, n, of] of out.slice(0, -1).reverse()) pick(b, yarn, id, c, 'back', n, of);
    words.push({ text: word, yarn, r0, r1: rows.length - 1, done, ch0: i, ch1: j - 1 });
    if (done) hem(1);
    i = j;
  }
  if (!open) { border(); hem(head); }
  return { rows, words, chars };
}

const lifted = (row, end) => row.kind !== PICK || (row.byte >> THREADING[end]) & 1; // warp on top?

/* ── Reading cloth ──────────────────────────────────────────────────────────
   `cell(r, e)` says what can be seen where thread e crosses row r: above zero
   for warp, below zero for wool, zero when nothing is left. The further from
   zero, the surer. Returns the text, with '\uFFFD' for letters really gone.   */
function readCloth(cell, nRows, key = findKey(cell, nRows)) {
  if (!key) return null; const { shaftOf, start, stop } = key;

  // every row is a vote: all the threads on one shaft must agree
  const votes = r => {
    const v = new Float32Array(8);
    for (let e = 0; e < ENDS; e++) if (shaftOf[e] >= 0) v[shaftOf[e]] += cell(r, e);
    return v;
  };
  const bands = []; let band = null;
  for (let r = start; r < stop; r++) {
    if (glance(cell, r).blank) { band = null; continue; }
    if (!band) bands.push(band = []);
    band.push(votes(r));
  }
  const bytes = [], known = [];
  const settle = (...vs) => {
    let b = 0, ok = true;
    for (let s = 0; s < 8; s++) { let t = 0; for (const v of vs) t += v[s]; if (t === 0) ok = false; else if (t > 0) b |= 1 << s; }
    bytes.push(b); known.push(ok);
  };
  for (const b of bands) {
    if (b.length === 1) settle(b[0]);
    else for (let i = 0, n = b.length; i < Math.ceil(n / 2); i++) i === n - 1 - i ? settle(b[i]) : settle(b[i], b[n - 1 - i]);
  }

  // bytes back into letters
  let text = '';
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i], n = !known[i] ? 1 : b < 0x80 ? 1 : b >= 0xF0 ? 4 : b >= 0xE0 ? 3 : b >= 0xC0 ? 2 : 1;
    const part = bytes.slice(i, i + n), ok = known.slice(i, i + n).every(Boolean) && part.length === n;
    if (!ok) { text += '\uFFFD'; i += n; continue; }
    try { text += new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(part)); }
    catch { text += '\uFFFD'; }
    i += n;
  }
  return { text, shaftOf };
}
function glance(cell, r) { // how much wool and warp can be seen along one row
  let wool = 0, warp = 0; for (let e = 0; e < ENDS; e++) { const c = cell(r, e); if (c < 0) wool++; else if (c > 0) warp++; }
  return { wool, warp, blank: wool + warp > 0 && wool <= (wool + warp) * .04, lost: wool + warp === 0 };
}
// The key is fifteen rows that each lift a single shaft, with a plain row either side.
function findKey(cell, nRows) {
  const seen = Array.from({ length: nRows }, (_, r) => glance(cell, r)), edge = r => !seen[r] || seen[r].blank || seen[r].lost, keyAt = [];
  const like = r => { const s = seen[r]; return !s.lost && !s.blank && s.warp <= (s.wool + s.warp) * .34; };
  for (let r = 0; r + 15 <= nRows; r++) {
    let hit = 0; for (let k = 0; k < 15; k++) if (seen[r + k].lost || like(r + k)) hit++;
    if (hit >= 13 && edge(r - 1) && edge(r + 15)) keyAt.push(r);
  }
  if (!keyAt.length) return null;
  const shaftOf = new Int8Array(ENDS).fill(-1); // which shaft does every warp thread hang on?
  for (let e = 0; e < ENDS; e++) {
    const up = new Float32Array(8), down = new Float32Array(8); let best = -1, most = 0;
    for (const r of keyAt) for (let k = 0; k < 15; k++) { const c = cell(r + k, e), s = k < 8 ? k : 14 - k; if (c > 0) up[s] += c; else down[s] -= c; }
    for (let s = 0; s < 8; s++) if (up[s] && up[s] - down[s] > most) { most = up[s] - down[s]; best = s; }
    if (best < 0) { const open = [...down.keys()].filter(s => !down[s]); if (open.length === 1) best = open[0]; }
    shaftOf[e] = best;
  }
  // one key left: it may be the one at the far end
  const only = keyAt.length < 2 && keyAt[0] > nRows / 2, last = only ? keyAt[0] : keyAt.length > 1 ? keyAt[keyAt.length - 1] : null;
  return { shaftOf, start: only ? 26 : keyAt[0] + 19, stop: last === null ? nRows : last - 3 };
}

// letters as a file name, or a file format from the nineties, can hold them: ż as z, ł as l
const PLAIN = { ł: 'l', Ł: 'L', ø: 'o', Ø: 'O', đ: 'd', Đ: 'D', ß: 'ss', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ı: 'i', '‘': "'", '’': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-', '⁄': '/' };
const unaccent = text => text.normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[łŁøØđĐßæÆœŒı‘’“”„–—⁄]/g, c => PLAIN[c]);

/* ── A file for real looms ──────────────────────────────────────────────────
   WIF 1.1 is the plain-text format weaving software has shared since the 1990s.
   Between every row of wool goes a row of plain weave; without it the long
   threads would hang loose and this would not be cloth.                      */
function weaveFile(cloth, title, palette) {
  const picks = []; let t = 0;
  const TABBY = [[1, 3, 5, 7], [2, 4, 6, 8]];
  for (const r of cloth.rows) {
    if (r.kind === PICK) picks.push([[...Array(8).keys()].filter(s => r.byte >> s & 1).map(s => s + 1), r.yarn + 2]);
    picks.push([TABBY[t ^= 1], 1]);
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  const colours = [palette.warp, ...palette.yarns, palette.line];
  const list = (name, arr) => [`[${name}]`, ...arr.map((v, i) => `${i + 1}=${v}`), ''];
  const ascii = s => unaccent(s).replace(/\s+/g, ' ').replace(/[^\x20-\x7e]+/g, '?').slice(0, 120);
  const sections = ['COLOR PALETTE', 'TEXT', 'WEAVING', 'WARP', 'WEFT', 'NOTES', 'COLOR TABLE', 'THREADING', 'LIFTPLAN', 'WEFT COLORS'];
  return [
    '[WIF]', 'Version=1.1', 'Date=April 20, 1997', 'Developers=wif@mhsoft.com', 'Source Program=Soft Copy', 'Source Version=1.0', '',
    '[CONTENTS]', ...sections.map(s => s + '=true'), '',
    '[COLOR PALETTE]', `Entries=${colours.length}`, 'Range=0,255', '',
    '[TEXT]', 'Title=' + ascii(title), '',
    '[WEAVING]', 'Shafts=8', 'Treadles=0', 'Rising Shed=true', '',
    '[WARP]', `Threads=${ENDS}`, 'Color=1', 'Units=centimeters', 'Spacing=0.106', 'Thickness=0.08', '',
    '[WEFT]', `Threads=${picks.length}`, 'Color=1', 'Units=centimeters', 'Spacing=0.08', 'Thickness=0.08', '',
    '[NOTES]', '1=Woven from text. Each pattern pick is one byte of UTF-8: a raised shaft is a 1.',
    '2=Shaft 1 is the lowest bit. Every word is woven forwards and then backwards.',
    '3=Colour 1 is warp and tabby. Use a wool about twice as thick for the pattern picks.', '',
    ...list('COLOR TABLE', colours.map(rgb)),
    ...list('THREADING', [...THREADING].map(s => s + 1)),
    ...list('LIFTPLAN', picks.map(p => p[0].join(','))),
    ...list('WEFT COLORS', picks.map(p => p[1])),
  ].join('\r\n');
}
