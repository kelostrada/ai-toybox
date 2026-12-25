"""Uncle Bela. You turned his light on. He did not notice."""
from props import *
from _c_bits import mouse, fresh

D = 45
SK, GREY = '#f0b594', '#c4b6a6'
ZM = 2.95        # the top of the mattress
X0, X1 = -5.75, 8.25


def bed():
    wd, dk = wood('#a85a3e'), wood('#8f4a34'); o = on(84, D); y0, y1 = 2.75, 6.6
    for y in (y0, y1):
        for x, h in ((W(9, 0, 30)[0], 7.55), (W(159, 0, 30)[0], 5.3)):
            lathe([(0, 0), (0.26, 0), (0.34, 0.3), (0.24, 0.6), (0.27, h * 0.5), (0.24, h - 0.7), (0.34, h - 0.5), (0.24, h - 0.35), (0.0, h - 0.3)], dk, n=24, s=3).location = (x, y, 0); ball((x, y, h), 0.40, wd, n=24, m=16)
    xl, xr = W(9, 0, 30)[0], W(159, 0, 30)[0]
    with at((xl, 0, 0)): box((0, (y0 + y1) / 2, 4.4), (0.26, y1 - y0, 4.6), wd, bev=0.1)
    with at((xr, 0, 0)): box((0, (y0 + y1) / 2, 3.1), (0.26, y1 - y0, 3.0), wd, bev=0.1)
    box(((xl + xr) / 2, y0, 1.62), (xr - xl, 0.24, 0.85), wood('#a85a3e', axis=0), bev=0.06)
    box(((xl + xr) / 2, (y0 + y1) / 2, 2.35), (xr - xl - 0.4, y1 - y0 + 0.1, 1.15), cloth('#fff8ec', '#9fb8d8', 'stripes', (14, 1), duty=0.3), bev=0.3)


def clock(x, col, a=0.0, hop=0.0):
    c = W(x, 40, BACK - 8); z = ZS + 0.98 + hop; m = gloss(col, rough=0.18); br = metal('#e8bc58', rough=0.2); dk = gloss('#2a1a20', rough=0.3)
    with at((c[0], c[1], z), (0, a, 0)):
        with at((0, 0, 0), (PI / 2, 0, 0)):
            lathe([(0, -0.30), (0.80, -0.30), (0.90, -0.22), (0.92, 0.22), (0.86, 0.32), (0.74, 0.34), (0.74, 0.27), (0, 0.27)], m, n=44)
        card((0, -0.285, 0), 1.46, 1.46, image('p-clockface', alpha=True, rough=0.4, coat=0.3))
        for q, l, w in ((2.1, 0.36, 0.07), (0.15 + x, 0.52, 0.05)): tube([(0, -0.31, 0), (sin(q) * l, -0.31, cos(q) * l)], w, dk, n=6, s=1)
        ball((0, -0.32, 0), 0.06, m, n=10, m=8)
        for s in (-1, 1):
            tube([(s * 0.45, 0, -0.70), (s * 0.68, 0, -1.00)], [0.08, 0.06], dk, n=8, s=2)
            with at((s * 0.52, 0, 0.92), (0, 0.55 * s, 0)): lathe([(0.36, 0.0), (0.35, 0.10), (0.24, 0.26), (0.06, 0.32), (0, 0.32)], br, n=26); tube([(0, 0, -0.22), (0, 0, 0.1)], 0.05, dk, n=8, s=1); ball((0, 0, 0.36), 0.05, dk, n=8, m=6)
        k = 0.30 * (1 if a > 0 else -1 if a < 0 else 0); tube([(0, 0, 0.88), (k * 0.6, 0, 1.16)], 0.035, dk, n=6, s=1); ball((k * 0.75, 0, 1.24), 0.10, dk, n=12, m=8)


ZS = 0


def build():
    global ZS
    fresh(); shell('w-snorer', 'planks', '#9a6a44', skirt='#fff6dc', rep=(1.1, 1.0), ceil='#fff6e0', crown='#fff1cc')
    x, z = shelf(99, 159, 41, '#8f5a3a', depth=1.6); ZS = z
    framed(W(62, 29, BACK), 2.75, 2.05, 'p-mountains', frame='#8f5a3a', fw=0.2, rot=0.13)
    pendant(86, 12.5, 50, '#e8604a', r=1.15, power=330)
    bed()
    # the pillow
    f = lambda V: np.stack([V[:, 0] * (1 - 0.12 * V[:, 2] ** 2), V[:, 1], V[:, 2] * (1 - 0.35 * np.abs(V[:, 0]) ** 3) * (1 - 0.25 * np.abs(V[:, 1]) ** 3)], 1)
    ball((-5.75, 4.6, 3.75), (1.75, 1.75, 1.0), cloth('#ffffff', '#c3d4ea', 'stripes', (16, 1), duty=0.22, wrinkle=1.8), rot=(0, -0.62, 0), n=44, m=26, warp=f)
    # under the bed and round it
    for x, d, t in ((106, 12, 0.95), (119, 15, 0.70)):
        with at(on(x, d, 0.05), (0, 0, t), 0.92): 
            ball((0, 0, 0.12), (0.5, 1.0, 0.14), paint('#6a3a28'), n=26, m=12); ball((0, -0.34, 0.28), (0.50, 0.66, 0.42), cloth('#b8423a', '#f2d29a', 'check', (6, 3)), n=26, m=16, warp=lambda V: np.c_[V[:, 0], V[:, 1], np.maximum(V[:, 2], -0.3)])
    # the mouse has to be up at six
    def muffs():
        t = np.linspace(-1.25, 1.25, 11); tube(np.stack([np.sin(t) * 0.37, 0 * t + 0.0, np.cos(t) * 0.34 + 0.04], 1), 0.03, metal('#c8ccd4'), n=8, s=1)
        for s in (-1, 1): ball((0.36 * s, 0, 0.02), (0.10, 0.17, 0.17), felt('#e8604a'), n=18, m=12)
        for s in (-1, 1): tube([(0.05 * s, -0.33, 0.155), (0.20 * s, -0.29, 0.165)], 0.018, gloss('#1a1014'), n=6, s=1)
    mouse(on(88, 9), 1.12, turn=-0.12, extra=muffs, paws=((0.10, -0.42, 0.44), (-0.10, -0.44, 0.40)))
    key(0.82, side=-1, fill=0.8)


def quilt(h):
    """h is how high he is: 0 out, 1 in."""
    pw = image('p-patchwork', rough=0.95, rep=(1.62, 1.0), bump=0.5, sheen=0.3, dist=0.03); H = 1.75 + 2.95 * h; cx = 0.55 - 0.1 * h; sx = 2.55 + 0.22 * h
    y0, y1 = 2.38, 6.6; NX, NV = 13, 8
    def top(x, y):
        yy = (y - 4.55) / 1.75; b = 1 / (1 + abs((x - cx) / sx) ** 3.4) * max(0.0, 1 - 0.55 * yy * yy)
        legs = 0.85 * np.exp(-((x - 4.4) / 2.6) ** 2) * max(0, 1 - 0.7 * yy * yy); feet = 1.25 * np.exp(-((x - 7.15) / 0.75) ** 2) * max(0, 1 - 0.8 * yy * yy)
        chest = 0.95 * np.exp(-((x + 3.2) / 1.5) ** 2) * max(0, 1 - 0.7 * yy * yy)
        return ZM + 0.18 + max(b * H, legs, feet * 0.75, chest) + 0.25 * min(b * H, legs + chest)
    def f(u, v):
        x = lerp(-4.35, 8.05, u); puff = (abs(sin(PI * NX * u)) * abs(sin(PI * NV * v))) ** 0.45 * 0.13
        if v < 0.32:
            w = v / 0.32; lo = 1.05 + 0.10 * sin(u * 31); hi = top(x, y0) - 0.12; y = y0 - 0.20 - 0.10 * sin(u * 37) * (1 - w) - puff; return v3(x + 0.10 * sin(u * 37) * (1 - w), y, lerp(lo, hi, w))
        w = (v - 0.32) / 0.68; y = lerp(y0 - 0.10, y1, w); return v3(x - puff * 0.3, y - puff * 0.5, top(x, y) + puff)
    sheet(f, 170, 100, pw, thick=0.10)
    # the turned-down sheet
    g = lambda u, v: v3(lerp(-4.75, -4.05, v) + 0.05 * sin(u * 17), lerp(2.12, 6.5, u) - 0.05, (lerp(1.6, top(-4.2, y0) - 0.1, u / 0.25) if u < 0.25 else top(lerp(-4.75, -4.05, v), lerp(y0, y1, (u - 0.25) / 0.75))) + 0.13 * sin(v * PI) + 0.06)
    sheet(g, 40, 10, cloth('#fffaf0', wrinkle=1.2), thick=0.07)
    return top


def sheep(k):
    wl, dk = snow(0.4), felt('#6a545c'); P = {0: (23, 107, 9, 0.10), 1: (43, 50, 14, -0.45), 2: (77, 28, 12, 0.0), 3: (133, 58, 12, 0.48), 4: (138, 107, 9, 0.0)}[k]; x, y, d, tilt = P
    crouch, fly = k in (0,), k in (1, 2, 3)
    with at(W(x, y, d), (0, tilt, 0), 1.10):
        rnd = random.Random(3); N = 46; sq = 0.86 if crouch else 1.0
        ball((0, 0, 0), (0.95, 0.66, 0.66 * sq), wl)
        for i in range(N):
            z = 1 - 2 * (i + 0.5) / N; a = i * 2.399963; q = sqrt(1 - z * z); ball((q * cos(a) * 0.98, q * sin(a) * 0.68, z * 0.70 * sq), rnd.uniform(0.24, 0.33), wl, n=16, m=11)
        # legs: tucked, stretched out, or standing
        for sx, sy in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            b = v3(0.55 * sx, 0.32 * sy, -0.45)
            if fly: P = [b, b + v3(0.38 * sx, 0, -0.28), b + v3(0.90 * sx, 0, -0.22 if sx > 0 else -0.30)]
            elif crouch: P = [b, b + v3(0.14 * sx, 0, -0.30), b + v3(0.02 * sx, 0, -0.50)]
            else: P = [b, b + v3(0.02 * sx, 0, -0.35), b + v3(0.03 * sx, 0, -0.80)]
            tube(P, [0.13, 0.12, 0.12], dk, n=12); ball(P[-1] + v3(0.02, -0.02, -0.02), (0.14, 0.15, 0.10), gloss('#1f151a', rough=0.3), n=12, m=8)
        ball((-1.18, 0, 0.12), 0.24, wl, n=16, m=11)
        # the face: looks where it is going, and at the end at you
        us = k in (0, 4); hx = 1.12 if k != 4 else 0.72
        with at((hx, -0.15 if not us else -0.52, 0.42 if k != 4 else 0.55), (0.05, 0, 1.15 if not us else (0.35 if k == 0 else -0.10)), 0.95):
            fc = felt('#8a6f78'); ball((0, 0, 0), (0.40, 0.42, 0.50), fc, n=28, m=18); ball((0, -0.26, -0.24), (0.29, 0.26, 0.25), felt('#a88d94'), n=22, m=14)
            for s in (-1, 1):
                tube([(0.32 * s, 0.05, 0.12), (0.62 * s, 0.0, 0.10), (0.80 * s, -0.02, -0.04)], [0.10, 0.15, 0.05], fc, n=12, flat=(1, 0.5), side=(0, 0, 1))
                ball((0.17 * s, -0.33, 0.13), 0.145, gloss('#fffaf0', rough=0.1), n=20, m=14)
                lk = {0: (0.35, 0.25), 4: (0, 0.05)}.get(k, (0, 0.2)); ball((0.17 * s + 0.045 * lk[0] * 2, -0.44, 0.13 + 0.10 * lk[1]), (0.072, 0.05, 0.085), gloss('#120c14', rough=0.05), n=14, m=10); ball((0.17 * s - 0.025 + 0.09 * lk[0], -0.485, 0.17 + 0.10 * lk[1]), 0.018, lampglow('#ffffff', 2), n=8, m=6)
                if k == 4:
                    with at((0.17 * s, -0.33, 0.13), (-0.55, 0, 0)): lathe([(cos(u) * 0.158, sin(u) * 0.158) for u in np.linspace(0, PI / 2, 8)], fc, n=20)
                ball((0.07 * s, -0.51, -0.20), (0.030, 0.02, 0.022), gloss('#2a181c'), n=8, m=6)
            t = np.linspace(-1, 1, 9); tube(np.stack([t * 0.15 + (0.03 if k == 4 else 0), -0.50 + 0.06 * t * t, -0.33 + 0.07 * t * t + (0.03 * t if k == 4 else 0)], 1), 0.02, gloss('#1f1216'), n=6, s=1)
            for x, y, z, r in ((0, -0.05, 0.50, 0.24), (-0.22, 0, 0.42, 0.19), (0.22, 0, 0.42, 0.19), (0, 0.15, 0.62, 0.2)): ball((x, y, z), r, wl, n=16, m=11)


def act(br=0.45, whew=0.0, ring=0, jump=None):
    for i, (x, c) in enumerate(((109.5, '#d8402f'), (129, '#2f8f96'), (148.5, '#eeb03a'))):
        a = 0 if not ring else (0.16 if (ring + i) % 2 else -0.16); clock(x, c, a, 0.0 if not ring else (0.10 if (ring + i) % 2 else 0.02))
    top = quilt(br)
    # his head
    hx = v3(-5.40, 3.75, 5.10 + 0.16 * br); g = 0.55 + 0.65 * br
    head(hx, 1.36, SK, rot=(-0.02 - 0.08 * br, -0.58 - 0.10 * br, 0.26), sk=Skull(jaw=0.04, cheek=0.12), eyes='closed', brow=(-0.35, 0.03 + 0.08 * br), browc=GREY, browr=0.085, mouth='o' if not whew else 'o', gape=(1.5 * g) if not whew else 0.18, mz=-0.60, nose=(0.26, 0.30, 0.25), nz=-0.05, blush=0.85, shadow='#cfa08c',
         hair=lambda q: (tufts(q, GREY, r=0.30), moustache(q, GREY, w=0.56, drop=0.10 - 0.16 * whew, z=-0.31, r=0.105, curl=0.05 + 0.16 * whew)), extra=lambda q: cone_cap(q, '#4f7fb8', to=(-1.45, 0.15, 0.62)))
    # one hand on the summit
    hz = top(-1.05, 3.2); slv = cloth('#fffaf0', '#8fb0d8', 'hoops', (1, 2.2), duty=0.35); hz2 = top(-0.25, 3.0)
    arm((-3.65, 3.3, 3.55), (-1.05, 2.85, hz + 0.36), (0.0, -1.0, -0.15), slv, SK, l=(1.9, 1.9), r=(0.56, 0.50, 0.42), d=(0.85, -0.05, (hz2 - hz) * 0.9), palm=(0.2, 0.1, -1), curl=0.25, side=-1, cuff=slv, s=0.62, thumb=0.2)
    # feet. One sock has a hole
    for i, (y, c, c2) in enumerate(((3.55, '#7fae4a', '#5f8a34'), (5.2, '#6f9a42', '#5f8a34'))):
        k = 0.10 * (br - 0.5) * (1 if i else -1); m = knit(c, c2, n1=22, n2=5, stripe=0.9, duty=0.4); b = v3(7.35 - 0.3 * i, y - 0.55, ZM + 1.15)
        tube([b + v3(-0.35, 0, -0.55), b + v3(-0.05, 0, 0.0), b + v3(0.05 + k, 0, 0.75), b + v3(0.0 + k * 2, 0, 1.38)], [0.42, 0.50, 0.46, 0.30], m, n=24, s=6)
        if i == 0:
            t = b + v3(0.02 + k * 2, -0.12, 1.62); ball(t + v3(0, 0, -0.05), (0.21, 0.23, 0.26), clay(SK), n=20, m=14); ball(t + v3(0, -0.20, 0.06), (0.10, 0.05, 0.11), clay('#ffd9cc', rough=0.25), n=14, m=10); hoop(0.225, 0.05, felt('#5f8a34'), m=22).location = tuple(t + v3(0, 0, -0.14))
    if jump is not None: sheep(jump)


LAYERS = {
    # in, by stages; out, by stages, through the moustache
    'bela': [dict(br=0.0), dict(br=0.25), dict(br=0.72), dict(br=1.0), dict(br=0.70, whew=1.0), dict(br=0.30, whew=1.0)],
    'clocks': [dict(ring=1), dict(ring=2)],
    'sheep': [dict(jump=0), dict(jump=4)],
    'leap': [dict(jump=1), dict(jump=2), dict(jump=3)],
}
CUT = {'bela': (12, 38, 164, 112), 'clocks': (94, 16, 163, 46), 'sheep': (0, 86, 168, 122)}
