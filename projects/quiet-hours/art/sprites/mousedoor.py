"""The front doors of the mice: an arch sawn into the bricks, a step, a painted door and the room behind it.

The opening is 13.5 wide and stands on y = 0. The leaf has its hinge at x = 0, so that the game can swing it."""
from outdoor import *
from wall import oldpaint, brass, board, snowline, plush

R, H = 6.75, 8.6      # half the width of the opening, and where the round part begins (picture units)


def arch(r, h, foot=0.0, n=20, x0=0.0, d=0.0):
    """The outline of an arch, from the left foot over the top to the right foot, as places at depth d."""
    q = [(-r, foot)] + [(r * cos(PI - PI * i / n), -h - r * sin(PI * i / n)) for i in range(n + 1)] + [(r, foot)]
    return [E(x + x0, y, d) for x, y in q]


def flat(pts, d, mat, bev=0.02, **k): return slab([(p[0], p[2]) for p in pts], 0.08, mat, bev=bev, y=d, **k)


def room():
    """Lit from inside: the game does the rest."""
    flat(arch(R + 0.5, H, 1.0), 0.0, cloth('#ffd98a', '#f2a65a', 'stripe', k=(9, 1), weave=30, wrinkle=0.3), bev=0)
    board(-R - 0.5, -1.9, R + 0.5, 1.2, -0.05, 0.02, wood('#a8653a', axis=0), bev=0.01)
    board(-R - 0.5, -3.1, R + 0.5, -1.9, -0.03, 0.02, oldpaint('#fff3df', wear=0.1), bev=0.01)
    # a picture of the best thing there is
    board(-3.4, -12.6, 2.6, -8.2, -0.06, 0.0, brass(), bev=0.02); board(-2.7, -11.9, 1.9, -8.9, -0.075, -0.05, plush('#8fc7e8'), bev=0.0)
    a, b, c = E(-2.0, -9.3, -0.1), E(1.4, -9.3, -0.1), E(1.2, -11.3, -0.1); slab([(a[0], a[2]), (b[0], b[2]), (c[0], c[2])], 0.03, clay('#ffcf3d'), bev=0.01, y=-0.10)
    for x, y in ((-0.4, -9.8), (0.8, -10.3)): ball(E(x, y, -0.11), 0.028, clay('#d99a1c'), n=10, m=8)
    # a cotton reel to sit on, a coat hook with a scarf
    with at(E(4.6, 0.2, -0.22)): lathe([(0, 0), (0.17, 0), (0.17, 0.05), (0.11, 0.07), (0.12, 0.2), (0.11, 0.33), (0.17, 0.35), (0.17, 0.4), (0, 0.4)], oldpaint('#e8b27a', wear=0.1), n=20); lathe([(0.115, 0.075), (0.135, 0.2), (0.115, 0.325)], plush('#e8506a'), n=20)
    tube([E(4.7, -11.6, -0.06), E(4.9, -9.0, -0.09), E(4.6, -6.6, -0.07)], [0.05, 0.075, 0.06], plush('#7a5fd0'), n=10, s=5, flat=(1, 0.5))


def rim():
    p = arch(R + 0.55, H, 0.6, d=-0.10); tube(p, 0.095, oldpaint('#fff0d2', wear=0.34, axis=2), n=12, s=2, flat=(1, 1.3), side=(0, 1, 0), caps=(1, 1))
    # keystone: a heart
    c = E(0, -H - R - 0.6, -0.26); k = 0.155; q = [(16 * sin(t) ** 3, 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) for t in np.linspace(0, TAU, 26)[:-1]]
    slab([(c[0] + x / 16 * k, c[2] + z / 16 * k) for x, z in q], 0.10, gloss('#ef4a4a', rough=0.25), bev=0.03, y=c[1])
    # the step, with some snow on it
    board(-R - 1.9, 0.0, R + 1.9, 2.0, -0.42, 0.1, oldpaint('#c98f5e', wear=0.25, axis=0), bev=0.03)
    snowline(-R - 1.9, -R + 2.6, 0.0, -0.42, 0.02, lambda x: 1.5 + 0.4 * sin(x), seed=3); snowline(R - 2.2, R + 1.9, 0.0, -0.42, 0.02, lambda x: 1.3 + 0.4 * cos(x), seed=5)


def leaf():
    """Nearly white: the game paints it."""
    m = oldpaint('#fffaf0', under='#c9a07c', wear=0.22, near=0.05); flat(arch(R + 0.1, H, 0.2, x0=R), 0.02, m, bev=0.03)
    for x in (R - 2.3, R + 2.3): board(x - 0.16, -H - R * 0.88, x + 0.16, 0.0, 0.0, 0.03, plush('#6a5248'), bev=0.0)
    for y in (-3.0, -10.2): board(0.2, y - 0.55, 2 * R - 1.4, y + 0.55, -0.045, 0.03, m, bev=0.02)
    with at(E(R, -9.4 + 2.6, -0.03)): hoop(0.215, 0.05, brass(), m=26, axis='y')
    with at(E(R, -6.8, -0.01), (PI / 2, 0, 0)): lathe([(0, 0.02), (0.2, 0.02), (0.2, 0), (0, 0)], lampglow('#ffcf6a', 1.4), n=24)
    ball(E(2 * R - 1.7, -5.0, -0.09), 0.085, brass(), n=16, m=12)


SPRITES = {'mouse-room': dict(box=(-7.5, -17, 7.5, 1.4), ppu=12, make=room), 'mouse-frame': dict(box=(-9, -19, 9, 3), ppu=12, make=rim), 'mouse-leaf': dict(box=(-0.6, -16.4, 14.2, 1), ppu=12, make=leaf)}
