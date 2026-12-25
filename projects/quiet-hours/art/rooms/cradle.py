"""Sam, Noor and June. June is asleep. Nobody dares stop."""
from props import *
from _c_bits import mouse, rug, fresh, noshadow

SAM = dict(x=31, d=36, turn=0.50); NOOR = dict(x=128, d=44, turn=-0.45); CR = (84, 41); RC = 5.5
SKS, RED = '#f2c6a6', '#b0592e'
SKN, INK = '#bd855c', '#33213f'
SKJ = '#e2ab84'


def bear(o, k=1.0):
    br, lt, ink = felt('#c98f5a'), felt('#efd0a4'), gloss('#1a1014', rough=0.1)
    with at(o, (0, 0, 0.15), k):
        ball((0, 0, 0.55), (0.55, 0.48, 0.58), br); ball((0, -0.24, 0.52), (0.34, 0.28, 0.38), lt)
        for s in (-1, 1):
            ball((0.42 * s, -0.42, 0.18), (0.22, 0.38, 0.20), br); ball((0.42 * s, -0.78, 0.20), (0.15, 0.05, 0.15), lt); tube([(0.45 * s, -0.05, 0.85), (0.68 * s, -0.25, 0.55), (0.58 * s, -0.42, 0.35)], [0.17, 0.17, 0.15], br, n=12)
            ball((0.40 * s, 0, 1.72), (0.20, 0.10, 0.20), br); ball((0.40 * s, -0.07, 1.72), (0.12, 0.06, 0.12), lt); ball((0.17 * s, -0.42, 1.44), 0.05, ink, n=10, m=8)
        ball((0, 0, 1.35), (0.52, 0.46, 0.46), br); ball((0, -0.38, 1.24), (0.24, 0.18, 0.18), lt); ball((0, -0.55, 1.31), (0.08, 0.05, 0.06), ink, n=10, m=8)
        tube([(-0.3, -0.33, 0.98), (0, -0.44, 0.93), (0.3, -0.33, 0.98)], 0.07, felt('#d8483f'), n=8); [ball((0.16 * s, -0.47, 0.93), (0.17, 0.06, 0.11), felt('#d8483f')) for s in (-1, 1)]


def build():
    fresh(); shell('w-cradle', 'planks', '#8a6a8e', skirt='#f3eefc', rep=(1.2, 1.05), ceil='#eee6fb', crown='#f7f1ff')
    # night outside
    wh = paint('#f7f1ff', rough=0.45); c = W(20, 31.5, BACK); y = BACK / 10
    with at((c[0], y - 0.06, c[2])):
        card((0, 0, 0), 2.7, 3.7, image('cradle-night', glow=0.5, rough=0.3))
        for s in (-1, 1): box((1.42 * s, -0.08, 0), (0.22, 0.24, 4.1), wh); box((0, -0.10, 1.95 * s), (3.10, 0.24, 0.24), wh)
        box((0, -0.05, 0), (0.09, 0.14, 3.7), wh, bev=0.02); box((0, -0.07, 0.25), (2.7, 0.14, 0.09), wh, bev=0.02); box((0, -0.25, -2.1), (3.5, 0.6, 0.16), wh)
    # shelf: the bear, and her name
    x, z = shelf(125, 161, 39, '#f3eefc', depth=1.5); q = lambda px: v3(W(px, 39, BACK - 8)[0], y - 0.75, z)
    bear(q(132), 0.92)
    for i, (l, col) in enumerate((('J', '#ef7f6a'), ('U', '#f2c14a'), ('N', '#6fbfae'), ('E', '#8f7fd6'))):
        with at(q(141.2 + i * 5.35) + v3(0, -0.1, 0.31), (0, 0, (0.12, -0.10, 0.08, -0.16)[i])): box((0, 0, 0), (0.60, 0.60, 0.60), paint(col, rough=0.5), bev=0.06); text(l, 0.60, clay('#fffaf0'), (0, -0.31, 0.0), depth=0.015)
    # a toadstool that is a lamp
    o = on(153, 58); wd = wood('#c98f5a', axis=0)
    with at(o):
        lathe([(0, 2.1), (1.05, 2.1), (1.1, 2.18), (1.05, 2.3), (0, 2.3)], wd, n=36)
        for i in range(3): a = i / 3 * TAU + 0.4; tube([(cos(a) * 0.5, sin(a) * 0.5, 2.1), (cos(a) * 0.85, sin(a) * 0.85, 0)], [0.12, 0.09], wood('#c98f5a'), n=10)
        lathe([(0, 2.3), (0.36, 2.32), (0.42, 2.5), (0.27, 2.9), (0.30, 3.35)], shadeglow('#ffe6ba', 1.7, 2.3, 3.6), n=28, s=3)
        lathe([(0, 3.28), (0.8, 3.22), (1.06, 3.30), (1.02, 3.62), (0.72, 4.02), (0.3, 4.2), (0, 4.24)], shadeglow('#f0543f', 0.75, 3.0, 4.6), n=44, s=3)
        for a, p, r in ((-1.75, 0.55, 0.17), (-1.1, 0.80, 0.13), (-2.4, 0.85, 0.13), (-1.55, 1.05, 0.11), (-0.55, 0.6, 0.14), (-2.0, 0.18, 0.13), (-0.9, 0.25, 0.12)):
            R = 1.03 * sin(p * 1.45); zz = 3.36 + 0.90 * cos(p * 1.45); ball((cos(a) * R, sin(a) * R, zz), (r, r, r * 0.8), lampglow('#fff0d0', 2.2), n=14, m=10)
        bulb((-0.4, -1.3, 3.4), '#ffbe7a', 130, 0.5); bulb((0, 0, 5.0), '#ffb08a', 34, 0.4)
    rug(on(82, 26), 6.6, 2.35, '#f3cfda', ((0.97, '#fff6ee'), (0.80, '#e79ab4'), (0.62, '#fff6ee')))
    # something to trip over
    for x, d, c, l in ((66, 8, '#6fbfae', 'Z'), (72.5, 10, '#f2c14a', 'Z')):
        with at(on(x, d, 0.36), (0, 0, 0.3 if x < 70 else -0.25)): box((0, 0, 0), (0.62, 0.62, 0.62), paint(c, rough=0.5), bev=0.06); text(l, 0.6, clay('#fffaf0'), (0, -0.32, 0), depth=0.015)
    key(0.95, side=-1, warm='#fff0e0', cool='#b8b0ff', fill=1.0, top=0.8); soft((-2, -8, 8), (0, 3.6, 4.0), 4, '#ffeedd', 520); soft((6.5, -7, 8.5), (4.6, 4.2, 5.2), 2.5, '#ffe9cc', 420)


# ---------- what moves ----------

def mobile(a=0.0, b=0.0):
    c = W(84, 13, 50); wd = wood('#c98f5a', axis=0); st = clay('#6a5a8a')
    with at(c, (0.05 * b, 0.07 * b, 0)):
        tube([(0, 0, 0), (0, 0, TOP - c[2])], 0.03, st, n=6, s=1); ball((0, 0, 0), 0.14, wd)
        with at((0, 0, 0), (0, 0, a)):
            for i in range(4):
                q = i * PI / 2 + PI / 4; u = v3(cos(q) * 2.15, sin(q) * 1.5, 0); tube([(0, 0, 0), u], 0.075, wd, n=8, s=1); L = 0.66 + (0.42 if i % 2 else 0) + 0.22 * b * (1 if i % 2 else -1)
                tube([u, u + v3(0, 0, -L)], 0.022, st, n=5, s=1)
                with at(u + v3(0, 0, -L - 0.48), (0, 0.12 * b * (1 if i % 2 else -1), -a * 0.85), 1.38):
                    ink = clay('#4a3050', lumps=0)
                    if i == 0:
                        t = np.linspace(rad(-62), rad(62), 13); O = [(cos(k) * -0.52 + 0.12, sin(k) * 0.52) for k in np.linspace(-1.95, 1.95, 17)]; I = [(cos(k) * -0.40 + 0.38, sin(k) * 0.42) for k in np.linspace(1.75, -1.75, 13)]
                        slab(O + I, 0.24, felt('#ffd95a'), bev=0.07, y=-0.12)
                    elif i == 1:
                        slab([(sin(k * PI / 5) * (0.25 if k % 2 else 0.54), cos(k * PI / 5) * (0.25 if k % 2 else 0.54)) for k in range(10)], 0.24, felt('#ffc63a'), bev=0.09, y=-0.12)
                        for s in (-1, 1): ball((0.10 * s, -0.13, 0.04), 0.035, ink, n=8, m=6)
                        tube([(-0.07, -0.13, -0.08), (0, -0.14, -0.11), (0.07, -0.13, -0.08)], 0.015, ink, n=5, s=3)
                    elif i == 2:
                        for x, z, r in ((-0.36, -0.06, 0.24), (0, 0.06, 0.34), (0.36, -0.04, 0.25), (0.16, -0.14, 0.26), (-0.16, -0.14, 0.26)): ball((x, 0, z), (r, 0.20, r), felt('#ffffff'), n=20, m=12)
                    else:
                        ball((0, 0, 0), (0.48, 0.24, 0.30), felt('#f58aa8')); slab([(0.36, 0), (0.62, 0.24), (0.74, 0.2), (0.62, 0), (0.74, -0.2), (0.62, -0.24)], 0.12, felt('#f58aa8'), bev=0.04, y=-0.06, s=3); ball((-0.24, -0.20, 0.06), 0.045, ink, n=8, m=6)
                        tube([(-0.04, -0.22, 0.0), (0.10, -0.34, -0.08), (0.24, -0.28, -0.06)], [0.05, 0.10, 0.03], felt('#ffc2d0'), n=10, flat=(1, 0.4))


def sam(crank=0.0, mode='turn', bob=0.0):
    kn = knit('#a8dcf4', n1=40, n2=5.0); jn = cloth('#6496c8', wrinkle=1.2); sock = knit('#fff6ee', '#ef7f6a', n1=22, n2=6, stripe=0.7, duty=0.45); awake = mode != 'turn'
    with at(on(SAM['x'], SAM['d']), (0, 0, SAM['turn'])):
        for s in (-1, 1): leg((0.55 * s, -0.1, 0.80), (0.95 * s - 0.15, -3.0 - 0.25 * s, 0.62), (0.35 * s, 0, 1), jn, sock, l=(1.75, 1.75), r=(0.68, 0.58, 0.46), toe=(0.28 * s, -0.25, 1), up=(0, 1, 0.12), s=0.86, sock=sock)
        T = Trunk([(0, 0.15, 0.55), (0, 0.12, 1.4), (0, 0.10, 2.7), (0, 0.05, 3.75 + 0.04 * bob), (0, 0.02, 4.25 + 0.04 * bob)], [1.18, 1.28, 1.18, 1.06, 0.54], kn, flat=(1.0, 0.80))
        collar((0, 0.0, 4.34 + 0.04 * bob), 0.52, knit('#8cc4e2', n1=34, n2=6, rib=True), h=0.20)
        h0 = v3(0.04, -0.18, 5.52 + 0.05 * bob)
        rot = {'turn': (0.10 + 0.06 * bob, 0.08 + 0.13 * bob, 0.16), 'freeze': (-0.05, -0.08, 0.60), 'laugh': (-0.05, 0.06, 0.05), 'phew': (0.30, 0.18, 0.12)}[mode]
        def hair(q):
            comb(q, RED, hl=(46, 56, 92, 124), n=50, lift=0.10); m = yarn(RED); rnd = random.Random(12)
            for i in range(24):
                a = rnd.uniform(-1.5, 1.5) if i < 16 else rnd.uniform(1.6, 4.6); p = rnd.uniform(4, 46); d = polar(p, a); g = q.pt(d, 0.10)[0]; w = unit(d + v3(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.2, 0.2), 0.55)); tube([g, g + w * 0.24, g + w * (0.52 if mode != 'freeze' else 0.74)], [0.12, 0.10, 0.015], m, n=7, s=3)
            beard(q, RED, length=0.30, n=28); moustache(q, RED, w=0.36, drop=0.14, z=-0.30, r=0.075)
        def bags(q):
            for s in (-1, 1): t = np.linspace(-1, 1, 7); tube([q.on(0.31 * s + k * 0.17, -0.155 - 0.045 * (1 - k * k), 0.012) for k in t], [0.012, 0.028, 0.012], clay('#c98a8e', scale=0.9), n=6, s=2)
        eyes = {'turn': 'half', 'freeze': 'wide', 'laugh': 'wide', 'phew': 'closed'}[mode]
        head(h0, 1.22, SKS, rot=rot, sk=Skull(jaw=0.12, cheek=0.05), eyes=eyes, look={'turn': (0.3, -0.5), 'freeze': (0.75, -0.35), 'laugh': (0, 0)}.get(mode, (0, 0)), size=0.22, brow={'turn': (-0.45, 0.02), 'freeze': (-0.2, 0.22), 'laugh': (-0.5, 0.20), 'phew': (-0.5, 0.05)}[mode], browc=RED, browr=0.065, mouth={'turn': 'flat', 'freeze': 'o', 'laugh': 'frown', 'phew': 'o'}[mode], gape=0.5 if mode == 'freeze' else 0.15, mw=0.20, mz=-0.55, blush=0.35, neck=0.1, hair=hair, extra=bags)
        # the box
        bx = v3(0.10, -1.95, 1.95); rd, gd = gloss('#d8402f', rough=0.22), metal('#ffcf5a', rough=0.2)
        with at(bx, (0.10, 0, 0)):
            box((0, 0, 0), (1.70, 1.25, 1.05), rd, bev=0.08); box((0, 0, 0.50), (1.80, 1.35, 0.14), gd, bev=0.04); box((0, 0, -0.50), (1.80, 1.35, 0.14), gd, bev=0.04); ball((0, -0.64, 0.0), (0.24, 0.06, 0.24), gd, n=20, m=12)
            lathe([(0, 0.56), (0.42, 0.56), (0.42, 0.64), (0, 0.64)], gd, n=28)
            # she dances if you turn it
            def tutu(): sheet(lambda u, v: v3(cos(u * TAU) * lerp(0.30, 0.78, v), sin(u * TAU) * lerp(0.28, 0.72, v), 0.40 - 0.05 * v + 0.07 * sin(u * TAU * 11) * v), 90, 6, cloth('#ff9fbc', wrinkle=0.5), closed=True, thick=0.025); ball((0, 0, 0.55), (0.31, 0.28, 0.14), felt('#f0668f'), n=20, m=10)
            up = ((-0.05, -0.10, 1.40), (0.05, -0.10, 1.40)); mouse((0, 0, 0.64), 0.82, turn=(crank * 0.9 if mode == 'turn' else 0.35), paws=((-0.34, -0.10, 1.12), (0.34, -0.10, 1.12)) if not awake else ((-0.12, -0.42, 0.70), (0.12, -0.42, 0.70)), eyes='happy' if not awake else 'open', body=tutu, tail=0, mouth=awake)
            ck = v3(0.90, 0, 0.0); r = 0.52; e = ck + v3(0.32, 0, 0); h = e + v3(0, cos(crank) * r, sin(crank) * r)
            tube([ck, e], 0.07, gd, n=8, s=1); tube([e, h], 0.065, gd, n=8, s=1); tube([h, h + v3(0.38, 0, 0)], 0.085, wood('#8f5a3a', axis=0), n=10, s=1); Tm = at.stack[-1].copy()
        P = lambda *p: np.array(at.stack[-1].inverted() @ (Tm @ Vector(p)))
        sl = lambda s: v3(1.16 * s, 0.02, 3.72 + 0.04 * bob); ar = dict(l=(1.6, 1.5), r=(0.50, 0.44, 0.36), s=0.52, cuff=knit('#8cc4e2', n1=30, n2=6, rib=True))
        if mode in ('turn', 'phew'): arm(sl(1), P(*(h + v3(0.40, 0.42, 0.12))), (1, 0.2, -0.5), kn, SKS, d=(-0.25, -0.95, -0.1), palm=(-0.9, 0.1, -0.3), curl=0.85, side=-1, thumb=0.9, **ar); arm(sl(-1), P(-0.96, 0.35, 0.0), (-1, 0.2, -0.4), kn, SKS, d=(0.18, -0.95, 0), palm=(1, 0, 0), curl=0.35, side=1, thumb=0.6, **ar)
        else:
            up = 0.0 if mode == 'freeze' else 0.25
            for s in (-1, 1): arm(sl(s), v3(1.95 * s, -1.15, 4.35 + up), (0.8 * s, 0.1, -1), kn, SKS, d=(0.18 * s, -0.12, 1), palm=(0, -1, 0), curl=0.05, side=-s, thumb=0.05, spread=1.7, **ar)


def rocked(r): return at((0, 0, 0), m=Matrix.Translation(Vector([float(q) for q in on(*CR)]) + Vector((RC * r, 0, RC))) @ Euler((0, r, 0)).to_matrix().to_4x4() @ Matrix.Translation(Vector((0, 0, -RC))))


def cradle(r, june='asleep', puff=0.0):
    wd, lt = wood('#d9a066', axis=0), wood('#e8b67c', axis=0); wv = wood('#c98f5a')
    with rocked(r):
        for y in (-0.92, 0.92): a = np.linspace(-0.50, 0.50, 15); tube(np.stack([np.sin(a) * RC, 0 * a + y, RC - np.cos(a) * RC + 0.16 + 0.10 * (np.abs(a) / 0.5) ** 6], 1), 0.16, wv, n=12, s=2)
        for x in (-1.55, 1.55):
            for y in (-0.88, 0.88): tube([(x, y, 0.35), (x * 1.02, y * 0.96, 1.15)], [0.13, 0.17], wv, n=12, s=2)
            tube([(x, -0.9, 0.42), (x, 0.9, 0.42)], 0.08, wv, n=8, s=1)
        # the box: outside up, inside down
        q = np.linspace(0, TAU, 60, endpoint=False); c, s = np.cos(q), np.sin(q); m = (np.abs(c) ** 7 + np.abs(s) ** 7) ** (-1 / 7)
        loft([np.stack([c * m * A, s * m * B, np.full(60, z)], 1) for z, A, B in ((0.95, 1.95, 0.72), (1.05, 2.02, 0.80), (2.45, 2.52, 1.12), (2.50, 2.50, 1.10), (2.50, 2.36, 0.98), (1.9, 2.1, 0.82))], lt, cap=(True, False)); ring(np.stack([c * m * 2.46, s * m * 1.07, np.full(60, 2.52)], 1), 0.10, wd, n=10, s=1, side=(0, 0, 1))
        for i in range(-3, 4): x = i * 0.58; tube([(x, -0.80 - 0.02, 1.12), (x * 1.2, -1.125, 2.36)], 0.055, wd, n=8, s=1)
        slab([(0, -0.30), (0.34, 0.10), (0.30, 0.30), (0.12, 0.34), (0, 0.22), (-0.12, 0.34), (-0.30, 0.30), (-0.34, 0.10)], 0.10, paint('#ef6f7a', rough=0.4), bev=0.03, y=0, s=4).matrix_world = at.stack[-1] @ Matrix.Translation((0.10, -1.10, 1.68)) @ Euler((-0.23, 0, 0)).to_matrix().to_4x4() @ at.stack[-1].inverted()
        # the hood, at her back
        slab([(-2.55, 2.3), (-2.68, 3.6), (-2.45, 4.65), (-1.75, 5.05), (-1.0, 4.7), (-0.45, 3.8), (0.1, 2.9), (0.9, 2.45)], 0.18, wd, bev=0.06, y=0.92, s=6)
        f = lambda u, v: v3(lerp(-2.62, -2.42 + 1.55 * sin(u * PI * 0.5), v) - 0.0, 1.0 - 1.35 * (1 - cos(u * PI * 0.5)), 2.5 + 2.45 * sin(u * PI * 0.5) ** 0.8 * (1 - 0.10 * v))
        ball((-1.45, 0.05, 2.62), (0.95, 0.78, 0.40), cloth('#ffffff', wrinkle=1.4), rot=(0, 0.12, 0), n=30, m=16)
        # the blanket
        flat = june in ('up', 'laugh'); H = 0.50 if flat else 0.86 + 0.09 * puff; x0 = -0.10 if flat else -0.72; bk = image('c-dots-pink', rough=0.95, rep=(0.55, 0.5), sheen=0.3, bump=0.6)
        def g(u, v):
            x = lerp(x0, 2.42, u); d = lerp(-1.30, 0.95, v); e = min(1, (1 - u) * 5) ** 0.6 * (0.80 + 0.20 * min(1, u * 6)); lump = 1 + 0.10 * sin(u * 9 + 1) * sin(v * 7)
            if v < 0.16: w = v / 0.16; return v3(x, -1.27 + 0.02 * sin(u * 30), lerp(2.30 + 0.05 * sin(u * 24), 2.62, w))
            w = (v - 0.16) / 0.84; return v3(x, lerp(-1.18, 0.95, w), 2.62 + H * e * sin(PI * min(1, w * 1.04)) ** 0.7 * lump)
        sheet(g, 44, 34, bk, thick=0.09)
        tube([g(0.0, v) + v3(0.0, 0, 0.05) for v in np.linspace(0.05, 0.97, 12)], 0.12, knit('#f58aa8', n1=14, n2=9), n=12, s=4)
        curl = lambda q: tube([(0, -0.15, 0.98), (0.10, -0.32, 1.22), (0.32, -0.30, 1.22), (0.30, -0.24, 1.02), (0.14, -0.26, 1.04)], [0.09, 0.09, 0.08, 0.065, 0.03], yarn(INK), n=8, s=5)
        if june == 'asleep' or june == 'flop': head((-1.42, -0.34, 3.10 + 0.02 * puff), 0.74, SKJ, rot=(-0.12, -0.42, 0.22), sk=Skull(jaw=0.02, cheek=0.20, long=0.96), eyes='closed', size=0.19, gap=0.34, ez=-0.02, brow=(-0.3, -0.06), browc=INK, browr=0.035, mouth='o' if june == 'flop' else 'smile', gape=0.2, mw=0.17, mz=-0.46, nose=0.12, nz=-0.18, blush=0.95, lash=True, hair=curl)
        else:
            lau = june == 'laugh'; on1 = knit('#ffd75a', '#fff3d0', n1=26, n2=8, stripe=0.6, duty=0.4); by = 0.10 if lau else 0
            Trunk([(-1.0, 0.0, 2.3), (-0.98, -0.02, 2.9), (-0.95, -0.05, 3.45 + by), (-0.95, -0.05, 3.72 + by)], [0.62, 0.66, 0.52, 0.30], on1, flat=(1, 0.85))
            for s in (-1, 1): sh = v3(-0.96 + 0.48 * s, -0.08, 3.42 + by); arm(sh, sh + (v3(0.62 * s, -0.25, 0.80) if lau else v3(0.72 * s, -0.45, 0.05)), (0.6 * s, 0, -1), on1, SKJ, l=(0.62, 0.58), r=(0.24, 0.23, 0.20), d=(0.35 * s, -0.2, 1) if lau else (0.8 * s, -0.4, 0.3), palm=(0, -1, 0.2), s=0.27, curl=0.1, side=-s, thumb=0.2, spread=1.6)
            head((-0.95, -0.22, 4.40 + by), 0.90, SKJ, rot=(-0.10, 0.14, -0.05) if lau else (0.0, 0, 0.0), sk=Skull(jaw=0.02, cheek=0.20, long=0.96), eyes='happy' if lau else 'wide', look=(0, 0.05), size=0.24 if lau else 0.27, gap=0.35, ez=0.0, brow=(-0.3, 0.06 if lau else 0.16), browc=INK, browr=0.04, mouth='laugh' if lau else 'smile', gape=1.1, mw=0.34 if lau else 0.15, mz=-0.42, nose=0.12, nz=-0.17, blush=0.95, lash=True, hair=curl, teeth=False)
        return np.array(at.stack[-1] @ Vector((2.35, -0.55, 2.62)))


def noor(hold, mode='doze', bob=0.0):
    kn = knit('#ffae52', n1=40, n2=5.0); tr = cloth('#7a68b8', '#a596dc', 'stripes', (12, 1), duty=0.25); sl = felt('#f5b8c8')
    with at(on(NOOR['x'], NOOR['d']), (0, 0, NOOR['turn'])):
        P = lambda p: np.array(at.stack[-1].inverted() @ Vector([float(q) for q in p])); st = mode in ('freeze', 'laugh'); u = 0.30 if st else 0; ln = 0.0 if st else 1
        for s in (-1, 1): leg((0.52 * s, 0.05, 3.65), (0.72 * s, 0.15 - 0.35 * (s < 0), 0.42), (0.2 * s, -1, 0), tr, sl, l=(1.75, 1.75), r=(0.70, 0.56, 0.48), toe=(0.22 * s, -1, 0), s=0.86, sole=felt('#e58aa6')); pompom_at = v3(0.72 * s + 0.16 * s, 0.15 - 0.35 * (s < 0) - 0.72, 0.62); ball(pompom_at, 0.19, felt('#fff6ee'), n=14, m=10)
        ball((0, 0.08, 3.42), (1.10, 0.86, 0.80), tr, n=30, m=20); collar((0, 0.05, 3.62), 1.13, knit('#ff9c4a', n1=52, n2=6, rib=True), h=0.34)
        T = Trunk([(0, 0.05, 3.62), (0, 0.02, 4.1), (-0.10 * ln, -0.18 * ln, 5.1 + u), (-0.22 * ln, -0.42 * ln, 5.95 + u), (-0.26 * ln, -0.48 * ln, 6.42 + u)], [1.17, 1.20, 1.14, 1.02, 0.50], kn, flat=(1.0, 0.78), caps=(0.2, 1))
        collar((-0.26 * ln, -0.50 * ln, 6.46 + u), 0.50, knit('#ff9c4a', n1=34, n2=6, rib=True), h=0.20)
        h0 = v3(-0.46 * ln - 0.02, -0.78 * ln - 0.12 * st, 7.42 + u + (0.05 * bob if not st else 0.05))
        rot = {'doze': (0.20 + 0.10 * bob, -0.33 - 0.15 * bob, 0.10), 'freeze': (0.0, 0.05, -0.35), 'laugh': (0, -0.06, 0.40), 'phew': (0.34, -0.30, 0.1)}[mode]
        head(h0, 1.20, SKN, rot=rot, sk=Skull(jaw=0.17, cheek=0.06), eyes={'doze': 'closed', 'phew': 'closed'}.get(mode, 'wide'), look={'freeze': (-0.55, -0.45), 'laugh': (0.05, 0)}.get(mode, (0, 0)), size=0.21, brow={'doze': (-0.2, 0.04), 'phew': (-0.45, 0.05)}.get(mode, (-0.35, 0.20)), browc=INK, browr=0.055, mouth={'doze': 'o', 'freeze': 'o', 'laugh': 'flat', 'phew': 'o'}[mode], gape={'doze': 0.22, 'freeze': 0.75}.get(mode, 0.15), mw=0.22, blush=0.6, lash=True, neck=0.1, lips='#b5505a', hair=lambda q: comb(q, INK, hl=(48, 58, 88, 122), crown=(0.1, 0.2, 1), n=54, long=1.35, free=62, lift=0.09, wave=0.03, flick=0.16))
        S = lambda s: v3(1.06 * s - 0.20 * ln, 0.0 - 0.40 * ln, 5.90 + u); ar = dict(l=(1.72, 1.65), r=(0.47, 0.42, 0.33), s=0.52, cuff=knit('#ff9c4a', n1=30, n2=6, rib=True))
        if not st:
            w = P(hold); arm(S(-1), w + v3(0.18, 0.35, 0.42), (-0.7, 0.4, -0.3), kn, SKN, d=(-0.28, -0.62, -0.70), palm=(-0.2, 0.55, -0.75), curl=0.45, side=1, thumb=0.6, **ar); arm(S(1), v3(1.42, -0.05, 3.10), (0.8, 0.3, 0), kn, SKN, d=(0.02, -0.05, -1), palm=(-1, 0, 0), curl=0.35, side=1, thumb=0.4, **ar)
        else:
            for s in (-1, 1): arm(S(s), v3(1.95 * s, -0.75, 6.45 + (0.35 if mode == 'laugh' else 0)), (0.8 * s, 0.1, -1), kn, SKN, d=(0.16 * s, -0.15, 1), palm=(0, -1, 0), curl=0.05, side=-s, thumb=0.05, spread=1.7, **ar)


def act(r=0.0, crank=0.6, bob=0.0, mode=None, a=0.0, b=0.0):
    noshadow(mobile, a, b)
    if mode is None: sam(crank, 'turn', bob); noor(cradle(r, 'asleep', bob), 'doze', bob)
    elif mode == 'up': sam(crank, 'freeze'); cradle(0.0, 'up'); noor(None, 'freeze')
    elif mode == 'laugh': sam(crank, 'laugh'); cradle(0.05, 'laugh'); noor(None, 'laugh')
    else: sam(crank, 'phew'); noor(cradle(0.0, 'flop', 0.5), 'phew')


LAYERS = {
    # one turn of the handle for every there-and-back of the cradle
    'family': [dict(r=0.18 * sin(i * TAU / 6 + 0.5), crank=0.6 + i * TAU / 6, bob=cos(i * TAU / 6)) for i in range(6)] + [dict(mode='up'), dict(mode='laugh'), dict(mode='phew')],
    'mobile': [dict(a=-0.42, b=1), dict(a=-0.22, b=-1), dict(a=0.22, b=1), dict(a=0.42, b=-1)],
}
CUT = {'family': (2, 18, 166, 121), 'mobile': (44, 0, 126, 48)}
