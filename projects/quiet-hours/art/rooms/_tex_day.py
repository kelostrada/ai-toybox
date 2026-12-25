"""What the astronomer's skylight and the nursery window look out on by day.   uv run --with pillow --with numpy rooms/_tex_day.py"""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
T = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tex')
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def sky(w, h, top, low):
    t = np.linspace(0, 1, h)[:, None, None] ** 0.8
    return Image.fromarray(np.broadcast_to(hexa(top) * (1 - t) + hexa(low) * t, (h, w, 3)).astype(np.uint8).copy())


def cloud(im, x, y, s, seed=0):
    """Paper cloud: bumps, a flat bottom, and a soft blue belly."""
    r = np.random.default_rng(seed); w, h = im.size; k = 2
    m = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(m)
    for i, (a, b, q) in enumerate(((-1.0, 0.0, 0.42), (-0.48, -0.30, 0.55), (0.12, -0.48, 0.66), (0.66, -0.20, 0.50), (1.08, 0.04, 0.36), (0, 0.05, 0.5))):
        q *= s * (1 + 0.08 * r.standard_normal()); d.ellipse([(x + a * s - q) * k, (y + b * s - q) * k, (x + a * s + q) * k, (y + b * s + q) * k], fill=255)
    d.rectangle([0, (y + 0.28 * s) * k, w * k, h * k], fill=0); m = m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    g = np.clip((np.arange(h) - (y - s)) / (1.4 * s), 0, 1)[:, None, None]; body = Image.fromarray(np.broadcast_to(hexa('#ffffff') * (1 - g) + hexa('#bcd6f0') * g, (h, w, 3)).astype(np.uint8).copy())
    im.paste(body, (0, 0), m)


a = sky(900, 900, '#5fb0ee', '#bfe4fb')
for x, y, s, q in ((250, 300, 120, 1), (640, 190, 86, 2), (560, 610, 150, 3), (130, 700, 90, 4)): cloud(a, x, y, s, q)
a.save(os.path.join(T, 'astronomer-day.png'))

b = sky(540, 740, '#6cb8f0', '#d4eefc'); cloud(b, 380, 170, 74, 5); cloud(b, 130, 300, 52, 6)
k = 3; o = Image.new('RGBA', (540 * k, 740 * k)); d = ImageDraw.Draw(o); P = lambda *q: [(x * k, y * k) for x, y in q]
def hill(y0, amp, ph, col): d.polygon(P(*[(x, y0 + amp * math.sin(x / 540 * 5 + ph)) for x in range(0, 541, 6)], (540, 740), (0, 740)), fill=col)
hill(530, 30, 0.4, '#e4eefc')
for x, y, s in ((92, 540, 1.0), (410, 560, 0.8), (470, 548, 1.15)):        # firs with snow on
    d.rectangle([(x - 5 * s) * k, y * k, (x + 5 * s) * k, (y + 26 * s) * k], fill='#8a5a44')
    for i, r in enumerate((44, 35, 25)): yy = y - i * 32 * s; d.polygon(P((x - r * s, yy), (x + r * s, yy), (x, yy - 58 * s)), fill='#3f8f78'); d.polygon(P((x - r * s * 0.45, yy - 30 * s), (x + r * s * 0.45, yy - 30 * s), (x, yy - 58 * s)), fill='#ffffff')
hill(610, 26, 2.2, '#ffffff')
o = o.resize((540, 740), Image.LANCZOS); b.paste(o, (0, 0), o); b.save(os.path.join(T, 'cradle-day.png'))
