"""Presents and what is in them, letters that fly, and a sheep in a hot-air balloon.
Everything stands on the origin, except where it says so: a lid (its middle), a ball (its middle), a balloon (the end of its string), a kite (where the string is tied), a paper bird (its middle)."""
from wonders import *


# ---------- presents ----------

@cached
def wrap(hex, hex2, pat='dots', k=4.0, size=0.30, rough=0.42, own=0.08):
    """Wrapping paper with a printed pattern, k of them to a side."""
    n = Nodes('wrap'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]; m = lambda *a, **q: n.m1(*a, **q); fr = lambda q: m('FRACT', q)
    if pat == 'stripes': f = m('LESS_THAN', fr(m('MULTIPLY', m('ADD', x, y), k)), size)
    else:
        row = m('FLOOR', m('MULTIPLY', y, k)); a = m('SUBTRACT', fr(m('ADD', m('MULTIPLY', x, k), m('MULTIPLY', m('MODULO', row, 2), 0.5))), 0.5); b = m('SUBTRACT', fr(m('MULTIPLY', y, k)), 0.5); a, b = m('DIVIDE', a, size), m('DIVIDE', b, size); r = m('SQRT', m('ADD', m('MULTIPLY', a, a), m('MULTIPLY', b, b)))
        if pat == 'dots': f = m('LESS_THAN', r, 0.8)
        elif pat == 'hearts': b = m('ADD', b, 0.12); q = m('SUBTRACT', m('ADD', m('MULTIPLY', a, a), m('MULTIPLY', b, b)), 1.0); f = m('LESS_THAN', m('SUBTRACT', m('MULTIPLY', q, m('MULTIPLY', q, q)), m('MULTIPLY', m('MULTIPLY', a, a), m('MULTIPLY', b, m('MULTIPLY', b, b)))), 0.0)
        else: t = m('MULTIPLY', m('ABSOLUTE', m('SUBTRACT', fr(m('ADD', m('DIVIDE', m('ARCTAN2', a, b), TAU / 5), 10.0)), 0.5)), 2.0); f = m('LESS_THAN', r, m('ADD', 0.45, m('MULTIPLY', m('POWER', t, 1.4), 0.75)))
    g = n.noise(n.loc(), 2.6, 3, 0.6, 0.8); c = n.blend(f, lin(hex), lin(hex2)); c = n.blend(0.12, c, n.ramp(g, [(0.3, '#9a8a9a'), (0.65, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, spec=0.35, coat=0.25, coatr=0.3, normal=n.bump(g, 0.10, 0.40), glow=own, glowc=c); return n.m


PAPERS = {'red': (('#f2404e', '#fff4ea', 'hearts', 3.6, 0.27), '#fff3d6', ('#ffffff', '#ffd3de')), 'green': (('#3fb566', '#fff2b0', 'stars', 3.6, 0.34), '#ff5c7c', ('#ffffff', '#d5f3d8')), 'gold': (('#ffd456', '#fff8e4', 'dots', 4.6, 0.26), '#8f6fe8', ('#ffffff', '#e3d8ff'))}
PW, PH, LH, YAW = 1.80, 1.42, 0.40, 0.42


def ribbon(hex): return gloss(hex, rough=0.32, coat=0.35, bump=1.4)


def bow(m, k=1.0):
    """Four loops, a knot and two ends, standing on the bench."""
    with at((0, 0, 0), (0, 0, 0), k):
        for a, L, h in ((0.15, 1.0, 1.0), (PI + 0.25, 1.0, 1.0), (PI / 2 + 0.5, 0.74, 1.15), (-PI / 2 + 0.35, 0.80, 0.95)):
            with at((0, 0, 0.10), (0, 0, a)): tube([(0.02, 0, 0.02), (0.26, 0, 0.30 * h), (0.60 * L, 0, 0.42 * h), (0.80 * L, 0, 0.24 * h), (0.60 * L, 0, 0.05), (0.26, 0, 0.02), (0.02, 0, 0.0)], [0.10, 0.17, 0.215, 0.22, 0.20, 0.16, 0.10], m, n=12, s=6, flat=(1, 0.13), side=(0, 1, 0))
        ball((0, 0, 0.17), (0.17, 0.15, 0.14), m, n=20, m=14)
        for a in (-0.95, -2.25):
            with at((0, 0, 0.05), (0, 0, a)): tube([(0.05, 0, 0.06), (0.40, 0, 0.10), (0.78, 0.02, 0.02), (0.98, 0.03, -0.12)], [0.10, 0.15, 0.17, 0.18], m, n=12, s=6, flat=(1, 0.12), side=(0, 1, 0), caps=(1, 0.05))


def package(c, lid=False):
    p, r, _ = PAPERS[c]; pm, rm = wrap(*p), ribbon(r); w, h = (PW + 0.16, LH) if lid else (PW, PH); z = 0 if lid else h / 2
    lidm = wrap(p[0], p[1], p[2], p[3], p[4]) if not lid else wrap(p[0], p[0], 'dots', 1.0, 0.01)
    box((0, 0, z), (w, w, h), lidm, bev=0.05); [box((0, 0, z), q, rm, bev=0.02) for q in ((0.34, w + 0.05, h + 0.03), (w + 0.05, 0.34, h + 0.03))]


def lid(c):
    tidy()
    with at((0, 0, 0), (0, 0, YAW)): package(c, lid=True)
    with at((0, 0, LH / 2), (0, 0, 0.10)): bow(ribbon(PAPERS[c][1]), 0.92)


def present(c, open_=False):
    tidy(); out = {'lid': pic((0, 0, PH + LH / 2 - 0.12)), 'out': pic((0, 0, PH))}
    with at((0, 0, 0), (0, 0, YAW)):
        package(c)
        if open_: tissue(PAPERS[c][2])
    if not open_:
        with at((0, 0, PH + LH / 2 - 0.12)):
            with at((0, 0, 0), (0, 0, YAW)): package(c, lid=True)
            with at((0, 0, LH / 2), (0, 0, 0.10)): bow(ribbon(PAPERS[c][1]), 0.92)
    return out


def tissue(cols):
    """Paper points sticking out of an open box."""
    rnd = random.Random(8); w = PW / 2
    for j in range(22):
        a = j / 22 * TAU + rnd.uniform(-0.1, 0.1); q = max(abs(cos(a)), abs(sin(a))); r = (0.80 if j % 2 else 0.52) * w; o = v3(cos(a), sin(a), 0); b = v3(cos(a) / q * r, sin(a) / q * r, PH - 0.10); s = v3(-sin(a), cos(a), 0); H = rnd.uniform(0.46, 0.72) if j % 2 else rnd.uniform(0.52, 0.80); W2 = rnd.uniform(0.74, 0.96); ln = 0.24 if j % 2 else 0.04
        N = [[rnd.uniform(-1, 1) for _ in range(7)] for _ in range(7)]; f = lambda u, v: b + s * (u - 0.5) * W2 * (1 - v ** 2.6) + v3(0, 0, H * v) + o * (ln * v ** 1.8 * 1.2 + 0.06 * N[int(round(v * 6))][int(round(u * 6))] + 0.10 * cos((u - 0.5) * 9) * (1 - v)) ; sheet(f, 7, 7, tissuepaper(cols[j % 2]), thick=0.012, smooth=False)


@cached
def tissuepaper(hex):
    n = Nodes('tissue'); a = n.noise(n.loc(), 8, 3, 0.7); n.set(color=lin(hex), rough=0.8, spec=0.15, glow=0.16, glowc=lin(hex), normal=n.bump(a, 0.05, 0.5)); return n.m


# ---------- the bear ----------

def teddy(wave=False):
    tidy(); q = wool('#e8a765'); parts = []; HM = Matrix.Translation(Vector((0, -0.04, 1.50))) @ Euler((0.02, 0.10 if wave else -0.05, 0.12)).to_matrix().to_4x4() @ Matrix.Scale(0.56, 4)
    parts += [ball((0, 0, 0.60), (0.54, 0.48, 0.60), q), ball((0, -0.02, 0.98), (0.40, 0.36, 0.36), q)]
    for s in (-1, 1):
        up_ = wave and s > 0; sh = v3(0.36 * s, -0.04, 1.02); e, w = (sh + v3(0.34, -0.08, 0.06), sh + v3(0.52, -0.20, 0.50)) if up_ else (sh + v3(0.26 * s, -0.10, -0.22), sh + v3(0.28 * s, -0.32, -0.46)); parts.append(tube([sh, e, w], [0.19, 0.18, 0.205 if up_ else 0.17], q, n=18, s=5))
        parts += [tube([(0.26 * s, -0.12, 0.27), (0.40 * s, -0.48, 0.25), (0.45 * s, -0.74, 0.25)], [0.27, 0.23, 0.20], q, n=20, s=5), ball((0.46 * s, -0.86, 0.29), (0.235, 0.13, 0.28), q, n=22, m=16, rot=(-0.1, 0, 0.20 * s))]
        if up_: paw_ = w
    with at(m=HM):
        parts += [ball((0, 0, 0), (1.02, 0.94, 0.92), q, n=36, m=26)]
        for s in (-1, 1): parts.append(ball((0.78 * s, 0.04, 0.72), (0.36, 0.20, 0.36), q, n=22, m=16))
    hide = fuse(parts, wool(painted=True, deep=0.25), voxel=0.04, smooth=5); Hh = Hide(hide); hl = lambda f: (lambda P: f(local(P, HM))); dye(hide, tint('#e8a765', *[(hl(lambda P, s=s: 0.7 * blob((0.66 * s, -0.66, -0.26), (0.26, 0.3, 0.20))(P)), '#ff8f7a') for s in (-1, 1)]))
    I = np.array(HM.inverted()); hh = lambda p: p @ I[:3, :3].T + I[:3, 3]
    def keep(p):
        h = hh(p); e = (h[:, 1] < 0) & ((h[:, 0] / 0.44) ** 2 + ((h[:, 2] + 0.24) / 0.36) ** 2 < 1)
        for s in (-1, 1): e |= (((p[:, 0] - 0.465 * s) / 0.185) ** 2 + ((p[:, 2] - 0.29) / 0.225) ** 2 < 1) & (p[:, 1] < -0.80)
        return ~e
    fur(hide, 15000, 0.036, r=0.0085, mat=fluff('#f3b878', dark='#a8683a', root=0.45, vary=0.35), loop=0.030, wild=0.35, m=7, seed=3, keep=keep)
    cr = wool('#ffeccf', scale=1.6, deep=0.2, own=0.14)
    for s in (-1, 1): Hh.patch((0.465 * s, -0.9, 0.29), lambda a: (0.155 * sin(a), 0.195 * cos(a)), cr, up=0.012, thick=0.03, sew=yarn('#c07a4a'), every=14, sr=0.010)
    ink = clay('#3a2228', rough=0.4, sss=0, lumps=0.3)
    with at(m=HM):
        m = Hide(ball((0, -0.86, -0.26), (0.42, 0.32, 0.33), cr, n=28, m=18))
        for s in (-1, 1):
            p = Hh.hit((0.37 * s, -3, 0.16))[0]; ball(p, (0.125, 0.08, 0.14), gloss('#1a1018', rough=0.05, coat=1.0), n=20, m=14); ball(p + v3(-0.04, -0.075, 0.05), 0.036, lampglow('#ffffff', 2.4), n=10, m=8); Hh.line([(s * lerp(0.24, 0.52, u), -3, 0.43 + 0.06 * (1 - (2 * u - 1) ** 2)) for u in np.linspace(0, 1, 4)], [0.02, 0.04, 0.02], yarn('#a8683a'), up=0.05)
            Hh.patch((0.79 * s, -0.2, 0.72), lambda a: (0.20 * sin(a), 0.21 * cos(a)), wool('#ffcfae'), up=0.02, thick=0.03, n=24)
        ball((0, -1.17, -0.13), (0.15, 0.09, 0.11), clay('#4a2a30', rough=0.4), n=20, m=14); m.line([(0, -3, -0.2), (0, -3, -0.36)], 0.022, ink, up=0.01); w, b, z = (0.24, 0.12, -0.44) if wave else (0.17, 0.07, -0.40); m.line([(u * w, -3, z + b * u * u) for u in np.linspace(-1, 1, 9)], [0.015, 0.028, 0.030, 0.028, 0.015], ink, up=0.012)
    if wave: Hh.patch(paw_ + v3(0, -0.2, 0.05), lambda a: (0.105 * sin(a), 0.12 * cos(a)), cr, up=0.02, thick=0.03, n=24)
    # a bow tie and a darned place
    with at((0, -0.44, 1.09), (0.15, 0, 0), 0.42):
        rm = cloth('#ff4f64', '#fff3e0', 'dots', (5, 5), rough=0.6, duty=0.5)
        for s in (-1, 1): tube([(0.05 * s, 0, 0), (0.40 * s, -0.02, 0.03), (0.72 * s, 0, 0.05)], [0.12, 0.27, 0.34], rm, n=18, s=5, flat=(1, 0.42), side=(0, 0, 1))
        ball((0, -0.06, 0), (0.16, 0.13, 0.17), rm, n=18, m=12)
    Hh.patch((-0.17, -0.45, 0.74), lambda a: (0.15 * (abs(cos(a)) ** 0.5) * (1 if cos(a) > 0 else -1), 0.13 * (abs(sin(a)) ** 0.5) * (1 if sin(a) > 0 else -1)), wool('#86d0f2', scale=1.6, deep=0.2), up=0.045, thick=0.02, sew=yarn('#fff6e6'), every=12, sr=0.010)


# ---------- jack in the box ----------

def jack(i=0):
    tidy()
    with at((0, 0, 0), (0, 0, 0), 0.88): jackbox(i)


def jackbox(i):
    W1, H1 = 1.16, 1.06; side, edge = gloss('#38b0b8', rough=0.35, coat=0.3), gloss('#ffd24a', rough=0.35, coat=0.3)
    with at((0, 0, 0), (0, 0, 0.36)):
        t = 0.09
        for x, y, a, b in ((0, -W1 / 2 + t / 2, W1, t), (0, W1 / 2 - t / 2, W1, t), (-W1 / 2 + t / 2, 0, t, W1), (W1 / 2 - t / 2, 0, t, W1)): box((x, y, H1 / 2), (a, b, H1), side, bev=0.02)
        box((0, 0, 0.05), (W1 - 0.05, W1 - 0.05, 0.1), side); card((0, 0, 0.2), 0.1, 0.1, side)
        for z in (0.05, H1 - 0.05):
            for x, y, a, b in ((0, -W1 / 2, W1 + 0.08, 0.06), (0, W1 / 2, W1 + 0.08, 0.06), (-W1 / 2, 0, 0.06, W1 + 0.08), (W1 / 2, 0, 0.06, W1 + 0.08)): box((x, y, z), (a, b, 0.11), edge, bev=0.02)
        for x in (-1, 1): box((x * W1 / 2, -W1 / 2, H1 / 2), (0.11, 0.11, H1), edge, bev=0.03)
        box((W1 / 2, W1 / 2, H1 / 2), (0.11, 0.11, H1), edge, bev=0.03)
        with at((0, -W1 / 2 - 0.005, H1 / 2)): slab([star5(0.34, 0.5)(a) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.05, gloss('#ff5c74', rough=0.3), bev=0.02, y=-0.04)
        with at((W1 / 2 + 0.005, 0, H1 / 2), (0, 0, PI / 2)): slab([heart(0.30)(a) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.05, gloss('#ff5c74', rough=0.3), bev=0.02, y=-0.04)
        # crank
        with at((W1 / 2, -0.30, 0.34)): st = metal('#f0ece4', rough=0.25); r = i * 2.1 + 0.6; e = v3(0.17, cos(r) * 0.20, sin(r) * 0.20); tube([(0, 0, 0), (0.17, 0, 0), e], 0.03, st, n=8, s=2); tube([e, e + v3(0.17, 0, 0)], 0.05, gloss('#ff5c74', rough=0.3), n=12, s=1)
        # lid
        op = (0.0, 0.86, 1.95)[i]
        with at((0, W1 / 2, H1), (-op, 0, 0)): box((0, -W1 / 2, 0.06), (W1 + 0.10, W1 + 0.10, 0.13), side, bev=0.03); box((0, -W1 / 2, 0.125), (W1 * 0.62, W1 * 0.62, 0.04), edge, bev=0.015)
    if i == 0: return
    skn = '#f7c7a0'
    if i == 2:
        t = np.linspace(0, 1, 150); wv = 0.10 * np.sin(t * PI); tube(np.stack([np.cos(t * TAU * 6) * (0.30 - 0.05 * t) + wv, np.sin(t * TAU * 6) * (0.30 - 0.05 * t), 0.35 + t * 1.12], 1), 0.036, metal('#dfe6f4', rough=0.2), n=8, raw=True)
        with at((0.02, 0, H1 + 0.42)):       # coat, ruff and arms
            lathe([(0.0, -0.04), (0.34, 0.0), (0.37, 0.05), (0.27, 0.22), (0.17, 0.36), (0.0, 0.37)], cloth('#ff5c74', '#ffd24a', 'stripes', (8, 1), wrinkle=0.6), n=48, s=3)
            for s in (-1, 1): tube([(0.17 * s, -0.02, 0.24), (0.42 * s, -0.10, 0.20), (0.66 * s, -0.16, 0.46)], [0.10, 0.10, 0.085], cloth('#38b0b8', '#ffffff', 'hoops', (1, 4.5), wrinkle=0.5), n=14, s=5); ball((0.69 * s, -0.18, 0.53), 0.115, wool('#fffaf0', scale=2), n=16, m=12); tube([(0.66 * s, -0.18, 0.56), (0.57 * s, -0.20, 0.64)], [0.05, 0.04], wool('#fffaf0', scale=2), n=8, s=2)
            f = lambda u, v: v3(cos(u * TAU) * (0.14 + 0.24 * v), sin(u * TAU) * (0.14 + 0.24 * v), 0.37 + 0.045 * sin(u * TAU * 11) * v - 0.05 * v * v); sheet(f, 132, 6, cloth('#fffaf0', wrinkle=0.3), thick=0.025, closed=True)
    def cap(sk):
        for (P, c) in (([(-0.28, 0.02, 0.62), (-0.70, 0.02, 1.02), (-1.22, -0.02, 0.98), (-1.52, -0.06, 0.62)], '#ff5c74'), ([(0.28, 0.02, 0.62), (0.70, 0.02, 1.02), (1.22, -0.02, 0.98), (1.52, -0.06, 0.62)], '#4aa8e8'), ([(0, 0.12, 0.62), (0.02, 0.18, 1.20), (0.10, 0.02, 1.62), (0.22, -0.28, 1.78)], '#ffd24a')):
            tube(P, [0.66, 0.44, 0.26, 0.10], wool(c, deep=0.22), n=22, s=7); e = v3(*P[-1]); d = unit(v3(*P[-1]) - v3(*P[-2])); bell(e + d * 0.08, 0.17, gold(), dirn=-d)
        with at((0, 0.03, 0.24), (-0.18, 0, 0)): lathe([(0.98, -0.10), (1.10, -0.09), (1.14, 0.03), (1.08, 0.16), (0.96, 0.18)], wool('#fffaf0', scale=1.6), n=48, s=3)
    if i == 1:
        # hat, eyes, and four fingers over the edge
        head((0, -0.02, H1 + 0.09), 0.40, skn, rot=(0.02, 0.06, 0.16), eyes='wide', look=(0.3, 0.05), size=0.27, gap=0.36, ez=0.05, nose=0.0001, mouth='smile', extra=cap, ears=False)
        for x in (-0.36, -0.24, 0.26, 0.38): c = Matrix.Rotation(0.36, 4, 'Z') @ Vector((x, -W1 / 2, H1)); tube([(c[0], c[1] + 0.06, H1 + 0.05), (c[0], c[1] - 0.05, H1 + 0.055), (c[0], c[1] - 0.075, H1 - 0.06)], 0.056, wool('#fffaf0', scale=2), n=10, s=3)
    else: head((0.05, -0.03, H1 + 1.20), 0.42, skn, rot=(-0.05, 0.13, 0.10), eyes='open', look=(0, 0), lid=30, size=0.25, gap=0.34, ez=0.12, nose=(0.17, 0.19, 0.16), nosec='#ff6a5a', nz=-0.12, mouth='laugh', mw=0.42, mz=-0.36, gape=1.0, blush=1.0, extra=cap)


# ---------- the dancer on the music box ----------

@cached
def tulle(hex, a=0.72):
    n = Nodes('tulle'); L = n.loc(); w = n.noise(L, 60, 2, 0.6); n.set(color=lin(hex), rough=0.8, sheen=0.4, sheenc=lin(hex), spec=0.1, alpha=n.m1('ADD', a - 0.2, n.m1('MULTIPLY', w, 0.4)), glow=0.10, glowc=lin(hex)); return n.m


def dancer(i=0):
    tidy(); sk = '#b47350'; fl = clay(sk, scale=1.5); pk = cloth('#ff8fb8', wrinkle=0.4, rough=0.5)
    # the box: enamel, a band of gold hearts, a key
    lathe([(0, 0), (0.66, 0.0), (0.68, 0.05), (0.64, 0.09), (0.60, 0.11), (0.60, 0.38), (0.64, 0.41), (0.67, 0.45), (0.65, 0.50), (0, 0.50)], gloss('#a98af0', rough=0.22, coat=0.7), n=56, s=2)
    for z in (0.055, 0.455): lathe([(0.655, z - 0.03), (0.70, z - 0.015), (0.70, z + 0.015), (0.655, z + 0.03)], gold(), n=56)
    lathe([(0, 0.505), (0.54, 0.505), (0.54, 0.515), (0, 0.52)], gloss('#dff0ff', rough=0.08), n=44)
    for j in range(9):
        a = -PI / 2 + (j - 4) * 0.42
        with at((cos(a) * 0.605, sin(a) * 0.605, 0.25), (0, 0, a + PI / 2)): slab([heart(0.085)(b) for b in np.linspace(0, TAU, 24, endpoint=False)], 0.03, gold(), bev=0.01, y=-0.02)
    with at((0.66, -0.10, 0.25), (i * PI / 4 + 0.3, 0, 0)): tube([(-0.05, 0, 0), (0.12, 0, 0)], 0.03, gold(), n=8, s=1); [tube([(0.14, 0, 0), (0.17, 0.09 * s, 0.03), (0.17, 0.12 * s, 0), (0.17, 0.09 * s, -0.03), (0.14, 0, 0)], 0.028, gold(), n=8, s=3) for s in (-1, 1)]
    with at((0, 0, 0.52), (0, 0, i * PI / 2)):
        # one leg on its toe, one with the toe at the knee
        tube([(0, 0, 0.02), (0, 0, 0.12), (0, 0.01, 0.38), (0.0, 0.01, 0.62), (0.03, 0, 0.84)], [0.035, 0.058, 0.066, 0.075, 0.105], fl, n=16, s=5); tube([(0, 0, 0.0), (0, 0, 0.06), (0, -0.01, 0.14)], [0.038, 0.06, 0.062], pk, n=14, s=4)
        k = v3(-0.36, -0.12, 0.62); f = v3(-0.045, -0.06, 0.42); tube([(-0.05, 0, 0.84), k * 0.55 + v3(-0.02, 0, 0.36), k, lerp(k, f, 0.5), f], [0.105, 0.09, 0.07, 0.062, 0.048], fl, n=16, s=5); tube([lerp(k, f, 0.75), f, f + v3(0.03, 0.0, -0.08)], [0.058, 0.055, 0.03], pk, n=12, s=4)
        for a in (0.35, 1.25): tube([(cos(q) * 0.074, sin(q) * 0.074, 0.12 + a * 0.10 + 0.02 * sin(q)) for q in np.linspace(0, TAU, 14)], 0.011, pk, n=6, s=1)
        # tutu
        for j, (r, z, c) in enumerate(((0.58, 0.86, '#ffb3d1'), (0.56, 0.91, '#ffd6e6'), (0.50, 0.95, '#ff9cc2'))): sheet(lambda u, v, r=r, z=z, j=j: v3(cos(u * TAU) * lerp(0.10, r * (1 + 0.03 * sin(u * TAU * 9 + j)), v), sin(u * TAU) * lerp(0.10, r * (1 + 0.03 * sin(u * TAU * 9 + j)), v), z + 0.045 * sin(u * TAU * 15 + j * 2) * v ** 1.3 - 0.03 * v * v), 150, 7, tulle(c, 0.86), thick=0.010, closed=True)
        for j in range(16): a = j / 16 * TAU; ball((cos(a) * 0.40, sin(a) * 0.40, 0.975), 0.020, gold(), n=8, m=6)
        # bodice, arms
        tube([(0, 0, 0.88), (0, 0, 1.02), (0, 0.0, 1.16), (0, 0, 1.25)], [0.125, 0.115, 0.145, 0.12], pk, n=26, s=5, flat=(1, 0.78), side=(1, 0, 0)); tube([(0, 0, 1.24), (0, 0.0, 1.30), (0, 0, 1.40)], [0.11, 0.06, 0.055], fl, n=18, s=4)
        for s in (-1, 1): tube([(0.125 * s, 0, 1.25), (0.36 * s, -0.05, 1.42), (0.40 * s, -0.08, 1.78), (0.23 * s, -0.10, 2.02), (0.06 * s, -0.11, 2.08)], [0.052, 0.048, 0.042, 0.036, 0.024], fl, n=12, s=6); ball((0.135 * s, 0, 1.24), (0.075, 0.07, 0.055), tulle('#ffc4da', 0.95), n=14, m=10)
        for s in (-1, 1): tube([(0.02 * s, 0.10, 1.0), (0.13 * s, 0.17, 1.07), (0.15 * s, 0.17, 0.98), (0.02 * s, 0.11, 0.98)], 0.035, ribbon('#ff5f96'), n=8, s=4, flat=(1, 0.4), side=(0, 0, 1)); tube([(0.02 * s, 0.11, 0.98), (0.09 * s, 0.24, 0.90), (0.12 * s, 0.36, 0.72)], 0.032, ribbon('#ff5f96'), n=8, s=4, flat=(1, 0.3), side=(1, 0, 0))
        def hair(q):
            comb(q, '#4a2a30', hl=(46, 56, 88, 128), crown=(0, 0.3, 1.0), n=46, r=0.085, lift=0.08); bun(q, '#4a2a30', c=(0, 0.42, 1.12), r=0.40)
            tube([sum_(sin(a) * 0.93, -cos(a) * 0.93, 0.62 - 0.10 * abs(a)) for a in np.linspace(-1.2, 1.2, 13)], 0.045, gold(), n=8, s=2)
            for j, a in enumerate((-0.62, -0.31, 0, 0.31, 0.62)): b = sum_(sin(a) * 0.93, -cos(a) * 0.93, 0.62 - 0.10 * abs(a)); L = 0.34 - 0.08 * abs(j - 2); tube([b, b + v3(0, -0.02, L)], [0.055, 0.012], gold(), n=8, s=2); ball(b + v3(0, -0.02, L + 0.03), 0.05, gloss('#ff7fb0', rough=0.1), n=10, m=8)
        head((0, -0.02, 1.60), 0.255, sk, rot=(-0.04, 0.10, 0), eyes='closed', lash=True, mouth='smile', mw=0.26, mz=-0.45, nose=(0.13, 0.15, 0.12), blush=1.0, brow=(-0.2, 0.05), browc='#4a2a30', lips='#ff6f8f', hair=hair)


def sum_(x, y, z): return v3(x, y, z)


# ---------- tin and wood ----------

def robot(i=0):
    """Wound up; waddles to the right."""
    tidy(); s0 = -1 if i == 0 else 1; tin, tin2 = gloss('#5cc4d0', rough=0.24, coat=0.6), gloss('#fff0cc', rough=0.24, coat=0.6); red = gloss('#ff5a5a', rough=0.24, coat=0.6); st = metal('#e8edf6', rough=0.24)
    with at((0, 0, 0), (0, 0, 0.80)):
        # feet: one goes ahead, the other holds him up
        for s in (-1, 1): f = -0.24 if s == s0 else 0.20; z = 0.0 if s != s0 else 0.10; tube([(0.24 * s, f * 0.4, 0.62), (0.25 * s, f, 0.24 + z)], 0.095, st, n=14, s=1); box((0.25 * s, f - 0.06, 0.13 + z), (0.34, 0.56, 0.25), red, bev=0.08, rot=(-0.28 if s == s0 else 0, 0, 0))
        with at((0, 0, 0.55), (0.03, 0.085 * s0, 0.10 * s0)):
            box((0, 0, 0.42), (0.98, 0.68, 0.82), tin, bev=0.09); box((0, -0.345, 0.42), (0.72, 0.05, 0.56), tin2, bev=0.04)
            for x in (-0.40, 0.40):
                for z in (0.10, 0.74): ball((x, -0.35, z), 0.032, st, n=10, m=8)
            with at((-0.16, -0.38, 0.50), (PI / 2, 0, 0)): lathe([(0.17, -0.02), (0.18, 0.02), (0.15, 0.035), (0.0, 0.02)], st, n=28); lathe([(0, 0.022), (0.145, 0.022)], gloss('#ffffff'), n=24)
            tube([(-0.16, -0.415, 0.50), (-0.16 + 0.10 * cos(1.0 + i * 1.3), -0.415, 0.50 + 0.10 * sin(1.0 + i * 1.3))], [0.02, 0.008], red, n=8, s=1)
            with at((0.18, -0.38, 0.52)): slab([heart(0.115)(a) for a in np.linspace(0, TAU, 30, endpoint=False)], 0.05, lampglow('#ff5f7f', 1.0 if i else 0.55), bev=0.02, y=-0.02)
            for j, c in enumerate(('#ffd24a', '#7ed08a', '#ff8a4a')): ball((-0.20 + 0.20 * j, -0.385, 0.24), (0.055, 0.035, 0.055), gloss(c, rough=0.12), n=14, m=10)
            # arms like hoses, hands like spanners
            for s in (-1, 1):
                sw = -0.22 if s == s0 else 0.22; P = spline([(0.50 * s, 0, 0.62), (0.70 * s, -0.04, 0.50), (0.74 * s, -0.10 - sw * 0.6, 0.24), (0.72 * s, -0.20 - sw * 1.1, 0.06)], 6); tube(P, 0.062, st, n=12, raw=True); [ball(p, 0.088, tin2 if j % 2 else tin, n=14, m=8) for j, p in enumerate(P[::2])]
                with at(P[-1] + v3(0, -0.02, -0.06), (0.25, 0, 0)): tube([(0.10 * cos(a), 0, 0.10 * sin(a) - 0.06) for a in np.linspace(rad(-55), rad(235), 11)], 0.045, red, n=10, s=2)
            tube([(0, 0, 0.80), (0, 0, 0.95)], 0.16, st, n=20, s=1)
            with at((0, 0, 0.98), (0.02, -0.05 * s0, -0.06 * s0)):
                box((0, 0, 0.29), (0.80, 0.62, 0.56), tin, bev=0.12)
                for s in (-1, 1):
                    with at((0.19 * s, -0.31, 0.35), (PI / 2, 0, 0)): lathe([(0.155, -0.02), (0.165, 0.03), (0.14, 0.05), (0.13, 0.02)], st, n=28)
                    eye((0.19 * s, -0.24, 0.35), (0, -1, 0), 0.135, 'open', look=(0.35, 0), white='#fff3b0', glow=0.25, big=0.60, lidm=tin, al=22, s=s, ink=clay('#2a4a5a', sss=0), spark=1.2)
                    with at((0.42 * s, 0, 0.29), (0, PI / 2 * s, 0)): lathe([(0.0, 0.10), (0.06, 0.09), (0.13, 0.05), (0.14, 0.0), (0.0, 0.0)], red, n=20)
                box((0, -0.315, 0.115), (0.34, 0.03, 0.12), tin2, bev=0.03); [box((-0.105 + 0.07 * j, -0.335, 0.115), (0.022, 0.02, 0.085), red, bev=0.005) for j in range(4)]
                tube([(0, 0, 0.55), (0.02 * s0, 0, 0.76)], 0.022, st, n=8, s=1); ball((0.02 * s0, 0, 0.80), 0.075, lampglow('#ff6a5a', 0.9 if i else 0.4), n=16, m=12); hoop(0.07, 0.02, st, m=16)
            # the key in his back
            with at((-0.10, 0.36, 0.50), (0, i * PI / 2 + 0.5, 0)): tube([(0, 0, 0), (0, 0.20, 0)], 0.045, st, n=10, s=1); [tube([(0, 0.24, 0), (0.10 * s, 0.26, 0.09), (0.21 * s, 0.26, 0), (0.10 * s, 0.26, -0.09), (0, 0.24, 0)], 0.034, st, n=10, s=4) for s in (-1, 1)]


def train():
    """Painted wood, on a string. It goes to the right."""
    tidy(); red, blu, yel, grn = (gloss(c, rough=0.36, coat=0.25, bump=1.5) for c in ('#f4505a', '#4a9fe6', '#ffd04a', '#57bd78')); wd = wood('#d9a066', axis=0); dk = gloss('#51486e', rough=0.4)
    with at((-0.10, 0, 0), (0, 0, -0.58)):
        box((0, 0, 0.46), (2.10, 0.84, 0.20), red, bev=0.05); box((1.10, 0, 0.42), (0.12, 0.74, 0.22), dk, bev=0.04)
        with at((0.42, 0, 0.86), (0, PI / 2, 0)): lathe([(0, -0.62), (0.37, -0.62), (0.39, -0.58), (0.39, 0.54), (0.36, 0.60), (0, 0.60)], blu, n=48); [lathe([(0.392, z - 0.045), (0.412, z - 0.035), (0.412, z + 0.035), (0.392, z + 0.045)], yel, n=48) for z in (-0.42, 0.42)]
        # the face
        with at((1.045, 0, 0.86), (0, 0, PI / 2)):
            ball((0, 0.0, 0), (0.33, 0.05, 0.33), clay('#ffe2b8', rough=0.5), n=32, m=20)
            for s in (-1, 1): eye((0.125 * s, -0.01, 0.07), (0, -1, 0), 0.088, 'open', look=(0.10, 0.1), lid='#ffe2b8', s=s, big=0.66, al=30, ink=clay('#5a3a4a', sss=0)); ball((0.20 * s, -0.045, -0.09), (0.055, 0.015, 0.04), clay('#ff9a96'), n=12, m=8)
            ball((0, -0.06, -0.02), (0.05, 0.05, 0.045), clay('#ff8f6a', rough=0.45), n=16, m=12); tube([(u * 0.12, -0.052, -0.155 + 0.05 * u * u) for u in np.linspace(-1, 1, 9)], [0.008, 0.016, 0.018, 0.016, 0.008], clay('#5a2a3a', sss=0), n=8, s=1)
        # cabin
        box((-0.62, 0, 0.98), (0.80, 0.80, 0.88), yel, bev=0.05); box((-0.62, 0, 1.48), (1.02, 1.00, 0.13), red, bev=0.06)
        for y in (-0.41, 0.41): box((-0.62, y, 1.10), (0.42, 0.05, 0.38), gloss('#fff6e0', rough=0.3), bev=0.03); box((-0.62, y * 1.06, 1.10), (0.31, 0.04, 0.27), gloss('#8fd4f0', rough=0.08), bev=0.02)
        # chimney, dome, whistle; smoke of cotton wool
        with at((0.72, 0, 1.18)): lathe([(0, 0), (0.12, 0.0), (0.115, 0.22), (0.20, 0.36), (0.21, 0.42), (0.14, 0.43), (0, 0.38)], dk, n=30, s=2); [ball((0.05 * j - 0.10 * j * j * 0.5, 0, 0.46 + 0.15 * j), 0.15 - 0.018 * j, wool('#ffffff', fuzz=1.6, deep=0.10, own=0.30), n=18, m=12) for j in range(3)]
        ball((0.20, 0, 1.24), (0.15, 0.15, 0.13), gold(), n=22, m=14)
        for x in (-0.70, 0.02, 0.70):
            for y in (-0.47, 0.47):
                with at((x, y, 0.27), (PI / 2, 0, 0)): lathe([(0, -0.05), (0.25, -0.05), (0.27, -0.03), (0.27, 0.04), (0.25, 0.06), (0.17, 0.06), (0.15, 0.035), (0, 0.035)], grn, n=36); lathe([(0, 0.02), (0.075, 0.02), (0.06, 0.085), (0, 0.09)], yel, n=18)
                if y < 0: [tube([(x, y - 0.045, 0.27), (x + cos(a) * 0.17, y - 0.045, 0.27 + sin(a) * 0.17)], 0.02, yel, n=6, s=1) for a in np.linspace(0, TAU, 5, endpoint=False) + 0.3]
        tube([(-0.70, -0.56, 0.20), (0.70, -0.56, 0.20)], 0.03, dk, n=8, s=1)
        a = v3(1.17, 0, 0.42); ball(a, 0.06, gold(), n=14, m=10)
        yn = yarn('#fff3dc', twist=9); g = np.array(at.stack[-1] @ Vector(a))
    tube([g, g + v3(0.18, -0.10, -0.18), g + v3(0.50, -0.14, -0.30), g + v3(0.80, 0.10, -0.30), g + v3(1.02, 0.20, -0.18), g + v3(1.16, 0.20, 0.06)], 0.028, yn, n=8, s=7); ball(g + v3(1.17, 0.20, 0.14), 0.11, gloss('#ff7fa8', rough=0.3), n=18, m=14)


def duck():
    """For the bath. The crown is out of a cracker."""
    tidy(); q = gloss('#ffd83a', rough=0.16, coat=0.9, sss=0.15); og = gloss('#ff9632', rough=0.2, coat=0.8)
    b = fuse([ball((-0.10, 0, 0.42), (0.68, 0.52, 0.42), q, n=40, m=28), ball((0.12, 0, 0.42), (0.50, 0.50, 0.40), q, n=34, m=24), tube([(-0.50, 0, 0.50), (-0.80, 0, 0.72), (-0.92, 0, 0.92)], [0.30, 0.17, 0.05], q, n=22, s=5), ball((0.26, -0.02, 1.02), (0.42, 0.40, 0.39), q, n=40, m=28), tube([(0.20, 0, 0.55), (0.25, 0, 0.90)], [0.36, 0.31], q, n=26, s=4)], q, voxel=0.035, smooth=8); Hb = Hide(b)
    for s in (-1, 1): w = v3(-0.22, 0.50 * s, 0.50); tube([w + v3(0.30, -0.06 * s, 0.02), w + v3(0.02, 0.05 * s, 0.03), w + v3(-0.28, 0.06 * s, 0.10), w + v3(-0.46, 0.06 * s, 0.24)], [0.13, 0.20, 0.15, 0.03], q, n=20, s=6, flat=(1, 0.45), side=(0, 0, 1))
    with at((0.26, -0.02, 1.02), (0.0, 0.0, 0.88), 0.41):
        for s in (-1, 1):
            c = Hb.hit((0.42 * s * 2.4, -0.90 * 2.4, 0.22), (-0.42 * s, 0.90, 0))[0]; ball(c, (0.145, 0.10, 0.17), gloss('#1a1018', rough=0.05), n=20, m=14, rot=(0, 0, 0.42 * s)); ball(c + v3(-0.05 + 0.02 * s, -0.10, 0.07), 0.048, lampglow('#ffffff', 2.4), n=10, m=8); p = Hb.hit((0.66 * s * 2.4, -0.72 * 2.4, -0.16), (-0.66 * s, 0.72, 0))[0]; ball(p, (0.13, 0.05, 0.09), gloss('#ffab4a', rough=0.3), n=14, m=10, rot=(0, 0, 0.75 * s))
        tube([(0, -0.80, -0.02), (0, -1.10, -0.02), (0, -1.38, 0.06)], [0.30, 0.30, 0.17], og, n=22, s=5, flat=(1, 0.42), side=(1, 0, 0)); tube([(0, -0.78, -0.17), (0, -1.02, -0.22), (0, -1.20, -0.20)], [0.24, 0.22, 0.12], gloss('#f5803a', rough=0.2, coat=0.8), n=20, s=4, flat=(1, 0.35), side=(1, 0, 0))
        with at((-0.05, 0.05, 0.86), (-0.12, 0.20, 0)): f = lambda u, v: v3(cos(u * TAU) * (0.42 + 0.06 * v), sin(u * TAU) * (0.42 + 0.06 * v), v * (0.30 + 0.26 * abs(((u * 7) % 1) * 2 - 1))); sheet(f, 113, 5, gloss('#ff6fa0', rough=0.45), thick=0.03, closed=True, smooth=False)


def drum():
    tidy(); hoopm, gd = gloss('#4a9fe6', rough=0.25), gold()
    with at((0, 0, 0), (0, 0, 0.2)):
        lathe([(0.70, 0.10), (0.72, 0.12), (0.72, 0.92), (0.70, 0.94)], gloss('#ff5560', rough=0.25, coat=0.6), n=64); lathe([(0, 0.97), (0.66, 0.97), (0.70, 0.94)], clay('#fff3dc', rough=0.7), n=48, s=1); lathe([(0, 0.02), (0.68, 0.02), (0.70, 0.1)], clay('#fff3dc'), n=40)
        for z in (0.10, 0.93): lathe([(0.70, z - 0.085), (0.775, z - 0.075), (0.785, z), (0.775, z + 0.075), (0.70, z + 0.085)], hoopm, n=64); lathe([(0.785, z - 0.018), (0.80, z), (0.785, z + 0.018)], gd, n=64)
        n = 10; cd = yarn('#fff3dc', twist=9)
        for j in range(n):
            a, b = (j / n) * TAU, ((j + 0.5) / n) * TAU; c = ((j + 1) / n) * TAU; P = lambda q, z: v3(cos(q) * 0.745, sin(q) * 0.745, z)
            tube([P(a, 0.84), P((a + b) / 2, 0.51), P(b, 0.19)], 0.026, cd, n=7, s=4); tube([P(b, 0.19), P((b + c) / 2, 0.51), P(c, 0.84)], 0.026, cd, n=7, s=4); ball(P(b, 0.32), (0.05, 0.05, 0.07), gd, n=10, m=8)
        for j in range(n): a = (j + 0.5) / n * TAU; ball((cos(a) * 0.728, sin(a) * 0.728, 0.70), 0.055, gd, n=12, m=9)
        with at((0, 0, 0.99)):
            for a, b in (((-0.62, -0.42, 0.10), (0.42, 0.10, 0.07)), ((-0.30, 0.42, 0.07), (0.70, -0.34, 0.17))): tube([a, b], [0.034, 0.045], wood('#e8b57a', axis=0), n=12, s=2); ball(b, (0.085, 0.085, 0.08), wood('#e8b57a'), n=16, m=12)


def balloon(hex):
    """The origin is the end of the string."""
    tidy(); m = latex(hex); P = [(0, 0, 0), (0.07, 0, 0.30), (-0.06, 0, 0.65), (0.02, 0, 0.98)]; tube(P, 0.016, yarn('#fff8ea', twist=14), n=7, s=8); z = 1.78
    lathe([(0.0, 0.97), (0.07, 0.965), (0.085, 0.985), (0.035, 1.03), (0.05, 1.07), (0.20, 1.15), (0.42, 1.34), (0.575, 1.58), (0.625, 1.84), (0.585, 2.12), (0.45, 2.36), (0.24, 2.51), (0.0, 2.555)], m, n=64, s=5)
    ball((-0.27, -0.475, 2.12), (0.10, 0.02, 0.15), lampglow('#ffffff', 0.9), n=16, m=10, rot=(-0.42, 0.55, -0.45)); ball((-0.40, -0.43, 1.86), (0.04, 0.015, 0.06), lampglow('#ffffff', 0.8), n=12, m=8, rot=(0, 0.2, -0.7))


@cached
def latex(hex):
    n = Nodes('latex'); f = n.add('LayerWeight', {'Blend': 0.35}).outputs['Facing']; c = n.blend(n.m1('MULTIPLY', f, 0.85), lin(hex), mix(hex, '#ffffff', 0.45)); n.set(color=c, rough=0.10, coat=1.0, coatr=0.04, spec=0.5, sss=0.25, ssss=0.6, glow=0.16, glowc=c); return n.m


def kite():
    """The origin is where the string is tied. It is laughing."""
    tidy(); wd = wood('#c98f58')
    with at((0, 0, 0), (-0.15, 0.22, 0.10)):
        T, B, L, R = v3(0, 0, 1.02), v3(0, 0, -1.30), v3(-0.86, 0, 0.16), v3(0.86, 0, 0.16); C = v3(0, -0.10, 0.16)
        for a, b, m in ((T, L, cloth('#ff5a6a', '#ff8a92', 'dots', (6, 6), duty=0.5)), (T, R, cloth('#ffd04a', wrinkle=0.6)), (B, L, cloth('#4fb4ea', wrinkle=0.6)), (B, R, cloth('#5cc98a', '#8be0ac', 'dots', (6, 6), duty=0.5))):
            f = lambda u, v, a=a, b=b: lerp(C, lerp(a, b, u) * (1 - 0.05 * sin(PI * u)), v) + v3(0, -0.07 * sin(PI * v) * sin(PI * u), 0); sheet(f, 10, 10, m, thick=0.025); sg = [lerp(a, b, u) * (1 - 0.05 * sin(PI * u)) for u in np.linspace(0, 1, 9)]; tube(sg, 0.028, yarn('#fff6e6', twist=9), n=7, s=1)
        tube([T + v3(0, 0.03, 0.03), C + v3(0, 0.10, 0), B + v3(0, 0.03, -0.03)], 0.034, wd, n=10, s=4); tube([L + v3(-0.03, 0.03, 0), C + v3(0, 0.10, 0), R + v3(0.03, 0.03, 0)], 0.034, wd, n=10, s=4)
        ik = clay('#4a2a40', rough=0.4, sss=0)
        for s in (-1, 1): eye((0.21 * s, -0.115, 0.30), (0.05 * s, -1, 0.0), 0.125, 'open', look=(0.2, 0.2), lidm=wool('#ff8a92' if s < 0 else '#ffdc7a'), s=s, big=0.66, al=26, ink=ik); ball((0.36 * s, -0.10, 0.08), (0.09, 0.02, 0.06), wool('#ff9ab0', scale=2, own=0.22), n=14, m=8)
        tube([(u * 0.21, -0.19, 0.03 + 0.11 * u * u - 0.02) for u in np.linspace(-1, 1, 11)], [0.012, 0.028, 0.032, 0.028, 0.012], ik, n=8, s=2)
        K = [B, B + v3(0.16, 0, -0.26), B + v3(-0.06, 0, -0.56), B + v3(0.18, 0, -0.84), B + v3(0.02, 0, -1.10)]; tube(K, 0.020, yarn('#fff6e6', twist=9), n=7, s=8)
        for j, c in enumerate(('#ff7fa8', '#ffd04a', '#8f7ae8')):
            p = spline(K, 8)[(9, 18, 28)[j]]
            with at(p, (0, 0.5 * (-1) ** j, 0), 0.30): [tube([(0.05 * s, 0, 0), (0.36 * s, -0.02, 0.02), (0.60 * s, 0, 0.03)], [0.10, 0.22, 0.28], cloth(c, wrinkle=0.4), n=14, s=4, flat=(1, 0.35), side=(0, 0, 1)) for s in (-1, 1)]; ball((0, -0.05, 0), 0.13, cloth(c, wrinkle=0.4), n=12, m=9)


# ---------- useful presents ----------

def sock():
    """One. Nobody knows where the other one is."""
    tidy(); a, b = '#5fc4c0', '#fff6e2'
    with at((-0.10, 0, 0), (0, -0.04, -0.12)):
        across = dict(n=36, s=8, flat=(0.64, 1), side=(0, 1, 0)); hm = knitted(a, n1=24, n2=9, dark=0.34)
        tube([(-0.20, 0, 1.34), (-0.21, 0, 0.98), (-0.22, 0, 0.62), (-0.12, 0, 0.34), (0.16, 0, 0.265), (0.44, 0, 0.25)], [0.30, 0.285, 0.275, 0.30, 0.262, 0.25], knitted('#ff6f8f', '#fff6e2', n1=26, n2=9, stripe=0.36, dark=0.34), caps=(0.05, 0.3), **across)
        ball((-0.255, 0, 0.245), (0.262, 0.215, 0.235), hm, n=30, m=20, rot=(0, 0.5, 0)); tube([(0.34, 0, 0.253), (0.50, 0, 0.25), (0.64, 0, 0.225)], [0.268, 0.265, 0.205], hm, caps=(0.10, 0.9), **across)
        with at((-0.20, 0, 1.33)): loft([[v3(cos(t) * 0.325 * k, sin(t) * 0.215 * k, z) for t in np.linspace(0, TAU, 44, endpoint=False)] for k, z in ((0.80, -0.10), (1.0, -0.11), (1.06, 0.0), (1.0, 0.11), (0.86, 0.115), (0.80, 0.02))], knitted(a, n1=30, n2=8, rib=True, dark=0.3), cap=(False, False), vs=[0, 0.05, 0.16, 0.27, 0.32, 0.42]); ball((0, 0, 0), (0.27, 0.165, 0.02), felt('#c44a6c'), n=20, m=8)
        with at((-0.02, 0, 1.40), (0, 0.15, 0)): hoop(0.07, 0.022, yarn(a), m=18, axis='y')


def boot():
    """For puddles. The left one."""
    tidy(); r = gloss('#ff4c58', rough=0.14, coat=1.0); so = gloss('#fff0d0', rough=0.45)
    with at((-0.16, 0, 0), (0, 0, -0.22)):
        b = fuse([tube([(0, 0, 0.30), (0, 0, 0.70), (0.0, 0, 1.18)], [0.335, 0.33, 0.37], r, n=36, s=5, flat=(1, 0.92), side=(1, 0, 0), caps=(1, 0.05)), ball((0.04, 0, 0.30), (0.40, 0.33, 0.27), r, n=32, m=22), ball((0.48, 0, 0.27), (0.38, 0.325, 0.24), r, n=32, m=22), ball((0.28, 0, 0.36), (0.38, 0.28, 0.26), r, n=30, m=20)], r, voxel=0.03, smooth=7); H = Hide(b)
        loft([[v3(lerp(-0.37, 0.88, (cos(t) + 1) / 2) , sin(t) * (0.345 + 0.025 * cos(t)) , z) * v3(1, k, 1) for t in np.linspace(0, TAU, 48, endpoint=False)] for z, k in ((0.0, 0.94), (0.02, 1.0), (0.13, 1.0), (0.155, 0.95))], so)
        with at((0, 0, 1.17)): lathe([(0.32, -0.08), (0.385, -0.07), (0.395, 0.0), (0.385, 0.06), (0.33, 0.065), (0.30, -0.05)], so, n=44, s=2); lathe([(0, -0.02), (0.31, -0.02)], felt('#8a2a44'), n=24)
        for x, z, k in ((-0.16, 0.92, 1), (0.14, 0.98, 1), (-0.02, 0.70, 1), (-0.22, 0.50, 0.9), (0.22, 0.70, 0.9), (0.18, 0.44, 1), (0.50, 0.38, 1), (0.74, 0.30, 0.8), (0.34, 0.24, 0.8), (-0.06, 0.28, 0.9)): H.patch((x, -0.5, z), lambda a: (0.075 * k * sin(a), 0.075 * k * cos(a)), gloss('#fffaf0', rough=0.2), up=0.004, thick=0.012, n=20, m=4)
        tube([(-0.36, 0, 1.02), (-0.47, 0, 1.12), (-0.43, 0, 1.22), (-0.36, 0, 1.20)], 0.035, so, n=8, s=4)
    daisy((0.10, -0.42, 1.18), (0.1, -1, 0.35), 0.17)


def stripedball():
    """The origin is its middle."""
    tidy(); C = ('#ff5a6a', '#fff6e2', '#ffd04a', '#4fb4ea', '#fff6e2', '#5cc98a'); r = 0.70
    with at((0, 0, 0), (0.42, 0.50, 0.25)):
        for i, c in enumerate(C):
            def f(u, v): a, p = (i + u) / 6 * TAU, lerp(-PI / 2 + 0.16, PI / 2 - 0.16, v); k = r * (1 + 0.022 * (sin(PI * u) ** 0.5) - 0.012); return v3(cos(p) * cos(a) * k, cos(p) * sin(a) * k, sin(p) * k)
            sheet(f, 13, 26, wool(c, scale=1.3, deep=0.22))
            a = i / 6 * TAU; Q = [(p, a) for p in np.linspace(-1.35, 1.35, 21)]
            for p, a in Q: d = lambda q: v3(cos(p) * cos(a + q), cos(p) * sin(a + q), sin(p)) * r * 1.012; w = 0.075 / max(0.35, cos(p)); tube([d(-w), d(0) * 1.012, d(w)], 0.012, yarn('#d8697f' if i % 2 else '#c78a4a'), n=5, s=1)
        for s in (-1, 1): ball((0, 0, s * r * 0.985), (0.15, 0.15, 0.035), wool('#8f7ae8', scale=2), n=20, m=10)


def orange():
    """From the south, by post."""
    tidy(); n = Nodes('peel') if ('peel',) not in MATS else None
    if n: L = n.loc(); a = n.noise(L, 26, 2, 0.4); b = n.noise(L, 1.2, 2); n.set(color=n.blend(n.m1('MULTIPLY', b, 0.6), lin('#ffa02e'), lin('#ff8420')), rough=0.36, coat=0.3, coatr=0.3, spec=0.4, sss=0.2, sssr=(1, 0.5, 0.2), ssss=0.15, normal=n.bump(a, 0.020, 0.50), glow=0.10, glowc=lin('#ff9a2a')); MATS[('peel',)] = n.m
    ball((0, 0, 0.53), (0.56, 0.56, 0.53), MATS[('peel',)], n=60, m=40, warp=lambda V: V * (1 - 0.10 * np.exp(-((1 - V[:, 2]) / 0.03)))[:, None]); g = clay('#5fae4a', rough=0.5)
    for i in range(5): a = i / 5 * TAU + 0.3; tube([(0, 0, 1.0), (cos(a) * 0.08, sin(a) * 0.08, 1.02), (cos(a) * 0.15, sin(a) * 0.15, 0.995)], [0.03, 0.04, 0.01], g, n=8, s=3, flat=(1, 0.5), side=(-sin(a), cos(a), 0))
    tube([(0, 0, 0.98), (0.02, 0, 1.12)], [0.035, 0.03], wood('#8a5a3a'), n=8, s=2)
    f = lambda u, v: v3(0.03, -0.02, 1.08) + v3(0.62, -0.10, 0.10) * v + v3(-0.10, -0.42, 0.42) * (u - 0.5) * sin(PI * v ** 0.85) * 0.95 + v3(0, 0, 0.14 * sin(PI * v) + 0.35 * (u - 0.5) ** 2); sheet(f, 9, 15, wool('#6cc256', scale=1.6), thick=0.03); tube([f(0.5, v) + v3(0, -0.02, 0.02) for v in np.linspace(0, 0.92, 9)], [0.018, 0.008], wool('#4a9a42'), n=6, s=1)


def sweet():
    tidy()
    if ('candy',) not in MATS:
        n = Nodes('candy'); sp = n.add('SeparateXYZ', {0: n.uv()}); f = n.m1('LESS_THAN', n.m1('FRACT', n.m1('MULTIPLY', n.m1('ADD', sp.outputs[0], n.m1('MULTIPLY', sp.outputs[1], 0.42)), 6)), 0.5); c = n.blend(f, lin('#ff6fa0'), lin('#fff4f6')); a = n.noise(n.loc(), 2.2, 3, 0.6, 1.0); n.set(color=c, rough=0.16, coat=0.9, coatr=0.06, normal=n.bump(a, 0.12, 0.5), glow=0.06, glowc=c); MATS[('candy',)] = n.m
    m = MATS[('candy',)]
    with at((0, 0, 0.46), (0, 0.16, 0.10)):
        with at((0, 0, 0), (0, PI / 2, 0)):
            lathe([(0.10, -0.50), (0.13, -0.47), (0.32, -0.36), (0.44, -0.15), (0.455, 0.0), (0.44, 0.15), (0.32, 0.36), (0.13, 0.47), (0.10, 0.50)], m, n=72, s=5)
            for s in (-1, 1): lathe([(0.095, 0.48 * s), (0.10, 0.52 * s), (0.20, 0.64 * s), (0.36, 0.80 * s), (0.41, 0.90 * s)], m, n=88, s=5, wave=lambda a, z: 0.16 * np.sin(a * 11) * min(1, max(0, abs(z) - 0.50) * 3.2)); hoop(0.115, 0.030, ribbon('#ffd04a'), m=24)
        for s in (-1, 1): tube([(0.50 * s, cos(a) * 0.115, sin(a) * 0.115) for a in np.linspace(0, TAU, 15)], 0.030, ribbon('#ffd04a'), n=8, s=1)


# ---------- letters ----------

def note(rough=0.85): return image('p-letter', rough=rough, bump=0.2, glow=0.12)


def seal(c, out, r=0.17):
    with at(m=basis(c, unit(out), (0, 0, 1))):
        m = gloss('#e8364a', rough=0.28, coat=0.5, bump=1.5); lathe([(0, -0.01), (r * 1.0, -0.01), (r * 1.06, r * 0.10), (r * 0.92, r * 0.26), (r * 0.74, r * 0.26), (r * 0.70, r * 0.16), (0, r * 0.16)], m, n=34, s=2, wave=lambda a, z: 0.05 * np.sin(a * 5 + 1) + 0.03 * np.sin(a * 9))
        with at((0, 0, r * 0.18), (PI / 2, 0, PI)): slab([heart(r * 0.52)(a) for a in np.linspace(0, TAU, 26, endpoint=False)], r * 0.16, m, bev=0.01, y=-r * 0.08)


def flat(P, m, uv=None, thick=0.018):
    """A fold of paper: a flat polygon through P."""
    P = np.asarray(P, float); lo, hi = P.min(0), P.max(0); s = max(hi - lo); uv = [((p[0] - lo[0]) / s, (p[1] + p[2] - lo[1] - lo[2]) / s) for p in P] if uv is None else uv; o = mk(P, [tuple(range(len(P)))], m, uv=uv, smooth=False); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0; return o


def paperbird(i=0):
    """The origin is the middle of the bird."""
    tidy(); m = note(); pl = paper_('#fff6e4'); f = (rad(58), rad(8), rad(-42))[i]; lift = (-0.12, 0.0, 0.14)[i]
    with at((0, 0, lift), (0.46, -0.10, -0.20), 1.0):
        for s in (-1, 1):
            w = 0.05 * s; A = [(0.98, 0, 0.16), (0.50, w, 0.30), (0.34, w * 1.6, 0.05), (-0.42, w * 1.6, 0.06), (-0.98, w * 1.2, 0.44), (-0.70, 0, -0.06), (-0.10, 0, -0.34), (0.36, 0, -0.10)]; flat(A if s < 0 else A[::-1], pl)
            d = lambda x, r, z=0.0: v3(x, s * (0.06 + r * cos(f)), 0.07 + r * sin(f) + z); W1 = [d(0.40, 0), d(0.30, 0.62), d(-0.05, 1.12), d(-0.42, 0.66), d(-0.40, 0)]; uv = [(0.12, 0.06), (0.22, 0.60), (0.55, 0.96), (0.92, 0.62), (0.90, 0.06)]; bend_ = 0.10 * sin(f)
            P = [np.array(p) for p in W1]; mid = d(-0.05, 0.60, 0.06); flat([P[0], P[1], mid], m, [uv[0], uv[1], (0.55, 0.52)]); flat([P[1], P[2], mid], m, [uv[1], uv[2], (0.55, 0.52)]); flat([P[2], P[3], mid], m, [uv[2], uv[3], (0.55, 0.52)]); flat([P[3], P[4], mid], m, [uv[3], uv[4], (0.55, 0.52)]); flat([P[4], P[0], mid], m, [uv[4], uv[0], (0.55, 0.52)])
        flat([(0.98, 0, 0.16), (0.62, -0.055, 0.27), (0.62, 0.055, 0.27)], gloss('#ff9a4a', rough=0.6)); ball((0.62, -0.055, 0.20), (0.035, 0.02, 0.04), gloss('#2a1a2a', rough=0.1), n=10, m=8); seal((0.475, -0.075, 0.10), (0.25, -1, 0.0), 0.10)


@cached
def paper_(hex):
    n = Nodes('paper_'); a = n.noise(n.loc(), 10, 4, 0.7); n.set(color=n.blend(0.12, lin(hex), n.ramp(a, [(0.3, '#c8b8b0'), (0.7, '#ffffff')]), 'MULTIPLY'), rough=0.88, spec=0.1, normal=n.bump(a, 0.02, 0.4), glow=0.12, glowc=lin(hex)); return n.m


def letter():
    """Lies on the origin, a little askew."""
    tidy(); p, q = paper_('#fff2da'), paper_('#fbe6c4'); w, h = 0.82, 0.56
    with at((0, 0, 0.66), (-0.10, 0.12, 0.10)):
        box((0, 0.03, 0), (2 * w, 0.06, 2 * h), q, bev=0.02)
        for P, y, m in (([(-w, -h), (-w, h), (-0.02, 0.0)], -0.012, q), ([(w, h), (w, -h), (0.02, 0.0)], -0.012, q), ([(-w, -h), (0, 0.14), (w, -h)], -0.030, p), ([(-w, h), (0, -0.12), (w, h)], -0.052, p)): slab(P, 0.018, m, bev=0.006, y=y)
        seal((0, -0.055, -0.08), (0, -1, 0.02), 0.20)


# ---------- the sheep who went up ----------

def scraps():
    """Whatever was in the scrap bag: how alike two pieces look (a letter), and the piece."""
    return [('p', cloth('#ff8fb0', '#fff3ea', 'dots', (4, 4), duty=0.45, wrinkle=0.6)), ('y', wool('#ffdc6a', deep=0.18, own=0.06)), ('b', image('c-floral-blue', rep=(0.34, 0.42), sheen=0.3)), ('v', cloth('#a98af0', '#d8c8ff', 'stripes', (6, 1), wrinkle=0.6)), ('m', wool('#7fd8c0', deep=0.2)), ('r', image('c-check-red', rep=(0.42, 0.42), sheen=0.3)),
            ('o', cloth('#ffb05a', '#fff0d0', 'stripes', (5, 1), duty=0.35, wrinkle=0.6)), ('b', image('c-stars', rep=(0.30, 0.34), sheen=0.3)), ('p', wool('#ff9ab4', deep=0.2)), ('y', image('c-dots-yellow', rep=(0.30, 0.34), sheen=0.3)), ('g', cloth('#8fd07a', '#e6f7d8', 'check', (4, 4), wrinkle=0.6)), ('w', wool('#fff4e4', deep=0.16)), ('v', wool('#c7a6ff', deep=0.2)), ('p', cloth('#ff7fa6', '#ffd9e6', 'check', (5, 5), wrinkle=0.6))]


def quilt(ng, nr, seed=11):
    """Which scrap goes where: never two alike side by side, and all of them used."""
    rnd = random.Random(seed); S = scraps(); used = [0] * len(S); Q = {}
    for j in range(nr):
        for i in range(ng):
            near = [Q.get(q) for q in ((j, i - 1), (j, (i + 1) % ng), (j - 1, i), (j - 1, (i + 1) % ng), (j - 1, i - 1))]; ok = [k for k in range(len(S)) if all(q is None or S[q][0] != S[k][0] for q in near)] or list(range(len(S)))
            k = min(ok, key=lambda k: used[k] + rnd.random() * 1.6); Q[(j, i)] = k; used[k] += 1
    return {q: S[k][1] for q, k in Q.items()}


def trip():
    tidy(); prof = spline([(0.62, 2.72), (1.10, 3.25), (1.92, 4.22), (2.58, 5.30), (2.82, 6.35), (2.58, 7.42), (1.90, 8.28), (1.0, 8.80), (0.05, 8.95)], 10); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]; L /= L[-1]; at_ = lambda v: (np.interp(v, L, prof[:, 0]), np.interp(v, L, prof[:, 1])); ng, nr = 12, 7
    def S(u, v, up=0.0):
        r, z = at_(v); r0, z0 = at_(min(1, v + 0.01)); r1, z1 = at_(max(0, v - 0.01)); t = unit((r0 - r1, z0 - z1)); a = u * TAU + 0.18; return v3(cos(a) * (r + up * t[1]), sin(a) * (r + up * t[1]), z - up * t[0])
    Q = quilt(ng, nr)
    for i in range(ng):
        for j in range(nr): sheet(lambda u, v: S((i + u) / ng, (j + v) / nr, 0.13 * (sin(PI * clamp(u)) * sin(PI * clamp(v))) ** 0.55), 10, 10, Q[(j, i)])
    # stitches along the seams
    T = []; push = lambda p, q, r: T.append((p, q, r))
    for i in range(ng):
        for v in np.linspace(0.015, 0.95, 54): d = 0.010 * min(3.0, 2.2 / max(0.5, at_(v)[0])); push(S(i / ng - d, v, 0.035), S(i / ng, v, 0.075), S(i / ng + d, v, 0.035))
    for j in range(1, nr):
        for u in np.linspace(0, 1, int(at_(j / nr)[0] * 44), endpoint=False): push(S(u, j / nr - 0.012, 0.035), S(u, j / nr, 0.075), S(u, j / nr + 0.012, 0.035))
    strands(np.array(T), 0.020, fluff('#fffaf0', root=0.0, vary=0.0, light=0.1)); ball((0, 0, 8.98), (0.34, 0.34, 0.14), wool('#ff6f8f'), n=24, m=14)
    # skirt, hoop, ropes
    sheet(lambda u, v: v3(cos(u * TAU) * (0.60 - 0.06 * v + 0.03 * sin(u * TAU * 12) * v), sin(u * TAU) * (0.60 - 0.06 * v + 0.03 * sin(u * TAU * 12) * v), 2.76 - 0.30 * v), 96, 6, wool('#ff6f8f'), thick=0.03, closed=True); wd = wood('#c98f58', axis=0)
    rp = yarn('#e8c890', twist=9); Z = 1.02
    for a in (rad(q) for q in (-137, -43, 0, 180, 43, 137)): tube([S(a / TAU - 0.18 / TAU, 0.10, 0.03), (cos(a) * 0.82, sin(a) * 0.80, 2.2), (cos(a) * 0.87, sin(a) * 0.74, Z)], 0.030, rp, n=7, s=4)
    # basket: rods and withies
    wk, wk2 = yarn('#e2a862', twist=5), yarn('#cf9350', twist=5)
    for j in range(11): z = 0.09 + j * 0.088; k = 0.84 + 0.05 * j / 10; ring([(cos(t) * 0.90 * k, sin(t) * 0.74 * k, z) for t in np.linspace(0, TAU, 40, endpoint=False)], 0.054, wk if j % 2 else wk2, n=8, s=1, side=(0, 0, 1))
    for i in range(18): t = i / 18 * TAU; tube([(cos(t) * 0.90 * 0.88, sin(t) * 0.74 * 0.90, 0.08), (cos(t) * 0.90 * 0.93, sin(t) * 0.74 * 0.96, 1.0)], 0.034, wk2, n=7, s=1)
    ring([(cos(t) * 0.86, sin(t) * 0.71, Z + 0.02) for t in np.linspace(0, TAU, 40, endpoint=False)], 0.095, wool('#ff6f8f'), n=12, s=1, side=(0, 0, 1)); ball((0, 0, 0.10), (0.74, 0.60, 0.08), wood('#a8703a'), n=24, m=10); ball((0, 0, 0.5), (0.68, 0.55, 0.42), felt('#7a5236'), n=24, m=14)
    for x, y, c in ((-0.62, -0.62, '#7fd8c0'), (0.66, -0.58, '#ffd55a'), (-0.98, 0.0, '#a98af0'), (1.0, 0.0, '#ff9a8a')): p = v3(x, y, 0.66) * v3(1.0, 1.08, 1); tube([p + v3(0, 0, 0.36), p + v3(0, 0, 0.10)], 0.018, rp, n=6, s=1); ball(p + v3(0, -0.02, -0.10), (0.17, 0.15, 0.21), wool(c, deep=0.25), n=18, m=12); hoop(0.07, 0.022, rp, m=16).location = tuple(float(q) for q in p + v3(0, -0.01, 0.09))
    # a small fire
    for r, h, c, k in ((0.15, 0.52, '#ff9a2e', 1.8), (0.09, 0.34, '#ffe27a', 2.6)): lathe([(0, 0), (r * 0.8, 0.03), (r, 0.12), (r * 0.62, h * 0.55), (0.0, h)], lampglow(c, k), n=20, s=4).location = (0.0, 0.30 - r, 2.28)
    tube([(-0.72, 0.28, 2.22), (0, 0.28, 2.24), (0.72, 0.28, 2.22)], 0.035, metal('#e8edf6', rough=0.25), n=8, s=1); lathe([(0, 0), (0.17, 0.0), (0.19, 0.10), (0.15, 0.12), (0, 0.10)], gold(), n=24).location = (0, 0.28, 2.16)
    sheep((0.02, -0.20, 1.54), 1.18)


def sheep(c, k=1.0):
    """The one who used to jump over beds."""
    wl, fc = wool('#fffdf8', fuzz=1.5, deep=0.12, own=0.30), wool('#b795a2', deep=0.2, own=0.14); rnd = random.Random(3)
    with at(c, k=k):
        for i in range(26):
            z = 1 - 2 * (i + 0.5) / 26; a = i * 2.399963; q = sqrt(1 - z * z); ball((q * cos(a) * 0.40, 0.10 + q * sin(a) * 0.34, -0.36 + z * 0.34), rnd.uniform(0.15, 0.20), wl, n=16, m=11)
        with at((0, -0.10, 0.16), (0.08, 0.07, 0.10), 0.86):
            h = ball((0, 0, 0), (0.41, 0.42, 0.48), fc, n=32, m=22); ball((0, -0.26, -0.23), (0.30, 0.26, 0.25), wool('#dcc0c8', deep=0.2, own=0.14), n=26, m=18); ik = clay('#4a2a3a', rough=0.4, sss=0)
            for s in (-1, 1):
                tube([(0.32 * s, 0.05, 0.12), (0.62 * s, 0.0, 0.12), (0.84 * s, -0.02, 0.0)], [0.10, 0.15, 0.05], fc, n=14, s=5, flat=(1, 0.5), side=(0, 0, 1)); tube([(0.42 * s, 0.0, 0.11), (0.62 * s, -0.06, 0.11), (0.76 * s, -0.07, 0.03)], [0.05, 0.09, 0.03], wool('#ffb8c4'), n=12, s=4, flat=(1, 0.4), side=(0, 0, 1))
                eye((0.165 * s, -0.33, 0.12), (0.10 * s, -1, 0.02), 0.145, 'open', look=(0.25, -0.25), lidm=fc, s=s, big=0.60, al=36, slant=0.2, ink=ik); ball((0.075 * s, -0.515, -0.19), (0.03, 0.02, 0.022), ik, n=10, m=8); ball((0.30 * s, -0.36, -0.12), (0.075, 0.04, 0.05), wool('#ff9fae', scale=2), n=14, m=10)
            tube([(u * 0.15, -0.505 + 0.05 * u * u, -0.31 + 0.065 * u * u) for u in np.linspace(-1, 1, 9)], [0.01, 0.022, 0.024, 0.022, 0.01], ik, n=8, s=2)
            for x, y, z, r in ((0, -0.05, 0.50, 0.23), (-0.23, 0, 0.42, 0.19), (0.23, 0, 0.42, 0.19), (0, 0.15, 0.60, 0.2), (-0.12, -0.02, 0.64, 0.15), (0.13, 0.0, 0.63, 0.15)): ball((x, y, z), r, wl, n=18, m=12)
            # goggles, pushed up
            for s in (-1, 1):
                with at((0.155 * s, -0.335, 0.40), (-0.55, 0, 0.22 * s)): hoop(0.125, 0.035, wood('#a8623a'), m=26, axis='y'); ball((0, 0.0, 0), (0.115, 0.03, 0.115), gloss('#9fe0ff', rough=0.05), n=20, m=12); ball((-0.04, -0.03, 0.04), (0.03, 0.01, 0.035), lampglow('#ffffff', 1.6), n=8, m=6)
        # scarf, and two hooves over the edge
        k = knitted('#ffe68c', '#ff7f9f', n1=24, n2=9, stripe=0.36, dark=0.30); ring([(cos(t) * 0.33, 0.02 + sin(t) * 0.32, -0.26 + 0.03 * sin(2 * t)) for t in np.linspace(0, TAU, 16, endpoint=False)], 0.105, k, n=14, side=(0, 0, 1)); tube([(-0.24, -0.20, -0.28), (-0.62, -0.10, -0.20), (-0.98, 0.0, -0.32), (-1.30, 0.05, -0.16)], [0.08, 0.12, 0.13, 0.135], k, n=14, s=6, flat=(1, 0.26), side=(0, 0.2, 1))
        for s in (-1, 1): tube([(0.34 * s, -0.12, -0.28), (0.42 * s, -0.36, -0.30), (0.40 * s, -0.50, -0.40)], [0.095, 0.095, 0.09], fc, n=14, s=4); ball((0.40 * s, -0.53, -0.47), (0.105, 0.10, 0.10), gloss('#5a3a4a', rough=0.35), n=14, m=10)


# ---------- the list ----------

PBOX, LIDB = (-15, -25, 15, 4), (-15, -10, 15, 6)
SPRITES = {}
for c in PAPERS:
    SPRITES[f'present-{c}'] = dict(box=PBOX, make=(lambda c=c: present(c))); SPRITES[f'present-{c}-open-box'] = dict(box=PBOX, make=(lambda c=c: present(c, True))); SPRITES[f'present-{c}-lid'] = dict(box=LIDB, make=(lambda c=c: lid(c)))
SPRITES.update({
    **{f'toy-teddy-{i}': dict(box=(-10, -23, 13, 4), make=(lambda i=i: teddy(i == 1))) for i in range(2)}, **{f'toy-jack-{i}': dict(box=(-10, -29, 11, 3), make=(lambda i=i: jack(i))) for i in range(3)},
    **{f'toy-dancer-{i}': dict(box=(-9, -28, 10, 3), make=(lambda i=i: dancer(i))) for i in range(4)}, **{f'toy-robot-{i}': dict(box=(-10, -25, 12, 2), stride=6.3, make=(lambda i=i: robot(i))) for i in range(2)},
    'toy-train': dict(box=(-14, -21, 24, 4), make=train), 'toy-duck': dict(box=(-11, -17, 9, 2), make=duck), 'toy-drum': dict(box=(-10, -13, 10, 3), make=drum),
    **{f'toy-balloon-{k}': dict(box=(-8, -27, 8, 2), make=(lambda c=c: balloon(c))) for k, c in (('red', '#ff4a5a'), ('yellow', '#ffd02e'), ('blue', '#4a9cf5'))}, 'toy-kite': dict(box=(-10, -12, 11, 26), make=kite),
    'toy-sock': dict(box=(-8, -17, 9, 2), make=sock), 'toy-boot': dict(box=(-8, -14, 9, 2), make=boot), 'toy-ball': dict(box=(-8, -8, 8, 8), make=stripedball), 'toy-orange': dict(box=(-7, -16, 9, 2), make=orange), 'toy-sweet': dict(box=(-11, -12, 11, 3), make=sweet),
    **{f'paperbird-{i}': dict(box=(-12, -13, 12, 12), make=(lambda i=i: paperbird(i))) for i in range(3)}, 'letter': dict(box=(-10, -14, 10, 1), make=letter),
    'balloon-trip': dict(box=(-31, -91, 31, 3), ppu=5, glow=[(0, -25, 14, '#ffb04a')], make=trip)})
