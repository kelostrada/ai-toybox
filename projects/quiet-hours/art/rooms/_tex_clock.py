"""Prints for clock, astronomer, novelist, leak, ghost and trumpet. python3 rooms/_tex_clock.py"""
import math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(HERE, 'tex')
SUP = '/System/Library/Fonts/Supplemental/'
SIGN = os.path.join(HERE, 'fonts', 'SofiaSansCondensed-Bold.ttf')
A = 2   # drawn at twice the size


def hexa(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def grain(im, k=0.05, seed=1, strokes=0.05):
    r = np.random.default_rng(seed); a = np.asarray(im.convert('RGB')).astype(float); h, w = a.shape[:2]
    n = r.normal(0, 1, (h // 3 + 1, w // 3 + 1)); n = np.kron(n, np.ones((3, 3)))[:h, :w]
    s = r.normal(0, 1, (h // 60 + 2, w // 5 + 1)); s = np.asarray(Image.fromarray(s.astype(np.float32)).resize((w, h), Image.BICUBIC))
    a *= (1 + k * n * 0.5 + strokes * s)[:, :, None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def save(im, name): im.save(os.path.join(TEX, name + '.png')); print(name, im.size)


def quilt():
    """Red diamonds, orange diamonds, white stitches."""
    W, H = 1536, 1024; im = Image.new('RGB', (W * A, H * A), hexa('#b8413a')); d = ImageDraw.Draw(im); rnd = random.Random(4)
    nx, ny = 12, 8; qx, qy = W * A / nx, H * A / ny
    reds = ['#c4473c', '#b23a36', '#cc5444', '#a83338']; gold = ['#f0a95c', '#eeb56a', '#e99a4e']
    for j in range(-1, ny + 1):
        for i in range(-1, nx + 1):
            for (ox, oy) in ((0, 0), (0.5, 0.5)):
                x, y = (i + ox + 0.5) * qx, (j + oy + 0.5) * qy
                pts = [(x, y - qy / 2), (x + qx / 2, y), (x, y + qy / 2), (x - qx / 2, y)]
                d.polygon(pts, fill=hexa(rnd.choice(reds)))
    for j in range(ny + 1):
        for i in range(nx + 1):
            if (i + j) % 2: continue
            x, y = (i + 0.5) * qx, (j + 0.5) * qy; r = 0.33
            d.polygon([(x, y - qy * r), (x + qx * r, y), (x, y + qy * r), (x - qx * r, y)], fill=hexa(gold[(i * 3 + j) % 3]))
            r = 0.40
            P = [(x, y - qy * r), (x + qx * r, y), (x, y + qy * r), (x - qx * r, y)]
            for a, b in zip(P, P[1:] + P[:1]):
                for k in range(7):
                    u, v = (k + 0.2) / 7, (k + 0.72) / 7
                    d.line([(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), (a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v)], fill=hexa('#ffe9cc'), width=7)
    save(grain(im.resize((W, H), Image.LANCZOS), 0.05), 'clock-quilt')


def star(d, x, y, r, col, n=5, k=0.45, rot=0):
    d.polygon([(x + math.sin(i * math.pi / n + rot) * (r if i % 2 == 0 else r * k), y - math.cos(i * math.pi / n + rot) * (r if i % 2 == 0 else r * k)) for i in range(2 * n)], fill=col)


def sky():
    W, H = 900, 900; a = np.zeros((H, W, 3)); y = np.linspace(0, 1, H)[:, None, None]
    a = np.array(hexa('#0d1440')) * (1 - y) + np.array(hexa('#2b3f8c')) * y; a = np.broadcast_to(a, (H, W, 3)).copy()
    im = Image.fromarray(a.astype(np.uint8)).resize((W * A, H * A)); d = ImageDraw.Draw(im); rnd = random.Random(8)
    for i in range(170): x, yy, r = rnd.random() * W * A, rnd.random() * H * A, rnd.choice([2, 3, 3, 4, 6]); d.ellipse([x - r, yy - r, x + r, yy + r], fill=hexa(rnd.choice(['#ffffff', '#cfdcff', '#ffe9c0'])))
    for i in range(22): star(d, rnd.random() * W * A, rnd.random() * H * A, rnd.uniform(16, 34), hexa(rnd.choice(['#fff3cf', '#ffffff', '#ffe39a'])), rot=rnd.random())
    g = im.filter(ImageFilter.GaussianBlur(16)); im = ImageChops.screen(im, g)
    save(im.resize((W, H), Image.LANCZOS), 'astronomer-sky')


def slate():
    """How many stars there are. She has been wrong before."""
    W, H = 440, 520; im = Image.new('RGB', (W * A, H * A), hexa('#26433f')); d = ImageDraw.Draw(im); rnd = random.Random(2)
    for i in range(60): x, y = rnd.random() * W * A, rnd.random() * H * A; l = rnd.uniform(80, 300); d.line([(x, y), (x + l, y - l * 0.3)], fill=hexa('#2f4f4a'), width=rnd.randint(8, 30))
    im = im.filter(ImageFilter.GaussianBlur(9)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(SUP + 'Chalkduster.ttf', 118 * A); ch = hexa('#f6f1e2')
    for i, (t, dead) in enumerate((('4811', 1), ('4812', 1), ('4813', 0))):
        y = (30 + i * 146) * A; w = d.textlength(t, font=f); x = (W * A - w) / 2 + (-14 + i * 10) * A
        d.text((x, y), t, font=f, fill=ch if not dead else hexa('#c9cdbf'))
        if dead: d.line([(x - 16 * A, y + 92 * A), (x + w * 0.5, y + 70 * A), (x + w + 16 * A, y + 58 * A)], fill=hexa('#ff9a7a'), width=13 * A, joint='curve')
    save(grain(im.resize((W, H), Image.LANCZOS), 0.07), 'astronomer-slate')


def calendar():
    W, H = 340, 460; im = Image.new('RGB', (W * A, H * A), hexa('#f3ead2')); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W * A, 150 * A], fill=hexa('#c8584a')); f = ImageFont.truetype(SIGN, 132 * A); t = '1974'; w = d.textlength(t, font=f); d.text(((W * A - w) / 2, 4 * A), t, font=f, fill=hexa('#fff3da'))
    for j in range(5):
        for i in range(7):
            x, y = (34 + i * 40) * A, (182 + j * 52) * A; k = (i, j) == (4, 2)
            d.rounded_rectangle([x, y, x + 28 * A, y + 36 * A], 5 * A, fill=hexa('#c8584a' if k else '#cfc3a6' if i < 6 else '#e0a08e'))
    save(grain(im.resize((W, H), Image.LANCZOS), 0.06), 'ghost-calendar')


def patch():
    """What is written on page 412."""
    W, H = 420, 520; im = Image.new('RGB', (W * A, H * A), hexa('#fdf7e6')); d = ImageDraw.Draw(im); rnd = random.Random(6)
    f = ImageFont.truetype(SIGN, 46 * A); d.text((W * A / 2 - d.textlength('412', font=f) / 2, 20 * A), '412', font=f, fill=hexa('#8a3f3a'))
    for i in range(9):
        x = 46 * A; y = (96 + i * 42) * A
        while x < (W - 60) * A:
            l = rnd.uniform(26, 78) * A; l = min(l, (W - 40) * A - x)
            d.rounded_rectangle([x, y, x + l, y + 15 * A], 6 * A, fill=hexa('#5a5058')); x += l + 14 * A
    save(grain(im.resize((W, H), Image.LANCZOS), 0.03, strokes=0.01), 'novelist-page')


if __name__ == '__main__':
    quilt(); sky(); slate(); calendar(); patch()
