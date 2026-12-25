"""The baker, a gingerbread man who got away, and Mr. Osgood, who has come all the way down.

baker-0..1                she waves. Cut off flat at y = 0, the edge of the counter; all her poses share the box, only arms and face change.
baker-bun                 "Here, still warm." `bun`: the middle of the bun, so that it can leave her hand.
baker-yawn                up since three.
ginger-run-0..3           off, down, off, down (his feet are in the air in 0 and 2). ginger-bow. ginger-dance-0..1: swap in time with the music.
osgood-0..1               0 what time is it, 1 cannot help it. `hand`: the palm that holds the door."""
from _g_bits import *

FACE, ROSY, CURL = '#fbc4a4', '#ffab95', '#d0672f'


def pretzel(r, mat, t=0.17):
    P = [(-0.42, -0.10, -0.46), (-0.20, -0.12, -0.16), (0, 0, 0.10), (0.18, 0.06, 0.42), (0.62, 0, 0.62), (0.92, 0, 0.12), (0.62, 0, -0.45), (0, 0, -0.64), (-0.62, 0, -0.45), (-0.92, 0, 0.12), (-0.62, 0, 0.62), (-0.18, -0.06, 0.42), (0, -0.12, 0.10), (0.20, -0.12, -0.16), (0.42, -0.10, -0.46)]
    with at(k=r): tube(P, [t * 0.7, t * 0.8, t * 0.9, t, t, t, t * 1.15, t * 1.35, t * 1.15, t, t, t, t * 0.9, t * 0.8, t * 0.7], mat, n=10, s=5)


# ---------- the baker ----------

def toque(slip=0.0):
    """A hat like a loaf that has risen well."""
    w = cloth('#fffdf8', wrinkle=0.8, weave=70)
    with at((0.02 + 0.10 * slip, 0.07, 0.50), (-0.18 + 0.16 * slip, 0.05 + 0.16 * slip, 0)):
        lathe([(0.98, 0.36), (1.26, 0.48), (1.44, 0.78), (1.36, 1.12), (1.02, 1.34), (0.50, 1.40), (0, 1.38)], w, n=96, s=5, wave=lambda a, z: (0.045 * np.cos(a * 15) + 0.025 * np.cos(a * 3 + 1)) * clamp((1.40 - z) / 0.5) * clamp((z - 0.30) / 0.25))
        lathe([(0.98, 0.0), (1.06, 0.01), (1.08, 0.22), (1.07, 0.44), (1.00, 0.47)], w, n=60, s=3)
        heart((0, -1.09, 0.22), (0, -1, 0.05), 0.15, felt('#ff5a5a'))


def rolled(a, b, hint, mat, cuffm, d, palm, side=1, curl=0.10, thumb=0.2, l=(0.86, 0.84), r=(0.48, 0.41, 0.29), s=0.62, spread=1.2):
    """Sleeves rolled up, and arms that have kneaded since three in the morning."""
    e, b = bend(a, b, l[0], l[1], hint); a = np.asarray(a, float); fl = clay(ROSY, scale=0.9); m = lerp(a, e, 0.86)
    tube([a, lerp(a, e, 0.5), m], [r[0], r[0] * 1.02, r[1] * 1.05], mat, n=24, s=4)
    with at(m=basis(m, unit(e - a))): lathe([(r[1] * 0.8, -0.13), (r[1] * 1.20, -0.12), (r[1] * 1.30, 0.0), (r[1] * 1.20, 0.13), (r[1] * 0.8, 0.14)], cuffm, n=32, s=3)
    tube([lerp(a, e, 0.8), e, lerp(e, b, 0.40), b], [r[1] * 0.90, r[1] * 0.96, r[1] * 0.90, r[2]], fl, n=22, s=6)
    hand(b + unit(b - e) * 0.02, unit(d), palm, s, fl, curl=curl, side=side, thumb=thumb, spread=spread); return e, b


def roll(c, r, rot=(0, 0, 0)):
    """A bun: pale below, brown above, sugar on top."""
    lo, hi, top = (np.array(lin(h)) for h in ('#ffdf9e', '#eda24c', '#cf7a34')); rnd = random.Random(5)
    def f(V): z = V[:, 2:3]; k = np.clip((z + 0.55) / 0.6, 0, 1); q = np.clip((z - 0.35) / 0.6, 0, 1) * 0.75; c_ = lo * (1 - k) + hi * k; return c_ * (1 - q) + top * q
    with at(c, rot, r):
        ball((0, 0, 0), (1, 1, 0.80), clay('#eda24c', painted=True, rough=0.32, coat=0.35, sss=0.1), n=40, m=26, paint=f, warp=lambda V: np.c_[V[:, :2], np.maximum(V[:, 2], -0.62)])
        for t in (0.3, 0.3 + PI / 2): tube([v3(cos(t) * sin(q) * 1.0, sin(t) * sin(q) * 1.0, cos(q) * 0.81) for q in np.linspace(-0.85, 0.85, 9)], [0.02, 0.085, 0.10, 0.085, 0.02], clay('#ffe9bd', rough=0.6), n=8, s=2, flat=(1, 0.5), side=(-sin(t), cos(t), 0))
        for i in range(16): a, q = i * 2.4, 0.30 + 0.75 * sqrt((i + 0.5) / 16); ball((cos(a) * sin(q), sin(a) * sin(q), cos(q) * 0.81), rnd.uniform(0.045, 0.075), gloss('#ffffff', rough=0.3), n=8, m=6)


def baker(pose):
    """Round, rosy and up since three."""
    dress, white, red = cloth('#4c9fee', '#ffffff', 'dots', (22, 2.4), duty=0.44, wrinkle=1.2), cloth('#fffdf8', wrinkle=1.4), cloth('#ff5650', '#ffffff', 'dots', (5, 5), duty=0.40); arms_ = cloth('#4c9fee', '#ffffff', 'dots', (8, 2.4), duty=0.44, wrinkle=1.2); out = {}
    tilt = {'wave0': -0.04, 'wave1': 0.05, 'bun': 0.04, 'yawn': -0.05}[pose]
    with at((0, 0, 0), (0, tilt * 0.6, 0)):
        T = Trunk([(0, 0, -1.0), (0, -0.04, -0.1), (0, -0.10, 0.62), (0, -0.04, 1.22), (0, 0.04, 1.62)], [1.32, 1.48, 1.44, 1.10, 0.52], dress, flat=(1, 0.90), n=52)
        # the apron, with her own pretzel on it
        T.patch(-76, 76, 0.02, 0.545, white, up=0.045, thick=0.05, nu=40); T.patch(-37, 37, 0.53, 0.80, white, up=0.045, thick=0.05, nu=24, edge=lambda u, v, a, w: (a * (1 + 0.14 * v), w))
        T.patch(-84, 84, 0.515, 0.565, felt('#ff6a62'), up=0.085, thick=0.06, nu=40, nv=5); trim = yarn('#ff6a62')
        T.line([(lerp(-41, 41, j / 16), 0.782 + (0.014 if j % 2 else -0.008)) for j in range(17)], 0.034, trim, up=0.085, s=3)
        for s in (-1, 1): T.patch(26 * s, 42 * s, 0.79, 0.965, white, up=0.05, thick=0.05, nu=6, nv=8)
        with at(m=basis(T.pt(0, 0.665, 0.11), T.out(0, 0.665), (0, 0, 1))), at((0, 0, 0), (rad(90), 0, 0)): pretzel(0.27, yarn('#d98a3c'), t=0.16)
        # a kerchief
        tube([v3(sin(a) * 0.58, -0.05 - cos(a) * 0.56, 1.64 - 0.10 * cos(a)) for a in np.linspace(-PI + 0.02, PI - 0.02, 15)], [0.13, 0.15, 0.16, 0.17, 0.16, 0.15, 0.13], red, n=14, s=3); kn = v3(0.05, -0.76, 1.50)
        ball(kn, (0.13, 0.11, 0.12), red, n=14, m=10)
        for s, L in ((-1, 0.42), (1, 0.36)): tube([kn, kn + v3(0.16 * s, -0.10, -0.16), kn + v3(0.27 * s, -0.10, -L)], [0.07, 0.14, 0.17], red, n=12, s=4, flat=(1, 0.35), side=(1, 0, 0.3 * s))
        sh = [v3(1.02 * s, 0.0, 1.22) for s in (-1, 1)]; hip = lambda: rolled(sh[0], (-1.46, -0.78, 0.46), (-1, 0.25, 0.25), arms_, white, (0.75, -0.25, -0.65), (0.5, 0.8, 0.1), side=1, curl=0.55, thumb=0.3)
        fc = dict(eyes='open', mouth='laugh', gape=0.75, mz=-0.50, mw=0.30, brow=(-0.42, 0.005), look=(0.05, 0), nz=-0.13); rot, slip = (-0.03, 0, 0.05), 0.0
        if pose[:4] == 'wave':
            k = int(pose[4]); hip(); w = (v3(2.12, -0.46, 2.26), v3(1.90, -0.50, 2.56))[k]; d = (v3(0.50, -0.05, 1), v3(-0.20, -0.05, 1))[k]
            e, b = rolled(sh[1], w, (1, 0.1, -0.7), arms_, white, d, (0.05, -1, 0.05), side=-1, curl=0.06, thumb=0.0); out['hand'] = pic(b + unit(d) * 0.35)
            fc.update(eyes=('open', 'happy')[k], gape=(0.6, 0.95)[k]); rot = (-0.04, (0.03, -0.13)[k], (0.10, 0.05)[k])
        elif pose == 'bun':
            hip(); e, b = rolled(sh[1], (1.74, -1.04, 1.36), (0.6, 0.35, -1), arms_, white, (0.80, -0.60, 0.05), (0, 0.1, 1), side=1, curl=0.16, thumb=0.1); c = b + v3(0.30, -0.24, 0.52); roll(c, 0.62, (0.18, 0.10, 0)); out['bun'] = pic(c)
            fc.update(eyes='open', mouth='laugh', gape=0.55, look=(0.0, 0), brow=(-0.45, 0.04)); rot = (0.0, 0.13, 0.12)
        else:
            rolled(sh[0], (-1.86, -0.10, 2.52), (-1, 0.3, -0.5), arms_, white, (0.10, 0.05, 1), (0.6, -1, 0), side=1, curl=0.95, thumb=0.9)
            rolled(sh[1], (0.98, -1.42, 1.62), (1, -0.1, -0.7), arms_, white, (-0.62, -0.05, 0.70), (0.10, 1, 0.1), side=1, curl=0.12, thumb=0.1, l=(0.86, 0.90)); fc.update(eyes='closed', mouth='sing', gape=1.35, mz=-0.45, brow=(-0.9, 0.05), nz=-0.02); rot, slip = (-0.16, -0.12, 0.10), 1.0

        def hair_(q):
            P, rnd = [], random.Random(8)
            for p0 in np.arange(52, 124, 9.5):
                for a in np.arange(-180, 180, 13):
                    if p0 < hairline(rad(a), (47, 66, 100, 124)): P.append(q.pt(polar(p0 + rnd.uniform(-3, 3), rad(a + (p0 % 2) * 6)), 0.10 + rnd.uniform(-0.03, 0.03))[0])
            scalp(q, felt(CURL), (47, 66, 100, 124), v3(0, 0.1, 1), up=0.05); loops(P, 0.145, 0.066, wool(CURL, twist=4), 4, turns=1.3, n=6)

        def more(q):
            toque(slip=slip); fl = clay('#ffffff', rough=0.9, sss=0.1); n = fc['nz']; ball((-0.02, float(q.y(0, n)) - 0.18 * 0.45 - 0.165, n + 0.045), (0.085, 0.030, 0.062), fl, rot=(-0.35, 0, 0), n=16, m=10)      # and on her nose
            for x, z, r in ((0.36, -0.40, 0.020), (0.72, -0.10, 0.022), (0.46, -0.06, 0.016), (0.77, -0.24, 0.017), (0.62, -0.46, 0.016)): ball(q.on(x, z, 0.0), (r, r * 0.5, r), fl, n=8, m=6)
            for s in (-1, 1):
                with at((1.08 * s, -0.10, -0.52), (0, 0, 0.35 * s)): pretzel(0.17, gilt(), t=0.20)
        with marks((0.57, -0.27, 0.20, 0.13, 0.5, '#ffffff', 0.95)): head((0, -0.14, 2.50), 0.98, FACE,      # flour, where she wiped her cheek
             rot=rot, sk=Skull(jaw=0.0, cheek=0.17, long=0.93), size=0.215, gap=0.33, ez=0.06, lid=42, lash=True, nose=(0.16, 0.18, 0.145), browc='#e08048', browr=0.050, blush=1.15, ears=True, neck=0.1, hair=hair_, extra=more, **fc)
    return out


# ---------- the gingerbread man ----------

@cached
def dough(hexs='#dc9850'):
    n = Nodes('dough'); L = n.loc(); a = n.noise(L, 7, 4, 0.65); b = n.noise(L, 44, 3, 0.65)
    c = n.blend(0.55, lin(hexs), n.ramp(a, [(0.30, '#b98050'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.35, c, n.ramp(b, [(0.32, '#a86a3a'), (0.46, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.78, spec=0.22, sss=0.08, sssr=(1.0, 0.5, 0.25), ssss=0.1, normal=n.bump(b, 0.012, 0.7, n.bump(a, 0.03, 0.5))); return n.m


SQ = 3.4                                                                 # how square the edge of a biscuit is
def sq_(a): c, q = np.cos(a), np.sin(a); return np.sign(c) * np.abs(c) ** (2 / SQ), np.sign(q) * np.abs(q) ** (2 / SQ)
def level(q): return (1 - min(1.0, abs(q)) ** SQ) ** (1 / SQ)             # how much of the thickness is left, q of the way out


def disc(c, rx, rz, t, mat, tilt=0.0):
    """A flat round piece of dough, standing up."""
    a = np.arange(44) / 44 * TAU; e, y = sq_(np.linspace(PI / 2 - 0.02, -PI / 2 + 0.02, 21))
    with at(c, (0, tilt, 0)): return loft([np.stack([np.cos(a) * rx * max(k, 0.01), np.full(44, h * t), np.sin(a) * rz * max(k, 0.01)], 1) for k, h in zip(e, y)], mat)


def strip(P, r, t, mat):
    """A flat sausage of dough in the picture plane."""
    Q = spline(np.c_[np.asarray(P, float), np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)], 6); C, R = Q[:, :3], Q[:, 3]; T = np.gradient(C, axis=0); T[:, 1] = 0; T /= np.linalg.norm(T, axis=1)[:, None]
    e, h = sq_(np.arange(28) / 28 * TAU); S = np.stack([T[:, 2], 0 * T[:, 0], -T[:, 0]], 1); f = lambda c, i, k, y: c + S[i] * (e * R[i] * k)[:, None] + v3(0, 1, 0) * (h * t * y)[:, None]; qs = [rad(q) for q in (86, 76, 62, 44, 22)]
    return loft([f(C[0] - T[0] * R[0] * sin(q), 0, cos(q), level(sin(q))) for q in qs] + [f(C[i], i, 1, 1) for i in range(len(C))] + [f(C[-1] + T[-1] * R[-1] * sin(q), -1, cos(q), level(sin(q))) for q in qs[::-1]], mat)


def ginger(hop, lean, legs, arms, tip=0.0, eyes='open', mouth='smile', turn=0.34, tail=((-0.42, 0.02), (-0.78, 0.10), (-1.10, 0.0)), x=0.0, look=0.35, over=False):
    """Angles in degrees, from hanging straight down, forward (to the right) is plus: ((thigh, shin) of the near leg, of the far one), ((upper arm, forearm) in front, behind). `over`: the front arm lies across his tummy."""
    d = lambda a: v3(sin(rad(a)), 0, -cos(rad(a))); u, w = -d(-lean), v3(cos(rad(lean)), 0, -sin(rad(lean))); ice = gloss('#ffffff', rough=0.30, coat=0.3); dm = dough('#e6a75f'); t = 0.155
    A, R = 0.255, 0.185; L = []
    for h, (g, q) in zip((w * -0.12, w * 0.12 + v3(0, 0.17, 0)), legs): k = h + d(g) * A; L.append((h, k, k + d(q) * A))
    with at((x, 0, hop + R - min(p[2][2] for p in L)), (0, 0, turn)):
        M = []
        for s, y, (g, q) in ((1, -0.20 if over else 0, arms[0]), (-1, 0, arms[1])): h = u * 0.43 + w * 0.19 * s + v3(0, y, 0); k = h + d(g) * 0.27; M.append((h, k, k + d(q) * 0.25))
        hc = u * 0.87; tilt = rad(lean + tip); limb = lambda q, r, y=t: strip(q, r, y, dm)
        body = [disc(hc, 0.50, 0.475, t * 1.08, dm, tilt), strip([u * -0.04, u * 0.22, u * 0.46], [0.29, 0.345, 0.25], t, dm), limb(L[0], [0.175, 0.17, R]), limb(M[1], [0.135, 0.14, 0.165])]
        fuse([limb(L[1], [0.175, 0.17, R], 0.115)], dm, voxel=0.032, smooth=4); front = limb(M[0], [0.135, 0.14, 0.165], 0.10 if over else t)
        if over: fuse([front], dm, voxel=0.032, smooth=4); fuse(body, dm, voxel=0.032, smooth=4)
        else: fuse(body + [front], dm, voxel=0.032, smooth=4)
        # icing at the wrists and ankles
        for (h, k, a), r, y in ((L[1], R, 0.115), (L[0], R, t), (M[1], 0.165, t), (M[0], 0.165, 0.10 if over else t)):
            g = unit(a - k); s = v3(g[2], 0, -g[0]); c = lerp(k, a, 0.62); tube([c + s * r * 0.80 * q + g * (0.045 if j % 2 else -0.045) + v3(0, -y * level(0.82 * q) - 0.004, 0) for j, q in enumerate(np.linspace(-1, 1, 7))], 0.031, ice, n=8, s=4)
        # sweets for buttons
        for j, c in enumerate(('#ff4f55', '#4cc85a', '#ffd23f')): ball(u * (0.31 - 0.165 * j) + v3(0, -t - 0.012, 0), (0.068, 0.055, 0.068), gloss(c, rough=0.12, coat=0.8), n=16, m=10)
        # a scarf
        sm = jersey('#ff4f4a', '#ffffff', n1=10, n2=22, stripe=0.18); nk = u * 0.475; ring([nk + w * cos(a) * 0.285 + v3(0, sin(a) * 0.21, 0) for a in np.linspace(0, TAU, 16, endpoint=False)], 0.080, sm, n=12, s=3, side=u)
        T0 = nk + w * -0.19 + v3(0, -0.19, 0); T_ = [T0, T0 + v3(-0.05, -0.05, -0.03)] + [nk + v3(p[0], -0.20, p[1]) for p in tail]; tube(T_, [0.07, 0.09, 0.11, 0.115, 0.12], sm, n=12, s=5, flat=(0.45, 1.0), side=(0, 1, 0)); e = v3(*T_[-1]); g = unit(e - T_[-2]); s = v3(g[2], 0, -g[0])
        strands([[e + s * q * 0.10, e + s * q * 0.11 + g * 0.06, e + s * q * 0.13 + g * 0.13] for q in np.linspace(-1, 1, 5)], [[0.028, 0.030, 0.018]] * 5, wool('#ff6a62'), n=6, s=2)
        # the face
        with at(hc, (0, tilt, 0)):
            f = lambda x_, z_, up=0.0: v3(x_, -t * 1.08 * level(math.hypot(x_ / 0.50, z_ / 0.475)) - up, z_); ink = gloss('#2a1512', rough=0.08, coat=1.0); o_ = 0.045
            for s in (-1, 1):
                ex = 0.165 * s + o_
                if eyes == 'open' or (eyes == 'wink' and s < 0): ball(f(ex, 0.055), (0.105, 0.052, 0.128), ice, n=20, m=12); ball(f(ex + 0.055 * look, 0.050, 0.030), (0.064, 0.036, 0.084), ink, n=16, m=10); ball(f(ex + 0.055 * look - 0.022, 0.085, 0.062), 0.019, lampglow('#ffffff', 2.0), n=8, m=6)
                else: tube([f(ex + 0.095 * q, 0.10 - 0.085 * q * q, 0.010) for q in np.linspace(-1, 1, 9)], [0.018, 0.030, 0.034, 0.030, 0.018], ice, n=8, s=1)
                ball(f(0.285 * s + o_, -0.095), (0.062, 0.024, 0.050), clay('#ff8f8a', rough=0.6), n=14, m=8)
            if mouth == 'smile': tube([f(0.17 * q + o_, -0.205 + 0.095 * q * q, 0.008) for q in np.linspace(-1, 1, 11)], [0.022, 0.030, 0.034, 0.030, 0.022], ice, n=8, s=1)
            else:
                P = [f(0.15 * cos(a) + o_, -0.135 + (0.135 if sin(a) < 0 else 0.012) * sin(a), 0.008) for a in np.linspace(0, TAU, 24, endpoint=False)]; c = f(o_, -0.18, 0.010); sheet(lambda a, r: lerp(c, P[int(round(a * 24)) % 24], r), 24, 4, clay('#8a2a26', rough=0.4, sss=0), closed=True); ring(P, 0.026, ice, n=8, s=2)
            tube([f(0.02 + (0.03 + 0.10 * q) * cos(q * 9.5 + 1.2), 0.325 + (0.03 + 0.055 * q) * sin(q * 9.5 + 1.2), 0.010) for q in np.linspace(0, 1, 26)], 0.026, ice, n=7, s=1)


RUN = [dict(hop=0.13, lean=13, tip=-6, legs=((64, 30), (-44, -96)), arms=((66, 132), (-84, -44)), mouth='laugh', tail=((-0.44, 0.03), (-0.78, 0.13), (-1.10, 0.05))),
       dict(hop=0.0, lean=9, tip=-4, legs=((14, -10), (30, -92)), arms=((40, 108), (-88, -56)), tail=((-0.44, 0.08), (-0.76, 0.04), (-1.06, 0.16))),
       dict(hop=0.13, lean=13, tip=-6, legs=((-44, -96), (64, 30)), arms=((98, 146), (-100, -66)), mouth='laugh', tail=((-0.44, 0.03), (-0.78, 0.13), (-1.10, 0.05))),
       dict(hop=0.0, lean=9, tip=-4, legs=((30, -92), (14, -10)), arms=((68, 128), (-90, -52)), tail=((-0.44, 0.08), (-0.76, 0.04), (-1.06, 0.16)))]
HANG = ((-0.26, -0.16), (-0.29, -0.34), (-0.32, -0.50))
BOW = dict(hop=0.0, lean=46, legs=((-4, 6), (-40, -52)), arms=((-52, -112), (-122, -138)), eyes='happy', turn=0.30, tip=-20, x=-0.30, over=True, look=0.0, tail=((-0.17, -0.20), (-0.15, -0.38), (-0.17, -0.55)))
DANCE = [dict(hop=0.0, lean=-9, legs=((-8, 2), (56, 24)), arms=((112, 158), (-70, -128)), mouth='laugh', eyes='happy', turn=0.16, tip=-4, look=0.0, tail=HANG),
         dict(hop=0.0, lean=9, legs=((-56, -24), (8, -2)), arms=((70, 128), (-112, -158)), mouth='laugh', eyes='wink', turn=0.16, tip=4, look=0.0, tail=HANG)]


# ---------- Mr. Osgood ----------

def osgood(nice):
    """He was asleep. He has brought somebody who still is."""
    SK, GR = '#f7b697', '#a9a499'; shirt = cloth('#f8fafa', '#7aa6da', 'hoops', (2.3, 1), duty=0.34, wrinkle=1.1); blue, red = felt('#7fabe0'), felt('#ea5a44', sheen=0.7); fl = clay(SK, scale=0.9)
    with at((0, 0, 0), (0, 0, 0.12)):
        for s in (-1, 1):
            an = v3(0.65 * s, -0.06, 0.24); toe = unit((0.42 * s + 0.10, -1, 0)); tube([(0.56 * s, 0.04, 1.75), (0.60 * s, -0.02, 1.0), an + v3(0, 0, 0.10)], [0.30, 0.285, 0.22], fl, n=18, s=5); boot(an, toe, red, 1.02, h=0.33, r=0.26, sole=paint('#ffe6bf', rough=0.7), top='#fff3df'); tuft(an + toe * 0.80 + v3(0, 0, 0.36), 0.19, plush('#fff3df'), n=190)
        T = Trunk([(0, 0.02, 1.32), (0, -0.02, 2.10), (0, -0.10, 3.20), (0, -0.05, 4.15), (0, 0.03, 4.92), (0, 0.0, 5.26)], [1.40, 1.34, 1.47, 1.32, 1.05, 0.52], shirt, flat=(1, 0.90), caps=(0.04, 1), n=52); ring([T.pt(a, 0.0, 0.0) for a in np.linspace(0, TAU, 28, endpoint=False)], 0.075, blue, n=10, s=3, side=(0, 0, 1))
        for i in range(3): T.button(2, 0.80 - 0.155 * i, 0.10, gloss('#f0604e'), up=0.03)
        n = v3(0, 0, 5.26); tube([(0, 0.02, 5.0), (0, -0.05, 5.62)], 0.46, fl, n=22, s=3); collar(n + v3(0, -0.02, 0.03), 0.58, blue, h=0.15, rot=(0.10, 0, 0)); sh = [v3(1.05 * s, 0.02, 4.82) for s in (-1, 1)]; kw = dict(r=(0.52, 0.46, 0.38), s=0.60, cuff=blue)
        # one hand on the door
        e, b = arm(sh[1], (2.98, -0.40, 4.42), (0.1, 0.1, -1), shirt, SK, d=(0.16, -0.10, 1), palm=(1, -0.12, 0), curl=0.10, side=-1, thumb=0.1, l=(1.40, 1.34), **kw); door = here(b + v3(0.20, -0.05, 0.32))
        # and somebody on his arm
        teddy((-1.34, -1.02, 3.50), 0.80, (0.05, -0.14, 0.12), wave=nice); arm(sh[0], (-0.72, -1.72, 3.30), (-1, -0.35, -0.15), shirt, SK, d=(1, 0.05, 0.10), palm=(0, 1, 0.2), curl=0.35, side=1, thumb=0.3, l=(1.40, 1.46), **kw)

        def more(q):
            if nice:
                moustache(q, GR, w=0.56, drop=-0.04, z=-0.26, r=0.118, n=5, curl=0.13)
                for s in (-1, 1): ball(q.on(0.56 * s, -0.27, -0.13), (0.25, 0.21, 0.20), clay(mix(SK, '#f0584a', 0.42), scale=0.9), n=24, m=16)
            else: moustache(q, GR, w=0.54, drop=0.20, z=-0.25, r=0.120, n=5)
            for s in (-1, 1): ball((0.99 * s, -0.02, -0.02), (0.15, 0.17, 0.19), felt('#fffdf6'), n=14, m=10); ball((1.08 * s, -0.08, 0.07), 0.11, felt('#fffdf6'), n=10, m=8)
            to = (-1.42, 0.05, 1.10) if nice else (-1.36, -0.26, 0.16)      # in front of his hair, not in it
            with at((0, 0.10, 0.04), (-0.16, 0, 0)): floppy([(0, 0, 0.52, 0.99, 0), (0, 0.01, 0.76, 0.955, 2), (-0.03, 0.03, 1.06, 0.80, 14), (-0.34, 0.05, 1.33, 0.53, 46)] + ([(-0.82, 0.07, 1.40, 0.34, 80), (-1.18, 0.05, 1.30, 0.23, 112), (*to, 0.14, 130)] if nice else [(-0.80, 0.06, 1.26, 0.36, 98), (-1.14, 0.03, 0.88, 0.26, 146), (-1.29, -0.10, 0.48, 0.20, 168), (*to, 0.14, 178)]), shirt)
            with at((0, 0.10, 0.04), (-0.16, 0, 0)):
                lathe([(0.92, 0.43), (1.05, 0.42), (1.11, 0.55), (1.05, 0.68), (0.92, 0.69)], blue, n=48, s=3); tuft(v3(*to) + (v3(-0.10, 0, -0.12) if nice else v3(-0.02, -0.10, -0.17)), 0.24, felt('#f0604e'), n=230)
        head(n + v3(0.02, -0.18, 1.14), 1.24, SK, rot=(-0.03, 0.10, 0.14) if nice else (0.05, -0.04, 0.12), sk=Skull(jaw=0.06, cheek=0.13, long=0.97), eyes='happy' if nice else 'half', look=(0.1, 0.1), size=0.235, gap=0.33, ez=0.06, brow=(-0.60, 0.02) if nice else (0.95, -0.03), browc='#8f897c', browr=0.10,
             mouth='smile' if nice else 'frown', mw=0.30 if nice else 0.22, mz=-0.54 if nice else -0.62, nose=(0.25, 0.28, 0.23), nz=-0.09, blush=0.9, hair=lambda q: tufts(q, GR, r=0.34, n=10), extra=more)
    return {'hand': pic(door)}


counter, small, hall = (-25, -46, 30, 0), (-13, -23, 12, 3), (-26, -87, 37, 5)
SPRITES = {
    'baker-0': dict(box=counter, make=lambda: baker('wave0')), 'baker-1': dict(box=counter, make=lambda: baker('wave1')), 'baker-bun': dict(box=counter, make=lambda: baker('bun')), 'baker-yawn': dict(box=counter, make=lambda: baker('yawn')),
    **{f'ginger-run-{i}': dict(box=small, stride=38, make=(lambda i=i: ginger(**RUN[i]))) for i in range(4)},
    'ginger-bow': dict(box=small, make=lambda: ginger(**BOW)), **{f'ginger-dance-{i}': dict(box=small, make=(lambda i=i: ginger(**DANCE[i]))) for i in range(2)},
    'osgood-0': dict(box=hall, make=lambda: osgood(False)), 'osgood-1': dict(box=hall, make=lambda: osgood(True)),
}
