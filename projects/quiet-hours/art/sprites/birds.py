"""Three birds in felt: a pigeon who thinks a lot of himself, an owl who can turn her head right over, a robin as round as an apple.
All are built looking along -Y and then turned to the right. The spot under their feet is the origin, in the air too."""
from _beasts import *


# ---------- feathers ----------

def plumage(c, r, rows, w, l, col, keep=None, seed=1, lift=0.16, spread=1.5, **k):
    """Flakes on an egg, in rows like slates. rows = degrees from the top, col(direction, random) = colour."""
    rnd = random.Random(seed); c, r = v3(*c), v3(*r); P, N, D, C = [], [], [], []
    for j, th in enumerate(rows):
        t = rad(th); n = max(4, int(TAU * sin(t) * (r[0] + r[1]) / 2 / (w * spread)))
        for i in range(n):
            a = (i + 0.5 * (j % 2)) / n * TAU; d = v3(sin(t) * sin(a), -sin(t) * cos(a), cos(t))
            if keep and not keep(d): continue
            P.append(c + d * r); N.append(unit(d / r)); D.append(v3(cos(t) * sin(a), -cos(t) * cos(a), -sin(t)) * r); C.append(col(d, rnd))
    return flakes(P, N, D, l, w, C, lift=lift, seed=seed, **k)


def wing(o, u, v, span, chord, cols, n=6, bar=None, seed=1, thick=1.0):
    """An open wing: o the shoulder, u along the arm, v towards the tail. cols = (small feathers, flight feathers, tips).
    The small feathers lie on whichever side we see."""
    o, u = v3(*o), unit(u); v = np.asarray(v, float); v = unit(v - u * np.dot(u, v)); nn = np.cross(u, v); nn = nn if (np.array(at.stack[-1])[:3, :3] @ nn) @ VIEW < 0 else -nn; rnd = random.Random(seed); hs = lambda h, q=0.06: tuple(clamp(x * (1 + rnd.uniform(-q, q))) for x in lin(h)[:3])
    tube([o - u * 0.05 * span, o + u * span * 0.30, o + u * span * 0.60], [chord * 0.26 * thick, chord * 0.22 * thick, chord * 0.11 * thick], felt(cols[0]), n=16, s=6, flat=(1, 0.55), side=v)
    P, D, L, W, C = [], [], [], [], []
    for i in range(n + 2):          # flight feathers, fanned out towards the tip
        t = i / (n + 1); a = rad(lerp(98, 6, t ** 1.25)); P.append(o + u * span * lerp(0.02, 0.58, t) - nn * 0.012 * i); D.append(u * cos(a) + v * sin(a)); L.append(lerp(chord * 0.92, span * 0.52, t)); W.append(chord * lerp(0.17, 0.125, t)); C.append(hs(cols[2] if t > 0.55 else cols[1]))
    flakes(P, [nn] * len(P), D, L, W, C, lift=0.02, cup=0.10, thick=0.024, jitter=0.03, seed=seed)
    for row, (k, w, ll) in enumerate(((0.36, 0.13, 0.42), (0.10, 0.12, 0.36), (-0.12, 0.10, 0.30))):
        m = n + 2 - row; P, D, C = [], [], []
        for i in range(m): t = i / (m - 1); P.append(o + u * span * lerp(-0.02, 0.60 - 0.05 * row, t) + v * chord * (k - 0.16) + nn * chord * (0.10 + 0.06 * row)); a = rad(lerp(96, 38, t ** 1.5)); D.append(u * cos(a) + v * sin(a)); C.append(hs(bar if bar and row == 0 else cols[0]))
        flakes(P, [nn] * m, D, chord * ll, chord * w, C, lift=0.06, cup=0.12, thick=0.022, jitter=0.05, seed=seed + row + 1)


def claw(p, hex, k=1.0, turn=0.0, back=True):
    """A foot with three toes, standing on p."""
    m = clay(hex, rough=0.5, sss=0.1)
    with at(p, (0, 0, turn), k):
        for q in (-0.6, 0.0, 0.6): tube([(0, 0, 0.055), (sin(q) * 0.11, -cos(q) * 0.11, 0.055), (sin(q) * 0.21, -cos(q) * 0.21, 0.030)], [0.042, 0.040, 0.026], m, n=9, s=4)
        if back: tube([(0, 0, 0.055), (0, 0.11, 0.035)], [0.040, 0.024], m, n=8, s=3)


def bill(p, d, l, r, hex, gape=0.0, hex2=None, up=(0, 0, 1), flat=(1, 0.75)):
    """A beak at p along d; gape 0..1 opens it."""
    p, d, up = v3(*p), unit(d), unit(up); m = gloss(hex, rough=0.35, coat=0.3); m2 = gloss(hex2 or hex, rough=0.35, coat=0.3); a, b = unit(d + up * 0.42 * gape), unit(d - up * 0.62 * gape); s = np.cross(d, up)
    tube([p + up * r * 0.22, p + up * r * 0.22 + a * l * 0.5, p + a * l], [r, r * 0.68, r * 0.10], m, n=14, s=5, flat=flat, side=s); tube([p - up * r * 0.34, p - up * r * 0.34 + b * l * 0.42, p - up * r * 0.20 + b * l * 0.80], [r * 0.80, r * 0.52, r * 0.10], m2, n=14, s=5, flat=(flat[0], flat[1] * 0.8), side=s)
    if gape > 0.25: ball(p + d * l * 0.16, (r * 0.62, r * 0.62, r * (0.35 + 0.35 * gape)), clay('#a3303f', rough=0.4, sss=0), n=14, m=10)


# ---------- the pigeon ----------

LIL, LIL2, LIL3, GRN, VIO = '#bdb4dc', '#ddd6f0', '#776c9e', '#3fc08c', '#a763d6'


def pigeonhead(rot, eyes='open', gape=0.0, k=1.0, neck=(0, 0.03, -0.34)):
    """neck: where the neck goes, seen from the middle of the head."""
    nk = v3(*neck); u = unit(nk)

    def coat(V, N): q = Coat(V, LIL); q.lay((V @ u - 0.17) / 0.10 + 0.5, GRN); return q
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.022, smooth=3, lint=(2600, 0.030), comb=(0, 0.4, -0.2)): ball((0, 0, 0), (0.285, 0.29, 0.275), None, n=30, m=20); tube([u * 0.08, nk], [0.24, 0.27], None, n=22, s=3)
        bill((0, -0.265, -0.035), (0, -1, -0.16), 0.20, 0.070, '#8d7a94', gape)
        for s in (-1, 1):
            ball((0.045 * s, -0.300, 0.012), (0.050, 0.050, 0.036), clay('#fff6f0', rough=0.7), n=12, m=8); c = v3(0.158 * s, -0.200, 0.075); o = (0.62 * s, -1, 0.10)
            if eyes == 'open': ball(c, 0.098, gloss('#ff9440', rough=0.15), n=22, m=16); ball(c + unit(o) * 0.034, 0.078, bead(), n=20, m=14); ball(c + unit(v3(*o) + v3(-0.35, 0, 0.55)) * 0.108, 0.021, glint(), n=8, m=6)
            else: lash(c + v3(0, -0.012, 0), 0.105, out=o, kind=eyes, thick=1.15)


def pigeonbody(tilt=0.0, puff=0.0, wings=True, legs=True, neck=((0, -0.24, 0.86), (0, -0.33, 1.10))):
    """Front along -Y. puff: how much he thinks of himself. neck: from the chest to the head, on his own bench."""
    def coat(V, N):
        q = Coat(V, LIL); f = -V[:, 1] * 0.75 + V[:, 2]; q.lay((V[:, 1] < 0.12) * ((f - 1.06) / 0.10 + 0.5), VIO, 0.95); q.lay((V[:, 1] < 0.12) * ((f - 1.27) / 0.08 + 0.5), GRN); q.lay((0.42 - V[:, 2]) / 0.2, LIL2, 0.7); return q
    with at((0, 0, 0.40), (tilt, 0, 0)), at((0, 0, -0.40)):
        p = puff
        with press(coat, voxel=0.030, smooth=4, lint=(5200 + int(2600 * p), 0.036 + 0.034 * p), comb=(0, 0.35, -0.3), wild=0.25 + 0.15 * p):
            ball((0, 0.08, 0.60), (0.44 + 0.07 * p, 0.60 + 0.02 * p, 0.42 + 0.04 * p), None, rot=(0.30, 0, 0), n=36, m=24); ball((0, -0.26 - 0.08 * p, 0.74 + 0.05 * p), (0.36 + 0.18 * p, 0.33 + 0.17 * p, 0.38 + 0.13 * p), None, n=30, m=20)
            tube(neck, [0.30 + 0.12 * p, 0.255 + 0.085 * p], None, n=24, s=5)
        for i in range(5): t = i / 2 - 1; flakes([(0.09 * t, 0.56, 0.50 - 0.012 * abs(i - 2))], [(0.1 * t, 0.25, 1)], [(0.26 * t, 1, -0.24)], 0.46, 0.105, LIL3 if i % 2 else '#9a8fc0', lift=0.0, cup=0.10, jitter=0.0, seed=i)
        if wings:
            for s in (-1, 1):
                P, N, D, L, W_, C = [], [], [], [], [], []
                for row, (y, z, m, l, w, c) in enumerate(((-0.02, 0.50, 4, 0.62, 0.105, LIL3), (-0.10, 0.58, 5, 0.44, 0.095, LIL2), (-0.16, 0.68, 5, 0.34, 0.085, LIL3), (-0.20, 0.76, 4, 0.30, 0.085, LIL2))):
                    for i in range(m): u = i / (m - 1); zz = z + 0.23 * u - 0.05; yy = y + 0.12 * u; x = (0.47 + 0.05 * p) * sqrt(max(0.06, 1 - ((zz - 0.64) / 0.50) ** 2 - ((yy - 0.02) / 0.95) ** 2)); P.append((s * (x + 0.012 * row + 0.01), yy, zz)); N.append((s, -0.05, 0.40 * u)); D.append((-s * 0.13, 1, -0.10 - 0.12 * (1 - u))); L.append(l); W_.append(w); C.append(c)
                flakes(P, N, D, L, W_, C, lift=0.05, cup=0.12, jitter=0.04, seed=3)
    if legs:
        for s in (-1, 1): tube([(0.15 * s, 0.02, 0.34), (0.15 * s, -0.02, 0.05)], [0.055, 0.036], clay('#ff8a4a', rough=0.5), n=10, s=3); claw((0.15 * s, -0.04, 0), '#ff8a4a', 1.0, 0.2 * s)


def pigeon(p):
    with at((0, 0, 0), (0, 0, rad(56))):
        if p == 'sit':
            pigeonbody()
            with at((0, -0.38, 1.24)): pigeonhead((0.0, 0.04, -0.12))
        elif p == 'peck':          # tail up, beak on the crumb
            pigeonbody(tilt=0.50, neck=((0, -0.26, 0.80), (0, -0.58, 0.98), (0, -0.86, 0.94)))
            with at((0, -1.06, 0.40)): pigeonhead((0.66, 0.0, -0.10), neck=(0, 0.26, 0.10))
        elif p == 'coo':
            pigeonbody(puff=1.0)
            with at((0, -0.39, 1.33)): pigeonhead((0.14, -0.05, -0.12), eyes='happy')
        else:
            up = p == 'fly0'
            with at((0, 0, 0.30 + (0.0 if up else 0.10)), (0.22, 0, 0)):
                pigeonbody(wings=False, legs=False)
                with at((0, -0.42, 1.20)): pigeonhead((-0.22, 0.0, -0.14))
                for s in (-1, 1): wing((0.30 * s, -0.10, 0.80), (0.62 * s, 0.10, 1.0) if up else (-0.95, 0.05, -0.62) if s < 0 else (0.95, -0.42, -0.12), (0.0, 1, 0.05), 1.30, 0.62, (LIL2, LIL, LIL3), n=7, bar=LIL3, seed=5)
                for s in (-1, 1): tube([(0.14 * s, 0.10, 0.30), (0.15 * s, 0.34, 0.16)], [0.05, 0.036], clay('#ff8a4a', rough=0.5), n=10, s=3); claw((0.15 * s, 0.36, 0.10), '#ff8a4a', 0.8, 0.2 * s + PI)


# ---------- the owl ----------

TAWNY = ('#dd9c5a', '#cc8644', '#eab377', '#bd7538'); OCREAM = '#ffeccb'
tawny = lambda d, r: r.choice(TAWNY)


def owlhead(rot=(0, 0, 0), eyes='open', gape=0.0, look=(0, -1, 0.10), pupil=0.56):
    r = v3(0.92, 0.78, 0.72)
    def coat(V, N): return Coat(V, TAWNY[1])
    front = lambda x, z: -r[1] * sqrt(max(0.03, 1 - (x / r[0]) ** 2 - (z / r[2]) ** 2))
    with at((0, 0, 0), rot):
        with press(coat, voxel=0.045, smooth=3, lint=(2600, 0.05)): ball((0, 0, 0), r, None, n=44, m=30)
        plumage((0, 0, 0), r, (14, 30, 46, 62, 78, 94, 110, 126, 142, 157, 170), 0.125, 0.33, tawny, keep=lambda d: d[1] > -0.70 + 0.35 * max(0, d[2] - 0.35), seed=3, lift=0.13)
        for s in (-1, 1):
            c = v3(0.375 * s, 0, 0.02); P, N, D, C = [], [], [], []          # the round face: a sunflower for each eye
            for row, (q, m) in enumerate(((0.40, 19), (0.30, 16))):
                for i in range(m):
                    a = i / m * TAU + 0.1 * row; x, z = c[0] + cos(a) * q, c[2] + sin(a) * q * 0.96; inner = cos(a) * s < -0.55
                    if inner and row == 0: continue
                    P.append((x, front(x, z) - 0.03 - 0.03 * row, z)); N.append(unit(v3(x / r[0] ** 2, -0.8 / r[1], z / r[2] ** 2))); D.append((cos(a), 0.30 if row == 0 else 0.15, sin(a))); C.append(OCREAM if row else ('#f3c78c', '#f9d8a6')[i % 2])
            flakes(P, N, D, 0.24, 0.085, C, lift=0.16, cup=0.12, seed=6)
            k = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]; e = v3(0.375 * s, front(0.375, 0.02) + 0.10, 0.02)
            eye(e, 0.325, out=(0.16 * s, -1, 0.0), look=look, kind=k, lid=0.0, lidc='#ffd9a6', iris=('#ffd84e', '#ff7f17'), pupil=pupil, rim='#7a4426', shine=1.1)
            # ear tufts, and eyebrows that are always a little surprised
            flakes([(0.50 * s, -0.36, 0.58), (0.60 * s, -0.28, 0.52), (0.56 * s, -0.20, 0.56)], [(0.2 * s, -1, 0.3)] * 3, [(0.42 * s, 0.05, 1), (0.66 * s, 0.08, 1), (0.50 * s, 0.22, 1)], [0.44, 0.38, 0.40], 0.115, [TAWNY[3], TAWNY[1], TAWNY[0]], lift=0.02, cup=0.2, pointy=0.7, jitter=0.0)
            flakes([(0.055 * s, -0.80, 0.20), (0.12 * s, -0.78, 0.30)], [(0.1 * s, -1, 0.5)] * 2, [(0.10 * s, 0.10, 1), (0.42 * s, 0.10, 1)], [0.36, 0.32], 0.075, [OCREAM, '#f3c78c'], lift=0.10, cup=0.12, jitter=0.0)
        if gape:          # an open beak from the front: the hook on top, a red O, a little cup below
            g = gloss('#ffc24a', rough=0.3, coat=0.4); tube([(0, -0.76, -0.06), (0, -0.96, -0.12), (0, -1.02, -0.22), (0, -0.99, -0.29)], [0.10, 0.135, 0.09, 0.015], g, n=18, s=6); ball((0, -0.82, -0.33), (0.125, 0.09, 0.05 + 0.10 * gape), clay('#a3303f', rough=0.4, sss=0), n=20, m=14)
            tube([(-0.115, -0.86, -0.30 - 0.05 * gape), (-0.07, -0.93, -0.33 - 0.13 * gape), (0.07, -0.93, -0.33 - 0.13 * gape), (0.115, -0.86, -0.30 - 0.05 * gape)], [0.035, 0.055, 0.055, 0.035], gloss('#f0a030', rough=0.3, coat=0.4), n=12, s=6)
        else: tube([(0, -0.76, -0.10), (0, -0.93, -0.19), (0, -0.95, -0.33), (0, -0.89, -0.42)], [0.09, 0.125, 0.085, 0.015], gloss('#ffc24a', rough=0.3, coat=0.4), n=18, s=6)


def owlbody(wings=True, puff=0.0, feet=True):
    c, r = v3(0, 0, 0.98), v3(0.76 + 0.05 * puff, 0.68 + 0.07 * puff, 0.93)
    with press(plain(TAWNY[1]), voxel=0.05, smooth=3, lint=None): ball(c, r, None, n=40, m=28)
    front = lambda d: d[1] < -0.35 and abs(d[0]) < 0.70
    plumage(c, r, (30, 44, 58, 72, 86, 100, 114, 128, 142, 156), 0.120, 0.31, lambda d, g: g.choice((OCREAM, '#ffe3b4', OCREAM)) if front(d) else tawny(d, g), seed=2, lift=0.17 + 0.10 * puff, tip=1.0)
    # little marks on her bib, in every other row
    P, N, D = [], [], []
    for th, off in ((60, 0.0), (76, 0.5), (92, 0.0), (108, 0.5), (124, 0.0)):
        for i in range(-2, 3):
            a = (i + off) * 0.30
            if abs(a) > 0.68: continue
            t = rad(th); d = v3(sin(t) * sin(a), -sin(t) * cos(a), cos(t)); P.append(c + d * (r + 0.085)); N.append(unit(d / r)); D.append(v3(cos(t) * sin(a), -cos(t) * cos(a), -sin(t)))
    flakes(P, N, D, 0.13, 0.050, TAWNY[3], lift=0.10, pointy=0.9, jitter=0.0)
    for i in range(5): t = i / 2 - 1; flakes([(0.16 * t, 0.42, 0.42)], [(0.1 * t, 1, 0.3)], [(0.22 * t, 0.45, -1)], 0.52, 0.12, TAWNY[1 + i % 2 * 2], lift=0.0, cup=0.1, jitter=0.0)
    if wings:
        for s in (-1, 1):
            P, N, D, L, C = [], [], [], [], []
            for row, (z, l) in enumerate(((0.92, 0.66), (1.10, 0.52), (1.28, 0.42), (1.44, 0.34))):
                for i in range(4): a = rad(66 + 20 * i + (10 if row % 2 else 0)); k = sqrt(max(0.1, 1 - ((z - 0.98) / 1.05) ** 2)); P.append((s * sin(a) * (r[0] + 0.06 + 0.015 * row) * k, -cos(a) * (r[1] + 0.06) * k, z)); N.append((s * sin(a), -cos(a), 0.15)); D.append((-0.10 * s, 0.10, -1)); L.append(l); C.append(TAWNY[(i + row * 2) % 4])
            flakes(P, N, D, L, 0.135, C, lift=0.05, cup=0.15, jitter=0.03, seed=8)
    if feet:
        for s in (-1, 1): ball((0.28 * s, -0.36, 0.14), (0.17, 0.17, 0.14), felt(OCREAM), n=18, m=12); claw((0.28 * s, -0.46, 0.0), '#ffb03a', 1.35, 0.15 * s, back=False)


OK = 0.92          # she came out a little too tall


def owl(rot=(0, 0, 0), up=0.0, eyes='open', gape=0.0, puff=0.0, **k):
    with at((0, 0, 0), (0, 0, 0.16), OK):
        owlbody(puff=puff)
        with at((0, -0.10, 1.92 + up)): owlhead(rot, eyes, gape, **k)


def owlfly(p):
    """Wings up, level, down. She leans the way she goes, to the right, her feet trail a little, and she looks at us all the time."""
    with at((0, 0, (0.30, 0.40, 0.55)[p]), (0, 0, 0.16), OK):
        with at((0, 0, 1.0), (-0.16, 0.34, 0)), at((0, 0, -1.0)):
            owlbody(wings=False, feet=False)
            for s in (-1, 1):
                u = [(1.0 * s, 0.10, 0.95 if s < 0 else 1.25), (1.0 * s, 0.0, 0.10 if s < 0 else 0.34), (0.95 * s, -0.15, -0.62 if s < 0 else -0.40)][p]; v = [(0.45 * s, 0.10, -1), (0.0, 0.1, -1), (-0.55 * s, 0.1, -1)][p]; wing((0.50 * s, 0.02, 1.38), u, v, 2.05, 1.12, (TAWNY[0], TAWNY[2], TAWNY[3]), n=8, bar=OCREAM, seed=7)
            for s in (-1, 1): ball((0.26 * s, -0.30, 0.12), (0.16, 0.16, 0.16), felt(OCREAM), n=18, m=12); claw((0.27 * s, -0.42, 0.0), '#ffb03a', 1.2, 0.15 * s, back=False)
            with at((0, -0.22, 1.90)): owlhead((0.06, -0.24, 0.0), look=(0.12, -1, 0.05))


# ---------- the robin ----------

BRN, BRN2, BREAST = '#b48b62', '#8f6844', '#ff7434'


def robin(p):
    fly = p.startswith('fly'); sing = p == 'sing'; up = p == 'fly0'

    def coat(V, N):
        q = Coat(V, BRN); q.egg((0, -0.32, 0.26), (0.40, 0.46, 0.25), '#fff8ee', 0.14); q.egg((0, -0.42, 0.80), (0.335, 0.36, 0.40), BREAST, 0.10)
        for s in (-1, 1): q.egg((0.235 * s, -0.33, 0.85), (0.075, 0.12, 0.055), '#ffb09a', 0.8, 0.6)
        return q
    with at((0, 0, (0.22 if up else 0.30) if fly else 0.0), (0, 0, rad(43 if sing else 50))), at((0, 0, 0), (0.20 if fly else (-0.10 if sing else 0.0), 0, 0)):
        with press(coat, voxel=0.022, smooth=4, lint=(5200, 0.034), comb=(0, 0.35, -0.35)):
            ball((0, 0.02, 0.56), (0.43, 0.46, 0.43), None, n=36, m=24); ball((0, -0.12, 0.87 + 0.02 * sing), (0.345, 0.335, 0.305), None, n=30, m=20)
            if sing: ball((0, -0.34, 0.72), (0.24, 0.20, 0.20), None, n=22, m=14)
        for s in (-1, 1):
            c = v3(0.170 * s, -0.375, 0.955 + 0.03 * sing)
            if sing: lash(c + v3(0, -0.010, 0), 0.082, out=(0.5 * s, -1, 0.15), kind='happy', thick=1.2)
            else: button(c, 0.070, look=(0.35 * s, -1, 0.10))
            if fly: wing((0.32 * s, 0.0, 0.72), (0.60 * s, 0.15, 1.0) if up else (-1.0, 0.15, -0.45) if s < 0 else (1.0, -0.42, -0.10), (0, 1, 0.0), 0.88, 0.44, (BRN, BRN2, BRN2), n=6, bar='#e6c79c', seed=4)
            else:
                P, N, D, L = [], [], [], []
                for z, l, y in ((0.50, 0.38, 0.02), (0.60, 0.30, -0.03), (0.70, 0.22, -0.05)):
                    for i in range(3): zz = z + 0.06 * i; yy = y + 0.05 * i; P.append((s * (0.45 * sqrt(max(0.05, 1 - ((zz - 0.56) / 0.50) ** 2 - ((yy - 0.02) / 0.8) ** 2)) + 0.012), yy, zz)); N.append((s, -0.05, 0.2 * i)); D.append((-0.34 * s, 1, -0.42)); L.append(l)
                flakes(P, N, D, L, 0.080, [BRN2, BRN2, BRN2, '#e6c79c', '#e6c79c', BRN, BRN2, BRN, BRN], lift=0.02, cup=0.12, jitter=0.04, seed=3)
                tube([(0.11 * s, -0.02, 0.24), (0.115 * s, -0.05, 0.03)], [0.030, 0.022], clay('#d98a4a', rough=0.5), n=8, s=3); claw((0.115 * s, -0.06, 0.0), '#d98a4a', 0.62, 0.2 * s)
        for i in range(3): t = i - 1; flakes([(0.05 * t, 0.42, 0.56)], [(0.1 * t, -0.3, 1)], [(0.16 * t, 1, 0.42 if not fly else 0.05)], 0.32, 0.070, BRN2 if i % 2 else BRN, lift=0.0, cup=0.1, jitter=0.0)
        bill((0, -0.435, 0.915 + 0.03 * sing), (0, -1, 0.35 if sing else -0.05), 0.20 if sing else 0.145, 0.066 if sing else 0.052, '#f0aa3e', 1.0 if sing else 0.0)


SITS = (-14, -30, 14, 4)
SPRITES = {
    'pigeon-sit': dict(box=(-12, -18, 15, 4), ppu=12, make=lambda: pigeon('sit')), 'pigeon-peck': dict(box=(-12, -18, 15, 4), ppu=12, make=lambda: pigeon('peck')), 'pigeon-coo': dict(box=(-12, -18, 15, 4), ppu=12, make=lambda: pigeon('coo')),
    'pigeon-fly-0': dict(box=(-19, -29, 17, 0), ppu=10, make=lambda: pigeon('fly0')), 'pigeon-fly-1': dict(box=(-19, -29, 17, 0), ppu=10, make=lambda: pigeon('fly1')),
    'owl-sit': dict(box=SITS, make=owl), 'owl-blink': dict(box=SITS, make=lambda: owl(eyes='shut')), 'owl-wink': dict(box=SITS, make=lambda: owl((0.0, 0.12, 0.0), eyes=('open', 'happy'))),
    'owl-tilt': dict(box=SITS, make=lambda: owl((0.0, 0.85, 0.0), pupil=0.66)), 'owl-round': dict(box=SITS, make=lambda: owl((0.0, PI, 0.0), up=0.04, pupil=0.66, look=(0, -1, -0.10))), 'owl-hoot': dict(box=SITS, make=lambda: owl((-0.16, 0.0, 0.0), eyes='happy', gape=0.8, puff=1.0, up=0.05)),
    **{f'owl-fly-{i}': dict(box=(-27, -46, 27, 2), make=(lambda i=i: owlfly(i))) for i in range(3)},
    'robin-sit': dict(box=(-8, -14, 9, 3), ppu=14, make=lambda: robin('sit')), 'robin-sing': dict(box=(-8, -14, 9, 3), ppu=14, make=lambda: robin('sing')),
    'robin-fly-0': dict(box=(-13, -22, 13, 0), ppu=14, make=lambda: robin('fly0')), 'robin-fly-1': dict(box=(-13, -22, 13, 0), ppu=14, make=lambda: robin('fly1')),
}
