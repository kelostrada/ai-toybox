"""What stands in the street: the lamp, a bench, a red bicycle, a letter box, the Christmas tree and what hangs on it, a sledge, and
snow in all its shapes. The origin is the spot on the ground under the middle, unless a comment says otherwise."""
from outdoor import *
from wall import SCARF, oldpaint, brass, wool, stitch, plush, ink, bow, turned, screw, snowline

H = lambda h, y=0.0: (h / 10 - y * ST) / CT          # how high a thing y deep has to be to show up h above the ground line


# ---------- materials ----------

iron = lambda hex='#3d7d68': oldpaint(hex, '#86b8a2', wear=0.12, rough=0.40, coat=0.3, dirt=0.35)
tin = lambda hex, wear=0.16, under='#8c5a48': oldpaint(hex, under, wear=wear, rough=0.33, coat=0.45, dirt=0.18)


@cached
def enamel(rough=0.10, coat=1.0, spec=0.5, light=0.0):
    """Shiny, and takes its colour from the mesh."""
    n = Nodes('enamel'); c = n.add('Attribute', attribute_name='Col').outputs['Color']; n.set(color=c, rough=rough, coat=coat, coatr=0.05, spec=spec, normal=n.bump(n.noise(n.loc(), 1.6, 2), 0.04, 0.12), glow=light, glowc=c); return n.m


@cached
def pane(lit, c=(0, 0, 12.4), r=1.25):
    """Frosted glass; if lit, brightest where the lamp is."""
    n = Nodes('pane'); L = n.loc(); a = n.noise(L, 3.2, 5, 0.75, 0.8); b = n.noise(L, 14, 4, 0.7); sp = n.add('SeparateXYZ', {0: L}); dx = n.m1('SUBTRACT', sp.outputs[0], c[0]); dz = n.m1('SUBTRACT', sp.outputs[2], c[2])
    d = n.m1('SQRT', n.m1('ADD', n.m1('MULTIPLY', dx, dx), n.m1('MULTIPLY', dz, dz))); g = n.m1('SUBTRACT', 1.0, n.m1('DIVIDE', d, r), clampd=True)
    if lit: n.set(color=lin('#ffe2a0'), rough=0.4, coat=0.3, glowc=n.ramp(g, [(0.0, '#ff9a30'), (0.40, '#ffbe50'), (0.72, '#ffe08a'), (1.0, '#fff6d8')]), glow=n.m1('MULTIPLY', n.m1('ADD', 0.75, n.m1('MULTIPLY', n.m1('POWER', g, 1.5), 1.5)), n.m1('ADD', 0.80, n.m1('MULTIPLY', a, 0.4))), normal=n.bump(b, 0.02, 0.4))
    else: n.set(color=n.blend(n.ramp(a, [(0.40, '#000000'), (0.66, '#ffffff')]), lin('#bcd2e2'), lin('#f4f9ff')), rough=0.42, coat=0.5, coatr=0.2, sss=0.2, sssr=(0.5, 0.8, 1.0), ssss=0.2, normal=n.bump(b, 0.02, 0.5), glow=0.10, glowc=lin('#dcecff'))
    return n.m


# ---------- tools ----------

class Bunch:
    """Many strands in one mesh."""
    def __init__(s): s.V, s.F, s.U, s.n = [], [], [], 0

    def tube(s, P, r, n=6, k=3, flat=(1, 1), side=None):
        P = np.asarray(P, float); r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(len(P), float(r)); Q = spline(np.c_[P, r], k); C, R = Q[:, :3], np.maximum(Q[:, 3], 1e-3); T, A, B = frames(C, side); a = np.arange(n) / n * TAU
        V = (C[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * A[:, None] * flat[0] + np.sin(a)[None, :, None] * B[:, None] * flat[1])).reshape(-1, 3); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; F, U = grid(len(C), n, True, L); m = len(V)
        s.V += [V, C[:1] - T[:1] * R[0] * 0.5, C[-1:] + T[-1:] * R[-1] * 0.6]; s.F += [tuple(f) for f in (F + s.n)]; s.U.append(U.reshape(-1, 2))
        for j in range(n): s.F.append((s.n + m, s.n + (j + 1) % n, s.n + j)); s.F.append((s.n + m + 1, s.n + m - n + j, s.n + m - n + (j + 1) % n))
        s.U.append(np.tile([(0, 0), (0.1, 0), (0, 0), (0, L[-1]), (0.1, L[-1]), (0, L[-1])], (n, 1))); s.n += m + 2

    def done(s, mat):
        if s.V: return mk(np.concatenate(s.V), s.F, mat, uv=np.concatenate(s.U))


def dome(R, t, z=0.0, seed=1, droop=0.16, lip=0.10, n=40, sx=1.0, sy=1.0, mat=None):
    """A round cap of snow on something round: R across, t thick in the middle, its underside at z."""
    r = random.Random(seed); q = [r.uniform(0, TAU) for _ in range(6)]; a = np.arange(n) / n * TAU; w = 1 + 0.05 * np.sin(a * 2 + q[0]) + 0.035 * np.sin(a * 3 + q[1]) + 0.02 * np.sin(a * 5 + q[2]); D = droop * np.clip(0.55 + 0.6 * np.sin(a * 3 + q[3]) + 0.45 * np.sin(a * 5 + q[4]), 0, 2)
    prof = [(0.0, 1.0, 0), (0.30, 0.985, 0), (0.56, 0.93, 0), (0.78, 0.80, 0), (0.93, 0.58, 0), (1.0, 0.32, 0), (1.0, 0.06, 0.35), (0.97, 0, 0.95), (0.90, 0, 0.85), (0.80, 0, 0.0), (0.0, 0, 0)]; RR = R + lip
    return loft([np.stack([np.cos(a) * RR * k * (w if k else 1) * sx, np.sin(a) * RR * k * (w if k else 1) * sy, z + t * h * (1 + 0.10 * np.sin(a * 2 + q[5]) * min(1, k * 2)) - D * d], 1) for k, h, d in prof][::-1], mat or snow(k=1.1), sub=1)


def drift(L, z=0.0, voxel=0.06, smooth=8, under=0.12, k=1.1, wob=0.05):
    """Snow that has come to rest on something flat: heaps (x, y, rx, ry, height) run into one another, flat below."""
    def w(V, i): V = swell(V, i * 7 + 3, wob); V[:, 2] = np.where(V[:, 2] < 0, V[:, 2] * under, V[:, 2]); return V
    return fuse([ball((x, y, z), (a, b, h), snow(k=k), n=26, m=18, warp=(lambda V, i=i: w(V, i))) for i, (x, y, a, b, h) in enumerate(L)], snow(k=k), voxel=voxel, smooth=smooth)


def swell(V, seed, k=0.05, f=1.6):
    """Lumps on the unit ball."""
    g = np.random.default_rng(seed); o = 0
    for _ in range(7): d = unit(g.normal(size=3)); o = o + np.sin(V @ d * f * g.uniform(0.8, 1.9) + g.uniform(0, TAU))
    return V * (1 + k * o / 2.0)[:, None]


# ---------- the lamp ----------

def post(lit=False):
    """Cast iron. Somebody has knitted it something warm."""
    m, m2 = iron(), iron('#4f9880'); rod = lambda P, r, mat=m, **k: tube(P, r, mat, n=12, **k)
    lathe([(0, 0), (0.82, 0), (0.86, 0.08), (0.84, 0.30), (0.70, 0.36), (0.68, 0.70), (0.76, 0.76), (0.76, 0.90), (0.62, 0.98), (0.47, 1.22), (0.37, 1.62), (0.33, 2.0), (0.41, 2.08), (0.44, 2.20), (0.39, 2.32), (0.29, 2.42), (0.27, 2.6)], m, n=48, sharp=50)
    for i in range(12): a = i / 12 * TAU; tube([(cos(a) * 0.71, sin(a) * 0.71, 0.42), (cos(a) * 0.71, sin(a) * 0.71, 0.64)], 0.055, m2, n=8, s=2)
    lathe([(0.27, 2.55), (0.25, 5.0), (0.215, 8.0), (0.195, 10.2)], m, n=64, s=4, wave=lambda a, z: 0.09 * np.cos(a * 8))
    for z, r in ((5.95, 0.33), (9.45, 0.29)): lathe([(r * 0.7, z - 0.16), (r, z - 0.10), (r * 1.08, z), (r, z + 0.10), (r * 0.7, z + 0.16)], m2, n=32, s=2)
    # the arm to lean a ladder on
    za = z = 10.0; rod([(-1.22, 0, z), (1.22, 0, z)], 0.075); lathe([(0.2, z - 0.2), (0.32, z - 0.12), (0.32, z + 0.12), (0.2, z + 0.2)], m, n=30, s=2)
    for s in (-1, 1): ball((1.30 * s, 0, z), 0.135, m2, n=18, m=12); rod([(0.16 * s, 0, z - 0.95), (0.50 * s, 0, z - 0.72), (0.74 * s, 0, z - 0.34), (0.80 * s, 0, z - 0.05)], [0.06, 0.055, 0.05]); ball((0.40 * s, 0, z - 0.50), 0.09, m2, n=12, m=9)
    # what the lantern stands on
    lathe([(0.19, 10.15), (0.24, 10.3), (0.34, 10.42), (0.30, 10.55), (0.18, 10.65), (0.17, 10.8), (0.30, 10.95), (0.58, 11.10), (0.66, 11.22), (0.66, 11.32), (0.0, 11.33)], m, n=40, s=2)
    for s in (-1, 1): rod([(0.20 * s, 0, 10.55), (0.62 * s, 0, 10.62), (0.80 * s, 0, 10.92), (0.66 * s, 0, 11.24)], [0.05, 0.06, 0.055, 0.05]); ball((0.80 * s, 0, 10.90), 0.085, m2, n=12, m=9)
    z0, z1, r0, r1 = H(111), H(131), 0.60, 0.97; hx = lambda r, z, o=0.0: [(cos(k * PI / 3 + o) * r, sin(k * PI / 3 + o) * r, z) for k in range(6)]
    loft([hx(r0 * 0.96, z0), hx(lerp(r0, r1, 0.5) * 0.96, (z0 + z1) / 2), hx(r1 * 0.96, z1)], pane(lit, (0, 0, (z0 + z1) / 2)), smooth=False)
    for a, b in zip(hx(r0, z0), hx(r1, z1)): rod([a, b], 0.062, s=2)
    for r, z, w in ((r0, z0, 0.085), (r1, z1, 0.095)): p = hx(r, z); [rod([p[k], p[(k + 1) % 6]], w, s=1) for k in range(6)]
    for k in range(6): p = hx(r1 + 0.02, z1 + 0.05)[k]; ball(p, 0.13, m2, n=12, m=9)
    lathe([(1.0, z1 - 0.02), (1.17, z1 + 0.02), (1.20, z1 + 0.09), (1.08, z1 + 0.16), (0.72, z1 + 0.42), (0.34, z1 + 0.62), (0.26, z1 + 0.72), (0.28, z1 + 0.84), (0.18, z1 + 0.90), (0, z1 + 0.92)], m, n=48)
    ball((0, 0, z1 + 0.99), 0.145, m2, n=18, m=12)
    # snow
    dome(1.06, 0.46, z1 + 0.13, seed=5, droop=0.16); heap(-1.16, -0.34, za + 0.055, -0.07, 0.07, 0.15, 4, lip=0.05, droop=0.04, step=0.1); dome(0.70, 0.12, 0.88, seed=8, droop=0.05, lip=0.07)
    drift([(0, -0.15, 1.35, 1.0, 0.24), (-0.8, -0.4, 0.8, 0.6, 0.20), (0.75, -0.5, 0.75, 0.6, 0.16)], voxel=0.07, under=0.3)
    # somebody was worried about it in this cold
    k = 0.31; q = 0
    for i, hx_ in enumerate(('#ffab6c', '#f0604c', '#fff6ea', '#4fb0b6', '#ffd968')): z_ = 3.35 + i * 0.36; lathe([(k * 0.98, z_), (k * 1.10, z_ + 0.03), (k * 1.13, z_ + 0.18), (k * 1.10, z_ + 0.34), (k * 0.98, z_ + 0.37)], stitch(hx_, n1=15, n2=8.3), n=36, s=2)
    for i in range(3): ball((0.205, -0.30, 3.62 + i * 0.62), (0.06, 0.05, 0.06), gloss('#fff3d0', rough=0.2), n=10, m=8)
    return {'perch': pic((0.95, 0, za + 0.075)), 'lamp': pic((0, 0, H(121)))}


# ---------- the bench ----------

def mitten(hex='#ff5148', k=1.0, thumb=-1):
    """A child's mitten, the cuff at the origin, fingers up."""
    m, c = stitch(hex, n1=20, n2=9), stitch('#fff3e0', n1=18, n2=9, rib=True)
    with at(k=k):
        with at((0, 0, 0), (0, 0, 0), (1, 0.62, 1)): lathe([(0.30, 0.22), (0.42, 0.34), (0.47, 0.62), (0.45, 0.92), (0.33, 1.16), (0.14, 1.28), (0.0, 1.30)], m, n=36, s=3); lathe([(0.26, 0.0), (0.35, 0.02), (0.37, 0.14), (0.35, 0.28), (0.28, 0.30)], c, n=36, s=3)
        tube([(0.26 * thumb, 0, 0.42), (0.54 * thumb, -0.02, 0.62), (0.62 * thumb, -0.02, 0.86)], [0.17, 0.165, 0.11], m, n=16, s=5)
        with at((0, -0.30, 0.74)):      # a snowflake
            for a in range(3): b = a / 3 * PI; tube([(cos(b) * -0.15, 0, sin(b) * -0.15), (cos(b) * 0.15, 0, sin(b) * 0.15)], 0.028, wool('#fff6ea'), n=6, s=2)


def bench():
    """For two girls and what is left over. Seat 21 high, back 42."""
    w1, w2, m, m2 = (wood(h, rough=0.5, grain=0.9, axis=0, coat=0.2) for h in ('#eaa868', '#e09c5e', '#f0b478', '#e5a263')); g, g2 = iron('#3a7462'), iron('#4f9880'); X = 4.36; zs = 2.10
    for i, y in enumerate((-0.86, -0.42, 0.02, 0.46)):
        with at((0, y, zs + (0.04 if i == 0 else 0.0) - 0.03 * i), (rad(-2.5), 0, 0)): box((0, 0, 0), (2 * X - 0.24, 0.385, 0.17), (w1, w2, m, m2)[i], bev=0.05)
    ang = rad(-13); hinge = (0, 0.74, zs + 0.24)
    with at(hinge, (ang, 0, 0)):
        for i, (z, h) in enumerate(((0.30, 0.38), (0.80, 0.38))): box((0, 0, z), (2 * X - 0.24, 0.15, h), (m2, w1)[i], bev=0.05)
        # the top board has a heart cut out of it
        W_, lo, cz, cu = X - 0.12, 1.08, 1.49, lambda x: 1.70 + 0.21 * cos(x / X * PI / 2) ** 2; hp = np.array([(0.0175 * 16 * sin(t) ** 3, cz - 0.045 + 0.0175 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in np.linspace(0, TAU, 400)]); ha = np.arctan2(hp[:, 1] - cz, hp[:, 0]); o = np.argsort(ha); ha, hr = ha[o], np.hypot(hp[o, 0], hp[o, 1] - cz)
        def rayout(t, g=0.0):
            c, q = cos(t), sin(t); k = min((W_ - g) / max(abs(c), 1e-6), (lo + g - cz) / q if q < -1e-6 else 99)
            for _ in range(30): k = min(k, (cu(k * c) - g - cz) / q if q > 1e-6 else 99)
            return k
        A = np.unique(np.r_[np.linspace(-PI, PI, 90, endpoint=False), [math.atan2(b - cz, a) for a, b in ((-W_, lo), (W_, lo), (W_, cu(W_)), (-W_, cu(W_)))]]); hh = np.interp(A, ha, hr, period=TAU); f = lambda k, y: [(cos(t) * k[i], y, cz + sin(t) * k[i]) for i, t in enumerate(A)]; ro = lambda g: [rayout(t, g) for t in A]
        loft([f(ro(0), 0.08), f(ro(0), -0.045), f(ro(0.035), -0.08), f(hh + 0.03, -0.08), f(hh, -0.055), f(hh, 0.08)], m, cap=(False, False), sharp=30)
    # iron ends, with curls
    for s in (-1, 1):
        x = X * s; arm = [(x, 0.86, zs + 1.05), (x, 0.2, zs + 1.14), (x, -0.62, zs + 1.08), (x, -1.06, zs + 0.92), (x, -1.12, zs + 0.70), (x, -0.94, zs + 0.60)]; tube(arm, [0.13, 0.14, 0.15, 0.14, 0.12, 0.08], g, n=14, s=7, flat=(1.25, 0.8), side=(1, 0, 0)); ball((x, -1.12, zs + 0.84), (0.235, 0.17, 0.21), g2, n=20, m=14)
        tube([(x, -0.86, zs + 1.0), (x, -0.80, zs + 0.45), (x, -0.88, zs - 0.05), (x, -0.80, 1.1), (x + 0.05 * s, -0.95, 0.35), (x + 0.22 * s, -1.12, 0.06)], [0.10, 0.10, 0.14, 0.12, 0.11, 0.14], g, n=12, s=6); ball((x + 0.25 * s, -1.14, 0.09), (0.17, 0.19, 0.10), g2, n=14, m=10)
        tube([(x, 0.70, 0.06), (x, 0.62, 1.1), (x, 0.70, zs + 0.1), (x, 0.80, zs + 0.5), (x, 1.02, zs + 1.4), (x, 1.12, zs + 2.02)], [0.13, 0.11, 0.13, 0.12, 0.11, 0.10], g, n=12, s=5); ball((x, 1.13, zs + 2.14), 0.17, g2, n=18, m=12)
        tube([(x, -0.8, zs - 0.12), (x, 0.7, zs - 0.12)], 0.10, g, n=10, s=2)
        sp = [(x - s * 0.60 + s * (0.60 - 0.068 * a) * cos(a), -0.86, zs - 0.70 + (0.60 - 0.068 * a) * sin(a)) for a in np.linspace(-0.5, 6.6, 26)]; tube(sp, [0.07, 0.085, 0.08, 0.07, 0.055], g2, n=10, s=2); ball(sp[-1], 0.10, g2, n=14, m=10)
    tube([(-X, -0.3, 0.75), (0, -0.3, 0.68), (X, -0.3, 0.75)], 0.07, g, n=10, s=8)
    # snow at one end
    drift([(-3.75, -0.15, 0.60, 0.74, 0.62), (-3.3, -0.55, 0.62, 0.42, 0.50), (-3.95, 0.25, 0.42, 0.42, 0.70), (-2.75, -0.05, 0.62, 0.60, 0.36), (-2.15, -0.25, 0.45, 0.42, 0.17), (-1.65, -0.15, 0.24, 0.26, 0.08)], zs + 0.085)
    with at((-X, -0.2, zs + 1.12)): dome(0.18, 0.18, 0.0, seed=3, sx=1.0, sy=4.0, droop=0.05, lip=0.03)
    with at(hinge, (ang, 0, 0)): drift([(x, 0.0, 0.42, 0.20, h) for x, h in ((-3.86, 0.30), (-3.4, 0.40), (-2.9, 0.33), (-2.4, 0.22), (-1.95, 0.10))], 1.74, voxel=0.045)
    # somebody has lost a mitten, and somebody else has put it where it can be found
    with at((X, 1.12, zs + 2.18), (rad(-6), rad(9), rad(6))): mitten(k=0.90, thumb=-1)
    q = lambda x: pic((x, -0.15, zs + 0.09)); return {'seat-l': q(-0.75), 'seat-r': q(2.15), 'mitten': pic((X, 1.0, zs + 2.9))}


# ---------- the bicycle ----------

WB, WR = 25.5, 13.5          # the wheels stand this far from the middle, and are this big


def bike():
    """A small red one, with everything. Its wheels are a sprite of their own (bike-wheel) and belong behind it."""
    R, cr, dk = tin('#e23a34', 0.10), gloss('#fff1d8', rough=0.2), clay('#4a4458', rough=0.6, sss=0); chrome = metal('#dfe6ee', rough=0.16); P = lambda x, y, d=0.0: E(x, y, d)
    tb = lambda pts, r, mat=R, d=-0.30, **k: tube([P(x, y, d) for x, y in pts], r, mat, **{'n': 14, 's': 6, **k})
    bb, seat, head0, head1 = (-4.5, -12.2), (-10.5, -33.5), (17.2, -25.5), (14.6, -36.5)
    # guards over the wheels
    for cx, a0, a1, s in ((-WB, 25, 178, 1), (WB, 38, 165, 1)):
        A = [rad(a) for a in np.linspace(a0, a1, 22)]; r = WR + 1.9; tube([P(cx + cos(a) * r, -WR - sin(a) * r, 0) for a in A], 0.13, cr, n=14, s=1, flat=(2.3, 0.85), side=(0, 1, 0), caps=(0.5, 0.5)); tube([P(cx + cos(a) * (r + 0.8), -WR - sin(a) * (r + 0.8), 0) for a in A], 0.05, R, n=8, s=1, flat=(3.0, 1), side=(0, 1, 0))
    tb([(-WB, -WR), (-WB - 9.5, -WR - 11.6)], 0.045, chrome); tb([(WB, -WR), (WB + 6, -WR - 13.8)], 0.045, chrome)
    ball(P(-WB - 15.9, -WR - 3.4, 0), (0.12, 0.18, 0.18), gloss('#ff4a3a', rough=0.1, coat=1.0), n=16, m=12)
    # the frame
    tb([bb, (-7.2, -21), seat], 0.21); tb([bb, (-14, -11.9), (-WB, -WR)], [0.17, 0.15, 0.13], d=-0.42); tb([(-9.3, -29), (-16, -22), (-WB, -WR)], [0.14, 0.12, 0.12], d=-0.42)
    tb([(16.8, -27.5), (9, -23), (2, -14.5), bb], [0.20, 0.23, 0.24, 0.21]); tb([(15.2, -34), (6, -29.5), (-2, -21.5), (-6.4, -18.5)], [0.17, 0.19, 0.19, 0.16])
    tb([head0, head1], 0.26, caps=(0.3, 0.3)); tb([(16.75, -27.2), (17.0, -26.2)], 0.30, cr, s=1, caps=(0.1, 0.1)); tb([(14.8, -35.8), (15.0, -34.8)], 0.30, cr, s=1, caps=(0.1, 0.1))
    tb([(17.4, -25.2), (19.6, -19.2), (WB, -WR)], [0.20, 0.17, 0.12], d=-0.44)
    for cx in (-WB, WB): ball(P(cx, -WR, -0.52), (0.19, 0.12, 0.19), chrome, n=18, m=12)
    # chain guard, crank, pedals, and a leg to stand on
    pts = [(bb[0] + 4.9 * cos(a), bb[1] - 4.9 * sin(a)) for a in np.linspace(rad(-100), rad(100), 16)] + [(-15, -15.3), (-WB + 0.5, -WR - 1.5), (-WB - 1.6, -WR), (-WB + 0.5, -WR + 1.5), (-15, -9.6)]; q = [P(x, y, -0.5) for x, y in pts]; slab([(p[0], p[2]) for p in q], 0.10, cr, y=-0.60, bev=0.04);
    hr = [(-4.4 + 0.19 * 16 * sin(a) ** 3, bb[1] - 0.4 - 0.19 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))) for a in np.linspace(0, TAU, 44, endpoint=False)]; q = [P(x, y, -0.62) for x, y in hr]; slab([(p[0], p[2]) for p in q], 0.06, R, y=-0.66, bev=0.02)
    tb([(bb[0], bb[1]), (1.2, -5.9)], 0.10, chrome, d=-0.76); ball(P(*bb, -0.74), (0.16, 0.10, 0.16), chrome, n=16, m=12); a, b = P(-0.9, -5.9, -1.0), P(3.6, -5.2, -1.0); box((a + b) / 2, (0.62, 0.42, 0.18), dk, bev=0.06); ball(P(3.4, -5.6, -1.2), (0.05, 0.03, 0.06), gloss('#ffc23a'), n=8, m=6)
    tb([(-8.5, -9.5), (-11.5, -0.4)], 0.085, chrome, d=-0.62); tb([(-11.7, -0.5), (-9.9, -0.35)], 0.10, dk, d=-0.62, s=2)
    # saddle
    tb([(-10.4, -33), (-11.4, -37.5)], 0.12, chrome); zs = P(-12.2, -39.0); lea = clay('#8c5236', rough=0.45, coat=0.3)
    def sad(V): V = V.copy(); f = (V[:, 0] + 1) / 2; V[:, 1] *= 1.0 - 0.72 * ease_(f * 1.25); V[:, 2] *= 1 - 0.35 * f; V[:, 2] += 0.35 * (1 - f) ** 2 + 0.10 * f ** 3; V[:, 2] = np.maximum(V[:, 2], -0.35); return V
    ball(zs, (0.84, 0.50, 0.36), lea, n=34, m=20, warp=sad)
    for x in (-15.6, -12.9): tube([P(x + 1.1 * cos(t) * 0.5, -37.4 + t * 0.32, -0.12 + sin(t) * 0.09) for t in np.linspace(0, TAU * 1.8, 26)], 0.028, chrome, n=6, s=1)
    fuse([ball(zs + v3(x, y, z), r_, snow(), n=20, m=12) for x, y, z, r_ in ((-0.32, -0.05, 0.38, (0.46, 0.42, 0.18)), (0.06, 0.0, 0.31, (0.36, 0.28, 0.13)), (-0.58, -0.10, 0.42, (0.20, 0.34, 0.13)), (-0.44, -0.40, 0.26, (0.13, 0.10, 0.14)))], snow(), voxel=0.05, smooth=6)
    # stem, bars and a grip with streamers
    tb([(14.7, -36), (13.6, -41.2)], 0.13, chrome, d=0.0, caps=(0, 1)); tb([(13.6, -40.8), (17.6, -43.0), (17.0, -46.2), (9.0, -45.6)], 0.125, chrome, d=-0.50, s=8)
    tb([(10.4, -45.75), (4.2, -45.2)], [0.20, 0.185, 0.20, 0.185, 0.205], clay('#fff1d8', rough=0.6), d=-0.50, s=8); rnd = random.Random(5)
    for i, hx in enumerate(('#ff7ab0', '#ffd23a', '#45c4c0', '#fff6ea', '#ff7ab0', '#8f6ad8', '#ffd23a')):
        e = (2.6 - i * 1.15 + rnd.uniform(-0.5, 0.5), -32.6 + abs(i - 3) * -0.9 + rnd.uniform(-1.2, 1.2)); tb([(4.3, -45.2 + (i - 3) * 0.10), (2.6 - i * 0.2, -43.6 + i * 0.12), (2.4 - i * 0.62, -38.6), e], [0.07, 0.085, 0.09, 0.07], cloth(hx, rough=0.5, uv=False), d=-0.55 - 0.05 * (i % 3), n=8, flat=(1.0, 0.4), s=6)
    # the bell: much too big
    bc = P(13.4, -49.2, -0.52); ball(bc, (0.45, 0.45, 0.42), brass('#ffcf52', rough=0.13, light=0.16, stain=0.12), n=40, m=26); lathe_at(bc + v3(0, 0, -0.12), [(0.38, -0.12), (0.49, -0.07), (0.49, 0.0), (0.44, 0.03)], brass('#ffe29a', light=0.2), 34); ball(bc + v3(0, -0.02, 0.44), 0.10, gloss('#e2323a'), n=12, m=9); tb([(13.4, -47.8), (13.4, -45.8)], 0.10, chrome, d=-0.5, s=2)
    # the basket
    basket(P(26.4, -36.2, 0.0), 0.92)
    pts = {'back': (-WB, -WR), 'front': (WB, -WR), 'bell': pic(bc), 'saddle': pic(zs + v3(-0.1, 0, 0.36)), 'basket': pic(P(26.2, -37.4, 0))}; return pts


ease_ = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))


def lathe_at(c, prof, mat, n=30, **k):
    with at(c): return lathe(prof, mat, n=n, **k)


def basket(c, k=1.0):
    """Wicker, woven strand by strand. The middle of its rim at c."""
    a, b = yarn('#d9a05e', rough=0.7, twist=5), yarn('#c08244', rough=0.7, twist=5); n = 18
    with at(c, k=k):
        B = [Bunch(), Bunch()]; rad_ = lambda z: 0.52 + 0.20 * (z + 0.92) / 0.92
        for j in range(9):
            z = -0.90 + j * 0.105; A = np.linspace(0, TAU, n * 4 + 1); w = 0.040 * np.cos(A * n / 2 + (PI if j % 2 else 0)); B[j % 2].tube(np.stack([np.cos(A) * (rad_(z) + w) * 1.12, np.sin(A) * (rad_(z) + w) * 0.80, np.full(len(A), z)], 1), 0.052, n=7, k=1, side=(0, 0, 1))
        for i in range(n): t = (i + 0.5) / n * TAU; B[0].tube([(cos(t) * rad_(z) * 1.12, sin(t) * rad_(z) * 0.80, z) for z in (-0.92, -0.5, 0.0)], 0.036, n=6, k=2)
        B[0].done(a); B[1].done(b); ball((0, 0, -0.9), (0.60, 0.42, 0.06), wood('#a86a38', axis=0), n=26, m=8); ball((0, 0, -0.35), (0.62, 0.46, 0.10), felt('#7a4a2c'), n=26, m=8)
        A = np.linspace(0, TAU, 60, endpoint=False)
        for h in (0, PI): ring(np.stack([np.cos(A) * (rad_(0) * 1.12 + 0.045 * np.cos(A * 9 + h)), np.sin(A) * (rad_(0) * 0.80 + 0.045 * np.cos(A * 9 + h)), 0.03 + 0.045 * np.sin(A * 9 + h)], 1), 0.062, a if h else b, n=8, s=1, side=(0, 0, 1))
        with at((0.02, -0.66, -0.42)):          # a daisy
            for i in range(9): t = i / 9 * TAU; ball((cos(t) * 0.17, 0.02, sin(t) * 0.17), (0.105, 0.045, 0.062), clay('#fffaf0', rough=0.6), rot=(0, -t, 0), n=12, m=8)
            ball((0, -0.03, 0), (0.09, 0.06, 0.09), clay('#ffc62e'), n=14, m=10)


def bikewheel():
    """Seen flat from the side; the origin is the hub. It is turned by the game, so it is lit almost evenly."""
    chrome, sp = metal('#e6ecf4', rough=0.2), clay('#eef2f8', rough=0.35, sss=0.0)
    with at((0, 0, 0), (-TILT, 0, 0)):
        hoop(1.235, 0.115, clay('#565068', rough=0.75, sss=0.0), axis='y', m=72, n=14); hoop(1.10, 0.045, chrome, axis='y', m=64, n=10)
        with at((0, -0.075, 0)): hoop(1.225, 0.066, clay('#fff1dc', rough=0.7, sss=0.0), axis='y', m=72, n=10)
        for i in range(14):
            a = i / 14 * TAU; o = 0.12 * (1 if i % 2 else -1); d = 0.05 * (1 if i % 2 else -1); tube([(cos(a + o * 5) * 0.12, d, sin(a + o * 5) * 0.12), (cos(a) * 1.08, 0, sin(a) * 1.08)], 0.021, sp, n=6, s=1)
        ball((0, 0, 0), (0.17, 0.16, 0.17), chrome, n=20, m=14); ball((0, -0.14, 0), (0.075, 0.05, 0.075), gloss('#e2323a'), n=12, m=9)
        for i, hx in ((1, '#ff7ab0'), (4, '#45c4c0'), (8, '#ffffff'), (11, '#8f6ad8')): a = i / 14 * TAU; r = 0.62 + 0.12 * (i % 3); ball((cos(a) * r, -0.02, sin(a) * r), 0.075, gloss(hx, rough=0.2), n=12, m=9)
        a = rad(62)
        with at((cos(a) * 0.74, -0.06, sin(a) * 0.74), (0, -a, 0)): box((0, 0, 0), (0.46, 0.07, 0.17), gloss('#ffc21f', rough=0.12, coat=1.0), bev=0.05); box((0, -0.03, 0), (0.36, 0.04, 0.08), lampglow('#ffd84a', 0.55), bev=0.02)


# ---------- the letter box ----------

def mailbox(up=False):
    """Round and red, with a mouth for letters. The two screws over it are shut when it sleeps."""
    R, D, g = tin('#dc3a32', 0.12), tin('#b92c2c', 0.12), iron('#3a7462'); z0, z1, r = H(26), H(54), 1.12; Y = '#ffcf3a'
    # the foot
    lathe([(0, 0), (0.70, 0), (0.72, 0.10), (0.58, 0.18), (0.30, 0.30), (0.22, 0.55), (0.21, z0 - 0.35), (0.34, z0 - 0.25), (0.62, z0 - 0.10), (0.70, z0)], g, n=40); lathe([(0.2, 1.36), (0.30, 1.42), (0.31, 1.52), (0.2, 1.58)], iron('#4f9880'), n=30, s=2)
    drift([(0, -0.10, 1.10, 0.85, 0.20), (0.6, -0.35, 0.65, 0.5, 0.20)], under=0.3)
    # the box
    lathe([(0, z0 - 0.02), (r * 0.80, z0 - 0.02), (r * 1.02, z0 + 0.05), (r * 1.05, z0 + 0.20), (r, z0 + 0.28), (r, z1 - 0.35)], R, n=64, sharp=40); lathe([(r, z1 - 0.40), (r * 1.10, z1 - 0.34), (r * 1.13, z1 - 0.22), (r * 1.06, z1 - 0.12), (r * 0.96, z1 + 0.05), (r * 0.72, z1 + 0.27), (r * 0.38, z1 + 0.40), (0, z1 + 0.44)], R, n=64, s=2); lathe([(r * 1.0, z0 + 0.30), (r * 1.035, z0 + 0.33), (r * 1.035, z0 + 0.40), (r, z0 + 0.43)], D, n=60)
    on_ = lambda x, z, u=0.0: v3(sin(x / r) * (r + u), -cos(x / r) * (r + u), z); zm = z1 - 1.05; w = 0.70; sm = lambda q: 0.10 * q * q          # the corners of the mouth turn up
    hole = [(w * cos(a), zm + sm(cos(a)) + 0.155 * sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)]
    if up: hole = [(w * cos(a), zm + sm(cos(a)) + (0.20 if sin(a) > 0 else 0.23) * sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)]
    C = [on_(x * 0.02, lerp(zm, z, 0.02), 0.012) for x, z in hole]; loft([[on_(x * k, lerp(zm + sm(x * k / w), z, k), 0.012 + 0.0 * k) for x, z in hole] for k in (0.05, 0.4, 0.75, 1.0)], clay('#3a1424', rough=0.7, sss=0), cap=(True, False))
    ring([on_(x * 1.03, zm + (z - zm) * 1.06, 0.03) for x, z in hole], 0.062, brass(), n=10, s=1)
    f = lambda u, v: on_(lerp(-w * 1.0, w * 1.0, u), zm + 0.16 + sm(2 * u - 1) - v * 0.255 * (1 - 0.35 * abs(2 * u - 1) ** 3), 0.055 + 0.035 * sin(v * PI) + 0.10 * v)
    if up:       # lifted: a brass eyelid sticking out
        g_ = lambda u, v: on_(lerp(-w * 1.0, w * 1.0, u), zm + 0.21 + sm(2 * u - 1) + v * 0.12, 0.05 + v * 0.34 * (1 - 0.35 * abs(2 * u - 1) ** 3)); sheet(g_, 22, 5, brass(), thick=0.05); tube([g_(u, 1.0) for u in np.linspace(0, 1, 14)], 0.045, brass('#ffd98a'), n=8, s=1)
        ball(on_(0, zm - 0.10, 0.0) + v3(0, 0.02, 0), (0.34, 0.07, 0.10), clay('#e0707a', rough=0.4), n=20, m=12)
    else: sheet(f, 22, 7, brass(), thick=0.05); tube([f(u, 1.0) for u in np.linspace(0, 1, 14)], 0.042, brass('#ffd98a'), n=8, s=1)
    for s in (-1, 1):          # screws, or eyes
        p = on_(0.40 * s, zm + 0.52, 0.0); o = unit(v3(p[0], p[1], 0))
        with at(m=basis(p, o, (0, 0, 1))):
            lathe([(0.155, -0.02), (0.155, 0.03), (0.125, 0.075), (0, 0.10)], gloss('#fff6e2', rough=0.15) if up else brass('#ffd070'), n=24)
            if up: ball((0, -0.01, 0.075), (0.085, 0.09, 0.055), gloss('#2a1420', rough=0.05, coat=1.0), n=16, m=12); ball((-0.03, 0.035, 0.13), 0.025, lampglow('#ffffff', 2.2), n=8, m=6)
            else: tube([(-0.115, 0.0, 0.092), (-0.05, -0.028, 0.110), (0.05, -0.028, 0.110), (0.115, 0.0, 0.092)], 0.021, ink(), n=8, s=3)
    # a door for the postman, and the horn he used to blow
    zd = z0 + 0.98; dr = [on_(x, z, 0.02) for x, z in ((-0.62, z0 + 0.56), (0, z0 + 0.56), (0.62, z0 + 0.56), (0.62, zd), (0.62, z0 + 1.50), (0, z0 + 1.50), (-0.62, z0 + 1.50), (-0.62, zd))]; ring(dr, 0.028, D, n=8, s=1)
    horn(on_, zd + 0.02, 0.82, Y); ball(on_(0.50, z0 + 0.70, 0.02), (0.05, 0.03, 0.05), brass(), n=12, m=8)
    dome(1.10, 0.52, z1 + 0.02, seed=21 if not up else 21, droop=0.22, lip=0.12)
    return {'slot': pic(on_(0, zm - 0.02, 0.1)), 'top': pic((0, 0, z1 + 0.5))}


def horn(on_, z, k, hex):
    """A post horn, curled once, with a tassel."""
    m = gloss(hex, rough=0.28, coat=0.5); f = lambda x, y, u=0.05: on_(x * k, z + y * k, u)
    a = np.linspace(rad(200), rad(200) - TAU * 1.12, 40); P = [f(-0.02 + 0.27 * cos(t), 0.02 + 0.22 * sin(t), 0.05 + 0.03 * i / 40) for i, t in enumerate(a)]; tube([f(-0.60, 0.20)] + [f(-0.42, 0.16)] + P[2:], 0.040, m, n=9, s=2); tube([P[-1], f(0.10, 0.27, 0.08), f(0.34, 0.20, 0.08), f(0.56, 0.10, 0.08)], [0.045, 0.05, 0.075, 0.16], m, n=14, s=5, flat=(1, 0.55), side=(0, 0, 1)); ball(f(-0.62, 0.205), 0.055, m, n=10, m=8)
    for s in (-1, 1): tube([f(-0.02 + 0.02 * s, -0.20), f(0.05 * s, -0.36), f(0.10 * s - 0.02, -0.50)], [0.03, 0.035, 0.05], m, n=8, s=3)


# ---------- the tree ----------

TIERS = [(4.24, 2.62, 5.15, 21), (3.52, 4.86, 7.45, 18), (2.78, 7.12, 9.62, 15), (2.02, 9.45, 11.85, 12), (1.24, 11.80, 13.95, 9)]          # how far out, how high the tips, how high the roots, how many boughs
HANG = [(-74, -40, 0, 40, 74), (-58, -20, 20, 58), (-52, 0, 52), (-36, 36), (-48, 48)]


def bough(R, zt, zr, a, k=1.0, up=0.0):
    """The line of a bough, a degrees round from the front."""
    o = v3(sin(rad(a)), -cos(rad(a)), 0); return [o * R * 0.10 * k + v3(0, 0, zr + up), o * R * 0.48 * k + v3(0, 0, lerp(zr, zt, 0.42) + 0.22 + up), o * R * 0.82 * k + v3(0, 0, lerp(zr, zt, 0.88) + up), o * R * k + v3(0, 0, zt + 0.10 + up)]


def tree():
    """Felt boughs with needles of thick yarn, tier over tier, in a wooden tub. Snow lies along the boughs; nothing hangs on them yet."""
    rnd = random.Random(7); P = {}; hues = ('#458f68', '#5ea878', '#7fbf88', '#a6d69a'); B = [Bunch() for _ in hues]; core = plush('#4a8f6c', light=0.05); inner = plush('#38775a', light=0.03); S_ = [[] for _ in TIERS]
    # the tub
    w = [wood(h, rough=0.5, axis=2, grain=0.8) for h in ('#ffcf98', '#ffd9a8', '#f8c188')]; n = 17
    for i in range(n):
        a0, a1 = [(i + q) / n * TAU + 0.05 for q in (0.02, 0.98)]; A = np.linspace(a0, a1, 5); f = lambda r, z: [(cos(t) * r, sin(t) * r, z) for t in A]
        loft([f(1.10, 0.0) + f(0.98, 0.0)[::-1], f(1.20, 0.8) + f(1.08, 0.8)[::-1], f(1.32, 1.70) + f(1.20, 1.70)[::-1]], w[i % 3], sharp=40, bev=0.02)
    for z, r in ((0.36, 1.155), (1.26, 1.262)): lathe([(r, z - 0.10), (r + 0.045, z - 0.09), (r + 0.055, z + 0.10), (r + 0.01, z + 0.11)], brass('#f2b84e', rough=0.30, light=0.16), n=56, sharp=40)
    for s_ in (-1, 1): tube([(1.28 * s_, -0.2, 1.42), (1.62 * s_, -0.24, 1.36), (1.66 * s_, -0.24, 1.0), (1.25 * s_, -0.2, 0.98)], 0.075, wool('#f0d6a0'), n=9, s=6)
    ball((0, 0, 1.52), (1.2, 1.2, 0.16), clay('#7a5240', rough=0.95, sss=0), n=36, m=10); dome(1.08, 0.20, 1.60, seed=9, droop=0.05); tube([(0, 0, 1.4), (0.03, 0, 6), (0, 0, 14.6)], [0.40, 0.32, 0.10], wood('#a87048', rough=0.8, coat=0), n=16)
    # the boughs, and the snow that lies on them from the trunk outwards, a tongue of it on every one
    li = 0; W_ = []; Z = []
    for ti, (R, zt, zr, n) in enumerate(TIERS):
        lathe([(0.15, zr + 0.30), (R * 0.36, lerp(zr, zt, 0.40)), (R * 0.66, zt + 0.42), (R * 0.58, zt + 0.22), (0.2, zt + 0.5)], inner, n=36, s=2)
        front = list(HANG[ti]); rest = [a for a in np.arange(n) / n * 360 - 180 + 6 if min(abs((a - f + 180) % 360 - 180) for f in front) > 360 / n * 0.62]; big = 0.62 + 0.38 * R / 4.24
        for layer, angs in enumerate((front + rest, [a + 180 / n for a in np.arange(n) / n * 360 - 180])):
            for a in angs:
                a = (a + 180) % 360 - 180; hang = layer == 0 and a in front; kk = 1.0 if hang else rnd.uniform(0.92, 1.0) if layer == 0 else rnd.uniform(0.72, 0.80); up = 0.0 if layer == 0 else 0.42; L = bough(R, zt + (0 if hang else rnd.uniform(-0.08, 0.10)), zr, a, kk, up); C = spline(L, 6); T, side, N = frames(C, (0, 0, 1)); M = len(C) - 1; rr = np.interp(np.linspace(0, 1, M + 1), (0, 0.35, 0.8, 1), (0.22, 0.34, 0.27, 0.09)) * big
                tube(C, rr, core, n=10, raw=True)
                if hang: P[f'b{li}'] = pic(C[-1] + v3(0, -0.05, -0.12)); li += 1
                if cos(rad(a)) < -0.35: continue
                W_.append((C, T, side, rr, M, big)); t0, t1 = (0.16, rnd.choice((0.34, 0.44, 0.52, 0.60, 0.66, 0.74))) if layer else (0.34, rnd.choice((0, 0, 0.52, 0.58, 0.66, 0.72))); t1 = t1 if ti < 4 else {-40: 0.62, 0: 0.40, 80: 0.52}.get(round(a), 0) if layer else 0
                if t1:
                    K = np.linspace(t0 * M, t1 * M, 9); g = lambda X: np.stack([np.interp(K, np.arange(M + 1), X[:, i]) for i in range(3)], 1); u = np.linspace(0, 1, 9); q = [rnd.uniform(0, TAU) for _ in range(3)]; w_ = np.interp(K, np.arange(M + 1), rr); r_ = (w_ * 1.10 + 0.05) * (1 - 0.50 * u ** 4) * (1 + 0.16 * np.sin(u * 6.5 + q[0])); G = g(side); sd = np.cross(g(T), G); c = g(C) + G * (w_ * 0.60 + 0.15)[:, None] + sd * (0.12 * big * np.sin(u * 4.4 + q[1]))[:, None]
                    S_[ti].append(tube(c, r_, snow(), n=16, s=3, flat=(0.60, 1.10), side=G[0])); Z.append((c, r_))
    Zc, Zr = np.concatenate([z[0] for z in Z]), np.concatenate([z[1] for z in Z]); buried = lambda x: (np.linalg.norm(Zc - x, axis=1) < Zr * 1.02).any()
    for C, T, side, rr, M, big in W_:
        m = int(88 * big) + 8
        for i in range(m):
            t = 0.06 + 0.94 * (i + rnd.random()) / m; q = min(M, int(t * M)); up_ = side[q]; sd = np.cross(T[q], up_); th = rnd.uniform(-0.45, PI + 0.45); o = up_ * sin(th) * 0.85 + sd * cos(th); b_ = C[q] + o * rr[q] * 0.78; l = rnd.uniform(0.42, 0.60) * big ** 0.6; d = unit(T[q] * 0.98 + o * rnd.uniform(0.34, 0.80) + v3(0, 0, -0.10)); hue = clamp(int(t * 2.9 + rnd.uniform(-0.8, 1.0)), 0, 3)
            if buried(b_ + d * l) or buried(b_ + d * l * 0.6): continue
            B[int(hue)].tube([b_, b_ + d * l * 0.55 + v3(0, 0, 0.02), b_ + d * l + v3(0, 0, 0.04)], [0.066, 0.076, 0.022], n=6, k=2)
        for i in range(6): th = i / 6 * TAU; o = side[-1] * sin(th) + np.cross(T[-1], side[-1]) * cos(th); d = unit(T[-1] + o * 0.55); B[3 if i % 2 else 2].tube([C[-1] - T[-1] * 0.1, C[-1] + d * 0.2, C[-1] + d * 0.40 * big ** 0.5], [0.06, 0.07, 0.022], n=6, k=2)
    # its tip
    tube([(0, 0, 13.4), (0, 0, 14.4), (0.02, 0, H(150))], [0.34, 0.22, 0.05], core, n=12)
    for i in range(70): t = i / 70; a = i * 2.4; z = 13.4 + t * 1.65; r = lerp(0.30, 0.05, t); o = v3(cos(a), sin(a), 0); d = unit(o * lerp(1.0, 0.5, t) + v3(0, 0, 0.55)); B[1 + (i % 3)].tube([o * r + v3(0, 0, z), o * r + v3(0, 0, z) + d * 0.22, o * r + v3(0, 0, z) + d * lerp(0.52, 0.34, t)], [0.06, 0.065, 0.02], n=6, k=2)
    for b, h in zip(B, hues): b.done(wool(h, 3.5, 0.13))
    for L in S_:
        if L: fuse(L, snow(k=1.2), voxel=0.055, smooth=4)
    # where fairy lights go: three turns, loose, falling from left to right
    curves = [spline(bough(R, zt, zr, 0), 12) for R, zt, zr, _ in TIERS]
    def out(z): return max([float(np.interp(-z, -c[:, 2], -c[:, 1])) if c[-1, 2] - 0.3 < z <= c[0, 2] else 0 for c in curves] + [0.25]) + 0.42
    for j, (za, zb) in enumerate(((13.3, 11.15), (10.35, 7.55), (6.75, 3.65))):
        for i in range(8): u = i / 7; a = rad(lerp(-70, 70, u)); z = lerp(za, zb, u) - 0.32 * sin(PI * u); r = out(z); P[f'l{j * 8 + i}'] = pic((sin(a) * r, -cos(a) * r, z))
    P['top'] = pic((0, 0, H(149.4))); return P


# ---------- what hangs on it ----------

def thread(z=-0.34, hex='#ffd76a', w=0.10):
    """A loop of thread: the origin is its top."""
    m = brass(hex, light=0.2); tube([(0.02, 0, z), (-w, 0, z * 0.45), (0, 0, -0.03), (w, 0, z * 0.45), (-0.02, 0, z)], 0.026, m, n=7, s=6)


def capped(z):
    lathe_at((0, 0, z), [(0.15, -0.10), (0.165, -0.08), (0.165, 0.06), (0.13, 0.09), (0.0, 0.10)], brass('#ffcf5e'), 24); hoop_at((0, 0, z + 0.15), 0.06, 0.022, brass('#ffcf5e'))


def hoop_at(c, R, r, mat, axis='y', **k):
    with at(c): return hoop(R, r, mat, m=22, n=8, axis=axis, **k)


def bauble(kind):
    """A glass ball, blown and painted by hand. 10 across."""
    r, z = 0.50, -0.98; c = {k: np.array(lin(h)) for k, h in dict(red='#e02a34', deep='#b0182a', gold='#ffc83a', blue='#2f78d8', night='#2257b4', pink='#ff85b4', white='#fffaf2', green='#3f9a5a', rose='#ffd0e0').items()}
    def paint(V):
        x, y, h = V[:, 0], V[:, 1], V[:, 2]; a = np.arctan2(x, -y); C = np.tile(c['white'], (len(V), 1)); on = lambda m, k: C.__setitem__(m, c[k])
        if kind == 'red':
            on(slice(None), 'red'); f = np.abs((a / TAU * 9) % 1 - 0.5) * 2; on(np.abs(h) < 0.36, 'white'); on(np.abs(h) < 0.30 * f, 'red'); on(np.abs(h) < 0.30 * f - 0.14, 'gold')
            for hh in (0.50, -0.50): g = np.abs((a / TAU * 14) % 1 - 0.5) / 14 * TAU * np.sqrt(np.clip(1 - h * h, 0.05, 1)); on(g ** 2 + (h - hh) ** 2 < 0.055 ** 2, 'white')
        elif kind == 'blue':
            on(slice(None), 'blue'); on(h > 0.72, 'night'); g = random.Random(4)
            for _ in range(46): t, q = g.uniform(-PI, PI), g.uniform(-0.25, 0.85); d = v3(sin(t) * sqrt(1 - q * q), -cos(t) * sqrt(1 - q * q), q); on((V @ d) > cos(g.uniform(0.045, 0.085)), 'white')
            hill = -0.42 + 0.10 * np.sin(a * 2 + 0.6) + 0.05 * np.sin(a * 5); on(h < hill, 'white')
            for t, s_ in ((-0.62, 1.0), (0.10, 1.25), (0.55, 0.85), (2.2, 1), (-2.2, 1)):
                u = (a - t) * np.sqrt(np.clip(1 - h * h, 0.05, 1)); b = -0.44 + 0.10 * sin(t * 2 + 0.6); v = (h - b) / (0.40 * s_); on((v > 0) & (v < 1) & (np.abs(u) < 0.155 * s_ * (1.0 - v) * (0.75 + 0.5 * (1 - (v * 3) % 1))), 'green')
        elif kind == 'pink':
            f = (a / TAU * 7 + h * 0.75) % 1; on(slice(None), 'pink'); on(f < 0.36, 'white'); on((f > 0.36) & (f < 0.42), 'deep'); on((f > 0.94), 'deep')
        return C
    if kind == 'gold':
        with at((0, 0, z)): lathe([(cos(t) * r, sin(t) * r) for t in np.linspace(-PI / 2 + 0.02, PI / 2 - 0.02, 40)], brass('#ffc93e', rough=0.16, light=0.22, stain=0.15), n=144, wave=lambda a, q: 0.045 * (np.abs(np.cos(a * 6)) - 0.4)); hoop(r * 1.03, 0.045, gloss('#e2323a', rough=0.12), axis='z', m=60, n=10)
        for i in range(12): a = i / 12 * TAU; ball((cos(a) * r * 1.07, sin(a) * r * 1.07, z), 0.055, gloss('#fff6e6', rough=0.15), n=10, m=8)
    else: ball((0, 0, z), r, enamel(), n=200, m=130, paint=paint)
    f = lambda u, v: v3(0, 0, z) + r * 1.012 * unit(v3(-0.62 + 0.30 * u + 0.05 * v, -0.66, 0.36 + 0.34 * v - 0.05 * u)); w = lampglow('#ffffff', 0.75)          # a window in it
    for u in (0, 0.55):
        for v in (0, 0.55): sheet(lambda p, q, u=u, v=v: f(u + 0.45 * p, v + 0.45 * q), 5, 5, w)
    capped(z + r + 0.02); thread(z + r + 0.20)


def heartline(k, z, y=0.0, n=60): return [(k * 16 * sin(t) ** 3, y, z + k * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in np.linspace(0, TAU, n, endpoint=False)]


def soften(P, k=2):
    """Round the corners of a closed line."""
    P = np.asarray(P, float)
    for _ in range(k): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    return P


def gingerheart():
    z = -0.98; m = clay('#c07a3c', rough=0.8, lumps=1.4, sss=0.05); ice_ = clay('#fffaf0', rough=0.45, sss=0.1, lumps=0.5); p = soften(heartline(0.0345, z, n=48), 5)
    slab([(a, c) for a, _, c in p], 0.24, m, y=-0.12, bev=0.09); q = soften(heartline(0.0272, z + 0.012, -0.145, 72), 9); ring([(x * (1 + 0.035 * sin(i * TAU / 6)), y, z + (h - z) * (1 + 0.035 * sin(i * TAU / 6))) for i, (x, y, h) in enumerate(q)], 0.042, ice_, n=9, s=2, side=(0, 1, 0))
    with at((0, -0.15, z + 0.02), (0, 0, 0), (1, 0.42, 1)): ball((-0.065, 0, 0.05), (0.10, 0.12, 0.10), gloss('#e2323a', rough=0.2), n=16, m=12); ball((0.065, 0, 0.05), (0.10, 0.12, 0.10), gloss('#e2323a', rough=0.2), n=16, m=12); tube([(0, 0, 0.04), (0, 0, -0.12)], [0.135, 0.02], gloss('#e2323a', rough=0.2), n=16, s=6)
    for x, h, hx in ((-0.27, 0.20, '#ffd23a'), (0.27, 0.20, '#45c4c0'), (-0.17, -0.17, '#ff85b4'), (0.17, -0.17, '#7ac05a'), (0, -0.33, '#ffd23a'), (0, 0.23, '#fffaf0')): ball((x, -0.135, z + h), (0.048, 0.04, 0.048), gloss(hx, rough=0.25), n=12, m=9)
    ball((0, -0.02, z + 0.36), (0.05, 0.13, 0.05), ink('#6a3a1c'), n=10, m=8); thread(-0.58, '#e2323a', 0.09)


def strawstar():
    """Plaited from straw, tied with red wool."""
    z = -0.94; m = [yarn(h, rough=0.45, twist=0.5) for h in ('#ffe2a0', '#f8cd70')]; red = yarn('#f0443a'); tip = []
    for i in range(8):
        a = i / 8 * PI; d = v3(cos(a), 0, sin(a)); n = v3(-sin(a), 0, cos(a)); long = i % 2 == 0; L = 0.61 if long else 0.43; y = -0.03 * (i % 4) - (0.0 if long else 0.05); w = 0.092 if long else 0.070
        for o in (-1, 1): tube([d * -L + n * o * w * 0.25 + v3(0, y, z), d * -L * 0.62 + n * o * w + v3(0, y, z), n * o * 0.012 + v3(0, y, z), d * L * 0.62 + n * o * w + v3(0, y, z), d * L + n * o * w * 0.25 + v3(0, y, z)], [0.030, 0.042, 0.036, 0.042, 0.030], m[0 if long else 1], n=8, s=5, flat=(1, 0.6), side=n)
        tip += [(d * s * L * 0.62 + v3(0, y - 0.045, z), n) for s in (-1, 1)]
    for c, n in tip: tube([c - n * 0.125, c + v3(0, -0.02, 0), c + n * 0.125], 0.020, red, n=7, s=3)
    hoop_at((0, -0.15, z), 0.17, 0.022, red)
    ball((0, -0.17, z), (0.085, 0.06, 0.085), red, n=16, m=12); thread(-0.34, '#e2323a', 0.07)


def clipcandle():
    """The origin is the clip: this one does not hang, it stands on the bough."""
    b = brass('#f2b84a'); wx = clay('#fff6e4', rough=0.4, sss=0.4, lumps=1.2)
    lathe([(0, 0.20), (0.40, 0.21), (0.47, 0.28), (0.48, 0.36), (0.43, 0.35), (0.38, 0.29), (0.0, 0.28)], b, n=40, wave=lambda a, z: 0.05 * np.cos(a * 9) * (z > 0.25)); lathe([(0.17, 0.27), (0.185, 0.50), (0.15, 0.50)], b, n=24)
    for s in (-1, 1): tube([(0.02, -0.06 * s, 0.24), (0.05, -0.17 * s, 0.10), (0.04, -0.10 * s, -0.10), (0.02, -0.17 * s, -0.32)], [0.05, 0.075, 0.07, 0.05], b, n=9, s=5, flat=(1.5, 0.6), side=(1, 0, 0))
    ball((0.03, -0.12, -0.05), 0.075, brass('#ffd98a'), n=12, m=9); lathe([(0.130, 0.30), (0.140, 0.6), (0.132, 1.30), (0.11, 1.35), (0.04, 1.32), (0, 1.31)], wx, n=28, s=2)
    for a, z0, z1, r in ((-1.9, 1.32, 0.98, 0.045), (-0.9, 1.32, 1.12, 0.04), (-2.7, 1.32, 1.05, 0.04), (0.3, 1.3, 0.9, 0.04)): x, y = cos(a) * 0.135, sin(a) * 0.135; tube([(x * 0.8, y * 0.8, z0), (x, y, lerp(z0, z1, 0.4)), (x * 1.05, y * 1.05, z1)], [0.03, 0.035, r * 1.25], wx, n=9, s=4)
    with at((0, 0, 0.75)):
        P = [(cos(t) * 0.150, sin(t) * 0.150, t * 0.055 - 0.35) for t in np.linspace(0, TAU * 1.9, 40)]; tube(P, 0.022, gloss('#e2323a', rough=0.3), n=6, s=1)
    tube([(0, 0, 1.30), (0.01, 0, 1.42)], 0.02, ink('#3a2a24'), n=6, s=2)
    F = Nodes('flame'); L = F.loc(); h = F.add('SeparateXYZ', {0: L}).outputs[2]; F.set(color=lin('#ffb040'), rough=1.0, glowc=F.ramp(h, [(0.0, '#ff8a20'), (0.40, '#ffc850'), (0.9, '#fff4c4')]), glow=1.5)
    with at((0, 0, 1.40)): lathe([(0.0, -0.02), (0.075, 0.06), (0.118, 0.17), (0.100, 0.30), (0.045, 0.45), (0.0, 0.56)], F.m, n=26, s=4)
    ball((0, -0.075, 1.50), (0.045, 0.04, 0.09), lampglow('#fffbe8', 2.6), n=12, m=9)
    return {'flame': pic((0, 0, 1.6))}


def glassbird():
    """A bird of felt with a tail of feathers. It looks right."""
    z = -0.92; b, w, t_ = felt('#3fb0c0', sheen=0.4), felt('#fff3dc'), [felt(h, sheen=0.4) for h in ('#e8503c', '#ffc23a', '#fff3dc')]
    ball((0.02, 0, z), (0.36, 0.28, 0.30), b, n=34, m=22, warp=lambda V: V * np.stack([np.ones(len(V)), 1 - 0.25 * np.clip(-V[:, 0], 0, 1), 1 - 0.30 * np.clip(-V[:, 0], 0, 1)], 1)); ball((0.07, -0.05, z - 0.05), (0.30, 0.245, 0.255), w, n=30, m=20); ball((0.28, 0, z + 0.24), (0.215, 0.20, 0.205), b, n=28, m=20)
    tube([(0.44, -0.03, z + 0.24), (0.56, -0.05, z + 0.215), (0.62, -0.05, z + 0.20)], [0.075, 0.045, 0.012], brass('#ffc23a'), n=10, s=4); ball((0.335, -0.17, z + 0.275), (0.044, 0.03, 0.050), gloss('#1a1016', rough=0.06, coat=1), n=14, m=10); ball((0.325, -0.20, z + 0.292), 0.013, lampglow('#ffffff', 2), n=8, m=6); ball((0.375, -0.165, z + 0.185), (0.05, 0.03, 0.035), clay('#ff9a8a', rough=0.7), n=12, m=8)
    for i, a in enumerate((-0.38, -0.12, 0.14, 0.40)): d = v3(-cos(a), 0, sin(a) + 0.12); s_ = v3(-0.26, 0.02 * i - 0.03, z + 0.02); tube([s_, s_ + d * 0.24, s_ + d * 0.44], [0.05, 0.095, 0.05], t_[i % 3], n=10, s=5, flat=(1, 0.35), side=(d[2], 0, -d[0]))
    tube([(0.13, -0.27, z + 0.05), (-0.06, -0.31, z + 0.0), (-0.28, -0.27, z - 0.10)], [0.09, 0.15, 0.04], felt('#2a8a9c', sheen=0.4), n=16, s=6, flat=(1, 0.32), side=(0.2, 0, 1))
    for q in (0.0, 0.5): ball((0.02 - q * 0.22, -0.335, z + 0.015 - q * 0.05), (0.030, 0.02, 0.030), t_[1], n=9, m=7)
    for x in (0.0, 0.14): tube([(x + 0.02, -0.03, z - 0.27), (x + 0.03, -0.05, z - 0.40)], 0.022, brass('#ffc23a'), n=7, s=2)
    thread(z + 0.30, '#ffd76a', 0.08)


def swirl(P, r, c1, c2, k=1.6, turns=1, n=20, s=10, mat=None):
    """A stick of rock: two colours wound round it, k windings to the unit."""
    Q = spline(np.asarray(P, float), s); T, A, B = frames(Q); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; m = int(L[-1] * 46); u = np.linspace(0, L[-1], m); f = lambda M: np.stack([np.interp(u, L, M[:, i]) for i in range(3)], 1); C, A, B, T = f(Q), f(A), f(B), f(T); a = np.arange(n) / n * TAU; R = np.full(m, r); e = 5
    C = np.r_[[C[0] - T[0] * r * sin(q) * 0.8 for q in np.linspace(1.4, 0.2, e)], C, [C[-1] + T[-1] * r * sin(q) * 0.8 for q in np.linspace(0.2, 1.4, e)]]; R = np.r_[[r * cos(q) for q in np.linspace(1.4, 0.2, e)], R, [r * cos(q) for q in np.linspace(0.2, 1.4, e)]]; pad = lambda M: np.r_[np.repeat(M[:1], e, 0), M, np.repeat(M[-1:], e, 0)]; A, B, u = pad(A), pad(B), pad(u)
    rings = C[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * B[:, None]); w = (u[:, None] * k + a[None] / TAU * turns) % 1; w1, w2 = np.array(lin(c1)), np.array(lin(c2)); col = np.where(((w < 0.44) | ((w > 0.62) & (w < 0.68)))[..., None], w1, w2); return loft(rings, mat or enamel(rough=0.16, coat=0.7), col=col.reshape(-1, 4))


def cane():
    """Hooked over the bough by its own crook."""
    t = np.linspace(PI * 0.98, 0, 9); P = [(-0.30, 0, -0.62)] + [(0.0 + cos(a) * 0.29, 0, -0.42 + sin(a) * 0.29) for a in t[1:]] + [(0.29, 0, -0.9), (0.285, 0, -1.30), (0.28, 0, -1.62)]
    with at((-0.02, 0, 0), (0, rad(6), 0)): swirl(P, 0.118, '#e02a34', '#fffaf2', 2.6, n=24)
    with at((0.235, -0.16, -0.88), (0, rad(4), 0)): bow(0.40, '#3f9a5a')


def jinglebell():
    z = -0.52; m = brass('#ffc93e', rough=0.18, light=0.2, stain=0.2)
    lathe_at((0, 0, z), [(0.0, 0.0), (0.10, -0.01), (0.20, -0.07), (0.265, -0.22), (0.30, -0.45), (0.355, -0.66), (0.475, -0.80), (0.505, -0.87), (0.47, -0.90), (0.40, -0.86), (0.0, -0.60)], m, 56, s=3); lathe_at((0, 0, z), [(0.300, -0.40), (0.330, -0.43), (0.340, -0.50), (0.325, -0.53)], brass('#ffe19a', light=0.2), 48)
    ball((0.02, -0.03, z - 0.93), 0.115, brass('#e2a23a'), n=18, m=12); hoop_at((0, 0, z + 0.06), 0.075, 0.03, m)
    with at((0, -0.22, z + 0.02)): bow(0.62)
    for i in range(3): a = -PI / 2 + (i - 1) * 0.75; ball((cos(a) * 0.36, sin(a) * 0.36, z - 0.62), 0.04, gloss('#e2323a'), n=9, m=7)
    thread(z + 0.12)


def treestar():
    """The origin is the socket below it, which goes over the tip of the tree."""
    R, r, zc = 1.27, 0.60, 1.28; n = Nodes('stargold'); a_ = n.noise(n.loc(), 5, 4, 0.6); c = n.blend(0.25, lin('#ffc838'), n.ramp(a_, [(0.3, '#e09a3a'), (0.62, '#ffffff')]), 'MULTIPLY'); n.set(color=c, metal=0.45, rough=0.30, coat=0.6, coatr=0.1, normal=n.bump(a_, 0.03, 0.4), glow=0.42, glowc=lin('#ffb52e'))
    P = [(sin(i * PI / 5) * (R if i % 2 == 0 else r), zc + cos(i * PI / 5) * (R if i % 2 == 0 else r)) for i in range(10)]; V = [(x, 0, z) for x, z in P] + [(0, -0.40, zc), (0, 0.40, zc)]; o = mk(V, [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], n.m, bev=0.045)
    for i in range(10): x, z = P[i]; ball((x * 0.97, -0.02, zc + (z - zc) * 0.97), 0.085 if i % 2 == 0 else 0.06, lampglow('#fff0b0', 1.0) if i % 2 == 0 else brass('#ffe19a', light=0.3), n=12, m=9)
    for i in range(5): a = i * TAU / 5; tube([(sin(a) * 0.30, -0.335, zc + cos(a) * 0.30), (sin(a) * 0.86, -0.165, zc + cos(a) * 0.86)], [0.030, 0.016], brass('#fff0c0', light=0.4), n=7, s=2)
    ball((0, -0.36, zc), (0.17, 0.12, 0.17), lampglow('#fff6cc', 1.15), n=22, m=14); g = brass('#e6ac42'); lathe([(0.20, -0.02), (0.215, 0.02), (0.13, 0.42), (0.09, 0.66), (0.0, 0.68)], g, n=24); [hoop_at((0, 0, z), q, 0.03, g, 'z') for z, q in ((0.06, 0.205), (0.24, 0.17), (0.41, 0.135))]
    return {'middle': pic((0, 0, zc))}


# ---------- a sledge ----------

def sled():
    """Curled runners, a rope, a seat for one and a half."""
    w, w2, red = wood('#f6c78a', rough=0.45, axis=0), wood('#ecb474', rough=0.45, axis=0), tin('#dc3a32', 0.14); zs = 1.16
    for y, d in ((0.78, 1), (-0.78, 0)):
        P = [(-2.78, y, 0.22), (-2.55, y, 0.10), (-1.6, y, 0.07), (0.6, y, 0.07), (1.75, y, 0.12), (2.45, y, 0.42), (2.78, y, 0.92), (2.62, y, 1.38), (2.24, y, 1.44), (2.06, y, 1.20), (2.20, y, 1.00)]; tube(P, [0.09, 0.10, 0.10, 0.10, 0.10, 0.10, 0.095, 0.09, 0.08, 0.075, 0.07], red, n=12, s=6, flat=(1.25, 1.0), side=(0, 1, 0)); tube([(x, y, z - 0.085) for x, _, z in P[1:6]], 0.035, metal('#dfe6ee', rough=0.2), n=8, s=6, flat=(2.6, 1), side=(0, 1, 0)); ball(P[-1], 0.12, brass(), n=14, m=10)
        for x in (-2.05, -0.55, 0.95): box((x, y, 0.56), (0.20, 0.17, 0.92), w2, bev=0.04)
        box((-0.42, y, 1.01), (4.55, 0.17, 0.17), w2, bev=0.05)
    for x in (-2.05, -0.55, 0.95): box((x, 0, 0.92), (0.17, 1.66, 0.13), w2, bev=0.03)
    for i in range(5): y = 0.72 - i * 0.36; box((-0.40 + 0.03 * (i % 2), y, zs), (4.75 - 0.12 * abs(i - 2), 0.315, 0.12), (w, w2)[i % 2], bev=0.045)
    for x in (-2.05, -0.55, 0.95):
        for i in range(5): ball((x, 0.72 - i * 0.36, zs + 0.06), (0.04, 0.04, 0.025), brass(), n=9, m=6)
    tube([(2.33, -0.78, 1.0), (2.33, 0.78, 1.0)], 0.075, w2, n=10, s=2); ro = yarn('#f2dcae', twist=5)          # the rope
    tube([(2.36, -0.70, 0.98), (2.72, -0.95, 0.62), (2.60, -1.12, 0.20), (2.05, -1.24, 0.06), (1.2, -1.30, 0.045), (0.55, -1.12, 0.05), (0.85, -0.98, 0.06), (1.65, -1.05, 0.05)], 0.058, ro, n=9, s=7); ball((2.36, -0.76, 1.0), 0.12, ro, n=12, m=9)
    with at((-0.42, -0.88, 1.01)):          # painted flowers along the side
        for i, (x, hx) in enumerate(((-1.5, '#e2323a'), (-0.75, '#ffc83a'), (0, '#e2323a'), (0.75, '#ffc83a'), (1.5, '#e2323a'))):
            if i % 2 == 0: slab([(x + p[0] * 0.0062, p[1] * 0.0062) for p in [(16 * sin(t) ** 3, 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) for t in np.linspace(0, TAU, 28, endpoint=False)]], 0.05, gloss(hx, rough=0.35), y=-0.03, bev=0.012)
            else: [ball((x + cos(t) * 0.045, -0.01, sin(t) * 0.045), (0.032, 0.022, 0.032), gloss('#fff6e2', rough=0.35), n=9, m=7) for t in np.arange(5) / 5 * TAU]; ball((x, -0.025, 0), 0.026, gloss(hx), n=8, m=6)
    drift([(-2.35, 0.25, 0.42, 0.45, 0.20), (-1.95, 0.42, 0.40, 0.28, 0.14)], zs + 0.06, voxel=0.045)
    return {'seat': pic((-0.5, 0, zs + 0.06)), 'rope': pic((2.36, -0.76, 1.0))}


# ---------- snow ----------

@cached
def rolling(even=0.5):
    """Snow for things the game turns round: much of its light is its own and falls off towards the rim, so that no side is the lit one."""
    n = Nodes('rolling'); L = n.loc(); a = n.noise(L, 1.5, 3, 0.55); b = n.noise(L, 11, 5, 0.7); f = n.add('LayerWeight').outputs['Facing']; n.t.nodes[-1].inputs['Blend'].default_value = 0.5
    col = n.blend(n.m1('MULTIPLY', a, 0.6), (0.93, 0.95, 1.0, 1), (0.76, 0.84, 1.0, 1)); dim = 1 - 0.46 * even; nb = n.bump(b, 0.07, 0.55, n.bump(a, 0.25, 0.45)); cr = n.ramp(b, [(0.30, '#c4d0f0'), (0.60, '#ffffff')])
    n.set(color=n.blend(1.0, col, (dim, dim, dim, 1), 'MULTIPLY'), rough=0.65, spec=0.2, sss=0.25, sssr=(0.35, 0.55, 1.0), ssss=0.3, normal=nb, glowc=n.blend(1.0, n.blend(0.8, col, cr, 'MULTIPLY'), n.ramp(f, [(0.0, '#ffffff'), (0.45, '#f2f5ff'), (0.8, '#c2cdf0'), (1.0, '#98a6da')]), 'MULTIPLY'), glow=1.02 * even); return n.m


def mound(w, h, seed, d=0.62, lean=0.0):
    """A smooth heap on the ground, w across and h high, running out into the snow all round."""
    r = random.Random(seed); q = [r.uniform(0, TAU) for _ in range(6)]; a = np.arange(72) / 72 * TAU; R = []
    for k in np.linspace(1, 0, 22):
        ww = 1 + 0.05 * np.sin(a * 2 + q[0]) + 0.035 * np.sin(a * 3 + q[1]); z = h / 10 * (0.5 * (0.5 + 0.5 * cos(PI * k ** 1.9)) + 0.5 * (1 - k * k)) * (1 + 0.10 * np.sin(a + q[2]) * k + 0.08 * np.sin(a * 2 + q[3]) * k + 0.05 * np.sin(a * 3 + q[4]) * k); R.append(np.stack([np.cos(a) * w / 20 * k * ww + lean * (1 - k), np.sin(a) * w / 20 * d * k * ww, z - (0.05 if k == 1 else 0)], 1))
    loft(R, snow(k=1.2), cap=(True, True), sub=1); return r


def chop(V, seed, n=8, c=(0.56, 0.88), k=0.05):
    """The unit ball with broken faces."""
    g = np.random.default_rng(seed)
    for _ in range(n): d = unit(g.normal(size=3)); V = V - np.maximum(0, V @ d - g.uniform(*c))[:, None] * d
    return swell(V, seed + 1, k, 3.0)


def chunk(c, s, seed, mat=None, flat=(1.0, 0.85, 0.80), rot=None, **k):
    """A broken-off lump of snow, about s from its middle to its edge."""
    r = random.Random(seed * 13 + 5); n = max(14, min(40, int(16 + s * 40))); return ball(c, (s * 1.12 * flat[0], s * 1.12 * flat[1], s * 1.12 * flat[2]), mat or snow(k=1.3), n=n, m=int(n * 0.66), rot=rot or (r.uniform(-0.7, 0.7), r.uniform(-0.8, 0.8), r.uniform(0, 3)), warp=lambda V: chop(V, seed, **k))


def crumbs(L, mat=None):
    """Loose bits of snow, (x, y, z, size)."""
    for i, (x, y, z, s) in enumerate(L):
        q = i * 7 + int(x * 100) % 97; chunk((x, y, z), s, q, mat)
        if s > 0.17: r = random.Random(q); a = r.uniform(0, TAU); chunk((x + cos(a) * s * 0.78, y - 0.05, z + sin(a) * s * 0.62), s * 0.55, q + 3, mat)


def burst(k):
    """The heap broken open: a ring of broken crust, and lumps on their way up (0) or already spreading (1)."""
    r = random.Random(40 + k); n = (19, 23)[k]; R = (1.52, 1.98)[k]; q = (1.0, 0.70)[k]; m = snow(); L = [ball((x, y, 0), (a, b, h), m, n=30, m=16, warp=lambda V: np.c_[swell(V, 5, 0.05)[:, :2], np.where(V[:, 2] < 0, V[:, 2] * 0.15, V[:, 2])]) for x, y, a, b, h in ((0, 0, R * 1.05, R * 0.62, 0.20), (0, -0.2, R * 1.26, R * 0.74, 0.12), (-R * 0.74, 0.1, 0.62, 0.50, 0.46 * q), (R * 0.76, 0.1, 0.62, 0.50, 0.44 * q), (0, R * 0.40, R * 0.72, 0.42, 0.52 * q))]
    for i in range(n):
        a = i / n * TAU + r.uniform(-0.10, 0.10); back = sin(a) > -0.1; s = r.uniform(0.32, 0.52) * q * (1.08 if back else 0.78); L.append(chunk((cos(a) * R * r.uniform(0.88, 1.02), sin(a) * R * 0.50, s * (0.92 if back else 0.80)), s, 100 * k + i, m, (0.9, 0.7, 0.9), k=0.03))
    fuse(L, snow(k=1.1), voxel=0.050, smooth=3); C = []; m = (16, 19)[k]
    for i in range(m): a = rad(lerp(16, 164, (i + r.uniform(0.2, 0.8)) / m)); d = lerp(*((1.55, 2.80), (2.20, 3.55))[k], ((i * 5) % 8) / 7 * 0.85 + r.uniform(0, 0.15)); s = ((0.30, 0.12, 0.21, 0.10, 0.25, 0.15), (0.24, 0.10, 0.17, 0.09, 0.20, 0.12))[k][i % 6] * r.uniform(0.9, 1.1); C.append((cos(a) * d * 1.02, r.uniform(-0.6, 0.4), sin(a) * d * 0.98 + 0.25, s))
    crumbs(C)
    if k: crumbs([(x, -0.75 + 0.2 * (i % 2), 0.10, s) for i, (x, s) in enumerate(((-2.95, 0.13), (-2.45, 0.09), (2.60, 0.15), (3.10, 0.09)))])


def snowball():
    """The origin is its middle. The marks of three small fingers and a thumb."""
    cuts = [((-0.42, -0.80, 0.52), (0.30, -0.95, 0.42)), ((-0.50, -0.86, 0.16), (0.26, -1.0, 0.04)), ((-0.44, -0.88, -0.20), (0.24, -0.98, -0.34)), ((0.50, -0.80, -0.30), (0.62, -0.72, 0.25))]
    def w(V):
        V = swell(V, 5, 0.035, 2.2); k = np.zeros(len(V))
        for a, b in cuts: a, b = unit(v3(*a)), unit(v3(*b)); t = np.clip(((V - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.linalg.norm(V - (a + t[:, None] * (b - a)), axis=1); k = np.maximum(k, np.exp(-(d / 0.125) ** 2))
        return V * (1 - 0.115 * k)[:, None]
    ball((0, 0, 0), 0.495, rolling(0.42), n=110, m=72, warp=w)


def bigball():
    """Rolled across half the street and it has kept what it met. The origin is where it touches the ground; turn it round (0, -22)."""
    c = E(0, -22, 0); R = 2.17
    def w(V):
        V = swell(V, 9, 0.005, 2.4); u = V / np.linalg.norm(V, axis=1)[:, None]; a = np.arctan2(u[:, 2], u[:, 0]); r = np.hypot(u[:, 0], u[:, 2]); f = (r * 3.2 - a / TAU + 0.03 * np.sin(a * 5)) % 1; front = np.clip(-u[:, 1] * 3 + 0.6, 0, 1); return V * (1 + front * (0.020 * f ** 2 - 0.030 * np.exp(-(np.minimum(f, 1 - f) / 0.045) ** 2)))[:, None]
    with at(c, (-TILT, 0, 0)):
        ball((0, 0, 0), R, rolling(0.55), n=180, m=120, warp=w); on_ = lambda a, q, up=0.0: unit(v3(cos(a) * sin(q), -cos(q), sin(a) * sin(q))) * (R + up); st = wood('#7a5240', rough=0.8, coat=0)
        tube([on_(2.2, 1.12, -0.10), on_(2.2, 0.86, 0.14), on_(2.35, 0.60, 0.05)], [0.05, 0.065, 0.045], st, n=8, s=5, wob=0.06); tube([on_(2.2, 0.88, 0.12), on_(2.02, 0.80, 0.42)], [0.045, 0.02], st, n=7, s=3)
        for a, q, h, t in ((0.55, 0.72, '#e0893a', 0.4), (4.4, 0.78, '#d8a03a', 2.0), (5.4, 0.42, '#c8603a', 4.0)): 
            p = on_(a, q, 0.075); z = unit(p); x = unit(np.cross(z, (sin(t), 0.2, cos(t)))); y = np.cross(z, x); sheet(lambda u, v, p=p, x=x, y=y, z=z: p + x * (u - 0.5) * 0.62 + y * (v - 0.5) * 0.42 * sin(PI * clamp(u, 0.02, 0.98)) ** 0.7 * 1.5 + z * (0.035 + 0.07 * (u - 0.5) ** 2 + 0.05 * abs(v - 0.5)), 12, 7, felt(h), thick=0.03); tube([p + x * -0.38 + z * 0.03, p + x * 0.27 + z * 0.075], [0.022, 0.012], felt('#8a4a24'), n=6, s=2)
        for a, q, r_ in ((1.3, 0.5, 0.07), (3.3, 0.85, 0.09), (3.6, 0.35, 0.06), (0.1, 1.0, 0.08)): ball(on_(a, q, 0.0), (r_, r_, r_), clay('#a89aa8', rough=0.8, sss=0), n=12, m=9)


def splat(k):
    """What a snowball leaves on a wall. The origin is its middle; it lies flat on the wall and faces us."""
    r = random.Random((3, 14, 27)[k]); n = (13, 15, 12)[k]; m = snow(k=1.4); fl = lambda a, q, y=0.0: v3(cos(a) * q, y, sin(a) * q); S_ = [ball((0, -0.04, 0), (0.98, 0.26, 0.94), m, n=36, m=20, warp=lambda V: swell(V, 3 + k, 0.10, 2.0))]; drops = []
    for i in range(n):
        a = (i + r.uniform(-0.24, 0.24)) / n * TAU + 0.3 * k; long = i % 2 == k % 2; L = (r.uniform(1.44, 1.74) if long else r.uniform(1.12, 1.30)) * (1.05 if sin(a) < -0.3 else 0.96); w = r.uniform(0.15, 0.20); d, e = fl(a, 1), v3(-sin(a), 0, cos(a)) * r.uniform(-0.08, 0.08)
        S_.append(tube([d * 0.45 + v3(0, -0.05, 0), d * 0.86 + v3(0, -0.06, 0), d * (0.86 + (L - 0.86) * 0.55) + e * 0.6 + v3(0, -0.045, 0), d * L + e + v3(0, -0.03, 0)], [0.48, 0.34, w * 0.98, w * 0.50], m, n=14, s=5, flat=(1, 0.60), side=(-d[2], 0, d[0]), caps=(0.5, 1.0)))
        if long and r.random() < 0.75: drops.append((a + r.uniform(-0.05, 0.05), L + r.uniform(0.24, 0.32), r.uniform(0.075, 0.12)))
    for i in range(7): a = i / 7 * TAU + r.uniform(-0.3, 0.3); q = r.uniform(0.30, 0.62); S_.append(ball(fl(a, q, -0.19), (r.uniform(0.20, 0.34), 0.15, r.uniform(0.18, 0.30)), m, n=16, m=10))
    S_.append(ball((0.03, -0.26, 0.05), (0.40, 0.17, 0.36), m, n=20, m=12, warp=lambda V: swell(V, 8 + k, 0.12, 2.4))); fuse(S_, m, voxel=0.05, smooth=4)
    for a, q, w in drops:
        q = min(q, 1.74); d = fl(a, 1); tube([d * (q - w * 1.1) + v3(0, -0.02, 0), d * q + v3(0, -0.03, 0)], [w * 0.35, w * 0.95], m, n=12, s=3, flat=(1, 0.65), side=(-d[2], 0, d[0]), caps=(0.6, 1.0))


def lump(k):
    """Snow that has let go of the roof: broken slabs, soft above. The origin is the middle."""
    slab_ = lambda x, z, w, h, t, q: ball((x, 0, z), (w, h * 0.95, h), snow(), n=44, m=28, rot=(0, t, 0), warp=lambda V: chop(np.sign(V) * np.abs(V) ** 0.74, q, 6, (0.72, 0.98), 0.06))
    L = [[[(-0.10, 0.0, 0.52, 0.36, 0.15, 3), (0.34, -0.10, 0.30, 0.27, -0.3, 9)]], [[(-0.42, 0.02, 0.70, 0.42, 0.10, 4), (0.44, -0.04, 0.62, 0.36, -0.16, 17), (0.05, 0.22, 0.45, 0.26, 0.0, 21)]],
         [[(-1.02, 0.06, 0.76, 0.44, 0.10, 6), (-1.10, 0.30, 0.50, 0.26, 0.2, 14)], [(0.22, 0.02, 0.52, 0.56, -0.10, 12), (0.12, 0.34, 0.40, 0.28, 0.1, 27)], [(1.24, -0.04, 0.56, 0.38, -0.32, 25), (1.10, 0.14, 0.36, 0.26, -0.2, 33)]]][k]
    for G in L: fuse([slab_(*q) for q in G], snow(k=1.3), voxel=0.040, smooth=2)
    for x, z, s in (((0.70, 0.42, 0.10), (-0.72, -0.40, 0.09)), ((-1.22, 0.50, 0.11), (1.28, 0.34, 0.13), (0.62, -0.62, 0.10), (-0.5, -0.66, 0.08)), ((-0.30, 0.88, 0.13), (-0.42, -0.70, 0.14), (0.78, 0.72, 0.12), (1.86, 0.42, 0.11), (0.82, -0.66, 0.10), (-1.88, -0.46, 0.10)))[k]: chunk((x, -0.1, z), s, int(abs(x) * 100))


SPRITES = {
    'post': dict(box=(-18, -146, 18, 6), ppu=5, make=post), 'post-lit': dict(box=(-18, -146, 18, 6), ppu=5, glow=[(0, -121, 26, '#ffc866')], make=lambda: post(True)),
    'bench': dict(box=(-54, -60, 57, 8), make=bench),
    'bike': dict(box=(-45, -56, 42, 4), make=bike), 'bike-wheel': dict(box=(-15, -15, 15, 15), make=bikewheel),
    'tree': dict(box=(-49, -156, 49, 8), ppu=5, make=tree),
    **{f'deco-{k}': dict(box=(-8, -2, 8, 18), make=(lambda k=k: bauble(k))) for k in ('red', 'gold', 'blue', 'pink')},
    'deco-heart': dict(box=(-8, -2, 8, 18), make=gingerheart), 'deco-star': dict(box=(-8, -2, 8, 18), make=strawstar), 'deco-candle': dict(box=(-8, -24, 8, 6), glow=[(0, -16, 9, '#ffd070')], make=clipcandle),
    'deco-bird': dict(box=(-9, -2, 9, 16), make=glassbird), 'deco-cane': dict(box=(-8, -2, 8, 19), make=cane), 'deco-bell': dict(box=(-8, -2, 8, 18), make=jinglebell),
    'tree-star': dict(box=(-15, -28, 15, 3), glow=[(0, -12.5, 20, '#ffcf5a')], make=treestar),
    'sled': dict(box=(-32, -20, 32, 7), make=sled),
    **{f'mound-{i}': dict(box=(-26, -17, 26, 9), make=(lambda q=q: mound(*q) and None)) for i, q in enumerate(((36, 10.5, 1), (42, 12.5, 2, 0.60, 0.25), (46, 12, 3, 0.60, -0.3)))},
    **{f'mound-burst-{k}': dict(box=(-40, -42, 40, 10), make=(lambda k=k: burst(k))) for k in range(2)},
    'ball': dict(box=(-6, -6, 6, 6), make=snowball), 'ball-big': dict(box=(-25, -47, 25, 3), make=bigball),
    **{f'splat-{k}': dict(box=(-19, -19, 19, 19), make=(lambda k=k: splat(k))) for k in range(3)},
    **{f'lump-{k}': dict(box=b, make=(lambda k=k: lump(k))) for k, b in enumerate(((-10, -8, 10, 8), (-16, -10, 16, 10), (-23, -13, 23, 13)))},
    'mailbox': dict(box=(-17, -68, 17, 6), make=mailbox), 'mailbox-open': dict(box=(-17, -68, 17, 6), make=lambda: mailbox(True)),
}
