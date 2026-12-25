"""The rooms, for the game, without wasting any light:   ./blender.sh final.py <room>[,<room>] [--spp 40] [--more]

Every pose changes only a part of the picture. So each one is rendered tiny first, compared with the resting picture, and then only the
part that changed is rendered at full size and laid over the rest. The result in final/<room>/ is the same as with shoot.py --final.
"""
import sys, os, time, importlib, json, subprocess
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rooms')]
import numpy as np
import kit, props
from props import *
args = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
SPP, K, TINY = int(opt('--spp', 40)), float(opt('--scale', 4 / 3)), 0.25


def pixels(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]


def put(path, a):
    h, w = a.shape[:2]; im = bpy.data.images.new('x', w, h, alpha=False); im.pixels.foreach_set(a[::-1].astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)


for n in args[0].split(','):
    t0 = time.time(); m = importlib.import_module(n); L = getattr(m, 'LAYERS', {}); every = [f'{k}-{i}' for k in L for i in range(len(L[k]))]
    out = os.path.join(kit.HERE, 'final', n); os.makedirs(out, exist_ok=True)
    if '--more' in args and all(os.path.exists(os.path.join(out, f + '.png')) for f in ['base'] + every): print(f'## {n}: already there', flush=True); continue
    kw = lambda f: {} if f == 'base' else L[f.rsplit('-', 1)[0]][int(f.rsplit('-', 1)[1])]
    W, H = int(round(1008 * K)), int(round(732 * K)); sc = reset(W, H, SPP, **getattr(m, 'LOOK', {})); r = sc.render
    room_camera(getattr(m, 'FSTOP', None), getattr(m, 'FOCUS', 38)); random.seed(1)
    with into('set'): m.build()
    json.dump({'layers': {k: len(v) for k, v in L.items()}, 'cut': getattr(m, 'CUT', {})}, open(os.path.join(kit.HERE, 'out', n + '.json'), 'w'))
    # small ones first
    w, h = int(W * TINY), int(H * TINY); r.resolution_x, r.resolution_y = w, h; sc.cycles.samples = 24; small = {}
    for f in ['base'] + every:
        clear('act'); random.seed(2)
        with into('act'): m.act(**kw(f))
        p = f'/tmp/qh-tiny-{os.getpid()}.png'; shoot(p); small[f] = pixels(p)[..., :3]; os.remove(p)
    t1 = time.time(); r.resolution_x, r.resolution_y = W, H; sc.cycles.samples = SPP; base = None; area = 0
    for f in ['base'] + every:
        clear('act'); random.seed(2); path = os.path.join(out, f + '.png')
        if f != 'base':
            d = np.abs(small[f] - small['base']).max(2); d = sum(np.roll(np.roll(d, i, 0), j, 1) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)) / 25; on = d > 0.032
            cut = getattr(m, 'CUT', {}).get(f.rsplit('-', 1)[0])
            if cut is not None and len(cut) == 4: q = w / 168; k = np.zeros_like(on); k[max(0, int(cut[1] * q) - 2):int(cut[3] * q) + 3, max(0, int(cut[0] * q) - 2):int(cut[2] * q) + 3] = True; on &= k
            # blocks of 8 x 8 in which something really happens
            B = 8; bh, bw = -(-h // B), -(-w // B); n8 = np.array([[on[j * B:(j + 1) * B, i * B:(i + 1) * B].sum() for i in range(bw)] for j in range(bh)]); y, x = np.where(n8 >= 7)
            if not len(x): put(path, base); continue
            x0, x1, y0, y1 = max(0, x.min() * B - 7) / w, min(w, (x.max() + 1) * B + 7) / w, max(0, y.min() * B - 7) / h, min(h, (y.max() + 1) * B + 7) / h; area += (x1 - x0) * (y1 - y0)
            r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
        else: r.use_border = False
        with into('act'): m.act(**kw(f))
        shoot(path)
        if f == 'base': base = pixels(path)
        else:
            a = pixels(path); X0, X1, Y0, Y1 = int(np.ceil(x0 * W)) + 2, int(x1 * W) - 2, int(np.ceil(y0 * H)) + 2, int(y1 * H) - 2; b = base.copy(); b[Y0:Y1, X0:X1] = a[Y0:Y1, X0:X1]; put(path, b)
    print(f'## {n}: {len(every) + 1} pictures in {time.time() - t0:.0f}s (small ones {t1 - t0:.0f}s, {area / max(1, len(every)):.0%} of the picture each)', flush=True)
