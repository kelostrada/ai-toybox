"""Keeps the finished pictures up to date:   python3 finals.py [quiet seconds]

Renders every room and every file of sprites for the game as soon as nobody has touched its source for a while, packs it, and
starts again when somebody does. One Blender at a time, like everybody else. Put a file called `stop` into final/ to end it."""
import glob, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); QUIET = float(sys.argv[1]) if len(sys.argv) > 1 else 480
ROOMS = 'novelist morse plants trumpet gramophone broom knitter tap snorer clock cello leak shower fish cradle dog piano pingpong tent glasses ghost accordion bass astronomer'.split()
SPRITES = 'cat girls street wall inside drapes town snowman critters birds carol santa bakery wonders toys sky'.split()
NEEDS = {'cat': ['_beasts'], 'critters': ['_beasts'], 'birds': ['_beasts'], 'carol': ['_g_bits'], 'santa': ['_g_bits'], 'bakery': ['_g_bits'], 'girls': ['girl_parts'], 'drapes': ['_cloth', '_drape_prints']}
SPP = {'girls': 48, 'drapes': 40, 'town': 40, 'inside': 48, 'street': 40, 'wall': 40}


def room_src(n):
    s = open(f'rooms/{n}.py').read(); l = [f'rooms/{n}.py'] + [p for p in glob.glob('rooms/_*.py') if os.path.basename(p)[:-3] in s]
    return max(os.path.getmtime(p) for p in l)


def sprite_src(n): return max(os.path.getmtime(f'sprites/{p}.py') for p in [n] + NEEDS.get(n, []))


def age(p): return os.path.getmtime(p) if os.path.exists(p) else 0


def say(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)


def run(*a):
    r = subprocess.run(a, capture_output=True, text=True); out = (r.stdout + r.stderr).strip().split('\n'); say(' '.join(a)[:110], '->', out[-1][:200]); return r.returncode == 0 and not any('Traceback' in l or 'gave up' in l for l in out)


bad = {}; MANY = 4
while not os.path.exists('final/stop'):
    jobs, waiting = [], 0
    for kind, names, src in (('room', ROOMS, room_src), ('sprites', SPRITES, sprite_src)):
        for n in names:
            stamp = f'final/.{kind}-{n}'
            try: t = src(n)
            except OSError: continue
            if t <= age(stamp) or bad.get(n) == t: continue
            if time.time() - t < QUIET: waiting += 1; continue
            jobs.append((t, kind, n, stamp))
    if not jobs: time.sleep(20); continue
    # several at once, so as not to queue for every single one
    jobs.sort(key=lambda j: (j[1] != 'room', j[0])); kind = jobs[0][1]; batch = [j for j in jobs if j[1] == kind][:MANY if kind == 'room' else 2]; names = [j[2] for j in batch]; t0 = time.time()
    if kind == 'room': ok = run('./blender.sh', 'final.py', ','.join(names), '--spp', '36')
    else: ok = run('./blender.sh', 'sprite.py', ','.join(names), '--final', '--spp', str(max(SPP.get(n, 48) for n in names)))
    if not ok:
        for t, _, n, _ in batch:
            if len(batch) == 1: bad[n] = t
        MANY = 1; say('!!', names, 'did not work'); continue
    for _, _, n, stamp in batch: open(stamp, 'w').close(); os.utime(stamp, (t0, t0))
    run('uv', 'run', '--quiet', 'pack.py', 'rooms' if kind == 'room' else 'sprites', *names); run('uv', 'run', '--quiet', 'pack.py', 'index'); say(f'{names}: {time.time() - t0:.0f}s, {len(jobs) - len(batch)} more ready, {waiting} still being worked on')
say('stopped')
