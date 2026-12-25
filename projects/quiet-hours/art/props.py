"""Furniture that more than one flat needs."""
from people import *

BACK = 80        # how deep the rooms are, in the game's units
SIDE = 9.7       # side walls stand this far from the middle
TOP = 12.75


def shell(wall, floor='planks', floorc='#8a5a3a', skirt='#f7efe0', side=None, ceil='#f4ead8', rep=(1.55, 1.25), deep=BACK, wainscot=None, floorrep=None, crown=True, wrough=0.9, skirth=0.75):
    """Floor, three walls and a ceiling. `wall` is a texture name or a material."""
    D = deep / 10; w = SIDE
    m = image(wall, rough=wrough, rep=rep, bump=0.25, spec=0.15) if isinstance(wall, str) and wall[0] != '#' else (paint(wall) if isinstance(wall, str) else wall)
    mk([(-w, D, 0), (w, D, 0), (w, D, TOP), (-w, D, TOP)], [(0, 1, 2, 3)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False)
    k = (D + 1) / (2 * w)
    for s in (-1, 1):
        V = [(s * w, -1.0, 0), (s * w, D, 0), (s * w, D, TOP), (s * w, -1.0, TOP)]; F = [(0, 1, 2, 3)] if s < 0 else [(3, 2, 1, 0)]
        U = [(0, 0), (k, 0), (k, 1), (0, 1)] if s < 0 else [(1 - k, 1), (1, 1), (1, 0), (1 - k, 0)]
        mk(V, F, side or m, uv=U, smooth=False)
    mk([(-w, -1, TOP), (w, -1, TOP), (w, D, TOP), (-w, D, TOP)], [(3, 2, 1, 0)], paint(ceil, rough=0.9), smooth=False)
    fl(floor, floorc, D, floorrep)
    sk = paint(skirt, rough=0.45)
    if skirth:
        box((0, D - 0.08, skirth / 2), (2 * w, 0.16, skirth), sk, bev=0.04); box((0, D - 0.12, skirth), (2 * w, 0.24, 0.10), sk, bev=0.04)
        for s in (-1, 1): box((s * (w - 0.08), D / 2 - 0.5, skirth / 2), (0.16, D + 1, skirth), sk, bev=0.04)
    if crown:
        cm = paint(crown if isinstance(crown, str) else ceil, rough=0.6)
        box((0, D - 0.14, TOP - 0.16), (2 * w, 0.28, 0.32), cm, bev=0.10)
        for s in (-1, 1): box((s * (w - 0.14), D / 2 - 0.5, TOP - 0.16), (0.28, D + 1, 0.32), cm, bev=0.10)


def fl(kind, col, D, rep=None):
    w = SIDE
    if kind == 'planks':
        rnd = random.Random(5); n = 13; q = 2 * w / n
        for i in range(n):
            y = -1.2
            while y < D:
                l = rnd.uniform(3.0, 6.5); y1 = min(D, y + l); c = mix(col, '#1c0a08' if rnd.random() < 0.5 else '#ffe0b0', rnd.uniform(0, 0.16))
                box((-w + (i + 0.5) * q, (y + y1) / 2, -0.1), (q - 0.035, y1 - y - 0.035, 0.2), wood(tuple(round(v, 3) for v in c), axis=1, rough=0.36, grain=0.8, coat=0.2), bev=0.02); y = y1
    elif kind == 'checks':
        a, b = col; n = rep or 10; q = 2 * w / n
        ma, mb = gloss(a, rough=0.28, coat=0.3), gloss(b, rough=0.28, coat=0.3)
        for i in range(n):
            for j in range(int(D / q) + 2): box((-w + (i + 0.5) * q, D - (j + 0.5) * q, -0.1), (q - 0.03, q - 0.03, 0.2), ma if (i + j) % 2 else mb, bev=0.025)
        box((0, D / 2, -0.16), (2 * w, D + 4, 0.2), paint('#7a6a5a'))
    else:
        mk([(-w, -1.2, 0), (w, -1.2, 0), (w, D, 0), (-w, D, 0)], [(0, 1, 2, 3)], kind if not isinstance(kind, str) else felt(col), uv=[(0, 0), (1, 0), (1, 0.5), (0, 0.5)], smooth=False)


def pendant(x, y, d, hexs='#f2c14a', r=1.15, k=2.0, power=330, warm='#ffd9a0', cord='#2a1a1a', shape='cone', metalc=None, bulbr=0.3):
    """A lamp on a string. (x, y) is where the rim shows up."""
    c = W(x, y, d); z = c[2]
    with at(c):
        tube([(0, 0, 0.8), (0, 0, TOP - z)], 0.035, gloss(cord), n=6)
        if shape == 'cone': prof = [(r, 0.0), (r * 1.01, 0.04), (0.26, 0.86), (0.20, 0.92), (0.0, 0.93)]
        elif shape == 'dome': prof = [(r * cos(u), r * 0.85 * sin(u)) for u in np.linspace(0, PI / 2, 14)]
        else: prof = [(r * 0.9, 0), (r, 0.3), (r * 0.75, 0.75), (0.2, 0.95), (0, 0.96)]
        o = lathe(prof, paint(hexs, rough=0.35, coat=0.3) if not metalc else metal(metalc), n=48)
        m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = 0.05; m.offset = -1
        lathe([(0.12, 0.85), (0.15, 0.95), (0.12, 1.12), (0.0, 1.13)], gloss('#2a1a1a'), n=16)
        ball((0, 0, 0.02), bulbr, lampglow('#ffe6b0', 14), n=20, m=14)
        lathe([(r * 0.92, 0.05), (0.24, 0.80)], lampglow('#ffcf80', k), n=40)
        bulb((0, 0, -0.35), warm, power, 0.35)


def framed(c, w, h, tex, frame='#7a4a2e', fw=0.16, rot=0.0, d=None, mat='wood', mount=None):
    """A picture on the back wall."""
    y = (BACK / 10 - 0.10) if d is None else d
    with at((c[0], y, c[2]), (rad(-2), 0, 0)), at((0, 0, 0), (0, rot, 0)):
        m = wood(frame, axis=0) if mat == 'wood' else (metal(frame) if mat == 'metal' else paint(frame))
        for s in (-1, 1):
            box((0, -0.06, s * (h / 2 + fw / 2 - 0.02)), (w + fw * 2 - 0.02, 0.18, fw), m, bev=0.05)
            box((s * (w / 2 + fw / 2 - 0.02), -0.06, 0), (fw, 0.18, h), m, bev=0.05)
        if mount: card((0, 0.02, 0), w, h, paint(mount, rough=0.9)); card((0, 0.0, 0), w * 0.74, h * 0.76, image(tex, rough=0.8))
        else: card((0, 0.0, 0), w, h, image(tex, rough=0.8))


def shelf(x0, x1, y, col='#8f5a3a', depth=1.5, thick=0.2, back=BACK, brackets=True):
    """A board on the back wall, its front edge between x0 and x1 at picture height y. Returns the middle of the board and the height of its top."""
    d = back - depth * 10; a, b = W(x0, y, d), W(x1, y, d); z = a[2]
    m = wood(col, axis=0)
    box(((a[0] + b[0]) / 2, back / 10 - depth / 2, z), (b[0] - a[0], depth, thick), m, bev=0.05)
    if brackets:
        for q in (0.12, 0.88):
            x = lerp(a[0], b[0], q); box((x, back / 10 - depth * 0.38, z - 0.22), (0.14, depth * 0.72, 0.26), m, bev=0.05); box((x, back / 10 - 0.1, z - 0.42), (0.14, 0.2, 0.7), m, bev=0.05)
    return (a[0] + b[0]) / 2, z + thick / 2


def key(k=1.0, warm='#ffe6c8', cool='#9fb4ff', side=-1, fill=1.0, top=1.0, low=1.0):
    """The big soft lamps in front of the stage."""
    soft((side * 10, -13, 15), (0, 3.0, 4.4), 6, warm, 3000 * k)
    soft((-side * 13, -11, 8), (0, 4, 4.5), 8, cool, 900 * fill)
    soft((0, 2.2, TOP - 0.1), (0, 3.2, 0), (11, 5), '#ffe9cf', 420 * top)
    soft((side * 2, -15, 2.6), (0, 4, 2.6), (12, 4), '#ffe9d6', 700 * low)
