"""Every flat in the morning sun, with nobody in it.

    ./blender.sh daylight.py <room>[,<room>] [--draft]

Makes final/<room>/day.png (or out/day/<room>.png with --draft), and day-front.png (RGBA) where something stands in front of whoever lives there.
Who lives there, and what goes wherever they go, is written down in cutouts.py; the sun is in day.py. pack.py puts the small ones on one sheet and the big ones on their own.
"""
import sys, os, time, importlib, random, ast, math
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rooms')]
import day
from day import *
args = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
DRAFT = '--draft' in args
# (cutouts.py starts to work as soon as it is imported, so its list is read and not run)
src = open(os.path.join(kit.HERE, 'cutouts.py')).read(); tree = ast.parse(src)
WHO = eval(compile(ast.Expression(next(n.value for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'WHO')), 'WHO', 'eval'), {'long_dress': None, 'dict': dict})
# What is different by day: arguments for key() ...
SUN = {'astronomer': dict(side=1, k=1.15, top=1.6, turn=0.34, height=0.46), 'tent': {}}
# ... rooms that hang up their own lamps and never ask for the key, what is outside the window, what does not stay behind after all
OWN = ('tent',)
VIEW = {'astronomer-sky': 'astronomer-day', 'cradle-night': 'cradle-day'}
GONE = {'cradle': ['cradle', 'sam', 'noor'], 'plants': ['trap', 'miss']}
# ... and whose chair has gone to work with them: where it stood, how far it reaches
SEAT = {'accordion': lambda m: (on(m.CX, m.D + 6), 2.0), 'novelist': lambda m: ((-2.0, 4.0, 0), 2.9), 'morse': lambda m: (on(m.CX, m.D + 1), 1.7)}
WITH = {'leak': ['armchair', 'frog'], 'cello': ['chair'], 'piano': ['stool'], 'clock': [], 'shower': []}


def mark(m, name, tag):
    f = getattr(m, name)
    def g(*a, **k):
        old = {o.as_pointer() for o in bpy.data.objects}; r = f(*a, **k)
        for o in bpy.data.objects:
            if o.as_pointer() not in old: o[tag] = 1
        return r
    setattr(m, name, g)


for n in args[0].split(','):
    t0 = time.time(); q = float(opt('--scale', 0.6 if DRAFT else 4 / 3))
    sc = reset(int(round(1008 * q)), int(round(732 * q)), int(opt('--spp', 32 if DRAFT else 56)))
    m = importlib.import_module(n); by_day(m); Q = WHO[n]
    if n in SUN and n not in OWN:
        k0 = m.key; m.key = lambda *a, _k=k0, _s=SUN[n], **k: _k(**{**({'k': a[0]} if a else {}), **k, **_s})
    if hasattr(m, 'image'):
        i0 = m.image; m.image = lambda name, *a, _i=i0, **k: _i(VIEW.get(name, name), *a, **k)
    for f in GONE.get(n, []): setattr(m, f, lambda *a, **k: None)
    look = getattr(m, 'LOOK', {})
    if look: sc.view_settings.exposure = look.get('expo', 0.32)
    room_camera(None); random.seed(1)
    for f in Q.get('stay', []): mark(m, f, 'stay')
    for f in Q.get('only', []): mark(m, f, 'them')
    for f in Q.get('take', []):
        if isinstance(f, str): mark(m, f, 'take')
    for f in Q.get('front', []): mark(m, f, 'infront')
    for f in WITH.get(n, []): mark(m, f, 'take')
    with into('set'):
        m.build()
        if n in OWN: day.key(**SUN.get(n, {}))
    random.seed(2)
    with into('act'): m.act(**Q.get('gone', [{}])[0])
    S_, A_ = bpy.data.collections['set'], bpy.data.collections['act']; bpy.context.view_layer.update()
    for f in Q.get('take', []):
        if not isinstance(f, str):
            for o in S_.objects:
                if o.type == 'MESH':
                    c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
                    if (c - Vector(f[:3])).length < f[3]: o['take'] = 1
    if n in SEAT:
        (x, y, _), far = SEAT[n](m)
        for o in S_.objects:
            if o.type == 'MESH' and all(math.hypot(p.x - x, p.y - y) < far and p.z > -0.4 for p in (o.matrix_world @ Vector(b) for b in o.bound_box)): o['take'] = 1
    for o in [*S_.objects, *A_.objects]:
        if o.type == 'LIGHT': continue
        o.hide_render = (('them' in o if 'only' in Q else 'stay' not in o) if o.name in A_.objects else 'take' in o)
    if day.FRONT: only_the_sun()
    out = os.path.join(kit.HERE, 'out', 'day') if DRAFT else os.path.join(kit.HERE, 'final', n); os.makedirs(out, exist_ok=True)
    shoot(os.path.join(out, n + '.png' if DRAFT else 'day.png'))
    if Q.get('front') and not DRAFT:
        r = sc.render; r.film_transparent = True; r.image_settings.color_mode = 'RGBA'
        for o in [*S_.objects, *A_.objects]:
            if o.type != 'LIGHT' and o.visible_camera: o.visible_camera = 'infront' in o
        shoot(os.path.join(out, 'day-front.png'))
    print(f'## {n}: {time.time() - t0:.0f}s', flush=True)
