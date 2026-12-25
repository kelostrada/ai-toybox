"""Little lit rooms: what one sees through the front door, the window of the girls, the shop front and the cellar window.

Picture coordinates as in outdoor.py. Every room fills its box to the very edge. The lamps of the house do the work in here, so each piece turns
the day down for itself (dim). A Floor knows where things stand: F(x, d, h) is the point at picture x, d units deep and h units above the boards."""
from wall import *
from street import Bunch, tin, heartline


def dim(sky=0.4, sun=0.0):
    """How much of the light outside comes in. Every piece sets it, because the day is made only once for the whole file."""
    for l in bpy.data.lights:
        if l.type == 'SUN': l.energy = 2.75 * sun
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.60 * sky


class Floor:
    """The floor of a room whose front edge shows up at picture height y."""
    def __init__(s, y): s.z = float(E(0, y, 0)[2])
    def __call__(s, x, d, h=0.0): return v3(x / 10, d, s.z + h)


# ---------- what rooms are made of ----------

@cached
def paper(a, b, line, w=0.6, kind='flower', spot='#f08a72', eye='#fff6e0', k=0.15, tall=1.0):
    """Printed wallpaper: stripes a and b, w wide, a thin line between them, something small printed on every b."""
    n = Nodes('paper'); L = n.loc(); sp = n.add('SeparateXYZ', {0: L}); x, z = sp.outputs[0], sp.outputs[2]
    fx = n.m1('FRACT', n.m1('DIVIDE', x, 2 * w)); s = n.m1('LESS_THAN', fx, 0.5); h = n.m1('SUBTRACT', n.m1('FRACT', n.m1('MULTIPLY', fx, 2.0)), 0.5); c = n.blend(s, a, b)
    c = n.blend(n.m1('GREATER_THAN', n.m1('ABSOLUTE', h), 0.5 - 0.02 / w), c, line); u = n.m1('MULTIPLY', h, w); v = n.m1('MULTIPLY', n.m1('SUBTRACT', n.m1('FRACT', n.m1('DIVIDE', z, tall)), 0.5), tall)
    d = n.m1('SQRT', n.m1('ADD', n.m1('MULTIPLY', u, u), n.m1('MULTIPLY', v, v))); g = n.m1('ARCTAN2', u, v); q = n.m1('ABSOLUTE', n.m1('COSINE', n.m1('MULTIPLY', g, 2.5)))
    r = n.m1('MULTIPLY', n.m1('ADD', 0.62 if kind == 'flower' else 0.42, n.m1('MULTIPLY', n.m1('POWER', q, 0.8 if kind == 'flower' else 3.0), 0.38 if kind == 'flower' else 0.58)), k)
    c = n.blend(n.m1('MULTIPLY', n.m1('LESS_THAN', d, r), s), c, spot)
    if kind == 'flower': c = n.blend(n.m1('MULTIPLY', n.m1('LESS_THAN', d, k * 0.30), s), c, eye)
    a_ = n.noise(L, 0.8, 3); b_ = n.noise(L, 14, 4, 0.7); c = n.blend(0.22, c, n.ramp(a_, [(0.34, '#c8a8a0'), (0.62, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.14, c, n.ramp(b_, [(0.3, '#b0a0a0'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.92, spec=0.12, normal=n.bump(b_, 0.02, 0.35)); return n.m


def wall_(x0, x1, y0, z0, d, mat):
    """The back wall, from picture x0 to x1 and from picture height y0 down to z0."""
    t = E(0, y0, d)[2]; return mk([(x0 / 10, d, z0), (x1 / 10, d, z0), (x1 / 10, d, t), (x0 / 10, d, t)], [(0, 1, 2, 3)], mat, smooth=False)


def tiles(z, x0, x1, d0, d1, q, cols, seed=1, mat=None):
    """A chequered floor, counted from the back wall."""
    P, C = [], []; r = random.Random(seed)
    for i in range(int(math.ceil((x1 - x0) / q))):
        for j in range(int(math.ceil((d1 - d0) / q))): P.append((x0 + (i + 0.5) * q, d1 - (j + 0.5) * q, z - 0.05 + r.uniform(-0.007, 0.007), q - 0.03, q - 0.03, 0.10)); C.append(mix(cols[(i + j) % len(cols)], '#8a5a50', r.uniform(0, 0.07)))
    pieces(*CUBE, P, C, mat or tinted(rough=0.30, grain=0.25, coat=0.35, dark=0.22), bev=0.018); box(((x0 + x1) / 2, (d0 + d1) / 2, z - 0.084), (x1 - x0 + 1, d1 - d0 + 1, 0.10), clay('#ecd6b8', rough=0.9, sss=0), bev=0)


def planks(z, x0, x1, d0, d1, w, hexes, seed=1, rough=0.36):
    """Boards running away from us."""
    r = random.Random(seed); x = x0
    while x < x1:
        y = d0 - r.uniform(0, 2)
        while y < d1: l = r.uniform(2.4, 4.6); e = min(d1, y + l); box((x + w / 2, (y + e) / 2, z - 0.05), (w - 0.03, e - y - 0.03, 0.10), wood(r.choice(hexes), axis=1, rough=rough, grain=0.8, coat=0.2), bev=0.015); y = e
        x += w
    box(((x0 + x1) / 2, (d0 + d1) / 2, z - 0.13), (x1 - x0 + 1, d1 - d0 + 1, 0.10), clay('#6a4232', rough=0.9, sss=0), bev=0)


def framed(x, y, w, h, d, tex, mat, tilt=0.0, fw=0.11):
    """A picture on the wall, its middle at (x, y)."""
    with at(E(x, y, d - 0.09), (0, tilt, 0)):
        a, b = w / 10, h / 10
        for s in (-1, 1): box((0, 0, s * (b / 2 + fw / 2 - 0.02)), (a + fw * 2 - 0.02, 0.14, fw), mat, bev=0.03); box((s * (a / 2 + fw / 2 - 0.02), 0, 0), (fw, 0.14, b), mat, bev=0.03)
        card((0, 0.02, 0), a, b, image(tex, rough=0.8) if isinstance(tex, str) else tex); return ball((0, -0.02, b / 2 + fw + 0.10), 0.035, brass(), n=10, m=8)


def garland(P, l=0.27, r=0.10, n=150, seed=2, lights=9, s=6):
    """Fir twigs wound round a string, with small lamps in them."""
    C = spline(P, s); rnd = random.Random(seed); T, A, B = frames(C, (0, 1, 0)); hues = ('#4c9a4a', '#6cb858', '#3c8244'); G = [Bunch() for _ in hues]; m = len(C); tube(C, r * 0.6, felt('#3a7a3c'), n=8, raw=True)
    for i in range(n):
        q = min(m - 1, int(rnd.random() * m)); a = rnd.uniform(0, TAU); o = A[q] * cos(a) + B[q] * sin(a); d = unit(o + T[q] * rnd.uniform(0.3, 1.0)); p = C[q] + o * r * 0.4; k = l * rnd.uniform(0.7, 1.1); G[i % 3].tube([p, p + d * k * 0.55, p + d * k], [0.035, 0.042, 0.012], n=5, k=2)
    for g, h in zip(G, hues): g.done(yarn(h, twist=4))
    for i in range(lights): q = int((i + 0.5) / lights * (m - 1)); a = rnd.uniform(-2.4, -0.7); p = C[q] + v3(0, -1, 0) * (r + 0.07) + v3(0, 0, 0.09 * sin(a * 3)); ball(p, 0.062, lampglow('#ffd070', 1.55), n=12, m=9)


# ---------- the hall ----------

def welly(o, h, hex, yaw=0.0, trim_='#fff2d8', extra=None, lie=0.0):
    """A rubber boot h high; the heel is at o, the toe points along +x until it is turned."""
    m, t, so = gloss(hex, rough=0.20, coat=0.5), gloss(trim_, rough=0.3, coat=0.3), clay('#6a5058', rough=0.6, sss=0)
    with at(o, (0, 0, yaw), h), at((0, 0, 0), (lie, 0, 0)):
        def w(V): V = V.copy(); f = (V[:, 0] + 1) / 2; V[:, 1] *= 0.86 + 0.24 * np.sin(np.clip(f * 1.1, 0, 1) * PI); V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * (1.45 - 0.62 * f), np.maximum(V[:, 2], -0.60)); return V
        ball((0.155, 0, 0.165), (0.385, 0.205, 0.165), m, n=34, m=22, warp=w); tube([(0.0, 0, 0.14), (-0.01, 0, 0.36), (-0.005, 0, 0.62), (-0.015, 0, 0.96)], [0.19, 0.172, 0.19, 0.222], m, n=28, s=7, flat=(1.0, 0.88), side=(1, 0, 0), caps=(0.4, 0))
        with at((-0.015, 0, 0.955), (0, 0, 0), (1, 0.88, 1)): lathe([(0.226, -0.055), (0.250, -0.045), (0.250, 0.030), (0.226, 0.040), (0.195, 0.020)], t, n=34, s=2); lathe([(0.21, 0.01), (0.19, -0.06), (0.0, -0.08)], clay('#7a4a50', rough=0.8, sss=0), n=28)
        out = [(cos(a) * 0.405 + 0.15, sin(a) * (0.205 + 0.03 * cos(a))) for a in np.arange(36) / 36 * TAU]; loft([[(x, y, z) for x, y in out] for z in (0.0, 0.065)], so, sharp=40, bev=0.02)
        tube([(0.155 + 0.385 * cos(a), 0.215 * sin(a), 0.085) for a in np.linspace(-1.5, 1.5, 15)], 0.026, t, n=8, s=1)
        if extra == 'dots':
            for i in range(26): a, z = i * 2.4, 0.30 + 0.58 * i / 26; r = float(np.interp(z, (0.14, 0.36, 0.62, 0.96), (0.19, 0.172, 0.19, 0.222))); ball((cos(a) * r - 0.01, sin(a) * r * 0.88, z), 0.034, t, n=10, m=7)
        if extra == 'star':
            for y in (-1, 1): slab([(cos(PI / 2 + i * PI / 5) * (0.115 if i % 2 == 0 else 0.052) - 0.01, sin(PI / 2 + i * PI / 5) * (0.115 if i % 2 == 0 else 0.052) + 0.66) for i in range(10)], 0.03, t, y=y * 0.175 - 0.015, bev=0.006)
        if extra == 'frog':
            for y in (-1, 1): ball((0.33, 0.105 * y, 0.345), 0.082, m, n=16, m=12); ball((0.378, 0.120 * y, 0.365), 0.052, gloss('#ffffff'), n=14, m=10); ball((0.415, 0.126 * y, 0.370), 0.028, gloss('#2a1a20'), n=10, m=8)


def raincoat(p, k=1.0):
    """A small yellow one, hung up by its loop."""
    m, d = clay('#ffcf2c', rough=0.34, coat=0.35, sss=0.05, lumps=0.8), clay('#e8a91c', rough=0.4, coat=0.2, sss=0.0); S_ = lambda z, w, t, y=0.0: [(cos(a) * w * (1 + 0.05 * sin(a * 5 + z * 3)), y + sin(a) * t * (1 + 0.10 * sin(a * 4 + z * 2)), z) for a in np.arange(30) / 30 * TAU]
    with at(p, k=k):
        loft([S_(-0.18, 0.16, 0.12), S_(-0.26, 0.36, 0.17), S_(-0.42, 0.47, 0.20), S_(-0.80, 0.50, 0.22), S_(-1.35, 0.60, 0.25), S_(-1.90, 0.72, 0.28), S_(-1.96, 0.70, 0.26)], m, sub=1)
        for s in (-1, 1): tube([(0.36 * s, 0, -0.34), (0.56 * s, -0.04, -0.72), (0.66 * s, -0.05, -1.28)], [0.17, 0.165, 0.185], m, n=18, s=6, caps=(1, 0.1)); lathe_(v3(0.665 * s, -0.05, -1.30), [(0.150, 0.02), (0.195, 0.03), (0.20, -0.05), (0.15, -0.07)], d)
        ball((0, 0.05, -0.17), (0.30, 0.20, 0.25), m, n=26, m=18); ball((0, -0.10, -0.22), (0.20, 0.10, 0.17), d, n=20, m=14); tube([(0.0, -0.225, -0.44), (0.0, -0.255, -1.1), (0, -0.30, -1.92)], 0.022, d, n=6, s=4)
        for z in (-0.62, -0.98, -1.34): ball((0.07, -0.262 - 0.022 * (-z), z), (0.050, 0.03, 0.050), gloss('#3f8fd0'), n=12, m=9)
        for s in (-1, 1): box((0.33 * s, -0.255, -1.42), (0.30, 0.05, 0.22), m, bev=0.03); box((0.33 * s, -0.275, -1.33), (0.33, 0.05, 0.09), d, bev=0.02)


def lathe_(c, prof, mat, n=28, rot=(0, 0, 0), **k):
    with at(c, rot): return lathe(prof, mat, n=n, **k)


def brolly(p, hex='#e8503c'):
    """A closed umbrella on its crook."""
    m = cloth(hex, wrinkle=0.5, uv=False)
    with at(p): tube([(-0.17, 0, -0.17), (-0.15, 0, 0.0), (0, 0, 0.055), (0.10, 0, -0.03), (0.10, 0, -0.3), (0.10, 0, -2.2)], [0.045, 0.045, 0.045, 0.045, 0.03, 0.02], wood('#c88a4e', coat=0.3), n=10, s=6); lathe_((0.10, 0, 0), [(0.05, -0.52), (0.115, -0.62), (0.17, -0.95), (0.150, -1.4), (0.07, -1.98), (0.03, -2.02)], m, n=40, s=4, wave=lambda a, z: 0.13 * np.cos(a * 6 + z * 1.5)); lathe_((0.10, 0, 0), [(0.10, -0.76), (0.182, -0.74), (0.182, -0.82), (0.10, -0.84)], felt('#ffd45a'), n=24)


def mousehole(p, k=1.0):
    """An arched door for somebody very small. The light is on."""
    with at(p, k=k):
        A = [(-0.25, 0)] + [(cos(a) * 0.25, 0.34 + sin(a) * 0.25) for a in np.linspace(PI, 0, 15)] + [(0.25, 0)]
        slab(A, 0.05, lampglow('#ffc65a', 1.0), y=-0.02, bev=0); tube([(x, -0.04, z) for x, z in A], 0.045, wood('#b9763c', coat=0.2), n=9, s=1); f = wood('#e0605a', coat=0.3)
        with at((0.26, -0.06, 0), (0, 0, rad(62))): slab([(x - 0.25, z) for x, z in A], 0.035, f, bev=0.008); ball((-0.42, -0.02, 0.28), 0.03, brass(), n=10, m=7)
        box((0, -0.30, 0.012), (0.62, 0.30, 0.03), felt('#4aa39a'), bev=0.01)


def hall():
    """Stripes, a red runner, everybody's wellies. The left half is free for whoever opens the door."""
    dim(0.62); F = Floor(102); D = 7.6; cream, creamx = oldpaint('#fff3df', '#c8a080', wear=0.10, dirt=0.16), oldpaint('#fff3df', '#c8a080', axis=0, wear=0.10, dirt=0.16); mint, mintx = oldpaint('#c6ebdb', '#f4ead2', wear=0.06, dirt=0.09), oldpaint('#c6ebdb', '#f4ead2', axis=0, wear=0.08, dirt=0.09); honey = lambda ax=0: wood('#dc9a56', axis=ax, rough=0.34, coat=0.3)
    wall_(-4, 72, -5, F.z, D, paper('#ffd98e', '#fff0cc', '#ee9a74', 0.52, spot='#f0896c', k=0.135, tall=0.95)); tiles(F.z, -0.4, 7.4, -0.7, D, 1.02, ('#fff4dc', '#7cc4bf'))
    # panels up to the hips
    zt = 2.70; box((3.4, D - 0.03, F.z + zt / 2), (8.4, 0.06, zt), mint, bev=0)
    for i in range(8): box((-0.35 + i * 1.07, D - 0.09, F.z + 1.5), (0.22, 0.12, 2.35), mint, bev=0.025)
    for z, h in ((2.48, 0.34), (0.66, 0.30)): box((3.4, D - 0.085, F.z + z), (8.4, 0.11, h), mintx, bev=0.025)
    box((3.4, D - 0.17, F.z + 2.76), (8.4, 0.34, 0.12), creamx, bev=0.045); box((3.4, D - 0.11, F.z + 2.64), (8.4, 0.22, 0.13), creamx, bev=0.045); box((3.4, D - 0.11, F.z + 0.26), (8.4, 0.22, 0.52), creamx, bev=0.05)
    mousehole(F(11.5, D - 0.24, 0.02), 1.0); welly(F(18.0, D - 0.75), 0.36, '#ff9a3c', rad(228)); welly(F(16.0, D - 0.62), 0.36, '#ff9a3c', rad(205))
    # hooks, and what hangs on them
    dr = D - 0.20; board(4, 37.2, 33.5, 41.0, dr, D, honey(), bev=0.05, seed=3)
    for x in (8.0, 15.0, 22.0, 29.0): tube([E(x, 38.6, dr), E(x, 39.9, dr - 0.18), E(x, 39.2, dr - 0.42), E(x, 37.4, dr - 0.50)], [0.05, 0.05, 0.045, 0.045], brass(), n=9, s=5); ball(E(x, 37.0, dr - 0.50), 0.085, brass('#ffd070'), n=14, m=10)
    raincoat(E(15.0, 38.2, dr - 0.34)); brolly(E(29.0, 38.4, dr - 0.36))
    with at(E(22.2, 38.0, dr - 0.36)):       # a hat with a bobble
        lathe([(0.41, -0.62), (0.45, -0.60), (0.45, -0.36), (0.40, -0.34)], stitch('#fff0dc', n1=24, n2=9, rib=True), n=36, s=2); lathe([(0.41, -0.40), (0.42, -0.20), (0.30, 0.10), (0.0, 0.20)], stitch('#f0604a', '#fff0dc', n1=24, n2=9, stripe=0.4, duty=0.5), n=36, s=5); ball((0, 0, 0.27), 0.16, plush('#ffe07a', 1.4), n=18, m=12, warp=lambda V: V * (1 + 0.12 * np.sin(V[:, 0:1] * 19) * np.sin(V[:, 1:2] * 17) * np.sin(V[:, 2:3] * 18)))
    # up to bed
    go, ri, wd, n, yaw = 0.60, 0.58, 2.10, 9, rad(33); red, gold = felt('#e03a34', scale=0.8), felt('#ffc64a')
    with at(F(38.5, 2.55), (0, 0, yaw)):
        P = [(0, 0)] + [q for i in range(n) for q in ((i * go, (i + 1) * ri), ((i + 1) * go, (i + 1) * ri))] + [(n * go, 0)]; slab(P, wd, cream, bev=0.0)
        for i in range(n): x, h = i * go, (i + 1) * ri; box((x + go / 2 - 0.05, wd / 2 - 0.05, h + 0.035), (go + 0.10, wd + 0.14, 0.09), honey(1), bev=0.03)
        R = [(0.012 - 0.02, 0.0)]
        for i in range(n): x, h = i * go, (i + 1) * ri; R += [(x - 0.022, h - 0.04), (x - 0.125, h - 0.02), (x - 0.140, h + 0.05), (x - 0.10, h + 0.103), (x + go - 0.05, h + 0.098), (x + go - 0.022, h + 0.12)]
        for y0, y1, mat, u in ((0.42, 1.72, red, 0.0), (0.49, 0.56, gold, 0.012), (1.58, 1.65, gold, 0.012)): loft([[(x - u, y, z + u) for x, z in R] for y in np.linspace(y0, y1, 4)], mat, closed=False, cap=(False, False), sharp=50)
        for i in range(1, n): x, h = i * go, i * ri; tube([(x - 0.055, 0.32, h + 0.14), (x - 0.055, 1.82, h + 0.14)], 0.030, brass(), n=8, s=1); ball((x - 0.055, 0.30, h + 0.14), 0.05, brass('#ffd070'), n=10, m=8)
        for i in range(n):       # a heart under every step
            with at((i * go + go * 0.52, -0.012, (i + 0.42) * ri)): slab([(x * 1.0, z) for x, _, z in heartline(0.0085, 0, n=30)], 0.05, clay('#ff8f66', rough=0.35, coat=0.3, sss=0), y=-0.03, bev=0.01)
        # to hold on to
        yb = 0.10; hh = 1.75; post = [(0.15, 0), (0.15, 0.55), (0.10, 0.62), (0.13, 0.72), (0.085, 0.85), (0.105, 1.25), (0.075, 1.75), (0.12, 1.86), (0.12, 2.12), (0.07, 2.20)]
        for i in range(n): lathe_((i * go + 0.36, yb, (i + 1) * ri + 0.05), [(0.055, 0), (0.055, 0.22), (0.035, 0.28), (0.062, 0.62), (0.036, 1.05), (0.052, 1.12), (0.036, 1.2), (0.045, hh)], cream, n=14, s=2)
        lathe_((-0.16, yb, 0), [(r * 1.05, z * 1.13) for r, z in post], cream, n=26, s=2); ball((-0.16, yb, 2.66), 0.20, honey(2), n=24, m=16); tube([(-0.16, yb, 2.34 + 0.02), (n * go, yb, 2.34 + (n + 0.27) * ri)], 0.095, honey(0), n=14, s=2, flat=(1.0, 0.75), side=(0, 1, 0))
        rail = lambda t: v3(-0.16 + t, yb - 0.09, 2.36 + t * ri / go); garland([rail(t) + v3(0, -0.03, -0.30 * abs(sin(t / 1.2 * PI)) ** 1.2 - 0.02) for t in np.linspace(0.06, 4.6, 24)], n=300, lights=13, s=2, seed=5)
    with at(F(38.5, 2.55), (0, 0, yaw)), at((-0.16, yb - 0.18, 2.36), (0, 0, -yaw)): bow(0.52)
    # everybody's wellies
    for h, x, d, hx, tr, ex, w1, w2 in ((1.42, 63.5, 1.9, '#4f9e6c', '#ffe9a8', None, 214, 204), (1.18, 54.0, 1.75, '#e6453f', '#fff4e0', 'dots', 212, 226), (0.98, 45.4, 1.6, '#4a93dc', '#ffe14a', 'star', 205, 216), (0.80, 38.0, 1.45, '#ffcb2c', '#ff8a4a', None, 222, 206), (0.64, 31.6, 1.30, '#7cc64c', '#e8f6b0', 'frog', 212, 236)):
        welly(F(x - h * 3.6, d + h * 0.40), h, hx, rad(w2), tr, ex); welly(F(x, d), h, hx, rad(w1), tr, ex)
    # a mat to wipe one's feet on
    with at(F(19, 0.98, 0.0)):
        box((0, 0, 0.05), (2.5, 1.25, 0.10), plush('#e8b070', 1.8), bev=0.04)
        for s in (-1, 1): box((0, 0.53 * s, 0.065), (2.42, 0.10, 0.09), plush('#f0604a'), bev=0.02)
        for x in (-0.72, 0, 0.72):
            with at((x, 0, 0.112), (rad(-90), 0, 0)): slab([(cos(PI / 2 + i * PI / 5) * (0.23 if i % 2 == 0 else 0.105), sin(PI / 2 + i * PI / 5) * (0.36 if i % 2 == 0 else 0.165)) for i in range(10)], 0.03, plush('#fff6d8'), bev=0)
    # pictures up the stairs
    for x, y, w, h, tex, c, t in ((46.0, 43.0, 7.0, 6.0, 'p-dogs', '#c8703c', -0.03), (56.0, 33.5, 7.4, 8.6, 'cello-friends', '#3f9a94', 0.03), (64.6, 20.5, 7.5, 6.0, 'p-boat', '#e0553f', -0.02)): framed(x, y, w, h, D, tex, oldpaint(c, '#f0d0a0', wear=0.14))
    # the lamp
    o = E(36.5, 20.0, 3.4)
    with at(o):
        lathe([(0.98, 0.0), (0.92, 0.20), (0.62, 0.62), (0.26, 0.90), (0.20, 0.96)], shadeglow('#ffc562', 0.74, -0.1, 1.0), n=60, s=5, wave=lambda a, z: 0.018 * np.cos(a * 24)).modifiers.new('t', 'SOLIDIFY').thickness = 0.04
        hoop(0.985, 0.045, felt('#e8503c'), m=60); [ball((cos(a) * 0.99, sin(a) * 0.99, -0.085), 0.062, felt('#e8503c'), n=10, m=8) for a in np.arange(26) / 26 * TAU]; lathe([(0.22, 0.90), (0.21, 1.04), (0.10, 1.12), (0.0, 1.13)], brass(), n=24, s=2); tube([(0, 0, 1.1), (0, 0, 4)], 0.035, clay('#8a5a4a', sss=0), n=8, s=1); ball((0, 0, 0.05), 0.26, lampglow('#fff0c8', 9), n=20, m=14); bulb((0, -0.1, -0.35), '#ffd092', 330, 0.45)
    soft((-1.0, -9, 3.0), (3.6, 4, F.z + 4.5), 5, '#ffe6c4', 620); soft((9, -6, -2), (3.6, 4, F.z + 3), 4, '#ffd9b0', 420)


# ---------- the keys ----------

def keys():
    """The keys of the house on a red ribbon, and they have never been lost for long. The origin is the hook."""
    dim(1.0, 1.0); g = brass('#ffcf4a', rough=0.18, light=0.42, stain=0.2); rb = cloth('#e2382f', rough=0.6, uv=False)
    for s in (-1, 1): tube([(0, 0, -0.03), (0.085 * s, -0.01 * s, -0.17), (0.02 * s, 0.0, -0.36)], [0.055, 0.075, 0.05], rb, n=10, s=6, flat=(1, 0.35), side=(1, 0, 0))
    with at((0, -0.05, -0.355)): bow(0.27)
    with at((0, 0, -0.475)): hoop(0.12, 0.024, g, axis='y', m=40, n=10)
    def key(kind, m, l=0.60, k=1.0):
        with at(k=k):
            if kind == 'heart': ring([(x, 0, z) for x, _, z in heartline(0.0098, -0.15, n=36)], 0.034, m, n=9, s=2, side=(0, 1, 0))
            elif kind == 'clover': [hoop_((q * 0.085, 0, z), 0.068, 0.028, m) for q, z in ((0, -0.075), (-1, -0.185), (1, -0.185))]
            else: hoop_((0, 0, -0.13), 0.115, 0.034, m)
            tube([(0, 0, -0.25), (0, 0, -l)], 0.036, m, n=12, s=2); [lathe_((0, 0, -z), [(0.03, 0.03), (0.062, 0.018), (0.062, -0.018), (0.03, -0.03)], m, n=16) for z in (0.27, 0.34)]
            for z, w in ((-l + 0.035, 0.135), (-l + 0.125, 0.10)): box((w / 2 + 0.015, 0, z), (w, 0.05, 0.062), m, bev=0.012)
    for a, y, kind, m, l, k in ((34, 0.03, 'clover', brass('#cfe0f2', rough=0.16, light=0.22, stain=0.1), 0.56, 0.92), (-33, 0.0, 'ring', brass('#ff9f78', rough=0.2, light=0.30, stain=0.15), 0.57, 0.92), (-3, -0.07, 'heart', g, 0.62, 1.06)):
        with at((0.0, y, -0.50), (0, rad(a), 0)): key(kind, m, l, k)


def hoop_(c, R, r, mat, axis='y', m=30, n=9):
    with at(c): return hoop(R, r, mat, axis=axis, m=m, n=n)


# ---------- the girls' room ----------

def drawing(x, y, w, h, d, what, tilt=0.0, tape='#ff9a8a'):
    """Wax crayon on paper. x, z run from -1 to 1 over the sheet."""
    wax = lambda hx: clay(hx, rough=0.75, sss=0, lumps=1.6)
    with at(E(x, y, d - 0.03), (0, tilt, 0)):
        a, b = w / 20, h / 20; slab([(-a, -b), (a, -b), (a, b), (-a, b)], 0.02, clay('#fffaf0', rough=0.9, sss=0, lumps=0.4), y=-0.02, bev=0); L = lambda P, hx, r=0.020, s=4: tube([(p * a, -0.03, q * b) for p, q in P], r, wax(hx), n=6, s=s, flat=(1, 0.6), side=(1, 0, 0.01)); C = lambda p, q, r, hx, t=0.020, k=1.0: ring([(p * a + cos(u) * r * a, -0.03, q * b + sin(u) * r * a * k) for u in np.arange(18) / 18 * TAU], t, wax(hx), n=6, s=1); D_ = lambda p, q, r, hx: ball((p * a, -0.03, q * b), (r * a, 0.018, r * a), wax(hx), n=12, m=8); fill = lambda p0, q0, p1, q1, hx, n=7: L([(lerp(p0, p1, (i + 0.5) / n), q0 if (i + j) % 2 else q1) for i in range(n) for j in (0, 1)], hx, 0.017, 1)
        if what == 'snowman':
            C(0, -0.42, 0.44, '#5a8fd8'); C(0, 0.12, 0.31, '#5a8fd8'); C(0, 0.50, 0.21, '#5a8fd8'); D_(-0.08, 0.53, 0.035, '#3a3040'); D_(0.08, 0.53, 0.035, '#3a3040'); L([(0, 0.48), (0.26, 0.44)], '#f08a2c', 0.024); L([(-0.24, 0.66), (0.24, 0.66)], '#7a4a9a', 0.026); fill(-0.14, 0.68, 0.14, 0.86, '#7a4a9a', 4); L([(-0.30, 0.16), (-0.72, 0.42)], '#a86a3c'); L([(0.30, 0.16), (0.72, 0.42)], '#a86a3c'); L([(-0.22, 0.30), (0.02, 0.26), (0.22, 0.32)], '#e2382f', 0.028); L([(-0.92, -0.80), (-0.3, -0.76), (0.4, -0.82), (0.92, -0.78)], '#8cc0f0', 0.024)
            for p, q in ((-0.7, 0.8), (0.62, 0.78), (-0.75, -0.1), (0.75, -0.06), (0.8, -0.5), (-0.6, -0.55)): D_(p, q, 0.04, '#8cc0f0')
        elif what == 'house':
            L([(-0.55, -0.72), (-0.55, 0.12), (0.55, 0.12), (0.55, -0.72), (-0.55, -0.72)], '#f07aa0', 0.024, 1); fill(-0.50, -0.68, 0.50, 0.08, '#ffb0c8', 13); L([(-0.72, 0.12), (0, 0.62), (0.72, 0.12), (-0.72, 0.12)], '#3f9a5a', 0.026, 1); fill(-0.32, 0.18, 0.32, 0.34, '#58b46c', 8)
            for p in (-0.30, 0.30): C(p, -0.18, 0.13, '#ffb62c', 0.028, 1.1); D_(p, -0.18, 0.09, '#ffd84a')
            L([(-0.10, -0.72), (-0.10, -0.42), (0.10, -0.42), (0.10, -0.72)], '#8a4a2c', 0.022, 1); L([(0.62, 0.94), (0.52, 0.82), (0.55, 0.66), (0.70, 0.60)], '#ffc62c', 0.034); [D_(p, q, 0.035, '#ffc62c') for p, q in ((-0.78, 0.82), (-0.42, 0.72), (0.18, 0.86), (-0.84, 0.38), (0.86, 0.34))]
        elif what == 'us':
            for p, h_, dr, hr in ((-0.42, 1.0, '#e2382f', '#8a4a2c'), (0.36, 0.80, '#3f7fd8', '#f0a02c')):
                q = -0.78 + 1.02 * h_; C(p, q, 0.17, '#c87a4c'); D_(p - 0.06, q + 0.03, 0.022, '#3a3040'); D_(p + 0.06, q + 0.03, 0.022, '#3a3040'); L([(p - 0.07, q - 0.08), (p, q - 0.13), (p + 0.07, q - 0.08)], '#e2382f', 0.015); L([(p - 0.17, q + 0.02), (p - 0.12, q + 0.24), (p, q + 0.30), (p + 0.12, q + 0.24), (p + 0.17, q + 0.02)], hr, 0.030); L([(p, q - 0.26), (p - 0.22, -0.40), (p + 0.22, -0.40), (p, q - 0.26)], dr, 0.026, 1); fill(p - 0.14, -0.36, p + 0.14, q - 0.55, dr, 4); L([(p - 0.09, -0.42), (p - 0.09, -0.74)], '#c87a4c'); L([(p + 0.09, -0.42), (p + 0.09, -0.74)], '#c87a4c')
            L([(-0.38, -0.16), (-0.04, -0.28), (0.32, -0.22)], '#c87a4c'); L([(-0.46, -0.16), (-0.78, 0.0)], '#c87a4c'); L([(0.40, -0.22), (0.72, 0.02)], '#c87a4c'); L([(-0.95, -0.80), (0, -0.76), (0.95, -0.80)], '#6cb84c', 0.030); ring([(p_ * 0.62 + 0.02 * a, -0.03, q_ * 0.62 + 0.60 * b) for p_, _, q_ in heartline(0.0062, 0, n=20)], 0.020, wax('#f0508a'), n=6, s=1)
        else:                       # the cat, orange
            C(0.12, -0.30, 0.46, '#f08a2c', 0.026, 0.8); fill(-0.22, -0.55, 0.46, -0.10, '#ffae5a', 9); C(-0.42, 0.24, 0.27, '#f08a2c', 0.026); L([(-0.62, 0.42), (-0.62, 0.78), (-0.44, 0.52), (-0.24, 0.80), (-0.22, 0.42)], '#f08a2c', 0.026, 1); L([(-0.56, 0.24), (-0.51, 0.18), (-0.46, 0.24)], '#3a3040', 0.016); L([(-0.38, 0.24), (-0.33, 0.18), (-0.28, 0.24)], '#3a3040', 0.016); L([(0.55, -0.40), (0.86, -0.10), (0.74, 0.30), (0.88, 0.46)], '#f08a2c', 0.030); [L([(-0.42, 0.10), (-0.42 + 0.5 * s, 0.10 + 0.10 * j)], '#3a3040', 0.010, 1) for s in (-1, 1) for j in (-1, 0, 1)]; [L([(0.3 + 0.16 * i, 0.55 + 0.13 * i), (0.42 + 0.16 * i, 0.55 + 0.13 * i), (0.3 + 0.16 * i, 0.42 + 0.13 * i), (0.42 + 0.16 * i, 0.42 + 0.13 * i)], '#5a8fd8', 0.016, 1) for i in range(3)]
        with at((0, -0.05, b * 0.96), (0, 0.10, 0)): box((0, 0, 0), (0.24, 0.02, 0.10), clay(tape, rough=0.6, sss=0), bev=0)


def mushroom(p, k=1.0):
    """The night light."""
    with at(p, k=k):
        lathe([(0, 0.0), (0.24, 0.0), (0.26, 0.06), (0.17, 0.26), (0.155, 0.48)], shadeglow('#ffe2ac', 0.62, -0.1, 0.7), n=28, s=3); lathe([(0.0, 0.42), (0.36, 0.40), (0.50, 0.44), (0.485, 0.58), (0.35, 0.80), (0.16, 0.905), (0.0, 0.92)], shadeglow('#f4402e', 0.42, 0.30, 1.15), n=44, s=3)
        for a, q in ((-1.6, 0.72), (-0.65, 0.95), (-2.55, 0.95), (-1.25, 1.20), (-2.0, 1.24), (-1.1, 0.30), (0.3, 1.0), (3.4, 1.0)): r = 0.055 + 0.03 * sin(a * 7) ** 2; ball((cos(a) * sin(q) * 0.475, sin(a) * sin(q) * 0.475, 0.50 + 0.41 * cos(q)), (r, r, r * 0.8), lampglow('#fff0c4', 1.15), n=12, m=8)
        for s in (-1, 1): tube([(0.055 * s - 0.03, -0.185, 0.245), (0.055 * s, -0.19, 0.222), (0.055 * s + 0.03, -0.185, 0.245)], 0.011, ink('#8a4a3a'), n=6, s=3)


def dollhouse(p, k=1.0):
    """You may know this house."""
    pink, g = oldpaint('#ff9fb0', '#ffe0d8', wear=0.12), oldpaint('#4f9a86', '#a8d8c4', wear=0.12); w = lampglow('#ffd36a', 1.5)
    with at(p, k=k):
        box((0, 0, 0.40), (1.0, 0.55, 0.80), pink, bev=0.02); slab([(-0.60, 0.78), (0.60, 0.78), (0.42, 1.16), (-0.42, 1.16)], 0.70, g, y=-0.35, bev=0.03); box((0.27, 0.05, 1.24), (0.13, 0.15, 0.26), oldpaint('#d8705a'), bev=0.015); heap(-0.44, 0.44, 1.16, -0.33, 0.33, 0.06, 3, lip=0.03, droop=0.04, step=0.08)
        for x in (-0.31, 0, 0.31):
            for z in (0.60, 0.27):
                if x == 0 and z == 0.27: continue
                box((x, -0.275, z), (0.17, 0.03, 0.20), w, bev=0.006); [box((x + q, -0.293, z), (0.018, 0.02, 0.22), clay('#fffaf0', sss=0), bev=0) for q in (-0.09, 0, 0.09)]; [box((x, -0.293, z + q), (0.20, 0.02, 0.018), clay('#fffaf0', sss=0), bev=0) for q in (-0.105, 0, 0.105)]
        box((0, -0.28, 0.18), (0.20, 0.04, 0.36), g, bev=0.01); ball((0.06, -0.31, 0.18), 0.017, brass(), n=8, m=6); box((0, -0.05, 0.02), (1.12, 0.72, 0.05), oldpaint('#fff3df'), bev=0.015)


def slipper(p, hex, yaw=0.0, k=1.0, kind='bunny'):
    """The heel at p, the toe towards us."""
    m, w = plush(hex, 1.3), plush('#fff8f0', 1.8)
    with at(p, (0, 0, yaw), k):
        def bend_(V): V = V.copy(); f = (1 - V[:, 1]) / 2; V[:, 0] *= 0.84 + 0.22 * np.sin(np.clip(f * 1.15, 0, 1) * PI); V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * (0.72 + 0.42 * f), np.maximum(V[:, 2], -0.7)); return V
        ball((0, -0.36, 0.16), (0.235, 0.47, 0.20), m, n=32, m=20, warp=bend_); loft([[(cos(a) * 0.245 * (1 + 0.08 * sin(a)), -0.36 - sin(a) * 0.485, z) for a in np.arange(30) / 30 * TAU] for z in (0.0, 0.05)], clay('#a87a5a', rough=0.8, sss=0), bev=0.01)
        ball((0, -0.17, 0.275), (0.165, 0.25, 0.08), felt(mix(hex, '#3a1a30', 0.35)[:3]), n=22, m=12); ring([(cos(a) * 0.19, -0.17 + sin(a) * 0.275, 0.285 + 0.045 * sin(a)) for a in np.arange(22) / 22 * TAU], 0.062, w, n=9, s=2)
        if kind == 'bunny':
            for s in (-1, 1): tube([(0.085 * s, -0.50, 0.36), (0.12 * s, -0.47, 0.54), (0.16 * s, -0.44, 0.70)], [0.05, 0.078, 0.045], m, n=12, s=5, flat=(1, 0.55), side=(1, 0, 0)); tube([(0.10 * s, -0.525, 0.44), (0.135 * s, -0.505, 0.62)], [0.03, 0.035], plush('#ffe4ec'), n=9, s=4, flat=(1, 0.4), side=(1, 0, 0)); ball((0.085 * s, -0.775, 0.235), 0.026, gloss('#2a1a24'), n=10, m=8); ball((0.05 * s, -0.825, 0.13), (0.062, 0.04, 0.05), w, n=12, m=9)
            ball((0, -0.855, 0.175), (0.035, 0.025, 0.026), clay('#ff6a8a', rough=0.4), n=10, m=8)
        else:
            with at((0, -0.60, 0.36), (rad(-62), 0, 0)): slab([(cos(PI / 2 + i * PI / 5) * (0.15 if i % 2 == 0 else 0.068), sin(PI / 2 + i * PI / 5) * (0.15 if i % 2 == 0 else 0.068)) for i in range(10)], 0.04, plush('#ffd84a'), y=-0.02, bev=0.012)


def toyhead(p, hex, kind, rot=(0, 0, 0), k=1.0):
    """Somebody made of felt, asleep already."""
    m, w, d = plush(hex, 1.5), plush('#fff3e2', 1.5), ink('#5a3428')
    with at(p, rot, k):
        ball((0, 0, 0), (0.40, 0.36, 0.36), m, n=34, m=22); ball((0, -0.29, -0.09), (0.18, 0.13, 0.13), w, n=20, m=14); ball((0, -0.42, -0.03), (0.050, 0.03, 0.035), ink('#4a2a24') if kind == 'bear' else clay('#ff7a94'), n=12, m=8)
        for s in (-1, 1):
            tube([(x, -0.36 * sqrt(1 - (x / 0.40) ** 2 - (z / 0.36) ** 2) - 0.010, z) for x, z in [(0.185 * s + 0.078 * t, 0.075 - 0.062 * (1 - t * t)) for t in np.linspace(-1, 1, 7)]], 0.019, d, n=7, s=2)
            if kind == 'bear': ball((0.29 * s, 0.0, 0.29), (0.15, 0.09, 0.15), m, n=20, m=14); ball((0.29 * s, -0.065, 0.285), (0.09, 0.05, 0.09), w, n=16, m=10)
            else: tube([(0.13 * s, 0.02, 0.28), (0.20 * s, 0.0, 0.60), (0.30 * s, -0.05, 0.86)], [0.075, 0.11, 0.06], m, n=14, s=5, flat=(1, 0.5), side=(1, 0, 0)); tube([(0.155 * s, -0.04, 0.38), (0.215 * s, -0.055, 0.62), (0.28 * s, -0.09, 0.78)], [0.035, 0.055, 0.03], plush('#ffc4d0'), n=10, s=4, flat=(1, 0.4), side=(1, 0, 0))
        tube([(-0.05, -0.415, -0.12), (0, -0.425, -0.145), (0.05, -0.415, -0.12)], 0.011, d, n=6, s=3)


def quilt(x0, x1, y0, y1, z, drop, bumps=(), rep=(1.0, 1.0), seed=1):
    """A patchwork cover: it lies from depth y1 forward to y0 and hangs down over the edge. x in Blender units; bumps = (x, y, r, h)."""
    r = random.Random(seed); q = [r.uniform(0, TAU) for _ in range(6)]; L0 = y1 - y0; L = L0 + drop
    def f(u, v):
        x, s = lerp(x0, x1, u), v * L; b = sum(h * math.exp(-((x - a) ** 2 + (min(y1 - s, 9) - c) ** 2) / (2 * w * w)) for a, c, w, h in bumps if s < L0) if bumps else 0
        if s < L0: e = ease((s - L0 + 0.22) / 0.22); return v3(x, y1 - s - 0.03 * e, z + b + 0.035 * sin(x * 3.1 + q[0]) * sin(s * 2.6 + q[1]) - 0.09 * e * e)
        t = s - L0; fold = 0.055 * sin(x * 7.0 + q[2]) + 0.035 * sin(x * 12.6 + q[3]); g = min(1, t / 0.25); return v3(x + 0.02 * sin(x * 7 + 1) * g, y0 - 0.03 - (0.15 + fold * (0.35 + t * 0.8)) * g, z - 0.09 - t * (1 + 0.05 * sin(x * 2.2 + q[4])))
    return sheet(f, 60, 40, image('p-patchwork', rough=0.92, bump=0.6, rep=rep, sheen=0.3, spec=0.1), thick=0.07, sharp=70)


HOOKS = (18.5, 25.0, 31.5, 38.0)


def home():
    """Whose room this is, nobody has to ask. Four pegs under the shelf: hook0..hook3; the middle two are free."""
    dim(0.62); F = Floor(57.5); D = 4.6; honey = lambda ax=0: wood('#e2a25c', axis=ax, rough=0.36, coat=0.25); white, whitex = oldpaint('#fff6e8', '#d0a888', wear=0.10, dirt=0.14), oldpaint('#fff6e8', '#d0a888', axis=0, wear=0.10, dirt=0.14); out = {}
    wall_(-4, 96, -5, F.z, D, paper('#a9b4f2', '#bcc6fa', '#9aa4e8', 0.46, kind='star', spot='#fff0a8', k=0.145, tall=0.92)); planks(F.z, -0.4, 9.7, -0.6, D, 0.62, ('#d99a5a', '#cf8e50', '#e2a668')); box((4.6, D - 0.09, F.z + 0.22), (10.2, 0.18, 0.44), whitex, bev=0.05)
    # the shelf, and pegs under it
    ds = D - 1.0; board(13.4, 11.6, 42.8, 13.2, ds, D, honey(), bev=0.05, seed=2); zs = E(0, 11.6, ds)[2]; up = lambda x, d=0.42, h=0.0: v3(x / 10, ds + d, zs + h); [box((x, D - 0.42, zs - 0.30), (0.10, 0.62, 0.30), honey(1), bev=0.04) for x in (1.62, 4.02)]
    x = 1.52
    for w, h, hx, b in ((0.20, 0.66, '#e8503c', '#ffd98a'), (0.15, 0.76, '#3f9a94', '#fff3df'), (0.24, 0.60, '#ffc23a', '#e8503c'), (0.17, 0.70, '#7a6ad0', '#ffd98a')): box((x + w / 2, ds + 0.46, zs + h / 2), (w - 0.012, 0.50, h), clay(hx, rough=0.6, sss=0, lumps=0.6), bev=0.02); box((x + w / 2, ds + 0.205, zs + h * 0.76), (w - 0.03, 0.01, 0.05), clay(b, sss=0), bev=0); x += w
    with at(up(24.4, 0.30), (0, 0, 0), 0.92): ball((0, 0, 0.42), 0.28, clay('#4aa3e0', rough=0.35, coat=0.4, painted=True), n=48, m=32, paint=lambda V: np.where((np.sin(V[:, 0] * 4.1 + 0.6) + np.sin(V[:, 1] * 3.6 + V[:, 2] * 3.0) + np.sin(V[:, 2] * 5.2 + 1.2) > 0.75)[:, None], np.array(lin('#7cc85a')), np.array(lin('#4aa8ea')))); tube([(cos(a) * 0.33, 0, 0.42 + sin(a) * 0.33) for a in np.linspace(-1.9, 1.3, 16)], 0.022, brass(), n=8, s=1); lathe([(0.0, 0.0), (0.17, 0.0), (0.18, 0.03), (0.05, 0.07), (0.035, 0.12)], brass(), n=24)
    with at(up(30.3, 0.36)):       # a jar of crayons
        lathe([(0.0, 0.0), (0.20, 0.0), (0.215, 0.05), (0.20, 0.36), (0.215, 0.40), (0.19, 0.40)], gloss('#fff3df', rough=0.2), n=28, s=2); [hoop_((0, 0, z), 0.212, 0.014, gloss('#4a93dc'), axis='z') for z in (0.12, 0.28)]
        for i, hx in enumerate(('#e8503c', '#ffc62c', '#4a93dc', '#6cbf4c', '#f07ab0')): a = i / 5 * TAU; b = v3(cos(a) * 0.10, sin(a) * 0.08, 0.2); e = b + v3(cos(a) * 0.09, sin(a) * 0.06, 0.40 + 0.06 * sin(i * 2.3)); tube([b, e], 0.045, clay(hx, sss=0), n=9, s=1, caps=(0, 0)); tube([e, e + unit(e - b) * 0.09], [0.045, 0.008], clay(mix(hx, '#ffffff', 0.25)[:3], sss=0), n=9, s=1, caps=(0, 0.5))
    with at(up(37.2, 0.36)):       # a duck on wheels
        ball((0, 0, 0.27), (0.30, 0.18, 0.17), gloss('#ffd23a', rough=0.35), n=26, m=16); ball((0.20, 0, 0.52), 0.145, gloss('#ffd23a', rough=0.35), n=22, m=14); tube([(0.31, 0, 0.52), (0.44, 0, 0.50)], [0.06, 0.03], gloss('#ff8a2c'), n=10, s=2, flat=(1, 0.6), side=(0, 1, 0)); ball((0.25, -0.125, 0.56), 0.024, gloss('#2a1a20'), n=9, m=7); tube([(-0.24, 0, 0.30), (-0.37, 0, 0.42)], [0.10, 0.03], gloss('#ffd23a', rough=0.35), n=10, s=2); [with_wheel((q, y, 0.095)) for q in (-0.17, 0.17) for y in (-0.17, 0.17)]
    board(13.4, 14.4, 42.8, 17.8, D - 0.15, D, whitex, bev=0.045, seed=4)
    for i, x in enumerate(HOOKS): p = E(x, 16.0, D - 0.15); q = p + v3(0, -0.34, 0.10); tube([p + v3(0, 0.05, -0.01), q], [0.055, 0.062], honey(1), n=12, s=2); ball(q, 0.092, honey(1), n=16, m=12); out[f'hook{i}'] = pic(q + v3(0, 0.12, 0.05))
    q = E(HOOKS[3], 16.0, D - 0.15) + v3(0, -0.22, 0.09); cord = yarn('#fff0d0')          # mittens on a string
    for s, y in ((-1, -0.05), (1, 0.02)): tube([q + v3(0, 0, 0.05), q + v3(0.10 * s, y - 0.06, -0.10), q + v3(0.21 * s, y - 0.04, -0.46)], 0.020, cord, n=7, s=6)
    from street import mitten
    for s, y in ((-1, -0.09), (1, -0.02)):
        with at(q + v3(0.21 * s, y, -0.42), (0, rad(180 + 7 * s), 0)): mitten('#ff7a5a', k=0.42, thumb=-s)
    q = E(HOOKS[0], 16.0, D - 0.15) + v3(0, -0.24, 0.05)                                       # and a bag for treasure
    for s in (-1, 1): tube([q + v3(0, 0, 0.05), q + v3(0.07 * s, -0.04, -0.18), q + v3(0.05 * s, 0, -0.40)], 0.022, cord, n=7, s=6)
    with at(q + v3(0, 0, -0.42)): lathe([(0.17, 0.10), (0.06, 0.0), (0.16, -0.08), (0.27, -0.26), (0.285, -0.46), (0.20, -0.62), (0.0, -0.66)], cloth('#4aa39a', '#fff3df', 'dots', (9, 6), duty=0.5, wrinkle=0.8), n=36, s=4, wave=lambda a, z: 0.06 * np.cos(a * 8) * clamp((z + 0.35) / 0.4))
    # their own pictures
    drawing(8.0, 13.8, 7.6, 9.6, D, 'house', -0.05, '#7cc4f0'); drawing(21.8, 34.4, 8.2, 10.0, D, 'snowman', 0.04, '#ffd23a'); drawing(33.4, 31.4, 11.0, 9.0, D, 'us', -0.035, '#ff9a8a'); drawing(9.0, 27.4, 9.0, 7.0, D, 'cat', 0.05, '#8fd08a')
    # a small house, a stool, the night light
    dollhouse(F(10.2, 3.35), 1.22)
    s0 = F(41.0, 3.2); [tube([s0 + v3(x * 0.30, y * 0.24, 0), s0 + v3(x * 0.20, y * 0.16, 0.84)], 0.045, honey(2), n=9, s=1) for x in (-1, 1) for y in (-1, 1)]; lathe_(s0 + v3(0, 0, 0.84), [(0, 0), (0.36, 0.0), (0.38, 0.05), (0.36, 0.10), (0, 0.10)], tin('#ff8a6a', 0.12), n=36)
    mushroom(s0 + v3(0, 0, 0.94), 0.98); bulb(s0 + v3(0, -0.75, 1.75), '#ffb680', 48, 0.35)
    # the rug and four slippers
    with at(F(27.5, 2.15, 0.0)):
        for i, hx in enumerate(('#ff8a6a', '#ffd45a', '#7cc4bf', '#fff3df', '#f07ab0', '#8f8ae0', '#ffd45a', '#ff8a6a')): hoop(0.10 + i * 0.185, 0.095, yarn(hx, twist=5), m=64, n=8)
    for x, d, y_, hx, kd, k in ((20.4, 2.62, -0.10, '#86bdff', 'star', 0.98), (25.2, 2.60, 0.12, '#86bdff', 'star', 0.98), (31.2, 2.40, -0.14, '#ffc0da', 'bunny', 0.84), (35.4, 2.46, 0.18, '#ffc0da', 'bunny', 0.84)): slipper(F(x, d, 0.06), hx, y_, k, kd)
    # the bunk bed
    X0, X1, d0, d1 = 5.12, 8.98, 1.70, 4.35; h1, h2, ht = 0.98, 2.98, 4.30; fr, frx = honey(2), honey(0)
    for x in (X0, X1):
        for d in (d0, d1): box((x, d, F.z + ht / 2), (0.25, 0.25, ht), fr, bev=0.05); ball((x, d, F.z + ht + 0.10), 0.155, tin('#ff8a6a', 0.12), n=18, m=12)
        for h in (h1 - 0.12, h2 - 0.12, 3.62): box((x, (d0 + d1) / 2, F.z + h), (0.14, d1 - d0, 0.30), honey(1), bev=0.03)
    mid, wid = (X0 + X1) / 2, X1 - X0 - 0.2; tick = cloth('#fff6ea', '#9ac0ee', 'stripes', (16, 1), duty=0.35)
    for h in (h1, h2): box((mid, d0, F.z + h - 0.15), (wid, 0.14, 0.34), frx, bev=0.04); box((mid, (d0 + d1) / 2, F.z + h + 0.03), (wid, d1 - d0 - 0.16, 0.30), tick, bev=0.08)
    pl = lambda h, hx: ball((X1 - 0.62, 3.0, F.z + h + 0.30), (0.50, 0.86, 0.19), cloth(hx, wrinkle=1.2, uv=False), n=34, m=18, warp=lambda V: np.sign(V) * np.abs(V) ** np.array([0.72, 0.72, 1.0]), rot=(0, rad(-7), 0)); pl(h1, '#fff6ea'); pl(h2, '#ffe9f0')
    quilt(X0 + 0.16, X1 - 0.98, d0 + 0.02, d1 - 0.1, F.z + h2 + 0.27, 0.36, bumps=((X1 - 1.5, 2.9, 0.42, 0.22), (X0 + 1.4, 3.0, 0.5, 0.12)), rep=(0.95, 0.92), seed=3); quilt(X0 + 0.16, X1 - 0.98, d0 + 0.02, d1 - 0.1, F.z + h1 + 0.27, 0.62, bumps=((X1 - 1.5, 2.8, 0.40, 0.24), (X0 + 1.2, 3.1, 0.5, 0.10)), rep=(0.95, 0.98), seed=6)
    toyhead((X1 - 0.98, 2.62, F.z + h2 + 0.62), '#f0b878', 'bear', (rad(-16), 0, rad(-12)), 1.0); toyhead((X1 - 0.95, 2.55, F.z + h1 + 0.58), '#e0d4ff', 'bunny', (rad(-14), rad(8), rad(-10)), 0.92)
    for z in (3.34, 3.62): box((lerp(X0 + 1.18, X1, 0.5), d0 - 0.02, F.z + z), (X1 - X0 - 1.18, 0.10, 0.17), whitex, bev=0.035)
    box((X0 + 1.18, d0 - 0.02, F.z + 3.34), (0.15, 0.13, 0.86), honey(2), bev=0.03)
    lx = lambda t: v3(0, lerp(1.05, d0 - 0.16, t), F.z + lerp(0.0, 3.86, t))
    for x in (X0 + 0.24, X0 + 0.96): tube([lx(0) + v3(x, 0, 0.02), lx(1) + v3(x, 0, 0)], 0.072, honey(2), n=12, s=1)
    for i in range(5): p = lx((i + 0.75) / 5.4); tube([p + v3(X0 + 0.22, 0, 0), p + v3(X0 + 0.98, 0, 0)], 0.055, tin(('#ff8a6a', '#ffd45a', '#7cc4bf', '#f07ab0', '#8f8ae0')[i], 0.1), n=10, s=1)
    # stars on a string
    P = [E(43.5, 5.4, D - 0.1), E(56, 8.6, 3.2), E(70, 6.6, 2.7), E(82, 8.6, 2.7), E(95, 4.6, 3.0)]; C = spline(P, 10); tube(C, 0.018, yarn('#fff3df'), n=6, raw=True)
    for i in range(10): q = C[int((i + 0.6) / 10 * (len(C) - 1))]; slab([(q[0] + cos(PI / 2 + j * PI / 5) * (0.165 if j % 2 == 0 else 0.075), q[2] - 0.17 + sin(PI / 2 + j * PI / 5) * (0.165 if j % 2 == 0 else 0.075)) for j in range(10)], 0.05, lampglow(('#ffd045', '#ffe28a', '#ffac62')[i % 3], 1.12), y=q[1] - 0.05, bev=0.012)
    bulb(E(44, 5, 0.8), '#ffdcb0', 225, 0.6); soft((1.0, -8, 4.0), (4.6, 3, -3.5), 5, '#ffe2c6', 590); bulb((6.6, 2.4, F.z + h2 - 0.45), '#ffc890', 15, 0.3); return out


def with_wheel(c):
    with at(m=basis(c, (0, 1, 0))): lathe([(0, -0.03), (0.09, -0.03), (0.095, 0.0), (0.09, 0.03), (0, 0.03)], gloss('#e8503c'), n=20); ball((0, 0, -0.035), 0.028, gloss('#fff3df'), n=8, m=6)


# ---------- the bakery ----------

RYE, PALE = dict(lo='#f0c08a', mid='#cc8850', hi='#a06238'), dict(lo='#ffedc4', mid='#fbcb80', hi='#e09a48')
FLOUR = lambda: clay('#fff6e0', rough=0.95, sss=0.1, lumps=1.5)


def scored(r3, lines, w=0.045):
    """Cuts in a crust, given on its plan (-1..1), where the crumb shows."""
    a, b, c = r3; m = clay('#fff0cc', rough=0.85, sss=0.1, lumps=1.4)
    for P in lines:
        Q = spline(np.array([(x, y, 0) for x, y in P]), 5); R = [(x * a, y * b, c * sqrt(max(0.02, 1 - x * x - y * y)) * 1.0) for x, y, _ in Q]; d = np.array(R[-1]) - np.array(R[0]); tube(R, [w * 0.25, w, w * 1.1, w, w * 0.25], m, n=8, s=2, flat=(1, 0.45), side=np.cross(d, (0, 0, 1)))


def boule(p, r=0.5, kind='rings', tip=0.55, mat=None, yaw=0.0):
    """A round loaf, leaning back so that one sees its top."""
    m = mat or baked(flour=0.35)
    with at(p, (tip, 0, 0)), at((0, 0, 0), (0, 0, yaw)):
        ball((0, 0, 0.42 * r), (r, r, 0.66 * r), m, n=44, m=28, warp=lambda V: np.c_[V[:, :2], np.maximum(V[:, 2], -0.72)])
        with at((0, 0, 0.42 * r)):
            if kind == 'rings': [hoop_((0, 0, 0.66 * r * cos(q)), r * sin(q), 0.022 * r / 0.5, FLOUR(), axis='z', m=48, n=7) for q in (0.24, 0.50, 0.78, 1.06)]
            elif kind == 'leaf': scored((r, r, 0.66 * r), [[(0, -0.78), (0, 0), (0, 0.74)]] + [[(0.06 * s, y), (0.32 * s, y + 0.16), (0.52 * s, y + 0.40)] for s in (-1, 1) for y in (-0.62, -0.26, 0.10)], 0.045 * r / 0.5)
            elif kind == 'heart': tube([(x, 0, 0) for x in (0, 1)], 0.001, FLOUR(), n=4, s=1); ring([(x, y_, 0.66 * r * sqrt(max(0, 1 - (x / r) ** 2 - (y_ / r) ** 2)) + 0.005) for x, _, y_ in heartline(0.021 * r / 0.5, 0.0, n=26)], 0.026, FLOUR(), n=7, s=1)
            else: scored((r, r, 0.66 * r), [[(-0.72, -0.05), (0, -0.09), (0.72, -0.05)], [(-0.05, -0.74), (0, 0), (0.05, 0.72)]], 0.055 * r / 0.5)


def loaf(p, l=0.75, r=0.30, cuts=4, tip=0.5, mat=None, rot=0.0):
    """A long one."""
    with at(p, (0, rot, 0)), at((0, 0, 0), (tip, 0, 0)):
        q = (l, r, r * 0.86); ball((0, 0, r * 0.6), q, mat or baked(flour=0.25), n=48, m=26, warp=lambda V: np.c_[np.sign(V[:, 0]) * np.abs(V[:, 0]) ** 0.88, V[:, 1], np.maximum(V[:, 2], -0.72)])
        with at((0, 0, r * 0.6)): scored(q, [[(x - 0.09, -0.62), (x, 0.0), (x + 0.09, 0.62)] for x in np.linspace(-0.66, 0.66, cuts)], 0.050 * r / 0.3)


def plait(p, l=1.45, a=0.155, w=0.17, turns=2.35, tip=0.75, mat=None, seeds='#fff3d0', rot=0.0):
    """Three strands, brushed with egg."""
    m = mat or baked(k=2.4, rough=0.25, coat=0.5); t = np.linspace(0, 1, 90); rnd = random.Random(4); e = np.sin(PI * np.clip(0.045 + 0.91 * t, 0, 1)) ** 0.55
    with at(p, (0, rot, 0)), at((0, 0, 0.16), (tip, 0, 0)):
        for s in range(3):
            q = t * TAU * turns + s * TAU / 3; C = np.stack([(t - 0.5) * l, w * np.sin(q) * e, 0.075 * np.sin(2 * q) * e + 0.05], 1); tube(C, a * e, m, n=14, raw=True)
            if seeds:
                for _ in range(26): j = rnd.randrange(8, 82); u = rnd.uniform(-1.0, 1.0); c = C[j] + v3(0, sin(u), cos(u)) * a * e[j]; ball(c, (0.024, 0.014, 0.014), clay(seeds, sss=0), n=7, m=5, rot=(0, 0, rnd.uniform(0, 3)))


def bun(p, r=0.24, tip=0.45, kind='cross', mat=None):
    with at(p, (tip, 0, 0)):
        ball((0, 0, 0.62 * r), (r, r, 0.78 * r), mat or baked(k=1.4, coat=0.35, rough=0.32), n=26, m=16, warp=lambda V: np.c_[V[:, :2], np.maximum(V[:, 2], -0.72)])
        with at((0, 0, 0.62 * r)):
            if kind == 'cross': scored((r, r, 0.78 * r), [[(-0.7, 0), (0, 0), (0.7, 0)], [(0, -0.7), (0, 0), (0, 0.7)]], 0.032)
            elif kind == 'sugar': [ball((cos(i * 2.4) * r * 0.72 * sqrt((i + 0.5) / 14), sin(i * 2.4) * r * 0.72 * sqrt((i + 0.5) / 14), 0.78 * r * sqrt(max(0, 1 - 0.52 * (i + 0.5) / 14))), 0.022, gloss('#ffffff', rough=0.3), n=7, m=5) for i in range(14)]


def croissant(p, k=1.0, yaw=0.0, tip=0.35):
    t = np.linspace(0, 1, 64); a = lerp(-2.05, 2.05, t); r = 0.175 * np.sin(PI * np.clip(0.05 + 0.90 * t, 0, 1)) ** 0.75 * (0.90 + 0.17 * ((t * 7.0) % 1)); C = np.stack([np.sin(a) * 0.30, np.cos(a) * 0.24 - 0.1, np.full(64, 0.13)], 1)
    with at(p, (tip, 0, 0), k), at((0, 0, 0), (0, 0, yaw)): tube(C, r, baked(k=3.0, coat=0.5, rough=0.25), n=16, raw=True)


def tinloaf(p, l=0.8, w=0.24, h=0.36, mat=None):
    """Baked in a tin: straight below, a big head of hair above."""
    m = mat or baked(k=1.6, lo='#ffd890', mid='#eda24c', hi='#b9652a'); R = []
    for i, u in enumerate(np.linspace(-1, 1, 11)):
        e = sqrt(max(0, 1 - abs(u) ** 6)) * 0.12 + 0.88; b = (1 - abs(u) ** 3 * 0.35) * (1 + 0.05 * sin(i * 2.2)); R.append([(u * l / 2, y * w * e, z) for y, z in ((-0.98, 0.02), (-1.0, h * 0.5), (-1.0, h * 0.92), (-1.16, h * (1 + 0.16 * b)), (-0.95, h * (1 + 0.46 * b)), (-0.45, h * (1 + 0.66 * b)), (0.0, h * (1 + 0.62 * b)), (0.45, h * (1 + 0.66 * b)), (0.95, h * (1 + 0.46 * b)), (1.16, h * (1 + 0.16 * b)), (1.0, h * 0.92), (0.98, 0.02))])
    with at(p): loft(R, m, sub=2)


def gugel(p, r=0.46, icing=True):
    """The one with the hole, and sugar like snow."""
    f = lambda a, z: 0.075 * np.cos(a * 9 + z * 3.2); prof = [(0.15, 0.0), (0.88, 0.0), (1.0, 0.16), (0.98, 0.42), (0.80, 0.78), (0.52, 0.96), (0.30, 0.92), (0.18, 0.72), (0.15, 0.3)]
    with at(p, k=r): lathe(prof, baked(k=1.2, lo='#eda85a', mid='#c97c3c', hi='#a55c28'), n=72, s=3, wave=f); lathe([(0.99, 0.44), (0.93, 0.60), (0.81, 0.80), (0.53, 0.985), (0.29, 0.94), (0.2, 0.8)], FLOUR(), n=72, s=3, wave=lambda a, z: 0.075 * np.cos(a * 9 + z * 3.2) + (0.05 * np.cos(a * 5 + 1) + 0.02) * (z < 0.55))


def muffin(p, hex='#ff8fb4', r=0.20, top='#e2323a'):
    with at(p, k=r / 0.2): lathe([(0, 0), (0.125, 0), (0.175, 0.20), (0.16, 0.21)], clay('#fff3df', rough=0.8), n=60, wave=lambda a, z: 0.05 * np.cos(a * 15)); lathe([(0.185, 0.19), (0.215, 0.24), (0.17, 0.30), (0.175, 0.335), (0.115, 0.40), (0.115, 0.425), (0.0, 0.50)], clay(hex, rough=0.45, sss=0.2), n=48, s=4, wave=lambda a, z: 0.06 * np.cos(a * 6 + z * 14)); ball((0, 0, 0.51), 0.055, gloss(top), n=12, m=9)


def gingerman(p, k=1.0, tip=0.0, buttons=('#e2323a', '#3fa06a'), wink=False):
    """One of a batch."""
    m, ic = clay('#cf8a45', rough=0.75, lumps=1.3, sss=0.05), clay('#fffaf0', rough=0.45, sss=0.1); fl = dict(flat=(1, 0.36), side=(1, 0, 0.001))
    with at(p, (tip, 0, 0), k):
        ball((0, 0, 0.80), (0.215, 0.075, 0.205), m, n=26, m=16); tube([(0, 0, 0.60), (0, 0, 0.42), (0, 0, 0.30)], [0.135, 0.175, 0.17], m, n=18, s=4, **fl)
        for s in (-1, 1): tube([(0.05 * s, 0, 0.55), (0.24 * s, 0, 0.52), (0.38 * s, 0, 0.60)], [0.10, 0.092, 0.098], m, n=14, s=4, flat=(1, 0.60), side=(0, 0, 1)); tube([(0.07 * s, 0, 0.34), (0.12 * s, 0, 0.16), (0.16 * s, 0, 0.08)], [0.125, 0.10, 0.105], m, n=14, s=4, flat=(1, 0.55), side=(1, 0, 0)); tube([(0.32 * s, -0.062, 0.49), (0.335 * s, -0.068, 0.565), (0.29 * s, -0.062, 0.64)], 0.015, ic, n=7, s=3); tube([(0.055 * s, -0.066, 0.17), (0.12 * s, -0.070, 0.185), (0.22 * s, -0.058, 0.15)], 0.015, ic, n=7, s=3); ball((0.078 * s, -0.072, 0.835), 0.026, ic if not wink or s < 0 else ink(), n=9, m=7)
        tube([(-0.085, -0.070, 0.755), (-0.04, -0.076, 0.715), (0.04, -0.076, 0.715), (0.085, -0.070, 0.755)], 0.015, ic, n=7, s=4); [ball((0, -0.066, z), 0.030, gloss(hx, rough=0.25), n=10, m=8) for z, hx in zip((0.54, 0.42), buttons)]


def jar(p, hex, r=0.20, h=0.42, lid='#e8503c', glowing=0.10, cloth_=None):
    """Something sweet."""
    with at(p): lathe([(0, 0.01), (r * 0.92, 0.01), (r, 0.05), (r, h * 0.72), (r * 0.80, h * 0.86), (r * 0.80, h * 0.92), (0, h * 0.92)], jam(hex, glowing), n=26, s=2); lathe([(0, h * 0.90), (r * 0.98, h * 0.90), (r * 1.02, h * 0.96), (r * 0.98, h * 1.04), (0, h * 1.05)] if not cloth_ else [(r * 1.18, h * 0.80), (r * 0.90, h * 0.94), (r * 0.86, h * 1.05), (0, h * 1.07)], cloth_ or tin(lid, 0.1), n=36, s=0, wave=(lambda a, z: 0.07 * np.cos(a * 9) * (z < h * 0.85)) if cloth_ else None); box((0, -r * 0.985, h * 0.36), (r * 1.0, 0.02, h * 0.34), clay('#fff6e2', rough=0.9, sss=0), bev=0.0)


@cached
def jam(hex, k=0.10):
    n = Nodes('jam'); a = n.noise(n.loc(), 6, 3); n.set(color=n.blend(0.35, lin(hex), n.ramp(a, [(0.35, '#a05050'), (0.6, '#ffffff')]), 'MULTIPLY'), rough=0.08, coat=1.0, coatr=0.04, spec=0.5, glow=k, glowc=lin(hex)); return n.m


ROWS = (17.0, 33.0, 49.0)


def shop():
    """Six in the morning, and it smells as far as the corner. The left 176 are a whole shop; the lowest ten stand behind the counter."""
    dim(0.62); D, d0 = 3.3, 1.75; oak = lambda ax=0, hx='#e9ad66': wood(hx, axis=ax, rough=0.4, coat=0.2); z0 = E(0, 66, D)[2]; zs = [E(0, y, d0)[2] for y in ROWS]; on_ = lambda r, x, d=0.72, h=0.0: v3(x / 10, d0 + d, zs[r] + h)
    wall_(-4, 222, -5, z0, D, paper('#9fd6c9', '#b3e2d6', '#86c2b5', 0.30, k=0.0)); board(-4, 58, 222, 70, D - 0.1, D, oak())
    for a, b in ((-3, 37), (37, 73), (118.5, 147.5), (147.5, 176.5), (176.5, 221)):
        for y in ROWS: board(a, y, b, y + 1.9, d0, D, oak(), bev=0.04, seed=a + y); board(a, y + 1.9, b, y + 2.9, d0 + 0.10, d0 + 0.2, oak(hx='#d8964e'), bev=0.02, seed=a)
    for x in (37, 73, 118.5, 147.5, 176.5): board(x - 1.2, -4, x + 1.2, 70, d0 - 0.05, D, oak(2, '#dc9a54'), bev=0.05, seed=x)
    # first the big round ones
    for x, k, r, yw in ((8.6, 'rings', 0.53, 0.0), (19.4, 'leaf', 0.55, 0.1), (30.2, 'cross', 0.51, 0.5)): boule(on_(0, x, 0.62), r, k, yaw=yw, mat=baked(flour=0.55 if k == 'rings' else 0.25))
    for j, n_ in enumerate((3, 2)):        # long ones, stacked
        for i in range(n_): loaf(on_(1, 18.4 + (i - 0.5) * 0.8 + j, 0.42 + i * 0.40 + j * 0.20, 0.30 * j + 0.02), 1.55, 0.21, 6, tip=0.55, mat=baked(flour=0.15, k=1.3))
    for i in range(7): bun(on_(2, 5.0 + i * 4.75, 0.42 + 0.28 * (i % 2)), 0.27, kind='cross')
    for i in range(6): bun(on_(2, 7.4 + i * 4.75, 0.70, 0.30), 0.26, kind='sugar', mat=baked(k=1.4, coat=0.35, rough=0.32, **PALE))
    # plaited, and the gingerbread people
    plait(on_(0, 46.6, 0.70), 1.52, tip=0.95); plait(on_(0, 63.4, 0.70), 1.50, tip=0.95, seeds='#4a3a4a', mat=baked(k=2.4, rough=0.25, coat=0.5, **PALE))
    tr = rad(-14)
    with at(on_(1, 55.0, 0.62, 0.02), (tr, 0, 0)): box((0, 0.07, 0.54), (3.28, 0.05, 1.10), metal('#c9d2e0', rough=0.35), bev=0.02); [box((0, 0.03, z), (3.36, 0.14, 0.07), metal('#dfe6f0', rough=0.3), bev=0.02) for z in (0.0, 1.10)]; [box((x, 0.03, 0.55), (0.07, 0.14, 1.14), metal('#dfe6f0', rough=0.3), bev=0.02) for x in (-1.66, 1.66)]; [gingerman((-1.32 + i * 0.66, -0.03, 0.02), 0.90, 0.0, (('#e2323a', '#3fa06a'), ('#3f8fd8', '#ffc23a'), ('#f07ab0', '#7a6ad0'), ('#3fa06a', '#e2323a'), ('#ffc23a', '#3f8fd8'))[i], wink=i == 3) for i in range(5)]
    for i in range(4): croissant(on_(2, 43.2 + i * 7.9, 0.60, 0.0), 1.02, yaw=0.15 * (i % 3 - 1))
    # the oven
    r = random.Random(3); q = 4.05; cx, cy = 95.8, 41.0; P, C = [], []; do = 1.35
    for i in range(10):
        for j in range(14): p = E(75.2 + (i + 0.5) * q + 0.35, 14.5 + (j + 0.5) * q, do); P.append((p[0], do + 0.05, p[2], q / 10 - 0.03, 0.10, q / 10 / CT - 0.03, r.uniform(-0.02, 0.02), 0, r.uniform(-0.02, 0.02))); C.append(('#fff8e8', '#fff8e8', '#8fc4ea')[(i + j * 2) % 3] if (i + j) % 2 else '#fffaf0')
    pieces(*CUBE, P, C, tinted(rough=0.18, grain=0.2, coat=0.6, dark=0.14), bev=0.02); board(74.6, 13, 117.2, 70, do + 0.06, D, clay('#d8c4b0', rough=0.9, sss=0), bev=0)
    board(73.4, 10.4, 118.2, 13.6, do - 0.35, D, oak(hx='#e2a25a'), bev=0.06, seed=9); board(74.4, 13.4, 117.4, 14.8, do - 0.18, D, oak(hx='#cf8c48'), bev=0.04, seed=8)
    arch = lambda w, h, n=26: [(cx - w, cy + h * 0.62)] + [(cx - w * cos(a), cy - h * 0.10 - h * 0.62 * sin(a)) for a in np.linspace(0, PI, n)] + [(cx + w, cy + h * 0.62)]
    for i in range(15):          # bricks round the arch
        a = PI * (i + 0.5) / 15; w = 15.4; h = 21.0; p = E(cx - w * cos(a), cy - 2.1 - h * 0.62 * sin(a), do - 0.06); t = math.atan2(h * 0.62 * cos(a), w * sin(a)); box(p, (0.40, 0.26, 0.30), clay(r.choice(('#d8745a', '#c8644c', '#e08468')), rough=0.85, sss=0, lumps=1.6), bev=0.04, rot=(0, -t, 0))
    for y in range(4): [box(E(cx + 15.4 * s, cy + 1.2 + y * 3.3, do - 0.06), (0.32, 0.26, 0.29), clay(r.choice(('#d8745a', '#c8644c', '#e08468')), rough=0.85, sss=0, lumps=1.6), bev=0.04) for s in (-1, 1)]
    A = arch(12.9, 19.4); V = [E(x, y, do - 0.05) for x, y in A]; slab([(p[0], p[2]) for p in V], 0.12, tin('#5d8aa0', 0.10, '#a8c4d0'), y=do - 0.08, bev=0.02); ring([E(x, y, do - 0.12) for x, y in A], 0.085, tin('#4d7488', 0.12, '#a8c4d0'), n=10, s=1)
    A2 = arch(9.4, 13.6); V = [E(x, y - 0.6, do - 0.05) for x, y in A2]; hot = Nodes('hot'); L = hot.loc(); sp = hot.add('SeparateXYZ', {0: L}); f = hot.m1('ADD', hot.m1('MULTIPLY', hot.m1('SUBTRACT', sp.outputs[2], float(E(0, cy + 8, do)[2])), 0.62), hot.m1('MULTIPLY', hot.noise(hot.scaled(L, (2.6, 1, 1.0)), 1.0, 3), 0.35)); hot.set(color=lin('#5a2408'), rough=1.0, spec=0.0, glowc=hot.ramp(f, [(0.12, '#ffe06a'), (0.42, '#ffb428'), (0.75, '#fa7d14'), (1.0, '#d2500e')]), glow=0.80)
    mk([(p[0], do - 0.095, p[2]) for p in V], [tuple(range(len(V)))[::-1]], hot.m, smooth=False); ring([E(x, y - 0.6, do - 0.13) for x, y in A2], 0.06, brass('#ffd070'), n=10, s=1)
    for x, k in ((cx - 4.4, 0.86), (cx + 4.0, 0.94)): ball(E(x, cy + 5.0, do - 0.11), (0.40 * k, 0.03, 0.30 * k), lampglow('#a84a14', 0.70), n=26, m=16, warp=lambda V: np.c_[V[:, :2], np.maximum(V[:, 2], -0.55)]); [tube([E(x + 1.4 * j - 0.6, cy + 3.6, do - 0.15), E(x + 1.4 * j + 0.5, cy + 5.4, do - 0.15)], 0.022, lampglow('#ffb84a', 0.78), n=6, s=1) for j in (-1, 0, 1)]
    tube([E(cx - 9.6, cy + 7.6, do - 0.16), E(cx + 9.6, cy + 7.6, do - 0.16)], 0.045, tin('#4d7488', 0.1), n=8, s=1); tube([E(cx - 6.5, cy + 9.9, do - 0.10), E(cx - 6.5, cy + 9.9, do - 0.30), E(cx + 6.5, cy + 9.9, do - 0.30), E(cx + 6.5, cy + 9.9, do - 0.10)], 0.05, brass(), n=9, s=5)
    o = E(cx, 19.6, do - 0.08)          # a clock: six
    with at(m=basis(o, (0, -1, 0), (0, 0, 1))): lathe([(0.0, 0.0), (0.36, 0.0), (0.40, 0.03), (0.43, 0.10), (0.40, 0.14), (0.355, 0.10)], brass(), n=44, s=2)
    with at(o): lathe_((0, -0.045, 0), [(0, 0), (0.36, 0)], clay('#fffaf0', rough=0.5), n=40, rot=(rad(90), 0, 0)); [ball((sin(i * TAU / 12) * 0.295, -0.06, cos(i * TAU / 12) * 0.295), 0.024 if i % 3 == 0 else 0.014, ink('#5a4a5a'), n=8, m=6) for i in range(12)]; tube([(0, -0.075, 0), (0, -0.075, -0.17)], 0.024, ink('#3a3048'), n=7, s=1); tube([(0, -0.09, 0), (0, -0.09, 0.26)], 0.017, ink('#3a3048'), n=7, s=1); ball((0, -0.10, 0), 0.032, brass(), n=10, m=8)
    zm = E(0, 10.4, do - 0.35)[2]; cop = brass('#f0915a', rough=0.2, light=0.06)          # copper on the mantelpiece
    with at((8.35, do + 0.35, zm), k=0.44): lathe([(1.02, 0.0), (1.0, 0.14), (0.94, 0.42), (0.74, 0.78), (0.42, 0.92), (0.16, 0.80), (0.0, 0.78)], cop, n=60, s=3, wave=lambda a, z: 0.08 * np.cos(a * 9 + z * 3)); lathe([(1.0, -0.01), (1.10, 0.0), (1.10, 0.07), (1.0, 0.08)], cop, n=40)
    with at((9.65, do + 0.40, zm)): lathe([(0, 0), (0.24, 0.0), (0.33, 0.12), (0.34, 0.28), (0.22, 0.46), (0.17, 0.56), (0.22, 0.64), (0.19, 0.64)], gloss('#fff6e6'), n=36, s=3); tube([(0.18, 0, 0.56), (0.42, 0, 0.50), (0.44, 0, 0.26), (0.30, 0, 0.16)], 0.038, gloss('#fff6e6'), n=9, s=5); [ball((cos(a) * 0.075 - 0.02, -0.325, 0.25 + sin(a) * 0.075), (0.045, 0.02, 0.045), gloss('#4a93dc'), n=9, m=7) for a in np.arange(5) / 5 * TAU]; ball((-0.02, -0.335, 0.25), 0.03, gloss('#ffc62e'), n=9, m=7)
    for i, (h, w) in enumerate(((0.62, 0.20), (0.50, 0.17), (0.40, 0.145))): lathe_((10.62 + i * 0.46, do + 0.40, zm), [(0, 0), (w, 0.0), (w, h), (w * 0.9, h + 0.03), (0, h + 0.04)], tin(('#e8503c', '#ffc23a', '#4aa39a')[i], 0.12), n=28); ball((10.62 + i * 0.46, do + 0.40, zm + h + 0.07), 0.05, brass(), n=10, m=8); box((10.62 + i * 0.46, do + 0.40 - w, zm + h * 0.52), (w * 1.1, 0.03, h * 0.34), clay('#fff6e2', sss=0), bev=0)
    with at(E(117.0, 60, 0.95), (0, rad(-2.5), 0)): tube([(0, 0, 0), (0, 0, 4.0)], 0.06, oak(2, '#f0c080'), n=10, s=1); slab([(x * 0.30, 4.0 + z) for x, z in ((-0.35, -0.1), (-0.9, 0.18), (-1, 0.5), (-0.95, 1.0), (-0.6, 1.24), (0, 1.32), (0.6, 1.24), (0.95, 1.0), (1, 0.5), (0.9, 0.18), (0.35, -0.1))], 0.06, oak(2, '#f0c080'), y=-0.03, bev=0.02)
    # cakes, pretzels on a rail, tins
    gugel(on_(0, 126.3, 0.78), 0.50); gugel(on_(0, 139.6, 0.78), 0.50)
    y = ROWS[1] - 12.6; tube([E(119.5, y, d0 + 0.3), E(147, y, d0 + 0.3)], 0.045, brass(), n=9, s=1); [with_pretzel(E(123.9 + i * 6.3, y + 4.3, d0 + 0.22), 0.325, i) for i in range(4)]
    for i in range(4): bun(on_(1, 123.0 + i * 6.8, 1.02), 0.24, kind='cross', mat=baked(k=1.4, **RYE))
    for i, x in enumerate((123.8, 133.0, 142.2)): tinloaf(on_(2, x, 0.70), 0.80, 0.30, 0.42)
    for i, x in enumerate((154.6, 169.0)): loaf(on_(0, x, 0.66), 0.70, 0.36, 4, tip=0.62, mat=baked(flour=0.5, **RYE) if i == 0 else None)
    for i, (hx, tp) in enumerate((('#ff9fc0', '#e2323a'), ('#fff3df', '#4a93dc'), ('#a8e0c8', '#e2323a'), ('#ffd86a', '#f07ab0'), ('#cbb4f4', '#ffc23a'))): muffin(on_(1, 151.6 + i * 5.2, 0.62), hx, 0.225, tp)
    for i in range(5): bun(on_(2, 151.4 + i * 5.2, 0.5 + 0.2 * (i % 2)), 0.27, kind='sugar', mat=baked(k=1.4, coat=0.35, rough=0.32, **PALE))
    # and the last shelf: honey, jam, a wreath of bread, flour
    ging = cloth('#ff8a7a', '#fff6ea', 'check', (8, 8), wrinkle=0.6, uv=False)
    for i, (hx, r_, h) in enumerate((('#ffb52a', 0.27, 0.72), ('#e23a4a', 0.24, 0.62), ('#ffb52a', 0.27, 0.72), ('#8a4ab0', 0.24, 0.62), ('#e2603a', 0.27, 0.72))): jar(on_(0, 182.4 + i * 7.2, 0.62), hx, r_, h, cloth_=ging if i % 2 == 0 else None, lid='#4aa39a', glowing=0.16)
    with at(on_(1, 187.6, 0.95, 0.60), (rad(-10), 0, 0)): braid = [np.stack([np.cos(u) * (0.44 + 0.085 * np.sin(u * 7 + s * TAU / 3)), 0.06 * np.sin(2 * (u * 7 + s * TAU / 3)), np.sin(u) * (0.44 + 0.085 * np.sin(u * 7 + s * TAU / 3))], 1) for s in range(3) for u in [np.linspace(0, TAU, 110)]]; [tube(b, 0.088, baked(k=2.6, coat=0.5, rough=0.25), n=11, raw=True, caps=(0, 0)) for b in braid]
    with at(on_(1, 187.6, 0.62, 0.98)): bow(0.42)
    boule(on_(1, 205.6, 0.66), 0.56, 'heart', tip=0.75, mat=baked(flour=0.1)); [flour(on_(2, x, 0.72), k) for x, k in ((187.0, 1.0), (201.5, 1.08))]
    garland([E(x, 1.2 + 2.6 * abs(sin((x + 8) / 36.4 * PI)) ** 0.8, d0 - 0.25) for x in np.linspace(-6, 224, 60)], l=0.24, r=0.09, n=900, lights=34, s=3, seed=9)
    bulb(E(cx, cy + 4, 0.2), '#ff9440', 26, 0.5); soft((4, -10, 6), (8, 2, -2.5), (8, 5), '#ffe3bc', 1050); soft((19, -9, 4), (16, 2, -3), (6, 5), '#ffdcb0', 620)


def with_pretzel(p, k, i):
    with at(p, (0, 0.10 * (i % 3 - 1), 0)): pretzel(k, baked(k=2.4, coat=0.5, rough=0.22, lo='#f0b060', mid='#d8863a', hi='#b0602a'), salt=14, seed=i)


def flour(p, k=1.0):
    """A sack, tied up."""
    m = cloth('#fff1d8', wrinkle=1.6, uv=False)
    with at(p, k=k): lathe([(0, 0.0), (0.42, 0.0), (0.52, 0.16), (0.50, 0.55), (0.40, 0.82), (0.16, 0.95), (0.13, 1.0), (0.20, 1.10), (0.24, 1.20), (0.0, 1.14)], m, n=52, s=4, wave=lambda a, z: (0.03 * np.cos(a * 5 + 1) + 0.05 * np.cos(a * 11)) * clamp((z - 0.3) / 0.6) + 0.02 * np.cos(a * 3)); hoop_((0, 0, 0.965), 0.15, 0.035, yarn('#e8503c'), axis='z')


def counter():
    """Stands in front of the shop: pastries on top, more of them behind glass."""
    dim(0.62); oak = lambda ax=0, hx='#e9ad66': wood(hx, axis=ax, rough=0.36, coat=0.3); d0, W_ = -0.5, 1.15; zt = E(0, 53.0, d0)[2]; on_ = lambda x, d=0.52, h=0.0: v3(x / 10, d0 + d, zt + h)
    board(-3, 53.0, 221, 54.3, d0, d0 + W_, oak(hx='#f6c284'), bev=0.05, seed=1); board(-3, 54.3, 221, 54.9, d0 + 0.08, d0 + W_, oak(hx='#d8964e'), bev=0.0, seed=2); board(-3, 57.2, 221, 62, d0 + 0.02, d0 + W_, oak(hx='#dc9a54'), bev=0.03, seed=3); board(-3, 54.6, 221, 58, d0 + 0.75, d0 + W_, lampglow('#ffcf8a', 0.42), bev=0); q = [E(x, y, d0 + 0.1) for x, y in ((-4, 57.4), (222, 57.4), (222, 54.6), (-4, 54.6))]; mk(q, [(0, 1, 2, 3)], pane_(), smooth=False)
    for i in range(9): x = 0.4 + i * 27.15; board(x - 0.8, 54.2, x + 0.8, 60, d0 - 0.02, d0 + 0.7, oak(2, '#e2a25a'), bev=0.03, seed=i)
    zb = E(0, 57.5, d0 + 0.35)[2]
    for i in range(8):
        for j in range(5):
            p = v3((4.6 + i * 27.15 + j * 4.75) / 10, d0 + 0.42, zb); k = (i * 2 + 1) % 4
            if k == 0: muffin(p, ('#ff9fc0', '#fff3df', '#a8e0c8', '#ffd86a', '#cbb4f4')[j], 0.12)
            elif k == 1: bun(p, 0.17, 0.3, 'sugar', baked(k=1.4, coat=0.35, **PALE))
            elif k == 2: doughnut(p, ('#ff8fb4', '#8a4a2c', '#fff3df')[j % 3], 0.17)
            else: bun(p, 0.17, 0.3, 'cross')
    def dish(x, r):          # an oval one
        with at(on_(x), (0, 0, 0), (1, 0.44, 1)): lathe([(0, 0.02), (r * 0.72, 0.02), (r, 0.055), (r * 0.98, 0.07), (r * 0.7, 0.045), (0, 0.045)], gloss('#fffaf0'), n=48)
    for g in (0, 88, 176):
        for x, r in (((13, 1.0), (46, 0.88), (78, 1.0)) if g < 176 else ((13, 1.0), (33, 0.70))): dish(g + x, r)
        for i, q in enumerate((-6.2, 0.0, 6.2)): croissant(on_(g + 13 + q, 0.56, 0.05), 0.65, yaw=0.2 * (i - 1), tip=0.0)
        if g < 176:
            for q, hx in ((-5.4, '#ff8fb4'), (0, '#8a4a2c'), (5.4, '#fff3df')): doughnut(on_(g + 46 + q, 0.50, 0.05), hx, 0.24)
            for q, hx in ((-6.2, '#ff9fc0'), (-2.1, '#a8e0c8'), (2.1, '#ffd86a'), (6.2, '#cbb4f4')): macaron(on_(g + 78 + q, 0.50, 0.05), hx)
            [bun(on_(g + 29.5 + q, 0.52), 0.20, 0.2, 'cross') for q in (-2.3, 2.3)]; [bun(on_(g + 62 + q, 0.52), 0.20, 0.2, 'sugar', baked(k=1.4, coat=0.35, **PALE)) for q in (-2.3, 2.3)]
        else: [doughnut(on_(g + 33 + q, 0.50, 0.05), hx, 0.24) for q, hx in ((-3, '#ff8fb4'), (3, '#8a4a2c'))]
    soft((4, -10, 2), (8, 0, -5), (8, 5), '#ffe3bc', 1050); soft((19, -9, 1), (16, 0, -5), (6, 5), '#ffdcb0', 620)


@cached
def pane_():
    """Clean glass: mostly what is behind it, a little sheen."""
    n = Nodes('pane_'); n.set(color=lin('#ffffff'), rough=0.05, spec=0.6, alpha=0.10); return n.m


def doughnut(p, hex, r=0.24):
    with at(p, (0.25, 0, 0)):
        hoop_((0, 0, r * 0.42), r * 0.66, r * 0.36, baked(k=2.0, **PALE), axis='z', m=36, n=14); hoop_((0, 0, r * 0.52), r * 0.66, r * 0.335, gloss(hex, rough=0.22), axis='z', m=36, n=14); rnd = random.Random(int(r * 100))
        for i in range(16): a, q = i * 2.4, rnd.uniform(-0.7, 0.7); c = v3(cos(a) * (r * 0.66 + sin(q) * r * 0.33), sin(a) * (r * 0.66 + sin(q) * r * 0.33), r * 0.52 + cos(q) * r * 0.345); e = v3(rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0) * 0.028; tube([c - e, c + e], 0.011, clay(rnd.choice(('#ffffff', '#ffd23a', '#4a93dc', '#6cbf4c')), sss=0), n=6, s=1)


def macaron(p, hex, r=0.19):
    m = clay(hex, rough=0.6, sss=0.15)
    with at(p): [ball((0, 0, z), (r, r, r * 0.42), m, n=22, m=14) for z in (0.075, 0.215)]; lathe([(r * 0.9, 0.115), (r * 0.96, 0.145), (r * 0.9, 0.175)], clay('#fff6e6', rough=0.6), n=24)


# ---------- the shutter ----------

@cached
def frosted(hex, under='#8fb4d4'):
    """Pale paint on wood, and the night has breathed on it."""
    n = Nodes('frosted'); L = n.loc(); brush = n.noise(n.scaled(L, (0.8, 6, 9)), 1.0, 4, 0.62); a = n.noise(L, 0.42, 5, 0.68); b = n.noise(L, 9, 5, 0.75); e = n.add('AmbientOcclusion', {'Distance': 0.12}, samples=8).outputs[1]
    c = n.blend(0.32, lin(hex), n.ramp(brush, [(0.30, '#a8b4c4'), (0.56, '#ffffff')]), 'MULTIPLY'); c = n.blend(n.ramp(n.m1('ADD', n.m1('SUBTRACT', 1.0, e), n.m1('MULTIPLY', b, 0.4)), [(0.52, '#000000'), (0.80, '#ffffff')]), c, under)
    f = n.ramp(n.m1('ADD', n.m1('MULTIPLY', a, 0.9), n.m1('MULTIPLY', b, 0.45)), [(0.66, '#000000'), (0.86, '#ffffff')]); c = n.blend(n.m1('MULTIPLY', f, 0.80), c, '#f8fbff'); n.set(color=c, rough=0.6, spec=0.3, normal=n.bump(b, 0.02, 0.5, n.bump(brush, 0.02, 0.35)), glow=0.03, glowc=lin('#dcecff')); return n.m


def shutter():
    """Down for the night, and somebody has drawn on it."""
    dim(1.0, 1.0); n = 12; r = random.Random(8); m = [frosted(h) for h in ('#c3def3', '#bcd9f0', '#c9e3f5')]; w = 54.6 / n
    for i in range(n):
        y0, y1 = -0.6 + i * w, -0.6 + (i + 1) * w; t = r.uniform(-0.012, 0.012); prof = [(0.0, 0.22), (0.02, 0.10), (0.07, 0.035), (0.20, 0.0), (0.50, -0.015), (0.80, 0.0), (0.92, 0.03), (0.975, 0.10), (1.0, 0.22)]
        loft([[E(x, lerp(y0, y1, p), d + t + 0.012 * sin(x * 0.05 + i)) for p, d in prof][::-1] for x in np.linspace(-3, 221, 40)], m[i % 3], sharp=55)
        for x in (12.5, 88, 164, 206): screw(x + r.uniform(-0.3, 0.3), lerp(y0, y1, 0.5), -0.012 + t, 0.035, metal('#dfe8f2', rough=0.35))
    board(-3, -3, 221, 62, 0.30, 0.4, clay('#6f9ccc', rough=0.9, sss=0), bev=0); board(-3, 53.6, 221, 62, -0.10, 0.3, frosted('#9cc6e6'), bev=0.05, seed=4)
    for x in (0.6, 217.4): board(x - 1.8, -3, x + 1.8, 62, -0.16, 0.3, frosted('#8fbce0'), bev=0.05, seed=x)
    for x in (52.0, 124.0): tube([E(x - 5, 55.8, -0.10), E(x - 5, 55.6, -0.34), E(x + 5, 55.6, -0.34), E(x + 5, 55.8, -0.10)], 0.075, brass(), n=10, s=6); [screw(x + q, 55.8, -0.10, 0.12, brass('#ffd070')) for q in (-5, 5)]
    dreaming(v3(8.5, 0, float(E(0, 30.5, 0)[2])), 1.12)


@cached
def chalk(hex='#ffffff', full=0.5):
    """It catches on the grain of the wood only. full: how hard somebody has pressed."""
    n = Nodes('chalk'); a = n.noise(n.loc(), 15, 5, 0.85); n.set(color=lin(hex), rough=1.0, spec=0.0, alpha=n.ramp(a, [(0.60 - full * 0.42, '#000000'), (0.70 - full * 0.42, '#ffffff')]), glow=0.16, glowc=lin(hex)); return n.m


def seen_edges(Q, r, h):
    """The edges of a thick line that lies over itself, as one would draw them. h: how high every bit of it lies; what is under another bit is left out."""
    T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]; I = np.arange(len(Q)); ends = [(Q[e] + N[e] * r[e] * cos(a) * g + T[e] * g * r[e] * sin(a), h[e]) for e, g in ((0, -1), (-1, 1)) for a in np.linspace(0, PI, 15)]; out = []
    for P, H in ((Q + N * r[:, None], h), (Q - N * r[:, None], h), (np.array([e[0] for e in ends[:15]]), np.full(15, h[0])), (np.array([e[0] for e in ends[15:]]), np.full(15, h[-1]))):
        D = np.linalg.norm(P[:, None] - Q[None], axis=2); hid = ((D < r[None] * 0.985) & (h[None] > H[:, None] + 0.25)).any(1); run = []
        for p, g in zip(P, hid):
            if g: out.append(run); run = []
            else: run.append(tuple(p))
        out.append(run)
    return [q for q in out if len(q) > 3]


def dreaming(o, k):
    """A pretzel, fast asleep, in chalk."""
    d = [-0.05]
    def line(P, hx='#ffffff', w=0.036, s=4, full=0.72): d[0] -= 0.0006; tube([o + v3(x * k, d[0], z * k) for x, z in P], w * k, chalk(hx, full), n=7, s=s, flat=(1, 0.35), side=(0.3, 0, 1))
    def rub(P, hx, full=0.42):
        d[0] -= 0.004
        with at(o + v3(0, d[0], 0)): slab([(x * k, z * k) for x, z in P], 0.003, chalk(hx, full), y=0, bev=0)
    half = [(0.46, -0.60, .13, 2.0), (0.27, -0.28, .14, 2.0), (0.03, 0.02, .15, 1.6), (-0.16, 0.20, .16, 1.3), (-0.25, 0.44, .165, 0.6), (-0.52, 0.74, .17, 0.5), (-0.86, 0.58, .175, 0.4), (-0.94, 0.10, .18, 0.2), (-0.66, -0.46, .20, 0.0), (0.0, -0.74, .235, 0.0)]
    other = [(-x, z, r, h_) for (x, z, r, _), h_ in zip(half[:-1], (1.4, 1.2, 0.8, 0.7, 0.6, 0.5, 0.4, 0.2, 0.0))]; Q = spline(np.array(half + other[::-1]), 14)
    for q in (Q[60:-30], Q[-34:], Q[:64]): d[0] -= 0.004; tube([o + v3(x * k, d[0], z * k) for x, z, _, _ in q], [w * k * 0.97 for _, _, w, _ in q], chalk('#ffcf7a', 0.50), n=10, s=1, flat=(1, 0.02), side=(0.001, 0, 1))
    for P in seen_edges(Q[:, :2], Q[:, 2], Q[:, 3]): line(P[::2] + P[-1:], s=2)
    for s in (-1, 1): rub([(0.335 * s + 0.085 * cos(a), -0.745 + 0.060 * sin(a)) for a in np.arange(14) / 14 * TAU], '#ff7f8e', 0.62); line([(0.165 * s + 0.078 * t, -0.655 - 0.050 * (1 - t * t)) for t in np.linspace(-1, 1, 5)], '#8a4a3a', 0.024, 3, 0.9)
    line([(-0.055, -0.800), (0, -0.832), (0.055, -0.800)], '#8a4a3a', 0.020, 3, 0.9); [line([(x, z), (x + 0.045, z + 0.02)], w=0.024, s=1, full=0.9) for x, z in ((-0.80, 0.02), (-0.70, 0.60), (0.55, 0.74), (0.84, 0.36), (0.80, -0.24), (-0.60, -0.40), (0.10, 0.10))]
    # its nightcap, the moon, and what one hears
    cap = [(-0.98, 0.72), (-0.74, 0.90), (-0.46, 0.95), (-0.20, 0.84), (-0.22, 1.16), (-0.46, 1.40), (-0.86, 1.46), (-1.22, 1.22), (-1.36, 0.90), (-1.18, 1.02), (-1.02, 1.00)]; rub([(p[0], p[1]) for p in spline(np.array([(x, z, 0) for x, z in cap[3:] + cap[:1]]), 5)] + cap[1:3], '#ff7a6a', 0.50); line(cap[3:] + cap[:1]); [line([(-0.44 - 0.27 * i, 0.98 - 0.03 * i), (-0.40 - 0.30 * i, 1.18 + 0.01 * i), (-0.52 - 0.28 * i, 1.38 - 0.04 * i)], w=0.026, s=3) for i in range(3)]
    line([(-0.99, 0.68), (-0.74, 0.865), (-0.46, 0.91), (-0.19, 0.80)], w=0.075, full=0.9); rub([(-1.37 + 0.125 * cos(a), 0.80 + 0.125 * sin(a)) for a in np.arange(16) / 16 * TAU], '#ffffff', 0.80)
    for x, z, q in ((1.16, 0.62, 0.11), (1.42, 0.98, 0.15), (1.76, 1.42, 0.20)): line([(x - q, z + q), (x + q, z + q), (x - q, z - q), (x + q, z - q)], w=0.050, s=1, full=0.9)
    moon = [(2.62 + 0.40 * cos(a), 0.78 + 0.40 * sin(a)) for a in np.linspace(0.75, 5.2, 22)] + [(2.76 + 0.30 * cos(a), 0.80 + 0.30 * sin(a)) for a in np.linspace(4.85, 1.12, 16)]; rub(moon, '#ffe27a', 0.55); line(moon + moon[:1], s=1)
    for x, z in ((2.15, 0.10), (3.15, 1.30), (3.22, 0.28), (-1.86, 0.36), (-1.72, 1.42)): [line([(x - 0.09 * cos(a), z - 0.09 * sin(a)), (x + 0.09 * cos(a), z + 0.09 * sin(a))], w=0.022, s=1) for a in (0.2, 0.2 + PI / 3, 0.2 + PI * 2 / 3)]


# ---------- the cellar ----------

def cellar():
    """Dim and warm and rather tidy. Somebody lives here."""
    dim(0.34); D = 2.4; F = Floor(18.4); r = random.Random(6); P, C = [], []; q = (0.62, 0.30)
    for j in range(9):
        for i in range(8): P.append((-0.4 + (i + 0.5 * (j % 2)) * q[0], D + 0.12 + r.uniform(-0.03, 0.03), F.z + (j + 0.5) * q[1], q[0] - 0.05, 0.25, q[1] - 0.045, 0, r.uniform(-0.02, 0.02), r.uniform(-0.04, 0.04))); C.append(r.choice(('#b98a86', '#a87a80', '#c49890', '#9c7080')))
    pieces(*CUBE, P, C, tinted(rough=0.9), bev=0.04); mk([(-1, D + 0.2, F.z - 1), (5, D + 0.2, F.z - 1), (5, D + 0.2, F.z + 4), (-1, D + 0.2, F.z + 4)], [(0, 1, 2, 3)], clay('#7a5a68', sss=0), smooth=False); planks(F.z, -0.6, 4.2, -0.8, D, 0.55, ('#a87450', '#9a6846'), rough=0.6)
    w = wood('#c08a58', axis=0, rough=0.6, coat=0); ds = 1.45
    for y, a, b in ((6.7, -2, 20.6), (13.0, -2, 20.6), (6.0, 25.4, 37)): board(a, y, b, y + 1.0, ds, D, w, bev=0.03, seed=y)
    board(19.9, -2, 21.1, 20, ds - 0.03, D, wood('#a87448', rough=0.6, coat=0), bev=0.03); z1, z2, z3 = [E(0, y, ds)[2] for y in (6.7, 13.0, 6.0)]; on_ = lambda z, x, d=0.42: v3(x / 10, ds + d, z); ging = cloth('#ff8a7a', '#fff6ea', 'check', (6, 6), wrinkle=0.6, uv=False)
    for x, hx, h, c_ in ((2.0, '#ff7a3a', 0.40, ging), (5.9, '#e8324a', 0.34, None), (9.6, '#ffb52a', 0.42, ging), (13.6, '#8fc24a', 0.34, None), (17.2, '#b04ac0', 0.40, ging)): jar(on_(z1, x), hx, 0.155, h, cloth_=c_, lid='#ffd45a', glowing=0.42)
    for x, hx, h, c_ in ((2.4, '#ffb52a', 0.36, None), (6.4, '#c03a9a', 0.42, ging), (10.4, '#ff7a3a', 0.36, None)): jar(on_(z2, x), hx, 0.165, h, cloth_=c_, lid='#7cc4bf', glowing=0.42)
    with at(on_(z2, 15.6, 0.40), (0, 0, 0), 0.50): basketful()
    jar(on_(z3, 27.2), '#ffb52a', 0.15, 0.38, lid='#ff8a6a', glowing=0.42)
    # one shoe
    with at(F(27.6, 1.15, 0.0), (0, 0, rad(198)), 0.62):
        le, so = clay('#c8804a', rough=0.5, coat=0.2, sss=0), clay('#7a4a38', rough=0.7, sss=0)
        ball((0.30, 0, 0.20), (0.66, 0.27, 0.25), le, n=32, m=20, warp=lambda V: np.c_[V[:, 0], V[:, 1] * (0.86 + 0.2 * np.sin(np.clip((V[:, 0] + 1) / 2, 0, 1) * PI)), np.where(V[:, 2] > 0, V[:, 2] * (1.0 + 0.1 * V[:, 0]), np.maximum(V[:, 2], -0.55))]); tube([(-0.10, 0, 0.25), (-0.12, 0, 0.48), (-0.14, 0, 0.66)], [0.25, 0.225, 0.25], le, n=22, s=4, flat=(1, 0.85), side=(1, 0, 0), caps=(1, 0.1)); ball((-0.14, 0, 0.67), (0.20, 0.17, 0.03), ink('#5a3428'), n=18, m=8); loft([[(cos(a) * 0.68 + 0.30, sin(a) * 0.28, z) for a in np.arange(28) / 28 * TAU] for z in (0, 0.085)], so, bev=0.02)
        for i in range(3): tube([(0.10 + i * 0.13, -0.13, 0.44 - i * 0.035), (0.13 + i * 0.13, 0.0, 0.485 - i * 0.04), (0.10 + i * 0.13, 0.13, 0.44 - i * 0.035)], 0.026, yarn('#fff0d0'), n=7, s=4)
    # a web, with nobody at home
    silk = clay('#fff6ee', rough=0.4, sss=0); c = E(34.4, -0.5, 1.3); ang = np.linspace(rad(186), rad(264), 6); R = (0.74, 0.62, 0.66, 0.60, 0.66, 0.80); ends = [c + v3(cos(a) * r_, 0, sin(a) * r_) for a, r_ in zip(ang, R)]
    for e in ends: tube([c, e], 0.0075, silk, n=5, s=1)
    for k in (0.30, 0.52, 0.74, 0.95): tube([p for i in range(5) for p in (c + (ends[i] - c) * k, c + ((ends[i] - c) + (ends[i + 1] - c)) * 0.5 * k * 0.88)] + [c + (ends[5] - c) * k], 0.0062, silk, n=5, s=2)
    bulb(E(24.4, 4.5, 0.7), '#ffc68a', 34, 0.25); bulb(E(9, 9.8, 0.4), '#ffb868', 13, 0.3); soft((1.0, -5, 1.0), (1.7, 1.5, -1), 2.5, '#ffd6a8', 92)


def basketful():
    """Apples, put by for the winter."""
    for j in range(5): hoop_((0, 0, 0.07 + j * 0.10), 0.52 + 0.03 * j, 0.062, yarn(('#d9a05e', '#c08244')[j % 2], twist=5), axis='z', m=36, n=8)
    for i, (x, y, z) in enumerate(((-0.28, -0.12, 0.56), (0.06, -0.24, 0.58), (0.32, -0.02, 0.56), (0.0, 0.10, 0.76), (-0.30, 0.22, 0.60))): ball((x, y, z), (0.20, 0.20, 0.18), gloss(('#e8404a', '#ffc83a', '#e8404a', '#e8404a', '#9ccc4a')[i], rough=0.25), n=20, m=14)
    ball((0, 0, 0.42), (0.50, 0.50, 0.10), clay('#6a4232', sss=0), n=24, m=8)


SPRITES = {
    'hall': dict(box=(0, 0, 68, 102), make=hall), 'home': dict(box=(0, 0, 92, 56), make=home),
    'keys': dict(box=(-6, -2, 6, 13), glow=[(0, 7.5, 11, '#ffd36a')], make=keys),
    'shop': dict(box=(0, 0, 218, 58), make=shop), 'counter': dict(box=(0, 48, 218, 58), make=counter), 'shutter': dict(box=(0, 0, 218, 58), make=shutter), 'cellar': dict(box=(0, 0, 34, 17), make=cellar),
}
