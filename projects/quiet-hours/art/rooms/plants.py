"""Miss Achterberg talks to them. Lately it is more of a conversation."""
import kit
from props import *

SKIN, RED = '#f6cdae', '#d8683c'
DENIM, SHIRT, BOOT = '#4f7dbb', '#f7ecd2', '#f2c62e'
G1, G2, G3, LIME = '#6cc052', '#3f9650', '#2c7a48', '#b4dc62'
BX, BD, TX, TD = 60, 36, 113, 24


# ---------- things that grow ----------

HALF = [(0.30, -0.18), (0.80, -0.20), (1.18, 0.10), (1.30, 0.42), (0.50, 0.62), (1.38, 0.72), (1.38, 1.08), (0.48, 1.12), (1.26, 1.34), (1.12, 1.68), (0.38, 1.58), (0.92, 1.92), (0.70, 2.20), (0.26, 2.02), (0.40, 2.48)]


def monstera(base, way, k, col, rib, face=(0.0, 1, 0)):
    """A felt leaf with proper holes in it, ribs in wool."""
    P = [(0.0, 0.16)] + HALF + [(0.0, 2.86)] + [(-x, z) for x, z in HALF[::-1]]
    with at(m=basis(base, way, face)):
        slab(np.array(P) * k, 0.07, felt(col, fuzz=1.0), bev=0.03, s=3); y = -0.035; m = yarn(rib, twist=5)
        tube([(0, y, 0.1 * k), (0, y - 0.01, 1.4 * k), (0, y, 2.6 * k)], [0.055, 0.045, 0.02], m, n=6, s=3)
        for z0, x, z in ((0.25, 1.0, 0.18), (0.62, 1.15, 0.90), (1.08, 1.0, 1.44), (1.50, 0.72, 1.98)):
            for s in (-1, 1): tube([(0, y, z0 * k), (0.5 * x * s * k, y - 0.005, lerp(z0, z, 0.42) * k), (x * s * k, y, z * k)], [0.032, 0.028, 0.014], m, n=5, s=3)


def blade(base, way, l, w, col, rib=None, face=(0, 1, 0), droop=0.0, thick=0.05):
    """An ordinary leaf, a bit bent."""
    with at(m=basis(base, way, face)):
        def f(u, v):
            q = (u - 0.5) * 2; x = q * w * (sin(PI * clamp(v * 0.96 + 0.03)) ** 0.75); return v3(x, -droop * v * v * l + 0.22 * abs(q) ** 2 * w - 0.05, v * l)
        sheet(f, 9, 13, felt(col, fuzz=0.8), thick=thick)
        if rib: tube([(0, -droop * v * v * l - 0.09, v * l) for v in np.linspace(0.02, 0.92, 6)], [0.032, 0.012], yarn(rib, twist=5), n=5, s=2)


def pot(c, r, h, col='#c8603a', rim=None, soil=True):
    m = clay(col, scale=0.7) if rim is None else clay(col, scale=0.7)
    with at(c):
        lathe([(0, 0), (r * 0.70, 0), (r * 0.74, 0.04), (r * 0.92, h * 0.76), (r * 1.06, h * 0.76), (r * 1.10, h * 0.80), (r * 1.10, h * 0.97), (r * 1.05, h), (r * 0.95, h), (r * 0.90, h * 0.90)], m, n=48)
        if soil: ball((0, 0, h * 0.86), (r * 0.93, r * 0.93, h * 0.10), felt('#5a3626', fuzz=2.0), n=30, m=12)


def jungle():
    c = on(17, 52); z = W(17, 89, 52)[2]; pot(c, 1.32, z, '#cf6a42')
    for px, py, a, k, col in ((14, 34, -0.12, 0.92, G2), (20, 53, 0.58, 1.02, G1), (9, 54, -0.75, 0.95, G2), (24, 68, 1.28, 0.92, G2), (8, 72, -1.40, 0.78, G1), (15, 62, 0.10, 0.80, G3)):
        d = 46 + 6 * (py < 50); p = W(px, py, d); q = v3(sin(a), -0.30, cos(a))
        s = c + v3((px - 17) * 0.03, -0.1, z * 0.9); tube([s, lerp(s, p, 0.55) + v3((px - 17) * -0.02, 0.15, 0.25), p, p + q * 0.3 * k], [0.10, 0.085, 0.07, 0.04], clay('#4d9a4a'), n=10, s=6)
        monstera(p, q, k * 1.02, col, '#bfe58a', face=(0.15 * sin(a), 1, 0.30))


def pearls(sway=0.0):
    """String of pearls, in a teacup that was somebody's."""
    c = W(98, 13, 60); rnd = random.Random(3)
    with at((c[0], c[1], TOP), (0, 0.10 * sway, 0)), at((0, 0, c[2] - TOP)):
        for a in (0.5, 2.6, 4.7): tube([(cos(a) * 0.72, sin(a) * 0.72, 0.02), (0, 0, TOP - c[2])], 0.022, yarn('#f2e6c8'), n=5, s=1)
        lathe([(0, -0.85), (0.42, -0.85), (0.50, -0.80), (0.74, -0.35), (0.80, 0.02), (0.76, 0.04), (0.68, -0.30)], paint('#fff4e0', rough=0.3, coat=0.5), n=44, s=2); hoop(0.775, 0.045, paint('#e0523c', rough=0.4)).location = (0, 0, -0.30)
        ball((0, 0, -0.12), (0.70, 0.70, 0.18), felt(G2, fuzz=2), n=26, m=12)
        for i in range(8):
            a = PI + PI * (i + 0.5) / 8 + rnd.uniform(-0.1, 0.1); L = (1.7, 2.7, 1.9, 3.1, 2.3, 2.9, 1.6, 2.2)[i]; n = int(L / 0.25)
            P = [v3(cos(a) * (0.74 + 0.10 * min(1, j / 3)), sin(a) * (0.74 + 0.10 * min(1, j / 3)), 0.0 - j * 0.25 + 0.03) + v3(sway * 0.30 * (j / n) ** 1.5 + 0.05 * sin(j * 0.9 + i), 0, 0) for j in range(n)]
            tube(P, 0.022, yarn('#4d9a4a'), n=5, s=2)
            for j, q in enumerate(P[1:]): ball(q, rnd.uniform(0.105, 0.135), clay((G1, '#8fd05e', G2)[(i + j) % 3], scale=1.2), n=12, m=8)


def rack():
    w, w2 = wood('#b0764c', axis=0), wood('#9a6240'); x0, x1, d = 106, 160, 67; a, b = W(x0, 44, d), W(x1, 44, d); lo = W(x0, 78, d)[2]; y = a[1] + 0.85; mx = (a[0] + b[0]) / 2; ln = b[0] - a[0]
    for z in (a[2], lo): box((mx, y, z - 0.12), (ln + 0.3, 1.75, 0.24), w, bev=0.05)
    for x in (a[0] + 0.12, b[0] - 0.12):
        for q in (-0.80, 0.80): tube([(x, y + q, 0), (x, y + q, W(0, 41.5, d)[2])], 0.13, w2, n=12); ball((x, y + q, W(0, 41, d)[2]), 0.17, w2, n=14, m=10)
    # what they think is the sun
    z = a[2] - 0.52
    box((mx, y - 0.35, z + 0.24), (ln - 1.0, 0.5, 0.16), paint('#f7efe6'), bev=0.04); tube([(a[0] + 0.75, y - 0.35, z), (b[0] - 0.75, y - 0.35, z)], 0.115, lampglow('#ff86cc', 7), n=16, s=1)
    soft((mx, y - 0.35, z - 0.12), (mx, y - 0.1, 0), (ln - 1.2, 0.3), '#ff6cc4', 135)
    return mx, y, a[2], lo


RACK = {}


def low_shelf(y, lo):
    x = lambda px: W(px, 78, 67)[0]
    # hired to keep an eye on things. Has not moved since
    with at((x(133), y - 0.25, lo), (0, 0, 0.12), 0.92):
        ball((0, 0, 0.62), (0.52, 0.46, 0.62), felt('#3f7fc0'), n=26, m=16); hoop(0.50, 0.06, gloss('#4a2a1c')).location = (0, 0, 0.52); box((0, -0.48, 0.52), (0.18, 0.08, 0.15), metal('#f0c04a'), bev=0.02)
        for s in (-1, 1): ball((0.22 * s, -0.30, 0.10), (0.20, 0.30, 0.13), gloss('#5a3424'), n=16, m=10); tube([(0.42 * s, -0.05, 0.92), (0.58 * s, -0.25, 0.62), (0.30 * s, -0.44, 0.58)], [0.17, 0.16, 0.13], felt('#3f7fc0'), n=12)
        ball((0, 0, 1.28), (0.40, 0.38, 0.38), clay('#f6cdae'), n=24, m=16); ball((0, -0.38, 1.24), 0.13, clay('#ee9a86'), n=14, m=10)
        for s in (-1, 1): ball((0.15 * s, -0.34, 1.36), 0.045, gloss('#1c1626', rough=0.05), n=10, m=8)
        ball((0, -0.24, 0.96), (0.38, 0.24, 0.42), felt('#ffffff', fuzz=3), n=22, m=14)
        lathe([(0.45, 1.44), (0.47, 1.52), (0.34, 1.85), (0.14, 2.45), (0.02, 2.62)], felt('#e03c30'), n=30, s=3)
    # the children
    for px, col, n in ((143.5, '#f2b632', 3), (150, '#5fb0c8', 2), (156.5, '#e8788a', 4)):
        pot((x(px), y - 0.35, lo), 0.32, 0.58, col)
        for i in range(n): a = (i - (n - 1) / 2) * 0.55; blade((x(px), y - 0.35, lo + 0.5), (sin(a), -0.2, cos(a)), 0.62 + 0.12 * (i % 2), 0.17, '#8fd05e')


def top_shelf(y, z, sway=0.0, hop=0.0):
    """They like the hits."""
    x = lambda px: W(px, 44, 67)[0]
    # aloe
    pot((x(113), y - 0.1, z), 0.52, 0.85, '#5fb0c8')
    for i, a in enumerate((-1.05, -0.62, -0.25, 0.12, 0.50, 0.95)): blade((x(113) + a * 0.12, y - 0.15 + 0.1 * (i % 2), z + 0.72), (sin(a + 0.24 * sway), -0.25 - 0.2 * (i % 2), cos(a + 0.24 * sway)), 1.55 - 0.35 * abs(a), 0.15, (G2, G1)[i % 2], thick=0.13)
    # cactus, feels the cold
    with at((x(127.5), y - 0.2, z + hop * 0.30), (0, 0.16 * sway, 0)):
        pot((0, 0, 0), 0.50, 0.80, '#cf6a42'); gr = clay('#4d9f58')
        rib = lambda V: V * (1 + 0.055 * np.cos(np.arctan2(V[:, 1], V[:, 0]) * 11))[:, None]
        ball((0, 0, 1.45), (0.50, 0.50, 0.86), gr, n=88, m=22, warp=rib)
        for s, h in ((-1, 0.05), (1, 0.30)): tube([(0.40 * s, 0, 1.30 + h), (0.80 * s, -0.02, 1.34 + h), (0.86 * s, -0.02, 1.80 + h + 0.12 * sway * s)], [0.19, 0.21, 0.19], gr, n=20)
        rnd = random.Random(8)
        for i in range(34): a, h = rnd.uniform(PI, TAU), rnd.uniform(-0.45, 0.55); q = sqrt(1 - h * h) * 0.50; ball((cos(a) * q, sin(a) * q, 1.45 + h * 0.86), 0.030, clay('#fff8d8'), n=6, m=5)
        kn = felt('#ff5a44', fuzz=1.5)
        lathe([(0.45, 1.95), (0.475, 2.05), (0.46, 2.22), (0.34, 2.46), (0.05, 2.62)], kn, n=60, s=4); hoop(0.455, 0.085, felt('#fff6e6', fuzz=2)).location = (0, 0, 1.98); pompom((0, 0, 2.74), 0.20, '#fff1da')
        lathe([(0.52, 1.02), (0.56, 1.10), (0.55, 1.22), (0.50, 1.28)], kn, n=60, s=3); tube([(0.22, -0.50, 1.12), (0.28, -0.62, 0.85), (0.26 + 0.08 * sway, -0.62, 0.50)], [0.11, 0.12, 0.11], kn, n=12, flat=(1.5, 0.6))
    # the one that points up
    pot((x(141.5), y - 0.1, z), 0.52, 0.80, '#fff1da')
    for i in range(7): a = (i - 3) * 0.13; blade((x(141.5) + (i - 3) * 0.10, y - 0.15 + 0.12 * (i % 2), z + 0.70), (sin(a - 0.16 * sway), -0.05, cos(a - 0.16 * sway)), 1.95 - 0.16 * abs(i - 3) - 0.25 * (i % 2), 0.17, (G3, '#58a860')[i % 2], rib='#e4e07a', thick=0.08)
    # the one that points down
    pot((x(154), y - 0.2, z), 0.55, 0.75, '#f2b632'); rnd = random.Random(5)
    for i in range(6):
        a = PI + PI * (i + 0.5) / 6; L = (0.9, 1.7, 2.4, 1.2, 2.0, 1.0)[i]; p0 = v3(x(154) + cos(a) * 0.40, y - 0.2 + sin(a) * 0.40, z + 0.74); p1 = p0 + v3(cos(a) * 0.45, sin(a) * 0.55 - 0.35, 0.10); p2 = p1 + v3(cos(a) * 0.15 + 0.16 * sway, -0.05, -L * 0.55); p3 = p1 + v3(cos(a) * 0.1 + 0.34 * sway, 0, -L)
        S_ = spline(np.array([p0, p1, p2, p3]), 6); tube(S_, 0.028, clay('#4d9a4a'), n=6, raw=True)
        for j in range(2, len(S_), 3): s = 1 if j % 2 else -1; blade(S_[j], (0.8 * s + 0.2 * sway, -0.45, -0.35), 0.42, 0.18, ('#8fd05e', G1)[j % 2])


# ---------- the one that does most of the talking ----------

def trap(gape=0.16, turn=-0.62, nod=0.0, tilt=0.0, eyes='look', look=(-0.4, 0.0), to=(107.5, 62), wave=(0.25, 0.1), lump=None, cheeks=0.0, nozzle=False, k=1.0, lids=0.35):
    c = on(TX, TD); f = 1 + TD / 300; loc = lambda px, py, dy=0.0: v3((px - TX) / 10 * f, dy, 8 + ((122 - py) / 10 - 8) * f)
    with at(c):
        z = loc(0, 94)[2]; pot((0, 0, 0), 1.22, z, '#d2693f')
        for a, l in ((-1.25, 1.5), (1.15, 1.6), (0.35, 1.2), (-0.45, 1.1)): blade((a * 0.2, 0.15, z * 0.92), (sin(a), -0.35, cos(a)), l, 0.36, (G1, '#58b04e')[l > 1.3], rib=LIME, droop=0.12)
        with at((0.62, -0.92, z * 0.80), (rad(-5), 0.09, -0.10)):
            tube([(0, 0.05, -0.4), (0, 0.05, 0.95)], 0.065, wood('#c89a68'), n=8, s=1); box((0, 0, 1.02), (1.88, 0.09, 1.08), wood('#d8b07c', axis=0), bev=0.03); card((0, -0.052, 1.02), 1.80, 1.02, image('plants-sign'))
        h = loc(to[0], to[1], -0.15); back = v3(sin(-turn), cos(turn), 0) * 1.0 * k
        P = np.array([(0, 0.05, z * 0.85), (0.50, 0.12, lerp(z, h[2], 0.30)), (0.52, 0.12, lerp(z, h[2], 0.62)) if to[0] > 100 else (-0.4, 0.05, lerp(z, h[2], 0.80)), h + back * 1.25 + v3(0, 0, -0.30), h + back * 1.12 + v3(0, 0, -0.04)])
        st = clay('#5fae4c'); tube(P, [0.27, 0.23, 0.21, 0.24, 0.30], st, n=20, s=8)
        if lump is not None:
            q = spline(P, 10); i = int(lump * (len(q) - 1)); u = unit(q[min(i + 1, len(q) - 1)] - q[i - 1])
            with at(m=basis(q[i], u)): lathe([(0.18, -1.0), (0.40, -0.75), (0.47, -0.45), (0.46, 0.05), (0.36, 0.30), (0.27, 0.48), (0.34, 0.60), (0.33, 0.78), (0.18, 0.98)], st, n=36, s=4)
        for s, w in zip((-1, 1), wave):       # these are hands, as far as it is concerned
            q = lerp(P[1], P[2], 0.55); blade(q + v3(0.12 * s, -0.12, 0), (s * cos(w), -0.35, sin(w)), 1.45, 0.42, (G1, '#58b04e')[s > 0], rib=LIME, droop=0.05, face=(0, 1, 0.5))
        with at(h, (nod, tilt, turn), k): jaws(gape, eyes, look, cheeks, nozzle, lids)


def jaws(gape, eyes, look, cheeks, nozzle, lids):
    A, B, H = 1.12, 1.18, 0.86; top, low, lip, pink, deep = clay('#6cc052', painted=False), clay('#7fcb5e'), clay('#b4dc62'), clay('#ee5b78', rough=0.35), clay('#b82c52', rough=0.4); ivory = clay('#fffbe6', rough=0.35, lumps=0.2)
    el = lambda a, s=1.0: v3(cos(a) * A * s, sin(a) * B * s - B, 0)
    for up, m in ((1, top), (-1, low)):
        with at((0, B * 0.92, 0), (-gape * 0.40 if up > 0 else gape * 0.78, 0, 0)), at((0, 0, 0)):
            h = H * (1.0 if up > 0 else 0.72)
            def shell_(u, v, h=h, up=up): a, l = u * TAU, v * PI / 2 * 0.995; return v3(cos(l) * cos(a) * A, cos(l) * sin(a) * B - B, up * sin(l) ** 0.9 * h * (1 + 0.10 * cos(a * 2)))
            sheet(shell_, 48, 14, m, closed=True)
            def roof(u, v, up=up): a = u * TAU; q = 1 - v * 0.995; return v3(cos(a) * A * q * 0.99, sin(a) * B * q * 0.99 - B, up * 0.42 * (1 - q * q))
            sheet(roof, 40, 8, pink, closed=True)
            a = np.linspace(0, TAU, 60, endpoint=False); ring(np.stack([np.cos(a) * A, np.sin(a) * B - B, np.zeros(60)], 1), 0.125, lip, n=12, s=1)
            n = 9 if up > 0 else 8
            for i in range(n):
                t = lerp(PI * 1.00, PI * 2.00, (i + 0.5) / n); p = el(t, 1.02); o = v3(cos(t) * 0.42, sin(t) * 0.42, -up * 0.95); tube([p - o * 0.02, p + o * 0.20, p + o * 0.40], [0.105, 0.085, 0.025], ivory, n=10, s=3)
            if up < 0:
                ball((0, -B * 0.95, 0.02), (0.55, 0.78, 0.16), clay('#ff8aa0', rough=0.3), n=26, m=14); ball((0, -0.45, -0.05), (0.62, 0.42, 0.30), deep, n=22, m=14)
                for s in (-1, 1): ball((0.80 * s, -B * 1.48, -0.26), (0.22, 0.16, 0.16), clay('#f59a9a'), n=16, m=10)
                if cheeks:
                    for s in (-1, 1): ball((0.86 * s, -B * 0.95, -0.05), (0.62 * cheeks, 0.72 * cheeks, 0.58 * cheeks), low, n=28, m=18)
            else:
                rnd = random.Random(4)
                for i in range(9): t, l = rnd.uniform(PI * 1.1, PI * 1.9), rnd.uniform(0.35, 1.1); q = shell_(t / TAU, l / (PI / 2)); ball(q, (0.09, 0.09, 0.05), clay('#4fa546'), n=10, m=6, rot=(0.9, 0, 0))
                for s in (-1, 1): eye((0.46 * s, -B * 1.18, H * 0.98), s, eyes, look, lids)
    ball((0, B * 0.92 - 0.42, 0), (0.62, 0.40, 0.22 + 0.24 * gape), deep, n=24, m=14)
    if nozzle:       # evidence
        with at((0.22, -B * 1.98, 0.02), (0, 0.10, -1.35)): sprayhead()


def eye(c, s, how, look, lids):
    big = 1.14 if how == 'wide' else 1.0; r = 0.40 * big; lid = clay('#58ad48'); ink = gloss('#1c1226', rough=0.06, coat=1.0)
    with at(c, (0.10, 0.08 * s, 0)):
        if how in ('shut', 'squeeze'):
            ball((0, 0, 0), r, lid, n=26, m=18); t = np.linspace(-1.15, 1.15, 10)
            if how == 'shut': tube(np.stack([np.sin(t) * 0.24, -np.sqrt(r * r - (np.sin(t) * 0.24) ** 2 - (np.cos(t) * 0.16 - 0.10) ** 2) - 0.012, np.cos(t) * 0.16 - 0.10], 1), 0.042, ink, n=8, s=2)
            else:
                for q in (-1, 1): tube([(-0.17 * s, -r * 0.88, 0.15 * q), (0.12 * s, -r * 0.96, 0.0)], 0.045, ink, n=8, s=1)
            return
        ball((0, 0, 0), r, gloss('#ffffff', rough=0.12, coat=1.0), n=28, m=20)
        l = (0.32 * -s, 0.05) if how == 'cross' else look; d = unit(v3(l[0], -1, l[1])); p = r * (0.40 if how == 'wide' else 0.54)
        with at(m=basis(d * r * 0.80, d)): ball((0, 0, 0), (p, p, r * 0.27), ink, n=22, m=14); ball((-0.055, 0.075, r * 0.23), 0.055, gloss('#ffffff'), n=8, m=6)
        if how != 'wide':
            with at((0, 0, 0), (lerp(-0.95, 0.35, lids), 0, 0)): sheet(lambda u, v: v3(cos(v * PI / 2) * cos(u * TAU), cos(v * PI / 2) * sin(u * TAU), sin(v * PI / 2) * 0.999) * r * 1.09, 28, 9, lid, closed=True, thick=0.03)


# ---------- the bottle ----------

def sprayhead(sq=0.0):
    red = gloss('#e23b30', rough=0.25)
    lathe([(0.20, -0.02), (0.21, 0.0), (0.21, 0.13), (0.15, 0.16), (0, 0.16)], paint('#ffffff', rough=0.4), n=24); box((0.10, 0, 0.32), (0.74, 0.27, 0.30), red, bev=0.08); box((-0.16, 0, 0.22), (0.30, 0.25, 0.22), red, bev=0.06)
    tube([(0.44, 0, 0.33), (0.60, 0, 0.33)], [0.075, 0.09], paint('#ffd24a'), n=14, s=1, caps=(0.2, 0.2)); tube([(0.34, 0, 0.20), (0.36 - sq * 0.10, 0, 0.02), (0.30 - sq * 0.20, 0, -0.22)], [0.06, 0.055, 0.05], red, n=10)


def bottle(p, tilt=0.0, sq=0.0, turn=0.0):
    with at(p, (0, tilt, turn)):
        body = [(0, -1.70), (0.38, -1.70), (0.45, -1.62), (0.46, -1.10), (0.46, -0.66), (0.36, -0.36), (0.19, -0.18), (0.18, 0.0)]
        lathe(body, gloss('#a8e4f2', rough=0.08, coat=1.0), n=44, s=3); lathe([(0.468, -1.60), (0.474, -1.2), (0.474, -0.92)], gloss('#4fb4dc', rough=0.08, coat=1.0), n=44, s=1); hoop(0.475, 0.02, gloss('#e8fbff', rough=0.1)).location = (0, 0, -0.92)
        box((0, -0.44, -1.22), (0.40, 0.08, 0.40), paint('#ffffff', rough=0.7), bev=0.03); ball((0, -0.485, -1.22), (0.12, 0.02, 0.12), felt('#e23b30'), n=14, m=8)
        sprayhead(sq)


# ---------- Miss Achterberg ----------

def miss(hip=(0, 0, 3.75), chest=(0.05, 0, 5.15), neck=(0.12, 0, 6.42), hd=(0.24, -0.12, 7.62), hr=(0.02, 0.05, 0.42), feet=((-0.72, 0, 0.42), (0.72, -0.05, 0.42)), toes=((-0.45, -1, 0), (0.55, -1, 0)), knees=((-0.4, -1, 0), (0.4, -1, 0)),
         ra=((-1.62, -0.55, 4.25), (-1, 0.2, 0.0), (0.8, -0.35, -0.3), (0.3, 0.9, 0.2), 0.45), la=None, bot=(2.05, -0.85, 5.35), btilt=0.06, sq=0.0, eyes='open', look=(0.5, -0.05), mouth='smile', gape=0.5, brow=(-0.25, 0.08), blow=0.0, blush=0.75):
    hip, chest, neck, hd = [v3(*p) for p in (hip, chest, neck, hd)]
    den, den2, sh, bt, sk = cloth(DENIM, wrinkle=1.3), cloth('#3f69a6', wrinkle=1.0), cloth(SHIRT, wrinkle=1.0), gloss(BOOT, rough=0.22, coat=0.7), clay(SKIN); brass = metal('#f2c04a', rough=0.25)
    up = unit(neck - hip); wide = unit(np.cross((0, 1, 0), up))
    for i, s in enumerate((-1, 1)):
        a = hip + wide * 0.50 * s - up * 0.05; e, b = leg(a, feet[i], knees[i], den, bt, l=(1.90, 1.80), r=(0.66, 0.58, 0.50), toe=toes[i], s=1.02)
        q = unit(e - b); tube([b - q * 0.10, b + q * 0.45, b + q * 1.15], [0.50, 0.53, 0.60], bt, n=30, s=5, caps=(0.6, 0.03))
        with at(m=basis(b + q * 1.13, q)): hoop(0.595, 0.075, gloss('#fff1c0', rough=0.3))
    Trunk([hip - up * 0.22, hip + up * 0.2, lerp(hip, chest, 0.55)], [1.08, 1.17, 1.16], den, flat=(1.0, 0.80), side=wide, caps=(0.55, 0.1))
    T = Trunk([hip + up * 0.10, lerp(hip, chest, 0.5), chest, lerp(chest, neck, 0.62), neck], [1.02, 1.10, 1.06, 0.92, 0.44], sh, flat=(1.0, 0.80), side=wide, caps=(0.3, 1))
    T.patch(-180, 180, 0.02, 0.46, den, up=0.055, thick=0.09, nu=60); T.patch(-37, 37, 0.42, 0.80, den, up=0.085, thick=0.08, edge=lambda u, v, a, w: (a * lerp(1.15, 0.92, v), w)); T.patch(-20, 20, 0.50, 0.68, den2, up=0.16, thick=0.05)
    for s in (-1, 1): T.patch(s * 23, s * 37, 0.76, 0.99, den, up=0.09, thick=0.07, nu=5, edge=lambda u, v, a, w, s=s: (a * lerp(1.0, 1.55, v), w)); T.button(s * 29, 0.775, 0.13, brass, up=0.12)
    # a daisy, off duty
    with at(m=basis(T.pt(rad(6), 0.70, 0.17), T.out(rad(6), 0.7) + v3(0.05, 0, 0.3), up)):
        for i in range(8): a = i / 8 * TAU; ball((cos(a) * 0.17, sin(a) * 0.17, 0), (0.10, 0.10, 0.05), felt('#ffffff'), n=10, m=6)
        ball((0, 0, 0.04), (0.11, 0.11, 0.08), felt('#ffc83a'), n=12, m=8)
    collar(neck + up * -0.04, 0.42, sh, h=0.16)
    def hair(q): curls(q, RED, hl=(40, 62, 104, 136), n=190, r=0.215, puff=0.24, up=0.12, thick=0.40)
    def sprout(q):
        o = q.pt(v3(-0.08, -0.05, 1), 0.30)[0]; t = v3(0.10 + 0.25 * blow, 0, 0.62); tube([o, o + t * 0.6 + v3(-0.07, 0, 0), o + t], [0.055, 0.045, 0.04], clay('#7cc65a'), n=8, s=4)
        for s, l in ((-1, 0.62), (1, 0.70)): blade(o + t * 0.96, (s * 0.95, -0.20, 0.42 - 0.3 * blow * s), l, 0.20, ('#8fd85e', '#b0e46e')[s > 0], thick=0.07, face=(0, 1, 0.6))
    head(hd, 1.18, SKIN, rot=hr, sk=Skull(jaw=0.10, cheek=0.16), eyes=eyes, look=look, iris='#3f8a5a', brow=brow, browc='#b5522f', browr=0.06, mouth=mouth, gape=gape, mw=0.28, mz=-0.46, nose=(0.15, 0.19, 0.15), nosec='#f0a58a', blush=blush, lash=True, neck=0.12, hair=hair, extra=sprout)
    sL, sR = lerp(chest, neck, 0.64) - wide * 0.90, lerp(chest, neck, 0.64) + wide * 0.90
    w, hint, d, p, c = ra; arm(sL, w, hint, sh, SKIN, l=(1.72, 1.62), r=(0.46, 0.42, 0.34), d=d, palm=p, curl=c, side=1, s=0.54, cuff=sh, thumb=0.35)
    if la is None:
        b = v3(*bot); bottle(b, btilt, sq); g = b + v3(-0.50, 0.12, -0.12)
        arm(sR, g, (0.5, -0.2, -1), sh, SKIN, l=(1.72, 1.62), r=(0.46, 0.42, 0.34), d=(1, -0.18, 0.08), palm=(0.05, -1, 0), curl=(0.35 + 0.35 * sq, 0.9, 0.95, 0.95), side=-1, s=0.54, cuff=sh, thumb=0.7)
    else: w, hint, d, p, c = la; arm(sR, w, hint, sh, SKIN, l=(1.72, 1.62), r=(0.46, 0.42, 0.34), d=d, palm=p, curl=c, side=-1, s=0.54, cuff=sh, thumb=0.35)


def build():
    kit.FONTS.clear()       # the kit forgets to, when several rooms are drawn in one go
    shell('plants-wall', 'planks', '#a06a48', skirt='#5f9a68', ceil='#f2f2d4')
    pendant(80, 13, 38, '#ffd24a', r=1.05, power=210, warm='#fff0c8'); jungle(); RACK['at'] = rack(); low_shelf(RACK['at'][1], RACK['at'][3])
    c = W(43, 18.5, BACK); framed(c, 1.72, 2.15, 'plants-star', '#d9ae5a', fw=0.14, mat='metal', rot=0.04)
    # lunch, and something to wash it down
    p = on(139, 60); pap = cloth('#e8cfa0', wrinkle=2.4)
    with at(p, (0, 0, 0.10)):
        loft([[(cos(a) * w * (1 + 0.05 * sin(a * 5 + z * 3)), sin(a) * w * 0.72, z) for a in np.linspace(0, TAU, 40, endpoint=False)] for z, w in ((0, 0.95), (0.15, 1.12), (1.2, 1.18), (2.0, 1.06), (2.3, 0.98), (2.42, 1.02), (2.30, 0.92))], pap, closed=True)
        ball((0, 0, 2.18), (0.92, 0.66, 0.22), felt('#5a3626', fuzz=3), n=24, m=10); text('LUNCH', 0.80, paint('#2f7d46'), c=(0, -0.98, 1.50), depth=0.03)
    p = on(148, 17); en = paint('#e8503c', rough=0.22, coat=0.9)
    with at(p, (0, 0, -0.25)):
        lathe([(0, 0), (0.86, 0), (0.90, 0.06), (0.84, 1.20), (0.90, 1.26), (0.82, 1.28), (0.55, 1.32)], en, n=48); tube([(-0.78, 0, 0.35), (-1.35, 0, 0.75), (-1.75, 0, 1.55)], [0.17, 0.14, 0.11], en, n=16)
        with at(m=basis((-1.80, 0, 1.64), (-0.45, 0, 0.9))): lathe([(0.10, -0.12), (0.34, 0.10), (0.34, 0.16), (0, 0.20)], metal('#e8d8b0'), n=26)
        tube([(0.80, 0, 0.35), (1.35, 0, 0.75), (1.10, 0, 1.45), (0.20, 0, 1.95), (-0.45, 0, 1.30)], 0.085, en, n=12); hoop(0.875, 0.035, paint('#fff1da')).location = (0, 0, 0.62)
    key(1.22, side=-1, fill=1.25, top=1.3); spot((-6, -15, 10), (-2.4, 3.6, 6.2), '#fff0d8', 7000, 30, 1.0, 1.2)


def act(trap_={}, sway=0.0, hop=0.0, hang=0.0, dx=0.0, no_bottle=False, **k):
    mx, y, z, lo = RACK['at']; top_shelf(y, z, sway, hop); pearls(hang)
    with at(on(BX + dx, BD)): miss(**k)
    trap(**trap_)


HIP = ((-1.62, -0.55, 4.25), (-1, 0.2, 0.0), (0.8, -0.35, -0.3), (0.3, 0.9, 0.2), 0.45)
UPHAND = ((-2.05, -1.15, 6.15), (-1, -0.4, -0.6), (-0.35, -0.25, 1), (0.35, -1, 0.2), 0.12)
HEART = ((-0.42, -1.45, 5.35), (-1, -0.4, -0.5), (1, -0.1, 0.35), (0, 1, 0), 0.15)
BELLY = ((-0.35, -1.42, 4.55), (-1, -0.3, -0.2), (1, 0.05, 0.05), (0, 1, 0), 0.25)

AIM = dict(chest=(0.18, -0.08, 5.10), neck=(0.52, -0.16, 6.30), hd=(0.84, -0.32, 7.44), hr=(0.10, 0.10, 0.62), feet=((-0.95, 0.1, 0.42), (0.85, -0.25, 0.42)), bot=(2.95, -0.95, 6.30), btilt=0.02)

LAYERS = {
    'her': [
        dict(AIM, eyes=('closed', 'open'), look=(0.55, -0.1), mouth='o', gape=0.25, brow=(0.15, 0.0), ra=HIP),                                      # takes aim
        dict(AIM, neck=(0.30, -0.05, 6.40), hd=(0.36, -0.12, 7.62), hr=(-0.10, -0.06, 0.55), bot=(2.72, -0.95, 6.45), btilt=-0.16, sq=1.0, eyes='happy', mouth='grin', brow=(-0.3, 0.14), ra=((-2.0, 0.1, 5.4), (-1, 0, -0.2), (-0.7, -0.2, 0.6), (0.3, -1, 0.3), 0.1)),
        dict(chest=(0.10, 0, 5.15), neck=(0.30, -0.05, 6.40), hd=(0.55, -0.20, 7.58), hr=(0.02, 0.16, 0.66), bot=(2.0, -0.95, 4.75), btilt=0.16, eyes='open', look=(0.45, -0.1), mouth='laugh', gape=0.75, brow=(-0.35, 0.18), ra=UPHAND),      # has an opinion
        dict(chest=(0.0, 0, 5.12), neck=(-0.05, 0, 6.38), hd=(-0.02, -0.15, 7.58), hr=(0.0, -0.14, 0.50), bot=(1.95, -0.95, 4.95), btilt=-0.05, eyes='open', look=(0.5, -0.1), mouth='o', gape=0.60, brow=(-0.5, 0.22), ra=HEART),              # no! really?
        dict(chest=(0.12, -0.05, 5.10), neck=(0.42, -0.12, 6.28), hd=(0.80, -0.28, 7.40), hr=(0.12, 0.34, 0.50), bot=(1.9, -0.95, 4.60), btilt=0.10, eyes='closed', mouth='smile', brow=(-0.3, 0.10), ra=HIP),                                 # listens
        dict(chest=(-0.10, 0, 5.12), neck=(-0.28, 0.05, 6.36), hd=(-0.42, 0.0, 7.60), hr=(-0.26, -0.18, 0.42), bot=(1.9, -0.95, 4.72), btilt=0.22, eyes='happy', mouth='laugh', gape=1.0, brow=(-0.4, 0.20), ra=BELLY),                          # it is a very funny plant
        # -- and then
        dict(AIM, neck=(0.40, -0.10, 6.36), hd=(0.52, -0.20, 7.56), hr=(0.0, 0.0, 0.60), bot=(2.55, -0.95, 6.25), eyes='wide', look=(0.5, -0.1), mouth='o', gape=0.85, brow=(-0.4, 0.34), ra=UPHAND, trap_=dict(gape=0.42, turn=-1.10, to=(93, 54), eyes='shut', wave=(0.9, 0.7), k=1.06)),
        dict(chest=(0.05, 0, 5.12), neck=(0.15, -0.05, 6.38), hd=(0.32, -0.25, 7.52), hr=(0.10, 0.10, 0.62), la=((2.35, -1.05, 5.95), (0.4, -0.2, -1), (0.25, -0.2, 1), (-0.45, -1, 0), 0.10), eyes='open', look=(0.45, -0.25), mouth='flat', brow=(-0.1, 0.24), ra=HIP, trap_=dict(gape=0.10, eyes='cross', cheeks=1.0, nozzle=True, wave=(-0.4, -0.4), lids=0.1)),
        dict(chest=(0.18, -0.08, 5.08), neck=(0.50, -0.18, 6.24), hd=(0.86, -0.40, 7.36), hr=(0.16, 0.18, 0.66), la=((1.55, -1.20, 5.65), (0.9, -0.3, -0.6), (-0.35, -0.2, 1), (0.2, 1, 0), 0.25), eyes='wide', look=(0.45, -0.3), mouth='o', gape=0.35, brow=(-0.3, 0.26), ra=HEART, trap_=dict(gape=0.0, nod=-0.35, eyes='shut', lump=0.46, wave=(0.5, 0.5), to=(108.5, 59))),
        dict(chest=(-0.18, 0, 5.12), neck=(-0.42, 0.05, 6.34), hd=(-0.62, 0.05, 7.52), hr=(-0.12, -0.24, 0.40), la=((2.10, -1.0, 6.35), (0.4, -0.2, -1), (0.35, -0.1, 1), (0.6, -0.8, 0.1), 0.0), eyes='closed', mouth='o', gape=0.5, brow=(0.2, 0.05), blow=-1.0, ra=((-2.35, -0.6, 5.9), (-0.5, 0, -1), (-0.6, -0.1, 0.8), (0.3, -1, 0.2), 0.0), trap_=dict(gape=1.45, turn=-0.75, nod=-0.30, eyes='squeeze', to=(109, 60), wave=(-0.35, 0.9))),
        dict(chest=(0.05, 0, 5.15), neck=(0.12, -0.05, 6.42), hd=(0.42, -0.25, 7.58), hr=(-0.02, 0.36, 0.40), la=((0.42, -1.42, 6.05), (1, -0.3, -0.9), (-0.25, -0.1, 1), (-0.2, 1, 0), 0.35), eyes='happy', mouth='grin', brow=(-0.5, 0.18), blush=1.0, ra=((-0.02, -1.55, 5.95), (-1, -0.3, -0.9), (0.30, -0.1, 1), (0.2, 1, 0), 0.35), trap_=dict(gape=0.10, tilt=-0.16, eyes='shut', wave=(0.85, 0.85), to=(107, 61))),
    ],
    'trap': [
        dict(trap_=dict(gape=1.30, nod=-0.18, eyes='wide', look=(-0.3, 0.1), wave=(-0.35, 0.8), to=(107, 58))),          # aaaah
        dict(trap_=dict(gape=0.02, nod=0.12, tilt=0.14, eyes='shut', wave=(0.1, 0.1), to=(107.5, 65))),                 # mm
        dict(trap_=dict(gape=0.85, nod=-0.05, tilt=-0.20, eyes='look', wave=(1.05, 0.0), to=(105.5, 61), lids=0.2)),   # and another thing
        dict(trap_=dict(gape=0.48, nod=0.05, tilt=0.18, turn=-0.45, eyes='look', wave=(0.0, 1.0), to=(109.5, 63), lids=0.5)),
    ],
    'shelf': [dict(sway=1.0, hop=1.0, hang=0.5), dict(sway=-1.0, hop=1.0, hang=-0.5)],
}
