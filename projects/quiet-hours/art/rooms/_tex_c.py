"""Pictures for the rooms of brief C. python3 rooms/_tex_c.py [name...]"""
import os, sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(HERE, 'tex')
SIGN = lambda s: ImageFont.truetype(os.path.join(HERE, 'fonts', 'SofiaSansCondensed-Bold.ttf'), s)
VOICE = lambda s: ImageFont.truetype(os.path.join(HERE, 'fonts', 'SortsMillGoudy-Italic.ttf'), s)


def grain(im, k=7, seed=1):
    rnd = random.Random(seed); w, h = im.size; n = Image.effect_noise((w, h), k * 2).convert('L'); r = im.convert('RGBA'); px = Image.merge('RGB', (n, n, n))
    from PIL import ImageChops
    a = r.getchannel('A'); rgb = r.convert('RGB'); rgb = ImageChops.add(rgb, px, 1.0, -128); rgb.putalpha(a); return rgb


def wob(d, pts, w, col):
    d.line(pts, fill=col, width=w, joint='curve')
    for p in pts: d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=col)


def shower_mirror():
    W, H = 440, 576; im = Image.new('RGB', (W, H), '#dff0ec'); d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=(int(206 + 26 * t), int(232 + 12 * t), int(230 + 12 * t)))
    # a finger on wet glass
    ink = '#7fb3b0'
    wob(d, [(W / 2 + 128 * math.cos(a) * (1 + 0.03 * math.sin(3 * a)), 255 + 132 * math.sin(a)) for a in [i / 40 * math.tau for i in range(42)]], 17, ink)
    for x in (172, 266): wob(d, [(x, 205), (x + 2, 236)], 19, ink)
    wob(d, [(W / 2 + 72 * math.cos(a), 268 + 62 * math.sin(a)) for a in [0.25 + i / 14 * (math.pi - 0.5) for i in range(15)]], 17, ink)
    for x, y, l in ((162, 330, 90), (300, 326, 60), (238, 392, 120), (120, 280, 70)): wob(d, [(x, y), (x + 2, y + l)], 6, ink); d.ellipse([x - 5, y + l - 4, x + 9, y + l + 14], fill=ink)
    im = im.filter(ImageFilter.GaussianBlur(1.6)); grain(im, 5).convert('RGB').save(os.path.join(OUT, 'shower-mirror.png'))


def shower_tattoo():
    k = 2; W, H = 300 * k, 280 * k; im = Image.new('RGBA', (W, H), (196, 90, 96, 0)); d = ImageDraw.Draw(im)
    P = []
    for i in range(80):
        t = i / 80 * math.tau; P.append((W / 2 + 7.3 * k * 16 * math.sin(t) ** 3, 112 * k - 7.0 * k * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))))
    d.polygon(P, fill=(200, 62, 72, 225)); d.line(P + P[:2], fill=(60, 66, 120, 235), width=8 * k, joint='curve')
    d.polygon([(18 * k, 98 * k), (282 * k, 82 * k), (282 * k, 142 * k), (18 * k, 158 * k)], fill=(255, 236, 214, 245)); d.line([(18 * k, 98 * k), (282 * k, 82 * k), (282 * k, 142 * k), (18 * k, 158 * k), (18 * k, 98 * k)], fill=(60, 66, 120, 235), width=6 * k)
    t = Image.new('RGBA', (W, H), (60, 66, 120, 0)); td = ImageDraw.Draw(t); td.text((W / 2, 118 * k), 'MUM', font=SIGN(66 * k), fill=(60, 66, 120, 255), anchor='mm'); t = t.rotate(3.4, center=(W / 2, 120 * k)); im.alpha_composite(t)
    im.save(os.path.join(OUT, 'shower-tattoo.png'))


def cradle_night():
    W, H = 540, 740; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); rnd = random.Random(5)
    for y in range(H): t = y / H; d.line([(0, y), (W, y)], fill=(int(30 + 44 * t), int(34 + 44 * t), int(96 + 50 * t)))
    for i in range(46): x, y, r = rnd.uniform(0, W), rnd.uniform(0, H * 0.72), rnd.choice((2, 2, 3, 4)); d.ellipse([x - r, y - r, x + r, y + r], fill='#fff6dc')
    m = Image.new('L', (W, H), 0); md = ImageDraw.Draw(m); md.ellipse([300, 96, 440, 236], fill=255); md.ellipse([268, 80, 398, 210], fill=0); im.paste(Image.new('RGB', (W, H), '#fff0c4'), (0, 0), m); d = ImageDraw.Draw(im)
    for x0, w, h, c in ((-30, 210, 190, '#3a3f7a'), (330, 260, 230, '#343a72'), (150, 220, 140, '#454a86')):
        d.rectangle([x0, H - h, x0 + w, H], fill=c); d.polygon([(x0 - 16, H - h), (x0 + w / 2, H - h - 84), (x0 + w + 16, H - h)], fill='#eef2ff')
        for i in range(2): d.rectangle([x0 + w * 0.22 + i * w * 0.36, H - h + 44, x0 + w * 0.22 + i * w * 0.36 + 34, H - h + 86], fill='#ffcf7a' if (i + x0) % 2 else '#5a60a0')
    im = im.filter(ImageFilter.GaussianBlur(1.2)); grain(im, 6).convert('RGB').save(os.path.join(OUT, 'cradle-night.png'))


def dog_tv():
    W, H = 640, 480; im = Image.new('RGB', (W, H), '#bfe2ff'); d = ImageDraw.Draw(im); d.rectangle([0, 330, W, H], fill='#8fd07a'); d.ellipse([440, 40, 560, 160], fill='#fff2b0')
    for i in range(5): x = 60 + i * 110; d.ellipse([x, 220 + 14 * (i % 2), x + 120, 290 + 14 * (i % 2)], fill='#e8604a')
    im.filter(ImageFilter.GaussianBlur(2)).save(os.path.join(OUT, 'dog-tv.png'))


def glasses_cards():
    """Place cards, by her own hand. (Blender fills in the last letter of a word this small.)"""
    f = lambda n: ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts', 'SortsMillGoudy-Italic.ttf'), n)
    for n in ('Bela', 'Ida', 'Lou', 'You', 'Pia', 'Wren'):
        W, H = 430, 215; im = Image.new('RGB', (W, H), '#fffdf6'); d = ImageDraw.Draw(im); ink = '#d8233a' if n == 'You' else '#6a1f50'
        d.rounded_rectangle([12, 12, W - 13, H - 13], 10, outline='#e0b050', width=5)
        k = 168
        while d.textlength(n, font=f(k)) > 320: k -= 4
        d.text((W / 2, H * 0.57), n, font=f(k), fill=ink, anchor='mm', stroke_width=5, stroke_fill=ink)
        im.filter(ImageFilter.GaussianBlur(0.8)).save(os.path.join(OUT, f'glasses-{n.lower()}.png'))


ALL = {k.replace('_', '-', 1): v for k, v in list(globals().items()) if k.split('_')[0] in ('shower', 'fish', 'glasses', 'cradle', 'snorer', 'dog') and callable(v)}
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALL): ALL[n](); print(n)
