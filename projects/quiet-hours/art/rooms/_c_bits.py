"""Bits for the rooms of brief C (shower, fish, glasses, cradle, snorer, dog). Not a room.

There is one mouse. She gets everywhere.
"""
from props import *


def fresh():
    """Call first in build(): the kit remembers fonts of the room before, and Blender has thrown those away."""
    FONTS.clear()


def noshadow(f, *a, **k):
    """Build something that keeps its shadow to itself: for what swims or swings in front of a wall in a layer of its own."""
    old = set(into.now.objects); f(*a, **k)
    for o in set(into.now.objects) - old: o.visible_shadow = False


def mouse(o, k=1.0, turn=0.0, lean=0.0, nod=0.0, col='#b3a49c', eyes='open', look=0.0, paws=((-0.16, -0.36, 0.42), (0.16, -0.36, 0.42)), tail=1, extra=None, body=None, mouth=False):
    """Sitting up, about 1.2 high before `k`, nose towards us. `extra(head)` is called on the head's bench."""
    f = felt(col); pale = felt('#eaded2'); pk = clay('#e79a96', rough=0.55); ink = gloss('#150c12', rough=0.06, coat=1.0)
    with at(o, (0, lean, turn), k):
        ball((0, 0.06, 0.34), (0.34, 0.32, 0.38), f, n=22, m=14); ball((0, -0.10, 0.33), (0.23, 0.22, 0.28), pale, n=18, m=12)
        if body: body()
        for s in (-1, 1): ball((0.20 * s, -0.26, 0.05), (0.10, 0.17, 0.06), pk, n=12, m=8)
        if tail: tube([(0.10 * tail, 0.32, 0.08), (0.45 * tail, 0.40, 0.06), (0.72 * tail, 0.20, 0.07), (0.86 * tail, -0.08, 0.16)], [0.055, 0.05, 0.04, 0.02], pk, n=8, s=5)
        for s, p in zip((-1, 1), paws):
            tube([(0.25 * s, -0.10, 0.52), (0.30 * s, -0.26, 0.44), p], [0.085, 0.075, 0.06], f, n=8, s=4); ball(p, 0.07, pk, n=10, m=8)
        with at((0, -0.08, 0.86), (0.06 + nod, 0, 0)):
            ball((0, 0, 0), (0.30, 0.31, 0.27), f, n=24, m=16)
            tube([(0, -0.12, -0.05), (0, -0.40, -0.08)], [0.19, 0.075], f, n=14, s=4); ball((0, -0.485, -0.065), 0.062, pk, n=12, m=8)
            for s in (-1, 1):
                ball((0.27 * s, 0.03, 0.25), (0.22, 0.06, 0.22), f, rot=(0, 0, 0.25 * s), n=20, m=12); ball((0.27 * s, -0.025, 0.25), (0.155, 0.045, 0.155), pk, rot=(0, 0, 0.25 * s), n=18, m=10)
                if eyes == 'open':
                    ball((0.125 * s, -0.255, 0.065), 0.058, ink, n=14, m=10); ball((0.125 * s - 0.016, -0.306, 0.09), 0.014, lampglow('#ffffff', 2.0), n=8, m=6)
                else:
                    t = np.linspace(-1, 1, 7); up = 1 if eyes == 'happy' else -1
                    tube(np.stack([0.125 * s + t * 0.062, -0.285 - 0.0 * t, 0.06 + up * 0.03 * (1 - t * t)], 1), 0.013, ink, n=6, s=1)
                for q in (-0.5, 0.5): tube([(0.05 * s, -0.42, -0.08), (0.26 * s, -0.40, -0.09 + 0.07 * q)], 0.006, ink, n=5, s=2)
            if mouth: ball((0, -0.36, -0.165), (0.05, 0.04, 0.05), clay('#7a2030', rough=0.4), n=12, m=8)
            if extra: extra()


def flame(p, k=1.0, glow=9.0):
    """A candle flame, standing on p."""
    with at(p, (0, 0, 0), k):
        tube([(0, 0, 0.0), (0, 0, 0.10), (0.01, 0, 0.26), (0.03, 0, 0.50)], [0.055, 0.10, 0.08, 0.01], lampglow('#ffb340', glow), n=14, s=4)
        tube([(0, -0.06, 0.03), (0, -0.06, 0.12), (0, -0.05, 0.24)], [0.03, 0.055, 0.01], lampglow('#fff0b8', glow * 1.7), n=10, s=4)


def eye(c, r, out, look, lid=0.35, lidm=None, lash=False, shut=False, up=(0, 0, 1), iris=None):
    """out: which way the eye bulges, look: where it looks. lid 0 is wide open, 1 is shut."""
    out, up = unit(out), np.asarray(up, float); up = unit(up - out * np.dot(up, out)); side = np.cross(up, out); ink = clay('#24121a', rough=0.35, sss=0, lumps=0.2)
    B = basis(c, out, up)
    if shut:
        ball(c, r * 1.05, lidm, n=26, m=18); t = np.linspace(-1.1, 1.1, 11)
        tube([np.asarray(c) + r * 1.09 * (side * sin(q) + out * cos(q) * 0.95 + up * (0.34 * cos(q) - 0.42)) for q in t], [r * 0.06, r * 0.13, r * 0.15, r * 0.13, r * 0.06], ink, n=8, s=1)
    else:
        ball(c, r, gloss('#fffaf0', rough=0.10, coat=0.9), n=30, m=20)
        d = unit(unit(look) * 0.85 + out * 0.9)
        if iris:
            with at(m=basis(np.asarray(c) + d * r * 0.70, d)): ball((0, 0, 0), (r * 0.62, r * 0.62, r * 0.36), gloss(iris, rough=0.12, coat=0.8), n=24, m=12)
        with at(m=basis(np.asarray(c) + d * r * (0.80 if iris else 0.72), d)): ball((0, 0, 0), (r * (0.38 if iris else 0.52), r * (0.38 if iris else 0.52), r * 0.34), gloss('#120c14', rough=0.05, coat=1.0), n=24, m=12)
        ball(np.asarray(c) + d * r * 0.99 + up * r * 0.24 - side * r * 0.18, r * 0.12, lampglow('#ffffff', 2.2), n=10, m=8)
        a = rad(lerp(70, -10, lid)); q = np.linspace(0, PI / 2, 12)
        with at(m=basis(c, up * cos(a) - out * sin(a), out)): lathe([(cos(u) * r * 1.10, sin(u) * r * 1.10) for u in q], lidm, n=30)
    if lash:
        for k in (-0.75, -0.2, 0.35, 0.85):
            e = side * sin(k) + out * cos(k) * 0.9; h = -0.42 + 0.34 * cos(k) if shut else 0.55
            p = np.asarray(c) + unit(e + up * h) * r * 1.08; tube([p, p + (e * 0.34 + up * (-0.10 if shut else 0.30)) * r, p + (e * 0.62 + up * (0.02 if shut else 0.70)) * r], [r * 0.085, r * 0.07, r * 0.02], ink, n=6, s=3)


def rug(q, rx, ry, base, rings, thick=0.14):
    """An oval rug on the floor at q. rings: [(0..1, colour)] from the edge in."""
    E = lambda r, h, n: np.stack([q[0] + np.cos(np.linspace(0, TAU, n, endpoint=False)) * r * rx, q[1] + np.sin(np.linspace(0, TAU, n, endpoint=False)) * r * ry, np.full(n, h)], 1)
    loft([E(1.0, 0.0, 72), E(1.0, thick * 0.7, 72), E(0.96, thick, 72), E(0.02, thick, 72)], felt(base), cap=(False, True))
    for r, c in rings: ring(E(r, thick + 0.01, 88), 0.11, yarn(c, twist=5), s=1, side=(0, 0, 1))
