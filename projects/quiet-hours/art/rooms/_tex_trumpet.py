"""python3 rooms/_tex_trumpet.py  ->  tex/trumpet-notes.png : what is taped inside the wardrobe door."""
import os, random
from PIL import Image, ImageDraw, ImageFilter
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); w, h = 420, 560; r = random.Random(3)
im = Image.new('RGB', (w * 2, h * 2), '#fbf1d8'); d = ImageDraw.Draw(im); ink = '#3a2430'
for s in range(4):
    y0 = 150 + s * 235
    for i in range(5): d.line([(60, y0 + i * 24), (w * 2 - 60, y0 + i * 24)], fill='#8a7468', width=5)
    x, up = 130, 2
    for i in range(7):
        up = max(-1, min(5, up + r.choice([-2, -1, 1, 1, 2]))); y = y0 + 96 - up * 12 * 1.6; c = '#d9402f' if (s, i) in ((1, 4), (3, 2)) else ink
        d.ellipse([x - 21, y - 15, x + 21, y + 15], fill=c); d.line([(x + 18, y), (x + 18, y - 82)], fill=c, width=8)
        if i % 3 == 1: d.line([(x + 18, y - 82), (x + 46, y - 50)], fill=c, width=10)
        x += 92
d.line([(470, 50), (560, 90), (650, 40)], fill='#d9402f', width=9)       # louder, it says
im.resize((w, h), Image.LANCZOS).filter(ImageFilter.SMOOTH).save(os.path.join(H, 'tex', 'trumpet-notes.png'))
