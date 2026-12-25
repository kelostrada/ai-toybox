"""Biscuit. Home alone. Has opinions about the trumpet."""
from props import *
from _c_bits import mouse, eye, fresh

TAN, DARK, CREAM, LIGHT = '#d9975a', '#8a4f30', '#fff4e4', '#efc08a'
SX, SY, SEAT = 1.15, 4.35, 2.72      # where he sits


def sofa():
    red, lt, dk = felt('#c4553f', scale=0.8, sheen=0.8), felt('#d9705a', scale=0.8, sheen=0.8), felt('#a8432f', scale=0.8, sheen=0.8)
    x0, x1 = -3.45, 9.6; m = (x0 + x1) / 2; w = x1 - x0
    box((m, 5.6, 1.35), (w - 0.5, 3.6, 1.6), dk, bev=0.3)
    slab([(x0 + 0.5, 1.0), (x0 + 0.45, 5.1), (x0 + 1.0, 6.05), (m - 2, 6.25), (m, 6.3), (m + 2, 6.25), (x1 - 1.0, 6.05), (x1 - 0.45, 5.1), (x1 - 0.5, 1.0)], 1.1, red, bev=0.42, y=6.2, s=5)
    for i, s in ((0, -1), (1, 1)):
        c = m + s * (w - 2.0) / 4; box((c, 5.05, SEAT - 0.42), ((w - 2.1) / 2, 3.3, 0.86), lt, bev=0.34)
        with at((c, 6.02, 4.25), (-0.16, 0, 0)): box((0, 0, 0), ((w - 2.3) / 2, 0.95, 2.5), lt if i == 0 else red, bev=0.42)
    for x in (x0, x1 - 0.1):
        box((x + (0.35 if x < 0 else -0.35), 5.0, 2.0), (1.25, 3.7, 2.9), red, bev=0.4); tube([(x + (0.30 if x < 0 else -0.30), 3.2, 3.65), (x + (0.30 if x < 0 else -0.30), 6.6, 3.65)], 0.76, red, n=28, s=2, caps=(0.4, 0.4))
        with at((x + (0.30 if x < 0 else -0.30), 2.92, 3.65), (PI / 2, 0, 0)): lathe([(0, 0.10), (0.48, 0.09), (0.55, 0.02), (0.55, -0.1)], lt, n=28)
    for x in (x0 + 0.6, x1 - 0.8): ball((x, 3.6, 0.28), (0.26, 0.26, 0.32), wood('#5a3220'), n=16, m=10)
    # what he did on Tuesday
    fl = snow(0.3); c = v3(7.35, 5.15, 4.75); rnd = random.Random(3)
    for i in range(22): a = rnd.uniform(0, TAU); q = rnd.random(); ball(c + v3(cos(a) * q * 0.62, -0.12 - 0.2 * (1 - q), sin(a) * q * 0.5), rnd.uniform(0.14, 0.27), fl, n=14, m=10)
    for i in range(9): a = i / 9 * TAU + 0.2; u = v3(cos(a), 0, sin(a)); tube([c + u * v3(0.6, 1, 0.5) + v3(0, 0.08, 0), c + u * v3(0.86, 1, 0.74) + v3(0, -0.22, 0), c + u * v3(1.05, 1, 0.80) + v3(0, -0.34, -0.08)], [0.16, 0.13, 0.02], red, n=10, flat=(1, 0.4), s=3)
    t = np.linspace(0, TAU * 4.5, 90); k = t / t[-1]; tube(np.stack([c[0] + 0.25 + 0.20 * np.cos(t) + 0.55 * k ** 1.5, c[1] - 0.35 - 0.1 * k + 0.06 * np.sin(t), c[2] + 0.15 + 1.35 * k + 0.12 * np.sin(t)], 1), 0.035, metal('#c8ccd8', rough=0.2), n=6, raw=True)


def telly():
    o = on(20, 26); wd = wood('#8a5a38', axis=0)
    with at(o, (0, 0, 0.10)):
        box((0, 0, 1.35), (3.5, 2.6, 0.18), wd, bev=0.05); box((0, 0, 0.55), (3.3, 2.4, 0.14), wd, bev=0.04)
        for x in (-1.55, 1.55):
            for y in (-1.1, 1.1): box((x, y, 0.70), (0.2, 0.2, 1.4), wd, bev=0.05)
        for i, (c, w) in enumerate((('#d8483f', 0.34), ('#f2c14a', 0.28), ('#3f8f86', 0.4), ('#8a5a9a', 0.3))): box((-1.0 + i * 0.44, -0.2, 1.0), (w, 1.4, 0.62 - 0.05 * (i % 2)), paint(c, rough=0.7), bev=0.03)
    with at(o + v3(0.05, 0, 1.44), (0, 0, 1.12)):
        cs = wood('#6a4630', axis=0, coat=0.4); box((0, 0.1, 1.45), (3.0, 2.1, 2.75), cs, bev=0.30); box((0, 1.25, 1.35), (2.0, 0.7, 1.7), gloss('#2a2232', rough=0.4), bev=0.25)
        box((0, -0.98, 1.52), (2.7, 0.16, 2.35), gloss('#e9e0cc', rough=0.3), bev=0.12)
        f = lambda u, v: v3((u - 0.5) * 2.25, -1.08 - 0.22 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2) ** 1.0, 1.60 + (v - 0.5) * 1.75); sheet(f, 16, 12, image('dog-tv', glow=2.6, rough=0.1, coat=1.0, bump=0.0))
        for i in range(2): ball((0.35 + 0.42 * i, -1.10, 0.52), (0.14, 0.08, 0.14), metal('#e0b050', rough=0.2), n=14, m=10)
        for s in (-1, 1): box((-1.52, 0.1 + 0.35 * s, 1.5), (0.03, 0.05, 1.3), gloss('#2a1a14'), bev=0.01)
        for i in range(5): box((-1.52, 0.25, 0.9 + i * 0.26), (0.05, 1.1, 0.07), gloss('#2a1a14'), bev=0.01)
        ball((0, 0.1, 2.86), (0.35, 0.35, 0.14), gloss('#2a2232', rough=0.3), n=20, m=10)
        for a in (-0.55, 0.48): tube([(0, 0.1, 2.9), (0.15 * a, 0.1 - 1.6 * a, 5.0 - abs(a) * 0.5)], 0.035, metal('#c8ccd8', rough=0.2), n=8, s=1); ball((0.15 * a, 0.1 - 1.6 * a, 5.0 - abs(a) * 0.5), 0.08, metal('#c8ccd8', rough=0.2), n=10, m=8)
        soft((0, -1.5, 1.7), (0, -6, 2.7), (2.2, 1.9), '#b4d4ff', 620, spread=150)


def build():
    fresh(); world('#2a3f8a', 0.35)
    shell('w-dog', 'planks', '#a08cb0', skirt='#dfe8fa', rep=(1.15, 1.0), ceil='#dfe6fa', crown='#e9effc')
    framed(W(119, 25.5, BACK), 3.25, 2.55, 'p-dogs', frame='#e0b050', mat='metal', fw=0.24); framed(W(82, 26, BACK), 1.75, 1.5, 'p-ball', frame='#e0b050', mat='metal', fw=0.18, rot=-0.10)
    sofa(); telly()
    # they left a light on for him
    c = W(151, 33, BACK - 5)
    with at(c):
        lathe([(0, 0), (0.30, 0), (0.32, 0.06), (0.22, 0.1), (0, 0.1)], metal('#e0b050', rough=0.2), n=20).location = (0, 0.4, -0.5); tube([(0, 0.4, -0.45), (0, 0.0, -0.75), (0, -0.25, -0.45), (0, -0.25, 0.1)], 0.06, metal('#e0b050', rough=0.2), n=10)
        with at((0, -0.25, 0)): lathe([(0.80, 0.0), (0.42, 1.05)], shadeglow('#ffc56e', 1.5, 0.0, 1.05), n=40); hoop(0.80, 0.05, felt('#e88a4a'), m=30); ball((0, 0, 0.35), 0.2, lampglow('#fff0c8', 6), n=14, m=10); bulb((0, -0.35, 0.1), '#ffbe72', 120, 0.4)
    # popcorn, a chewed slipper, an empty bowl and the last biscuit
    rnd = random.Random(9); pc = clay('#fff2c8', rough=0.8, lumps=2.5)
    for x, d in ((46, 8), (54, 15), (60, 6), (67, 12), (74, 7), (80, 14), (89, 8), (97, 13), (104, 6), (110, 12), (50, 20), (70, 19), (126, 6)):
        o = on(x, d, 0.10)
        for i in range(4): ball(o + v3(rnd.uniform(-0.11, 0.11), rnd.uniform(-0.1, 0.1), rnd.uniform(0, 0.12)), rnd.uniform(0.07, 0.12), pc, n=10, m=8)
    o = on(114, 17)
    with at(o, (0, 0, 0.75), 0.85):
        ball((0, 0, 0.12), (0.5, 1.05, 0.14), felt('#7a5ab0'), n=28, m=12); ball((0, -0.36, 0.30), (0.50, 0.68, 0.44), cloth('#8f6cc8', '#f2d29a', 'check', (6, 3)), n=28, m=16, warp=lambda V: np.c_[V[:, 0], V[:, 1], np.maximum(V[:, 2], -0.3)])
        for i in range(5): ball((-0.35 + 0.17 * i, -1.02 + 0.05 * (i % 2), 0.32), 0.12, felt('#3a2450'), n=10, m=8)
    o = on(143, 14); bl = gloss('#2f9f98', rough=0.18)
    with at(o):
        lathe([(0, 0.0), (1.15, 0.0), (1.18, 0.08), (0.95, 0.78), (0.86, 0.80), (0.82, 0.70), (0.9, 0.25), (0, 0.22)], bl, n=48); text('BISCUIT', 0.42, clay('#fff6e6'), (0, -1.10, 0.38), rot=(-0.28, 0, 0), depth=0.02)
        mouse((0.05, 0.05, 0.24), 0.95, turn=-0.35, paws=((-0.11, -0.44, 0.62), (0.13, -0.44, 0.62)), eyes='happy', tail=0)
        with at((0.05, 0.05, 0.24), (0, 0, -0.35), 0.95):
            sh = [(sin(a) * (0.30 if 0.6 < a % PI < 2.5 else 0.36) * 1.0, cos(a) * 0.17) for a in np.linspace(0, TAU, 18, endpoint=False)]; slab(sh, 0.10, clay('#c98a4a', rough=0.8), bev=0.04, y=-0.56).location = (0, 0, 0.62)
    key(0.62, side=-1, warm='#eaf0ff', cool='#7f9cff', fill=1.15, top=0.65); soft((-3.5, -8, 8.5), (1.2, 4, 6.0), 3.5, '#fff0e2', 330); soft((0, -10, 2.6), (0, 1.5, 0), (18, 1.5), '#dfe4ff', 420)


# ---------- Biscuit ----------

def ear(s, path, r=(0.24, 0.44, 0.52, 0.30), side=(0.75, -0.65, 0)):
    tube(path, r, felt(DARK, scale=0.8, fuzz=1.3), n=20, s=6, flat=(1, 0.24), side=side)


def biscuit(rot, mouth='shut', eyes='open', look=(-0.6, -1, 0), ears='down', lift=0.0, k=1.36, brow=0.0):
    """His head, in units of its own size, nose along -Y."""
    br, wh, lt = felt(TAN, scale=0.8, fuzz=1.3), felt(CREAM, scale=0.8, fuzz=1.3), felt(LIGHT, scale=0.8); pk = clay('#f0808c', rough=0.32); ink = gloss('#1c1218', rough=0.1, coat=1.0)
    R = np.array(Euler(rot).to_matrix()); jaw = {'shut': 0.02, 'howl': 0.78, 'oo': 0.42, 'woof': 0.80, 'grin': 0.66}[mouth]
    with at((0, 0, 0), rot, k):
        ball((0, 0.05, 0.10), (0.98, 0.95, 0.88), br, n=48, m=32)
        for s in (-1, 1): ball((0.48 * s, -0.42, -0.24), (0.50, 0.50, 0.46), br, n=28, m=18)
        tube([(0, -0.93, -0.05), (0, -0.91, 0.34), (0, -0.72, 0.68), (0, -0.40, 0.93)], [0.24, 0.21, 0.17, 0.05], wh, n=16, s=5, flat=(1, 0.45), side=(1, 0, 0))
        # muzzle, nose, and what is under it
        ball((0, -0.98, -0.20), (0.54, 0.64, 0.40), wh, n=36, m=24)
        for s in (-1, 1):
            ball((0.25 * s, -1.20, -0.32), (0.34, 0.40, 0.29 if mouth != 'howl' else 0.24), wh, n=28, m=18)
            for i in range(3): ball((0.33 * s + 0.09 * s * (i % 2), -1.50 + 0.10 * (i % 2), -0.24 - 0.09 * i), 0.026, felt('#c9a88a'), n=8, m=6)
        ball((0, -1.56, -0.02), (0.26, 0.18, 0.19), ink, n=26, m=18); tube([(0, -1.60, -0.16), (0, -1.585, -0.38)], 0.022, ink, n=6, s=2)
        with at((0, -0.50, -0.42), (jaw, 0, 0)):
            ball((0, -0.42, -0.10), (0.37, 0.60, 0.19), wh, n=28, m=16)
            if jaw > 0.2:
                ball((0, -0.42, 0.015), (0.30, 0.50, 0.10), clay('#7a2430', rough=0.4), n=24, m=12)
                if mouth in ('grin', 'woof'): tube([(0, -0.10, 0.08), (0, -0.55, 0.14), (0.06, -0.98, 0.10)] + ([(0.16, -1.20, -0.16), (0.20, -1.25, -0.46)] if mouth == 'grin' else []), [0.16, 0.22, 0.20] + ([0.21, 0.16] if mouth == 'grin' else []), pk, n=16, s=5, flat=(1, 0.36), side=(1, 0, 0))
                else: ball((0, -0.50, 0.07), (0.20, 0.36, 0.09), pk, n=18, m=10)
        if jaw > 0.2: ball((0, -0.72, -0.44), (0.34, 0.46, 0.20), clay('#5a1a26', rough=0.5), n=22, m=12)
        if mouth in ('howl', 'oo'): ball((0, -0.86, -0.56), (0.31, 0.46, 0.26), clay('#5a1a26', rough=0.5), rot=(0.35, 0, 0), n=22, m=12)
        # eyes and what he thinks of it
        for s in (-1, 1):
            kd = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]; c = v3(0.40 * s, -0.76, 0.33); out = unit((0.30 * s, -1, 0.22))
            if kd in ('shut', 'happy'):
                ball(c, 0.25, felt(LIGHT, scale=0.8), n=24, m=16); t = np.linspace(-1.05, 1.05, 11); sd = unit(np.cross((0, 0, 1), out)) * -1; u = 1 if kd == 'happy' else -1
                tube([c + 0.262 * (sd * -sin(q) + out * cos(q) * 0.96 + v3(0, 0, u * (0.40 * cos(q) - 0.22))) for q in t], [0.02, 0.036, 0.042, 0.036, 0.02], ink, n=8, s=1)
            else: eye(c, 0.27, out, R.T @ unit(look), lid={'open': 0.22, 'wide': 0.0, 'half': 0.62}[kd], lidm=felt(LIGHT, scale=0.8))
            tube([(0.22 * s, -0.86, 0.72 - 0.07 * brow + lift * 0.05), (0.42 * s, -0.82, 0.78 + lift * 0.05), (0.62 * s, -0.68, 0.70 + 0.07 * brow + lift * 0.05)], [0.05, 0.085, 0.045], felt(DARK, scale=0.8), n=10, s=4)
        E = {'down': lambda s: [(0.66 * s, 0.05, 0.66), (1.06 * s, -0.02, 0.42), (1.22 * s, -0.12, -0.28), (1.10 * s, -0.22, -0.98)],
             'perk': lambda s: [(0.64 * s, 0.0, 0.74), (1.10 * s, -0.05, 0.86), (1.46 * s, -0.18, 0.32), (1.44 * s, -0.28, -0.40)],
             'fly': lambda s: [(0.64 * s, 0.05, 0.70), (1.14 * s, 0.02, 0.96), (1.70 * s, -0.02, 0.98), (2.10 * s, -0.10, 0.62)],
             'hang': lambda s: [(0.66 * s, 0.05, 0.60), (1.12 * s, -0.08, 0.62), (1.66 * s, -0.22, 0.36), (2.14 * s, -0.30, 0.10)],
             'back': lambda s: [(0.66 * s, 0.10, 0.62), (1.02 * s, 0.38, 0.40), (1.16 * s, 0.86, 0.10), (1.12 * s, 1.30, -0.10)]}
        for s in (-1, 1):
            e = ears if isinstance(ears, str) else ears[0 if s < 0 else 1]
            if e == 'over': ear(s, [(0.62 * s, -0.12, 0.80), (0.68 * s, -0.82, 0.84), (0.44 * s, -1.20, 0.38), (0.20 * s, -1.36, -0.16)], r=(0.22, 0.40, 0.45, 0.26), side=(1, 0, 0.35))
            else: ear(s, E[e](s), side=(0.75 * s, -0.65, 0) if e in ('down', 'perk') else (0.1 * s, -0.9, 0.5) if e == 'fly' else (0.3, -0.35, 0.9) if e == 'hang' else (0.6 * s, 0.1, 0.8))


def body(hop=0.0, lean=0.0):
    br, wh, lt = felt(TAN, scale=0.8, fuzz=1.3), felt(CREAM, scale=0.8, fuzz=1.3), felt(DARK, scale=0.8, fuzz=1.3); ink = felt('#c9a88a')
    for s in (-1, 1):
        ball((1.02 * s, 0.45, 0.78), (0.78, 1.0, 0.88), br, rot=(0, 0.12 * s, 0), n=34, m=22); ball((1.16 * s, -0.72, 0.20), (0.38, 0.66, 0.24), wh, n=26, m=14)
        for q in (-0.12, 0.10): tube([(1.16 * s + q, -1.33, 0.30), (1.16 * s + q, -1.37, 0.14)], 0.022, ink, n=6, s=1)
    Trunk([(0, 0.75, 0.55), (0, 0.45, 1.5), (0.5 * lean, 0.0, 2.6 + hop * 0.6), (0.9 * lean, -0.26, 3.5 + hop)], [1.12, 1.16, 0.95, 0.66], br, flat=(1.0, 0.88))
    ball((0.4 * lean, -0.50, 2.15 + hop * 0.5), (0.70, 0.52, 1.28), wh, n=34, m=24)
    for s in (-1, 1):
        f = v3(0.46 * s, -1.05 - 0.15 * (hop > 0.2), 0.24 + hop * (0.9 if s < 0 else 0.7)); tube([(0.55 * s + 0.4 * lean, -0.52, 2.35 + hop * 0.6), (0.52 * s, -0.86, 1.35 + hop * 0.8), f + v3(0, 0.08, 0.10)], [0.36, 0.30, 0.26], wh, n=20, s=6); ball(f + v3(0, -0.20, -0.02), (0.34, 0.47, 0.23), wh, n=26, m=14)
        for q in (-0.11, 0.09): tube([f + v3(q, -0.63, 0.07), f + v3(q, -0.66, -0.09)], 0.022, ink, n=6, s=1)
    with at((0.85 * lean, -0.28, 3.42 + hop), (0.30, 0.12 * lean, 0)):
        lathe([(0.66, -0.13), (0.77, -0.12), (0.79, 0.0), (0.77, 0.12), (0.66, 0.13)], felt('#e0402f'), n=40, s=2)
        with at((0, -0.80, -0.26)): lathe([(0, -0.05), (0.22, -0.05), (0.24, 0), (0.22, 0.05), (0, 0.05)], metal('#ffcf5a', rough=0.2), n=24).data.transform(Matrix.Identity(4)); ball((0, 0, 0), (0.23, 0.07, 0.23), metal('#ffcf5a', rough=0.2), n=22, m=12)


def tail(w=0.0):
    br, wh = felt(TAN, scale=0.8, fuzz=1.3), felt(CREAM, scale=0.8, fuzz=1.3); P = [(1.45, 0.75, 0.42), (2.10, 0.45, 0.60 + 0.10 * w), (2.55 + 0.10 * w, 0.30, 1.15 + 0.10 * w), (2.62 + 0.52 * w, 0.25, 1.85 - 0.12 * abs(w)), (2.50 + 0.98 * w, 0.2, 2.42 - 0.38 * abs(w))]
    tube(P[:4], [0.34, 0.30, 0.26, 0.23], br, n=18, s=6); tube([lerp(np.array(P[2]), np.array(P[3]), 0.72), P[3], P[4]], [0.245, 0.24, 0.08], wh, n=18, s=6)


POSE = {
    'tv': dict(rot=(0.04, 0.02, -0.62), look=(-0.9, -0.6, -0.05)),
    'us': dict(rot=(0.02, -0.10, -0.02), look=(0, -1, 0.05), ears='perk', lift=1),
    'wind': dict(rot=(0.42, 0.06, -0.50), eyes='half', brow=-1, look=(-0.6, -0.8, -0.5)),
    'howl1': dict(rot=(-0.42, 0.0, -0.95), mouth='oo', eyes='shut', brow=1),
    'howl2': dict(rot=(-0.82, 0.0, -1.18), mouth='howl', eyes='shut', ears='back', brow=1, lift=1),
    'howl3': dict(rot=(-0.70, 0.0, -1.02), mouth='howl', eyes='shut', ears='back', brow=1, lift=1),
    'woof': dict(rot=(-0.16, -0.04, -0.52), mouth='woof', eyes='wide', ears='fly', look=(-0.7, -0.8, 0), lift=1),
    'tilt': dict(rot=(0.05, 0.62, -0.08), look=(0, -1, 0.1), eyes='wide', ears=('perk', 'down'), lift=1),
    'over': dict(rot=(0.06, 0.92, -0.02), look=(0, -1, 0), eyes='wide', ears=('over', 'hang'), lift=1),
    'grin': dict(rot=(-0.12, -0.20, 0.0), mouth='grin', eyes='happy', ears='fly', brow=1, lift=1),
}


def act(p='tv', w=0.0):
    hop = {'woof': 0.45, 'wind': -0.12, 'howl2': 0.10, 'howl3': 0.10, 'grin': 0.16}.get(p, 0.0); lean = {'tilt': 0.18, 'over': 0.34, 'grin': -0.10}.get(p, 0.0)
    with at((SX, SY, SEAT), (0, 0, -0.28)):
        body(hop, lean); tail(w)
        up = p in ('howl2', 'howl3'); h = (0.95 * lean, -0.55 + (0.25 if up else 0), 4.55 + hop + (0.12 if up else 0))
        with at(h, (0, 0, 0.28)): biscuit(**POSE[p])


LAYERS = {
    'dog': [dict(p=q) for q in ('us', 'wind', 'howl1', 'howl2', 'howl3', 'woof', 'tilt', 'over', 'grin')],
    'tail': [dict(w=-1.0), dict(w=1.0)],
}
CUT = {'dog': (54, 0, 152, 98), 'tail': (90, 56, 137, 93)}
