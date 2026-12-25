"""What hangs on the house: window frames, the front door, signs, a weathercock, icicles, the longest scarf in town.

Picture coordinates as in outdoor.py: x right, y DOWN, ten to the Blender unit. E(x, y, d) shows up at (x, y) and is d units deep.
What must fit an opening of the house (sash, sash-fish, sash-home, door, fanlight) fills its box to the very edge."""
from outdoor import *
from outside import GREEN, GREEN2, rim, tinted_plain


# ---------- materials ----------

@cached
def oldpaint(hex='#fffaf1', under='#c39a78', axis=2, wear=0.30, rough=0.52, dirt=0.30, coat=0.08, near=0.075):
    """Paint on wood: brush marks along the grain, rubbed off along the edges."""
    n = Nodes('oldpaint'); L = n.loc(); k = [10.0] * 3; k[axis] = 0.9
    brush = n.noise(n.scaled(L, tuple(k)), 1.0, 4, 0.62); big = n.noise(L, 1.3, 3); chip = n.noise(L, 7.5, 5, 0.72)
    c = n.blend(dirt, lin(hex), n.ramp(brush, [(0.30, '#b9a79a'), (0.55, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.20, c, n.ramp(big, [(0.34, '#a99a98'), (0.62, '#ffffff')]), 'MULTIPLY')
    e = n.add('AmbientOcclusion', {'Distance': near}, inside=True, samples=8).outputs[1]
    w = n.m1('ADD', n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, e), 1.15), n.m1('MULTIPLY', chip, 0.75)); w = n.ramp(w, [(0.93 - wear, '#000000'), (0.97 - wear, '#ffffff')])
    c = n.blend(w, c, n.blend(0.5, lin(under), n.ramp(brush, [(0.3, '#8a6a58'), (0.6, '#ffffff')]), 'MULTIPLY'))
    n.set(color=c, rough=rough, spec=0.32, coat=coat, coatr=0.25, normal=n.bump(brush, 0.02, 0.35, n.bump(w, 0.02, -0.5))); return n.m


@cached
def brass(hex='#f0bd55', rough=0.27, light=0.10, stain=0.45):
    """Polished by a great many hands."""
    n = Nodes('brass'); a = n.noise(n.loc(), 4.0, 4, 0.6)
    n.set(color=n.blend(stain, lin(hex), n.ramp(a, [(0.3, '#b9824a'), (0.62, '#ffffff')]), 'MULTIPLY'), metal=0.62, rough=n.m1('ADD', rough - 0.07, n.m1('MULTIPLY', a, 0.16)), coat=0.35, coatr=0.12, normal=n.bump(a, 0.02, 0.35), glow=light, glowc=lin('#ffb43a')); return n.m


@cached
def wool(hex, twist=5.0, light=0.27):
    """The yarn of the scarf: soft, and light enough to keep its colour in the dark."""
    n = Nodes('wool'); sp = n.add('SeparateXYZ', {0: n.uv()}); s = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', n.m1('ADD', n.m1('MULTIPLY', sp.outputs[0], 2.0), n.m1('MULTIPLY', sp.outputs[1], twist)), PI))); g = n.noise(n.loc(), 20, 4, 0.7)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, s), 0.42), lin(hex), mix(hex, '#40142c', 0.42)); c = n.blend(0.22, c, n.ramp(g, [(0.25, '#a89ca4'), (0.65, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.85, sheen=0.35, sheenr=0.4, sheenc=lin(hex), spec=0.15, normal=n.bump(s, 0.03, 0.9), glow=light, glowc=n.blend(0.10, c, '#ffffff')); return n.m


@cached
def stitch(hex, hex2=None, n1=20, n2=9, stripe=None, duty=0.5, rib=False, light=0.13):
    """Knitted in rows of little Vs, n1 stitches round and n2 rows to the unit, light enough for the night."""
    n = Nodes('stitch'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]; a = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', n.m1('MULTIPLY', x, n1)), 0.5)); skew = n.m1('ADD', n.m1('MULTIPLY', y, n2), n.m1('MULTIPLY', a, -1.3))
    leg = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True); row = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5)), 1.7), clampd=True); h = n.m1('POWER', n.m1('MULTIPLY', leg, row), 0.55); c = lin(hex)
    if stripe: c = n.blend(n.m1('LESS_THAN', n.m1('FRACT', n.m1('DIVIDE', n.m1('DIVIDE', n.m1('FLOOR', skew), n2), stripe)), duty), c, hex2)
    g = n.noise(n.loc(), 34, 4, 0.75); c = n.blend(0.22, c, n.ramp(g, [(0.2, '#9a94a0'), (0.7, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, h), 0.46), c, (0.30, 0.17, 0.22, 1), 'MULTIPLY'); nb = n.bump(g, 0.02, 0.4, n.bump(n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', x, n1 * PI / 2))), 0.08, 1.0)) if rib else n.bump(g, 0.02, 0.45, n.bump(h, 0.06, 1.0))
    n.set(color=c, rough=0.9, sheen=0.3, sheenr=0.5, spec=0.12, normal=nb, glow=light, glowc=c); return n.m


@cached
def plush(hex, fuzz=1.0, light=0.12):
    """Soft felt that keeps its colour in a dim room."""
    n = Nodes('plush'); L = n.loc(); a = n.noise(L, 9, 6, 0.75); b = n.noise(L, 40, 4, 0.7); c = n.blend(0.24, lin(hex), n.ramp(a, [(0.3, '#8c848e'), (0.6, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.95, sheen=0.5, sheenr=0.45, sheenc=lin(hex), spec=0.1, normal=n.bump(b, 0.03, 0.7 * fuzz, n.bump(a, 0.05, 0.6 * fuzz)), glow=light, glowc=c); return n.m


ink = lambda hex='#4a2a1c': clay(hex, rough=0.5, sss=0.0, lumps=0.3)


# ---------- small tools ----------

def board(x0, y0, x1, y1, d0, d1, mat, bev=0.02, seed=0, **k):
    """A plank whose face covers (x0, y0)..(x1, y1), with its own piece of grain."""
    a, b = E(x0, y1, d0), E(x1, y0, d0); r = random.Random(seed * 77 + x0 * 3.1 + y0 * 1.7); off = v3(*[r.uniform(-9, 9) for _ in range(3)])
    with at(v3((a[0] + b[0]) / 2, (d0 + d1) / 2, (a[2] + b[2]) / 2) - off): return mk(np.array(CUBE[0]) * (b[0] - a[0], d1 - d0, b[2] - a[2]) + off, CUBE[1], mat, bev=bev, **{"smooth": bool(bev), **k})


def snowline(x0, x1, y, d0, d1, T, lip=0.09, droop=0.06, ends=(1, 1), seed=1, step=0.16):
    """A line of snow on a ledge at height y, T(x) thick (picture units). ends 0: goes right up to the neighbour."""
    r = random.Random(seed); q = [r.uniform(0, TAU) for _ in range(4)]; n = max(6, int((x1 - x0) / 10 / step)); z = E(0, y, d0)[2]; R = []
    for i in range(n + 1):
        x = lerp(x0, x1, i / n); t = T(x) / 10; e = 1.0
        for s, w in ((ends[0], x - x0), (ends[1], x1 - x)):
            if s: e *= sqrt(max(0.004, 1 - max(0, 1 - w / 10 / (max(t, 0.12) * 1.2 * s)) ** 2))
        t = max(0.012, t * e * (1 + 0.07 * sin(x * 0.61 + q[0]) + 0.05 * sin(x * 1.7 + q[1]))); L = lip * e * (0.8 + 0.4 * sin(x * 0.4 + q[2])) + 0.004; D = droop * e * max(0, 0.6 + 0.6 * sin(x * 0.31 + q[3]))
        prof = [(d1, 0), (d1, t * 0.95), (lerp(d1, d0, 0.45), t), (lerp(d1, d0, 0.85), t * 0.93), (d0 - L * 0.55, t * 0.72), (d0 - L, t * 0.36), (d0 - L * 0.95, 0.0), (d0 - L * 0.5, -D), (d0 - 0.002, -D * 0.6), (d0 + 0.02, 0)]
        R.append([(x / 10, p, z + h) for p, h in prof][::-1])
    return loft(R, snow(), sub=1)


def turned(z, y=(0, 1, 0)):
    """A bench at the origin whose +Z looks along z."""
    return basis((0, 0, 0), z, y)


def screw(x, y, d, r=0.07, mat=None, a=None, nr=(0, -1, 0)):
    with at(m=basis(E(x, y, d), nr, (0, 0, 1))): lathe([(0, 0.05 * r / 0.07), (r * 0.6, 0.045 * r / 0.07), (r, 0.0), (r, -0.05)], mat or brass(), n=16)


# ---------- windows ----------

PANES = [(5, 5, 82, 50), (86, 5, 163, 50), (5, 55, 82, 116), (86, 55, 163, 116)]


def sash():
    """White painted wood, four panes, and what the wind has left on it."""
    up, along, bead = oldpaint(axis=2), oldpaint(axis=0), oldpaint(axis=0, wear=0.36, dirt=0.2); g = 1.3
    board(-3, -3, 5 - g, 125, 0, 0.5, up, seed=1); board(163 + g, -3, 171, 125, 0, 0.5, up, seed=2); board(82 + g, 5 - g, 86 - g, 116 + g, 0.0, 0.5, up, seed=3)
    board(5 - g, -3, 163 + g, 5 - g, 0.012, 0.5, along, seed=4); board(5 - g, 116 + g, 163 + g, 125, 0.012, 0.5, along, seed=5)
    for x0, x1 in ((5 - g, 82 + g), (86 - g, 163 + g)): board(x0, 50 + g, x1, 55 - g, 0.012, 0.5, along, seed=6 + x0)
    for x0, y0, x1, y1 in PANES: rim(x0, y0, False, [(0, 0.5), (0, 0.17), (0.25, 0.13), (g * 0.86, -0.02), (g + 0.12, -0.02), (g + 0.12, 0.1)], bead, x1 - x0, y1 - y0)
    for x in (1.9, 166.1):
        for y in (1.9, 119.6): screw(x, y, 0.0, 0.055, oldpaint(axis=0, wear=0.5))
    bump = lambda x, c, w, h: h * max(0, 1 - abs(x - c) / w) ** 2.1
    for k, (a, b) in enumerate(((5, 82), (86, 163))):
        l, r = (1.0, 0.55) if k == 0 else (0.7, 0.9)
        snowline(a, b, 50.2, -0.01, 0.42, lambda x: 1.7 + 0.35 * sin(x * 0.13 + k) + bump(x, a, 13, 4.6 * l) + bump(x, b, 11, 4.4 * r), ends=(0, 0), seed=3 + k)
        snowline(a, b, 116.2, -0.01, 0.42, lambda x: 1.5 + 0.4 * sin(x * 0.11 + 2 + k) + bump(x, a, 26 if k == 0 else 13, 11.5 if k == 0 else 5.2) + bump(x, b, 12 if k == 0 else 23, 4.6 if k == 0 else 10.0), ends=(0, 0), seed=6 + k)


# ---------- the front door ----------

DOOR, DOORL, DOORF = '#2f6f5c', '#4b9079', '#367a65'


def catface(k=1.0):
    """A sleeping cat with a ring in her mouth, cast in brass."""
    m, dark = brass(), ink('#5a3418')
    with at(k=k):
        ball((0, -0.16, 0), (0.62, 0.36, 0.50), m, n=36, m=24)
        for s in (-1, 1):
            tube([(0.36 * s, -0.12, 0.24), (0.43 * s, -0.12, 0.46), (0.47 * s, -0.10, 0.70)], [0.215, 0.145, 0.035], m, n=14, flat=(1, 0.55), side=(1, 0, 0.0))
            tube([(0.375 * s, -0.235, 0.33), (0.435 * s, -0.21, 0.50), (0.455 * s, -0.17, 0.60)], [0.10, 0.062, 0.02], clay('#d9806a', rough=0.5, sss=0), n=10, flat=(1, 0.35), side=(1, 0, 0))
            ball((0.135 * s, -0.46, -0.17), (0.17, 0.12, 0.13), m, n=18, m=12)
            t = np.linspace(-1, 1, 9); tube([(0.29 * s + q * 0.145, -0.16 - 0.36 * sqrt(max(0.05, 1 - ((0.29 * s + q * 0.145) / 0.62) ** 2 - ((0.04 - 0.085 * (1 - q * q)) / 0.5) ** 2)) - 0.012, 0.045 - 0.085 * (1 - q * q)) for q in t], [0.02, 0.036, 0.036, 0.02], dark, n=8, s=1)
            for j, z in enumerate((-0.10, -0.18, -0.26)): tube([(0.24 * s, -0.52, z + 0.02), (0.50 * s, -0.50, z - 0.01 + 0.04 * (1 - j)), (0.80 * s, -0.36, z + 0.09 * (1 - j) - 0.01)], [0.022, 0.02, 0.012], brass('#ffdf9a'), n=6, s=4)
        ball((0, -0.55, -0.09), (0.075, 0.055, 0.055), clay('#c8604e', rough=0.35, sss=0), n=14, m=10)
        with at((0, -0.44, -0.66), (rad(-8), 0, 0)): hoop(0.38, 0.072, m, axis='y', m=40, n=12); ball((0, -0.02, -0.38), 0.115, m, n=16, m=12)


def bow(k=1.0, hex='#d8322f', tails=True):
    """A fat red bow of felt, the knot at the origin."""
    m, dark = felt(hex, sheen=0.6, rough=0.8), felt(mix(hex, '#3a0a18', 0.45)[:3], sheen=0.2)
    def lobe(V): V = V.copy(); f = (V[:, 0] + 1) / 2; V[:, 2] *= 0.30 + 0.78 * f ** 0.8; V[:, 1] *= 0.5 + 0.6 * f; V[:, 2] += 0.10 * f; return V
    with at(k=k):
        if tails:
            for s in (-1, 1): tube([(0.05 * s, 0.05, -0.05), (0.24 * s, -0.02, -0.42), (0.34 * s, 0.03, -0.86)], [0.10, 0.17, 0.20], m, n=12, flat=(1, 0.28), side=(1, 0, 0.2 * s), s=6, caps=(1, 0.15))
        for s in (-1, 1):
            with at((0.42 * s, 0, 0.04), (0, -0.12 * s, 0), (s, 1, 1)): ball((0, 0, 0), (0.44, 0.20, 0.34), m, n=26, m=18, warp=lobe); ball((0.20, -0.075, 0.03), (0.17, 0.15, 0.185), dark, n=18, m=12)
        ball((0, -0.06, 0.0), (0.15, 0.19, 0.18), m, n=18, m=12)


def wreath(R=0.90, r=0.30, seed=4, bowk=0.95):
    """Felt leaves, berries, a little snow. In the plane of the picture, round the origin."""
    rnd = random.Random(seed); greens = [felt(h, sheen=0.4) for h in ('#5d9b3e', '#7ab64c', '#478236', '#8fc65c')]
    hoop(R, r * 0.72, felt('#3f6f34'), axis='y', m=44, n=12)
    for i in range(150):
        a = i * 2.399963; u = rnd.uniform(0, TAU); c = v3(cos(a), 0, sin(a)) * R; o = v3(cos(a), 0, sin(a)); t = v3(-sin(a), 0, cos(a)); q = o * cos(u) + v3(0, -1, 0) * abs(sin(u)) * 0.9; p = c + q * r * 0.45
        d = unit(q * 0.8 + t * rnd.uniform(0.6, 1.3)); L = rnd.uniform(0.30, 0.42); tube([p, p + d * L * 0.5 + q * 0.03, p + d * L], [0.045, 0.088, 0.015], rnd.choice(greens), n=7, s=3, flat=(1, 0.45), side=np.cross(d, q) + v3(0.01, 0, 0))
    for i in range(7):
        a = i / 7 * TAU + 0.55 + rnd.uniform(-0.15, 0.15); c = v3(cos(a), 0, sin(a)) * (R + rnd.uniform(-0.08, 0.10))
        for j in range(3): b = j / 3 * TAU + i; ball(c + v3(cos(b) * 0.085, -r - 0.04, sin(b) * 0.085), 0.088, gloss('#e2323a'), n=12, m=9)
    for a, w in ((1.05, 0.30), (2.0, 0.34), (1.55, 0.26), (0.35, 0.2), (2.75, 0.2)): ball((cos(a) * (R + 0.16), -0.10, sin(a) * (R + 0.16)), (w, 0.2, 0.10), snow(), n=18, m=10, rot=(0, -(a - PI / 2) * 1.0, 0))
    with at((0, -r - 0.10, R + 0.02)): bow(bowk)


def door(a=0):
    """The leaf, a degrees open. It turns round its right edge, inwards. The outside is what we see."""
    T = 0.42; m, l, f = oldpaint(DOOR, '#a5805e', wear=0.17, rough=0.40, coat=0.25), oldpaint(DOORL, '#c39a78', axis=0, wear=0.2, rough=0.40, coat=0.25), oldpaint(DOORF, '#a5805e', wear=0.1, rough=0.40, coat=0.25); h = oldpaint(DOOR, '#a5805e', axis=0, wear=0.17, rough=0.40, coat=0.25); b = brass()
    with at((6.8, T, 0), (0, 0, -rad(a))), at((-6.8, -T, 0)):
        board(0, 20, 68, 102, 0.10, T, m, bev=0.03)
        for x0, x1 in ((0, 7), (61, 68)): board(x0, 20, x1, 102, 0.0, 0.2, m, seed=x0)
        for y0, y1 in ((20, 26.5), (60.5, 68), (87, 102)): board(7, y0, 61, y1, 0.008, 0.2, h, seed=y0)
        for y0, y1 in ((26.5, 60.5), (68, 87)):
            board(27, y0, 41, y1, 0.008, 0.2, m, seed=y0 + 1)
            for x0, x1 in ((7, 27), (41, 61)):
                w, H = x1 - x0, y1 - y0; rim(x0, y0, False, [(-1.9, 0.12), (-1.5, 0.0), (-0.7, -0.06), (0.3, -0.06), (0.8, 0.02)], l, w, H)
                loft([[E(x0 + px, y0 + py, d) for px, py in [(-g, H + g), (-g, H * 0.5), (-g, -g), (w * 0.5, -g), (w + g, -g), (w + g, H * 0.5), (w + g, H + g), (w * 0.5, H + g)]] for g, d in ((-2.6, 0.12), (-4.6, 0.02), (-5.0, 0.02))], f, cap=(False, True), sharp=25)
        # brass: for boots, for letters, for hands
        board(4.5, 90, 63.5, 100, -0.05, 0.02, brass(rough=0.34, stain=0.22), bev=0.03)
        for i in range(6):
            for y in (91.4, 98.6): screw(6.2 + i * (55.6 / 5), y, -0.05, 0.05)
        board(27.4, 74.6, 40.6, 81.4, -0.06, 0.05, b, bev=0.05); board(28.9, 76.0, 39.1, 80.0, -0.12, 0.0, brass('#ffd070'), bev=0.05); board(29.3, 79.2, 38.7, 80.1, -0.19, -0.05, b, bev=0.035)
        board(2.4, 58.0, 6.8, 71.5, -0.05, 0.05, b, bev=0.05); ball(E(4.6, 61.6, -0.38), (0.25, 0.20, 0.25), brass('#ffd070'), n=26, m=18); tube([E(4.6, 61.6, 0), E(4.6, 61.6, -0.3)], 0.10, b, n=14, s=2, caps=(0, 0))
        ball(E(4.6, 67.6, -0.05), (0.055, 0.02, 0.055), ink(), n=12, m=8); board(4.32, 67.7, 4.88, 69.6, -0.068, -0.04, ink(), bev=0.0)
        for y in (27, 57, 87):        # hinges, let into the edge
            p, q = E(68, y + 8, 0.12), E(68, y, 0.12); box((6.80, 0.27, (p[2] + q[2]) / 2), (0.03, 0.26, q[2] - p[2]), b, bev=0.01)
        with at(E(34, 59.5, -0.10)): catface(0.98); k = pic((0, -0.5, -0.45))
        with at(E(34, 38.8, -0.20)): wreath()
    return {'knocker': k}


def fanlight():
    """Half a sun of wood over the door, and the number of the house."""
    w, l = oldpaint(axis=0), oldpaint(axis=0, wear=0.36, dirt=0.2); cx, cy = 34, 17.2; el = lambda rx, ry, n=40: [(cx + rx * cos(a), cy - ry * sin(a)) for a in np.linspace(0, PI, n)]
    pts = [E(x, y, 0.0) for x, y in [(-3, -3), (71, -3), (71, cy), (cx + 30.2, cy)] + el(30.2, 14.4)[1:-1] + [(cx - 30.2, cy), (-3, cy)]]; slab([(p[0], p[2]) for p in pts], 0.5, w, bev=0.0)
    board(-3, cy, 71, 23, -0.12, 0.5, w, bev=0.03, seed=2)
    loft([[E(x, y, d) for x, y in el(30.2 - g, 14.4 - g)] for g, d in ((-1.5, 0.05), (-1.5, -0.06), (-0.5, -0.08), (0.7, 0.10), (0.7, 0.45))], l, closed=False, sharp=30)
    for i in range(1, 6):
        a = PI * i / 6; p, q = E(cx + 8 * cos(a), cy - 7 * sin(a), 0.08), E(cx + 30 * cos(a), cy - 14.4 * sin(a), 0.08); tube([p, q], [0.095, 0.075], l, n=8, s=1, flat=(1, 0.8), side=(0, 1, 0)); ball(E(cx + 29.3 * cos(a), cy - 13.7 * sin(a), 0.0), 0.12, l, n=14, m=10)
    for (x, y) in ((4.2, 3.6), (63.8, 3.6)):          # a small carved rose in each corner
        with at(E(x, y, -0.02)):
            for k in range(6): b = k / 6 * TAU; ball((cos(b) * 0.13, 0, sin(b) * 0.13), (0.095, 0.06, 0.095), l, n=10, m=8)
            ball((0, -0.03, 0), 0.075, brass(), n=10, m=8)
    hub = [(cx + 11.2 * cos(a), cy - 11.4 * sin(a)) for a in np.linspace(0, PI, 28)]; q = [E(x, y, -0.06) for x, y in hub]; slab([(p[0], p[2]) for p in q], 0.2, gloss('#2c5a50', rough=0.3, coat=0.3), y=-0.06, bev=0.02)
    tube([E(x, y, -0.09) for x, y in hub], 0.075, brass(), n=10, s=1); tube([E(cx - 11.6, cy, -0.13), E(cx + 11.6, cy, -0.13)], 0.075, brass(), n=10, s=1)
    p = E(cx, cy - 4.95, -0.10); text('24', 1.20, brass('#ffd36a', light=0.2), p, depth=0.06, bev=0.02)


# ---------- the scarf ----------

SCARF = ('#c8402f', '#f2c14a', '#2f7f86', '#f7efe0', '#8a4f86', '#5f9a4a', '#e58a4a', '#3f66a8')
NS, RH, RS = 8, 1.2, 15          # stitches across, height of a row, rows to a stripe


def knitting(r0, r1, warp, hue=None, wide=12.7, seed=1, sides=8, along=7, ns=NS, seen=False):
    """Rows r0..r1 of plain knitting; every stitch is a V of two strands. warp(x across, s along, u up from the cloth), all in picture units / 10, says where. `seen`: the cloth closes round; leave out what looks away from us."""
    hue = hue or (lambda r: SCARF[(r // RS) % 8]); w, h = wide / 10 / ns, RH / 10; rng = np.random.default_rng(seed)
    P = np.array([(0.055, 0.66, -0.10, 0.15), (0.12, 0.38, 0.11, 0.245), (0.225, 0.02, 0.17, 0.285), (0.33, -0.36, 0.09, 0.25), (0.40, -0.70, -0.14, 0.15)]); Q = spline(P, 2 if along < 8 else 3); a = np.arange(sides) / sides * TAU; m = len(Q)
    C = Q[:, :3] * (w, h, w); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.tile(v3(0, 0, 1), (m, 1)); N = N - (T * N).sum(1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(T, N); R = Q[:, 3:4] * w
    leg = (C[:, None] + R[:, None] * (np.cos(a)[None, :, None] * B[:, None] * 1.0 + np.sin(a)[None, :, None] * N[:, None] * 0.92)).reshape(-1, 3); F, U = grid(m, sides, True, np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); by = {}
    for r in range(r0, r1): by.setdefault(hue(r), []).append(r)
    for hx, rows in by.items():
        V, G, W_, L = [], [], [], []; n = 0
        for r in rows:
            q = np.random.default_rng((r % (RS * 8)) * 31 + seed); wob = q.normal(size=(ns, 5)) * 0.045; off = q.uniform(-8, 8, (ns, 2, 3))
            if seen: X = (np.arange(ns) + 0.5 - ns / 2) * w; S_ = np.full(ns, (r + 0.5) * h); O = warp(X, S_, np.zeros(ns)); see = (warp(X, S_, np.full(ns, 0.1)) - O) @ v3(0, -CT, ST) > -0.022
            for i in range(ns):
                if seen and not see[i]: continue
                for k, s in enumerate((-1, 1)):
                    p = leg * (s * (1 + wob[i, 0]), 1 + wob[i, 1], 1 + wob[i, 2]); V.append(p + ((i + 0.5 - ns / 2 + wob[i, 3] * 0.6) * w, (r + 0.5 + wob[i, 4] * 0.6) * h, 0)); L.append(leg + off[i, k]); G.append((F if s < 0 else F[:, ::-1]) + n); W_.append(U if s < 0 else U[:, ::-1]); n += len(leg)
        if not V: continue
        V, L = np.concatenate(V), np.concatenate(L)
        if not seen: V[:, 2] -= 0.075 * np.clip((np.abs(V[:, 0]) - 0.46) / 0.18, 0, 1) ** 2          # the sides curl away a little
        o = mk(warp(V[:, 0], V[:, 1], V[:, 2]), [tuple(f) for f in np.concatenate(G)], wool(hx), uv=np.concatenate(W_).reshape(-1, 2)); o.data.attributes['loc'].data.foreach_set('vector', L.astype(np.float32).ravel())
    return by


def lining(s0, s1, warp, hue, n=40, u=-0.07, wide=11.4):
    """A darker cloth behind the stitches, so that nothing shines through."""
    for k in range(int(math.floor(s0 / 1.8)), int(math.ceil(s1 / 1.8))):
        a, b = max(s0, k * 1.8), min(s1, (k + 1) * 1.8)
        if b - a < 1e-3: continue
        S_, X = np.linspace(a, b, max(3, int((b - a) * 5))), np.linspace(-wide / 20, wide / 20, 9); R = [[*zip(*warp(X, np.full(9, s), np.full(9, u)).T)] for s in S_]; o = loft(R, felt(mix(hue(int(a / 0.12 + 2)), '#3a1428', 0.22)[:3]), closed=False, cap=(False, False)); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = 0.05; t.offset = 0


flat = lambda x, s, u: np.stack([x, -u, (-s + u * ST) / CT], 1)


def scarf():
    """144 long and it goes on for ever: the row above the first is the last one."""
    hue = lambda r: SCARF[(r // RS) % 8]; knitting(-6, 126, flat); lining(-0.7, 15.1, flat, hue)


def fringe(place, cols, l=0.78, seed=3):
    """Eight tassels, one in each colour. place(x, s, u) as in knitting; s counts on from the last row."""
    r = random.Random(seed)
    for i in range(8):
        x = (i + 0.5 - 4) * 0.156; m = wool(cols[i], 6)
        ball(place(np.array([x]), np.array([0.03]), np.array([0.05]))[0], 0.082, m, n=12, m=9)
        for j in range(4): q = (j - 1.5) * 0.034; e = l * r.uniform(0.9, 1.06); P = [(x + q * 0.4, 0.05, 0.05), (x + q * 1.1, e * 0.5, 0.055 + 0.02 * (j % 2)), (x + q * 1.5 + r.uniform(-0.02, 0.02), e, 0.03)]; tube([place(np.array([a]), np.array([b]), np.array([c]))[0] for a, b, c in P], [0.036, 0.042, 0.034], m, n=7, s=4)


def scarfend():
    """The last ten: the same rows as the strip has from 134 to 144, then the fringe."""
    hue = lambda r: SCARF[(r // RS) % 8]; up = lambda x, s, u: flat(x, s - 13.4, u); knitting(108, 120, up, seed=1); lining(12.9, 14.36, up, hue); fringe(lambda x, s, u: flat(x, s + 1.0, u), SCARF)


class Rope:
    """The scarf again, let down turn upon turn and bunched up as it lies. loops: (middle x, middle y, radius x, radius y); it is laid
    from the end with the fringe upwards, clockwise, every bit comes to rest on what is there already, and the upper end goes away
    behind the heap, where the long one hangs."""
    def __init__(s, start, loops, a=0.52, b=0.205, seed=1, wob=0.30, tail=((0.0, 0.6), (0.05, 1.3), (0.1, 2.0))):
        r = random.Random(seed); L = np.array(loops, float) / 10; n = len(L); th = np.arange(0, n - 0.72, 1 / 26); K = np.arange(n); par = np.array([np.interp(th, K + 0.35, L[:, i]) for i in range(4)]); g = np.exp(-np.linspace(-2, 2, 15) ** 2); g /= g.sum()
        par = np.array([np.convolve(np.pad(q, 7, mode='edge'), g, 'valid') for q in par]); an = -PI / 2 - th * TAU; q = [r.uniform(0, TAU) for _ in range(3)]; k = 1 + 0.05 * np.sin(an * 2.3 + q[0]) + 0.04 * np.sin(an * 3.7 + q[1])
        P = np.c_[par[0] + np.cos(an) * par[2] * k, par[1] + np.sin(an) * par[3] * k]; e = P[-1]; P = np.r_[np.array(start, float) / 10, P[2:], np.array([(e[0] + t[0], e[1] + t[1]) for t in tail])]
        C = spline(np.c_[P, np.zeros(len(P))], 5)[:, :2]; S_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; ds = 0.07; m = int(S_[-1] / ds); s.S = np.linspace(0, S_[-1], m); C = np.c_[np.interp(s.S, S_, C[:, 0]), np.interp(s.S, S_, C[:, 1])]; s.L = S_[-1]
        f = np.array([ease((q_ - 0.9) / 1.5) for q_ in s.S]); s.a, s.b = 0.635 + (a - 0.635) * f, 0.075 + (b - 0.075) * f                # flat at the end, bunched up further on
        D = np.linalg.norm(C[:, None] - C[None], axis=2); I = np.arange(m); W_ = s.a[:, None] + s.a[None]; lift = np.where((I[:, None] - I[None] > 1.5 / ds) & (D < W_), (s.b[:, None] + s.b[None]) * 0.86 * np.sqrt(np.clip(1 - (D / W_) ** 2, 0, 1)), -99); far = np.abs(I[:, None] - I[None]) * ds; z = s.b.copy(); g = np.exp(-np.linspace(-2, 2, 11) ** 2); g /= g.sum()
        for _ in range(2 * n + 4): raw = np.maximum(s.b, (z[None] + lift).max(1)); z = (raw[None] - 0.85 * far).max(1); z = np.convolve(np.pad(z, 5, mode='edge'), g, 'valid')
        s.C = np.c_[C, z]; T = np.gradient(s.C, axis=0); s.T = T / np.linalg.norm(T, axis=1)[:, None]; s.roll = wob * np.sin(s.S * 1.3 + q[2]) * f

    def frame(s, q):
        f = lambda M: np.stack([np.interp(q, s.S, M[:, i]) for i in range(M.shape[1])], 1); T = f(s.T); T /= np.linalg.norm(T, axis=1)[:, None]; A = np.cross(T, (0, 0, 1.0)); A /= np.linalg.norm(A, axis=1)[:, None]; N = np.cross(A, T); r = np.interp(q, s.S, s.roll)[:, None]
        return f(s.C), A * np.cos(r) + N * np.sin(r), N * np.cos(r) - A * np.sin(r), np.interp(q, s.S, s.a)[:, None], np.interp(q, s.S, s.b)[:, None]

    def __call__(s, x, q, u, wide=2.4):
        """x runs once round the bunched scarf, 0 is on top."""
        C, A, N, a, b = s.frame(q); t = (x / wide * TAU)[:, None]; sa, ca = np.sin(t), np.cos(t); o = A * sa / a + N * ca / b; o /= np.linalg.norm(o, axis=1)[:, None]
        return C + A * sa * a + N * ca * b + o * (np.asarray(u) + 0.03)[:, None]


def tassels(c, cols, l=1.0, seed=3):
    """The fringe of a heap lies on the ground, and every tassel goes its own way."""
    r = random.Random(seed); C, A, N, _, _ = c.frame(np.array([0.0])); o = -unit(c.T[0]); s = A[0]
    for i in range(8):
        q = i - 3.5; p = C[0] + s * q * -0.152 + v3(0, 0, 0.035); d = unit(o + s * (-0.085 * q + r.uniform(-0.05, 0.05))); e = unit(np.cross((0, 0, 1), d)); w = r.uniform(-0.10, 0.10); m = wool(cols[i], 6); L = l * r.uniform(0.88, 1.08)
        ball(p + d * 0.02 + v3(0, 0, 0.035), (0.092, 0.092, 0.082), m, n=14, m=10)
        for j in range(5):
            k = (j - 2) * 0.034; h = 0.035 if j % 2 else 0.0; tube([p + e * k * 0.5 + v3(0, 0, 0.03), p + d * L * 0.33 + e * (k * 1.1 + w * 0.5) + v3(0, 0, 0.045 + h), p + d * L * 0.70 + e * (k * 1.5 + w) + v3(0, 0, h), p + d * L * r.uniform(0.94, 1.06) + e * (k * 2.1 + w * 0.4) + v3(0, 0, -0.01)], [0.040, 0.050, 0.050, 0.030], m, n=8, s=4)


HEAPS = [dict(start=[(12.0, -15.0), (10.0, -11.2), (5.5, -8.4)], loops=[(-1, 0, 10, 5.5), (2, 0.5, 8, 4.5), (5, 0, 5, 3.5)], seed=3),
         dict(start=[(-19.0, -17.6), (-16.2, -13.8), (-10.5, -10.8)], loops=[(-6, 0, 12, 7), (8, -0.5, 10.5, 6.5), (0, 0.5, 13, 6), (-6.5, 0, 7, 4.5)], seed=5),
         dict(start=[(25.0, -20.0), (22.0, -16.0), (16, -12.4)], loops=[(-11, 0, 14, 8), (12, -1, 13, 8), (-3, 0.5, 18, 8.5), (8, 0, 12, 6.5), (-4, 0, 11, 6), (6.5, 0, 7, 4.5)], seed=8)]


def scarfheap(k):
    """Let down turn upon turn. The end with the fringe has come out in front."""
    h = HEAPS[k]; mir = -1 if h['start'][0][0] < 0 else 1; hue = lambda r: SCARF[(r // RS + 7 - k) % 8]
    with at((0, 0, 0), (0, 0, 0), (mir, 1, 1)):
        c = Rope([(x * mir, y) for x, y in h['start']], [(x * mir, y, a, b) for x, y, a, b in h['loops']], seed=h['seed']); n = int(c.L / (RH / 10)); knitting(0, n - 1, c, hue, wide=24, ns=15, sides=7, along=6, seen=True)
        # what is under the stitches
        S_ = np.arange(0.05, c.L, 0.10); t = np.arange(18) / 18 * 2.4; R = [c(t, np.full(18, s), np.full(18, -0.075)) for s in S_]; col = np.repeat(np.array([mix(hue(int(s / 0.12 + 0.3)), '#3a1c30', 0.22) for s in S_]), 18, axis=0); loft(R, clay(painted=True, rough=0.95, sss=0.0, spec=0.05), col=col)
        tassels(c, SCARF, l=0.95)


# ---------- baked, or looking like it ----------

@cached
def baked(lo='#ffe0a0', mid='#f4ad56', hi='#c8722e', flour=0.0, k=1.0, rough=0.42, coat=0.2, light=0.0):
    """Pale below, golden at the sides, brown on top, whatever its shape."""
    n = Nodes('baked'); L = n.scaled(n.loc(), k); a = n.noise(L, 2.4, 4, 0.62); b = n.noise(L, 15, 4, 0.7); z = n.add('SeparateXYZ', {0: n.add('NewGeometry').outputs['Normal']}).outputs[2]
    t = n.m1('ADD', n.m1('ADD', n.m1('MULTIPLY', z, 0.42), 0.36), n.m1('MULTIPLY', a, 0.30)); c = n.ramp(t, [(0.10, lo), (0.46, mid), (0.92, hi)]); c = n.blend(0.25, c, n.ramp(b, [(0.30, '#b8805a'), (0.6, '#ffffff')]), 'MULTIPLY')
    if flour: c = n.blend(n.m1('MULTIPLY', n.ramp(n.m1('ADD', n.m1('MULTIPLY', z, 0.5), n.m1('MULTIPLY', b, 0.7)), [(0.52, '#000000'), (0.78, '#ffffff')]), flour), c, '#fff8e8')
    n.set(color=c, rough=rough, coat=coat, coatr=0.2, sss=0.08, sssr=(1.0, 0.5, 0.25), ssss=0.15, spec=0.35, normal=n.bump(b, 0.03, 0.5, n.bump(a, 0.10, 0.4)), glow=light, glowc=c); return n.m


def pretzel(k=1.0, mat=None, t=0.19, salt=26, seed=3, icing=None):
    """Arms folded. Round the origin, about 2.1 k wide, facing us."""
    half = [(0.43, -0.10, -0.60, 0.66), (0.25, -0.13, -0.30, 0.74), (0.02, -0.10, 0.02, 0.80), (-0.16, -0.02, 0.20, 0.84), (-0.24, 0.0, 0.44, 0.90), (-0.52, 0, 0.74, 0.98), (-0.84, 0, 0.56, 1.0), (-0.90, 0, 0.10, 1.04), (-0.62, 0, -0.42, 1.16), (0.0, 0, -0.66, 1.34)]
    P = np.array(half); Q = np.r_[P, (P[:-1] * (-1, 1, 1, 1))[::-1]]; q = t / 0.19; Q[:, 1] = np.array([-0.27, -0.25, -0.16, -0.04, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0, 0.06, 0.13, -0.08, -0.25]) * q; m = mat or baked(k=2.2); C = spline(Q, 7); r = random.Random(seed)
    with at(k=k):
        o = tube(C[:, :3], C[:, 3] * t, m, n=20, raw=True); T, A, B = frames(C[:, :3], (0, 1, 0)); g = clay('#ffffff', rough=0.35, sss=0.2)
        for i in range(salt): j = int(lerp(8, len(C) - 9, (i + r.uniform(0.1, 0.9)) / salt)); a = r.uniform(-1.0, 1.0); p = C[j, :3] - A[j] * C[j, 3] * t * cos(a) * 1.0 + B[j] * C[j, 3] * t * sin(a); q = r.uniform(0.028, 0.045); box(p, (q, q, q), g, bev=0.006, rot=(r.uniform(0, 3), r.uniform(0, 3), r.uniform(0, 3)))
    return o


# ---------- snow on a dormer ----------

def capdormer():
    """Lies on the round hat of a dormer: the hat's upper edge is y = 3.5 - 27 sin(pi t) ** 0.75, x = -22 + 212 t."""
    f = lambda t: (-22 + 212 * t, 3.5 - 27 * max(0, sin(PI * t)) ** 0.75); r = random.Random(12); q = [r.uniform(0, TAU) for _ in range(9)]
    D = np.array([f(t) for t in np.linspace(0.006, 0.994, 1200)]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D, axis=0), axis=1))]; n = 150; S_ = np.linspace(0, L[-1], n + 1); X, Y = np.interp(S_, L, D[:, 0]), np.interp(S_, L, D[:, 1]); R = []; d0, d1 = -2.75, 0.4
    for i, s in enumerate(S_):
        x, y = X[i], Y[i]; j0, j1 = max(0, i - 2), min(n, i + 2); tx, ty = X[j1] - X[j0], Y[j1] - Y[j0]; k = math.hypot(tx, ty); nx, ny = ty / k * 0.75, -tx / k; k = math.hypot(nx, ny); nx, ny = nx / k, ny / k; w = min(s, L[-1] - s)
        T = 6.5 + 0.9 * sin(s * 0.060 + q[0]) + 0.6 * sin(s * 0.137 + q[1]) + 0.32 * sin(s * 0.31 + q[2]); e = sqrt(max(0.003, 1 - max(0, 1 - w / 7.5) ** 2)); T *= e * (0.80 + 0.20 * ease(w / 40))
        dr = (1.0 + 0.9 * sin(s * 0.085 + q[3]) + 0.7 * sin(s * 0.21 + q[4]) + 0.35 * sin(s * 0.47 + q[5])); dr = max(0.15, dr) * e; lip = (0.40 + 0.08 * sin(s * 0.17 + q[6])) * (0.35 + 0.65 * e)
        prof = [(0, d1), (T * 0.7, d1), (T * 0.94, d1 - 0.5), (T, d1 - 1.4), (T * 0.985, d0 + 0.75), (T * 0.90, d0 + 0.22), (T * 0.70, d0 - lip * 0.55), (T * 0.42, d0 - lip * 0.95), (T * 0.12, d0 - lip), (-dr * 0.55, d0 - lip * 0.86), (-dr, d0 - lip * 0.45), (-dr * 0.8, d0 - 0.02), (0, d0 + 0.05)]
        R.append([E(x + nx * o, y + ny * o, d) for o, d in prof][::-1])
    loft(R, snow(k=1.1), sub=1)


# ---------- two more windows ----------

def sashhome():
    """White wood, one upright: the girls' own window on the ground floor."""
    up, along, bead = oldpaint(axis=2, wear=0.08, near=0.03), oldpaint(axis=0, wear=0.12, near=0.03), clay('#fff6ea', rough=0.5, sss=0, lumps=0.6); g = 0.8
    board(-3, -3, 3 - g, 59, 0, 0.4, up, seed=1); board(89 + g, -3, 95, 59, 0, 0.4, up, seed=2); board(44.6 + g, 3 - g, 47.4 - g, 53 + g, 0.0, 0.4, up, seed=3)
    board(3 - g, -3, 89 + g, 3 - g, 0.012, 0.4, along, seed=4); board(3 - g, 53 + g, 89 + g, 59, 0.012, 0.4, along, seed=5)
    bump = lambda x, c, w, h: h * max(0, 1 - abs(x - c) / w) ** 2.1
    for k, (a, b) in enumerate(((3, 44.6), (47.4, 89))):
        rim(a, 3, False, [(0, 0.4), (0, 0.14), (0.16, 0.10), (g * 0.86, -0.016), (g + 0.1, -0.016), (g + 0.1, 0.08)], bead, b - a, 50)
        snowline(a, b, 53.2, -0.01, 0.34, lambda x: 0.9 + 0.25 * sin(x * 0.17 + 2 + k) + bump(x, a, 14 if k == 0 else 8, 6.4 if k == 0 else 3.0) + bump(x, b, 8 if k == 0 else 12, 2.8 if k == 0 else 5.6), lip=0.06, ends=(0, 0), seed=16 + k)


@cached
def slimy():
    """Algae: soft, green, a little wet."""
    n = Nodes('slimy'); L = n.loc(); a = n.noise(L, 5, 4, 0.65); b = n.noise(L, 26, 4, 0.7); c = n.ramp(a, [(0.32, '#3f9a4e'), (0.50, '#6cc055'), (0.70, '#b4de6a')]); n.set(color=c, rough=0.42, coat=0.35, coatr=0.2, sss=0.15, sssr=(0.4, 1.0, 0.3), ssss=0.2, normal=n.bump(b, 0.05, 0.8), glow=0.08, glowc=c); return n.m


def sashfish():
    """Brass, riveted and tight, because the flat behind it is full of water. It has been for some time: things grow on it."""
    b, hi, wet = brass('#ffcf68', rough=0.24, light=0.12, stain=0.35), brass('#ffd888', rough=0.2, light=0.18), gloss('#dff3ff', rough=0.03, coat=1.0); r = random.Random(5); F = lambda a: a[0] + (a[1] - a[0]) * r.random()
    rim(5, 5, False, [(0, 0.5), (0, 0.04), (0.22, -0.06), (0.65, -0.10), (1.10, -0.06), (1.25, 0.02), (3.70, 0.02), (3.85, -0.03), (4.4, -0.05), (9, -0.05)], b, 158, 112)
    for sx, sy, cx, cy in ((1, 1, 5, 5), (-1, 1, 163, 5), (1, -1, 5, 117), (-1, -1, 163, 117)):          # plates across the corners
        P = [(cx - sx * 1.0, cy - sy * 1.0), (cx + sx * 6.0, cy - sy * 1.0), (cx + sx * 6.0, cy + sy * 0.2)] + [(cx + sx * (6.0 - 5.8 * sin(a)), cy + sy * (6.0 - 5.8 * cos(a))) for a in np.linspace(0.05, PI / 2 - 0.05, 9)] + [(cx + sx * 0.2, cy + sy * 6.0), (cx - sx * 1.0, cy + sy * 6.0)]; q = [E(x, y, -0.07) for x, y in P]; slab([(p[0], p[2]) for p in q], 0.10, b, y=-0.12, bev=0.03); screw(cx + sx * 0.75, cy + sy * 0.75, -0.12, 0.10, hi)
    for i in range(14): x = 11 + i * (146 / 13); [screw(x, y, 0.02, 0.095, hi) for y in (2.45, 119.55)]
    for i in range(9): y = 15.5 + i * (91 / 8); [screw(x, y, 0.02, 0.095, hi) for x in (2.45, 165.55)]
    # what grows: thick below, thin above
    G = []; edge = [(x, 117.2, 0, -1) for x in np.arange(6, 162, 1.7)] + [(5 - 0.2, y, 1, 0) for y in np.arange(12, 117, 2.2)] + [(163.2, y, -1, 0) for y in np.arange(12, 117, 2.2)] + [(x, 4.8, 0, 1) for x in np.arange(7, 162, 3.0)]
    for x, y, nx, ny in edge:
        k = (0.45 + 0.55 * clamp((y - 20) / 97)) * (0.70 + 0.55 * sin(x * 0.11 + 1) * sin(y * 0.09 + 0.4) + 0.25 * sin(x * 0.31 + y * 0.2)); near = min(abs(x - 5), abs(163 - x)) / 22; k *= 1 + 0.55 * max(0, 1 - near) * (y > 90)
        if k < 0.30: continue
        q = 1.35 * k * F((0.75, 1.2)); G.append(ball(E(x + F((-0.6, 0.6)) + nx * q * 0.25, y + ny * q * 0.35 + F((-0.3, 0.3)), -0.02), (q / 10, 0.11, q / 10), slimy(), n=14, m=9))
    fuse(G, slimy(), voxel=0.032, smooth=2); hues = [felt(h, sheen=0.3, rough=0.6) for h in ('#58b45a', '#86cc5c', '#3f9c62')]
    for i in range(46):          # fronds, all leaning the same way: there is a current
        side = i % 5; x = F((6.5, 34)) if side < 2 else F((132, 161.5)) if side < 4 else F((36, 130)); h = F((3.0, 8.5)) * (1.0 if side < 4 else 0.55) * (1.25 if min(x - 5, 163 - x) < 9 else 1.0); s = F((0.4, 1.3)); d = -0.02 + 0.05 * (i % 3); tube([E(x, 117.6, d), E(x + s * 0.2, 117.4 - h * 0.35, d), E(x + s * 1.2, 117.4 - h * 0.7, d), E(x + s * 0.8, 117.4 - h, d)], [0.055, 0.075, 0.062, 0.018], hues[i % 3], n=8, s=5, flat=(1, 0.45), side=(1, 0, 0))
    # water on the brass: drops, and some that have run
    for i in range(34): a = r.random(); x, y = ((F((4, 164)), r.choice((1.6, 3.4, 118.2, 120.6))) if a < 0.62 else (r.choice((1.3, 3.5, 164.5, 166.7)), F((8, 114)))); q = F((0.035, 0.075)); ball(E(x, y, 0.01), (q, q * 0.75, q * 1.15), wet, n=14, m=10)
    for x, y, l in ((1.7, 22, 5), (3.3, 58, 7), (165.9, 40, 6), (164.6, 80, 5), (1.9, 92, 4)): tube([E(x, y, 0.0), E(x + 0.1, y + l * 0.6, 0.0), E(x, y + l, -0.02)], [0.018, 0.030, 0.075], wet, n=10, s=4)
    for x, q in ((28, 0.075), (61, 0.10), (97, 0.07), (131, 0.09)): lathe_in(E(x, 5.3, -0.03), [(0.0, 0.03), (q * 0.45, 0.0), (q * 0.75, -q * 0.9), (q, -q * 1.8), (q * 0.75, -q * 2.5), (0.0, -q * 2.8)], wet)


def lathe_in(c, prof, mat, n=22, s=3, **k):
    with at(c): return lathe(prof, mat, n=n, s=s, **k)


# ---------- signs ----------

def rrect(w, h, r, g=0.0, n=7):
    """A rectangle with round corners round the origin, as (x, z); g: how far inside its edge."""
    a, b, r = w / 2 - g, h / 2 - g, max(0.03, r - g); return [(sx * (a - r) + r * cos(t), sz * (b - r) + r * sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, -PI / 2)) for t in np.linspace(t0, t0 + PI / 2, n)]


def glyph(ch, size, depth, bev):
    """One letter as points and faces: it faces us and stands on z = 0."""
    o = text(ch, size, clay('#ffffff'), depth=depth, bev=bev, align='LEFT'); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); n = len(me.vertices); V = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); F = [tuple(p.vertices) for p in me.polygons]
    k = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.curves.remove(k); bpy.data.meshes.remove(me); return np.c_[V[:, 0], -V[:, 2], V[:, 1]], F


def sawn_a(h, d):
    """The font makes its A of two outlines that overlap, and Blender fills the wrong part of them. So this one is sawn by hand, in one piece."""
    w, s, t, z1, z2 = 0.77 * h, 0.23 * h, 0.14 * h, 0.16 * h, 0.33 * h; zi = (w / 2 - s) / (w / 2 - t) * h; x1, x2 = [s + (w / 2 - s) * z / zi for z in (z1, z2)]
    P = [(0, 0), (s, 0), (x1, z1), (w - x1, z1), (w - s, 0), (w, 0), (w / 2 + t, h), (w / 2 - t, h), (x2, z2), (w - x2, z2), (w / 2, zi)]; n = len(P); f = [(0, 1, 2, 8, 10, 7), (4, 5, 6, 10, 9, 3), (7, 10, 6), (2, 3, 9, 8)]
    return np.array([(x, y, z) for y in (-d, d) for x, z in P], float), f + [tuple(i + n for i in q[::-1]) for q in f] + [(b, a, a + n, b + n) for o in ((0, 1, 2, 3, 4, 5, 6, 7), (8, 10, 9)) for a, b in zip(o, o[1:] + o[:1])]


def lettering(word, high, mat, depth=0.10, bev=0.02, gap=0.16, blank=0.36, wonk=0.0, seed=1):
    """Letters cut out one by one, so that every one can stand a little askew. `high` is the height of a capital; the middle of the word is the origin."""
    V, _ = glyph('H', 1.0, 0.0, 0.0); z0, cap = V[:, 2].min(), np.ptp(V[:, 2]); size = high / cap; z0 *= size; r = random.Random(seed); L, x = [], 0.0
    for ch in word:
        if ch == ' ': x += blank * high; continue
        own = ch == 'A'; V, F = sawn_a(high + 2 * bev, depth + bev) if own else glyph(ch, size, depth, bev); a, b = V[:, 0].min(), V[:, 0].max(); L.append((V - (a, 0, (bev if own else z0) + high / 2), F, x, b - a, bev if own else 0)); x += b - a + gap * high
    x -= gap * high; out = []
    for i, (V, F, p, w, q) in enumerate(L):
        with at((p - x / 2 + w / 2, 0, r.uniform(-1, 1) * wonk * 0.25), (0, r.uniform(-1, 1) * wonk, 0)):
            c = v3(-w / 2 + i * 3.7, 0, 0)          # every letter has its own piece of grain
            with at(-v3(i * 3.7, 0, 0)): mk(V + c, F, mat, smooth=True, sharp=32, bev=q)
        out.append((p - x / 2, w))
    return out, x


def chain(p, q, mat, l=0.16, r=0.030):
    """Links from p to q, every other one seen from its edge."""
    p, q = v3(*p), v3(*q); d = q - p; L = np.linalg.norm(d); n = max(2, int(round(L / (l * 1.30)))); t = unit(d); s = unit(np.cross(t, (0, 1, 0)))
    for i in range(n):
        c = p + d * (i + 0.5) / n; h = L / n / 2 + r * 1.1; w = s if i % 2 == 0 else unit(np.cross(t, s)); ring([c + t * h * cos(a) + w * h * (0.60 if i % 2 == 0 else 0.55) * sin(a) for a in np.arange(14) / 14 * TAU], r, mat, n=8, s=1, side=np.cross(t, w))


ENAMEL = lambda hex, wear=0.045: oldpaint(hex, '#8a5648', wear=wear, rough=0.10, dirt=0.05, coat=1.0, near=0.10)


def plaque(line):
    """A plate of blue enamel, a little chipped, hung up by two chains. The origin is the middle of its upper edge."""
    w, h = 5.4, 3.0 / CT; bl, wh, ye = ENAMEL('#2f74e0'), gloss('#fffaf0', rough=0.12, coat=1.0), gloss('#ffe28a', rough=0.15, coat=1.0); ir = brass('#e8b550', light=0.14)
    with at((0, 0, -h / 2)):
        loft([[(x, y, z) for x, z in rrect(w, h, 0.42, g)] for g, y in ((0.06, 0.10), (0.0, 0.07), (0.0, 0.0), (0.05, -0.05), (0.30, -0.075), (0.80, -0.105), (1.30, -0.12))][::-1], bl, sharp=50, sub=0)
        ring([(x, -0.074, z) for x, z in rrect(w, h, 0.42, 0.235, 9)], 0.042, wh, n=8, s=1, flat=(0.45, 1.0), side=(0, 1, 0))
        with at((0, -0.112, 0.62)): lettering(line, 0.56, wh, depth=0.012, bev=0.006, gap=0.15, blank=0.42)
        with at((0, -0.118, -0.46)): lettering('22 – 7', 0.90, wh, depth=0.012, bev=0.008, gap=0.14, blank=0.10)
        with at((-1.95, -0.10, -0.46), (0, rad(-18), 0)): slab([(0.36 * cos(a) - 0.05, 0.36 * sin(a)) for a in np.linspace(0.92, TAU - 0.92, 26)] + [(0.13 + 0.285 * cos(a), 0.285 * sin(a)) for a in np.linspace(TAU - 1.44, 1.44, 20)], 0.03, ye, y=-0.03, bev=0.006)
        for x, z, k in ((1.86, -0.24, 0.20), (2.14, -0.66, 0.12), (1.62, -0.74, 0.10)): slab([(x + cos(PI / 2 + i * PI / 5) * (k if i % 2 == 0 else k * 0.46), z + sin(PI / 2 + i * PI / 5) * (k if i % 2 == 0 else k * 0.46)) for i in range(10)], 0.03, ye, y=-0.115, bev=0.004)
        for s in (-1, 1):          # eyes for the chains, and the chains
            with at((2.05 * s, -0.045, h / 2 - 0.19)): hoop(0.095, 0.035, ir, axis='y', m=22, n=8); ball((0, 0.02, 0), (0.07, 0.02, 0.07), ink('#26406a'), n=12, m=8)
            tube([(2.05 * s, -0.03, h / 2 - 0.11), (2.05 * s, -0.09, h / 2 + 0.0), (2.05 * s, -0.03, h / 2 + 0.075), (2.05 * s, 0.03, h / 2 + 0.0), (2.05 * s, 0.05, h / 2 - 0.10)], 0.030, ir, n=8, s=4); chain((2.05 * s, 0, h / 2 + 0.05), (2.05 * s, 0, h / 2 + 0.05 + 0.46), ir)
        snowline(-17.5, 17.5, -h / 2 * CT * 10 + 0.4, -0.03, 0.09, lambda x: 1.55 + 0.45 * sin(x * 0.21 + 1.0) + 0.25 * sin(x * 0.52), lip=0.06, droop=0.08, seed=4)
    return {'hook-l': pic((-2.05, 0, 0.51)), 'hook-r': pic((2.05, 0, 0.51))}


@cached
def gilt(hex='#ffc83e', under='#c98f52'):
    """Gold paint on wood, rubbed off along the edges."""
    n = Nodes('gilt'); L = n.loc(); brush = n.noise(n.scaled(L, (9, 9, 0.9)), 1.0, 4, 0.62); a = n.noise(L, 1.7, 3); chip = n.noise(L, 7.5, 5, 0.72); e = n.add('AmbientOcclusion', {'Distance': 0.06}, inside=True, samples=8).outputs[1]
    w = n.ramp(n.m1('ADD', n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, e), 1.15), n.m1('MULTIPLY', chip, 0.75)), [(0.80, '#000000'), (0.85, '#ffffff')]); c = n.blend(0.35, lin(hex), n.ramp(brush, [(0.32, '#e0914a'), (0.56, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.25, c, n.ramp(a, [(0.35, '#d89a5a'), (0.62, '#ffffff')]), 'MULTIPLY')
    c = n.blend(w, c, n.blend(0.4, lin(under), n.ramp(brush, [(0.3, '#8a6248'), (0.6, '#ffffff')]), 'MULTIPLY')); n.set(color=c, metal=n.blend(w, (0.45, 0.45, 0.45, 1), (0, 0, 0, 1)), rough=0.30, coat=0.35, coatr=0.15, spec=0.4, normal=n.bump(brush, 0.02, 0.35, n.bump(w, 0.02, -0.5)), glow=n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, w), 0.16), glowc=lin('#ffb43a')); return n.m


def letters(word):
    """For the board over the bakery. Cut out of wood by somebody who is better at rolls."""
    h = 1.3 / CT; lettering(word, h - 0.14, gilt(), depth=0.13, bev=0.045, gap=0.20, wonk=rad(1.6), seed=len(word))


# ---------- the pretzel ----------

@cached
def forged(hex='#5f8f88', light=0.05):
    """Iron from the smithy, painted, with a rubbed edge."""
    n = Nodes('forged'); L = n.loc(); a = n.noise(L, 5, 4, 0.6); b = n.noise(L, 18, 4, 0.7); e = n.add('AmbientOcclusion', {'Distance': 0.06}, inside=True, samples=8).outputs[1]; c = n.blend(0.32, lin(hex), n.ramp(a, [(0.32, '#8a8aa0'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.ramp(n.m1('ADD', n.m1('SUBTRACT', 1.0, e), n.m1('MULTIPLY', b, 0.5)), [(0.62, '#000000'), (0.80, '#ffffff')]), c, '#b4d2ca'); n.set(color=c, rough=0.38, coat=0.35, coatr=0.2, spec=0.45, normal=n.bump(b, 0.03, 0.5, n.bump(a, 0.05, 0.4)), glow=light, glowc=lin(hex)); return n.m


def spiral(c, R, turns, r, mat, a0=0.0, s=1, r1=None, eye=True, y=0.0, inner=0.16, **k):
    """A curl in the plane of the picture: it begins at the angle a0 on the radius R and winds inwards, s = 1 against the clock."""
    n = int(22 * turns); A = np.linspace(0, 1, n); P = [(c[0] + cos(a0 + s * TAU * turns * t) * lerp(R, R * inner, t ** 0.85), y, c[1] + sin(a0 + s * TAU * turns * t) * lerp(R, R * inner, t ** 0.85)) for t in A]; o = tube(P, [r, r, r * 0.9, r1 or r * 0.75], mat, n=10, s=2, **k)
    if eye: ball(P[-1], (r1 or r * 0.75) * 1.55, mat, n=14, m=10)
    return P


def pretzelsign():
    """Gilded, and as big as a cushion. The origin is the hook it hangs from."""
    m = baked(lo='#ffe39a', mid='#ffbe48', hi='#e8902e', k=1.1, rough=0.22, coat=0.8, light=0.10); ir = brass('#e8b550', light=0.14); k = 1.185; c = -2.02
    with at((0, 0, c)):
        pretzel(k, m, t=0.20, salt=34, seed=9)
        for s in (-1, 1):
            z = 0.94 * k + 0.02
            with at((0.55 * s * k, 0, z)): hoop(0.10, 0.034, ir, axis='x', m=20, n=8)
            chain((0.55 * s * k, 0, z + 0.07), (0.05 * s, 0, -c - 0.10), ir, l=0.15, r=0.028)
            fuse([ball((s * k * x, y, k * z_), (a, b, h), snow(), n=18, m=12, rot=(0, s * q, 0)) for x, y, z_, a, b, h, q in ((0.52, -0.02, 0.925, 0.30, 0.19, 0.075, 0.0), (0.74, -0.02, 0.875, 0.22, 0.18, 0.07, 0.55), (0.34, 0.0, 0.86, 0.14, 0.15, 0.055, -0.6))], snow(k=1.1), voxel=0.035, smooth=4)
    hoop(0.105, 0.036, ir, axis='y', m=24, n=8)


def pretzelarm():
    """Wrought iron, 30 long. The origin is where it meets the wall."""
    m, g = forged(), brass('#ffd070', light=0.18); X = 2.86; z = lambda y: -y / 10 / CT
    slab([(0.0, z(-8)), (0.24, z(-6.6)), (0.24, z(11.6)), (0.0, z(13))], 0.30, m, y=-0.15, bev=0.04)
    for y in (-5.0, 10.0): ball((0.25, 0, z(y)), (0.06, 0.09, 0.09), g, n=14, m=10)
    tube([(0.1, 0, 0), (1.2, 0, 0.02), (X, 0, 0)], [0.10, 0.095, 0.085], m, n=12, s=6); ball((X + 0.03, 0, 0.0), 0.145, g, n=20, m=14)
    # the big curl that carries it, a small one above, and leaves
    c = (2.14, z(4.2)); P = [(0.14, 0, z(10.2)), (0.60, 0, z(10.0)), (1.14, 0, z(7.6)), (1.52, 0, z(4.4))] + [(c[0] + cos(a) * r_, 0, c[1] + sin(a) * r_) for a, r_ in [(lerp(2.75, -4.4, t), lerp(0.42, 0.11, t ** 0.9)) for t in np.linspace(0.08, 1, 15)]]; tube(P, [0.085] * 5 + [0.08, 0.075, 0.07, 0.065, 0.06, 0.055, 0.05], m, n=10, s=5); ball(P[-1], 0.095, g, n=14, m=10)
    c = (0.60, z(5.0)); Q = [(1.02, 0, z(8.2))] + [(c[0] + cos(a) * r_, 0, c[1] + sin(a) * r_) for a, r_ in [(lerp(-0.35, 5.2, t), lerp(0.31, 0.09, t ** 0.9)) for t in np.linspace(0, 1, 12)]]; tube(Q, [0.05, 0.065, 0.065, 0.06, 0.055, 0.05, 0.045], m, n=10, s=4); ball(Q[-1], 0.08, g, n=14, m=10)
    T = [(0.16, 0, z(-6.0)), (0.62, 0, z(-6.4)), (0.98, 0, z(-3.2)), (1.42, 0, z(-0.9))]; tube(T, [0.07, 0.07, 0.065, 0.05], m, n=10, s=7); c = (1.12, z(-5.0)); C = [(0.66, 0, z(-6.2))] + [(c[0] + cos(a) * r_, 0, c[1] + sin(a) * r_) for a, r_ in [(lerp(2.0, -3.6, t), lerp(0.25, 0.07, t ** 0.9)) for t in np.linspace(0, 1, 12)]]; tube(C, [0.05, 0.058, 0.055, 0.05, 0.045, 0.04], m, n=10, s=4); ball(C[-1], 0.07, g, n=14, m=10)
    for (x, y), a, l in (((1.36, 5.6), 35, 0.44), ((1.52, 4.2), -60, 0.40), ((1.12, -2.2), 62, 0.34)): d = v3(cos(rad(a)), 0, sin(rad(a))); o = v3(x, 0, z(y)); tube([o, o + d * l * 0.45, o + d * l], [0.03, 0.095, 0.015], forged('#79aca0'), n=10, s=5, flat=(1, 0.45), side=(d[2], 0, -d[0]))
    for x in (0.95, 1.9): hoop_x(x, 0.105, 0.03, g)
    # the hook, and snow on top
    tube([(2.55, 0, -0.06), (2.55, 0, -0.20), (2.66, 0, -0.29), (2.66, 0, -0.20)], [0.045, 0.045, 0.04, 0.025], g, n=9, s=5)
    snowline(4.5, 12.0, -0.9, -0.07, 0.07, lambda x: 1.15 + 0.3 * sin(x), lip=0.03, droop=0.03, seed=3); snowline(14.5, 25.5, -0.9, -0.07, 0.07, lambda x: 1.35 + 0.35 * sin(x * 0.8 + 1), lip=0.03, droop=0.04, seed=8)
    return {'hook': pic((2.585, 0, -0.25))}


def hoop_x(x, R, r, mat, z=0.0):
    with at((x, 0, z)): return hoop(R, r, mat, axis='x', m=20, n=8)


# ---------- on the roof ----------

def aerial():
    """It has not caught a picture for years, only birds. The origin is its foot."""
    al, dk, red = gloss('#eaf0f8', rough=0.28, coat=0.4), forged('#93a0c2'), gloss('#ff6a52', rough=0.3); zb = 47.5 / 10 / CT; tw = Bunch_(); r = random.Random(4)
    lathe([(0, 0), (0.42, 0.0), (0.44, 0.06), (0.36, 0.12), (0.17, 0.18), (0.14, 0.42), (0.0, 0.43)], dk, n=30)
    for a in (rad(200), rad(340), rad(270)): tube([(cos(a) * 0.62, sin(a) * 0.5, 0.03), (0, 0, 1.12)], 0.045, dk, n=8, s=1); ball((cos(a) * 0.62, sin(a) * 0.5, 0.04), 0.08, dk, n=10, m=8)
    tube([(0, 0, 0.1), (0.02, 0, 2.6), (0, 0, zb + 0.35)], [0.085, 0.078, 0.07], al, n=14, s=5); ball((0, 0, zb + 0.40), 0.10, red, n=14, m=10)
    for z in (1.12, 2.75): lathe([(0.075, z - 0.08), (0.12, z - 0.07), (0.12, z + 0.07), (0.075, z + 0.08)], dk, n=20)
    with at((0, 0, zb), (0, rad(-2.5), 0)):          # the boom and its rods, shorter and shorter
        tube([(-2.08, 0, 0), (2.18, 0, 0)], 0.066, al, n=12, s=2); [ball((x, 0, 0), 0.085, red, n=12, m=9) for x in (-2.10, 2.20)]; box((0, -0.02, 0), (0.30, 0.22, 0.24), dk, bev=0.05)
        for i, x in enumerate((-1.92, -0.62, 0.42, 0.98, 1.50, 1.98)):
            l = (1.22, 0, 0.94, 0.84, 0.74, 0.64)[i]
            if l: tilt = (0, 0, 0, 0.13, 0, -0.05)[i]; tube([(x - tilt, -0.02, -l), (x, -0.02, 0), (x + tilt * 0.5, -0.02, l)], 0.047, al, n=10, s=3); [ball((x + tilt * (0.5 if q > 0 else -1) * 1.0, -0.02, l * q), 0.066, red, n=10, m=8) for q in (-1, 1)]
            else: ring([(x + 0.13 * cos(a), -0.02, h + 0.13 * sin(a)) for a, h in [(t, 0.90) for t in np.linspace(0, PI, 7)] + [(PI, q) for q in (0.75, 0.4, 0.0, -0.4, -0.75)] + [(t, -0.90) for t in np.linspace(PI, TAU, 7)] + [(TAU, q) for q in (-0.75, -0.4, 0.0, 0.4, 0.75)]], 0.047, al, n=10, s=2, side=(0, 1, 0))
    # the nest, with the bed made for spring
    with at((0.10, -0.02, zb + 0.06)):
        for i in range(150):
            t = i * 2.4; v = r.random(); R = 0.40 + 0.24 * v ** 0.7; z = 0.03 + 0.36 * v + r.uniform(-0.04, 0.05); a1 = t + r.uniform(0.5, 1.0); tw.add([(cos(t) * R, sin(t) * R * 0.85, z), (cos((t + a1) / 2) * (R + 0.05), sin((t + a1) / 2) * (R + 0.05) * 0.85, z + r.uniform(-0.03, 0.06)), (cos(a1) * R, sin(a1) * R * 0.85, z + r.uniform(-0.05, 0.05))], r.uniform(0.018, 0.034), i % 3)
        tw.done([wood(h, rough=0.8, coat=0) for h in ('#c99a62', '#e0b880', '#a87a4c')]); lathe([(0.0, 0.0), (0.36, 0.02), (0.53, 0.20), (0.60, 0.36), (0.50, 0.38), (0.30, 0.28), (0, 0.26)], wood('#b98a58', rough=0.9, coat=0), n=30, s=2)
        ball((-0.22, -0.05, 0.42), (0.20, 0.20, 0.085), cloth('#fffaf0', wrinkle=0.8, uv=False), n=20, m=12, rot=(rad(12), rad(16), 0)); ball((0.16, -0.10, 0.39), (0.34, 0.34, 0.10), cloth('#ff8a7a', '#fff3e0', 'check', (7, 7), wrinkle=0.5, uv=False), n=26, m=14, rot=(rad(14), rad(-6), 0))
        for a, z, h in ((-1.0, 0.36, '#fff6e8'), (-2.2, 0.33, '#bfe0ff')): d = v3(cos(a), 0, 0.75); o = v3(cos(a) * 0.52, sin(a) * 0.48, z); tube([o, o + unit(d) * 0.17, o + unit(d) * 0.34], [0.02, 0.062, 0.02], felt(h), n=9, s=4, flat=(1, 0.4), side=(d[2], 0, -d[0]))
    dome_(0.40, 0.14, 0.42, 0.0); [snowline(a, b, -zb * CT * 10 - 0.6 + c_, -0.05, 0.05, lambda x: 0.95 + 0.25 * sin(x * 0.9), lip=0.025, droop=0.03, seed=int(a + 40)) for a, b, c_ in ((-17.5, -8.0, 0.55), (11.2, 14.2, -0.5))]
    with at((0, 0, zb), (0, rad(-2.5), 0)): return {'nest': pic((0.10, -0.1, 0.45)), 'perch': pic((-1.25, 0, 0.12)), 'top': pic((-1.92, 0, 1.28))}


class Bunch_:
    """Many bent twigs in a few meshes, one for every hue."""
    def __init__(s): s.L = {}

    def add(s, P, r, hue): s.L.setdefault(hue, []).append((P, r))

    def done(s, mats):
        for h, L in s.L.items():
            V, F, n = [], [], 0
            for P, r in L:
                C = spline(np.asarray(P, float), 4); T, A, B = frames(C); a = np.arange(6) / 6 * TAU; k = np.full(len(C), r); k[0] = k[-1] = r * 0.5; q = (C[:, None] + k[:, None, None] * (np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * B[:, None])).reshape(-1, 3); f, _ = grid(len(C), 6, True); V.append(q); F += [tuple(x) for x in f + n] + [tuple(range(n, n + 6))[::-1], tuple(range(n + len(q) - 6, n + len(q)))]; n += len(q)
            mk(np.concatenate(V), F, mats[h % len(mats)])


def dome_(R, t, z, hole=0.0, n=30):
    """A little snow round the foot of something."""
    return lathe([(R + 0.10, z - 0.40), (R + 0.16, z - 0.36), (R + 0.10, z - 0.28), (R * 0.70, z - 0.21), (0.12, z - 0.16)][::1], snow(k=1.1), n=n, s=2, wave=lambda a, h: 0.10 * np.cos(a * 2 + 0.6) + 0.06 * np.cos(a * 3))


@cached
def tinplate(hex, shine=0.0, worn=True):
    """Painted tin. A band of light lies across it; shine says where. Small pieces are not worn: they would be nothing but edge."""
    n = Nodes('tinplate'); L = n.loc(); sp = n.add('SeparateXYZ', {0: L}); a = n.noise(L, 2.2, 4, 0.6); b = n.noise(L, 14, 4, 0.7); e = n.add('AmbientOcclusion', {'Distance': 0.05}, inside=True, samples=8).outputs[1]
    c = n.blend(0.22, lin(hex), n.ramp(a, [(0.32, '#a89098'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.ramp(n.m1('ADD', n.m1('SUBTRACT', 1.0, e), n.m1('MULTIPLY', b, 0.5)), [(0.64, '#000000'), (0.78, '#ffffff')]), c, '#c89a72') if worn else c
    g = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('ADD', n.m1('MULTIPLY', sp.outputs[0], 0.80), n.m1('MULTIPLY', sp.outputs[2], 0.60)), 1.35 + shine)); g = n.m1('ADD', g, n.m1('MULTIPLY', a, 0.25)); g = n.ramp(g, [(0.18, '#ffffff'), (0.52, '#000000')]); c = n.blend(n.m1('MULTIPLY', g, 0.42), c, '#fffdf0')
    n.set(color=c, metal=0.12, rough=0.30, coat=0.5, coatr=0.15, spec=0.45, normal=n.bump(b, 0.02, 0.35, n.bump(a, 0.10, 0.35)), glow=n.m1('ADD', 0.06, n.m1('MULTIPLY', g, 0.10)), glowc=c); return n.m


def weathercock(back=False):
    """Cut out of tin and painted like the paper cocks of Lowicz. The origin is the pivot below him. He looks right; from the back, left."""
    sh = -0.75 if back else 0.25; t = lambda h: tinplate(h, sh, False); gold, red, teal, cream, org, blue = [t(h) for h in ('#ffcb4a', '#f0503f', '#45b5a8', '#fff3dc', '#ff9a4a', '#5a93e0')]; ir, br = forged(), brass('#ffd070', light=0.18)
    with at((0, 0, 0), (0, 0, PI + rad(10) if back else rad(-10))):
        # what he turns on
        lathe([(0.0, 0.0), (0.10, 0.0), (0.15, 0.05), (0.15, 0.15), (0.08, 0.20), (0.07, 0.62), (0.0, 0.64)], br, n=24, s=2); za = 0.60
        tube([(-1.36, 0, za), (1.20, 0, za)], 0.060, ir, n=12, s=2); slab([(1.12, za - 0.27), (1.72, za), (1.12, za + 0.27), (1.26, za)], 0.10, red, y=-0.05, bev=0.03); ball((0, 0, za), 0.125, br, n=18, m=12)
        for i in range(3): x = -1.60 + i * 0.17; slab([(x, za + 0.24), (x + 0.12, za + 0.24), (x + 0.30, za), (x + 0.12, za - 0.24), (x, za - 0.24), (x + 0.18, za)], 0.08, (red, gold, red)[i], y=-0.04, bev=0.02)
        # tail: six feathers, the long ones bend over
        TL = [((-0.42, 1.44), (-0.86, 1.62), (-1.20, 1.46), (-1.36, 1.12)), ((-0.42, 1.52), (-0.92, 1.92), (-1.34, 1.84), (-1.56, 1.48)), ((-0.38, 1.60), (-0.86, 2.24), (-1.32, 2.28), (-1.62, 1.92)), ((-0.32, 1.66), (-0.70, 2.48), (-1.16, 2.66), (-1.52, 2.42)), ((-0.24, 1.70), (-0.46, 2.52), (-0.82, 2.84), (-1.18, 2.80))]
        for i, P in enumerate(TL): o = 0.035 * (i % 2); tube([(x, o, z) for x, z in P], [0.13, 0.175, 0.17, 0.075], (teal, red, gold, blue, org)[i], n=14, s=7, flat=(1, 0.34), side=(0.001, 0, 1)); [ball((q[0], o + s * 0.052, q[1]), (0.052, 0.022, 0.052), cream, n=10, m=7) for s in (-1, 1) for q in [spline(np.array([(x, z, 0) for x, z in P]), 8)[j][:2] for j in (13, 17, 21)]]
        # legs, body, head
        for x in (-0.06, 0.24): tube([(x - 0.02, 0, 1.12), (x + 0.03, 0, 0.88), (x, 0, 0.66)], [0.06, 0.052, 0.048], org, n=10, s=4); tube([(x - 0.10, 0, 0.675), (x + 0.20, 0, 0.675)], 0.042, org, n=8, s=1)
        B = [(0.70, 1.92), (0.80, 1.62), (0.70, 1.26), (0.40, 1.02), (0.04, 0.95), (-0.30, 1.06), (-0.54, 1.32), (-0.60, 1.62), (-0.34, 1.70), (-0.06, 1.62), (0.14, 1.72), (0.26, 1.98), (0.32, 2.28), (0.46, 2.50), (0.68, 2.54), (0.84, 2.40), (0.82, 2.18)]; slab([(x, z) for x, z in spline(np.array([(x, z) for x, z in B]), 5, True)], 0.17, tinplate('#ffcb4a', sh), y=-0.085, bev=0.045)
        slab([(x, z) for x, z in spline(np.array([(0.36, 2.44), (0.30, 2.66), (0.42, 2.70), (0.48, 2.58), (0.50, 2.80), (0.63, 2.86), (0.67, 2.62), (0.76, 2.78), (0.87, 2.72), (0.82, 2.48), (0.60, 2.42)]), 4, True)], 0.11, red, y=-0.055, bev=0.03)
        slab([(0.80, 2.38), (1.10, 2.26), (0.80, 2.17)], 0.10, org, y=-0.05, bev=0.02); tube([(0.76, 0, 2.18), (0.80, 0, 2.05), (0.76, 0, 1.92)], [0.05, 0.085, 0.06], red, n=10, s=4, flat=(1, 0.6), side=(1, 0, 0))
        for s in (-1, 1):
            y = s * 0.09; f = lambda P, d, m_, **k: slab(P, d, m_, y=y - (d if s < 0 else 0) + (0.0 if s < 0 else 0.0), **k)
            ball((0.645, y + s * 0.01, 2.35), (0.092, 0.035, 0.100), cream, n=18, m=12); ball((0.665, y + s * 0.035, 2.35), (0.050, 0.025, 0.060), gloss('#2a1a24', rough=0.08, coat=1.0), n=14, m=10); ball((0.650, y + s * 0.056, 2.378), 0.016, lampglow('#ffffff', 1.5), n=8, m=6)
            f([(0.23, 1.92), (0.31, 1.80), (0.36, 1.93), (0.44, 1.79), (0.50, 1.92), (0.58, 1.78), (0.64, 1.91), (0.72, 1.80), (0.73, 1.98), (0.66, 2.06), (0.48, 2.10), (0.30, 2.07)], 0.030, red, bev=0.010); [ball((x, y + s * 0.032, 2.02 + 0.025 * sin(x * 9)), (0.030, 0.014, 0.030), cream, n=9, m=7) for x in (0.34, 0.45, 0.56, 0.66)]
            for i, (a, l_, m_) in enumerate(((228, 0.40, org), (209, 0.54, cream), (190, 0.64, blue), (171, 0.68, teal))):          # a wing: four feathers and a round shoulder with a heart on it
                d = v3(cos(rad(a)), 0, sin(rad(a))); o = v3(0.24, s * (0.100 + 0.020 * i), 1.40); tube([o, o + d * l_ * 0.5, o + d * l_], [0.07, 0.105, 0.085], m_, n=14, s=5, flat=(1, 0.30), side=(d[2], 0, -d[0])); ball(o + d * l_ * 0.92 + v3(0, s * 0.028, 0), (0.034, 0.014, 0.034), (red, red, cream, cream)[i], n=10, m=7)
            with at((0.26, s * 0.17, 1.41)): ball((0, 0, 0), (0.235, 0.055, 0.235), red, n=30, m=16); [ball((cos(b_) * 0.185, s * 0.036, sin(b_) * 0.185), (0.024, 0.014, 0.024), cream, n=9, m=7) for b_ in np.arange(12) / 12 * TAU]
            slab([(0.26 + x, 1.405 + z) for x, _, z in heart_(0.0066)], 0.04, gold, y=s * 0.222 - 0.02, bev=0.010)
            y = s * 0.09; [ball((x, y, z), (0.030, 0.014, 0.030), (cream, red)[i % 2], n=9, m=7) for i, (x, z) in enumerate(((0.68, 1.68), (0.70, 1.52), (0.66, 1.37), (0.56, 1.24), (0.42, 1.14), (0.24, 1.07), (0.04, 1.05)))]
        heap(-0.34, 0.12, 1.665, -0.06, 0.06, 0.09, 5, lip=0.03, droop=0.03, step=0.06); heap(0.52, 1.04, za + 0.05, -0.05, 0.05, 0.085, 7, lip=0.025, droop=0.03, step=0.07); heap(-0.98, -0.42, za + 0.05, -0.05, 0.05, 0.085, 9, lip=0.025, droop=0.03, step=0.07)


def heart_(k, z=0.0, n=30): return [(k * 16 * sin(t) ** 3, 0, z + k * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in np.linspace(0, TAU, n, endpoint=False)]


def cockpole():
    """What the weathercock turns on. The origin is its upper end."""
    m, g = forged(), brass('#ffd070', light=0.18); L = 2.6 / CT; za = -0.92
    tube([(0, 0, -0.02), (0, 0, -1.3), (0, 0, -L + 0.1)], [0.062, 0.078, 0.095], m, n=14, s=4); lathe([(0.0, 0.0), (0.06, -0.01), (0.08, -0.06), (0.07, -0.12)], g, n=18); ball((0, 0, -0.42), 0.20, g, n=26, m=18); [lathe([(0.06, z + 0.05), (0.13, z + 0.03), (0.13, z - 0.03), (0.06, z - 0.05)], m, n=20) for z in (-0.20, -0.64)]
    lathe([(0.085, -L + 0.62), (0.16, -L + 0.52), (0.13, -L + 0.40), (0.24, -L + 0.18), (0.34, -L + 0.04), (0.34, -L), (0, -L)], m, n=28, s=2); lathe([(0.20, -L + 0.27), (0.30, -L + 0.17), (0.42, -L + 0.07), (0.44, -L + 0.0), (0, -L)], snow(k=1.1), n=28, s=2, wave=lambda a, z: 0.10 * np.cos(a * 2 + 1) + 0.05 * np.cos(a * 3))
    # the four winds
    tube([(-0.84, 0, za), (0.86, 0, za)], 0.046, m, n=10, s=2); tube([(0, -0.52, za), (0, 0.52, za)], 0.046, m, n=10, s=2); ball((0, 0, za), 0.12, m, n=16, m=12); ball((0, -0.55, za), 0.075, g, n=12, m=9)
    for s, ch in ((-1, 'W'), (1, 'E')):
        with at((0.93 * s, -0.02, za)): lettering(ch, 0.34, brass('#ffd070', light=0.18), depth=0.035, bev=0.012)
        P = [(0.05 * s, 0, za - 0.48), (0.26 * s, 0, za - 0.44), (0.46 * s, 0, za - 0.22), (0.50 * s, 0, za - 0.04)]; tube(P, [0.04, 0.045, 0.04, 0.035], m, n=9, s=5); C = [(0.36 * s, 0, za - 0.36), (0.56 * s, 0, za - 0.42), (0.58 * s, 0, za - 0.25), (0.46 * s, 0, za - 0.27)]; tube(C, [0.03, 0.036, 0.034, 0.028], m, n=9, s=5)
        heap(min(0.16 * s, 0.66 * s), max(0.16 * s, 0.66 * s), za + 0.035, -0.04, 0.04, 0.075, 5 + s, lip=0.025, droop=0.03, step=0.06)


# ---------- icicles ----------

@cached
def icy():
    """Clear and blue, white where the light goes in."""
    n = Nodes('icy'); L = n.loc(); s = n.noise(n.scaled(L, (6, 6, 0.75)), 1.0, 4, 0.6); f = n.add('LayerWeight').outputs['Facing']; n.t.nodes[-1].inputs['Blend'].default_value = 0.42; z = n.add('SeparateXYZ', {0: L}).outputs[2]
    c = n.blend(n.ramp(s, [(0.40, '#000000'), (0.64, '#ffffff')]), lin('#b6dfff'), lin('#f6fcff')); c = n.blend(n.ramp(f, [(0.30, '#000000'), (0.92, '#ffffff')]), c, lin('#79b8f2')); c = n.blend(n.ramp(z, [(0.0, '#000000'), (1.0, '#ffffff')]), c, lin('#ffffff'))
    n.set(color=c, rough=0.05, spec=0.65, coat=1.0, coatr=0.02, sss=0.30, sssr=(0.4, 0.7, 1.0), ssss=0.25, normal=n.bump(s, 0.04, 0.35), glow=0.24, glowc=c, alpha=n.ramp(f, [(0.0, '#c8c8c8'), (0.55, '#ffffff')])); return n.m


def bell(k):
    """One thick icicle. The origin is its upper end, and it sings when it is struck."""
    L, w, sd = ((1.4, 0.235, 3), (2.0, 0.245, 8), (2.6, 0.255, 14), (3.2, 0.265, 21))[k]; L /= CT; r = random.Random(sd); q = [r.uniform(0, TAU) for _ in range(5)]; n = 60; P, R = [], []
    for i in range(n + 1): t = i / n; z = -L * t; e = 0.74 * (1 - t) ** 1.25 + 0.26 * (1 - t) ** 0.45; P.append((0.05 * L / 2 * sin(t * 2.6 + q[0]) * t * (1 - 0.3 * t), 0, z)); R.append(max(0.016, w * e * (1 + 0.075 * sin(z * 7.0 + q[1] + 1.5 * sin(z * 2.1 + q[3])) * min(1, t * 5) + 0.045 * sin(z * 15 + q[2]) * min(1, t * 6))))
    a = np.arange(28) / 28 * TAU; C = np.array(P); T, A, B = frames(C, (0, 1, 0)); wv = lambda t: 1 + (0.055 * np.cos(a * 3 + q[3]) + 0.045 * np.cos(a * 5 + q[4])) * (1 - t) ** 0.5; rings = [C[0] + (0, 0, h) + R[0] * f * wv(0)[:, None] * (np.cos(a)[:, None] * A[0] + np.sin(a)[:, None] * B[0]) for f, h in ((0.35, 0.05), (0.75, 0.035), (0.95, 0.0))] + [C[i] + R[i] * wv(i / n)[:, None] * (np.cos(a)[:, None] * A[i] + np.sin(a)[:, None] * B[i]) for i in range(1, n + 1)] + [C[-1] + (0, 0, -0.018) + R[-1] * 0.4 * (np.cos(a)[:, None] * A[-1] + np.sin(a)[:, None] * B[-1])]; loft(rings, icy())
    return {'tip': pic(P[-1])}


# ---------- one leaf ----------

LEAVES = [dict(L=[(0.0, 0.0), (-0.03, 0.12), (-0.13, 0.25), (-0.06, 0.34), (0.06, 0.35), (0.17, 0.47), (0.31, 0.60), (0.35, 0.45), (0.42, 0.30), (0.60, 0.225), (0.80, 0.115), (1.0, 0.0)], veins=((0.03, (-0.07, 0.24)), (0.06, (0.28, 0.51)), (0.40, (0.66, 0.15))), hex='#62b654', light='#d2f09a', fold=0.20, seed=1),
          dict(L=[(0.0, 0.0), (-0.02, 0.11), (-0.10, 0.20), (-0.09, 0.34), (0.05, 0.38), (0.12, 0.52), (0.20, 0.62), (0.29, 0.50), (0.35, 0.33), (0.47, 0.29), (0.56, 0.33), (0.66, 0.22), (0.82, 0.12), (1.0, 0.0)], veins=((0.03, (-0.05, 0.25)), (0.06, (0.19, 0.53)), (0.30, (0.54, 0.25))), hex='#86cc60', light='#e6f7ac', fold=0.26, seed=5),
          dict(L=[(0.0, 0.0), (-0.05, 0.16), (-0.10, 0.32), (0.02, 0.45), (0.18, 0.46), (0.31, 0.44), (0.42, 0.33), (0.58, 0.25), (0.80, 0.12), (1.0, 0.0)], veins=((0.03, (0.0, 0.36)), (0.12, (0.30, 0.37)), (0.40, (0.66, 0.16))), hex='#4fae72', light='#bdeeb0', fold=0.15, seed=9)]


def leaf(k):
    """Ivy, cut out of felt, the veins sewn on. The origin is its stem; it points right."""
    d = LEAVES[k]; s0, l, w = 0.215, 0.70, 0.76; r = random.Random(d['seed']); q = [r.uniform(0, TAU) for _ in range(3)]; H = d['L']; g = 0.05 * sin(q[0]); P = [(x, z * (1 + g)) for x, z in H] + [(x, -z * (1 - g)) for x, z in H[1:-1][::-1]]; out = soft_(spline(np.array([(s0 + x * l, z * w) for x, z in P]), 8, True), 2); c = s0 + 0.34 * l
    f = lambda x, z: -0.05 + d['fold'] * abs(z) ** 1.25 + 0.04 * sin(x * 5 + q[1]) * (0.3 + abs(z)) + 0.16 * (x - 0.45) ** 2 + 0.025 * sin(z * 9 + q[2])
    rings = [[(c + (x - c) * g_, f(c + (x - c) * g_, z * g_), z * g_) for x, z in out] for g_ in (1.0, 0.95, 0.84, 0.68, 0.5, 0.32, 0.14, 0.02)]; o = loft(rings, plush(d['hex'], 1.0, 0.08), cap=(False, True)); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = 0.05; t.offset = 0
    ring([(x, y - 0.012, z) for x, y, z in rings[1]][::3], 0.015, wool(mix(d['hex'], '#ffffff', 0.34)[:3], 4), n=6, s=2, side=(0, 1, 0)); v = wool(d['light'], 4); up = lambda x, z: (x, f(x, z) - 0.034, z)
    tube([(0.0, 0.0, 0.0), (0.09, -0.02, 0.02 * sin(q[0])), up(s0 + 0.02, 0), up(s0 + 0.4 * l, 0.0), up(s0 + 0.88 * l, 0)], [0.036, 0.034, 0.032, 0.026, 0.010], v, n=8, s=6)
    for s in (-1, 1):
        for a, (x, z) in d['veins']: x0, x1, z1 = s0 + a * l, s0 + x * l, z * w * s; tube([up(x0, 0), up(lerp(x0, x1, 0.5), z1 * 0.46), up(x1, z1)], [0.022, 0.019, 0.007], v, n=7, s=4)
    if k == 1: ladybird(up(s0 + 0.52 * l, 0.115), 0.105)


def ladybird(p, k):
    """Asleep until spring."""
    with at(p), at((0, 0, 0), (0, rad(48), 0)), at((0, 0, 0), (rad(84), 0, 0), k): ball((0, 0, 0.12), (0.62, 0.74, 0.52), gloss('#f5493c', rough=0.2), n=20, m=14); ball((0, 0.68, 0.10), (0.36, 0.28, 0.30), ink('#3a2a34'), n=14, m=10); tube([(0, 0.55, 0.42), (0, 0, 0.66), (0, -0.62, 0.36)], 0.035, ink('#3a2a34'), n=6, s=4); [ball((x * s, y, z), 0.115, ink('#3a2a34'), n=9, m=7) for s in (-1, 1) for x, y, z in ((0.30, 0.25, 0.52), (0.36, -0.22, 0.48))]


def soft_(P, k=2):
    P = np.asarray(P, float)
    for _ in range(k): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    return P


SPRITES = {
    'sash': dict(box=(0, 0, 168, 122), make=sash), 'sash-fish': dict(box=(0, 0, 168, 122), make=sashfish), 'sash-home': dict(box=(0, 0, 92, 56), make=sashhome),
    **{f'door-{i}': dict(box=(0, 0, 68, 102), make=(lambda a=a: door(a))) for i, a in enumerate((0, 22, 45, 68, 88))},
    'fanlight': dict(box=(0, 0, 68, 20), make=fanlight),
    'scarf': dict(box=(-6.5, 0, 6.5, 144), make=scarf), 'scarf-end': dict(box=(-7.5, 0, 7.5, 19), make=scarfend),
    **{f'scarf-heap-{k}': dict(box=b, make=(lambda k=k: scarfheap(k))) for k, b in enumerate(((-19, -18, 27, 9), (-34, -22, 26, 10), (-34, -28, 40, 11)))},
    'cap-dormer': dict(box=(-26, -36, 194, 12), make=capdormer),
    'plaque-pl': dict(box=(-29, -7, 29, 32), make=lambda: plaque('CISZA NOCNA')), 'plaque-en': dict(box=(-29, -7, 29, 32), make=lambda: plaque('QUIET HOURS')),
    'letters-pl': dict(box=(-52, -8, 52, 8), make=lambda: letters('PIEKARNIA')), 'letters-en': dict(box=(-36, -8, 36, 8), make=lambda: letters('BAKERY')),
    'pretzel': dict(box=(-15, -3, 15, 33), make=pretzelsign), 'pretzel-arm': dict(box=(-2, -10, 32, 15), make=pretzelarm),
    'aerial': dict(box=(-26, -64, 26, 4), make=aerial),
    'cock': dict(box=(-20, -34, 20, 3), make=weathercock), 'cock-back': dict(box=(-20, -34, 20, 3), make=lambda: weathercock(True)), 'cock-pole': dict(box=(-13, -2, 13, 29), make=cockpole),
    **{f'icicle-{k}': dict(box=(-5, -2, 5, l + 2), make=(lambda k=k: bell(k))) for k, l in enumerate((14, 20, 26, 32))},
    **{f'leaf-{k}': dict(box=(-1, -6, 11, 6), make=(lambda k=k: leaf(k))) for k in range(3)},
}
