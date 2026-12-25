"""Father Christmas, on a night when not everything goes to plan.

santa-legs-0..2           stuck head first in a chimney, his back to us. 0 is both legs up, 1 and 2 kick; play 0 1 0 2. Cut off flat at y = 0, the edge of the pot.
santa-pop-0..1            the right way up to the waist, sooty, waving. Cut off flat at y = 0 as well.
sleigh-0..1               going right, the runners on y = 0; in 1 he waves. `rein`: the hand the reins come from.
reindeer[-red]-0..3       one gallop through the air: off, stretched, down, gathered. The origin is under the belly; `rein`: the ring on the collar, `nose`."""
from _g_bits import *

RED, FUR, SKIN, GREEN = '#ea3f35', '#fffbf2', '#f8c0a2', '#3fb870'


# ---------- his face and clothes ----------

def beard_(q, long=1.0, seed=3, soot=False):
    """Curls of white wool, and a moustache you could hang a coat on."""
    ball((0, -0.28, -0.82 - 0.36 * long), (0.80, 0.56, 0.30 + 0.32 * long), felt(FUR), n=30, m=18, warp=lambda V: np.c_[V[:, 0], V[:, 1] - 0.55 * np.clip(-V[:, 2], 0, 1) ** 1.5, V[:, 2]]); P = []; N = 210; rnd = random.Random(seed); c, R = v3(0, -0.28, -0.76 - 0.36 * long), v3(0.92, 0.68, 0.42 + 0.36 * long)
    for i in range(N):
        z = 1 - 2 * (i + 0.5) / N; a = i * 2.399963; k = sqrt(1 - z * z); p = c + R * v3(k * cos(a), k * sin(a), z); p[1] -= 0.34 * ease((-0.80 - p[2]) / 0.9)
        if p[1] < 0.15 and not (p[2] > -0.84 and abs(p[0]) < 0.36): P.append(p)
    for s in (-1, 1):
        for p0 in (88, 100, 112, 122):
            for a in np.arange(53 + (p0 - 88) * 0.1, 104, 12.5): P.append(q.pt(polar(p0 + rnd.uniform(-3, 3), rad(a) * s), 0.07)[0])
    far = lambda p: min(np.linalg.norm((p - v3(0.46, -0.95, -1.02)) / (1, 1, 0.8)) / 0.40, np.linalg.norm(p - v3(-0.62, -0.72, -0.62)) / 0.30) if soot else 9; S, R_ = [], []
    for a, b, h in ((0, 0.6, '#a79ba6'), (0.6, 1.0, '#d5ced3'), (1.0, 99, FUR)):      # the chimney was not swept
        k = [p for p in P if a <= far(p) < b]
        if k: loops(k, 0.155, 0.062, wool(h, twist=4), seed, turns=1.25, n=6)
    for s in (-1, 1):
        for j in range(6):
            t = j / 5; S.append([q.on(0.03 * s, -0.30 - 0.03 * t, 0.12), q.on(0.28 * s, -0.31 - 0.09 * t, 0.19 - 0.04 * t), q.on(0.55 * s, -0.36 - 0.08 * t, 0.20 - 0.04 * t), v3((0.86 - 0.10 * t) * s, -0.66, -0.31 - 0.05 * t), v3((0.98 - 0.16 * t) * s, -0.58, -0.17 - 0.08 * t)]); R_.append([0.06, 0.095, 0.095, 0.07, 0.025])
    strands(S, R_, wool(FUR, twist=4), n=8, s=5)


def hat_(to=(1.05, 0.15, 0.62), lean=-0.18):
    P = [(0, 0.10, 0.60), (0, 0.13, 1.10), (to[0] * 0.32, 0.16, 1.53), (to[0] * 0.80, 0.16, 1.35), to]; tube(P, [0.98, 0.82, 0.50, 0.31, 0.15], felt(RED), n=34, s=6, caps=(0, 1))
    with at((0, 0.09, 0.70), (lean, 0, 0)): fleece(round_((0, 0, 0), 0.96, 24), 0.18, FUR, closed=True, side=(0, 0, 1), R=0.085, th=0.046)
    tuft(v3(*to) + v3(0.05 if to[0] > 0 else -0.05, 0, -0.16), 0.25, plush(FUR), n=150)


def santa(c, r, rot=(0, 0, 0), eyes='open', mouth='laugh', gape=0.7, look=(0, 0), soot=False, to=(1.05, 0.15, 0.62), long=1.0):
    def more(q):
        beard_(q, long, soot=soot); hat_(to)
        if soot:        # and it is his nose that went first
            n = (0.215, 0.24, 0.20); a, b = (np.array(lin(h)) for h in ('#f58a7c', '#5f5260'))
            def f(V): d = V @ unit((-0.25, -0.80, 0.55)); k = np.clip((d - 0.10 + 0.16 * np.sin(V[:, 0] * 7 + 1) * np.cos(V[:, 2] * 6)) / 0.42, 0, 1)[:, None]; return a * (1 - k) + b * k
            ball((0, float(q.y(0, -0.13)) - n[1] * 0.45, -0.13), [r_ * 1.025 for r_ in n], clay('#f58a7c', painted=True, scale=0.9), n=32, m=22, paint=f)
    dirt = marks((0.60, -0.10, 0.17, 0.10, 0.6, '#5f5260', 0.80), (-0.64, 0.02, 0.12, 0.17, 0.3, '#5f5260', 0.72), (0.04, 0.42, 0.20, 0.09, -0.2, '#5f5260', 0.55)) if soot else marks()
    with dirt: return head(c, r, SKIN, rot=rot, sk=Skull(jaw=0.06, cheek=0.12, long=0.96), eyes=eyes, size=0.205, gap=0.31, ez=0.10, lid=34, look=look, nose=(0.215, 0.24, 0.20), nz=-0.13, nosec='#f58a7c', mouth=mouth, gape=gape, mw=0.27, mz=-0.53, blush=1.0, brow=(-0.35, -0.045), browc='#ffffff', browr=0.105, ears=True, extra=more)


def furcuff(b, u, r=0.36, t=0.13):
    """Trimming round a wrist: b is the wrist, u the way the arm goes."""
    e = unit(np.cross(u, (0.3, 1, 0.2))); f = np.cross(u, e); fleece([np.asarray(b, float) + r * (cos(a) * e + sin(a) * f) for a in np.linspace(0, TAU, 14, endpoint=False)], t, FUR, closed=True, side=u)


def bootm(): return clay('#9a5f3e', rough=0.34, sss=0.0, lumps=0.7, coat=0.35)


# ---------- stuck ----------

def legs(k):
    red = felt(RED); sw = (0.0, -0.09, 0.09)[k]
    # the coat has slipped down round him, and out come his spotted long johns
    lathe([(0.40, -0.9), (0.46, -0.4), (0.50, 0.0), (0.50, 0.12), (0.42, 0.2)], red, n=44, s=3); fleece([v3(sin(a) * 0.56, -cos(a) * 0.54, 0.17 + 0.035 * sin(a * 3)) for a in np.linspace(0, TAU, 18, endpoint=False)], 0.155, FUR, closed=True, side=(0, 0, 1), R=0.082, th=0.045)
    with at((0, -0.02, 0), (0, 0, 0), (1, 0.88, 1)): lathe([(0.46, 0.05), (0.53, 0.26), (0.70, 0.46), (0.85, 0.68), (0.88, 0.77)], cloth('#ffffff', '#ff4f55', 'dots', k=(14, 3.4), duty=0.50), n=44, s=3)
    fuse([ball((0.40 * s + sw, -0.14, 1.08), (0.62, 0.72, 0.56), red, n=30, m=20) for s in (-1, 1)] + [ball((sw * 0.5, 0.0, 0.98), (0.95, 0.82, 0.40), red, n=30, m=18)], red, voxel=0.06, smooth=5)
    with at((sw * 0.6, -0.02, 0.78), (0.05, sw * 0.4, 0), (1, 0.88, 1)): hoop(0.92, 0.085, red, m=44, n=9)
    # a patch, sewn on by somebody who was in a hurry
    R_ = v3(0.62, 0.72, 0.56); c = v3(0.46 + sw, -0.14, 1.08); o = unit((0.14, -1, 0.20)); u = unit(np.cross(o, (0, 0, 1))); v = np.cross(u, o); f = lambda a, b, h=0.02: (lambda d: c + R_ * d * (1 + h))(unit(o + u * a + v * b))
    sheet(lambda a, b: f(lerp(-0.42, 0.40, a), lerp(-0.36, 0.42, b), 0.04), 12, 12, cloth('#ffd45a', '#3f86e8', 'check', (3, 3)), thick=0.05); st = []
    for j in range(16): t = (j % 4 + 0.5) / 4; p, m = [((lerp(-0.42, 0.40, t), -0.36), (0, -0.13)), ((0.40, lerp(-0.36, 0.42, t)), (0.13, 0)), ((lerp(-0.42, 0.40, t), 0.42), (0, 0.13)), ((-0.42, lerp(-0.36, 0.42, t)), (-0.13, 0))][j // 4]; st.append([f(p[0] - m[0] * 0.6, p[1] - m[1] * 0.6, 0.075), f(p[0] + m[0] * 0.8, p[1] + m[1] * 0.8, 0.035)])
    strands(st, [0.03] * len(st), yarn('#ffffff'), n=6, s=3)
    # kicking: (ankle, knee, toe, which way the shin runs is worked out)
    out, up, bent = ((0.92, 0.00, 2.92), (1, 0.5, 0.1), (1, -0.05, 0.42)), ((0.60, 0.05, 2.98), (1, 0.8, 0), (0.62, 0.10, 0.90)), ((1.42, -0.46, 2.00), (0.35, 0.5, 1.2), (0.95, -0.55, 0.45))
    for s in (-1, 1):
        q, hint, toe = out if k == 0 else (up if (k == 1) == (s < 0) else bent); m = v3(s, 1, 1); a = v3(0.44 * s + sw, 0.04, 1.20); e, b = bend(a, v3(*q) * m + v3(sw * 0.5, 0, 0), 0.92, 0.90, v3(*hint) * m); w = unit(e - b); g = lerp(b, e, 0.52)
        tube([a, lerp(a, e, 0.55), e, lerp(e, g, 0.6), g], [0.50, 0.45, 0.40, 0.35, 0.32], red, n=22, s=6); boot(b, v3(*toe) * m, bootm(), 0.92, up=w, h=0.60, r=0.38, sole=paint('#ffd9a0', rough=0.6), top=FUR, heel=paint('#b8744a', rough=0.5))
        with at(m=basis(b, w, v3(*toe) * m)), at(k=0.92): heart((0, 0.58, -0.226), (0, 0, -1), 0.27, felt('#ff6a78'), up=(0, 1, 0), thick=0.14)      # Mrs. Claus mends his boots


# ---------- out again ----------

def pop(k):
    red = felt(RED); bob, tilt = (0.0, 0.07)[k], (-0.05, 0.05)[k]; mit = felt('#45cb78', fuzz=0.8)
    fleece([v3(sin(a) * 0.62, -cos(a) * 0.58, 0.14) for a in np.linspace(0, TAU, 18, endpoint=False)], 0.15, FUR, closed=True, side=(0, 0, 1), R=0.082, th=0.045)      # the hem, bunched up on the edge of the pot
    with at((0, 0, 0.36 + bob), (0, tilt, 0), 0.92):
        T = Trunk([(0, 0, -1.2), (0, 0, -0.36), (0, -0.04, 0.22), (0, -0.03, 0.80), (0, 0.0, 1.30), (0, 0.03, 1.58)], [0.46, 0.60, 1.14, 1.12, 0.93, 0.54], red, flat=(1, 0.90), n=48)
        fleece([T.pt(0, v, 0.04) for v in (0.24, 0.34, 0.48, 0.62, 0.76, 0.90)], 0.17, FUR, side=(1, 0, 0), R=0.085, th=0.046); T.patch(-180, 180, 0.445, 0.535, clay('#9a5f3e', rough=0.35, sss=0, coat=0.4), up=0.05, thick=0.07, nu=60, nv=5)
        b = T.pt(0, 0.49, 0.22)
        with at(b, (0.05, 0, 0)):
            for x, z, w, h in ((-0.24, 0, 0.10, 0.44), (0.24, 0, 0.10, 0.44), (0, 0.19, 0.50, 0.10), (0, -0.19, 0.50, 0.10), (-0.08, 0, 0.26, 0.07)): box((x, 0, z), (w, 0.10, h), gilt(), bev=0.03)
        fleece(round_((0, 0.02, 1.50), 0.60, 16), 0.17, FUR, closed=True, side=(0, 0, 1), R=0.085, th=0.046)
        sh = [v3(0.88 * s, 0.0, 1.22) for s in (-1, 1)]; ra = (0.40, 0.37, 0.31)
        e, b = arm(sh[0], (-1.32, -0.56, 0.50 - bob), (-1, 0.1, 0.25), red, SKIN, l=(0.80, 0.72), r=ra, hands=False); u = unit(b - e); furcuff(b, u, 0.31); mitten(b + u * 0.10, v3(0.25, -0.62, -0.40), (0, 0.35, -1), 0.50, mit, side=1, curl=0.35)
        w = (v3(2.06, -0.34, 2.18), v3(1.78, -0.36, 2.64))[k]; e, b = arm(sh[1], w, (1, 0.1, -0.5), red, SKIN, l=(0.92, 0.84), r=ra, hands=False); u = unit(b - e); furcuff(b, u, 0.31); mitten(b + u * 0.10, u + v3((0.35, -0.15)[k], 0, 0.15), (-0.1, -1, 0.05), 0.60, mit, side=-1, curl=0.05, thumb=0.0)
        santa((0, -0.20, 2.26), 0.97, rot=(-0.06, (-0.08, 0.10)[k], (0.12, -0.05)[k]), soot=True, eyes=('open', 'happy')[k], mouth='laugh', gape=(0.6, 0.95)[k], look=(0.1, 0.0), to=(-1.06, 0.15, 0.94))


# ---------- the sleigh ----------

def gift(c, s, paper, ribbon, rot=(0, 0, 0)):
    with at(c, rot):
        x, y, z = s; box((0, 0, 0), s, paper, bev=0.05); r = felt(ribbon); box((0, 0, 0), (0.16, y + 0.05, z + 0.05), r, bev=0.02); box((0, 0, 0), (x + 0.05, 0.16, z + 0.05), r, bev=0.02); bow((0, -0.05, z / 2 + 0.15), 0.30, r, tails=0)


def sleigh(k):
    teal, gold = paint('#35bfae', rough=0.35, coat=0.4), gilt(); out = [(-3.02, 3.52), (-3.20, 2.7), (-3.0, 1.75), (-2.4, 1.05), (-1.0, 0.84), (0.8, 0.84), (1.9, 1.0), (2.65, 1.5), (3.02, 2.25), (2.98, 2.80), (2.66, 2.96), (2.48, 2.66), (2.36, 2.22), (1.9, 1.90), (1.0, 1.86), (0.0, 1.98), (-1.1, 2.34), (-2.0, 3.0), (-2.5, 3.72), (-2.84, 3.88)]
    for y in (-1.10, 0.94):
        slab(out, 0.16, teal, bev=0.05, y=y, s=5)
        if y < 0: ring([(x, y - 0.03, z) for x, z in out], 0.075, gold, n=9, s=5, side=(0, 1, 0))
    box((-0.1, -0.06, 1.02), (3.4, 1.9, 0.16), teal); red = felt('#d84a76'); sheet(lambda u, v: v3(-3.02 - 0.12 * sin(v * PI) + 0.32 * (1 - v) ** 2 + 0.12, lerp(-0.96, 0.96, u), lerp(1.4, 3.66, v)), 12, 12, red, thick=0.16); sheet(lambda u, v: v3(2.55 + 0.35 * v, lerp(-0.96, 0.96, u), lerp(1.4, 2.8, v)), 10, 8, red, thick=0.12)
    for y in (0.92, -1.02):
        tube([(-3.35, y, 0.42), (-2.95, y, 0.15), (-1.6, y, 0.11), (1.4, y, 0.11), (2.7, y, 0.26), (3.38, y, 0.80), (3.56, y, 1.42), (3.40, y, 1.98), (2.96, y, 2.16)], [0.10, 0.11, 0.11, 0.11, 0.11, 0.11, 0.105, 0.10, 0.095], gold, n=12, s=7)
        for x in (-2.1, -0.2, 1.7): tube([(x - 0.18, y, 0.14), (x + 0.06, y * 0.94, 0.6), (x, y * 0.90, 1.0)], [0.08, 0.075, 0.08], gold, n=10, s=4)
    # painted by hand
    ptd = lambda h: paint(h, rough=0.45, coat=0.2); fl = lambda x, z, r, c, h='#ffd84a', n=6: flower((x, -1.12, z), (0, -1, 0), r, c, h, n=n, fat=0.85, thick=0.16, mat=ptd); gr = ptd('#c6f08a')
    for x, z, a in ((0.42, 1.34, 0.2), (-0.62, 1.36, 2.9), (1.28, 1.42, 0.3), (-1.52, 1.56, 2.8), (0.12, 1.72, 1.2), (-0.36, 1.74, 1.9), (2.02, 1.55, 0.8), (-2.2, 1.72, 2.4), (-2.72, 2.46, 1.9), (-2.36, 2.62, 1.1)): ball((x, -1.13, z), (0.24, 0.035, 0.09), gr, rot=(0, -a, 0), n=14, m=8)
    fl(-0.10, 1.42, 0.34, '#f4524a'); fl(0.86, 1.38, 0.24, '#fffaf0', n=7); fl(-1.06, 1.46, 0.24, '#fffaf0', n=7); fl(1.68, 1.44, 0.19, '#ff8fb8', n=5); fl(-1.86, 1.62, 0.19, '#ff8fb8', n=5); fl(-2.50, 2.10, 0.27, '#f4524a'); fl(-2.62, 2.90, 0.20, '#fffaf0', n=7); fl(2.50, 1.95, 0.17, '#ff8fb8', n=5)
    for j in range(7): bell((-1.95 + j * 0.62, -1.18, 0.74 - 0.03 * (j % 2)), 0.105)
    # the sack
    jute = cloth('#e2b678', wrinkle=1.6, weave=40)
    with at((-1.62, -0.06, 1.1), (0, -0.05, 0), (1, 0.74, 1)):
        lathe([(0.0, 0.0), (0.85, 0.02), (1.12, 0.6), (1.18, 1.3), (1.04, 2.0), (0.90, 2.42), (0.96, 2.66), (0.88, 2.70), (0.82, 2.5), (0.6, 2.3), (0, 2.2)], jute, n=48, s=4, wave=lambda a, z: 0.035 * np.sin(a * 5 + z) + 0.02 * np.sin(a * 11)); ring(round_((0, 0, 2.28), 1.0, 20), 0.055, yarn('#d8433c'), n=8, s=2, side=(0, 0, 1))
        sheet(lambda u, v: (lambda a, z: v3(sin(a) * 1.23, -cos(a) * 1.23, z))(lerp(0.02, 0.58, u), lerp(1.66, 2.14, v)), 10, 8, cloth('#ff9dc0', '#ffffff', 'dots', (4, 4)), thick=0.05)
        gift((-0.45, 0.15, 2.95), (0.95, 0.95, 0.85), paint('#ffd23f', rough=0.4), '#ea3f35', (0.1, -0.22, 0.5)); gift((0.52, 0.25, 2.85), (0.72, 0.8, 0.95), cloth('#5aa0f0', '#ffffff', 'dots', (4, 4), duty=0.4), '#ffffff', (0, 0.25, -0.3)); bear((0.10, -0.55, 2.98), 0.40, (0.05, -0.08, 0.10))
        C = [(-0.98, -0.30, 2.3), (-1.12, -0.32, 3.2), (-1.18, -0.32, 3.62), (-1.38, -0.32, 3.84), (-1.60, -0.32, 3.70), (-1.64, -0.32, 3.46)]; Q = spline(C, 8); tube(Q, 0.095, gloss('#ffffff'), n=10, raw=True); t = np.linspace(0, 1, len(Q))      # a sugar stick
        for j in range(3, len(Q) - 1, 5): tube([Q[j], Q[min(j + 2, len(Q) - 1)]], 0.101, gloss('#ea3f35'), n=10, s=2, caps=(0.1, 0.1))
    # and the driver
    mit = felt('#45cb78', fuzz=0.8); r = felt(RED); up = (0.0, 0.05)[k]; ho = homeward()
    with at((0.42, 0, up), (0, (0.0, -0.05)[k], 0.62)):
        T = Trunk([(0, 0, 1.25), (0, -0.05, 1.9), (0, -0.02, 2.55), (0, 0.02, 2.95)], [0.90, 0.98, 0.84, 0.46], r, flat=(1, 0.86), n=44, caps=(0.1, 1)); fleece([T.pt(0, v, 0.04) for v in (0.2, 0.45, 0.7, 0.9)], 0.15, FUR, side=(1, 0, 0), R=0.085, th=0.046); fleece(round_((0, 0.02, 2.92), 0.52, 16), 0.15, FUR, closed=True, side=(0, 0, 1), R=0.085, th=0.046)
        S = [ho((0.74 * s, 0.0, 2.62)) for s in (-1, 1)]; hc = ho((0, -0.12, 3.62))
    g = (v3(2.02, -0.42, 2.72), v3(1.66, -0.80, 2.74))[k]; ra = (0.35, 0.32, 0.27)
    if k:       # the near hand keeps the reins, the other one is free to wave
        q = v3(2.12, -0.30, 3.98); e, b = arm(S[1], q, (0.9, 0.2, -0.9), r, SKIN, l=(0.92, 0.88), r=ra, hands=False); u = unit(b - e); furcuff(b, u, 0.27, 0.11); mitten(b + u * 0.08, u + v3(0.15, 0, 0.35), (-0.1, -1, 0), 0.54, mit, side=-1, curl=0.05, thumb=0.0)
        e, b = arm(S[0], g + unit(S[0] - g) * 0.34, (-0.1, -0.5, -1), r, SKIN, l=(0.86, 0.80), r=ra, hands=False); furcuff(b, unit(b - e), 0.27, 0.11); grip(g, (0.25, 0.9, 0.2), b, 0.42, mit, side=-1)
    else:
        e, b = arm(S[1], g + unit(S[1] - g) * 0.34, (0.3, 0.2, -1), r, SKIN, l=(0.78, 0.72), r=ra, hands=False); furcuff(b, unit(b - e), 0.27, 0.11); grip(g, (0.25, 0.9, 0.2), b, 0.42, mit, side=1)
        q = g + v3(-0.34, -0.42, -0.10); e, b = arm(S[0], q + unit(S[0] - q) * 0.34, (-0.1, -0.5, -1), r, SKIN, l=(0.86, 0.80), r=ra, hands=False); furcuff(b, unit(b - e), 0.27, 0.11); grip(q, (0.25, 0.9, 0.2), b, 0.42, mit, side=-1)
    tube([g + v3(0.02, -0.25, 0.10), g + v3(0.24, -0.10, 0.16), g + v3(0.40, -0.05, 0.10)], 0.045, felt('#8a5236'), n=8, s=4)
    santa(hc, 0.86, rot=(-0.05, (0.03, -0.10)[k], (0.50, 0.22)[k]), eyes=('open', 'happy')[k], gape=(0.5, 0.9)[k], look=(0.3, 0.0), to=(-1.10, 0.2, 0.95), long=0.9)
    return {'rein': pic(g + v3(0.40, -0.05, 0.10))}


# ---------- a reindeer ----------

GALLOP = [      # nose up, height, then front near, front far, hind near, hind far: thigh and shin, degrees forward from hanging
    (13, 0.05, (58, -42), (76, -22), (-34, -58), (-48, -70)),
    (3, 0.14, (74, 66), (58, 50), (-60, -74), (-46, -62)),
    (-10, 0.04, (32, 14), (12, -10), (-26, -84), (-42, -100)),
    (1, -0.04, (-30, -78), (-10, -66), (44, -8), (60, 8))]


def deerframe(i): a, z = GALLOP[i][:2]; return at((-0.10, 0, 2.20 + z), (0, -rad(a), 0), 0.92)
def deerhead(i): a = GALLOP[i][0]; return at((1.42, -0.06, 1.42), (-0.04, rad(a) * 0.55, 0.92))
def nosespot(i):
    with deerframe(i), deerhead(i): return pic((0, -1.16, -0.04))


@cached
def rednose():
    n = Nodes('rednose'); n.set(color=lin('#f0140f'), rough=0.18, coat=0.9, coatr=0.08, spec=0.45, glow=0.30, glowc=lin('#ff1408')); return n.m


def reindeer(i, red=False):
    fur, cream, dark = felt('#cf9257'), felt('#fbe3bf'), clay('#7a4f3c', rough=0.4, sss=0, lumps=0.6); horn = wood('#f3d6a4', dark='#dcb47e', rough=0.6); pts = {}
    with deerframe(i):
        arch = (0.0, -0.06, 0.02, 0.14)[i]
        tube([(-1.12, 0, 0.02), (-0.66, 0, 0.12 + arch * 0.6), (0.0, 0, 0.02 + arch), (0.60, 0, 0.06 + arch * 0.4), (0.98, 0, 0.32)], [0.44, 0.62, 0.56, 0.63, 0.48], fur, n=32, s=6)
        ball((-0.02, 0, -0.16 + arch * 0.8), (0.98, 0.47, 0.46), cream, n=28, m=16)
        for j in range(9): a = j * 0.7; tube([(-1.42, 0, 0.30), (-1.62, 0.10 * cos(a), 0.44 + 0.08 * sin(a)), (-1.80, 0.16 * cos(a), 0.52 + 0.16 * sin(a))], [0.13, 0.12, 0.03], cream if j % 3 else fur, n=8, s=4)
        # legs, the far ones first
        for q, x, y, z in ((3, 0.62, 0.30, -0.12), (5, -0.84, 0.32, -0.04), (2, 0.72, -0.32, -0.12), (4, -0.78, -0.34, -0.04)):
            t, u = (rad(v) for v in GALLOP[i][q]); d = lambda a: v3(sin(a), 0, -cos(a)); h = v3(x, y, z); kn = h + d(t) * 0.68; an = kn + d(u) * 0.66
            tube([h, lerp(h, kn, 0.6), kn, lerp(kn, an, 0.5), an], [0.33 if q in (4, 5) else 0.29, 0.22, 0.16, 0.135, 0.125], fur, n=16, s=5); tube([lerp(kn, an, 0.62), an + d(u) * 0.03], [0.150, 0.155], cream, n=14, s=3); f = an + d(u) * 0.05; tube([f, f + d(u) * 0.24 + d(u + 0.9) * 0.05], [0.155, 0.185], dark, n=14, s=3, caps=(0.3, 0.25))
        # a rug on his back
        bl = lambda u, v, k=1.0: v3(lerp(-0.62, 0.34, u), sin(lerp(-1.9, 1.9, v)) * 0.645 * k, cos(lerp(-1.9, 1.9, v)) * 0.665 * k + 0.05 + arch * (0.6 + 0.6 * u)); m = cloth('#3aa0ee', '#ffffff', 'hoops', (3.4, 1), duty=0.36, weave=50, wrinkle=0.6)
        nv = 26; mk([bl(a / 10, b / (nv - 1), 1.03) for b in range(nv) for a in range(11)], [(b * 11 + a, b * 11 + a + 1, (b + 1) * 11 + a + 1, (b + 1) * 11 + a) for b in range(nv - 1) for a in range(10)], m, uv=[(q[0], q[1]) for b in range(nv - 1) for a in range(10) for q in ((a / 10, b / 7), ((a + 1) / 10, b / 7), ((a + 1) / 10, (b + 1) / 7), (a / 10, (b + 1) / 7))]); E = []
        for v in (0.0, 1.0): E += [[bl(u, v, 1.05), bl(u, v, 1.06) + v3(0, 0, -0.10), bl(u, v, 1.02) + v3(-0.03, 0, -0.20)] for u in np.linspace(0.03, 0.97, 12)]
        strands(E, [[0.036, 0.040, 0.03]] * len(E), yarn('#ffd23f'), n=6, s=2); ring([bl(u, v, 1.04) for u, v in [(0, t) for t in np.linspace(0, 1, 9)] + [(1, t) for t in np.linspace(1, 0, 9)]], 0.042, yarn('#ffd23f'), n=7, s=3)
        # neck and ruff
        tube([(0.80, 0, 0.20), (1.08, 0, 0.62), (1.30, -0.02, 1.10)], [0.50, 0.42, 0.36], fur, n=24, s=5); rnd = random.Random(4); P = []
        for j in range(5):
            c = lerp(v3(0.94, 0, 0.05), v3(1.34, 0, 0.78), j / 4)
            for a in np.linspace(-1.5, 1.5, 9): o = unit(v3(1.0 * cos(a), sin(a) * 0.95, -0.25)); p = c + o * 0.30; P.append([p, p + o * 0.12 + v3(0, 0, -0.12), p + o * (0.10 + rnd.uniform(0, 0.05)) + v3(0, 0, -0.32)])
        strands(P, [[0.08, 0.095, 0.03]] * len(P), wool('#fff0d2'), n=6, s=3)
        # the collar with its bells
        ax = unit((0.52, 0, 0.86)); c = v3(1.03, 0, 0.58); u = unit(np.cross((0, 1, 0), ax)); el = lambda a, k=1.0: c + (u * cos(a) * 0.55 + v3(0, sin(a) * 0.53, 0)) * k
        ring([el(a) for a in np.linspace(0, TAU, 20, endpoint=False)], 0.075, felt('#ea3f35'), n=10, s=3, side=ax, flat=(1.7, 0.7))
        for a in (0.0, -0.75, -1.5, 0.75, -2.2): p = el(a, 1.20); bell(p + v3(0, 0, -0.03), 0.135)
        r = el(-2.45, 1.12); pts['rein'] = pic(r); hoop_(r, 0.10)
        with deerhead(i):
            ball((0, 0, 0), (0.57, 0.58, 0.56), fur, n=32, m=22); ball((0, -0.58, -0.17), (0.38, 0.50, 0.31), felt('#eec08c'), n=26, m=18)
            if red: ball((0, -1.10, -0.02), 0.275, rednose(), n=28, m=20); ball((-0.09, -1.32, 0.11), 0.045, lampglow('#ffffff', 2.4), n=10, m=8)
            else: ball((0, -1.04, -0.02), (0.185, 0.135, 0.145), gloss('#5a3632', rough=0.15), n=20, m=14); ball((-0.06, -1.16, 0.05), 0.028, lampglow('#ffffff', 2.0), n=8, m=6)
            pts['nose'] = pic((0, -1.16, -0.04)); ink = clay('#4a2a26', sss=0, lumps=0.3); f = lambda x, z: v3(x, -0.58 - 0.50 * sqrt(max(0.02, 1 - (x / 0.38) ** 2 - ((z + 0.17) / 0.31) ** 2)) - 0.012, z)
            tube([f(q * 0.27, -0.33 + 0.10 * q * q) for q in np.linspace(-1, 1, 11)], [0.018, 0.030, 0.034, 0.030, 0.018], ink, n=7, s=1)
            if i in (0, 1): ball(f(0.0, -0.37) + v3(0, 0.02, 0), (0.12, 0.04, 0.06), clay('#e8606a', rough=0.4), n=14, m=8)
            for s in (-1, 1):
                c = v3(0.255 * s, -0.455, 0.17); o = unit((0.40 * s, -1, 0.10)); ball(c, 0.185, gloss('#fffaf0', rough=0.12, coat=0.8), n=24, m=16); g = unit(o + v3(0.10, 0, -0.02))
                with at(m=basis(c + g * 0.115, g)): ball((0, 0, 0), (0.122, 0.122, 0.085), gloss('#1e1216', rough=0.05, coat=1.0), n=20, m=12)
                ball(c + g * 0.185 + v3(-0.04, 0, 0.055), 0.028, lampglow('#ffffff', 2.2), n=8, m=6); q = np.linspace(0, PI / 2, 10)
                with at(c, (rad(-58), 0, 0.3 * s)): lathe([(cos(t) * 0.203, sin(t) * 0.203) for t in q], fur, n=24)
                for t in (0.15, 0.55, 0.95): p = c + unit(v3(sin(t) * s, -cos(t), 0.72)) * 0.20; tube([p, p + v3(0.05 * s, -0.07, 0.045), p + v3(0.11 * s, -0.09, 0.11)], [0.024, 0.021, 0.008], ink, n=6, s=3)
                ball((0.40 * s, -0.42, -0.10), (0.11, 0.05, 0.08), felt('#ffa08c'), rot=(0, 0, 0.7 * s), n=12, m=8)
                E = [v3(-0.38, 0.16, 0.34), v3(-0.62, 0.26, 0.54), v3(-0.86, 0.38, 0.64), v3(-1.04, 0.50, 0.62)] if s < 0 else [v3(0.40, 0.04, 0.34), v3(0.66, -0.02, 0.62), v3(0.90, -0.04, 0.86), v3(1.06, -0.02, 1.00)]; tube(E, [0.09, 0.20, 0.18, 0.03], fur, n=12, s=5, flat=(1, 0.4), side=(0, 0, 1)); tube([p + v3(-0.03, -0.06, 0) for p in E], [0.04, 0.12, 0.11, 0.02], felt('#ffb8a0'), n=10, s=5, flat=(1, 0.3), side=(0, 0, 1))
                B = [v3(0.20 * s, 0.10, 0.46), v3(0.40 * s, 0.14, 0.86), v3(0.62 * s, 0.10, 1.22), v3(0.56 * s, 0.02, 1.66)]; tube(B, [0.095, 0.085, 0.075, 0.05], horn, n=12, s=5); Q = spline(B, 8)
                for t, d in ((0.36, (-0.10 * s, -0.24, 0.34)), (0.62, (0.34 * s, -0.04, 0.24)), (0.80, (-0.24 * s, -0.10, 0.26))): p = Q[int(t * (len(Q) - 1))]; tube([p, p + v3(*d) * 0.6, p + v3(*d)], [0.070, 0.062, 0.045], horn, n=10, s=4)
            strands([[v3(a * 0.4, 0.20, 0.50), v3(a * 0.6, -0.14, 0.68), v3(a * 0.8, -0.42 + rnd.uniform(-0.03, 0.03), 0.52 + rnd.uniform(-0.05, 0.05))] for a in np.linspace(-0.40, 0.40, 9)], [[0.065, 0.075, 0.025]] * 9, yarn('#8a5a38'), n=6, s=4)
    return pts


def hoop_(p, R):
    with at(p, (0.3, 0, 0)): hoop(R, 0.032, gilt(), m=18, axis='y', n=7)


deerbox = (-25, -56, 27, 0)
SPRITES = {
    **{f'santa-legs-{i}': dict(box=(-23, -36, 23, 0), make=(lambda i=i: legs(i))) for i in range(3)},
    **{f'santa-pop-{i}': dict(box=(-23, -44, 27, 0), make=(lambda i=i: pop(i))) for i in range(2)},
    **{f'sleigh-{i}': dict(box=(-38, -54, 39, 5), ppu=6, make=(lambda i=i: sleigh(i))) for i in range(2)},
    **{f'reindeer-{i}': dict(box=deerbox, make=(lambda i=i: reindeer(i))) for i in range(4)},
    **{f'reindeer-red-{i}': dict(box=deerbox, make=(lambda i=i: reindeer(i, True)), glow=[(*nosespot(i), 9, '#ff5a40')]) for i in range(4)},
}
