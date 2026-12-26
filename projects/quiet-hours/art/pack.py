# /// script
# dependencies = ["pillow", "numpy", "scipy"]
# ///
"""Turns the renders into picture sheets for the game.   uv run pack.py house|sprites|rooms|fun|days [names...]   (then: uv run pack.py index)

house    final/out/*.png          -> public/quiet-hours/art/{house,ground,spill,light}-<kind>.webp
sprites  final/s/*.png            -> public/quiet-hours/art/s-<file>.webp, one sheet per file in sprites/
rooms    final/<room>/*.png       -> public/quiet-hours/art/r-<room>.webp (small, for the whole house) and public/quiet-hours/art/r-<room>-hi.webp (for leaning in)
fun      what cutouts.py made      -> public/quiet-hours/art/r-<room>-fun.webp (whoever lives there, without the room)
days     what daylight.py made     -> public/quiet-hours/art/day-rooms.webp (all of them, small), public/quiet-hours/art/d-<room>-hi.webp (one each, big) and public/quiet-hours/art/day-folk.webp (everybody who lives here once more, small)
index    gathers art/packed/*.json into public/quiet-hours/js/art-index.js
"""
import sys, os, json, glob, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', '..', 'public', 'quiet-hours', 'art'); PK = os.path.join(HERE, 'packed'); os.makedirs(OUT, exist_ok=True); os.makedirs(PK, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
j = lambda *a: os.path.join(HERE, *a)


def pre(im):
    """Straight alpha -> premultiplied float."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; return a


def post(a):
    al = np.maximum(a[..., 3:], 1e-4); rgb = np.where(a[..., 3:] > 0.002, a[..., :3] / al, 0); return Image.fromarray((np.clip(np.concatenate([rgb, a[..., 3:]], 2), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')


def resize(im, k):
    """Smaller, without dark edges."""
    if abs(k - 1) < 1e-3: return im
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k)); a = pre(im); ch = [np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS if k < 1 else Image.BICUBIC)) for i in range(4)]
    return post(np.clip(np.stack(ch, 2), 0, 1))


def trim(im, t=3):
    a = np.asarray(im)[..., 3] > t
    if not a.any(): return im.crop((0, 0, 1, 1)), 0, 0
    y, x = np.where(a.any(1))[0], np.where(a.any(0))[0]; b = (max(0, x[0] - 1), max(0, y[0] - 1), min(im.width, x[-1] + 2), min(im.height, y[-1] + 2)); return im.crop(b), b[0], b[1]


class Sheet:
    """Shelves of pictures. add() takes (name, picture, what the index should say)."""
    def __init__(s, name, width=2048, pad=6): s.name, s.w, s.pad, s.items = name, width, pad, []
    def add(s, name, im, **k): s.items.append([name, im, k])
    def save(s, q=84, alpha=True, extra=None):
        P = s.pad; its = sorted(s.items, key=lambda i: -i[1].height); W = max([s.w] + [i[1].width + 2 * P for i in its]); x = y = 0; row = 0; pos = []
        shelves = []      # first shelf it fits on
        for n, im, k in its:
            w, h = im.width + 2 * P, im.height + 2 * P; best = None
            for sh in shelves:
                if h <= sh[1] and sh[2] + w <= W and (best is None or sh[1] < best[1]): best = sh
            if best is None: best = [y, h, 0]; shelves.append(best); y += h
            pos.append((n, im, k, best[2], best[0])); best[2] += w
        H = y; W = max(sh[2] for sh in shelves); out = Image.new('RGBA' if alpha else 'RGB', (W, H), (0, 0, 0, 0) if alpha else (0, 0, 0)); idx = {}
        for n, im, k, px, py in pos:
            if k.pop('edge', False): e = Image.fromarray(np.pad(np.asarray(im), ((P, P), (P, P), (0, 0)), mode='edge')); out.paste(e, (px, py))
            else: out.paste(im, (px + P, py + P))
            idx[n] = dict(s=s.name, x=px + P, y=py + P, w=im.width, h=im.height, **k)
        f = s.name + '.webp'; tmp = os.path.join('/tmp', f'qh-{s.name}.png'); out.save(tmp, compress_level=1)
        subprocess.run(['cwebp', '-quiet', '-q', str(q), '-alpha_q', '92', '-m', '5', '-sharp_yuv', tmp, '-o', os.path.join(OUT, f)], check=True); os.remove(tmp)
        size = os.path.getsize(os.path.join(OUT, f)); json.dump({'sheets': {s.name: {'w': W, 'h': H, 'size': size, **(extra or {})}}, 'sprites': idx}, open(os.path.join(PK, s.name + '.json'), 'w')); print(f'{f}: {W}x{H}, {len(idx)} pictures, {size // 1024} KB')


def soft_edges(im, l, t, r, b):
    """Fade the borders out, l t r b pixels wide."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32); h, w = a.shape[:2]; f = lambda n, m: np.clip((np.arange(m) + 0.5) / max(n, 1e-3), 0, 1); sm = lambda x: x * x * (3 - 2 * x)
    mx = sm(f(l, w)) * sm(f(r, w))[::-1]; my = sm(f(t, h)) * sm(f(b, h))[::-1]; return a, mx[None, :, None] * my[:, None, None]


def house(names):
    for kind in names or ('wide', 'tall'):
        p = j('final', 'out', f'house-{kind}.png')
        if os.path.exists(p):
            m = json.load(open(p[:-3] + 'json')); im = Image.open(p).convert('RGBA'); x0, y0, x1, y1 = m['box']; ppu = m['ppu']; a = np.asarray(im).copy().astype(np.float32); n = int(12 * ppu); a[-n:, :, 3] *= np.linspace(1, 0, n)[:, None] ** 0.8; f = int(20 * ppu); q = np.linspace(0, 1, f) ** 1.2; a[:, :f, 3] *= q; a[:, -f:, 3] *= q[::-1]; im = Image.fromarray(a.astype(np.uint8), 'RGBA')
            parts = 2 if im.width > 4000 else 1; w = im.width // parts
            for i in range(parts):
                lo, hi = max(0, i * w - (4 if i else 0)), (i + 1) * w + 4 if i < parts - 1 else im.width; c = im.crop((lo, 0, hi, im.height)); s = Sheet(f'house-{kind}-{i}', c.width, 0); s.add(f'house-{kind}-{i}', c, ox=x0 + lo / ppu, oy=y0, k=ppu); s.save(86)
        p = j('final', 'out', f'ground-{kind}.png')
        if os.path.exists(p): m = json.load(open(p[:-3] + 'json')); im = Image.open(p).convert('RGBA'); s = Sheet(f'ground-{kind}', im.width, 0); s.add(f'ground-{kind}', im, ox=m['box'][0], oy=m['box'][1], k=m['ppu']); s.save(88)
        # light only: no alpha, faded out at the borders
        for grp, pad in (('spill', 2), ('light', 2)):
            s = Sheet(f'{grp}-{kind}', 2048, pad)
            for p in sorted(glob.glob(j('final', 'out', f'{grp}-{kind}-*.png'))):
                m = json.load(open(p[:-3] + 'json')); im = Image.open(p); a, f = soft_edges(im, 40, 40, 40, 60); a[..., :3] *= f * a[..., 3:] / 255; b = np.clip(a[..., :3], 0, 255).astype(np.uint8); s.add(os.path.basename(p)[:-4], Image.fromarray(b, 'RGB'), ox=m['box'][0], oy=m['box'][1], k=m['ppu'])
            if s.items: s.save(80, alpha=False)


# Pixels to the unit: half of what was rendered is plenty in the street. What can be seen while leaning in gets more.
SHARP = {'mousedoor': 7, 'cat': 6, 'critters': 6, 'birds': 6, 'wall': 6, 'girls': 5, 'girlplay': 5, 'snowman': 5}


def sprites(names):
    M = json.load(open(j('out', 'sprites.json'))); by = {}
    for k, v in M.items(): by.setdefault(v['file'], []).append(k)
    for f in names or by:
        s = Sheet('s-' + f, 2048, 5)
        for k in by[f]:
            p = j('final', 's', k + '.png')
            if not os.path.exists(p) and os.environ.get('DRAFTS'): p = j('out', 's', k + '.png')
            if not os.path.exists(p): print('  missing', k); continue
            v = M[k]; im = Image.open(p).convert('RGBA'); real = im.width / (v['box'][2] - v['box'][0]); want = min(real, SHARP.get(f, v['ppu'] * 0.5)); im = resize(im, want / real); im, tx, ty = trim(im); e = dict(ox=round(v['box'][0] + tx / want, 3), oy=round(v['box'][1] + ty / want, 3), k=round(want, 4))
            for q in ('stride', 'pts', 'glow'):
                if q in v: e[q] = v[q]
            s.add(k, im, **e)
        if s.items: s.save(86)


def cut(base, fr, box, ppu):
    """What is different in this frame, with a soft edge."""
    d = np.abs(fr.astype(np.int16) - base.astype(np.int16)).max(2).astype(np.float32); d = nd.gaussian_filter(d, 1.0); m = d > 7
    if box: k = np.zeros_like(m); x0, y0, x1, y1 = [int(q * ppu) for q in box]; k[max(0, y0):y1, max(0, x0):x1] = 1; m &= k
    lab, n = nd.label(nd.binary_dilation(m, iterations=3))
    if n:
        sz = nd.sum(m, lab, range(1, n + 1)); pk = nd.maximum(d, lab, range(1, n + 1)); keep = [i + 1 for i in range(n) if sz[i] > 60 and (pk[i] > 16 or sz[i] > 2500)]; m &= np.isin(lab, keep)
    if not m.any(): return None
    m = nd.binary_dilation(m, iterations=5); m = nd.binary_fill_holes(m); a = np.clip(nd.gaussian_filter(m.astype(np.float32), 2.2) * 1.7 - 0.25, 0, 1); y, x = np.where((a > 0.01).any(1))[0], np.where((a > 0.01).any(0))[0]; b = (x[0], y[0], x[-1] + 1, y[-1] + 1)
    return Image.fromarray(np.dstack([fr, (a * 255).astype(np.uint8)])[b[1]:b[3], b[0]:b[2]], 'RGBA'), b[0], b[1]


LO = 2.5


def whole(im, x, y, ppu, k):
    """A small patch that starts on a whole pixel, so that it does not shimmer over the picture underneath."""
    q = 1 / k; x0, y0 = int(np.floor(x / q) * q), int(np.floor(y / q) * q); big = Image.new('RGBA', (int(np.ceil((x + im.width - x0) / q) * q + 0.5), int(np.ceil((y + im.height - y0) / q) * q + 0.5)), (0, 0, 0, 0)); big.paste(im, (x - x0, y - y0)); return resize(big, k), dict(ox=round(x0 / ppu, 3), oy=round(y0 / ppu, 3), k=LO)


def rooms(names):
    for r in names or sorted(d for d in os.listdir(j('final')) if os.path.exists(j('final', d, 'base.png'))):
        D = j('final', r); M = json.load(open(j('out', r + '.json'))); base = Image.open(os.path.join(D, 'base.png')).convert('RGB'); B = np.asarray(base); ppu = base.width / 168
        lo, hi = Sheet('r-' + r, 1024, 4), Sheet(f'r-{r}-hi', 2750, 4); k = LO / ppu
        lo.add(r, resize(base.convert('RGBA'), k), ox=0, oy=0, k=LO, edge=True); hi.add(r + '@', base.convert('RGBA'), ox=0, oy=0, k=round(ppu, 4), edge=True); same = []
        for L, n in M['layers'].items():
            for i in range(n):
                p = os.path.join(D, f'{L}-{i}.png'); c = cut(B, np.asarray(Image.open(p).convert('RGB')), M['cut'].get(L), ppu)
                if c is None: same.append(f'{L}-{i}'); continue
                im, x, y = c; hi.add(f'{r}@{L}-{i}', im, ox=round(x / ppu, 3), oy=round(y / ppu, 3), k=round(ppu, 4))
                a, e = whole(im, x, y, ppu, k); lo.add(f'{r}:{L}-{i}', a, **e)
        lo.save(80); hi.save(80)
        if same: print('  same as at rest:', ' '.join(same))


FUN = 6


def fun(names):
    for r in names or sorted(os.path.basename(f)[:-9] for f in glob.glob(j('out', '*-cut.json'))):
        D = j('final', r); info = json.load(open(j('out', r + '-cut.json'))); s = Sheet(f'r-{r}-fun', 1400, 5)
        for n, face in [(f'cut-{k}', v['face']) for k, v in info['cuts'].items()]:
            im = Image.open(os.path.join(D, n + '.png')).convert('RGBA'); real = im.width / 168; im = resize(im, min(1, FUN / real)); k = im.width / 168; im, x, y = trim(im); s.add(f'{r}:{n}', im, ox=round(x / k, 3), oy=round(y / k, 3), k=round(k, 4), **({'pts': {'face': face[0]}} if face else {}))
        s.save(82)


MINI = 3


def days(names):
    lo, folk = Sheet('day-rooms', 2048, 4), Sheet('day-folk', 2048, 4)
    for r in sorted(d for d in os.listdir(j('final')) if os.path.exists(j('final', d, 'day.png'))):
        D = j('final', r); im = Image.open(os.path.join(D, 'day.png')).convert('RGBA'); ppu = im.width / 168; hi = Sheet(f'd-{r}-hi', 1400, 4)
        lo.add('day:' + r, resize(im, LO / ppu), ox=0, oy=0, k=LO, edge=True); hi.add('day@' + r, im, ox=0, oy=0, k=round(ppu, 4), edge=True)
        f = os.path.join(D, 'day-front.png')
        if os.path.exists(f):
            for s, z, k in ((lo, ':', LO), (hi, '@', ppu)): a, x, y = trim(resize(Image.open(f).convert('RGBA'), k / ppu)); s.add(f'day{z}{r}:front', a, ox=round(x / k, 3), oy=round(y / k, 3), k=round(k, 4))
        # the bed, the bath, the tent: what stays behind when they have gone out
        f = os.path.join(D, 'day-left.png')
        if os.path.exists(f):
            p, x, y = cut(np.asarray(im.convert('RGB')), np.asarray(Image.open(f).convert('RGB')), None, ppu); hi.add(f'day@{r}:left', p, ox=round(x / ppu, 3), oy=round(y / ppu, 3), k=round(ppu, 4)); a, e = whole(p, x, y, ppu, LO / ppu); lo.add(f'day:{r}:left', a, **e)
        if not names or r in names: hi.save(80)
        for k, v in json.load(open(j('out', r + '-cut.json')))['cuts'].items():
            a = Image.open(os.path.join(D, f'cut-{k}.png')).convert('RGBA'); a, x, y = trim(resize(a, MINI * 168 / a.width)); folk.add(f'{r}:mini-{k}', a, ox=round(x / MINI, 3), oy=round(y / MINI, 3), k=MINI)
    lo.save(82); folk.save(84)


def index(_):
    A = {'sheets': {}, 'sprites': {}}
    for f in sorted(glob.glob(os.path.join(PK, '*.json'))): d = json.load(open(f)); A['sheets'].update(d['sheets']); A['sprites'].update(d['sprites'])
    p = os.path.join(HERE, '..', '..', '..', 'public', 'quiet-hours', 'js', 'art-index.js'); os.makedirs(os.path.dirname(p), exist_ok=True)
    # a compact row per picture: sheet, x, y, w, h, ox, oy, k, and the rest if there is any
    S_ = list(A['sheets']); rows = {n: [S_.index(v['s']), v['x'], v['y'], v['w'], v['h'], v['ox'], v['oy'], v['k'], *([{q: v[q] for q in ('stride', 'pts', 'glow') if q in v}] if any(q in v for q in ('stride', 'pts', 'glow')) else [])] for n, v in A['sprites'].items()}
    open(p, 'w').write('/* Where every picture is. Written by art/pack.py */\n(window.QH = window.QH || {}).ART = ' + json.dumps({'sheets': [[n, A['sheets'][n]['w'], A['sheets'][n]['h']] for n in S_], 'at': rows}, separators=(',', ':')) + ';\n')
    tot = sum(v['size'] for v in A['sheets'].values()); print(f'{len(S_)} sheets, {len(rows)} pictures, {tot / 1e6:.1f} MB; at the start {sum(v["size"] for k, v in A["sheets"].items() if not k.endswith(("-hi", "-fun")) and not k.startswith("day-")) / 1e6:.1f} MB')


if __name__ == '__main__': {'house': house, 'sprites': sprites, 'rooms': rooms, 'fun': fun, 'days': days, 'index': index}[sys.argv[1]](sys.argv[2:])
