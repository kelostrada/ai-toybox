"""The cat of the house. Ginger tabby, white bib, green eyes, a bell. Knows everybody."""
from _beasts import *

G, D, W, P = '#f6a455', '#cf6526', '#fff6ea', '#ffb0b8'      # ginger, stripes, white, pink
HK = 0.88                                                     # the head, a bit too big
TOE = '#d8c3b8'


# ---------- head ----------

EGGS = [((0.17 * s, -0.78, -0.31), (0.26, 0.25, 0.185)) for s in (-1, 1)]


def pad(x, z, up=0.0):
    """On the whisker pads."""
    best = -0.72
    for c, r in EGGS: k = 1 - ((x - c[0]) / r[0]) ** 2 - ((z - c[2]) / r[2]) ** 2; best = min(best, c[1] - r[1] * sqrt(k) if k > 0 else 0)
    return v3(x, best - up, z)


def facecoat(V, N):
    q = Coat(V, G); d = V / np.linalg.norm(V, axis=1)[:, None]; q.V = d; n = lambda P: [unit(p) for p in P]
    q.rope(n([(0, -0.80, 0.52), (0, -0.40, 0.86), (0, 0.10, 0.95), (0, 0.5, 0.8)]), [0.055, 0.085, 0.09, 0.03], D)
    for s in (-1, 1):
        q.rope(n([(0.20 * s, -0.84, 0.50), (0.25 * s, -0.42, 0.86), (0.30 * s, 0.10, 0.95), (0.3 * s, 0.5, 0.8)]), [0.03, 0.07, 0.085, 0.03], D)
        for z, a in ((0.02, 0.055), (-0.24, 0.06), (-0.50, 0.05)): q.rope(n([(0.66 * s, -0.62, z), (0.90 * s, -0.25, z + 0.04), (0.95 * s, 0.25, z + 0.02)]), [0.0, a, a * 1.1], D)
    q.V = V; q.egg((0, -0.86, -0.44), (0.47, 0.50, 0.33), W, 0.14); q.rope([(0, -1.0, -0.12), (0, -0.92, 0.16), (0, -0.80, 0.44)], [0.15, 0.09, 0.0], W, 0.05); q.egg((0, -0.45, -0.85), (0.62, 0.6, 0.34), W, 0.2)
    return q


def head(rot=(0, 0, 0), eyes='open', look=(0, -1, 0), mouth='shut', ears=0.0, lid=0.06, pupil=0.55, slit=1.28, tongue=0.0, puffed=False):
    """ears: 1 pricked, 0 easy, -1 flat back. puffed: every hair on end."""
    with at((0, 0, 0), rot, HK):
        jaw = {'shut': 0.0, 'meow': 0.27, 'mew': 0.13}[mouth]; kind = lambda s: eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]; E = lambda s: v3(0.425 * s, -0.665, 0.06)
        fl, pr = max(0, -ears), max(0, ears); e = [lerp(v3(*a), v3(*b), fl) for a, b in (((0.55, 0.06, 0.46), (0.56, 0.08, 0.40)), ((0.68, 0.02 - 0.06 * pr, 0.86), (0.90, 0.10, 0.72)), ((0.76 - 0.04 * pr, -0.10 * pr, 1.24 + 0.05 * pr), (1.30, 0.16, 0.74)))]; wide = lambda s: unit((lerp(1.0, -0.35 * s, fl), 0, fl))
        with press(facecoat, voxel=0.042, smooth=3, lint=(9000, 0.062) if not puffed else (9000, 0.13), comb=lambda P, Q: np.stack([0.25 * np.sign(P[:, 0]) * (np.abs(P[:, 0]) > 0.5), 0 * P[:, 0] + 0.35, 0 * P[:, 0] - 0.25], 1)):
            ball((0, 0, 0), (1.0, 0.90, 0.84), None, n=48, m=32)
            for s in (-1, 1):
                ball((0.47 * s, -0.30, -0.26), (0.52, 0.48, 0.44), None, n=30, m=20); ball(EGGS[0 if s < 0 else 1][0], EGGS[0][1], None, n=26, m=18)
                tube([(x * s, y, z) for x, y, z in e], [0.46, 0.29, 0.06], None, n=22, flat=(1, 0.46), side=wide(s))
                for a, z, l in ((0.98, -0.20, 0.24), (0.92, -0.42, 0.27)): tube([(0.70 * s, -0.12, z + 0.06), (a * s, -0.12, z - 0.02), ((a + l) * s, -0.06, z - 0.12)], [0.22, 0.13, 0.025], None, n=12, flat=(1, 0.8))
                if kind(s) != 'open': ball(E(s) + v3(0, 0.02, 0), 0.265, None, n=24, m=16)
            ball((0, -0.70 + jaw * 0.2, -0.48 - jaw * 0.9), (0.22, 0.22, 0.14), None, n=22, m=14)
        for s in (-1, 1):
            q = [e[0] + (e[1] - e[0]) * 0.42 + v3(0, -0.20, 0), e[1] + v3(0, -0.145, 0.02 - 0.02 * fl), e[2] - (e[2] - e[1]) * 0.36 + v3(0, -0.065, 0)]; tube([(x * s, y, z) for x, y, z in q], [0.24, 0.17, 0.025], felt(P, scale=0.8), n=16, flat=(1, 0.22), side=wide(s))
            eye(E(s), 0.285, out=(0.34 * s, -1, 0.10), look=look, kind=kind(s), lid=lid, lidc=G if kind(s) == 'open' else None, iris=('#c4f560', '#48a83e'), pupil=pupil, slit=slit, rim='#5a2a1c')
            for i in range(3): tube([pad(0.26 * s, -0.27 - 0.05 * i), v3(0.66 * s, -1.02, -0.20 - 0.11 * i), v3(1.18 * s, -0.86, -0.06 - 0.22 * i)], [0.013, 0.012, 0.006], gloss('#fffaf0', rough=0.4), n=5, s=4)
            for x, z in ((0.20, -0.25), (0.28, -0.32), (0.18, -0.36)): ball(pad(x * s, z, -0.004), 0.016, clay('#d9a48c'), n=6, m=5)
        # nose and mouth
        ball((0, -1.02, -0.155), (0.105, 0.075, 0.072), clay('#f07f8e', rough=0.35), n=20, m=14, warp=lambda V: np.c_[V[:, 0] * (1 + 0.35 * V[:, 2]), V[:, 1], V[:, 2]])
        m = ink(); tube([(0, -1.055, -0.205), (0, -1.03, -0.33)], 0.018, m, n=6, s=2)
        for s in (-1, 1): tube([pad(0.0, -0.33, 0.012) + v3(0, -0.02, 0), pad(0.11 * s, -0.425, 0.006), pad(0.25 * s, -0.425, 0.004), pad(0.335 * s, -0.355, 0.002)], [0.02, 0.026, 0.024, 0.010], m, n=7, s=5)
        if jaw:
            ball((0, -0.80, -0.44 - jaw * 0.45), (0.17 + jaw * 0.12, 0.17, 0.08 + jaw * 0.55), clay('#8a2436', rough=0.45, sss=0), n=24, m=16); ball((0, -0.90, -0.46 - jaw * 0.88), (0.13, 0.10, 0.05 + jaw * 0.16), clay('#f5808e', rough=0.4), n=18, m=12)
            for s in (-1, 1): tube([(0.12 * s, -0.955, -0.45), (0.115 * s, -0.965, -0.53)], [0.026, 0.004], gloss('#fffaf0'), n=8, s=2)
        if tongue: tube([(0, -0.86, -0.42), (0, -1.04, -0.47), (0, -1.12, -0.47 - 0.12 * tongue), (0, -1.12, -0.52 - 0.30 * tongue)], [0.09, 0.11, 0.115, 0.08], clay('#f5808e', rough=0.35), n=14, flat=(1, 0.36), side=(1, 0, 0))


def collar(c, r, axis, front):
    """Round the neck at c; axis runs up the neck, the bell hangs towards `front`."""
    B = basis(c, axis, -np.asarray(front, float))
    with at(m=B): lathe([(r * 0.86, -0.085), (r * 1.02, -0.08), (r * 1.06, 0.0), (r * 1.02, 0.08), (r * 0.86, 0.085)], felt('#2fb4c0', scale=0.8), n=40, s=2)
    bell(np.array(B @ Vector((0, -r * 1.08, -0.04))) + v3(0, -0.02, -0.11), 0.135)


def tail(P, r=(0.20, 0.20, 0.19, 0.175, 0.15), puff=1.0, lint=(5000, 0.062), rings=4.6, wild=0.25):
    C = spline(np.asarray(P, float), 14)

    def coat(V, N):
        i = np.argmin(((V[:, None, :] - C[None, ::2, :]) ** 2).sum(2), axis=1); t = i * 2 / (len(C) - 1); q = Coat(V, G); q.lay(bands(t + 0.012 * ripple(V, 4, 2), rings, 0.25), D); q.lay((t - 0.885) / 0.05 + 0.5, W); return q
    with press(coat, voxel=0.036, smooth=2, lint=lint, wild=wild): tube(P, [q * puff for q in r], None, n=20, s=8)


# ---------- the seat on the sill ----------

def seatcoat(V, N):
    q = Coat(V, G); a = np.degrees(np.arctan2(np.abs(V[:, 0]), -(V[:, 1] - 0.15))); k = np.clip((a - 62) / 55, 0, 1)
    q.lay(bands(V[:, 2] + 0.30 * V[:, 1] + 0.05 * ripple(V, 2.4, 4), 2.1, 1.05 - 1.05 * k) * (k > 0) * np.clip((V[:, 2] - 0.18) / 0.15, 0, 1), D)
    q.egg((0, -0.62, 1.42), (0.44, 0.52, 0.78), W, 0.16); q.egg((0, -0.72, 0.55), (0.28, 0.42, 0.75), W, 0.16)
    for s in (-1, 1): q.egg((0.26 * s, -0.70, 0.08), (0.30, 0.42, 0.42), W, 0.10); q.egg((0.68 * s, -0.78, 0.05), (0.32, 0.42, 0.30), W, 0.14)
    return q


TURN = rad(36)


def toes(c, y, z=0.0):
    """Three toes at the front of a paw whose tip is at y."""
    for x in (-0.062, 0.062): tube([(c + x, y + 0.045, z + 0.225), (c + x, y - 0.004, z + 0.15)], 0.013, clay(TOE), n=6, s=2)


def sitting(sway=0.0, lift=None):
    """Body and tail. lift = (elbow, paw) of the leg that is being washed."""
    def coat(V, N):
        q = seatcoat(V, N)
        if lift is not None: q.egg(lift[1], (0.34, 0.34, 0.36), W, 0.10)
        return q
    with at((0, 0, 0), (0, 0, TURN)):
        with press(coat, voxel=0.045, smooth=4, lint=(15000, 0.062), comb=(0, 0.15, -0.55)):
            ball((0, 0.45, 0.62), (0.84, 0.84, 0.68), None, n=36, m=24); tube([(0, 0.35, 0.72), (0, 0.06, 1.28), (0, -0.20, 1.86)], [0.78, 0.66, 0.47], None, n=32, s=6); ball((0, -0.30, 1.36), (0.52, 0.42, 0.52), None, n=28, m=18)
            for s in (-1, 1):
                ball((0.60 * s, 0.10, 0.50), (0.42, 0.68, 0.53), None, n=28, m=18); ball((0.66 * s, -0.62, 0.135), (0.20, 0.36, 0.145), None, n=22, m=14)
                if lift is not None and s < 0: tube([(-0.32, -0.34, 1.40), lift[0], lift[1]], [0.27, 0.21, 0.17], None, n=20, s=6); ball(lift[1], (0.18, 0.18, 0.22), None, n=20, m=14)
                else: tube([(0.31 * s, -0.28, 1.36), (0.27 * s, -0.52, 0.75), (0.25 * s, -0.56, 0.16)], [0.27, 0.205, 0.175], None, n=20, s=6); ball((0.25 * s, -0.68, 0.135), (0.195, 0.28, 0.14), None, n=22, m=14)
        for s in (-1, 1):
            if not (lift is not None and s < 0): toes(0.25 * s, -0.955)
            toes(0.66 * s, -0.975)
        collar((0, -0.27, 1.74), 0.555, (0, -0.33, 1), (0, -1, 0))
    k = sway; tail([(-0.62, 0.90, 0.24), (-1.22, 0.62, 0.20), (-1.46, -0.10, 0.20), (-1.40, -0.78, 0.19), (-1.33 + 0.02 * k, -1.12, -0.06), (-1.30 + 0.12 * k, -1.16, -0.40), (-1.22 + 0.38 * k, -1.16, -0.68), (-1.02 + 0.62 * k, -1.16, -0.78 + 0.10 * abs(k))])


def seat(sway=0.0, rot=(0.02, -0.05, 0.30), lift=None, h=(0.10, -0.34, 2.40), **k):
    sitting(sway, lift)
    with at(h): head(rot, **k)


# ---------- on four feet: +X is forward ----------

def creature(spine, rs, legs, tailp, headp, rot, neck, lint=(16000, 0.062), wild=0.25, tailk=None, extra=(), **k):
    """spine runs from the rump to the neck. legs = [(kind, top, toe, heel)], or ('free', bones, paw, pitch) for one that touches nothing.
    neck = (where the collar sits, radius, which way the neck goes)."""
    C = spline(np.asarray(spine, float), 10); limbs = [(C, rs)]; P = []
    for kind, a, f, p in legs:
        if kind == 'free': L, R, f = [v3(*q) for q in a], (0.36, 0.25, 0.18, 0.165), v3(*f); P.append((L, R, f, p)); limbs.append((spline(np.array(L), 6), R)); continue
        a, f = v3(*a), v3(*f); an = f + v3(-0.17 * cos(p), 0, 0.13 + 0.20 * sin(p))
        if kind == 'fore': wr = an + v3(-0.02 + 0.06 * sin(p), 0, 0.16); el, wr = bend(a, wr, 0.56, 0.50, (-1, 0, 0.0)); L, R = [a, el, wr, an], (0.32, 0.23, 0.175, 0.16)
        else: ho = an + v3(-0.10 + 0.10 * sin(p), 0, 0.27 + 0.02 * cos(p)); kn, ho = bend(a, ho, 0.56, 0.50, (1, 0, 0.1)); L, R = [a, kn, ho, an], (0.42, 0.31, 0.175, 0.16)
        P.append((L, R, f, p)); limbs.append((spline(np.array(L), 6), R))

    def coat(V, N):
        q = Coat(V, G); w, t, o = whose(V, limbs); R = np.interp(t, np.linspace(0, 1, len(rs)), rs); h = o[:, 2] / np.maximum(R, 0.1)        # h: 1 on the back, -1 on the belly
        q.lay((w == 0) * bands(t + 0.02 * ripple(V, 2.6, 4), 6.2, np.where(h > 0.0, 0.75 - 0.95 * h, 2.0)), D); q.lay((w > 0) * bands(t + 0.02 * ripple(V, 3, 2), 3.4, 0.35) * (t > 0.12) * (t < 0.86), D)
        q.lay((w == 0) * np.clip((-0.55 - h) / 0.2, 0, 1), W); q.lay((w == 0) * np.clip((t - 0.80) / 0.08, 0, 1) * np.clip((0.25 - h) / 0.3, 0, 1), W)
        for L, _, f, p in P: q.egg(f + v3(-0.08, 0, 0.10), (0.34, 0.30, 0.33), W, 0.10)
        return q
    with press(coat, voxel=0.045, smooth=4, lint=lint, wild=wild, comb=(-0.45, 0, -0.18)):
        tube(spine, rs, None, n=30, s=8)
        for c, r in extra: ball(c, r, None, n=28, m=18)
        for L, R, f, p in P: tube(L, R, None, n=18, s=6); ball(f + v3(-0.05 * cos(p), 0, 0.115 + 0.06 * sin(p)), (0.245, 0.185, 0.13), None, rot=(0, p, 0), n=22, m=14)
    tail(tailp, **(tailk or {}))
    collar(neck[0], neck[1], neck[2], neck[3] if len(neck) > 3 else (0.75, -1, 0))
    with at(headp): head(rot, **k)


REACH, DUTY = 0.54, 0.60


def walk(t):
    """t goes 0..1 through the four steps."""
    b = 0.075 * cos(2 * TAU * t + 0.5); r = 0.05 * sin(2 * TAU * t); legs = []
    for kind, y, ph in (('hind', -0.30, 0.0), ('fore', -0.27, 0.22), ('hind', 0.30, 0.5), ('fore', 0.27, 0.72)):
        x, z, h = gait(t - ph, REACH, 0.34, DUTY); top = (0.80, y, 1.20 + b - r * 0.6) if kind == 'fore' else (-0.92, y, 1.22 + b + r * 0.6)
        legs.append((kind, top, ((1.00 if kind == 'fore' else -0.78) + x, y * 1.05, z), h))
    w = sin(TAU * t); w2 = sin(TAU * t - 0.9)
    creature([(-1.02, 0, 1.38 + b + r), (-0.35, 0, 1.33 + b), (0.40, 0, 1.36 + b), (0.96, 0, 1.60 + b - r)], (0.54, 0.60, 0.58, 0.46), legs,
             [(-1.32, 0, 1.55 + b + r), (-1.62, 0.02, 1.78 + b), (-1.80 - 0.05 * w, 0, 2.22 + b), (-1.80 - 0.12 * w, 0, 2.70 + b), (-1.62 - 0.17 * w2, 0, 3.02 + b), (-1.36 - 0.16 * w2, 0, 2.98 + b)],
             (1.40, -0.16, 2.28 + b * 0.35 - r), (0.03 + 0.05 * cos(2 * TAU * t), 0.05 * w, rad(48)), ((1.10, -0.05, 1.60 + b - r), 0.485, (0.62, -0.10, 1), (0.8, -1, 0)), extra=[((-0.96, 0, 1.33 + b + r), (0.55, 0.55, 0.55)), ((0.82, 0, 1.36 + b - r), (0.48, 0.48, 0.54))], look=(0.10, -1, 0.0))


def asleep(b=0.0):
    """Curled up on the sill, nose on the tail. b: breathed in."""
    S = [(-0.62, -0.55, 0.52), (-1.02, -0.05, 0.62), (-0.70, 0.52, 0.72 + 0.05 * b), (0.20, 0.62, 0.78 + 0.08 * b), (0.92, 0.25, 0.70 + 0.05 * b), (0.98, -0.35, 0.58)]; rs = [0.50, 0.58 + 0.02 * b, 0.62 + 0.04 * b, 0.62 + 0.05 * b, 0.56 + 0.03 * b, 0.42]; C = spline(np.array(S), 10)

    def coat(V, N):
        q = Coat(V, G); w, t, o = whose(V, [(C, rs)]); q.lay(bands(t + 0.02 * ripple(V, 2.6, 4), 6.6, np.where(V[:, 2] > 0.55, 0.9 - 1.6 * (V[:, 2] - 0.55), 2.0)), D); q.egg((1.05, -0.95, 0.10), (0.45, 0.45, 0.22), W, 0.12); q.egg((0.35, -1.0, 0.10), (0.36, 0.36, 0.24), W, 0.12); return q
    with press(coat, voxel=0.045, smooth=5, lint=(14000, 0.062), comb=(-0.2, 0, -0.35)):
        tube(S, rs, None, n=30, s=8); ball((0, 0, 0.50), (1.15, 0.72, 0.50 + 0.03 * b), None, n=36, m=20); ball((-0.62, -0.42, 0.46), (0.56, 0.50, 0.46), None, n=28, m=18)
        ball((1.08, -0.92, 0.13), (0.30, 0.22, 0.14), None, n=22, m=14); ball((0.34, -0.98, 0.13), (0.30, 0.22, 0.14), None, n=22, m=14)
    tail([(-1.30, 0.10, 0.34), (-1.46, -0.45, 0.24), (-1.02, -1.02, 0.21), (-0.32, -1.24, 0.20), (0.22, -1.30, 0.21), (0.52, -1.32, 0.26)])
    with at((0.66, -0.80, 0.86 + 0.035 * b)): head((0.20, 0.26, 0.06), eyes='shut', ears=-0.15)


def arch():
    """Boo! Everything on end."""
    legs = [(k, (x0, y, z), (x1, y * 0.9, 0.0), 0.55) for k, x0, x1, z in (('hind', -0.66, -0.52, 1.20), ('fore', 0.70, 0.86, 1.32)) for y in (-0.24, 0.24)]
    creature([(-0.70, 0, 1.36), (-0.46, 0, 1.92), (0.02, 0, 2.22), (0.50, 0, 2.00), (0.84, 0, 1.62)], (0.46, 0.50, 0.50, 0.47, 0.42), legs,
             [(-0.92, 0, 1.50), (-1.32, 0, 1.82), (-1.52, 0, 2.36), (-1.50, 0, 2.95), (-1.38, 0, 3.42)], (1.26, -0.22, 1.92), (-0.02, -0.10, rad(38)), ((1.00, -0.06, 1.40), 0.46, (0.55, -0.1, 1), (0.6, -1, 0)),
             lint=(15000, 0.14), wild=0.45, tailk=dict(r=(0.20, 0.30, 0.36, 0.34, 0.20), lint=(12000, 0.21), wild=0.55), eyes='open', look=(0.05, -1, 0.0), lid=0.0, pupil=0.36, slit=1.15, ears=-0.75, mouth='mew', puffed=True)


def leap():
    """In the air, as long as she gets. Hung over the spot she would stand on."""
    legs = []
    for y in (-0.25, 0.25):
        k = 0.16 if y > 0 else 0.0
        legs += [('free', [(-1.20, y, 1.40), (-1.62, y, 1.16 + k), (-2.02, y, 1.10 + k), (-2.34, y, 0.90 + k)], (-2.50, y, 0.80 + k), 1.15), ('free', [(0.62, y, 1.46), (1.14, y, 1.14 + k), (1.72, y, 1.12 + k), (2.20, y, 1.30 + k)], (2.42, y, 1.40 + k), -0.45)]
    creature([(-1.26, 0, 1.50), (-0.55, 0, 1.66), (0.22, 0, 1.70), (0.80, 0, 1.80)], (0.48, 0.51, 0.53, 0.44), legs, [(-1.60, 0, 1.70), (-2.00, 0, 1.92), (-2.30, 0, 2.28), (-2.46, 0, 2.70), (-2.36, 0, 3.04)],
             (1.20, -0.18, 2.42), (-0.10, 0.08, rad(46)), ((0.90, -0.05, 1.76), 0.475, (0.62, -0.10, 1), (0.8, -1, 0)), extra=[((0.60, 0, 1.62), (0.48, 0.48, 0.50)), ((-1.10, 0, 1.48), (0.52, 0.52, 0.48))], look=(0.12, -1, -0.05), lid=0.0, pupil=0.56, slit=1.2, ears=-0.5, mouth='mew')


def pounce():
    """Front down, bottom up. In a moment."""
    legs = [('hind', (-0.84, y, 1.20), (-0.62, y * 1.1, 0.0), 0.30) for y in (-0.30, 0.30)] + [('free', [(0.60, y, 0.62), (0.78, y * 1.15, 0.26), (1.30, y * 1.2, 0.19), (1.72, y * 1.2, 0.16)], (1.92, y * 1.2, 0.115), 0.0) for y in (-0.34, 0.34)]
    creature([(-0.92, 0, 1.42), (-0.42, 0, 1.40), (0.22, 0, 1.00), (0.74, 0, 0.72)], (0.55, 0.58, 0.54, 0.42), legs, [(-1.20, 0, 1.66), (-1.50, 0, 1.96), (-1.62, 0, 2.42), (-1.50, 0, 2.86), (-1.18, 0, 3.02)],
             (1.06, -0.30, 1.16), (0.04, 0.12, rad(40)), ((0.86, -0.12, 0.70), 0.44, (0.7, -0.15, 0.9), (0.8, -1, -0.2)), extra=[((-0.86, 0, 1.36), (0.56, 0.56, 0.54))], look=(0.12, -1, 0.10), lid=0.0, pupil=0.66, slit=1.1, ears=0.5)


SEAT, WALK = (-21, -37, 19, 13), (-22, -36, 28, 4)
SPRITES = {
    **{f'cat-walk-{i}': dict(box=WALK, stride=round(20 * REACH / DUTY, 1), make=(lambda i=i: walk(i / 6))) for i in range(6)},
    **{f'cat-sit-{i}': dict(box=SEAT, make=(lambda q=q: seat(q))) for i, q in enumerate((-1.0, 0.0, 1.0))},
    'cat-blink': dict(box=SEAT, make=lambda: seat(eyes='shut')),
    'cat-meow': dict(box=SEAT, make=lambda: seat(rot=(-0.12, -0.05, 0.36), mouth='meow')),
    'cat-happy': dict(box=SEAT, make=lambda: seat(rot=(-0.10, -0.14, 0.24), eyes='happy')),
    'cat-up': dict(box=SEAT, make=lambda: seat(rot=(-0.50, 0.04, 0.46), look=(0.05, -1, 0.45), lid=0.0, ears=0.6)),
    'cat-lick-0': dict(box=SEAT, make=lambda: seat(rot=(0.30, -0.22, 0.02), h=(0.06, -0.44, 2.32), eyes='shut', lift=((-0.62, -0.86, 1.10), (-0.24, -1.20, 1.52)), tongue=0.7)),
    'cat-lick-1': dict(box=SEAT, make=lambda: seat(rot=(0.02, -0.16, 0.06), h=(0.06, -0.38, 2.40), eyes='shut', lift=((-0.62, -0.84, 1.16), (-0.26, -1.18, 1.68)), tongue=0.35)),
    'cat-sleep-0': dict(box=(-19, -22, 19, 6), make=asleep),
    'cat-sleep-1': dict(box=(-19, -22, 19, 6), make=lambda: asleep(1.0)),
    'cat-arch': dict(box=(-23, -38, 26, 4), make=arch),
    'cat-leap': dict(box=(-30, -36, 29, -2), make=leap),
    'cat-pounce': dict(box=(-21, -33, 25, 6), make=pounce),
}
