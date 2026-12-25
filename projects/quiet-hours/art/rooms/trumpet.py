"""Concha Reyes. Practises into the wardrobe, out of consideration."""
from props import *
from clock import rug
from astronomer import mouse

X0, X1, XM, Y0, Y1, ZT = 1.45, 9.45, 6.15, 5.3, 7.9, 10.45        # the wardrobe: sides, partition, front, back, top
RAIL = 9.35
COATS = ['#5a78d0', '#2f98a0', '#c05a98', '#f0a83c', '#a6c468']
SK = '#e6a87e'


def horn(o, d, press=(0, 0, 0), k=1.0, up=(0, 0, 1)):
    """Mouthpiece at o, playing along d."""
    br = metal('#ffcf52', rough=0.13, bump=0.08); sv = metal('#f4efe2', rough=0.12, bump=0.05); pl = gloss('#fffaf0', rough=0.1)
    with at(m=basis(o, d, up)), at(k=k):
        lathe([(0, 0.02), (0.09, 0.04), (0.155, 0.0), (0.165, 0.05), (0.13, 0.16), (0.065, 0.28), (0.06, 0.55)], sv, n=24)
        tube([(0, 0, 0.4), (0, 0, 2.5), (0, -0.07, 2.76), (0, -0.33, 2.92), (0, -0.60, 2.76), (0, -0.66, 2.5), (0, -0.66, 1.3)], 0.072, br, n=12)
        tube([(0.17, -0.66, 1.6), (0.17, -0.66, 1.1), (0.17, -0.58, 0.86), (0.17, -0.33, 0.72), (0.17, -0.08, 0.86), (0.17, 0, 1.1), (0.17, 0, 2.6)], 0.078, br, n=12)
        with at((0.17, 0, 2.4)): lathe([(0.085, 0), (0.10, 0.45), (0.145, 0.85), (0.23, 1.14), (0.40, 1.36), (0.66, 1.52), (0.90, 1.60), (0.94, 1.63), (0.90, 1.64), (0.62, 1.56), (0.34, 1.36), (0.12, 0.9), (0.0, 0.85)], br, n=52)
        for i in range(3):
            z = 1.36 + 0.30 * i; q = 0.17 * press[i]
            tube([(0.06, -0.98, z), (0.06, 0.13, z)], 0.138, br, n=18, s=1); tube([(0.06, -1.05, z), (0.06, -0.97, z)], 0.105, sv, n=16, s=1); tube([(0.06, 0.1, z), (0.06, 0.20, z)], 0.152, sv, n=18, s=1)
            tube([(0.06, 0.2, z), (0.06, 0.47 - q, z)], 0.032, sv, n=8, s=1); tube([(0.06, 0.45 - q, z), (0.06, 0.51 - q, z)], 0.115, pl, n=16, s=1)
        for z in (2.62, 1.12): tube([(0, 0, z), (0.17, 0, z)], 0.05, br, n=8, s=1)


def coat(i, sw):
    """Has heard everything. sw: how hard it is being told."""
    x = 2.10 + i * 0.86; hx = COATS[i]; L = [5.4, 6.4, 5.0, 6.7, 5.7][i]; m = [felt(hx), cloth(hx, '#e8f0dc', 'check', (5, 5), wrinkle=0.6), felt(hx), knit(hx, n1=44, n2=5), cloth(hx, '#6f8f48', 'stripes', (18, 1), wrinkle=0.6)][i]; tr = [felt('#ffe3a0'), felt('#c8503a'), felt('#ffd0dc'), felt('#ffe9c8'), felt('#7a4a34')][i]; bt = gloss(['#ffd75e', '#fff3dc', '#5a2448', '#fff3dc', '#e0553c'][i], rough=0.2)
    f = lambda t: v3(sw * L * (0.08 * t + 0.44 * t * t), 0, -0.26 - t * L * (1 - 0.12 * abs(sw)))
    with at((x, 6.62, RAIL), (0, 0, 0.62)):
        tube([(0, 0, -0.02), (0.0, 0, 0.10), (0, 0.10, 0.10), (0, 0.10, 0)], 0.03, metal('#ffd98a'), n=6); tube([(0, 0, 0), f(0.01)], 0.03, metal('#ffd98a'), n=6)
        a = np.arange(48) / 48 * TAU; R = []
        for t, rx, ry in ((0.0, 0.10, 0.16), (0.012, 0.16, 0.34), (0.035, 0.22, 0.66), (0.07, 0.25, 0.86), (0.16, 0.27, 0.90), (0.40, 0.25, 0.80), (0.60, 0.28, 0.88), (0.80, 0.31, 1.0), (1.0, 0.33, 1.12)):
            w = 0.16 * ease((t - 0.4) / 0.6); R.append(f(t) + np.stack([np.cos(a) * rx * (1 + w * np.sin(5 * a + i)), np.sin(a) * ry, 0.05 * w * np.sin(4 * a + i)], 1))
        R = [spline(np.array([r[k] for r in R]), 4) for k in range(48)]; loft(np.array(R).transpose(1, 0, 2), m, vs=np.linspace(0, L, len(R[0])), cap=(True, True))
        for s in (-1, 1):       # sleeves
            g = lambda t: f(0.50 * t + 0.045) + v3(sw * 0.5 * t * t - 0.05, s * (0.86 + 0.20 * t), 0.02); tube([g(0.0), g(0.35), g(0.7), g(1.0)], [0.25, 0.26, 0.24, 0.25], m, n=20, s=5, flat=(0.9, 1), caps=(0.8, 0.2)); u = unit(g(1.0) - g(0.9))
            with at(m=basis(g(0.97), u)): lathe([(0.20, -0.16), (0.29, -0.15), (0.30, 0.12), (0.20, 0.14)], tr, n=22, s=2)
        face = lambda t, y, up=0.0: f(t) + v3(-0.27 - 0.03 * t - up + 0.10 * abs(y), y, 0)
        for s in (-1, 1): sheet(lambda u, v: face(0.02 + 0.20 * v, s * (0.10 + (0.42 - 0.38 * v) * u), 0.05 + 0.03 * sin(u * PI)), 6, 7, tr, thick=0.06)
        tube([face(t, 0.0, 0.01) for t in np.linspace(0.22, 0.99, 9)], 0.022, felt(tuple(round(q, 3) for q in mix(hx, '#1a0a20', 0.45))), n=6, s=2)
        for t in (0.27, 0.39, 0.51): ball(face(t, 0.13, 0.04), (0.05, 0.095, 0.095), bt, n=14, m=8)
        sheet(lambda u, v: face(0.62 + 0.07 * v, -0.72 + 0.46 * u, 0.05), 6, 5, tr if i % 2 else m, thick=0.06)
        if i == 3: tube([f(0.03) + v3(0.25, 0.42, 0.10), f(0.02) + v3(-0.30, 0.35, 0.06), face(0.06, -0.20, 0.16), face(0.24, -0.30, 0.18), face(0.42, -0.34, 0.14)], 0.17, knit('#ffe9b8', '#3f8f86', n1=12, n2=8, stripe=0.5), n=14, s=6, flat=(1.0, 0.8))


def panel(w, h, col='#a35a3e'):
    """A wardrobe door, hinge at the origin, going to +x; inside is +y."""
    a, b = wood(col, axis=2, rough=0.32, coat=0.35), wood('#8a4630', axis=2, rough=0.32, coat=0.35)
    box((w / 2, 0, h / 2), (w, 0.14, h), a, bev=0.05)
    for s in (-1, 1): box((w / 2 + s * (w / 2 - 0.17), -0.08, h / 2), (0.30, 0.10, h - 0.04), b, bev=0.04); box((w / 2, -0.08, h / 2 + s * (h / 2 - 0.17)), (w - 0.5, 0.10, 0.30), b, bev=0.04)


def wardrobe():
    a, b, dk = wood('#a35a3e', axis=2, rough=0.32, coat=0.35), wood('#8a4630', axis=0, rough=0.32, coat=0.35), wood('#7a4038', axis=2, rough=0.6, coat=0.0); w = X1 - X0; xm, ym, dp = (X0 + X1) / 2, (Y0 + Y1) / 2, Y1 - Y0
    box((xm, Y1 - 0.05, ZT / 2), (w, 0.1, ZT), dk, bev=0.02)
    for x in (X0 + 0.08, XM, X1 - 0.08): box((x, ym, ZT / 2), (0.17, dp, ZT), a, bev=0.03)
    box((xm, ym, 0.28), (w, dp, 0.56), b, bev=0.05); box((xm, Y0 - 0.02, 0.30), (w + 0.12, 0.2, 0.60), b, bev=0.06)
    box((xm, ym, ZT - 0.1), (w, dp, 0.2), b, bev=0.03); box((xm, ym - 0.10, ZT + 0.05), (w + 0.35, dp + 0.2, 0.26), b, bev=0.10); box((xm, Y0 - 0.02, ZT - 0.30), (w, 0.14, 0.36), a, bev=0.04)
    tube([(X0 + 0.1, 6.45, RAIL), (XM - 0.05, 6.45, RAIL)], 0.075, metal('#ffd98a', rough=0.18), n=12)
    # the open door, with today's piece on it
    with at((X0 + 0.02, Y0 - 0.05, 0.62), (0, 0, -2.84)):
        panel(2.35, 9.2)
        with at((1.18, 0.085, 4.6), (0, 0, PI)): card((0, 0, 0), 1.95, 8.8, image('c-floral-blue', rep=(0.42, 1.9), rough=0.9))
        with at((1.12, 0.12, 6.1), (0, 0.05, PI)):
            box((0, 0.012, 0), (1.72, 0.02, 2.3), paint('#fff6e0', rough=0.9), bev=0.004); card((0, -0.006, 0), 1.68, 2.24, image('trumpet-notes', rough=0.9))
            for s in (-1, 1): box((s * 0.80, -0.02, 1.08), (0.42, 0.01, 0.17), paint('#ffd75e'), rot=(0, 0.7 * s, 0), bev=0)
        ball((2.12, -0.14, 4.4), 0.12, metal('#f4d08a'), n=14, m=10)
    # below stairs: boots, and something somebody has been looking for
    for x, c, t in ((2.25, '#e0483a', 0.12), (3.05, '#e0483a', -0.08), (4.35, '#3f8f86', 0.10), (5.15, '#3f8f86', -0.12)):
        m = gloss(c, rough=0.22); shoe((x, 6.4, 0.98), (t, -1, 0), m, gloss('#fff3d8', rough=0.4), 0.92); tube([(x, 6.4, 1.0), (x + 0.02, 6.42, 1.7)], [0.36, 0.40], m, n=22, s=3, caps=(1, 0.05))
    # the quiet half: shelf, paper, and the door nobody opens
    box(((XM + X1) / 2, ym, 4.62), (X1 - XM, dp, 0.18), b, bev=0.03); card(((XM + X1) / 2, Y1 - 0.12, 7.4), X1 - XM - 0.2, 5.4, image('w-gramophone' if False else 'c-dots-yellow', rep=(0.7, 1.15), rough=0.9))
    with at((X1 - 0.02, Y0 - 0.05, 0.62), (0, 0, PI)):
        with at(k=(1, -1, 1)): panel(X1 - XM - 0.05, 3.95)
    ball((XM + 0.42, Y0 - 0.26, 3.2), 0.13, metal('#f4d08a'), n=14, m=10)
    bulb((3.7, 5.2, 9.3), '#ffd9a0', 46, 0.5)


def hatboxes():
    def hb(x, d, r, h, c, band):
        p = v3(W(x, 0, d)[0], d / 10, ZT + 0.18)
        with at(p):
            lathe([(0, 0), (r, 0), (r, h), (0, h)], paint(c, rough=0.75), n=48); lathe([(r * 1.0, h * 0.72), (r * 1.06, h * 0.72), (r * 1.06, h * 1.02), (0, h * 1.03)], paint(band, rough=0.7), n=48)
            tube([(-r * 1.03, -0.1, h * 0.5), (0, -r * 1.05, h * 0.5), (r * 1.03, -0.1, h * 0.5)], 0.05, yarn(band), n=6, s=8) if False else rimband(r, h * 0.36, band)
        return p + v3(0, 0, h * 1.03)
    def rimband(r, z, c): 
        with at((0, 0, z)): hoop(r * 1.01, 0.055, paint(c), axis='z', m=48)
    hb(116, 62, 1.45, 1.35, '#f6c0ae', '#d9503a'); t = hb(141, 61, 1.25, 0.72, '#9fd0bd', '#fff0cc')
    # and in the gods, the second trumpet
    def tiny(): horn((0.02, -0.42, 0.75), (-0.86, -0.42, 0.10), k=0.30)
    mouse(t + v3(0, -0.1, 0), turn=-0.35, k=1.12, col='#c9b2a4', extra=tiny, arms=((-0.30, -0.56, 0.70), (0.02, -0.55, 0.60)))


def corner():
    """A glass of water, and something to keep time with. It has given up."""
    c = on(24, 46); wd = wood('#b9713f', axis=2, rough=0.3, coat=0.3); tq = cloth('#2f8088', wrinkle=0.8)
    with at(c):
        a = np.arange(72) / 72 * TAU; loft([np.stack([np.cos(a) * r * (1 + w * np.sin(9 * a)), np.sin(a) * r * (1 + w * np.sin(9 * a)), z + 0 * a], 1) for r, z, w in ((1.72, 0.05, 0.075), (1.62, 1.2, 0.06), (1.50, 2.4, 0.035), (1.42, 3.0, 0.01), (1.36, 3.10, 0), (0.02, 3.12, 0))], tq, cap=(False, True)); 
        with at((0, 0, 0)): lathe([(1.47, 2.45), (1.52, 2.5), (1.46, 3.02), (1.38, 3.13), (0, 3.14)], cloth('#fff0d0', '#e8a04a', 'check', (18, 3), wrinkle=0.4), n=60)
        with at((-0.45, 0.05, 3.14), (0, 0, 0.12)):
            loft([[(-w, -w * 0.8, z), (w, -w * 0.8, z), (w, w * 0.8, z), (-w, w * 0.8, z)] for w, z in ((0.62, 0), (0.62, 0.16), (0.56, 0.18), (0.26, 1.72), (0.20, 1.80))], wd, smooth=False); slab([(-0.40, 0.30), (0.40, 0.30), (0.20, 1.55), (-0.20, 1.55)], 0.02, paint('#fff3d8'), bev=0, y=-0.44)
            tube([(0, -0.52, 0.32), (0.44, -0.36, 1.42)], 0.028, metal('#f0e0c0'), n=6); box((0.29, -0.42, 1.05), (0.20, 0.07, 0.17), metal('#e9b84a'), rot=(0, 0.38, 0), bev=0.02)
        with at((0.72, -0.25, 3.14)):
            lathe([(0, 0.05), (0.265, 0.05), (0.295, 0.60), (0, 0.60)], gloss('#ffc24a', rough=0.08), n=30); lathe([(0.27, 0.0), (0.31, 0.86)], glass('#eaf8ff', ior=1.02), n=30)
            for r, z in ((0.27, 0.02), (0.31, 0.86)): 
                with at((0, 0, z)): hoop(r, 0.018, gloss('#eaf8ff', rough=0.05), axis='z', m=30); tube([(0.05, 0.05, 0.1), (-0.12, -0.02, 1.0), (-0.32, -0.05, 1.18)], 0.035, gloss('#e0483a'), n=8)


def build():
    shell(image('w-trumpet', rough=0.9, rep=(1.55, 1.25), bump=0.25, spec=0.15, tint=(0.92, 1.0, 1.12, 1)), 'planks', '#a0573c', skirt='#ffdca8', ceil='#ffeccd')
    framed(W(24, 33, 79), 2.7, 3.45, 'p-trumpet', frame='#7a3a2c', rot=-0.03)
    rug(on(58, 27), 4.9, 1.75, 'r-teal', '#ffe2b0'); wardrobe(); hatboxes(); corner()
    pendant(47, 15, 40, hexs='#ffe6b4', r=1.35, k=1.6, power=330, shape='dome')
    key(1.12, side=1, cool='#ffc9a8', fill=1.2); soft((4.5, -7.5, 9.0), (-2.6, 3.2, 7.4), (2.6, 2.6), '#ffe9cf', 260)


def cat(mode):
    """Moved in there for the quiet. 1: one eye. 2: both. 3: the paws go to the ears."""
    fu = felt('#6b6480', scale=1.6); lt = felt('#efe4ee', scale=1.6); ink = gloss('#170d14', rough=0.08); pk = clay('#ff9aa8', scale=2); mf = '#ff5f8a'
    c = v3(7.80, 6.42, 4.72) if mode > 1 else v3(7.36, 7.0, 4.72)
    with at(c, (0, 0, 0 if mode > 1 else -0.10), 0.98 if mode > 1 else 0.94):
        ball((0, 0.25, 0.88), (1.12, 0.92, 0.92), fu, n=34, m=22); ball((0, -0.35, 0.72), (0.62, 0.48, 0.62), lt, n=24, m=16)
        nod, tilt = (0.10, 0.0) if mode < 3 else (0.02, 0.10)
        with at((0, -0.52, 2.10), (nod, tilt, 0)):
            ball((0, 0, 0), (0.98, 0.80, 0.80), fu, n=36, m=24)
            for s in (-1, 1):
                fl = 0.55 if mode == 3 else 0.25; tube([(s * 0.50, 0.05, 0.45), (s * (0.66 + 0.10 * fl), 0.05, 0.98 - 0.16 * fl)], [0.36, 0.05], fu, n=14, caps=(0.5, 1)); tube([(s * 0.51, -0.12, 0.50), (s * (0.65 + 0.10 * fl), -0.05, 0.86 - 0.16 * fl)], [0.22, 0.03], pk, n=12, caps=(0.5, 1))
                ball((s * 0.20, -0.70, -0.24), (0.27, 0.20, 0.20), lt, n=20, m=14)
                for j in range(3): tube([(s * 0.36, -0.80, -0.22 - j * 0.06), (s * 0.95, -0.98, -0.10 - j * 0.17)], [0.018, 0.008], gloss('#fff8f0'), n=5, s=2)
                if mode == 3: t = np.linspace(-1, 1, 9); tube(np.stack([s * 0.37 + t * 0.21, -0.755 + 0.05 * t * t * 1.0, 0.08 - 0.09 * (1 - t * t)], 1), 0.042, ink, n=8, s=2)
                else:
                    with at((s * 0.37, -0.60, 0.10), (0, 0, 0.30 * s)):
                        ball((0, 0, 0), (0.27, 0.20, 0.27), gloss('#dff56e', rough=0.08, coat=1.0), n=26, m=18); ball((0.0, -0.165, -0.02), (0.060, 0.06, 0.17), ink, n=14, m=10); ball((-0.07, -0.205, 0.07), 0.030, lampglow('#ffffff', 2), n=8, m=6)
                        with at((0, 0, 0.02), (0, 0.30 * s, 0)): ball((0, 0.0, 0.17), (0.31, 0.245, 0.17), fu, n=24, m=14)     # not amused
                ball((s * 1.00, 0.02, 0.02), (0.30, 0.42, 0.42), gloss('#fff3e0', rough=0.3), n=22, m=14); pompom((s * 1.10, -0.04, 0.02), 0.40, mf, n=110)
            t = np.linspace(-0.08, PI + 0.08, 17); tube(np.stack([np.cos(t) * 1.06, 0 * t + 0.02, np.sin(t) * 0.98 + 0.05], 1), 0.075, gloss('#fff3e0', rough=0.3), n=10, s=2)
            ball((0, -0.90, -0.13), (0.10, 0.07, 0.075), pk, n=14, m=10); u = np.linspace(-1, 1, 11); tube(np.stack([u * 0.22, -0.875 + 0.05 * u * u, -0.37 - 0.07 * u * u], 1), 0.026, ink, n=6, s=1)
        if mode == 3:
            for s in (-1, 1): tube([(s * 0.62, -0.60, 0.75), (s * 1.18, -0.95, 1.15), (s * 1.18, -0.62, 1.86)], [0.25, 0.23, 0.22], fu, n=16, s=5); ball((s * 1.17, -0.60, 1.95), (0.24, 0.23, 0.24), lt, n=18, m=12)
        else:
            for s in (-1, 1): tube([(s * 0.50, -0.55, 0.60), (s * 0.45, -0.98, 0.26)], [0.26, 0.23], fu, n=16, s=3); ball((s * 0.45, -1.06, 0.18), (0.27, 0.27, 0.19), lt, n=20, m=12)
        if mode > 1: tube([(0.85, 0.0, 0.25), (1.05, -0.80, 0.18), (1.02, -1.18, -0.05), (0.98, -1.26, -0.90), (0.72, -1.28, -1.50), (0.40, -1.28, -1.40)], [0.20, 0.20, 0.20, 0.19, 0.17, 0.13], fu, n=16, s=6)


def quietdoor(ajar):
    w = X1 - XM - 0.05
    with at((X1 - 0.02, Y0 - 0.05, 4.62), (0, 0, PI + ajar)):
        with at(k=(1, -1, 1)):
            panel(w, 5.25); ball((w - 0.42, -0.24, 1.7), 0.13, metal('#f4d08a'), n=14, m=10)


def act(n=None, sw=0, gag=0, door=0):
    """n: 'in' for a breath, or how high the note is, 0..2. sw: which way the coats are going. door 1: a crack, 2, 3: wide open."""
    quietdoor([0.0, 0.62, 1.72, 1.72][door])
    if door: cat(door); bulb((7.7, 5.35, 9.3), '#ffdca0', 70, 0.4)
    blow = n in (0, 1, 2)
    for i in range(5): coat(i, 0.0 if not blow else (([0.60, 0.46, 0.36, 0.26, 0.15] if sw == 0 else [0.22, 0.38, 0.12, 0.30, 0.05])[i] * (0.80 + 0.16 * n)))
    # ---- Concha
    cr = knit('#fff1d6', '#e0483a', n1=42, n2=6.5, stripe=0.72, duty=0.36); crs = knit('#fff1d6', '#e0483a', n1=24, n2=6.5, stripe=0.62, duty=0.36); rb = knit('#e0483a', n1=30, n2=7, rib=True); nv = cloth('#4a5fa8', wrinkle=1.2); sl = felt('#fff0d2')
    bf, hf = 0.82, 1.00; F = lambda a: v3(sin(a), -cos(a), 0); R = lambda a: v3(-cos(a), -sin(a), 0)
    # low notes come up from the knees, high ones off the toes
    bob, lean, aim = {None: (0.0, 0.0, -0.40), 'in': (0.10, -0.26, 0.10), 0: (-0.40, 0.20, -0.20), 1: (-0.05, 0.06, 0.0), 2: (0.22, -0.34, 0.24)}[n]
    if gag == 1: bob, lean = 0.34, -0.30
    if gag == 2: bob, lean = -0.10, -0.06
    o = v3(on(55, 34)[0], 3.4, 0); hip = o + v3(0, 0, 3.42 + bob * 0.7); S = o + v3(lean, 0.05 * lean, 6.28 + bob)
    lift = 0.42 if n == 2 or gag == 1 else 0.0
    for s, f in ((1, v3(-0.92, -0.62, 0)), (-1, v3(0.95, 0.35, 0))):
        an = o + f + v3(0, 0, 0.44 + lift * 0.55); toe = F(0.62 if s > 0 else 0.95) + v3(0, 0, -lift * 1.0)
        e, b = leg(hip + R(bf) * 0.44 * s + v3(0, 0, -0.30), an, F(bf) + v3(0, 0, 0.2), nv, sl, l=(1.50, 1.50), r=(0.62, 0.58, 0.52), toe=toe, sole=felt('#e0483a'), s=0.92, up=unit(v3(0, 0, 1) + F(0.8) * lift), short=0.06); pompom(b + toe * 0.95 + v3(0, 0, 0.22), 0.20, '#e0483a', n=60)
    T = Trunk([hip + v3(0, 0, -0.42), hip + v3(0, 0, 0.45), lerp(hip, S, 0.55) + F(bf) * 0.05, S + v3(0, 0, -0.08), S + v3(0.03, 0, 0.34)], [1.08, 1.12, 1.00 + (0.16 if n == 'in' else 0), 0.98, 0.52], cr, flat=(1.0, 0.82), side=(cos(bf), sin(bf), 0), caps=(0.15, 1)); T.patch(-180, 180, -0.02, 0.11, rb, up=0.04, thick=0.09, nu=48, nv=5); collar(S + F(bf) * 0.05 + v3(0, 0, 0.42), 0.54, rb, rot=(0, 0.10, 0), h=0.22)
    # head
    turn, nod, tilt, H = hf, {None: 0.05, 'in': -0.16, 0: 0.20, 1: 0.02, 2: -0.24}[n], 0.0, S + v3(0.22, -0.10, 1.46)
    kw = dict(eyes='closed', brow=(-0.25, 0.02), mouth='smile')
    if n is None: turn, kw = 0.52, dict(eyes='open', look=(-0.25, 0.05), brow=(-0.20, 0.08), mouth='smile', mw=0.26)
    if n == 'in': kw = dict(eyes='closed', brow=(-0.4, 0.14), mouth='o', gape=0.35)
    if blow: kw = dict(eyes='closed', brow=[(-0.05, -0.02), (-0.25, 0.08), (-0.65, 0.20)][n], mouth='o', gape=0.05)
    if gag == 1: turn, nod, tilt = 0.86, -0.10, -0.16; kw = dict(eyes='wide', look=(0.42, 0.05), brow=(-0.35, 0.26), mouth='o', gape=0.6)
    if gag == 2: turn, nod, tilt = 0.40, 0.10, 0.22; kw = dict(eyes='open', look=(0.62, 0.12), brow=(-0.75, 0.12), mouth='grin', mw=0.30)
    pf = 0.0 if not blow else [0.88, 0.95, 1.05][n]; cheek = clay(mix(SK, '#f0584a', 0.30), scale=0.9)
    def more(q):
        if pf: [ball(q.on(s * 0.50, -0.40, -0.13), (0.30 * pf, 0.27 * pf, 0.27 * pf), cheek, n=24, m=16) for s in (-1, 1)]
        for s in (-1, 1):
            with at((float(q.width(-0.3)) * s * 1.03, 0.05, -0.50)): hoop(0.17, 0.034, metal('#ffd25a', rough=0.12), axis='y' if False else 'x', m=24)
        # a flower, for the coats
        with at(q.on(-0.74, 0.50, 0.17), (0.2, -0.5, -0.75), 1.0):
            for i in range(6): a = i / 6 * TAU; ball((cos(a) * 0.19, -0.02, sin(a) * 0.19), (0.155, 0.07, 0.155), felt('#ff4f5e'), n=14, m=10)
            ball((0, -0.09, 0), 0.10, gloss('#ffd75e'), n=12, m=8)
    M = head(H, 1.20, SK, rot=(nod, tilt, turn), sk=Skull(jaw=0.15, cheek=0.06), size=0.225, gap=0.33, browc='#2a1420', browr=0.055, mz=-0.46, nose=(0.17, 0.25, 0.17), blush=0.65, lips='#d9384a', lash=True, neck=0.30,
             hair=lambda q: comb(q, '#4a2436', hl=(46, 60, 104, 132), crown=(0.12, 0.05, 1.0), n=62, r=0.092, long=1.35, flick=0.22, free=68, wave=0.05, lift=0.09), extra=more, **kw)
    lipp = np.array(M @ Vector((0, -0.965, -0.475)))
    # the instrument
    near = R(1.35); A = {None: aim}.get(n, aim)
    if gag == 0:
        d = unit(v3(cos(A) * 0.97, 0.20, sin(A))); q = lipp if n not in (None, 'in') else lipp + (v3(0.10, -0.12, -1.10) if n is None else v3(0.22, 0.0, -0.10)); up = unit(np.cross(near * -1, d)) if False else v3(0, 0, 1)
        pr = {None: (0, 0, 0), 'in': (0, 0, 0), 0: (1, 1, 0) if sw == 0 else (1, 0, 1), 1: (1, 0, 0) if sw == 0 else (0, 1, 0), 2: (0, 1, 1) if sw == 0 else (0, 0, 0)}[n]; horn(q, d, pr, up=up); U = unit(up - d * np.dot(up, d))
        arm(S + R(bf) * 1.02 + v3(0, 0, -0.12), q + d * 1.16 - U * 0.46 + near * 0.46, (0.15, -0.5, -1.0), crs, SK, l=(1.35, 1.30), r=(0.50, 0.44, 0.36), d=U * 0.92 + d * 0.42, palm=-near, s=0.60, curl=(0.42 + 0.2 * pr[0], 0.42 + 0.2 * pr[1], 0.42 + 0.2 * pr[2], 0.55), side=-1, cuff=rb, thumb=0.5)
        arm(S - R(bf) * 0.98 + v3(0, 0, -0.12), q + d * 1.30 - U * 0.72 - near * 0.40, (0.3, 0.2, -1), crs, SK, l=(1.35, 1.30), r=(0.48, 0.43, 0.36), d=near * 0.9 + d * 0.35 + U * 0.25, palm=-d * 0.2 + U * 0.9, s=0.58, curl=0.85, side=1, cuff=rb, thumb=0.8)
    elif gag == 1:
        q = S + v3(0.62, -1.05, -1.75); d = unit(v3(0.66, 0.05, 0.75)); horn(q, d, up=(-0.7, 0, 0.7)); U = unit(v3(-0.75, 0, 0.66))
        arm(S + R(bf) * 1.02 + v3(0, 0, -0.12), q + d * 0.95 + near * 0.42 - U * 0.1, (-0.7, -0.5, -0.8), crs, SK, l=(1.40, 1.35), r=(0.50, 0.44, 0.36), d=(0.75, -0.15, 0.35), palm=(0.2, 0.95, 0.1), s=0.60, curl=0.75, side=1, cuff=rb, thumb=0.8)
        arm(S - R(bf) * 0.98 + v3(0, 0, -0.12), q + d * 2.0 - U * 0.45 + near * 0.05, (0.8, 0.2, -0.7), crs, SK, l=(1.30, 1.25), r=(0.48, 0.43, 0.36), d=(-0.5, -0.4, 0.7), palm=(-0.8, 0.2, 0.2), s=0.58, curl=0.8, side=-1, cuff=rb, thumb=0.8)
    else:
        q = o + v3(-1.75, -1.55, 4.15); d = unit(v3(-0.10, -0.10, -1.0)); 
        w = o + v3(-1.60, -1.05, 3.55); horn(w + v3(-0.02, -0.30, 1.45), v3(-0.10, -0.05, -1.0), up=(-1, 0, 0), k=0.80)
        arm(S + R(bf) * 1.02 + v3(0, 0, -0.12), w + v3(0.02, 0.02, 0.42), (-0.8, -0.3, 0.1), crs, SK, l=(1.40, 1.35), r=(0.50, 0.44, 0.36), d=(0.1, -0.5, -0.8), palm=(0.6, -0.5, 0.1), s=0.60, curl=0.85, side=-1, cuff=rb, thumb=0.8)
        arm(S - R(bf) * 0.98 + v3(0, 0, -0.12), S + v3(2.15, -0.55, 0.42), (0.6, -0.3, -1), crs, SK, l=(1.35, 1.30), r=(0.48, 0.43, 0.36), d=(0.32, -0.10, 0.95), palm=(0.75, -0.65, 0.05), s=0.64, curl=0.06, side=-1, cuff=rb, thumb=0.2)


LAYERS = {
    # 0: breathe in. 1..6: low, middle, high, coats this way and that. 7: who opened that? 8: oh. sorry
    'concha': [dict(n='in'), *[dict(n=n, sw=s) for n in range(3) for s in (0, 1)], dict(gag=1), dict(gag=2)],
    'cat': [dict(door=1), dict(door=2), dict(door=3)],
}
CUT = {'concha': (0, 0, 136, 122), 'cat': (136.5, 16, 168, 122)}
