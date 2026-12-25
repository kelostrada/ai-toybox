"""Teodor Blum knows one nocturne. Knows it extremely well."""
from props import *
from _b_bits import arm

TURN = rad(24)                  # how far the front of the piano is turned towards us
PO = v3(2.55, 4.45, 0)          # the middle of its front, on the floor
LONG, DEEP, HIGH = 5.4, 2.7, 6.9
MAN = v3(-0.45, 3.35, 0)
SIT = rad(60)                   # which way he sits
LID = HIGH + 0.24


def bench():
    """At the piano: +X to the treble (towards us), +Y into it."""
    return at(PO, (0, 0, TURN - PI / 2))


def local(p): return np.array(at.stack[-1].inverted() @ Vector([float(q) for q in p]))
def ldir(v): return np.array(at.stack[-1].inverted().to_3x3() @ Vector([float(q) for q in v]))


def rug(c, rx, ry, tex, edge, h=0.06):
    n = 80; a = np.arange(n) / n * TAU
    V = [(c[0], c[1], h)] + [(c[0] + cos(t) * rx, c[1] + sin(t) * ry, h) for t in a]; F, U = [], []
    for i in range(n):
        j = (i + 1) % n; F.append((0, i + 1, j + 1)); U += [(0.5, 0.5), (0.5 + 0.5 * cos(a[i]), 0.5 + 0.5 * sin(a[i])), (0.5 + 0.5 * cos(a[j]), 0.5 + 0.5 * sin(a[j]))]
    mk(V, F, image(tex, rough=0.95, bump=0.9, dist=0.05, sheen=0.3, spec=0.1), uv=U, smooth=False)
    ring(np.stack([c[0] + np.cos(a) * rx, c[1] + np.sin(a) * ry, np.full(n, h * 0.8)], 1), 0.085, yarn(edge, twist=5), s=1, side=(0, 0, 1))


def build():
    shell(image('piano-wall', rough=0.9, rep=(1.55, 1.527), bump=0.25, spec=0.15), 'planks', '#6b382a', skirt='#8f4f33', ceil='#f0ddb4', crown='#a9683c')
    rug(on(70, 34), 6.0, 2.35, 'r-plum', '#e6b765')
    f = W(30, 33, BACK); framed(f, 2.45, 3.05, 'p-portrait-man', frame='#6b382a', fw=0.24)
    f = W(60, 33, BACK); framed(f, 1.55, 2.08, 'piano-nocturne', frame='#e0b04a', fw=0.13, rot=0.05, mat='metal')
    papers()
    piano()
    candles()
    dressing_room()
    stool()
    key(1.06, side=1, fill=0.95)


def papers():
    """Every copy he ever bought."""
    rnd = random.Random(4); p = on(20, 50); z = 0.0
    cov, page = paint('#2b3a7c', rough=0.8), paint('#f7ecd0', rough=0.9)
    for i in range(15):
        h = rnd.uniform(0.10, 0.17); r = rnd.uniform(-0.22, 0.22); o = (p[0] + rnd.uniform(-0.12, 0.12), p[1] + rnd.uniform(-0.1, 0.1))
        box((o[0], o[1], z + h / 2), (2.05, 1.5, h), page, bev=0.01, rot=(0, 0, r)); box((o[0], o[1], z + h), (2.09, 1.54, 0.025), cov, bev=0.005, rot=(0, 0, r)); z += h + 0.012
    # one more, standing on the pile, and one against the wall
    with at((p[0] + 0.1, p[1] + 0.35, z + 0.93), (rad(-14), 0.04, 0.06)): box((0, 0.04, 0), (1.42, 0.07, 1.9), page, bev=0.01); card((0, 0, 0), 1.42, 1.9, image('piano-nocturne', rough=0.7))
    q = on(33, 70)
    for i, (dx, r) in enumerate(((0.0, 0.10), (0.75, -0.13))):
        with at((q[0] + dx, q[1] - 0.25 * i, 1.02), (rad(-13), r, 0)): box((0, 0.04, 0), (1.5, 0.07, 2.0), page, bev=0.01); card((0, 0, 0), 1.5, 2.0, image('piano-nocturne', rough=0.7))


def piano():
    kw = dict(dark='#34141a', rough=0.24, coat=0.55)
    w, wx, wy = wood('#74352b', axis=2, **kw), wood('#74352b', axis=0, **kw), wood('#7d3c2e', axis=1, **kw)
    gold = metal('#e6b650', rough=0.25); L, D, H = LONG, DEEP, HIGH
    with bench():
        box((0, D / 2, 0.30), (L + 0.3, D + 0.25, 0.60), wx, bev=0.12)
        box((0, D / 2, 0.66), (L + 0.12, D + 0.1, 0.14), wx, bev=0.05)
        box((0, D / 2, H / 2 + 0.2), (L, D, H - 0.4), w, bev=0.08)
        box((0, D / 2, H - 0.18), (L + 0.2, D + 0.2, 0.16), wx, bev=0.06)
        box((0, D / 2 - 0.02, H + 0.11), (L + 0.46, D + 0.46, 0.26), wx, bev=0.12)
        # the end that faces us: two framed panels
        for z0, z1 in ((0.95, 3.25), (4.15, 6.45)):
            for y in (0.32, D - 0.32): box((L / 2 + 0.03, y, (z0 + z1) / 2), (0.14, 0.20, z1 - z0), w, bev=0.05)
            for z in (z0 + 0.08, z1 - 0.08): box((L / 2 + 0.03, D / 2, z), (0.15, D - 0.5, 0.20), wy, bev=0.05)
        # and the front
        for x in (-1, 1):
            c = x * L / 4
            for z0, z1 in ((0.95, 3.1), (4.75, 6.5)):
                for s in (-1, 1): box((c + s * (L / 4 - 0.25), -0.03, (z0 + z1) / 2), (0.18, 0.14, z1 - z0), w, bev=0.04)
                for z in (z0, z1): box((c, -0.03, z), (L / 2 - 0.4, 0.15, 0.18), wx, bev=0.04)
        # keyboard
        box((0, -0.62, 3.50), (L, 1.62, 0.44), wx, bev=0.09)
        for s in (-1, 1): box((s * (L / 2 - 0.16), -0.62, 3.98), (0.34, 1.6, 0.66), wy, bev=0.13)
        iv, eb = gloss('#fff6e2', rough=0.16), gloss('#1c1218', rough=0.12); n = 18; q = (L - 0.72) / n; x0 = -L / 2 + 0.36
        for i in range(n): box((x0 + (i + 0.5) * q, -0.74, 3.80), (q - 0.022, 1.28, 0.26), iv, bev=0.035)
        for i in range(n - 1):
            if i % 7 not in (2, 6): box((x0 + (i + 1) * q, -0.48, 3.98), (q * 0.56, 0.78, 0.20), eb, bev=0.035)
        box((0, 0.0, 4.34), (L - 0.7, 0.16, 0.72), wx, bev=0.06, rot=(rad(-14), 0, 0))
        # music
        box((0.1, -0.30, 5.0), (2.7, 0.52, 0.10), wx, bev=0.03)
        for s in (-1, 1):
            with at((0.1 + s * 0.70, -0.40, 5.98), (rad(-9), 0, rad(6) * -s)): box((0, 0.03, 0), (1.38, 0.03, 1.85), paint('#fbf2dc', rough=0.9), bev=0.01); card((0, 0, 0), 1.38, 1.85, image('p-score', rough=0.85))
        # pedals
        for x in (-0.28, 0.28): tube([(x, 0.1, 0.36), (x, -0.45, 0.34), (x, -0.75, 0.24)], [0.07, 0.08, 0.12], gold, n=10, flat=(1, 0.5), side=(1, 0, 0))
    # legs under the keys, turned on a lathe
    for x in (-1, 1):
        with bench(), at((x * (L / 2 - 0.3), -1.18, 0)): lathe([(0.0, 0.0), (0.20, 0.0), (0.25, 0.12), (0.16, 0.30), (0.13, 0.5), (0.20, 1.2), (0.27, 2.3), (0.17, 2.7), (0.25, 2.9), (0.25, 3.32), (0, 3.32)], w, n=22, s=3)
    metronome()


METRO = (2.05, 2.05)


def metronome():
    with bench(): c = here((METRO[0], METRO[1], LID))
    w = wood('#a9643a', rough=0.35)
    with at(c, (0, 0, 0.10)):
        q = PI / 4
        with at((0, 0, 0), (0, 0, q)):
            lathe([(0.0, 0.0), (0.80, 0.0), (0.80, 0.16), (0.0, 0.16)], wood('#7a4430'), n=4, smooth=False, bev=0.03)
            lathe([(0.0, 0.16), (0.68, 0.16), (0.36, 1.92), (0.0, 1.92)], w, n=4, smooth=False, bev=0.04)
            lathe([(0.40, 1.90), (0.40, 1.98), (0.05, 2.18), (0.0, 2.18)], wood('#7a4430'), n=4, smooth=False, bev=0.02)
        with at((0, -0.462, 0.40), (-0.129, 0, 0)):
            slab([(-0.26, 0), (0.26, 0), (0.17, 1.32), (-0.17, 1.32)], 0.03, paint('#f7ecd0', rough=0.7), y=-0.02, bev=0.005)
            for i in range(7): box((0, -0.028, 0.16 + i * 0.16), (0.28 - 0.025 * i, 0.012, 0.025), gloss('#3a2028'))


def needle(k):
    with bench(): c = here((METRO[0], METRO[1], LID))
    gold = metal('#f2cf7d', rough=0.2)
    with at(c, (0, 0, 0.10)), at((0, -0.56, 0.42), (0, 0.42 * k, 0)):
        tube([(0, 0, 0), (0, 0, 1.75)], 0.032, gold, n=8); box((0, -0.01, 1.05), (0.24, 0.10, 0.22), gold, bev=0.03); ball((0, 0, 0), 0.07, gold)


CANDLE = (-1.95, 0.75)


def candles():
    with bench(): c = here((CANDLE[0], CANDLE[1], LID))
    gold = metal('#e6b650', rough=0.2); wax = clay('#fff3d6', rough=0.45, sss=0.5, lumps=0.8)
    with at(c):
        lathe([(0, 0), (0.62, 0.0), (0.66, 0.05), (0.40, 0.12), (0.14, 0.22), (0.10, 0.45), (0.16, 0.55), (0.10, 0.65), (0, 0.65)], gold, n=36, s=3)
        for x, z in ((-0.72, 0.72), (0, 0.98), (0.72, 0.72)):
            if x: tube([(0, 0, 0.50), (x * 0.45, 0, 0.40), (x * 0.95, 0, 0.48), (x, 0, z)], 0.055, gold, n=10)
            else: tube([(0, 0, 0.5), (0, 0, z)], 0.07, gold, n=10)
            with at((x, 0, z)):
                lathe([(0, 0), (0.24, 0.02), (0.27, 0.08), (0.18, 0.10), (0.17, 0.16), (0, 0.16)], gold, n=24)
                h = {-0.72: 0.86, 0: 1.12, 0.72: 0.62}[x]; lathe([(0, 0.05), (0.13, 0.05), (0.135, h), (0.10, h + 0.03), (0.0, h - 0.02)], wax, n=20)
                for a, l in ((0.4, 0.3), (2.6, 0.5), (4.4, 0.22)): tube([(cos(a) * 0.12, sin(a) * 0.12, h), (cos(a) * 0.15, sin(a) * 0.15, h - l * 0.6), (cos(a) * 0.145, sin(a) * 0.145, h - l)], [0.03, 0.035, 0.05], wax, n=8)
                tube([(0, 0, h - 0.02), (0.01, 0, h + 0.10)], 0.014, gloss('#2a1410'), n=6)
                lathe([(0.0, h + 0.05), (0.055, h + 0.11), (0.068, h + 0.17), (0.035, h + 0.30), (0.0, h + 0.42)], lampglow('#ffb43a', 9), n=16, s=3)
                lathe([(0.0, h + 0.07), (0.034, h + 0.12), (0.036, h + 0.17), (0.0, h + 0.27)], lampglow('#fff2c0', 16), n=12, s=3)
        bulb((0, -0.35, 2.3), '#ffbe6a', 120, 0.4)


def dressing_room():
    """Somebody else in this flat is an artist, too."""
    x, _, _ = W(150, 100, BACK); y = BACK / 10
    dark = clay('#2a1218', rough=0.9, sss=0.0); red = paint('#b8323a', rough=0.45)
    arch = lambda w, h: [(-w, 0)] + [(-w * cos(a), h + w * sin(a)) for a in np.linspace(0, PI, 13)] + [(w, 0)]
    with at((x, y - 0.27, 0.0)):
        slab(arch(0.60, 0.72), 0.05, wood('#e0b070'), y=-0.03, bev=0.02); slab(arch(0.47, 0.70), 0.05, dark, y=-0.06, bev=0.0)
        # the door stands open, with a star on it
        with at((-0.50, -0.05, 0), (0, 0, rad(-38))):
            slab([(p + 0.47, q) for p, q in arch(0.46, 0.70)], 0.06, red, y=-0.03, bev=0.02)
            pt = [(0.47 + cos(i / 10 * TAU + PI / 2) * (0.21 if i % 2 == 0 else 0.095), 0.74 + sin(i / 10 * TAU + PI / 2) * (0.21 if i % 2 == 0 else 0.095)) for i in range(10)]
            slab(pt, 0.03, metal('#f2cf5a', rough=0.25), y=-0.075, bev=0.008); ball((0.80, -0.07, 0.52), 0.045, metal('#f2cf5a'))
        ball((0.15, 0.05, 0.4), 0.13, lampglow('#ffb050', 3)); bulb((0.1, -0.35, 0.5), '#ffb050', 2.2, 0.1)
    # and a bouquet from an admirer
    with at((x + 0.95, y - 0.55, 0)):
        lathe([(0, 0), (0.13, 0), (0.17, 0.26), (0.14, 0.26), (0, 0.2)], gloss('#4a7aa8'), n=18)
        for a, h, c in ((0.0, 0.62, '#e85a6a'), (2.1, 0.52, '#f2c14a'), (4.2, 0.55, '#f6f0e4')):
            q = v3(cos(a) * 0.16, sin(a) * 0.12, h); tube([(0, 0, 0.2), q], 0.02, clay('#5f8a3a'), n=6); ball(q, 0.085, felt(c), n=12, m=8)


def stool():
    w = wood('#5a2c26', rough=0.3, coat=0.4)
    with at(MAN + v3(0.02, 0.05, 0)):
        lathe([(0, 1.92), (1.02, 1.92), (1.08, 2.0), (1.02, 2.10), (0, 2.10)], w, n=40)
        lathe([(0, 2.08), (0.98, 2.08), (1.10, 2.22), (1.04, 2.40), (0.7, 2.47), (0, 2.49)], felt('#a8323f'), n=44, s=3)
        for i in range(18):
            a = i / 18 * TAU; ball((cos(a) * 1.075, sin(a) * 1.075, 2.15), 0.045, metal('#e6b650'), n=8, m=6)
        tube([(0, 0, 0.7), (0, 0, 1.95)], 0.16, w, n=14); lathe([(0, 0.55), (0.3, 0.6), (0.34, 0.75), (0.2, 0.95), (0.16, 1.0)], w, n=20)
        for i in range(3):
            a = i / 3 * TAU + 0.35; tube([(cos(a) * 0.15, sin(a) * 0.15, 0.78), (cos(a) * 0.6, sin(a) * 0.6, 0.62), (cos(a) * 0.98, sin(a) * 0.98, 0.14)], [0.13, 0.12, 0.10], w, n=10)


def mane(sk, col, flop=0.0):
    """White hair, swept up and back by a man who conducts himself. flop > 0 throws it forward."""
    rnd = random.Random(8); m = yarn(col, twist=5); hl = (50, 60, 94, 130)
    scalp(sk, m, hl, v3(0, 0.35, 1), up=0.05)
    ball((0, 0.36 - 0.42 * flop, 0.86 + 0.12 * abs(flop)), (0.82, 0.74, 0.50), m, n=26, m=16)
    for row, (n, p0) in enumerate(((46, 0), (26, -22), (14, -38))):
        for i in range(n):
            a = ((i + 0.5 + 0.3 * row) / n * TAU + PI) % TAU - PI; p = hairline(a, hl) + p0 + rnd.uniform(-4, 2); q = sk.pt(polar(p, a), 0.03)[0]
            o = unit(v3(q[0], q[1], 0.0)); f = max(0.0, cos(a)); j = lambda k=0.05: rnd.uniform(-k, k)
            b = -0.34 * flop; u = 0.16 * abs(flop)
            if f > 0.25: P = [q, v3(q[0] * 1.04 + j(), q[1] * 1.10 + b * 0.4, q[2] + 0.30 + j()), v3(q[0] * 0.98 + j(), q[1] * 0.45 + b, 1.34 + 0.10 * row + u + j()), v3(q[0] * 0.92 + j(0.1), 0.52 + b * 1.6, 1.30 + u + j(0.1)), v3(q[0] * 1.0 + j(0.1), 1.10 + b * 2.0, 0.98 + 1.2 * u + j(0.12))]
            else: P = [q, q + o * 0.18 + v3(0, 0.06, 0.12), q + o * 0.34 + v3(j(), 0.24 + b * 0.3, 0.10 + u + j()), q + o * 0.52 + v3(j(0.08), 0.42 + b * 0.5, 0.20 + 1.6 * u + j(0.1))]
            tube(P, [0.075, 0.115, 0.115, 0.095, 0.02][:len(P)] if len(P) == 5 else [0.08, 0.115, 0.10, 0.02], m, n=7, s=4)


def bowtie(c, w, mat, rot=(0, 0, 0)):
    with at(c, rot):
        for s in (-1, 1):
            def pinch(V, s=s): V = V.copy(); V[:, 2] *= 0.40 + 0.60 * (1 + s * V[:, 0]) / 2; return V
            ball((s * w * 0.52, 0, 0), (w * 0.50, w * 0.17, w * 0.36), mat, n=18, m=12, warp=pinch)
        ball((0, -w * 0.05, 0), (w * 0.15, w * 0.17, w * 0.18), mat, n=14, m=10)


def man(lh=0.0, rh=0.0, lean=0.0, nod=0.0, flop=0.0, tilt=0.0, face='play', clap=None, stare=False):
    sk = '#f0c7a4'; coat = felt('#3d3559', sheen=0.7); trou = cloth('#3a3350', '#4a4264', 'stripes', (18, 1), duty=0.2); white = cloth('#fff8ea', wrinkle=0.6); shine = gloss('#201826', rough=0.16)
    # where the keys are
    with bench(): kl, kr, ab = here((-1.25, -0.95, 3.98)), here((0.95, -0.95, 3.98)), here((0, -1, 0)) - here((0, 0, 0))
    with at(MAN, (0, 0, SIT)):
        P = [(0, 0.12, 2.72), (0, 0.02 - 0.10 * lean, 3.45), (0, 0.10 - 0.36 * lean, 4.35), (0, 0.10 - 0.66 * lean, 5.10), (0, 0.06 - 0.80 * lean, 5.52)]
        T = Trunk(P, [1.16, 1.26, 1.20, 1.04, 0.50], coat, flat=(1.0, 0.80))
        T.patch(-30, 30, 0.16, 0.97, white, up=0.045, edge=lambda u, v, a, k: (a * (0.45 + 0.75 * v), k))
        for s in (-1, 1): T.patch(s * 13, s * 46, 0.40, 0.95, felt('#2c2542', sheen=0.8), up=0.10, thick=0.07, edge=lambda u, v, a, k, s=s: (a * (0.42 + 0.78 * v) + s * 4, k))
        for i in range(3): T.button(0, 0.30 + 0.17 * i, 0.075, metal('#f2cf7d'), up=0.08)
        # tails
        fl = max(0.0, flop) + 0.6 * max(0.0, -lean)
        for s in (-1, 1): sheet(lambda u, v, s=s: v3(s * 0.12 + (s * u) * (0.62 + 0.10 * v), 0.80 + 0.42 * v + (0.35 + 0.9 * fl) * v * v, 3.35 - 2.35 * v + 1.0 * fl * v * v + 0.10 * sin(u * 3) * v), 12, 14, coat, thick=0.10)
        # legs: one on the pedal, one tucked away
        leg((-0.55, -0.15, 2.80), (-0.62, -1.95, 0.36), (0, -1, 0.9), trou, shine, l=(1.85, 1.95), r=(0.60, 0.52, 0.42), toe=(0.12, -1, -0.02), sole=paint('#2a1a1a'), s=0.80, sock=knit('#c8323f', n1=20))
        leg((0.55, -0.15, 2.80), (0.66, 0.05, 0.62), (0, -1, 0.3), trou, shine, l=(1.85, 1.85), r=(0.60, 0.52, 0.42), toe=(0.05, -1, -0.55), sole=paint('#2a1a1a'), s=0.80, sock=knit('#c8323f', n1=20), up=(0, -0.45, 1))
        neck = v3(*P[4]); h = neck + v3(0, -0.22 - 0.16 * lean, 1.33 - 0.10 * abs(lean) - 0.12 * max(0, nod))
        pointy_collar(neck + v3(0, 0.0, -0.05), 0.55, white, rot=(0.16 + 0.2 * lean, 0, 0), drop=0.42)
        bowtie(neck + v3(0, -0.68 - 0.02 * lean, -0.02), 0.52, gloss('#fffaf0', rough=0.5), rot=(0.2, 0, 0))
        eyes, brow, mouth, gape, turn = dict(play=('closed', (-0.5, 0.10), 'smile', 0.5, -0.52), bliss=('closed', (-0.8, 0.18), 'smile', 0.5, -0.62), hush=('closed', (-0.9, 0.10), 'o', 0.15, -0.38), crash=('closed', (0.7, 0.02), 'grin', 0.5, -0.45),
                                             stare=('wide', (-0.2, 0.26), 'o', 0.9, -0.24), bravo=('happy', (-0.6, 0.20), 'laugh', 1.0, -0.30))[face]
        head(h, 1.24, sk, rot=(nod, tilt, turn), sk=Skull(jaw=0.12, cheek=0.07, long=1.04), eyes=eyes, look=(0.85, 0.55), brow=brow, browc='#f2ece4', browr=0.085, mouth=mouth, gape=gape, mw=0.25, mz=-0.60, nose=(0.23, 0.29, 0.21), nz=-0.08, blush=0.65, neck=0.18,
             hair=lambda q: (mane(q, '#f4eee6', flop), moustache(q, '#f4eee6', w=0.50, drop=0.08, z=-0.31, r=0.09, curl=0.05)))
        # arms
        sh = [v3(s * 1.08, 0.04 - 0.62 * lean, 5.02) for s in (-1, 1)]; kw = dict(l=(1.72, 1.66), r=(0.50, 0.44, 0.36), s=0.60, cuff=white)
        if clap is None:
            for s, key_, up, hint in ((-1, kr, rh, (-0.7, 0.3, -0.75)), (1, kl, lh, (0.9, 0.25, -0.5))):
                w = local(key_ + unit(ab) * (0.82 - (0.22 if s < 0 else 1.0) * up) + v3(0, 0, 0.34 + (2.05 if s < 0 else 1.85) * up)); fwd = ldir(-unit(ab))
                arm(sh[(s + 1) // 2], w, hint, coat, sk, d=fwd * (1 - 0.55 * up) + v3(0, 0, -0.42 - 0.75 * up), palm=v3(0, 0, -1) - fwd * (0.25 + 0.9 * up), curl=(0.50, 0.40, 0.46, 0.55) if not up else (0.22, 0.30, 0.38, 0.46), side=-s, thumb=0.4, **kw)
        else:
            for s in (-1, 1): arm(sh[(s + 1) // 2], (s * (0.26 + 0.72 * clap), -1.62, 4.95 + 0.12 * s), (s, 0.1, -0.5), coat, sk, d=(-0.10 * s, -0.35, 1.0), palm=(-s, -0.12, 0), curl=0.12, side=-s, thumb=0.3, **kw)


def mouse(k):
    """k: 0 runs in, 1 ta-da, 2 bows."""
    with bench(): c = here((1.18 if k else 0.62, 0.62, LID))
    fur, pink, blk, wht = felt('#b9b2bb', fuzz=0.8), clay('#f0a0a0'), felt('#35304a', sheen=0.6), felt('#fffaf0')
    with at(c, (0, 0, (0.75, 0.0, 0.70)[k]), 0.80):
        bend_ = (0.55, -0.12, 1.12)[k]; hip = v3(0, 0.05, 0.62)
        # legs and tail
        step = ((-0.42, 0.30), (0.10, -0.05), (0.10, -0.05))[k]
        for s, y in ((-1, step[0]), (1, step[1])):
            b = v3(0.24 * s, -y if k == 0 else y, 0.10 if not (k == 0 and s > 0) else 0.32); tube([hip + v3(0.2 * s, 0, -0.1), b + v3(0, 0.04, 0.1)], [0.17, 0.10], fur, n=10); ball(b + v3(0, -0.14, 0), (0.13, 0.27, 0.10), pink, n=14, m=8)
        tube([(0, 0.5, 0.5), (0.35, 0.9, 0.3), (0.85, 0.85, 0.55), (1.02, 0.7, 1.05), (0.85, 0.6, 1.35)], [0.07, 0.065, 0.055, 0.045, 0.02], pink, n=8, s=6)
        with at(hip, (bend_, 0, 0)):
            ball((0, 0.02, 0.55), (0.52, 0.47, 0.76), blk, n=26, m=18); ball((0, -0.10, 0.52), (0.34, 0.41, 0.62), wht, n=22, m=16)
            for s in (-1, 1): sheet(lambda u, v, s=s: v3(s * (0.05 + 0.32 * u), 0.42 + 0.30 * v + 0.10 * v * v, 0.25 - 0.75 * v), 6, 8, blk, thick=0.06)
            bowtie((0, -0.46, 1.10), 0.32, gloss('#e0323a', rough=0.4))
            for i in range(2): ball((0, -0.52, 0.45 + 0.25 * i), 0.045, metal('#f2cf7d'), n=8, m=6)
            # arms
            A = (((-0.45, 0.85), (-1.05, -0.10), (-0.55, -0.75), 0.75), ((0.45, 0.85), (1.05, -0.10), (0.75, 0.55), 0.6)) if k == 0 else (((-0.45, 0.88), (-1.0, 0.0), (-1.35, -0.12), 1.35), ((0.45, 0.88), (1.0, 0.0), (1.35, -0.12), 1.35)) if k == 1 else (((-0.45, 0.88), (-0.5, -0.4), (0.05, -0.50), 0.55), ((0.45, 0.88), (1.05, 0.10), (1.40, 0.35), 1.0))
            for (x, z), (ex, ey), (hx, hy), hz in A:
                tube([(x, 0, z), (ex * 0.9, ey, (z + hz) / 2), (hx, hy, hz)], [0.17, 0.15, 0.12], blk, n=12); q = unit(v3(hx - ex * 0.9, hy - ey, hz - (z + hz) / 2)); ball(v3(hx, hy, hz) + q * 0.13, 0.13, pink, n=12, m=8)
                for f in (-1, 0, 1): tube([v3(hx, hy, hz) + q * 0.15, v3(hx, hy, hz) + q * 0.32 + np.cross(q, (0, 1, 0)) * 0.10 * f], [0.055, 0.035], pink, n=6, s=2)
        n = hip + np.array(Euler((bend_, 0, 0)).to_matrix() @ Vector((0, 0, 1.28)))
        with at(n + v3(0, (-0.18, -0.08, -0.28)[k], (0.45, 0.55, 0.14)[k]), ((-0.02, -0.12, 1.05)[k], (0, 0.14, 0)[k], 0)):
            ball((0, 0, 0.10), (0.60, 0.58, 0.55), fur, n=26, m=18)
            tube([(0, -0.30, 0.0), (0, -0.66, -0.05), (0, -0.88, -0.03)], [0.36, 0.22, 0.10], fur, n=18)
            ball((0, -1.00, 0.0), (0.12, 0.10, 0.10), clay('#e8687a', rough=0.3), n=14, m=10)
            for s in (-1, 1):
                with at((0.48 * s, 0.10, 0.62), (0.05, 0.30 * s, 0.30 * s)): ball((0, 0, 0), (0.42, 0.09, 0.44), fur, n=24, m=14); ball((0, -0.06, -0.01), (0.31, 0.06, 0.33), pink, n=22, m=12)
                if k == 1:
                    t = np.linspace(0.3, PI - 0.3, 8); tube(np.stack([0.25 * s + np.cos(t) * 0.11, np.full(8, -0.545), 0.14 + np.sin(t) * 0.10], 1), 0.028, gloss('#1a1018'), n=6, s=1)
                else: ball((0.25 * s, -0.47, 0.20), (0.085, 0.07, 0.115), gloss('#140c12', rough=0.05, coat=1), n=14, m=10); ball((0.23 * s, -0.55, 0.25), 0.024, lampglow('#ffffff', 2))
                for i in range(3): tube([(0.10 * s, -0.86, -0.04), (0.62 * s, -0.80 + 0.08 * i, 0.10 - 0.13 * i)], [0.010, 0.006], gloss('#fff8f0'), n=5, s=2)
            if k == 1: ball((0, -0.72, -0.24), (0.13, 0.11, 0.10), clay('#8a2030', rough=0.4), n=14, m=10)


def act(tick=0.0, mus=None, **k):
    man(**k)
    needle(tick)
    if mus is not None: mouse(mus)


LAYERS = {
    'man': [
        dict(lh=1.0, lean=-0.25, nod=-0.05, tilt=-0.08, flop=-0.3, face='bliss'),                    # 0 left hand up
        dict(rh=1.0, lean=-0.10, nod=0.02, tilt=0.12, flop=0.1),                                     # 1 right hand up
        dict(lean=-0.75, nod=-0.22, tilt=-0.10, flop=-0.6, face='bliss'),                            # 2 leaning back, dreaming
        dict(lean=0.85, nod=0.34, tilt=0.10, flop=0.35, face='hush'),                                # 3 nose to the keys
        dict(lh=1.35, rh=1.25, lean=-0.70, nod=-0.34, flop=-1.0, face='bliss'),                      # 4 both up, before the bar
        dict(lean=0.60, nod=0.50, tilt=-0.05, flop=1.0, face='crash'),                               # 5 down
        dict(lh=0.35, rh=0.45, lean=-0.35, nod=-0.22, flop=-0.2, face='stare'),                      # 6 who is that
        dict(clap=1.0, lean=0.05, nod=-0.10, tilt=0.10, face='bravo'), dict(clap=0.0, lean=0.12, nod=0.0, tilt=-0.08, face='bravo'),
    ],
    'tick': [dict(tick=-1), dict(tick=1)],
    'mouse': [dict(mus=0), dict(mus=1), dict(mus=2)],
}
CUT = {'mouse': (99, 2, 127.5, 56), 'tick': (127.5, 10, 147, 52)}
