"""By daylight: the sun, and everybody who comes past the house before lunch. An ice-cream van with a penguin in it, a snow plough that is
too small for its driver, a tram, a duck with a great deal to do, a snowball that has got out of hand.
What is in the sky, the giant snowball and the ice have their origin in the MIDDLE; everything else on the ground under it (y = 0). Everybody goes to the right."""
from wonders import *
import _beasts as Bt, birds as Bd, critters as Cr, sky as Sk, street as St, toys as Ty, wall as Wl


# ---------- tools ----------

def fresh(even=False):
    """A clean bench in the usual daylight. even: the light comes from where we stand, for things the game turns round, so that no side of them is the lit one."""
    tidy(); w, o = bpy.context.scene.world.node_tree.nodes, bpy.data.objects['sun']
    lo, hi, amb, key, d = ('#dfe4f8', '#dfe4f8', 0.62, 2.45, (0, CT, -ST)) if even else ('#7f86b8', '#f2f5ff', 0.60, 2.75, (0.72, 0.80, -1.15))
    w['sky'].inputs[6].default_value, w['sky'].inputs[7].default_value, w['Background'].inputs[1].default_value = lin(lo), lin(hi), amb
    o.data.energy = key; o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()


Z = lambda y, d=0.0: E(0, y, d)[2]            # how high something d deep has to be to show up at y
dark = lambda hex='#4a2a2e': clay(hex, rough=0.45, sss=0, lumps=0.3)


def solid(R, mat, **k):
    """A closed loft with its outside outside: something to cut with."""
    R = np.asarray(R, float); m, n, _ = R.shape; V = R.reshape(-1, 3) - R.reshape(-1, 3).mean(0); F = [tuple(f) for f in grid(m, n, True)[0]] + [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]
    return loft(R[:, ::-1] if sum(V[f[0]] @ np.cross(V[f[i]], V[f[i + 1]]) for f in F for i in range(1, len(f) - 1)) < 0 else R, mat, **k)


def inside(x, z, P, near=0.0):
    """Which of the points lie within the outline P, or this near to it."""
    P = np.asarray(P, float); Q = np.roll(P, -1, 0); odd = np.zeros(len(x), bool); far = np.full(len(x), 9.0)
    for (x0, z0), (x1, z1) in zip(P, Q):
        if z0 != z1: odd ^= ((z0 > z) != (z1 > z)) & (x < (x1 - x0) * (z - z0) / (z1 - z0) + x0)
        dx, dz = x1 - x0, z1 - z0; t = np.clip(((x - x0) * dx + (z - z0) * dz) / max(1e-9, dx * dx + dz * dz), 0, 1); far = np.minimum(far, np.hypot(x - x0 - t * dx, z - z0 - t * dz))
    return odd | (far < near)


def mould(P, prof, mat, closed=True, **k):
    """A strip of moulding along the outline P (x, z). prof: its section, (how far to the left of the way we go, how deep)."""
    P = np.asarray(P, float); n = len(P); R = []
    for i in range(n):
        a = P[i] - P[i - 1] if (closed or i) else P[1] - P[0]; b = P[(i + 1) % n] - P[i] if (closed or i < n - 1) else a; a, b = unit(a), unit(b); u, v = v3(-a[1], a[0]), v3(-b[1], b[0]); m = u + v; m = m / max(0.2, m @ u)
        R.append([(P[i][0] + m[0] * o, y, P[i][1] + m[1] * o) for o, y in prof])
    return solid(R, mat, **{'sharp': 40, **k}) if not closed else loft(R + R[:1], mat, cap=(False, False), **{'sharp': 40, **k})


def back(y, f, *a, x=0.0):
    """The same thing, y further away: so that the near wheels, and not the middle of the car, stand on the origin."""
    with at((x, y, 0)): return f(*a)


def heading(d, y=(0, 0, 1)):
    """A bench at the origin whose +Z runs along d."""
    return basis((0, 0, 0), d, y)


# ---------- the sun: the moon's loud cousin ----------

RS = 4.28          # 86 across
YOLK, EGG, CHEEK, FRECK, BROW = '#ffdc3c', '#ffb71e', '#ff5a44', '#ea7d1e', '#e2640c'
at_sun = Sk.on_moon          # a point on the ball, seen from the front


@cached
def sunfelt(hex=None, even=0.80, own=0.32, relief=0.60, fuzz=1.0, rim=0.26):
    """Felt that gives most of the light itself: a sun has no shady side. A little less at the rim and in the hollows; cheeks and noses are modelled as if from the upper left."""
    n = Nodes('sunfelt'); g = n.add('NewGeometry'); L = g.outputs['Position']; c = lin(hex) if hex else n.add('Attribute', attribute_name='Col').outputs['Color']
    a = n.noise(L, 6, 6, 0.75); b = n.noise(L, 34, 4, 0.7); c = n.blend(0.30 * min(1, fuzz), c, n.ramp(a, [(0.28, '#f0a860'), (0.48, '#fff4dc'), (0.62, '#ffffff')]), 'MULTIPLY'); nb = n.bump(b, 0.03, 0.55 * fuzz, n.bump(a, 0.07, 0.50 * fuzz))
    lw = n.add('LayerWeight', {'Blend': 0.5, 'Normal': nb}).outputs['Facing']; ao = n.add('AmbientOcclusion', {'Distance': 0.5}, samples=8).outputs[1]
    k = n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('POWER', lw, 1.8), rim)), n.m1('ADD', 0.45, n.m1('MULTIPLY', ao, 0.55)))
    nz = n.add('VectorMath', operation='NORMALIZE'); n.put(nz.inputs[0], L); df = n.add('VectorMath', operation='SUBTRACT'); n.put(df.inputs[0], nb); n.put(df.inputs[1], nz.outputs[0]); dt = n.add('VectorMath', operation='DOT_PRODUCT'); n.put(dt.inputs[0], df.outputs[0]); dt.inputs[1].default_value = tuple(float(q) for q in unit(v3(-0.55, -0.40, 0.74)))
    k = n.m1('MAXIMUM', n.m1('ADD', k, n.m1('MULTIPLY', dt.outputs['Value'], relief)), 0.28)
    n.set(color=n.blend(1.0, c, (own, own, own, 1), 'MULTIPLY'), rough=0.9, spec=0.08, normal=nb, glowc=c, glow=n.m1('MULTIPLY', k, even)); return n.m


@cached
def sunfluff(even=0.78, own=0.30):
    """The loose ends of it."""
    n = Nodes('sunfluff'); h = n.add('HairInfo'); c = n.add('Attribute', attribute_name='Col').outputs['Color']
    c = n.blend(0.30, c, n.ramp(h.outputs['Random'], [(0.0, '#f0a050'), (0.45, '#ffffff'), (0.85, '#ffffff'), (1.0, '#fff2c0')]), 'MULTIPLY'); c = n.blend(0.40, c, n.ramp(h.outputs['Intercept'], [(0.0, '#e08a40'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=n.blend(1.0, c, (own, own, own, 1), 'MULTIPLY'), rough=1.0, spec=0.05, glow=even, glowc=c); return n.m


def lips(w, z0, h, up=0.0, top=0.0, sk=0.0, x0=0.0, p=0.62, n=46):
    """The edge of an open mouth: w to either side of x0, its corners `up` higher than its middle, h deep below the line and `top` above it."""
    out = []
    for a in np.linspace(0, TAU, n, endpoint=False) + PI / 2: u = cos(a); e = max(0.0, 1 - u * u) ** p; out.append((x0 + w * u, z0 + up * u * u + sk * u + (top if sin(a) > 0 else -h) * e))
    return [tuple(q) for q in Wl.soft_(out, 2)]


# where it opens, which teeth (place, width, how long), how much tongue
GOBS = {
    'grin': dict(rim=dict(w=0.36, z0=-0.385, h=0.215, up=0.115), teeth=((-0.215, 0.085, 0.070), (-0.108, 0.115, 0.105), (0.135, 0.120, 0.110), (0.245, 0.080, 0.065)), tongue=(0.02, 0.17, 0.075)),
    'cheeky': dict(rim=dict(w=0.27, z0=-0.415, h=0.135, up=0.075, sk=0.075, x0=0.04), teeth=((-0.02, 0.105, 0.080), (0.095, 0.100, 0.080)), tongue=None),
    'laugh': dict(rim=dict(w=0.40, z0=-0.300, h=0.430, up=0.090, p=0.52), teeth=((-0.255, 0.090, 0.075), (-0.145, 0.120, 0.110), (0.120, 0.125, 0.115), (0.240, 0.090, 0.075)), tongue=(0.0, 0.225, 0.150)),
    'oh': dict(rim=dict(w=0.175, z0=-0.515, h=0.235, top=0.205, p=0.5), teeth=(), tongue=(0.0, 0.100, 0.060)),
    'yawn': dict(rim=dict(w=0.285, z0=-0.470, h=0.330, top=0.260, p=0.5), teeth=((-0.062, 0.105, 0.075), (0.062, 0.105, 0.075)), tongue=(0.0, 0.185, 0.110)),
    'atchoo': dict(rim=dict(w=0.330, z0=-0.450, h=0.235, top=0.130, up=0.0, p=0.42), teeth=((-0.165, 0.110, 0.080), (-0.045, 0.110, 0.095), (0.180, 0.110, 0.080)), tongue=(0.0, 0.190, 0.085)),
    'snore': dict(rim=dict(w=0.215, z0=-0.500, h=0.085, up=0.085, sk=-0.035, x0=-0.02), teeth=((-0.04, 0.100, 0.055),), tongue=None)}
DOTS = [(-0.235, -0.150, 0.030), (-0.335, -0.115, 0.023), (-0.315, -0.215, 0.034), (-0.425, -0.170, 0.026), (-0.225, -0.250, 0.021), (-0.060, 0.045, 0.021), (0.045, 0.075, 0.026), (0.225, -0.165, 0.026), (0.320, -0.130, 0.033), (0.290, -0.235, 0.024), (0.410, -0.195, 0.031), (0.395, -0.095, 0.020)]


def sun(eyes='open', er=0.225, mouth='grin', look=(0.0, 0.0), turn=(0, 0, 0), brow=(0.0, 0.0), red=1.0, nose=1.0, nosered=0.35, cz=-0.185, puff=0.085, al=14, flying=False, iris='#28a878', big=0.70):
    """Round, wide awake and never quiet. brow = (how sorry, how high); cz, puff: where its cheeks are and how fat."""
    fresh(); H, g = at_sun, GOBS[mouth]; rim = lips(**g['rim']); ink = dark('#7a3416'); lid = sunfelt('#ffcb30', relief=0.35); CK = [H(0.575 * s, cz) for s in (-1, 1)]
    with at((0, 0, 0), (Sk.FACE[0] + turn[0], turn[1], turn[2]), RS):
        def shape(V):
            k = 1 + 0.010 * np.sin(V[:, 0] * 5 + 1) * np.sin(V[:, 2] * 4 + 2)
            for c in CK: k = k + puff * np.exp(-(np.linalg.norm(V - c, axis=1) / 0.245) ** 2.6)
            return V * k[:, None]
        def col(p, n=None):
            u = p / np.linalg.norm(p, axis=1)[:, None]; e = np.clip((-u[:, 1] - 0.05) / 0.75, 0, 1)[:, None]; e = e * e * (3 - 2 * e); c = np.array(lin(EGG)) * (1 - e) + np.array(lin(YOLK)) * e
            for q in CK: w = (red * 0.92 * np.exp(-(np.linalg.norm(u - unit(q), axis=1) / 0.205) ** 4))[:, None]; c = c * (1 - w) + np.array(lin(CHEEK)) * w
            return c
        M = at.stack[-1].copy(); b = ball((0, 0, 0), 1, sunfelt(), n=180, m=120, warp=shape); y = lambda x, z: H(x, z)[1]; c0 = np.mean(rim, 0)
        carve(b, solid([[(c0[0] + (x - c0[0]) * q, -1.3 if d is None else y(x, z) + d, c0[1] + (z - c0[1]) * q) for x, z in rim] for d, q in ((None, 1.0), (0.05, 1.0), (0.20, 0.95), (0.32, 0.78), (0.38, 0.40))], dark('#8f2036'))); dye(b, lambda P: col(local(P, M)))
        # what is left bare
        E2 = [H(0.30 * s, 0.13) for s in (-1, 1)]; keep = lambda p: ~(((p[:, 1] < 0) & inside(p[:, 0], p[:, 2], rim, 0.034)) | (np.linalg.norm(p - E2[0], axis=1) < 0.22) | (np.linalg.norm(p - E2[1], axis=1) < 0.22) | (np.linalg.norm(p - H(0, -0.115), axis=1) < 0.12))
        fur(b, 90000, 0.030, r=0.0016, mat=sunfluff(), wild=1.1, curl=0.5, seed=3, keep=keep, col=col); fur(b, 26000, 0.052, r=0.0013, mat=sunfluff(), wild=1.0, curl=0.7, seed=4, m=7, keep=keep, edge=0.02, col=col)
        # mouth
        ring([(x, y(x, z) - 0.004, z) for x, z in rim], 0.021, sunfelt('#d9501c', fuzz=0.4), n=10, s=2)
        th, tg = shiny('#fffaf0', 0.42), sunfelt('#ff7d86', fuzz=0.35, relief=0.4)
        if g['tongue']:
            x, w, h = g['tongue']; zb = min(z for _, z in rim); p = v3(x, y(x, zb) + 0.17, zb + h * 0.75); ball(p, (w, 0.16, h), tg, n=26, m=18)
        for x, w, h in g['teeth']: zt = max(z for q, z in rim if abs(q - x) < 0.05); box((x, y(x, zt) + 0.055, zt - h * 0.5 + 0.012), (w, 0.055, h + 0.03), th, bev=0.024, rot=(0, 0.10 * sin(x * 40), 0))
        if mouth == 'cheeky': p = v3(0.215, y(0.215, -0.44) - 0.01, -0.445); tube([p + v3(-0.01, 0.09, 0.02), p + v3(0.0, -0.03, -0.005), p + v3(0.025, -0.055, -0.065)], [0.062, 0.070, 0.066], tg, n=18, s=5, flat=(1, 0.45), side=(1, 0, 0))
        if mouth == 'yawn': p = v3(0, y(0, -0.25) + 0.24, -0.265); tube([p, p + v3(0, 0, -0.07), p + v3(0, 0, -0.11)], [0.022, 0.028, 0.038], tg, n=12, s=4)
        # eyes, brows
        for s in (-1, 1):
            k = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]; x, z = 0.30 * s, 0.13; p = H(x, z, -0.060)
            if k == 'squeeze':       # > <
                ball(p, (0.20, 0.13, 0.15), lid, n=26, m=18); q = lambda u, v: H(x + u, z + v, 0.070); tube([q(0.16 * s, 0.115), q(-0.085 * s, 0.0), q(0.16 * s, -0.115)], [0.020, 0.032, 0.020], ink, n=9, s=1)
            else: eye(p, (0.20 * s, -1, 0.05), er, k, look=look, lidm=lid, s=s, iris=iris, big=big, ink=ink, slant=0.10, al=al if k != 'half' else 90, white='#fffef8', line=1.15, spark=1.15)
            t, u = brow if not isinstance(brow[0], tuple) else brow[0 if s < 0 else 1]
            P = [H(s * lerp(0.135, 0.485, q), 0.455 + u + 0.055 * (1 - (2 * q - 1) ** 2) - t * (q - 0.5) * 0.32, 0.020) for q in np.linspace(0, 1, 6)]
            if flying: c, a = (v3(0.335, -0.95, 0.745), rad(-34)) if s > 0 else (v3(-0.215, -0.95, 0.835), rad(24)); P = [c + v3(cos(a) * q * s - sin(a) * k_, 0, sin(a) * q * s + cos(a) * k_) for q in np.linspace(-0.175, 0.175, 6) for k_ in (0.075 - 2.4 * q * q,)]
            f = tube(P, [0.030, 0.050, 0.054, 0.030], sunfelt(BROW), n=12, s=4)
            bw = np.array(lin(BROW)); fur(f, 2600, 0.060, r=0.0045, mat=sunfluff(), comb=(0.8 * s, -0.2, 0.25), wild=0.5, seed=6 + s, tip=0.3, col=lambda p: np.tile(bw, (len(p), 1)))
        ball(H(0, -0.115, 0.012 * nose), (0.145 * nose, 0.150 * nose, 0.130 * nose), sunfelt(tuple(round(float(v), 4) for v in mix('#ff9a30', '#ff4530', nosered)), fuzz=0.35), n=36, m=24)
        fr = sunfelt(FRECK, fuzz=0.35, relief=0.3)
        if not flying: bare = inside(*np.array(DOTS).T[:2], rim, 0.05); [ball(H(x, z, 0.004 + puff * math.exp(-(np.linalg.norm(H(x, z) - CK[int(x > 0)]) / 0.245) ** 2.6)), (r, r * 0.55, r * 0.92), fr, n=14, m=9) for (x, z, r), q in zip(DOTS, bare) if not q]
        return b


def sneeze():
    """So hard that the eyebrows and the freckles come off."""
    sun('squeeze', mouth='atchoo', turn=(0.10, 0.05, 0.0), nose=1.26, nosered=1.0, puff=0.105, cz=-0.13, flying=True); fr = sunfelt(FRECK, fuzz=0.35, relief=0.3)
    with at((0, 0, 0), Sk.FACE):
        for a, d, r in ((203, 3.0, 0.14), (209, 4.75, 0.20), (218, 4.0, 0.13), (223, 5.45, 0.17), (230, 4.7, 0.22), (246, 3.7, 0.15), (281, 3.75, 0.17), (300, 4.6, 0.14), (311, 5.35, 0.21), (318, 4.6, 0.15), (327, 5.3, 0.17), (334, 4.0, 0.19), (345, 3.1, 0.13)): p = v3(cos(rad(a)) * d, -4.4, sin(rad(a)) * d); ball(p, (r, r * 0.7, r), fr, n=14, m=10)


def sleeping():
    """With a bubble at the nose. It has had a long day."""
    sun('closed', mouth='snore', turn=(0.07, 0.10, 0.03), brow=(0.10, -0.045), red=0.95, puff=0.075)
    with at((0, 0, 0), (Sk.FACE[0] + 0.07, 0.10, 0.03), RS): p = at_sun(0.225, -0.235, 0.10); ball(p, (0.150, 0.150, 0.150), bubble(), n=40, m=28); tube([at_sun(0.075, -0.165, 0.05), p + v3(-0.10, 0, 0.055)], [0.030, 0.045], bubble(), n=14, s=3, caps=(0, 0)); ball(p + v3(-0.055, -0.125, 0.065), (0.030, 0.012, 0.040), lampglow('#ffffff', 2.2), rot=(0.4, 0.5, 0), n=12, m=9)


@cached
def bubble():
    n = Nodes('bubble'); n.set(color=lin('#dff4ff'), rough=0.04, spec=0.6, coat=1.0, coatr=0.03, glow=0.25, glowc=lin('#dff4ff')); f = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']; n.set(alpha=n.m1('ADD', 0.16, n.m1('MULTIPLY', n.m1('POWER', f, 2.2), 0.84), clampd=True)); return n.m


SUNS = {'smile': dict(eyes='open', look=(0.0, 0.05), brow=(0.05, 0.03)), 'wink': dict(eyes=('open', 'happy'), mouth='cheeky', look=(0.25, 0.0), brow=((0.10, 0.085), (0.0, -0.055)), turn=(0, 0.10, 0.06), cz=-0.165),
        'laugh': dict(eyes='happy', mouth='laugh', brow=(0.25, 0.045), turn=(-0.10, -0.08, 0), cz=-0.135, puff=0.105), 'wow': dict(eyes='wide', er=0.250, mouth='oh', look=(0, 0.10), brow=(0.25, 0.215), big=0.50, al=4, puff=0.05),
        'yawn': dict(eyes='closed', mouth='yawn', brow=(0.55, 0.055), turn=(-0.12, 0.05, 0), puff=0.06)}


def rays():
    """Sixteen stuffed points sewn to a woollen ring. Every other one is short. The game turns it, so the light has no direction."""
    fresh(even=True); rnd = random.Random(5); N = 16; felts, knits = (felt('#ff9a26', scale=0.8), felt('#ff8a1c', scale=0.8)), (knitted('#ffd23a', n1=15, n2=4.6, dark=0.50), knitted('#f0502e', n1=15, n2=4.6, dark=0.50))
    with at((0, 0, 0), Sk.FACE):
        for i in range(N):
            long = i % 2 == 0; a = (i + rnd.uniform(-0.10, 0.10)) / N * TAU + 0.10; l = (3.12 if long else 2.22) * rnd.uniform(0.95, 1.05); d, s = v3(cos(a), 0, sin(a)), v3(-sin(a), 0, cos(a)); o = d * 3.42 + v3(0, -0.06 if long else 0.10, 0)
            bent = 0.42 if i == 6 else rnd.uniform(-0.05, 0.05); w, t = (2.10, 0.66) if long else (1.85, 0.60); m = felts[(i // 2) % 2] if long else knits[(i // 2) % 2]
            f, c, hw = cushion(o, d, s, l, w, t, m, bent)
            fur(f, 5000, 0.075, r=0.0055, mat=fluff(('#ff9a26' if long else ('#ffd23a', '#f0502e')[(i // 2) % 2]), dark='#c8602a', light=0.10), wild=0.8, seed=i, edge=0.10)
            if not long: continue
            h = Hide(f); yl = felt('#ffd94a', scale=0.8); q = 1.52
            if i == 10: h.patch(c(0.50) , lambda b: (0.36 * cos(b) / max(abs(cos(b)), abs(sin(b))) * (1 + 0.1 * sin(b)), 0.34 * sin(b) / max(abs(cos(b)), abs(sin(b)))), felt('#46b8c8', scale=0.8), side=s, sew=yarn('#fff6e0'), every=12, sr=0.026, up=0.02)       # mended
            else: h.patch(c(0.455), lambda b, k=(1.0 if i != 6 else 0.8): tri(b, k * 0.42, k * 1.25), yl, side=s, sew=yarn('#e8661c'), every=9, sr=0.022, up=0.02)
            for v in np.linspace(0.36, 0.88, 6):          # blanket stitch along both edges
                for e in (-1, 1): p = c(v) + s * e * hw(v); tube([p + s * e * 0.02 + v3(0, 0.03, 0), p - s * e * 0.0 - v3(0, 0.16, 0), c(v - 0.015) + s * e * (hw(v) - 0.20) - v3(0, t * 0.62 * (hw(v) * 2 / w) ** 0.6 + 0.10, 0)], 0.044, yarn('#fff0b4'), n=7, s=3)
        hoop(3.62, 0.30, yarn('#ffc02a', twist=3.4), m=120, axis='y', n=18)
        # somebody is having a ride
        p = v3(cos(0.10 + 14 / N * TAU), 0, sin(0.10 + 14 / N * TAU)) * 5.05 + v3(0, -0.40, 0); q = rad(-40)
        with at(p, (0, q, 0), 0.30): lady()


def tri(b, w, h):
    """A triangle by angle, for Hide.patch: its point is where the ray's point is."""
    b = b % TAU; P = [v3(-w, -h * 0.42), v3(w, -h * 0.42), v3(0, h * 0.58)]; e = v3(cos(b), sin(b)); best = 9.0
    for p, q in zip(P, P[1:] + P[:1]):
        d = q - p; n = v3(d[1], -d[0]); c = n @ e
        if c > 1e-6: best = min(best, (n @ p) / c)
    best *= 1 - 0.10 * (best > 0.8 * h * 0.58); return -e[0] * best, e[1] * best


def cushion(o, d, s, l, w, t, mat, bend=0.0, m=30, n=36):
    """A stuffed felt triangle: from o along d, s is across. Gives back the thing, its middle line and its half width."""
    e = lambda v: sqrt(max(0.0, 1 - max(0.0, (v - 0.90) / 0.10) ** 2)); hw = lambda v: (w / 2 * (1 - v) ** 0.86 + 0.13) * e(v) + 0.004; c = lambda v: o + d * l * v * (1 - 0.22 * abs(bend) * v * v) + s * bend * l * v ** 2.2; R, L = [], []
    for v in 1 - (1 - np.linspace(0, 1, m)) ** 1.25:
        a = np.arange(n) / n * TAU; k = hw(v); th = t * (k * 2 / w) ** 0.60; R.append(c(v) + np.outer(np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.85 * k, s) + np.outer(np.sin(a) * th, v3(0, -1, 0))); L.append(l * v)
    return loft(R, mat, vs=L), c, hw


def lady():
    """A ladybird on her way up, seen from above."""
    r, k = gloss('#ff3b34', rough=0.16, coat=1.0), dark('#33222c')
    ball((0, 0, 0), (0.78, 0.50, 0.92), r, n=26, m=18); ball((0, 0.02, 0.86), (0.46, 0.36, 0.34), k, n=20, m=14); tube([(0, -0.30, 0.82), (0, -0.52, 0.0), (0, -0.30, -0.84)], 0.045, k, n=8, s=6)
    for s in (-1, 1):
        for x, z, q in ((0.34, 0.36, 0.16), (0.42, -0.16, 0.17), (0.24, -0.58, 0.13)): ball((x * s, -sqrt(max(0.01, 1 - (x / 0.78) ** 2 - (z / 0.92) ** 2)) * 0.50, z), (q, 0.05, q), k, n=12, m=8)
        ball((0.18 * s, -0.28, 0.98), 0.11, shiny('#ffffff', 0.4), n=10, m=8); ball((0.20 * s, -0.37, 1.00), 0.05, k, n=8, m=6); tube([(0.14 * s, 0, 1.12), (0.26 * s, -0.02, 1.36), (0.40 * s, 0, 1.44)], [0.035, 0.03, 0.05], k, n=6, s=4)
        for z in (0.45, 0.0, -0.45): tube([(0.60 * s, 0.10, z), (0.98 * s, 0.10, z + 0.12), (1.12 * s, 0.10, z - 0.04)], 0.05, k, n=6, s=3)


# ---------- the tram. Line 24, stops wherever somebody waves ----------
# Six windows and two doors are holes: what is behind them is tram-back, and between the two of them the game puts people.

WINS = [(-153.5, -119.5), (-75.5, -41.5), (-36.5, -2.5), (2.5, 36.5), (41.5, 75.5), (119.5, 153.5)]; DOORS = [(-114.5, -80.5), (80.5, 114.5)]
SILL, LINTEL, FLOOR, TF, TB = -56, -96, -14, -1.0, 2.9          # picture heights of the windows and the floor; how deep the near wall and the far wall are
RED, CREAM, HONEY, IRON = '#e2382c', '#ffefcf', '#cd8a46', '#56627c'
red, cream, iron = lambda axis=2: Wl.oldpaint(RED, '#c98a5c', axis, wear=0.20, rough=0.34, dirt=0.16, coat=0.45), lambda axis=0: Wl.oldpaint(CREAM, '#c39a78', axis, wear=0.20, rough=0.42, dirt=0.18, coat=0.3), lambda hex=IRON: Wl.oldpaint(hex, '#8a94ac', wear=0.14, rough=0.42, coat=0.25, dirt=0.3)
honey = lambda axis=0, hex=HONEY: wood(hex, dark=mix(hex, '#5a2410', 0.42), rough=0.32, axis=axis, coat=0.5)
goldleaf = lambda: Wl.gilt('#ffcb45', '#e09a4a')


def arch(x0, x1, y0, y1, r, d, foot=0.35, n=7):
    """The outline of an opening in a wall d deep, from picture corner to picture corner, round at the top: anticlockwise from its lower left corner."""
    a, b, z0, z1 = x0 / 10, x1 / 10, Z(y1, d), Z(y0, d); P = []
    for cx, cz, q, t0 in ((a, z0, foot, PI), (b, z0, foot, 1.5 * PI), (b, z1, r, 0), (a, z1, r, PI / 2)):
        sx, sz = (1 if cx == a else -1), (1 if cz == z0 else -1)
        if q < 0.02: P.append((cx, cz)); continue
        P += [(cx + sx * q + q * cos(t), cz + sz * q + q * sin(t)) for t in np.linspace(t0, t0 + PI / 2, n)]
    return P


def plan(L, r=0.62, back=2.6, n=8):
    """The near side of the tram from above, corners and all: (x, y, which way is out)."""
    c = [(L - r + r * sin(t), TF + r - r * cos(t), t) for t in np.linspace(0, PI / 2, n)]; return [(-L, TF + back, -PI / 2)] + [(-x, y, -t) for x, y, t in c[::-1]] + c + [(L, TF + back, PI / 2)]


def skirt(L, prof, mat, r=0.62, cut=(), **k):
    """A moulding that runs right round the tram. prof: (how far out, height z). cut: where it stops for the doors, in units."""
    P = plan(L, r); go = []; run = lambda a: go.append(a)
    if cut:
        S = [-1e9] + [q / 10 for ab in cut for q in ab] + [1e9]
        for a, b in zip(S[::2], S[1::2]):
            p = [q for q in P if a < q[0] < b]; y = TF
            if a > -1e8: p = [(a, y, 0)] + p
            if b < 1e8: p = p + [(b, y, 0)]
            run(p)
    else: run(P)
    for p in go: solid([[(x + sin(t) * o, y - cos(t) * o, z) for o, z in prof] for x, y, t in p], mat, sharp=40, **k)


def wheel24(x):
    """One iron wheel with red spokes, its axle box and its spring."""
    c, w = v3(x, TF + 0.10, 1.06), iron(); R = 1.04
    with at(c):
        hoop(R - 0.10, 0.125, w, m=48, axis='y', n=12, flat=(1, 1.3)); hoop(R - 0.255, 0.07, Wl.oldpaint('#f2b33c', '#c98a5c', wear=0.1, rough=0.35, coat=0.4), m=40, axis='y')
        for i in range(8): a = i / 8 * TAU + 0.2; tube([(cos(a) * 0.12, 0, sin(a) * 0.12), (cos(a) * (R - 0.15), 0, sin(a) * (R - 0.15))], [0.105, 0.075], red(), n=10, s=2)
        with at(m=heading((0, -1, 0))): lathe([(0, 0.40), (0.13, 0.40), (0.17, 0.34), (0.20, 0.20), (0.30, 0.14), (0.32, 0.0), (0.0, -0.1)], Wl.brass(), n=30, s=2)
    y = TF - 0.12          # the spring sits on the axle box
    for i, (l, z) in enumerate(((1.30, 0.62), (1.02, 0.52), (0.72, 0.42))): tube([(x - l, y + 0.05, c[2] + z - 0.02), (x - l * 0.5, y, c[2] + z - 0.13 + 0.02 * i), (x, y, c[2] + z - 0.19 + 0.03 * i), (x + l * 0.5, y, c[2] + z - 0.13 + 0.02 * i), (x + l, y + 0.05, c[2] + z - 0.02)], 0.055, iron('#6d7a96'), n=8, s=4, flat=(1, 1.7), side=(0, 0, 1))


def tramfront():
    fresh(); rnd = random.Random(24); L = 15.85; rd, cr, bs, hn, gd = red(), cream(), Wl.brass(), honey(), goldleaf()
    zs, zl, zt, zf = Z(SILL, TF), Z(LINTEL, TF), Z(-102, TF), Z(FLOOR, TF); gaps = [(a - 0.2, b + 0.2) for a, b in DOORS]
    # below: red boards, tongue and groove, bent round the ends
    P = plan(L); S = [0.0]
    for p, q in zip(P, P[1:]): S.append(S[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    P, S = np.array(P), np.array(S); wd = 0.80; n = int(round(S[-1] / wd)); wd = S[-1] / n
    for i in range(n):
        s = (i + 0.5) * wd; x, y, t = [float(np.interp(s, S, P[:, k])) for k in range(3)]; x0, x1 = x - wd / 2 * cos(t), x + wd / 2 * cos(t)
        for a, b in gaps:
            a, b = a / 10, b / 10
            if a <= x0 and x1 <= b: x0 = x1 = 0
            elif x0 < a < x1: x1 = a
            elif x0 < b < x1: x0 = b
        if x1 - x0 < 0.02 and abs(t) < 0.3: continue
        w = (x1 - x0) / max(0.2, cos(t)) if abs(t) < 0.3 else wd; o = v3(rnd.uniform(-9, 9), rnd.uniform(-9, 9), rnd.uniform(-9, 9))
        with at(((x0 + x1) / 2, y, (zs + zf) / 2 - 0.02), (0, 0, t)), at(-o): mk(np.array(CUBE[0]) * (w * 0.985, 0.30, zs - zf + 0.10) + o + v3(0, 0.15 + rnd.uniform(-0.012, 0.012), 0), CUBE[1], rd, bev=0.045)
    for a, b in ((-157, -114.7), (-80.3, 80.3), (114.7, 157)): slab_at(a, SILL - 1, b, FLOOR + 0.5, TF + 0.20, TF + 0.34, rd, bev=0.02)
    # above: one cream wall with all the openings sawn out of it
    wall_ = solid([[(x + sin(t) * o, y - cos(t) * o, z) for o, z in ((0, zs - 0.12), (0, zt), (-0.30, zt), (-0.30, zs - 0.12))] for x, y, t in P], cr, smooth=False)
    cut = [solid([[(x, y, z) for x, z in arch(a, b, LINTEL, SILL + (0 if (a, b) in WINS else 6), 0.72, TF, foot=0.0 if (a, b) in DOORS else 0.30)] for y in (TF - 1.0, TF + 0.8)], cr, smooth=False) for a, b in WINS + DOORS]; w = carve(wall_, *cut, smooth=0); w.data.shade_flat(); m = w.modifiers.new('b', 'BEVEL'); m.width = 0.03; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = rad(40)
    # varnished frames
    sec = [(-0.15, TF + 0.06), (-0.15, TF - 0.08), (-0.10, TF - 0.13), (-0.035, TF - 0.13), (0.0, TF - 0.07), (0.0, TF + 0.34), (-0.15, TF + 0.34)]
    for a, b in WINS: mould(arch(a, b, LINTEL, SILL, 0.72, TF, foot=0.30), sec, honey(2))
    for a, b in DOORS: Q = arch(a, b, LINTEL, FLOOR, 0.72, TF, foot=0.0); mould(Q[1:] + Q[:1], sec, honey(2), closed=False)
    # rails all round
    skirt(L, [(0.0, zs - 0.40), (0.15, zs - 0.38), (0.19, zs - 0.30), (0.15, zs - 0.21), (0.09, zs - 0.17), (0.0, zs - 0.16)], cream(0), cut=gaps)
    skirt(L, [(0.0, zf - 0.10), (0.15, zf - 0.08), (0.17, zf + 0.08), (0.12, zf + 0.20), (0.0, zf + 0.24)], cream(0), cut=gaps)
    skirt(L, [(-0.1, zt - 0.06), (0.10, zt - 0.04), (0.16, zt + 0.06), (0.24, zt + 0.10), (0.34, zt + 0.22), (0.34, zt + 0.34), (-0.1, zt + 0.40)], red(0), r=0.8)
    # window sills with snow on them, thresholds, steps, poles to hold on to
    for i, (a, b) in enumerate(WINS): slab_at(a - 2.2, SILL - 0.2, b + 2.2, SILL + 2.0, TF - 0.30, TF + 0.10, hn, bev=0.05); Wl.snowline(a - 1.8, b + 1.8, SILL - 0.1, TF - 0.29, TF + 0.02, lambda x, i=i, a=a: 1.3 + 0.6 * sin(x * 0.17 + i * 2.1) + 0.3 * sin(x * 0.41), lip=0.05, droop=0.09, seed=i + 2)
    for a, b in DOORS:
        c = (a + b) / 2; slab_at(a - 1.5, FLOOR - 0.6, b + 1.5, FLOOR + 2.2, TF - 0.20, TF + 0.5, bs, bev=0.05); slab_at(a + 1, -8.0, b - 1, -5.4, TF - 0.95, TF + 0.2, honey(0, '#b87a44'), bev=0.06); slab_at(a + 1, -5.4, b - 1, -4.5, TF - 0.95, TF - 0.83, iron(), bev=0.02)
        for x in (a + 5, b - 5): tube([E(x, FLOOR + 3, TF - 0.05), E(x, -7, TF - 0.10), E(x, -3.4, TF - 0.5)], 0.07, iron(), n=9, s=4)
        Wl.snowline(a + 1.5, c + 4, -8.0, TF - 0.93, TF - 0.2, lambda x: 1.3 + 0.4 * sin(x * 0.5), lip=0.05, droop=0.05, seed=int(c))
        for x in (a - 2.5, b + 2.5):
            tube([E(x, -24, TF), E(x, -25.5, TF - 0.34), E(x, -30, TF - 0.36), E(x, -56, TF - 0.36), E(x, -82, TF - 0.36), E(x, -86.5, TF - 0.34), E(x, -88, TF)], 0.075, bs, n=12, s=5)
            for y in (-24, -88): Wl.screw(x, y, TF - 0.16, 0.13, bs)
    # gold lines, the number, a few snowflakes
    for a, b in ((-153.5, -119.5), (-75.5, -30.5), (30.5, 75.5), (119.5, 153.5), (-25.5, 25.5)):
        hx, hz, r = (b - a) / 20, (Z(-52, TF) - Z(-18.5, TF)) / 2, 0.42; m = ((a + b) / 20, (Z(-52, TF) + Z(-18.5, TF)) / 2); Q = []
        for sx, sz, t0 in ((1, 1, -PI / 2), (-1, 1, 0), (-1, -1, PI / 2), (1, -1, PI)): Q += [(m[0] + sx * hx + r * cos(t), TF - 0.01, m[1] + sz * hz + r * sin(t)) for t in (np.linspace(t0, t0 - PI / 2, 6))]
        ring(Q, 0.055, gd, n=8, s=1, flat=(0.6, 1), side=(0, 1, 0))
    with at((0, TF - 0.03, (Z(-52, TF) + Z(-18.5, TF)) / 2)): Wl.lettering('24', 2.50, gd, depth=0.07, bev=0.035, gap=0.12)
    for x, k in ((-53, 0.95), (53, 0.95), (-136.5, 0.80), (136.5, 0.80)):
        with at(E(x, -35.3, TF - 0.05)): star24(k, gd)
    for x in range(-150, 151, 12):
        with at(E(x, -99.6, TF - 0.03)): ball((0, 0, 0), (0.13, 0.05, 0.13), rd if (x // 12) % 2 else gd, n=14, m=8)
    under(rnd); top24(bs, gd, zt); ends(bs)
    return {'bell': pic((16.95, 0.35, Z(-98.5, 0.35))), 'lamp': pic((17.0, 0.1, Z(-40, 0.1))), 'floor': (0, FLOOR)}


def star24(k, mat):
    """A gold snowflake for the side of a tram."""
    for i in range(3):
        a = i / 3 * PI + PI / 2; d, e = v3(cos(a), 0, sin(a)), v3(-sin(a), 0, cos(a)); tube([-d * k, d * k], 0.075, mat, n=8, s=1, flat=(0.5, 1), side=(0, 1, 0))
        for s in (-1, 1): tube([d * s * k * 0.86 + e * k * 0.27, d * s * k * 0.56, d * s * k * 0.86 - e * k * 0.27], 0.06, mat, n=8, s=1, flat=(0.5, 1), side=(0, 1, 0))
    ball((0, 0, 0), (0.17, 0.08, 0.17), mat, n=14, m=8)


def under(rnd):
    """Everything below the floor."""
    ir = iron(); slab_at(-150, FLOOR + 1.5, 150, FLOOR + 4.6, TF + 0.30, TF + 0.6, ir, bev=0.05)
    for x in (-4.9, 4.9): wheel24(x)
    slab_at(-30, -8.6, 30, -6.0, TF + 0.1, TF + 0.24, honey(0, '#b87a44'), bev=0.04); slab_at(-30, -4.8, 30, -2.2, TF + 0.1, TF + 0.24, honey(0, '#c08248'), bev=0.04)
    for x in (-24, 0, 24): tube([E(x, FLOOR + 3, TF + 0.3), E(x, -1.8, TF + 0.3)], 0.07, ir, n=8, s=2)
    # a broom in front, for the snow on the rails
    a, b = v3(11.9, TF + 0.10, Z(-10.0, TF)), v3(14.2, TF - 0.05, Z(-7.0, TF)); d = unit(b - a); tube([a, b], 0.12, honey(2), n=12, s=2); tube([b - d * 0.45, b + d * 0.02], [0.20, 0.27], yarn('#ffcf4a'), n=14, s=2); g = St.Bunch(); u = v3(-d[2], 0, d[0])
    for i in range(150): t, r = rnd.uniform(0, TAU), sqrt(rnd.random()); o = u * cos(t) * r + v3(0, 1, 0) * sin(t) * r; e = b + d * 0.55 + v3(0.30 + 0.42 * r * cos(t), o[1] * 0.35, 0); e[2] = 0.03 + 0.10 * rnd.random(); g.tube([b + o * 0.20, b + o * 0.34 + d * 0.34, e], [0.034, 0.032, 0.018], n=5, k=3)
    g.done(wood('#e0ab62', rough=0.8, coat=0, axis=2))


def top24(bs, gd, zt):
    """The roof: a long back, a lantern with coloured panes along it, a stove pipe, the number, snow."""
    m = Wl.oldpaint('#b02c2c', '#b02c2c', 0, wear=0.0, rough=0.50, dirt=0.25, coat=0.2); z0 = zt + 0.36; RH = 0.64; long = lambda p: (lambda V: np.c_[np.sign(V[:, 0]) * np.abs(V[:, 0]) ** p, np.sign(V[:, 1]) * np.abs(V[:, 1]) ** 0.75, np.where(V[:, 2] < 0, 0.10, 1) * V[:, 2]])
    ball((0, 1.0, z0), (16.75, 2.42, RH), m, n=120, m=36, warp=long(0.16))
    for x in np.linspace(-15.2, 15.2, 13): tube([(x, 1.0 + 2.44 * sin(q), z0 + (RH + 0.02) * cos(q) ** 0.8) for q in np.linspace(-1.45, 0.3, 9)], 0.05, m, n=7, s=2)
    d = 0.10; y0, y1 = -120.2, -113.0          # the lantern
    slab_at(-107, y0, 107, y1, d, d + 1.6, cream(0), bev=0.06); cols = ('#ffc93a', '#4fb7a6', '#ff8a4a', '#6aa7ee')
    for i in range(12): x = -98 + i * 196 / 11; slab_at(x - 6.3, y0 + 0.9, x + 6.3, y1 - 0.8, d - 0.05, d + 0.1, honey(0), bev=0.03); slab_at(x - 5.4, y0 + 1.7, x + 5.4, y1 - 1.6, d - 0.09, d + 0.1, lit_glass(cols[i % 4]), bev=0.03)
    ball((0, d + 0.8, Z(y0, d) - 0.03), (11.2, 1.22, 0.30), m, n=100, m=30, warp=long(0.12))
    zz = lambda x, y: z0 + RH * sqrt(max(0, 1 - abs(x / 16.75) ** (2 / 0.16))) * sqrt(max(0, 1 - abs((y - 1.0) / 2.42) ** (2 / 0.75)))
    # snow, in lumps
    zl = Z(y0, d) + 0.19
    for a, b, t, q in ((-10.9, -5.2, 0.40, 3), (-4.6, 0.6, 0.32, 5), (1.6, 7.4, 0.42, 8), (8.0, 10.9, 0.32, 12)): heap(a, b, zl, d - 0.02, d + 1.4, t, q, lip=0.16, droop=0.20, step=0.4)
    for a, b, t, q in ((-16.3, -13.6, 0.44, 21), (-12.4, -11.2, 0.30, 4), (11.2, 12.0, 0.30, 7), (14.0, 16.3, 0.46, 23)): heap(a, b, zz(min(abs(a), abs(b)), -0.4) - 0.06, -0.55, 1.2, t, q, lip=0.30, droop=0.34, step=0.3)
    # the number again, for people who are waiting
    c = E(130.5, -120.0, -0.2)
    for s in (-1, 1): tube([c + v3(0.30 * s, 0.05, -0.1), c + v3(0.36 * s, 0.05, -0.95)], 0.055, iron(), n=8, s=1)
    with at(c):
        with at(m=heading((0, -1, 0))): lathe([(0, -0.10), (0.60, -0.10), (0.68, -0.05), (0.70, 0.02), (0.64, 0.09), (0.56, 0.08), (0, 0.08)], cream(0), n=44, sharp=50)
        hoop(0.635, 0.065, red(), m=44, axis='y'); [None for _ in (0,)]
    with at(c + v3(0, -0.10, 0)): Wl.lettering('24', 0.70, dark('#3a2230'), depth=0.02, bev=0.01, gap=0.14)
    # the pipe of the stove
    x, y = -13.0, 0.2; z = zz(x, y) - 0.1; st = iron('#4c5872'); tube([(x, y, z), (x, y, z + 1.12)], 0.20, st, n=20, s=2); lathe_(x, y, z, [(0.21, 0.0), (0.34, 0.03), (0.34, 0.12), (0.21, 0.18)], st); lathe_(x, y, z + 1.20, [(0.0, 0.30), (0.20, 0.26), (0.40, 0.08), (0.42, 0.02), (0.36, 0.0), (0.0, 0.05)], st); [tube([(x + 0.17 * cos(a), y + 0.17 * sin(a), z + 1.02), (x + 0.20 * cos(a), y + 0.20 * sin(a), z + 1.28)], 0.028, st, n=6, s=1) for a in (0.4, 2.0, 3.6, 5.2)]


@cached
def lit_glass(hex):
    n = Nodes('litglass'); n.set(color=lin(hex), rough=0.10, coat=1.0, coatr=0.05, glow=0.30, glowc=lin(hex)); return n.m


def lathe_(x, y, z, prof, mat, n=28, **k):
    with at((x, y, z)): return lathe(prof, mat, n=n, **k)


def ends(bs):
    """What sticks out in front and behind: the headlamp, the bell, a buffer at either end, and somebody without a ticket."""
    ir = iron()
    with at(m=basis(E(161.5, -40, 0.0), (0.86, -0.50, 0.0))):          # headlamp
        lathe([(0, -0.30), (0.20, -0.28), (0.36, -0.18), (0.46, 0.02), (0.52, 0.30), (0.60, 0.36), (0.60, 0.46), (0.52, 0.48)], bs, n=36, s=2); lathe([(0.53, 0.42), (0.47, 0.54), (0.27, 0.64), (0, 0.67)], shiny('#fff0b0', 0.55), n=32, s=2)
    tube([E(157, -34, 0.0), E(160.5, -35, 0.1)], 0.10, ir, n=10, s=2)
    p = v3(16.95, 0.35, Z(-98.5, 0.35)); tube([E(155, -103.5, 0.35), E(163, -104.6, 0.35), E(169.5, -102.5, 0.35), p + v3(0, 0, 0.12)], 0.07, ir, n=9, s=5)          # the bell
    with at(p, (0, 0.10, 0)):
        lathe([(0.0, 0.05), (0.10, 0.03), (0.16, -0.05), (0.27, -0.16), (0.34, -0.40), (0.40, -0.62), (0.52, -0.78), (0.52, -0.85), (0.46, -0.85), (0.34, -0.66), (0, -0.5)], bs, n=36, s=2); hoop_at_(0, 0, -0.60, 0.415, 0.025, bs); ball((0.02, 0, -0.92), 0.115, ir, n=14, m=10)
    for s in (-1, 1):          # buffers
        tube([E(150 * s, -11.5, 0.2), E(161.5 * s, -11.5, 0.2)], 0.17, ir, n=12, s=2)
        with at(m=basis(E(162.0 * s, -11.5, 0.2), (s, 0, 0))): lathe([(0, 0.18), (0.30, 0.17), (0.46, 0.08), (0.48, 0.0), (0.30, -0.06), (0, -0.06)], ir, n=30, s=2)
    slab_at(-167.5, -17.4, -155, -14.8, -0.55, 0.9, honey(0, '#b87a44'), bev=0.05)          # a board to stand on, behind
    tube([E(-157.5, -47, -0.2), E(-160.0, -47, -0.35), E(-160.2, -40, -0.35), E(-160.0, -33, -0.35), E(-157.5, -33, -0.2)], 0.065, bs, n=10, s=5)
    stowaway(E(-163.2, -17.4, 0.0))


def hoop_at_(x, y, z, R, r, mat):
    with at((x, y, z)): hoop(R, r, mat, m=36)


def stowaway(p):
    """There is one mouse, she gets everywhere."""
    fur_ = felt(Cr.FUR); pk = clay(Cr.PINK, rough=0.6)
    def coat(V, N): q = Bt.Coat(V, Cr.FUR); q.egg((0.10, -0.32, 0.42), (0.26, 0.30, 0.36), Cr.PALE, 0.2); return q
    with at(p, (0, -0.16, 0), 1.0):
        with Bt.press(coat, voxel=0.030, smooth=3, lint=(3000, 0.045), comb=(-0.5, 0, -0.2)): ball((0, 0, 0.42), (0.34, 0.33, 0.38), None, n=30, m=20); ball((0.03, -0.02, 0.72), (0.24, 0.22, 0.26), None, n=24, m=16)
        for y in (-0.18, 0.18): ball((0.08, y - 0.04, 0.06), (0.19, 0.10, 0.065), pk, n=16, m=10)
        tube([(-0.28, 0.05, 0.22), (-0.62, 0.0, 0.34), (-0.86, -0.05, 0.62), (-0.80, -0.08, 0.90)], [0.055, 0.05, 0.04, 0.02], pk, n=10, s=6)
        for y, h in ((-0.16, (0.36, -0.36, 1.22)), (0.10, (0.36, -0.28, 0.98))): tube([(0.10, y, 0.84), (0.26, y - 0.10, 0.92), h], [0.085, 0.07, 0.055], fur_, n=10, s=4); Cr.fist(h, 0.075, (0.6, -0.5, 0.2))
        with at((0.02, -0.06, 1.14)): Cr.mousehead((-0.05, 0.16, 0.25), eyes='happy', mouth='open', k=0.42)
        k = knitted('#ffd23a', '#2fa58e', n1=16, n2=11, stripe=0.36, dark=0.3)          # her scarf in the wind
        ring([(cos(t) * 0.25, sin(t) * 0.24 - 0.02, 0.86 + 0.02 * sin(2 * t)) for t in np.linspace(0, TAU, 14, endpoint=False)], 0.085, k, n=12, side=(0, 0, 1)); tube([(-0.18, 0.10, 0.88), (-0.48, 0.12, 1.02), (-0.74, 0.10, 0.96), (-0.95, 0.10, 1.10)], [0.07, 0.10, 0.115, 0.12], k, n=12, s=5, flat=(1, 0.3), side=(0, 0.2, 1))


def tramback():
    """The inside: benches along the far wall, straps, frosted windows. Calm, because there are going to be heads in front of it."""
    fresh(); wl, bs = honey(2, '#d79a58'), Wl.brass(); f = v3(0, 0, Z(FLOOR, TF))[2]; yy = lambda z, d: -(z * CT + d * ST) * 10
    b = lambda x0, z0, x1, z1, d0, d1, m, bev=0.04, **k: box(((x0 + x1) / 2, (d0 + d1) / 2, (z0 + z1) / 2), (x1 - x0, d1 - d0, z1 - z0), m, bev=bev, **k)
    H0 = f; top = (10.4 - TB * ST) / CT
    for i in range(9): y = TF + 0.02 + i * 0.46; b(-15.5, f - 0.3, 15.5, f, y, y + 0.44, honey(0, ('#b98050', '#c48a58', '#ad7648')[i % 3]), 0.03)          # floor
    for i in range(31): x = -15.5 + i; b(x + 0.01, f, x + 0.99, top, TB, TB + 0.2, Wl_board(i), 0.05)
    pane_ = Wl.oldpaint; lo, hi = f + 4.05, f + 7.75
    for a, c in WINS + DOORS:
        x0, x1 = a / 10 + 0.18, c / 10 - 0.18; Q = [(x, z) for x, z in arch(a + 1.8, c - 1.8, -96, -56, 0.5, 0.0, foot=0.2)]; z0, z1 = min(q[1] for q in Q), max(q[1] for q in Q); Q = [(x, lo + (z - z0) / (z1 - z0) * (hi - lo)) for x, z in Q]
        slab(Q, 0.05, frost(), y=TB - 0.02, bev=0); mould(Q, [(-0.14, TB + 0.02), (-0.14, TB - 0.12), (-0.05, TB - 0.16), (0.05, TB - 0.10), (0.05, TB + 0.02)], honey(2, '#b8733a'))
    b(-15.5, f - 0.3, 15.5, top, TB + 0.18, TB + 0.3, honey(0)); b(-15.5, lo - 0.34, 15.5, lo - 0.16, TB - 0.22, TB, honey(0, '#b8733a'))
    # benches with a back of slats
    for x0, x1 in ((-15.4, -11.7), (-7.9, 7.9), (11.7, 15.4)):
        for j in range(5): b(x0, f + 1.95 + j * 0.40, x1, f + 2.27 + j * 0.40, TB - 0.32 - 0.02 * j, TB - 0.18, honey(0, ('#e0a35c', '#d99850')[j % 2]), 0.05)
        for j in range(3): b(x0, f + 1.52, x1, f + 1.72, TB - 1.30 + j * 0.36, TB - 1.00 + j * 0.36, honey(0, '#e3a860'), 0.05)
        for x in np.arange(x0 + 0.3, x1 - 0.3, 3.4): b(x, f, x + 0.22, f + 1.52, TB - 1.2, TB - 0.3, iron('#5a4a48'), 0.04)
    # a rail with straps
    z = f + 8.02; y = TB - 1.5; tube([(-15.4, y, z), (15.4, y, z)], 0.075, bs, n=12, s=1); lt = clay('#a3522c', rough=0.5, sss=0)
    for i, x in enumerate(np.arange(-14.7, 15, 1.47)):
        s = 0.10 * sin(i * 2.3); tube([(x, y, z + 0.08), (x + s * 0.5, y, z - 0.55)], 0.075, lt, n=8, s=2, flat=(1, 0.4), side=(1, 0, 0)); ring([(x + s * (0.5 + 0.5 * h) + 0.17 * sin(t) * w, y, z - 0.55 - 0.44 * h) for t in np.linspace(0, TAU, 14, endpoint=False) for h, w in (((1 - cos(t)) / 2, 1),)], 0.050, honey(0, '#ffe0a0'), n=9, s=1, side=(0, 1, 0))
    # lost property, and what is not allowed in here
    c = v3(9.05, TB - 0.95, f + 1.78); 
    with at(v3(-9.75, TB - 0.06, f + 2.75)): forbidden()
    umbrella(v3(9.0, TB - 0.45, f))


@cached
def frost():
    """A window with ice flowers on it, and daylight behind."""
    n = Nodes('frost'); L = n.loc(); a = n.noise(L, 1.1, 4, 0.65, 1.2); b = n.noise(L, 7, 5, 0.7, 0.6); c = n.blend(n.ramp(a, [(0.36, '#000000'), (0.66, '#ffffff')]), lin('#cfe6fb'), lin('#f6faff')); n.set(color=c, rough=0.45, coat=0.4, coatr=0.2, spec=0.4, normal=n.bump(b, 0.03, 0.4), glow=0.30, glowc=c); return n.m


Wl_board = lambda i: honey(2, ('#cf9152', '#d79a5a', '#c98a4c')[i * 7 % 3])


def forbidden():
    """No elephants."""
    slab(Wl.rrect(1.9, 2.3, 0.2), 0.05, Wl.oldpaint('#fff4dc', wear=0.1, dirt=0.1), y=-0.05, bev=0.02); g = gloss('#7f93b8', rough=0.4); y = -0.12
    with at((0.02, y, 0.02), (0, 0, 0), 0.95):
        ball((-0.10, 0, 0.02), (0.40, 0.08, 0.31), g, n=24, m=14); ball((0.34, 0, 0.17), (0.24, 0.08, 0.23), g, n=20, m=12); ball((0.20, -0.05, 0.16), (0.17, 0.05, 0.22), gloss('#a3b5d6', rough=0.4), n=18, m=12); tube([(0.50, 0, 0.12), (0.62, 0, -0.06), (0.60, 0, -0.26), (0.72, 0, -0.30)], [0.085, 0.07, 0.055, 0.04], g, n=10, s=5)
        for x in (-0.36, -0.14, 0.06): tube([(x, 0, -0.1), (x, 0, -0.42)], [0.10, 0.095], g, n=12, s=2)
        ball((0.42, -0.08, 0.24), 0.035, dark('#2a1a24'), n=8, m=6); tube([(-0.48, 0, 0.12), (-0.60, 0, 0.0), (-0.58, 0, -0.14)], [0.03, 0.025, 0.035], g, n=7, s=4)
    r = gloss('#e8332c', rough=0.3); hoop_y(0.80, 0.085, r, -0.17); tube([(-0.56, -0.19, 0.56), (0.56, -0.19, -0.56)], 0.075, r, n=10, s=1, flat=(1, 0.6), side=(0.7, 0, 0.7))


def hoop_y(R, r, mat, y=0.0, m=44):
    with at((0, y, 0)): hoop(R, r, mat, m=m, axis='y')


def umbrella(p):
    """Forgotten, like all umbrellas."""
    a, b = p + v3(0.35, 0, 0.05), p + v3(-0.12, 0.25, 3.05); u = lambda t: lerp(a, b, t); c = cloth('#3f7fd6', '#fff3dc', 'stripes', (4, 1)); tube([u(0.0), u(0.10)], [0.03, 0.05], Wl.brass(), n=8, s=1); tube([u(0.08), u(0.18), u(0.55), u(0.76), u(0.80)], [0.08, 0.22, 0.24, 0.13, 0.08], c, n=20, s=5, wob=0.03); tube([u(0.78), u(0.96), b + v3(-0.02, 0, 0.18), b + v3(-0.22, 0, 0.32), b + v3(-0.40, 0, 0.18), b + v3(-0.40, 0, 0.05)], 0.06, honey(2, '#a3522c'), n=10, s=5)



# ---------- the ice-cream van. It is the middle of winter ----------

MINT, BERRY, VANILLA = '#8fe6d0', '#ffa0c0', '#fff1d6'
car = lambda hex, rough=0.20, coat=0.8: gloss(hex, rough=rough, coat=coat, bump=0.6)


class Loaf:
    """A body like a loaf of bread: long, with fat round edges. half: half its length and depth, z: from the wheels to the crown; rc how round the corners are, seen from above, rz how round the top; puff: how much wider above."""
    def __init__(s, half, z, rc=1.9, rz=1.5, puff=0.10, n=240):
        (a, b), (s.z0, s.z1), s.rz, s.puff, s.rc = half, z, rz, puff, rc; P = np.array([(sx * (a - rc) + rc * cos(t), sy * (b - rc) + rc * sin(t)) for sx, sy, t0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for t in np.linspace(t0, t0 + PI / 2, 60)])
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; u = np.arange(n) / n * L[-1]; s.P = np.stack([np.interp(u, L, np.r_[P[:, k], P[:1, k]]) for k in (0, 1)], 1); t = np.roll(s.P, -1, 0) - np.roll(s.P, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; s.N = np.stack([t[:, 1], -t[:, 0]], 1)

    def off(s, z):
        """How far the wall has come out or gone in at this height."""
        z = np.asarray(z, float); h = np.clip((z - (s.z1 - s.rz)) / s.rz, 0, 1); l = np.clip(1 - (z - s.z0) / 0.5, 0, 1); w = np.clip((z - s.z0) / (s.z1 - s.rz - s.z0), 0, 1); return s.puff * w * w * (3 - 2 * w) - s.rc * 0.97 * (1 - np.sqrt(np.maximum(0, 1 - h * h))) - 0.45 * (1 - np.sqrt(np.maximum(0, 1 - l * l)))

    def ring(s, z, out=0.0): z = np.broadcast_to(z, len(s.P)); return np.c_[s.P + s.N * (np.asarray(out) + s.off(z))[:, None], z]

    def body(s, mat, m=60):
        h = np.sin(np.linspace(0, PI / 2, 22)); Z_ = np.r_[s.z0 + 0.5 * (1 - np.cos(np.linspace(0, PI / 2, 8))), np.linspace(s.z0 + 0.5, s.z1 - s.rz, 16)[1:-1], s.z1 - s.rz + s.rz * h]; return solid([s.ring(z) for z in Z_], mat)

    def icing(s, edge, mat, t=0.17):
        """Poured over the top. edge(x, y) -> how far down it has run."""
        e = np.array([edge(x, y) for x, y in s.P]); h = np.sin(np.linspace(PI / 2, 0, 22)); c = s.z1 - s.rz; R = [s.ring(c + s.rz * q, t) + (0, 0, t * max(0, q - 0.5) * 1.6) for q in h]
        for q in np.linspace(0, 1, 26)[1:]: R.append(s.ring(lerp(c, e, q), t * (1 + 0.30 * q ** 6)))
        for d, o in ((0.05, 0.95), (0.09, 0.65), (0.08, 0.25), (0.02, 0.02)): R.append(s.ring(e - d, t * o))
        return loft(R[::-1], mat, cap=(False, True))


@cached
def icing_(hex, own=0.06):
    n = Nodes('icing'); L = n.loc(); a = n.noise(L, 1.4, 2); n.set(color=lin(hex), rough=0.24, coat=0.55, coatr=0.10, spec=0.45, sss=0.12, sssr=(1.0, 0.5, 0.4), ssss=0.2, normal=n.bump(a, 0.12, 0.35), glow=own, glowc=lin(hex)); return n.m


@cached
def waffle(n1=9, n2=1.55, hex='#f2bb6c'):
    """Two sets of ridges that cross."""
    n = Nodes('waffle'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = n.m1('MULTIPLY', sp.outputs[0], n1), n.m1('MULTIPLY', sp.outputs[1], n2); w = lambda q: n.m1('POWER', n.m1('ABSOLUTE', n.m1('COSINE', n.m1('MULTIPLY', q, PI))), 5.0)
    h = n.m1('MAXIMUM', w(n.m1('ADD', x, y)), w(n.m1('SUBTRACT', x, y))); g = n.noise(n.loc(), 5, 5, 0.7); c = n.blend(h, mix(hex, '#a0601e', 0.50), hex); c = n.blend(0.30, c, n.ramp(g, [(0.3, '#c98a4a'), (0.65, '#ffffff')]), 'MULTIPLY'); n.set(color=c, rough=0.62, spec=0.25, sss=0.05, normal=n.bump(g, 0.02, 0.3, n.bump(h, 0.10, 1.0))); return n.m


@cached
def scoopm(hex, bits=None):
    """Ice cream: grainy where the scoop has torn it."""
    n = Nodes('scoop'); L = n.loc(); a, b = n.noise(L, 2.6, 4, 0.7, 0.6), n.noise(L, 15, 4, 0.75); c = n.blend(0.30, lin(hex), n.ramp(a, [(0.32, mix(hex, '#a04a6a', 0.45)), (0.62, '#ffffff')]), 'MULTIPLY')
    if bits: v = n.add('TexVoronoi', {'Vector': L, 'Scale': 3.4}); c = n.blend(n.m1('LESS_THAN', v.outputs['Distance'], 0.20), c, bits)
    n.set(color=c, rough=0.55, spec=0.25, coat=0.15, sss=0.15, sssr=(1.0, 0.7, 0.6), ssss=0.15, normal=n.bump(b, 0.05, 0.55, n.bump(a, 0.16, 0.7)), glow=0.05, glowc=c); return n.m


SCOOPS = {'pistachio': ('#b9e27c', '#6f8f3a'), 'strawberry': ('#ff86a6', '#e0405e'), 'vanilla': ('#fff0bd', None), 'chocolate': ('#8a5238', None), 'blueberry': ('#a99bf0', '#5a4bb0')}


def scoop(c, R, kind, seed=1):
    hex, bits = SCOOPS[kind]; m = scoopm(hex, bits)
    with at(c): ball((0, 0, 0), (R, R, R * 0.95), m, n=56, m=38, warp=lambda V: St.swell(V, seed, 0.022, 3.0)); lathe([(R * 0.80, -0.42 * R), (R * 1.02, -0.50 * R), (R * 1.14, -0.40 * R), (R * 1.10, -0.26 * R), (R * 0.92, -0.16 * R)], m, n=72, s=3, wave=lambda a, z: 0.045 * np.sin(a * 5 + seed) + 0.030 * np.sin(a * 11 + seed * 2) + 0.015 * np.sin(a * 23))


def icecone(kinds=('strawberry',), k=1.0, h=2.5, r=1.10, extras=False, seed=1):
    """A cone standing on its point."""
    with at(k=k):
        lathe([(0.0, 0.0), (0.07, 0.03), (r * 0.52, h * 0.50), (r * 0.98, h * 0.97), (r * 1.06, h), (r * 1.06, h + 0.10), (r * 0.94, h + 0.10), (r * 0.9, h - 0.05), (0, h - 0.1)], waffle(9 if r > 0.8 else 6, 1.55 if r > 0.8 else 2.0), n=56, sharp=60); z, q = h + 0.38 * r, r * 1.16
        for i, d in enumerate(kinds): scoop((0.10 * r * sin(i * 2.4 + 0.5), 0, z), q, d, seed + i); z += q * 1.10; q *= 0.88
        z -= q * 1.12 / 0.88 * 0.30
        if extras:
            T = z - 0.02; st = icing_('#7a3f28', own=0.02); a = np.arange(60) / 60 * TAU; R_ = q / 0.88 * 1.015; c = (0.10 * r * sin((len(kinds) - 1) * 2.4 + 0.5), 0, T - R_ * 0.62)          # hot chocolate runs down it
            D = 0.95 + 0.34 * np.sin(a * 5 + 0.6) + 0.18 * np.sin(a * 3 + 2) + 0.10 * np.sin(a * 8); w = np.linspace(0.02, 1, 16); loft([v3(*c) + np.stack([np.sin(D * t) * np.cos(a), np.sin(D * t) * np.sin(a), np.cos(D * t) * 0.96], 1) * R_ * (1.035 if t < 0.95 else 1.0) for t in w][::-1], st, cap=(False, True)); rnd = random.Random(4)
            for i in range(34): t, b_ = rnd.uniform(0.15, 1.15), rnd.uniform(0, TAU); d = v3(sin(t) * cos(b_), sin(t) * sin(b_), cos(t) * 0.96); u = unit(np.cross(d, (rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0.3))); p_ = v3(*c) + d * R_ * 1.055; tube([p_ - u * 0.075, p_ + u * 0.075], 0.034, gloss(('#ffd23a', '#5fc8f0', '#ff6f91', '#8fe07a', '#ffffff')[i % 5], rough=0.3), n=8, s=1)
            tube([v3(*c) + v3(0.35, 0.1, R_ * 0.4), v3(*c) + v3(0.86, 0.15, R_ * 1.42)], 0.17, waffle(3, 5.0, '#f3c27a'), n=16, s=2)          # a wafer
            p_ = v3(*c) + v3(-0.10, -0.12, R_ * 1.12); ball(p_, 0.30, gloss('#e8203c', rough=0.08, coat=1.0), n=28, m=20); tube([p_ + v3(0, 0, 0.24), p_ + v3(0.05, 0, 0.48), p_ + v3(0.20, 0, 0.70)], [0.035, 0.03, 0.035], clay('#5f8a3a', sss=0), n=8, s=4)


def fishy(k=1.0, hex='#7fb4e8'):
    """A small surprised fish, nose up."""
    m = gloss(hex, rough=0.25)
    with at(k=k):
        ball((0, 0, 0), (0.30, 0.20, 0.52), m, n=24, m=18); ball((0, -0.03, 0.24), (0.20, 0.19, 0.27), gloss('#f0f6ff', rough=0.3), n=18, m=12)
        for s in (-1, 1): tube([(0, 0, -0.42), (0.14 * s, 0, -0.62), (0.28 * s, 0, -0.80)], [0.08, 0.10, 0.06], m, n=10, s=4, flat=(1, 0.4), side=(1, 0, 0)); tube([(0.24 * s, 0, 0.05), (0.42 * s, 0, -0.10)], [0.09, 0.04], m, n=8, s=3, flat=(1, 0.4), side=(0, 0, 1)); ball((0.13 * s, -0.17, 0.22), 0.085, gloss('#ffffff', rough=0.1), n=12, m=9); ball((0.13 * s, -0.245, 0.22), 0.045, dark('#1a1420'), n=10, m=7)
        ball((0, -0.02, 0.50), (0.085, 0.09, 0.075), dark('#a8405a'), n=12, m=8)


def tyre(c, R, w=0.62, hex='#4b3f60', chains=False, hub=None):
    """A fat wheel that faces us. hub() is made on a bench whose +Z looks out of it."""
    m = clay(hex, rough=0.62, sss=0, lumps=0.5)
    with at(m=basis(c, (0, -1, 0))):
        lathe([(R * 0.55, w * 0.42), (R * 0.70, w * 0.52), (R * 0.90, w * 0.46), (R * 0.99, w * 0.26), (R, 0), (R * 0.99, -w * 0.26), (R * 0.90, -w * 0.46), (R * 0.6, -w * 0.5)], m, n=64, s=3)
        for i in range(int(R * 17)): a = i / int(R * 17) * TAU; tube([(cos(a) * R * 0.93, sin(a) * R * 0.93, w * 0.47), (cos(a + 0.05) * R * 1.015, sin(a + 0.05) * R * 1.015, w * 0.12), (cos(a) * R * 1.015, sin(a) * R * 1.015, -w * 0.2)], 0.055, m, n=7, s=2)
        if hub: hub(R * 0.62, w)


def lolly(r, w):
    """The hub caps are lollipops."""
    ball((0, 0, w * 0.42), (r, r, 0.17), gloss('#fff6e6', rough=0.12, coat=1.0), n=44, m=16); P = [(cos(a) * r * 0.93 * (a / (TAU * 2.6)) ** 0.8, sin(a) * r * 0.93 * (a / (TAU * 2.6)) ** 0.8, w * 0.42 + 0.17 * sqrt(max(0.0, 1 - ((a / (TAU * 2.6)) ** 0.8 * 0.93) ** 2))) for a in np.linspace(0.05, TAU * 2.6, 90)]; tube(P, [r * 0.05, r * 0.125, r * 0.13, r * 0.12, r * 0.05], gloss('#ff5f8f', rough=0.12, coat=1.0), n=10, s=1, flat=(1, 0.5), side=(0, 0, 1)); hoop(r * 1.02, 0.06, car(VANILLA), m=44)


def paperhat(k=1.0):
    """Folded out of yesterday's newspaper. Stands on z = 0, its long side towards us."""
    m, m2 = image('p-newspaper', rough=0.9, bump=0.3, glow=0.10), image('p-newspaper', rough=0.9, bump=0.3, glow=0.16, rep=(1.3, 0.45))
    with at(k=k):
        for s in (-1, 1):
            f = lambda u, v, s=s: v3((u - 0.5) * 1.62 * (1 - v) ** 0.96, s * 0.60 * cos((u - 0.5) * PI) ** 0.8 * (1 - v) ** 1.1 + s * 0.015, 0.98 * v - 0.05); g = lambda u, v, s=s: v3((u - 0.5) * lerp(1.70, 1.96, v), s * (0.64 + 0.05 * v) * cos((u - 0.5) * PI) ** 0.8 + s * 0.02, 0.36 * v - 0.08 + 0.10 * abs(2 * u - 1) ** 2.5)
            sheet(f, 25, 12, m, thick=0.03); sheet(g, 25, 6, m2, thick=0.035)


def onto(o, z, y):
    """What lies on a counter is flat below: everything nearer than y is pushed up to z."""
    me = o.data; n = len(me.vertices); a = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3); q = here((0, y, z)); m = (a[:, 1] < q[1]) & (a[:, 2] < q[2]); a[:, 2] = np.maximum(a[:, 2], q[2] - 0.35); a[m, 2] = q[2] + 0.02 * np.sin(a[m, 0] * 9); me.vertices.foreach_set('co', a.ravel()); me.update()


def seller(hand):
    """The penguin, as far as he comes over the counter. 0 waits; 1 holds out a cone."""
    def coat(V, N): q = Bt.Coat(V, Cr.SUIT); q.egg((0, -0.86, 1.18), (0.78, 0.74, 1.12), Cr.SHIRT, 0.10); return q
    with at((-0.75, -1.75, 0.50) if not hand else (-1.05, -1.85, 0.62), (0.20, 0, 0.18) if not hand else (0.24, 0, 0.62), 1.36):
        with Bt.press(coat, voxel=0.05, smooth=4, lint=(6000, 0.045), comb=(0, 0, -0.6)) as pr: tube([(0, 0.05, 1.10), (0, 0.0, 1.75), (0, 0.0, 2.25)], [0.96, 0.84, 0.62], None, n=36, s=7, flat=(1, 0.90), side=(1, 0, 0))
        Cr.bowtie((0, -0.76, 2.10), (0.18, 0, 0))
        if not hand:
            for t in (-1, 1): Cr.flipper((0.62 * t, -0.06, 2.06), (1.10 * t, -0.50, 2.46), (0.92 * t, -1.10, 2.44), side=(0, 0.3, 1))
            with at((0, -0.10, 2.74)): Cr.penhead((0.06, 0.12, 0.16), look=(0.30, -1, 0.10), hat=None); at_hat((0.02, 0.0, 0.56), (-0.06, -0.10, 0.10), 0.98)
        else:
            for t, e in ((1, (0.52, -1.92, 2.70)), (-1, (0.24, -2.02, 2.60))): Cr.flipper((0.62 * t, -0.06, 2.06), (0.80 * t + 0.10, -1.0, 2.36), e, side=(0, 0.3, 1))
            with at((0, -0.14, 2.76)): Cr.penhead((-0.10, -0.10, -0.12), eyes='happy', beak=0.75, hat=None); at_hat((-0.02, 0.02, 0.56), (-0.10, 0.16, -0.08), 0.98)
            with at((0.42, -2.04, 2.18), (-0.24, 0.16, -0.62)): icecone(('strawberry', 'pistachio'), 0.44, seed=7); q = pic((0, 0, 0.42))
    for o in (pr.o, pr.lint): onto(o, 3.10, -2.35)
    return {'cone': q} if hand else None


def at_hat(c, rot, k):
    with at(c, rot): paperhat(k)


def van(hand=0):
    fresh(); rnd = random.Random(12); B = Loaf((7.35, 2.40), (0.86, 7.15)); mint, cream_, pk = car(MINT), car(VANILLA), icing_(BERRY); xh = -0.55; warm = clay('#ffe3bd', rough=0.7, sss=0, lumps=0.3)
    b = B.body(mint); rr = lambda x, z, w, h, r: [(x + p, z + q) for p, q in Wl.rrect(w, h, r, 0, 9)]; cut = lambda O, d, m: solid([[(x, y, z) for x, z in O] for y in (-4.0, d)], m, smooth=False)
    hatch, door = rr(xh, 4.55, 6.0, 3.05, 0.42), rr(5.02, 4.35, 2.05, 2.30, 0.60); carve(b, cut(hatch, -0.75, warm), cut(door, -1.05, clay('#5f8f9a', rough=0.7, sss=0)), smooth=0); b.data.set_sharp_from_angle(angle=rad(50)); h = Hide(b)
    # icing: it has run down everywhere except over the hatch
    drips = [(rnd.uniform(-7.2, 7.2), rnd.uniform(0.25, 1.05), rnd.uniform(0.20, 0.34)) for _ in range(15)] + [(-3.85, 1.35, 0.30), (2.75, 0.95, 0.28), (3.55, 1.5, 0.30), (-6.4, 1.5, 0.32), (6.55, 1.15, 0.30)]
    def edge(x, y):
        z = 5.75 + 0.10 * sin(x * 1.3) - sum(l * math.exp(-((x - c) / w) ** 2) for c, l, w in drips if y < 0) * 0.85; q = clamp((abs(x - xh) - 3.05) / 0.35); return lerp(6.62, z, q * q * (3 - 2 * q)) if y < 0 else 5.6
    B.icing(edge, pk)
    for i in range(150):          # sprinkles
        a, z = rnd.uniform(-7.2, 7.2), rnd.uniform(5.7, 7.0); p, nr = h.hit((a, -6, z)); 
        if z < edge(a, -1) + 0.12: continue
        p = p + nr * 0.17; u = unit(np.cross(nr, (rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))); tube([p - u * 0.11, p + u * 0.11], 0.050, gloss(('#fff6e6', '#ffd23a', '#5fd0c0', '#fff6e6', '#8a5fe0')[i % 5], rough=0.3), n=8, s=1)
    # a cream band all round, bumpers
    near = lambda z, out, x0=-9, x1=9: [q for q in B.ring(z, out) if x0 < q[0] < x1 and q[1] < 1.6]; srt = lambda Q: sorted(Q, key=lambda q: (q[0] if q[1] < -1.0 else (20 + q[1] if q[0] > 0 else -20 - q[1])))
    tube(srt(near(2.42, 0.02)), 0.13, cream_, n=10, s=1, flat=(1, 0.6), side=(0, 0, 1))
    for x0, x1 in ((5.9, 9), (-9, -5.9)): tube(srt(near(1.12, 0.14, x0, x1)), 0.19, cream_, n=12, s=1)
    # the hatch: frame, shelf, counter, awning
    mould(hatch, [(-0.17, -2.38), (-0.17, -2.56), (-0.08, -2.62), (0.04, -2.56), (0.04, -2.2)], cream_); box((xh, -1.02, 4.86), (5.7, 0.50, 0.10), cream_, bev=0.03)
    for i, (x, c) in enumerate(((-2.35, 'strawberry'), (-1.7, 'chocolate'), (1.55, 'pistachio'), (2.2, 'blueberry'))): lathe_(xh + x, -1.05, 4.92, [(0, 0), (0.23, 0), (0.26, 0.04), (0.26, 0.42), (0.24, 0.45), (0, 0.45)], gloss(SCOOPS[c][0], rough=0.1, coat=1.0)); lathe_(xh + x, -1.05, 5.37, [(0.20, 0), (0.24, 0.02), (0.24, 0.12), (0.05, 0.16), (0, 0.24)], Wl.brass())
    wd = honey(0, '#d9964c'); box((xh, -2.78, 3.00), (6.5, 1.20, 0.17), wd, bev=0.06); [tube([(xh + 2.6 * s, -2.4, 2.45), (xh + 2.6 * s, -3.05, 2.90)], 0.07, Wl.brass(), n=9, s=2) for s in (-1, 1)]
    for i in range(6): with_cone((xh + 2.30, -2.85, 3.10 + 0.22 * i))
    lathe_(xh - 2.35, -2.85, 3.08, [(0, 0), (0.22, 0), (0.25, 0.40), (0.23, 0.42), (0, 0.10)], gloss('#6fc6ee', rough=0.1)); [tube([(xh - 2.35, -2.85, 3.3), (xh - 2.35 + 0.22 * cos(a), -2.85 + 0.16 * sin(a), 3.98)], 0.045, cloth(('#ff5f8f', '#ffd23a', '#7fdcc6')[i % 3], '#fff6e6', 'hoops', (1, 7)), n=8, s=2) for i, a in enumerate((0.3, 1.9, 3.4, 4.9))]
    n = 11; w = 6.9 / n
    for i in range(n):
        x = xh - 3.45 + (i + 0.5) * w; m = cloth('#ff6f96' if i % 2 == 0 else '#fff4de', rough=0.7, wrinkle=0.4)
        def f(u, v, x=x):
            t = clamp(v / 0.70); q = clamp((v - 0.70) / 0.30); hw = w / 2 * 1.01 * (1 if q <= 0.35 else sqrt(max(0.0, 1 - ((q - 0.35) / 0.65) ** 2))); return v3(x + (2 * u - 1) * hw * (1 + 0.04 * t), lerp(-2.02, -3.42, t) - 0.04 * q, lerp(6.86, 6.52, t) - 0.10 * sin(PI * t) * 0.6 - 0.56 * q)
        sheet(f, 9, 26, m, thick=0.05)
    tube([(xh - 3.55, -3.42, 6.54), (xh + 3.55, -3.42, 6.54)], 0.065, cream_, n=10, s=1)
    with at((xh, -2.78, 6.70), (0.28, 0, 0)): St.drift([(-2.3, 0, 0.95, 0.42, 0.24), (-1.5, 0.05, 0.6, 0.36, 0.16), (2.2, 0.0, 0.9, 0.40, 0.20), (2.8, 0.1, 0.5, 0.34, 0.14)], voxel=0.05, under=0.2)
    # the driver: one sees what there is to see of him
    mould(door, [(-0.14, -2.38), (-0.14, -2.55), (-0.06, -2.60), (0.03, -2.54), (0.03, -2.2)], cream_)
    with at((4.82, -1.42, 3.28), (0, 0, 0), 0.98): Cr.penhead((-0.12, 0.0, 0.55), look=(0.5, -1, 0.35), hat=(0.0, -0.08))
    with at((5.72, -1.62, 3.62), (0, 0.45, 0.35)): hoop(0.56, 0.075, dark('#5a3a4a'), m=36, axis='x')
    ball((4.10, -2.53, 2.75), (0.20, 0.07, 0.07), Wl.brass(), n=14, m=8); ln = lambda O: ring([(x, h.hit((x, -6, z), up=0.012)[0][1], z) for x, z in O], 0.022, dark('#3f8f80'), n=6, s=1); ln(rr(5.02, 3.65, 2.60, 4.20, 0.75))
    # windscreen, headlamp, wing mirror
    d, sd = v3(-0.80, 0.60, 0), v3(0.60, 0.80, 0); hw = lambda v: 0.85 * (1 - 0.32 * (1 - sqrt(max(0.0, 1 - max(0.0, (abs(v) - 0.72) / 0.28) ** 2)))); sheet(lambda u, v: h.hit(v3(6.7, -1.5, 4.35) - d * 3 + sd * (2 * u - 1) * hw(2 * v - 1) + v3(0, 0, 1.12 * (2 * v - 1)), d, 0.03)[0], 14, 24, gloss('#bfe9f7', rough=0.06, coat=1.0), thick=0.05)
    with at(m=basis((6.72, -1.78, 1.95), (0.72, -0.69, 0.05))): lathe([(0, -0.2), (0.44, -0.2), (0.52, 0.0), (0.54, 0.14), (0.44, 0.20)], cream_, n=36, s=2); ball((0, 0, 0.10), (0.42, 0.42, 0.20), shiny('#fff3bd', 0.5), n=28, m=12)
    # wheels
    for x in (-4.55, 4.75): tyre((x, -2.32, 1.12), 1.12, 0.66, hub=lolly); tube([(x + cos(a) * 1.40, -2.50, 1.12 + sin(a) * 1.36) for a in np.linspace(rad(4), rad(176), 24)], 0.19, cream_, n=12, s=1, flat=(1.3, 0.8), side=(0, 1, 0))
    box((0.1, -1.6, 0.78), (6.6, 0.8, 0.34), dark('#5a4a68'), bev=0.08); tube([(-6.4, -1.4, 0.80), (-7.6, -1.5, 0.74)], 0.16, Wl.brass('#c9ccd8', light=0.05), n=14, s=2); ball((-7.72, -1.5, 0.735), (0.03, 0.12, 0.12), dark('#2a2230'), n=12, m=8)
    menu(v3(-5.35, -2.52, 4.10)); speaker()
    St.drift([(-4.6, 0, 1.0, 0.8, 0.36), (-3.6, 0.1, 0.7, 0.7, 0.26), (2.0, 0.0, 0.9, 0.8, 0.30), (2.9, 0.1, 0.6, 0.6, 0.20)], z=7.26, voxel=0.06, under=0.35)
    with at((-0.60, 0.15, 6.42), (0, -0.11, 0)): icecone(('pistachio', 'vanilla'), 0.83, h=2.45, r=1.20, extras=True, seed=3)
    out = seller(hand); q = {'pipe': pic((-7.8, -1.5, 0.74))}; return {**q, **out} if out else q


def with_cone(p):
    """One of a stack of empty cones, upside down."""
    with at(p): lathe([(0.24, 0.0), (0.20, 0.04), (0.02, 0.60), (0, 0.62)], waffle(6, 4.0), n=24)


def menu(c):
    """What there is: strawberry, and fish."""
    with at(c):
        slab(Wl.rrect(1.72, 2.30, 0.22), 0.08, clay('#fff8e8', rough=0.5, sss=0, lumps=0.3), y=-0.05, bev=0.03); ring([(x, -0.07, z) for x, z in Wl.rrect(1.72, 2.30, 0.22)], 0.075, car('#ff6f96'), n=9, s=1)
        with at((-0.38, -0.20, -0.52), (0, 0.05, 0)): icecone(('strawberry',), 0.37)
        with at((0.42, -0.20, -0.52), (0, -0.05, 0)): lathe([(0.0, 0.0), (0.03, 0.01), (0.40, 0.90), (0.42, 0.94), (0, 0.9)], waffle(6, 2.6), n=30)
        with at((0.42, -0.24, 0.62), (0, 0.12, 0), 0.72): fishy()
        for i, x in enumerate((-0.38, 0.42)):
            for j in range(1 + 2 * (i == 0)): ball((x - 0.20 * (i == 0) + j * 0.20, -0.10, -0.82), (0.075, 0.04, 0.075), gold(), n=12, m=8)


def speaker():
    """The loudspeaker the tune comes out of."""
    with at((4.75, -0.35, 7.02)):
        tube([(0, 0, 0), (0, 0, 0.42)], 0.09, Wl.brass(), n=10, s=1)
        with at(m=basis((-0.42, 0.10, 0.66), (0.93, -0.34, 0.12))): lathe([(0, -0.22), (0.17, -0.20), (0.19, 0.0), (0.16, 0.10), (0.20, 0.40), (0.34, 0.72), (0.62, 0.98), (0.66, 1.00), (0.62, 1.03), (0.30, 0.72), (0, 0.5)], car('#ffcf45'), n=40, s=3)



# ---------- the snow plough. It was meant for a smaller driver ----------

YEL, TAR, FROST = '#ffc71f', '#474a63', '#9fb4cc'


def polar(HM, hand, col_=None):
    """The polar bear from the bicycle, as far as he looks out of the cab. HM: where his head is; he looks along its -Y. Gives back what his fur is made of."""
    q = wool('#fbf7f0'); parts = []
    with at(m=HM):
        parts += [ball((0, 0.02, 0.05), (0.98, 0.92, 0.86), q, n=40, m=28), ball((0, -0.80, -0.22), (0.46, 0.46, 0.36), q, n=28, m=18), ball((0, -0.50, -0.14), (0.60, 0.55, 0.50), q, n=28, m=18)]
        for s in (-1, 1): parts += [ball((0.58 * s, -0.36, -0.28), (0.48, 0.44, 0.43), q, n=24, m=16), ball((0.66 * s, 0.05, 0.80), (0.27, 0.17, 0.27), q, n=22, m=14)]
    return parts


def bearface(HM, Hh, happy):
    ink = clay(INK, rough=0.4, sss=0.0, lumps=0.3)
    with at(m=HM):
        for s in (-1, 1):
            c, _ = Hh.hit((0.36 * s, -3, 0.14))
            if not happy: ball(c, (0.135, 0.09, 0.155), gloss('#160d18', rough=0.05, coat=1.0), n=22, m=16); ball(c + v3(-0.035, -0.085, 0.055), 0.040, lampglow('#ffffff', 2.4), n=12, m=9)
            else: Hh.line([(0.36 * s + u * 0.17, -3, 0.10 + 0.13 * (1 - u * u)) for u in np.linspace(-1, 1, 7)], [0.03, 0.05, 0.055, 0.05, 0.03], ink, up=0.03)
            z = 0.47 if not happy else 0.50; sl = -0.025 if not happy else -0.04; Hh.line([(s * lerp(0.17, 0.58, u), -3, z + sl * (2 * u - 1) + 0.05 * (1 - (2 * u - 1) ** 2)) for u in np.linspace(0, 1, 5)], [0.05, 0.080, 0.05], yarn('#9088a8', twist=9), up=0.06, n=8)
            tube([(0.66 * s, -0.12, 0.66), (0.68 * s, -0.13, 0.92)], [0.12, 0.11], wool('#f3b9b8'), n=14, s=3, flat=(1, 0.35), side=(1, 0, 0))
        p = Hh.hit((0, -3, -0.05))[0]; ball(p + v3(0, 0.02, 0.0), (0.20, 0.14, 0.14), gloss('#2a2030', rough=0.25), n=24, m=16); ball(p + v3(-0.05, -0.10, 0.06), (0.05, 0.02, 0.025), lampglow('#ffffff', 1.4), n=10, m=8); Hh.line([(0, -3, z) for z in (-0.18, -0.26, -0.33)], 0.022, ink, up=0.01)
        if not happy:          # the tip of his tongue helps him steer
            Hh.line([(u * 0.26, -3, -0.385 + 0.055 * u * u + 0.01 * u) for u in np.linspace(-1, 1, 9)], [0.016, 0.03, 0.03, 0.016], ink, up=0.012); t = Hh.hit((0.12, -3, -0.42))[0]; ball(t, (0.080, 0.05, 0.085), clay('#ff7f92', rough=0.35), n=14, m=10)
        else: f = lambda u, v: Hh.hit(((u - 0.5) * 0.74, -3, -0.31 + 0.10 * (2 * u - 1) ** 2 - 0.27 * v * (1 - (2 * u - 1) ** 2)), up=0.02)[0]; sheet(f, 18, 6, clay('#6a1c38', rough=0.4, sss=0)); tube([f(u, 0) for u in np.linspace(0, 1, 11)], [0.018, 0.03, 0.018], ink, n=8, s=1); ball(f(0.5, 0.70), (0.14, 0.04, 0.06), clay('#ff8a9a', rough=0.35), n=14, m=9)


def muffs(HM):
    """Ear-muffs. They are for people, so they sit where people have ears."""
    with at(m=HM):
        band = knitted('#2fb3a8', n1=10, n2=8, dark=0.35); tube([v3(cos(a) * 1.07, 0.02, 0.08 + sin(a) * 1.02) for a in np.linspace(rad(8), rad(172), 22)], 0.085, band, n=12, s=1, flat=(1, 1.8), side=(0, 0.01, 1))
        for s in (-1, 1): m = wool('#ff6a4e', deep=0.2, fuzz=1.4); b = ball((1.02 * s, -0.02, 0.10), (0.20, 0.36, 0.36), m, n=30, m=20); fur(b, 9000, 0.12, r=0.0065, mat=fluff('#ff7452', dark='#b83a34', root=0.35, light=0.10), wild=0.8, curl=0.3, seed=8 + s, m=5)


def plough(wave=0):
    fresh(); rnd = random.Random(31); ye, tar, st = car(YEL, 0.30, 0.25), dark(TAR), iron('#77839c'); dk = clay('#d99a10', rough=0.5, sss=0); Y0, Y1 = -1.75, 1.75
    def body(P, y0=Y0, y1=Y1, m=ye, bev=0.14): return slab(P, y1 - y0, m, bev=bev, y=y0)
    # frame, engine, a flat bed behind
    body([(-7.4, 1.25), (4.9, 1.25), (4.9, 1.75), (-7.4, 1.75)], Y0 + 0.15, Y1 - 0.15, tar, 0.08)
    body(St.soften([(1.0, 1.6), (4.5, 1.6), (4.95, 1.9), (5.0, 3.1), (4.75, 3.62), (4.1, 3.85), (1.0, 4.05)], 1), m=ye, bev=0.22)
    body([(-7.5, 1.7), (-3.4, 1.7), (-3.4, 2.75), (-7.5, 2.75)], m=ye, bev=0.16)
    for i in range(5): x = 1.75 + i * 0.42; tube([(x, Y0 - 0.02, 2.45), (x + 0.16, Y0 - 0.02, 3.35)], 0.075, tar, n=9, s=1)
    with at((-0.62, Y0 - 0.05, 2.50), (0, 0.10, 0)): flake6(0.50, gloss('#fffdf6', rough=0.25))
    tube([(0.62, Y0 - 0.02, 2.92), (0.62, Y0 - 0.16, 2.90), (0.95, Y0 - 0.16, 2.90)], 0.065, st, n=9, s=2)
    # the cab: posts and a roof, and the roof has had to give way
    wall_ = body([(-3.55, 1.6), (1.15, 1.6), (1.15, 6.9), (0.75, 7.45), (-3.15, 7.45), (-3.55, 6.9)], bev=0); W_ = [(x - 1.22, z + 5.12) for x, z in Wl.rrect(3.75, 3.55, 0.55, 0, 9)]; carve(wall_, solid([[(x, y, z) for x, z in W_] for y in (Y0 - 1, Y1 + 0.5)], clay('#b98a3a', rough=0.7, sss=0), smooth=False), smooth=0); wall_.data.shade_flat(); b = wall_.modifiers.new('b', 'BEVEL'); b.width = 0.12; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = rad(40)
    mould(W_, [(-0.16, Y0 + 0.02), (-0.16, Y0 - 0.10), (-0.05, Y0 - 0.14), (0.04, Y0 - 0.06), (0.04, Y0 + 0.4)], tar)
    f = lambda u, v: v3(lerp(-3.95, 1.55, u), lerp(Y0 - 0.32, Y1 + 0.3, v), 7.50 + 0.92 * math.exp(-(((u - 0.47) / 0.20) ** 2 + ((v - 0.30) / 0.50) ** 2)) + 0.05 * sin(u * 9)); sheet(f, 50, 26, ye, thick=0.24); [ring([f(*q) + v3(0, 0, -0.02) for q in ([(u, 0) for u in np.linspace(0, 1, 16)] + [(1, v) for v in np.linspace(0.1, 1, 7)] + [(u, 1) for u in np.linspace(0.95, 0, 12)] + [(0, v) for v in np.linspace(0.9, 0.1, 6)])], 0.15, ye, n=12, s=1)]
    slab(W_[:], 0.06, clay('#8a6a48', rough=0.8, sss=0), y=Y1 - 0.2, bev=0)
    # the lamp on top
    c = f(0.47, 0.35) + v3(0, 0, 0.10); lathe_(*c, [(0, 0), (0.50, 0), (0.54, 0.06), (0.50, 0.16), (0, 0.18)], tar, n=36); lathe_(c[0], c[1], c[2] + 0.15, [(0.42, 0), (0.43, 0.22), (0.38, 0.50), (0.22, 0.66), (0, 0.70)], shiny('#ff7200', 0.36), n=36, s=3); [tube([c + v3(cos(a) * 0.435, sin(a) * 0.435, 0.18), c + v3(cos(a) * 0.40, sin(a) * 0.40, 0.62)], 0.022, gloss('#ffb04a', rough=0.1), n=6, s=1) for a in np.linspace(PI, TAU, 9)]
    # wheels: a big one with snow chains, a small one
    def hub(rr_, w): lathe([(0, w * 0.62), (rr_ * 0.30, w * 0.62), (rr_ * 0.36, w * 0.50), (rr_ * 0.80, w * 0.34), (rr_ * 0.98, w * 0.52), (rr_ * 1.04, w * 0.50)], ye, n=40, s=2); [ball((cos(a) * rr_ * 0.58, sin(a) * rr_ * 0.58, w * 0.44), 0.075, tar, n=10, m=7) for a in np.arange(6) / 6 * TAU]
    for x, R in ((-4.35, 1.72), (3.15, 1.22)):
        tyre((x, Y0 - 0.12, R), R, 0.85, '#3f3d52', hub=hub); m = Wl.brass('#dfe6f2', light=0.05, stain=0.2); q = 10 if R > 1.5 else 0
        for i in range(q): a = (i + 0.5) / q * TAU; Wl.chain((x + cos(a) * R * 0.66, Y0 - 0.60, R + sin(a) * R * 0.66), (x + cos(a) * R * 1.02, Y0 - 0.46, R + sin(a) * R * 1.02), m, l=0.24, r=0.042); Wl.chain((x + cos(a) * R * 0.66, Y0 - 0.60, R + sin(a) * R * 0.66), (x + cos(a + TAU / q) * R * 0.66, Y0 - 0.60, R + sin(a + TAU / q) * R * 0.66), m, l=0.24, r=0.042)
        tube([(x + cos(a) * (R + 0.28), Y0 - 0.20, R + sin(a) * (R + 0.28)) for a in np.linspace(rad(8 if R > 1.5 else 20), rad(172 if R > 1.5 else 160), 24)], 0.17, ye, n=12, s=1, flat=(2.6, 0.7), side=(0, 1, 0))
    # headlamp, exhaust, mirror, ladder step
    with at(m=basis((4.98, Y0 + 0.55, 3.05), (0.80, -0.60, 0.05))): lathe([(0, -0.2), (0.32, -0.2), (0.42, 0.0), (0.44, 0.16), (0.34, 0.20)], tar, n=32, s=2); ball((0, 0, 0.12), (0.34, 0.34, 0.17), shiny('#fff3bd', 0.5), n=26, m=12)
    tube([(2.2, 0.4, 3.9), (2.2, 0.4, 5.55), (2.12, 0.4, 5.85), (1.85, 0.4, 6.0)], [0.17, 0.17, 0.19, 0.20], Wl.brass('#d5dae6', light=0.05), n=16, s=4)
    shaker(v3(-5.95, 0.0, 2.7)); blade(ye, tar, st, rnd)
    # the driver
    yaw, k = (0.80, 1.66) if not wave else (0.20, 1.66); HM = Matrix.Translation(Vector((-1.35, -1.55, 5.42) if not wave else (-1.55, -1.75, 5.42))) @ Euler((0.02, 0.05 if not wave else -0.12, yaw)).to_matrix().to_4x4() @ Matrix.Scale(k, 4); parts = polar(HM, wave); q = wool('#fbf7f0'); pw = None
    parts += [ball((-1.35, 0.15, 3.65), (1.62, 1.55, 1.25), q, n=30, m=20)]
    if not wave:
        for P in ([(-2.35, -1.2, 3.75), (-1.95, -2.0, 3.70), (-1.18, -2.45, 3.98)], [(0.35, -1.0, 3.6), (0.62, -1.9, 3.72), (0.30, -2.40, 4.02)]): parts += [tube(P, [0.55, 0.46, 0.38], q, n=22, s=6), ball(P[-1], (0.40, 0.36, 0.36), q, n=20, m=14)]
    else: h = v3(1.75, -2.55, 6.35); parts += [tube([(-0.5, -1.45, 3.75), (0.75, -2.35, 4.10), (1.45, -2.60, 5.2), h], [0.60, 0.54, 0.48, 0.45], q, n=22, s=6), ball(h + v3(0.08, -0.02, 0.28), (0.52, 0.34, 0.52), q, n=24, m=16)]; pw = h + v3(0.08, -0.02, 0.28)
    hide = fuse(parts, wool(painted=True, deep=0.18), voxel=0.065, smooth=6); onto(hide, 3.55, Y0 - 0.02) if not wave else onto(hide, 3.50, Y0 - 0.02); Hh = Hide(hide); hl = lambda f_: (lambda Q: f_(local(Q, at.stack[-1] @ HM))); IH = np.array(HM.inverted()); hh = lambda p: p @ IH[:3, :3].T + IH[:3, 3]
    dye(hide, tint('#fdfaf4', *[(hl(lambda Q, s=s: 0.66 * blob((0.68 * s, -0.62, -0.30), (0.25, 0.30, 0.20))(Q)), '#ff9fa8') for s in (-1, 1)], (hl(lambda Q: 0.30 * blob((0, -1.15, -0.22), (0.40, 0.34, 0.34))(Q)), '#e9dccb')))
    def keep(p):
        g = hh(p); fr = g[:, 1] < 0; e = (g[:, 1] < -0.98) & (np.abs(g[:, 2] + 0.22) < 0.44) & (np.abs(g[:, 0]) < 0.44)
        for s in (-1, 1): e |= fr & (((g[:, 0] - 0.36 * s) / 0.18) ** 2 + ((g[:, 2] - 0.15) / 0.20) ** 2 < 1)
        if pw is not None: e |= (np.linalg.norm((p - pw) / v3(0.42, 0.7, 0.44), axis=1) < 1) & (p[:, 1] < pw[1] - 0.14)
        return ~e & (p[:, 2] > 3.62)
    fur(hide, 80000, lambda p: np.where(hh(p)[:, 1] < -0.45, 0.11, 0.155), r=0.0062, mat=fluff('#fffefa', dark='#c9c8e0', root=0.32, light=0.15), comb=(-0.25, 0, -0.9), bend=0.7, wild=0.40, seed=4, keep=keep); bearface(HM, Hh, wave); muffs(HM)
    if wave: pk = wool('#f0a8ae'); ball(pw + v3(0.03, -0.32, -0.06), (0.24, 0.07, 0.20), pk, n=16, m=10); [ball(pw + v3(0.03 + x, -0.30, z), (0.085, 0.07, 0.10), pk, n=12, m=8) for x, z in ((-0.27, 0.17), (-0.10, 0.30), (0.12, 0.30), (0.29, 0.17))]
    if not wave:          # a very small wheel for very big paws
        with at(m=basis((-0.44, -2.36, 3.80), (-0.10, -0.55, 0.83))): hoop(0.70, 0.105, tar, m=44, axis='z'); ball((0, 0, 0), (0.20, 0.20, 0.10), ye, n=20, m=12); [tube([(cos(a) * 0.12, sin(a) * 0.12, 0), (cos(a) * 0.68, sin(a) * 0.68, 0)], 0.06, st, n=9, s=1) for a in np.arange(3) / 3 * TAU + 0.5]
    # somebody tied a scarf to the mirror, and there is snow on everything
    St.drift([(1.75, 0.1, 0.55, 1.2, 0.34), (2.5, -0.5, 0.95, 0.95, 0.46), (3.2, 0.4, 0.95, 1.1, 0.50), (3.9, -0.4, 0.65, 0.9, 0.36), (3.0, -1.1, 0.7, 0.55, 0.30)], z=3.90, voxel=0.06, under=0.45); St.drift([(-3.35, 0.2, 0.60, 1.5, 0.40), (-2.75, -0.6, 0.55, 0.8, 0.34), (-3.2, -1.3, 0.5, 0.5, 0.26)], z=7.62, voxel=0.06, under=0.45); St.drift([(0.95, 0.3, 0.58, 1.4, 0.38), (0.70, -0.8, 0.55, 0.75, 0.30)], z=7.62, voxel=0.06, under=0.45)
    return {'lamp': pic(c + v3(0, 0, 0.45)), 'pipe': pic((1.70, 0.4, 6.05)), 'snow': pic((7.9, -0.9, 1.2)), **({'hand': pic(pw)} if wave else {})}


def flake6(r_, mat):
    for i in range(6):
        a = i / 6 * TAU; d, q = v3(cos(a), 0, sin(a)), v3(-sin(a), 0, cos(a)); tube([(0, 0, 0), d * r_], 0.055, mat, n=9, s=1)
        for k in (0.48, 0.74): [tube([d * r_ * k, d * r_ * (k + 0.24) + q * t * r_ * 0.24], 0.045, mat, n=8, s=1) for t in (-1, 1)]


def blade(ye, tar, st, rnd):
    """Big and red, set at a slant, so that the snow goes to our side."""
    m = Wl.oldpaint('#ee3a2c', '#c9ccd8', 2, wear=0.24, rough=0.30, dirt=0.12, coat=0.5); c, w = v3(6.08, -0.2, 0.0), unit(v3(0.62, 0.785, 0)); n = v3(w[1], -w[0], 0); W_, H_ = 5.3, 3.75
    prof = lambda v: (0.62 * (2 * v - 0.92) ** 2 - 0.10 + 0.55 * max(0, v - 0.72) ** 1.3 * 2.2, H_ * v)          # how far forward, how high: it curls over at the top
    f = lambda u, v, o=0.0: c + w * (u - 0.5) * W_ * (1 + 0.05 * v) + n * (prof(v)[0] + o) + v3(0, 0, prof(v)[1] + 0.12 + 0.28 * v * (2 * u - 1) ** 2)
    sheet(f, 26, 30, m, thick=0.16); tube([f(u, 1.0) for u in np.linspace(0, 1, 16)], 0.14, m, n=12, s=1)
    for u in (0.0, 1.0): tube([f(u, v) for v in np.linspace(0.02, 1, 12)], 0.12, m, n=10, s=2)
    for u in (0.2, 0.4, 0.6, 0.8): tube([f(u, v, 0.09) for v in np.linspace(0.10, 0.94, 10)], 0.045, m, n=8, s=1)
    sheet(lambda u, v: f(u, 0.13 * v, 0.10) + v3(0, 0, -0.10), 20, 4, tar, thick=0.12); [ball(f(u, 0.075, 0.18) , 0.085, st, n=10, m=8) for u in np.linspace(0.06, 0.94, 8)]
    for y in (-0.95, 0.75):          # arms and pistons
        a = c + w * (y * 1.2) - n * 0.10 + v3(0, 0, 1.15); tube([(4.7, y, 1.55), a], 0.21, tar, n=12, s=2); tube([(4.85, y, 2.60), lerp(v3(4.85, y, 2.60), a + v3(0, 0, 0.95), 0.55)], 0.19, ye, n=12, s=2); tube([lerp(v3(4.85, y, 2.60), a + v3(0, 0, 0.95), 0.5), a + v3(0, 0, 0.95)], 0.10, Wl.brass('#dfe6f2', light=0.05), n=10, s=2)
    # snow, rolling over itself in front of it
    U = np.linspace(0.02, 0.84, 13); hi = lambda u: 0.50 + 0.55 * sin(PI * clamp((u + 0.10) / 1.02)) ** 0.8; on = lambda u, o, z: v3(*f(u, 0.0, o)[:2], z)
    L = [ball(on(u, 0.72 + 0.10 * sin(u * 11), h * 0.42), (0.74, 0.66, h * (1 + 0.10 * sin(i * 2.4))), snow(), n=24, m=16, warp=lambda V, i=i: St.swell(V, i, 0.06, 2.6)) for i, (u, h) in enumerate((u, hi(u)) for u in U)]
    for i in range(20): u = rnd.uniform(0.0, 0.84); t = rnd.uniform(0.15, 1.15); L.append(St.chunk(on(u, 0.72 + 0.62 * cos(t), hi(u) * (0.42 + 0.92 * sin(t))), rnd.uniform(0.14, 0.33), i + 40))
    b = fuse(L, snow(k=1.2), voxel=0.06, smooth=3); a = b.data; k = len(a.vertices); q = np.zeros(k * 3, np.float32); a.vertices.foreach_get('co', q); q = q.reshape(-1, 3); q[:, 2] = np.maximum(q[:, 2], here((0, 0, 0.0))[2]); a.vertices.foreach_set('co', q.ravel()); a.update()
    St.crumbs([(*(f(u, 0, o)[:2]), z, s) for u, o, z, s in ((0.10, 1.45, 0.14, 0.17), (0.30, 1.62, 0.12, 0.13), (0.45, 1.50, 0.20, 0.22), (0.66, 1.55, 0.10, 0.14))])


def shaker(p):
    """What it strews: a salt cellar from a kitchen, a very big one, tied on."""
    with at(p, (0, -0.42, 0.10)):
        g = gloss('#bfe3f5', rough=0.06, coat=1.0); lathe([(0, 0.0), (0.98, 0.02), (1.06, 0.12), (0.92, 1.0), (0.80, 2.05), (0.84, 2.20)], g, n=10, sharp=20); lathe([(0.93, 0.16), (0.86, 1.0), (0.82, 1.35), (0, 1.42)], clay('#ffffff', rough=0.9, sss=0), n=10).location.y -= 0.0
        t = Wl.brass('#dfe4ee', rough=0.20, light=0.06, stain=0.2); lathe([(0.80, 2.14), (0.96, 2.16), (0.98, 2.30), (0.92, 2.52), (0.72, 2.86), (0.40, 3.05), (0, 3.10)], t, n=44, s=3); lathe([(0.97, 2.18), (1.02, 2.22), (1.02, 2.32), (0.97, 2.36)], t, n=44)
        for a, q in [(0, 0)] + [(i / 6 * TAU, 0.36) for i in range(6)] + [(i / 9 * TAU + 0.2, 0.62) for i in range(9)]: z = 3.09 - 0.30 * q ** 2 - (0.20 * (q - 0.4) if q > 0.4 else 0); ball((cos(a) * q, sin(a) * q, z), (0.075, 0.075, 0.04), dark('#2a2838'), n=12, m=7)
        with at((0, -0.97, 1.02), (-0.10, 0, 0)): Wl.lettering('S', 0.95, gloss('#ee3a2c', rough=0.25), depth=0.05, bev=0.03)
    for z, o in ((0.75, -0.30), (1.45, -0.62)):          # tied on with rope
        c = p + v3(o, 0, z); ring([c + v3(cos(a) * 1.05, sin(a) * 1.05, 0.42 * -cos(a) * -1 * 0.9) for a in np.linspace(0, TAU, 26, endpoint=False)], 0.075, yarn('#e8b06a'), n=9, s=1)



# ---------- a duck who is somebody, and her smallest ----------

FT, FB = rad(56), '#ff8f1c'          # which way they walk; feet and bills
DKR, DKD, DKK = 0.32, 0.60, 1.10          # how far a foot reaches, how long it stands, how big she is
DLR, DLD, DLK = 0.21, 0.58, 0.72


def webfoot(p, k=1.0, hang=0.0, turn=0.0, m=None):
    """A flat foot, standing on p. hang: how far the toes hang down."""
    m = m or clay(FB, rough=0.55, sss=0.12, lumps=0.4)
    with at(p, (hang, 0, turn), k):
        tube([(0, 0.08, 0.08), (0, -0.08, 0.065), (0, -0.33, 0.045)], [0.07, 0.15, 0.22], m, n=22, s=5, flat=(1, 0.20), side=(1, 0, 0))
        for q in (-0.52, 0.0, 0.52): tube([(0, 0.05, 0.085), (sin(q) * 0.20, 0.02 - cos(q) * 0.22, 0.085), (sin(q) * 0.40, 0.02 - cos(q) * 0.42, 0.045)], [0.05, 0.055, 0.045], m, n=10, s=3)


def handbag(a=0.0):
    """Hangs from the origin. a: how far it swings."""
    le, br_ = gloss('#2f6fe0', rough=0.30, coat=0.4), Wl.brass('#ffcf4a', light=0.10)
    with at((0, 0, 0), (0, a, 0)):
        tube([(-0.17, 0, -0.34), (-0.14, 0, -0.12), (0, 0, 0.02), (0.14, 0, -0.12), (0.17, 0, -0.34)], 0.036, le, n=9, s=5)
        slab([(-0.30, -0.70), (-0.24, -0.74), (0.24, -0.74), (0.30, -0.70), (0.235, -0.33), (0.20, -0.31), (-0.20, -0.31), (-0.235, -0.33)], 0.24, le, bev=0.045, y=-0.12); tube([(-0.235, 0, -0.32), (0, 0, -0.29), (0.235, 0, -0.32)], 0.052, br_, n=10, s=3, flat=(1, 1.5), side=(0, 0, 1))
        for t in (-1, 1): tube([(0.02 * t, -0.03, -0.29), (0.05 * t, -0.05, -0.23)], 0.026, br_, n=8, s=2); ball((-0.05 * t, -0.05, -0.215), 0.050, br_, n=14, m=10)
        for i in range(6): a = i / 6 * TAU; ball((cos(a) * 0.085, -0.135, -0.535 + sin(a) * 0.085), (0.052, 0.02, 0.052), clay('#fff8ea', sss=0), n=12, m=8)
        ball((0, -0.145, -0.535), (0.045, 0.025, 0.045), clay('#ffc62e', sss=0), n=12, m=8)


def duck(t):
    """A lady duck in a headscarf, with her handbag. She has a great deal to do and people are in the way. t = 0: the near foot has just come down."""
    fresh(); lean = 0.16 * cos(TAU * (t - 0.30)); up = 0.05 * abs(sin(TAU * (t - 0.05))); BR, BR2, BR3, TA = '#b87a45', '#8f5a33', '#d9a469', '#1fb0a8'
    with at((0, 0, 0), (0, 0, FT)), at(k=DKK):
        for x, ph in ((-0.23, 0.0), (0.23, 0.5)):
            g, z, h = Bt.gait(t - ph, DKR, 0.17, DKD); webfoot((x, -0.10 - g, z), 0.92, hang=0.5 * h * (z > 0.02) - 0.1 * (g > 0.2), turn=0.30 * (1 if x > 0 else -1)); tube([(x, -0.06 - g, z + 0.08), (x * 0.95, 0.04 - g * 0.3, 0.52)], [0.055, 0.085], clay(FB, rough=0.55, sss=0.12, lumps=0.4), n=12, s=3)
        with at((0, 0, 0.02 + up), (0, -lean, 0.07 * sin(TAU * (t - 0.05)))):
            def coat(V, N): q = Bt.Coat(V, BR); q.egg((0, -0.62, 0.70), (0.50, 0.52, 0.58), BR3, 0.6, 0.8); q.egg((0, 0.05, 0.30), (0.50, 0.75, 0.22), '#f0cf9c', 0.8, 0.8); return q
            with Bt.press(coat, voxel=0.030, smooth=4, lint=(5200, 0.045), comb=(0, 0.4, -0.3)):
                ball((0, 0.12, 0.76), (0.50, 0.70, 0.43), None, rot=(0.22, 0, 0), n=40, m=28); ball((0, -0.32, 0.82), (0.43, 0.42, 0.43), None, n=32, m=22); tube([(0, -0.36, 1.00), (0, -0.50, 1.34), (0, -0.48, 1.62)], [0.35, 0.27, 0.25], None, n=26, s=5); tube([(0, 0.55, 0.85), (0, 0.92, 1.12), (0, 1.06, 1.36)], [0.26, 0.15, 0.05], None, n=18, s=4)
            # feathers: along her sides, and a tail that points where she has been
            rnd = random.Random(5); P, N, D, C = [], [], [], []
            with at((0, 0.12, 0.76), (0.22, 0, 0)):
                rr_ = v3(0.505, 0.705, 0.435)
                for y in np.arange(-0.62, 0.86, 0.17):
                    w = sqrt(1 - y * y); n_ = max(3, int(w * 19))
                    for i in range(n_):
                        a = (i + 0.5 * (round(y / 0.17) % 2)) / n_ * TAU; d = v3(w * sin(a), y, w * cos(a))
                        if d[2] > -0.45: P.append(d * rr_); N.append(unit(d / rr_)); D.append(v3(0, 1, -0.15)); C.append(rnd.choice((BR, BR2, BR3, BR, BR2)))
                Bt.flakes(P, N, D, 0.26, 0.085, C, lift=0.10, cup=0.16, seed=2, tip=1.2)
            for i in range(5): q = (i - 2) / 2; Bt.flakes([(0.10 * q, 0.70, 0.98 - 0.03 * abs(q))], [(0.25 * q, -0.5, 1)], [(0.30 * q, 1, 0.85)], 0.52, 0.10, BR2 if i % 2 else BR3, lift=0.0, cup=0.12, jitter=0.0)
            tube([(0, 0.92, 1.20), (0, 1.12, 1.46), (0, 1.00, 1.66), (0, 0.86, 1.58)], [0.055, 0.05, 0.045, 0.035], felt('#5f3b26'), n=10, s=5)
            # the near wing has a bag over it, the far one asks people to step aside
            def wing_(A, u, v, L_, bar=True):
                Bd.wing(A, u, v, L_, 0.50, (BR, BR2, '#6b4128'), n=5, bar=TA, seed=4, thick=1.0)
            with Bt.press(Bt.plain(BR), voxel=0.028, smooth=4, lint=(1200, 0.04)): tube([(-0.40, -0.16, 1.00), (-0.66, -0.20, 0.98), (-0.78, -0.42, 1.02), (-0.76, -0.62, 1.12)], [0.20, 0.17, 0.14, 0.10], None, n=18, s=5)
            Bt.flakes([(-0.50 - 0.05 * i, -0.18 - 0.07 * i, 0.98) for i in range(6)], [(-1, 0.1, 0.4)] * 6, [(-0.15 + 0.03 * i, 1 - 0.08 * i, -0.62) for i in range(6)], [0.62, 0.60, 0.56, 0.48, 0.40, 0.32], 0.115, [BR2, BR2, BR2, BR2, BR3, BR3], lift=0.03, cup=0.10, jitter=0.02); Bt.flakes([(-0.53 - 0.05 * i, -0.18 - 0.07 * i, 1.02) for i in range(5)], [(-1, 0.1, 0.4)] * 5, [(-0.15 + 0.03 * i, 1 - 0.08 * i, -0.62) for i in range(5)], [0.36, 0.35, 0.32, 0.28, 0.24], 0.110, [TA, '#2f8fe0', TA, '#2f8fe0', TA], lift=0.05, cup=0.10, jitter=0.02)
            with at((-0.80, -0.44, 1.05), (0, 0.10 + lean * 0.5, rad(-62))): handbag(0.16 * sin(TAU * (t - 0.1)))
            wing_((0.34, -0.42, 1.00), (0.42, -0.95, 0.16 + 0.22 * cos(TAU * t)), (0.1, 0.3, -1), 0.86)
            with at((0, -0.52 - 0.05 * sin(TAU * 2 * t), 1.86), (-0.16, lean * 0.75, -0.10)): duckhead()


def duckhead():
    BR, RD = '#c78d55', '#e02a2c'

    def face(V, N):
        q = Bt.Coat(V, BR); [q.egg((0.27 * k, -0.44, -0.10), (0.11, 0.14, 0.085), '#ff8f7a', 0.8, 0.8) for k in (-1, 1)]; return q
    with Bt.press(face, voxel=0.022, smooth=4, lint=(2600, 0.030), comb=(0, 0.5, -0.2)): ball((0, -0.16, -0.03), (0.40, 0.40, 0.39), None, n=36, m=24)

    def spots(V, N): q = Bt.Coat(V, RD); [q.egg(v3(0, 0.05, 0.03) + d * 0.47, 0.078, '#fff8ec', 0.22) for d in Bt.dots(40, turn=0.4)]; [q.egg(c, 0.066, '#fff8ec', 0.25) for c in ((0.0, 0.62, -0.42), (0.17, 0.58, -0.24), (-0.17, 0.58, -0.24), (0.0, 0.60, -0.68), (0.25, -0.44, -0.60), (-0.25, -0.44, -0.60))]; return q
    rim = [v3(0, 0.05, 0.03) + v3(cos(a) * 0.405, -0.225 - 0.02 * cos(2 * a), sin(a) * 0.415 - 0.055) for a in np.linspace(0, TAU, 30, endpoint=False)]
    with Bt.press(spots, voxel=0.020, smooth=3, lint=(3000, 0.022)):
        ball((0, 0.05, 0.03), (0.465, 0.47, 0.465), None, n=40, m=28); ring(rim, 0.055, None, n=12, s=1); tube([(0, 0.34, -0.02), (0, 0.50, -0.38), (0, 0.55, -0.74)], [0.36, 0.27, 0.05], None, n=22, s=5, flat=(1, 0.22), side=(1, 0, 0)); tube([(-0.26, -0.10, -0.30), (0, -0.26, -0.44), (0.26, -0.10, -0.30)], [0.10, 0.09, 0.10], None, n=14, s=4)
        ball((0, -0.36, -0.46), (0.10, 0.08, 0.085), None, n=16, m=12)
        for k in (-1, 1): tube([(0.03 * k, -0.37, -0.47), (0.19 * k, -0.44, -0.55), (0.34 * k, -0.44, -0.72)], [0.05, 0.10, 0.12], None, n=14, s=5, flat=(1, 0.32), side=(0.5 * k, 0, 0.8))
    m = clay(FB, rough=0.45, sss=0.12, lumps=0.4); tube([(0, -0.46, -0.05), (0, -0.70, -0.125), (0, -0.92, -0.13), (0, -1.03, -0.085)], [0.155, 0.150, 0.185, 0.14], m, n=26, s=6, flat=(1, 0.42), side=(1, 0, 0)); tube([(0, -0.46, -0.15), (0, -0.70, -0.20), (0, -0.90, -0.195)], [0.13, 0.125, 0.12], clay('#e8730f', rough=0.5, sss=0.1), n=20, s=5, flat=(1, 0.30), side=(1, 0, 0))
    for k in (-1, 1):
        ball((0.065 * k, -0.73, -0.058), (0.020, 0.034, 0.012), dark('#8a3a10'), n=10, m=7); d = unit(v3(0.46 * k, -0.78, 0.34)); c = v3(0, -0.16, -0.03) + d * 0.372
        Bt.eye(c, 0.128, out=d, look=(0.50, -1, -0.12), lid=0.50, lidc='#a56a3a', shine=1.3, line=1.3); tube([c + v3(0.10 * u * k, -0.06 + 0.05 * abs(u), 0.185 + 0.05 * (1 - u * u) + 0.02 * u) for u in np.linspace(-1, 1, 5)], [0.018, 0.032, 0.018], felt('#7a4a2a'), n=8, s=3)


def duckling(t=0.0, slip=False):
    """Her smallest. It was given the hat to grow into."""
    fresh(); lean = 0 if slip else 0.20 * cos(TAU * (t - 0.30)); up = 0 if slip else 0.07 * abs(sin(TAU * (t - 0.05))); YE = '#ffd84a'; w = wool(YE, deep=0.15, own=0.08); f = fluff(painted=True, dark='#f2a024', root=0.35, light=0.10); feet = clay(FB, rough=0.55, sss=0.12, lumps=0.4)
    with at((0, 0, 0), (0, 0, rad(40) if slip else FT)), at(k=DLK):
        if not slip:
            for x, ph in ((-0.19, 0.0), (0.19, 0.5)): g, z, h = Bt.gait(t - ph, DLR, 0.17, DLD); webfoot((x, -0.08 - g, z), 0.72, hang=0.5 * h * (z > 0.02), turn=0.35 * (1 if x > 0 else -1), m=feet); tube([(x, -0.05 - g, z + 0.06), (x, 0.02 - g * 0.3, 0.36)], [0.045, 0.06], feet, n=10, s=3)
        with at((0, 0.10, 0.02) if slip else (0, 0, 0.02 + up), (-0.42 if slip else 0, -lean, 0.08 * sin(TAU * t))):
            z0 = -0.02 if slip else 0.0; b = fuse([ball((0, 0.06, 0.50 + z0), (0.42, 0.45, 0.39), w, n=34, m=24), tube([(0, 0.36, 0.58 + z0), (0, 0.60, 0.80 + z0)], [0.20, 0.06], w, n=14, s=3), ball((0, -0.12, 1.02 + z0), (0.375, 0.365, 0.35), w, n=32, m=22)], w, voxel=0.030, smooth=6)
            def down(q, n_=None): g = (0.9 * np.exp(-((np.abs(q[:, 0]) - 0.27) / 0.075) ** 2 - ((q[:, 2] - 0.90 - z0) / 0.060) ** 2) * (q[:, 1] < -0.10))[:, None]; return np.array(lin('#ffe05a'))[None] * (1 - g) + np.array(lin('#ff7a4e'))[None] * g          # yellow, and pink cheeks
            H = Hide(b); fur(b, 15000, 0.085, r=0.0062, mat=f, col=down, comb=(0, 0.5, -0.5), bend=0.6, wild=0.55, seed=3, m=4, keep=lambda p: ~((p[:, 1] < -0.38) & (np.abs(p[:, 0]) < 0.26) & (np.abs(p[:, 2] - 1.02 - z0) < 0.17)))
            for k in (-1, 1):          # stubs that will be wings one day
                q = [(0.34 * k, 0.0, 0.66 + z0), (0.56 * k, -0.02, 0.66 + z0 + (0.16 if slip else 0.04 + 0.06 * sin(TAU * (t + 0.25 * k)))), (0.74 * k, -0.04, (0.96 if slip else 0.70 + 0.12 * sin(TAU * (t + 0.25 * k))) + z0)]; o = tube(q, [0.10, 0.13, 0.05], w, n=14, s=4, flat=(1, 0.45), side=(0, 1, 0.3)); fur(o, 1500, 0.07, r=0.0062, mat=f, col=down, wild=0.6, seed=8, m=4)
                c = H.hit((0.175 * k, -3, 1.035 + z0))[0]; wide = slip
                if wide: Bt.eye(c + v3(0, 0.03, 0.02), 0.125, out=(0.35 * k, -1, 0.1), look=(0.0, -1, 0.10), lid=0.0, pupil=0.50)
                else: Bt.button(c + v3(0, 0.012, 0), 0.085, look=(0.35 * k, -1, 0.10))
            Bd.bill((0, -0.455, 0.93 + z0), (0, -1, 0.10 if slip else -0.02), 0.25 if slip else 0.22, 0.095, FB, gape=0.95 if slip else 0.10, flat=(1.25, 0.6))
            with at((0.02, -0.02 if slip else -0.08, (1.22 if slip else 1.17) + z0), (-0.36, -0.20, 0.0) if slip else (0.10 + 0.05 * sin(TAU * 2 * t), 0.05 - lean * 0.45, 0)): bighat(0.0 if slip else lean)
        if slip:
            for k in (-1, 1): webfoot((0.27 * k, -0.62, 0.62), 0.80, hang=-1.28, turn=0.34 * k, m=feet); tube([(0.27 * k, -0.62, 0.60), (0.20 * k, -0.22, 0.32)], [0.045, 0.06], feet, n=10, s=3)


def bighat(sway=0.0):
    """Knitted for somebody three times the size. The bobble pulls it over backwards."""
    k = knitted('#12a4cf', '#fffdf4', n1=30, n2=16, stripe=0.25, dark=0.20); P = [(0, 0.02, 0.0), (0, 0.04, 0.26), (0, 0.14, 0.52), (0.02 + sway, 0.36, 0.66), (0.04 + sway, 0.60, 0.56)]; tube(P, [0.455, 0.45, 0.37, 0.25, 0.12], k, n=44, s=8, caps=(0, 1)); ring([(cos(a) * 0.465, 0.01 + sin(a) * 0.465, 0.015) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.105, knitted('#f2463c', n1=5, n2=44, dark=0.25), n=14, s=1, flat=(0.72, 1.15), side=(0.01, 0, 1)); bobble((0.05 + sway * 1.3, 0.70, 0.46), 0.215, '#ff4a5a', n=150)


# ---------- for the street: a frozen puddle, a ski jump, a finish ----------

def frozen(hex, al=1.0, rough=0.05):
    n = Nodes('frozen'); L = n.loc(); a, b = n.noise(n.scaled(L, (0.5, 0.8, 1)), 1.0, 4, 0.6), n.noise(L, 4.0, 4, 0.7); c = n.add('Attribute', attribute_name='Col').outputs['Color']; c = n.blend(0.45, c, n.ramp(a, [(0.35, '#7cc4ea'), (0.62, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, coat=1.0, coatr=0.03, spec=0.35, glow=0.16, glowc=c, alpha=al, normal=n.bump(b, 0.01, 0.4)); return n.m


def ice():
    """A puddle that has had enough. The leaf was only going to stay for a moment."""
    fresh(); rnd = random.Random(5); rim = lambda a: v3(4.12 * cos(a) * (1 + 0.035 * sin(3 * a + 1) + 0.02 * sin(5 * a)), 3.20 * sin(a) * (1 + 0.05 * sin(2 * a + 0.5) + 0.03 * sin(7 * a)), 0)
    f = lambda z: (lambda u, v: rim(u * TAU) * v + v3(0, 0, z)); q_ = lambda P: np.clip(np.hypot(P[:, 0] / 4.3, P[:, 1] / 3.2), 0, 1)[:, None] ** 2.4; two = lambda a, b: (lambda P: np.array(lin(a))[None] * (1 - q_(P)) + np.array(lin(b))[None] * q_(P))
    dye(sheet(f(-0.10), 90, 14, frozen('a', 1.0), closed=True), two('#3d9fdf', '#c4ecff')); maple((-2.15, 0.10, 0.10), 1.22, rad(24), '#f57a14')
    dye(sheet(f(0.10), 90, 14, frozen('b', 0.26, 0.04), closed=True), two('#eefaff', '#ffffff')); sh = clay('#d2edff', rough=0.5, sss=0)
    wh, deep_ = clay('#ffffff', rough=0.7, sss=0), clay('#2f86c8', rough=0.6, sss=0); cut_ = lambda P, w=0.030, m=wh: tube([v3(x, y, 0.115) for x, y in P], [w * 0.4, w, w, w * 0.4], m, n=6, s=5, flat=(1, 0.3), side=(0, 1, 0))
    for x, w in ((2.55, 0.20), (2.98, 0.09)): sheet(lambda u, v: v3(x + (u - 0.5) * 2 * w + 0.55 * (v - 0.5) * 2, lerp(-1.25, 1.35, v), 0.112), 3, 3, sh)          # it shines
    # somebody has practised eights here
    for d in (0.0, 0.16): cut_([(0.95 + (1.40 + d) * sin(a), 0.30 + (1.35 + d) * sin(2 * a) * 0.72) for a in np.linspace(0.2, 0.2 + TAU * 0.985, 30)], 0.034)
    cut_([(-3.7, 1.25), (-2.2, 2.15), (0.0, 2.5), (1.9, 2.45)], 0.05); cut_([(-3.3, -1.35), (-1.6, -2.15), (0.6, -2.35), (2.6, -1.85)], 0.05)
    c = (-0.55, -1.30)          # and sat down here
    for a in np.linspace(0, TAU, 7, endpoint=False) + 0.3:
        x, y = c; P = [(x, y)]
        for i in range(3): a += rnd.uniform(-0.45, 0.45); l = rnd.uniform(0.22, 0.48); x, y = x + cos(a) * l * 1.25, y + sin(a) * l; P.append((x, y))
        cut_(P, 0.036, deep_); cut_([(x_ + 0.03, y_ + 0.11) for x_, y_ in P], 0.028)
    for i in range(14): a, q, k = rnd.uniform(-0.6, 2.2), rnd.uniform(0.35, 0.86), rnd.uniform(0.06, 0.16); p = rim(a) * q; ring([p + v3(cos(b) * k, sin(b) * k * 1.3, 0.112) for b in np.arange(16) / 16 * TAU], 0.020, wh, n=6, s=1)
    # the snow round it
    L = []
    for i in range(54): a = (i + rnd.uniform(-0.2, 0.2)) / 54 * TAU; p = rim(a) * 1.035; far = 0.5 + 0.5 * sin(a); L.append((p[0], p[1], rnd.uniform(0.26, 0.42), rnd.uniform(0.24, 0.36), lerp(0.13, 0.30, far) * rnd.uniform(0.75, 1.25)))
    St.drift(L, voxel=0.05, under=0.3)


def maple(p, k, tilt, hex):
    """A big leaf, stuck fast: its near half is under the ice, the far half would like to go on."""
    tips = [(90, 1.0), (62, 0.42), (38, 0.92), (14, 0.40), (-14, 0.70), (-50, 0.30), (-90, 0.24), (-130, 0.30), (194, 0.70), (166, 0.40), (142, 0.92), (118, 0.42)]; O = []
    for i, (a, q) in enumerate(tips):          # between two points of the leaf small teeth
        b, w = tips[(i + 1) % 12]; b = b - 360 if b > a + 90 else b + 360 if b < a - 180 else b; e = lambda a, q: (cos(rad(a)) * q * 1.15, sin(rad(a)) * q); O.append(e(a, q)); O.append(e(lerp(a, b, 0.42), lerp(q, w, 0.62) * (1.06 if q > w else 0.98)))
    with at(p, (tilt, 0, 0.18), k):
        O = np.array(O); f = lambda u, v: (lambda c: v3(c[0], c[1], 0.10 * (c[0] * c[0]) + 0.05 * sin(c[1] * 4)))(O[int(round(u * 24)) % 24] * v); sheet(f, 24, 8, felt(hex, scale=0.8), thick=0.03, closed=True)
        vein = felt('#ffb64a'); [tube([(0, -0.22, 0.03), *[(cos(rad(a)) * q * t * 1.15, sin(rad(a)) * q * t, 0.03 + 0.10 * (cos(rad(a)) * q * t * 1.15) ** 2 + 0.05 * sin(sin(rad(a)) * q * t * 4)) for t in (0.3, 0.6, 0.88)]], [0.035, 0.012], vein, n=7, s=3) for a, q in tips if q > 0.6]; tube([(0, -0.20, 0.02), (0.05, -0.5, 0.05), (0.02, -0.80, 0.02)], 0.032, felt('#a8552a'), n=8, s=4)


def ramp():
    """A ski jump. One of its legs was too short, but there were some books."""
    fresh(); rnd = random.Random(9); X1, H1, W, X0 = 7.8, 3.08, 1.12, 3.35; run = lambda x: H1 * (max(0, x) / X1) ** 1.62; lg, sn = wood('#b87840'), snow(k=1.2); th = lambda x: run(x) + 0.05 if x < X0 else lerp(run(X0), 0.36, clamp((x - X0) / 0.9))
    X = np.linspace(-0.12, X1, 50); R = []
    for i, x in enumerate(X):          # the snow: a thick quilt; as long as it is low it lies on the ground
        z, t = run(x), th(x); wob = 0.05 * sin(x * 3.1) + 0.04 * sin(x * 7.3 + 1); S_ = [(-W - 0.10 - wob, -t), (-W - 0.20 - wob, -t * 0.62), (-W - 0.16 - wob, -t * 0.22), (-W + 0.02, 0.05), (-0.45, 0.05), (0.45, 0.05), (W - 0.02, 0.05), (W + 0.16 + wob, -t * 0.22), (W + 0.20 + wob, -t * 0.62), (W + 0.10, -t)]; k = min(1, (x + 0.14) / 0.6); R.append([(x + 0.05 * sin(y * 3 + 1), y * (0.75 + 0.25 * k), z + d) for y, d in S_])
    fuse([solid(R, sn, smooth=True), ball((X1 - 0.02, 0, H1 - 0.16), (0.20, W + 0.12, 0.24), sn, n=20, m=14)] + [ball((x, -W - 0.12, run(x) - th(x) * rnd.uniform(0.3, 0.9)), (rnd.uniform(0.18, 0.34), 0.16, rnd.uniform(0.12, 0.20)), sn, n=16, m=12) for x in np.arange(1.9, 7.6, 0.42)], sn, voxel=0.05, smooth=4)
    for y in (-0.52, 0.52): sheet(lambda u, v: (lambda x: v3(x, y + (v - 0.5) * 0.26, run(x) + 0.062 + 0.02 * (2 * v - 1) ** 2))(lerp(0.15, 7.72, u)), 50, 5, clay('#b9cdf6', rough=0.9, sss=0))          # where the last sled went
    br_, en = clay('#a8683a', rough=0.8, sss=0, lumps=1.2), clay('#f2c88f', rough=0.8, sss=0); rg = clay('#c98a50', rough=0.8, sss=0)
    for i, x in enumerate(np.arange(X0 + 0.30, 7.75, 0.44)):          # the logs under it
        z = run(x) - th(x) - 0.15; y = -W - 0.30 - rnd.uniform(0, 0.10); tube([(x, y, z), (x, W + 0.2, z)], 0.165, br_, n=16, s=2, caps=(0, 0)); ball((x, y, z), (0.168, 0.05, 0.168), en, n=22, m=14); [hoop_y_at((x, y - 0.048 + 0.012 * j, z), rr_, 0.012, rg) for j, rr_ in enumerate((0.045, 0.095))]
    zb = lambda x: run(x) - th(x) - 0.42
    for y in (-1.0, 1.0):
        tube([(x, y, zb(x)) for x in np.linspace(X0 + 0.35, 7.6, 10)], 0.13, lg, n=8, s=1, flat=(0.7, 1), side=(0, 1, 0))
        for x in (5.05, 6.95): foot = 0.66 if (x > 6 and y < 0) else 0.16; tube([(x + 0.18, y * 1.10, foot), (x, y, zb(x) + 0.12)], 0.135, lg, n=8, s=2, flat=(1, 0.8), side=(1, 0, 0))
        tube([(5.15, y * 1.12, 0.30), (6.95, y * 1.06, zb(6.95) - 0.15)], 0.10, lg, n=8, s=2)
    tube([(7.02, -1.14, 1.02), (5.05, -1.12, 0.62)], 0.10, lg, n=8, s=2); [ball(c, (0.17, 0.12, 0.15), yarn('#e8c08a', twist=9), n=14, m=10) for c in ((5.13, -1.20, 0.62), (7.06, -1.22, 1.02))]
    for j, (h, l, c, a) in enumerate(((0.26, 1.16, '#d8453a', 0.05), (0.18, 0.94, '#2f8fd0', -0.14), (0.22, 1.06, '#38a869', 0.10))):          # the books: covers, pages, a round back
        z = (0.0, 0.26, 0.44)[j]; cv = clay(c, rough=0.6, sss=0)
        with at((7.12 + (0.05, -0.05, 0.03)[j], -1.12, z), (0, 0, a)): box((0.02, 0.03, h / 2), (l - 0.10, 0.76, h * 0.74), clay('#fff3da', rough=0.9, sss=0), bev=0.01); [box((0, 0, q), (l, 0.86, 0.045), cv, bev=0.015) for q in (0.022, h - 0.022)]; tube([(-l / 2, -0.42, h / 2), (-l / 2, 0.42, h / 2)], h / 2, cv, n=16, s=1); [box((0.02, -0.352, h * q), (l - 0.12, 0.004, 0.010), clay('#d9b98a', rough=0.9, sss=0), bev=0) for q in (0.36, 0.52, 0.68)]
    # the flag, and icicles under the lip
    a, b = v3(7.35, -1.22, run(7.35) - 0.3), v3(7.62, -1.40, H1 + 1.36); tube([a, b], 0.055, wood('#e8b878'), n=10, s=3); ball(b, 0.09, gloss('#ffd23a', rough=0.2), n=14, m=10)
    sheet(lambda u, v: lerp(b - v3(0.01, 0, 0.10), b - v3(0.12, 0, 0.78), v) + v3(-1.0 * u, -0.10 * sin(u * 6) * u, (0.5 - v) * -0.68 * u * 0.92 + 0.08 * sin(u * 5)), 16, 8, felt('#ff3f3a', scale=0.8), thick=0.05)
    for x, l in ((7.70, 0.42), (7.45, 0.26), (6.2, 0.30), (4.9, 0.24)): z = run(x) - th(x) - 0.02; tube([(x, -W - 0.16, z), (x, -W - 0.16, z - l)], [0.065, 0.012], gloss('#d8f0ff', rough=0.05, coat=1.0), n=10, s=3)
    St.drift([(0.0, -0.1, 0.50, 1.20, 0.14)], voxel=0.05, under=0.3); [St.drift([(5.20, y, 0.34, 0.24, 0.36), (4.95, y - 0.02, 0.26, 0.20, 0.22), (5.48, y - 0.03, 0.24, 0.20, 0.17)], voxel=0.045, smooth=4, under=0.02) for y in (-1.12, 1.12)]
    return {'lip': pic((X1, 0, H1)), 'mid': pic((X1 / 2, 0, run(X1 / 2)))}


def hoop_y_at(c, R, r_, mat):
    with at(c): hoop(R, r_, mat, m=18, n=6, axis='y')


def goal():
    """The finish. The string sags for a reason."""
    fresh(); rnd = random.Random(3); XP, ZP, ZM, XM = 5.42, 6.02, 4.42, 0.30; st = cloth('#ffffff', '#ee3a34', 'hoops', (1, 7), wrinkle=0.3)
    for s in (-1, 1):
        lathe_(XP * s, 0, 0, [(0, 0), (0.20, 0), (0.185, 3.0), (0.17, 6.15), (0, 6.17)], st, n=28); ball((XP * s, 0, 6.34), 0.27, gloss('#ffc62e', rough=0.18, coat=0.6), n=26, m=18); lathe_(XP * s, 0, 6.02, [(0.17, 0), (0.24, 0.02), (0.24, 0.10), (0.17, 0.12)], gloss('#ffc62e', rough=0.18, coat=0.6))
        St.drift([(XP * s, 0, 0.62, 0.55, 0.62), (XP * s - 0.40, -0.2, 0.42, 0.40, 0.34), (XP * s + 0.30, -0.3, 0.34, 0.36, 0.28)], voxel=0.05, under=0.25); hoop_at_(XP * s, 0, ZP - 0.12, 0.20, 0.05, yarn('#e8c08a')); ball((XP * s - 0.2 * s, -0.12, ZP - 0.12), 0.09, yarn('#e8c08a'), n=12, m=9)
    sag = lambda x: ZM + (ZP - 0.12 - ZM) * (abs(x - XM) / (XP - XM * (1 if x > XM else -1))) ** 1.30; Y = -0.10; tube([(x, Y, sag(x)) for x in np.linspace(-XP + 0.18, XP - 0.18, 41)], 0.042, yarn('#e8c08a'), n=8, s=1)
    M_ = [felt('#ff4a42'), cloth('#ffd23a', '#ff8a2a', 'dots', (3, 3), duty=0.42), felt('#3fae62'), cloth('#3f8fe8', '#ffffff', 'stripes', (4, 4)), felt('#ff7fb0'), cloth('#ffffff', '#3a3550', 'check', (3, 3)), felt('#ff9a2e'), cloth('#8a62d8', '#ffe08a', 'dots', (3, 3), duty=0.42), felt('#2fb3b8'), cloth('#ff5a50', '#ffffff', 'stripes', (4, 4)), felt('#ffd23a')]; n = len(M_); w, h = 0.80, 1.10
    for i, m in enumerate(M_):
        x = lerp(-XP + 0.75, XP - 0.75, i / (n - 1)); sl = (sag(x + 0.2) - sag(x - 0.2)) / 0.4; a, b = v3(x - w / 2, Y - 0.05, sag(x - w / 2)), v3(x + w / 2, Y - 0.05, sag(x + w / 2)); tip = v3(x + 0.12 * sin(i * 2.3) - 0.10 * sl, Y - 0.30 - 0.12 * sin(i * 1.7), sag(x) - h); ph = i * 1.9
        f = lambda u, v, a=a, b=b, tip=tip, ph=ph: lerp(lerp(a, b, u), tip + v3(0.10 * (u - 0.5), 0, 0), v) + v3(0, -0.09 * sin(PI * v) * sin(u * 5 + ph), 0.03 if v < 0.01 else 0); sheet(f, 14, 14, m, thick=0.05)
    with at((XM, Y + 0.02, sag(XM) - 0.03), k=0.92): Bd.robin('sit')



# ---------- up there: a cloud that is a sheep ----------

def cloudsheep(i):
    """0 has everything it needs, 1 has something to say. Only the face and the legs are not cloud."""
    fresh(); fc, mz_ = wool('#a9808f', deep=0.2, own=0.14), wool('#e6c8d0', deep=0.2, own=0.14); ik, hf = clay('#4a2a3a', rough=0.4, sss=0), gloss('#5a3a4a', rough=0.35); up = i == 1; was, Sk.SHADE = Sk.SHADE, '#a9c0f0'          # by day the shadow in a cloud is blue
    with at((0, 0, 0), Sk.FACE):
        for x, y, a in ((-1.95, -0.25, -0.10), (-1.10, 0.35, 0.05), (0.55, 0.35, -0.04), (1.30, -0.25, 0.10)): p, q = v3(x, y, -1.15), v3(x + a, y - 0.05, -2.12 + 0.10 * (y > 0)); tube([p, q], [0.20, 0.17], fc, n=16, s=3); ball(q + v3(0.03, -0.02, -0.08), (0.20, 0.20, 0.15), hf, n=18, m=12)
        Sk.wad([(-2.35, 0, -0.10, 1.05), (-1.30, 0.1, 0.55, 1.30), (0.20, 0, 0.78, 1.38), (1.30, 0.1, 0.20, 1.10), (-1.55, -0.3, -0.55, 0.95), (-0.35, -0.4, -0.55, 1.10), (0.85, -0.3, -0.50, 0.95), (-3.20, 0.1, 0.45, 0.50)], seed=21, thread=1.0, l=0.30, k=0.85, voxel=0.07)
        with at((2.42, -1.05, 0.42 + 0.10 * up), (-0.30 if up else 0.06, -0.10 if up else 0.05, 0.62), 1.62):
            h = ball((0, 0, 0), (0.41, 0.42, 0.47), fc, n=36, m=24); m_ = [ball((0, -0.26, -0.20), (0.30, 0.27, 0.24), mz_, n=28, m=20)]
            for s in (-1, 1):
                d = 0.10 if up else -0.06; tube([(0.32 * s, 0.05, 0.14), (0.62 * s, 0.0, 0.16 + d), (0.88 * s, -0.02, 0.02 + 2 * d)], [0.10, 0.16, 0.05], fc, n=14, s=5, flat=(1, 0.5), side=(0, 0, 1)); tube([(0.42 * s, -0.03, 0.14 + d * 0.3), (0.62 * s, -0.075, 0.145 + d), (0.78 * s, -0.08, 0.05 + 1.7 * d)], [0.05, 0.095, 0.03], wool('#ffb8c4'), n=12, s=4, flat=(1, 0.4), side=(0, 0, 1))
                if up: Bt.lash((0.175 * s, -0.375, 0.13), 0.135, out=(0.35 * s, -1, 0.15), kind='happy', thick=1.25, mat=ik)
                else: eye((0.165 * s, -0.33, 0.13), (0.12 * s, -1, 0.02), 0.150, 'open', look=(0.25, -0.05), lidm=fc, s=s, big=0.66, al=20, slant=0.10, ink=ik)
                ball((0.075 * s, -0.515, -0.13), (0.028, 0.02, 0.024), ik, n=10, m=8); ball((0.31 * s, -0.335, -0.08), (0.085, 0.045, 0.055), wool('#ff9fae', scale=2), n=14, m=10)
            if up:          # "Beee"
                ball((0, -0.270, -0.46), (0.225, 0.20, 0.16), mz_, n=24, m=16); ball((0, -0.425, -0.375), (0.190, 0.135, 0.150), clay('#7a2442', rough=0.4, sss=0), n=26, m=18); tube([(0, -0.44, -0.42), (0, -0.56, -0.43), (0.02, -0.62, -0.50)], [0.10, 0.105, 0.085], clay('#ff8a9c', rough=0.35), n=16, s=4, flat=(1, 0.42), side=(1, 0, 0)); box((0, -0.500, -0.268), (0.15, 0.05, 0.05), clay('#fffaf0', rough=0.4), bev=0.015)
            else: tube([(u * 0.17, -0.520 + 0.06 * u * u, -0.27 + 0.085 * u * u) for u in np.linspace(-1, 1, 9)], [0.012, 0.024, 0.026, 0.024, 0.012], ik, n=8, s=2)
            out = {'mouth': pic((0, -0.6, -0.33))}
        with at((2.30, -1.12, 1.18 + 0.10 * up)): Sk.wad([(-0.05, 0.10, 0.0, 0.46), (0.42, 0.0, -0.05, 0.32), (0.12, -0.05, 0.32, 0.30)], seed=4, thread=1.0, l=0.20, k=0.75, voxel=0.045)
        bell((2.05, -1.42, -0.62), 0.24)
    Sk.SHADE = was; return out


# ---------- the cockerel ----------

def cockerel(p):
    """0: he is standing there, and that is already something. 1: chest out, a breath. 2: everything he has got."""
    fresh(); rnd = random.Random(6); RU, RU2, RU3, GO, OR, TE, BL, RD = '#c4502a', '#8f3520', '#e2743a', '#ffcb3c', '#ff8a24', '#12a08f', '#2b62c4', '#e8262c'; full, tip = p == 1, p == 2; ye = clay('#ffb52e', rough=0.5, sss=0.1, lumps=0.4)
    lean, up = (0.02, -0.20, -0.40)[p], (0.0, 0.0, 0.24)[p]; out = {}; K = 1.02
    with at((0, 0, 0), (0, 0, rad(57))), at(k=K):
        for x in (-0.25, 0.25):
            y = -0.12 if not tip else (-0.06 if x < 0 else -0.16)
            with at((x, y, 0.19 if tip else 0.0), (0.55 if tip else 0, 0, 0)): Bd.claw((0, 0, 0), '#ffb52e', 1.75, turn=0.30 * (1 if x > 0 else -1), back=True)
            tube([(x, y, 0.27 if tip else 0.09), (x, y + 0.10, 0.55 + up * 0.6), (x * 0.95, 0.08, 1.02 + up)], [0.060, 0.062, 0.10], ye, n=12, s=4); tube([(x, y + 0.10, 0.36 + up * 0.7), (x, y + 0.26, 0.40 + up * 0.7)], [0.045, 0.012], ye, n=8, s=2)
        with at((0, 0.05, 0.95 + up), (lean, 0, 0)), at((0, -0.05, -0.95)):
            CC, CR = v3(0, -0.34 - 0.14 * full - 0.06 * tip, 1.44 + 0.10 * full), v3(0.53, 0.50, 0.55) * (1.34 if full else 1.06 if tip else 1.0); HC = v3(*((0, -0.46, 2.62), (0, -0.26, 2.78), (0, -0.62, 2.84))[p]); n0 = CC + v3(0, 0.02, 0.18)

            def coat(V, N): q = Bt.Coat(V, RU); q.egg(CC + v3(0, -0.2, -0.05), CR * 1.08, '#a53a1e', 0.35, 0.8); q.egg((0, 0.1, 0.80), (0.5, 0.6, 0.35), RU2, 0.8, 0.8); return q
            with Bt.press(coat, voxel=0.035, smooth=4, lint=(5200, 0.05), comb=(0, 0.35, -0.35)) as pr:
                ball((0, 0.14, 1.30), (0.56, 0.74, 0.52), None, rot=(0.20, 0, 0), n=40, m=28); ball(CC, CR, None, n=36, m=24); tube([n0, lerp(n0, HC, 0.55) + v3(0, 0.03, 0), HC], [0.42, 0.31, 0.25], None, n=26, s=5); tube([(0, 0.5, 1.42), (0, 0.80, 1.72)], [0.36, 0.20], None, n=22, s=3)
            H = Hide(pr.o)
            # small feathers on the chest and the sides
            P, N, D, C = [], [], [], []
            for k in range(230 if full else 150):
                a, z = rnd.uniform(-2.5, 2.5), rnd.uniform(0.86, 2.02 if full else 1.80); d = v3(sin(a), -cos(a), 0); q = H.hit(v3(0, 0.05, z) + d * 3.0, -d)
                if q[0] is None: continue
                P.append(q[0]); N.append(q[1]); D.append(v3(0.15 * d[0], 0.55, -0.75)); C.append(rnd.choice((RU, RU2, RU3, RU, '#a53a1e')))
            Bt.flakes(P, N, D, 0.27, 0.085, C, lift=0.10, cup=0.16, seed=2)
            # the collar: gold above, fire below
            P, N, D, C, L = [], [], [], [], []
            for j, z in enumerate((1.74, 1.88, 2.00) if full else (1.66, 1.78)):          # its lowest rows lie on the shoulders
                for i in range(26):
                    a = (i + 0.5 * (j % 2)) / 26 * TAU; d = v3(sin(a), -cos(a), 0); q = H.hit(v3(0, CC[1] + 0.10, z + 0.12 * full) + d * 3.0, -d)
                    if q[0] is not None and q[0] @ d < 1.0: P.append(q[0]); N.append(q[1]); D.append(v3(0.25 * d[0], 0.25 * d[1] + 0.10, -1)); C.append(rnd.choice((OR, '#f26a1c', '#f2801c'))); L.append(0.40)
            ax = unit(HC - n0); s1 = v3(1, 0, 0); s2 = np.cross(ax, s1)
            for j, t in enumerate(np.linspace(-0.02, 0.95, 10)):
                c = lerp(n0, HC, t) + v3(0, 0.03 * sin(PI * t), 0); r_ = lerp(0.47 * (1.14 if full else 1.0), 0.245, t ** 0.75); m = int(lerp(23, 13, t))
                for i in range(m): a = (i + 0.5 * (j % 2)) / m * TAU; d = s1 * cos(a) + s2 * sin(a); P.append(c + d * r_); N.append(unit(d + ax * 0.25)); D.append(-ax + d * 0.42); C.append(rnd.choice(((OR, '#f26a1c', OR), (OR, GO, '#ffa62c'), (GO, GO, '#ffdf70'))[min(2, int(t * 3.2))])); L.append(lerp(0.50, 0.30, t))
            Bt.flakes(P, N, D, L, 0.078, C, lift=0.06, cup=0.18, pointy=0.9, seed=3, jitter=0.07)
            # wings
            for s in (-1, 1):
                if tip: Bd.wing((0.44 * s, -0.06, 1.62), (-0.52, 0.72, 0.62) if s < 0 else (0.62, -0.62, 0.50), (0, 0.30, -1), 1.20, 0.74, (RU3, BL, TE), n=7, bar=GO, seed=4); continue
                P, N, D, L, W_, C = [], [], [], [], [], []
                for row, (z, m, l, w, cs) in enumerate(((1.05, 5, 0.74, 0.12, (BL, '#1f4a9c')), (1.22, 5, 0.52, 0.12, (TE, '#0f8074')), (1.38, 5, 0.38, 0.11, (GO, OR)), (1.52, 4, 0.34, 0.11, (RU3, '#d9502a')))):
                    for i in range(m):
                        q = H.hit((3 * s, -0.10 + 0.11 * i - 0.04 * row, z + 0.05 * i), (-s, 0, 0))
                        if q[0] is not None: P.append(q[0] + v3(s * (0.035 + 0.018 * row), 0, 0)); N.append(v3(s, -0.05, 0.25)); D.append(v3(-0.08 * s, 1, -0.28 - 0.14 * (1 - i / m))); L.append(l); W_.append(w); C.append(cs[i % 2])
                Bt.flakes(P, N, D, L, W_, C, lift=0.05, cup=0.12, jitter=0.03, seed=5)
            # the tail: nobody else in the street has got one like it
            T = [(-0.30, 1.00, 0.90, TE), (0.30, 1.02, 0.86, BL), (-0.20, 1.20, 1.12, '#7a3fc0'), (0.20, 1.18, 1.10, RD), (-0.12, 1.42, 1.30, OR), (0.12, 1.40, 1.34, TE), (-0.03, 1.62, 1.50, BL), (0.04, 1.80, 1.62, '#0fb39a'), (0.0, 0.80, 1.45, RD)]
            for i, (x, l, h, c) in enumerate(T):
                h *= 1.0 + 0.10 * tip; b = v3(x * 0.5, 0.66, 1.62); w = 0.135; l *= 0.90; Q = [b, b + v3(x * 0.7, 0.22 * l, 0.62 * h), b + v3(x * 1.3, 0.62 * l, 0.98 * h), b + v3(x * 1.8, 1.02 * l, 0.80 * h), b + v3(x * 2.1, 1.22 * l, 0.30 * h)]; tube(Q, [w * 0.55, w, w * 1.25, w * 1.15, w * 0.25], felt(c, scale=0.8), n=18, s=16, flat=(1, 0.24), side=(1, 0, 0) if abs(x) < 0.05 else (0.6, 0, 0.8 * (1 if x > 0 else -1))); tube([q + v3(-0.035, 0, 0.0) for q in Q[1:]], [0.028, 0.012], felt(mix(c, '#ffffff', 0.35)), n=6, s=14)
            # a first prize. Nobody knows what for
            d = unit(v3(-0.62, -0.80, 0.02)); q = H.hit(CC + d * 3, -d)[0]
            with at(m=basis(q + d * 0.10, d, (0, 0, 1))): rosette()
            with at(HC, ((-0.04, -0.24, -0.34)[p], 0, (-0.14, -0.10, -0.05)[p])): cockhead(p); out['beak'] = pic((0, -0.62, 0.02))
    return out


def cockhead(p):
    RD = '#ea2430'; GO = '#ffc63a'; red = felt(RD, scale=0.8); full, tip = p == 1, p == 2
    with Bt.press(lambda V, N: Bt.Coat(V, GO).egg((0, -0.20, 0.0), (0.27, 0.17, 0.17), RD, 0.30), voxel=0.020, smooth=4, lint=(1800, 0.03), comb=(0, 0.4, -0.2)):
        ball((0, 0, 0), (0.285, 0.30, 0.285), None, n=32, m=22); [ball((0.19 * s, -0.16, -0.075), (0.15, 0.15, 0.135) if full else (0.08, 0.10, 0.08), None, n=20, m=14) for s in (-1, 1)]
    fuse([tube([(0, y, 0.22), (0, y + k * 0.5, 0.22 + h * 0.6), (0, y + k, 0.22 + h)], [0.075, 0.085, 0.050], red, n=16, s=3) for y, h, k in ((-0.24, 0.17, -0.02), (-0.12, 0.28, 0.0), (0.02, 0.34, 0.03), (0.16, 0.29, 0.08), (0.27, 0.18, 0.12))] + [tube([(0, -0.24, 0.19), (0, 0, 0.27), (0, 0.26, 0.17)], 0.075, red, n=14, s=4)], red, voxel=0.025, smooth=4)
    for s in (-1, 1):
        sw = 0.10 if tip else 0.0; tube([(0.055 * s, -0.27, -0.13), (0.085 * s, -0.27 + sw, -0.26), (0.095 * s, -0.25 + sw * 2, -0.37)], [0.05, 0.085, 0.062], red, n=14, s=4, flat=(0.7, 1), side=(1, 0, 0)); c = v3(0.165 * s, -0.205, 0.085); o = unit((0.75 * s, -1, 0.15))
        if p == 0: Bt.eye(c, 0.105, out=o, look=(0.35, -1, -0.10), lid=0.42, lidc='#f0a428', shine=1.4, line=1.4)
        else: Bt.lash(c + o * 0.045, 0.105, out=o, kind='shut' if full else 'happy', thick=1.45)
    if not tip: Bd.bill((0, -0.27, -0.01), (0, -1, -0.04), 0.30, 0.115, '#ffae22', flat=(0.9, 0.9)); return
    bk = gloss('#ffae22', rough=0.35, coat=0.3)          # "Kukuryku!"
    for q, l, w in ((0.50, 0.50, 0.140), (-0.52, 0.42, 0.118)): d = v3(0, -cos(q), sin(q)); b = v3(0, -0.24, 0.045 if q > 0 else -0.085); tube([b, b + d * l * 0.55 + v3(0, 0, 0.02 if q > 0 else 0), b + d * l + v3(0, 0, -0.03 if q > 0 else 0.02)], [w, w * 0.74, w * 0.12], bk, n=16, s=5, flat=(1, 0.55), side=(1, 0, 0))
    ball((0, -0.29, -0.02), (0.105, 0.125, 0.125), clay('#8a1f33', rough=0.4, sss=0), n=18, m=12); tube([(0, -0.32, -0.07), (0, -0.48, -0.10), (0, -0.58, -0.08)], [0.06, 0.065, 0.035], clay('#ff7f8e', rough=0.35), n=12, s=4, flat=(1, 0.5), side=(1, 0, 0))


def rosette():
    """A bench whose +Z looks out of the chest."""
    bl, wh = felt('#2f7be8', scale=0.8), felt('#fff6e6', scale=0.8)
    for t in (-1, 1): sheet(lambda u, v: v3(t * 0.09 + t * 0.10 * v + (u - 0.5) * 0.15, -0.14 - 0.36 * v + 0.06 * abs(2 * u - 1) * v, -0.02 + 0.03 * v), 7, 6, bl, thick=0.02)
    for r0, r1, z, m, n in ((0.10, 0.27, 0.02, bl, 14), (0.06, 0.18, 0.05, wh, 11)): sheet(lambda u, v: v3(cos(u * TAU) * lerp(r0, r1, v), sin(u * TAU) * lerp(r0, r1, v), z + 0.022 * sin(u * TAU * n) * (0.3 + 0.7 * v)), 140, 4, m, thick=0.015, closed=True)
    ball((0, 0, 0.07), (0.115, 0.115, 0.045), gloss('#ffc62e', rough=0.16, coat=0.9), n=26, m=14); slab([(-0.045, 0.02), (0.0, 0.065), (0.025, 0.065), (0.025, -0.065), (-0.012, -0.065), (-0.012, 0.02), (-0.03, 0.0)], 0.02, clay('#a8641a', sss=0), bev=0.0) and None


# ---------- the board under the quiet hours ----------

def merry(word, high, cols, gap=0.13, wonk=0.10, seed=1, jump=0.05):
    """Letters painted by somebody who was singing at the time: each its own colour, none of them straight. The middle of the word is the origin; says how long it became."""
    r_ = random.Random(seed); k = np.ptp(Wl.glyph('H', 1.0, 0.0, 0.0)[0][:, 2]); W_ = [np.ptp(Wl.glyph(c, high / k, 0.0, 0.0)[0][:, 0]) for c in word]; x = -(sum(W_) + gap * high * (len(word) - 1)) / 2; L_ = -2 * x
    for i, (c, w) in enumerate(zip(word, W_)):
        with at((x + w / 2, 0, r_.uniform(-1, 1) * jump * high + jump * high * (1 if i % 2 else -1) * 0.8), (0, r_.uniform(-1, 1) * wonk, 0)):
            m = gloss(cols[i % len(cols)], rough=0.35, coat=0.3); Wl.lettering('L' if c == 'Ł' else c, high, m, depth=0.035, bev=0.014)
            if c == 'Ł': slab([(-w / 2 - 0.11 * high, -0.16 * high), (-w / 2 + 0.36 * high, 0.10 * high), (-w / 2 + 0.36 * high, 0.24 * high), (-w / 2 - 0.11 * high, -0.02 * high)], 0.05, m, bev=0.012, y=-0.022)
        x += w + gap * high
    return L_


def loud(lines):
    """Hung up on string under the enamel one, by the children: the same width, the same hooks, the other opinion. The origin is the middle of its upper edge."""
    fresh(); rnd = random.Random(8); w, h = 5.4, 3.30 / CT; COL = ('#e8322e', '#1f78d8', '#1f9f5a', '#ee6f10', '#8a45c8')
    with at((0, 0, -h / 2)):
        for i, (c, o, a) in enumerate((('#ffe27a', 0.03, 0.010), ('#fff0c0', -0.05, -0.008), ('#ffdc6a', 0.04, 0.006))):          # three planks
            z = h / 2 - (i + 0.5) * h / 3; e = lambda s: [(s * (w / 2 + o * s) + 0.03 * sin(q * 9 + i * 2 + s), z + (q - 0.5) * (h / 3 - 0.03)) for q in np.linspace(0, 1, 7)]; O = e(1) + [(x, z + (h / 3 - 0.03) / 2 + 0.012 * sin(x * 3 + i)) for x in np.linspace(2.3, -2.3, 9)] + e(-1)[::-1] + [(x, z - (h / 3 - 0.03) / 2 + 0.012 * sin(x * 3 + i * 2)) for x in np.linspace(-2.3, 2.3, 9)]
            with at((0, 0, z), (0, a, 0)), at((0, 0, -z)): slab(O, 0.16, Wl.oldpaint(c, '#a8683a', 0, wear=0.16, rough=0.55, dirt=0.10, coat=0.1), bev=0.03, y=-0.02 - 0.012 * (i % 2))
            for s in (-1, 1): ball((s * 2.50, -0.055, z + 0.20), (0.05, 0.03, 0.05), iron('#77839c'), n=12, m=8)
        F = -0.075
        # the sun has not kept to the board
        with at((1.74, F - 0.16, 0.56), (0, 0.10, 0)):
            for i in range(14): a = (i + 0.5) / 14 * TAU; r1 = (1.12, 0.96)[i % 2]; slab([(cos(a + q) * k_, sin(a + q) * k_) for q, k_ in ((-0.19, 0.66), (0.0, r1), (0.19, 0.66))], 0.06, gloss(('#ff8a1c', '#ffb21e')[i % 2], rough=0.35), bev=0.02, y=0.0)
            ball((0, 0.0, 0), (0.70, 0.13, 0.70), gloss('#ffd02a', rough=0.30, coat=0.4), n=44, m=26); ik = dark('#5a2a20')
            for s in (-1, 1): tube([(0.27 * s + q * 0.12, -0.135, 0.17 + 0.09 * (1 - q * q)) for q in np.linspace(-1, 1, 7)], [0.025, 0.040, 0.025], ik, n=8, s=2); ball((0.45 * s, -0.105, -0.06), (0.105, 0.025, 0.075), clay('#ff6a50', sss=0), n=16, m=10)
            sheet(lambda u, v: v3((2 * u - 1) * 0.31, -0.142 - 0.004 * v, 0.0 - 0.02 * (1 - (2 * u - 1) ** 2) - 0.36 * v * sqrt(max(0, 1 - (2 * u - 1) ** 2))), 24, 7, clay('#8a1f30', sss=0), thick=0.01); ball((0, -0.150, -0.285), (0.15, 0.02, 0.075), clay('#ff8a94', sss=0), n=16, m=10); slab([(-0.24, -0.02), (0.24, -0.02), (0.20, -0.095), (-0.20, -0.095)], 0.012, clay('#ffffff', sss=0), bev=0.0, y=-0.160)
        # what it says
        a, b = lines
        for q, z, sd in ((a, 0.98, 3), (b, 0.10, 5)):
            hi = 0.66; k = np.ptp(Wl.glyph('H', 1.0, 0.0, 0.0)[0][:, 2]); L_ = sum(np.ptp(Wl.glyph(c, hi / k, 0.0, 0.0)[0][:, 0]) for c in q) + 0.13 * hi * (len(q) - 1); f_ = min(1.0, 3.10 / L_)
            with at((-2.36 + L_ * f_ / 2, F, z), (0, -0.02, 0)): merry(q, hi * f_, COL if q == a else COL[2:] + COL[:2], seed=sd)
        with at((-0.98, F, -0.98), (0, -0.015, 0)): merry('7–22', 0.86, ('#e8322e', '#e8322e', '#1f78d8', '#1f78d8'), gap=0.12, wonk=0.07, seed=2, jump=0.03)
        with at((1.60, F, -0.98)): drumlet()
        for x, z, k, c in ((0.62, -0.72, 0.30, '#8a45c8'), (2.42, -0.42, 0.24, '#1f9f5a')): note((x, F, z), k, c)
        # string through two holes, with knots
        ro = yarn('#e8c08a')
        for s in (-1, 1):
            x, z = 2.05 * s, h / 2 - 0.22; ball((x, F + 0.02, z), (0.085, 0.03, 0.085), dark('#6a4028'), n=14, m=8); tube([(x, 0.0, z), (x, F - 0.06, z + 0.02), (x + 0.01, F - 0.02, h / 2 + 0.06), (x, 0, h / 2 + 0.28), (x, 0, h / 2 + 0.51)], 0.045, ro, n=9, s=5); ball((x, F - 0.05, z), 0.085, ro, n=14, m=10); [tube([(x, F - 0.06, z), (x + q * 0.09, F - 0.10, z - 0.08), (x + q * 0.12, F - 0.09, z - 0.16)], [0.035, 0.03], ro, n=7, s=3) for q in (-1, 1)]
    return {'hook-l': pic((-2.05, 0, 0.51)), 'hook-r': pic((2.05, 0, 0.51))}


def note(p, k, hex):
    m = gloss(hex, rough=0.35, coat=0.3)
    with at(p, (0, 0.14, 0), k): ball((-0.30, -0.02, -0.62), (0.32, 0.07, 0.24), m, n=18, m=10, rot=(0, -0.3, 0)); ball((0.62, -0.02, -0.50), (0.32, 0.07, 0.24), m, n=18, m=10, rot=(0, -0.3, 0)); tube([(-0.03, -0.03, -0.58), (-0.03, -0.03, 0.72)], 0.075, m, n=8, s=1); tube([(0.89, -0.03, -0.46), (0.89, -0.03, 0.84)], 0.075, m, n=8, s=1); tube([(-0.03, -0.03, 0.70), (0.89, -0.03, 0.82)], 0.15, m, n=8, s=1)


def drumlet():
    """A toy drum, nailed on. It used to be somebody's."""
    r_, h = 0.46, 0.30; rd, wh = gloss('#ea3a34', rough=0.3, coat=0.4), clay('#fff8ea', rough=0.6, sss=0)
    with at((0, -0.02, 0), (0, 0, 0)):
        W2 = [(cos(a) * r_, sin(a) * r_ * 0.30) for a in np.linspace(PI, TAU, 18)]; slab([(x, z - h) for x, z in W2] + [(x, z + h * 0.72) for x, z in W2[::-1]], 0.10, rd, bev=0.02, y=-0.10); top = [(cos(a) * r_, sin(a) * r_ * 0.30 + h * 0.72) for a in np.linspace(0, TAU, 36, endpoint=False)]; slab(top, 0.03, wh, bev=0.008, y=-0.115); ring([(x, -0.12, z) for x, z in top], 0.035, gloss('#ffc62e', rough=0.2), n=8, s=1); tube([(x, -0.115, z - h) for x, z in W2], 0.035, gloss('#ffc62e', rough=0.2), n=8, s=1)
        for i in range(5): x0, x1 = [lerp(-0.40, 0.40, (i + q) / 5) for q in (0, 1)]; e = lambda x: -sqrt(max(0, 1 - (x / r_) ** 2)) * r_ * 0.30; m_ = (x0 + x1) / 2; tube([(x0, -0.118, e(x0) + h * 0.66), (m_, -0.118, e(m_) - h * 0.92), (x1, -0.118, e(x1) + h * 0.66)], 0.016, wh, n=6, s=1)
        for a, b in (((-0.62, 0.62), (0.05, 0.26)), ((0.66, 0.66), (0.16, 0.20))): tube([(a[0], -0.20, a[1]), (b[0], -0.17, b[1])], 0.035, wood('#e8b070'), n=9, s=1); ball((b[0], -0.17, b[1]), 0.065, wood('#e8b070'), n=14, m=10)



# ---------- the giant snowball ----------

RB = 4.6          # 92 across; what is stuck in it stands out up to 13 more


def layers(u):
    """Directions -> where in its layer a point is (0..1) and how much of a layer there is. It has been rolled: one long blanket, wound round and round."""
    a = np.arctan2(u[:, 2], u[:, 0]); q = np.arccos(np.clip(-u[:, 1], -1, 1)) / PI; e = 0.060 * np.sin(a * 3 + 1) + 0.035 * np.sin(a * 7 + 2) + 0.018 * np.sin(a * 13 + 4) + 0.010 * np.sin(a * 29); return (q * 4.6 - a / TAU + e) % 1, np.clip(q * 7 - 0.2, 0, 1) * np.clip((0.90 - q) * 6, 0, 1)


def crust(V):
    """Lumpy, and one sees the torn edge of every layer."""
    V = St.swell(St.swell(St.swell(V, 21, 0.030, 1.7), 33, 0.016, 4.5), 5, 0.006, 13); f, k = layers(V / np.linalg.norm(V, axis=1)[:, None]); w = np.clip(f / 0.16, 0, 1); return V * (1 + k * (0.050 * w * w * (3 - 2 * w) - 0.030 + 0.014 * f))[:, None]


@cached
def packed(even=0.64):
    """Snow for something that is turned round: no lit side, blue in every hollow and towards the rim. Takes its colour from the mesh."""
    n = Nodes('packed'); L = n.loc(); a, b = n.noise(L, 1.3, 3, 0.55), n.noise(L, 9, 5, 0.7); nb = n.bump(b, 0.07, 0.60, n.bump(a, 0.25, 0.45)); f = n.add('LayerWeight', {'Blend': 0.5, 'Normal': nb}).outputs['Facing']; ao = n.add('AmbientOcclusion', {'Distance': 0.75}, samples=12).outputs[1]
    c = n.blend(1.0, n.add('Attribute', attribute_name='Col').outputs['Color'], n.ramp(ao, [(0.22, '#93a8e4'), (0.50, '#d6e1fb'), (0.76, '#ffffff')]), 'MULTIPLY'); c = n.blend(0.5, c, n.ramp(b, [(0.30, '#c8d6f4'), (0.56, '#ffffff')]), 'MULTIPLY')
    n.set(color=n.blend(1.0, c, (0.74, 0.74, 0.74, 1), 'MULTIPLY'), rough=0.65, spec=0.2, sss=0.15, sssr=(0.35, 0.55, 1.0), ssss=0.3, normal=nb, glowc=n.blend(1.0, c, n.ramp(f, [(0.0, '#ffffff'), (0.40, '#f8faff'), (0.74, '#bccaf4'), (1.0, '#8094da')]), 'MULTIPLY'), glow=even); return n.m


def hatted():
    """Somebody's hat: a green one with a feather. It stands on z = 0."""
    f = felt('#3d9a72', scale=0.7); lathe([(0, 0.02), (0.72, 0.0), (1.04, 0.06), (1.20, 0.20), (1.17, 0.24), (1.00, 0.13), (0.76, 0.10), (0.73, 0.22), (0.68, 0.70), (0.60, 1.00), (0.44, 1.12), (0.20, 1.03), (0, 1.00)], f, n=52, s=3, wave=lambda a, z: 0.03 * np.sin(a * 2 + 1) * min(1, z * 2 + 0.4)); lathe([(0.755, 0.14), (0.775, 0.17), (0.760, 0.38), (0.735, 0.42)], felt('#ffcf4a', scale=0.8), n=48, s=2)
    p = v3(0.62, -0.46, 0.30); Bt.flakes([p, p + v3(0.02, -0.06, 0)], [v3(0.6, -0.8, 0.1)] * 2, [v3(-0.35, -0.05, 1), v3(-0.75, 0.0, 0.9)], [1.25, 0.95], [0.15, 0.13], ['#ff6a52', '#fff3dc'], lift=0.10, cup=0.12, thick=0.03)


def snowball():
    """The giant one. It has kept what it met on the way. The game rolls it: origin in the middle, no top and no lit side."""
    fresh(even=True); sn = packed(); rnd = random.Random(8)
    with at((0, 0, 0), Sk.FACE):
        M = at.stack[-1].copy(); L = [ball((0, 0, 0), RB * 0.985, sn, n=300, m=200, warp=crust)]
        def out(a, q): a, q = rad(a), rad(q); return v3(cos(a) * sin(q), -cos(q), sin(a) * sin(q)), a
        for i in range(34):          # lumps that have stuck to it
            d, _ = out(i * 137.5, 18 + 78 * sqrt((i + 0.5) / 34)); k = rnd.uniform(0.34, 0.80); L.append(St.chunk(d * (RB * 0.985 - k * 0.22), k, 60 + i, sn, (1.0, 0.75, 1.0), k=0.08))
        b = fuse(L, sn, voxel=0.055, smooth=2)
        def col(P):
            p = local(P, M); f, k = layers(p / np.linalg.norm(p, axis=1)[:, None]); w = (0.75 * k * np.exp(-(np.minimum(f, (1 - f) * 2.6) / 0.10) ** 2))[:, None]; return np.array(lin('#fdfeff')) * (1 - w) + np.array(lin('#a4b8ec')) * w
        dye(b, col); h = Hide(b)
        def spot(a, q, turn=0.0, sink=0.0, k=1.0):
            """A bench on the snow, +Z straight out of it, +Y away from the middle of the picture: a degrees round, q degrees away from the middle."""
            d, t = out(a, q); p = h.hit(d * RB * 1.5, -d)[0]; g = rad(turn); r_, s_ = v3(cos(t), 0, sin(t)), v3(-sin(t), 0, cos(t)); return at(m=basis(p - d * sink, d, r_ * cos(g) + s_ * sin(g) + v3(0, 1e-3, 0)) @ Matrix.Scale(k, 4))
        def collar(r, n=11, seed=1, s=0.24):
            for i, t in enumerate(np.arange(n) / n * TAU): dye(St.chunk((cos(t) * r * rnd.uniform(0.92, 1.1), sin(t) * r * rnd.uniform(0.92, 1.1), rnd.uniform(-0.02, 0.10)), s * rnd.uniform(0.7, 1.2), seed * 20 + i, sn), tint('#fdfeff'))
        with spot(24, 72, 0, sink=0.30):          # a boot, sole outwards
            collar(0.86, 13, 1, 0.26)
            with at((-0.15, 0, 2.02), (PI, 0.10, 0.4), 1.95): redboot()
        with spot(212, 74, 0, sink=0.15): collar(0.56, 10, 2, 0.22); Cr_carrot((0.0, 0, -0.2), (0.25, 0.10, 1.95), 0.50)
        with spot(150, 74, 0, sink=0.2):          # a twig
            w = wood('#8a5a44', rough=0.8, coat=0); collar(0.30, 8, 3, 0.18); tube([(0, 0, -0.2), (0.06, 0, 0.60), (-0.10, -0.02, 1.15), (0.08, 0, 1.75)], [0.20, 0.17, 0.125, 0.065], w, n=11, s=5, wob=0.05); tube([(0.02, 0, 0.62), (0.45, -0.03, 1.02), (0.56, 0, 1.45)], [0.125, 0.09, 0.05], w, n=9, s=4, wob=0.05); tube([(-0.08, 0, 1.02), (-0.46, 0.02, 1.32)], [0.095, 0.05], w, n=8, s=3)
            leaf_((0.70, -0.06, 1.66), (0.35, 0, 1), (0.1, -1, 0), 0.62, '#e8923a')
        with spot(276, 62, -8, sink=0.15): collar(0.62, 11, 4, 0.22); at_mitten(1.85)
        with spot(88, 46, 0, sink=-0.14), at((0, 0, 0), (0.0, 0.10, 0.6), 1.42): hatted()
        # the end of a long scarf comes out of the snow and lies down on it
        P = []
        for a, q, up in ((176, 26, -0.25), (190, 33, 0.10), (204, 37, 0.12), (220, 38, 0.11), (236, 36, 0.12), (250, 31, 0.13)): d, _ = out(a, q); P.append(h.hit(d * RB * 1.5, -d)[0] * (1 + up / RB))
        P = spline(P, 8); N = P / np.linalg.norm(P, axis=1)[:, None]; T = np.gradient(P, axis=0); d = unit(T[-1]); k = knitted('#f0503e', '#fff3da', n1=22, n2=5.6, stripe=0.62, dark=0.45); a = np.arange(24) / 24 * TAU
        loft([p + np.outer(np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.7 * lerp(0.34, 0.47, min(1, i / 12)), unit(np.cross(t, m))) + np.outer(np.sin(a) * 0.11, m) for i, (p, m, t) in enumerate(zip(P, N, T))], k, vs=np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); Bt.fringe(P[-1] - d * 0.03, 0.80, d - N[-1] * 0.05, ('#f0503e', '#fff3da'), n=7, l=0.42, r=0.055, side=np.cross(d, N[-1]))
        # leaves, pebbles, a teaspoon, and the footprints of a small bird who was on it before it began to roll
        for a, q, hx_, t, k in ((328, 34, '#e8923a', 2.2, 0.95), (352, 74, '#c8603a', 4.0, 0.8), (118, 66, '#e2703a', 1.1, 0.85), (52, 76, '#e0a03c', 0.2, 0.7), (300, 78, '#d9ac3c', 0.9, 0.7), (240, 72, '#c8603a', 5.0, 0.7)):
            with spot(a, q): leaf_((0, 0, 0.05), (sin(t), cos(t), 0), (0, 0, 1), k, hx_)
        for a, q, k in ((128, 34, 0.17), (304, 48, 0.22), (190, 62, 0.19), (338, 58, 0.20), (258, 84, 0.2), (60, 48, 0.17), (12, 38, 0.15), (172, 82, 0.2)):
            with spot(a, q): ball((0, 0, 0.02), (k * 1.2, k, k * 0.8), clay('#8f84a4', rough=0.7, sss=0), n=14, m=10)
        with spot(8, 50, 50, k=1.15): sv = gold(); tube([(0, -0.55, 0.10), (0, 0.05, 0.14), (0, 0.62, 0.20), (0, 0.78, 0.21)], [0.065, 0.06, 0.10, 0.115], sv, n=10, s=4, flat=(1, 0.5), side=(1, 0, 0)); ball((0, -0.80, 0.10), (0.27, 0.36, 0.09), sv, n=22, m=12); ball((0, -0.80, 0.155), (0.20, 0.28, 0.055), Wl.brass('#d99a3c'), n=20, m=10)
        ft = clay('#8fa4e2', rough=0.9, sss=0, lumps=0.2)
        for i in range(8):
            x, z = lerp(-1.1, 1.75, i / 7), 0.55 * sin(i * 0.75) - 0.35 + (0.15 if i % 2 else -0.15); dr = unit(v3(1, 0, 0.45 * cos(i * 0.75)))
            for w in (-0.65, 0, 0.65, PI): e = v3(dr[0] * cos(w) - dr[2] * sin(w), 0, dr[0] * sin(w) + dr[2] * cos(w)); l = 0.24 if w < 3 else 0.13; h.line([v3(x, -9, z) + e * l * t for t in (0, 0.5, 1)], [0.036, 0.032, 0.018], ft, up=0.0, n=6)


def at_mitten(k):
    """Waving."""
    with at((0, 0, 0), (0, 0, 0), k): St.mitten('#3f8fe0', 1.0, 1)


def Cr_carrot(a, b, r):
    """It points away from the ball."""
    a, b = v3(*a), v3(*b); P = np.linspace(0, 1, 10); tube([lerp(a, b, t) for t in P], [r * (1 - 0.80 * t ** 1.3) for t in P], clay('#ff8a2a', rough=0.5, sss=0.1), n=22, s=3, wob=0.03); d = unit(b - a); s = unit(np.cross(d, (0.2, 1, 0.1))); u = np.cross(d, s)
    for t, w in ((0.30, 0.4), (0.48, 2.6), (0.62, 1.2), (0.78, 3.4)): c = lerp(a, b, t); q = r * (1 - 0.80 * t ** 1.3) * 1.005; tube([c + (s * cos(w + e) + u * sin(w + e)) * q for e in np.linspace(-0.6, 0.6, 5)], 0.020, clay('#c85a18', sss=0), n=6, s=2)


def leaf_(p, d, n, l, hex, seed=1):
    """A dry leaf lying on the surface with the normal n, its tip along d."""
    p, d, n = v3(*p), unit(d), unit(n); d = unit(d - n * (d @ n)); s = np.cross(n, d); w = lambda v: 0.36 * l * sin(PI * min(1, v * 0.98 + 0.02) ** 0.8) ** 0.75 * (1 + 0.10 * sin(v * 26)); f = lambda u, v: p + d * l * (v - 0.5) * 1.25 + s * (2 * u - 1) * w(v) + n * (0.05 * l + 0.16 * l * (2 * v - 1) ** 2 + 0.22 * l * abs(2 * u - 1) ** 1.5 * w(v) / (0.36 * l))
    sheet(f, 13, 15, felt(hex, scale=1.2), thick=0.035 * max(1, l)); tube([f(0.5, v) + n * 0.02 for v in np.linspace(0.0, 0.92, 7)] , [0.035 * l, 0.012 * l], felt('#9a5a2c'), n=6, s=2); tube([p - d * l * 0.62 + n * 0.21 * l, p - d * l * 0.85 + n * 0.30 * l], 0.032 * l, felt('#9a5a2c'), n=6, s=2)


def redboot():
    """A child's rubber boot with white dots, the sole at z = 0, the toe along +X."""
    m = gloss('#ff4458', rough=0.14, coat=1.0); so = gloss('#fff0d0', rough=0.45); b = fuse([tube([(0, 0, 0.30), (0, 0, 0.70), (0.0, 0, 1.30)], [0.335, 0.33, 0.37], m, n=36, s=5, flat=(1, 0.92), side=(1, 0, 0), caps=(1, 0.05)), ball((0.04, 0, 0.30), (0.40, 0.33, 0.27), m, n=32, m=22), ball((0.48, 0, 0.27), (0.38, 0.325, 0.24), m, n=32, m=22), ball((0.28, 0, 0.36), (0.38, 0.28, 0.26), m, n=30, m=20)], m, voxel=0.04, smooth=7); h = Hide(b)
    loft([[v3(lerp(-0.37, 0.88, (cos(t) + 1) / 2), sin(t) * (0.345 + 0.025 * cos(t)), z) * v3(1, k, 1) for t in np.linspace(0, TAU, 48, endpoint=False)] for z, k in ((-0.02, 0.94), (0.0, 1.0), (0.13, 1.0), (0.155, 0.95))], so)
    for x in np.linspace(-0.22, 0.74, 7): box((x, 0, -0.03), (0.07, 0.50 * (1 - 0.35 * abs(x - 0.3)), 0.07), gloss('#e9d2a4', rough=0.5), bev=0.02)
    for s in (-1, 1):
        for x, z, k in ((-0.16, 0.92, 1), (0.14, 0.98, 1), (-0.02, 0.70, 1), (-0.22, 0.50, 0.9), (0.22, 0.70, 0.9), (0.18, 0.44, 1), (0.50, 0.38, 1), (0.74, 0.30, 0.8), (0.34, 0.24, 0.8), (-0.06, 0.28, 0.9), (0.0, 1.16, 1)): h.patch((x, 0.5 * s, z), lambda a, k=k: (0.075 * k * sin(a), 0.075 * k * cos(a)), gloss('#fffaf0', rough=0.2), d=(0, -s, 0), up=0.004, thick=0.012, n=18, m=4)


VAN, PLOUGH = (-80, -122, 79, 4), (-84, -96, 88, 6)
SB, TRAM = (-47, -47, 47, 47), (-182, -130, 178, 5)
SPRITES = {**{f'sun-{k}': dict(box=SB, ppu=6, make=(lambda a=a: sun(**a) and None)) for k, a in SUNS.items()}, 'sun-sneeze': dict(box=SB, ppu=6, make=sneeze), 'sun-sleep': dict(box=SB, ppu=6, make=sleeping),
           'sun-rays': dict(box=(-69, -69, 69, 69), ppu=6, make=rays),
           'tram-front': dict(box=TRAM, ppu=4, make=tramfront), 'tram-back': dict(box=TRAM, ppu=4, make=tramback),
           'bigball': dict(box=(-66, -66, 66, 66), ppu=5, make=snowball),
           'van-0': dict(box=VAN, ppu=6, make=lambda: back(1.55, van, 0)), 'van-1': dict(box=VAN, ppu=6, make=lambda: back(1.55, van, 1)),
           'plough-0': dict(box=PLOUGH, ppu=6, make=lambda: back(1.75, plough, 0, x=-0.3)), 'plough-1': dict(box=PLOUGH, ppu=6, make=lambda: back(1.75, plough, 1, x=-0.3))}
DUCK, DUCKL = (-15, -28, 19, 3), (-10, -17, 8, 2)
SPRITES.update({**{f'duck-walk-{i}': dict(box=DUCK, ppu=12, stride=round(20 * DKR / DKD * DKK * sin(FT), 1), make=(lambda i=i: duck(i / 4))) for i in range(4)},
                **{f'duckling-walk-{i}': dict(box=DUCKL, ppu=14, stride=round(20 * DLR / DLD * DLK * sin(FT), 1), make=(lambda i=i: duckling(i / 4))) for i in range(4)}, 'duckling-slip': dict(box=DUCKL, ppu=14, make=lambda: duckling(slip=True)),
                'ice': dict(box=(-49, -12, 49, 10), make=lambda: back(0.0, ice, x=-0.13)), 'ramp': dict(box=(-6, -43, 82, 6), make=ramp), 'goal': dict(box=(-64, -67, 63, 4), ppu=6, make=goal)})
SPRITES.update({**{f'cloudsheep-{i}': dict(box=(-41, -27, 41, 26), make=(lambda i=i: back(0.0, cloudsheep, i, x=0.17))) for i in range(2)}, **{f'rooster-{i}': dict(box=(-28, -41, 14, 3), ppu=10, make=(lambda i=i: cockerel(i))) for i in range(3)},
                **{f'sign-day-{k}': dict(box=(-30, -7, 30, 35), make=(lambda L=L: loud(L))) for k, L in (('pl', ('GŁOŚNE', 'GODZINY')), ('en', ('LOUD', 'HOURS')))}})
