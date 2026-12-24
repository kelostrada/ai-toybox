/* music.js — note names, what the ear hears, and the art of never repeating yourself. */
(function (root) {
  'use strict';
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  function note(f) {
    const m = 69 + 12 * Math.log2(f / 440), k = Math.round(m), c = Math.round((m - k) * 100);
    return { name: NAMES[((k % 12) + 12) % 12], oct: Math.floor(k / 12) - 1, cents: c, midi: m, text: NAMES[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1) };
  }
  const signed = (c) => (c > 0 ? '+' + c : c < 0 ? '−' + -c : '±0');

  /* a note name set properly: few fonts carry a flat, so it is drawn */
  const SIGN = { '♯': '<svg class="acc" viewBox="0 0 10 20" aria-hidden="true"><path d="M3.3 3.2V18.6M6.7 1.4V16.8"/><path class="b" d="M.8 8.3 9.2 5.5M.8 14.1 9.2 11.3"/></svg>', '♭': '<svg class="acc" viewBox="0 0 9 20" aria-hidden="true"><path d="M1.7 1V17.6C5 15.4 7.8 13 7.8 10.4 7.8 7.7 4 7.5 1.7 10.8"/><path class="b" d="M7.3 9.2C7.8 11 7 12.6 5.6 14.2"/></svg>' };
  function engrave(el, n) { const L = n.name[0], s = n.name[1]; el.innerHTML = L + (s ? SIGN[s] : '') + '<sub>' + n.oct + '</sub>'; el.setAttribute('aria-label', L + (s === '♯' ? ' sharp ' : s ? ' flat ' : ' ') + n.oct); }

  /* The strike note is not in the metal. When the nominal, superquint and octave
   * nominal stand near 2 : 3 : 4 the ear supplies the missing 1. Shapes that do not
   * do that are heard at whichever low partial carries most sound. */
  const ear = (f) => { const q = f * f; return 1.2589 * (148693636 * q * q) / ((q + 424.4) * Math.sqrt((q + 11599) * (q + 544496)) * (q + 148693636)); }; // A-weighting
  function heard(parts) {
    const g = (n, i) => parts.find((p) => p.n === n && p.i === i), e = (p) => p.amp * ear(p.f);
    const N = g(4, 0), S = g(5, 0), O = g(6, 0);
    if (N && S && O && N.f < 3200) {
      const s = S.f / N.f, o = O.f / N.f; let low = 0; for (const p of parts) if (p.f < N.f * .98) low += e(p) * e(p);
      if (s > 1.38 && s < 1.56 && o > 1.82 && o < 2.16 && Math.hypot(e(N), e(S), e(O)) > .5 * Math.sqrt(low)) return { f: N.f / 2, virtual: true };
    }
    let best = null, bs = 0; for (const p of parts) { const w = p.amp * Math.pow(p.alpha, -.75) * Math.pow(1 + p.f / 900, -.9) / (1 + 8100 / (p.f * p.f)); if (w > bs) { bs = w; best = p; } }
    return { f: best ? best.f : N.f / 2, virtual: false };
  }

  /* English bell weights: hundredweight-quarters-pounds */
  function cwt(kg) { let lb = Math.round(kg * 2.20462); const c = Math.floor(lb / 112); lb -= c * 112; const q = Math.floor(lb / 28); lb -= q * 28; return `${c}-${q}-${lb}`; }

  /* ---- change ringing ---- */
  // place notation: 'x' swaps every pair; digits name the bells that stay put
  function apply(row, pn) {
    const r = row.slice(), n = r.length, stay = pn === 'x' ? [] : pn.split('').map((d) => +d - 1);
    for (let i = 0; i < n; i++) { if (stay.includes(i)) continue; if (i + 1 < n && !stay.includes(i + 1)) { const t = r[i]; r[i] = r[i + 1]; r[i + 1] = t; i++; } }
    return r;
  }
  const split = (s) => s.match(/x|\d+/g);
  function lead(block, le) { const a = split(block); return a.concat(a.slice(0, -1).reverse(), [le]); } // palindromic half + lead end

  const METHODS = {
    rounds: { name: 'Rounds', lead: ['123456'], blurb: 'Straight down the scale. Where everything starts and finishes.' },
    hunt: { name: 'Plain hunt', lead: ['x', '16'], blurb: 'Every bell walks from the front to the back and home again.' },
    bob: { name: 'Plain Bob', lead: lead('x16x16x16', '12'), blurb: 'Plain hunt, with a twist each time the treble leads. Sixty rows, none the same.' },
    kent: { name: 'Kent Treble Bob', lead: lead('34x34.16x12x16x12x16', '16'), blurb: 'The treble dodges back a step in every place on its way through.' },
    cambridge: { name: 'Cambridge Surprise', lead: lead('x36x14x12x36x14x56', '12'), blurb: 'The one ringers are proudest of learning.' },
  };
  /* The whole extent of Plain Bob: 720 orders of six bells, each exactly once.
   * Leads end 12 (plain), 14 (bob) or 1234 (single); the calling is found by search. */
  const half = split('x16x16x16'), body = half.concat(half.slice(0, -1).reverse());
  const ENDS = { p: '12', b: '14', s: '1234' };
  function* rowsOf(m) { // rows forever, starting after rounds
    let row = [0, 1, 2, 3, 4, 5], k = 0;
    for (;;) { row = apply(row, m.lead[k % m.lead.length]); k++; yield row; }
  }
  function leadRows(head, end) { let r = head; const out = [r]; for (const pn of body) { r = apply(r, pn); out.push(r); } return { rows: out, next: apply(r, end) }; }
  /* All twelve rows of a lead depend only on its head, so the search walks 60 lead heads. */
  function extent() {
    const key = (r) => r.join(''), home = [0, 1, 2, 3, 4, 5], heads = new Map();
    const setOf = (h) => { const k = key(h); if (!heads.has(k)) heads.set(k, leadRows(h, '12').rows.map(key)); return heads.get(k); };
    const seen = new Set(), calls = [];
    const last = (h) => leadRows(h, '12').rows[11];
    let steps = 0;
    function go(h, depth) {
      if (++steps > 400000) return false;
      const ks = setOf(h); for (const k of ks) if (seen.has(k)) return false;
      ks.forEach((k) => seen.add(k));
      if (depth === 60) { // must come round
        for (const c of 'pbs') if (key(apply(last(h), ENDS[c])) === '012345') { calls.push(c); return true; }
      } else for (const c of 'pbs') { calls.push(c); if (go(apply(last(h), ENDS[c]), depth + 1)) return true; calls.pop(); }
      ks.forEach((k) => seen.delete(k)); return false;
    }
    if (!go(home, 1)) return null;
    const pn = []; for (const c of calls) pn.push(...body, ENDS[c]);
    return { calls: calls.join(''), lead: pn };
  }
  METHODS.extent = { name: 'All 720', lead: null, blurb: 'Every order six bells can go in, once each, then home. It takes about 25 minutes.' };

  root.Music = { note, engrave, signed, heard, cwt, apply, METHODS, rowsOf, extent };
})(typeof window !== 'undefined' ? window : globalThis);
