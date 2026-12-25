"""What hangs in the sky: the moon and its nightcap, clouds of cotton wool, foil stars, a comet with a tail of tinsel, paper snowflakes.
Everything here has its origin in its MIDDLE (the comet: in the middle of its star)."""
from wonders import *

R0 = 4.8         # the moon is 96 across
FACE = (-TILT, 0, 0)       # things in the sky look straight at us, not over our heads


# ---------- the moon ----------

@cached
def moonclay(hex=None, even=0.70, own=0.28, rough=0.6, relief=0.55):
    """Clay that is lit from where we stand: most of the light is its own, a little less towards the rim and in the dents."""
    n = Nodes('moonclay'); L = n.loc(); c = lin(hex) if hex else n.add('Attribute', attribute_name='Col').outputs['Color']
    a = n.noise(L, 2.4, 3, 0.55); b = n.noise(L, 30, 3, 0.7); f = n.noise(n.scaled(L, (3.0, 3.0, 5.0)), 1.6, 2, 0.5, 1.2)
    c = n.blend(0.16, c, n.ramp(a, [(0.3, '#e0a860'), (0.68, '#ffffff')]), 'MULTIPLY'); nb = n.bump(b, 0.010, 0.35, n.bump(f, 0.05, 0.50))
    lw = n.add('LayerWeight', {'Blend': 0.5, 'Normal': nb}).outputs['Facing']; ao = n.add('AmbientOcclusion', {'Distance': 0.22}, samples=8).outputs[1]
    k = n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('POWER', lw, 1.6), 0.40)), n.m1('ADD', 0.50, n.m1('MULTIPLY', ao, 0.50)))
    # dents and noses are modelled as if from the upper left, the ball itself is not
    geo = n.add('NewGeometry'); nz = n.add('VectorMath', operation='NORMALIZE'); n.put(nz.inputs[0], geo.outputs['Position']); df = n.add('VectorMath', operation='SUBTRACT'); n.put(df.inputs[0], geo.outputs['Normal']); n.put(df.inputs[1], nz.outputs[0]); dt = n.add('VectorMath', operation='DOT_PRODUCT'); n.put(dt.inputs[0], df.outputs[0]); dt.inputs[1].default_value = tuple(float(q) for q in unit(v3(-0.55, -0.40, 0.74)))
    k = n.m1('MAXIMUM', n.m1('ADD', k, n.m1('MULTIPLY', dt.outputs['Value'], relief)), 0.25)
    n.set(color=n.blend(1.0, c, (own, own, own, 1), 'MULTIPLY'), rough=rough, spec=0.25, sss=0.0, normal=nb, glowc=c, glow=n.m1('MULTIPLY', k, even)); return n.m


BUTTERY, DENT = '#ffeda8', '#f0cf7e'
CRATERS = [(-0.62, 0.50, 0.20), (-0.20, 0.78, 0.13), (0.34, 0.70, 0.17), (0.80, 0.28, 0.13), (-0.86, -0.06, 0.12), (0.74, -0.46, 0.17), (-0.60, -0.62, 0.15), (0.16, -0.86, 0.12), (-0.30, -0.84, 0.07), (0.62, 0.60, 0.07), (0.90, -0.12, 0.06), (-0.80, 0.27, 0.06), (0.50, -0.74, 0.06)]


def ground(V):
    """The clay ball with its thumb-pressed craters: how far out it is, and how deep in a dent."""
    k = np.ones(len(V)); d = np.zeros(len(V))
    for x, z, w in CRATERS:
        c = v3(x, -sqrt(max(0.0, 1 - x * x - z * z)), z); q = np.arccos(np.clip(V @ c, -1, 1)) / w; s = np.clip((1.0 - q) / 0.55, 0, 1); s = s * s * (3 - 2 * s); k -= 0.050 * (w / 0.17) ** 0.8 * s; k += 0.010 * (w / 0.17) ** 0.5 * np.exp(-((q - 1.12) / 0.20) ** 2); d = np.maximum(d, s)
    return k, d


def on_moon(x, z, up=0.0):
    p = v3(x, -sqrt(max(0.02, 1 - x * x - z * z)), z); return p * (1 + up)


def moon(eyes='closed', mouth='smile', look=(0, 0), turn=(0, 0, 0), brow=(0.0, 0.0), red=0.55, nose=1.0, gape=1.0, nosered=0.25):
    tidy(); ink = clay('#6a3a2e', rough=0.45, sss=0, lumps=0.3); lid = moonclay('#ffdf94'); H = on_moon
    with at((0, 0, 0), (FACE[0] + turn[0], turn[1], turn[2]), R0):
        def col(V):
            _, d = ground(V); x, y, z = V[:, 0], V[:, 1], V[:, 2]; c = np.tile(np.array(lin(BUTTERY)), (len(V), 1)); d = (0.62 * d)[:, None]; c = c * (1 - d) + np.array(lin(DENT)) * d
            g = red * np.exp(-((np.abs(x) - 0.56) / 0.17) ** 2 - ((z + 0.20) / 0.13) ** 2) * (y < 0); g = np.clip(g, 0, 1)[:, None]; return c * (1 - g) + np.array(lin('#ff9a86')) * g
        ball((0, 0, 0), 1, moonclay(), n=190, m=130, warp=lambda V: V * ground(V)[0][:, None], paint=col)
        for s in (-1, 1):
            k = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]; x, z = 0.315 * s, 0.10; p = H(x, z, -0.055)
            if k in ('squeeze',):       # > <
                ball(p, (0.175, 0.12, 0.13), lid, n=24, m=16); q = lambda u, v: H(x + u, z + v, 0.055); tube([q(0.13 * s, 0.10), q(-0.08 * s, 0.0), q(0.13 * s, -0.10)], [0.016, 0.026, 0.016], ink, n=8, s=1); continue
            eye(p, (0.24 * s, -1, 0.05), 0.200, k, look=look, lidm=lid, s=s, iris='#4f8fd8', big=0.72, lash=3, lashl=0.95, ink=ink, slant=0.16, al={'half': 96}.get(k), white='#fffdf4')
        # brows, nose
        t, u = brow
        for s in (-1, 1): tube([H(s * lerp(0.17, 0.46, q), 0.39 + u + 0.05 * (1 - (2 * q - 1) ** 2) - t * (q - 0.5) * 0.30, 0.012) for q in np.linspace(0, 1, 6)], [0.018, 0.034, 0.036, 0.020], moonclay('#dba45a'), n=9, s=3)
        ball(H(0, -0.115, -0.02 + 0.02 * nose), (0.120 * nose, 0.125 * nose, 0.108 * nose), moonclay(tuple(round(float(v), 4) for v in mix('#ffd98a', '#ff7f70', nosered))), n=32, m=22)
        mouth_(mouth, H, ink, gape)


def mouth_(kind, H, ink, gape=1.0):
    dark, tg = clay('#7a2a34', rough=0.45, sss=0, lumps=0.3), clay('#ff8f8f', rough=0.4)
    if kind in ('smile', 'small', 'smirk', 'wobble'):
        w, b, z0, sk = {'smile': (0.25, 0.115, -0.445, 0), 'small': (0.135, 0.055, -0.405, 0), 'smirk': (0.20, 0.09, -0.43, 0.055), 'wobble': (0.13, 0.0, -0.40, 0)}[kind]; U = np.linspace(-1, 1, 13)
        tube([H(u * w + (0.04 if sk else 0), z0 + b * u * u + sk * u + (0.022 * sin(u * 7) if kind == 'wobble' else 0), 0.004) for u in U], [0.012, 0.022, 0.026, 0.022, 0.012], ink, n=9, s=2)
        for s in (-1, 1): ball(H(s * w * 1.04 + (0.04 if sk else 0), z0 + b + sk * s, -0.008), (0.034, 0.022, 0.034), moonclay('#ffd98a'), n=14, m=10)
        return
    if kind in ('laugh', 'grin'):
        w, h = 0.30, 0.27 * gape; f = lambda u, v: H((2 * u - 1) * w, -0.335 + 0.075 * (2 * u - 1) ** 2 - h * v * (1 - (2 * u - 1) ** 2) ** 0.65, 0.008)
        sheet(f, 30, 9, dark); tube([f(u, 0) for u in np.linspace(0, 1, 15)], [0.014, 0.024, 0.014], ink, n=8, s=1); tube([f(u, 1) for u in np.linspace(0, 1, 21)], [0.012, 0.022, 0.012], ink, n=8, s=1); p = f(0.5, 0.80); ball(p + v3(0, 0.012, 0), (0.14, 0.03, 0.055 * gape), tg, n=18, m=12)
        tube([f(u, 0.10) + v3(0, -0.006, 0) for u in np.linspace(0.22, 0.78, 9)], [0.018, 0.030, 0.030, 0.018], gloss('#fffaf0', rough=0.25), n=8, s=1, flat=(1, 0.5), side=(0, 0, 1)); return
    w, h, z0 = {'o': (0.075, 0.095, -0.44), 'yawn': (0.175, 0.225, -0.50), 'gasp': (0.115, 0.080, -0.42), 'atchoo': (0.24, 0.17, -0.46)}[kind]; f = lambda a, v: H(cos(a) * w * v, z0 + sin(a) * h * v * (0.85 if sin(a) > 0 else 1), 0.008)
    sheet(lambda u, v: f(u * TAU, 0.002 + 0.998 * v), 30, 8, dark, closed=True); ring([f(a, 1.0) for a in np.linspace(0, TAU, 26, endpoint=False)], 0.024, moonclay('#f0b070') if kind != 'atchoo' else ink, n=9, s=2)
    if kind in ('yawn', 'atchoo'): p = f(-PI / 2, 0.58); ball(p + v3(0, 0.012, 0), (w * 0.62, 0.03, h * 0.34), tg, n=18, m=12)


MOONS = {
    'sleep': dict(eyes='closed', mouth='small', turn=(0.03, -0.05, 0)), 'open': dict(eyes='open', mouth='smile'),
    'left': dict(eyes='open', mouth='small', look=(-1.0, 0), turn=(0, 0, -0.13)), 'right': dict(eyes='open', mouth='small', look=(1.0, 0), turn=(0, 0, 0.13)), 'down': dict(eyes='open', mouth='small', look=(0, -1.15), turn=(0.12, 0, 0)),
    'happy': dict(eyes='happy', mouth='laugh', brow=(0.1, 0.04), red=0.8), 'wide': dict(eyes='wide', mouth='o', brow=(0.15, 0.09)), 'wink': dict(eyes=('open', 'happy'), mouth='smirk', brow=(0.0, 0.03), turn=(0, 0.07, 0)),
    'yawn': dict(eyes='closed', mouth='yawn', brow=(0.35, 0.07), turn=(-0.07, 0.04, 0)), 'sneeze-0': dict(eyes='half', mouth='gasp', brow=(0.55, 0.09), nose=1.12, nosered=0.62, turn=(-0.12, 0, 0), look=(0, 0.5)), 'sneeze-1': dict(eyes='squeeze', mouth='atchoo', brow=(-0.45, -0.045), nose=1.05, nosered=0.70, turn=(0.13, 0, 0), red=0.85),
    'tickled': dict(eyes='squeeze', mouth='laugh', gape=1.15, brow=(0.25, 0.05), red=0.95, turn=(-0.05, -0.12, 0))}


def nightcap():
    """Drawn over the moon, at the same place. The moon itself is there as a hole, so that the cap ends where the moon begins."""
    tidy(); k = knitted('#ff6595', '#fff6e2', n1=54, n2=1.9, stripe=1.35, duty=0.5, dark=0.40); tr = knitted('#fff6e2', n1=56, n2=1.8, rib=True, dark=0.25)
    with at((0, 0, 0), FACE, 1.0):
        ball((0, 0, 0), R0 * 1.002, clay(), n=120, m=80).is_holdout = True
        with at((0, 0, 0), (0.10, -0.20, 0)):
            tube([(0, 0, 2.55), (0.0, 0.05, 4.2), (0.55, 0.05, 5.75), (2.2, -0.10, 6.65), (4.3, -0.25, 6.0), (5.65, -0.45, 4.1), (6.0, -0.55, 2.5)], [4.22, 3.48, 2.50, 1.70, 1.12, 0.72, 0.42], k, n=64, s=8, caps=(0, 1), wob=0.012)
            with at((0, 0, 2.62)): lathe([(3.80, -0.50), (4.35, -0.54), (4.64, 0.0), (4.47, 0.52), (3.80, 0.66)], tr, n=112, s=4)
            bobble((6.1, -0.60, 1.55), 1.18, '#ffe27c', n=520, own=0.22)


# ---------- cotton wool ----------

SHADE = '#b3c1f4'


@cached
def cotton(soft=0.50):
    """The body of a cloud: fades out where it turns away from us, in wisps. Takes its colour from the mesh."""
    n = Nodes('cotton'); L = n.loc(); a = n.noise(L, 1.3, 5, 0.65); b = n.noise(L, 6.0, 5, 0.75); f = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']
    al = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('SUBTRACT', n.m1('ADD', f, n.m1('MULTIPLY', n.m1('SUBTRACT', b, 0.5), 0.55)), 1 - soft), 1 / (soft * 0.82), clampd=True), clampd=True)
    c = n.add('Attribute', attribute_name='Col').outputs['Color']; c = n.blend(0.25, c, n.ramp(b, [(0.3, SHADE), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=1.0, spec=0.0, normal=n.bump(b, 0.12, 0.6, n.bump(a, 0.3, 0.4)), alpha=al, glow=0.10, glowc=c); return n.m


def lumps(balls, rnd, per=5, lo=0.36, hi=0.52):
    """Smaller tufts on the front and the top of the big ones."""
    out = list(balls)
    for x, y, z, r in balls:
        for i in range(per):
            a = rnd.uniform(-0.4, PI + 0.4); t = rnd.uniform(0.35, 1.0); d = unit(v3(cos(a) * t, -sqrt(max(0, 1 - t * t)) - 0.15, sin(a) * t)); q = r * rnd.uniform(lo, hi); out.append((x + d[0] * r * 0.80, y + d[1] * r * 0.72, z + d[2] * r * 0.74, q))
    return out


def wad(balls, seed=1, thread=1.0, l=0.34, k=1.0, voxel=0.08, keep=None, per=5):
    """Pull a few balls of cotton wool together, with loose threads all round. Where two of them meet it is darker."""
    rnd = random.Random(seed); big = balls; balls = lumps(balls, rnd, per); O = []; B4 = np.array(balls, float); lo, hi = min(z - r for _, _, z, r in balls), max(z + r for _, _, z, r in balls)
    for x, y, z, r in balls:
        ph = rnd.uniform(0, TAU); w = lambda V, ph=ph: V * (1 + 0.07 * np.sin(V[:, 0] * 4.1 + ph) * np.sin(V[:, 1] * 3.7 + ph * 2) * np.sin(V[:, 2] * 4.4 + ph * 3) + 0.04 * np.sin(V[:, 0] * 9 + ph) * np.sin(V[:, 2] * 8 + ph))[:, None]
        O.append(ball((x, y, z), (r, r * 0.92, r * 0.94), None, n=30, m=20, warp=w))
    M = at.stack[-1].copy(); w0, sh = np.array(lin('#ffffff')), np.array(lin(SHADE)); L = np.array(M.to_3x3() @ Vector(unit(v3(-0.45, -0.45, 0.77))))
    def deep(p):
        d = np.sort(np.linalg.norm(p[:, None, :] - B4[None, :, :3], axis=2) / B4[None, :, 3], axis=1); return np.exp(-(np.maximum(d[:, 1] - 0.95, 0) / 0.11) ** 2)
    def col(p, n=None):
        s = 0.36 * deep(p) + 0.40 * np.clip(1 - (p[:, 2] - lo) / ((hi - lo) * 0.60), 0, 1)
        if n is not None: s = s + 0.42 * np.clip(0.25 - n @ L, 0, 1)
        s = np.clip(s, 0, 0.92)[:, None]; return w0 * (1 - s) + sh * s
    b = fuse(O, cotton(), voxel=voxel, smooth=2); dye(b, lambda P: col(local(P, M))); A = sum(r * r for *_, r in big); f = fluff(painted=True, dark='#d6defa', root=0.15, vary=0.12, light=0.16); colr = lambda p, n: col(p, n)
    fur(b, int(5200 * A * thread / k ** 2), l * 0.75 * k, r=0.0085 * k, mat=f, wild=1.2, curl=0.55, turns=0.8, seed=seed, m=8, tip=0.4, vary=0.7, keep=keep, edge=0.10, col=colr); fur(b, int(230 * A * thread / k ** 2), l * 1.35 * k, r=0.0050 * k, mat=f, wild=1.4, curl=0.6, turns=0.9, seed=seed + 9, m=10, tip=0.3, vary=0.6, keep=keep, edge=0.0, col=colr); return b


CLOUDS = {'a': [(-2.9, 0, -0.35, 1.25), (-1.4, 0.1, 0.45, 1.60), (0.45, 0, 0.90, 1.95), (2.2, 0.1, 0.15, 1.55), (3.45, 0, -0.50, 1.05), (0.1, -0.4, -0.45, 1.55), (-1.6, -0.3, -0.6, 1.25), (1.9, -0.3, -0.6, 1.2)],
          'b': [(-5.5, 0, -0.55, 1.10), (-4.0, 0.1, 0.10, 1.65), (-2.1, 0, 0.95, 1.80), (0.0, 0.2, 0.50, 1.90), (2.1, 0, 1.15, 1.80), (4.1, 0.1, 0.25, 1.70), (5.9, 0, -0.50, 1.20), (-2.9, -0.3, -0.70, 1.3), (-0.7, -0.4, -0.70, 1.45), (1.5, -0.3, -0.70, 1.4), (3.8, -0.3, -0.75, 1.25)],
          'c': [(-3.7, 0, -0.40, 1.0), (-2.5, 0.1, 0.25, 1.35), (-0.9, 0, -0.05, 1.45), (0.8, 0, 0.65, 1.75), (2.5, 0.1, 0.05, 1.4), (3.9, 0, -0.50, 0.95), (-1.5, -0.3, -0.65, 1.05), (0.7, -0.4, -0.60, 1.35), (2.3, -0.3, -0.7, 1.0)]}


def cloud(k):
    tidy()
    with at((0, 0, 0), FACE): wad(CLOUDS[k], seed={'a': 2, 'b': 5, 'c': 8}[k])


def cloudface(i):
    """0 asleep, 1 awake, 2 about to blow. It blows to the right."""
    tidy(); puffed = i == 2; ink = clay('#5a4a78', rough=0.5, sss=0, lumps=0.3); lid = wool('#e4dcff', scale=1.5, deep=0.10, own=0.16); fx, fz = 0.45, 0.10; yaw = 0.34 if puffed else 0.16
    B = [(-3.3, 0.2, -0.65, 1.10), (-2.0, 0.3, 0.25, 1.50), (0.45, 0, 0.20, 2.55), (2.8, 0.3, -0.20, 1.50), (4.0, 0.2, -0.75, 1.0), (-1.4, 0.2, -0.95, 1.2), (2.2, 0.35, 1.45, 1.15), (-0.6, 0.4, 1.95, 1.30), (1.0, 0.4, 2.05, 1.15)]
    if puffed: B += [(-0.78, -1.62, -0.70, 1.06), (1.98, -1.52, -0.70, 1.06)]
    with at((0, 0, 0), FACE):
        near = lambda p: (((p[:, 0] - fx) / 2.15) ** 2 + ((p[:, 2] - fz + 0.05) / 1.75) ** 2 < 1) & (p[:, 1] < 0.2)
        # the face itself is one smooth lump
        S = [q for q in B if q[3] > 2] + B[-2:] * puffed; R = [q for q in B if q not in S]; b = wad(R, seed=12, thread=1.0); wadface(S, near, [(fx + (1.42 * cos(yaw) * q + 0.55 * sin(yaw)), -0.66 if puffed else -0.42) for q in (-1, 1)], (0.62, 0.52, 0.95) if puffed else (0.44, 0.30, 0.75)); Hb = Hide(*[o for o in into.now.objects if o.name.startswith('face')])
        with at((fx, 0, fz), (0, 0, yaw)):
            H = lambda x, z, up=0.0: Hb.hit((x, -6, z), up=up)[0]
            for s in (-1, 1):
                p = H(0.92 * s, 0.42); eye(p + v3(0, 0.20, 0), (0.12 * s, -1, 0.05), 0.56, ('closed', 'open', 'wide')[i], look=(0.75, -0.15) if i == 2 else (0.15, 0.0), lidm=lid, s=s, iris='#5a9be0', big=0.74, lash=3, lashl=0.95, ink=ink, slant=0.18, al=(None, 40, 26)[i])
                tube([H(s * lerp(0.48, 1.30, u), 1.26 + (0.12 if i else 0) + 0.14 * (1 - (2 * u - 1) ** 2) + (0.14 * (1 - u) if puffed else -0.08 * u), 0.05) for u in np.linspace(0, 1, 5)], [0.06, 0.105, 0.06], wool('#9fb0e6', deep=0.2), n=9, s=3)
            ball(H(0, -0.08, 0.05), (0.30, 0.28, 0.26), wool('#ffb9c4', scale=1.5, deep=0.15, own=0.16), n=24, m=16)
            if not puffed: w, b_, z = (0.36, 0.14, -0.86) if i == 0 else (0.56, 0.27, -0.98); tube([H(u * w, z + b_ * u * u, 0.04) for u in np.linspace(-1, 1, 11)], [0.04, 0.07, 0.078, 0.07, 0.04], ink, n=8, s=2)
            else:
                c = H(0.10, -0.86, 0.12); ring([c + v3(cos(a) * 0.23, -0.05 - 0.03 * cos(a), sin(a) * 0.21) for a in np.linspace(0, TAU, 16, endpoint=False)], 0.10, wool('#ff9fb2', deep=0.2), n=10, s=2); ball(c, (0.18, 0.05, 0.16), clay('#8a3a5a', sss=0), n=16, m=10); return {'mouth': pic(c + v3(0.05, -0.2, 0))}


def wadface(S, near, cheeks, big):
    """The round lump with the face on it: short fluff in front, long at the rim. cheeks: where it is rosy (x, z); big: how wide, how high, how much."""
    M = at.stack[-1].copy(); O = [ball((x, y, z), (r, r * 0.86, r * 0.92), None, n=60, m=40) for x, y, z, r in S]; b = fuse(O, cotton(), voxel=0.08, smooth=3, name='face'); w0, sh = np.array(lin('#ffffff')), np.array(lin(SHADE)); L = np.array(M.to_3x3() @ Vector(unit(v3(-0.45, -0.45, 0.77))))
    def col(p, n=None):
        s = 0.42 * np.clip((0.2 - p[:, 2]) / 2.6, 0, 1) + (0.40 * np.clip(0.15 - n @ L, 0, 1) if n is not None else 0); s = np.clip(s, 0, 0.8)
        for x, z in cheeks: q = np.hypot((p[:, 0] - x) / big[0], (p[:, 2] - z) / big[1]); s = np.maximum(s, 0.55 * np.exp(-((q - 1.75) / 0.30) ** 2) * (p[:, 2] < z + 0.1) * (big[0] > 0.5))
        c = w0 * (1 - s[:, None]) + sh * s[:, None]
        for x, z in cheeks: g = (big[2] * np.exp(-(((p[:, 0] - x) / big[0]) ** 2 + ((p[:, 2] - z) / big[1]) ** 2) ** 1.3) * (p[:, 1] < 0.5))[:, None]; c = c * (1 - g) + np.array(lin('#ff93a8')) * g
        return c
    dye(b, lambda P: col(local(P, M))); f = fluff(painted=True, dark='#d6defa', root=0.15, vary=0.12, light=0.16)
    fur(b, 26000, 0.10, r=0.007, mat=f, wild=1.2, curl=0.4, seed=4, m=6, keep=near, col=lambda p, n: col(p, n)); fur(b, 26000, 0.26, r=0.0085, mat=f, wild=1.2, curl=0.55, turns=0.8, seed=5, m=8, tip=0.4, vary=0.7, keep=lambda p: ~near(p), edge=0.25, col=lambda p, n: col(p, n)); return b


def puff(i):
    tidy(); rnd = random.Random(20 + i); B = [(0, 0, 0, 0.58)] + [(0.42 * cos(a) * rnd.uniform(0.8, 1.15), rnd.uniform(-0.15, 0.10), 0.36 * sin(a) * rnd.uniform(0.8, 1.15), rnd.uniform(0.32, 0.50)) for a in [i * 0.7 + j * TAU / 5 for j in range(5)]]
    with at((0, 0, 0), FACE): wad(B, seed=30 + i, k=0.42, l=0.34, thread=0.30, voxel=0.035, per=2)


# ---------- foil ----------

@cached
def foil(hex, rough=0.24, light=0.16):
    n = Nodes('foil'); c = n.add('Attribute', attribute_name='Col').outputs['Color']; c = n.blend(1.0, lin(hex), c, 'MULTIPLY'); a = n.noise(n.loc(), 5, 4, 0.7)
    n.set(color=c, metal=0.80, rough=rough, spec=0.6, coat=0.3, coatr=0.1, normal=n.bump(a, 0.04, 0.45), glow=light, glowc=c); return n.m


def crumpled(hex, k=0.82, seed=1, q=0.47, deep=0.30, turn=0.0, crease=0.045):
    """A folded star: high along the points, low between them, and it has been in somebody's pocket."""
    rnd = np.random.default_rng(seed); n, m = 40, 6; f = star5(1.0, q); V = [(0, -deep * k, 0)]; F = []
    for j in range(1, m + 1):
        for i in range(n):
            a = i / n * TAU; x, z = f(a); u = j / m; w = (a / (TAU / 10)) % 2; w = w if w < 1 else 2 - w; h = deep * (1 - u) * (1 - 0.62 * w * min(1, u * 2.2)); e = 0 if j == m else 1; V.append(((x * u + e * rnd.normal() * 0.024) * k, -(h + rnd.normal() * crease * (0.35 + 0.65 * e)) * k, (z * u + e * rnd.normal() * 0.024) * k))
    at_ = lambda j, i: 1 + (j - 1) * n + i % n
    for i in range(n): F.append((0, at_(1, i), at_(1, i + 1)))
    for j in range(1, m):
        for i in range(n): a, b, c, d = at_(j, i), at_(j, i + 1), at_(j + 1, i + 1), at_(j + 1, i); F += ([(a, d, c), (a, c, b)] if (i + j) % 2 else [(a, d, b), (d, c, b)])
    V = np.array(V); T = np.array(F); W3 = V[T].reshape(-1, 3); sh = rnd.uniform(0.62, 1.12, len(T)); C = np.c_[np.repeat(np.stack([sh, sh, sh], 1), 3, 0), np.ones(len(T) * 3)]
    with at((0, 0, 0), (0, turn, 0)): o = mk(W3, [(3 * i, 3 * i + 2, 3 * i + 1) for i in range(len(T))], foil(hex), col=C, smooth=False)
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.02; s.offset = 1; return o


FOILS = ('#ffd55c', '#e4ecfb', '#ffbfd4')


def foilstar(i):
    tidy()
    with at((0, 0, 0), FACE): crumpled(FOILS[i], seed=3 + i, turn=(0.10, -0.14, 0.05)[i], k=0.88)


def tinsel(P, l, cols, n, seed=1, r=0.016):
    """Bright needles all round a thread, lying back along it."""
    g = np.random.default_rng(seed); S = spline(P, 24); T, A, B = frames(S); u = g.random(n) ** 0.85; j = (u * (len(S) - 1)).astype(int); a = g.uniform(0, TAU, n); O = A[j] * np.cos(a)[:, None] + B[j] * np.sin(a)[:, None]; L = np.interp(u, np.linspace(0, 1, len(l)), l) * g.uniform(0.6, 1.1, n); D = O * 0.8 + T[j] * g.uniform(0.35, 0.95, n)[:, None]; D /= np.linalg.norm(D, axis=1)[:, None]
    t = np.linspace(0, 1, 4); X = S[j][:, None, :] + D[:, None, :] * (L[:, None] * t)[:, :, None] + T[j][:, None, :] * (L[:, None] * t ** 2 * 0.35)[:, :, None]; M = np.array(at.stack[-1]); X = X @ M[:3, :3].T + M[:3, 3]; c = np.array([lin(q) for q in cols])[g.integers(0, len(cols), n)]; c[:, :3] *= g.uniform(0.75, 1.0, n)[:, None]
    strands(X, r * np.linspace(1, 0.6, 4)[None, :], sparkle(), col=c)


@cached
def sparkle():
    n = Nodes('sparkle'); c = n.add('Attribute', attribute_name='Col').outputs['Color']; n.set(color=c, metal=0.75, rough=0.28, glow=0.30, glowc=c); return n.m


def comet():
    """Flies down to the right: the tail streams up to the left."""
    tidy()
    with at((0, 0, 0), FACE):
        d = unit(v3(-0.80, 0, 0.60)); s = v3(0.60, 0, 0.80)
        for i, (o, L, b, cols, n) in enumerate(((0.0, 5.1, 0.0, ('#ffd34e', '#fff0b8', '#ffb83a'), 3400), (0.30, 4.3, 0.45, ('#ffc4d8', '#fff0f4', '#ff9fc0'), 2300), (-0.30, 4.4, -0.42, ('#e6ecfb', '#ffffff', '#bcd4ff'), 2300), (0.12, 3.0, 0.95, ('#ffd34e', '#fff0b8'), 1100), (-0.14, 3.1, -0.90, ('#ffd34e', '#ffc4d8'), 1100))):
            P = [s * o * 0.6 + d * 0.25, s * (o + b * 0.10) + d * L * 0.33, s * (o * 1.1 + b * 0.5 + 0.10 * sin(i * 2)) + d * L * 0.68, s * (o * 1.2 + b * 1.05) + d * L]; tinsel(P, (0.40, 0.46, 0.34, 0.12), cols, n, seed=40 + i)
        with at((0, -0.35, 0)): crumpled('#ffe07c', seed=9, turn=0.25, k=1.05)


# ---------- paper snowflakes ----------

def cutout(outer, holes, k=0.6, fold=0.22):
    """A sheet folded in twelve and cut. `outer`: half an arm, (along, across); the arm is mirrored and goes round six times."""
    def spin(pts, i): a = i * PI / 3 + PI / 2; return [(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)) for x, y in pts]
    loops = []
    ring_ = []
    for i in range(6): ring_ += spin([(x, -y) for x, y in outer[::-1]], i) + spin([p for p in outer if p[1] > 1e-6], i)
    loops.append(ring_); loops += [spin(h, i) for h in holes for i in range(6)]
    c = bpy.data.curves.new('flake', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'
    for l in loops:
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, l): q.co = (x * k, y * k, 0, 1)
    o = bpy.data.objects.new('flake', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me)
    for i in range(6): a = i * PI / 6; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(-sin(a), cos(a), 0))
    bm.verts.index_update(); V = [tuple(v.co) for v in bm.verts]; F = [tuple(v.index for v in q.verts) for q in bm.faces]; bm.free()
    bpy.data.objects.remove(o); bpy.data.curves.remove(c); bpy.data.meshes.remove(me); V = np.array(V); a = np.arctan2(V[:, 1], V[:, 0]) - PI / 2; r = np.hypot(V[:, 0], V[:, 1])
    f = np.abs((a + PI / 6) % (PI / 3) - PI / 6); W3 = np.stack([V[:, 0], -fold * r * (np.cos(f) - np.sin(f) / math.tan(PI / 6)), V[:, 1]], 1); m = paper(); p = mk(W3, [f[::-1] for f in F], m, smooth=False); t = p.modifiers.new('t', 'SOLIDIFY'); t.thickness = 0.022; t.offset = 0; return p


@cached
def paper(hex='#ffffff'):
    n = Nodes('paper'); a = n.noise(n.loc(), 14, 4, 0.7); n.set(color=n.blend(0.12, lin(hex), n.ramp(a, [(0.3, '#b8c4e8'), (0.7, '#ffffff')]), 'MULTIPLY'), rough=0.9, spec=0.1, normal=n.bump(a, 0.01, 0.3), glow=0.16, glowc=lin('#f4f7ff')); return n.m


def dot(x, y, r, n=14, sx=1.0): return [(x + cos(a) * r * sx, y + sin(a) * r) for a in np.linspace(0, TAU, n, endpoint=False)]
def love(x, r, n=22): return [(x + heart(r)(a)[1], heart(r)(a)[0]) for a in np.linspace(0, TAU, n, endpoint=False)]
def dia(x, l, w): return [(x + l, 0), (x, w), (x - l, 0), (x, -w)]
def between(pts): c, s = cos(PI / 6), sin(PI / 6); return [(x * c - y * s, x * s + y * c) for x, y in pts]


FLAKES = [
    ([(1.0, 0), (0.88, 0.10), (0.80, 0.065), (0.78, 0.30), (0.66, 0.30), (0.62, 0.075), (0.53, 0.075), (0.50, 0.25), (0.38, 0.215)], [dia(0.40, 0.12, 0.055), between(dot(0.22, 0, 0.055))]),
    ([(1.0, 0), (0.97, 0.12), (0.88, 0.21), (0.75, 0.24), (0.62, 0.20), (0.53, 0.16), (0.46, 0.265)], [love(0.74, 0.155), between(dia(0.30, 0.13, 0.05))]),
    ([(1.0, 0), (0.80, 0.16), (0.74, 0.07), (0.64, 0.09), (0.70, 0.34), (0.56, 0.24), (0.47, 0.10), (0.36, 0.208)], [dot(0.46, 0, 0.055), between(dia(0.24, 0.08, 0.05)), dia(0.80, 0.07, 0.035)]),
    ([(1.0, 0), (0.98, 0.09), (0.90, 0.13), (0.85, 0.10), (0.86, 0.24), (0.76, 0.33), (0.66, 0.30), (0.64, 0.19), (0.60, 0.346)], [dia(0.70, 0.13, 0.085), between(dot(0.47, 0, 0.075)), dia(0.32, 0.12, 0.06)])]


def flake(i):
    tidy()
    with at((0, 0, 0), (FACE[0] + 0.05, 0, 0.12)): cutout(*FLAKES[i])


MBOX, STAR, PUFF, FLK = (-50, -50, 50, 50), (-10, -10, 10, 10), (-13, -13, 13, 13), (-6.6, -6.6, 6.6, 6.6)
SPRITES = {
    **{f'moon-{k}': dict(box=MBOX, ppu=6, make=(lambda a=a: moon(**a))) for k, a in MOONS.items()}, 'moon-cap': dict(box=(-53, -88, 72, 0), ppu=6, make=nightcap),
    'cloud-a': dict(box=(-50, -36, 53, 28), ppu=4, make=lambda: cloud('a')), 'cloud-b': dict(box=(-74, -37, 81, 28), ppu=4, make=lambda: cloud('b')), 'cloud-c': dict(box=(-54, -32, 57, 27), ppu=4, make=lambda: cloud('c')),
    **{f'cloud-face-{i}': dict(box=(-53, -42, 61, 29), ppu=4, make=(lambda i=i: cloudface(i))) for i in range(3)},
    **{f'foilstar-{i}': dict(box=STAR, glow=[(0, 0, 11, ('#ffe08a', '#e6eeff', '#ffd0e0')[i])], make=(lambda i=i: foilstar(i))) for i in range(3)},
    'comet': dict(box=(-43, -35, 12, 11), glow=[(0, 0, 16, '#ffe08a')], make=comet),
    **{f'puff-{i}': dict(box=PUFF, make=(lambda i=i: puff(i))) for i in range(3)}, **{f'flake-{i}': dict(box=FLK, ppu=10, make=(lambda i=i: flake(i))) for i in range(4)}}
