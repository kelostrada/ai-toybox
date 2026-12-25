"""Package J: how a curtain hangs. Nothing but sums (numpy), so it can be looked at without Blender.

A half of a curtain is a strip of cloth with n folds. A place on it is (p, y): p counts folds from left to
right (whole numbers are the valleys, halves are the ridges), y is how far down it is, in picture units.
`Pleats.pt(p, y)` says where that place hangs, `Pleats.sheet()` gives a whole mesh with the texture going
with the cloth, not with the picture: a print disappears into the folds, as it does in life.
"""
import math
import numpy as np

TAU, PI = math.tau, math.pi
TILT = 13 * PI / 180
CT, ST = math.cos(TILT), math.sin(TILT)


def smooth(a, b, x):
    """0 at a, 1 at b (which may be the smaller one)."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Noise:
    """Soft bumps, about one high, one wide."""
    def __init__(s, seed): s.q = np.random.RandomState(seed).uniform(-1, 1, (64, 64))

    def __call__(s, x, y):
        x, y = np.asarray(x, float) + 1000.0, np.asarray(y, float) + 1000.0; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - i, y - j
        a, b = a * a * a * (a * (a * 6 - 15) + 10), b * b * b * (b * (b * 6 - 15) + 10); g = lambda u, v: s.q[(j + v) % 64, (i + u) % 64]
        return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b


def fbm(n, x, y, oct=3, k=0.5):
    t, a = 0, 1.0
    for i in range(oct): t = t + a * n(x * 2 ** i + 17 * i, y * 2 ** i + 5 * i); a *= k
    return t


class Pleats:
    """x0..x1 in picture units. `lead`: which side is the free edge ('r', 'l', or '' for none).
    deep: how far a ridge comes out (units of the bench). pinch: height where the heading is nipped together, 0 for none.
    wild: how much the folds differ. bulge: how round and full they are.
    drop, head: where the heading is (0: at the top of the window) and how tall it is; for half curtains."""

    def __init__(s, x0, x1, n, seed=1, deep=0.42, lead='r', pinch=12.5, wild=1.0, bulge=1.0, y0=-5.0, y1=130.0, d=0.0, crumple=1.0, split=0.45, flare=0.12, drop=0.0, head=1.0):
        s.x0, s.x1, s.n, s.lead, s.pinch, s.y0, s.y1, s.d, s.deep, s.bulge, s.crumple, s.flare, s.drop, s.head = x0, x1, n, lead, pinch, y0, y1, d, deep, bulge, crumple, flare, drop, head
        r = np.random.RandomState(seed); s.pad = 3; m = n + 2 * s.pad; q = s.q = (x1 - x0) / n; small = r.uniform(size=m) < 0.20 * wild
        s.top = x0 + (np.arange(m + 1) - s.pad) * q; o = wild * q * r.uniform(-0.17, 0.17, m + 1)         # each fold line strays a little from its ring, no more
        for i in np.where(small)[0]: o[i] += 0.09 * q; o[i + 1] -= 0.09 * q
        o[s.pad] = o[s.pad + n] = 0; s.low = s.top + o
        s.sway = wild * q * 0.07 * r.uniform(0.3, 1, m + 1); s.sl, s.sp = r.uniform(70, 170, m + 1), r.uniform(0, TAU, m + 1)
        s.sway[s.pad] = s.sway[s.pad + n] = 0 if wild == 0 else 0.15
        s.ridge = 1 + wild * r.uniform(-0.18, 0.22, m); s.ridge[small] *= 0.62; s.rl, s.rp = r.uniform(80, 200, m), r.uniform(0, TAU, m)
        s.valley = 1 + wild * r.uniform(-0.25, 0.2, m + 1)
        has = r.uniform(size=m) < split * wild; s.gk = np.where(has & ~small, r.uniform(0.16, 0.34, m), 0) * deep; s.go = r.uniform(-0.09, 0.09, m); up = r.uniform(size=m) < 0.6
        s.ga = np.where(up, r.uniform(30, 75, m), r.uniform(80, 105, m)); s.gb = np.where(up, r.uniform(90, 125, m), r.uniform(30, 60, m))
        s.bk = np.clip(1 + wild * r.uniform(-0.5, 0.5, m), 0.3, 1.6); s.n1, s.n2 = Noise(seed + 50), Noise(seed + 51)
        s.p0, s.p1 = (0.12 if lead == 'l' else -0.45), (n - 0.12 if lead == 'r' else n + 0.45)

    # where fold line i is at height y
    def line(s, i, y):
        h = smooth(58, 11, (y - s.drop) / s.head) if s.pinch else 0.0; return s.low[i] * (1 - h) + s.top[i] * h + s.sway[i] * np.sin(y / s.sl[i] * TAU + s.sp[i]) * (1 - h)

    def flat(s, p, y):
        """The cloth without its thickness: x (picture units) and depth (bench units)."""
        p, y = np.broadcast_arrays(np.asarray(p, float), np.asarray(y, float)); j = np.floor(p).astype(int); f = p - j; i = np.clip(j + s.pad, 1, len(s.low) - 3)
        a, b, c, e = s.line(i - 1, y), s.line(i, y), s.line(i + 1, y), s.line(i + 2, y); m0, m1 = (c - a) / 2, (e - b) / 2
        x = b * (2 * f ** 3 - 3 * f ** 2 + 1) + m0 * (f ** 3 - 2 * f ** 2 + f) + c * (3 * f ** 2 - 2 * f ** 3) + m1 * (f ** 3 - f ** 2); w = m0 * (1 - f) + m1 * f
        t = TAU * (f - 0.5); h = (y - s.drop) / s.head; nip = np.exp(-((h - s.pinch) / 7.0) ** 2) * (h > s.pinch) + (h <= s.pinch) * (0.45 + 0.55 * np.exp(-((h - s.pinch) / 6.0) ** 2)) if s.pinch else np.zeros_like(y)
        k = smooth(8, 46, h) if s.pinch else np.ones_like(y)
        cc = 0.055 * s.bulge * k - 0.125 * nip; bb = 0.055 * s.bulge * s.bk[i] * (0.25 + 0.75 * k) * (1 + 0.25 * smooth(60, 122, y))
        if s.lead: free = smooth(s.n - 0.5, s.n - 0.3, p) if s.lead == 'r' else smooth(0.5, 0.3, p); cc = cc * (1 - free) + 0.06 * free     # the free edge hangs straight from the heading down
        x = x + w * (cc * np.sin(t) + bb * np.sin(2 * t))
        A = s.deep * (0.62 + 0.38 * k) * (1 + s.flare * smooth(70, 124, y)); R = -A * s.ridge[i] * (1 + 0.13 * np.sin(y / s.rl[i] * TAU + s.rp[i]) * k) * (1 - 0.12 * nip); g = f * f * (3 - 2 * f)
        V = A * 0.78 * (s.valley[i] * (1 - g) + s.valley[i + 1] * g) * (0.45 + 0.55 * k); H = (0.5 + 0.5 * np.cos(t)) ** (1.0 + 0.5 * nip)
        d = V + (R - V) * H + s.gk[i] * smooth(s.ga[i], s.gb[i], y) * np.exp(-((f - 0.5 - s.go[i]) / 0.10) ** 2)
        if s.crumple:
            u = p * s.q / 10 * 1.9; e = s.crumple * (0.25 + 0.75 * k); d = d + e * 0.045 * fbm(s.n1, u * 0.9, y * 0.035, 3) + e * 0.018 * s.n2(u * 2.2 + y * 0.05, y * 0.16); x = x + e * 0.16 * s.n2(u * 0.5 + 9, y * 0.05)
        return x, d + s.d

    def pt(s, p, y, up=0.0):
        """Points on the bench (x, depth, height); `up` lifts them off the cloth."""
        p, y = np.broadcast_arrays(np.asarray(p, float), np.asarray(y, float)); x, d = s.flat(p, y); P = np.stack([x / 10, d, -y / 10 / CT], -1)
        if np.any(up): P = P + s.normal(p, y) * np.asarray(up)[..., None] if np.ndim(up) else P + s.normal(p, y) * up
        return P

    def normal(s, p, y, e=0.012):
        p, y = np.broadcast_arrays(np.asarray(p, float), np.asarray(y, float)); q = lambda a, b: s.pt(a, b); a = q(p + e, y) - q(p - e, y); b = q(p, y + 0.6) - q(p, y - 0.6); n = np.cross(b, a)
        n = n / np.maximum(np.linalg.norm(n, axis=-1), 1e-9)[..., None]; return np.where(n[..., 1:2] > 0, -n, n) if False else n

    def sheet(s, per=26, rows=96, p0=None, p1=None, y0=None, y1=None, up=0.0, unit=2.0, mode='ridge', first=0):
        """Points (rows, columns, 3), texture places (u, v) and cloth places (length, drop), both for every point.
        mode 'ridge': u counts folds from `first`, `unit` bench units of cloth to the fold: a motif keeps its shape on every ridge and the slack is lost in the valleys.
        mode 'arc': u is plain length in bench units. v is always the drop in bench units."""
        a, b = s.p0 if p0 is None else p0, s.p1 if p1 is None else p1; c, e = s.y0 if y0 is None else y0, s.y1 if y1 is None else y1
        p = np.linspace(a, b, max(3, int((b - a) * per) + 1)); y = np.linspace(c, e, rows); G, Y = np.meshgrid(p, y); P = s.pt(G, Y, up); L = s.length(p, y) if mode == 'ridge' else s.settled(p, y)
        if mode == 'ridge':
            k = np.arange(math.floor(a) - 1, math.ceil(b) + 1) + 0.5; q = np.linspace(k[0], k[-1], int((k[-1] - k[0]) * 40) + 1); M = s.length(q, y); U = np.empty_like(L)
            for r in range(rows): R = np.interp(k, q, M[r]); U[r] = slack(L[r], R, k, unit)
            U = U + first
        else: U = L
        return P, np.stack([U, Y / 10], -1), np.stack([L, Y / 10 / CT], -1)

    def settled(s, p, y):
        """The same as `length`, but every fold has as much cloth at the top as at the bottom (what is too much is taken up between the pinches), so a print runs straight down."""
        L = s.length(p, y); k = np.arange(math.floor(min(p[0], 0)) - 1, math.ceil(p[-1]) + 2).astype(float); a = s.length(k, y); r = s.length(k, np.linspace(s.drop + 62, max(s.drop + 70, 112), 8)).mean(0); return np.stack([np.interp(L[i], a[i], r) for i in range(len(L))])

    def length(s, p, y):
        """Cloth length from fold line 0 to every p (a rising row of numbers), for every y: (len(y), len(p))."""
        q = np.unique(np.r_[np.linspace(min(p[0], 0), max(p[-1], 0), int((max(p[-1], 0) - min(p[0], 0)) * 44) + 1), 0.0]); G, Y = np.meshgrid(q, y); x, d = s.flat(G, Y); C = np.cumsum(np.hypot(np.diff(x / 10, axis=1), np.diff(d, axis=1)), 1); C = np.c_[np.zeros(len(y)), C]
        out = np.empty((len(y), len(p)))
        for r in range(len(y)): out[r] = np.interp(p, q, C[r] - np.interp(0, q, C[r]))
        return out


class Flat(Pleats):
    """A cloth that hangs flat, x0..x1 in picture units; p is simply x in bench units. depth(x, y) says how far back it is, soft how lazily it hangs, taut down to where it is held straight."""
    def __init__(s, x0, x1, depth=None, y0=-5.0, y1=130.0, seed=1, soft=1.0, taut=-99.0): s.taut = taut; s.x0, s.x1, s.p0, s.p1, s.y0, s.y1, s.drop, s.f, s.soft, s.n1, s.n2, s.n = x0, x1, x0 / 10, x1 / 10, y0, y1, 0.0, depth, soft, Noise(seed), Noise(seed + 1), 0
    def flat(s, p, y):
        p, y = np.broadcast_arrays(np.asarray(p, float), np.asarray(y, float)); x = p * 10; d = s.soft * smooth(s.taut, s.taut + 34, y) * (0.10 * fbm(s.n1, x * 0.030, y * 0.022, 3) + 0.05 * s.n2(x * 0.11 + y * 0.03, y * 0.025)); return x, d + (s.f(x, y) if s.f else 0)
    def length(s, p, y): return np.tile(np.asarray(p, float), (len(y), 1))
    settled = length


def slack(L, R, k, unit):
    """Length along the cloth -> fold count, true to size round every ridge R[i] (which is k[i])."""
    i = np.clip(np.searchsorted(R, L) - 1, 0, len(R) - 2); D = R[i + 1] - R[i]; t = (L - R[i]) / D; e = D / unit; return k[i] + t * e + (1 - e) * smooth(0.30, 0.70, t)


# ---------- who hangs how ----------
# folds in a half, how deep, how wild, how full; `unit`: cloth in one fold (picture units), the width of one fold on the printed cloth
HANG = {
    'clock': dict(n=6, deep=0.56, wild=0.8, bulge=1.1, seed=4), 'trumpet': dict(n=7, deep=0.42, wild=0.9, seed=11, unit=19.0), 'piano': dict(n=7, deep=0.58, wild=0.8, bulge=1.15, seed=21),
    'cello': dict(n=6, deep=0.34, wild=0.9, seed=31), 'broom': dict(n=9, deep=0.40, wild=0.18, bulge=0.6, split=0, crumple=0.35, seed=41), 'glasses': dict(n=8, deep=0.50, wild=0.6, bulge=1.1, seed=51, crumple=0.7),
    'shower': dict(n=6, deep=0.34, wild=0.8, seed=61, unit=20.0), 'cradle': dict(n=6, deep=0.36, wild=0.8, seed=71, unit=20.0), 'snorer': dict(n=7, deep=0.40, wild=1.25, seed=81, unit=18.5, crumple=1.4),
    'gramophone': dict(n=6, deep=0.36, wild=0.9, seed=91, unit=23.0), 'tent': dict(n=5, deep=0.32, wild=1.0, seed=101, unit=18.5), 'leak': dict(n=9, deep=0.38, wild=0.9, seed=111, unit=24.0),
    'fish': dict(n=2, deep=0.30, wild=0.5, seed=121, split=0), 'ghost': dict(n=4, deep=0.34, wild=1.35, bulge=0.8, seed=131, unit=17.0, crumple=2.2), 'knitter': dict(n=5, deep=0.20, wild=0.6, bulge=0.6, split=0, seed=141, crumple=0.6),
    'accordion': dict(n=7, deep=0.24, wild=0.8, seed=151, drop=44.5, head=0.75, split=0.2),
}


def halves(who):
    """The left and the right piece, and how many folds the left one has (the print runs on from one to the other).
    The free edges are pushed about until they just cover the place where the game cuts (83 and 85), or stop just short of it where there is a gap."""
    h = dict(HANG[who]); n = h.pop('n'); h.pop('unit', 0); seed = h.pop('seed'); gap = {'leak': (6, 44), 'tent': (66, 104), 'fish': (30, 138), 'ghost': (58, 112)}.get(who); a, b = gap or (83, 85); left = 1 if who == 'leak' else n; ys = np.linspace(0, 122, 32)
    def fit(make, lead, want, x):
        for _ in range(4):
            q = make(x); p = np.linspace(q.n - 0.6, q.p1, 60) if lead == 'r' else np.linspace(q.p0, 0.6, 60); G, Y = np.meshgrid(p, ys); X = q.flat(G, Y)[0]; e = X.max(1) if lead == 'r' else X.min(1)
            x += want - ((e.max() if gap else e.min()) if lead == 'r' else (e.min() if gap else e.max()))
        return make(x)
    A = fit(lambda x: Pleats(-6 if who == 'leak' else 0, x, left, seed=seed, lead='r', **h), 'r', a - 0.1 if gap else a + 0.1, a + 1.0)
    B = fit(lambda x: Pleats(x, 168, n, seed=seed + 1000, lead='l', **h), 'l', b + 0.1 if gap else b - 0.1, b - 1.0)
    return A, B, left


# ---------- a look at it without Blender ----------

def preview(layers, w=168, h=122, ppu=4, light=(0.72, 0.80, -1.15), back=(0.29, 0.35, 0.55)):
    """layers: list of (P, colour (rows, cols, 3)). A rough picture: sun, sky, and darker in the depths."""
    W, H = int(w * ppu), int(h * ppu); im = np.tile(np.array(back), (H, W, 1)); xs, ys, ds, cs = [], [], [], []; l = -np.array(light) / np.linalg.norm(light)
    for P, C in layers:
        a = np.gradient(P, axis=1); b = np.gradient(P, axis=0); n = np.cross(b, a); n /= np.maximum(np.linalg.norm(n, axis=2), 1e-9)[..., None]; n = np.where((n @ np.array([0, -CT, ST]))[..., None] < 0, -n, n)
        dd = P[..., 1]; m = (dd - dd.min(1, keepdims=True)) / np.maximum(dd.max(1, keepdims=True) - dd.min(1, keepdims=True), 1e-6); s = np.clip(n @ l, 0, 1) * 0.95 * (1 - 0.75 * m ** 1.5) + 0.42 * (1 - 0.6 * m) * (0.75 + 0.25 * n[..., 2]); c = np.clip(C * s[..., None] * 1.15, 0, 1)
        xs.append((P[..., 0] * 10 * ppu).ravel()); ys.append((-(P[..., 2] * CT + P[..., 1] * ST) * 10 * ppu).ravel()); ds.append((P[..., 1] * CT - P[..., 2] * ST).ravel()); cs.append(c.reshape(-1, 3))
    x, y, d, c = np.concatenate(xs), np.concatenate(ys), np.concatenate(ds), np.concatenate(cs); k = (x >= 0) & (x < W) & (y >= 0) & (y < H); o = np.argsort(-d[k]); im[y[k][o].astype(int), x[k][o].astype(int)] = c[k][o]; return im
