"""Package J: what hangs in each of the 24 windows, closed. One sprite per flat, `drape-<flat>`.

The box is the window opening, (0, 0, 168, 122); the origin is its top left corner. E(x, y, d) is the place that shows up at (x, y).
How the folds hang is in `_cloth.py`, the printed cloths come out of `_drape_prints.py`.
The game cuts every picture in two (PART in windows.js) and squeezes the halves aside, so nothing crosses the cut but the rod.
"""
from outdoor import *
from _cloth import Pleats, Flat, Noise, fbm, smooth, slack, halves, HANG

W_, H_ = 168, 122


@cached
def brass(hexs='#f3c766', rough=0.27):
    """Rods, rings and buttons: lighter than real brass, there is little here for it to mirror."""
    n = Nodes('brass'); a = n.noise(n.loc(), 5, 4, 0.6); lw = n.add('LayerWeight', {'Blend': 0.4}).outputs[1]
    n.set(color=n.blend(0.25, n.blend(lw, lin(hexs), lin('#fff0c0')), n.ramp(a, [(0.3, '#a07a50'), (0.65, '#ffffff')]), 'MULTIPLY'), metal=0.55, rough=rough, spec=0.7, coat=0.35, coatr=0.12, normal=n.bump(a, 0.02, 0.2)); return n.m


BRASS = brass


# ---------- cloth ----------

def picture(n, name, vec, raw=False, clip=False):
    im = bpy.data.images.load(os.path.join(TEX, f'drape-{name}.png'), check_existing=True)
    im.alpha_mode = 'CHANNEL_PACKED'
    if raw: im.colorspace_settings.name = 'Non-Color'
    t = n.add('TexImage', {0: vec}); t.image = im; t.interpolation = 'Cubic'; t.extension = 'CLIP' if clip else 'REPEAT'; return t


@cached
def fabric(hexs='#ffffff', print_=None, pitch=0.075, weave=0.8, rough=0.9, sheen=0.3, spec=0.15, coat=0.0, coatr=0.2, tone=0.22, crease=0.4, nap=0.0, alpha=None, rep=None, dark=None):
    """Woven stuff. The print goes by uv, the threads go by the place on the cloth (`loc`), so both follow the folds."""
    n = Nodes('fabric'); L = n.loc(); w = n.add('SeparateColor', {0: picture(n, 'weave', n.scaled(L, 1 / (64 * pitch)), raw=True).outputs[0]})
    c = picture(n, print_, n.uv() if rep is None else n.scaled(L if rep[0] < 0 else n.uv(), (abs(rep[0]), rep[1], 1))).outputs[0] if print_ else lin(hexs)
    if print_ and hexs != '#ffffff': c = n.blend(1.0, c, hexs, 'MULTIPLY')
    c = n.blend(tone, c, n.ramp(w.outputs[1], [(0.0, dark or '#7a6a78'), (0.75, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.35 * weave, c, n.ramp(w.outputs[0], [(0.05, '#6a5a6a'), (0.55, '#ffffff')]), 'MULTIPLY')
    g = n.noise(n.scaled(L, (1.0, 0.45, 1)), 1.5, 3, 0.5); b = n.bump(g, 0.16, crease)
    if nap: f = n.noise(L, 30, 4, 0.7); b = n.bump(f, 0.03, nap, b); c = n.blend(0.30 * nap, c, n.ramp(f, [(0.25, '#8a7a88'), (0.65, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, sheen=sheen, sheenr=0.45, sheenc=lin(hexs) if not print_ else (1, 1, 1, 1), spec=spec, coat=coat, coatr=coatr, normal=n.bump(w.outputs[0], pitch * 0.30, weave, b))
    if alpha is not None: n.set(alpha=alpha)
    return n.m


@cached
def velvet(hexs, glow=0.9):
    """Dark where you look straight into it, light where it bends away."""
    n = Nodes('velvet'); L = n.loc(); a = n.noise(n.scaled(L, (1.2, 0.5, 1)), 1.4, 3, 0.6); f = n.noise(L, 46, 3, 0.7); lw = n.add('LayerWeight', {'Blend': 0.42}).outputs[1]
    c = n.blend(n.m1('MULTIPLY', lw, glow, clampd=True), mix(hexs, '#3a0a20', 0.08), mix(hexs, '#ffd0c4', 0.42)); c = n.blend(0.35, c, n.ramp(a, [(0.36, '#9a7a88'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.25, c, n.ramp(f, [(0.3, '#8a7a80'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.75, sheen=0.9, sheenr=0.32, sheenc=mix(hexs, '#ffe0d8', 0.55), spec=0.1, glow=0.10, glowc=lin(hexs), normal=n.bump(f, 0.02, 0.35, n.bump(a, 0.10, 0.3))); return n.m


@cached
def silk(hexs, print_=None, lift=0.35, pitch=0.045):
    """Shines along the folds. The pattern is only a change of shine."""
    n = Nodes('silk'); L = n.loc(); w = n.add('SeparateColor', {0: picture(n, 'weave', n.scaled(L, 1 / (64 * pitch)), raw=True).outputs[0]}); lw = n.add('LayerWeight', {'Blend': 0.35}).outputs[1]
    c = n.blend(n.m1('MULTIPLY', lw, 0.8, clampd=True), lin(hexs), mix(hexs, '#ffb0c8', 0.45)); r = 0.42
    if print_: m = picture(n, print_, n.uv(), raw=True).outputs[0]; c = n.blend(n.m1('MULTIPLY', m, lift), c, mix(hexs, '#ffd0c0', 0.75)); r = n.m1('SUBTRACT', 0.50, n.m1('MULTIPLY', m, 0.20))
    c = n.blend(0.14, c, n.ramp(w.outputs[1], [(0.0, '#7a5a78'), (0.7, '#ffffff')]), 'MULTIPLY'); g = n.noise(n.scaled(L, (1.0, 0.4, 1)), 1.6, 3, 0.5)
    n.set(color=c, rough=r, sheen=0.25, sheenr=0.3, spec=0.5, coat=0.12, coatr=0.35, normal=n.bump(w.outputs[0], 0.01, 0.35, n.bump(g, 0.14, 0.35))); return n.m


@cached
def goldthread(hexs='#e8b85a'):
    n = Nodes('goldthread'); L = n.loc(); a = n.noise(L, 26, 3, 0.7); n.set(color=n.blend(0.45, lin(hexs), n.ramp(a, [(0.3, '#8a5a30'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.36, metal=0.55, spec=0.6, sheen=0.2, normal=n.bump(a, 0.025, 0.9)); return n.m


def skin(P, U, K, mat, thick=0.035, col=None):
    """A sheet of points as cloth: U where the print goes, K where the threads go."""
    m, n = P.shape[:2]; F, _ = grid(m, n, False); F = F[:, ::-1]; o = mk(P.reshape(-1, 3), F, mat, uv=(U if U is not None else K).reshape(-1, 2)[F].reshape(-1, 2), col=None if col is None else col.reshape(-1, 4))
    if K is not None: o.data.attributes['loc'].data.foreach_set('vector', np.c_[K.reshape(-1, 2), np.zeros(m * n)].astype(np.float32).ravel())
    if thick: t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = thick; t.offset = -1
    return o


def bundle(Ps, r, mat, n=6, ends=True, col=None):
    """Many threads in one mesh. Ps: (threads, points, 3); r: one number, one per thread, or (threads, points)."""
    P = np.asarray(Ps, float); k, m, _ = P.shape; R = np.broadcast_to(np.asarray(r, float).reshape((-1, 1)) if np.ndim(r) == 1 else np.asarray(r, float), (k, m)).copy()
    T = np.gradient(P, axis=1); T /= np.maximum(np.linalg.norm(T, axis=2), 1e-9)[..., None]; S = np.where(np.abs(T[..., 1:2]) < 0.9, np.array([0.0, 1.0, 0.0]), np.array([1.0, 0.0, 0.0])); A = np.cross(T, S); A /= np.maximum(np.linalg.norm(A, axis=2), 1e-9)[..., None]; B = np.cross(T, A)
    if ends:
        q = lambda i, s, f: P[:, i:i + 1 or None] + s * T[:, i:i + 1 or None] * R[:, i:i + 1 or None, None] * f
        P = np.concatenate([q(0, -1, 0.75), P, q(-1, 1, 0.75)], 1); A = np.concatenate([A[:, :1], A, A[:, -1:]], 1); B = np.concatenate([B[:, :1], B, B[:, -1:]], 1); R = np.concatenate([R[:, :1] * 0.45, R, R[:, -1:] * 0.45], 1); m += 2
    a = np.arange(n) / n * TAU; V = P[:, :, None] + R[:, :, None, None] * (np.cos(a)[None, None, :, None] * A[:, :, None] + np.sin(a)[None, None, :, None] * B[:, :, None]); L = np.concatenate([np.zeros((k, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
    f, u = grid(m, n, True); o = (np.arange(k) * m * n)[:, None, None]; F = (f[None] + o).reshape(-1, 4); U = np.tile(u[None], (k, 1, 1, 1)).reshape(k, -1, 4, 2).copy(); i = f[:, 0] // n; U[:, :, 0, 1] = U[:, :, 1, 1] = L[:, i]; U[:, :, 2, 1] = U[:, :, 3, 1] = L[:, i + 1]
    F = [tuple(q) for q in F] + ([tuple(range(b, b + n))[::-1] for b in range(0, k * m * n, m * n)] + [tuple(range(b + (m - 1) * n, b + m * n)) for b in range(0, k * m * n, m * n)]); U = np.r_[U.reshape(-1, 2), np.zeros((2 * k * n, 2))]
    C = None if col is None else np.repeat(np.array([lin(c) for c in col]), m * n, 0); return mk(V.reshape(-1, 3), F, mat, uv=U, col=C)


def beads(places, r, mat, n=12, m=8, flat=(1, 1, 1)):
    """Many balls in one mesh."""
    a, p = np.arange(n) / n * TAU, np.linspace(-PI / 2, PI / 2, m); p[0] += 0.02; p[-1] -= 0.02; V = np.stack([np.outer(np.cos(p), np.cos(a)), np.outer(np.cos(p), np.sin(a)), np.outer(np.sin(p), np.ones(n))], 2).reshape(-1, 3) * np.array(flat); f, _ = grid(m, n, True); k = len(places)
    r = np.broadcast_to(np.asarray(r, float), (k,)); P = (np.asarray(places, float)[:, None] + V[None] * r[:, None, None]).reshape(-1, 3); F = (f[None] + (np.arange(k) * m * n)[:, None, None]).reshape(-1, 4); return mk(P, F, mat)


# ---------- things along a hem ----------

def along(C, y, step, a=None, b=None, off=0.5):
    """Places p on the cloth at height y, one every `step` picture units of cloth."""
    p = np.linspace(C.p0 if a is None else a, C.p1 if b is None else b, 900); L = C.length(p, np.array([float(y)]))[0]; k = np.arange(L[0] + step / 10 * off, L[-1], step / 10); return np.interp(k, L, p)


def band(C, y0, y1, mat, up=0.045, rows=7, per=30, thick=0.03, rep=None, a=None, b=None):
    """A ribbon sewn on across the folds. rep: (length, height) of one tile of its picture in bench units."""
    P, U, K = C.sheet(per=per, rows=rows, y0=y0, y1=y1, up=up, p0=a, p1=b, mode='arc'); V = np.stack([K[..., 0] / (rep[0] if rep else 1), 1 - (K[..., 1] - K[0, 0, 1]) / (rep[1] if rep else 1)], 2); return skin(P, V, K, mat, thick)


def stitches(C, y, mat, l=2.0, gap=1.5, r=0.026, up=0.05, a=None, b=None, slant=0.0):
    """Hand sewing: dashes of thread along the hem."""
    p = along(C, y, l + gap, a, b); q = along(C, y, l + gap, a, b, off=0.5 + l / (l + gap)); k = min(len(p), len(q)); p, q = p[:k], q[:k]; t = np.linspace(0, 1, 4)[None]; G = p[:, None] * (1 - t) + q[:, None] * t; Y = y + slant * (t - 0.5) + 0 * G
    return bundle(C.pt(G, Y, up - 0.035 * (2 * np.abs(t - 0.5) + 0 * G) ** 2), r, mat, n=6)


def upright(C, p, y0, y1, mat, l=2.0, gap=1.5, r=0.026, up=0.05):
    """The same, down the cloth along fold place p."""
    k = np.arange(y0, y1 - l, l + gap); t = np.linspace(0, 1, 4)[None]; Y = k[:, None] + l * t; return bundle(C.pt(np.full_like(Y, p), Y, up - 0.035 * (2 * np.abs(t - 0.5) + 0 * Y) ** 2), r, mat, n=6)


def cordon(C, y, r, mat, up=0.06, wave=0.0, step=1.2, twist=None):
    """A cord sewn along the cloth. wave: ric-rac."""
    p = along(C, y, step); Y = y + wave * np.where(np.arange(len(p)) % 2, 1, -1); return tube(C.pt(p, Y, up), r, mat, n=8, s=3 if wave else 2, flat=(1, 1) if not wave else (1.0, 0.45), side=None if not wave else (0, 0, 1))


def fringe(C, y0, y1, mat, step=0.95, r=0.05, up=0.05, seed=1, jag=0.5):
    p = along(C, y0, step); rn = np.random.RandomState(seed); t = np.linspace(0, 1, 6)[None]; Y = y0 + (y1 - y0 + rn.uniform(-jag, jag, (len(p), 1))) * t; G = p[:, None] + rn.uniform(-0.02, 0.02, (len(p), 1)) * t ** 2; return bundle(C.pt(G, Y, up + 0.04 * np.sin(t * 3) + rn.uniform(0, 0.05, (len(p), 1)) * t), r, mat, n=6)


def pompoms(places, r, cols, n=84, seed=3):
    """Woollen balls; one mesh for each colour."""
    i = np.arange(n); z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1); rn = np.random.RandomState(seed)
    for c in sorted(set(cols)):
        Q = np.array([p for p, k in zip(places, cols) if k == c]); f = rn.uniform(0.86, 1.10, (len(Q), n, 1)); e = D[None] + rn.normal(0, 0.10, (len(Q), n, 3)); P = np.stack([Q[:, None] + D[None] * r * 0.25, Q[:, None] + e * r * 0.65, Q[:, None] + e * r * f], 2).reshape(-1, 3, 3)
        m = felt(c, fuzz=0.6); beads(Q, r * 0.66, m); bundle(P, np.tile([r * 0.10, r * 0.125, r * 0.10], (len(P), 1)), m, n=5)


# ---------- the rod ----------

ROD = 7.4       # how far down it is


def rod(C, x0, x1, y=ROD, r=0.115, mat=None, rings=True, knob=(False, False), seed=1, d=None, ringm=None, R=0.255, bar=True):
    """A brass rod in front of the heading, and a ring on every ridge. Returns its depth."""
    mat = mat or BRASS(); ringm = ringm or mat; k = [i + 0.5 for i in range(C.n)]; yy = np.linspace(y - 5, y + 5, 9); G, Y = np.meshgrid(k, yy)
    if d is None: d = float(C.flat(G, Y)[1].min()) - r - 0.05
    if bar: tube([E(x0, y, d), E((x0 + x1) / 2, y, d), E(x1, y, d)], r, mat, n=16, s=2)
    for on_, x, s in ((knob[0], x0, -1), (knob[1], x1, 1)):
        if on_:
            with at(E(x, y, d), (0, s * PI / 2, 0)): lathe([(r, -0.15), (r * 1.55, -0.12), (r * 1.6, -0.02), (r * 1.05, 0.04), (r * 1.2, 0.08), (0.20, 0.17), (0.245, 0.29), (0.20, 0.42), (0.09, 0.50), (0.0, 0.51)], mat, n=22, s=2)
    if rings:
        rn = random.Random(seed); a = np.linspace(0, TAU, 26, endpoint=False)
        for p in k:
            x = float(C.flat(p, y + 2)[0]) / 10; t = rad(rn.uniform(44, 58)) * rn.choice((-1, 1)); c = E(0, y, d); u = v3(sin(t), cos(t), 0); o = v3(x, d, c[2] - (R - r - 0.055))
            ring([o + R * (cos(q) * u + sin(q) * v3(0, 0, 1)) for q in a], 0.042, ringm, n=8, s=1, side=v3(cos(t), -sin(t), 0))
    return d


def buttons(C, y, r, mat, up=0.02):
    """One on every pinch of the heading."""
    for i in range(C.n):
        p = i + 0.5; c = C.pt(p, y, up); n = C.normal(p, y)
        with at(m=basis(c, n)): lathe([(0.0, 0.10 * r / 0.13), (r * 0.55, 0.095 * r / 0.13), (r * 0.95, 0.045 * r / 0.13), (r, 0.0), (r * 0.8, -0.03)], mat, n=16, s=2)


# ---------- a pair of curtains ----------

def hang(C, mat, first=0, who=None, folds=None, hem=106.0, thread=None, rows=104, per=28, mode='ridge', y0=None, y1=None, thick=0.035, tile=(2, 2), shift=0.0):
    """One piece: the cloth, and a hem turned up and sewn down. mode 'arc': the print is a tile of `tile` bench units, laid by true length."""
    unit = HANG[who].get('unit', 20) / 10 if who else 2.0; n = folds or 1
    def lay(P, U, K): return (np.stack([(U[..., 0] + 1) / (n + 2), 1 - (U[..., 1] * 10 + 5) / 135], 2) if mode == 'ridge' else np.stack([(U[..., 0] + shift) / tile[0], 1 - U[..., 1] / tile[1]], 2))
    P, U, K = C.sheet(per=per, rows=rows, unit=unit, mode=mode, first=first, y0=y0, y1=y1); skin(P, lay(P, U, K), K, mat, thick)
    if hem:
        P, U, K = C.sheet(per=per, rows=16, unit=unit, mode=mode, first=first, y0=hem, y1=y1 or C.y1, up=0.045); skin(P, lay(P, U, K), K, mat, 0.045)
        if thread: stitches(C, hem + 1.3, thread, up=0.085)


def pair(who, mat, hem=106.0, thread=None, mode='ridge', button=None, rodm=None, ringm=None, y=ROD, **k):
    """Both halves with their rods. Returns the two cloths, for whatever is sewn on to them."""
    A, B, left = halves(who); n = left + HANG[who]['n']; gap = who in ('tent', 'leak'); d = None
    for C, f in ((A, 0), (B, left)): hang(C, mat, f, who, n, hem, thread, mode=mode, **k)
    if gap:         # two short rods that swing out from the wall, each with a knob on its end
        rod(A, -4, A.x1 - 6.5, y, mat=rodm, knob=(False, True), rings=who != 'leak', seed=5); rod(B, B.x0 + 6.5, W_ + 4, y, mat=rodm, knob=(True, False), seed=6)
    else: d = min(float(q.flat(np.arange(q.n) + 0.5, np.full(q.n, y + 2.0))[1].min()) for q in (A, B)) - 0.24; rod(A, -4, 84, y, mat=rodm, ringm=ringm, seed=5, d=d); rod(B, 84, W_ + 4, y, mat=rodm, ringm=ringm, seed=6, d=d)
    if button is not None:
        for C in (A, B): buttons(C, 13.2, 0.13, button)
    return A, B


def both(f):
    def g(A, B, *a, **k):
        for i, C in enumerate((A, B)): f(C, i, *a, **k)
    return g


# ---------- the flats ----------

def clock():
    """O. Halvorsen: thick red wool, and stars from home along the hem."""
    A, B = pair('clock', fabric('#cf5540', pitch=0.105, weave=0.9, rough=0.95, sheen=0.45, nap=0.5, crease=0.55), hem=None, mode='arc', button=BRASS())
    for C in (A, B): band(C, 94.5, 110.2, fabric(print_='nordic', pitch=0.074, weave=0.25, tone=0.1, rough=0.9), rep=(26 * 0.074, 21 * 0.074), up=0.05); cordon(C, 94.2, 0.055, goldthread(), up=0.075); cordon(C, 110.5, 0.055, goldthread(), up=0.075); stitches(C, 114.6, goldthread(), l=2.4, gap=1.9, up=0.03)


def leak():
    """Mrs. Adeyemi: spots, some of them dripping, and an edge like her umbrella's."""
    A, B = pair('leak', fabric(print_='dots', weave=0.6), hem=None, button=gloss('#cc5a34', rough=0.3)); m, w = fabric('#cc5a34', weave=0.7), yarn('#fff3d2', twist=5)
    for C in (A, B): edging(C, lambda p, L: 107.5 - 6.5 * np.abs(np.cos(p * TAU)) ** 0.7, m, w); stitches(C, 111.5, w, l=1.8, gap=1.7, up=0.09)


def edging(C, top, mat, edge=None, up=0.055, y1=128.0, rows=9, r=0.055, per=40, stitch=None):
    """A band along the hem whose upper edge is cut to a line: top(p, length along the cloth in picture units) -> y."""
    p = np.linspace(C.p0, C.p1, int((C.p1 - C.p0) * per) + 1); L = C.length(p, np.array([112.0]))[0] * 10; T = np.asarray(top(p, L), float); Y = T[None] + (y1 - T[None]) * np.linspace(0, 1, rows)[:, None] ** 1.3; G = np.tile(p, (rows, 1))
    skin(C.pt(G, Y, up), None, np.stack([np.tile(L / 10, (rows, 1)), Y / 10], 2), mat, 0.05)
    if edge is not None: tube(C.pt(p[::2], T[::2], up + 0.02), r, edge, n=7, raw=True)
    if stitch is not None:
        k = np.arange(0, len(p) - 3, 5)[:, None] + np.arange(4)[None] * 0.8; q = np.interp(k, np.arange(len(p)), p); y = np.interp(q, p, T) + 1.7; bundle(C.pt(q, y, up + 0.045), 0.026, stitch, n=6)


def trumpet():
    """Concha Reyes: stripes with pompoms, because why not."""
    A, B = pair('trumpet', fabric(print_='stripes', weave=0.7, pitch=0.08), hem=None, button=gloss('#e4603e', rough=0.3)); P, C_ = [], []
    for C in (A, B):
        band(C, 99.6, 104.2, fabric('#e4603e', pitch=0.09, weave=0.9), up=0.05); cordon(C, 101.9, 0.045, yarn('#fff0cf', twist=6), up=0.09, wave=0.95, step=1.7)
        q = along(C, 104, 6.6); c = C.pt(q, 108.4, 0.20); P += list(c); C_ += [('#f4c44c', '#fff0cf', '#e4603e')[i % 3] for i in range(len(q))]; t = np.linspace(0, 1, 3)[None]; bundle(C.pt(q[:, None] + 0 * t, 103.8 + 3.0 * t, 0.06 + 0.12 * t), 0.035, yarn('#fff0cf'), n=5)
    pompoms(P, 0.235, C_)


def piano():
    """Teodor Blum: concert-hall velvet, gold fringe, and his one nocturne in gold thread along the hem."""
    v = velvet('#ab3f58'); A, B = pair('piano', v, hem=None, mode='arc', button=goldthread())
    for i, C in enumerate((A, B)): staffband(C, i); cordon(C, 107.4, 0.075, goldthread(), up=0.07); fringe(C, 107.8, 116.5, goldthread('#e2ae50'), step=0.92, r=0.047, seed=i + 1)


@cached
def embroidery(hexs, print_):
    """Gold thread where the picture is white, nothing at all where it is black."""
    n = Nodes('embroidery'); t = picture(n, print_, n.uv(), raw=True); g = n.noise(n.loc(), 26, 3, 0.7)
    n.set(color=n.blend(0.35, lin(hexs), n.ramp(g, [(0.3, '#8a5a30'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.36, metal=0.5, spec=0.6, alpha=n.m1('GREATER_THAN', t.outputs[0], 0.35), normal=n.bump(t.outputs[0], 0.05, 0.6, n.bump(g, 0.02, 0.8))); return n.m


def staffband(C, i, y0=90.5, h=15.0, l=192.0):
    P, U, K = C.sheet(per=34, rows=9, y0=y0, y1=y0 + h, up=0.028, mode='arc'); L = K[..., 0] * 10 + (0 if i == 0 else l * 0.93); skin(P, np.stack([L / l, 1 - (K[..., 1] - K[0, 0, 1]) / (h / 10)], 2), K, embroidery('#f0c264', print_='staff'), 0)


def cello():
    """Wren Castellanos: checked linen with a few hearts, coral ric-rac."""
    A, B = pair('cello', fabric(print_='check-coral', weave=0.75, pitch=0.06, tone=0.12), hem=None, mode='arc', tile=(6, 6), button=wood('#c98a5a', axis=0))
    for C in (A, B): band(C, 99.8, 107.6, fabric('#fbead2', pitch=0.06), up=0.05); cordon(C, 103.7, 0.075, yarn('#d9583f', twist=5), up=0.09, wave=1.5, step=2.5); cordon(C, 99.7, 0.045, yarn('#e88a6c', twist=5), up=0.055); cordon(C, 107.8, 0.05, yarn('#e88a6c', twist=5), up=0.05); stitches(C, 98.6, yarn('#d9583f'), l=1.7, gap=1.5, up=0.03); stitches(C, 108.9, yarn('#d9583f'), l=1.7, gap=1.5, up=0.03)


def broom():
    """Mr. Osgood: herring-bone, pleated with a ruler. Mended once, very neatly, with what was left of his dressing gown."""
    A, B = pair('broom', fabric(print_='tweed', weave=0.5, pitch=0.055, nap=0.35, rough=0.95, tone=0.1), hem=None, mode='arc', tile=(4.4, 4.4), button=gloss('#5a3a28', rough=0.35)); g = fabric('#567a45', pitch=0.05, weave=1.0)
    for C in (A, B): band(C, 95.5, 100.0, g, up=0.045); band(C, 102.2, 104.2, g, up=0.045); stitches(C, 110.0, yarn('#d9c890'), l=1.3, gap=1.3, up=0.03)
    patch(A, 3.17, 4.80, 60.5, 77.5, fabric(print_='tartan', pitch=0.07, weave=0.8, tone=0.15), yarn('#fff0c4'), uv=(0.0, 0.0, 1.62, 1.31))


def patch(C, p0, p1, y0, y1, mat, thread, up=0.06, uv=None, cross=False, seed=3):
    """A mended place: a square of other cloth, and the thread it was sewn on with."""
    P, U, K = C.sheet(per=34, rows=16, p0=p0, p1=p1, y0=y0, y1=y1, up=up, mode='arc'); m, n = P.shape[:2]; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(1, 0, m)); V = np.stack([u, v], 2) if uv is None else np.stack([uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1])], 2); skin(P, V, K, mat, 0.05)
    rn = random.Random(seed); q = lambda k: rn.uniform(-k, k); L = float(C.length(np.array([p0, p1]), np.array([(y0 + y1) / 2]))[0] @ np.array([-1, 1])) * 10; S = []; a = 1.25
    for i in range(int(L / 2.6) + 1): p = p0 + (p1 - p0) * (i + 0.5) / (int(L / 2.6) + 1); S += [((p + q(.02), y + s * -a), (p + q(.02), y + s * a)) for y, s in ((y0, -1), (y1, 1))]
    for i in range(int((y1 - y0) / 2.6) + 1): y = y0 + (y1 - y0) * (i + 0.5) / (int((y1 - y0) / 2.6) + 1); e = a / L * (p1 - p0); S += [((p - e, y + q(.2)), (p + e, y + q(.2))) for p in (p0, p1)]
    t = np.linspace(0, 1, 4)[None]; S = np.array(S); G = S[:, 0, :1] * (1 - t) + S[:, 1, :1] * t; Y = S[:, 0, 1:] * (1 - t) + S[:, 1, 1:] * t; bundle(C.pt(G, Y, up + 0.045 - 0.05 * (2 * np.abs(t - 0.5) + 0 * G) ** 2), 0.034, thread, n=6)


def glasses():
    """Oriane Duval: silk with glasses woven into it, gold braid, and a drop of crystal wherever there is room for one."""
    A, B = pair('glasses', silk('#a5478c', print_='damask', lift=0.5), hem=None, mode='arc', tile=(2, 3), button=gloss('#ffe9b8', rough=0.12)); g = goldthread(); cr = crystal('#fff0d8')
    for C in (A, B):
        band(C, 96.0, 98.6, g, up=0.04); cordon(C, 95.6, 0.05, g, up=0.06); cordon(C, 99.0, 0.05, g, up=0.06); cordon(C, 101.4, 0.04, g, up=0.05); q = along(C, 101, 4.1); drops_(C, q, 102.0, cr, g)


@cached
def crystal(hexs):
    """Cut glass that is bright by itself: there is nothing in this theatre for it to catch."""
    n = Nodes('crystal'); lw = n.add('LayerWeight', {'Blend': 0.5}).outputs[1]; n.set(color=n.blend(lw, lin(hexs), lin('#f2b8d8')), rough=0.06, spec=0.8, coat=1.0, coatr=0.03, trans=0.25, ior=1.5, glow=0.12, glowc=lin(hexs)); return n.m


def drops_(C, q, y, mat, wire, l=(4.6, 6.4)):
    """Tear-drops hanging in a row, long and short by turns."""
    V = np.array([(0.0, 0.0), (0.035, -0.02), (0.05, -0.10), (0.11, -0.24), (0.155, -0.36), (0.13, -0.47), (0.06, -0.53), (0.0, -0.545)]); n = 8; a = np.arange(n) / n * TAU; R = np.stack([np.outer(np.maximum(V[:, 0], 0.002), np.cos(a)), np.outer(np.maximum(V[:, 0], 0.002), np.sin(a)), np.outer(V[:, 1], np.ones(n))], 2); f, _ = grid(len(V), n, True); P, F, T, S = [], [], [], []
    for i, p in enumerate(q):
        d = l[i % 2] / 10; o = C.pt(p, y, 0.13); o[1] -= 0.02; T.append([C.pt(p, y - 0.6, 0.04), o, o - v3(0, 0, d - 0.42)]); S.append(o - v3(0, 0, 0.06)); P.append((R + (o - v3(0, 0, d - 0.44))).reshape(-1, 3)); F.append(f + i * len(V) * n)
    mk(np.concatenate(P), np.concatenate(F), mat, smooth=False); bundle(T, 0.018, wire, n=5, ends=False); beads(S, 0.055, mat, n=8, m=6)


def shower():
    """Big Anselm: oilcloth, a bit wet, with foam along the bottom."""
    A, B = pair('shower', fabric(print_='fishes', weave=0.22, rough=0.32, sheen=0.0, spec=0.45, coat=0.55, coatr=0.12, crease=0.6, tone=0.06), hem=None, ringm=None, button=gloss('#fff8ee', rough=0.2)); rn = random.Random(5); Q, R = [], []
    for C in (A, B):
        L = C.length(np.array([C.p0, C.p1]), np.array([112.]))[0]; n = int((L[1] - L[0]) * 10 * 3.0)
        for i in range(n):
            p = rn.uniform(C.p0, C.p1); h = 5.0 + 5.5 * max(0, sin(p * 2.1 + C.x0) * 0.6 + 0.4 * sin(p * 5.3)); y = 121 - h * rn.random() ** 0.8; r = rn.uniform(0.09, 0.27) * (1.15 - 0.45 * (121 - y) / 11); Q.append(C.pt(p, y, r * 0.35)); R.append(r)
        for i in range(5):       # a dab of it higher up, sliding
            p, y = rn.randint(0, C.n - 1) + rn.uniform(0.35, 0.65), rn.uniform(60, 100)
            for j in range(9): a, b = rn.uniform(-1, 1), rn.random(); r = rn.uniform(0.09, 0.17) * (1.1 - 0.5 * b); Q.append(C.pt(p + a * 0.09 * (1.2 - b), y - b * 4.2, r * 0.3)); R.append(r)
    beads(Q, R, foam(), n=14, m=10)
    for C in (A, B):        # drops of water, running
        D = [(rn.randint(0, C.n - 1) + rn.uniform(0.3, 0.7), rn.uniform(20, 92), rn.uniform(0.045, 0.085)) for _ in range(26)]; beads([C.pt(p, y, 0.012) for p, y, r in D], [r for _, _, r in D], water(), n=12, m=8, flat=(0.85, 0.5, 1.15))


@cached
def foam():
    n = Nodes('foam'); a = n.noise(n.loc(), 14, 3, 0.6); n.set(color=n.blend(0.12, lin('#ffffff'), lin('#cfeef0')), rough=0.35, sss=0.4, sssr=(0.6, 0.8, 1.0), ssss=0.2, spec=0.4, coat=0.3, coatr=0.2, normal=n.bump(a, 0.02, 0.4)); return n.m


@cached
def water(hexs='#e6fbff'):
    n = Nodes('water'); lw = n.add('LayerWeight', {'Blend': 0.35}).outputs[1]; n.set(color=n.blend(lw, lin('#8fd0d0'), lin(hexs)), rough=0.04, spec=0.8, coat=1.0, coatr=0.02); return n.m


def cradle():
    """For June: sleeping stars over two banks of clouds."""
    A, B = pair('cradle', fabric(print_='stars', weave=0.6, sheen=0.4), hem=None, button=felt('#fff7e6'))
    def bank(C, y, seed, big):      # round heads, big and small, cut so that they are round to whoever stands in the street
        rn = random.Random(seed); H = []; x = -9.0; i = seed
        while x < 178: r = big * (1.0, 0.70, 0.86, 0.62, 1.10, 0.76)[i % 6]; H.append((x + r * 0.74, y - (r - big) * 0.35, r)); x += r * 1.48; i += 1
        X = lambda p: C.flat(p, np.full_like(p, y))[0]; return lambda p, L: np.min([np.where(np.abs((X(p) - x) / r) < 1, h - r * 0.92 * np.sqrt(np.maximum(0, 1 - ((X(p) - x) / r) ** 2)), y + 3) for x, h, r in H], 0)
    for C in (A, B): edging(C, bank(C, 107.0, 2, 9.0), felt('#b9a4ec', scale=0.7), None, up=0.05, per=90); edging(C, bank(C, 115.0, 5, 8.0), felt('#fffaf4', scale=0.7), None, up=0.11, per=90, stitch=yarn('#b7a4e0'))


def snorer():
    """Uncle Bela: the same ticking as his mattress. Mended with a bit of his quilt. A button is missing and nobody minds."""
    A, B = pair('snorer', fabric(print_='ticking', weave=0.7, nap=0.2, crease=0.7), hem=104.5, thread=None); w = yarn('#fbf1cf', twist=5); bt = wood('#c9925c', axis=0)
    for C in (A, B):
        buttons_some(C, 13.2, 0.14, bt, skip=(4,) if C is B else ()); q = along(C, 105, 3.6); t = np.linspace(0, 1, 4)[None]; G = q[:, None] + 0 * t; bundle(C.pt(G, 102.6 + 4.6 * t, 0.10 - 0.07 * (2 * np.abs(t - 0.5) + 0 * G) ** 2), 0.045, w, n=6); cordon(C, 107.2, 0.04, w, up=0.075)
    patch(B, 2.10, 3.92, 60, 79, fabric(print_='patch', weave=0.6, pitch=0.07), w)


def buttons_some(C, y, r, mat, skip=()):
    for i in range(C.n):
        if i in skip:      # only its thread is left
            q = C.pt(i + 0.5, y, 0.02); bundle([[q, q + v3(0.03, -0.08, -0.10), q + v3(0.10, -0.10, -0.26)], [q, q + v3(-0.04, -0.08, -0.07), q + v3(-0.05, -0.10, -0.18)]], 0.02, yarn('#fbf1cf'), n=5); continue
        c = C.pt(i + 0.5, y, 0.02); n = C.normal(i + 0.5, y)
        with at(m=basis(c, n)):
            lathe([(0.0, 0.06), (r * 0.6, 0.06), (r * 0.9, 0.09), (r * 1.05, 0.05), (r, -0.02)], mat, n=16, s=2)
            for a in (0.8, 2.4, 3.9, 5.5): ball((cos(a) * r * 0.33, sin(a) * r * 0.33, 0.062), (0.022, 0.022, 0.01), clay('#5a3a28', sss=0), n=6, m=5)


def gramophone():
    """The Okonkwos: her dress of 1961, all over again, with tassels."""
    A, B = pair('gramophone', fabric(print_='floral', weave=0.65), hem=None, button=gloss('#bd4430', rough=0.3)); r, g, y = fabric('#c24a34', pitch=0.08, weave=0.9), yarn('#ffe2a0', twist=6), yarn('#e6a848', twist=6)
    for C in (A, B):
        band(C, 99.2, 106.2, r, up=0.05); cordon(C, 98.9, 0.045, g, up=0.07); cordon(C, 106.5, 0.045, g, up=0.07); q = along(C, 102.7, 4.4); beads(C.pt(q, 102.7, 0.075), 0.115, felt('#ffe2a0'), n=12, m=8, flat=(1, 0.45, 1)); tassels(C, along(C, 107, 5.6), 106.8, y, yarn('#c24a34', twist=6), g)


def tassels(C, q, y, a, b, tie, l=0.66, r=0.10, k=9):
    """Little skirts of thread on a string."""
    H, S, N = [[], []], [], []
    for i, p in enumerate(q):
        o = C.pt(p, y + 1.4, 0.15); S.append(o + v3(0, 0, 0.02)); N.append([o + v3(cos(t) * r * 0.75, sin(t) * r * 0.75, -0.17) for t in np.linspace(0, TAU, 9)])
        for j in range(k): t = j / k * TAU; H[i % 2].append([o, o + v3(cos(t) * r * 0.7, sin(t) * r * 0.7, -0.10), o + v3(cos(t) * r * 0.62, sin(t) * r * 0.62, -0.18), o + v3(cos(t) * r * 1.0, sin(t) * r * 1.0, -0.36), o + v3(cos(t) * r * 1.35, sin(t) * r * 1.35, -l)])
    for h, m in zip(H, (a, b)):
        if h: bundle(h, 0.036, m, n=5)
    beads(S, 0.085, tie, n=10, m=7); bundle(N, 0.024, tie, n=5)


def tent():
    """Milo, aged six: rockets. He drew the edge of the moon along the bottom himself."""
    A, B = pair('tent', fabric(print_='rockets', weave=0.6), hem=None, button=gloss('#e2503a', rough=0.3)); m = felt('#f3ead2', scale=0.8)
    hill = lambda p, L: 109.5 - 3.0 * np.sin(L / 13.0 + 1) - 1.8 * np.sin(L / 5.1) - 1.0 * np.abs(np.sin(L / 8.0))
    for C in (A, B):
        edging(C, hill, m, yarn('#fff6d8'), up=0.06, r=0.045); rn = random.Random(int(C.x0) + 3); L0, L1 = C.length(np.array([C.p0, C.p1]), np.array([115.]))[0]
        for i in range(int((L1 - L0) / 1.15)):    # craters
            l = L0 + 0.5 + i * 1.15 + rn.uniform(-.2, .2); p = float(np.interp(l, *(lambda q: (C.length(q, np.array([115.]))[0], q))(np.linspace(C.p0, C.p1, 300)))); y = 114.5 + rn.uniform(-1.5, 2.5); r = rn.uniform(1.0, 1.9); a = np.linspace(0, TAU, 14, endpoint=False); k = (C.n / ((L1 - L0) * 10)); ring(C.pt(p + np.cos(a) * r * k, y + np.sin(a) * r * 0.8, 0.085), 0.05, felt('#d9ccb0', scale=0.8), n=7, s=1)


# ---------- shapes of felt, padded and sewn on to a flat cloth ----------

def turned(P, a, c=(0, 0), at_=(0, 0), k=1.0):
    P = (np.asarray(P, float) - c) * k; return np.stack([P[:, 0] * cos(a) - P[:, 1] * sin(a) + at_[0], P[:, 0] * sin(a) + P[:, 1] * cos(a) + at_[1]], 1)


def puff(C, pts, mat, h=0.09, up=0.03, c=None, rings=6, thread=None, inset=0.84, r=0.024, smooth_=4):
    """pts: its outline in picture units, clockwise on the picture; c: a place that sees every point of it."""
    Q = spline(np.c_[np.asarray(pts, float), np.zeros(len(pts))], smooth_, True)[:, :2] if smooth_ else np.asarray(pts, float); c = Q.mean(0) if c is None else np.asarray(c, float); t = np.r_[np.linspace(0.02, 1, rings), 1.0]; H = up + h * np.sqrt(np.maximum(0, 1 - (t * 0.97) ** 4)); H[-1] = -0.01
    G = c + t[:, None, None] * (Q[None] - c); P = C.pt(G[..., 0] / 10, G[..., 1], np.repeat(H[:, None], len(Q), 1)); o = loft(P, mat, cap=(True, False)); o.data.attributes['loc'].data.foreach_set('vector', np.c_[G.reshape(-1, 2) / 10, np.zeros(G.shape[0] * G.shape[1])].astype(np.float32).ravel())
    if thread is not None: seam(C, c + inset * (Q - c), thread, up + h * math.sqrt(1 - (inset * 0.97) ** 4) + 0.012, r=r)


def seam(C, P, mat, up=0.05, l=1.5, gap=1.1, r=0.024, closed=True):
    """Hand stitches along any line on a flat cloth (picture units)."""
    P = np.asarray(P, float); P = np.r_[P, P[:1]] if closed else P; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, int(round(L[-1] / (l + gap)))); q = L[-1] / n; k = (np.arange(n)[:, None] + np.linspace(0, l / (l + gap), 4)[None] + 0.2) * q; k = np.minimum(k, L[-1]); X, Y = np.interp(k, L, P[:, 0]), np.interp(k, L, P[:, 1]); t = np.linspace(-1, 1, 4)[None] + 0 * X
    bundle(C.pt(X / 10, Y, up - 0.03 * t ** 2), r, mat, n=6)


def starline(r, n=5, inner=0.56, rot=0.0): return [(sin(i / (2 * n) * TAU + rot) * (r if i % 2 == 0 else r * inner), -cos(i / (2 * n) * TAU + rot) * (r if i % 2 == 0 else r * inner)) for i in range(2 * n)]


def heartline(k=1.0): return [(x * k, y * k) for x, y in ((0, -1.6), (1.4, -2.9), (3.0, -2.4), (3.3, -0.6), (1.9, 1.6), (0, 3.4), (-1.9, 1.6), (-3.3, -0.6), (-3.0, -2.4), (-1.4, -2.9))]


def asleep(C, x, y, k, up, ink, cheek):
    """Two closed eyes, a small smile, warm cheeks."""
    t = np.linspace(0, 1, 7); q = lambda P: C.pt(np.array([a for a, _ in P]) / 10, np.array([b for _, b in P]), up)
    for s_ in (-1, 1): tube(q([(x + s_ * 1.7 * k + (u - 0.5) * 1.7 * k, y - 0.2 * k + sin(u * PI) * 0.55 * k) for u in t]), 0.030 * k, ink, n=6, raw=True); puff(C, [(x + s_ * 2.55 * k + cos(a) * 0.62 * k, y + 1.35 * k + sin(a) * 0.5 * k) for a in np.linspace(0, TAU, 10, endpoint=False)], cheek, h=0.02, up=up - 0.01, smooth_=0, rings=3)
    tube(q([(x + (u - 0.5) * 1.5 * k, y + 1.0 * k + sin(u * PI) * 0.6 * k) for u in t]), 0.028 * k, ink, n=6, raw=True)


# ---------- roller blinds ----------

@cached
def nightcloth(hexs='#5c68bd', print_='blind-stars'):
    """Blue linen with stars of gold leaf, and somebody's chalk lines between them."""
    n = Nodes('nightcloth'); L = n.loc(); w = n.add('SeparateColor', {0: picture(n, 'weave', n.scaled(L, 1 / (64 * 0.06)), raw=True).outputs[0]}); m = picture(n, print_, n.uv(), raw=True).outputs[0]; g = n.ramp(m, [(0.55, '#000000'), (0.74, '#ffffff')]); h = n.ramp(m, [(0.12, '#000000'), (0.26, '#ffffff')])
    c = n.blend(0.16, lin(hexs), n.ramp(w.outputs[1], [(0.0, '#7a6a98'), (0.75, '#ffffff')]), 'MULTIPLY'); c = n.blend(h, c, '#cbd6fb'); c = n.blend(g, c, '#ffdc84'); a = n.noise(L, 9, 3, 0.7)
    n.set(color=c, rough=n.m1('SUBTRACT', 0.88, n.m1('MULTIPLY', g, 0.5)), metal=n.m1('MULTIPLY', g, 0.35), sheen=0.3, sheenr=0.45, spec=0.3, glowc=n.blend(1.0, g, '#ffcf66', 'MULTIPLY'), glow=0.30, normal=n.bump(n.m1('MULTIPLY', g, a), 0.03, 0.5, n.bump(w.outputs[0], 0.018, 0.6))); return n.m


def blind(mat, slat='#bf8a56', pull='#fff0cf', thread=None, seed=1, x0=5.0, x1=163.0, y1=107.6, px=74.0, ringm=None):
    """A roller blind: the roller, the cloth (print: once over the whole of it), a wooden slat, and a cord with a ring to pull it down by. Returns the cloth."""
    C = Flat(x0, x1, lambda x, y: 0.05 * np.cos(x / 9.0) * smooth(70, 112, y), y0=1.0, y1=y1 + 1.5, seed=seed, taut=6); P, U, K = C.sheet(per=12, rows=96, mode='arc'); skin(P, np.stack([(U[..., 0] * 10 - 5) / 158, 1 - U[..., 1] * 10 / 116], 2), K, mat, 0.035)
    w = wood(slat, axis=0); br = BRASS(); tube([E(x0 - 0.8, 2.2, 0.36), E(x1 + 0.8, 2.2, 0.36)], 0.24, w, n=20, s=1)
    if thread is not None:       # the hem that holds the slat, and one down either side
        stitches(C, y1 - 3.2, thread, l=1.7, gap=1.3, up=0.02)
        for p in (x0 / 10 + 0.17, x1 / 10 - 0.17): upright(C, p, 7, y1 - 4, thread, l=1.7, gap=1.3, up=0.02)
    R = []
    for x in np.linspace(x0 - 0.5, x1 + 0.5, 60):
        e = min(x - x0 + 0.5, x1 + 0.5 - x); k = 1 - 0.35 * max(0, 1 - e / 1.2) ** 2; y, h, t = y1 + 3.0, 3.1 * k, 0.10 * k; R.append([E(x, y + h * sy, -0.13 + t * sx) for sx, sy in ((1, -0.86), (0.6, -1.0), (-0.6, -1.0), (-1.05, -0.72), (-1.25, 0), (-1.05, 0.72), (-0.6, 1.0), (0.6, 1.0), (1, 0.86))])
    loft(R, w)
    for x in (x0 + 4.0, x1 - 4.0): puff(Flat(0, 168, lambda a, b: -0.255 + 0 * a, soft=0), [(x + cos(a) * 1.0, y1 + 3.0 + sin(a) * 1.0) for a in np.linspace(0, TAU, 14, endpoint=False)], br, h=0.06, up=0.0, smooth_=0)
    y = y1 + 3.0; c = yarn(pull, twist=8); ball(E(px, y, -0.28), 0.085, br, n=16, m=10); tube([E(px, y, -0.30), E(px + 0.15, y + 2.4, -0.42), E(px, y + 5.0, -0.36), E(px, y + 6.6, -0.34)], 0.042, c, n=8); ball(E(px, y + 6.7, -0.34), 0.075, c, n=12, m=8)
    a = np.linspace(0, TAU, 28, endpoint=False); ring([E(px + cos(q) * 1.65, y + 8.6 + sin(q) * 1.65, -0.34) for q in a], 0.05, ringm or br, n=10, s=1, side=(0, 1, 0)); return C


def astronomer():
    """Gold stars, chalk lines from one to the next, and a star of her own among them."""
    C = blind(nightcloth('#5c68bd'), thread=yarn('#c3cdf6'), seed=3); f = felt('#ffd768', scale=0.8); x, y = 117.6, 77.5
    puff(C, turned(starline(8.6), 0.16, at_=(x, y)), f, h=0.16, thread=yarn('#fff3cf'), inset=0.80, r=0.03); asleep(C, x + 0.1, y - 0.6, 1.0, 0.185, clay('#5a4436', sss=0), felt('#ff9f8a'))


def tap():
    """Stripes, and how the dance goes."""
    C = blind(fabric(print_='blind-stripes', weave=0.6, pitch=0.07), thread=None, seed=7); cream, red = felt('#fff4dc', scale=0.8), yarn('#d9503c', twist=5)
    band(C, 71.0, 100.5, cream, up=0.04, per=10, rows=14, thick=0.05); cordon(C, 71.0, 0.08, red, up=0.07); cordon(C, 100.5, 0.08, red, up=0.07); gold = BRASS(); cols = felt('#5f6cc4', scale=0.8), felt('#b063bf', scale=0.8)
    toe = [(0.4, -1.9), (2.4, -2.7), (5.0, -2.5), (6.9, -1.0), (7.0, 0.9), (5.4, 2.2), (3.0, 2.1), (0.8, 1.5), (0.0, 0.0)]; heel = [(-3.9, -1.8), (-1.6, -1.9), (-0.9, 0), (-1.6, 1.8), (-3.9, 1.7), (-5.0, 0)]
    for x, y, a, k in [(14, 92.0, -.06, 0), (27, 79.5, .06, 1), (41, 91.5, -.10, 0), (55.5, 79.8, -.35, 1), (66.5, 88.5, .75, 0), (100, 92.0, -.06, 1), (113, 79.5, .06, 0), (127, 91.5, -.10, 1), (141.5, 79.8, -.35, 0), (152.5, 88.5, .75, 1)]:
        m = lambda P: turned([(p, -q if k else q) for p, q in P], a, at_=(x, y))
        for S_, cc in ((toe, (3.4, 0)), (heel, (-2.8, 0))): puff(C, m(S_), cols[k], h=0.09, up=0.055, c=m([cc])[0])
        for S_, cc in (([(4.6, -1.5), (5.9, -0.8), (6.0, 0.6), (4.9, 1.2), (5.5, -0.1)], (5.45, -0.1)), ([(-4.1, -0.9), (-2.9, -1.1), (-2.9, 1.0), (-4.1, 0.9)], (-3.5, 0))): puff(C, m(S_), gold, h=0.03, up=0.145, c=m([cc])[0], smooth_=3)
    for x0 in (61.0, 147.0): seam(C, [(x0 + 11.5 * cos(a), 85.6 + 11.0 * sin(a)) for a in np.linspace(-0.9, 0.42, 30)], red, up=0.075, l=1.8, gap=1.5, r=0.034, closed=False)


def pingpong():
    """Pim and Pia Lind: the score is still nil-nil, and here comes the ball."""
    C = blind(fabric('#f1f5ea', pitch=0.075, weave=0.75, tone=0.13, nap=0.15), slat='#c99a62', thread=yarn('#3f9aa0'), seed=11); t = felt('#3f9aa0', scale=0.8); w = yarn('#3f9aa0')
    for y0, y1_, a, b in ((95.0, 97.6, 1.4, 15.4), (99.4, 100.2, 1.4, 15.4)): band(C, y0, y1_, t, up=0.035, per=10, rows=4, a=a, b=b)
    for s_, x, y, a, col in ((1, 30.0, 78.0, -0.62, '#e2574a'), (-1, 139.0, 75.0, 0.55, '#4a78c4')):
        m = lambda P: turned([(p * s_, q) for p, q in P], a * 1.0, at_=(x, y)); fl = 1 if s_ > 0 else -1
        blade = [(9.0 * cos(q), 9.4 * sin(q)) for q in np.linspace(0, TAU, 20, endpoint=False)]; grip = [(-2.0, 7.4), (2.0, 7.4), (1.9, 12.0), (2.5, 16.4), (0, 17.4), (-2.5, 16.4), (-1.9, 12.0)]
        puff(C, m(grip), wood('#d9a066', axis=1), h=0.12, up=0.03); puff(C, m([(p * 1.07, q * 1.07) for p, q in blade]), wood('#e8bf88', axis=1), h=0.06, up=0.02, smooth_=2); puff(C, m([(p, q) for p, q in blade if True]), felt(col, scale=0.8), h=0.10, up=0.05, thread=yarn('#fff6e4'), inset=0.86, smooth_=2)
    for x, col in ((44.0, '#e2574a'), (124.0, '#4a78c4')):       # nil, nil
        puff(C, [(x - 9.5, 13.5), (x, 13.0), (x + 9.5, 13.5), (x + 9.8, 28), (x + 9.5, 42.5), (x, 43), (x - 9.5, 42.5), (x - 9.8, 28)], felt('#fffaf0', scale=0.8), h=0.05, up=0.03, thread=t if False else w, inset=0.90, smooth_=3); q = np.linspace(0, TAU, 30, endpoint=False); ring(C.pt((x + 4.7 * np.cos(q)) / 10, 28 + 8.6 * np.sin(q), 0.10), 0.17, felt(col, scale=0.8), n=12, s=1, flat=(1, 0.55), side=(0, 1, 0) if False else None)
    arc = lambda a, b, h: [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h * 4 * u * (1 - u)) for u in np.linspace(0, 1, 24)]
    P = arc((42, 80), (64, 94), 7) + arc((64, 94), (103, 94), 30)[1:] + arc((103, 94), (121, 72), 9)[1:]; seam(C, P, yarn('#f08a4a'), up=0.045, l=1.7, gap=1.5, r=0.034, closed=False); ball(C.pt(12.33, 69.6, 0.22), 0.25, clay('#ff9a4a', rough=0.45), n=24, m=16)


def morse():
    """The captain: two flags out of the locker. Over them, his house and the one in Reykjavik, and what goes from mast to mast: good night. The hem answers."""
    C = blind(fabric('#51699f', pitch=0.09, weave=0.9, tone=0.2, nap=0.1), slat='#a8744a', thread=None, pull='#f6ead0', seed=17); rope, cr = yarn('#f6e6c0', twist=4), yarn('#fff3d8', twist=6); br = BRASS(); t = np.linspace(0, 1, 40)
    line = lambda u: (9 + 150 * u, 61.5 + 3.0 * np.sin(u * PI) - 0.6 * np.sin(u * 3 * PI)); X, Y = line(t); tube(C.pt(X / 10, Y, 0.10), 0.062, rope, n=9, raw=True)
    for x, y in ((9, 61.5), (159, 61.5)): a = np.linspace(0, TAU, 18, endpoint=False); ring(C.pt((x + np.cos(a) * 1.7) / 10, y + np.sin(a) * 1.7, 0.03), 0.055, br, n=8, s=1); ball(C.pt(x / 10, y, 0.12), 0.11, rope, n=12, m=8)
    for x0, x1_, k in ((27, 65, 0), (102, 140, 1)):
        u0, u1 = (x0 - 9) / 150, (x1_ - 9) / 150; F = lambda c, d0, d1, e0, e1, m, up: flagcloth(line, u0, u1, 29.0, c, d0, d1, e0, e1, m, up, C); white = fabric('#fff4e0', pitch=0.07, weave=0.7, tone=0.12)
        F(0, 0, 1, 0, 1, white, 0.0)
        if k == 0: F(1, 0.055, 0.945, 0.07, 0.93, fabric('#f6c64c', pitch=0.07, weave=0.7, tone=0.14), 0.03)
        else: F(1, 0.5, 0.945, 0.07, 0.93, fabric('#d9503c', pitch=0.07, weave=0.7, tone=0.14), 0.03)
        for u in (0.02, 0.5, 0.98): x, y = line(u0 + (u1 - u0) * u); a = np.linspace(0, TAU, 14, endpoint=False); c = C.pt(x / 10, y, 0.10); ring([c + v3(0.02, -cos(q) * 0.11, sin(q) * 0.13) for q in a], 0.028, cr, n=6, s=1)
    gold = felt('#ffd05c')
    def wire(x, y, words, k, r, gap):       # dashes and dots along a line y(x)
        D, B = [], []
        for word in words:
            for ch in word:
                if ch == '-': D.append([(x + (0.5 + 3.4 * q) * k) for q in np.linspace(0, 1, 4)]); x += 6.0 * k
                elif ch == '.': B.append(x + 0.8 * k); x += 3.2 * k
                else: x += 2.5 * k
            x += gap
        D, B = np.array(D), np.array(B); q = np.linspace(-1, 1, 4)[None] + 0 * D; bundle(C.pt(D / 10, y(D), r * 0.75 - 0.025 * q ** 2), r, cr, n=8); beads(C.pt(B / 10, y(B), r * 0.7), r * 1.28, gold, n=12, m=8)
    wire(26.5, lambda x: 99.3 + 0 * x, ('--. --- -.. .-', '-. --- - -'), 1.0, 0.075, 6.5)        # goda nott, says the hem
    wire(31.2, lambda x: 14.5 - 5.6 * 4 * ((x - 30) / 98) * (1 - (x - 30) / 98), ('--. --- --- -..', '-. .. --. .... -'), 0.68, 0.062, 7.6)      # good night, says the captain
    # the two ends of it, and the sea between
    cut = lambda P, n=5: [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for a, b in zip(P, P[1:] + P[:1]) for i in range(n)]; put = lambda P, col, h=0.06, up=0.03, s=0, **k: puff(C, P if s else cut(P), felt(col, scale=0.8), h=h, up=up, smooth_=s, **k); w2 = yarn('#fff3d8', twist=6)
    put([(134.5, 50), (139.5, 37), (144.6, 25), (149.0, 18.4), (152.8, 23), (156.6, 32), (160.0, 41), (160.6, 50)], '#a3a0d6', s=4); put([(144.0, 26.6), (146.2, 22.0), (149.0, 18.0), (151.8, 21.4), (153.9, 25.8), (151.8, 24.8), (150.0, 27.8), (147.9, 24.6), (146.0, 27.4)], '#fffaf2', h=0.05, up=0.09, s=3, c=(149.0, 23.0))
    put([(7.6, 50), (8.0, 40), (13, 36.6), (20, 36.4), (28, 39.4), (33, 44), (35.5, 50)], '#7fbb86', s=4); put([(123, 50), (126.5, 43.5), (133, 40.4), (141, 40.4), (147, 44), (150, 50)], '#93c98a', s=4)
    for x, y, wl, rf, m_ in ((15.0, 37.6, '#fff1da', '#e2604c', 27.0), (137.8, 41.4, '#e8705c', '#5f9f72', 129.6)):
        put([(x - 4.6, y), (x - 4.6, y - 9), (x + 4.6, y - 9), (x + 4.6, y)], wl, h=0.10, up=0.08); put([(x + 2.0, y - 12), (x + 2.0, y - 16.4), (x + 4.0, y - 16.4), (x + 4.0, y - 10)], '#c98f7a', h=0.07, up=0.08); put([(x - 6.2, y - 8.4), (x, y - 15.8), (x + 6.2, y - 8.4)], rf, h=0.12, up=0.12, c=(x, y - 11)); put([(x - 2.9, y - 2.6), (x - 2.9, y - 6.4), (x - 0.1, y - 6.4), (x - 0.1, y - 2.6)], '#ffd768', h=0.04, up=0.17); put([(x + 1.0, y), (x + 1.0, y - 5.4), (x + 3.4, y - 5.4), (x + 3.4, y)], '#6f86c4', h=0.04, up=0.17)
        e = y + 3.6; tube(C.pt(np.array([m_, m_, m_]) / 10, np.array([e, (e + 13) / 2, 13.0]), 0.12), 0.055, w2, n=8, raw=True); ball(C.pt(m_ / 10, 12.6, 0.12), 0.13, felt('#ff7a5c'), n=16, m=12)
        for a in (17.5, 22.0): tube(C.pt(np.array([m_ - 2.4, m_, m_ + 2.4]) / 10, np.array([a, a, a]), 0.15), 0.04, w2, n=7, raw=True)
        for s in (-1, 1): seam(C, [(m_, 15.0), (m_ + s * 4.4, e - 1.5)], w2, up=0.10, l=1.2, gap=0.9, r=0.018, closed=False)
    for y, c_, p_, u_ in ((45.8, '#86a9ea', 0.0, 0.10), (50.2, '#a9c8f6', 2.0, 0.15)):
        wave = lambda p, L, y=y, p_=p_: y - 1.5 * np.abs(np.sin((L + p_ * 2) / 7.6 * PI)) ** 0.8 + 0.5 * np.sin(L / 19 + p_); edging(C, wave, felt(c_, scale=0.8), None, up=u_, y1=55.0, rows=6, per=30, stitch=w2 if p_ else None)
    cordon(C, 55.2, 0.07, rope, up=0.19)


def flagcloth(line, u0, u1, h, layer, a0, a1, b0, b1, mat, up, C):
    """A flag on a rope: it takes the rope's line at the top and swings a little below."""
    a, b = np.meshgrid(np.linspace(a0, a1, 40), np.linspace(b0, b1, 28)); X, Y = line(u0 + (u1 - u0) * a); Y = Y + 1.2 + b * h + 0.5 * np.sin(a * 5) * b; X = X + 0.7 * np.sin(b * 2.4) + 0.3 * np.sin(b * 6 + a * 3); H = 0.09 + up + (0.05 + 0.16 * b) * (0.5 + 0.5 * np.sin(a * 9.0 + 0.9 + b * 1.3)) + 0.04 * np.sin(a * 17 + 2) * b
    skin(C.pt(X / 10, Y, H), np.stack([a, 1 - b], 2), np.stack([X / 10, Y / 10], 2), mat, 0.03)


# ---------- sea-weed ----------

def frond(X, w, y0, y1, mat, rib, d=0.0, ruffle=0.10, waves=6.0, seed=1, n=9, rows=90, tip=9.0):
    """A long soft leaf hanging down. X(y): where its middle is; w: how wide; its edges are frilled."""
    rn = random.Random(seed); a0, a1 = rn.uniform(0, 6), rn.uniform(0, 6); y = np.linspace(y0, y1, rows)[:, None]; u = np.linspace(-1, 1, n)[None]; k = np.sqrt(np.clip((y1 - y) / tip, 0, 1)) * (0.86 + 0.14 * np.sin(y / 11 + a0)); x = np.asarray(X(y[:, 0]), float)[:, None]
    f = np.where(u < 0, np.sin(y / waves * TAU / 2 + a0), np.sin(y / waves * TAU / 2.15 + a1)); D = d + 0.10 * np.abs(u) + ruffle * np.abs(u) ** 2.2 * f; XX = x + u * w * k * (1 + 0.05 * f); YY = y + 0 * u + 1.0 * np.abs(u) ** 2 * f
    P = np.stack([XX / 10, D, -YY / 10 / math.cos(13 * PI / 180)], 2); skin(P, None, np.stack([u * w / 10 + 0 * y, YY / 10], 2), mat, 0.045)
    r = np.linspace(0.075, 0.03, rows); tube(np.stack([x[:, 0] / 10, np.full(rows, d - 0.035), -y[:, 0] / 10 / math.cos(13 * PI / 180)], 1)[: rows - 5], r[: rows - 5], rib, n=7, raw=True)


def fish():
    """Edgar and family. Nobody can say where the curtains end and the garden begins."""
    A, B, _ = halves('fish'); m = fabric(print_='waves', weave=0.6)
    for C in (A, B): hang(C, m, hem=None, mode='arc', tile=(3.0, 5.2), rows=70)
    c1, c2, c3, c4 = felt('#2f8fb0', scale=0.8), felt('#4fbfae', scale=0.8), felt('#7fd0a0', scale=0.8), felt('#3aa39c', scale=0.8); r1, r2 = yarn('#9fe0dc', twist=5), yarn('#d6f5cf', twist=5)
    S = lambda x0, x1, a, l, p: (lambda y: x0 + (x1 - x0) * smooth(0, 120, y) + a * np.sin(y / l * TAU + p) * smooth(2, 26, y))
    for q in (lambda x: x, lambda x: 168 - x):
        k = 0 if q(0) == 0 else 40; F = lambda x0, x1, a, l, p, w, y1, mat, rib, d, sd: frond(lambda y: q(S(x0, x1, a, l, p)(y)), w, 1.5, y1, mat, rib, d=d, seed=sd + k)
        F(3.0, 4.0, 1.3, 74, 0.5, 4.2, 123, c1, r1, -0.52, 1); F(13.0, 12.0, 1.6, 82, 2.0 + k, 4.4, 121, c4, r1, -0.55, 2); F(22.5, 21.0, 1.3, 70, 1.2, 4.0, 117, c1, r1, -0.52, 3)
        F(7.5, 8.5, 1.9, 66, 3.4 + k, 3.7, 108, c2, r2, -0.86, 4); F(18.0, 17.0, 1.9, 78, 0.2 + k, 3.8, 114, c3, r2, -0.92, 5); F(24.6, 25.0, 1.2, 60, 4.4 + k, 2.9, 92, c2, r2, -0.88, 6)
    tube([E(-4, 3.2, -0.72), E(29.2, 3.2, -0.72)], 0.13, wood('#e0b47c', axis=0), n=14, s=1); tube([E(138.8, 3.2, -0.72), E(172, 3.2, -0.72)], 0.13, wood('#e0b47c', axis=0), n=14, s=1); st = yarn('#fff0cf', twist=6)
    for q in (lambda x: x, lambda x: 168 - x):
        for x in (3.0, 7.7, 13.0, 18.0, 22.4, 26.0): ring([E(q(x), 3.2, -0.72) + 0.165 * v3(0, cos(a), sin(a)) + v3(0.02 * sin(a), 0, 0) for a in np.linspace(0, TAU, 12, endpoint=False)], 0.05, st, n=6, s=1)
    # a star that has fallen asleep on one side, a shell on the other, and air
    w = Flat(0, 168, lambda x, y: -1.10 + 0 * x, soft=0); Q = [(x + 15.5, y + 77) for x, y in starline(7.4, 5, 0.50, 0.12)]; puff(w, Q, clay('#ff9a72', rough=0.7, scale=1.4), h=0.26, up=0.0, smooth_=6); asleep(w, 15.6, 77.0, 0.92, 0.275, clay('#6a3a34', sss=0), felt('#ff6f62')); beads([w.pt((15.5 + sin(i / 5 * TAU + 0.12) * q) / 10, 77 - cos(i / 5 * TAU + 0.12) * q, 0.225 - 0.012 * q) for i in range(5) for q in (3.4, 4.7, 5.9)], 0.045, clay('#ffd9c0'), n=10, m=7)
    shell(E(153.5, 85.0, -1.22), 0.62, '#ffc2cf')
    rn = random.Random(4); beads([E(x, y, -1.15 - rn.uniform(0, 0.1)) for x, y, _ in BUBBLES], [r / 10 for _, _, r in BUBBLES], air(), n=20, m=14)


BUBBLES = [(5.5, 66, 1.0), (8.6, 61, 0.6), (4.4, 58.5, 0.8), (24.6, 101, 1.1), (27.0, 96, 0.65), (22.6, 93.5, 0.5), (9.0, 38, 0.9), (6.4, 33, 0.55), (22.0, 27, 0.8), (161.5, 70, 1.0), (158.6, 64.5, 0.65), (162.4, 60.5, 0.5), (142.4, 104, 0.9), (145.0, 99, 0.55), (146.0, 36, 1.0), (149.0, 31, 0.6), (145.4, 27, 0.5), (160.0, 24, 0.75)]


@cached
def air(hexs='#d8fbff'):
    n = Nodes('air'); lw = n.add('LayerWeight', {'Blend': 0.45}).outputs[1]; n.set(color=n.blend(lw, lin('#7fd3dc'), lin(hexs)), rough=0.06, spec=0.8, coat=1.0, coatr=0.03, alpha=n.m1('ADD', 0.55, n.m1('MULTIPLY', lw, 0.6), clampd=True)); return n.m


def shell(c, R, hexs):
    """A scallop, ribs and all."""
    a = np.linspace(rad(-22), rad(202), 72)[None]; t = np.linspace(0.05, 1, 16)[:, None]; k = 11; rib = np.abs(np.cos((a - rad(-22)) / rad(224) * k * PI)); r = R * t * (1 + 0.055 * rib * t) * (0.84 + 0.16 * np.sin(np.clip(a, 0, PI))); D = -0.42 * R * np.sin(t * PI * 0.62) - 0.085 * R * rib * t
    P = np.stack([r * np.cos(a), D, r * np.sin(a)], 2) + np.asarray(c); f, _ = grid(16, 72, False); o = mk(P.reshape(-1, 3), f, clay(hexs, rough=0.4, coat=0.3)); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = 0.05
    ring([np.asarray(c) + v3(R * 0.76 * cos(b) * (0.84 + 0.16 * max(0, sin(b))), -0.42 * R * sin(0.76 * PI * 0.62) - 0.10 * R, R * 0.76 * sin(b) * (0.84 + 0.16 * max(0, sin(b)))) for b in np.linspace(rad(-18), rad(198), 30)], 0.02, clay('#ff9fb4'), n=6, s=1) if False else None
    ball(np.asarray(c) + v3(0, -0.02, -0.03), (R * 0.30, R * 0.16, R * 0.13), clay(hexs, rough=0.4, coat=0.3)); ball(np.asarray(c) + v3(0, -0.42 * R, -0.14), 0.13, gloss('#fff6ea', rough=0.12), n=20, m=14)


# ---------- the flat that has been to let since 1974 ----------

@cached
def ragcloth(print_='rags'):
    """Thin old cotton you can see the moon through."""
    n = Nodes('ragcloth'); L = n.loc(); t = picture(n, print_, n.uv()); w = n.add('SeparateColor', {0: picture(n, 'weave', n.scaled(L, 1 / (64 * 0.085)), raw=True).outputs[0]}); g = n.noise(n.scaled(L, (1, 0.5, 1)), 1.3, 3, 0.6)
    c = n.blend(0.25, t.outputs[0], n.ramp(w.outputs[0], [(0.05, '#7a8a86'), (0.55, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.35, c, n.ramp(g, [(0.3, '#a9b8b4'), (0.65, '#ffffff')]), 'MULTIPLY'); see = n.m1('ADD', 0.78, n.m1('MULTIPLY', w.outputs[0], 0.16))
    n.set(color=c, rough=0.95, sheen=0.4, sheenr=0.5, spec=0.1, glowc=lin('#cfe8dc'), glow=0.05, alpha=n.m1('MULTIPLY', t.outputs[1], see), normal=n.bump(w.outputs[0], 0.025, 0.8, n.bump(g, 0.12, 0.4))); return n.m


def ghost():
    """To let, since 1974. Roses, once."""
    A, B, left = halves('ghost'); m = ragcloth(); st = yarn('#d8cfb4', twist=6); n = 8
    for C, f in ((A, 0), (B, left)):
        P, U, K = C.sheet(per=26, rows=110, unit=1.7, mode='ridge', first=f, y1=124); skin(P, np.stack([(U[..., 0] + 1) / (n + 2), 1 - (U[..., 1] * 10 + 5) / 135], 2), K, m, 0)
        rod(C, 0, 1, 6.6, bar=False, ringm=st, R=0.24, d=-0.62, seed=3 + f)
    b = wood('#a08a74', dark='#6a564a', rough=0.8, axis=0, coat=0.0); X = np.linspace(-4, 172, 23); rn = random.Random(9); P = [E(x, 6.6 + 0.9 * sin(x / 21) + rn.uniform(-.35, .35), -0.62 + rn.uniform(-.03, .03)) for x in X]; tube(P, [0.12 + rn.uniform(-.018, .03) for _ in X], b, n=12, s=4)
    for x, dx, dy in ((66, 7, 9), (103, -6, 7.5), (147, 7, -5)):      # its twigs
        y = 6.6 + 0.9 * sin(x / 21); tube([E(x, y, -0.62), E(x + dx * 0.4, y + dy * 0.35, -0.70), E(x + dx, y + dy, -0.72)], [0.065, 0.045, 0.02], b, n=8, s=5); tube([E(x + dx * 0.5, y + dy * 0.45, -0.70), E(x + dx * 1.0, y + dy * 0.42, -0.76)], [0.035, 0.014], b, n=6, s=3)
    # the card
    c, a = (86, 78), -0.06; q = lambda x, y: turned([(x, y)], a, at_=c)[0]; pt = lambda x, y, d=-0.72: E(*q(x, y), d); h = card_(c, a, 42, 26, -0.72); s = yarn('#efe2c2', twist=6); top = E(86.5, 7.6, -0.62)
    for e in (-1, 1): tube([pt(e * 17, -10.2, -0.79), pt(e * 16.6, -13.4, -0.80), E(86.5 + e * 1.2, 10.5, -0.80), E(86.5 + e * 0.6, 6.2, -0.80), E(86.5, 4.9, -0.62)], 0.034, s, n=6, s=5); ball(pt(e * 17, -10.2, -0.80), 0.075, s, n=10, m=7)
    cobweb(); spider(E(141.0, 33.0, -1.15), 0.30)


def card_(c, a, w, h, d):
    """Cardboard, hand-lettered, a little bent."""
    u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(-1, 1, 20)); e = 1 - 0.014 * (np.abs(u) ** 8 + np.abs(v) ** 8); X = u * w / 2 * e; Y = v * h / 2 * e; Q = turned(np.stack([X.ravel(), Y.ravel()], 1), a, at_=c).reshape(20, 30, 2); D = d + 0.05 * u ** 2 + 0.06 * np.clip(u * v, 0, 1) ** 4
    P = np.stack([Q[..., 0] / 10, D, -(Q[..., 1] / 10 + D * math.sin(13 * PI / 180)) / math.cos(13 * PI / 180)], 2); return skin(P, np.stack([(u + 1) / 2, 1 - (v + 1) / 2], 2), np.stack([X / 10, Y / 10], 2), image('drape-tolet', rough=0.85, bump=0.25), 0.05)


def cobweb(o=(168.5, -0.5), R=45.0, d=-0.95):
    """Fine work, with the dew still on it."""
    m = web(); A = [rad(q) for q in (92, 108, 124, 139, 154, 168, 182)]; rn = random.Random(6); L = [R * rn.uniform(0.82, 1.06) for _ in A]; at_ = lambda i, r: (o[0] + cos(A[i]) * r, o[1] + sin(A[i]) * r); T = []
    for i in range(len(A)): t = np.linspace(0, 1, 13); T.append([E(*at_(i, L[i] * q), d + 0.10 * sin(q * 3)) for q in t])
    dew = []
    for k, r in enumerate(np.linspace(7.5, 38, 9)):
        for i in range(len(A) - 1):
            if (k, i) in ((8, 2), (7, 4), (8, 5)): continue
            p, q = np.array(at_(i, r * (1 + 0.02 * sin(k * 3 + i)))), np.array(at_(i + 1, r * (1 + 0.02 * sin(k * 3 + i + 1)))); c = np.array(o); t = np.linspace(0, 1, 13); M = p[None] * (1 - t[:, None]) + q[None] * t[:, None]; M = M + (c - M) * (0.085 * np.sin(t * PI))[:, None]; T.append([E(x, y, d - 0.02) for x, y in M])
            if rn.random() < 0.42: j = rn.randint(3, 9); dew.append(E(M[j][0], M[j][1] + 0.25, d - 0.04))
    bundle(T, 0.017, m, n=5, ends=False); beads(dew, [rn.uniform(0.035, 0.062) for _ in dew], water('#ffffff'), n=12, m=8)


@cached
def web():
    n = Nodes('web'); n.set(color=lin('#ffffff'), rough=0.4, spec=0.5, sheen=0.3, glow=0.35, glowc=lin('#e8f4ff')); return n.m


def spider(c, r):
    """She has lived here for years and nobody ever asked her name."""
    c = np.asarray(c, float); f = felt('#8f74b8', scale=0.9); k = clay('#4a3a6a', sss=0); w = gloss('#ffffff', rough=0.12); tube([E(141.6, 9.5, -1.0), c + v3(0.02, 0, r * 1.7), c + v3(0, 0, r)], 0.017, web(), n=5, s=4)
    ball(c, (r * 1.08, r, r), f, n=26, m=18); pink = felt('#ff8fb0', scale=0.8)
    for s in (-1, 1):
        for i, (a, l) in enumerate(((38, 1.0), (12, 1.12), (-14, 1.10), (-40, 0.95))):
            u = v3(cos(rad(a)) * s, -0.15, sin(rad(a))); tube([c + u * r * 0.9, c + u * r * (1.9 * l) + v3(0, -0.02, r * 0.62), c + u * r * (2.35 * l) + v3(s * 0.05, -0.04, -r * 0.40)], [0.042, 0.036, 0.028], k, n=7, s=6)
        e = c + v3(s * r * 0.40, -r * 0.84, r * 0.20); ball(e, r * 0.36, w, n=20, m=14); ball(e + v3(-s * r * 0.05, -r * 0.27, -r * 0.05), r * 0.17, gloss('#2a2036', rough=0.1), n=14, m=10); ball(e + v3(-s * r * 0.05 - r * 0.07, -r * 0.42, r * 0.03), r * 0.05, w, n=8, m=6)
        ball(c + v3(s * r * 0.60, -r * 0.86, -r * 0.24), (r * 0.15, r * 0.06, r * 0.10), felt('#ff9fb8'), n=12, m=8)
        with at(c + v3(s * r * 0.36, -r * 0.25, r * 1.02), (0, s * 0.5, 0)): ball((0, 0, 0), (r * 0.36, r * 0.16, r * 0.27), pink, n=16, m=10)
    ball(c + v3(0, -r * 0.34, r * 1.0), r * 0.15, pink, n=12, m=8); tube([c + v3(x * r, -r * 0.97 + abs(x) * 0.1 * r, -r * (0.34 + 0.14 * (1 - (x / 0.24) ** 2))) for x in np.linspace(-0.24, 0.24, 7)], 0.016, k, n=6, raw=True)


# ---------- slats ----------

def slat(y, x0, x1, mat, end=None, raw=None, pivot=None, turn=0.0, twist=0.0, seed=1, nibs=(), h=3.75, d=0.0, tone=None):
    """One wooden slat, tilted shut: the upper edge leans back under the one above. end: (-1 or 1, how ragged) for the side that has been bitten off, raw: the wood in there.
    pivot, turn: it hangs askew on its tape (degrees). twist: how far the loose end has turned open. nibs: [(x, width, depth)] toothmarks in the lower edge."""
    rn = random.Random(seed); sec = [(-1.0, 0.15), (-0.6, 0.045), (-0.2, -0.045), (0.2, -0.115), (0.6, -0.155), (0.92, -0.17), (1.0, -0.15), (0.92, -0.115), (0.6, -0.10), (0.2, -0.06), (-0.2, 0.01), (-0.6, 0.10), (-1.0, 0.195)]; n = len(sec); ph = [rn.uniform(0, 6) for _ in range(4)]
    bite = lambda v: 0.0 if end is None else end[1] * (0.55 + 0.45 * sin(v * 2.1 + ph[0])) - 1.25 * abs(sin(v * 2.9 + ph[1])) ** 0.7
    def at_(u, v, dd, a, b):
        xa, xb = a(v), b(v); x = xa + (xb - xa) * u; k = 0 if pivot is None else abs(x - pivot) / 45.0; lo = 0.0
        for nx, nw, nd in nibs: q = abs(x - nx) / nw; lo = max(lo, nd * math.sqrt(max(0, 1 - q * q))) if q < 1 else lo
        w = h * (v if v < 0 else v * (1 - lo)); t = rad(twist) * k ** 1.5; yy, z = w * cos(t) - dd * 10 * sin(t) * 0.6, dd + w / 10 * sin(t) * 1.0; yy += 0.14 * sin(x / 23 + ph[2]) + 0.09 * sin(x / 9 + ph[3]); X, Y = x, y + yy
        if pivot is not None: c_, s_ = cos(rad(turn)), sin(rad(turn)); X, Y = pivot + (x - pivot) * c_ - yy * s_, y + (x - pivot) * s_ + yy * c_
        return E(X, Y, d + z + 0.012 * sin(x / 13 + ph[1]))
    def piece(a, b, m, cols): return loft([[at_(u, v, dd, a, b) for v, dd in sec] for u in np.linspace(0, 1, cols)], m)
    if end is None: piece(lambda v: x0, lambda v: x1, mat, 34); return
    e = lambda v: (x1 if end[0] > 0 else x0) - end[0] * (1.0 - bite(v)); r = lambda v: 1.5 + 0.8 * sin(v * 3.7 + ph[2]) + 0.35 * sin(v * 9 + ph[3])
    if end[0] > 0: piece(lambda v: x0, lambda v: e(v) - r(v), mat, 26); piece(lambda v: e(v) - r(v), e, raw, 5)
    else: piece(lambda v: e(v) + r(v), lambda v: x1, mat, 26); piece(e, lambda v: e(v) + r(v), raw, 5)


def tapes(xs, mat, thread, y0=2.0, y1=119.0, w=2.7, first=8.5, over=None):
    """The two ladders: a tape that runs down in front, dented by every slat. over: (x, y0, y1, how thick) of something stuck behind one."""
    lump = lambda x, v: 0 * v if over is None or x != over[0] else over[3] * smooth(over[1], over[1] + 5, v) * smooth(over[2], over[2] - 5, v)
    v = np.linspace(y0, y1, 200)[:, None]; u = np.linspace(-1, 1, 7)[None]
    for x in xs:
        X = x + u * w + 0.12 * np.sin(v / 17 + x); D = -0.215 - 0.035 * np.cos((v - first - 2.6) / 6 * TAU) + 0.012 * u ** 2 - lump(x, v); P = np.stack([X / 10, D, -(v / 10 + D * math.sin(13 * PI / 180)) / math.cos(13 * PI / 180)], 2); skin(P, None, np.stack([X / 10, v / 10 + 0 * u], 2), mat, 0.03)
        for e in (-0.72, 0.72): k = np.arange(y0 + 1, y1 - 2, 2.6)[:, None] + np.linspace(0, 1.5, 3)[None]; dd = -0.215 - 0.035 * np.cos((k - first - 2.6) / 6 * TAU) - 0.018 - lump(x, k); bundle(np.stack([0 * k + (x + e * w) / 10, dd, -(k / 10 + dd * math.sin(13 * PI / 180)) / math.cos(13 * PI / 180)], 2), 0.02, thread, n=5)


def rails(mat, cap):
    for y0, y1, d, hh in ((-1.5, 5.4, -0.10, 0.40), (115.0, 122.8, -0.02, 0.28)):
        R = []
        for x in np.linspace(-3, 171, 30): R.append([E(x, (y0 + y1) / 2 + b * (y1 - y0) / 2, d + a * hh) for a, b in ((0.6, -1), (-0.75, -1), (-0.95, -0.9), (-1, -0.6), (-1, 0.6), (-0.95, 0.9), (-0.75, 1), (0.6, 1))])
        loft(R, mat)


def acorn(x, y0, y1, d, cordm, mat, r=0.17):
    """A cord, and a turned wooden drop at the end of it."""
    tube([E(x, y0, d + 0.1), E(x + 0.2, (y0 + y1) / 2, d), E(x, y1, d)], 0.032, cordm, n=7, s=6)
    with at(E(x, y1, d)): lathe([(0.03, 0.05), (r * 0.6, 0.02), (r * 0.75, -0.08), (r * 0.62, -0.13), (r * 1.0, -0.24), (r * 0.95, -0.36), (r * 0.45, -0.46), (0.0, -0.49)], mat, n=20, s=3)


def novelist():
    """Miro: warm wood, always shut, for the concentration. The pencil he has been looking for since Tuesday."""
    cols = ['#e3c391', '#d9b47e', '#e9cd9f', '#d2ab75']; rn = random.Random(12); w = [wood(c, axis=0, dark=mix(c, '#6a3a1c', 0.45)) for c in cols]; rails(wood('#d9b47e', axis=0, dark='#a87848'), None); last = -1
    for i in range(19): k = rn.choice([q for q in range(4) if q != last]); last = k; slat(8.5 + 6 * i, -3, 171, w[k], seed=i + 5)
    tapes((34, 134), fabric('#b8734c', pitch=0.05, weave=1.0, tone=0.2), yarn('#f0cf9c'), over=(34, 70, 96, 0.24)); c = yarn('#f6e6c4', twist=8)
    # pencil, put behind the tape
    P0, P1 = E(27.5, 98.0, -0.21), E(39.0, 66.0, -0.27); u = unit(P1 - P0); L = float(np.linalg.norm(P1 - P0)); y = paint('#f6bf3a', rough=0.35, coat=0.4)
    with at(m=basis(P0, u)): lathe([(0.0, 0.0), (0.028, 0.06)], clay('#4a3f4a', sss=0), n=12); lathe([(0.026, 0.055), (0.125, 0.34)], wood('#f0cf9c'), n=6); lathe([(0.128, 0.33), (0.128, L - 0.42)], y, n=6); lathe([(0.134, L - 0.42), (0.134, L - 0.22)], BRASS(), n=16); lathe([(0.122, L - 0.22), (0.128, L - 0.08), (0.10, L), (0.0, L + 0.01)], clay('#ff9aa8', sss=0.1), n=16, s=2)
    # and what every detective needs
    acorn(151, 3, 58, -0.42, c, wood('#b8734c')); x, y_ = 145.5, 86.0; tube([E(145.5, 3, -0.36), E(145.3, 40, -0.48), E(145.5, 71.5, -0.50)], 0.032, c, n=7, s=6); br = BRASS(); a = np.linspace(0, TAU, 40, endpoint=False)
    with at(E(x, y_, -0.50), (0, rad(9), 0)):
        ring([v3(cos(q) * 0.66, 0, sin(q) * 0.66) for q in a], 0.085, br, n=12, s=1, side=(0, 1, 0)); ball((0, 0, 0), (0.62, 0.07, 0.62), lens(), n=36, m=18); lathe([(0.075, 0.70), (0.085, 0.80), (0.075, 0.90)], br, n=16, s=2); lathe([(0.075, 0.88), (0.12, 0.96), (0.13, 1.22), (0.10, 1.42), (0.03, 1.47)], paint('#c8503a', rough=0.35, coat=0.4), n=18, s=3)


@cached
def lens(hexs='#d6f0ff'):
    n = Nodes('lens'); lw = n.add('LayerWeight', {'Blend': 0.5}).outputs[1]; n.set(color=n.blend(lw, lin(hexs), lin('#ffffff')), rough=0.03, spec=0.9, coat=1.0, coatr=0.02, glow=0.10, glowc=lin('#cfeaff'), alpha=n.m1('ADD', 0.45, n.m1('MULTIPLY', lw, 0.6), clampd=True)); return n.m


def dog():
    """Biscuit wanted to look out. Now he can."""
    p = [paint(c, rough=0.45, coat=0.25) for c in ('#c3d3f0', '#b6c8ea', '#cbd9f3')]; raw = wood('#f3cf98', dark='#c98f55', rough=0.8, axis=0, coat=0.0); rails(paint('#b6c8ea', rough=0.45, coat=0.25), None); rn = random.Random(5)
    L = {6: (81.0, 2.2, 4), 7: (77.5, 4.6, 26), 8: (74.5, -2.4, -16), 9: (78.5, 5.4, 34), 10: (82.0, 2.2, 14)}; R_ = {6: (108.0, -3.0, -10), 7: (111.5, -7.6, 28), 8: (114.5, 4.0, 20), 9: (110.5, -8.0, 32), 10: (106.0, -2.6, 12)}
    for i in range(19):
        y = 8.5 + 6 * i; m = p[(i * 2 + (i % 5 == 2)) % 3]
        if i in L:
            x, t, w = L[i]; slat(y, -8, x, m, end=(1, 1.6), raw=raw, pivot=34, turn=t, twist=w, seed=i + 40, d=0.02 * (i % 2)); x, t, w = R_[i]; slat(y, x, 176, m, end=(-1, 1.6), raw=raw, pivot=134, turn=t, twist=w, seed=i + 60, d=0.02 * (i % 2))
        else: slat(y, -3, 171, m, seed=i + 5, nibs=[(87, 2.0, 0.55), (91.4, 2.3, 0.7), (96, 2.1, 0.5)] if i == 5 else [(66, 1.8, 0.45), (69.8, 1.7, 0.4)] if i == 12 else ())
    tapes((34, 134), fabric('#8ea6d6', pitch=0.05, weave=1.0, tone=0.2), yarn('#e6eefc')); c = yarn('#f3ead6', twist=8)
    # a cord with a bone on it, his own idea; and a bit of him
    tube([E(17.5, 3, -0.36), E(17.2, 45, -0.46), E(17.5, 82, -0.48)], 0.034, c, n=7, s=6); bone(E(17.5, 86.5, -0.50), 0.62, 0.35); rf = random.Random(3)
    for (x, y, s), cols in (((111.5, 55.0, 1), ('#c98a52', '#fff3e2')), ((79.0, 68.6, -1), ('#fff3e2', '#b9743e'))):
        for k, col in enumerate(cols):
            T = []
            for _ in range(16): a = rf.uniform(-0.9, 0.9) - (0 if s < 0 else PI); l = rf.uniform(2.2, 4.6); x0, y0 = x + rf.uniform(-1, 1), y + rf.uniform(-0.9, 0.9); T.append([E(x0, y0, -0.24), E(x0 + cos(a) * l * 0.5, y0 + sin(a) * l * 0.5 - 0.5, -0.36), E(x0 + cos(a) * l * 0.9, y0 + sin(a) * l + 0.3, -0.40), E(x0 + cos(a) * l * 1.05, y0 + sin(a) * l + 1.3, -0.40)])
            bundle(T, 0.026, felt(col, scale=0.8), n=5)


def bone(c, L, a):
    with at(c, (0, a, 0)):
        m = clay('#fff1d6', rough=0.6); o = [tube([(-L * 0.62, 0, 0), (0, 0, 0), (L * 0.62, 0, 0)], [0.17, 0.12, 0.17], m, n=18, s=6)]
        for s in (-1, 1):
            for t in (-1, 1): o.append(ball((s * L * 0.78, 0, t * 0.135), 0.185, m, n=22, m=14))
        fuse(o, m, voxel=0.03, smooth=5)


# ---------- lace ----------

@cached
def lacework(print_='lace'):
    """White thread, and air you can half see through."""
    n = Nodes('lacework'); t = picture(n, print_, n.uv(), raw=True); m = t.outputs[0]; g = n.noise(n.loc(), 30, 3, 0.7)
    n.set(color=n.blend(m, lin('#f1d3d6'), lin('#fffdf8')), rough=0.9, sheen=0.3, spec=0.15, alpha=n.m1('MULTIPLY', t.outputs[1], n.m1('ADD', 0.62, n.m1('MULTIPLY', m, 0.40), clampd=True)), normal=n.bump(g, 0.02, 0.3, n.bump(m, 0.05, 0.9))); return n.m


def knitter():
    """Nonna Pia made the lace the winter it snowed, and the curtains the winter after."""
    A, B, _ = halves('knitter')
    for C, flip, m in ((A, 0, lacework('lace')), (B, 1, lacework('lace-b'))):
        P, U, K = C.sheet(per=34, rows=110, y1=118, mode='arc'); q = U[..., 0]; u = (q - q.min()) / (q.max() - q.min()); skin(P, np.stack([1 - u if flip else u, 1 - np.clip((U[..., 1] * 10 - 6.6) / 122, 0.012, 1)], 2), K, m, 0)
    br = BRASS(); tube([E(-4, 5.4, -0.42), E(172, 5.4, -0.42)], 0.07, br, n=12, s=1); k = knit('#ffbcc2', n1=4.6, n2=5.4); c = yarn('#fff3ea', twist=5)
    edge = lambda y: np.interp(y, *EDGE_)
    for s in (1, -1):
        X = lambda x: x if s > 0 else 168 - x; n = 5; p, y = np.meshgrid(np.linspace(0, 1, 120), np.linspace(-3, 126, 150)); e = edge(y); ns = Noise(7 if s > 0 else 8); w = e + 3.0
        q = p + 0.018 * np.sin(p * 9 + y * 0.04); x = -3 + w * q; amp = 0.10 + 0.17 * smooth(12, 40, w); near = np.exp(-((y - 74.5) / 6.0) ** 2); d = -1.05 - amp * (0.5 - 0.5 * np.cos(q * n * TAU + 0.4 * np.sin(y / 24))) * (1 - 0.35 * near) - 0.55 * np.exp(-((y - 60) / 15.0) ** 2) * np.sin(q * PI) * 0.45 - 0.05 * ns(p * 4, y * 0.05); d = d - 0.10 * smooth(0.93, 1.0, p)
        P = np.stack([X(x) / 10, d, -(y / 10) / math.cos(13 * PI / 180)], 2); P = P if s > 0 else P[:, ::-1]; L = np.concatenate([np.zeros((150, 1)), np.cumsum(np.hypot(np.diff(P[..., 0], axis=1), np.diff(P[..., 1], axis=1)), 1)], 1); V = np.stack([L * (0.55 + 0.45 * (w / 42)) ** -0.55, -y / 10], 2); skin(P, V, np.stack([L, y / 10], 2), k, 0.06)
        # a crochet edge along the front, scallop after scallop
        ys = np.arange(3, 122, 2.9); T = []
        for i in range(len(ys)):
            a, b = ys[i], ys[i] + 2.9; t = np.linspace(0, PI, 9); yy = (a + b) / 2 - np.cos(t) * 1.45; o = np.sin(t) * 1.9 - 0.3; dd = np.interp(yy, y[:, 0], d[:, -1]) - 0.03; T.append(np.stack([X(edge(yy) + o) / 10, dd, -yy / 10 / math.cos(13 * PI / 180)], 1))
        bundle(np.array(T), 0.062, c, n=7)
        # tied back with a cord
        for j, dy in enumerate((-1.1, 1.1)): t = np.linspace(-0.1, 1, 22); tube([E(X(-3 + 17.6 * u), 74.6 + dy * 0.75 - 2.2 * u + 0.8 * sin(u * PI), -1.52 - 0.22 * sin(u * PI)) for u in t], 0.105, c, n=10, raw=True)
        kx = X(13.0); ball(E(kx, 73.2, -1.66), 0.21, c, n=16, m=12)
        for dx, l, r in ((-1.7, 10.5, 0.33), (2.0, 14.5, 0.36)): e_ = E(kx + s * dx, 73.2 + l, -1.80); tube([E(kx, 73.6, -1.70), E(kx + s * dx * 0.7, 73.2 + l * 0.5, -1.80), e_], 0.05, c, n=7); pompoms([e_], r, ['#ff8fa0' if dx < 0 else '#fff3ea'], n=110, seed=int(l))
    rod(Pleats(0, 168, 1, lead=''), -4, 172, 5.4, d=-1.45, rings=False); a = np.linspace(0, TAU, 24, endpoint=False)
    for s in (1, -1):
        for x in (3, 10.5, 18, 25.5, 33, 39.6): x = x if s > 0 else 168 - x; ring([E(x, 5.4, -1.45) + v3(0.09 * cos(q), 0.17 * sin(q) + 0.05, 0.26 * cos(q) - 0.10) for q in a], 0.042, br, n=8, s=1)


EDGE_ = ((-5, 0, 20, 45, 58, 66, 74, 80, 88, 100, 122, 130), (42, 42, 41, 33.5, 24.5, 17.5, 13.8, 14.6, 17.0, 18.4, 19.4, 19.6))


# ---------- a sheet on a line ----------

def bass():
    """Ylva ran out of curtains. Fresh from the line, still with the creases of the cupboard."""
    pegs = [12, 60, 108, 156]; g = Noise(21)
    def depth(x, y):
        d = 0.012 * np.exp(-np.abs(x - 84) / 0.9) * -4 + 0 * y
        for c in (42, 126): d = d - 0.035 * np.exp(-np.abs(x - c) / 0.8)
        for c in (39, 80): d = d - 0.035 * np.exp(-np.abs(y - c) / 0.8)
        for i, c in enumerate(pegs):        # it hangs from the pegs: a pipe under each, and swags from one to the next
            w = 2.0 + 0.085 * np.maximum(y, 0); x0 = c + 2.2 * np.sin(y / 46 + i * 2); d = d - (0.30 - 0.0009 * y) * np.exp(-((x - x0) / w) ** 2) - 0.16 * smooth(8, 60, y) * np.exp(-((x - x0 - 13 - 3 * np.sin(y / 37 + i)) / (4.5 + 0.02 * y)) ** 2) - 0.13 * smooth(16, 80, y) * np.exp(-((x - x0 + 14.5 + 2 * np.sin(y / 31 + i * 1.7)) / 5.0) ** 2)
        m = np.min([np.abs(x - c) for c in (36, 84, 132)], 0); sag = lambda k: np.exp(-((y - 7 - k + 0.0105 * k * 0.6 * m ** 2) / 2.3) ** 2) * np.clip(1 - m / 24, 0, 1)
        return d - 0.075 * sag(9) - 0.055 * sag(20) + 0.05 * g(x * 0.05, y * 0.04)
    C = Flat(-4, 172, depth, y0=4.4, y1=128, seed=22, soft=0.5); cot = fabric('#f1f6fd', pitch=0.05, weave=0.5, tone=0.08, crease=0.25); P, U, K = C.sheet(per=14, rows=150, mode='arc'); q = P[:26]; m = np.abs((P[0, :, 0] * 10 - 12) % 48 - 24); sag = 2.3 * (m / 24) ** 1.6 * 0 + 1.9 * (1 - (np.abs((P[0, :, 0] * 10 - 12 + 24) % 48 - 24) / 24 - 1) ** 2) * 0
    skin(P, None, K, cot, 0.05); roll = [C.pt(np.linspace(C.p0, C.p1, 200), 4.6, 0.02)]; tube(roll[0] + v3(0, 0.03, 0.0), 0.075, cot, n=10, raw=True)
    b = fabric('#7fa6dc', pitch=0.05, weave=0.8, tone=0.12); band(C, 90.5, 94.5, b, up=0.018, per=14, thick=0.0); band(C, 96.6, 98.2, b, up=0.018, per=14, thick=0.0); stitches(C, 112.5, yarn('#c9d8ee'), l=1.4, gap=1.2, up=0.012, r=0.02)
    rope = yarn('#c9a878', twist=4); tube([E(x, 4.1 + 0.35 * sin((x - 12) / 48 * TAU), -0.02) for x in np.linspace(-4, 172, 40)], 0.06, rope, n=9, s=2); w = wood('#e3b270')
    for i, c in enumerate(pegs):
        o = E(c, 5.6, float(depth(np.array([float(c)]), np.array([6.0]))[0]) - 0.10); a = rad((-4, 3, -3, 5)[i])
        with at(o, (0, a, 0)):
            for s in (-1, 1): box((s * 0.105, 0, 0.06), (0.17, 0.17, 1.05), w, bev=0.045, rot=(0, s * 0.075, 0))
            tube([(-0.20, -0.09, 0.06), (0, -0.115, 0.075), (0.20, -0.09, 0.06)], 0.024, metal('#cfd4dc'), n=6, s=3); tube([(-0.20, -0.09, 0.0), (0, -0.115, 0.015), (0.20, -0.09, 0.0)], 0.024, metal('#cfd4dc'), n=6, s=3)
    sock(C, 111.0, depth)


def sock(C, x, depth):
    """The other one never came back from the wash."""
    d = float(depth(np.array([x]), np.array([14.0]))[0]) - 0.36; a, b, r_ = knit('#3f9a94', n1=11, n2=6.0), knit('#fff0dc', n1=11, n2=6.0), knit('#e8604c', n1=11, n2=6.0)
    S = [(x, 6.2), (x + 0.2, 12), (x + 0.1, 18), (x + 0.2, 23.0), (x + 1.5, 27.6), (x + 4.8, 30.4), (x + 8.4, 31.4), (x + 11.0, 31.6)]; Q = spline(np.array([E(p, q, d) for p, q in S]), 14); n = len(Q); R = np.interp(np.linspace(0, 1, n), [0, 0.10, 0.42, 0.62, 0.80, 1], [0.44, 0.43, 0.40, 0.47, 0.44, 0.40]); cut = [0, 10, 19, 28, 37, 46, 55, 64, 73, 82, n - 1]; F = dict(n=26, raw=True, flat=(0.52, 1.0), side=(0, 1, 0))
    for i in range(len(cut) - 1): u, v = cut[i], cut[i + 1]; tip = i == len(cut) - 2; tube(Q[u:v + 1], R[u:v + 1], r_ if tip else (a, b)[i % 2], caps=(0, 1 if tip else 0), **F)
    ball(E(x - 0.5, 28.4, d + 0.01), (0.40, 0.215, 0.36), r_, n=22, m=14); tube([E(x + 4.35 * cos(t), 6.4 + 0.5 * sin(t), d - 0.24 * sin(t)) for t in np.linspace(0, PI, 11)], 0.10, a, n=10, raw=True)


# ---------- the kitchen ----------

def accordion():
    """Hakan Demir: a frill, two half curtains, and tulips, because in Ankara there were always tulips."""
    ch = fabric(print_='check-red', weave=0.7, pitch=0.06, tone=0.1); red = fabric('#d9483a', pitch=0.06, weave=0.8); w = yarn('#fff3dc', twist=5); br = BRASS()
    A, B, _ = halves('accordion')
    for C in (A, B):
        hang(C, ch, hem=None, mode='arc', tile=(4.8, 4.8), y0=47.6, rows=84); band(C, 105.0, 109.6, red, up=0.05); cordon(C, 107.3, 0.05, w, up=0.09, wave=1.0, step=1.8); buttons(C, 57.6, 0.12, gloss('#fff3dc', rough=0.25)); frill(C, 47.6, red)
    d = min(float(q.flat(np.arange(q.n) + 0.5, np.full(q.n, 53.5))[1].min()) for q in (A, B)) - 0.22; rod(A, -4, 84, 52.0, seed=5, d=d, r=0.10, R=0.235); rod(B, 84, 172, 52.0, seed=6, d=d, r=0.10, R=0.235)
    # the frill along the top
    V = Pleats(-6, 174, 21, seed=171, deep=0.17, lead='', pinch=0, wild=0.55, bulge=0.7, split=0, crumple=0.5, flare=0); p = np.linspace(-0.4, 21.4, 21 * 26); top, bot = -4.0, lambda q: 13.4 + 3.6 * np.abs(np.sin(q * PI)) ** 0.75; t = np.linspace(0, 1, 34)[:, None]; Y = top + (bot(p)[None] - top) * t; G = np.tile(p, (34, 1)); L = V.settled(p, np.array([10.0]))[0]; P = V.pt(G, Y); P[..., 1] = P[..., 1] - 0.35 - 0.14 * t ** 1.5
    skin(P, np.stack([np.tile(L, (34, 1)) / 4.8, 1 - (Y / 10) / 4.8], 2), np.stack([np.tile(L, (34, 1)), Y / 10], 2), ch, 0.045); tube(P[-1][::2], 0.085, red, n=9, raw=True); q = P[int(34 * 0.62)][::2]
    # tulips
    c = E(57, 51.0, d); pot = clay('#d9744a', rough=0.75, scale=1.5); rim = 1.02
    with at(c):
        lathe([(0.0, 0.0), (0.40, 0.0), (0.43, 0.05), (0.56, 0.80), (0.60, 0.84), (0.665, 0.86), (0.68, 1.08), (0.64, 1.13), (0.57, 1.11), (0.54, 0.98), (0.0, 0.96)], pot, n=40, s=2); ball((0, 0, 0.97), (0.55, 0.55, 0.10), clay('#6a4434', rough=0.95, scale=2.0), n=24, m=10); tube([(0.505 * cos(a), 0.505 * sin(a), 0.46) for a in np.linspace(0, TAU, 40)], 0.045, clay('#fff0d8', sss=0), n=8, raw=True)
    gm, gl = felt('#6cb35c', scale=0.8), felt('#8fcc72', scale=0.8); st = yarn('#6cb35c', twist=3)
    for a, l, wd, dd, m in ((-2.35, 17, 2.7, 0.10, gm), (-0.80, 16, 2.7, 0.12, gm), (-1.95, 15, 2.3, -0.36, gl), (-1.12, 13.5, 2.4, -0.38, gl), (-2.75, 10.5, 2.1, -0.20, gl), (-0.42, 10, 2.0, -0.22, gm)): blade(57 + 2.2 * cos(a), 40.4, a, l, wd, d + dd, m)
    for x, y, dd, cl in ((57.4, 26.4, 0.02, '#e8483c'), (50.0, 30.0, -0.22, '#ffb84a'), (64.6, 29.4, -0.20, '#ff7f9a')): tube([E(57 + (x - 57) * 0.25, 41, d - 0.05), E(57 + (x - 57) * 0.75, (41 + y) / 2, d + dd), E(x, y + 2.2, d + dd)], [0.062, 0.055, 0.05], gm, n=9); tulip(E(x, y + 2.0, d + dd), 0.42, cl)


def frill(C, y, mat, r=0.06): tube(C.pt(np.linspace(C.p0, C.p1, C.n * 14), y, 0.0), r, mat, n=8, raw=True)


def blade(x, y, a, l, w, d, mat):
    """A long leaf that leans over at the end."""
    t = np.linspace(0, 1, 22)[:, None]; u = np.linspace(-1, 1, 7)[None]; b = a + (0.55 if cos(a) > 0 else -0.55) * t ** 2; X = x + np.cumsum(np.cos(b), 0) * l / 22; Y = y + np.cumsum(np.sin(b), 0) * l / 22; k = w * np.sin(np.clip(t * 0.93 + 0.07, 0, 1) * PI) ** 0.62; XX = X - np.sin(b) * u * k; YY = Y + np.cos(b) * u * k; D = d + 0.11 * np.abs(u) * k / 2.4 - 0.28 * t ** 2
    skin(np.stack([XX / 10, D, -(YY / 10 + D * math.sin(13 * PI / 180)) / math.cos(13 * PI / 180)], 2), None, np.stack([u * k / 10, t * l / 10 + 0 * u], 2), mat, 0.05)


def tulip(c, r, hexs):
    m = felt(hexs, scale=0.8); dark = felt(mix2(hexs, '#7a1a2a', 0.18), scale=0.8)
    for k in range(6):
        a = k / 6 * TAU + (0.5 if k % 2 else 0.0) * TAU / 6 + 0.35; q = m if k % 2 else dark; R = r * (0.72 if k % 2 else 0.62); t = np.linspace(0, 1, 14)[:, None]; u = np.linspace(-1, 1, 9)[None]; w = 1.05 * np.sin(np.clip(t * 0.80 + 0.12, 0, 1) * PI) ** 0.7 * (1 - 0.25 * t); rr = R * (0.25 + 0.95 * np.sin(np.clip(t * 1.1 + 0.08, 0, 1) * PI * 0.62)) * (1 - 0.22 * t ** 3); b = a + u * w * 0.78; z = r * 2.35 * t ** 0.92 - 0.10 * r * u ** 2 * t
        P = np.stack([c[0] + rr * np.cos(b), c[1] + rr * np.sin(b), c[2] + z], 2); o = skin(P, None, np.stack([u + 0 * t, t + 0 * u], 2), q, 0.05); o.modifiers['t'].offset = 1


def mix2(a, b, t): return '#%02x%02x%02x' % tuple(int(round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t)) for i in (1, 3, 5))


# ---------- the jungle ----------

GREENS = ('#4f9a58', '#68b263', '#3f8a5c', '#8cc873', '#55a873', '#77bd6a')


def bigleaf(x, y, a, L, w, d, col, kind='oval', bend=0.0, seed=1, vein='#d3efa2', arch=0.35, fold=0.05, back=None, stem=0.0, ns=70):
    """A felt leaf with its veins sewn in. It starts at (x, y) and points along a (0 right, pi/2 down, as on a canvas); L long, w wide from the middle to the edge."""
    rn = random.Random(seed); s, u = np.linspace(0, 1, ns)[:, None], np.linspace(-1, 1, 25)[None]; b = a + bend * s ** 1.4; cx, cy = x + np.cumsum(np.cos(b), 0) * L / ns, y + np.cumsum(np.sin(b), 0) * L / ns
    if kind == 'round': W = w * np.sqrt(np.clip(1 - (2 * s - 1) ** 2, 0.0004, 1)); lean = 0.0
    elif kind == 'heart': W = w * np.sin(np.clip(0.20 + 0.80 * s, 0, 1) * PI) ** 0.62 * (1 - 0.35 * s ** 3) + 0.02; lean = 0.10
    elif kind == 'split': W = w * np.sin(np.clip(0.18 + 0.82 * s, 0, 1) * PI) ** 0.62; n = 6.0; c = np.clip(np.cos((s * n + 0.5) * TAU), 0, 1) ** 5; W = W * (1 - 0.62 * c * smooth(0.06, 0.2, s) * smooth(1.0, 0.86, s)) + 0.02; lean = 0.30
    else: W = w * np.sin(np.clip(0.05 + 0.95 * s ** 0.86, 0, 1) * PI) ** 0.85 + 0.02; lean = 0.24
    q = np.abs(u); fwd = lean * w * q ** 1.2 * (1 - 0.6 * s) - (0.55 * w * q ** 1.6 * np.clip(1 - s * 3.2, 0, 1) ** 1.3 if kind in ('heart', 'split') else 0)
    def P(s_, u_, up=0.0):
        g = lambda A: np.interp(s_, s[:, 0], A[:, 0]); bb, ww = g(b), g(W); f = np.interp(s_, s[:, 0], np.arange(ns)) * 0; qq = np.abs(u_); fw = lean * w * qq ** 1.2 * (1 - 0.6 * s_) - (0.55 * w * qq ** 1.6 * np.clip(1 - s_ * 3.2, 0, 1) ** 1.3 if kind in ('heart', 'split') else 0)
        X, Y = g(cx) - np.sin(bb) * u_ * ww + np.cos(bb) * fw, g(cy) + np.cos(bb) * u_ * ww + np.sin(bb) * fw; D = d + fold * qq * ww - arch * np.sin(np.clip(s_, 0, 1) * PI * 0.9) - 0.03 * np.sin(s_ * 17 + seed) * qq ** 2 * (ww / 6) - 0.10 * qq ** 2 * np.sin(s_ * 9 + seed * 2 + (u_ > 0) * 2) * ww / 10 - up; return np.stack([X / 10, D, -(Y / 10 + D * math.sin(13 * PI / 180)) / math.cos(13 * PI / 180)], -1)
    S_, U_ = np.broadcast_arrays(s, u); o = skin(P(S_, U_), None, np.stack([U_ * w / 10 + seed * 1.7, S_ * L / 10], 2), felt(col, scale=0.7), 0.055); m = yarn(vein, twist=5)
    k = max(4, int(L / (8.0 if kind != 'round' else 6.0))); T = []
    for i in range(k):
        for e in (-1, 1):
            c = (0.5 / 6 + i / 6 if kind == 'split' else 0.12 + 0.74 * (i + (0.25 if e > 0 else 0)) / k); c = c + (0.5 / 6 if kind == 'split' else 0)
            if c > 0.93: continue
            r = 0.80 if kind != 'split' else 0.86; n = max(2, int(r * float(np.interp(c, s[:, 0], W[:, 0])) / 2.5))
            for j in range(n): t = (j + np.linspace(0.12, 0.76, 4)) / n * r + 0.03; h = np.linspace(-1, 1, 4); T.append(P(np.full(4, c) + 0.10 * t * (0 if kind != 'round' else 1), e * t, 0.045 - 0.02 * h ** 2))
    if T: bundle(np.array(T), 0.030, m, n=5)
    t = np.linspace(0.0, 0.95, 40); tube(P(t, 0 * t, 0.035), np.linspace(0.075, 0.03, 40), m, n=7, raw=True)
    if stem: tube([P(np.array([0.02]), np.array([0.0]))[0], E(x - cos(a) * stem * 0.5, y - sin(a) * stem * 0.5, d + 0.1), E(x - cos(a) * stem, y - sin(a) * stem, d + 0.35)], [0.075, 0.085, 0.10], felt(mix2(col, '#c8d88a', 0.35), scale=0.8), n=9)
    return P


def blossom(x, y, d, r, col, mid='#ffd257', a=0.3, tilt=0.35):
    """Five petals and something for the bees."""
    c = E(x, y, d); m = felt(col, scale=0.8)
    with at(c, (PI / 2 - tilt, 0, a)):
        for i in range(5):
            b = i / 5 * TAU; t = np.linspace(0, 1, 12)[:, None]; u = np.linspace(-1, 1, 9)[None]; w = 0.60 * np.sin(np.clip(0.12 + 0.80 * t, 0, 1) * PI) ** 0.6; rr = r * (0.10 + 0.95 * t) * (1 - 0.10 * u ** 2 * t); z = r * (0.30 * t ** 1.5 - 0.16 * t ** 4 + 0.10 * np.abs(u) * t); P = np.stack([rr * np.cos(b + u * w), rr * np.sin(b + u * w), z], 2); skin(P[:, ::-1], None, np.stack([u + 0 * t, t + 0 * u], 2), m, 0.05)
        ball((0, 0, r * 0.16), (r * 0.24, r * 0.24, r * 0.20), felt(mid, scale=0.8), n=18, m=12); beads([(cos(q) * r * 0.27, sin(q) * r * 0.27, r * 0.22) for q in np.linspace(0, TAU, 9, endpoint=False)], r * 0.055, clay('#fff0b8'), n=8, m=6)


def creeper(P, d, seed, col, k=1.0, step=5.6):
    """Ivy, coming in by the top."""
    Q = spline(np.array([E(x, y, d - 0.02 * i) for i, (x, y) in enumerate(P)]), 10); tube(Q, 0.055, felt('#6a9a4e', scale=0.8), n=8, raw=True); rn = random.Random(seed); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = int(L[-1] * 10 / step)
    for i in range(1, n + 1):
        j = int(np.argmin(np.abs(L - i * step / 10))); x, y = pic(Q[j]); t = Q[min(j + 3, len(Q) - 1)] - Q[max(j - 3, 0)]; a = math.atan2(-t[2], t[0]); e = 1 if i % 2 else -1; q = k * (1.12 - 0.5 * i / n) * rn.uniform(0.9, 1.1)
        bigleaf(x, y, a + e * rn.uniform(0.75, 1.15), 7.4 * q, 3.5 * q, d - 0.18 - 0.05 * (i % 3), GREENS[(col + i) % len(GREENS)], 'heart', seed=seed * 9 + i, arch=0.12, ns=26)


def plants():
    """Tilda says it is only until spring. She said so last spring."""
    G = GREENS; N_ = '#35784f', '#3b8256', '#31704e'
    # what grows furthest back, so that hardly any night comes in; nothing crosses the middle
    for i, (x, y, a, L, w) in enumerate([(-3, 30, -0.35, 40, 13), (-4, 62, -0.15, 44, 13), (-2, 96, -0.55, 46, 14), (26, 124, -1.65, 48, 13), (52, 124, -1.45, 44, 12), (70, 122, -1.62, 46, 11), (14, -4, 1.0, 38, 12), (40, -5, 1.35, 36, 12), (66, -5, 1.62, 38, 11.5), (36, 92, -1.2, 40, 12), (40, 64, -1.0, 36, 11), (58, 74, -1.5, 34, 11), (24, 60, -0.9, 34, 11), (73.5, 88, -1.60, 48, 10.0), (73.5, 50, -1.52, 40, 9.8), (74, -6, 1.60, 34, 9.4), (74, 122, -1.52, 42, 9.6),
                                             (171, 26, 3.5, 40, 13), (172, 58, 3.3, 44, 13), (170, 92, 3.7, 46, 14), (142, 124, -1.5, 48, 13), (116, 124, -1.7, 44, 12), (98, 122, -1.52, 46, 11), (154, -4, 2.1, 38, 12), (128, -5, 1.8, 36, 12), (102, -5, 1.52, 38, 11.5), (132, 92, -1.95, 40, 12), (128, 64, -2.1, 36, 11), (110, 74, -1.65, 34, 11), (144, 60, -2.2, 34, 11), (94.5, 92, -1.54, 48, 10.0), (94.5, 54, -1.62, 42, 9.8), (94, -6, 1.54, 36, 9.4), (94, 122, -1.62, 42, 9.6)]):
        bigleaf(x, y, a, L, w, 1.25 + 0.05 * (i % 4), N_[i % 3], seed=i + 100, vein='#7fb98a', arch=0.2, ns=36)
    # the big ones
    A = [(-5, 119, -0.86, 50, 15.5, -0.10, G[0], 'split', 0.15), (31, 126, -1.52, 58, 15.0, 0.15, G[2], 'oval', -0.05), (64, 126, -1.72, 47, 11.8, -0.25, G[1], 'oval', 0.10), (-4, 45, 0.10, 45, 13.0, 0.25, G[4], 'oval', 0.35), (13, -5, 1.15, 44, 12.5, 0.10, G[0], 'oval', 0.25), (50, -6, 1.42, 40, 12.5, 0.30, G[2], 'heart', 0.05),
         (174, 119, -2.28, 50, 15.5, -0.05, G[1], 'oval', -0.15), (134, 126, -1.62, 60, 16.5, 0.10, G[4], 'split', 0.06), (101, 126, -1.42, 45, 11.5, -0.25, G[0], 'oval', -0.10), (172, 47, 3.02, 45, 13.0, 0.25, G[2], 'oval', -0.35), (155, -5, 1.98, 46, 13.0, 0.10, G[4], 'oval', -0.25), (117, -6, 1.70, 38, 12.0, 0.30, G[1], 'heart', -0.05)]
    for i, (x, y, a, L, w, d, c, k, b) in enumerate(A): bigleaf(x, y, a, L, w, d, c, k, bend=b, seed=i + 1, ns=110 if k == 'split' else 70)
    # little round ones at the bottom, ivy from the top
    for i, (x, y, a, r) in enumerate([(10, 112, -1.9, 6.2), (21, 104, -1.3, 6.8), (15, 97, -1.7, 5.4), (4, 101, -2.2, 5.2), (47, 114, -1.6, 6.0), (56, 107, -1.1, 5.4), (41, 105, -2.0, 5.0), (75, 111, -1.6, 5.6), (92, 111, -1.5, 5.4), (117, 113, -1.4, 6.2), (110, 104, -1.9, 5.4), (124, 104, -1.0, 5.0), (158, 111, -1.4, 6.4), (149, 104, -2.0, 6.0), (156, 97, -1.6, 5.2), (165, 101, -1.0, 5.0)]): bigleaf(x, y, a, r * 2, r, -0.62 - 0.07 * (i % 3), G[(3, 5, 1)[i % 3]], 'round', seed=i + 40, arch=0.10, fold=-0.02, stem=17, ns=30)
    creeper([(27, -3), (29, 8), (25.5, 19), (28.5, 30), (26, 41), (28, 49)], -0.75, 3, 1); creeper([(74, -3), (72, 7), (75, 17), (72.5, 27), (74.5, 35)], -0.70, 4, 3, 0.92); creeper([(97, -3), (99, 9), (95.5, 20), (98, 31), (96, 42)], -0.72, 5, 5, 0.95); creeper([(141, -3), (139, 8), (143, 18), (140, 27), (142.5, 36)], -0.78, 6, 0)
    for x, y, r, c, a in ((44.0, 74.0, 0.80, '#ff8fb4', 0.2), (12.5, 66.5, 0.62, '#ffd4e2', -0.3), (62.0, 40.5, 0.58, '#ffd4e2', 0.4), (151.5, 70.0, 0.76, '#ff8fb4', -0.2), (105.5, 84.0, 0.60, '#ffd4e2', 0.3), (122.0, 24.5, 0.62, '#ff8fb4', 0.1)): blossom(x, y, -1.05, r, c, a=a)
    # two white berries that look back
    for x in (117.8, 125.0): e = E(x, 61.5, -0.95); ball(e, 0.31, gloss('#ffffff', rough=0.12), n=26, m=18); ball(e + v3(-0.035, -0.235, -0.03), 0.135, gloss('#3a2a4a', rough=0.1), n=18, m=12); ball(e + v3(-0.085, -0.345, 0.035), 0.04, gloss('#ffffff'), n=10, m=8); tube([e + v3(0.02, 0.05, 0.28), e + v3(0.05, 0.05, 0.50), e + v3(0.12, 0.10, 0.72)], 0.04, felt('#6a9a4e', scale=0.8), n=7)
    ladybird(E(36.5, 96.0, -0.62), 0.27, 0.7)


def ladybird(c, r, a):
    with at(c, (0.9, 0, a)):
        ball((0, 0, 0), (r, r * 1.18, r * 0.72), gloss('#ee4b3c', rough=0.2), n=24, m=16); k = gloss('#3a2a3a', rough=0.3); ball((0, -r * 1.02, -0.02), (r * 0.55, r * 0.42, r * 0.44), k, n=18, m=12); tube([(0, -r * 0.8, r * 0.52), (0, 0, r * 0.735), (0, r * 1.05, r * 0.33)], 0.016, k, n=6)
        for x, y in ((0.42, -0.45), (0.55, 0.25), (0.28, 0.75)):
            for s in (-1, 1): z = math.sqrt(max(0, 1 - x * x - (y / 1.18) ** 2)); ball((s * x * r, y * r, z * r * 0.72), (r * 0.17, r * 0.17, r * 0.07), k, n=10, m=7)
        for s in (-1, 1): ball((s * r * 0.25, -r * 1.30, r * 0.16), r * 0.13, gloss('#ffffff'), n=10, m=7); tube([(s * r * 0.2, -r * 1.25, r * 0.3), (s * r * 0.36, -r * 1.65, r * 0.55)], 0.014, k, n=5)


BOX = dict(box=(0, 0, W_, H_), ppu=4)
SPRITES = {f'drape-{k}': dict(BOX, make=f) for k, f in dict(clock=clock, leak=leak, trumpet=trumpet, piano=piano, cello=cello, broom=broom, glasses=glasses, shower=shower, cradle=cradle, snorer=snorer, gramophone=gramophone, tent=tent, astronomer=astronomer, tap=tap, pingpong=pingpong, morse=morse, fish=fish, ghost=ghost, novelist=novelist, dog=dog, knitter=knitter, bass=bass, accordion=accordion, plants=plants).items()}
