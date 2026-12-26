"""The neighbours in their winter coats: out of the front door, along the street, and home again. Not a sprite file: walk1, walk2 and walk3 pick from it.

One figure with many coats. `Who` is an ordinary person in eight poses (walk-0..3, hi, cross-0, cross-1, slip); every neighbour changes a few numbers,
brings the face from their own window and one thing that is really theirs. Heights are the wearer's own, the whole figure is K times as big.
On the body's bench the front is -Y and angle 0; near is the side towards us when they walk to the right (local -X), far the other one.
"""
import sys
from types import SimpleNamespace as NS
from _g_bits import *
sys.path.append(os.path.join(HERE, 'rooms'))

POSES = ('walk-0', 'walk-1', 'walk-2', 'walk-3', 'hi', 'cross-0', 'cross-1', 'slip')


def seen(p):
    """Like pic, for a point of the world."""
    return (round(float(p[0]) * 10, 2), round(-(float(p[2]) * CT + float(p[1]) * ST) * 10, 2))


# ---------- cloth ----------

@cached
def loden(hexs, fleck=None, much=0.6, scale=1.0, bump=1.0):
    """Coat cloth: thick and soft, and darker only in its own colour."""
    n = Nodes('loden'); L = n.loc(); a = n.noise(L, 6.5 * scale, 5, 0.7); b = n.noise(L, 38 * scale, 4, 0.72); c0 = lin(hexs); dk = tuple(x * y for x, y in zip(c0, (0.60, 0.50, 0.55))) + (1.0,)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 0.72, a, clampd=True), 1.15, clampd=True), c0, dk)
    if fleck: c = n.blend(n.m1('MULTIPLY', n.m1('GREATER_THAN', n.noise(L, 15 * scale, 1, 0.4), 0.655), much), c, fleck)
    n.set(color=c, rough=0.95, sheen=0.45, sheenr=0.45, sheenc=c0, spec=0.12, normal=n.bump(b, 0.03, 0.75 * bump, n.bump(a, 0.06, 0.55 * bump))); return n.m


@cached
def oilskin(hexs, rough=0.30):
    """A raincoat."""
    n = Nodes('oilskin'); a = n.noise(n.loc(), 1.7, 3, 0.5, 0.5); b = n.noise(n.loc(), 5.0, 2)
    n.set(color=n.blend(0.12, lin(hexs), n.ramp(a, [(0.3, '#d8a080'), (0.7, '#ffffff')]), 'MULTIPLY'), rough=rough, coat=0.45, coatr=0.25, spec=0.4, sss=0.05, ssss=0.2, normal=n.bump(a, 0.16, 0.55, n.bump(b, 0.03, 0.4))); return n.m


# ---------- haberdashery ----------

def button(p, out, r, mat, thread='#fff3dc'):
    """A big one, with four holes and the thread."""
    with at(m=basis(p, out)), at(k=r):
        lathe([(0, -0.10), (0.94, -0.10), (1.0, 0.12), (0.90, 0.30), (0.72, 0.30), (0.60, 0.16), (0, 0.16)], mat, n=26)
        if thread: strands([[(-0.21, -0.21, 0.17), (0.21, 0.21, 0.20)], [(-0.21, 0.21, 0.17), (0.21, -0.21, 0.20)]], [0.075, 0.075], yarn(thread), n=5, s=1)


def brass(p, out, r, hexs='#ffcf4a'):
    """A round one, for uniforms."""
    with at(m=basis(p, out)), at(k=r): lathe([(0, -0.1), (0.95, -0.1), (1.0, 0.15), (0.80, 0.48), (0.40, 0.62), (0, 0.66)], gloss(hexs, rough=0.18, coat=0.8), n=24, s=2)


def scarf(c, r, mat, w=0.30, turns=2, rot=(0.10, 0, 0), ry=None, seed=1):
    """Round the neck, the way one does it in a hurry."""
    rnd = random.Random(seed)
    with at(c, rot):
        for j in range(turns): z = (j - (turns - 1) / 2) * w * 1.12; k = 1.06 - 0.09 * j; ring(round_((rnd.uniform(-.03, .03), -0.03 * j, z), r * k, 14, (ry or r) * k, tilt=rnd.uniform(-0.08, 0.08)), w * 0.62, mat, n=16, s=3, side=(0, 0, 1), flat=(1.0, 0.82))


def tail(P, w, mat, fringe=None, side=(1, 0, 0), l=0.34, n=8, flat=0.32):
    """The end of a scarf, with its fringe."""
    P = [v3(*p) for p in P]; side = v3(*side); tube(P, w, mat, n=18, s=6, flat=(1, flat), side=side, caps=(1, 0.25)); e = P[-1]; Q = spline(P, 6); d = unit(Q[-1] - Q[-3]); A = unit(side - d * np.dot(side, d)); rnd = random.Random(3); F = []
    if fringe is None: return
    for i in range(n): x = (i / (n - 1) * 2 - 1) * w * 0.86; F.append([e + A * x - d * 0.04, e + A * x * 1.04 + d * l * 0.5 + v3(0, rnd.uniform(-.03, .03), 0), e + A * x * rnd.uniform(1.0, 1.14) + d * l * rnd.uniform(0.85, 1.1)])
    strands(F, [[0.055, 0.060, 0.035]] * n, wool(fringe), n=6, s=3)


def bobble(hexs, trim, pom, tip=0.12, back=0.22):
    """Everybody's hat, in the wool of the scarves. In units of the head."""
    with at((0, 0.03, 0.02), (-back, 0, 0)):
        lathe([(cos(u) * 1.09, sin(u) * (1.12 + tip)) for u in np.linspace(rad(8), PI / 2, 12)[:-1]] + [(0.02, 1.12 + tip)], jersey(hexs, n1=40, n2=9), n=48)
        with at((0, 0, 0.13)): lathe([(1.08, -0.13), (1.17, -0.12), (1.20, 0.0), (1.17, 0.13), (1.08, 0.14)], jersey(trim, n1=44, n2=9), n=60, s=3)
        pompom((0, 0, 1.32 + tip), 0.27, pom)


def cord(b, u, r, hexs):
    """So that the mitten comes home as well. From the cuff of the sleeve, whose end is b, to the mitten."""
    dn = v3(0, 0, -1) - u * float(-u[2]); f = np.linalg.norm(dn); dn = unit(dn + v3(0, -0.6, 0)) if f > 0.55 else unit((1 if b[0] > 0 else -1, -0.45, 0)); a, c = b - u * 0.24 + dn * r * 1.10, b + u * 0.34 + dn * r * 0.92
    tube([a - u * 0.10 - dn * 0.05, a + dn * 0.10 + v3(0, 0, -0.10), lerp(a, c, 0.5) + dn * 0.26 + v3(0, 0, -0.26), c + dn * 0.10 + v3(0, 0, -0.10), c + u * 0.08 - dn * 0.06], 0.052, yarn(hexs, twist=9), n=8, s=5)


def snowy(o, toe, up, k, seed=0.0, y=0.84, z=0.31):
    """What a boot brings home on its toe."""
    ph = seed * 1.7
    with at(m=basis(o, up, toe)), at(k=k): ball((0.02 * sin(ph), y, z), (0.30, 0.31, 0.13), snow(0.5), n=22, m=14, warp=lambda V: V * (1 + 0.13 * np.sin(V[:, :1] * 5 + ph) * np.cos(V[:, 1:2] * 5 + 1)))


def fist(o, d, palm, s, mat, side=1, cuff=None, point=False):
    """A mitten made into a fist, wrist at o. point: with one finger up."""
    with at(m=basis(o, d, -np.asarray(palm, float))), at(k=s):
        ball((0, 0.02, 0.52), (0.52, 0.44, 0.50), mat, n=24, m=16)
        tube([(-0.32, -0.26, 0.72), (0, -0.36, 0.78), (0.32, -0.26, 0.72)], [0.22, 0.26, 0.22], mat, n=14, s=4)
        tube([(0.44 * side, -0.06, 0.26), (0.46 * side, -0.40, 0.42), (0.05 * side, -0.60, 0.50)], [0.18, 0.18, 0.16], mat, n=12, s=4)
        if point: tube([(0.26 * side, -0.02, 0.62), (0.27 * side, -0.02, 1.10), (0.25 * side, -0.05, 1.48)], [0.21, 0.20, 0.18], mat, n=14, s=4)
        if cuff is not None: tube([(0, 0, -0.05), (0, 0, 0.30)], [0.33, 0.40], mat, n=18, s=2); lathe([(0.26, -0.20), (0.38, -0.18), (0.42, -0.04), (0.38, 0.12), (0.26, 0.14)], cuff, n=24, s=3)


def stand(hipz, mat, bootf, gap=0.40, r=(0.46, 0.40, 0.30), top=None, k=0.85, out=0.42, h=0.80, tap=None):
    """Two legs, standing. The feet stay where they are when the hips move. tap: which toe is up in the air."""
    l = ((top or hipz) - 0.23 * k) / 2 * 1.008
    for s in (-1, 1):
        t = 0.42 if tap == s else 0.0; a, b = v3(gap * s, 0, hipz), v3((gap + 0.05) * s, -0.02, (0.23 + 0.30 * t) * k); e, b = bend(a, b, l, l, (0.9 * s, -0.6, 0)); shin(a, e, b, v3(0, 0, 1), r, k, mat, h); bootf(b, v3(sin(out * s), -cos(out * s), t), v3(0, 0.0, 1) + v3(-sin(out * s), cos(out * s), 0) * t)


def emblem(c, out, r, mat, n=5, inner=0.46, up=(0, 0, 1), thick=0.22):
    """A stuffed star."""
    t = np.arange(2 * n) / (2 * n) * TAU; X, Y = np.sin(t) * np.where(np.arange(2 * n) % 2 == 0, 1, inner), np.cos(t) * np.where(np.arange(2 * n) % 2 == 0, 1, inner)
    with at(m=basis(c, out, up)), at(k=r): loft([np.stack([X * k, Y * k, np.full(2 * n, z)], 1) for k, z in ((0.96, 0.0), (1.0, thick * 0.4), (0.90, thick * 0.8), (0.05, thick * 1.1))], mat, cap=(True, True), sharp=40)


def hull(P):
    """The string round a handful of nails."""
    P = sorted(set((round(float(x), 5), round(float(y), 5)) for x, y in P)); cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); H = []
    for Q in (P, P[::-1]):
        h = []
        for q in Q:
            while len(h) > 1 and cr(h[-2], h[-1], q) <= 0: h.pop()
            h.append(q)
        H += h[:-1]
    return np.array(H)


class Shell:
    """Anything with a surface that things can be sewn to: pt(angle in degrees, height, up)."""
    def out(c, a, z): n = np.cross(c.pt(a + 2, z) - c.pt(a - 2, z), c.pt(a, z + 0.05) - c.pt(a, z - 0.05)); return unit(n)
    def line(c, pts, r, mat, up=0.05, **k): return tube([c.pt(a, z, up) for a, z in pts], r, mat, **{**dict(n=8, s=4), **k})

    def stitch(c, pts, hexs, up=0.10, r=0.022, gap=0.20):
        """A seam in thread that shows."""
        P = spline(np.array([(a, z) for a, z in pts], float), 24); Q = np.array([c.pt(a, z, up) for a, z in P]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = max(2, int(L[-1] / gap)); g = lambda x: np.array([np.interp(x, L, Q[:, i]) for i in range(3)])
        strands([[g((i + 0.2) / n * L[-1]), g((i + 0.5) / n * L[-1]) + c.out(*P[min(len(P) - 1, int((i + 0.5) / n * len(P)))]) * r * 0.7, g((i + 0.8) / n * L[-1])] for i in range(n)], [r] * n, yarn(hexs), n=5, s=2)

    def patch(c, a0, a1, z0, z1, mat, up=0.075, thick=0.07, nu=18, nv=12, bulge=0.0, edge=None, rim=None, rr=0.05, **k):
        """A piece of cloth sewn on."""
        def f(u, v):
            a, z = lerp(a0, a1, u), lerp(z0, z1, v)
            if edge: a, z = edge(u, v, a, z)
            return c.pt(a, z, up + bulge * (sin(PI * u) * sin(PI * min(1, 0.12 + 0.80 * v))) ** 0.55 if bulge else up)
        sheet(f, nu, nv, mat, thick=thick, **k); t = np.linspace(0, 1, 9)[:-1]
        if rim is not None: ring([f(u, 0) for u in t] + [f(1, u) for u in t] + [f(1 - u, 1) for u in t] + [f(0, 1 - u) for u in t], rr, rim, n=8, s=2)
        return f


class Coat(Shell):
    """Cloth round a spine. Angles in degrees, 0 is the front; heights are those of somebody standing, even when the wearer sits. Below the waist it hangs and swings.
    prof: (height, radius) from the hem up. closed: no opening at all, a skirt."""
    def __init__(c, w, q, mat, edge, prof, flat=0.93, slit=13, lap=9, folds=9, wave=0.055, thick=0.10, roll=0.085, quilt=None, seed=1.0, waist=3.5, closed=False, nu=126, nv=36, us=1.0, hem=True, grow=0.42, front=True, slitsit=40, ride=0.0):
        P = spline(np.asarray(prof, float), 5); c.w, c.q, c.Z, c.R = w, q, np.maximum.accumulate(P[:, 0]), P[:, 1]; c.hem, c.top = float(prof[0][0]), float(prof[-1][0]); c.flat, c.slit, c.lap, c.folds, c.wave, c.quilt, c.seed, c.waist, c.closed, c.grow, c.ss, c.ride = flat, slit, lap, folds, wave, quilt, seed, waist, closed, grow, slitsit, ride
        c.drape = c.over(q.legs) if q.legs else None; c.way = PI / 2 - q.turn; vs = np.linspace(0, c.top - c.hem, nv); z = lambda v: lerp(c.hem, c.top, v)
        if closed: c.f = lambda u, v: c.pt(u * 360, z(v)); sheet(c.f, nu, nv, mat, thick=thick, closed=True, us=us, vs=vs)
        else:
            def f(u, v): return c.pt(lerp(c.edge(z(v)), 360 - c.edge(z(v), -1), u), z(v), 0.085 * (1 - ease(u * 13)))
            c.f = f; sheet(f, nu, nv, mat, thick=thick, us=us, vs=vs)
            if front: tube([f(0.0, v) for v in np.linspace(0, 0.985, 18)], roll, edge, n=9, s=2); vv = np.linspace(0, 0.985, 18); tube([f(1.0, v) for v in vv], [roll * 0.9 if c.edge(z(v), -1) > -0.35 * lap else 0.02 for v in vv], edge, n=9, s=2)
        if hem and roll:
            if closed: ring([c.f(u, 0) for u in np.linspace(0, 1, 90, endpoint=False)], roll, edge, n=9, s=1, side=(0, 0, 1))
            else: tube([c.f(u, 0) for u in np.linspace(0, 1, 100)], roll, edge, n=9, s=1)

    def over(c, legs):
        """How far out it must hang to go round the legs: a table, height by angle."""
        zs = np.linspace(c.hem - 0.05, min(c.top, c.w.HIP + 0.9), 24); t = np.linspace(0, TAU, 97)[:-1]; o = np.linspace(0, TAU, 17)[:-1]; C, R = np.array([q for q, _ in legs]), np.array([r for _, r in legs]) + 0.12; T = []; D = np.stack([np.sin(t), -np.cos(t) * c.flat], 1)
        for z in zs:
            r = float(np.interp(z, c.Z, c.R)); P = [D * r]; q = R ** 2 - (z - C[:, 2]) ** 2
            for i in np.where(q > 0)[0]: P.append(C[i, :2] + np.stack([np.sin(o), np.cos(o)], 1) * math.sqrt(q[i]))
            H = hull(np.concatenate(P)); E = np.roll(H, -1, 0) - H; n = np.stack([E[:, 1], -E[:, 0]], 1); h = np.sum(n * H, 1); m = D @ n.T; T.append(np.where(m > 1e-6, h[None] / np.maximum(m, 1e-6), 1e9).min(1))
        T = np.array(T)
        for _ in range(3): U = np.pad(T, ((1, 1), (0, 0)), 'edge'); T = np.maximum(T * 0.985, (U[:-2] + 2 * U[1:-1] + U[2:]) / 4); T = np.maximum(T * 0.985, (np.roll(T, 1, 1) + 2 * T + np.roll(T, -1, 1)) / 4)
        return zs, T

    def round_legs(c, t, z):
        zs, T = c.drape; i = clamp((z - zs[0]) / (zs[-1] - zs[0]), 0, 0.9999) * (len(zs) - 1); j = (t / TAU % 1) * T.shape[1]; i0, j0 = int(i), int(j) % T.shape[1]; j1 = (j0 + 1) % T.shape[1]; u, v = i - i0, j - int(j); return (T[i0, j0] * (1 - v) + T[i0, j1] * v) * (1 - u) + (T[i0 + 1, j0] * (1 - v) + T[i0 + 1, j1] * v) * u

    def k(c, z): return clamp((c.waist - z) / max(0.1, c.waist - c.hem))

    def edge(c, z, side=1):
        """How far from the middle the front edge hangs: buttoned over at the top, a little open at the bottom. When somebody sits, the far corner (side 1) comes round to the front again and lies on the snow."""
        s, k = max(c.slit, c.ss) if c.q.sit else c.slit, c.k(z); a = lerp(-c.lap, s, ease(clamp(k * (1.6 if c.q.sit else 1.25) - 0.18))); return a - (s - 12) * ease(clamp((k - 0.42) / 0.36)) if c.q.sit and side > 0 and c.waist - c.hem > 1.2 else a

    def mid(c, z):
        """The middle of the wearer at this height."""
        q, h = c.q, c.w.HIP
        if not q.sit: return v3(0, 0, z)
        zz = q.seat + z - h if z >= h else lerp(0.09, q.seat, (z - c.hem) / max(0.1, h - c.hem)); return v3(0, q.back * max(0.0, zz - q.seat), zz)

    def pt(c, a, z, up=0.0):
        t = rad(a); k = c.k(z); q = c.q; r = float(np.interp(z, c.Z, c.R)) + up + c.wave * k * sin(t * c.folds + c.seed)
        if c.quilt: n, h = c.quilt; r += h * abs(sin(PI * (z - c.hem) * n)) ** 0.6 - h * 0.5
        m = c.mid(z)
        if q.sit: r += c.grow * k * k; zr = c.waist + 0.9; return m + v3(sin(t) * r, -cos(t) * r * c.flat, c.ride * max(0.0, cos(t)) ** 1.4 * clamp((zr - z) / (zr - c.hem)))      # a jacket rides up over the lap
        if c.drape is None: r *= 1 + q.stride * k * cos(t - c.way) ** 2
        elif z < c.drape[0][-1]: r = max(r, c.round_legs(t, z) + up + 0.6 * c.wave * k * sin(t * c.folds + c.seed))
        d = q.sway * k * k
        return m + v3(sin(t) * r + sin(c.way) * d, -cos(t) * r * c.flat - cos(c.way) * d, 0.05 * k * cos(2 * t + c.seed))

    def buttons(c, zs, r, mat, a=None, up=0.17, thread='#fff3dc'):
        for z in zs: b = (c.edge(z) + 8.5) if a is None else a; button(c.pt(b, z, up), c.out(b, z), r, mat, thread)

    def pocket(c, a, z, w, h, mat, edge, bulge=0.12, flap=True):
        d = math.degrees(w / 2 / float(np.interp(z, c.Z, c.R))); f = c.patch(a - d, a + d, z - h, z, mat, bulge=bulge, up=0.06)
        if flap: c.patch(a - d * 1.12, a + d * 1.12, z - h * 0.30, z + 0.06, edge, bulge=bulge * 0.7, up=0.13, nv=6)
        else: tube([f(u, 1.0) for u in np.linspace(0, 1, 12)], 0.07, edge, n=8, s=2)
        return f

    def lapels(c, mat, z0, z1, a=(3, 17, 40), up=0.11, thick=0.09):
        """Down the front, both sides. a: the inner edge below and above, how far they stick out."""
        for s in (-1, 1): c.patch(4 * s, 40 * s, z0, z1, mat, up=up, thick=thick, edge=lambda u, v, x, z, s=s: (s * (lerp(a[0], a[1], v) + u * lerp(3, a[2], sin(PI * min(1, v * 1.15)) ** 0.8)), z))

    def shawl(c, hexs, r=0.25, low=0.95, a=9, dens=30, R=0.085, th=0.046, lift=0.10):
        """A collar of fleece that lies on the shoulders and comes down the front."""
        t = c.w.NECK; fleece([c.pt(x, t - z, lift) for x, z in ((-a, low), (-a - 7, low * 0.64), (-34, 0.36), (-75, 0.24), (-125, 0.20), (180, 0.18), (125, 0.20), (75, 0.24), (34, 0.36), (a + 5, low * 0.67))], r, hexs, dens=dens, R=R, th=th)

    def hood(c, mat, lining, fur=None, r=1.0):
        """Not on the head: it lies on the back of the neck."""
        t = c.w.NECK; A = ((-52, 0.62, 0.10, 0.16), (-84, 0.44, 0.24, 0.30), (-126, 0.34, 0.40, 0.42), (180, 0.38, 0.52, 0.50), (126, 0.34, 0.40, 0.42), (84, 0.44, 0.24, 0.30), (52, 0.62, 0.10, 0.16))
        tube([c.pt(a, t - z, up * r) for a, z, up, _ in A], [q * r for *_, q in A], mat, n=20, s=6, flat=(1.0, 0.86)); P = [c.pt(a, t - z + q * 0.80 * r, up * r * 0.75) for a, z, up, q in A]
        if fur: fleece(P, 0.17 * r, fur, dens=32, R=0.085, th=0.046)
        else: tube(P, [q * 0.62 * r for *_, q in A], lining, n=14, s=6, flat=(0.5, 1))


# ---------- somebody ----------

class Who:
    K, HIP, NECK = 1.03, 2.62, 5.72             # how big, and where the hips and the neck are
    SH, GIRTH = (1.02, 0.03, 5.16), 1.0          # shoulder; how far the arms must reach round
    ARM, AR, M = (1.45, 1.38), (0.56, 0.50, 0.42), 0.72   # sleeve, its thickness, mitten
    REACH, LIFT, GAP, LR, BK, BH = 1.05, 0.44, 0.38, (0.52, 0.45, 0.36), 0.96, 0.95      # the walk; legs; boots
    TURN, FACE, LEAN, TUCK = 0.86, 0.50, 0.05, None
    BOB = (-0.08, 0.10, -0.08, 0.10)
    HR, HC, TOP, SKIN = 1.24, (0.18, 1.16), 1.30, '#f3c6a6'     # head: radius, place from the neck (forward, up), top of hat or hair in head units
    LOOK = {}                                    # everything about the face that does not change
    HAT = 1.0                                    # how much of the jump the thing on the head makes
    COLD, BEARDED = 0.22, False                  # the cheeks of somebody out in the snow; a mouth on top of a beard
    COATC, EDGEC, TROUC, BOOTC, SOLEC, MITC, FLEECE = '#b03a50', '#8a2a3e', '#6a568c', '#8a5636', '#ffe6bf', '#2f8f96', None

    def coatm(w): return loden(w.COATC)
    def sleevem(w): return w.coatm()
    def edgem(w): return loden(w.EDGEC)
    def trousers(w): return cloth(w.TROUC, wrinkle=1.2)
    def bootm(w): return clay(w.BOOTC, rough=0.42, sss=0.0, lumps=0.8)
    def mitm(w): return plush(w.MITC, fuzz=0.8)

    def boot(w, o, toe, up): boot(o, toe, w.bootm(), w.BK, up=up, h=w.BH, r=0.39, sole=paint(w.SOLEC), top=w.FLEECE); snowy(o, toe, up, w.BK, seed=float(o[0]))

    # --- poses ---
    def pose(w, name, shift=0):
        kind, i = (name[:-2], int(name[-1])) if name[-1].isdigit() else (name, 0); i = (i + shift) % 4 if kind == 'walk' else i
        q = NS(kind=kind, i=i, sit=kind == 'slip', bob=0.0, lean=0.0, tilt=0.0, turn=0.0, stride=0.0, sway=0.0, hop=0.0, cap=(0, 0, 0), nod=0.0, roll=0.0, face=0.0, seat=0.80, back=0.20, off=False, tap=None, up=0.0, say={}, laugh=False, legs=[])
        if kind == 'walk': q.bob = w.BOB[i]; q.lean = w.LEAN; q.tilt = (0.0, -0.045, 0.0, 0.045)[i]; q.turn = w.TURN; q.stride = (0.10, 0.09, 0.10, 0.11)[i]; q.sway = (-0.05, 0.04, -0.05, 0.04)[i]; q.face = w.FACE; q.roll = (0.0, 0.05, 0.0, -0.05)[i]; q.nod = (0.05, -0.02, 0.05, -0.02)[i]
        if kind == 'hi': q.bob = 0.04; q.turn = 0.22; q.tilt = -0.03; q.lean = -0.03; q.face = 0.10; q.roll = 0.09; q.nod = -0.06
        if kind == 'cross': q.bob = (0.07, -0.05)[i]; q.turn = (0.70, 0.74)[i]; q.lean = (-0.06, 0.12)[i]; q.face = (0.42, 0.46)[i]; q.roll = (-0.05, 0.04)[i]; q.nod = (-0.14, 0.02)[i]; q.sway = (0.06, -0.08)[i]; q.tap = (None, 1)[i]; q.up = 0.08; q.cap = (-0.10, 0, 0)
        if kind == 'slip': q.turn = 0.46; q.face = 0.20; q.roll = -0.06; q.nod = -0.10; q.hop = 1.05; q.cap = (0.0, 0.16, 0.0)
        return q

    def mood(w, q):
        if q.kind == 'walk': return dict(eyes='open', look=(0.35, 0.05), mouth='smile', brow=(-0.45, 0.10))
        if q.kind == 'hi': return dict(eyes='happy', mouth='laugh', gape=1.05, brow=(-0.45, 0.16))
        if q.kind == 'cross': return dict(eyes='open', lid=(44, 50)[q.i], look=(0.30, (0.14, 0.0)[q.i]), mouth='laugh', mw=w.LOOK.get('mw', 0.28) * (1.32, 1.18)[q.i], gape=(1.12, 1.30)[q.i], brow=((0.58, 0.64)[q.i], (0.09, 0.05)[q.i]), blush=1.2)
        return dict(eyes='wide', look=(0.05, 0.05), mouth='o', gape=0.35, brow=(-0.25, 0.24))

    # --- the body ---
    def legs(w, q):
        tr, k = w.trousers(), w.BK; h = w.HIP + q.bob; l = (w.HIP + max(w.BOB) - 0.23 * k) / 2 * 1.012
        if q.kind == 'walk': walklegs(q.i, h, tr, w.boot, reach=w.REACH, lift=w.LIFT, gap=w.GAP, l=(l, l), r=w.LR, k=k, h=w.BH, tuck=w.TUCK); ball((0, 0, h), (0.86, 0.70, 0.55), tr, n=24, m=14)
        elif q.sit:
            with at((0, 0, 0), (0, 0, q.turn)):
                f = l / 1.22; g = w.GIRTH * min(1.0, f + 0.12); ball((0, -0.05, q.seat + 0.05), (1.02 * g, 0.95 * g, q.seat), tr, n=30, m=20)
                for s in (-1, 1): a = v3(0.44 * s * g, -0.40, q.seat + 0.02); b = v3((0.86, 0.80)[s > 0] * s * (g + 1) / 2, -0.40 - 1.85 * f, q.seat + (0.70, 1.32)[s > 0] * f); e, b = bend(a, b, l, l, (0.3 * s, 0, 1)); u = unit(unit(e - b) + v3(0, 0.18, -0.02)); shin(a, e, b, u, w.LR, k, tr, w.BH); w.boot(b, unit(v3(0.22 * s, 0, 1)), u)
        else:
            with at((0, 0, 0), (0, 0, q.turn * 0.85)): stand(h, tr, w.boot, gap=w.GAP + 0.06, r=w.LR, top=w.HIP + 0.08, k=k, h=w.BH, tap=q.tap); ball((0, 0, h), (0.86, 0.70, 0.55), tr, n=24, m=14)

    def inside(w, q):
        """Where the legs are when they walk, as a row of balls: the coat has to go round them."""
        B = []; k = w.BK; h = w.HIP + q.bob; l = (w.HIP + max(w.BOB) - 0.23 * k) / 2 * 1.012
        for s, j in ((-1, q.i + 2), (1, q.i)) if q.kind == 'walk' else ():
            x, z, toe, up = stepping(j, w.REACH, w.LIFT, k); a, b = v3(0, -w.GAP * s, h), v3(x, -w.GAP * s, z)
            for _ in range(4): l0 = np.linalg.norm(a - b) / 2 * w.TUCK if w.TUCK and j % 4 == 3 else l; e, c = bend(a, b, l0, l0, (1, -0.15, 0.1)); u = unit(up + unit(e - c) * 0.8); M = np.array(basis(c, u, toe)); b = c + v3(0, 0, STEP[j % 4][2] * w.LIFT - min((M[2, :3] @ v3(x_, y_, -0.228)) * k + M[2, 3] for x_, y_ in SOLE))
            B += [(lerp(a, e, t), lerp(w.LR[0], w.LR[1], t)) for t in np.linspace(0.3, 1, 5)] + [(lerp(e, c, t), lerp(w.LR[1], 0.43 * k, t)) for t in np.linspace(0.2, 1, 5)] + [(c + toe * 0.42 * k, 0.32 * k)]
        return B

    def lap(w, q, mat, edge, end=-1.55):
        """What lies over the knees of somebody who wears a skirt and sits in the snow."""
        a = np.linspace(0, TAU, 44, endpoint=False); p = 2.7; c, s = np.cos(a), np.sin(a); m = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p); P = spline(np.array([(0.55, 0.72, 1.10, 0.66), (-0.30, 0.90, 1.24, 0.80), (-0.90, 1.18, 1.18, 0.76), (end, 1.52, 1.14, 0.70)]), 5)
        g = lambda y, z, hw, hh: np.stack([c * m * hw, np.full(44, y) - 0.10 * s, z + s * m * hh + 0.20 * c * hw * clamp((0.5 - y) / 2) + 0.05 * np.cos(2 * a) * clamp((0.5 - y) / 2)], 1)
        loft([g(*t) for t in P], mat, vs=np.linspace(0, 2.4, len(P))); ring(g(*P[-1])[::2], 0.09, edge, n=9, s=2)

    PROF = ((1.62, 1.66), (2.20, 1.53), (2.85, 1.50), (3.60, 1.42), (4.40, 1.38), (4.95, 1.18), (5.35, 0.92), (5.72, 0.60))
    CUT = {}

    def coat(w, q): return Coat(w, q, w.coatm(), w.edgem(), w.PROF, **w.CUT)
    def dress(w, q, c): pass

    def straps(w, c, mat, r=0.13):
        """What a thing on the back hangs from."""
        t = w.SH[2]; g = w.GIRTH
        for s in (-1, 1): c.line([(150 * s, t - 0.10), (100 * s, t + 0.20 * g), (44 * s, t + 0.06), (33 * s, t - 0.46), (38 * s, t - 1.06), (62 * s, t - 1.61), (105 * s, t - 1.81), (140 * s, t - 1.76)], r, mat, up=0.13, flat=(1.0, 0.45), n=10)

    # --- the head ---
    def hair(w, k, q): pass
    def hat(w, k, q): pass

    def face(w, q, P):
        f = v3(sin(q.face), -cos(q.face), 0); look = {**dict(size=0.235, gap=0.33, ez=0.05, lid=44, blush=0.6), **w.LOOK}; look['blush'] += w.COLD; look.update(w.mood(q)); kind, gape = look['mouth'], look.get('gape', 0.6)
        look.update(q.say)
        if 'nosec' not in look: look['nosec'] = mix(w.SKIN, '#e8483c', 0.32)
        if w.BEARDED: look['mouth'] = None
        c = P.neck + f * w.HC[0] + v3(0, 0, w.HC[1] + q.up - 0.10 * max(0.0, q.nod))
        def more(k):
            if w.BEARDED: beardmouth(k, kind, gape)
            w.hat(k, q)
        return head(c, w.HR, w.SKIN, rot=(q.nod, q.roll, q.face), hair=lambda k: w.hair(k, q), extra=more, **look)

    # --- the arms ---
    def sleeve(w, a, b, hint): return sleeve(a, b, hint, w.sleevem(), l=w.ARM, r=w.AR)

    def limb(w, s, a, b, hint, how='open', d=None, palm=None, curl=0.15, thumb=0.25, axis=None, turn=1):
        """Shoulder a to wrist b with a sleeve and a mitten. s: -1 near, 1 far. how: open, fist, point, or grip (then b is the middle of the stick, which runs along axis, and d the way the forearm points). Returns the middle of the mitten."""
        a, b, M, mt = v3(*a), v3(*b), w.M, w.mitm(); o = b
        if how == 'grip': ax = unit(axis); u = o - a if d is None else v3(*d); b = o - unit(u - ax * np.dot(u, ax)) * 0.84 * M
        e, b = w.sleeve(a, b, hint); u = unit(b - e); w.cuff(b, u, w.AR[2])
        if how == 'grip': grip(o, axis, b, M, mt, side=-s * turn, cuff=mt); return o
        d = u if d is None else unit(d); palm = (0, -1, 0) if palm is None else palm
        if how in ('fist', 'point'): fist(b, d, palm, M, mt, side=-s * turn, cuff=mt, point=how == 'point'); return b + d * 0.55 * M
        mitten(b, d, palm, M, mt, side=-s * turn, cuff=mt, curl=curl, thumb=thumb); return b + d * 0.60 * M

    def cuff(w, b, u, r):
        if w.FLEECE: n = unit(np.cross(u, (0.3, 1, 0.2))); m = np.cross(u, n); fleece([b - u * 0.06 + (n * cos(t) + m * sin(t)) * r * 1.02 for t in np.linspace(0, TAU, 12, endpoint=False)], 0.13, w.FLEECE, closed=True, side=u)
        else:
            with at(m=basis(b - u * 0.05, u)): lathe([(r * 0.74, -0.17), (r * 1.08, -0.16), (r * 1.17, 0.0), (r * 1.08, 0.16), (r * 0.74, 0.17)], w.edgem(), n=30, s=3); lathe([(r * 1.06 * cos(t), 0.05 + r * 1.06 * sin(t)) for t in np.linspace(0.05, PI / 2, 7)], w.mitm(), n=26, s=2)

    SWING = dict(back=(0.72, 0.85, -2.06), mid=(0.86, -0.30, -2.38), fwd=(0.16, -1.60, -1.66))      # the wrist, from the shoulder

    def S(w, s, P): return P.far if s > 0 else P.near
    @property
    def L(w): return sum(w.ARM) / 2.83

    def put(w, s, p, P):
        """A place for a wrist, from the shoulder, along the body: to the side, back, up."""
        g = w.GIRTH - 1; return P.at((s * (w.SH[0] + p[0] * w.L + 0.5 * g), p[1] * w.L * (1 + 0.6 * g), w.SH[2] + p[2] * w.L))

    def swing(w, s, q, P, how='open', **k):
        """An arm that swings with the step."""
        n = (('back', 'mid', 'fwd', 'mid'), ('fwd', 'mid', 'back', 'mid'))[s > 0][q.i]; return w.limb(s, w.S(s, P), w.put(s, w.SWING[n], P), P.dir((0.6 * s, 1, -0.1)), how, palm=P.dir((-s, 0.2, 0)), **k)

    HIGH = (1.02, -0.45, 2.34)
    def high(w, q, P, s=1, **k): S = w.S(s, P); return w.limb(s, S, S + v3(w.HIGH[0] * s, w.HIGH[1], w.HIGH[2]) * w.L, (0.9 * s, 0.1, -0.6), **{**dict(d=(0.12 * s, -0.05, 1), palm=(-0.1 * s, -1, 0.1), curl=0.05, thumb=0.0), **k})

    def shake(w, q, P, s=1, how='fist'):
        """The fist that goes with the shouting."""
        S = w.S(s, P)
        if q.i == 0: return w.limb(s, S, S + v3(1.02 * s + 0.10, -0.50, 1.46) * w.L, (0.8 * s, 0.1, -1), how, d=(0.16, -0.12, 1), palm=(-0.75, -0.75, 0))
        return w.limb(s, S, S + v3(1.02 * s + 0.12, -1.12, -0.60) * w.L, (0.5 * s, 0.4, -1), how, d=(0.92, -0.35, 0.10), palm=(-0.1, 0.25, -1))

    def akimbo(w, q, P, s=-1): g = w.GIRTH; return w.limb(s, w.S(s, P), P.at((1.46 * g * s * min(1, w.L + 0.1), -0.75 * g, w.SH[2] - 1.95 * w.L)), P.dir((s, 0.35, 0.1)), d=P.dir((-0.62 * s, -0.62, -0.40)), palm=P.dir((-0.7 * s, 0.7, 0)), curl=0.35, thumb=0.5)
    def rest(w, q, P, s=-1): return w.limb(s, w.S(s, P), w.put(s, (0.98, -0.45, -2.25), P), P.dir((0.8 * s, 0.8, 0)), palm=P.dir((-s, -0.4, 0)), curl=0.2)
    def fling(w, q, P, s): S = w.S(s, P); return w.limb(s, S, S + v3(1.66 * s, -0.75, (0.62, 0.95)[s > 0]) * w.L, (0.2 * s, 0.4, -1), d=(0.62 * s, -0.25, 0.75), palm=(0.1 * s, -1, 0.1), curl=0.02, thumb=0.0)
    def carry(w, q, P, p, axis=(0, 1, 0), s=-1, hint=(-0.8, 0.8, 0)): """Hold on to something at p."""; return w.limb(s, w.S(s, P), p, P.dir(hint), 'grip', axis=axis)

    def near(w, q, P, c):
        """What the arm on our side does. Whoever carries something says so here."""
        return {'walk': lambda: w.swing(-1, q, P), 'hi': lambda: w.rest(q, P), 'cross': lambda: w.akimbo(q, P), 'slip': lambda: w.fling(q, P, -1)}[q.kind]()

    def far(w, q, P, c): return {'walk': lambda: w.swing(1, q, P), 'hi': lambda: w.high(q, P), 'cross': lambda: w.shake(q, P), 'slip': lambda: w.fling(q, P, 1)}[q.kind]()
    def load(w, q, P, c): pass
    def raised(w, q, near, far): """The mitten that says it."""; return far

    # --- all of it ---
    def play(w, name, x=0.0, y=0.0, shift=0, **over):
        q = w.pose(name, shift); q.__dict__.update(over)
        with at((x, y, 0), (0, 0, 0), w.K):
            inv = at.stack[-1].inverted(); w.legs(q); vec = lambda p: Vector([float(t) for t in p])
            with at((0, 0, w.HIP + q.bob), (q.lean, q.tilt, q.turn)), at((0, 0, -w.HIP)):
                M = inv @ at.stack[-1]; R = M.to_3x3(); P = NS(at=lambda p: np.array(M @ vec(p)), dir=lambda d: np.array(R @ vec(d)))
                B = M.inverted(); q.legs = [(np.array(B @ vec(o)), r) for o, r in w.inside(q)]; c = w.coat(q); S = c.mid(w.SH[2]); P.near, P.far = (P.at(S + v3(w.SH[0] * s, w.SH[1], 0)) for s in (-1, 1)); P.neck = P.at(c.mid(w.NECK)); w.dress(q, c)
            H = w.face(q, P); far = w.far(q, P, c); near = w.near(q, P, c); w.load(q, P, c)
            pts = {'face': seen(H @ Vector((0, -0.9, -0.05))), 'top': seen(H @ Vector((0, 0, w.TOP + q.hop * w.HAT)))}
            if q.kind in ('hi', 'cross'): pts['hand'] = pic(w.raised(q, near, far))
        return pts


def beardmouth(k, kind, gape=0.6, mz=-0.53, up=0.19):
    """A mouth on top of the beard, where it can be seen."""
    ink, lip = clay('#4a1a1e', rough=0.4, sss=0, lumps=0.2), clay('#d9655a', rough=0.4)
    if kind in ('smile', 'flat'):
        b = 0.13 if kind == 'smile' else 0.0; t = np.linspace(-1, 1, 11); tube([k.on(x * 0.25, mz + b * x * x, up) for x in t], [0.03, 0.05, 0.058, 0.05, 0.03], ink, n=8, s=1); tube([k.on(x * 0.14, mz - 0.07 + b * 0.4 * x * x, up - 0.01) for x in t], [0.02, 0.045, 0.05, 0.045, 0.02], lip, n=8, s=1); return
    w, h = (0.30, 0.11 + 0.15 * gape) if kind == 'laugh' else (0.13 + 0.09 * gape, 0.09 + 0.15 * gape); mz -= 0.10 * max(0, gape - 0.8)
    def rim(a, q=1.0, u=up):
        X, Z = cos(a) * w * q, sin(a) * h * q
        if kind == 'laugh': Z = Z * (0.35 if Z > 0 else 1.0) + 0.09 * (X / w) ** 2
        return k.on(X, mz + Z, u)
    sheet(lambda u, v: rim(u * TAU, 0.02 + 0.98 * v, up - 0.005), 28, 6, ink, closed=True); ball(rim(-PI / 2, 0.55, up - 0.01), (w * 0.6, 0.05, h * 0.42), clay('#ee7a7a', rough=0.35), n=16, m=10)
    ring([rim(a) for a in np.linspace(0, TAU, 22, endpoint=False)], 0.042, lip, n=8, s=2)


# ---------- accordion: Yusuf ----------

def flatcap(mat, dark, hop=0.0, rot=(0, 0, 0), r=1.10, seat=0.40):
    """In units of the head it sits on."""
    with at((0, 0.04, seat + hop), (-0.12 + rot[0], rot[1], rot[2])):
        a = np.linspace(0, TAU, 56, endpoint=False); s, c = np.sin(a), -np.cos(a); R, vs = [], []; L = 0.0
        P = spline(np.array([(0.99, -0.02, 0.0), (1.02, 0.04, -0.01), (1.10, 0.18, -0.04), (1.17, 0.36, -0.08), (1.13, 0.56, -0.13), (0.92, 0.70, -0.16), (0.52, 0.765, -0.17), (0.02, 0.775, -0.17)]), 4)
        for i, (p, z, y) in enumerate(P):
            f = np.clip(-c, 0, 1) ** 2; R.append(np.stack([s * p * r * 0.985, c * p * r * 1.04 + y, z - 0.10 * f * min(1, z * 4) * (p > 0.9) + 0.02 * np.sin(a * 6) * (0.2 < z < 0.6)], 1)); L += 0 if i == 0 else float(np.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); vs.append(L)
        loft(R, mat, cap=(False, True), vs=vs); ball((0, -0.17, 0.79), (0.10, 0.10, 0.045), dark, n=14, m=8)
        def pk(u, v): t = rad(lerp(-60, 60, u)); w = max(0.0, cos(t * 1.44)) ** 0.62; q = r * (0.98 + 0.42 * w * v); return v3(sin(t) * q * 0.985, -cos(t) * q * 1.04, 0.05 - 0.20 * w * v ** 1.2)
        sheet(pk, 34, 9, mat, thick=0.10, vs=np.linspace(0, 0.4, 9)); tube([pk(u, 1.0) for u in np.linspace(0, 1, 26)], 0.055, dark, n=8, s=1)


class Yusuf(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#c98a62', '#bc626e', '#9a485a', '#9c90b8', '#a86e48', '#36a6a8'
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.09), browc='#241419', browr=0.075, mw=0.24, mz=-0.56, nose=(0.23, 0.27, 0.21), nz=-0.10, shadow='#7a5a50', neck=0.15, blush=0.5)
    HC = (0.18, 1.20); TOP = 1.18

    def hair(w, k, q):
        on = not q.off and not q.hop; open_ = q.kind in ('cross', 'hi'); comb(k, '#2a1a1f', hl=(44, 48, 90, 122), crown=(0.25, 0.2, 1), n=52, r=0.085, lift=0.0 if on else 0.12, rough=0.01 if on else 0.03); moustache(k, '#2a1a1f', w=0.50, drop=0.06 - 0.10 * open_, z=-0.30 + 0.05 * open_, r=0.085, curl=0.06)
    def capm(w): return cloth('#c29c6c', '#94724e', 'check', (15, 5.5), wrinkle=0.6), loden('#94724e')
    def hat(w, k, q):
        if not q.off: flatcap(*w.capm(), hop=q.hop + 0.06, rot=(q.cap[0] - 0.08, q.cap[1], 0))

    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind in ('hi', 'cross'): m.update(mw=0.33, mz=-0.52)
        return m

    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.off = q.kind == 'hi'; return q

    def dress(w, q, c):
        c.buttons((2.55, 3.20, 3.85, 4.50), 0.19, gloss('#f2c65a', rough=0.25)); e = w.edgem()
        for s in (-1, 1): c.pocket(58 * s, 3.05, 0.92, 0.80, w.coatm(), e)
        c.lapels(e, 4.55, 5.50); m = jersey('#f2b632', n1=15, n2=6.0); scarf(c.mid(5.60), 0.80, m, w=0.32, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); d = 0.16 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(-14, 5.48, 0.42), c.pt(-20, 5.0, 0.36), c.pt(-22 + 30 * d, 4.3, 0.26), c.pt(-24 + 60 * d, 3.60, 0.24)], 0.36, m, '#f2b632'); w.case(q, c)

    def case(w, q, c):
        """It never stays at home. Two of its buttons are looking out."""
        lea, dk, br = clay('#dca763', rough=0.5, sss=0, lumps=0.8), felt('#8a5636'), gilt('#ffcf4a'); m = c.mid(4.10); w.straps(c, dk)
        with at(m + v3(0, 2.02, 0.22 if q.sit else 0.0), (-0.10 if q.sit else 0.0, (0.0, -0.05, 0.0, 0.05)[q.i] if q.kind == 'walk' else 0, 0)):
            box((0, 0, 0), (2.50, 1.20, 2.55), lea, bev=0.22)
            for x in (-0.72, 0.72): box((x, 0.02, 0), (0.24, 1.30, 2.66), dk, bev=0.06); box((x, -0.02, 0.86), (0.36, 1.36, 0.28), br, bev=0.06)
            for x in (-1, 1):
                for y in (-1, 1):
                    for t in (-1, 1): ball((1.14 * x, 0.49 * y, 1.17 * t), 0.17, br, n=12, m=8)
            with at((0, 0.02, 1.26), (0, 0.06, 0)):       # the end of the accordion, looking over the edge
                te = gloss('#2a9198', rough=0.25); box((0, 0.0, 0.34), (2.05, 0.84, 0.86), te, bev=0.10); red = felt('#ea4038')
                for j in range(4): box((0, 0, 0.90 + j * 0.13), (1.92 - 0.10 * (j % 2), 0.92 - 0.10 * (j % 2), 0.13), red if j % 2 == 0 else felt('#ffd9b0'), bev=0.05)
                box((0, 0, 1.50), (2.05, 0.84, 0.20), te, bev=0.07); iv = gloss('#fffaea', rough=0.2)
                for t in range(2):
                    for x in range(5): ball((-0.72 + x * 0.36, -0.45, 0.30 + 0.27 * t), (0.105, 0.075, 0.105), iv, n=12, m=8)
                    ball((-1.05, -0.22 + 0.32 * t, 0.44), (0.075, 0.105, 0.105), iv, n=12, m=8)

    def far(w, q, P, c):
        if q.kind != 'hi': return Who.far(w, q, P, c)
        o = P.neck + v3(1.72, -0.40, 1.90); h = w.limb(1, P.far, o, (0.9, 0.1, -0.6), d=(0.05, -0.15, 1), palm=(-0.4, -1, 0), curl=0.75, thumb=0.9)
        with at(o + v3(0.02, -0.42, 0.62), (0.20, 0.36, 0.12), w.HR): flatcap(*w.capm(), seat=0.0)
        return h


# ---------- bass: Stretch ----------

class Bag(Shell):
    """The shape that everybody knows: a fiddle's, of any size, standing on its end on the bench. The front is -Y."""
    def __init__(b, mat, trim, k=1.0, soft=0.0):
        P = np.array([(0.0, 0.62, 0.36), (0.22, 1.28, 0.52), (0.85, 1.92, 0.62), (1.65, 2.07, 0.66), (2.55, 1.78, 0.66), (3.15, 1.40, 0.64), (3.70, 1.28, 0.62), (4.20, 1.38, 0.62), (4.80, 1.48, 0.60), (5.40, 1.32, 0.56), (5.95, 0.94, 0.50), (6.45, 0.60, 0.46), (7.50, 0.50, 0.44), (8.60, 0.50, 0.44), (9.20, 0.55, 0.45), (9.55, 0.44, 0.38), (9.72, 0.16, 0.18)]) * k
        b.Q = spline(P, 4); b.kk, b.soft = k, soft; b.Z = np.maximum.accumulate(b.Q[:, 0]); a = np.arange(0, 360, 8); L = np.r_[0, np.cumsum(np.hypot(np.diff(b.Q[:, 0]), np.diff(b.Q[:, 1])))]
        loft([[b.pt(-t, z) for t in a] for z in b.Q[:, 0]], mat, cap=(True, True), vs=L)
        for y in (-52, 52):
            for s in (-1, 1): tube([b.pt(s * (90 - y * 0.62), z, 0.0) for z in b.Q[2:-1:3, 0]], 0.065 * k ** 0.5, trim, n=8, s=2)

    def pt(b, a, z, up=0.0):
        w, d = np.interp(z, b.Z, b.Q[:, 1]), np.interp(z, b.Z, b.Q[:, 2]); t = rad(a); s, c = sin(t), cos(t); p = 2.7; m = (abs(s) ** p + abs(c) ** p) ** (-1 / p); r = 1 + b.soft * 0.04 * sin(z * 3.1 / b.kk + 2 * t)
        return v3(s * m * (w * r + up), -c * m * (d * r + up), z)


class Stretch(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#efbd97', '#3fa9b0', '#2a8790', '#7566bc', '#e2553f', '#ffd25a'
    K, HIP, NECK, SH, GIRTH = 1.03, 3.25, 6.42, (0.92, 0.03, 5.86), 0.84; ARM, AR, M = (1.66, 1.62), (0.47, 0.43, 0.37), 0.74; REACH, LIFT, LR, BK = 1.25, 0.50, (0.44, 0.39, 0.33), 1.0; HR, HC, TOP = 1.18, (0.24, 1.24), 1.93; BEARDED = True; LEAN = 0.09
    LOOK = dict(sk=Skull(jaw=0.16, long=1.06), iris='#4f8fc0', browc='#c8963c', browr=0.07, nose=(0.19, 0.25, 0.20), blush=0.55, neck=0.45)
    PROF = ((2.35, 1.34), (3.0, 1.25), (3.8, 1.18), (4.7, 1.15), (5.3, 1.10), (5.76, 0.96), (6.10, 0.76), (6.42, 0.48)); CUT = dict(waist=4.0, slit=10, folds=7, wave=0.045)

    def hair(w, k, q):
        on = not q.hop; HAIR, BEARD = '#f3cd74', '#e8ba5c'; comb(k, HAIR, hl=(47, 58, 96, 130), crown=(0, 0.2, 1), n=58, r=0.088, lift=0.0 if on else 0.07, rough=0.0 if on else 0.03, long=1.45, free=60, flick=0.16, wave=0.02)
        beard(k, BEARD, length=0.42, n=34, top=113, spread=90); moustache(k, BEARD, w=0.36, drop=0.03, z=-0.26, r=0.07, curl=0.05)

    def hat(w, k, q):
        with at((0, 0, -0.02 + q.hop + 0.07 * (q.kind == 'cross')), (q.cap[0] * 3, q.cap[1], 0), 1.10): bobble('#c64c82', '#99396b', '#ffe9c2')

    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.hop *= 1.45; return q

    def sleeve(w, a, b, hint):      # it used to fit
        e, b = arm(a, b, hint, jersey('#fff4e2', '#3fa9b0', n1=20, n2=7, stripe=0.5), w.SKIN, l=w.ARM, r=(0.36, 0.33, 0.29), hands=False); m = lerp(e, b, 0.60); a = v3(*a); u = unit(b - e)
        tube([a, lerp(a, e, 0.55), lerp(a, e, 0.94) + (lerp(e, m, 0.06) - e) * 0.5, lerp(e, m, 0.5), m], [w.AR[0], w.AR[0] * 0.95, w.AR[1], w.AR[1], w.AR[2] * 1.08], w.sleevem(), n=22, s=6)
        with at(m=basis(m, u)): r = w.AR[2] * 1.05; lathe([(r * 0.74, -0.17), (r * 1.08, -0.16), (r * 1.17, 0.0), (r * 1.08, 0.16), (r * 0.74, 0.17)], w.edgem(), n=30, s=3)
        return e, b
    def cuff(w, b, u, r): pass

    def dress(w, q, c):
        c.buttons((3.05, 3.80, 4.55, 5.25), 0.18, gloss('#ff8f6a', rough=0.25))
        for s in (-1, 1): c.pocket(58 * s, 3.55, 0.78, 0.74, w.coatm(), w.edgem())
        m = jersey('#5cb768', '#fff8ea', n1=14, n2=6, stripe=0.76, duty=0.5); scarf(c.mid(6.28), 0.72, m, w=0.32, rot=(0.12 - q.back * q.sit * 0.5, 0, 0)); d = 0.2 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(18, 6.15, 0.40), c.pt(24, 5.6, 0.34), c.pt(26 + 30 * d, 4.7, 0.24), c.pt(28 + 60 * d, 3.7, 0.24)], 0.35, m, '#fff8ea'); w.straps(c, felt('#8a7a5a')); w.case(q, c)

    def case(w, q, c):
        """It has seen more of the world than he has."""
        y = 1.02 + 0.66; z = -c.mid(w.HIP)[2] + 0.06 if q.sit else 0; sw = (0.0, -0.03, 0.0, 0.03)[q.i] if q.kind == 'walk' else 0
        with at((0, y + (0.75 if q.sit else 0.10), 0.05 if q.sit else 1.75), (-0.05 if q.sit else 0.0, sw, -0.12)):
            b = Bag(cloth('#6f86c4', wrinkle=1.7), felt('#ffd98a'), 0.98, soft=1.0); b.line([(180, z) for z in (0.8, 3, 6, 9)], 0.05, gilt('#ffcf4a'))
            b.patch(-62, -30, 1.35, 2.55, cloth('#f2654f', '#fff0d8', 'check', (3, 3), wrinkle=0.4), up=0.05, thick=0.05); b.stitch([(-64, 1.30), (-28, 1.30), (-28, 2.60), (-64, 2.60), (-64, 1.30)], '#fff3dc', up=0.08)
            heart(b.pt(-44, 4.75, 0.03), b.out(-44, 4.75), 0.42, felt('#ff7f9f')); b.line([(-96, 3.0), (-96, 3.2), (-96, 3.9), (-96, 4.1)], 0.10, felt('#ffd98a'), up=0.16)


# ---------- cello: Wren ----------

class Wren(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#a86a48', '#f2b93e', '#cf942c', '#4f86b8', '#a04e58', '#35a5ac'
    HIP, NECK, SH, HR, TOP = 2.86, 6.06, (0.98, 0.03, 5.50), 1.26, 1.45; HC = (0.20, 1.12); GIRTH = 0.95; HAT = 0.0
    LOOK = dict(sk=Skull(jaw=0.14, cheek=0.08), browc='#24101a', browr=0.062, mw=0.27, nose=(0.20, 0.23, 0.18), lips='#a8483f', blush=0.45, neck=0.15)
    PROF = ((1.98, 1.56), (2.6, 1.45), (3.2, 1.42), (3.9, 1.36), (4.7, 1.30), (5.25, 1.12), (5.70, 0.86), (6.06, 0.58)); CUT = dict(waist=3.7, slit=8)

    def hair(w, k, q): curls(k, '#45202c', hl=(47, 62, 94, 128), puff=0.12, r=0.185, n=105)

    def dress(w, q, c):
        lt, wd, co = clay('#8a5232', rough=0.5, sss=0), wood('#b87a48', axis=0), yarn('#fff0d0', twist=9)
        for z in (2.95, 3.70, 4.45, 5.10):
            for s in (-1, 1): c.patch(-9 + 22 * s, -9 + 11 * s, z - 0.16, z + 0.16, lt, up=0.17, thick=0.05, nu=6, nv=6)
            for d in (-0.06, 0.06): c.line([(-24, z), (-12, z + d), (4, z + d)], 0.034, co, up=0.24)
            tube([c.pt(-15, z, 0.30), c.pt(-3, z, 0.30)], [0.085, 0.10], wd, n=12, s=3)
        for s in (-1, 1): c.pocket(57 * s, 3.30, 0.92, 0.86, w.coatm(), w.edgem())
        c.stitch([(a, 2.16) for a in np.linspace(*((52, 308) if q.sit else (20, 340)), 17)], '#fff3dc', up=0.07); c.hood(w.coatm(), felt('#f7e0a8'))
        m = jersey('#38a9b0', n1=16, n2=6); scarf(c.mid(6.02), 0.80, m, w=0.40, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); d = 0.2 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(24, 5.75, 0.42), c.pt(30, 5.2, 0.34), c.pt(32 + 30 * d, 4.5, 0.24), c.pt(34 + 60 * d, 3.8, 0.24)], 0.36, m, '#38a9b0'); w.straps(c, felt('#7a4a3a')); w.case(q, c)

    def case(w, q, c):
        """Every sticker is a journey."""
        sw = (0.0, -0.03, 0.0, 0.03)[q.i] if q.kind == 'walk' else 0
        with at((0, 1.95 + (0.55 if q.sit else 0), 0.05 if q.sit else 1.85), (-0.05 if q.sit else 0.0, sw, -0.16)):
            b = Bag(gloss('#d9604a', rough=0.34, coat=0.4), gloss('#ffe2b0', rough=0.3), 0.74); on_ = lambda a, z: (b.pt(a, z, 0.02), b.out(a, z))
            flower(*on_(-58, 1.65), 0.42, '#ffffff', '#ffd45a', n=7); emblem(*on_(-40, 0.80), 0.34, felt('#ffd23a')); heart(*on_(-46, 3.35), 0.30, felt('#ff8fb0'))
            with at(m=basis(*on_(-84, 1.05))): lathe([(0, 0), (0.30, 0), (0.30, 0.04), (0, 0.05)], felt('#4fb8c0'), n=24); lathe([(0, 0.05), (0.17, 0.05), (0.17, 0.07), (0, 0.08)], felt('#fff3dc'), n=20)
            with at(m=basis(*on_(-90, 2.35), (0.25, 0, 1))): box((0, 0, 0.03), (0.52, 0.36, 0.05), felt('#7fce6a'), bev=0.02); box((0, 0, 0.055), (0.38, 0.09, 0.05), felt('#fffdf4'), bev=0.01)
            emblem(*on_(-92, 3.62), 0.24, felt('#8f7ff0'), n=6)

    def near(w, q, P, c):
        if q.kind != 'walk': return Who.near(w, q, P, c)
        o = P.at(c.pt(-37, 4.62, 0.44)); return w.limb(-1, P.near, o, P.dir((-1, 0.6, -0.5)), 'grip', axis=P.dir((0.1, 0, 1)))


# ---------- clock: Mr. Halvorsen ----------

def alarm(k=1.0, ringing=False):
    """Set for seven. Its middle is the bench, its face looks to -Y."""
    r, br, ink = gloss('#e2483a', rough=0.2), gilt('#ffcf4a'), gloss('#3a2028')
    with at(k=k):
        with at((0, 0, 0), (PI / 2, 0, 0)): lathe([(0, -0.24), (0.50, -0.24), (0.60, -0.14), (0.60, 0.16), (0.52, 0.22)], r, n=34); lathe([(0, 0.17), (0.51, 0.17)], gloss('#fffaf0', rough=0.3), n=34)
        for a, l in ((-0.60, 0.26), (0.55, 0.36)): box((sin(a) * l / 2, -0.20, cos(a) * l / 2), (0.075, 0.03, l), ink, rot=(0, a, 0), bev=0.01)
        for i in range(4): ball((sin(i * PI / 2) * 0.41, -0.19, cos(i * PI / 2) * 0.41), (0.05, 0.03, 0.05), ink, n=8, m=6)
        for s in (-1, 1): ball((0.38 * s, 0, 0.60), (0.23, 0.19, 0.19), br, n=18, m=12, rot=(0, 0.6 * s, 0)); tube([(0.32 * s, 0, -0.50), (0.46 * s, 0, -0.70)], 0.07, br, n=8)
        tube([(-0.30, 0, 0.72), (0, 0, 0.98), (0.30, 0, 0.72)], 0.045, br, n=8, s=5)


class Halvorsen(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#f3c8a8', '#b98254', '#93623c', '#f4ead8', '#d8503c', '#7fb0d8'
    K, HIP, NECK, SH = 1.0, 2.36, 5.30, (1.0, 0.03, 4.76); ARM = (1.32, 1.26); LEAN, REACH, LIFT, BH = 0.13, 0.92, 0.34, 0.42; HC = (0.30, 1.10); TOP = 1.62
    LOOK = dict(sk=Skull(jaw=0.10, cheek=0.04, long=1.06), size=0.235, browc='#cfc6bd', browr=0.06, mw=0.20, mz=-0.50, nose=(0.19, 0.24, 0.20), neck=0.12, blush=0.55)
    PROF = ((1.52, 1.62), (2.0, 1.54), (2.5, 1.50), (3.2, 1.42), (4.0, 1.36), (4.55, 1.16), (4.95, 0.90), (5.30, 0.58)); CUT = dict(waist=3.2, slit=16, wave=0.06)

    def trousers(w): return cloth('#fbf4e4', '#6fa3cc', 'stripes', (6, 1), duty=0.40, wrinkle=1.1)
    def boot(w, o, toe, up):       # thick slippers, on second thoughts boots
        k = w.BK; boot(o, toe, felt('#e0584a', sheen=0.7), k, up=up, h=0.44, r=0.40, sole=paint('#ffe6bf'))
        with at(m=basis(o, up, toe)), at(k=k): tuft((0, 0.84, 0.44), 0.24, plush('#fffaf0'), n=90)

    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind == 'walk': m.update(eyes='half', look=(0.30, -0.15), mouth='smile', brow=(-0.55, 0.10))
        if q.kind in ('hi', 'cross'): m['mw'] = 0.28
        return m

    def hair(w, k, q):
        tufts(k, '#efe8e0', r=0.30)
        for r, dz, col in ((0.225, 0, '#d9989a'), (0.265, -0.045, '#e4ae9c')):
            for s in (-1, 1): tube([k.on(0.33 * s + cos(a) * r, 0.045 + dz - sin(a) * r, 0.012) for a in np.linspace(0.45, PI - 0.45, 9)], [0.012, 0.035, 0.042, 0.035, 0.012], clay(col), n=8, s=1)

    def hat(w, k, q):
        to = {'walk': ((-1.42, 0.25, 0.28), (-1.36, 0.45, 0.42), (-1.44, 0.20, 0.24), (-1.34, 0.45, 0.40)), 'hi': ((-1.42, 0.20, 0.30),), 'cross': ((-1.30, 0.40, 1.00), (-1.40, 0.10, 0.10)), 'slip': ((-0.95, 0.20, 1.75),)}[q.kind][q.i]
        c = q.kind == 'cross'
        with at((0, 0, q.hop + 0.05 * c), (-0.20 * c, q.cap[1], 0)): cone_cap(k, '#dc5040', '#fff3e0', to=to); lathe([(1.03, 0.30), (1.04, 0.42), (0.98, 0.62), (0.78, 0.86), (0.46, 1.02), (0, 1.07)], felt('#dc5040'), n=44, s=3)

    def dress(w, q, c):
        e = w.edgem(); c.buttons((2.35, 3.0, 3.65, 4.25), 0.18, gloss('#7a4a30', rough=0.3)); c.lapels(e, 4.15, 5.08)
        for s in (-1, 1): c.pocket(60 * s, 2.85, 0.98, 0.86, w.coatm(), e, bulge=0.18, flap=False)
        pj = cloth('#fbf4e4', '#6fa3cc', 'stripes', (9, 1), duty=0.4, wrinkle=0.5); pointy_collar(c.mid(5.26) + v3(0, -0.02, 0), 0.60, pj, rot=(0.14, 0, 0), drop=0.42)
        # it goes where he goes, and it has no idea what time it is
        a = -62; g = 0.10 * (q.kind == 'walk') * (1, -1)[q.i % 2]; p = c.pt(a, 2.86, 0.26); h = c.pt(a - 6, 2.10, 0.46); ch = [p + v3(0, 0, 0.12), c.pt(a + 4, 3.04, 0.42), lerp(p, h, 0.35) + (c.pt(a, 2.5, 0.55) - c.pt(a, 2.5, 0.2)) * 0.5, h + v3(0, 0, 0.62)]
        tube(ch, 0.05, gilt('#ffcf4a'), n=8, s=5)
        with at(h, (0, 0.20 + g * 2, rad(a) * 0.80)): alarm(0.86)

    def near(w, q, P, c):
        if q.kind == 'walk': p = ((0.62, 1.05, -1.95), (0.90, -0.05, -2.30), (0.35, -1.55, -1.45), (0.90, -0.05, -2.30))[q.i]; return w.limb(-1, P.near, w.put(-1, p, P), P.dir((-0.6, 1, -0.1)), palm=P.dir((1, 0.2, 0)))
        if q.kind == 'hi': return w.akimbo(q, P)
        return Who.near(w, q, P, c)


# ---------- knitter: Nonna Pia, and what comes of knitting ----------

WOOLS = ['#e8483a', '#ffcb45', '#2fa0a8', '#fff0d4', '#a45a96', '#f79a4c', '#6276cc', '#a2c95e']


def ribbon(P, N, w, first=0, seg=1.1, t=0.15, frills=(0, 1), mats=None, frill=None):
    """Knitted, w wide, along P; N says which way is up from the flat side. A new colour every `seg`."""
    s = 7; Q = spline(np.c_[np.asarray(P, float), np.asarray(N, float)], s); C = Q[:, :3]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    n = Q[:, 3:] - np.sum(Q[:, 3:] * T, 1)[:, None] * T; n /= np.linalg.norm(n, axis=1)[:, None]; b = np.cross(T, n); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    a = np.arange(18) / 18 * TAU; ca, sa = np.cos(a), np.sin(a); X = np.sign(ca) * np.abs(ca) ** 0.45 * w / 2; Y = np.sign(sa) * np.abs(sa) ** 0.8 * t / 2; at_ = lambda q: [np.array([np.interp(q, L, M[:, i]) for i in range(3)]) for M in (C, n, b)]; k = 0; x0 = 0.0
    while x0 < L[-1] - 0.05:
        x1 = min(L[-1], x0 + seg); x1 = L[-1] if L[-1] - x1 < 0.3 else x1; rings, vs = [], []; m = max(4, int((x1 - x0) / 0.12))
        for i, q in enumerate(np.linspace(x0, x1, m)): c, nn, bb = at_(q); z = 0.93 if i in (0, m - 1) and not mats else 1.0; rings.append(c + np.outer(X * z, unit(bb)) + np.outer(Y * z, unit(nn))); vs.append(q)
        loft(rings, mats or jersey(WOOLS[(first + k) % 8], n1=max(8, int(w * 15)), n2=5.5), vs=vs); k += 1; x0 = x1
    if frills[1]:
        c, nn, bb = C[-1], n[-1], b[-1]; d = T[-1]; strands([[c + bb * (i / 8 - 0.5) * w * 0.92 - d * 0.05, c + bb * (i / 8 - 0.5) * w + d * 0.26 + nn * 0.03, c + bb * (i / 8 - 0.5) * w * 1.08 + d * 0.50] for i in range(9)], [[0.06, 0.065, 0.04]] * 9, wool(frill or WOOLS[(first + k - 1) % 8]), n=6, s=3)
    return first + k


def woolball(c, r, hexs, seed=1):
    rnd = random.Random(seed); m = wool(hexs); ball(c, r * 0.93, m, n=22, m=14); a = np.linspace(0, TAU, 22, endpoint=False); Ps = []
    for i in range(14): M = np.array(Euler((rnd.uniform(0, PI), rnd.uniform(0, PI), rnd.uniform(0, PI))).to_matrix()); q = r * rnd.uniform(0.89, 0.95); Ps.append((np.stack([np.cos(np.r_[a, 0]) * q, np.sin(np.r_[a, 0]) * q, 0 * np.r_[a, 0]], 1) @ M.T) + v3(*c))
    strands(Ps, [r * 0.115] * len(Ps), m, n=6, s=1)


class Pia(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, FLEECE = '#f3c6a6', '#7fbd72', '#579a5a', '#f7e6cf', '#b06a40', '#f79a4c', '#fff4e0'
    K, HIP, NECK, SH = 1.0, 2.10, 4.86, (1.02, 0.03, 4.34); ARM = (1.22, 1.16); LEAN = 0.10; REACH = 0.92; LIFT = 0.28; GAP = 0.36; LR = (0.42, 0.38, 0.33); HC = (0.26, 1.10); TOP = 1.60; BK = 0.92; TUCK = 1.03
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.12, long=0.98), browc='#e4ddd0', browr=0.055, mw=0.26, mz=-0.50, nose=(0.19, 0.24, 0.19), nz=-0.12, blush=0.8, neck=0.12, gap=0.32, ez=0.06)
    PROF = ((1.72, 1.62), (2.20, 1.56), (2.70, 1.54), (3.30, 1.48), (3.80, 1.36), (4.20, 1.16), (4.56, 0.92), (4.86, 0.60)); CUT = dict(waist=3.0, slit=6, wave=0.05)

    def trousers(w): return jersey('#fff0dc', '#ee7f84', n1=22, n2=8, stripe=0.36)
    def coat(w, q):
        pu, ye = loden('#a862a4'), felt('#f7cf62')
        if q.sit: w.lap(q, pu, ye)
        else: Coat(w, q, pu, ye, ((0.92, 1.44), (1.4, 1.36), (2.0, 1.22), (2.6, 1.05)), closed=True, folds=11, wave=0.075, waist=2.6, roll=0.075, nv=20)
        return Who.coat(w, q)

    def dress(w, q, c):
        c.buttons((2.36, 2.95, 3.54), 0.19, gloss('#ffd45a', rough=0.25))
        for s in (-1, 1): c.pocket(56 * s, 2.72, 0.84, 0.70, w.coatm(), w.edgem(), flap=False)
        c.shawl(w.FLEECE, a=9, low=0.91); w.long(q, c)

    def long(w, q, c):
        """A scarf in all the colours there were."""
        n = c.mid(5.0); r = 0.80; A = np.linspace(-30, 390, 16); k = ribbon([n + v3(sin(rad(a)) * r, -cos(rad(a)) * r * 0.96, 0.10 * sin(rad(a) * 0.5) + z) for a, z in zip(A, np.linspace(-0.12, 0.26, 16))], [v3(sin(rad(a)), -cos(rad(a)), 0.10) for a in A], 0.44, 0, t=0.22, frills=(0, 0), seg=0.9)
        ribbon([c.pt(-24, 4.60, 0.40), c.pt(-28, 4.20, 0.38), c.pt(-30, 3.70, 0.24), c.pt(-30, 3.10, 0.20)], [c.out(-26, 4.4), c.out(-28, 4.0), c.out(-30, 3.6), c.out(-30, 3.2)], 0.70, k, seg=0.85); w.start, w.over, w.along = c.pt(-150, 4.62, 0.30), c.pt(-160, 4.05, 0.36), c.pt(-160, 3.0, 0.38)

    def load(w, q, P, c):
        a, b, d = (P.at(p) for p in (w.start, w.over, w.along)); i = q.i; n0, n1 = P.dir((0, 0.6, 1)), P.dir((0, 1, 0.2))
        if q.kind == 'walk':
            f = (0.0, 0.42, 0.10, 0.30)[i]; g = (0.30, 0.06, 0.38, 0.12)[i]; T = [a, b, d, (d[0] - 0.75, d[1] - 0.15, 1.35 + f), (d[0] - 1.75, d[1] - 0.35, 0.42 + f * 0.5), (d[0] - 2.75, d[1] - 0.45, 0.12 + g), (d[0] - 3.60, d[1] - 0.30, 0.10 + g * 0.3)]; N = [n0, n1, (-0.75, -0.65, 0.3), (-0.55, -0.65, 0.6), (-0.2, -0.45, 1), (0, -0.40, 1), (0.05, -0.35, 1)]
        elif q.sit: T = [a, b, (d[0] - 0.4, d[1] - 0.1, 1.2), (d[0] - 1.1, d[1] - 0.8, 0.25), (d[0] - 1.7, d[1] - 1.7, 0.10), (d[0] - 1.2, d[1] - 2.6, 0.10)]; N = [n0, n1, (-1, 0, 0.5), (-0.4, 0, 1), (0, 0, 1), (0, 0, 1)]
        else: T = [a, b, d, (d[0] - 0.45, d[1] - 0.2, 1.10), (d[0] - 0.95, d[1] - 0.5, 0.16), (d[0] - 1.75, d[1] - 0.9, 0.10), (d[0] - 2.35, d[1] - 1.3, 0.10)]; N = [n0, n1, (-0.75, -0.65, 0.3), (-0.65, -0.65, 0.5), (-0.2, -0.30, 1), (0, -0.05, 1), (0, 0, 1)]
        ribbon(T, N, 0.84, 3)

    def hair(w, k, q): comb(k, '#f7f3ec', hl=(44, 60, 92, 126), crown=(0, 0.62, 0.80), n=60, r=0.088, lift=0.07); bun(k, '#f7f3ec', c=(0, 0.62, 1.06), r=0.50)

    def hat(w, k, q):
        up = q.hop; specs(k, '#d0603c', r=0.25, gap=0.32, z=0.03, wire=0.036, y=0.17); g = gloss('#e8483a')
        with at((0.05 * up, 0, 0.62 * up), (0, 0.25 * up, 0)): tube([(0.15, 0.55, 1.42), (-0.85, 0.75, 1.52)], 0.05, wood('#f0dcb0'), n=8); ball((-0.92, 0.76, 1.53), 0.135, g, n=16, m=12); ball((0.18, 0.54, 1.42), 0.05, wood('#f0dcb0'), n=8, m=6)
        for s in (-1, 1): ball((1.0 * s, -0.05, -0.36), 0.085, gloss('#fff8ec', rough=0.12), n=12, m=8)

    def net(w, o, d=0.0, k=1.0):
        """String, and five balls that would rather be a scarf."""
        with at(o, (0, d, 0), k):
            for j, (x, y, z, r) in enumerate(((-0.34, -0.10, -1.42, 0.44), (0.36, -0.14, -1.36, 0.42), (0.02, 0.28, -1.30, 0.42), (-0.05, -0.22, -0.86, 0.40), (0.02, -0.36, -1.72, 0.36))): woolball((x, y, z), r, WOOLS[(0, 1, 6, 4, 2)[j]], seed=j)
            m = yarn('#fff3dc', twist=9); S = lambda a, v: v3(sin(a), -cos(a), 0) * (0.10 + 0.86 * sin(PI * clamp(v) ** 0.72) ** 0.85 * (1 - 0.12 * v)) + v3(0, 0, lerp(-0.12, -2.10, v)); Ps = []
            for j in range(11):
                for t in (-1, 1): Ps.append([S(j / 11 * TAU + t * v * 2.3, v) for v in np.linspace(0, 1, 15)])
            strands(Ps, [0.026] * len(Ps), m, n=5, s=1); ring([v3(sin(a) * 0.16, 0, 0.10 + cos(a) * 0.24) for a in np.linspace(0, TAU, 12, endpoint=False)], 0.05, m, n=6, s=2); ball((0, 0, -0.14), 0.12, m, n=10, m=8)

    def near(w, q, P, c):
        if q.sit:
            for j, (x, y) in enumerate(((-2.55, -1.6), (2.95, -0.9), (2.35, -1.9))): woolball((x, y, 0.40), 0.42, WOOLS[(0, 1, 6)[j]], seed=j)
            return Who.near(w, q, P, c)
        o = P.at((-1.72, (0.10, -0.22, -0.55, -0.22)[q.i], 2.52) if q.kind == 'walk' else (-1.80, -0.42, 2.56)); w.carry(q, P, o, axis=P.dir((0, 1, 0))); w.net(o + v3(0, 0, -0.10), (-0.16, 0.0, 0.16, 0.0)[q.i] if q.kind == 'walk' else (-0.10, 0.12)[q.i], 0.80); return o


# ---------- trumpet: Concha ----------

class Concha(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#e6a87e', '#f58a3e', '#d4662a', '#5f78c8', '#fbeed2', '#e8483a'
    HIP, NECK, SH, HR, HC, TOP = 3.00, 6.18, (0.94, 0.03, 5.58), 1.20, (0.18, 1.22), 1.22; GIRTH = 0.92; HAT = 0.4; AR = (0.50, 0.45, 0.39); BOB = (-0.08, 0.14, -0.08, 0.14); LEAN = 0.02
    LOOK = dict(sk=Skull(jaw=0.15, cheek=0.06), size=0.225, gap=0.33, browc='#2a1420', browr=0.055, mz=-0.46, mw=0.26, nose=(0.17, 0.25, 0.17), blush=0.65, lips='#d9384a', lash=True, neck=0.30)
    PROF = ((1.96, 1.62), (2.5, 1.48), (3.1, 1.32), (3.75, 1.16), (4.4, 1.20), (5.0, 1.20), (5.42, 1.06), (5.82, 0.80), (6.18, 0.50)); CUT = dict(waist=3.9, slit=9, wave=0.085, folds=8)

    def hair(w, k, q): comb(k, '#5a2c40', hl=(46, 60, 104, 132), crown=(0.12, 0.05, 1), n=62, r=0.092, long=(1.22, 1.02)[q.kind == 'hi'], flick=0.20, free=68, wave=0.05, lift=0.09)

    def hat(w, k, q):
        for s in (-1, 1):
            with at((float(k.width(-0.3)) * s * 1.03, 0.05, -0.50)): hoop(0.17, 0.034, metal('#ffd25a'), axis='x')
        up = q.hop * 0.75
        with at(k.on(-0.74, 0.50, 0.17) + v3(-0.10 * up, 0, 0.20 * up + up), (0.2, -0.5 + 0.4 * up, -0.75)):
            for i in range(6): a = i / 6 * TAU; ball((cos(a) * 0.21, -0.02, sin(a) * 0.21), (0.17, 0.075, 0.17), felt('#ff4f5e'), n=14, m=10)
            ball((0, -0.09, 0), 0.115, gloss('#ffd75e'), n=12, m=8)

    def dress(w, q, c):
        c.buttons((3.10, 3.80, 4.50, 5.15), 0.19, gloss('#fff3dc', rough=0.25), thread='#e8483a'); e = w.edgem()
        for s in (-1, 1): c.patch(52 * s - 17, 52 * s + 17, 3.12, 3.30, e, up=0.13, bulge=0.05, nv=5)
        c.line([(a, 3.72) for a in range(20, 341, 20)], 0.13, e, up=0.05, flat=(1, 0.45)); c.patch(-60, -26, 5.35, 5.86, e, up=0.10, thick=0.09); c.patch(26, 60, 5.35, 5.86, e, up=0.10, thick=0.09)
        m = jersey('#f04a3e', '#fff8ea', n1=15, n2=6, stripe=0.60, duty=0.5); scarf(c.mid(6.05), 0.76, m, w=0.33, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); d = 0.2 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(20, 5.9, 0.42), c.pt(24, 5.4, 0.32), c.pt(25 + 30 * d, 4.6, 0.24), c.pt(26 + 60 * d, 3.9, 0.26)], 0.36, m, '#fff8ea')

    def case(w, o, d=0.0, k=0.92, turn=0.0):
        """The part that is loud when it is opened."""
        with at(o, (0.10, d, 0)), at((0, 0, 0), (0, 0, turn), k):
            m, br = clay('#4a7ec8', rough=0.45, sss=0, lumps=0.7), gilt('#ffcf4a'); P = [(-1.75, -1.62), (-1.75, -0.42), (-1.50, -0.24), (0.95, -0.42), (1.45, -0.62), (1.45, -1.30), (1.15, -1.55)]
            slab(P, 0.82, m, bev=0.13, y=-0.41, s=4); Q = spline(np.array(P, float), 4, True); [ring([v3(x * 0.995, y, z) for x, z in Q[::2]], 0.05, felt('#ffe2a0'), n=6, s=2) for y in (-0.36, 0.36)]
            tube([(-0.42, 0, -0.30), (-0.42, 0, -0.04), (0.42, 0, -0.04), (0.42, 0, -0.36)], 0.075, felt('#8a4a32'), n=10, s=4)
            for x in (-1.0, 0.72): box((x, -0.42, -0.62), (0.22, 0.10, 0.30), br, bev=0.03)
            tube([(-1.05, -0.45, -1.02), (0.55, -0.45, -1.02)], 0.055, br, n=8); tube([(0.45, -0.45, -1.02), (0.72, -0.45, -1.02), (0.95, -0.45, -1.02)], [0.07, 0.14, 0.27], br, n=14, s=3, flat=(1, 0.35), side=(0, 0, 1))      # its portrait
            ring([v3(-0.35 + sin(a) * 0.42, -0.45, -1.10 + cos(a) * 0.13) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.045, br, n=7, s=2, side=(0, 1, 0)); [tube([(x, -0.46, -0.98), (x, -0.46, -0.80)], 0.055, br, n=8) for x in (-0.55, -0.35, -0.15)]

    def near(w, q, P, c):
        if q.sit: w.case(v3(-3.05, -0.55, 1.58), 0.10); return Who.near(w, q, P, c)
        if q.kind == 'walk': o = P.at((-2.26, (0.30, -0.20, -0.60, -0.20)[q.i], 3.12)); w.carry(q, P, o, axis=(1, 0, 0)); w.case(o, (0.12, 0.0, -0.12, 0.0)[q.i], turn=0.06); return o
        o = P.at((-2.20, -0.45, 3.12)); a = (0.52, 0.16)[q.kind == 'cross']; w.carry(q, P, o, axis=(cos(a), -sin(a), 0)); w.case(o, (0.04, -0.06)[q.i], turn=-a); return o


# ---------- pingpong: the twins ----------

def puffs(a, b, hint, mat, l, r, n=5):
    """The sleeve of a jacket that is mostly air."""
    a, b = v3(*a), v3(*b); e, b = bend(a, b, l[0], l[1], hint); P = spline(np.array([a, lerp(a, e, 0.55), lerp(a, e, 0.94) * 0.5 + lerp(e, b, 0.10) * 0.5, lerp(e, b, 0.5), b]), 9); t = np.linspace(0, 1, len(P))
    tube(P, [float(np.interp(x, (0, 0.5, 1), r)) * (0.86 + 0.24 * abs(sin(PI * x * n)) ** 0.6) for x in t], mat, n=22, s=1); return e, b


def paddle(o, u, n, s, rubber):
    """Grip at o, the blade along u, one side looks to n."""
    o, u = v3(*o), unit(u); m = wood('#e0aa66')
    with at(m=basis(o, n, u)), at(k=s):
        tube([(0, -0.30, 0), (0, 0.62, 0)], [0.13, 0.11], m, n=12)
        with at((0, 1.22, 0)):
            lathe([(0, -0.07), (0.70, -0.07), (0.73, 0), (0.70, 0.07), (0, 0.07)], m, n=36)
            for z in (-0.09, 0.09): lathe([(0, z - 0.025), (0.68, z - 0.025), (0.68, z + 0.025), (0, z + 0.025)], paint(rubber, rough=0.55), n=36)


class Twin(Who):
    SKIN, TROUC = '#f7cfb0', '#6a9ce4'
    K, HIP, NECK, SH = 1.0, 1.62, 3.42, (0.88, 0.03, 2.98); ARM, AR, M = (1.04, 1.0), (0.50, 0.46, 0.38), 0.62; REACH, LIFT, GAP, LR, BK, BH = 0.84, 0.44, 0.30, (0.42, 0.38, 0.33), 0.84, 0.74; HR, HC, TOP = 1.30, (0.14, 1.12), 1.72; BOB = (-0.06, 0.12, -0.06, 0.12)
    LOOK = dict(sk=Skull(jaw=0.10, cheek=0.10, long=0.98), iris='#4aa0d8', size=0.255, gap=0.35, ez=0.0, browc='#d8a23e', browr=0.05, mw=0.26, mz=-0.52, nose=0.135, nz=-0.25, blush=0.7, neck=0.10)
    PROF = ((1.18, 1.04), (1.5, 1.14), (2.1, 1.18), (2.6, 1.08), (3.0, 0.86), (3.42, 0.55)); CUT = dict(waist=1.5, slit=2, lap=7, folds=3, wave=0.02, quilt=(1.95, 0.13), slitsit=2, grow=0.2, ride=0.62)
    HIGH = (1.50, -0.50, 1.95)

    def __init__(w, red): w.red = red; w.COATC, w.EDGEC, w.BOOTC, w.MITC, w.BAG = ('#f4604a', '#ffd84e', '#ffd04a', '#ffd84e', '#5aa8e0') if red else ('#ffdc58', '#ee5040', '#ee5a44', '#ee5040', '#62b878')
    def coatm(w): return loden(w.COATC, scale=0.8)
    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.seat = 0.62; return q
    def sleeve(w, a, b, hint): return puffs(a, b, hint, w.coatm(), w.ARM, w.AR, n=4)
    def cuff(w, b, u, r): Who.cuff(w, b, u, r); cord(b, u, r, ('#5a9ae0', '#58b070')[not w.red])
    def mood(w, q): m = Who.mood(w, q); m.setdefault('lid', 40); m['mw'] = 0.30 if q.kind in ('hi', 'cross') else 0.26; return m
    def hair(w, k, q): comb(k, '#ffe27a', hl=(55, 62, 84, 114), crown=(0, 0.02, 1), n=58, r=0.105, lift=0.0 if not q.hop else 0.13, rough=0.0 if not q.hop else 0.03)

    def hat(w, k, q):
        c = q.kind == 'cross'
        with at((0, 0, 0.02 + q.hop + 0.07 * c), (-0.24 * c, q.cap[1], 0), 1.07): bobble(w.EDGEC, w.COATC, w.COATC)
        if w.red:      # there is always one
            L = [k.on(-0.70, -0.27, 0.012), k.on(-0.59, -0.33, 0.016), k.on(-0.48, -0.39, 0.012)]; o = unit(L[1]); tube(L, 0.070, clay('#eeb47c', rough=0.8), n=12, flat=(1, 0.30), side=np.cross(o, unit(L[2] - L[0])), caps=(0.7, 0.7))
            with at(m=basis(L[1], o, L[2] - L[0])): ball((0, 0, 0.018), (0.050, 0.050, 0.012), clay('#ffe6c8', rough=0.8), n=12, m=8)

    def dress(w, q, c):
        e = w.edgem(); c.patch(-178, 178, 1.88, 2.30, e, up=0.10, thick=0.07, nu=70, nv=6); tube([c.pt(-3, z, 0.12) for z in np.linspace(1.70 if q.sit else 1.26, 3.2, 12)], 0.045, gloss('#fff3dc'), n=8, s=2)
        ring([c.mid(3.30) + v3(sin(t) * 0.72, -cos(t) * 0.70, 0.02) for t in np.linspace(0, TAU, 18, endpoint=False)], 0.21, w.coatm(), n=12, s=2); w.bag(q, c)

    def bag(w, q, c):
        m, dk = clay(w.BAG, rough=0.55, sss=0, lumps=0.6), felt('#fff3dc'); g = c.mid(2.35) + v3(0, 1.52, 0.10)
        for s in (-1, 1): c.line([(150 * s, 2.95), (100 * s, 3.12), (48 * s, 2.96), (38 * s, 2.5), (62 * s, 1.95), (110 * s, 1.80)], 0.11, m, up=0.14, flat=(1.0, 0.45), n=10)
        with at(g, (-0.04, 0, 0)):
            box((0, 0, 0), (1.62, 0.86, 1.46), m, bev=0.20); box((0, 0.42, 0.26), (1.44, 0.16, 0.86), loden(w.EDGEC), bev=0.07); box((0, 0.36, -0.42), (1.05, 0.26, 0.46), m, bev=0.08); box((0, 0.52, -0.10), (0.24, 0.10, 0.22), gilt(), bev=0.04)
            emblem((-0.83, -0.02, 0.12), (-1, 0, 0), 0.34, dk) if not w.red else heart((-0.83, -0.02, 0.14), (-1, 0, 0), 0.32, dk)

    def ball(w, p): ball(p, 0.235, gloss('#ff9a3c', rough=0.3, coat=0.3), n=24, m=16)

    # what they hold: he with the bat is always ready, the other one has the ball
    def far(w, q, P, c):
        if q.kind == 'cross' and not w.red:
            S = P.far; o = S + (v3(1.12, -0.50, 1.46) if q.i == 0 else v3(1.20, -1.05, -0.45)) * w.L; u = unit((0.30, -0.10, 1) if q.i == 0 else (0.75, -0.30, 0.65)); w.limb(1, S, o, (0.8, 0.1, -1), 'grip', axis=u, d=((-0.6, -0.3, 0.6), (-0.35, -0.6, 0.7))[q.i]); paddle(o + u * 0.10, u, (-0.35, -1, 0.1), 0.78, '#e8412f'); return o
        if q.kind == 'hi' and not w.red:
            S = P.far; o = S + v3(0.95, -0.45, 2.36) * w.L; u = unit((0.22, -0.06, 1)); w.limb(1, S, o, (0.9, 0.1, -0.6), 'grip', axis=u, d=(-0.6, -0.3, 0.6)); paddle(o + u * 0.10, u, (0.1, -1, 0.1), 0.78, '#e8412f'); return o
        if w.red and q.kind == 'hi': return Who.rest(w, q, P, 1) if not q.laugh else w.limb(1, P.far, w.put(1, (0.0, -1.35, -1.30), P), P.dir((1, 0.3, -0.4)), d=P.dir((-1, -0.35, 0)), palm=P.dir((0, 1, 0)), curl=0.3)
        if w.red and q.kind == 'cross': return w.akimbo(q, P, 1)
        return Who.far(w, q, P, c)

    def near(w, q, P, c):
        if w.red and q.kind == 'cross': return w.shake(q, P, -1)
        if q.kind == 'walk':
            if w.red: h = w.swing(-1, q, P); w.ball(h + v3(0.10, -0.32, -0.16)); return h
            n = ('back', 'mid', 'fwd', 'mid')[q.i]; o = w.put(-1, w.SWING[n], P); u = P.dir(((-0.1, -0.45, -1), (-0.1, -0.75, -0.8), (-0.1, -1, 0.15), (-0.1, -0.75, -0.8))[q.i]); w.limb(-1, P.near, o, P.dir((-0.6, 1, -0.1)), 'grip', axis=u); paddle(o + unit(u) * 0.10, u, P.dir((-1, 0, 0)), 0.78, '#e8412f'); return o
        if q.sit: paddle(v3(-1.95, -1.55, 0.12), (-1, -0.12, 0), (0, -0.25, 1), 0.78, '#e8412f'); w.ball(v3(1.55, -2.05, 0.24))
        if q.kind == 'hi' and w.red:
            if q.laugh: return w.limb(-1, P.near, w.put(-1, (0.0, -1.35, -1.45), P), P.dir((-1, 0.3, -0.4)), d=P.dir((1, -0.35, 0)), palm=P.dir((0, 1, 0)), curl=0.3)
            o = w.high(q, P, -1, curl=0.55); w.ball(o + v3(-0.02, -0.40, 0.30)); return o
        return Who.near(w, q, P, c)


class Twins:
    REACH, K = Twin.REACH, 1.0
    def __init__(w): w.a, w.b = Twin(False), Twin(True)
    def play(w, name):
        X = 1.66
        if name[:4] == 'walk': pts = w.a.play(name, X, 0.35); w.b.play(name, -X, -0.35, shift=1); return pts
        if name == 'slip':      # one of them finds it very funny
            w.b.play('hi', X + 0.25, 0.35, turn=-0.30, face=-0.30, nod=-0.10, lean=-0.08, say=dict(gape=1.20, mw=0.36), laugh=True); return w.a.play(name, -X - 0.05, -0.30, turn=0.30, face=0.14)
        if name == 'hi': pts = w.a.play(name, X - 0.05, 0.1, turn=0.16, face=0.05); w.b.play(name, -X + 0.05, -0.1, turn=0.30, face=0.16); return pts
        j = int(name[-1]); pts = w.a.play(name, X, 0.4); w.b.play(f'cross-{1 - j}', -X, -0.4); return pts


# ---------- tent: Milo ----------

def spike(o, d, side, h, r, mat):
    """One of those down the back."""
    o, d = v3(*o), unit(d); tube([o - d * 0.08, o + d * h * 0.35, o + d * h * 0.75, o + d * h], [r, r * 0.80, r * 0.36, 0.03], mat, n=16, s=3, flat=(1, 0.42), side=unit(side), caps=(0.05, 1))


class Milo(Who):
    SKIN, GREEN, PALE, HORN, CURL = '#e9b48a', '#84d08c', '#d6f0b0', '#ff9c40', '#6b3f2c'
    COATC, EDGEC, TROUC, MITC = GREEN, '#62b070', GREEN, HORN
    K, HIP, NECK, SH = 1.0, 1.42, 3.02, (0.84, 0.03, 2.62); HIGH = (1.62, -0.55, 1.80); ARM, AR, M = (0.94, 0.92), (0.48, 0.44, 0.38), 0.60; REACH, LIFT, GAP, LR, BK, BH = 0.80, 0.44, 0.34, (0.50, 0.46, 0.38), 0.84, 0.50; HR, HC, TOP = 1.18, (0.12, 1.04), 1.62; BOB = (-0.05, 0.12, -0.05, 0.12)
    LOOK = dict(sk=Skull(jaw=0.18, cheek=0.20), iris='#7a5230', browc='#5a3322', browr=0.055, mw=0.28, mz=-0.46, nose=(0.15, 0.17, 0.14), blush=0.75, gap=0.34, size=0.245, ez=0.0)

    def coatm(w): return plush(w.GREEN, fuzz=0.8)
    trousers = coatm
    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.seat = 0.60; q.hop *= 1.55; return q
    def mood(w, q):
        m = Who.mood(w, q); m['lid'] = 36
        if q.kind == 'walk': m.update(mouth='grin')
        if q.kind == 'cross': m.update(gape=(1.75, 1.5)[q.i], brow=(0.62, 0.02), mw=0.36, lid=46)
        return m

    def cuff(w, b, u, r): Who.cuff(w, b, u, r); cord(b, u, r, '#f4584a')
    def boot(w, o, toe, up):
        k = w.BK; boot(o, toe, w.coatm(), k, up=up, h=0.5, r=0.40, fat=1.12, sole=paint('#fff0c8')); m = gloss('#fffdf2', rough=0.25)
        with at(m=basis(o, up, toe)), at(k=k):
            for x in (-0.27, 0, 0.27): tube([(x, 1.02 - abs(x) * 0.5, 0.02), (x * 1.04, 1.24 - abs(x) * 0.5, -0.03), (x * 1.06, 1.40 - abs(x) * 0.5, -0.12)], [0.13, 0.11, 0.03], m, n=10, s=3)
        snowy(o, toe, up, k, seed=float(o[0]), y=0.66, z=0.38)

    def inside(w, q): """These legs belong to the suit."""; return []
    def coat(w, q): return Coat(w, q, w.coatm(), w.coatm(), ((0.78, 0.92), (1.1, 1.10), (1.6, 1.20), (2.2, 1.10), (2.66, 0.86), (3.02, 0.56)), closed=True, folds=2, wave=0.0, waist=0.9, roll=0.10, grow=0.1)

    def dress(w, q, c):
        def oval(u, v, a, z): s, t = 2 * u - 1, 2 * v - 1; return 44 * s * math.sqrt(1 - t * t / 2), 1.76 + 0.86 * t * math.sqrt(1 - s * s / 2)
        c.patch(-44, 44, 0.9, 2.6, felt(w.PALE), up=0.07, thick=0.08, nu=26, nv=22, edge=oval)
        for z in (1.28, 1.62, 1.96, 2.28): h = 38 * math.sqrt(max(0, 1 - ((z - 1.76) / 0.86) ** 2)); c.line([(a, z - 0.05 * cos(rad(a * 2.2))) for a in np.linspace(-h, h, 9)], 0.035, yarn('#a8d480'), up=0.12)
        s = (0.30, 0.0, -0.30, 0.0)[q.i] if q.kind == 'walk' else 0.0; o = c.mid(1.42); g = w.coatm(); m = felt(w.HORN)
        T = [o + v3(0, 0.55, 0.0), o + v3(s * 0.2, 1.25, -0.28), o + v3(s * 0.7, 2.0, -0.46), o + v3(s, 2.65, -0.20), o + v3(s * 0.9, 2.95, 0.30)] if not q.sit else [o + v3(0, 0.4, 0.05), o + v3(-0.45, 1.25, -0.15), o + v3(-1.35, 1.55, -0.26), o + v3(-2.1, 1.30, -0.18), o + v3(-2.55, 0.95, 0.15)]
        tube(T, [0.92, 0.66, 0.44, 0.27, 0.10], g, n=24, s=7); Q = spline(np.array(T), 5)
        for j, r in ((4, 0.40), (8, 0.36), (12, 0.30), (16, 0.24)): d = unit(Q[j + 1] - Q[j]); n = unit(v3(0, 0, 1) + v3(0, 0.25, 0) - d * d[2]); spike(Q[j] + n * float(np.interp(j / 4, range(5), [0.92, 0.66, 0.44, 0.27, 0.10])) * 0.90, n, d, r * 1.25, r * 0.80, m)
        for z in (1.95, 2.50): n = c.out(180, z); spike(c.pt(180, z, 0.04), n + v3(0, 0, 0.35), (0, 0.2, 1), 0.50, 0.34, m)

    def hair(w, k, q):
        if q.hop: curls(k, w.CURL, hl=(46, 58, 96, 130), n=150, r=0.20, puff=0.14, up=0.10); return
        rnd = random.Random(5); m = yarn(w.CURL)      # a few of them look out
        for i, a in enumerate(np.linspace(-46, 46, 11)): q0 = k.pt(polar(41 + 9 * abs(a) / 46 + rnd.uniform(-3, 5), rad(a)), 0.07)[0]; n = unit(q0); t = np.linspace(0, TAU * 1.3, 12) + i; r = 0.15 * rnd.uniform(0.85, 1.15); M = basis(q0, n); tube(np.array([np.array(M @ Vector((cos(x) * r, sin(x) * r, 0.03 * x / 3))) for x in t]), 0.062, m, n=6, s=1)

    def hat(w, k, q):
        """The better half of a dinosaur. In units of the head."""
        g, m, wh = w.coatm(), felt(w.HORN), gloss('#fffdf6', rough=0.15, coat=0.8)
        with at((0, 0.02, q.hop), (q.cap[0] * 0.6, q.cap[1], 0)):
            def dirn(a, th): return v3(sin(th) * sin(a), -cos(th), sin(th) * cos(a))
            def f(u, v):
                a = u * TAU; c = max(0.0, cos(a)); th = lerp(rad(lerp(56, 80, (1 - cos(a)) / 2)), PI * 0.985, v); R = 1.20 + 0.05 * sin(th) - 0.10 * max(0, -cos(a)) * (1 - v); return dirn(a, th) * R + v3(0, -0.40, 0.02) * c ** 1.6 * max(0.0, 1 - v * 3.0) ** 1.3
            sheet(f, 64, 26, g, thick=0.11, closed=True); ring([f(u, 0) for u in np.linspace(0, 1, 40, endpoint=False)], 0.085, felt(w.PALE), n=10, s=2); ball((0, 1.15, 0), (0.12, 0.05, 0.12), g, n=16, m=8)
            for u in np.linspace(-0.155, 0.155, 8): p = f(u % 1, 0.0); tube([p + v3(0, 0.01, 0.02), p + v3(0, 0.0, -0.15), p + v3(0, 0.02, -0.29)], [0.105, 0.075, 0.012], wh, n=10, s=3)
            for s in (-1, 1):
                e = v3(0.44 * s, -0.56, 1.22); ball(e + v3(0, 0.07, -0.03), (0.31, 0.29, 0.29), g, n=24, m=16); ball(e + v3(0.01 * s, -0.10, 0.03), 0.235, wh, n=24, m=16); ball(e + v3(0.03, -0.30, 0.05), (0.115, 0.06, 0.125), gloss('#1a1424', rough=0.05, coat=1.0), n=16, m=10); ball(e + v3(-0.02, -0.35, 0.10), 0.034, lampglow('#ffffff', 2.0), n=8, m=6)
                p = f((0.035 * s) % 1, 0.05); ball(p + v3(0, -0.05, 0.08), (0.06, 0.05, 0.045), felt('#4f9a62'), n=12, m=8)
            for v, h in ((0.30, 0.46), (0.47, 0.52), (0.64, 0.50), (0.80, 0.44)): p = f(0.0, v); n = unit(f(0.0, v) * v3(1, 1, 1)); spike(p + n * 0.075, n, np.cross(n, (1, 0, 0)), h, 0.27, m)

    def torch(w, o, d, k=1.0):
        d = unit(d)
        with at(m=basis(o, d)), at(k=k):
            lathe([(0, -0.62), (0.17, -0.62), (0.19, -0.56), (0.17, 0.30), (0.30, 0.52), (0.31, 0.74), (0.26, 0.76)], gloss('#f0584a', rough=0.25), n=26, s=2); lathe([(0.27, 0.72), (0.32, 0.72), (0.32, 0.80), (0.24, 0.80)], gilt(), n=26); ball((0, 0, 0.74), (0.25, 0.25, 0.10), lampglow('#fff2b8', 2.2), n=20, m=10); ball((0, -0.17, 0.02), (0.07, 0.05, 0.10), gloss('#ffd45a'), n=10, m=6)

    def near(w, q, P, c):
        if q.kind == 'walk': o = w.put(-1, ((0.70, 0.30, -1.95), (0.70, -0.55, -1.85), (0.45, -1.25, -1.50), (0.70, -0.55, -1.85))[q.i], P); d = P.dir((0, -1, (-0.45, -0.25, 0.0, -0.25)[q.i])); w.limb(-1, P.near, o, P.dir((-0.7, 0.9, -0.3)), 'grip', axis=d); w.torch(o, d, 0.92); return o
        if q.kind == 'cross': return w.claw(q, P, -1)
        if q.kind == 'slip': w.torch(v3(-2.05, -1.75, 0.30), (1, -0.35, 0.0), 0.92); return Who.near(w, q, P, c)
        o = w.put(-1, (0.72, -0.75, -1.85), P); d = P.dir((-0.25, -1, -0.2)); w.limb(-1, P.near, o, P.dir((-0.8, 0.8, 0)), 'grip', axis=d); w.torch(o, d, 0.92); return o

    def far(w, q, P, c): return w.claw(q, P, 1) if q.kind == 'cross' else Who.far(w, q, P, c)

    def claw(w, q, P, s):
        """Raaah."""
        S = w.S(s, P); t = q.i == 0; o = S + P.dir(((1.30, 1.45)[s > 0] * s, -0.55, 0) if t else (0.62 * s, -1.70, 0)) * w.L + v3(0, 0, (1.25, 0.10 + 0.25 * s)[q.i]) * w.L; f = P.dir((0, -1, 0)); return w.limb(s, S, o, P.dir((s, 0.3, -0.6)), d=f * (0.45, 1.0)[q.i] + v3(0, 0, (1, 0.35)[q.i]), palm=f * (1, 0.35)[q.i] + v3(0, 0, (-0.5, -1)[q.i]), curl=0.95, thumb=0.7)


# ---------- plants: Miss Achterberg ----------

class Achterberg(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, RED = '#f6cdae', '#a9b45c', '#87923e', '#7fa4dc', '#ffcf3e', '#ffe0a0', '#d8683c'
    HIP, NECK, SH, HR, HC, TOP = 2.78, 5.86, (1.0, 0.03, 5.30), 1.18, (0.18, 1.14), 1.55; BH = 1.18
    LOOK = dict(sk=Skull(jaw=0.10, cheek=0.16), iris='#3f8a5a', browc='#b5522f', browr=0.06, mw=0.28, mz=-0.46, nose=(0.15, 0.19, 0.15), blush=0.65, lash=True, neck=0.12)
    PROF = ((1.92, 1.52), (2.5, 1.46), (3.1, 1.40), (3.75, 1.26), (4.4, 1.32), (5.0, 1.18), (5.5, 0.88), (5.86, 0.58)); CUT = dict(waist=3.7, slit=8)

    def bootm(w): return gloss(w.BOOTC, rough=0.2, coat=0.7)
    def boot(w, o, toe, up):
        k = w.BK; boot(o, toe, w.bootm(), k, up=up, h=w.BH, r=0.40, sole=paint('#fff1c0')); snowy(o, toe, up, k, seed=float(o[0]))
        with at(m=basis(o, up, toe)), at(k=k): ring(round_((0, -0.03, w.BH), 0.44, 14), 0.06, gloss('#fff1c0', rough=0.3), n=8, s=2)

    def hair(w, k, q): curls(k, w.RED, hl=(40, 62, 104, 136), n=190, r=0.215, puff=0.24, up=0.12, thick=0.40)
    def hat(w, k, q):
        o = k.pt(v3(-0.08, -0.05, 1), 0.30)[0] + v3(0, 0, q.hop * 0.75); t = v3(0.10, 0, 0.62); tube([o, o + t * 0.6 + v3(-0.07, 0, 0), o + t], [0.055, 0.045, 0.04], clay('#7cc65a'), n=10); sys_blade = plants().blade
        for s, l in ((-1, 0.62), (1, 0.70)): sys_blade(o + t * 0.96, (s * 0.95, -0.20, 0.42), l, 0.20, ('#8fd85e', '#b0e46e')[s > 0], thick=0.07, face=(0, 1, 0.6))

    def dress(w, q, c):
        e = w.edgem(); c.buttons((2.60, 3.25, 3.90, 4.55), 0.16, gloss('#8a5a34', rough=0.3), thread='#ffe6b0'); c.line([(a, 3.72) for a in range(14, 347, 18)], 0.075, yarn('#fff0d0', twist=9), up=0.10)
        for s in (-1, 1): c.pocket(56 * s, 3.25, 0.96, 0.96, w.coatm(), e, bulge=0.18); c.pocket(40 * s, 4.72, 0.60, 0.52, w.coatm(), e, bulge=0.08)
        c.hood(w.coatm(), felt('#ffeccb'), fur='#fff0d6'); ring(round_(c.mid(5.78), 0.62, 14, tilt=0.12), 0.20, jersey('#ffe08a', n1=14, n2=6), n=14, s=3, side=(0, 0, 1))

    def pot(w, o, d=0.0, k=1.0):
        """It has not been out much, and it feels the cold."""
        p = plants(); g = ('#8fd868', '#74c46a', '#aee67a')
        with at(o, (0, d, 0), k):
            p.pot((0, 0, 0), 0.62, 0.92, '#6cc0d8'); rnd = random.Random(4)
            for i in range(8): a = i / 8 * TAU + 0.3; h = 1.42 + 0.30 * (i % 3); tube([(0, 0, 0.8), (cos(a) * 0.05, sin(a) * 0.05, h)], 0.055, clay('#6fb552'), n=8); p.blade((cos(a) * 0.05, sin(a) * 0.05, h), (cos(a) * 0.9, sin(a) * 0.75, 0.55 + 0.3 * (i % 2)), 0.78, 0.26, g[i % 3], rib='#b8e890', droop=0.25, thick=0.07, face=(0.0, 0.5, 1))
            m = jersey('#f4584a', n1=10, n2=5); ring(round_((0, 0, 1.16), 0.17, 12), 0.13, m, n=12, s=3, side=(0, 0, 1)); tail([(-0.06, -0.24, 1.14), (-0.13, -0.42, 0.98), (-0.16, -0.72, 0.70), (-0.17, -0.76, 0.42)], 0.15, m, '#fff8ea', l=0.16, n=5, flat=0.45)

    def near(w, q, P, c):
        a, r = -30, 0.74; b = c.pt(a, 3.62, r) if q.kind != 'slip' else P.neck
        if q.kind == 'slip': o = P.near + v3(-1.42, -0.95, 0.35); w.limb(-1, P.near, o, (-0.5, 0.4, -1), d=(-0.35, -0.35, 0.35), palm=(0, -0.1, 1), curl=0.0, thumb=0.2); w.pot(o + v3(-0.20, -0.22, 0.34), 0.10, 0.98); return o
        p = P.at(b); s = P.dir(unit(c.pt(a, 3.72, 1) - c.pt(a, 3.72, 0))); e = P.dir(unit(c.pt(a + 6, 3.72) - c.pt(a - 6, 3.72))); w.pot(p + v3(0, 0, (0.0, 0.03)[q.i % 2]), (0.05, -0.05)[q.i % 2] if q.kind == 'walk' else 0, 0.98)
        o = p - e * 0.88 + v3(0, 0, 0.30) + s * 0.05; return w.limb(-1, P.near, o, P.dir((-1, 0.9, -0.5)), d=e + s * 0.45, palm=e * 0.6 - s * 0.4 + v3(0, 0, 0.25), curl=0.55, thumb=0.3)

    def load(w, q, P, c): pass


def fringe(k, col, hl, puff, n=34, r=0.17, seed=7):
    """Curls along the hairline, so that nobody sees where the wig begins."""
    rnd = random.Random(seed); m = yarn(col, twist=4)
    for i in range(n):
        a = (i + rnd.uniform(-0.2, 0.2)) / n * TAU - PI; q0 = k.pt(polar(hairline(a, hl) - 1, a), puff * 0.85)[0]; R = r * rnd.uniform(0.8, 1.15); t = np.linspace(0, TAU * 1.3, 12)
        with at(q0, (rnd.uniform(-0.8, 0.8), rnd.uniform(-0.8, 0.8), rnd.uniform(0, 6))): tube(np.stack([np.cos(t) * R, np.sin(t) * R, t * r * 0.15], 1), r * 0.40, m, n=6, s=1)


def plants():
    import plants as p
    return p


# ---------- leak: Mrs. Adeyemi ----------

def brolly(o, d, mat, rib, stick, R=2.42, n=8, l=4.4, seed=0.2, low=0.75, hook=(1, 0, 0)):
    """An open umbrella. Held at o, its top towards d."""
    d = unit(d); o = v3(*o); A = o + d * l
    with at(m=basis(A, d, hook)):
        def f(u, v): a = u * TAU + seed; t = v * PI / 2 * 0.86; p = abs(sin(a * n / 2)); r = R * sin(t) * (1 - 0.06 * p * v); return v3(cos(a) * r, sin(a) * r, -R * 0.80 * (1 - cos(t)) + 0.16 * p * v * v - 0.05 * p * sin(PI * v))
        sheet(f, 96, 18, mat, thick=0.055, closed=True); r_ = lambda a, v, dz=-0.06: (lambda t: v3(cos(a) * R * sin(t), sin(a) * R * sin(t), -R * 0.80 * (1 - cos(t)) + dz))(v * PI / 2 * 0.86)
        for i in range(n): a = i / n * TAU; tube([r_(a, v) for v in np.linspace(0.04, 1.0, 9)], 0.036, rib, n=6, s=2); ball(r_(a, 1.012, 0.0), 0.085, stick, n=10, m=8); tube([(0, 0, -R * 0.62), r_(a, 0.55)], 0.026, rib, n=6)
        ring([f(u, 1.0) for u in np.linspace(0, 1, 96, endpoint=False)], 0.045, rib, n=7, s=1); tube([(0, 0, -l - low), (0, 0, 0.42)], 0.075, stick, n=12); lathe([(0.10, -R * 0.62 - 0.1), (0.13, -R * 0.62), (0.10, -R * 0.62 + 0.1)], rib, n=16); ball((0, 0, 0.44), 0.09, stick, n=10, m=8)
        tube([(0, 0, -l - low + 0.02), (0, 0.02, -l - low - 0.20), (0, 0.24, -l - low - 0.42), (0, 0.50, -l - low - 0.24), (0, 0.52, -l - low - 0.02)], 0.105, stick, n=12, s=5)


def furled(o, d, mat, rib, stick, l=2.75, low=0.55, hook=(0, 0, 1)):
    """The same, closed. Held at o above its crook."""
    with at(m=basis(o, d, hook)):
        P = spline(np.array([(0.10, 0.42, 0), (0.40, 0.46, 0), (0.42, 0.75, 0), (0.33, 1.6, 0), (0.18, l, 0), (0.05, l + 0.3, 0)]), 6); a = np.linspace(0, TAU, 48, endpoint=False)
        loft([np.stack([np.cos(a + z * 0.5) * r * (1 + 0.16 * np.sin(4 * a)), np.sin(a + z * 0.5) * r * (1 + 0.16 * np.sin(4 * a)), np.full(48, z)], 1) for r, z, _ in P], mat, cap=(True, True)); tube([(0, 0, -low), (0, 0, l + 0.62)], 0.075, stick, n=12); ring(round_((0, 0, 1.25), 0.41, 16), 0.05, rib, n=8, s=2, side=(0, 0, 1))
        tube([(0, 0, -low), (0, 0.02, -low - 0.20), (0, 0.24, -low - 0.42), (0, 0.50, -low - 0.24), (0, 0.52, -low - 0.02)], 0.105, stick, n=12, s=5)


class Adeyemi(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#9c6342', '#ffdb55', '#f2bb2e', '#9a86cc', '#ffcd38', '#ee7a5c'
    HIP, NECK, SH, HR, HC, TOP = 2.76, 5.95, (1.02, 0.03, 5.38), 1.20, (0.18, 1.12), 1.48; BH = 1.18
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.09), size=0.235, gap=0.34, browc='#f4efe8', browr=0.07, mz=-0.50, mw=0.27, nose=(0.22, 0.24, 0.19), blush=0.55, lips='#b8483f', lash=True, neck=0.08)
    PROF = ((1.70, 1.74), (2.3, 1.62), (3.0, 1.50), (3.7, 1.40), (4.5, 1.38), (5.1, 1.20), (5.55, 0.92), (5.95, 0.62)); CUT = dict(waist=4.2, slit=9, folds=7, wave=0.085)

    def coatm(w): return oilskin(w.COATC)
    def edgem(w): return oilskin(w.EDGEC)
    bootm, boot = Achterberg.bootm, Achterberg.boot
    def hair(w, k, q): curls(k, '#f8f4ee', hl=(50, 64, 100, 128), n=120, r=0.19, puff=0.26, seed=4); fringe(k, '#f8f4ee', (50, 64, 100, 128), 0.26)
    def hat(w, k, q):
        with at((0, 0.35 * q.hop, 1.95 * q.hop), (-0.15 * q.hop, 0.2 * q.hop, 0)): specs(k, '#ffc52e', r=0.32, gap=0.345, tint='#ffffff' if q.hop else None, wire=0.055, z=0.08)
        for s in (-1, 1): ball((1.03 * s, -0.02, -0.40), 0.10, gloss('#2f9aa0'), n=14, m=10)

    def dress(w, q, c):
        c.buttons((2.35, 3.05, 3.75, 4.45), 0.17, gloss('#3fa9b0', rough=0.2), thread=None)
        for s in (-1, 1): c.pocket(56 * s, 3.15, 0.98, 0.92, w.coatm(), w.edgem(), bulge=0.16)
        c.lapels(w.edgem(), 4.75, 5.72, a=(4, 20, 34)); c.patch(-172, 172, 4.62, 4.80, w.edgem(), up=0.10, thick=0.06, nu=60, nv=5)
        j = jersey('#ee6e50', n1=16, n2=6); ring(round_(c.mid(5.92), 0.70, 16, tilt=0.12), 0.24, j, n=16, s=3, side=(0, 0, 1)); ring(round_(c.mid(5.66), 0.80, 16, tilt=0.14), 0.22, j, n=16, s=3, side=(0, 0, 1))

    def mats(w): return oilskin('#ffd23c', rough=0.36), clay('#e8a832', rough=0.4, sss=0), wood('#a8683e')

    def near(w, q, P, c):
        if q.kind in ('walk', 'hi'):
            o = P.at((-1.45, -1.32, 4.10 + (0, 0.05)[q.i % 2])); d = v3(-0.42, 0.80, 0.80 + (0, 0.05)[q.i % 2]) if q.kind == 'walk' else v3(-0.30, 0.80, 0.80); w.limb(-1, P.near, o, P.dir((-1, 0.3, -0.8)), 'grip', axis=d, d=P.dir((0.10, -1, 0.75))); brolly(o, d, *w.mats(), hook=P.dir((0, -1, 0)), l=6.0, R=2.62); return o
        if q.kind == 'slip': brolly(v3(-4.0, 0.4, 2.35), (-0.30, 0.85, -0.42), *w.mats(), l=2.3, R=2.1); return Who.near(w, q, P, c)
        return Who.near(w, q, P, c)

    def far(w, q, P, c):
        if q.kind != 'cross': return Who.far(w, q, P, c)
        S = P.far; o = S + (v3(1.10, -0.50, 1.40) if q.i == 0 else v3(1.05, -1.22, -0.35)) * w.L; u = unit((0.30, -0.12, 1) if q.i == 0 else (0.92, -0.25, 0.52)); w.limb(1, S, o, (0.8, 0.1, -1), 'grip', axis=u, d=((-0.6, -0.3, 0.6), (-0.35, -0.6, 0.7))[q.i]); furled(o, u, *w.mats()); return o


# ---------- shower: Big Anselm ----------

def duckling(o, turn=0.0, k=1.0, nod=0.0):
    """Rubber. Comes along everywhere."""
    y, b = gloss('#ffd630', rough=0.25, coat=0.5), gloss('#ff8a34', rough=0.3)
    with at(o, (0, 0, turn), k):       # the bill looks to -Y
        ball((0, 0.05, 0.0), (0.56, 0.72, 0.46), y, n=26, m=18); tube([(0, 0.55, 0.12), (0, 0.86, 0.42)], [0.26, 0.05], y, n=14)
        with at((0, -0.26, 0.70), (nod, 0, 0)):
            ball((0, 0, 0), 0.46, y, n=28, m=20); ball((0, -0.50, -0.06), (0.22, 0.26, 0.07), b, n=18, m=10); ball((0, -0.46, -0.14), (0.17, 0.20, 0.06), b, n=16, m=8); tube([(0, 0.05, 0.42), (0.02, 0.16, 0.60)], [0.10, 0.03], y, n=10)
            for s in (-1, 1): ball((0.21 * s, -0.36, 0.14), (0.115, 0.08, 0.13), gloss('#ffffff'), n=14, m=10); ball((0.22 * s, -0.43, 0.14), (0.06, 0.04, 0.075), gloss('#1a1424', rough=0.05), n=12, m=8)


class Anselm(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, HAIR = '#f0b594', '#aedcf4', '#7fbce0', '#8a90d4', '#f08048', '#ff8f7a', '#8a4a32'
    HIP, NECK, SH = 2.72, 6.02, (1.36, 0.03, 5.32); GIRTH, ARM, AR, M = 1.42, (1.58, 1.52), (0.68, 0.62, 0.50), 0.82; GAP, LR, BK, REACH = 0.52, (0.64, 0.56, 0.42), 1.06, 1.08; HR, HC, TOP = 1.34, (0.20, 1.22), 1.50; LEAN = -0.03
    LOOK = dict(sk=Skull(jaw=0.05, cheek=0.13), browc=HAIR, browr=0.075, mw=0.30, mz=-0.60, nose=(0.24, 0.28, 0.22), nz=-0.08, blush=0.75, shadow='#d99a84', neck=0.1)
    PROF = ((1.72, 1.92), (2.3, 2.10), (3.1, 2.14), (4.0, 2.02), (4.8, 1.72), (5.4, 1.30), (5.75, 0.98), (6.02, 0.70)); CUT = dict(waist=2.4, slit=3, lap=6, folds=3, wave=0.02, quilt=(1.16, 0.18), slitsit=3, flat=0.94, ride=0.75)

    def coatm(w): return loden(w.COATC, scale=0.8)
    def sleeve(w, a, b, hint): return puffs(a, b, hint, w.coatm(), w.ARM, w.AR, n=5)
    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind in ('hi', 'cross'): m.update(mw=0.36, mz=-0.56)
        return m

    def hair(w, k, q):
        o = q.kind in ('hi', 'cross'); moustache(k, w.HAIR, w=0.62, drop=0.05 - 0.10 * o, z=-0.29 + 0.05 * o, r=0.10, curl=0.16); tufts(k, w.HAIR, r=0.20)
        if q.hop: t = np.linspace(0, 1, 8); [tube([k.pt(polar(8, i * 2.1), 0.0)[0] + v3(sin(x * 5 + i * 2.1) * 0.10 * x, cos(x * 5 + i * 2.1) * 0.10 * x, x * 0.42) for x in t], [0.06, 0.055, 0.02], yarn(w.HAIR), n=7, s=1) for i in range(3)]

    def hat(w, k, q):
        """For rain, snow and the bathroom."""
        m = cloth('#fffafc', '#ff9db8', 'dots', (9, 3.0), wrinkle=1.0, duty=0.42)
        c = q.kind == 'cross'
        with at((0, 0.07, 0.40 + q.hop + 0.04 * c), (-0.23 + q.cap[0] * (1 + 0.5 * c), q.cap[1], 0)):
            a = np.linspace(0, TAU, 90, endpoint=False); P = spline(np.array([(1.03, -0.02), (1.08, 0.10), (1.26, 0.34), (1.30, 0.62), (1.12, 0.94), (0.70, 1.13), (0.02, 1.18)]), 5); loft([np.stack([np.sin(a) * r * (1 + 0.035 * np.sin(a * 15) * clamp(1.3 - z)), -np.cos(a) * r * (1 + 0.035 * np.sin(a * 15) * clamp(1.3 - z)), np.full(90, z)], 1) for r, z in P], m, cap=(False, True), vs=P[:, 1])
            sheet(lambda u, v: (lambda t, r: v3(sin(t) * r, -cos(t) * r, 0.02 - 0.20 * v + 0.07 * v * sin(t * 20)))(u * TAU, 1.05 + 0.20 * v + 0.05 * v * sin(u * TAU * 20 + 1)), 150, 6, felt('#ffb0c6'), thick=0.05, closed=True); ring(round_((0, 0, 0.04), 1.075, 24), 0.05, gloss('#ff86a8', rough=0.3), n=8, s=2, side=(0, 0, 1))

    def dress(w, q, c):
        tube([c.pt(-2, z, 0.14) for z in np.linspace(2.7 if q.sit else 1.80, 5.3, 16)], 0.06, gloss('#fff3dc'), n=8, s=2)
        for s in (-1, 1): c.pocket(56 * s, 2.68, 1.10, 0.74, w.coatm(), w.edgem(), bulge=0.16)
        c.pocket(-46, 4.52, 0.98, 0.72, w.coatm(), w.edgem(), bulge=0.24, flap=False)
        m = jersey('#fffaf0', '#f4766a', n1=22, n2=9, stripe=0.62, duty=0.45); scarf(c.mid(5.98), 1.00, m, w=0.40, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); d = 0.16 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(16, 5.75, 0.46), c.pt(20, 5.2, 0.38), c.pt(21 + 20 * d, 4.4, 0.26), c.pt(22 + 40 * d, 3.45, 0.22)], 0.52, m, '#fffaf0', n=11); tail([c.pt(-14, 5.72, 0.44), c.pt(-17, 5.2, 0.36), c.pt(-17 + 20 * d, 4.6, 0.26), c.pt(-17 + 40 * d, 4.0, 0.22)], 0.48, m, '#fffaf0', n=11)
        a = -46; duckling(c.pt(a, 4.62, 0.26), rad(a) * 0.45, 0.76)


# ---------- tap: Lou ----------

def tap():
    import tap as t
    return t


class Lou(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC = '#bd8058', '#f2664f', '#765a90', '#a694d8', '#665380', '#fff2de'
    HIP, NECK, SH = 3.06, 5.98, (0.90, 0.03, 5.44); GIRTH, ARM, AR, M = 0.84, (1.50, 1.44), (0.46, 0.41, 0.34), 0.66; REACH, LIFT, LR, BK, BH = 1.12, 0.95, (0.42, 0.36, 0.28), 0.92, 0.42; HR, HC, TOP = 1.24, (0.16, 1.20), 1.52; BOB = (-0.08, 0.18, -0.08, 0.18); LEAN = -0.05
    LOOK = dict(sk=Skull(jaw=0.16, cheek=0.06, long=1.03), browc='#24121f', browr=0.062, mw=0.30, mz=-0.46, nose=(0.19, 0.23, 0.18), blush=0.55, neck=0.30)
    PROF = ((2.30, 1.48), (2.9, 1.32), (3.5, 1.08), (3.95, 1.00), (4.6, 1.08), (5.15, 1.0), (5.6, 0.76), (5.98, 0.48)); CUT = dict(waist=3.9, slit=16, lap=8, folds=7, wave=0.075)

    def trousers(w): return cloth(w.TROUC, '#b6a4e0', 'stripes', (9, 1), duty=0.3, wrinkle=0.8)
    def boot(w, o, toe, up): k = w.BK; boot(o, toe, gloss(w.BOOTC, rough=0.25, coat=0.6), k, up=up, h=w.BH, r=0.30, shaft=False, sole=paint('#c89058')); tap().spats(o, toe, up, k * 1.04, felt('#fffaf0'), gloss('#665380')); snowy(o, toe, up, k * 0.8, seed=float(o[0]), y=1.12, z=0.34)
    def hair(w, k, q): comb(k, '#43293c', hl=(48, 54, 88, 120), crown=(0.3, 0, 1), n=50, r=0.085, lift=0.05 if q.off or q.hop else 0.0, rough=0.02 if q.off or q.hop else 0.0)
    def bowl(w, dz=0.0, tx=0.0, ty=0.0):
        """The one from the window, a little lighter: out here it is seen against the evening."""
        with at((0, 0.02, 0.44 + dz), (-0.14 + tx, ty, 0)):
            lathe([(1.02, 0.02), (1.30, -0.02), (1.47, 0.05), (1.53, 0.15), (1.49, 0.18), (1.40, 0.10), (1.10, 0.07), (1.05, 0.12), (1.03, 0.36), (0.96, 0.66), (0.74, 0.93), (0.38, 1.05), (0.0, 1.07)], felt('#6d5096', sheen=0.8), n=52, s=2)
            lathe([(1.045, 0.10), (1.075, 0.12), (1.06, 0.34), (1.03, 0.36)], felt('#e8503a', sheen=0.6), n=48); lathe([(1.0, 0.03), (0.92, 0.5), (0.6, 0.82), (0, 0.9)], felt('#3a2a4a'), n=30)
    def hat(w, k, q):
        if not q.off: w.bowl(dz=q.hop + 0.02, tx=q.cap[0] - 0.02, ty=q.cap[1] - 0.10)
    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.off = q.kind == 'hi'; q.tilt += (0.05 if q.kind == 'walk' and q.i % 2 == 0 else 0); return q
    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind == 'walk': m.update(brow=(-0.55, 0.14), mouth='grin')
        return m

    def dress(w, q, c):
        v = velvet('#83629e'); c.buttons((3.35, 3.95, 4.50), 0.15, gloss('#664a80', rough=0.25), thread='#ffd0c0'); c.lapels(v, 4.45, 5.72, a=(3, 18, 36), up=0.12); ring(round_(c.mid(5.90) + v3(0, 0.06, 0), 0.62, 14, tilt=0.16), 0.17, v, n=12, s=3, side=(0, 0, 1))
        for s in (-1, 1): c.patch(52 * s - 18, 52 * s + 18, 3.22, 3.42, v, up=0.12, bulge=0.05, nv=5)
        g = c.pt(-36, 4.78, 0.16)       # a flower for the buttonhole
        flower(g, c.out(-36, 4.78), 0.22, '#fffaf0', '#ffd45a', n=6)

    def cane(w, o, d, k=1.0):
        d = unit(d); o = v3(*o); g = gloss('#5a3f5e', rough=0.2, coat=0.8); br = metal('#ffd25a', rough=0.2); tube([o - d * 0.45, o + d * 2.95 * k], 0.075, g, n=12); tube([o + d * 2.80 * k, o + d * 3.06 * k], 0.095, br, n=12); ball(o - d * 0.56, 0.20, br, n=18, m=12)

    def near(w, q, P, c):
        if q.kind == 'walk':
            o = w.put(-1, ((0.95, 0.75, -1.85), (1.05, -0.45, -1.95), (0.55, -1.75, -1.05), (1.05, -0.60, -1.85))[q.i], P); d = P.dir(((-0.25, 0.75, -0.55), (-0.15, -0.35, -1), (-0.1, -1.0, 0.35), (-0.15, 0.35, -1))[q.i]); w.limb(-1, P.near, o, P.dir((-0.7, 1, -0.1)), 'grip', axis=-d, d=P.dir((0.3, -1, -0.6))); w.cane(o, d, (0.92, 0.86, 0.92, 0.86)[q.i]); return o
        if q.kind == 'slip': w.cane(v3(-3.4, -1.6, 0.16), (1, -0.18, 0), 0.9); return Who.near(w, q, P, c)
        o = P.at((-1.95, -0.55, 3.12)); d = v3(-0.12, -0.06, -1); w.limb(-1, P.near, o, P.dir((-0.8, 0.8, 0)), 'grip', axis=-d, d=P.dir((0.5, -1, -0.4))); w.cane(o, d, 0.99); return o

    def far(w, q, P, c):
        if q.kind == 'walk': n = ((0.90, -1.35, -0.35), (1.25, -0.30, -0.95), (1.15, 0.75, -1.35), (1.25, -0.30, -0.95))[q.i]; return w.limb(1, P.far, w.put(1, n, P), P.dir((0.5, 0.8, -0.6)), d=P.dir((0.9, -0.5, 0.35)), palm=(0, -0.2, -1), curl=0.1, thumb=0.3)
        if q.kind != 'hi': return Who.far(w, q, P, c)
        o = P.neck + v3(1.80, -0.40, 1.92); h = w.limb(1, P.far, o, (0.9, 0.1, -0.6), d=(0.05, -0.15, 1), palm=(-0.4, -1, 0), curl=0.75, thumb=0.9)
        with at(o + v3(0.02, -0.40, 0.55), (0.16, 0.38, 0.12), w.HR): w.bowl(dz=-0.44)
        return h


@cached
def velvet(hexs):
    n = Nodes('velvet'); a = n.noise(n.loc(), 5.0, 3, 0.6); c = lin(hexs); n.set(color=n.blend(n.ramp(a, [(0.35, '#000000'), (0.7, '#ffffff')]), tuple(x * 0.75 for x in c[:3]) + (1.0,), c), rough=0.75, sheen=1.0, sheenr=0.25, sheenc=lin(mix(hexs, '#ffffff', 0.45)), spec=0.15, normal=n.bump(a, 0.04, 0.4)); return n.m


# ---------- gramophone: Mr. and Mrs. Okonkwo ----------

def trilby(mat, band, feather, hop=0.0, rot=(0, 0, 0), seat=0.42):
    """His good one. In units of the head."""
    with at((0, 0.03, seat + hop), (-0.10 + rot[0], rot[1], rot[2])):
        a = np.linspace(0, TAU, 64, endpoint=False); s, c = np.sin(a), -np.cos(a); R, vs = [], []; L = 0.0
        P = spline(np.array([(1.00, 0.02), (1.28, -0.02), (1.50, 0.04), (1.56, 0.13), (1.48, 0.15), (1.22, 0.07), (1.06, 0.10), (1.03, 0.22), (0.98, 0.50), (0.90, 0.78), (0.74, 0.92), (0.42, 0.88), (0.02, 0.80)]), 4)
        for i, (p, z) in enumerate(P):
            f = np.clip(-c, 0, 1); pin = 1 - 0.20 * f ** 2 * clamp((z - 0.35) / 0.5) * np.abs(s) * 1.5; brim = 0.10 * (p > 1.10) * (np.abs(s) ** 2 - f * 0.9); R.append(np.stack([s * p * pin, c * p * 1.04, z + brim * clamp((p - 1.1) / 0.4)], 1)); L += 0 if i == 0 else float(np.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); vs.append(L)
        loft(R, mat, cap=(False, True), vs=vs); lathe([(1.045, 0.12), (1.085, 0.13), (1.055, 0.36), (1.02, 0.37)], band, n=44)
        with at((-0.86, -0.62, 0.22), (0.15, -0.42, 0)):
            tube([(0, 0, 0), (0, 0.10, 0.55), (0, 0.32, 1.12)], [0.03, 0.03, 0.015], clay('#fff3dc'), n=7); sheet(lambda u, v: v3(0.0, (u - 0.5) * 0.44 * sin(PI * clamp(v * 0.9 + 0.08)) ** 0.7 + 0.32 * v * v - 0.02, 0.10 + 1.08 * v), 8, 14, feather, thick=0.05)


class Mister(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, WHITE = '#a86c4e', '#b98a68', '#8a5a48', '#8f7ab4', '#8a5a44', '#e8574a', '#f8f4ec'
    K, HIP, NECK, SH = 1.04, 2.74, 5.82, (0.98, 0.03, 5.26); HR, HC, TOP = 1.13, (0.20, 1.12), 1.40; LEAN = 0.09; REACH, LIFT = 0.98, 0.38
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.06), browc='#ffffff', browr=0.075, mw=0.23, mz=-0.55, nose=(0.23, 0.26, 0.21), blush=0.55, neck=0.12)
    PROF = ((1.74, 1.58), (2.4, 1.47), (3.1, 1.40), (3.9, 1.32), (4.6, 1.26), (5.1, 1.10), (5.5, 0.84), (5.82, 0.56))

    def coatm(w): return cloth('#c49474', '#9a6a54', 'check', (20, 2.9), wrinkle=0.7, duty=0.22)
    def sleevem(w): return cloth('#c49474', '#9a6a54', 'check', (9, 3.2), wrinkle=0.7, duty=0.22)
    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.off = q.kind == 'hi'; q.hop *= 1.15; return q
    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind in ('hi', 'cross'): m.update(mw=0.30, mz=-0.52)
        return m
    def hair(w, k, q): o = 0.10 * (q.kind in ('hi', 'cross')); f = q.off or q.hop; comb(k, w.WHITE, hl=(46, 50, 92, 126), crown=(0, 0.45, 1), n=50, r=0.085, lift=0.06 if f else 0.0, rough=0.02 if f else 0.0); moustache(k, w.WHITE, w=0.44, drop=0.05 - o, z=-0.29 + o * 0.5, r=0.085, curl=0.05)
    def hatm(w): return felt('#a47a58', sheen=0.6), felt('#e8574a'), felt('#3fa9b0')
    def hat(w, k, q):
        if not q.off: trilby(*w.hatm(), hop=q.hop, rot=q.cap)
    def dress(w, q, c):
        c.buttons((2.70, 3.35, 4.0, 4.62), 0.18, gloss('#7a4a3a', rough=0.3)); c.lapels(w.edgem(), 4.55, 5.62)
        for s in (-1, 1): c.pocket(57 * s, 3.15, 0.90, 0.80, w.coatm(), w.edgem())
        m = jersey('#ee5a4c', n1=14, n2=6); scarf(c.mid(5.74), 0.74, m, w=0.30, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); tail([c.pt(-9, 5.55, 0.38), c.pt(-11, 5.1, 0.28), c.pt(-12, 4.5, 0.22), c.pt(-12, 4.0, 0.22)], 0.32, m, '#ee5a4c')

    def near(w, q, P, c):
        """The arm that is meant for her."""
        if q.sit: return w.limb(-1, P.near, (-3.62, 0.67, 3.60), (0.2, 1, 0.3), d=(-0.50, -0.80, -0.22), palm=(0, 0.2, -1), curl=0.5, thumb=0.3)
        o = P.at((-0.52, -1.62, 3.72)); h = w.limb(-1, P.near, o, P.dir((-1, 0.5, -0.6)), d=P.dir((0.9, -0.25, 0.25)), palm=P.dir((0.2, 1, 0)), curl=0.45); w.arm = np.array(at.stack[-1] @ Vector([float(x) for x in lerp(P.at((-1.50, -0.95, 3.74)), o, 0.35)])); return h

    def far(w, q, P, c):
        if q.kind != 'hi': return Who.far(w, q, P, c)
        o = P.neck + v3(1.74, -0.40, 1.80); h = w.limb(1, P.far, o, (0.9, 0.1, -0.6), d=(0.05, -0.15, 1), palm=(-0.4, -1, 0), curl=0.75, thumb=0.9)
        with at(o + v3(0.02, -0.42, 0.56), (0.18, 0.36, 0.10), w.HR): trilby(*w.hatm(), seat=0.0)
        return h


class Missis(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, WHITE = '#98603f', '#ffd458', '#f4ead8', '#fbe8cf', '#e2503f', '#e8574a', '#f0ebe4'
    K, HIP, NECK, SH = 1.03, 2.60, 5.32, (0.98, 0.03, 4.78); ARM = (1.32, 1.26); HR, HC, TOP = 1.07, (0.20, 1.08), 1.42; LEAN = 0.09; REACH, LIFT, LR = 0.98, 0.36, (0.42, 0.37, 0.32); BH = 0.80; TUCK = 1.04
    LOOK = dict(sk=Skull(jaw=0.20, cheek=0.10), browc='#d8d0c8', browr=0.05, mw=0.25, mz=-0.46, nose=(0.17, 0.20, 0.16), blush=0.65, lash=True, lips='#d23a44', neck=0.10)
    PROF = ((1.46, 1.72), (2.0, 1.58), (2.7, 1.44), (3.35, 1.24), (3.9, 1.26), (4.5, 1.16), (4.95, 0.88), (5.32, 0.56)); CUT = dict(waist=3.3, slit=7, wave=0.075, folds=9)
    hold = None

    def coatm(w): return cloth('#ffd052', '#fffaf0', 'dots', (11, 1.95), duty=0.50, wrinkle=0.7)
    def sleevem(w): return cloth('#ffd052', '#fffaf0', 'dots', (5, 1.95), duty=0.50, wrinkle=0.7)
    def edgem(w): return felt('#f0b83c')
    def hair(w, k, q): comb(k, w.WHITE, hl=(48, 58, 94, 126), crown=(0, 0.35, 1), n=52, r=0.085, lift=0.09); bun(k, w.WHITE, c=(0, 0.42, 1.08), r=0.44)
    def hat(w, k, q):
        up = v3(0, 0, 0.62 * q.hop)
        with at(m=basis(k.pt(polar(47, 0.92), 0.10)[0] + up, polar(47, 0.92))):
            for i in range(6): a = i / 6 * TAU; ball((cos(a) * 0.19, sin(a) * 0.19, 0.03), (0.15, 0.15, 0.08), felt('#f04a3e'), n=14, m=10)
            ball((0, 0, 0.09), 0.10, felt('#ffd24a'), n=12, m=8)
        for s in (-1, 1): ball((1.02 * s, 0.02, -0.36), 0.085, gloss('#fff6ea'), n=12, m=8)
    def coat(w, q):
        if q.sit: w.lap(q, loden('#d8584c'), felt('#fff3dc'), end=-1.40)
        return Who.coat(w, q)
    def dress(w, q, c):
        c.buttons((2.30, 2.92, 4.0, 4.5), 0.17, gloss('#f04a3e', rough=0.25)); c.line([(a, 3.40) for a in range(0, 361, 15)], 0.15, felt('#ec5446'), up=0.05, flat=(1, 0.4)); box(c.pt(-2, 3.40, 0.18), (0.34, 0.10, 0.34), gilt(), bev=0.04)
        fleece([c.pt(x, 5.32 - z, 0.12) for x, z in ((-10, 0.66), (-22, 0.44), (-60, 0.24), (-120, 0.18), (180, 0.18), (120, 0.18), (60, 0.24), (22, 0.44), (10, 0.66))], 0.22, '#fff4e0', dens=30, R=0.085, th=0.046)

    def far(w, q, P, c):
        """In the crook of his arm."""
        if q.sit: return w.limb(1, P.far, P.far + v3(1.22, -0.92, -0.62), (0.2, -0.3, -1), d=(0.85, -0.05, 0.25), palm=(0.1, 1, 0), curl=0.3, thumb=0.4)
        if w.hold is None: return Who.far(w, q, P, c)
        o = np.array(at.stack[-1].inverted() @ Vector([float(x) for x in w.hold])) + v3(-0.10, -0.62, 0.36); return w.limb(1, P.far, o, (0.2, 0.7, -1), d=(0.75, -0.15, -0.25), palm=(0.1, 0.9, -0.5), curl=0.55, thumb=0.4)
    def near(w, q, P, c):
        if q.kind == 'hi': return w.high(q, P, -1)
        if q.kind == 'cross': return w.shake(q, P, -1, how='point')
        return Who.near(w, q, P, c)


class Okonkwos:
    REACH, K = Mister.REACH, Mister.K
    def __init__(w): w.he, w.she = Mister(), Missis()
    def play(w, name):
        if name == 'slip': w.she.hold = None; w.she.play(name, -1.52, -0.25, turn=0.22, face=0.42, roll=0.05); return w.he.play(name, 1.52, 0.15, turn=0.34, face=-0.12, roll=0.05)
        a, b, k = {'walk': ((1.22, 0.95), (-1.22, -0.95), {}), 'hi': ((1.50, 0.15), (-1.42, -0.10), dict(turn=0.12, face=0.02)), 'cross': ((1.30, 0.90), (-1.30, -0.80), {})}[name.split('-')[0]]
        pts = w.he.play(name, *a, **k); w.she.hold = w.he.arm; w.she.play(name, *b, **k); return pts


# ---------- cradle: Sam, Noor and June ----------

def pram(spin=0.0, tilt=0.0):
    """High, old and beautifully sprung. It drives to +X; the ground is z = 0, the middle x = 0."""
    cr, pk, dp, me = clay('#fff0d6', rough=0.42, sss=0, lumps=0.5), loden('#ffb3c2'), felt('#f2849c'), metal('#e8dcc8', rough=0.25); rim_, ty = gloss('#fff6e4', rough=0.25), clay('#8d84b8', rough=0.6, sss=0)
    for x, r in ((-1.18, 0.98), (1.22, 0.98)):
        for y in (-0.86, 0.86):
            with at((x, y, r), (0, spin + (0.3 if x > 0 else 0), 0)):
                a = np.linspace(0, TAU, 30, endpoint=False); ring(np.stack([np.cos(a) * (r - 0.09), 0 * a, np.sin(a) * (r - 0.09)], 1), 0.095, ty, n=10, s=2, side=(0, 1, 0)); ring(np.stack([np.cos(a) * (r - 0.20), 0 * a, np.sin(a) * (r - 0.20)], 1), 0.05, rim_, n=8, s=2, side=(0, 1, 0))
                for i in range(10): b = i / 10 * TAU; tube([(cos(b) * 0.10, 0, sin(b) * 0.10), (cos(b) * (r - 0.20), 0, sin(b) * (r - 0.20))], 0.024, rim_, n=6)
                ball((0, 0, 0), (0.17, 0.15, 0.17), gilt(), n=18, m=12)
        tube([(x, -0.86, r), (x, 0.86, r)], 0.055, me, n=10)
    with at((0, 0, 1.0), (0, tilt, 0)), at((0, 0, -1.0)):
        for y in (-0.62, 0.62):
            tube([(-1.18, y, 0.98), (-0.4, y, 1.18), (0.4, y, 1.18), (1.22, y, 0.98)], 0.06, me, n=10, s=6)
            for s in (-1, 1): tube([(0.35 * s, y, 1.17), (1.15 * s, y, 1.40), (1.62 * s, y, 1.95), (1.50 * s, y, 2.50), (1.22 * s, y, 2.55)], 0.065, me, n=10, s=6)
        a = np.linspace(0, TAU, 56, endpoint=False); c, s = np.cos(a), np.sin(a); p = 2.6; m = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p); lift = lambda t: 0.30 * (np.abs(c * m) ** 2.2) * t
        P = spline(np.array([(1.62, 0.30, 0.20), (1.66, 0.78, 0.46), (1.86, 1.18, 0.70), (2.30, 1.52, 0.88), (2.82, 1.70, 0.97), (3.22, 1.76, 1.00)]), 5); g = lambda z, hx, hy, k=1.0: np.stack([c * m * hx * k, s * m * hy * k, z + lift(clamp((z - 1.7) / 1.5))], 1)
        loft([g(*q) for q in P], cr, cap=(True, False)); Q = lambda z, k=1.0: g(z, float(np.interp(z, P[:, 0], P[:, 1])), float(np.interp(z, P[:, 0], P[:, 2])), k)
        ring(Q(3.22)[::2], 0.10, pk, n=10, s=2, side=(0, 0, 1)); ring(Q(2.05, 1.02)[::2], 0.05, dp, n=8, s=2, side=(0, 0, 1)); loft([Q(2.62, 1.012), Q(2.74, 1.012), Q(2.86, 1.012)], pk); loft([Q(3.12, 0.96), Q(3.16, 0.6), Q(3.18, 0.05)], plush('#fff6e6'))
        heart((-0.35, -0.955, 2.36), (0, -1, 0.15), 0.27, dp)
        # the hood
        o = v3(0.42, 0, 3.24); R = lambda y: 1.52 * max(0.0, 1 - abs(y) ** 3.2) ** 0.34
        def f(u, v): y = 2 * v - 1; b = lerp(-0.16, 2.02, u); r = R(y) * (1 + 0.055 * abs(sin(b * 3.6 + 0.6))); return o + v3(cos(b) * r, y * 1.02, sin(b) * r + 0.06 * (1 - u))
        sheet(f, 48, 34, pk, thick=0.08)
        for u in (0.02, 0.27, 0.52, 0.77): tube([f(u, v) * v3(1, 1, 1) + v3(0, 0, 0.02) for v in np.linspace(0.02, 0.98, 25)], 0.045, dp, n=8, s=2)
        fleece([f(1.0, v) for v in np.linspace(0.16, 0.84, 13)], 0.12, '#fff8ec', dens=30, R=0.07, th=0.04)
        # the handle
        for y in (-0.72, 0.72): tube([(-1.50, y, 2.70), (-2.05, y, 3.05), (-2.55, y, 3.65), (-2.95, y, 3.90)], 0.06, me, n=10, s=6)
        tube([(-2.95, -0.90, 3.90), (-2.95, 0.90, 3.90)], 0.11, dp, n=12); [ball((-2.95, y, 3.90), 0.13, gilt(), n=12, m=8) for y in (-0.92, 0.92)]


def june(o, rot=(0, 0, 0), mood='wide', up=0.0, look=(0.0, 0.1)):
    """Nine months, and the only one who has slept."""
    SKIN, INK = '#e2ab84', '#33213f'; suit = plush('#fff2dc', fuzz=0.8); wo = jersey('#7fcbe0', n1=30, n2=7)
    with at(o, rot):
        ball((0, 0.05, -1.05), (0.66, 0.52, 0.72), suit, n=26, m=18); bow((0, -0.50, -0.80), 0.24, felt('#ff8fa8'))
        for s in (-1, 1):
            if up: b = v3(*((-1.16, -0.62, -0.50 + 0.56 * up) if s < 0 else (1.00, -1.10, -0.56 + 0.56 * up))); arm((0.46 * s, -0.22, -0.82), b, (0.6 * s, -0.3, -1), suit, SKIN, l=(0.66, 0.62), r=(0.24, 0.22, 0.19), hands=False); ball(b + v3(0.06 * s, -0.03, 0.10), 0.22, wo, n=16, m=12)
            else: b = v3(0.50 * s, -0.78, -0.82); arm((0.48 * s, -0.05, -0.80), b, (0.4 * s, 0.2, -1), suit, SKIN, l=(0.42, 0.42), r=(0.24, 0.22, 0.19), hands=False); ball(b + v3(0, -0.08, 0.02), 0.19, wo, n=16, m=12)
        def hat(k):
            with at((0, 0.02, 0.0)):
                f = lambda u, v: (lambda a, t: v3(sin(a) * sin(t) * 1.13, -cos(a) * sin(t) * 1.12, cos(t) * 1.13))(u * TAU, lerp(0.02, rad(66 + 34 * (1 - cos(u * TAU)) / 2), v)); sheet(f, 60, 20, wo, thick=0.10, closed=True, vs=np.linspace(0, 1.6, 20)); ring([f(u, 1.0) for u in np.linspace(0, 1, 32, endpoint=False)], 0.10, jersey('#fff6e4', n1=6, n2=8), n=10, s=2)
                for s in (-1, 1): ball((0.62 * s, 0, 1.12), 0.26, plush('#fff6e4'), n=18, m=12); ball((0.62 * s, 0, 1.12), 0.24, wo, n=12, m=8)
            if mood == 'laugh': ball(k.on(0.06, -0.405, 0.045), (0.060, 0.035, 0.075), gloss('#fffdf6', rough=0.2), n=12, m=8)      # the first tooth
        def hair(k): tube([(0, -0.86, 0.52), (0.08, -1.10, 0.66), (0.24, -1.10, 0.60), (0.20, -1.06, 0.46), (0.08, -1.08, 0.48)], [0.07, 0.07, 0.065, 0.05, 0.025], yarn(INK), n=7, s=5)
        e = dict(eyes='wide', size=0.265, mouth='laugh', mw=0.27, gape=0.95) if mood == 'laugh' else dict(eyes='wide', size=0.27, mouth='smile' if mood == 'wide' else 'o', mw=0.17, gape=0.3)
        head((0, -0.10, 0), 0.82, SKIN, sk=Skull(jaw=0.02, cheek=0.20, long=0.96), look=look, gap=0.35, ez=0.0, brow=(-0.3, 0.12), browc=INK, browr=0.04, mz=-0.42, nose=0.12, nz=-0.17, blush=0.85, lash=True, teeth=False, hair=hair, extra=hat, **e)


class Parent(Who):
    """Has not slept, but it was worth it."""
    LEAN = 0.10
    def weary(w, k):
        for s in (-1, 1): tube([k.on(0.33 * s + x * 0.17, -0.185 - 0.045 * (1 - x * x), 0.012) for x in np.linspace(-1, 1, 7)], [0.012, 0.028, 0.012], clay(mix(w.SKIN, '#9a4a70', 0.42)), n=7, s=2)
    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind == 'walk': m.update(eyes='half', look=(0.35, -0.2), brow=(-0.45, 0.06))
        if q.kind == 'cross': m.update(mouth='o', gape=0.12, lid=(52, 60)[q.i], brow=((0.70, 0.80)[q.i], 0.04))
        return m
    def hush(w, q, P, s):
        """Shhh."""
        f = v3(sin(q.face), -cos(q.face), 0); m = P.neck + f * (w.HC[0] + w.HR * 1.16) + v3(0, 0, w.HC[1] + q.up - 0.42 * w.HR); o = m + v3(0.10 * s, 0, -0.98) + f * 0.10; return w.limb(s, w.S(s, P), o, (0.9 * s, 0.1, -0.8), 'point', d=v3(-0.10 * s, 0, 1), palm=-f)


class Sam(Parent):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, FLEECE, RED = '#f2c6a6', '#86a4d0', '#5f7fb4', '#b0a288', '#a86848', '#ffc65a', '#fff4e0', '#b0592e'
    HIP, NECK, SH, HR, HC, TOP = 2.78, 5.90, (1.02, 0.03, 5.34), 1.22, (0.20, 1.18), 1.32; BEARDED = True; HAT = 0.2
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.05), size=0.225, browc=RED, browr=0.065, mw=0.20, mz=-0.55, blush=0.45, neck=0.1)
    PROF = ((1.86, 1.56), (2.5, 1.47), (3.2, 1.44), (4.0, 1.38), (4.7, 1.32), (5.2, 1.10), (5.55, 0.86), (5.90, 0.58))

    def hair(w, k, q):
        comb(k, w.RED, hl=(46, 56, 92, 124), n=50, lift=0.10); beard(k, w.RED, length=0.30, n=28); moustache(k, w.RED, w=0.36, drop=0.08 - 0.06 * (q.kind == 'hi'), z=-0.27, r=0.075); w.weary(k); rnd = random.Random(12); m = yarn(w.RED)
        for i in range(24): a = rnd.uniform(-1.5, 1.5) if i < 16 else rnd.uniform(1.6, 4.6); d = polar(rnd.uniform(4, 46), a); g = k.pt(d, 0.10)[0]; u = unit(d + v3(rnd.uniform(-.3, .3), rnd.uniform(-.2, .2), 0.55 + 0.5 * bool(q.hop))); tube([g, g + u * 0.24, g + u * (0.52 + 0.25 * bool(q.hop))], [0.12, 0.10, 0.015], m, n=7, s=3)

    def dress(w, q, c):
        c.buttons((2.55, 3.20, 3.85, 4.45), 0.17, gloss('#fff0d0', rough=0.3), thread='#5f8fc8')
        for s in (-1, 1): c.pocket(56 * s, 3.05, 0.90, 0.82, w.coatm(), w.edgem())
        c.shawl(w.FLEECE, a=10, low=0.90, r=0.23); m = jersey('#ff9a7a', n1=14, n2=6); ring(round_(c.mid(5.86), 0.66, 14, tilt=0.12), 0.22, m, n=14, s=3, side=(0, 0, 1))

    def near(w, q, P, c):
        if q.kind == 'walk': return w.limb(-1, P.near, w.grip[0], (-0.1, -1, -0.7), 'grip', axis=(0, 1, 0))
        if q.kind == 'cross': return w.hush(q, P, -1)
        if q.kind == 'hi': return w.high(q, P, -1)
        return Who.near(w, q, P, c)
    def far(w, q, P, c):
        if q.kind == 'walk': return w.limb(1, P.far, w.grip[1], (0.0, 0.8, -1), 'grip', axis=(0, 1, 0))
        if q.kind == 'cross': return w.shake(q, P, 1, how='point')
        if q.kind == 'hi': return w.limb(1, P.far, w.grip[0], (0.4, -0.2, -1), 'grip', axis=(0, 1, 0))
        return Who.far(w, q, P, c)
    def raised(w, q, near, far): return near if q.kind == 'hi' else far


class Noor(Parent):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, INK = '#bd855c', '#ffc48e', '#f0995e', '#8a78c8', '#7a5a9a', '#9a86d8', '#4a2f58'
    K, HIP, NECK, SH, HR, HC, TOP = 1.02, 2.76, 5.70, (0.94, 0.03, 5.14), 1.20, (0.18, 1.18), 1.18; ARM = (1.38, 1.32); GIRTH = 0.94
    LOOK = dict(sk=Skull(jaw=0.17, cheek=0.06), size=0.215, browc=INK, browr=0.055, mw=0.24, blush=0.55, lash=True, neck=0.12, lips='#c05a60')
    PROF = ((1.66, 1.60), (2.3, 1.46), (3.0, 1.32), (3.6, 1.20), (4.3, 1.22), (4.9, 1.06), (5.35, 0.80), (5.70, 0.52)); CUT = dict(waist=3.6, slit=8, folds=8, wave=0.06)

    def hair(w, k, q): comb(k, w.INK, hl=(48, 58, 88, 122), crown=(0.1, 0.2, 1), n=54, long=1.35, free=62, lift=0.09, wave=0.03, flick=0.16); w.weary(k)
    def dress(w, q, c):
        c.buttons((2.45, 3.10, 3.75, 4.40), 0.17, gloss('#a08ae0', rough=0.25)); m = jersey('#a48ee4', '#fff3dc', n1=15, n2=6, stripe=0.9, duty=0.72); scarf(c.mid(5.62), 0.74, m, w=0.32, rot=(0.14, 0, 0)); tail([c.pt(20, 5.45, 0.40), c.pt(24, 4.95, 0.32), c.pt(26, 4.3, 0.22), c.pt(27, 3.6, 0.22)], 0.34, m, '#a48ee4')
        for s in (-1, 1): c.pocket(56 * s, 2.98, 0.86, 0.78, w.coatm(), w.edgem())
    def near(w, q, P, c):
        if q.kind == 'cross': return w.hush(q, P, -1)
        if q.kind == 'hi': return w.high(q, P, -1) if q.laugh else w.rest(q, P)
        return Who.near(w, q, P, c)
    def far(w, q, P, c):
        if q.kind == 'cross': return w.shake(q, P, 1, how='point')
        return Who.far(w, q, P, c)


class Family:
    REACH, K = Sam.REACH, Sam.K
    X, Y, NX, NY, PX, PY = -1.75, -0.10, 1.30, 1.95, 3.42, -0.05      # Sam, Noor, the pram; between the two is the origin
    def __init__(w): w.sam, w.noor = Sam(), Noor()
    def play(w, name):
        kind = name.split('-')[0]; i = int(name[-1]) if kind in ('walk', 'cross') else 0; k = 1.03; g = v3(w.PX, w.PY, 0) + v3(-2.95, 0, 3.90) * k
        w.sam.grip = [(g + v3(0, y, 0.06) - v3(w.X, w.Y, 0)) / w.sam.K for y in (-0.70, 0.52)]
        if kind == 'walk': pts = w.sam.play(name, w.X, w.Y, lean=0.15, turn=1.18); w.noor.play(name, w.NX, w.NY, shift=2)
        elif kind == 'hi': pts = w.sam.play(name, w.X, w.Y, turn=0.30, face=0.12); w.noor.play(name, w.NX, w.NY, turn=0.16)
        elif kind == 'cross': pts = w.sam.play(name, w.X, w.Y); w.noor.play(name, w.NX, w.NY, turn=0.42, face=0.25)
        else: pts = w.sam.play(name, w.X - 0.05, w.Y - 0.60); w.noor.play('hi', w.NX, w.NY, turn=0.10, face=-0.30, say=dict(eyes='wide', mouth='o', gape=0.5, brow=(-0.3, 0.22)), laugh=True)
        with at((w.PX, w.PY, 0), (0, 0, 0), k): pram(spin=(0, 0.55, 1.1, 1.65)[i] if kind == 'walk' else 0, tilt=(0.03, -0.02, 0.03, -0.02)[i] if kind == 'walk' else 0); june((-0.52, -0.18, 4.22 + (0, 0.05)[i % 2]), (0.02, (-0.10, 0.08)[i % 2] if kind in ('walk', 'cross') else -0.08, (-0.30, -0.18)[i % 2] if kind == 'walk' else -0.16), mood='wide' if kind == 'walk' else 'laugh', up=0.0 if kind == 'walk' else (1.0, 0.45)[i % 2], look=(-0.45, 0.25) if kind == 'cross' else (0.0, 0.1))
        return pts


# ---------- glasses: Oriane ----------

def basket(o, d=0.0, k=1.0):
    """Clinks a little at every step. Hangs from o."""
    st, dk = yarn('#e0aa62', twist=10), yarn('#c98a48', twist=10)
    with at(o, (0, d, 0), k):
        for i in range(8): z = -2.55 + i * 0.165; r = 0.72 + 0.30 * (i / 7) ** 0.7; ring(round_((0, 0, z), r, 18, ry=r * 0.78), 0.10, st if i % 3 else dk, n=9, s=2, side=(0, 0, 1))
        lathe([(0, -2.62), (0.70, -2.60), (0.72, -2.50)], felt('#c98a48'), n=30); ball((0, 0, -1.62), (0.86, 0.66, 0.26), plush('#fff4e4'), n=26, m=14); t = np.linspace(-PI / 2, PI / 2, 13); tube([(sin(a) * 0.98, 0, -1.45 + cos(a) * 1.45) for a in t], 0.09, dk, n=10, s=3)
        for x, y, h, c, a in ((-0.40, 0.16, 1.45, '#58c08a', -0.13), (0.10, 0.26, 1.60, '#5fb4e8', 0.04)):
            with at((x, y, -1.95), (0, a, 0)):
                lathe([(0, 0), (0.27, 0), (0.28, 0.06), (0.28, h * 0.46), (0.22, h * 0.60), (0.105, h * 0.72), (0.10, h * 0.96), (0.13, h * 0.97), (0.13, h), (0, h)], gloss(c, rough=0.10, coat=1.0), n=30, s=2); lathe([(0.285, 0.18), (0.285, 0.56)], felt('#fff6e0'), n=30); lathe([(0, h), (0.10, h), (0.11, h + 0.16), (0, h + 0.18)], wood('#d9a878'), n=16)
        for x, y, a, c in ((0.55, -0.02, 0.20, '#ff86b0'), (-0.02, -0.26, -0.05, '#ffb35a')):
            with at((x, y, -1.62), (0, a, 0)): lathe([(0, 0.08), (0.06, 0.08), (0.06, 0.42), (0.20, 0.52), (0.31, 0.80), (0.29, 1.16), (0.25, 1.16), (0.26, 0.95), (0.0, 0.92)], gloss('#eefaff', rough=0.05, coat=1.0), n=28, s=2); lathe([(0, 0.42), (0.208, 0.515), (0.318, 0.80), (0.312, 1.02)], gloss(c, rough=0.08, coat=1.0), n=28)


class Oriane(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, FLEECE, HAIR = '#dca07a', '#3f9c80', '#2f7c68', '#f7e2d0', '#a8485a', '#e85a72', '#fff6e8', '#f2ebe2'
    K, HIP, NECK, SH = 1.0, 2.72, 5.56, (0.96, 0.03, 5.00); GIRTH = 0.92; AR = (0.50, 0.45, 0.37); HR, HC, TOP = 1.16, (0.16, 1.28), 1.66; LEAN = 0.0; REACH, LIFT, GAP, TUCK = 0.95, 0.24, 0.30, 1.05; LR = (0.38, 0.34, 0.30); BK = 0.90
    LOOK = dict(sk=Skull(jaw=0.20, cheek=0.07, long=1.06), browc='#c9bcb0', browr=0.05, mw=0.24, mz=-0.50, lips='#cc3350', nose=(0.16, 0.24, 0.17), lash=True, blush=0.55, neck=0.35)
    PROF = ((0.98, 1.50), (1.7, 1.38), (2.6, 1.24), (3.35, 1.10), (3.95, 1.05), (4.5, 1.08), (5.0, 0.98), (5.32, 0.76), (5.56, 0.50)); CUT = dict(waist=3.6, slit=5, folds=9, wave=0.075, nv=44, slitsit=34)

    def boot(w, o, toe, up): boot(o, toe, w.bootm(), w.BK, up=up, h=w.BH, r=0.37, sole=paint(w.SOLEC), heel=paint('#7a3a44')); snowy(o, toe, up, w.BK, seed=float(o[0]))
    def hair(w, k, q): comb(k, w.HAIR, hl=(44, 56, 92, 126), crown=(0.15, 0.4, 1), n=56, lift=0.13); bun(k, w.HAIR, c=(0.05, 0.12, 1.24), r=0.44)
    def hat(w, k, q):
        g = metal('#ffd060', rough=0.15)
        for s in (-1, 1): ball((0.99 * s, 0, -0.36), 0.12, g, n=14, m=10)
        with at((-0.10, 0, 1.02 * q.hop), (0, -0.3 * q.hop, 0)): st = gilt('#ffd04a'); emblem((-0.36, -0.28, 1.30), (-0.35, -0.9, 0.25), 0.23, st); tube([(-0.36, -0.24, 1.30), (0.30, 0.20, 1.12)], 0.035, st, n=6)

    def coat(w, q):
        if q.sit: w.lap(q, loden('#d86a7c'), felt('#fff3dc'), end=-1.45)
        return Who.coat(w, q)

    def dress(w, q, c):
        c.buttons((2.40, 3.05, 3.70, 4.30), 0.18, metal('#ffd060', rough=0.2), thread=None); c.shawl(w.FLEECE, r=0.36, low=1.02, a=12, dens=30, R=0.10, th=0.052, lift=0.14)
        fleece([c.f(u, 0) for u in np.linspace(0.01, 0.99, 34)], 0.16, w.FLEECE, dens=26, R=0.085, th=0.046, side=(0, 0, 1))
        for s in (-1, 1): c.pocket(56 * s, 3.05, 0.78, 0.66, w.coatm(), w.edgem(), flap=False)

    def near(w, q, P, c):
        if q.sit: basket(v3(-3.0, -0.9, 2.62), 0.0, 0.98); return Who.near(w, q, P, c)
        o = P.at((-1.80, (0.15, -0.25, -0.60, -0.25)[q.i], 3.05) if q.kind == 'walk' else (-1.95, -0.50, 3.05)); a = P.dir((0.1, 1, 0)) if q.kind == 'walk' else v3(0.2, 1, 0); w.carry(q, P, o, axis=a); basket(o + v3(0, 0, 0.04), (0.12, 0.0, -0.12, 0.0)[q.i] if q.kind == 'walk' else 0.03, 0.84); return o


# ---------- morse: Commander Yates ----------

def captain(hop=0.0, rot=(0, 0, 0), seat=0.42):
    """In units of the head."""
    na, wh, go = felt('#4a66ac'), felt('#fffdf6'), gilt('#ffcf4a')
    with at((0, 0.05, seat + hop), (-0.10 + rot[0], rot[1], rot[2])):
        lathe([(1.02, -0.02), (1.08, 0.0), (1.10, 0.16), (1.08, 0.34), (1.0, 0.36)], na, n=48, s=2); a = np.linspace(0, TAU, 56, endpoint=False); s, c = np.sin(a), -np.cos(a)
        loft([np.stack([s * r, c * r * 1.02, z + 0.12 * np.clip(-c, -0.6, 1) * t], 1) for r, z, t in spline(np.array([(1.04, 0.30, 0), (1.20, 0.40, 0.3), (1.40, 0.56, 0.8), (1.43, 0.68, 1.0), (1.30, 0.78, 0.92), (0.80, 0.86, 0.52), (0.35, 0.89, 0.22), (0.02, 0.90, 0.0)]), 4)], wh, cap=(False, True)); ring([v3(x * 1.415, y * 1.445, 0.66 + 0.12 * max(-0.6, -y)) for x, y in zip(s[::2], c[::2])], 0.05, wh, n=8, s=2)
        def pk(u, v): t = rad(lerp(-66, 66, u)); w = max(0.0, cos(t * 1.32)) ** 0.62; r = 1.04 + 0.44 * w * v; return v3(sin(t) * r, -cos(t) * r * 1.02, 0.02 - 0.24 * w * v ** 1.25)
        sheet(pk, 34, 9, gloss('#5a5f92', rough=0.2, coat=0.9), thick=0.07); tube([pk(u, 0.97) + v3(0, 0, 0.03) for u in np.linspace(0.12, 0.88, 20)], 0.04, go, n=7, s=1); tube([v3(sin(rad(t)) * 1.12, -cos(rad(t)) * 1.14, 0.06) for t in np.linspace(-82, 82, 20)], 0.055, go, n=8, s=1)
        with at((0, -1.13, 0.24), (-0.12, 0, 0)):       # the anchor
            tube([(0, 0, -0.12), (0, 0, 0.26)], 0.04, go, n=8); tube([(-0.12, 0, 0.17), (0.12, 0, 0.17)], 0.035, go, n=8); ring([(sin(t) * 0.065, 0, 0.31 + cos(t) * 0.065) for t in np.linspace(0, TAU, 10, endpoint=False)], 0.028, go, n=6, s=2); tube([(-0.19, 0, 0.02), (-0.13, 0, -0.11), (0, 0, -0.16), (0.13, 0, -0.11), (0.19, 0, 0.02)], [0.02, 0.045, 0.05, 0.045, 0.02], go, n=8, s=4)


def spyglass(o, d, k=1.0):
    """Its middle at o; one looks towards d."""
    br, le = gilt('#ffcf4a'), clay('#b0583c', rough=0.5, sss=0)
    with at(m=basis(o, d)), at(k=k):
        lathe([(0, 1.42), (0.30, 1.42), (0.36, 1.46), (0.37, 1.30), (0.32, 1.24), (0.31, 0.30), (0.34, 0.26), (0.34, 0.16), (0.27, 0.12), (0.26, -0.62), (0.29, -0.66), (0.29, -0.76), (0.22, -0.80), (0.21, -1.38), (0.27, -1.42), (0.28, -1.54), (0, -1.54)], br, n=32, s=2); lathe([(0.325, 0.36), (0.335, 0.40), (0.335, 1.14), (0.325, 1.18)], le, n=32); lathe([(0, 1.435), (0.29, 1.435)], gloss('#bfe8ff', rough=0.05, coat=1.0), n=26)


class Yates(Who):
    SKIN, COATC, EDGEC, BOOTC, MITC, WHITE = '#eab08e', '#5673bc', '#3f5aa0', '#6a6f9c', '#fff6e6', '#f9f6f0'
    K, HIP, NECK, SH = 1.03, 2.84, 6.04, (1.04, 0.03, 5.46); HR, HC, TOP = 1.24, (0.22, 1.16), 1.34; BEARDED = True; LEAN = -0.02
    LOOK = dict(sk=Skull(jaw=0.10, cheek=0.10), iris='#3f7fb0', browc='#ffffff', browr=0.085, nose=(0.23, 0.27, 0.21), nz=-0.12, blush=0.6, size=0.22, neck=0.2)
    PROF = ((1.82, 1.60), (2.5, 1.50), (3.2, 1.45), (4.0, 1.42), (4.7, 1.38), (5.25, 1.16), (5.68, 0.86), (6.04, 0.58)); CUT = dict(waist=3.6, slit=9, lap=20, folds=7)

    def trousers(w): return cloth('#fff8ea', '#5f95dc', 'stripes', (7, 1), duty=0.42, wrinkle=0.9)
    def pose(w, name, shift=0): q = Who.pose(w, name, shift); q.off = q.kind == 'hi'; return q
    def hair(w, k, q):
        on = not q.off and not q.hop; comb(k, w.WHITE, hl=(42, 50, 92, 126), crown=(0, 0.45, 1), n=50, r=0.085, lift=0.0 if on else 0.07, rough=0.0 if on else 0.03); beard(k, w.WHITE, length=0.40, n=34, r=0.092, top=117, spread=94); moustache(k, w.WHITE, w=0.40, drop=0.0, z=-0.25, r=0.075, curl=0.09)
    def hat(w, k, q):
        c = q.kind == 'cross'
        if not q.off: captain(q.hop + 0.06 * c, (q.cap[0] * (1 + 1.6 * c), q.cap[1], 0))
    def cuff(w, b, u, r):
        Who.cuff(w, b, u, r); g = gilt('#ffcf4a')
        for t in (0.30, 0.46):
            with at(m=basis(b - u * t, u)): ring(round_((0, 0, 0), r * (1.10 + 0.05 * t), 14), 0.05, g, n=7, s=2, side=(0, 0, 1))
    def dress(w, q, c):
        g = '#ffcf4a'; e = w.edgem()
        for z in (2.75, 3.45, 4.15, 4.80):
            for a in (-19 + 1.5 * (z - 3), 19 - 1.5 * (z - 3)): brass(c.pt(a, z, 0.20 if a < 0 else 0.10), c.out(a, z), 0.17, g)
        c.lapels(e, 4.75, 5.86, a=(4, 20, 38)); tie = felt('#e8483c')
        for s in (-1, 1): c.pocket(60 * s, 3.05, 0.86, 0.30, e, e, flap=False); t = c.mid(5.46) + v3(0.98 * s, 0.03, 0.24); box(t, (0.86, 0.62, 0.12), e, bev=0.05, rot=(0, 0.42 * s, 0)); tube([t + v3(-0.36 * s, 0, 0.27), t + v3(0.36 * s, 0, -0.06)], 0.05, gilt(g), n=8); brass(t + v3(-0.28 * s, 0, 0.20), (0.3 * s, 0, 1), 0.10, g)
        m = jersey('#fffaf0', n1=14, n2=6); scarf(c.mid(5.94), 0.74, m, w=0.32, turns=2, rot=(0.14 - q.back * q.sit * 0.5, 0, 0))

    def near(w, q, P, c):
        """Never without it: the street is also a coast."""
        if q.kind in ('walk', 'hi'): t = (0.0, 0.03, 0.0, -0.03)[q.i]; f = P.dir((0.16, -1, 0.10 + t)); o = P.at((-1.74, -0.30, 3.78)); spyglass(o, f, 0.95); return w.limb(-1, P.near, P.at((-1.72, -1.16, 3.30)), P.dir((-1, 0.75, -0.2)), d=P.dir((0.35, -1, 0.15)), palm=P.dir((0.1, 0.1, 1)), curl=0.7, thumb=0.6)
        if q.sit: spyglass(v3(-2.9, -1.4, 0.36), (-1, -0.45, 0), 0.95); return Who.near(w, q, P, c)
        o = P.at((-1.70, -0.95, 3.45)); f = P.dir((0.3, -1, -0.25)); w.limb(-1, P.near, o, P.dir((-1, 0.6, -0.2)), 'grip', axis=f); spyglass(o + unit(f) * 0.30, f, 0.95); return o

    def far(w, q, P, c):
        if q.kind != 'hi': return Who.far(w, q, P, c)
        o = P.neck + v3(1.80, -0.40, 1.90); h = w.limb(1, P.far, o, (0.9, 0.1, -0.6), d=(0.05, -0.15, 1), palm=(-0.4, -1, 0), curl=0.75, thumb=0.9)
        with at(o + v3(0.02, -0.42, 0.52), (0.18, 0.36, 0.12), w.HR): captain(seat=0.0)
        return h


# ---------- novelist: Lovelock ----------

def page(c, rot, w=1.05, h=1.40, bend_=0.25, twist=0.0, seed=1):
    """Chapter nine, probably."""
    rnd = random.Random(seed); m, ink = paint('#fffdf4', rough=0.7), clay('#7f86b0', sss=0)
    with at(c, rot):
        f = lambda u, v, z=0.0: v3((u - 0.5) * w, bend_ * ((2 * v - 1) ** 2 - 0.4) + twist * (u - 0.5) * (v - 0.5) * 4 - z, (v - 0.5) * h); sheet(f, 8, 12, m, thick=0.035)
        for i in range(8): v = 0.84 - i * 0.095; e = rnd.uniform(0.62, 0.90) if i % 4 != 3 else 0.42; tube([f(u, v, 0.035) for u in np.linspace(0.12, e, 7)], 0.024, ink, n=5, s=1)


class Lovelock(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, HAIR = '#efbe9c', '#dd7a50', '#b4563a', '#7f94c4', '#9a6a4a', '#fff2da', '#f2ece2'
    K, HIP, NECK, SH = 1.02, 2.90, 5.98, (0.98, 0.03, 5.42); GIRTH = 0.95; HR, HC, TOP = 1.20, (0.24, 1.18), 1.42; LEAN = 0.12
    LOOK = dict(sk=Skull(jaw=0.16, cheek=0.02, long=1.05), browc='#cfc6bd', browr=0.07, mz=-0.48, mw=0.24, nose=(0.18, 0.26, 0.20), neck=0.12, blush=0.5)
    PROF = ((1.72, 1.52), (2.4, 1.44), (3.1, 1.38), (3.9, 1.30), (4.6, 1.26), (5.2, 1.06), (5.6, 0.82), (5.98, 0.55)); CUT = dict(slit=12, folds=8, wave=0.07)

    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind == 'walk': m.update(look=(0.35, 0.22), brow=(-0.60, 0.08))       # is thinking of something else
        return m
    def hair(w, k, q): rooms('novelist').spikes(k, w.HAIR, 0.75 if q.hop else 0.25 if q.kind == 'cross' else 0.0)
    def hat(w, k, q):
        with at((0, 0.20 * q.hop, 1.95 * q.hop), (-0.1 * q.hop, 0.22 * q.hop, 0)): specs(k, '#4a3040', r=0.27, gap=0.33, tint='#ffffff' if q.hop else None, wire=0.045, z=0.05)
        with at((-1.02, -0.05, 0.20), (1.22, -0.04, 0)): tube([(0, 0, -0.55), (0, 0, 0.75)], 0.055, gloss('#ffc83a'), n=6); tube([(0, 0, 0.75), (0, 0, 0.92)], [0.05, 0.012], wood('#f0d0a0'), n=6); ball((0, 0, -0.60), 0.065, felt('#ff8f8f'), n=8, m=6)

    def limb(w, s, a, b, hint, how='open', d=None, palm=None, **k):
        h = Who.limb(w, s, a, b, hint, how, d=d, palm=palm, **k); m = clay('#4a6ad0', rough=0.35, sss=0); rnd = random.Random(3 + s)
        for i in range(4):
            u, r = unit((rnd.uniform(-1, 1), -0.75, rnd.uniform(-0.8, 0.9))), rnd.uniform(0.10, 0.17)
            with at(m=basis(h + u * w.M * (0.40 if how != 'open' else 0.34), u)): ball((0, 0, 0), (r, r * 1.15, 0.06), m, n=14, m=8)
        return h

    def dress(w, q, c):
        for z, r, col in ((2.45, 0.17, '#ffd45a'), (3.10, 0.23, '#4fb0c0'), (3.75, 0.16, '#fff3dc'), (4.40, 0.21, '#ff8fb0')): c.buttons((z,), r, gloss(col, rough=0.25), thread='#7a4a3a')
        e = w.edgem(); c.lapels(e, 4.45, 5.50)
        for s in (-1, 1): c.pocket(57 * s, 3.10, 0.92, 0.82, w.coatm(), e)
        c.patch(34, 58, 1.95, 2.55, cloth('#ffd884', '#e88a5a', 'check', (3, 3), wrinkle=0.3), up=0.07, thick=0.05, nu=8, nv=8); c.stitch([(33, 1.90), (59, 1.90), (59, 2.60), (33, 2.60), (33, 1.90)], '#fff3dc', up=0.10)
        m = jersey('#5a86dc', n1=14, n2=6); scarf(c.mid(5.86), 0.74, m, w=0.32, turns=3, rot=(0.14 - q.back * q.sit * 0.5, 0, 0)); d = 0.2 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        tail([c.pt(22, 5.6, 0.44), c.pt(26, 5.1, 0.34), c.pt(28 + 30 * d, 4.2, 0.24), c.pt(30 + 60 * d, 3.0, 0.24), c.pt(30 + 70 * d, 2.2, 0.26)], 0.34, m, '#5a86dc'); w.start, w.over = c.pt(-140, 5.55, 0.30), c.pt(-165, 4.95, 0.42)

    def load(w, q, P, c):
        a, b = P.at(w.start), P.at(w.over); n0 = P.dir((0, 0.6, 1)); m = jersey('#5a86dc', n1=14, n2=6); i = q.i; g = (0.0, 0.35, 0.10, 0.45)[i]
        if q.kind == 'walk': T = [a, b, b + v3(-0.85, 0.05, -0.15 + g * 0.5), b + v3(-1.75, 0.0, 0.05 - g * 0.6), b + v3(-2.55, -0.05, -0.30 + g * 0.8)]; N = [n0, (-0.3, -0.5, 1), (0.0, -1, 0.5), (0.0, -1, 0.1 + g * 0.5), (0.1, -1, 0.45)]
        elif q.sit: T = [a, b, b + v3(-0.5, 0.0, 0.55), b + v3(-0.95, 0.0, 1.35), b + v3(-0.65, 0.0, 2.0)]; N = [n0, (-0.8, 0, 0.5), (-1, 0, 0.3), (-1, 0, -0.1), (-0.8, 0, -0.5)]
        else: T = [a, b, b + v3(-0.25, 0.06, -1.0), b + v3(-0.38, 0.05, -2.1), b + v3(-0.45, 0.0, -3.0)]; N = [n0, P.dir((0, 1, 0.3)), P.dir((-0.3, 1, 0)), P.dir((-0.3, 1, 0)), P.dir((-0.3, 1, 0))]
        ribbon(T, N, 0.66, t=0.20, frills=(0, 1), mats=m, frill='#5a86dc', seg=9.0)
        if q.kind == 'walk': page(((-3.0, -0.8, 3.1), (-3.25, -0.8, 2.5), (-3.05, -0.8, 1.9), (-3.3, -0.8, 1.2))[i], ((0.2, 0.5, 0.3), (0.5, -0.4, 0.2), (0.1, 0.7, -0.2), (-0.4, -0.3, 0.3))[i], 0.92, 1.22, twist=0.10, seed=i)
        if q.sit:
            for j, (p, r) in enumerate((((-3.1, -0.4, 5.6), (0.2, 0.5, 0.2)), ((2.9, 0.2, 6.6), (0.3, -0.4, -0.2)), ((-2.9, -1.2, 0.55), (1.25, 0.2, 0.4)), ((3.0, -0.6, 3.3), (0.1, 0.6, 0.1)))): page(p, r, 0.92, 1.22, twist=0.10, seed=j + 5)
        if q.kind == 'cross': page(((-2.6, -1.3, 1.1), (-2.5, -1.3, 0.55))[i], ((0.4, 0.5, 0.2), (1.0, 0.3, 0.3))[i], 0.92, 1.22, twist=0.10, seed=3)

    def near(w, q, P, c):
        if q.sit: return Who.near(w, q, P, c)
        o = P.at((-1.55, -0.55, 3.72)); f, u = P.dir((0.10, -1, 0.05)), P.dir((0.18, 0.05, 1)); M = basis(o, f, u); rnd = random.Random(4)      # the pile: thickness to the side
        with at(m=M), at((0, 0, 0), (0, 0, 0), 0.92):
            for j in range(9): x = -0.20 + 0.05 * j; box((x, rnd.uniform(-0.05, 0.05), rnd.uniform(-0.08, 0.08)), (0.034, 1.42, 1.86), paint(('#fffdf4', '#f4ecd8')[j % 2], rough=0.7), bev=0.008, rot=(rnd.uniform(-0.07, 0.07), 0, 0))
            tube([(-0.26, 0.0, -0.96), (-0.26, 0.0, 0.96)], 0.03, felt('#e8574a'), n=6)
        return w.limb(-1, P.near, P.at((-1.98, -1.05, 3.05)), P.dir((-1, 0.8, -0.2)), d=P.dir((0.42, -0.75, 0.25)), palm=P.dir((1, 0.1, 0.25)), curl=0.7, thumb=0.5)


def rooms(name):
    """Something of theirs from their own room."""
    import importlib
    return importlib.import_module(name)


# ---------- piano: Mr. Blum ----------

class Blum(Who):
    SKIN, COATC, EDGEC, TROUC, BOOTC, MITC, HAIR, FUR = '#f0c7a4', '#a583d6', '#7f60b4', '#7a72a4', '#6a5a86', '#fff4e4', '#f8f3ec', '#ecd2ac'
    K, HIP, NECK, SH = 1.03, 2.86, 6.00, (1.02, 0.03, 5.42); HR, HC, TOP = 1.24, (0.18, 1.18), 1.42; LEAN = -0.02; REACH, LIFT, BH = 1.02, 0.34, 0.46; TUCK = 1.04; HAT = 0.0
    LOOK = dict(sk=Skull(jaw=0.12, cheek=0.07, long=1.04), browc='#f2ece4', browr=0.085, mw=0.25, mz=-0.60, nose=(0.23, 0.29, 0.21), nz=-0.08, blush=0.6, neck=0.18)
    PROF = ((1.40, 1.66), (2.0, 1.55), (2.8, 1.46), (3.5, 1.36), (4.3, 1.32), (5.0, 1.20), (5.55, 0.88), (6.00, 0.56)); CUT = dict(waist=3.6, slit=10, folds=9, wave=0.075, nv=40)

    def boot(w, o, toe, up):
        k = w.BK; boot(o, toe, gloss(w.BOOTC, rough=0.22, coat=0.7), k, up=up, h=w.BH, r=0.33, sole=paint('#ffe6bf')); snowy(o, toe, up, k, seed=float(o[0]))
        with at(m=basis(o, up, toe)), at(k=k): tube([(0, -0.02, 0.30), (0, -0.03, 0.86)], [0.34, 0.36], jersey('#ee5a4c', n1=16, n2=8), n=18, s=2)
    def mood(w, q):
        m = Who.mood(w, q)
        if q.kind in ('hi', 'cross'): m.update(mw=0.32, mz=-0.56)
        return m
    def hair(w, k, q): o = 0.10 * (q.kind in ('hi', 'cross')); rooms('piano').mane(k, w.HAIR, {'slip': 0.9, 'cross': (-0.35, 0.45)[q.i % 2]}.get(q.kind, 0.0)); moustache(k, w.HAIR, w=0.50, drop=0.08 - o, z=-0.31 + o * 0.5, r=0.09, curl=0.05)

    def dress(w, q, c):
        c.buttons((2.55, 3.20, 3.85), 0.18, gloss('#fff0d0', rough=0.25), thread='#7f60b4'); si = cloth('#fffdf6', wrinkle=0.8)
        for s in (-1, 1): c.pocket(57 * s, 3.10, 0.90, 0.80, w.coatm(), w.edgem())
        c.patch(-24, 24, 4.35, 5.75, si, up=0.10, thick=0.06, edge=lambda u, v, a, z: (a * (0.25 + 0.75 * v), z)); rooms('piano').bowtie(c.pt(0, 5.62, 0.42), 0.42, felt('#fffdf4'), (0.1, 0, 0))
        fleece([c.pt(x, 6.0 - z, 0.12) for x, z in ((-6, 1.78), (-13, 1.30), (-24, 0.86), (-44, 0.50), (-80, 0.32), (-125, 0.24), (180, 0.22), (125, 0.24), (80, 0.32), (44, 0.50), (24, 0.86), (13, 1.30), (6, 1.78))], 0.27, w.FUR, dens=32, R=0.085, th=0.046)
        m = cloth('#fffaf0', wrinkle=1.4); d = 0.16 * (q.kind == 'walk') * (1, -1)[q.i % 2]
        for s in (-1, 1): tail([c.pt(26 * s, 5.35, 0.46), c.pt(26 * s, 4.9, 0.44), c.pt(26 * s + 25 * d, 4.1, 0.26), c.pt(27 * s + 50 * d, 3.2 - 0.3 * s, 0.24)], 0.27, m, '#fffaf0', n=7, l=0.26)

    def cuff(w, b, u, r): n = unit(np.cross(u, (0.3, 1, 0.2))); m = np.cross(u, n); fleece([b - u * 0.06 + (n * cos(t) + m * sin(t)) * r * 1.02 for t in np.linspace(0, TAU, 12, endpoint=False)], 0.15, w.FUR, closed=True, side=u)

    def folder(w, o, f, u, k=1.0):
        """Everything that he can play by heart."""
        with at(m=basis(o, f, u)), at(k=k):
            m = clay('#ffb84e', rough=0.5, sss=0); [box((x, 0, 0), (0.07, 1.62, 2.05), m, bev=0.02) for x in (-0.13, 0.13)]; [box((x, 0.03 * i, 0.05 + 0.02 * i), (0.03, 1.56, 2.02), paint('#fffdf4'), bev=0.006, rot=(0.03 * (i - 1), 0, 0)) for i, x in enumerate((-0.06, 0.0, 0.06))]
            ink = clay('#4a3766', rough=0.4, sss=0)      # and one note, so that everybody knows; up is y, forward is z
            ball((-0.18, -0.20, 0.50), (0.05, 0.15, 0.20), ink, n=16, m=10, rot=(-0.35, 0, 0)); tube([(-0.18, -0.16, 0.66), (-0.18, 0.56, 0.66)], 0.045, ink, n=7); tube([(-0.18, 0.56, 0.66), (-0.18, 0.36, 0.78), (-0.18, 0.20, 0.90), (-0.18, 0.02, 0.84)], [0.075, 0.07, 0.05, 0.02], ink, n=7, s=4)

    def near(w, q, P, c):
        if q.sit: w.folder(v3(-3.10, -1.0, 0.98), (1, -0.35, 0.22), (-0.22, 0.30, 1), 0.92); return Who.near(w, q, P, c)
        o = P.at((-1.80, -0.40, 3.42)); w.folder(o, P.dir((0.10, -1, 0.05)), P.dir((0.12, 0.05, 1)), 0.92); return w.limb(-1, P.near, P.at((-2.06, -0.70, 2.72)), P.dir((-1, 0.8, -0.2)), d=P.dir((0.35, -0.35, -0.6)), palm=P.dir((1, 0.1, 0.1)), curl=0.75, thumb=0.5)


# ---------- everybody ----------

ALL = dict(accordion=Yusuf, bass=Stretch, cello=Wren, clock=Halvorsen, knitter=Pia, trumpet=Concha, pingpong=Twins, tent=Milo, plants=Achterberg, leak=Adeyemi, shower=Anselm, tap=Lou,
           gramophone=Okonkwos, cradle=Family, glasses=Oriane, morse=Yates, novelist=Lovelock, piano=Blum)
BOX = {      # walk, hi, cross, slip
    'accordion': ((-40, -96, 32, 6), (-40, -104, 40, 6), (-40, -98, 40, 6), (-44, -90, 44, 14)),
    'bass': ((-52, -120, 34, 6), (-40, -122, 40, 6), (-46, -122, 42, 6), (-46, -112, 46, 14)),
    'cello': ((-44, -100, 34, 6), (-40, -104, 40, 6), (-42, -100, 40, 6), (-46, -92, 46, 14)),
    'clock': ((-36, -92, 32, 6), (-38, -98, 38, 6), (-36, -98, 40, 6), (-42, -100, 42, 14)),
    'knitter': ((-62, -86, 32, 6), (-52, -92, 36, 8), (-52, -88, 40, 8), (-50, -86, 44, 14)),
    'trumpet': ((-42, -96, 32, 6), (-44, -104, 38, 6), (-42, -98, 40, 6), (-54, -88, 44, 14)),
    'pingpong': ((-50, -74, 42, 6), (-44, -86, 46, 6), (-44, -84, 52, 6), (-58, -80, 42, 12)),
    'tent': ((-44, -64, 28, 6), (-36, -72, 36, 6), (-36, -70, 38, 6), (-40, -80, 34, 12)),
    'plants': ((-34, -101, 34, 6), (-34, -104, 38, 6), (-34, -102, 40, 6), (-46, -94, 44, 14)),
    'leak': ((-62, -106, 34, 6), (-58, -108, 40, 6), (-34, -120, 62, 6), (-70, -96, 44, 14)),
    'shower': ((-40, -100, 40, 6), (-42, -108, 46, 6), (-40, -104, 48, 6), (-48, -98, 48, 14)),
    'tap': ((-50, -100, 44, 6), (-38, -112, 42, 6), (-36, -102, 42, 8), (-47, -96, 44, 14)),
    'gramophone': ((-48, -98, 48, 6), (-52, -110, 56, 6), (-48, -98, 56, 8), (-62, -98, 62, 14)),
    'cradle': ((-42, -98, 62, 6), (-50, -106, 62, 6), (-42, -100, 62, 6), (-60, -100, 62, 14)),
    'glasses': ((-42, -92, 32, 6), (-42, -100, 38, 6), (-42, -94, 40, 6), (-46, -94, 44, 14)),
    'morse': ((-40, -98, 36, 6), (-36, -110, 42, 6), (-36, -100, 42, 6), (-48, -98, 44, 14)),
    'novelist': ((-56, -98, 36, 6), (-38, -104, 38, 6), (-38, -100, 42, 6), (-46, -102, 46, 14)),
    'piano': ((-38, -98, 36, 6), (-38, -104, 40, 6), (-38, -100, 42, 6), (-46, -98, 46, 14)),
}


def cast(*ids):
    """The sprites of these neighbours."""
    S = {}
    for i in ids:
        w = ALL[i](); b = BOX[i]
        for n in POSES: j = ('walk', 'hi', 'cross', 'slip').index(n.split('-')[0]); S[f'w-{i}-{n}'] = dict(box=b[j], make=(lambda w=w, n=n: w.play(n)), **({'stride': round(40 * w.REACH * w.K, 1)} if j == 0 else {}))
    return S
