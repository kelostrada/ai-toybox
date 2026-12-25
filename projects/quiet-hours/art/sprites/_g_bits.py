"""Bits for package G (carol, santa, bakery). Not a sprite file.

Wool in bulk, fleece edges, boots, mittens, small faces, and a walk in four quarters.
"""
import contextlib
from outdoor import *


# ---------- wool that stays bright at night: its shadows are a deeper shade of itself ----------

@cached
def jersey(hexs, hex2=None, n1=36, n2=8.0, stripe=None, duty=0.5, dark=0.34):
    """The kit's knitting, only the gaps between the stitches do not go black."""
    n = Nodes('jersey'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]
    a = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', n.m1('MULTIPLY', x, n1)), 0.5)); skew = n.m1('ADD', n.m1('MULTIPLY', y, n2), n.m1('MULTIPLY', a, -1.3)); fy = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5))
    leg_ = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True); row = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', fy, 1.7), clampd=True); h = n.m1('POWER', n.m1('MULTIPLY', leg_, row), 0.55); c = lin(hexs)
    if stripe: c = n.blend(n.m1('LESS_THAN', n.m1('FRACT', n.m1('DIVIDE', n.m1('DIVIDE', n.m1('FLOOR', skew), n2), stripe)), duty), c, hex2)
    else: c = n.blend(0.0, c, c)
    g = n.noise(n.loc(), 34, 4, 0.75); c = n.blend(0.25, c, n.ramp(g, [(0.2, '#8a8490'), (0.7, '#ffffff')]), 'MULTIPLY'); deep = n.blend(0.75, n.blend(1.0, c, c, 'MULTIPLY'), (0.55, 0.42, 0.50, 1), 'MULTIPLY')
    n.set(color=n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, h), dark), c, deep), rough=0.95, sheen=0.35, sheenr=0.5, spec=0.1, normal=n.bump(g, 0.02, 0.4, n.bump(h, 0.040, 0.8))); return n.m


@cached
def wool(hexs, twist=5.0, dark=0.45):
    """The kit's yarn, the same way."""
    n = Nodes('wool'); sp = n.add('SeparateXYZ', {0: n.uv()}); s = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', n.m1('ADD', n.m1('MULTIPLY', sp.outputs[0], 2.0), n.m1('MULTIPLY', sp.outputs[1], twist)), PI)))
    g = n.noise(n.loc(), 20, 4, 0.7); c = n.blend(0.18, lin(hexs), n.ramp(g, [(0.25, '#9a9098'), (0.7, '#ffffff')]), 'MULTIPLY'); deep = n.blend(0.6, n.blend(1.0, c, c, 'MULTIPLY'), (0.60, 0.50, 0.55, 1), 'MULTIPLY')
    n.set(color=n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, s), dark), c, deep), rough=0.9, sheen=0.4, sheenr=0.45, spec=0.12, sss=0.12, sssr=(0.8, 0.7, 0.6), ssss=0.12, normal=n.bump(s, 0.022, 0.8, n.bump(g, 0.015, 0.4))); return n.m


@cached
def plush(hexs, fuzz=1.0):
    """The kit's felt for white and yellow: its hollows are warm, not grey."""
    n = Nodes('plush'); L = n.loc(); a = n.noise(L, 9, 6, 0.75); b = n.noise(L, 42, 4, 0.7)
    c = n.blend(0.40, lin(hexs), n.ramp(a, [(0.3, '#d0a898'), (0.5, '#f4eae4'), (0.72, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.95, sheen=0.5, sheenr=0.45, sheenc=lin(hexs), spec=0.12, normal=n.bump(b, 0.03, 0.7 * fuzz, n.bump(a, 0.06, 0.6 * fuzz))); return n.m


# ---------- wool in bulk: many strands, one mesh ----------

def strands(Ps, rs, mat, n=6, s=3, flat=(1, 1), side=None, col=None):
    """Many sausages at once. Ps: a list of point lists, rs: a radius (or a list of radii) for each. `col`: a colour for each, for painted materials."""
    a = np.arange(n) / n * TAU; ca, sa = np.cos(a)[:, None] * flat[0], np.sin(a)[:, None] * flat[1]; V, F, U, K, k = [], [], [], [], 0
    for i, (P, r) in enumerate(zip(Ps, rs)):
        P = np.asarray(P, float); r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(len(P), float(r))
        Q = np.c_[P, r]; Q = spline(Q, s) if s > 1 else Q
        C, R = Q[:, :3], np.maximum(Q[:, 3], 1e-4); T, A, B = frames(C, side if side is None or not hasattr(side[0], '__len__') else side[i])
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; o = lambda j: ca * A[j] + sa * B[j]; f = (flat[0] + flat[1]) / 2
        G = [C[0] - T[0] * R[0] * f * sin(rad(q)) + R[0] * cos(rad(q)) * o(0) for q in (76, 36)] + [C[j] + R[j] * o(j) for j in range(len(C))] + [C[-1] + T[-1] * R[-1] * f * sin(rad(q)) + R[-1] * cos(rad(q)) * o(-1) for q in (36, 76)]
        vs = [L[0] - R[0], L[0] - R[0] * 0.5, *L, L[-1] + R[-1] * 0.5, L[-1] + R[-1]]; m = len(G)
        ff, uu = grid(m, n, True, vs); F += [tuple(q) for q in ff + k]; U.append(uu.reshape(-1, 2)); F.append(tuple(range(k, k + n))[::-1]); F.append(tuple(range(k + (m - 1) * n, k + m * n))); U.append(np.zeros((2 * n, 2)))
        V.append(np.concatenate(G)); k += m * n
        if col is not None: K.append(np.tile(np.array(lin(col[i])), (m * n, 1)))
    return mk(np.concatenate(V), F, mat, uv=np.concatenate(U), col=np.concatenate(K) if K else None)


def loops(places, R, r, mat, seed=0, turns=1.3, n=5):
    """A small curl of wool at each place."""
    rnd = random.Random(seed); t = np.linspace(0, TAU * turns, 10); Ps = []
    for p in places:
        M = np.array(Euler((rnd.uniform(-1.1, 1.1), rnd.uniform(-1.1, 1.1), rnd.uniform(0, 6.2))).to_matrix()); q = R * rnd.uniform(0.75, 1.2)
        Ps.append(np.stack([np.cos(t) * q, np.sin(t) * q, (t / TAU - turns / 2) * r * 1.7], 1) @ M.T + np.asarray(p, float))
    return strands(Ps, [r] * len(Ps), mat, n=n, s=1)


def fleece(C, r, hexs, closed=False, dens=46, R=0.072, th=0.040, seed=1, flat=(1, 1), side=None, s=8):
    """A roll of curly wool along the line C: the edge of a sheepskin, the trimming of a coat."""
    Q = spline(C, s, closed); base = felt(hexs); m = wool(hexs)
    if closed: ring(C, r * 0.86, base, n=10, s=s, flat=flat, side=side)
    else: tube(C, r * 0.86, base, n=10, s=s, flat=flat, side=side)
    T, A, B = frames(Q, side, closed); q = np.r_[Q, Q[:1]] if closed else Q; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    N = max(6, int(L[-1] * TAU * r * dens)); P = []
    for i in range(N):
        x = (i + 0.5) / N * L[-1]; j = min(int(np.searchsorted(L, x)) - 1, len(q) - 2); f = (x - L[j]) / max(1e-9, L[j + 1] - L[j]); a = i * 2.399963; k = j % len(Q)
        P.append(lerp(q[j], q[j + 1], f) + r * (cos(a) * flat[0] * A[k] + sin(a) * flat[1] * B[k]))
    return loops(P, R, th, m, seed)


def tuft(c, r, mat, n=150, seed=6):
    """A pompom in one mesh."""
    rnd = random.Random(seed); c = np.asarray(c, float); ball(c, r * 0.62, mat, n=14, m=10); P = []
    for i in range(n): z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; s = sqrt(1 - z * z); d = v3(s * cos(a), s * sin(a), z); P.append([c + d * r * 0.3, c + d * r * rnd.uniform(0.88, 1.08)])
    return strands(P, [[r * 0.11, r * 0.085]] * n, mat, n=6, s=2)


def round_(c, r, n=16, a0=0.0, ry=None, tilt=0.0):
    """Points of a level circle (or oval), for rings and fleece."""
    return [v3(c[0] + sin(a) * r, c[1] - cos(a) * (ry or r), c[2] + tilt * sin(a)) for a in np.linspace(0, TAU, n, endpoint=False) + a0]


def bell(c, r, hexs='#ffcc4a', rot=(0, 0, 0)):
    """A round sleigh bell with its slit."""
    g = gilt(hexs)
    with at(c, rot, r):
        ball((0, 0, 0), (1, 1, 0.96), g, n=20, m=14); hoop(1.0, 0.09, g, m=24, n=6)
        with at((0, 0, 1.12)): hoop(0.22, 0.09, g, m=12, axis='y', n=6)
        for s in (-1, 1): ball((0.30 * s, -0.86, -0.34), (0.13, 0.10, 0.13), clay('#5a3418', sss=0), n=10, m=8)
        tube([(-0.30, -0.90, -0.34), (0.30, -0.90, -0.34)], 0.055, clay('#5a3418', sss=0), n=6, s=2)


def bow(c, r, mat, rot=(0, 0, 0), tails=1.0, knot=0.24):
    """A ribbon bow facing -Y."""
    with at(c, rot, r):
        for s in (-1, 1):
            tube([(0.05 * s, 0, 0), (0.55 * s, -0.10, 0.34), (0.98 * s, -0.04, 0.22), (0.92 * s, 0.02, -0.18), (0.45 * s, 0.0, -0.20), (0.05 * s, 0, 0)], [0.10, 0.22, 0.26, 0.24, 0.18, 0.10], mat, n=10, s=4, flat=(0.35, 1.0), side=(0, 0, 1))
            if tails: tube([(0.04 * s, 0.02, -0.05), (0.30 * s, -0.04, -0.55 * tails), (0.42 * s, 0.0, -1.05 * tails)], [0.10, 0.17, 0.20], mat, n=8, s=4, flat=(1.0, 0.28), side=(1, 0, 0))
        ball((0, -0.08, 0), (knot, knot * 0.8, knot), mat, n=12, m=9)


def flower(c, out, r, petal, heart='#ffd45a', n=5, up=(0, 0, 1), fat=0.55, thick=0.30, turn=0.0, mat=None):
    """Petals round a button, of felt or of `mat`. `out` is the way it faces."""
    with at(m=basis(c, out, up)), at(k=r):
        mat = mat or felt; pm = mat(petal)
        for i in range(n):
            a = i / n * TAU + turn; ball((cos(a) * 0.58, sin(a) * 0.58, 0.06), (0.44, fat * 0.62, thick * 0.5), pm, rot=(0, -0.25, a), n=12, m=8)
        ball((0, 0, 0.14), (0.30, 0.30, 0.20), mat(heart), n=12, m=8)


def heart(c, out, r, mat, up=(0, 0, 1), thick=0.22):
    """A stuffed heart."""
    t = np.linspace(0, TAU, 26, endpoint=False); X = np.sin(t) ** 3; Y = (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16
    with at(m=basis(c, out, up)), at(k=r):
        R = [np.stack([X * k, Y * k + 0.10 * (1 - k), np.full(len(t), z)], 1) for k, z in ((0.90, 0.0), (1.0, thick * 0.4), (0.92, thick * 0.8), (0.60, thick * 1.1), (0.05, thick * 1.2))]
        return loft(R, mat, cap=(True, True))


# ---------- boots, mittens, arms ----------

def homeward():
    """Call on the outer bench; the answer turns points of any inner bench into points of the outer one."""
    inv = at.stack[-1].inverted(); return lambda p: np.array(inv @ Vector([float(q) for q in here(p)]))


def boot(o, toe, mat, s=1.0, up=(0, 0, 1), h=0.95, r=0.37, sole=None, top=None, fat=1.0, shaft=True, heel=None):
    """A chunky boot. The ankle is at o, 0.23 * s above the ground."""
    with at(m=basis(o, up, toe)), at(k=s):
        def wide(q):        # how much wider than an egg a foot is, q from heel (-1) to toe (1)
            f = np.clip((q + 1) / 2, 0, 1); y = np.clip(np.abs(q), 0, 0.97); return (0.80 + 0.30 * np.sin(np.clip(f * 1.12, 0, 1) * PI) ** 0.8) * np.where(q > 0, (1 - y ** 3.4) ** (1 / 3.4), (1 - y ** 2.4) ** (1 / 2.4)) / np.sqrt(1 - y * y) * (1 - 0.10 * np.exp(-((q + 0.28) / 0.26) ** 2))
        def w(V):
            V = V.copy(); f = np.clip((V[:, 1] + 1) / 2, 0, 1); V[:, 0] *= wide(V[:, 1]); t = V[:, 2] > 0; V[t, 2] *= 1.28 - 0.48 * f[t]; V[:, 2] = np.maximum(V[:, 2], -0.55); return V
        ball((0, 0.36, 0.04), (0.42 * fat, 0.84, 0.44), mat, n=28, m=18, warp=w)
        if sole is not None:
            a = np.linspace(0, TAU, 44, endpoint=False); X, Y = np.cos(a) * wide(np.sin(a)) * 0.462 * fat, np.sin(a) * 0.89
            loft([np.stack([X * q, 0.36 + Y * q, np.full(44, z)], 1) for q, z in ((0.02, -0.230), (0.60, -0.230), (0.88, -0.230), (0.955, -0.220), (0.99, -0.190), (1.0, -0.158), (0.985, -0.125), (0.94, -0.102), (0.86, -0.095), (0.02, -0.095))], sole)
        if heel is not None:
            with at((0, -0.15, -0.23), (0, 0, 0), (fat, 0.86, 1)): lathe([(0.0, -0.07), (0.26, -0.07), (0.30, -0.045), (0.31, 0.03), (0.0, 0.03)], heel, n=30, s=2)
        if shaft: tube([(0, 0.02, 0.17), (0, -0.01, h * 0.55), (0, -0.03, h)], [r * 0.98, r, r * 1.10], mat, n=20, s=4, caps=(1, 0.12))
        if top is not None: fleece(round_((0, -0.03, h), r * 1.10, 12), 0.13, top, closed=True, side=(0, 0, 1))


def mitten(o, d, palm, s, mat, side=1, cuff=None, curl=0.3, thumb=0.4):
    """Wrist at o, fingers along d, palm facing `palm`; side says where the thumb is."""
    with at(m=basis(o, d, -np.asarray(palm, float))), at(k=s):
        tube([(0, 0, 0.02), (0, 0, 0.42), (0, -0.16 * curl, 0.86), (0, -0.62 * curl, 1.16 - 0.10 * curl)], [0.33, 0.46, 0.47, 0.30], mat, n=20, s=5, flat=(1.0, 0.64), side=(1, 0, 0))
        tube([(0.24 * side, -0.05, 0.20), (0.56 * side, -0.14, 0.46), (0.62 * side - 0.14 * thumb * side, -0.18 - 0.36 * thumb, 0.82)], [0.17, 0.19, 0.15], mat, n=12, s=4)
        if cuff is not None: lathe([(0.26, -0.20), (0.38, -0.18), (0.42, -0.04), (0.38, 0.12), (0.26, 0.14)], cuff, n=24, s=3)


def grip(o, axis, frm, s, mat, side=1, cuff=None):
    """A mitten closed round a stick that runs along `axis` through o; the wrist comes from `frm`."""
    ax = unit(axis); d = np.asarray(o, float) - np.asarray(frm, float); d = unit(d - ax * np.dot(d, ax)); n = np.cross(ax, d)
    P = lambda u, v, w: np.asarray(o, float) + (d * u + n * v + ax * w) * s
    ball(P(-0.06, 0, 0), (0.46 * s, 0.46 * s, 0.50 * s), mat, n=20, m=14)
    tube([P(-0.42, 0, -0.02), P(-0.80, 0, -0.04)], [0.36 * s, 0.33 * s], mat, n=16, s=3)
    for v in (-1, 1): tube([P(0.05, 0.36 * v, 0.10), P(0.34, 0.26 * v, 0.12), P(0.44, 0.02 * v, 0.12)], [0.20 * s, 0.20 * s, 0.17 * s], mat, n=10, s=3)
    tube([P(-0.20, 0.34 * side, 0.30), P(0.16, 0.34 * side, 0.52), P(0.36, 0.10 * side, 0.52)], [0.16 * s, 0.17 * s, 0.14 * s], mat, n=10, s=4)
    if cuff is not None:
        with at(m=basis(P(-0.86, 0, -0.04), d)), at(k=s): lathe([(0.26, -0.18), (0.40, -0.16), (0.44, 0.0), (0.40, 0.16), (0.26, 0.18)], cuff, n=24, s=3)


def sleeve(a, b, hint, mat, l=(1.0, 0.95), r=(0.36, 0.33, 0.28)):
    """Shoulder a to wrist b. Returns elbow and wrist."""
    return arm(a, b, hint, mat, '#ffffff', l=l, r=r, hands=False)


# ---------- a walk in four quarters: contact, passing, contact, passing ----------

SOLE = [(x * s, y) for s in (-1, 1) for x, y in ((0, -0.49), (0.28, -0.36), (0.43, 0.40), (0.40, 0.88), (0.28, 1.12), (0, 1.21))]      # its outline, from the ankle
STEP = ((1.0, 0.34, 0.0), (0.0, 0.0, 0.0), (-1.0, -0.66, 0.0), (0.18, -0.40, 1.0))      # how far ahead, pitch of the sole, how high


def stepping(i, reach, lift, k, turn=0.30):
    """Where the ankle is in quarter i, walking along +X: ahead, height, and which way toe and shin point."""
    a, th, h = STEP[i % 4]; z = -min(y * sin(th) + q * cos(th) for y, q in ((-0.46, -0.225), (1.24, -0.225))) * k
    return a * reach, z + h * lift, v3(cos(th) * cos(turn), -cos(th) * sin(turn), sin(th)), v3(-sin(th) * cos(turn), sin(th) * sin(turn), cos(th))


def shin(a, e, b, up, r, k, mat, h=0.80):
    """A trouser leg from hip a over knee e, tucked into a boot of height h that stands on ankle b."""
    m = b + unit(unit(up) * 0.35 + unit(e - b) * 0.65) * h * k * 0.80
    tube([a, lerp(a, e, 0.55), e, lerp(e, m, 0.5), m], [r[0], r[0] * 0.98, r[1], lerp(r[1], r[2], 0.6), r[2]], mat, n=20, s=5)


def walklegs(i, hipz, mat, bootf, reach=0.80, lift=0.42, gap=0.34, l=(1.0, 1.0), r=(0.46, 0.40, 0.30), k=0.85, x=0.0, y=0.0, turn=0.30, hipx=0.0, h=0.80, tuck=None):
    """Two legs, the far one first. bootf(ankle, toe, up). The near leg leads in quarter 0. stride = 40 * reach. `tuck` (1.05): the lifted knee hardly bends, so that it stays inside a skirt."""
    for s, j in ((-1, i + 2), (1, i)):
        q, z, toe, up = stepping(j, reach, lift, k, turn); a = v3(x + hipx, y - gap * s, hipz); b = v3(x + q, y - gap * s, z)
        for _ in range(4):      # the foot tilts a little with the shin: let its lowest edge find the ground again
            l0, l1 = (np.linalg.norm(a - b) / 2 * tuck,) * 2 if tuck and j % 4 == 3 else l; e, c = bend(a, b, l0, l1, (1, -0.15, 0.1)); u = unit(up + unit(e - c) * 0.8); M = np.array(basis(c, u, toe)); low = min((M[2, :3] @ v3(x_, y_, -0.228)) * k + M[2, 3] for x_, y_ in SOLE); b = c + v3(0, 0, STEP[j % 4][2] * lift - low)
        shin(a, e, c, u, r, k, mat, h); bootf(c, toe, u)


# ---------- faces ----------

def kid(c, r, hexs, rot=(0, 0, 0), **k):
    """A child's head: big eyes set low, a button of a nose."""
    d = dict(eyes='open', size=0.235, gap=0.36, ez=0.03, lid=40, nose=(0.135, 0.15, 0.125), nz=-0.17, mz=-0.48, mw=0.26, blush=0.80, sk=Skull(jaw=0.10, cheek=0.10, long=0.97)); d.update(k)
    return head(c, r, hexs, rot=rot, **d)


def freckles(q, hexs='#dc8f62'):
    m = clay(hexs, sss=0.1)
    for s in (-1, 1):
        for x, z in ((0.40, -0.31), (0.52, -0.26), (0.65, -0.30), (0.47, -0.42), (0.60, -0.42), (0.74, -0.22)): ball(q.on((x + 0.012 * s) * s, z - 0.012 * s, 0.002), (0.026, 0.012, 0.024), m, n=10, m=6)


@contextlib.contextmanager
def marks(*spots, seed=1):
    """Whatever is rubbed into the skin of the heads made meanwhile (soot, flour). A spot: x, z, half its length, half its width, turn, colour, how thick, all in the head's own measure."""
    g = head.__globals__; old = g['skin']; rnd = random.Random(seed); ph = [rnd.uniform(0, 6) for _ in range(6)]
    def skin_(sk, hexs, **k):
        f = old(sk, hexs, **k)
        def h(V):
            c = f(V); x, y, z = V[:, 0], V[:, 1], V[:, 2]
            for i, (sx, sz, l, w, t, col, much) in enumerate(spots):
                a, b = x - sx, z - sz; u, v = (a * cos(t) + b * sin(t)) / l, (b * cos(t) - a * sin(t)) / w; r = np.hypot(u, v) * (1 + 0.20 * np.sin(3 * np.arctan2(v, u) + ph[i % 6]))
                q = np.clip((1.35 - r) / 0.85, 0, 1); q = (much * q * q * (3 - 2 * q) * (y < 0.1))[:, None]; c = c * (1 - q) + np.array(lin(col)) * q
            return c
        return h
    g['skin'] = skin_
    try: yield
    finally: g['skin'] = old


def braid(P, r, mat, turns=5, tie=None, end=0.16):
    """A plait hanging along P, with a bow or a rubber band at the end."""
    Q = spline(P, 10); T, A, B = frames(Q, (1, 0, 0)); n = len(Q); t = np.linspace(0, turns * PI, n); Ps = []
    for j in range(3):
        p = t + j * TAU / 3; Ps.append(Q + A * (np.sin(p) * r * 0.62)[:, None] + B * (np.sin(2 * p) * r * 0.34)[:, None])
    strands(Ps, [[r * 0.62, r * 0.62, r * 0.42]] * 3, mat, n=8, s=1)
    e, d = Q[-1], unit(Q[-1] - Q[-3]); rnd = random.Random(4)
    strands([[e, e + d * end + v3(rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0) * r * 0.5, e + d * end * 2 + v3(rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0) * r * 0.9] for _ in range(9)], [[r * 0.26, r * 0.26, r * 0.10]] * 9, mat, n=5, s=2)
    if tie is not None: ball(e, (r * 0.72, r * 0.72, r * 0.42), tie, n=14, m=8)


# ---------- caps that flop ----------

def floppy(rings, mat, n=44, s=6):
    """A soft cap from rings (x, y, z, radius, how far it leans to the left in degrees). Lean and place are set by hand, so that the fold does not go through itself."""
    Q = spline(np.asarray(rings, float), s); a = np.arange(n) / n * TAU; R = []
    for x, y, z, r, t in Q: t = rad(t); R.append(v3(x, y, z) + np.outer(np.cos(a) * r, (cos(t), 0, sin(t))) + np.outer(np.sin(a) * r, (0, 1, 0)))
    x, y, z, r, t = Q[-1]; t = rad(t); d = v3(-sin(t), 0, cos(t))
    for q in (30, 60, 82): R.append(v3(x, y, z) + d * r * sin(rad(q)) + np.outer(np.cos(a) * r * cos(rad(q)), (cos(t), 0, sin(t))) + np.outer(np.sin(a) * r * cos(rad(q)), (0, 1, 0)))
    C = np.array([q.mean(0) for q in R]); return loft(R, mat, cap=(False, True), vs=np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])


# ---------- bears ----------

def bear(c, k=0.42, rot=(0, 0, 0)):
    f, p = felt('#c98a52'), felt('#f2cfa0'); ink = gloss('#2a1a1c', rough=0.1)
    with at(c, rot, k):
        ball((0, 0, 0), (1, 0.9, 0.92), f, n=24, m=16); ball((0, -0.72, -0.24), (0.42, 0.36, 0.33), p, n=16, m=12); ball((0, -1.05, -0.12), (0.15, 0.10, 0.11), ink, n=12, m=8)
        for s in (-1, 1): ball((0.74 * s, 0.05, 0.70), (0.36, 0.24, 0.36), f, n=16, m=12); ball((0.74 * s, -0.14, 0.70), (0.21, 0.14, 0.21), p, n=14, m=10); ball((0.34 * s, -0.80, 0.14), (0.11, 0.09, 0.13), ink, n=12, m=8); ball((0.66 * s, -1.02, -0.60), (0.34, 0.34, 0.30), f, n=14, m=10)


def teddy(c, k=1.0, rot=(0, 0, 0), wave=False, col='#cf9a63'):
    """The bear from Mr. Osgood's bed, sitting on c. Asleep, or wide awake and waving."""
    b, pale, ink = felt(col, sheen=0.8), felt('#f4dcb0'), gloss('#2a1a1a', rough=0.12)
    with at(c, rot, k):
        ball((0, 0, 0.62), (0.60, 0.52, 0.68), b, n=26, m=18); ball((0, -0.32, 0.58), (0.36, 0.26, 0.42), pale, n=20, m=12)
        for s in (-1, 1): tube([(0.34 * s, -0.20, 0.22), (0.46 * s, -0.58, 0.16), (0.48 * s, -0.78, -0.06)], [0.25, 0.23, 0.23], b, n=16, s=4); ball((0.49 * s, -0.96, -0.12), (0.16, 0.06, 0.16), pale, rot=(0.7, 0, 0), n=14, m=8)
        tube([(0.46, -0.12, 0.98), (0.66, -0.40, 0.72), (0.40, -0.62, 0.60)], [0.18, 0.18, 0.19], b, n=14, s=4)
        tube([(-0.46, -0.10, 0.98), (-0.92, -0.22, 1.20), (-1.12, -0.28, 1.72)] if wave else [(-0.46, -0.12, 0.98), (-0.72, -0.34, 0.70), (-0.60, -0.52, 0.42)], [0.18, 0.18, 0.20], b, n=14, s=4)
        with at((0, -0.05, 1.55), (0.04, 0.10 if wave else -0.16, 0)):
            ball((0, 0, 0), (0.62, 0.55, 0.55), b, n=28, m=18); ball((0, -0.44, -0.13), (0.28, 0.20, 0.21), pale, n=18, m=12); ball((0, -0.63, -0.04), (0.10, 0.06, 0.075), ink, n=12, m=8)
            for s in (-1, 1):
                ball((0.44 * s, 0.03, 0.46), (0.23, 0.14, 0.23), b, n=16, m=10); ball((0.44 * s, -0.09, 0.46), (0.13, 0.07, 0.13), pale, n=12, m=8)
                if wave: ball((0.24 * s, -0.50, 0.10), (0.078, 0.06, 0.09), ink, n=12, m=8)
                else: tube([(0.24 * s - 0.09, -0.52, 0.10), (0.24 * s, -0.545, 0.05), (0.24 * s + 0.09, -0.52, 0.10)], 0.028, ink, n=6)
            tube([(-0.10, -0.60, -0.18), (0, -0.635, -0.23 if wave else -0.20), (0.10, -0.60, -0.18)], 0.022, ink, n=6)


def gilt(hexs='#ffcf4a', rough=0.26):
    """Gold for things out in the night: mostly its own colour, only a little of the dark sky in it."""
    return foil(hexs, rough=rough, metalness=0.30, crinkle=0.35)


# ---------- paper ----------

@cached
def lantern(k=1.6, r=1.7, warm='#fff0c0'):
    """Coloured tissue with a lamp behind it, at the bench's origin. Takes its colour from the mesh."""
    n = Nodes('lantern'); L = n.loc(); c = n.add('Attribute', attribute_name='Col').outputs['Color']
    d = n.add('VectorMath', operation='LENGTH'); n.put(d.inputs[0], L); q = n.m1('SUBTRACT', 1.0, n.m1('DIVIDE', d.outputs['Value'], r), clampd=True)
    a = n.noise(L, 26, 5, 0.7); col = n.blend(0.22, c, n.ramp(a, [(0.3, '#b0a0a0'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=col, rough=0.62, spec=0.2, glowc=n.blend(n.m1('MULTIPLY', n.m1('POWER', q, 3.0), 0.8), c, warm), glow=n.m1('MULTIPLY', n.m1('POWER', q, 1.8), k), normal=n.bump(a, 0.02, 0.4)); return n.m


@cached
def foil(hexs='#ffd257', rough=0.36, metalness=0.30, crinkle=1.0):
    """Sweet-wrapper gold: half metal, a bit crumpled."""
    n = Nodes('foil'); a = n.noise(n.loc(), 5.5, 3, 0.5); b = n.noise(n.loc(), 17, 3, 0.6)
    n.set(color=n.blend(0.18, lin(hexs), n.ramp(a, [(0.35, '#c08a50'), (0.6, '#ffffff')]), 'MULTIPLY'), metal=metalness, rough=rough, spec=0.5, coat=0.3, coatr=0.2, normal=n.bump(a, 0.10 * crinkle, 0.5, n.bump(b, 0.02, 0.4 * crinkle))); return n.m
