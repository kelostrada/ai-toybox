"""Ida Quist: a red lamp, so as not to spoil her eyes for the dark."""
from props import *

# ---------- the slope of the roof, with a window in it. On this bench: x down along the wall, y towards the street, z out into the night
_a, _b, _c = W(77, 0, 79), W(5, 74, 79), v3(-5.0, 1.0, 12.75)
_e = unit(_b - _a); _f = (_c - _a) - _e * np.dot(_c - _a, _e); _f = unit(_f); _n = np.cross(_e, _f)
ROOF = Matrix(((_e[0], _f[0], _n[0], _a[0]), (_e[1], _f[1], _n[1], _a[1]), (_e[2], _f[2], _n[2], _a[2]), (0, 0, 0, 1)))
WIN = (3.0, 9.6, 1.15, 5.3)

EY, FAR = W(92.5, 58, 34), W(43.5, 16.5, 37)       # the eyepiece and the far end
AX = unit(FAR - EY); LEN = float(np.linalg.norm(FAR - EY))
DESK = 3.36
MUG = v3(5.95, 5.35, DESK + 0.12)


def mouse(c, turn=0.0, k=1.0, col='#a89aa0', rot=(0, 0), extra=None, asleep=False, arms=None):
    """Every house has one. About 1 high when it sits, looks along -Y."""
    m = felt(col, scale=2.0); pk = clay('#f0a8a0', scale=2); w = felt('#efe6e0', scale=2.0); ink = gloss('#170d14', rough=0.08)
    with at(c, (rot[0], rot[1], turn), k):
        ball((0, 0.05, 0.34), (0.32, 0.34, 0.37), m, n=22, m=16); ball((0, -0.12, 0.30), (0.22, 0.24, 0.27), w, n=18, m=12)
        for s in (-1, 1): ball((s * 0.18, -0.24, 0.05), (0.10, 0.19, 0.07), pk, n=12, m=8)
        tube([(0, 0.32, 0.12), (0.25, 0.55, 0.06), (0.60, 0.48, 0.10), (0.74, 0.22, 0.20)], [0.055, 0.045, 0.035, 0.015], pk, n=8)
        with at((0, -0.06, 0.80), (0.05, 0, 0)):
            ball((0, 0, 0), (0.27, 0.29, 0.25), m, n=22, m=16); ball((0, -0.22, -0.06), (0.15, 0.17, 0.12), w, n=16, m=10); ball((0, -0.39, -0.03), 0.055, clay('#e0707a', scale=3), n=12, m=8)
            for s in (-1, 1):
                with at((s * 0.24, 0.06, 0.24), (0.1, 0.35 * s, -0.25 * s)): ball((0, 0, 0), (0.20, 0.05, 0.21), m, n=20, m=14); ball((0, -0.035, 0), (0.14, 0.03, 0.15), pk, n=16, m=10)
                if asleep: t = np.linspace(-1, 1, 6); tube(np.stack([s * 0.12 + t * 0.05, -0.268 + 0 * t, 0.045 - 0.02 * np.cos(t * 1.5)], 1), 0.013, ink, n=6, s=1)
                else: ball((s * 0.115, -0.245, 0.055), (0.045, 0.035, 0.052), ink, n=12, m=8); ball((s * 0.115 - 0.012, -0.278, 0.075), 0.012, lampglow('#ffffff', 2), n=6, m=5)
        for s in (-1, 1):
            q = (s * 0.10, -0.38, 0.42) if not arms else arms[0 if s < 0 else 1]
            tube([(s * 0.24, -0.08, 0.52), (s * 0.27, -0.26, 0.44), q], [0.075, 0.065, 0.055], m, n=8); ball(q, 0.055, pk, n=8, m=6)
        if extra: extra()


def star3(r=0.55, d=0.24, k=2.2, col='#ffd75e'):
    p = [(sin(i * PI / 5) * (r if i % 2 == 0 else r * 0.50), cos(i * PI / 5) * (r if i % 2 == 0 else r * 0.50)) for i in range(10)]
    slab(p, d, lampglow(col, k), bev=0.07, y=-d / 2)


def mug(c, hexs='#3f7fae', spots='#fff3d8', tea='#8a4a20'):
    with at(c):
        en = gloss(hexs, rough=0.14, coat=0.9)
        lathe([(0, 0.0), (0.42, 0.0), (0.47, 0.05), (0.49, 0.25), (0.49, 0.92), (0.455, 0.94), (0.44, 0.90), (0.43, 0.2), (0, 0.18)], en, n=40)
        lathe([(0, 0.78), (0.44, 0.78)], gloss(tea, rough=0.08), n=28); hoop(0.475, 0.025, gloss(spots), axis='z').location = (0, 0, 0.935)
        tube([(0.47, 0, 0.74), (0.78, 0, 0.72), (0.80, 0, 0.36), (0.47, 0, 0.28)], 0.065, en, n=12, s=6)
        for i in range(9):
            a = -PI / 2 + (i % 3 - 1) * 0.62 + (0.31 if (i // 3) % 2 else 0); z = 0.24 + (i // 3) * 0.23
            with at((cos(a) * 0.492, sin(a) * 0.492, z), (0, 0, a + PI / 2)): slab([(sin(j * PI / 5) * (0.075 if j % 2 == 0 else 0.034), cos(j * PI / 5) * (0.075 if j % 2 == 0 else 0.034)) for j in range(10)], 0.01, gloss(spots), y=-0.008, bev=0)


def roof():
    pl = image('w-astronomer', rough=0.7, rep=(1.3, 1.0), tint=(0.80, 0.74, 0.86, 1)); a0, a1, b0, b1 = WIN; fr = paint('#eab08a', rough=0.45)
    with at(m=ROOF):
        U = lambda a, b: ((a + 3) / 18, b / 14)
        for q in ([(-3, 0), (16, 0), (16, b0), (-3, b0)], [(-3, b1), (16, b1), (16, 11), (-3, 11)], [(-3, b0), (a0, b0), (a0, b1), (-3, b1)], [(a1, b0), (16, b0), (16, b1), (a1, b1)]):
            mk([(x, y, 0) for x, y in q], [(3, 2, 1, 0)], pl, uv=[U(*p)[::-1] for p in q][::-1], smooth=False)
        box((6, -0.05, -0.12), (22, 0.50, 0.50), wood('#5a2430', axis=0, rough=0.5), bev=0.08)
        for y in (b0, b1): box(((a0 + a1) / 2, y, -0.02), (a1 - a0 + 0.5, 0.34, 0.5), fr, bev=0.06)
        for x in (a0, a1): box((x, (b0 + b1) / 2, -0.02), (0.34, b1 - b0 + 0.3, 0.5), fr, bev=0.06)
        box(((a0 + a1) / 2, (b0 + b1) / 2, 0.08), (0.16, b1 - b0, 0.16), fr, bev=0.04)
        mk([(a0 - 1, b0 - 2, 0.9), (a1 + 1, b0 - 2, 0.9), (a1 + 1, b1 + 2, 0.9), (a0 - 1, b1 + 2, 0.9)], [(0, 1, 2, 3)], image('astronomer-sky', glow=1.15, rough=1.0), uv=[(0, 0), (0, 1), (1, 1), (1, 0)], smooth=False)
        # snow that has settled on the lower edge
        rnd = random.Random(3)
        for i in range(12): t = i / 11; ball((a1 - 0.15 - rnd.uniform(0, 0.25), lerp(b0 + 0.2, b1 - 0.1, t), 0.22), (rnd.uniform(0.30, 0.55), rnd.uniform(0.30, 0.42), 0.26), snow(), n=16, m=10)
        bulb((8.2, 3.0, 0.75), '#c4d6ff', 30, 0.3)


def telescope():
    br = metal('#f0c46a', rough=0.22); en = gloss('#f3dcae', rough=0.22, coat=0.6); dk = gloss('#5a3230', rough=0.3); wd = wood('#9a5a38', axis=2, rough=0.35)
    with at(m=basis(EY, AX, (0, -1, 0))):
        lathe([(0, 0.0), (0.20, 0.0), (0.27, 0.03), (0.28, 0.12), (0.24, 0.20), (0.24, 0.62), (0.30, 0.66), (0.30, 0.78), (0.24, 0.80)], dk, n=32)
        lathe([(0.24, 0.72), (0.27, 0.80), (0.27, 2.35)], br, n=36); lathe([(0.27, 2.2), (0.42, 2.28), (0.45, 2.36), (0.45, 2.75), (0.42, 2.82), (0.60, 3.02)], dk, n=40)
        for s in (-1, 1): tube([(s * 0.40, 0, 2.55), (s * 0.74, 0, 2.55)], 0.07, br, n=10); lathe([(0, -0.09), (0.19, -0.09), (0.21, 0), (0.19, 0.09), (0, 0.09)], dk, n=20).data.transform(Matrix.Identity(4))
        lathe([(0.56, 3.0), (0.62, 3.04), (0.62, LEN - 1.5)], en, n=52)
        for z in (3.10, 4.55, LEN - 1.62): lathe([(0.61, z - 0.12), (0.68, z - 0.10), (0.68, z + 0.10), (0.61, z + 0.12)], br, n=52)
        lathe([(0.60, LEN - 1.6), (0.80, LEN - 1.5), (0.82, LEN - 1.42), (0.82, LEN - 0.08), (0.78, LEN), (0.70, LEN), (0.70, LEN - 0.4)], dk, n=52)
        lathe([(0, LEN - 0.36), (0.71, LEN - 0.36)], lampglow('#6f9cff', 0.7), n=40)
        # finder
        tube([(-0.02, 0.72, 3.3), (-0.02, 0.72, 4.9)], 0.13, br, n=16, caps=(0.2, 0.2))
        for z in (3.55, 4.6): tube([(0, 0.55, z), (0, 0.72, z)], 0.05, dk, n=8)
        m = here((0, 0, 3.75))
    q = v3(*m) - v3(0, 0, 0.78); box(q + v3(0, 0, 0.28), (0.62, 0.95, 0.62), dk, bev=0.12); ball(q - v3(0, 0, 0.12), 0.34, br, n=24, m=16)
    for x, d in ((57, 24), (80, 20), (88, 58)):
        e = on(x, d); w = unit(e - q); tube([q - v3(0, 0, 0.15) + w * 0.2, q + (e - q) * 0.55], 0.17, wd, n=12); tube([q + (e - q) * 0.45, e + v3(0, 0, 0.05)], [0.13, 0.10], wd, n=12); ball(q + (e - q) * 0.52, (0.21, 0.21, 0.15), br, n=14, m=10); ball(e + v3(0, 0, 0.08), 0.13, dk, n=12, m=8)
    # somebody else is counting too
    p = EY + AX * 4.05; u = unit(np.cross(np.cross(AX, (0, 0, 1)), AX))
    def tiny():
        with at((-0.10, -0.34, 0.88), (1.0, 0, 0.12)): lathe([(0, 0), (0.07, 0), (0.07, 0.26), (0.10, 0.27), (0.10, 0.56), (0.13, 0.57), (0.13, 0.84), (0, 0.80)], gloss('#2fa39a', rough=0.2), n=18); hoop(0.135, 0.02, metal('#ffd98a'), axis='z').location = (0, 0, 0)
    with at(p + u * 0.60, (0, -0.40, 0)): mouse((0, 0, 0), turn=-0.62, k=1.38, col='#bdb0b4', extra=tiny, arms=[(-0.10, -0.62, 0.92), (0.06, -0.50, 0.90)])


def desk():
    wd = wood('#8a3f3a', axis=0, rough=0.4); wd2 = wood('#7a3634', axis=2)
    x0, x1, y0, y1 = 4.75, 9.7, 4.75, 7.7
    box(((x0 + x1) / 2, (y0 + y1) / 2, DESK), (x1 - x0, y1 - y0, 0.24), wd, bev=0.06); box(((x0 + x1) / 2, y0 + 0.25, DESK - 0.38), (x1 - x0 - 0.5, 0.12, 0.55), wd, bev=0.03)
    for x in (x0 + 0.3, x1 - 0.5):
        for y in (y0 + 0.3, y1 - 0.4): tube([(x, y, DESK - 0.1), (x, y, 0)], [0.17, 0.11], wd2, n=12)
    mug(MUG)
    # the red lamp
    c = v3(7.45, 6.0, DESK + 0.12); br = metal('#d9a45a', rough=0.25)
    with at(c):
        lathe([(0, 0), (0.62, 0), (0.62, 0.08), (0.30, 0.20), (0.09, 0.34), (0.07, 1.55), (0, 1.56)], br, n=36, s=3)
        lathe([(1.02, 1.42), (1.00, 1.60), (0.84, 2.08), (0.52, 2.38), (0.12, 2.48), (0, 2.49)], lampglow('#f0301c', 0.85), n=48, s=4); hoop(1.02, 0.045, br, axis='z').location = (0, 0, 0)
        ball((0, 0, 1.62), 0.26, lampglow('#ff7a50', 5), n=18, m=12); bulb((0, -0.1, 1.2), '#ff3a22', 200, 0.35); bulb((0, 0.6, 3.1), '#ff4a30', 60, 0.4)
    # what she has read about it
    rnd = random.Random(4); z = DESK + 0.12
    for i, (w, h, col) in enumerate(((1.75, 0.34, '#d9a078'), (1.55, 0.30, '#5f3a66'), (1.6, 0.26, '#e0b05a'))):
        with at((8.95 + rnd.uniform(-.06, .06), 5.6, z + h / 2), (0, 0, rnd.uniform(-0.2, 0.2))): box((0, 0, 0), (w, 1.25, h), cloth(col, wrinkle=0.3), bev=0.04); box((0, -0.03, 0), (w - 0.12, 1.24, h - 0.10), paint('#f6ead0', rough=0.9), bev=0.02)
        z += h
    # a biscuit, bitten
    with at(MUG + v3(-0.72, -0.35, 0)): lathe([(0, 0.02), (0.30, 0.02), (0.36, 0.05), (0.2, 0.04), (0, 0.04)], gloss('#f7ead2'), n=28); ball((0.0, 0, 0.10), (0.22, 0.22, 0.06), clay('#d99a52', rough=0.8), n=16, m=8)


def build():
    shell('w-astronomer', 'planks', '#7a3a34', skirt='#a04a44', ceil='#a86058', crown='#8a3a3c', rep=(1.0, 1.0))
    roof(); telescope(); desk()
    framed(W(124, 31, 79), 5.7, 4.12, 'p-starchart', frame='#eab08a', fw=0.2, mat='paint')
    framed(W(87, 21, 79), 1.85, 2.2, 'astronomer-slate', frame='#b5764a', fw=0.13, rot=-0.05)
    q = on(100, 26); loft([[v3(q[0] + cos(a) * r * 1.5, q[1] + sin(a) * r * 0.75, h) for a in np.linspace(0, TAU, 64, endpoint=False)] for r, h in ((3.1, 0.0), (3.1, 0.09), (3.0, 0.12), (0.05, 0.12))], felt('#4a4a86'), cap=(False, True))
    a = np.linspace(0, TAU, 80, endpoint=False)
    for r, c in ((3.05, '#f2c66a'), (2.65, '#d9604a')): ring(np.stack([q[0] + np.cos(a) * r * 1.5, q[1] + np.sin(a) * r * 0.75, np.full(80, 0.13)], 1), 0.10, yarn(c, twist=5), s=1, side=(0, 0, 1))
    # the piano stool she never gave back
    with at(on(122, 36)):
        lathe([(0, 1.95), (1.05, 1.95), (1.18, 2.05), (1.20, 2.25), (1.08, 2.42), (0, 2.50)], felt('#d9604a'), n=40, s=3); hoop(1.16, 0.05, yarn('#f2c66a'), axis='z').location = (0, 0, 0) if False else (0, 0, 0)
        tube([(0, 0, 2.0), (0, 0, 0.9)], 0.17, wood('#8a5038'), n=14)
        for i in range(4): t = i * PI / 2 + 0.5; tube([(0, 0, 1.0), (cos(t) * 0.6, sin(t) * 0.6, 0.72), (cos(t) * 1.05, sin(t) * 1.05, 0.08)], [0.15, 0.13, 0.11], wood('#8a5038'), n=12)
    key(0.80, side=-1, cool='#a8a0ff', fill=0.9, top=0.8, low=1.0)
    soft((-3, -9, 9), W(104, 62, 36), 3, '#ffe2c0', 520, spread=70)


def act(n=None, gag=0):
    """n: how many fingers. gag 1: plop. 2: fishing. 3: look!"""
    sk = '#e6ab84'; sw = knit('#e9b95e', n1=34, n2=6.5); swr = knit('#e9b95e', n1=26, n2=7, rib=True); tr = cloth('#6a62a8', wrinkle=1.6); hr = '#5e2f48'
    hip = v3(4.30, 3.60, 2.98); S = v3(3.12, 3.92, 5.12); ph = -0.98
    if gag == 1: S = v3(3.75, 3.70, 5.55); ph = 0.05
    if gag == 2: S = v3(3.80, 3.55, 5.50); ph = 0.30
    if gag == 3: S = v3(3.95, 3.70, 5.62); ph = 0.10
    sd = v3(cos(ph), sin(ph), 0)
    # legs
    for s in (1, -1):
        h = hip + v3(-0.25, -0.40 if s > 0 else 0.45, -0.02); leg(h, (2.05 if s > 0 else 1.45, 2.35 if s > 0 else 3.7, 0.50), (-1, -0.2, 0.9), tr, felt('#3fa8a0'), l=(1.95, 2.35), r=(0.66, 0.56, 0.46), toe=(-0.85, -0.55, 0), sole=felt('#f4e6c8'), s=0.86, sock=knit('#f2dca6', '#d9604a', n1=20, stripe=0.4))
    T = Trunk([hip + v3(0.02, 0, -0.25), hip + v3(0, 0, 0.35), lerp(hip, S, 0.55) + v3(0.10, 0, 0.10), S + v3(0, 0, -0.10), S + v3(-0.22 if not gag else 0, -0.02, 0.36)], [1.12, 1.20, 1.10, 0.95, 0.52], sw, side=sd, flat=(1.0, 0.84))
    T.patch(-180, 180, 0.0, 0.10, swr, up=0.05, thick=0.10, nu=44, nv=5)
    # head
    r = 1.20
    if not gag:
        rot = (-0.26, -0.16, -0.60); R = np.array(Euler(rot).to_matrix()); c = EY - AX * 0.02 - R @ v3(-0.33, -1.00, 0.10) * r
        kw = dict(eyes=('open', 'happy') if n else ('open', 'closed'), look=(-0.2, 0.2), brow=(-0.35, 0.14) if n else (0.35, -0.02), mouth='grin' if n else 'smirk', mw=0.27)
    else:
        c = S + v3((0.15, 0.42, 0.10)[gag - 1], -0.14, (1.52, 1.42, 1.55)[gag - 1]); rot = ((0.16, 0.12, 0.62), (0.30, 0.22, 0.72), (-0.18, -0.10, 0.42))[gag - 1]
        kw = (dict(eyes='wide', look=(0.75, -0.65), brow=(-0.3, 0.26), mouth='o', gape=1.0), dict(eyes='half', look=(0.7, -0.6), brow=(0.2, 0.05), mouth='smirk', mw=0.24), dict(eyes='happy', brow=(-0.35, 0.18), mouth='laugh', gape=1.0, mw=0.36))[gag - 1]

    def pencil(k):
        with at((0.30, 0.42, 1.02), (0.35, 1.02, 0.25)):
            tube([(0, 0, -0.95), (0, 0, 0.72)], 0.062, gloss('#ffcf4a', rough=0.3), n=6, caps=(0, 0)); tube([(0, 0, 0.72), (0, 0, 0.92)], [0.062, 0.012], wood('#f0cfa0'), n=8, caps=(0, 0)); tube([(0, 0, -1.10), (0, 0, -0.95)], 0.066, clay('#f08a90'), n=8)
    head(c, r, sk, rot=rot, sk=Skull(jaw=0.18, cheek=0.06), browc=hr, browr=0.055, mz=-0.46, neck=0.05 if gag else None, lash=True, nose=(0.17, 0.22, 0.17), blush=0.6,
         hair=lambda k: (comb(k, hr, hl=(40, 60, 96, 128), crown=(0.1, 0.45, 1.0), n=74, r=0.062, lift=0.12, rough=0.09), bun(k, hr, c=(0.05, 0.46, 1.14), r=0.50), loose(k, hr)), extra=pencil, **kw)
    nk = S + v3(-0.20 if not gag else 0.02, -0.03, 0.42); collar(nk, 0.58, swr, rot=(0.15, 0.35 if not gag else 0, 0), h=0.24)
    # her right hand, on the focus
    sh = S - sd * 0.98 + v3(0, 0, -0.12)
    if gag != 3:
        k = EY + AX * 2.05 + v3(0.05, 0.10, -0.62); arm(sh, k, (0.2, 0.3, -1), sw, sk, l=(1.75, 1.65), r=(0.50, 0.44, 0.36), d=(-0.35, -0.25, 0.85), palm=(-0.35, -0.55, 0.45), s=0.60, curl=0.72, side=1, cuff=swr, thumb=0.6)
    else: arm(sh, S + v3(-1.05, -0.95, 0.55), (-0.6, -0.2, -0.8), sw, sk, l=(1.55, 1.40), r=(0.50, 0.44, 0.36), d=(0.25, -0.25, 1), palm=(0.4, -0.9, 0), s=0.60, curl=0.15, side=1, cuff=swr, spread=2.2, thumb=0.1)
    # her left hand
    sh = S + sd * 0.98 + v3(0, 0, -0.12)
    if n is None and not gag: arm(sh, hip + v3(-1.15, -0.92, 0.72), (0.9, -0.5, 0.1), sw, sk, l=(1.45, 1.45), r=(0.50, 0.44, 0.36), d=(-0.80, -0.15, -0.42), palm=(-0.2, 0.2, -1), s=0.60, curl=0.35, side=1, cuff=swr)
    elif not gag:
        up = (0, 0.12, 0.05, 0.16, 0.10)[n]; cu = [0.02 if i < n else 1.02 for i in range(4)]
        arm(sh, v3(5.05, 2.55, 5.72 + up), (0.75, -0.2, -0.75), sw, sk, l=(1.5, 1.55), r=(0.50, 0.44, 0.36), d=(0.10, -0.06, 1), palm=(-0.12, -1, 0), s=0.80, curl=cu, side=-1, cuff=swr, thumb=1.0 if n < 4 else 0.7, spread=1.7)
    elif gag == 1: arm(sh, S + v3(1.15, -1.05, 0.30), (0.7, -0.1, -0.8), sw, sk, l=(1.5, 1.40), r=(0.50, 0.44, 0.36), d=(0.3, -0.15, 1), palm=(-0.2, -0.95, 0), s=0.66, curl=0.12, side=-1, cuff=swr, spread=2.4, thumb=0.0)
    elif gag == 2: arm(sh, MUG + v3(-0.36, -0.30, 1.62), (0.5, -0.4, -0.7), sw, sk, l=(1.05, 1.0), r=(0.50, 0.44, 0.36), d=(0.30, 0.22, -1), palm=(-0.8, 0.4, -0.2), s=0.70, curl=0.35, side=1, cuff=swr)
    else:
        w = v3(5.35, 2.70, 6.30); arm(sh, w, (0.8, -0.2, -0.6), sw, sk, l=(1.5, 1.55), r=(0.50, 0.44, 0.36), d=(0.12, -0.05, 1), palm=(-0.10, -1, 0), s=0.78, curl=(0.30, 0.75, 0.95, 1.0), side=-1, cuff=swr, thumb=0.45)
        with at(w + v3(0.02, -0.36, 1.45), (0, 0.16, 0)): star3(0.72, 0.30, 2.6); bulb((0, -0.9, 0), '#ffdf90', 46, 0.4)


def loose(k, col):
    m = yarn(col, twist=5)
    for a, p, l in ((0.62, 52, 0.62), (0.95, 60, 0.75), (-0.55, 50, 0.55), (0.25, 44, 0.42), (1.5, 88, 0.55), (-1.45, 86, 0.5)):
        q = k.pt(polar(p, a), 0.05)[0]; o = unit(v3(q[0], q[1], 0)); tube([q, q + o * 0.14 + v3(0, 0, 0.02), q + o * 0.16 + v3(0.10 * (1 if a > 0 else -1), 0, -0.5 * l), q + o * 0.06 + v3(0.05 * (1 if a > 0 else -1), 0, -0.9 * l)], [0.05, 0.055, 0.045, 0.012], m, n=6, s=4)
    for i in range(5):
        a = i * 1.3; tube([(0.05 + 0.3 * cos(a), 0.46 + 0.3 * sin(a), 1.42), (0.05 + 0.55 * cos(a), 0.46 + 0.5 * sin(a), 1.72 - 0.05 * i)], [0.05, 0.012], m, n=6, s=4)


LAYERS = {
    # 0: nearly... 1-4: one, two, three, four. 5: plop, 6: where is it, 7: there
    'ida': [dict(n=0), dict(n=1), dict(n=2), dict(n=3), dict(n=4), dict(gag=1), dict(gag=2), dict(gag=3)],
}
