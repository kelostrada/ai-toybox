"""Oriane Duval. Dinner for eight. Nobody came, so there were glasses."""
from props import *
from _c_bits import mouse, flame, fresh

D = 47
ZT = 3.30          # the table top
SK, HAIR, DRESS = '#dca07a', '#e9e1d6', '#1f7076'
XS = (19, 36, 52, 66, 102, 116, 132, 149); LV = (0.35, 0.60, 0.85, 0.45, 0.68, 0.92, 0.55, 0.30); GD = 29
PLAY = (1, 2, 5, 6)   # the ones she plays
OUT = [(0.0, 0.0), (0.50, 0.0), (0.52, 0.04), (0.12, 0.10), (0.060, 0.22), (0.055, 0.85), (0.13, 0.98), (0.42, 1.18), (0.60, 1.55), (0.62, 1.95), (0.54, 2.34)]


def goblet(p, level, rot=(0, 0, 0), k=1.0):
    with at(p, rot, k):
        inn = [(0.505, 2.34), (0.585, 1.95), (0.565, 1.57), (0.39, 1.23), (0.08, 1.08), (0.0, 1.07)]
        lathe(OUT + inn, glass('#fff8fc', rough=0.0, ior=1.18), n=44)
        z = lerp(1.18, 2.15, level); q = [(0.0, 1.10)]
        for r, h in ((0.07, 1.11), (0.37, 1.25), (0.545, 1.58), (0.565, 1.95), (0.50, 2.3)):
            if h < z: q.append((r, h))
        r = float(np.interp(z, [1.11, 1.25, 1.58, 1.95, 2.3], [0.07, 0.37, 0.545, 0.565, 0.50])); q += [(r, z), (0.0, z)]
        lathe(q, glass('#ff4f93', rough=0.0, ior=1.33), n=40)
        lathe([(rr * 0.93, zz + (0.03 if i == 0 else -0.02 * (i > len(q) - 3))) for i, (rr, zz) in enumerate(q)], lampglow('#e0306f', 0.42), n=32)


def gpos(i): return W(XS[i], 84, GD) * v3(1, 1, 0) + v3(0, 0, ZT)


def chairs():
    wd, pl = wood('#4a2430'), felt('#9a4a86', scale=0.8, sheen=0.9)
    for x, d in ((21, 60), (45, 63), (123, 63), (147, 60)):
        with at(on(x, d)):
            slab([(-1.15, 2.6), (-1.2, 5.1), (-0.95, 6.1), (0, 6.65), (0.95, 6.1), (1.2, 5.1), (1.15, 2.6)], 0.30, wd, bev=0.10, s=5); slab([(-0.86, 3.0), (-0.9, 5.1), (-0.68, 5.85), (0, 6.25), (0.68, 5.85), (0.9, 5.1), (0.86, 3.0)], 0.2, pl, bev=0.09, y=-0.12, s=5)
            for q, z in ((0, 5.4), (-0.42, 4.7), (0.42, 4.7), (0, 4.1)): ball((q, -0.13, z), (0.075, 0.05, 0.075), felt('#5f2450'), n=12, m=8)
            ball((0, 0.12, 6.78), 0.2, wd)


def table():
    cl = cloth('#fffaf4', wrinkle=0.7, sheen=0.3); X = 8.55
    box((0, 2.95, ZT - 0.10), (2 * X, 2.35, 0.20), cl, bev=0.09)
    def f(u, v):
        x = lerp(-X - 0.1, X + 0.1, u); w = 1 - v; fold = sin(u * TAU * 11 + 0.8 * sin(u * 9)) * (0.05 + 0.20 * w)
        return v3(x + 0.10 * w * sin(u * TAU * 11 + 1.2), 1.72 - 0.10 * w - fold * 0.9, lerp(1.02 - 0.17 * abs(sin(u * TAU * 11)), ZT - 0.03, v))
    sheet(f, 330, 16, cl, thick=0.05)
    for v, c, r in ((0.13, '#d9a05a', 0.035), (0.21, '#c86a9a', 0.028)): tube([f(u, v) - v3(0, 0.05, 0) for u in np.linspace(0, 1, 260)], r, yarn(c, twist=9), n=6, s=1)
    # somebody wrote the cards
    for x, s, t in ((27.5, 'Bela', -0.10), (44, 'Ida', 0.06), (59.5, 'Lou', 0.10), (109, 'You', -0.05), (124, 'Pia', 0.08), (140.5, 'Wren', -0.08)):
        p = W(x, 84, 21) * v3(1, 1, 0) + v3(0, 0, ZT)
        with at(p, (0, 0, t)):
            for q in (-1, 1):
                with at((0, 0, 0.42), (-0.42 * q, 0, 0)): box((0, 0, -0.21), (0.86, 0.025, 0.44), paint('#fffdf6', rough=0.8), bev=0.01)
            with at((0, 0, 0.42), (-0.42, 0, 0)): card((0, -0.020, -0.212), 0.84, 0.42, image('glasses-' + s.lower(), rough=0.8, bump=0.1))
    br = metal('#e6b650', rough=0.2)
    for x in (71.5, 96.5):
        with at(W(x, 84, 25) * v3(1, 1, 0) + v3(0, 0, ZT)):
            lathe([(0, 0), (0.46, 0), (0.48, 0.07), (0.20, 0.14), (0.10, 0.30), (0.17, 0.42), (0.09, 0.55), (0.24, 0.66), (0.26, 0.74), (0, 0.74)], br, n=32, s=2)
            lathe([(0, 0.7), (0.135, 0.7), (0.13, 1.72), (0.09, 1.78), (0, 1.75)], clay('#fff4dc', rough=0.4, sss=0.4), n=20); tube([(0.125, -0.03, 1.72), (0.15, -0.05, 1.45), (0.14, -0.05, 1.25)], [0.03, 0.045, 0.05], clay('#fff4dc', rough=0.4, sss=0.4), n=8)
            tube([(0, 0, 1.74), (0, 0, 1.88)], 0.018, clay('#2a1a1a'), n=6, s=1); flame((0, 0, 1.84), 1.15); bulb((0, -0.25, 2.25), '#ffb45a', 24, 0.15)


def chandelier():
    br = metal('#e6b650', rough=0.2); c = W(84, 13.5, 50)
    with at(c):
        lathe([(0, -0.62), (0.10, -0.58), (0.20, -0.40), (0.09, -0.22), (0.30, 0.0), (0.12, 0.28), (0.07, 0.6), (0, 0.6)], br, n=30, s=3); tube([(0, 0, 0.5), (0, 0, TOP - c[2])], 0.05, br, n=8)
        for i in range(6):
            a = i / 6 * TAU + 0.28; u = v3(cos(a), sin(a) * 0.8, 0)
            tube([u * 0.15 + v3(0, 0, -0.1), u * 0.95 + v3(0, 0, -0.48), u * 1.75 + v3(0, 0, -0.42), u * 2.15 + v3(0, 0, -0.05)], 0.065, br, n=10, s=5)
            with at(u * 2.15):
                lathe([(0, -0.08), (0.10, -0.08), (0.28, 0.05), (0.26, 0.08), (0, 0.04)], br, n=22); lathe([(0, 0.04), (0.095, 0.04), (0.09, 0.44), (0, 0.44)], clay('#fff4dc', rough=0.4, sss=0.4), n=14); flame((0, 0, 0.45), 0.72)
            tube([u * 1.75 + v3(0, 0, -0.45), u * 1.75 + v3(0, 0, -0.62)], 0.012, br, n=5, s=1); ball(u * 1.75 + v3(0, 0, -0.74), (0.075, 0.075, 0.13), glass('#ffe9f6', ior=1.4), n=12, m=8)
        bulb((0, -1.2, -0.7), '#ffc684', 210, 0.8); bulb((-1.8, 0.5, 0.3), '#ffc684', 60, 0.6); bulb((1.8, 0.5, 0.3), '#ffc684', 60, 0.6)


def build():
    fresh(); shell('w-glasses', 'planks', '#94564a', skirt='#d9977a', rep=(1.2, 1.0), ceil='#f0d6d6', crown='#e0a890')
    framed(W(28, 31, BACK), 3.25, 2.5, 'p-landscape', frame='#e0b050', mat='metal', fw=0.24); framed(W(140, 31, BACK), 3.25, 2.5, 'p-fruit', frame='#e0b050', mat='metal', fw=0.24, rot=0.03)
    chairs(); table(); chandelier()
    for i in range(8):
        if i != 5: goblet(gpos(i) + v3(0, (0.25 if i in (0, 3, 4, 7) else 0), 0), LV[i])
    # one guest did come
    def bib(): sheet(lambda u, v: v3((u - 0.5) * lerp(0.62, 0.30, v), -0.34 - 0.10 * cos((u - 0.5) * PI) + 0.10 * v, 0.16 + 0.46 * v), 10, 8, cloth('#ffffff', '#e0506a', 'check', (3, 3)), thick=0.02)
    p = W(84, 84, 20) * v3(1, 1, 0) + v3(0, 0, ZT); mouse(p, 1.0, turn=0.12, body=bib, paws=((-0.13, -0.50, 0.46), (0.13, -0.50, 0.46)), eyes='happy')
    with at(p + v3(0.06, -0.55, 0.38)): lathe([(0, 0), (0.10, 0), (0.15, 0.22), (0.13, 0.22), (0.09, 0.03), (0, 0.03)], metal('#e6b650', rough=0.2), n=20); lathe([(0, 0.17), (0.125, 0.17)], lampglow('#e0306f', 0.4), n=16)
    key(0.78, side=-1, warm='#ffe8cc', cool='#c08aff', fill=0.75, top=0.8); soft((-1.5, -7, 9.5), (0, 4.6, 7.4), 3.0, '#ffe9d4', 460); soft((0, -10, 2.6), (0, 1.5, 0), (18, 1.5), '#ffd8b4', 420)


def fingertip(tip, d, palm, s, side):
    """Where the wrist is when the first finger touches `tip`."""
    d = unit(d); y = -np.asarray(palm, float); y = unit(y - d * np.dot(y, d)); x = np.cross(y, d); return np.asarray(tip, float) - d * 1.52 * s - x * 0.34 * s * side + y * 0.10 * s


def act(g=None, ph=0, mode='rest'):
    skn = clay(SK, scale=0.9); vel = felt(DRESS, scale=0.8, sheen=0.9); o = on(84, D); o0 = v3(*o)
    gx = 0 if g is None else gpos(PLAY[g])[0]; s = 0 if g is None else (-1 if gx < 0 else 1); far = abs(gx) > 4.6
    L = s * (0.85 if far else 0.42) + {'rest': 0, 'play': 0, 'sip': 0.15, 'hic': 0, 'giggle': -0.1}[mode if g is None else 'play']; up = 0.35 if mode == 'hic' else 0; q = 1 if ph else -1
    with at(o):
        T = Trunk([(0, 0.05, 2.3), (0, 0, 3.4), (0.25 * L, 0, 4.7 + up * 0.5), (0.70 * L, -0.02, 5.65 + up), (0.86 * L, 0.0, 6.2 + up)], [1.25, 1.06, 1.10, 1.02, 0.44], vel, flat=(1.0, 0.78))
        ball((0.84 * L, -0.20, 6.04 + up), (0.62, 0.52, 0.42), skn, n=32, m=20)
        for i in range(-7, 8):
            a = i * 0.21; ball(v3(0.86 * L + sin(a) * 0.72, -cos(a) * 0.62 - 0.05, 6.14 + up - 0.42 * cos(a) + 0.05), 0.105, gloss('#fff6ee', rough=0.08, coat=1.0), n=14, m=10)
        T.button(8, 0.60, 0.13, metal('#e6b650', rough=0.2))
        h0 = v3(L * 1.12, -0.16, 7.86 + up * 1.3)
        rot = {'rest': (0.10, 0.06, 0.0), 'sip': (-0.30, 0.10, 0.10), 'hic': (-0.06, -0.16, 0.0), 'giggle': (0.16, -0.18, 0.12)}[mode] if g is None else (0.16, -0.05 * s + 0.07 * q, 0.42 * s)
        head(h0, 1.16, SK, rot=rot, sk=Skull(jaw=0.20, cheek=0.07, long=1.06), eyes={'hic': 'wide', 'giggle': 'happy', 'sip': 'happy'}.get(mode, 'closed'), look=(0.1, 0.0), brow={'hic': (0, 0.20), 'giggle': (-0.35, 0.10)}.get(mode, (-0.35, 0.05)), browc='#c9bcb0', browr=0.05, mouth={'hic': 'o', 'giggle': 'grin', 'sip': 'flat'}.get(mode, 'smile'), gape=0.35, mw=0.24, mz=-0.50, lips='#cc3350',
             nose=(0.16, 0.24, 0.17), lash=True, blush=0.55 if mode in ('rest', 'sip') else 0.95, neck=0.35, hair=lambda k: (comb(k, HAIR, hl=(44, 56, 92, 126), crown=(0.15, 0.4, 1), n=56, lift=0.13), bun(k, HAIR, c=(0.05 + (0.16 if mode == 'hic' else 0), 0.12, 1.24 + (0.10 if mode == 'hic' else 0)), r=0.44), [ball((0.99 * t, 0.0, -0.36), 0.10, metal('#ffd060', rough=0.15), n=14, m=10) for t in (-1, 1)]))
        ar = dict(l=(1.85, 1.80), r=(0.42, 0.36, 0.27), s=0.50, bare=0.60); S = {t: v3(1.02 * t + 0.70 * L, 0.02, 5.62 + up) for t in (-1, 1)}
        rest = lambda t: arm(S[t], v3(1.75 * t + 0.2 * L, -1.35, 3.62), (1.0 * t, 0.3, 0.1), vel, SK, d=(-0.25 * t, -0.95, -0.12), palm=(0, 0, -1), curl=0.15, side=-t, thumb=0.2, **ar)
        if g is not None:
            tip = gpos(PLAY[g]) - o0 + v3(0.46 * q, -0.20 * q, 2.44); d = (0.50 * s, -0.42, -0.72); pm = (0, 1, -0.35)
            arm(S[s], fingertip(tip, d, pm, 0.50, -s), (0.6 * s, 0.5, 0.7), vel, SK, d=d, palm=pm, curl=(0.10, 0.75, 0.85, 0.9) if s > 0 else (0.9, 0.85, 0.75, 0.10), side=-s, thumb=0.8, **ar); rest(-s)
        elif mode == 'rest': rest(-1); rest(1)
        else:
            m = h0 + v3(0, -1.30, -0.62); hold = lambda p, tilt: ((np.array(p) + v3(0.14, 0.02, 1.05 * 0.82)), tilt)
            if mode == 'sip':
                p = m + v3(0.10, -0.62, -1.60); goblet(p, 0.72, rot=(-0.42, 0, 0), k=0.80); w = p + v3(0.72, 0.42, 0.55)
                arm(S[1], w, (1.0, 0.2, -0.5), vel, SK, d=(-0.80, -0.45, 0.35), palm=(-0.5, 0.35, 0.3), curl=0.75, side=1, thumb=0.8, **ar); rest(-1)
            else:
                p = v3(2.55, -1.10, 5.05 + up); goblet(p, 0.35, rot=(0, 0.22 if mode == 'hic' else 0.05, 0), k=0.80); w = p + v3(0.62, 0.42, 0.62)
                arm(S[1], w, (1.0, 0.2, -0.5), vel, SK, d=(-0.80, -0.45, 0.25), palm=(-0.5, 0.35, 0.3), curl=0.75, side=1, thumb=0.8, **ar)
                b = h0 + (v3(-1.55, -0.85, -1.75) if mode == 'hic' else v3(-0.75, -1.38, -1.35)); arm(S[-1], b, (-1.0, 0.1, -0.5), vel, SK, d=(0.35, -0.2, 0.9) if mode == 'hic' else (0.62, -0.05, 0.78), palm=(0.3, -0.9, 0) if mode == 'hic' else (0.2, 1, 0), curl=0.08 if mode == 'hic' else 0.30, side=1 if mode == 'hic' else 1, thumb=0.1 if mode == 'hic' else 0.5, spread=1.6 if mode == 'hic' else 0.8, **ar)
    if g is not None or mode == 'rest': goblet(gpos(5), LV[5])


LAYERS = {
    # four glasses, the finger on either side of the rim; then she tastes the instrument
    'lady': [dict(g=i // 2, ph=i % 2) for i in range(8)] + [dict(mode='sip'), dict(mode='hic'), dict(mode='giggle')],
}
CUT = {'lady': (14, 10, 154, 94)}
