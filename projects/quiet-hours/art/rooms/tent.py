"""Milo, aged six. Should be asleep. Everything in the tent is a real shadow: a lamp, paper cut-outs, and a blanket in front."""
import math
import kit
from props import *

SKIN, CURL = '#e9b48a', '#5a3322'
Y0, LEAN, GAP = 2.2, 0.17, 0.045
TH = -math.atan(LEAN)


def Q(px, py):
    """Picture point -> where that is on the blanket (x and height, on its own slope)."""
    y = Y0
    for _ in range(14): p = W(px, py, y * 10); y = Y0 + LEAN * p[2]
    return np.array([p[0], p[2] / cos(TH)])


# ---------- shadow theatre. All in picture coordinates ----------

INK = lambda: paint('#22101c', rough=1.0)
def cut(P, s=0, holes=()):
    P = np.asarray(P, float); P = spline(P, s, True) if s else P
    if np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]) < 0: P = P[::-1]
    for H in holes:         # a slit too thin to see leads to every hole
        H = np.asarray(H, float)
        if np.sum(H[:, 0] * np.roll(H[:, 1], -1) - np.roll(H[:, 0], -1) * H[:, 1]) > 0: H = H[::-1]
        D = np.linalg.norm(P[:, None] - H[None], axis=2); i, j = np.unravel_index(np.argmin(D), D.shape); H = np.roll(H, -j, 0); P = np.r_[P[:i + 1], H, H[:1], P[i:]]
    slab(np.array([Q(x, y) for x, y in P]), 0.03, INK(), bev=0, y=GAP)


circ = lambda x, y, r, n=26, ry=None: [(x + cos(a) * r, y + sin(a) * (ry or r)) for a in np.linspace(0, TAU, n, endpoint=False)]
def disc(x, y, r, ry=None): cut(circ(x, y, r, ry=ry))
def bar(a, b, r0, r1=None):
    a, b = np.array(a, float), np.array(b, float); r1 = r1 or r0; u = b - a; u = u / max(1e-6, np.linalg.norm(u)); n = np.array([-u[1], u[0]]); cut([a + n * r0, b + n * r1, b - n * r1, a - n * r0])
def limb(P, r0, r1):
    P = spline(np.asarray(P, float), 5); R = np.linspace(r0, r1, len(P))
    for i in range(len(P) - 1): bar(P[i], P[i + 1], R[i], R[i + 1])
    for i in range(0, len(P), 2): disc(P[i][0], P[i][1], R[i])
def star(x, y, r, a0=0.0, q=0.45): return [(x + sin(a0 + i / 10 * TAU) * r * (q if i % 2 else 1), y - cos(a0 + i / 10 * TAU) * r * (q if i % 2 else 1)) for i in range(10)]


def profile(x, y, R, rot=0.0, mouth='smile', eye='shut', bounce=0.0):
    """Six years old, from the side."""
    c, s = cos(rot), sin(rot); T = lambda P: [(x + R * (a * c + b * s), y - R * (b * c - a * s)) for a, b in P]
    M = {'smile': [(1.03, -0.45), (0.80, -0.50), (0.98, -0.62), (0.86, -0.74), (0.88, -0.86), (0.64, -1.02)], 'sing': [(1.06, -0.40), (0.98, -0.50), (0.56, -0.58), (0.58, -0.68), (0.84, -0.88), (0.86, -1.02), (0.76, -1.16), (0.48, -1.18)],
         'o': [(1.08, -0.42), (1.12, -0.50), (0.84, -0.56), (0.84, -0.66), (1.06, -0.74), (0.90, -0.84), (0.86, -0.96), (0.60, -1.08)]}[mouth]
    F = [(0.25, -1.05), (-0.30, -1.02), (-0.72, -0.72), (-0.98, -0.20), (-0.98, 0.30), (-0.70, 0.78), (-0.15, 1.02), (0.42, 0.93), (0.80, 0.60), (0.92, 0.24), (0.90, 0.04), (1.04, -0.02), (1.24, -0.10), (1.22, -0.24), (0.98, -0.32)] + M
    t = np.linspace(-1.2, 1.2, 9)
    E = {'shut': [(0.56 + sin(a) * 0.23, 0.02 + cos(a) * 0.20 - 0.06) for a in t] + [(0.56 + sin(a) * 0.17, -0.09 + cos(a) * 0.18 - 0.06) for a in t[::-1]], 'open': [(0.62 + cos(a) * 0.13, 0.06 + sin(a) * 0.18) for a in np.linspace(0, TAU, 14, endpoint=False)]}[eye]
    P = spline(np.array(T(F[::-1])), 4, True); cut(P, holes=[T(E)])
    for i, (a, b, r) in enumerate(((0.66, 0.84, 0.28), (0.32, 1.10, 0.35), (-0.14, 1.20, 0.40), (-0.60, 1.04, 0.41), (-0.98, 0.64, 0.38), (-1.15, 0.14, 0.36), (-1.08, -0.34, 0.32), (-0.82, -0.68, 0.25))):
        q = T([(a * (1 + bounce * 0.10), b * (1 + bounce * 0.12) + bounce * 0.05 * (i % 2))])[0]; disc(q[0], q[1], R * r)
    # one curl that will not lie down
    limb(T([(-0.05, 1.45), (0.02, 1.70 + bounce * 0.2), (0.24, 1.72 + bounce * 0.2), (0.22, 1.55)]), R * 0.10, R * 0.07)


def fingers(x, y, a, k=1.0, up=True, point=False):
    """A small hand at (x, y), pointing along a."""
    disc(x, y, 2.5 * k)
    if point: disc(x + 1.0 * k, y - 0.6 * k, 2.5 * k); bar((x - 0.6 * k, y), (x - 0.6 * k + cos(a) * 7.6 * k, y + sin(a) * 7.6 * k), 1.05 * k, 0.95 * k); disc(x - 0.6 * k + cos(a) * 7.6 * k, y + sin(a) * 7.6 * k, 0.95 * k); return
    for i in range(4): q = a + (i - 1.5) * (0.42 if up else 0.30); bar((x, y), (x + cos(q) * 5.0 * k, y + sin(q) * 5.0 * k), 0.85 * k, 0.75 * k); disc(x + cos(q) * 5.0 * k, y + sin(q) * 5.0 * k, 0.75 * k)
    q = a - 1.35; bar((x, y), (x + cos(q) * 3.8 * k, y + sin(q) * 3.8 * k), 0.95 * k, 0.8 * k)


def teddy(tilt=0.0, up=False, hop=0.0):
    """Front row."""
    x, y = 113, 76.4 - hop; c, s = cos(tilt), sin(tilt); T = lambda a, b: (x + a * c + b * s, y - b * c + a * s)
    e = lambda a, b, r, ry=None: disc(*T(a, b), r, ry)
    e(0, 5.2, 5.0, 5.4); e(0, 13.4, 4.7)
    for q in (-1, 1): e(3.7 * q, 17.0, 2.0); bar(T(2.6 * q, 1.4), T(6.6 * q, 0.9), 2.0, 1.9); e(6.8 * q, 1.4, 2.1); limb([T(3.6 * q, 8.2), T(7.2 * q, 9.4 if up else 6.6), T(8.2 * q, 14.6 if up else 3.6)], 1.7, 1.6)


def piano():
    cut([(101, 79), (123, 79), (123, 114), (101, 114)], holes=[star(112, 95, 5.2)]); cut([(99, 76.2), (125, 76.2), (125, 80), (99, 80)]); cut([(88.5, 93.6), (102, 93.6), (102, 97.6), (88.5, 97.6)]); bar((91, 96), (91, 114), 0.95); disc(91, 114, 1.5)
    for i in range(6): cut([(88.7 + i * 2.15, 91.9), (90.4 + i * 2.15, 91.9), (90.4 + i * 2.15, 93.8), (88.7 + i * 2.15, 93.8)])
    # the torch, on a string
    bar((97, 43.5), (97, 47), 0.35); cut([(95.0, 46), (99.0, 46), (99.0, 54.5), (95.0, 54.5)]); cut([(95.0, 54.3), (99.0, 54.3), (101.2, 58.6), (92.8, 58.6)])


def milo(hx=74, hy=71, rot=0.0, mouth='smile', eye='shut', bounce=0.0, L=(92, 90.4), R=(99, 90.4), sx=0.0, sy=0.0, La=1.35, Ra=1.35, point=False):
    """On two cushions, or he cannot reach."""
    cut([(56, 107), (60, 105.4), (74, 105), (86, 105.4), (89, 107.5), (88.5, 113), (85, 115.5), (60, 115.5), (56.5, 113)], 4)
    a, b = 70 + sx, 86 + sy
    cut([(a - 5, b - 4), (a - 10, b + 1), (a - 13, b + 10), (a - 14, 102), (a - 11, 107.5), (a + 2, 108), (a + 12, 106), (a + 12, 99), (a + 9.5, b + 6), (a + 6.5, b - 2.5), (a + 2, b - 5)], 5)
    limb([(a + 2, 103), (80 + sx * 0.5, 100.5), (85.6, 101.5)], 5.0, 3.6); limb([(85.4, 101.8), (85.8, 107), (85.0, 112.6)], 3.4, 2.6); cut([(82.6, 111), (87, 110.6), (91.4, 112.6), (92, 115.2), (82.4, 115.4)], 4)
    bar((a - 0.5, b - 1), (hx - 1, hy + 8), 4.4, 4.2)       # neck
    for (x, y), an in ((L, La), (R, Ra)):
        s = (a + 5, b + 1.5); m = ((s[0] + x) / 2 + (1 if y > 84 else 3.5), (s[1] + y) / 2 + (6.0 if y > 84 else 6.5)); limb([s, m, (x - 2.4 * cos(an), y - 2.4 * sin(an))], 3.5, 2.3); fingers(x, y - 1.6, an, 0.94 if not (point and y < 86) else 1.1, up=y < 86, point=point and y < 86)
    profile(hx, hy, 11.8, rot, mouth, eye, bounce)


def dinosaur(roar=False):
    """Rarrr, said the shadow, so as not to wake anybody."""
    global cut; whole = cut; fit = lambda P: [(82 + (x - 80) * 0.93, 115.4 - (115.4 - y) * 0.82) for x, y in P]
    cut = lambda P, s=0, holes=(): whole(fit(P), s, [fit(H) for H in holes])
    try: beast(roar)
    finally: cut = whole


def beast(roar):
    cut([(83, 74), (89, 85), (87, 97), (85, 105), (93, 110), (93.5, 115), (72, 115.4), (70, 109), (60, 109.5), (48, 108), (40, 101), (36.5, 91), (43, 97), (52, 98.5), (58, 93), (60, 83), (58, 72), (59, 62), (70, 56), (80, 60)], 5)
    limb([(78, 104), (71, 107), (66, 113.4)], 5.5, 3.0); cut([(60, 111.5), (67, 110.5), (69, 115.4), (58, 115.4)], 3)
    if roar: up = [(58, 66), (57, 55), (63, 46), (73, 43), (84, 44.5), (93, 43), (101, 45.5), (104, 51), (101, 55.5), (90, 57), (80, 62), (76, 66)]; lo = [(70, 60), (77, 65), (86, 71), (95, 76.5), (98, 80), (95, 83.5), (86, 83), (76, 79), (66, 72)]; e = circ(80, 51, 2.3, 16)
    else: up = [(58, 66), (57, 56), (63, 48.5), (73, 46), (84, 48.5), (94, 49.5), (102, 53), (104, 58.5), (100, 62), (90, 62.6), (80, 63), (76, 67)]; lo = [(70, 60), (77, 64.6), (88, 65.4), (99, 64.8), (101, 67.5), (96, 71.6), (86, 74), (76, 76), (66, 72)]; t = np.linspace(-1.2, 1.2, 9); e = [(80 + sin(a) * 3.2, 56.6 - cos(a) * 3.0) for a in t] + [(80 + sin(a) * 2.4, 57.9 - cos(a) * 2.6) for a in t[::-1]]
    P = spline(np.array(up, float), 5, True); cut(P, holes=[e]); cut(lo, 5)
    if roar:
        for x, y in ((99, 54.5), (94, 55.5), (89, 56.4), (84.5, 58.4)): cut([(x - 1.9, y - 0.8), (x + 1.9, y - 0.8), (x + 0.2, y + 4.2)])
        for x, y in ((95.5, 78.5), (91, 76), (86.5, 73.6)): cut([(x - 1.8, y), (x + 1.8, y + 1.2), (x + 0.8, y - 4.0)])
    for x, y, a in ((57, 57, -1.2), (56.5, 67, -1.5), (57.5, 77, -1.5), (57.5, 87, -1.4), (51, 96, -0.7), (43.5, 95, -0.4)): c, s = cos(a - PI / 2), sin(a - PI / 2); u = (sin(a), -cos(a)); cut([(x + c * -3.4, y + s * -3.4), (x + c * 3.4, y + s * 3.4), (x + u[0] * 6.5, y + u[1] * 6.5)])
    for x, y, z in (((86, 83, 0)), ((82, 86, 1))): limb([(x, y), (x + 6, y + 2), (x + (10 if roar else 8), y - (4 if roar else -5))], 2.2, 1.5); q = (x + (10 if roar else 8), y - (4 if roar else -5)); [bar(q, (q[0] + 2.6, q[1] + d), 0.8, 0.35) for d in ((-2.4, -0.2) if roar else (0.4, 2.4))]
    k = -3.4 if roar else 0; cut([(62.5, 51 + k), (59.5, 38 + k), (65.2, 43 + k), (69, 34.5 + k), (73.5, 42.2 + k), (79.4, 37 + k), (78, 50 + k)])


# ---------- the blanket ----------

def tentcloth(back=False):
    n = Nodes('tentcloth'); U = n.uv(); sp = n.add('SeparateXYZ', {0: U}); fr = lambda q, m: n.m1('FRACT', n.m1('MULTIPLY', q, m))
    a, b = n.m1('LESS_THAN', fr(sp.outputs[0], 9), 0.5), n.m1('LESS_THAN', fr(sp.outputs[1], 6 if not back else 3), 0.5); f = n.m1('MULTIPLY', n.m1('ADD', a, b), 0.5)
    c, t = n.blend(f, lin('#f4a648'), '#e88844'), n.blend(f, lin('#ffd47e'), '#ffb65a')
    L = n.loc(); g = n.noise(L, 30, 3, 0.7); nb = n.bump(g, 0.02, 0.5, n.bump(n.noise(L, 1.1, 2, 0.5, 0.8), 0.30, 0.6)); n.set(color=c, rough=0.95, sheen=0.3, sheenr=0.5, spec=0.1, normal=nb)
    tr = n.add('BsdfTranslucent', {'Color': t, 'Normal': nb}); mx = n.add('MixShader', {0: 0.62, 1: n.b.outputs[0], 2: tr.outputs[0]}); n.t.links.new(mx.outputs[0], n.out.inputs[0]); return n.m


def ridge(u):
    """Two chairs and a broom."""
    q = abs(u - 0.5) * 2; return lerp(35.5, 47.5, q) + 3.4 * sin(PI * q) ** 1.0


def edge(u, v):
    L, R = lerp(30.0, 41.5, v) - 3.0 * sin(PI * v) * 0.6, lerp(140.0, 128.5, v) + 3.0 * sin(PI * v) * 0.6; return lerp(L, R, u), lerp(116.6, ridge(u), v)


def blanket(lift=0.0):
    m = tentcloth()
    def f(u, v):
        px, py = edge(u, v); x, z = Q(px, py); q = abs(u - 0.5) * 2; e = clamp((q - 0.72) / 0.28); y = -0.10 * e * sin(u * 64) * (1.1 - 0.5 * v)
        if lift: b = np.exp(-((u - 0.475) / 0.155) ** 4); k = lift * b * (1 - clamp(v / 0.40)) ** 1.5; z += 2.75 * k; y -= 1.75 * k ** 1.3
        return v3(x, y, max(z, 0.03))
    sheet(f, 97, 46, m)          # one layer only: light has to come straight through
    # a hem, sewn by somebody patient
    tube([f(u, 0.0) + v3(0, -0.05, 0.10) for u in np.linspace(0, 1, 97)], 0.075, felt('#ffe2a0'), n=8, s=1)


def tent():
    """The parts of it that stay where they are."""
    m = tentcloth(True); top = lambda u: Q(*edge(u, 1.0))
    with at((0, Y0, 0), (TH, 0, 0)):
        def bk(u, v): x, z = top(u); return v3(x * lerp(1, 1.04, v), 5.0 * v ** 0.8 + 0.10, z * (1 - v ** 1.6) - v * 0.5)
        sheet(bk, 61, 16, m)
        for u in (0.0, 1.0):
            def side(a, v, u=u): p, q = Q(*edge(u, v)), bk(u, 1 - v); return v3(lerp(p[0], q[0], a), lerp(0.05, q[1], a) if True else 0, lerp(p[1], q[2], a))
            sheet(side, 8, 24, m)
        P = [v3(*top(u)[:1], -0.02, top(u)[1] + 0.03) for u in np.linspace(0, 1, 61)]; tube(P, 0.13, felt('#ffcf7a'), n=10, s=1)
        # chairs, pegs
        w = wood('#9a5f48')
        for u, s in ((0.0, -1), (1.0, 1)):
            x, z = top(u); tube([(x + 0.02 * s, 0.35, 0), (x + 0.02 * s, 0.35, z + 0.35)], 0.17, w, n=14); ball((x + 0.02 * s, 0.35, z + 0.50), 0.25, w, n=18, m=12)
        for u, c in ((0.02, '#e8483c'), (0.26, '#4fc0c8'), (0.74, '#f27fa8'), (0.98, '#7fce5a')):
            x, z = top(u)
            for q in (-1, 1): box((x + 0.075 * q, -0.17, z + 0.02), (0.13, 0.20, 0.66), paint(c, rough=0.4), rot=(0, 0.10 * q, 0), bev=0.04)
        # the broom is the ridge pole
        x, z = top(0.5); tube([(x, 0.25, z - 0.2), (x, 0.25, z + 0.28)], 0.12, wood('#d8a868'), n=12, s=1); box((x, 0.25, z + 0.40), (1.25, 0.42, 0.30), paint('#e8483c', rough=0.4), bev=0.08); rnd = random.Random(6)
        for i in range(70): a, b = rnd.uniform(-1, 1), rnd.uniform(-1, 1); tube([(x + a * 0.56, 0.25 + b * 0.15, z + 0.5), (x + a * 0.78 + rnd.uniform(-0.04, 0.04), 0.25 + b * 0.22, z + 1.42 + rnd.uniform(-0.10, 0.08))], 0.036, felt(rnd.choice(('#ffe09a', '#f2c46a', '#e8b050'))), n=5, s=1)
        lx, lz = Q(95, 68); bulb((lx, 1.75, lz), '#ffdca6', 430, 0.06)
        for px, py, p in ((50, 84, 150), (125, 90, 90)): lx, lz = Q(px, py); bulb((lx, 2.6, lz), '#ffc070', p, 0.06)


# ---------- outside: a bedroom at half past ten ----------

def rex(c, k=1.0, turn=-0.75):
    """Standing guard."""
    g, g2, y = felt('#62c07c'), felt('#a8e0a0'), felt('#ffc83a')
    with at(c, (0, 0, turn), k):
        ball((0, 0.15, 1.15), (0.78, 0.86, 1.02), g, n=32, m=22); ball((0, -0.32, 1.02), (0.56, 0.56, 0.80), g2, n=26, m=18); tube([(0, 0.6, 0.75), (0, 1.35, 0.42), (0.1, 2.05, 0.50), (0.2, 2.45, 0.85)], [0.55, 0.40, 0.24, 0.08], g, n=20)
        for s in (-1, 1): ball((0.52 * s, 0.10, 0.55), (0.40, 0.52, 0.52), g, n=22, m=14); ball((0.55 * s, -0.36, 0.17), (0.30, 0.46, 0.18), g, n=20, m=12); [ball((0.55 * s + q * 0.17, -0.78, 0.13), (0.075, 0.09, 0.08), gloss('#fff6da'), n=8, m=6) for q in (-1, 0, 1)]; tube([(0.55 * s, -0.40, 1.45), (0.66 * s, -0.85, 1.38), (0.60 * s, -0.98, 1.55)], [0.16, 0.14, 0.12], g, n=12)
        with at((0, -0.12, 2.38), (0.08, 0.06, 0)):
            ball((0, 0.05, 0.12), (0.68, 0.66, 0.60), g, n=30, m=20); ball((0, -0.62, -0.08), (0.56, 0.62, 0.38), g, n=28, m=18); t = np.linspace(-1.15, 1.15, 14); tube(np.stack([np.sin(t) * 0.52, -0.66 - np.cos(t) * 0.55, -0.16 - 0.06 * np.cos(t) + 0.10 * np.abs(t)], 1), 0.03, gloss('#2f6a48'), n=6, s=1)
            for s in (-1, 1): ball((0.36 * s, -0.36, 0.52), 0.24, gloss('#ffffff', rough=0.1, coat=1.0), n=22, m=14); ball((0.38 * s, -0.55, 0.53), 0.115, gloss('#1a1424', rough=0.05, coat=1.0), n=14, m=10); ball((0.35 * s, -0.65, 0.59), 0.035, gloss('#ffffff'), n=8, m=6); ball((0.20 * s, -1.20, 0.08), 0.05, gloss('#2f6a48'), n=8, m=6); ball((0.46 * s, -0.86, -0.02), (0.13, 0.08, 0.09), felt('#f59a8a'), n=12, m=8)
        for a, z, r in ((0.62, 2.95, 0.24), (0.98, 2.40, 0.28), (1.10, 1.80, 0.30), (1.25, 1.22, 0.27), (1.65, 0.80, 0.22), (2.15, 0.72, 0.16)):
            with at((0.02, a - 0.35, z), (-0.75 if z > 1 else -0.3, 0, 0)): lathe([(r, -0.12), (r * 0.6, r * 0.7), (0.03, r * 1.6)], y, n=14)


def room():
    # stars that charge up in daylight
    for i, (x, y, r) in enumerate(((13.5, 17, 2.5), (31, 11, 1.8), (46, 27, 2.4), (62, 13, 2.0), (24, 32, 1.7), (110, 15, 2.6), (127, 27, 1.9), (133, 12.5, 2.2), (102, 28, 1.5), (152, 17, 1.9))):
        p = W(x, y, BACK - 0.6); k = 1.27 / 10; pts = [(sin(a / 10 * TAU + i) * r * k * (0.46 if a % 2 else 1), cos(a / 10 * TAU + i) * r * k * (0.46 if a % 2 else 1)) for a in range(10)]
        with at(p): slab(pts, 0.05, lampglow('#c8f59a', 1.15), bev=0.02)
    # the hall light is on. Somebody is listening, and pretending not to be
    d = BACK - 1; a, b = W(144.5, 27, d), W(149.6, 27, d); h = a[2]; mk([(a[0], d / 10, 0), (b[0], d / 10, 0), (b[0], d / 10, h), (a[0], d / 10, h)], [(0, 1, 2, 3)], lampglow('#ffcf7a', 3.0), smooth=False)
    tr, dr = paint('#8f9fe0', rough=0.5), paint('#6a7cc8', rough=0.5); box((a[0] - 0.24, d / 10 - 0.1, h / 2 - 0.12), (0.44, 0.30, h + 0.2), tr, bev=0.05); box((a[0] + 1.5, d / 10 - 0.1, h + 0.2), (3.9, 0.34, 0.44), tr, bev=0.05)
    with at((b[0] + 0.05, d / 10 - 0.15, 0), (0, 0, 0.10)):
        box((1.2, 0, h / 2), (2.4, 0.2, h - 0.05), dr, bev=0.04); ball((0.32, -0.28, h * 0.47), 0.21, metal('#ffd070'), n=18, m=12)
        for z in (0.27, 0.74): box((1.35, -0.10, h * z), (1.5, 0.08, h * 0.36), tr, bev=0.04)
    soft(((a[0] + b[0]) / 2, d / 10 - 0.25, 3.4), ((a[0] + b[0]) / 2 - 2.0, 2.0, 0), (0.5, 5), '#ffc070', 260)
    # drawers, with the moon on top
    p = on(16, 68); x0, x1 = W(3, 60, 60)[0], W(29, 60, 60)[0]; h = W(16, 63, 60)[2]; cx, w = (x0 + x1) / 2, x1 - x0; bl = paint('#6f92dc', rough=0.4)
    with at((cx, 7.0, 0)):
        box((0, 0, h / 2 + 0.1), (w, 1.8, h - 0.2), bl, bev=0.08); box((0, -0.05, h), (w + 0.25, 2.05, 0.20), paint('#f2ead8', rough=0.5), bev=0.06)
        for i in range(3):
            z = 0.25 + (h - 0.35) * (i + 0.5) / 3; box((0, -0.92, z), (w - 0.35, 0.12, (h - 0.6) / 3 - 0.14), paint('#8fb0f0', rough=0.4), bev=0.05)
            for s in (-1, 1): ball((0.62 * s, -1.05, z), 0.13, gloss('#ffc83a'), n=14, m=10)
        # somebody's sock
        tube([(0.75, -0.95, h * 0.70), (0.80, -1.12, h * 0.62), (0.80, -1.12, h * 0.50), (1.02, -1.16, h * 0.44)], [0.18, 0.19, 0.19, 0.16], knit('#e8483c', '#fff1da', n1=16, n2=10, stripe=0.4), n=16)
        with at((0.35, -0.1, h + 0.10)):
            lathe([(0, 0), (0.55, 0), (0.58, 0.08), (0.40, 0.22), (0.30, 0.30)], paint('#f2ead8'), n=30); ball((0, 0, 1.18), (0.98, 0.98, 0.98), lampglow('#ffefb4', 1.25), n=44, m=30)
            for s in (-1, 1): t = np.linspace(-1.1, 1.1, 9); tube([v3(0.34 * s + sin(q) * 0.17, -sqrt(max(0, 0.985 ** 2 - (0.34 * s + sin(q) * 0.17) ** 2 - (0.12 - cos(q) * 0.10) ** 2)) - 0.005, 1.18 + 0.12 - cos(q) * 0.10) for q in t], 0.035, gloss('#8a5a3a'), n=6, s=1); ball((0.52 * s, -0.80, 1.05), (0.14, 0.06, 0.10), lampglow('#ffb08a', 1.0), n=12, m=8)
            t = np.linspace(-1.0, 1.0, 9); tube([v3(sin(q) * 0.16, -0.99, 1.06 - cos(q) * 0.12) for q in t], 0.03, gloss('#8a5a3a'), n=6, s=1); bulb((0, -1.7, 1.4), '#ffe6b0', 45, 0.5)
        with at((-0.92, 0.1, h + 0.10), (0, 0.05, 0)):       # to the moon, naturally
            lathe([(0.16, 0.35), (0.34, 0.45), (0.42, 1.0), (0.36, 1.6), (0.17, 2.05), (0.02, 2.25)], paint('#fff4e4', rough=0.3, coat=0.5), n=32, s=3); lathe([(0.375, 1.52), (0.355, 1.62), (0.175, 2.06), (0.02, 2.28)], paint('#e8483c', rough=0.3, coat=0.5), n=32, s=2); ball((0, -0.37, 1.12), (0.17, 0.08, 0.17), gloss('#5fc0e0'), n=16, m=10)
            for i in range(3):
                with at((0, 0, 0), (0, 0, i * TAU / 3 + 0.5)): slab([(0.30, 0.75), (0.75, 0.25), (0.72, 0.0), (0.28, 0.35)], 0.09, paint('#e8483c', rough=0.3), bev=0.03, y=-0.045)
    c = W(37, 43, BACK)
    # A B C
    for (px, d, z, r, col, ch) in ((14.5, 26, 0, 0.15, '#e8604a', 'M'), (24.5, 23, 0, -0.12, '#f7c040', 'L'), (19.0, 25, 1.12, 0.10, '#3fb0b0', 'O')):
        p = on(px, d)
        with at((p[0], p[1], z + 0.56), (0, 0, r)): box((0, 0, 0), (1.10, 1.10, 1.10), paint(col, rough=0.5), bev=0.09); box((0, -0.53, 0), (0.84, 0.06, 0.84), paint('#fff4e0', rough=0.6), bev=0.03); text(ch, 0.92, paint(col), c=(0, -0.575, 0.0), depth=0.02)
    rex(on(150, 25), 0.94)
    # a rug, and slippers with claws
    p = on(84, 9)
    with at((p[0], 2.0, 0)):
        for r, z, col in ((1.0, 0.05, '#4f6cc8'), (0.93, 0.07, '#f2e2b8'), (0.88, 0.09, '#5f82e0')): sheet(lambda u, v, r=r, z=z: v3(cos(u * TAU) * 7.4 * r * v, sin(u * TAU) * (3.1 - (1 - r) * 5) * v, z), 60, 4, felt(col, fuzz=1.5), closed=True)
    for px, r in ((40, -0.35), (47.5, 0.15)):
        p = on(px, 4); shoe(p + v3(0, 0.2, 0.42), (r, -1, 0), felt('#62c07c'), sole=felt('#f2e2b8'), s=0.78)
        for q in (-1, 0, 1): ball(p + v3(r * 0.8 + q * 0.17, -0.82 + abs(q) * 0.08, 0.24), (0.075, 0.12, 0.08), gloss('#fff6da'), n=10, m=6)


def build():
    kit.FONTS.clear()       # the kit forgets to, when several rooms are drawn in one go
    shell('tent-wall', 'planks', '#6a78c0', skirt='#93a4ee', ceil='#a8b4ee', rep=(1.4, 1.0)); room()
    with at((0, 0, 0)): tent()
    # moonlight, enough of it to find a door by
    soft((-9, -12, 15), (0, 3, 4.5), 6, '#b4c4ff', 1750); soft((11, -12, 9), (1, 4, 4), 8, '#93a0f5', 950); soft((0, 2.2, TOP - 0.1), (0, 3.2, 0), (11, 5), '#aab8ff', 260); soft((-1, -15, 2.6), (0, 4, 2.6), (12, 4), '#b0bcff', 380)


def out(hr=(0.0, 0.05, 0.0), eyes='open', mouth='grin', gape=0.6, shh=True, look=(0.0, 0.05)):
    """The dinosaur, in person."""
    c = W(80.5, 101.5, 3)
    def curl(q): curls(q, CURL, hl=(46, 58, 96, 130), n=150, r=0.20, puff=0.14, up=0.10)
    def crown(q):
        with at((0.02, 0.02, 1.04), (-0.10, 0.10, 0)):
            n = 7
            def f(u, v): a = u * TAU; t = abs(((u * n) % 1) - 0.5) * 2; r = 0.86 + 0.07 * v; return v3(sin(a) * r, -cos(a) * r, v * lerp(0.74, 0.36, 1 - t) if v > 0 else 0)
            sheet(f, n * 8, 6, paint('#ffc93a', rough=0.55), thick=0.04, closed=True)
            for i in range(n): a = i / n * TAU; ball((sin(a) * 0.90, -cos(a) * 0.90, 0.19), (0.10, 0.10, 0.10), gloss(('#e8483c', '#4fc0c8', '#f27fa8')[i % 3]), n=12, m=8)
    M = head(c, 1.22, SKIN, rot=hr, sk=Skull(jaw=0.18, cheek=0.20), eyes=eyes, look=look, iris='#6a4a2a', brow=(-0.3, 0.22), browc='#5a3322', browr=0.055, mouth=mouth, gape=gape, mw=0.28, mz=-0.46, nose=(0.15, 0.17, 0.14), nosec='#e89a78', blush=0.85, hair=curl, extra=crown)
    pj = cloth('#3f9fb0', '#fff1c0', 'dots', (9, 7), duty=0.42, wrinkle=0.6); p = lambda x, y, z: c + v3(x, y, z)
    if shh: arm(p(1.55, 0.7, -0.72), p(0.62, -1.22, -1.05), (1, -0.3, -0.2), pj, SKIN, l=(1.3, 1.2), r=(0.40, 0.36, 0.28), d=(-0.42, -0.02, 1), palm=(0.2, 1, 0), curl=(0.02, 1, 1, 1), side=1, s=0.46, cuff=felt('#fff1c0'), thumb=0.9)
    else: arm(p(1.55, 0.7, -0.72), p(1.95, -0.9, -0.85), (1, 0, 0.3), pj, SKIN, l=(1.2, 1.1), r=(0.40, 0.36, 0.28), d=(0.2, -1, -0.1), palm=(0, 0, -1), curl=0.2, side=1, s=0.46, cuff=felt('#fff1c0'))
    arm(p(-1.55, 0.7, -0.72), p(-1.75, -0.85, -0.90), (-1, 0, 0.3), pj, SKIN, l=(1.2, 1.1), r=(0.40, 0.36, 0.28), d=(-0.1, -1, -0.08), palm=(0, 0, -1), curl=0.25, side=-1, s=0.46, cuff=felt('#fff1c0'))
    spot((c[0] - 2.2, -9, 8.5), c + v3(0, 0, -0.2), '#ffe6c4', 5200, 23, 1.0, 0.7)       # narrow, or the wall behind gets it too


def act(who='milo', bear=0.0, bearup=False, hop=0.0, **k):
    with at((0, Y0, 0), (TH, 0, 0)):
        blanket(1.0 if who == 'out' else 0.0); piano(); teddy(bear, bearup, hop)
        if who == 'milo': milo(**k)
        elif who == 'rex': dinosaur()
        elif who == 'roar': dinosaur(True)
        else: cut([(44, 107), (48, 105.4), (56, 105), (62, 105.4), (65, 107.5), (64.5, 113), (62, 115.5), (47, 115.5), (44.5, 113)], 4)
    if who == 'out': out(**k)


CUT = {'milo': (26, 28, 144, 122)}
DOWN, UPH = 90.4, 76
LAYERS = {'milo': [
    dict(hx=75.5, hy=73, rot=0.16, L=(92, DOWN), R=(97, 74), Ra=-0.9, bear=-0.14),                                                  # left hand
    dict(hx=72.5, hy=70.5, rot=-0.08, L=(94, 78), La=-1.35, R=(99, DOWN), bear=0.14),                                            # right hand
    dict(hx=70.5, hy=69, rot=-0.34, mouth='sing', L=(92, 76), La=-1.45, R=(100, 70.5), Ra=-1.15, bounce=0.6, bear=0.10, hop=1.6),        # here it comes
    dict(hx=76.5, hy=76, rot=0.27, L=(92, DOWN), R=(98.5, DOWN), bounce=1.0, sx=1, bear=-0.20),                                     # both. With feeling
    dict(hx=70, hy=69.5, rot=-0.12, mouth='o', eye='open', L=(82, 82.5), La=-1.9, R=(87.5, 80), Ra=-1.4, sx=-2, sy=-1.5, bear=0.24),  # oops
    dict(hx=70.5, hy=70.5, rot=-0.26, eye='open', mouth='o', L=(93, 74), La=-1.62, R=(95, DOWN), sx=-1, point=True, bear=-0.05),                              # what was that, through the wall?
    dict(who='rex', bear=0.10, bearup=True, hop=1.2),
    dict(who='roar', bear=0.26, bearup=True),
    dict(who='out', bear=-0.1),
    dict(who='out', bear=0.1, shh=False, eyes='happy', mouth='laugh', gape=0.8, hr=(0.0, -0.10, 0.0)),
]}
