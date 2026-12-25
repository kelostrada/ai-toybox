"""Everybody who lives round the house and is smaller than a girl: the mouse, the hedgehog, a dachshund, a penguin, a squirrel, a rabbit."""
from _beasts import *

PINK, EAR = '#f9aeb5', '#ffc2c6'


def whisk(P, r=0.010, col='#fffaf0'): return tube(P, [r, r * 0.9, r * 0.5], gloss(col, rough=0.4), n=5, s=3)


# ---------- the mouse. There is one mouse, she gets everywhere ----------

FUR, PALE = '#c0b0a6', '#f4e9dc'


def mousehead(rot=(0, 0, 0), eyes='open', mouth='shut', k=0.36, blow=False):
    """Units of her own head, nose along -Y."""
    def coat(V, N): q = Coat(V, FUR); q.egg((0, -0.95, -0.42), (0.55, 0.75, 0.28), PALE, 0.2); return q
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.05, smooth=3, lint=(4200, 0.075), comb=(0, 0.4, 0), r=0.012):
            ball((0, 0, 0), (0.95, 0.92, 0.86), None, n=36, m=24); tube([(0, -0.35, -0.10), (0, -0.90, -0.20), (0, -1.22, -0.22)], [0.68, 0.38, 0.17], None, n=22, s=5)
            for s in (-1, 1): ball((0.42 * s, -0.40, -0.28), (0.44, 0.44, 0.38), None, n=20, m=14); ball((0.88 * s, 0.10, 0.92), (0.74, 0.20, 0.74), None, rot=(0, 0, 0.28 * s), n=30, m=16)
        for s in (-1, 1):
            ball((0.90 * s - 0.04 * s, -0.075, 0.92), (0.56, 0.12, 0.56), felt(EAR, scale=0.8), rot=(0, 0, 0.28 * s), n=28, m=12); c = v3(0.40 * s, -0.78, 0.18)
            if eyes == 'open': button(c, 0.20, look=(0.25 * s, -1, 0.1))
            else: lash(c + v3(0, -0.10, 0), 0.22, out=(0.4 * s, -1, 0.1), kind=eyes, thick=1.1)
            for q in (-1, 0, 1): whisk([(0.13 * s, -1.18, -0.24), (0.62 * s, -1.16, -0.22 + 0.10 * q), (1.10 * s, -0.95, -0.18 + 0.26 * q)], 0.020)
        ball((0, -1.40, -0.17), (0.155, 0.13, 0.13), clay('#f0808e', rough=0.35), n=18, m=12)
        if mouth == 'open': ball((0, -1.00, -0.50), (0.19, 0.20, 0.19), clay('#8a2436', rough=0.45, sss=0), n=18, m=12); ball((0, -1.09, -0.58), (0.12, 0.13, 0.08), clay('#f5808e', rough=0.4), n=14, m=10); box((0, -1.16, -0.375), (0.15, 0.04, 0.12), gloss('#fffaf0'), bev=0.02)
        elif blow: ball((0, -1.18, -0.40), (0.075, 0.07, 0.075), clay('#8a2436', rough=0.45, sss=0), n=12, m=8)
        else: tube([(-0.20, -1.03, -0.42), (0, -1.12, -0.485), (0.20, -1.03, -0.42)], [0.012, 0.028, 0.012], ink(), n=6, s=4)


def fist(c, r=0.075, fingers=(0, -1, -0.3), mat=None):
    """A little pink hand hooked over an edge."""
    c, d = v3(*c), unit(fingers); s = unit(np.cross(d, (0, 0, 1))); m = mat or clay(PINK, rough=0.6); ball(c, (r * 1.15, r, r * 0.8), m, n=14, m=10)
    for i in (-1, 0, 1): tube([c + s * i * r * 0.62 + d * r * 0.3, c + s * i * r * 0.72 + d * r * 1.0 + v3(0, 0, -0.1 * r), c + s * i * r * 0.72 + d * r * 1.15 + v3(0, 0, -0.75 * r)], [r * 0.36, r * 0.34, r * 0.26], m, n=8, s=3)


def peek(p):
    """Behind a sill at y = 0. The sill itself is a sheet of nothing, a little nearer than her nose; her hands are nearer still."""
    hide_below(y=-0.66); up, rot, eyes, mouth = {0: (0.20, (0.10, 0.10, 0.10), 'open', 'shut'), 1: (0.36, (0.02, -0.08, 0.26), 'open', 'shut'), 2: (0.44, (-0.20, 0.12, 0.08), 'happy', 'open')}[p]
    with at((0, 0, up)): mousehead(rot, eyes, mouth, k=0.38)
    if p: tube([(0, 0.10, up - 0.15), (0, 0.10, -0.6)], [0.27, 0.36], felt(FUR), n=20, s=4)
    if p == 2: tube([(0.24, -0.10, 0.02), (0.44, -0.30, 0.10), (0.56, -0.44, 0.36)], [0.10, 0.075, 0.055], felt(FUR), n=10); fist((0.58, -0.46, 0.42), 0.075, (0.35, -0.3, 1.0)); fist((-0.42, -0.74, 0.175), 0.078)
    else:
        for s in (-1, 1): fist(((0.50 if p == 0 else 0.42) * s, -0.74, 0.175), 0.078)


def mouserun(t):
    """Flat out: gathered, off, stretched, landing."""
    st = sin(TAU * t); hop = 0.10 * max(0, sin(TAU * t + 0.4)); L = 0.10 * st; b = 0.46 + hop; body = felt(FUR)

    def coat(V, N): q = Coat(V, FUR); q.lay(np.clip((b - 0.13 - V[:, 2]) / 0.08, 0, 1), PALE); return q
    with press(coat, voxel=0.028, smooth=3, lint=(4200, 0.042), comb=(-0.6, 0, -0.1)): ball((-0.28 - L * 0.4, 0, b), (0.44 + L * 0.6, 0.33, 0.36 - L * 0.4), None, rot=(0, 0.10 * st, 0), n=32, m=20); ball((0.06 + L * 0.3, 0, b + 0.05), (0.34, 0.27, 0.28), None, n=26, m=16)
    for y in (-0.20, 0.20):
        d = 0.05 if y > 0 else 0.0
        for x, a in ((-0.46, -0.40 * st - 0.05), (0.20, 0.36 * st + 0.10)):
            f = v3(x + a - d, y, 0.05 + hop * 0.8 + 0.06 * abs(st)); tube([(x, y * 0.9, b - 0.12), lerp(v3(x, y, b - 0.12), f, 0.6) + v3(-0.05, 0, 0.0), f + v3(-0.03, 0, 0.03)], [0.13, 0.085, 0.055], body, n=12, s=4); ball(f + v3(0.04, 0, 0), (0.105, 0.06, 0.05), clay(PINK, rough=0.6), rot=(0, 0.5 * st if x < 0 else -0.3 * st, 0), n=14, m=8)
    tube([(-0.66 - L, 0.0, b + 0.02), (-0.92 - L, 0, b + 0.10 + 0.05 * st), (-1.12 - L, 0, b + 0.28 - 0.08 * st), (-1.06 - L, 0, b + 0.50 - 0.05 * st)], [0.055, 0.05, 0.04, 0.02], clay(PINK, rough=0.6), n=10, s=6)
    with at((0.42 + L * 0.5, -0.05, b + 0.24)): mousehead((0.04 - 0.10 * st, 0, rad(58)), k=0.335)


def flute():
    """Standing on her hind feet, eyes shut, one toe tapping."""
    pk = clay(PINK, rough=0.6); arm_ = felt(FUR)

    def coat(V, N): q = Coat(V, FUR); q.egg((0, -0.30, 0.40), (0.24, 0.30, 0.36), PALE, 0.2); return q
    with at((0, 0, 0), (0, 0.05, 0.22)):
        with press(coat, voxel=0.028, smooth=3, lint=(4000, 0.042), comb=(0, 0.1, -0.5)): ball((0, 0, 0.38), (0.36, 0.33, 0.37), None, n=30, m=20); ball((0, -0.02, 0.66), (0.24, 0.22, 0.26), None, n=24, m=16)
        for s in (-1, 1): ball((0.20 * s, -0.24, 0.055 + (0.05 if s > 0 else 0)), (0.10, 0.20, 0.055), pk, rot=(-0.45 if s > 0 else 0, 0, 0.18 * s), n=16, m=10)
        tube([(-0.16, 0.26, 0.12), (-0.48, 0.34, 0.07), (-0.74, 0.14, 0.09), (-0.78, 0.0, 0.26), (-0.66, 0.0, 0.40)], [0.055, 0.05, 0.045, 0.035, 0.018], pk, n=10, s=6)
        a, u = v3(-0.02, -0.52, 0.79), unit((1, -0.12, -0.13)); tube([a - u * 0.14, a + u * 1.02], 0.044, gloss('#f2c14a', rough=0.2), n=14); tube([a - u * 0.17, a - u * 0.10], 0.055, gloss('#d8503c', rough=0.3), n=14); tube([a + u * 0.98, a + u * 1.05], 0.055, gloss('#d8503c', rough=0.3), n=14)
        for i in range(4): ball(a + u * (0.42 + 0.13 * i) + v3(0, -0.040, 0.012), 0.017, bead('#5a2a1c'), n=8, m=6)
        for s, k in ((-1, 0.26), (1, 0.70)): h = a + u * k + v3(0, -0.02, -0.03); tube([(0.22 * s, -0.08, 0.70), (0.32 * s + 0.06, -0.30, 0.55), h], [0.10, 0.075, 0.055], arm_, n=10, s=5); fist(h, 0.062, (0, -0.4, 1))
        with at((0, -0.05, 1.00)): mousehead((0.02, 0.10, 0.10), eyes='happy', k=0.345, blow=True)


# ---------- the hedgehog ----------

SPINE, TIP, FACE = '#96603f', '#fae3b8', '#ffe0b8'
RED, RED2 = '#ff5b4c', '#fff0dc'


def hogface(rot=(0, 0, 0), eyes='open', mouth='smile', k=1.0, hood=True):
    """The face, a cone with a nose along -Y, about 0.6 across, in a hood of spines."""
    def coat(V, N):
        q = Coat(V, FACE)
        for s in (-1, 1): q.egg((0.36 * s, -0.34, -0.14), (0.17, 0.3, 0.13), '#ff9d92', 0.6, 0.75)
        return q
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.035, smooth=3, lint=(3600, 0.045), comb=(0, 0.4, 0)):
            ball((0, 0, 0), (0.60, 0.52, 0.54), None, n=34, m=22); tube([(0, -0.20, -0.06), (0, -0.62, -0.06), (0, -0.93, 0.05)], [0.42, 0.235, 0.115], None, n=22, s=6)
            for s in (-1, 1): ball((0.28 * s, -0.24, -0.16), (0.28, 0.28, 0.24), None, n=20, m=14)
        if hood: hogspines(lambda d: d[1] > 0.10 - 0.55 * max(0, d[2]) and d[2] > -0.45, (0, 0.04, 0.02), (0.60, 0.52, 0.56), 190, 0.30, 0.066, comb=lambda d: (0.25 * d[0], 0.75, 0.30), seed=5)
        ball((0, -1.02, 0.09), (0.145, 0.13, 0.13), bead('#2a1620'), n=22, m=14); ball((-0.045, -1.125, 0.14), 0.026, glint(), n=8, m=6)
        for s in (-1, 1):
            c = v3(0.235 * s, -0.47, 0.13)
            if eyes == 'open': button(c, 0.12, look=(0.25 * s, -1, 0.15))
            else: lash(c + v3(0.0, -0.06, 0.0), 0.155, out=(0.4 * s, -1, 0.1), kind=eyes, thick=1.1)
            ball((0.46 * s, -0.16, 0.40), (0.17, 0.09, 0.17), felt('#dda274', scale=0.8), rot=(0, 0, 0.3 * s), n=18, m=12); ball((0.455 * s, -0.235, 0.40), (0.11, 0.05, 0.11), felt(EAR), rot=(0, 0, 0.3 * s), n=14, m=8)
        if mouth == 'smile': tube([(-0.335, -0.47, -0.115), (-0.235, -0.60, -0.20), (-0.08, -0.70, -0.245), (0.08, -0.70, -0.245), (0.235, -0.60, -0.20), (0.335, -0.47, -0.115)], [0.010, 0.022, 0.022, 0.022, 0.022, 0.010], ink(), n=7, s=4)
        else: ball((0, -0.60, -0.22), (0.19, 0.16, 0.14), clay('#8a2436', rough=0.45, sss=0), n=18, m=12); ball((0, -0.70, -0.285), (0.12, 0.085, 0.055), clay('#f5808e', rough=0.4), n=14, m=8)


def hogspines(keep, c=(0, 0, 0), r=(1, 1, 1), n=420, l=0.34, w=0.075, comb=(-0.7, 0, 0.0), seed=2):
    """Spines on an egg, wherever keep(direction) is true."""
    d = dots(n); d = d[np.array([bool(keep(q)) for q in d])]; r = np.array(r, float); P = np.asarray(c, float) + d * r * 0.93; N = d / r; N /= np.linalg.norm(N, axis=1)[:, None]; spikes(P, N + (np.array([comb(q) for q in d]) if callable(comb) else np.array(comb)), l, w, SPINE, TIP, seed=seed)


hogfoot = lambda: clay('#eeb083', rough=0.6)
wrap = lambda: stitch(RED, n1=8, n2=7.5, gap=(0.62, 0.40, 0.42))


def hogwalk(t):
    b = 0.05 * cos(2 * TAU * t); ro = 0.05 * sin(TAU * t); reach, duty = 0.24, 0.6
    for x, y, ph in ((-0.72, -0.44, 0.0), (0.46, -0.44, 0.5), (-0.72, 0.44, 0.5), (0.46, 0.44, 0.0)):
        fx, fz, h = gait(t - ph, reach, 0.16, duty); f = v3(x + fx, y, fz); tube([(x, y, 0.50), f + v3(-0.04, 0, 0.13)], [0.20, 0.13], felt('#dda274', scale=0.8), n=14, s=3); ball(f + v3(0.03, 0, 0.08), (0.18, 0.13, 0.085), hogfoot(), rot=(0, h, 0), n=18, m=10)
    with at((0, 0, b - 0.10)), at((0, 0, 0), (ro, 0.03 * sin(2 * TAU * t), 0)):
        r = (1.34, 0.98, 1.00); c = (-0.28, 0, 1.08); ball(c, (1.28, 0.93, 0.93), wool(), n=48, m=40, paint=lambda V: Coat(V, FACE).lay((V[:, 2] + 0.40) / 0.08, SPINE).rgba)
        hogspines(lambda d: d[2] > -0.42 and d[0] < 0.86 - 0.25 * max(0, -d[2]), c, r, 520, comb=lambda d: (-0.75, 0, 0.10))
        with at((1.00, -0.16, 1.02)): hogface((-0.03 + 0.05 * sin(2 * TAU * t + 0.8), 0.04 * sin(TAU * t), rad(56)), k=0.94)
        scarf(t)


def scarf(t):
    k = wrap(); a = np.linspace(0, TAU, 18, endpoint=False); B = basis((0.80, -0.08, 0.76), (0.75, -0.18, 0.55), (0, -1, 0))
    with at(m=B): ring(np.stack([np.cos(a) * 0.54, np.sin(a) * 0.60, 0.03 * np.sin(2 * a)], 1), 0.155, k, n=16, side=(0, 0, 1), flat=(1.1, 0.8))
    w = 0.12 * sin(2 * TAU * t + 1.0); P = [(0.62, -0.68, 0.66), (0.42, -0.98, 0.56), (0.10 - 0.3 * w, -1.12, 0.40 + w * 0.5)]; tube(P, [0.12, 0.16, 0.175], k, n=14, flat=(1, 0.42), side=(0.3, 0, 1), s=6); d = unit(v3(*P[2]) - v3(*P[1])); fringe(v3(*P[2]) + d * 0.05, 0.27, d + v3(0, 0, -0.5), (RED2, RED2), n=5, l=0.15, r=0.032, side=(0.3, 0, 1))


def curl():
    """Rolled up. Everything is arranged round the line of sight, so that it can be spun."""
    bounce(((0, -1.0, -2.0), (0, 0.3, 1), 4.0), ((2.2, -1.0, -0.3), (-1, 0.3, 0.2), 3.0))
    with at((0, 0, 0), (-TILT, 0, 0)):
        ball((0, 0, 0), 0.90, felt(SPINE), n=40, m=26); hogspines(lambda d: d[1] > -0.80, r=(0.95, 0.95, 0.95), n=460, l=0.36, w=0.078, comb=lambda d: (0.55 * d[0], 0.25, 0.55 * d[2]))
        def coat(V, N):
            q = Coat(V, FACE)
            for s in (-1, 1): q.egg((0.37 * s, -0.95, -0.06), (0.17, 0.4, 0.13), '#ff9d92', 0.6, 0.75)
            return q
        with press(coat, voxel=0.035, smooth=4, lint=(3000, 0.045)): ball((0, -0.52, 0.0), (0.66, 0.44, 0.64), None, n=36, m=24); ball((0, -0.86, -0.02), (0.26, 0.24, 0.22), None, n=24, m=16)
        ball((0, -1.11, 0.0), (0.145, 0.12, 0.125), bead('#2a1620'), n=22, m=14); ball((-0.045, -1.21, 0.05), 0.026, glint(), n=8, m=6)
        for s in (-1, 1): lash((0.26 * s, -0.90, 0.17), 0.16, out=(0.3 * s, -1, 0.15), kind='happy', thick=1.1); ball((0.17 * s, -0.95, -0.36), (0.12, 0.12, 0.10), hogfoot(), n=16, m=10); ball((0.44 * s, -0.86, -0.34), (0.13, 0.15, 0.12), hogfoot(), n=16, m=10)
        tube([(-0.12, -0.99, -0.22), (0, -1.02, -0.255), (0.12, -0.99, -0.22)], [0.010, 0.022, 0.010], ink(), n=7, s=4)


def bounce(*places):
    """Sheets of white paper just out of the picture, so that a thing the game spins has no dark side to carry round."""
    for c, n, w in places:
        with at(m=basis(c, n)): o = mk([(-w, -w, 0), (w, -w, 0), (w, w, 0), (-w, w, 0)], [(0, 1, 2, 3)], paint('#ffffff', rough=1.0), smooth=False); o.visible_camera = False; o.visible_shadow = False


def giggle():
    """On his back like a boat, one hand on his tummy and one on his mouth."""
    o = v3(0, 0, 1.12); up = unit((0.05, -0.50, 0.86)); r = (1.10, 0.92, 0.92)
    with at(o): ball((0, 0, 0), (1.04, 0.86, 0.86), felt(SPINE), n=40, m=26); hogspines(lambda d: float(d @ up) < 0.22, r=r, n=420, comb=lambda d: 0.5 * d - 0.55 * up)
    with press(plain(FACE), voxel=0.04, smooth=4, lint=(4200, 0.05)): ball((-0.02, -0.30, 1.34), (0.86, 0.66, 0.62), None, n=36, m=24)
    for (a, m_, f), z in ((((-0.66, -0.40, 1.52), (-0.92, -0.62, 1.86), (-0.98, -0.78, 2.12)), 0.2), (((-0.30, -0.55, 1.66), (-0.46, -0.86, 1.98), (-0.46, -1.02, 2.20)), -0.1)):
        tube([a, m_, f], [0.24, 0.17, 0.14], felt('#dda274', scale=0.8), n=14, s=5); ball(v3(*f) + v3(0, -0.05, 0.05), (0.15, 0.12, 0.20), hogfoot(), rot=(0.25, z, 0), n=18, m=12)
        for x in (-0.07, 0.0, 0.07): ball(v3(*f) + v3(x, -0.16, 0.14 - abs(x) * 0.4), 0.030, clay('#f58a8e'), n=8, m=6)
        ball(v3(*f) + v3(0, -0.165, 0.01), (0.062, 0.03, 0.055), clay('#f58a8e'), n=10, m=6)
    with at((0.80, -0.50, 1.72)): hogface((-0.16, 0.60, -0.12), eyes='happy', mouth='open', k=0.94)
    k = wrap(); a = np.linspace(0, TAU, 18, endpoint=False)
    with at(m=basis((0.42, -0.42, 1.56), (0.80, -0.10, 0.42), (0, -1, 0))): ring(np.stack([np.cos(a) * 0.46, np.sin(a) * 0.50, 0 * a], 1), 0.15, k, n=16, side=(0, 0, 1), flat=(1.1, 0.8))
    for P, f in (([(0.10, -0.70, 1.62), (0.10, -1.05, 1.52), (-0.18, -1.02, 1.36)], 0), ([(0.50, -0.82, 1.50), (0.78, -1.28, 1.38), (0.88, -1.36, 1.60)], 1)): tube(P, [0.15, 0.125, 0.10], felt('#dda274', scale=0.8), n=14, s=5); ball(P[-1], (0.13, 0.11, 0.11), hogfoot(), n=16, m=10)


# ---------- the dachshund. As long as you like ----------
# The jumper repeats every 8 units and the wool every 40, both counted from the cut, so that any number of middles fit between the ends.

DOG, DARK, PALE2 = '#dc8a46', '#9f5531', '#ffdcaa'
JA, JB, JC = '#38bdb6', '#fff3da', '#ff8a7a'
ZC, RB, CUT = 1.27, 0.57, 1.40

jumper = lambda: knit(JA, JB, n1=26, n2=7.5, stripe=0.8, duty=0.5)
ribbed = lambda n1=26: knit(JC, n1=n1, n2=8, rib=True)


def knitted(C, R, cut):
    """A tube of jumper along the points C. The first point is a whole number of stripes from the cut."""
    n = 44; C = np.asarray(C, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; T, A, B = frames(C, (0, 1, 0)); a = np.arange(n) / n * TAU
    rings = np.array([C[i] + R[i] * (np.cos(a)[:, None] * A[i] + np.sin(a)[:, None] * B[i] * 1.0) for i in range(len(C))]); o = loft(rings, jumper(), vs=L)
    loc = rings.reshape(-1, 3).copy(); u = np.repeat(L + C[0][0] - cut, n); loc[:, 0] = np.abs((u + 2) % 4 - 2); o.data.attributes['loc'].data.foreach_set('vector', loc.astype(np.float32).ravel()); return o


def dachhead(rot=(0, 0, 0), k=0.60, mouth='shut', eyes='open', flap=0.0, look=(-0.05, -1, 0.05)):
    """Units of the skull, nose along -Y. flap swings the ears: 1 is straight out."""
    jaw = {'shut': 0.0, 'pant': 0.22, 'bark': 0.52}[mouth]

    def coat(V, N):
        q = Coat(V, DOG); q.egg((0, -1.65, -0.56), (0.52, 1.05, 0.34), PALE2, 0.3)
        for s in (-1, 1): q.egg((0.36 * s, -0.72, 0.68), (0.17, 0.3, 0.13), PALE2, 0.4)
        return q
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.06, smooth=4, lint=(6500, 0.075), comb=(0, 0.5, -0.1), r=0.009):
            ball((0, 0, 0), (0.94, 0.95, 0.90), None, n=40, m=28); tube([(0, -0.40, -0.12), (0, -1.05, -0.22), (0, -1.62, -0.26), (0, -2.02, -0.27)], [0.70, 0.49, 0.38, 0.27], None, n=26, s=6)
            for s in (-1, 1): ball((0.42 * s, -0.38, -0.30), (0.44, 0.50, 0.42), None, n=24, m=16)
            with at((0, -0.55, -0.42), (jaw, 0, 0)): tube([(0, 0.05, -0.02), (0, -0.60, -0.06), (0, -1.18, -0.02)], [0.36, 0.26, 0.17], None, n=20, s=5, flat=(1, 0.6), side=(1, 0, 0))
        ball((0, -2.20, -0.10), (0.245, 0.20, 0.20), bead('#2a1620'), n=26, m=18); ball((-0.07, -2.36, 0.0), 0.045, glint(), n=8, m=6)
        if jaw:
            with at((0, -0.55, -0.42), (jaw * 0.55, 0, 0)): ball((0, -0.52, 0.02), (0.27, 0.62, 0.10 + 0.12 * jaw), clay('#8a2436', rough=0.45, sss=0), n=22, m=14)
            with at((0, -0.55, -0.42), (jaw, 0, 0)): tube([(0, -0.20, 0.10), (0, -0.80, 0.16), (0.02, -1.22, 0.12)] + ([(0.03, -1.42, -0.06), (0.03, -1.46, -0.30)] if mouth == 'pant' else []), [0.17, 0.20, 0.16] + ([0.17, 0.13] if mouth == 'pant' else []), clay('#f5808e', rough=0.35), n=16, s=5, flat=(1, 0.35), side=(1, 0, 0))
        else:
            for s in (-1, 1): tube([(0.02 * s, -2.10, -0.46), (0.19 * s, -1.90, -0.50), (0.34 * s, -1.38, -0.47), (0.52 * s, -0.95, -0.32), (0.655 * s, -0.74, -0.10)], [0.028, 0.036, 0.036, 0.036, 0.014], ink(), n=7, s=5)
        for s in (-1, 1):
            eye((0.40 * s, -0.70, 0.30), 0.275, out=(0.34 * s, -1, 0.18), look=look, kind=eyes, lid=0.10, lidc=DOG, pupil=0.70, shine=1.15)
            f = flap; tube([(0.62 * s, 0.08, 0.62), (1.02 * s + 0.12 * f * s, 0.02, 0.42 + 0.32 * f), (1.16 * s + 0.62 * f * s, -0.06, -0.24 + 0.86 * f), (1.02 * s + 1.10 * f * s, -0.12, -0.98 + 1.40 * f)], [0.26, 0.40, 0.50, 0.34], felt(DARK, scale=0.8, fuzz=1.3), n=20, s=6, flat=(1, 0.24), side=(0.75 * s, -0.65, 0) if f < 0.6 else (0.1 * s, -0.9, 0.5))


def dachleg(top, foot, heel, hint, thigh=0.0):
    """Bones and paw of one short leg, for use inside a press. Returns the paw."""
    f = v3(*foot); an = f + v3(-0.10 * cos(heel), 0, 0.10 + 0.12 * sin(heel)); kn, an = bend(top, an, 0.36, 0.36, hint)
    tube([top, kn, an], [0.24 + thigh, 0.19 + thigh * 0.4, 0.145], None, n=18, s=6); ball(f + v3(0, 0, 0.09 + 0.04 * sin(heel)), (0.22, 0.16, 0.10), None, rot=(0, heel, 0), n=20, m=12); return f


def dachcoat(feet):
    def f(V, N):
        q = Coat(V, DOG)
        for p in feet: q.egg(v3(*p) + v3(0.02, 0, 0.06), (0.30, 0.24, 0.17), PALE2, 0.14)
        return q
    return f


DR, DD = 0.22, 0.6


def dachfront(t, mouth='shut', eyes='open', still=False):
    for y, ph in ((-0.30, 0.0), (0.30, 0.5)):
        x, z, h = (0.04 * (1 if y < 0 else -1), 0.0, 0.0) if still else gait(t - ph, DR, 0.15, DD); f = (0.10 + x, y * 1.08, z)
        with press(dachcoat([f]), voxel=0.032, smooth=3, lint=(1500, 0.045), comb=(0, 0, -0.4)): dachleg((0.10, y, 0.92), f, h, (-1, 0, 0))
        tube([(0.08, y * 0.9, 1.08), (0.10 + x * 0.30, y, 0.79)], [0.31, 0.262], knit(JA, n1=13, n2=7.5), n=26, s=3, caps=(1, 0.1))
        with at(m=basis((0.10 + x * 0.36, y, 0.755), (-x * 0.5, 0, 1))): lathe([(0.20, -0.075), (0.268, -0.065), (0.28, 0.0), (0.268, 0.065), (0.20, 0.10)], ribbed(12), n=28, s=2)
    b = 0.0 if still else 0.05 * cos(2 * TAU * t); C = [(x, 0, ZC) for x in np.arange(-CUT - 1.6, -0.55, 0.1)]; Q = spline([(-0.60, 0, ZC), (-0.22, 0, ZC + 0.005), (0.14, 0, ZC + 0.075), (0.44, 0, ZC + 0.28), (0.64, 0, ZC + 0.60)], 8); C = np.r_[np.array(C), Q[1:]]
    x = C[:, 0]; R = RB + 0.030 * np.exp(-((x - 0.12) / 0.26) ** 2) - 0.21 * np.clip((x + 0.10) / 0.74, 0, 1) ** 1.35; knitted(C, R, -CUT)
    with at(m=basis((0.67, 0, ZC + 0.64), (0.62, 0, 1))): lathe([(0.34, -0.14), (0.43, -0.13), (0.46, 0.0), (0.43, 0.13), (0.34, 0.14)], ribbed(), n=40, s=2)
    tube([(0.60, 0, ZC + 0.55), (0.86, -0.06, ZC + 1.0 + b)], [0.33, 0.36], felt(DOG, scale=0.8), n=22, s=3)
    # somebody has mended it
    a = np.linspace(0, TAU, 26, endpoint=False); h = np.stack([0.16 * np.sin(a) ** 3, (0.13 * np.cos(a) - 0.05 * np.cos(2 * a) - 0.02 * np.cos(3 * a))], 1) * 1.15
    with at((-0.42, 0, ZC + 0.02)):
        f = lambda u, v: (lambda p: v3(p[0], -sqrt(max(0.01, (RB + 0.025) ** 2 - p[1] ** 2)), p[1]))(h[int(round(u * 26)) % 26] * v); sheet(f, 26, 5, felt('#ff6f6a', scale=0.8), closed=True, thick=0.03)
        for i in range(0, 26, 2): p, q = h[i] * 0.90, h[i] * 1.18; tube([f(i / 26, 0.86) + v3(0, -0.02, 0), f(i / 26, 1.16) + v3(0, -0.005, 0)], 0.013, yarn('#fff3da'), n=5, s=1)
    if mouth == 'bark': hd, rot, fl = (1.02, -0.18, 2.36), (-0.34, -0.06, rad(54)), 0.85
    else: hd, rot, fl = (0.98, -0.18, 2.24 + b), (0.02 + 0.05 * sin(2 * TAU * t), 0.03 * sin(TAU * t), rad(54)), 0.16 + 0.16 * sin(2 * TAU * t + 0.6)
    with at(hd): dachhead(rot, mouth=mouth, eyes=eyes, flap=fl)


def dachmid(): knitted([(x, 0, ZC) for x in np.arange(-1.6, 5.61, 0.1)], [RB] * 73, 0.0)


def dachback(t):
    G_ = [gait(t - ph, DR, 0.15, DD) for ph in (0.25, 0.75)]; feet = [(-0.06 + g[0], y * 1.05, g[1]) for g, y in zip(G_, (-0.30, 0.30))]
    with press(dachcoat(feet), voxel=0.042, smooth=5, lint=(8000, 0.045), comb=(-0.5, 0, -0.2)):
        tube([(-0.36, 0, ZC + 0.02), (0.20, 0, ZC), (0.80, 0, ZC)], [0.50, 0.545, 0.545], None, n=32, s=5); ball((-0.42, 0, ZC + 0.02), (0.46, 0.50, 0.52), None, n=28, m=18)
        for f, g, y in zip(feet, G_, (-0.30, 0.30)): dachleg((-0.10, y, 0.98), f, g[2], (1, 0, 0.1), thigh=0.10)
    knitted([(x, 0, ZC) for x in np.arange(CUT - 0.8, CUT + 1.7, 0.1)], [RB] * 25, CUT)
    with at(m=basis((0.56, 0, ZC), (1, 0, 0))): lathe([(0.50, -0.09), (0.60, -0.08), (0.62, 0.0), (0.60, 0.08), (0.50, 0.09)], ribbed(), n=44, s=2)
    w = sin(TAU * t); P = [(-0.78, 0, ZC + 0.20), (-1.06, 0, ZC + 0.42), (-1.24 + 0.14 * w, -0.05 * w, ZC + 0.80), (-1.26 + 0.50 * w, -0.1 * w, ZC + 1.22 - 0.06 * abs(w))]
    with press(plain(DOG), voxel=0.03, smooth=2, lint=(1800, 0.045)): tube(P, [0.17, 0.145, 0.11, 0.045], None, n=16, s=7)


# ---------- the penguin. Changing trains ----------

SUIT, SHIRT, BEAK = '#6b82ca', '#fffaf0', '#ff9a34'


def bowler(k=1.0):
    f = felt('#8d3f52', scale=0.8)
    with at(k=k): lathe([(0, 0.0), (0.46, 0.0), (0.60, 0.035), (0.635, 0.085), (0.60, 0.075), (0.42, 0.06), (0.405, 0.12), (0.40, 0.26), (0.32, 0.42), (0.16, 0.50), (0, 0.515)], f, n=40, s=3); lathe([(0.412, 0.075), (0.425, 0.09), (0.420, 0.175), (0.405, 0.19)], felt('#ffd98a'), n=40, s=2)


def suitcase(k=1.0):
    """Origin at the handle."""
    lt = clay('#eda552', rough=0.55, sss=0, lumps=1.2); dk = clay('#a3582f', rough=0.5, sss=0)
    with at(k=k):
        box((0, 0, -0.36), (0.80, 0.30, 0.54), lt, bev=0.07); tube([(-0.14, 0, -0.08), (-0.12, 0, 0.0), (0.12, 0, 0.0), (0.14, 0, -0.08)], 0.034, dk, n=10, s=4)
        for x in (-0.22, 0.22): box((x, 0, -0.36), (0.085, 0.325, 0.565), dk, bev=0.02); box((x, -0.17, -0.22), (0.12, 0.03, 0.085), gloss('#ffd35a', rough=0.2), bev=0.012)
        with at((0.02, -0.158, -0.37), (0, 0.2, 0)): box((0, 0, 0), (0.17, 0.02, 0.13), felt('#ff7d78'), bev=0.01)
        with at((-0.31, -0.158, -0.50), (0, -0.3, 0)): lathe([(0, 0), (0.07, 0), (0.07, 0.02), (0, 0.02)], felt('#59c7c0'), n=14, s=0).rotation_euler = (0, 0, 0)


def penhead(rot=(0, 0, 0), eyes='open', beak=0.0, look=(0.05, -1, 0.0), hat=(0.0, -0.10), hatup=0.0):
    """Units of the game: about 0.8 in radius, beak along -Y."""
    def coat(V, N):
        q = Coat(V, SUIT)
        for s in (-1, 1): q.egg((0.29 * s, -0.66, 0.05), (0.335, 0.42, 0.40), SHIRT, 0.10)
        q.egg((0, -0.72, -0.40), (0.46, 0.50, 0.34), SHIRT, 0.12)
        for s in (-1, 1): q.egg((0.41 * s, -0.66, -0.20), (0.145, 0.30, 0.12), '#ff9a98', 0.7, 0.85)
        return q
    with at((0, 0, 0), rot):
        with press(coat, voxel=0.045, smooth=4, lint=(6000, 0.045), comb=(0, 0.1, -0.5)): ball((0, 0, 0), (0.80, 0.77, 0.74), None, n=40, m=28); ball((0, 0, -0.34), (0.74, 0.70, 0.50), None, n=34, m=22)
        for s in (-1, 1):
            c = v3(0.275 * s, -0.70, 0.12)
            if eyes == 'open': button(c, 0.128, look=v3(0.20 * s, 0, 0) + v3(*look))
            else: lash(c + v3(0, -0.02, 0), 0.165, out=(0.35 * s, -1, 0.1), kind=eyes, thick=1.1)
        og = gloss(BEAK, rough=0.35, coat=0.3)
        with at((0, -0.66, -0.09), (-0.10 - 0.30 * beak, 0, 0)): tube([(0, 0, 0), (0, -0.24, 0.0), (0, -0.47, -0.05)], [0.215, 0.15, 0.03], og, n=20, s=5, flat=(1, 0.62), side=(1, 0, 0))
        with at((0, -0.66, -0.15), (0.16 + 0.62 * beak, 0, 0)): tube([(0, 0, 0), (0, -0.20, 0.0), (0, -0.36, 0.01)], [0.18, 0.12, 0.03], gloss('#f07f22', rough=0.35, coat=0.3), n=20, s=5, flat=(1, 0.5), side=(1, 0, 0))
        if beak > 0.3: ball((0, -0.76, -0.14), (0.13, 0.16, 0.05 + 0.07 * beak), clay('#a3303f', rough=0.4, sss=0), n=18, m=12)
        if hat is not None:
            with at((hat[0], 0.02, 0.62 + hatup), (-0.12, hat[1], 0)): bowler(0.98)


def flipper(a, m, b, w=0.30, side=(0, 1, 0)):
    with press(plain(SUIT), voxel=0.035, smooth=3, lint=(1800, 0.045)): tube([a, m, b], [w * 0.80, w, w * 0.42], None, n=20, s=7, flat=(1, 0.42), side=side)


def penbody(feet=((-0.36, -0.42, 0.0, 0.0), (0.36, -0.42, 0.0, 0.0)), squash=0.0):
    """The egg, the bow tie and the feet: (x, y, up, toes up)."""
    def coat(V, N): q = Coat(V, SUIT); q.egg((0, -0.86, 1.18), (0.78, 0.74, 1.12), SHIRT, 0.10); return q
    with at(k=(1 + squash * 0.5, 1 + squash * 0.5, 1 - squash)):
        with press(coat, voxel=0.05, smooth=4, lint=(8000, 0.045), comb=(0, 0, -0.6)): tube([(0, 0.05, 0.62), (0, 0.02, 1.15), (0, 0.0, 1.75), (0, 0.0, 2.25)], [0.82, 0.98, 0.84, 0.62], None, n=36, s=7, flat=(1, 0.90), side=(1, 0, 0), caps=(0.7, 1)); tube([(0, 0.70, 0.62), (0, 1.02, 0.34), (0, 1.20, 0.22)], [0.32, 0.22, 0.05], None, n=16, flat=(1, 0.5), side=(1, 0, 0))
    penfeet(feet)


def bowtie(c, rot=(0, 0, 0), k=1.0):
    m = cloth('#ff5348', '#fff6e4', 'dots', (5, 5), duty=0.55, uv=True, wrinkle=0.5)
    with at(c, rot, k):
        for s in (-1, 1): tube([(0.03 * s, 0, 0), (0.20 * s, -0.02, 0.0), (0.37 * s, 0.03, 0.0)], [0.07, 0.15, 0.19], m, n=20, s=6, flat=(1, 0.42), side=(0, 0, 1), caps=(1, 0.35))
        ball((0, -0.05, 0), (0.085, 0.08, 0.095), felt('#e23a34'), n=16, m=10)


PR, PD, PT = 0.40, 0.60, rad(42)          # how far a foot reaches, how long it stands, which way he walks


def waddle(t):
    """0: weight on the near foot, 1: up and passing, 2: weight on the far foot, 3: passing."""
    ro = 0.18 * cos(TAU * t); up = 0.07 * abs(sin(TAU * t)); feet = []
    for x, ph in ((-0.36, 0.0), (0.36, 0.5)):
        g, z, h = gait(t - ph + 0.30, PR, 0.22, PD); feet.append((x, -0.22 - g, z, 0.45 * z / 0.22))
    with at((0, 0, 0), (0, 0, PT)):
        with at((0, 0, 0.10 + up), (0, -ro, 0)):
            penbody(feet=())
            bowtie((0, -0.78, 2.10), (0.18, 0, 0))
            w = 0.10 * sin(TAU * t); flipper((0.66, 0.02, 2.02), (1.12, -0.02, 1.62 + 0.10 * cos(TAU * t)), (1.36, -0.10, 1.12 + 0.22 * cos(TAU * t)), side=(0, 1, 0))
            h = v3(-1.02, -0.36 - 0.12 * sin(TAU * t), 1.02); flipper((-0.66, 0.0, 2.02), (-1.04, -0.18, 1.62), h + v3(0, 0, 0.06), side=(0, 1, 0))
            with at(h + v3(0, -0.02, 0.0), (0.25 * sin(TAU * t), ro, -rad(24))): suitcase(0.92)
            with at((0, -0.06, 2.72)): penhead((0.02, ro * 0.7, 0.05 + 0.05 * sin(TAU * t)), hat=(0.0, -0.10 + ro * 0.25))
        penfeet(feet)


def penfeet(feet):
    for x, y, z, p in feet:
        with at((x, y, z), (-p, 0, 0.35 * (1 if x > 0 else -1))):
            with press(plain(BEAK), voxel=0.03, smooth=3, lint=(700, 0.03)):
                ball((0, 0.12, 0.10), (0.20, 0.24, 0.10), None, n=18, m=12)
                for q in (-0.55, 0.0, 0.55): tube([(0, 0.10, 0.09), (sin(q) * 0.24, 0.08 - cos(q) * 0.24, 0.085), (sin(q) * 0.40, 0.08 - cos(q) * 0.40, 0.075)], [0.11, 0.10, 0.075], None, n=12, s=3)
            tube([(0, 0.16, 0.10), (0, 0.24 , 0.50 - z * 0.6)], 0.13, felt(BEAK), n=12, s=2)


def bow():
    """How do you do."""
    with at((0, 0, 0), (0, 0, rad(42))):
        penfeet(((-0.36, -0.22, 0, 0), (0.36, -0.22, 0, 0)))
        with at((0, 0.10, 0.10), (0.50, 0, 0)):
            penbody(feet=()); bowtie((0, -0.76, 2.12), (0.10, 0, 0))
            flipper((0.66, 0.0, 2.00), (1.02, -0.46, 1.62), (0.36, -1.02, 1.36), side=(0, 0.2, 1)); h = v3(-1.16, 0.80, 3.16); flipper((-0.64, 0.05, 1.98), (-1.10, 0.34, 2.50), h, side=(0.3, 1, -0.4))
            with at((0, -0.10, 2.70)): penhead((0.12, 0.0, -0.16), eyes='happy', hat=None)
            with at(h + v3(-0.02, 0.05, 0.0), (-0.42, -0.34, 0.0)): bowler(1.0)
    with at((-1.32, -0.05, 0.60), (0, 0, 0.12)): suitcase(0.92)


def slide():
    """Wheee. The suitcase rides on his back."""
    M = Matrix(((0, 0, 1, -1.30), (1, 0, 0, 0), (0, 1, 0, 0.90), (0, 0, 0, 1)))
    with at((0, 0, 0), (0, -0.07, 0)):
        with at(m=M): penbody(feet=())
        for y, z, a in ((-0.40, 0.66, 0.10), (0.30, 1.16, 0.55)):          # soles up, toes trailing
            o, d, u = v3(-1.44, y, z), unit((-cos(a), -0.10, sin(a))), v3(0.30, -0.90, 0.45)
            tube([o - d * 0.36, o + d * 0.02], 0.13, felt(BEAK), n=12, s=2)
            with press(plain(BEAK), voxel=0.03, smooth=3, lint=(700, 0.03)):
                with at(m=basis(o, u, -d)): ball((0, -0.06, 0), (0.20, 0.22, 0.09), None, n=18, m=12); [tube([(0, 0, 0), (sin(q) * 0.27, -0.02 - cos(q) * 0.27, 0), (sin(q) * 0.44, -0.02 - cos(q) * 0.44, 0.02)], [0.11, 0.10, 0.075], None, n=12, s=3) for q in (-0.55, 0.0, 0.55)]
        flipper((0.62, -0.62, 1.12), (0.16, -1.18, 1.10), (-0.40, -1.42, 1.32), side=(1, 0.4, 0)); flipper((0.62, 0.60, 1.35), (0.20, 1.10, 1.78), (-0.25, 1.25, 2.20), side=(1, 0.4, 0))
        with at((1.28, -0.12, 1.42)): penhead((-0.12, 0.10, rad(46)), eyes='happy', beak=0.95, hat=(-0.02, -0.26))
        bowtie((1.36, -0.62, 0.80), (0.5, 0.2, rad(40)), 0.95)
        with at((-0.42, -0.05, 2.38), (0, 0.12, 0.10)): suitcase(0.96)


def flapping(up):
    """He has read that birds can fly."""
    with at((0, 0, 0), (0, 0, rad(30))):
        j = 0.34 if up else 0.0; penfeet(((-0.36, -0.22, j, 0.5 * up), (0.36, -0.22, j + 0.06 * up, 0.7 * up)))
        with at((0, 0, 0.10 + (0.40 if up else 0.0))):
            penbody(feet=(), squash=0.0 if up else 0.07); k = 0.0 if up else -0.13; bowtie((0, -0.78, 2.10 + k), (0.18, 0, 0))
            for s in (-1, 1):
                if up: flipper((0.64 * s, 0.0, 2.02), (1.14 * s, 0.0, 2.40), (1.42 * s, 0.0, 2.95), side=(0, 1, 0))
                else: flipper((0.66 * s, 0.0, 1.92), (1.16 * s, 0.0, 1.55), (1.52 * s, 0.05, 1.12), side=(0, 1, 0))
            with at((0, -0.06, 2.72 + k)): penhead((-0.14 if up else 0.04, 0.05 if up else -0.05, 0.05), eyes='open' if up else 'happy', look=(0.0, -1, 0.35), beak=0.9 if up else 0.35, hat=(0.0, -0.10 if up else 0.12), hatup=0.0 if up else 0.07)
    with at((-1.62, 0.10, 0.60), (0, 0, 0.12)): suitcase(0.92)


# ---------- the squirrel ----------

SQ, SQD, SQL, CREAM = '#e8682e', '#b9441f', '#ffa45e', '#fff1dc'


def carrot(a, b, r=0.27, leaf=1.0):
    """From the crown a to the tip b."""
    a, b = v3(*a), v3(*b); d = unit(b - a); L = np.linalg.norm(b - a); m = clay('#ff8a34', rough=0.5, lumps=1.4); x = unit(np.cross(d, (0.2, 1, 0.1)))
    tube([a, a + d * L * 0.07, a + d * L * 0.20, a + d * L * 0.48 + x * 0.03, a + d * L * 0.80, b], [r * 0.78, r * 0.95, r, r * 0.78, r * 0.42, 0.02], m, n=22, s=8, wob=0.03, caps=(0.45, 1))
    for q, k in ((0.14, 1), (0.30, -1), (0.47, 1), (0.62, -1)): c = a + d * L * q; y = v3(0, -1, 0); rr = r * (1.0 - 0.62 * q); tube([c + y * rr * 0.92 + x * k * rr * 0.55, c + y * rr * 1.0 + x * k * rr * 0.20, c + y * rr * 1.02 - x * k * rr * 0.12], [0.008, 0.016, 0.006], clay('#d9621c'), n=6, s=3)
    for i, w in enumerate((-0.55, -0.2, 0.12, 0.5)):
        e = unit(-d + x * w); g = gloss(('#5fc25a', '#7bd66a')[i % 2], rough=0.5, coat=0.1); l = leaf * (0.62 - 0.12 * abs(w)); tube([a - d * 0.02, a + e * l * 0.5, a + e * l + v3(0, 0, -0.05 * abs(w))], [0.045, 0.085, 0.02], g, n=10, s=5, flat=(1, 0.6))
        for k in (0.45, 0.72): c = a + e * l * k; tube([c, c + unit(e + x * 0.9) * 0.15 * leaf], [0.05, 0.015], g, n=7, s=2); tube([c, c + unit(e - x * 0.9) * 0.15 * leaf], [0.05, 0.015], g, n=7, s=2)


def sqhead(rot=(0, 0, 0), k=0.50, eyes='open', mouth='smile', look=(0.05, -1, 0.05), ears=0.0):
    """Units of her head, nose along -Y. ears: 1 laid back."""
    def coat(V, N):
        q = Coat(V, SQ); q.egg((0, -0.92, -0.42), (0.56, 0.66, 0.36), CREAM, 0.16)
        for s in (-1, 1): q.egg((0.44 * s, -0.74, 0.14), (0.31, 0.4, 0.32), SQL, 0.25); q.egg((0.60 * s, -0.55, -0.26), (0.19, 0.4, 0.15), '#ff9a8e', 0.7, 0.8)
        return q
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.055, smooth=3, lint=(5200, 0.085), comb=(0, 0.45, 0), r=0.011):
            ball((0, 0, 0), (0.98, 0.93, 0.92), None, n=40, m=28); ball((0, -0.74, -0.22), (0.46, 0.54, 0.36), None, n=26, m=18)
            for s in (-1, 1): ball((0.48 * s, -0.42, -0.30), (0.48, 0.48, 0.44), None, n=24, m=16); tube([(0.50 * s, 0.06 + 0.10 * ears, 0.60), (0.64 * s, 0.10 + 0.32 * ears, 1.08 - 0.06 * ears), (0.70 * s, 0.10 + 0.55 * ears, 1.46 - 0.18 * ears)], [0.36, 0.25, 0.07], None, n=18, s=6, flat=(1, 0.5), side=(1, 0, 0))
        for s in (-1, 1):
            e = v3(0.70 * s, 0.10 + 0.55 * ears, 1.42 - 0.18 * ears); g = random.Random(4 + s)
            for i in range(16): d = unit(v3(0.16 * s + g.uniform(-0.22, 0.22), 0.05 + 0.5 * ears + g.uniform(-0.2, 0.2), 1)); l = g.uniform(0.34, 0.62); tube([e - d * 0.12, e + d * l * 0.5, e + d * l + v3(0.05 * s, 0, 0)], [0.030, 0.026, 0.008], felt(SQD), n=5, s=2)
            tube([(0.525 * s, -0.12 + 0.12 * ears, 0.80), (0.63 * s, -0.04 + 0.30 * ears, 1.06), (0.675 * s, 0.04 + 0.42 * ears, 1.24)], [0.17, 0.13, 0.02], felt('#ffc8a8'), n=12, s=4, flat=(1, 0.25), side=(1, 0, 0))
            c = v3(0.43 * s, -0.72, 0.16)
            if eyes == 'open': button(c, 0.215, look=v3(0.22 * s, 0, 0) + v3(*look))
            else: lash(c + v3(0, -0.075, 0), 0.25, out=(0.42 * s, -1, 0.1), kind=eyes, thick=1.1)
            for q in (-1, 0, 1): whisk([(0.18 * s, -1.14, -0.22), (0.62 * s, -1.08, -0.18 + 0.10 * q), (1.02 * s, -0.90, -0.12 + 0.24 * q)], 0.014)
        ball((0, -1.27, -0.08), (0.125, 0.09, 0.09), clay('#7a3a34', rough=0.35), n=16, m=10)
        if mouth == 'smile':
            tube([(0, -1.265, -0.16), (0, -1.255, -0.27)], 0.020, ink(), n=6, s=2)
            for s in (-1, 1): tube([(0, -1.245, -0.27), (0.12 * s, -1.20, -0.345), (0.26 * s, -1.08, -0.335), (0.34 * s, -0.97, -0.26)], [0.024, 0.030, 0.026, 0.010], ink(), n=7, s=4)
        elif mouth == 'open':
            ball((0, -1.02, -0.44), (0.20, 0.24, 0.17), clay('#8a2436', rough=0.45, sss=0), n=18, m=12); box((0, -1.225, -0.345), (0.17, 0.05, 0.13), gloss('#fffaf0'), bev=0.025); ball((0, -1.13, -0.53), (0.12, 0.13, 0.07), clay('#f5808e', rough=0.4), n=14, m=10)


def sqtail(P, r=(0.15, 0.32, 0.45, 0.47, 0.43, 0.32, 0.12), k=1.0):
    C = spline(np.asarray(P, float), 10)

    def coat(V, N):
        i = np.argmin(((V[:, None, :] - C[None]) ** 2).sum(2), axis=1); t = i / (len(C) - 1); q = Coat(V, SQ); q.lay(np.clip(0.5 + 0.9 * ripple(V, 5.5, 3), 0, 1) * 0.55, SQL); q.lay((t - 0.80 + 0.05 * ripple(V, 7, 8)) / 0.10 + 0.5, CREAM, 0.92); return q
    D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]
    def flow(P_, Q): i = np.argmin(((P_[:, None, :] - C[None]) ** 2).sum(2), axis=1); return D[i] * 0.95
    with press(coat, voxel=0.045, smooth=4, lint=(15000, 0.20), comb=flow, wild=0.30, r=0.0075): tube(P, [q * k for q in r], None, n=26, s=8, flat=(1, 0.80), side=(1, 0, 0))


def sqbody(lift=None, hands=((-0.10, -0.60, 0.86), (0.10, -0.60, 0.86))):
    """Sitting up, front along -Y."""
    def coat(V, N): q = Coat(V, SQ); q.egg((0, -0.52, 0.72), (0.31, 0.42, 0.56), CREAM, 0.16); return q
    with press(coat, voxel=0.038, smooth=4, lint=(8000, 0.055), comb=(0, 0.1, -0.5)):
        tube([(0, 0.10, 0.36), (0, 0.02, 0.76), (0, -0.07, 1.10)], [0.50, 0.46, 0.32], None, n=30, s=6)
        for s in (-1, 1): ball((0.36 * s, -0.04, 0.32), (0.27, 0.44, 0.33), None, n=24, m=16)
    ft = felt('#d9591f', scale=0.8)
    for s, h in zip((-1, 1), hands):
        ball((0.34 * s, -0.50, 0.075), (0.125, 0.29, 0.08), ft, rot=(0, 0, 0.12 * s), n=20, m=12); h = v3(*h); el = v3(0.42 * s, -0.40, 0.78) if h[2] < 1.2 else v3(0.52 * s, -0.42, 1.0)
        with press(lambda V, N, h=h: Coat(V, SQ).egg(h, (0.17, 0.17, 0.17), SQD, 0.3), voxel=0.026, smooth=3, lint=(1900, 0.045), comb=(0, 0, -0.3)): tube([(0.27 * s, -0.12, 1.02), el, h], [0.15, 0.115, 0.085], None, n=14, s=5); ball(h, 0.098, None, n=14, m=10)


SQTAIL = [(-0.30, 0.36, 0.16), (-0.82, 0.46, 0.24), (-1.16, 0.46, 0.82), (-0.98, 0.46, 1.50), (-0.96, 0.46, 2.06), (-1.32, 0.46, 2.40), (-1.66, 0.46, 2.16)]


def sqsit(carry=False):
    sqtail(SQTAIL)
    if not carry:
        with at((0, 0, 0), (0, 0, rad(40))):
            sqbody()
            with at((0, -0.15, 1.52)): sqhead((0.02, -0.08, 0.05))
    else:
        carrot((1.24, -0.62, 1.66), (0.44, -1.00, 0.08), 0.35, leaf=1.05)
        with at((0, 0, 0), (0, 0, rad(30))):
            I = at.stack[-1].inverted(); w = lambda *p: np.array(I @ Vector(p)); sqbody(hands=(w(0.52, -1.28, 0.66), w(1.22, -0.98, 0.98)))
            with at((0.02, -0.15, 1.50)): sqhead((0.04, 0.24, 0.04), eyes='happy')


def sqrun(p, carry=False):
    """0 gathered, 1 in the air, 2 landing."""
    S = ([(-0.42, 0, 0.62), (-0.05, 0, 0.88), (0.36, 0, 0.72)], [(-0.60, 0, 0.92), (0.0, 0, 1.04), (0.52, 0, 1.12)], [(-0.46, 0, 0.98), (0.02, 0, 0.92), (0.44, 0, 0.66)])[p]; rs = (0.36, 0.38, 0.30)
    HF = (((0.10, 0.0), (0.16, 0.0)), ((-1.16, 0.40), (-1.00, 0.50)), ((-0.30, 0.42), (-0.20, 0.50)))[p]; FF = (((0.22, 0.10), (0.34, 0.14)), ((1.40, 0.72), (1.50, 0.90)), ((0.72, 0.0), (0.82, 0.02)))[p]; pt = ((0.0, 0.0), (1.35, -0.55), (0.5, 0.15))[p]
    C = spline(np.array(S, float), 8); limbs = [(C, rs)]; ft = []; line = lambda *P: spline(np.array(P, float), 6)

    def coat(V, N):
        q = Coat(V, SQ); w, t, o = whose(V, limbs); q.lay((w == 0) * (t > 0.22) * np.clip((-0.45 - o[:, 2] / 0.36) / 0.25, 0, 1), CREAM)
        for f in ft: q.egg(f, (0.17, 0.15, 0.13), SQD, 0.2)
        return q
    with press(coat, voxel=0.036, smooth=4, lint=(8500, 0.055), comb=(-0.55, 0, -0.1)):
        tube(S, rs, None, n=28, s=7); ball(v3(*S[0]) + v3(0.02, 0, -0.04), (0.38, 0.37, 0.36), None, n=24, m=16)
        for i, y in enumerate((-0.22, 0.22)):
            a, f = v3(S[0][0] + 0.02, y, S[0][2] - 0.08), v3(HF[i][0], y * 1.1, HF[i][1] + 0.07); kn = lerp(a, f, 0.5) + v3(0.20 if p != 1 else 0.0, 0, 0.04); an = f + v3(-0.08 if p != 1 else 0.06, 0, 0.05); tube([a, kn, an], [0.27, 0.19, 0.09], None, n=16, s=6); limbs.append((line(a, kn, an)[2:], (0.25, 0.17, 0.09))); ball(f, (0.20, 0.10, 0.075), None, rot=(0, pt[0], 0), n=16, m=10); ft.append(f)
            a, f = v3(S[2][0] - 0.04, y * 0.85, S[2][2] - 0.10), v3(FF[i][0], y * 0.95, FF[i][1] + 0.06); el = lerp(a, f, 0.5) + v3(-0.08 if p != 1 else 0.0, 0, -0.03); an = f + v3(-0.05, 0, 0.03); tube([a, el, an], [0.17, 0.12, 0.08], None, n=14, s=6); limbs.append((line(a, el, an)[2:], (0.16, 0.12, 0.08))); ball(f, (0.13, 0.085, 0.065), None, rot=(0, pt[1], 0), n=14, m=10); ft.append(f)
    sqtail(([(-0.68, 0, 0.72), (-1.02, 0, 0.92), (-1.32, 0, 1.38), (-1.30, 0, 1.92), (-1.52, 0, 2.30), (-1.92, 0, 2.30), (-2.10, 0, 2.02)], [(-0.86, 0, 1.08), (-1.20, 0, 1.25), (-1.60, 0, 1.60), (-2.00, 0, 1.86), (-2.40, 0, 1.92), (-2.75, 0, 1.74), (-2.92, 0, 1.45)], [(-0.70, 0, 1.12), (-1.02, 0, 1.36), (-1.42, 0, 1.62), (-1.84, 0, 1.84), (-2.26, 0, 1.92), (-2.64, 0, 1.80), (-2.90, 0, 1.52)])[p])
    h = v3(*S[2]) + v3((0.34, 0.42, 0.34)[p], -0.08, (0.52, 0.42, 0.48)[p]); rot = ((0.05, 0.0, rad(52)), (-0.10, 0.0, rad(52)), (0.10, 0.0, rad(52)))[p]
    with at(h): sqhead(rot, mouth='bite' if carry else ('smile', 'open', 'smile')[p], ears=0.6, k=0.49)
    if carry:
        with at(h), at((0, 0, 0), rot, 0.49): carrot((1.62, -1.20, -0.36), (-1.95, -1.12, -0.62), 0.42, leaf=1.6)


# ---------- the rabbit in the snow ----------

RAB, RAB2, MUST = '#f3f0ee', '#ffffff', '#ffd250'


def rabhead(rot=(0, 0, 0), k=0.80, eyes='open', mouth='smile', look=(0.0, -1, 0.05), ears=(0.0, 0.0), only=False):
    """Units of her head, nose along -Y. ears = how far each one bends over."""
    def coat(V, N):
        q = Coat(V, RAB); q.egg((0, -0.9, -0.40), (0.50, 0.6, 0.34), RAB2, 0.2)
        for s in (-1, 1): q.egg((0.58 * s, -0.62, -0.27), (0.20, 0.4, 0.15), '#ffaeb4', 0.7, 0.85)
        q.lay((V[:, 2] - 1.15) / 0.9, '#d9d2d6', 0.55); return q
    E = [[v3(0.36 * s, 0.10, 0.66), v3(0.44 * s, 0.10, 1.12), v3(0.47 * s + 0.10 * s * b, 0.08 - 0.05 * b, 1.62 - 0.05 * b), v3(0.42 * s + 0.62 * s * b, 0.06 - 0.22 * b, 2.06 - 0.42 * b)] for s, b in zip((-1, 1), ears)]
    with at((0, 0, 0), rot, k):
        with press(coat, voxel=0.05, smooth=3, lint=(9500, 0.070), comb=(0, 0.35, 0.1), r=0.009):
            ball((0, 0, 0), (0.98, 0.90, 0.88), None, n=44, m=30)
            for s, e in zip((-1, 1), E): ball((0.45 * s, -0.36, -0.30), (0.50, 0.48, 0.43), None, n=26, m=18); ball((0.19 * s, -0.78, -0.31), (0.27, 0.25, 0.20), None, n=24, m=16); tube(e, [0.27, 0.34, 0.31, 0.10], None, n=22, s=7, flat=(1, 0.42), side=(1, 0, 0))
            ball((0, -0.70, -0.50), (0.20, 0.20, 0.13), None, n=18, m=12)
        for s, e in zip((-1, 1), E): tube([e[0] + v3(0.03 * s, -0.115, 0.26), e[1] + v3(0, -0.125, 0.06), e[2] + v3(0, -0.115, 0), lerp(e[2], e[3], 0.72) + v3(0, -0.060, 0)], [0.13, 0.215, 0.19, 0.03], felt('#ffb9c0', scale=0.8), n=18, s=7, flat=(1, 0.24), side=(1, 0, 0))
        for s in (-1, 1):
            c = v3(0.40 * s, -0.68, 0.12)
            if eyes == 'open': button(c, 0.240, look=v3(0.20 * s, 0, 0) + v3(*look))
            else: lash(c + v3(0, -0.085, 0), 0.245, out=(0.40 * s, -1, 0.1), kind=eyes, thick=1.1)
            for q in (-1, 0, 1): whisk([(0.24 * s, -0.98, -0.30), (0.66 * s, -1.00, -0.24 + 0.10 * q), (1.12 * s, -0.84, -0.18 + 0.24 * q)], 0.013, '#ffffff')
        ball((0, -1.02, -0.17), (0.11, 0.08, 0.075), clay('#f58a98', rough=0.35), n=18, m=12); tube([(0, -1.055, -0.23), (0, -1.03, -0.35)], 0.018, ink(), n=6, s=2)
        for s in (-1, 1): tube([(0, -1.045, -0.34), (0.12 * s, -1.04, -0.445), (0.28 * s, -0.985, -0.435), (0.40 * s, -0.88, -0.31)], [0.022, 0.034, 0.032, 0.014], ink(), n=7, s=5)
        if mouth == 'open': ball((0, -0.87, -0.52), (0.185, 0.17, 0.17), clay('#8a2436', rough=0.45, sss=0), n=20, m=14); ball((0, -0.97, -0.61), (0.12, 0.09, 0.065), clay('#f5808e', rough=0.4), n=14, m=10)
        for x in (-0.055, 0.055): box((x, -1.02, -0.465), (0.10, 0.05, 0.15), gloss('#ffffff', rough=0.25), bev=0.03)


def rabbit(p):
    """The snow line is a sheet of nothing in front of her: under y = 0 there is only air."""
    hide_below(y=-1.6 if p != 'wave' else -1.9)
    if p == 'ears':
        with at((0, 0, -0.98)): rabhead((0.05, 0.06, 0.22), ears=(0.0, 0.55))
        return
    if p == 'peek':
        with at((0, 0, 0.47)): rabhead((0.02, -0.06, 0.18), ears=(0.30, 0.0), look=(0.10, -1, 0.10))
        return
    def coat(V, N): q = Coat(V, RAB); q.egg((0, -0.62, 0.0), (0.42, 0.4, 0.62), RAB2, 0.2); return q
    with at((0, 0, 0), (0, 0, 0.18)):
        with press(coat, voxel=0.045, smooth=4, lint=(6500, 0.055), comb=(0, 0, -0.5)): tube([(0, 0.05, -0.6), (0, 0.03, 0.10), (0, 0.0, 0.72)], [0.74, 0.68, 0.46], None, n=34, s=6)
        def limb(P): 
            with press(plain(RAB), voxel=0.035, smooth=3, lint=(2200, 0.055)): tube(P, [0.23, 0.175, 0.145], None, n=18, s=6); ball(P[-1], (0.18, 0.17, 0.19), None, n=18, m=12)
        limb([(-0.46, -0.10, 0.52), (-0.66, -0.52, 0.26), (-0.40, -0.80, 0.34)])
        if p == 'wave':
            limb([(0.46, -0.10, 0.54), (0.98, -0.28, 0.70), (1.20, -0.40, 1.30)])
            for x, z in ((-0.085, 0.10), (0.0, 0.13), (0.085, 0.10)): ball((1.20 + x, -0.565, 1.30 + z), 0.037, clay('#f59aa4'), n=8, m=6)
            ball((1.20, -0.565, 1.27), (0.075, 0.03, 0.062), clay('#f59aa4'), n=10, m=6)
        else: limb([(0.46, -0.10, 0.52), (0.66, -0.52, 0.26), (0.40, -0.80, 0.34)])
        k = stitch(MUST, n1=9, n2=6.5, gap=(0.74, 0.50, 0.36)); a = np.linspace(0, TAU, 18, endpoint=False)
        with at((0, -0.05, 0.70), (0.10, 0, 0)): ring(np.stack([np.cos(a) * 0.52, np.sin(a) * 0.50, 0.05 * np.sin(2 * a + 1)], 1), 0.185, k, n=18, side=(0, 0, 1), flat=(1.05, 0.85))
        P = [(-0.24, -0.60, 0.62), (-0.36, -0.90, 0.30), (-0.34, -0.96, -0.08)]; tube(P, [0.15, 0.19, 0.20], k, n=16, flat=(1, 0.40), side=(1, 0, 0), s=6); fringe(v3(*P[2]) + v3(0, 0, -0.18), 0.30, (0, 0, -1), (MUST, '#fff0c8'), n=5, l=0.18, r=0.034)
    with at((0.02, -0.08, 1.36)): rabhead((0.0, 0.12, 0.10) if p == 'wave' else (-0.04, -0.05, 0.42), eyes='happy' if p == 'wave' else 'open', mouth='open' if p == 'wave' else 'smile', look=(0.30, -1, 0.15), ears=(0.0, 0.8) if p == 'wave' else (0.0, 0.0))


SPRITES = {
    **{f'mouse-peek-{i}': dict(box=(-10, -13, 10, 2), ppu=12, make=(lambda i=i: peek(i))) for i in range(3)},
    **{f'mouse-run-{i}': dict(box=(-14, -19, 11, 2), ppu=12, stride=16, make=(lambda i=i: mouserun(i / 4))) for i in range(4)},
    'mouse-flute': dict(box=(-10, -18, 13, 3), ppu=12, make=flute),
    **{f'hedgehog-walk-{i}': dict(box=(-21, -26, 22, 5), stride=round(20 * 0.24 / 0.6, 1), make=(lambda i=i: hogwalk(i / 4))) for i in range(4)},
    'hedgehog-ball': dict(box=(-14, -14, 14, 14), make=curl), 'hedgehog-peek': dict(box=(-17, -29, 19, 4), make=giggle),
    **{f'dach-front-{i}': dict(box=(-14, -33, 26, 4), stride=round(20 * DR / DD, 1), make=(lambda i=i: dachfront(i / 4))) for i in range(4)},
    'dach-bark': dict(box=(-14, -33, 26, 4), make=lambda: dachfront(0.0, 'bark', still=True)),
    'dach-mid': dict(box=(0, -33, 40, 4), make=dachmid),
    **{f'dach-back-{i}': dict(box=(-19, -33, 14, 4), stride=round(20 * DR / DD, 1), make=(lambda i=i: dachback(i / 4))) for i in range(4)},
    **{f'penguin-walk-{i}': dict(box=(-21, -44, 23, 5), stride=round(20 * PR / PD * sin(PT), 1), make=(lambda i=i: waddle(i / 4))) for i in range(4)},
    'penguin-bow': dict(box=(-21, -44, 27, 5), make=bow), 'penguin-slide': dict(box=(-24, -29, 24, 5), make=slide),
    'penguin-flap-0': dict(box=(-23, -47, 20, 5), make=lambda: flapping(1)), 'penguin-flap-1': dict(box=(-23, -47, 20, 5), make=lambda: flapping(0)),
    **{f'squirrel-run-{i}': dict(box=(-34, -30, 20, 3), stride=34, make=(lambda i=i: sqrun(i))) for i in range(3)},
    'squirrel-sit': dict(box=(-21, -31, 18, 4), make=sqsit), 'squirrel-carrot': dict(box=(-21, -31, 18, 4), make=lambda: sqsit(True)),
    **{f'squirrel-off-{i}': dict(box=(-34, -30, 24, 3), stride=34, make=(lambda i=i: sqrun(i, True))) for i in range(3)},
    **{f'rabbit-{k}': dict(box=(-14, -33, 18, 1), make=(lambda k=k: rabbit(k))) for k in ('ears', 'peek', 'up', 'wave')},
}
