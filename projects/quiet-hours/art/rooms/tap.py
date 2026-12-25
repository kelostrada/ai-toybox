"""Lou Marchetti believes the flat below is empty."""
from props import *
from _b_bits import arm, seat

D, CX = 34, 87
SK = '#b87a52'
SHOE = dict(rough=0.10, coat=1.0)


def build():
    shell('w-tap', 'planks', '#bf7a46', skirt='#fff3d8', ceil='#fff3da', crown='#fff3d8')
    panels()
    mirror()
    pendant(84, 7, 44, '#fff1d2', r=1.2, power=260, warm='#fff0cc')
    c = W(84, 6, 40); spot((c[0], 2.6, 12.2), (on(CX, D)[0], 3.4, 0), '#fff2cf', 1500, angle=46, blend=0.35, r=0.25)
    f = W(139.5, 40, BACK); framed(f, 3.35, 4.72, 'p-dancer', frame='#b3352a', fw=0.10, mat='paint', rot=-0.02)
    chair_and_coat()
    steps()
    worn_out()
    key(0.86, side=-1, fill=1.1)


def panels():
    """Mouldings, from when this was a grand house."""
    m = paint('#fbeabf', rough=0.5); y = BACK / 10 - 0.05
    for i in range(4):
        a, b = W(4 + 40.5 * i, 0, BACK)[0], W(39 + 40.5 * i, 0, BACK)[0]
        for t, u in ((11, 66), (75, 96)):
            z0, z1 = W(0, u, BACK)[2], W(0, t, BACK)[2]
            for z in (z0, z1): box(((a + b) / 2, y, z), (b - a + 0.16, 0.14, 0.16), m, bev=0.05)
            for x in (a, b): box((x, y, (z0 + z1) / 2), (0.16, 0.14, z1 - z0), m, bev=0.05)


def mirror():
    y = BACK / 10; a, b = W(12, 20, BACK), W(55, 97, BACK); x, z = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2; w, h = b[0] - a[0], a[2] - b[2]; m, mx = wood('#b9713f'), wood('#b9713f', axis=0)
    card((x, y - 0.16, z), w - 0.3, h - 0.3, image('tap-mirror', rough=0.10, coat=0.6, bump=0.05, spec=0.6))
    for s in (-1, 1): box((x + s * (w / 2 - 0.1), y - 0.18, z), (0.36, 0.30, h + 0.1), m, bev=0.08); box((x, y - 0.18, z + s * (h / 2 - 0.1)), (w + 0.1, 0.32, 0.36), mx, bev=0.08)
    # the barre, and a towel that has given up
    p, q = W(9, 67, 70), W(63, 67, 70); tube([p, q], 0.12, wood('#8a4a30', axis=0, rough=0.25), n=14, s=2)
    for k in (0.10, 0.90): r = lerp(p, q, k); tube([r, r + v3(0, 0.25, -0.22), v3(r[0], y - 0.05, r[2] - 0.22)], 0.075, metal('#e6b650'), n=10)
    t = lerp(p, q, 0.24); sheet(lambda u, v: v3(t[0] + (u - 0.5) * 1.25 + 0.04 * sin(v * 9), t[1] - 0.14 * cos(PI * v) - 0.03 * sin(u * 12), t[2] + 0.13 - 1.55 * abs(v - 0.42) * (1 if v > 0.42 else 1.1)), 18, 30, cloth('#fffaf0', '#d9523f', 'hoops', (1.3, 1), duty=0.18), thick=0.05)


def chair_and_coat():
    o = on(150, 60); m, mx = wood('#8a4a34'), wood('#8a4a34', axis=0); z, w, d = 2.55, 2.1, 2.0
    with at(o, (0, 0, rad(-14))):
        for s in (-1, 1):
            tube([(s * w * 0.47, -d * 0.46, 0), (s * w * 0.42, -d * 0.42, z)], [0.10, 0.14], m, n=12); tube([(s * w * 0.47, d * 0.56, 0), (s * w * 0.42, d * 0.44, z), (s * w * 0.44, d * 0.62, z + 2.7)], [0.10, 0.14, 0.11], m, n=12); box((s * w * 0.44, 0, z * 0.45), (0.11, d * 0.85, 0.13), m)
        box((0, 0, z + 0.06), (w, d, 0.20), mx, bev=0.08); box((0, -d * 0.44, z * 0.42), (w * 0.86, 0.11, 0.13), mx); box((0, d * 0.60, z + 2.55), (w * 0.95, 0.15, 0.34), mx, bev=0.06)
        # the jacket, which has kept its shape better than he has
        j, j2, lin_ = felt('#4a66b4', sheen=0.7), felt('#34488a', sheen=0.7), felt('#e8b04a')
        with at((0, d * 0.40, z)):
            loft([[(cos(t) * r * (1 + 0.03 * sin(5 * t)), sin(t) * r * f, q) for t in np.linspace(0, TAU, 36, endpoint=False)] for r, f, q in ((1.12, 0.34, 0.22), (1.10, 0.34, 0.9), (1.08, 0.33, 1.6), (1.10, 0.30, 2.15), (0.86, 0.26, 2.52), (0.42, 0.24, 2.70), (0.30, 0.2, 2.72))], j, cap=(True, True))
            slab([(-0.30, 2.70), (0.30, 2.70), (0.06, 1.32), (-0.06, 1.32)], 0.05, lin_, y=-0.40, bev=0.01)
            for s in (-1, 1):
                slab([(s * 0.26, 2.78), (s * 0.60, 2.50), (s * 0.66, 2.12), (s * 0.46, 2.02), (s * 0.05, 1.22), (s * 0.02, 1.36)], 0.08, j2, y=-0.47, bev=0.02)
                tube([(s * 0.98, 0.0, 2.28), (s * 1.34, -0.06, 1.55), (s * 1.38, -0.16, 0.45)], [0.30, 0.29, 0.25], j, n=16); tube([(s * 1.38, -0.16, 0.44), (s * 1.38, -0.17, 0.24)], [0.22, 0.21], felt('#fff6e2'), n=14)
                box((s * 0.62, -0.385, 0.85), (0.50, 0.06, 0.14), j2, bev=0.02)
            for i in range(2): ball((0.0, -0.42, 1.12 - 0.42 * i), 0.075, metal('#f2cf5a', rough=0.2), n=12, m=8)
            for i in range(5): a = i / 5 * TAU; ball((0.47 + cos(a) * 0.12, -0.50, 2.22 + sin(a) * 0.12), 0.09, felt('#ff5a48'), n=10, m=8)
            ball((0.47, -0.57, 2.22), 0.075, felt('#ffd24a'), n=10, m=8)


def steps():
    """How it is done, in paper."""
    p = [paint('#fff6de', rough=0.9), paint('#8cc4d0', rough=0.9)]
    for i, (x, d, a) in enumerate(((27, 25, 0.9), (38, 17, 0.7), (50, 25, 1.1), (118, 9, -1.0), (131, 16, -0.8), (143, 8, -1.1))):
        with at(on(x, d) + v3(0, 0, 0.014), (0, 0, a), 1.55): ball((0, 0.22, 0), (0.25, 0.42, 0.012), p[i % 2], n=24, m=6); ball((0, -0.46, 0), (0.18, 0.21, 0.012), p[i % 2], n=18, m=6)


def worn_out():
    """The last few pairs. The floor is winning."""
    y = BACK / 10; dk = clay('#2a1420', rough=0.9, sss=0)
    for i, (x, col, sol, r) in enumerate(((18, '#7a3f2c', '#e8bb7c', 0.16), (29.5, '#3a2a58', '#f0c98e', -0.10), (40.5, '#a8402f', '#e8bb7c', 0.05), (52, '#2f5a6a', '#f0c98e', -0.20))):
        q = on(x, 69)
        with at((q[0], q[1], 0.06), (rad(-14), r, 0)):
            m, s = gloss(col, rough=0.4, coat=0.2), paint(sol, rough=0.85)
            shoe((0, 0, 0.36), (0, 0, 1), m, s, 0.98, up=(0, 1, 0))
            with at((0.02, -0.33, 0.94 + 0.04 * (i % 2)), (PI / 2, 0, 0.3 * i)): lathe([(0, 0.0), (0.21, 0.0), (0.22, 0.015), (0, 0.02)], dk, n=9, wave=lambda a, z: 0.10 * np.sin(3 * a))
            box((0, -0.40, 0.30), (0.62, 0.12, 0.52), m, bev=0.05); box((0, -0.47, 0.22), (0.40, 0.03, 0.12), metal('#d8d0c0', rough=0.3), bev=0.02)
            if i == 2:
                for k in (-1, 1): box((0.02, -0.37, 1.24), (0.42, 0.03, 0.13), paint('#f7c8a0', rough=0.8), bev=0.01, rot=(0, k * rad(40), 0))


# ---------- Lou ----------

def bowler(dz=0.0, tx=0.0, ty=0.0, dx=0.0):
    f = felt('#4a3562', sheen=0.8)
    with at((dx, 0.02, 0.44 + dz), (-0.14 + tx, ty, 0)):
        lathe([(1.02, 0.02), (1.30, -0.02), (1.47, 0.05), (1.53, 0.15), (1.49, 0.18), (1.40, 0.10), (1.10, 0.07), (1.05, 0.12), (1.03, 0.36), (0.96, 0.66), (0.74, 0.93), (0.38, 1.05), (0.0, 1.07)], f, n=52, s=2)
        lathe([(1.045, 0.10), (1.075, 0.12), (1.06, 0.34), (1.03, 0.36)], felt('#d8432f', sheen=0.6), n=48); lathe([(1.0, 0.03), (0.92, 0.5), (0.6, 0.82), (0, 0.9)], felt('#2a1c36'), n=30)


UP = v3(0, 0, 1)
POSE = {
    # hips (x, z), shoulders lean, feet: (ankle), toe, up; hands: (wrist), fingers, palm; cane from the hand; head rot; face; hat
    'stand': dict(hip=(0.10, 3.42), lean=-0.10, L=((-0.42, 0.05, 0.24), (-0.35, -1, 0), UP), R=((-0.95, -0.55, 0.66), (-0.45, -0.55, -1), (-0.35, -0.75, 0.6)), l=((-1.72, -0.55, 4.05), (0.75, -0.5, -0.35), (0.3, 0.8, -0.1)), r=((1.95, -0.75, 4.15), (0.25, -0.9, -0.55), (0, -0.4, -1)), cane=(0.06, 0.0, -1), rot=(0.02, 0.08, 0.10), face='smile', hat={}),
    'tapL': dict(hip=(0.42, 3.30), lean=0.50, L=((-1.72, -0.35, 0.62), (-0.75, -0.55, -0.75), (-0.55, -0.2, 0.9)), R=((0.62, 0.0, 0.24), (0.45, -1, 0), UP), l=((-2.05, -0.70, 6.55), (-0.45, -0.1, 0.9), (0.2, -1, 0)), r=((2.65, -0.50, 4.80), (0.95, -0.3, 0.1), (0, -0.5, -1)), cane=(0.92, -0.15, 0.50), rot=(0.05, 0.22, -0.22), face='smile', hat=dict(ty=0.10)),
    'tapR': dict(hip=(-0.42, 3.30), lean=-0.50, L=((-0.62, 0.0, 0.24), (-0.45, -1, 0), UP), R=((1.72, -0.35, 0.62), (0.75, -0.55, -0.75), (0.55, -0.2, 0.9)), l=((-2.65, -0.50, 4.80), (-0.95, -0.3, 0.1), (0, -0.4, -1)), r=((2.0, -0.70, 6.45), (0.45, -0.3, 0.8), (-0.2, -1, 0)), cane=(-0.35, -0.10, 0.95), rot=(0.05, -0.22, 0.22), face='smile', hat=dict(ty=-0.10)),
    'upL': dict(hip=(0.35, 3.62), lean=0.15, L=((-1.10, -1.15, 1.75), (-0.55, -1, -0.45), (-0.2, -0.45, 0.9)), R=((0.45, 0.0, 0.34), (0.35, -1, -0.12), (0, -0.12, 1)), l=((-2.35, -0.75, 4.55), (-0.9, -0.3, -0.35), (0, -0.4, -1)), r=((2.10, -0.95, 5.60), (0.6, -0.7, 0.3), (0, -0.5, -1)), cane=(0.75, -0.1, -0.70), rot=(-0.02, 0.12, -0.12), face='grin', hat={}),
    'upR': dict(hip=(-0.35, 3.62), lean=-0.15, L=((-0.45, 0.0, 0.34), (-0.35, -1, -0.12), (0, -0.12, 1)), R=((1.10, -1.15, 1.75), (0.55, -1, -0.45), (0.2, -0.45, 0.9)), l=((-2.15, -0.95, 5.60), (-0.6, -0.7, 0.3), (0, -0.5, -1)), r=((2.35, -0.75, 4.55), (0.9, -0.4, -0.35), (0, -0.4, -1)), cane=(0.45, -0.2, 0.90), rot=(-0.02, -0.12, 0.12), face='grin', hat={}),
    'click': dict(hip=(0.15, 4.55), lean=0.72, L=((-1.62, -0.60, 1.62), (-0.35, -0.9, 0.35), (0.75, -0.1, 0.65)), R=((-1.32, -0.85, 1.22), (-0.55, -0.9, -0.25), (0.75, -0.1, 0.65)), l=((-2.05, -0.55, 7.55), (-0.5, -0.1, 0.9), (0.2, -1, 0)), r=((2.95, -0.55, 7.05), (0.8, -0.2, 0.55), (0, -0.7, -0.7)), cane=(0.55, -0.1, 0.83), rot=(-0.10, 0.30, -0.15), face='laugh', hat=dict(dz=0.42, ty=0.10)),
    'stamp': dict(hip=(0.0, 2.45), lean=0.0, L=((-1.75, -0.30, 0.24), (-0.85, -0.8, 0), UP), R=((1.75, -0.30, 0.24), (0.85, -0.8, 0), UP), l=((-2.62, -0.60, 5.75), (-0.75, -0.2, 0.65), (0.1, -1, 0.1)), r=((2.62, -0.60, 5.75), (0.75, -0.3, 0.6), (-0.1, -1, 0)), cane=(0.60, -0.05, 0.80), rot=(-0.06, 0.0, 0.0), face='wow', hat=dict(dz=0.95, ty=-0.10)),
    'tip': dict(hip=(-0.12, 3.40), lean=-0.32, L=((-0.35, 0.0, 0.24), (-0.4, -1, 0), UP), R=((1.55, -0.75, 0.40), (0.55, -0.85, 0.6), (0.1, 0.5, 0.9)), l=((-1.98, -0.55, 7.75), (0.55, -0.25, 0.75), (0.5, 0.2, -0.6)), r=((2.10, -0.75, 4.25), (0.55, -0.85, -0.2), (0, -0.4, -1)), cane=(0.42, -0.1, -0.90), rot=(0.12, -0.16, 0.12), face='smile', hat=dict(dz=0.55, dx=-0.85, ty=-0.62)),
    'sock': dict(hip=(-0.30, 3.38), lean=-0.15, L=((-0.42, 0.0, 0.24), (-0.3, -1, 0), UP), R=((2.10, -1.35, 2.05), (0.18, -0.10, 1), (-0.62, 0.78, 0.10)), l=((-2.15, -0.75, 5.35), (-0.75, -0.6, 0.55), (0, -0.8, -0.6)), r=((2.35, -0.55, 5.75), (0.75, -0.6, 0.3), (0, -0.6, -0.8)), cane=(0.30, -0.05, 0.95), rot=(0.26, 0.14, 0.34), face='oh', hat=dict(dz=0.16, ty=0.05), bare=0.0),
    'sock2': dict(hip=(-0.30, 3.34), lean=-0.25, L=((-0.42, 0.0, 0.24), (-0.3, -1, 0), UP), R=((2.10, -1.35, 1.95), (0.34, -0.10, 1), (-0.62, 0.78, 0.16)), l=((-1.42, -1.35, 6.55), (0.25, 0.05, 1), (0.9, 0.35, 0)), r=((2.30, -0.55, 5.55), (0.8, -0.6, 0.1), (0, -0.5, -0.9)), cane=(0.42, -0.05, 0.90), rot=(0.12, -0.10, 0.62), face='where', hat=dict(dz=0.05, ty=-0.22), bare=1.0),
}


def spats(o, toe, up, s, mat, dark):
    """The white middle of a two-coloured shoe, and its laces."""
    def w(V):
        V = V.copy(); y = np.clip(V[:, 1], -0.62, 0.12); f = np.clip((y + 1) / 2, 0, 1); V[:, 1] = y
        V[:, 0] *= 0.82 + 0.26 * np.sin(np.clip(f * 1.15, 0, 1) * PI) ** 0.8; top = V[:, 2] > 0; V[top, 2] *= (1.35 - 0.75 * f[top]); V[:, 2] = np.maximum(V[:, 2], -0.40); return V
    with at(m=basis(np.asarray(o, float), up, toe)), at(k=s):
        ball((0, 0.42, 0.025), (0.415, 0.86, 0.415), mat, n=34, m=40, warp=w)
        for i in range(3): tube([(-0.15, 0.20 + 0.13 * i, 0.50 - 0.055 * i), (0, 0.21 + 0.13 * i, 0.535 - 0.06 * i), (0.15, 0.20 + 0.13 * i, 0.50 - 0.055 * i)], 0.035, dark, n=6)


def lou(pose='stand'):
    q = POSE[pose]; hx, hz = q['hip']; ln = q['lean']; white = cloth('#fffaf0', wrinkle=1.1); vest = felt('#d23c2c', sheen=0.6); trou, trou2 = cloth('#6b559c', wrinkle=0.9), cloth('#7a63ac', wrinkle=0.9); blk = gloss('#2a1a30', **SHOE); tap_ = metal('#e8e0d0', rough=0.2); dark = felt('#2c1a30')
    with at(on(CX, D)):
        for s, k, m in ((-1, 'L', trou), (1, 'R', trou2)):
            b, toe, up = q[k]
            if 'bare' in q and s > 0:
                wool = knit('#ffcf3f', '#e8503c', n1=24, n2=6, stripe=0.56); k = 1.12
                e, b2 = leg((hx + 0.48 * s, 0.05, hz), b, (0.3, -0.5, 1), m, wool, l=(1.78, 1.76), r=(0.62, 0.54, 0.44), toe=toe, s=k, up=up, short=0.16)
                tube([lerp(e, b2, 0.62), b2], [0.37, 0.33], wool, n=20, s=4)
                with at(m=basis(np.asarray(b, float), up, toe)), at(k=k):     # the hole, and who lives there
                    w = q['bare']; sk = clay(SK, scale=0.9); ring([(0.14 + cos(t) * 0.17, 1.13 - 0.10 * abs(cos(t)), 0.03 + sin(t) * 0.17) for t in np.linspace(0, TAU, 14, endpoint=False)], 0.055, felt('#e0a020'), n=8, s=2)
                    tube([(0.13, 0.90, 0.02), (0.14, 1.22, 0.04), (0.14 + 0.16 * w, 1.42, 0.05)], [0.155, 0.165, 0.150], sk, n=16); ball((0.14 + 0.17 * w, 1.49, 0.14), (0.10, 0.09, 0.06), clay('#f0c4a4', rough=0.3), n=12, m=8)
                continue
            _, b = leg((hx + 0.48 * s, 0.05, hz), b, (0.75 * s, -1, 0.1), m, blk, l=(1.78, 1.76), r=(0.62, 0.54, 0.44), toe=toe, sole=tap_, s=0.90, up=up, short=0.04, sock=knit('#ffcf3f', '#e8503c', n1=20, n2=7, stripe=0.4))
            spats(v3(*b) - unit(up) * 0.02, toe, up, 0.90, gloss('#fff8ea', rough=0.2), blk)
        Trunk([(hx, 0.10, hz - 0.12), (hx + 0.03 * ln, 0.08, hz + 0.22), (hx + 0.10 * ln, 0.05, hz + 0.52)], [1.00, 1.07, 1.08], trou, flat=(1.0, 0.80), caps=(1, 0.1))
        P = [(hx, 0.10, hz - 0.05), (hx + 0.12 * ln, 0.03, hz + 0.75), (hx + 0.45 * ln, 0.05, hz + 1.65), (hx + 0.85 * ln, 0.05, hz + 2.30), (hx + 1.0 * ln, 0.02, hz + 2.66)]
        T = Trunk(P, [0.98, 1.05, 1.08, 1.02, 0.46], white, flat=(1.0, 0.76))
        for s in (-1, 1): T.patch(s * 5, s * 178, 0.15, 0.94, vest, up=0.075, thick=0.07, edge=lambda u, v, a, k, s=s: (a + s * 40 * max(0, v - 0.30) * (1 - u), k - 0.11 * (1 - v) ** 3 * max(0, 1 - abs(u - 0.10) / 0.12)))
        for i in range(2): T.button(9, 0.20 + 0.13 * i, 0.085, metal('#f2cf5a', rough=0.2), up=0.12)
        n = v3(*P[4]); tilt = 0.18 * ln
        pointy_collar(n + v3(0, 0.02, -0.06), 0.50, white, rot=(0.12, tilt, 0), drop=0.42)
        with at(n + v3(0, -0.60, -0.04), (0.12, tilt, 0)):
            for s in (-1, 1): ball((s * 0.27, 0, 0), (0.27, 0.09, 0.19), dark, n=16, m=10, warp=lambda V, s=s: np.stack([V[:, 0], V[:, 1], V[:, 2] * (0.35 + 0.65 * (1 + s * V[:, 0]) / 2)], 1))
            ball((0, -0.03, 0), (0.09, 0.10, 0.10), dark, n=12, m=8)
        F = dict(smile=('closed', (0, 0), (-0.55, 0.12), 'smile', 0.5), grin=('closed', (0, 0), (-0.4, 0.16), 'grin', 0.5), laugh=('happy', (0, 0), (-0.6, 0.18), 'laugh', 1.0), wow=('happy', (0, 0), (-0.6, 0.26), 'laugh', 1.25),
                 oh=('wide', (0.35, -0.75), (-0.8, 0.22), 'o', 0.75), where=('wide', (0.9, -0.55), (-0.9, 0.24), 'frown', 0.5))[q['face']]
        h = seat(n + v3(0, 0.02, -0.16), 1.24, q['rot'], 0.18); h[1] = lerp(n[1] - 0.18, h[1], 0.6)
        head(h, 1.24, SK, rot=q['rot'], sk=Skull(jaw=0.16, cheek=0.06, long=1.03), eyes=F[0], look=F[1], brow=F[2], browc='#24121f', browr=0.062, mouth=F[3], gape=F[4], mw=0.30, mz=-0.46, nose=(0.19, 0.23, 0.18), blush=0.6, neck=0.18, lips=None,
             hair=lambda k: comb(k, '#33202f', hl=(48, 54, 88, 120), crown=(0.3, 0.0, 1), n=50, r=0.085, lift=0.05), extra=lambda k: bowler(**q['hat']))
        kw = dict(l=(1.62, 1.55), r=(0.47, 0.41, 0.34), s=0.55, cuff=white)
        for s, k in ((-1, 'l'), (1, 'r')):
            w, d, p = q[k]; w = v3(*w) + v3(hx * 0.0, 0, 0); sh = v3(*P[3]) + v3(s * 1.02, 0, -0.02 - 0.16 * ln * s)
            if s > 0:
                c = unit(q['cane']); d = unit(d); g = w + d * 0.30 + unit(p) * 0.10
                tube([g - c * 0.35, g + c * 3.35], [0.075, 0.062], gloss('#33202f', rough=0.12), n=12, s=1); ball(g - c * 0.45, 0.17, metal('#f2cf5a', rough=0.15), n=18, m=12); tube([g + c * 3.05, g + c * 3.42], 0.075, metal('#f2cf5a', rough=0.15), n=10, s=1)
            e, _ = arm(sh, w, (s * 0.9, 0.3, -0.55), white, SK, d=d, palm=p, curl=0.22 if s < 0 else 0.85, side=-s, thumb=0.35, **kw)
            # sleeve garters
            m = lerp(sh, e, 0.62)
            with at(m=basis(m, e - sh)): hoop(0.47, 0.055, felt('#d23c2c'), n=8)


def loose_shoe(k):
    """0 in the air, 1 on its toe, 2 on its heel."""
    blk, tap_ = gloss('#2a1a30', **SHOE), metal('#e8e0d0', rough=0.2); lace, wht = yarn('#ff6a52'), gloss('#fff8ea', rough=0.2); z = 1.45
    o, toe, up = ((W(131, 63, 24), (0.85, -0.45, 0.50), (-0.45, -0.25, 0.85)), (on(129, 22) + v3(0, 0, 1.12), (0.60, -0.55, -0.70), (0.55, -0.35, 0.75)), (on(131, 22) + v3(0, 0, 0.42), (0.80, -0.55, 0.62), (-0.45, 0.10, 0.90)))[k]
    shoe(o, toe, blk, tap_, z, up=up); spats(o, toe, up, z, wht, blk)
    with at(m=basis(np.asarray(o, float), up, toe)), at(k=z):
        lathe([(0.24, 0.38), (0.30, 0.42), (0.30, 0.52), (0.23, 0.53), (0.19, 0.30)], blk, n=26, s=2); lathe([(0.0, 0.36), (0.22, 0.37)], clay('#7a2f3a', sss=0), n=20)
        for s in (-1, 1): tube([(0, 0.30, 0.56), (s * 0.20, 0.26, 0.74), (s * 0.34, 0.32, 0.56 + 0.12 * (k == 0)), (0, 0.32, 0.56)], 0.036, lace, n=6); tube([(0, 0.32, 0.55), (s * 0.20, 0.50, 0.52), (s * (0.44 + 0.08 * k), 0.56, 0.34 + 0.35 * (k == 0))], 0.032, lace, n=6)


def act(pose='stand', loose=None):
    lou(pose)
    if loose is not None: loose_shoe(loose)


LAYERS = {
    'lou': [dict(pose=p) for p in ('tapL', 'tapR', 'upL', 'upR', 'click', 'stamp', 'tip', 'sock', 'sock2')],
    'shoe': [dict(loose=i) for i in range(3)],
}
