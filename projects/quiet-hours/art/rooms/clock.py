"""O. Halvorsen, who has not slept since they repaired the clock."""
from props import *

BED = dict(loc=on(14, 50), rot=(0, 0, rad(-13)))     # on this bench: x along the bed from the headboard, y towards the wall
L, HW, ZM = 9.1, 1.6, 2.95
CK = (5.50, 6.0, 0)                                   # the clock: front face at y = 0
FACE = 8.62
IRON = '#4a4150'
SOCK = ('#2f8f96', '#fbf0d8')


def disc(c, r, mat, n=72, **k):
    a = np.arange(n) / n * TAU
    with at(c): return mk(np.stack([np.cos(a) * r, 0 * a, np.sin(a) * r], 1), [tuple(range(n))], mat, uv=np.stack([0.5 + 0.497 * np.cos(a), 0.5 + 0.497 * np.sin(a)], 1), smooth=False, **k)


def rug(c, rx, ry, tex, trim, h=0.07, n=84):
    a = np.arange(n) / n * TAU
    with at(c):
        mk(np.stack([np.cos(a) * rx, np.sin(a) * ry, np.full(n, h)], 1), [tuple(range(n))], image(tex, rough=0.98, bump=0.9, dist=0.05, sheen=0.3), uv=np.stack([0.5 + 0.5 * np.cos(a), 0.5 + 0.5 * np.sin(a)], 1), smooth=False)
        ring(np.stack([np.cos(a) * rx, np.sin(a) * ry, np.full(n, h * 0.7)], 1), 0.10, yarn(trim, twist=4), s=1, side=(0, 0, 1))


def sock(P, r=0.27, seed=0, cuffat=0):
    m = knit(SOCK[0], SOCK[1], n1=22, n2=9, stripe=0.34)
    tube(P, [r * 0.92, r, r * 1.05, r * 1.1, r * 0.95], m, n=22, s=7, flat=(1.0, 0.72), side=(0, 1, 0) if not seed else (0, 0, 1))
    P = np.asarray(P, float)
    with at(m=basis(P[0], P[0] - P[1])): lathe([(r * 0.9, -0.12), (r * 1.12, -0.1), (r * 1.14, 0.08), (r * 0.9, 0.12)], knit(SOCK[1], n1=22, n2=9, rib=True), n=26, s=3)


def sheep(c, turn=0.0):
    """Number one. Went out like a light."""
    wm = yarn('#fbf3e4', twist=3); dk = clay('#5a4448', rough=0.7, sss=0.05); rnd = random.Random(9)
    with at(c, (0, 0, turn)):
        ball((0, 0, 0.62), (1.12, 0.74, 0.64), wm, n=24, m=16)
        N = 210
        for i in range(N):
            z = 1 - 2 * (i + 0.5) / N; a = i * 2.399963; s = sqrt(1 - z * z); d = v3(s * cos(a), s * sin(a), z)
            p = v3(d[0] * 1.12, d[1] * 0.74, 0.62 + d[2] * 0.64)
            if p[2] < 0.05: continue
            with at(p, (rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0, 6))):
                t = np.linspace(0, TAU * 1.3, 11); R = rnd.uniform(0.10, 0.15); tube(np.stack([np.cos(t) * R, np.sin(t) * R, t * 0.02], 1), 0.062, wm, n=6, s=1)
        for x in (-0.62, 0.35): tube([(x, -0.62, 0.16), (x + 0.32, -0.84, 0.10)], [0.13, 0.11], dk, n=10)
        with at((-1.18, -0.36, 0.62), (0.18, -0.16, -0.35)):
            ball((0, 0, 0), (0.40, 0.42, 0.44), dk, n=24, m=16); ball((0, -0.24, -0.13), (0.27, 0.25, 0.22), clay('#7a6064', rough=0.7, sss=0.05), n=20, m=12)
            for s in (-1, 1):
                t = np.linspace(-1, 1, 7); tube(np.stack([s * 0.17 + t * 0.095, -0.405 - 0.0 * t, 0.10 - 0.05 * np.cos(t * 1.4)], 1), 0.026, clay('#fbf3e4'), n=6, s=1)
                ball((s * 0.46, 0.05, 0.02), (0.22, 0.08, 0.11), dk, rot=(0, 0.45 * s, 0), n=14, m=8)
                ball((s * 0.06, -0.485, -0.09), (0.028, 0.02, 0.028), clay('#2a1a20'), n=8, m=6)
            for i in range(16):
                a = i * 2.4; q = 0.27 * sqrt(i / 16)
                with at((q * cos(a), -0.02 + q * sin(a), 0.42), (a, i, a)): t = np.linspace(0, TAU * 1.2, 10); tube(np.stack([np.cos(t) * 0.11, np.sin(t) * 0.11, t * 0.02], 1), 0.06, wm, n=6, s=1)


def bedstead():
    ir = gloss(IRON, rough=0.32, coat=0.4); br = metal('#e8bf62', rough=0.22)
    with at(**BED):
        for x, h, bars in ((0, 5.75, 6), (L, 4.15, 5)):
            for s in (-1, 1):
                tube([(x, s * HW, 0.0), (x, s * HW, h)], 0.125, ir, n=14); ball((x, s * HW, h + 0.20), 0.25, br, n=24, m=16)
                ball((x, s * HW, 0.10), 0.17, ir, n=14, m=10)
            tube([(x, -HW, h - 0.12), (x, -HW * 0.55, h + 0.24), (x, 0, h + 0.40), (x, HW * 0.55, h + 0.24), (x, HW, h - 0.12)], 0.10, ir, n=12)
            tube([(x, -HW, 1.95), (x, HW, 1.95)], 0.09, ir, n=10); tube([(x, -HW, h - 0.75), (x, HW, h - 0.75)], 0.07, ir, n=10)
            for i in range(1, bars): y = lerp(-HW, HW, i / bars); tube([(x, y, 1.95), (x, y, h - 0.10 + 0.42 * (1 - (y / HW) ** 2))], 0.055, ir, n=8)
            ball((x, 0, h - 0.75), 0.13, br, n=16, m=10)
        for s in (-1, 1): box((L / 2, s * (HW - 0.05), 1.95), (L, 0.12, 0.26), ir, bev=0.04)
        box((L / 2, 0, 2.38), (L - 0.35, 2 * HW - 0.12, 0.85), cloth('#f7efe0', '#8fb0c4', 'stripes', (26, 1), duty=0.3, wrinkle=0.5), bev=0.24)
        # sheet over the mattress
        sheet(lambda u, v: v3(lerp(0.35, 4.4, u), lerp(1.55, -1.72, min(1, v / 0.8)) - (0.10 if v > 0.8 else 0), 2.88 if v < 0.8 else lerp(2.82, 2.05, (v - 0.8) / 0.2) + 0.05 * sin(u * 13)), 40, 16, cloth('#fbf6ec', wrinkle=1.6), thick=0.04)
        # pillow
        def plump(V):
            q = V.copy(); k = np.abs(V[:, 0]) ** 2.5 + np.abs(V[:, 2]) ** 2.5; q[:, 0] *= 1 + 0.10 * np.abs(V[:, 2]) ** 2; q[:, 2] *= 1 + 0.10 * np.abs(V[:, 0]) ** 2; return q
        ball((0.80, 0.0, 4.35), (1.62, 0.52, 1.30), cloth('#fff6ea', wrinkle=2.2), rot=(-0.32, 0, PI / 2), warp=plump, n=44, m=30)
        # one foot has its sock on
        with at((L - 0.98, -0.66, 3.40), (0.10, -0.16, 0.50), 1.08): foot(False)
        with at((L - 0.42, 0.55, 3.86), (0.10, 0.16, 0.45), 1.08): foot(True)


def foot(on_):
    """Sole towards us (-y), toes up."""
    if on_:
        m = knit(SOCK[0], SOCK[1], n1=22, n2=9, stripe=0.34)
        tube([(0, 0.45, -0.38), (0, 0.10, -0.42), (0, 0.0, 0.1), (0, 0.02, 0.62), (0, 0.06, 0.86)], [0.30, 0.36, 0.33, 0.36, 0.26], m, n=22, s=6, flat=(1.12, 0.72), side=(1, 0, 0))
    else:
        sk = clay('#f0c3a2', scale=0.9); pk = clay('#eda68c', scale=0.9)
        tube([(0, 0.45, -0.38), (0, 0.10, -0.42), (0, 0.0, 0.1), (0, 0.02, 0.55)], [0.29, 0.34, 0.30, 0.37], sk, n=22, s=6, flat=(1.12, 0.70), side=(1, 0, 0))
        for x, r, z in ((-0.33, 0.165, 0.80), (-0.10, 0.12, 0.90), (0.09, 0.11, 0.87), (0.255, 0.10, 0.80), (0.39, 0.09, 0.69)): ball((x, -0.02, z), (r, r * 0.9, r * 1.15), sk, n=16, m=10)
        ball((0.0, -0.17, 0.52), (0.30, 0.12, 0.18), pk, n=16, m=10); ball((0, -0.14, -0.36), (0.24, 0.12, 0.22), pk, n=16, m=10)


def clockcase():
    m, m2 = wood('#8a4530', axis=2, rough=0.32, coat=0.35), wood('#6f3526', axis=0, rough=0.32, coat=0.35); br = metal('#eec469', rough=0.2); dk = wood('#4a2620', axis=2)
    with at(CK):
        box((0, 0.95, 0.38), (4.55, 1.95, 0.76), m2, bev=0.10); box((0, 0.98, 1.10), (4.1, 1.80, 0.80), m, bev=0.08); box((0, 0.96, 1.52), (4.3, 1.9, 0.16), m2, bev=0.06)
        box((0, 0.02, 1.08), (2.9, 0.10, 0.46), m2, bev=0.05)
        for s in (-1, 1): box((s * 1.72, 1.0, 4.2), (0.46, 1.75, 5.3), m, bev=0.07); tube([(s * 1.72, 0.06, 1.75), (s * 1.72, 0.06, 6.6)], 0.10, br, n=12)
        box((0, 1.84, 4.2), (3.1, 0.10, 5.3), dk); box((0, 0.30, 1.76), (3.1, 0.42, 0.40), m2, bev=0.05); box((0, 0.30, 6.66), (3.1, 0.42, 0.40), m2, bev=0.05)
        # hood
        box((0, 0.92, 7.0), (4.45, 2.0, 0.26), m2, bev=0.08); box((0, 0.95, FACE), (4.1, 1.9, 3.1), m, bev=0.10); box((0, 0.92, 10.24), (4.75, 2.1, 0.26), m2, bev=0.08)
        disc((0, -0.09, FACE), 1.44, image('p-clockface', rough=0.45, coat=0.3))
        with at((0, -0.09, FACE)): hoop(1.49, 0.115, br, axis='y', m=72, n=12)
        for sx in (-1, 1):
            for sz in (-1, 1): ball((sx * 1.72, -0.02, FACE + sz * 1.27), 0.15, br, n=16, m=10)
        # top with a little house for somebody
        top = [(-2.2, 10.36), (-2.2, 10.75), (-1.75, 11.15), (-1.25, 10.98), (-0.85, 11.25), (-0.45, 11.82), (0, 11.98), (0.45, 11.82), (0.85, 11.25), (1.25, 10.98), (1.75, 11.15), (2.2, 10.75), (2.2, 10.36)]
        slab(top, 0.5, m, y=0.15, bev=0.08); ball((0, 0.4, 12.14), 0.2, br, n=20, m=14)
        for s in (-1, 1): ball((s * 1.98, 0.4, 11.02), 0.19, br, n=20, m=14)
        slab([(-0.44, 10.40), (-0.44, 11.02), (-0.30, 11.34), (0, 11.48), (0.30, 11.34), (0.44, 11.02), (0.44, 10.40)], 0.08, clay('#3a1c18', sss=0), y=0.10, bev=0.02)
        # weights
        for x, z in ((-1.02, 4.2), (1.02, 5.0)):
            tube([(x, 1.35, 6.5), (x, 1.35, z)], 0.025, br, n=6)
            with at((x, 1.35, z)): lathe([(0, -1.0), (0.19, -1.0), (0.22, -0.95), (0.22, -0.05), (0.19, 0), (0, 0)], br, n=24)
        bulb((0, 0.35, 6.2), '#ffc070', 60, 0.25); bulb((0.0, -0.7, 2.7), '#ffc88a', 26, 0.4)
        # the sock that was in there
        sock([(0.72, -0.10, 2.30), (0.74, -0.18, 1.75), (0.78, -0.20, 1.22), (0.52, -0.22, 0.88), (0.02, -0.24, 0.78)], r=0.30)


def build():
    shell('w-clock', 'planks', '#8a5236', skirt='#a8623c', ceil='#f6e6c4', crown='#a8623c')
    pendant(97, 12, 44, '#2f8088', r=1.0, power=290, warm='#ffe2b4')
    framed(W(73, 24, 79), 3.0, 2.2, 'p-boat', frame='#7b4630', rot=0.07)
    # how many nights
    ch = clay('#fff6e0', rough=0.9, sss=0, lumps=2); rnd = random.Random(5)
    for g in range(3):
        for i in range(5):
            if g == 2 and i > 2: continue
            q = lambda x, y: W(x, y, 79.2); x0 = 17 + g * 9.5 + i * 1.6
            tube([q(x0, 13 + rnd.uniform(-.6, .6)), q(x0 + 0.3, 18.6 + rnd.uniform(-.6, .6))] if i < 4 else [q(16 + g * 9.5, 17.8), q(23.4 + g * 9.5, 13.8)], 0.045, ch, n=6)
    rug(on(88, 23), 5.6, 1.75, 'r-red', '#f0cf90')
    bedstead(); clockcase()
    sheep(on(41, 19), turn=0.12)
    key(0.95, side=1)


# ---------- the quilt ----------

def lay(pull, up=0.0):
    a = np.array([(3.30, 4.45), (3.75, 4.10), (4.5, 4.35), (5.3, 4.78), (6.2, 4.35), (7.1, 3.75), (7.75, 3.62), (8.05, 3.25)]); b = np.array([(3.05, 6.75), (3.35, 5.9), (4.1, 5.3), (4.9, 5.25), (6.0, 4.5), (7.1, 3.75), (7.75, 3.62), (8.05, 3.25)])
    P = spline(a * (1 - pull) + b * pull, 10); P[:, 1] += up * np.clip((6.6 - P[:, 0]) / 3.0, 0, 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s /= s[-1]

    def f(u, v):
        x, H = np.interp(u, s, P[:, 0]), np.interp(u, s, P[:, 1]); U, V = u * 12, v * 8; puff = 0.075 * abs(cos(PI * (U + V)) * cos(PI * (U - V))) ** 0.55
        w = lerp(1.38, 1.18, u) + 2.2 * pull * max(0, 1 - u * 1.6) ** 1.5
        if v < 0.66:
            y = lerp(1.62, -1.70, v / 0.66); z = ZM + (H - ZM) * math.exp(-(abs(y + 0.02) / w) ** 4) + 0.02 * sin(x * 5 + y * 3)
            return v3(x + 0.05 * sin(y * 3), y - 0.03, z + puff)
        t = (v - 0.66) / 0.34; e = ZM + (H - ZM) * math.exp(-(1.68 / w) ** 4)
        return v3(x + 0.05 * sin(1.70 * 3) + 0.10 * t * sin(x * 2 + 1), -1.70 - 0.20 * sin(min(1, t * 2.2) * PI / 2) - t * (0.13 * sin(x * 4.1 + 0.6) + 0.06 * sin(x * 8.7)) - puff, lerp(e, 0.95 + 0.12 * sin(x * 2.2), t ** 0.9))
    return f


def bird(c, turn, tilt, k=1.0, gape=1.0, asleep=False, flap=0.0):
    """The cuckoo. It had a nightcap on already."""
    bl = paint('#2f94a6', rough=0.4, coat=0.3); cr = paint('#fff0d0', rough=0.5); og = gloss('#f39a2e', rough=0.25); rd = paint('#d8503c', rough=0.5)
    with at(c, (0.05, tilt, turn), k):
        ball((0, 0, 0), (0.78, 0.80, 0.86), bl, n=36, m=26, warp=lambda V: V * (1 + 0.10 * np.clip(-V[:, 2:3], 0, 1)))
        ball((0, -0.16, -0.24), (0.60, 0.70, 0.60), cr, n=28, m=18)
        for s in (-1, 1):
            with at((s * 0.70, 0.05, -0.08), (0, s * (0.35 + 1.25 * flap), 0)):
                for i, (l, z) in enumerate(((0.78, 0.0), (0.66, -0.15), (0.50, -0.28))): ball((s * 0.10, 0.03 * i, -l * 0.42 + z * 0.2), (0.10 - 0.015 * i, 0.30 - 0.05 * i, l * 0.62), bl if i % 2 == 0 else rd, n=16, m=12)
        for s in (-1, 1):
            tube([(s * 0.12, 0.72, -0.15), (s * 0.20, 1.22, -0.05 + 0.1 * s)], [0.16, 0.20], bl if s > 0 else rd, n=12, flat=(1, 0.35), side=(1, 0, 0))
        # beak
        for q, a in ((1, 0.10 + 0.55 * gape), (-1, -0.10 - 0.42 * gape)):
            with at((0, -0.70, 0.10), (-a, 0, 0)): tube([(0, 0, 0.02 * q), (0, -0.30, 0.03 * q), (0, -0.64, -0.02 * q)], [0.23, 0.17, 0.02], og, n=14, flat=(1, 0.55), side=(1, 0, 0))
        if gape > 0.4: ball((0, -0.74, 0.08), (0.17, 0.14, 0.15), clay('#8a1f2a', sss=0), n=16, m=10)
        for s in (-1, 1):
            if asleep:
                ball((s * 0.31, -0.62, 0.36), (0.20, 0.13, 0.19), bl, n=18, m=12); t = np.linspace(-1, 1, 7); tube(np.stack([s * 0.31 + t * 0.17, -0.765 + 0.03 * np.abs(t), 0.36 - 0.08 * np.cos(t * 1.5)], 1), 0.032, clay('#241018'), n=6, s=1)
            else:
                ball((s * 0.31, -0.62, 0.38), 0.225, gloss('#fffaf0', rough=0.1), n=22, m=16); ball((s * 0.27, -0.825, 0.38), (0.085, 0.05, 0.085), gloss('#140c12', rough=0.05), n=14, m=10)
        # nightcap
        w = -1 if not asleep else 1
        tube([(0, 0.02, 0.62), (0.02, 0.05, 0.98), (0.30 * w, 0.05, 1.32), (0.72 * w, 0.02, 1.12), (0.92 * w, 0, 0.78)] if not asleep else [(0, 0.02, 0.62), (0.02, 0.0, 0.98), (0.30, -0.10, 1.22), (0.66, -0.15, 0.86), (0.76, -0.15, 0.46)], [0.55, 0.44, 0.27, 0.16, 0.08], knit('#fff3dc', '#d8503c', n1=26, n2=10, stripe=0.40), n=22, s=6, caps=(0, 1))
        with at((0, 0.02, 0.64)): lathe([(0.52, -0.09), (0.61, -0.08), (0.64, 0.02), (0.60, 0.11), (0.52, 0.11)], felt('#d8503c'), n=30, s=3)
        ball((0.96 * w, 0, 0.68) if not asleep else (0.78, -0.16, 0.36), 0.16, felt('#d8503c'), n=16, m=12)


def spring(a, b, sag=0.0, turns=9, r=0.27):
    a, b = np.asarray(a, float), np.asarray(b, float); m = (a + b) / 2 + v3(0, -0.2, -sag); C = spline([a, m, b], 60); n = len(C); T, A, B = frames(C); t = np.linspace(0, TAU * turns, n)
    q = r * (0.6 + 0.4 * np.sin(np.linspace(0.25, PI - 0.25, n))); tube(C + (np.cos(t) * q)[:, None] * A + (np.sin(t) * q)[:, None] * B, 0.052, metal('#f0ece4', rough=0.18), n=8, raw=True)


def act(w=0.0, look=0.0, nap=0, fright=0, cuckoo=0):
    # ---------- pendulum: right on the tick, left on the tock
    br = metal('#f6cf74', rough=0.34)
    with at(CK), at((0, 0.95, 6.95), (0, -0.245 * w, 0)):
        tube([(0, 0, 0), (0, 0, -3.75)], 0.05, br, n=8)
        with at((0, 0, -3.72)): ball((0, 0, 0), (0.62, 0.13, 0.62), br, n=44, m=24); ball((0, -0.08, 0), (0.40, 0.10, 0.40), metal('#ffe9ac', rough=0.30), n=30, m=16)
    # ---------- the little door
    with at(CK):
        dm = paint('#2f8088', rough=0.4, coat=0.2); D = [(-0.40, 10.44), (-0.40, 11.0), (-0.28, 11.28), (0, 11.42), (0.28, 11.28), (0.40, 11.0), (0.40, 10.44)]
        if not cuckoo:
            slab(D, 0.09, dm, y=0.02, bev=0.02); ball((-0.22, -0.02, 10.88), 0.055, br, n=10, m=8)
        else:
            with at((0.42, 0.04, 0), (0, 0, -1.95)): slab([(x - 0.42, z) for x, z in D], 0.09, dm, bev=0.02)
    if cuckoo:
        box_ = bpy.data.collections['act'].objects; before = set(box_)
        d = v3(*CK) + v3(0, 0.1, 10.95)
        if cuckoo == 1: b = v3(1.45, 3.5, 8.75); spring(d, b + v3(0.95, 0.45, 0.15), 0.25, turns=11, r=0.31); bird(b, -0.80, -0.16, 1.32, gape=1.0, flap=1.0)
        if cuckoo == 2: b = v3(2.35, 3.5, 9.35); spring(d, b + v3(0.92, 0.45, 0.1), -0.10, r=0.36); bird(b, -0.62, 0.20, 1.32, gape=0.25, flap=0.35)
        if cuckoo == 3: b = v3(1.75, 3.5, 7.25); spring(d, b + v3(0.6, 0.45, 0.95), -0.3, turns=13, r=0.26); bird(b, -0.20, 0.30, 1.32, gape=0.0, asleep=True)
        for q in set(box_) - before: q.visible_shadow = False       # it hangs so close to the lamp that it would darken half the wall
    # ---------- Halvorsen
    man(look, nap, fright)


def man(look, nap, fright):
    sk = '#f3c8a8'; pj = cloth('#f4ead8', '#6f9cb8', 'stripes', (15, 1), duty=0.36, wrinkle=1.5); pj2 = cloth('#f4ead8', '#6f9cb8', 'stripes', (6, 1), duty=0.36, wrinkle=1.3); tz = rad(13); up = 1.0 if fright == 1 else 0.0; ph = 0.72
    with at(**BED):
        q = lay(1.0 if fright == 2 else 0.0, up * 0.8); sheet(q, 132, 84, image('clock-quilt', rough=0.95, bump=0.7, dist=0.03, sheen=0.3), thick=0.10)
        # the sheet, folded over the hem
        if fright != 2: tube([q(0.004, v) + v3(-0.02, 0, 0.06) for v in np.linspace(0.02, 0.98, 26)], 0.17, cloth('#fff6e6', wrinkle=1.4), n=14, s=2)
        else: tube([q(0.004, v) + v3(-0.02, 0, 0.06) for v in np.linspace(0.02, 0.98, 26)], 0.17, cloth('#fff6e6', wrinkle=1.4), n=14, s=2)
        o = v3(0, 0, up * 0.95 - (0.35 if fright == 2 else 0)); sd = v3(cos(ph), sin(ph), 0); fw = v3(sin(ph), -cos(ph), 0)
        T = Trunk([o + v3(2.25, 0.05, 3.2), o + v3(2.25, 0.02, 4.2), o + v3(2.15, 0, 5.2), o + v3(2.12, -0.02, 5.9), o + v3(2.2, -0.05, 6.3)], [1.12, 1.22, 1.14, 0.98, 0.5], pj, side=sd, flat=(1.0, 0.80))
        T.line([(0, 0.35), (0, 0.6), (0, 0.97)], 0.035, cloth('#6f9cb8'))
        for v in (0.42, 0.62, 0.80): T.button(4, v, 0.10, gloss('#6f9cb8'))
        c = o + v3(2.2, -0.03, 6.28) ; pointy_collar(c, 0.55, pj2, rot=(0.1, 0, ph), drop=0.55)
        h = c + v3(0.10, -0.10, 1.22 - 0.20 * nap)
        rot = (0.02, 0.09 * look, tz + 0.40 + 0.42 * look); h = h + v3(0.10, -0.04, 0) * look
        eyes, lk, br, mo, gp = 'wide', (look * 1.0, -0.10), (-0.55, 0.10), 'flat', 0.6
        to = (-1.42 - 0.10 * look, 0.25, 0.28 + 0.26 * look)
        if nap: rot = (0.34, -0.22, tz + 0.25); eyes = ('closed', 'half'); lk = (0.1, -0.5); br = (-0.4, 0.02); mo = 'o'; gp = 0.15; to = (-1.35, -0.15, 0.10)
        if fright == 1: rot = (-0.16, -0.10, tz + 0.52); lk = (0.55, 0.25); br = (-0.7, 0.24); mo = 'o'; gp = 1.5; to = (-0.55, 0.2, 2.35)
        if fright == 2: rot = (0.06, 0.05, tz + 0.50); lk = (0.75, 0.25); br = (-0.8, 0.16); to = (-1.45, 0.2, 0.0)

        def extras(k):
            cone_cap(k, '#cf4a36', '#fff3e0', to=to)
            if eyes == 'wide':
                for s in (-1, 1):      # has not slept
                    for i, (r, dz, col) in enumerate(((0.225, 0.0, '#c98a8c'), (0.265, -0.045, '#d9a294'))):
                        t = np.linspace(0.45, PI - 0.45, 9); tube([k.on(0.31 * s + cos(a) * r, 0.085 + dz - sin(a) * r, 0.012) for a in t], [0.012, 0.04, 0.048, 0.04, 0.012], clay(col, scale=0.9), n=8, s=2)
        head(h, 1.24, sk, rot=rot, sk=Skull(jaw=0.10, cheek=0.04, long=1.06), eyes=eyes, size=0.235, look=lk, brow=br, browc='#cfc6bd', browr=0.06, mouth=mo, gape=gp, mw=0.20, mz=-0.50, nose=(0.19, 0.24, 0.20), neck=0.12,
             hair=lambda k: tufts(k, '#e2dad2', r=0.30), extra=extras)
        # arms: hands on the hem
        z = lambda y: q(0.004, clamp((1.62 - y) / 3.32 * 0.66, 0, 0.66))
        for s in (-1, 1):
            sh = o + v3(2.10, -0.02, 5.72) + sd * 1.08 * s
            if fright == 2:
                g = z(-1.45 if s < 0 else 0.35); hand(g + v3(-0.16, 0.22, -0.30), (0.16, -0.12, 0.95), (0.35, -0.9, 0), 0.74, clay(sk, scale=0.9), curl=(0.80, 0.86, 0.86, 0.80), side=-s, thumb=0.1); continue
            if fright == 1: b = sh + v3(0.35, -0.25, 0) + sd * s * 1.35 + v3(0, 0, 1.55); arm(sh, b, sd * s + v3(0, 0, -0.9), pj2, sk, l=(1.45, 1.40), r=(0.52, 0.47, 0.40), d=(0.35 * s, -0.2, 1), palm=(0.3, -1, 0.1), s=0.60, curl=0.12, side=-s, cuff=cloth('#fff6e6'), thumb=0.1, spread=2.6)
            else:
                yy = -0.92 if s < 0 else 0.55; g = z(yy)
                arm(sh, g + v3(-0.34, 0.02, 0.62), sd * s * 0.9 + v3(-0.2, -0.3, -0.7), pj2, sk, l=(1.45, 1.40), r=(0.52, 0.47, 0.38), d=(0.62, -0.42, -0.52), palm=(-0.55, 0.15, -0.8), s=0.70, curl=(0.62, 0.68, 0.68, 0.62), side=-s, cuff=cloth('#fff6e6'), thumb=0.4)


SW = [-1, -0.62, 0.62, 1]
LAYERS = {
    'pendulum': [dict(w=w) for w in (-1, -0.72, -0.36, 0.36, 0.72, 1)],
    # eyes go with it. 4: nearly off. 5, 6: it was the cuckoo
    'man': [dict(look=w) for w in (-1, -0.5, 0.5, 1)] + [dict(nap=1), dict(fright=1), dict(fright=2)],
    'cuckoo': [dict(cuckoo=1), dict(cuckoo=2), dict(cuckoo=3)],
}
CUT = {'pendulum': (114, 52, 147, 98), 'man': (0, 0, 84.5, 122), 'cuckoo': (76, 0, 152, 100)}
