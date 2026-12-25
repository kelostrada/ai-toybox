"""The Okonkwos, married in 1961. The record skips, and they have learned where."""
from props import *

CX, D = 98, 36
HIM, HER, WHITE = '#a86c4e', '#98603f', '#f6f1ea'
APART, SIDE_ = 1.12, 0.45                # half the distance between them, and how far each looks past the other
SUIT, TROU, GOLD = '#8a5644', '#5b4a78', '#f8c63f'


# ---------- the two of them ----------

def him(hip=(0, 0, 3.70), chest=(0, 0, 5.1), neck=(0, 0, 6.32), hd=(0, -0.10, 7.42), hr=(0.0, 0.0, 0.0), feet=((-0.52, 0.0, 0.42), (0.52, 0.0, 0.42)), toes=((-0.2, -1, 0), (0.2, -1, 0)), ups=((0, 0, 1), (0, 0, 1)), knees=((-0.2, -1, 0.1), (0.2, -1, 0.1)),
        ra=None, la=None, eyes='closed', mouth='smile', gape=0.5, brow=(-0.35, 0.06), look=(0, 0), nest=None):
    """In his own frame, facing us. ra, la: wrist, elbow hint, fingers, palm, curl."""
    hip, chest, neck, hd = [v3(*p) for p in (hip, chest, neck, hd)]
    suit, tr, sh = cloth(SUIT, '#a87258', 'check', (12, 7), duty=0.22, wrinkle=0.7), cloth(TROU, wrinkle=1.2), gloss('#2a1a24', rough=0.18)
    up = unit(neck - hip); wide = unit(np.cross((0, 1, 0), up)); wide = unit(wide - up * np.dot(wide, up))
    for i, s in enumerate((-1, 1)):
        leg(hip + wide * 0.44 * s, feet[i], knees[i], tr, sh, l=(1.85, 1.80), r=(0.56, 0.50, 0.44), toe=toes[i], up=ups[i], s=0.90, sock=knit('#f2c14a', n1=18))
    T = Trunk([hip - up * 0.12, lerp(hip, chest, 0.5), chest, lerp(chest, neck, 0.62), neck], [1.02, 1.08, 1.08, 1.00, 0.46], suit, flat=(1.0, 0.76), side=wide, caps=(0.3, 1))
    T.patch(-17, 17, 0.60, 0.99, cloth('#fffaf0'), up=0.03, edge=lambda u, v, a, w: (a * (0.2 + 0.8 * v), w))
    for s in (-1, 1): T.patch(5 * s, 40 * s, 0.50, 0.985, felt('#6e4236'), up=0.08, thick=0.07, edge=lambda u, v, a, w, s=s: (s * (lerp(3, 19, v) + abs(u) * lerp(2, 22, sin(PI * min(1, v * 1.15)) ** 0.8)), w))
    for v in (0.30, 0.44): T.button(3, v, 0.10, gloss('#3a2018'), up=0.04)
    with at(m=basis(T.pt(0, 0.965, 0.14), T.out(0, 0.9), up)):
        for s in (-1, 1): ball((0.17 * s, 0, 0), (0.17, 0.13, 0.08), felt('#d2362c'), n=14, m=10)
        ball((0, 0, 0.04), 0.08, felt('#a82a22'), n=10, m=8)
    def top(q):
        comb(q, WHITE, hl=(46, 50, 92, 126), crown=(0.0, 0.45, 1), n=50, r=0.085, lift=0.06); moustache(q, WHITE, w=0.44, drop=0.05, z=-0.29, r=0.085, curl=0.05)
    head(hd, 1.13, HIM, rot=hr, sk=Skull(jaw=0.12, cheek=0.06), eyes=eyes, look=look, brow=brow, browc='#ffffff', browr=0.075, mouth=mouth, gape=gape, mw=0.23, mz=-0.55, nose=(0.23, 0.26, 0.21), blush=0.55, neck=0.12, hair=top)
    for a, s in ((ra, -1), (la, 1)):
        if a is None: continue
        w, hint, d, palm, curl = a
        arm(lerp(chest, neck, 0.66) + wide * 0.94 * s, w, hint, suit, HIM, l=(1.72, 1.66), r=(0.46, 0.42, 0.35), d=d, palm=palm, curl=curl, side=-s, s=0.56, cuff=cloth('#fffaf0'), thumb=0.4)


def skirt(waist, axis, flare=1.0, swing=(0, 0), length=2.45, seed=0.0):
    """Yellow, with dots, and it does most of the dancing."""
    dots = cloth(GOLD, '#fff8ea', 'dots', (22, 2.45), duty=0.52, wrinkle=0.5)
    P = [(0.70, 0.12), (0.76, 0.0), (0.98, -0.35), (1.34, -0.95), (1.66, -1.60), (1.92, -length)]
    prof = [(lerp(0.74, r, flare) if r > 0.8 else r, z) for r, z in P]
    f = lambda a, z: 0.075 * np.sin(a * 9 + seed) * clamp(-z / length) ** 1.3 * (0.6 + 0.8 * flare)
    with at(m=basis(waist, -unit(axis))):
        o = lathe(prof, dots, n=108, s=4, wave=f); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = 0.05
        a = np.linspace(0, TAU, 108, endpoint=False); r, z = prof[-1]
        ring(np.stack([np.cos(a) * (r + 0.01) * (1 + f(a, z)), np.sin(a) * (r + 0.01) * (1 + f(a, z)), np.full(108, z)], 1), 0.075, felt('#fff8ea'), n=8, s=1)
        lathe([(0.73, -0.02), (0.84, 0.05), (0.84, 0.20), (0.74, 0.27)], felt('#d2362c'), n=40, s=2)


def her(hip=(0, 0, 3.55), chest=(0, 0, 4.7), neck=(0, 0, 5.68), hd=(0, -0.10, 6.68), hr=(0, 0, 0), feet=((-0.42, 0, 0.42), (0.42, 0, 0.42)), toes=((-0.15, -1, 0), (0.15, -1, 0)), ups=((0, 0, 1), (0, 0, 1)), knees=((-0.2, -1, 0.1), (0.2, -1, 0.1)),
        ra=None, la=None, down=None, flare=1.0, seed=0.0, eyes='closed', mouth='smile', gape=0.5, brow=(-0.35, 0.05), look=(0, 0), length=2.45, inner=None):
    hip, chest, neck, hd = [v3(*p) for p in (hip, chest, neck, hd)]
    dots = cloth(GOLD, '#fff8ea', 'dots', (13, 2.45), duty=0.52, wrinkle=0.6); red = gloss('#d2362c', rough=0.16, coat=0.8); sk = clay(HER, scale=0.9)
    up = unit(neck - hip); wide = unit(np.cross((0, 1, 0), up)); wide = unit(wide - up * np.dot(wide, up))
    for i, s in enumerate((-1, 1)):
        leg(hip + wide * 0.36 * s, feet[i], knees[i], sk, red, l=(1.75, 1.72), r=(0.42, 0.36, 0.25), toe=toes[i], up=ups[i], s=0.76)
        f = v3(*feet[i]); u = unit(v3(*ups[i])); tube([f + u * 0.16, f + u * 0.34], [0.30, 0.29], felt('#fff8ea'), n=16)
    T = Trunk([lerp(hip, chest, 0.32), lerp(hip, chest, 0.7), chest, lerp(chest, neck, 0.62), neck], [0.80, 0.84, 0.93, 0.82, 0.36], dots, flat=(1.0, 0.80), side=wide)
    skirt(lerp(hip, chest, 0.40), up * -1 if down is None else v3(*down), flare=flare, seed=seed, length=length)
    # pearls
    for i in range(13): a = rad(lerp(-75, 75, i / 12)); ball(T.pt(a, 0.955 - 0.055 * cos(a), 0.06), 0.075, gloss('#fff6ea', rough=0.12), n=10, m=8)
    def top(q):
        comb(q, '#ece6e0', hl=(48, 58, 94, 126), crown=(0, 0.35, 1), n=52, r=0.085, lift=0.09); bun(q, '#ece6e0', c=(0, 0.42, 1.08), r=0.44)
    def flower(q):
        with at(m=basis(q.pt(polar(47, 0.92), 0.10)[0], polar(47, 0.92))):
            for i in range(6): a = i / 6 * TAU; ball((cos(a) * 0.19, sin(a) * 0.19, 0.03), (0.15, 0.15, 0.08), felt('#e23a30'), n=12, m=8)
            ball((0, 0, 0.09), 0.10, felt('#ffd24a'), n=10, m=8)
        for s in (-1, 1): ball((1.02 * s, 0.02, -0.36), 0.085, gloss('#fff6ea', rough=0.12), n=12, m=8)
    a = dict(rot=hr, sk=Skull(jaw=0.20, cheek=0.10), eyes=eyes, look=look, brow=brow, browc='#d8d0c8', browr=0.05, mouth=mouth, gape=gape, mw=0.25, mz=-0.46, nose=(0.17, 0.20, 0.16), blush=0.75, lash=True, lips='#d23a44', neck=0.10, hair=top, extra=flower)
    head(hd, 1.07, HER, **a)
    for q, s in ((ra, -1), (la, 1)):
        if q is None: continue
        w, hint, d, palm, curl = q
        arm(lerp(chest, neck, 0.66) + wide * 0.80 * s, w, hint, dots, HER, l=(1.55, 1.52), r=(0.38, 0.34, 0.27), d=d, palm=palm, curl=curl, side=-s, s=0.48, bare=0.30, thumb=0.3)


def eyesight(w):
    """Which way a head looks when its body faces w degrees (0 is us, 180 is the wall): a little more towards us than it should."""
    w = (w + 180) % 360 - 180; a = abs(w); t = a * 0.40 if a <= 100 else lerp(40, 98, (a - 100) / 80); return rad((t - a) * (1 if w >= 0 else -1))


def waltz(turn, rise=0.0, lean=0.0, step=1, **k):
    """turn in degrees. At 0 he is on our left and looks right; the rest is one long turntable."""
    d, o = APART, SIDE_; H = lambda x, y, z: v3(-y - d, x + o, z); F = lambda x, y, z: v3(y + d, -x - o, z)
    IH, IF = lambda p: v3(p[1] - o, -(p[0] + d), p[2]), lambda p: v3(-(p[1] + o), p[0] - d, p[2])
    dv = lambda I, p: I(v3(*p)) - I(v3(0, 0, 0))
    tip = max(0.0, rise); c, s = cos(rad(turn)), sin(rad(turn)); gap = 2 * (-d * c - o * s); push = clamp((2.25 - abs(gap)) / 2, 0, 0.42) * (1 if gap > 0 else -1)      # both of them want to be in the picture
    with at((0, 0, 0), (0, 0, rad(turn))):
        z = 0.42 + tip * 0.75; up_ = lambda s: (0, -0.45 * tip / 0.25, 1) if tip else (0, 0, 1)
        clasp = v3(0.05, o + 2.55, 5.62 + rise + (0.22 if tip else 0))
        back = F(0.66, 0.60, 4.70 + rise); shoulder = H(-0.80, -0.62, 6.02 + rise)
        with at((-d, o, 0), (0, 0, PI / 2)):
            fy = -0.62 * step
            him(hip=(0, 0, 3.70 + rise), chest=(0, 0.02, 5.1 + rise), neck=(0, 0, 6.32 + rise), hd=(0.0 - s * push, -0.10 - c * push, 7.42 + rise), hr=(0.04, 0.0, eyesight(turn + 90)),
                feet=((-0.50, fy, z), (0.50, -fy, z)), ups=(up_(0), up_(1)), toes=((-0.1, -1, -0.3 * tip), (0.1, -1, -0.3 * tip)),
                ra=(IH(back), dv(IH, (0.1, -1, -0.5)), dv(IH, (0.15, 1, 0.05)), dv(IH, (-1, 0, 0)), 0.25), la=(IH(clasp + v3(-0.36, -0.42, -0.12)), dv(IH, (-0.3, 0.2, -1)), dv(IH, (0.5, 0.75, 0.25)), dv(IH, (0.55, -0.2, 0.8)), 0.55), **k.get('him', {}))
        with at((d, -o, 0), (0, 0, -PI / 2)):
            her(hip=(0, 0, 3.55 + rise), chest=(0, 0.02, 4.7 + rise), neck=(0, 0, 5.68 + rise), hd=(0.0 - s * push, -0.08 - c * push, 6.62 + rise), hr=(-0.06, 0.0, eyesight(turn - 90)),
                feet=((-0.38, -fy, z), (0.38, fy, z)), ups=(up_(0), up_(1)), toes=((-0.1, -1, -0.3 * tip), (0.1, -1, -0.3 * tip)), flare=1.12 if tip else 0.92, seed=turn * 0.1,
                la=(IF(shoulder + v3(0.52, -0.05, 0.10)), dv(IF, (0.3, -1, -0.5)), dv(IF, (-1, 0.1, 0.12)), dv(IF, (0, 0, -1)), 0.22), ra=(IF(clasp + v3(0.32, -0.42, 0.0)), dv(IF, (0.4, 0.1, -1)), dv(IF, (-0.45, 0.85, 0.1)), dv(IF, (-0.5, 0.1, -0.8)), 0.45), **k.get('her', {}))


def dip(kiss=False):
    """What the scratch is for."""
    k = 1.0 if kiss else 0.0; mid = lambda a, b, q: lerp(v3(*a), v3(*b), q)
    him(hip=(-0.75, 0.15, 3.02), chest=mid((-0.20, 0.0, 4.35), (0.05, -0.08, 4.22), k), neck=mid((0.42, -0.25, 5.36), (0.92, -0.42, 5.00), k), hd=mid((0.98, -0.62, 6.34), (1.70, -0.80, 5.74), k), hr=mid((0.26, 0.20, 0.50), (0.34, 0.34, 0.86), k),
        feet=((-1.95, 0.10, 0.42), (0.95, -0.35, 0.42)), toes=((-0.7, -1, 0), (0.9, -0.8, 0)), knees=((-0.8, -1, 0.3), (0.9, -0.8, 0.4)),
        ra=((1.45, 0.00, 2.62), (0.1, 1, -0.5), (0.7, -0.75, 0.2), (0.2, 0.1, 1), 0.3), la=((2.95, 0.35, 3.20), (0.6, 1, 0.1), (0.8, -0.5, 0.3), (0, -0.2, 1), 0.3), eyes='closed' if kiss else 'happy', mouth='o' if kiss else 'laugh', gape=0.05 if kiss else 0.8, brow=(-0.35, 0.10))
    with at((0.35, -0.45, 0)):
        her(hip=(-0.10, 0, 2.72), chest=(1.12, 0, 3.32), neck=(1.98, 0, 3.72), hd=(2.94, -0.14, 4.12), hr=(-0.04, 0.50, -0.06), down=(-0.80, 0.12, -0.60), feet=((-0.75, 0.10, 0.42), (-2.62 - 0.1 * k, -0.25, 3.05 + 0.55 * k)), toes=((-0.6, -1, 0), (-0.95, -0.25, 0.30)), ups=((0, 0, 1), (0.50, 0, -0.86)), knees=((-1, -0.6, 0.4), (-0.4, -0.4, -1)), flare=1.0, seed=1.0, length=2.30,
            la=((2.95, -0.50, 0.95), (0.6, -0.4, 0.2), (0.45, -0.25, -0.85), (0.2, -1, 0), 0.10), ra=((-0.10, -0.62, 5.12), (0.3, -1, 0.5), (-0.85, 0.35, 0.25), (0.1, 0.7, -0.7), 0.30), eyes='closed', mouth='smile' if kiss else 'laugh', gape=0.8)


def twirl():
    """Wait for it."""
    him_l = dict(eyes='happy', mouth='laugh', gape=0.8, brow=(-0.4, 0.16)); her_l = dict(eyes='happy', mouth='laugh', gape=0.9, brow=(-0.4, 0.16))
    with at((-2.0, 0.1, 0), (0, 0, rad(18))):
        him(chest=(0.05, 0, 5.1), neck=(-0.12, 0, 6.3), hd=(-0.18, -0.12, 7.42), hr=(-0.04, -0.12, 0.25), feet=((-0.75, 0.1, 0.42), (0.75, -0.55, 0.42)), toes=((-0.5, -1, 0), (0.9, -1, 0.25)), la=((2.72, -0.72, 6.28), (0.2, 0.2, -1), (0.95, -0.1, 0.25), (0, -0.5, -0.8), 0.5), ra=((-2.45, -0.85, 5.6), (-0.3, 0.2, -1), (-0.8, -0.4, 0.5), (0.2, -0.9, 0.3), 0.1), **him_l)
    with at((2.05, -0.15, 0), (0, 0, rad(-12))):
        her(hip=(0, 0, 3.68), chest=(0.06, 0, 4.82), neck=(0.18, 0, 5.80), hd=(0.30, -0.12, 6.80), hr=(-0.08, 0.20, -0.15), down=(-0.10, 0, -1), feet=((0.0, 0.1, 0.55), (1.28, -0.35, 0.95)), toes=((-0.2, -1, -0.15), (1, -0.5, 0.45)), knees=((-0.2, -1, 0.1), (0.1, -1, 0.2)), flare=1.40, seed=2.0, length=2.20, ra=((-1.62, -0.42, 6.28), (-0.2, 0.2, -1), (-0.95, -0.1, 0.1), (0, -0.2, -1), 0.5), la=((2.25, -0.55, 6.35), (0.3, 0.2, -1), (0.75, -0.2, 0.7), (-0.2, -0.9, 0.2), 0.1), **her_l)


# ---------- the machine ----------

GX, GY, GZ = -6.05, 6.72, 4.50           # the top of the cabinet


def mouse(a, k=1.0):
    """Has found the best seat in the house."""
    g, p, w = felt('#c9c0c4'), felt('#f2a0a8'), gloss('#140c12', rough=0.05, coat=1.0)
    with at((cos(a) * 0.92, sin(a) * 0.80, 0.0), (0, 0.16 * sin(a * 2 + 0.6), a * 0.5 - 0.6), k):
        ball((0, 0, 0.26), (0.20, 0.18, 0.28), g, n=18, m=12); ball((0, -0.03, 0.22), (0.14, 0.17, 0.20), felt('#f3ecec'), n=16, m=10)
        with at((0, -0.02, 0.66), (0, 0.25 * cos(a), 0)):
            ball((0, 0, 0), (0.21, 0.20, 0.19), g, n=18, m=12); ball((0, -0.20, -0.04), (0.07, 0.09, 0.06), g, n=10, m=8); ball((0, -0.28, -0.03), 0.035, clay('#e8707a'), n=8, m=6)
            for s in (-1, 1): ball((0.19 * s, 0.03, 0.17), (0.15, 0.05, 0.15), g, n=16, m=10); ball((0.19 * s, -0.01, 0.17), (0.10, 0.04, 0.10), p, n=14, m=8); ball((0.085 * s, -0.165, 0.04), 0.034, w, n=8, m=6)
        for s in (-1, 1): tube([(0.15 * s, 0, 0.40), (0.32 * s, -0.06, 0.50), (0.40 * s, -0.08, 0.72)], [0.055, 0.05, 0.04], g, n=8); ball((0.09 * s, -0.08, 0.03), (0.08, 0.13, 0.05), p, n=10, m=6)
        tube([(0, 0.15, 0.10), (0.15, 0.40, 0.10), (0.05, 0.62, 0.32)], [0.04, 0.03, 0.02], p, n=6)
        for s in (-1, 1): ball((0.07 * s, -0.17, 0.46), (0.075, 0.04, 0.05), felt('#d2362c'), n=8, m=6)


def horn(swell=0.0, nod=0.0, seat=0.0, jump=0.0):
    brass, dk = metal('#f0bc4e', rough=0.16), gloss('#1a1218', rough=0.12)
    c = v3(GX, GY, GZ + 1.0)
    with at(c):
        lathe([(0, 0.02), (1.36, 0.02), (1.38, 0.05), (1.36, 0.08), (0.46, 0.08), (0, 0.085)], dk, n=60); lathe([(0, 0.085), (0.46, 0.085), (0.45, 0.10), (0, 0.10)], felt('#d2362c'), n=30); ball((0, 0, 0.12), 0.06, brass, n=10, m=8)
        for r in (0.7, 0.95, 1.18): hoop(r, 0.012, gloss('#4a3a46', rough=0.1), n=6, m=48).location = (0, 0, 0.085)
        with at((0, 0, 0.09 + jump)): mouse(seat + 0.3, 1.25)
    # the arm and the great golden flower
    tube([c + v3(0.55, -0.35, 0.22), c + v3(1.10, 0.25, 0.42), c + v3(1.42, 0.62, 0.62), c + v3(1.42, 0.70, 0.30)], 0.075, brass, n=10); box(c + v3(0.50, -0.40, 0.19), (0.20, 0.26, 0.20), brass, rot=(0, 0, 0.7), bev=0.04)
    m = c + v3(0.72, -0.55, 3.45 + 0.10 * swell); ax = unit(v3(0.42 + 0.10 * nod, -0.90, 0.10 + 0.13 * nod)); L = 2.55
    tube([c + v3(1.42, 0.62, 0.55), c + v3(1.35, 0.95, 1.6), c + v3(0.55, 1.0, 2.75), m - ax * (L - 0.45) + v3(0, 0, 0.02), m - ax * (L - 0.85)], [0.13, 0.15, 0.19, 0.27, 0.34], brass, n=18, s=8)
    k = 1 + 0.085 * swell; n = 9
    with at(m=basis(m, ax, (0, 0, 1))):
        pet = lambda a, z: 0.055 * np.cos(a * n) * clamp((z + 1.5) / 1.5) ** 2
        P = [(0.28, -L + 0.4), (0.36, -1.75), (0.52, -1.25), (0.82, -0.72), (1.24 * k, -0.28), (1.72 * k, 0.0), (1.84 * k, -0.02)]
        o = lathe(P, gloss('#f2b93e', rough=0.18, coat=0.8), n=108, s=5, wave=pet); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = 0.06
        lathe([(r * 0.965, z + 0.035) for r, z in P[:-1]], gloss('#ffd982', rough=0.22, coat=0.5), n=108, s=5, wave=pet)
        lathe([(0.0, -1.62), (0.34, -1.60), (0.42, -1.40)], gloss('#5a2414'), n=30)
        for i in range(n): a = (i + 0.5) / n * TAU; tube([(cos(a) * r * 0.955, sin(a) * r * 0.955, z + 0.06) for r, z in ((0.44, -1.45), (0.66, -0.98), (0.98, -0.52), (1.42 * k, -0.15), (1.63 * k, 0.0))], [0.03, 0.035, 0.04, 0.045, 0.03], gloss('#d2662c', rough=0.3), n=6, s=3)
        a = np.linspace(0, TAU, 108, endpoint=False); r = 1.84 * k; ring(np.stack([np.cos(a) * r * (1 + pet(a, 0)), np.sin(a) * r * (1 + pet(a, 0)), np.full(108, -0.02)], 1), 0.05, brass, n=8, s=1)


def cabinet():
    w1, w2, dk = wood('#a85c3c', axis=0, rough=0.3, coat=0.4), wood('#92482f', rough=0.3, coat=0.4), wood('#5a2a20')
    x, y, w, d, h = GX, GY + 0.05, 4.3, 2.3, GZ
    with at((x, y, 0)):
        for s in (-1, 1): box((s * (w / 2 - 0.12), 0, h / 2 + 0.1), (0.24, d, h - 0.4), w2, bev=0.05)
        box((0, 0, h - 0.13), (w + 0.36, d + 0.25, 0.26), w1, bev=0.08); box((0, 0, 0.42), (w, d, 0.24), w1, bev=0.05); box((0, 0.98, h / 2), (w - 0.2, 0.1, h - 0.5), dk); box((0.02, 0, h / 2 + 0.1), (0.20, d - 0.1, h - 0.6), w2, bev=0.04)
        for s in (-1, 1):
            for q in (-1, 1): tube([(s * (w / 2 - 0.25), q * 0.85, 0.34), (s * (w / 2 - 0.2), q * 0.9, 0.0)], [0.16, 0.10], w1, n=12)
        # records on the left, a cupboard on the right
        rnd = random.Random(2); cols = ('#f7e9cc', '#d2452f', '#2f8a90', '#f2c14a', '#a04a80', '#5f86c4', '#f7e9cc', '#5f9a5c', '#e58a4a')
        q = -w / 2 + 0.34
        for i in range(11):
            t = rnd.uniform(0.09, 0.17); lean = 0.0 if i < 9 else 0.10 * (i - 8)
            if q + t > -0.12: break
            box((q + t / 2, -0.35 + rnd.uniform(-0.08, 0.08), 0.54 + 1.42), (t, 1.5, 2.75 + rnd.uniform(-0.08, 0.05)), paint(cols[i % 9], rough=0.7), bev=0.015, rot=(0, -lean, 0)); q += t + 0.02
        with at((1.06, -d / 2 + 0.02, 2.35)):
            box((0, 0, 0), (1.80, 0.14, 3.35), w1, bev=0.05); box((0, -0.06, 0), (1.36, 0.10, 2.88), w2, bev=0.06); ball((-0.72, -0.16, 0.1), 0.10, metal('#f0bc4e'), n=14, m=10)
        # the box with the motor in it
        box((0, 0, h + 0.47), (3.35, 2.05, 0.94), wood('#c87848', axis=0, rough=0.25, coat=0.6), bev=0.10); box((0, 0, h + 0.09), (3.6, 2.25, 0.18), w2, bev=0.06)
        for s in (-1, 0, 1): ball((s * 1.0, -1.03, h + 0.52), (0.26, 0.05, 0.16), metal('#f0bc4e'), n=18, m=10)
        tube([(1.68, -0.3, h + 0.5), (2.05, -0.3, h + 0.5), (2.05, -0.3, h + 0.05)], 0.055, metal('#d8d2c8'), n=8, s=3); tube([(2.05, -0.3, h + 0.08), (2.36, -0.3, h + 0.08)], 0.09, wood('#5a2a20'), n=10)


def floorlamp(x, d, y0=33, y1=49):
    p = on(x, d); z0, z1 = W(x, y1, d)[2], W(x, y0, d)[2]; h = z1 - z0; br = metal('#e0b050', rough=0.2)
    with at(p):
        lathe([(0, 0), (0.95, 0), (1.0, 0.08), (0.85, 0.18), (0.25, 0.30), (0.14, 0.5)], br, n=40); tube([(0, 0, 0.3), (0, 0, z1 + 0.1)], 0.085, br, n=12); ball((0, 0, 2.2), 0.17, br, n=16, m=12); ball((0, 0, z1 + 0.2), 0.12, br, n=12, m=10)
        with at((0, 0, z0)):
            pl = lambda a, z: 0.025 * np.sin(a * 24)
            lathe([(1.45, 0.0), (1.38, 0.12), (0.72, h)], shadeglow('#ffd28a', k=1.7, z0=0, z1=h), n=96, s=3, wave=pl); lathe([(0.70, h), (0.05, h + 0.03)], shadeglow('#ffd28a', k=1.4, z0=h - 0.5, z1=h + 0.5), n=40)
            hoop(1.45, 0.05, felt('#d2452f'), n=8); hoop(0.72, 0.05, felt('#d2452f'), n=8).location = (0, 0, h)
            for i in range(44): a = i / 44 * TAU; tube([(cos(a) * 1.45, sin(a) * 1.45, -0.02), (cos(a) * 1.46, sin(a) * 1.46, -0.34)], [0.045, 0.03], felt('#f2b23a'), n=5, s=1)
        bulb((0, 0, z0 + 0.5), '#ffd9a0', 250, 0.45); bulb((0, -1.7, z0 + 0.1), '#ffd9a0', 60, 0.6)


def cat(c, k=1.0, mood='sleep'):
    """Nobody's. Eats in five different flats, sleeps in this one."""
    b, r = felt('#4a3f5e', sheen=0.8), felt('#9788b4', sheen=0.8); up = mood == 'look'
    with at(c, (0, 0, 0.12), k):
        ball((0.1, 0.1, 0.42), (1.10, 0.62, 0.50), b, n=34, m=22); ball((0.75, 0.05, 0.42), (0.58, 0.55, 0.46), b, n=24, m=16)
        if up: tube([(-0.45, 0.0, 0.55), (-0.78, -0.12, 0.95)], [0.42, 0.34], b, n=20)
        with at((-0.86, -0.22, 0.46 + 0.62 * up), (0.02, -0.12, -0.35) if up else (0.12, -0.22, -0.15)):
            ball((0, 0, 0), (0.47, 0.42, 0.40), b, n=28, m=20)
            for s in (-1, 1):
                with at((0.25 * s, 0.02, 0.32), (0, 0.32 * s, 0)): lathe([(0.17, -0.05), (0.13, 0.12), (0.02, 0.30)], b, n=14); ball((0, -0.09, 0.08), (0.07, 0.05, 0.10), felt('#e59aa8'), n=10, m=8)
                if up: ball((0.18 * s, -0.36, 0.04), (0.135, 0.07, 0.135), gloss('#e2f486', rough=0.1, coat=1.0), n=20, m=14); ball((0.17 * s, -0.42, 0.05), (0.055, 0.03, 0.095), gloss('#120c18', rough=0.05, coat=1.0), n=14, m=10)
                else: t = np.linspace(-1.1, 1.1, 8); tube(np.stack([0.18 * s + np.sin(t) * 0.09, 0 * t - 0.415 + 0.02 * np.abs(t), 0.03 - np.cos(t) * 0.06], 1), 0.018, gloss('#120c18'), n=6, s=1)
                for q in (-0.06, 0.02): tube([(0.14 * s, -0.42, -0.12 + q * 0.5), (0.52 * s, -0.46, -0.10 + q * 2)], 0.008, gloss('#fff6ea'), n=4, s=2)
                if mood == 'hide': tube([(0.40 * s, -0.10, -0.38), (0.36 * s, -0.46, -0.14), (0.20 * s, -0.52, 0.06)], [0.13, 0.14, 0.16], b, n=14); ball((0.17 * s, -0.53, 0.09), (0.17, 0.12, 0.16), r, n=18, m=12)
            ball((0, -0.43, -0.08), (0.05, 0.03, 0.035), clay('#f0a0a8'), n=10, m=6)
        tail = [(1.10, 0.0, 0.32), (1.45, -0.2, 0.55), (1.52, -0.25, 1.05), (1.30, -0.25, 1.40)] if mood != 'sleep' else [(1.10, 0.0, 0.32), (0.95, -0.48, 0.16), (0.25, -0.66, 0.12), (-0.45, -0.62, 0.14)]
        tube(tail, [0.17, 0.17, 0.16, 0.10], b, n=14)
        if mood != 'hide':
            for x in (-0.72, -0.40): ball((x, -0.55, 0.13), (0.19, 0.24, 0.12), r, n=16, m=10)


def build():
    shell('gramophone-wall', 'planks', '#b06a44', skirt='#ffe2ae', ceil='#ffe9c4', rep=(1.35, 1.05))
    cabinet(); floorlamp(151, 62)
    c = W(66, 25, BACK); framed(c, 2.15, 2.5, 'gramophone-wedding', '#d9ae5a', fw=0.17, mat='metal', rot=0.03)
    c = W(131.5, 24, BACK); framed(c, 1.75, 1.46, 'gramophone-sea', '#d9ae5a', fw=0.13, mat='metal', rot=-0.05)
    c = W(130, 41.5, BACK); framed(c, 1.20, 1.40, 'gramophone-1961', '#8f4a2e', fw=0.12, rot=0.04)
    # the rug, out of the way, and somebody on it
    p = on(145, 15); y, L = p[1], 5.2; tl = felt('#2f8f92')
    tube([(p[0] - L / 2, y, 0.50), (p[0] + L / 2, y, 0.50)], 0.50, tl, n=30, caps=(0.05, 0.05))
    t = np.linspace(0, 5.2 * PI, 60); tube(np.stack([np.full(60, p[0] - L / 2 - 0.03), y + np.cos(t) * (0.05 + t * 0.0265), 0.50 + np.sin(t) * (0.05 + t * 0.0265)], 1), 0.030, felt('#ffe2ae'), n=6, s=1)
    for x in (p[0] - L / 2 + 0.28, p[0] + L / 2 - 0.3):
        with at((x, y, 0.50)): hoop(0.505, 0.035, felt('#ffe2ae'), axis='x', n=6)
    with at((p[0] - 0.75, y, 0.50)): hoop(0.52, 0.035, yarn('#f7e2b4'), axis='x', n=6)
    # two pairs of slippers, waiting
    for x, d, col, f in ((129.5, 70, '#5f86c4', '#fff3dc'), (137.5, 70, '#f08fa6', '#ffffff')):
        for s in (-1, 1): q = on(x + s * 2.0, d); shoe(q + v3(0, 0.1, 0.36), (0.06 * s, -1, 0), felt(col), sole=felt('#e8d2a8'), s=0.62); ball(q + v3(0, -0.16, 0.52), 0.13, felt(f), n=12, m=8)
    key(1.0, side=-1); spot((-3.5, -15, 10.5), (1.35, 3.6, 4.9), '#ffe6c8', 11500, 34, 1.0, 1.2)


def act(turn=20, rise=0.0, lean=0.0, step=1, dx=0.0, how='waltz', swell=0.0, nod=0.0, seat=0.0, jump=0.0, mood='sleep', **k):
    horn(swell, nod, seat, jump); p = on(145, 15); cat((p[0] + 0.55, p[1] + 0.05, 0.93), 0.92, mood)
    with at(on(CX + dx, D), (0, lean, 0)):
        if how == 'waltz': waltz(turn, rise, lean, step, **k)
        elif how == 'dip': dip()
        elif how == 'kiss': dip(True)
        elif how == 'twirl': twirl()


LAYERS = {
    # round and round: down on the beat, up on the toes after it
    'pair': [dict(turn=a, rise=0.24 if i % 2 else -0.10, lean=(0.05, 0.0, -0.05, 0.0)[i % 4], step=1 if i % 4 < 2 else -1, dx=(-3, 0, 3, 0)[i % 4]) for i, a in enumerate((335, 0, 45, 70, 155, 180, 225, 250))]
    + [dict(turn=20, rise=1.05, lean=0.06, step=-1, him=dict(mouth='o', gape=0.5, brow=(-0.2, 0.2)), her=dict(mouth='laugh', gape=0.9, brow=(-0.3, 0.16))),
       dict(how='twirl', dx=-4), dict(how='dip', dx=-9, mood='look'), dict(how='kiss', dx=-9, mood='hide')],
    'horn': [dict(swell=1.0, nod=0.6, seat=PI / 2), dict(swell=0.0, nod=-0.5, seat=PI), dict(swell=1.0, nod=0.3, seat=-PI / 2), dict(swell=1.3, nod=1.6, seat=0.2, jump=0.55)],
}
