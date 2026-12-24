// Step 3. The other eight shapes: seven drafted by hand after their types, and the church bell asked for a major third.
//
//   node shapes/3-draft.mjs           compares the result with js/shapes.js
//   node shapes/3-draft.mjs --write   puts it there
import { readFileSync, writeFileSync } from 'fs';
import { Profile, SITE, Tuner, typed } from '../page.mjs';
import { NU } from './measured.mjs';
import { church } from './2-fit.mjs';

const drafts = {
  church,
  sugarloaf: { r: [.012, .07, .15, .215, .25, .262, .275, .292, .318, .36, .43, .5], z: [1.0, .997, .972, .92, .84, .72, .58, .44, .31, .195, .095, .012], t: [.06, .058, .05, .045, .04, .036, .034, .034, .038, .052, .072, .036] },
  beehive: { r: [.012, .09, .19, .285, .355, .398, .424, .444, .460, .474, .488, .5], z: [.80, .795, .770, .712, .624, .520, .415, .315, .222, .140, .066, .006], t: [.05, .05, .048, .046, .044, .043, .043, .044, .047, .055, .062, .040] },
  handbell: { r: [.012, .06, .125, .20, .265, .312, .345, .373, .403, .436, .470, .5], z: [.74, .738, .727, .692, .630, .540, .435, .330, .230, .142, .066, .004], t: [.030, .028, .024, .021, .019, .0175, .0165, .0165, .018, .022, .028, .022] },
  bowl: { r: [.012, .10, .20, .29, .365, .42, .455, .478, .492, .499, .501, .5], z: [.46, .459, .453, .433, .394, .340, .278, .216, .156, .100, .048, .004], t: [.024, .024, .024, .024, .024, .024, .025, .026, .028, .031, .036, .038] },
  bonsho: { r: [.012, .10, .20, .30, .375, .405, .420, .434, .448, .464, .486, .5], z: [1.28, 1.275, 1.255, 1.205, 1.115, .965, .800, .635, .470, .305, .145, .008], t: [.07, .066, .060, .056, .052, .048, .047, .048, .052, .064, .090, .098] },
  glass: { r: [.012, .05, .13, .235, .335, .415, .468, .495, .498, .480, .450, .425], z: [1.02, 1.005, .965, .905, .825, .725, .610, .485, .360, .235, .110, .004], t: [.050, .034, .024, .019, .0165, .015, .0145, .014, .014, .014, .014, .0145] },
  gong: { r: [.012, .055, .105, .155, .205, .255, .305, .355, .402, .445, .480, .5], z: [.105, .105, .104, .102, .099, .095, .090, .084, .076, .064, .040, .004], t: [.022, .022, .021, .021, .020, .020, .019, .018, .018, .017, .017, .017] },
};
const out = Object.fromEntries(Object.entries(drafts).map(([k, s]) => [k, typed(s)]));

{ // the major third: hum, prime, tierce and quint at 1/4, 1/2, 5/8 and 3/4 of the nominal, wherever the nominal ends up
  let s = Profile.clone(out.church), state = null;
  for (let k = 0; k < 100; k++) {
    const now = state || Tuner.partials(s, NU, Tuner.FIVE, 24), nominal = Math.log(now.w[4]);
    const step = Tuner.step(s, NU, Tuner.FIVE, [.25, .5, .625, .75, 1].map((q) => nominal + Math.log(q)), { sigA: .05, sigB: .004, ell: 1.0, maxStep: .01 }, state);
    s = step.shape; state = step.state; if (step.err < 3e-4 || step.stuck) break;
  }
  out.major = s;
}
{ // a handbell has two tuned notes, the hum and its twelfth, 3 to 1. The other three are free to go where they like
  let s = out.handbell, state = null;
  for (let k = 0; k < 80; k++) {
    const now = state || Tuner.partials(s, NU, Tuner.FIVE, 24), w = now.w.map(Math.log);
    const step = Tuner.step(s, NU, Tuner.FIVE, [w[0], w[1], w[0] + Math.log(3), w[3], w[4]], { sigA: .006, sigB: .006, ell: 1.6, tol: [.0006, .09, .0006, .09, .09] }, state);
    s = step.shape; state = step.state; if (Math.abs(Math.log(state.w[2] / state.w[0] / 3)) < 2e-4) break;
  }
  out.handbell = s;
}

const list = (v) => '[' + Array.from(v, (x) => +x.toFixed(4)).join(',') + ']';
const text = `/* shapes.js — starting points. 12 stations from crown to lip: r and z on the outer face, t = wall thickness,
 * all in mouth diameters. 'church' is traced from the section published by Perrin, Charnley & DePont
 * (J. Sound Vib. 90, 1983) of a bell cast by John Taylor & Co., then nudged by under 2 mm until its five
 * tuned partials agree with the frequencies they measured. 'major' is that bell after tuner.js was asked
 * for a major third. The rest are drafted by hand after their types. */
(function (root) {
  root.SHAPES = {
${Object.keys(out).map((k) => `    ${k}: { r: ${list(out[k].r)}, z: ${list(out[k].z)}, t: ${list(out[k].t)} },`).join('\n')}
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;
const file = new URL('js/shapes.js', SITE);
if (process.argv.includes('--write')) { writeFileSync(file, text); console.log('js/shapes.js written. Now run: node build.mjs --write'); }
else if (readFileSync(file, 'utf8') === text) console.log('js/shapes.js is exactly what this makes');
else { console.log('js/shapes.js differs from what this makes'); process.exitCode = 1; }
