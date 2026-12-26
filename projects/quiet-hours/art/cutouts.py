"""The people on their own, and their rooms without them: for everything silly.

    ./blender.sh cutouts.py <room>[,<room>] [--draft] [--only gone,rest,...]

Makes, next to the other pictures of a room (final/<room>/, or out/cut/<room>/ with --draft):
    gone-0.png ...      the room when whoever lives there has just left it (laid over the resting picture like any other pose)
    cut-<name>.png      whoever lives there and nothing else, on nothing (RGBA), where they are in the room
    front.png           what stands in front of them (RGBA), if anything does
and out/<room>-cut.json with where their faces are. pack.py puts them on the sheet of the room.

WHO says for every room
    stay   what act() makes that is not them and stays behind (names of functions in the room's file)
    only   or the other way round: the functions that make them, and everything else stays
    take   parts of the set that go wherever they go: functions, or (x, y, z, r) for everything around that point
    gone   how the rest of act() stands when they have left (a list, one picture each)
    front  parts of the set that are in front of them
    moods  faces the room itself never needed: name -> (which pose it is like, what is different)
    more   something to add to the cut-outs that nobody ever saw while they sat behind their table
    cuts   the pictures: name -> what to say to act() (and `_`: only what these functions make, if it is somebody else for once)
"""
import sys, os, time, importlib, json
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rooms')]
import numpy as np
import kit, people, props
from props import *
from people import *
from bpy_extras.object_utils import world_to_camera_view
args = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
DRAFT = '--draft' in args
ONLY = opt('--only', '')
SPP = 24 if DRAFT else 40
KG, KC, TINY = (0.5, 0.5, 0.25) if DRAFT else (4 / 3, 1.0, 0.25)          # the empty room matches the other pictures of the room (8 to the unit), the people get 6


def long_dress():
    """Madame Duval, from the table down."""
    import glasses as M
    vel = felt(M.DRESS, scale=0.8, sheen=0.9)
    with at(on(84, M.D)):
        tube([(0, 0.05, 3.0), (0, 0.05, 2.2), (0, 0.02, 1.2), (0, 0, 0.55)], [1.18, 1.36, 1.62, 1.92], vel, n=48, s=6, flat=(1.0, 0.80), side=(1, 0, 0))
        for s in (-1, 1): shoe((0.62 * s, -0.55, 0.36), (0.25 * s, -1, -0.02), gloss('#c8324a', rough=0.2), sole=paint('#4a2030'), s=0.86)


WHO = {
    'accordion': dict(stay=['kettle'], cuts={'rest': {}, 'wow': dict(w=2.0, sway=0.2, surprise=1), 'glad': dict(w=3.4, sway=-0.6, surprise=2)}),
    'astronomer': dict(cuts={'rest': {}, 'wow': dict(gag=1), 'glad': dict(gag=3)}),
    'bass': dict(cuts={'rest': {}, 'wow': dict(hands='up', sway=-0.6, nod=-0.10, tilt=-0.08, turn=0.30, eyes='wide', look=(0.2, 0.1), brow=(0, 0.26), mouth='o', gape=1.0, lift=0.10), 'glad': dict(hands='up', sway=0.5, nod=0.02, tilt=0.20, turn=0.10, eyes='happy', brow=(-0.3, 0.14), mouth='laugh', gape=0.8)}),
    'broom': dict(only=['osgood'], gone=[dict(alone='lean')], moods=dict(fright=('shout', dict(eyes='wide', look=(0.1, 0.1), brow=(-0.75, 0.42), mouth='o', gape=1.0)), joy=('shout', dict(eyes='happy', brow=(-0.35, 0.22), mouth='laugh', gape=0.9, rot=(0.02, 0.14, 0.12)))), cuts={'rest': {}, 'wow': dict(pose='fright'), 'glad': dict(pose='joy'), 'angry': dict(pose='shout')}),
    'cello': dict(only=['wren'], cuts={'rest': {}, 'wow': dict(look='fridge'), 'glad': dict(look='happy', wave=True)}),
    'clock': dict(only=['man'], take=['bedstead'], cuts={'rest': {}, 'wow': dict(fright=1), 'glad': dict(nap=1)}),
    'cradle': dict(only=['cradle'], gone=[dict(mode='up'), dict(mode='laugh')], cuts={'rest': {}, 'wow': dict(mode='up'), 'glad': dict(mode='laugh'), 'folks': dict(_=['sam', 'noor'], mode='phew'), 'folks-wow': dict(_=['sam', 'noor'], mode='up')}),
    'dog': dict(cuts={'rest': {}, 'wow': dict(p='tilt'), 'glad': dict(p='grin')}),
    'fish': dict(only=['dad'], cuts={'rest': {}, 'wow': dict(dwag=0.1, dgape=1.0, dup=1.0, dlook='us'), 'glad': dict(dwag=-0.4, dgape=0.25, dup=0.4, dlook='us')}),
    'ghost': dict(stay=['mini'], cuts={'rest': {}, 'wow': dict(gag=1), 'glad': dict(idle=1)}),
    'glasses': dict(stay=['goblet'], front=['table', 'goblet', 'mouse'], more=long_dress, cuts={'rest': {}, 'wow': dict(mode='hic'), 'glad': dict(mode='giggle')}),
    'gramophone': dict(stay=['horn', 'cat'], cuts={'rest': {}, 'wow': dict(turn=20, rise=1.05, lean=0.06, step=-1, him=dict(mouth='o', gape=0.5, brow=(-0.2, 0.2)), her=dict(mouth='laugh', gape=0.9, brow=(-0.3, 0.16))), 'glad': dict(how='twirl', dx=-4)}),
    'knitter': dict(only=['pia'], cuts={'rest': {}, 'wow': dict(mood='what'), 'glad': dict(mood='joy')}),
    'leak': dict(stay=['ceil_and_duck'], cuts={'rest': {}, 'wow': dict(gag=1), 'glad': dict(k=0)}),
    'morse': dict(stay=['mkey', 'puffin'], front=['bench', 'wireless', 'lantern'], cuts={'rest': {}, 'wow': dict(a='up', b='up', lean=-0.2, tilt=-0.04, nod=-0.10, turn=0.2, eyes='wide', look=(0.1, 0.1), brow=(0.0, 0.26), mouth='o', gape=0.9, up=0.16), 'glad': dict(a='up', b='up', lean=0.2, tilt=0.12, nod=0.02, turn=0.10, eyes='happy', brow=(-0.4, 0.18), mouth='laugh', gape=0.8, up=0.10)}),
    'novelist': dict(only=['writer'], cuts={'rest': {}, 'wow': dict(state='fright'), 'glad': dict(state='sorry')}),
    'piano': dict(only=['man'], cuts={'rest': {}, 'wow': dict(lh=0.35, rh=0.45, lean=-0.35, nod=-0.22, flop=-0.2, face='stare'), 'glad': dict(clap=1.0, lean=0.05, nod=-0.10, tilt=0.10, face='bravo')}),
    'pingpong': dict(only=['twin'], cuts={'rest': {}, 'wow': dict(L='sad', R='gulp'), 'glad': dict(L='glad', R='glad')}, split=84),
    'plants': dict(only=['miss'], cuts={'rest': {}, 'wow': dict(chest=(0.0, 0, 5.12), neck=(-0.05, 0, 6.38), hd=(-0.02, -0.15, 7.58), hr=(0.0, -0.14, 0.20), bot=(1.95, -0.95, 4.95), btilt=-0.05, eyes='wide', look=(0.1, 0.0), mouth='o', gape=0.80, brow=(-0.5, 0.26)), 'glad': dict(chest=(-0.10, 0, 5.12), neck=(-0.28, 0.05, 6.36), hd=(-0.42, 0.0, 7.60), hr=(-0.26, -0.18, 0.22), bot=(1.9, -0.95, 4.72), btilt=0.22, eyes='happy', mouth='laugh', gape=1.0, brow=(-0.4, 0.20))}),
    'shower': dict(take=['tub'], cuts={'rest': {}, 'wow': dict(sw=-1.7, sing=1.0), 'glad': dict(mode='tada')}),
    'snorer': dict(stay=['clock', 'sheep'], take=['bed', (-5.75, 4.6, 3.75, 0.9)], cuts={'rest': {}, 'wow': dict(br=1.0), 'glad': dict(br=0.30, whew=1.0)}),
    'tap': dict(only=['lou'], cuts={'rest': {}, 'wow': dict(pose='sock'), 'glad': dict(pose='tip')}),
    'tent': dict(take=['tent'], cuts={'rest': {}, 'wow': dict(who='roar', bear=0.26, bearup=True), 'glad': dict(who='out', bear=0.1, shh=False, eyes='happy', mouth='laugh', gape=0.8, hr=(0.0, -0.10, 0.0))}),
    'trumpet': dict(stay=['quietdoor', 'cat', 'coat'], cuts={'rest': {}, 'wow': dict(gag=1), 'glad': dict(gag=2)}),
}


def pixels(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]


def put(path, a, alpha=False):
    h, w = a.shape[:2]; im = bpy.data.images.new('x', w, h, alpha=alpha); im.pixels.foreach_set(a[::-1].astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)


def mark(m, name, tag):
    """Whatever this function of the room makes from now on carries a label."""
    f = getattr(m, name)
    def g(*a, **k):
        old = {o.as_pointer() for o in bpy.data.objects}; r = f(*a, **k)
        for o in bpy.data.objects:
            if o.as_pointer() not in old: o[tag] = 1
        return r
    setattr(m, name, g)


FACES = []
_head = people.head


def head_(c, r, *a, **k):
    p = Vector(kit.here(v3(*c))); s = kit.at.stack[-1].to_scale()[0]; FACES.append((p, r * s)); return _head(c, r, *a, **k)


def seen(p, r):
    """Where that is in the picture."""
    sc = bpy.context.scene; q = world_to_camera_view(sc, sc.camera, p); e = world_to_camera_view(sc, sc.camera, p + Vector((r, 0, 0))); return [round(168 * q.x, 2), round(122 * (1 - q.y), 2), round(168 * abs(e.x - q.x), 2)]


for n in args[0].split(','):
    t0 = time.time(); m = importlib.import_module(n); Q = WHO[n]; people.head = head_
    if hasattr(m, 'head'): m.head = head_
    out = os.path.join(kit.HERE, 'out', 'cut', n) if DRAFT else os.path.join(kit.HERE, 'final', n); os.makedirs(out, exist_ok=True)
    W0, H0 = int(round(1008 * KG)), int(round(732 * KG)); sc = reset(W0, H0, SPP, **getattr(m, 'LOOK', {})); r = sc.render; r.use_persistent_data = False
    room_camera(getattr(m, 'FSTOP', None), getattr(m, 'FOCUS', 38)); random.seed(1)
    for k, (like, new) in Q.get('moods', {}).items(): m.POSE[k] = {**m.POSE[like], **new}
    if hasattr(m, 'shell'): mark(m, 'shell', 'shell')
    for f in Q.get('stay', []): mark(m, f, 'stay')
    for f in Q.get('only', []): mark(m, f, 'them')
    for f in Q.get('take', []):
        if isinstance(f, str): mark(m, f, 'take')
    for f in Q.get('front', []): mark(m, f, 'front')
    for f in sorted({g for kw in Q['cuts'].values() for g in kw.get('_', ())}): mark(m, f, 'by_' + f)
    NOW = [None]
    with into('set'): m.build()
    S_, A_ = bpy.data.collections['set'], bpy.data.collections['act']; bpy.context.view_layer.update()
    for f in Q.get('take', []):
        if not isinstance(f, str):
            for o in S_.objects:
                if o.type == 'MESH':
                    c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
                    if (c - Vector(f[:3])).length < f[3]: o['take'] = 1

    def them(o): return (any('by_' + f in o for f in NOW[0]) if NOW[0] else 'them' in o if 'only' in Q else 'stay' not in o) and o.type != 'LIGHT'

    def pose(kw, how, more=False):
        """how: all, gone (without them), cut (only them), front"""
        clear('act'); random.seed(2); FACES.clear(); kw = dict(kw); NOW[0] = kw.pop('_', None)
        with into('act'):
            m.act(**kw)
            if more and 'more' in Q:
                old = {o.as_pointer() for o in A_.objects}; Q['more']()
                for o in A_.objects:
                    if o.as_pointer() not in old: o['them'] = 1
        for o in [*S_.objects, *A_.objects]:
            if o.type == 'LIGHT': continue
            t = (them(o) if o.name in A_.objects else 'take' in o)
            # on their own they are lit as if there were no table, no armchair and no telescope in the way
            for a, v in zip(RAYS, WAS.get(o.name) or [getattr(o, a) for a in RAYS]): setattr(o, a, v and (how != 'cut' or t or 'shell' in o))
            o.hide_render = how in ('gone', 'front') and t
            if o.name not in OFF: o.visible_camera = True if how in ('all', 'gone') else t if how == 'cut' else 'front' in o
        r.film_transparent = how in ('cut', 'front'); r.image_settings.color_mode = 'RGBA' if r.film_transparent else 'RGB'
    OFF = {o.name for o in S_.objects if o.type != 'LIGHT' and not o.visible_camera}; RAYS = ('visible_shadow', 'visible_diffuse', 'visible_glossy'); WAS = {o.name: [getattr(o, a) for a in RAYS] for o in S_.objects if o.type != 'LIGHT'}

    def small(kw, how, more=False):
        pose(kw, how, more); r.use_border = False; r.resolution_x, r.resolution_y = int(1008 * TINY), int(732 * TINY); sc.cycles.samples = 16
        p = f'/tmp/qh-tiny-{os.getpid()}.png'; shoot(p); a = pixels(p); os.remove(p); return a

    def big(on_, k, path):
        """Only the part where something is."""
        h, w = on_.shape; y, x = np.where(on_)
        if not len(x): return None
        x0, x1, y0, y1 = max(0, x.min() - 5) / w, min(w, x.max() + 6) / w, max(0, y.min() - 5) / h, min(h, y.max() + 6) / h
        r.resolution_x, r.resolution_y = int(round(1008 * k)), int(round(732 * k)); sc.cycles.samples = SPP
        r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0; shoot(path); r.use_border = False; return x0, y0, x1, y1

    do = lambda f: not ONLY or f in ONLY.split(',')
    J = os.path.join(kit.HERE, 'out', n + '-cut.json'); info = json.load(open(J)) if os.path.exists(J) else {}; info['gone'] = len(Q.get('gone', [{}])); info.setdefault('cuts', {}); info['front'] = 'front' in Q; info['split'] = Q.get('split')
    base = None if DRAFT else pixels(os.path.join(kit.HERE, 'final', n, 'base.png'))
    if do('gone'):
        tiny0 = small({}, 'all')[..., :3]
        for i, kw in enumerate(Q.get('gone', [{}])):
            d = np.abs(small(kw, 'gone')[..., :3] - tiny0).max(2); d = sum(np.roll(np.roll(d, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9; path = os.path.join(out, f'gone-{i}.png'); b4 = big(d > 0.03, KG, path)
            a = pixels(path); H, W1 = a.shape[:2]; X0, Y0, X1, Y1 = int(np.ceil(b4[0] * W1)) + 2, int(np.ceil(b4[1] * H)) + 2, int(b4[2] * W1) - 2, int(b4[3] * H) - 2
            b = (base if base is not None else np.ones_like(a) * 0.5).copy(); b[Y0:Y1, X0:X1] = a[Y0:Y1, X0:X1]; b[..., 3] = 1; put(path, b)
    for k, kw in Q['cuts'].items():
        if not do(k): continue
        s = small(kw, 'cut', True); big(s[..., 3] > 0.004, KC, os.path.join(out, f'cut-{k}.png')); info['cuts'][k] = {'face': [seen(*f) for f in FACES]}
    if 'front' in Q and do('front'):
        s = small(Q.get('gone', [{}])[0], 'front'); big(s[..., 3] > 0.004, KG, os.path.join(out, 'front.png'))
    if not DRAFT or not os.path.exists(J): json.dump(info, open(J, 'w'))
    people.head = _head
    print(f'## {n}: {time.time() - t0:.0f}s, faces {[(k, v["face"]) for k, v in info["cuts"].items()]}', flush=True)
