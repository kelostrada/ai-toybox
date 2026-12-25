"""Koledniczy: carol singers, the way they go from house to house in Poland between Christmas and Twelfth Night.
A boy with a star on a pole, a king in a curtain, an angel in boots, and the turon, who is two children and a blanket.

<name>-walk-0..3: contact, passing, contact, passing, going right. <name>-sing-0..1: on the spot, turned to us.
The origin is on the ground between the feet. `top` is the end of the star boy's pole: `carol-star` sits there (its origin is its middle)."""
from _g_bits import *

BOB = (-0.08, 0.09, -0.08, 0.09)
WOOL = '#fff4e0'


def stand(hipz, mat, bootf, gap=0.36, r=(0.46, 0.40, 0.30), top=None, k=0.85, out=0.42, x=0.0, h=0.80):
    """Two legs, standing. The feet stay where they are when the hips move."""
    l = ((top or hipz) - 0.23 * k) / 2 * 1.006          # `top`: the highest the hips ever get
    for s in (-1, 1):
        a, b = v3(x + gap * s, 0, hipz), v3(x + (gap + 0.05) * s, -0.02, 0.23 * k); e, b = bend(a, b, l, l, (0.9 * s, -0.6, 0)); shin(a, e, b, v3(0, 0, 1), r, k, mat, h); bootf(b, v3(sin(out * s), -cos(out * s), 0), v3(0, 0, 1))


# ---------- the boy with the star ----------

def krakuska(q):
    """The red four-cornered cap of Krakow, with a peacock's feather."""
    red = felt('#e23c36'); R = []; a = np.linspace(0, TAU, 48, endpoint=False); c, s = np.sin(a), -np.cos(a)
    with at((0, 0.05, 0.10), (-0.20, 0, 0)):
        def edge(v, k=1.0, dz=0.0):
            sq = 1.46 * (np.abs(c) ** 1.22 + np.abs(s) ** 1.22) ** (-1 / 1.22); p = lerp(1.05, sq, ease(v) ** 0.8) * k; return np.stack([c * p, s * p, 0.36 + 0.86 * v - 0.05 * np.cos(4 * a) * v * k + dz], 1)
        for v in np.linspace(0, 1, 9): R.append(edge(v))
        for k, dz in ((0.97, 0.07), (0.86, 0.14), (0.60, 0.19), (0.3, 0.20), (0.02, 0.20)): R.append(edge(1.0, k, dz))
        loft(R, red, cap=(False, True)); fleece(round_((0, 0, 0.40), 1.09, 20), 0.18, '#74606e', closed=True, R=0.085, th=0.045, side=(0, 0, 1))
        # the feather, held by a bow
        with at((-0.86, -0.66, 0.44), (0.0, -0.36, -0.65)):
            gr = yarn('#3f9f62'); st = [v3(0, 0, 0), v3(-0.02, 0, 0.6), v3(-0.10, 0, 1.15), v3(-0.22, 0, 1.55)]; tube(st, [0.045, 0.035, 0.03, 0.02], yarn('#d9b25a'), n=6); Q = spline(st, 8); P = []
            for j in range(7, len(Q), 1):
                for d in (-1, 1): w = 0.16 + 0.30 * ease((j - 7) / 8); P.append([Q[j], Q[j] + v3(d * w * 0.6, -0.03, 0.16), Q[j] + v3(d * w, 0, 0.36)])
            strands(P, [[0.03, 0.035, 0.012]] * len(P), gr, n=5, s=2)
            for m, r, y in (('#e8bf3e', 0.25, -0.05), ('#27a7a5', 0.185, -0.09), ('#2b49b8', 0.105, -0.13)): ball(Q[-3] + v3(0, y, 0.02), (r * 0.86, 0.045, r * 1.12), felt(m), rot=(0, -0.12, 0), n=18, m=10)
            bow((0, -0.30, 0.02), 0.27, gilt(), tails=0.8)


def star(i=None, sing=0):
    out = homeward(); w = i is not None; bob = BOB[i] if w else (0.0, 0.08)[sing]; turn = 0.86 if w else 0.20; tilt = (0.0, 0.05, 0.0, -0.03)[i] if w else (-0.05, 0.07)[sing]
    jm = jersey('#4fa3f0', n1=40, n2=8); tr = cloth('#fff6e8', '#e4473e', 'stripes', k=(7, 1)); lea = clay('#a4683f', rough=0.42, sss=0.0, lumps=0.8); mit = plush('#ffdc4a', fuzz=0.8); hide = felt('#d79a5b')
    bt = lambda o, toe, up: boot(o, toe, lea, 0.86, up=up, h=0.86, sole=paint('#f0cf9a'), top=WOOL)
    if w: walklegs(i, 1.95 + bob, tr, bt, reach=0.80, lift=0.40, gap=0.34, l=(0.94, 0.94), k=0.86)
    else: stand(1.95 + bob, tr, bt, top=2.03, k=0.86)
    with at((0, 0, bob), (0.05 if w else 0, tilt, turn)):
        ball((0, 0, 1.92), (0.76, 0.64, 0.46), tr, n=28, m=14)
        T = Trunk([(0, 0, 1.80), (0, -0.05, 2.3), (0, -0.04, 2.95), (0, 0, 3.5), (0, 0.02, 3.86)], [0.82, 0.95, 0.92, 0.77, 0.44], jm, flat=(1, 0.86), caps=(0.4, 0.5))
        T.patch(26, 334, 0.0, 0.94, hide, up=0.08, thick=0.09, nu=46, nv=16)
        P = lambda a, v: T.pt(rad(a), v, 0.13)
        fleece([P(26, v) for v in (0.02, 0.25, 0.5, 0.75, 0.94)] + [P(a, 0.95) for a in (75, 130, 180, 230, 285)] + [P(334, v) for v in (0.94, 0.75, 0.5, 0.25, 0.02)] + [P(a, 0.0) for a in (300, 260, 220, 180, 140, 100, 60)], 0.115, WOOL, closed=True)
        for a, v, c, r in ((-62, 0.36, '#e4473e', 0.22), (62, 0.36, '#e4473e', 0.22), (-100, 0.36, '#4a93dc', 0.17), (100, 0.36, '#4a93dc', 0.17)): flower(T.pt(rad(a), v, 0.13), T.out(rad(a), v), r, c)
        gy = yarn('#5aa84f')
        for s in (-1, 1):
            for d in (-1, 1): T.line([(s * 62, 0.36), (s * (62 + d * 9), 0.27), (s * (62 + d * 20), 0.23)], [0.02, 0.05, 0.015], gy, up=0.14, s=3)
            T.line([(s * (48 + 3 * (j % 2)), 0.10 + j * 0.055) for j in range(14)], 0.026, yarn('#e4473e'), up=0.14, s=1)
            c = v3(0.82 * s, -0.02, 3.34); d = unit((s, 0, -0.42)); e = unit(np.cross(d, (0, 1, 0))); fleece([c + 0.41 * (cos(a) * e + sin(a) * v3(0, 1, 0)) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.11, WOOL, closed=True, side=d)
        for j, v in enumerate((0.22, 0.46, 0.70)): ball(T.pt(0, v, 0.05), (0.09, 0.06, 0.09), wood('#8a5232'), n=12, m=8)
        S = [out((0.80 * s, -0.02, 3.36)) for s in (-1, 1)]; hc = out((0, -0.05, 4.72))
        tube([(0, 0.0, 3.8), (0, 0.0, 4.05)], [0.45, 0.42], jm, n=20)
    # the pole
    if w: p0, p1 = v3(1.30, -0.98, 1.50 + bob), v3(2.08 + (0.0, -0.12, 0.0, 0.12)[i], -0.80, 9.25 + bob)
    else: p0, p1 = v3(2.02, -0.62, 0.05), v3(2.00 + (-0.14, 0.14)[sing], -0.50, 9.20)
    d = unit(p1 - p0); L = np.linalg.norm(p1 - p0); at_ = lambda z: p0 + d * (z - p0[2]) / d[2]
    tube([p0, p1], 0.075, paint('#fff3dc', rough=0.6), n=12, s=2); e, f = np.cross(d, (0, 1, 0)), v3(0, 1, 0); t = np.linspace(0, 1, 110); tube(p0 + np.outer(t * L, d) + 0.082 * (np.outer(np.cos(t * TAU * 11), e) + np.outer(np.sin(t * TAU * 11), f)), 0.034, felt('#e4473e'), n=6, raw=True, flat=(1.4, 0.5), side=d)
    ball(p1, 0.12, gilt(), n=14, m=10)
    if w:
        for s, z in ((1, 3.55 + bob), (-1, 2.80 + bob)):
            o = at_(z); a = S[0 if s < 0 else 1]; b = o + unit(a - o) * 0.42; sleeve(a, b, (0.1, -0.35, -1), jm, r=(0.36, 0.33, 0.27)); grip(o, d, b, 0.50, mit, side=s, cuff=mit)
    else:
        o = at_(3.35); b = o + unit(S[1] - o) * 0.42; sleeve(S[1], b, (0.6, -0.2, -1), jm, r=(0.36, 0.33, 0.27)); grip(o, d, b, 0.50, mit, side=-1, cuff=mit)
        h = (v3(-1.62, -0.55, 2.75), v3(-1.78, -0.50, 3.75))[sing]; e, b = sleeve(S[0], h, (-0.5, 0.1, -1), jm, r=(0.36, 0.33, 0.27)); mitten(b, unit(b - e) + v3(-0.1, 0, 0.35), (0.3, -1, 0.2), 0.52, mit, side=1, cuff=mit, curl=0.1)
    k = i if w else (0, 1)[sing]
    kid(hc, 1.16, '#f8cbaa', rot=(-0.08, tilt * 1.6 + (0.0, 0.03, 0.0, -0.03)[i] if w else (-0.10, 0.12)[sing], 0.50 if w else (-0.06, 0.08)[sing]), look=(0.35, 0.35) if w else (0.1, 0.1), eyes=('open', 'open', 'open', 'happy')[i] if w else ('open', 'happy')[sing],
        mouth=('laugh', 'laugh', 'sing', 'laugh')[k] if w else 'laugh', gape=(0.60, 0.95, 0.9, 0.75)[k] if w else (0.55, 1.05)[sing], mw=0.25, brow=(0.0, 0.03), browc='#d99a3a', browr=0.042, hair=lambda q: comb(q, '#f2be55', hl=(56, 62, 94, 122), crown=(0, 0.1, 1), n=50, r=0.085, lift=0.0, rough=0.02), extra=krakuska)
    return {'top': pic(p1)}


def bigstar():
    """Eight points of tissue paper over a lamp. The origin is its middle, the game spins it."""
    with at((0, 0, 0), (-TILT, 0, 0)):
        cols = ['#f0281e', '#ffb400', '#0f9f94', '#f2508a', '#f0281e', '#ffb400', '#1f6fe0', '#f2508a']; V, F, C = [], [], []; r0, r1, d = 0.64, 1.30, 0.40; P = lambda r, a, y: v3(cos(a) * r, y, sin(a) * r)
        for i, c in enumerate(cols):
            a = i * TAU / 8; k = len(V); t, l, r, m = P(r1, a, -0.05), P(r0, a - TAU / 16, -0.06), P(r0, a + TAU / 16, -0.06), v3(0, -d, 0)
            for A, B, w in ((m, l, 0.0), (r, m, 0.16)):
                q = len(V); V += [A, B, t]; F.append((q, q + 1, q + 2)); C += [mix(c, '#ffffff', w)] * 3
        mk(V, F, lantern(0.62, 1.60), col=C, smooth=False)
        g = foil('#ffd35a', rough=0.28, metalness=0.40); Z = []       # gold behind the paper, and round its edges
        for i in range(8): a = (i + 0.5) * TAU / 8; Z += [P(0.57, a - TAU / 16, 0), P(1.02, a, 0)]
        slab([(p[0], p[2]) for p in Z], 0.06, g, bev=0.01, y=0.03); E = []
        for i in range(8): a = i * TAU / 8; E += [[P(r0, a - TAU / 16, -0.07), P(r1, a, -0.06)], [P(r1, a, -0.06), P(r0, a + TAU / 16, -0.07)], [v3(0, -d - 0.01, 0), P(r0, a + TAU / 16, -0.075)]]
        strands(E, [0.030] * len(E), g, n=6, s=1)
        # a tuft on every point, and a tassel of tissue strips that flies outwards when it spins
        R = {}
        for i in range(8):
            a = i * TAU / 8; p = P(r1 + 0.02, a, -0.06); u, v = P(1, a, 0), P(1, a + PI / 2, 0); tuft(p, 0.165, plush(['#ff8fc0', '#fff0a8', '#7fe0d4', '#ffffff'][i % 4]), n=44, seed=i)
            for j in range(9):
                q = lerp(-0.62, 0.62, j / 8); o = P(1, a + q, 0); L = 0.455 - 0.05 * (j % 2) - 0.10 * abs(q); y = 0.07 - 0.045 * (j % 2)
                R.setdefault((('#3f8ff0', '#ffffff'), ('#ff4a3f', '#ffd23f'))[i % 2][j % 2], []).append([p + o * 0.05 + v3(0, y, 0), p + o * L * 0.45 + v3(0, y - 0.03, 0), p + o * L * 0.8 + v3(0, y + 0.02, 0), p + o * L + v3(0, y, 0)])
        for c, q in R.items(): strands(q, [[0.024, 0.036, 0.043, 0.040]] * len(q), paint(c, rough=0.75), n=6, s=3, flat=(0.35, 1.0), side=(0, 1, 0))
        # the little lamp behind a paper cut-out
        with at((0, -d - 0.02, 0)):
            pm = plush('#ffffff'); rm = felt('#ff4a3f')
            for i in range(8): a = (i + 0.5) * TAU / 8; ball(P(0.40, a, 0.05), (0.15, 0.035, 0.085), pm, rot=(0, -a, 0), n=14, m=8); ball(P(0.40, a, 0.01), (0.075, 0.03, 0.04), rm, rot=(0, -a, 0), n=10, m=6)
            hoop(0.285, 0.05, g, m=32, axis='y', n=8); ball((0, 0.02, 0), (0.265, 0.13, 0.265), lampglow('#ffcf6e', 2.6), n=28, m=16)
            for i in range(4): a = (i + 0.5) * TAU / 4; heart(P(0.128, a, -0.088), (0, -1, 0), 0.098, felt('#ff4a4f'), up=P(1, a, 0), thick=0.3)      # four small hearts on the glass


# ---------- the king ----------

def crown(hop=0.0, nod=0.0, roll=0.0):
    """Cut out of gold paper for somebody with a bigger head."""
    n, R = 7, 1.21; h = lambda u: 0.44 + 0.46 * abs(((u * n) % 1) * 2 - 1) ** 0.9; f = lambda u, v: v3(sin(u * TAU) * R * (1 + 0.10 * v), -cos(u * TAU) * R * (1 + 0.10 * v), h(u) * v)
    with at((0, 0.0, 0.29 + hop), (nod, roll, 0)):
        g = foil('#ffd44a'); sheet(f, n * 8, 7, g, thick=0.05, closed=True); ring([f(u, 0.0) + v3(0, 0, 0.02) for u in np.linspace(0, 1, 28, endpoint=False)], 0.045, foil('#ff9d2e'), n=8, s=2)
        for i in range(n):
            u = i / n; p = f(u, 1.0); ball(p + v3(0, 0, 0.05), 0.108, gloss('#fffaf0', rough=0.35, coat=0.3), n=16, m=12); q = f(u, 0.42); o = unit(v3(q[0], q[1], 0)); u2 = (i + 0.5) / n; q2 = f(u2, 0.5); o2 = unit(v3(q2[0], q2[1], 0))
            with at(m=basis(q, o)): ball((0, 0, 0.03), (0.15, 0.15, 0.09), gloss(['#e8323c', '#2fae6a', '#3a7fe0', '#ff7fb0'][i % 4], rough=0.12, coat=1.0), n=18, m=10)
            with at(m=basis(q2, o2)): ball((0, 0, 0.02), (0.075, 0.075, 0.05), gloss('#ffffff', rough=0.15), n=12, m=8)


def curtain(top, front, back, mat, lining, bob=0.0, train=0.6, sway=0.0, folds=11, slit=(13, 27)):
    """A velvet curtain wrapped round somebody small. Open in front; `front` and `back` are the heights of the hem."""
    prof = np.array([(0, 0.50, 0.0), (0.06, 0.74, 0.06), (0.14, 1.00, 0.20), (0.26, 1.10, 0.36), (0.60, 1.25, 0.64), (1, 1.50, 1.0)]); q = np.linspace(0, 1, 30); S = np.stack([np.interp(q, prof[:, 0], prof[:, j]) for j in (1, 2)], 1)
    for _ in range(3): S[1:-1] = (S[:-2] + 2 * S[1:-1] + S[2:]) / 4
    def f(u, v, k=1.0, up=0.0):
        a0 = lerp(slit[0], slit[1], v ** 1.5); d = lerp(a0, 360 - a0, u); a = rad(d); r = np.interp(v, q, S[:, 0]) * k + up; w = ease((min(d, 360 - d) - 50) / 110); r *= 1 + 0.075 * ease(v / 0.8) * cos(u * folds * TAU)
        z = lerp(top, lerp(front, back, w), np.interp(v, q, S[:, 1])); return v3(sin(a) * r + sway * v * v, -cos(a) * r * 0.92 + train * w * v ** 2.2, z)
    n = folds * 9; sheet(lambda u, v: f(u, v), n, 26, mat, thick=0.07); sheet(lambda u, v: f(lerp(0.003, 0.997, u), lerp(0.01, 0.99, v), 0.95), n, 20, lining, thick=0.02); gold = yarn('#ffc93f', twist=6)
    P = [[f(j / n, 0.985, 1.01), f(j / n, 1.0, 1.02) + v3(0, 0, -0.02), f(j / n, 1.0, 1.05) + v3(0, 0, -0.17)] for j in range(n + 1)]; strands(P, [[0.045, 0.05, 0.04]] * len(P), gold, n=6, s=2); tube([f(u, 0.965, 1.035) for u in np.linspace(0, 1, folds * 8)], 0.06, gold, n=8, s=1)
    for e in (0.0, 1.0): tube([f(e, v, 1.01) for v in np.linspace(0.04, 0.97, 14)], 0.05, gold, n=8, s=2)
    return f


def king(i=None, sing=0):
    out = homeward(); w = i is not None; bob = BOB[i] if w else (0.0, 0.08)[sing]; turn = 0.92 if w else 0.10; tilt = (0.0, 0.05, 0.0, -0.03)[i] if w else (0.05, -0.07)[sing]
    jm = jersey('#35b8d6', '#ffffff', n1=38, n2=8, stripe=0.62, duty=0.3); tr = cloth('#7a86e8'); wel = gloss('#4cc062', rough=0.22, coat=0.7); mit = plush('#ffdc4a', fuzz=0.8)
    def bt(o, toe, up):
        boot(o, toe, wel, 0.82, up=up, h=0.90, sole=paint('#fff0d0'), r=0.39)
        with at(m=basis(o, up, toe)), at(k=0.82):         # frogs
            for s in (-1, 1): ball((0.17 * s, 0.86, 0.36), 0.14, wel, n=14, m=10); ball((0.17 * s, 0.95, 0.40), 0.095, gloss('#ffffff'), n=12, m=8); ball((0.17 * s, 1.03, 0.42), 0.05, gloss('#1c1420'), n=10, m=6)
    if w: walklegs(i, 1.66 + bob, tr, bt, reach=0.70, lift=0.36, gap=0.31, l=(0.80, 0.80), r=(0.42, 0.37, 0.29), k=0.82)
    else: stand(1.66 + bob, tr, bt, gap=0.36, top=1.74, r=(0.42, 0.37, 0.29), k=0.82)
    with at((0, 0, bob), (0.05 if w else 0, tilt, turn)):
        ball((0, 0, 1.66), (0.70, 0.60, 0.42), tr, n=28, m=14)
        T = Trunk([(0, 0, 1.55), (0, -0.06, 2.0), (0, -0.04, 2.55), (0, 0, 3.0), (0, 0.02, 3.3)], [0.74, 0.84, 0.80, 0.68, 0.40], jm, flat=(1, 0.88), caps=(0.4, 0.5)); gold = yarn('#ffc93f', twist=6); z = -bob
        f = curtain(3.44, 0.98 + z * 0.5, 0.26 + z, felt('#e0407a', sheen=1.0), felt('#ffb74a'), train=0.70 if w else 0.40, sway=(0.0, -0.12, 0.0, 0.12)[i] if w else (-0.10, 0.10)[sing])
        for j in range(11):         # it still has its rings
            u = (j + 0.5) / 11; p = f(u, 0.085, 1.0, 0.07); o = unit(v3(p[0], p[1], 0))
            with at(m=basis(p, unit(o * 0.75 + v3(0, 0, 0.66)), (0, 0, 1))): hoop(0.125, 0.036, gilt(), m=18, n=7)
        a, b = f(0.0, 0.17, 1.04), f(1.0, 0.17, 1.04); m = (a + b) / 2 + v3(0, -0.06, -0.10); tube([a, m, b], 0.075, gold, n=9, s=5)
        for s in (-1, 1):          # and the cord that used to hold it back
            e = m + v3(0.13 * s, -0.08, -0.52 - 0.08 * s); tube([m, lerp(m, e, 0.5) + v3(0, -0.05, 0), e], 0.05, gold, n=8); ball(e, 0.10, gold, n=12, m=8); strands([[e, e + v3(0.09 * cos(t), 0.09 * sin(t), -0.30)] for t in np.linspace(0, TAU, 9, endpoint=False)], [0.034] * 9, gold, n=5, s=2)
        ball(m, 0.13, gold, n=12, m=9); hc = out((0, -0.06, 4.14)); el = out((0.0, -0.45, 2.15) if w else (-0.10, -0.80, 2.15)); tube([(0, 0.0, 3.2), (0, 0.0, 3.5)], [0.44, 0.42], jm, n=20)
    # a wooden spoon, out of the opening
    if w: g, ax = v3(1.52, -1.02, 2.62 + bob), unit((0.20 + (0.0, 0.12, 0.0, -0.12)[i], -0.12, 1))
    else: g, ax = (v3(-1.16, -1.50, 2.62), v3(-1.32, -1.46, 3.10))[sing], unit(((-0.22, -0.12, 1), (-0.38, -0.12, 1))[sing])
    sp = wood('#eec084', rough=0.5); tube([g - ax * 0.62, g + ax * 1.05], [0.085, 0.075], sp, n=12, s=3); c = g + ax * 1.42
    with at(m=basis(c, ax, (0.25, 1, 0))):
        def bowl(V): V = V.copy(); f_ = V[:, 1] < 0; V[f_, 1] *= -0.35; return V
        ball((0, 0, 0), (0.30, 0.17, 0.43), sp, n=26, m=18, warp=bowl)
    bow(g + ax * 0.95 + v3(0, -0.10, 0), 0.26, felt('#ff5a7a'), tails=0.9)
    b = g + unit(el - g) * 0.40; tube([el, lerp(el, b, 0.5), b], [0.33, 0.31, 0.25], jm, n=20, s=4); grip(g, ax, b, 0.46, mit, side=-1, cuff=mit)
    k = i if w else (0, 2)[sing]
    kid(hc, 1.12, '#a86d48', rot=(-0.06, (0.0, 0.06, 0.0, -0.05)[i] if w else (0.10, -0.12)[sing], 0.60 if w else (0.0, -0.10)[sing]), look=(0.25, 0.1) if w else (-0.1, 0.1), eyes='open' if w else ('open', 'happy')[sing], mouth=('laugh', 'sing', 'laugh', 'laugh')[k] if w else 'laugh', gape=(0.60, 0.75, 0.95, 0.75)[k] if w else (0.55, 1.05)[sing], mw=0.25, lips='#9c5a46',
        hair=lambda q: curls(q, '#5a3328', hl=(54, 64, 100, 126), n=84, r=0.17, up=0.08, thick=0.38), extra=lambda q: crown(hop=(0.0, 0.13, 0.0, 0.10)[i] if w else (0.0, 0.06)[sing], nod=0.02, roll=(0.10, 0.17, 0.10, 0.04)[i] if w else (0.12, -0.10)[sing]))


# ---------- the angel ----------

def wing(s, flap=0.0, k=1.0):
    """Cardboard and paper feathers. Root at the bench's origin, spreading to s."""
    with at((0, 0, 0), (0, -0.16 * s - flap * s, 0.42 * s), (k * s, k, k)):
        brd = [(0.0, -0.30), (0.05, 0.45), (0.45, 0.80), (1.0, 1.06), (1.62, 1.20), (2.04, 1.02), (1.98, 0.62), (1.70, 0.15), (1.30, -0.30), (0.75, -0.62), (0.28, -0.62)]
        slab(brd, 0.07, paint('#c99558', rough=0.95), bev=0.015, s=4); paper = felt('#ffffff', sheen=0.2, fuzz=0.35); cream = felt('#ffeed8', sheen=0.2, fuzz=0.35); rows = []
        def row(a0, a1, b0, b1, n, d0, d1, l0, l1, wd, y):
            P, R, S = [], [], []
            for j in range(n):
                t = j / (n - 1); p = v3(lerp(a0[0], a1[0], t), y - 0.03 * (j % 2), lerp(a0[1], a1[1], t) + b0 * sin(PI * t)); a = rad(lerp(d0, d1, t)); l = lerp(l0, l1, t) * (1 + 0.12 * sin(PI * t)); u = v3(cos(a), 0, sin(a))
                P.append([p, p + u * l * 0.35 + v3(0, -0.05, 0), p + u * l * 0.72 + v3(0, -0.06, 0), p + u * l]); R.append([wd * 0.45, wd, wd * 0.95, wd * 0.22]); S.append((-sin(a), 0, cos(a)))
            return P, R, S
        for m, q in ((paper, row((0.30, -0.35), (1.80, 0.95), 0.0, 0, 8, -98, -12, 0.95, 0.80, 0.19, -0.03)), (cream, row((0.30, 0.0), (1.55, 1.05), 0.05, 0, 7, -100, -22, 0.80, 0.70, 0.175, -0.10)), (paper, row((0.24, 0.38), (1.25, 1.12), 0.05, 0, 6, -104, -34, 0.66, 0.56, 0.16, -0.17))):
            strands(q[0], q[1], m, n=8, s=4, flat=(1.0, 0.13), side=q[2])


def angel(i=None, sing=0):
    out = homeward(); w = i is not None; bob = BOB[i] if w else (0.0, 0.08)[sing]; turn = 0.80 if w else 0.0; tilt = (0.0, 0.05, 0.0, -0.04)[i] if w else (-0.05, 0.06)[sing]
    lin_ = cloth('#fffaf4', '#ff9db8', 'dots', k=(20, 11), duty=0.34, wrinkle=0.7); frill = cloth('#ffffff', wrinkle=0.6); st = jersey('#ffffff', '#ff6f95', n1=22, n2=9, stripe=0.4); red = clay('#e4473e', rough=0.36, sss=0.0, lumps=0.7, coat=0.3); mit = jersey('#5fb4f2', n1=22, n2=10)
    bt = lambda o, toe, up: boot(o, toe, red, 0.86, up=up, h=0.92, sole=paint('#ffe6b8'), top=WOOL)
    if w: walklegs(i, 1.85 + bob, st, bt, reach=0.76, lift=0.40, gap=0.32, l=(0.895, 0.895), r=(0.36, 0.33, 0.28), k=0.86, tuck=1.04)
    else: stand(1.85 + bob, st, bt, gap=0.36, top=1.93, r=(0.36, 0.33, 0.28), k=0.86)
    with at((0, 0, bob), (0.05 if w else 0, tilt, turn)):
        prof = np.array([(0, 0.42, 3.72), (0.07, 0.60, 3.60), (0.18, 0.76, 3.25), (0.45, 0.90, 2.45), (0.75, 1.12, 1.62), (1, 1.36, 1.02)]); q = np.linspace(0, 1, 24); s_ = np.stack([np.interp(q, prof[:, 0], prof[:, j]) for j in (1, 2)], 1)
        for _ in range(3): s_[1:-1] = (s_[:-2] + 2 * s_[1:-1] + s_[2:]) / 4
        sw = (0.10, 0.0, -0.10, 0.0)[i] if w else (-0.10, 0.10)[sing]; wide = (1.10, 1.0, 1.10, 1.0)[i] if w else 1.0
        def g(u, v, k=1.0):
            a = u * TAU; r = np.interp(v, q, s_[:, 0]) * k * (1 + 0.07 * v ** 1.5 * cos(a * 9)); return v3(sin(a) * r * lerp(1, 1.0 if w else wide, v) + (0 if w else sw * v * v), -cos(a) * r * 0.90 * lerp(1, wide, v) + (0.10 * v * v if w else 0) - (sw * v * v if w else 0), np.interp(v, q, s_[:, 1]))
        sheet(g, 90, 26, lin_, thick=0.04, closed=True)
        def fr(u, v): a = u * TAU; p = g(u, 0.985); o = unit(v3(p[0], p[1], 0)); return p + o * (0.02 + 0.13 * v + 0.05 * v * cos(a * 30)) + v3(0, 0, -0.17 * v + 0.05 * (1 - v))
        sheet(fr, 180, 5, frill, thick=0.03, closed=True); ring([g(u, 0.955, 1.015) for u in np.linspace(0, 1, 40, endpoint=False)], 0.035, felt('#ff7f9f'), n=6, s=2)
        nk = lambda u, v: v3(sin(u * TAU) * (0.46 + 0.22 * v + 0.05 * v * cos(u * TAU * 14)), -cos(u * TAU) * (0.44 + 0.22 * v + 0.05 * v * cos(u * TAU * 14)), 3.72 - 0.10 * v + 0.06 * (1 - v)); sheet(nk, 110, 5, frill, thick=0.03, closed=True)
        bow((0, -0.70, 3.50), 0.24, felt('#ff7f9f'), tails=1.0)
        fl = (-0.05, 0.16, -0.05, 0.16)[i] if w else (-0.02, 0.20)[sing]
        for s in (-1, 1):
            with at((0.18 * s, 0.76, 2.98)): wing(s, fl, 1.06 if w else 1.24)
        for s in (-1, 1): tube([(0.24 * s, 0.68, 3.1), (0.46 * s, 0.35, 3.62), (0.60 * s, -0.10, 3.52), (0.62 * s, -0.52, 3.0), (0.60 * s, -0.66, 2.6)], 0.035, yarn('#c98f4a', twist=7), n=6, s=5)
        # the book of carols
        S = [out((0.68 * s, -0.04, 3.22)) for s in (-1, 1)]; hc = out((0, -0.05, 4.62)); up = (0.0, 0.03, 0.0, 0.03)[i] if w else (0, 0.10)[sing]
        with at((0, -1.36, 2.62 + up), (0.62, 0, 0)):
            for s in (-1, 1):
                with at((0, 0, 0), (0, 0, 0.30 * s)): box((0.40 * s, 0, 0), (0.78, 0.07, 1.02), felt('#e4473e'), bev=0.03); box((0.38 * s, 0.07, 0), (0.70, 0.09, 0.94), paint('#fff8e6', rough=0.9), bev=0.03)
            st5 = [(0.21 * sin(j * PI / 5) * (1 if j % 2 == 0 else 0.45), 0.21 * cos(j * PI / 5) * (1 if j % 2 == 0 else 0.45)) for j in range(10)]
            for s in (-1, 1):
                with at((0, 0, 0), (0, 0, 0.30 * s)), at((0.40 * s, -0.07, 0.05)): slab(st5, 0.03, foil('#ffcf52'), bev=0.006)
            H = [out((0.74 * s, -0.20, -0.30)) for s in (-1, 1)]
    for s in (1, -1):
        j = 0 if s < 0 else 1; o = H[j]; b = o + unit(S[j] - o) * 0.36 + v3(0, 0, -0.06); sleeve(S[j], b, (0.7 * s if not w else -0.1, 0.1, -1), lin_, l=(0.86, 0.80), r=(0.35, 0.34, 0.33)); d = unit(o - b)
        with at(m=basis(b, d)): sheet(lambda u, v: v3(sin(u * TAU) * (0.26 + 0.20 * v + 0.04 * v * cos(u * TAU * 9)), -cos(u * TAU) * (0.26 + 0.20 * v + 0.04 * v * cos(u * TAU * 9)), -0.06 + 0.16 * v), 60, 4, frill, thick=0.03, closed=True)
        grip(o, (0.1, 0.1, 1), b, 0.40, mit, side=-s)
    def halo(q):
        wr = metal('#e8e2d8', rough=0.3); r = (0.06, 0.12, 0.06, 0.0)[i] if w else (0.10, -0.08)[sing]
        tube([(0.10, 0.90, -0.10), (0.14, 1.12, 0.60), (0.10, 0.92, 1.22), (0.02, 0.55, 1.50)], 0.026, wr, n=6, s=6)
        with at((0, 0.02, 1.52), (0.16, r, 0)):
            hoop(0.60, 0.05, gilt(), m=40, n=8); rnd = random.Random(8); P = []
            for j in range(230):
                a = j / 230 * TAU; c = v3(cos(a) * 0.60, sin(a) * 0.60, 0); t = rnd.uniform(0, TAU); o = v3(cos(a) * cos(t), sin(a) * cos(t), sin(t)); P.append([c, c + o * rnd.uniform(0.13, 0.19)])
            strands(P, [[0.018, 0.010]] * len(P), foil('#ffdf70', rough=0.22, metalness=0.7), n=4, s=1)
        for s in (-1, 1): braid([(0.86 * s, 0.10, -0.22), (1.02 * s, -0.06, -0.62), (1.02 * s, -0.22, -1.10), (0.94 * s, -0.34, -1.52)], 0.19, yarn('#d9703a'), turns=5, tie=felt('#ff7f9f')); bow((0.94 * s, -0.52, -1.50), 0.22, felt('#ff7f9f'), tails=0.7)
    k = i if w else (0, 2)[sing]
    kid(hc, 1.14, '#f9d2b8', rot=(0.02 if w else (0.04, -0.10)[sing], (0.0, 0.05, 0.0, -0.05)[i] if w else (-0.10, 0.10)[sing], 0.56 if w else (0.05, -0.05)[sing]), look=(0.15, -0.15) if w else (0.0, 0.05), eyes='open' if w else ('open', 'happy')[sing], lash=True, mouth=('laugh', 'sing', 'laugh', 'laugh')[k] if w else 'laugh', gape=(0.60, 0.95, 0.95, 0.75)[k] if w else (0.55, 1.10)[sing], mw=0.24, brow=(-0.50, 0.12), browc='#d9703a', browr=0.034,
        hair=lambda q: (comb(q, '#d9703a', hl=(40, 56, 92, 122), crown=(0, 0.0, 1), n=56, r=0.09, lift=0.07), freckles(q)), extra=halo)


# ---------- the turon ----------

def turonhead(jaw=0.0, blink=False):
    """Carved out of wood, by an uncle. Snout along -Y, the neck goes in behind."""
    wd = wood('#c98a4c', dark='#a06434', rough=0.55, axis=1, grain=0.7); lt = wood('#eec48a', dark='#d9a263', rough=0.55, axis=1, grain=0.7); ink = clay('#4a2a22', sss=0, lumps=0.4)
    def block(rows, mat, p=3.4):
        a = np.linspace(0, TAU, 36, endpoint=False); c, s = np.cos(a), np.sin(a); m = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p); return loft([np.stack([c * m * hw, np.full(36, y), (t + b) / 2 + s * m * (t - b) / 2], 1) for y, hw, t, b in rows], mat, sharp=50)
    sp = lambda R: spline(np.array(R, float), 5)
    block(sp([(0.62, 0.30, 0.42, -0.02), (0.45, 0.55, 0.66, -0.18), (0.05, 0.66, 0.74, -0.24), (-0.40, 0.62, 0.66, -0.22), (-0.80, 0.50, 0.44, -0.18), (-1.25, 0.50, 0.34, -0.18), (-1.60, 0.50, 0.30, -0.16), (-1.74, 0.38, 0.18, -0.08)]), wd)
    ball((0, -1.62, 0.10), (0.53, 0.24, 0.27), lt, n=26, m=16)                      # the pale end of the snout
    for s in (-1, 1):
        ball((0.22 * s, -1.84, 0.20), (0.095, 0.05, 0.075), ink, n=14, m=9); ball((0.565 * s, -0.62, 0.05), (0.05, 0.20, 0.17), paint('#ff8f8f', rough=0.8), n=18, m=10)
        ball((0.20 * s, -1.70, -0.20), (0.15, 0.10, 0.17), gloss('#fff6df', rough=0.3), n=14, m=10)       # two good teeth
        # eyes
        c = v3(0.40 * s, -0.52, 0.62); out = unit((0.42 * s, -0.86, 0.32)); ball(c - out * 0.185, 0.365, wd, n=48, m=34)
        if blink:
            t = np.linspace(-1, 1, 9); sd = unit(np.cross((0, 0, 1), out)); uu = np.cross(out, sd); tube([c + out * (0.27 * sqrt(max(0.05, 1 - (q * 0.62) ** 2))) + sd * q * 0.24 + uu * (-0.03 + 0.10 * (1 - q * q)) for q in t], [0.02, 0.045, 0.05, 0.045, 0.02], ink, n=7, s=1)
        else:
            ball(c, 0.30, gloss('#fffaf0', rough=0.12, coat=0.8), n=44, m=30); d = unit(out + v3(0.10, -0.25, -0.06))
            with at(m=basis(c + d * 0.215, d)): ball((0, 0, 0), (0.155, 0.155, 0.10), gloss('#2a1620', rough=0.06, coat=1.0), n=20, m=12)
            ball(c + d * 0.30 + v3(-0.05, 0, 0.075), 0.036, lampglow('#ffffff', 2.2), n=8, m=6)
        sd = unit(np.cross((0, 0, 1), out)); uu = np.cross(out, sd)              # lashes for a film star
        for q in (-0.8, -0.35, 0.1, 0.55, 0.95): p = c + (sd * sin(q) * 0.31 + uu * (0.21 if not blink else 0.04) + out * cos(q) * 0.24); tube([p, p + (sd * sin(q) * 0.5 + uu * (0.8 if not blink else -0.55) + out * 0.7) * 0.15, p + (sd * sin(q) * 0.9 + uu * (1.5 if not blink else -0.55) + out * 0.8) * 0.20], [0.034, 0.030, 0.010], ink, n=6, s=3)
        # ears and horns
        E = [v3(0.55 * s, 0.22, 0.48), v3(0.88 * s, 0.24, 0.58), v3(1.18 * s, 0.20, 0.44), v3(1.36 * s, 0.14, 0.20)]; tube(E, [0.10, 0.24, 0.22, 0.05], felt('#a9683a'), n=14, s=5, flat=(1.0, 0.36), side=(0, 0, 1)); tube([p + v3(0, -0.07, 0.0) for p in E], [0.05, 0.15, 0.13, 0.02], felt('#ffb3a0'), n=12, s=5, flat=(1.0, 0.30), side=(0, 0, 1))
        hn = [v3(0.34 * s, 0.18, 0.66), v3(0.66 * s, 0.22, 1.00), v3(0.86 * s, 0.16, 1.42), v3(0.70 * s, 0.02, 1.84)]; tube(hn, [0.19, 0.165, 0.12, 0.05], gloss('#fff0cc', rough=0.35, coat=0.2), n=16, s=6)
        for t in (0.30, 0.42, 0.54): Q = spline(hn, 12); j = int(t * (len(Q) - 1)); hoop_at(Q[j], Q[j + 1] - Q[j - 1], lerp(0.185, 0.12, t), 0.030, felt('#e4473e'))
    # a fringe
    rnd = random.Random(3); P = []
    for j in range(26): a = lerp(-0.42, 0.42, j / 25); P.append([v3(a * 0.9, 0.22 + rnd.uniform(-0.1, 0.1), 0.70), v3(a * 1.0, -0.08, 0.98 + rnd.uniform(-0.05, 0.08)), v3(a * 1.05, -0.38, 0.92), v3(a * 0.95 + rnd.uniform(-0.05, 0.05), -0.60, 0.66 + rnd.uniform(-0.10, 0.06))])
    strands(P, [[0.07, 0.08, 0.075, 0.03]] * len(P), yarn('#7a4a30'), n=6, s=3)
    # a flower behind the ear
    flower((-0.74, -0.06, 0.74), (-0.62, -0.72, 0.30), 0.40, '#ff5a7a', n=6, fat=0.8); tube([(-0.62, 0.05, 0.60), (-0.86, -0.02, 0.46), (-1.02, -0.12, 0.44)], [0.03, 0.12, 0.02], felt('#5aa84f'), n=10, s=4, flat=(1, 0.3), side=(0, 0, 1))
    # the jaw
    with at((0, -0.02, -0.16), (jaw, 0, 0)):
        block(sp([(0.10, 0.40, 0.02, -0.18), (-0.35, 0.47, 0.00, -0.26), (-0.90, 0.45, -0.02, -0.28), (-1.40, 0.44, -0.02, -0.27), (-1.58, 0.32, -0.06, -0.20)]), lt)
        for s in (-1, 1): ball((0.17 * s, -1.42, 0.05), (0.12, 0.09, 0.13), gloss('#fff6df', rough=0.3), n=12, m=9)
        tube([(0, -0.30, 0.02), (0, -0.85, 0.09), (0, -1.30, 0.10), (0, -1.66, 0.02), (0, -1.80, -0.20 - 0.10 * (jaw > 0.2))], [0.20, 0.27, 0.28, 0.27, 0.20], felt('#ff5f6a'), n=16, s=5, flat=(1.0, 0.24), side=(1, 0, 0))
        if jaw > 0.2: sheet(lambda u, v: v3(lerp(-0.40, 0.40, u), lerp(0.05, -0.55, v), 0.02 + 0.02 * v), 6, 6, clay('#7a2a34', sss=0))


def hoop_at(p, d, R, r, mat):
    with at(m=basis(p, d)): hoop(R, r, mat, m=24, n=7)


def turon(i=None, sing=0):
    """Forward is -Y on this bench. The front child holds the head up and looks out, the back child holds on."""
    w = i is not None; turn = 1.20 if w else 0.62; f1 = BOB[i] if w else (0.0, 0.14)[sing]; f2 = BOB[(i + 1) % 4] if w else (0.10, 0.0)[sing]; jaw = (0.03, 0.46, 0.03, 0.46)[i] if w else (0.03, 0.50)[sing]; snap = jaw > 0.2
    hem = 1.62; yc, ry, rx = 0.28, 2.04, 1.06; H = lambda y: 3.62 + (1.05 + f1) * math.exp(-((y + 0.95) / 0.85) ** 2) + (0.42 + f2) * math.exp(-((y - 1.25) / 0.75) ** 2)
    def hide(a, v, up=0.0):
        """The blanket: a goes round it from the front, v down from the ridge to the hem."""
        p = 2.7; c, s = sin(a), -cos(a); m = (abs(c) ** p + abs(s) ** p) ** (-1 / p); t = min(clamp(v, 0, 1.2) * PI / 2, PI / 2); g = sin(t) ** 0.62 * (1 + 0.12 * max(0, v - 0.6)); y = yc + s * m * ry * g
        q = 1 + 0.035 * max(0, v - 0.35) * cos(a * 11 + 1) + up; return v3(c * m * rx * g * q, yc + (y - yc) * q, hem + (H(y) - hem) * max(0.0, cos(t)) ** 0.72 - max(0, v - 1) * 2.4)
    def normal(a, v): p = hide(a, v); n = unit(np.cross(hide(a + 0.02, v) - p, hide(a, v + 0.02) - p)); return n if np.dot(n, p - v3(0, yc, 2.4)) > 0 else -n
    # two pairs of legs, never in step
    ca, sa = cos(turn), sin(turn); yellow, violet = clay('#ffc62e', rough=0.28, sss=0, coat=0.6), clay('#8a6ae0', rough=0.4, sss=0, coat=0.2)
    for tm, bm, top, y0, ph in ((jersey('#ff7fa5', '#ffffff', n1=20, n2=8, stripe=0.42), violet, WOOL, 1.42, 3), (cloth('#4f86d8'), yellow, None, -0.84, 0)):
        x, y = -y0 * sa, y0 * ca; bt = lambda o, toe, up: boot(o, toe, bm, 0.80, up=up, h=0.88, sole=paint('#fff0d0'), top=top, r=0.38)
        if w: walklegs(i + ph, 1.80, tm, bt, reach=0.60, lift=0.36, gap=0.33, l=(0.875, 0.875), r=(0.38, 0.35, 0.29), k=0.80, x=x, y=y)
        else:
            with at((x, y, 0), (0, 0, turn * 0.8)): stand(1.80, tm, bt, gap=0.38, r=(0.38, 0.35, 0.29), k=0.80)
    with at((0, 0, 0), (0, 0, turn)):
        fa = rad(-36 if w else -13); V = np.linspace(0.3, 0.98, 60); fv = V[int(np.argmin([abs(hide(fa, v)[2] - 3.02 - f1) for v in V]))]; fp, fn = hide(fa, fv), normal(fa, fv); fn = unit(v3(fn[0], fn[1], 0)); fc = fp - fn * 0.30      # where a face looks out
        sheet(lambda u, v: hide(u * TAU, lerp(0.02, 1.0, v)), 72, 26, felt('#9a6238'), thick=0.06, closed=True)
        rnd = random.Random(11); P, R = [[], [], []], [[], [], []]; eye_ = np.array(at.stack[-1].inverted())[:3, :3] @ np.array([0, -CT, ST]); pa, pv = rad(-92), 0.60
        for j in range(15):
            v = 0.10 + j * 0.0655; n = int(24 + 40 * sin(min(1, v) * PI / 2))
            for k in range(n):
                a = (k + 0.5 * (j % 2) + rnd.uniform(-0.25, 0.25)) / n * TAU; p, nn = hide(a, v), normal(a, v); l = rnd.uniform(0.085, 0.13); b = rnd.randrange(3); q1, q2 = hide(a + rnd.uniform(-0.04, 0.04), v + l * 0.55), hide(a + rnd.uniform(-0.07, 0.07), v + l * 1.15); k1, k2 = rnd.uniform(0.12, 0.20), rnd.uniform(0.02, 0.12)
                o = p - fc; o = o - fn * np.dot(o, fn); d = (a - pa + PI) % TAU - PI
                if nn @ eye_ < -0.35 or (np.linalg.norm(o) < 0.86 and np.dot(p - v3(0, yc, 0), fn) > 0) or (abs(d) < 0.31 and pv - 0.25 < v < pv + 0.17): continue
                P[b].append([p, q1 + nn * k1, q2 + nn * k2]); R[b].append([0.08, 0.10, 0.045])
        for b, c in enumerate(('#c07f46', '#d89a5c', '#a5673a')): strands(P[b], R[b], yarn(c, twist=5), n=6, s=3)
        # a patch: it is only a blanket
        pt = lambda u, v, up=0.10: hide(pa + (u - 0.5) * 0.66, pv - 0.10 + 0.27 * v, up); sheet(lambda u, v: pt(u, v), 14, 12, cloth('#ffd45a', '#ff7f5a', 'check', (3, 3)), thick=0.06); st = []
        for k in range(20):
            t = (k + 0.5) / 5 % 1; e = [(t, 0.05), (0.95, t), (1 - t, 0.95), (0.05, 1 - t)][k // 5]; m = [(0, -0.13), (0.11, 0), (0, 0.13), (-0.11, 0)][k // 5]; st.append([pt(e[0], e[1], 0.115), pt(e[0] + m[0], e[1] + m[1], 0.125)])
        strands(st, [0.026] * len(st), yarn('#ffffff'), n=5, s=2)
        # neck, collar, bell
        hd = v3(0, -1.72, 5.16 + f1); fur = []; tube([(0, -0.95, 3.7 + f1), (0, -1.30, 4.25 + f1), (0, -1.45, 4.85 + f1)], [0.95, 0.74, 0.56], felt('#9a6238'), n=24, s=5)
        for j in range(5):
            t = j / 4; c = lerp(v3(0, -1.02, 3.86 + f1), v3(0, -1.42, 4.80 + f1), t); r = lerp(0.92, 0.60, t); n = 22
            for k in range(n): a = (k + 0.5 * (j % 2)) / n * TAU + rnd.uniform(-0.1, 0.1); o = v3(sin(a), -cos(a), 0); p = c + o * r; fur.append([p, p + o * 0.16 + v3(0, 0, -0.18), p + o * 0.12 + v3(0, 0, -0.42)])
        strands(fur, [[0.08, 0.10, 0.045]] * len(fur), yarn('#c07f46', twist=5), n=6, s=3)
        ring([v3(sin(a) * 0.80, -1.38 - cos(a) * 0.78, 4.52 + f1 - 0.22 * cos(a)) for a in np.linspace(0, TAU, 18, endpoint=False)], 0.10, felt('#e4473e'), n=10, s=3, side=(0, 0, 1), flat=(1.4, 0.6)); bell((0.0, -2.30, 4.00 + f1), 0.31)
        with at(hd, (-0.06 + (-0.16 if snap else 0.05), 0, -0.24 if w else -0.16), 1.04): turonhead(jaw)
        # the front child, in a hood of shag
        t = math.atan2(fn[0], -fn[1]); lk = -0.22 if w else -0.10; k = i if w else (0, 2)[sing]
        kid(fc, 0.86, '#dfa273', rot=(-0.06, 0.10 if snap else -0.05, t + lk), look=(0.35, 0.3) if w else (0.0, 0.15), eyes=('open', 'open', 'open', 'happy')[i] if w else ('happy', 'open')[sing], mouth='laugh', gape=(0.5, 0.95, 0.5, 0.95)[i] if w else (1.0, 0.55)[sing], mw=0.27, ears=False, browc='#5a3428', brow=(-0.25, 0.08), browr=0.040, hair=lambda q: comb(q, '#6a4030', hl=(50, 58, 84, 120), crown=(0, 0.1, 1), n=40, r=0.10, lift=0.05))
        e1 = unit(np.cross(fn, (0, 0, 1))); e2 = np.cross(e1, fn); hood = []
        for j in range(2):
            for k in range(30): a = (k + 0.5 * j) / 30 * TAU + rnd.uniform(-0.05, 0.05); e = cos(a) * e1 + sin(a) * e2; q = fc + fn * 0.42 + e * (0.80 + 0.06 * j); hood.append([q, q + fn * (0.14 - 0.06 * j) + e * 0.13, q + fn * (0.02 - 0.10 * j) + e * 0.38 + v3(0, 0, -0.05)])
        strands(hood, [[0.075, 0.10, 0.045]] * len(hood), yarn('#d89a5c', twist=5), n=6, s=3)
        # the tail is a rope
        q = (0.16, -0.10)[int(snap)]; a = hide(PI, 0.52); e = a + v3(q, 0.78, -0.95); tube([a, a + v3(0, 0.40, 0.18), a + v3(0.05, 0.72, -0.25), e], [0.10, 0.085, 0.08, 0.075], yarn('#f0d29a', twist=5), n=10, s=6)
        strands([[e, e + v3(0.12 * cos(t), 0.12 * sin(t), -0.22), e + v3(0.16 * cos(t), 0.16 * sin(t), -0.50)] for t in np.linspace(0, TAU, 14, endpoint=False)], [[0.05, 0.055, 0.03]] * 14, yarn('#f0d29a'), n=5, s=2)
        with at(e, (0, 0, -turn)): bow((0, -0.14, 0.02), 0.28, felt('#e4473e'), tails=0.7)


def bigger(f, k):
    def g(*a):
        with at((0, 0, 0), (0, 0, 0), k): return f(*a)
    return g


walk = lambda n, f, box, stride: {f'{n}-walk-{i}': dict(box=box, stride=stride, make=(lambda i=i: f(i))) for i in range(4)}
song = lambda n, f, box: {f'{n}-sing-{i}': dict(box=box, make=(lambda i=i: f(None, i))) for i in range(2)}
SPRITES = {      # one box to a figure
    **walk('star', star, (-29, -93, 27, 5), 32), **song('star', star, (-29, -93, 27, 5)),
    'carol-star': dict(box=(-20, -20, 20, 20), make=bigstar, glow=[(0, 0, 17, '#ffcc66')]),
    **walk('king', bigger(king, 1.08), (-26, -68, 27, 5), 30.2), **song('king', bigger(king, 1.08), (-26, -68, 27, 5)),
    **walk('angel', angel, (-35, -70, 32, 5), 30.4), **song('angel', angel, (-35, -70, 32, 5)),
    **walk('turon', turon, (-32, -73, 37, 6), 24), **song('turon', turon, (-32, -73, 37, 6)),
}
