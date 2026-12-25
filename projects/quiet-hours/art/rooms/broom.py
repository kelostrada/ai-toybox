"""Mr. Osgood is complaining, unfortunately in time."""
from props import *
from _b_bits import arm, seat

D = 35
AT = on(53, D)
SK = '#f3ac8c'
SEAT = 3.02
BX, BY = 1.95, -1.42              # the broom, from the middle of the chair
UP = v3(0, 0, 1)


def ceil(x, y):
    """How high the plaster hangs: a little lower every year, except where he knocks."""
    z = lerp(12.35, 11.30, (y + 1) / 9) - 0.16 * cos(x * 0.33) - 0.05 * sin(x * 1.7 + y)
    return z + 0.16 * math.exp(-((x + 1.6) / 1.1) ** 2 - ((y - 2.1) / 1.2) ** 2)


HIT = v3(AT[0] + BX, AT[1] + BY, 0); HIT[2] = ceil(HIT[0], HIT[1])


def build():
    shell('w-broom', 'planks', '#7a5238', skirt='#a08c50', ceil='#efe8cf', crown=False)
    sheet(lambda u, v: v3(lerp(-9.8, 9.8, u), lerp(-1.4, 8.1, v), ceil(lerp(-9.8, 9.8, u), lerp(-1.4, 8.1, v))), 70, 34, paint('#f4ecd2', rough=0.95, brush=1.6))
    years()
    bed()
    f = W(91, 43, BACK); framed(f, 2.05, 1.52, 'p-mountains', frame='#6a3e2a', fw=0.15, rot=0.13)
    corner()
    night_shelf()
    chair()
    lampbox()
    soft((0, 1.6, 11.0), (0, 3.2, 0), (12, 4.5), '#ffeccf', 360)
    soft((-1.0, -2.5, 7.0), (-1.0, 3.0, 12.0), (9, 2), '#fff0d8', 520)
    key(0.95, side=-1, fill=1.0, top=0.0)


def years():
    """What this ceiling has been through."""
    rnd = random.Random(3); dk, br = paint('#cbb98a', rough=0.95), paint('#a98f5c', rough=0.95)
    for i in range(15):
        a, r = rnd.uniform(0, TAU), rnd.uniform(0.25, 1.9); x, y = HIT[0] + cos(a) * r * 1.35, HIT[1] + sin(a) * r * 0.9 + 0.2; k = rnd.uniform(0.13, 0.24)
        ball((x, y, ceil(x, y) + 0.01), (k * 1.25, k * 1.25, 0.035), dk, n=18, m=6); ball((x, y, ceil(x, y) - 0.022), (k * 0.8, k * 0.8, 0.03), br, n=16, m=6)
    ink = clay('#6d6338', rough=0.9, sss=0)
    for P in ([(0, 0), (-0.8, 1.3), (-0.5, 2.6), (-1.3, 4.0), (-1.0, 5.75)], [(0.2, 0.3), (1.2, 1.5), (0.9, 3.0), (1.9, 4.3), (1.7, 5.75)], [(0.9, 3.0), (0.3, 4.0), (0.5, 5.0)], [(-0.8, 1.3), (-2.3, 1.8), (-3.2, 3.2)]):
        Q = spline(np.array([(HIT[0] + x, min(7.95, HIT[1] + y)) for x, y in P]), 5); tube([(x + 0.05 * sin(i * 2.3), y, ceil(x, y) - 0.012) for i, (x, y) in enumerate(Q)], [0.05, 0.035, 0.02], ink, n=6, s=1)
    # and on down the wall
    for x0, P in ((HIT[0] - 1.0, [(0, 0), (-0.25, -0.5), (0.08, -0.8), (-0.35, -1.5)]), (HIT[0] + 1.7, [(0, 0), (0.3, -0.45), (0.1, -0.9), (0.5, -1.35)])): tube([(x0 + x, 7.97, 11.25 + z) for x, z in P], [0.05, 0.04, 0.015], ink, n=6, s=2)


def bed():
    m, mx = wood('#74452e'), wood('#74452e', axis=0); y0, y1 = 3.9, 7.4; x0, x1 = 2.55, 9.4; ym = (y0 + y1) / 2
    for y in (y0 + 0.1, y1): tube([(x0, y, 0), (x0, y, 4.75)], 0.20, m, n=14); ball((x0, y, 4.95), 0.29, m, n=18, m=12)
    with at((x0, 0, 0), (0, 0, PI / 2)): slab([(y0 + 0.1, 1.2), (y1, 1.2), (y1, 4.1)] + [(ym + (y1 - ym) * cos(a), 4.1 + 0.72 * sin(a)) for a in np.linspace(0, PI, 12)][1:-1] + [(y0 + 0.1, 4.1)], 0.22, m, y=-0.11, bev=0.06)
    box(((x0 + x1) / 2, y0, 1.12), (x1 - x0, 0.22, 0.62), mx, bev=0.06); tube([(8.9, y0 + 0.1, 0), (8.9, y0 + 0.1, 1.2)], 0.18, m, n=12)
    sh = cloth('#fdf6e6', wrinkle=1.5)
    box(((x0 + x1) / 2 + 0.1, ym, 1.68), (x1 - x0 - 0.1, y1 - y0 - 0.1, 0.80), cloth('#efe4c8', '#8fa0b8', 'stripes', (13, 1), duty=0.22, wrinkle=1.2), bev=0.28)
    # two pillows; one is for the head, the other goes on top
    ball((3.75, ym - 0.1, 2.75), (1.05, 1.45, 0.55), sh, n=36, m=20, rot=(0, rad(-38), 0), warp=lambda V: np.sign(V) * np.abs(V) ** 0.72)
    # the blanket he threw off
    g = knit('#8fa35c', '#dfe0a8', n1=40, n2=5, stripe=1.3, duty=0.24)
    def f(u, v):
        x = lerp(5.6, 9.55, u) + 0.25 * sin(v * 5); y = lerp(y1 + 0.1, y0 - 0.35, v); k = max(0.0, (v - 0.88) / 0.12)
        z = 2.35 + 0.46 * math.exp(-((u - 0.10) / 0.10) ** 2) + 0.28 * abs(sin(u * 9 + v * 4)) + 0.16 * sin(v * 7 + u * 3) - 1.45 * k * k - 0.12 * u
        return v3(x, y - 0.10 * k, max(0.5, z))
    sheet(f, 60, 40, g, thick=0.16)


def bear():
    """He has an opinion about all this."""
    y0 = 3.9
    b, pale = felt('#c08a55', sheen=0.8), felt('#ecd0a0')
    with at((5.05, y0 + 0.85, 2.10), (rad(-6), 0, rad(-10)), 0.98):
        ball((0, 0, 0.62), (0.60, 0.52, 0.68), b, n=26, m=18); ball((0, -0.32, 0.58), (0.36, 0.26, 0.42), pale, n=20, m=12)
        for s in (-1, 1):
            ball((0.44 * s, -0.55, 0.20), (0.24, 0.50, 0.24), b, n=18, m=12); ball((0.46 * s, -1.02, 0.24), (0.17, 0.05, 0.17), pale, n=14, m=8)
            ball((0.42 * s, 0.0, 2.02), (0.22, 0.13, 0.22), b, n=16, m=10)
        with at((0, -0.05, 1.55)):
            ball((0, 0, 0), (0.60, 0.55, 0.54), b, n=28, m=18); ball((0, -0.44, -0.12), (0.27, 0.20, 0.20), pale, n=18, m=12); ball((0, -0.63, -0.03), (0.09, 0.06, 0.07), gloss('#2a1a1a'), n=12, m=8)
            for s in (-1, 1): tube([(0.24 * s - 0.09, -0.52, 0.10), (0.24 * s, -0.545, 0.05), (0.24 * s + 0.09, -0.52, 0.10)], 0.026, gloss('#2a1a1a'), n=6)
            tube([(-0.10, -0.58, -0.22), (0, -0.62, -0.18), (0.10, -0.58, -0.22)], 0.02, gloss('#2a1a1a'), n=6)
        for s in (-1, 1): tube([(0.48 * s, -0.10, 0.98), (0.95 * s, -0.28, 1.25), (0.66 * s, -0.16, 1.78)], [0.17, 0.17, 0.19], b, n=14)


def corner():
    """Brooms he has known."""
    st, ye = wood('#d9a05c'), paint('#e8bd6c', rough=0.95)
    for x, d, h, r, c, brk in ((13.5, 64, 4.6, 0.10, '#3f7f8a', 0.5), (19.5, 70, 6.2, -0.05, '#c8503a', -0.6), (25.5, 66, 3.6, -0.16, '#7a5a9a', 0.3)):
        q = on(x, d)
        with at(q, (rad(-6), r, 0)):
            head_of_broom(0.0, c, 0.86); tube([(0, 0, 1.6), (0, 0, h)], 0.095, st, n=10)
            # snapped
            for i in range(5): a = i * 1.26; tube([(cos(a) * 0.05, sin(a) * 0.05, h - 0.1), (cos(a) * 0.08, sin(a) * 0.08, h + 0.16 + 0.12 * (i % 3))], [0.045, 0.008], st, n=5, s=1)
            if brk > 0: tube([(0.02, 0, h + 0.02), (brk * 1.0, -0.10, h - 0.75), (brk * 1.35, -0.14, h - 1.7)], [0.075, 0.09, 0.09], st, n=8, s=1)
        ball(q + v3(0.4, -0.3, 0.10), (0.16, 0.10, 0.08), paint('#f4ecd2'), n=8, m=6)


def head_of_broom(z, c, k=1.0):
    ye, dk = yarn('#efc777', twist=1.0), paint(c, rough=0.4, coat=0.3); rnd = random.Random(7)
    with at((0, 0, z), k=k):
        box((0, 0, 1.62), (0.98, 0.50, 0.40), dk, bev=0.13); lathe([(0.0, 1.78), (0.19, 1.78), (0.15, 2.02), (0, 2.03)], dk, n=18)
        for i in range(13):
            for j in range(4): x, y = (i - 6) * 0.074, (j - 1.5) * 0.11; tube([(x, y, 1.5), (x * 1.30, y * 1.5, 0.85), (x * 1.72 + rnd.uniform(-0.03, 0.03), y * 1.9, 0.02 + rnd.uniform(0, 0.08))], [0.055, 0.052, 0.026], ye, n=5, s=2)


def night_shelf():
    x, z = shelf(12, 34, 53, '#74452e', depth=1.3); y = BACK / 10 - 0.7
    px = lambda q: W(q, 53, BACK - 7)[0]
    with at((px(18), y, z)):    # the alarm clock, in a hat
        r = gloss('#d9523f', rough=0.2)
        ball((0, 0, 0.55), (0.52, 0.30, 0.52), r, n=30, m=20); ball((0, -0.10, 0.55), (0.43, 0.23, 0.43), gloss('#fff8ea'), n=28, m=16)
        for a, l in ((2.2, 0.30), (0.6, 0.20)): tube([(0, -0.34, 0.55), (cos(a) * l, -0.335, 0.55 + sin(a) * l)], 0.03, gloss('#2a1a1a'), n=6, s=1)
        for s in (-1, 1): tube([(0.28 * s, 0, 0.18), (0.40 * s, 0, 0.0)], 0.06, r, n=8, s=1)
        lathe([(0.44, 0.82), (0.50, 0.84), (0.50, 0.98), (0.44, 1.0), (0.38, 1.22), (0.20, 1.42), (0, 1.46)], knit('#5f86b0', '#fff3df', n1=30, n2=8, stripe=0.32), n=30, s=2); ball((0, 0, 1.52), 0.14, felt('#fff3df'), n=14, m=10)
    with at((px(28), y, z)):    # cotton wool, the family size
        rnd = random.Random(2); c = paint('#5f9fc4', rough=0.6)
        box((0, 0, 0.42), (1.15, 0.8, 0.84), c, bev=0.03); box((0, -0.41, 0.42), (0.80, 0.02, 0.46), paint('#fff8ea', rough=0.8), bev=0.005); text('shh', 0.40, paint('#c8402f'), c=(0, -0.43, 0.42), depth=0.008)
        for i in range(15): ball((rnd.uniform(-0.42, 0.42), rnd.uniform(-0.25, 0.2), 0.86 + 0.24 * rnd.random()), rnd.uniform(0.15, 0.22), felt('#fffdf6'), n=10, m=8)


def chair():
    m, mx = wood('#a0663e'), wood('#a0663e', axis=0); w, d, z = 3.2, 2.5, SEAT
    with at(AT, (0, 0, rad(10))):
        for s in (-1, 1):
            tube([(s * w * 0.50, -d * 0.48, 0), (s * w * 0.44, -d * 0.43, z)], [0.14, 0.19], m, n=12); tube([(s * w * 0.50, d * 0.62, 0), (s * w * 0.44, d * 0.46, z), (s * w * 0.47, d * 0.66, z + 3.0)], [0.14, 0.19, 0.14], m, n=12); box((s * w * 0.47, 0, z * 0.42), (0.15, d * 0.9, 0.17), m)
        box((0, 0, z - 0.12), (w + 0.1, d + 0.1, 0.26), mx, bev=0.10); box((0, -d * 0.46, z * 0.40), (w * 0.90, 0.14, 0.17), mx)
        for q in (0.40, 0.68, 0.95): box((0, d * (0.46 + 0.20 * q), z + 3.0 * q), (w * 0.90, 0.13, 0.40), mx, bev=0.06)
        # telephone books, for the last few inches
        for i, (c, r) in enumerate((('#e8b84a', 0.06), ('#4f86a8', -0.10))): box((0, -0.05, z + 0.13 + i * 0.24), (2.1, 1.55, 0.22), paint(c, rough=0.7), rot=(0, 0, r), bev=0.03); box((0.03, -0.10, z + 0.13 + i * 0.24), (2.1, 1.52, 0.16), paint('#fbf2dc', rough=0.95), rot=(0, 0, r), bev=0.01)


STAND = SEAT + 0.49

# ---------- the lamp has been swinging since 1998 ----------

LP = W(128, 25, 44)


def shade_(k, vis=True):
    z = ceil(LP[0], LP[1]); L = z - LP[2]
    with at((LP[0], LP[1], z), (0, k, 0)):
        o = [tube([(0, 0, 0.05), (0, 0, -L + 0.8)], 0.035, gloss('#3a2a1a'), n=6), lathe([(1.12, -L), (1.13, -L + 0.05), (0.92, -L + 0.42), (0.27, -L + 0.80), (0.18, -L + 0.90), (0, -L + 0.91)], paint('#e9d873', rough=0.35, coat=0.3), n=44)]
        m = o[1].modifiers.new('t', 'SOLIDIFY'); m.thickness = 0.05; m.offset = -1
        if vis: o += [lathe([(1.04, -L + 0.05), (0.84, -L + 0.40), (0.24, -L + 0.75)], lampglow('#ffe08a', 1.7), n=40), ball((0, 0, -L + 0.06), 0.29, lampglow('#fff0b8', 12), n=20, m=14)]
    for q in o:
        if vis: q.visible_shadow = False
        else: q.visible_camera = False; q.visible_glossy = False


def lampbox():
    shade_(0.0, vis=False); bulb(LP + v3(0, 0, -0.35), '#ffeeb0', 300, 0.35)
    q = (LP[0], LP[1], ceil(LP[0], LP[1])); ball(q, (0.34, 0.34, 0.12), paint('#e6dcbc'), n=20, m=8)


# ---------- Mr. Osgood ----------

POSE = {
    #  hips above the books, top of the stick, lean, head (nod, tilt, turn), face, feet
    'up': dict(hz=1.62, zt=-0.62, lean=0.10, rot=(-0.24, -0.05, 0.22), eyes='open', look=(0.25, 0.95), brow=(0.85, 0.02), mouth='frown', gape=0.5),
    'half': dict(hz=1.36, zt=-1.35, lean=0.0, rot=(-0.16, -0.10, 0.20), eyes='open', look=(0.25, 0.95), brow=(0.95, 0.0), mouth='flat', gape=0.5),
    'down': dict(hz=0.98, zt=-2.30, lean=-0.22, rot=(-0.02, -0.16, 0.16), eyes='flat', look=(0.0, 0.0), brow=(1.1, -0.06), mouth=None, gape=0.5, puff=1),
    'hit': dict(hz=2.05, zt=0.02, lean=0.30, rot=(-0.34, 0.06, 0.22), eyes='cross', look=(0.25, 0.95), brow=(1.1, 0.04), mouth='o', gape=1.7, toe=1),
    'shout': dict(hz=1.74, zt=-0.42, lean=0.16, rot=(-0.28, -0.12, 0.12), eyes='open', look=(0.2, 0.95), brow=(1.0, 0.06), mouth='o', gape=1.25, fist=1),
    'listen': dict(hz=1.60, zt=-1.75, lean=-0.30, rot=(-0.06, -0.36, 0.10), eyes='open', look=(-0.55, 0.9), brow=(-0.2, 0.20), mouth='flat', gape=0.4, ear=1),
    'white': dict(hz=1.55, zt=-2.65, lean=0.0, rot=(0.0, 0.0, 0.0), eyes='flat', look=(0, 0), brow=(-0.2, 0.04), mouth='flat', gape=0.4, white=1, leg_=0),
    'blink': dict(hz=1.60, zt=-2.60, lean=0.0, rot=(-0.02, 0.0, 0.0), eyes='wide', look=(0, 0), brow=(-0.5, 0.20), mouth='o', gape=0.15, white=1, leg_=1),
    'look': dict(hz=1.60, zt=-2.60, lean=0.10, rot=(-0.24, 0.12, 0.42), eyes='wide', look=(0.55, 0.9), brow=(-0.6, 0.22), mouth='o', gape=0.8, white=1, leg_=2),
}


def osgood(pose='up'):
    q = POSE[pose]; w = q.get('white')
    top = cloth('#f6f8f8', '#6f97c4', 'hoops', (2.3, 1), duty=0.34, wrinkle=1.1) if not w else cloth('#f6f1e4', '#cddae6', 'hoops', (2.3, 1), duty=0.34, wrinkle=1.4); tr = cloth('#dfe8f0', wrinkle=1.2); red = felt('#d9503a', sheen=0.7); sk = SK if not w else '#efe6da'
    with at(AT + v3(0, 0, STAND)):
        hz, ln = q['hz'], q['lean']; t = q.get('toe', 0); hop = 0.0
        for s in (-1, 1): leg((0.52 * s, 0.0, hz), (0.66 * s, -0.10, 0.26 + 0.34 * t), (1.1 * s, -0.75, 0.1), tr, red, l=(1.0, 0.95), r=(0.66, 0.58, 0.46), toe=(0.42 * s, -1, -0.75 * t), sole=paint('#6a3a2a'), s=0.86, up=(0, -0.62 * t, 1), short=0.02); ball(v3(0.66 * s + 0.30 * s, -0.86, 0.42 - 0.24 * t), 0.15, felt('#fff3df'), n=14, m=10)
        P = [(0, 0.06, hz - 0.05), (0.10 * ln, -0.06, hz + 0.62), (0.45 * ln, 0.0, hz + 1.36), (0.85 * ln, 0.04, hz + 1.98), (1.0 * ln, 0.0, hz + 2.28)]
        T = Trunk(P, [1.10, 1.46, 1.30, 1.04, 0.52], top, flat=(1.0, 0.90)); n = v3(*P[4])
        for i in range(3): T.button(0, 0.30 + 0.20 * i, 0.085, gloss('#e8604a' if not w else '#eeb0a0'), up=0.03)
        with at((0.03 * ln, 0.03, hz + 0.08)): lathe([(1.13, -0.20), (1.23, -0.18), (1.25, 0.05), (1.18, 0.16)], tr, n=44, s=2)
        collar(n + v3(0, -0.02, 0.02), 0.54, felt('#6f97c4') if not w else top, h=0.13, rot=(0.10, 0, 0))
        hc = n + v3(0.10 * ln, -0.20, 1.14); hc[0] = lerp(hc[0], seat(n, 1.24, q['rot'], 0.12)[0], 0.75); hair_ = '#8f8a80' if not w else '#f1ede4'

        def more(k):
            moustache(k, hair_, w=0.46, drop=0.16, z=-0.25, r=0.105, n=5)
            for s in (-1, 1): ball((0.99 * s, -0.02, -0.02), (0.15, 0.17, 0.19), felt('#fffdf6'), n=14, m=10); ball((1.08 * s, -0.08, 0.07), 0.11, felt('#fffdf6'), n=10, m=8)
            if q.get('puff'):
                for s in (-1, 1): ball(k.on(0.52 * s, -0.40, -0.12), (0.32, 0.27, 0.30), clay(mix(sk, '#e0433a', 0.35), scale=0.9), n=24, m=16)
            if w:   # what came down
                for s in (-1, 1): c = k.on(0.33 * s, 0.08, 0.10); ring([c + v3(cos(t) * 0.255, 0.05 * abs(cos(t)), sin(t) * 0.265) for t in np.linspace(0, TAU, 22, endpoint=False)], 0.052, clay(mix(SK, '#e0433a', 0.18), scale=0.9), n=8, s=2)
                r = random.Random(5); pl = paint('#fbf7ec', rough=1.0, brush=2.0)
                ball((0.02, 0.05, 0.88), (0.70, 0.66, 0.24), pl, n=26, m=12, warp=lambda V: V * (1 + 0.10 * np.sin(V[:, :1] * 9) * np.cos(V[:, 1:2] * 7)))
                for i in range(7): a = r.uniform(0, TAU); b = r.uniform(0.1, 0.55); box((cos(a) * b, sin(a) * b, 1.08 + 0.10 * (i % 3)), (r.uniform(0.2, 0.42), r.uniform(0.2, 0.36), 0.14), pl, bev=0.03, rot=(r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.5), a))
        head(hc, 1.24, sk, rot=q['rot'], sk=Skull(jaw=0.06, cheek=0.13, long=0.97), eyes=q['eyes'], look=q['look'], size=0.235, gap=0.33, ez=0.08, brow=q['brow'], browc=('#6d685c' if not w else '#f1ede4'), browr=0.105, mouth=q['mouth'], gape=q['gape'], mw=0.22, mz=-0.60, nose=(0.25, 0.28, 0.23), nz=-0.08,
             nosec=(None if not w else '#e8604a'), blush=0.85 if not w else 0.0, neck=0.12, hair=lambda k: tufts(k, hair_, r=0.34, n=10), extra=more)
        # both hands on the stick
        zt = HIT[2] - AT[2] - STAND + q['zt']; L = 8.2; b = v3(BX, BY, zt) if not w else v3(-2.15, -0.75, zt)
        with at(b - v3(0, 0, L)): tube([(0, 0, 1.9), (0, 0, L - 0.05)], 0.115, wood('#d99c52'), n=12); head_of_broom(0.0, '#d9503a', 1.08)
        sh = [v3(*P[3]) + v3(1.02 * s, 0, -0.10) for s in (-1, 1)]; kw = dict(r=(0.52, 0.46, 0.38), s=0.60, cuff=top); g1, g2 = zt - 3.75, zt - 5.45
        if w:
            arm(sh[0], b + v3(0.42, 0.0, hz + 0.95 - zt), (-0.6, 0.3, -1), top, sk, d=(-1, -0.25, 0.1), palm=(0.1, -1, 0), curl=0.95, side=1, thumb=0.8, l=(1.5, 1.4), **kw)
            up_ = {'white': 0.0, 'blink': 0.5, 'look': 1.0}[pose]; arm(sh[1], (1.75 + 0.3 * up_, -0.55, hz + 0.55 + 1.2 * up_), (1, 0.3, -0.4), top, sk, d=(0.75, -0.55, -0.35 + 0.9 * up_), palm=(0.1, -0.5, 0.9), curl=0.15, side=-1, thumb=0.1, l=(1.5, 1.4), **kw)
        else:
            if q.get('fist'): arm(sh[0], (-1.95, -0.75, hz + 3.10), (-1, 0, -0.6), top, sk, d=(0.15, -0.15, 1), palm=(0.15, -1, 0), curl=1.0, side=1, thumb=1.0, l=(1.6, 1.5), **kw)
            elif q.get('ear'): arm(sh[0], hc + v3(-1.62, -0.35, -0.55), (-1, 0.1, -0.7), top, sk, d=(0.42, 0.15, 1), palm=(1, -0.25, -0.2), curl=0.30, side=1, thumb=0.2, l=(1.6, 1.5), **kw)
            else: arm(sh[0], b + v3(-0.42, -0.12, g2 - zt), (-0.35, -1, -0.65), top, sk, d=(1, 0.10, 0.10), palm=(0.05, 1, 0), curl=0.95, side=1, thumb=0.9, l=(2.05, 1.95), **kw)
            arm(sh[1], b + v3(0.38, 0.10, g1 - zt), (0.95, -0.1, -0.75), top, sk, d=(-1, -0.12, 0.10), palm=(0, 1, 0), curl=0.95, side=-1, thumb=0.9, l=(1.5, 1.4), **kw)
    if w: disaster(q['leg_'])


def disaster(k):
    """The ceiling, the dust, and a tap dancer as far as the knee."""
    pl, dk = paint('#fbf7ec', rough=1.0, brush=2.0), clay('#3a2418', rough=0.9, sss=0); r = random.Random(9); x, y = HIT[0] + 0.55, HIT[1] + 0.35
    n = 26; A = np.linspace(0, TAU, n, endpoint=False); R = [1.25 + 0.28 * sin(3 * a + 1) + 0.16 * sin(7 * a) for a in A]
    c = v3(x, y, ceil(x, y)); ed = [v3(x + cos(a) * q * 1.15, y + sin(a) * q * 0.85, 0) for a, q in zip(A, R)]
    for e in ed: e[2] = ceil(e[0], e[1]) - 0.035
    sheet(lambda u, v: lerp(c + v3(0, 0, -0.05), ed[int(round(u * n)) % n], v), n + 1, 4, dk); ring(ed, 0.13, pl, n=8, s=2)
    for i in range(3): box((x, y - 0.55 + 0.5 * i, c[2] - 0.05), (2.5, 0.16, 0.06), wood('#b98a52', axis=0), bev=0.01)
    # it is Lou, from upstairs
    sw = (-0.16, 0.14, 0.42)[k]; kn = v3(x + 0.25 + 0.3 * sw, y - 0.25, c[2] - 1.35); an = kn + v3(sin(sw) * 1.8, -0.10, -cos(sw) * 1.85); tr, toe = cloth('#7a63ac', wrinkle=0.9), v3(0.62, -0.75, (-0.35, 0.10, 0.55)[k]); up = unit(kn - an)
    tube([(x + 0.1, y, c[2] + 0.3), kn, lerp(kn, an, 0.5), an + up * 0.28], [0.66, 0.60, 0.52, 0.48], tr, n=24, caps=(0, 0.2)); tube([an + up * 0.35, an], 0.30, knit('#ffcf3f', '#e8503c', n1=20, n2=7, stripe=0.4), n=16)
    shoe(an, toe, gloss('#2a1a30', rough=0.10, coat=1.0), metal('#e8e0d0', rough=0.2), 1.2, up=up)
    with at(m=basis(an, up, toe)), at(k=1.2):
        def wv(V):
            V = V.copy(); yy = np.clip(V[:, 1], -0.62, 0.12); f = np.clip((yy + 1) / 2, 0, 1); V[:, 1] = yy; V[:, 0] *= 0.82 + 0.26 * np.sin(np.clip(f * 1.15, 0, 1) * PI) ** 0.8; tp = V[:, 2] > 0; V[tp, 2] *= (1.35 - 0.75 * f[tp]); V[:, 2] = np.maximum(V[:, 2], -0.40); return V
        ball((0, 0.42, 0.025), (0.415, 0.86, 0.415), gloss('#fff8ea', rough=0.2), n=34, m=40, warp=wv)
    # rubble on the shoulders, the chair and the floor
    for i in range(34):
        a, b = r.uniform(0, TAU), r.uniform(0.2, 2.5); s = r.uniform(0.16, 0.46) * (1.2 - 0.25 * b); p = AT + v3(cos(a) * b * 1.15, sin(a) * b * 0.8 - 0.9, 0.05 + 0.10 * s); box(p, (s * 1.3, s, s * 0.45), pl, bev=0.03, rot=(r.uniform(-0.4, 0.4), r.uniform(-0.4, 0.4), a))
    for dx, dy, q in ((0.0, -1.7, 1.0), (1.5, -1.0, 0.8), (-1.5, -1.1, 0.7)): ball(AT + v3(dx, dy, 0.0), (1.1 * q, 0.8 * q, 0.30 * q), pl, n=26, m=12, warp=lambda V: V * (1 + 0.10 * np.sin(V[:, :1] * 8) * np.cos(V[:, 1:2] * 6)))


# ---------- while he is downstairs, letting somebody in ----------

SOLO = {
    #  where the bristles stand (from the middle of the chair), where the stick points, how it bows, bristles: wide, high
    'stand': dict(foot=(0.62, -0.42, STAND), to=(0.02, -0.06, 1), bow=-0.10, k=(1.0, 1.0)),
    'squat': dict(foot=(0.62, -0.42, STAND), to=(-0.16, -0.06, 1), bow=-0.95, k=(1.42, 0.62)),
    'hit': dict(foot=None, to=None, bow=0.12, k=(0.80, 1.16)),
    'land': dict(foot=(0.62, -0.42, STAND), to=(0.17, -0.10, 1), bow=0.42, k=(1.22, 0.80)),
    'lean': dict(foot=(2.75, -1.05, 0.0), to=(-0.185, 0.225, 1), bow=0.0, k=(1.04, 0.96)),
}


def solo(kind):
    """The broom knows what to do, with or without him."""
    q = SOLO[kind]; L = 7.3; foot0 = AT + v3(0.62, -0.42, STAND)
    if q['foot'] is None: z = unit(HIT - foot0); foot = HIT - z * (L + 0.03)
    else: foot = AT + v3(*q['foot']); z = unit(q['to'])
    kx, kz = q['k']; b = q['bow']; h = 1.62 * kz * 1.08
    with at(m=basis(foot, z)):
        with at(k=(kx, lerp(1, kx, 0.6), kz)): head_of_broom(0.0, '#d9503a', 1.08)
        tube([(0, 0, h + 0.2), (b * 0.62, 0, lerp(h, L, 0.33)), (b * 0.70, 0, lerp(h, L, 0.62)), (0, 0, L - 0.05)], 0.115, wood('#d99c52'), n=12)


def act(pose='up', lamp=0.0, home=True, sign='broom-hush', alone=None):
    if alone: solo(alone)
    else: osgood(pose)
    if home: bear()
    f = W(141, 47, BACK); framed(f, 3.1, 2.2, sign, frame='#b9853f', fw=0.16, rot=-0.03)
    shade_(lamp)


LAYERS = {
    'man': [dict(pose=p) for p in ('half', 'down', 'hit', 'shout', 'listen', 'white', 'blink', 'look')] + [dict(alone=p) for p in ('stand', 'squat', 'hit', 'land', 'lean')],
    'lamp': [dict(lamp=-0.20), dict(lamp=0.20)],
    # he has gone to the door, and he never goes anywhere without the bear
    'bear': [dict(home=False)],
    'sign': [dict(sign='broom-back-en'), dict(sign='broom-back-pl')],
}
CUT = {'lamp': (106, 0, 151, 34), 'man': (0, 0, 102, 122), 'bear': (106, 62, 152, 112), 'sign': (122, 34, 162, 61)}
