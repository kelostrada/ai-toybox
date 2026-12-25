"""Things that move about outside, each cut out on its own.

  ./blender.sh sprite.py <file>[,<file>] --draft            every sprite of sprites/<file>.py, small and quick -> out/s/<name>.png
  ./blender.sh sprite.py <file> --draft --only a,b*         some of them (a trailing * matches any ending)
  ./blender.sh sprite.py <file> --sheet                     all of them on one sheet, on a night-blue ground   -> out/s-<file>.png
  ./blender.sh sprite.py <file> --final                     for the game                                       -> final/s/<name>.png
Also --spp N and --ppu N (pixels to the unit).
"""
import sys, os, time, importlib, json, subprocess
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprites')]
import kit
from outdoor import *
args = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: args[args.index(n) + 1] if n in args else d
sheet_, final = '--sheet' in args, '--final' in args
out = os.path.join(kit.HERE, *(('final', 's') if final else ('out', 's'))); os.makedirs(out, exist_ok=True)
NOW['GY'] = 0; PTS = {}
for n in args[0].split(','):
    m = importlib.import_module(n); S_ = m.SPRITES; t0 = time.time()
    only = opt('--only'); pick = lambda k: not only or any(k == o or (o.endswith('*') and k.startswith(o[:-1])) for o in only.split(','))
    names = [k for k in S_ if pick(k)]
    reset(100, 100, int(opt('--spp', 64 if final else 20))); clear_film(); daylight()
    for k in names:
        t = time.time(); d = S_[k]; clear('act'); clear('set'); random.seed(2); ppu = float(opt('--ppu', d.get('ppu', 8) * (1 if final else 0.5)))
        path = os.path.join(out, k + '.png')
        if final and '--more' in args and os.path.exists(path): continue
        with into('act'):
            if d.get('shadow'): catcher()
            r = d['make']()
            if isinstance(r, dict): PTS[k] = r
        frame(*d['box'], ppu); shoot(path)
        print(f'## {k}: {time.time() - t:.1f}s', flush=True)
    j = os.path.join(kit.HERE, 'out', 'sprites.json'); old = json.load(open(j)) if os.path.exists(j) else {}
    old.update({k: {'box': S_[k]['box'], 'ppu': S_[k].get('ppu', 8), 'file': n, **{q: S_[k][q] for q in ('stride', 'pts', 'glow') if q in S_[k]}, **({'pts': PTS[k]} if k in PTS else {'pts': old[k]['pts']} if 'pts' in old.get(k, {}) else {})} for k in S_}); json.dump(old, open(j, 'w'), indent=0)
    if sheet_:
        subprocess.run(['magick', 'montage', '-background', '#4a5a8c', '-fill', 'white', '-label', '%t', *[os.path.join(out, k + '.png') for k in names], '-tile', '6x', '-geometry', '+6+6', os.path.join(kit.HERE, 'out', f's-{n}.png')])
        print('## sheet', os.path.join(kit.HERE, 'out', f's-{n}.png'), flush=True)
    print(f'## {n}: {len(names)} sprites in {time.time() - t0:.0f}s', flush=True)
