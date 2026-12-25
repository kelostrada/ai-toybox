"""Papers for piano, cello, tap, broom and pingpong. python3 rooms/_tex_b.py  ->  tex/<room>-*.png"""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ART = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ART, 'tex')
K = 3                                   # everything is drawn three times too big and then shrunk
rnd = random.Random(11)


def font(size, name='SofiaSansCondensed-Bold.ttf'): return ImageFont.truetype(os.path.join(ART, 'fonts', name), int(size * K))


class Paper:
    def __init__(self, w, h, col, strokes=0.05):
        self.w, self.h = w, h; self.im = Image.new('RGB', (w * K, h * K), col)
        lay = Image.new('RGBA', self.im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for _ in range(int(w * h / 700)):
            x, y, l = rnd.uniform(0, w) * K, rnd.uniform(0, h) * K, rnd.uniform(30, 130) * K
            c = (255, 255, 255) if rnd.random() < 0.5 else (40, 20, 30)
            d.line([(x, y), (x + rnd.uniform(-5, 5) * K, y + l)], fill=c + (int(255 * strokes * rnd.random()),), width=int(rnd.uniform(2, 9) * K))
        self.im.paste(Image.alpha_composite(self.im.convert('RGBA'), lay).convert('RGB')); self.d = ImageDraw.Draw(self.im)

    def line(self, P, col, w, wob=0.0, closed=False):
        P = [(x + rnd.uniform(-wob, wob), y + rnd.uniform(-wob, wob)) for x, y in P]
        if closed: P.append(P[0])
        Q = [(x * K, y * K) for x, y in P]; self.d.line(Q, fill=col, width=int(w * K), joint='curve')
        for x, y in (Q if len(Q) < 60 else (Q[0], Q[-1])): self.d.ellipse([x - w * K / 2, y - w * K / 2, x + w * K / 2, y + w * K / 2], fill=col)

    def blob(self, x, y, rx, ry, col, n=26, wob=0.05, rot=0.0):
        P = []
        for i in range(n):
            a = i / n * math.tau; q = 1 + rnd.uniform(-wob, wob); u, v = math.cos(a) * rx * q, math.sin(a) * ry * q
            P.append(((x + u * math.cos(rot) - v * math.sin(rot)) * K, (y + u * math.sin(rot) + v * math.cos(rot)) * K))
        self.d.polygon(P, fill=col)

    def poly(self, P, col): self.d.polygon([(x * K, y * K) for x, y in P], fill=col)
    def text(self, s, x, y, size, col, name='SofiaSansCondensed-Bold.ttf', anchor='mm'): self.d.text((x * K, y * K), s, font=font(size, name), fill=col, anchor=anchor)

    def save(self, name, grain=0.04):
        im = self.im.resize((self.w, self.h), Image.LANCZOS); a = np.asarray(im, float); r = np.random.default_rng(5)
        a = a * (1 + (r.random((self.h, self.w, 1)) - 0.5) * 2 * grain)
        Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(os.path.join(TEX, name + '.png')); print(name)


def star(p, x, y, r, col):
    p.poly([(x + math.sin(i / 10 * math.tau) * (r if i % 2 == 0 else r * 0.45), y - math.cos(i / 10 * math.tau) * (r if i % 2 == 0 else r * 0.45)) for i in range(10)], col)


def nocturne():
    """The cover of the only thing he plays."""
    p = Paper(400, 540, '#2b3a7c', 0.07)
    p.line([(18, 18), (382, 18), (382, 522), (18, 522)], '#f2cf7d', 7, closed=True)
    p.blob(200, 205, 118, 118, '#f7d98a', wob=0.015, n=60); p.blob(248, 180, 104, 104, '#2b3a7c', wob=0.012, n=60)
    for x, y, r in ((282, 122, 20), (318, 220, 13), (238, 210, 11), (76, 82, 12), (330, 70, 10)): star(p, x, y, r, '#fff3cf')
    p.d.rectangle([44 * K, 366 * K, 356 * K, 462 * K], fill='#fbf2dc')
    p.text('NOCTURNE', 200, 412, 68, '#2b2450'); p.text('No. 1 of 1', 200, 488, 40, '#f7d98a')
    p.save('piano-nocturne')


def duet():
    """What is on Wren's music stand."""
    p = Paper(560, 420, '#fbf4e4', 0.04); ink = '#40283a'
    p.text('DUET', 280, 48, 64, '#c8483f'); p.text('for cello and fridge', 280, 92, 32, ink)
    for j, y in enumerate((150, 292)):
        for i in range(5): p.line([(40, y + i * 15), (526, y + i * 15)], ink, 2.4)
        p.line([(40, y), (40, y + 60)], ink, 5); p.line([(526, y), (526, y + 60)], ink, 5)
    for i, q in enumerate((3, 1.5, 0.5, 2, 1, 2.5, 3.5)):
        x, y = 90 + i * 62, 150 + q * 15; p.blob(x, y, 13, 9.5, ink, rot=-0.35); p.line([(x + 11, y - 3), (x + 11, y - 50)], ink, 4)
    # the fridge has one note
    p.blob(92, 322, 17, 12, ink, rot=-0.2); p.blob(92, 322, 8, 7, '#fbf4e4', rot=0.6)
    p.line([(118 + i * 8, 322 + 7 * math.sin(i * 0.9)) for i in range(50)], '#3f9a8a', 6)
    p.text('mmmmmmmmmmmm', 280, 386, 36, '#3f9a8a')
    p.save('cello-duet')


def friends():
    """Stuck on the fridge with a magnet."""
    p = Paper(340, 400, '#fffaf0', 0.03)
    def crayon(P, col, w=9, closed=False):
        for _ in range(3): p.line(P, col, w * 0.6, wob=2.2, closed=closed)
    for i in range(16): p.line([(30, 345 + i * 2.6), (310, 341 + i * 2.8 + rnd.uniform(-4, 4))], '#8fbf6a', 3, wob=2)
    # fridge with a face
    for i in range(30): p.line([(178 + rnd.uniform(-3, 3), 142 + i * 6.6), (296 + rnd.uniform(-3, 3), 138 + i * 6.8)], '#8fd3c0', 6, wob=1.5)
    crayon([(176, 132), (298, 130), (300, 346), (174, 348)], '#3f8f80', closed=True); crayon([(176, 196), (298, 194)], '#3f8f80', 6)
    p.blob(212, 232, 8, 11, '#2a1a22'); p.blob(262, 231, 8, 11, '#2a1a22'); crayon([(204, 268), (220, 286), (240, 291), (258, 285), (272, 267)], '#2a1a22', 6)
    # Wren
    crayon([(88, 208), (86, 280)], '#2f7f88', 22); crayon([(84, 285), (62, 342)], '#e0a93a', 12); crayon([(90, 285), (112, 342)], '#e0a93a', 12)
    crayon([(92, 226), (134, 250), (176, 262)], '#2f7f88', 9); crayon([(82, 226), (48, 246), (34, 222)], '#2f7f88', 9)
    p.blob(88, 164, 35, 37, '#b8764f'); p.blob(76, 162, 4.5, 6, '#2a1a22'); p.blob(100, 162, 4.5, 6, '#2a1a22'); crayon([(72, 178), (88, 187), (104, 177)], '#2a1a22', 5)
    for i in range(13):
        a = math.pi * (0.98 + 1.04 * i / 12); x, y = 88 + math.cos(a) * 40, 158 + math.sin(a) * 40
        p.line([(x + math.cos(t * 0.8) * 10, y + math.sin(t * 0.8) * 10) for t in range(10)], '#3a1a26', 6)
    # and a heart
    H = [(135 + 2.6 * 16 * math.sin(t) ** 3 * 0.9, 84 - 2.6 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * 0.9) for t in np.linspace(0, math.tau, 40)]
    p.poly(H, '#e0483a'); crayon(H, '#c8302f', 5)
    p.blob(286, 52, 24, 24, '#f7c948')
    for i in range(9): a = i / 9 * math.tau; p.line([(286 + math.cos(a) * 32, 52 + math.sin(a) * 32), (286 + math.cos(a) * 46, 52 + math.sin(a) * 46)], '#f7c948', 6)
    p.save('cello-friends')


def hush():
    """Somebody has embroidered his opinion."""
    p = Paper(462, 330, '#f6ecd4', 0.03); q = 11
    for i in range(0, 462, 4): p.line([(i, 0), (i, 330)], '#e6d8ba', 0.8)
    for i in range(0, 330, 4): p.line([(0, i), (462, i)], '#e6d8ba', 0.8)
    def x(i, j, col):
        a, b = i * q + 2.2, j * q + 2.2; e = q - 1.6
        p.line([(a, b), (a + e - 2, b + e - 2)], col, 3.1); p.line([(a + e - 2, b), (a, b + e - 2)], col, 3.1)
    S = ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.']; H = ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#']
    # the letters get smaller, as if the word itself was going to sleep
    at = 6
    for L in (S, H, H, H):
        for j, row in enumerate(L):
            for i, c in enumerate(row):
                if c == '#':
                    x(at + i, 8 + j, '#c8402f'); x(at + i, 9 + j, '#c8402f') if j == 6 else None
        at += 8
    for i in range(1, 41):
        for j in (1, 28): x(i, j, '#3f7f6a' if i % 3 else '#e0a93a')
    for j in range(2, 28):
        for i in (1, 40): x(i, j, '#3f7f6a' if j % 3 else '#e0a93a')
    # a moon and two sheep
    for i, j in ((19, 3), (20, 3), (21, 3), (18, 4), (19, 4), (18, 5), (19, 5), (19, 6), (20, 6), (21, 6)): x(i + 1, j, '#e0a93a')
    for ox in (7, 28):
        for i, j, c in [(a, b, '#8a98a8') for a in range(5) for b in range(3)] + [(5, 0, '#3a2a30'), (5, 1, '#3a2a30'), (6, 1, '#3a2a30'), (0, 3, '#3a2a30'), (4, 3, '#3a2a30'), (0, 4, '#3a2a30'), (4, 4, '#3a2a30')]: x(ox + i, 20 + j, c)
    p.save('broom-hush')


def tally():
    """Somebody is keeping count."""
    p = Paper(360, 520, '#f7eed6', 0.04)
    p.text('YOU', 100, 44, 56, '#c89a20'); p.text('ME', 262, 44, 56, '#c8402f'); p.line([(180, 20), (181, 500)], '#3a4a6a', 5, wob=1); p.line([(20, 76), (342, 75)], '#3a4a6a', 5, wob=1)
    for col, x0 in (('#c89a20', 28), ('#c8402f', 196)):
        for r in range(9):
            for g in range(2):
                x, y = x0 + g * 72, 96 + r * 46
                for i in range(4): p.line([(x + i * 13, y), (x + i * 13 + rnd.uniform(-2, 2), y + 32)], col, 5, wob=1)
                p.line([(x - 7, y + 27), (x + 47, y + 5)], col, 5, wob=1)
    p.save('pingpong-tally')


def mirror():
    """Silver paper: what a mirror looks like in a shop window."""
    w, h = 400, 720; y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h
    a, b = np.array([0xdd, 0xee, 0xec]), np.array([0x9f, 0xc2, 0xc6]); c = a[None, None] * (1 - v[..., None]) + b[None, None] * v[..., None]
    warm = np.exp(-((u - 0.75) / 0.5) ** 2 - ((v - 0.12) / 0.25) ** 2)[..., None]; c = c * (1 - warm * 0.55) + np.array([0xff, 0xf0, 0xc4]) * warm * 0.55
    floor = np.clip((v - 0.86) / 0.02, 0, 1)[..., None]; c = c * (1 - floor * 0.6) + np.array([0xc0, 0x8a, 0x5c]) * floor * 0.6
    for k0, k1, s in ((0.10, 0.30, 0.55), (0.36, 0.42, 0.4), (0.86, 0.98, 0.35)):
        q = u + v * 0.55 - 0.25; m = (np.clip((q - k0) / 0.015, 0, 1) * np.clip((k1 - q) / 0.015, 0, 1))[..., None] * s; c = c * (1 - m) + 255 * m
    im = Image.fromarray(np.clip(c, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)); im.save(os.path.join(TEX, 'tap-mirror.png')); print('tap-mirror')


def tapwall():
    """Broad pale stripes, put on with a good brush. It runs on in both directions."""
    w, h = 1024, 768; r = np.random.default_rng(8); fx, fy = np.fft.fftfreq(w)[None, :], np.fft.fftfreq(h)[:, None]
    def soft(sx, sy): q = np.fft.ifft2(np.fft.fft2(r.standard_normal((h, w))) * np.exp(-2 * math.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2))).real; return q / q.std()
    x = (np.arange(w)[None, :] + 1.6 * soft(3, 60)) % 128; k = np.clip(np.minimum(x - 32, 96 - x) / 1.6 + 0.5, 0, 1)[..., None]
    c = np.array([0xf3, 0xe0, 0xae]) * (1 - k) + np.array([0xe9, 0xd1, 0x98]) * k
    c = c * (1 + 0.013 * soft(2.2, 70) + 0.010 * soft(9, 40) + 0.012 * soft(0.6, 0.6))[..., None]
    Image.fromarray(np.clip(c, 0, 255).astype('uint8')).save(os.path.join(TEX, 'tap-wall.png')); print('tap-wall')


def walls():
    """The printed wallpapers end in the middle of a flower. Cut them where the pattern starts again."""
    for room, h in (('piano', 683), ('cello', 683), ('knitter', 585), ('pingpong', 731)):
        a = np.asarray(Image.open(os.path.join(TEX, f'w-{room}.png')).convert('RGB'), float); b = a[:h].copy(); n = min(48, 768 - h)
        k = np.linspace(1, 0, n)[:, None, None]; b[:n] = a[h:h + n] * k + a[:n] * (1 - k)      # the strokes run on over the join
        Image.fromarray(b.astype('uint8')).save(os.path.join(TEX, f'{room}-wall.png')); print(f'{room}-wall')


if __name__ == '__main__': nocturne(); duet(); friends(); hush(); tally(); mirror(); tapwall(); walls()
