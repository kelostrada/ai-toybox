"""The same flats, the morning after: lamps off, and the sun comes in.

    import broom as N                # a flat, the way it is at night
    by_day(N)                        # from now on its lamps are off
    N.build()                        # the same set, but key() is sunshine

daylight.py does this for all of them.
"""
import sys
import kit, people, props
from props import *

_bulb, _soft, _spot, _lampglow, _shadeglow = kit.bulb, kit.soft, kit.spot, kit.lampglow, kit.shadeglow


def bulb(c, hex, power, r=0.25): return _bulb(c, hex, power * 0.015, r)
def soft(c, to, size, hex, power, spread=180): return _soft(c, to, size, mix(hex, '#f4f8ff', 0.7), power * 0.30, spread)
def spot(c, to, hex, power, angle=60, blend=0.5, r=0.3): return _spot(c, to, hex, power * 0.06, angle, blend, r)
def lampglow(hex, k=6.0, hex2=None): return _lampglow(mix(hex, '#fff6e6', 0.45), min(0.34, 0.06 * k)) if k > 1.2 else _lampglow(hex, k * 0.5)
def shadeglow(hex, k=2.0, z0=0.0, z1=1.0, pleats=0): return _shadeglow(hex, min(0.16, k * 0.07), z0, z1, pleats)


def key(k=1.0, warm='#ffe6c8', cool='#9fb4ff', side=-1, fill=1.0, top=1.0, low=1.0, sun=1.0, bars=True, height=0.40, turn=0.52, dim=1.0):
    """Morning. The sky over the street, the light the snow throws back, and the sun, which comes in through the window and lands on the wall."""
    kit.world('#cfe0ff', 0.22)
    _soft((side * 7, -14, 14), (0, 3.0, 4.6), (15, 9), '#e6eeff', 1900 * k * dim)
    _soft((-side * 13, -11, 8), (0, 4, 4.5), 9, '#dfe9ff', 1000 * fill * dim)
    _soft((0, -15, 0.6), (0, 4, 3.6), (18, 5), '#eef3ff', 800 * low * dim)
    _soft((0, 2.2, TOP - 0.1), (0, 3.2, 0), (11, 5), '#f4f6ff', 260 * top * dim)
    if sun <= 0: return
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = 7.0 * sun; d.color = lin('#ffe2ac')[:3]; d.angle = rad(1.6)
    o = bpy.data.objects.new('sun', d); o.rotation_euler = Vector((-side * turn, 1.0, -height)).to_track_quat('-Z', 'Y').to_euler(); into.now.objects.link(o)
    # the front of the house, which only the sun can see
    m = paint('#808080'); y = -1.35; q = []
    x0, x1, z0, z1 = -7.9, 7.9, 1.2, 12.2
    for c, s in (((-20 + x0, y, 6), (40, 0.1, 80)), ((20 + x1, y, 6), (40, 0.1, 80)), ((0, y, z0 - 20), (x1 - x0, 0.1, 40)), ((0, y, z1 + 20), (x1 - x0, 0.1, 40))): q.append(box(c, s, m, bev=0))
    if bars:
        for c, s in (((0, y, 6), (0.42, 0.1, 14)), ((0, y, 7.0), (x1 - x0, 0.1, 0.42))): q.append(box(c, s, m, bev=0))
    for b in q:
        for a in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter'): setattr(b, a, False)
        b['front'] = 1; FRONT.append(b)


FRONT = []


def only_the_sun():
    """The front of the house stops the sun and nothing else. (When all the lamps are there.)"""
    col = bpy.data.collections.new('front')
    for b in FRONT: col.objects.link(b)
    for c in col.collection_objects: c.light_linking.link_state = 'EXCLUDE'
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type != 'SUN': o.light_linking.blocker_collection = col
    FRONT.clear()


DAY = dict(bulb=bulb, soft=soft, spot=spot, lampglow=lampglow, shadeglow=shadeglow, key=key)


def by_day(*rooms):
    """Every lamp these flats know about goes off."""
    for m in [kit, people, props, *rooms, *[sys.modules[n] for n in ('_b_bits', '_c_bits') if n in sys.modules]]:
        for n, f in DAY.items():
            if hasattr(m, n): setattr(m, n, f)
