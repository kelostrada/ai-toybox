"""Run through blender.sh:

  ./blender.sh <room> --draft                      the resting picture, small and quick   -> out/<room>.png
  ./blender.sh <room> --draft --frames man-0,man-4 some frames                            -> out/<room>-man-0.png ...
  ./blender.sh <room> --sheet                      every frame, tiny, on one sheet        -> out/<room>-sheet.png
  ./blender.sh <room>                              the resting picture at full size
  ./blender.sh <room> --final                      everything, for the game               -> final/<room>/*.png
Several rooms: a,b,c. Also --spp N and --scale K (1 = 1008 x 732).
"""
import sys, os, time, importlib, json, subprocess
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rooms')]
import kit, props
from props import *
args = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
draft, tiny, final = '--draft' in args, '--sheet' in args, '--final' in args
for n in args[0].split(','):
    t0 = time.time(); m = importlib.import_module(n); L = getattr(m, 'LAYERS', {})
    every = ['base'] + [f'{k}-{i}' for k in L for i in range(len(L[k]))]
    kw = lambda f: {} if f == 'base' else L[f.rsplit('-', 1)[0]][int(f.rsplit('-', 1)[1])]
    q = float(opt('--scale', 0.6 if draft else 0.34 if tiny else 4 / 3 if final else 1.0))
    reset(int(round(1008 * q)), int(round(732 * q)), int(opt('--spp', 36 if draft else 24 if tiny else 64)), **getattr(m, 'LOOK', {}))
    room_camera(getattr(m, 'FSTOP', None), getattr(m, 'FOCUS', 38))
    out = opt('--out', os.path.join(kit.HERE, *(('final', n) if final else ('out', 'tiny') if tiny else ('out',)))); os.makedirs(out, exist_ok=True)
    random.seed(1)
    with into('set'): m.build()
    fr = opt('--frames'); fr = fr.split(',') if fr else every if (tiny or final) else ['base']
    json.dump({'layers': {k: len(v) for k, v in L.items()}, 'cut': getattr(m, 'CUT', {})}, open(os.path.join(kit.HERE, 'out', n + '.json'), 'w'))
    print(f'## {n}: set built in {time.time() - t0:.1f}s, {len(fr)} of {len(every)} frames', flush=True)
    for f in fr:
        t = time.time(); clear('act'); random.seed(2)
        path = os.path.join(out, f + '.png') if final else os.path.join(out, n + ('' if f == 'base' else '-' + f) + '.png')
        if final and '--more' in args and os.path.exists(path): continue
        with into('act'): m.act(**kw(f))
        tb = time.time() - t; shoot(path)
        print(f'## {n}/{f}: built {tb:.1f}s, total {time.time() - t:.1f}s', flush=True)
    if tiny:
        subprocess.run(['magick', 'montage', '-label', '%t', *[os.path.join(out, n + ('' if f == 'base' else '-' + f) + '.png') for f in fr], '-tile', '5x', '-geometry', '+4+4', '-background', '#222', '-fill', 'white', os.path.join(kit.HERE, 'out', n + '-sheet.png')])
        print('## sheet', os.path.join(kit.HERE, 'out', n + '-sheet.png'), flush=True)
