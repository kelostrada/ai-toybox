"""Nonna Pia has not been told when to stop."""
from props import *
from _b_bits import arm

D = 40
AT = on(106, D)
YAW = rad(-46)                   # she looks to our left, and a little at us
SK = '#f3c6a6'
SCARF = ['#d8432f', '#f5c545', '#2f8f96', '#fbeed2', '#8a4778', '#f0904a', '#4f62b0', '#94b85a']
LAND = on(80, 17)                # where the scarf reaches the floor
HEAP = on(48, 25)                # and where most of it is


def build():
    shell(image('knitter-wall', rough=0.9, rep=(1.55, 1.785), bump=0.25, spec=0.15), 'planks', '#a5613f', skirt='#fff3e0', ceil='#fbe9da', crown='#fff3e0')
    rug(on(95, 28), 6.3, 2.5, 'r-teal', '#f7e3c0')
    f = W(85, 29, BACK); framed(f, 2.0, 2.5, 'p-nonna', frame='#8a4f3a', fw=0.18, rot=-0.03)
    f = W(68, 31, BACK); framed(f, 1.25, 1.5, 'p-baby', frame='#e0b04a', fw=0.12, rot=0.05, mat='metal')
    dressed()
    floor_lamp()
    basket()
    window_end()
    key(0.98, side=-1, fill=1.1)


def rug(c, rx, ry, tex, edge, h=0.06):
    n = 80; a = np.arange(n) / n * TAU
    V = [(c[0], c[1], h)] + [(c[0] + cos(t) * rx, c[1] + sin(t) * ry, h) for t in a]; F, U = [], []
    for i in range(n):
        j = (i + 1) % n; F.append((0, i + 1, j + 1)); U += [(0.5, 0.5), (0.5 + 0.5 * cos(a[i]), 0.5 + 0.5 * sin(a[i])), (0.5 + 0.5 * cos(a[j]), 0.5 + 0.5 * sin(a[j]))]
    mk(V, F, image(tex, rough=0.95, bump=0.9, dist=0.05, sheen=0.3, spec=0.1), uv=U, smooth=False)
    ring(np.stack([c[0] + np.cos(a) * rx, c[1] + np.sin(a) * ry, np.full(n, h * 0.8)], 1), 0.085, yarn(edge, twist=5), s=1, side=(0, 0, 1))


def ribbon(P, N, w, first=0, seg=1.15, t=0.13, frills=(0, 0), wool=None):
    """Knitted, w wide, along P; N says which way is up from the flat side. A new colour every `seg`."""
    P, N = np.asarray(P, float), np.asarray(N, float); s = 7; Q = spline(np.c_[P, N], s); C = Q[:, :3]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    n = Q[:, 3:] - np.sum(Q[:, 3:] * T, 1)[:, None] * T; n /= np.linalg.norm(n, axis=1)[:, None]; b = np.cross(T, n)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; a = np.arange(18) / 18 * TAU; ca, sa = np.cos(a), np.sin(a); X = np.sign(ca) * np.abs(ca) ** 0.45 * w / 2; Y = np.sign(sa) * np.abs(sa) ** 0.8 * t / 2
    at_ = lambda q: [np.array([np.interp(q, L, M[:, i]) for i in range(3)]) for M in (C, n, b)]
    k = 0; x0 = 0.0
    while x0 < L[-1] - 1e-6:
        x1 = min(L[-1], x0 + seg); rings, vs = [], []; m = max(3, int((x1 - x0) / 0.12))
        for i, q in enumerate(np.linspace(x0, x1, m)):
            c, nn, bb = at_(q); z = 0.94 if i in (0, m - 1) else 1.0; rings.append(c + np.outer(X * z, unit(bb)) + np.outer(Y * z, unit(nn))); vs.append(q)
        loft(rings, knit(SCARF[(first + k) % 8], n1=max(8, int(w * 13)), n2=4.6), vs=vs); k += 1; x0 = x1
    for e, side in ((0, -1), (-1, 1)):
        if frills[e]:
            c, nn, bb = C[e], n[e], b[e]
            for i in range(9):
                o = c + bb * (i / 8 - 0.5) * w * 0.92; d = T[e] * side; tube([o, o + d * 0.25 - v3(0, 0, 0.02), o + d * 0.52 + bb * 0.05 * sin(i * 2.4)], [0.055, 0.06, 0.05], yarn(SCARF[(first + (k - 1 if e else 0)) % 8]), n=6, s=2)
    return first + k


def dressed():
    """A shelf where everything wears something knitted."""
    x, z = shelf(11, 59, 41, '#8f5a3c', depth=1.6); y = BACK / 10 - 0.80; px = lambda q: W(q, 41, BACK - 8)[0]
    with at((px(21), y, z), k=1.08):   # the teapot
        red = knit('#d8432f', '#fff0dc', n1=44, n2=7, stripe=1.05, duty=0.16)
        lathe([(0, 0.02), (0.62, 0.02), (0.78, 0.18), (0.84, 0.52), (0.74, 0.92), (0.44, 1.18), (0.10, 1.26), (0, 1.27)], red, n=44, s=3); pompom((0, 0, 1.46), 0.27, '#fff3e0', n=90)
        ch = gloss('#7fb6c8', rough=0.15); tube([(0.74, 0, 0.42), (1.05, 0, 0.58), (1.22, 0, 0.98)], [0.19, 0.13, 0.10], ch, n=14); tube([(-0.72, 0, 0.88), (-1.10, 0, 0.92), (-1.14, 0, 0.48), (-0.74, 0, 0.30)], 0.085, ch, n=10)
    with at((px(39), y, z)):           # the cactus, against the cold
        lathe([(0, 0), (0.34, 0), (0.44, 0.52), (0.50, 0.54), (0.50, 0.66), (0, 0.66)], clay('#d9774a', rough=0.7), n=30); g = clay('#5f9a55', rough=0.6)
        lathe([(0, 0.6), (0.33, 0.62), (0.42, 0.95), (0.38, 1.35), (0.20, 1.58), (0, 1.62)], g, n=30, s=2, wave=lambda a, z: 0.06 * np.cos(9 * a)); tube([(0.36, 0, 0.95), (0.66, 0, 1.02), (0.70, 0, 1.36)], [0.15, 0.16, 0.14], g, n=14)
        for i in range(26): a, h = i * 2.4, 0.75 + 0.5 * (i % 7) / 7; q = v3(cos(a) * 0.41, sin(a) * 0.41, h); tube([q, q * v3(1.18, 1.18, 1.02)], [0.012, 0.005], gloss('#fff8e0'), n=4, s=1)
        for s in (-1, 1): ball((0.13 * s, -0.385, 1.12), 0.045, gloss('#1a1018'), n=10, m=8)
        tube([(-0.09, -0.40, 1.00), (0, -0.42, 0.96), (0.09, -0.40, 1.00)], 0.018, gloss('#1a1018'), n=6)
        with at((0, 0, 1.40), (0.05, 0.12, 0)): lathe([(0.42, -0.08), (0.48, 0.0), (0.42, 0.10), (0.36, 0.34), (0.16, 0.55), (0, 0.58)], knit('#f5c545', '#d8432f', n1=30, n2=9, stripe=0.36), n=30, s=2); ball((0, 0, 0.66), 0.14, felt('#fff3e0'), n=14, m=10)
        with at((0.70, 0, 1.40)): lathe([(0.17, 0), (0.19, 0.05), (0.13, 0.20), (0, 0.27)], knit('#f5c545', n1=16, n2=9), n=20, s=2)
    with at((px(51), y, z)):           # and a bottle
        lathe([(0, 0), (0.42, 0), (0.46, 0.06), (0.46, 1.10), (0.24, 1.45), (0.19, 1.55)], knit('#2f8f96', '#f5c545', n1=30, n2=8, stripe=0.42, duty=0.4), n=32); lathe([(0.17, 1.5), (0.17, 1.95), (0.21, 1.97), (0.21, 2.07), (0, 2.07)], gloss('#4a7a52', rough=0.1), n=20); lathe([(0.12, 2.05), (0.13, 2.2), (0, 2.22)], wood('#d8a870'), n=14)


def floor_lamp():
    m = wood('#8a4f3a'); p = on(149, 58); br = metal('#e6b650')
    with at(p):
        lathe([(0, 0), (0.95, 0), (1.0, 0.08), (0.7, 0.20), (0.22, 0.32), (0.13, 0.5), (0, 0.5)], m, n=36, s=2); lathe([(0.10, 0.4), (0.13, 1.6), (0.21, 1.8), (0.12, 2.0), (0.10, 4.2), (0.18, 4.4), (0.10, 4.6), (0.09, 7.6)], m, n=18, s=2)
        tube([(0.0, -0.1, 7.7), (0.5, -0.3, 7.5), (0.52, -0.32, 6.6)], 0.018, br, n=5); ball((0.52, -0.32, 6.55), 0.08, felt('#d8432f'), n=10, m=8)
        z0, z1 = 7.55, 9.55; o = lathe([(1.45, z0), (1.30, z0 + 0.45), (1.02, z1 - 0.4), (0.78, z1)], shadeglow('#ffd48a', 1.05, z0, z1), n=48, s=2); o.modifiers.new('t', 'SOLIDIFY').thickness = 0.05
        for i in range(44): a = i / 44 * TAU; tube([(cos(a) * 1.45, sin(a) * 1.45, z0 + 0.02), (cos(a) * 1.47, sin(a) * 1.47, z0 - 0.30)], 0.042, yarn('#e0523c'), n=5, s=1)
    with at(p + v3(0, 0, z0)): hoop(1.46, 0.055, felt('#e0523c'), m=48)
    with at(p + v3(0, 0, z1)): hoop(0.78, 0.045, felt('#e0523c'), m=40)
    bulb(p + v3(0, -0.2, 8.3), '#ffd9a0', 210, 0.35); bulb(p + v3(0, -0.6, 7.0), '#ffd9a0', 170, 0.4)


def ball_of_wool(c, r, hexs, seed=1, needles=False):
    rnd = random.Random(seed); m = yarn(hexs, twist=5); ball(c, r * 0.93, m, n=24, m=16)
    for i in range(15):
        with at(c, (rnd.uniform(0, PI), rnd.uniform(0, PI), rnd.uniform(0, PI))): hoop(r * rnd.uniform(0.90, 0.95), r * 0.11, m, m=22, n=6)
    if needles:
        for a, h in ((0.5, '#f5c545'), (-0.4, '#2f8f96')): tube([v3(*c), v3(*c) + v3(sin(a) * r * 2.3, -0.1, cos(a) * r * 2.3)], 0.05, wood('#e8c890'), n=8, s=1); ball(v3(*c) + v3(sin(a) * r * 2.35, -0.1, cos(a) * r * 2.35), 0.12, gloss(h), n=14, m=10)


def basket():
    p = on(23, 52); w = yarn('#c8934e', twist=3.0); n = 26
    with at(p):
        for k in range(9):
            z = 0.12 + k * 0.17; R = 1.10 + 0.045 * k; a = np.linspace(0, TAU, 2 * n, endpoint=False); s = 1 if k % 2 else -1
            ring(np.stack([np.cos(a) * (R + s * 0.05 * np.cos(n * a)), np.sin(a) * (R + s * 0.05 * np.cos(n * a)) * 0.85, np.full(2 * n, z)], 1), 0.095, w, n=6, s=1, side=(0, 0, 1))
        a = np.linspace(0, TAU, 30, endpoint=False); ring(np.stack([np.cos(a) * 1.55, np.sin(a) * 1.55 * 0.85, np.full(30, 1.68)], 1), 0.13, w, s=1, side=(0, 0, 1)); lathe([(0, 0.1), (1.05, 0.1), (1.35, 1.5)], clay('#6a4020', rough=0.9, sss=0), n=30)
        t = np.linspace(0, PI, 12); tube(np.stack([np.cos(t) * 1.5, 0 * t + 0.1, 1.65 + np.sin(t) * 1.75], 1), 0.11, w, n=8, s=2)
        for c, r, h, sd, nd in (((-0.72, -0.35, 1.72), 0.62, 0, 1, 0), ((0.55, -0.45, 1.75), 0.66, 1, 2, 1), ((0.0, 0.42, 2.0), 0.66, 6, 3, 0), ((-0.05, -0.62, 1.95), 0.50, 7, 4, 0)): ball_of_wool(c, r, SCARF[h], sd, nd)
    ball_of_wool(on(13.5, 38) + v3(0.5, 0, 0.48), 0.48, SCARF[2], 6)


def window_end():
    """The part that is on its way out of the window."""
    U = (0, 0, 1); a = HEAP
    ribbon([a + v3(0.3, -0.6, 0.35), a + v3(1.6, -1.35, 0.14), a + v3(3.2, -2.0, 0.10), a + v3(4.6, -3.0, 0.10), a + v3(4.9, -4.4, 0.08)], [U] * 5, 1.25, first=5)


# ---------- the heap ----------

HUMPS = [
    [(0.0, 0.1, 2.05, 1.75, 1.15), (-1.15, -0.1, 0.55, 0.9, 0.7), (1.25, 0.0, 0.75, 1.0, 0.8)],
    [(-0.85, 0.1, 2.35, 1.15, 1.0), (0.95, 0.0, 1.15, 1.15, 0.9)],
    [(0.80, 0.1, 2.50, 1.15, 1.0), (-0.95, 0.0, 1.05, 1.25, 0.9)],
    [(0.0, 0.35, 1.45, 1.75, 1.0), (-1.25, -0.2, 0.75, 0.9, 0.7), (1.30, -0.1, 0.90, 0.9, 0.8)],
]


def heap(k):
    """0 at rest, 1 and 2 something moves in there, 3 somebody has come out."""
    H = HUMPS[k]
    def z(x, y): return sum(h * math.exp(-((x - cx) / sx) ** 2 - ((y - cy) / sy) ** 2) for cx, cy, h, sx, sy in H)
    def nrm(x, y): e = 0.05; return unit(v3(-(z(x + e, y) - z(x - e, y)) / (2 * e), -(z(x, y + e) - z(x, y - e)) / (2 * e), 1))
    with at(HEAP):
        # what holds it up
        sheet(lambda u, v: v3(lerp(-2.7, 2.7, u), lerp(-1.7, 2.0, v), max(-0.3, z(lerp(-2.7, 2.7, u), lerp(-1.7, 2.0, v)) - 0.24)), 36, 26, knit(SCARF[4], n1=40, n2=5))
        for i, (p, q, b, w) in enumerate((((-2.9, 0.9), (2.8, 0.7), 0.2, 1.25), ((-2.7, 0.2), (2.6, -0.4), 0.25, 1.30), ((-1.9, 1.5), (0.9, -1.55), 0.1, 1.2), ((1.9, 1.4), (-0.6, -1.65), -0.1, 1.2), ((-2.9, -0.5), (1.2, -1.35), -0.25, 1.15), ((2.9, 0.3), (0.1, -1.0), 0.2, 1.2), ((-2.4, -1.0), (2.5, 0.4), 0.35, 1.15))):
            P, N = [], []
            for t in np.linspace(0, 1, 13):
                x, y = lerp(p[0], q[0], t), lerp(p[1], q[1], t) + b * sin(PI * t) * 1.4; lift = 0.05 + 0.035 * i + 0.13 * abs(sin(t * 9 + i)); P.append((x, y, z(x, y) + lift)); N.append(nrm(x, y))
            ribbon(P, N, w, first=i * 3 + 1, seg=0.95, frills=((i in (4,)) * 1, 0))


def kitten(k):
    """0 where am I, 1 there you are."""
    f, f2, cream, pink = felt('#f2a650', sheen=0.8), felt('#d97f30', sheen=0.8), felt('#fff6e6', sheen=0.6), clay('#f08a94')
    with at(HEAP + v3(-0.15, -0.72, 0.92), (0, 0, rad((8, 16)[k])), 1.12):
        # chest and paws over the edge
        ball((0, 0.25, 0.10), (0.74, 0.62, 0.85), f, n=28, m=18); ball((0, -0.16, 0.10), (0.46, 0.34, 0.62), cream, n=22, m=14)
        for s in (-1, 1):
            up = k == 1 and s > 0
            P = [(0.50 * s, -0.10, 0.45), (0.95, -0.42, 0.72), (1.12, -0.55, 1.48)] if up else [(0.48 * s, -0.10, 0.30), (0.58 * s, -0.55, 0.12), (0.50 * s, -0.88, -0.22)]
            tube(P, [0.24, 0.21, 0.20], f, n=16); e = v3(*P[-1]); ball(e + v3(0, -0.06, 0.04), (0.25, 0.24, 0.22), cream, n=18, m=12)
            if up:
                ball(e + v3(0, -0.27, 0.0), (0.09, 0.05, 0.08), pink, n=10, m=8)
                for t in (-1, 0, 1): ball(e + v3(0.12 * t, -0.24, 0.15 - 0.03 * abs(t)), (0.05, 0.04, 0.05), pink, n=8, m=6)
        # the scarf, round and round
        with at((0, 0.0, 0.92), (0.10, 0, 0)):
            lathe([(0.52, -0.24), (0.78, -0.22), (0.86, 0.0), (0.76, 0.24), (0.50, 0.26)], knit(SCARF[1], SCARF[0], n1=40, n2=6, stripe=0.62), n=44, s=3)
            ribbon([(0.42, -0.62, 0.05), (0.60, -0.92, -0.25), (0.66, -1.00, -0.85), (0.70, -1.02, -1.35)], [(0.2, -1, 0.2)] * 4, 0.62, first=0, seg=0.42, frills=(0, 1))
        with at((0, -0.10, 1.72), ((0.05, -0.12)[k], (0.12, -0.16)[k], (-0.10, 0.10)[k])):
            ball((0, 0, 0), (0.98, 0.84, 0.82), f, n=42, m=28); ball((0, -0.50, -0.28), (0.50, 0.40, 0.34), cream, n=26, m=18)
            for i in (-1, 0, 1): tube([(0.20 * i, -0.48, 0.70 - 0.05 * abs(i)), (0.17 * i, -0.72, 0.42)], [0.075, 0.03], f2, n=8, s=3)
            for s in (-1, 1):
                with at((0.58 * s, 0.04, 0.62), (0.05, 0.34 * s, 0.12 * s)): slab([(-0.36, -0.10), (0.36, -0.10), (0.30, 0.18), (0.06 * s, 0.72), (-0.30, 0.18)], 0.22, f, y=-0.11, bev=0.07); slab([(-0.20, 0.0), (0.20, 0.0), (0.04 * s, 0.46)], 0.06, pink, y=-0.15, bev=0.02)
                for i in range(2): tube([(0.93 * s, -0.12, 0.10 - 0.22 * i), (0.72 * s, -0.52, 0.02 - 0.17 * i)], [0.07, 0.025], f2, n=8, s=3)
                x = 0.40 * s
                if k == 0:
                    ball((x, -0.70, 0.12), (0.225, 0.13, 0.25), gloss('#9fd86a', rough=0.10, coat=0.9), n=24, m=16); ball((x - 0.02, -0.795, 0.12), (0.135, 0.06, 0.175), gloss('#140c12', rough=0.05), n=18, m=12); ball((x - 0.07, -0.86, 0.21), 0.05, lampglow('#ffffff', 2.4), n=10, m=8); ball((x + 0.05, -0.86, 0.04), 0.025, lampglow('#ffffff', 2.0), n=8, m=6)
                else:
                    t = np.linspace(0.25, PI - 0.25, 9); tube(np.stack([x + np.cos(t) * 0.22, np.full(9, -0.80) + 0.10 * np.abs(np.cos(t)), 0.04 + np.sin(t) * 0.17], 1), 0.042, gloss('#2a1418'), n=7, s=1)
                for i in range(3): tube([(0.30 * s, -0.84, -0.26), (1.02 * s, -0.80, -0.10 - 0.15 * i)], [0.014, 0.006], gloss('#fffaf0'), n=5, s=2)
            ball((0, -0.90, -0.12), (0.11, 0.07, 0.075), pink, n=14, m=10)
            if k == 0: tube([(-0.17, -0.85, -0.34), (-0.08, -0.89, -0.38), (0, -0.89, -0.28), (0.08, -0.89, -0.38), (0.17, -0.85, -0.34)], 0.024, gloss('#4a1a20'), n=6)
            else: ball((0, -0.80, -0.42), (0.19, 0.12, 0.16), clay('#8a2430', rough=0.4), n=18, m=12); ball((0, -0.88, -0.48), (0.12, 0.07, 0.08), clay('#f07a84'), n=12, m=8)


# ---------- Nonna Pia ----------

def rocker():
    m, mx, l = wood('#8a5533'), wood('#8a5533', axis=0), wood('#a0663e')
    y = np.linspace(-2.3, 2.5, 13); arc = lambda q: 0.10 + 0.075 * q * q
    for s in (-1, 1):
        x = 1.18 * s; tube([(x, q, arc(q)) for q in y], 0.13, m, n=10, s=2)
        # the feet of the chair wear socks, too
        for e, q0, c in ((-1, -2.25, SCARF[1]), (1, 2.45, SCARF[2])): tube([(x, q0 + e * 0.12, arc(q0) + 0.05 * abs(q0 * 0.3)), (x, q0 - e * 0.45, arc(q0 - e * 0.45))], [0.20, 0.19], knit(c, SCARF[0], n1=16, n2=8, stripe=0.26), n=16, s=4)
        for q in (-0.95, 0.95): tube([(x, q, arc(q)), (x * 0.96, q * 0.98, 2.15)], [0.12, 0.14], m, n=12)
        tube([(x * 0.98, 0.98, 2.1), (x * 0.98, 1.20, 4.2), (x * 0.96, 1.75, 7.0)], [0.14, 0.13, 0.12], m, n=12); ball((x * 0.96, 1.80, 7.18), 0.20, m, n=16, m=12)
        tube([(x * 1.06, 1.22, 3.90), (x * 1.12, 0.1, 3.95), (x * 1.12, -1.05, 3.90)], [0.12, 0.15, 0.17], m, n=12, flat=(1.2, 0.8), side=(1, 0, 0)); tube([(x * 1.08, -0.92, 2.2), (x * 1.10, -0.90, 3.85)], 0.095, m, n=10)
    box((0, 0, 2.18), (2.55, 2.3, 0.22), mx, bev=0.08); box((0, 1.62, 6.55), (2.2, 0.16, 0.85), mx, bev=0.10, rot=(rad(-11), 0, 0)); box((0, 1.27, 4.4), (2.2, 0.14, 0.32), mx, bev=0.05, rot=(rad(-11), 0, 0))
    for i in range(4): x = (i - 1.5) * 0.52; tube([(x, 1.10, 2.4), (x, 1.24, 4.4), (x, 1.58, 6.3)], 0.075, l, n=8)
    ball((0, 0.05, 2.38), (1.20, 1.10, 0.24), felt('#e8a13a'), n=30, m=12)


def pia(rock=0.0, stitch=0, mood=None):
    """rock -1 forward, 1 back. stitch: which needle is up."""
    cardi, cardi2 = knit('#7cc0b6', n1=40, n2=5.5), knit('#74b6ad', n1=40, n2=5.5); skirt = felt('#8a4778', sheen=0.7); shawl = knit('#ffffff', '#ffdf9a', n1=34, n2=6, stripe=0.62, duty=0.24); rib = knit('#5f9f97', n1=26, n2=8, rib=True)
    a = 0.175 * rock
    with at(AT + v3(0, 0, 0.06), (0, 0, YAW)), at((0, -1.0 * a, 0), (-a, 0, 0)):
        rocker()
        # lap and skirt
        tube([(0, 0.35, 3.0), (0, -0.55, 3.02), (0, -1.40, 2.92), (0, -1.92, 2.35), (0, -2.05, 1.35), (0, -2.10, 0.72)], [1.18, 1.20, 1.10, 1.00, 1.05, 1.16], skirt, n=36, flat=(1.0, 0.74), side=(1, 0, 0), caps=(1, 0.05))
        with at((0, -2.10, 0.74), (0, 0, 0)): ring([(cos(t) * 1.17, sin(t) * 0.87, 0.05 * sin(6 * t)) for t in np.linspace(0, TAU, 36, endpoint=False)], 0.09, yarn('#f5c545'), n=8, s=1, side=(0, 0, 1))
        for s in (-1, 1): shoe((0.46 * s, -2.10, 0.34), (0.16 * s, -1, -0.02), felt('#d8432f', sheen=0.8), paint('#8a3a2a'), 0.92, slipper=True); ball((0.50 * s, -2.86, 0.64), 0.17, felt('#fff3df'), n=14, m=10)
        P = [(0, 0.45, 2.75), (0, 0.38, 3.55), (0, 0.42, 4.5), (0, 0.36, 5.35), (0, 0.22, 5.80)]
        T = Trunk(P, [1.10, 1.20, 1.16, 1.06, 0.50], cardi, flat=(1.0, 0.84)); T.patch(-15, 15, 0.12, 0.96, cloth('#fff3df', '#f0a0a0', 'dots', (5, 9), duty=0.5), up=0.04)
        for i in range(3): T.button(20, 0.32 + 0.17 * i, 0.08, gloss('#f5c545'), up=0.06)
        # hands and needles
        lift = (0.34, -0.16) if stitch == 0 else (-0.16, 0.34); K = v3(0, -2.02, 4.42); gx = 0.0
        if mood: lift = (-0.10, -0.10); K = v3(0, -1.95, 4.05)
        hands = []
        for i, s in enumerate((-1, 1)):
            w = K + v3(0.72 * s, 0.32, -0.10 + lift[i]); hands.append(w)
            tip, knob = K + v3(-0.30 * s, -0.12, -0.10), K + v3(1.12 * s, 0.05, 0.78 + 1.6 * lift[i]); tube([tip, knob], [0.035, 0.055], wood('#f0dcb0'), n=8, s=1); ball(knob, 0.14, gloss(SCARF[0] if i else SCARF[1]), n=16, m=12)
        sh = [v3(*P[3]) + v3(1.00 * s, -0.04, -0.12) for s in (-1, 1)]; kw = dict(l=(1.55, 1.50), r=(0.50, 0.44, 0.35), s=0.52, cuff=rib)
        if mood == 'joy':
            for s in (-1, 1): arm(sh[(s + 1) // 2], (0.95 * s, -1.55, 5.55), (s, 0.1, -0.7), cardi2, SK, d=(0.10 * s, -0.10, 1), palm=(-0.5 * s, -0.8, 0), curl=0.10, side=-s, thumb=0.1, **kw)
        else:
            for i, s in enumerate((-1, 1)): arm(sh[i], hands[i], (s, 0.2, -0.8), cardi2, SK, d=(-0.72 * s, -0.70, 0.05), palm=(-0.45 * s, 0.35, -0.75), curl=0.62, side=-s, thumb=0.8, **kw)
        # shawl
        def cape(u, v):
            t = lerp(-2.75, 2.75, u); r = 1.0 - 0.0 * v; q = v3(*P[4]) + v3(sin(t) * (0.55 + 0.80 * v ** 0.75), -cos(t) * (0.50 + 0.72 * v ** 0.8), 0.06 - 1.30 * v ** 1.25 - 0.30 * v * abs(cos(t / 2)) * 0.4); return q + v3(0, 0, 0.05 * sin(t * 6) * v)
        sheet(cape, 50, 14, shawl, thick=0.10)
        for i in range(30): u = (i + 0.5) / 30; q = cape(u, 1.0); tube([q, q + v3(0.02 * sin(i), 0, -0.17), q + v3(0.03 * sin(i * 2), 0, -0.34)], [0.05, 0.055, 0.04], yarn('#f7d9a0'), n=6, s=2)
        n = v3(*P[4]); ball(n + v3(0, -0.62, 0.02), (0.20, 0.08, 0.24), metal('#f2cf5a', rough=0.2), n=20, m=12); ball(n + v3(0, -0.69, 0.02), (0.13, 0.05, 0.16), gloss('#f09aa8'), n=16, m=10)
        E = {None: dict(eyes='closed', brow=(-0.6, 0.10), mouth='smile', rot=(0.24 + 0.05 * rock, -0.05 * rock, 0.40)), 'what': dict(eyes='wide', look=(-0.85, -0.45), brow=(-0.6, 0.24), mouth='o', gape=0.6, rot=(0.12, -0.14, 0.40)), 'joy': dict(eyes='happy', brow=(-0.7, 0.20), mouth='laugh', gape=1.0, rot=(-0.02, 0.14, 0.42))}[mood]
        low = mood == 'what'
        head(n + v3(0, -0.24, 1.34), 1.24, SK, sk=Skull(jaw=0.12, cheek=0.12, long=0.98), browc='#e4ddd0', browr=0.055, mw=0.26, mz=-0.50, nose=(0.19, 0.24, 0.19), nz=-0.12, blush=0.8, neck=0.12, gap=0.32, ez=0.06,
             hair=lambda q: (comb(q, '#f7f3ec', hl=(44, 60, 92, 126), crown=(0, 0.62, 0.80), n=60, r=0.088, lift=0.07), bun(q, '#f7f3ec', c=(0, 0.62, 1.06), r=0.50)),
             extra=lambda q: (specs(q, '#b0573c', r=0.25, gap=0.32, z=(-0.18 if low else 0.03), wire=0.034, y=(0.26 if low else 0.17)), tube([(0.15, 0.55, 1.42), (-0.85, 0.75, 1.52)], 0.04, wood('#f0dcb0'), n=6, s=1), ball((-0.92, 0.76, 1.53), 0.11, gloss('#d8432f'), n=12, m=8), [ball(v3(s * 1.0, -0.05, -0.36), 0.07, gloss('#fff8ec', rough=0.1), n=10, m=8) for s in (-1, 1)]), **E)
        # the scarf comes off the needles
        top = here(K + v3(0, -0.06, -0.02)); d1 = here(K + v3(0, -0.60, -0.70)); d2 = here(K + v3(0, -1.10, -2.0)); side = unit(here((0, -1, 0)) - here((0, 0, 0)))
        for i in range(9): q = K + v3((i - 4) * 0.135, -0.07, 0.0); hoop_ = [q + v3(0, cos(t) * 0.10, sin(t) * 0.10) for t in np.linspace(0, TAU, 9, endpoint=False)]; ring(hoop_, 0.042, yarn(SCARF[0]), n=6, s=1)
        ends = here(K + v3(1.0, 0.0, 0.10))
    o = side * 1.0; ribbon([top, d1, d2, LAND + v3(0.40, 0.75, 1.15), LAND + v3(0.05, 0.25, 0.20), LAND + v3(-0.9, 0.05, 0.12), LAND + v3(-1.9, 0.30, 0.22)], [o + v3(0, 0, 0.05), o + v3(0, 0, 0.6), o + v3(0, 0, 0.25), o + v3(0, 0, 0.5), (-0.1, -0.2, 1), (0, 0, 1), (0, 0, 1)], 1.30, first=0)
    # wool comes from a ball the size of a pumpkin
    b = on(136, 21) + v3(0, 0, 0.95); tube([ends, ends + v3(0.55, -0.35, -0.9), lerp(ends, b, 0.62) + v3(0, -0.5, -1.0), b + v3(-0.35, -0.5, 0.72), b + v3(0.1, -0.35, 0.90)], 0.045, yarn(SCARF[0]), n=6, s=8)


def act(rock=0, stitch=0, mood=None, wig=0, kit=None):
    pia(rock, stitch, mood)
    heap(wig if kit is None else 3)
    if kit is not None: kitten(kit)
    ball_of_wool(on(136, 21) + v3(0, 0, 0.95), 0.95, SCARF[0], 11)


LAYERS = {
    'nonna': [dict(rock=0, stitch=1), dict(rock=-1, stitch=0), dict(rock=-1, stitch=1), dict(rock=1, stitch=0), dict(rock=1, stitch=1), dict(mood='what'), dict(mood='joy')],
    'pile': [dict(wig=1), dict(wig=2), dict(kit=0), dict(kit=1)],
}
CUT = {'nonna': (70, 0, 168, 122), 'pile': (0, 44, 70, 122)}
