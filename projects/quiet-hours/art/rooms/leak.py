"""Mrs. Adeyemi and the leak. The roof is in E flat."""
from props import *
from novelist import duck

LOW = 12.0                                     # the ceiling has come down a little
POTS = ((24, 20), (56, 14), (148, 17))         # bucket, saucepan, bowl
CH = on(103, 42)


def stain(x, d, r, drop=0.75, seed=1, hole=False):
    """Where the plaster is thinking about it."""
    c = W(x, 0, d); c[2] = LOW; rnd = random.Random(seed); ph = [rnd.uniform(0, 6) for _ in range(4)]
    wob = lambda a: 1 + 0.09 * np.sin(a * 3 + ph[0]) + 0.06 * np.sin(a * 5 + ph[1]) + 0.03 * np.sin(a * 11 + ph[2])
    n, m = 72, 34; a = np.arange(n) / n * TAU; q = np.linspace(0.0, 1.0, m) ** 0.85
    A, Q = np.meshgrid(a, q, indexing='ij'); R = r * Q * wob(A); Z = -drop * (0.80 * np.exp(-(Q / 0.36) ** 2.0) + 0.20 * np.exp(-(Q / 0.66) ** 4)) * (1 + 0.10 * np.sin(A * 4 + ph[3]) * Q * 2.2) - 0.035 * np.sin(A * 7 + ph[1]) * np.exp(-((Q - 0.55) / 0.2) ** 2) - 0.015
    V = np.stack([c[0] + np.cos(A) * R, c[1] + np.sin(A) * R * 0.85, c[2] + Z], 2).reshape(-1, 3)
    paper, tea, dark = np.array(lin('#eef0ea')), np.array(lin('#ead9b4')), np.array(lin('#a5773f'))
    f = Q.reshape(-1); k = np.clip((0.90 - f) / 0.05, 0, 1)[:, None]; col = paper * (1 - k) + tea * k
    for g, w, h in ((0.87, 0.022, 0.95), (0.70, 0.018, 0.70), (0.52, 0.022, 0.80), (0.33, 0.018, 0.60), (0.16, 0.016, 0.45)):
        e = h * np.exp(-((f - g) / w) ** 2)[:, None]; col = col * (1 - e) + dark * e
    F = [(i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j) for i in range(n) for j in range(m - 1)]
    if not hole:
        mk(V, F, clay(painted=True, rough=0.85, sss=0.03, lumps=1.6), col=col); ball(c - v3(0, 0, drop + 0.04), (0.13, 0.13, 0.19), glass('#cfeaff'), n=16, m=12)
    else:
        keep = [t for t in F if min(f[i] for i in t) > 0.44]; mk(V + v3(0, 0, -0.10) * (1 - f)[:, None], keep, clay(painted=True, rough=0.42, sss=0.05, coat=0.25), col=col)
        mk(np.stack([c[0] + np.cos(a) * r * 0.62, c[1] + np.sin(a) * r * 0.52, np.full(n, c[2] - 0.012)], 1), [tuple(range(n))], clay('#33242c', sss=0), smooth=False)
        for i in range(9):
            t = i / 9 * TAU + 0.25; e = v3(cos(t), sin(t) * 0.85, 0); g = v3(-sin(t), cos(t), 0) * r * 0.17; o = c + v3(0, 0, -0.10); L = 0.5 + 0.24 * ((i * 7) % 3)
            mk([o + e * r * 0.50 - g, o + e * r * 0.50 + g, o + e * r * 0.42 + g * 0.3 - v3(0, 0, L)], [(0, 1, 2)], paint('#d9b071' if i % 2 else '#eef0ea', rough=0.9), smooth=False)


def rim(R, z, r, mat, m=48):
    with at((0, 0, z)): return hoop(R, r, mat, m=m)


def pots():
    WET = gloss('#5f9fc4', rough=0.04, coat=1.0)
    # bucket
    tin = metal('#c3cbd4', rough=0.32); q = on(*POTS[0])
    with at(q):
        lathe([(0, 0.05), (0.66, 0.05), (0.68, 0.0), (0.74, 0.02), (0.98, 1.72), (1.04, 1.76), (1.04, 1.84), (0.96, 1.84), (0.72, 0.2), (0, 0.18)], tin, n=52)
        for z, r in ((0.55, 0.80), (1.25, 0.905)): rim(r, z, 0.045, tin)
        mk([(cos(a) * 0.93, sin(a) * 0.93, 1.50) for a in np.linspace(0, TAU, 40, endpoint=False)], [tuple(range(40))], WET, smooth=False)
        t = np.linspace(0, PI, 16); tube([(cos(a) * 1.02, -0.30 * sin(a) - 0.12, 1.72 - 0.62 * sin(a)) for a in t], 0.045, tin, n=8, s=2); tube([(-0.26, -0.44, 1.08), (0.26, -0.44, 1.08)], 0.085, wood('#a8663c', axis=0), n=10)
        for s in (-1, 1): ball((s * 1.01, -0.08, 1.70), 0.09, tin, n=12, m=8)
    # saucepan
    rd, cr = gloss('#d9503a', rough=0.14, coat=0.9), gloss('#fbf3e2', rough=0.2); q = on(*POTS[1])
    with at(q):
        lathe([(0, 0.0), (0.98, 0.0), (1.06, 0.08), (1.08, 0.92), (1.13, 0.97), (1.10, 1.02), (1.03, 0.98), (1.0, 0.12), (0, 0.10)], rd, n=52); lathe([(1.045, 0.96), (1.02, 0.2)], cr, n=52)
        mk([(cos(a) * 1.02, sin(a) * 1.02, 0.74) for a in np.linspace(0, TAU, 40, endpoint=False)], [tuple(range(40))], WET, smooth=False)
        tube([(1.05, 0.0, 0.80), (1.45, -0.05, 0.92), (2.35, -0.12, 1.02)], [0.09, 0.12, 0.15], gloss('#3f3644', rough=0.3), n=12, flat=(1, 0.6), side=(0, 1, 0))
    # bowl
    q = on(*POTS[2]); bl = gloss('#3f6fb0', rough=0.2)
    with at(q):
        lathe([(0, 0.0), (0.62, 0.0), (0.66, 0.08), (1.02, 0.34), (1.24, 0.80), (1.28, 0.86), (1.22, 0.88), (1.0, 0.45), (0, 0.16)], cr, n=52, s=2); rim(1.265, 0.865, 0.05, bl); rim(0.92, 0.30, 0.03, bl)
    mk([q + v3(cos(a) * 1.14, sin(a) * 1.14, 0.66) for a in np.linspace(0, TAU, 40, endpoint=False)], [tuple(range(40))], WET, smooth=False)
    # somebody has moved in
    og = gloss('#f58a2e', rough=0.25, coat=0.6, sss=0.1); f = q + v3(-0.15, -0.35, 0.78)
    with at(f, (0.0, -0.25, 0.25), 0.9):
        ball((0, 0, 0.12), (0.34, 0.24, 0.42), og, n=24, m=18); ring([(cos(a) * 0.10, -0.20 + 0.02 * sin(a), 0.36 + sin(a) * 0.075) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.035, gloss('#ffb46a', rough=0.3), s=1); ball((0, -0.18, 0.36), (0.07, 0.03, 0.05), clay('#5a1a1a', sss=0), n=10, m=6)
        for s in (-1, 1): ball((s * 0.24, -0.10, 0.30), 0.105, gloss('#fffaf0', rough=0.1), n=16, m=10); ball((s * 0.265, -0.185, 0.33), 0.055, gloss('#140c12', rough=0.05), n=12, m=8); ball((s * 0.40, 0.02, 0.0), (0.20, 0.05, 0.13), og, rot=(0, 0.5 * s, 0.4 * s), n=14, m=8)
        ball((0, 0.10, 0.52), (0.05, 0.20, 0.14), og, n=12, m=8)
    # puddles
    for x, d, a, b in ((38, 9, 1.0, 0.30), (71, 7, 0.85, 0.22), (131, 9, 1.05, 0.30), (90, 5, 0.6, 0.15)):
        p = on(x, d); t = np.arange(36) / 36 * TAU; k = 1 + 0.12 * np.sin(t * 3 + x) + 0.07 * np.sin(t * 5); mk(np.stack([p[0] + np.cos(t) * a * k, p[1] + np.sin(t) * b * k, np.full(36, 0.022)], 1), [tuple(range(36))], gloss('#8fb0d8', rough=0.03, coat=1.0), smooth=False)


def armchair():
    f = felt('#e0a23c', fuzz=0.7); f2 = felt('#d3922f', fuzz=0.7); pip = yarn('#b9761f', twist=5); wd = wood('#6a3f2a', axis=2)
    with at(CH):
        for sx in (-1, 1):
            for sy in (-1, 1): tube([(sx * 1.85, sy * 1.15, 0), (sx * 1.85, sy * 1.15, 0.35), (sx * 1.85, sy * 1.15, 0.7)], [0.12, 0.19, 0.19], wd, n=14)
        box((0, 0.05, 1.35), (4.2, 2.7, 1.5), f2, bev=0.30); ball((0, -0.35, 2.35), (1.62, 1.35, 0.52), f, n=40, m=22, warp=lambda V: np.sign(V) * np.abs(V) ** 0.62)
        # back
        o = [(-1.75, 1.6), (-1.95, 3.6), (-2.10, 5.2), (-1.85, 6.5), (-1.0, 7.15), (0, 7.32), (1.0, 7.15), (1.85, 6.5), (2.10, 5.2), (1.95, 3.6), (1.75, 1.6)]
        with at((0, 1.15, 0), (-0.13, 0, 0)):
            slab(spline(o, 5), 0.85, f, bev=0.34, y=0.0); tube([(x, -0.02, z) for x, z in spline(o, 5)], 0.07, pip, n=8, s=1)
            for i, (x, z) in enumerate(((-0.95, 6.0), (0, 6.25), (0.95, 6.0), (-1.4, 5.1), (1.4, 5.1), (-0.5, 5.2), (0.5, 5.2))): ball((x, 0.0, z), (0.11, 0.07, 0.11), f2, n=14, m=8)
        for s in (-1, 1):
            tube([(s * 1.95, 1.25, 3.55), (s * 1.95, -0.2, 3.62), (s * 1.95, -1.35, 3.55)], [0.62, 0.62, 0.60], f, n=30, s=6, caps=(0.4, 0.22)); box((s * 1.95, 0.0, 2.3), (0.98, 2.55, 2.4), f, bev=0.30)
            ring([(s * 1.95 + cos(a) * 0.50, -1.47, 3.55 + sin(a) * 0.50) for a in np.linspace(0, TAU, 28, endpoint=False)], 0.05, pip, s=1, side=(0, 1, 0)); ball((s * 1.95, -1.49, 3.55), (0.12, 0.05, 0.12), f2, n=14, m=8)


def frog(c, turn=0.0, k=1.0):
    """Came in with the weather. Has brought its own."""
    g = gloss('#6fb84a', rough=0.35, coat=0.4, sss=0.1); b = gloss('#e6efae', rough=0.4, coat=0.3); ink = clay('#2a3a1a', sss=0)
    with at(c, (0, 0, turn), k):
        ball((0, 0, 0.36), (0.40, 0.38, 0.38), g, n=26, m=18); ball((0, -0.14, 0.32), (0.31, 0.29, 0.31), b, n=22, m=14)
        ball((0, -0.08, 0.80), (0.42, 0.34, 0.27), g, n=28, m=18); t = np.linspace(-1, 1, 11); tube(np.stack([t * 0.29, -0.40 + 0.14 * t * t, 0.76 + 0.09 * t * t], 1), 0.018, ink, n=6, s=1)
        for s in (-1, 1):
            ball((s * 0.24, -0.10, 1.03), 0.155, g, n=18, m=12); ball((s * 0.25, -0.20, 1.06), 0.115, gloss('#fffbe6', rough=0.1), n=16, m=10); ball((s * 0.25 - 0.02, -0.305, 1.07), (0.055, 0.03, 0.06), gloss('#17100f', rough=0.05), n=12, m=8)
            ball((s * 0.38, 0.0, 0.18), (0.20, 0.34, 0.19), g, rot=(0, 0, -0.4 * s), n=18, m=12); ball((s * 0.36, -0.36, 0.05), (0.16, 0.15, 0.05), g, n=12, m=8)
            ball((s * 0.27, -0.24, 0.92), (0.05, 0.03, 0.03), clay('#f29a8a'), n=8, m=6)
        tube([(0.34, -0.10, 0.55), (0.50, -0.30, 0.62)], [0.09, 0.07], g, n=8); tube([(-0.32, -0.12, 0.52), (-0.34, -0.33, 0.35)], [0.09, 0.07], g, n=8)
        # out of somebody's drink
        with at((0.54, -0.32, 0.45), (0.02, 0.10, 0)):
            tube([(0, 0, 0), (0, 0, 1.32)], 0.026, wood('#e6c088'), n=6)
            for i in range(8):
                a0, a1 = i / 8 * TAU, (i + 1) / 8 * TAU; m = paint('#f07a9a' if i % 2 else '#fff3e2', rough=0.7); mk([(0, 0, 1.34), (cos(a0) * 0.74, sin(a0) * 0.74, 0.98), (cos((a0 + a1) / 2) * 0.70, sin((a0 + a1) / 2) * 0.70, 1.02), (cos(a1) * 0.74, sin(a1) * 0.74, 0.98)], [(0, 1, 2), (0, 2, 3)], m, smooth=False)
            ball((0, 0, 1.36), 0.05, gloss('#f2c14a'), n=10, m=8)


def lamp():
    c = on(154, 62); br = metal('#8f8aa0', rough=0.3)
    with at(c):
        lathe([(0, 0), (0.85, 0), (0.85, 0.08), (0.30, 0.18), (0.09, 0.30), (0, 0.30)], br, n=36, s=2); tube([(0, 0, 0.2), (0, 0, 6.0)], 0.075, br, n=12)
        lathe([(1.28, 5.62), (1.10, 6.4), (0.74, 7.50)], shadeglow('#ffd88a', 1.25, 5.6, 7.5), n=52, s=3);
        for r, z in ((1.28, 5.62), (0.74, 7.50)): ring([(cos(a) * r, sin(a) * r, z) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.045, yarn('#e0913a'), s=1, side=(0, 0, 1))
        ball((0, 0, 6.2), 0.26, lampglow('#fff0c0', 8), n=16, m=10); bulb((0, -0.1, 5.7), '#ffd9a0', 150, 0.4); bulb((0, -0.1, 7.9), '#ffd9a0', 90, 0.4)
        tube([(0.35, -0.3, 5.7), (0.36, -0.32, 5.0)], 0.02, br, n=6); ball((0.36, -0.32, 4.95), 0.06, br, n=8, m=6)


def build():
    shell('w-leak', 'planks', '#64789c', skirt='#f4f2e6', ceil='#e6ecec', crown=False)
    pl = paint('#eef0ea', rough=0.95); box((0, 3.45, LOW + 0.4), (2 * SIDE, 9.2, 0.8), pl, bev=0.0)
    box((0, 7.84, LOW - 0.13), (2 * SIDE, 0.30, 0.26), paint('#f4f2e6', rough=0.6), bev=0.08)
    for s in (-1, 1): box((s * (SIDE - 0.14), 3.5, LOW - 0.13), (0.28, 9, 0.26), paint('#f4f2e6', rough=0.6), bev=0.08)
    stain(56, 40, 2.1, 0.95, seed=2); stain(148, 40, 2.1, 1.0, seed=3)
    # the wet has got into the wallpaper too
    for x, w, h in ((57, 0.55, 2.0), (149, 0.62, 2.3), (21, 0.6, 2.4)):
        c = W(x, 0, 79.7); sheet(lambda u, v: v3(c[0] + (u - 0.5) * 2 * w * (1 - 0.55 * v ** 2) + 0.12 * sin(v * 5), 7.985, LOW - 0.2 - v * h - 0.12 * sin(u * PI)), 10, 12, paint('#7391b4', rough=0.7))
    pots(); armchair(); lamp()
    framed(W(75, 33, 79), 1.95, 2.4, 'p-lady', frame='#d9a441', rot=-0.05)
    # her instructions to the landlord
    with at(W(39, 47, 79.2), (0, 0.06, 0)):
        box((0, 0.045, 0), (2.92, 0.08, 1.42), paint('#fbf3dc', rough=0.9), bev=0.02); card((0, 0, 0), 2.9, 1.40, image('leak-sign', rough=0.9))
        tube([(-1.0, 0, 0.68), (0, 0, 1.22), (1.0, 0, 0.68)], 0.025, yarn('#b98a5a'), n=6, s=1); ball((0, -0.03, 1.24), 0.06, metal('#8f8aa0'), n=10, m=8)
    q = on(103, 24)
    loft([[v3(q[0] + cos(a) * r * 1.5, q[1] + sin(a) * r * 0.62, h) for a in np.linspace(0, TAU, 64, endpoint=False)] for r, h in ((3.0, 0.0), (3.0, 0.10), (2.9, 0.14), (0.05, 0.14))], felt('#d9694a'), cap=(False, True)); a = np.linspace(0, TAU, 80, endpoint=False)
    for r, c in ((2.95, '#f6dfae'), (2.45, '#f2b84a'), (1.7, '#f6dfae')): ring(np.stack([q[0] + np.cos(a) * r * 1.5, q[1] + np.sin(a) * r * 0.62, np.full(80, 0.15)], 1), 0.11, yarn(c, twist=5), s=1, side=(0, 0, 1))
    frog(CH + v3(-2.0, -0.75, 4.12), turn=-0.22, k=1.05)
    soft((0, 2.2, LOW - 0.05), (0, 3.2, 0), (11, 5), '#ffe9cf', 300)
    key(0.95, side=-1, cool='#a8c4ff', top=0.0); f = CH + v3(0, -0.4, 6.9); soft(f + v3(-3.2, -9.0, -1.6), f, (2.6, 2.0), '#ffe2bd', 210)


def boot(o, toe, lift=0.0, knee=None):
    ye = gloss('#ffc928', rough=0.16, coat=0.9); u = unit(np.asarray(knee) - np.asarray(o)) if knee is not None else v3(0, 0, 1)
    shoe(o, toe, ye, gloss('#fff3d8', rough=0.4), 0.98, up=(0, lift, 1)); tube([np.asarray(o) + v3(0, 0, 0.05), np.asarray(o) + u * 0.55, np.asarray(o) + u * 1.25], [0.40, 0.42, 0.52], ye, n=26, s=5, caps=(1, 0.1))
    with at(m=basis(np.asarray(o) + u * 1.25, u)): hoop(0.53, 0.075, gloss('#fff3d8', rough=0.4), axis='z', m=32)


def umbrella(hold, tilt, turn=0.0, up=0.0):
    ye = cloth('#ffc72c', wrinkle=0.5, sheen=0.1); ri = gloss('#d99a1c', rough=0.35); wd = wood('#8a5030', axis=2, rough=0.3, coat=0.4); n = 8; R, H = 3.80, 2.50
    with at(hold, (0.02, tilt, 0)):
        tube([(0, 0, -0.55), (0, 0, 6.75 + up)], 0.095, wd, n=12); tube([(0, 0, -0.5), (0, 0, -0.85), (-0.12, 0, -1.10), (-0.36, 0, -1.12), (-0.46, 0, -0.92)], 0.115, wd, n=12, s=5)
        tube([(0, 0, 6.6 + up), (0, 0, 7.12 + up)], [0.09, 0.03], wd, n=10)
        def f(u, v):
            a = u * TAU + turn; p = abs(sin(a * n / 2)); t = v * PI / 2 * 0.97; r = R * sin(t) * (1 - 0.055 * p * v); z = 4.02 + up + H * cos(t) + 0.42 * p ** 0.8 * v ** 4 - 0.10 * p * sin(v * PI)
            return v3(r * cos(a), r * sin(a) * 0.62, z)
        sheet(f, 112, 24, ye, closed=True, thick=0.04)
        for i in range(n):
            a = i / n * TAU + turn * 0; tube([f((a - 0) / TAU, v) + v3(0, 0, 0.035) for v in np.linspace(0.02, 1, 9)], 0.04, ri, n=6, s=2); ball(f(a / TAU, 1.0), 0.10, ri, n=10, m=8)
            tube([(0, 0, 4.9 + up), f(a / TAU, 0.62) - v3(0, 0, 0.06)], 0.028, metal('#cfc8bc'), n=5)


def book(c, rot, k=1.0):
    tl = cloth('#2f7f8f', wrinkle=0.25); pg = paint('#fff8e6', rough=0.9)
    with at(c, rot, k):
        for s in (-1, 1):
            with at((0, 0, 0), (0, 0, -0.42 * s)):
                box((s * 0.80, 0.0, 0), (1.56, 0.07, 2.05), tl, bev=0.03); box((s * 0.76, 0.12, 0), (1.44, 0.18, 1.90), pg, bev=0.03)
                if s > 0: card((s * 0.82, -0.045, 0.02), 1.30, 1.62, image('p-detective'))
                else:
                    for i in range(4): box((s * 0.82, -0.045, 0.42 - i * 0.24), (0.95 - 0.2 * (i == 3), 0.012, 0.07), paint('#f2d9a0'), bev=0)
        tube([(0, -0.02, -1.02), (0, -0.02, 1.02)], 0.11, tl, n=12, caps=(0.2, 0.2))


def act(k=None, listen=0, gag=0, fall=0):
    """k: which side the drop fell on. gag 1: what is that? 2: a duck. fall: how far the duck has got."""
    sk = '#9c6342'; sw = knit('#e2664a', n1=36, n2=6.5); slv = knit('#e2664a', n1=24, n2=7); rib = knit('#e2664a', n1=28, n2=7, rib=True); tr = cloth('#6a55a0', wrinkle=1.4); q = k or 0.0; hop = 0.16 if k == 0 else 0.0
    ceil_and_duck(fall)
    with at(CH):
        hip = v3(0, -0.10, 3.05); S = v3(0.16 * q, -0.30, 5.55 + hop); knees = []
        for s in (-1, 1):
            tap = 1.0 if (k is not None and (q == s or k == 0)) else 0.0; an = v3(0.78 * s, -2.55, 0.72 + 0.10 * tap); e, b = leg(hip + v3(0.55 * s, -0.25, 0), an, (0.35 * s, -1, 0.9), tr, gloss('#ffc928', rough=0.16, coat=0.9), l=(2.0, 2.15), r=(0.72, 0.64, 0.48), toe=(0.42 * s, -1, 0.0 + 0.42 * tap), s=0.96, up=(0, 0.42 * tap, 1), short=0.35)
            boot(b, (0.42 * s, -1, 0.42 * tap), lift=0.42 * tap, knee=e)
        T = Trunk([hip + v3(0, 0, -0.25), hip + v3(0, 0, 0.5), lerp(hip, S, 0.6) + v3(0, 0, 0.05), S + v3(0, 0, -0.05), S + v3(0.04 * q, 0, 0.36)], [1.22, 1.32, 1.24, 1.05, 0.56], sw, flat=(1.0, 0.82))
        collar(S + v3(0.04 * q, -0.02, 0.44), 0.60, rib, rot=(0.12, 0.06 * q, 0), h=0.26)
        # head
        H = S + v3(0.20 * q, -0.14, 1.42); rot = (0.12, 0.24 * q, 0.06 + 0.26 * q); kw = dict(eyes='closed', brow=(-0.25, 0.04), mouth='smile', mw=0.27)
        if listen: rot = (-0.10, -0.12, -0.10); H = H + v3(0, 0, 0.06); kw = dict(eyes='open', look=(-0.1, 0.5), brow=(-0.35, 0.18), mouth='smile', mw=0.20)
        if k is not None: kw = dict(eyes='happy', brow=(-0.3, 0.14), mouth='grin', mw=0.32)
        if gag == 1: rot = (-0.20, -0.14, -0.55); kw = dict(eyes='wide', look=(-0.55, 0.75), brow=(-0.35, 0.26), mouth='o', gape=0.7)
        if gag == 2: rot = (0.06, -0.16, -0.50); kw = dict(eyes='happy', brow=(-0.35, 0.16), mouth='laugh', gape=1.0, mw=0.36); H = H + v3(-0.10, 0, 0.06)
        head(H, 1.20, sk, rot=rot, sk=Skull(jaw=0.12, cheek=0.09), size=0.235, gap=0.34, browc='#f4efe8', browr=0.07, mz=-0.50, nose=(0.23, 0.24, 0.19), blush=0.55, lips='#b8483f', lash=True, neck=0.08,
             hair=lambda p: curls(p, '#f6f1ea', hl=(50, 64, 100, 128), n=120, r=0.19, puff=0.26, seed=4), extra=lambda p: (specs(p, '#ffc52e', r=0.32, gap=0.345, tint='#ffffff', wire=0.052, z=0.08), [ball((s * 1.03, -0.02, -0.40), 0.10, gloss('#2f9aa0', rough=0.15), n=14, m=10) for s in (-1, 1)]), **kw)
        # umbrella and left hand
        g = v3(1.82 + 0.10 * q, -1.05, 4.72 + hop * 0.6); tl = 0.12 * q + (0 if gag != 1 else 0.18); umbrella(g, tl, up=0.0)
        arm(S + v3(1.02, 0.02, -0.14), g + v3(-0.02, 0.16, -0.52), (1, 0.1, -0.6), slv, sk, l=(1.35, 1.30), r=(0.54, 0.48, 0.38), d=(-0.10, -0.42, 0.9), palm=(-0.75, -0.55, 0), s=0.64, curl=0.95, side=-1, cuff=rib, thumb=0.9)
        # the book and right hand
        if gag != 2:
            bk = v3(-0.42 + 0.12 * q, -1.62, 4.10 + hop * 0.5); book(bk, (0.32, 0.05 * q, 0.06), 0.92); arm(S + v3(-1.02, 0.02, -0.14), bk + v3(-0.98, 0.28, -0.42), (-1, 0.0, -0.7), slv, sk, l=(1.35, 1.30), r=(0.54, 0.48, 0.38), d=(0.72, -0.25, 0.42), palm=(0.3, 0.9, 0.3), s=0.64, curl=0.25, side=1, cuff=rib, thumb=0.9)
        else:
            book(v3(0.05, -1.72, 3.86), (1.05, 0.06, 0.10), 0.92); arm(S + v3(-1.02, 0.02, -0.14), S + v3(-1.95, -1.05, 0.05), (-0.6, -0.1, -0.9), slv, sk, l=(1.35, 1.30), r=(0.54, 0.48, 0.38), d=(-0.80, -0.35, 0.35), palm=(0.2, -0.9, 0.1), s=0.68, curl=(0.02, 0.95, 1.0, 1.0), side=-1, cuff=rib, thumb=0.8)


def ceil_and_duck(fall):
    stain(24, 40, 2.15, 1.05, seed=1, hole=fall > 0); c = W(24, 0, 40); c[2] = LOW
    if fall == 1: duck(c + v3(0, -0.1, 0.42), 1.16, turn=0.30, nod=2.70)
    if fall == 2:
        duck(W(24.5, 56, 30), 1.12, turn=0.5, tilt=0.7, nod=0.9); rnd = random.Random(3)
        for i in range(8): crumb(W(24 + rnd.uniform(-10, 10), rnd.uniform(24, 72), 30), rnd.uniform(0.09, 0.2), i)
    b = on(*POTS[0])
    if fall == 3: duck(b + v3(0, 0, 1.02), 1.0, turn=0.30, tilt=0.16, nod=-0.18)
    if fall == 4: duck(b + v3(0, 0, 1.22), 1.0, turn=0.42, tilt=-0.10, nod=0.03)


def crumb(c, r, i): ball(c, r, clay('#e6dcc4', rough=0.9, sss=0), n=6, m=5, rot=(i, i * 2, i * 3), smooth=False)


LAYERS = {
    # 0: here it comes. 1, 2, 3: bucket, saucepan, bowl. 4: what is that? 5: a duck
    'lady': [dict(listen=1), dict(k=-1), dict(k=0), dict(k=1), dict(gag=1), dict(gag=2)],
    'duck': [dict(fall=1), dict(fall=2), dict(fall=3), dict(fall=4)],
}
CUT = {'duck': (0, 0, 50, 122), 'lady': (52, 0, 168, 122)}
