/* ═══ 6. The loom ═════════════════════════════════════════════════════════════
   Seen from the weaver's bench. The fell, where cloth becomes cloth, is at
   z = 0; finished cloth comes towards you, bare warp runs away to the back.   */

const LIFT = .15, REST = -.38, BEAM = 1.66, BACK = -2.05;
const shaftZ = s => -.61 - s * .073;
const endX = e => -1 + (e + .5) * PITCH;

class Loom {
  constructor() {
    const frame = new Shape(), shaft = new Shape(), beater = new Shape(), shuttle = new Shape();
    for (const s of [-1, 1]) {
      frame.box([s * 1.235, -.15, -.19], [.045, .075, 1.99], .018, PAINT);
      frame.box([s * 1.235, -.345, 1.46], [.052, .125, .085], .018, PAINT);
      frame.box([s * 1.235, -.345, -1.90], [.052, .125, .085], .018, PAINT);
      frame.box([s * 1.235, .29, -.865], [.045, .42, .335], .02, PAINT);
    }
    frame.box([0, .735, -1.165], [1.31, .045, .028], .014, PAINT);
    frame.roller([0, -.055, BEAM], .055, 1.26, WOOD);
    frame.roller([0, -.055, BACK], .055, 1.26, WOOD);
    frame.roller([0, -.27, BEAM - .12], .085, 1.20, WOOD);
    frame.roller([0, -.29, BACK + .17], .10, 1.20, WOOD);
    shaft.box([0, .37, 0], [1.165, .024, .0125], .008, WOOD);
    shaft.box([0, -.30, 0], [1.165, .020, .0125], .008, WOOD);
    beater.box([0, .345, 0], [1.175, .036, .034], .02, WOOD);
    beater.box([0, -.145, 0], [1.15, .040, .050], .014, WOOD);
    for (const s of [-1, 1]) beater.box([s * 1.10, .09, -.004], [.024, .24, .020], .008, WOOD);
    // a boat shuttle, pointed at both ends, with a bobbin of yarn in the middle
    const hull = []; for (let i = 0; i <= 24; i++) { const x = -1 + i / 12; hull.push([x * .235, .036 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), .72)]); }
    shuttle.turned([0, 0, 0], hull, WOOD, { squash: [.72, 1.05], lift: x => x * x * .18 });
    shuttle.turned([0, .018, 0], [[-.125, 0], [-.118, .013], [-.07, .021], [.07, .021], [.118, .013], [.125, 0]], YARN, { seg: 18 });
    this.frame = frame.done(); this.shaft = shaft.done(); this.beater = beater.done(); this.shuttle = shuttle.done();
    this.threads = new Threads(2400);
    this.strip = this.makeStrip();
    this.lift = new Float32Array(8); this.wob = new Float32Array(8); this.phase = new Float32Array(8);
    this.swing = 0; this.slide = 0; this.shuttleAt = -1.3; this.turn = -1; this.park = 1; this.parkSide = -1; this.bare = false;
    this.hand = new Float32Array(ENDS); this.handT = new Float32Array(ENDS); this.humming = false; // threads plucked by the pointer
  }
  // cloth path: flat, over the breast beam, down and round the cloth roller
  makeStrip() {
    const r1 = .059, r2 = .095, c1 = [-.055, BEAM], c2 = [-.27, BEAM - .12], dy = c2[0] - c1[0], dz = c2[1] - c1[1], D = Math.hypot(dy, dz);
    const f1 = Math.atan2(-dz, -dy) + Math.acos((r2 - r1) / D), pts = [];
    for (let i = 0; i <= 6; i++) pts.push([0.004, BEAM * i / 6, 0]);
    for (let i = 1; i <= 14; i++) { const f = f1 * i / 14; pts.push([c1[0] + r1 * Math.cos(f), c1[1] + r1 * Math.sin(f), f]); }
    for (let i = 0; i <= 30; i++) { const f = f1 + i / 30 * 4.6; pts.push([c2[0] + r2 * Math.cos(f), c2[1] + r2 * Math.sin(f), f]); }
    const v = [], ix = []; let s = 0; const xm = 1 + MARGIN * PITCH;
    pts.forEach(([y, z, f], i) => {
      if (i) s += Math.hypot(y - pts[i - 1][0], z - pts[i - 1][1]);
      for (const side of [-1, 1]) v.push(side * xm, y, z, 0, Math.cos(f), Math.sin(f), 1, 0, 0, side < 0 ? -MARGIN : ENDS + MARGIN, -s / ROW);
      if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); }
    });
    this.reach = s / ROW; // rows between the fell and the end of the roller
    const vb = makeBuffer(new Float32Array(v)), ib = makeBuffer(new Uint32Array(ix), gl.ELEMENT_ARRAY_BUFFER);
    return { vao: makeVao(vb, [[0, 3], [1, 3], [2, 3], [3, 2]], ib), count: ix.length };
  }
  fade(dt) { this.humming = false; for (let e = 0; e < ENDS; e++) if (this.hand[e] > .01) { this.hand[e] *= Math.exp(-dt * 5); this.handT[e] += dt * 130; this.humming = true; } else this.hand[e] = 0; }
  beaterMatrix() { const a = -Math.atan2(-mix(REST, -.018, this.swing), 1.6); return chain(m4.move(0, -1.6, 0), m4.rotX(a), m4.move(0, 1.6, 0)); }
  scene(warp, bobbin, slots) {
    const T = this.threads, B = this.beaterMatrix(); T.clear();
    const steel = [.62, .62, .66], wire = [.70, .70, .74];
    for (let e = 0; e < ENDS; e++) {
      const s = THREADING[e], x = endX(e), y = this.lift[s] * LIFT + .001, z = shaftZ(s), c = warp;
      T.add(x, .002, .02, x, y, z, c, PITCH * .37, 1, this.wob[s] * .010 + this.hand[e] * .016, this.hand[e] > .03 ? this.handT[e] : this.phase[s] + e * .6);
      T.add(x, y, z, x, .002, BACK, c, PITCH * .37, 1, this.wob[s] * .004, this.phase[s] + e * .6);
      T.add(x, .002, BACK, x, -.055, BACK - .056, c, PITCH * .37); T.add(x, -.055, BACK - .056, x, -.25, BACK + .07, c, PITCH * .37);
      T.add(x, .35 + this.lift[s] * LIFT, z, x, -.29 + this.lift[s] * LIFT, z, wire, .0020, 0);
    }
    for (let e = 0; e <= ENDS; e++) { const x = endX(e) - PITCH / 2, a = m4.apply(B, [x, -.11, 0]), b = m4.apply(B, [x, .315, 0]); T.add(x, a[1], a[2], x, b[1], b[2], steel, .0021, 0); }
    // the shuttle, in the race or laid down on the side of the loom, and the yarn that follows it
    const rz = m4.apply(B, [0, 0, 0])[2] + .07, k = this.park, toward = Math.sign(this.turn - this.shuttleAt) || 1;
    const at = v3.mix([this.shuttleAt, .012, rz], [this.parkSide * 1.235, -.045, .30], k);
    const tail = v3.mix([this.shuttleAt + toward * .2, .015, rz - .045], [this.parkSide * 1.235, -.015, .10], k);
    T.add(this.turn * .995, .010, .004, tail[0], tail[1], tail[2], bobbin, PITCH * .60, 2);
    T.upload();
    const own = slots.slice(); own[YARN] = bobbin;
    const solids = [[this.frame, m4.id()], [this.beater, B]];
    for (let s = 0; s < 8; s++) solids.push([this.shaft, m4.move(0, this.lift[s] * LIFT, shaftZ(s))]);
    solids.push([this.shuttle, m4.mul(m4.move(...at), m4.rotY(k * Math.PI / 2 * this.parkSide)), own.flat()]);
    return { solids, threads: [T], cloths: this.bare ? [] : [{ ...this.strip, slide: this.slide }] };
  }
}
