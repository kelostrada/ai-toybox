"""P. Lovelock, page 412. The detective is still in the bath."""
from props import *
from astronomer import mouse, mug

DT = 3.55                                          # top of the desk
TW = dict(loc=(2.15, 3.45, DT), rot=(0, 0, -0.42))  # the typewriter's bench: keys towards -y
BOOKS = ['#c8503a', '#e0a94b', '#efe0bc', '#4d8f9c', '#a0486a', '#8aa85a', '#c2743f', '#6a70a8', '#d98a8a']


def crumple(c, r, seed, col='#f6eeda'):
    """A page that did not work out."""
    rnd = np.random.default_rng(seed); n, m = 11, 8; k = 1 + 0.22 * (rnd.random((m, n)) - 0.5)
    ball(c, r, paint(col, rough=0.95, brush=0.4), n=n, m=m, rot=(seed, seed * 2.1, seed * 0.7), warp=lambda V: V * k.reshape(-1, 1), smooth=False)


def bookcase():
    m, m2 = wood('#7a4c36', axis=2, rough=0.45), wood('#7a4c36', axis=0, rough=0.45); a, b = W(5, 0, 61)[0], W(48.5, 0, 61)[0]; y0 = 6.1; top = W(0, 12, 61)[2]
    box(((a + b) / 2, 7.92, top / 2), (b - a, 0.12, top), wood('#5a3630', axis=2))
    for x in (a + 0.14, b - 0.14): box((x, y0 + 0.95, top / 2), (0.28, 1.9, top), m, bev=0.05)
    box(((a + b) / 2, y0 + 0.92, top + 0.05), (b - a + 0.3, 2.1, 0.26), m2, bev=0.08); box(((a + b) / 2, y0 + 0.95, 0.3), (b - a, 1.9, 0.6), m2, bev=0.05)
    rnd = random.Random(11); zs = [W(0, y, 61)[2] for y in (36, 58.5, 81, 102.5)]; L, R = a + 0.36, b - 0.36
    for row, z in enumerate(zs):
        box(((a + b) / 2, y0 + 0.95, z - 0.11), (b - a - 0.3, 1.86, 0.22), m2, bev=0.04)
        room = (zs[row - 1] if row else top) - z - 0.35; x = L; gap = {0: (0.62, 0.95), 1: (0.02, 0.30), 2: (0.55, 0.80), 3: (0.10, 0.30)}[row]
        while x < R - 0.25:
            u = (x - L) / (R - L)
            if gap[0] - 0.02 < u < gap[1]: x = L + gap[1] * (R - L) + 0.05; continue
            w = rnd.choice((0.30, 0.36, 0.42, 0.52)); h = min(room, rnd.uniform(1.45, 2.05)); col = rnd.choice(BOOKS); lean = rnd.choice((0, 0, 0, 0, 0.06))
            if x + w > R: break
            with at((x + w / 2, y0 + 0.80, z + h / 2), (0, lean, 0)):
                box((0, 0, 0), (w - 0.03, 1.3, h), cloth(col, wrinkle=0.2), bev=0.06)
                g = metal('#f0cf7a', rough=0.35) if rnd.random() < 0.6 else paint('#fff3da')
                for q in rnd.choice(((0.34, 0.27), (0.30,), (0.36, -0.36), (0.1, -0.1))): box((0, -0.655, h * q), (w - 0.02, 0.02, 0.07), g, bev=0.005)
            x += w + 0.02
        # what stands in the gap
        c = v3(L + (gap[0] + gap[1]) / 2 * (R - L), y0 + 0.55, z)
        if row == 0: duck(c + v3(0, 0, 0), 0.62, turn=0.5)
        if row == 1:
            for i, (w, h, col) in enumerate(((1.15, 0.32, '#a0486a'), (1.0, 0.28, '#e0a94b'))): box(c + v3(0, 0.1, 0.16 + i * 0.31), (w, 1.1, h), cloth(col, wrinkle=0.2), bev=0.05)
            mouse(c + v3(0, -0.05, 0.62), turn=0.35, k=0.98, col='#b5a8a6', arms=[(-0.15, -0.42, 0.42), (0.15, -0.42, 0.42)], extra=booklet)
        if row == 2:       # a magnifying glass, for the detective
            with at(c + v3(0.0, -0.2, 0.72), (0, 0.42, 0)): hoop(0.42, 0.06, metal('#e8bf62'), axis='y'); ball((0, 0, 0), (0.40, 0.05, 0.40), glass('#dff2ff'), n=28, m=12); tube([(0, 0, -0.46), (0, 0, -1.05)], [0.07, 0.10], wood('#8a4a30'), n=12)
    # his hat, for when he gets out
    h = W(27, 12, 66) + v3(0, 0, 0.16); f = felt('#6a5a52')
    with at(h, (0, 0.06, 0)): lathe([(1.18, 0.02), (1.22, 0.07), (0.80, 0.10), (0.70, 0.16), (0.66, 0.60), (0.56, 0.76), (0.2, 0.68), (0, 0.66)], f, n=48, s=3); lathe([(0.715, 0.12), (0.74, 0.14), (0.725, 0.34), (0.69, 0.35)], cloth('#c8503a'), n=48)


def booklet():
    for s in (-1, 1): box((s * 0.14, -0.44, 0.50), (0.29, 0.03, 0.36), paint('#fff6e0', rough=0.9), rot=(-0.35, 0, s * 0.35), bev=0.005); box((s * 0.145, -0.465, 0.49), (0.31, 0.02, 0.39), cloth('#c8503a', wrinkle=0.2), rot=(-0.35, 0, s * 0.35), bev=0.005)


def duck(c, k=1.0, turn=0.0, tilt=0.0, nod=0.0, eyes=True):
    """Yellow, rubber, 1.6 high."""
    ye = gloss('#ffcb2e', rough=0.22, coat=0.6, sss=0.15); og = gloss('#f2762e', rough=0.25); bk = gloss('#1a1014', rough=0.05)
    with at(c, (nod, tilt, turn), k):
        ball((0, 0.05, 0.48), (0.66, 0.88, 0.50), ye, n=36, m=24, warp=lambda V: np.stack([V[:, 0], V[:, 1], V[:, 2] + 0.55 * np.clip(V[:, 1] - 0.45, 0, 1) ** 1.3], 1))
        ball((0, -0.42, 1.18), (0.45, 0.47, 0.45), ye, n=32, m=22); tube([(0, -0.30, 0.62), (0, -0.40, 1.0)], [0.44, 0.36], ye, n=20)
        for s in (-1, 1): ball((s * 0.60, 0.16, 0.56), (0.13, 0.48, 0.28), ye, rot=(0.25, 0, s * 0.10), n=22, m=14)
        for z, a, h in ((1.13, 0.14, 1.0), (1.05, -0.20, 0.7)): ball((0, -0.92, z), (0.20, 0.23, 0.055 * h), og, rot=(-a, 0, 0), n=20, m=10)
        if eyes:
            for s in (-1, 1): ball((s * 0.235, -0.79, 1.31), (0.075, 0.05, 0.095), bk, rot=(0, 0, s * 0.4), n=14, m=10); ball((s * 0.235 - 0.02, -0.84, 1.345), 0.022, lampglow('#ffffff', 2), n=6, m=5)


def desk():
    wd = wood('#a8683f', axis=0, rough=0.35, coat=0.3); wd2 = wood('#96583a', axis=2, rough=0.4); br = metal('#eec469', rough=0.22)
    x0, x1, y0, y1 = 0.15, 9.65, 2.55, 6.1
    box(((x0 + x1) / 2, (y0 + y1) / 2, DT - 0.15), (x1 - x0, y1 - y0, 0.30), wd, bev=0.08); box(((x0 + 5.6) / 2 + 0.1, y0 + 0.32, DT - 0.52), (5.4, 0.12, 0.46), wd, bev=0.03)
    for y in (y0 + 0.4, y1 - 0.4): tube([(x0 + 0.38, y, DT - 0.25), (x0 + 0.38, y, 1.7), (x0 + 0.38, y, 0)], [0.20, 0.15, 0.11], wd2, n=16)
    dx0, dx1 = 5.55, 9.2
    box(((dx0 + dx1) / 2, (y0 + y1) / 2 + 0.1, 1.72), (dx1 - dx0, y1 - y0 - 0.5, 3.1), wd2, bev=0.06)
    for i, z in enumerate((2.72, 1.72, 0.72)):
        box(((dx0 + dx1) / 2, y0 + 0.33 - (0.24 if i == 1 else 0), z), (dx1 - dx0 - 0.4, 0.14, 0.84), wd, bev=0.05); ball(((dx0 + dx1) / 2, y0 + 0.20 - (0.24 if i == 1 else 0), z), 0.13, br, n=16, m=12)
    # banker's lamp
    c = v3(4.62, 4.75, DT)
    with at(c):
        lathe([(0, 0), (0.72, 0), (0.74, 0.08), (0.45, 0.18), (0.14, 0.30), (0, 0.32)], br, n=40, s=3); tube([(0, 0, 0.2), (0, 0, 2.3)], 0.075, br, n=12); ball((0, 0, 1.2), 0.13, br, n=16, m=12)
        a = np.linspace(-1.75, 1.75, 22); g = lampglow('#1f8f4a', 0.42)
        sheet(lambda u, v: v3(lerp(-1.32, 1.32, v) * (1 - 0.06 * cos((u - 0.5) * 3)), 0.62 * sin(lerp(-1.62, 1.62, u)), 2.05 + 0.62 * cos(lerp(-1.62, 1.62, u))), 24, 10, g, thick=0.06)
        for s in (-1, 1): ball((s * 1.29, 0, 2.05), (0.05, 0.60, 0.60), g, n=24, m=14)
        tube([(-1.30, -0.62, 2.02), (1.30, -0.62, 2.02)], 0.045, br, n=8)
        tube([(-0.8, 0, 2.18), (0.8, 0, 2.18)], 0.16, lampglow('#fff0b8', 9), n=14); bulb((0, -0.25, 1.85), '#ffe9b0', 150, 0.35); bulb((0.1, 0.9, 1.5), '#fff0c0', 60, 0.4)
        tube([(0.5, -0.1, 2.0), (0.5, -0.12, 1.45)], 0.02, br, n=6); ball((0.5, -0.12, 1.4), 0.06, br, n=8, m=6)
    mug((4.35, 3.15, DT), '#d9604a', '#fff3d8', '#8a4a20')
    # the manuscript, so far
    rnd = random.Random(3); x, y = 7.55, 4.0; pp = [paint(q, rough=0.95, brush=0.3) for q in ('#fbf4e2', '#f3e8cc', '#fff9ea')]
    for i in range(38): box((x + rnd.uniform(-.05, .05) + 0.10 * sin(i * 0.22), y + rnd.uniform(-.04, .04), DT + 0.045 + i * 0.082), (2.0, 1.55, 0.066), pp[i % 3], rot=(0, 0, rnd.uniform(-.07, .07)), bev=0.012)
    z = DT + 38 * 0.082
    with at((x + 0.05, y, z + 0.02), (0, 0, 0.06)): mk([(-0.98, -0.75, 0.02), (0.98, -0.75, 0.02), (0.98, 0.75, 0.02), (-0.98, 0.75, 0.02)], [(0, 1, 2, 3)], image('novelist-page'), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False)
    ball((x - 0.45, y - 0.1, z + 0.28), (0.40, 0.36, 0.30), gloss('#4a6a8f', rough=0.2), n=20, m=14)


def basket():
    m = yarn('#d9a45e', twist=5); d = yarn('#c08a48', twist=5)
    with at(on(113, 15)):
        for i in range(11):
            z = 0.12 + i * 0.165; r = lerp(0.72, 0.95, i / 10); n = 44; a = np.arange(n) / n * TAU
            ring(np.stack([np.cos(a) * (r + 0.05 * np.cos(a * 11 + (PI if i % 2 else 0))), np.sin(a) * (r + 0.05 * np.cos(a * 11 + (PI if i % 2 else 0))), np.full(n, z)], 1), 0.085, m if i % 2 else d, s=1, side=(0, 0, 1), n=8)
        ring([(cos(a) * 0.98, sin(a) * 0.98, 1.95) for a in np.linspace(0, TAU, 32, endpoint=False)], 0.13, m, s=1, side=(0, 0, 1)); lathe([(0, 0.1), (0.7, 0.1), (0.9, 1.8)], cloth('#b58a50'), n=30)
        for i, (px, py, pz) in enumerate(((-0.45, -0.3, 1.95), (0.35, -0.42, 2.0), (0.5, 0.3, 2.05), (-0.2, 0.4, 2.1), (0.05, -0.05, 2.38), (-0.6, 0.15, 2.2))): crumple((px, py, pz), 0.40, i + 2)


FLOOR = [(94, 12, 0.36), (131, 10, 0.40), (59, 14, 0.38), (141, 13, 0.34), (124, 7, 0.36), (100, 7, 0.33), (69, 8, 0.37), (150, 8, 0.38), (52, 10, 0.34), (137, 5, 0.33), (82, 6, 0.38), (107, 5, 0.35), (44, 15, 0.36), (146, 18, 0.36), (62, 5, 0.34)]


def build():
    shell(image('w-novelist', rough=0.9, bump=0.25, spec=0.15, tint=(1.75, 0.86, 1.05, 1)), 'planks', '#8a5a40', skirt='#2f6a48', ceil='#e6ead0', crown='#2f6a48', rep=(1.0, 1.0))
    bookcase(); desk(); basket(); machine()
    framed(W(70.5, 22.5, 79), 2.25, 2.75, 'p-detective', frame='#4a2a2a', rot=0.05)
    # chair
    wd = wood('#9a5c38', axis=2, rough=0.35, coat=0.3)
    with at((-2.0, 4.0, 0), (0, 0, 0.55)):
        box((0, 0, 2.02), (2.3, 2.2, 0.24), wood('#9a5c38', axis=0, rough=0.35, coat=0.3), bev=0.10)
        for sx in (-1, 1):
            for sy in (-1, 1): tube([(sx * 0.95, sy * 0.9, 2.0), (sx * 1.08, sy * 1.0, 0)], [0.15, 0.11], wd, n=12)
            tube([(-1.02, sx * 0.92, 2.0), (-1.25, sx * 0.95, 3.8), (-1.55, sx * 0.95, 5.5)], [0.15, 0.14, 0.11], wd, n=12)
        for z, x in ((5.2, -1.50), (4.3, -1.34), (3.4, -1.20)): tube([(x, -0.95, z), (x - 0.12, 0, z + 0.06), (x, 0.95, z)], 0.22, wd, n=14, flat=(0.35, 1), side=(1, 0, 0))
    for i in range(3): x, d, r = FLOOR[i]; crumple(on(x, d, r * 0.85), r, i + 20)
    q = on(68, 24); loft([[v3(q[0] + cos(a) * r * 1.42, q[1] + sin(a) * r * 0.62, h) for a in np.linspace(0, TAU, 64, endpoint=False)] for r, h in ((3.0, 0.0), (3.0, 0.09), (2.9, 0.12), (0.05, 0.12))], felt('#b8503c'), cap=(False, True))
    a = np.linspace(0, TAU, 80, endpoint=False)
    for r, c in ((2.95, '#efd9a0'), (2.5, '#2f7a56')): ring(np.stack([q[0] + np.cos(a) * r * 1.42, q[1] + np.sin(a) * r * 0.62, np.full(80, 0.13)], 1), 0.10, yarn(c, twist=5), s=1, side=(0, 0, 1))
    key(0.85, side=-1, cool='#b4e0c8')
    soft((3, -9, 10), W(78, 50, 36), 3, '#fff0d0', 420, spread=70)


def machine():
    """The typewriter, all but the carriage."""
    dk = gloss('#2f5a72', rough=0.22, coat=0.8); dk2 = gloss('#24465a', rough=0.28, coat=0.6); iv = gloss('#fff6e0', rough=0.2); cr = metal('#e6e0d6', rough=0.2); gd = metal('#eec469', rough=0.22)
    with at(**TW):
        box((0, -0.02, 0.20), (2.55, 2.45, 0.30), dk2, bev=0.13)
        with at((1.15, 0, 0), (0, 0, PI / 2)): slab([(-0.28, 0.30), (-0.28, 0.80), (-0.05, 1.10), (0.20, 1.24), (1.14, 1.24), (1.18, 1.0), (1.18, 0.30)], 2.3, dk, bev=0.10)
        for s in (-1, 1): box((s * 1.13, -0.70, 0.46), (0.14, 0.95, 0.34), dk, bev=0.06)
        for r in range(4):
            n = (8, 8, 8, 7)[r]
            for i in range(n):
                x = (i - (n - 1) / 2) * 0.265 + (0.07 if r % 2 else 0); y = -1.05 + r * 0.265; z = 0.42 + r * 0.155
                tube([(x, y, z - 0.18), (x, y, z)], 0.035, cr, n=6)
                with at((x, y, z)): lathe([(0, 0), (0.105, 0.0), (0.115, 0.03), (0.105, 0.07), (0, 0.06)], iv if (i * 7 + r * 3) % 9 else gloss('#d9604a', rough=0.2), n=14)
        box((0, -1.24, 0.36), (1.5, 0.13, 0.08), iv, bev=0.03)
        ball((0, 0.05, 1.12), (0.72, 0.42, 0.16), dk2, n=24, m=12)
        for s in (-1, 1):
            with at((s * 0.68, 0.32, 1.24)): lathe([(0, 0.0), (0.27, 0.0), (0.29, 0.04), (0.27, 0.10), (0.06, 0.08), (0.06, 0.14), (0, 0.14)], gd, n=24)


def carriage(car, sheetup=True, burst=0):
    dk = gloss('#2f5a72', rough=0.22, coat=0.8); bk = gloss('#3a3640', rough=0.35); cr = metal('#e6e0d6', rough=0.2); gd = metal('#eec469', rough=0.22)
    with at(**TW), at((car, 0, 0)):
        box((0, 0.62, 1.30), (2.65, 0.55, 0.16), dk, bev=0.05); tube([(-1.32, 0.58, 1.52), (1.32, 0.58, 1.52)], 0.20, bk, n=22, caps=(0.1, 0.1))
        for s in (-1, 1): tube([(s * 1.32, 0.58, 1.52), (s * 1.58, 0.58, 1.52)], 0.23, gd, n=22, caps=(0.15, 0.15)); box((s * 1.33, 0.58, 1.46), (0.10, 0.62, 0.50), dk, bev=0.05)
        tube([(-1.40, 0.45, 1.62), (-1.62, 0.10, 1.78), (-1.80, -0.20, 1.80)], [0.045, 0.045, 0.06], cr, n=8)
        if sheetup:
            sheet(lambda u, v: v3((u - 0.5) * 1.62, 0.62 + 0.42 * v ** 2 - 0.20 * sin(min(1, v * 3) * PI / 2) * 0.5, 1.60 + 2.05 * v), 10, 14, image('novelist-page', rough=0.9), thick=0.02)
        tube([(-1.2, 0.42, 1.76), (1.2, 0.42, 1.76)], 0.03, cr, n=6)


def detective(up, wave=0.0, look=-0.52):
    """Tiny, pink and cross. He was not ready."""
    en = gloss('#fffdf6', rough=0.10, coat=1.0); gd = metal('#eec469', rough=0.2); foam = clay('#ffffff', rough=0.7, sss=0.4, lumps=1.6); sk = '#f7a694'
    with at(**TW), at((0.05, 0.30, 1.30 + up), (0.06, 0.10 * wave, 0.42), 1.28):
        n = 44; a = np.linspace(0, TAU, n, endpoint=False); R = []
        for r, z in ((0.55, 0.0), (0.80, 0.03), (0.93, 0.20), (1.0, 0.60), (1.04, 0.86), (1.12, 0.92), (1.12, 0.98), (1.02, 0.98), (0.95, 0.80)):
            R.append(np.stack([np.cos(a) * r * 1.18 * (1 + 0.08 * (np.cos(a) > 0) * np.cos(a) * z), np.sin(a) * r * 0.66, z + 0.14 * np.maximum(0, np.cos(a)) ** 3 * (z > 0.5)], 1))
        loft(R, en, cap=(True, False))
        for sx in (-1, 1): ball((sx * 0.72, -0.44, -0.06), (0.15, 0.15, 0.17), gd, n=14, m=10)
        rnd = random.Random(5)
        for i in range(34): b = i * 2.4; q = sqrt((i + 0.5) / 34); ball((cos(b) * q * 1.05, sin(b) * q * 0.55, 0.88 + rnd.uniform(0, 0.16)), rnd.uniform(0.15, 0.27), foam, n=14, m=10)
        for i in range(5): ball((0.55 + i * 0.13, -0.66 - 0.02 * i, 0.70 - i * 0.20), rnd.uniform(0.10, 0.17), foam, n=12, m=8)
        Trunk([(-0.12, 0, 0.7), (-0.12, 0, 1.15), (-0.12, 0, 1.52), (-0.12, 0, 1.70)], [0.42, 0.42, 0.36, 0.20], clay(sk), flat=(1, 0.8), n=26)
        def towel(k):
            m = cloth('#fff8ea', '#5f9fc0', 'hoops', (2.2, 1), duty=0.3, wrinkle=1.2)
            tube([(0.0, 0.02, 0.38), (0.0, 0.06, 0.95), (0.10, 0.02, 1.30), (0.05, -0.18, 1.42)], [0.98, 0.86, 0.50, 0.24], m, n=26, s=6)
            for j in range(3): t = np.linspace(-1.9, 1.9, 12); tube(np.stack([np.sin(t) * 1.02, -np.cos(t) * 1.0, 0.42 + j * 0.24 + 0.22 * np.sin(t * 0.8 + j * 2)], 1), 0.13, m, n=10, s=2)
        head((-0.12, -0.06, 2.16), 0.56, sk, rot=(0.05, 0.12 * wave, look), eyes='cross', look=(-0.35, 0.05), brow=(0.95, -0.10), browc='#3a2028', browr=0.10, mouth='frown', mw=0.24, mz=-0.60, nose=(0.24, 0.32, 0.22), blush=0.9, extra=lambda k: (towel(k), moustache(k, '#3a2028', w=0.52, drop=-0.06, z=-0.36, r=0.10, curl=0.14)))
        # the back brush, as an argument
        s = (-0.48, -0.02, 1.45); e = v3(-0.98, -0.28, 1.95 + 0.30 * wave); arm(s, e, (-0.6, -0.2, -0.6), clay(sk), sk, l=(0.52, 0.52), r=(0.14, 0.13, 0.11), d=(-0.1, -0.2, 1), palm=(0.4, -0.9, 0), s=0.27, curl=0.95, side=1)
        g = e + v3(0.0, -0.13, 0.17); t = unit(v3(-0.55 + 0.75 * wave, -0.1, 1)); tube([g - t * 0.35, g + t * 1.0], 0.052, wood('#d9964a'), n=10)
        with at(m=basis(g + t * 1.18, t, (1, 0, 0))): ball((0, 0, 0), (0.17, 0.12, 0.30), wood('#d9964a'), n=16, m=10); box((0, -0.17, 0), (0.26, 0.20, 0.50), felt('#fff3d8', scale=3), bev=0.05)
        arm((0.26, -0.05, 1.45), (0.52, -0.42, 1.12), (0.8, 0.1, -0.2), clay(sk), sk, l=(0.42, 0.42), r=(0.14, 0.13, 0.11), d=(0.2, -0.6, -0.5), palm=(0, 0, -1), s=0.27, curl=0.6, side=-1)


def spikes(k, col, wild=0.0):
    rnd = random.Random(8); m = yarn(col, twist=5); scalp(k, m, (50, 58, 92, 126), v3(0, 0.2, 1), n=40)
    for i in range(96):
        z = 1 - 1.35 * (i + 0.5) / 96; a = (i * 2.399963 + PI) % TAU - PI; p = math.degrees(math.acos(z))
        if p > hairline(a, (52, 60, 94, 128)): continue
        d = polar(p, a); q = k.pt(d, 0.0)[0]; o = unit(d + v3(0, 0.25, 0.55 + wild)); l = rnd.uniform(0.30, 0.46) * (1 + 0.5 * wild) * (1 if p < 75 else 0.7)
        tube([q, q + unit(d) * l * 0.4, q + unit(d) * l * 0.45 + o * l * 0.75 + v3(rnd.uniform(-.07, .07), rnd.uniform(-.05, .05), 0)], [0.105, 0.09, 0.012], m, n=6, s=4)


def writer(L=0.0, R=0.0, state='type', car=0.0):
    sk = '#efbe9c'; sw = knit('#c9583c', '#a8432f', n1=34, n2=6.5, stripe=0.95, duty=0.22); slv = knit('#c9583c', n1=24, n2=7); rib = knit('#c9583c', n1=26, n2=7, rib=True); tr = cloth('#4f6288', wrinkle=1.4)
    b = 0.10 * max(L, R); hip = v3(-1.95, 3.85, 2.72); S = v3(-1.12, 3.72, 5.62 - b); ph = 0.82; H = S + v3(0.32, -0.10, 1.40 - b * 0.5); rot = (0.24 + 0.06 * max(L, R), 0.06 + 0.05 * (R - L), 0.66)
    kw = dict(eyes='half', look=(0.45, -0.7), brow=(0.55, -0.04), mouth='flat', mw=0.18)
    if state == 'ding': H = H + v3(-0.10, 0, 0.16); rot = (-0.14, -0.06, 0.50); kw = dict(eyes='wide', look=(0.2, 0.35), brow=(-0.2, 0.24), mouth='smile', mw=0.24)
    if state == 'ret': H = H + v3(0.12, 0, 0.05); rot = (0.08, 0.20, 0.72); kw = dict(eyes='open', look=(0.7, -0.3), brow=(0.2, 0.08), mouth='smirk', mw=0.22)
    if state == 'fright': S = S + v3(-0.55, 0.15, 0.10); H = S + v3(-0.08, -0.08, 1.52); rot = (-0.12, -0.20, 0.62); kw = dict(eyes='wide', look=(0.75, 0.05), brow=(-0.6, 0.30), mouth='o', gape=1.3)
    if state == 'sorry': S = S + v3(-0.42, 0.10, 0.02); H = S + v3(0.0, -0.08, 1.44); rot = (0.02, 0.18, 0.66); kw = dict(eyes='open', look=(0.8, 0.05), brow=(-0.9, 0.12), mouth='frown', mw=0.20)
    sd = v3(cos(ph), sin(ph), 0); fw = v3(sin(ph), -cos(ph), 0)
    for s in (-1, 1):
        h = hip + sd * s * 0.45 + v3(0, 0, -0.06); leg(h, (0.95 - 0.35 * (s > 0), 2.30 + 0.95 * (s > 0), 0.46), (0.9, -0.3, 0.55), tr, felt('#c84a44'), l=(2.05, 2.15), r=(0.66, 0.56, 0.46), toe=(0.85, -0.5, 0), sole=felt('#f4e6c8'), s=0.86, sock=knit('#f2dca6', n1=20))
    T = Trunk([hip + v3(0, 0, -0.20), hip + v3(0.02, 0, 0.5), lerp(hip, S, 0.6) + v3(-0.12, 0.02, 0.1), S + v3(0, 0, -0.08), S + v3(0.12, -0.02, 0.36)], [1.14, 1.20, 1.14, 0.98, 0.54], sw, side=sd, flat=(1.0, 0.84))
    T.patch(-180, 180, 0.0, 0.10, rib, up=0.05, thick=0.10, nu=44, nv=5); collar(S + v3(0.14, -0.04, 0.42), 0.58, rib, rot=(0.12, 0.10, 0), h=0.24)

    def extra(k):
        specs(k, '#3a2026', r=0.25, tint='#ffffff', wire=0.042)
        with at((-1.02, -0.05, 0.20), (1.22, -0.04, 0)): tube([(0, 0, -0.55), (0, 0, 0.75)], 0.055, gloss('#ffc83a', rough=0.3), n=6, caps=(0, 0)); tube([(0, 0, 0.75), (0, 0, 0.92)], [0.055, 0.01], wood('#f0cfa0'), n=8, caps=(0, 0))
    head(H, 1.20, sk, rot=rot, sk=Skull(jaw=0.16, cheek=0.02, long=1.05), browc='#cfc6bd', browr=0.07, mz=-0.48, nose=(0.18, 0.26, 0.20), neck=0.12, hair=lambda k: spikes(k, '#e9e3da', 0.7 if state == 'fright' else 0), extra=extra, **kw)
    # hands: the near one is his right
    M = Matrix.Translation(TW['loc']) @ Euler(TW['rot']).to_matrix().to_4x4(); K = lambda *p: np.array(M @ Vector(p)); cf = rib; ln = dict(l=(1.72, 1.62), r=(0.50, 0.44, 0.36))
    ns, fs = S - sd * 1.0 + v3(0, 0, -0.12), S + sd * 1.0 + v3(0, 0, -0.12)
    if state in ('type', 'ding'):
        q = K(-0.62, -1.22, 1.20 + 0.75 * (1 - R) * (L > 0)) + v3(-0.50, -0.06, 0.10)
        if state == 'ding': arm(ns, v3(0.35, 1.85, 6.35), (0.7, -0.3, -0.9), slv, sk, d=(0.12, -0.1, 1), palm=(-0.3, -0.95, 0), s=0.70, curl=(0.02, 1.0, 1.0, 1.0), side=-1, cuff=cf, thumb=0.9, **ln)
        else: arm(ns, q, (0.1, -0.6, -0.8), slv, sk, d=(0.90, 0.10, -0.62 if not L else 0.10), palm=(-0.2, 0.1, -1), s=0.72, curl=0.45 if not L else 0.22, side=-1, cuff=cf, thumb=0.25, **ln)
        q = K(0.42, -0.88, 1.40 + 0.95 * (1 - L) * (R > 0)) + v3(-0.42, 0.04, 0.12); arm(fs, q, (0.0, -0.1, 1), slv, sk, d=(0.90, -0.16, -0.62 if not R else 0.15), palm=(-0.2, 0.1, -1), s=0.72, curl=0.45 if not R else 0.22, side=1, cuff=cf, thumb=0.25, **ln)
    elif state == 'ret':
        q = K(-1.95 + car, -0.25, 1.95) + v3(-0.30, 0.0, 0.10); arm(fs, q, (0, -0.3, -1), slv, sk, d=(1, -0.12, -0.15), palm=(0.1, -0.9, -0.4), s=0.68, curl=0.25, side=1, cuff=cf, thumb=0.3, l=(1.72, 1.62), r=(0.50, 0.44, 0.36))
        q = K(-0.40, -1.25, 1.24) + v3(-0.50, -0.06, 0.10); arm(ns, q, (0.1, -0.6, -0.8), slv, sk, d=(0.90, 0.10, -0.4), palm=(-0.2, 0.1, -1), s=0.68, curl=0.30, side=-1, cuff=cf, thumb=0.25, **ln)
    elif state == 'fright':
        for a, s in ((ns, -1), (fs, 1)): arm(a, a + sd * s * 0.95 + fw * 0.35 + v3(0, 0, 1.55), sd * s + v3(0, 0, -0.8), slv, sk, d=v3(0, 0, 1) + sd * s * 0.3, palm=fw, s=0.72, curl=0.08, side=s, cuff=cf, thumb=0.0, spread=2.5, l=(1.45, 1.35), r=(0.50, 0.44, 0.36))
    else:
        for a, s in ((ns, -1), (fs, 1)): arm(a, S + fw * 1.12 + sd * s * 0.26 + v3(0, 0, -0.05), sd * s * 0.6 + v3(0, 0, -1), slv, sk, d=v3(0, 0, 1) - sd * s * 0.35 + fw * 0.1, palm=-sd * s, s=0.66, curl=0.25, side=-s, cuff=cf, thumb=0.2, l=(1.45, 1.35), r=(0.50, 0.44, 0.36))


def act(car=0.0, L=0, R=0, state='type', bath=0, balls=0):
    carriage(car, sheetup=not bath); writer(L, R, state, car)
    if bath: detective(*((0.02, 0.0), (0.42, 1.0), (0.42, -0.7))[bath - 1])
    for i in range(3, 3 + balls * 4): x, d, r = FLOOR[i]; crumple(on(x, d, r * 0.85), r, i + 20)


LAYERS = {
    # the line fills up: the carriage goes left in three steps, two hands each. 6: ding. 7: back again. 8-10: the bath
    'man': [dict(car=c, L=l, R=1 - l) for c in (0.62, 0.0, -0.62) for l in (1, 0)] + [dict(car=-0.62, state='ding'), dict(car=0.62, state='ret'), dict(state='fright', bath=1), dict(state='fright', bath=2), dict(state='sorry', bath=3)],
    # pages that did not work out
    'balls': [dict(balls=1), dict(balls=2), dict(balls=3)],
}
