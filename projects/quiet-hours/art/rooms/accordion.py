"""Yusuf Demir. The kettle is always on."""
from props import *

D = 34
CX = 72


def jar(x, y, z, r, h, fill, lid='#8f5a3a', level=0.8):
    with at((x, y, z)):
        lathe([(0, 0.02), (r * 0.92, 0.02), (r, 0.08), (r, h * 0.82), (r * 0.8, h * 0.95), (r * 0.8, h)], glass('#eefaff'), n=28)
        lathe([(0, 0.05), (r * 0.88, 0.05), (r * 0.92, 0.1), (r * 0.92, h * level), (0, h * level + 0.03)], clay(fill, rough=0.6, lumps=2.0, sss=0.1), n=24)
        lathe([(0, h - 0.03), (r * 0.88, h - 0.03), (r * 0.9, h + 0.03), (r * 0.9, h + 0.16), (r * 0.8, h + 0.2), (0, h + 0.2)], wood(lid, axis=0), n=24)


def build():
    shell('w-accordion', 'checks', ('#efe2c6', '#c25a38'), skirt='#f2c14a', rep=(1.0, 1.0), side=None, crown='#f2c14a', wrough=0.32)
    y = BACK / 10
    z = W(0, 60, BACK)[2]; box((0, y - 0.05, z), (2 * SIDE, 0.10, 0.42), gloss('#f2c14a', rough=0.25), bev=0.03)
    pendant(58, 14, 46, '#f2c14a', r=1.05, power=300)
    # chillies on a string
    a, b = W(8, 8, 70), W(40, 13, 70); m = (a + b) / 2 - v3(0, 0, 0.45)
    P = spline([a, m, b], 12); tube(P, 0.035, yarn('#8a5a34'), n=6, raw=True)
    rnd = random.Random(3)
    for i in range(13):
        p = P[int(lerp(1, len(P) - 2, i / 12))]; c = ['#c8241f', '#d9402f', '#b81f22', '#e0632a'][i % 4]; s = rnd.uniform(0.85, 1.15); w = rnd.uniform(-0.25, 0.25)
        tube([p, p + v3(0, -0.05, -0.16)], 0.045, clay('#5f8a3a'), n=6)
        tube([p + v3(0, -0.05, -0.12), p + v3(w * 0.3, -0.1, -0.5 * s), p + v3(w, -0.08, -1.0 * s), p + v3(w * 1.9, -0.05, -1.28 * s)], [0.13, 0.17, 0.12, 0.02], gloss(c, rough=0.22, coat=0.7), n=12)
    # jars
    x, z = shelf(103, 163, 35, '#8f5a3a', depth=1.5)
    for px, col, h, r in ((108, '#c8402f', 1.0, 0.44), (118, '#f3ead8', 1.35, 0.46), (128, '#2f7f66', 1.0, 0.44), (138, '#f2b83a', 1.4, 0.46), (148.5, '#8a3f6a', 1.12, 0.44), (157.5, '#d98a4a', 0.95, 0.42)):
        q = W(px, 35, BACK - 8); jar(q[0], q[1], z, r, h, col)
    stove()
    # the little table and the tea
    p = on(20, 40); wd = wood('#7a4a2c', axis=0); zt = 2.75
    with at(p):
        lathe([(0, zt), (1.35, zt), (1.42, zt + 0.06), (1.42, zt + 0.16), (1.35, zt + 0.22), (0, zt + 0.22)], wd, n=48)
        for i in range(3):
            a = i / 3 * TAU + 0.5; tube([(cos(a) * 0.55, sin(a) * 0.55, zt), (cos(a) * 1.05, sin(a) * 1.05, 0)], [0.13, 0.10], wood('#7a4a2c'), n=12)
    with at(p + v3(-0.25, -0.2, zt + 0.22)):
        lathe([(0, 0.02), (0.45, 0.02), (0.74, 0.12), (0.77, 0.15), (0.45, 0.07), (0, 0.06)], gloss('#fff6ea'), n=40)
        prof = [(0.0, 0.10), (0.30, 0.10), (0.36, 0.18), (0.38, 0.36), (0.25, 0.62), (0.27, 0.78), (0.37, 1.05)]
        lathe(prof, glass('#fff4ee'), n=32, s=4); lathe([(0, 0.13)] + [(r * 0.90, zz) for r, zz in prof[1:-1]] + [(0.31, 0.92), (0, 0.92)], glass('#c0300f', rough=0.0, ior=1.33), n=32)
        lathe([(0, 0.14), (0.27, 0.14), (0.33, 0.20), (0.34, 0.36), (0.22, 0.62), (0.24, 0.78), (0.29, 0.90), (0, 0.90)], lampglow('#b3260a', 0.35), n=28)
    for i, (a, b) in enumerate(((0.62, -0.42), (0.85, -0.12))):
        box(p + v3(a, b - 0.2, zt + 0.35), (0.26, 0.26, 0.26), paint('#fffaf0', rough=0.8), rot=(0, 0, 0.4 + i))
    # braided rug under the stool
    q = on(CX, D + 2); loft([[v3(q[0] + cos(a) * r * 1.28, q[1] + sin(a) * r * 0.82, h) for a in np.linspace(0, TAU, 72, endpoint=False)] for r, h in ((3.05, 0.0), (3.05, 0.10), (2.9, 0.14), (0.05, 0.14))], felt('#2a6a7a'), cap=(False, True))
    for r, c in ((2.95, '#f2c14a'), (2.55, '#c8402f'), (1.9, '#f0e2c4'), (1.35, '#2a5a7a')):
        a = np.linspace(0, TAU, 80, endpoint=False); ring(np.stack([q[0] + np.cos(a) * r * 1.28, q[1] + np.sin(a) * r * 0.82, np.full(80, 0.15)], 1), 0.13, yarn(c, twist=5), s=1, side=(0, 0, 1))
    key(0.9, side=-1)
    # stool
    with at(on(CX, D + 6)):
        lathe([(0, 2.95), (1.25, 2.95), (1.35, 3.02), (1.38, 3.14), (1.28, 3.26), (0, 3.28)], wood('#8f5a3a', axis=0), n=44, s=2)
        for i in range(4): a = i / 4 * TAU + PI / 4; tube([(cos(a) * 0.8, sin(a) * 0.8, 3.0), (cos(a) * 1.25, sin(a) * 1.25, 0.12)], [0.16, 0.12], wood('#74452b'), n=12)


def stove():
    c = W(139, 72, 34); x = c[0]; y0 = c[1]; en = gloss('#fbf3e2', rough=0.16, coat=0.8); dk = gloss('#3f444f', rough=0.3); h = 4.35; w = 4.75; d = 3.6
    with at((x, y0 + d / 2, 0)):
        box((0, 0, h / 2 + 0.12), (w, d, h - 0.24), en, bev=0.18)
        box((0, -0.05, h + 0.02), (w + 0.35, d + 0.3, 0.32), dk, bev=0.10)
        for s in (-1, 1): box((s * (w / 2 - 0.4), -d / 2 + 0.3, 0.1), (0.35, 0.35, 0.3), dk)
        # oven
        f = -d / 2
        box((0, f - 0.06, 1.85), (w - 0.95, 0.22, 2.35), gloss('#e9dcc4', rough=0.2), bev=0.12)
        box((0, f - 0.14, 1.75), (w - 1.6, 0.14, 1.55), dk, bev=0.10)
        box((0, f - 0.19, 1.75), (w - 1.95, 0.08, 1.2), glass('#ffd0a0', rough=0.05, ior=1.1), bev=0.06)
        card((0, f - 0.16, 1.75), w - 1.95, 1.2, lampglow('#ff7a20', 1.7))
        for i in range(4): box((0, f - 0.165, 1.32 + i * 0.26), (w - 2.0, 0.03, 0.035), gloss('#2a1410'))
        ball((0, f - 0.24, 1.55), (0.95, 0.10, 0.36), clay('#c8843a', rough=0.5)); ball((0, f - 0.26, 1.7), (0.8, 0.08, 0.25), clay('#8a4a1c', rough=0.5))
        tube([(-w / 2 + 0.8, f - 0.2, 2.75), (-w / 2 + 0.8, f - 0.45, 2.75), (w / 2 - 0.8, f - 0.45, 2.75), (w / 2 - 0.8, f - 0.2, 2.75)], 0.075, metal('#d8d2c8', rough=0.2), n=10, s=2)
        for i in range(4):
            with at((-1.55 + i * 1.03, f - 0.02, 3.62), (PI / 2, 0, 0)):
                lathe([(0.34, 0), (0.34, 0.06), (0.25, 0.10), (0.24, 0.30), (0.18, 0.34), (0, 0.34)], dk, n=28); box((0, 0.12, 0.36), (0.05, 0.2, 0.03), lampglow('#ffd070' if i == 1 else '#ffffff', 1.4 if i == 1 else 0.6))
        # tea towel
        sheet(lambda u, v: v3(1.0 + (u - 0.5) * 0.95 + 0.04 * sin(u * 9) * (1 - v), f - 0.53 - 0.03 * sin(u * 11 + v * 2), 1.55 + v * 1.25), 24, 10, cloth('#f7f1e4', '#d9523f', 'check', (4, 5)), thick=0.03)
        # burner
        bx, by = -0.2, 0.0
        for s in (-1, 1): tube([(bx + s * 1.15, by - 0.4, h + 0.18), (bx + s * 1.15, by - 0.4, h + 0.55), (bx + s * 0.35, by, h + 0.55)], 0.06, gloss('#1c1218'), n=8, s=2); tube([(bx + s * 1.15, by + 0.6, h + 0.18), (bx + s * 1.15, by + 0.6, h + 0.55), (bx + s * 0.35, by, h + 0.55)], 0.06, gloss('#1c1218'), n=8, s=2)
        lathe([(0, h + 0.18), (0.62, h + 0.18), (0.62, h + 0.32), (0.4, h + 0.36), (0, h + 0.36)], gloss('#2a2430'), n=28).location = (bx, by, 0)
        for i in range(12):
            a = i / 12 * TAU; q = v3(bx + cos(a) * 0.72, by + sin(a) * 0.72, h + 0.22)
            tube([q, q + v3(cos(a) * 0.05, sin(a) * 0.05, 0.13), q + v3(0, 0, 0.34)], [0.06, 0.085, 0.01], lampglow('#2a6aff', 2.6), n=8, s=3); tube([q, q + v3(0, 0, 0.18)], [0.04, 0.01], lampglow('#c8e4ff', 3.0), n=8, s=3)
        bulb((bx, by - 0.9, h + 0.5), '#5a8aff', 10, 0.3)
    bulb((x, y0 - 1.1, 1.7), '#ff8a3a', 26, 0.6)


def kettle(lid=0.0, tilt=0.0):
    c = W(139, 72, 34); x = c[0] - 0.2; y0 = c[1] + 1.8; z = 4.35 + 0.62; m = gloss('#d1452a', rough=0.10, coat=1.0); k = gloss('#1c1218', rough=0.25)
    with at((x, y0, z), (0, tilt, 0)):
        lathe([(0, 0), (1.02, 0.0), (1.14, 0.10), (1.17, 0.42), (1.02, 0.95), (0.72, 1.28), (0.55, 1.36), (0.5, 1.36)], m, n=52, s=4)
        tube([(-0.95, 0, 0.42), (-1.35, 0, 0.62), (-1.52, 0, 1.12), (-1.78, 0, 1.35)], [0.25, 0.22, 0.16, 0.14], m, n=18, caps=(1, 0.1))
        with at((0, 0, lid), (0, lid * 0.7, 0)):
            lathe([(0.56, 1.35), (0.56, 1.41), (0.35, 1.50), (0, 1.54)], m, n=36, s=2); ball((0, 0, 1.64), 0.14, k)
        tube([(-0.72, 0, 1.22), (-0.62, 0, 1.95), (-0.35, 0, 2.18), (0.35, 0, 2.18), (0.62, 0, 1.95), (0.72, 0, 1.22)], [0.06, 0.07, 0.10, 0.10, 0.07, 0.06], k, n=12)


def act(w=3.1, sway=0.0, lid=0.0, foot=0.0, surprise=0):
    kettle(lid, tilt=0.16 * lid)
    sk = '#c98a62'; o = on(CX, D + 4); shirt = cloth('#fff4e0', wrinkle=1.4); vest = felt('#8a2f42'); tr = cloth('#4a3a62', '#5d4b78', 'hoops', (2.2, 1), duty=0.12)
    with at(o):
        # legs
        for s in (-1, 1):
            leg((0.62 * s, 0.0, 3.55), (1.75 * s, -1.75 + 0.2 * s, 0.42), (0.9 * s, -1, 0.7), tr, gloss('#241820', rough=0.25), l=(2.0, 2.25), r=(0.72, 0.62, 0.50), toe=(0.5 * s, -1, 0 + (0.45 * foot if s > 0 else 0)), sole=paint('#8f5a3a'), s=0.86, up=(0, (0.4 * foot if s > 0 else 0), 1), sock=knit('#f2c14a', n1=20))
        # body
        T = Trunk([(0, 0.05, 3.45), (0.02 * sway, -0.02, 4.2), (0.10 * sway, 0.05, 5.2), (0.20 * sway, 0.12, 6.0), (0.26 * sway, 0.1, 6.45)], [1.22, 1.36, 1.24, 1.06, 0.52], shirt, flat=(1.0, 0.80))
        T.patch(24, 178, 0.02, 0.93, vest, up=0.05, edge=lambda u, v, a, k: (a + (22 * max(0, v - 0.45) if u < 0.5 else 0) * (1 - u), k)); T.patch(-178, -24, 0.02, 0.93, vest, up=0.05, edge=lambda u, v, a, k: (a - (22 * max(0, v - 0.45)) * u, k))
        hx = 0.36 * sway; h0 = v3(hx, -0.18, 7.62)
        pointy_collar((0.24 * sway, 0.05, 6.42), 0.58, shirt, rot=(0.12, 0, 0), drop=0.5)
        head(h0, 1.24, sk, rot=(0.10, 0.10 * sway, 0.16 * sway) if surprise != 1 else (0.0, -0.12, 0.55), sk=Skull(jaw=0.12, cheek=0.09), eyes=('closed', 'wide', 'happy')[surprise], look=(0.9, 0.1), brow=((-0.35, 0.06), (0.1, 0.22), (-0.3, 0.12))[surprise], browc='#241419', browr=0.075, mouth=('smile', 'o', 'laugh')[surprise], gape=0.9, mw=0.24, mz=-0.56, nose=(0.23, 0.27, 0.21), nz=-0.10, shadow='#7a5a50', neck=0.15,
             hair=lambda q: (comb(q, '#2a1a1f', hl=(44, 48, 90, 122), crown=(0.25, 0.2, 1), n=52, r=0.085, lift=0.12), moustache(q, '#2a1a1f', w=0.50, drop=0.06, z=-0.30, r=0.085, curl=0.06)))
        accordion(w, sway, sk, shirt)


def accordion(w, sway, sk, shirt):
    red, red2 = gloss('#c8232a', rough=0.35, coat=0.2), gloss('#8f1420', rough=0.4, coat=0.2); tl = gloss('#17636a', rough=0.12, coat=1.0); gold = metal('#e6b650', rough=0.22); iv = gloss('#fff8e8', rough=0.15)
    with at((0.10 * sway, -1.70, 4.42), (-0.10, 0.05 * sway, 0), 0.92):
        n = 9; hx, hy, hz = w / 2, 0.72, 1.22; R = []
        def rr(x, k):
            a = np.linspace(0, TAU, 40, endpoint=False); c, s = np.cos(a), np.sin(a); m = (np.abs(c) ** 7 + np.abs(s) ** 7) ** (-1 / 7); return np.stack([np.full(40, x), c * m * hy * k, s * m * hz * k], 1)
        for i in range(n * 2 + 1): R.append(rr(-hx + w * i / (n * 2), 1.06 if i % 2 else 0.90))
        loft(R, red, smooth=False)
        for i in range(1, n * 2, 2):
            q = rr(-hx + w * i / (n * 2), 1.075); ring(q, 0.030, gold, n=6, s=1, side=(1, 0, 0))
        for s in (-1, 1):
            x = s * (hx + 0.62)
            box((x, 0, 0), (1.30, 1.62, 2.66), tl, bev=0.24); box((s * (hx + 0.06), 0, 0), (0.14, 1.70, 2.74), gold, bev=0.05)
            for zz in (-1.05, 1.05): tube([(x - 0.5, -0.82, zz), (x + 0.5, -0.82, zz)], 0.035, gold, n=6)
        # grille on the keyboard side (his right, our left)
        x = -(hx + 0.62)
        for i in range(5): box((x + 0.05, -0.83, -0.8 + i * 0.4), (0.72 - 0.10 * abs(i - 2), 0.05, 0.12), gold, bev=0.02)
        with at((x - 0.78, -0.30, 0), (0, 0, 0.35)):
            box((0, 0, 0), (0.55, 0.95, 2.72), iv, bev=0.05); nk = 9
            for i in range(nk): box((0, -0.49, -1.21 + i * 0.302), (0.54, 0.06, 0.285), iv, bev=0.03)
            for i in range(nk - 1):
                if i % 7 not in (2, 6): box((0.10, -0.56, -1.06 + i * 0.302), (0.34, 0.12, 0.15), gloss('#1a1218', rough=0.15), bev=0.03)
        x = hx + 0.62
        for i in range(7):
            for j in range(3): ball((x - 0.28 + j * 0.28, -0.84, -0.92 + i * 0.30 + j * 0.05), (0.085, 0.06, 0.085), iv, n=12, m=8)
        # straps
        for s in (-1, 1): tube([(s * (hx * 0.7 + 0.35), 0.45, 1.2), (s * 1.05, 0.9, 1.75), (s * 1.0, 1.9, 1.9)], 0.15, felt('#5a2a1c'), n=12, flat=(1, 0.35), side=(1, 0, 0))
        T = at.stack[-1].copy()
    P = lambda *p: np.array(at.stack[-1].inverted() @ (T @ Vector(p)))
    for s in (-1, 1):
        x = s * (hx + 1.0); sh = v3(1.22 * s + 0.2 * sway, 0.02, 5.98)
        if s < 0: arm(sh, P(x - 0.42, -0.35, 0.05), (-1.0, -0.15, 0.1), shirt, sk, l=(1.95, 1.85), r=(0.56, 0.50, 0.40), d=(0.05, -0.92, 0.10), palm=(1, 0.1, -0.1), s=0.62, curl=(0.55, 0.40, 0.55, 0.45), side=1, cuff=shirt, thumb=0.35)
        else: arm(sh, P(x + 0.48, -0.10, -0.1), (1.0, -0.15, 0.1), shirt, sk, l=(1.95, 1.85), r=(0.56, 0.50, 0.40), d=(-0.35, -0.85, 0.08), palm=(-1, 0.25, -0.1), s=0.62, curl=(0.5, 0.62, 0.5, 0.6), side=-1, cuff=shirt, thumb=0.35)


LAYERS = {
    # bellows from shut to open; the foot is up in the middle
    'man': [dict(w=lerp(2.1, 4.1, i / 4), sway=lerp(-1, 1, i / 4), foot=1 - abs(i - 2) / 2) for i in range(5)] + [dict(w=2.0, sway=0.2, surprise=1), dict(w=3.4, sway=-0.6, surprise=2)],
    'kettle': [dict(lid=0.10), dict(lid=0.34), dict(lid=0.62)],
}
