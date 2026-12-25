"""Stretch Johansson. The bass got the flat. He sleeps around it."""
import kit
from props import *


# words, painted beforehand: Blender fills in the hole of this font's A
WORDS = {'bass-word-bass': (2.290, 1.240), 'bass-word-aged': (2.925, 1.240)}
def word(name, size, c=(0, 0, 0), rot=(0, 0, 0)):
    w, h = WORDS[name]; card(c, w * size, h * size, image(name, alpha=True, rough=0.7, bump=0.05), rot=rot)

D, CX = 41, 72
BX, BY = 1.72, 2.25                      # where the bass stands
TEAL, CREAM, SK, HAIR, BEARD = '#2b8f96', '#fff4e2', '#efbd97', '#f0c96f', '#e3b352'

# half a double bass, from the neck down to the button
HALF = np.array([(0.30, 6.34), (0.62, 6.18), (1.08, 5.84), (1.44, 5.30), (1.48, 4.78), (1.34, 4.40), (1.17, 3.92), (1.20, 3.42), (1.42, 3.04), (1.80, 2.72), (2.08, 2.20), (2.16, 1.60), (2.02, 0.95), (1.62, 0.42), (0.95, 0.10), (0.0, 0.0)])
wide = lambda z: float(np.interp(z, HALF[::-1, 1], HALF[::-1, 0]))
belly = lambda x, z: -0.72 - 0.26 * (1 - min(1, abs(x) / max(0.2, wide(z))) ** 2) * max(0.0, sin(PI * clamp((z + 0.1) / 6.5))) ** 0.6
KB, UP = 0.94, 9.65                     # how big the bass is, and where its nut is
STR = [(-0.165 + i * 0.11) for i in range(4)]


def outline(k=1.0, z0=0.0):
    p = spline(HALF, 4) * k; q = p[::-1] * (-1, 1); return np.r_[p, q[1:-1]] + (0, z0)


def bass(broken=False, hat=False):
    dk, side = gloss('#241018', rough=0.22), wood('#8a4022', rough=0.25, coat=0.5); br = metal('#e6b650', rough=0.2)
    with at((0, 0, 0.55), k=KB):
        slab(outline(), 1.45, side, bev=0.16, y=-0.72)
        top = wood('#d98238', dark='#a8541f', rough=0.22, coat=0.7, grain=0.8)
        sheet(lambda u, v: (lambda z, x: v3(x, belly(x, z), z))(lerp(0.13, 6.2, v), (2 * u - 1) * 0.92 * wide(lerp(0.13, 6.2, v))), 25, 44, top, thick=0.05)
        ring([v3(x * 0.925, belly(x * 0.92, z) - 0.02, lerp(3.16, z, 0.965)) for x, z in outline()[::3]], 0.03, dk, n=6, s=2)
        for s in (-1, 1):
            f = [(0.62, 3.95), (0.52, 3.72), (0.70, 3.30), (0.86, 2.90), (0.70, 2.64)]
            tube([(x * s, belly(x * s, z) - 0.02, z) for x, z in f], [0.045, 0.06, 0.065, 0.06, 0.045], dk, n=8, s=5)
            for x, z in (f[0], f[-1]): ball((x * s, belly(x * s, z) - 0.02, z), (0.095, 0.04, 0.095), dk, n=14, m=8)
        # tailpiece, bridge, fingerboard, neck
        slab([(-0.15, 0.55), (0.15, 0.55), (0.30, 2.0), (0.24, 2.15), (-0.24, 2.15), (-0.30, 2.0)], 0.10, dk, bev=0.03, y=-1.18)
        slab([(-0.52, 2.72), (-0.30, 2.72), (-0.22, 2.92), (0.22, 2.92), (0.30, 2.72), (0.52, 2.72), (0.40, 3.14), (0.30, 3.40), (-0.30, 3.40), (-0.40, 3.14)], 0.12, wood('#f2d8a8', axis=0), bev=0.03, y=-1.30)
        F = [[v3(x * w, y, z) for x, y in ((-1, -1.24 + 0.16 * q), (-0.5, -1.31 + 0.16 * q), (0.5, -1.31 + 0.16 * q), (1, -1.24 + 0.16 * q), (1, -1.10 + 0.16 * q), (-1, -1.10 + 0.16 * q))] for z, w, q in ((4.05, 0.31, 0), (6.6, 0.27, 0.5), (UP, 0.21, 1))]
        loft(F, dk, smooth=False)
        tube([(0, -0.62, 6.0), (0, -0.80, 6.6), (0, -0.88, 8.4), (0, -0.90, UP + 0.05)], [0.42, 0.30, 0.25, 0.24], side, n=16, flat=(0.9, 1.0), side=(1, 0, 0))
        # pegbox and scroll
        box((0, -0.86, UP + 0.37), (0.44, 0.44, 0.80), side, bev=0.09); box((0, -1.09, UP + 0.37), (0.24, 0.05, 0.66), dk, bev=0.02)
        t = np.linspace(0, 2.6 * PI, 26); tube(np.stack([0 * t, -0.98 + np.cos(t + 2.5) * (0.33 - 0.030 * t), UP + 0.93 + np.sin(t + 2.5) * (0.33 - 0.030 * t)], 1), np.linspace(0.17, 0.09, 26), side, n=12, s=1, flat=(1.7, 1.0), side=(1, 0, 0))
        for s in (-1, 1):
            for z in (UP + 0.20, UP + 0.57):
                tube([(0.2 * s, -0.86, z), (0.62 * s, -0.86, z + 0.03)], 0.045, br, n=8); ball((0.74 * s, -0.86, z + 0.04), (0.17, 0.07, 0.13), br, n=18, m=12)
        g = lampglow('#fff0d0', 0.55)
        for i, x in enumerate(STR):
            if broken and i == 3: continue
            tube([(x * 1.05, -1.20, 2.1), (x * 1.45, -1.36, 3.42), (x * 0.9, -1.17, UP + 0.03)], 0.022, g, n=6, s=1)
        if broken:   # boing
            t = np.linspace(0, 1, 90); a = t * TAU * 7
            tube(np.stack([0.24 + t * 1.75 + np.cos(a) * 0.20 * (0.5 + t), -1.45 - 0.9 * t + np.sin(a) * 0.20 * (0.5 + t), 3.45 + 3.1 * t - 1.6 * t * t], 1), 0.034, lampglow('#fff0d0', 0.7), n=7, s=1)
            tube([(0.15, -1.20, UP), (0.75, -1.5, UP - 0.15), (0.55, -1.7, UP - 0.85), (1.05, -1.8, UP - 1.35)], 0.026, g, n=6, s=6)
        if hat:
            with at((0, -0.90, UP + 0.72), (0.05, 0.12, 0), 0.80): beanie(None, '#b84a74', trim='#7a3450', pom='#ffe9c2')
    tube([(0, 0, 0.6), (0, 0, 0.05)], [0.10, 0.05], metal('#d8d2c8'), n=10)


def pillow(c, s, mat, rot=(0, 0, 0)):
    def w(V):
        x, y, z = V.T; k = 1 + 0.32 * np.abs(x * y) * (1 - np.abs(z)); return np.stack([np.sign(x) * np.abs(x) ** 0.72 * k, np.sign(y) * np.abs(y) ** 0.72 * k, z], 1)
    return ball(c, s, mat, n=48, m=26, rot=rot, warp=w)


def bed():
    """It goes round."""
    o, rx, ry = v3(0.75, 2.05, 0), 7.05, 3.72
    at_ = lambda a, z=0.0, out=0.0: o + v3(cos(a) * (rx + out), sin(a) * (ry + out), z)
    A0, A1 = rad(200), rad(-20); A = np.linspace(A0, A1, 46)
    tick = cloth('#fff6e6', '#7fa3d8', 'stripes', (17, 1), duty=0.25, wrinkle=0.8)
    tube([at_(a, 0.47) for a in A], 1.0, tick, n=40, s=2, flat=(0.45, 1.16), side=(0, 0, 1), caps=(0.12, 0.12))
    for g in (-1.14, 1.14): tube([at_(a, 0.47, g) for a in A], 0.05, felt('#e58a6a'), n=8, s=2)
    def over(k0, k1, lift, hem, mat, th=0.07, wave=0.10, nv=20):
        def f(u, v):
            a = lerp(lerp(A0, A1, k0), lerp(A0, A1, k1), u); q = lerp(-1, 1, v); L = lerp(k0, k1, u) * 19
            fold = 0.05 * sin(L * 2.3) + 0.04 * sin(L * 5.1 + 1)
            if q < -0.5: return at_(a, lerp(hem + wave * sin(L * 1.7) + 0.5 * wave * sin(L * 4.3), 0.86 + lift, ease((q + 1) / 0.5)), -1.26 - fold * (1 - ease((q + 1) / 0.5)) - lift * 0.5 + 0.16 * ease((q + 1) / 0.5))
            return at_(a, 0.86 + lift + 0.16 * cos(q * 1.2) + 0.5 * fold, lerp(-1.10, 1.25, (q + 0.5) / 1.5))
        return sheet(f, 150, nv, mat, thick=th)
    over(0.12, 0.93, 0.02, 0.40, cloth('#ffffff', wrinkle=1.4), wave=0.03)
    over(0.215, 0.92, 0.07, 0.24, knit('#64a6e0', '#fff4dc', n1=120, n2=15, stripe=0.27, duty=0.16))
    over(0.185, 0.235, 0.11, 0.24, knit('#fff0d0', n1=8, n2=15), th=0.10)
    pillow(at_(rad(188), 1.24), (1.25, 0.86, 0.40), cloth('#fffaf2', wrinkle=1.6), rot=(0.20, 0.05, 0.62))
    # the other pillow
    with at(at_(rad(-7), 1.30), (0.95, 0.0, -0.18)):
        pillow((0, 0, 0), (1.22, 0.80, 0.34), cloth('#f7b8c4', wrinkle=1.6)); word('bass-word-bass', 0.62, (0, -0.02, 0.365), rot=(-PI / 2, 0, 0))


def walls():
    c = W(21, 58, BACK); framed(c, 2.25, 3.0, 'p-gig', '#24507a', fw=0.14, mat='paint', rot=-0.03)
    # the bass, aged two
    c = W(45.5, 37, BACK)
    with at((c[0], BACK / 10 - 0.1, c[2]), (rad(-2), 0.05, 0)):
        m = wood('#c99a4a', axis=0)
        for s in (-1, 1): box((0, -0.06, s * 1.02), (1.92, 0.18, 0.18), m, bev=0.05); box((s * 0.87, -0.06, 0), (0.18, 0.18, 1.9), m, bev=0.05)
        card((0, 0, 0), 1.7, 2.0, paint('#cfe8ea', rough=0.9))
        with at((-0.05, -0.02, -0.58), (0, 0.13, 0), 0.145):
            slab(outline(), 0.4, wood('#d98238', rough=0.3), bev=0.1, y=-0.4); box((0, -0.5, 7.4), (0.42, 0.2, 3.6), gloss('#241018')); ball((0, -0.4, 9.4), (0.5, 0.3, 0.5), wood('#8a4022'))
            for s in (-1, 1): ball((0.55 * s, -0.55, 6.6), (0.62, 0.25, 0.42), felt('#f07f9a'), n=14, m=10)
            ball((0, -0.6, 6.6), 0.26, felt('#d9506f'), n=12, m=8); box((0, -0.45, 2.7), (0.9, 0.12, 0.5), paint('#ffe9c2'))
        word('bass-word-aged', 0.32, (0.0, -0.03, -0.79))
    # three hangers, one jumper each. He is wearing the third
    a, b = W(119, 27, BACK), W(161, 27, BACK); z = a[2]; y = BACK / 10; wd = wood('#9a5a34', axis=0)
    box(((a[0] + b[0]) / 2, y - 0.08, z), (b[0] - a[0], 0.14, 0.42), wd, bev=0.05)
    J = [(0.0, 0.05), (0.42, 0.12), (0.62, 0.02), (1.02, -0.18), (1.42, -1.9), (1.50, -2.45), (1.08, -2.52), (0.86, -1.35), (0.84, -2.85), (0.80, -3.02), (0, -3.05)]
    J = J + [(-x, q) for x, q in J[::-1]][1:-1]
    for i, px in enumerate((126.5, 140.5, 154)):
        p = W(px, 27, BACK); q = v3(p[0], y - 0.32, z - 0.02)
        tube([q + v3(0, 0.25, 0), q + v3(0, 0, 0.02), q + v3(0, -0.06, 0.14)], 0.065, wd, n=10)
        t = np.linspace(-0.6, PI * 1.05, 11); tube([*[q + v3(np.cos(k) * 0.13, 0, 0.06 + np.sin(k) * 0.13) for k in t[::-1]], q + v3(0, 0, -0.35)], 0.03, metal('#d8d2c8'), n=6, s=2)
        tube([q + v3(-0.88, 0, -0.68), q + v3(0, 0, -0.34), q + v3(0.88, 0, -0.68)], 0.06, wood('#e0b070', axis=0), n=8, s=3)
        if i != 1:
            with at(q + v3(0, 0.06, -0.42), (0, 0.03 * (i - 1), 0)): slab(np.array(J) * (0.86, 0.92), 0.22, knit(TEAL, CREAM, n1=26, n2=17, stripe=0.235, duty=0.32), bev=0.08, y=-0.1)


def build():
    kit.FONTS.clear()       # the kit forgets to, when several rooms are drawn in one go
    shell('bass-wall', 'planks', '#6f6590', skirt='#fbdcb4', ceil='#f7e4c8', rep=(1.45, 1.1))
    pendant(38, 13, 47, '#fff0cf', r=1.1, power=300)
    walls(); bed()
    # shoes for tomorrow, the same as today, and an alarm clock that has been told about the bass
    with at(on(12.5, 62)):
        for i, (c, h, w) in enumerate((('#c8503a', 0.34, 1.7), ('#f2c14a', 0.26, 1.5), ('#2f7f86', 0.40, 1.6))): box((0.05 * (i % 2), 0, 0.17 + sum((0.34, 0.26, 0.40)[:i]) + (h - 0.34) / 2), (w, 1.2, h), paint(c), bev=0.05, rot=(0, 0, 0.12 * (i - 1)))
        with at((0.02, -0.2, 1.62), (0, 0, 0.12)):
            r = gloss('#d2452f', rough=0.2)
            with at((0, 0, 0), (PI / 2, 0, 0)): lathe([(0, -0.2), (0.5, -0.2), (0.58, -0.1), (0.58, 0.12), (0.50, 0.16)], r, n=30); lathe([(0, 0.14), (0.50, 0.14)], gloss('#fffaf0', rough=0.3), n=30)
            for a, l in ((-0.55, 0.26), (0.9, 0.36)): box((sin(a) * l / 2, -0.17, cos(a) * l / 2), (0.05, 0.02, l), gloss('#241418'), rot=(0, a, 0), bev=0.01)
            for s in (-1, 1): ball((0.36 * s, 0, 0.55), (0.20, 0.17, 0.17), metal('#e6b650'), n=16, m=10); tube([(0.3 * s, 0, -0.48), (0.42 * s, 0, -0.64)], 0.06, metal('#e6b650'), n=8)
    key(0.95, side=-1, fill=1.5)


def robin(sing=False, look=0.0):
    b, r, w = felt('#9a7450'), felt('#f0562a', fuzz=1.3), felt('#fff6ea')
    with at((0, 0, 0), (0, 0, look)):
        ball((0, 0, 0.36), (0.42, 0.46, 0.40), b, n=26, m=18); ball((0, -0.12, 0.40), (0.37, 0.40, 0.36), r, n=26, m=18); ball((0, -0.10, 0.18), (0.35, 0.36, 0.22), w, n=22, m=14)
        for s in (-1, 1):
            ball((0.155 * s, -0.44, 0.55), 0.062, gloss('#140c12', rough=0.05, coat=1.0), n=14, m=10); ball((0.14 * s, -0.50, 0.575), 0.018, lampglow('#ffffff', 2.2), n=6, m=5)
            if sing: tube([(0.34 * s, 0.05, 0.40), (0.72 * s, -0.04, 0.62), (1.08 * s, 0.02, 0.70)], [0.16, 0.22, 0.05], b, n=12, flat=(1.25, 0.40), side=(0, 0.35, 1))
            else: ball((0.39 * s, 0.08, 0.34), (0.09, 0.30, 0.20), felt('#7f5c3c'), n=16, m=10, rot=(0.35, 0, 0))
        y = gloss('#ffc23a', rough=0.3)
        if sing: tube([(0, -0.48, 0.50), (0, -0.70, 0.62)], [0.075, 0.012], y, n=10); tube([(0, -0.48, 0.44), (0, -0.66, 0.36)], [0.06, 0.012], y, n=10)
        else: tube([(0, -0.48, 0.47), (0, -0.70, 0.43)], [0.085, 0.012], y, n=10)
        tube([(0, 0.38, 0.36), (0, 0.72, 0.58)], [0.10, 0.07], b, n=10, flat=(1.6, 0.5), side=(1, 0, 0))


def nest(q, **k):
    rnd = random.Random(8)
    with at((0, 0.02, 1.02)):
        for i in range(17):
            t = np.linspace(0, TAU, 15) + rnd.uniform(0, 6); R = 0.52 + rnd.uniform(-0.05, 0.10); z = rnd.uniform(-0.04, 0.26)
            tube(np.stack([np.cos(t) * R, np.sin(t) * R, z + 0.07 * np.sin(t * 2 + i)], 1), 0.05, yarn(rnd.choice(('#8a5f38', '#a87a48', '#6f4a2c'))), n=6, s=1)
        for i in range(9): a = rnd.uniform(0, TAU); tube([(cos(a) * 0.5, sin(a) * 0.5, 0.1), (cos(a + 0.4) * 0.88, sin(a + 0.4) * 0.88, rnd.uniform(0.0, 0.36))], [0.035, 0.02], yarn('#a87a48'), n=5)
        with at((0, 0, 0.12), k=1.12): robin(**k)


def act(pos=0.45, pluck=0.0, sway=0.0, nod=0.08, tilt=0.10, turn=0.22, eyes='closed', look=(0, 0), brow=(-0.1, 0.02), mouth='smile', gape=0.5, hat='on', bird=None, hands='play', broken=False, lift=0.0):
    knitted = knit(TEAL, CREAM, n1=34, n2=6.5, stripe=0.74, duty=0.32); tr = cloth('#51457a', wrinkle=1.3); red = gloss('#d9402f', rough=0.3, coat=0.3)
    lean = 0.035 * sway
    with at((BX, BY, 0), (0, 0.045 + lean, 0)): bass(broken, hat == 'scroll'); B = at.stack[-1].copy()
    on_bass = lambda x, z, y=-1.2: np.array(B @ Vector((x * KB, y * KB, z * KB + 0.55)))
    o = on(CX, D)
    with at(o):
        inv = lambda p: np.array(at.stack[-1].inverted() @ Vector([float(q) for q in p]))
        S_ = 0.34 * sway; h = lift
        for s in (-1, 1): leg((0.45 * s + 0.35 * S_, 0.0, 4.35 + h), (0.98 * s, -0.55 - 0.25 * s, 0.42), (0.7 * s, -1, 0.2), tr, red, l=(2.05, 2.05), r=(0.52, 0.47, 0.42), toe=(0.45 * s, -1, 0), sole=paint('#fff6e6'), s=0.98, sock=knit('#f2c14a', n1=18))
        T = Trunk([(0.33 * S_, 0.02, 3.98 + h), (0.45 * S_, 0, 5.0 + h), (0.7 * S_, 0, 6.1 + h), (0.95 * S_, 0.02, 7.0 + h), (1.05 * S_, 0.02, 7.38 + h)], [1.09, 1.04, 1.02, 0.96, 0.46], knitted, flat=(1.0, 0.74), caps=(0.25, 1))
        T.patch(-180, 180, 0.0, 0.085, knit('#1f6f78', n1=34, rib=True), up=0.035, thick=0.08, nu=48, nv=6)
        collar((1.08 * S_, -0.02, 7.45 + h), 0.50, knit('#1f6f78', n1=26, rib=True), rot=(0.08, 0, 0), h=0.20)
        hc = v3(1.30 * S_ + 0.06, -0.18, 8.72 + h - 0.12 * nod)
        def top(q):
            comb(q, HAIR, hl=(47, 58, 96, 130), crown=(0.0, 0.2, 1), n=58, r=0.088, lift=0.0 if hat == 'on' else 0.07, rough=0.0 if hat == 'on' else 0.03, long=1.45, free=60, flick=0.16, wave=0.02); beard(q, BEARD, length=0.42, n=34, top=113, spread=90); moustache(q, BEARD, w=0.36, drop=0.03, z=-0.26, r=0.07, curl=0.05)
        def over(q):
            if hat == 'on':
                with at((0, 0, -0.02), k=1.10): beanie(q, '#b84a74', trim='#7a3450', pom='#ffe9c2')
            if bird is not None: nest(q, **bird)
            talk(q, mouth, gape)
        head(hc, 1.18, SK, rot=(nod, tilt, turn), sk=Skull(jaw=0.16, long=1.06), eyes=eyes, look=look, iris='#4f8fc0', brow=brow, browc='#c8963c', browr=0.07, mouth=None, nose=(0.19, 0.25, 0.20), blush=0.55, neck=0.45, hair=top, extra=over)
        if hat == 'air':
            with at(hc + v3(0.10, 0.1, 1.72), (0.1, -0.42, 0.2), 1.12): beanie(None, '#b84a74', trim='#7a3450', pom='#ffe9c2')
        shl, shr = v3(-0.98 + 0.95 * S_, -0.10, 6.86 + h), v3(0.98 + 0.95 * S_, 0.05, 6.86 + h)
        A = dict(mat=knitted, skinhex=SK, r=(0.42, 0.37, 0.31), cuff=knit('#1f6f78', n1=20, rib=True), s=0.60)
        if hands == 'play':
            z = lerp(9.15, 6.65, pos); n = inv(on_bass(0.0, z, -1.0))
            arm(shr, n + v3(0.60, 0.02, -0.34), (1, 0.35, -0.75), l=(2.10, 2.05), d=(-0.50, -0.70, 0.42), palm=(-0.85, 0.45, 0.0), curl=(0.62, 0.72, 0.60, 0.75) if pos < 0.7 else (0.45, 0.7, 0.6, 0.8), side=-1, thumb=0.1, **A)
            p = inv(on_bass(-0.05, 4.05, -1.30))
            if pluck: arm(shl, p + v3(-1.45, -0.50, 0.62), (-0.8, -0.25, -0.75), l=(2.25, 2.2), d=(0.62, -0.28, 0.70), palm=(0.55, 0.55, -0.30), curl=(0.10, 0.25, 0.45, 0.55), side=1, thumb=0.5, spread=1.4, **A)
            else: arm(shl, p + v3(-0.80, -0.16, 0.12), (-0.8, -0.35, -0.75), l=(2.25, 2.2), d=(0.95, 0.10, -0.12), palm=(0.05, 0.9, -0.4), curl=(0.35, 0.55, 0.7, 0.8), side=1, thumb=0.6, **A)
        elif hands == 'up':
            arm(shr, shr + v3(1.15, -1.75, 1.55), (1, 0.2, -0.6), l=(2.1, 2.05), d=(0.25, -0.25, 1), palm=(-0.2, -1, 0), curl=0.08, side=-1, thumb=0.1, spread=1.7, **A)
            arm(shl, shl + v3(-1.45, -1.05, 1.55), (-1, 0.2, -0.6), l=(2.1, 2.05), d=(-0.25, -0.25, 1), palm=(0.2, -1, 0), curl=0.08, side=1, thumb=0.1, spread=1.7, **A)
        elif hands == 'point':
            n = inv(on_bass(0.0, 7.6, -1.0)); arm(shr, n + v3(0.60, 0.02, -0.34), (1, 0.35, -0.75), l=(2.10, 2.05), d=(-0.50, -0.70, 0.42), palm=(-0.85, 0.45, 0.0), curl=0.68, side=-1, thumb=0.1, **A)
            arm(shl, shl + v3(-1.30, -0.55, 1.75), (-1, 0.1, -0.4), l=(2.1, 2.05), d=(0.45, -0.05, 0.9), palm=(0.3, -0.9, 0.2), curl=(0.0, 0.9, 1, 1), side=1, thumb=0.8, **A)


def talk(q, kind, gape=0.6):
    """A mouth on top of the beard, where it can be seen."""
    ink, lip = clay('#4a1a1e', rough=0.4, sss=0, lumps=0.2), clay('#d9655a', rough=0.4); mz = -0.53; up = 0.13
    if kind in ('smile', 'flat'):
        b = 0.13 if kind == 'smile' else 0.0; t = np.linspace(-1, 1, 11); tube([q.on(k * 0.25, mz + b * k * k, up) for k in t], [0.03, 0.05, 0.058, 0.05, 0.03], ink, n=8, s=1); tube([q.on(k * 0.14, mz - 0.07 + b * 0.4 * k * k, up - 0.01) for k in t], [0.02, 0.045, 0.05, 0.045, 0.02], lip, n=8, s=1); return
    w, h = (0.28, 0.11 + 0.15 * gape) if kind == 'laugh' else (0.13 + 0.07 * gape, 0.10 + 0.15 * gape)
    def rim(a, k=1.0, u=up):
        X, Z = cos(a) * w * k, sin(a) * h * k
        if kind == 'laugh': Z = Z * (0.35 if Z > 0 else 1.0) + 0.09 * (X / w) ** 2
        return q.on(X, mz + Z, u)
    sheet(lambda u, v: rim(u * TAU, 0.02 + 0.98 * v, up - 0.005), 28, 6, ink, closed=True); ball(rim(-PI / 2, 0.55, up - 0.01), (w * 0.6, 0.05, h * 0.42), clay('#ee7a7a', rough=0.35), n=16, m=10)
    ring([rim(a) for a in np.linspace(0, TAU, 22, endpoint=False)], 0.042, lip, n=8, s=2)


LAYERS = {
    'man': [
        # low, middle and high up the neck: first the pluck, then letting it ring
        dict(pos=0.0, pluck=1, sway=-1, nod=0.26, tilt=-0.10, turn=0.10, mouth='o', gape=0.4, brow=(-0.1, 0.12), lift=-0.10),
        dict(pos=0.0, pluck=0, sway=0.5, nod=0.0, tilt=0.16, lift=0.06),
        dict(pos=0.45, pluck=1, sway=1, nod=0.26, tilt=0.20, turn=0.30, mouth='o', gape=0.4, brow=(-0.1, 0.12), lift=-0.10),
        dict(pos=0.45, pluck=0, sway=-0.5, nod=0.0, tilt=-0.04, lift=0.06),
        dict(pos=1.0, pluck=1, sway=0.2, nod=0.34, tilt=0.24, turn=0.42, mouth='o', gape=0.6, brow=(-0.2, 0.16), lift=-0.14),
        dict(pos=1.0, pluck=0, sway=-0.7, nod=0.06, tilt=0.0, turn=0.30, lift=0.04),
        # boing
        dict(hands='up', sway=-0.6, nod=-0.10, tilt=-0.08, turn=0.30, eyes='wide', look=(0.7, -0.4), brow=(0, 0.26), mouth='o', gape=1.0, hat='air', bird=dict(look=0.4), broken=True, lift=0.10),
        dict(hands='point', sway=0.0, nod=-0.08, tilt=0.06, turn=0.05, eyes='wide', look=(-0.1, 1.5), brow=(-0.1, 0.24), mouth='flat', hat='scroll', bird=dict(look=-0.3)),
        dict(hands='point', sway=0.5, nod=0.02, tilt=0.20, turn=0.10, eyes='happy', brow=(-0.3, 0.14), mouth='laugh', gape=0.8, hat='scroll', bird=dict(sing=True, look=0.1)),
    ],
}
