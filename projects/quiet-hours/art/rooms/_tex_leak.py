"""python3 rooms/_tex_leak.py  ->  tex/leak-sign.png : her instructions to the landlord."""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K = 2; w, h = 560 * K, 270 * K; r = random.Random(2)
im = Image.new('RGB', (w, h), '#fbf3dc'); d = ImageDraw.Draw(im); f = lambda s: ImageFont.truetype(os.path.join(H, 'fonts', 'SofiaSansCondensed-Bold.ttf'), s * K)
for i in range(60): x, y = r.randrange(w), r.randrange(h); d.line([(x, y), (x + r.randrange(40, 160), y + r.randrange(-3, 4))], fill='#f3e6c6', width=3)
d.rectangle([12 * K, 12 * K, w - 12 * K, h - 12 * K], outline='#c8402f', width=5 * K)
d.text((w / 2, 84 * K), 'DO NOT REPAIR', font=f(96), fill='#c8402f', anchor='mm')
d.text((w / 2, 186 * K), 'it is in E flat', font=f(74), fill='#2f5f78', anchor='mm')
im.resize((w // K, h // K), Image.LANCZOS).filter(ImageFilter.SMOOTH).save(os.path.join(H, 'tex', 'leak-sign.png'))
