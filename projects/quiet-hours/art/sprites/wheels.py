"""The morning after: the dog who takes himself for a walk, the biggest drum in the world, and how to get to work without getting up."""
import sys
from _beasts import *
from mathutils.bvhtree import BVHTree
sys.path.append(os.path.join(HERE, 'rooms'))
import _g_bits as G


def snug(o):
    """The answer lays a point of this bench on the surface of o, `up` above it."""
    me = o.data; me.calc_loop_triangles(); T = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles]); M = at.stack[-1].copy(); inv = M.inverted(); k = abs(M.determinant()) ** (1 / 3)
    def f(p, up=0.0): q, n, i, d = T.find_nearest(Vector([float(x) for x in here(p)])); return np.array(inv @ (q + n * up * k))
    return f


def ahead(o):
    """The answer finds the point of o that one sees at (x, z) from the front."""
    me = o.data; me.calc_loop_triangles(); T = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles])
    def f(x, z, up=0.0): q, n, i, d = T.ray_cast(Vector((x, -9, z)), Vector((0, 1, 0))); return np.array(q) + v3(0, -up, 0)
    return f


# ---------- the dog of flat 1E. He has opinions about the trumpet, and his own leash ----------

TAN, BARK, MILK, HONEY = '#de9a58', '#8f5232', '#fff6e8', '#f1c48c'
RED = '#ea4432'
DK = 1.00             # everything a little bigger
DTURN = rad(57)       # how far his face is turned from us


def doghead(c, rot, mouth='shut', eyes='open', lid=0.14, look=(0, -1, 0.05), ears='down', brow=0.0, lift=0.0, k=1.0, flap=0.0, sway=0.0, fuzz=1.0, tongue=0.0):
    """His head at c, in units of his skull, nose along -Y. Returns places on the outer bench."""
    home = G.homeward(); jaw = {'shut': 0.0, 'leash': 0.05, 'pant': 0.62, 'woof': 0.86, 'ball': 0.60}[mouth]; J = np.array(Euler((jaw, 0, 0)).to_matrix()); hinge = v3(0, -0.50, -0.40); lips = [[(0.24 * s, -1.05, -0.34), (0.24 * s + 0.38 * sway, -1.08, -0.44 + up * 0.4), (0.24 * s + 0.74 * sway, -1.00, -0.40 + up)] for s, up in ((sway, 0.34), (-sway, 0.02))] if sway else []

    def coat(V, N):
        q = Coat(V, TAN); q.egg((0, -1.20, -0.24), (0.76, 0.74, 0.50), MILK, 0.16); q.egg(hinge + J @ v3(0, -0.55, -0.10), (0.60, 0.80, 0.34), MILK, 0.16)
        q.rope([(0, -0.95, -0.05), (0, -0.91, 0.34), (0, -0.72, 0.68), (0, -0.36, 0.95), (0, 0.0, 1.0)], [0.27, 0.21, 0.17, 0.10, 0.02], MILK, 0.06)
        for P in lips: q.rope(P, 0.36, MILK, 0.06)
        for s in (-1, 1): q.egg((0.41 * s, -0.78, 0.38), (0.34, 0.40, 0.33), HONEY, 0.35); q.egg((0.74 * s, -0.66, -0.20), (0.22, 0.35, 0.18), '#ff9a80', 0.7, 0.55)
        return q
    with at(c, rot, k):
        with press(coat, voxel=0.050, smooth=4, lint=(9000, 0.050 * fuzz), comb=(0, 0.6, -0.1), r=0.0075) as p:
            ball((0, 0.05, 0.10), (0.98, 0.95, 0.88), None, n=44, m=30)
            for s in (-1, 1): ball((0.48 * s, -0.42, -0.24), (0.50, 0.50, 0.46), None, n=26, m=18); ball((0.25 * s + 0.20 * sway, -1.20, -0.30 - 0.12 * sway * s), (0.33 + 0.05 * abs(sway), 0.40, 0.28), None, n=26, m=18)
            ball((0, -0.98, -0.18), (0.54, 0.64, 0.40), None, n=32, m=22)
            for P in lips: tube(P, [0.24, 0.26, 0.21], None, n=18, s=5, flat=(1, 0.55), side=(0, 1, 0.1))
            with at(hinge, (jaw, 0, 0)): ball((0, -0.44, -0.09), (0.36, 0.58, 0.18), None, n=26, m=16)
        on_ = snug(p.o); nose = gloss('#241620', rough=0.12, coat=1.0)
        ball((0, -1.57, 0.0), (0.27, 0.19, 0.20), nose, n=28, m=18); ball((-0.09, -1.725, 0.085), (0.055, 0.03, 0.035), glint(), n=8, m=6)
        for s in (-1, 1):
            for i in range(3): ball(on_((0.36 * s + 0.10 * s * (i % 2), -1.48 + 0.10 * (i % 2), -0.18 - 0.085 * i)), 0.027, felt('#c99f7c'), n=8, m=6)
        tube([on_((0, -1.60, z), 0.004) for z in (-0.14, -0.26, -0.40)], 0.022, ink(), n=6, s=2)
        if jaw < 0.2:
            for s in (-1, 1): tube([on_(q, 0.004) for q in ((0.01 * s, -1.60, -0.42), (0.18 * s, -1.52, -0.55), (0.42 * s, -1.30, -0.54), (0.60 * s, -1.00, -0.40), (0.72 * s, -0.84, -0.18))], [0.024, 0.032, 0.034, 0.032, 0.012], ink(), n=7, s=4)
        else:
            dk, pk = clay('#7d2234', rough=0.42, sss=0), clay('#ff7f8e', rough=0.32)
            ball((0, -0.80, -0.47), (0.36, 0.56, 0.17), dk, n=26, m=14)
            with at(hinge, (jaw, 0, 0)):
                ball((0, -0.44, 0.03), (0.29, 0.49, 0.10), dk, n=24, m=12)
                if mouth in ('pant', 'woof'): f = tongue; tube([(0, -0.08, 0.08), (0, -0.55, 0.15)] + ([(0.03, -0.96, 0.12)] if mouth == 'woof' else [(0.03, -0.96, 0.12), (0.06 + 0.10 * f, -1.22, -0.06), (0.10 + 0.34 * f, -1.32 + 0.06 * abs(f), -0.42 + 0.22 * abs(f))] if f >= 0 else [(-0.06, -0.92, 0.17), (-0.40, -1.08, 0.12), (-0.80, -0.78, 0.10), (-1.12, -0.22, 0.14 + 0.5 * (f + 0.7)), (-1.26, 0.22, 0.10 + 1.1 * (f + 0.7))]), [0.16, 0.23, 0.21] if mouth == 'woof' else [0.16, 0.23, 0.21, 0.22, 0.17] if f >= 0 else [0.16, 0.22, 0.20, 0.19, 0.20, 0.23, 0.17], pk, n=18, s=5, flat=(1, 0.34), side=(1, 0, 0) if mouth == 'woof' or f >= 0 else (0.55, -0.55, 0.62))
            if mouth == 'ball':
                with at((0, -1.10, -0.66), (0.4, 0.5, 0)): ball((0, 0, 0), 0.50, gloss('#f0402e', rough=0.24, coat=0.5), n=40, m=28); hoop(0.500, 0.022, gloss('#fff3df', rough=0.3), m=44, n=6)
        for s in (-1, 1):
            c = v3(0.41 * s, -0.75, 0.33)
            if eyes == 'squeeze':
                ball(c, 0.27, felt(TAN, scale=0.8), n=24, m=16); o_ = unit((0.32 * s, -1, 0.10)); sd = unit(np.cross((0, 0, 1), o_)); tube([c + 0.285 * unit(o_ + sd * a + v3(0, 0, b)) for a, b in ((0.72 * s, 0.42), (0.10 * s, 0.12), (-0.42 * s, -0.02), (0.10 * s, -0.16), (0.72 * s, -0.44))], [0.026, 0.044, 0.046, 0.044, 0.026], ink(), n=8, s=3)
            else: eye(c, 0.285, out=(0.32 * s, -1, 0.22), look=look, kind=eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1], lid=lid, lidc=HONEY, pupil=0.62, shine=1.15)
            tube([on_(q, 0.03) for q in ((0.21 * s, -0.86, 0.72 - 0.08 * brow + lift), (0.42 * s, -0.80, 0.78 + lift), (0.64 * s, -0.66, 0.70 + 0.08 * brow + lift))], [0.05, 0.09, 0.045], felt(BARK, scale=0.8), n=10, s=4)
        f = flap; br = felt(BARK, scale=0.8, fuzz=1.3)
        E = {'down': lambda s: ([(0.62 * s, 0.10, 0.72), (1.04 * s, 0.12, 0.52), (1.20 * s + 0.16 * f * s, 0.14 + 0.10 * f, -0.18 + 0.10 * abs(f)), (1.12 * s + 0.36 * f * s, 0.12 + 0.26 * f, -0.88 + 0.26 * abs(f))], (0.45, -0.9, 0)),
             'perk': lambda s: ([(0.62 * s, 0.0, 0.76), (1.12 * s, -0.05, 0.90), (1.48 * s, -0.18, 0.34), (1.46 * s, -0.28, -0.40)], (0.75 * s, -0.65, 0)),
             'back': lambda s: ([(0.62 * s, 0.10, 0.72), (0.98 * s, 0.46, 0.80 + 0.16 * f), (1.14 * s, 1.02, 0.72 + 0.42 * f), (1.16 * s, 1.62, 0.44 + 0.70 * f)], (0.6 * s, 0.1, 0.8)),
             'drop': lambda s: ([(0.62 * s, 0.06, 0.70), (0.98 * s, -0.10, 0.46), (0.98 * s, -0.30, -0.16), (0.72 * s, -0.46, -0.62)], (0.45, -0.9, 0)),
             'fling': lambda s: ([(0.62 * s, 0.05, 0.78), (1.02 * s, 0.10 - 0.16 * s, 1.16), (1.50 * s, 0.10 - 0.40 * s, 1.34), (1.96 * s, 0.05 - 0.50 * s, 1.16)], (0.55, -0.84, 0) if s < 0 else (0.1, -0.7, 0.7)),
             'fly': lambda s: ([(0.62 * s, 0.05, 0.74), (1.14 * s, 0.02, 0.98), (1.72 * s, -0.02, 1.02 + 0.2 * f), (2.14 * s, -0.10, 0.72 + 0.4 * f)], (0.1 * s, -0.9, 0.5))}
        for s in (-1, 1): e = ears if isinstance(ears, str) else ears[0 if s < 0 else 1]; P, sd = E[e](s); tube(P, [0.24, 0.41, 0.49, 0.30], br, n=22, s=6, flat=(1, 0.25), side=sd)
        return {q: home(w) for q, w in dict(mouth=(0, -1.42, -0.47), ball=(0, -1.10, -0.66), left=(-0.62, -1.12, -0.46), right=(0.52, -1.20, -0.50), front=(0.10, -1.62, -0.47), chin=(0, -0.6, -0.7)).items()}


def dogbody(spine, feet, tail, coatmore=None, hips=(-1.06, 0.40, 1.66), shoulders=(0.68, 0.37, 1.74), legs=(0.84, 0.80), lint=(11000, 0.042), bib=None, thigh=0.52):
    """spine: (x, y, z, radius) from the rump to the neck. feet: near hind, far hind, near front, far front: (x, y, z, how far the heel is up). One skin, all of it."""
    L = []; far = mix(MILK, TAN, 0.30)
    for i, (x, y, z, h) in enumerate(feet):
        hind = i < 2; s = -1 if i % 2 == 0 else 1; r = hips if hind else shoulders; top = v3(r[0], r[1] * s, r[2]); f = v3(x, y, z); u, w = -0.10 - 0.08 * hind, 0.31; an = f + v3(u * cos(h) + w * sin(h), 0, w * cos(h) - u * sin(h)); kn, an = bend(top, an, legs[0] if hind else legs[1], legs[0] if hind else legs[1], (1, 0, 0.15) if hind else (-1, 0, 0.0)); L.append((top, kn, an, f, h, hind))

    def coat(V, N):
        q = Coat(V, TAN); S = np.asarray(spine, float); a, b = S[1], S[2]
        if bib: q.egg(*bib, MILK, 0.10)
        else: q.lay((np.interp(V[:, 0], [S[0][0], S[1][0], S[2][0], S[2][0] + 0.75], [S[0][2] - S[0][3] * 0.45, S[1][2] - S[1][3] * 0.42, S[2][2] - S[2][3] * 0.10, S[2][2] + 0.95]) - V[:, 2]) / 0.10 + 0.5, MILK)
        for i, (top, kn, an, f, h, hind) in enumerate(L):
            m = far if i % 2 else MILK
            if hind: q.rope([lerp(top, kn, -0.3), top, kn], [0.62, 0.60, 0.40], TAN, 0.08); q.rope([lerp(kn, an, 0.45 if not bib else 0.95), an, f], [0.34, 0.36, 0.44], m, 0.06)
            else: q.rope([lerp(top, kn, 0.55), kn, an, f], [0.36, 0.36, 0.34, 0.44], m, 0.08)
        if tail is not None: q.rope(tail[-3:], [0.0, 0.02, 0.40], MILK, 0.05); q.rope([lerp(np.asarray(tail[-2], float), np.asarray(tail[-1], float), t) for t in (0.10, 1.0)], 0.40, MILK, 0.05)
        return coatmore(q) if coatmore else q
    with press(coat, voxel=0.046, smooth=4, lint=lint, comb=(-0.6, 0, -0.35), r=0.0072) as p:
        S = np.asarray(spine, float); tube(S[:, :3], S[:, 3], None, n=34, s=6)
        for top, kn, an, f, h, hind in L:
            tube([top, kn, an], [thigh, 0.34, 0.215] if hind else [0.36, 0.27, 0.225], None, n=20, s=6); tube([an, f + v3(0.17 * sin(h), 0, 0.17 * cos(h))], [0.215, 0.20], None, n=16, s=3)
            ball(f + v3(0.05 * cos(h) + 0.10 * sin(h), 0, 0.17 + 0.05 * max(0, sin(h)) * (cos(h) > 0)), (0.37, 0.28, 0.185), None, rot=(0, h, 0), n=24, m=14)
        if tail is not None: tube(tail, [0.24, 0.20, 0.185, 0.20, 0.10] if len(tail) == 5 else [0.24, 0.19, 0.19, 0.10], None, n=18, s=6)
    on_ = snug(p.o); line = felt('#d8b18e')
    for i, (top, kn, an, f, h, hind) in enumerate(L):      # toes
        for a in (-0.95, -0.35, 0.25):
            d = v3(cos(a), sin(a), 0); c, q = cos(h), sin(h); T = lambda r, z: f + v3(0.05 * cos(h) + 0.10 * sin(h), 0, 0.17) + v3(d[0] * r * c + z * q, d[1] * r, -d[0] * r * q + z * c); tube([on_(T(0.32, 0.09)), on_(T(0.37, 0.0)), on_(T(0.34, -0.10))], [0.014, 0.022, 0.014], line, n=6, s=2)
    return on_


def dogcollar(c, z, y=(0, -1, 0), r=0.60, tag=(0.62, -0.62)):
    """Red, with a gold tag."""
    with at(m=basis(c, z, y)):
        lathe([(r * 0.86, -0.14), (r * 1.02, -0.13), (r * 1.06, 0.0), (r * 1.02, 0.13), (r * 0.86, 0.14)], felt(RED, sheen=0.7), n=44, s=3)
        for i in range(12): a = i / 12 * TAU; ball((cos(a) * r * 1.05, sin(a) * r * 1.05, 0), 0.034, gloss('#ffd45a', rough=0.2), n=8, m=6)


def strap(P, r=0.095, mat=None, **k): return tube(P, r, mat or felt(RED, sheen=0.7), n=12, flat=(1, 0.42), side=k.pop('side', (0.25, 0.1, 1)), **k)


def tag(p, d=(0.4, -1, 0), r=0.20):
    g = gloss('#ffcb3a', rough=0.16, coat=0.9)
    with at(m=basis(p, d, (0, 0, 1))): lathe([(0, -0.03), (r, -0.03), (r * 1.08, 0), (r, 0.03), (0, 0.03)], g, n=26)
    with at(m=basis(np.asarray(p, float) + unit(d) * 0.035, d, (0, 0, 1))): ball((0, -0.03, 0), (r * 0.34, r * 0.28, 0.02), gloss('#e79a22', rough=0.3), n=12, m=8); [ball((r * 0.30 * q, r * 0.32 - 0.02 * abs(q), 0), (r * 0.13, r * 0.15, 0.02), gloss('#e79a22', rough=0.3), n=8, m=6) for q in (-1, 0, 1)]


WALK = 6
WR, WD = 0.54, 0.56


def dogwalk(i):
    """Chest out, nose up, and nobody at the other end of the leash."""
    t = i / WALK; c2, s2, s1 = cos(2 * TAU * t), sin(2 * TAU * t), sin(TAU * t); b = -0.075 * c2; feet = []
    for x, y, ph, l in ((-1.10, -0.40, 0.0, 0.40), (-1.10, 0.40, 0.5, 0.40), (0.80, -0.36, 0.56, 0.62), (0.80, 0.36, 0.06, 0.62)): fx, fz, h = gait(t - ph, WR, l, WD); feet.append((x + fx, y, fz - b, h))
    with at(k=DK), at((0, 0, b)):
        w = 0.20 * s1; tail = [(-1.42, 0, 2.14), (-1.84, 0.02, 2.38), (-2.06, 0.02 - 0.3 * w, 2.84), (-2.00 + 0.2 * w, -0.5 * w, 3.34), (-1.72 + 0.5 * w, -0.8 * w, 3.72)]
        dogbody([(-1.24, 0, 1.88, 0.62), (-0.40, 0, 1.82, 0.68), (0.52, 0, 1.98, 0.80), (0.92, -0.02, 2.50, 0.60), (1.02, -0.04, 2.88, 0.52)], feet, tail)
        dogcollar((0.98, -0.03, 2.68), (0.26, -0.04, 1))
        P = doghead((1.20, -0.10, 3.46 + 0.04 * s2), (-0.17 + 0.07 * s2, 0.05 * s1, DTURN), mouth='leash', lid=0.40, look=(0.05, -1, 0.25), brow=-0.5, lift=0.06, flap=0.18 + 0.30 * cos(2 * TAU * t + 0.9))
        # the leash: from the collar up to his mouth, and what is left of it hangs out in front
        a, m, e = v3(1.06, -0.63, 2.58), P['left'], P['front']; sw = 0.16 * sin(2 * TAU * t - 0.6)
        ball(a, 0.12, gloss('#ffcb3a', rough=0.16, coat=0.9), n=14, m=10); strap([a, a + v3(0.05, -0.24, -0.50), v3(1.60 + 0.5 * sw, -1.02, 1.92), m + v3(0.18, -0.22, -0.42), m, P['mouth'], e], side=(0.3, -1, 0.2), s=7)
        q = e + v3(0.10 + 0.6 * sw, -0.03, -0.36); strap([e, lerp(e, q, 0.5) + v3(0.08, 0, 0.05), q], side=(0.3, -1, 0.2)); R = 0.30; ring([q + v3(sin(u) * R * 0.78 + 1.0 * sw * (1 - cos(u)) * R, 0.0, -R * 1.25 + cos(u) * R * 1.25) for u in np.linspace(0, TAU, 14, endpoint=False)], 0.095, felt(RED, sheen=0.7), n=12, s=3, flat=(1, 0.42), side=(0.3, -1, 0.2))
        return {'mouth': pic(P['mouth'])}


RUN = [      # rump, back, chest, neck; hips, shoulders; feet; head; ears, tongue, tail
    dict(S=((-1.02, 2.16, 0.62), (-0.28, 2.40, 0.68), (0.50, 2.20, 0.78), (0.92, 2.60, 0.60), (1.05, 2.94, 0.52)), hips=(-0.86, 0.42, 2.02), sh=(0.66, 0.37, 1.98), F=((-0.42, -0.44, 0.62, 0.1), (-0.12, 0.42, 0.72, 0.0), (0.42, -0.38, 0.66, 0.9), (0.68, 0.38, 0.80, 0.8)), hd=(1.26, 3.52), nod=0.02, f=0.50, tg=-0.85, T=((-1.18, 2.42), (-1.66, 2.62), (-2.06, 2.52), (-2.42, 2.70))),
    dict(S=((-1.22, 1.80, 0.62), (-0.42, 2.02, 0.68), (0.46, 2.36, 0.78), (0.90, 2.90, 0.60), (1.02, 3.24, 0.52)), hips=(-1.06, 0.42, 1.62), sh=(0.64, 0.37, 2.14), F=((-1.96, -0.42, 0.0, 0.85), (-1.56, 0.42, 0.0, 0.75), (1.30, -0.38, 1.10, 0.2), (1.62, 0.38, 1.34, 0.1)), hd=(1.24, 3.80), nod=-0.16, f=-0.15, tg=-0.95, T=((-1.40, 2.06), (-1.86, 2.32), (-2.22, 2.74), (-2.50, 3.12))),
    dict(S=((-1.40, 2.26, 0.60), (-0.46, 2.24, 0.65), (0.60, 2.36, 0.77), (1.06, 2.80, 0.59), (1.20, 3.12, 0.52)), hips=(-1.24, 0.42, 2.08), sh=(0.80, 0.37, 2.14), F=((-2.62, -0.42, 1.30, 2.35), (-2.36, 0.42, 1.06, 2.2), (2.12, -0.38, 1.42, -0.25), (2.30, 0.38, 1.78, -0.35)), hd=(1.42, 3.68), nod=-0.08, f=0.22, tg=-0.62, T=((-1.60, 2.50), (-2.10, 2.70), (-2.56, 2.98), (-2.92, 3.10))),
    dict(S=((-1.22, 2.44, 0.62), (-0.42, 2.26, 0.68), (0.50, 1.98, 0.80), (0.92, 2.42, 0.60), (1.05, 2.78, 0.52)), hips=(-1.06, 0.42, 2.26), sh=(0.68, 0.37, 1.76), F=((-1.72, -0.42, 1.10, 1.7), (-1.30, 0.42, 0.98, 1.4), (1.10, -0.38, 0.0, 0.0), (0.70, 0.38, 0.0, 0.35)), hd=(1.28, 3.36), nod=0.12, f=0.85, tg=-0.45, T=((-1.38, 2.72), (-1.80, 3.06), (-2.10, 3.44), (-2.16, 3.86))),
]


def dogrun(i):
    """Gathered, off, stretched, landing."""
    q = RUN[i]; y = lambda P: [(x, 0, z, *w) for x, z, *w in P]
    with at(k=DK):
        dogbody(y(q['S']), q['F'], y(q['T']), hips=q['hips'], shoulders=q['sh']); n0, n1 = v3(*y(q['S'])[3][:3]), v3(*y(q['S'])[4][:3]); dogcollar(lerp(n0, n1, 0.42), n1 - n0)
        P = doghead((q['hd'][0], -0.10, q['hd'][1]), (q['nod'], 0.0, DTURN), mouth='pant', lid=0.0, look=(-0.10, -1, 0.02), ears='back', brow=-0.3, lift=0.08, flap=q['f'], sway=0.0, tongue=q['tg'])
        return {'mouth': pic(P['mouth'])}


def dogsit():
    """Throw it. Throw it. Throw it."""
    with at((-0.10, 0, 0), (0, 0, rad(-30)), DK):
        dogbody([(-0.88, 0, 0.78, 0.76), (-0.60, 0, 1.22, 0.84), (0.04, 0, 1.98, 0.80), (0.30, 0, 2.58, 0.60), (0.36, 0, 2.92, 0.52)], ((0.56, -0.92, 0.0, 0.0), (0.44, 0.84, 0.0, 0.0), (1.12, -0.38, 1.20, 0.85), (0.80, 0.26, 0.0, 0.0)), [(-1.40, 0, 0.44), (-1.92, -0.12, 0.34), (-2.30, -0.30, 0.66), (-2.34, -0.38, 1.18)], hips=(-0.36, 0.66, 0.80), shoulders=(0.26, 0.38, 1.90), thigh=0.70, legs=(0.66, 0.80), bib=((0.62, 0, 1.62), (0.66, 0.74, 1.10)))
        dogcollar((0.33, 0, 2.74), (0.12, 0, 1))
    with at(k=DK):
        P = doghead((0.32, -0.32, 3.54), (-0.02, 0.24, rad(14)), mouth='pant', lid=0.0, look=(0.0, -1, 0.06), ears='perk', brow=-0.6, lift=0.10, tongue=0.3); return {'mouth': pic(P['mouth'])}


def dogbark():
    """Both front paws off the ground."""
    with at(k=DK):
        dogbody([(-1.12, 0, 1.60, 0.64), (-0.46, 0, 1.96, 0.70), (0.32, 0, 2.44, 0.80), (0.70, 0, 2.96, 0.60), (0.80, 0, 3.28, 0.52)], ((-1.10, -0.42, 0.0, 0.2), (-0.74, 0.42, 0.0, 0.2), (1.36, -0.40, 1.44, 0.55), (1.50, 0.38, 1.90, 0.05)), [(-1.32, 0, 1.84), (-1.80, -0.05, 2.00), (-2.16, -0.20, 2.40), (-2.16, -0.34, 2.94)], hips=(-0.98, 0.42, 1.46), shoulders=(0.48, 0.37, 2.20))
        dogcollar((0.74, 0, 3.10), (0.28, 0, 1)); P = doghead((1.02, -0.10, 3.82), (-0.34, -0.05, DTURN - 0.10), mouth='woof', lid=0.0, look=(-0.1, -1, 0.0), ears=('back', 'fly'), brow=-0.4, lift=0.12, flap=0.75); return {'mouth': pic(P['mouth'])}


def dogball():
    """Look what he has got."""
    with at(k=DK):
        dogbody([(-1.24, 0, 1.88, 0.62), (-0.40, 0, 1.82, 0.68), (0.52, 0, 1.98, 0.80), (0.92, -0.02, 2.50, 0.60), (1.02, -0.04, 2.88, 0.52)], ((-1.24, -0.42, 0.0, 0.0), (-0.86, 0.42, 0.0, 0.0), (0.74, -0.38, 0.0, 0.0), (1.10, 0.38, 0.0, 0.0)), [(-1.42, 0, 2.14), (-1.84, -0.06, 2.38), (-2.04, -0.24, 2.84), (-1.90, -0.44, 3.36), (-1.58, -0.62, 3.70)])
        dogcollar((0.98, -0.03, 2.68), (0.26, -0.04, 1))
        P = doghead((1.20, -0.10, 3.46), (-0.10, 0.06, DTURN - 0.12), mouth='ball', eyes='open', lid=0.0, look=(-0.25, -1, 0.05), ears='down', brow=-0.4, lift=0.08, flap=0.15); return {'mouth': pic(P['ball'])}


def dogshake(i):
    """The snow has to go somewhere, and so do his cheeks."""
    g = (-1, 1)[i]; rnd = random.Random(11 + i); sn = snow(0.6)
    with at(k=DK):
        dogbody([(-1.24, -0.12 * g, 1.80, 0.64), (-0.40, 0.10 * g, 1.76, 0.72), (0.52, 0.12 * g, 1.86, 0.84), (0.92, 0.0, 2.34, 0.64), (1.02, -0.04, 2.68, 0.54)], ((-1.50, -0.56, 0.0, 0.0), (-1.06, 0.54, 0.0, 0.0), (0.90, -0.54, 0.0, 0.0), (1.30, 0.52, 0.0, 0.0)), [(-1.42, 0, 2.04), (-1.86, 0.10 * g, 2.20), (-2.24, 0.30 * g, 2.40 - 0.50 * g), (-2.52, 0.42 * g, 2.50 - 1.00 * g)], lint=(14000, 0.095))
        dogcollar((0.98, -0.03, 2.50), (0.26, -0.10 * g, 1))
        P = doghead((1.10 + 0.14 * g, -0.14, 3.20), (0.10, 0.62 * g, DTURN - 0.42), eyes='squeeze', ears=('fling', 'drop') if g < 0 else ('drop', 'fling'), brow=1.2, sway=g, flap=0.6, fuzz=1.4)
        lump = lambda c, q: ball(c, (q * 1.15, q, q * 0.88), sn, n=18, m=12, rot=(rnd.random(), rnd.random(), rnd.uniform(0, 6)), warp=lambda V: V * (1 + 0.13 * np.sin(V[:, :1] * 5 + 1) * np.cos(V[:, 1:2] * 4 + V[:, 2:] * 3)))
        for j in range(7):      # off his back
            x = -1.55 + 0.33 * j; lump((x - 0.12 * g + rnd.uniform(-0.08, 0.08), -0.55 * g * rnd.random(), 2.78 + (0.18, 0.62, 0.30, 0.86, 0.36, 0.66, 0.24)[(j + 3 * i) % 7]), (0.17, 0.11, 0.21, 0.13, 0.19, 0.10, 0.15)[(j + i) % 7])
        for j in range(6): a = rad(-66 + 26 * j) + 0.30 * g; d = 1.30 + (0.10, 0.42, 0.18)[(j + i) % 3]; lump((1.10 + 0.14 * g + sin(a) * d, -0.2, 3.24 + cos(a) * d), (0.15, 0.10, 0.19, 0.12)[(j + i) % 4])
    return {'mouth': pic(P['mouth'])}


# ---------- Mr. Osgood, who has waited all night for this ----------

SKIN, GREY = '#f7b697', '#a9a499'
COAT, COAT2 = '#5fa268', '#46804f'
stripes = lambda k=2.3: cloth('#f8fafa', '#7aa6da', 'hoops', (k, 1), duty=0.36, wrinkle=1.1)


def pom(c, r, hexs, n=110, seed=6):
    """A pompom that keeps its colour: fat threads round a big heart."""
    rnd = random.Random(seed); c = v3(*c); m = G.plush(hexs); ball(c, r * 0.80, m, n=20, m=14); P = []
    for i in range(n): z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; q = sqrt(1 - z * z); d = v3(q * cos(a), q * sin(a), z); P.append([c + d * r * 0.5, c + d * r * rnd.uniform(0.92, 1.08)])
    return G.strands(P, [[r * 0.15, r * 0.115]] * n, m, n=7, s=2)


def hoop_(R, r, c, mat):
    with at(c): hoop(R, r, mat, m=30, n=10)


def slipper(an, toe, up=(0, 0, 1), k=1.04):
    G.boot(an, toe, felt('#ea5a44', sheen=0.7), k, up=up, h=0.33, r=0.26, sole=paint('#ffe6bf', rough=0.7))
    with at(m=basis(an, up, toe)), at(k=k): hoop_(0.31, 0.105, (0, -0.02, 0.33), G.plush('#fff3df')); pom((0, 0.80, 0.37), 0.23, '#fffaf0', n=80)


def pjleg(hip, an, up=(0, 0, 1), l=(1.32, 1.24), hint=(1, -0.15, 0.1)):
    hip = v3(*hip); kn, an = bend(hip, an, *l, hint); e = an + unit(up) * 0.34 + unit(kn - an) * 0.06; tube([hip, lerp(hip, kn, 0.55), kn, lerp(kn, e, 0.55), e], [0.62, 0.58, 0.50, 0.45, 0.47], stripes(), n=28, s=6, caps=(1, 0.1))
    with at(m=basis(e, unit(up) + unit(kn - an))): lathe([(0.36, -0.08), (0.48, -0.08), (0.51, 0.0), (0.48, 0.08), (0.36, 0.09)], felt('#7fabe0'), n=30, s=2)
    return an


def fist(o, axis, frm, s=0.60, thumb=1):
    """A hand closed round a stick that runs along `axis` through o; the wrist is on the side of `frm`. Returns the wrist."""
    o, ax = v3(*o), unit(axis); d = o - v3(*frm); d = unit(d - ax * np.dot(d, ax)); n = np.cross(ax, d); m = clay(SKIN, scale=0.9); P = lambda u, v, w: o + (d * u + n * v + ax * w) * s
    with at(m=basis(P(-0.30, 0.02, 0), d, n)): ball((0, 0, 0), (0.50 * s, 0.34 * s, 0.46 * s), m, n=22, m=14)
    for i in range(4): w = (i - 1.5) * 0.245; tube([P(-0.22, 0.26 * thumb, w), P(0.14, 0.34 * thumb, w), P(0.36, 0.08 * thumb, w), P(0.24, -0.22 * thumb, w), P(-0.06, -0.26 * thumb, w)], [0.13 * s, 0.145 * s, 0.145 * s, 0.14 * s, 0.11 * s], m, n=10, s=4)
    tube([P(-0.42, -0.20 * thumb, 0.40), P(-0.08, -0.42 * thumb, 0.42), P(0.22, -0.40 * thumb, 0.16)], [0.17 * s, 0.155 * s, 0.13 * s], m, n=12, s=4)
    return P(-0.72, 0, 0)


def sleeve(a, b, hint, l=(1.55, 1.45)):
    """A coat sleeve with the pyjamas looking out."""
    e, b = arm(a, b, hint, felt(COAT), SKIN, l=l, r=(0.60, 0.53, 0.46), hands=False); u = unit(b - e)
    with at(m=basis(b - u * 0.05, u)): lathe([(0.34, -0.17), (0.49, -0.16), (0.53, 0.0), (0.49, 0.16), (0.34, 0.17)], felt(COAT2), n=30, s=3)
    tube([b, b + u * 0.24], [0.36, 0.34], stripes(3.2), n=20, s=2, caps=(1, 0.2)); return e, b


def osbody(c, rot, sway=0.0, hem=1.50, open_=44, bear=None, strap_=False, side=-104):
    """From the hips to the neck, looking along -Y. Returns places on the outer bench."""
    home = G.homeward(); sh, co, co2 = stripes(), felt(COAT), felt(COAT2); brass = gloss('#ffcb3a', rough=0.18, coat=0.8)
    with at(c, rot):
        T = Trunk([(0, 0.05, 2.00), (0, -0.08, 2.90), (0, -0.06, 3.85), (0, 0.03, 4.68), (0, 0.0, 5.10)], [1.26, 1.46, 1.34, 1.06, 0.54], sh, flat=(1, 0.92), n=52)
        for i in range(3): T.button(0, 0.78 - 0.17 * i, 0.10, gloss('#f0604e'), up=0.03)
        rr = lambda z: np.interp(z, [hem, 2.2, 2.95, 3.85, 4.50, 4.86, 5.10], [1.74, 1.58, 1.64, 1.50, 1.26, 1.00, 0.70])
        def f(u, v):
            a = rad(lerp(open_, 360 - open_, u)); z = lerp(hem, 5.10, v); k = max(0.0, (2.9 - z) / 1.4); r = rr(z) + 0.075 * k * sin(a * 9 + 1.0); return v3(sin(a) * r, -cos(a) * r * 0.93 - 0.05 + sway * k * k, z + 0.06 * k * cos(2 * a))
        sheet(f, 110, 26, co, thick=0.11)
        for u in (0.0, 1.0): tube([f(u, v) for v in np.linspace(0, 0.97, 14)], 0.085, co2, n=8, s=2)
        tube([f(u, 0.0) for u in np.linspace(0, 1, 80)], 0.085, co2, n=8, s=1)
        for i in range(4): p = f(1.0, 0.18 + 0.21 * i); q = f(0.955, 0.18 + 0.21 * i); d = unit(v3(q[0], q[1], 0)); ball(q + d * 0.09, (0.13, 0.13, 0.13), brass, n=16, m=10)
        nk = v3(0, 0.0, 5.10); tube([(0, 0.04, 4.8), (0, -0.04, 5.55)], 0.46, clay(SKIN, scale=0.9), n=22, s=3); collar(nk + v3(0, 0.0, 0.02), 0.62, felt('#7fabe0'), h=0.15, rot=(0.10, 0, 0)); collar(nk + v3(0, 0.05, -0.12), 0.80, co2, h=0.24, rot=(0.12, 0, 0))
        if bear is not None:      # he never goes anywhere without the bear
            a = rad(side); z = 2.62; r = rr(z); p = v3(sin(a) * r, -cos(a) * r * 0.93 - 0.05, z)
            with at(p, (0, 0, a)):
                sheet(lambda u, v: v3(lerp(-0.60, 0.60, u), -0.05 - 0.46 * (1 - (2 * u - 1) ** 2) ** 0.6 * sin(PI * min(1, 0.22 + 0.62 * v)), lerp(-0.62, 0.36, v)), 26, 12, co2, thick=0.08)
                tube([v3(lerp(-0.60, 0.60, u), -0.05 - 0.46 * (1 - (2 * u - 1) ** 2) ** 0.6 * sin(PI * 0.84), 0.36) for u in np.linspace(0.02, 0.98, 14)], 0.075, co, n=8, s=2)
            with at(p + v3(0.20 * sin(a), -0.20 * cos(a), -0.42), (0, 0.10, a + 0.30)): pocketbear(bear)
        if strap_:
            belt = lambda q, up=0.08: v3(sin(q) * (rr(3.25) + up), -cos(q) * (rr(3.25) + up) * 0.93 - 0.05, 3.25 - 0.10 * cos(q)); ring([belt(q) for q in np.linspace(0, TAU, 40, endpoint=False)], 0.17, clay('#8a4f2e', rough=0.55, sss=0, lumps=0.6), n=10, s=2, flat=(1.0, 0.38), side=(0, 0, 1))
            # hooked on to the hoop of the drum
            ball(belt(rad(2), 0.13), (0.17, 0.10, 0.20), brass, rot=(0, 0, rad(2)), n=18, m=12); o = home(belt(rad(20), 0.20)); hook = [o + v3(cos(a) * 0.25, 0, sin(a) * 0.25) for a in np.linspace(0, TAU, 20, endpoint=False)]
        P = dict(near=home((-1.05, 0.04, 4.62)), far=home((1.05, 0.04, 4.62)), neck=home(nk), chest=home((0, -1.4, 4.2)), top=home((-0.62, 0.0, 5.10)), rear=home((-0.75, 1.30, 4.0)))
    if strap_: ring(hook, 0.070, brass, n=12, s=2, side=(0, 1, 0))
    return P


def pocketbear(mood):       # ok, ouch, yay
    """A bear who holds his ears."""
    b, pale, ink_ = felt('#cf9a63', sheen=0.8), felt('#f4dcb0'), gloss('#2a1a1a', rough=0.12)
    with at(k=0.80):
        ball((0, 0, 0.55), (0.56, 0.48, 0.62), b, n=24, m=16)
        with at((0, -0.05, 1.42), (-0.10, 0, 0)):
            ball((0, 0, 0), (0.62, 0.55, 0.55), b, n=28, m=18); ball((0, -0.44, -0.13), (0.28, 0.20, 0.21), pale, n=18, m=12); ball((0, -0.63, -0.04), (0.10, 0.06, 0.075), ink_, n=12, m=8)
            for s in (-1, 1):
                ball((0.44 * s, 0.03, 0.46), (0.23, 0.14, 0.23), b, n=16, m=10); ball((0.44 * s, -0.09, 0.46), (0.13, 0.07, 0.13), pale, n=12, m=8); c = v3(0.24 * s, -0.51, 0.10)
                if mood == 'ouch': tube([c + v3(0.10 * s, 0.02, 0.07), c + v3(-0.05 * s, -0.02, 0.0), c + v3(0.10 * s, 0.02, -0.07)], 0.028, ink_, n=6, s=2)
                else: ball(c, (0.080, 0.06, 0.095), ink_, n=12, m=8); ball(c + v3(-0.025, -0.055, 0.035), 0.022, glint(), n=6, m=5)
            tube([(-0.10, -0.60, -0.20), (0, -0.635, -0.24 if mood != 'ouch' else -0.18), (0.10, -0.60, -0.20)], 0.022, ink_, n=6)
        for s in (-1, 1): e = {'ouch': v3(0.66 * s, -0.12, 1.72), 'yay': v3(1.10 * s, -0.20, 1.86)}.get(mood, v3(0.74 * s, -0.30, 1.22)); tube([(0.44 * s, -0.10, 0.92), (0.90 * s, -0.24, 1.12), e], [0.18, 0.18, 0.20], b, n=14, s=4)


def peaked(hop=0.0, rot=(0, 0, 0)):
    """The cap that goes with the keys. In units of his head."""
    co, co2 = felt(COAT), felt(COAT2); gold = gloss('#ffcb3a', rough=0.16, coat=0.9)
    with at((0, 0.13, 0.56 + hop), (-0.30 + rot[0], rot[1], rot[2])):
        lathe([(0.90, -0.02), (1.02, -0.02), (1.05, 0.12), (1.03, 0.30), (0.90, 0.32)], co2, n=56, s=3); lathe([(0.96, 0.24), (1.14, 0.34), (1.30, 0.50), (1.30, 0.62), (1.12, 0.76), (0.60, 0.84), (0, 0.85)], co, n=64, s=4, wave=lambda a, z: 0.012 * np.sin(a * 5)); ball((0, 0, 0.86), (0.13, 0.13, 0.06), co2, n=14, m=8)
        with at((0, 0, 0.56)): hoop(1.31, 0.035, felt('#ffd45a'), m=60, n=8)
        lathe([(1.055, 0.03), (1.075, 0.05), (1.075, 0.12), (1.055, 0.14)], gloss('#4a2f2c', rough=0.2), n=56)
        pk = gloss('#4a2f33', rough=0.16, coat=0.9)
        def f(u, v): a = rad(lerp(-72, 72, u)); w = max(0.0, cos(a * 1.22)) ** 0.7; r = 0.98 + 0.66 * w * v; return v3(sin(a) * r, -cos(a) * r, 0.05 - 0.30 * w * v ** 1.3 + 0.10 * abs(sin(a)) * v)
        sheet(f, 40, 10, pk, thick=0.075); tube([f(u, 1.0) for u in np.linspace(0, 1, 30)], 0.045, pk, n=8, s=1)
        with at((0, -1.085, 0.225), (0.10, rad(90), 0), 1.35):      # a key, what else
            with at((0, 0, 0.13)): hoop(0.105, 0.040, gold, m=20, axis='y', n=8)
            tube([(0, 0, 0.03), (0, 0, -0.20)], 0.038, gold, n=8, s=1)
            for z in (-0.18, -0.10): tube([(0, 0, z), (0.10, 0, z)], 0.030, gold, n=8, s=1)


def oshead(c, rot, eyes='happy', mouth='laugh', gape=0.8, brow=(-0.60, 0.02), look=(0.1, 0.1), hop=0.0, cap=(0, 0, 0), cheeks=1.0, capped=True, mw=0.44):
    def more(q):
        G.moustache(q, GREY, w=0.62, drop=-0.10, z=-0.24, r=0.115, n=5, curl=0.20)
        for s in (-1, 1): ball(q.on(0.56 * s, -0.25, -0.13), (0.25 * cheeks, 0.21, 0.20 * cheeks), clay(mix(SKIN, '#f0584a', 0.42), scale=0.9), n=24, m=16); ball((0.99 * s, -0.02, -0.02), (0.15, 0.17, 0.19), felt('#fffdf6'), n=14, m=10); ball((1.08 * s, -0.08, 0.07), 0.11, felt('#fffdf6'), n=10, m=8)
        if capped: peaked(hop, cap)
    return head(c, 1.24, SKIN, rot=rot, sk=Skull(jaw=0.06, cheek=0.13, long=0.97), eyes=eyes, look=look, lid=34, size=0.235, gap=0.33, ez=0.05, brow=brow, browc='#8f897c', browr=0.095, mouth=mouth, gape=gape, mw=mw, mz=-0.57, nose=(0.25, 0.28, 0.23), nz=-0.09, blush=0.9, hair=lambda q: tufts(q, GREY, r=0.36, n=10), extra=more)


DR, DDEEP, DPHI = 2.62, 1.80, rad(20)


def bigdrum(c, boom=0.0):
    """The biggest drum in the world. Returns the middle of the skin that faces us, and which way that skin looks."""
    n = v3(-sin(DPHI), -cos(DPHI), 0); R, D = DR, DDEEP; red, blue, cream, gold = paint('#e8453a', rough=0.35, coat=0.3), paint('#3f7fd6', rough=0.4, coat=0.2), clay('#fff1d2', rough=0.6, sss=0.1, lumps=0.6), gloss('#ffcb3a', rough=0.18, coat=0.8); yel, ora = paint('#ffc93a', rough=0.7), paint('#ff9a3c', rough=0.7)
    with at(m=basis(c, n, (0, 0, 1))), at(k=(1 + 0.035 * boom, 1 + 0.035 * boom, 1 - 0.10 * boom)):
        lathe([(R * 0.985, -D / 2), (R * 1.0, -D * 0.42), (R * 1.012, 0), (R * 1.0, D * 0.42), (R * 0.985, D / 2)], red, n=80); h = lambda r: D / 2 + 0.16 * (1 - (r / R) ** 2)
        for s in (-1, 1):
            with at(k=(1, 1, s)): lathe([(r, h(r)) for r in np.linspace(0, R * 0.985, 14)], cream, n=80)
            with at((0, 0, s * (D / 2 - 0.13))): lathe([(R * 1.0, -0.17), (R * 1.055, -0.17), (R * 1.07, 0.0), (R * 1.055, 0.17), (R * 1.0, 0.18)], blue, n=80, s=2)
        N = 11; Z = [(j / (2 * N) * TAU + 0.12, (D / 2 - 0.30) * (1 if j % 2 else -1)) for j in range(2 * N)]
        ring([(cos(a) * R * 1.035, sin(a) * R * 1.035, z) for a, z in Z], 0.055, yarn('#fff3da'), n=8, s=1, side=(0, 0, 1))
        for a, z in Z: ball((cos(a) * R * 1.045, sin(a) * R * 1.045, z), 0.10, gold, n=12, m=8)
        # somebody has painted a sun on it
        fl = lambda pts, m, up=0.012: mk([(x, y, h(math.hypot(x, y)) + up) for x, y in pts], [tuple(range(len(pts)))], m, smooth=False)
        with at((0, 0, 0.014)): lathe([(r, h(r)) for r in np.linspace(R * 0.80, R * 0.86, 3)], blue, n=80); lathe([(r, h(r)) for r in np.linspace(0.0, R * 0.30, 6)][::1], yel, n=48)
        for j in range(12):
            a = j / 12 * TAU + 0.13; k = R * (0.66 if j % 2 else 0.56); u = lambda r, b: (cos(a + b) * r, sin(a + b) * r); fl([u(R * 0.36, -0.20), u(R * 0.36, 0.20), u(lerp(R * 0.36, k, 0.55), 0.085), u(k, 0.0), u(lerp(R * 0.36, k, 0.55), -0.085)], ora if j % 2 else yel)
        # and somebody has mended it
        for q in (0.5, 0.5 + PI / 2):
            with at((R * 0.54, -R * 0.50, h(R * 0.74) + 0.03), (0.08, 0.08, q)): box((0, 0, 0), (0.62, 0.20, 0.03), clay('#f3bd92', rough=0.7), bev=0.015); box((0, 0, 0.012), (0.17, 0.20, 0.03), clay('#e9a678', rough=0.7), bev=0.01)
    return v3(*c) + n * (D / 2 + 0.16) * (1 - 0.10 * boom), n


def mallet(o, d, L=1.75, r=0.50):
    d = unit(d); o = v3(*o); tube([o - d * 0.45, o + d * L], [0.085, 0.075], wood('#d99c52'), n=12); ball(o - d * 0.48, 0.12, wood('#b8743a'), n=14, m=10); pom(o + d * (L + r * 0.4), r, '#ffdc58', n=170)


MX, DX, DZ, UP = -2.62, 1.40, 3.62, 0.62
MREACH = 0.95
ODRUM = [dict(bob=-0.12, lean=0.03, eyes='happy', mouth='laugh', gape=1.35, brow=(-0.45, 0.16), nod=0.02, tilt=0.06, hop=0.24, cap=(0.0, 0.14, 0), bear='ouch', hem=0.14),
         dict(bob=0.10, lean=-0.06, eyes='happy', mouth='laugh', gape=0.85, brow=(-0.35, 0.14), nod=-0.05, tilt=0.0, hop=0.0, cap=(0, 0, 0), bear='ok', hem=-0.08),
         dict(bob=-0.12, lean=-0.13, eyes='open', mouth='laugh', gape=0.95, brow=(-0.35, 0.22), nod=-0.12, tilt=-0.10, hop=0.0, cap=(-0.06, -0.06, 0), bear='ok', hem=0.16),
         dict(bob=0.10, lean=-0.05, eyes='open', mouth='laugh', gape=0.80, brow=(-0.35, 0.20), nod=-0.05, tilt=0.04, hop=0.0, cap=(0, 0, 0), bear='ok', hem=-0.06)]


def osdrum(i):
    """0 boom, 1 the arm goes back, 2 as far as it will go, 3 and over."""
    q = ODRUM[i]; b = q['bob']; u = UP + b; TR = rad(63)
    with at(k=1.03):
        for s, j in ((-1, i + 2), (1, i)):
            x, z, toe, up = G.stepping(j, MREACH, 0.95, 1.04, 0.28); pjan = pjleg((MX - 0.05, -0.38 * s, 2.00 + u), v3(MX + x + 0.12 * (j % 4 == 3), -0.40 * s, z), up); slipper(pjan, toe, up)
        P = osbody((MX, 0, u), (0, q['lean'], TR), sway=q['hem'], bear=q['bear'], strap_=True); dz = DZ + b * 0.7
        H, n = bigdrum((DX, -0.05, dz), boom=1.0 if i == 0 else 0.0)
        # the far hand holds on
        w = v3(DX - 1.52, 0.10, dz + 2.62); sleeve(P['far'], w, (0.2, 0.9, 0.3), l=(1.45, 1.35)); hand(w + v3(0.02, -0.12, -0.02), (0.10, -1, -0.12), (0.0, -0.1, -1), 0.80, clay(SKIN, scale=0.9), curl=(0.75, 0.75, 0.75, 0.75), side=-1, thumb=0.0, spread=1.3)
        # the near one does not
        r = 0.52; hd = H + v3(-0.10, 0, 0.14) + n * r * 0.86
        o, d = {0: (hd - unit((0.86, 0.30, -0.36)) * 1.95, (0.86, 0.30, -0.36)), 1: (v3(-3.35, -2.00, 4.20 + u), (-0.35, -0.30, 0.90)), 2: (v3(-4.50, -1.20, 6.35 + u), (-0.76, 0.10, 0.62)), 3: (v3(-3.06, -1.60, 7.34 + u), (-0.88, -0.05, 0.48))}[i]
        o = v3(*o); d = unit(d); hint = {0: (-0.4, -0.5, -1), 1: (-1, 0.2, -0.6), 2: (-0.4, 0.2, -1), 3: (-0.9, -0.6, -0.1)}[i]; w = fist(o, d, P['near'] + (0, 0, -0.4), 0.68); sleeve(P['near'], w, hint, l=(1.62, 1.52)); mallet(o, d, L=1.95 - r * 0.4, r=r)
        oshead(P['neck'] + v3(0.20, -0.16, 1.14), (q['nod'], q['tilt'], rad(47)), q['eyes'], q['mouth'], q['gape'], q['brow'], look=(0.25, 0.05), hop=q['hop'], cap=q['cap'], cheeks=1.12 if i == 0 else 1.0)
        return {'hit': pic(H + v3(-0.10, 0, 0.14))}


def besom(foot, top, face=(0.72, 0.69, 0), k=1.16, bend_=0.0):
    """His broom, bristles at foot. Returns a point t of the way up the stick."""
    import broom as BR
    foot, top = v3(*foot), v3(*top); z = unit(top - foot); L = float(np.linalg.norm(top - foot))
    with at(m=basis(foot, z, face)):
        BR.head_of_broom(0.0, '#ea4f3c', k); tube([(0, 0, 1.9 * k), (0, bend_, L * 0.6), (0, 0, L)], 0.125, wood('#d99c52'), n=12); ball((0, 0, L), 0.15, wood('#d99c52'), n=14, m=10)
    return lambda t: foot + z * L * t


SREACH = 0.40
OSWEEP = [dict(B=(1.35, -1.35, 0.0), T=(-0.12, -1.62, 5.42), lean=0.02, nod=0.10, bob=0.02, eyes='open', brow=(-0.3, 0.10), hem=0.06),
          dict(B=(2.55, -1.35, 0.0), T=(0.02, -1.66, 5.18), lean=0.12, nod=0.16, bob=-0.10, eyes='open', brow=(-0.3, 0.06), hem=-0.06),
          dict(B=(3.62, -1.25, 0.34), T=(0.30, -1.66, 4.78), lean=0.20, nod=0.06, bob=-0.06, eyes='happy', brow=(-0.4, 0.14), hem=-0.14),
          dict(B=(2.35, -1.35, 0.62), T=(-0.16, -1.62, 5.62), lean=0.04, nod=0.08, bob=0.06, eyes='open', brow=(-0.3, 0.12), hem=0.12)]


def ossweep(i):
    """0 the broom comes down, 1 it pushes, 2 there it goes, 3 back through the air. He never lifts a slipper."""
    q = OSWEEP[i]; u = UP + q['bob']; x0 = -1.15; rnd = random.Random(3 + i); sn = snow(0.6)
    with at(k=1.03):
        for s, j in ((-1, i + 2), (1, i)):
            x, z, toe, up = G.stepping(j, SREACH, 0.05, 1.04, 0.42); up = unit(v3(0, 0, 2.2) + up); z = 0.24; toe = unit((toe[0], toe[1] - 0.1 * s, 0)); pjan = pjleg((x0 + 0.04, -0.42 * s, 2.00 + u), (x0 + x + 0.10, -0.46 * s, z), (0, 0, 1)); slipper(pjan, toe)
        P = osbody((x0, 0, u), (0, q['lean'], rad(42)), sway=q['hem'], bear='ok', side=-88)
        st = besom(q['B'], q['T'], bend_=0.10 if i in (1, 2) else 0.0); d = unit(st(1.0) - st(0.0)); lo, hi = st(0.58), st(0.90)
        w = fist(lo, d, P['near'], 0.68); sleeve(P['near'], w, (-0.8, -0.6, -0.8), l=(1.62, 1.52)); w = fist(hi, d, P['far'] + (0.4, 0, -0.6), 0.68, thumb=-1); sleeve(P['far'], w, (1, 0.3, -0.8), l=(1.55, 1.45))
        oshead(P['neck'] + v3(0.16, -0.18, 1.14), (q['nod'], 0.05, rad(38)), q['eyes'], 'smile', 1.0, q['brow'], look=(0.45, -0.35), cap=(0, 0, 0), mw=0.34)
        b = v3(*q['B'])       # and what he sweeps
        lump = lambda c, r, f=1.0: ball(c, (r * 1.15, r, r * f), sn, n=22, m=14, rot=(0, 0, rnd.uniform(0, 6)), warp=lambda V: V * (1 + 0.12 * np.sin(V[:, :1] * 5 + 1) * np.cos(V[:, 1:2] * 4 + V[:, 2:] * 3)))
        if i == 1:
            for dx, dy, r in ((1.05, 0.0, 0.52), (1.52, -0.25, 0.36), (1.35, 0.38, 0.40), (0.80, -0.46, 0.32), (1.92, 0.05, 0.22)): lump((b[0] + dx, b[1] + dy, r * 0.45), r, 0.72)
        if i == 2:
            for dx, dz, r in ((0.80, 0.12, 0.44), (1.26, 0.48, 0.36), (1.10, 1.12, 0.27), (1.58, 0.98, 0.20), (1.52, 0.08, 0.26), (0.84, 1.72, 0.16), (1.42, 1.62, 0.13)): lump((b[0] + dx, b[1] + rnd.uniform(-0.3, 0.3), r * 0.6 + dz), r, 0.88)


def oscheer():
    """Seven o'clock!"""
    u = UP + 0.06; x0 = -0.10
    with at(k=1.03):
        a = pjleg((x0 + 0.45, 0.18, 2.00 + u), (x0 + 0.62, 0.10, 0.24), (0, 0, 1), hint=(0.6, -1, 0.1)); slipper(a, unit((0.72, -0.70, 0)))
        a = pjleg((x0 - 0.40, -0.18, 2.00 + u), (x0 - 1.02, -0.86, 1.02), unit((0.34, 0.30, 1)), hint=(-0.7, -1, 0.3)); slipper(a, unit((-0.42, -0.90, 0.40)), unit((-0.1, 0.42, 1)))
        P = osbody((x0, 0, u), (0, 0.05, rad(24)), sway=-0.10, bear='yay', side=-50)
        o = v3(2.55, -0.60, 7.75); z = unit((-0.62, 0.02, -0.78)); foot = o - z * 3.35; st = besom(foot, o + z * 2.10, face=(0.3, 1, 0)); w = fist(o, -z, P['far'], 0.68, thumb=-1); sleeve(P['far'], w, (1, 0.2, -0.5), l=(1.62, 1.52))
        w = v3(-2.62, -0.62, 7.05); e, w = sleeve(P['near'], w, (-1, 0.2, -0.5), l=(1.62, 1.52)); hand(w + unit(w - e) * 0.18, (-0.30, -0.05, 1), (0.10, -1, 0), 0.74, clay(SKIN, scale=0.9), curl=0.08, side=1, thumb=0.0, spread=1.9)
        oshead(P['neck'] + v3(0.06, -0.20, 1.14), (-0.10, -0.08, rad(20)), 'happy', 'laugh', 1.45, (-0.45, 0.18), hop=0.46, cap=(0.0, 0.20, 0), cheeks=1.12, mw=0.40)


# ---------- wheels ----------

RUBBER, HONEYWOOD = '#51536b', '#dba35c'
brass = lambda: gloss('#ffcb3a', rough=0.18, coat=0.8)
steel = lambda: metal('#cfd6e2', rough=0.25)


def cartwheel(c, R, spokes=8, hub=RED, a0=0.2, t=0.17, out=(0, -1, 0), woodc=HONEYWOOD, tyre=RUBBER):
    """Rubber, wooden spokes and a red hub. Returns where its axle is in the picture, and how big it is there."""
    c = v3(*c); t *= R; w = wood(woodc, axis=0); rub = clay(tyre, rough=0.62, sss=0, lumps=0.5)
    with at(m=basis(c, out, (0, 0, 1))):
        hoop(R - t, t, rub, m=56, n=16, flat=(1.0, 1.0)); hoop(R - 2.15 * t, t * 0.62, w, m=48, n=12)
        for i in range(spokes): a = a0 + i / spokes * TAU; tube([(cos(a) * R * 0.14, sin(a) * R * 0.14, 0), (cos(a) * R * 0.42, sin(a) * R * 0.42, 0), (cos(a) * (R - 2.0 * t), sin(a) * (R - 2.0 * t), 0)], [R * 0.095, R * 0.070, R * 0.060], w, n=12, s=3)
        ball((0, 0, 0), (R * 0.27, R * 0.27, R * 0.22), gloss(hub, rough=0.22, coat=0.6), n=30, m=20); ball((0, 0, R * 0.20), (R * 0.115, R * 0.115, R * 0.08), brass(), n=18, m=12)
    return (*pic(c), round(R * 10, 1))


def castor(x, y, top, r=0.31, yaw=0.0, hub=RED):
    """A little wheel on a swivel; its pin goes in at height `top`."""
    st, w = steel(), r * 0.42
    with at((x, y, 0), (0, 0, yaw)):
        o = v3(-0.42 * r, 0, r)
        with at(m=basis(o, (0, -1, 0), (0, 0, 1))): lathe([(0, -w), (r * 0.80, -w), (r * 0.96, -w * 0.7), (r, 0), (r * 0.96, w * 0.7), (r * 0.80, w), (0, w)], clay(RUBBER, rough=0.6, sss=0, lumps=0.4), n=36, s=2); ball((0, 0, 0), (r * 0.52, r * 0.52, w * 1.22), gloss(hub, rough=0.25), n=22, m=14); ball((0, 0, w * 1.30), (r * 0.18, r * 0.18, r * 0.12), brass(), n=12, m=8)
        for s in (-1, 1): tube([o + (0, s * w * 1.45, 0), o + (0.10 * r, s * w * 1.45, r * 0.9), (0, s * w * 0.9, r * 2.12)], [r * 0.20, r * 0.24, r * 0.24], st, n=10, s=4, flat=(1, 0.45), side=(1, 0, 0))
        ball((0, 0, r * 2.16), (r * 0.44, r * 0.52, r * 0.24), st, n=18, m=12); tube([(0, 0, r * 2.1), (0, 0, top)], r * 0.26, st, n=12, s=2)


def rounded(k): return lambda V: np.sign(V) * np.abs(V) ** k


def pennant(p, L=1.7, col=RED, col2='#ffd45a', lean=-0.12):
    """A little flag, so that the cars can see one."""
    p = v3(*p); q = p + v3(lean * L, 0, L); tube([p, lerp(p, q, 0.5), q], 0.045, wood('#e9c98f'), n=8); ball(q, 0.10, brass(), n=12, m=8); w = lambda u: 0.10 * sin(u * 6.5) * u
    sheet(lambda u, v: q + v3(-0.02, 0, -0.12) + v3(-1.05 * u, w(u) - 0.02, -0.62 * (0.5 * u + v * (1 - u)) - 0.10 * u), 20, 8, felt(col), thick=0.05); tube([q + v3(-0.02 - 1.05 * u, w(u) - 0.05, -0.12 - 0.31 - 0.10 * u) for u in np.linspace(0.08, 0.62, 8)], [0.075, 0.03], felt(col2), n=8, s=1, flat=(1, 0.4), side=(0, 0, 1))


# ---------- what one goes to work on ----------

def seatoffice():
    """With a spring. Seat 19.3 high in the picture."""
    tl, tl2, w = felt('#36aaa2', fuzz=0.8), felt('#23827d', fuzz=0.8), wood('#c98a50', axis=0)
    with at((0, 0, 0), (0, 0, rad(-14))):
        ball((0.02, 0, 1.72), (1.34, 1.20, 0.30), tl, n=56, m=30, warp=rounded(0.60)); ring([(0.02 + 1.30 * np.sign(cos(a)) * abs(cos(a)) ** 0.62, 1.17 * np.sign(sin(a)) * abs(sin(a)) ** 0.62, 1.70) for a in np.linspace(0, TAU, 48, endpoint=False)], 0.055, felt('#ffd45a'), n=8, s=2, side=(0, 0, 1))
        for x, y in ((-0.45, -0.35), (0.50, -0.35), (0.02, 0.35), (-0.45, 0.95), (0.5, 0.95)): ball((x, y - 0.1, 2.015), (0.09, 0.09, 0.05), tl2, n=12, m=8)
        ball((0, 0, 1.40), (0.62, 0.62, 0.12), steel(), n=26, m=12)
        # the back
        with at((-1.50, 0, 3.62), (0, -0.13, 0)): ball((0, 0, 0), (0.29, 1.05, 1.16), tl, n=44, m=30, warp=rounded(0.64)); ring([(-0.02, 1.03 * np.sign(cos(a)) * abs(cos(a)) ** 0.66, 1.14 * np.sign(sin(a)) * abs(sin(a)) ** 0.66) for a in np.linspace(0, TAU, 40, endpoint=False)], 0.055, felt('#ffd45a'), n=8, s=2, side=(1, 0, 0)); [ball((0.26, y, z), (0.05, 0.08, 0.08), tl2, n=12, m=8) for y, z in ((-0.4, 0.35), (0.4, 0.35), (0, -0.25))]
        tube([(-0.30, 0, 1.36), (-1.35, 0, 1.34), (-1.86, 0, 1.70), (-1.86, 0, 2.60), (-1.76, 0, 3.60)], [0.15, 0.15, 0.16, 0.15, 0.12], steel(), n=12, s=6, flat=(1.9, 0.6), side=(0, 1, 0))
        t = np.linspace(0, TAU * 4.2, 80); tube(np.stack([np.cos(t) * 0.30, np.sin(t) * 0.30, 0.66 + 0.68 * t / t[-1]], 1), 0.062, gloss('#f2efe6', rough=0.2, coat=0.6), n=8, raw=True); tube([(0, 0, 0.5), (0, 0, 1.4)], 0.13, steel(), n=14, s=2)
        tube([(0.45, -0.55, 1.36), (0.92, -1.10, 1.24), (1.22, -1.38, 1.22)], 0.05, steel(), n=8); ball((1.25, -1.40, 1.22), 0.13, gloss(RED, rough=0.2), n=16, m=10)
        # five feet
        lathe([(0, 0.42), (0.34, 0.44), (0.38, 0.60), (0.26, 0.76), (0, 0.78)], w, n=28, s=2)
        for i in range(5): a = rad(18 + 72 * i + 180); x, y = cos(a) * 1.42, sin(a) * 1.16; tube([(cos(a) * 0.2, sin(a) * 0.2, 0.64), (x * 0.6, y * 0.6, 0.70), (x, y, 0.66)], [0.17, 0.15, 0.13], w, n=12, s=4, caps=(1, 0.6)); castor(x, y, 0.66, r=0.27, yaw=(0.2, -0.5, 0.3, 0.6, -0.2)[i])
        pennant((-1.80, 0.02, 4.62), 1.55)


def seatstool():
    """The same red stool, three little wheels. Seat 24 high."""
    w = wood('#8a4632', rough=0.3, coat=0.4); H = 2.42
    with at((0, 0, H - 2.24), (0, 0, 0), 0.90):
        lathe([(0, 1.92), (1.06, 1.92), (1.13, 2.0), (1.06, 2.12), (0, 2.12)], w, n=44); lathe([(0, 2.08), (1.02, 2.08), (1.17, 2.22), (1.12, 2.40), (0.76, 2.49), (0, 2.51)], felt('#d8384a', sheen=0.8), n=48, s=3)
        for i in range(18): a = i / 18 * TAU; ball((cos(a) * 1.13, sin(a) * 1.13, 2.13), 0.060, brass(), n=10, m=8)
        ball((0, 0, 2.51), (0.12, 0.12, 0.05), felt('#a8283a'), n=14, m=8); tube([(0, 0, 0.85), (0, 0, 1.95)], 0.18, w, n=16); lathe([(0, 0.70), (0.30, 0.74), (0.36, 0.88), (0.22, 1.08), (0.30, 1.30), (0.20, 1.48)], w, n=24, s=3)
        t = np.linspace(0, TAU * 3, 40); tube(np.stack([np.cos(t) * 0.19, np.sin(t) * 0.19, 1.50 + 0.36 * t / t[-1]], 1), 0.035, brass(), n=6, raw=True)
    for i, a in enumerate((rad(-160), rad(-20), rad(90))): x, y = cos(a) * 1.18, sin(a) * 1.0; tube([(cos(a) * 0.1, sin(a) * 0.1, 1.05), (x * 0.62, y * 0.62, 1.02), (x * 0.96, y * 0.96, 0.70)], [0.16, 0.14, 0.12], w, n=12, s=5); ball((x * 0.98, y * 0.98, 0.68), 0.15, w, n=16, m=10); castor(x, y, 0.70, r=0.30, yaw=(0.35, -0.30, 0.1)[i], hub='#ffc93a')


def seatarm():
    """The mustard armchair, on what used to be a pram. The frog has come along."""
    import leak
    f = felt('#eaaa3c', fuzz=0.7); f2 = felt('#db9a30', fuzz=0.7); pip = yarn('#c07f24', twist=5); k = 0.877; h = 0.60; cr = steel()
    with at((0, 0, h), (0, 0, 0), k):
        box((0, 0.05, 1.35), (4.2, 2.7, 1.5), f2, bev=0.30); ball((0, -0.35, 2.35), (1.62, 1.35, 0.52), f, n=40, m=22, warp=rounded(0.62))
        o = [(-1.75, 1.6), (-1.95, 3.6), (-2.10, 5.2), (-1.85, 6.5), (-1.0, 7.15), (0, 7.32), (1.0, 7.15), (1.85, 6.5), (2.10, 5.2), (1.95, 3.6), (1.75, 1.6)]
        with at((0, 1.15, 0), (-0.13, 0, 0)):
            slab(spline(o, 5), 0.85, f, bev=0.34, y=0.0); tube([(x, -0.02, z) for x, z in spline(o, 5)], 0.07, pip, n=8, s=1)
            for x, z in ((-0.95, 6.0), (0, 6.25), (0.95, 6.0), (-1.4, 5.1), (1.4, 5.1), (-0.5, 5.2), (0.5, 5.2)): ball((x, 0.0, z), (0.11, 0.07, 0.11), f2, n=14, m=8)
        for s in (-1, 1): tube([(s * 2.06, 1.25, 3.55), (s * 2.06, -0.2, 3.62), (s * 2.06, -1.35, 3.55)], [0.70, 0.70, 0.68], f, n=30, s=6, caps=(0.4, 0.22)); box((s * 1.98, 0.0, 2.3), (1.02, 2.55, 2.4), f, bev=0.30); ring([(s * 2.06 + cos(a) * 0.57, -1.48, 3.55 + sin(a) * 0.57) for a in np.linspace(0, TAU, 28, endpoint=False)], 0.055, pip, s=1, side=(0, 1, 0)); ball((s * 2.06, -1.51, 3.55), (0.13, 0.05, 0.13), f2, n=14, m=8)
        with at((-2.70, -0.95, 4.00), (0, -0.20, 0), (-1.20, 1.20, 1.20)): leak.frog((0, 0, 0), -0.12, 1.0)
    out = {}; R = 0.98
    for y in (1.35, -1.42):
        tube([(-2.15, y + 0.12, R), (-1.3, y + 0.12, R + 0.06), (1.3, y + 0.12, R + 0.06), (2.15, y + 0.12, R)], 0.075, cr, n=10)
        for s in (-1, 1): tube([(s * 1.80, y + 0.10, R + 0.02), (s * 2.42, y + 0.10, R + 0.42), (s * 2.36, y + 0.10, R + 0.98), (s * 1.85, y + 0.14, R + 1.06)], 0.065, cr, n=10, s=6, flat=(1.7, 0.6), side=(0, 1, 0)); p = cartwheel((s * 1.80, y - 0.06, R), R, spokes=10, a0=0.2 + 0.1 * s + y); out['left' if s < 0 else 'right'] = p
    # somewhere to put one's boots
    box((0.30, -1.72, 0.30), (2.05, 0.72, 0.12), wood('#c98a50', axis=0), bev=0.05); [tube([(0.30 + 0.82 * s, -1.40, 0.32), (0.30 + 0.78 * s, -1.36, 1.0)], 0.055, cr, n=8, s=2) for s in (-1, 1)]
    return out


def skate(c, k=0.80, col=RED):
    """A boot on wheels, toe to the right. The ankle is at c."""
    c = v3(*c); lace = yarn('#fff6e2'); G.boot(c, (1, -0.10, 0), felt(col, sheen=0.7), k, h=0.80, r=0.36, sole=paint('#fff3df', rough=0.6), top=None)
    with at(m=basis(c, (0, 0, 1), (1, -0.10, 0))), at(k=k):      # +Y is where the toe points
        lathe([(0.34, 0.70), (0.45, 0.71), (0.48, 0.80), (0.45, 0.90), (0.34, 0.91)], G.plush('#fff3df'), n=28, s=2)
        for i in range(3): q = 0.34 + 0.17 * i; z = 0.50 - 0.10 * i; tube([(-0.17, q - 0.05, z), (0, q, z + 0.05), (0.17, q + 0.05, z)], 0.035, lace, n=6, s=3)
        box((0, 0.36, -0.29), (0.40, 1.30, 0.10), steel(), bev=0.03)
        for y in (-0.10, 0.84):
            for s in (-1, 1):
                with at((0.26 * s, y, -0.46), (0, PI / 2, 0)): lathe([(0, -0.12), (0.19, -0.12), (0.23, -0.07), (0.23, 0.07), (0.19, 0.12), (0, 0.12)], gloss('#ffc93a', rough=0.35, coat=0.3), n=26, s=2); ball((0, 0, 0.11 * s), (0.08, 0.08, 0.05), steel(), n=12, m=8)
        ball((0, 1.30, -0.30), (0.14, 0.12, 0.13), clay('#ff9a3c', sss=0), n=14, m=10)      # the brake


def seatchair():
    """A kitchen chair who can skate."""
    import cello
    k = 0.8785; h = 0.66
    with at((0, 0, h), (0, 0, 0), k): cello.chair((0, 0, 0), col='#b0714a')
    for y in (1.13, -0.93):
        for s in (-1, 1): skate((s * 1.115 - 0.12, y, 0.552), 0.80, RED if y < 0 else '#d63b34')


# ---------- and what other people go on ----------

def plank(P, w, t, mat, n=32, s=10, e=0.45, end=0.55, **k):
    """A board bent along P, w wide (a number, or a list along the way) and t thick, with soft edges."""
    C = spline(P, s); T, A, B = frames(C, (0, 1, 0)); a = np.linspace(0, TAU, n, endpoint=False); X, Y = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e / 2, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e * t / 2; m = len(C)
    W_ = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(w)), w) if hasattr(w, '__len__') else np.full(m, float(w)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    q = lambda i, f, d: C[i] + T[i] * d * t + (X[:, None] * A[i] * (W_[i] - (1 - f) * t) + Y[:, None] * B[i] * f)
    return loft([q(0, end, -0.30), q(0, 0.86, -0.18), *[q(i, 1.0, 0) for i in range(m)], q(-1, 0.86, 0.18), q(-1, end, 0.30)], mat, vs=np.r_[-0.3 * t, -0.18 * t, L, L[-1] + 0.18 * t, L[-1] + 0.3 * t], **k)


def onewheel(closed=False):
    """Turned by the game, so it is lit from all sides. One spoke has been mended. Closed: with a dark back, to lay over a wheel that is already in a picture."""
    from critters import bounce
    bounce((v3(3, -3, -3), (-1, 1, 1), 4), (v3(3, -3, 3), (-1, 1, -1), 3)); f, u = v3(0, -CT, ST), v3(0, ST, CT); cartwheel((0, 0, 0), 0.75, out=f, a0=PI / 2, t=0.18)
    if closed:
        with at(m=basis(-0.09 * f, f, u)): lathe([(0, 0), (0.56, 0)], clay('#3a3b5c', rough=0.8, sss=0, lumps=0.3), n=48)
    with at(m=basis((0, 0, 0), f, u)):
        m = G.wool('#3f8fd8')
        for i in range(4): ring([(cos(a) * 0.070, 0.325 + 0.040 * i, sin(a) * 0.070) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.024, m, s=1, side=(0, 1, 0))
        for q in (-1, 1): tube([(0, 0.385, 0.08), (0.09 * q, 0.45, 0.12), (0.17 * q, 0.40, 0.12), (0.10 * q, 0.345, 0.12), (0, 0.385, 0.08)], 0.026, m, n=8, s=5); tube([(0, 0.385, 0.09), (0.07 * q, 0.30, 0.12), (0.10 * q, 0.22, 0.10)], [0.026, 0.022], m, n=8, s=4)
        ball((0, 0.385, 0.11), 0.040, m, n=12, m=8)


def ski(x, y, col, col2):
    """Somebody has wound the point up like a snail, and hung a bell in it."""
    w = wood('#e3ac64', axis=0, rough=0.3, coat=0.4); T_, W_ = 0.20, 0.64; th = np.linspace(-PI / 2, rad(212), 15); r = 0.86 * (1 - 0.74 * (th + PI / 2) / (th[-1] + PI / 2)); c = v3(3.02, 0, 0.12 + 0.86)
    curl = [(c[0] + cos(a) * q, 0, c[2] + sin(a) * q) for a, q in zip(th, r)]
    with at((x, y, 0)):
        plank([(-3.80, 0, 0.17), (-3.2, 0, 0.12), (-1.5, 0, 0.12), (0, 0, 0.12), (1.5, 0, 0.12), (2.35, 0, 0.12)], [W_ * 0.86, W_, W_, W_], T_, w); plank([(2.30, 0, 0.12), (2.66, 0, 0.12), *curl], [W_, W_, W_ * 0.94, W_ * 0.80, W_ * 0.55], T_ * 1.04, paint(col, rough=0.3, coat=0.5))
        for a, b, m in ((2.12, 2.32, '#fff6e2'), (1.86, 2.02, col2), (-3.40, -3.10, col), (-3.02, -2.90, '#fff6e2')): plank([(a, 0, 0.12), (b, 0, 0.12)], W_ + 0.03, T_ + 0.03, paint(m, rough=0.35, coat=0.4), s=2)
        G.bell((c[0] - 0.02, -0.06, c[2] - 0.05), 0.17)
        # where a boot goes in
        le = felt('#a4552f', sheen=0.3); box((-0.15, 0, 0.245), (1.5, 0.50, 0.05), clay('#54506c', rough=0.7, sss=0), bev=0.02); tube([(0.42, -0.36, 0.14), (0.40, -0.36, 0.40), (0.36, -0.20, 0.62), (0.36, 0.20, 0.62), (0.40, 0.36, 0.40), (0.42, 0.36, 0.14)], 0.13, le, n=12, s=5, flat=(1, 0.40), side=(1, 0, 0)); box((0.42, -0.40, 0.36), (0.26, 0.06, 0.20), brass(), bev=0.03); box((0.42, -0.425, 0.36), (0.14, 0.05, 0.09), clay('#8a4a2a', sss=0), bev=0.01)
        tube([(-0.92, -0.30, 0.20), (-1.02, -0.26, 0.42), (-1.06, 0, 0.50), (-1.02, 0.26, 0.42), (-0.92, 0.30, 0.20)], 0.09, le, n=10, s=5, flat=(1, 0.45), side=(0.2, 0, 1))


def skis():
    """Room for two, if they dance."""
    ski(-0.16, 0.42, '#2f86d6', '#ffc93a'); ski(0.0, -0.42, RED, '#2f86d6'); return {'feet': pic((-0.1, 0, 0.26))}


def fatwheel(c, R, w, col, hub=RED):
    with at(m=basis(c, (0, -1, 0), (0, 0, 1))): lathe([(0, -w), (R * 0.72, -w), (R * 0.94, -w * 0.72), (R, -w * 0.2), (R, w * 0.2), (R * 0.94, w * 0.72), (R * 0.72, w), (0, w)], gloss(col, rough=0.32, coat=0.4), n=44, s=3); ball((0, 0, w * 0.92), (R * 0.48, R * 0.48, w * 0.24), gloss(hub, rough=0.22), n=24, m=14); ball((0, 0, w * 1.14), (R * 0.19, R * 0.19, w * 0.14), steel(), n=14, m=10)


def horn(c, k=1.0, yaw=0.0):
    """Squeeze the red end. It looks along +X."""
    b = brass()
    with at(c, (0, -0.22, yaw), k):
        ball((-0.40, 0, 0.0), (0.27, 0.22, 0.22), clay('#e8413a', rough=0.45, sss=0, lumps=0.5), n=26, m=18); tube([(-0.17, 0, 0), (0.10, 0, 0)], 0.085, b, n=14)
        with at(m=basis((0.05, 0, 0), (1, 0, 0), (0, 0, 1))): lathe([(0.075, 0.0), (0.085, 0.22), (0.13, 0.42), (0.24, 0.56), (0.35, 0.62), (0.37, 0.60), (0.24, 0.52), (0.10, 0.34), (0.0, 0.30)], b, n=36, s=4)


def board():
    """Five layers of coloured wood, like a real one. And a horn."""
    z = 0.82; P = [(-2.02, 0, z + 0.42), (-1.72, 0, z + 0.20), (-1.32, 0, z + 0.02), (-0.8, 0, z - 0.02), (0, 0, z - 0.03), (0.8, 0, z - 0.02), (1.32, 0, z + 0.02), (1.72, 0, z + 0.20), (2.02, 0, z + 0.42)]; W_ = [0.62, 1.04, 1.18, 1.20, 1.20, 1.20, 1.18, 1.04, 0.62]
    C = np.array(P, float); n = np.stack([-np.gradient(C[:, 2]), np.zeros(9), np.gradient(C[:, 0])], 1); n /= np.linalg.norm(n, axis=1)[:, None]
    for i, col in enumerate(('#2aa7a0', '#fff1d2', '#ffc93a', '#fff1d2', '#ef4f5f')): plank(C + n * (i * 0.062 - 0.10), np.array(W_) + (0.03 if i % 2 == 0 else 0.0), 0.074, paint(col, rough=0.35, coat=0.4), s=6)
    plank((C + n * 0.185)[1:-1], np.array(W_)[1:-1] - 0.10, 0.03, felt('#4d4a78', fuzz=1.5), s=6)
    for x in (-1.16, 1.16):
        box((x, 0, z - 0.20), (0.62, 0.62, 0.12), steel(), bev=0.03); tube([(x, 0, z - 0.22), (x, 0, 0.44)], [0.20, 0.13], steel(), n=14, s=2); tube([(x, -0.62, 0.38), (x, 0.62, 0.38)], 0.10, steel(), n=12)
        for y in (0.52, -0.52): fatwheel((x, y, 0.38), 0.38, 0.23, '#ffc93a')
    with at((1.52, -0.36, z + 0.42), (0, -0.30, 0)): tube([(0, 0, -0.30), (0, 0, 0.12)], 0.06, steel(), n=10); horn((0.05, 0, 0.22), 0.92, yaw=-0.18)
    return {'feet': pic((0, 0, z + 0.18))}


def mug(c, rot, k, col, drink='#7a3f22'):
    with at(c, rot, k): lathe([(0, 0), (0.30, 0), (0.34, 0.05), (0.36, 0.35), (0.35, 0.72), (0.33, 0.75), (0.30, 0.72), (0.30, 0.60), (0, 0.60)], gloss(col, rough=0.18), n=36, s=2); ball((0, 0, 0.60), (0.30, 0.30, 0.03), gloss(drink, rough=0.08), n=24, m=8); tube([(0.33, 0, 0.60), (0.56, 0, 0.60), (0.58, 0, 0.30), (0.35, 0, 0.18)], 0.060, gloss(col, rough=0.18), n=12, s=6)


@cached
def ream(hexs):
    """The edge of many sheets."""
    n = Nodes('ream'); L = n.loc(); z = n.add('SeparateXYZ', {0: L}).outputs[2]; g = n.noise(n.scaled(L, (1.2, 1.2, 30)), 1.0, 2, 0.6); q = n.m1('FRACT', n.m1('ADD', n.m1('MULTIPLY', z, 38.0), n.m1('MULTIPLY', g, 0.9))); c = n.blend(n.m1('MULTIPLY', n.m1('LESS_THAN', q, 0.26), 0.55), lin(hexs), lin('#b9a88c')); n.set(color=c, rough=0.95, spec=0.1); return n.m


def tower(lean):
    """Chapter one. The mug was there first."""
    rnd = random.Random(8); H = 7.05; z = 0.0; pp = [ream(q) for q in ('#fffcf4', '#fbf1da', '#fff8e6', '#f6ecd6')]; sway = lambda q: lean * 0.50 * q ** 1.7 + 0.045 * sin(q * 11.0) * (1 - q * 0.6); up = lambda q: math.atan2(sway(min(1.0, q + 0.04)) - sway(max(0.0, min(1.0, q + 0.04) - 0.08)), 0.08 * H)
    W_, D_ = 1.66, 1.30; i = 0; special = {9: '#ea4432', 22: '#2aa7a0', 35: '#ffc93a', 47: '#8f6fe8'}
    while z < H:
        h = rnd.choice((0.07, 0.09, 0.09, 0.12, 0.15)); q = (z + h / 2) / H; c = v3(sway(q) + rnd.uniform(-0.045, 0.045), rnd.uniform(-0.04, 0.04), z + h / 2); r = (rnd.uniform(-0.02, 0.02), up(q) + rnd.uniform(-0.012, 0.012), rnd.uniform(-0.09, 0.09))
        if i in special: box(c, (W_ + 0.12, D_ + 0.12, h), felt(special[i], sheen=0.6), bev=0.02, rot=r)
        else: box(c, (W_ + rnd.uniform(-0.05, 0.05), D_, h * 0.90), pp[i % 4], bev=0.012, rot=r)
        z += h; i += 1
    # some of it wants to get out
    def loose(q, x, w, out, drop, turn, seed):
        g = random.Random(seed); a = g.uniform(0, 6)
        with at((sway(q) + x, -D_ / 2 + 0.06, q * H), (0, up(q), turn)): sheet(lambda u, v: v3((u - 0.5) * w, -out * sin(PI / 2 * min(1.0, (1 - v) * 2.2)) - 0.05 * sin(3.4 * u + a) * (1 - v), -drop * max(0.0, (1 - v) - 0.18) ** 1.15 - 0.03 * sin(4 * u + a)), 12, 16, image('novelist-page', rough=0.9), thick=0.012)
    loose(0.40, -0.20 - 0.10 * lean, 1.05, 0.26, 1.35, 0.10, 1); loose(0.74, 0.26 - 0.10 * lean, 0.95, 0.24, 1.15, -0.12, 4); loose(0.17, 0.32, 0.85, 0.22, 0.95, -0.05, 7)
    a = up(1.0); top = v3(sway(1.0), 0, H + 0.03); d = v3(sin(a), 0, cos(a)); mug(top + v3(0.16 * lean, -0.10, 0) + d * 0.02, (0, a + 0.16 * lean, 0.5 if lean > 0 else PI - 0.5), 0.92, '#e0523f')
    c = top + v3(0.16 * lean, -0.10, 0) + d * 0.62; tube([c, c + v3(0.16 * lean, 0, 0.16), c + v3(0.36 * lean, 0, 0.20)], [0.13, 0.10, 0.07], gloss('#7a3f22', rough=0.08), n=12, s=5); ball(c + v3(0.52 * lean, -0.02, 0.30), 0.060, gloss('#7a3f22', rough=0.08), n=12, m=8)


def page():
    """412, on its way to the river."""
    with at((0, 0, 0), (0.10, 0.42, -0.24)): sheet(lambda u, v: v3((u - 0.5) * 1.02 + 0.10 * sin(v * 3.0), 0.17 * sin(v * 5.2 + 0.5) + 0.12 * sin(u * 3.6 + 0.4) - 0.55 * max(0.0, u + v - 1.45) ** 1.3, (v - 0.5) * 1.26 - 0.20 * max(0.0, u + v - 1.5)), 26, 30, image('novelist-page', rough=0.9, glow=0.08), thick=0.022)


def curls(P, R, r, mat, seed=0, turns=1.35):
    """A small round curl of wool at each place."""
    g = random.Random(seed); t = np.linspace(0, TAU * turns, 20); L = []
    for p in P: M = np.array(Euler((g.uniform(-1.0, 1.0), g.uniform(-1.0, 1.0), g.uniform(0, 6.2))).to_matrix()); q = R * g.uniform(0.75, 1.25); L.append(np.stack([np.cos(t) * q, np.sin(t) * q, (t / TAU - turns / 2) * r * 1.8], 1) @ np.array(((1, 0, 0), (0, 0, 1), (0, -1, 0))) @ M.T + np.asarray(p, float))
    G.strands(L, [[r * 0.7, r, r, r * 0.7]] * len(L), mat, n=7, s=1)


def raincloud():
    """In a bad mood, but only about the weather. He does not like getting wet either."""
    ink_ = clay('#3d3a5c', rough=0.5, sss=0, lumps=0.3); B = [(0, 0, 0, 1.18), (-1.22, 0.12, -0.22, 0.86), (1.24, 0.12, -0.26, 0.82), (-0.70, 0.24, 0.62, 0.74), (0.62, 0.24, 0.66, 0.80), (-1.86, 0.10, -0.52, 0.46), (1.86, 0.10, -0.54, 0.44), (-0.62, -0.10, -0.60, 0.62), (0.66, -0.10, -0.62, 0.62)]
    def coat(V, N):
        q = Coat(V, '#c3cbdd'); q.lay((0.25 - V[:, 2]) / 1.5, '#8f9abc', 0.85); q.lay((-0.55 - V[:, 2]) / 0.5, '#7883ad', 0.6)
        for s in (-1, 1): q.egg((0.66 * s, -1.02, -0.26), (0.30, 0.45, 0.20), '#ff9aa2', 0.9, 0.75)
        return q
    with press(coat, voxel=0.055, smooth=3, lint=(15000, 0.10), wild=0.55, r=0.008) as p:
        for x, y, z, r in B: ball((x, y, z), (r, r * 0.86, r * 0.90), None, n=30, m=20)
    me = p.o.data; n = len(me.vertices); V, N = np.zeros(n * 3, np.float32), np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', V); me.vertices.foreach_get('normal', N); V, N = V.reshape(-1, 3), N.reshape(-1, 3); face = ((V[:, 0] / 0.98) ** 2 + ((V[:, 2] + 0.02) / 0.86) ** 2 < 1) & (N[:, 1] < -0.2)
    g = np.random.default_rng(4); hatted = ((V[:, 0] - 0.66) ** 2 + (V[:, 1] + 0.06) ** 2 < 0.96 ** 2) & (V[:, 2] > 0.62); ok = np.where(~face & ~hatted & (N[:, 1] < 0.55))[0]; k = g.choice(ok, 820, replace=False)
    for hexs, cut in (('#d3daea', V[k, 2] > 0.15), ('#aab4d0', (V[k, 2] <= 0.15) & (V[k, 2] > -0.45)), ('#8e99bf', V[k, 2] <= -0.45)): curls((V + N * 0.025)[k][cut], 0.082, 0.040, G.wool(hexs), seed=3)
    see = ahead(p.o)
    for s in (-1, 1):
        eye(see(0.285 * s, 0.105) + v3(0, 0.12, 0), 0.30, (0.10 * s, -1, 0.0), (0.40, -1, -0.06), lid=0.50, lidc='#b4bdd8', iris=('#8ccdf4', '#4a8ad8'), pupil=0.54)
        y0 = see(0.32 * s, 0.42)[1] - 0.09; tube([(s * lerp(0.10, 0.55, u), y0 + 0.12 * u * u, 0.415 + (0.03 if s > 0 else -0.02) + 0.055 * sin(PI * u) + 0.02 * u) for u in np.linspace(0, 1, 6)], [0.055, 0.085, 0.078, 0.045], felt('#6a739c'), n=16, s=6)
    ball(see(0.04, -0.09, 0.05), (0.165, 0.15, 0.145), felt('#f29aa6'), n=20, m=14); y0 = see(0.05, -0.40)[1] - 0.03; tube([(0.05 + 0.23 * u, y0 + 0.05 * u * u, -0.455 + 0.105 * (1 - u * u) + 0.02 * u) for u in np.linspace(-1, 1, 11)], [0.024, 0.042, 0.046, 0.042, 0.024], ink_, n=8, s=2)
    # a rain hat, the long side to the back
    y, y2 = gloss('#ffc62e', rough=0.34, coat=0.4), gloss('#eba41e', rough=0.35)
    def hat(u, v, up=0.0):
        a = u * TAU; b = 0.5 + 0.5 * cos(a - 0.5); h = min(1.0, v / 0.55); f = max(0.0, (v - 0.55) / 0.45); R = 0.55 * sin(h * PI / 2) ** 0.85 + (0.40 + 0.20 * b) * f + up; z = 0.54 * cos(h * PI / 2) ** 0.80 - (0.17 + 0.20 * b) * f ** 1.25 + 0.030 * sin(a * 5 + 1) * f + up
        return v3(cos(a) * R, sin(a) * R, z)
    with at((0.62, -0.06, 1.13), (0.20, 0.26, 0.0), 1.0):
        sheet(hat, 72, 30, y, closed=True, thick=0.045); ring([hat(q, 1.0) for q in np.linspace(0, 1, 48, endpoint=False)], 0.034, y2, s=1, side=(0, 0, 1)); ring([hat(q, 0.555, 0.014) for q in np.linspace(0, 1, 40, endpoint=False)], 0.028, y2, s=1, side=(0, 0, 1)); ball((0, 0, 0.545), (0.075, 0.075, 0.05), y2, n=14, m=10)
        for q in range(6): tube([hat((q + 0.5) / 6, v, 0.004) for v in np.linspace(0.04, 0.54, 9)], 0.011, y2, n=6, s=1)


def yarnball():
    """Mostly red. The yellow is still trying."""
    from critters import bounce
    bounce((v3(3, -3, -3), (-1, 1, 1), 4)); r, y = [], []; ball((0, 0, 0), 0.62, felt('#c93a30'), n=30, m=20); D = [(0.2, 0.9, 0.5), (1, 0.2, -0.2), (-0.4, 0.5, 1), (0.8, 0.8, 0.6), (-0.9, 0.2, 0.5), (0.15, -0.3, 1), (0.9, -0.25, 0.65), (-0.75, -0.35, 0.8), (0.55, -0.65, -0.55)]
    for b, d in enumerate(D):
        M = np.array(basis((0, 0, 0), d))[:3, :3]; q = 0.615 + 0.019 * b; m = 6 if b < 7 else 5
        for j in range(m): o = (j - (m - 1) / 2) * 0.098; c = sqrt(q * q - o * o); a = np.linspace(0, TAU * 0.995, 30) + b; (y if b in (1, 5, 7) else r).append(np.stack([np.cos(a) * c, np.sin(a) * c, np.full(30, o)], 1) @ M.T)
    G.strands(r, [0.054] * len(r), G.wool('#ea4338'), n=8, s=1); G.strands(y, [0.054] * len(y), G.wool('#ffc93a'), n=8, s=1)
    tube([unit(v3(0.2, -0.9, 0.62)) * 0.79, unit(v3(0.55, -0.75, 0.42)) * 0.82, unit(v3(0.72, -0.72, 0.05)) * 0.83, unit(v3(0.55, -0.80, -0.30)) * 0.84, unit(v3(0.25, -0.92, -0.32)) * 0.85, unit(v3(0.12, -0.98, -0.08)) * 0.86], 0.052, G.wool('#ffc93a'), n=8, s=6)


# ---------- tea ----------

@cached
def sugar(): n = Nodes('sugar'); g = n.noise(n.loc(), 60, 3, 0.7); n.set(color=lin('#ffffff'), rough=0.8, glow=0.28, glowc=lin('#fff6f0'), normal=n.bump(g, 0.01, 0.6)); return n.m


@cached
def tea():
    n = Nodes('tea'); c = n.ramp(n.m1('MULTIPLY', n.add('SeparateXYZ', {0: n.loc()}).outputs[2], 1.0), [(0.1, '#a82a12'), (0.5, '#d8501c'), (0.95, '#f0822e')]); n.set(color=c, rough=0.08, coat=0.8, coatr=0.04, glow=0.22, glowc=c); return n.m


def teaglass(c, k=1.0, spoon=0):
    """The kind with a waist."""
    w = gloss('#fffaf0', rough=0.15)
    with at(c, (0, 0, 0), k):
        lathe([(0, 0.02), (0.45, 0.02), (0.70, 0.12), (0.73, 0.15), (0.45, 0.07), (0, 0.06)], w, n=40); ring([(cos(a) * 0.715, sin(a) * 0.715, 0.145) for a in np.linspace(0, TAU, 36, endpoint=False)], 0.026, gloss('#ea4432', rough=0.2), s=1, side=(0, 0, 1))
        lathe([(0, 0.08), (0.30, 0.08), (0.37, 0.16), (0.39, 0.36), (0.27, 0.62), (0.29, 0.80), (0.345, 0.98), (0, 0.98)], tea(), n=36, s=3); lathe([(0.350, 0.97), (0.40, 1.16), (0.43, 1.16), (0.385, 0.95)], gloss('#e6f6fa', rough=0.08, coat=1.0), n=36); tube([(-0.26, -0.30, 0.24), (-0.27, -0.30, 0.42), (-0.20, -0.215, 0.60)], [0.02, 0.035, 0.015], gloss('#ffffff', rough=0.05), n=6, s=4)
        if spoon: tube([(0.10, -0.05, 0.90), (0.42 * spoon, -0.08, 1.52)], 0.030, brass(), n=8); ball((0.44 * spoon, -0.08, 1.58), (0.07, 0.03, 0.10), brass(), n=12, m=8)


def bigkettle(k=1.0):
    """Red as a fire engine, and nearly as big. A bird sits on the spout and whistles."""
    m, blk, w = gloss('#e0392b', rough=0.12, coat=1.0), gloss('#33253c', rough=0.28), gloss('#fff3df', rough=0.2)
    with at(k=k):
        lathe([(0, 0), (1.02, 0.0), (1.14, 0.10), (1.17, 0.42), (1.02, 0.95), (0.72, 1.28), (0.55, 1.36), (0.5, 1.36)], m, n=64, s=4); ring([(cos(a) * 1.115, sin(a) * 1.115, 0.10) for a in np.linspace(0, TAU, 60, endpoint=False)], 0.045, blk, s=1, side=(0, 0, 1))
        tube([(0.92, 0, 0.40), (1.32, 0, 0.60), (1.50, 0, 1.06), (1.74, 0, 1.36)], [0.27, 0.23, 0.17, 0.145], m, n=20, caps=(1, 0.1), s=7); tube([(1.70, 0, 1.31), (1.77, 0, 1.40)], 0.165, blk, n=18, s=2)
        lathe([(0.56, 1.34), (0.57, 1.40), (0.36, 1.51), (0, 1.55)], m, n=36, s=2); ball((0, 0, 1.66), 0.15, blk, n=20, m=14)
        for q in (-1, 1): ball((0.74 * q, 0, 1.20), (0.12, 0.10, 0.10), blk, n=14, m=10)
        tube([(-0.76, 0, 1.20), (-0.70, 0, 1.86), (-0.40, 0, 2.20), (0.40, 0, 2.20), (0.70, 0, 1.86), (0.76, 0, 1.20)], [0.055, 0.060, 0.070, 0.070, 0.060, 0.055], blk, n=12, s=8); tube([(-0.40, 0, 2.20), (0, 0, 2.235), (0.40, 0, 2.20)], 0.115, wood('#c98a50', axis=0), n=16, s=5)
        # daisies on the enamel
        for a, z, r in ((-100, 0.42, 0.17), (-62, 0.66, 0.13), (-135, 0.72, 0.13), (-28, 0.36, 0.13), (-160, 0.34, 0.13), (-88, 0.96, 0.10)):
            a = rad(a); R = np.interp(z, [0.10, 0.42, 0.95, 1.28], [1.14, 1.17, 1.02, 0.72]); p = v3(cos(a) * R, sin(a) * R, z); d = unit(v3(cos(a), sin(a), 0.05 + 0.9 * max(0, z - 0.42)))
            with at(m=basis(p, d)): [ball((cos(b) * r * 0.62, sin(b) * r * 0.62, 0), (r * 0.42, r * 0.42, 0.018), w, n=12, m=6) for b in np.linspace(0, TAU, 6, endpoint=False)]; ball((0, 0, 0.008), (r * 0.36, r * 0.36, 0.026), brass(), n=12, m=6)
        # the whistle
        y = gloss('#ffc93a', rough=0.2)
        with at((1.80, 0, 1.52), (0, 0.18, 0), 0.92): ball((0, 0, 0), (0.17, 0.125, 0.13), y, n=20, m=14); ball((0.13, 0, 0.13), 0.105, y, n=18, m=12); tube([(0.21, 0, 0.13), (0.33, 0, 0.17)], [0.045, 0.008], clay('#ff7a2e', sss=0), n=8, s=1); tube([(0.21, 0, 0.11), (0.31, 0, 0.07)], [0.038, 0.008], clay('#ff7a2e', sss=0), n=8, s=1); ball((0.16, -0.092, 0.16), 0.022, bead(), n=8, m=6); tube([(-0.14, 0, 0.02), (-0.32, 0, 0.13)], [0.08, 0.035], y, n=10, s=2); ball((-0.01, -0.11, 0.01), (0.10, 0.03, 0.065), gloss('#f0982a', rough=0.25), n=12, m=8)


def teacart():
    """For the way. There is enough for the whole street."""
    with at((-0.20, 0, 0)): return teacart_(wood('#d79a58', axis=0, rough=0.32, coat=0.4), brass(), 2.42, 0.98)


def teacart_(w, b, hi, lo):
    for z, d in ((lo, 1.36), (hi, 1.44)):
        box((0.10, 0, z), (3.76, d, 0.14), w, bev=0.05); [tube([(-1.74, s * (d / 2 - 0.04), z + 0.26), (1.94, s * (d / 2 - 0.04), z + 0.26)], 0.040, b, n=10) for s in (-1, 1)]; [ball((x, s * (d / 2 - 0.04), z + 0.20), (0.035, 0.035, 0.13), b, n=10, m=6) for s in (-1, 1) for x in np.linspace(-1.1, 1.3, 5)]
    for y in (0.66, -0.68):
        tube([(1.90, y, 0.55), (1.90, y, hi + 0.36)], 0.075, b, n=12, s=2); ball((1.90, y, hi + 0.42), 0.12, b, n=16, m=10)
        tube([(-1.70, y, 0.55), (-1.70, y, hi + 0.10), (-1.82, y, hi + 0.74), (-2.16, y, hi + 0.98)], 0.075, b, n=12, s=6)
    tube([(-2.18, -0.86, hi + 1.0), (-2.18, 0.84, hi + 1.0)], 0.125, wood('#b5653a', axis=1), n=16, s=4)
    out = {}
    for y in (0.80, -0.92):
        tube([(-1.30, y * 0.9, 0.62), (1.50, y * 0.9, 0.62)], 0.06, b, n=10)
        for x in (-1.30, 1.50): q = cartwheel((x, y, 0.60), 0.60, spokes=8, a0=0.3 + x + y); out['left' if x < 0 else 'right'] = q
    # below: glasses, sugar, half a lemon
    for i, x in enumerate((-1.12, -0.26)): teaglass((x, -0.10 - 0.05 * i, lo + 0.07), 0.62, spoon=(-1, 1)[i])
    with at((0.74, -0.12, lo + 0.07), (0, 0, 0), 0.92):
        lathe([(0, 0), (0.26, 0), (0.30, 0.06), (0.46, 0.22), (0.50, 0.44), (0.46, 0.46), (0.42, 0.30), (0, 0.24)], gloss('#2f86d6', rough=0.16), n=40, s=3); [ball((cos(a) * 0.475, sin(a) * 0.475, 0.30), (0.05, 0.05, 0.055), gloss('#fff6ea'), n=10, m=6) for a in np.linspace(0, TAU, 14, endpoint=False)]; g = random.Random(3); sg = sugar()
        for x, y, z in ((-0.22, -0.18, 0.42), (0.05, -0.24, 0.44), (0.26, -0.08, 0.42), (-0.10, 0.10, 0.46), (0.18, 0.14, 0.44), (-0.08, -0.12, 0.64), (0.14, -0.06, 0.63), (0.02, -0.02, 0.83)): box((x, y, z), (0.21, 0.21, 0.21), sg, bev=0.03, rot=(g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(-.8, .8)))
    with at((1.48, -0.22, lo + 0.07), (0, 0, 0), 0.9): ball((0, 0, 0.18), (0.24, 0.24, 0.20), gloss('#ffd83a', rough=0.35), n=22, m=14); ball((0.0, -0.13, 0.26), (0.19, 0.12, 0.15), clay('#fff2a8', sss=0.1), n=18, m=12, rot=(0.5, 0, 0))
    # above: one glass, and what it comes out of
    teaglass((-1.32, -0.18, hi + 0.07), 0.78, spoon=-1)
    with at((0.22, 0.02, hi + 0.06), (0, -0.03, 0)): bigkettle(1.20); out['steam'] = pic((2.32, 0, 1.92))
    # a tea towel
    ck = cloth('#fffaf0', '#ea4432', 'check', (5, 6)); sheet(lambda u, v: v3(-0.62 + 0.98 * u + 0.03 * sin(v * 5), -0.70 - 0.085 * sin(PI * min(1.0, v * 3.2) / 2) - 0.035 * sin(u * 9 + 0.6) * v, hi + 0.30 + 0.03 * sin(PI * min(1, v * 4)) - 0.70 * v - 0.07 * u * v), 22, 16, ck, thick=0.03)
    return out


# ---------- the piano comes too ----------

def upright():
    """Half a piano, on a board with wheels. The keys are on the left; he can sit there or walk."""
    with at((-0.36, 0, 0)): return upright_()


def upright_():
    kw = dict(dark='#712a1e', rough=0.24, coat=0.55); wz, wx, wy = wood('#b54c38', axis=2, **kw), wood('#b54c38', axis=0, **kw), wood('#c25840', axis=1, **kw); gold, out = brass(), {}; L, D, H, base = 3.10, 1.62, 4.92, 0.98
    pw = wood('#dba35c', axis=0); [box((0.18, y, 0.80), (4.30, 0.60, 0.18), pw, bev=0.05) for y in (-1.10, -0.44, 0.22, 0.88)]; [box((x, -0.05, 0.66), (0.30, 2.50, 0.14), pw, bev=0.04) for x in (-1.35, 1.72)]
    for y in (1.05, -1.40):
        for x in (-1.35, 1.72): q = cartwheel((x, y, 0.56), 0.56, spokes=8, a0=0.5 * x + y); out['left' if x < 0 else 'right'] = q
    with at((0.70, 0.10, base - 0.09), (0, 0, -rad(61))):
        box((0, D / 2 - 0.4, 0.16), (L + 0.20, D + 0.20, 0.32), wx, bev=0.08); box((0, D / 2 - 0.4, H / 2 + 0.1), (L, D, H - 0.3), wz, bev=0.06); box((0, D / 2 - 0.42, H + 0.05), (L + 0.34, D + 0.34, 0.22), wx, bev=0.09); y0 = -0.4
        for z0, z1 in ((0.55, 2.15), (3.10, 4.55)):      # the end that faces us
            for y in (y0 + 0.20, y0 + D - 0.20): box((L / 2 + 0.02, y, (z0 + z1) / 2), (0.12, 0.16, z1 - z0), wz, bev=0.04)
            for z in (z0 + 0.06, z1 - 0.06): box((L / 2 + 0.02, y0 + D / 2, z), (0.13, D - 0.3, 0.16), wy, bev=0.04)
        for z0, z1 in ((0.55, 2.35), (3.55, 4.60)):      # the front
            for x in (-L / 2 + 0.18, L / 2 - 0.18): box((x, y0 - 0.02, (z0 + z1) / 2), (0.16, 0.10, z1 - z0), wz, bev=0.03)
            for z in (z0, z1): box((0, y0 - 0.02, z), (L - 0.3, 0.10, 0.14), wx, bev=0.03)
        # keys, a few big ones
        kz = 2.98; box((0, y0 - 0.56, kz - 0.18), (L, 1.20, 0.34), wx, bev=0.08); iv, eb = gloss('#fff8e6', rough=0.14), gloss('#2a1a28', rough=0.12); n = 8; q = (L - 0.52) / n; x0 = -L / 2 + 0.26
        for x in (-1, 1): box((x * (L / 2 - 0.10), y0 - 0.56, kz + 0.14), (0.24, 1.20, 0.44), wy, bev=0.10)
        for i in range(n): box((x0 + (i + 0.5) * q, y0 - 0.66, kz + 0.10), (q - 0.045, 1.06, 0.26), iv, bev=0.045)
        for i in range(n - 1):
            if i % 7 not in (2, 6): box((x0 + (i + 1) * q, y0 - 0.44, kz + 0.29), (q * 0.52, 0.66, 0.22), eb, bev=0.045)
        box((0, y0 - 0.06, kz + 0.42), (L - 0.4, 0.14, 0.40), wx, bev=0.05); out['keys'] = pic((0, y0 - 0.70, kz + 0.24))
        box((0.05, y0 - 0.26, 3.72), (1.9, 0.46, 0.08), wx, bev=0.03)
        for s_ in (-1, 1):
            with at((0.05 + s_ * 0.50, y0 - 0.37, 4.46), (rad(-8), 0, rad(8) * -s_)): box((0, 0.03, 0), (0.98, 0.03, 1.36), paint('#fff8e8', rough=0.9), bev=0.01); card((0, 0, 0), 0.98, 1.36, image('p-score', rough=0.85))
        for x in (-0.24, 0.24): tube([(x, y0 + 0.05, 0.34), (x, y0 - 0.34, 0.32), (x, y0 - 0.60, 0.20)], [0.07, 0.08, 0.13], gold, n=10, flat=(1, 0.5), side=(1, 0, 0))
        for x in (-1, 1): lathe_at((x * (L / 2 - 0.18), y0 - 0.98, 0.06), [(0.0, 0.0), (0.17, 0.0), (0.21, 0.12), (0.12, 0.32), (0.18, 0.95), (0.23, 1.85), (0.14, 2.18), (0.21, 2.36), (0.21, 2.66), (0, 2.66)], wz)
        # where it has been
        with at(m=basis((L / 2 + 0.03, y0 + D / 2, 0), (1, 0, 0), (0, 0, 1))): stickers()
        with at((0.62, D / 2 - 0.42, H + 0.16), (0, 0, 0.62), 0.44): metro()
    return out


def lathe_at(c, prof, mat):
    with at(c): lathe(prof, mat, n=24, s=3)


def stickers():
    """On the end of the piano, seen from outside: +Y is up."""
    def disc(x, y, r, col, rim='#fffaf0', a=0.0):
        with at((x, y, 0.0), (0, 0, a)): lathe([(0, 0), (r, 0), (r, 0.016), (0, 0.016)], paint(rim, rough=0.6), n=36); lathe([(0, 0.016), (r * 0.86, 0.016), (r * 0.86, 0.024), (0, 0.024)], paint(col, rough=0.6), n=36)
    disc(-0.17, 1.72, 0.31, '#2f9fe0'); star_(-0.17, 1.72, 0.215, paint('#ffd23f', rough=0.6))
    disc(0.17, 1.02, 0.31, '#ff7f9a'); hearts(0.17, 1.01, 0.19, paint('#ffffff', rough=0.6))
    disc(0.10, 3.98, 0.36, '#ffd23f'); k = paint('#4a3a6a', rough=0.6); ball((0.02, 3.86, 0.03), (0.095, 0.075, 0.012), k, n=16, m=6, rot=(0, 0, 0.4)); box((0.105, 4.01, 0.032), (0.035, 0.32, 0.016), k, bev=0.004); box((0.175, 4.13, 0.032), (0.16, 0.075, 0.016), k, bev=0.004, rot=(0, 0, -0.35))


def star_(x, y, r, m):
    P = [(x + sin(j * PI / 5) * r * (1 if j % 2 == 0 else 0.48), y + cos(j * PI / 5) * r * (1 if j % 2 == 0 else 0.48), 0.030) for j in range(10)]; mk(P + [(x, y, 0.034)], [(j, 10, (j + 1) % 10)[::-1] for j in range(10)], m, smooth=False)


def hearts(x, y, r, m):
    t = np.linspace(0, TAU, 40, endpoint=False); P = [(x + r * 1.0 * sin(q) ** 3, y + r * (0.81 * cos(q) - 0.31 * cos(2 * q) - 0.12 * cos(3 * q) - 0.06 * cos(4 * q)), 0.030) for q in t]; mk(P + [(x, y - 0.02, 0.032)], [(j, (j + 1) % 40, 40)[::-1] for j in range(40)], m, smooth=False)


def metro():
    """The metronome, small. It nods."""
    w, d = wood('#c57a42', rough=0.35), wood('#8a4a30')
    with at((0, 0, 0), (0, 0, PI / 4)): lathe([(0, 0), (0.80, 0), (0.80, 0.16), (0, 0.16)], d, n=4, smooth=False, bev=0.03); lathe([(0, 0.16), (0.68, 0.16), (0.36, 1.92), (0, 1.92)], w, n=4, smooth=False, bev=0.04); lathe([(0.40, 1.90), (0.40, 1.98), (0.05, 2.18), (0, 2.18)], d, n=4, smooth=False, bev=0.02)
    for r in (0, PI / 2):
        with at((0, 0, 0), (0, 0, r)), at((0, -0.462, 0.40), (-0.129, 0, 0)): slab([(-0.28, 0), (0.28, 0), (0.18, 1.32), (-0.18, 1.32)], 0.03, paint('#fff3d8', rough=0.7), y=-0.02, bev=0.005); tube([(0, -0.05, 0.0), (0.26, -0.05, 1.62)], 0.040, brass(), n=8, s=1); box((0.14, -0.06, 0.92), (0.26, 0.10, 0.22), brass(), bev=0.03, rot=(0, 0.16, 0))


# ---------- the plant with the teeth goes for a walk ----------

def wagon():
    """A little red wagon, with a drawbar to the right. Returns where one pulls."""
    r, w = gloss('#ea4432', rough=0.2, coat=0.8), gloss('#fff6e6', rough=0.25); L, D, z0, z1 = 3.30, 1.96, 0.62, 1.42
    for y in (0.90, -1.02):
        for x in (-1.05, 1.05): fatwheel((x, y, 0.47), 0.47, 0.19, '#51536b', hub='#fff3df')
    [box((x, 0, 0.50), (0.30, 1.7, 0.16), steel(), bev=0.04) for x in (-1.05, 1.05)]; box((0, 0, z0 + 0.06), (L - 0.1, D - 0.1, 0.12), r, bev=0.04)
    for s in (-1, 1): box((0, s * (D / 2 - 0.05), (z0 + z1) / 2), (L, 0.10, z1 - z0), r, bev=0.045); box((s * (L / 2 - 0.05), 0, (z0 + z1) / 2), (0.10, D, z1 - z0), r, bev=0.045)
    ring([(x, y, z1) for x, y in ((-L / 2 + 0.05, -D / 2 + 0.05), (0, -D / 2 + 0.05), (L / 2 - 0.05, -D / 2 + 0.05), (L / 2 - 0.05, 0), (L / 2 - 0.05, D / 2 - 0.05), (0, D / 2 - 0.05), (-L / 2 + 0.05, D / 2 - 0.05), (-L / 2 + 0.05, 0))], 0.085, r, n=12, s=1, side=(0, 0, 1))
    box((0, -D / 2 - 0.012, 0.98), (L - 0.34, 0.03, 0.10), w, bev=0.01); [flower_((x, -D / 2 - 0.03, 0.98), q) for x, q in ((-1.0, 0.19), (0.0, 0.19), (1.0, 0.19))]
    a, b, c = v3(1.62, -0.25, 0.62), v3(2.10, -0.30, 0.66), v3(3.05, -0.36, 1.86); tube([a, b, lerp(b, c, 0.5), c], 0.075, clay('#4a4566', rough=0.4, sss=0), n=12, s=5); d = unit(c - b); n = unit(np.cross(d, (0, 1, 0)))
    ring([c + d * (0.20 + 0.20 * cos(q)) * 1.0 - v3(0, 0.27 * sin(q), 0) + n * 0.11 * sin(q) for q in np.linspace(0, TAU, 20, endpoint=False)], 0.065, clay('#4a4566', rough=0.4, sss=0), n=10, s=2); return pic(c + d * 0.38)


def leafy(base, way, l, w, col, face=(0, 1, 0), droop=0.12):
    """A leaf with a point, folded along the middle."""
    with at(m=basis(base, way, face)):
        sheet(lambda u, v: v3((u - 0.5) * 2 * w * (sin(PI * v ** 0.80) ** 0.85 + 0.015), -droop * v * v * l + 0.26 * abs(u * 2 - 1) ** 1.6 * w * sin(PI * v) - 0.05, v * l), 13, 19, felt(col, fuzz=0.7), thick=0.055)
        tube([(0, -droop * v * v * l - 0.085, v * l) for v in np.linspace(0.02, 0.94, 8)], [0.036, 0.012], felt('#d6f08a'), n=6, s=2)


def flower_(c, r):
    with at(m=basis(c, (0, -1, 0), (0, 0, 1))): [ball((cos(b) * r * 0.60, sin(b) * r * 0.60, 0), (r * 0.44, r * 0.44, 0.022), gloss('#fff6e6', rough=0.25), n=12, m=6) for b in np.linspace(0, TAU, 5, endpoint=False) + PI / 2]; ball((0, 0, 0.012), (r * 0.38, r * 0.38, 0.032), brass(), n=14, m=8)


TRAP = [dict(h=(0.62, -0.30, 6.02), gape=0.10, turn=0.72, nod=0.05, tilt=0.05, eyes='look', look=(0.35, 0.0), lids=0.36, cheeks=0.0, hands=((-1.30, 0.55), (0.75, 0.20)), mid=(-0.62, 0.10, 3.95)),
        dict(h=(0.50, -0.30, 5.62), gape=1.02, turn=0.74, nod=-0.16, tilt=0.0, eyes='wide', look=(0.20, 0.10), lids=0.0, cheeks=0.0, hands=((-1.00, 1.15), (1.30, 0.10)), mid=(-0.82, 0.10, 3.75)),
        dict(h=(0.36, -0.30, 5.92), gape=0.02, turn=0.66, nod=0.10, tilt=-0.13, eyes='squeeze', look=(0.0, 0.0), lids=0.3, cheeks=1.0, hands=((-0.90, 0.80), (0.72, 0.80)), mid=(-0.72, 0.10, 3.90))]


def plant(i):
    """0 the mouth is shut, 1 wide open, 2 full. It goes to work as a dustbin."""
    import plants as pl
    q = TRAP[i]; out = {'pull': wagon()}; g1, g2 = '#62c355', '#80da6c'; z = 2.30
    with at((-0.42, 0.04, 0.74)): pl.pot((0, 0, 0), 0.98, z - 0.74, '#e07a48'); ring([(cos(a) * 1.085, sin(a) * 1.085, (z - 0.74) * 0.885) for a in np.linspace(0, TAU, 44, endpoint=False)], 0.05, G.wool('#fff3d8'), s=1, side=(0, 0, 1))
    o = v3(-0.42, 0.04, z - 0.10)
    for a, l, w in ((-1.30, 1.55, 0.42), (1.28, 1.60, 0.42), (0.55, 1.20, 0.36), (-0.62, 1.25, 0.36), (0.0, 0.95, 0.34)): leafy(o + v3(a * 0.22, -0.18 if abs(a) < 1 else 0.05, 0), (sin(a), -0.42, cos(a)), l * 1.08, w * 1.12, (g1, g2)[l > 1.3], droop=0.16)
    h = v3(*q['h']); t = q['turn']; k = 1.06; back = v3(-sin(t), cos(t), 0) * k; st = clay('#66bb50'); m = v3(*q['mid'])
    P = np.array([o, lerp(o, m, 0.55) + v3(0.12, 0, 0), m, h + back * 1.42 + v3(-0.05, 0, -0.62), h + back * 1.10 + v3(0, 0, -0.10)]); tube(P, [0.27, 0.24, 0.22, 0.25, 0.33], st, n=22, s=9)
    C = spline(P[:3], 8); e = C[len(C) * 3 // 5]
    for s, (x, up) in zip((-1, 1), q['hands']):      # these are hands, as far as it is concerned
        p = e + v3(0.10 * s, -0.12, 0); d = v3(x, -0.45, up); tube([e, p + unit(d) * 0.30], [0.12, 0.08], st, n=10, s=3); leafy(p + unit(d) * 0.18, d, 1.66, 0.56, (g2, g1)[s > 0], droop=0.10, face=(0, 1, 0.5))
    with at(h, (q['nod'], q['tilt'], t), k): pl.jaws(q['gape'], q['eyes'], q['look'], q['cheeks'], False, q['lids']); out['mouth'] = pic((0, -1.25, -0.10 if i != 1 else -0.30))
    # a flower behind its ear
    f = [(-1.00, 0.02, 0.44), (-0.98, 0.10, 0.62), (-0.90, 0.12, 0.72)][i]
    with at(h, (q['nod'], q['tilt'], t), k), at(m=basis(f, (-0.80, -0.52, 0.42), (0, 0, 1))):
        for b in np.linspace(0, TAU, 6, endpoint=False): ball((cos(b) * 0.21, sin(b) * 0.21, 0.04), (0.155, 0.155, 0.06), G.plush('#ff9fc0'), n=14, m=8)
        ball((0, 0, 0.09), (0.13, 0.13, 0.08), G.plush('#ffd84a'), n=14, m=8)
    return out


# ---------- a bowl for the whole family ----------

BX, BY, BZ, BC, SEA = 4.24, 2.50, 3.85, 5.56, 7.95


def bowl(a, w, up=0.0):
    """A point of the glass: a goes round (-90 degrees is in front of us), w from the bottom (-90) up."""
    e = 2 / 2.6; c, q = abs(cos(w)) ** e, np.sign(sin(w)) * abs(sin(w)) ** e; return v3((BX + up) * c * cos(a), (BY + up) * c * sin(a), BC + (BZ + up) * q)


def level(z): q = (z - BC) / BZ; return math.asin(np.sign(q) * abs(q) ** 1.3)


@cached
def water():
    """With the sun coming in from above."""
    n = Nodes('water'); L = n.loc(); h = n.m1('DIVIDE', n.m1('SUBTRACT', n.add('SeparateXYZ', {0: L}).outputs[2], 1.9), 6.1); g = n.noise(n.scaled(L, (1.5, 1.5, 0.16)), 1.0, 3, 0.55, 0.5)
    c = n.ramp(n.m1('ADD', h, n.m1('MULTIPLY', n.m1('SUBTRACT', g, 0.5), 0.55)), [(0.0, '#1f8fae'), (0.42, '#35b4c4'), (0.78, '#74dad2'), (1.05, '#c0f4e6')]); n.set(color=c, rough=0.9, glow=0.42, glowc=c, spec=0.05); return n.m


@cached
def pane(hex='#eafcff', mid=0.05, edge=0.7, p=2.4, glow=0.35):
    """Glass one can look through on the finished picture: hardly there in the middle, white at the edge."""
    n = Nodes('pane'); f = n.add('LayerWeight', {'Blend': 0.5}).outputs['Facing']; n.set(color=lin(hex), rough=0.12, spec=0.3, alpha=n.m1('ADD', mid, n.m1('MULTIPLY', n.m1('POWER', f, p), edge), clampd=True), glow=glow, glowc=lin(hex)); return n.m


@cached
def shine(k=0.7, soft=4.0):
    """A soft white patch: the window opposite, on the glass."""
    n = Nodes('shine'); sp = n.add('SeparateXYZ', {0: n.uv()}); e = lambda q, f: n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('MULTIPLY', q, 2.0), 1.0))), f, clampd=True)
    n.set(color=lin('#ffffff'), rough=0.5, alpha=n.m1('MULTIPLY', n.m1('MULTIPLY', e(sp.outputs[0], soft), e(sp.outputs[1], soft * 1.6)), k), glow=0.6, glowc=lin('#ffffff')); return n.m


PEBBLES = ('#ffb36b', '#ff8f8f', '#ffe08a', '#b9a5f0', '#8fd6f4', '#fff3df', '#f7a8d0', '#9fe0a8')


def weed(p, h, w, col, seed=0.0, face=(0, 1, 0)):
    """A ribbon of seaweed that thinks it is dancing."""
    p = v3(*p); m = felt(col, fuzz=0.7); q = lambda v: p + v3(0.24 * sin(v * 6.0 + seed) * (0.3 + v) * h * 0.30, 0.0, h * v); ph = np.linspace(0, 1, 13); tube([q(v) for v in ph], [w, w * 1.15, w * 1.1, w * 0.9, w * 0.25], m, n=12, s=3, flat=(1, 0.30), side=(1, 0, 0.0)); tube([q(v) + v3(0, -w * 0.32, 0) for v in ph[:-2]], [0.045, 0.015], felt(mix_(col), fuzz=0.7), n=6, s=2)


def mix_(hexs): return {'#3fae5a': '#8fdc7a', '#2f9a6a': '#76d09a', '#e8607a': '#ffb0b8'}[hexs]


def castle(c, k=1.0):
    """Of sand, but it has a landlord."""
    a, b, r, dark = clay('#ffd08a', rough=0.7), clay('#ffe0ae', rough=0.7), clay('#f2647a', rough=0.45), clay('#5a4a7c', rough=0.6, sss=0)
    with at(c, (0, 0, 0.20), k):
        box((0, 0, 0.75), (1.7, 0.9, 1.5), a, bev=0.08); [box((x, -0.02, 1.58), (0.26, 0.92, 0.24), b, bev=0.04) for x in (-0.58, -0.08, 0.42)]
        for x, h, q in ((-1.0, 2.05, 0.50), (0.95, 2.80, 0.56)):
            with at((x, 0, 0)):
                lathe([(0, 0), (q * 1.08, 0), (q, 0.25), (q * 0.94, h - 0.1), (q * 1.14, h), (q * 1.14, h + 0.22), (0, h + 0.22)], a, n=32); lathe([(q * 1.26, h + 0.20), (q * 0.66, h + 0.80), (0.0, h + 1.55)], r, n=36, s=4); ball((0, -q * 0.90, h - 0.62), (0.13, 0.07, 0.20), dark, n=16, m=10)
                tube([(0, 0, h + 1.45), (0, 0, h + 2.05)], 0.030, dark, n=6); sheet(lambda u, v: v3(0.62 * u, 0.05 * sin(u * 6), h + 2.03 - 0.36 * (0.5 * u + v * (1 - u))), 10, 5, clay('#ffdc55', rough=0.6), thick=0.03)
        slab([(-0.34, 0), (0.34, 0), (0.34, 0.55), (0.22, 0.86), (0, 0.98), (-0.22, 0.86), (-0.34, 0.55)], 0.05, dark, y=-0.49, bev=0.02); ball((0, -0.50, 0.62), (0.09, 0.04, 0.09), brass(), n=12, m=8)


def fishcart():
    """Four wheels, three planks and a lifebelt, because one never knows."""
    w, w2 = wood('#d79a58', axis=0, rough=0.32, coat=0.4), wood('#a9683a', axis=0); out = {}; R = 0.86
    [box((0, y, 1.38), (7.3, 0.92, 0.26), w, bev=0.07) for y in (-0.98, 0.0, 0.98)]; [box((x, 0, 1.16), (0.42, 3.0, 0.22), w2, bev=0.05) for x in (-2.75, 2.75)]
    sq = lambda q: np.sign(q) * abs(q) ** 0.70; ball((0, 0, 1.82), (3.02, 1.66, 0.40), felt('#f04a3c', sheen=0.8), n=72, m=26, warp=rounded(0.70)); ring([(3.00 * sq(cos(a)), 1.64 * sq(sin(a)), 1.80) for a in np.linspace(0, TAU, 60, endpoint=False)], 0.075, G.wool('#ffd45a'), n=10, s=2, side=(0, 0, 1))      # a cushion: he is not made of glass, but his house is
    [tube([(x, -1.2, R), (x, 1.2, R)], 0.10, steel(), n=12) for x in (-2.75, 2.75)]
    for y in (1.35, -1.62):
        for x in (-2.75, 2.75): q = cartwheel((x, y, R), R, spokes=10, a0=0.2 + x * 0.3 + y); out['left' if x < 0 else 'right'] = q
    with at(m=basis((0.0, -1.60, 0.98), (0, -1, 0.10), (0, 0, 1))):
        for i in range(8): t = np.linspace(i / 8 * TAU, (i + 1) / 8 * TAU, 8); tube(np.stack([np.cos(t) * 0.50, np.sin(t) * 0.50, t * 0], 1), 0.215, gloss('#ea4432' if i % 2 else '#fff6e8', rough=0.3, coat=0.3), n=18, s=1, caps=(0.02, 0.02), flat=(1, 0.8), side=(0, 0, 1))
    tube([(-0.32, -1.50, 1.44), (0.0, -1.62, 1.52), (0.32, -1.50, 1.44)], 0.05, yarn('#fff3df'), n=8, s=4)
    # and a rope to pull it by
    tube([(3.55, -0.55, 1.38), (3.95, -0.70, 1.20), (4.20, -0.80, 0.80), (4.10, -0.92, 0.36), (3.82, -1.02, 0.14)], 0.085, yarn('#ffe2a8', twist=4), n=10, s=6); ball((3.80, -1.03, 0.16), 0.16, clay('#e8413a', rough=0.4, sss=0), n=16, m=10); ball((3.62, -0.52, 1.38), 0.15, brass(), n=16, m=10); return out


@cached
def surface():
    n = Nodes('surface'); g = n.noise(n.scaled(n.loc(), (1.2, 3.0, 1)), 1.6, 2, 0.5, 0.8); c = n.ramp(g, [(0.35, '#9fe8de'), (0.62, '#dffbf2')]); n.set(color=c, rough=0.15, glow=0.45, glowc=c, spec=0.3); return n.m


BRIM = 8.72


def rim(a0, a1):
    """The thick edge of the bowl, from a0 to a1."""
    w = level(BRIM); tube([bowl(a, w, 0.10) + v3(0, 0, 0.10) for a in np.linspace(a0, a1, 40)], 0.165, pane('#f4feff', 0.62, 0.38, 1.4, 0.45), n=16, s=1, caps=(0.02, 0.02), side=(0, 0, 1))


def fishtank():
    """Everything that is behind them: the cart, the water, the castle."""
    out = fishcart(); top = level(SEA); rnd = random.Random(11); lo = level(2.75); sand = clay('#f2d3a0', rough=0.8)
    sheet(lambda u, v: bowl(PI * u, lerp(-PI / 2, top, v), -0.05), 64, 40, water()); sheet(lambda u, v: bowl(PI + PI * u, lerp(-PI / 2, lo, v), -0.42), 60, 12, sand)
    e = [bowl(a, top, -0.06) for a in np.linspace(0, TAU, 72, endpoint=False)]; mk([*e, (0, 0, SEA)], [(i, (i + 1) % 72, 72) for i in range(72)], surface(), smooth=False).visible_shadow = False
    # the bottom
    sheet(lambda u, v: v3(*(bowl(TAU * u, lo, -0.44)[:2] * v), 2.72 + 0.24 * (1 - v)), 40, 8, sand, closed=True); g = {q: gloss(q, rough=0.28, coat=0.3) for q in PEBBLES}
    for i in range(230):       # against the glass
        a = rad(rnd.uniform(181, 359)); z = rnd.uniform(1.86, 2.82); r = rnd.uniform(0.15, 0.27); p = bowl(a, level(z), -0.24); ball(p, (r, r * 0.75, r * 0.78), g[rnd.choice(PEBBLES)], rot=(0, rnd.uniform(-0.5, 0.5), a + PI / 2), n=14, m=10)
    for i in range(70): a = rnd.uniform(0, TAU); q = sqrt(rnd.random()) * 0.92; b = bowl(a, lo, -0.25); r = rnd.uniform(0.14, 0.24); ball((b[0] * q, b[1] * q, 2.84 + 0.14 * (1 - q)), (r, r * 0.8, r * 0.7), g[rnd.choice(PEBBLES)], rot=(0, 0, rnd.uniform(0, 3)), n=14, m=10)
    castle((2.02, 0.95, 2.80), 0.92); [weed((x, y, 2.75), h, w, col, sd) for x, y, h, w, col, sd in ((-2.62, 0.8, 4.0, 0.21, '#3fae5a', 0.5), (-2.10, 1.1, 2.9, 0.17, '#2f9a6a', 2.0), (-3.02, 0.4, 2.4, 0.16, '#2f9a6a', 3.4), (0.62, 1.4, 2.1, 0.15, '#3fae5a', 1.2), (3.06, -0.1, 2.3, 0.17, '#e8607a', 0.9))]
    b = pane('#ffffff', 0.35, 0.6, 1.5); [ball((x, 0.4, z), r, b, n=20, m=14) for x, z, r in ((-1.85, 5.7, 0.13), (-1.98, 6.35, 0.17), (-1.78, 7.05, 0.21), (-2.0, 7.60, 0.15), (3.25, 6.4, 0.12), (3.12, 7.0, 0.16))]
    # the dry part of the glass
    t1 = level(BRIM); sheet(lambda u, v: bowl(PI * u, lerp(top, t1, v)), 60, 8, pane(mid=0.34, edge=0.45, p=1.6)).visible_shadow = False; rim(0, PI); out['fish'] = pic((0, 0, 5.15)); out['water'] = pic((0, 0, SEA)); return out


def fishfront():
    """Only what is in front of them. Transparent, except for the sticker and somebody who lives on the outside."""
    top, t1 = level(SEA), level(BRIM); up = lambda a, w, q=0.03: bowl(rad(a), rad(w), q)
    sheet(lambda u, v: bowl(PI + PI * u, lerp(level(2.24), t1, v)), 72, 60, pane(mid=0.035, edge=0.62, p=3.0)); rim(PI, TAU)
    tube([bowl(a, top, -0.05) for a in np.linspace(PI, TAU, 48)], 0.050, pane('#f2fffc', 0.55, 0.3, 1.0, 0.5), n=8, s=1)
    sheet(lambda u, v: up(lerp(207, 224, u) + 3 * sin(PI * v), lerp(-22, 46, v)), 14, 30, shine(0.66)); sheet(lambda u, v: up(lerp(229, 234, u) + 2 * sin(PI * v), lerp(2, 44, v)), 8, 24, shine(0.62)); sheet(lambda u, v: up(lerp(206, 216, u), lerp(-44, -31, v)), 10, 10, shine(0.62)); sheet(lambda u, v: up(lerp(338, 343, u) - 4 * sin(PI * v), lerp(-34, 40, v)), 8, 26, shine(0.50))
    # somebody is on board
    n = unit(up(238, -31, 1.0) - up(238, -31, 0.0))
    with at(m=basis(up(238, -31, 0.05), unit(n + 1.1 * v3(0, -CT, ST)), (0, 0, 1))):
        with at((0, 0, 0), (0, 0, PI / 4)): box((0, 0, 0.02), (1.20, 1.20, 0.05), paint('#fff6e2', rough=0.5), bev=0.02); box((0, 0, 0.035), (1.10, 1.10, 0.05), paint('#ffc92e', rough=0.5), bev=0.02)
        def tiny(x, y, k, col):
            m = paint(col, rough=0.5)
            with at((x, y, 0.06), (0, 0, 0), k): ball((0.04, 0, 0), (0.34, 0.21, 0.02), m, n=24, m=8); mk([(-0.24, 0, 0.012), (-0.52, 0.20, 0.012), (-0.45, 0, 0.012), (-0.52, -0.20, 0.012)], [(0, 1, 2), (0, 2, 3)], m, smooth=False); ball((0.20, 0.05, 0.018), (0.050, 0.050, 0.012), paint('#ffffff', rough=0.4), n=12, m=6); ball((0.21, 0.05, 0.028), (0.026, 0.026, 0.010), paint('#3a2a4a', rough=0.4), n=10, m=6)
        tiny(0.04, 0.16, 1.0, '#f2643a'); tiny(-0.16, -0.20, 0.52, '#ff8f5a'); tiny(0.24, -0.27, 0.40, '#ff8f5a')
    snail(up(311, -33, 0.02), unit(up(311, -33, 1.0) - up(311, -33, 0.0)))


def snail(p, n):
    """Cleans the windows. Takes all day."""
    b, sh, sh2 = clay('#ffe0b0', rough=0.5), clay('#ff8fa8', rough=0.35), clay('#fff0dc', rough=0.4)
    with at(m=basis(p, n, unit((0.30, 0, 1)))):       # +Y is where it is going, +Z sticks out of the glass
        ball((0, 0.02, 0.05), (0.19, 0.52, 0.08), b, n=26, m=12); tube([(0, 0.38, 0.08), (0, 0.55, 0.15), (0, 0.66, 0.20)], [0.13, 0.13, 0.14], b, n=14, s=4)
        for s in (-1, 1): tube([(0.05 * s, 0.70, 0.24), (0.13 * s, 0.90, 0.30)], [0.032, 0.026], b, n=8, s=1); ball((0.14 * s, 0.93, 0.31), 0.060, gloss('#ffffff', rough=0.1), n=12, m=8); ball((0.145 * s, 0.945, 0.355), 0.030, bead(), n=8, m=6)
        with at((0, -0.10, 0.24), (0, 0, 0.2)):
            ball((0, 0, 0), (0.33, 0.33, 0.20), sh, n=28, m=16); t = np.linspace(0.3, TAU * 2.1, 44); r = 0.29 * (1 - t / t[-1] * 0.92); tube(np.stack([np.cos(t) * r, np.sin(t) * r, 0.20 * np.sqrt(np.maximum(0, 1 - (r / 0.33) ** 2)) + 0.012], 1), 0.034, sh2, n=8, raw=True)


dogbox = (-33, -58, 40, 6); drumbox = (-71, -96, 48, 5); manbox = (-37, -112, 59, 9)
SPRITES = {
    **{f'dog-walk-{i}': dict(box=dogbox, stride=round(20 * WR / WD * DK, 1), make=(lambda i=i: dogwalk(i))) for i in range(WALK)},
    **{f'dog-run-{i}': dict(box=dogbox, stride=76, make=(lambda i=i: dogrun(i))) for i in range(4)},
    'dog-sit': dict(box=dogbox, make=dogsit), 'dog-bark': dict(box=dogbox, make=dogbark), 'dog-ball': dict(box=dogbox, make=dogball), **{f'dog-shake-{i}': dict(box=dogbox, make=(lambda i=i: dogshake(i))) for i in range(2)},
    **{f'osgood-drum-{i}': dict(box=drumbox, stride=round(40 * MREACH * 1.03, 1), ppu=6, make=(lambda i=i: osdrum(i))) for i in range(4)},
    **{f'osgood-sweep-{i}': dict(box=manbox, stride=round(40 * SREACH * 1.03, 1), ppu=6, make=(lambda i=i: ossweep(i))) for i in range(4)}, 'osgood-cheer': dict(box=manbox, ppu=6, make=oscheer),
    'seat-office': dict(box=(-32, -65, 17, 5), make=seatoffice), 'seat-stool': dict(box=(-18, -28, 16, 4), make=seatstool), 'seat-arm': dict(box=(-43, -75, 30, 6), make=seatarm), 'seat-chair': dict(box=(-19, -64, 24, 5), make=seatchair),
    'wheel': dict(box=(-9, -9, 9, 9), ppu=12, make=onewheel), 'wheel-on': dict(box=(-9, -9, 9, 9), ppu=12, make=lambda: onewheel(True)), 'skis': dict(box=(-43, -19, 41, 4), make=skis), 'board': dict(box=(-24, -22, 25, 4), make=board), 'page': dict(box=(-9, -9, 9, 9), ppu=10, make=page), 'pages-0': dict(box=(-16, -81, 16, 4), make=lambda: tower(-1)), 'pages-1': dict(box=(-16, -81, 16, 4), make=lambda: tower(1)),
    'raincloud': dict(box=(-27, -19, 27, 16), make=raincloud), 'yarn': dict(box=(-10, -10, 10, 10), ppu=10, make=yarnball),
    **{f'plant-{i}': dict(box=(-24, -76, 36, 5), make=(lambda i=i: plant(i))) for i in range(3)}, 'bowl-back': dict(box=(-46, -96, 46, 7), ppu=6, make=fishtank), 'bowl-front': dict(box=(-46, -96, 46, 7), ppu=6, make=fishfront),
    'teacart': dict(box=(-28, -54, 28, 5), make=teacart), 'upright': dict(box=(-26, -69, 26, 6), make=upright),
}
