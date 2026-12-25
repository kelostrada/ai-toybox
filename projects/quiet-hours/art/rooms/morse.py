"""Commander Yates (ret.). Says good night to a man in Reykjavik. They have never met."""
import kit
from props import *


# words, painted beforehand: Blender fills in the hole of this font's A
WORDS = {'morse-word-here': (2.210, 1.240), 'morse-word-iceland': (3.500, 1.240), 'morse-word-longwave': (4.970, 1.240), 'morse-word-goda': (2.400, 1.240), 'morse-word-nott': (2.285, 1.240)}
def word(name, size, c=(0, 0, 0), rot=(0, 0, 0)):
    w, h = WORDS[name]; card(c, w * size, h * size, image(name, alpha=True, rough=0.7, bump=0.05), rot=rot)

D, CX = 42, 71                       # he sits behind the bench
ZB, BF, BB = 3.4, 1.0, 3.45          # the bench: its top, front edge and back edge
NAVY, SK, WHITE = '#34508f', '#eab08e', '#f6f2ec'
RX, RF, RW, RH = 6.02, 1.55, 4.45, 4.95   # the wireless: middle, front, width, height


def disc(r, mat, n=44):
    a = np.arange(n) / n * TAU
    return mk(np.stack([np.cos(a) * r, 0 * a, np.sin(a) * r], 1), [tuple(range(n))], mat, uv=np.stack([0.5 + 0.5 * np.cos(a), 0.5 + 0.5 * np.sin(a)], 1), smooth=False)


def round_to_us(c, prof, mat, n=36, **k):
    """A turned thing whose axis points at the camera."""
    with at(c, (PI / 2, 0, 0)): return lathe(prof, mat, n=n, **k)


def build():
    kit.FONTS.clear()       # the kit forgets to, when several rooms are drawn in one go
    shell('morse-wall', 'planks', '#7a4a34', skirt='#6b3f28', ceil='#e2c08c', crown='#6b3f28', rep=(1.25, 1.0), wrough=0.6)
    # the North Atlantic
    c = W(33.5, 28, BACK); framed(c, 5.7 * S(80), 3.95 * S(80), 'p-map', '#d9ae5a', fw=0.22)
    ship_shelf()
    clocks()
    bench()
    wireless()
    lantern()
    corner()
    key(0.95, side=-1, fill=0.9, top=1.5)
    # stool and what the Navy does not see
    with at(on(CX, D + 1)):
        lathe([(0, 2.2), (1.15, 2.2), (1.25, 2.28), (1.25, 2.42), (1.15, 2.5), (0, 2.52)], wood('#8f5a3a', axis=0), n=40)
        tube([(0, 0, 2.2), (0, 0, 0.35)], 0.16, metal('#b08a4a'), n=12)
        for i in range(4): a = i / 4 * TAU + 0.6; tube([(0, 0, 0.5), (cos(a) * 1.0, sin(a) * 1.0, 0.12)], [0.14, 0.10], metal('#b08a4a'), n=10)


def ship_shelf():
    x, z = shelf(85, 118, 28.5, '#6b3f28', depth=1.3)
    wh, red, br = cloth('#fbf2e2', wrinkle=0.6), gloss('#d2452f', rough=0.3, coat=0.3), wood('#7a4a2e', axis=0)
    with at((x, BACK / 10 - 0.72, z), (0, 0, 0), 1.08):
        for s in (-1, 1): box((s * 0.75, 0, 0.13), (0.14, 0.62, 0.26), br)
        R, a = [], np.linspace(0, TAU, 22, endpoint=False)
        for t in np.linspace(-1, 1, 17):
            b = 0.36 * max(0.02, 1 - abs(t) ** 3) ** 0.7; top = 0.72 + 0.16 * t * t + 0.05 * t; low = 0.18 + 0.34 * abs(t) ** 5
            R.append(np.stack([np.full(22, 1.42 * t + 0.10 * np.maximum(0, np.sin(a)) * np.sign(t) * abs(t) ** 4), b * np.cos(a), np.where(np.sin(a) < 0, top + (top - low) * np.sin(a), top + 0.03 * np.sin(a))], 1))
        loft(R, red)
        for s in (-1, 1): tube([(1.42 * t, s * (0.36 * max(0.02, 1 - abs(t) ** 3) ** 0.7 + 0.005), 0.60 + 0.16 * t * t + 0.05 * t) for t in np.linspace(-0.98, 0.98, 13)], 0.035, gloss('#fff3dc'), n=6, s=2)
        tube([(1.4, 0, 0.92), (1.95, 0, 1.12)], 0.035, br, n=6)
        for m, h in ((-0.80, 2.02), (0.02, 2.26), (0.82, 1.95)):
            tube([(m, 0, 0.7), (m, 0, h)], [0.045, 0.03], br, n=8)
            for z0, z1, w in ((0.92, 1.42, 0.72), (1.47, h - 0.10, 0.54)):
                sheet(lambda u, v: v3(m + (u - 0.5) * w * (1 - 0.16 * v), -0.07 - 0.24 * sin(PI * u) * sin(PI * (0.15 + 0.7 * v)), lerp(z0, z1, v)), 12, 9, wh, thick=0.02)
                for zz, k in ((z0, 1.0), (z1, 0.84)): tube([(m - w * k * 0.55, -0.07, zz), (m + w * k * 0.55, -0.07, zz)], 0.022, br, n=6)
        sheet(lambda u, v: v3(0.02 + u * 0.42, 0.05 * sin(u * 5), 2.26 - 0.20 + v * 0.22 - 0.03 * sin(u * 5)), 9, 4, cloth('#f2c14a'), thick=0.02)
        # the captain
        g = felt('#b7aeb0'); q = v3(-1.12, -0.12, 0.98)
        ball(q, (0.13, 0.12, 0.19), felt('#34508f')); ball(q + v3(0, -0.02, 0.25), (0.125, 0.12, 0.12), g); ball(q + v3(0.05, -0.15, 0.23), 0.03, clay('#e58a9a'))
        for s in (-1, 1): ball(q + v3(0.11 * s, 0.02, 0.36), (0.085, 0.035, 0.085), felt('#d9a8a8')); ball(q + v3(0.05 * s, -0.115, 0.28), 0.02, gloss('#140c12'))
        with at(q + v3(0, -0.02, 0.34)): lathe([(0.11, 0), (0.11, 0.05), (0.15, 0.08), (0.14, 0.12), (0, 0.14)], felt('#fbf6ea'), n=14)
        tube([q + v3(0.08, -0.10, 0.10), q + v3(0.30, -0.16, 0.26)], 0.035, metal('#e6b650'), n=8)


def clocks():
    """The same time in both places. He checks anyway."""
    br, dk = metal('#e0b050', rough=0.22), gloss('#241418')
    for x, name in ((95, 'HERE'), (112, 'ICELAND')):
        c = W(x, 45.5, BACK); c[1] = BACK / 10 - 0.02; r = 0.82
        round_to_us(c, [(0, 0), (r * 1.10, 0), (r * 1.17, 0.08), (r * 1.15, 0.20), (r * 1.02, 0.26), (r * 0.98, 0.18)], br)
        with at(c + v3(0, -0.17, 0)):
            disc(r * 1.0, image('p-clockface', rough=0.5))
            for a, l, w in ((rad(-60), 0.40, 0.10), (rad(66), 0.62, 0.075)):
                with at((0, -0.03, 0), (0, a, 0)): box((0, 0, l / 2 - 0.06), (w, 0.03, l), dk, bev=0.01)
            ball((0, -0.05, 0), 0.06, dk)
        box(c + v3(0, -0.05, -1.38), (1.30 if x < 100 else 1.75, 0.08, 0.52), paint('#fff3d6', rough=0.8), bev=0.03)
        word('morse-word-' + name.lower(), 0.50, c + v3(0, -0.105, -1.38))


def bench():
    x0, x1 = -5.35, 9.0; t = wood('#b5713f', axis=0, rough=0.35); l = wood('#8a5232')
    box(((x0 + x1) / 2, (BF + BB) / 2, ZB - 0.14), (x1 - x0, BB - BF, 0.28), t, bev=0.06)
    box(((x0 + x1) / 2, BF + 0.22, ZB - 0.45), (x1 - x0 - 0.5, 0.12, 0.42), l, bev=0.03)
    for x in (x0 + 0.35, x1 - 1.0):
        for y in (BF + 0.28, BB - 0.28): box((x, y, (ZB - 0.28) / 2), (0.36, 0.36, ZB - 0.28), l, bev=0.05)
    # the good-night pad: dots and dashes
    rnd = random.Random(4); ink = gloss('#2a2450', rough=0.5)
    with at((-3.05, 1.72, ZB + 0.01), (0, 0, 0.16)):
        box((0, 0, 0.05), (1.55, 1.15, 0.10), paint('#fffaf0', rough=0.9), bev=0.02); box((0, 0.52, 0.08), (1.55, 0.12, 0.10), gloss('#d2452f'), bev=0.03)
        for j in range(4):
            x = -0.62
            while x < 0.55:
                w = rnd.choice((0.05, 0.05, 0.16)); box((x + w / 2, 0.30 - j * 0.24, 0.105), (w, 0.05, 0.012), ink, bev=0.004); x += w + 0.07
    # tea, with an anchor on it
    with at((3.0, 1.62, ZB)):
        en = gloss('#fff6e6', rough=0.15)
        lathe([(0, 0.02), (0.36, 0.02), (0.40, 0.06), (0.40, 0.80), (0.42, 0.84), (0.37, 0.84), (0.35, 0.76), (0.34, 0.66)], en, n=36); lathe([(0, 0.66), (0.35, 0.66)], gloss('#8a4418', rough=0.08), n=30)
        tube([(0.38, 0, 0.66), (0.66, -0.02, 0.62), (0.66, -0.02, 0.26), (0.38, 0, 0.20)], 0.065, en, n=10)
        b = gloss('#2f5fae'); tube([(-0.02, -0.41, 0.62), (-0.02, -0.41, 0.24)], 0.03, b, n=6); tube([(-0.12, -0.40, 0.52), (0.08, -0.40, 0.52)], 0.025, b, n=6)
        tube([(-0.17, -0.37, 0.36), (-0.10, -0.405, 0.25), (-0.02, -0.41, 0.22), (0.06, -0.405, 0.25), (0.13, -0.37, 0.36)], 0.03, b, n=6)
    with at((3.75, 1.35, ZB)):
        for i in range(3): lathe([(0, 0.03 + i * 0.1), (0.24, 0.03 + i * 0.1), (0.25, 0.08 + i * 0.1), (0, 0.12 + i * 0.1)], clay('#c98a4a', rough=0.7), n=18).location = (0.03 * i, 0, 0)


def wireless():
    en, dk, br = gloss('#4f8079', rough=0.34, coat=0.25), gloss('#1d2a2c', rough=0.4, coat=0.1), metal('#e6b650', rough=0.22)
    w, h = RW, RH
    with at((RX, RF, ZB + 0.08)):
        box((0, 1.32, h / 2), (w, 1.35, h), en, bev=0.22)
        for s in (-1, 1): box((s * (w / 2 - 0.17), 0.42, h / 2), (0.34, 0.86, h), en, bev=0.10); box((s * (w / 2 - 0.5), 0.5, 0.0), (0.4, 0.6, 0.18), dk)
        box((0, 0.42, h - 0.17), (w, 0.86, 0.34), en, bev=0.10); box((0, 0.42, 1.34), (w - 0.1, 0.84, 2.62), en, bev=0.10)
        card((0, 0.62, 3.65), w - 0.6, 2.1, lampglow('#7a2a0c', 0.35))
        # valves
        gl = glass('#ffe9c8', ior=1.2)
        for i in range(4):
            with at((-1.35 + i * 0.9, 0.28, 2.66)):
                lathe([(0, 0), (0.27, 0), (0.27, 0.22), (0.2, 0.28), (0, 0.28)], gloss('#3a2018'), n=20)
                lathe([(0.20, 0.24), (0.27, 0.40), (0.29, 0.8), (0.27, 1.2), (0.14, 1.48), (0.05, 1.56), (0.0, 1.62)], gl, n=24, s=3)
                box((0, 0.05, 0.78), (0.24, 0.05, 0.62), lampglow('#ff8a2a', 2.2), bev=0.02); tube([(-0.07, -0.05, 0.42), (-0.07, -0.05, 1.08), (0.07, -0.05, 1.08), (0.07, -0.05, 0.42)], 0.028, lampglow('#ffd070', 10), n=6, s=2)
        bulb((0, -0.35, 3.5), '#ff9a40', 34, 0.5)
        # two dials and the big knob
        for s in (-1, 1):
            box((s * 1.26, -0.02, 1.78), (1.56, 0.16, 1.18), dk, bev=0.07); card((s * 1.26, -0.115, 1.78), 1.32, 0.94, image('p-dial', glow=0.55))
        round_to_us((0, -0.02, 1.72), [(0, 0), (0.33, 0), (0.33, 0.08), (0.25, 0.12), (0.24, 0.30), (0.18, 0.34), (0, 0.34)], dk, n=30); box((0, -0.37, 1.86), (0.05, 0.03, 0.18), lampglow('#fff0c0', 1.0), bev=0.01)
        for i in range(5): round_to_us((-1.6 + i * 0.8, -0.02, 0.72), [(0, 0), (0.17, 0), (0.17, 0.05), (0.12, 0.08), (0.12, 0.2), (0, 0.22)], br, n=20)
        box((0, -0.01, 0.30), (2.2, 0.06, 0.36), paint('#fff3d6', rough=0.8), bev=0.02); word('morse-word-longwave', 0.36, (0, -0.055, 0.30))
        for s in (-1, 1):
            for z in (h - 0.2, 2.5, 0.2): ball((s * (w / 2 - 0.17), -0.02, z), (0.06, 0.03, 0.06), br, n=10, m=8)
        # aerial
        lathe([(0.12, h - 0.02), (0.12, h + 0.16), (0.05, h + 0.3), (0, h + 0.3)], dk, n=14).location = (1.62, 1.2, 0)
        tube([(1.62, 1.2, h + 0.25), (1.70, 2.4, h + 1.7), (1.60, 4.6, TOP - ZB - 0.5)], 0.035, gloss('#1c1014'), n=6)


def lantern():
    br = metal('#e0a94a', rough=0.2); c = v3(-4.3, 2.35, ZB)
    with at(c, k=1.08):
        lathe([(0, 0), (0.62, 0), (0.66, 0.05), (0.66, 0.24), (0.52, 0.34), (0.50, 0.40)], br, n=36)
        lathe([(0.44, 0.38), (0.54, 0.62), (0.56, 1.0), (0.50, 1.35), (0.40, 1.5)], glass('#fff0cc', ior=1.12), n=32, s=3)
        lathe([(0.0, 0.52), (0.10, 0.56), (0.19, 0.78), (0.14, 1.02), (0.0, 1.30)], lampglow('#ffc65a', 13), n=18, s=3)
        lathe([(0.46, 1.48), (0.60, 1.52), (0.56, 1.66), (0.30, 1.90), (0.22, 2.06), (0.26, 2.10), (0, 2.16)], br, n=36)
        for i in range(5): a = i / 5 * TAU + 0.35; tube([(cos(a) * 0.62, sin(a) * 0.62, 0.3), (cos(a) * 0.68, sin(a) * 0.68, 0.95), (cos(a) * 0.55, sin(a) * 0.55, 1.58)], 0.032, br, n=6)
        with at((0, 0, 2.05), (0, 0, 0.3)): t = np.linspace(0.05, PI - 0.05, 15); tube(np.stack([np.cos(t) * 0.40, 0 * t, np.sin(t) * 0.52], 1), 0.035, br, n=8, s=1)
    bulb(c + v3(0.05, -0.75, 1.1), '#ffc27a', 95, 0.4); bulb(c + v3(0.0, 0.9, 1.3), '#ffb45a', 60, 0.4)


def corner():
    # a lifebuoy, and the boots he came home in
    c = W(20, 66.5, BACK); a = np.linspace(0, TAU, 60, endpoint=False); R, r = 1.12, 0.33
    for i in range(8):
        q = np.linspace(i / 8 * TAU, (i + 1) / 8 * TAU, 9) + 0.39; tube(np.stack([c[0] + np.cos(q) * R, np.full(9, 7.62), c[2] + np.sin(q) * R], 1), r * (1.0 if i % 2 else 1.04), gloss('#d2452f' if i % 2 == 0 else '#fff4e2', rough=0.4, coat=0.1), n=16, s=1, caps=(0.3, 0.3))
    y = gloss('#f2b92e', rough=0.22, coat=0.6)
    for x, d, t in ((15, 52, 0.25), (24.5, 47, -0.12)):
        with at(on(x, d), (0, 0, t)):
            shoe((0, 0, 0.42), (0.1, -1, 0), y, sole=gloss('#7a4a1c'), s=0.95); tube([(0, 0.02, 0.45), (0, 0.04, 1.2), (0.02, 0.06, 2.05)], [0.40, 0.42, 0.50], y, n=22, caps=(1, 0.05)); lathe([(0.42, 1.98), (0.54, 1.98), (0.56, 2.08), (0.53, 2.18), (0.44, 2.18)], gloss('#fff0c8'), n=26).location = (0.02, 0.06, 0)
            lathe([(0, 2.10), (0.45, 2.10)], gloss('#3a2410'), n=22)


def slipper(o, toe):
    """Regulation."""
    f = felt('#e0523f', fuzz=1.6); shoe(o, toe, f, sole=felt('#f7e6c8'), s=1.02); t = unit(toe)
    pompom(np.asarray(o) + t * 0.98 + v3(0, 0, 0.42), 0.26, '#fff6ea', n=70)


def phones(q):
    k = gloss('#241620', rough=0.3); t = np.linspace(rad(-4), rad(184), 21)
    tube(np.stack([np.cos(t) * 1.20, 0 * t + 0.10, np.sin(t) * 1.24], 1), 0.085, k, n=10, s=1, flat=(1.7, 0.8), side=(0, 1, 0))
    for s in (-1, 1):
        with at((1.10 * s, 0.05, -0.05), (0, s * PI / 2, 0)):
            lathe([(0, -0.06), (0.36, -0.06), (0.42, 0.02), (0.40, 0.12), (0.30, 0.17)], felt('#c8402f'), n=30); lathe([(0.34, 0.10), (0.33, 0.24), (0.22, 0.33), (0, 0.35)], k, n=30); lathe([(0, 0.35), (0.12, 0.35), (0.10, 0.40), (0, 0.41)], metal('#e6b650'), n=16)


def bearded_mouth(q, kind, gape=0.6):
    """The kit's mouth gets lost in the wool, so this one lies on top of it."""
    ink, lip = clay('#4a1a1e', rough=0.4, sss=0, lumps=0.2), clay('#d9655a', rough=0.4)
    mz = -0.52; on_ = lambda x, z, up=0.13: q.on(x, z, up)
    if kind == 'smile':
        t = np.linspace(-1, 1, 11); tube([on_(k * 0.27, mz + 0.13 * k * k) for k in t], [0.03, 0.055, 0.065, 0.055, 0.03], ink, n=8, s=1); tube([on_(k * 0.15, mz - 0.075 + 0.05 * k * k, 0.12) for k in t], [0.02, 0.05, 0.055, 0.05, 0.02], lip, n=8, s=1)
        return
    w, h = (0.27, 0.11 + 0.14 * gape) if kind == 'laugh' else (0.13 + 0.06 * gape, 0.10 + 0.14 * gape)
    def rim(a, k=1.0, up=0.13):
        X, Z = cos(a) * w * k, sin(a) * h * k
        if kind == 'laugh': Z = Z * (0.35 if Z > 0 else 1.0) + 0.09 * (X / w) ** 2
        return on_(X, mz + Z, up)
    sheet(lambda u, v: rim(u * TAU, 0.02 + 0.98 * v, 0.125), 28, 6, ink, closed=True); ball(rim(-PI / 2, 0.55, 0.12), (w * 0.6, 0.05, h * 0.42), clay('#ee7a7a', rough=0.35), n=16, m=10)
    ring([rim(a, 1.0, 0.13) for a in np.linspace(0, TAU, 22, endpoint=False)], 0.045, lip, n=8, s=2)


def beam(p0, p1, r, mat, n=8): return tube([p0, p1], r, mat, n=n)


def mkey(down):
    br, dk = metal('#eebc55', rough=0.18), wood('#4a2a24', axis=0)
    with at((1.72, 1.92, ZB)):
        box((0, 0, 0.11), (2.0, 0.92, 0.22), dk, bev=0.06)
        for s in (-1, 1): box((0.28, 0.16 * s, 0.42), (0.18, 0.08, 0.46), br, bev=0.02)
        z = 0.62 - 0.22 * down
        tube([(-0.72, 0, z), (0.28, 0, 0.55), (0.86, 0, 0.55 + 0.10 * down)], [0.075, 0.08, 0.07], br, n=10)
        lathe([(0, z - 0.02), (0.13, z - 0.02), (0.11, z + 0.08), (0.27, z + 0.13), (0.29, z + 0.20), (0.24, z + 0.27), (0, z + 0.28)], gloss('#1c1218', rough=0.15), n=26).location = (-0.72, 0, 0)
        lathe([(0, 0.22), (0.10, 0.22), (0.08, 0.40), (0, 0.42)], br, n=14).location = (-0.62, 0, 0)
        tube([(0.95, 0.1, 0.2), (1.4, 0.35, 0.06), (2.3, 0.6, 0.05)], 0.035, gloss('#1c1014'), n=6)
    return v3(1.00, 1.92, ZB + 0.90 - 0.22 * down)


def puffin(up=1.0, wing=0.0, tilt=0.0, happy=False):
    """The man in Reykjavik."""
    k, w = felt('#2a2836', sheen=0.3), felt('#fffaf0', sheen=0.3)
    with at((6.35, 4.40, 8.42 + lerp(-1.45, 0.45, up)), (0, 0, -0.86)):
        with at((0, 0, 0), (0, tilt, 0)):
            ball((0, 0.05, 0.35), (0.92, 0.82, 1.30), k, n=32, m=22); ball((0, -0.20, 0.25), (0.74, 0.70, 1.12), w, n=30, m=20)
            for s in (-1, 1):
                if s > 0 and wing > 0: tube([(0.80, 0, 0.95), (1.30, -0.15, 1.35), (1.02, -0.55, 2.10)], [0.26, 0.24, 0.10], k, n=14, flat=(1.3, 0.55), side=(0, 1, 0))
                else: tube([(0.80 * s, 0, 0.95), (1.08 * s, -0.08, 0.30), (1.00 * s, -0.05, -0.55)], [0.24, 0.27, 0.10], k, n=14, flat=(1.3, 0.55), side=(0, 1, 0))
        with at((tilt * 0.9, -0.08, 1.92), (0.05, tilt * 1.3, 0), 0.94):
            ball((0, 0, 0), (0.86, 0.84, 0.84), k, n=34, m=24)
            for s in (-1, 1):
                ball((0.36 * s, -0.36, -0.02), (0.50, 0.52, 0.55), w, n=26, m=18)
                with at((0.50 * s, -0.79, 0.17), (0, 0, 0.55 * s)):
                    if happy: t = np.linspace(-1.1, 1.1, 9); tube(np.stack([np.sin(t) * 0.15, 0 * t - 0.05, np.cos(t) * 0.13 - 0.06], 1), 0.035, gloss('#140c12'), n=8, s=1)
                    else:
                        ball((0, 0.02, 0), (0.18, 0.09, 0.18), clay('#e0532a', rough=0.4), n=20, m=14); ball((0, -0.04, 0), (0.135, 0.085, 0.135), gloss('#140c12', rough=0.05, coat=1.0), n=20, m=14); ball((-0.05, -0.12, 0.06), 0.035, lampglow('#ffffff', 2.2), n=8, m=6)
            # the famous beak
            def bk(t0, t1, mat, g=1.0):
                R = []; a = np.linspace(0, TAU, 20, endpoint=False)
                for t in np.linspace(t0, t1, 5):
                    hh = 0.52 * (1 - t ** 1.7) + 0.03; ww = 0.23 * (1 - 0.72 * t); zc = -0.08 - 0.12 * t * t
                    R.append(np.stack([np.cos(a) * ww * g, np.full(20, -0.72 - 1.08 * t), zc + np.sin(a) * hh * g], 1))
                loft(R, mat)
            bk(0.0, 0.34, gloss('#4d6390', rough=0.3)); bk(0.33, 0.43, gloss('#ffd24a', rough=0.3), 1.05); bk(0.42, 1.0, gloss('#ee5a26', rough=0.25, coat=0.5))
            for t in (0.58, 0.74): bk(t, t + 0.035, gloss('#ffb05a', rough=0.3), 1.05)
            # good night, in Icelandic
            with at((-0.06, -1.60, -0.30), (0.10, -0.05, 0.80)):
              with at((-0.34, 0.10, -0.42)):
                box((0, -0.05, -0.42), (1.95, 0.05, 1.18), paint('#fff6dc', rough=0.9), bev=0.02)
                r = gloss('#d2452f', rough=0.6); box((0, -0.085, 0.10), (1.95, 0.02, 0.09), r, bev=0.005); box((0, -0.085, -0.95), (1.95, 0.02, 0.09), r, bev=0.005)
                m = gloss('#2a2440', rough=0.6); word('morse-word-goda', 0.56, (0, -0.09, -0.21)); word('morse-word-nott', 0.56, (0, -0.09, -0.66))


def act(down=0, lift=0.0, lean=0.0, a='pad', b='key', eyes='open', look=(0.55, -0.75), brow=(-0.25, 0.05), mouth='smile', gape=0.6, nod=0.12, turn=0.18, tilt=0.0, up=0.0, bird=None):
    if bird: puffin(**bird)
    knob = mkey(down)
    o = on(CX, D); coat = felt(NAVY); pj = cloth('#fff4e4', '#5f8fd0', 'stripes', (7, 1), wrinkle=1.2); gold = metal('#f0bf55', rough=0.2)
    with at(o):
        P = lambda p: np.asarray(p, float) - o
        for s in (-1, 1):
            e, f = leg((0.62 * s, -0.25, 2.62), (1.25 * s, -2.35, 0.44), (0.5 * s, -1, 0.5), pj, felt('#e0523f'), l=(1.75, 1.95), r=(0.66, 0.56, 0.52), s=0.01)
            slipper((1.25 * s, -2.35, 0.44), (0.30 * s, -1, 0.16 if s > 0 else 0.0))
        L = 0.42 * lean
        T = Trunk([(0, 0.05, 2.5), (0, 0, 3.4), (0.30 * L, 0.0, 4.5), (0.72 * L, 0.06, 5.45 + up), (0.92 * L, 0.08, 5.95 + up)], [1.34, 1.46, 1.38, 1.18, 0.56], coat, flat=(1.0, 0.80))
        T.patch(-19, 19, 0.70, 0.99, cloth('#fffaf0'), up=0.03, edge=lambda u, v, x, w: (x * (0.25 + 0.75 * v), w)); T.patch(-6, 6, 0.70, 0.97, felt('#c8302f'), up=0.07, edge=lambda u, v, x, w: (x * (1.0 - 0.35 * v), w))
        for s in (-1, 1):
            T.patch(6 * s, 44 * s, 0.62, 0.985, felt('#28407a'), up=0.09, thick=0.07, edge=lambda u, v, x, w, s=s: (s * (lerp(4, 21, v) + abs(u) * lerp(2, 25, sin(PI * min(1, v * 1.15)) ** 0.8)), w))
            for v in (0.40, 0.54): T.button(15 * s, v, 0.13, gold, up=0.03)
        for i, q in enumerate(('#d2452f', '#fff3dc', '#5fb0d8')):
            p = T.pt(rad(38 + i * 6.5), 0.685, 0.07)
            with at(m=basis(p, T.out(rad(38 + i * 6.5), 0.685), (0, 0, 1))): box((0, 0, 0), (0.15, 0.20, 0.05), felt(q), bev=0.01)
            ball(p + v3(0, -0.02, -0.17), (0.085, 0.04, 0.085), gold, n=14, m=8)
        hx = 1.12 * L + 0.02; hz = 7.28 + up - 0.10 * abs(lean); h0 = v3(hx, -0.20, hz)
        M = head(h0, 1.24, SK, rot=(nod, 0.13 * lean + tilt, turn), sk=Skull(jaw=0.10, cheek=0.10), eyes=eyes, look=look, iris='#3f7fb0', brow=brow, browc='#ffffff', browr=0.085, mouth=None, nose=(0.23, 0.27, 0.21), nz=-0.12, blush=0.7, lid=44, size=0.21,
             hair=lambda q: (comb(q, WHITE, hl=(42, 50, 92, 126), crown=(0.0, 0.45, 1), n=50, r=0.085, lift=0.07), beard(q, WHITE, length=0.40, n=34, r=0.092, top=117, spread=94), moustache(q, WHITE, w=0.40, drop=0.00, z=-0.25, r=0.075, curl=0.09), bearded_mouth(q, mouth, gape)), extra=phones)
        inv = lambda p: np.array(at.stack[-1].inverted() @ Vector([float(q) for q in p]))
        cl, cr = inv(M @ Vector((-1.42, 0.0, -0.10))), inv(M @ Vector((1.42, 0.05, -0.25)))
        # the lead, from his ear to the set
        j = P((RX - RW / 2 + 0.05, RF + 0.9, ZB + 1.2)); tube([cr, cr + v3(0.35, -0.10, -1.0), lerp(cr, j, 0.55) + v3(0, -0.15, -1.55), j + v3(-0.7, 0, -0.35), j], 0.045, gloss('#1c1014'), n=8, s=7)
        shl, shr = v3(-1.20 + 0.72 * L, 0.02, 5.45 + up), v3(1.20 + 0.72 * L, 0.02, 5.45 + up); cu = felt('#f0bf55')
        A = dict(mat=coat, skinhex=SK, l=(1.80, 1.75), r=(0.54, 0.48, 0.40), s=0.60, cuff=cu)
        # our left
        if a == 'pad': arm(shl, P((-2.52, 2.45, ZB + 0.40)), (-1, 0.1, -0.35), d=(-0.25, -0.85, -0.18), palm=(0.2, 0, -1), curl=(0.75, 0.75, 0.8, 0.85), side=1, thumb=0.8, **A); beam(P((-2.75, 1.62, ZB + 0.16)), P((-2.35, 2.05, ZB + 1.05)), 0.06, gloss('#f2b92e'))
        elif a == 'ear': arm(shl, cl + v3(-0.42, -0.25, -0.62), (-1, 0.2, -0.4), d=(0.42, 0.05, 0.9), palm=(1, 0.1, -0.2), curl=(0.35, 0.3, 0.35, 0.45), side=1, thumb=0.3, **A)
        elif a == 'salute':
            t = inv(M @ Vector((-0.62, -0.86, 0.52))); d = unit(v3(0.86, -0.10, 0.36)); arm(shl, t - d * 0.92, (-1, 0.1, 0.05), d=d, palm=(0.15, -0.55, -0.75), curl=(0.04, 0.02, 0.02, 0.06), side=1, thumb=0.2, spread=0.2, **A)
        else: arm(shl, shl + v3(-1.55, -1.25, 1.10), (-0.7, 0.2, -0.8), d=(-0.25, -0.2, 0.95), palm=(0.25, -1, 0), curl=0.1, side=1, thumb=0.1, spread=1.6, **A)
        # our right
        if b == 'key':
            k = P(knob); d = unit(v3(0.28, -0.72, -0.55 + 0.25 * lift)); w = k - d * 0.80 + v3(0, 0, 0.12 + 1.05 * lift); arm(shr, w, (1, 0.25, -0.15 + 0.5 * lift), d=d + v3(0, 0, 0.35 * lift), palm=(-0.1, -0.35, -1), curl=(0.35, 0.30, 0.62, 0.75) if not lift else (0.05, 0.25, 0.65, 0.8), side=-1, thumb=0.5, **A)
        elif b == 'point': arm(shr, shr + v3(1.35, -1.25, 1.15), (1, 0.1, -0.7), d=(0.12, -0.1, 1), palm=(-0.3, -1, 0), curl=(0.0, 0.95, 1, 1), side=-1, thumb=0.9, **A)
        elif b == 'rest': arm(shr, P((0.55, 2.30, ZB + 0.36)), (1, 0.1, -0.35), d=(-0.35, -0.8, -0.12), palm=(-0.1, 0, -1), curl=0.35, side=-1, thumb=0.4, **A)
        else: arm(shr, shr + v3(1.55, -1.25, 1.10), (0.7, 0.2, -0.8), d=(0.25, -0.2, 0.95), palm=(-0.25, -1, 0), curl=0.1, side=-1, thumb=0.1, spread=1.6, **A)


LAYERS = {
    'man': [
        dict(down=1, lean=-0.8, nod=0.24, eyes='closed', brow=(-0.1, -0.02), mouth='smile'),
        dict(lift=1, lean=1.0, nod=0.02, tilt=0.03, brow=(-0.3, 0.14)),
        dict(down=1, lean=0.9, nod=0.24, eyes='closed', brow=(-0.1, -0.02), mouth='smile'),
        dict(a='ear', b='rest', lean=0.7, tilt=0.14, nod=0.10, turn=0.34, eyes='closed', brow=(-0.35, 0.06)),
        dict(a='ear', b='point', lean=0.9, tilt=0.02, nod=-0.06, turn=0.22, eyes='wide', look=(0.9, 0.5), brow=(-0.3, 0.20), mouth='o', gape=0.4, up=0.10),
        dict(a='ear', b='point', lean=0.4, tilt=0.20, nod=0.02, turn=0.10, eyes='happy', brow=(-0.4, 0.18), mouth='laugh', gape=0.7, up=0.04),
        dict(a='up', b='up', lean=-0.9, tilt=-0.04, nod=-0.10, turn=0.62, eyes='wide', look=(0.8, 0.6), brow=(0.0, 0.26), mouth='o', gape=0.9, up=0.16),
        dict(a='salute', b='rest', lean=-0.1, tilt=0.0, nod=-0.10, turn=0.50, eyes='open', look=(0.8, 0.45), brow=(-0.15, 0.12), mouth='smile', up=0.22),
    ],
    'puffin': [dict(bird=dict(up=0.0)), dict(bird=dict(up=1.0, tilt=0.0)), dict(bird=dict(up=1.0, tilt=-0.10, wing=1, happy=True))],
}
