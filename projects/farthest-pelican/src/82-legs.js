/* ───────────────────────── the route ─────────────────────────
   m      metres from the pier                len    metres of road drawn in this panel
   cam    camera keys [progress, yaw, pitch, distance, look-at x, look-at y, field of view]
   look   where the bird looks [from, to, yaw, nod]; yaw < 0 is toward the reader
   loop   the stretch that repeats on the whole page, from: where it starts, shot: its camera
   stones little milestones [x, power of ten]                                              */
const LY = 9.4607304725808e15, LIGHT_DAY = 299792458 * 86400;
/* How far is "as far as it can possibly go"? In flat ΛCDM the most distant place anything leaving now can ever
   reach is c∫dt/a from today to forever = (c/H0)·∫₀¹ dx / √(Ωm·x³ + ΩΛ). Planck 2018: H0 = 67.4, Ωm = 0.315. */
const HORIZON = (() => { const Om = .315, H0 = 67.4, n = 2000; let s = 0; for (let i = 0; i <= n; i++) { const x = i / n; s += (i === 0 || i === n ? 1 : i & 1 ? 4 : 2) / sqrt(Om * x * x * x + 1 - Om); } return 299792.458 / H0 * (s / n / 3) * 3.0856775814913673e22; })();

const LEGS = [
  { id: 'pier', name: 'The pier', far: '0 km', m: 40, len: 64, say: 'How far can a pelican ride a bicycle?', stones: [[1.35, 0], [10, 1]],
    cam: [[0, .05, .035, 6.9, .34, 1.06, 23], [.30, .02, .03, 6.5, .36, 1.04, 23], [.60, .52, .13, 6.6, .20, 1.04, 25], [.84, .20, .06, 6.8, .28, 1.07, 24]],
    look: [[.05, .13, -1.2, .02], [.46, .56, .9, .10]], loop: [4, 60], from: 10, shot: [.16, .05, 6.9, .26, 1.10, 24] },
  { id: 'clouds', name: 'Above the weather', far: '10 km up', m: 1e4, len: 64, say: 'Ten kilometres up. Look, no hands.', stones: [[12, 4]], spread: [.20, .31, .78, .88],
    cam: [[.10, .10, .04, 7.0, .3, 1.15, 24], [.36, .92, .14, 6.9, .05, 1.14, 27], [.66, .70, .08, 7.1, .08, 1.22, 27], [.92, .10, .03, 7.0, .3, 1.15, 24]],
    look: [[.36, .48, -.75, -.05]], loop: [6, 60], from: 20, shot: [.86, .12, 7.0, .05, 1.14, 27] },
  { id: 'edge-of-space', name: 'The Kármán line', far: '100 km up', m: 1e5, len: 62, say: 'Space starts here. Try the bell.', stones: [[13, 5]],
    cam: [[.12, .02, .03, 7.4, .34, 1.22, 25], [.45, -.40, .10, 7.8, .25, 1.50, 29], [.82, .04, .03, 7.6, .34, 1.30, 26]],
    look: [[.20, .40, .75, .32]], loop: [6, 58], from: 24, shot: [-.18, .05, 7.7, .30, 1.42, 28] },
  { id: 'moon', name: 'The Moon', far: '384,400 km', m: 3.844e8, len: 80, say: 'Two years and five months of pedalling. Someone has left a golf ball.', stones: [[11, 8]],
    cam: [[.10, .05, .03, 7.4, .34, 1.20, 25], [.36, -.05, .05, 8.8, .30, 1.44, 27], [.62, .10, .05, 8.6, .32, 1.44, 27], [.88, .14, .05, 7.6, .32, 1.22, 25]],
    look: [[.10, .22, .95, .20], [.40, .50, .85, .06]], loop: [6, 60], from: 28, shot: [.0, .045, 8.4, .30, 1.50, 27] },
  { id: 'mars', name: 'Mars', far: '225 million km', m: 2.25e11, len: 66, say: 'Sunsets are blue here. The little helicopter broke a blade in 2024 and could use a lift.', stones: [[12, 11]],
    cam: [[.10, .04, .03, 7.2, .40, 1.14, 24], [.40, .10, .035, 7.8, .55, 1.25, 26], [.72, .30, .10, 6.9, .40, 1.04, 25], [.92, .08, .04, 7.0, .34, 1.10, 24]],
    look: [[.24, .44, .95, -.04]], loop: [6, 60], from: 17, shot: [.10, .035, 7.7, .42, 1.24, 26] },
  { id: 'saturn', name: 'Saturn’s rings', far: '1.4 billion km', m: 1.43e12, len: 62, say: '270,000 km across, about ten metres thick, and home to a moon shaped like ravioli.', stones: [[13, 12]],
    cam: [[.12, .04, .02, 8.0, .24, 1.80, 30], [.50, .10, .035, 8.6, .15, 2.05, 32], [.85, .02, .02, 7.9, .28, 1.75, 29]],
    look: [[.18, .46, .85, .16]], loop: [4, 58], from: 10, shot: [.06, .03, 8.3, .18, 1.90, 31] },
  { id: 'voyager', name: 'One light-day out', far: '25.9 billion km', m: LIGHT_DAY, len: 60, say: 'Voyager 1 needed 49 years to get here. The pelican borrows its record.', stones: [[11, 13]],
    cam: [[.12, .04, .02, 7.8, .34, 1.35, 26], [.46, .06, .02, 8.9, .50, 1.75, 28], [.85, .04, .02, 7.8, .34, 1.35, 26]],
    look: [[.26, .46, .8, .26]], loop: [20, 45], from: 25, shot: [.05, .02, 8.6, .42, 1.68, 28] },
  { id: 'cosmic-cliffs', name: 'The Cosmic Cliffs', far: '7,600 light-years', m: 7600 * LY, len: 58, say: 'These hills are gas and dust. New stars are still being born in them.', stones: [[12, 19]],
    cam: [[.12, .04, .02, 7.6, .32, 1.40, 27], [.50, -.20, .03, 8.0, .30, 1.70, 30], [.85, .04, .02, 7.6, .32, 1.40, 27]],
    look: [[.24, .44, .8, .30]], loop: [4, 54], from: 8, shot: [-.10, .025, 7.9, .30, 1.60, 29] },
  { id: 'black-hole', name: 'Sagittarius A*', far: '26,700 light-years', m: 26700 * LY, len: 62, say: 'Four million Suns, and none of them shining. The arch is the back of the disc, bent over the top.', stones: [[12, 20]],
    cam: [[.12, .03, .012, 8.0, .28, 1.62, 28], [.52, -.03, .012, 9.2, .22, 1.95, 30], [.85, .03, .012, 8.0, .28, 1.62, 28]],
    look: [[.20, .52, 1.0, .14]], loop: [4, 58], from: 8, shot: [.0, .012, 8.9, .24, 1.88, 30] },
  { id: 'andromeda', name: 'Andromeda', far: '2.5 million light-years', m: 2.5e6 * LY, len: 58, say: 'Seen from here, Earth is still 2.5 million years ago.', stones: [[12, 22]],
    cam: [[.12, .04, .085, 7.8, .32, 1.24, 27], [.50, .10, .115, 8.7, .30, 1.36, 30], [.85, .04, .085, 7.8, .32, 1.24, 27]],
    look: [[.20, .50, .85, .28]], loop: [4, 54], from: 10, shot: [.06, .11, 8.5, .28, 1.34, 29] },
  { id: 'deep-field', name: 'The Deep Field', far: '10 billion light-years', m: 1e10 * LY, len: 60, say: 'Every flower is a galaxy.', stones: [[12, 25]],
    cam: [[.12, .05, .03, 7.0, .34, 1.14, 24], [.50, .46, .12, 6.9, .20, 1.10, 26], [.85, .05, .03, 7.0, .34, 1.12, 24]],
    look: [[.18, .34, .5, -.22], [.46, .56, -1.1, -.04]], loop: [4, 56], from: 10, shot: [.22, .07, 7.1, .28, 1.14, 25] },
  { id: 'horizon', name: 'This far', far: '16.7 billion light-years', m: HORIZON, len: 40, say: 'Space is stretching. Nothing that leaves Earth today will ever get past here.', stones: [],
    cam: [[.1, .04, .02, 7.0, .36, 1.10, 24], [1, .04, .02, 7.0, .36, 1.10, 24]], look: [], loop: null, shot: [.04, .02, 7.0, .36, 1.10, 24] }
];
const CRUISE = 5, STROLL = 2.2, LAST = LEGS.length - 1, STOP = 13;                   // 18 km/h; the pace on the whole page; where the line of ink runs out

/* Metres on the clock at leg i, progress u. Honest metres on the pier. After that each panel stays close to its own
   distance, and the powers of ten go by in the gutters. */
function metresAt(i, u) {
  const near = (k, v) => k === 0 ? max(LEGS[0].len * v, 0) : k === LAST ? LEGS[k].m * (1 - .02 * exp(-max(v, 0) * 9)) : LEGS[k].m * (1 + .05 * (v - .5)), w = .20;
  if (u > 1 - w && i < LAST) { const a = log10(near(i, u)), b = log10(near(i + 1, u - 1)); return pow(10, mix(a, b, .5 * smoother(1 - w, 1, u))); }
  if (u < w && i > 0) { const a = log10(near(i - 1, 1 + u)), b = log10(near(i, u)); return pow(10, mix(a, b, .5 + .5 * smoother(0, w, u))); }
  return near(i, u);
}
const group = n => String(round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const WORDS = [[1e18, 'quintillion'], [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
const big = (n, unit) => { for (const [k, w] of WORDS) if (n >= k * .9995) { const q = n / k; return (q >= 99.95 ? String(round(q)) : q.toFixed(1)) + ' ' + w + ' ' + unit; } return (n >= 99.5 ? group(n >= 1e4 ? round(n / 100) * 100 : n) : n >= 9.95 ? String(round(n)) : n.toFixed(1)) + ' ' + unit; };
const sayFar = m => m < 999.5 ? round(m) + ' m' : m < 1.5e15 ? big(m / 1000, 'km') : big(m / LY, 'light-years');
const sayTime = m => { const s = m / CRUISE; if (s < 1.5) return 'one second'; if (s < 59.5) return round(s) + ' seconds'; if (s < 3570) return round(s / 60) + (round(s / 60) === 1 ? ' minute' : ' minutes'); if (s < 86400) return (s / 3600).toFixed(1) + ' hours'; const d = s / 86400; if (d < 60) return round(d) + ' days'; const mo = round(d / 30.44); if (mo < 120) { const y = floor(mo / 12), r = mo % 12; return (y ? y + (y > 1 ? ' years' : ' year') : '') + (y && r ? ' ' : '') + (r ? r + (r > 1 ? ' months' : ' month') : ''); } return big(d / 365.25, 'years'); };
