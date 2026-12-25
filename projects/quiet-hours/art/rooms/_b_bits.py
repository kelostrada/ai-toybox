"""Shared by piano, cello, tap, broom, knitter and pingpong."""
from props import *


def arm(a, b, hint, mat, skinhex, l=(1.75, 1.65), r=(0.50, 0.44, 0.36), d=None, palm=(0, 0, -1), s=0.5, curl=0.45, side=1, cuff=None, thumb=0.5, spread=1.0):
    """people.arm, except that the sleeve ends in the cuff and the whole hand comes out of it."""
    a = np.asarray(a, float); e, b0 = bend(a, b, l[0], l[1], hint); u = unit(b0 - e); q = r[2]; b1 = b0 - u * q * 0.66; fl = clay(skinhex, scale=0.9)
    tube([a, lerp(a, e, 0.55), lerp(a, e, 0.94) + (lerp(e, b1, 0.06) - e) * 0.5, lerp(e, b1, 0.45), b1], [r[0], r[0] * 0.95, r[1], lerp(r[1], q, 0.55), q], mat, n=22, s=6, caps=(1, 0.2))
    with at(m=basis(b1, u)): lathe([(q * 0.80, -0.18), (q * 1.12, -0.17), (q * 1.22, -0.02), (q * 1.20, 0.14), (q * 1.02, 0.22), (q * 0.6, 0.20), (0, 0.18)], cuff or mat, n=28, s=2)
    d = u if d is None else unit(d)
    tube([b1 + u * 0.05, b0 - u * 0.04, b0 + d * 0.22 * s], [0.30 * s, 0.31 * s, 0.33 * s], fl, n=14, s=3); hand(b0 + d * 0.02, d, palm, s, fl, curl=curl, side=side, thumb=thumb, spread=spread)
    return e, b0


def seat(foot, r, rot, neck):
    """Where a tilted head has to be, so that the foot of its neck still stands in the collar."""
    return np.asarray(foot, float) - np.array(Euler([float(q) for q in rot], 'XYZ').to_matrix() @ Vector((0, 0.16, -1.0 - neck))) * r


def unmirror(objs):
    """On a mirrored bench kit.mk mixes up u and v. Put them back, or everything striped turns a quarter."""
    for o in objs:
        me = o.data
        if not isinstance(me, bpy.types.Mesh) or not me.uv_layers: continue
        n = len(me.loops); a = np.empty(n * 2, np.float32); l = me.uv_layers[0]; l.data.foreach_get('uv', a); a = a.reshape(-1, 2)[:, ::-1]
        ls, lt = np.empty(len(me.polygons), np.int32), np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt)
        l.data.foreach_set('uv', np.ascontiguousarray(a[2 * np.repeat(ls, lt) + np.repeat(lt, lt) - 1 - np.arange(n)]).ravel())
