/* ───────────────────────── one thing from every place ─────────────────────────
   "His bill can hold more than his belican" (Dixon Lanier Merritt, 1910).
   at: metres into the panel where the pouch closes · T: seconds in the air · from: start, relative to the rider · arc: height of the throw
   size: scale in flight · inside: scale in the pouch · room: how much of the pouch it takes up · icon: radius in the flight across the page */
const ITEMS = [
  { name: 'a fish', at: 42, T: 1.15, from: [3.7, -2.3, -2.4], arc: 1.8, mesh: () => WORLDS[0].m?.fish, size: 1.25, inside: .85, spin: [0, 0, -5.2], room: .10, icon: 150 },
  { name: 'a piece of cloud', at: 39, T: 1.2, from: [3.4, .45, -.7], arc: .5, mesh: () => clouds()[2], size: .115, inside: .075, spin: [0, .6, 0], room: .07, icon: 14, drop: -.05 },
  { name: 'a shooting star', at: 44, T: 1.3, from: [5.2, 4.2, -5.5], arc: 0, mesh: () => WORLDS[7].m?.star, size: .85, inside: .5, spin: [0, 0, 3], trail: 1, room: .04, icon: 150, light: .2 },
  { name: 'Alan Shepard’s golf ball', at: 62, T: 1.9, from: [7.0, 1.2, -1.4], arc: 1.5, mesh: () => WORLDS[3].m?.golf, size: 1.15, inside: .85, spin: [0, 0, 2], room: .03, icon: 380 },
  { name: 'Ingenuity', at: 51, T: 1.05, from: [1.7, .02, -.95], arc: .55, mesh: () => WORLDS[4].m?.heli, extra: () => WORLDS[4].m?.blade, size: 1, inside: .34, spin: [0, 0, 0], shrink: .46, room: .14, icon: 62 },
  { name: 'Pan', at: 42, T: 1.25, from: [4.4, 2.0, -2.6], arc: .25, mesh: () => WORLDS[5].m?.pan, size: .115, inside: .085, spin: [.6, 1.1, .3], room: .10, icon: 24 },
  { name: 'the Golden Record', at: 37, T: 1.35, from: [2.7, 2.9, -7.0], arc: .35, mesh: () => WORLDS[6].m?.record, size: 1.1, inside: .55, spin: [0, 5, .6], shrink: .8, room: .11, icon: 160 },
  { name: 'a newborn star', at: 39, T: 1.2, from: [3.1, 2.3, -2.6], arc: .15, mesh: () => WORLDS[7].m?.star, size: 1.25, inside: .8, spin: [0, 0, .8], room: .08, icon: 170, light: .8 },
  { name: 'some light that was about to fall in', at: 41, T: 1.3, from: [.9, 2.7, -6.0], arc: .2, mesh: () => WORLDS[8].m?.ring, size: 1, inside: .6, spin: [0, 2.4, 1.2], room: .05, icon: 190 },
  { name: 'a small galaxy', at: 39, T: 1.3, from: [2.0, 2.8, -4.2], arc: .1, mesh: () => WORLDS[10].m?.disc, tint: '#b79be6', size: .17, inside: .10, spin: [0, 1.4, 0], tilt: .9, room: .09, icon: 26 },
  { name: 'a flower', at: 41, T: 1.1, from: [2.4, .55, -.75], arc: .4, mesh: () => WORLDS[10].m?.disc, tint: '#f2797a', size: .15, inside: .10, spin: [.8, 1.2, 0], tilt: .6, room: .08, icon: 24 }
];
/* how full the bill is after n catches */
const fill = n => { let v = 0; for (let k = 0; k < n; k++) v += ITEMS[k].room; return v; };
const glowAt = n => { let g = 0; for (let k = 0; k < n; k++) g = max(g, (ITEMS[k].light || 0) * pow(.93, n - 1 - k)); return g; };
const itemInst = once(() => ITEMS.map(() => new Instances(1))), inPouch = once(() => ITEMS.map(() => new Instances(1)));
const trail = once(() => new Strokes(Array.from({ length: 18 }, (_, i) => [0, 0, 0, 0, 0, 0, mix(5.5, .6, i / 17)]), true));
/* the parts that draw item k at matrix m; nothing, if the place it comes from has not been built yet */
const itemParts = (k, m, set, t) => { const it = ITEMS[k], g = it.mesh(); if (!g) return []; const I = set[k].clear().add(m, it.tint ? hex(it.tint) : null, it.tint ? [0, 1, 0, .4] : null).upload(), L = [{ g, i: I }]; if (it.extra) for (const [y, a, s] of [[.41, 21, 1], [.465, -23, .72]]) L.push({ g: it.extra(), m: mChain(m, mT(0, y, 0), mRY(t * a), mS(s, 1, 1)) }); return L; };
