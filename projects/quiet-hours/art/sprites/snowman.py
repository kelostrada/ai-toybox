"""The snowman, in pieces, so that he can lean, bounce, lose his head and find it again.
Every piece has its own origin: a ball sits on it, the head turns round the neck, an arm round the shoulder."""
from outdoor import *


def lump(r, z, seed, flat=0.92):
    rnd = random.Random(seed); P = [(rnd.uniform(0, TAU), rnd.uniform(-1, 1), rnd.uniform(0.02, 0.06)) for _ in range(9)]
    def w(V):
        k = np.ones(len(V))
        for a, h, q in P: d = v3(cos(a) * sqrt(1 - h * h), sin(a) * sqrt(1 - h * h), h); k += q * np.clip((V @ d - 0.55) / 0.45, 0, 1) ** 2 - q * 0.4
        return V * k[:, None]
    ball((0, 0, z), (r, r, r * flat), snow(k=1.2), n=56, m=36, warp=w)


coal = lambda: clay('#2a242c', rough=0.55, sss=0.0, lumps=1.6)
stick = lambda: wood('#6b4636', rough=0.8, coat=0)


def base():
    lump(2.1, 1.75, 1, 0.9); fuse([ball((x, y, 0.02), (a, b, c), snow(), n=24, m=14) for x, y, a, b, c in ((0, -0.2, 2.4, 1.9, 0.5), (-1.2, -0.9, 1.3, 1.0, 0.42), (1.3, -0.8, 1.2, 1.0, 0.36), (0.2, -1.3, 1.2, 0.9, 0.36))], snow(k=1.2), voxel=0.09, smooth=8)


def middle():
    lump(1.55, 1.25, 2, 0.92)
    for z, x in ((0.7, 0.02), (1.3, -0.03), (1.9, 0.03)): q = sqrt(max(0, 1.55 ** 2 - ((z - 1.25) / 0.92) ** 2)); ball((x, -q - 0.02, z), (0.16, 0.10, 0.15), coal(), n=12, m=9)


def scarf():
    k = knit('#d8433c', '#fff3e0', n1=26, n2=7, stripe=0.5)
    ring([(cos(a) * 1.22, sin(a) * 1.18, 0.10 * sin(a * 2 + 1)) for a in np.linspace(0, TAU, 16, endpoint=False)], 0.33, k, n=16, side=(0, 0, 1), flat=(1.0, 0.8))
    tube([(0.55, -1.15, -0.05), (0.72, -1.52, -0.75), (0.66, -1.66, -1.7)], [0.30, 0.36, 0.38], k, n=16, flat=(1.0, 0.34), side=(1, 0, 0), s=8)
    for i in range(6): tube([(0.36 + i * 0.12, -1.68, -1.98), (0.36 + i * 0.12, -1.70, -2.3)], 0.045, yarn('#d8433c' if i % 2 else '#fff3e0'), n=6, s=2)


def face(eyes='open', mouth='smile', look=(0, 0)):
    lump(1.16, 0.98, 3, 0.95); f = lambda x, z, u=0.0: v3(x, -sqrt(max(0.02, 1.16 ** 2 - x * x - ((z - 0.98) / 0.95) ** 2)) - u, z)
    for s in (-1, 1):
        x = 0.40 * s; k = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]
        if k == 'open': ball(f(x + look[0] * 0.05, 1.22 + look[1] * 0.05), (0.15, 0.09, 0.17), coal(), n=14, m=10); ball(f(x - 0.04 + look[0] * 0.09, 1.28 + look[1] * 0.08, 0.09), 0.035, lampglow('#ffffff', 2.0), n=8, m=6)
        elif k == 'wide': ball(f(x, 1.25), (0.21, 0.10, 0.24), coal(), n=16, m=12); ball(f(x - 0.06, 1.34, 0.10), 0.05, lampglow('#ffffff', 2.0), n=8, m=6)
        else:
            b = {'happy': 0.10, 'closed': -0.09, 'tight': 0.0}[k]; tube([f(x + q * 0.19, 1.20 + b * (1 - q * q) + (0.10 * abs(q) * (1 if (q < 0) == (s < 0) else -1) if k == 'tight' else 0), 0.03) for q in np.linspace(-1, 1, 7)], [0.035, 0.06, 0.06, 0.035], coal(), n=8, s=2)
    if mouth in ('smile', 'flat', 'sad'):
        b = {'smile': 0.17, 'flat': 0.0, 'sad': -0.12}[mouth]
        for q in np.linspace(-1, 1, 6): ball(f(q * 0.46, 0.52 + b * q * q, 0.0), (0.075, 0.055, 0.07), coal(), n=10, m=8)
    else:
        w, h = {'laugh': (0.36, 0.26), 'o': (0.17, 0.19), 'sneeze': (0.24, 0.15)}[mouth]
        g = lambda u, v: f(cos(u * TAU) * w * v, 0.50 + sin(u * TAU) * h * v * ((0.35 if sin(u * TAU) > 0 else 1.0) if mouth == 'laugh' else 1), 0.02); sheet(g, 26, 6, clay('#3c1a26', rough=0.4, sss=0), closed=True)
        ring([f(cos(a) * w, 0.50 + sin(a) * h * ((0.35 if sin(a) > 0 else 1.0) if mouth == 'laugh' else 1), 0.02) for a in np.linspace(0, TAU, 18, endpoint=False)], 0.045, coal(), n=8, s=2)
    for s in (-1, 1): ball(f(0.66 * s, 0.86, -0.02), (0.17, 0.03, 0.12), clay('#f7b3b8', rough=0.7), n=14, m=8)


def carrot():
    m = clay('#f0823a', rough=0.5, lumps=1.4); tube([(0, 0.1, 0), (-0.34, -0.42, 0.06), (-0.92, -0.80, 0.10)], [0.20, 0.15, 0.04], m, n=16, s=6, wob=0.05)


def hat():
    f = felt('#7d62ab'); lathe([(0, 0.0), (1.42, 0.02), (1.47, 0.10), (1.36, 0.16), (0.88, 0.17), (0.84, 0.3), (0.80, 1.25), (0.86, 1.42), (0.80, 1.50), (0, 1.52)], f, n=48, s=2)
    lathe([(0.86, 0.20), (0.90, 0.24), (0.89, 0.50), (0.85, 0.52)], cloth('#f2c14a', rough=0.6), n=40)
    with at((0.62, -0.68, 0.42), (0.3, 0.1, -0.3)):       # a sprig of holly
        for a in (-0.9, 0.0, 0.9): tube([(0, 0, 0), (sin(a) * 0.28, -0.04, cos(a) * 0.32), (sin(a) * 0.5, 0, cos(a) * 0.56)], [0.06, 0.15, 0.02], gloss('#2f7a48', rough=0.35), n=10, flat=(1, 0.3), side=(cos(a), 0, -sin(a)))
        for x, z in ((-0.09, 0.0), (0.09, -0.02), (0.0, 0.11)): ball((x, -0.10, z), 0.095, gloss('#d92f36'), n=12, m=9)
    heap(-0.7, 0.66, 1.46, -0.62, 0.6, 0.26, 9, lip=0.1, droop=0.1)


def twig(s, wave=0.0):
    m = stick(); a = v3(0, 0, 0); b = v3(1.15 * s, -0.25, 0.55 + wave * 0.5); c = v3(2.15 * s, -0.35, 1.15 + wave)
    tube([a, b, c], [0.11, 0.09, 0.06], m, n=9, s=5, wob=0.08)
    for q in ((0.42, -0.02, 0.40), (0.14, -0.05, 0.55), (0.5, 0.02, 0.02)): tube([c, c + v3(q[0] * s, q[1], q[2]) * 0.6, c + v3(q[0] * s, q[1], q[2])], [0.055, 0.045, 0.02], m, n=7, s=3)
    tube([lerp(b, c, 0.35), lerp(b, c, 0.35) + v3(0.05 * s, 0, 0.42)], [0.05, 0.02], m, n=7, s=3)


SPRITES = {
    'snowman-base': dict(box=(-30, -42, 30, 10), make=base), 'snowman-mid': dict(box=(-19, -31, 19, 4), make=middle), 'snowman-scarf': dict(box=(-18, -8, 18, 28), make=scarf),
    'snowman-hat': dict(box=(-17, -22, 17, 7), make=hat), 'snowman-nose': dict(box=(-13, -7, 5, 5), make=carrot), 'snowman-arm-l': dict(box=(-32, -22, 4, 6), make=lambda: twig(-1)), 'snowman-arm-r': dict(box=(-4, -22, 32, 6), make=lambda: twig(1)),
    **{f'snowman-head-{k}': dict(box=(-15, -26, 15, 5), make=(lambda a=a: face(*a))) for k, a in {'smile': ('open', 'smile'), 'left': ('open', 'smile', (-1, 0)), 'right': ('open', 'smile', (1, 0)), 'up': ('open', 'smile', (0, 1)), 'happy': ('happy', 'laugh'), 'wide': ('wide', 'o'), 'sleep': ('closed', 'flat'), 'sneeze': ('tight', 'sneeze'), 'wink': (('open', 'happy'), 'smile'), 'sad': ('open', 'sad')}.items()}}


def whole():
    base()
    with at((0, 0, 3.05)): middle()
    with at((0, 0, 5.6)): scarf(); face('open', 'smile')
    with at((0, -1.1, 6.62)): carrot()
    with at((-0.1, 0, 7.45), (0, -0.12, 0)): hat()
    with at((1.35, -0.2, 4.9)): twig(1)
    with at((-1.35, -0.2, 4.9)): twig(-1)


SPRITES['snowman-whole'] = dict(box=(-40, -96, 40, 10), make=whole)
