"""Wren Castellanos tunes to the fridge."""
from props import *
from _b_bits import arm, seat

D = 36
AT = on(78, D)
SK = '#a86a48'

# the fridge: its left and right edge, the front, how deep, how high
FX0, FX1, FY, FD, FH = 4.42, 8.72, 4.55, 3.0, 8.75
SPLIT = 6.15                     # where the freezer door begins


def local(p): return np.array(at.stack[-1].inverted() @ Vector([float(q) for q in p]))
def ldir(v): return np.array(at.stack[-1].inverted().to_3x3() @ Vector([float(q) for q in v]))


def build():
    shell(image('cello-wall', rough=0.9, rep=(1.55, 1.527), bump=0.25, spec=0.15), 'checks', ('#efdcc4', '#8a3a50'), skirt='#f3e0cc', ceil='#f6e6d6', crown='#f3e0cc')
    pendant(66, 13, 46, '#f6e2c8', r=1.10, power=300, warm='#ffe2b8')
    shelf_things()
    fridge()
    prints()
    stand()
    chair(AT + v3(0, 0.55, 0))
    key(0.95, side=-1, fill=0.9)


def shelf_things():
    x, z = shelf(9, 47, 38, '#7a3448', depth=1.4)
    at_ = lambda px: v3(W(px, 38, BACK - 7)[0], BACK / 10 - 0.75, z)
    with at(at_(15)): lathe([(0, 0), (0.42, 0), (0.46, 0.06), (0.46, 0.80), (0.36, 0.95), (0.36, 1.0), (0, 1.0)], gloss('#8fc8b8'), n=28); lathe([(0, 0.98), (0.40, 0.98), (0.40, 1.14), (0, 1.16)], wood('#8f5a3a', axis=0), n=24)
    with at(at_(23.5)): lathe([(0, 0), (0.36, 0), (0.40, 0.06), (0.40, 0.62), (0.32, 0.74), (0, 0.76)], gloss('#f2c050'), n=28); ball((0, 0, 0.82), 0.09, gloss('#f2c050'))
    with at(at_(31.5)): lathe([(0, 0), (0.30, 0), (0.34, 0.05), (0.34, 0.85), (0.14, 1.12), (0.13, 1.42), (0.17, 1.44), (0.17, 1.52), (0, 1.52)], gloss('#e98a64'), n=26); box((0, -0.335, 0.42), (0.42, 0.03, 0.4), paint('#fff3df'), bev=0.01)
    with at(at_(41) + v3(0, 0.45, 0.56), (rad(78), 0, 0)): lathe([(0, 0.0), (0.32, 0.0), (0.56, 0.10), (0.60, 0.14), (0.33, 0.06), (0, 0.05)], gloss('#f6e6d2'), n=40); hoop(0.47, 0.03, gloss('#c8483f'), n=6)


def chair(o, z=2.72, w=2.7, d=2.3, col='#8a5236'):
    m = wood(col); mx = wood(col, axis=0)
    with at(o):
        for s in (-1, 1):
            tube([(s * w * 0.47, -d * 0.46, 0), (s * w * 0.43, -d * 0.42, z)], [0.12, 0.16], m, n=12)
            tube([(s * w * 0.47, d * 0.56, 0), (s * w * 0.43, d * 0.44, z), (s * w * 0.45, d * 0.62, z + 3.3)], [0.12, 0.16, 0.12], m, n=12)
            box((s * w * 0.45, 0, z * 0.45), (0.13, d * 0.85, 0.15), m)
        box((0, 0, z + 0.08), (w, d, 0.24), mx, bev=0.10); box((0, -d * 0.44, z * 0.42), (w * 0.86, 0.13, 0.16), mx)
        for q in (0.45, 0.70, 0.94): box((0, d * (0.44 + 0.18 * q), z + 3.3 * q), (w * 0.86, 0.13, 0.42), mx, bev=0.06)


def stand():
    m = gloss('#3f2434', rough=0.3); p = on(27, 34)
    with at(p):
        tube([(0, 0, 0.55), (0, 0, 4.9)], 0.085, m, n=10); lathe([(0.12, 2.6), (0.16, 2.65), (0.16, 2.95), (0.12, 3.0)], m, n=16)
        for i in range(3): a = i / 3 * TAU + 0.5; tube([(0, 0, 0.95), (cos(a) * 0.5, sin(a) * 0.5, 0.62), (cos(a) * 1.05, sin(a) * 1.05, 0.06)], [0.07, 0.07, 0.09], m, n=8)
        with at((0, -0.10, 5.25), (rad(-16), rad(-7), rad(16))):
            box((0, 0.10, 0), (2.9, 0.10, 2.15), m, bev=0.05); box((0, -0.10, -1.05), (2.95, 0.42, 0.09), m, bev=0.03)
            card((0.0, 0.02, 0.0), 2.62, 1.96, image('cello-duet', rough=0.8))
            # a pencil, and a clothes peg because of the draught
            tube([(0.35, -0.2, -0.95), (1.25, -0.2, -0.95)], 0.055, paint('#f2b83a'), n=6); tube([(1.25, -0.2, -0.95), (1.40, -0.2, -0.95)], [0.055, 0.01], paint('#f3dcb4'), n=6)
            box((-1.12, 0.0, 1.0), (0.13, 0.28, 0.42), wood('#e0b070'), bev=0.03)


# ---------- the fridge ----------

def fridge():
    en = gloss('#a4dccb', rough=0.34, coat=0.12); w = FX1 - FX0; x = (FX0 + FX1) / 2; wh = gloss('#eef8f6', rough=0.3); y1 = FY + FD
    # a box with a hole where the food is
    box((x, (FY + y1) / 2 + 0.15, (SPLIT + FH) / 2), (w, FD - 0.3, FH - SPLIT + 0.1), en, bev=0.42)
    for s in (-1, 1): box((x + s * (w / 2 - 0.15), (FY + y1) / 2 + 0.15, (SPLIT + 0.45) / 2 + 0.1), (0.30, FD - 0.3, SPLIT + 0.2), en, bev=0.12)
    box((x, (FY + y1) / 2 + 0.15, 0.55), (w, FD - 0.3, 0.55), en, bev=0.12)
    # lining
    box((x, y1 - 0.25, 3.4), (w - 0.5, 0.1, 5.4), wh, bev=0.02); box((x, (FY + y1) / 2 + 0.2, 0.84), (w - 0.55, FD - 0.5, 0.1), wh, bev=0.02); box((x, (FY + y1) / 2 + 0.2, SPLIT + 0.02), (w - 0.55, FD - 0.5, 0.1), wh, bev=0.02)
    for s in (-1, 1): box((x + s * (w / 2 - 0.33), (FY + y1) / 2 + 0.2, 3.4), (0.1, FD - 0.5, 5.4), wh, bev=0.02)
    box((x, FY + 0.10, 0.34), (w - 0.06, 0.34, 0.56), gloss('#7fbcac', rough=0.35, coat=0.1), bev=0.06)
    for s in (-1, 1): box((x + s * (w / 2 - 0.45), FY + 0.05, 0.06), (0.5, 0.4, 0.14), gloss('#5a3448'), bev=0.04)
    # freezer door
    box((x, FY - 0.10, (SPLIT + FH) / 2 + 0.07), (w - 0.02, 0.46, FH - SPLIT - 0.22), en, bev=0.20)
    handle(FX0 + 0.42, FY - 0.32, 7.0, 0.95)
    text('B flat', 0.62, metal('#e8e4da', rough=0.15), c=(x + 0.55, FY - 0.36, 7.75), font='voice', depth=0.03, bev=0.012)
    # on top: biscuits, and a pot nobody has dared to open
    with at((x - 0.95, FY + 1.1, FH)):
        box((0, 0, 0.44), (1.45, 1.0, 0.86), gloss('#e8ae4a', rough=0.3), bev=0.10); box((0, 0, 0.90), (1.52, 1.07, 0.16), gloss('#d9963a', rough=0.3), bev=0.06)
        ball((0, -0.515, 0.42), (0.30, 0.02, 0.30), paint('#8a4a2a'), n=20, m=10)
        for a, r in ((0.4, 0.16), (2.0, 0.17), (3.6, 0.13), (5.2, 0.18)): ball((cos(a) * r, -0.54, 0.42 + sin(a) * r), 0.045, paint('#3a1a14'), n=8, m=6)
    with at((x + 0.95, FY + 1.1, FH)):
        lathe([(0, 0), (0.50, 0), (0.58, 0.08), (0.60, 0.78), (0.64, 0.82), (0, 0.82)], gloss('#8f3f60'), n=32); lathe([(0.62, 0.82), (0.55, 0.95), (0.2, 1.05), (0, 1.06)], gloss('#8f3f60'), n=32); ball((0, 0, 1.14), 0.11, gloss('#3a2030'))
        for s in (-1, 1): tube([(s * 0.56, 0, 0.55), (s * 0.80, 0, 0.58), (s * 0.80, 0, 0.72), (s * 0.58, 0, 0.72)], 0.055, gloss('#3a2030'), n=8, s=3)


def handle(x, y, z, h):
    m = metal('#eef0ea', rough=0.12)
    tube([(x, y + 0.12, z - h / 2), (x, y - 0.16, z - h / 2 + 0.05), (x, y - 0.20, z), (x, y - 0.16, z + h / 2 - 0.05), (x, y + 0.12, z + h / 2)], 0.085, m, n=12)


def door(swing=0.0):
    """The big door, hinged on our right. Ajar, it faces the cool lamp, and warmer enamel makes up for that."""
    en = gloss('#a4dccb' if swing < 0.1 or swing > 1.2 else '#a9efc4', rough=0.34, coat=0.12); w = FX1 - FX0; z0, z1 = 0.62, SPLIT - 0.06
    with at((FX1, FY - 0.02, 0), (0, 0, swing)):
        box((-w / 2, -0.10, (z0 + z1) / 2), (w - 0.02, 0.46, z1 - z0), en, bev=0.20)
        handle(-w + 0.42, -0.32, 4.75, 1.45)
        with at((-w / 2 + 0.42, -0.345, 3.35), (0, rad(-3), 0)):
            card((0, -0.01, 0), 1.75, 2.05, image('cello-friends', rough=0.85))
        with at((-w / 2 + 0.44, -0.36, 4.30), (PI / 2, 0, 0)): lathe([(0, 0), (0.15, 0), (0.17, 0.06), (0.11, 0.13), (0, 0.14)], gloss('#e0483a'), n=20)
        for px, pz, c in ((-0.55, 1.35, '#f2c14a'), (-3.2, 1.6, '#5f8fd0')):
            with at((px, -0.345, pz), (PI / 2, 0, 0)): lathe([(0, 0), (0.13, 0), (0.15, 0.05), (0.10, 0.11), (0, 0.12)], gloss(c), n=20)
        if swing:
            wh = gloss('#eef8f6', rough=0.3); box((-w / 2, 0.20, (z0 + z1) / 2), (w - 0.6, 0.16, z1 - z0 - 0.5), wh, bev=0.10)
            for z in (1.3, 3.1): box((-w / 2, 0.45, z), (w - 0.9, 0.5, 0.42), wh, bev=0.05)
            for px, c in ((-0.9, '#fff8ee'), (-1.7, '#f6b0a0')):
                with at((px, 0.45, 1.3)): lathe([(0, 0), (0.24, 0), (0.24, 0.8), (0.12, 1.1), (0.12, 1.3), (0, 1.3)], gloss(c), n=18)


def inside(pose):
    """0: a look round the door. 1: reading. 2 and 3: waving."""
    x = (FX0 + FX1) / 2; y = FY + 1.35
    soft((x, FY + 0.5, SPLIT - 0.15), (x, y, 2.0), (2.6, 1.2), '#dff4ff', 70); bulb((x, FY + 0.2, 4.6), '#dff4ff', 24, 0.3)
    wire = metal('#dfe8ea', rough=0.2)
    # a rack with the shopping
    for i in range(9): tube([(FX0 + 0.45 + i * 0.425, FY + 0.35, 5.02), (FX0 + 0.45 + i * 0.425, FY + 2.5, 5.02)], 0.028, wire, n=6)
    for yy in (FY + 0.35, FY + 1.4, FY + 2.5): tube([(FX0 + 0.35, yy, 5.02), (FX1 - 0.35, yy, 5.02)], 0.04, wire, n=6)
    with at((FX0 + 0.95, y, 5.06)): slab([(-0.42, 0), (0.42, 0), (0.42, 0.18), (-0.42, 0.52)], 0.7, gloss('#f6c94a', rough=0.4), y=-0.35, bev=0.05)
    with at((FX0 + 2.15, y - 0.2, 5.06)):
        lathe([(0, 0), (0.55, 0.02), (0.62, 0.07), (0, 0.05)], gloss('#ffffff'), n=28); fish((0, 0, 0.22), 0.55, '#e8783a')
    with at((FX0 + 3.35, y, 5.06)): lathe([(0, 0), (0.25, 0), (0.26, 0.55), (0.14, 0.80), (0.14, 0.92), (0, 0.92)], gloss('#fffaf0'), n=20); lathe([(0, 0.92), (0.16, 0.92), (0.16, 1.0), (0, 1.0)], gloss('#4a7ac0'), n=16)
    if pose == 0: penguin(v3(FX0 + 1.80, FY + 0.62, 0.90), 0)
    else: penguin(v3(x - 0.05, y + 0.15, 0.90), pose)


def fish(c, k, col):
    m = gloss(col, rough=0.25)
    with at(c, (0, 0, 0), k):
        ball((0, 0, 0), (0.85, 0.22, 0.36), m, n=24, m=14); slab([(0.75, 0), (1.25, 0.34), (1.12, 0), (1.25, -0.34)], 0.10, m, y=-0.05, bev=0.02); ball((-0.52, -0.18, 0.09), 0.09, gloss('#ffffff'), n=10, m=8); ball((-0.54, -0.26, 0.09), 0.045, gloss('#140c12'), n=8, m=6)


def penguin(c, pose):
    blk, wht, org = felt('#2c2f4a', sheen=0.6), felt('#fffaf2'), clay('#f59a2a', rough=0.45)
    with at(c, (0, 0, rad(-14)), 1.02):
        # he has made himself comfortable on the ice
        for i, (px, pz, s, r) in enumerate(((-0.55, 0.36, 0.78, 0.1), (0.42, 0.34, 0.74, -0.2))): box((px, 0.15, pz), (s * 1.15, 1.1, s * 0.92), gloss('#d6f0fa', rough=0.12, coat=0.8, sss=0.4), bev=0.14, rot=(0, 0, r))
    with at(c, (0, 0, rad(-14)), 1.02), at((0, 0, 0.75), (rad(9), rad(-13), 0) if pose == 0 else (0, 0, 0)), at((0, 0, -0.75)):
        ball((0, 0.05, 1.72), (0.98, 0.84, 1.20), blk, n=40, m=26); ball((0, -0.24, 1.62), (0.76, 0.66, 1.02), wht, n=34, m=22)
        for s in (-1, 1):
            q = v3(0.42 * s, -0.78, 0.86)
            ball(q + v3(0, 0, 0.02), (0.30, 0.42, 0.15), org, n=20, m=12)
            for t in (-1, 0, 1): ball(q + v3(0.17 * t, -0.34, 0.0), (0.10, 0.17, 0.10), org, n=12, m=8)
        # head
        turn = (-0.30, 0.10, -0.35, -0.35)[pose]; nod = (0.0, 0.22, -0.05, -0.05)[pose]
        with at((0, -0.10, 3.10), (nod, (-0.12, 0.05, -0.16, 0.10)[pose], turn)):
            ball((0, 0, 0), (0.80, 0.76, 0.74), blk, n=36, m=24)
            for s in (-1, 1): ball((0.27 * s, -0.30, -0.02), (0.36, 0.50, 0.44), wht, n=24, m=16)
            ball((0, -0.34, -0.26), (0.42, 0.44, 0.28), wht, n=24, m=16)
            for s in (-1, 1): tube([(0.10 * s, 0.05, 0.70), (0.16 * s, 0.05, 0.86), (0.30 * s, 0.08, 0.92)], [0.05, 0.04, 0.012], blk, n=7)
            lathe([(0.20, 0.0), (0.17, 0.12), (0.09, 0.34), (0.0, 0.46)], org, n=20, s=3)
            with at((0, -0.70, -0.10), (rad(96), 0, 0)): lathe([(0.21, 0.0), (0.18, 0.12), (0.10, 0.32), (0.0, 0.42)], org, n=22, s=3)
            for s in (-1, 1):
                if pose == 1: t = np.linspace(-1, 1, 9); tube(np.stack([0.30 * s + np.sin(t) * 0.12, np.full(9, -0.80), 0.10 - np.cos(t) * 0.07], 1), 0.030, gloss('#1a1420'), n=6, s=1)
                else: ball((0.30 * s, -0.75, 0.10), (0.105, 0.07, 0.125), gloss('#140c12', rough=0.05, coat=1), n=16, m=10); ball((0.27 * s, -0.825, 0.15), 0.032, lampglow('#ffffff', 2.5))
                with at((0.30 * s, -0.86, 0.09), (0, 0, 0.18 * s)): hoop(0.23, 0.030, metal('#e0a93a', rough=0.25), axis='y', n=8)
            tube([(-0.09, -0.89, 0.12), (0, -0.92, 0.16), (0.09, -0.89, 0.12)], 0.028, metal('#e0a93a', rough=0.25), n=6)
        # scarf: it is cold in there
        k = knit('#e0483a', '#fff0dc', n1=44, n2=8, stripe=0.5)
        with at((0, -0.06, 2.52), (0.06, 0, 0)): lathe([(0.60, -0.16), (0.80, -0.14), (0.86, 0.02), (0.78, 0.18), (0.58, 0.18)], k, n=44, s=3)
        sheet(lambda u, v: v3(0.42 + 0.34 * u + 0.05 * v, -0.86 - 0.10 * sin(v * 2.5), 2.50 - 1.0 * v), 6, 12, k, thick=0.09)
        # flippers and the book
        if pose == 1 or pose == 0:
            for s in (-1, 1): tube([(0.80 * s, 0.0, 2.35), (1.10 * s, -0.42, 1.90), (0.62 * s, -1.05, 1.82)], [0.24, 0.24, 0.10], blk, n=14, flat=(1, 0.5), side=(0, 0, 1))
            book((0, -1.18, 1.98), (rad(-24), 0, 0))
        else:
            tube([(-0.78, 0.0, 2.38), (-1.30, -0.70, 2.50), (-1.30, -1.15, 3.55)] if pose == 2 else [(-0.78, 0.0, 2.38), (-1.40, -0.65, 2.42), (-2.02, -1.05, 3.05)], [0.25, 0.27, 0.11], blk, n=14, flat=(1, 0.5), side=(1, 0, 0.4))
            tube([(0.80, 0.0, 2.35), (1.08, -0.42, 1.90), (0.72, -1.0, 1.62)], [0.24, 0.24, 0.10], blk, n=14, flat=(1, 0.5), side=(0, 0, 1))
            book((0.42, -1.10, 1.75), (rad(-24), 0.25, 0.1), shut=True)


def book(c, rot, shut=False):
    cov, page = paint('#c8323f', rough=0.5), paint('#fff6e2', rough=0.9)
    with at(c, rot):
        for s in (-1, 1):
            a = (rad(82) if shut else rad(24)) * s
            with at((0, 0, 0), (0, 0, a)): box((0.42 * s, 0.03, 0), (0.86, 0.06, 1.06), cov, bev=0.02); box((0.40 * s, 0.09, 0), (0.78, 0.10, 0.96), page, bev=0.02)


def prints():
    """Somebody has been walking about at night, from the fridge and back."""
    wet = gloss('#6fa8b8', rough=0.05, coat=1.0)
    for i, (px, d, a) in enumerate(((117, 30, 0.9), (110, 22, 1.0), (102.5, 15, 1.2), (112, 13, 2.5), (120, 20, 2.3))):
        p = on(px, d)
        with at(p + v3(0, 0, 0.012), (0, 0, a)):
            ball((0, 0, 0), (0.17, 0.24, 0.018), wet, n=16, m=6)
            for t in (-1, 0, 1): ball((0.15 * t, 0.30 - 0.05 * abs(t), 0), (0.065, 0.19, 0.016), wet, n=12, m=6, rot=(0, 0, -0.4 * t))


# ---------- the cello ----------

HALF = [(0, 2.02), (0.55, 1.95), (0.98, 1.58), (1.12, 1.12), (1.02, 0.70), (0.86, 0.58), (0.74, 0.28), (0.78, -0.02), (1.02, -0.20), (1.30, -0.46), (1.48, -1.04), (1.34, -1.68), (0.80, -2.12), (0, -2.26)]
TILT, BACKW = 0.235, 0.20


def fiddle_at(sway=0.0): return at((-0.02 + 0.29 * sway, 1.95, 3.22), (-BACKW, TILT + 0.10 * sway, 0.0))


def cello():
    va = wood('#cf6a30', dark='#8a3216', rough=0.16, coat=0.9); rib = wood('#a84a22', dark='#6a2414', rough=0.2, coat=0.8); eb = gloss('#2a1418', rough=0.18, coat=0.6); gold = metal('#e6b650', rough=0.25)
    pts = HALF + [(-x, z) for x, z in HALF[::-1][1:-1]]; out = spline(np.array(pts), 5, True); zc = -0.45
    slab(pts, 0.62, rib, bev=0.05, y=-0.31, s=5)
    arch = lambda k: 0.04 + 0.20 * (1 - k ** 3)
    for y0, g in ((-0.31, -1), (0.31, 1)):
        R = [[(x * k, y0 + g * h, zc + (z - zc) * k) for x, z in out] for k, h in [(1.035, 0.0), (1.05, 0.03), (1.035, 0.06), (0.98, 0.075)] + [(k, 0.06 + arch(k)) for k in (0.90, 0.76, 0.58, 0.38, 0.18, 0.02)]]
        loft(R, va, closed=True, cap=(False, True))
    # f-holes
    for s in (-1, 1): tube([(s * 0.40, -0.60, 0.33), (s * 0.49, -0.60, 0.42), (s * 0.55, -0.585, 0.30), (s * 0.58, -0.585, -0.12), (s * 0.63, -0.58, -0.52), (s * 0.72, -0.56, -0.62), (s * 0.79, -0.54, -0.52)], [0.075, 0.05, 0.045, 0.06, 0.045, 0.05, 0.075], eb, n=8, flat=(1, 0.5), side=(1, 0, 0))
    slab([(-0.36, -0.52), (-0.30, -0.24), (-0.16, -0.10), (0.16, -0.10), (0.30, -0.24), (0.36, -0.52), (0.18, -0.52), (0.0, -0.36), (-0.18, -0.52)], 0.10, wood('#f0cf9a'), y=-0.88, bev=0.02)
    slab([(-0.15, -1.0), (0.15, -1.0), (0.23, -1.12), (0.15, -2.05), (-0.15, -2.05), (-0.23, -1.12)], 0.14, eb, y=-0.80, bev=0.05)
    # neck, fingerboard, scroll
    tube([(0, -0.25, 1.8), (0, -0.28, 2.6), (0, -0.30, 4.55)], [0.26, 0.19, 0.17], rib, n=14)
    loft([[(-w, y, z), (w, y, z), (w, y - 0.12, z), (0, y - 0.17, z), (-w, y - 0.12, z)] for z, w, y in ((0.32, 0.27, -0.72), (1.6, 0.24, -0.60), (4.62, 0.17, -0.42))], eb, closed=True, bev=0.0, smooth=False)
    box((0, -0.32, 5.02), (0.36, 0.34, 0.92), rib, bev=0.07)
    t = np.linspace(0, TAU * 1.45, 26); rr = np.linspace(0.34, 0.06, 26); tube(np.stack([0 * t, -0.42 - np.sin(t) * rr * 0.9 + 0.0, 5.72 + np.cos(t + PI) * rr * 0.9 + 0.05], 1), np.linspace(0.17, 0.12, 26), rib, n=10, s=1, flat=(1.1, 0.8), side=(1, 0, 0))
    for i, (s, z) in enumerate(((-1, 4.82), (1, 4.94), (-1, 5.16), (1, 5.28))): tube([(s * 0.12, -0.34, z), (s * 0.44, -0.34, z)], [0.05, 0.065], eb, n=8); ball((s * 0.56, -0.34, z), (0.15, 0.065, 0.12), eb, n=14, m=10)
    for i in range(4):
        x = (i - 1.5) * 0.105; tube([(x * 0.9, -0.82, -1.06), (x * 1.15, -0.90, -0.10), (x * 0.72, -0.62, 4.66)], 0.013 + 0.003 * (3 - i), metal('#f4e6c8', rough=0.2), n=5, s=1)
    tube([(0, 0, -2.2), (0, 0, -3.02)], [0.07, 0.035], metal('#d8d8d8', rough=0.2), n=8)


def wren(bow=0.0, pos=0, look=None, wave=False):
    """bow -1: at the tip, 1: at the frog. pos 0: hand up by the scroll, 1: further down."""
    sw = 0.90 * bow; knitm = knit('#3a95a2', n1=44, n2=6.5); trou = cloth('#e3ae45', '#c98f30', 'stripes', (22, 1), duty=0.35, wrinkle=0.8); shoem = gloss('#4a2436', rough=0.25)
    with at(AT):
        for s, sock in ((-1, '#c8483f'), (1, '#f2efe0')):
            leg((0.62 * s, 0.05, 3.12), (2.02 * s, -1.35, 0.30), (1.0 * s, -0.75, 0.9), trou, shoem, l=(2.05, 2.05), r=(0.70, 0.60, 0.50), toe=(0.55 * s, -1, 0), sole=paint('#f0dcc8'), s=0.88, sock=knit(sock, n1=20), short=0.05)
        P = [(0, 0.15, 3.05), (0.05 * sw, 0.10, 3.8), (0.22 * sw, 0.10, 4.8), (0.42 * sw, 0.06, 5.62), (0.48 * sw, 0.02, 6.05)]
        Trunk(P, [1.16, 1.24, 1.14, 1.02, 0.50], knitm, flat=(1.0, 0.78))
        with at((0.02 * sw, 0.10, 3.20)): lathe([(1.12, -0.16), (1.25, -0.14), (1.28, 0.02), (1.22, 0.16)], knit('#2a6f7a', n1=60, n2=8, rib=True), n=48, s=3)
        n = v3(0.50 * sw, 0.0, 6.12)
        if look is None: e = dict(eyes='closed', brow=(-0.45, 0.06 + 0.06 * abs(bow)), mouth='smile' if bow < 0.6 else 'sing', gape=0.35, rot=(0.04 + 0.08 * abs(bow), 0.22 * bow + 0.04, 0.12 + 0.16 * bow))
        elif look == 'fridge': e = dict(eyes='wide', look=(0.9, -0.1), brow=(-0.1, 0.22), mouth='o', gape=0.6, rot=(0.02, -0.10, 0.52))
        else: e = dict(eyes='happy', brow=(-0.5, 0.14), mouth='laugh', gape=0.9, rot=(-0.05, 0.12, 0.34))
        collar(n + v3(0, -0.04, 0.02), 0.66, knit('#3a8a96', n1=30, n2=8, rib=True), h=0.30, rot=(0.12, 0.4 * e['rot'][1], 0))
        head(seat(n + v3(0, 0, -0.03), 1.26, e['rot'], 0.15), 1.26, SK, sk=Skull(jaw=0.14, cheek=0.08), browc='#24101a', browr=0.062, mw=0.27, nose=(0.20, 0.23, 0.18), lips='#a8483f', blush=0.45, neck=0.15, hair=lambda q: curls(q, '#33161f', hl=(47, 62, 94, 128), puff=0.12, r=0.185, n=105), **e)
        M = at.stack[-1].copy()
    with fiddle_at(0.0 if look else bow):
        cello()
        # left hand on the neck
        inv = at.stack[-1].inverted(); sh = lambda s: np.array(inv @ (M @ Vector((1.10 * s + 0.36 * sw, 0.02, 5.58))))
        z = (4.05, 2.75)[pos]
        arm(sh(1), (0.66, -0.74, z - 0.20), ldir((1.0, 0.1, -0.55)), knitm, SK, l=(1.72, 1.62), r=(0.50, 0.44, 0.36), d=(-1.0, -0.04, 0.34), palm=(0.0, 1.0, 0.0), s=0.58, curl=(0.42, 0.34, 0.38, 0.46), side=-1, cuff=knit('#2a6f7a', n1=24, n2=8, rib=True), thumb=1.0)
        # right hand on the bow
        if wave: h = v3(-4.05, -0.75, 3.25); b = unit(v3(-0.20, -0.25, 1.0))
        elif look: h = v3(-2.35, -1.35, 0.30); b = unit(v3(1, -0.03, 0.10))
        else: h = v3(lerp(-3.62, -1.02, (bow + 1) / 2), -1.12, 0.02 - 0.26 * bow); b = unit(v3(1, 0.0, 0.05 + 0.075 * bow))
        up = unit(np.cross(b, (0, 1, 0))) * -1; up = up if up[2] > 0 else -up
        stick, hair_ = wood('#7a3a24', rough=0.25, coat=0.5, axis=0), paint('#fff8ea', rough=0.8); L = 4.7
        tube([h - b * 0.42 + up * 0.14, h + b * L * 0.5 + up * 0.10, h + b * L + up * 0.18, h + b * (L + 0.10) - up * 0.02], [0.052, 0.045, 0.036, 0.03], stick, n=8); tube([h - b * 0.05 - up * 0.06, h + b * (L + 0.05) - up * 0.04], 0.028, hair_, n=6, flat=(1, 0.6)); box(h + b * 0.02 + up * 0.03, (0.34, 0.12, 0.20), gloss('#1c1218'), rot=(0, -math.atan2(b[2], b[0]), 0), bev=0.03)
        w = h + up * 0.52 - b * 0.18 + v3(0, 0.12, 0)
        arm(sh(-1), w, ldir((-0.9, 0.1, -0.7)), knitm, SK, l=(2.0, 1.95), r=(0.50, 0.44, 0.36), d=-up * 0.85 + b * 0.55 + v3(0, -0.22, 0), palm=v3(0, 0.55, 0) - b * 0.35 - up * 0.3 if not wave else -b, s=0.56, curl=(0.42, 0.50, 0.56, 0.60), side=1, cuff=knit('#2a6f7a', n1=24, n2=8, rib=True), thumb=0.7)


def act(cold=None, **k):
    wren(**k)
    if cold is None: door(0.0)
    else: door((rad(46), rad(99), rad(99), rad(99))[cold]); inside(cold)


LAYERS = {
    'wren': [dict(bow=b, pos=p) for p in (0, 1) for b in (-1, -0.34, 0.34, 1)] + [dict(look='fridge'), dict(look='happy', wave=True)],
    'fridge': [dict(cold=0), dict(cold=1), dict(cold=2), dict(cold=3)],
}
CUT = {'fridge': (113, 26, 168, 122)}
