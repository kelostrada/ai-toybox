"""Vacant. To let since 1974. Plays the one instrument you don't have to touch."""
from props import *
from astronomer import mouse

TH = on(112, 36)            # the theremin
CHAIR = on(17, 40)
INK = '#1c3a3e'


@cached
def ghostly(hexs='#f6fff8', op=0.40, rim=0.80, glow=0.34, soft_=1.5, glowc='#dcffe9'):
    """Only the front of him, thicker towards the edges, hardly any shadow."""
    n = Nodes('ghostly'); n.set(color=lin(hexs), rough=0.9, spec=0.1, glow=glow, glowc=lin(glowc))
    f = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']; back = n.add('NewGeometry').outputs['Backfacing']; sh = n.add('LightPath').outputs['Is Shadow Ray']
    a = n.m1('ADD', op, n.m1('MULTIPLY', n.m1('POWER', f, soft_), rim), clampd=True)
    a = n.m1('MULTIPLY', n.m1('MULTIPLY', a, n.m1('SUBTRACT', 1.0, back)), n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', sh, 0.8)))
    mx = n.add('MixShader', {0: a, 1: n.add('BsdfTransparent'), 2: n.b}); n.t.links.new(mx.outputs[0], n.out.inputs[0]); return n.m


def dust(objs, hexs='#f7f3e6', voxel=0.10, smooth=14):
    """A sheet over something."""
    return fuse(objs, cloth(hexs, wrinkle=0.55, sheen=0.1), voxel=voxel, smooth=smooth)


def skirtring(cx, cy, z0, z1, r0, r1, flat=0.8, n=9, amp=0.07, ph=0.0, top=True):
    """Folds down to the floor."""
    a = np.arange(80) / 80 * TAU; R = []
    for v in np.linspace(0, 1, 14):
        r = lerp(r1, r0, v) * (1 + amp * (1 - v) * (np.sin(n * a + ph) + 0.5 * np.sin(5 * a + 1 + ph)))
        q = (np.abs(np.cos(a)) ** 3 + np.abs(np.sin(a)) ** 3) ** (-1 / 3)
        R.append(np.stack([cx + np.cos(a) * r * q, cy + np.sin(a) * r * flat * q, np.full(80, lerp(z0, z1, v))], 1))
    return loft(R, None)


def coveredchair():
    with at(CHAIR, (0, 0, 0.10)):
        dust([skirtring(0, 0, 0.12, 2.5, 2.0, 2.45, ph=0.6), box((0, 0.95, 3.9), (3.4, 0.9, 3.4), None, bev=0.4), ball((0, 0.95, 5.5), (1.65, 0.5, 0.62), None), tube([(-1.75, 1.0, 3.35), (-1.8, -1.2, 3.2)], 0.60, None), tube([(1.75, 1.0, 3.35), (1.8, -1.2, 3.2)], 0.60, None), box((0, -0.3, 2.3), (3.4, 2.6, 0.9), None, bev=0.3)])
        # somebody's
        for x, y, t in ((1.28, -2.30, 0.95), (-0.55, -2.75, 1.25)):
            with at((x, y, 0.36), (0, 0, -t)):
                shoe((0, 0, 0.0), (0, -1, 0), knit('#c8503a', '#f2d9a0', n1=16, n2=5, stripe=0.4), sole=felt('#6b4a38'), s=0.98); pompom((0, -0.80, 0.42), 0.20, '#fff0d0', n=50)


def coveredcat():
    """Nobody has told it."""
    c = on(150, 34); tb = knit('#e8924a', '#c8682c', n1=16, n2=9, stripe=0.45)
    with at(c, (0, 0, -0.12)):
        ears = [tube([(s * 0.55, -0.35, 3.75), (s * 0.80, -0.35, 4.42)], [0.40, 0.06], None, n=12) for s in (-1, 1)]
        dust([skirtring(0, 0, 0.10, 1.9, 1.15, 1.75, n=8, ph=0.2, flat=0.85), ball((0, 0, 2.0), (1.15, 1.0, 1.0), None), ball((0, -0.35, 3.25), (0.98, 0.85, 0.80), None), ball((0, -1.10, 3.05), (0.36, 0.25, 0.24), None), *ears], hexs='#f2efe0', voxel=0.08, smooth=9)
        # it had the idea first
        for s in (-1, 1):
            with at((s * 0.37, -1.10, 3.42), (0.12, 0, 0.28 * s)):
                ball((0, 0.02, 0), (0.235, 0.10, 0.235), clay('#4a2c2a', sss=0), n=22, m=14); ball((0, -0.05, 0), (0.17, 0.08, 0.18), gloss('#cfe45a', rough=0.08, coat=1.0), n=20, m=14); ball((-0.02, -0.11, 0), (0.045, 0.04, 0.125), gloss('#170d14', rough=0.05), n=12, m=8); ball((-0.06, -0.135, 0.06), 0.024, lampglow('#ffffff', 2), n=8, m=6)
        ball((0, -1.36, 3.10), (0.085, 0.05, 0.06), clay('#f08a98'), n=12, m=8)
        tube([(-1.2, -0.2, 0.30), (-2.0, -0.7, 0.26), (-2.7, -0.7, 0.42), (-2.95, -0.55, 0.95), (-2.7, -0.5, 1.35)], [0.20, 0.21, 0.21, 0.20, 0.17], tb, n=16)
        for s in (-1, 1): ball((s * 0.42, -1.62, 0.20), (0.30, 0.34, 0.20), felt('#e8924a'), n=20, m=12)


def theremin():
    wd, wd2 = wood('#8a5a3a', axis=0, rough=0.25, coat=0.5), wood('#a87444', axis=0, rough=0.25, coat=0.5); br = metal('#f4e6c0', rough=0.12); bk = gloss('#e8d6a8', rough=0.25)
    with at(TH):
        for i in range(3):
            a = i / 3 * TAU + PI / 2 + PI; tube([(0, 0, 1.05), (cos(a) * 0.62, sin(a) * 0.55, 0.45), (cos(a) * 1.15, sin(a) * 0.95, 0.10)], [0.13, 0.12, 0.10], wd2, n=12); ball((cos(a) * 1.15, sin(a) * 0.95, 0.09), (0.15, 0.15, 0.09), br, n=12, m=8)
        lathe([(0, 0.95), (0.15, 0.95), (0.20, 1.1), (0.11, 1.3), (0.11, 2.5), (0.24, 2.75), (0.45, 2.88), (0, 2.88)], wd2, n=24, s=2)
        box((0, 0, 3.50), (3.05, 1.55, 1.26), wd, bev=0.12); box((0, 0, 4.17), (3.25, 1.72, 0.14), wd2, bev=0.06); box((0, 0, 2.86), (3.2, 1.68, 0.12), wd2, bev=0.05)
        for i, x in enumerate((-0.85, -0.25, 0.35)):
            with at((x, -0.80, 3.42), (PI / 2, 0, 0)): lathe([(0, 0), (0.20, 0), (0.20, 0.10), (0.14, 0.16), (0, 0.16)], bk, n=24)
            tube([(x, -0.97, 3.42), (x + 0.12 * (i - 1), -0.97, 3.56)], 0.025, gloss('#3a2430'), n=6)
        ball((1.05, -0.80, 3.55), 0.13, lampglow('#ff8a5a', 5), n=14, m=10); ball((1.05, -0.80, 3.20), 0.09, lampglow('#9affc0', 4), n=12, m=8)
        # a hum you can see the edges of
        tube([(1.34, 0, 4.2), (1.34, 0, 8.55)], 0.075, br, n=12); ball((1.34, 0, 8.62), 0.15, br, n=16, m=10); lathe([(0, 0), (0.2, 0), (0.12, 0.18), (0, 0.18)], br, n=16).location = (TH[0] * 0, 0, 0)
        tube([(-1.5, -0.42, 3.55), (-2.55, -0.42, 3.55), (-2.95, -0.36, 3.56), (-3.05, 0.0, 3.58), (-2.95, 0.36, 3.60), (-2.55, 0.42, 3.60), (-1.5, 0.42, 3.60)], 0.085, br, n=12)


def torn():
    """The wallpaper has had enough. So had the one before it."""
    x = W(141, 0, 79)[0]; w = 1.22
    z = np.linspace(9.4, 12.6, 14); e = 0.10 * np.sin(z * 5) + 0.05 * np.sin(z * 11)
    V = np.r_[np.c_[x - w + e * 0.7, np.full(14, 7.972), z], np.c_[x + w - e, np.full(14, 7.972), z]]
    mk(V, [(i, i + 14, i + 15, i + 1) for i in range(13)], image('c-dots-pink', rough=0.9), uv=[q for i in range(13) for q in ((0, i / 13 * 0.5), (0.37, i / 13 * 0.5), (0.37, (i + 1) / 13 * 0.5), (0, (i + 1) / 13 * 0.5))], smooth=False)
    P = spline([(0.03, 9.3), (0.12, 10.0), (0.48, 10.55), (1.02, 10.45), (1.28, 9.7), (1.20, 8.7), (1.02, 7.9), (0.82, 7.45), (0.62, 7.45), (0.58, 7.75), (0.74, 7.88)], 7); rg = random.Random(4); jag = [rg.uniform(-1, 1) for _ in range(40)]
    def f(u, v):
        i = v * (len(P) - 1); k = min(int(i), len(P) - 2); q = lerp(P[k], P[k + 1], i - k); e = 2 * u - 1; ed = abs(e) ** 6 * (0.10 * jag[k % 40] + 0.05 * jag[(k * 7) % 40]); s = 1 - 0.42 * ease((v - 0.45) / 0.55)
        return v3(x + e * w * s + ed - 0.55 * ease((v - 0.35) / 0.65), 7.97 - q[0] - 0.10 * sin(u * PI * 2 + v * 4) * v, q[1] + 0.30 * e * v)
    sheet(f, 26, len(P), paint('#f7e6bd', rough=0.95), thick=0.035)


def build():
    FONTS.clear()       # a font does not survive the move to the next flat
    shell(image('w-ghost', rough=0.9, rep=(1.55, 1.25), bump=0.25, spec=0.15, tint=(0.60, 0.80, 0.74, 1)), 'planks', '#8d8570', skirt='#c4dccb', ceil='#dfeae0')
    torn(); theremin(); coveredchair(); coveredcat()
    ck = paint('#3f6a60', rough=0.9)
    for p in ([(21, 5), (25, 13), (22.5, 21), (28, 29), (27, 35)], [(25, 13), (30, 17), (31, 22)], [(22.5, 21), (18, 25)]): tube([W(x, y, 79.8) for x, y in p], [0.045] + [0.035] * (len(p) - 2) + [0.012], ck, n=6, s=3)
    # where a picture hung
    c = W(51, 29, 79.85); card(c, 2.75, 3.4, image('w-ghost', rough=0.9, rep=(0.30, 0.36), tint=(0.86, 1.02, 0.95, 1))); n = W(51, 12.5, 79.4); ball(n, 0.07, metal('#8a8078'), n=10, m=8)
    tube([n, n + v3(0.10, -0.02, -0.5), n + v3(-0.02, -0.02, -0.75)], 0.014, metal('#8a8078'), n=5)
    with at(W(31, 46, 79.3), (0, -0.07, 0)): card((0, 0, 0), 1.62, 2.16, image('ghost-calendar', rough=0.9)); box((0, 0.05, 0), (1.62, 0.06, 2.16), paint('#fff3dc'), bev=0.01); ball((0, -0.03, 1.02), 0.06, metal('#c8b8a0'), n=10, m=8)
    # to let; somebody has helped
    with at(W(146, 59, 74), (0.10, 0.07, 0)):
        wh, rd = paint('#fff8e6', rough=0.8), paint('#1f5a58', rough=0.8); box((0, 0.10, -1.4), (0.28, 0.14, 5.0), wood('#b98a5a', axis=2), bev=0.03); box((0, 0, 0), (2.9, 0.12, 1.55), wh, bev=0.03)
        for s in (-1, 1): box((0, -0.065, s * 0.68), (2.7, 0.02, 0.06), rd, bev=0)
        text('TO', 1.05, rd, c=(-0.72, -0.075, -0.05)); text('LET', 1.05, rd, c=(0.66, -0.075, -0.05)); tube([(-0.13, -0.09, -0.34), (-0.10, -0.09, 0.10)], 0.045, paint('#ff5a4a'), n=8); ball((-0.09, -0.09, 0.30), 0.065, paint('#ff5a4a'), n=8, m=6)
    # the post, since 1974
    rnd = random.Random(12)
    for i in range(11):
        p = on(rnd.uniform(41, 62), rnd.uniform(6, 20), 0.05 + 0.055 * i); m = paint(rnd.choice(['#fff6e2', '#f6e3c0', '#cfe4ea', '#f8d8c8']), rough=0.9)
        with at(p, (rnd.uniform(-0.05, 0.05), rnd.uniform(-0.05, 0.05), rnd.uniform(-0.6, 0.6))):
            box((0, 0, 0), (1.15, 0.78, 0.05), m, bev=0.015); box((0.40, 0.22, 0.03), (0.20, 0.24, 0.01), paint(rnd.choice(['#e0483a', '#3f7fae', '#f2a93a'])), bev=0)
            for j in range(2): box((-0.10, -0.02 - j * 0.12, 0.03), (0.46 - j * 0.14, 0.035, 0.008), paint('#7a6a70'), bev=0)
    # let, after all: one room, no view
    x = W(89, 0, 78)[0]; a = np.linspace(0, PI, 14); arch = lambda r, h: [(-r, 0.0)] + [(-cos(t) * r, h + sin(t) * r) for t in a] + [(r, 0.0)]
    with at((x, 7.78, 0.02)):
        slab(arch(0.36, 0.40), 0.06, wood('#a8683c', axis=2), bev=0.02); slab(arch(0.28, 0.38), 0.05, lampglow('#ffb84a', 2.6), bev=0.0, y=-0.03)
        with at((0.62, -0.02, 0.30)): box((0, 0, 0), (0.22, 0.05, 0.22), paint('#fff8e6'), bev=0.01); box((0, -0.03, 0.02), (0.12, 0.01, 0.03), paint('#e0483a'), bev=0)
    bulb((x, 7.2, 0.4), '#ffb050', 9, 0.15)
    # the electricity was never cut off
    b = W(104, 18, 46)
    with at(b):
        tube([(0, 0, 0.75), (0.03, 0, TOP - b[2])], 0.04, gloss('#5a3a30'), n=8); lathe([(0, 0.35), (0.19, 0.35), (0.21, 0.72), (0.12, 0.90), (0, 0.92)], gloss('#5a3a30', rough=0.3), n=24, s=2); lathe([(0, -0.42), (0.20, -0.38), (0.36, -0.12), (0.34, 0.12), (0.17, 0.38), (0, 0.38)], lampglow('#ffe2a0', 7), n=32, s=5); bulb((0, -0.2, -0.75), '#ffd08a', 420, 0.4)
    key(0.84, side=-1, cool='#9fe0ff', top=0.8); g = v3(W(66, 0, 32)[0], 3.0, 5.6); bulb(g, '#d4ffe6', 150, 1.1)


def spook(mat, lift=0.0, lean=0.0, sway=0.0, hands=None, pos=None, long=7.5, wide=1.0, elbows=None, root=(-1.02, 1.02)):
    """A good linen sheet. Returns where things on his face go."""
    C = v3(W(66, 0, 32)[0], 3.2, 0) if pos is None else np.asarray(pos, float); H = 9.35 + lift
    pr = spline([(0.0, 0.02), (0.05, 0.42), (0.20, 0.80), (0.55, 1.15), (1.15, 1.38), (2.0, 1.43), (3.1, 1.47), (4.6, 1.66), (6.2, 1.88), (7.5, 2.08)], 6); a = np.arange(84) / 84 * TAU
    rad_ = lambda d: float(np.interp(d, pr[:, 0], pr[:, 1])) * wide; cx = lambda d: lean * max(0, 1 - d / 7.5) ** 1.1 + sway * (d / 7.5) ** 2.2 * 0.75; fl = lambda d: lerp(0.93, 0.68, ease(d / 6.0))
    R = []
    for d, r in pr[::-1]:
        s = d / 7.5; A = 0.15 * ease((s - 0.34) / 0.66); w = 1 + A * (np.sin(7 * a + 0.6 + sway * 1.3 * s) + 0.45 * np.sin(4 * a + 2.0 - sway * s)); z = H - d * long / 7.5 + 0.30 * ease((s - 0.8) / 0.2) * np.sin(5 * a + 1.0 + sway * 1.6)
        R.append(np.stack([C[0] + cx(d) + np.cos(a) * r * wide * w, C[1] + np.sin(a) * r * wide * fl(d) * w, z + 0 * a], 1))
    ob = [loft(R, None)]
    for s, h in zip((-1, 1), hands or (None, None)):
        if h is None: continue
        S = v3(C[0] + cx(2.7) + root[0 if s < 0 else 1] * wide, C[1] - 0.25, H - 2.75); h = np.asarray(h, float); e = (S + h) / 2 + v3(0.10 * s, 0.0, -0.42) if not elbows else S + np.asarray(elbows[0 if s < 0 else 1], float)
        u = unit(h - e); ob.append(tube([S - v3(0.5 * s if abs(root[0]) > 0.5 or s > 0 else -0.3, 0, 0), S, e, h, h + u * 0.42], [0.70, 0.66, 0.54, 0.44, 0.26], None, n=22, s=7, flat=(1, 0.92)))
        ob.append(tube([S + v3(0, 0.05, -0.55), lerp(S, e, 0.6) + v3(0, 0.05, -0.42)], [0.50, 0.24], None, n=16, s=5))
    fuse(ob, mat, voxel=0.075, smooth=7)

    def on_(x, d, up=0.02):
        r = rad_(d); q = clamp(x / r, -0.98, 0.98); y = -sqrt(1 - q * q) * r * fl(d); ang = math.atan2(q * r, max(0.2, -y)); return (C[0] + cx(d) + x, C[1] + y - up, H - d * long / 7.5), (0, 0, ang * 0.9)
    return on_, H, C[0] + cx(1.2), C[1]


def ghostface(on_, x0=0.52, eyes='open', mouth='smile', m=0.0, blush=0.5, look=(0.05, 0.10), big=1.0, d0=1.95, brow=None, gap=0.42):
    ink = gloss(INK, rough=0.10, coat=0.8); pk = ghostly('#ff7f92', op=blush, rim=0.0, glow=0.25, glowc='#ff8fa0')
    for s in (-1, 1):
        p, r = on_(x0 + s * gap * big, d0)
        with at(p, r):
            if eyes == 'open':
                ball((0, 0, 0), (0.205 * big, 0.085, 0.315 * big), ink, n=26, m=18); ball((look[0] - 0.03, -0.075, look[1] + 0.02), (0.075 * big, 0.03, 0.09 * big), lampglow('#ffffff', 1.8), n=12, m=8); ball((look[0] + 0.05, -0.078, look[1] - 0.17), 0.028 * big, lampglow('#ffffff', 1.4), n=8, m=6)
            else:
                t = np.linspace(-1, 1, 9); tube(np.stack([t * 0.24 * big, 0 * t - 0.03, (0.10 if eyes == 'happy' else -0.06) * (1 - t * t) * 1.6], 1), [0.035, 0.06, 0.07, 0.06, 0.035], ink, n=8, s=2)
            if brow is not None: tube([(-0.17, -0.02, 0.52 + brow * s * 0.12), (0, -0.04, 0.58), (0.17, -0.02, 0.52 - brow * s * 0.12)], [0.03, 0.05, 0.03], ink, n=8, s=3)
        p, r = on_(x0 + s * 0.84 * big, d0 + 0.62, up=0.0)
        with at(p, r): ball((0, 0, 0), (0.25 * big, 0.06, 0.17 * big), pk, n=20, m=12)
    p, r = on_(x0, d0 + 0.80)
    with at(p, r):
        if mouth == 'o': ball((0, 0, -0.10), (0.15 + 0.10 * m, 0.08, 0.13 + 0.24 * m), ink, n=24, m=16); ball((0, -0.055, -0.14 - 0.13 * m), (0.09 + 0.06 * m, 0.035, 0.04 + 0.09 * m), clay('#ff8a94', rough=0.4), n=14, m=8)
        elif mouth == 'boo': ball((0, 0, -0.28), (0.46, 0.09, 0.42), ink, n=30, m=20); ball((0, -0.06, -0.50), (0.29, 0.05, 0.17), clay('#ff8a94', rough=0.4), n=20, m=12)
        elif mouth == 'wobble': t = np.linspace(-1, 1, 15); tube(np.stack([t * 0.26, 0 * t - 0.03, 0.05 * np.sin(t * 7)], 1), 0.045, ink, n=8, s=2)
        else: t = np.linspace(-1, 1, 11); tube(np.stack([t * 0.24, 0 * t - 0.03, 0.13 * t * t - 0.08], 1), [0.025, 0.05, 0.055, 0.05, 0.025], ink, n=8, s=2)


def hat(c, rot=(0, 0, 0), k=1.27):
    with at(c, rot, k): beanie(None, '#e0483a', '#fff4e4', pom='#fff4e4', stripe=0.5, tip=0.16, back=0.10)


def mini(p):
    """He has an admirer."""
    c = CHAIR + v3(-0.15, 0.95, 6.02); ck = cloth('#fffaf2', wrinkle=0.3); tl = [0, -0.26, 0.26, 0.0][p]; ink = gloss('#170d14', rough=0.08); up = 0.75 if p == 3 else 0.0
    with at(c, (0, tl, -0.1)):
        a = np.arange(48) / 48 * TAU; pr = spline([(0.0, 1.22), (0.20, 1.18), (0.42, 0.98), (0.50, 0.70), (0.56, 0.38), (0.70, 0.04)], 5); R = [np.stack([np.cos(a) * r * (1 + 0.16 * ease(1 - z / 0.9) * np.sin(6 * a + 1)), np.sin(a) * r * 0.9 * (1 + 0.16 * ease(1 - z / 0.9) * np.sin(6 * a + 1)), z + 0 * a + up], 1) for r, z in pr[::-1]]
        if p == 3:
            with at((0, 0, 0.02)): mouse((0, 0, 0), k=0.98, arms=((-0.42, -0.30, 0.98), (0.42, -0.30, 0.98)))
            fuse([loft(R, None), *[ball((s * 0.36, 0, 1.16 + up), (0.24, 0.12, 0.26), None) for s in (-1, 1)]], ck, voxel=0.045, smooth=4); return
        fuse([loft(R, None), *[ball((s * 0.36, 0, 1.16), (0.24, 0.12, 0.26), None, rot=(0, 0.3 * s, 0)) for s in (-1, 1)]], ck, voxel=0.045, smooth=4)
        for s in (-1, 1): ball((s * 0.16, -0.43, 0.80), (0.07, 0.04, 0.095), ink, n=12, m=8); ball((s * 0.16 - 0.015, -0.47, 0.83), 0.018, lampglow('#ffffff', 2), n=6, m=5); ball((s * 0.28, -0.42, 0.64), (0.07, 0.03, 0.045), clay('#ffa0a8'), n=10, m=6)
        ball((0, -0.475, 0.68), 0.045, clay('#e0707a', scale=3), n=10, m=6); tube([(0.5, 0.1, 0.06), (0.85, 0.05, 0.08), (1.08, 0.0, 0.26), (1.05, 0.0, 0.48)], [0.05, 0.045, 0.035, 0.02], clay('#f0a8a0', scale=2), n=8)


def act(near=None, side=0, idle=0, gag=0, m=0):
    """near: how close the right hand is to the aerial, 0..3. side: which way the hem is going."""
    mini(m)
    if gag:
        op = cloth('#fbfff8', wrinkle=0.4, sheen=0.1) if gag < 3 else ghostly('#f6fff8', op=0.62, rim=0.5)
        x = W(66, 0, 32)[0]
        if gag == 1:
            on_, H, hx, hy = spook(op, lift=0.75, sway=0.2, pos=(x, 2.2, 0), wide=1.06, hands=((x - 2.85, 0.9, 9.65), (x + 2.85, 0.9, 9.65)), elbows=((-1.35, -0.4, 0.45), (1.35, -0.4, 0.45)))
            ghostface(on_, x0=0.0, mouth='boo', big=1.22, blush=0.55, look=(0.04, 0.12), d0=2.1, gap=0.40); hat((hx, hy, H - 1.28), (0.10, -0.10, 0), 1.36)
        elif gag == 2:
            on_, H, hx, hy = spook(op, lift=-0.95, lean=-0.25, sway=-0.4, pos=(x, 2.6, 0), long=6.7, wide=1.04, hands=((x - 0.95, 0.62, 5.55), (x + 0.62, 0.62, 5.55)), elbows=((-1.05, -0.9, -1.25), (1.15, -0.9, -1.25)))
            ghostface(on_, x0=-0.12, mouth='none' if False else 'wobble', big=1.05, blush=0.98, look=(0.11, -0.10), d0=2.05, brow=1.0); hat((hx, hy, H - 1.30), (0.12, 0.10, 0), 1.31)
        else:
            on_, H, hx, hy = spook(op, lift=-0.55, lean=0.1, sway=0.5, pos=(x, 2.9, 0), long=7.0, hands=((x - 1.25, 1.35, 7.0), (x + 1.45, 1.35, 7.0)), elbows=((-1.25, -0.7, -0.7), (1.25, -0.7, -0.7)))
            ghostface(on_, x0=0.0, eyes='none', mouth='smile', blush=0.8, d0=2.15); hat((hx, hy - 0.02, H - 1.92), (0.13, 0.05, 0), (1.40, 1.36, 1.66))
        return
    mat = ghostly()
    if near is None:
        # nothing on the stand; he can wait
        lf = [0.0, -0.35, 0.35][idle]; sw = [0.0, -0.7, 0.7][idle]
        on_, H, hx, hy = spook(mat, lift=lf, lean=0.10 + 0.15 * sw, sway=sw, hands=(W(47, 74 - lf * 9, 28), W(97, 66 - lf * 9, 28)))
        ghostface(on_, x0=0.40, eyes='happy' if idle == 1 else 'open', mouth='smile'); return
    q = near / 3; sg = 1 if side else -1; lf = lerp(-0.35, 0.55, q)
    on_, H, hx, hy = spook(mat, lift=lf + 0.08 * sg, lean=lerp(-0.25, 0.55, q), sway=0.75 * sg, hands=(W(88, 71 - 7 * q, 31), W(lerp(100, 117, q), lerp(57, 45, q), 32)), root=(0.10, 1.02))
    ghostface(on_, x0=0.55, eyes='open' if near < 2 else 'happy', mouth='o', m=[0.9, 0.55, 0.45, 1.0][near], blush=0.6, brow=0.7 if near == 3 else None)


LAYERS = {
    # 0, 1: waiting. 2..9: four heights of note, hem to the left and to the right. 10: boo. 11: oh dear. 12: under the hat
    'ghost': [dict(idle=1), dict(idle=2), *[dict(near=n, side=s) for n in range(4) for s in (0, 1)], dict(gag=1), dict(gag=2), dict(gag=3)],
    'mini': [dict(m=1), dict(m=2), dict(m=3)],
}
CUT = {'mini': (2, 38, 30.5, 70), 'ghost': (30.5, 0, 168, 122)}
