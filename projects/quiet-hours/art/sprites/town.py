"""Package J: the miniature town on the hill behind the house.

`town-a`, `town-b`: two strips of 1200, laid a b a b in the far distance. Both begin and end with the very same bit of garden wall
(built by the same lines, moved by 1200), so any of them fits any other. Each returns `w0`, `w1`, ... (the middles of its windows, from
left to right), town-a also `bell`, town-b also `mill`. `hill-a`, `hill-b`: snow, firs, a fence and a sledge track for in front of their feet.

Inside a house everything is in bench units from its left lower corner: x along the front, y into the depth (0 is the front), z up.
"""
from contextlib import contextmanager
import kit, outdoor
from outdoor import *

GLASS = '#34406f'
WALL = {'blue': ('#9db4d4', '#889fc4'), 'ochre': ('#ecc584', '#dcae69'), 'brick': ('#d98f79', '#c67a66'), 'sage': ('#b4cba6', '#9eb891'), 'lilac': ('#c7b6e0', '#b3a0d2'), 'cream': ('#f5e9d3', '#e6d6bb'), 'rose': ('#efbcb4', '#dfa39c'), 'mint': ('#a9d3c6', '#92c0b3')}
ROOF = {'teal': ('#5fa79c', '#74b8ab', '#4f978e'), 'brick': ('#b8685a', '#c97c6a', '#a65a4e'), 'slate': ('#7588b5', '#8a9cc5', '#667aa8'), 'plum': ('#95749f', '#a786b0', '#846590'), 'moss': ('#8aa26e', '#9cb380', '#7a9361'), 'brown': ('#a97f68', '#ba9079', '#98705b')}
TRIM_ = '#fbf0e0'


# ---------- crooked ----------

BENT = [None]


@contextmanager
def bent(f):
    """Whatever is built in here is bent by f(points) -> points, in the room."""
    was = kit.mk; olds = (kit.mk, outdoor.mk, globals()['mk'])
    def mk2(V, F, mat, **k):
        M = np.array(at.stack[-1]); I = np.linalg.inv(M); w = np.asarray(V, float).reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; w = f(w); return was(w @ I[:3, :3].T + I[:3, 3], F, mat, **k)
    kit.mk = outdoor.mk = globals()['mk'] = mk2; BENT.append(f)
    try: yield
    finally: kit.mk, outdoor.mk, globals()['mk'] = olds; BENT.pop()


def spot(p):
    """Where a place of the house shows up in the picture, after the bending."""
    p = here(p)[None]; p = p if BENT[-1] is None else BENT[-1](p); p = p[0]; return (round(float(p[0]) * 10, 2), round(-(float(p[2]) * CT + float(p[1]) * ST) * 10, 2))


def crooked(x, w, h, seed, lean=0.035, fat=0.05):
    """Nobody here owns a ruler: it leans, it bulges, it is a little wider upstairs."""
    r = random.Random(seed); a = r.uniform(-lean, lean); b, p = r.uniform(0.05, 0.11), r.uniform(0, TAU); c = r.uniform(0.2, 1.0) * fat; m = (x + w / 2) / 10
    def f(P):
        z = np.maximum(P[:, 2], 0); X = m + (P[:, 0] - m) * (1 + c * z / h) + a * z + b * np.sin(z * 0.42 + p) - b * sin(p); Z = P[:, 2] + 0.035 * np.sin((P[:, 0] - m) * 1.1 + p) * np.minimum(z, 3) / 3; return np.stack([X, P[:, 1], Z], 1)
    return f


# ---------- stuff ----------

@cached
def wall(hexs, hex2, kind='plaster'):
    """plaster, boards (they run up), or bricks."""
    n = Nodes('wall'); L = n.loc(); a = n.noise(L, 0.35, 3, 0.6); b = n.noise(L, 2.6, 5, 0.7); g = n.noise(L, 13, 4, 0.7); c = n.blend(n.ramp(a, [(0.34, '#000000'), (0.66, '#ffffff')]), lin(hexs), lin(hex2)); h = None
    if kind == 'boards':
        s = n.add('SeparateXYZ', {0: L}); u = n.m1('MULTIPLY', s.outputs[0], 2.1); f = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', u), 0.5)); gap = n.ramp(f, [(0.02, '#000000'), (0.09, '#ffffff')]); c = n.blend(0.42, c, gap, 'MULTIPLY'); q = n.noise(n.scaled(L, (4, 4, 0.5)), 1.4, 4, 0.6); c = n.blend(0.25, c, n.ramp(q, [(0.35, '#a08c86'), (0.62, '#ffffff')]), 'MULTIPLY'); h = gap
    if kind == 'bricks':
        s = n.add('SeparateXYZ', {0: L}); v = n.add('CombineXYZ', {0: s.outputs[0], 1: s.outputs[2]}); t = n.add('TexBrick', {'Vector': v.outputs[0], 'Color1': lin(hexs), 'Color2': lin(hex2), 'Mortar': mix(hexs, '#fff0e0', 0.45), 'Scale': 1.0, 'Mortar Size': 0.035, 'Mortar Smooth': 0.5, 'Brick Width': 0.72, 'Row Height': 0.32}); c = n.blend(0.75, c, t.outputs[0]); h = n.m1('SUBTRACT', 1.0, t.outputs[1])
    c = n.blend(0.22, c, n.ramp(b, [(0.32, '#b08a86'), (0.62, '#ffffff')]), 'MULTIPLY'); nb = n.bump(g, 0.05, 0.5, n.bump(b, 0.14, 0.4)); n.set(color=c, rough=0.95, spec=0.12, sheen=0.15, normal=n.bump(h, 0.05, 0.6, nb) if h is not None else nb); return n.m


@cached
def pane(hexs=GLASS):
    """Dark and flat: the light in it is the game's."""
    n = Nodes('pane'); n.set(color=lin(hexs), rough=0.35, spec=0.25); return n.m


white = lambda: paint(TRIM_, rough=0.75, brush=0.6)


@cached
def gold(hexs='#ffd672'):
    """Stars and knobs: lighter than the real thing, there is nothing up here for it to mirror."""
    n = Nodes('gold'); a = n.noise(n.loc(), 5, 4, 0.6); n.set(color=n.blend(0.2, lin(hexs), n.ramp(a, [(0.3, '#b88f58'), (0.65, '#ffffff')]), 'MULTIPLY'), metal=0.3, rough=0.34, spec=0.6, coat=0.3, coatr=0.12, normal=n.bump(a, 0.02, 0.2)); return n.m


pale = lambda h, k=0.46: '#%02x%02x%02x' % tuple(int(round(int(h[i:i + 2], 16) * (1 - k) + int('#cbd6ee'[i:i + 2], 16) * k)) for i in (1, 3, 5))


# ---------- snow ----------

def icing(P, y0, y1, t, seed=1, lip=0.30, droop=0.16, ends=1.0, ds=0.22, mat=None):
    """Snow along a line of roof in the picture plane. P: (x, z) from left to right; it lies from y0 (front) back to y1."""
    r = random.Random(seed); C = spline([(a, 0, b) for a, b in P], 10)[:, [0, 2]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = max(6, int(L[-1] / ds)); s = np.linspace(0, L[-1], n); C = np.stack([np.interp(s, L, C[:, 0]), np.interp(s, L, C[:, 1])], 1)
    T = np.gradient(C, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1), 1e-9)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); ph = [r.uniform(0, TAU) for _ in range(6)]; R = []
    for i in range(n):
        q = s[i]; e = min(1, sqrt(max(0, 1 - max(0, 1 - min(q, L[-1] - q) / (t * 1.25 * ends)) ** 2)) + 0.03); f = 0.86 + 0.17 * sin(q * 0.8 + ph[0]) + 0.11 * sin(q * 2.1 + ph[1]); K = t * f * e; l = lip * (0.8 + 0.35 * sin(q * 1.3 + ph[3])) * (0.4 + 0.6 * e); D = droop * max(0.1, 0.6 + 0.6 * sin(q * 1.7 + ph[4]) + 0.5 * sin(q * 3.9 + ph[5])) * e
        for_ = [(y1, 0.0), (y1, K * 0.85), (lerp(y1, y0, 0.5), K), (y0 + 0.1, K * 0.98), (y0 - l * 0.5, K * 0.80), (y0 - l * 0.92, K * 0.46), (y0 - l, K * 0.05), (y0 - l * 0.86, -D * 0.6), (y0 - l * 0.5, -D), (y0 - l * 0.1, -D * 0.55), (y0 + 0.08, 0.0)]
        R.append([(C[i, 0] + N[i, 0] * h, y, C[i, 1] + N[i, 1] * h) for y, h in for_])
    return loft(np.array(R)[:, ::-1], mat or snow(), cap=(True, True), sub=1)


SCALE = [(-0.5, 0.5), (-0.5, -0.15), (-0.36, -0.40), (-0.13, -0.5), (0.13, -0.5), (0.36, -0.40), (0.5, -0.15), (0.5, 0.5)]
SCALE = ([(a, -0.5, b) for a, b in SCALE] + [(a, 0.5, b) for a, b in SCALE], [tuple(range(8)), tuple(range(15, 7, -1))] + [((i + 1) % 8, i, 8 + i, 8 + (i + 1) % 8) for i in range(8)])


def slope(xl, xr, tl, tr, z0, z1, y0, y1, cols, seed=1, bare=0.30, t=0.42, tile=(0.62, 0.55), side=0.03, part=()):
    """A side of a roof, seen from the front: from the eaves (xl..xr at height z0, depth y0) up to (tl..tr, z1, y1). Tiles, and snow from the top down to `bare` of the way.
    part: [(x, half width, height), ...] where the snow goes round something that sticks out."""
    r = random.Random(seed); S = math.hypot(z1 - z0, y1 - y0); a = math.atan2(y1 - y0, z1 - z0); N = v3(0, -cos(a), sin(a)); Q = lambda u, v, h=0.0: v3(lerp(lerp(xl, tl, v), lerp(xr, tr, v), u), lerp(y0, y1, v), lerp(z0, z1, v)) + N * h
    F = [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1), Q(0, 0, -0.22), Q(1, 0, -0.22), Q(1, 1, -0.22), Q(0, 1, -0.22)]; mk(F, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (7, 4, 0, 3)], tinted_(cols[2]), smooth=False)
    w, h = tile; PL, C = [], []; m = int(S / h)
    for j in range(m + 1):
        v = (j + 0.32) * h / S
        if v > 1: break
        x0, x1 = lerp(xl, tl, v), lerp(xr, tr, v); k = max(1, int(round((x1 - x0) / w))); q = (x1 - x0) / k; cut_ = [x0 + i * q for i in range(k + 1)] if j % 2 == 0 else [x0] + [x0 + (i + 0.5) * q for i in range(k)] + [x1]; p = Q(0, v, 0.05)
        for b0, b1 in zip(cut_, cut_[1:]): PL.append(((b0 + b1) / 2, p[1], p[2], (b1 - b0) * 0.97, 0.10, h * 1.45, -a - 0.10 + r.uniform(-0.03, 0.03), r.uniform(-0.03, 0.03), 0)); C.append(r.choice(cols))
    pieces(*SCALE, PL, C, tinted(rough=0.7, spec=0.3), bev=0.02)
    for u, s in ((0, 1), (1, -1)):
        if abs((xl - tl) if u == 0 else (xr - tr)) > 0.8: tube([Q(u, 0, 0.06) + v3(s * 0.05, 0, -0.05), Q(u, 0.5, 0.08), Q(u, 1, 0.08)], 0.15, tinted_(cols[1]), n=10, s=3)
    if bare >= 1: return
    nu, nv = max(16, int((xr - xl) * (9 if part else 5))), 22; ph = [r.uniform(0, TAU) for _ in range(6)]; W = xr - xl; low_ = lambda u: bare * (0.95 + 0.42 * sin(u * W * 0.9 + ph[0]) + 0.30 * sin(u * W * 2.0 + ph[1]) + 0.12 * sin(u * W * 4.3 + ph[2])); low = lambda u: max([low_(u)] + [lerp(low_(u), (h - z0) / (z1 - z0), ease((hw + 0.6 - abs(xl + u * W - c)) / 0.6)) for c, hw, h in part]); R = []
    for i in range(nv):
        row = []
        for j in range(nu):
            u, g = j / (nu - 1), i / (nv - 1); g = g ** 1.25; b = low(u); v = b + (1.02 - b) * g; e1 = min(1, (v - b) * S / (t * 1.5)); wv = lerp(W, tr - tl, min(1, v)); e2 = min(1, min(u, 1 - u) * max(wv, 0.05) / (t * 1.1)); e = sqrt(max(0, 1 - (1 - e1) ** 2)) * sqrt(max(0, 1 - (1 - e2) ** 2)); s_ = side * (1 + 0.8 * sin(v * S * 1.9 + ph[3 if u < 0.5 else 4])); uu = s_ + (1 - 2 * s_) * u
            row.append(Q(uu, v, 0.06 + t * e * (0.90 + 0.13 * sin(u * W * 1.1 + v * S * 0.7 + ph[5]) + 0.07 * sin(u * W * 2.7 - v * S * 1.6))))
        R.append(row)
    F, _ = grid(nv, nu, False); mk(np.array(R).reshape(-1, 3), F, snow())


@cached
def tinted_(hexs):
    n = Nodes('plain'); a = n.noise(n.loc(), 2.2, 4, 0.65); b = n.noise(n.loc(), 12, 4, 0.7); n.set(color=n.blend(0.3, lin(hexs), n.ramp(a, [(0.25, '#7a6068'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.88, spec=0.2, normal=n.bump(b, 0.05, 0.6)); return n.m


# ---------- the bits of a house ----------

WINDOWS = []


def win(x, z, y=0.0, shut=None, arch=False, w=0.7, h=1.0, far=0.0, sill=True):
    """A window whose glass is 7 by 10, its middle at (x, z) on a wall at depth y."""
    m = paint(pale(TRIM_, far) if far else TRIM_, rough=0.75, brush=0.6); g = pane(pale(GLASS, far * 0.75) if far else GLASS); a, b = w / 2, h / 2
    box((x, y + 0.02, z), (w + 0.1, 0.10, h + 0.1), g, bev=0)
    for s in (-1, 1): box((x + s * (a + 0.085), y - 0.05, z), (0.17, 0.22, h + 0.30), m, bev=0.04)
    if arch: o = 0.17; slab([(x - a - o, z + b)] + [(x + (a + o) * cos(q), z + b + (0.30 + o) * sin(q)) for q in np.linspace(PI, 0, 14)] + [(x + a + o, z + b)], 0.22, m, bev=0.04, y=y - 0.16)
    else: box((x, y - 0.07, z + b + 0.09), (w + 0.44, 0.27, 0.19), m, bev=0.05)
    box((x, y - 0.10, z - b - 0.10), (w + 0.50, 0.36, 0.18), m, bev=0.05)
    if sill: heap(x - a - 0.22, x + a + 0.22, z - b - 0.02, y - 0.26, y - 0.04, 0.15, int(abs(x * 37 + z * 11)) + 1, lip=0.07, droop=0.05, step=0.3)
    if shut:
        for s in (-1, 1): box((x + s * (a + 0.40), y - 0.045, z), (0.42, 0.13, h + 0.22), paint(shut, rough=0.7), bev=0.04); box((x + s * (a + 0.40), y - 0.115, z), (0.20, 0.03, h * 0.70), paint(shut, rough=0.8, brush=1.5), bev=0.01)
    WINDOWS.append(spot((x, y - 0.03, z)))


def shutters(x, z, y=0.0, col='#6f93cf', w=0.7, h=1.0, far=0.0):
    """Asleep already: a window with its shutters closed. Not one of the lit ones."""
    m = paint(pale(TRIM_, far), rough=0.75, brush=0.6) if far else white(); col = pale(col, far) if far else col; box((x, y - 0.02, z), (w + 0.34, 0.16, h + 0.34), m, bev=0.05); box((x, y - 0.10, z - h / 2 - 0.10), (w + 0.50, 0.36, 0.18), m, bev=0.05); heap(x - w / 2 - 0.22, x + w / 2 + 0.22, z - h / 2 - 0.02, y - 0.26, y - 0.04, 0.15, int(abs(x * 31 + z * 7)) + 2, lip=0.07, droop=0.05, step=0.3); p, q = paint(col, rough=0.7), paint(mix_(col, '#3a2a5a', 0.30), rough=0.8)
    for s in (-1, 1):
        box((x + s * w * 0.262, y - 0.125, z), (w * 0.50, 0.09, h + 0.04), p, bev=0.03)
        for k in (-0.24, 0.24): box((x + s * w * 0.262, y - 0.172, z + k * h), (w * 0.28, 0.02, h * 0.32), q, bev=0.0)


def mix_(a, b, t): return '#%02x%02x%02x' % tuple(int(round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t)) for i in (1, 3, 5))


def door(x, col, y=0.0, w=0.92, h=1.75, wreath=False):
    m = white(); slab([(x - w / 2 - 0.2, 0), (x - w / 2 - 0.2, h - 0.35)] + [(x + (w / 2 + 0.2) * cos(q), h - 0.35 + 0.62 * sin(q)) for q in np.linspace(PI, 0, 16)] + [(x + w / 2 + 0.2, 0)], 0.16, m, bev=0.05, y=y - 0.12)
    slab([(x - w / 2, 0), (x - w / 2, h - 0.38)] + [(x + (w / 2) * cos(q), h - 0.38 + 0.44 * sin(q)) for q in np.linspace(PI, 0, 14)] + [(x + w / 2, 0)], 0.10, paint(col, rough=0.6), bev=0.03, y=y - 0.17); ball((x + w * 0.30, y - 0.22, h * 0.42), 0.07, metal('#f0c868')); box((x, y - 0.3, 0.08), (w + 0.7, 0.7, 0.2), tinted_('#c3b8c8'), bev=0.06)
    if wreath: hoop_at((x, y - 0.24, h * 0.66), 0.22, 0.085, felt('#5f9a62', scale=0.8)); ball((x, y - 0.33, h * 0.66 - 0.22), 0.085, felt('#e2574a', scale=0.8))


def hoop_at(c, R, r, mat):
    with at(c): hoop(R, r, mat, m=22, axis='y', n=9)


def chimney(x, z, y, w=0.95, h=1.7, seed=1, pots=1, col=('#c9705c', '#b8604e', '#d5846e')):
    """z: where it comes out of the roof."""
    r = random.Random(seed); m = tinted_('#e3cdbf'); box((x, y, z + h / 2 - 0.3), (w - 0.06, w - 0.06, h + 0.6), m, bev=0.02); P, C = [], []; bh, bw = 0.26, w / 2
    for j in range(int((h + 0.5) / bh)):
        for i in range(3 if j % 2 else 2):
            a, b = (x - w / 2 + i * bw, x - w / 2 + (i + 1) * bw) if j % 2 == 0 else (x - w / 2 + (i - 0.5) * bw, x - w / 2 + (i + 0.5) * bw); a, b = max(a, x - w / 2), min(b, x + w / 2)
            for yy in (y - w / 2,): P.append(((a + b) / 2, yy + 0.06, z - 0.5 + (j + 0.5) * bh, b - a - 0.05, 0.16, bh - 0.05, 0, 0, 0)); C.append(r.choice(col))
    pieces(*CUBE, P, C, tinted(), bev=0.03); box((x, y, z + h + 0.02), (w + 0.26, w + 0.26, 0.2), tinted_(col[1]), bev=0.05)
    for i in range(pots):
        with at((x + (i - (pots - 1) / 2) * 0.42, y, z + h + 0.1)): lathe([(0.20, 0), (0.21, 0.06), (0.16, 0.12), (0.15, 0.40), (0.19, 0.45), (0.19, 0.52), (0.12, 0.52), (0.0, 0.40)], clay('#dd8f68', rough=0.8, sss=0.0), n=18)
    heap(x - w / 2 - 0.14, x + w / 2 + 0.14, z + h + 0.12, y - w / 2 - 0.1, y + w / 2, 0.24, seed, lip=0.10, droop=0.08, step=0.3)


def body(P, D, mat, y=0.0, bev=0.10): return slab(P, D, mat, bev=bev, y=y)


def band(x0, x1, z, y=0.0, h=0.22, out=0.16, mat=None, snowy=True):
    box(((x0 + x1) / 2, y - out / 2 + 0.05, z), (x1 - x0 + 0.24, out + 0.1, h), mat or white(), bev=0.05)
    if snowy: heap(x0 - 0.1, x1 + 0.1, z + h / 2 - 0.01, y - out, y, 0.13, int(z * 7) + 3, lip=0.05, droop=0.04, step=0.4)


def timbers(L, y=0.0, col='#a77a62', t=0.20):
    """Beams on a wall: [(x0, z0, x1, z1), ...]."""
    m = wood(col, rough=0.8, coat=0.0)
    for a, b, c, d in L:
        l = math.hypot(c - a, d - b)
        with at(((a + c) / 2, y - 0.03, (b + d) / 2), (0, -math.atan2(d - b, c - a), 0)): box((0, 0, 0), (l + t * 0.5, 0.14, t), m, bev=0.035)


def place(windows, W, y=0.0, shut=None, arch=False):
    """windows: [(height, [places across, 0..1], [places of shut ones], colour of those), ...]"""
    for z, xs, *c in windows:
        for u in xs: win(u * W, z, y, shut=shut, arch=arch)
        for u in (c[0] if c else ()): shutters(u * W, z, y, c[1] if len(c) > 1 else shut or '#6f93cf')


# ---------- kinds of houses. x, w, h in picture units ----------

def house(f):
    """Puts a house on the ground at x, crooked in its own way."""
    def g(x, w, h, wallc, roofc, wins, seed, d=0.0, kind='plaster', extra=None, lean=0.035, **k):
        W, H = w / 10, h / 10 / CT
        with bent(crooked(x, w, H, seed, lean)), at((x / 10, d, 0)): f(W, H, wall(*WALL[wallc], kind=kind), ROOF[roofc], wins, seed, extra, **k)
    return g


@house
def gabled(W, H, m, roof, wins, seed, extra, zw=0.62, shut=None, arch=False, D=5.5, attic=True):
    """Its gable to us, steep, with snow down both sides."""
    e = H * zw; ov = 0.38; body([(0, 0), (W, 0), (W, e), (W / 2, H - 0.45), (0, e)], D, m); k = (H - 0.45 - e) / (W / 2)
    for s in (-1, 1): a, b = (W / 2 + s * (W / 2 + ov), e - ov * k), (W / 2, H - 0.42); slab([a, b, (b[0], b[1] + 0.26), (a[0] + s * 0.06, a[1] + 0.22)], D + 0.6, tinted_(roof[0]), bev=0.05, y=-0.42)
    q = 0.24; icing([(-ov - 0.05, e - ov * k + q), (W * 0.22, lerp(e, H - 0.45, 0.44) + q), (W * 0.44, lerp(e, H - 0.45, 0.88) + q + 0.02), (W / 2, H - 0.42 + q + 0.02), (W * 0.56, lerp(e, H - 0.45, 0.88) + q + 0.02), (W * 0.78, lerp(e, H - 0.45, 0.44) + q), (W + ov + 0.05, e - ov * k + q)], -0.40, D, 0.52, seed)
    place(wins, W, shut=shut, arch=arch)
    if extra: extra(W, H, e, k)


@house
def sided(W, H, m, roof, wins, seed, extra, zw=0.5, shut=None, arch=False, D=5.0, hip=0.0, bare=0.30, dorm=()):
    """Its long side to us: a big snowy roof. dorm: little windows in it, [(place across 0..1, height over the eaves), ...]"""
    e = H * zw; body([(0, 0), (W, 0), (W, e + 0.3), (0, e + 0.3)], D, m); ov = 0.42; y1 = D * 0.5; z1 = H - y1 * ST / CT - 0.42
    slope(-ov, W + ov, hip - ov * 0.6, W - hip + ov * 0.6, e, z1, -0.55, y1, roof, seed, bare=bare, part=[(u * W, 0.98, e + q + 1.05) for u, q in dorm]); box((W / 2, -0.50, e - 0.06), (W + 0.95, 0.16, 0.20), white(), bev=0.04)
    icing([(hip - ov * 0.6 - 0.05, z1 - 0.10), (W * 0.33, z1 + 0.02), (W * 0.66, z1 + 0.02), (W - hip + ov * 0.6 + 0.05, z1 - 0.10)], y1 - 0.25, y1 + 0.6, 0.46, seed + 5, lip=0.35, droop=0.02)
    for i, (u, q) in enumerate(dorm): dormer(u * W, e + q, m, roof, y=-0.10, seed=seed + 3 + i)
    place(wins, W, shut=shut, arch=arch)
    if extra: extra(W, H, e, (z1 - e) / (y1 + 0.55))


@house
def stepped(W, H, m, roof, wins, seed, extra, zw=0.60, shut=None, arch=False, D=5.0, steps=4):
    """A staircase for the sweep, or for the moon."""
    e = H * zw; top = 0.24 * W; P = [(0, 0), (W, 0)]; dz, dx = (H - 0.5 - e) / steps, (W / 2 - top / 2) / steps; T = []
    for i in range(steps): P += [(W - i * dx, e + i * dz + (0 if i else 0)), (W - i * dx, e + (i + 1) * dz)] if i else [(W, e + dz)]; T.append((W - (i + 1) * dx, W - i * dx, e + (i + 1) * dz)); P.append((W - (i + 1) * dx, e + (i + 1) * dz))
    P += [(W / 2 + top / 2, H - 0.5), (W / 2 - top / 2, H - 0.5)]
    P = [(0, 0), (W, 0)] + [q for i in range(steps) for q in ((W - i * dx, e + (i + 1) * dz), (W - (i + 1) * dx, e + (i + 1) * dz))] + [q for i in reversed(range(steps)) for q in ((i * dx + dx, e + (i + 1) * dz), (i * dx, e + (i + 1) * dz))]
    body(P, 0.9, m, bev=0.07); body([(0.1, 0), (W - 0.1, 0), (W - 0.1, e), (W / 2, H - 1.4), (0.1, e)], D, m, y=0.6)
    for i in range(steps):
        z = e + (i + 1) * dz
        for a in ((W - (i + 1) * dx, W - i * dx), (i * dx, (i + 1) * dx)):
            if i == steps - 1: a = (dx * i, W - dx * i)
            box(((a[0] + a[1]) / 2, 0.4, z + 0.05), (a[1] - a[0] + 0.12, 1.1, 0.16), white(), bev=0.04); heap(a[0] - 0.08, a[1] + 0.08, z + 0.11, -0.12, 0.9, 0.36 if i < steps - 1 else 0.46, seed * 5 + i, lip=0.16, droop=0.10, step=0.3)
            if i == steps - 1: break
    place(wins, W, shut=shut, arch=arch)
    if extra: extra(W, H, e, 0)


@house
def belled(W, H, m, roof, wins, seed, extra, zw=0.58, shut=None, arch=False, D=5.0):
    """A gable like a bell."""
    e = H * zw; h = H - 0.5 - e; L = [(0.0, 0.0), (0.02, 0.12), (0.10, 0.24), (0.17, 0.38), (0.20, 0.54), (0.24, 0.70), (0.33, 0.84), (0.50, 0.92)]; half = spline([(a * W, 0, e + b * h) for a, b in L], 5)[:, [0, 2]]; full = np.r_[half, np.c_[W - half[-2::-1, 0], half[-2::-1, 1]]]; body([(0, 0)] + [tuple(q) for q in full] + [(W, 0)], 0.9, m, bev=0.07); body([(0.1, 0), (W - 0.1, 0), (W - 0.1, e), (W / 2, H - 1.6), (0.1, e)], D, m, y=0.6)
    edge = [(a, b + 0.02) for a, b in full]; tube([(a, -0.02, b) for a, b in edge[::2]], 0.13, white(), n=9, s=2); i = len(full) // 2; icing([(-0.12, e + 0.12)] + [tuple(full[j] + (0, 0.10)) for j in range(5, len(full) - 4, 5)] + [(W + 0.12, e + 0.12)], -0.12, 0.9, 0.36, seed, lip=0.16, droop=0.10)
    with at((W / 2, 0.3, H - 0.62)): lathe([(0.0, -0.1), (0.13, 0.0), (0.11, 0.18), (0.24, 0.40), (0.20, 0.62), (0.0, 0.74)], white(), n=20, s=3)
    band(0, W, e, mat=white()); place(wins, W, shut=shut, arch=arch)
    if extra: extra(W, H, e, 0)


@house
def spired(W, H, m, roof, wins, seed, extra, zw=0.60, shut=None, arch=False, bare=0.34, vane=True):
    """A narrow one with a hat."""
    e = H * zw; D = W; body([(0, 0), (W, 0), (W, e + 0.2), (0, e + 0.2)], D, m); ov = 0.42; y1 = D * 0.5; z1 = H - y1 * ST / CT - (1.3 if vane else 0.3)
    band(0, W, e - 0.05, out=0.3, mat=white(), snowy=False); slope(-ov, W + ov, W / 2 - 0.10, W / 2 + 0.10, e, z1, -0.5, y1, roof, seed, bare=bare, side=0.05); ball((W / 2, y1 - 0.05, z1 + 0.02), (0.28, 0.28, 0.34), snow(), n=18, m=12)
    if vane: g = gold(); tube([(W / 2, y1, z1), (W / 2, y1, z1 + 1.0)], 0.05, g, n=7, s=1); ball((W / 2, y1, z1 + 0.55), 0.14, g, n=14, m=10); star3((W / 2, y1, z1 + 1.05), 0.30, g)
    place(wins, W, shut=shut, arch=arch)
    if extra: extra(W, H, e, (z1 - e) / (y1 + 0.5))


def star3(c, r, mat):
    with at(c): slab([(sin(i / 10 * TAU) * (r if i % 2 == 0 else r * 0.46), cos(i / 10 * TAU) * (r if i % 2 == 0 else r * 0.46)) for i in range(10)], 0.12, mat, bev=0.03, y=-0.06)


def dormer(x, z, m, roof, y=-0.15, seed=1, back=2.2):
    """A little window that looks out of a big roof. z: the middle of its glass."""
    w = 1.35; slab([(x - w / 2, z - 0.85), (x + w / 2, z - 0.85), (x + w / 2, z + 0.62), (x, z + 1.18), (x - w / 2, z + 0.62)], back, m, bev=0.05, y=y); win(x, z, y)
    for s in (-1, 1): slab([(x + s * (w / 2 + 0.2), z + 0.46), (x, z + 1.20), (x, z + 1.36), (x + s * (w / 2 + 0.24), z + 0.60)], back + 0.2, tinted_(roof[0]), bev=0.03, y=y - 0.2)
    icing([(x - w / 2 - 0.24, z + 0.56), (x - w * 0.22, z + 1.04), (x, z + 1.32), (x + w * 0.22, z + 1.04), (x + w / 2 + 0.24, z + 0.56)], y - 0.18, y + back, 0.30, seed, lip=0.15, droop=0.08)


# ---------- the ones that everybody knows ----------

def church(x, seed=3):
    """Round shoulders, an onion on its head, and a place for a bell. Returns where the bell hangs."""
    m, m2 = wall('#fbf1e2', '#eddcc6'), white(); teal = ROOF['teal']; g = gold(); T = 4.6; pts = {}
    with at((x / 10, 0, 0)):
        # the nave, behind and to the right of the tower
        with at((3.4, 1.2, 0)):
            W, e, z1, y1 = 11.6, 5.3, 8.6, 3.4; body([(0, 0), (W, 0), (W, e + 0.3), (0, e + 0.3)], 6.5, m); slope(-0.4, W + 0.5, 0.0, W - 1.6, e, z1, -0.55, y1, teal, seed, bare=0.26); icing([(0, z1 - 0.05), (W * 0.5, z1 + 0.05), (W - 1.4, z1 - 0.05)], y1 - 0.25, y1 + 0.7, 0.5, seed + 1, lip=0.35, droop=0.0); box((W / 2, -0.52, e - 0.06), (W + 1.0, 0.16, 0.22), m2, bev=0.04)
            for u in (3.35, 6.45, 9.55): win(u, 3.2, arch=True)
            for u in (1.9, 4.9, 8.0, 11.1):
                box((u, -0.28, 2.0), (0.55, 0.62, 4.0), m, bev=0.08); slab([(u - 0.30, 3.95), (u + 0.30, 3.95), (u + 0.30, 4.2), (u - 0.30, 4.2)], 0.7, m2, bev=0.04, y=-0.64); heap(u - 0.32, u + 0.32, 4.22, -0.62, 0.0, 0.24, int(u * 9), lip=0.1, droop=0.07, step=0.25)
        # the tower, up to its shoulders
        s_, b1, ck = 11.1, 14.95, 9.5; body([(0, 0), (T, 0), (T, s_), (0, s_)], T, m, bev=0.16); band(0, T, 7.75, out=0.22, mat=m2); band(0, T, s_ + 0.1, out=0.34, h=0.34, mat=m2); door(T / 2, '#4f9a8f', w=1.35, h=2.7, wreath=True); win(T / 2, 5.6, arch=True); hoop_at((T / 2, -0.06, ck), 0.86, 0.13, m2)
        with at((T / 2, -0.02, ck), (PI / 2, 0, 0)): lathe([(0.0, 0.05), (0.84, 0.05), (0.84, -0.05)], paint('#7f9fcb', rough=0.7), n=36)
        star3((T / 2, -0.12, ck), 0.62, g)
        for z in np.arange(0.55, s_, 0.92):
            for s in (0, 1): box((0.28 + (T - 0.56) * s, -0.03, z), (0.62 if int(z / 0.92) % 2 else 0.46, 0.14, 0.66), m2, bev=0.05)
        # the belfry: posts and an arch in front, the same again behind, and air between
        def arch(y, dep): r = 1.12; c = T / 2; slab([(0.35, s_ + 0.2), (0.35, b1 + 0.9), (T - 0.35, b1 + 0.9), (T - 0.35, s_ + 0.2), (c + r, s_ + 0.2), (c + r, b1 - r)] + [(c + r * cos(q), b1 - r + r * sin(q)) for q in np.linspace(0, PI, 16)] + [(c - r, b1 - r), (c - r, s_ + 0.2)], dep, m, bev=0.05, y=y)
        arch(0.25, 0.55); arch(T - 0.8, 0.55)
        for s in (0, 1): box((0.35 + 0.3 + (T - 1.3) * s, T / 2, (s_ + b1 + 1.1) / 2), (0.6, T - 1.4, b1 - s_ + 0.7), m, bev=0.05)
        c = T / 2; box((c, 0.42, s_ + 0.72), (2.4, 0.18, 0.62), m2, bev=0.04); heap(c - 1.15, c + 1.15, s_ + 1.0, 0.28, 0.6, 0.22, 4, lip=0.08, droop=0.05, step=0.3); w = wood('#a77a62', axis=0); box((c, 1.6, b1 - 0.30), (2.6, 0.30, 0.30), w, bev=0.05); pts['bell'] = spot((c, 1.45, b1 - 0.44)); tube([(c - r_ * cos(q), 0.22, b1 - 1.12 + r_ * sin(q)) for r_ in (1.24,) for q in np.linspace(0, PI, 15)], 0.10, m2, n=8, s=2)
        # its round shoulders, and the onion
        band(0.35, T - 0.35, b1 + 0.95, y=0.25, out=0.5, h=0.34, mat=m2, snowy=False)
        with at((c, T / 2, b1 + 1.1)):
            lathe([(2.42, -0.05), (2.46, 0.12), (2.34, 0.50), (1.98, 0.92), (1.50, 1.18), (1.15, 1.30)], tinted_(teal[1]), n=44, s=3); lathe([(2.36, 0.42), (2.45, 0.40), (2.42, 0.62), (2.10, 1.04), (1.62, 1.34), (1.10, 1.42)], snow(), n=60, s=3, wave=lambda a, z: (0.05 * np.sin(a * 6 + 1) + 0.03 * np.sin(a * 11)) * max(0, 1 - (z - 0.4) / 0.5))
            lathe([(1.08, 1.0), (1.08, 1.66), (1.30, 1.74), (1.30, 1.88), (1.02, 1.94)], m2, n=36, s=2); rib = lambda a, z: 0.022 * np.cos(a * 14)
            lathe([(0.95, 1.88), (1.36, 2.04), (1.82, 2.48), (1.92, 2.94), (1.70, 3.42), (1.14, 3.88), (0.60, 4.20), (0.28, 4.54), (0.14, 4.96), (0.07, 5.2)], paint(teal[1], rough=0.5, coat=0.15), n=70, s=5, wave=rib)
            lathe([(1.40, 3.74), (1.60, 3.62), (1.56, 3.74), (1.24, 3.98), (0.82, 4.22), (0.48, 4.42), (0.29, 4.62), (0.17, 4.90), (0.10, 5.04)], snow(), n=54, s=4, wave=lambda a, z: (0.06 * np.sin(a * 4 + 0.6) + 0.04 * np.sin(a * 7 + 2)) * max(0, (4.1 - z) / 0.5) if z < 4.1 else 0 * a)
            tube([(0, 0, 5.0), (0, 0, 5.65)], 0.055, g, n=8, s=1); ball((0, 0, 5.28), 0.17, g, n=16, m=12); star3((0, -0.02, 5.85), 0.38, g)
    return pts


def windmill(x, seed=5):
    """Without its sails: they turn, so they are a picture of their own. Returns where they turn."""
    m, m2 = wall('#f8ecd8', '#e8d5bb', kind='boards'), white(); br = ROOF['brick']; w = wood('#b98a68')
    with at((x / 10, 3.2, 0)):
        with at((0, 0, 0), (0, 0, PI / 8)):       # eight sides, one of them to us
            lathe([(3.7, 0.0), (3.75, 0.15), (3.55, 2.6), (3.45, 3.0)], wall(*WALL['brick'], kind='bricks'), n=8, bev=0.08); lathe([(3.45, 2.9), (2.95, 6.2), (2.42, 9.6), (2.22, 11.2), (0.0, 11.25)], m, n=8, bev=0.08)
        lathe([(4.35, 2.86), (4.40, 2.96), (4.35, 3.10), (3.2, 3.12)], w, n=40); lathe([(3.2, 3.08), (4.42, 3.10), (4.52, 3.22), (4.36, 3.42), (3.5, 3.46), (3.1, 3.44)], snow(), n=40, s=3, wave=lambda a, z: 0.012 * np.sin(a * 6))
        for i in range(17):     # a gallery to stand on and look at the snow
            a = -PI + i / 16 * PI; p = v3(cos(a) * 4.25, sin(a) * 4.25, 3.1); tube([p, p + v3(0, 0, 1.0)], 0.075, w, n=7, s=1)
        for z, r in ((3.62, 0.055), (4.12, 0.085)): tube([(cos(a) * 4.25, sin(a) * 4.25, z) for a in np.linspace(-PI, 0, 40)], r, w, n=8, raw=True)
        tube([(cos(a) * 4.25, sin(a) * 4.25, 4.24) for a in np.linspace(-PI, 0, 40)], 0.10, snow(), n=8, raw=True, flat=(1, 0.8)); lathe([(2.24, 11.0), (2.52, 11.15), (2.52, 11.45), (2.2, 11.5)], m2, n=30)
        # the cap, like an upturned boat
        def cap(k, z0, h, mat, lo=0.0, wav=0.0):
            R = []
            for v in np.linspace(lo, 1, 16):
                r = (1 - v ** 2.3) ** 0.5 if v < 1 else 0.0; q = [(cos(a) * 2.55 * k * max(r, 0.02) * (1 + wav * sin(a * 5 + 1) * (1 - v)), -0.55 + sin(a) * 3.0 * k * max(r, 0.02) * (1 + wav * sin(a * 7) * (1 - v)), z0 + h * v) for a in np.linspace(0, TAU, 44, endpoint=False)]; R.append(q)
            return loft(R, mat, cap=(True, True))
        hood = [(2.42, 0.0), (2.68, 0.30), (2.62, 0.95), (2.22, 1.85), (1.55, 2.75), (0.80, 3.42), (0.25, 3.78), (0.0, 3.86)]
        with at((0, -0.45, 11.42), k=(1, 1.22, 1)): lathe(hood, tinted_(br[0]), n=50, s=4); lathe([(2.50, 1.30), (2.62, 1.18), (2.52, 1.62), (2.10, 2.32), (1.55, 2.98), (0.90, 3.55), (0.36, 3.92), (0.0, 4.02)], snow(), n=64, s=4, wave=lambda a, z: (0.045 * np.sin(a * 5 + 1.2) + 0.03 * np.sin(a * 9 + 2)) * max(0, 1 - (z - 1.2) / 0.9))
        with at((0, -4.12, 12.62)):          # the board with the axle stands out in front of the cap
            slab([(1.24 * cos(q), 1.24 * sin(q)) for q in np.linspace(0, TAU, 44, endpoint=False)], 1.5, m2, bev=0.08); hoop_at((0, 0.0, 0), 0.92, 0.075, paint('#7f9fcb', rough=0.6)); icing([(-1.20, 0.36), (-0.80, 0.94), (0, 1.22), (0.80, 0.94), (1.20, 0.36)], -0.02, 1.4, 0.30, 8, lip=0.14, droop=0.06); tube([(0, 0.9, 0), (0, -0.62, 0.0)], 0.30, w, n=16, s=1); ball((0, -0.66, 0), 0.36, w, n=22, m=14)
        hub = spot((0, -4.85, 12.62))
        with at((0, -3.42, 0)): door(0, '#5b7fc0', w=1.15, h=2.2)
        r = lambda z: float(np.interp(z, (2.9, 6.2, 9.6, 11.2), (3.45, 2.95, 2.42, 2.22))) * cos(PI / 8)      # the wall leans back, and so do its windows
        for z, f in ((5.9, lambda: win(0, 0)), (8.9, lambda: shutters(0, 0, col='#7f9fcb'))):
            with at((0, -r(z) - 0.02, z), (-math.atan2(r(z - 1) - r(z + 1), 2), 0, 0)): f()
    return hub


def watertower(x, seed=7):
    """On long legs, so that nobody forgets it is up there."""
    w, w2 = wood('#b08468', rough=0.8, coat=0.0), wood('#8fb3c9', dark='#6a8fa8', rough=0.8, coat=0.0); g = metal('#9aa2b8'); R, z0, z1 = 2.75, 9.6, 14.6
    with at((x / 10, 3.2, 0)):
        L = [(sx * 2.7, sy * 2.2) for sx in (-1, 1) for sy in (-1, 1)]
        for a, b in L: tube([(a * 1.12, b * 1.12, 0), (a * 0.80, b * 0.80, z0)], 0.21, w, n=10, s=1)
        for z, k in ((3.2, 1.01), (6.5, 0.90)): tube([(-2.7 * k, -2.2 * k, z), (2.7 * k, -2.2 * k, z)], 0.13, w, n=8, s=1); heap(-2.7 * k, 2.7 * k, z + 0.10, -2.2 * k - 0.12, -2.2 * k + 0.1, 0.17, int(z), lip=0.05, droop=0.03, step=0.5)
        for a, b, c, d in ((-1, 0.2, 1, 3.1), (1, 0.2, -1, 3.1), (-1, 3.3, 1, 6.4), (1, 3.3, -1, 6.4), (-1, 6.6, 1, 9.4), (1, 6.6, -1, 9.4)): k0, k1 = lerp(1.12, 0.80, b / z0), lerp(1.12, 0.80, d / z0); tube([(a * 2.7 * k0, -2.2 * k0 - 0.05, b), (c * 2.7 * k1, -2.2 * k1 - 0.05, d)], 0.055, g, n=6, s=1)
        lathe([(0.0, z0 - 0.02), (R + 0.35, z0), (R + 0.38, z0 + 0.22), (R, z0 + 0.25)], w, n=36); n = 26; P, C = [], []
        for i in range(n): a = i / n * TAU; P.append((cos(a) * R, sin(a) * R, (z0 + z1) / 2 + 0.1, TAU * R / n * 0.97, 0.30, z1 - z0 - 0.1, 0, 0, a + PI / 2)); C.append(('#a3c4da', '#93b6cd', '#b1cfe2')[(i * 7) % 3])
        pieces(*CUBE, P, C, tinted(rough=0.8), bev=0.05)
        for z in (z0 + 0.8, z0 + 2.4, z0 + 4.0): tube([(cos(a) * (R + 0.18), sin(a) * (R + 0.18), z) for a in np.linspace(0, TAU, 50)], 0.075, g, n=7, raw=True)
        lathe([(R + 0.50, z1 - 0.05), (R + 0.52, z1 + 0.08), (0.12, z1 + 2.55), (0.0, z1 + 2.6)], tinted_(ROOF['brick'][0]), n=40); lathe([(R + 0.30, z1 + 0.20), (R + 0.42, z1 + 0.30), (R + 0.16, z1 + 0.62), (R * 0.55, z1 + 1.85), (0.30, z1 + 2.86), (0.0, z1 + 2.98)], snow(), n=48, s=4, wave=lambda a, z: (0.035 * np.sin(a * 5 + 1) + 0.022 * np.sin(a * 11)) * max(0, 1 - (z - z1) / 1.2))
        heart = [(0, -0.62), (0.62, 0.02), (0.60, 0.42), (0.30, 0.58), (0, 0.34), (-0.30, 0.58), (-0.60, 0.42), (-0.62, 0.02)]
        with at((0, -R - 0.36, z0 + 2.4)): slab(heart, 0.16, felt('#e8726a', scale=0.8), bev=0.05, s=5, y=0)
        for s in (-1, 1): tube([(1.75 + s * 0.24, -2.45, 0.0), (1.75 + s * 0.22, -R + 0.2 - 0.35, z1 - 1.0)], 0.05, g, n=6, s=1)
        for z in np.arange(0.6, z1 - 1.0, 0.55): t = z / (z1 - 1.0); y = lerp(-2.45, -R - 0.15, t); tube([(1.52, y, z), (1.98, y, z)], 0.04, g, n=5, s=1)


# ---------- trees, walls, ground ----------

def tree(x, h, seed, d=1.0, col='#a58696', k=1.0):
    """Bare, with snow on the upper side of everything."""
    r = random.Random(seed); T, S = [], []
    def grow(p, u, l, w, lev):
        n = 5; P = [p]; v = v3(*u)
        for i in range(n): v = unit(v + v3(r.uniform(-.16, .16), r.uniform(-.10, .10), 0.05)); P.append(P[-1] + v * l / n)
        T.append((P, w)); flat_ = abs(v[0]) > 0.35
        if lev and flat_: S.append(([q + v3(0, -0.02, w * 0.75) for q in P[1:]], w * 0.9))
        if lev >= 3: return
        for i in range(4 if lev == 0 else 3):
            t = (0.42 + 0.58 * (i + 1) / (4 if lev == 0 else 3)) * n; j = min(int(t), n - 1); q = P[j] + (P[j + 1] - P[j]) * (t - j); s = 1 if (i + lev) % 2 else -1; a = r.uniform(0.45, 0.95) * s; nv = v3(v[0] * cos(a) + v[2] * sin(a), v[1] + r.uniform(-.35, .35), -v[0] * sin(a) + v[2] * cos(a)); grow(q, nv, l * r.uniform(0.55, 0.72), w * 0.60, lev + 1)
    grow(v3(x / 10, d, -0.1), (r.uniform(-.06, .06), 0, 1), h / 10 * 0.50, 0.20 * k, 0); m = clay(col, rough=0.9, sss=0.0, scale=2.0)
    for P, w in T: tube(P, [w * 1.25, w, w * 0.55] if w > 0.1 else [w, w * 0.45], m, n=8, s=3)
    for P, w in S: tube(P, [w * 0.5, w, w * 0.5], snow(), n=7, s=3, flat=(1.0, 0.7))
    heap(x / 10 - 0.8 * k, x / 10 + 0.8 * k, 0.0, d - 0.7, d + 0.7, 0.35, seed, lip=0.3, droop=0.0, step=0.3)


def bush(x, z, d, r, seed, col='#7fa58a'):
    q = random.Random(seed); m = felt(col, scale=0.7)
    for i in range(4): a = q.uniform(-1, 1); ball((x / 10 + a * r * 0.9, d + q.uniform(-.2, .3), z + r * q.uniform(0.45, 0.75)), r * q.uniform(0.6, 0.85), m, n=20, m=14)
    ball((x / 10, d, z + r * 1.12), (r * 1.15, r * 0.9, r * 0.42), snow(), n=26, m=14); ball((x / 10 - r * 0.75, d - 0.1, z + r * 0.92), (r * 0.6, r * 0.6, r * 0.3), snow(), n=20, m=12)


def gardenwall(x0, x1, seed, h=1.9, d=0.0):
    """Field stones and a good deal of snow."""
    r = random.Random(seed); P, C = [], []; z = 0.0; j = 0; cols = ('#cbbfc9', '#b9adba', '#d8ccd0', '#c4b2b4', '#aeb0c4')
    box(((x0 + x1) / 2, d + 0.55, h / 2 - 0.05), (x1 - x0, 0.8, h - 0.1), tinted_('#9f96a8'), bev=0.03)
    while z < h - 0.2:
        a = 0.52 * r.uniform(0.9, 1.1); x = x0 - r.uniform(0, 0.8)
        while x < x1: w = r.uniform(0.75, 1.35); P.append((x + w / 2, d + 0.18 + r.uniform(-.04, .04), z + a / 2, w - 0.08, 0.5, a - 0.07, r.uniform(-.04, .04), r.uniform(-.04, .04), 0)); C.append(r.choice(cols)); x += w
        z += a; j += 1
    pieces(*CUBE, P, C, tinted(), bev=0.12); box(((x0 + x1) / 2, d + 0.45, h + 0.02), (x1 - x0, 1.15, 0.22), tinted_('#d8ccd0'), bev=0.06); heap(x0, x1, h + 0.12, d - 0.10, d + 1.0, 0.52, seed + 1, lip=0.22, droop=0.14, step=0.4)


def ends():
    """The same bit of wall at either end of either strip: this is where they meet."""
    for x in (0, 120):
        with at((x, 0, 0)): gardenwall(-6.2, 6.2, 77); bush(-27, 1.35, 1.9, 1.25, 5); bush(23, 1.25, 2.0, 1.05, 6, '#8fb392'); bush(38, 1.0, 1.8, 0.95, 9)


def peeping(x, d=1.9):
    """A snowman who would like to know what goes on in the street."""
    with at((x / 10, d, 0), (0, 0.05, 0)):
        c = clay('#4a4766', rough=0.6, sss=0); ball((0, 0, 0.9), (1.10, 1.0, 1.0), snow()); ball((0, 0, 2.30), (0.84, 0.78, 0.76), snow()); ball((0, -0.06, 3.42), (0.62, 0.60, 0.58), snow(), n=32, m=20)
        for s in (-1, 1): ball((s * 0.20, -0.62, 3.54), (0.075, 0.05, 0.085), c, n=12, m=8)
        for i in range(5): a = -0.62 + i * 0.31; ball((sin(a) * 0.33, -0.62 + abs(a) * 0.08, 3.36 - cos(a) * 0.17), 0.036, c, n=8, m=6)
        tube([(0, -0.55, 3.42), (0.05, -0.85, 3.40), (0.13, -1.12, 3.36)], [0.10, 0.07, 0.02], clay('#ee9a50', sss=0), n=10); w = yarn('#e8726a', twist=3)
        tube([(cos(a) * 0.56, sin(a) * 0.54, 2.92 + 0.05 * sin(a * 2)) for a in np.linspace(0, TAU, 40)], 0.15, w, n=10, raw=True); tube([(0.28, -0.52, 2.90), (0.38, -0.72, 2.62), (0.36, -0.80, 2.20)], 0.13, w, n=10, flat=(1.2, 0.7))
        lathe([(0.66, 3.66), (0.68, 3.78), (0.62, 3.90), (0.60, 4.05), (0.48, 4.36), (0.24, 4.56), (0.0, 4.62)], felt('#6f93cf', scale=0.8), n=30, s=3); hoop_z(0.62, 0.10, 3.74, felt('#fff0dc', scale=0.8)); ball((0, 0, 4.70), 0.17, felt('#fff0dc', scale=0.8), n=16, m=12)


def hoop_z(R, r, z, mat):
    with at((0, 0, z)): hoop(R, r, mat, m=26, axis='z', n=9)


def distant(x, d, h, seed):
    """A fir on the field behind."""
    firtree((x / 10, d, 0.0), h, seed, col=[pale(c, 0.30) for c in ('#5f9a78', '#6faa86', '#528c6c')])


def snowground(seed, back):
    """Snow in front of the doors, and rising behind the houses to where the far row stands. back(x): how deep it goes there."""
    q = TAU / 120; X, V = np.meshgrid(np.arange(-3, 123.01, 0.5), np.linspace(0, 1, 46)); B = np.array([back(x) for x in X[0]]); Y = -7.0 + V * (B[None] + 7.0); N = 0.10 * np.sin(X * q * 13 + 1) * np.sin(Y * 0.7 + X * q * 5) + 0.06 * np.sin(X * q * 31 + 2 + Y * 0.9) + 0.05 * np.sin(X * q * 53 + seed * 0); L_ = np.array([ease((x - 1.5) / 17) * ease((118.5 - x) / 17) for x in X[0]])[None]; Z = N * np.clip((-Y + 0.5) / 2, 0.25, 1) + np.clip((Y - 5) / 9, 0, 1) ** 1.5 * 1.6 * L_ - 0.02; Z = np.where(V > 0.985, -1.5, Z); F, _ = grid(X.shape[0], X.shape[1], False); mk(np.stack([X, Y, Z], 2).reshape(-1, 3), F, snow())


def far(L, seed, d=14.0):
    """The row behind: the same houses, in the mist. L: [(x, w, h, wall, roof, kind, windows), ...]"""
    r = random.Random(seed)
    for i, (x, w, h, wc, rc, kind, wins) in enumerate(L):
        W, H = w / 10, (h / 10 - d * ST) / CT; e = H * r.uniform(0.58, 0.70); a, b = WALL[wc]; m = wall(pale(a), pale(b)); rf = [pale(c, 0.42) for c in ROOF[rc]]; D = 5.0
        with bent(crooked(x, w, H, seed * 31 + i, 0.03)), at((x / 10, d, 0.6)):
            H -= 0.6; e -= 0.6
            if kind == 'gable':
                k = (H - 0.4 - e) / (W / 2); body([(0, -1), (W, -1), (W, e), (W / 2, H - 0.4), (0, e)], D, m)
                for s in (-1, 1): p, q = (W / 2 + s * (W / 2 + 0.3), e - 0.3 * k), (W / 2, H - 0.38); slab([p, q, (q[0], q[1] + 0.22), (p[0] + s * 0.05, p[1] + 0.2)], D + 0.4, tinted_(rf[0]), bev=0.04, y=-0.32)
                icing([(-0.34, e - 0.3 * k + 0.2), (W * 0.24, lerp(e, H - 0.4, 0.48) + 0.2), (W * 0.45, lerp(e, H - 0.4, 0.9) + 0.22), (W / 2, H - 0.17), (W * 0.55, lerp(e, H - 0.4, 0.9) + 0.22), (W * 0.76, lerp(e, H - 0.4, 0.48) + 0.2), (W + 0.34, e - 0.3 * k + 0.2)], -0.3, D, 0.46, i + seed)
            elif kind == 'side':
                y1 = 2.4; z1 = H - y1 * ST / CT - 0.4; body([(0, -1), (W, -1), (W, e + 0.2), (0, e + 0.2)], D, m); slope(-0.35, W + 0.35, -0.2, W + 0.2, e, z1, -0.5, y1, rf, i + seed, bare=0.28); icing([(-0.25, z1 - 0.08), (W / 2, z1 + 0.03), (W + 0.25, z1 - 0.08)], y1 - 0.2, y1 + 0.5, 0.42, i, lip=0.3, droop=0.0)
            else:
                y1 = W / 2; z1 = H - y1 * ST / CT - 0.2; body([(0, -1), (W, -1), (W, e + 0.2), (0, e + 0.2)], W, m); slope(-0.35, W + 0.35, W / 2 - 0.08, W / 2 + 0.08, e, z1, -0.45, y1, rf, i + seed, bare=0.3, side=0.05); ball((W / 2, y1, z1), (0.24, 0.24, 0.3), snow(), n=14, m=10)
            for y, u, *c in wins:
                z = (-y / 10 - d * ST) / CT - 0.6
                if c: shutters(u * W, z, 0.0, c[0], far=0.42)
                else: win(u * W, z, 0.0, far=0.42)
            if r.random() < 0.6 and kind != 'spire': chimney(W * r.choice((0.22, 0.78)), lerp(e, H, 0.45), 2.0, w=0.8, h=1.5, seed=i, col=[pale(c, 0.4) for c in ('#c9705c', '#b8604e', '#d5846e')])


def washing(x0, z0, x1, z1, d, seed=1):
    """Somebody's Tuesday, frozen stiff."""
    t = np.linspace(0, 1, 30); P = np.stack([x0 + (x1 - x0) * t, 0 * t + d, z0 + (z1 - z0) * t - 0.9 * 4 * t * (1 - t) * 0.5], 1); tube(P, 0.035, yarn('#e8dcc8'), n=6, raw=True); at_ = lambda u: v3(*[np.interp(u, t, P[:, i]) for i in range(3)])
    shirt = [(-0.28, 0), (-0.62, -0.16), (-0.52, -0.46), (-0.30, -0.36), (-0.30, -1.0), (0.30, -1.0), (0.30, -0.36), (0.52, -0.46), (0.62, -0.16), (0.28, 0)]; sock = [(-0.14, 0), (0.14, 0), (0.14, -0.55), (0.42, -0.72), (0.36, -0.90), (-0.10, -0.86), (-0.16, -0.6)]; pants = [(-0.34, 0), (0.34, 0), (0.38, -1.0), (0.08, -1.0), (0.0, -0.45), (-0.08, -1.0), (-0.38, -1.0)]
    for u, S_, c, k, y in ((0.20, shirt, '#e8726a', 0.9, -0.05), (0.42, sock, '#f4c65c', 0.9, -0.18), (0.53, sock, '#f4c65c', 0.9, -0.05), (0.76, pants, '#6f93cf', 0.9, -0.18)):  # they overlap: never two in one plane
        p = at_(u)
        with at(p, (0, random.Random(int(u * 100) + seed).uniform(-.08, .08), 0)): slab([(a * k, b * k) for a, b in S_], 0.10, felt(c, scale=0.8), bev=0.03, y=y)


# ---------- the strips ----------

def number(p):
    """The windows from left to right."""
    q = sorted(WINDOWS); WINDOWS.clear(); p.update({f'w{i}': w for i, w in enumerate(q)}); return p


def cat(p, k=1.0, col='#6a5a80'):
    """She was here first."""
    m, c = felt(col, scale=0.8), felt('#fff3e2', scale=0.8)
    with at(p, (0, 0, 0.35), k):
        ball((0, 0, 0.34), (0.27, 0.32, 0.38), m, n=20, m=14); ball((0, -0.24, 0.32), (0.15, 0.12, 0.22), c, n=14, m=10); ball((0, -0.10, 0.82), (0.27, 0.24, 0.23), m, n=20, m=14); tube([(0.18, 0.18, 0.08), (0.50, 0.10, 0.02), (0.62, -0.10, -0.22), (0.52, -0.16, -0.48)], [0.08, 0.075, 0.06], m, n=8)
        for s in (-1, 1): slab([(s * 0.05, 0.96), (s * 0.25, 0.92), (s * 0.20, 1.22)], 0.10, m, bev=0.02, y=-0.14); ball((s * 0.10, -0.32, 0.84), (0.035, 0.02, 0.04), gloss('#ffe08a'), n=8, m=6)


def town_a():
    WINDOWS.clear(); snowground(1, lambda x: 16.5)
    far([(92, 62, 142, 'lilac', 'slate', 'gable', [(-104, 0.52)]), (152, 58, 118, 'ochre', 'brick', 'side', []), (228, 60, 168, 'cream', 'plum', 'spire', []), (300, 70, 176, 'sage', 'teal', 'gable', [(-137, 0.5, '#5f8fa8')]), (374, 52, 104, 'rose', 'brown', 'side', []), (470, 66, 136, 'blue', 'slate', 'gable', [(-107, 0.5)]), (548, 58, 160, 'ochre', 'moss', 'spire', [(-86, 0.40, '#6f9a7a')]), (652, 64, 158, 'rose', 'plum', 'gable', [(-119, 0.46)]), (716, 60, 138, 'sage', 'teal', 'side', []), (822, 60, 164, 'lilac', 'slate', 'spire', []), (890, 66, 148, 'cream', 'brick', 'gable', [(-110, 0.60)]), (1006, 62, 156, 'mint', 'plum', 'gable', [(-119, 0.5)]), (1070, 40, 112, 'ochre', 'brown', 'side', [])], 11)
    def a1(W, H, e, k): chimney(W * 0.24, H - 1.9, 2.0, seed=2); door(W * 0.50, '#c9705c', wreath=True)
    sided(68, 84, 80, 'sage', 'teal', [(2.25, [0.19, 0.81])], 21, zw=0.46, extra=a1, shut='#5f9a8f', dorm=[(0.66, 1.28)])
    def a2(W, H, e, k): chimney(W * 0.80, H - 3.9, 1.5, seed=4, h=2.2); door(W * 0.30, '#f0c05c'); star3((W / 2, -0.10, H - 2.35), 0.42, white())
    gabled(174, 60, 172, 'blue', 'plum', [(4.7, [0.27], [0.73], '#c9705c'), (7.7, [0.27, 0.73]), (10.7, [0.5])], 22, zw=0.60, extra=a2)
    def a3(W, H, e, k): door(W * 0.5, '#6f93cf', wreath=True); band(0, W, 3.35)
    stepped(240, 90, 124, 'ochre', 'brick', [(1.95, [], [0.17, 0.83]), (5.1, [0.2, 0.5, 0.8]), (8.3, [0.5])], 23, extra=a3, shut='#b8604e')
    def a4(W, H, e, k): door(W * 0.5, '#5f9a8f')
    spired(336, 54, 158, 'lilac', 'slate', [(4.4, [0.5]), (7.4, [0.5])], 24, extra=a4, kind='boards')
    pts = church(404); tree(578, 92, 5, d=1.2)
    def a5(W, H, e, k): door(W * 0.72, '#4f7f9a', wreath=True); band(0, W, 3.3)
    belled(596, 64, 178, 'brick', 'brick', [(1.9, [], [0.27], '#5f8fa8'), (5.0, [0.27, 0.73]), (8.2, [0.73], [0.27], '#5f8fa8'), (11.6, [0.5])], 25, extra=a5, kind='bricks')
    def a6(W, H, e, k): chimney(W * 0.47, H - 1.7, 2.1, seed=7, pots=2, w=1.1); door(W * 0.5, '#8a6fae'); cat((W * 0.86, 2.2, H - 0.62), 1.15)
    sided(664, 96, 96, 'cream', 'moss', [(2.35, [], [0.18, 0.82])], 26, zw=0.48, extra=a6, shut='#8aa26e', dorm=[(0.27, 1.42), (0.68, 1.42)])
    def a7(W, H, e, k): door(W * 0.68, '#e8726a'); chimney(W * 0.20, H - 3.6, 1.6, seed=9, h=2.0)
    gabled(766, 60, 160, 'mint', 'slate', [(4.6, [0.72], [0.28], '#f0c05c'), (7.6, [0.28, 0.72]), (10.3, [0.5])], 27, zw=0.62, extra=a7, kind='boards')
    def a8(W, H, e, k): timbers([(0.1, 3.2, W - 0.1, 3.2), (0.1, 6.3, W - 0.1, 6.3), (0.12, 0, 0.12, e), (W - 0.12, 0, W - 0.12, e), (W * 0.5, 3.2, W * 0.5, 6.3), (0.2, 3.3, W * 0.17, 6.2), (W - 0.2, 3.3, W * 0.83, 6.2), (W * 0.22, 6.4, W * 0.36, 8.6), (W * 0.78, 6.4, W * 0.64, 8.6)]); door(W * 0.5, '#5f8fa8', wreath=True)
    gabled(830, 88, 132, 'cream', 'brown', [(1.85, [], [0.19, 0.81], '#c9705c'), (4.8, [0.30, 0.70]), (8.0, [0.5])], 28, zw=0.52, extra=a8); tree(934, 84, 8, d=1.4)
    def a9(W, H, e, k): door(W * 0.5, '#f0c05c'); band(0, W, 3.4)
    spired(950, 56, 178, 'blue', 'teal', [(4.9, [0.5]), (8.0, [0.5])], 29, extra=a9, zw=0.62)
    def a10(W, H, e, k): chimney(W * 0.80, H - 2.0, 2.0, seed=12); door(W * 0.5, '#6f9a7a')
    sided(1012, 76, 102, 'rose', 'plum', [(2.5, [0.20, 0.80])], 30, zw=0.50, extra=a10, shut='#a57aa8', dorm=[(0.5, 1.4)]); tree(1112, 70, 12, d=1.3, k=0.9)
    distant(35, 11.0, 3.4, 1); distant(47, 12.6, 2.5, 2); distant(1158, 11.5, 2.9, 3); ends(); return number(pts)


def town_b():
    WINDOWS.clear(); snowground(2, lambda x: 16.5)
    far([(96, 56, 124, 'sage', 'moss', 'side', []), (156, 62, 160, 'ochre', 'brown', 'gable', [(-118, 0.5)]), (226, 64, 136, 'lilac', 'plum', 'gable', []), (300, 56, 126, 'cream', 'slate', 'side', []), (372, 60, 170, 'blue', 'teal', 'spire', []), (446, 62, 150, 'rose', 'brick', 'gable', []), (540, 62, 164, 'mint', 'slate', 'gable', [(-122, 0.62)]), (606, 52, 102, 'cream', 'moss', 'side', []), (672, 58, 92, 'lilac', 'plum', 'side', []), (742, 52, 104, 'ochre', 'brick', 'side', [(-60, 0.36, '#c9705c')]), (828, 60, 166, 'blue', 'slate', 'spire', []), (898, 62, 156, 'sage', 'teal', 'gable', [(-127, 0.46)]), (994, 60, 150, 'cream', 'brown', 'gable', [(-114, 0.58)]), (1062, 48, 116, 'rose', 'plum', 'side', [])], 12)
    def b1(W, H, e, k): door(W * 0.32, '#5f8fa8', wreath=True); chimney(W * 0.80, H - 3.7, 1.5, seed=3, h=2.0)
    gabled(70, 58, 150, 'rose', 'slate', [(4.5, [0.28, 0.72]), (7.4, [0.28], [0.72], '#7f9fcb'), (9.9, [0.5])], 41, zw=0.60, extra=b1)
    def b2(W, H, e, k): door(W * 0.5, '#f0c05c'); chimney(W * 0.5, H - 1.7, 2.1, seed=5, pots=2, w=1.1)
    sided(136, 94, 92, 'blue', 'brick', [(2.3, [], [0.18, 0.82])], 42, zw=0.47, extra=b2, shut='#c9705c', dorm=[(0.27, 1.38), (0.73, 1.38)]); washing(23.2, 6.0, 26.0, 6.3, 0.6); watertower(286)
    def b3(W, H, e, k): door(W * 0.70, '#8a6fae', wreath=True); band(0, W, 3.3)
    belled(326, 64, 162, 'ochre', 'brown', [(1.9, [], [0.27], '#6f9a7a'), (4.9, [0.27, 0.73]), (7.9, [0.27], [0.73], '#6f9a7a'), (10.7, [0.5])], 43, extra=b3)
    def b4(W, H, e, k): door(W * 0.5, '#5f9a8f'); band(0, W, 3.3)
    stepped(396, 84, 122, 'brick', 'brick', [(1.9, [], [0.17, 0.83], '#f0c98a'), (5.0, [0.26, 0.74]), (8.1, [0.5])], 44, extra=b4, kind='bricks')
    def b5(W, H, e, k): door(W * 0.5, '#e8726a', wreath=True); band(0, W, 3.5)
    spired(486, 54, 182, 'sage', 'plum', [(5.0, [0.5]), (8.2, [0.5])], 45, extra=b5, zw=0.62, kind='boards')
    def b6(W, H, e, k): chimney(W * 0.18, H - 1.8, 2.0, seed=8); door(W * 0.5, '#5b7fc0')
    sided(546, 86, 98, 'lilac', 'teal', [(2.4, [0.19, 0.81])], 46, zw=0.50, extra=b6, shut='#8a6fae', dorm=[(0.54, 1.42)]); hub = windmill(702); tree(766, 88, 18, d=1.0)
    def b7(W, H, e, k): timbers([(0.1, 3.3, W - 0.1, 3.3), (0.1, 6.5, W - 0.1, 6.5), (0.12, 0, 0.12, e), (W - 0.12, 0, W - 0.12, e), (W * 0.5, 3.3, W * 0.5, 6.5), (0.15, 6.6, W * 0.20, 9.4), (W - 0.15, 6.6, W * 0.80, 9.4), (0.1, 9.45, W - 0.1, 9.45)]); door(W * 0.34, '#c9705c', wreath=True); chimney(W * 0.80, H - 3.6, 1.5, seed=13, h=1.9)
    gabled(784, 62, 156, 'cream', 'brick', [(4.95, [0.27, 0.73]), (8.0, [0.5]), (10.9, [0.5])], 47, zw=0.60, extra=b7)
    def b8(W, H, e, k): door(W * 0.5, '#6f93cf'); band(0, W, 3.35)
    stepped(852, 92, 114, 'mint', 'slate', [(1.95, [], [0.17, 0.83]), (5.1, [0.24, 0.76]), (7.7, [0.5])], 48, extra=b8, shut='#5f8f9a', steps=3)
    def b9(W, H, e, k): door(W * 0.30, '#6f9a7a', wreath=True); band(0, W, 3.4)
    belled(950, 58, 178, 'blue', 'slate', [(1.9, [], [0.74], '#f0c05c'), (5.1, [0.27, 0.73]), (8.4, [0.73], [0.27], '#f0c05c'), (11.7, [0.5])], 49, extra=b9)
    def b10(W, H, e, k): chimney(W * 0.22, H - 1.8, 2.0, seed=15); door(W * 0.5, '#c9705c')
    sided(1014, 80, 84, 'ochre', 'moss', [(2.2, [0.19, 0.81])], 50, zw=0.47, extra=b10, shut='#8aa26e', dorm=[(0.64, 1.3)]); tree(1114, 74, 21, d=1.3, k=0.9)
    peeping(51); distant(25, 12.0, 2.9, 4); distant(1148, 12.5, 2.5, 5); distant(1161, 11.0, 3.5, 6); ends(); return number({'mill': hub})


# ---------- what turns, and what rings ----------

def mill_sails():
    """Four arms, patched canvas. They turn round (0, 0)."""
    w, c = wood('#b98a68', rough=0.7), ('#fff4e0', '#f6dcd6', '#fff4e0', '#dbe6f4'); n = 9
    for i in range(4):
        with at((0, 0, 0), (0, i * PI / 2 + 0.12, 0)):
            tube([(0, 0, 0), (0, 0, 3.66)], [0.16, 0.10], w, n=10, s=2); X, Z = np.meshgrid(np.linspace(0.12, 1.12, 9), np.linspace(1.0, 3.56, 20)); D = -0.02 - 0.10 * np.sin((X - 0.12) / 1.0 * PI) * (0.7 + 0.3 * np.sin(Z * 2.2)); F, _ = grid(20, 9, False); o = mk(np.stack([X, D, Z], 2).reshape(-1, 3), F, cloth(c[i], uv=False, weave=40)); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = 0.05
            for z in np.linspace(0.98, 3.58, n - 3): tube([(-0.06, -0.10, z), (1.18, -0.10, z)], 0.042, w, n=7, s=1)
            for x in (1.18, 0.62): tube([(x, -0.12, 0.92), (x, -0.12, 3.64)], 0.045, w, n=7, s=1)
            tube([(-0.30, -0.04, 1.2), (-0.30, -0.04, 3.4)], 0.035, w, n=6, s=1)
            for z in (1.3, 2.3, 3.3): tube([(-0.32, -0.04, z), (0, -0.04, z)], 0.035, w, n=6, s=1)
    ball((0, -0.16, 0), (0.36, 0.26, 0.36), paint('#e8726a', rough=0.45, coat=0.3), n=28, m=18); ball((0, -0.40, 0), 0.12, metal('#f0c868'), n=16, m=10)


def church_bell():
    """It hangs from (0, 0)."""
    m = metal('#f2c65e', rough=0.3); n = Nodes('bell'); a = n.noise(n.loc(), 5, 4, 0.6); n.set(color=n.blend(0.25, lin('#f7cd6c'), n.ramp(a, [(0.3, '#a5754a'), (0.65, '#ffffff')]), 'MULTIPLY'), metal=0.6, rough=0.28, spec=0.7, coat=0.4, coatr=0.1, normal=n.bump(a, 0.02, 0.25)); m = n.m
    with at((0, 0, 0)): hoop_at((0, 0, -0.14), 0.12, 0.045, m)
    with at((0, 0, -0.24)): lathe([(0.0, 0.02), (0.14, 0.0), (0.26, -0.08), (0.32, -0.24), (0.345, -0.48), (0.40, -0.68), (0.52, -0.84), (0.60, -0.92), (0.585, -0.97), (0.50, -0.95), (0.40, -0.80), (0.0, -0.60)], m, n=48, s=4)
    for z, r in ((-0.52, 0.328), (-1.02, 0.448)): tube([(cos(q) * r, sin(q) * r, z) for q in np.linspace(0, TAU, 44)], 0.022, m, n=7, raw=True)
    tube([(0, 0, -0.7), (0, -0.02, -1.28)], 0.04, m, n=8, s=1); ball((0, -0.02, -1.33), 0.14, clay('#c98560', sss=0), n=20, m=14)


# ---------- the hills in front ----------

def firtree(p, h, seed, col=('#5f9a78', '#6faa86', '#528c6c')):
    """Three or four felt skirts, one on top of the other, and snow on every hem."""
    r = random.Random(seed); n = 4 if h > 3.4 else 3; w = h * 0.30
    with at(p, (r.uniform(-.03, .03), r.uniform(-.06, .06), r.uniform(0, 6))):
        tube([(0, 0, -0.4), (0, 0, h * 0.3)], 0.10 + h * 0.018, clay('#a57f6c', rough=0.9, sss=0), n=10, s=1)
        for i in range(n):
            t = i / n; z0 = h * (0.14 + 0.72 * t); R = w * (1 - t) ** 0.85 + 0.12; H = h * 0.40 * (1 - 0.25 * t); k = 9 - i; ph = r.uniform(0, 6); wv = lambda a, z, z0=z0, H=H, k=k, ph=ph: 0.13 * np.abs(np.sin(a * k / 2 + ph)) * max(0, 1 - (z - z0) / (H * 0.45)) - 0.03
            lathe([(0.0, z0 + 0.14 * H), (R * 0.80, z0 + 0.03 * H), (R, z0), (R * 0.93, z0 + 0.12 * H), (R * 0.52, z0 + 0.52 * H), (0.05, z0 + H)], felt(col[(i + seed) % 3], scale=0.8), n=44, s=3, wave=wv)
            s = lambda a, z, z0=z0, H=H, k=k, ph=ph: 0.13 * np.abs(np.sin(a * k / 2 + ph)) * max(0, 1 - (z - z0) / (H * 0.45)) + 0.05 * np.sin(a * 5 + ph)
            lathe([(R * 0.66, z0 + 0.36 * H), (R * 0.80, z0 + 0.25 * H), (R * 0.77, z0 + 0.37 * H), (R * 0.56, z0 + 0.56 * H), (R * 0.30, z0 + 0.82 * H), (0.04, z0 + 1.08 * H)], snow(), n=44, s=3, wave=s)
        ball((0, 0, h * 1.0), 0.13, snow(), n=12, m=8)


@cached
def drift():
    """Snow that is told by the mesh where its shadows are blue."""
    n = Nodes('drift'); L = n.loc(); a, b, c = n.noise(L, 1.5, 3, 0.55), n.noise(L, 11, 5, 0.7), n.noise(L, 70, 2, 0.6); k = n.blend(n.m1('MULTIPLY', a, 0.5), (0.93, 0.95, 1.0, 1), (0.80, 0.87, 1.0, 1))
    n.set(color=n.blend(1.0, k, n.add('Attribute', attribute_name='Col').outputs['Color'], 'MULTIPLY'), rough=0.62, sss=0.25, sssr=(0.35, 0.55, 1.0), ssss=0.3, spec=0.3, normal=n.bump(c, 0.02, 0.5, n.bump(b, 0.07, 0.5, n.bump(a, 0.25, 0.4)))); return n.m


def hill(seed, humps, folds, firs, posts, track, sledge=None):
    """Snow in soft folds. The top line is the same at both ends: y = -22, level.
    humps: (x, width, height) of the far edge; folds: (x, depth, width, height, slant), one little hill in front of the other."""
    q = TAU / 120; ez = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); edge = lambda x: ez(x / 11) * ez((120 - x) / 11)
    X, Y = np.meshgrid(np.arange(-3, 123.01, 0.14), np.linspace(-16.0, 9.0, 180)); E_ = edge(X); TP = 0.2 + E_ * sum(h * np.exp(-((X - c) / w) ** 2) for c, w, h in humps)
    Z = TP * ez((Y + 15) / 17.0) / CT + 0.18 * np.sin(X * q * 9 + 1 + Y * 0.2) * np.sin(Y * 0.42 + 1) + 0.08 * np.sin(X * q * 21 + Y * 0.5) - np.clip((Y - 3) / 6, 0, 1) ** 2 * 5.0; B = np.zeros_like(Z)
    for c, y0, w, h, sl in folds:
        T = Y - y0 - sl * (X - c); k = np.exp(-((X - c) / w) ** 2) * E_; Z += h * k * np.where(T < 0, ez((T + 7.5) / 7.5), 1 - ez(T / 3.0)); B += 0.75 * k * np.exp(-((T - 3.0) / 1.7) ** 2)
    if track:           # somebody has come down here on a sledge, and gone up again on foot
        C = spline([(a, b, 0) for a, b in track], 40); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); S = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; near = lambda L: np.min([np.hypot(X - a, Y - b) for a, b in L], axis=0)
        for s in (-1, 1): m = near((C[:, :2] + N * 0.42 * s)[::2]); Z += -0.34 * np.exp(-(m / 0.24) ** 2) + 0.12 * np.exp(-((m - 0.48) / 0.18) ** 2); B += 0.9 * np.exp(-(m / 0.25) ** 2)
        side = 1 if N[len(N) // 2, 1] > 0 else -1; F_ = []
        for i, a in enumerate(np.arange(1.0, S[-1] - 1.5, 0.95)): j = np.searchsorted(S, a); F_.append(C[j, :2] + N[j] * side * (1.65 + (0.20 if i % 2 else -0.20) + 0.12 * sin(a * 0.9)))
        m = near(F_); Z -= 0.24 * np.exp(-(m / 0.21) ** 2); B += 0.75 * np.exp(-(m / 0.23) ** 2)
    ground = lambda x, y: float(Z[np.argmin(np.abs(Y[:, 0] - y)), np.argmin(np.abs(X[0] - x))])
    for x, y, h in firs: B += 0.45 * np.exp(-(np.hypot((X - x - 0.25) / (h * 0.34), (Y - y) / (h * 0.45))) ** 2)
    c = np.clip(B, 0, 1)[..., None] * (np.array([0.62, 0.72, 0.95]) - 1) + 1; F, _ = grid(X.shape[0], X.shape[1], False); mk(np.stack([X, Y, Z], 2).reshape(-1, 3), F, drift(), col=np.concatenate([c, np.ones(c.shape[:2] + (1,))], 2).reshape(-1, 4))
    for i, (x, y, h) in enumerate(firs): firtree((x, y, ground(x, y) - 0.1), h, seed * 10 + i)
    w = wood('#b98f76', rough=0.9, coat=0.0); r = random.Random(seed); prev = None
    for x, y in posts:
        z = ground(x, y); h = 1.25 + r.uniform(-.1, .1); a = r.uniform(-.08, .08); tube([(x, y, z - 0.3), (x + a, y, z + h)], 0.14, w, n=9, s=1); ball((x + a, y, z + h + 0.06), (0.24, 0.24, 0.17), snow(), n=14, m=9); now = v3(x + a * 0.8, y - 0.08, z + h)
        if prev is not None:
            for k in (0.28, 0.72): p, e = prev - v3(0, 0, k), now - v3(0, 0, k); tube([p, (p + e) / 2 - v3(0, 0, 0.05), e], 0.085, w, n=7, s=3); tube([p + v3(0, 0, 0.10), (p + e) / 2 + v3(0, 0, 0.05), e + v3(0, 0, 0.10)], 0.075, snow(), n=7, s=3, flat=(1, 0.7))
        prev = now
    if sledge: x, y, a = sledge; sled((x, y, ground(x, y) + 0.10), a)


def sled(p, a):
    """Red, small, and not at all tired."""
    m, w = paint('#e2574a', rough=0.45, coat=0.3), wood('#e3b67c')
    with at(p, (0, 0, a), 1.35):
        for s in (-1, 1): tube([(-0.85, s * 0.30, 0.06), (0.55, s * 0.30, 0.05), (0.92, s * 0.30, 0.22), (0.80, s * 0.30, 0.46), (0.60, s * 0.30, 0.40)], 0.055, m, n=8); tube([(-0.55, s * 0.30, 0.05), (-0.55, s * 0.26, 0.40)], 0.05, m, n=7, s=1); tube([(0.35, s * 0.30, 0.05), (0.35, s * 0.26, 0.40)], 0.05, m, n=7, s=1)
        for y in (-0.24, 0.0, 0.24): box((-0.08, y, 0.44), (1.5, 0.20, 0.08), w, bev=0.03)
        tube([(0.80, -0.28, 0.46), (1.25, -0.30, 0.20), (1.60, 0.0, 0.06), (1.25, 0.30, 0.20), (0.80, 0.28, 0.46)], 0.03, yarn('#fff0cf'), n=6); heap(-0.75, 0.3, 0.48, -0.30, 0.28, 0.16, 3, lip=0.05, droop=0.03, step=0.2)


def hill_a():
    hill(1, [(28, 15, 1.1), (66, 17, 1.7), (99, 11, 0.8)], [(22, -6.0, 13, 1.3, 0.05), (52, -9.5, 15, 1.2, -0.06), (103, -5.0, 11, 1.1, -0.04)], [(17.5, 0.5, 3.6), (20.5, -1.2, 2.7), (23.2, 0.8, 3.0), (83.0, 0.4, 3.9), (86.2, -1.4, 2.9), (106, 0.2, 2.6)], [(33 + i * 2.7, -4.6 + 0.9 * sin(i * 0.8)) for i in range(9)], [(66, 1.5), (67.5, -2.0), (72, -5.6), (79, -8.0), (88, -9.6), (96, -10.3)], (97.6, -10.4, -0.10))


def hill_b():
    hill(2, [(22, 12, 0.8), (52, 14, 1.4), (90, 17, 1.6)], [(66, -8.0, 14, 1.3, -0.05), (30, -8.5, 12, 1.0, 0.05), (98, -10.0, 13, 1.2, 0.06)], [(33.0, 0.6, 3.2), (36.0, -1.0, 2.5), (68.0, 0.4, 3.7), (71.0, -1.5, 3.0), (74.0, 0.7, 2.6), (108.0, 0.0, 2.8), (14.0, -2.0, 2.4)], [(82 + i * 2.7, -5.4 + 1.0 * sin(i * 0.7 + 1)) for i in range(8)], [(51, 1.5), (49, -2.0), (44, -4.6), (37, -6.6), (29, -9.6), (19, -14.5)])


SPRITES = {
    'town-a': dict(box=(0, -230, 1200, 10), make=town_a, ppu=2.5), 'town-b': dict(box=(0, -230, 1200, 10), make=town_b, ppu=2.5),
    'mill-sails': dict(box=(-40, -40, 40, 40), make=mill_sails, ppu=5), 'church-bell': dict(box=(-8, -2, 8, 16), make=church_bell, ppu=10),
    'hill-a': dict(box=(0, -60, 1200, 30), make=hill_a, ppu=2), 'hill-b': dict(box=(0, -60, 1200, 30), make=hill_b, ppu=2)}
