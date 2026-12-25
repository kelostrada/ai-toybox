"""Big Anselm. Hot water since two o'clock. Nobody else has had any."""
from props import *
from _c_bits import mouse, fresh

D = 40
CX = 94
SK, HAIR = '#f0b594', '#7a3f2a'


def suds(): return snow(0.7)


def foam(c, R, n, r=(0.22, 0.46), seed=1):
    rnd = random.Random(seed); m = suds()
    for i in range(n):
        a = rnd.uniform(0, TAU); q = sqrt(rnd.random()); h = sqrt(max(0, 1 - q * q)) * rnd.uniform(0.2, 1)
        ball((c[0] + cos(a) * q * R[0], c[1] + sin(a) * q * R[1], c[2] + h * R[2]), rnd.uniform(*r) * (1.1 - 0.35 * q), m, n=20, m=13)


def tub():
    en = gloss('#fbfffd', rough=0.10, coat=1.0); br = metal('#e0ac52', rough=0.22)
    o = on(92, 40); a = np.linspace(0, TAU, 72, endpoint=False); c, s = np.cos(a), np.sin(a); m = (np.abs(c) ** 2.7 + np.abs(s) ** 2.7) ** (-1 / 2.7)
    with at(o):
        R = [np.stack([c * m * A, s * m * B, np.full(72, z)], 1) for z, A, B in ((0.80, 3.6, 0.70), (0.92, 4.5, 1.02), (1.5, 5.25, 1.36), (2.5, 5.75, 1.54), (3.45, 6.05, 1.64), (3.45, 5.85, 1.48), (2.6, 5.5, 1.3))]
        loft(R, en, cap=(True, False))
        ring(np.stack([c * m * 6.02, s * m * 1.62, np.full(72, 3.52)], 1), 0.19, en, n=14, s=1, side=(0, 0, 1))
        for x in (-4.2, 4.2):
            for y in (-0.95, 0.95):
                tube([(x * 0.94, y * 0.9, 1.25), (x * 1.05, y * 1.12, 0.85), (x * 1.0, y * 1.2, 0.35), (x * 1.04, y * 1.45, 0.16)], [0.36, 0.30, 0.17, 0.22], br, n=16)
                for t in (-1, 0, 1): ball((x * 1.04 + t * 0.19, y * 1.45 - 0.16, 0.13), (0.11, 0.20, 0.13), br, n=12, m=8)
        # what he has done with the shampoo
        foam((0, 0, 3.35), (5.5, 1.15, 0.35), 90, (0.28, 0.5), seed=4)
        foam((-3.9, -0.95, 3.6), (1.5, 0.45, 0.75), 34, (0.20, 0.44), seed=5)
        foam((4.0, -0.9, 3.6), (1.35, 0.45, 0.95), 34, (0.20, 0.46), seed=6)
        foam((0.25, -1.15, 3.6), (2.5, 0.3, 0.42), 34, (0.20, 0.36), seed=7)
        for x, y, z, r in ((-5.5, -1.45, 3.2, 0.26), (-5.35, -1.55, 2.8, 0.17), (4.9, -1.6, 3.25, 0.30), (4.75, -1.68, 2.82, 0.2), (4.85, -1.68, 2.55, 0.11), (-1.9, -1.78, 3.25, 0.2)): ball((x, y, z), r, suds(), n=18, m=12)


def pipes():
    br = metal('#dca64c', rough=0.20); x = W(134, 50, 62)[0]; y = 6.3
    zt = W(0, 14.5, 52)[2]
    tube([(x, y, 0.2), (x, y, zt - 0.5), (x, y - 0.12, zt - 0.1), (x - 0.4, y - 0.4, zt)], 0.15, br, n=14, s=6)
    h = W(116, 21, 44); tube([(x - 0.4, y - 0.4, zt), (h[0] + 0.6, h[1] + 0.2, zt), (h[0] + 0.12, h[1], zt - 0.12), (h[0], h[1], h[2])], 0.15, br, n=14, s=6)
    with at(h + v3(0, 0, -0.35)):
        lathe([(0, 0.55), (0.22, 0.5), (0.30, 0.30), (0.82, 0.05), (0.86, -0.04), (0.78, -0.08), (0, -0.08)], br, n=36)
        for r, n in ((0.6, 14), (0.35, 8)):
            for i in range(n): ball((cos(i / n * TAU) * r, sin(i / n * TAU) * r, -0.09), 0.045, gloss('#3a2a20'), n=8, m=6)
    for zy, col in ((66, '#d8402f'), (76, '#3f7fc0')):
        z = W(0, zy, 62)[2]
        with at((x, y - 0.28, z), (PI / 2, 0, 0)):
            lathe([(0.12, -0.2), (0.12, 0.10), (0, 0.10)], br, n=14); hoop(0.36, 0.075, gloss(col, rough=0.2), m=26)
            for i in range(4): tube([(0, 0, 0), (cos(i * PI / 2 + 0.5) * 0.34, sin(i * PI / 2 + 0.5) * 0.34, 0)], 0.05, gloss(col, rough=0.2), n=8)
            ball((0, 0, 0.06), 0.11, br, n=12, m=8)
    for zy in (34, 88): box((x, 7.0, W(0, zy, 62)[2]), (0.4, 1.7, 0.2), br, bev=0.05)


def slipper(p, turn, k=1.0):
    pk, wh = felt('#f0a3b0'), felt('#fff3ee')
    with at(p, (0, 0, turn), k):
        ball((0, 0, 0.13), (0.52, 1.02, 0.15), felt('#c9727f'), n=28, m=12)
        def w(V):
            V = V.copy(); V[:, 2] = np.maximum(V[:, 2], -0.25); return V
        ball((0, -0.32, 0.30), (0.50, 0.70, 0.46), pk, n=28, m=18, warp=w)
        ball((0, 0.42, 0.24), (0.36, 0.42, 0.09), wh, n=20, m=10)
        for s in (-1, 1):
            tube([(0.16 * s, -0.30, 0.66), (0.22 * s, -0.16, 1.02), (0.36 * s, 0.02, 1.32), (0.52 * s, -0.04, 1.38 if s < 0 else 1.12)], [0.11, 0.16, 0.14, 0.05], pk, n=12, flat=(1, 0.5), side=(1, 0, 0))
            ball((0.17 * s, -0.86, 0.46), 0.07, gloss('#1c1016', rough=0.08), n=12, m=8)
        ball((0, -1.02, 0.34), 0.10, clay('#d9586a'), n=12, m=8)


def build():
    fresh(); shell('w-shower', 'checks', ('#5f9a94', '#eef9f1'), skirt='#4f8f8a', rep=(1.1, 1.0), ceil='#eef7ee', crown='#4f8f8a', wrough=0.25)
    y = BACK / 10
    for zy, h in ((65.5, 0.42), (70.6, 0.16)): box((0, y - 0.06, W(0, zy, BACK)[2]), (2 * SIDE, 0.12, h), gloss('#4f9a92', rough=0.2), bev=0.03)
    # a lamp that does not mind the wet
    c = W(61, 15, 58)
    with at(c):
        tube([(0, 0, 0.7), (0, 0, TOP - c[2])], 0.06, metal('#dca64c', rough=0.2), n=10); lathe([(0.0, 0.92), (0.22, 0.9), (0.40, 0.62), (0.42, 0.52), (0.0, 0.5)], metal('#dca64c', rough=0.2), n=28)
        ball((0, 0, 0), 0.78, lampglow('#ffe2b0', 1.55), n=36, m=24); bulb((0, -1.3, -0.4), '#ffd9a4', 210, 0.6)
    # the mirror. Somebody has been drawing on it
    c = W(20.5, 34.5, BACK - 1)
    with at((c[0], y - 0.12, c[2])):
        a = np.linspace(0, TAU, 56, endpoint=False); P = np.stack([np.cos(a) * 1.42, 0 * a, np.sin(a) * 1.86], 1); ring(P, 0.17, gloss('#3f8f86', rough=0.15), n=12, s=1, side=(0, 1, 0))
        P = np.stack([np.cos(a) * 1.36, 0 * a, np.sin(a) * 1.80], 1); mk(P, [tuple(range(56))], image('shower-mirror', rough=0.22, coat=0.4, bump=0.05), uv=np.stack([(P[:, 0] / 1.42 + 1) / 2, (P[:, 2] / 1.86 + 1) / 2], 1), smooth=False)
    # shelf with his things on it
    x, z = shelf(9, 45, 60, '#f7efe0', depth=1.4, brackets=True)
    p = lambda px: W(px, 60, BACK - 8)[0]
    with at((p(14), y - 0.7, z)):
        lathe([(0, 0), (0.40, 0), (0.42, 0.05), (0.42, 1.0), (0.30, 1.18), (0.16, 1.24), (0.16, 1.42), (0, 1.42)], gloss('#d8402f', rough=0.2), n=28); lathe([(0.43, 0.3), (0.43, 0.8)], paint('#fff3dc', rough=0.7), n=28)
        text('No 5', 0.34, clay('#7a2a2a'), (0, -0.44, 0.55), depth=0.012)
    with at((p(22.5), y - 0.7, z)):
        lathe([(0, 0), (0.30, 0), (0.36, 0.1), (0.38, 0.75), (0.33, 0.75), (0.30, 0.12), (0, 0.10)], gloss('#f2c14a', rough=0.2), n=28)
        for a, col in ((0.18, '#3f7fc0'), (-0.25, '#e0583a')):
            tube([(0, 0, 0.15), (a * 2.2, 0, 1.5)], 0.045, gloss(col), n=8); box((a * 2.05, -0.07, 1.42), (0.09, 0.16, 0.34), felt('#ffffff'), rot=(0, a * 1.4, 0), bev=0.02)
    with at((p(35), y - 0.75, z)):
        lathe([(0, 0.0), (0.55, 0.0), (0.80, 0.22), (0.84, 0.30), (0.76, 0.28), (0.52, 0.08), (0, 0.08)], gloss('#fff6ea', rough=0.15), n=36)
        foam((0, 0, 0.12), (0.60, 0.55, 0.22), 26, (0.10, 0.2), seed=9)
        mouse((0, 0.05, 0.02), 1.12, turn=0.30, eyes='closed', tail=0, paws=((-0.24, -0.30, 0.52), (0.24, -0.28, 0.55)), extra=lambda: foam((0, 0.02, 0.20), (0.22, 0.2, 0.40), 16, (0.10, 0.17), seed=11))
    tub(); pipes()
    # rail and curtain
    br = metal('#dca64c', rough=0.2); r0 = W(26, 9.5, 22); tube([(r0[0], 2.2, r0[2]), (SIDE, 2.2, r0[2])], 0.10, br, n=12); ball((r0[0], 2.2, r0[2]), 0.19, br)
    x0, x1 = W(147, 0, 22)[0], SIDE - 0.05; cm = cloth('#ee7f62', '#fff0dc', 'dots', k=(4.5, 9), duty=0.48, wrinkle=0.6, sheen=0.3)
    f = lambda u, v: v3(lerp(x0, x1, u) - 0.35 * (1 - v) * (1 - u) + 0.05 * sin(v * 5), 2.2 + 0.27 * sin(u * TAU * 3.6 + 0.4 + 0.5 * sin(v * 3)) * (0.55 + 0.45 * (1 - v)), lerp(0.55, r0[2] - 0.32, v))
    sheet(f, 90, 26, cm, thick=0.06)
    for i in range(7):
        q = lerp(x0 + 0.1, x1 - 0.1, i / 6)
        with at((q, 2.2, r0[2] - 0.08)): hoop(0.20, 0.035, br, m=18, axis='x', n=6)
    # mat and slippers
    q = on(29, 20); loft([[v3(q[0] + cos(a) * r * 1.5, q[1] + sin(a) * r * 0.62, h) for a in np.linspace(0, TAU, 60, endpoint=False)] for r, h in ((1.75, 0.0), (1.75, 0.10), (1.62, 0.15), (0.05, 0.15))], felt('#e8825f', fuzz=1.6), cap=(False, True))
    a = np.linspace(0, TAU, 60, endpoint=False); ring(np.stack([q[0] + np.cos(a) * 1.66 * 1.5, q[1] + np.sin(a) * 1.66 * 0.62, np.full(60, 0.15)], 1), 0.10, yarn('#fff0dc', twist=5), s=1, side=(0, 0, 1))
    slipper(on(22.5, 15, 0.14), 0.62, 1.02); slipper(on(36.5, 21, 0.14), 0.95, 1.02)
    key(0.85, side=-1, fill=0.9); soft((-3, -9, 9.5), (1, 4, 7.4), 3, '#ffe9d0', 380)


def hat(q, kind):
    """What the lather has been made into. In head units."""
    m = suds(); b = lambda x, y, z, r: ball((x, y, z), r, m, n=24, m=16)
    for x, y, z, r in ((-0.78, -0.08, 0.60, 0.38), (-0.30, -0.36, 0.86, 0.42), (0.28, -0.38, 0.88, 0.43), (0.78, -0.08, 0.58, 0.38), (0, 0.35, 0.75, 0.6), (-0.6, 0.4, 0.5, 0.45), (0.6, 0.4, 0.5, 0.45), (-0.95, 0.05, 0.28, 0.24), (0.95, 0.05, 0.26, 0.22)): b(x, y, z, r)
    if kind == 'turban':
        for x, y, z, r in ((0.05, -0.1, 1.30, 0.44), (-0.44, 0.0, 1.16, 0.38), (0.52, 0.0, 1.14, 0.36), (0.18, 0.05, 1.66, 0.26), (0.30, 0.0, 1.86, 0.13)): b(x, y, z, r)
    elif kind in ('mess', 'mess2'):
        s = 1 if kind == 'mess' else -1
        for x, y, z, r in ((0.1 * s, -0.1, 1.28, 0.46), (-0.55 * s, 0, 1.2, 0.42), (0.6 * s, 0, 1.06, 0.40), (0.5 * s, -0.1, 1.55, 0.26), (-0.2 * s, 0, 1.70, 0.30), (-0.95 * s, 0, 0.95, 0.24), (1.02 * s, 0, 1.30, 0.17), (-0.72 * s, -0.1, 1.72, 0.15), (0.05 * s, 0, 2.06, 0.13)): b(x, y, z, r)
    else:
        # the crown of a very clean king
        for i in range(-2, 3):
            a = i * 0.42; L = (1.75, 1.42, 1.05)[abs(i)]; u = v3(sin(a), 0, cos(a)); o = u * 0.88 + v3(0, -0.02, 0.02)
            P = [o, o + u * L * 0.35, o + u * L * 0.7, o + u * L + v3(0.10 * (1 if i >= 0 else -1), 0, 0)]
            tube(P, [0.36 - 0.03 * abs(i), 0.30, 0.18, 0.05], m, n=18, s=5)
            b(*(o + u * 0.15 + v3(0.10, -0.20, 0)), 0.22); b(*(o + u * L * 0.42 + v3(-0.12, -0.12, 0)), 0.16)


def duck(beak=0.0, nod=0.0, crown=False):
    ye, og = gloss('#ffd02e', rough=0.22, coat=0.5, sss=0.1), gloss('#f0802c', rough=0.25); o = W(57, 79.5, 30)
    with at(o, (0, 0, 0.42), 0.98):
        def w(V):
            V = V.copy(); t = np.clip(-V[:, 0], 0, 1); V[:, 2] += 0.55 * t ** 2.2; V[:, 1] *= 1 - 0.55 * t ** 2; return V
        ball((0, 0, 0.18), (0.92, 0.60, 0.50), ye, warp=w)
        for s in (-1, 1): ball((-0.18, 0.52 * s, 0.30), (0.46, 0.14, 0.27), ye, rot=(0, -0.25, 0))
        with at((0.42, 0, 0.98 + 0.05 * beak), (0, -nod - 0.18 * beak, 0)):
            ball((0, 0, 0), 0.52, ye)
            for s in (-1, 1): ball((0.27, 0.36 * s, 0.12), 0.115, gloss('#ffffff'), n=16, m=12); ball((0.315, 0.43 * s, 0.13), 0.075, gloss('#1a1020', rough=0.05), n=14, m=10)
            with at((0.42, 0, -0.06), (0, -0.40 * beak, 0)): ball((0.22, 0, 0.03), (0.34, 0.27, 0.085), og, n=22, m=12)
            with at((0.42, 0, -0.08), (0, 0.62 * beak + 0.05, 0)): ball((0.18, 0, -0.04), (0.29, 0.23, 0.07), og, n=22, m=12)
            if beak > 0.3: ball((0.40, 0, -0.08), (0.12, 0.17, 0.09), clay('#8a2030'), n=14, m=10)
            if crown:
                for i in range(-2, 3):
                    a = i * 0.42; u = v3(sin(a), 0, cos(a)); L = (0.80, 0.62, 0.45)[abs(i)]; tube([u * 0.42, u * (0.42 + L * 0.6), u * (0.42 + L)], [0.17, 0.12, 0.03], suds(), n=12, s=4)
                foam((0, 0, 0.34), (0.34, 0.3, 0.16), 12, (0.12, 0.2), seed=3)


def act(sw=0.0, sing=0.0, mode='rest', beak=0.0, nod=0.0, crown=False):
    duck(beak, nod, crown)
    skn = clay(SK, scale=0.9); o = on(CX, D); up = 0.10 * sing
    with at(o):
        T = Trunk([(0, 0.05, 2.7), (0, 0, 3.7), (0.10 * sw, 0.03, 4.8 + up), (0.22 * sw, 0.10, 5.85 + up), (0.28 * sw, 0.10, 6.4 + up)], [1.75, 2.02, 1.86, 1.50, 0.74], skn, flat=(1.0, 0.80))
        # an old sailor's heart, and what is left on him of the soap
        T.patch(-45, -21, 0.56, 0.79, image('shower-tattoo', alpha=True, rough=0.5, bump=0.1), up=0.018, thick=0)
        for a, v, r in ((-66, 0.84, 0.24), (-56, 0.90, 0.17), (62, 0.83, 0.20), (-8, 0.42, 0.15), (-14, 0.38, 0.10)): p = T.pt(rad(a), v, r * 0.2); ball(p, r, suds(), n=18, m=12)
        hx = 0.36 * sw; h0 = v3(hx, -0.22, 7.66 + up)
        rot = {'rest': (0.02, -0.10 + 0.08 * sw, -0.10), 'lather': (0.20, 0.10 * sw, 0), 'tada': (-0.10, -0.06, 0.0)}[mode]
        if sing: rot = (-0.10 - 0.20 * sing, 0.13 * sw, 0.14 * sw)
        head(h0, 1.34, SK, rot=rot, sk=Skull(jaw=0.05, cheek=0.13), eyes={'rest': 'closed', 'lather': 'flat', 'tada': 'happy'}[mode], brow={'rest': (-0.25 - 0.5 * sing, 0.02 + 0.14 * sing), 'lather': (0.55, -0.04), 'tada': (-0.3, 0.16)}[mode], browc=HAIR, browr=0.075,
             mouth='sing' if sing else {'rest': 'smile', 'lather': 'frown', 'tada': 'laugh'}[mode], gape=1.75 * sing if sing else 1.0, mw=0.30, mz=-0.60 - 0.02 * sing, nose=(0.24, 0.28, 0.22), nz=-0.08, blush=0.85, shadow='#d99a84', neck=0.1,
             hair=lambda q: moustache(q, HAIR, w=0.62, drop=0.05 + 0.05 * sing, z=-0.29, r=0.10, curl=0.16), extra=lambda q: hat(q, {'rest': 'turban', 'tada': 'crown'}.get(mode, 'mess' if sw > 0 else 'mess2')))
        ar = dict(l=(1.95, 1.8), r=(0.62, 0.54, 0.40), s=0.70)
        sL, sR = v3(-1.46 + 0.22 * sw, 0.05, 5.85 + up), v3(1.46 + 0.22 * sw, 0.05, 5.85 + up)
        if mode == 'lather':
            for s, sh in ((-1, sL), (1, sR)): arm(sh, h0 + v3(1.25 * s, -0.25, 1.15 + 0.30 * s * sw), (1.0 * s, -0.2, -0.1), skn, SK, d=(-0.55 * s, -0.15, 0.8), palm=(-s, 0, -0.3), curl=0.45, side=-s, thumb=0.6, **ar)
        elif mode == 'tada':
            # the left one goes right up, clear of the duck and its crown
            for s, sh, to in ((-1, sL, v3(-4.1, -1.0, 8.5)), (1, sR, v3(3.15, -0.7, 7.45))): arm(sh, to, (0.3 * s, -0.2, -1), skn, SK, d=(0.45 * s, -0.25, 0.9), palm=(0, -1, 0.1), curl=0.08, side=-s, thumb=0.1, spread=1.6, **ar)
        else:
            # the brush is the microphone
            b = v3(hx + 0.70, -1.85, 5.12 + up - 0.12 * sing); B = basis(b, (-0.26, -0.10, 1), (0, 1, 0)); wd = wood('#c98f4a')
            with at(m=B):
                tube([(0, 0, -1.5), (0, 0, -0.4), (0, 0, 0.5)], [0.15, 0.13, 0.15], wd, n=14); ball((0, 0.05, 0.82), (0.50, 0.19, 0.60), wd)
                for i in range(5):
                    for j in range(6):
                        x, z = (i - 2) * 0.17, 0.40 + j * 0.17
                        if (x / 0.46) ** 2 + ((z - 0.82) / 0.54) ** 2 < 1: tube([(x, -0.10, z), (x * 1.1, -0.42, z)], 0.045, paint('#fff3da'), n=5, s=1)
            e, w = arm(sR, b + v3(0.62, 0.28, -0.42), (1.0, 0.1, -0.6), skn, SK, d=(-0.86, -0.42, 0.28), palm=(-0.3, 0.75, 0.1), curl=0.86, side=1, thumb=0.9, **ar)
            if sing: arm(sL, v3(-3.05 - 0.95 * sing, -1.0, 6.75 + 1.35 * sing + 0.20 * sw), (-0.9, 0.3, -0.30), skn, SK, d=(-0.75, -0.3, 0.45 + 0.3 * sing), palm=(0.1, -0.7, 0.8), curl=(0.25, 0.15, 0.1, 0.1), side=1, thumb=0.1, spread=1.4, **ar)
            else: arm(sL, h0 + v3(-1.28, -0.2, 0.92 + 0.12 * sw), (-1.0, -0.2, 0.1), skn, SK, d=(0.62, -0.1, 0.75), palm=(1, 0, -0.4), curl=0.45, side=1, thumb=0.5, **ar)


LAYERS = {
    # breathing between lines, a small note, a big note (swaying left and right); two of scrubbing, and the result
    'man': [dict(sw=-1), dict(sw=1), dict(sw=-1.4, sing=0.45), dict(sw=1.4, sing=0.45), dict(sw=-1.7, sing=1.0), dict(sw=1.7, sing=1.0), dict(mode='lather', sw=-1), dict(mode='lather', sw=1), dict(mode='tada')],
    'duck': [dict(beak=1.0), dict(nod=0.25), dict(crown=True, beak=0.7)],
}
CUT = {'man': (30, 8, 148, 102), 'duck': (46, 57, 71, 85)}
