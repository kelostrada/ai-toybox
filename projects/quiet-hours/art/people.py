"""Heads, hands, hair and clothes.

A head is built round a ball one unit in radius: the face looks along -Y, up is +Z,
and +X is on our right. Turn it with rot = (nod, tilt, turn): nod > 0 looks down,
tilt > 0 leans to our right, turn > 0 looks to our right.
"""
from kit import *

LINE = '#3a1a1e'


class Skull:
    def __init__(self, jaw=0.16, cheek=0.05, long=1.02, brow=0.0, chin=0.0):
        self.k = (jaw, cheek, long, brow, chin)

    def width(self, z):
        jaw, cheek, long, _, _ = self.k
        low, hi = np.clip(-z, 0, 1), np.clip(z, 0, 1)
        return 0.94 * (1 + cheek * np.exp(-((z + 0.28) / 0.34) ** 2)) * (1 - jaw * low ** 1.7) * (1 - 0.05 * hi ** 2)

    def deep(self, z):
        low = np.clip(-z, 0, 1)
        return 0.95 * (1 - 0.10 * low ** 2)

    def warp(self, V):
        x, y, z = V[:, 0], V[:, 1], V[:, 2]
        out = np.stack([x * self.width(z), y * self.deep(z), z * self.k[2]], 1)
        if self.k[4]:
            f = np.exp(-((z + 0.82) / 0.25) ** 2 - (x / 0.35) ** 2) * (y < 0)
            out[:, 1] -= self.k[4] * f; out[:, 2] -= self.k[4] * 0.4 * f
        return out

    def pt(self, d, up=0.0):
        """Where the scalp is in direction d."""
        d = np.atleast_2d(np.asarray(d, float)); d = d / np.linalg.norm(d, axis=1)[:, None]
        return self.warp(d) * (1 + (up if not hasattr(up, '__len__') else np.asarray(up)[:, None]))

    def y(self, x, z):
        """How far forward the face is at (x, z)."""
        zz = np.clip(np.asarray(z, float) / self.k[2], -0.98, 0.98); xx = np.asarray(x, float) / self.width(zz)
        return -self.deep(zz) * np.sqrt(np.clip(1 - xx ** 2 - zz ** 2, 0.02, 1))

    def on(self, x, z, up=0.0):
        y = float(self.y(x, z)); return v3(x, y - up, z)


def polar(p, a):
    """p degrees from the top of the head, a radians round from the face towards our right."""
    p = rad(p); return v3(sin(p) * sin(a), -sin(p) * cos(a), cos(p))


def hairline(a, hl):
    front, temple, side, back = hl
    return float(np.interp(abs(a), [0, rad(38), rad(72), rad(98), rad(135), PI], [front, front + 2, temple, side, (side + back) / 2 + 4, back]))


def slerp(a, b, t):
    a, b = unit(a), unit(b); w = math.acos(clamp(float(np.dot(a, b)), -1, 1))
    if w < 1e-4: return a
    return (sin((1 - t) * w) * a + sin(t * w) * b) / sin(w)


def scalp(sk, mat, hl, crown, up=0.03, n=48, m=14):
    f = lambda u, v: sk.pt(slerp(crown, polar(hairline((u * TAU + PI) % TAU - PI, hl), u * TAU), 0.02 + 0.98 * v), up)[0]
    return sheet(f, n, m, mat, closed=True)


def comb(sk, col, hl=(50, 60, 92, 128), crown=(0.0, 0.25, 1.0), n=56, r=0.085, lift=0.07, long=0.0, flick=0.1, free=62, mat=None, seed=1, rough=0.03, wave=0.0):
    """Hair combed from the crown down to the hairline, in strands thick enough to count."""
    rnd = random.Random(seed); mat = mat or yarn(col); crown = v3(*crown)
    scalp(sk, mat, hl, crown)
    for i in range(n):
        a = ((i + 0.5) / n * TAU + PI) % TAU - PI; H = polar(hairline(a, hl) + rnd.uniform(-3, 3), a)
        ts = np.linspace(0.04, 1, 7)
        D = np.array([slerp(crown, H, t) for t in ts]); up = lift * np.sin(np.clip(ts, 0, 1) * PI * 0.8) + 0.035 + rnd.uniform(0, rough)
        P = list(sk.pt(D, up))
        if long and abs(a) > rad(free):
            q = P[-1]; o = unit(v3(q[0], q[1], 0))
            for k in (0.33, 0.66, 1.0):
                w = wave * sin(k * 7 + i)
                P.append(v3(q[0] * (1 + 0.10 * k) + w, q[1] * (1 + 0.06 * k), q[2] - long * k) + o * flick * k * k * rnd.uniform(0.6, 1.2))
        tube(P, [r * 0.55, r, r * 1.05, r, r * 0.95, r * 0.45] if not long else [r * 0.55, r, r, r, r, r, r * 0.5], mat, n=7, s=3)


def curls(sk, col, hl=(48, 62, 96, 126), n=110, r=0.17, up=0.10, seed=2, mat=None, puff=0.0, thick=0.4):
    """Every curl is a small loop of wool."""
    rnd = random.Random(seed); mat = mat or yarn(col, twist=4)
    scalp(sk, mat, hl, v3(0, 0.1, 1), up=0.03 + puff * 0.8)
    N = int(n * 1.9)
    for i in range(N):
        z = 1 - 2 * (i + 0.5) / N; a = (i * 2.399963) % TAU; a = (a + PI) % TAU - PI; p = math.degrees(math.acos(z))
        if p > hairline(a, hl): continue
        d = polar(p, a); c = sk.pt(d, up + puff + rnd.uniform(-0.03, 0.05))[0]
        with at(c, (rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0, 6))):
            ax = rnd.uniform(0, 1); R = r * rnd.uniform(0.75, 1.15)
            t = np.linspace(0, TAU * 1.35, 12); tube(np.stack([np.cos(t) * R, np.sin(t) * R, t * r * 0.13 * (1 + ax)], 1), r * thick, mat, n=6, s=1)


def bun(sk, col, c=(0, 0.35, 1.12), r=0.42, mat=None, seed=3):
    mat = mat or yarn(col)
    ball(c, r * 0.9, mat, n=20, m=12)
    with at(c, (0.5, 0, 0)):
        for i in range(9):
            t = np.linspace(-1.35, 1.35, 9); a = i / 9 * TAU
            tube(np.stack([np.cos(t) * np.cos(a + t * 0.9) * r, np.cos(t) * np.sin(a + t * 0.9) * r, np.sin(t) * r], 1), 0.075, mat, n=6, s=2)


def tufts(sk, col, r=0.24, n=9, mat=None, seed=4, lo=-0.05, back=True):
    """What is left over the ears."""
    rnd = random.Random(seed); mat = mat or yarn(col)
    for s in (-1, 1):
        for i in range(n):
            a = rad(lerp(68, 150 if back else 110, i / (n - 1))) * s; p = rnd.uniform(78, 98); q = sk.pt(polar(p, a), 0.02)[0]
            o = unit(v3(q[0], q[1], 0)); tube([q, q + o * r * 0.6 + v3(0, 0, 0.10), q + o * r * rnd.uniform(0.9, 1.4) + v3(0, 0.05, rnd.uniform(-0.06, 0.14))], [0.10, 0.09, 0.025], mat, n=7, s=3)


def moustache(sk, col, w=0.52, drop=0.10, z=-0.27, r=0.075, mat=None, curl=0.0, n=4):
    mat = mat or yarn(col)
    for s in (-1, 1):
        for i in range(n):
            q = i / max(1, n - 1); ww = w * (1 - 0.22 * q)
            P = [sk.on(0.02 * s, z + 0.03 - 0.05 * q, 0.09), sk.on(s * ww * 0.45, z - 0.01 - drop * 0.45 - 0.05 * q, 0.10), sk.on(s * ww, z - drop - 0.05 * q + curl, 0.05 + curl * 0.6)]
            tube(P, [r * 0.8, r * 1.1, r * 0.25], mat, n=7, s=4)


def beard(sk, col, length=0.45, n=30, r=0.09, mat=None, seed=5, top=97, inner=True, spread=88):
    rnd = random.Random(seed); mat = mat or yarn(col)
    for row, (p0, k, m) in enumerate(((top, 1.0, n), (112, 0.95, int(n * 0.6)), (122, 0.85, int(n * 0.4)))):
        for i in range(m):
            a = rad(lerp(-spread, spread, (i + 0.5) / m)) * (1 - 0.18 * row)
            pp = p0 + (30 * math.exp(-(a / rad(20)) ** 2) if inner else 0) * (1 if row == 0 else 0.35)
            q = sk.pt(polar(pp, a), 0.02)[0]; f = 1 - 0.45 * (abs(a) / rad(spread)) ** 2; L = length * k * f * rnd.uniform(0.85, 1.12)
            P = [q, sk.pt(polar(min(152, pp + 20), a), 0.09)[0], v3(q[0] * 0.78, q[1] * 1.02 - 0.03, min(q[2] - 0.2, -0.85) - L)]
            tube(P, [r, r * 1.05, r * 0.35], mat, n=7, s=4)


def skin(sk, hex, blush=0.5, nose=0.35, shadow=None, sh=0.35, freckles=0, bald=0.0):
    base, pink = np.array(lin(hex)), np.array(lin(mix(hex, '#e0433a', 0.62)))
    if shadow: sc = np.array(lin(shadow))

    def f(V):
        x, y, z = V[:, 0], V[:, 1], V[:, 2]
        c = np.tile(base, (len(V), 1))
        g = blush * (np.exp(-((np.abs(x) - 0.52) / 0.21) ** 2 - ((z + 0.26) / 0.18) ** 2)) * (y < 0.1)
        g = g + nose * np.exp(-(x / 0.22) ** 2 - ((z + 0.08) / 0.2) ** 2) * (y < 0) + 0.25 * blush * np.exp(-(x / 0.3) ** 2 - ((z + 0.85) / 0.25) ** 2)
        g = np.clip(g, 0, 0.9)[:, None]; c = c * (1 - g) + pink * g
        if shadow:
            s = sh * np.clip((-(z + 0.18 + 0.25 * np.abs(x))) / 0.14, 0, 1)[:, None] * (y < 0.45)[:, None]; c = c * (1 - s) + sc * s
        return c
    return f


def head(c, r, hexs, rot=(0, 0, 0), sk=None, eyes='closed', look=(0, 0), lid=52, size=0.2, gap=0.31, ez=0.10, brow=None, browc=None, browr=0.05, mouth='smile', mw=0.30, mz=-0.46, gape=0.6, nose=0.19, nz=-0.10,
         ears=True, blush=0.5, shadow=None, neck=None, hair=None, extra=None, lash=False, iris=None, lips=None, teeth=True, nosec=None):
    """Returns the matrix of the head, so that hats know where to go."""
    sk = sk or Skull(); flesh = clay(hexs, painted=True, scale=0.9); plain = clay(hexs, scale=0.9)
    ink = clay(LINE, rough=0.4, sss=0.0, lumps=0.3)
    with at(c, rot, r) as M:
        full = at.stack[-1].copy()
        ball((0, 0, 0), 1, flesh, n=64, m=44, warp=sk.warp, paint=skin(sk, hexs, blush=blush, shadow=shadow))
        if ears:
            for s in (-1, 1):
                ex = float(sk.width(-0.05)) * s
                ball((ex * 1.0, 0.10, -0.06), (0.12, 0.19, 0.25), clay(mix(hexs, '#d85a4a', 0.18), scale=0.9), rot=(0, 0.12 * s, 0.35 * s), n=20, m=14)
                ball((ex * 1.075, 0.045, -0.05), (0.06, 0.11, 0.16), clay(mix(hexs, '#a83a30', 0.42), scale=0.9), rot=(0, 0.12 * s, 0.35 * s), n=16, m=10)
        nr = nose if hasattr(nose, '__len__') else (nose, nose * 1.15, nose * 0.95)
        ny = float(sk.y(0, nz)); ball((0, ny - nr[1] * 0.45, nz), nr, clay(nosec or mix(hexs, '#e0433a', 0.24), scale=0.9), n=24, m=16)
        # eyes
        for s in (-1, 1):
            x = gap * s; y = float(sk.y(x, ez)); kind = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]
            turn = math.atan2(x, 1.55)
            with at((x, y + size * 0.42, ez), (0, 0, turn)):
                R = size
                if kind in ('open', 'wide', 'half', 'cross'):
                    al = {'open': lid, 'wide': 12, 'half': 98, 'cross': 74}[kind]
                    ball((0, 0, 0), R, gloss('#fbf6ec', rough=0.12, coat=0.8), n=28, m=20)
                    d = unit(v3(look[0] * 0.62 - sin(turn) * 0.75, -1, look[1] * 0.55))
                    B = basis(d * R * 0.70, d)
                    if iris:
                        with at(m=B): ball((0, 0, 0.02), (R * 0.60, R * 0.60, R * 0.36), gloss(iris, rough=0.15, coat=0.8), n=24, m=14)
                    with at(m=basis(d * R * (0.80 if iris else 0.72), d)): ball((0, 0, 0.02), (R * (0.36 if iris else 0.50), R * (0.36 if iris else 0.50), R * 0.33), gloss('#140c12', rough=0.05, coat=1.0), n=24, m=14)
                    ball(d * R * 0.99 + v3(-R * 0.20, -R * 0.03, R * 0.24), R * 0.115, lampglow('#ffffff', 2.2), n=10, m=8)
                    th = rad(al - 90); q = np.linspace(0, PI / 2, 12)
                    with at((0, 0, 0), (th, (0.35 * s if kind == 'cross' else 0), 0)): lathe([(cos(u) * R * 1.10, sin(u) * R * 1.10) for u in q], clay(mix(hexs, '#7a2a30', 0.16), scale=0.9), n=32)
                    if lash:
                        with at((0, 0, 0), (th, 0, 0)):
                            t = np.linspace(rad(205), rad(335), 11); tube(np.stack([np.cos(t) * R * 1.12, np.sin(t) * R * 1.12, 0 * t], 1), R * 0.10, ink, n=8, s=1)
                else:
                    ball((0, 0, 0), (R * 1.06, R * 1.02, R * 0.98), clay(mix(hexs, '#9a3a38', 0.13), scale=0.9), n=28, m=18)
                    t = np.linspace(-1.05, 1.05, 11)
                    if kind == 'closed': b = 0.30; P = np.stack([np.sin(t) * R * 1.10, -np.cos(t) * cos(b) * R * 1.10, -np.cos(t) * sin(b) * R * 1.15 + 0.02], 1)
                    elif kind == 'happy': b = 0.36; P = np.stack([np.sin(t) * R * 1.12, -np.cos(t) * cos(b) * R * 1.12, np.cos(t) * sin(b) * R * 1.5 - R * 0.32], 1)
                    else: P = np.stack([np.sin(t) * R * 1.10, -np.cos(t) * R * 1.12, 0 * t - 0.02], 1)
                    tube(P, [R * 0.07, R * 0.15, R * 0.17, R * 0.15, R * 0.07], ink, n=8, s=1)
                    if lash and kind == 'closed':
                        for u in (-0.85, -0.45, 0.45, 0.85) if False else (0.55 * s, 0.9 * s):
                            p = v3(sin(u) * R * 1.1, -cos(u) * cos(b) * R * 1.1, -cos(u) * sin(b) * R * 1.15 + 0.02); tube([p, p + v3(sin(u) * 0.09, -0.05, -0.04)], [R * 0.09, R * 0.03], ink, n=6, s=2)
        if brow is not None:
            tl, up = brow if hasattr(brow, '__len__') else (brow, 0.0)
            bm = yarn(browc or LINE, twist=9)
            for s in (-1, 1):
                x0, z0 = gap * s, ez + 0.34 + up
                P = [sk.on(x0 - 0.21 * s, z0 - 0.02 + tl * 0.16 * -1, 0.045), sk.on(x0, z0 + 0.035, 0.06), sk.on(x0 + 0.23 * s, z0 - 0.03 + tl * 0.16, 0.035)]
                tube(P, [browr * 0.75, browr * 1.15, browr * 0.5], bm, n=8, s=5)
        # mouth
        wd = lambda x, z, up=0.0: sk.on(x, z, up)
        lipm = clay(lips or mix(hexs, '#a02a30', 0.5), rough=0.4, scale=0.9)
        if mouth in ('smile', 'grin', 'frown', 'flat', 'smirk'):
            bend = {'smile': 0.13, 'grin': 0.2, 'frown': -0.12, 'flat': 0.0, 'smirk': 0.08}[mouth]
            t = np.linspace(-1, 1, 11); P = [wd(q * mw + (0.05 if mouth == 'smirk' else 0), mz + bend * q * q + (0.06 * q if mouth == 'smirk' else 0), 0.012) for q in t]
            tube(P, [0.022, 0.036, 0.042, 0.036, 0.022], ink, n=8, s=1)
            if lips: tube([wd(q * mw * 0.62, mz - 0.055 + bend * q * q * 0.6, 0.02) for q in t], [0.02, 0.05, 0.065, 0.05, 0.02], lipm, n=8, s=1)
        elif mouth in ('o', 'sing', 'laugh'):
            if mouth == 'laugh': w, h, sh = mw, 0.24 * gape + 0.08, 0.75
            else: w, h, sh = (0.13 + 0.09 * gape), (0.10 + 0.20 * gape), 0.0
            def lip(a, k=1.0, up=0.0):
                X, Z = cos(a) * w * k, sin(a) * h * k
                if mouth == 'laugh': Z = Z * (0.35 if Z > 0 else 1.0) + 0.10 * (X / w) ** 2
                return wd(X, mz + Z, up)
            f = lambda u, v: lip(u * TAU, 0.02 + 0.98 * v, 0.016)
            sheet(f, 28, 7, clay('#4a0d16', rough=0.35, sss=0, lumps=0.2), closed=True)
            ball(lip(-PI / 2, 0.55, 0.012), (w * 0.62, 0.05, h * 0.40), clay('#e0626a', rough=0.35), n=18, m=12)
            if teeth and mouth == 'laugh': tube([wd(q * w * 0.72, mz + h * 0.22 + 0.10 * (q * 0.72) ** 2, 0.022) for q in np.linspace(-1, 1, 9)], [0.03, 0.05, 0.05, 0.03], gloss('#fff8ec', rough=0.2), n=8, s=1, flat=(1, 0.6), side=(0, 0, 1))
            ring([lip(a, 1.0, 0.012) for a in np.linspace(0, TAU, 22, endpoint=False)], 0.042, lipm, n=8, s=2)
        if neck: tube([(0, 0.08, -0.7), (0, 0.16, -1.0 - neck)], [0.44, 0.47], plain, n=22, s=3)
        if hair: hair(sk)
        if extra: extra(sk)
    return full


# ---------- hats and spectacles, inside a head ----------

def pompom(c, r, hex, n=150, seed=6):
    rnd = random.Random(seed); m = felt(hex)
    ball(c, r * 0.62, m, n=14, m=10)
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; s = sqrt(1 - z * z); d = v3(s * cos(a), s * sin(a), z)
        tube([v3(*c) + d * r * 0.3, v3(*c) + d * r * rnd.uniform(0.88, 1.08)], [r * 0.11, r * 0.085], m, n=5, s=2)


def beanie(sk, hex, trim=None, pom=None, tip=0.12, up=0.0, deep=60, slouch=0.0, stripe=None, n1=40, back=0.22):
    k = knit(hex, trim if stripe else None, n1=n1, n2=9, stripe=stripe, rib=False)
    with at((0, 0.03, 0.02 + up), (-back, 0, 0)):
        q = np.linspace(rad(90 - deep) * 0 + rad(8), PI / 2, 12)
        lathe([(cos(u) * 1.09, sin(u) * (1.12 + tip)) for u in q[:-1]] + [(0.02, 1.12 + tip)], k, n=48, wave=(lambda a, z: slouch * np.sin(a + 0.5) * z) if slouch else None)
        with at((0, 0, 0.13)): lathe([(1.08, -0.13), (1.17, -0.12), (1.20, 0.0), (1.17, 0.13), (1.08, 0.14)], knit(trim or hex, n1=44, n2=9, rib=True), n=60, s=3)
        if pom: pompom((0, 0, 1.12 + tip + 0.2), 0.27, pom)


def specs(sk, hex='#2a1a1a', r=0.235, gap=0.31, z=0.09, wire=0.03, tint=None, y=0.16):
    m = gloss(hex, rough=0.2) if hex[0] == '#' else hex
    for s in (-1, 1):
        c = sk.on(gap * s, z, y)
        with at(c, (0, 0, math.atan2(gap * s, 1.9))):
            hoop(r, wire, m, axis='y', n=8)
            if tint: ball((0, 0, 0), (r, 0.012, r), glass(tint, rough=0.0, ior=1.05), n=28, m=10)
        e = v3(float(sk.width(0.0)) * s * 1.0, 0.02, z + 0.03); tube([c + v3(r * 0.98 * s, 0, 0.02), (c + e) / 2 + v3(0.05 * s, 0, 0.02), e], wire * 0.9, m, n=6, s=3)
    a, b = sk.on(-gap + r, z, y - 0.0), sk.on(gap - r, z, y); a[0], b[0] = -gap + r, gap - r; tube([a, (a + b) / 2 + v3(0, -0.02, 0.05), b], wire * 1.05, m, n=6, s=4)


def cone_cap(sk, hex, trim='#fff6ea', to=(1.25, 0.3, 0.35), pom=True, stripe=None, hex2=None):
    """A nightcap that has given up."""
    m = felt(hex) if not stripe else knit(hex, hex2, n1=40, n2=8, stripe=stripe)
    P = [(0, 0.05, 0.22), (0, 0.10, 0.82), (to[0] * 0.30, 0.18, 1.22), (to[0] * 0.75, 0.25, 1.02), to]
    tube(P, [1.07, 0.88, 0.52, 0.30, 0.13], m, n=30, s=6, caps=(0, 1))
    with at((0, 0.04, 0.30), (-0.20, 0, 0)): lathe([(1.04, -0.15), (1.15, -0.14), (1.20, 0.0), (1.15, 0.14), (1.04, 0.15)], felt(trim), n=48, s=3)
    if pom: pompom(v3(*to) + v3(0.10, 0, -0.12), 0.22, trim)


# ---------- bodies ----------

class Trunk:
    """A body: rings of radius R up the spine P. Angle 0 is the front, v runs 0..1 from bottom to top."""

    def __init__(self, P, R, mat, flat=(1.0, 0.76), side=(1, 0, 0), n=40, s=6, caps=(1, 1), sq=0.0, **k):
        P = np.asarray(P, float); R = np.asarray(R, float)
        Q = spline(np.c_[P, R], s); self.C, self.R = Q[:, :3], np.maximum(Q[:, 3], 1e-3)
        self.T, self.A, self.B = frames(self.C, side); self.flat, self.sq = flat, sq
        self.L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.C, axis=0), axis=1))]
        a = np.arange(n) / n * TAU; rings, vs = [], []
        f = min(flat)
        if caps[0]:
            for q in (80, 58, 36, 16): rings.append(self.ringat(0, a, cos(rad(q))) - self.T[0] * self.R[0] * f * sin(rad(q)) * caps[0]); vs.append(-self.R[0] * f * sin(rad(q)))
        for i in range(len(self.C)): rings.append(self.ringat(i, a)); vs.append(self.L[i])
        if caps[1]:
            for q in (16, 36, 58, 80): rings.append(self.ringat(-1, a, cos(rad(q))) + self.T[-1] * self.R[-1] * f * sin(rad(q)) * caps[1]); vs.append(self.L[-1] + self.R[-1] * f * sin(rad(q)))
        self.o = loft(rings, mat, vs=vs, **k)

    def ringat(self, i, a, k=1.0, up=0.0):
        a = np.atleast_1d(a); c, s = np.sin(a), np.cos(a)
        if self.sq:
            m = (np.abs(c) ** (2 + self.sq) + np.abs(s) ** (2 + self.sq)) ** (-1 / (2 + self.sq)); c, s = c * m, s * m
        r = self.R[i] * k
        return self.C[i] + np.outer(c * (r * self.flat[0] + up), self.A[i]) - np.outer(s * (r * self.flat[1] + up), self.B[i])

    def pt(self, a, v, up=0.0):
        x = clamp(v) * (len(self.C) - 1); i = min(int(x), len(self.C) - 2); f = x - i
        return lerp(self.ringat(i, a, up=up)[0], self.ringat(i + 1, a, up=up)[0], f)

    def out(self, a, v):
        return unit(self.pt(a, v, 0.3) - self.pt(a, v, 0.0))

    def patch(self, a0, a1, v0, v1, mat, up=0.035, thick=0.05, nu=16, nv=14, edge=None, **k):
        """A piece of cloth lying on the body. Angles in degrees; edge(u, v) may move them."""
        def f(u, v):
            a, w = lerp(a0, a1, u), lerp(v0, v1, v)
            if edge: a, w = edge(u, v, a, w)
            return self.pt(rad(a), w, up)
        return sheet(f, nu, nv, mat, thick=thick, **k)

    def button(self, a, v, r, mat, up=0.05):
        a = rad(a); p = self.pt(a, v, up)
        with at(m=basis(p, self.out(a, v))):
            lathe([(0.0, 0.0), (r, 0.0), (r * 1.05, r * 0.3), (r * 0.8, r * 0.42), (0.0, r * 0.30)], mat, n=16)

    def line(self, pts, r, mat, up=0.03, **k):
        return tube([self.pt(rad(a), v, up) for a, v in pts], r, mat, n=8, **k)


def bend(a, b, l1, l2, hint):
    """Where the elbow goes."""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; D = np.linalg.norm(d); D2 = min(D, (l1 + l2) * 0.995)
    if D > D2: b = a + d / D * D2; d = b - a; D = D2
    k = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = sqrt(max(0, l1 * l1 - k * k)); u = d / D
    w = np.asarray(hint, float); w = w - u * np.dot(w, u); return a + u * k + unit(w) * h, b


def hand(o, d, palm, s, mat, curl=0.4, side=1, spread=1.0, thumb=0.5, fingers=4):
    """Wrist at o, fingers along d, palm facing `palm`. curl 0 is flat, 1 a fist; or one number per finger. side says where the thumb is."""
    cu = [curl] * 4 if not hasattr(curl, '__len__') else curl
    with at(m=basis(o, d, -np.asarray(palm, float))):
        with at(k=s):
            ball((0, 0, 0.40), (0.42, 0.21, 0.47), mat, n=20, m=14)
            for i in range(fingers):
                f = (i - (fingers - 1) / 2) * (0.205 if fingers == 4 else 0.27); q, c = v3(f, 0, 0.74 - 0.10 * abs(f)), cu[i] * rad(78); a = 0.0; P = [q]
                L = (0.34, 0.25, 0.20) if fingers == 4 else (0.32, 0.24, 0.18)
                for k in L:
                    a += c * (0.72 if k == L[0] else 1.0); P.append(P[-1] + v3(f * 0.35 * spread, -sin(a), cos(a)) * k)
                w = 0.118 if fingers == 4 else 0.145
                tube(P, [w, w * 1.02, w * 0.95, w * 0.80], mat, n=10, s=3)
            t = v3(0.30 * side, -0.02, 0.18); e = v3(0.62 * side, -0.22 - 0.25 * thumb, 0.52); g = v3((0.62 - 0.32 * thumb) * side, -0.34 - 0.30 * thumb, 0.86 - 0.05 * thumb)
            tube([t, e, g], [0.15, 0.135, 0.10], mat, n=10, s=4)


def arm(a, b, hint, mat, skinhex, l=(1.75, 1.65), r=(0.50, 0.44, 0.36), d=None, palm=(0, 0, -1), s=0.5, curl=0.45, side=1, cuff=None, bare=None, thumb=0.5, wrist=None, spread=1.0, fingers=4, hands=True):
    """Shoulder a to wrist b. `bare` 0..1 is where the sleeve stops."""
    e, b = bend(a, b, l[0], l[1], hint); a = np.asarray(a, float); fl = clay(skinhex, scale=0.9)
    P = [a, lerp(a, e, 0.55), lerp(a, e, 0.94) + (lerp(e, b, 0.06) - e) * 0.5, lerp(e, b, 0.45), b]
    if bare is None:
        tube(P, [r[0], r[0] * 0.95, r[1], lerp(r[1], r[2], 0.55), r[2]], mat, n=22, s=6)
    else:
        S = spline(np.c_[np.array(P), [r[0], r[0] * 0.95, r[1], lerp(r[1], r[2], 0.55), r[2]]], 8); k = max(2, int(len(S) * bare))
        tube(S[max(0, k - 3):, :3], S[max(0, k - 3):, 3] * 0.80, fl, n=20, raw=True)
        tube(S[:k, :3], S[:k, 3] * np.linspace(1, 1.05, k), mat, n=22, raw=True, caps=(1, 0.25))
    u = unit(b - e) if wrist is None else unit(wrist)
    if cuff is not None and bare is None:
        with at(m=basis(b - u * 0.12, u)): lathe([(r[2] * 0.7, -0.16), (r[2] * 1.12, -0.15), (r[2] * 1.20, 0.0), (r[2] * 1.12, 0.15), (r[2] * 0.7, 0.16)], cuff, n=28, s=3)
    if hands: hand(b + u * 0.04, u if d is None else unit(d), palm, s, fl, curl=curl, side=side, thumb=thumb, spread=spread, fingers=fingers)
    return e, b


def shoe(o, toe, mat, sole=None, s=1.0, up=(0, 0, 1), sock=None, slipper=False):
    """Heel under the ankle at o, pointing along toe."""
    M = basis(o, up, toe)   # +Y is forward
    with at(m=M):
        with at(k=s):
            def w(V):
                V = V.copy(); f = np.clip((V[:, 1] + 1) / 2, 0, 1)
                V[:, 0] *= 0.82 + 0.26 * np.sin(np.clip(f * 1.15, 0, 1) * PI) ** 0.8
                top = V[:, 2] > 0; V[top, 2] *= (1.35 - 0.75 * f[top]); V[:, 2] = np.maximum(V[:, 2], -0.55); return V
            ball((0, 0.42, 0.02), (0.40, 0.86, 0.40), mat, n=30, m=20, warp=w)
            if sole is not None:
                def w2(V):
                    V = w(V); V[:, 2] = np.clip(V[:, 2], -0.55, -0.32); return V
                ball((0, 0.42, 0.0), (0.44, 0.91, 0.42), sole, n=30, m=16, warp=w2)
            if sock is not None: tube([(0, 0.02, 0.1), (0, 0, 0.7)], [0.30, 0.29], sock, n=18, s=3)


def leg(a, b, hint, mat, shoem, l=(2.0, 2.0), r=(0.62, 0.55, 0.46), toe=(0, -1, 0), sole=None, s=0.92, sock=None, up=(0, 0, 1), short=0.0, slipper=False):
    """Hip a to ankle b."""
    e, b = bend(a, b, l[0], l[1], hint); a = np.asarray(a, float)
    if sock is not None: tube([lerp(e, b, 0.7), b], [r[2] * 0.62, r[2] * 0.6], sock, n=16, s=4)
    b2 = lerp(e, b, 1 - 0.10 - short)
    tube([a, lerp(a, e, 0.6), lerp(a, e, 0.95) + (lerp(e, b, 0.05) - e) * 0.5, lerp(e, b2, 0.5), b2], [r[0], r[0] * 0.97, r[1], lerp(r[1], r[2], 0.6), r[2]], mat, n=24, s=6, caps=(1, 0.2))
    shoe(b - unit(np.asarray(up, float)) * 0.02, toe, shoem, sole, s, up=up, slipper=slipper)
    return e, b


def collar(c, r, mat, rot=(0, 0, 0), h=0.22):
    with at(c, rot): lathe([(r * 0.85, -h), (r * 1.08, -h * 0.8), (r * 1.14, 0), (r * 1.05, h * 0.8), (r * 0.86, h)], mat, n=36, s=3)


def pointy_collar(c, r, mat, rot=(0, 0, 0), drop=0.55, thick=0.05):
    """Shirt points."""
    with at(c, rot):
        lathe([(r * 0.98, -0.02), (r * 1.10, 0.10), (r * 1.02, 0.30), (r * 0.94, 0.28)], mat, n=36, s=2)
        for s in (-1, 1):
            P = [(0.03 * s, 0.16), (r * 0.95 * s, 0.24), (r * 0.98 * s, -0.05), (r * 0.55 * s, -drop * 0.9)]
            f = lambda u, v, s=s: v3(lerp(lerp(P[0][0], P[1][0], u), lerp(P[3][0], P[2][0], u), v), -sqrt(max(0.02, (r * 1.16) ** 2 - lerp(lerp(P[0][0], P[1][0], u), lerp(P[3][0], P[2][0], u), v) ** 2)) - 0.05 - 0.10 * v, lerp(lerp(P[0][1], P[1][1], u), lerp(P[3][1], P[2][1], u), v))
            sheet(f, 8, 8, mat, thick=thick)
