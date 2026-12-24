// Step 1. Read the wall of the bell off the published drawing.
//
// The points were picked on figure 1 of the paper, cropped at 600 dpi. They are pixels: the axis of the bell is at
// x = 968 and the lip at y = 1440. Each direction has its own scale, set by the width and height the paper gives.
import { fileURLToPath } from 'url';
import { FEM, Profile, round, typed } from '../page.mjs';
import { DIAMETER, HEIGHT, HZ, MEASURED, NU, RHO, WEIGHT } from './measured.mjs';

const sx = 0.5 / 888, sy = HEIGHT / DIAMETER / 1390;
const place = (x, y) => [(968 - x) * sx, (1440 - y) * sy];

// twelve stations down the outer face. The first two give the thickness of the crown; the rest are measured below
const outer = [[968, 48, 122], [860, 50, 122], [735, 106], [600, 170], [512, 250], [501, 420], [493, 580], [466, 775], [393, 988], [290, 1160], [180, 1265], [88, 1395]];
const inner = [[968, 170], [875, 172], [812, 173], [785, 177], [755, 193], [716, 206], [656, 229], [612, 246], [581, 281], [565, 322], [558, 360], [552, 400], [546, 490], [537, 583], [520, 664], [513, 738], [497, 825], [474, 902], [444, 1007], [421, 1083], [394, 1141], [361, 1203], [333, 1252], [297, 1316], [238, 1382], [215, 1402], [153, 1422], [110, 1434]].map(([x, y]) => place(x, y));

const r = Float64Array.from(outer, ([x, y]) => place(x, y)[0]), z = Float64Array.from(outer, ([x, y]) => place(x, y)[1]);
r[0] = Profile.R0;
const face = Profile.spline(r, z);

// thickness: from each station, straight in through the metal until the inner face
const t = outer.map(([, , crown], i) => {
  if (crown) return crown * sy;
  const l = Math.hypot(face.mx[i], face.my[i]), nx = face.my[i] / l, nz = -face.mx[i] / l;
  let best = Infinity;
  for (let j = 1; j < inner.length; j++) {
    const [ax, ay] = inner[j - 1], [bx, by] = inner[j], dx = bx - ax, dy = by - ay, det = nz * dx - nx * dy;
    if (Math.abs(det) < 1e-12) continue;
    const s = ((ay - z[i]) * dx - (ax - r[i]) * dy) / det, v = (nx * (ay - z[i]) - nz * (ax - r[i])) / det;
    if (s > 0 && v >= -0.3 && v <= 1.3 && s < best) best = s;
  }
  return best;
});

export const stations = round({ r, z, t });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(stations);
  const sys = FEM.assemble(Profile.mesh(typed(stations), 40), NU);
  console.log(`weighs ${(sys.volume * DIAMETER ** 3 * RHO).toFixed(1)} kg, the real one ${WEIGHT}. Notes in Hz, worked out / measured:`);
  for (const n in MEASURED) {
    const got = FEM.modes(sys, +n, MEASURED[n].length, null, 40).map((q) => Math.sqrt(q.w2) * HZ);
    console.log(`n = ${n}`.padEnd(7), MEASURED[n].map((f, i) => `${got[i].toFixed(0)}/${f.toFixed(0)} (${((got[i] / f - 1) * 100).toFixed(1)}%)`).join('  '));
  }
}
