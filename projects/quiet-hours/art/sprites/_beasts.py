"""What the animals are made of: lumps of wool pressed together, painted, a little fuzzy. (A helper, not a sheet of sprites.)

A part (a head, a whole walking body) is made inside `with press(paint):`. Every ball and tube made in there is joined into one skin
on a bench of its own, coloured by where it is on that bench, and only then moved into place: so the stripes and the felt stick to
the part while it walks. Heads look along -Y and are about one unit in radius, as in people.py; turn = +90 degrees looks right.
"""
from outdoor import *

SPRITES = {}
VIEW = v3(0, CT, -ST)          # which way the camera looks
INK = '#3a1a22'


# ---------- wool ----------

@cached
def wool(fuzz=1.0, scale=1.0, dirt=0.30, sheen=0.35):
    """Felt that takes its colour from the mesh."""
    n = Nodes('wool'); L = n.loc(); a = n.noise(L, 7 * scale, 6, 0.75); b = n.noise(L, 38 * scale, 4, 0.7)
    col = n.add('Attribute', attribute_name='Col').outputs['Color']
    c = n.blend(dirt, col, n.ramp(a, [(0.3, '#7a6a70'), (0.5, '#dcd6d8'), (0.72, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.95, sheen=sheen, sheenr=0.45, sheenc=col, spec=0.10, normal=n.bump(b, 0.03, 0.7 * fuzz, n.bump(a, 0.06, 0.6 * fuzz)))
    return n.m


@cached
def lintm():
    n = Nodes('lint'); n.set(color=n.add('Attribute', attribute_name='Col').outputs['Color'], rough=1.0, spec=0.05); return n.m


@cached
def glaze(rough=0.10, coat=0.9):
    """Enamel that takes its colour from the mesh: for irises."""
    n = Nodes('glaze'); n.set(color=n.add('Attribute', attribute_name='Col').outputs['Color'], rough=rough, coat=coat, coatr=0.06, spec=0.5); return n.m


@cached
def stitch(hex, hex2=None, n1=12, n2=7.5, stripe=None, duty=0.5, gap=(0.46, 0.30, 0.32), rib=False):
    """The kit's knitting with more light in it: between the stitches the wool only gets deeper, not black, so that a tiny scarf keeps its colour at night."""
    n = Nodes('stitch'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]
    fx = n.m1('FRACT', n.m1('MULTIPLY', x, n1)); a = n.m1('ABSOLUTE', n.m1('SUBTRACT', fx, 0.5)); skew = n.m1('ADD', n.m1('MULTIPLY', y, n2), n.m1('MULTIPLY', a, -1.3))
    fy = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5)); leg = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True)
    h = n.m1('POWER', n.m1('MULTIPLY', leg, n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', fy, 1.7), clampd=True)), 0.55); c = lin(hex)
    if stripe: c = n.blend(n.m1('LESS_THAN', n.m1('FRACT', n.m1('DIVIDE', n.m1('DIVIDE', n.m1('FLOOR', skew), n2), stripe)), duty), c, hex2)
    g = n.noise(n.loc(), 34, 4, 0.75); c = n.blend(0.25, c, n.ramp(g, [(0.2, '#b4a6a8'), (0.7, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.m1('SUBTRACT', 1.0, h), c, (*gap, 1), 'MULTIPLY')
    nb = n.bump(g, 0.02, 0.4, n.bump(n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', x, n1 * PI / 2))), 0.09, 1.0)) if rib else n.bump(g, 0.02, 0.45, n.bump(h, 0.075, 1.0))
    n.set(color=c, rough=0.95, sheen=0.25, sheenr=0.5, sheenc=c if not isinstance(c, tuple) else None, spec=0.08, normal=nb); return n.m


ink = lambda: clay(INK, rough=0.45, sss=0.0, lumps=0.2)
bead = lambda hex='#1a1016': gloss(hex, rough=0.06, coat=1.0)
glint = lambda: lampglow('#ffffff', 2.4)


def ripple(V, k=2.0, seed=0):
    """Smooth wobble over the points V, about -1..1."""
    r = np.random.default_rng(seed); out = 0
    for _ in range(5): d = unit(r.normal(size=3)); out = out + np.sin(V @ d * k * r.uniform(0.7, 1.6) + r.uniform(0, TAU))
    return out / 2.6


class Coat:
    """Colours for the points V of a skin, one laid over the other."""
    def __init__(s, V, hex): s.V = V; s.C = np.tile(np.array(lin(hex))[:3], (len(V), 1))

    def lay(s, m, hex, k=1.0): m = np.clip(m, 0, 1)[:, None] * k; s.C = s.C * (1 - m) + np.array(lin(hex))[:3] * m; return s

    def egg(s, c, r, hex, soft=0.16, k=1.0):
        """A patch: everything within an egg."""
        d = np.linalg.norm((s.V - np.asarray(c, float)) / np.asarray(r, float), axis=1); return s.lay((1 - d) / soft + 0.5, hex, k)

    def rope(s, P, r, hex, soft=0.03, k=1.0, jag=0.0):
        """A stripe along the points P, thick at r[0], thin at r[-1]."""
        P = np.asarray(P, float); r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(len(P), float(r)); best = np.full(len(s.V), -9.0)
        for a, b, ra, rb in zip(P[:-1], P[1:], r[:-1], r[1:]):
            d = b - a; t = np.clip((s.V - a) @ d / max(1e-9, d @ d), 0, 1); q = np.linalg.norm(s.V - a - t[:, None] * d, axis=1); best = np.maximum(best, (ra + (rb - ra) * t) - q)
        if jag: best = best + jag * ripple(s.V, 14, 5)
        return s.lay(best / soft + 0.5, hex, k)


    @property
    def rgba(s): return np.c_[s.C, np.ones(len(s.C))]          # for ball(paint=...)


def plain(hex): return lambda V, N: Coat(V, hex)


def fibres(V, N, C, T, M, n, l, r=0.0065, seed=3, comb=None, wild=0.25):
    """Loose ends of wool: ribbons that face the camera but take the light like the skin they grow on."""
    g = np.random.default_rng(seed); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; A = np.linalg.norm(np.cross(b - a, c - a), axis=1); nz = lambda q: q / np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None]
    k = g.choice(len(T), n, p=A / A.sum()); u = g.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; w = np.c_[1 - u.sum(1), u][:, :, None]
    P, Q, K = (V[T[k]] * w).sum(1), nz((N[T[k]] * w).sum(1)), (C[T[k]] * w).sum(1)
    L = (l(P) if callable(l) else np.full(n, l)) * g.uniform(0.45, 1.15, n)
    D = Q + g.normal(0, wild, (n, 3)) + (0 if comb is None else comb(P, Q) if callable(comb) else np.asarray(comb, float))
    R = M[:3, :3]; k = abs(np.linalg.det(R)) ** (1 / 3); P, Q, D = P @ R.T + M[:3, 3], nz(Q @ R.T), nz(D @ R.T); D = nz(D - np.outer(D @ VIEW, VIEW) * 0.75); L = (L * k)[:, None]; S = nz(np.cross(D, VIEW)) * r * k
    E = nz(D + g.normal(0, 0.30, (n, 3))); p0, p1 = P - Q * 0.012, P + D * L * 0.55; p2 = p1 + E * L * 0.5
    X = np.stack([p0 - S, p0 + S, p1 + S * 0.8, p1 - S * 0.8, p2], 1).reshape(-1, 3); i = np.arange(n) * 5
    F = [t for q in i.tolist() for t in ((q, q + 3, q + 2, q + 1), (q + 3, q + 4, q + 2))]
    me = bpy.data.meshes.new('lint'); me.from_pydata(X.tolist(), [], F); col = np.repeat(K[:, None, :], 5, 1) * np.array([1, 1, 1.05, 1.05, 1.15])[None, :, None]
    me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[np.clip(col.reshape(-1, 3), 0, 1), np.ones(n * 5)].astype(np.float32).ravel())
    me.shade_smooth(); me.normals_split_custom_set_from_vertices(np.repeat(nz(Q + 0.25 * D), 5, 0).tolist()); me.materials.append(lintm())
    o = bpy.data.objects.new('lint', me); into.now.objects.link(o); o.visible_shadow = False; return o


class press:
    """Everything made inside becomes one skin, coloured by paint(V, N). lint = (how many loose fibres, how long)."""
    def __init__(s, paint, voxel=0.045, smooth=4, lint=(6000, 0.055), comb=None, seed=3, mat=None, wild=0.25, r=0.0065):
        s.k = paint, voxel, smooth, lint, comb, seed, mat, wild, r

    def __enter__(s): s.M = np.array(at.stack[-1]); at.stack.append(Matrix.Identity(4)); s.had = {o.name for o in into.now.objects}; return s

    def __exit__(s, *e):
        at.stack.pop()
        if e[0]: return False
        paint, voxel, smooth, lint, comb, seed, mat, wild, r = s.k
        o = fuse([o for o in into.now.objects if o.name not in s.had], mat or wool(), voxel=voxel, smooth=smooth); me = o.data; n = len(me.vertices)
        V, N = np.zeros(n * 3, np.float32), np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', V); me.vertices.foreach_get('normal', N); V, N = V.reshape(-1, 3).astype(float), N.reshape(-1, 3).astype(float)
        C = paint(V, N); C = C.C if isinstance(C, Coat) else C
        me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[C, np.ones(n)].astype(np.float32).ravel())
        if lint: me.calc_loop_triangles(); T = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); s.lint = fibres(V, N, C, T.reshape(-1, 3), s.M, lint[0], lint[1], r=r, seed=seed, comb=comb, wild=wild)
        me.transform(Matrix(s.M.tolist())); me.update(); s.o = o


# ---------- faces ----------

def eye(c, r, out=(0, -1, 0), look=(0, -1, 0), kind='open', lid=0.18, lidc='#e8a070', iris=None, pupil=0.52, slit=1.0, white='#fffaf0', up=(0, 0, 1), rim=None, shine=1.0, line=1.0):
    """out: which way it bulges; look: where it looks. lid 0 is wide open, 1 shut; kind = open, shut (asleep) or happy. rim draws a dark edge round it.
    iris = (near the pupil, at the edge). A shut eye with lidc=None is only its line: press a lump of wool there yourself."""
    c = np.asarray(c, float); out, up = unit(out), np.asarray(up, float); up = unit(up - out * np.dot(up, out)); side = np.cross(up, out)
    if kind != 'open':
        if lidc: ball(c, r * 1.03, felt(lidc, scale=0.8), n=26, m=18)
        t = np.linspace(-1.1, 1.1, 15); h = -1 if kind == 'shut' else 1
        tube([c + r * 1.05 * unit(side * sin(q) + out * cos(q) + up * h * (1.05 * cos(q) - 0.72)) for q in t], [r * 0.06 * line, r * 0.14 * line, r * 0.165 * line, r * 0.14 * line, r * 0.06 * line], ink(), n=8, s=1); return
    d = unit(unit(look) * 0.75 + out)
    if rim: ball(c - out * r * 0.42, r * 1.16, clay(rim, rough=0.6, sss=0, lumps=0.2), n=26, m=18)
    if iris:
        i0, i1 = [np.array(lin(q)) for q in iris]; g = lambda V: i0 + (i1 - i0) * np.clip((0.90 - V[:, 2]) / 0.42, 0, 1)[:, None] ** 1.2
        with at(m=basis(c, d, up)): ball((0, 0, 0), r, glaze(), n=40, m=40, paint=g)
    else: ball(c, r, gloss(white, rough=0.10, coat=0.9), n=32, m=22)
    with at(m=basis(c + d * r * 0.72, d, up)): ball((0, 0, 0), (r * pupil, r * pupil * slit, r * 0.34), bead('#120c14'), n=26, m=14)
    for a, b, k in ((-0.26, 0.34, 0.17), (0.24, -0.26, 0.085)): ball(c + unit(d + side * a + up * b) * r * 1.03, r * k * shine, glint(), n=10, m=8)
    if lid > 0:
        a = rad(lerp(80, -10, lid)); q = np.linspace(0, PI / 2, 12)
        with at(m=basis(c, up * cos(a) - out * sin(a), out)): lathe([(cos(u) * r * 1.09, sin(u) * r * 1.09) for u in q], felt(lidc, scale=0.8), n=32); hoop(r * 1.09, r * 0.055 * line, ink(), m=32, n=6)


def button(c, r, look=(0, -1, 0), hex='#1a1016'):
    """A boot button for an eye, with a light in it."""
    c = np.asarray(c, float); d = unit(look); side = unit(np.cross((0, 0, 1), d)); up = np.cross(d, side); ball(c, r, bead(hex), n=22, m=16)
    ball(c + unit(d * 1.0 - side * 0.0 + up * 0.5 + v3(-0.30, 0, 0)) * r * 0.96, r * 0.24, glint(), n=10, m=8)


def lash(c, r, out=(0, -1, 0), kind='shut', w=1.0, thick=1.0, mat=None, up=(0, 0, 1)):
    """A shut eye that is only a line. shut hangs down, happy arches up."""
    c = np.asarray(c, float); out, up = unit(out), np.asarray(up, float); up = unit(up - out * np.dot(up, out)); side = np.cross(up, out); t = np.linspace(-1.2, 1.2, 13); h = -1 if kind == 'shut' else 1
    tube([c + r * (side * sin(q) * w + out * 0.25 * cos(q) + up * h * (0.85 * cos(q) - 0.55)) for q in t], [r * 0.09 * thick, r * 0.21 * thick, r * 0.23 * thick, r * 0.21 * thick, r * 0.09 * thick], mat or ink(), n=8, s=1)


def whose(V, limbs):
    """Which limb each point of a skin belongs to, how far along it (0..1) and where from its middle. limbs = [(curve, radii)]."""
    best = np.full(len(V), 1e9); who, t, off = np.zeros(len(V), int), np.zeros(len(V)), np.zeros((len(V), 3))
    for k, (C, R) in enumerate(limbs):
        C = np.asarray(C, float); R = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(R)), R); d = np.linalg.norm(V[:, None, :] - C[None], axis=2) - R[None]; j = d.argmin(1); q = d[np.arange(len(V)), j]; m = q < best
        best[m] = q[m]; who[m] = k; t[m] = j[m] / (len(C) - 1); off[m] = V[m] - C[j[m]]
    return who, t, off


def bands(t, freq, thr, soft=0.35):
    """Stripes: 1 where the wave of t is above thr (thr may differ from point to point, so that stripes taper)."""
    return np.clip((np.sin(np.asarray(t) * TAU * freq) - thr) / soft + 0.5, 0, 1)


def spikes(P, D, l, r, base='#8a5a3e', tip='#f6dfb4', n=6, seed=1, jitter=0.12, mid=0.5):
    """Spines: soft cones of felt at the points P along the directions D."""
    g = np.random.default_rng(seed); P = np.asarray(P, float); D = np.asarray(D, float) + g.normal(0, jitter, (len(P), 3)); D /= np.linalg.norm(D, axis=1)[:, None]; l = np.broadcast_to(l, len(P)) * g.uniform(0.85, 1.15, len(P)); V, F, C = [], [], []
    a = np.arange(n) / n * TAU; c0, c1 = np.array(lin(base)), np.array(lin(tip))
    for i, (p, d) in enumerate(zip(P, D)):
        x = unit(np.cross(d, (0.3, 0.2, 0.9))); y = np.cross(d, x); o = len(V)
        for t, k in ((0, 1.0), (0.4, 0.80), (0.8, 0.36)):
            for q in a: V.append(p + d * l[i] * t + (x * cos(q) + y * sin(q)) * r * k); C.append(lerp(c0, c1, clamp((t - mid + 0.25) / 0.5)))
        V.append(p + d * l[i]); C.append(c1)
        for j in range(2): F += [(o + j * n + q, o + j * n + (q + 1) % n, o + j * n + n + (q + 1) % n, o + j * n + n + q) for q in range(n)]
        F += [(o + 2 * n + q, o + 2 * n + (q + 1) % n, o + 3 * n) for q in range(n)]
    return mk(V, F, wool(), col=C)


def flakes(P, N, D, l, w, cols, lift=0.10, cup=0.18, thick=0.022, tip=1.25, root=0.80, seed=1, jitter=0.10, pointy=0.0):
    """Feathers: rounded flakes of felt rooted at P, lying on the skin whose normals are N and pointing along D. l, w and cols one for all or one each."""
    g = np.random.default_rng(seed); n = len(P); l, w = np.broadcast_to(l, n), np.broadcast_to(w, n); cols = [cols] * n if isinstance(cols, str) else cols; V, F, C = [], [], []; vv, m = (0, 0.2, 0.4, 0.56, 0.70, 0.82, 0.91, 0.97, 1.0), 5; rows = len(vv)
    for i in range(n):
        nn = unit(N[i]); d = np.asarray(D[i], float); d = unit(d - nn * np.dot(d, nn) + g.normal(0, jitter, 3)); s = unit(np.cross(d, nn)); o = len(V); c = np.array(lin(cols[i]))
        for j in range(rows):
            v = vv[j]; hw = w[i] * (0.62 + 0.38 * sin(PI * min(1, v * 1.15) * 0.62)) * (1.0 if v < 0.55 else sqrt(max(0.0, 1 - ((v - 0.55) / 0.46) ** 2)) * (1 - pointy * (v - 0.55)))
            for k in range(m): u = k / (m - 1) * 2 - 1; V.append(np.asarray(P[i]) + d * l[i] * v + s * u * hw + nn * (0.01 + lift * l[i] * v ** 1.4 - cup * w[i] * u * u)); C.append(np.r_[np.clip(c[:3] * lerp(root, tip, v), 0, 1), 1])
        F += [(o + j * m + k, o + j * m + k + 1, o + j * m + m + k + 1, o + j * m + m + k) for j in range(rows - 1) for k in range(m - 1)]
    o = mk(V, F, wool(), col=C)
    if thick: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0
    return o


def dots(n, top=1.0, bottom=-1.0, turn=0.0):
    """n directions spread evenly over a ball, from the top down."""
    z = np.linspace(top, bottom, n); a = np.arange(n) * 2.399963 + turn; q = np.sqrt(np.clip(1 - z * z, 0, 1)); return np.stack([np.cos(a) * q, np.sin(a) * q, z], 1)


def hide_below(z=0.0, y=-4.0, size=30):
    """Nothing under picture height 0 shows behind this: snow line, sill, edge of a hole. Things nearer than y still do."""
    p = E(0, -z * 10, y); o = mk([(-size, 0, -size), (size, 0, -size), (size, 0, 0), (-size, 0, 0)], [(0, 1, 2, 3)], None, smooth=False); o.location = (0, y, p[2]); o.is_holdout = True
    for q in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission'): setattr(o, q, False)
    return o


# ---------- legs ----------

def gait(ph, reach=0.5, lift=0.30, duty=0.6):
    """Where a foot is at phase ph of its step (0: it lands): (forward, up, how much the heel is off). The body moves 2 * reach / duty in a cycle."""
    ph %= 1.0
    if ph < duty: t = ph / duty; return reach * (1 - 2 * t), 0.0, 0.5 * max(0, t - 0.75) / 0.25
    t = (ph - duty) / (1 - duty); return -reach + 2 * reach * ease(t), lift * sin(PI * t ** 0.85), 0.9 * (1 - t) - 0.35 * t * (1 - t)


# ---------- things they wear ----------

def bell(c, r, k=1.0):
    with at(c):
        ball((0, 0, 0), r, gloss('#ffc62e', rough=0.16, coat=0.9), n=22, m=14); hoop(r * 1.01, r * 0.10, gloss('#f2a51e', rough=0.2, coat=0.6), n=8)
        with at((0, -r * 0.93, -r * 0.35)): ball((0, 0, 0), (r * 0.22, r * 0.1, r * 0.22), bead('#4a2a1a'), n=10, m=8)


def fringe(p, w, d, hexs, n=6, l=0.22, r=0.03, side=(1, 0, 0)):
    """Loose ends of a scarf, n of them, across w at p, hanging along d."""
    p, d, side = np.asarray(p, float), unit(d), unit(side)
    for i in range(n): q = p + side * (i / (n - 1) - 0.5) * w; tube([q, q + d * l * 0.6, q + d * l + side * 0.02 * (-1) ** i], [r, r, r * 0.7], yarn(hexs[i % len(hexs)]), n=6, s=2)
