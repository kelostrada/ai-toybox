"""What one needs in the morning: a toothbrush, pancakes, a hat nobody asked for, and something to carry to work.

Where the origin is: held things have it in the hand that holds them, hats on top of a head 25 units across (a little of the head is inside),
things for the face in the middle of the face, things that stand on the ground under them. Every model says so itself if it is not plain to see.
`front()` is a bench that looks straight at us: what is made on it (x right, z up, -Y to us) comes out in the picture in exactly that size."""
from wonders import *
from mathutils.geometry import delaunay_2d_cdt
from _cloth import Noise, fbm, smooth
import _beasts, birds, critters, toys, wall

SPRITES = {}
DARK = '#4a2a3a'                       # what faces are drawn with
ink = lambda hex=DARK: clay(hex, rough=0.4, sss=0.0, lumps=0.3)


def front(): return at((0, 0, 0), (-TILT, 0, 0))
def room(P): M = np.array(at.stack[-1]); return np.asarray(P, float) @ M[:3, :3].T + M[:3, 3]


# ---------- anything flat with a soft edge: a slice, a pancake, a pillow, a leaf ----------

def even(P, ds=0.05, s=6):
    """A closed line through the points P, with a point every ds."""
    Q = spline(np.asarray(P, float), s, True) if s else np.asarray(P, float); Q = np.r_[Q, Q[:1]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    n = max(8, int(L[-1] / ds)); t = np.arange(n) / n * L[-1]; return np.c_[np.interp(t, L, Q[:, 0]), np.interp(t, L, Q[:, 1])]


def oval(rx, rz=None, c=(0, 0), n=60, wob=0.0, seed=1):
    a = np.linspace(0, TAU, n, endpoint=False); r = random.Random(seed); k = 1 + wob * sum(np.sin(a * j + r.uniform(0, TAU)) / j ** 0.6 for j in (2, 3, 5)) / 1.6
    return np.c_[c[0] + np.cos(a) * rx * k, c[1] + np.sin(a) * (rz or rx) * k]


def to_edge(P, loops):
    """How far it is from the points P to the nearest edge."""
    P = np.asarray(P, float); best = np.full(len(P), 1e9)
    for q in loops:
        d = np.roll(q, -1, 0) - q; l = np.maximum((d * d).sum(1), 1e-12)
        for k in range(0, len(P), 3000): r = P[k:k + 3000, None] - q[None]; t = np.clip((r * d).sum(2) / l, 0, 1); best[k:k + 3000] = np.minimum(best[k:k + 3000], np.linalg.norm(r - t[:, :, None] * d, axis=2).min(1))
    return best


def within(P, q):
    x, y = P[:, :1], P[:, 1:]; b = np.roll(q, -1, 0); c = ((q[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - q[:, 0]) * (y - q[:, 1]) / (b[:, 1] - q[:, 1] + 1e-15) + q[:, 0]); return c.sum(1) % 2 == 1


def dough(outer, holes=(), T=0.16, w=0.2, step=0.07, mat=None, paint=None, bend=None, up=None):
    """outer, holes: closed lines of points (x, z); the holes really are holes. T: half its thickness, w: how far in from the edge it is still getting thicker.
    paint(x, z, d) gives colours (d: how far from the edge), up(x, z, d) lifts the front, bend(x, y, z) puts the flat thing into shape. Materials see the flat thing."""
    L = [np.asarray(q, float) for q in (outer, *holes)]; lo, hi = L[0].min(0), L[0].max(0)
    ok = lambda P: within(P, L[0]) & ~np.any([np.zeros(len(P), bool)] + [within(P, q) for q in L[1:]], axis=0)
    off = [w * k for k in (0.03, 0.12, 0.28, 0.5) if k < 0.2 or w * k < 1.6 * step] + ([w, w * 1.6] if w < 1.2 * step else []); R = []
    for o in off:
        for q in L:
            t = np.roll(q, -1, 0) - np.roll(q, 1, 0); m = np.c_[t[:, 1], -t[:, 0]] / np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
            for s in (-1, 1): p = q + s * m * o; p = p[ok(p)]; R.append(p[to_edge(p, L) > o * 0.93] if len(p) else p)
    X, Z = np.meshgrid(np.arange(lo[0], hi[0] + step, step), np.arange(lo[1], hi[1] + step, step * 0.87)); X = X + (np.arange(len(X)) % 2)[:, None] * step / 2
    G = np.c_[X.ravel(), Z.ravel()]; G = G[ok(G)]; G = G[to_edge(G, L) > off[-1] + step * 0.45]; E_, k = [], 0
    for q in L: E_ += [(k + i, k + (i + 1) % len(q)) for i in range(len(q))]; k += len(q)
    v, _, f, *_ = delaunay_2d_cdt([Vector((float(a), float(b))) for a, b in np.concatenate([*L, *R, G])], E_, [], 0, 1e-7)
    P = np.array([tuple(q) for q in v]); F = np.array([t for t in f if len(t) == 3]); d = to_edge(P, L); d[d < 1e-5] = 0
    F = F[ok(P[F].mean(1))]; F = F[(d[F] > 0).any(1)]; q = P[F]; F[((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])) < 0] = F[((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])) < 0][:, ::-1]
    t = T * np.sqrt(1 - (1 - np.clip(d / w, 0, 1)) ** 2); n = len(P); rim = d == 0; far = np.where(rim, np.arange(n), np.arange(n) + n); x, z = np.r_[P[:, 0], P[:, 0]], np.r_[P[:, 1], P[:, 1]]; y = np.r_[-t - (up(P[:, 0], P[:, 1], d) if up else 0), t]
    flat = np.c_[x, y, z]; F = np.r_[F, far[F][:, ::-1]]; uv = (flat[F.ravel()][:, (0, 2)] - lo) / (hi - lo)
    o = mk(bend(x, y, z) if bend else flat, F, mat or crumb(), uv=uv, col=np.tile(paint(P[:, 0], P[:, 1], d), (2, 1)) if paint else None); o.data.attributes['loc'].data.foreach_set('vector', flat.astype(np.float32).ravel()); return o


def bitten(O, c, r, teeth=(), tr=0.13):
    """The closed line O with a bite taken out of it: round c, with the marks of teeth at these angles (degrees)."""
    for a, b, q in [(*c, r)] + [(c[0] + r * 0.95 * cos(rad(t)), c[1] + r * 0.95 * sin(rad(t)), tr) for t in teeth]:
        m = np.hypot(O[:, 0] - a, O[:, 1] - b) < q
        if not m.any() or m.all(): continue
        k = int(np.argmax(~m & np.roll(m, -1))); P, m = np.roll(O, -k, 0), np.roll(m, -k); j = 1 + int(np.argmax(~m[1:])); a0, a1 = [math.atan2(P[i][1] - b, P[i][0] - a) for i in (0, j)]
        way = [np.linspace(a0, a0 + (a1 - a0) % TAU, 14), np.linspace(a0, a0 - (a0 - a1) % TAU, 14)]; arcs = [np.c_[a + q * np.cos(w), b + q * np.sin(w)] for w in way]; arc = arcs[0] if within(arcs[0][7:8], O)[0] else arcs[1]; O = np.r_[P[:1], arc, P[j:]]
    return O


def tone(n, base, *lays):
    """Colours for n points: a ground, and (how much, colour) laid over it one after the other."""
    c = np.tile(np.array(lin(base)), (n, 1))
    for m, h in lays: m = np.clip(m, 0, 1)[:, None]; c = c * (1 - m) + np.array(lin(h)) * m
    return c


def near(x, z, P):
    """How far the points are from an open line P in the picture plane."""
    P = np.asarray(P, float); Q = np.c_[x, z]; best = np.full(len(Q), 1e9)
    for a, b in zip(P[:-1], P[1:]): d = b - a; t = np.clip(((Q - a) @ d) / max(1e-9, d @ d), 0, 1); best = np.minimum(best, np.linalg.norm(Q - a - t[:, None] * d, axis=1))
    return best


def spun(prof, mat, bend=None, n=64, s=3, flat=(1, 1), **k):
    """kit.lathe, but bend(x, y, z, a) may push the points about afterwards: for hats that have been sat on."""
    Q = spline(np.asarray(prof, float), s) if s else np.asarray(prof, float); a = np.arange(n) / n * TAU; R = []
    for r, z in Q: r = max(r, 1e-3); x, y, zz = np.cos(a) * r * flat[0], np.sin(a) * r * flat[1], np.full(n, z); R.append(np.stack(bend(x, y, zz, a) if bend else (x, y, zz), 1))
    return loft(R, mat, cap=(Q[0][0] < 0.02, Q[-1][0] < 0.02), vs=np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))], **k)


def onto(H, c, d=(0, 1, 0), side=(1, 0, 0), up=0.0):
    """A bend for dough(): lays the flat thing on H round the spot c, as seen along d."""
    d = unit(d); side = unit(np.asarray(side, float) - d * np.dot(side, d)); high = np.cross(side, d); far = np.asarray(c, float) - d * 3

    def f(x, y, z):
        R = []
        for a, b, q in zip(x, -y, z): p, n = H.hit(far + side * a + high * q, d); R.append(p + n * (b + up))
        return np.array(R)
    return f


def pen(H, P, r, mat, up=0.0, n=12, s=4, d=(0, 1, 0)): return tube([H.hit(p, d, up)[0] for p in P], r, mat, n=n, s=s)          # a thick line drawn on H


def cube(p): return lambda V: V / ((np.abs(V) ** p).sum(1) ** (1 / p))[:, None]          # a warp for ball(): a box with very round edges


# ---------- stuffs ----------

@cached
def crumb(rough=0.62, coat=0.10, sss=0.12, pores=1.0, light=0.05):
    """Baked, and coloured by hand."""
    n = Nodes('crumb'); L = n.loc(); c = n.add('Attribute', attribute_name='Col').outputs['Color']; a = n.noise(L, 5, 4, 0.6); b = n.noise(L, 22, 4, 0.72); c = n.blend(0.26, c, n.ramp(b, [(0.30, '#b08068'), (0.62, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, coat=coat, coatr=0.25, sss=sss, sssr=(1.0, 0.55, 0.28), ssss=0.15, spec=0.3, normal=n.bump(b, 0.035, 0.55 * pores, n.bump(a, 0.06, 0.4)), glow=light, glowc=c); return n.m


@cached
def chrome(hex='#ffffff', rough=0.09, line='#5d6a96', wave=0.22, win=None):
    """Polished: the whole kitchen is in it, or at least its horizon. win = (x, z, w, h): where the window is, for something that looks at us."""
    n = Nodes('chrome'); sp = n.add('SeparateXYZ', {0: n.add('TexCoord').outputs['Reflection']}); z = sp.outputs[2]; a = n.noise(n.loc(), 1.4, 2, 0.5)
    t = n.m1('ADD', n.m1('MULTIPLY', n.m1('ADD', z, n.m1('MULTIPLY', n.m1('SUBTRACT', a, 0.5), wave)), 0.5), 0.5)
    c = n.ramp(t, [(0.0, '#665c8c'), (0.05, '#8e84a8'), (0.12, '#ded7e2'), (0.19, '#f7f1ef'), (0.25, '#b9aebe'), (0.30, '#a096b2'), (0.37, '#eaddd2'), (0.455, '#fffaf4'), (0.485, line), (0.55, '#8ca4d0'), (0.70, '#d6e4f7'), (0.86, '#ffffff')])
    if win:
        x0, z0, w, h = win; u, v = [n.m1('ABSOLUTE', n.m1('SUBTRACT', q, o)) for q, o in ((sp.outputs[0], x0), (z, z0))]; m = [n.m1('MULTIPLY', n.m1('SUBTRACT', k, q), 40, clampd=True) for q, k in ((u, w), (v, h))]; g = [n.m1('MULTIPLY', n.m1('SUBTRACT', q, 0.022), 40, clampd=True) for q in (u, v)]
        c = n.blend(n.m1('MULTIPLY', n.m1('MULTIPLY', m[0], m[1]), n.m1('MULTIPLY', g[0], g[1])), c, '#ffffff')
    c = n.blend(1.0, c, lin(hex), 'MULTIPLY'); n.set(color=c, metal=0.45, rough=rough, spec=0.5, coat=0.7, coatr=0.04, glow=0.20, glowc=c); return n.m


@cached
def ember(hex, k=0.8):
    """Hot, and it keeps its colour."""
    n = Nodes('ember'); n.set(color=lin('#1a0800'), spec=0.0, rough=1.0, glow=k, glowc=lin(hex)); return n.m


@cached
def suds(light=0.10):
    """Foam: white, and full of holes too small to count."""
    n = Nodes('suds'); L = n.loc(); v = n.add('TexVoronoi', {'Vector': L, 'Scale': 11.0}).outputs[0]; a = n.noise(L, 5, 3, 0.6); w = n.add('TexVoronoi', {'Vector': L, 'Scale': 23.0}).outputs[0]
    c = n.blend(n.m1('MULTIPLY', v, 0.35), '#ffffff', '#c9dcf2'); n.set(color=c, rough=0.50, sss=0.30, sssr=(0.6, 0.75, 1.0), ssss=0.22, spec=0.40, coat=0.25, coatr=0.2, normal=n.bump(n.m1('SUBTRACT', 1.0, v), 0.03, 0.30, n.bump(w, 0.015, -0.3, n.bump(a, 0.06, 0.3))), glow=light, glowc=lin('#e8f1ff')); return n.m


@cached
def soap():
    """A bubble: air in the middle, all the colours at the edge."""
    n = Nodes('soap'); f = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']; a = n.noise(n.loc(), 1.1, 2, 0.5, 1.4)
    c = n.ramp(n.m1('FRACT', n.m1('ADD', n.m1('MULTIPLY', f, 1.25), a)), [(0.0, '#8fdcff'), (0.25, '#ffb4e6'), (0.5, '#fff0a0'), (0.75, '#9cf7d0'), (1.0, '#8fdcff')])
    n.set(color=c, rough=0.05, coat=1.0, coatr=0.03, spec=0.5, alpha=n.m1('ADD', 0.10, n.m1('MULTIPLY', n.m1('POWER', f, 2.0), 0.85), clampd=True), glow=0.30, glowc=c); return n.m


@cached
def pane(hex='#dff2ff', a=0.10, edge=0.8, glow=0.10):
    """Glass one looks through; the picture keeps the holes."""
    n = Nodes('pane'); f = n.add('LayerWeight', {'Blend': 0.4}).outputs['Facing']; n.set(color=lin(hex), rough=0.04, coat=1.0, coatr=0.03, spec=0.6, alpha=n.m1('ADD', a, n.m1('MULTIPLY', n.m1('POWER', f, 2.4), edge), clampd=True), glow=glow, glowc=lin(hex)); return n.m


@cached
def paste(hex='#f23b49', hex2='#fffdfa', k=3.0, twist=0.30):
    """Squeezed out of a tube with two colours in it."""
    n = Nodes('paste'); sp = n.add('SeparateXYZ', {0: n.uv()}); f = n.m1('LESS_THAN', n.m1('FRACT', n.m1('ADD', n.m1('MULTIPLY', sp.outputs[0], k), n.m1('MULTIPLY', sp.outputs[1], twist))), 0.5); c = n.blend(f, hex2, hex); a = n.noise(n.loc(), 4, 2)
    n.set(color=c, rough=0.24, coat=0.6, coatr=0.08, sss=0.2, ssss=0.12, spec=0.45, normal=n.bump(a, 0.03, 0.4), glow=0.08, glowc=c); return n.m


@cached
def leather(hex, rough=0.42, coat=0.25, grain=1.0, worn=0.35):
    """Carried for years: grain, and lighter where it has been rubbed."""
    n = Nodes('leather'); L = n.loc(); v = n.add('TexVoronoi', {'Vector': L, 'Scale': 13.0}).outputs[0]; a = n.noise(L, 2.2, 4, 0.6); b = n.noise(L, 9, 3, 0.65); c = n.blend(0.30, lin(hex), n.ramp(a, [(0.30, '#a06a5a'), (0.62, '#ffffff')]), 'MULTIPLY')
    e = n.add('AmbientOcclusion', {'Distance': 0.09}, inside=True, samples=8).outputs[1]; w = n.ramp(n.m1('ADD', n.m1('SUBTRACT', 1.0, e), n.m1('MULTIPLY', b, 0.45)), [(0.50, '#000000'), (0.80, '#ffffff')]); c = n.blend(n.m1('MULTIPLY', w, worn), c, mix(hex, '#ffe6c0', 0.55))
    n.set(color=c, rough=rough, coat=coat, coatr=0.3, spec=0.4, normal=n.bump(v, 0.02, 0.35 * grain, n.bump(a, 0.08, 0.35)), glow=0.04, glowc=c); return n.m


glint = lambda c, r, k=2.0, rot=(0, 0, 0): ball(c, r, lampglow('#ffffff', k), n=14, m=9, rot=rot)


# ---------- teeth ----------

def bristles(places, r, h, hexs, n=75, seed=2, splay=0.35):
    """Tufts standing on the bench at `places`."""
    g = np.random.default_rng(seed)
    for hx in sorted(set(hexs)):
        P = []
        for c in [p for p, q in zip(places, hexs) if q == hx]:
            a, q = g.uniform(0, TAU, n), np.sqrt(g.uniform(0, 1, n)) * r; o = np.stack([np.cos(a) * q, np.sin(a) * q * 0.9, np.zeros(n)], 1); z = v3(0, 0, 1) * (h * g.uniform(0.92, 1.04, n))[:, None]; P.append(np.stack([v3(*c) + o * 0.8, v3(*c) + o * (1 + splay * 0.3) + z * 0.5, v3(*c) + o * (1 + splay) + z], 1))
        strands(room(np.concatenate(P)), 0.017, fluff(hx, root=0.55, vary=0.25, dark='#9a94b4', light=0.12))


def brush():
    """The origin is in the middle of the bristles, the handle goes to the right."""
    tidy(); wd = wood('#eab26a', dark='#b87838', axis=0, grain=1.1, coat=0.5, rough=0.3)
    with at((0, 0, 0), (0.10, 0, 0)):
        P = [(-0.60, 0, -0.46), (0.0, 0, -0.46), (0.64, 0, -0.47), (1.16, 0, -0.55), (1.80, 0, -0.51), (2.60, 0, -0.36), (3.20, 0, -0.30), (3.52, 0, -0.33)]; r = [0.215, 0.235, 0.215, 0.150, 0.200, 0.270, 0.300, 0.255]; Q = spline(np.c_[np.array(P), r], 8); tube(P, r, wd, n=26, s=8, flat=(0.92, 1.30), side=(0, 0, 1))
        places, hexs = [], []
        for i in range(7):
            for j in range(3): places.append((-0.585 + 0.195 * i, -0.21 + 0.21 * j, -0.28)); hexs.append('#6fd0ea' if i in (0, 6) or (i == 3) else '#fffdf4')
        bristles(places, 0.088, 0.56, hexs); box((0, 0, -0.275), (1.36, 0.62, 0.05), clay('#d99a50', sss=0), bev=0.02)
        # the toothpaste, in waves, with a flourish at the end
        tube([(-0.72, -0.08, 0.36), (-0.56, -0.14, 0.53), (-0.34, -0.02, 0.36), (-0.12, -0.12, 0.56), (0.10, -0.02, 0.38), (0.32, -0.12, 0.57), (0.54, -0.04, 0.42), (0.74, -0.06, 0.56), (0.76, -0.08, 0.76), (0.58, -0.10, 0.82)], [0.13, 0.185, 0.195, 0.195, 0.195, 0.195, 0.185, 0.155, 0.10, 0.035], paste(), n=26, s=9)
        # painted rings, a string to hang it up, and a tooth who is pleased
        for x, c in ((1.40, '#f2505a'), (1.60, '#fff6e4'), (1.80, '#f2505a')): X = np.linspace(x - 0.055, x + 0.055, 4); tube(np.stack([X, 0 * X, np.interp(X, Q[:, 0], Q[:, 2])], 1), np.interp(X, Q[:, 0], Q[:, 3]) + 0.012, gloss(c, rough=0.3), n=28, raw=True, flat=(0.92, 1.30), side=(0, 0, 1), caps=(0.06, 0.06))
        with at((3.42, -0.33, -0.31), (PI / 2, 0, 0)): lathe([(0.0, 0.0), (0.085, 0.0), (0.095, 0.02), (0.12, 0.03), (0.13, 0.0)], brass_(), n=26); lathe([(0, 0.004), (0.08, 0.004)], ink('#5a3428'), n=18)
        tube([(3.42, -0.36, -0.31), (3.62, -0.42, -0.42), (3.74, -0.40, -0.70), (3.60, -0.38, -0.88), (3.46, -0.38, -0.70), (3.45, -0.37, -0.40)], 0.042, yarn('#f2505a', twist=9), n=9, s=6)
        with at((2.62, -0.352, -0.325), (0, -0.15, 0), 1.20):
            dough(even([(-0.14, 0.13), (0.0, 0.095), (0.14, 0.13), (0.20, 0.03), (0.15, -0.09), (0.105, -0.20), (0.045, -0.15), (0.0, -0.085), (-0.045, -0.15), (-0.105, -0.20), (-0.15, -0.09), (-0.20, 0.03)], 0.02), T=0.045, w=0.06, step=0.03, mat=gloss('#ffffff', rough=0.15, sss=0.1))
            for s in (-1, 1): ball((0.062 * s, -0.047, 0.035), (0.018, 0.010, 0.026), ink(), n=9, m=7)
            tube([(-0.055, -0.050, -0.012), (0, -0.054, -0.042), (0.055, -0.050, -0.012)], 0.011, ink(), n=6, s=3)


brass_ = lambda: wall.brass('#f4c050', stain=0.26, light=0.13)


def blobs(rnd, box_, inside, size, tries=6000, gap=0.70):
    """Balls of foam thrown at a wall: they stay where there is room."""
    x0, z0, x1, z1 = box_; out = []
    for _ in range(tries):
        x, z = rnd.uniform(x0, x1), rnd.uniform(z0, z1); r = size(x, z) * rnd.uniform(0.70, 1.25)
        if inside(x, z, r) and all((x - a) ** 2 + (z - b) ** 2 > (gap * (r + q)) ** 2 for a, b, q in out): out.append((x, z, r))
    return out


def bubble(c, r):
    c = v3(*c); ball(c, r, soap(), n=34, m=22); glint(c + v3(-0.42, -0.80, 0.46) * r, (r * 0.17, r * 0.05, r * 0.11), 1.5, rot=(0, 0.7, -0.4)); glint(c + v3(0.45, -0.78, -0.48) * r, (r * 0.08, r * 0.04, r * 0.05), 0.9)


def foam(i):
    """The origin is the mouth, and the mouth stays open: one sees the real one through the foam."""
    tidy(); rnd = random.Random((5, 9, 3)[i]); hx, hz = ((0.36, 0.17), (0.42, 0.20), (0.46, 0.22))[i]
    out = lambda x, z, r: ((x / (hx + r * 0.80)) ** 2 + ((z + 0.02) / (hz + r * 0.80)) ** 2) > 1
    lip = [(hx * 1.25 * u + rnd.uniform(-0.03, 0.03), hz + 0.080 + 0.05 * i - 0.06 * u * u + rnd.uniform(-0.03, 0.03), rnd.uniform(0.065, 0.125) + 0.018 * i + 0.03 * abs(u)) for j, u in enumerate(np.linspace(-1, 1, 9))]          # under the nose it is thin
    if i == 0:
        ins = lambda x, z, r: out(x, z, r) and (x / 0.70) ** 2 + ((z + 0.15) / 0.47) ** 2 < 1 - r * 0.9 and z < 0.20; L = lip + blobs(rnd, (-0.8, -0.7, 0.8, 0.4), ins, lambda x, z: 0.165 - 0.10 * z, gap=0.62) + [(0.36, -0.56, 0.12), (0.39, -0.72, 0.075), (-0.62, -0.10, 0.13), (0.63, -0.08, 0.12)]; bulge = lambda x, z: 0.22 - 0.20 * x * x
    elif i == 1:
        ins = lambda x, z, r: out(x, z, r) and (x / 1.36) ** 2 + ((z + 0.36) / 0.98) ** 2 < 1 - r * 0.55 and z + r * 0.7 < 0.30 + 0.32 * smooth(0.40, 1.0, abs(x)); L = lip + blobs(rnd, (-1.4, -1.5, 1.4, 0.8), ins, lambda x, z: 0.21 - 0.05 * z, gap=0.60) + [(-0.22, -1.38, 0.15), (-0.27, -1.56, 0.085)]; bulge = lambda x, z: 0.50 - 0.26 * x * x - 0.10 * (z + 0.3) ** 2
    else:
        hw = lambda z: np.interp(z, [-3.66, -3.45, -3.1, -2.6, -1.9, -1.1, -0.3, 0.25, 0.75], [0.55, 1.15, 1.72, 2.16, 2.40, 2.38, 2.05, 1.62, 1.25]); ins = lambda x, z, r: out(x, z, r) and abs(x) + r * 0.62 < hw(z) and z + r * 0.75 < 0.33 + 0.30 * smooth(0.45, 1.0, abs(x)) - 0.35 * smooth(1.2, 2.2, abs(x)); L = lip + blobs(rnd, (-2.45, -3.6, 2.45, 1.0), ins, lambda x, z: 0.24 + 0.14 * smooth(0.0, 1.4, abs(x) - 0.25 * z), tries=16000, gap=0.56) + [(-0.62, -3.52, 0.26), (0.25, -3.60, 0.24), (0.52, -3.74, 0.15), (0.72, -3.72, 0.10), (0.84, -3.62, 0.065)]; bulge = lambda x, z: 0.95 - 0.13 * x * x - 0.05 * (z + 0.6) ** 2
    with front():
        parts = [ball((x, -bulge(x, z) + rnd.uniform(-0.05, 0.05) * (1 + i), z), (r, r, r * 0.95), suds(), n=20, m=14) for x, z, r in L]
        parts += [ball((x, -bulge(x, z) + r * 1.1, z), (r * 1.25, r * 0.8, r * 1.2), suds(), n=16, m=10) for x, z, r in L if out(x, z, r * 1.6) and z < 0.1 and abs(x) < 1.6]
        o = fuse(parts, suds(), voxel=(0.022, 0.030, 0.042)[i], smooth=1); H = Hide(o)
        spots = (((-0.66, -0.36, 0.085), (0.60, 0.10, 0.06)), ((-1.10, 0.20, 0.17), (0.98, -0.80, 0.21), (0.58, -0.52, 0.11), (-0.55, -0.88, 0.13), (1.24, -0.42, 0.10)), ((-1.72, 0.52, 0.30), (-2.02, 0.08, 0.17), (2.16, -1.72, 0.40), (2.26, -1.12, 0.20), (-2.02, -2.62, 0.32), (-2.30, -2.08, 0.16), (0.70, -1.62, 0.26), (0.98, -1.32, 0.12), (-0.72, -0.98, 0.20), (0.50, -2.72, 0.22), (-1.72, -0.72, 0.15), (-0.35, -2.0, 0.14)))[i]
        for x, z, r in spots: bubble(H.hit((x, -4, z), up=r * 0.35)[0], r)
        if i == 2:       # somebody lives here
            p = H.hit((1.22, -4, 0.02))[0]
            with at(p + v3(0, -0.14, -0.10), (0, -0.10, -0.12), 0.52): toys.duck()
            for x, y, z, r in ((-0.36, -0.12, -0.12, 0.17), (-0.10, -0.28, -0.17, 0.19), (0.20, -0.25, -0.16, 0.18), (0.44, -0.10, -0.10, 0.15)): ball(p + v3(x, y, z), r, suds(), n=22, m=14)


# ---------- coffee and toast ----------

def mug():
    """The origin is the middle of the cup. Do not wake it."""
    tidy(); bl, cr, ik = gloss('#62bdec', rough=0.16, coat=0.8), gloss('#fffaf0', rough=0.16, coat=0.8), ink('#3a3058')
    with at((0, 0, 0), (0.13, 0.05, 0)):
        o = lathe([(0.0, -0.75), (0.47, -0.75), (0.555, -0.72), (0.595, -0.60), (0.622, -0.10), (0.645, 0.45), (0.660, 0.68)], bl, n=72, s=5); H = Hide(o)
        lathe([(0.655, 0.655), (0.690, 0.69), (0.692, 0.745), (0.655, 0.780), (0.612, 0.765), (0.595, 0.70), (0.575, 0.48), (0.56, 0.30)], cr, n=72, s=4); lathe([(0, 0.565), (0.585, 0.565)], gloss('#8a4c2a', rough=0.10, coat=1.0), n=48); lathe([(0.50, 0.570), (0.54, 0.578), (0.585, 0.570)], clay('#d9a878', rough=0.6), n=48)
        tube([(0.56, 0, 0.42), (0.86, 0, 0.50), (1.07, 0, 0.24), (1.02, 0, -0.18), (0.78, 0, -0.42), (0.54, 0, -0.38)], [0.13, 0.115, 0.11, 0.11, 0.115, 0.13], bl, n=20, s=7, flat=(1.15, 1), side=(0, 1, 0))
        for s in (-1, 1):
            H.line([(0.245 * s + u * 0.150, -3, 0.115 - 0.085 * (1 - u * u)) for u in np.linspace(-1, 1, 9)], [0.014, 0.027, 0.031, 0.027, 0.014], ik, up=0.006); H.line([(0.245 * s + u * 0.12, -3, 0.375 + 0.05 * (1 - u * u) - 0.045 * u * s) for u in np.linspace(-1, 1, 5)], [0.010, 0.022, 0.010], ik, up=0.004)
            for k in (0.35, 0.85): x = 0.245 * s + 0.150 * k * s; z = 0.115 - 0.085 * (1 - k * k); H.line([(x, -3, z), (x + 0.045 * s, -3, z - 0.060)], [0.018, 0.007], ik, up=0.006)
            H.patch((0.385 * s, -1, -0.125), lambda a: (0.095 * sin(a), 0.066 * cos(a)), gloss('#ff9fae', rough=0.25), up=0.003, thick=0.006)
        H.patch((0.0, -1, -0.225), lambda a: (0.088 * sin(a), 0.112 * cos(a)), clay('#8a2f4a', rough=0.3, sss=0), up=0.004, thick=0.008); H.patch((0.0, -1, -0.285), lambda a: (0.058 * sin(a), 0.045 * cos(a)), clay('#ff8f9c', rough=0.3, sss=0), up=0.010, thick=0.008)
        # a drop that got away, and the spoon
        c = gloss('#8a4c2a', rough=0.10, coat=1.0); H.line([(-0.50, -3, 0.66), (-0.505, -3, 0.52), (-0.50, -3, 0.36)], [0.026, 0.022, 0.044], c, up=0.004); tube([(-0.505, -0.485, 0.80), (-0.52, -0.505, 0.72), (-0.505, -0.475, 0.62)], [0.030, 0.034, 0.024], c, n=10, s=3)
        tube([(-0.10, 0.20, 0.50), (-0.36, 0.26, 0.95), (-0.55, 0.30, 1.28)], [0.045, 0.045, 0.075], chrome(), n=14, s=5, flat=(1, 0.5), side=(1, 0, 0.5))


def rrect(w, h, r, n=8):
    """A rectangle with round corners, as points (x, z)."""
    return np.array([(sx * (w / 2 - r) + r * cos(a), sz * (h / 2 - r) + r * sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for a in np.linspace(a0, a0 + PI / 2, n)])


def toaster(on):
    """Stands on the origin and leans to us a little, so that one can see into the slots."""
    tidy(); ch, bk, red = chrome(win=(-0.52, -0.44, 0.19, 0.17)), gloss('#6a5a8c', rough=0.28, coat=0.5), gloss('#ff4b55', rough=0.18, coat=0.8); hot, dk = ember('#ff5c08', 0.72), ink('#453c5c')
    with at((0, 0, 0.32), (0.30, 0, 0)):
        o = ball((0, 0, 0.98), (1.0, 0.62, 0.84), ch, n=110, m=74, warp=cube(2.9)); H = Hide(o); ball((0, 0, 0.17), (1.04, 0.655, 0.15), bk, n=72, m=28, warp=cube(4.5))
        for x in (-0.72, 0.72): ball((x, -0.42, 0.03), (0.14, 0.14, 0.07), bk, n=18, m=10)
        down = lambda x, y, up=0.0: H.hit((x, y, 4), (0, 0, -1), up=up)[0]
        for y in (-0.255, 0.175):          # the slots lie on the curve of its back
            Q = rrect(1.40, 0.27, 0.12, n=7); Q = even(Q, 0.05, s=0); ring([down(x, y + z, 0.010) for x, z in Q], 0.038, chrome('#efe6f2', wave=0.0), n=9, s=1, side=(0, 0, 1))
            dough(Q, T=0.004, w=0.02, step=0.07, mat=hot if on else dk, bend=lambda x, y_, z, y=y: np.array([down(a, y + b, 0.006) for a, b in zip(x, z)]))
            if on: [tube([down(x, y + q, 0.018) for x in np.linspace(-0.62, 0.62, 9)], 0.015, ember('#ffd257', 1.0), n=6, s=1) for q in (-0.055, 0.0, 0.055)]
        # a heart to see by, ribs, the lever
        hp = [heart(0.27)(a) for a in np.linspace(0, TAU, 44, endpoint=False)]; H.patch((0, -1, 1.0), lambda a: heart(0.27)(a), hot if on else dk, up=0.004, thick=0.01, n=44); ring([H.hit((x, -3, 1.0 + z), up=0.012)[0] for x, z in hp], 0.030, chrome('#fff2dc', wave=0.0), n=8, s=1)
        for s in (-1, 1):
            for z in (0.76, 0.94, 1.12): H.line([(s * x, -3, z) for x in np.linspace(0.42, 0.80, 6)], [0.018, 0.026, 0.026, 0.012], chrome('#dcd8ec', wave=0.0), up=0.006)
        box((1.0, 0, 0.94), (0.05, 0.12, 0.86), dk, bev=0.02); z = 0.54 if on else 1.30; tube([(0.96, 0, z), (1.10, 0, z)], 0.045, ch, n=10, s=1); ball((1.155, -0.02, z), (0.10, 0.20, 0.115), red, n=26, m=16, warp=cube(3))
        # the button, and yesterday's crumbs
        with at(H.hit((0.0, -3, 0.50))[0], (PI / 2, 0, 0)): lathe([(0.10, -0.02), (0.115, 0.03), (0.09, 0.06), (0, 0.065)], red, n=26, s=2)
        for x, y, r in ((-0.90, -0.60, 0.045), (-0.80, -0.66, 0.030), (0.86, -0.64, 0.036)): ball((x, y, 0.32 - 0.02), (r * 1.2, r, r * 0.8), clay('#c98a4a', rough=0.9), n=9, m=6)


SLICE = [(-0.40, -0.645), (0.0, -0.655), (0.40, -0.645), (0.525, -0.56), (0.54, -0.25), (0.535, 0.05), (0.615, 0.20), (0.650, 0.37), (0.565, 0.55), (0.32, 0.635), (0.0, 0.615), (-0.32, 0.635), (-0.565, 0.55), (-0.650, 0.37), (-0.615, 0.20), (-0.535, 0.05), (-0.54, -0.25), (-0.525, -0.56)]


def toast(burnt=False):
    """The face is not painted on: it is what the toaster thinks of the bread."""
    tidy(); q = Noise(4); f = lambda x, z, k: fbm(q, (x * 0.80 + z * 0.60) * k, (z * 0.80 - x * 0.60) * k); arc = lambda x0, z0, r, a, b: [(x0 + r * cos(t), z0 + r * sin(t)) for t in np.linspace(rad(a), rad(b), 14)]
    outer = even(SLICE, 0.022)
    if burnt: k = to_edge(outer, [oval(0.17, c=(0.66, 0.64)), oval(0.10, c=(0.50, 0.70))]); outer = np.array([p if not (within(p[None], oval(0.17, c=(0.66, 0.64)))[0] or within(p[None], oval(0.11, c=(0.49, 0.69)))[0]) else p - v3(0.10, 0.085) * min(1, 8 * h) for p, h in zip(outer, k)])

    def paint(x, z, d):
        n = len(x); m = f(x, z, 3.0); g = f(x, z, 11.0); soft = lambda D, r, w: smooth(r + w, r, D + 0.009 * g)
        if not burnt:
            eyes = np.minimum(np.hypot((np.abs(x) - 0.215) / 0.62, (z - 0.13) / 0.95), 9); D = near(x, z, arc(0, 0.10, 0.36, 203, 337)) - 0.016 * np.cos(x * 4.2)
            return tone(n, '#f8d694', (smooth(0.42, 0.10, d + 0.07 * m) * 0.75, '#e2a354'), (smooth(0.05, 0.6, g) * 0.35, '#fff0c8'), (smooth(0.115, 0.055, d + 0.02 * m), '#b9702f'), (smooth(0.05, 0.02, d), '#a05a24'), (soft(D, 0.030, 0.10) * 0.75, '#c07a34'), (soft(D, 0.030, 0.028), '#5e2c16'), (soft(eyes * 0.8, 0.075, 0.09) * 0.75, '#c07a34'), (soft(eyes * 0.8, 0.075, 0.022), '#5e2c16'))
        e = np.hypot(np.abs(x) - 0.20, z - 0.08); pup = np.hypot(np.abs(x) - 0.185, z - 0.115); D = np.minimum.reduce([e - 0.112, near(np.abs(x), z, [(0.10, 0.345), (0.22, 0.315), (0.335, 0.245)]) - 0.012, near(x, z, [(u * 0.23, -0.27 + 0.045 * sin(u * 8.2)) for u in np.linspace(-1, 1, 25)]) - 0.012])
        return tone(n, '#5b4a50', (smooth(0.34, 0.06, d + 0.08 * m), '#43353d'), (smooth(0.15, 0.7, g) * 0.55, '#7d6a6a'), (smooth(0.07, 0.02, d), '#372b33'), (soft(D, 0.012, 0.040) * 0.6, '#a8764a'), (soft(D, 0.012, 0.016), '#ffdca2'), (soft(pup, 0.040, 0.016), '#372b33'))
    with front(), at((0, 0, 0), (0, 0.05 if burnt else -0.06, 0.12)):
        dough(outer, T=0.15, w=0.12, step=0.019, paint=paint, mat=crumb(rough=0.8, coat=0.0, pores=1.5), up=lambda x, z, d: -0.035 * smooth(0.06, 0.13, d))
        if not burnt:       # butter, on its way down
            y = gloss('#ffd94a', rough=0.12, coat=0.9, sss=0.2)
            with at((0.33, -0.150, 0.43), (0, 0.32, 0)): dough(oval(0.21, 0.13, wob=0.10, seed=3), T=0.03, w=0.06, step=0.03, mat=y); box((-0.02, -0.055, 0.02), (0.21, 0.09, 0.15), y, bev=0.035, rot=(0, 0.1, 0)); tube([(0.12, -0.02, -0.06), (0.16, -0.02, -0.20)], [0.03, 0.042], y, n=10, s=3)
        else:               # it has been hot
            with at((-0.40, -0.17, 0.34), (0, 0.25, 0)): tube([(0, 0, 0.09), (0, -0.01, 0.0), (0, 0, -0.05)], [0.008, 0.040, 0.052], gloss('#9fdcff', rough=0.05, coat=1.0), n=14, s=4)


# ---------- pancakes ----------

def cake(outer, holes=(), bend=None, seed=2, T=0.105, step=0.04, up=None):
    q = Noise(seed); r = random.Random(seed); dots = [(r.uniform(-1.4, 1.4), r.uniform(-1.4, 1.4), r.uniform(0.018, 0.045)) for _ in range(60)]

    def paint(x, z, d):
        m, g = fbm(q, (x * 0.8 + z * 0.6) * 1.7, (z * 0.8 - x * 0.6) * 1.7), fbm(q, (x * 0.8 + z * 0.6) * 6 + 5, (z * 0.8 - x * 0.6) * 6, 3); D = d + 0.07 * m + 0.02 * g; pit = np.min([np.hypot(x - a, z - b) - s for a, b, s in dots], axis=0)
        return tone(len(x), '#f9dda0', (smooth(0.05, 0.19, D) * 0.95, '#e39a45'), (np.exp(-((D - 0.24) / 0.09) ** 2) * 0.70, '#b9682a'), (smooth(0.20, 0.9, m) * 0.65, '#c4742f'), (smooth(-0.10, -0.75, m) * 0.55 * smooth(0.2, 0.4, d), '#f6bf6c'), (smooth(0.012, -0.012, pit) * 0.55 * smooth(0.1, 0.25, d), '#f7cd86'))
    return dough(outer, holes, T=T, w=0.11, step=step, paint=paint, bend=bend, up=up, mat=crumb(rough=0.50, coat=0.22, pores=0.8))


def pancake(i):
    """On its way through the air."""
    tidy(); O = oval(1.30, wob=0.022, n=150, seed=4)
    if i == 0:          # edge on: both ends hang
        def bend(x, y, z): s = np.abs(x); return np.stack([x * (1 - 0.055 * s * s), z * 0.96, 0.46 - y - 0.52 * s ** 2.1 + 0.07 * np.sin(x * 4.2 + 1.0) * s + 0.07 * np.cos(z * 3.0 + x * 1.5) - 0.10 * z * z], 1)
        with at((0.0, 0, 0.06), (0.10, -0.10, 0.0)): cake(O, bend=bend)
    elif i == 1:        # halfway round
        def bend(x, y, z): return np.stack([x, y - 0.13 * (x * x + z * z) + 0.10 * np.sin(2.4 * x + 0.8) * np.abs(x), z], 1)
        with front(), at((0, 0, 0.0), (0, 0.50, 0)), at((0, 0, 0), (-0.88, 0, 0)): cake(O, bend=bend, seed=5)
    else:               # full face
        a = lambda x, z: np.arctan2(z, x)
        def bend(x, y, z): r = np.hypot(x, z); return np.stack([x, y + 0.075 * r * r * np.sin(a(x, z) * 3 + 0.6) + 0.05 * r * r, z - 0.03 * r * r], 1)
        with front(), at((0, 0, 0), (-0.10, 0.0, 0.16)): cake(O, bend=bend, seed=8)


def mask():
    """It has landed on somebody. The origin is the middle of the face; one looks and shouts through real holes."""
    tidy(); a = np.linspace(0, TAU, 170, endpoint=False); k = 1 + 0.018 * np.sin(2 * a + 1) + 0.020 * np.sin(3 * a + 0.4); lo = np.clip(-np.sin(a), 0, 1) ** 1.3; O = np.c_[np.cos(a) * 1.48 * k, np.sin(a) * 1.40 * k - 0.04]; O = O * (1 + np.clip(-np.sin(a), 0, 1) ** 0.75 * (0.10 + 0.10 * np.cos(8.0 * (a - 5.30)) + 0.07 * np.cos(4.0 * (a - 4.2))))[:, None]
    holes = [oval(0.300, 0.335, c=(-0.415, 0.130), wob=0.05, n=44, seed=3), oval(0.310, 0.325, c=(0.420, 0.150), wob=0.05, n=44, seed=6), oval(0.400, 0.215, c=(0.0, -0.600), wob=0.05, n=50, seed=9)]

    def bend(x, y, z):
        r2 = x * x + z * z; far = 0.40 * np.minimum(r2, 2.4) - 0.62; nose = 0.42 * np.exp(-(x / 0.23) ** 2 - ((z + 0.15) / 0.19) ** 2); hang = np.clip(-0.95 - z, 0, 2)
        return np.stack([x, y + far - nose - 0.22 * hang + 0.05 * np.sin(x * 5 + 1) * np.clip(r2 - 1.0, 0, 1.2), z], 1)
    with front(): cake(O, holes, bend=bend, seed=11, T=0.10, step=0.036)


def pan():
    """The origin is the middle of the pan, the handle goes to the right."""
    tidy(); red, iron, st = gloss('#f4474f', rough=0.18, coat=0.8), clay('#6b6780', rough=0.36, sss=0.0, coat=0.35, lumps=0.7), chrome()
    with at((0, 0, 0), (0.36, 0.0, 0.0)):
        lathe([(0, -0.24), (1.10, -0.24), (1.24, -0.20), (1.42, 0.06), (1.49, 0.17), (1.515, 0.205), (1.49, 0.235), (1.45, 0.215)], red, n=88, s=3); lathe([(1.462, 0.22), (1.41, 0.12), (1.27, -0.10), (1.17, -0.15), (0, -0.155)], iron, n=88, s=3)
        for r in (0.42, 0.72, 1.02): hoop(r, 0.012, clay('#807c98', rough=0.4, sss=0), m=70, n=6).location = tuple(here((0, 0, -0.155)))
        # handle: a bracket, wood, a ring to hang it by
        tube([(1.56, 0, 0.05), (1.72, 0, 0.18), (2.05, 0, 0.27)], [0.16, 0.115, 0.13], st, n=16, s=5, flat=(1.25, 0.6), side=(0, 1, 0)); [ball((1.74, y, 0.285), (0.045, 0.045, 0.03), red, n=12, m=8) for y in (-0.07, 0.07)]
        tube([(1.98, 0, 0.27), (2.45, 0, 0.31), (3.10, 0, 0.30), (3.72, 0, 0.27), (4.02, 0, 0.25)], [0.150, 0.165, 0.180, 0.205, 0.165], wood('#e0a058', dark='#a8662e', axis=0, coat=0.5, rough=0.3), n=22, s=7, flat=(1.15, 0.82), side=(0, 1, 0)); tube([(2.02, 0, 0.275), (2.14, 0, 0.285)], 0.165, gloss('#ffd24e', rough=0.25), n=22, s=1, flat=(1.15, 0.85), side=(0, 1, 0), caps=(0.1, 0.1))
        ring([(4.16 + 0.17 * cos(a), 0.0, 0.24 + 0.17 * sin(a)) for a in np.linspace(0, TAU, 18, endpoint=False)], 0.036, wall.brass(), n=8, s=2)
        # butter in the shape of what the cook feels
        y = gloss('#ffd23c', rough=0.08, coat=1.0, sss=0.15)
        with at((-0.36, -0.12, -0.142), (-PI / 2, 0, 0)): dough(oval(0.56, 0.44, wob=0.12, n=90, seed=5), T=0.030, w=0.10, step=0.06, mat=gloss('#ffc53a', rough=0.06, coat=1.0))
        with at((-0.38, -0.10, -0.06), (-PI / 2 + 0.05, 0, 0)), at((0, 0, 0), (0, 0.25, 0)): dough(even([heart(0.34)(a) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.03), T=0.085, w=0.10, step=0.05, mat=y)
        for x, y_, r in ((0.30, 0.30, 0.06), (0.42, 0.14, 0.04), (0.18, -0.42, 0.05), (-0.98, 0.18, 0.045), (0.36, -0.30, 0.03), (-0.80, 0.42, 0.035)): ball((x, y_, -0.145), (r, r, r * 0.6), y, n=14, m=9)


SPRITES.update({
    'brush': dict(box=(-10, -9, 39, 11), make=brush), 'foam-0': dict(box=(-9, -5, 9, 9), make=lambda: foam(0)), 'foam-1': dict(box=(-16, -6, 16, 18), make=lambda: foam(1)), 'foam-2': dict(box=(-26, -9, 28, 41), make=lambda: foam(2)),
    'mug': dict(box=(-8, -15, 13, 10), make=mug), 'toaster': dict(box=(-12, -22, 14, 1), glow=[(0, -19, 13, '#ff9a3c')], make=lambda: toaster(True)), 'toaster-up': dict(box=(-12, -22, 14, 1), make=lambda: toaster(False)),
    'toast': dict(box=(-8, -8, 8, 8), make=toast), 'toast-burnt': dict(box=(-8, -8, 8, 8), make=lambda: toast(True)), 'pan': dict(box=(-16, -12, 45, 10), make=pan),
    **{f'pancake-{i}': dict(box=(-14, -14, 15, 15), make=(lambda i=i: pancake(i))) for i in range(3)}, 'pancake-mask': dict(box=(-16, -14, 17, 19), make=mask),
})


# ---------- iron and bells ----------

@cached
def iron(hex='#7480aa', rough=0.40):
    """Hammered, and painted by somebody who was in a hurry."""
    n = Nodes('iron'); L = n.loc(); v = n.add('TexVoronoi', {'Vector': L, 'Scale': 4.6}, feature='SMOOTH_F1').outputs[0]; a = n.noise(L, 2.6, 4, 0.6); c = n.blend(0.40, lin(hex), n.ramp(a, [(0.32, '#8c86a6'), (0.62, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, metal=0.25, rough=rough, coat=0.35, coatr=0.22, spec=0.5, normal=n.bump(v, 0.07, 0.75, n.bump(a, 0.05, 0.3)), glow=0.05, glowc=c); return n.m


def bone(w, h, p=3.2):
    """A strip with round ends, as a shape for Hide.patch."""
    return lambda a: (w * np.sign(sin(a)) * abs(sin(a)) ** (2 / p), h * np.sign(cos(a)) * abs(cos(a)) ** (2 / p))


def barbell():
    """The origin is the middle of the bar. Between the weights there is room for a head and two hands."""
    tidy(); ir, cr, st = iron(), clay('#fff0d2', rough=0.42, sss=0.0, lumps=0.6), chrome(); sag = lambda x: 0.13 - 0.018 * np.asarray(x, float) ** 2
    with front():
        X = np.linspace(-2.9, 2.9, 25); tube(np.stack([X, 0 * X, sag(X)], 1), 0.125, st, n=22, raw=True)
        for s in (-1, 1):
            X = np.linspace(0.70, 1.40, 12) * s; tube(np.stack([X, 0 * X, sag(X)], 1), 0.158, yarn('#f2505a', twist=6.5), n=20, raw=True, caps=(0.3, 0.3))
            with at((3.0 * s, 0, float(sag(3.0))), (0, 0.10 * s, 0)):
                H = Hide(ball((0, 0, 0), 1.2, ir, n=80, m=54))
                with at((0, 0, 0), (0, -s * PI / 2, 0)): lathe([(0.52, 1.02), (0.50, 1.20), (0.44, 1.245), (0.27, 1.26), (0.25, 1.30), (0.25, 1.46), (0.21, 1.50), (0.12, 1.505)], brass_(), n=48, s=2)
                on_ = lambda P: [(x + 0.02, -3, z) for x, z in P]
                pen(H, on_([(-0.71, 0.24), (-0.58, 0.37), (-0.52, 0.42), (-0.52, 0.20), (-0.52, -0.10), (-0.52, -0.40)]), 0.082, cr, up=0.02); pen(H, on_([(-0.72, -0.41), (-0.52, -0.41), (-0.32, -0.41)]), 0.078, cr, up=0.02)
                for x in (0.0, 0.52): ring([H.hit((x + 0.02 + 0.185 * cos(a), -3, 0.405 * sin(a)), up=0.02)[0] for a in np.linspace(0, TAU, 20, endpoint=False)], 0.080, cr, n=12, s=2, side=(0, 1, 0))
                if s > 0:       # it once fell on something
                    pk, pd = clay('#ffb9a0', rough=0.6, sss=0.0), clay('#ffe2cf', rough=0.7, sss=0.0)
                    for q in (0.55, -0.95): H.patch((0.50, -1, 0.74), bone(0.30, 0.085), pk, side=(cos(q), 0, sin(q)), up=0.018 if q > 0 else 0.030, thick=0.022, n=44)
                    H.patch((0.50, -1, 0.74), bone(0.095, 0.095), pd, side=(cos(0.55), 0, sin(0.55)), up=0.046, thick=0.02, n=36)
                else:           # and this is how one gets the air in
                    d = unit((-0.66, -0.42, 0.62))
                    with at(m=basis(d * 1.18, d)): lathe([(0.20, 0.0), (0.18, 0.045), (0.10, 0.06), (0.085, 0.20), (0.115, 0.215), (0.115, 0.27), (0.085, 0.285), (0, 0.29)], brass_(), n=28, s=2)


def alarm(s):
    """It is seven! s = -1, 1: which of its bells it is hitting. The origin is the ground under it; it dances on the other foot."""
    tidy(); red, br, cr, nv, bt = gloss('#f0434c', rough=0.13, coat=0.9), brass_(), clay('#fff3d6', rough=0.35, sss=0.0, coat=0.5, lumps=0.3), ink('#3a3058'), gloss('#4a90ea', rough=0.18, coat=0.8); st = chrome(wave=0.0)
    with front(), at((0.03 * s, 0, 0), (0, -0.12 * s, 0)):
        # legs: one stands, one kicks
        tube([(0, 0, 0.70), (0.02 * s, 0, 0.42), (0, 0, 0.16)], 0.085, st, n=14, s=4); shoe = lambda: (ball((0, 0, 0.13), (0.17, 0.20, 0.14), bt, n=26, m=16), ball((0.10 * -s, -0.13, 0.095), (0.24, 0.20, 0.115), bt, n=28, m=16), hoop(0.135, 0.045, gloss('#ffd24e', rough=0.2), m=26).__setattr__('location', tuple(here((0, 0, 0.26)) - here((0, 0, 0)))))
        shoe()
        tube([(0.44 * s, 0, 0.72), (0.76 * s, -0.04, 0.50), (0.98 * s, -0.10, 0.60)], [0.085, 0.080, 0.080], st, n=14, s=5)
        with at((1.12 * s, -0.12, 0.62), (0, -1.05 * s, 0)): shoe()
        with at((0, 0, 1.30), (0.05, 0, 0.10 * s)):
            with at((0, 0, 0), (PI / 2, 0, 0)):
                lathe([(0, -0.46), (0.62, -0.44), (0.90, -0.34), (1.02, -0.12), (1.04, 0.10), (1.00, 0.24), (0.90, 0.31)], red, n=80, s=4); lathe([(0.915, 0.27), (0.935, 0.33), (0.90, 0.385), (0.83, 0.390), (0.79, 0.34), (0.80, 0.28)], br, n=80, s=3); lathe([(0, 0.335), (0.50, 0.325), (0.82, 0.285)], cr, n=64, s=3)
                for i in range(12): a = i / 12 * TAU; q = 0.10 if i % 3 == 0 else 0.055; tube([(sin(a) * (0.735 - q), cos(a) * (0.735 - q), 0.318), (sin(a) * 0.735, cos(a) * 0.735, 0.310)], 0.030 if i % 3 == 0 else 0.021, nv, n=8, s=1)
            # a face; its nose holds the hands
            for q in (-1, 1): eye((0.285 * q, -0.32, 0.215), (0.12 * q, -1, 0), 0.215, 'wide', look=(0.75 * s, 0.35), s=q, big=0.52, lid='#f0434c', line=1.1)
            ball((0.10 * s, -0.325, -0.375), (0.245, 0.055, 0.215), clay('#8a2138', rough=0.35, sss=0.0), n=36, m=22); ball((0.10 * s, -0.365, -0.485), (0.150, 0.040, 0.085), clay('#ff8a96', rough=0.3, sss=0.0), n=24, m=14); box((0.10 * s, -0.365, -0.225), (0.24, 0.035, 0.085), gloss('#fffdf6'), bev=0.02)
            tube([(0, -0.415, -0.05), (0, -0.425, 0.30), (0, -0.42, 0.62)], [0.040, 0.046, 0.016], nv, n=12, s=4, flat=(1.25, 0.6), side=(1, 0, 0)); h = rad(210); tube([(0, -0.415, 0), (sin(h) * 0.26, -0.425, cos(h) * 0.26), (sin(h) * 0.47, -0.42, cos(h) * 0.47)], [0.046, 0.056, 0.018], nv, n=12, s=4, flat=(1.25, 0.6), side=(1, 0, 0)); ball((0, -0.44, 0), (0.095, 0.085, 0.095), red, n=24, m=16); glint((-0.03, -0.515, 0.035), 0.017, 1.6)
        # the bells, the hammer between them, the handle over all that
        for q in (-1, 1):
            hit = q == s
            with at((q * (0.53 if not hit else 0.60), 0, 2.13), (0, q * (0.42 if not hit else 0.66), 0)):
                tube([(0, 0, -0.10), (0, 0, 0.20)], 0.055, st, n=12, s=1); lathe([(0.0, 0.50), (0.07, 0.50), (0.09, 0.47), (0.07, 0.44), (0.20, 0.425), (0.35, 0.34), (0.42, 0.20), (0.445, 0.10), (0.475, 0.075), (0.47, 0.045), (0.42, 0.055), (0.38, 0.16), (0.0, 0.34)], br, n=56, s=3); ball((0, 0, 0.525), 0.062, red, n=16, m=10)
        tube([(0, 0, 2.12), (0.04 * s, -0.02, 2.36), (0.13 * s, -0.02, 2.56)], [0.036, 0.034, 0.034], st, n=10, s=4)
        with at((0.15 * s, -0.02, 2.60), (0, PI / 2 + 0.42 * s, 0)): lathe([(0, -0.135), (0.085, -0.135), (0.105, -0.11), (0.105, 0.11), (0.085, 0.135), (0, 0.135)], gloss('#ffd24e', rough=0.2), n=26, s=0, sharp=30)
        tube([(-0.30, 0.12, 2.06), (-0.33, 0.12, 2.55), (0, 0.12, 2.90), (0.33, 0.12, 2.55), (0.30, 0.12, 2.06)], 0.060, st, n=14, s=8, side=(0, 1, 0))


# ---------- hats. The origin is the top of the head; the head is a ball 25 across, and the brim must not hang over the eyes ----------

nap = lambda hex, own=0.06: wool(hex, scale=0.8, deep=0.22, own=own)          # own: yellow and white need a little light of their own, or they go green and grey
SUN = '#ffcf45'


def bowler():
    tidy(); f = nap('#5a78cc'); edge = nap('#4660b0')
    with at((0, 0, 0.10), (0.0, 0.10, 0)):
        up = lambda x, y, z, a: (x, y, z + 0.36 * (np.clip(np.hypot(x, y) - 1.05, 0, 1) / 0.68) ** 1.2 * np.abs(np.cos(a)) ** 2.2)
        dent = lambda x, y, z, a: (x, y, z - 0.10 * np.exp(-((x + 0.30) / 0.30) ** 2 - ((y + 0.35) / 0.30) ** 2) * (z > 0.3))
        spun([(1.03, -0.44), (1.06, -0.20), (1.07, 0.08), (1.00, 0.42), (0.80, 0.72), (0.44, 0.90), (0, 0.94)], f, dent, n=80, s=5)
        spun([(1.00, -0.42), (1.30, -0.46), (1.58, -0.42), (1.72, -0.33)], f, up, n=80, s=4); spun([(1.72, -0.33), (1.58, -0.37), (1.30, -0.40), (1.00, -0.36)], f, up, n=80, s=4); ring(np.stack(up(1.715 * np.cos(np.linspace(0, TAU, 60, endpoint=False)), 1.715 * np.sin(np.linspace(0, TAU, 60, endpoint=False)), np.full(60, -0.33), np.linspace(0, TAU, 60, endpoint=False)), 1), 0.052, edge, n=9, s=1, side=(0, 0, 1))
        lathe([(1.06, -0.36), (1.095, -0.32), (1.105, -0.14), (1.095, 0.00), (1.06, 0.04)], nap(SUN, 0.24), n=72, s=3)
        tube([(-1.42, -0.62, -0.20), (-1.50, -0.78, -0.42), (-1.46, -0.80, -0.62)], 0.017, yarn('#fff6e0'), n=6, s=4)
        with at((-1.46, -0.82, -0.64), (-0.1, 0.22, 0.10)): dough(even([(0, 0.0), (0.12, -0.08), (0.17, -0.20), (0.17, -0.55), (-0.17, -0.55), (-0.17, -0.20), (-0.12, -0.08)], 0.02, s=0), T=0.014, w=0.02, step=0.05, mat=clay('#fff8e6', rough=0.7, sss=0.0, lumps=0.4)); ball((0, -0.012, -0.11), (0.03, 0.012, 0.03), ink('#c98a5a'), n=12, m=7); dough(even([v3(0, -0.34) + heart(0.12)(a) for a in np.linspace(0, TAU, 30, endpoint=False)], 0.015), T=0.024, w=0.03, step=0.03, mat=gloss('#ff4e58', rough=0.3))
        # a bow at the side, a feather in it
        with at((0.86, -0.72, -0.16), (0, 0, 0.72)):
            for q in (-1, 1): ball((0.17 * q, -0.03, 0.0), (0.17, 0.075, 0.12), nap(SUN, 0.24), n=20, m=14, rot=(0, 0.2 * q, 0))
            ball((0, -0.08, 0), (0.07, 0.06, 0.09), nap(SUN, 0.24), n=14, m=10)
        plume([(0.90, -0.66, -0.10), (1.12, -0.56, 0.42), (1.18, -0.44, 0.92), (0.96, -0.32, 1.34)], 0.25, '#ff5a4e', '#ffb08a')


def plume(P, w, hex, hex2='#ffffff', side=(1, 0, 0.0), n=30, quill=0.030, gaps=((0.42, 1), (0.66, -1))):
    """A feather along the points P: a quill, and barbs that hold together except where somebody pulled."""
    C = spline(np.asarray(P, float), 10); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; L /= L[-1]; T, A, B = frames(C, side); g = np.random.default_rng(4); at_ = lambda M, t: np.array([np.interp(t, L, M[:, i]) for i in range(3)])
    tube([at_(C, t) for t in np.linspace(0, 0.97, 12)], np.linspace(quill, quill * 0.35, 12), gloss('#fff3dc', rough=0.35), n=8, s=2)
    pts, col = [], []
    N = n * 14
    for sgn in (-1, 1):
        for i in range(N):
            t = 0.13 + 0.87 * i / (N - 1); c, d, a, b = at_(C, t), at_(T, t), at_(A, t), at_(B, t); h = w * sin(PI * min(1.0, ((t - 0.10) / 0.93)) ** 0.72) ** 0.75; h *= 1 - 0.55 * sum(np.exp(-((t - q) / 0.018) ** 2) for q, k in gaps if k == sgn); h *= g.uniform(0.95, 1.03)
            e = [c + (a * sgn * h * u + d * h * 0.85 * u ** 1.5 + b * (g.uniform(-0.006, 0.006) - 0.10 * h * u * u)) for u in (0, 0.35, 0.7, 1.0)]; pts.append(e); k = clamp(0.5 + 0.5 * sin(t * 40 + sgn)) * 0.12; col.append(np.r_[np.array(mix(hex, hex2, clamp((t - 0.62) / 0.35) * 0.85 + k))[:3], 1])
    strands(room(np.array(pts)), 0.0125, fluff(painted=True, root=0.12, vary=0.12, light=0.14), col=np.array(col))


def tophat():
    """There is somebody in it already, and she has a lid of her own."""
    tidy(); f, f2, bd = nap('#2fa79a'), nap('#1f8a82'), nap('#ff9a3e'); lean = lambda z: 0.10 * np.clip(z, 0, 9) ** 1.6; X = lean(1.52)
    with at((0, 0, 0.02), (0.0, -0.09, 0)):
        up = lambda x, y, z, a: (x, y, z + 0.30 * (np.clip(np.hypot(x, y) - 1.05, 0, 1) / 0.62) ** 1.2 * np.abs(np.cos(a)) ** 2.2); sway = lambda x, y, z, a: (x + lean(z) + 0.035 * np.sin(z * 6), y, z - 0.10 * np.clip(z, 0, 9) * (x / 1.1))
        tall = spun([(1.02, -0.44), (0.99, -0.10), (0.94, 0.40), (0.97, 0.90), (1.09, 1.46), (1.10, 1.54), (1.05, 1.55), (0.98, 1.20), (0.90, 1.00), (0, 0.95)], f, sway, n=84, s=5)
        spun([(1.00, -0.42), (1.30, -0.46), (1.54, -0.42), (1.68, -0.33)], f, up, n=80, s=4); spun([(1.68, -0.33), (1.54, -0.37), (1.30, -0.40), (1.00, -0.36)], f, up, n=80, s=4); a = np.linspace(0, TAU, 60, endpoint=False); ring(np.stack(up(1.675 * np.cos(a), 1.675 * np.sin(a), np.full(60, -0.33), a), 1), 0.050, f2, n=9, s=1, side=(0, 0, 1)); q = sway(1.085 * np.cos(a), 1.085 * np.sin(a), np.full(60, 1.55), a); ring(np.stack(q, 1), 0.045, f2, n=9, s=1, side=(0, 0, 1))
        H = Hide(spun([(1.02, -0.36), (1.055, -0.32), (1.045, -0.10), (1.03, 0.10), (0.985, 0.14)], bd, sway, n=72, s=3))
        for a in np.linspace(-1.25, 1.25, 7): ball(H.hit((sin(a) * 3, -cos(a) * 3, -0.11), (-sin(a), cos(a), 0))[0], (0.085, 0.085, 0.085), nap('#fff3d8', 0.20), n=16, m=10)
        # a patch, sewn on in a hurry
        H = Hide(tall); H.patch((-0.40, -1, 0.66), bone(0.25, 0.23, p=5), nap(SUN, 0.20), up=0.012, thick=0.03, sew=yarn('#e8483e'), every=12, sr=0.017, side=(1, 0, 0.18))
        # she pushes the lid up with her head
        with at((X - 0.04, -0.24, 1.84)): critters.mousehead((0.02, 0.08, 0.12), 'open', 'open', k=0.47)
        tube([(X - 0.04, -0.06, 1.75), (X - 0.04, -0.06, 1.2)], [0.30, 0.42], felt(critters.FUR), n=20, s=3)
        for q in (-1, 0, 1): tube([(X - 0.04 + 0.05 * q, -0.10, 2.20), (X - 0.03 + 0.10 * q, -0.16, 2.42), (X - 0.02 + 0.19 * q, -0.24, 2.56)], [0.10, 0.075, 0.035], felt(critters.FUR), n=12, s=4)
        for q in (-0.52, 0.46): critters.fist((X + q, -1.06 * sqrt(1 - (q / 1.15) ** 2), 1.60 - 0.09 * q), 0.105, (0, -1, -0.3))
        with at((X + 0.02, -0.14, 2.62), (0.05, 0.12, 0)): lathe([(0, -0.05), (1.02, -0.05), (1.085, -0.03), (1.10, 0.0), (1.085, 0.03), (1.02, 0.05), (0, 0.06)], f, n=64, s=2); hoop(1.085, 0.045, f2, m=60, n=9)


def toque():
    """The egg was meant for the plate."""
    tidy(); w = cloth('#fffaf0', rough=0.9, wrinkle=0.5, sheen=0.3); band = cloth('#fff6e6', rough=0.85, wrinkle=0.4)
    with at((0, 0, 0.0), (0, 0.06, 0)):
        lathe([(1.02, -0.46), (1.09, -0.45), (1.11, -0.38), (1.115, 0.10), (1.09, 0.30), (1.04, 0.32)], band, n=90, s=3, wave=lambda a, z: 0.006 * np.cos(30 * a)); lathe([(1.105, -0.40), (1.135, -0.38), (1.135, -0.22), (1.105, -0.20)], nap('#ff6a5c'), n=80, s=2)

        def flop(x, y, z, a):
            h = np.clip(z - 0.25, 0, 3); r = np.hypot(x, y); w_ = 11 * a + 0.6 + 0.5 * np.sin(2 * a); k = 1 + (0.13 * (np.abs(np.sin(w_ / 2)) ** 0.55 - 0.75) + 0.03 * np.cos(5 * a + 1.0)) * np.clip((r - 0.45) / 0.8, 0, 1); x, y = x * k, y * k
            return x + 0.30 * h ** 1.3, y - 0.10 * h, z - 0.15 * h * np.clip(x + 0.2, -0.6, 3) + 0.05 * np.sin(3 * a + 1.0) * h
        H = Hide(spun([(1.03, 0.24), (1.14, 0.32), (1.46, 0.56), (1.64, 1.02), (1.56, 1.52), (1.18, 1.86), (0.60, 1.94), (0.0, 1.86)], w, flop, n=176, s=6))
        # an egg that turned too far
        O = oval(0.60, 0.47, wob=0.13, n=80, seed=12); d = unit((0.18, 0.86, -0.42)); dough(O, T=0.055, w=0.16, step=0.05, mat=gloss('#fffefa', rough=0.12, coat=0.9, sss=0.15), bend=onto(H, (-0.34, -1.3, 1.36), d, up=0.03)); p, n = H.hit(v3(-0.38, -1.3, 1.40) - d * 2, d)
        with at(m=basis(p + n * 0.09, n)): ball((0, 0, 0), (0.235, 0.235, 0.17), gloss('#ffb91e', rough=0.06, coat=1.0, sss=0.2), n=36, m=22)
        glint(p + n * 0.245 + v3(-0.09, 0, 0.055), (0.045, 0.02, 0.03), 1.6)
        # and a spoon to stir with
        tube([(0.76, -0.20, 1.35), (1.05, -0.28, 2.00), (1.22, -0.32, 2.40)], [0.065, 0.060, 0.065], wood('#dba05e', coat=0.3), n=12, s=4); ball((1.33, -0.35, 2.66), (0.22, 0.09, 0.32), wood('#dba05e', coat=0.3), rot=(0, 0.42, 0), n=30, m=20); ball((1.33, -0.425, 2.67), (0.145, 0.03, 0.235), wood('#b9793e', coat=0.3), rot=(0, 0.42, 0), n=24, m=14)


def crown():
    """For the king of the stairs. One stone is missing; a button does it too."""
    tidy(); g = gold(); N = 7; m = 28 * N; tip = [-PI / 2 + i / N * TAU for i in range(N)]
    a = np.arange(m) / m * TAU + tip[0]; q = np.abs(((np.arange(m) / 28.0 + 0.5) % 1) - 0.5) * 2; top = 0.24 + 0.86 * (1 - q) ** 1.25
    with at((0, 0, 0.0), (0, -0.10, 0)):
        R = []
        for r0, r1, k in ((1.085, 1.085, 0.0), (1.10, 1.115, 0.10), (1.10, 1.14, 0.35), (1.10, 1.19, 0.65), (1.10, 1.24, 0.92), (1.085, 1.235, 1.0), (1.04, 1.19, 1.0), (1.03, 1.17, 0.9), (1.02, 1.06, 0.3)): h = -0.40 + (top + 0.40) * k; r = r0 + (r1 - r0) * np.clip((h + 0.40) / 1.5, 0, 1) * 1.0 * (1 if k else 0); R.append(np.stack([np.cos(a) * r, np.sin(a) * r, h], 1))
        H = Hide(loft(R, g, cap=(False, False)))
        lathe([(1.03, -0.30), (1.03, 0.10), (0.92, 0.42), (0.62, 0.68), (0.28, 0.76), (0, 0.76)], nap('#e8364e'), n=60, s=4); ball((0, 0, 0.78), 0.11, g, n=20, m=14)
        for t in tip: ball((cos(t) * 1.23, sin(t) * 1.23, 1.17), 0.145, gloss('#fffaf0', rough=0.12, coat=1.0), n=24, m=16)
        # the edge: white fur with black tails in it
        with at((0, 0, -0.35)): o = hoop(1.10, 0.165, wool('#fffaf2', deep=0.12, own=0.10), m=72, n=16); fur(o, 12000, 0.075, 0.010, fluff('#fffaf4', root=0.12, light=0.18), wild=0.5, comb=(0, 0, -0.4), bend=0.4)
        for t in np.linspace(-PI, 0, 9): e = v3(cos(t), sin(t), 0); tube([e * 1.30 + v3(0, 0, -0.26), e * 1.345 + v3(0, 0, -0.36), e * 1.30 + v3(0, 0, -0.47)], [0.022, 0.050, 0.012], nap('#5c4f7c'), n=9, s=4)
        # stones
        for t, hx, kind in ((-PI / 2, '#ff3f5e', 'heart'), (-PI / 2 - TAU / N, '#35c98a', 'drop'), (-PI / 2 + TAU / N, '#4aa4ff', 'button'), (-PI / 2 - 2 * TAU / N, '#b06cf0', 'drop'), (-PI / 2 + 2 * TAU / N, '#ffb02e', 'drop')):
            d = v3(-cos(t), -sin(t), 0); c = v3(cos(t), sin(t), 0) * 1.2 + v3(0, 0, 0.27); sd = v3(-sin(t), cos(t), 0)
            if kind == 'heart': dough(even([heart(0.27)(u) for u in np.linspace(0, TAU, 40, endpoint=False)], 0.03), T=0.085, w=0.13, step=0.04, mat=gloss(hx, rough=0.06, coat=1.0), bend=onto(H, c, d, sd, up=0.04))
            elif kind == 'drop':
                p, n = H.hit(c - d * 2, d)
                with at(m=basis(p, n, (0, 0, 1))): ball((0, 0, 0.03), (0.17, 0.215, 0.10), gloss(hx, rough=0.06, coat=1.0), n=30, m=18); ring([(cos(u) * 0.18, sin(u) * 0.225, 0.01) for u in np.linspace(0, TAU, 30, endpoint=False)], 0.032, g, n=8, s=1, side=(0, 0, 1))
            else:
                p, n = H.hit(c - d * 2, d)
                with at(m=basis(p, n, (0.25, 0, 1))):
                    lathe([(0, 0.02), (0.13, 0.02), (0.145, 0.05), (0.185, 0.075), (0.21, 0.05), (0.21, 0.0), (0.18, -0.02)], gloss(hx, rough=0.25), n=36, s=2)
                    for x, y in ((-1, -1), (1, -1), (-1, 1), (1, 1)): ball((x * 0.052, y * 0.052, 0.025), (0.024, 0.024, 0.012), ink('#23406e'), n=10, m=6)
                    for x in (-1, 1): tube([(x * 0.052, x * 0.052, 0.030), (0, 0, 0.055), (-x * 0.052, -x * 0.052, 0.030)] if x > 0 else [(-0.052, 0.052, 0.030), (0, 0, 0.060), (0.052, -0.052, 0.030)], 0.014, yarn('#fff6e0'), n=6, s=3)


def flowerpot():
    """Upside down it is a hat, and the daisy does not mind."""
    tidy(); t = clay('#e58a58', rough=0.75, sss=0.05, lumps=1.6); t2 = clay('#d9784a', rough=0.75, sss=0.05, lumps=1.6); gr = nap('#6cc24e')
    with at((0, 0, 0.0), (0, -0.09, 0)):
        lathe([(1.04, -0.52), (1.24, -0.53), (1.32, -0.47), (1.33, -0.10), (1.295, -0.035), (1.05, -0.02)], t, n=80, s=3); H = Hide(lathe([(1.09, -0.04), (1.055, 0.05), (0.86, 1.04), (0.80, 1.115), (0.70, 1.135), (0.24, 1.13), (0.17, 1.10), (0.15, 1.0)], t, n=80, s=3)); lathe([(0, 1.07), (0.20, 1.09)], clay('#6a4034', rough=0.95, sss=0), n=24)
        H.line([(-0.62, -3, 0.98), (-0.52, -3, 0.72), (-0.62, -3, 0.52), (-0.50, -3, 0.30)], [0.016, 0.020, 0.014, 0.004], ink('#8a4a34'), up=0.001)
        # the daisy
        P = [(0, 0, 1.02), (-0.05, -0.02, 1.42), (0.10, -0.06, 1.86), (0.26, -0.14, 2.12)]; tube(P, [0.075, 0.062, 0.058, 0.055], gr, n=12, s=6)
        for q, z in ((-1, 1.24), (1, 1.38)):
            leaf = [(0.0, 0.0), (0.16, 0.15), (0.40, 0.20), (0.66, 0.10), (0.80, 0.0), (0.66, -0.08), (0.40, -0.16), (0.16, -0.12)]
            with at((-0.02, -0.02, z), (0, 0, 0), (q, 1, 1)), at((0, 0, 0), (0, -0.52 if q > 0 else -0.36, 0)): dough(even(leaf, 0.04), T=0.035, w=0.06, step=0.045, mat=gr, bend=lambda x, y, z: np.stack([x, y - 0.10 * np.sin(x * 3), z - 0.22 * x * x], 1)); tube([(0.05, -0.05, 0.0), (0.35, -0.14, -0.02), (0.70, -0.13, -0.10)], [0.018, 0.016, 0.006], nap('#a5e07a'), n=6, s=4)
        o = unit((0.05, -1.0, 0.30)); c = v3(0.28, -0.20, 2.22); daisy(c, o, r=0.70, n=13, petal='#fffdf6', mid='#ffcf2e', seed=5)
        with at(m=basis(c, o, (0.12, 0, 1))):
            ball((0, 0, 0.040), (0.246, 0.246, 0.172), wool('#ffce2e', fuzz=1.6, scale=3, deep=0.18, own=0.28), n=26, m=18)
            for q in (-1, 1): ball((0.085 * q, 0.045, 0.195), (0.028, 0.042, 0.018), ink(), n=12, m=8); ball((0.150 * q, -0.030, 0.172), (0.034, 0.022, 0.012), nap('#ff9a52'), n=10, m=6)
            tube([(-0.075, -0.045, 0.194), (0, -0.090, 0.194), (0.075, -0.045, 0.194)], [0.010, 0.018, 0.010], ink(), n=7, s=4)
        # somebody on his way up
        with at((0.56, -1.05, -0.03), (0, 0, 0.44)):
            sn = clay('#ffdfa8', rough=0.4, sss=0.1, coat=0.3); tube([(-0.40, 0, 0.040), (-0.14, 0, 0.065), (0.18, 0, 0.075), (0.36, 0, 0.12), (0.45, 0, 0.23), (0.49, 0, 0.31)], [0.026, 0.075, 0.085, 0.080, 0.085, 0.070], sn, n=14, s=5)
            with at((-0.04, -0.01, 0.250), (PI / 2, 0, 0)): b = np.linspace(0, TAU * 2.1, 46); tube(np.stack([np.cos(b) * 0.0165 * (1 + b), np.sin(b) * 0.0165 * (1 + b), 0 * b], 1), 0.026 + 0.0060 * b, gloss('#ff7aa8', rough=0.25), n=12, s=1, raw=True, side=(0, 0, 1))
            for q in (-1, 1): tube([(0.50, 0.03 * q, 0.34), (0.53, 0.05 * q, 0.47)], [0.016, 0.012], sn, n=6, s=2); ball((0.535, 0.052 * q, 0.49), 0.034, ink(), n=10, m=7)
            tube([(0.525, -0.045, 0.265), (0.505, -0.075, 0.245), (0.47, -0.085, 0.260)], 0.010, ink(), n=6, s=3)


def lampshade():
    """The light is on, somebody is at home."""
    tidy(); sh = shade_('#ffb878'); N = 34
    with at((0, 0, 0.09), (0, 0.13, 0)):
        pl = lambda x, y, z, a: (x * (1 + 0.016 * np.cos(N * a)), y * (1 + 0.016 * np.cos(N * a)), z)
        silk = spun([(1.50, -0.30), (1.30, 0.02), (1.06, 0.48), (0.86, 1.02)], sh, pl, n=N * 8, s=5); lathe([(0.86, 0.99), (0.60, 0.99), (0.10, 1.00), (0, 1.0)], nap('#ffd9a8'), n=40)
        for r, z, w in ((1.515, -0.30, 0.060), (0.865, 1.02, 0.055)): a = np.linspace(0, TAU, 90, endpoint=False); ring(np.stack([np.cos(a) * r, np.sin(a) * r, np.full(90, z)], 1), w, yarn('#f2555a', twist=8), n=10, s=1, side=(0, 0, 1))
        # flowers round it, as at grandmother's
        H = Hide(silk)
        for t, z, k in ((-1.95, 0.30, 1.0), (-1.38, 0.52, 0.9), (-0.86, 0.22, 1.1), (-2.52, 0.55, 0.8), (-0.35, 0.60, 0.8), (-1.58, 0.02, 0.75)):
            d = v3(-cos(t), -sin(t), 0); p, n = H.hit(v3(0, 0, z) - d * 4, d)
            with at(m=basis(p, n, (0, 0, 1)), k=1):
                for j in range(5): u = j / 5 * TAU + z; ball((cos(u) * 0.085 * k, sin(u) * 0.085 * k, 0.010), (0.058 * k, 0.058 * k, 0.022), nap('#ff6f86' if z != 0.52 else '#fff3da'), n=12, m=8)
                ball((0, 0, 0.022), (0.045 * k, 0.045 * k, 0.026), nap('#ffe06a', 0.25), n=10, m=7)
        # tassels, short enough to look out under them
        for i in range(30):
            t = i / 30 * TAU + 0.05; e = v3(cos(t), sin(t), 0); hx = ('#f2555a', '#ffd45e')[i % 2]; p = e * 1.53 + v3(0, 0, -0.34)
            if sin(t) > 0.35: continue
            ball(p + v3(0, 0, -0.035), 0.055, nap(hx), n=12, m=8); tube([p + v3(0, 0, -0.06), p + v3(0, 0, -0.15), p + e * 0.015 + v3(0, 0, -0.27)], [0.036, 0.056, 0.066], yarn(hx, twist=1.0), n=10, s=3, caps=(1, 0.2))
        # the string one pulls
        Q = [(1.22, -0.62, -0.32), (1.26, -0.66, -0.66), (1.24, -0.66, -1.02)]
        for q in spline(np.array(Q), 5): ball(q, 0.034, brass_(), n=10, m=7)
        ball((1.24, -0.66, -1.12), (0.065, 0.065, 0.10), gloss('#ff5a5e', rough=0.2), n=16, m=12); ball((0, 0, 1.12), 0.10, brass_(), n=20, m=14)


@cached
def shade_(hex, k=0.42):
    """Silk with a light behind it, brightest where the bulb is."""
    n = Nodes('silk'); z = n.add('SeparateXYZ', {0: n.loc()}).outputs[2]; g = n.ramp(n.m1('ADD', n.m1('MULTIPLY', z, 0.75), 0.25), [(0.0, '#d2603a'), (0.35, '#ffc06a'), (0.60, '#ffe6a0'), (1.0, '#e58a50')]); a = n.noise(n.loc(), 30, 3, 0.7)
    n.set(color=lin(hex), rough=0.75, sheen=0.3, spec=0.2, normal=n.bump(a, 0.01, 0.3), glow=k, glowc=g); return n.m


def birthday():
    """Three candles, and already a slice gone."""
    tidy(); ic = gloss('#ff9fc0', rough=0.20, coat=0.7, sss=0.15); wh = gloss('#fffdf8', rough=0.35, coat=0.3); sp = sponge()
    with at((0, 0, 0.0), (0, 0.07, 0)):
        # a plate
        lathe([(0, -0.40), (1.40, -0.40), (1.50, -0.345), (1.545, -0.30), (1.55, -0.275), (1.50, -0.285), (1.38, -0.345), (0, -0.345)], gloss('#8fd8e8', rough=0.15, coat=0.8), n=80, s=2)
        body = lathe([(0, -0.34), (1.14, -0.34), (1.17, -0.30), (1.17, 0.44), (1.10, 0.52), (0, 0.52)], sp, n=96, s=0)
        # icing: over the top and down the sides as far as it liked
        rnd = random.Random(5); m = 120; b = np.arange(m) / m * TAU; drop = np.zeros(m)
        for i in range(17): c = i / 17 * TAU + rnd.uniform(-0.06, 0.06); d = np.abs((b - c + PI) % TAU - PI); drop = np.maximum(drop, rnd.uniform(0.18, 0.50) * np.sqrt(np.clip(1 - (d / 0.135) ** 2, 0, 1)))
        R = [np.stack([np.cos(b) * r, np.sin(b) * r, np.full(m, z)], 1) for r, z in ((0.02, 0.60), (0.6, 0.60), (1.06, 0.595), (1.16, 0.565), (1.215, 0.49))] + [np.stack([np.cos(b) * r, np.sin(b) * r, 0.44 - (drop + 0.05) * k], 1) for r, k in ((1.235, 0.0), (1.245, 0.45), (1.25, 0.8), (1.225, 0.96), (1.16, 1.0))]
        icing = loft(R, ic, cap=(True, False)); q0, q1 = -0.98, -0.40; W_ = [(0.10 * cos(-0.7), 0.10 * sin(-0.7)), *[(3 * cos(t), 3 * sin(t)) for t in (q0, q1)]]
        for o, mt in ((body, sp), (icing, ic)):
            V = [(x, y, z) for z in (-0.335, 2) for x, y in W_]; c = mk(V, [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], sp, smooth=False); carve(o, c, smooth=0); o.data.set_sharp_from_angle(angle=rad(40))
        # rosettes, cherries
        for i in range(12):
            t = i / 12 * TAU + 0.10; inside = q0 - 0.14 < ((t + PI) % TAU) - PI < q1 + 0.14
            if inside: continue
            p = v3(cos(t) * 0.95, sin(t) * 0.95, 0.58); u = np.linspace(0, TAU * 2.6, 30); tube(p + np.stack([np.cos(u) * 0.13 * (1 - u / u[-1]), np.sin(u) * 0.13 * (1 - u / u[-1]), 0.03 + 0.17 * (u / u[-1])], 1), np.linspace(0.075, 0.030, 30), wh, n=9, s=1, raw=True)
            if i % 2 == 0: ball(p + v3(0, 0, 0.255), 0.105, gloss('#f0304a', rough=0.06, coat=1.0), n=22, m=14); glint(p + v3(-0.035, -0.085, 0.305), 0.018, 1.6)
        # hundreds and thousands
        for i in range(46): t, r = rnd.uniform(-PI, PI), rnd.uniform(0.2, 0.78); u = rnd.uniform(0, PI); p = v3(cos(t) * r, sin(t) * r, 0.612); e = v3(cos(u), sin(u), 0) * 0.04; (tube([p - e, p + e], 0.017, gloss(rnd.choice(('#4aa4ff', '#ffd23e', '#ffffff', '#6cd06a', '#ff5a5e')), rough=0.3), n=6, s=1) if not q0 < t < q1 else None)
        # candles
        for x, y, h, hx, lean in ((-0.46, 0.06, 0.62, '#4aa4ff', -0.10), (0.02, 0.30, 0.78, '#ffd23e', 0.02), (0.42, 0.10, 0.60, '#5fcf78', 0.14)):
            with at((x, y, 0.58), (0, lean, 0)):
                tube([(0, 0, 0), (0, 0, h)], 0.088, paste('#ffffff', hx, 3.0, 0.9), n=20, s=3, caps=(0, 0.3)); tube([(0, 0, h), (0.01, 0, h + 0.10)], 0.014, ink(), n=6, s=1)
                lathe([(0, 0), (0.055, 0.035), (0.088, 0.11), (0.070, 0.20), (0.030, 0.30), (0, 0.36)], flame(), n=20, s=4).location = tuple(here((0.01, 0, h + 0.06)) - here((0, 0, 0)))


@cached
def flame():
    n = Nodes('flame'); z = n.add('SeparateXYZ', {0: n.loc()}).outputs[2]; n.set(color=lin('#201000'), spec=0.0, glow=1.05, glowc=n.ramp(z, [(0.0, '#ff9a2e'), (0.10, '#fff2a8'), (0.20, '#ffd34a'), (0.36, '#ff8a1e')])); return n.m


@cached
def sponge():
    """Sponge, jam, sponge, cream, sponge."""
    n = Nodes('sponge'); L = n.loc(); z = n.add('SeparateXYZ', {0: L}).outputs[2]; w = n.m1('MULTIPLY', n.m1('SUBTRACT', n.noise(L, 5, 2), 0.5), 0.05); a = n.noise(L, 16, 3, 0.7)
    c = n.ramp(n.m1('ADD', n.m1('ADD', z, 0.40), w), [(0.0, '#f6cf7e'), (0.27, '#f6cf7e'), (0.28, '#e8344e'), (0.355, '#e8344e'), (0.365, '#f6cf7e'), (0.60, '#f6cf7e'), (0.61, '#fffaf0'), (0.69, '#fffaf0'), (0.70, '#f6cf7e'), (1.0, '#f6cf7e')])
    c = n.blend(0.35, c, n.ramp(a, [(0.35, '#d9a060'), (0.6, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.85, spec=0.15, normal=n.bump(a, 0.04, 0.7), glow=0.05, glowc=c); return n.m


SPRITES.update({
    'barbell': dict(box=(-43, -13, 43, 14), make=barbell), 'alarm-0': dict(box=(-14, -31, 14, 1), make=lambda: alarm(-1)), 'alarm-1': dict(box=(-14, -31, 14, 1), make=lambda: alarm(1)),
    'hat-bowler': dict(box=(-20, -14, 19, 13), make=bowler), 'hat-top': dict(box=(-19, -31, 19, 9), make=tophat), 'hat-chef': dict(box=(-16, -29, 22, 8), make=toque), 'hat-crown': dict(box=(-16, -17, 16, 10), make=crown),
    'hat-pot': dict(box=(-15, -31, 15, 10), make=flowerpot), 'hat-lamp': dict(box=(-18, -15, 17, 15), make=lampshade), 'hat-cake': dict(box=(-17, -19, 17, 9), make=birthday, glow=[(-4.4, -14.5, 8, '#ffcc66'), (1.6, -16.2, 8, '#ffcc66'), (6.3, -13.6, 8, '#ffcc66')]),
})


# ---------- the hen ----------

CREAM_, HACKLE, TAIL_ = ('#fff6e6', '#ffeccc', '#fffaf0'), ('#ffcf86', '#f8b964', '#ffdca2'), ('#f0955a', '#e27a44', '#ffc079')


def nest(seed=7, n=95):
    """Straw round the head, the same in both pictures."""
    r = random.Random(seed); m = [clay(h, rough=0.7, sss=0.0, lumps=0.2) for h in ('#ffd873', '#f2b94e', '#ffe9a8')]
    for i in range(n):
        a, d, R, z, b = r.uniform(0, TAU), r.uniform(0.35, 0.80), r.uniform(1.00, 1.24), r.uniform(-0.40, -0.02), r.uniform(-0.12, 0.12); q = [a + d * (t - 0.5) for t in (0, 0.35, 0.7, 1.0)]; o = r.uniform(0.02, 0.20)
        tube([(cos(t) * (R + o * k), sin(t) * (R + o * k), z + b * (k - 0.5) + 0.03 * k) for t, k in zip(q, (0, 0.2, 0.55, 1.0))], [0.030, 0.034, 0.032, 0.022], m[i % 3], n=6, s=3)


def hen(up):
    """She sits on the origin, looking right. up: the nest has moved! She stands on it and turns to us, wings out."""
    tidy(); rnd = random.Random(3); red = nap('#f5394a', 0.10); nest(); pick = lambda c: lambda d, r: r.choice(c)
    with at((0.02, 0, 0.44 if up else 0.02), (0, 0, rad(24 if up else 64))), at((0, 0, 0), (-0.12 if up else 0.0, 0, 0)):
        hd = v3(0, -0.92, 2.06) if up else v3(0, -0.84, 1.62); nk = v3(0, -0.60, 0.95)
        ball((0, 0.02, 0.62), (0.90, 1.06, 0.78), nap(CREAM_[1], 0.10), n=48, m=32); ball((0, 0.66, 0.92), (0.46, 0.56, 0.46), nap(CREAM_[1], 0.10), n=30, m=20)
        with at((0, 0.02, 0.62), (PI / 2, 0, 0)): birds.plumage((0, 0, 0), (0.90, 0.78, 1.06), (3, 14, 30, 46, 62, 78, 94, 110, 126, 142), 0.155, 0.40, pick(CREAM_), seed=2, lift=0.14, spread=1.45, keep=None if up else lambda d: d[1] > -0.62)
        tube([nk + v3(0, 0.18, -0.32), nk, lerp(nk, hd, 0.6) + v3(0, 0.05, 0), hd], [0.62, 0.52, 0.36, 0.30], nap(HACKLE[0], 0.12), n=30, s=6)
        # hackles: they hang from the head and lie on the shoulders
        for j, t in enumerate((0.12, 0.34, 0.56, 0.78, 1.0) if up else (0.15, 0.50, 0.90)):
            c = lerp(hd + v3(0, 0.03, -0.12), nk + v3(0, 0.02, 0.02), t); R = lerp(0.30, 0.55, t); m = int(11 + 9 * t); A = [(i + 0.5 * (j % 2)) / m * TAU for i in range(m)]
            birds.flakes([c + v3(sin(a) * R, -cos(a) * R, 0) for a in A], [v3(sin(a), -cos(a), 0.35) for a in A], [v3(sin(a) * 0.45, -cos(a) * 0.45, -1) for a in A], 0.44, 0.115, [rnd.choice(HACKLE) for _ in A], lift=0.22 if up else 0.10, pointy=0.45, seed=j + 3)
        # the tail stands up at the back; when she gets a fright it opens like a fan
        if up:
            for y, l, cs, q in ((1.00, 1.30, TAIL_, 9), (0.90, 1.02, TAIL_, 8), (0.80, 0.72, CREAM_, 7)):
                A = np.linspace(rad(20), rad(160), q); birds.flakes([v3(0.10 * cos(a), y, 1.05 + 0.10 * sin(a)) for a in A], [v3(0, -1, 0.1)] * q, [v3(cos(a), 0.15, sin(a)) for a in A], l, 0.165, [cs[i % 3] for i in range(q)], lift=0.05, seed=q, thick=0.03)
        else:
            for j, (x, l, cs) in enumerate(((0.0, 1.02, TAIL_), (0.15, 0.90, TAIL_), (-0.15, 0.90, TAIL_), (0.27, 0.62, CREAM_), (-0.27, 0.62, CREAM_))):
                A = [rad(q) for q in np.linspace(22, 96, 6)]; sg = 1 if x >= 0 else -1; birds.flakes([v3(x, 0.80 + 0.10 * cos(a), 0.98 + 0.10 * sin(a)) for a in A], [v3(sg, 0.15, 0)] * 6, [v3(0.16 * sg, cos(a), sin(a)) for a in A], l, 0.155, [rnd.choice(cs) for _ in A], lift=0.05, seed=j + 11, thick=0.03)
        # wings
        for s in (-1, 1):
            if up: birds.wing((0.70 * s, -0.22, 1.02), (0.74 * s, -0.10, 0.72), (0.62 * s, 0.10, -0.80), 1.62, 0.92, (CREAM_[2], CREAM_[1], HACKLE[1]), n=7, bar=HACKLE[2], seed=4 + s, thick=1.1)
            else:
                ball((0.80 * s, 0.06, 0.70), (0.17, 0.66, 0.40), nap(HACKLE[2], 0.10), n=26, m=18, rot=(-0.20, 0, 0))
                for j, (y, z, m, l, cs) in enumerate(((0.36, 0.54, 5, 0.62, TAIL_), (0.10, 0.60, 5, 0.52, HACKLE), (-0.18, 0.68, 5, 0.44, CREAM_), (-0.42, 0.74, 4, 0.36, CREAM_))): birds.flakes([v3((0.93 + 0.02 * j) * s, y + 0.05 * i, z - 0.24 + 0.125 * i) for i in range(m)], [v3(s, -0.1, 0.1)] * m, [v3(-0.05 * s, 1, 0.16 - 0.03 * i) for i in range(m)], l, 0.115, [rnd.choice(cs) for _ in range(m)], lift=0.05, seed=j + 21)
        # head
        with at(hd, (0.05 if up else 0.12, 0.12 if up else -0.06, -0.30 if up else -0.62)):
            ball((0, 0, 0), (0.355, 0.365, 0.355), nap(CREAM_[0], 0.10), n=36, m=24); ball((0, 0.10, -0.18), (0.34, 0.32, 0.30), nap(HACKLE[2], 0.10), n=28, m=18)
            for y, z, r in ((-0.28, 0.36, 0.115), (-0.12, 0.47, 0.145), (0.07, 0.49, 0.150), (0.24, 0.40, 0.125)): tube([(0, y * 0.72, 0.24), (0, y, z), (0, y * 1.10, z + (0.16 if up else 0.09))], [r * 1.05, r, r * 0.80], red, n=16, s=4, flat=(0.62, 1), side=(1, 0, 0))
            birds.bill((0, -0.33, -0.03), (0, -1, -0.08), 0.36 if up else 0.34, 0.145 if up else 0.135, '#ffa42e', gape=1.25 if up else 0.0)
            for s in (-1, 1):
                ball((0.075 * s, -0.36, -0.30 - (0.08 if up else 0)), (0.075, 0.065, 0.135), red, n=18, m=12); ball((0.24 * s, -0.20, -0.09), (0.12, 0.10, 0.10), nap('#ff7d74', 0.10), n=16, m=10)
                if up: eye((0.180 * s, -0.255, 0.125), (0.34 * s, -1, 0.10), 0.165, 'wide', look=(0.0, -0.85), s=s, lid=CREAM_[0], big=0.44, line=1.0)
                else: eye((0.165 * s, -0.255, 0.090), (0.42 * s, -1, 0.05), 0.125, 'half', look=(0.25, -0.25), s=s, lid='#ffb27a', al=74, big=0.66, lash=2, line=1.2)
    if up:
        for q in (-1, 1): leg = clay('#ff9a34', rough=0.45, sss=0.1); x = 0.06 + 0.26 * q; tube([(x, -0.10, 0.62), (x + 0.04 * q, -0.22, 0.30), (x + 0.02 * q, -0.20, 0.08)], [0.075, 0.058, 0.055], leg, n=12, s=4); birds.claw((x + 0.02 * q, -0.20, 0.02), '#ff9a34', k=1.15, turn=0.25 * q)


def egg():
    """Still warm. The origin is the ground under it."""
    tidy(); g = np.random.default_rng(8); D = _beasts.dots(260) + g.normal(0, 0.12, (260, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; R = g.uniform(0.015, 0.075, 260) * (g.random(260) < 0.62)

    def paint_(V): U = V / np.linalg.norm(V, axis=1)[:, None]; d = np.min(np.arccos(np.clip(U @ D.T, -1, 1)) - R[None], axis=1); h = np.array([heart(0.21)(a) for a in np.linspace(0, TAU, 40, endpoint=False)]) + (0.10, 0.10); Q = np.c_[V[:, 0], V[:, 2]]; e = np.where(V[:, 1] < 0, np.where(within(Q, h), -1, 1) * to_edge(Q, [h]), 1.0); d = np.where(e < 0.10, e, d); return tone(len(V), '#f7c896', (np.clip(0.5 - U[:, 2] * 0.6, 0, 1) * 0.45, '#f0a56c'), (smooth(0.012, -0.012, d), '#b8683c'))
    with at((0, 0, 0.0), (0, 0.22, 0)):
        ball((0, 0, 0.345), (0.268, 0.268, 0.345), clay(painted=True, rough=0.38, sss=0.10, lumps=0.4, coat=0.3), n=120, m=90, warp=lambda V: V * np.stack([1 - 0.16 * V[:, 2], 1 - 0.16 * V[:, 2], 1 + 0 * V[:, 2]], 1), paint=paint_)


# ---------- under water, and under a great deal of hair ----------

@cached
def copper():
    """Polished once a week. The sea is in it."""
    n = Nodes('copper'); z = n.add('SeparateXYZ', {0: n.add('TexCoord').outputs['Reflection']}).outputs[2]; L = n.loc(); a = n.noise(L, 1.1, 3, 0.5); b = n.noise(L, 5, 4, 0.65); t = n.m1('ADD', n.m1('MULTIPLY', n.m1('ADD', z, n.m1('MULTIPLY', n.m1('SUBTRACT', a, 0.5), 0.35)), 0.5), 0.5)
    c = n.ramp(t, [(0.0, '#9a3f22'), (0.20, '#c96030'), (0.36, '#ec8a48'), (0.455, '#ffbe78'), (0.49, '#b4502a'), (0.58, '#e27f40'), (0.76, '#fba75c'), (0.92, '#ffcf8c'), (1.0, '#ffe2b0')]); c = n.blend(0.22, c, n.ramp(b, [(0.34, '#c98a62'), (0.60, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, metal=0.40, rough=0.22, spec=0.5, coat=0.5, coatr=0.10, normal=n.bump(b, 0.015, 0.35), glow=0.16, glowc=c); return n.m


def diver():
    """Only the front of it is there, so that one can look in: the window is a real hole. The origin is the middle of the face."""
    tidy(); cu, br = copper(), brass_(); gl = gloss('#4fc3c0', rough=0.08, coat=1.0); R = 1.74

    def port(d, r, h=0.16, grid=True):
        d = unit(d); p = d * R * 0.97 + v3(0, 0.12, 0.04)
        with at(m=basis(p, d, (0, 0, 1))):
            lathe([(r * 1.30, -0.10), (r * 1.34, 0.02), (r * 1.25, 0.06), (r * 1.10, 0.07), (r * 1.10, h), (r * 0.98, h + 0.035), (r * 0.84, h), (r * 0.82, 0.04)], br, n=44, s=2); ball((0, 0, 0.02), (r * 0.86, r * 0.86, 0.10), gl, n=30, m=14); glint((-r * 0.30, r * 0.34, 0.115), (r * 0.16, r * 0.10, 0.012), 1.2)
            if grid: [tube([(-r * 0.92, q, h), (0, q, h + 0.05), (r * 0.92, q, h)], 0.026, br, n=8, s=3) for q in (-r * 0.34, r * 0.34)]
    with front():
        with at((0, 0.12, 0.04), (PI / 2, 0, 0)):
            t = np.linspace(rad(35), rad(98), 26); dome = lathe([(R * sin(q), R * cos(q)) for q in t], cu, n=110)
            for q in np.linspace(0, TAU, 5, endpoint=False) + PI / 2 + TAU / 10: ball((cos(q) * R * sin(rad(66)), sin(q) * R * sin(rad(66)), R * cos(rad(66))), 0.055, br, n=12, m=8)
        with at((0, 0, 0), (PI / 2, 0, 0)):
            lathe([(1.02, 1.12), (0.995, 1.36), (1.00, 1.47), (1.06, 1.52), (1.24, 1.51), (1.31, 1.45), (1.33, 1.34), (1.30, 1.16)], br, n=96, s=3)
            for i in range(10): q = (i + 0.5) / 10 * TAU; ball((cos(q) * 1.155, sin(q) * 1.155, 1.52), (0.066, 0.066, 0.055), cu, n=6, m=8)
        # a trace of glass
        t = np.linspace(rad(112), rad(158), 12); tube(np.stack([np.cos(t) * 0.88, np.full(12, -1.36), np.sin(t) * 0.88], 1), [0.004, 0.030, 0.036, 0.030, 0.004], pane('#ffffff', a=0.62, edge=0.2, glow=0.5), n=8, s=1, flat=(1, 0.3), side=(1, 0, 1)); ball((-0.60, -1.36, 0.66), (0.030, 0.01, 0.030), pane('#ffffff', a=0.62, edge=0.2, glow=0.5), n=12, m=8)
        port((-0.95, -0.36, -0.02), 0.36); port((0.95, -0.36, -0.02), 0.36); port((0.0, -0.62, 1.0), 0.27, grid=False)
        # hose: comes out at the back and goes off behind the shoulder
        P = spline(np.array([(1.10, 0.60, 1.15), (1.56, 0.55, 1.52), (2.08, 0.50, 1.24), (2.26, 0.50, 0.44), (2.20, 0.55, -0.50), (1.86, 0.60, -1.30), (1.30, 0.70, -1.86)]), 26); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0, L[-1], 260); P = np.stack([np.interp(q, L, P[:, i]) for i in range(3)], 1); tube(P, 0.150 + 0.026 * np.sin(q / 0.13 * TAU), gloss('#f2505a', rough=0.35, coat=0.3), n=18, raw=True, side=(0, 1, 0)); tube([(1.02, 0.60, 1.05), (1.22, 0.58, 1.26)], 0.215, br, n=24, s=1, side=(0, 1, 0), caps=(0.2, 0.2))
        # the collar
        with at((0, 0.10, 0.0), (0.24, 0, 0)):          # only its front half: the back would show in the window
            with at((0, 0, 0), (0, 0, PI)): lathe([(1.10, -1.18), (1.30, -1.26), (1.34, -1.36), (1.26, -1.45)], br, n=60, s=3, turn=PI); lathe([(1.22, -1.42), (1.42, -1.50), (1.72, -1.68), (1.92, -1.92), (1.96, -2.06), (1.92, -2.13), (1.80, -2.14)], cu, n=60, s=4, turn=PI)
            for q in np.linspace(-PI + 0.30, -0.30, 7): e = v3(cos(q), sin(q), 0); ball(e * 1.80 + v3(0, 0, -1.74), (0.082, 0.082, 0.070), br, n=6, m=8)
        # a passenger
        H = Hide(dome); st = [(cos(a) * r, sin(a) * r) for i in range(10) for a, r in ((i / 10 * TAU + 1.25, 0.43 if i % 2 == 0 else 0.185),)]; d = unit((0.62, 0.70, -0.62)); c = v3(-1.02, -0.8, 1.10); dough(even(st, 0.03), T=0.085, w=0.13, step=0.04, mat=clay('#ff5f92', rough=0.7, sss=0.05, lumps=2.2), bend=onto(H, c, d, up=0.05))
        for q in (-1, 1): p, n = H.hit(c + v3(0.075 * q, 0, 0.03) - d * 2, d); ball(p + n * 0.135, 0.040, gloss('#ffffff', rough=0.1), n=14, m=10); ball(p + n * 0.165 + v3(0.004, -0.012, 0.0), 0.022, ink('#2a1a2a'), n=10, m=7)


def curl(c, r, out, mat, turns=2.1, hand=1, a0=0.0):
    """Hair rolled up like a snail, looking along `out`."""
    n = int(26 * turns); u = np.linspace(0, 1, n); a = a0 + hand * u * turns * TAU; q = 0.10 + 0.86 * u ** 0.9; h = np.sqrt(np.clip(1 - q * q * 0.92, 0, 1)) * 0.62
    with at(m=basis(c, out, (0, 0, 1)), k=1), at((0, 0, 0), k=r): tube(np.stack([np.cos(a) * q, np.sin(a) * q, h], 1), np.interp(u, [0, 0.15, 0.8, 1], [0.10, 0.20, 0.22, 0.12]), mat, n=12, s=1, raw=True, side=(0, 0, 1), flat=(1.15, 1))


def ringlet(p, l, r, mat, turns=4.0, hand=1, sway=0.0):
    u = np.linspace(0, 1, int(20 * turns)); a = hand * u * turns * TAU; w = r * (0.62 + 0.45 * np.sin(np.clip(u * 1.15, 0, 1) * PI)); tube(np.stack([p[0] + np.cos(a) * w + sway * u * u, p[1] + np.sin(a) * w * 0.8, p[2] - l * u], 1), np.interp(u, [0, 0.1, 0.85, 1], [0.6, 1.0, 1.0, 0.35]) * l / turns * 0.62, mat, n=10, s=1, raw=True, side=(0, 0, 1))


@cached
def hair(hex, hex2=None):
    """Thick shiny yarn, lighter on the outside of the curl."""
    n = Nodes('hair'); sp = n.add('SeparateXYZ', {0: n.uv()}); s = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', n.m1('ADD', n.m1('MULTIPLY', sp.outputs[0], 7.0), n.m1('MULTIPLY', sp.outputs[1], 0.5)), PI))); g = n.noise(n.loc(), 7, 3, 0.7)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, s), 0.42), lin(hex), mix(hex, '#7a1c5a', 0.45)); c = n.blend(0.20, c, n.ramp(g, [(0.3, '#b8a0b4'), (0.62, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.55, sheen=0.35, sheenr=0.35, sheenc=lin(hex), spec=0.30, normal=n.bump(s, 0.05, 0.8), glow=0.10, glowc=c); return n.m


RAINBOW = ('#ff5a62', '#ff9a3c', '#ffd43c', '#6fd15e', '#3fb8f0', '#7a7cf0', '#c86cf0')


def wig(kind):
    """The origin is the top of the head. The face is left out, down to the chin and below."""
    tidy(); rnd = random.Random(12 + kind); X0, Z0, A, B = 0.0, -1.42, 1.02, 0.90          # the opening
    face = lambda x, z, r: ((x - X0) / (A + r)) ** 2 + ((z - Z0) / (B + r)) ** 2 > 1 if z > Z0 else abs(x) > A + r * 0.95 - 0.08 * (Z0 - z)
    out = lambda x, z, r: (abs(x) / 2.56) ** 2.4 + (abs(z + 0.52) / 2.52) ** 2.4 < (1 - r * 0.36) ** 2.4 and z - r * 0.7 > -2.95
    inside = lambda x, z, r: face(x, z, r * 0.92) and out(x, z, r)
    dep = lambda x, z: -1.15 * np.clip(1 - (x / 2.7) ** 2 - ((z + 0.5) / 2.7) ** 2, 0, 1) ** 0.5
    big = [(-1.05, 1.02, 0.58), (0.30, 1.42, 0.60), (1.42, 0.80, 0.56), (-2.02, 0.20, 0.52), (2.02, -0.42, 0.55), (-0.30, 0.42, 0.44), (-1.86, -1.10, 0.52), (1.70, -1.72, 0.50), (0.55, 0.36, 0.42), (-1.55, -2.22, 0.48)]
    L = big + [(x, z, r) for x, z, r in blobs(rnd, (-2.7, -3.0, 2.7, 2.2), lambda x, z, r: inside(x, z, r) and all((x - a) ** 2 + (z - b) ** 2 > (0.80 * (r + q)) ** 2 for a, b, q in big), lambda x, z: 0.33, tries=9000, gap=0.76)]

    def tint_(x, z):
        if kind == 0: return rnd.choice(('#ff86bf', '#ff9fce', '#ff6fae', '#ffb4da'))
        a = math.atan2(x, z + 1.1) / PI; return RAINBOW[int(clamp((a * 1.12 + 1) / 2, 0, 0.999) * 7)]
    with front():
        # what is under the curls, so that nothing shines through
        fill = [(x, z, r * 1.02) for x, z, r in L] + blobs(random.Random(4), (-2.6, -2.9, 2.6, 2.1), lambda x, z, r: face(x, z, r * 1.05) and out(x, z, r * 1.6), lambda x, z: 0.24, tries=5000, gap=0.55)
        for x, z, r in fill: hx = tint_(x, z); ball((x, dep(x, z) + r * 0.72, z), (r, r * 0.8, r), nap(mix_hex(hx, '#8a2a6a', 0.22)), n=16, m=10)
        for x, z, r in L:
            o = unit((x * 0.20 + rnd.uniform(-0.18, 0.18), -1, (z + 0.6) * 0.18 + rnd.uniform(-0.15, 0.15))); curl((x, dep(x, z) - r * 0.02, z), r * 1.04, o, hair(tint_(x, z)), turns=rnd.uniform(1.8, 2.4), hand=rnd.choice((-1, 1)), a0=rnd.uniform(0, TAU))
        for s in (-1, 1):
            for j, (x, z, l) in enumerate(((1.25, -2.42, 1.00), (1.72, -2.40, 1.05), (2.16, -2.05, 0.95))): ringlet((s * x, dep(x, z) - 0.10 + 0.1 * j, z), l, 0.20, hair(tint_(s * x, z)), hand=s, sway=0.10 * s)
        ringlet((0.16, -1.35, -0.26), 0.50, 0.12, hair(tint_(0.16, 0.3)), turns=3.0, sway=0.10)         # one that will not stay up
        for x, z in ((x, z) for z in np.arange(-2.9, 2.1, 0.05) for x in np.arange(-2.6, 2.6, 0.05)):          # and the last gaps are darned
            if face(x, z, 0.20) and out(x, z, 0.40) and all((x - a) ** 2 + (z - b) ** 2 > (0.88 * r) ** 2 for a, b, r in fill): fill.append((x, z, 0.20)); ball((x, dep(x, z) + 0.30, z), (0.20, 0.16, 0.20), nap(mix_hex(tint_(x, z), '#8a2a6a', 0.22)), n=14, m=9)
        if kind == 0:       # the comb is still in there
            cb = gloss('#3cc6c0', rough=0.15, coat=0.9)
            with at((1.52, -1.10, 1.36), (0.0, 0.62, 0.0)):
                dough(rrect(1.12, 0.30, 0.11), T=0.055, w=0.05, step=0.08, mat=cb)
                for i in range(9): x = -0.46 + 0.115 * i; tube([(x, 0, -0.10), (x, 0.05, -0.46)], [0.036, 0.022], cb, n=8, s=1)
        else:               # and here a paper aeroplane came down
            pp = clay('#fffdf6', rough=0.8, sss=0.0, lumps=0.2)
            with at((1.22, -1.30, 1.50), (0.45, -0.62, 0.35), 1.12):
                n0, t0, k0 = (0.62, 0, 0.0), (-0.62, 0, 0.0), (-0.55, 0.0, -0.30)
                for w in ((-0.62, -0.50, 0.16), (-0.62, 0.50, 0.16)): o = mk([n0, w, (-0.62, 0.07 * np.sign(w[1]), 0.0)], [(0, 1, 2)], pp, smooth=False); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = 0.022; q.offset = 0
                for y in (-0.07, 0.07): o = mk([n0, (-0.62, y, 0.0), k0], [(0, 1, 2)], pp, smooth=False); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = 0.022; q.offset = 0


def mix_hex(a, b, t):
    """Two colours mixed, as '#rrggbb'."""
    f = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(round(lerp(p, q, t))) for p, q in zip(f(a), f(b)))


SPRITES.update({
    'hat-hen-0': dict(box=(-20, -33, 21, 8), make=lambda: hen(False)), 'hat-hen-1': dict(box=(-20, -33, 21, 8), make=lambda: hen(True)), 'egg': dict(box=(-4, -8, 5, 1), ppu=12, make=egg),
    'hat-diver': dict(box=(-21, -19, 26, 27), make=diver), 'wig-0': dict(box=(-28, -23, 28, 36), make=lambda: wig(0)), 'wig-1': dict(box=(-28, -23, 28, 36), make=lambda: wig(1)),
})


# ---------- hot air, cold milk ----------

def dryer():
    """The origin is the mouth, it blows to the left. It is not plugged in."""
    tidy(); mt, cr, ch, rd, bk = gloss('#62d2bc', rough=0.16, coat=0.8), gloss('#fff6e2', rough=0.2, coat=0.7), chrome(), gloss('#ff5a62', rough=0.2, coat=0.7), ink('#4a4468')
    with front(), at((0, 0, 0), (0, 0.06, 0.46)):
        with at((0, 0, 0), (0, PI / 2, 0)):
            o = lathe([(0.300, 0.10), (0.305, 0.34), (0.35, 0.66), (0.485, 1.02), (0.555, 1.42), (0.50, 1.82), (0.34, 2.05), (0.0, 2.10)], mt, n=72, s=5); H = Hide(o)
            lathe([(0.262, 0.03), (0.27, -0.02), (0.325, -0.025), (0.355, 0.02), (0.355, 0.13), (0.320, 0.17)], ch, n=64, s=2); lathe([(0.262, 0.00), (0.245, 0.30), (0.0, 0.32)], ink('#6a2a2a'), n=40)
            u = np.linspace(0, TAU * 3.2, 80); tube(np.stack([np.cos(u) * 0.030 * (u + 1.5) / 2.4 * 1.0, np.sin(u) * 0.030 * (u + 1.5) / 2.4, 0.12 + 0 * u], 1), 0.026, ember('#ff7a1a', 1.0), n=8, s=1, raw=True, side=(0, 0, 1))
            lathe([(0.340, 0.555), (0.352, 0.565), (0.372, 0.665), (0.368, 0.69)], cr, n=64, s=2); lathe([(0.553, 1.25), (0.572, 1.27), (0.578, 1.42), (0.565, 1.56), (0.55, 1.58)], cr, n=64, s=2)
        # where it breathes in
        for q in range(4): a = rad(-36 + 24 * q); pen(H, [(1.66 + 0.30 * cos(b) * 0.9, -3, 0.30 * sin(a) + 0.02) for b in np.linspace(1.9, 0.4, 5)], [0.012, 0.024, 0.024, 0.024, 0.012], bk, up=0.002)
        # handle, switch, and a cord that ends in the air
        tube([(1.42, 0, -0.42), (1.47, 0, -0.80), (1.56, 0, -1.20), (1.61, 0, -1.42)], [0.215, 0.185, 0.195, 0.165], mt, n=28, s=6, flat=(1.1, 0.82), side=(1, 0, 0.1)); tube([(1.60, 0, -1.38), (1.62, 0, -1.50)], [0.165, 0.150], cr, n=24, s=2, flat=(1.1, 0.82), side=(1, 0, 0.1), caps=(0, 0.6))
        for z, c in ((-0.66, '#ffd04a'), (-0.88, '#ff5a62')): ball((1.44 + 0.02 * (-0.66 - z) * 5, -0.165, z), (0.070, 0.05, 0.075), gloss(c, rough=0.2, coat=0.7), n=20, m=12)
        cord = gloss('#6a6494', rough=0.4); tube([(1.63, 0, -1.50), (1.70, 0.02, -1.74), (1.98, 0.04, -1.86), (2.16, 0.0, -1.62), (1.98, -0.06, -1.46), (1.86, -0.08, -1.70), (2.06, -0.06, -1.98)], 0.042, cord, n=10, s=9)
        with at((2.06, -0.06, -1.98), (0, 2.75, 0)): lathe([(0, -0.05), (0.075, -0.05), (0.085, 0.02), (0.135, 0.09), (0.145, 0.24), (0.11, 0.27), (0, 0.27)], cr, n=28, s=2); [tube([(x, 0, 0.25), (x, 0, 0.42)], 0.026, brass_(), n=10, s=1) for x in (-0.055, 0.055)]


def milk():
    """The origin is the ground under it. She has seen better days, but the milk is good."""
    tidy(); gl = pane('#e6f6ff', a=0.12, edge=0.75, glow=0.12); wh = gloss('#fffdf6', rough=0.16, coat=0.7, sss=0.25)
    with at((0, 0, 0.02)):
        r = lambda z: 0.50 + 0.092 * z; lathe([(0, 0.0), (0.44, 0.0), (0.50, 0.03), (0.525, 0.10), (r(0.5) + 0.02, 0.5), (r(1.72), 1.72), (r(1.76) - 0.02, 1.775), (r(1.7) - 0.055, 1.72)], gl, n=72, s=0); hoop(r(1.76) - 0.025, 0.030, pane('#f2fbff', a=0.42, edge=0.6, glow=0.25), m=64, n=8).location = tuple(here((0, 0, 1.755)) - here((0, 0, 0)))
        lathe([(0, 0.09), (0.44, 0.09), (0.485, 0.14), (r(1.38) - 0.045, 1.38), (r(1.42) - 0.045, 1.425), (r(1.40) - 0.075, 1.40), (0.0, 1.40)], wh, n=64, s=2); H = Hide(lathe([(r(0.05) - 0.012, 0.10), (r(1.7) - 0.012, 1.7)], None, n=72)); probe = into.now.objects[-1]
        for a, q in ((0.3, 0.05), (0.7, 0.035), (2.2, 0.045), (4.4, 0.05), (4.9, 0.03)): ball((cos(a) * 0.48, sin(a) * 0.48, 1.415), (q, q, q * 0.6), wh, n=14, m=8)
        # the cow
        br, pk, ik = clay('#b8703c', rough=0.35, sss=0.0, coat=0.5), clay('#ffa9b4', rough=0.35, sss=0.0, coat=0.5), ink('#40283a'); F = lambda O, c, m, up, side=(1, 0, 0): dough(O, T=0.014, w=0.03, step=0.05, mat=m, bend=onto(H, c, side=side, up=up))
        c = v3(0, -1, 0.76)
        for q in (-1, 1): F(oval(0.135, 0.062, n=30), c + v3(0.305 * q, 0, 0.135), br, 0.008, side=(1, 0, -0.45 * q)); F(oval(0.085, 0.032, n=24), c + v3(0.310 * q, 0, 0.130), pk, 0.020, side=(1, 0, -0.45 * q)); pen(H, [c + v3(0.125 * q, 0, 0.26), c + v3(0.185 * q, 0, 0.33), c + v3(0.165 * q, 0, 0.42)], [0.036, 0.030, 0.010], clay('#ffe0a0', rough=0.4, sss=0), up=0.012)
        F(even([(0.0, 0.30), (0.17, 0.27), (0.235, 0.13), (0.215, -0.05), (0.20, -0.22), (0.0, -0.28), (-0.20, -0.22), (-0.215, -0.05), (-0.235, 0.13), (-0.17, 0.27)], 0.03), c, br, 0.012); F(even([(0.0, 0.30), (0.06, 0.20), (0.05, 0.04), (0.10, -0.08), (-0.10, -0.08), (-0.05, 0.04), (-0.06, 0.20)], 0.025), c, clay('#fffaf0', rough=0.35, sss=0.0, coat=0.5), 0.026)
        F(oval(0.235, 0.135, n=44), c + v3(0, 0, -0.17), pk, 0.030)
        for q in (-1, 1):
            p, n = H.hit(c + v3(0.125 * q, 0, 0.085), up=0.036); ball(p, (0.040, 0.022, 0.050), ik, n=14, m=10); glint(p + v3(-0.012, -0.022, 0.018), 0.010, 1.6); p, n = H.hit(c + v3(0.085 * q, 0, -0.140), up=0.044); ball(p, (0.024, 0.012, 0.032), clay('#c25a6c', rough=0.4, sss=0), n=12, m=8)
        pen(H, [c + v3(-0.10, 0, -0.215), c + v3(0, 0, -0.245), c + v3(0.10, 0, -0.215)], [0.008, 0.013, 0.008], ik, up=0.046); bpy.data.objects.remove(probe, do_unlink=True)
        # straw, bent like all good straws
        st = paste('#f23b49', '#fffdfa', 3.6, 1.0); tube([(-0.16, 0.12, 1.36), (0.02, 0.06, 1.80), (0.16, 0.02, 2.16)], 0.072, st, n=20, s=5, caps=(0, 0)); tube([(0.15, 0.022, 2.14), (0.185, 0.012, 2.225), (0.25, 0.005, 2.285), (0.33, 0.0, 2.32)], [0.078, 0.082, 0.082, 0.078], gloss('#fffdfa', rough=0.25), n=20, s=4, caps=(0, 0), wob=0.07); tube([(0.32, 0.0, 2.318), (0.62, -0.02, 2.42)], 0.072, st, n=20, s=5, caps=(0, 0)); ball((0.625, -0.02, 2.422), (0.02, 0.060, 0.060), ink('#a8323e'), n=14, m=8, rot=(0, -0.32, 0))


# ---------- the scarf that goes round and round ----------

WRAPS = (('#e8424a', '#ffd9a8', '#c42c3c'), ('#FFC52E', '#ff8a4a', '#e09a1c'), ('#22A9A0', '#e9fbe8', '#1a817e'))


def wrap(i):
    """The front of one turn; the ends are behind the person. All three are one shape, so they stack. The origin is the middle of it."""
    tidy(); main, thin, deep = WRAPS[i]; A, B, b, h = 1.70, 0.72, 0.50, 0.58; f = np.linspace(rad(-101), rad(101), 400); C = np.stack([A * np.sin(f), -B * np.cos(f)], 1); S_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; S_ -= S_[-1] / 2
    t = np.linspace(-PI, PI, 400); q = np.stack([b * np.cos(t), h * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** 0.86], 1); X_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; X_ -= X_[-1] / 2; wide = (X_[-1] - X_[0]) * 0.62

    def warp(x, s, u):
        a, k = np.interp(s, S_, f), np.interp(x, X_, t); T = np.stack([A * np.cos(a), B * np.sin(a)], 1); T /= np.linalg.norm(T, axis=1)[:, None]; o = np.stack([T[:, 1], -T[:, 0]], 1); ck, sk = np.cos(k), np.sin(k); lump = 1 + 0.05 * np.sin(s * 3.1 + i * 2) + 0.03 * np.sin(s * 5.3 + 1)
        out, up_ = b * lump * ck + u * ck, h * np.sign(sk) * np.abs(sk) ** 0.86 + u * sk + 0.045 * np.sin(s * 1.7 + i * 2.1); return np.stack([A * np.sin(a) + o[:, 0] * out, -B * np.cos(a) + o[:, 1] * out, up_], 1)
    hue = lambda r: thin if r % 12 in (0, 1) else main
    with at((0, 0, 0.12)): n = int(S_[-1] / 0.12) - 1; wall.knitting(-n, n, warp, hue, wide=wide * 10, seed=3 + i, sides=8, along=6, ns=14, seen=True); wall.lining(-n * 0.12, n * 0.12, warp, lambda r: deep, u=-0.07, wide=wide * 10)


# ---------- pillow fight ----------

def pillow():
    """The origin is the corner one holds it by; it lies to the right of the hand and hangs a little."""
    tidy(); cen = v3(1.36, -0.66); ang = -0.10; R2 = np.array([[cos(ang), -sin(ang)], [sin(ang), cos(ang)]]); O = [(-1.36, 0.84), (-1.10, 0.77), (-0.5, 0.72), (0.4, 0.74), (1.05, 0.84), (1.30, 0.90), (1.36, 0.82), (1.27, 0.5), (1.24, 0.0), (1.28, -0.35), (1.36, -0.78), (1.26, -0.92), (0.95, -0.86), (0.3, -0.80), (-0.45, -0.82), (-1.05, -0.92), (-1.28, -0.94), (-1.36, -0.84), (-1.28, -0.4), (-1.26, 0.1), (-1.30, 0.6), (-1.42, 0.80)]
    O = np.array(O); O[0] = (-1.46, 0.90); bc, br = (1.34, -0.92), 0.46; O = bitten(even(O, 0.03), bc, br, (102, 132, 162), 0.15)
    O = even(O, 0.035, s=0); q = Noise(6); corners = np.array([(-1.44, 0.88), (1.32, 0.88), (1.30, -0.88), (-1.32, -0.90)])

    def up_(x, z, d):
        o = 0.055 * fbm(q, x * 1.8, z * 1.8)
        for k, (a, b) in enumerate(corners): l = np.hypot(x - a, z - b); w = np.arctan2(z - b, x - a); o = o + 0.075 * np.sin(w * 11 + k) * np.exp(-((l - 0.38) / 0.34) ** 2) * smooth(0.02, 0.2, d)
        return o

    with front(), at((1.46 * cos(ang) + 0.90 * sin(ang) * 1.0, 0, -0.90 * cos(ang) + 1.46 * sin(-ang) * -1.0 + 0.02), (0, -ang, 0)):
        o = dough(O, T=0.52, w=1.05, step=0.055, mat=linen(), up=up_)
        # piping, except where it was eaten
        E_ = O; far = np.hypot(O[:, 0] - bc[0], O[:, 1] - bc[1]) > br + 0.16; i0 = int(np.argmax(~far)); E2, f2 = np.roll(E_, -i0, 0), np.roll(far, -i0); E2 = E2[f2]; tube(np.c_[E2[:, 0], np.zeros(len(E2)), E2[:, 1]][::2], 0.036, yarn('#4f8fe8', twist=7), n=8, s=2, side=(0, 1, 0))
        # what is inside
        for (a, b), w, l, k in (((1.12, -0.40), -0.55, 0.60, 0.115), ((0.98, -0.52), -1.02, 0.70, 0.125)): d = v3(cos(w), 0, sin(w)); p = v3(a, -0.06, b); plume([p, p + d * l * 0.5 + v3(0, -0.10, 0.03), p + d * l + v3(0, -0.12, 0.10)], k, '#fffaf0', '#dfeaff', side=(sin(w), 0, -cos(w)), n=9, quill=0.014, gaps=((0.5, 1),))


@cached
def linen(hex='#fff8ea', hex2='#4a8ae6', at_=((-0.30, 0.17), (-0.60, 0.034), (0.0, 0.034))):
    """Bed linen with stripes woven into it."""
    n = Nodes('linen'); L = n.loc(); x = n.add('SeparateXYZ', {0: L}).outputs[0]; a = n.noise(L, 2.2, 3, 0.55); b = n.noise(L, 34, 3, 0.7); c = lin(hex)
    for o, w in at_: c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', w, n.m1('ABSOLUTE', n.m1('SUBTRACT', x, o))), 90, clampd=True), c, hex2)
    c = n.blend(0.16, c, n.ramp(b, [(0.3, '#a49cb0'), (0.62, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.9, sheen=0.3, sheenr=0.5, spec=0.12, normal=n.bump(b, 0.012, 0.4, n.bump(a, 0.10, 0.45)), glow=0.06, glowc=c); return n.m


def feather(i):
    """The origin is its middle."""
    tidy()
    with front(): plume([(-0.36, 0, -0.16), (-0.16, -0.05, -0.03), (0.08, -0.08, 0.02), (0.36, -0.02, 0.17)] if i == 0 else [(-0.35, 0, 0.12), (-0.18, -0.06, -0.06), (0.06, -0.09, -0.12), (0.35, -0.03, 0.03)], 0.17, '#fffbf2', '#cfe2ff' if i == 0 else '#ffe0b4', side=(0, 0, 1), n=22, quill=0.017, gaps=((0.45, 1), (0.70, -1)) if i == 0 else ((0.58, 1), (0.36, -1)))


SPRITES.update({
    'dryer': dict(box=(-3, -6, 21, 27), make=dryer), 'milk': dict(box=(-8, -26, 8, 2), make=milk), **{f'wrap-{i}': dict(box=(-24, -9, 24, 9), make=(lambda i=i: wrap(i))) for i in range(3)},
    'pillow': dict(box=(-3, -2, 31, 23), make=pillow), **{f'feather-{i}': dict(box=(-5, -4, 5, 4), ppu=14, make=(lambda i=i: feather(i))) for i in range(2)},
})


# ---------- bags. The origin is the handle ----------

def seam(P, H, mat, step=0.13, l=0.075, r=0.014, up=0.006, d=(0, 1, 0)):
    """Stitches along a line drawn on H."""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for t in np.arange(step * 0.5, L[-1], step): a, b = [np.array([np.interp(t + q, L, P[:, i]) for i in range(3)]) for q in (-l / 2, l / 2)]; pa, na = H.hit(a, d); pb, nb = H.hit(b, d); tube([pa + na * up, (pa + pb) / 2 + na * (up + r * 0.9), pb + nb * up], [r * 0.7, r, r * 0.7], mat, n=6, s=2)


def buckle(c, w, h, m, pin=True, out=(0, -1, 0), up=(0, 0, 1)):
    with at(m=basis(c, out, up)):
        Q = rrect(w, h, 0.045, n=4); ring(np.c_[Q[:, 0], Q[:, 1], 0 * Q[:, 0]], 0.028, m, n=9, s=1, side=(0, 0, 1))
        if pin: tube([(0, h * 0.42, 0.01), (0, -h * 0.55, 0.035)], 0.018, m, n=7, s=1)


def briefcase():
    """Important papers, and lunch."""
    tidy(); lt, dk, br, th = leather('#e39a50', worn=0.45), leather('#a85a34', worn=0.40), brass_(), yarn('#fff0cf')
    with at((0, 0, 0), (0, 0.045, -0.26)):
        with at((0, 0, -1.03)): body = ball((0, 0, 0), (1.17, 0.30, 0.76), lt, n=110, m=70, warp=cube(6.5))
        for s in (-1, 1): ball((1.13 * s, 0, -1.03), (0.075, 0.235, 0.66), dk, n=30, m=30, warp=cube(4))          # the pleats at the sides
        O = even([(-1.19, 0.05), (-0.6, 0.06), (0.6, 0.06), (1.19, 0.05), (1.20, -0.42), (1.15, -0.62), (0.92, -0.72), (0.30, -0.80), (0.0, -0.84), (-0.30, -0.80), (-0.92, -0.72), (-1.15, -0.62), (-1.20, -0.42)], 0.05)
        flap = dough(O, T=0.040, w=0.05, step=0.09, mat=lt, bend=lambda x, y, z: np.stack([x, y - 0.335 + 0.30 * smooth(-0.10, 0.12, z) ** 2, z - 0.27 - 0.05 * smooth(-0.10, 0.12, z)], 1)); H = Hide(flap); E_ = even(O * (0.945, 0.90) + (0, -0.030), 0.03, s=0); E_ = E_[E_[:, 1] < -0.12]; k = int(np.argmax(np.linalg.norm(np.diff(E_, axis=0), axis=1))) + 1; E_ = np.roll(E_, -k, 0); seam(np.c_[E_[:, 0], np.full(len(E_), -2.0), E_[:, 1] - 0.27], H, th)
        # straps
        for x in (-0.66, 0.66):
            Q = [(x, 0.02, -0.265), (x, -0.27, -0.265), (x, -0.385, -0.40), (x, -0.390, -0.80), (x, -0.385, -1.10), (x, -0.350, -1.38)]; tube(Q, 0.115, dk, n=16, s=6, flat=(1, 0.26), side=(1, 0, 0), caps=(0.3, 0.5)); buckle((x, -0.415, -1.12), 0.27, 0.20, br)
            for z in (-0.70, -0.84, -0.98): ball((x, -0.424, z), (0.020, 0.012, 0.020), ink('#5a2c1c'), n=10, m=6)
        # lock
        with at((0, -0.385, -1.05)): dough(even(rrect(0.36, 0.28, 0.10), 0.03, s=0), T=0.040, w=0.035, step=0.06, mat=br); ball((0, -0.045, 0.03), (0.038, 0.014, 0.038), ink('#5a3a1c'), n=14, m=8); tube([(0, -0.048, 0.02), (0, -0.046, -0.065)], [0.018, 0.026], ink('#5a3a1c'), n=8, s=1)
        # handle
        for x in (-0.33, 0.33): ring([(x + 0.075 * cos(a), 0, -0.225 + 0.075 * sin(a)) for a in np.linspace(0, TAU, 16, endpoint=False)], 0.026, br, n=8, s=2, side=(0, 1, 0)); ball((x, 0, -0.29), (0.10, 0.10, 0.04), br, n=16, m=8)
        tube([(-0.33, 0, -0.17), (-0.27, 0, -0.03), (-0.12, 0, 0.02), (0.12, 0, 0.02), (0.27, 0, -0.03), (0.33, 0, -0.17)], [0.050, 0.070, 0.085, 0.085, 0.070, 0.050], dk, n=16, s=6, side=(0, 1, 0))
        # the sandwich
        q = Noise(3); tri = lambda k: even([(-0.52 * k, -0.30 * k), (-0.45 * k, -0.40 * k), (0.45 * k, -0.40 * k), (0.52 * k, -0.30 * k), (0.06 * k, 0.50 * k), (-0.06 * k, 0.50 * k)], 0.03, s=4)
        bread = lambda x, z, d: tone(len(x), '#fff0cc', (smooth(0.4, 0.9, fbm(q, x * 9, z * 9)) * 0.4, '#f0d29a'), (smooth(-0.30, -0.37, z) * (d < 0.2), '#c47a3a'))
        with at((0.80, 0.06, -0.02), (0.10, 0.42, 0.10)), at((0, 0, 0), (0, 0, 0.52)):
            for y, O_, T, m, pt in ((-0.165, tri(0.94), 0.070, None, bread), (0.165, tri(0.96), 0.070, None, bread)):
                with at((0, y, 0)): dough(O_, T=T, w=0.035, step=0.05, mat=crumb(rough=0.75, coat=0.0, pores=1.3), paint=pt)
            wv = np.linspace(0, TAU, 90, endpoint=False); T0 = tri(1.05); u = np.linspace(0, len(T0), 90, endpoint=False).astype(int); lf = T0[u] * (1 + 0.075 * np.sin(wv * 13))[:, None]
            with at((0, -0.062, 0)): dough(lf, T=0.030, w=0.02, step=0.07, mat=gloss('#7ed04e', rough=0.35, coat=0.3, sss=0.2), bend=lambda x, y, z: np.stack([x, y + 0.022 * np.sin(x * 17 + z * 9), z], 1))
            with at((0, 0.005, 0)): dough(tri(1.0), T=0.030, w=0.01, step=0.08, mat=gloss('#ffc932', rough=0.28, coat=0.3, sss=0.2))
            with at((0, 0.068, 0)): dough(tri(0.98), T=0.032, w=0.02, step=0.08, mat=gloss('#f2454c', rough=0.18, coat=0.6, sss=0.2))


def trunk():
    """It has been to the sea, to the mountains and to the moon. Something always hangs out."""
    tidy(); cv, wd, br, dk = canvas('#3fa9a4'), wood('#d99a56', dark='#a8662e', axis=2, coat=0.35), brass_(), leather('#a85a34')
    with at((0, 0, 0), (0, -0.035, -0.20)):
        with at((0, 0, -1.55)):
            body = ball((0, 0, 0), (1.86, 0.44, 1.26), cv, n=150, m=100, warp=cube(9)); H = Hide(body)
            for x in (-0.98, 0.98): box((x, 0, 0), (0.20, 0.96, 2.58), wd, bev=0.05); [ball((x, -0.485, z), (0.036, 0.022, 0.036), br, n=12, m=8) for z in (-1.0, -0.35, 0.35, 1.0)]
            tube([(-1.88, -0.02, 1.255), (0, -0.02, 1.27), (1.88, -0.02, 1.255)], 0.030, br, n=8, s=3, flat=(1, 0.8))
            for a in (-1, 1):
                for b in (-1, 1): ball((1.66 * a, 0, 1.06 * b), (0.27, 0.49, 0.27), br, n=40, m=30, warp=cube(5)); [ball((1.66 * a + 0.13 * i * a, -0.495, 1.06 * b + 0.13 * j * b), (0.028, 0.018, 0.028), dk, n=10, m=6) for i, j in ((-1, 1), (1, 1), (1, -1))]
            # two locks
            for x in (-0.55, 0.55): box((x, -0.44, 1.10), (0.27, 0.08, 0.30), br, bev=0.03); box((x, -0.36, 1.27), (0.21, 0.24, 0.05), br, bev=0.02); ball((x, -0.49, 1.05), (0.032, 0.014, 0.032), ink('#5a3a1c'), n=10, m=6)
            # where it has been
            def sticker(c, O, m, a, edge='#fffaf0', k=1.10): sd = (cos(a), 0, sin(a)); O = even(O, 0.05, s=0); dough(O * k, T=0.010, w=0.015, step=0.12, mat=clay(edge, rough=0.6, sss=0, lumps=0.2), bend=onto(H, (c[0], -1, c[1]), side=sd, up=0.006)); return dough(O, T=0.012, w=0.015, step=0.12, mat=m, bend=onto(H, (c[0], -1, c[1]), side=sd, up=0.014))
            pr = lambda f, **k: image(f, rough=0.5, coat=0.3, bump=0.15, glow=0.08, **k); star = np.array([star5(0.30, 0.48)(i / 10 * TAU) for i in range(10)])
            sticker((-0.42, -0.42), oval(0.40, 0.40, n=60), pr('p-boat'), 0.12); sticker((0.36, 0.40), rrect(0.78, 0.56, 0.08), pr('p-mountains'), -0.14); sticker((0.42, -0.52), rrect(0.56, 0.72, 0.10), pr('p-landscape'), 0.20)
            sticker((-0.40, 0.44), even(star, 0.03, s=0), clay('#ffcf3f', rough=0.5, sss=0, lumps=0.3), 0.15, k=1.22); sticker((1.42, -0.18), oval(0.24, 0.33, n=50), pr('p-fish1'), 0.0); sticker((-1.42, 0.20), oval(0.25, 0.25, n=50), clay('#ff6a78', rough=0.5, sss=0, lumps=0.3), 0.0)
            h = np.array([heart(0.15)(a) for a in np.linspace(0, TAU, 36, endpoint=False)]); dough(h, T=0.012, w=0.015, step=0.08, mat=clay('#fffaf0', rough=0.5, sss=0, lumps=0.2), bend=onto(H, (-1.42, -1, 0.20), up=0.030))
        # handle
        for x in (-0.36, 0.36): box((x, 0, -0.27), (0.16, 0.20, 0.07), br, bev=0.025); ring([(x + 0.07 * cos(a), 0, -0.205 + 0.07 * sin(a)) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.026, br, n=8, s=2, side=(0, 1, 0))
        tube([(-0.36, 0, -0.15), (-0.28, 0, -0.01), (-0.12, 0, 0.03), (0.12, 0, 0.03), (0.28, 0, -0.01), (0.36, 0, -0.15)], [0.055, 0.080, 0.095, 0.095, 0.080, 0.055], dk, n=16, s=6, side=(0, 1, 0))
        # a sock that did not want to come
        S_ = [(1.30, 0.02, -0.30), (1.31, -0.26, -0.225), (1.33, -0.50, -0.30), (1.34, -0.565, -0.62), (1.33, -0.565, -0.98), (1.36, -0.575, -1.22), (1.50, -0.59, -1.36), (1.76, -0.58, -1.38)]
        tube(S_, [0.15, 0.17, 0.175, 0.170, 0.165, 0.185, 0.180, 0.150], knitted('#fff6e4', '#ff5a68', n1=12, n2=7.5, stripe=0.36), n=26, s=7, flat=(1, 0.42), side=(0.65, 0, 0.75)); ball((1.415, -0.60, -1.33), (0.135, 0.07, 0.12), nap('#ff5a68'), n=20, m=12, rot=(0, 0.5, 0)); ball((1.80, -0.59, -1.385), (0.125, 0.074, 0.135), nap('#ff5a68'), n=20, m=12)


@cached
def canvas(hex):
    n = Nodes('canvas'); L = n.loc(); sp = n.add('SeparateXYZ', {0: L}); w = [n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', sp.outputs[i], 62.0))) for i in (0, 2)]; h = n.m1('MAXIMUM', w[0], w[1]); a = n.noise(L, 2.0, 5, 0.65); b = n.noise(L, 12, 4, 0.7)
    c = n.blend(0.34, lin(hex), n.ramp(a, [(0.32, '#8a9aa0'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.ramp(n.m1('MULTIPLY', a, b), [(0.36, '#000000'), (0.46, '#7a7a7a')]), c, mix(hex, '#ffffff', 0.45)); n.set(color=c, rough=0.75, spec=0.2, coat=0.08, normal=n.bump(h, 0.005, 0.35, n.bump(a, 0.05, 0.3)), glow=0.06, glowc=c); return n.m


def satchel():
    """Nobody knows yet that she is coming to school too."""
    tidy(); rd, dk, yl = leather('#f0464e', worn=0.20, rough=0.35, coat=0.4), leather('#c22f3e', worn=0.2, rough=0.35, coat=0.4), gloss('#ffd040', rough=0.2, coat=0.7); wh = gloss('#f4fbff', rough=0.1, coat=1.0)
    with at((0, 0, 0), (0, 0.05, -0.24)):
        with at((0, 0.02, -1.25)): ball((0, 0, 0), (0.98, 0.40, 0.88), rd, n=110, m=74, warp=cube(6))
        # the pocket in front
        with at((0, -0.44, -1.72)): pk = ball((0, 0, 0), (0.80, 0.16, 0.36), dk, n=70, m=44, warp=cube(5))
        # flap, pushed up in the middle by who is under it
        O = even([(-1.02, 0.0), (-0.4, 0.0), (0.4, 0.0), (1.02, 0.0), (1.04, -0.5), (1.00, -0.92), (0.80, -1.08), (0.0, -1.12), (-0.80, -1.08), (-1.00, -0.92), (-1.04, -0.5)], 0.05)

        def fall(x, y, z):          # from the back edge over the top and down the front
            s = -z; b = 0.62 + 0.10 * np.cos(np.clip(x / 0.9, -1, 1) * PI / 2) ** 2; r = 0.12; a = np.clip((s - b) / r, 0, PI / 2); yy = np.where(s < b, 0.30 - s, 0.30 - b - r * np.sin(a) - 0.05 * np.clip(s - b - r * PI / 2, 0, 1)); zz = np.where(s < b, 0, -r * (1 - np.cos(a)) - np.clip(s - b - r * PI / 2, 0, 9)); lift = 0.13 * np.cos(np.clip(x / 0.85, -1, 1) * PI / 2) ** 2 * np.clip(s / 0.4, 0, 1)
            return np.stack([x, yy + y * np.where(s > b + r, 1, 0.2), -0.36 + zz + lift - y * np.where(s < b, 1, 0) - 0.14 * smooth(0.66, 1.06, np.abs(x)) ** 1.5], 1)
        flap = dough(O, T=0.045, w=0.05, step=0.07, mat=rd, bend=fall); H = Hide(flap)
        # reflectors and clasps
        for x in (-0.52, 0.52): tube([(x, -0.50, -0.86), (x, -0.545, -1.10), (x, -0.62, -1.34)], 0.10, dk, n=14, s=5, flat=(1, 0.28), side=(1, 0, 0), caps=(0.4, 0.4)); box((x, -0.64, -1.40), (0.27, 0.09, 0.20), yl, bev=0.035); box((x, -0.69, -1.385), (0.13, 0.03, 0.07), gloss('#e8a81e', rough=0.2), bev=0.012)
        p, n = H.hit((0.0, -3, -0.78))
        with at(m=basis(p, n, (0, 0, 1))): lathe([(0, 0.02), (0.20, 0.02), (0.225, 0.035), (0.245, 0.02), (0.245, -0.03)], yl, n=48, s=0)
        q = np.array([star5(0.185, 0.5)(i / 10 * TAU) for i in range(10)])
        with at(p + v3(0, -0.045, 0)): dough(even(q, 0.03, s=0), T=0.03, w=0.05, step=0.04, mat=wh)
        with at((0, -0.60, -1.72)): dough(even(rrect(0.92, 0.13, 0.05), 0.03, s=0), T=0.022, w=0.02, step=0.06, mat=wh)
        # the handle, tied to the back
        for x in (-0.24, 0.24): box((x, 0.20, -0.29), (0.13, 0.13, 0.10), yl, bev=0.03)
        tube([(-0.24, 0.20, -0.26), (-0.21, 0.10, -0.06), (-0.10, 0.02, 0.0), (0.10, 0.02, 0.0), (0.21, 0.10, -0.06), (0.24, 0.20, -0.26)], [0.055, 0.065, 0.075, 0.075, 0.065, 0.055], dk, n=14, s=6, side=(0, 1, 0))
        # ears: one listens to the left, one to the front
        for P, r, tw in (([(-0.58, -0.05, -0.55), (-0.62, -0.06, -0.10), (-0.70, -0.05, 0.42), (-0.70, -0.04, 0.80)], [0.15, 0.21, 0.20, 0.07], -0.15), ([(0.56, -0.05, -0.55), (0.60, -0.06, -0.10), (0.68, -0.08, 0.34), (0.96, -0.16, 0.44), (1.14, -0.22, 0.18)], [0.15, 0.21, 0.20, 0.17, 0.06], 0.2)):
            tube(P, r, nap('#d9cdd0', 0.08), n=24, s=8, flat=(0.42, 1), side=(0, 1, 0)); Q = spline(np.c_[np.array(P), r], 10); Q = Q[int(len(Q) * 0.30):int(len(Q) * 0.93)][::3]; tube(Q[:, :3] + v3(0, -0.075, 0), Q[:, 3] * 0.62, nap('#ffadb8', 0.10), n=18, s=3, flat=(0.42, 1), side=(0, 1, 0))


def shopping():
    """Leeks, bread, and a fish who thought he was going for a swim. The origin is where the hand holds the string."""
    tidy(); rnd = random.Random(4); cord = yarn('#fff0d0', twist=9); C = v3(0, 0, -2.25); RX, RY, RZ = 1.10, 0.62, 1.06
    with at((0, 0, 0), (0, 0.0, -0.10)):
        # leeks
        for (x, y, a, l, k) in ((-0.62, 0.05, -0.30, 1.0, 1.0), (-0.36, 0.16, -0.12, 1.12, 0.92)):
            with at((x + 0.30, y + 0.16, -2.75), (-0.03, a, 0)):
                tube([(0, 0, 0.0), (0, 0, 0.7), (0, 0, 1.35)], [0.145 * k, 0.140 * k, 0.150 * k], leeky(), n=20, s=8); ball((0, 0, 0.0), (0.16 * k, 0.16 * k, 0.12 * k), clay('#fffaf0', rough=0.5, sss=0.1), n=16, m=10)
                for i, (b, f) in enumerate(((-0.62, 0.0), (0.55, 0.1), (-0.22, -0.12), (0.18, -0.16), (0.0, 0.14))): e = v3(sin(b), f, cos(b)); tube([(0, 0, 1.25), v3(0, f * 0.5, 1.55) + e * 0.10, v3(0, f, 1.65) + e * l * 0.52, v3(sin(b) * 0.22, f, 1.62 - abs(b) * 0.10) + e * l * 0.86], [0.10 * k, 0.125 * k, 0.110 * k, 0.03], nap(('#5fb85a', '#79cc63', '#4aa556')[i % 3], 0.05), n=14, s=6, flat=(1, 0.34), side=(cos(b), 0.2, -sin(b)))
        # a baguette, already a bit shorter
        with at((0.62, 0.12, -2.70), (0.06, 0.27, 0)):
            bg = wall.baked('#fff0c8', '#f0c07a', '#d9944c', 0.35, 1.0, 0.55, 0.10, 0.05); o = tube([(0, 0, 0.0), (0, 0, 0.5), (0, 0, 1.2), (0, 0, 2.0), (0, 0, 2.42)], [0.17, 0.225, 0.235, 0.225, 0.185], bg, n=30, s=8, caps=(1, 0.10)); H = Hide(o); ball((0, 0, 2.43), (0.17, 0.17, 0.05), clay('#fff0cc', rough=0.9, sss=0.1, lumps=3.0), n=22, m=10)
            for z in (0.62, 1.02, 1.42, 1.82): pen(H, [(-0.13, -2, z - 0.10), (0.0, -2, z), (0.13, -2, z + 0.10)], [0.020, 0.080, 0.020], clay('#fff3d2', rough=0.85, sss=0.05, lumps=1.6), up=-0.030)
        # tomatoes and an apple down below
        for x, y, z, r, hx in ((-0.55, -0.12, -2.85, 0.33, '#f2414a'), (0.10, -0.20, -3.02, 0.31, '#f2414a'), (0.62, -0.10, -2.78, 0.32, '#a6d64a'), (0.0, 0.20, -2.85, 0.40, '#ffb23a')): ball((x, y, z), (r, r, r * 0.92), gloss(hx, rough=0.16, coat=0.8), n=30, m=20)
        # the fish
        with at((-0.02, -0.26, -2.02), (0.06, -0.10, 0.0), 1.06):
            def skin(V): return tone(len(V), '#74b6ea', (np.clip(-V[:, 1] * 1.3 - 0.25, 0, 1), '#dff2ff'))
            ball((0, 0, 0), (0.36, 0.30, 0.86), gloss_painted(), n=60, m=50, warp=lambda V: V * np.stack([1 - 0.28 * np.clip(-V[:, 2], 0, 1) ** 1.5, 1 - 0.2 * np.clip(-V[:, 2], 0, 1), np.ones(len(V))], 1), paint=skin)
            P, N_, D, W_ = [], [], [], []
            for j, z in enumerate(np.linspace(0.18, -0.70, 9)):
                w = sqrt(max(0.02, 1 - (z / 0.86) ** 2)) * (1 - 0.28 * max(0, -z / 0.86) ** 1.5)
                for a in np.linspace(-1.35, 1.35, 8) + (0.10 if j % 2 else -0.10): P.append((sin(a) * 0.36 * w, -cos(a) * 0.30 * w, z)); N_.append((sin(a), -cos(a), 0.05)); D.append((0, 0, -1)); W_.append(rnd.choice(('#7cc0f0', '#94cdf5', '#66aae4', '#b4e0fa')))
            birds.flakes(P, N_, D, 0.20, 0.080, W_, lift=0.10, thick=0.016, seed=5)
            for s in (-1, 1):
                eye((0.215 * s, -0.175, 0.44), (0.50 * s, -1, 0.05), 0.170, 'wide', look=(0.0, 0.25), s=s, lid='#74b6ea', big=0.44, line=0.8); tube([(0.30 * s, -0.06, 0.02), (0.50 * s, -0.10, -0.05), (0.66 * s, -0.10, -0.24)], [0.07, 0.12, 0.05], nap('#ff9a52', 0.06), n=14, s=5, flat=(1, 0.28), side=(0.4, 0, 1))
            ring([(0.105 * cos(a), -0.315 - 0.012 * sin(a), 0.165 + 0.125 * sin(a)) for a in np.linspace(0, TAU, 24, endpoint=False)], 0.046, gloss('#ff8a7a', rough=0.25), n=12, s=1, side=(0, 1, 0)); ball((0, -0.285, 0.165), (0.095, 0.03, 0.115), ink('#5a2440'), n=20, m=12)
            tube([(0, 0.0, 0.80), (0, 0.10, 0.98), (0, 0.20, 1.02)], [0.05, 0.11, 0.03], nap('#ff9a52', 0.06), n=12, s=5, flat=(0.3, 1), side=(1, 0, 0))
        # the net, with a belly
        def bag(a, v):          # v = 0 at the rim, 1 at the bottom
            th = lerp(0.62, PI - 0.05, v); w = sin(th) ** 0.80; return C + v3(sin(a) * w * RX, -cos(a) * w * RY, cos(th) * RZ)
        for k in (-1, 1):
            for i in range(15): a0 = i / 15 * TAU - k * 0.13; P = [bag(a0 + k * v * 1.5, v) for v in np.linspace(0, 0.97, 16)]; tube(P, 0.022, cord, n=6, s=2)
        rim_ = [bag(a, 0.0) for a in np.linspace(0, TAU, 40, endpoint=False)]; ring(rim_, 0.045, yarn('#ff8a4a', twist=9), n=9, s=2, side=(0, 0, 1))
        for s in (-1, 1):
            for y in (-1, 1): P = [bag(1.05 * s if y < 0 else (PI - 1.05) * s, 0.0), (0.62 * s, 0.34 * y, -0.95), (0.20 * s, 0.14 * y, -0.28), (0.0, 0.0, 0.02)]; tube(P, [0.040, 0.040, 0.038, 0.045], cord, n=8, s=7)
        tube([(-0.12, 0, 0.0), (0, 0, 0.03), (0.12, 0, 0.0)], 0.075, yarn('#ff8a4a', twist=7), n=12, s=4)


@cached
def gloss_painted(rough=0.2, coat=0.7):
    n = Nodes('gp'); c = n.add('Attribute', attribute_name='Col').outputs['Color']; n.set(color=c, rough=rough, coat=coat, coatr=0.06, spec=0.5, glow=0.05, glowc=c); return n.m


@cached
def leeky():
    """White below, green above."""
    n = Nodes('leek'); L = n.loc(); z = n.add('SeparateXYZ', {0: L}).outputs[2]; s = n.noise(n.scaled(L, (14, 14, 0.8)), 1.0, 3); c = n.ramp(n.m1('ADD', n.m1('MULTIPLY', z, 0.6), n.m1('MULTIPLY', n.m1('SUBTRACT', s, 0.5), 0.2)), [(0.0, '#fffdf2'), (0.34, '#f4fbe0'), (0.58, '#b4e08c'), (0.85, '#6cc062')]); n.set(color=n.blend(0.25, c, n.ramp(s, [(0.35, '#a8c0a0'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.4, coat=0.3, sss=0.15, ssss=0.1); return n.m


SPRITES.update({
    'case': dict(box=(-15, -6, 13, 20), make=briefcase), 'trunk': dict(box=(-21, -3, 22, 30), make=trunk), 'satchel': dict(box=(-13, -10, 13, 23), make=satchel), 'shopping': dict(box=(-17, -2, 16, 34), make=shopping),
})


# ---------- summer, on the wrong day ----------

@cached
def smoked():
    """Dark glass: lighter towards the bottom, and a sunset in it that is not the one behind us."""
    n = Nodes('smoked'); L = n.loc(); sp = n.add('SeparateXYZ', {0: L}); z = sp.outputs[2]; c = n.ramp(n.m1('ADD', n.m1('MULTIPLY', z, 0.80), 0.5), [(0.0, '#8a5a9e'), (0.35, '#5a4488'), (0.75, '#352c5e'), (1.0, '#2a2450')]); n.set(color=c, rough=0.05, spec=0.6, coat=1.0, coatr=0.02, glow=0.18, glowc=c); return n.m


def shades():
    """The origin is between the eyes. There is a palm tree in them, wherever one looks."""
    tidy(); fr = gloss('#ff8a2e', rough=0.14, coat=0.9); br = brass_()
    with front(), at(k=0.93):
        for s in (-1, 1):
            c = v3(0.70 * s, 0, -0.03)
            with at(c, (0, 0, 0.10 * s)):
                a = np.linspace(0, TAU, 44, endpoint=False); ring(np.stack([np.cos(a) * 0.545, 0 * a, np.sin(a) * 0.545], 1), 0.088, fr, n=16, s=1, side=(0, 1, 0), flat=(0.9, 1.05))
                H = Hide(ball((0, 0.02, 0), (0.53, 0.09, 0.53), smoked(), n=52, m=36))
                # what they have seen
                sun = ember('#ff9a4a', 0.75); pal = ember('#b98ae0', 0.50); dough(oval(0.13, c=(0.13, -0.17), n=40), T=0.003, w=0.01, step=0.05, mat=sun, bend=onto(H, (0, -1, 0), up=0.003))
                pen(H, [(-0.16, -1, -0.40), (-0.18, -1, -0.20), (-0.13, -1, 0.0)], [0.022, 0.018, 0.013], pal, up=0.002, n=6)
                for w, l in ((0.25, 0.20), (0.95, 0.17), (2.1, 0.17), (2.95, 0.19), (-0.35, 0.15), (3.6, 0.14)): d = v3(cos(w), 0, sin(w)); q = v3(-0.13, -1, 0.0); pen(H, [q, q + d * l * 0.55 + v3(0, 0, 0.030), q + d * l + v3(0, 0, -0.035)], [0.008, 0.026, 0.006], pal, up=0.002, n=6)
                t = np.linspace(rad(108), rad(160), 9); tube([H.hit((cos(q) * 0.40, -1, sin(q) * 0.40), up=0.004)[0] for q in t], [0.006, 0.028, 0.034, 0.028, 0.006], ember('#ffffff', 0.85), n=8, s=2, flat=(1, 0.4), side=(0.7, 0, 0.7)); ball(H.hit((cos(rad(172)) * 0.40, -1, sin(rad(172)) * 0.40), up=0.004)[0], (0.026, 0.010, 0.026), ember('#ffffff', 0.85), n=10, m=7)
            # arms, going back to the ears
            tube([(1.24 * s, 0.02, 0.10), (1.33 * s, 0.10, 0.11), (1.36 * s, 0.60, 0.09)], [0.085, 0.075, 0.060], fr, n=14, s=5, flat=(1, 1.1)); ball((1.235 * s, -0.095, 0.11), (0.032, 0.022, 0.032), br, n=12, m=8)
        tube([(-0.215, -0.03, 0.10), (-0.10, -0.06, 0.175), (0.10, -0.06, 0.175), (0.215, -0.03, 0.10)], [0.080, 0.072, 0.072, 0.080], fr, n=16, s=6, side=(0, 1, 0))


def parasol():
    """It stands on the origin, a little askew, and somebody is on his way up."""
    tidy(); wd = wood('#e6b06e', dark='#b87a40', axis=2, coat=0.4); co, cr = '#ff6f61', '#fff4dc'; R, Zr, Hh = 2.95, 4.98, 1.12; N = 8
    with at((0, 0, 0), (0.0, 0.10, 0)):
        tube([(0, 0, 0.05), (0, 0, 3), (0, 0, 6.12)], [0.110, 0.105, 0.095], wd, n=18, s=6, caps=(0.3, 0)); tube([(0, 0, -0.02), (0, 0, 0.30)], [0.045, 0.125], brass_(), n=16, s=2); tube([(0, 0, 3.30), (0, 0, 3.56)], 0.150, gloss('#ff6f61', rough=0.2), n=20, s=1, caps=(0.2, 0.2)); ball((0, 0, 6.26), (0.15, 0.15, 0.17), gloss('#ffd040', rough=0.15, coat=0.8), n=22, m=14)
        # the cloth: eight pieces that sag between the ribs
        a = np.arange(N * 16) / (N * 16) * TAU; rib = np.abs(np.sin(a * N / 2)) ** 0.9; Rn = np.linspace(0.03, 1, 24)
        def cap_(q, d=0.0): r = R * q * (1 - 0.040 * rib * q ** 2); z = Zr + Hh * (1 - q ** 1.75) - 0.17 * rib * q * (1.15 - q) * 1.6 + 0.02 * np.sin(a * 5) * q + d; return np.stack([np.cos(a) * r, np.sin(a) * r, z], 1)
        P = np.array([cap_(q) for q in Rn])
        for g_, hx in ((0, co), (1, cr)):          # one colour after the other, so that the edges stay sharp
            for k in range(g_, N, 2): j = [(k * 16 + i) % (N * 16) for i in range(17)]; loft(P[:, j], sailcloth(hx), closed=False, cap=(False, False))
        ld = cap_(1.0)
        for k in range(N):          # the edge: a scallop to every piece, in the other colour
            j = [(k * 16 + i) % (N * 16) for i in range(17)]; q = np.linspace(0, 1, 17); drop = 0.13 + 0.30 * np.sin(q * PI) ** 0.7; top = ld[j]; e = np.stack([np.cos(a[j]), np.sin(a[j]), 0 * q], 1); low = top - v3(0, 0, 1) * drop[:, None] + e * 0.05 * np.sin(q * PI)[:, None]; mid = (top + low) / 2 + e * 0.045
            loft(np.array([top, mid, low]), sailcloth(cr if k % 2 == 0 else co), closed=False, cap=(False, False)); tube(low, 0.026, yarn('#ffb13e', twist=6), n=7, s=1)
            tube([cap_(q_)[(k * 16) % (N * 16)] + v3(0, 0, 0.008) for q_ in np.linspace(0.04, 1, 14)], 0.024, nap('#ffe2b4'), n=7, s=1); c = ld[(k * 16) % (N * 16)]; ball(c, 0.062, gloss('#ffd040', rough=0.2), n=14, m=9)
        # the crab
        rd = gloss('#ff5238', rough=0.25, coat=0.6)
        with at((0.02, -0.20, 1.62), (0, 0.55, 0), 0.92):
            ball((0, 0, 0), (0.34, 0.16, 0.25), rd, n=32, m=20); ball((0, -0.10, -0.05), (0.24, 0.09, 0.15), gloss('#ff8a6a', rough=0.3, coat=0.5), n=24, m=14)
            for s in (-1, 1):
                for i in range(3): b = rad(-8 - 32 * i); tube([(0.26 * s * cos(b * 0.6), 0, 0.10 - 0.12 * i), (s * (0.44 - 0.03 * i), -0.03, 0.08 - 0.16 * i), (s * (0.40 - 0.06 * i), 0.06, -0.10 - 0.16 * i)], [0.040, 0.036, 0.016], rd, n=9, s=4)
                tube([(0.24 * s, -0.02, 0.14), (0.42 * s, -0.05, 0.30), (0.38 * s, -0.06, 0.42)], [0.05, 0.045, 0.05], rd, n=10, s=4)
                with at((0.38 * s, -0.06, 0.50), (0, -0.25 * s, 0)): ball((0.055, 0, 0.05), (0.065, 0.055, 0.13), rd, n=16, m=11, rot=(0, 0.30, 0)); ball((-0.055, 0, 0.05), (0.060, 0.055, 0.12), rd, n=16, m=11, rot=(0, -0.38, 0))
                tube([(0.10 * s, -0.06, 0.18), (0.11 * s, -0.08, 0.34)], 0.022, rd, n=8, s=1); eye((0.115 * s, -0.09, 0.39), (0.1 * s, -1, 0.1), 0.082, 'open', look=(0.1, 0.8), s=s, lid='#ff5238', big=0.55, line=0.8, al=30)
            tube([(-0.09, -0.185, -0.03), (0, -0.20, -0.075), (0.09, -0.185, -0.03)], [0.010, 0.017, 0.010], ink(), n=6, s=4)


@cached
def sailcloth(hex):
    n = Nodes('sailcloth'); L = n.loc(); a = n.noise(L, 1.6, 4, 0.55); b = n.noise(L, 26, 3, 0.7); c = n.blend(0.22, lin(hex), n.ramp(b, [(0.3, '#b8a8ac'), (0.62, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.85, sheen=0.25, spec=0.12, normal=n.bump(b, 0.010, 0.4, n.bump(a, 0.10, 0.35)), glow=0.10, glowc=c); return n.m


@cached
def ice():
    """Frozen, painted by hand, beginning to run."""
    n = Nodes('ice'); L = n.loc(); c = n.add('Attribute', attribute_name='Col').outputs['Color']; a = n.noise(L, 6, 4, 0.65); b = n.noise(L, 20, 3, 0.7); c = n.blend(n.ramp(a, [(0.50, '#000000'), (0.72, '#5a5a5a')]), c, '#ffffff'); n.set(color=c, rough=0.16, coat=0.8, coatr=0.08, spec=0.5, sss=0.25, ssss=0.12, normal=n.bump(a, 0.035, 0.5, n.bump(b, 0.01, 0.4)), glow=0.12, glowc=c); return n.m


def lolly():
    """The origin is where one holds the stick. One bite is gone already."""
    tidy(); O = even([(-0.29, -0.44), (0.0, -0.47), (0.29, -0.44), (0.345, -0.36), (0.36, 0.05), (0.35, 0.32), (0.24, 0.53), (0.0, 0.62), (-0.24, 0.53), (-0.35, 0.32), (-0.36, 0.05), (-0.345, -0.36)], 0.018); O = bitten(O, (0.36, 0.52), 0.235, (165, 210, 255), 0.075)
    def paint_(x, z, d): w = 0.025 * np.sin(x * 9 + 1); e = np.hypot(x - 0.36, z - 0.52) - 0.30; return tone(len(x), '#ffd23c', (smooth(0.008, -0.008, z + w - 0.20), '#ff8a3a'), (smooth(0.008, -0.008, z + w + 0.12), '#ff4a72'), (smooth(0.03, -0.01, e), '#fff0b0'))
    with front(), at((0, 0, 0), (0, 0.12, 0), 0.88):
        dough(even(rrect(0.17, 0.78, 0.08), 0.03, s=0) + (0, 0.10), T=0.040, w=0.03, step=0.05, mat=wood('#f0cc94', dark='#d0a066', coat=0.1, rough=0.6))
        with at((0, 0, 0.87)):
            o = dough(O, T=0.155, w=0.14, step=0.018, mat=ice(), paint=paint_, up=lambda x, z, d: -0.040 * np.exp(-((np.abs(x) - 0.125) / 0.050) ** 2) * smooth(0.10, 0.16, d) * smooth(0.45, 0.30, z) * smooth(-0.38, -0.30, z)); m = gloss('#ff4a72', rough=0.12, coat=0.9, sss=0.2)
            tube([(-0.20, -0.02, -0.40), (-0.21, -0.03, -0.52), (-0.20, -0.02, -0.60)], [0.050, 0.030, 0.045], m, n=12, s=4); tube([(0.10, -0.03, -0.43), (0.10, -0.03, -0.51)], [0.045, 0.036], m, n=12, s=3); glint((-0.225, -0.150, 0.26), (0.022, 0.008, 0.085), 1.3, rot=(0, 0.12, 0)); glint((-0.225, -0.152, 0.13), (0.018, 0.008, 0.022), 1.2)


def cone():
    """Three scoops, and no hand is steady enough. The origin is where one holds it."""
    tidy(); wf, w2 = wall.baked('#ffdc9a', '#f0b060', '#d98a3e', 0.0, 2.0, 0.5, 0.2, 0.05), clay('#d98c42', rough=0.55, sss=0.05, lumps=1.0); rnd = random.Random(6)
    with at((0, 0, 0), (0, 0.05, 0), 0.84):
        prof = [(0.03, -0.58), (0.10, -0.40), (0.24, 0.02), (0.385, 0.46), (0.40, 0.50), (0.36, 0.50), (0.0, 0.42)]; H = Hide(lathe(prof, wf, n=48, s=0))
        rr = lambda z: 0.03 + (0.385 - 0.03) * (z + 0.58) / 1.04
        for k in (-1, 1):
            for i in range(9): a0 = i / 9 * TAU; Z = np.linspace(-0.50, 0.46, 12); an = a0 + k * (Z + 0.58) * 1.15; tube(np.stack([np.cos(an) * (rr(Z) + 0.004), np.sin(an) * (rr(Z) + 0.004), Z], 1), 0.017, w2, n=6, s=1, raw=True)
        ring([(0.395 * cos(a), 0.395 * sin(a), 0.49) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.040, wf, n=9, s=1, side=(0, 0, 1))
        def scoop(c, r, hx, bits, seed, tilt):
            g = np.random.default_rng(seed); m = cream(hx)
            with at(c, (0, tilt, 0)):
                f = lambda V: V * (1 + 0.045 * _beasts.ripple(V, 4.0, seed))[:, None]; ball((0, 0, 0), (r, r, r * 0.92), m, n=56, m=38, warp=f)
                for i in range(15): a = i / 15 * TAU + g.uniform(-0.1, 0.1); q = r * g.uniform(0.20, 0.32); ball((cos(a) * r * 0.90, sin(a) * r * 0.90, -r * 0.55 + g.uniform(-0.03, 0.03)), (q, q, q * 0.72), m, n=14, m=10)
                for _ in range(bits[1]): d = unit(g.normal(size=3) + v3(0, -0.8, 0.4)); ball(d * r * 0.985, r * 0.055, gloss(bits[0], rough=0.3), n=8, m=6, rot=tuple(g.uniform(0, 3, 3)))
        scoop((0.01, 0, 0.66), 0.400, '#ffe59a', ('#8a4a2a', 9), 2, 0.05); scoop((0.075, -0.02, 1.13), 0.365, '#ff9fc0', ('#e8305a', 10), 5, 0.14); scoop((0.02, -0.03, 1.555), 0.330, '#a9e6b4', ('#5a3420', 12), 8, -0.10)
        # drips
        tube([(-0.30, -0.26, 0.52), (-0.29, -0.285, 0.36), (-0.262, -0.27, 0.22)], [0.055, 0.036, 0.050], cream('#ffe59a'), n=12, s=4); tube([(0.16, -0.36, 0.50), (0.15, -0.36, 0.40)], [0.055, 0.045], cream('#ffe59a'), n=12, s=3); tube([(0.22, -0.36, 0.92), (0.23, -0.40, 0.76), (0.225, -0.395, 0.68)], [0.050, 0.032, 0.044], cream('#ff9fc0'), n=12, s=4)
        ball((-0.01, -0.06, 1.955), 0.125, gloss('#f0263f', rough=0.05, coat=1.0), n=26, m=18); glint((-0.055, -0.165, 2.005), 0.021, 1.6); tube([(-0.01, -0.06, 2.06), (0.03, -0.06, 2.20), (0.14, -0.05, 2.29)], [0.016, 0.014, 0.020], nap('#5f9a3a'), n=7, s=5)
        tube([(0.24, 0.04, 1.60), (0.62, 0.02, 2.10)], 0.070, wall.baked('#ffdc9a', '#f0b060', '#d98a3e', 0.0, 3.0, 0.5, 0.2, 0.05), n=16, s=3, caps=(0, 0.1)); u = np.linspace(0, 1, 50); d = v3(0.38, -0.02, 0.50); e = unit(np.cross(d, (0, 1, 0))); f_ = unit(np.cross(d, e)); tube(v3(0.24, 0.04, 1.60) + d * u[:, None] + (np.cos(u * TAU * 5)[:, None] * e + np.sin(u * TAU * 5)[:, None] * f_) * 0.070, 0.013, w2, n=6, s=1, raw=True)


@cached
def cream(hex):
    n = Nodes('cream'); L = n.loc(); a = n.noise(L, 7, 5, 0.65); b = n.noise(L, 26, 3, 0.7); n.set(color=n.blend(0.18, lin(hex), n.ramp(a, [(0.35, '#c8a0a0'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.45, coat=0.25, coatr=0.2, sss=0.25, ssss=0.12, spec=0.35, normal=n.bump(b, 0.015, 0.5, n.bump(a, 0.06, 0.6)), glow=0.08, glowc=lin(hex)); return n.m


# ---------- for people with something to do ----------

def squeegee():
    """The origin is the hand; it wipes to both sides, wet edge up."""
    tidy(); ch, wd, rb, yl = chrome(wave=0.05), wood('#e8a85c', dark='#b8743a', axis=2, coat=0.45), clay('#4a4a7a', rough=0.35, sss=0.0, lumps=0.3), gloss('#ffd040', rough=0.2, coat=0.7); dr = gloss('#9fdcff', rough=0.04, coat=1.0)
    with front(), at((0, 0, 0), (-0.10, 0.05, 0)):
        tube([(0, 0, -0.62), (0, 0, -0.40), (0, 0, 0.0), (0, 0, 0.45), (0, 0, 0.62)], [0.150, 0.180, 0.155, 0.165, 0.120], wd, n=24, s=6, caps=(0.7, 0.3)); tube([(0, 0, 0.56), (0, 0, 0.70)], 0.135, yl, n=24, s=1, caps=(0.2, 0.2)); tube([(0, 0, 0.66), (0, 0, 1.12)], [0.075, 0.085], ch, n=16, s=2)
        with at((0, 0, -0.66), (PI / 2, 0, 0)): hoop(0.075, 0.024, brass_(), m=22, n=8)
        ball((0, -0.02, 1.16), (0.24, 0.11, 0.13), yl, n=30, m=18, warp=cube(3.5)); X = np.linspace(-1.26, 1.26, 9); tube(np.stack([X, 0 * X, 1.30 + 0.016 * X * X], 1), 0.088, ch, n=18, raw=True, flat=(0.8, 1.0), side=(0, 1, 0), caps=(0.3, 0.3))
        for s in (-1, 1): ball((1.27 * s, 0, 1.325), (0.06, 0.09, 0.105), yl, n=16, m=11)
        o = dough(even([(-1.30, 1.36), (-0.6, 1.345), (0.6, 1.345), (1.30, 1.36), (1.315, 1.60), (0.6, 1.575), (-0.6, 1.575), (-1.315, 1.60)], 0.04, s=5), T=0.034, w=0.04, step=0.06, mat=rb); g = np.random.default_rng(5)
        # wet: drops on their way, foam in the corner
        for x, z, l, r in ((-0.96, 1.26, 0.20, 0.050), (-0.42, 1.24, 0.12, 0.042), (0.52, 1.24, 0.26, 0.052), (0.86, 1.26, 0.14, 0.044)): tube([(x, -0.09, z), (x + 0.005, -0.10, z - l * 0.6), (x, -0.09, z - l)], [r * 0.45, r * 0.45, r], dr, n=12, s=5); glint((x - r * 0.4, -0.09 - r, z - l + r * 0.3), r * 0.22, 1.4)
        for x, z, r in ((-0.72, 1.50, 0.035), (-0.15, 1.52, 0.028), (0.20, 1.46, 0.040), (1.08, 1.50, 0.030), (0.68, 1.53, 0.026)): ball((x, -0.045, z), (r, r * 0.6, r * 1.1), dr, n=12, m=8)
        B = [ball((-1.28 + x, -0.05 + y, 1.62 + z), r, suds(), n=16, m=11) for x, y, z, r in ((0, 0, 0, 0.14), (0.17, -0.03, 0.04, 0.12), (0.32, 0.0, 0.01, 0.09), (0.06, -0.02, 0.14, 0.10), (-0.08, 0.02, -0.10, 0.09), (0.44, 0, 0, 0.055))]; fuse(B, suds(), voxel=0.022, smooth=1); bubble((-1.06, -0.16, 1.80), 0.085); bubble((0.98, -0.05, 1.70), 0.10); bubble((1.14, -0.05, 1.80), 0.055)


def sausages():
    """The origin is the left end of the string. Somebody has already had a taste of the fourth."""
    tidy(); sk = sausage(); tw = yarn('#fff0d0', twist=11); f = lambda x: -0.86 * np.sin(np.clip(x / 4.75, 0, 1) * PI) + 0.10 * np.sin(x * 2.2)
    with front():
        X = np.linspace(0.30, 4.52, 6); K = [v3(x, 0, f(x)) for x in X]
        for i, (a, b) in enumerate(zip(K[:-1], K[1:])):
            d = unit(b - a); u = v3(d[2], 0, -d[0]); a2, b2 = a + d * 0.075, b - d * 0.075; L = np.linalg.norm(b2 - a2); C_ = [a2 + d * L * t + u * 0.10 * sin(t * PI) * (1 if i % 2 else 0.75) for t in np.linspace(0, 1, 9)]; r = [0.050, 0.150, 0.200, 0.215, 0.218, 0.215, 0.200, 0.150, 0.050]
            o = tube(C_, r, sk, n=30, s=5, caps=(0.6, 0.6), side=(0, 1, 0))
            if i == 3:          # a bite out of the lower side
                c = C_[5] + u * 0.215; cut = [ball(c + v3(q * d[0], 0, q * d[2]) + v3(0, y, 0) , 0.105, clay('#ffb9a0', rough=0.6, sss=0.1, lumps=2.0), n=22, m=16) for q in (-0.10, 0.03, 0.15) for y in (-0.12, 0.04)]; carve(o, *cut, smooth=0)
            else: H = Hide(o); [pen(H, [C_[4] + d * q + u * k + v3(0, -1, 0) for q, k in ((-0.05 + z, -0.085), (0.02 + z, 0.0), (0.05 + z, 0.075))], [0.008, 0.016, 0.008], clay('#a8402c', rough=0.5, sss=0), up=0.001, n=6) for z in (-0.17, 0.0, 0.17)]
        for i, k in enumerate(K):
            if i in (0, 5): continue
            with at(k, (0, 0.3 * i, 0)): ring([(0.070 * cos(a), -0.0, 0.070 * sin(a)) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.030, tw, n=8, s=2, side=(0, 1, 0)); ball((0, -0.05, 0), (0.065, 0.05, 0.065), tw, n=12, m=8)
            for s in (-1, 1): tube([k + v3(0, -0.06, 0), k + v3(0.06 * s, -0.09, -0.10), k + v3(0.10 * s, -0.08, -0.19)], [0.022, 0.022, 0.016], tw, n=7, s=4)
        tube([(0, 0, 0.0), (0.10, 0, -0.06), K[0] + v3(-0.02, 0, 0.0), K[0] + v3(0.08, 0, -0.03)], [0.032, 0.030, 0.034, 0.05], tw, n=8, s=5, side=(0, 1, 0)); ball((0, 0, 0), 0.055, tw, n=12, m=9); d = unit(K[5] - K[4]); tube([K[5] - d * 0.06, K[5] + d * 0.08, K[5] + d * 0.16 + v3(0.05, 0, -0.05)], [0.045, 0.030, 0.026], tw, n=8, s=4, side=(0, 1, 0))


@cached
def sausage():
    n = Nodes('sausage'); L = n.loc(); a = n.noise(L, 3.0, 4, 0.6); b = n.noise(L, 30, 3, 0.7); c = n.blend(0.42, lin('#dd6a48'), n.ramp(a, [(0.32, '#a8584a'), (0.62, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.20, coat=0.7, coatr=0.1, spec=0.5, sss=0.15, ssss=0.1, normal=n.bump(a, 0.05, 0.4, n.bump(b, 0.006, 0.3)), glow=0.05, glowc=c); return n.m


def megaphone():
    """The origin is the mouthpiece, the noise comes out on the right."""
    tidy(); rd, wh, cr, bk = gloss('#f0414b', rough=0.16, coat=0.8), gloss('#fffaf0', rough=0.18, coat=0.7), gloss('#ffe3b0', rough=0.35, coat=0.3), ink('#4a4468'); yl = gloss('#ffd040', rough=0.2, coat=0.7)
    with front(), at((0, 0, 0), (0, -0.06, -0.52), 0.92):
        with at((0, 0, 0), (0, PI / 2, 0)):
            r = lambda z: float(np.interp(z, [0.30, 0.9, 1.5, 2.1, 2.55, 2.78], [0.190, 0.265, 0.385, 0.575, 0.800, 0.960]))
            lathe([(0.0, 0.03), (0.13, 0.03), (0.17, 0.0), (0.205, 0.03), (0.200, 0.10), (0.145, 0.20), (0.150, 0.30), (0.19, 0.34)], bk, n=48, s=3)
            for z0, z1, m in ((0.30, 0.95, rd), (0.95, 1.55, wh), (1.55, 2.79, rd)): Z = np.linspace(z0, z1, 12); o = lathe([(r(z), z) for z in Z], m, n=80); H = Hide(o)
            lathe([(0.955, 2.76), (0.995, 2.77), (1.005, 2.82), (0.975, 2.85), (0.945, 2.82)], yl, n=80, s=3); lathe([(0.945, 2.80), (0.78, 2.54), (0.56, 2.10), (0.37, 1.5), (0.20, 1.1), (0, 1.08)], cr, n=80, s=4); lathe([(0, 1.5), (0.10, 1.5), (0.15, 1.42), (0.15, 1.2)], bk, n=30, s=2)
        # grip, trigger, a loop to carry it
        tube([(0.92, 0, -0.20), (0.92, 0, -0.52), (0.86, 0, -0.86), (0.84, 0, -1.00)], [0.120, 0.125, 0.140, 0.120], bk, n=20, s=5, flat=(1.1, 0.8), side=(1, 0, 0)); box((1.07, 0, -0.44), (0.11, 0.10, 0.19), yl, bev=0.03)
        tube([(1.75, 0.0, -0.42), (1.60, 0.02, -0.98), (1.20, 0.03, -1.24), (0.86, 0.0, -1.03)], 0.040, yarn('#ffd040', twist=8), n=9, s=7, side=(0, 1, 0)); ball((1.75, 0, -0.44), 0.065, yl, n=14, m=10)
        # a star, because it belongs to somebody
        q = np.array([star5(0.225, 0.5)(i / 10 * TAU) for i in range(10)]); dough(even(q, 0.03, s=0), T=0.022, w=0.03, step=0.05, mat=yl, bend=onto(H, (1.92, -1, 0.02), up=0.012))


SPRITES.update({
    'shades': dict(box=(-14, -7, 14, 7), make=shades), 'parasol': dict(box=(-27, -64, 37, 2), make=parasol), 'lolly': dict(box=(-4, -14, 6, 4), ppu=10, make=lolly), 'cone': dict(box=(-5, -20, 8, 6), ppu=10, make=cone),
    'squeegee': dict(box=(-15, -21, 16, 9), make=squeegee), 'sausages': dict(box=(-2, -2, 49, 13), make=sausages), 'megaphone': dict(box=(-2, -12, 29, 13), make=megaphone),
})
