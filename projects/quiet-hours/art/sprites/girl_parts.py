"""What the two girls are made of: wool, felt, puffs, plaits, curls, wellies and faces. Their poses are in girls.py.

A girl is built looking at us (-Y), so her own RIGHT hand is on our left (-X); then she is turned round.
Her coat is pure green and her hat, scarf and mittens are pure blue, because the game puts other colours there.
So nothing else may be green or blue, not even a little: creams are warm, greys lean to red, her snow is neutral.
Angles are in degrees. A turn is always (nod, tilt, turn): forwards, to our right, to our right.
"""
from outdoor import *

GREEN, BLUE = (0.0, 0.62, 0.0), (0.0, 0.0, 0.72)
CREAM, BERRY, ROSE = '#ffeac2', '#cf3f6c', '#c98a90'


# ---------- sums ----------

def turned(nod=0, tilt=0, turn=0): return Euler((rad(nod), rad(tilt), rad(turn))).to_matrix()
def put(M, *p): return np.array(M @ Vector([float(q) for q in (p[0] if len(p) == 1 else p)]))
def seat(o, R): return Matrix.Translation(Vector([float(q) for q in o])) @ R.to_4x4()


def bench(o, z, x):
    """A bench at o, its +Z along z and its +X as near x as it can be."""
    z = unit(z); x = np.asarray(x, float); x = x - z * np.dot(x, z)
    if np.linalg.norm(x) < 1e-4: x = np.cross((0.1, 1, 0.2), z)
    x = unit(x); y = np.cross(z, x)
    return Matrix(((x[0], y[0], z[0], o[0]), (x[1], y[1], z[1], o[1]), (x[2], y[2], z[2], o[2]), (0, 0, 0, 1)))


def hull(p):
    """The tight string round some points in the plane."""
    p = sorted(map(tuple, np.round(p, 6))); lo, hi = [], []
    side = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    for q in p:
        while len(lo) > 1 and side(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in p[::-1]:
        while len(hi) > 1 and side(hi[-2], hi[-1], q) <= 0: hi.pop()
        hi.append(q)
    return np.array(lo[:-1] + hi[:-1])


# ---------- stuffs ----------

CHART = {   # knitting charts, top row first
    'hearts': ['#.#.#.#.', '........', '..#.#...', '.#####..', '.#####..', '..###...', '...#....', '........', '#.#.#.#.'],
    'heart': ['.#.#.', '#####', '#####', '.###.', '..#..'],
    'stripes': ['.', '.', '.', '.', '.', '.', '#', '#'],
    'dots': ['#...', '....', '....', '..#.', '....', '....'],
}


def shy(n, c):
    """Seen by us it has its colour, but the light it throws on her chin and curls is grey: that light the game could not paint over."""
    return n.blend(n.add('LightPath').outputs['Is Camera Ray'], (0.34, 0.30, 0.27, 1), c)


@cached
def loden(col):
    """Thick felt for a duffle coat."""
    n = Nodes('loden'); L = n.loc(); a = n.noise(L, 9, 6, 0.75); b = n.noise(L, 42, 4, 0.7); w = n.noise(L, 1.3, 2)
    c = n.blend(0.40, lin(col), n.ramp(a, [(0.3, '#6e6e6e'), (0.5, '#d8d8d8'), (0.72, '#ffffff')]), 'MULTIPLY')
    n.set(color=shy(n, c), rough=0.95, sheen=0.35, sheenr=0.45, spec=0.10, normal=n.bump(b, 0.03, 0.7, n.bump(a, 0.06, 0.6, n.bump(w, 0.10, 0.25)))); return n.m


@cached
def wool(col, chart=None, row0=0, loop=False, wide=None, n1=40, n2=8.0, col2=CREAM, gap=0.42):
    """Knitting, with a pattern knitted in: one stitch, one square of the chart. row0: the row it starts at; loop: it goes on for ever."""
    n = Nodes('wool'); sp = n.add('SeparateXYZ', {0: n.uv()}); X = n.m1('MULTIPLY', sp.outputs[0], n1)
    a = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', X), 0.5)); skew = n.m1('ADD', n.m1('MULTIPLY', sp.outputs[1], n2), n.m1('MULTIPLY', a, -1.3))
    leg = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True)
    row = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5)), 1.7), clampd=True)
    h = n.m1('POWER', n.m1('MULTIPLY', leg, row), 0.55); f = 0.0
    if chart:
        g = np.array([[1.0 if q == '#' else 0.0 for q in r] for r in CHART[chart][::-1]], np.float32)
        if wide: g = np.pad(g, ((0, 0), ((wide - g.shape[1]) // 2, wide - g.shape[1] - (wide - g.shape[1]) // 2)))
        H, Wd = g.shape; im = bpy.data.images.new('chart-' + chart, Wd, H, float_buffer=True, is_data=True)
        px = np.ones((H, Wd, 4), np.float32); px[..., :3] = g[..., None]; im.pixels.foreach_set(px.ravel()); im.update(); im.pack()
        u = n.m1('FRACT', n.m1('DIVIDE', n.m1('ADD', n.m1('FLOOR', X), 0.5), Wd)); v = n.m1('DIVIDE', n.m1('ADD', n.m1('FLOOR', skew), 0.5 - row0), H)
        t = n.add('TexImage', {0: n.add('CombineXYZ', {0: u, 1: n.m1('FRACT', v) if loop else v})}); t.image = im; t.interpolation = 'Closest'; t.extension = 'EXTEND' if loop else 'CLIP'
        f = n.add('SeparateXYZ', {0: t.outputs[0]}).outputs[0]
    c = n.blend(f, lin(col), lin(col2)) if chart else lin(col); g = n.noise(n.loc(), 34, 4, 0.75)
    c = n.blend(0.24, c, n.ramp(g, [(0.2, '#8a7a6c'), (0.65, '#ffffff')]), 'MULTIPLY')
    low = n.blend(f, (0.12, 0.08, 0.14, 1), (0.72, 0.50, 0.33, 1)) if chart else ((0.12, 0.08, 0.14, 1) if col == BLUE else (0.70, 0.47, 0.36, 1))
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, h), gap), c, low, 'MULTIPLY')
    n.set(color=shy(n, c) if col == BLUE else c, rough=0.95, sheen=0.25, sheenr=0.5, spec=0.08, normal=n.bump(g, 0.02, 0.45, n.bump(h, 0.075, 1.0))); return n.m


@cached
def tress(hex, lines=3.0, twist=0.5, rough=0.6, glow=0.0):
    """Combed wool: fine lines that run along the strand."""
    n = Nodes('tress'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]
    s = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', n.m1('ADD', n.m1('MULTIPLY', x, lines), n.m1('MULTIPLY', y, twist)), PI)))
    g = n.noise(n.scaled(n.uv(), (26, 2.2, 1)), 1.0, 3, 0.6)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, s), 0.55), lin(hex), (0.40, 0.20, 0.13, 1), 'MULTIPLY')
    c = n.blend(0.45, c, n.ramp(g, [(0.3, '#8f6a58'), (0.65, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, sheen=0.25, sheenr=0.4, spec=0.3, glow=glow, glowc=lin(mix(hex, '#ffae60', 0.35)), normal=n.bump(g, 0.02, 0.5, n.bump(s, 0.03, 0.8))); return n.m


@cached
def nylon(col, rough=0.42):
    """What puffy coats are sewn of: thin, a little shiny, never quite smooth."""
    n = Nodes('nylon'); L = n.loc(); w = n.noise(L, 2.4, 3, 0.55, 0.8); g = n.noise(L, 6.5, 3, 0.6, 1.4)
    c = n.blend(0.32, lin(col), n.ramp(w, [(0.3, '#8a8a8a'), (0.65, '#ffffff')]), 'MULTIPLY')
    n.set(color=shy(n, c), rough=rough, spec=0.32, sheen=0.12, sheenr=0.4, normal=n.bump(g, 0.04, 0.40, n.bump(w, 0.13, 0.45))); return n.m


@cached
def crumbs():
    """Snow with no blue in it, or the game would knit it into her hat."""
    n = Nodes('crumbs'); L = n.loc(); b = n.noise(L, 9, 5, 0.7); c = n.noise(L, 60, 2, 0.6)
    n.set(color=n.blend(b, (0.98, 0.91, 0.76, 1), (0.92, 0.84, 0.69, 1)), rough=0.7, spec=0.2, sss=0.2, sssr=(0.6, 0.5, 0.45), ssss=0.3, glow=0.10, glowc=lin('#ffdcb0'), normal=n.bump(c, 0.02, 0.5, n.bump(b, 0.08, 0.7))); return n.m


@cached
def china(hex='#fff0da', rough=0.16, coat=0.4):
    """White of the eye, milk teeth: white, but never bluish in the shade."""
    n = Nodes('china'); n.set(color=lin(hex), rough=rough, coat=coat, coatr=0.05, spec=0.35, glow=0.12, glowc=lin('#ffd9ae')); return n.m


@cached
def flesh(hex='#ffffff', painted=False, rough=0.55, sss=0.24):
    """Skin that stays rosy in the shade."""
    n = Nodes('flesh'); L = n.loc(); c = n.add('Attribute', attribute_name='Col').outputs['Color'] if painted else lin(hex); v = n.noise(L, 1.1, 2); f = n.noise(L, 24, 3)
    c = n.blend(0.08, c, n.ramp(v, [(0.3, '#a06a5c'), (0.7, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, sss=sss, sssr=(1.0, 0.34, 0.18), ssss=0.40, spec=0.35, sheen=0.10, sheenr=0.5, sheenc=lin('#ffd8c4'), glow=0.075, glowc=lin('#ff8f74'), normal=n.bump(f, 0.012, 0.25)); return n.m


def rosy(sk, hex, blush=0.8, nose=0.4):
    """Paints a face: round red cheeks, a cold nose, a little on the chin and the ears."""
    base, pink = np.array(lin(hex)), np.array(lin(mix(hex, '#ee4a48', 0.60)))
    def f(V):
        x, y, z = V[:, 0], V[:, 1], V[:, 2]; g = blush * np.exp(-(((np.abs(x) - 0.56) / 0.215) ** 2 + ((z + 0.33) / 0.175) ** 2) ** 1.25) * (y < 0.1)
        g = np.clip(g + nose * np.exp(-(x / 0.20) ** 2 - ((z + 0.24) / 0.15) ** 2) * (y < 0) + 0.22 * blush * np.exp(-(x / 0.3) ** 2 - ((z + 0.85) / 0.25) ** 2), 0, 0.9)[:, None]; return base * (1 - g) + pink * g
    return f


@cached
def jewel(rough=0.25):
    """An iris: its colour comes from the mesh."""
    n = Nodes('jewel'); n.set(color=n.add('Attribute', attribute_name='Col').outputs['Color'], rough=rough, coat=0.35, coatr=0.05, spec=0.25); return n.m


@cached
def cream(hex=CREAM, k=0.26):
    """Undyed wool, washed."""
    n = Nodes('cream'); L = n.loc(); a = n.noise(L, 9, 6, 0.75); b = n.noise(L, 42, 4, 0.7); c = n.blend(k, lin(hex), n.ramp(a, [(0.28, '#b98f6c'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.95, sheen=0.35, sheenr=0.45, sheenc=lin('#fff4dc'), spec=0.1, sss=0.22, sssr=(0.9, 0.6, 0.35), ssss=0.25, glow=0.07, glowc=lin(mix(hex, '#ffc890', 0.4)), normal=n.bump(b, 0.03, 0.8, n.bump(a, 0.06, 0.7))); return n.m


def bobble(c, r, n=200, seed=6, hex=CREAM):
    rnd = random.Random(seed); m = cream(hex); c = v3(*c); ball(c, r * 0.62, m, n=14, m=10)
    for i in range(n): z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; q = sqrt(1 - z * z); d = v3(q * cos(a), q * sin(a), z); tube([c + d * r * 0.3, c + d * r * rnd.uniform(0.88, 1.06)], [r * 0.115, r * 0.09], m, n=6, s=2)


def fleece(c, z, x, R, r=0.115, n=13, rows=2, seed=1, flat=1.0):
    """A cuff of sheepskin."""
    rnd = random.Random(seed); m = cream()
    with at(m=bench(c, z, x)):
        hoop(R * 0.96, r * 0.9, m, m=28)
        for j in range(rows):
            for i in range(n):
                a = (i + 0.5 * j + rnd.uniform(-0.15, 0.15)) / n * TAU; q = r * rnd.uniform(0.9, 1.15)
                ball((cos(a) * R, sin(a) * R * flat, (j - (rows - 1) / 2) * r * 1.35), (q, q, q * 0.95), m, n=12, m=8)


# ---------- coats ----------

class Coat:
    """A coat round the spine P, hem first, R thick, X = which way is sideways there. Legs under it push it out.
    Places on it: angle (0 = front, 90 = our right, 180 = her back) and v (0 = hem, 1 = neck)."""

    def __init__(s, P, R, X, mat, flat=(1.0, 0.8), legs=(), puffs=0, depth=0.12, fold=0.0, ph=0.0, n=88, k=9):
        Q = spline(np.c_[np.asarray(P, float), np.asarray(R, float), np.asarray(X, float)], k); C, r, X = Q[:, :3], Q[:, 3], Q[:, 4:7]; m = len(C)
        T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
        A = X - np.sum(X * T, 1)[:, None] * T; A /= np.linalg.norm(A, axis=1)[:, None]; B = np.cross(T, A)
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s.long = L[-1]; s.v = L / L[-1]; a = np.arange(n) / n * TAU; rho = np.zeros((m, n)); e = np.zeros((m, n, 2))
        for i in range(m):
            p = np.stack([np.sin(a) * r[i] * flat[0], -np.cos(a) * r[i] * flat[1]], 1); q = np.linalg.norm(p, axis=1); e[i] = p / q[:, None]; rho[i] = q; add = []
            for pts, rr in legs:      # a leg is a row of balls; each one that this ring cuts through leaves a circle
                for c in pts:
                    c = c - C[i]; z = np.dot(c, T[i])
                    if abs(z) < rr: t = np.linspace(0, TAU, 14, endpoint=False); add.append(np.stack([np.cos(t), np.sin(t)], 1) * sqrt(rr * rr - z * z) + [np.dot(c, A[i]), np.dot(c, B[i])])
            if add:      # pulled tight round everything that is inside
                H = hull(np.concatenate([p] + add)); G = np.roll(H, -1, 0) - H
                for j in range(n):
                    d = e[i, j]; den = d[0] * G[:, 1] - d[1] * G[:, 0]; den = np.where(abs(den) < 1e-9, 1e-9, den); t = (H[:, 0] * G[:, 1] - H[:, 1] * G[:, 0]) / den; w = (H[:, 0] * d[1] - H[:, 1] * d[0]) / den
                    ok = (t > 0) & (w > -1e-6) & (w < 1 + 1e-6)
                    if ok.any(): rho[i, j] = max(rho[i, j], t[ok].max())
        for _ in range(3): rho[1:-1] = (rho[:-2] + 2 * rho[1:-1] + rho[2:]) / 4; rho = (np.roll(rho, 1, 1) + 2 * rho + np.roll(rho, -1, 1)) / 4
        if fold: rho *= 1 + fold * np.clip(1 - s.v / 0.55, 0, 1)[:, None] ** 1.2 * (np.cos(7 * a + ph) + 0.6 * np.cos(11 * a + 2 + ph))[None]
        if puffs:
            q = s.v * puffs; b = np.abs(np.sin(q * PI)); rho *= 1 + depth * (b ** 0.5 - 0.72)[:, None]
            rho += (0.016 * (1 - b) ** 1.5)[:, None] * np.stack([np.cos(31 * a + 9 * round(z)) + 0.7 * np.cos(47 * a + 4 * round(z)) for z in q])
        P2 = e * rho[..., None]; s.G = C[:, None] + P2[..., :1] * A[:, None] + P2[..., 1:] * B[:, None]; s.A, s.B, s.C, s.T = A, B, C, T
        N = np.cross(np.roll(s.G, -1, 1) - np.roll(s.G, 1, 1), np.gradient(s.G, axis=0)); s.N = N / np.maximum(np.linalg.norm(N, axis=2), 1e-9)[..., None]
        if np.mean(np.sum(s.N * (s.G - C[:, None]), 2)) < 0: s.N = -s.N
        shut = lambda i, k, up: C[i] + (s.G[i] - C[i]) * k + T[i] * up
        rings = [shut(0, 0.05, 0.30), shut(0, 0.80, 0.22), shut(0, 0.93, 0.03), shut(0, 0.975, -0.035)] + list(s.G) + [shut(-1, 0.8, 0.05), shut(-1, 0.3, 0.09)]
        s.o = loft(rings, mat, vs=np.r_[-0.3, -0.2, -0.06, -0.03, L, L[-1] + 0.1, L[-1] + 0.2])

    def pt(s, a, v, up=0.0):
        m, n, _ = s.G.shape; x = float(np.interp(v, s.v, np.arange(m))); i = min(int(x), m - 2); f = x - i; y = (a / 360 % 1) * n; j = int(y); g = y - j; j0, j1 = j % n, (j + 1) % n
        at4 = lambda Z: lerp(lerp(Z[i, j0], Z[i, j1], g), lerp(Z[i + 1, j0], Z[i + 1, j1], g), f); return at4(s.G) + unit(at4(s.N)) * up

    def out(s, a, v): return unit(s.pt(a, v, 1.0) - s.pt(a, v, 0.0))
    def line(me, pts, r, mat, up=0.02, n=8, **k): return tube([me.pt(p[0], p[1], up if len(p) < 3 else p[2]) for p in pts], r, mat, n=n, **k)

    def patch(s, a0, a1, v0, v1, mat, up=0.03, thick=0.05, nu=14, nv=10, edge=None):
        def f(u, v):
            a, w = lerp(a0, a1, u), lerp(v0, v1, v)
            if edge: a, w = edge(u, v, a, w)
            return s.pt(a, w, up)
        return sheet(f, nu, nv, mat, thick=thick)

    def button(s, a, v, r, mat, up=0.04):
        with at(m=basis(s.pt(a, v, up), s.out(a, v))): lathe([(0, 0), (r, 0), (r * 1.06, r * 0.3), (r * 0.8, r * 0.46), (0, r * 0.34)], mat, n=18)

    def stitches(s, v0, v1, n, r=0.024, a0=0, a1=360, up=0.012, lean=0.0):
        for i in range(n): a = lerp(a0, a1, (i + 0.5) / n); s.line([(a, v0), (a + lean * 0.5, (v0 + v1) / 2), (a + lean, v1)], r, yarn(CREAM, twist=9), up=up, n=6, s=2)


def duffle(T, back=True):
    """Toggles, pockets, stitches; behind, a half belt."""
    g = loden(GREEN); cord = yarn(CREAM, twist=9); horn = gloss('#ffe2ae', rough=0.3, coat=0.3)
    T.line([(7, 0.0), (7, 0.3), (6, 0.6), (5, 0.95)], 0.035, g, up=0.005)
    for v in (0.22, 0.42, 0.62):
        for s in (-1, 1): T.line([(-2 + 3 * s, v + 0.006), (-2 + 12 * s, v + 0.022), (-2 + 20 * s, v), (-2 + 12 * s, v - 0.022), (-2 + 3 * s, v - 0.006)], 0.036, cord, up=0.035)
        T.line([(-12, v + 0.004), (-2, v), (8, v - 0.004)], [0.055, 0.088, 0.055], horn, up=0.10, n=12)
    for s in (-1, 1):
        a = (34, 70) if s > 0 else (-70, -34)
        T.patch(*a, 0.10, 0.27, g, up=0.03, thick=0.06); T.patch(a[0] - 2, a[1] + 2, 0.235, 0.33, g, up=0.075, thick=0.06)
        T.stitches(0.236, 0.262, 7, a0=a[0], a1=a[1], up=0.115, r=0.022)
    T.stitches(0.014, 0.072, 44)
    T.patch(12, 352, 0.735, 0.965, g, up=0.030, thick=0.05, nu=60, nv=6); T.stitches(0.748, 0.785, 40, a0=14, a1=350, up=0.066, r=0.021)
    if back:
        T.patch(148, 212, 0.375, 0.455, g, up=0.045, thick=0.07)
        for a in (155, 205): T.button(a, 0.415, 0.10, horn, up=0.085)
        T.line([(180, 0.005), (180, 0.2), (180, 0.36)], 0.03, g, up=0.0)


def puffer(T):
    """A zip, two pockets, a heart that covers a hole; and, because of the ears, a tail."""
    g = nylon(GREEN); iv = gloss('#ffeccd', rough=0.35, coat=0.2)
    T.patch(-5, 5, 0.02, 0.96, g, up=0.035, thick=0.05, nu=5, nv=60)
    T.line([(0, v) for v in np.linspace(0.03, 0.95, 40)], 0.030, iv, up=0.075, n=8, s=1)
    p = T.pt(0, 0.80, 0.10); tube([p, p + v3(0.01, -0.05, -0.10), p + v3(0.0, -0.05, -0.24)], [0.028, 0.045, 0.06], iv, n=10, flat=(1, 0.5), side=(1, 0, 0))
    for s in (-1, 1): T.line([(s * lerp(46, 57, q), lerp(0.41, 0.19, q)) for q in np.linspace(0, 1, 26)], 0.034, cream(), up=0.022, s=1)
    q = [(0.0, -0.95), (0.62, -0.28), (0.98, 0.28), (0.78, 0.74), (0.34, 0.80), (0.0, 0.42), (-0.34, 0.80), (-0.78, 0.74), (-0.98, 0.28), (-0.62, -0.28)]
    H = [T.pt(-30 + x * 11.5, 0.60 + z * 0.085, 0.045) for x, z in spline(q, 4, True)]; c = T.pt(-30, 0.60, 0.075)
    mk([c] + H, [(0, 1 + i, 1 + (i + 1) % len(H)) for i in range(len(H))], cream()); ring(H, 0.030, cream(), n=6, s=1)
    for i in range(0, len(H), 3): d = unit(H[i] - c); tube([H[i] - d * 0.05 + T.out(-30, 0.6) * 0.03, H[i] + d * 0.075], 0.016, yarn(BERRY, twist=9), n=6, s=2)
    bobble(T.pt(180, 0.20, 0.14), 0.31, n=150)


def sleeve(a, b, hint, l, r, mat, puffs=0, depth=0.16):
    """Shoulder a to wrist b. Gives back the elbow and the wrist."""
    a = np.asarray(a, float); e, b = bend(a, b, l[0], l[1], hint)
    Q = spline(np.c_[np.array([a, lerp(a, e, 0.55), lerp(a, e, 0.90) + (lerp(e, b, 0.10) - e) * 0.5, lerp(e, b, 0.5), b]), [r[0], r[0] * 0.98, r[1], lerp(r[1], r[2], 0.5), r[2]]], 12)
    if puffs: L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1))]; q = np.abs(np.sin((L / L[-1] * puffs) * PI)); Q[:, 3] *= 1 + depth * (q ** 0.5 - 0.70)
    tube(Q[:, :3], Q[:, 3], mat, n=36, raw=True, caps=(1, 0.3)); return e, b


def mitten(o, d, thumb, right, s, chart='heart', curl=0.2, cuff=CREAM):
    """Wrist at o, fingers along d, the thumb on the side `thumb`."""
    c = curl * (-1 if right else 1); m = wool(BLUE, chart, row0=3, wide=7, n1=14, n2=9.5) if chart else wool(BLUE, n1=14, n2=9.5)
    with at(m=bench(o, d, thumb)):
        with at(k=s):
            tube([(0, 0, 0.0), (0, 0.02 * c, 0.20), (0.0, 0.16 * c, 0.46), (0.01, 0.50 * c, 0.66 - 0.12 * curl)], [0.22, 0.31, 0.325, 0.235], m, n=28, s=6, flat=(1, 0.66), side=(1, 0, 0))
            tube([(0.16, 0, 0.10), (0.35, 0.06 * c, 0.27), (0.43, 0.22 * c, 0.47)], [0.13, 0.135, 0.115], wool(BLUE, n1=8, n2=9.5), n=16, s=5)
            lathe([(0.20, -0.17), (0.275, -0.16), (0.30, -0.08), (0.295, 0.04), (0.25, 0.10), (0.20, 0.10)], wool(cuff, n1=18, n2=9), n=72, s=3, wave=lambda a, z: 0.035 * np.cos(18 * a))
        return at.stack[-1].copy()


def paw(o, d, back, s, mat, th=1, curl=0.4, spread=1.0, thumb=0.6, curls=None):
    """A small fat hand: wrist at o, fingers along d, its back towards `back`, the thumb on side th."""
    L = []
    with at(m=basis(o, d, back)):
        with at(k=s):
            L.append(ball((0, 0, 0.36), (0.42, 0.27, 0.46), mat, n=22, m=16))
            for i in range(4):
                f = i - 1.5; a = 0.0; c = curls[i] if curls else curl; P = [v3(f * 0.205, 0, 0.60 - 0.03 * f * f)]
                for k, w in ((0.24, 0.8), (0.20, 1.0), (0.13, 1.1)): a += c * w; P.append(P[-1] + v3(f * 0.12 * spread, -sin(a), cos(a)) * k)
                L.append(tube(P, [0.140, 0.145, 0.138, 0.122], mat, n=12, s=4))
            L.append(tube([(0.20 * th, -0.02, 0.14), (0.46 * th, -0.12 * thumb, 0.36), (0.54 * th, -0.30 * thumb, 0.62)], [0.17, 0.15, 0.13], mat, n=12, s=4))
    return fuse(L, mat, voxel=0.045 * s, smooth=3)


def snowball(c, r=0.42, seed=1):
    rnd = random.Random(seed); P = [(unit(v3(rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))), rnd.uniform(0.02, 0.10)) for _ in range(10)]
    def w(V):
        k = np.ones(len(V))
        for d, q in P: k += q * np.clip((V @ d - 0.6) / 0.4, 0, 1) ** 2
        return V * k[:, None]
    ball(c, r, crumbs(), n=36, m=24, warp=w)


# ---------- legs ----------

def sole_h(s): return 0.23 * s * 1.05


def plant(f, s):
    """A foot on the ground: (x, y, lift, pitch, turn). pitch > 0 stands on the heel, < 0 on the toes. Gives the ankle, where the toes point and which way is up."""
    x, y, lift, pitch, yaw = (*f, *(0,) * (5 - len(f))); f0, u0 = v3(sin(rad(yaw)), -cos(rad(yaw)), 0), v3(0, 0, 1); a = rad(pitch); f1, u1 = f0 * cos(a) + u0 * sin(a), u0 * cos(a) - f0 * sin(a)
    q = 0.40 * s if pitch > 0 else -0.78 * s; return v3(x, y, lift) - f0 * q + f1 * q + u1 * sole_h(s), f1, u1


def boot(o, toe, up, knee, s, h, r, mat, sole, back):
    """Foot and shaft pressed into one, on a sole; `back` is the strip down the heel. Gives back the top of the shaft and its direction."""
    def w(V):
        V = V.copy(); f = np.clip((V[:, 1] + 1) / 2, 0, 1); V[:, 0] *= 0.90 + 0.18 * np.sin(np.clip(f * 1.1, 0, 1) * PI) ** 0.8; top = V[:, 2] > 0; V[top, 2] *= 1.30 - 0.55 * f[top]; V[:, 2] = np.maximum(V[:, 2], -0.50); return V
    with at(m=basis(o, up, toe)):
        foot = ball((0, 0.42 * s, 0.02), (0.47 * s, 0.74 * s, 0.44 * s), mat, n=32, m=22, warp=w)
        t = np.linspace(0, TAU, 40, endpoint=False); rh, rt, L = max(0.54 * s, r + 0.025), 0.53 * s, 0.66 * s; y0 = -0.02
        O = np.stack([np.cos(t) * np.where(np.sin(t) > 0, rt, rh), np.where(np.sin(t) > 0, L + np.sin(t) * rt, y0 + np.sin(t) * rh)], 1); m = O.mean(0); z = -sole_h(s)
        loft([[(*(m + (q - m) * k), z + e) for q in O] for k, e in ((0.90, 0.0), (0.98, 0.012), (1.0, 0.04), (1.0, 0.115), (0.975, 0.14), (0.80, 0.15))], sole)
    u = unit(np.asarray(knee, float) - o); f = unit(np.asarray(toe, float) - u * np.dot(toe, u)); shaft = tube([o + u * (r * 0.93 - 0.10), o + u * h * 0.62, o + u * h], [r * 0.93, r * 0.97, r * 1.05], mat, n=26, caps=(1, 0.2))
    fuse([foot, shaft], mat, voxel=0.045, smooth=7); tube([o + u * h * 0.96 - f * r * 1.03, o + u * h * 0.45 - f * r * 0.955, o + u * 0.10 - f * r * 0.92], [0.06, 0.06, 0.07], back, n=10, s=4, flat=(1, 0.42), side=np.cross(u, f)); return o + u * h, u


def limb(a, foot, hint, l, G, short=0.0):
    """A leg from hip a to a planted foot, with its boot. Gives hip, knee, ankle, so that the coat can make room."""
    o, toe, up = foot; a = np.asarray(a, float); e, b = bend(a, o, l[0], l[1], hint)
    if G['name'] == 'ada':
        top, u = boot(b, toe, up, e, G['foot'], 0.60, 0.30, clay('#ab6038', rough=0.42, sss=0.0, lumps=0.8, coat=0.12), clay('#7a4632', rough=0.7, sss=0.0), clay('#7a4632', rough=0.6, sss=0.0)); f = -unit(np.asarray(toe, float) - u * np.dot(toe, u)); fleece(top, u, (1, 0, 0), 0.33, seed=3)
        for i in range(3):      # laces
            q = b + u * (0.20 + 0.13 * i) - f * 0.305; x = np.cross(u, f); tube([q - x * 0.12, q - f * 0.02, q + x * 0.12], 0.024, yarn(CREAM, twist=9), n=6, s=2)
        leg_m, r = wool('#ff8db2', n1=16, n2=8, gap=0.45), (0.30, 0.27, 0.24)
    else:
        top, u = boot(b, toe, up, e, G['foot'], 0.62, 0.31, gloss('#e63d33', rough=0.16, coat=0.7), china('#ffe2ba', rough=0.45, coat=0.1), china('#ffe2ba', rough=0.35, coat=0.2))
        with at(m=bench(top, u, (1, 0, 0))): hoop(0.318, 0.066, china('#ffe2ba', rough=0.35, coat=0.2), m=32)
        leg_m, r = cloth(ROSE, uv=False, wrinkle=1.3), (0.31, 0.28, 0.25)
    tube([a, lerp(a, e, 0.6), lerp(a, e, 0.95) + (lerp(e, b, 0.05) - e) * 0.5, lerp(e, top, 0.6), top], [r[0], r[0], r[1], r[2], r[2]], leg_m, n=24, s=6); return [a, e, b]


# ---------- hair and hats, inside a head (its radius is one) ----------

def strand(sk, dirs, ups, r, mat, n=7, s=4): return tube([sk.pt(d, u)[0] for d, u in zip(dirs, ups)], r, mat, n=n, s=s)


def pol(p, a): return polar(p, rad(a))


ROOT = (112, 112)      # where Ada's plaits begin


def ada_hair(sk, col, hat=True):
    m = tress(col); rnd = random.Random(5); part = 9          # parted a little to one side
    scalp(sk, m, (56 if hat else 50, 68, 100, 128), v3(0, 0.2, 1), up=0.03)
    for i, a in enumerate(np.linspace(-70, 74, 16)):          # a fringe
        k = (a - part); q = abs(k) / 62; e = 70.5 + 13 * q ** 2 + rnd.uniform(-0.8, 0.8); end = pol(e, part + k * 1.17 + 4 * np.sign(k))
        if hat: strand(sk, [pol(52, part + k * 0.6), pol(60, part + k * 0.86), pol(66, part + k * 1.04), end], [0.0, 0.03, 0.075, 0.045], [0.05, 0.08, 0.085, 0.030], m)
        else: strand(sk, [pol(26, part + k * 0.62), pol(40, part + k * 0.80), pol(58, part + k * 1.02), end], [-0.04, 0.07, 0.115, 0.055], [0.05, 0.085, 0.085, 0.022], m)
    for s in (-1, 1):
        R = pol(*ROOT) * v3(s, 1, 1)
        if hat:
            for i in range(5): strand(sk, [pol(66 + 5 * i, s * (60 + i)), pol(76 + 4 * i, s * (74 + i)), pol(90 + 4 * i, s * (90 + 2 * i)), R], [0.0, 0.05, 0.09, 0.07], [0.06, 0.08, 0.085, 0.07], m)
            for i in range(9): p = lerp(78, 126, i / 8); strand(sk, [pol(p, 180 - 1.5 * s), pol(lerp(p, 112, 0.30) + 2, s * 160), pol(lerp(p, 112, 0.68), s * 136), R], [0.03, 0.08, 0.10, 0.07], [0.06, 0.085, 0.088, 0.07], m)
        else:       # combed down from the parting, which runs right over the head
            for i in range(17):
                q = i / 16; strand(sk, [pol(lerp(30, -104, q), part * (1 - q)), pol(lerp(40, 82, q ** 1.4), s * lerp(48, 162, q)), pol(lerp(74, 104, q), s * lerp(80, 138, q)), R], [-0.015, 0.085, 0.11, 0.07], [0.055, 0.088, 0.09, 0.07], m, n=8, s=5)
    if not hat:     # what the comb forgot
        for x, a, l in ((0.10, 0.9, 0.30), (-0.02, -0.5, 0.36), (0.20, 1.5, 0.22)):
            c = sk.pt(unit(v3(x, 0.10, 1)), 0.0)[0]; tube([c, c + v3(0.05 * a, 0.0, 0.17), c + v3(0.16 * a, -0.02, l * 0.85), c + v3(0.30 * a, -0.04, l * 0.80)], [0.045, 0.038, 0.026, 0.008], m, n=7, s=4)


def plait(P, col, w=0.172, pitch=0.92, ribbon=BERRY, face=(0, -1, 0)):
    """Three strands over and under along P, a bow, and what is left over."""
    C = spline(P, 10); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; m = int(L[-1] / 0.045); q = np.linspace(0, L[-1], m); C = np.stack([np.interp(q, L, C[:, i]) for i in range(3)], 1)
    T, A, B = frames(C, side=(1, 0.05, 0)); m3 = tress(col, lines=4, twist=1.2); k = np.interp(q / L[-1], [0, 0.12, 0.75, 1], [0.75, 1.05, 0.95, 0.62])
    for j in range(3):
        t = q / pitch * TAU + j * TAU / 3; tube(C + A * (w * k * np.sin(t))[:, None] + B * (w * 0.62 * k * np.sin(2 * t))[:, None], w * 0.86 * k, m3, n=10, raw=True)
    e, d = C[-1], T[-1]; rnd = random.Random(4)
    for i in range(7): a = i / 7 * TAU; o = A[-1] * cos(a) + B[-1] * sin(a); tube([e - d * 0.05, e + d * 0.16 + o * 0.10, e + d * rnd.uniform(0.34, 0.44) + o * 0.05], [0.07, 0.075, 0.015], m3, n=7, s=3)
    bow(e + d * 0.03, 0.50, ribbon, d, face); return e


def bow(c, k, col, down=(0, 0, -1), face=(0, -1, 0)):
    """Two fat loops, two ends, one knot."""
    m = cloth(col, rough=0.55, uv=False, wrinkle=0.5, sheen=0.4); down = unit(down); x = np.cross(down, face); x = x if np.linalg.norm(x) > 0.1 else v3(1, 0, 0)
    def w(V):       # a cushion, narrow at the knot, hollow in the middle
        V = V.copy(); f = np.clip((V[:, 0] + 1) / 2, 0, 1); dent = np.exp(-((V[:, 0] - 0.10) / 0.42) ** 2 - (V[:, 2] / 0.40) ** 2); V[:, 1] *= (1 - 0.72 * dent) * (0.75 + 0.35 * f); V[:, 2] *= 0.34 + 0.80 * f ** 0.75; return V
    with at(m=bench(c, -down, x)):
        with at(k=k):
            for s in (-1, 1):
                with at((0.50 * s, 0, 0.12), (0, -0.30 * s, 0)):
                    with at((0, 0, 0), (0, 0, 0 if s > 0 else PI)): ball((0, 0, 0), (0.56, 0.24, 0.46), m, n=32, m=22, warp=w)
                tube([(0.05 * s, 0.03, 0), (0.24 * s, 0.0, -0.44), (0.42 * s, 0.04, -0.86)], [0.10, 0.19, 0.24], m, n=12, s=4, flat=(1, 0.40), side=(1, 0, 0), caps=(1, 0.3))
            ball((0, 0, 0.0), (0.19, 0.30, 0.22), m, n=18, m=12)


def snail(r, way=1, turns=1.45, start=0.0):
    """A curl, lying on the bench: it comes out from underneath and winds itself up."""
    t = np.linspace(0, 1, 18); a = start + way * t * turns * TAU; q = r * (1 - 0.80 * t ** 0.9); return np.stack([np.cos(a) * q, np.sin(a) * q, r * (-0.60 * np.clip(1 - t * 3.5, 0, 1) ** 2 + 0.34 * t)], 1)


def zosia_hair(sk, col, hat=True):
    """Curls upon curls; most of them want to get out sideways. Under a hat they gather in a cloud at each side."""
    m = tress(col, lines=2, twist=0.6, rough=0.7, glow=0.09); rnd = random.Random(8); hl = (50 if hat else 46, 66, 104, 128); scalp(sk, m, hl, v3(0, 0.1, 1), up=0.05); t0, u0 = BEAR; inv = turned(-math.degrees(t0), 0, 0)
    def curl(d, up, r, wild, c=None, fat=1.0):
        c = sk.pt(d, up)[0] if c is None else c
        if hat:     # nothing pokes through the brim
            q = inv @ Vector([float(w) for w in c - v3(0, 0.05, u0)])
            if q[2] + 0.10 + r * 0.6 > (0.26 if math.hypot(q[0], q[1]) > 1.42 else 0): return
        with at(m=bench(c, unit(d) + v3(*(rnd.uniform(-wild, wild) for _ in range(3))), (1, 0, 0.1))): tube(snail(r, rnd.choice((-1, 1)), rnd.uniform(1.30, 1.55), rnd.uniform(0, 6)), [r * 0.27 * fat, r * 0.31 * fat, r * 0.30 * fat, r * 0.24 * fat], m, n=9, s=1)
    for layer, N in enumerate((190, 210)):
        for i in range(N):
            z = 1 - 2 * (i + 0.5) / N; a = math.degrees((i * 2.399963 + PI) % TAU - PI); p = math.degrees(math.acos(z)); side = math.exp(-((abs(a) - 98) / 44) ** 2); k = side * math.exp(-((p - (100 if hat else 90)) / 27) ** 2)
            if p > hairline(rad(a), hl) + 12 * side: continue
            if layer == 0: curl(pol(p, a), 0.11, rnd.uniform(0.19, 0.24), 0.30)
            elif not hat and (k > 0.12 or p < 62): curl(pol(p, a), 0.21 + 0.17 * k + rnd.uniform(-0.03, 0.05), rnd.uniform(0.20, 0.27), 0.55)
    if hat:
        with at((0, 0.05, u0), (t0, 0, 0)):
            with at((0, 0, -0.03)): hoop(1.05, 0.095, m, m=64)
        for s in (-1, 1):       # lumps, wider towards the jaw, and curls wherever a lump shows
            L = [(sk.pt(pol(p, s * a), up)[0], r) for a, p, up, r in ((86, 95, 0.02, 0.22), (97, 107, 0.13, 0.32), (106, 121, 0.17, 0.30), (127, 113, 0.07, 0.29), (152, 119, 0.03, 0.25))]
            for j, (o, R) in enumerate(L):
                ball(o, R, m, n=20, m=14)
                for i in range(18):
                    z = 1 - 2 * (i + 0.5) / 18; a = i * 2.399963 + s * j; d = v3(sqrt(1 - z * z) * cos(a), sqrt(1 - z * z) * sin(a), z); q = o + d * R
                    if np.dot(unit(o), d) > -0.10 and all(np.linalg.norm(q - e) > w * 0.90 for k, (e, w) in enumerate(L) if k != j): curl(d, 0, R * rnd.uniform(0.62, 0.92), 0.22, q - d * 0.02, 1.12)
            for a, p, up, r in ((74, 88, 0.09, 0.17), (68, 97, 0.05, 0.15)):
                with at(m=bench(sk.pt(pol(p, s * a), up)[0], pol(p, s * a) + v3(0.1 * s, -0.25, 0), (1, 0, 0.1))): tube(snail(r, s, 1.45, a), [r * 0.27, r * 0.31, r * 0.30, r * 0.24], m, n=9, s=1)
    for j, (a, p, r) in enumerate(((-60, 79, 0.16), (-43, 71, 0.165), (-24, 66.5, 0.17), (-5, 64.5, 0.155), (13, 65.5, 0.17), (32, 68.5, 0.165), (51, 75, 0.165)) if hat else ((-50, 62, 0.21), (-30, 58, 0.23), (-8, 55, 0.22), (13, 57, 0.24), (34, 59, 0.22), (53, 64, 0.20))):
        with at(sk.pt(pol(p, a), 0.075 if hat else 0.13)[0], (PI / 2 - 0.35, 0, rad(a))): tube(snail(r, (-1) ** j, 1.45, PI / 2 + 0.4 * (-1) ** j), [r * 0.27, r * 0.31, r * 0.30, r * 0.24], m, n=9, s=1)


BEAR, BOBBLE = (-0.30, 0.17), (-0.30, 0.16)      # how far back a hat sits, and how high


def ribs(prof, mat, k, deep=0.016): return lathe(prof, mat, n=k * 4, s=3, wave=lambda a, z: deep * np.cos(k * a))


def bobble_hat(sk, bob=0.37):
    tilt, up = BOBBLE
    with at((0, 0.05, up), (tilt, 0, 0)):
        q = np.linspace(rad(2), PI / 2, 18); lathe([(cos(u) ** 0.80 * 1.135, sin(u) * 1.27 + 0.05 * max(0, u - 1.1)) for u in q[:-1]] + [(0.02, 1.30)], wool(BLUE, 'hearts', row0=4, n1=56, n2=10.0), n=72)
        ribs([(1.09, -0.06), (1.18, -0.05), (1.235, 0.06), (1.22, 0.20), (1.16, 0.26), (1.09, 0.25)], wool(BLUE, n1=44, n2=9), 44); bobble((0.0, 0.0, 1.30 + bob * 0.74), bob, n=230)


def bear_hat(sk):
    tilt, up = BEAR
    with at((0, 0.05, up), (tilt, 0, 0)):
        q = np.linspace(rad(2), PI / 2, 18); lathe([(cos(u) ** 0.72 * 1.14, sin(u) * 1.17) for u in q[:-1]] + [(0.02, 1.17)], wool(BLUE, 'dots', row0=1, loop=True, n1=52, n2=9.5), n=72); ball((0, 0, 1.165), (0.13, 0.13, 0.045), wool(BLUE, n1=9, n2=9), n=20, m=10)
        ribs([(1.10, -0.08), (1.19, -0.07), (1.245, 0.05), (1.225, 0.19), (1.16, 0.25), (1.09, 0.24)], wool(CREAM, n1=40, n2=9), 40, 0.02)
        for s in (-1, 1):
            d = unit(v3(0.70 * s, -0.02, 0.76)); c = v3(d[0] * 1.14, d[1], d[2] * 1.17) * 1.02
            with at(m=bench(c + d * 0.15, d, (1, 0, 0))):
                def w(V): V = V.copy(); V[:, 1] += 0.45 * np.clip(1 - V[:, 0] ** 2 - V[:, 2] ** 2, 0, 1) * (V[:, 1] < 0); return V
                ball((0, 0, 0), (0.36, 0.18, 0.36), cream(), n=30, m=20, warp=w); ball((0, -0.05, -0.01), (0.225, 0.11, 0.225), cream('#ffab9c', k=0.2), n=22, m=14)


def burst(p, a, k=1.0, seed=3):
    """A snowball that has just gone off on the hat, at (p, a)."""
    rnd = random.Random(seed); d = pol(p, a); c = d * 1.30; M = bench(c, d, (1, 0, 0.1)); L = []
    with at(m=M):
        with at(k=k):
            L += [ball((0, 0, 0.0), (0.50, 0.46, 0.20), crumbs(), n=24, m=14)]
            for i in range(9): t = (i + rnd.uniform(-0.2, 0.2)) / 9 * TAU; q = rnd.uniform(0.42, 0.62); L.append(tube([(0, 0, 0.02), (cos(t) * q * 0.6, sin(t) * q * 0.6, 0.06), (cos(t) * q, sin(t) * q, rnd.uniform(0.02, 0.22))], [0.20, 0.17, 0.10], crumbs(), n=10, s=3))
            for i in range(8): t = (i + rnd.uniform(-0.3, 0.3)) / 8 * TAU; q = rnd.uniform(0.62, 0.95); r = rnd.uniform(0.06, 0.125); ball((cos(t) * q, sin(t) * q, rnd.uniform(0.25, 0.62)), r, crumbs(), n=12, m=8)
    fuse(L, crumbs(), voxel=0.05, smooth=3)


# ---------- faces ----------

LIDS = {'open': 34, 'wide': 14, 'sleepy': 58}
MOUTHS = {'open': (0.27, 0.27, 0.16, 0.12), 'laugh': (0.35, 0.40, 0.16, 0.15), 'glad': (0.27, 0.17, 0.16, 0.15), 'wow': (0.16, 0.21, 0.85, 0.0), 'o': (0.10, 0.13, 1.0, 0.0), 'ah': (0.21, 0.21, 0.55, 0.03)}      # half width, depth, how much of it is above, how far the corners go up


def eye(sk, s, kind, look, hexs, R, gap, ez, iris, ink, low):
    x = gap * s; y = float(sk.y(x, ez)); t = math.atan2(x, 1.6); lidm = flesh(mix(hexs, '#e0645a', 0.09), sss=0.04)
    if kind in LIDS:
        al = LIDS[kind]
        with at((x, y + R * 0.50, ez), (rad(-4), 0, t), (0.95, 1.0, 1.13)):
            ball((0, 0, 0), R, china(), n=32, m=22); d = unit(v3(look[0] * 0.55 - sin(t) * 0.85, -1, look[1] * 0.5)); up = (0, 0, 1)
            a, b = np.array(lin(iris[0])), np.array(lin(iris[1]))
            with at(m=basis(d * R * 0.60, d, up)): ball((0, 0, 0.02), (R * 0.76, R * 0.76, R * 0.46), jewel(), n=30, m=16, paint=lambda V: a + (b - a) * np.clip(0.36 - V[:, 1] * 0.8, 0, 1)[:, None])
            with at(m=basis(d * R * 0.77, d, up)): ball((0, 0, 0.02), (R * 0.47, R * 0.47, R * 0.34), gloss('#170a08', rough=0.25, coat=0.25), n=24, m=14)
            nap = kind == 'sleepy'
            for dx, dz, q in ((-0.28, 0.34, 0.23), (0.26, -0.32, 0.10)) if not nap else ((-0.27, 0.13, 0.22), (0.26, -0.34, 0.10)):
                h = unit(d + v3(dx, 0, dz))
                with at(m=basis(h * R * 1.075, h, up)): ball((0, 0, 0), (R * q, R * q, R * 0.07), lampglow('#ffffff', 2.4), n=14, m=8)
            q = np.linspace(0, PI / 2, 12); th = rad(al - 90)
            with at((0, 0, 0), (th, (0.24 if nap else 0.06) * s, 0)):
                k9 = 1.24 if nap else 1.09; lathe([(cos(u) * R * k9, sin(u) * R * k9) for u in q], lidm, n=36); w = np.linspace(rad(206), rad(334), 15); k = np.linspace(0, 1, 15); k = k if s > 0 else 1 - k
                tube(np.stack([np.cos(w) * R * (k9 + 0.01), np.sin(w) * R * (k9 + 0.01), 0 * w], 1), R * (0.045 + 0.075 * k ** 0.8) if not nap else R * 0.075, ink, n=8, s=1); u = rad(-28) if s > 0 else PI + rad(28); p = v3(cos(u), sin(u), 0) * R * (k9 + 0.01)      # one lash
                if not nap: tube([p, p + v3(cos(u) * 0.12, 0, 0.05) * R, p + v3(cos(u) * 0.26, 0.02, 0.17) * R], [R * 0.115, R * 0.075, R * 0.02], ink, n=7, s=3)
            if low:
                with at((0, 0, 0), (rad(90 - low), 0, 0)): lathe([(cos(u) * R * 1.07, -sin(u) * R * 1.07) for u in q[::-1]], lidm, n=36)
        return
    on = lambda u, w, k=0.035: sk.on(x + u * R, ez + w * R, k)
    if kind == 'happy': tube([on(u, 0.55 - 1.02 * abs(u) ** 2.1) for u in np.linspace(-1.04, 1.04, 15)], [R * 0.10, R * 0.20, R * 0.22, R * 0.20, R * 0.10], ink, n=9, s=1)
    elif kind == 'closed':
        tube([on(u, -0.42 + 0.62 * abs(u) ** 2) for u in np.linspace(-1.02, 1.02, 15)], [R * 0.08, R * 0.17, R * 0.19, R * 0.17, R * 0.08], ink, n=9, s=1)
        u = 0.98; p = on(u * s, -0.42 + 0.62 * u * u); tube([p, on((u + 0.12) * s, 0.20, 0.045), on((u + 0.27) * s, 0.24, 0.045)], [R * 0.09, R * 0.07, R * 0.02], ink, n=6, s=3)
    elif kind == 'tight': tube([on(s * 0.98, 0.66), on(s * 0.20, 0.24), on(-s * 0.62, -0.02), on(s * 0.20, -0.32), on(s * 0.98, -0.66)], [R * 0.09, R * 0.18, R * 0.21, R * 0.18, R * 0.09], ink, n=9, s=4)


def lips(sk, kind, hexs, mz, gappy):
    ink = clay(mix(hexs, '#7c2a22', 0.80), rough=0.55, sss=0.0, lumps=0.3); rose = flesh(mix(hexs, '#cc4e4c', 0.42), rough=0.45)
    if kind in ('smile', 'small', 'smirk'):
        w, b = {'smile': (0.265, 0.135), 'small': (0.15, 0.075), 'smirk': (0.2, 0.09)}[kind]; tube([sk.on(q * w, mz + b * (q * q - 0.35) + (0.04 * q if kind == 'smirk' else 0), 0.014) for q in np.linspace(-1, 1, 13)], [0.014, 0.024, 0.029, 0.024, 0.014], ink, n=8, s=1)
        for s in (-1, 1): tube([sk.on(s * (w - 0.005), mz + b * 0.65 - 0.028, 0.006), sk.on(s * (w + 0.026), mz + b * 0.65 - 0.004, 0.008), sk.on(s * (w + 0.024), mz + b * 0.65 + 0.022, 0.004)], [0.006, 0.015, 0.006], rose, n=6, s=3)
        return
    if kind == 'brr':        # teeth that chatter
        w, h = 0.225, 0.082; box_ = lambda t, k=1.0: (abs(cos(t)) ** 0.55 * math.copysign(1, cos(t)) * w * k, abs(sin(t)) ** 0.55 * math.copysign(1, sin(t)) * h * k); at_ = lambda x, z, u: sk.on(x, mz - 0.01 + z + 0.05 * (x / w) ** 2, u)
        sheet(lambda u, v: at_(*box_(u * TAU, 0.02 + 0.98 * v), 0.014), 40, 6, china(), closed=True); ring([at_(*box_(t), 0.012) for t in np.linspace(0, TAU, 36, endpoint=False)], 0.024, rose, n=8, s=2)
        seam = clay('#a8695e', rough=0.6, sss=0, lumps=0.2); tube([at_(q * w * 0.93, 0.006 * sin(q * 9), 0.016) for q in np.linspace(-1, 1, 13)], 0.010, seam, n=6, s=1)
        for q in (-0.62, -0.21, 0.21, 0.62): tube([at_(q * w, -h * 0.86, 0.0145), at_(q * w, h * 0.86, 0.0145)], 0.0075, seam, n=6, s=2)
        return
    w, h, top, b = MOUTHS['ah' if kind == 'tongue' else kind]; tongue = clay('#f58a8e', rough=0.35)
    def lip(a, k=1.0, up=0.0): X, Z = cos(a) * w * k, sin(a) * h * k; return sk.on(X, mz + Z * (top if Z > 0 else 1.0) + b * (X / w) ** 2, up)
    edge = lambda q, drop=0.0: (q * w, mz + sqrt(max(0, 1 - q * q)) * h * top + b * q * q - drop)      # the upper lip
    sheet(lambda u, v: lip(u * TAU, 0.02 + 0.98 * v, 0.014), 36, 8, clay('#7a1c2a', rough=0.4, sss=0, lumps=0.2), closed=True)
    if kind in ('open', 'laugh', 'glad', 'ah'): ball(lip(-PI / 2, 0.60, 0.004), (w * 0.58, 0.040, h * 0.34), tongue, n=20, m=12)
    if kind in ('open', 'laugh', 'glad'):       # milk teeth; Ada has just lost one
        g = 0.030 * w / 0.27; tm = china()
        for q0, q1 in (((-0.66, 0.03), (0.32, 0.66)) if gappy else ((-0.66, 0.66),)): tube([sk.on(*edge(q, g * 1.25), 0.016) for q in np.linspace(q0, q1, 9)], [g * 0.85, g, g, g, g * 0.85], tm, n=10, s=1, flat=(1.15, 0.55), side=(0, 0, 1), caps=(0.5, 0.5))
    ring([lip(a, 1.0, 0.012) for a in np.linspace(0, TAU, 30, endpoint=False)], 0.024, rose, n=8, s=2)
    for s in (-1, 1): p = edge(s); tube([sk.on(p[0] - 0.004 * s, p[1] - 0.030, 0.004), sk.on(p[0] + 0.022 * s, p[1] + 0.006, 0.008), sk.on(p[0] + 0.012 * s, p[1] + 0.036, 0.002)], [0.006, 0.014, 0.005], rose, n=6, s=3) if kind in ('open', 'laugh', 'glad') else None
    if kind == 'tongue':        # and there it is; the flake always shows us its face
        p = sk.on(0, mz - 0.03, 0.0); tube([p, p + v3(0, -0.13, -0.045), p + v3(0, -0.28, -0.06), p + v3(0, -0.40, -0.02)], [0.105, 0.120, 0.120, 0.095], tongue, n=16, s=5, flat=(1, 0.45), side=(1, 0, 0))
        n = np.array(at.stack[-1].to_3x3().inverted() @ Vector((0.0, -CT, ST)))
        with at(m=bench(p + v3(0, -0.41, 0.08), n, (1, 0, 0.2))):
            for i in range(3): t = i * PI / 3 + 0.3; tube([(-cos(t) * 0.115, -sin(t) * 0.115, 0), (cos(t) * 0.115, sin(t) * 0.115, 0)], 0.021, lampglow('#fff3e0', 1.3), n=7, s=1)


def head_of(G, M, eyes='open', mouth='open', look=(0, 0.1), brow=(0.0, 0.0), hat=True, hit=None, low=16, ears=False, blush=0.80):
    """The whole head on the bench M (which already carries its size). Gives back the matrix, for the plaits."""
    sk, hx = G['skull'], G['skin']; ink = clay('#3a1a18', rough=0.4, sss=0.0, lumps=0.3); R, gap, ez = G['eye']
    with at(m=M):
        full = at.stack[-1].copy(); ball((0, 0, 0), 1, flesh(painted=True), n=72, m=48, warp=sk.warp, paint=rosy(sk, hx, blush=blush))
        if ears:
            for s in (-1, 1): ex = float(sk.width(-0.05)) * s; ball((ex * 1.0, 0.10, -0.14), (0.11, 0.18, 0.23), flesh(mix(hx, '#d85a4a', 0.18)), rot=(0, 0.12 * s, 0.35 * s), n=20, m=14); ball((ex * 1.07, 0.045, -0.13), (0.055, 0.10, 0.145), flesh(mix(hx, '#c04a40', 0.42)), rot=(0, 0.12 * s, 0.35 * s), n=16, m=10)
        nr = G['nose']; nz = G['nz']; ny = float(sk.y(0, nz)); ball((0, ny - nr * 0.35, nz), (nr * 1.05, nr, nr * 0.92), flesh(mix(hx, '#f0544e', 0.36)), n=22, m=14)
        for s in (-1, 1): eye(sk, s, eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1], look, hx, R, gap, ez, G['iris'], ink, low)
        bm = clay(G['brow'], rough=0.75, sss=0.0)
        for s in (-1, 1): x0, z0, tl = gap * s, ez + R * 1.13 + (0.085 if G['name'] == 'ada' or not hat else 0.045) + brow[1], brow[0]; tube([sk.on(x0 - 0.13 * s, z0 + 0.012 - tl * 0.14, 0.03), sk.on(x0 + 0.02 * s, z0 + 0.040, 0.035), sk.on(x0 + 0.17 * s, z0 - 0.02 + tl * 0.10, 0.025)], [0.024, 0.036, 0.016], bm, n=8, s=5)
        lips(sk, mouth, hx, G['mz'], G['name'] == 'ada')
        if G['name'] == 'ada':
            for x, z in ((0.20, -0.24), (0.31, -0.32), (0.42, -0.245), (0.52, -0.33), (0.30, -0.205)):
                for s in (-1, 1): ball(sk.on(s * x + 0.012 * s * sin(z * 90), z + 0.01 * s, -0.006), (0.019, 0.012, 0.017), clay(mix(hx, '#b0562e', 0.62), sss=0.1), n=9, m=6)
        (ada_hair if G['name'] == 'ada' else zosia_hair)(sk, G['hair'], hat)
        if hat: (bobble_hat if G['name'] == 'ada' else bear_hat)(sk)
        if hit: burst(*hit)
    return full
