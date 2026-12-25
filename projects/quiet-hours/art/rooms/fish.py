"""The Pikes. Flooded in March. They decided to stay."""
from props import *
from _c_bits import eye, mouse, fresh, noshadow

LAMP = 137
DAD, MUM = ('#a2d06c', '#5fa254', '#f0f2bc'), ('#ff8f2a', '#ee5a24', '#ffe4b4')
KIDS = (('#ffdd22', '#ff9a1e', '#fff6cc'), ('#ff86bb', '#e8508f', '#ffeaf4'))


def fan(P, mat, rib, depth=0.09, ribs=3, root=(0, 0)):
    """A felt fin, sewn."""
    slab(P, depth, mat, bev=0.035, y=-depth / 2, s=5)
    P = np.asarray(P, float); n = len(P)
    for i in range(ribs):
        q = P[int(lerp(1, n - 2, (i + 0.5) / ribs))]; a = np.asarray(root, float)
        for y in (-1, 1): tube([(lerp(a[0], q[0], t), y * (depth / 2 + 0.006), lerp(a[1], q[1], t)) for t in (0.15, 0.5, 0.86)], 0.016, rib, n=6, s=2)


XS = np.array([-1.0, -0.8, -0.55, -0.25, 0.05, 0.35, 0.62, 0.82, 0.95, 1.02])
HS = np.array([0.13, 0.17, 0.32, 0.48, 0.57, 0.57, 0.49, 0.35, 0.22, 0.12])


def swimmer(c, L, cols, yaw=0.0, pitch=0.0, roll=0.0, wag=0.0, look=(0, -1, 0), gape=0.0, lid=0.3, lash=False, lips=None, r=0.20, extra=None, fat=1.0, fins=True, iris=None, paddle=0.0):
    """One Pike, L long, nose along +X before `yaw` (negative turns it towards us)."""
    a, b, belly = cols; k = L / 2; body = knit(a, n1=24, n2=5.6, hex2=b, stripe=None); fm, rb = felt(b, scale=0.6), felt(mix(b, '#2a1020', 0.35), scale=0.6)
    with at(c, (roll, pitch, yaw), k) as M:
        T = at.stack[-1]; R = np.array(T)[:3, :3] / k; lk = R.T @ unit(look)
        yy = lambda x: wag * 0.30 * max(0, (0.35 - x) / 1.35) ** 2
        tube([(x, yy(x), 0) for x in XS], HS * fat, body, n=36, s=5, flat=(1, 0.70), side=(0, 0, 1))
        ball((0.10, 0, -0.20), (0.72, 0.355, 0.415 * fat), felt(belly, scale=0.6), n=30, m=18)
        with at((-0.97, yy(-0.97), 0), (0, 0, -wag * 0.55)): fan([(0.06, 0.10), (-0.24, 0.42), (-0.60, 0.70), (-0.66, 0.50), (-0.46, 0.16), (-0.44, -0.10), (-0.64, -0.46), (-0.58, -0.66), (-0.24, -0.40), (0.06, -0.10)], fm, rb, ribs=5)
        fan([(0.42, 0.44), (0.28, 0.80), (0.02, 0.96), (-0.30, 0.88), (-0.56, 0.62), (-0.52, 0.26), (0, 0.40)], fm, rb, ribs=4, root=(-0.05, 0.42))
        fan([(-0.18, -0.40), (-0.36, -0.74), (-0.60, -0.66), (-0.58, -0.22)], fm, rb, ribs=2, root=(-0.3, -0.3))
        if fins:
            for s in (-1, 1): tube([(0.22, 0.36 * s, -0.12), (0.0, 0.50 * s, -0.24 - 0.12 * paddle), (-0.24, (0.58 + 0.10 * paddle) * s, -0.36 - 0.24 * paddle)], [0.07, 0.17, 0.10], fm, n=16, s=5, flat=(1, 0.28), side=(0, -0.3, 1))
        # gills
        for s in (-1, 1): tube([(0.40, 0.375 * s, 0.26), (0.33, 0.415 * s, 0.05), (0.38, 0.395 * s, -0.18)], [0.012, 0.026, 0.012], rb, n=7, s=5)
        lm = clay(mix(b, '#3a1020', 0.12) if not iris else b, scale=1.4)
        for s in (-1, 1): eye((0.62, 0.285 * s, 0.24), r, (0.50, s, 0.28), lk, lid=lid, lidm=felt(b, scale=0.8), lash=lash and s < 0 or lash, iris=iris)
        lp = clay(lips or mix(b, '#ffb090', 0.25), rough=0.35); rz, ry = 0.035 + 0.15 * gape, 0.15 - 0.02 * gape
        ball((0.97, 0, -0.06), (0.06, ry, max(0.02, rz)), clay('#4a1020', rough=0.4), n=18, m=12)
        ring([(1.0 + 0.03 * gape - 0.05 * abs(cos(q)), cos(q) * ry, -0.06 + sin(q) * rz) for q in np.linspace(0, TAU, 18, endpoint=False)], 0.062, lp, n=10, s=2, side=(1, 0, 0))
        if extra: extra(R)


# ---------- the flat ----------

def weed(x, d, h, col, k=0.0, w=0.24, lean=0.0):
    o = on(x, d); n = 9
    P = [o + v3(sin(i * 1.05 + k) * 0.20 * min(1, i / 2) + lean * (i / n) ** 2, 0.12 * cos(i * 1.3 + k), i / (n - 1) * h) for i in range(n)]
    tube(P, [w * 0.7, w, w, w * 1.05, w * 0.9, w * 0.95, w * 0.8, w * 0.6, 0.04], felt(col, scale=0.8), n=14, s=5, flat=(1, 0.22), side=(1, 0.2, 0))


def chair(o):
    vm, lt = felt('#8a4a86', scale=0.8, sheen=0.9), felt('#b06fa2', scale=0.8, sheen=0.9)
    with at(o):
        slab([(-2.45, 0.7), (-2.55, 3.6), (-2.35, 5.2), (-1.6, 6.05), (0, 6.3), (1.6, 6.05), (2.35, 5.2), (2.55, 3.6), (2.45, 0.7)], 0.95, vm, bev=0.36, y=1.0, s=5)
        for i, z in ((-1, 4.7), (0, 4.9), (1, 4.7), (-1.6, 3.7), (1.6, 3.7)): ball((i * 1.05 if abs(i) <= 1 else i, 1.0, z), (0.13, 0.08, 0.13), lt, n=14, m=8)
        box((0, -0.35, 1.25), (4.6, 2.9, 1.3), vm, bev=0.25); box((0, -0.55, 2.15), (3.5, 2.9, 0.75), lt, bev=0.32)
        for s in (-1, 1):
            box((s * 2.35, -0.45, 1.75), (0.95, 3.0, 2.2), vm, bev=0.35); tube([(s * 2.42, -2.0, 2.95), (s * 2.42, 1.0, 2.95)], 0.60, vm, n=26, s=2, caps=(0.4, 0.4))
            with at((s * 2.42, -2.13, 2.95), (PI / 2, 0, 0)): lathe([(0, 0.09), (0.34, 0.08), (0.42, 0.03), (0.42, -0.1)], lt, n=26)
            for y in (-1.7, 0.9): ball((s * 2.2, y, 0.28), (0.24, 0.24, 0.32), wood('#5a3220'), n=16, m=10)


def bowl():
    """The Pikes keep a cat."""
    o = on(24, 32); wd = wood('#9a6238', axis=0); zt = 2.55
    with at(o):
        lathe([(0, zt - 0.2), (1.2, zt - 0.2), (1.28, zt - 0.1), (1.2, zt), (0, zt)], wd, n=44); lathe([(0.95, 0), (0.9, 0.12), (0.25, 0.32), (0.17, 1.2), (0.26, zt - 0.2)], wood('#9a6238'), n=28, s=4)
        f = lambda u, v: v3(cos(u * TAU) * lerp(0.2, 1.0, v) * (1.0 + 0.06 * cos(u * TAU * 8)), sin(u * TAU) * lerp(0.2, 1.0, v) * (1 + 0.06 * cos(u * TAU * 8)), zt + 0.03)
        sheet(f, 64, 5, cloth('#fff3e4', wrinkle=0.3), closed=True, thick=0.03)
        with at((0, 0, zt + 1.12)):
            R = 1.12; a = np.linspace(-1.35, 1.12, 26)
            prof = [(cos(q) * R, sin(q) * R) for q in a] + [(0.56, 1.08), (0.60, 1.16)]; inn = [(0.54, 1.16), (0.50, 1.06)] + [(cos(q) * (R - 0.05), sin(q) * (R - 0.05)) for q in a[::-1]]
            lathe([(0, prof[0][1])] + prof + inn + [(0, inn[-1][1])], glass('#f2ffff', rough=0.0, ior=1.28), n=48)
            
            with at((0, 0, 1.12)): hoop(0.58, 0.07, metal('#e0b050', rough=0.2), m=32)
            lathe([(0, 1.16), (0.60, 1.16), (0.62, 1.30), (0.5, 1.36), (0, 1.38)], paint('#d9483a', rough=0.4), n=32)
            # the cat: on a cushion, and quite happy
            b = bulb((0.1, -0.80, 0.55), '#fff2dc', 26, 0.12); b.visible_transmission = b.visible_glossy = False
            ball((0, 0, -0.80), (0.66, 0.52, 0.17), felt('#3f7fc0'), n=26, m=12)
            fr, wh = felt('#e8893a', scale=1.6), felt('#fff0dc', scale=1.6)
            ball((0, 0.05, -0.38), (0.38, 0.34, 0.42), fr, n=22, m=14); ball((0, -0.18, -0.42), (0.22, 0.18, 0.28), wh, n=18, m=12)
            for s in (-1, 1): ball((0.15 * s, -0.32, -0.66), (0.11, 0.15, 0.09), wh, n=14, m=8)
            tube([(0.30, 0.10, -0.62), (0.58, -0.05, -0.60), (0.56, -0.30, -0.56), (0.28, -0.42, -0.60)], [0.09, 0.10, 0.09, 0.07], fr, n=12)
            with at((0, -0.06, 0.20), (0.05, 0.12, 0.12)):
                ball((0, 0, 0), (0.44, 0.39, 0.37), fr, n=26, m=16); ball((0, -0.32, -0.11), (0.19, 0.13, 0.13), wh, n=16, m=10); ball((0, -0.45, -0.05), (0.05, 0.035, 0.035), clay('#e07a86'), n=10, m=6)
                for s in (-1, 1):
                    tube([(0.25 * s, 0, 0.22), (0.32 * s, -0.02, 0.52)], [0.17, 0.02], fr, n=10, s=2, caps=(0, 1))
                    ball((0.165 * s, -0.335, 0.07), 0.085, gloss('#fdfbe8'), n=16, m=10); ball((0.17 * s, -0.395, 0.07), (0.042, 0.035, 0.062), gloss('#120c14', rough=0.05), n=12, m=8)
                    tube([(0.0, -0.44, -0.12), (0.06 * s, -0.445, -0.17), (0.13 * s, -0.42, -0.14)], 0.013, clay('#5a2a20'), n=6, s=3)
                    for q in (-1, 1): tube([(0.15 * s, -0.40, -0.10), (0.44 * s, -0.36, -0.10 + 0.05 * q)], 0.007, paint('#fff8ea'), n=5, s=1)
        # air, from upstairs
        zz = W(0, 3, 32)[2] - 0.0; tube([(0.18, 0.1, zt + 2.42), (0.20, 0.1, zt + 3.0), (-0.45, 0.3, zt + 3.7), (-0.75, 0.3, zt + 4.9), (-0.72, 0.3, zz + 0.6)], 0.17, cloth('#fff6ea', '#e0483a', 'hoops', (1, 1.5), wrinkle=0.2), n=18, s=8)


def surface():
    n = Nodes('surface'); L = n.loc(); a = n.noise(n.scaled(L, (0.55, 1.1, 1)), 1.0, 3, 0.55, 1.6); b = n.noise(n.scaled(L, (1.1, 2.4, 1)), 1.6, 2, 0.5, 2.0)
    c = n.ramp(a, [(0.30, '#2f9cc0'), (0.48, '#8fdcea'), (0.56, '#f4ffff'), (0.64, '#9fe4ee'), (0.8, '#3aa6c8')])
    n.set(color=c, rough=0.12, spec=0.6, glowc=c, glow=0.75, normal=n.bump(b, 0.2, 0.8)); z = W(0, 5.4, 40)[2]
    f = lambda u, v: v3(lerp(-SIDE, SIDE, u), lerp(-1.0, 8.0, v), z + 0.13 * sin(u * 23 + v * 5) + 0.08 * sin(u * 41 - v * 9 + 1))
    sheet(f, 120, 30, n.m)


def build():
    fresh(); world('#2a86b4', 0.55)
    shell('w-fish', clay('#e2c88f', rough=0.95, lumps=2.5, sss=0.05), skirt='#7fd0dc', rep=(1.2, 1.0), ceil='#cfeef0', crown=False)
    # sand on the carpet
    rnd = random.Random(4); h = lambda x, y: 0.16 + 0.16 * sin(x * 0.8 + 1) * cos(y * 0.9) + 0.05 * sin(x * 2.3 + y * 1.7) + 0.34 * np.exp(-((abs(x) - 8.6) / 2.2) ** 2) + 0.28 * max(0, (y - 5.5) / 2.5)
    sheet(lambda u, v: v3(lerp(-SIDE, SIDE, u), lerp(-3.4, 8.0, v), h(lerp(-SIDE, SIDE, u), lerp(-3.4, 8.0, v))), 70, 36, clay('#ecd3a0', rough=0.95, lumps=2.6, sss=0.08))
    for x, d, s, c in ((49, 14, 0.30, '#f6b4a0'), (118, 12, 0.34, '#fff0e0'), (112, 26, 0.22, '#e8a0b8')):
        o = on(x, d); o[2] = h(o[0], o[1])
        with at(o, (0.9, 0, rnd.uniform(-0.5, 0.5)), s):
            for i in range(7): a = (i - 3) * 0.36; tube([(0, 0, 0.1), (sin(a) * 0.6, 0.05, cos(a) * 0.6), (sin(a) * 1.15, 0, cos(a) * 1.15)], [0.10, 0.25, 0.24], clay(c, rough=0.4), n=10, s=3)
    o = on(56, 7); o[2] = h(o[0], o[1]) + 0.08
    with at(o, (0, 0, 0.3), 0.72):
        for i in range(5): a = i / 5 * TAU; tube([(0, 0, 0.1), (cos(a) * 0.5, sin(a) * 0.5, 0.10), (cos(a + 0.1) * 0.95, sin(a + 0.1) * 0.95, 0.03)], [0.27, 0.20, 0.05], clay('#e8603a', rough=0.7, lumps=2), n=14, s=4)
        for s in (-1, 1): ball((0.13 * s, -0.10, 0.36), 0.08, gloss('#ffffff'), n=12, m=8); ball((0.13 * s, -0.17, 0.37), 0.042, gloss('#140c14'), n=10, m=6)
    # the family
    framed(W(46, 34, BACK), 2.9, 2.1, 'p-fish1', frame='#e0b050', mat='metal', fw=0.22, rot=0.06); framed(W(68, 22, BACK), 1.45, 1.65, 'p-fish2', frame='#e0b050', mat='metal', fw=0.18, rot=-0.07)
    surface(); bowl(); chair(on(76, 50))
    # the lamp still works. Nobody asks
    br = metal('#e6c06a', rough=0.22); o = on(LAMP, 52)
    with at(o):
        z0, z1 = W(0, 53, 52)[2], W(0, 37, 52)[2]
        lathe([(0, 0.2), (0.95, 0.2), (0.95, 0.38), (0.5, 0.52), (0.12, 0.62), (0, 0.62)], br, n=36); tube([(0, 0, 0.4), (0, 0, z1 - 0.3)], 0.09, br, n=12)
        lathe([(1.42, z0), (0.72, z1)], shadeglow('#ffce74', 1.5, z0, z1), n=48).modifiers.new('t', 'SOLIDIFY').thickness = 0.05
        for z, r in ((z0, 1.43), (z1, 0.73)): ring(np.array([(cos(a) * r, sin(a) * r, z) for a in np.linspace(0, TAU, 48, endpoint=False)]), 0.065, felt('#d97a3a'), n=8, s=1, side=(0, 0, 1))
        for i in range(30): a = i / 30 * TAU; tube([(cos(a) * 1.43, sin(a) * 1.43, z0 - 0.02), (cos(a) * 1.44, sin(a) * 1.44, z0 - 0.26)], [0.045, 0.06], felt('#f2a04a'), n=6, s=2)
        ball((0, 0, z0 + 0.25), 0.3, lampglow('#fff0c8', 7), n=18, m=12); bulb((0, 0, z0 + 0.05), '#ffcf86', 230, 0.35); bulb((0, 0, z1 + 0.1), '#ffcf86', 60, 0.3)
    # weed, hung like curtains
    for x, d, hh, c, k in ((5, 40, 10.4, '#2f8f6a', 0), (10.5, 52, 11.0, '#4fae74', 1.4), (13, 62, 8.0, '#2f8f6a', 2.6), (158, 71, 9.2, '#4fae74', 2.0), (163.5, 58, 11.0, '#2f8f6a', 0.6), (166.5, 36, 10.6, '#58b87a', 3.0)): weed(x, d, hh, c, k, w=0.40, lean=0.3 if x < 84 else -0.3)
    # a cactus, more or less
    o = on(113, 68); o[2] = 0.35
    with at(o, (0, 0, 0), 0.9):
        lathe([(0, 0), (0.5, 0), (0.68, 0.85), (0.76, 0.9), (0.76, 1.08), (0.6, 1.08), (0.55, 0.95), (0, 0.95)], clay('#d9774a', rough=0.7), n=32)
        for i in range(9): a = i * 2.4; q = 0.10 + 0.30 * sqrt(i / 9); w = v3(cos(a), sin(a), 0); tube([w * q + v3(0, 0, 0.9), w * (q + 0.12) + v3(0, 0, 1.5), w * (q * 2.4 + 0.12) + v3(0, 0, 2.05 - 0.06 * i)], [0.15, 0.12, 0.13], clay('#ea6f8c' if i % 2 else '#f59aa8', rough=0.6), n=12, s=5)
    # she has thought about it, and brought a jar
    o = on(92, 6); o[2] = h(o[0], o[1]) + 0.02
    mouse(o, 1.15, turn=0.25, eyes='open', extra=lambda: (lathe([(0.24, -0.34), (0.46, -0.30), (0.55, -0.05), (0.56, 0.30), (0.42, 0.60), (0, 0.68), (0, 0.65), (0.40, 0.57), (0.53, 0.30), (0.52, -0.05), (0.44, -0.27), (0.24, -0.31)], glass('#ffffff', rough=0.0, ior=1.04), n=36), hoop(0.36, 0.07, metal('#e0b050', rough=0.2), m=28).data.transform(Matrix.Translation((0, 0, 0))), tube([(0.0, 0.0, 0.66), (0.02, 0, 0.98), (0.22, 0, 1.10)], 0.05, gloss('#e0483a'), n=10)))
    bulb(o + v3(0.1, -1.0, 1.5), '#fff2dc', 16, 0.15); soft((2.0, -1.5, 8.5), (2.4, 4.2, 12), 1.5, '#fff6e6', 130)
    key(0.62, side=-1, warm='#e9f7ff', cool='#7fc8ff', fill=0.8, top=0.2, low=0.8); soft((0, 3.0, 11.3), (0, 3.6, 0), (15, 6), '#c4f2ff', 520); soft((-2, -10, 9), (0, 3, 5), 5, '#fff0dc', 620)


def duck(p=0):
    """The neighbour upstairs."""
    c = W(124, 5.2, 42); og = clay('#ff8a2a', rough=0.45)
    with at(c, (0, 0, 0.35), 1.1):
        ball((0, 0, 0.05), (1.45, 0.86, 0.72), felt('#fffdf4', scale=0.7), n=36, m=22); ball((1.30, 0, 0.18), (0.42, 0.34, 0.30), felt('#fffdf4', scale=0.7), n=20, m=12)
        for s in (-1, 1):
            q = 0.62 * s * p; b = v3(-0.05, 0.40 * s, -0.55)
            with at(b, (0, q, 0)):
                tube([(0, 0, 0.1), (0, 0, -0.52)], 0.085, og, n=10, s=2)
                with at((0, 0, -0.55), (0, 0.55 * s * p, 0)): slab([(0.06, 0.10), (-0.10, -0.05), (-0.62, -0.34), (-0.42, -0.10), (-0.66, 0.0), (-0.42, 0.12), (-0.58, 0.36)], 0.10, og, bev=0.03, y=-0.05, s=2)


# ---------- the Pikes ----------

def dad(wag=0.4, gape=0.0, up=0.0, look='paper'):
    c = W(77, 73 - 14 * up * 0.1, 40); yaw = -0.62
    def bits(R):
        for s in (-1, 1):
            o = unit((0.50, s, 0.28))
            with at(m=basis(v3(0.62, 0.285 * s, 0.24) + o * 0.17, o)): hoop(0.235, 0.028, gloss('#2a1620', rough=0.15), m=30, n=8)
        tube([(0.86, -0.14, 0.34), (0.90, 0, 0.42), (0.86, 0.14, 0.34)], 0.026, gloss('#2a1620'), n=8); tube([(0.50, -0.46, 0.27), (0.20, -0.415, 0.30), (0.05, -0.41, 0.22)], 0.024, gloss('#2a1620'), n=8)
        # a moustache of a kind
        for s in (-1, 1): tube([(0.93, 0.10 * s, 0.03), (0.92, 0.28 * s, -0.02 + 0.05 * gape), (0.84, 0.50 * s, -0.12 + 0.16 * gape), (0.88, 0.62 * s, -0.04 + 0.2 * gape)], [0.05, 0.045, 0.03, 0.012], felt('#3f6f3f'), n=8, s=5)
    swimmer(c, 4.9, DAD, yaw=yaw, pitch=-0.12 - 0.10 * up, wag=wag, look=(0.75, -0.45, -0.55) if look == 'paper' else (0.1, -1, 0.15) if look == 'us' else (0.4, -0.6, 0.8), gape=gape, lid=0.55 if look == 'paper' else 0.12, r=0.215, extra=bits, fat=1.06, fins=False)
    # the evening edition
    p = W(111.5, 78, 24)
    with at(p, (0.10, 0.06, 0.62)):
        w, h = 2.55, 3.15
        f = lambda u, v: v3((u - 0.5) * w, 0.22 * cos((u - 0.5) * PI) + 0.05 * sin(v * 5 + u * 3), (v - 0.5) * h)
        sheet(f, 22, 14, image('p-newspaper', rough=0.85), thick=0.03)
        f = lambda u, v: v3((u - 0.5) * w + 0.10, 0.22 * cos((u - 0.5) * PI) + 0.10 + 0.05 * sin(v * 5 + u * 3), (v - 0.5) * h + 0.09); sheet(f, 22, 14, paint('#e9e0cc', rough=0.9), thick=0.03)
        T = np.array(at.stack[-1])
    g = lambda q: (T @ np.r_[q, 1])[:3]
    # held by one fin
    b = c + v3(0.75, -1.30, -0.55); e = g((-1.18, -0.10, -0.55)); tube([b, lerp(b, e, 0.5) + v3(0, -0.15, -0.30), e, g((-0.75, -0.14, -0.35))], [0.22, 0.36, 0.34, 0.10], felt(DAD[1], scale=0.6), n=18, s=6, flat=(1, 0.32), side=(0, -0.2, 1))


def mum(x=66, y=33, dir=1, wag=0.5, pitch=0.0, d=56, front=0.0, L=3.7, look=(0, -1, -0.1), gape=0.0):
    yaw = -0.45 - front if dir > 0 else PI + 0.45 + front
    def bits(R):
        prl = gloss('#fff4ec', rough=0.08, coat=1.0)
        for i in range(17):
            a = -PI * 0.98 + i / 16 * PI * 1.96; ball((0.33 - 0.10 * cos(a), sin(a) * 0.44, -0.03 - cos(a) * 0.60), 0.068, prl, n=14, m=10)
    swimmer(W(x, y, d), L, MUM, yaw=yaw, pitch=pitch, wag=wag, look=look, lid=0.32, lash=True, lips='#d8283a', r=0.205, extra=bits, gape=gape)


def kids(a=0.0, only=(0, 1), wag=0.6):
    o = on(LAMP, 52); z = W(0, 64, 52)[2]
    for k in only:
        q = a + k * PI; R = 2.05
        swimmer(v3(o[0] + cos(q) * R, o[1] + sin(q) * R * 0.92, z + (0.28 if k else -0.22) + 0.10 * sin(q * 2)), 2.35, KIDS[k], yaw=q + PI / 2 + 0.25, roll=-0.30, wag=wag * (1 if k else -1), look=(0, -1, 0.1), lid=0.05, r=0.26, gape=0.7 if k else 0.45, fat=1.1, paddle=0.6 if k else 0.0)


def smack(k):
    """Mrs. Pike, at the glass."""
    o = v3(0.05, 3.75, W(0, 65, 20)[2]); fm, rb = felt(MUM[1], scale=0.35), felt('#a83a26', scale=0.35); sq = 1 if k == 2 else 0
    with at(o, (0.0, 0.06 if sq else -0.04, 0.0), 1.32):
        for P in ([(-1.5, 2.6), (-1.15, 3.9), (-0.2, 4.45), (0.9, 4.15), (1.5, 2.6)],): slab(P, 0.35, fm, bev=0.12, y=0.4, s=6)
        for x in (-0.75, -0.2, 0.35, 0.85): tube([(x * 0.7, 0.36, 2.8), (x * 1.05, 0.36, 3.95 - abs(x) * 0.3)], 0.05, rb, n=8, s=3)
        ball((0, 0, 0), (3.05, 2.55, 3.35), knit(MUM[0], n1=46, n2=30), n=72, m=48); ball((0, -0.35, -1.55), (2.35, 2.05, 1.75), felt(MUM[2], scale=0.35), n=48, m=30)
        for s in (-1, 1):
            eye((1.22 * s, -1.75, 1.12), 0.92, (0.34 * s, -1, 0.12), (-0.25 * s, -1, -0.05), lid=0.12, lidm=felt(MUM[1], scale=0.4), lash=True, shut=bool(sq), iris='#4a9a6a')
            ball((2.02 * s, -1.63, -0.42), (0.56, 0.20, 0.42), felt('#ff7d86', scale=0.4), rot=(0, 0, 0.55 * s), n=24, m=12)
            # fins on the glass
            P = [(0, 0), (0.55 * s, 1.25), (1.35 * s, 1.55), (1.95 * s, 1.0), (2.05 * s, 0.2), (1.6 * s, -0.55), (0.7 * s, -0.75)]
            with at((2.75 * s, -1.9 - 0.95 * sq, -1.0 + 0.5 * sq), (0, 0.10 * s, 0)):
                slab(P, 0.26, fm, bev=0.10, y=0, s=6)
                for q in P[1:-1]: tube([(q[0] * 0.25, -0.02, q[1] * 0.25), (q[0] * 0.86, -0.02, q[1] * 0.86)], 0.05, rb, n=8, s=2)
        lp = gloss('#e02438', rough=0.16, coat=0.9); ry = -2.46 - 0.62 * (1 - sq)
        a = np.linspace(0, TAU, 32, endpoint=False)
        if sq:
            X = np.cos(a) * 0.86; Z = np.sin(a) * 0.60 - 0.16 * np.exp(-(np.cos(a) / 0.3) ** 2) * (np.sin(a) > 0)
            ring(np.stack([X, 0 * a - 2.72, Z - 0.92], 1), 0.46, lp, n=18, s=2, flat=(0.55, 1), side=(0, 1, 0)); ball((0, -2.72, -0.92), (0.55, 0.12, 0.32), clay('#7a1020'), n=20, m=10)
        else:
            X = np.cos(a) * 0.52; Z = np.sin(a) * 0.40 - 0.12 * np.exp(-(np.cos(a) / 0.3) ** 2) * (np.sin(a) > 0)
            tube([(0, -2.0, -0.92), (0, -2.75, -0.92)], [0.75, 0.55], knit(MUM[0], n1=30, n2=9), n=26, s=3); ring(np.stack([X, 0 * a - 2.92, Z - 0.92], 1), 0.33, lp, n=18, s=2, side=(0, 1, 0)); ball((0, -2.95, -0.92), (0.3, 0.12, 0.2), clay('#7a1020'), n=20, m=10)
        prl = gloss('#fff4ec', rough=0.08, coat=1.0)
        for i in range(-5, 6): q = i * 0.235; ball((sin(q) * 2.75, -cos(q) * 2.05 - 0.25, -2.32 - 0.50 * cos(q)), 0.33, prl, n=24, m=16)


def act(dwag=0.4, dgape=0.0, dup=0.0, dlook='paper', a=0.35, mx=80, my=32, mdir=1, mwag=0.5, mpitch=0.0, front=0.0, kiss=None, paddle=1):
    duck(paddle); dad(dwag, dgape, dup, dlook); noshadow(kids, a)
    if kiss is None: mum(mx, my, mdir, mwag, mpitch, front=front)
    elif kiss == 0: mum(72, 46, 1, 0.8, 0.10, d=12, front=0.62, L=6.2, look=(0.05, -1, -0.05), gape=0.3)
    else: smack(kiss)


LAYERS = {
    'dad': [dict(dwag=-0.6), dict(dwag=0.1, dgape=1.0, dup=1.0, dlook='up'), dict(dwag=-0.4, dgape=0.25, dup=0.4, dlook='us')],
    'mum': [dict(mx=96, my=30, mwag=-0.8), dict(mx=96, my=31, mdir=-1, mwag=0.7), dict(mx=80, my=34, mdir=-1, mwag=-0.7)],
    'kids': [dict(a=0.35 + i * TAU / 6) for i in range(1, 6)],
    'duck': [dict(paddle=-1)],
    'kiss': [dict(kiss=0), dict(kiss=1), dict(kiss=2)],
}
CUT = {'dad': (26, 40, 108, 106), 'mum': (46, 6, 134, 60), 'kids': (98, 34, 168, 122), 'duck': (108, 2, 144, 28)}
