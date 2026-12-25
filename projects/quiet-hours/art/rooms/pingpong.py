"""The Sørensen twins. First to eleven, two clear points. They started in October."""
from props import *
from _b_bits import arm, unmirror

D = 34
YAW = rad(47)                    # how far each of them is turned to the other
TX, TY, TZ = 4.45, 3.55, 3.10    # half the length of the table, the middle of its depth, its top
SK = '#f7cfb0'


def build():
    shell(image('pingpong-wall', rough=0.9, rep=(1.55, 1.42), bump=0.25, spec=0.15), 'planks', '#c98a55', skirt='#eef7ee', ceil='#eaf4ec', crown='#eef7ee')
    pendant(40, 9, 36, '#f4c443', r=0.95, power=210, warm='#ffe6bc'); pendant(128, 9, 36, '#e2543f', r=0.95, power=210, warm='#ffe6bc')
    board()
    f = W(21, 33, BACK); framed(f, 1.55, 2.2, 'pingpong-tally', frame='#e9f6ec', fw=0.10, rot=-0.04, mat='paint')
    coats()
    table()
    lost()
    ladder()
    key(1.12, side=-1, fill=1.6)


def board():
    """The numbers are painted on by flats/pingpong.js, so the two black fields have to stay where they are."""
    a, b = W(57, 12.5, BACK - 3), W(111, 35, BACK - 3); x, z = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2; w, h = b[0] - a[0], a[2] - b[2]; y = BACK / 10 - 0.15
    m = wood('#e0b070', axis=0)
    box((x, y - 0.06, z), (w + 0.35, 0.30, h + 0.35), m, bev=0.10)
    for s in (-1, 1): box((x + s * w / 4, y - 0.22, z), (w / 2 - 0.12, 0.12, h - 0.10), paint('#17303c', rough=0.55), bev=0.06)
    for s, c in ((-1, '#ffd23a'), (1, '#ff5a3a')):
        for i in range(3): ball((x + s * (0.42 + i * 0.36), y - 0.24, z + h / 2 + 0.10), 0.10, lampglow(c, 2.2), n=14, m=10)
        tube([(x + s * w * 0.36, y - 0.1, z + h / 2 + 0.1), (x + s * w * 0.18, y, z + h / 2 + 1.1)], 0.025, gloss('#2a2a30'), n=6)


def coats():
    """Two raincoats and four boots, all waiting for spring."""
    y = BACK / 10; a, b = W(134, 25, BACK), W(158, 25, BACK); m = wood('#e9f1e8', axis=0)
    box(((a[0] + b[0]) / 2, y - 0.08, a[2]), (b[0] - a[0], 0.16, 0.36), paint('#eef7ee'), bev=0.04)
    for i, (px, c, c2) in enumerate(((140.5, '#f0b93a', '#d99a20'), (151.5, '#d84a38', '#b23428'))):
        p = W(px, 25, BACK - 3); q = v3(p[0], y - 0.34, p[2] - 0.05); f, f2 = felt(c), felt(c2)
        tube([(p[0], y - 0.1, p[2]), (p[0], y - 0.42, p[2] - 0.05), (p[0], y - 0.48, p[2] + 0.10)], 0.05, metal('#e6b650'), n=8)
        with at(q, (0, 0.05 * (1 - 2 * i), 0)):
            loft([[(cos(t) * r * (1 + 0.05 * sin(5 * t + i)), sin(t) * r * 0.36, z) for t in np.linspace(0, TAU, 30, endpoint=False)] for r, z in ((0.80, -2.62), (0.82, -2.55), (0.70, -1.6), (0.58, -0.75), (0.34, -0.38), (0.12, -0.25))], f, cap=(True, True))
            for s in (-1, 1): tube([(s * 0.42, 0, -0.55), (s * 0.66, -0.04, -1.1), (s * 0.72, -0.10, -1.75)], [0.20, 0.19, 0.17], f, n=12)
            ring([(cos(t) * 0.33, -0.02 + sin(t) * 0.20, -0.34 - 0.10 * (1 - sin(t))) for t in np.linspace(0, TAU, 20, endpoint=False)], 0.13, f2, n=10, s=2); box((0, -0.30, -1.60), (0.05, 0.03, 1.7), f2, bev=0.01)
            for s in (-1, 1): box((s * 0.40, -0.29, -1.85), (0.34, 0.05, 0.30), f2, bev=0.02)
            for j in range(3): ball((0.09, -0.30, -0.95 - j * 0.45), 0.05, gloss('#fff6e2'), n=10, m=6)
    for i, (px, c) in enumerate(((137.5, '#f0b93a'), (143, '#f0b93a'), (149, '#d84a38'), (154.5, '#d84a38'))):
        g = gloss(c, rough=0.2)
        with at(on(px, 72), (0, 0, rad(-8 + 7 * (i % 2)))): tube([(0, 0, 0.25), (0, 0.02, 1.15)], [0.25, 0.28], g, n=18, caps=(1, 0.05)); ball((0, -0.22, 0.20), (0.24, 0.42, 0.20), g, n=20, m=12); lathe([(0.29, 1.12), (0.31, 1.18), (0.22, 1.18)], gloss('#fff6e2'), n=18)


def table():
    g, dk, wh = paint('#22785a', rough=0.35, coat=0.25), paint('#17523f', rough=0.4), paint('#f4fbf4', rough=0.5); W2, H2 = TX, 1.80
    with at((0, TY, 0)):
        box((0, 0, TZ - 0.12), (W2 * 2, H2 * 2, 0.24), g, bev=0.05); box((0, 0, TZ - 0.36), (W2 * 2 - 0.5, H2 * 2 - 0.5, 0.26), dk, bev=0.04)
        for s in (-1, 1): box((0, s * (H2 - 0.08), TZ + 0.004), (W2 * 2 - 0.05, 0.13, 0.012), wh, bev=0); box((s * (W2 - 0.09), 0, TZ + 0.004), (0.14, H2 * 2 - 0.05, 0.012), wh, bev=0)
        box((0, 0, TZ + 0.004), (W2 * 2 - 0.1, 0.07, 0.012), wh, bev=0); box((0, -H2 - 0.005, TZ - 0.07), (W2 * 2 - 0.1, 0.02, 0.05), wh, bev=0)
        for sx in (-1, 1):
            for sy in (-1, 1): tube([(sx * (W2 - 0.75), sy * (H2 - 0.45), TZ - 0.4), (sx * (W2 - 0.55), sy * (H2 - 0.35), 0.0)], [0.15, 0.12], dk, n=12)
            tube([(sx * (W2 - 0.62), -(H2 - 0.4), 1.15), (sx * (W2 - 0.62), H2 - 0.4, 1.15)], 0.07, dk, n=8)
        tube([(-(W2 - 0.62), 0, 1.15), (W2 - 0.62, 0, 1.15)], 0.08, dk, n=8)
        # the net is one of Nonna Pia's, and hangs a little crooked
        k = knit('#fff3df', '#e0565a', n1=70, n2=7, stripe=0.55, duty=0.4)
        a, b = v3(-0.55, -H2 - 0.10, 0), v3(0.50, H2 + 0.05, 0)
        for q in (a, b): tube([q + v3(0, 0, TZ - 0.45), q + v3(0, 0, TZ + 0.86)], 0.055, metal('#e8e8e0', rough=0.25), n=10); ball(q + v3(0, 0, TZ + 0.90), 0.09, gloss('#e0483a'))
        sheet(lambda u, v: lerp(a, b, u) + v3(0.05 * sin(u * 14), 0, TZ + 0.03 + 0.78 * v - 0.14 * sin(PI * u) * v), 40, 8, k, thick=0.07)


def lost():
    """Where they have all gone."""
    rnd = random.Random(12); m = [gloss('#fffaf0', rough=0.35, coat=0.2), gloss('#fffaf0', rough=0.35, coat=0.2), gloss('#f7a63a', rough=0.35, coat=0.2)]; n = 0; P = []
    while n < 34:
        x, y = rnd.gauss(0.6, 1.5), rnd.uniform(2.6, 5.4)
        if abs(x) > 3.2: continue
        z = 0.2 + sum(0.27 for p in P if math.hypot(p[0] - x, p[1] - y) < 0.30); P.append((x, y)); ball((x, y, z), 0.2, m[n % 3], n=16, m=10); n += 1
    for px, d in ((52, 14), (60, 60), (118, 12)): p = on(px, d); ball(p + v3(0, 0, 0.2), 0.2, m[0], n=16, m=10)


def ladder():
    """The umpire's chair."""
    w = wood('#d89a5a'); wx = wood('#d89a5a', axis=0); p = v3(0, 6.35, 0)
    with at(p):
        for s in (-1, 1):
            tube([(s * 1.05, -0.75, 0), (s * 0.72, -0.35, 3.72)], [0.13, 0.12], w, n=10, flat=(1, 0.7)); tube([(s * 1.05, 0.85, 0), (s * 0.70, 0.35, 3.72)], [0.12, 0.11], w, n=10)
        for i in range(3): z = 0.8 + i * 1.0; box((0, -0.70 + 0.40 * z / 3.7, z), (1.95 - 0.16 * i, 0.42, 0.14), wx, bev=0.03)
        box((0, 0, 3.80), (1.75, 1.15, 0.16), wx, bev=0.05); lathe([(0, 3.88), (0.70, 3.88), (0.80, 3.98), (0.70, 4.10), (0, 4.12)], felt('#c8483f'), n=36, s=3)


# ---------- nobody's cat, who takes this seriously ----------

def cat(turn=0.0):
    f, pale = felt('#3a3350', sheen=0.8), felt('#5a5074'); pink = clay('#e58a9a')
    with at((0, 6.25, 4.10), (0, 0, 0), 0.94):
        ball((0, 0.10, 0.78), (0.72, 0.62, 0.92), f, n=34, m=22); ball((0, -0.12, 1.12), (0.52, 0.48, 0.66), f, n=30, m=18)
        for s in (-1, 1):
            ball((0.50 * s, 0.08, 0.36), (0.38, 0.52, 0.42), f, n=22, m=14); tube([(0.25 * s, -0.34, 1.15), (0.22 * s, -0.52, 0.55), (0.21 * s, -0.54, 0.10)], [0.21, 0.17, 0.15], f, n=14); ball((0.21 * s, -0.66, 0.09), (0.17, 0.23, 0.12), f, n=16, m=10)
        tube([(0.45, 0.45, 0.25), (1.05, 0.25, 0.05), (1.25, -0.10, -0.55), (1.05, -0.25, -1.15), (1.35, -0.30, -1.45)], [0.15, 0.15, 0.14, 0.13, 0.10], f, n=12)
        # whistle
        t = np.linspace(0, TAU, 20, endpoint=False); ring(np.stack([np.cos(t) * 0.45, -0.12 + np.sin(t) * 0.40, 1.50 - 0.14 * (1 - np.sin(t))], 1), 0.035, yarn('#e0483a'), n=6, s=1)
        with at((0, -0.62, 1.05), (0.1, 0.2, 0)): ball((0, 0, 0), (0.13, 0.10, 0.13), metal('#f2cf5a', rough=0.15)); box((0.15, 0, 0.07), (0.24, 0.13, 0.11), metal('#f2cf5a', rough=0.15), bev=0.03)
        with at((0.10 * turn, -0.14, 2.02), (0.03, 0.10 * turn, 0.95 * turn)):
            ball((0, 0, 0), (0.74, 0.62, 0.60), f, n=34, m=22); ball((0, -0.42, -0.17), (0.36, 0.26, 0.23), pale, n=20, m=14)
            for s in (-1, 1):
                with at((0.44 * s, 0.02, 0.44), (0.05, 0.30 * s, 0.15 * s)): slab([(-0.27, -0.05), (0.27, -0.05), (0.07 * s, 0.56)], 0.18, f, y=-0.09, bev=0.05); slab([(-0.15, 0.0), (0.15, 0.0), (0.05 * s, 0.36)], 0.05, pink, y=-0.125, bev=0.01)
                q = v3(0.29 * s, -0.50, 0.09); ball(q, (0.175, 0.12, 0.185), gloss('#d8f27a', rough=0.12, coat=0.8), n=20, m=14); ball(q + v3(0.035 * turn, -0.095, 0.0), (0.055, 0.05, 0.145), gloss('#140c12', rough=0.05), n=12, m=10); ball(q + v3(-0.04, -0.13, 0.08), 0.026, lampglow('#ffffff', 2.4), n=8, m=6)
                for i in range(3): tube([(0.16 * s, -0.62, -0.16), (0.72 * s, -0.60, -0.02 - 0.12 * i)], [0.012, 0.006], gloss('#fff8f0'), n=5, s=2)
            ball((0, -0.68, -0.07), (0.075, 0.05, 0.05), pink, n=12, m=8); tube([(-0.13, -0.655, -0.25), (-0.06, -0.68, -0.28), (0, -0.68, -0.20), (0.06, -0.68, -0.28), (0.13, -0.655, -0.25)], 0.018, gloss('#1a1018'), n=6)
            # a cap, so that everybody can see who decides
            with at((0, 0.02, 0.36), (-0.14, 0, 0)): lathe([(0.52, 0.0), (0.51, 0.12), (0.36, 0.33), (0.12, 0.42), (0, 0.43)], felt('#fff8ea'), n=30, s=2); ball((0, -0.42, 0.03), (0.42, 0.42, 0.045), felt('#e0483a'), n=24, m=8)


# ---------- the twins ----------

def bat(o, d, u, s, rubber):
    """In a right hand at o: fingers along d, blade along u."""
    d, u = unit(d), unit(u); u = unit(u - d * np.dot(u, d)); palm = np.cross(u, d); c = np.asarray(o, float) + d * 0.50 * s + palm * 0.16 * s
    w = wood('#d9a05a')
    tube([c - u * 0.24, c + u * 0.52], [0.10, 0.085], w, n=10)
    with at(m=basis(c + u * 1.05, palm, u)):
        lathe([(0, -0.055), (0.60, -0.055), (0.62, 0), (0.60, 0.055), (0, 0.055)], w, n=36)
        for z in (-0.075, 0.075): lathe([(0, z - 0.02), (0.585, z - 0.02), (0.585, z + 0.02), (0, z + 0.02)], paint(rubber, rough=0.55), n=36)
    return palm


POSE = {
    #         hips z, lean, twist, feet [(x, y, z, heel up)] right then left,      racket hand, fingers, blade,     other hand, fingers,       head (nod, tilt, turn)
    'ready': dict(hz=2.22, lean=0.30, feet=((-0.62, 0.15, 0.22, 0), (0.62, -0.25, 0.22, 0)), r=(-0.30, -1.50, 2.86), rd=(0.80, -0.75, -0.15), ru=(0.45, -0.45, 0.85), l=(1.05, -0.85, 3.10), ld=(-0.4, -1, -0.1), rot=(0.02, 0.0, -0.10)),
    'dip': dict(hz=1.86, lean=0.48, feet=((-0.80, 0.25, 0.22, 0), (0.80, -0.35, 0.22, 0)), r=(-0.35, -1.62, 2.40), rd=(0.80, -0.75, -0.2), ru=(0.65, -0.65, 0.55), l=(1.15, -1.05, 2.60), ld=(-0.4, -1, -0.1), rot=(-0.04, 0.12, -0.12)),
    'wind': dict(hz=2.28, lean=-0.30, feet=((-0.72, 0.65, 0.22, 0), (0.52, -0.60, 0.50, 0.7)), r=(-1.72, 0.55, 4.55), rd=(-0.55, 0.35, 0.8), ru=(-0.55, 0.55, 0.75), l=(0.85, -1.45, 3.95), ld=(0.1, -1, 0.35), rot=(-0.06, -0.14, 0.10), twist=-0.35),
    'hit': dict(al=1.16, hz=2.10, lean=0.80, feet=((-0.45, 1.05, 0.48, 0.8), (0.45, -0.75, 0.22, 0)), r=(0.55, -2.72, 3.34), rd=(0.60, -0.8, 0.10), ru=(0.80, -0.80, 0.20), l=(1.55, 0.30, 3.55), ld=(0.7, 0.4, -0.3), rot=(-0.12, 0.10, -0.12), twist=0.35),
    'glad': dict(hz=3.05, lean=0.0, feet=((-0.85, 0.35, 1.15, 0.6), (0.80, 0.20, 0.95, 0.6)), r=(-1.72, -0.30, 6.95), rd=(-0.25, -0.1, 1), ru=(-0.75, -0.2, 0.75), l=(1.72, -0.30, 6.85), ld=(0.30, -0.1, 1), rot=(-0.12, 0.10, -0.40), al=1.28),
    'sad': dict(hz=2.20, lean=0.55, feet=((-0.42, 0.0, 0.22, 0), (0.42, -0.1, 0.22, 0)), r=(-1.05, -0.75, 2.10), rd=(0.05, -0.2, -1), ru=(0.0, -1, -0.35), l=(1.05, -0.75, 2.00), ld=(-0.05, -0.2, -1), rot=(0.30, -0.12, -0.34)),
    'gulp': dict(hz=2.48, lean=-0.15, feet=((-0.42, 0.0, 0.40, 0.7), (0.42, -0.1, 0.40, 0.7)), r=(-1.75, -0.25, 3.05), rd=(-0.8, -0.3, 0.05), ru=(-0.3, -0.7, 0.9), l=(1.75, -0.25, 3.05), ld=(0.9, -0.2, 0.25), rot=(-0.08, 0.0, -0.52)),
}


def twin(k, pose, eyes=None):
    """k = 0 on our left, 1 on our right: the same one in the mirror."""
    q = POSE[pose]; col, rub = (('#ffd23a', '#e8412f'), ('#f0432f', '#3a62b8'))[k]; knitm = cloth('#fffaf0', col, 'hoops', (1.55, 1), duty=0.56, wrinkle=0.9); cuffm = felt(col, sheen=0.4); before = set(into.now.objects)
    jeans, jeans2 = cloth('#3f5590', wrinkle=1.2), cloth('#4a62a4', wrinkle=1.2); white = gloss('#fffaf0', rough=0.35, coat=0.2); lean, tw = q['lean'], q.get('twist', 0.0); hz = q['hz']
    with at(on(27, D) if k == 0 else on(141, D), (0, 0, 0), (1 if k == 0 else -1, 1, 1)), at((0, 0, 0), (0, 0, YAW)):
        for s, ft, m in ((-1, q['feet'][0], jeans), (1, q['feet'][1], jeans2)):
            leg((0.38 * s, 0.05, hz), (ft[0], ft[1], ft[2] + 0.04), (0.25 * s, -1, 0.2), m, white, l=(1.12, 1.10), r=(0.50, 0.42, 0.36), toe=(0.25 * s, -1, -ft[3]), sole=paint('#e0483a' if k else '#3f78b8'), s=0.72, sock=knit('#fff8e8', n1=20), up=(0, -ft[3] * 0.8, 1), short=0.04)
        P = [(0, 0.10, hz - 0.05), (0, 0.02 - 0.15 * lean, hz + 0.55), (0, 0.04 - 0.42 * lean, hz + 1.15), (0, 0.02 - 0.66 * lean, hz + 1.62), (0, 0.0 - 0.76 * lean, hz + 1.88)]; side = (cos(tw), sin(tw), 0)
        Trunk(P, [0.80, 0.88, 0.86, 0.76, 0.42], knitm, flat=(1.0, 0.78), side=side)
        Trunk([(0, 0.10, hz - 0.14), (0, 0.06 - 0.06 * lean, hz + 0.20), (0, 0.04 - 0.14 * lean, hz + 0.40)], [0.80, 0.90, 0.92], jeans, flat=(1.0, 0.80), side=side, caps=(1, 0.1))
        n = v3(*P[4]); collar(n + v3(0, -0.02, 0.03), 0.44, cuffm, h=0.13)
        sh = [v3(*P[3]) + v3(*side) * 0.82 * s + v3(0, 0, -0.02) for s in (-1, 1)]; al = q.get('al', 1.0); kw = dict(l=(1.12 * al, 1.08 * al), r=(0.37, 0.33, 0.28), s=0.50, cuff=cuffm)
        d, u = unit(q['rd']), unit(q['ru']); r = v3(*q['r']); palm = bat(r + d * 0.02, d, u, 0.47, rub)
        arm(sh[0], r, (-1, 0.4, -0.5), knitm, SK, d=d, palm=palm, curl=(0.98, 0.98, 0.98, 0.98), side=1, thumb=0.9, **kw)
        d2 = unit(q['ld']); arm(sh[1], q['l'], (1, 0.4, -0.5), knitm, SK, d=d2, palm=unit(np.cross(np.cross((0, 0, 1), d2), d2)) if abs(d2[2]) < 0.9 else (-1, 0, 0), curl=0.25 if pose != 'sad' else 0.4, side=-1, thumb=0.3, **kw)
        nod, tilt, turn = q['rot']
        F = dict(ready=('open', (0.45, 0.0), (0.22, 0.05), 'smirk', 0.5), dip=('open', (0.55, 0.15), (0.30, 0.02), 'smirk', 0.5), wind=('open', (0.55, 0.25), (0.55, 0.08), 'smirk', 0.5), hit=('open', (0.55, 0.1), (0.65, 0.06), 'laugh', 0.95),
                 glad=('happy', (0, 0), (-0.4, 0.14), 'laugh', 1.1), sad=('half', (0.1, -0.7), (-0.9, 0.02), 'frown', 0.5), gulp=('wide', (0.0, 0.0), (-0.3, 0.24), None, 0.5))[pose]
        look = F[1] if eyes is None else eyes; flesh = clay(SK, scale=0.9)

        def extra(sk):
            if pose == 'wind':   # tongue out, it helps
                with at(sk.on(0.14, -0.58, 0.03), (0.35, 0.15, 0)): ball((0, 0, 0), (0.095, 0.05, 0.12), clay('#e8606a', rough=0.35), n=16, m=10)
            if pose == 'gulp':
                for s in (-1, 1): ball(sk.on(0.46 * s, -0.40, -0.10), (0.36, 0.30, 0.33), clay('#f7b49a', scale=0.9), n=26, m=18)
                c = sk.on(0, -0.47, 0.06); hoop_ = [c + v3(cos(t) * 0.235, 0.02, sin(t) * 0.235) for t in np.linspace(0, TAU, 22, endpoint=False)]
                ring(hoop_, 0.062, clay(mix(SK, '#a02a30', 0.5), rough=0.4), n=8, s=2); ball(c + v3(0, -0.02, 0), 0.215, gloss('#fffdf6', rough=0.3, coat=0.3), n=28, m=18)
            if k: tube([sk.on(-0.62, -0.10, 0.012), sk.on(-0.40, -0.20, 0.012)], 0.055, clay('#e8b88a', rough=0.8), n=8, flat=(1, 0.35))
        c = n + v3(0, -0.12 - 0.16 * lean, 1.32 - 0.10 * abs(lean) - 0.10 * max(0, nod))
        head(c, 1.30, SK, rot=(nod, tilt, turn), sk=Skull(jaw=0.10, cheek=0.10, long=0.98), eyes=F[0], look=look, iris='#4aa0d8', size=0.255, gap=0.35, ez=0.0, lid=40, brow=F[2], browc='#d8a23e', browr=0.05, mouth=F[3], gape=F[4], mw=0.24, mz=-0.54, nose=0.125, nz=-0.25, blush=0.8, neck=0.10,
             hair=lambda h: comb(h, '#ffe27a', hl=(55, 62, 84, 114), crown=(0, 0.02, 1), n=58, r=0.105, lift=0.13), extra=extra)


    if k: unmirror(set(into.now.objects) - before)


def act(L='ready', R='ready', eyes=None, ump=0.0):
    twin(0, L); twin(1, R, eyes); cat(ump)


LAYERS = {
    'left': [dict(L=p) for p in ('dip', 'wind', 'hit', 'glad', 'sad')],
    'right': [dict(R=p) for p in ('dip', 'wind', 'hit', 'glad', 'sad')] + [dict(R='gulp'), dict(R='gulp', eyes=(0.0, -0.95))],
    'cat': [dict(ump=-1), dict(ump=1)],
}
CUT = {'left': (0, 0, 72, 122), 'cat': (72, 46, 100, 92), 'right': (100, 0, 168, 122)}
