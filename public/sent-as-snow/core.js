/* Sent as snow: the parts that must agree everywhere.
   This function runs on the page and, turned into text, inside a worker. It uses only
   + - * / on doubles in the growth loop, so every machine grows exactly the same crystal. */
function SnowCore() {
'use strict';
const S3 = Math.sqrt(3), MAXR = 288, MARGIN = 50;

/* ---------- 1. Letters <-> beats of weather ----------
   A beat is one of four airs. Each letter is one to seven beats, short for letters that
   often follow the one before it (learned from English and Polish letters and novels). */
const LET = 'abcdefghijklmnopqrstuvwxyząćęłńóśźż', SHIFT = '^', ESC = '~';
const TABLE = { // for each letter: what follows it, grouped by how many beats it takes
  "0": ["", ".,0 t174582639\n", "):", "-nrs\"", "~", "?efghijklmopquvwxyząćęłńóśźż!'—;(…&/+@#%*=^", "abcd"],
  "a": ["n", " trsldmc", "łkibyvwpgj,uz", "f.ćż^ś", "ń~;!?he'0123456789", ":źaoqxąęó\n\"-—()…&/+@#%*="],
  "b": ["ey", "uoalir", "sb ję", "nłą^t.", "ó~kc,0123456789", "?mdw'fghpqvxzćńśźż\n!\"-—:;()…&/+@#%*="],
  "c": ["ho", "zeiatk", " yulrc", "^ó,", "ąn.ęq~s89", "01234567jbdfgmpvwxćłńśźż\n!?'\"-—:;()…&/+@#%*="],
  "d": [" ", "oezaiyrn,", ".sudlłw", "kg^-źp;v!mę—ąc", "fb~?ó'ż0123456789:j", "hqtxćńś\n\"()…&/+@#%*="],
  "e": [" ", "rndsamlt", "ec,.gvyjwpki", "xfzb'ś;ż^", "o?-!ń~h—ućq:ł0123456789ź", "ąęó\n\"()…&/+@#%*="],
  "f": [" o", "eirauft", "l,", ".-", "^y~;sn3456789", "012—!?bcdghjkmpqvwxząćęłńóśźż\n'\":()…&/+@#%*="],
  "g": [" o", "ehria", "lłs,udn.", "g-ó^ęyąt!?", ";~m—wb0123456789'", ":cfjkpqvxzćńśźż\n\"()…&/+@#%*="],
  "h": ["eai", " o", "tur,", ".y^nwcmlł", "s~;!?bę—0123456789-'", "fdghjkpqvxząćńóśźż\n\":()…&/+@#%*="],
  "i": ["n", "e tslcam", "odręgfvłk',ą", ".z^bwpćśu~", "żx;jó?0123456789i*=", "hqyńź\n!\"-—:()…&/+@#%"],
  "j": ["ea", "u ąos", "ę.r,dnmi^", "cś~ów", "?pkl!tb:;gz0123456789", "'żfhjqvxyćłńź\n\"-—()…&/+@#%*="],
  "k": [" i", "eaont", "rusł,.ląę", "ówh^ybc", "f?;!ż~—k-'9", "012345678:g)djmpqvxzćńśź\n\"(…&/+@#%*="],
  "l": ["ei", "l yaod", "uskf", ",t.^mncwąv", "pęb~r!;-?ó456789", "0123'g—\"hjqxzćłńśźż\n:()…&/+@#%*="],
  "m": [" e", "iaoyu", "p,r.nsmbó", "c^;fłk", "ę?!~ąl—:tg'\"6789", "012345-dhjqvwxzćńśźż\n()…&/+@#%*="],
  "n": [" d", "igeato", "ysc'k", ",n.ąulv", "ręf^;?~!—-", "ój:x0123456789hqmpbwzćłńśźż\n\"()…&/+@#%*="],
  "o": [" ", "unrwfmtsd", "olckpbv", "giśj,zżłeh.a^y", "ń~'ć?x!0123456789;-", "źqąęó\n\"—:()…&/+@#%*="],
  "p": ["or", "eailp ", "uthsy", ".ó^łn,", "ę~c!k;'23456789", "01f?-—bdgjmqvwxząćńśźż\n\":()…&/+@#%*="],
  "q": ["u", ".^~", "0123456789\"-—:;()…&/+@#%*=", "abcdefghijklmnopqrstvwxyząćęłńóśźż \n,!?'"],
  "r": ["e ", "oaziy", "stdun.,r", "clmkvógwępf", "^ą';bhł!~-—?", "\n0123456789:ćżjqxńśź\"()…&/+@#%*="],
  "s": [" t", "eihzo", "as.up,kc", "łnywlmą^!;", "—?'~dóę:bfq456789", "0123)r-gjvxćńśźż\n\"(…&/+@#%*="],
  "t": ["h ", "oeair", "tuyl,sw.", "'óckn^ąę;", "~m?!-fł—0123456789p\n:=", "bdgjqvxzćńśźż\"()…&/+@#%*"],
  "u": ["r", "ts lncgp", "dmebia,.żjk", "'fw^śzł?;~", "!oy0123456789:—xhquvąćęńóź\n\"-()…&/+@#%*="],
  "v": ["eia", "o^", ".y", "~0123456789", "ubcdfghjklmnpqrstvwxząćęłńóśźż \n,!?'\"-—:;()…&/+@#%*="],
  "w": ["ia", " eohyn", "sr,", ".złcąfdóęplktu^", ":~ś?;!—56789", "01234b-gjmqvwxćńźż\n'\"()…&/+@#%*="],
  "x": ["tp", "ca ie^", ".h,u", "fyoql—~", "b0123456789ż\n!?'\"-:;()…&/+@#%*=", "dgjkmnrsvwxząćęłńóśź"],
  "y": [" ", "o,s.młc", "etklwnbjśip;-ćd", "?r:'z!g\na—ż~", "\"^ę0123456789)ąuxyńóź(…&/+@#%*=", "fhqv"],
  "z": ["ey", "ai n", "ocwęuądkłbmt", "rlgp,óz~^j.", "?s0123456789;", "fhqvxćńśźż\n!'\"-—:()…&/+@#%*="],
  "ą": [" c", "dł,.t", "gżkzćsp;?", "wbś:~!", "\"0123456789^m%*=", "aefhijlnoqruvxyąęńóź\n'-—()…&/+@#"],
  "ć": [" ,.", ";?", "!:m", "b\"kd~w", ")s—0123456789p\nacefghijlnoqrtuvxyząćęłńóśźż'-(…&/+@#%*=^"],
  "ę": [" ,", "dckt.", "słżpśbl;g", "zć?!:ź", "~^\")0123456789r=", "aefhijmnoquvwxyąęńó\n'-—(…&/+@#%*"],
  "ł": [" oa", "ey", "u,.ąb", "ónkęt;s", "?:~czż!^g", "0123456789mp\"dfhijlqrvwxćłńśź\n'-—()…&/+@#%*="],
  "ń": ["cs ", ".,", "bdkm", "?^;~", ":n!0123456789tuvwxyząćęłńóśźż\n'\"-—()…&/+@#%*=", "aefghijlopqr"],
  "ó": ["wr", "dżjcłg", "bltsm", "kźpz^ś", "~ny0123456789ć=", "aefhioquvxąęńó \n.,!?'\"-—:;()…&/+@#%*"],
  "ś": ["cl", " mćwnr", ",p?", "b^~ń.k9", "012345678adefghijoqstuvxyząęłóśźż\n!'\"-—:;()…&/+@#%*="],
  "ź": ["n ", "wld,mćr", "bc", ".\"ń-", "?ż!~", "0123456789hijkopqstuvxyząęłóśź\n'—:;()…&/+@#%*=^", "aefg"],
  "ż": ["e y", "an", "odąkb", "sc,uóęl", "w~?^łgm89", "01234567.fhijpqrtvxzćńśźż\n!'\"-—:;()…&/+@#%*="],
  " ": ["", "ta^swiohpmbc", "dnflrgzyejku~", "żv\"—śq(", "ł1023456789'*=", "xąćęńóź \n.,!?-:;)…&/+@#%"],
  "\n": ["—", "\"its dwap", "myhbjong", "'c-~ezlfrvkx", "u^(ś1\n29", "0345678ż*.qąćęłńóź,!?:;)…&/+@#%="],
  "^": ["i", "smhajltpd", "wbecnrgokz", "fyuv", "żqx~śł", "0123456789óąćęńź \n.,!?'\"-—:;()…&/+@#%*=^"],
  ".": [" \n", "ts\"^", ".ma~jiv—wl", "bdrcoyh'fnp)e,", "g:u0123456789;kqxząćęłńóśźż!?-(…&/+@#%*="]
};
const ENC = {}, DEC = {}, KNOWN = new Set();
for (const [c, groups] of Object.entries(TABLE)) {
  ENC[c] = {}; DEC[c] = {}; let code = 0;
  groups.forEach((g, i) => { code *= 4; for (const s of g) { const w = code.toString(4).padStart(i + 1, '0'); ENC[c][s] = w; DEC[c][w] = s; KNOWN.add(s); code++; } });
}
const context = p => p === '' ? '\n' : LET.includes(p) || p === ' ' || p === '\n' || p === SHIFT ? p : p >= '0' && p <= '9' ? '0' : '.';
const turn = p => context(p).codePointAt(0) * 7 & 3;
const capAfter = (cap, ch) => /[.!?…\n]/.test(ch) ? true : ch === ' ' || ch === '"' || ch === "'" ? cap : false;
const START = { prev: '', cap: true, word: false };
const isLetter = ch => ch.length === 1 && LET.includes(ch);
const ESCAPES = [[4, 0xa0], [6, 0x1f000], [8, 0], [11, 0]];     // digits, first code point

function encodeChar(st, ch) {
  const lo = ch.toLowerCase(), out = []; let { prev } = st;
  const put = s => { const k = turn(prev); for (const d of ENC[context(prev)][s]) out.push(+d + k & 3); prev = s; };
  if (isLetter(lo)) { if ((ch !== lo) !== st.cap) put(SHIFT); put(lo); return { digits: out, next: { prev, cap: false, word: true } }; }
  if (ch !== SHIFT && ch !== ESC && KNOWN.has(ch)) put(ch);
  else {
    put(ESC); const n = ch.codePointAt(0), kind = n >= 0xa0 && n < 0x1a0 ? 0 : n >= 0x1f000 && n < 0x20000 ? 1 : n < 0x10000 ? 2 : 3;
    out.push(kind); const [len, base] = ESCAPES[kind]; for (let i = len - 1; i >= 0; i--) out.push((n - base) >> 2 * i & 3);
  }
  return { digits: out, next: { prev, cap: capAfter(st.cap, ch), word: !/\s/.test(ch) && st.word } };
}
class Reader { // the same code the other way, one beat at a time
  constructor() { this.st = START; this.buf = ''; this.up = null; this.esc = null; this.text = ''; }
  clone() { const r = new Reader(); r.st = this.st; r.buf = this.buf; r.up = this.up; r.esc = this.esc && this.esc.slice(); r.text = this.text; return r; }
  get clean() { return !this.buf && !this.esc && this.up === null; }
  push(d) { // the finished character, null while unfinished, undefined if no letter has this code
    const st = this.st; let ch;
    if (this.esc) {
      this.esc.push(d); const [len, base] = ESCAPES[this.esc[0]]; if (this.esc.length <= len) return null;
      let v = 0; for (let i = 1; i <= len; i++) v = v * 4 + this.esc[i]; v += base; this.esc = null;
      if (v > 0x10ffff || v >= 0xd800 && v < 0xe000 || v < 32) return undefined;
      ch = String.fromCodePoint(v); this.st = { prev: ESC, cap: capAfter(st.cap, ch), word: st.word }; this.text += ch; return ch;
    }
    this.buf += d - turn(st.prev) + 4 & 3; const s = DEC[context(st.prev)][this.buf];
    if (s === undefined) return this.buf.length > 7 ? undefined : null;
    this.buf = '';
    if (s === ESC) { this.esc = []; return null; }
    if (s === SHIFT) { if (this.up !== null) return undefined; this.up = !st.cap; this.st = { prev: SHIFT, cap: st.cap, word: st.word }; return null; }
    if (isLetter(s)) { ch = (this.up ?? st.cap) ? s.toUpperCase() : s; this.up = null; this.st = { prev: s, cap: false, word: true }; this.text += ch; return ch; }
    if (this.up !== null) return undefined;
    this.st = { prev: s, cap: capAfter(st.cap, s), word: !/\s/.test(s) && st.word }; this.text += s; return s;
  }
}

/* ---------- 2. The crystal ----------
   Gravner & Griffeath, "Modeling snow crystal growth II" (revised 2007): vapour diffuses,
   freezes at the edge, and a site joins the crystal depending on how many frozen neighbours
   it has. Only one 30 degree wedge is computed; the other eleven are its reflections.
   Sites are (i,j) with 0<=j<=i on a hexagonal lattice, i along an arm. */
class Flake {
  constructor() {
    const N = this.N = MAXR; this.S = (N >> 1) + 6; this.O = 1; const len = (N + 4) * this.S;
    this.d = new Float64Array(len); this.e = new Float64Array(len);      // vapour, now and next
    this.b = new Float64Array(len); this.c = new Float64Array(len);      // edge mass, ice (then: thickness)
    this.a = new Uint8Array(len); this.n = new Uint8Array(len); this.inb = new Uint8Array(len);
    this.age = new Uint16Array(len); this.when = new Float32Array(len);  // the beat and the step that froze it
    this.edge = []; this.fresh = []; this.rho = .5; this.tip = 0; this.R = -1; this.t = 0; this.count = 0; this.beat = 0; this.cloud = 'star';
  }
  begin() { this.rho = CLOUDS.star[0]; this.widen(MARGIN); this.freeze(this.O, 0, 0, 1.4); return this; }
  at(i, j) { if (j < 0) { i += j; j = -j; } if (j > i) { const t = i; i = j; j = t; } if (j < 0) { i += j; j = -j; } return i * this.S + j + this.O; }
  widen(R) { // meet fresh air
    if (R > this.N) R = this.N; const { S, O, d, e } = this;
    for (let i = 0; i <= R; i++) for (let j = Math.max(0, this.R + 1 - i), J = Math.min(i, R - i); j <= J; j++) d[i * S + j + O] = e[i * S + j + O] = this.rho;
    this.R = R;
  }
  scale(f) { const { S, O, d, e, R } = this; for (let i = 0; i <= R; i++) for (let q = i * S + O, z = q + Math.min(i, R - i); q <= z; q++) { d[q] *= f; e[q] = d[q]; } }
  enter(cloud) { if (cloud === this.cloud) return; this.cloud = cloud; const r = CLOUDS[cloud][0]; if (r !== this.rho) { this.scale(r / this.rho); this.rho = r; } }
  freeze(q, i, j, thick) {
    const { a, n, S, O } = this;
    a[q] = 1; this.c[q] = thick; this.b[q] = this.d[q] = this.e[q] = 0; this.age[q] = this.beat; this.when[q] = this.t; this.count++; this.fresh.push(q);
    if (i + j > this.tip) this.tip = i + j;
    for (let x = i - 2; x <= i + 2; x++) for (let y = j - 2; y <= j + 2; y++) {
      if (y < 0 || y > x || x + y > this.N) continue; const p = x * S + y + O;
      const m = a[this.at(x + 1, y)] + a[this.at(x - 1, y)] + a[this.at(x, y + 1)] + a[this.at(x, y - 1)] + a[this.at(x + 1, y - 1)] + a[this.at(x - 1, y + 1)];
      n[p] = m; if (m && !a[p] && !this.inb[p]) { this.inb[p] = 1; this.edge.push(p); }
    }
  }
  mirror(d) { // fill the cells just outside the wedge
    const { S, O, R } = this, h = (R >> 1) + 1;
    for (let i = 0; i <= h; i++) { d[i * S + i + 1 + O] = d[(i + 1) * S + i + O]; d[i * S + i + 2 + O] = d[(i + 2) * S + i + O]; }
    d[S + O - 1] = d[O + 1]; for (let i = 2; i <= R; i++) d[i * S + O - 1] = d[(i - 1) * S + 1 + O];
  }
  step(p) {
    const { S, O, a, n, b, c, edge, R } = this, seventh = 1 / 7; let d = this.d, e = this.e;
    this.mirror(d);
    for (let i = 1; i < R; i++) for (let q = i * S + O, z = q + Math.min(i, R - 1 - i); q <= z; q++)
      if (!a[q]) e[q] = (d[q] * (1 + n[q]) + d[q - 1] + d[q + 1] + d[q - S] + d[q + S] + d[q + S - 1] + d[q - S + 1]) * seventh;
    this.d = e; this.e = d; d = e;
    const { kappa, beta, alpha, theta, mu, gamma } = p; let w = 0, hit = null;
    for (let m = 0; m < edge.length; m++) { const q = edge[m]; if (a[q]) continue; edge[w++] = q; const v = d[q]; b[q] += (1 - kappa) * v; c[q] += kappa * v; d[q] = 0; }
    edge.length = w; this.mirror(d);
    for (let m = 0; m < w; m++) {
      const q = edge[m], k = n[q]; let go = k > 3 || b[q] >= (k === 3 ? 1 : beta);
      if (!go && k === 3 && b[q] >= alpha) go = d[q - 1] + d[q + 1] + d[q - S] + d[q + S] + d[q + S - 1] + d[q - S + 1] < theta;
      if (go) (hit ||= []).push(q);
    }
    if (hit) {
      for (const q of hit) { const i = (q - O) / S | 0; this.inb[q] = 0; this.freeze(q, i, q - O - i * S, (.55 + .55 * Math.min(b[q] + c[q], 3.5)) * p.stamp); }
      let z = 0; for (let m = 0; m < edge.length; m++) if (!a[edge[m]]) edge[z++] = edge[m]; edge.length = z;
    }
    for (let m = 0; m < edge.length; m++) { const q = edge[m], x = mu * b[q], y = gamma * c[q]; b[q] -= x; c[q] -= y; d[q] += x + y; }
    this.t++; if (this.tip + MARGIN > this.R && this.R < this.N) this.widen(this.tip + MARGIN);
  }
  copy(o) { // become a snapshot of another flake
    const len = (o.R + 4) * o.S, was = (this.R + 4) * this.S;
    for (const k of ['d', 'e', 'b', 'c', 'a', 'n', 'inb', 'age', 'when']) { const z = Math.min(o[k].length, len); this[k].set(z === o[k].length ? o[k] : o[k].subarray(0, z)); if (was > len) this[k].fill(0, z, Math.min(this[k].length, was)); }
    this.edge = o.edge.slice(); this.fresh = []; for (const k of ['rho', 'tip', 'R', 't', 'count', 'beat', 'cloud']) this[k] = o[k]; return this;
  }
}

const pack = f => { // four numbers a site: thickness, beat, vapour left, step
  const { S, O, N, R, a } = f, o = new Float32Array((N + 4) * S * 4);
  for (let q = 0, z = 0; q < a.length; q++, z += 4) { const i = q / S | 0, j = q - O - i * S; if (a[q]) { o[z] = f.c[q]; o[z + 1] = f.age[q]; o[z + 3] = f.when[q]; } else o[z + 2] = i + j > R ? 1 : f.d[q] / f.rho; }
  return o;
};

/* ---------- 3. The weather ----------
   The first letter of a word chooses the cloud. Inside it, each beat is mild or cold, dry or
   damp. The air also stamps its own thickness on whatever it freezes, like a tree ring. */
const CLOUDS = { //  vapour beta alpha theta   kappa  mu    gamma
  fern:   [.66, 1.6,  .4,   .025,  .075,  .015, .00005],
  frond:  [.64, 1.6,  .21,  .0205, .07,   .015, .00005],
  star:   [.65, 1.6,  .2,   .0245, .1,    .015, .00005],
  spear:  [.65, 1.75, .2,   .026,  .15,   .015, .0001],
  leaf:   [.635,1.6,  .4,   .025,  .05,   .015, .0005],
  twig:   [.5,  1.3,  .08,  .025,  .003,  .07,  .00005],
  petal:  [.6,  1.3,  .3,   .1,    .0001, .1,   .0001],
  rib:    [.37, 1.09, .02,  .09,   .003,  .12,  .000001],
  cap:    [.36, 1.09, .01,  .0745, .0001, .14,  .00001],
  sector: [.38, 1.06, .35,  .112,  .001,  .14,  .0006],
  plate:  [.8,  2.9,  .006, .004,  .05,   .015, .0001],
};
const INITIALS = { fern: 'asf', petal: 'bwl', rib: 'cm', star: 'dvz', sector: 'eo', cap: 'gk', twig: 'hn', frond: 'it', plate: 'jpx', spear: 'qr', leaf: 'uy' };
const CLOUD_OF = {}; for (const [c, s] of Object.entries(INITIALS)) for (const ch of s) CLOUD_OF[ch] = c;
const NAMES = Object.keys(CLOUDS);
const cloudFor = ch => CLOUD_OF[ch.toLowerCase().normalize('NFD')[0].replace('ł', 'l')] || NAMES[ch.codePointAt(0) * 7 % NAMES.length];
const BEAT = 24, STAMP = [.8, .95, 1.16, 1.42];
const AIRS = {}; for (const c of NAMES) { const [, beta, alpha, theta, kappa, mu, gamma] = CLOUDS[c]; AIRS[c] = [0, 1, 2, 3].map(s => { const cold = s & 1, damp = s >> 1; return { beta: beta * (cold ? 1.08 : .976), alpha, theta, kappa: kappa * (damp ? 1.7 : .5) + (damp ? .02 : 0), mu: mu * (cold ? 1.08 : .92), gamma, stamp: STAMP[s] }; }); }
function beat(f, s) { // freeze until 24 more sites (of the one wedge we compute) have joined
  const p = AIRS[f.cloud][s], from = f.count; f.beat++; f.fresh.length = 0;
  for (let k = 1; f.count - from < BEAT && f.tip < f.N - 6 && k < 1600; k++) { f.step(p); if (k > 240 && k % 8 === 0) f.scale(1.012); }   // too slow: damper air
}
const full = f => f.tip >= f.N - 14, room = f => f.tip < f.N - 58;   // room for one more character, even an emoji
/* What happens when a character is complete: a new word may mean a new cloud. */
const settle = (f, before, after, ch) => { if (after.word && !before.word) f.enter(cloudFor(ch)); };

/* ---------- 4. The light ----------
   Brightness twin of the shader on the page, so the reader knows what ice should look like. */
const LIGHT = { ring: 1.75, base: .08, gain: .11, spec: .6 };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), luma = c => .299 * c[0] + .587 * c[1] + .114 * c[2];
const ramp = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
class Shade {
  constructor(p) {
    this.dry = luma(hex(p.dry)); this.ice = luma(hex(p.ice)); this.L = p.lamps.map(h => luma(hex(h)));
    const M = 300, n = 48; this.A0 = new Float64Array(M); this.A1 = new Float64Array(M); this.r = new Float64Array(M); let phi = 0;
    for (let i = 0; i < M; i++) { // mean and first harmonic of brightness around the compass, by slope
      const m = i / 100, r = .96 * (1 - Math.exp(-LIGHT.ring * m)); let a = 0, x = 0, y = 0;
      for (let k = 0; k < n; k++) { const az = k / n * 2 * Math.PI, v = this.lamp(az) * r + this.glint(m, az); a += v / n; x += v * Math.cos(az) / n; y += v * Math.sin(az) / n; }
      this.A0[i] = a; this.A1[i] = Math.hypot(x, y); this.r[i] = r; if (i === 50) phi = Math.atan2(y, x);
    }
    this.phi = phi; this.top = 1; while (this.top < 170 && this.A1[this.top + 1] > this.A1[this.top]) this.top++;
  }
  lamp(az) { const f = p => Math.max(0, .5 + .5 * Math.cos(az - p)), a = f(2.25) ** 1.3, b = f(-.89) ** 2, c = .75 * f(4) ** 3, d = .75 * f(.5) ** 3, L = this.L; return (L[0] * a + L[1] * b + L[2] * c + L[3] * d) / (a + b + c + d); }
  glint(m, az) { const x = -m * Math.cos(az) * .6, y = -m * Math.sin(az) * .6; return Math.max(0, (x * -.45 + y * .62 + .64) / Math.hypot(x, y, 1) / .99825) ** 30 * LIGHT.spec; }
  body(h) { return this.dry + (this.ice - this.dry) * ramp(0, .9, h) * (LIGHT.base + LIGHT.gain * Math.min(h, 4)); }
  thick(m0, i) { const t = ((m0 - this.A0[i]) / (1 - this.r[i]) - this.dry) / (this.ice - this.dry), b = LIGHT.base + LIGHT.gain * .4; return t < b ? Math.max(0, t / b * .4) : Math.min(4, (t - LIGHT.base) / LIGHT.gain); }
}
const KER = (sig2 => { const k = []; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const x = u + v / 2, y = v * S3 / 2, r2 = x * x + y * y; if (r2 < 3.6) k.push([u, v, x / sig2, y / sig2, Math.exp(-r2 / 2 / sig2)]); } const s = k.reduce((a, q) => a + q[4], 0); for (const q of k) { q[4] /= s; q[2] *= q[4]; q[3] *= q[4]; } return k; })(.25);

/* ---------- 5. Reading ----------
   a) The six arms are lit from six directions, so twelve views of each site give its slope.
   b) Solve for the thickness that has those slopes.
   c) Grow a new crystal from nothing, at every beat trying all four airs, and keep the few
      whose ice would have looked like the picture. The letters are the weather that wins. */
const wedge = N => { const s = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= i && i + j <= N; j++) s.push(i, j); return s; };
const RAYS = (() => { const o = []; for (let k = 0; k < 6; k++) for (const f of [1, -1]) o.push([Math.cos(k * Math.PI / 3), Math.sin(k * Math.PI / 3), k * Math.PI / 3, f]); return o; })();
function look(img, geo, sites, phi) { // mean brightness and directional signal at each site
  const { w, h, Y } = img, { cx, cy, ppc } = geo, n = sites.length / 2, m0 = new Float64Array(n), zx = new Float64Array(n), zy = new Float64Array(n), seen = new Uint8Array(n);
  const C = RAYS.map(r => Math.cos(Math.PI / 2 - r[2] - phi)), D = RAYS.map(r => Math.sin(Math.PI / 2 - r[2] - phi) * r[3]), v = new Float64Array(12), on = new Uint8Array(12);
  for (let s = 0; s < n; s++) {
    const X = sites[s * 2] + sites[s * 2 + 1] / 2, Q = sites[s * 2 + 1] * S3 / 2; let m = 0, x = 0, y = 0, ok = 0;
    for (let k = 0; k < 12; k++) {
      const [c, d, , f] = RAYS[k], px = cx + (X * d + f * Q * c) * ppc, py = cy - (X * c - f * Q * d) * ppc, a = Math.floor(px), b = Math.floor(py);
      if (a < 0 || b < 0 || a + 1 >= w || b + 1 >= h) { on[k] = 0; continue; }
      const u = px - a, t = py - b, q = b * w + a; v[k] = (Y[q] * (1 - u) + Y[q + 1] * u) * (1 - t) + (Y[q + w] * (1 - u) + Y[q + w + 1] * u) * t; on[k] = 1; ok++; m += v[k]; x += v[k] * C[k]; y += v[k] * D[k];
    }
    if (ok < 6) continue; m /= ok; x *= 2 / ok; y *= 2 / ok;
    for (let round = 0; round < 6; round++) { // least squares on the copies that agree
      if (ok < 12) { let c = 0, d = 0, cc = 0, cd = 0, dd = 0, z = 0, zc = 0, zd = 0; for (let k = 0; k < 12; k++) if (on[k]) { const a = C[k], b = D[k]; c += a; d += b; cc += a * a; cd += a * b; dd += b * b; z += v[k]; zc += v[k] * a; zd += v[k] * b; }
        const A = ok * cc - c * c, B = ok * cd - c * d, E = ok * dd - d * d, F = ok * zc - c * z, G = ok * zd - d * z, det = A * E - B * B; if (det < 1e-3 * ok ** 4 * .25) { ok = 0; break; } x = (F * E - G * B) / det; y = (G * A - F * B) / det; m = (z - c * x - d * y) / ok; }
      let far = 0, bad = -1; for (let k = 0; k < 12; k++) if (on[k]) { const e = Math.abs(v[k] - m - x * C[k] - y * D[k]); if (e > far) { far = e; bad = k; } }
      if (far < .17 || ok <= 6) break; on[bad] = 0; ok--;
    }
    if (ok >= 6) { m0[s] = m; zx[s] = x / 2; zy[s] = y / 2; seen[s] = 1; }
  }
  return { m0, zx, zy, seen, n };
}
function solve(ob, sites, index, hh, gx, gy, wg, wh, lamH) { // least squares by conjugate gradients
  const n = ob.n, m = KER.length, reg = .0005, nb = new Int32Array(n * m);
  for (let s = 0; s < n; s++) for (let q = 0; q < m; q++) nb[s * m + q] = index(sites[s * 2] + KER[q][0], sites[s * 2 + 1] + KER[q][1]);
  const h = new Float64Array(n), x = new Float64Array(n), y = new Float64Array(n);
  const back = out => { out.fill(0); for (let s = 0; s < n; s++) for (let q = 0, z = s * m; q < m; q++, z++) { const t = nb[z]; if (t >= 0) out[t] += KER[q][4] * h[s] + KER[q][2] * x[s] + KER[q][3] * y[s]; } };
  const mul = (c, out) => { for (let s = 0; s < n; s++) { let a = 0, b = 0, d = 0; for (let q = 0, z = s * m; q < m; q++, z++) { const t = nb[z]; if (t < 0) continue; const v = c[t]; a += KER[q][4] * v; b += KER[q][2] * v; d += KER[q][3] * v; } h[s] = a * wh[s] * lamH; x[s] = b * wg[s]; y[s] = d * wg[s]; } back(out); for (let s = 0; s < n; s++) out[s] += reg * c[s]; };
  for (let s = 0; s < n; s++) { h[s] = hh[s] * wh[s] * lamH; x[s] = gx[s] * wg[s]; y[s] = gy[s] * wg[s]; }
  const c = new Float64Array(n), r = new Float64Array(n); back(r); const p = r.slice(), Ap = new Float64Array(n); let rr = 0; for (const v of r) rr += v * v; const r0 = rr;
  for (let k = 0; k < 60 && rr > r0 * 1e-7; k++) { mul(p, Ap); let pa = 0; for (let s = 0; s < n; s++) pa += p[s] * Ap[s]; const al = rr / pa; let r2 = 0; for (let s = 0; s < n; s++) { c[s] += al * p[s]; r[s] -= al * Ap[s]; r2 += r[s] * r[s]; } const be = r2 / rr; rr = r2; for (let s = 0; s < n; s++) p[s] = r[s] + be * p[s]; }
  return c;
}
const probe = new Flake();           // only its indexing is used
class Picture { // a photograph seen through one guess of centre and scale
  constructor(img, geo, sh, N, { quick = false, known = null } = {}) {
    this.sh = sh; this.N = N = Math.min(MAXR, N + (N & 1)); const sites = wedge(N), ob = look(img, geo, sites, sh.phi), n = ob.n, len = (N + 4) * probe.S; this.geo = geo;
    const idx = new Int32Array(len).fill(-1); for (let s = 0; s < n; s++) idx[probe.at(sites[s * 2], sites[s * 2 + 1])] = s;
    const index = (i, j) => { if (i < 0) { i = -i; j = -j; } if (i + j < 0 || i < 0) return -1; const q = probe.at(i, j); return q < 0 || q >= len ? -1 : idx[q]; };
    const gx = new Float64Array(n), gy = new Float64Array(n), wg = new Float64Array(n), wh = new Float64Array(n), hh = new Float64Array(n), mi = new Uint16Array(n);
    for (let s = 0; s < n; s++) { const z = Math.hypot(ob.zx[s], ob.zy[s]); let q = 0; while (q < sh.top && sh.A1[q] < z) q++; const m = q / 100; mi[s] = q; if (z > 1e-7) { gx[s] = m * ob.zx[s] / z; gy[s] = m * ob.zy[s] / z; } wg[s] = ob.seen[s] / (1 + 3 * m ** 4); wh[s] = ob.seen[s] * (1 - sh.r[q]) ** 2; hh[s] = sh.thick(ob.m0[s], q); }
    const put = src => { const o = new Float64Array(len); for (let s = 0; s < n; s++) o[probe.at(sites[s * 2], sites[s * 2 + 1])] = src[s]; return o; };
    this.zx = put(ob.zx); this.zy = put(ob.zy); this.ok = put(ob.seen); this.m0 = put(ob.m0);
    if (!quick) this.E = put(solve(ob, sites, index, hh, gx, gy, wg, wh, .004).map(v => Math.max(0, v)));
    // Blur and compression lift the mean brightness. Learn by how much from the picture itself.
    let g = .955, off = .04; if (!quick) {
      const ghost = known || { a: this.E.map(v => v > .3 ? 1 : 0), c: this.E, S: probe.S, O: probe.O }, W = known ? 150 : 700, r = [0, 0, 0]; let k = 0, x = 0, y = 0, xx = 0, xy = 0;
      for (const p of [.25, .6]) { const v = g * p + off; k += W; x += W * p; y += W * v; xx += W * p * p; xy += W * p * v; }   // a typical picture, until this one has said enough
      for (let s = 6; s < n; s++) { const q = probe.at(sites[s * 2], sites[s * 2 + 1]); if (!this.ok[q] || (known ? !known.a[q] || known.n[q] < 6 : this.E[q] < .55)) continue; this.miss(ghost, q, r); const p = this.m0[q] - r[0], v = this.m0[q]; k++; x += p; y += v; xx += p * p; xy += p * v; }
      g = Math.min(1.2, Math.max(.6, (k * xy - x * y) / (k * xx - x * x))); off = (y - g * x) / k;
    }
    for (let s = 0; s < n; s++) { ob.m0[s] = (ob.m0[s] - off) / g; hh[s] = sh.thick(ob.m0[s], mi[s]); } this.gain = g; this.off = off; this.m0 = put(ob.m0); this.E = put(solve(ob, sites, index, hh, gx, gy, wg, wh, .02).map(v => Math.max(0, v)));
    this.ice = 0; for (let q = 0; q < len; q++) if (this.E[q] > .5) this.ice++;
  }
  miss(f, q, out) { // observed minus expected at one site; sites not yet frozen borrow the solved thickness
    const { S, O } = f, { E, sh } = this, i = (q - O) / S | 0, j = q - O - i * S; let h = 0, x = 0, y = 0;
    for (const [u, v, a, b, w] of KER) { let p = i + u, r = j + v; if (p < 0) { p = -p; r = -r; } if (r < 0) { p += r; r = -r; } if (r > p) { const t = p; p = r; r = t; } if (r < 0) { p += r; r = -r; } if (p < 0 || p + r > MAXR) continue; const z = p * S + r + O, c = f.a[z] ? f.c[z] : E[z] || 0; h += w * c; x += a * c; y += b * c; }
    const m = Math.hypot(x, y), t = Math.min(298.999, m * 100), k = t | 0, g = t - k, A1 = sh.A1[k] * (1 - g) + sh.A1[k + 1] * g, A0 = sh.A0[k] * (1 - g) + sh.A0[k + 1] * g, r = sh.r[k] * (1 - g) + sh.r[k + 1] * g, s = m > 1e-9 ? A1 / m : 0;
    out[0] = this.m0[q] - sh.body(h) * (1 - r) - A0; out[1] = this.zx[q] - x * s; out[2] = this.zy[q] - y * s; return out;
  }
}
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], tmp = [0, 0, 0];
const TRUST = [6, 1, 9, 2.5].map(v => (255 / v) ** 2), CAP = 10, PAR = 1;   // grey levels of doubt: surrounded sites, then edge sites
class Guess { // one possible beginning of the letter, and how well it explains the picture
  constructor() { this.f = new Flake(); this.rd = null; this.tot = 0; this.path = null; const n = this.f.a.length; this.r = new Float32Array(n); this.mark = new Uint32Array(n); this.tick = 0; }
  copy(o) { this.f.copy(o.f); this.rd = o.rd.clone(); this.tot = o.tot; this.path = o.path; this.r.set(o.r.subarray(0, Math.min(this.r.length, (o.f.R + 4) * o.f.S))); return this; }
  advance(d) { const st = this.rd.st, ch = this.rd.push(d); beat(this.f, d); if (ch) settle(this.f, st, this.rd.st, ch); this.path = { d, up: this.path }; }
  see(pic, z) { let e = CAP; if (pic.ok[z]) { pic.miss(this.f, z, tmp); const s = this.f.n[z] === 6 ? 0 : 2; e = Math.min(tmp[0] * tmp[0] * TRUST[s] + (tmp[1] * tmp[1] + tmp[2] * tmp[2]) * TRUST[s + 1], CAP); } e -= PAR; this.tot += e - this.r[z]; this.r[z] = e; }
  weigh(pic) { // judge the new sites, and again their neighbours, whose surroundings are now better known
    const f = this.f, { S, O } = f, T = ++this.tick, look = z => { if (this.mark[z] === T || !f.a[z]) return; this.mark[z] = T; this.see(pic, z); };
    for (const z of f.fresh) this.r[z] = 0;
    for (const z of f.fresh) { look(z); const i = (z - O) / S | 0, j = z - O - i * S; for (const [u, v] of NEAR) if (i + u >= 0) look(f.at(i + u, j + v)); }
  }
  again(pic) { const f = this.f; this.r.fill(0); this.tot = 0; for (let i = 0; i <= f.tip; i++) for (let j = 0, J = Math.min(i, f.tip - i); j <= J; j++) { const z = i * f.S + j + f.O; if (f.a[z]) this.see(pic, z); } }
  get fit() { return this.tot / this.f.count + PAR; }        // 1 is a perfect match, 10 is no match at all
  digits() { const o = []; for (let p = this.path; p; p = p.up) o.push(p.d); return o.reverse(); }
}
let SPROUTS = null;                                           // every way a letter can begin, three beats deep
const sprouts = () => { if (SPROUTS) return SPROUTS; const root = new Guess(); root.f.begin(); root.rd = new Reader(); const g = new Guess();
  const grow = (from, deep) => { const kids = []; for (let d = 0; d < 4; d++) { if (from.rd.clone().push(d) === undefined) continue; const k = deep === 2 ? g.copy(from) : new Guess().copy(from); k.advance(d); const f = k.f, z = (f.tip + 6) * f.S, on = []; for (let q = 0; q < z; q++) if (f.a[q]) on.push(q); kids.push({ a: f.a.slice(0, z), c: f.c.slice(0, z), n: f.n.slice(0, z), S: f.S, O: f.O, on, kids: deep < 2 ? grow(k, deep + 1) : null }); } return kids; };
  return SPROUTS = grow(root, 0); };
const likeness = (pic, f) => { let s = 0; for (const z of f.on) { let e = CAP; if (pic.ok[z]) { pic.miss(f, z, tmp); const t = f.n[z] === 6 ? 0 : 2; e = Math.min(CAP, tmp[0] * tmp[0] * TRUST[t] + (tmp[1] * tmp[1] + tmp[2] * tmp[2]) * TRUST[t + 1]); } s += e; } return s / f.on.length; };
const SURE = 140, WIDTH_MAX = 6;                              // a guess this far behind the leader is dropped
class Reading { // the search itself, one beat at a time
  constructor() { const g = new Guess(); g.f.begin(); g.rd = new Reader(); this.beam = [g]; this.pool = []; this.k = 0; this.best = null; this.worse = 0; this.left = Infinity; }
  get top() { return this.beam[0]; }
  aim(pic) { this.pic = pic; for (const g of this.beam) g.again(pic); this.beam.sort((a, b) => a.tot - b.tot); this.best = null; this.worse = 0; }
  over(g) { const { E } = this.pic, { a } = g.f; let u = 0; for (let q = 0; q < E.length; q++) if (E[q] > .5 && !a[q]) u++; return u; }   // ice in the picture this guess has not explained
  step(whole = true) { // false when the letter has ended
    const { pic, pool } = this, next = [];
    for (const b of this.beam) for (let d = 0; d < 4; d++) { if (b.rd.clone().push(d) === undefined) continue; const g = (pool.pop() || new Guess()).copy(b); g.advance(d); g.weigh(pic); next.push(g); }
    if (!next.length) return false; this.k++;
    next.sort((a, b) => a.tot - b.tot); pool.push(...this.beam); this.beam = next.filter((g, i) => i < WIDTH_MAX && g.tot < next[0].tot + SURE); pool.push(...next.slice(this.beam.length));
    const top = this.top; if (full(top.f)) whole = true; if (!whole) return true;
    this.left = this.over(top);
    // The letter ends where the ice ends: the best stopping point explains most and invents least.
    let done = null; for (const g of this.beam) if (g.rd.clean) { const left = g === top ? this.left : this.over(g), s = g.tot + 5 * left; if (!done || s < done.score) done = { score: s, g, left }; }
    if (done && (!this.best || done.score < this.best.score)) { const { g, left, score } = done; this.best = { score, left, digits: g.digits(), text: g.rd.text, fit: g.fit, count: g.f.count, tip: g.f.tip }; this.worse = 0; } else this.worse++;
    return !(full(top.f) || this.best && this.worse > 4 && top.tot + 5 * this.left > this.best.score + 300);
  }
}

/* ---------- 6. Finding ----------
   Nobody tells the reader which lamp was used, where the flake is or how large. Six-fold
   symmetry gives the centre. The scale comes from the heart of the crystal: only at the right
   size do the first few beats of some letter look like it. */
const line = (r, g, b, A, B) => { const x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], t = Math.min(1, Math.max(0, ((r - A[0]) * x + (g - A[1]) * y + (b - A[2]) * z) / (x * x + y * y + z * z))), u = r - A[0] - t * x, v = g - A[1] - t * y, w = b - A[2] - t * z; return u * u + v * v + w * w; };
const ground = l => [l.ground[0], l.ground[1], l.dry].map(c => hex(c).map(v => v * 255));
const offGround = (r, g, b, T) => Math.sqrt(Math.min(line(r, g, b, T[0], T[1]), line(r, g, b, T[0], T[2]), line(r, g, b, T[1], T[2])));
class Search {
  constructor(img, lamps) {
    const { w, h, data } = img; this.img = img; img.Y = new Float32Array(w * h); for (let q = 0; q < w * h; q++) img.Y[q] = (.299 * data[q * 4] + .587 * data[q * 4 + 1] + .114 * data[q * 4 + 2]) / 255;
    const names = Object.keys(lamps), T = names.map(n => ground(lamps[n])), votes = names.map(() => 0), step = Math.max(1, Math.sqrt(w * h / 8000)); let all = 0;
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) { const q = ((y | 0) * w + (x | 0)) * 4; let m = 20, k = -1; for (let t = 0; t < T.length; t++) { const d = offGround(data[q], data[q + 1], data[q + 2], T[t]); if (d < m) { m = d; k = t; } } if (k >= 0) votes[k]++; all++; }
    const k = votes.indexOf(Math.max(...votes)); this.lamp = names[k]; this.T = T[k]; this.known = votes[k] / all; this.shade = new Shade(lamps[this.lamp]);
  }
  ice(x, y) { const { w, h, data } = this.img; x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return 0; const q = (y * w + x) * 4; return Math.min(1, Math.max(0, (offGround(data[q], data[q + 1], data[q + 2], this.T) - 12) / 40)); }
  frame() { // the crystal may be a picture inside a picture, say a screenshot of a chat: find the rectangle that is mostly ground
    const { w, h } = this.img, u = Math.max(w, h) / 160, gw = Math.max(1, Math.round(w / u)), gh = Math.max(1, Math.round(h / u)), G = new Float32Array(gw * gh), sum = new Float32Array(gw);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let a = 0; a < 16; a++) s += this.ice((x + ((a & 3) + .5) / 4) * u, (y + ((a >> 2) + .5) / 4) * u); G[y * gw + x] = 1 - s / 16 * 1.2; }
    let best = 0, b = [0, 0, gw, gh]; for (let y0 = 0; y0 < gh; y0++) { sum.fill(0); for (let y1 = y0; y1 < gh; y1++) { let s = 0, from = 0; for (let x = 0; x < gw; x++) { sum[x] += G[y1 * gw + x]; s += sum[x]; if (s <= 0) { s = 0; from = x + 1; } else if (s > best) { best = s; b = [from, y0, x + 1, y1 + 1]; } } } }
    const [x0, y0, x1, y1] = [b[0] && b[0] + .5, b[1] && b[1] + .5, b[2] === gw ? gw : b[2] - .5, b[3] === gh ? gh : b[3] - .5].map((v, i) => Math.min(i & 1 ? h : w, Math.round(v * u)));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  centres() { // on a small map: where is the picture most like itself, turned by sixths and mirrored?
    const { w, h } = this.img, u = Math.max(w, h) / 96, gw = Math.max(1, Math.round(w / u)), gh = Math.max(1, Math.round(h / u)), J = new Float32Array(gw * gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let a = 0; a < 16; a++) s += this.ice((x + ((a & 3) + .5) / 4) * u, (y + ((a >> 2) + .5) / 4) * u); J[y * gw + x] = s / 16; }
    const near = []; for (let r = 1; r < 60; r++) for (const t of [0, 10, 20, 30]) for (const [, , a, f] of RAYS) { const p = a + f * t * Math.PI / 180; near.push(Math.round(r * Math.sin(p)), Math.round(-r * Math.cos(p))); }
    const found = [], at = Int16Array.from(near);
    for (let cy = 2; cy < gh - 2; cy += 2) for (let cx = 2; cx < gw - 2; cx += 2) {
      let s = 0, top = 0, R = 0; for (let k = 0, z = 0; z < at.length; k++) { let m = 0, q = 0; for (let c = 0; c < 12; c++, z += 2) { const a = cx + at[z], b = cy + at[z + 1]; if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const v = J[b * gw + a]; m += v; q += v * v; } m /= 12; q = q / 12 - m * m; const r = 1 + (k >> 2); s += r * (m * m - 2 * q); if (s > top) { top = s; R = r; } else if (s < top - 400) break; }
      if (top > 0) found.push({ s: top, cx: (cx + .5) * u - .5, cy: (cy + .5) * u - .5, R: (R + 1) * u });
    }
    found.sort((a, b) => b.s - a.s); const o = []; for (const c of found) { if (o.length === 4) break; if (c.s > found[0].s * .3 && o.every(d => Math.hypot(c.cx - d.cx, c.cy - d.cy) > 5 * u)) o.push(c); } return o;
  }
  levels() { let l = { w: this.img.w, h: this.img.h, Y: this.img.Y }; const o = [l]; while (Math.max(l.w, l.h) > 180) { const w = l.w >> 1, h = l.h >> 1, Y = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = 2 * (y * l.w + x); Y[y * w + x] = (l.Y[q] + l.Y[q + 1] + l.Y[q + l.w] + l.Y[q + l.w + 1]) / 4; } o.push(l = { w, h, Y }); } return o; }
  sharpen(c) { // the exact centre: turned and mirrored copies must differ only as the lamps explain
    this.pyramid ||= this.levels(); const phi = this.shade.phi, C = RAYS.map(r => Math.cos(Math.PI / 2 - r[2] - phi)), D = RAYS.map(r => Math.sin(Math.PI / 2 - r[2] - phi) * r[3]), pts = [];
    for (let k = 0; k < 500; k++) { const r = Math.sqrt((k + .5) / 500), t = (k * .6180339887 % 1) * Math.PI / 6; pts.push(RAYS.map(([, , a, f]) => [r * Math.sin(a + f * t), -r * Math.cos(a + f * t)])); }
    const odd = (l, cx, cy, R) => { let bad = 0, all = 0, sum = 0, n = 0; for (const p of pts) { let m = 0, q = 0, x = 0, y = 0, ok = 0; for (let k = 0; k < 12; k++) { const X = cx + p[k][0] * R, Y = cy + p[k][1] * R, a = Math.floor(X), b = Math.floor(Y); if (a < 0 || b < 0 || a + 1 >= l.w || b + 1 >= l.h) break; const u = X - a, t = Y - b, z = b * l.w + a, v = (l.Y[z] * (1 - u) + l.Y[z + 1] * u) * (1 - t) + (l.Y[z + l.w] * (1 - u) + l.Y[z + l.w + 1] * u) * t; ok++; m += v; q += v * v; x += v * C[k]; y += v * D[k]; } if (ok < 12) continue; bad += Math.min(.12, q - m * m / 12 - (x * x + y * y) / 6); all += q; sum += m; n += 12; } return n ? bad / (all - sum * sum / n + 1e-6) : 9; };
    let { cx, cy, R } = c, e = 9; for (let k = this.pyramid.length - 1; k >= 0; k--) { const l = this.pyramid[k], g = 2 ** k; let x = (cx + .5) / g - .5, y = (cy + .5) / g - .5; e = odd(l, x, y, R / g); for (const st of k ? [1, .5] : [1, .5, .25, .1]) for (let moves = 0, on = true; on && moves < 12; moves++) { on = false; const x0 = x, y0 = y; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (!a && !b || st < 1 && Math.max(Math.abs(a), Math.abs(b)) > 1) continue; const v = odd(l, x0 + a * st, y0 + b * st, R / g); if (v < e) { e = v; x = x0 + a * st; y = y0 + b * st; on = true; } } } cx = (x + .5) * g - .5; cy = (y + .5) * g - .5; }
    return { cx, cy, R, odd: e };
  }
  reach({ cx, cy, R }) { // how far the ice goes, measured to the side of a hexagon. A crystal is one piece: walk outwards and stop at the first real gap
    const v = new Float64Array(12), at = H => { let most = 0; for (let k = 0, n = Math.min(400, Math.max(8, H * .433 | 0)); k <= n; k++) { const Q = k / n * .433 * H, X = H - Q / S3; for (let i = 0; i < 12; i++) { const [c, d, , f] = RAYS[i]; v[i] = this.ice(cx + X * d + f * Q * c, cy - X * c + f * Q * d); } v.sort(); let m = 0; for (let i = 0; i < 8; i++) m += v[i]; if (m > most) most = m; } return most / 8; };   // words or stray flakes may hide in four directions of the twelve, never in all
    const st = Math.max(1, R / 100); let H = R * .5, end = H; for (; H < R || H - end < Math.max(4, end * .03); H += st) if (at(H) >= .2) end = H;
    H = end + st; while (H > end && at(H) < .2) H -= .25; return H;
  }
  *scales(c, H) { // try every size the crystal could have
    const T = [], o = []; for (let t = 8; t <= MAXR - 8 && H / (t + 1.65) > 1.2; t += t < 40 ? .5 : 1) T.push(H / (t + 1.65));
    for (const ppc of T) { const pic = new Picture(this.img, { cx: c.cx, cy: c.cy, ppc }, this.shade, 24, { quick: true }); let level = sprouts(), best = null; while (level) { const r = level.map(f => ({ f, e: likeness(pic, f) })).sort((a, b) => a.e - b.e).slice(0, 2); best = r[0]; level = best.f.kids && r.flatMap(q => q.f.kids); } o.push({ ppc, e: best.e }); if (o.length % 8 === 0) yield { stage: 'sizing', part: o.length / T.length }; }
    return o.sort((a, b) => a.e - b.e);
  }
  hone(geo, f) { // move and stretch until the slopes of the regrown ice lie on those in the picture
    const { S, O, a, n } = f, { shade: sh, img } = this, all = [], P = []; let from = Math.min(6, f.tip * .3);
    for (let i = 0; i <= f.tip; i++) for (let j = 0, J = Math.min(i, f.tip - i); j <= J; j++) { const z = i * S + j + O; if (a[z] && n[z] === 6 && i + j > from) all.push(i, j); }
    const every = Math.max(1, Math.ceil(all.length / 2 / 900)), sites = []; for (let k = 0; k < all.length / 2; k += every) sites.push(all[2 * k], all[2 * k + 1]);
    for (let k = 0; k < sites.length; k += 2) { let x = 0, y = 0; for (const [u, v, p, q] of KER) { const z = f.at(sites[k] + u, sites[k + 1] + v), c = a[z] ? f.c[z] : 0; x += p * c; y += q * c; } const m = Math.hypot(x, y), t = Math.min(298, m * 100) | 0, s = m > 1e-9 ? sh.A1[t] / m : 0; P.push(x * s, y * s); }
    const cost = g => { const o = look(img, g, sites, sh.phi); let c = 0; for (let k = 0; k < o.n; k++) { if (!o.seen[k]) { c += .02; continue; } const x = o.zx[k] - P[2 * k], y = o.zy[k] - P[2 * k + 1]; c += Math.min(.02, x * x + y * y); } return c; };
    let g = { ...geo }, e = cost(g); if (sites.length < 60) return g;
    for (let st = .4; st > .03; st /= 2) for (let on = true, moves = 0; on && moves < 8; moves++) { on = false; for (const [dx, dy, ds] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const t = { cx: g.cx + dx * st * g.ppc, cy: g.cy + dy * st * g.ppc, ppc: g.ppc * (1 + ds * st / f.tip) }, c = cost(t); if (c < e) { e = c; g = t; on = true; } } }
    return g;
  }
}
function* decipher(img, lamps) { // from nothing but pixels
  const whole = new Search(img, lamps); if (whole.known < .01) return { error: 'ground' };
  const { x, y, w, h } = whole.frame(); if (w > img.w * .92 && h > img.h * .92) return yield* unriddle(whole);
  const data = new Uint8ClampedArray(w * h * 4); for (let r = 0; r < h; r++) data.set(img.data.subarray(((y + r) * img.w + x) * 4, ((y + r) * img.w + x + w) * 4), r * w * 4);
  const it = unriddle(new Search({ w, h, data }, lamps)), back = o => { const move = p => ({ ...p, cx: p.cx + x, cy: p.cy + y }); if (o.geo) o = { ...o, geo: move(o.geo) }; return o.cx === undefined ? o : move(o); };
  for (;;) { const r = it.next(); if (r.done) return back(r.value); yield back(r.value); }
}
function* unriddle(se) {
  const { img } = se; if (se.known < .2) return { error: 'ground' }; yield { stage: 'lamp', lamp: se.lamp };
  const spots = se.centres().map(c => se.sharpen(c)).sort((a, b) => a.odd - b.odd); if (!spots.length || spots[0].odd > .08) return { error: 'flake' };   // real ones stay under .02
  const c = spots[0], H = se.reach(c); if (H < 12) return { error: 'flake' }; yield { stage: 'centre', lamp: se.lamp, cx: c.cx, cy: c.cy, reach: H };
  const sizes = yield* se.scales(c, H), tries = []; yield { stage: 'size', ppc: sizes[0].ppc };
  for (const s of sizes) { if (tries.length === 3 || s.e > 9) break; if (tries.every(t => Math.abs(t.ppc / s.ppc - 1) > .012)) tries.push({ cx: c.cx, cy: c.cy, ppc: s.ppc }); }
  let pick = null; for (let geo of tries) { // a longer look at the best few sizes
    const r = new Reading(); r.aim(new Picture(img, geo, se.shade, 44)); for (let k = 0; k < 8; k++) if (!r.step(false)) break;
    geo = se.hone(geo, r.top.f); r.aim(new Picture(img, geo, se.shade, 44, { known: r.top.f })); const e = r.top.fit; if (!pick || e < pick.e) pick = { e, r, geo }; if (e < 3) break;
  }
  if (!pick) return { error: 'flake' };
  let { r, geo } = pick; const N = Math.min(MAXR, Math.ceil(H / geo.ppc) + 4); let seen = 44;
  const aim = far => { const f = r.top.f; geo = se.hone(geo, f); seen = Math.min(N, far); r.aim(new Picture(img, geo, se.shade, seen, { known: f })); }; if (N < 60) aim(N);
  for (let next = 30, go = true; go;) {
    go = r.step(seen === N); const f = r.top.f; yield { stage: 'read', lamp: se.lamp, geo, text: r.top.rd.text, digits: r.top.digits(), fit: r.top.fit, k: r.k };
    if (go && f.tip > next && (seen < N || r.left > 60)) { aim(Math.ceil(f.tip * 1.9)); next = Math.min(f.tip * 1.35, seen < N ? seen - 12 : 1e9); }   // keep the edge of the crystal well inside what has been measured
  }
  return { ...r.best, lamp: se.lamp, geo, ice: r.pic.ice, error: !r.best || r.best.fit > 6.5 || r.best.left > r.pic.ice * .25 ? 'lost' : null };
}
return { LET, START, encodeChar, Reader, Flake, pack, WIDTH: probe.S, beat, settle, full, room, CLOUDS, INITIALS, NAMES, cloudFor, LIGHT, Shade, Picture, Guess, Reading, Search, decipher, probe, MAXR, KER, hex, luma, S3 };
}
