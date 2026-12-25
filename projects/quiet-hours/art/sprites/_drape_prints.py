"""The cloths of package J, printed by hand.   python3 sprites/_drape_prints.py [name...]   ->  tex/drape-<name>.png

A cloth that hangs in folds is printed as wide as it really is: column k of the print (one fold, HANG[..]['unit'] picture units wide)
lies on ridge k of the curtain, counted from the left piece on into the right one. One fold of margin on either side,
and from y = -5 to 130. So every window has its own cloth and there can be one odd thing in it for somebody to find.
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from _cloth import HANG
ART = os.path.dirname(HERE); TEX = os.path.join(ART, 'tex')
PPU, SS, TOP, DROP, PAD = 8, 2, -5, 135, 1
TAU, PI_, sin, cos = math.tau, math.pi, math.sin, math.cos
FONT = lambda s, n='SofiaSansCondensed-Bold.ttf': ImageFont.truetype(os.path.join(ART, 'fonts', n), int(round(s)))
ALL = {}


def job(f): ALL[f.__name__] = f; return f


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(h, str) else tuple(h)
def mix(a, b, t): return tuple(int(round(p + (q - p) * t)) for p, q in zip(rgb(a), rgb(b)))


def smoothed(P, s=6, closed=True):
    P = np.asarray(P, float); n = len(P); out = []
    for i in range(n if closed else n - 1):
        p1, p2 = P[i], P[(i + 1) % n]; p0 = P[i - 1] if (i or closed) else 2 * p1 - p2; p3 = P[(i + 2) % n] if (i + 2 < n or closed) else 2 * p2 - p1
        for t in np.linspace(0, 1, s, endpoint=False): out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed: out.append(P[-1])
    return np.array(out)


class Cloth:
    """A piece of cloth, w by h picture units, and inks to print on it. Colours go on through a stencil, a little patchy, as from a block."""
    def __init__(s, w, h, ground, seed=1, ppu=PPU, y0=0.0, alpha=False):
        s.k = ppu * SS; s.w, s.h, s.y0 = w, h, y0; s.size = (int(round(w * ppu)) * SS, int(round(h * ppu)) * SS); s.rnd = random.Random(seed); s.np = np.random.RandomState(seed)
        s.im = Image.new('RGBA' if alpha else 'RGB', s.size, rgb(ground) + ((0,) if alpha else ())); s.alpha = alpha; s.noise = s.field(1.6, 0.5); s.M = s.d = None

    def field(s, scale, fine=0.4):
        """Soft clouds, 0..255."""
        out = None
        for q, a in ((scale, 1.0), (scale * 4, fine)):
            m = Image.fromarray((s.np.random_sample((max(2, int(s.h * q / 4)), max(2, int(s.w * q / 4)))) * 255).astype('uint8')).resize((s.size[0] // 4, s.size[1] // 4), Image.BICUBIC); f = np.asarray(m, float) * a; out = f if out is None else out + f
        out = (out - out.min()) / (out.max() - out.min()) * 255; return Image.fromarray(out.astype('uint8')).resize(s.size, Image.BILINEAR)

    def stencil(s): s.M = Image.new('L', s.size, 0); s.d = ImageDraw.Draw(s.M); return s

    def ink(s, col, k=1.0, patch=0.16, soft=0.05):
        """Print the stencil in this colour and start a new one."""
        m = s.M
        if soft: m = m.filter(ImageFilter.GaussianBlur(soft * s.k))
        if patch: m = ImageChops.multiply(m, s.noise.point(lambda v: int(255 - patch * 1.6 * max(0, v - 96))))
        if k < 1: m = m.point(lambda v: int(v * k))
        if s.alpha:
            lay = Image.new('RGBA', s.size, rgb(col) + (0,)); lay.putalpha(m); s.im = Image.alpha_composite(s.im, lay)
        else: s.im.paste(rgb(col), (0, 0), m)
        s.stencil(); return s

    def at(s, P): return [(float(x) * s.k, (float(y) - s.y0) * s.k) for x, y in P]
    def shape(s, P, wob=0.0, fill=255, smooth=0):
        if smooth: P = smoothed(P, smooth)
        s.d.polygon(s.at([(x + s.rnd.uniform(-wob, wob), y + s.rnd.uniform(-wob, wob)) for x, y in P]), fill=fill)
    def dot(s, x, y, r, wob=0.05, fill=255, n=26, ry=None, rot=0.0):
        a0 = s.rnd.uniform(0, 6); q = [1 + wob * (sin(2 * a + a0) + 0.7 * sin(3 * a + 2 * a0) + 0.4 * sin(5 * a)) for a in [i / n * TAU for i in range(n)]]; ry = r if ry is None else ry
        P = [(r * q[i] * cos(i / n * TAU), ry * q[i] * sin(i / n * TAU)) for i in range(n)]; s.shape([(x + u * cos(rot) - v * sin(rot), y + u * sin(rot) + v * cos(rot)) for u, v in P], fill=fill)
    def line(s, P, w, fill=255, smooth=0):
        if smooth: P = smoothed(P, smooth, False)
        Q = s.at(P); s.d.line(Q, fill=fill, width=max(1, int(round(w * s.k))), joint='curve'); r = w * s.k / 2
        for x, y in ((Q[0], Q[-1]) if len(Q) > 1 else Q): s.d.ellipse([x - r, y - r, x + r, y + r], fill=fill)
    def rect(s, x0, y0, x1, y1, fill=255): s.d.rectangle([x0 * s.k, (y0 - s.y0) * s.k, x1 * s.k, (y1 - s.y0) * s.k], fill=fill)
    def star(s, x, y, r, rot=0.0, inner=0.46, n=5, round_=0.0, fill=255):
        P = [(x + sin(i / (2 * n) * TAU + rot) * (r if i % 2 == 0 else r * inner), y - cos(i / (2 * n) * TAU + rot) * (r if i % 2 == 0 else r * inner)) for i in range(2 * n)]
        if round_:      # soft corners: cut each corner off twice
            for _ in range(3): P = [q for i in range(len(P)) for q in ((P[i][0] * 0.75 + P[(i + 1) % len(P)][0] * 0.25, P[i][1] * 0.75 + P[(i + 1) % len(P)][1] * 0.25), (P[i][0] * 0.25 + P[(i + 1) % len(P)][0] * 0.75, P[i][1] * 0.25 + P[(i + 1) % len(P)][1] * 0.75))]
        s.shape(P, fill=fill)
    def text(s, t, x, y, size, fill=255, font='SofiaSansCondensed-Bold.ttf', anchor='mm'): s.d.text((x * s.k, (y - s.y0) * s.k), t, font=FONT(size * s.k, font), fill=fill, anchor=anchor)

    def wash(s, dark='#3a1830', light='#fff4e0', k=0.10, scale=0.35):
        """A dyed cloth is never quite one colour."""
        f = s.field(scale, 0.35); s.im.paste(rgb(dark), (0, 0), f.point(lambda v: int(max(0, 128 - v) * 2 * k))); s.im.paste(rgb(light), (0, 0), f.point(lambda v: int(max(0, v - 128) * 2 * k * 0.8))); return s

    def save(s, name, grain=0.03, threads=0.0):
        im = s.im.resize((s.size[0] // SS, s.size[1] // SS), Image.LANCZOS); a = np.asarray(im, float).copy(); r = s.np; h, w = a.shape[:2]; g = 1 + (r.random_sample((h, w, 1)) - 0.5) * 2 * grain
        if threads: g = g * (1 + threads * (r.random_sample((h, 1, 1)) - 0.5) + threads * (r.random_sample((1, w, 1)) - 0.5))
        a[..., :3] = np.clip(a[..., :3] * g, 0, 255); Image.fromarray(a.astype('uint8')).save(os.path.join(TEX, f'drape-{name}.png')); print('drape-' + name, im.size)


def folded(who, ground, seed=1, **k):
    """An empty cloth for a curtain of HANG; also returns the middle of every fold and the width of one."""
    h = HANG[who]; u = h['unit']; n = h['n'] + (1 if who == 'leak' else h['n']); c = Cloth((n + 2 * PAD) * u, DROP, ground, seed, y0=TOP, **k).stencil(); return c, [(i + 0.5) * u for i in range(n + 2 * PAD)], u


# ---------- the threads themselves ----------

@job
def weave():
    """64 by 64 threads. Red: how high the thread lies. Green: every thread is a little different. Blue: which way it runs."""
    n, q = 64, 16; r = np.random.RandomState(3); N = n * q; y, x = np.mgrid[0:N, 0:N].astype(float) / q
    def wander(k):      # a slow wave that closes on itself, one per thread
        t = np.arange(N) / N * TAU; return sum(r.uniform(-1, 1, (k, 1)) * np.sin(t[None] * f + r.uniform(0, TAU, (k, 1))) / f ** 0.6 for f in (1, 2, 3, 5, 9)) / 2.2
    wx, wy, tx, ty = wander(n), wander(n), wander(n), wander(n); i, j = np.floor(x).astype(int), np.floor(y).astype(int); Y, X = np.mgrid[0:N, 0:N]
    u, v = (x - i - 0.5) + 0.10 * wx[i, Y], (y - j - 0.5) + 0.10 * wy[j, X]; tu, tv = 0.44 + 0.07 * tx[i, Y], 0.44 + 0.07 * ty[j, X]
    warp = np.sqrt(np.clip(1 - (u / tu) ** 2, 0, 1)); weft = np.sqrt(np.clip(1 - (v / tv) ** 2, 0, 1)); over = (i + j) % 2 == 0; a = warp * (0.72 + 0.28 * np.cos(v * TAU / 2 * 0.9)); b = weft * (0.72 + 0.28 * np.cos(u * TAU / 2 * 0.9))
    top, bot = np.where(over, a, b), np.where(over, b * 0.55, a * 0.55); h = np.maximum(top, bot); iswarp = np.where(top >= bot, over, ~over); tone = np.where(iswarp, r.uniform(0, 1, n)[i], r.uniform(0, 1, n)[j]); twist = 0.5 + 0.5 * np.sin(np.where(iswarp, y + x * 1.2, x + y * 1.2) * TAU * 1.5); h = h * (0.92 + 0.08 * twist)
    Image.fromarray((np.stack([h, tone, iswarp * 1.0], 2) * 255).astype('uint8')).save(os.path.join(TEX, 'drape-weave.png')); print('drape-weave', N)


# ---------- the prints ----------

@job
def dots():
    """Mrs. Adeyemi: spots, and here and there one of them has begun to drip."""
    c, X, u = folded('leak', '#f4c24a', 4); c.wash(k=0.07); r = c.rnd; drops = {(3, 2), (5, 7), (7, 4), (8, 9), (10, 1), (4, 10)}; D = []
    for i, x in enumerate(X):
        for j in range(13):
            y = -1 + j * 11.4 + (5.7 if i % 2 else 0)
            if (i, j) in drops: D.append((x, y)); continue
            c.dot(x + r.uniform(-.3, .3), y + r.uniform(-.3, .3), 3.1 * r.uniform(0.95, 1.05), 0.025)
    c.ink('#cc5a34')
    for i, x in enumerate(X):
        for j in range(13):
            y = 4.7 + j * 11.4 + (5.7 if i % 2 else 0)
            for q in (-1, 1): c.dot(x + q * 5.5, y - 5.7 * 0.5, 0.95)
            c.dot(x + u / 2, y - 5.7 * 0.5 + 5.7, 1.1)
    c.ink('#fff3d2')
    for x, y in D: c.shape([(x, y - 5.2), (x + 1.5, y - 1.4), (x + 2.9, y + 1.6), (x + 1.9, y + 4.0), (x, y + 4.7), (x - 1.9, y + 4.0), (x - 2.9, y + 1.6), (x - 1.5, y - 1.4)], smooth=6)
    c.ink('#4f8fc4')
    for x, y in D: c.line([(x - 1.4, y + 1.4), (x - 1.0, y + 2.8)], 0.7)
    c.ink('#e4f4ff'); c.save('dots')


@job
def stripes():
    """Concha Reyes: teal and yellow, with the small bright stitching of a good blanket."""
    c, X, u = folded('trumpet', '#2f8189', 6); c.wash(k=0.09); r = c.rnd
    for x in X:
        for s in (-1, 1): c.rect(x + s * u * 0.315 - 1.95, -5, x + s * u * 0.315 + 1.95, 130)
    c.ink('#f4c44c', patch=0.12)
    for x in X:
        for s in (-1, 1):
            for e in (-1, 1): m = x + s * u * 0.315 + e * 2.5; c.rect(m - 0.36, -5, m + 0.36, 130)
    c.ink('#e4603e', patch=0.08)
    for i, x in enumerate(X):       # diamonds and dots down the middle of every fold
        for j in range(26):
            y = -3 + j * 5.4
            if (j + i) % 2: c.shape([(x, y - 1.9), (x + 1.25, y), (x, y + 1.9), (x - 1.25, y)], 0.05)
    c.ink('#fff0cf')
    for i, x in enumerate(X):
        for j in range(26):
            y = -3 + j * 5.4
            if not (j + i) % 2: c.dot(x, y, 0.75)
            for s in (-1, 1): c.dot(x + s * u * 0.315, y + 2.7, 0.55)
    c.ink('#e4603e'); c.save('stripes', threads=0.04)


@job
def ticking():
    """Uncle Bela's curtains are the same stuff as his mattress. Somebody is counting sheep on them."""
    c, X, u = folded('snorer', '#7f9c50', 8); c.wash(k=0.09)
    for x in X:
        for s in (-1, 1): c.rect(x + s * u * 0.285 - 2.3, -5, x + s * u * 0.285 + 2.3, 130)
    c.ink('#ecdfae', patch=0.10)
    for x in X:
        for s in (-1, 1):
            for e in (-1.35, 0, 1.35): m = x + s * u * 0.285 + e; c.rect(m - 0.2, -5, m + 0.2, 130)
            for e in (-3.0, 3.0): m = x + s * u * 0.285 + e; c.rect(m - 0.24, -5, m + 0.24, 130)
    c.ink('#56743a', patch=0.05); A, B, Z = [], [], []
    for i, x in enumerate(X):
        for j in range(7):
            y = 6 + j * 19 + (9.5 if i % 2 else 0); A.append((x, y, 1 if (i * 5 + j * 3) % 7 else 0)); Z.append((x, y + 9.5))
    for x, y, up in A:
        q = 1 if up else -1         # one of them has fallen asleep on its back
        for a, b, e in ((-1.5, 0.1, 1.15), (-0.5, -0.65, 1.25), (0.7, -0.6, 1.2), (1.5, 0.15, 1.1), (0.6, 0.65, 1.2), (-0.7, 0.7, 1.2), (0, 0, 1.4)): c.dot(x + a, y + b * q, e, 0.04)
    c.ink('#fdf4e0')
    for x, y, up in A:
        q = 1 if up else -1; c.dot(x + 2.7, y - 0.5 * q, 1.05, ry=0.85, rot=0.4 * q)
        for a in (-1.3, -0.4, 0.6, 1.4): c.line([(x + a, y + 1.6 * q), (x + a + (0 if up else 0.25), y + 2.9 * q)], 0.42)
    c.ink('#4a3a3e', patch=0)
    for x, y in Z: c.line([(x - 0.75, y - 0.8), (x + 0.75, y - 0.8), (x - 0.75, y + 0.8), (x + 0.75, y + 0.8)], 0.34)
    c.ink('#ecdfae', patch=0); c.save('ticking', threads=0.05)


def rocket(c, x, y, a, L):
    """Adds the parts of one rocket to the layers L."""
    R = lambda P: [(x + (u * cos(a) - v * sin(a)), y + (u * sin(a) + v * cos(a))) for u, v in P]
    L['fire'].append(R([(-2.0, 5.6), (-2.7, 8.4), (-1.0, 9.6), (0.1, 12.2), (1.1, 9.7), (2.6, 8.2), (2.0, 5.6)])); L['hot'].append(R([(-1.1, 5.6), (-1.2, 7.6), (0, 9.4), (1.2, 7.6), (1.1, 5.6)]))
    L['fin'] += [R([(-2.9, 0.6), (-5.4, 3.6), (-5.6, 7.6), (-4.0, 6.6), (-2.4, 5.6)]), R([(2.9, 0.6), (5.4, 3.6), (5.6, 7.6), (4.0, 6.6), (2.4, 5.6)])]
    L['body'].append(R([(0, -9.8), (2.2, -6.6), (3.7, -2.0), (3.9, 2.2), (3.0, 5.9), (0, 6.3), (-3.0, 5.9), (-3.9, 2.2), (-3.7, -2.0), (-2.2, -6.6)]))
    L['nose'].append(R([(0, -9.9), (1.5, -7.9), (2.65, -5.4), (1.3, -4.9), (0, -4.8), (-1.3, -4.9), (-2.65, -5.4), (-1.5, -7.9)])); L['band'].append(R([(-3.75, 3.2), (0, 3.8), (3.75, 3.2), (3.35, 4.7), (0, 5.2), (-3.35, 4.7)])); L['ring'].append(R([(0, -1.0)])[0])


@job
def rockets():
    """Milo: all of them are going to the moon. One of them is going home."""
    c, X, u = folded('tent', '#3f7fc4', 12); c.wash('#1c2a6a', '#bfe0ff', k=0.10); r = c.rnd; L = {k: [] for k in ('fire', 'hot', 'fin', 'body', 'nose', 'band', 'ring')}; S, P = [], []
    for i, x in enumerate(X):
        for j in range(5):
            y = 9 + j * 33 + (16.5 if i % 2 else 0); rocket(c, x, y, r.uniform(-0.16, 0.16) + (math.pi if (i, j) == (8, 1) else 0), L); (P if (i + j) % 3 == 0 else S).append((x + r.uniform(-1, 1), y + 17.2))
            for q in (-0.5, -0.36, 0.38): S.append((x + q * u + r.uniform(-1, 1), y + r.uniform(-9, 9) + 8 * abs(q)))
    for q in L['fire']: c.shape(q, smooth=5)
    c.ink('#ff8a3a')
    for q in L['hot']: c.shape(q, smooth=5)
    c.ink('#ffe27a')
    for q in L['fin']: c.shape(q, smooth=5)
    c.ink('#e2503a')
    for q in L['body']: c.shape(q, smooth=6)
    c.ink('#f7c64c')
    for q in L['nose'] + L['band']: c.shape(q, smooth=4)
    c.ink('#e2503a')
    for x, y in L['ring']: c.dot(x, y, 2.05, 0.02)
    c.ink('#fff6df')
    for x, y in L['ring']: c.dot(x, y, 1.35, 0.02)
    c.ink('#5fa8d8')
    for x, y in L['ring']: c.dot(x - 0.45, y - 0.45, 0.42, 0.0)
    for i, (x, y) in enumerate(S): c.star(x, y, 1.9 if i % 4 == 0 else 1.2, r.uniform(-.4, .4), round_=1)
    c.ink('#fff6d8')
    for x, y in P: c.dot(x, y, 2.5, 0.02)
    c.ink('#f09a8a')
    for x, y in P: c.shape([(x + 4.6 * cos(a) * cos(-0.35) - 1.15 * sin(a) * sin(-0.35), y + 4.6 * cos(a) * sin(-0.35) + 1.15 * sin(a) * cos(-0.35)) for a in np.linspace(0.12, math.pi - 0.12, 16)] + [(x + 3.5 * cos(a) * cos(-0.35) - 0.6 * sin(a) * sin(-0.35), y + 3.5 * cos(a) * sin(-0.35) + 0.6 * sin(a) * cos(-0.35)) for a in np.linspace(math.pi - 0.12, 0.12, 16)])
    c.ink('#fff0c8'); c.save('rockets', threads=0.03)


@job
def fishes():
    """Big Anselm: all fish. Well, nearly all."""
    c, X, u = folded('shower', '#c4e9e2', 14); c.wash('#4a8a90', '#ffffff', k=0.09); r = c.rnd; F, B = [], []
    for i, x in enumerate(X):
        for j in range(8):
            y = 3 + j * 16.6 + (8.3 if i % 2 else 0); F.append((x + r.uniform(-.4, .4), y, -1 if (i + (j % 5 == 3)) % 2 else 1, (i, j) == (4, 4))); B.append((x + u / 2 + r.uniform(-2, 2), y + 2)); B.append((x + r.uniform(-3, 3), y + 8.3))
    fish = [f for f in F if not f[3]]; duck = [f for f in F if f[3]]
    R = lambda x, y, s, P: [(x + s * a, y + b) for a, b in P]
    for x, y, s, _ in fish: c.shape(R(x, y, s, [(-3.8, 0), (-7.6, -3.4), (-6.7, 0), (-7.6, 3.4)]), smooth=3); c.shape(R(x, y, s, [(-1.6, -2.4), (0.4, -5.0), (2.8, -2.6)]), smooth=4); c.shape(R(x, y, s, [(-0.8, 2.2), (-1.8, 4.6), (1.6, 2.8)]), smooth=4)
    c.ink('#3f938e')
    for x, y, s, _ in fish: c.shape(R(x, y, s, [(6.3, 0.2), (4.4, -2.6), (0.6, -3.7), (-3.2, -1.6), (-4.6, 0), (-3.2, 1.6), (0.6, 3.7), (4.4, 2.7)]), smooth=6)
    c.ink('#63b9b0')
    for x, y, s, _ in fish:
        for q, h in ((-2.4, 1.0), (-0.6, 1.7), (1.2, 2.1)): c.line(R(x, y, s, [(q - 0.7, -h), (q + 0.45, 0), (q - 0.7, h)]), 0.42, smooth=5)
        c.line(R(x, y, s, [(6.0, 1.0), (5.0, 1.5), (4.1, 1.2)]), 0.42, smooth=4)
    c.ink('#357f7c', patch=0)
    for x, y, s, _ in fish: c.dot(x + s * 3.7, y - 0.9, 1.15, 0.0)
    c.ink('#ffffff', patch=0)
    for x, y, s, _ in fish: c.dot(x + s * 3.95, y - 0.85, 0.6, 0.0)
    c.ink('#24404a', patch=0)
    for x, y in B:
        for a, b, q in ((0, 0, 1.05), (1.9, -2.2, 0.65)): c.dot(x + a, y + b, q, 0.02); c.dot(x + a, y + b, q * 0.58, 0.02, fill=0)
    c.ink('#7fc4bf', patch=0)
    for x, y, s, _ in duck:
        c.shape(R(x, y, s, [(-5.6, -1.6), (-3.4, 0.2), (0.4, -0.4), (1.2, -1.6), (4.4, -0.8), (4.6, 2.4), (1.6, 4.6), (-2.8, 4.4), (-5.2, 2.0)]), smooth=6); c.dot(x + s * 2.7, y - 2.7, 2.6, 0.02)
    c.ink('#fbd044')
    for x, y, s, _ in duck: c.shape(R(x, y, s, [(4.9, -3.4), (7.0, -2.6), (6.8, -1.7), (4.8, -1.5)]), smooth=4)
    c.ink('#ee7a34', patch=0)
    for x, y, s, _ in duck: c.shape(R(x, y, s, [(-3.0, 1.0), (0.6, 0.6), (1.0, 2.0), (-1.6, 3.2)]), smooth=5)
    c.ink('#eab22e', patch=0)
    for x, y, s, _ in duck: c.dot(x + s * 3.4, y - 3.2, 0.55, 0.0)
    c.ink('#24303a', patch=0); c.save('fishes', grain=0.012)


@job
def stars():
    """For June: stars that are asleep already."""
    c, X, u = folded('cradle', '#cdbdee', 16); c.wash('#6a5aa8', '#ffffff', k=0.10); r = c.rnd; S, D = [], []
    for i, x in enumerate(X):
        for j in range(9):
            y = -2 + j * 17.4 + (8.7 if i % 2 else 0); S.append((x + r.uniform(-.5, .5), y, r.uniform(-0.28, 0.28), (i + 2 * j) % 5 == 2)); D += [(x + u * 0.5, y + r.uniform(-1, 1)), (x + r.uniform(-1.5, 1.5), y + 8.7), (x - u * 0.33, y + 6)]
    for x, y, a, moon in S:         # running stitches round every star
        if moon: continue
        P = [(x + sin(i / 60 * TAU + a) * 0 + (5.75 if False else 1) * 0, y) for i in range(0)]; n = 22
        for i in range(n):
            q = i / n * TAU; e = 5.15 + 0.62 * cos(5 * q); q2 = q + 0.15; e2 = 5.15 + 0.62 * cos(5 * q2); c.line([(x + sin(q + a) * e, y - cos(q + a) * e), (x + sin(q2 + a) * e2, y - cos(q2 + a) * e2)], 0.36)
    c.ink('#a48fd6', patch=0)
    for x, y, a, moon in S:
        if not moon: c.star(x, y, 5.5, a, inner=0.56, round_=1)
    c.ink('#fff7e6', patch=0.07)
    for x, y, a, moon in S:
        if moon: c.dot(x, y, 4.1, 0.0, n=48)
    M = c.M; c.stencil()
    for x, y, a, moon in S:
        if moon: c.dot(x + 1.9, y - 0.9, 3.5, 0.0, n=48)
    c.M = ImageChops.subtract(M, c.M); c.ink('#ffe9a8', patch=0.05)
    for x, y, a, moon in S:
        if moon: continue
        for s in (-1, 1): c.line([(x + s * 1.35 - 0.75, y - 0.35), (x + s * 1.35, y + 0.12), (x + s * 1.35 + 0.75, y - 0.35)], 0.34, smooth=4)
        c.line([(x - 0.6, y + 1.25), (x, y + 1.6), (x + 0.6, y + 1.25)], 0.32, smooth=4)
    c.ink('#6a4f8e', patch=0)
    for x, y, a, moon in S:
        if not moon:
            for s in (-1, 1): c.dot(x + s * 2.35, y + 0.95, 0.62, 0)
    c.ink('#f6a8b4', patch=0)
    for x, y in D: c.dot(x, y, 0.55, 0)
    c.ink('#fff7e6', patch=0); c.save('stars', threads=0.03)


@job
def floral():
    """The Okonkwos: the cloth she was wearing in 1961, or as near as they could get."""
    c, X, u = folded('gramophone', '#e6a848', 18); c.wash('#8a3a1a', '#fff0b0', k=0.10); r = c.rnd; F, G = [], []
    for i, x in enumerate(X):
        for j in range(9):
            y = -1 + j * 16.4 + (8.2 if i % 2 else 0); F.append((x + r.uniform(-.4, .4), y + r.uniform(-.4, .4), 1.0 if (i + j) % 3 else 1.12, r.uniform(0, 1))); G.append((x + u / 2 + r.uniform(-.5, .5), y + r.uniform(-.5, .5), 0.55, r.uniform(0, 1)))
    leaf = lambda x, y, a, l, w: [(x + l * t * cos(a) - s * w * math.sin(math.pi * t) ** 0.8 * sin(a), y + l * t * sin(a) + s * w * math.sin(math.pi * t) ** 0.8 * cos(a)) for s, T in ((1, np.linspace(0, 1, 12)), (-1, np.linspace(1, 0, 12))) for t in T]
    for x, y, k, a in F:
        for q in (0.62, 2.5, 4.0, 5.5): c.shape(leaf(x + 3.8 * k * cos(q + a * .3), y + 3.8 * k * sin(q + a * .3), q + a * .3, 5.6 * k, 1.5 * k))
    c.ink('#6f7f3a')
    for x, y, k, a in F:
        for q in (0.62, 2.5, 4.0, 5.5): q += a * .3; c.line([(x + 4.4 * k * cos(q), y + 4.4 * k * sin(q)), (x + 8.6 * k * cos(q), y + 8.6 * k * sin(q))], 0.32)
    c.ink('#c8c070', patch=0)
    for x, y, k, a in F + G:
        for i in range(5): q = i / 5 * TAU + a; c.dot(x + 3.0 * k * cos(q), y + 3.0 * k * sin(q), 2.45 * k, 0.04, ry=2.2 * k, rot=q)
    c.ink('#bd4430')
    for x, y, k, a in F:
        for i in range(5):
            q = i / 5 * TAU + a
            for e in (-0.28, 0, 0.28): c.line([(x + 1.9 * k * cos(q + e * 0.6), y + 1.9 * k * sin(q + e * 0.6)), (x + (4.4 - 1.6 * abs(e)) * k * cos(q + e), y + (4.4 - 1.6 * abs(e)) * k * sin(q + e))], 0.34 * k)
    c.ink('#ee8a5e', patch=0)
    for x, y, k, a in F + G: c.dot(x, y, 1.75 * k, 0.04)
    c.ink('#ffeab4')
    for x, y, k, a in F:
        for i in range(6): c.dot(x + 1.0 * k * cos(i / 6 * TAU), y + 1.0 * k * sin(i / 6 * TAU), 0.28 * k, 0)
        c.dot(x, y, 0.36, 0)
    c.ink('#a8542a', patch=0); c.save('floral', threads=0.04)


def gingham(name, ground, col, period, tiles, seed, ppu=10, extra=None):
    """Woven, not printed: where a coloured thread crosses a white one you can count both. Lies on the cloth by true length."""
    t = 0.6; n = int(round(period * tiles / t)); q = int(ppu * SS * t); N = n * q; r = np.random.RandomState(seed); i = np.arange(N) // q; f = (np.arange(N) % q + 0.5) / q - 0.5; on = ((i * t + 1e-6) % period) < period / 2; g, k = np.array(rgb(ground), float), np.array(rgb(col), float)
    j = i[:, None]; over = (i[None] + j) % 2 == 0; tone = r.uniform(0.93, 1.05, n); tone2 = r.uniform(0.93, 1.05, n); warp = np.where(on[None, :, None], k, g) * tone[i][None, :, None]; weft = np.where(on[:, None, None], k, g) * tone2[i][:, None, None]
    edge = np.where(over, 1 - 0.9 * np.abs(f[None]) ** 3 * 4, 1 - 0.9 * np.abs(f[:, None]) ** 3 * 4); a = np.where(over[..., None], warp, weft) * (0.80 + 0.20 * edge[..., None]); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); c = Cloth(period * tiles, period * tiles, ground, seed, ppu=ppu).stencil(); c.im = im.resize(c.size, Image.BILINEAR)
    if extra: extra(c)
    c.save(name, grain=0.02)


def cross(c, x, y, rows, q=0.75):
    """Cross stitch from a little plan."""
    h, w = len(rows), max(map(len, rows))
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': a, b, e = x + (i - (w - 1) / 2) * q, y + (j - (h - 1) / 2) * q, q * 0.40; c.line([(a - e, b - e), (a + e, b + e)], q * 0.36); c.line([(a - e, b + e), (a + e, b - e)], q * 0.36)


HEART = ('.##.##.', '#######', '#######', '.#####.', '..###..', '...#...')


@job
def check_coral():
    """Wren Castellanos: linen, and whoever wove it was in love."""
    def hearts(c):
        for i, j in ((0, 1), (2, 3), (3, 0), (1, 4), (4, 2)): cross(c, (i + 0.75) * 12, (j + 0.75) * 12, HEART, 0.72)
        c.ink('#c8443c', patch=0, soft=0.02)
    gingham('check-coral', '#fbead2', '#e08a68', 12, 5, 21, extra=hearts)


@job
def check_red(): gingham('check-red', '#fdf5e6', '#cf4232', 9.6, 5, 22)


@job
def tweed():
    """Mr. Osgood: herring-bone, and not a thread out of place."""
    t, n = 0.55, 80; q = 11; N = n * q; r = np.random.RandomState(8); y, x = np.mgrid[0:N, 0:N] / q; i, j = np.floor(x).astype(int), np.floor(y).astype(int); w = 10; col = i // w; s = np.where(col % 2 == 0, i, -i - 1); over = ((s + j) % 4) < 2
    a, b, c2 = np.array(rgb('#c8b276'), float), np.array(rgb('#ae995e'), float), np.array(rgb('#ead9a2'), float); tone = r.uniform(0.9, 1.08, n); fu, fv = x - i - .5, y - j - .5; edge = np.where(over, 1 - 3.0 * np.abs(fu) ** 3, 1 - 3.0 * np.abs(fv) ** 3); C = np.where(over[..., None], np.where((i % 20 == 4)[..., None], np.array(rgb('#8aa862'), float), a) * tone[i][..., None], np.where((j % 40 == 9)[..., None], c2, b) * tone[j][..., None]) * edge[..., None]
    fleck = r.uniform(size=(n, n)) < 0.012; C = np.where(fleck[j, i][..., None], np.array(rgb('#f3e6b4'), float), C); Image.fromarray(np.clip(C, 0, 255).astype('uint8')).save(os.path.join(TEX, 'drape-tweed.png')); print('drape-tweed', N)


@job
def damask():
    """Oriane Duval: a pattern of glasses, woven in the same colour. White is shiny. One tile is 20 by 30 picture units."""
    w, h = 20, 30; c = Cloth(w, h, '#000000', 5, ppu=14).stencil()
    def goblet(x, y):
        for dx in (-w, 0, w):
            for dy in (-h, 0, h):
                X, Y = x + dx, y + dy; c.shape([(X - 3.2, Y - 6.4), (X - 3.7, Y - 3.6), (X - 2.7, Y - 1.3), (X - 0.7, Y - 0.1), (X - 0.4, Y + 1.8), (X - 0.6, Y + 3.7), (X - 2.6, Y + 4.7), (X, Y + 5.0), (X + 2.6, Y + 4.7), (X + 0.6, Y + 3.7), (X + 0.4, Y + 1.8), (X + 0.7, Y - 0.1), (X + 2.7, Y - 1.3), (X + 3.7, Y - 3.6), (X + 3.2, Y - 6.4), (X, Y - 6.0)], smooth=6); c.dot(X, Y - 8.2, 0.65, 0); c.dot(X - 1.9, Y - 9.4, 0.45, 0); c.dot(X + 1.9, Y - 9.4, 0.45, 0)
                for s in (-1, 1):
                    P = [(X + s * (9.6 * abs(math.sin(math.pi * t))) * 1.0, Y - 13.5 + 27 * t) for t in np.linspace(0.02, 0.98, 30)]; c.line(P, 0.55)
                    for t in (0.2, 0.36, 0.64, 0.8):
                        a, b = X + s * 9.6 * math.sin(math.pi * t), Y - 13.5 + 27 * t; c.dot(a - s * 1.2, b + 0.4, 1.35, 0, ry=0.55, rot=s * (0.6 if t < 0.5 else -0.6))
    goblet(5, 7.5); goblet(15, 22.5); c.ink('#ffffff', patch=0.1, soft=0.06); c.im = c.im.convert('L').convert('RGB'); c.save('damask', grain=0)


def stitched(name, rows, cols, q, back, ppu=16, edge=None):
    """A ribbon of cross stitch. rows: strings of keys into cols; each stitch q units wide."""
    h, w = len(rows), len(rows[0]); c = Cloth(w * q, h * q, back, 7, ppu=ppu).stencil(); c.wash(k=0.05)
    for key, col in cols.items():
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch == key: x, y, e = (i + 0.5) * q, (j + 0.5) * q, q * 0.36; c.line([(x - e, y + e), (x + e, y - e)], q * 0.42); c.line([(x - e, y - e), (x + e, y + e)], q * 0.42)
        c.ink(col, patch=0, soft=0.015)
    c.save(name, grain=0.02)


@job
def nordic():
    """O. Halvorsen: stars from home, all along the hem."""
    n, h = 26, 21; G = [['.'] * n for _ in range(h)]
    for i in range(n): G[0][i] = G[h - 1][i] = 'g'; G[2][i] = G[h - 3][i] = 'g' if i % 2 else '.'
    for j in range(17):
        for i in range(17):
            a, b = abs(i - 8) - 1, abs(j - 8) - 1
            if a < 0 or b < 0: continue
            if (0 <= a <= 3 and a + 1 <= b <= a + 4) or (0 <= b <= 3 and b + 1 <= a <= b + 4): G[j + 2][i + 0] = 'c'
    cy = h // 2
    for j in range(h):
        for i in range(17, n):
            d = abs(i - 21) + abs(j - cy)
            if d in (1, 4): G[j][i] = 'c'
            if d == 0 or d == 2: G[j][i] = 'g'
            if d == 7 and abs(j - cy) > 4 and 3 <= j <= h - 4: G[j][i] = 'g'
    stitched('nordic', [''.join(r) for r in G], {'c': '#fff4de', 'g': '#f2c05a'}, 0.74, '#b23f30')


@job
def staff():
    """Teodor Blum: the one nocturne, in gold thread, along the whole hem. Black is velvet, white is thread. 168 x 13 of cloth twice over."""
    w = 192; c = Cloth(w, 15, '#000000', 5, ppu=10).stencil()
    for i in range(5): c.line([(0, 4 + i * 2), (w, 4 + i * 2)], 0.42)
    r = random.Random(3); x = 7; up = [2, 4, 3, 5, 6, 4, 2, 1, 3, 5, 7, 6, 4, 3, 2, 4, 5, 3, 1, 2]
    k = 0
    while x < w - 4:
        y = 12 - up[k % len(up)]; c.dot(x, y, 1.45, 0, ry=1.05, rot=-0.35); s = -1 if up[k % len(up)] < 5 else 1; sx = x + (1.25 if s < 0 else -1.25); c.line([(sx, y), (sx, y + s * 6.4)], 0.44)
        if k % 3 == 1:      # two of them hold hands
            x2 = x + 6.2; y2 = y - s * 1.0; c.dot(x2, y2, 1.45, 0, ry=1.05, rot=-0.35); sx2 = x2 + (1.25 if s < 0 else -1.25); c.line([(sx2, y2), (sx2, y + s * 6.4)], 0.44); c.line([(sx, y + s * 6.1), (sx2, y + s * 6.1)], 0.95); x = x2
        x += 7.6 + r.choice((0, 0.8, 1.6)); k += 1
        if k % 6 == 0: c.line([(x - 3.6, 4), (x - 3.6, 12)], 0.4)
    c.ink('#ffffff', patch=0, soft=0.02); c.save('staff', grain=0)


@job
def waves():
    """The Pikes: water, all the way down. One tile: 30 by 52."""
    c = Cloth(30, 52, '#2f97b0', 9, ppu=10).stencil(); c.wash('#0f4f7a', '#bff4ff', k=0.10)
    for j in range(-1, 5):
        P = [(x, j * 13 + 2.4 * sin(x / 15 * TAU)) for x in np.linspace(-2, 32, 60)]; c.line(P, 2.2)
    c.ink('#1f6f92')
    for j in range(-1, 5):
        P = [(x, j * 13 + 4.4 + 2.0 * sin(x / 15 * TAU + 0.5)) for x in np.linspace(-2, 32, 60)]; c.line(P, 0.7)
    c.ink('#8fe0e4'); c.save('waves')


@job
def patch():
    """A bit of Uncle Bela's quilt: four squares of four old shirts."""
    c = Cloth(20, 20, '#e2574a', 31, ppu=16).stencil(); r = c.rnd
    for x0, y0, col in ((0, 0, '#8f5bb0'), (10, 0, '#f2b63c'), (0, 10, '#3f9aa0'), (10, 10, '#e8604c')): c.rect(x0, y0, x0 + 10, y0 + 10); c.ink(col, patch=0.1)
    for i in range(4):
        for j in range(4): c.dot(1.3 + i * 2.5, 1.3 + j * 2.5, 0.62)
    c.ink('#ffd9ee')
    for i in range(4): c.rect(10.7 + i * 2.5, 0, 11.7 + i * 2.5, 10)
    c.ink('#fff3cf')
    for i in range(5): c.rect(0, 10.6 + i * 2.0, 10, 11.2 + i * 2.0); c.rect(0.6 + i * 2.0, 10, 1.2 + i * 2.0, 20)
    c.ink('#bfe8dc', k=0.8)
    P = lambda x, y, k: [(x, y + 3.0 * k), (x - 3.0 * k, y - 0.2 * k), (x - 2.9 * k, y - 2.0 * k), (x - 1.5 * k, y - 2.8 * k), (x, y - 1.7 * k), (x + 1.5 * k, y - 2.8 * k), (x + 2.9 * k, y - 2.0 * k), (x + 3.0 * k, y - 0.2 * k)]
    c.shape(P(15, 15.2, 1.0), smooth=6); c.ink('#fff0dc')
    for k in range(9): c.line([(0.4 + k * 2.3, 9.45), (1.6 + k * 2.3, 9.45)], 0.3); c.line([(9.45, 0.4 + k * 2.3), (9.45, 1.6 + k * 2.3)], 0.3)
    c.ink('#fff6e4', patch=0); c.save('patch')


@job
def tartan():
    """What Mr. Osgood's dressing gown was made of. One tile, 13 by 13."""
    w = 13; c = Cloth(w, w, '#d9634c', 35, ppu=20).stencil(); c.wash(k=0.06)
    for a, b, col, k in ((0.0, 3.6, '#4f8a5e', 0.62), (6.6, 7.4, '#fff0cf', 0.75), (8.6, 9.2, '#fff0cf', 0.75), (10.6, 11.2, '#3f5f8f', 0.6)):
        c.rect(a, 0, b, w); c.ink(col, k, patch=0, soft=0.02); c.rect(0, a, w, b); c.ink(col, k, patch=0, soft=0.02)
    c.save('tartan', threads=0.10)


@job
def rags():
    """The curtain nobody has washed since 1974. It had roses on it. RGBA: the holes are really holes. Half as wide as `folded`: 4 folds of 17 to a side."""
    u, n = 17.0, 8; c = Cloth(u * (n + 2), DROP, '#cfdccb', 77, ppu=9, y0=TOP); c.stencil(); r = c.rnd; X = [u * (i + 1.5) for i in range(n)]
    c.wash('#7f9486', '#f2f7ec', k=0.20, scale=0.12)
    for i, x in enumerate(X):       # roses, faded
        for j in range(6): y = 14 + j * 21 + (10 if i % 2 else 0) + r.uniform(-1, 1); c.dot(x, y, 3.3, 0.06)
    c.ink('#d9a8a4', k=0.55, soft=0.12)
    for i, x in enumerate(X):
        for j in range(6): y = 14 + j * 21 + (10 if i % 2 else 0); c.shape([(x + 3, y + 2), (x + 7.4, y + 1.2), (x + 5.2, y + 4.4)], smooth=5); c.shape([(x - 3, y + 2.4), (x - 7, y + 3.4), (x - 4.2, y + 5.2)], smooth=5)
    c.ink('#9fbf9c', k=0.6, soft=0.12)
    for i, x in enumerate(X):
        for j in range(6):
            y = 14 + j * 21 + (10 if i % 2 else 0)
            for q in (2.1, 1.1): c.line([(x + q * cos(a), y + q * sin(a)) for a in np.linspace(0.3 + q, 5.6 + q, 16)], 0.4)
    c.ink('#b9807e', k=0.5, soft=0.08)
    # where there is still cloth
    m = Image.new('L', c.size, 0); d = ImageDraw.Draw(m); at = lambda P: [(x * c.k, (y - TOP) * c.k) for x, y in P]; W = u * (n + 2)
    knots = {0: 96, 1: 113, 2: 82, 3: 106, 4: 88, 5: 111, 6: 90, 7: 104, 8: 92, 9: 100}
    def hem(x):          # long points on the ridges, tears between them
        k = x / u - 1; i = int(math.floor(k)); f = k - i; low = 114 - 13 * abs(sin(i * 2.4 + 1)); hi = 64 + 14 * abs(sin(i * 1.7 + 0.4)); return hi + (low - hi) * max(0, 1 - abs(f - 0.5 - 0.10 * sin(i * 3.1)) / 0.44) ** 0.85
    xs = np.arange(0, W + 0.01, 0.42); jag = [r.uniform(-1.3, 1.3) for _ in xs]; P = [(x, hem(x) + j) for x, j in zip(xs, jag)]; d.polygon(at([(0, TOP - 1)] + P + [(W, TOP - 1)]), fill=255)
    holes = [(1.52, 40, 3.6, 5.0), (2.35, 62, 2.4, 3.2), (3.55, 28, 2.0, 2.6), (3.40, 74, 3.4, 5.4), (4.60, 50, 1.6, 2.2), (5.55, 58, 3.2, 4.4), (6.45, 34, 2.4, 3.0), (6.62, 78, 2.6, 4.6), (7.50, 48, 3.8, 5.4), (8.42, 68, 2.4, 3.4), (8.6, 26, 1.8, 2.2), (2.55, 86, 1.8, 2.8), (1.45, 80, 1.7, 2.3)]
    for p, y, a, b in holes:
        x = u * p; e = [1 + 0.16 * sin(2 * t + p) + 0.12 * sin(3 * t + y) + r.uniform(-.06, .06) for t in np.linspace(0, TAU, 28, endpoint=False)]; d.polygon(at([(x + a * q * cos(t), y + b * q * sin(t)) for q, t in zip(e, np.linspace(0, TAU, 28, endpoint=False))]), fill=0)
        for _ in range(3):  # a thread or two is left across it
            t = r.uniform(-0.7, 0.7); q = [(x - a * 1.1, y + b * t), (x + r.uniform(-1, 1), y + b * t + r.uniform(0.2, 1.4)), (x + a * 1.1, y + b * (t + r.uniform(-.2, .2)))]; d.line(at(smoothed(q, 6, False)), fill=255, width=int(0.26 * c.k))
        for _ in range(4): t = r.uniform(PI_ * 1.1, PI_ * 1.9); q0 = (x + a * 0.96 * cos(t), y + b * 0.96 * sin(t)); d.line(at(smoothed([q0, (q0[0] + r.uniform(-.4, .4), q0[1] + 0.9), (q0[0] + r.uniform(-.8, .8), q0[1] + r.uniform(1.4, 2.6))], 5, False)), fill=255, width=int(0.24 * c.k))
    for _ in range(300):    # and the hem has come undone
        x = r.uniform(0, W); y = hem(x); l = r.uniform(1.0, 5.5); d.line(at(smoothed([(x, y - 2), (x + r.uniform(-.5, .5), y + l * 0.5), (x + r.uniform(-1.4, 1.4), y + l)], 5, False)), fill=255, width=int(0.24 * c.k))
    # lighter where it frays
    near = m.filter(ImageFilter.GaussianBlur(0.8 * c.k)).point(lambda v: 255 - v); c.im.paste(rgb('#f6faf0'), (0, 0), ImageChops.multiply(m, near).point(lambda v: min(255, int(v * 1.5))))
    im = c.im.convert('RGBA'); im.putalpha(m); im.resize((c.size[0] // SS, c.size[1] // SS), Image.LANCZOS).save(os.path.join(TEX, 'drape-rags.png')); print('drape-rags', im.size)


@job
def blind_stars():
    """Ida Quist's blind, 158 by 116: a sky that somebody has nearly finished counting. White: gold leaf. Grey: chalk lines."""
    c = Cloth(158, 116, '#000000', 31, ppu=10).stencil(); r = c.rnd; P = {}
    for j in range(7):
        for i in range(8):
            x, y = 9 + i * 20.5 + (10.2 if j % 2 else 0), 12 + j * 15.6
            if x > 152 or y > 104: continue
            P[(i, j)] = (x + r.uniform(-2.2, 2.2), y + r.uniform(-1.8, 1.8)); c.star(*P[(i, j)], r.choice((3.1, 3.7, 4.4)), r.uniform(-.25, .25), inner=0.44)
    for _ in range(70): c.dot(r.uniform(3, 155), r.uniform(4, 103), r.uniform(0.28, 0.6), 0)
    c.ink('#ffffff', patch=0.10, soft=0.02)
    for path in (((0, 1), (1, 2), (1, 3), (2, 4), (3, 4), (3, 3), (2, 2)), ((5, 1), (5, 2), (6, 3), (6, 4), (5, 5), (4, 5)), ((3, 0), (4, 1), (4, 2))):
        q = [P[k] for k in path if k in P]
        for a, b in zip(q, q[1:]):
            d = math.dist(a, b); u = ((b[0] - a[0]) / d, (b[1] - a[1]) / d); t = 4.8
            while t < d - 4.8: e = min(t + 1.7, d - 4.8); c.line([(a[0] + u[0] * t, a[1] + u[1] * t), (a[0] + u[0] * e, a[1] + u[1] * e)], 0.42); t += 3.0
    c.ink('#7a7a7a', patch=0, soft=0.02); c.save('blind-stars', grain=0)


@job
def blind_stripes():
    """Lou Marchetti: like the front of a theatre."""
    c = Cloth(158, 116, '#fbf0d8', 33, ppu=10).stencil(); c.wash(k=0.06)
    for i in range(14): x = 5.6 + i * 12 - 2; c.rect(x, 0, x + 5.4, 116)
    c.ink('#cf4632', patch=0.12)
    for i in range(14):
        x = 5.6 + i * 12 - 2
        for e in (-1.15, 6.55): c.rect(x + e - 0.22, 0, x + e + 0.22, 116)
    c.ink('#e0a24a', patch=0); c.save('blind-stripes', threads=0.04)


HEART9 = ('.###.###.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....')
CAT = ('..#.........#....', '..##.......##....', '..###.....###....', '..###########....', '.#############...', '.#############...', '.###..###..###...', '.###..###..###...', '.######.######...', '.#####.#.#####...', '..###########....', '...#########.....', '....#######......', '...#########.....', '..###########..#.', '..###########..##', '.#############..#', '.#############..#', '.#############.##', '.######.######.#.', '.######.########.', '.######.#######..', '.######.######...', '..####...####....')
NAP = ('................########......', '.............#############....', '..#.....#..#################..', '..##...##.###################.', '..#######.###################.', '.#########.###################', '.#########.###################', '.#..###..#.###################', '.##.###.##.###################', '.#########.###################', '..###.###.####################', '...#####.#######............##', '..######.######.############.#', '.########.####.##############.', '..############.#############..')
WOOL = ('....###....', '..##.#.##..', '.##.#.#.##.', '.#.#.#.###.', '##.##.#.#.#', '#.#..#.#.##', '##.#.##.#.#', '.#.#.#.###.', '.##.#.#.##.', '..##.#.##..', '....###....')
BLOOM = ('.##.##.', '###.###', '##.#.##', '..###..', '##.#.##', '###.###', '.##.##.')


def crochet(name, put_in):
    """Nonna Pia crocheted it square by square (white: thread, black: air): 58 squares by 63, 1.5 units each, and shells along the bottom. The right edge is the middle of the window."""
    q, W, H = 1.5, 58, 63; ppu = 14; G = np.zeros((H, W), int)
    def put(rows, x, y, flip=False):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row[::-1] if flip else row):
                if ch != '.' and 0 <= y + j < H and 0 <= x + i < W: G[y + j][x + i] = 1
    def chain(x0, x1, y0, dip):         # a garland
        n = (x1 - x0) * 4
        for i in range(n + 1): t = i / n; G[min(H - 1, max(0, int(round(y0 + dip * 4 * t * (1 - t)))))][min(W - 1, max(0, int(round(x0 + (x1 - x0) * t))))] = 1
    G[0, :] = G[1, :] = 1; G[59, :] = 1; G[62, :] = 1; G[60, ::3] = G[61, ::3] = G[60, 1::3] = G[61, 1::3] = 1
    put_in(put, chain, G); c = Cloth(W * q, 122, '#000000', 3, ppu=ppu).stencil(); y0 = 3
    for i in range(W + 1): c.line([(i * q + 0.07 * sin(j * 0.9 + i), y0 + j * q) for j in range(0, H + 1)], 0.36)
    for j in range(0, H + 1): c.line([(i * q, y0 + j * q + 0.07 * sin(i * 0.8 + j)) for i in range(W + 1)], 0.36)
    for j in range(H):
        for i in range(W):
            if G[j][i]:
                for e in (0.24, 0.5, 0.76): c.line([((i + e) * q, y0 + j * q), ((i + e) * q, y0 + (j + 1) * q)], 0.36)
    yb = y0 + H * q; s = W * q / 8      # shells along the bottom
    for k in range(8):
        cx = (k + 0.5) * s
        for R, w in ((5.2, 0.9), (3.1, 0.6), (1.4, 0.8)): c.line([(cx + R * cos(a), yb + R * 1.5 * sin(a)) for a in np.linspace(0, math.pi, 24)], w)
        for a in np.linspace(0.12, math.pi - 0.12, 11): c.line([(cx + 1.0 * cos(a), yb + 1.5 * sin(a)), (cx + 5.0 * cos(a), yb + 7.5 * sin(a))], 0.5)
        for a in np.linspace(0.16, math.pi - 0.16, 8): c.dot(cx + 5.6 * cos(a), yb + 8.3 * sin(a), 0.72, 0)
    c.line([(0, yb), (W * q, yb)], 0.9); c.ink('#ffffff', patch=0, soft=0.03); T = c.im.convert('L')
    c.rect(0, 0, W * q, yb)         # and what is lace at all: down to the shells
    for k in range(8):
        cx = (k + 0.5) * s; c.shape([(cx + 5.62 * cos(a), yb - 0.3 + 8.4 * sin(a)) for a in np.linspace(0, math.pi, 30)])
        for a in np.linspace(0.16, math.pi - 0.16, 8): c.dot(cx + 5.6 * cos(a), yb + 8.3 * sin(a), 0.72, 0)
    im = Image.merge('RGBA', (T, T, T, c.M)); im = im.resize((c.size[0] // SS, c.size[1] // SS), Image.LANCZOS); im.save(os.path.join(TEX, f'drape-{name}.png')); print('drape-' + name, im.size)


def garlands(put, chain, G):
    for a, b, d in ((10, 24, 4), (24, 40, 4), (40, 57, 4)): chain(a, b, 4, d)
    for x in (20, 36): put(HEART9, x, 6)
    put(BLOOM, 28 + 1, 12); put(BLOOM, 45 + 1, 12); put(HEART9, 52, 6)
    for x in (24, 40): put(('.#.', '###', '.#.'), x + 7, 22)


@job
def lace():
    """Left: the cat, and the wool she is not looking at."""
    def f(put, chain, G):
        garlands(put, chain, G); put(CAT, 38, 33); put(WOOL, 20, 46); G[57, 16:56] = 1; G[56, 30:39] = 1; put(HEART, 27, 34)
    crochet('lace', f)


@job
def lace_b():
    """Right: the cat, later."""
    def f(put, chain, G):
        garlands(put, chain, G); put(NAP, 24, 42); G[57, 16:56] = 1; put(HEART, 27, 31); put(('.#.#.', '#####', '#####', '.###.', '..#..'), 37, 34); put(('##.##', '#####', '.###.', '..#..'), 46, 33) if False else None
    crochet('lace-b', f)


@job
def tolet():
    """The card in the empty flat. Painted by somebody in a hurry, in 1974. 42 by 26."""
    c = Cloth(42, 26, '#f6eed6', 41, ppu=20).stencil(); c.wash('#8a6a3a', '#ffffff', k=0.12, scale=0.8); r = c.rnd
    f = c.field(0.6, 0.6); c.im.paste(rgb('#c9ab74'), (0, 0), f.point(lambda v: int(max(0, v - 170) * 1.1)))
    c.line([(1.4, 1.5), (40.7, 1.2), (40.5, 24.7), (1.5, 24.5), (1.4, 1.5)], 0.45); c.ink('#b5402f', 0.75)
    B = {'T': [[(0, 0), (5.0, 0)], [(2.5, 0), (2.5, 9)]], 'O': [[(2.7, 0), (0.4, 2.2), (0.3, 6.6), (2.7, 9), (5.1, 6.6), (5.0, 2.2), (2.7, 0)]], 'L': [[(0.3, 0), (0.3, 9), (3.7, 8.8)]], 'E': [[(3.8, 0.1), (0.3, 0), (0.3, 9), (4.0, 8.9)], [(0.3, 4.4), (3.2, 4.3)]]}
    x = 3.5
    for ch in 'TO LET':             # the window's upright (x 82..86) goes down between the words
        if ch == ' ': x = 21.9; continue
        dy, a = r.uniform(-0.5, 0.5), r.uniform(-0.05, 0.05)
        for P in B[ch]: c.line([(x + u * cos(a) - v * sin(a) + r.uniform(-.12, .12), 5.0 + dy + v + u * sin(a)) for u, v in P], 1.6, smooth=5 if ch == 'O' else 0)
        x += {'T': 6.1, 'O': 6.4, 'L': 5.7, 'E': 6.0}[ch]
    c.ink('#bf4330', patch=0.3, soft=0.05); c.text('since', 16.2, 19.4, 7.4, font='SortsMillGoudy-Italic.ttf', anchor='rm'); c.text('1974', 22.2, 19.4, 7.4, font='SortsMillGoudy-Italic.ttf', anchor='lm'); c.ink('#5f584e', 0.95, patch=0.2, soft=0.02); c.save('tolet', grain=0.03)


if __name__ == '__main__':
    for n in sys.argv[1:] or ALL: ALL[n.replace('-', '_')]()
