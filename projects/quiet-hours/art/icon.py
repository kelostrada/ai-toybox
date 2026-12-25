# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow", "numpy"]
# ///
"""The picture for the home screen, put together from the finished sprites:   uv run --quiet icon.py [out.png]

The moon in his nightcap (sprites/sky.py) on the game's own night sky."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); S = 1024
def pic(n):
    for d in ('final/s', 'out/s'):
        p = os.path.join(HERE, d, n + '.png')
        if os.path.exists(p): return Image.open(p).convert('RGBA')
    raise SystemExit(n + ' has not been rendered yet')


y, x = np.mgrid[0:S, 0:S] / S
top, low = np.array([13, 20, 66.]), np.array([52, 70, 158.]); sky = top + (low - top) * (y ** 1.25)[..., None]
r = np.hypot(x - 0.5, y - 0.56); glow = np.clip(1 - r / 0.66, 0, 1) ** 1.7; sky += glow[..., None] * np.array([190, 160, 110.])
im = Image.fromarray(np.clip(sky, 0, 255).astype('uint8')).convert('RGBA')
# snow, soft and few
rng = np.random.default_rng(24); snow = Image.new('RGBA', im.size)
for px, py, r in [(.10, .16, 13), (.27, .07, 8), (.90, .83, 15), (.08, .62, 10), (.16, .88, 16), (.93, .52, 9), (.55, .94, 9), (.80, .95, 7), (.045, .38, 7)]:
    d = Image.new('L', im.size); q = np.clip(1.25 - np.hypot(x - px, y - py) * S / r, 0, 1); d = Image.fromarray((q * 235).astype('uint8')); snow.paste((255, 255, 255, 255), (0, 0), d)
im = Image.alpha_composite(im, snow)
# the moon: its box is -50..50, the cap's -53..72 by -88..0
k = 6.35
def lay(n, x0, y0, w, h, cx, cy):
    p = pic(n).resize((round(w * k), round(h * k)), Image.LANCZOS); l = Image.new('RGBA', im.size); l.paste(p, (round(cx + x0 * k), round(cy + y0 * k)), p); return l
cx, cy = S * 0.462, S * 0.627
moon = lay('moon-happy', -50, -50, 100, 100, cx, cy); cap = lay('moon-cap', -53, -88, 125, 88, cx, cy + 4.6 * k)  # low enough to cover the brows
im = Image.alpha_composite(Image.alpha_composite(im, moon), cap).convert('RGB').resize((512, 512), Image.LANCZOS)
im.save(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../../public/quiet-hours/icon.png'), optimize=True)
