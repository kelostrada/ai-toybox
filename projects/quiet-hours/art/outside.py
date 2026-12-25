"""The house and its street.   ./blender.sh outside.py wide|tall [--part all|spill:<id>|lamp|...] [--crop x0,y0,x1,y1] [--ppu N] [--spp N] [--out file.png]"""
import sys, os, time
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import kit
from outdoor import *

STONE = ('#d9b3a0', '#d4ab98', '#d1a797', '#dcb7a5', '#cfa494')
SLATE = ('#5f938a', '#6b9f95', '#77aca1', '#558880', '#83b3a6')
GREEN, GREEN2 = '#3f7068', '#2c544f'


def absbox(x0, y0, x1, y1, d0, d1, mat, bev=0.0, **k):
    """slab_at, but its texture runs on into its neighbours."""
    a, b = E(x0, y1, d0), E(x1, y0, d0); X0, X1, Z0, Z1 = a[0], b[0], a[2], b[2]
    V = [(X0, d0, Z0), (X1, d0, Z0), (X1, d1, Z0), (X0, d1, Z0), (X0, d0, Z1), (X1, d0, Z1), (X1, d1, Z1), (X0, d1, Z1)]
    return mk(V, CUBE[1], mat, bev=bev, smooth=bool(bev), **k)


def wallmat(patches, hexs=('#f3bda3', '#e2a189')):
    """Stucco that has come away in places. Patches: (x, z, rx, rz) in the room of the scene."""
    n = Nodes('wall'); L = n.loc(); sp = n.add('SeparateXYZ', {0: L}); X, Z = sp.outputs[0], sp.outputs[2]
    a = n.noise(L, 0.11, 4, 0.6); b = n.noise(L, 1.6, 5, 0.7); g = n.noise(L, 9, 4, 0.7); s = n.noise(n.scaled(L, (0.9, 0.9, 0.05)), 1.0, 4, 0.6)
    c = n.blend(n.ramp(a, [(0.35, '#000000'), (0.68, '#ffffff')]), lin(hexs[0]), lin(hexs[1])); c = n.blend(0.26, c, n.ramp(b, [(0.3, '#b98078'), (0.65, '#ffffff')]), 'MULTIPLY')
    c = n.blend(0.32, c, n.ramp(s, [(0.42, '#a8747a'), (0.6, '#ffffff')]), 'MULTIPLY')
    ao = n.add('AmbientOcclusion', {'Distance': 1.1}, samples=6).outputs[1]; c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, ao), 0.55, clampd=True), c, lin('#8a5560'))
    h = n.bump(g, 0.05, 0.55, n.bump(b, 0.16, 0.5))
    if patches:
        w = n.m1('MULTIPLY', n.m1('SUBTRACT', n.noise(L, 0.55, 5, 0.65), 0.5), 3.4); best = None
        for (px, pz, rx, rz) in patches:
            q = n.m1('ADD', n.m1('POWER', n.m1('DIVIDE', n.m1('SUBTRACT', X, px), rx), 2.0), n.m1('POWER', n.m1('DIVIDE', n.m1('SUBTRACT', Z, pz), rz), 2.0)); best = q if best is None else n.m1('MINIMUM', best, q)
        f = n.m1('ADD', best, w); hole = n.m1('LESS_THAN', f, 1.0)
        rim = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('SUBTRACT', f, 1.0), 2.2), clampd=True); c = n.blend(n.m1('MULTIPLY', rim, 0.55), c, lin('#f7e0d0')); h = n.bump(rim, 0.25, -0.8, h)
        n.set(color=c, rough=0.95, spec=0.1, normal=h)
        mx = n.add('MixShader', {0: hole, 1: n.b.outputs[0], 2: n.add('BsdfTransparent').outputs[0]}); n.t.links.new(mx.outputs[0], n.out.inputs[0])
    else: n.set(color=c, rough=0.95, spec=0.1, normal=h)
    return n.m


def holdout():
    m = bpy.data.materials.new('hold'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); h = t.nodes.new('ShaderNodeHoldout'); t.links.new(h.outputs[0], o.inputs[0]); return m


def outline(arch, g, w=OW, h=OH):
    if not arch: return [(-g, h + g), (-g, h * 0.5), (-g, -g), (w * 0.5, -g), (w + g, -g), (w + g, h * 0.5), (w + g, h + g), (w * 0.5, h + g)]
    a, b, c = (-g, 13 - 0.4 * g), (w / 2, -13 - 1.6 * g), (w + g, 13 - 0.4 * g)
    q = [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]) for t in np.linspace(0, 1, 17)]
    return [(-g, h + g), (-g, h * 0.5)] + q + [(w + g, h * 0.5), (w + g, h + g), (w * 0.5, h + g)]


def rim(x, y, arch, prof, mat, w=OW, h=OH):
    """A moulding round an opening: prof is a list of (how far out, how deep)."""
    R = [[E(x + px, y + py, d) for px, py in outline(arch, g, w, h)] for g, d in prof]
    return loft(R, mat, closed=True, cap=(False, False), sharp=28)


def shoulders(x, y, top, wall, d=0.0, w0=-5, w1=OW + 5):
    """The bit of wall between a square hole and a round-headed window."""
    c = [p for p in outline(True, 5)[2:-3]]; pts = [(w0, top), (w1, top), (w1, 24)] + [(px, py) for px, py in c[::-1]] + [(w0, 24)]
    V = [E(x + a, y + b, d) for a, b in pts]; mk(V, [tuple(range(len(V)))[::-1]], wall, smooth=False)


def keystone(x, y, k=1.0, d=-0.75):
    p = [(-8 * k, -13 * k), (8 * k, -13 * k), (5 * k, 2), (-5 * k, 2)]; o = E(x, y, d)
    with at(o): slab([(a / 10, -b / 10 / CT) for a, b in p], 0.9, trim(), bev=0.06)


def window(P, q, hold):
    x, y, r, arch = q.x, q.y, q.row, q.arch; s = r * 31 + q.col * 7; T = trim(); rnd = random.Random(s)
    rim(x, y, arch, [(0, 1.6), (0, -0.22), (0.7, -0.42), (3.0, -0.42), (3.6, -0.26), (5.8, -0.26), (6.3, -0.52), (9.0, -0.52), (9.6, -0.42), (9.6, 0.2)], T)
    if r: a, b, c, e = E(x - 6, y + OH + 6, 1.25), E(x + OW + 6, y + OH + 6, 1.25), E(x + OW + 6, y - 16, 1.25), E(x - 6, y - 16, 1.25); mk([a, b, c, e], [(0, 1, 2, 3)], hold, smooth=False)
    else: V = [E(x + a, y + b, 1.25) for a, b in outline(True, 4)]; mk(V, [tuple(range(len(V)))], hold, smooth=False)      # a dormer: the roof goes on right above its hat
    if r and not arch:
        if (r + (0 if P.kind == 'wide' else 1)) % 3 == 1:
            slab_at(x - 14, y - 17, x + OW + 14, y - 11, -1.55, 0.2, T, bev=0.10); slab_at(x - 11, y - 11.5, x + OW + 11, y - 8.5, -0.95, 0.2, trim2(), bev=0.06); keystone(x + OW / 2, y, 0.95, -1.14)
            cap_at(x - 14, x + OW + 14, y - 17, -1.5, 0.0, 6.0, s + 3)
        else:
            slab_at(x - 13, y - 14, x + OW + 13, y - 9, -1.45, 0.2, T, bev=0.10)
            for u in (-9, OW + 2): slab_at(x + u, y - 9.5, x + u + 7, y + 3, -0.95, 0.2, T, bev=0.08)
            cap_at(x - 13, x + OW + 13, y - 14, -1.4, 0.0, 5.4, s + 3)
    elif r: keystone(x + OW / 2, y, 1.0, -0.8)
    # the sill and what has settled there
    slab_at(x - 13, y + OH + 1, x + OW + 13, y + OH + 9, -1.35, 0.3, T, bev=0.12); slab_at(x - 9, y + OH + 9, x + OW + 9, y + OH + 11.5, -0.8, 0.2, trim2(), bev=0.05)
    for u in (3, OW - 12): slab_at(x + u, y + OH + 9, x + u + 9, y + OH + 18, -0.8, 0.2, trim2(), bev=0.14)
    if q.id not in BALCONY[P.kind]:
        cap_at(x - 12.5, x + OW + 12.5, y + OH + 1, -1.3, 0.9, 4.6, s + 9, lip=0.22)
        if rnd.random() < 0.6: u = rnd.uniform(0, 80); icicles(x - 8 + u, x + 30 + u + rnd.uniform(0, 60), y + OH + 9, -1.2, s, 0.8)


def balcony(P, q):
    x, y = q.x, q.y; iron = metal('#4a434f', rough=0.5); D = -4.6
    slab_at(x - 18, y + OH + 8, x + OW + 18, y + OH + 14, D - 0.2, 0.2, trim(), bev=0.12); slab_at(x - 14, y + OH + 14, x + OW + 14, y + OH + 17, D + 0.4, 0.2, trim2(), bev=0.06)
    for u in (6, OW - 16):
        o = E(x + u + 5, y + OH + 17, -0.2)
        with at(o, (0, 0, -PI / 2)): slab([(0, 0), (3.6, 0), (3.3, -0.4), (1.4, -0.8), (0.7, -2.2), (0, -2.4)], 1.0, trim2(), bev=0.08, y=-0.5)
    floor = E(0, y + OH + 8, D)[2]
    # the railing: bars, rings and a rail with snow on it
    hr = 3.0
    for (xa, ya, xb, yb) in ((x - 17, D, x + OW + 17, D), (x - 17, D, x - 17, -0.1), (x + OW + 17, D, x + OW + 17, -0.1)):
        a, b = v3(xa / 10, ya, floor), v3(xb / 10, yb, floor); n = max(2, int(np.linalg.norm(b - a) / 1.0))
        for z, r in ((hr, 0.115), (hr - 0.55, 0.06), (0.28, 0.08)): tube([a + v3(0, 0, z), b + v3(0, 0, z)], r, iron, n=8, s=1)
        for i in range(n + 1):
            p = lerp(a, b, i / n); tube([p + v3(0, 0, 0.0), p + v3(0, 0, hr)], 0.12 if i in (0, n) else 0.055, iron, n=6, s=1)
            if i in (0, n): ball(p + v3(0, 0, hr + 0.22), 0.2, iron, n=12, m=8)
            if xa != xb and i < n and i % 2 == 0:
                m = lerp(a, b, (i + 0.5) / n)
                with at(m + v3(0, 0, hr - 1.05)): hoop(0.36, 0.05, iron, m=18, axis='y', n=6)
    heap(x / 10 - 1.7, (x + OW) / 10 + 1.7, floor + hr + 0.08, D - 0.10, D + 0.10, 0.34, q.col + 5, lip=0.10, droop=0.10)
    heap(x / 10 - 1.4, (x + OW) / 10 + 1.4, floor, D + 0.25, -0.2, 0.32, q.col + 8, lip=0.0, droop=0.0)


def dormer(P, q, wall):
    x, y = q.x, q.y; T = trim(); top = lambda u: 6 - 27 * sin(PI * u) ** 0.75
    xs = np.linspace(0, 1, 33)
    # its front
    absbox(x - 14, y + 4, x - 4, y + OH + 20, -0.05, 6, wall); absbox(x + OW + 4, y + 4, x + OW + 14, y + OH + 20, -0.05, 6, wall); absbox(x - 14, y + OH + 4, x + OW + 14, y + OH + 24, -0.05, 6, wall)
    up = [(lerp(-14, OW + 14, u), max(-19, top(u) + 3)) for u in xs]; pts = [(x + a, y + b) for a, b in up] + [(x + OW + 14, y + 24)] + [(x + a, y + b) for a, b in outline(True, 5)[2:-3][::-1]] + [(x - 14, y + 24)]
    V = [E(a, b, -0.06) for a, b in pts]; n = len(V); mk(V, [tuple(range(n))[::-1]], wall, smooth=False)
    for s0, s1 in ((-14.5, -9.7), (OW + 9.7, OW + 14.5)): slab_at(x + s0, y + 6, x + s1, y + OH + 20, -0.45, 0.2, T, bev=0.08)
    # its hat
    def prof(d, g0, g1, w=22): return [E(x + lerp(-w, OW + w, u), y + top(u) + g0, d) for u in xs] + [E(x + lerp(-w, OW + w, u), y + top(u) + g1, d) for u in xs[::-1]]
    cu = Nodes('copper'); L = cu.loc(); a = cu.noise(L, 1.2, 4); b = cu.noise(cu.scaled(L, (3, 0.4, 3)), 1, 4)
    cu.set(color=cu.blend(cu.ramp(a, [(0.35, '#000000'), (0.62, '#ffffff')]), lin('#5d8f85'), lin('#4a766f')), rough=0.55, spec=0.4, normal=cu.bump(b, 0.05, 0.4))
    loft([prof(d, -2.5, 6) for d in (-2.75, -2.4, 6)], cu.m, sharp=40)
    loft([prof(d, 3.5, 11, 18) for d in (-2.0, -1.8, 0.2)], T, sharp=40)
    tube([E(x + lerp(-21, OW + 21, u), y + top(u) + 5, -2.55) for u in xs], 0.30, T, n=10, s=1)
    with at(E(x + OW / 2, y - 12.5, -2.6)):
        lathe([(0, -0.1), (0.75, -0.1), (0.8, 0.0), (0.72, 0.08), (0, 0.10)], T, n=28).rotation_euler = (0, 0, 0)
    ball(E(x + OW / 2, y - 10.5, -2.35), (0.72, 0.30, 0.72), T); ball(E(x + OW / 2, y - 10.5, -2.6), (0.42, 0.18, 0.42), metal('#d9ae5a', rough=0.35))


def chimney(x, w, t, seed):
    y0 = -28; d = 6.4; rnd = random.Random(seed); X0, X1 = x / 10, (x + w) / 10; zb, zt = E(0, y0 + 14, d)[2], E(0, y0 - t, d)[2]; D = min(w, 40) / 10
    box(((X0 + X1) / 2, d + D / 2 + 0.1, (zb + zt) / 2), (X1 - X0 - 0.12, D - 0.12, zt - zb), paint('#c0a094', rough=0.95), bev=0)
    P, C = [], []; bw, bh = 1.12, 0.52; j = 0; z = zb
    while z < zt - 0.2:
        off = (j % 2) * bw / 2
        for i in range(-1, int((X1 - X0) / bw) + 2):
            a, b = max(X0, X0 + i * bw - off), min(X1, X0 + (i + 1) * bw - off)
            if b - a > 0.15: P.append(((a + b) / 2, d + 0.25 + rnd.uniform(-0.04, 0.03), z + bh / 2, b - a - 0.09, 0.6, bh - 0.09, 0, 0, 0)); C.append(rnd.choice(('#b9604a', '#a9543f', '#c87058', '#a04d3c', '#c4775e')))
        z += bh; j += 1
    pieces(*CUBE, P, C, tinted(), bev=0.05)
    cx = (X0 + X1) / 2; box((cx, d + D / 2 - 0.1, zt + 0.12), (X1 - X0 + 0.7, D + 0.7, 0.42), tinted_plain('#96503f'), bev=0.1); box((cx, d + D / 2 - 0.1, zt - 0.35), (X1 - X0 + 0.35, D + 0.35, 0.3), tinted_plain('#a65b47'), bev=0.07)
    n = max(1, int(w // 17))
    for i in range(n):
        px = lerp(X0, X1, (i + 0.5) / n)
        with at((px, d + D / 2 - 0.3, zt + 0.3)): lathe([(0.55, 0), (0.58, 0.12), (0.46, 0.3), (0.42, 0.95), (0.52, 1.05), (0.54, 1.18), (0.44, 1.22), (0.38, 1.1), (0.36, 0.6), (0.0, 0.5)], clay('#cf7f5c', rough=0.8, sss=0.0), n=26)
    heap(X0 - 0.32, X1 + 0.32, zt + 0.32, d - 0.35, d + D + 0.1, 0.42, seed, lip=0.18, droop=0.16)


@cached
def tinted_plain(hexs):
    n = Nodes('plain'); a = n.noise(n.loc(), 2.2, 4, 0.65); b = n.noise(n.loc(), 12, 4, 0.7)
    n.set(color=n.blend(0.4, lin(hexs), n.ramp(a, [(0.25, '#6a5058'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.88, spec=0.2, normal=n.bump(b, 0.05, 0.6)); return n.m


def roof(P, wall):
    W_ = P.W; y1, y0 = CH + 6, -22; D0, D1 = -1.2, 4.6; f = lambda t: (lerp(y1, y0, t), lerp(D0, D1, t)); rnd = random.Random(3)
    under = tinted_plain('#4a7a72'); yt = 60; tt = (y1 - yt) / (y1 - y0); side = lambda t: (lerp(-14, 20, t), lerp(W_ + 14, W_ - 20, t))
    mk([E(side(tt)[0], *f(tt)), E(side(tt)[1], *f(tt)), E(side(1)[1], *f(1)), E(side(1)[0], *f(1))], [(0, 1, 2, 3)], under, smooth=False)
    gaps = spans(-14, W_ + 14, [(c.x - 9, c.x + OW + 9) for c in P.cells.values() if c.row == 0])
    for i, (a, e) in enumerate(gaps):
        l0, l1 = (side(0)[0], side(tt)[0]) if i == 0 else (a, a); r0, r1 = (side(0)[1], side(tt)[1]) if i == len(gaps) - 1 else (e, e)
        mk([E(l0, *f(0)), E(r0, *f(0)), E(r1, *f(tt)), E(l1, *f(tt))], [(0, 1, 2, 3)], under, smooth=False)
    # fish-scale slates, only where they show
    shape = [(-0.5, 0.5), (-0.5, -0.2), (-0.36, -0.40), (-0.14, -0.5), (0.14, -0.5), (0.36, -0.40), (0.5, -0.2), (0.5, 0.5)]
    v = [(a, -0.5, b) for a, b in shape] + [(a, 0.5, b) for a, b in shape]; n = len(shape); F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
    a, b = E(0, *f(0)), E(0, *f(1)); lean = math.atan2(b[1] - a[1], b[2] - a[2]); L = np.linalg.norm(b - a); PL, C = [], []; cells = [c for c in P.cells.values() if c.row == 0]
    for j in range(20):
        t = (j + 0.4) / 19.4; y, d = f(t); xl, xr = lerp(-14, 20, t), lerp(W_ + 14, W_ - 20, t); k = 0
        while xl + k * 12 < xr + 6:
            x = xl + k * 12 + (j % 2) * 6; k += 1
            if x > xr - 3 or any(c.x - 6 < x < c.x + OW + 6 and y > c.y + 2 for c in cells): continue
            p = E(x, y, d); PL.append((p[0], p[1] - 0.10, p[2], 1.14, 0.12, 1.55, -lean - 0.07 + rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), 0)); C.append(rnd.choice(SLATE))
    pieces(v, F, PL, C, tinted(rough=0.6, spec=0.4), bev=0.03)
    # snow that has slid as far as it is going to
    for k in range(P.cols + 1):
        x = SIDEW + k * CW; S_ = []
        for i in range(9):
            t = rnd.uniform(0.62, 1.0); y, d = f(t); p = E(x + rnd.uniform(-20, 20) * (0.4 + t * 0.6), y, d); S_.append(ball(p, (rnd.uniform(0.7, 1.3), rnd.uniform(0.35, 0.5), rnd.uniform(0.9, 1.7)), snow(), n=16, m=10, rot=(-lean, 0, 0)))
        for i in range(6): y, d = f(rnd.uniform(0.0, 0.12)); p = E(x + rnd.uniform(-9, 9), y, d); S_.append(ball(p, (rnd.uniform(0.6, 1.0), 0.5, rnd.uniform(0.6, 1.1)), snow(), n=16, m=10))
        fuse(S_, snow(), voxel=0.16, smooth=6)
    slab_at(15, y0 - 5, W_ - 15, y0 + 3, D1 - 0.5, D1 + 0.6, tinted_plain('#557f78'), bev=0.15)
    # the flat of the roof, deep in snow
    z = E(0, y0 - 5, D1 - 0.5)[2]; m = 40; nx = int(W_ / 9); R = []
    for i in range(nx + 1):
        x = lerp(17, W_ - 17, i / nx) / 10; e = min(1, sqrt(min(1, min(i, nx - i) / 5)) + 0.05)
        prof = [(D1 + 9, -0.2), (D1 + 8.6, 0.8), (D1 + 7, 1.35), (D1 + 4.6, 1.3), (D1 + 2.4, 1.0), (D1 + 0.8, 0.85), (D1 - 0.2, 0.62), (D1 - 0.62, 0.32), (D1 - 0.66, -0.02), (D1 - 0.45, -0.15), (D1, -0.1)]
        w = lambda q: 1 + 0.22 * sin(x * 0.23 + q) + 0.14 * sin(x * 0.61 + q * 2) + 0.07 * sin(x * 1.7)
        R.append([(x, a_, z + (b_ * e * w(a_ * 0.4) if b_ > 0 else b_ * (1.2 + sin(x * 0.8) + 0.6 * sin(x * 2.3)))) for a_, b_ in prof][::-1])
    loft(R, snow(), sub=1)


def cornice(P):
    y, W_ = CH, P.W; T = trim()
    slab_at(-8, y + 6, W_ + 8, y + 17, -0.9, 0.3, trim2(), bev=0.06)
    for x in range(-4, int(W_ + 2), 12): slab_at(x, y + 8.6, x + 7, y + 15.4, -1.45, -0.6, T, bev=0.06)
    slab_at(-16, y - 2, W_ + 16, y + 5, -2.3, 0.3, T, bev=0.16); slab_at(-12, y + 4.6, W_ + 12, y + 8, -1.7, 0.3, trim2(), bev=0.08); cap_at(-16, W_ + 16, y - 2, -2.25, 0.2, 7.4, 17, lip=0.34, droop=0.32)


def groundfloor(P, hold):
    W_, GT, GY, d, m, b, q, n = P.W, P.GT, P.GY, P.door, P.home, P.shop, P.plaque, P.panel; rnd = random.Random(9); T = trim(); D = -0.35
    holes = [(d.x - 3, d.y - 3, d.x + d.w + 3, GY), (m.x - 3, m.y - 3, m.x + m.w + 3, m.y + m.h + 3), (b.x + 6, b.y + 8, b.x + b.w - 6, GY)] + [(g - 1, GY - 24.5, g + 35, GY) for g in grilles(P)]
    clash = lambda x0, y0, x1, y1: [h for h in holes if x0 < h[2] and x1 > h[0] and y0 < h[3] and y1 > h[1]]
    # joints
    for x0, x1 in spans(0, W_, [(h[0], h[2]) for h in holes[:3]]): absbox(x0, GT, x1, GY + 3, 0.1, 1.6, tinted_plain('#8f6a66'))
    absbox(m.x - 3, GT, m.x + m.w + 3, m.y - 3, 0.1, 1.6, tinted_plain('#8f6a66')); absbox(m.x - 3, m.y + m.h + 3, m.x + m.w + 3, GY + 3, 0.1, 1.6, tinted_plain('#8f6a66')); absbox(d.x - 3, GT, d.x + d.w + 3, d.y - 3, 0.1, 1.6, tinted_plain('#8f6a66')); absbox(b.x + 6, GT, b.x + b.w - 6, b.y + 8, 0.1, 1.6, tinted_plain('#8f6a66'))
    PL, C = [], []
    for j in range(6):
        y0, y1 = GT + 9 + j * 21 - (21 if False else 0), min(GY - 25, GT + 9 + (j + 1) * 21)
        if j == 0: rows = [(GT + 1, GT + 9)] + [(y0, y1)]
        else: rows = [(y0, y1)]
        for y0, y1 in rows:
            if y1 - y0 < 4: continue
            i = -1
            while i * 62 < W_:
                x0, x1 = max(0, i * 62 + (j % 2) * 31), min(W_, (i + 1) * 62 + (j % 2) * 31); i += 1
                if x1 - x0 < 6: continue
                for a, e in spans(x0, x1, [(h[0], h[2]) for h in clash(x0, y0, x1, y1)]):
                    if e - a < 3: continue
                    p, r = E(a, y1, D), E(e, y0, D); PL.append(((p[0] + r[0]) / 2, 0.35 + rnd.uniform(-0.05, 0.05), (p[2] + r[2]) / 2, r[0] - p[0] - 0.10, 1.3, r[2] - p[2] - 0.10, 0, 0, 0)); C.append(rnd.choice(STONE))
    pieces(*CUBE, PL, C, tinted(rough=0.9, dark=0.42), bev=0.13)
    for x0, x1 in spans(0, W_, [(d.x - 12, d.x + d.w + 12), (b.x, b.x + b.w)] + [(g, g + 34) for g in grilles(P)]): slab_at(x0, GY - 26, x1, GY + 4, -0.75, 0.6, tinted_plain('#b08880'), bev=0.12)
    slab_at(-6, GT - 5, W_ + 6, GT + 3, -1.25, 0.3, T, bev=0.14); slab_at(-4, GT + 3, W_ + 4, GT + 6, -0.75, 0.3, trim2(), bev=0.06); cap_at(-6, W_ + 6, GT - 5, -1.2, 0.0, 5.0, 23)
    # the little window on the right
    R = [(0, 1.4), (0, -0.4), (0.6, -0.6), (3.2, -0.6), (3.8, -0.45), (4.4, -0.75), (7.4, -0.75), (7.8, -0.6), (7.8, 0.2)]; rim(m.x, m.y, False, R, T, m.w, m.h)
    a = [E(m.x - 5, m.y + m.h + 5, 1.1), E(m.x + m.w + 5, m.y + m.h + 5, 1.1), E(m.x + m.w + 5, m.y - 6, 1.1), E(m.x - 5, m.y - 6, 1.1)]; mk(a, [(0, 1, 2, 3)], hold, smooth=False)
    slab_at(m.x - 10, m.y + m.h + 2, m.x + m.w + 10, m.y + m.h + 9, -1.6, 0.2, T, bev=0.12); cap_at(m.x - 10, m.x + m.w + 10, m.y + m.h + 2, -1.55, 0.6, 4.4, 81, lip=0.2); cap_at(m.x - 7, m.x + m.w + 7, m.y - 7.4, -0.7, 0.0, 3.0, 82, lip=0.12)
    # cellar grilles
    for g in grilles(P):
        iron = metal('#574a55', rough=0.5); rim(g, GY - 23, False, [(0, 1.2), (0, -0.7), (1.0, -0.95), (2.4, -0.95), (3.0, -0.7), (3.0, 0)], tinted_plain('#9a7772'), 34, 17); slab_at(g - 2, GY - 6, g + 36, GY + 4, -0.8, 0.4, tinted_plain('#b08880'), bev=0.08)
        a = [E(g - 1, GY - 4, 1.15), E(g + 35, GY - 4, 1.15), E(g + 35, GY - 26, 1.15), E(g - 1, GY - 26, 1.15)]; mk(a, [(0, 1, 2, 3)], hold, smooth=False)
        for i in range(1, 7): tube([E(g + i * 34 / 7, GY - 24, -0.3), E(g + i * 34 / 7, GY - 5, -0.3)], 0.085, iron, n=8, s=1)
        tube([E(g, GY - 14.5, -0.3), E(g + 34, GY - 14.5, -0.3)], 0.07, iron, n=8, s=1)
    # the bells
    slab_at(n.x, n.y, n.x + n.w, n.y + n.h, -0.75, 0, metal('#c9a058', rough=0.32), bev=0.10)
    for r in range(P.rows):
        for k in range(P.cols):
            u, v = n.x + n.w * (k + 0.5) / P.cols, n.y + 5 + (n.h - 8) * (r + 0.5) / P.rows; ball(E(u, v, -0.76), (0.10, 0.07, 0.10), gloss('#f4ead8'), n=10, m=8)
    slab_at(n.x + 3, n.y + 1.6, n.x + n.w - 3, n.y + 4.4, -0.8, -0.7, gloss('#2a2430'), bev=0.03)


def grilles(P): return [P.W * k for k in ((0.36, 0.62, 0.9) if P.kind == 'wide' else (0.593,))]


def spans(a, b, cuts):
    out, x = [], a
    for c, d in sorted(cuts):
        if c > x: out.append((x, min(c, b)))
        x = max(x, d)
    if x < b: out.append((x, b))
    return [s for s in out if s[1] - s[0] > 0.5]


def door(P, hold):
    d, GY = P.door, P.GY; T = trim(); x, y, w = d.x, d.y, d.w
    # what is behind it
    a = [E(x - 4, GY - 4, 2.4), E(x + w + 4, GY - 4, 2.4), E(x + w + 4, y - 6, 2.4), E(x - 4, y - 6, 2.4)]; mk(a, [(0, 1, 2, 3)], hold, smooth=False)
    h = GY - 6 - y; rim(x, y, False, [(0, 2.3), (0, -0.4), (0.8, -0.6), (4.0, -0.6), (4.6, -0.45), (6.5, -0.45)], T, w, h)
    for s in (-1, 1):
        u = x - 11 if s < 0 else x + w + 11
        with at(E(u, GY - 4, -1.0)): lathe([(0.62, 0), (0.66, 0.2), (0.62, 0.4), (0.48, 0.55), (0.46, 0.9), (0.42, 9.3), (0.46, 9.5), (0.56, 9.62), (0.62, 9.85), (0.62, 10.1)], T, n=28)
    slab_at(x - 19, y - 12, x + w + 19, y - 5, -1.8, 0.2, T, bev=0.10); slab_at(x - 22, y - 20, x + w + 22, y - 12, -2.6, 0.2, T, bev=0.16); slab_at(x - 17, y - 5.4, x + w + 17, y - 3, -1.2, 0.2, trim2(), bev=0.05)
    cap_at(x - 22, x + w + 22, y - 20, -2.55, 0, 8.0, 71, lip=0.4); icicles(x - 18, x + 16, y - 12.4, -2.4, 71, 0.8); icicles(x + w - 12, x + w + 18, y - 12.4, -2.4, 72, 0.8)
    # steps
    for g, d0, d1, h0 in ((16, -2.6, 0.5, 6), (25, -5.0, 0.5, 1)): 
        a, b = v3((x - g) / 10, d0, 0), v3((x + w + g) / 10, d1, (0.95 if g == 16 else 0.45)); box(((a[0] + b[0]) / 2, (d0 + d1) / 2, b[2] / 2), (b[0] - a[0], d1 - d0, b[2]), tinted_plain('#dccabd'), bev=0.08)
    heap((x - 25) / 10, (x - 3) / 10, 0.45, -5.0, -2.4, 0.45, 72, lip=0.2, droop=0.1); heap((x + w + 3) / 10, (x + w + 25) / 10, 0.45, -5.0, -2.4, 0.45, 73, lip=0.2, droop=0.1)
    heap((x - 16) / 10, (x - 1) / 10, 0.95, -2.6, -1.4, 0.4, 74, lip=0.15, droop=0.1); heap((x + w + 1) / 10, (x + w + 16) / 10, 0.95, -2.6, -1.4, 0.4, 75, lip=0.15, droop=0.1)


def bakery(P, hold):
    b, GY = P.shop, P.GY; g1, g2 = paint(GREEN, rough=0.42, coat=0.25), paint(GREEN2, rough=0.45, coat=0.25); x, y, w = b.x, b.y, b.w
    ww = w - 74; wx, wy, wh = x + 12, y + 38, b.h - 52     # the window
    dx, dw = x + w - 54, 42                                # its door
    slab_at(x, y + 4, x + w, y + 40, -1.0, 0.6, g1, bev=0.08)                      # behind the sign
    for a, e in ((x, x + 12), (wx + ww, dx), (dx + dw, x + w)): slab_at(a, y + 30, e, GY + 3, -1.1, 0.6, g1, bev=0.08)
    slab_at(wx - 1, wy + wh, wx + ww + 1, GY + 3, -1.0, 0.6, g1, bev=0.06)
    
    rim(wx, wy, False, [(0, 1.0), (0, -1.15), (0.8, -1.3), (2.6, -1.3), (3.2, -1.1)], paint('#e8c98a', rough=0.4), ww, wh)
    slab_at(wx - 3, wy + wh + 0.6, wx + ww + 3, wy + wh + 4, -1.9, 0, g1, bev=0.08); cap_at(wx - 3, wx + ww + 3, wy + wh + 0.6, -1.85, -1.1, 3.2, 62, lip=0.12)
    a = [E(wx - 2, wy + wh + 2, 1.4), E(wx + ww + 2, wy + wh + 2, 1.4), E(wx + ww + 2, wy - 5, 1.4), E(wx - 2, wy - 5, 1.4)]; mk(a, [(0, 1, 2, 3)], hold, smooth=False)
    # the shop door
    slab_at(dx, y + 34, dx + dw, GY + 1, -0.7, 0.4, g2, bev=0.05); glassy = gloss('#22424a', rough=0.12, coat=1.0)
    slab_at(dx + 6, y + 42, dx + dw - 6, GY - 32, -0.78, -0.5, glassy, bev=0.04); rim(dx + 6, y + 42, False, [(0, -0.6), (0, -0.95), (2.2, -0.95), (2.6, -0.7)], paint('#e8c98a', rough=0.4), dw - 12, GY - 32 - y - 42)
    slab_at(dx + 6, GY - 25, dx + dw - 6, GY - 6, -0.85, -0.6, g1, bev=0.08); ball(E(dx + 3.4, GY - 28, -1.0), 0.17, metal('#e6c27a'), n=14, m=10)
    with at(E(dx + dw / 2, y + 62, -0.98), (0, rad(3), 0)):
        box((0, 0, 0), (2.4, 0.05, 1.15), paint('#fff3d6'), bev=0.02); text('6–14', 0.72, paint('#c8402f'), (0, -0.05, 0), depth=0.01)
    # the board, waiting for its letters
    slab_at(x + 4, y + 5, x + w - 4, y + 23, -1.35, -0.6, g2, bev=0.10); rim(x + 6, y + 7, False, [(0, -1.3), (0, -1.42), (0.7, -1.42), (0.9, -1.3)], metal('#d9ae5a'), w - 12, 14)
    slab_at(x - 4, y - 2, x + w + 4, y + 4, -2.0, 0.2, g1, bev=0.12); cap_at(x - 4, x + w + 4, y - 2, -1.95, 0, 5.6, 61, lip=0.3)
    awning(x - 3, x + w + 3, y + 25, -1.0, 4.6, 15)


def awning(x0, x1, y, d, out, drop):
    """Canvas, in stripes, with a scalloped edge."""
    n = int(round((x1 - x0) / 17)); q = (x1 - x0) / n / 10; a = E(x0, y, d); fall = (drop - out * ST * 10) / 10 / CT if False else 1.0
    for i in range(n):
        m = cloth('#c8503f' if i % 2 == 0 else '#fff3e0', rough=0.85, uv=False); X = a[0] + i * q
        f = lambda u, v, X=X: v3(X + u * q, d - v * out, a[2] - v * fall - 0.10 * sin(PI * v) + 0.03 * sin(u * PI))
        sheet(f, 7, 8, m, thick=0.05)
        g = lambda u, v, X=X: v3(X + u * q, d - out - 0.02, a[2] - fall - v * (0.55 + 0.45 * sqrt(max(0, 1 - (2 * u - 1) ** 2))))
        sheet(g, 11, 4, m, thick=0.05)
    heap(x0 / 10 + 0.2, x1 / 10 - 0.2, a[2] - fall * 0.62, d - out * 0.86, d - 0.1, 0.42, 66, lip=0.1, droop=0.2)


def drain(P):
    x = (P.W - 12) / 10; m = metal('#93aca4', rough=0.55); z0, z1 = 0.9, E(0, CH + 20, -0.8)[2]
    tube([(x, -0.75, z1), (x, -0.75, z0 + 0.6), (x, -0.95, z0), (x, -1.7, z0 - 0.35)], 0.34, m, n=18, s=5)
    y = z0 + 2.5
    while y < z1 - 1: 
        with at((x, -0.75, y)): lathe([(0.34, -0.14), (0.44, -0.12), (0.44, 0.12), (0.34, 0.14)], m, n=22)
        y += 9.6
    with at((x, -0.85, z1)): lathe([(0.34, -0.3), (0.40, 0.0), (0.75, 0.75), (0.78, 1.0), (0.70, 1.0)], m, n=22)


@cached
def trodden():
    n = Nodes('trodden'); L = n.loc(); a = n.noise(L, 1.5, 3, 0.55); b = n.noise(L, 9, 5, 0.7); c = n.noise(L, 40, 2, 0.6)
    col = n.blend(n.m1('MULTIPLY', a, 0.5), (1, 1, 1, 1), (0.84, 0.90, 1.0, 1)); col = n.blend(1.0, n.add('Attribute', attribute_name='Col').outputs['Color'], col, 'MULTIPLY')
    n.set(color=col, rough=0.6, sss=0.25, sssr=(0.35, 0.55, 1.0), ssss=0.35, spec=0.35, normal=n.bump(c, 0.02, 0.6, n.bump(b, 0.08, 0.6))); return n.m


def ground(P, x0, x1):
    """Pavement, a bank of shovelled snow, and the road. Relief is what makes snow look like snow."""
    rnd = random.Random(21); W10 = P.W / 10; ph = [rnd.uniform(0, TAU) for _ in range(14)]; kerb = 44 / 10 / ST; np.random.seed(5)
    drifts = [(-8, 11, 1.6), (40, 46, 0.8), (51, 58, 0.9), (75, 79, 0.8), (85, 97, 1.3), (109, 115, 1.4), (121, W10 + 4, 1.9)] if P.kind == 'wide' else [(-6, 6, 1.6), (30, 38, 1.0), (59, 68, 1.0), (W10 - 9, W10 + 4, 1.4)]
    dx = P.door.x / 10 + 3.4; gr = [g / 10 + 1.7 for g in grilles(P)]; ez = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); S_ = np.sin
    X, Y = np.meshgrid(np.arange(x0 / 10, x1 / 10 + 0.1, 0.24), np.r_[np.arange(-97, -62, 1.2), np.arange(-62, 0, 0.26), np.arange(0, 36, 0.9)])
    def lumps(k, seed):       # soft value noise
        q = np.random.RandomState(seed).rand(64, 512); u, v = X * k + 100, Y * k * 0.8 + 100; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = ez(u - i), ez(v - j); g = lambda di, dj: q[(j + dj) % 64, (i + di) % 512]
        return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b - 0.5
    Z = 0.10 * S_(X * 0.21 + ph[0]) + 0.07 * S_(X * 0.47 + Y * 0.3 + ph[1]) + 0.55 * lumps(0.16, 1) + 0.30 * lumps(0.5, 2) + 0.12 * lumps(1.5, 3) + 0.05 * lumps(3.7, 4)
    inside = (X >= 0) & (X <= W10); near = np.where(inside, ez((Y + 4) / 4) * (Y > -4), 0); D = np.zeros_like(X)
    for a, b, t in drifts: D += np.where((X > a) & (X < b), t * np.clip(S_(PI * (X - a) / (b - a)), 0, 1) ** 0.6, 0)
    N = (D + 0.18) * near
    for g in gr: N *= 1 - 0.94 * np.exp(-((X - g) / 2.6) ** 4)
    Z = Z * (1 - 0.7 * near) + N; Z += np.where(~inside & (Y > 0), 0.5 * ez(Y / 7) * (1 + 0.6 * S_(X * 0.15 + ph[5]) + 0.4 * S_(X * 0.4 + Y * 0.2)), 0)
    q = -Y - kerb - 0.5 * S_(X * 0.09 + ph[6]) - 0.3 * S_(X * 0.31 + ph[7])
    bank = np.exp(-((q + 0.9) / 1.35) ** 2) * (0.85 + 0.35 * S_(X * 0.35 + ph[8]) + 0.25 * S_(X * 0.9 + ph[9]) + 1.1 * lumps(0.7, 7)); gap = 1 - 0.85 * np.exp(-((X - dx) / 5.0) ** 4)     # somebody dug a way through to the door
    Z += 1.25 * np.clip(bank, 0, 2) * gap; Z -= 0.55 * ez((q - 0.4) / 1.6)
    T = np.zeros_like(X)
    for c, w in ((8.0, 0.75), (14.6, 0.75), (23.0, 0.75), (29.6, 0.75)):                      # wheels went by
        e = q - c + 0.9 * S_(X * 0.045 + ph[10]) + 0.25 * S_(X * 0.16 + ph[11]); r = np.exp(-(e / w) ** 4); Z -= 0.42 * r * (0.86 + 0.14 * S_(X * 7.5 + e * 3)); T = np.maximum(T, r * (0.8 + 0.5 * lumps(1.1, 9))); Z += 0.16 * np.exp(-((np.abs(e) - 1.25) / 0.42) ** 2)
    def tracks(pts, step, size=(0.36, 0.62), deep=0.36, apart=0.52):
        """People walked here before it started to snow again."""
        nonlocal Z, T
        C = spline([(a, b, 0) for a, b in pts], 14); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = int(L[-1] / step)
        for i in range(n):
            t = (i + 0.5) * step; cx, cy = np.interp(t, L, C[:, 0]), np.interp(t, L, C[:, 1]); tx, ty = np.interp(t + 0.4, L, C[:, 0]) - cx, np.interp(t + 0.4, L, C[:, 1]) - cy; m = math.hypot(tx, ty) or 1; tx, ty = tx / m, ty / m; sd = apart if i % 2 else -apart; cx, cy = cx - ty * sd + rnd.uniform(-.08, .08), cy + tx * sd + rnd.uniform(-.08, .08)
            w = (abs(X - cx) < 2) & (abs(Y - cy) < 2); u, v = (X[w] - cx) * tx + (Y[w] - cy) * ty, -(X[w] - cx) * ty + (Y[w] - cy) * tx; r = (u / size[1]) ** 2 + (v / size[0]) ** 2; T[w] = np.maximum(T[w], np.exp(-r ** 2)); Z[w] += -deep * np.exp(-r ** 2) + deep * 0.28 * np.exp(-((np.sqrt(r) - 1.45) / 0.35) ** 2)
    sh = P.shop.x / 10 + (P.shop.w - 33) / 10
    tracks([(-61, -13), (-30, -12), (0, -11), (sh - 12, -9), (sh, -2)], 2.3); tracks([(sh, -3), (sh + 6, -11), (dx - 12, -10), (dx - 1, -7), (dx, -5.4)], 2.2); tracks([(dx + 0.6, -6), (dx + 1.2, -14), (dx + 0.8, kerb * -1 - 2), (dx + 9, -kerb - 12), (dx + 30, -kerb - 17), (W10 + 60, -kerb - 18)], 2.5)
    tracks([(W10 * 0.60, -2), (W10 * 0.64, -9), (W10 * 0.8, -12), (W10 + 8, -13), (W10 + 60, -12)], 1.0, (0.17, 0.2), 0.2, 0.24)      # a cat
    F, _ = grid(X.shape[0], X.shape[1], False); T = np.clip(T, 0, 1)[..., None]; col = np.array([0.93, 0.95, 1.0]) * (1 - T) + np.array([0.52, 0.60, 0.78]) * T
    mk(np.stack([X, Y, Z], 2).reshape(-1, 3), F, trodden(), col=np.concatenate([col, np.ones_like(T)], 2).reshape(-1, 4))


def house(P):
    NOW['GY'] = P.GY; hold = holdout(); W_, GT = P.W, P.GT; H = GT - CH
    pt = [(0.995, 0.5, 26, 36), (0.022, 0.86, 24, 42), (0.505, 0.485, 20, 17), (0.335, 0.86, 17, 21)] if P.kind == 'wide' else [(0.99, 0.42, 26, 40), (0.03, 0.7, 24, 46), (0.5, 0.52, 19, 19)]
    pts = [(E(W_ * u, CH + H * v, 0), a, b) for u, v, a, b in pt]; wall = wallmat([(p[0], p[2], a / 10, b / 10) for p, a, b in pts])
    plain = wallmat([])
    # walls between the windows
    rows = range(1, P.rows); y = CH + 8
    for r in rows:
        cs = sorted((c for c in P.cells.values() if c.row == r), key=lambda c: c.x); top = cs[0].y - 5; bot = cs[0].y + OH + 5
        absbox(0, y, W_, top, 0, 2.4, wall)
        for a, b in spans(0, W_, [(c.x - 5, c.x + OW + 5) for c in cs]): absbox(a, top, b, bot, 0, 2.4, wall)
        for c in cs:
            if c.arch: shoulders(c.x, c.y, -9, wall, -0.012)
        y = bot
    absbox(0, y, W_, GT, 0, 2.4, wall)
    for (p, a, b), (u, v, _, _) in zip(pts, pt):
        cx, cy = W_ * u, CH + H * v; cut = lambda a, b, y: spans(max(a, 0), min(b, W_), [(c.x - 4, c.x + OW + 4) for c in P.cells.values() if c.y - 8 < y < c.y + OH + 8]); inside = lambda x, y, cx=cx, cy=cy, a=a, b=b: 3 < x < W_ - 3 and ((x - cx) / (a * 1.9)) ** 2 + ((y - cy) / (b * 1.9)) ** 2 < 1
        for r in range(int(cy - b * 2), int(cy + b * 2), 4):
            for e0, e1 in spans(max(0, cx - a * 2), min(W_, cx + a * 2), [(c.x - 5, c.x + OW + 5) for c in P.cells.values() if c.y - 5 < r + 2 < c.y + OH + 5]): absbox(e0, r, e1, r + 4, 0.32, 0.5, tinted_plain('#d8b8a8'))
        bricks_in(inside, cx - a * 2, cx + a * 2, cy - b * 2, cy + b * 2, 0.12, int(cx), cut=cut)
    # corners
    for left in (True, False):
        y, i = CH + 22, 0
        while y < GT - 10:
            w = 22 if i % 2 else 16; u = -4 if left else W_ + 4 - w; slab_at(u, y, u + w, y + 17, -0.42, 0.5, trim() if i % 2 else trim2(), bev=0.12); y += 19; i += 1
    # a ledge below each storey, wide enough for a cat
    for r in range(1, P.rows - 1):
        y = (r + 1) * CH + CORN; slab_at(-4, y - 4, W_ + 4, y + 2, -1.15, 0.3, trim(), bev=0.10); slab_at(-3, y + 2, W_ + 3, y + 5, -0.6, 0.3, trim2(), bev=0.05); cap_at(-4, W_ + 4, y - 4, -1.1, 0, 3.6, 50 + r, lip=0.2)
    for c in P.cells.values():
        if c.row == 0: dormer(P, c, plain)
        if c.id in BALCONY[P.kind]: balcony(P, c)
        window(P, c, hold)
    roof(P, plain); cornice(P); groundfloor(P, hold); door(P, hold); bakery(P, hold); drain(P)
    for i, (x, w, t) in enumerate([(W_ * 0.085, 44, 46), (W_ * 0.845, 58, 54), (W_ * 0.945, 30, 34)] if P.kind == 'wide' else [(W_ * 0.07, 40, 44), (W_ * 0.88, 52, 50)]): chimney(x, w, t, i + 4)


def glow(x0, y0, x1, y1, d, hexs='#ffffff', power=1.0, down=0.0):
    """An opening with light in it."""
    a, b = E(x0, y1, d), E(x1, y0, d); w, h = b[0] - a[0], b[2] - a[2]; o = soft(((a[0] + b[0]) / 2, d, (a[2] + b[2]) / 2), ((a[0] + b[0]) / 2, d - 1, (a[2] + b[2]) / 2 - down), (w, h), hexs, power * w * h, 170); o.visible_camera = False; return o


def lights(P, part):
    """Only one lamp is on: what does it light?"""
    world('#000000', 0); kind, _, n = part.partition(':')
    if kind == 'win': c = P.cells[n]; glow(c.x + 4, c.y + 6, c.x + OW - 4, c.y + OH - 5, 1.0, power=9.0, down=0.35)
    elif kind == 'home': m = P.home; glow(m.x + 3, m.y + 3, m.x + m.w - 3, m.y + m.h - 3, 0.9, power=9.0, down=0.35)
    elif kind == 'door': d = P.door; glow(d.x + 3, d.y + 4, d.x + d.w - 3, P.GY - 8, 1.6, power=12.0, down=0.3)
    elif kind == 'shop': b = P.shop; glow(b.x + 14, b.y + 41, b.x + b.w - 64, b.y + b.h - 16, 0.8, power=10.0, down=0.3)
    elif kind == 'lamp': p = E(P.lamp, P.GY + 22 - 121, -(22 / 10 / ST)); bulb(p, '#ffffff', 5200, 0.5)
    elif kind == 'tree':
        rnd = random.Random(4)
        for i in range(9): bulb(E(P.tree + rnd.uniform(-22, 22), P.GY + 14 - 20 - i * 13, -(14 / 10 / ST) - rnd.uniform(-1, 1)), '#ffffff', 260, 0.6)
    elif kind == 'sign':
        for x in np.linspace(P.mid - 250, P.mid + 250, 11): bulb(E(x, -38, 2.6), '#ffffff', 420, 0.8)


def scars(P, args):
    """--open: things the game draws itself are left out."""
    pass


def dark():
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': d = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.lights.remove(d)


def jobs(P, what):
    """name -> (part, crop, pixels to the unit, samples)"""
    J, k = {}, P.kind; W_, GY = P.W, P.GY
    if what == 'house': J[f'house-{k}'] = ('all', (-40, -122, W_ + 40, GY + 18), 3, 64)
    if what == 'ground': J[f'ground-{k}'] = ('all', (-620, GY - 90, W_ + 620, GY + 200), 1.5, 48)
    if what.startswith('spill'):
        n = what[5:]
        for c in P.cells.values():
            if n and c.row != int(n): continue
            J[f'spill-{k}-{c.id}'] = (f'win:{c.id}', (c.x - 100, c.y - 64, c.x + OW + 100, min(GY + 150, c.y + OH + (130 if c.row < P.rows - 1 else 330))), 1.25, 72)
    if what == 'lamps':
        d, b, m = P.door, P.shop, P.home
        J[f'light-{k}-door'] = ('door', (d.x - 170, d.y - 60, d.x + d.w + 170, GY + 190), 1.25, 96); J[f'light-{k}-shop'] = ('shop', (b.x - 110, b.y - 40, b.x + b.w + 110, GY + 190), 1.25, 96)
        J[f'light-{k}-home'] = ('home', (m.x - 110, m.y - 50, m.x + m.w + 110, GY + 170), 1.25, 72); J[f'light-{k}-lamp'] = ('lamp', (P.lamp - 330, GY - 330, P.lamp + 330, GY + 195), 1.25, 96)
        J[f'light-{k}-sign'] = ('sign', (-30, -96, W_ + 30, 200), 1, 96); J[f'light-{k}-tree'] = ('tree', (P.tree - 260, GY - 330, P.tree + 260, GY + 195), 1.25, 96)
    return J


if __name__ == '__main__':
    import json
    args = sys.argv[sys.argv.index('--') + 1:]; opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
    t0 = time.time(); P = Plan(args[0]); NOW['GY'] = P.GY; job = opt('--job')
    reset(100, 100, int(opt('--spp', 32))); clear_film(); random.seed(1); house(P); ground(P, -620, P.W + 620); print(f'## built in {time.time() - t0:.1f}s', flush=True)
    if job:
        out = os.path.join(kit.HERE, 'final', 'out'); os.makedirs(out, exist_ok=True)
        for what in job.split(','):
            for n, (part, crop, ppu, spp) in jobs(P, what).items():
                t = time.time(); path = os.path.join(out, n + '.png')
                if '--more' in args and os.path.exists(path): continue
                dark(); (daylight(low=what == 'ground') if part == 'all' else lights(P, part)); frame(*crop, ppu); shoot(path, spp); json.dump({'box': crop, 'ppu': ppu}, open(path[:-3] + 'json', 'w')); print(f'## {n}: {time.time() - t:.1f}s', flush=True)
    else:
        crop = [float(q) for q in opt('--crop', f'-60,-90,{P.W + 60},{P.GY + 60}').split(',')]; ppu = float(opt('--ppu', 1)); part = opt('--part', 'all'); w, h = frame(*crop, ppu); t = time.time()
        (daylight(low='--low' in args) if part == 'all' else lights(P, part)); shoot(opt('--out', os.path.join(kit.HERE, 'out', f'outside-{args[0]}.png'))); print(f'## {w} x {h} rendered in {time.time() - t:.1f}s', flush=True)
