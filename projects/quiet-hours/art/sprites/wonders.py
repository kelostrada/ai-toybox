"""Wonders: a unicorn out for a walk, a polar bear on a very small bicycle, whoever lives in the cellar, and a small dragon.

The first half is a box of tools (wool with real fibres, eyes, drawing on a surface); toys.py and sky.py use it too.
Near side = towards us (Y < 0). Everybody faces right."""
from outdoor import *
from mathutils.bvhtree import BVHTree

INK = '#3a1a2a'


# ---------- tools ----------

def tidy():
    """Throw away what clear() leaves lying about."""
    for h in list(bpy.data.hair_curves):
        if not h.users: bpy.data.hair_curves.remove(h)
    for h in list(bpy.data.meshes):
        if not h.users: bpy.data.meshes.remove(h)


@cached
def wool(hex='#ffffff', painted=False, fuzz=1.0, scale=1.0, sheen=0.35, deep=0.34, rough=0.95, sss=0.0, own=0.0):
    """Felt for light colours: does not go grey in the hollows. `painted` takes the colour from the mesh; own: a little light of its own, for yellows, which turn olive in the shade."""
    n = Nodes('wool'); L = n.loc(); a = n.noise(L, 7 * scale, 6, 0.75); b = n.noise(L, 38 * scale, 4, 0.7)
    c = n.add('Attribute', attribute_name='Col').outputs['Color'] if painted else lin(hex)
    c = n.blend(deep, c, n.ramp(a, [(0.28, '#94808a'), (0.5, '#e8dfe0'), (0.70, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, sheen=sheen, sheenr=0.45, sheenc=c, spec=0.10, sss=sss, sssr=(1.0, 0.6, 0.5), ssss=0.15, normal=n.bump(b, 0.03, 0.65 * fuzz, n.bump(a, 0.07, 0.55 * fuzz)), **(dict(glow=own, glowc=c) if own else {}))
    return n.m


@cached
def fluff(hex='#ffffff', painted=False, root=0.45, vary=0.25, dark='#8a7484', light=0.10):
    """What fibres are made of."""
    n = Nodes('fluff'); h = n.add('HairInfo'); c = n.add('Attribute', attribute_name='Col').outputs['Color'] if painted else lin(hex)
    c = n.blend(vary, c, n.ramp(h.outputs['Random'], [(0.0, dark), (0.45, '#ffffff'), (1.0, '#ffffff')]), 'MULTIPLY')
    c = n.blend(root, c, n.ramp(h.outputs['Intercept'], [(0.0, dark), (0.55, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.9, spec=0.08, glow=light, glowc=c); return n.m


def tris(objs):
    """Corners and corner normals of everything, in the room."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); V, N, T, k = [], [], [], 0
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n, m = len(me.vertices), len(me.loop_triangles)
        a = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', a); b = np.zeros(n * 3, np.float32); me.vertices.foreach_get('normal', b); t = np.zeros(m * 3, np.int32); me.loop_triangles.foreach_get('vertices', t)
        V.append(a.reshape(-1, 3)); N.append(b.reshape(-1, 3)); T.append(t.reshape(-1, 3) + k); k += n; e.to_mesh_clear()
    return np.concatenate(V).astype(float), np.concatenate(N).astype(float), np.concatenate(T)


def local(P, M=None):
    """Room points as the bench (or the bench M) sees them."""
    I = np.array((M or at.stack[-1]).inverted()); return np.asarray(P, float) @ I[:3, :3].T + I[:3, 3]


def strands(P, r, mat, col=None):
    """Many threads at once: P is (threads, points, 3) in the room, r thickness per point."""
    n, m, _ = P.shape; c = bpy.data.hair_curves.new('fur'); c.add_curves([m] * n)
    c.attributes['position'].data.foreach_set('vector', P.astype(np.float32).ravel())
    a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.broadcast_to(np.asarray(r, np.float32), (n, m)).ravel().copy())
    if col is not None: q = c.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.broadcast_to(np.asarray(col, np.float32)[:, None, :], (n, m, 4)).ravel().copy())
    c.materials.append(mat); o = bpy.data.objects.new('fur', c); into.now.objects.link(o); return o


def fur(objs, n, l, r=0.007, mat=None, comb=None, bend=0.6, wild=0.45, curl=0.0, keep=None, seed=1, m=5, vary=0.4, tip=0.35, sink=0.02, loop=0.0, col=None, turns=1.0, edge=None):
    """n fibres of length l standing on the outside of `objs`. comb: which way they lie (a vector, or a function of the bench's points).
    keep(points): where they may grow; edge < 1 thins them out where they point at us.  loop > 0 makes little loops of yarn, that wide, instead of loose ends. col(points): their colours."""
    g = np.random.default_rng(seed); V, N, T = tris(objs if isinstance(objs, (list, tuple)) else [objs]); A, B, C = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    w = np.linalg.norm(np.cross(B - A, C - A), axis=1); i = g.choice(len(T), n, p=w / w.sum()); u, v = g.random(n), g.random(n); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
    P = A[i] + (B - A)[i] * u[:, None] + (C - A)[i] * v[:, None]; Q = N[T[i, 0]] * (1 - u - v)[:, None] + N[T[i, 1]] * u[:, None] + N[T[i, 2]] * v[:, None]
    M = np.array(at.stack[-1])[:3, :3]; k = np.linalg.norm(M[:, 0]); p = local(P)
    Q /= np.maximum(np.linalg.norm(Q, axis=1), 1e-9)[:, None]
    if keep is not None: s = keep(p); P, Q, p = P[s], Q[s], p[s]
    if edge is not None: s = g.random(len(P)) < edge + (1 - edge) * (1 - np.abs(Q @ v3(0, CT, -ST))) ** 1.4; P, Q, p = P[s], Q[s], p[s]
    n = len(P)
    if not n: return None
    J = g.normal(size=(n, 3)); D = Q + J * wild; D /= np.linalg.norm(D, axis=1)[:, None]
    L = (l(p) if callable(l) else np.full(n, float(l))) * k * (1 + vary * g.uniform(-1, 1, n)); t = np.linspace(0, 1, m)
    X = np.zeros((n, m, 3)); base = P - Q * sink * k
    if loop:
        S = np.cross(Q, J); S /= np.maximum(np.linalg.norm(S, axis=1), 1e-9)[:, None]; h = np.sin(t * PI) ** 0.8; q = -np.cos(t * PI * 1.25 - PI * 0.125)
        X = base[:, None, :] + D[:, None, :] * (L[:, None] * h)[:, :, None] + S[:, None, :] * (loop * k * q)[None, :, None]
        if comb is not None: c = comb(p) if callable(comb) else np.tile(np.asarray(comb, float), (n, 1)); c = c @ (M / k).T; X = X + c[:, None, :] * (L[:, None] * h * bend)[:, :, None]
        rad_ = np.full((n, m), r * k)
    else:
        X = base[:, None, :] + D[:, None, :] * (L[:, None] * t)[:, :, None]
        if comb is not None:
            c = comb(p) if callable(comb) else np.tile(np.asarray(comb, float), (n, 1)); c = c @ (M / k).T; c = c - Q * np.minimum(0, (c * Q).sum(1))[:, None] * 1.0; X = X + c[:, None, :] * (L[:, None] * t ** 1.8 * bend)[:, :, None]
        if curl:
            a = np.cross(D, (0.31, 0.77, 0.55)); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(D, a); ph = g.uniform(0, TAU, n); s = t[None, :] * TAU * turns + ph[:, None]; e = (L[:, None] * curl * t)
            X = X + a[:, None, :] * (np.sin(s) * e)[:, :, None] + b[:, None, :] * (np.cos(s) * e)[:, :, None]
        rad_ = r * k * np.linspace(1, tip, m)[None, :]
    return strands(X, rad_, mat, col=None if col is None else col(p, Q) if col.__code__.co_argcount == 2 else col(p))


def dye(o, f):
    """Colour a finished object: f(points in the room) gives linear rgba."""
    me = o.data; n = len(me.vertices); a = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', a); c = np.asarray(f(a.reshape(-1, 3).astype(float)), np.float32)
    k = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', c.ravel()); return o


def tint(base, *spots):
    """Colours for dye(): a base and soft spots (points -> 0..1, colour)."""
    def f(P):
        c = np.tile(np.array(lin(base)), (len(P), 1))
        for w, q in spots: w = np.clip(w(P), 0, 1)[:, None]; c = c * (1 - w) + np.array(lin(q)) * w
        return c
    return f


def blob(c, r):
    """A soft spot for tint(), round or egg-shaped."""
    r = np.asarray(r if hasattr(r, '__len__') else (r, r, r), float); c = np.asarray(c, float); return lambda P: np.exp(-(((P - c) / r) ** 2).sum(1))


class Hide:
    """Something to draw on. Rays are sent at the objects and stop at their outside."""
    def __init__(s, *objs):
        V, N, T = tris(objs); s.t = BVHTree.FromPolygons(V.tolist(), T.tolist())

    def hit(s, p, d=(0, 1, 0), up=0.0):
        M = at.stack[-1]; I = M.inverted(); R = M.to_3x3(); a, b = M @ Vector([float(q) for q in p]), (R @ Vector([float(q) for q in d])).normalized(); h, n, _, _ = s.t.ray_cast(a, b)
        if h is None: h, n, _, _ = s.t.find_nearest(a)
        if n.dot(b) > 0: n = -n
        return np.array(I @ (h + n * up * M.to_scale()[0])), unit(np.array(I.to_3x3() @ n))

    def line(s, pts, r, mat, up=0.0, d=(0, 1, 0), **k): return tube([s.hit(p, d, up)[0] for p in pts], r, mat, **{'n': 8, 's': 3, **k})

    def patch(s, c, shape, mat, d=(0, 1, 0), side=(1, 0, 0), up=0.02, thick=0.05, sew=None, n=40, m=7, every=18, sr=0.018):
        """A piece of felt, cut to `shape` (a -> (x, z)), sewn on round the point c, looking along d."""
        d = unit(d); side = unit(np.asarray(side, float) - d * np.dot(side, d)); high = np.cross(side, d); far = np.asarray(c, float) - d * 3
        pt = lambda a, k, u: s.hit(far + side * shape(a)[0] * k + high * shape(a)[1] * k, d, u)[0]
        o = sheet(lambda u, v: pt(u * TAU, 0.004 + 0.996 * v, up), n, m, mat, thick=thick, closed=True)
        if sew:
            for i in range(every): a = (i + 0.5) / every * TAU; tube([pt(a, 0.80, up + thick * 0.4), pt(a, 0.93, up + thick * 1.1), pt(a, 1.10, 0.0)], sr, sew, n=6, s=2)
        return o


def carve(o, *cutters, smooth=2):
    """Cut the cutters out of o. The new walls keep the cutters' clay."""
    for c in cutters: m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; m.object = c
    if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.iterations = smooth; m.factor = 0.5
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old)
    for c in cutters: d = c.data; bpy.data.objects.remove(c, do_unlink=True); bpy.data.meshes.remove(d)
    n = len(me.vertices); a = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', a); q = me.attributes.get('loc') or me.attributes.new('loc', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', a); me.shade_smooth(); return o


def heart(k=1.0):
    return lambda a: (k * 0.95 * sin(a) ** 3, k * (0.78 * cos(a) - 0.30 * cos(2 * a) - 0.12 * cos(3 * a) - 0.06 * cos(4 * a)))


def star5(k=1.0, q=0.5, turn=0.0):
    def f(a):
        w = (a / (TAU / 10)) % 10; i = int(w); g = lambda j: v3(sin(j * TAU / 10 + turn), cos(j * TAU / 10 + turn)) * k * (q if j % 2 else 1.0); e = lerp(g(i), g(i + 1), w - i); return float(e[0]), float(e[1])
    return f


def eye(c, out, R, kind='open', look=(0, 0), lid='#f0d2c4', lidm=None, up=(0, 0, 1), s=1, iris=None, big=0.62, lash=0, lashl=1.0, al=None, white='#fffaf2', ink=None, spark=1.0, low=0.0, slant=0.0, glow=0.0, pupil=True, line=1.0, arch=1.0, skin=None):
    """A big bead of an eye at c that faces the way of `out`, in a face that looks along -Y. look: where it looks (right, up), seen from the face, so two eyes agree.
    s: which side the outer corner is on. kind: open wide half closed happy tight. al: how far down the lid comes; slant lifts the inner end of it. skin: colour under a closed eye's line, if it is not the lid's."""
    d = unit(out); u = np.asarray(up, float); u = unit(u - d * np.dot(u, d)); lm = lidm or wool(lid, scale=1.4); ik = ink or clay(INK, rough=0.4, sss=0.0, lumps=0.3); M = basis(c, u, -d)
    G = unit(unit(v3(look[0] * 0.62, -1, look[1] * 0.55)) * 0.85 + d * 0.15); g = unit(np.array(M.to_3x3().inverted() @ Vector(G)))
    with at(m=M):
        if kind in ('open', 'wide', 'half'):
            a = al if al is not None else {'open': 42, 'wide': 12, 'half': 84}[kind]
            ball((0, 0, 0), R, gloss(white, rough=0.12, coat=0.8) if not glow else shiny(white, glow), n=32, m=22)
            if pupil:
                if iris:
                    with at(m=basis(g * R * 0.70, g)): ball((0, 0, 0), (R * big, R * big, R * 0.345), gloss(iris, rough=0.15, coat=0.8), n=28, m=16)
                pr = big * (0.66 if iris else 0.84)
                with at(m=basis(g * R * (0.80 if iris else 0.76), g)): ball((0, 0, 0), (R * pr, R * pr, R * (0.275 if iris else 0.30)), gloss('#160d18', rough=0.05, coat=1.0), n=28, m=16)
                for q, z in (((-0.23, -0.03, 0.27), (0.17, 0.09, 0.17)), ((0.20, -0.03, -0.20), (0.07, 0.07, 0.07))):
                    q = g * R * (0.985 if q[2] > 0 else 1.01) + v3(*q) * R
                    if spark and q[2] * cos(rad(a - 90)) - q[1] * sin(rad(a - 90)) < -0.06 * R: ball(q, tuple(R * t * spark for t in z), lampglow('#ffffff', 2.4), n=12, m=9)
            th = rad(a - 90); q = np.linspace(0, PI / 2, 14)
            with at((0, 0, 0), (th, slant * s, 0)):
                lathe([(cos(w) * R * 1.13, sin(w) * R * 1.13) for w in q], lm, n=36)
                t = np.linspace(rad(200), rad(340), 13); tube(np.stack([np.cos(t) * R * 1.14, np.sin(t) * R * 1.14, 0 * t], 1), [R * 0.05 * line, R * 0.10 * line, R * 0.12 * line, R * 0.10 * line, R * 0.05 * line], ik, n=8, s=1)
                for i in range(lash):
                    t = rad(270 + s * (10 + 58 * i / max(1, lash - 1))); e = v3(cos(t), sin(t), 0); z = v3(0, 0, 1); L = R * lashl * (0.42 + 0.26 * i / max(1, lash - 1)); tube([e * R * 1.12, e * (R * 1.14 + L * 0.50) + z * L * 0.10, e * (R * 1.14 + L * 0.90) + z * L * 0.62], [R * 0.085, R * 0.065, R * 0.016], ik, n=7, s=4)
            if low:
                with at((0, 0, 0), (PI - rad(low - 90), 0, 0)): lathe([(cos(w) * R * 1.12, sin(w) * R * 1.12) for w in q], lm, n=32)
        else:
            U = np.linspace(-1, 1, 13); k = 1.075; A, z0 = {'closed': (-0.46 * arch, 0.08), 'happy': (0.86 * arch, -0.40), 'tight': (0.0, 0.0)}[kind]; P = []
            if not skin: ball((0, 0, 0), (R * 1.06, R * 1.03, R * 1.0), lm, n=30, m=20)
            else:
                o = ball((0, 0, 0), (R * 1.06, R * 1.03, R * 1.0), wool(painted=True, scale=1.4, deep=0.08, own=0.20), n=72, m=48); I = np.array(at.stack[-1].inverted())
                def shade(Q): q = (Q @ I[:3, :3].T + I[:3, 3]) / R; w = np.clip((q[:, 2] - z0 - A * (1 - q[:, 0] ** 2)) * 12 + 0.5, 0, 1)[:, None]; return np.array(lin(skin)) * (1 - w) + np.array(lin(lid)) * w
                dye(o, shade)
            for q in U: x, z = 0.93 * q, z0 + A * (1 - q * q) + (0.30 * q * s if kind == 'tight' else 0); P.append(v3(x, -sqrt(max(0.0, k * k - x * x - z * z)), z) * R)
            tube(P, [R * 0.06 * line, R * 0.12 * line, R * 0.145 * line, R * 0.12 * line, R * 0.06 * line], ik, n=8, s=1)
            for i in range(lash):
                f = 0.42 + 0.50 * i / max(1, lash - 1); x = 0.93 * f * s; z = z0 + A * (1 - f * f) if kind != 'tight' else 0.30 * f; p = v3(x, -sqrt(max(0.0, k * k - x * x - z * z)), z) * R; e = unit(v3(s * (0.55 + 0.5 * f), -0.75, 0)); L = R * lashl * (0.40 + 0.16 * f); v = -0.55 + 0.55 * f if kind == 'closed' else 0.45
                tube([p, p + e * L * 0.55 + v3(0, 0, v * L * 0.75), p + e * L * 0.95 + v3(s * L * 0.15, 0, v * L * 0.75 + L * 0.18)], [R * 0.085, R * 0.065, R * 0.016], ik, n=7, s=4)


@cached
def shiny(hex, k=1.0):
    """An enamel bead with a little light of its own."""
    n = Nodes('shiny'); n.set(color=lin(hex), rough=0.12, coat=0.8, coatr=0.05, glow=k, glowc=lin(hex)); return n.m


@cached
def knitted(hex, hex2=None, n1=26, n2=7, stripe=None, duty=0.5, rib=False, dark=0.42):
    """kit.knit, but the hollows between the stitches do not turn grey: these are small and hang out at night."""
    n = Nodes('knitted'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]; fx = n.m1('FRACT', n.m1('MULTIPLY', x, n1)); a = n.m1('ABSOLUTE', n.m1('SUBTRACT', fx, 0.5)); skew = n.m1('ADD', n.m1('MULTIPLY', y, n2), n.m1('MULTIPLY', a, -1.3)); fy = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5))
    leg_ = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True); row = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', fy, 1.7), clampd=True); h = n.m1('POWER', n.m1('MULTIPLY', leg_, row), 0.55); c = lin(hex)
    if stripe: c = n.blend(n.m1('LESS_THAN', n.m1('FRACT', n.m1('DIVIDE', n.m1('DIVIDE', n.m1('FLOOR', skew), n2), stripe)), duty), c, hex2)
    g = n.noise(n.loc(), 34, 4, 0.75); c = n.blend(0.22, c, n.ramp(g, [(0.2, '#8a7c86'), (0.7, '#ffffff')]), 'MULTIPLY'); d = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, h), dark), c, (0.30, 0.16, 0.24, 1), 'MULTIPLY')
    nb = n.bump(g, 0.02, 0.4, n.bump(n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', x, n1 * PI / 2))), 0.09, 1.0)) if rib else n.bump(g, 0.02, 0.4, n.bump(h, 0.07, 0.9))
    n.set(color=d, rough=0.95, sheen=0.3, sheenr=0.5, spec=0.1, normal=nb, glow=0.07, glowc=c); return n.m


def bobble(c, r, hex, n=260, seed=6, own=0.0):
    """A pompom that keeps its colour."""
    rnd = random.Random(seed); m = wool(hex, deep=0.25, fuzz=1.3, own=own); ball(c, r * 0.66, m, n=16, m=12)
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n; a = i * 2.399963; s = sqrt(1 - z * z); d = v3(s * cos(a), s * sin(a), z); e = v3(*c) + d * r * rnd.uniform(0.88, 1.08) + v3(rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)) * r * 0.05; tube([v3(*c) + d * r * 0.35, e], [r * 0.10, r * 0.085], m, n=6, s=2)


def lock(P, r, col, twist=5.0, n=10, s=5, **k):
    """One thick strand of wool."""
    return tube(P, r, yarn(col, twist=twist), n=n, s=s, **k)


def daisy(c, out, r=0.24, up=(0, 0, 1), n=9, petal='#fffdf6', mid='#ffd02e', seed=1):
    rnd = random.Random(seed); d = unit(out)
    with at(m=basis(c, d, up)):
        for i in range(n):
            a = i / n * TAU + rnd.uniform(-0.06, 0.06); L = r * rnd.uniform(0.92, 1.08)
            tube([(cos(a) * r * 0.22, sin(a) * r * 0.22, 0.02), (cos(a) * L * 0.65, sin(a) * L * 0.65, 0.07 * r), (cos(a) * L, sin(a) * L, -0.02 * r + rnd.uniform(-0.1, 0.15) * r)], [r * 0.10, r * 0.24, r * 0.16], wool(petal, scale=2), n=10, s=4, flat=(1, 0.32), side=(-sin(a), cos(a), 0))
        ball((0, 0, 0.05 * r), (r * 0.34, r * 0.34, r * 0.24), wool(mid, fuzz=1.6, scale=3, deep=0.18), n=18, m=12)


def bell(c, r=0.2, mat=None, dirn=(0, 0, 1)):
    """A small round bell hanging from c."""
    m = mat or metal('#f2c04a', rough=0.22)
    with at(m=basis(c, dirn)):
        ball((0, 0, -r * 1.05), (r, r, r * 0.98), m, n=26, m=18); hoop(r * 1.0, r * 0.10, m, m=26)
        with at((0, 0, -r * 1.05)): hoop(r * 1.0, r * 0.11, m, m=28); box((0, -r * 0.55, -r * 0.55), (r * 0.12, r * 1.0, r * 0.75), gloss('#3a2418'), bev=0.01)
        with at((0, 0, r * 0.02), (0, 0, 0)): hoop(r * 0.22, r * 0.07, m, m=16, axis='y')


# ---------- the unicorn ----------

CREAM, PINK, LILAC, MINT, BUTTER = '#fff4e2', '#f98fbb', '#b98ff0', '#86e0c0', '#ffdc6a'
YARNS = (PINK, BUTTER, LILAC, MINT)


@cached
def gold():
    n = Nodes('gold'); a = n.noise(n.loc(), 7, 4, 0.6)
    n.set(color=n.blend(0.4, lin('#ffcb50'), n.ramp(a, [(0.3, '#d99a58'), (0.65, '#ffffff')]), 'MULTIPLY'), metal=0.55, rough=0.30, coat=0.4, coatr=0.15, normal=n.bump(a, 0.02, 0.35), glow=0.14, glowc=lin('#ffb93a')); return n.m


def horn(l=1.35, r=0.22, turns=5.5):
    """Two ropes of gold wound to a point, standing on the bench."""
    ball((0, 0, 0.0), (r * 1.12, r * 1.12, r * 0.5), gold(), n=24, m=12)
    Z = np.linspace(0, 1, 70); a = np.arange(36) / 36 * TAU; R = []
    for z in Z:
        q = r * (1 - z) ** 0.85 + 0.018; ph = (a - z * TAU * turns * 0.5) % PI; w = np.abs(np.sin(ph)) ** 0.7; k = q * (0.70 + 0.36 * w); R.append(np.stack([np.cos(a) * k, np.sin(a) * k, np.full(36, z * l)], 1))
    loft(R, gold())


FEET = {'nf': (0.98, -0.50), 'ff': (0.98, 0.50), 'nh': (-1.22, -0.55), 'fh': (-1.22, 0.55)}


def step(p, a=0.85, duty=0.62, lift=0.55):
    """Where a foot is at phase p of the walk: (forwards, up, how much the toe hangs)."""
    p %= 1.0
    if p < duty: return a - 2 * a * p / duty, 0.0, 0.0
    q = (p - duty) / (1 - duty); return -a + 2 * a * ease(q), lift * sin(PI * q) ** 0.9, 0.75 * sin(PI * q) * (1 - q * 0.8)


def hoof(c, tilt=0.0, k=1.0):
    with at(c, (0, tilt, 0), k):
        lathe([(0, 0.0), (0.38, 0.0), (0.41, 0.04), (0.395, 0.10), (0.32, 0.42), (0.25, 0.47), (0, 0.47)], gloss('#c79bf0', rough=0.25, coat=0.6), n=32, s=2)
        lathe([(0.40, 0.05), (0.42, 0.06), (0.417, 0.13), (0.39, 0.14)], gold(), n=32, s=2)


def unicorn(pitch=0.0, bob=0.0, dx=0.0, feet=None, neck=0.36, nl=1.45, hrot=(0.10, 0.0, 0.86), eyes='open', look=(0.25, 0.05), sway=0.0, wind=0.0, laugh=0, hipz=2.55, knees=None, tail=None, k=1.16, seed=3, hoff=(0.40, -0.10, 0.42), al=None, rib=0.36, ml=1.0):
    """feet: name -> (x, y, z, toe) of each hoof, in the room. neck: how far it leans forward. k: how big the head is."""
    tidy(); rnd = random.Random(seed); feet = feet or {k_: (x + (0.0 if y < 0 else 0.42 if x > 0 else 0.36), y, 0.0, 0.0) for k_, (x, y) in FEET.items()}; knees = knees or {}
    piv = v3(-1.15 + dx, 0, hipz + bob); B = Matrix.Translation(Vector(piv)) @ Euler((0, -pitch, 0)).to_matrix().to_4x4()
    Bp = lambda x, y, z: np.array(B @ Vector((x + 1.15, y, z - 2.62)))
    up = v3(-sin(pitch), 0, cos(pitch)); fw = v3(cos(pitch), 0, sin(pitch)); q = wool(CREAM); parts = []
    with at(m=B):
        for c, r in (((0.80, 0, 0.40), (1.58, 0.98, 0.98)), ((-0.05, 0, 0.42), (1.02, 1.02, 1.02)), ((1.95, 0, 0.46), (0.95, 0.93, 0.98)), ((0.85, 0, 0.18), (1.28, 1.0, 0.90))): parts.append(ball(c, r, q, n=32, m=22))
    # neck and head
    n0 = Bp(0.88, 0, 3.22); nd = v3(sin(neck), 0, cos(neck)); H = n0 + nd * nl + v3(*hoff); HM = Matrix.Translation(Vector(H)) @ Euler(hrot).to_matrix().to_4x4() @ Matrix.Scale(k, 4)
    joint = np.array(HM @ Vector((0, 0.26, -0.42))); mid = (n0 + joint) / 2 + v3(-0.14 * cos(neck), 0, 0.12 * sin(neck)); axis = spline([n0 - v3(0.10, 0, 0.30), mid, joint], 12)
    parts.append(tube([n0 - v3(0.10, 0, 0.30), mid, joint], [0.96, 0.70, 0.64], q, n=28, s=8))
    with at(m=HM):
        parts += [ball((0, 0.02, 0.10), (0.94, 0.95, 0.92), q, n=36, m=26), ball((0, -0.86, -0.38), (0.56, 0.56, 0.45), q, n=30, m=20), ball((0, -0.52, -0.18), (0.66, 0.60, 0.58), q, n=30, m=20)]
        for s in (-1, 1): parts.append(ball((0.46 * s, -0.40, -0.34), (0.50, 0.48, 0.44), q, n=24, m=16)); parts.append(ball((0.25 * s, -1.12, -0.30), (0.28, 0.24, 0.24), q, n=20, m=14))
        if laugh: parts.append(ball((0, -0.74, -0.84), (0.44, 0.44, 0.22), q, n=24, m=16, rot=(0.30, 0, 0)))
    # legs
    fetlock = {}
    for f, (x, y, z, toe) in feet.items():
        front = f[1] == 'f'; a = Bp(0.98 if front else -1.20, y * 0.96, 2.62 if front else 2.70); an = v3(x, y, z) + v3(sin(toe), 0, cos(toe)) * 0.44
        e, an = bend(a, an, 1.16, 1.12, knees.get(f, (1, 0, 0.1) if front else (-1, 0, 0.1))); r = (0.50, 0.40, 0.325, 0.285, 0.33) if front else (0.70, 0.50, 0.34, 0.29, 0.33)
        parts.append(tube([a, lerp(a, e, 0.55), e, lerp(e, an, 0.55), an], r, q, n=20, s=5)); fetlock[f] = (e, an, toe)
    hide = fuse(parts, wool(painted=True, deep=0.20), voxel=0.055, smooth=7); Hh = Hide(hide); hl = lambda f: (lambda P: f(local(P, HM)))
    dye(hide, tint(CREAM, (hl(lambda P: 0.70 * blob((0, -1.30, -0.44), (0.72, 0.58, 0.52))(P)), '#ffbcb4'), *[(hl(lambda P, s=s: 0.80 * blob((0.84 * s, -0.50, -0.36), (0.30, 0.34, 0.24))(P)), '#ff8fa4') for s in (-1, 1)]))
    fur(hide, 90000, 0.050, r=0.0030, mat=fluff('#fffaf0', dark='#ecd6c8', root=0.22, light=0.17), comb=(-0.3, 0, -0.6), wild=0.55, seed=2, keep=lambda p, I=np.array(HM.inverted()): ~((np.abs((p @ I[:3, :3].T + I[:3, 3])[:, 0]) < 1.0) & ((p @ I[:3, :3].T + I[:3, 3])[:, 1] < -0.80) & ((p @ I[:3, :3].T + I[:3, 3])[:, 2] < 0.0)))
    ink = clay(INK, rough=0.4, sss=0.0, lumps=0.3)
    for f, (e, an, toe) in fetlock.items():
        hoof(an - v3(sin(toe), 0, cos(toe)) * 0.44, toe)
        with at(m=basis(an, v3(sin(toe), 0, cos(toe)))):
            for i in range(12):       # wool over the hooves
                a = i / 12 * TAU + 0.2; o = v3(cos(a), sin(a), 0); L = 0.30 + 0.06 * (i % 2)
                tube([o * 0.25 + v3(0, 0, 0.16), o * 0.41 + v3(0, 0, 0.10), o * 0.49 + v3(0, 0, 0.12 - L)], [0.08, 0.10, 0.03], yarn(('#fffaf0', '#ffcfe2', '#fffaf0', '#dccbff')[i % 4], twist=7), n=7, s=3)
    # a heart sewn on her side
    with at(m=B): Hh.patch((-0.08, 0, 0.58), heart(0.44), felt('#fa6f9e', scale=1.5), sew=yarn('#fff6ea'), every=16, sr=0.02)
    face(Hh, HM, eyes, look, laugh, ink, al, min(1.0, max(0.0, hrot[2]) / 0.86))
    mane(rnd, HM, axis, nd, sway, wind, ml)
    # a tail, all colours
    r0 = Bp(-2.02, 0, 3.36); T = tail or [(-0.42, 0.34), (-0.98, 0.10), (-1.30, -0.70), (-1.18, -1.50), (-1.42, -2.05), (-1.86, -2.10)]
    for i in range(13):
        a = i * 2.4; w = sqrt((i + 0.5) / 13); o = v3(0.22 * cos(a), sin(a) * 0.40, 0.30 * cos(a)) * w; L = rnd.uniform(0.86, 1.08); P = [r0 + fw * 0.15 + o * 0.25]
        for j, (x, z) in enumerate(T):
            g = (j / 5) ** 1.3; cu = 0.30 * g * v3(cos(a * 1.7 + j * 1.3), 0, sin(a * 1.7 + j * 1.3)); P.append(r0 + fw * (x * lerp(1, L, g)) + up * (z * lerp(1, L, g)) + o * (1.0 + 0.7 * sin(PI * j / 5)) + v3(sway * 0.62 * g - wind * 0.45 * g, 0, wind * 0.35 * g) + cu)
        for q_ in P: q_[2] = max(q_[2], 0.16 + 0.05 * (i % 3))
        lock(P, [0.09, 0.15, 0.185, 0.19, 0.165, 0.12, 0.045], YARNS[i % 4])
    # ribbon and bell: it hangs from the lowest part, on our side
    j = int(len(axis) * rib); c = axis[j]; t = unit(axis[j + 1] - c); M = basis(c, t, (0, 1, 0)); R = []
    for a in np.linspace(0, TAU, 44, endpoint=False): o = np.array(M.to_3x3() @ Vector((cos(a), sin(a), 0))); R.append((o, np.linalg.norm(Hh.hit(c + o * 1.35, -o, 0.035)[0] - c)))
    far = np.array([r for _, r in R]); far = np.minimum(far, np.median(far) * 1.15); far = sum(np.roll(far, j) for j in (-2, -1, 0, 1, 2)) / 5 + 0.015; R = [c + o * r for (o, _), r in zip(R, far)]
    ring(R, 0.105, cloth('#ff5f96', rough=0.5, wrinkle=0.5), n=12, s=2, side=t, flat=(1.15, 0.42)); w = min(R, key=lambda p: p[2] + 0.35 * p[1]); bell(w + unit(w - c) * 0.10 + v3(0, -0.06, -0.02), 0.19, gold())
    tip = np.array(HM @ Vector((0, -0.42 - 1.35 * 0.36, 0.88 + 1.35 * 0.93))); return {'horn': pic(tip)}


def face(Hh, HM, eyes, look, laugh, ink, al=None, turned=0.0):
    with at(m=HM):
        for s in (-1, 1):
            c, nr = Hh.hit((0.54 * s * 2.2, -0.72 * 2.2, 0.14), (-0.54 * s, 0.72, 0.0)); k = eyes if isinstance(eyes, str) else eyes[0 if s < 0 else 1]
            eye(c - unit(v3(0.54 * s, -0.72, 0)) * 0.14, (0.44 * s, -0.90, 0.03), 0.39, k, look=look, lid='#dcb8ff', lidm=wool('#dcb8ff', scale=1.4, deep=0.10), skin='#fff0e6', s=s, iris='#7a4bd6', big=0.76, lash=4, lashl=1.25, slant=0.46 if s < 0 else 0.46 + 0.42 * turned, al=al or 33)
        # ears
        for s in (-1, 1):
            P = [(0.42 * s, 0.14, 0.72), (0.60 * s, 0.14, 1.06), (0.71 * s, 0.09, 1.38), (0.74 * s, 0.04, 1.58)]; d = v3(0.45 * s, -1, 0)
            tube(P, [0.20, 0.25, 0.15, 0.02], wool(CREAM), n=18, s=6, flat=(1, 0.42), side=(1, 0.45 * s, 0)); tube([v3(*p) + unit(d) * o for p, o in zip(P, (0.05, 0.075, 0.05, 0.0))], [0.11, 0.165, 0.09, 0.01], wool('#ffa3b5'), n=16, s=6, flat=(1, 0.35), side=(1, 0.45 * s, 0))
        with at((0, -0.42, 0.88), (0.37, 0, 0)): horn()
        # nostrils, smile
        for s in (-1, 1):
            p, nr = Hh.hit((0.24 * s * 2, -3, -0.22), unit(v3(-0.24 * s * 0.55, 1.5, -0.02)))
            with at(m=basis(p, unit(np.cross(nr, (1, 0, 0))), -nr)): ball((0, 0.012, 0), (0.048, 0.03, 0.068), clay('#d0708a', rough=0.6), n=14, m=10, rot=(0, 0.35 * s, 0))
        ce = v3(0, -0.68, 0)
        if not laugh:
            pts = []
            for u in np.linspace(-1, 1, 15): a = u * 1.12; o = v3(sin(a), -cos(a), 0); pts.append(Hh.hit(ce + o * 3 + v3(0, 0, -0.575 + 0.20 * abs(u) ** 2.0), -o, 0.006)[0])
            tube(pts, [0.016, 0.028, 0.032, 0.028, 0.016], ink, n=8, s=2)
        else:
            A = lambda u: (u - 0.5) * 2.5; f = lambda u, v: Hh.hit(ce + v3(sin(A(u)), -cos(A(u)), 0) * 3 + v3(0, 0, -0.56 + 0.17 * abs(2 * u - 1) ** 2 - 0.30 * v * (1 - (2 * u - 1) ** 2)), v3(-sin(A(u)), cos(A(u)), 0), 0.02)[0]
            sheet(f, 22, 7, clay('#8a2444', rough=0.4, sss=0)); tube([f(u, 0.0) for u in np.linspace(0, 1, 13)], [0.02, 0.034, 0.02], ink, n=8, s=1); tube([f(u, 1.0) for u in np.linspace(0, 1, 13)], [0.015, 0.03, 0.015], clay('#e08a94'), n=8, s=1)
            ball(f(0.5, 0.72), (0.18, 0.05, 0.07), clay('#ff8a9a', rough=0.35), n=16, m=10)
        daisy((-0.82, -0.14, 0.76), (-0.72, -0.78, 0.36), 0.36)


def mane(rnd, HM, axis, nd, sway, wind, ml=1.0):
    """Thick locks from between the ears down to the shoulders, and a fringe."""
    J = lambda x, y, z: np.array(HM @ Vector((x, y, z))); n = len(axis); back = v3(-nd[2], 0, nd[0])
    roots = [(J(0, 0.50, 0.90), 0.60), (J(0, 0.78, 0.60), 0.68)] + [(axis[int(lerp(n - 1, n * 0.12, i / 5))] + back * lerp(0.62, 0.80, i / 5), lerp(0.66, 0.80, i / 5)) for i in range(6)]
    for j, (p, r) in enumerate(roots):
        for near, L, dc in ((0.45, 0.85, 2), (1.0, 1.0, 0)):
            L = L * ml * rnd.uniform(0.92, 1.12); w = -0.34 * wind; sx = sway * 0.24; cu = rnd.choice((-1, 1)) * rnd.uniform(0.6, 1.0)
            P = [p - back * 0.12, p + back * 0.24 + v3(0, -0.24 * near, 0.10), p + back * 0.34 + v3(-0.04 + w * 0.4, -r * 0.92 * near - 0.10, -0.34), p + back * 0.30 + v3(-0.10 + sx + w, -r * 1.12 * near - 0.14, -0.88 * L), p + back * 0.16 + v3(0.02 + sx * 1.8 + w * 1.7, -r * 1.10 * near - 0.17, -1.28 * L), p + back * 0.26 + v3(0.20 * cu + sx * 2.0 + w * 2, -r * 1.02 * near - 0.18, -1.52 * L), p + back * 0.26 + v3(0.36 * cu + sx * 2.0 + w * 2.1, -r * 1.02 * near - 0.16, -1.42 * L)]
            lock(P, [0.11, 0.165, 0.185, 0.175, 0.145, 0.10, 0.04], YARNS[(j + dc) % 4])
    with at(m=HM):
        for P, c in (([(0.02, 0.30, 0.98), (-0.12, -0.12, 1.12), (-0.32, -0.55, 1.00), (-0.50, -0.82, 0.76), (-0.36, -1.00, 0.62)], PINK), ([(0.05, 0.30, 0.98), (0.14, -0.10, 1.12), (0.32, -0.55, 1.00), (0.44, -0.82, 0.78), (0.28, -0.99, 0.66)], MINT), ([(-0.06, 0.34, 0.98), (-0.26, 0.02, 1.08), (-0.52, -0.36, 0.98), (-0.74, -0.58, 0.76), (-0.84, -0.60, 0.56)], LILAC), ([(0.0, 0.36, 1.0), (0.24, 0.05, 1.10), (0.50, -0.30, 0.98), (0.74, -0.52, 0.76)], BUTTER)):
            lock(P, [0.10, 0.15, 0.155, 0.12, 0.05], c)


def walking(i, n=6):
    t = i / n; F = {}
    for k, o in (('nh', 0.0), ('nf', 0.25), ('fh', 0.5), ('ff', 0.75)): d, z, toe = step(t + o); x, y = FEET[k]; F[k] = (x + d, y, z, toe)
    c = cos(2 * TAU * t + 0.5); return unicorn(pitch=0.03 * sin(2 * TAU * t), bob=0.07 * c, feet=F, neck=0.40 + 0.05 * c, hrot=(0.10 + 0.06 * sin(2 * TAU * t + 0.6), 0.03 * sin(TAU * t), 0.84), sway=sin(TAU * t))


def rearing():
    F = {'nh': (-1.10, -0.55, 0.0, 0.0), 'fh': (-0.40, 0.55, 0.0, 0.0), 'nf': (2.00, -0.52, 2.55, 0.50), 'ff': (2.50, 0.50, 3.45, 0.95)}
    return unicorn(pitch=0.88, dx=0.20, hipz=2.35, feet=F, neck=0.10, nl=1.30, hoff=(0.32, -0.16, 0.42), hrot=(-0.08, -0.12, 0.50), eyes='happy', laugh=1, wind=0.75, ml=0.80, rib=0.60, knees={'nf': (0.8, 0, 0.6), 'ff': (0.6, 0, 0.8)}, tail=[(-0.10, 0.44), (-0.52, 0.55), (-1.07, 0.28), (-1.53, -0.03), (-1.92, -0.03), (-2.06, 0.37)])


def bowing():
    F = {'nh': (-1.45, -0.55, 0.0, 0.0), 'fh': (-1.05, 0.55, 0.0, 0.0), 'nf': (2.62, -0.56, 0.0, -0.25), 'ff': (0.42, 0.50, 0.16, 1.15)}
    return unicorn(pitch=-0.34, dx=-0.20, hipz=2.52, feet=F, neck=1.30, nl=1.15, hoff=(0.30, -0.16, 0.16), hrot=(0.56, 0.06, 0.80), eyes='closed', knees={'ff': (0.8, 0, -0.6), 'nf': (0.2, 0, 1)}, sway=0.3, rib=0.5)


UBOX = (-53, -84, 42, 5)


# ---------- a polar bear on a bicycle ----------

def wheel(c, r=0.74, a=0.0, spokes=10):
    with at(c):
        hoop(r - 0.09, 0.09, felt('#4a4258'), m=44, axis='y', n=12); hoop(r - 0.19, 0.035, metal('#f0ece4', rough=0.25), m=44, axis='y', n=8)
        for i in range(spokes): t = a + i / spokes * TAU; tube([(cos(t) * 0.05, 0.03 * (-1) ** i, sin(t) * 0.05), (cos(t) * (r - 0.20), 0, sin(t) * (r - 0.20))], 0.016, metal('#f0ece4', rough=0.25), n=5, s=1)
        ball((0, 0, 0), (0.10, 0.12, 0.10), gloss('#ffcf4a'), n=14, m=10)
        t = a + TAU / spokes * 0.5; box((cos(t) * r * 0.52, -0.03, sin(t) * r * 0.52), (0.26, 0.05, 0.11), gloss('#ff8a2a', rough=0.2), rot=(0, -t, 0), bev=0.03)


def bicycle(a, wa, hop=0.0, hello=False):
    red = gloss('#ee4650', rough=0.2, coat=0.8); st = metal('#f0ece4', rough=0.22); lw = cloth('#8a5a3a', wrinkle=0.6)
    R, F, C, S, H = v3(-1.12, 0, 0.74), v3(1.16, 0, 0.74), v3(-0.10, 0, 0.74), v3(-0.52, 0, 1.52), v3(0.80, 0, 1.72)
    wheel(R, a=wa); wheel(F, a=wa + 0.7); t = lambda p, q, r=0.075: tube([p, q], r, red, n=14, s=1)
    t(C, S); t(C, H - v3(-0.05, 0, 0.30)); t(S + v3(0.04, 0, -0.10), H - v3(0, 0, 0.06)); t(H + v3(-0.03, 0, 0.12), H - v3(-0.08, 0, 0.42), 0.095)
    for y in (-0.15, 0.15):
        tube([C + v3(0, y * 0.5, 0), R + v3(0, y, 0)], 0.05, red, n=10, s=1); tube([S + v3(0.02, y * 0.4, -0.12), R + v3(0, y, 0)], 0.05, red, n=10, s=1); tube([H - v3(-0.08, y * 0.0 - y * 0.6, 0.42), lerp(H - v3(-0.08, 0, 0.42), F, 0.4) + v3(0.02, y, 0), F + v3(0, y, 0)], 0.055, red, n=10, s=4)
    # mudguards
    for c, a0, a1 in ((R, 40, 175), (F, 20, 130)): tube([c + v3(cos(rad(q)) * 0.86, 0, sin(rad(q)) * 0.86) for q in np.linspace(a0, a1, 9)], 0.13, gloss('#ffd35a', rough=0.25), n=12, s=2, flat=(1, 0.25), side=(0, 1, 0))
    ball(R + v3(-0.88, 0, 0.42), (0.07, 0.10, 0.10), gloss('#ff3a3a', rough=0.15), n=14, m=10)
    tube([S - v3(0, 0, 0.05), S + v3(0, 0, 0.12)], 0.06, st, n=10, s=1); ball(S + v3(-0.05, 0, 0.18), (0.40, 0.26, 0.10), lw, n=22, m=12)
    tube([H + v3(-0.02, 0, 0.05), H + v3(-0.10, 0, 0.55)], 0.055, st, n=10, s=1); g = H + v3(-0.10, 0, 0.55)
    tube([g + v3(-0.30, -0.72, 0.12), g + v3(-0.05, -0.50, 0.12), g + v3(0.06, 0, 0), g + v3(-0.05, 0.50, 0.12), g + v3(-0.30, 0.72, 0.12)], 0.05, st, n=10, s=6)
    # chain wheel, cranks
    with at(C): hoop(0.24, 0.035, st, m=26, axis='y'); [tube([(0, 0, 0), (cos(a + i * TAU / 5) * 0.24, 0, sin(a + i * TAU / 5) * 0.24)], 0.02, st, n=6, s=1) for i in range(5)]
    P = {}
    for s in (-1, 1):
        q = a if s < 0 else a + PI; e = C + v3(cos(q) * 0.38, 0.24 * s, sin(q) * 0.38); tube([C + v3(0, 0.10 * s, 0), C + v3(0, 0.20 * s, 0), e], 0.045, st, n=8, s=2); box(e + v3(0, 0.22 * s, 0), (0.36, 0.34, 0.09), gloss('#ffcf4a', rough=0.3), bev=0.03); P[s] = e + v3(0, 0.24 * s, 0.05)
    # the passenger
    with at(H + v3(0.64, 0, 0.18)):
        wk = yarn('#f0b868', twist=5); lathe([(0, 0.0), (0.36, 0.0), (0.43, 0.48)], wood('#b8803f'), n=24); tube([(-0.45, 0, 0.35), (-0.56, 0, 0.36)], 0.05, st, n=8, s=1)
        for j in range(7): hoop(0.37 + 0.022 * j, 0.052, wk, m=30).location = (0, 0, j * 0.085)
        penguin(hop, hello)
    return P, g


def penguin(hop=0.0, hello=False):
    """Comes from the other end of the world and thinks this is wonderful."""
    m, w = wool('#5f86c8', deep=0.25), wool('#ffffff', deep=0.15)
    with at((0.02, -0.02, 0.62 + hop), (0.0, 0.05, 0.42)):
        ball((0, 0, 0.0), (0.27, 0.25, 0.34), m, n=26, m=18); ball((0, 0, 0.36), (0.285, 0.265, 0.26), m, n=28, m=20); ball((0, -0.06, -0.02), (0.22, 0.21, 0.28), w, n=24, m=16)
        for s in (-1, 1):
            ball((0.095 * s, -0.115, 0.375), (0.125, 0.165, 0.165), w, n=22, m=16); ball((0.10 * s, -0.255, 0.42), (0.048, 0.034, 0.058), gloss('#160d18', rough=0.05), n=14, m=10); ball((0.10 * s - 0.014, -0.287, 0.442), 0.014, lampglow('#ffffff', 2.4), n=8, m=6); ball((0.175 * s, -0.20, 0.30), (0.05, 0.03, 0.035), wool('#ff9fb0', scale=2), n=12, m=8)
            up_ = hello or s > 0; tube([(0.22 * s, 0, 0.10), (0.38 * s, -0.04, 0.10 + (0.16 if up_ else -0.06)), (0.47 * s, -0.06, 0.10 + (0.36 if up_ else -0.10))], [0.10, 0.10, 0.045], m, n=14, s=4, flat=(1, 0.4), side=(0, 0.2, 1) if not up_ else (1, 0, -0.6))
        tube([(0, -0.25, 0.345), (0, -0.38, 0.335)], [0.062, 0.012], clay('#ffa53a', rough=0.5), n=14, s=3, flat=(1, 0.7), side=(1, 0, 0)); tube([(0, -0.25, 0.305), (0, -0.335, 0.275)], [0.05, 0.012], clay('#ff8a2a', rough=0.5), n=14, s=3, flat=(1, 0.6), side=(1, 0, 0))
        for a in (-0.5, 0, 0.5): tube([(0, 0, 0.60), (sin(a) * 0.05, 0, 0.68), (sin(a) * 0.12, 0, 0.75)], [0.03, 0.025, 0.006], m, n=7, s=3)


def bear(i=0, wave=False):
    tidy(); a = -TAU * i / 4 + 0.35; wa = -TAU * i / 4; bob = 0.05 * cos(2 * a); lean = 0.04 * sin(a); q = wool('#fbf7f0'); parts = []
    P, g = bicycle(a, wa, 0.05 * (i % 2) + (0.06 if wave else 0), wave)
    B = Matrix.Translation(Vector((-0.50, 0, 1.62 + bob))) @ Euler((lean, 0.16, 0)).to_matrix().to_4x4()
    with at(m=B):
        parts += [ball((0, 0, 1.12), (1.22, 1.16, 1.22), q, n=40, m=28), ball((0.05, 0, 1.95), (0.98, 0.95, 0.90), q, n=34, m=24), ball((-0.35, 0, 0.72), (1.02, 1.12, 0.80), q, n=34, m=24)]
        ball((-1.36, 0, 0.62), 0.26, q, n=18, m=12)
    hd = np.array(B @ Vector((0.22, -0.10, 3.22))); hr = (0.06 + 0.04 * cos(2 * a + 1), -0.02 + lean, 0.74) if not wave else (0.0, 0.14, 0.22); HM = Matrix.Translation(Vector(hd)) @ Euler(hr).to_matrix().to_4x4() @ Matrix.Scale(1.12, 4)
    with at(m=HM):
        parts += [ball((0, 0.02, 0.05), (0.96, 0.92, 0.84), q, n=40, m=28), ball((0, -0.80, -0.22), (0.46, 0.46, 0.36), q, n=28, m=18), ball((0, -0.50, -0.14), (0.60, 0.55, 0.50), q, n=28, m=18)]
        for s in (-1, 1): parts += [ball((0.55 * s, -0.36, -0.28), (0.46, 0.44, 0.42), q, n=24, m=16), ball((0.68 * s, 0.10, 0.76), (0.28, 0.17, 0.28), q, n=22, m=14)]
    parts.append(tube([np.array(B @ Vector((0.05, 0, 2.2))), np.array(HM @ Vector((0, 0.1, -0.4)))], [0.95, 0.85], q, n=26, s=4))
    paws = []
    for s in (-1, 1):
        # legs: knees out, like everybody on a small bicycle
        h = np.array(B @ Vector((0.42, 0.66 * s, 0.62))); f = P[s] + v3(-0.02, 0.10 * s, 0.30); k, f = bend(h, f, 0.98, 0.95, (0.9, 0.80 * s, 0.55)); parts.append(tube([h, lerp(h, k, 0.6), k, lerp(k, f, 0.5), f], [0.58, 0.48, 0.38, 0.29, 0.27], q, n=24, s=5)); paws.append((f + v3(0.18, 0, -0.12), s))
        parts.append(ball(f + v3(0.20, 0, -0.12), (0.52, 0.32, 0.23), q, n=26, m=16))
        sh = np.array(B @ Vector((0.42, 0.82 * s, 2.12)))
        if wave and s < 0:
            w = v3(1.62, -1.30, 4.55 + bob); k, w = bend(sh, w, 1.05, 1.02, (0.5, -0.4, -1)); parts += [tube([sh, lerp(sh, k, 0.6), k, lerp(k, w, 0.5), w], [0.44, 0.40, 0.35, 0.31, 0.31], q, n=22, s=5), ball(w + v3(0.06, -0.02, 0.22), (0.36, 0.24, 0.36), q, n=22, m=14)]; pw = w + v3(0.06, -0.02, 0.22)
        else:
            w = g + v3(-0.22, 0.66 * s, 0.24); k, w = bend(sh, w, 0.86, 0.84, (0.2, 1.0 * s, -0.8)); parts += [tube([sh, lerp(sh, k, 0.6), k, lerp(k, w, 0.5), w], [0.44, 0.40, 0.35, 0.31, 0.30], q, n=22, s=5), ball(w + v3(0.02, 0, -0.06), (0.32, 0.27, 0.26), q, n=22, m=14)]
            for j in range(3): ball(w + v3(0.18, (j - 1) * 0.14, -0.10), (0.05, 0.05, 0.06), clay('#4a4258', sss=0), n=10, m=8)
    hide = fuse(parts, wool(painted=True, deep=0.18), voxel=0.055, smooth=6); Hh = Hide(hide); hl = lambda f: (lambda Q: f(local(Q, HM)))
    dye(hide, tint('#fdfaf4', *[(hl(lambda Q, s=s: 0.62 * blob((0.66 * s, -0.62, -0.30), (0.24, 0.30, 0.19))(Q)), '#ff9fa8') for s in (-1, 1)], (hl(lambda Q: 0.30 * blob((0, -1.15, -0.22), (0.40, 0.34, 0.34))(Q)), '#e9dccb')))
    IH = np.array(HM.inverted()); hh = lambda p: p @ IH[:3, :3].T + IH[:3, 3]
    def keep(p):
        h = hh(p); f = h[:, 1] < 0; e = (h[:, 1] < -0.98) & (np.abs(h[:, 2] + 0.22) < 0.42) & (np.abs(h[:, 0]) < 0.42)
        for s in (-1, 1): e |= f & (((h[:, 0] - 0.36 * s) / 0.17) ** 2 + ((h[:, 2] - 0.15) / 0.19) ** 2 < 1)
        if wave: e |= (np.linalg.norm((p - pw) / v3(0.30, 0.5, 0.32), axis=1) < 1) & (p[:, 1] < pw[1] - 0.10)
        return ~e
    fur(hide, 95000, lambda p: np.where(p[:, 2] < 1.95, 0.062, np.where(hh(p)[:, 1] < -0.45, 0.075, 0.105)), r=0.0042, mat=fluff('#fffefa', dark='#c9c8e0', root=0.32, light=0.15), comb=(-0.25, 0, -0.9), bend=0.7, wild=0.40, seed=4, keep=keep)
    for c, s in paws:
        for j in range(3): ball(c + v3(0.52 - 0.06 * abs(j - 1), (j - 1) * 0.17, -0.04), (0.075, 0.06, 0.065), clay('#5a5270', sss=0), n=12, m=9)
    ink = clay(INK, rough=0.4, sss=0.0, lumps=0.3)
    with at(m=HM):
        for s in (-1, 1):
            c, nr = Hh.hit((0.36 * s, -3, 0.14))
            if not wave: ball(c, (0.135, 0.09, 0.155), gloss('#160d18', rough=0.05, coat=1.0), n=22, m=16); ball(c + v3(-0.035, -0.085, 0.055), 0.040, lampglow('#ffffff', 2.4), n=12, m=9)
            else: Hh.line([(0.36 * s + u * 0.16, -3, 0.12 + 0.12 * (1 - u * u)) for u in np.linspace(-1, 1, 7)], [0.03, 0.05, 0.055, 0.05, 0.03], ink, up=0.03)
            z = 0.41 if not wave else 0.50; sl = 0.075 if not wave else -0.04     # brows: he is concentrating
            Hh.line([(s * lerp(0.17, 0.58, u), -3, z + sl * (2 * u - 1) + 0.05 * (1 - (2 * u - 1) ** 2)) for u in np.linspace(0, 1, 5)], [0.05, 0.080, 0.05], yarn('#9088a8', twist=9), up=0.07, n=8)
            tube([(0.68 * s, -0.09, 0.62), (0.70 * s, -0.10, 0.88)], [0.12, 0.11], wool('#f3b9b8'), n=14, s=3, flat=(1, 0.35), side=(1, 0, 0))
        p = Hh.hit((0, -3, -0.05))[0]; ball(p + v3(0, 0.02, 0.0), (0.20, 0.14, 0.14), gloss('#2a2030', rough=0.25), n=24, m=16); ball(p + v3(-0.05, -0.10, 0.06), (0.05, 0.02, 0.025), lampglow('#ffffff', 1.4), n=10, m=8)
        Hh.line([(0, -3, z) for z in (-0.18, -0.26, -0.33)], 0.022, ink, up=0.01)
        if not wave: Hh.line([(u * 0.24, -3, -0.345 - 0.035 * u * u) for u in np.linspace(-1, 1, 9)], [0.016, 0.03, 0.03, 0.016], ink, up=0.012)
        else:
            f = lambda u, v: Hh.hit(((u - 0.5) * 0.66, -3, -0.33 + 0.10 * (2 * u - 1) ** 2 - 0.22 * v * (1 - (2 * u - 1) ** 2)), up=0.02)[0]; sheet(f, 18, 6, clay('#6a1c38', rough=0.4, sss=0)); tube([f(u, 0) for u in np.linspace(0, 1, 11)], [0.018, 0.03, 0.018], ink, n=8, s=1); ball(f(0.5, 0.70), (0.12, 0.04, 0.05), clay('#ff8a9a', rough=0.35), n=14, m=9)
    if wave:       # pads
        pk = wool('#f0a8ae'); ball(pw + v3(0.03, -0.215, -0.04), (0.17, 0.05, 0.14), pk, n=16, m=10); [ball(pw + v3(0.03 + x, -0.20, z), (0.06, 0.05, 0.07), pk, n=12, m=8) for x, z in ((-0.19, 0.12), (-0.07, 0.21), (0.08, 0.21), (0.20, 0.12))]
    # scarf in the wind
    k = knitted('#ff4f5e', '#fff6e0', n1=30, n2=7, stripe=0.62); c = np.array(HM @ Vector((0, 0.10, -0.80))); M = basis(c, np.array(B.to_3x3() @ Vector((0.10, 0, 1))), (0, 1, 0))
    with at(m=M): ring([(cos(t) * 1.09, sin(t) * 1.05 - 0.04, 0.05 * sin(2 * t + 1)) for t in np.linspace(0, TAU, 20, endpoint=False)], 0.25, k, n=16, side=(0, 0, 1), flat=(1.05, 0.85))
    for m, (L, y, dz, ph) in enumerate(((2.10, -0.45, 0.42, 0.0), (1.75, 0.30, -0.30, 1.9))):
        w = lambda u: c + v3(-0.86 - L * u, y - 0.15 * u, 0.08 + dz * u + 0.30 * u * sin(u * 5.2 + ph - TAU * i / 4)); Q = [w(u) for u in np.linspace(0, 1, 8)]
        tube(Q, [0.20, 0.27, 0.32, 0.34, 0.35, 0.35, 0.35, 0.35], k, n=16, flat=(1.0, 0.24), side=(0, 0.25, 1), s=5); e = unit(Q[-1] - Q[-2]); v = unit(v3(0, 0.25, 1) - e * np.dot(e, v3(0, 0.25, 1)))
        for j in range(6): b = Q[-1] + v * (j - 2.5) * 0.12; tube([b, b + e * 0.18, b + e * 0.34 + v3(0, 0, 0.05 * sin(j * 2 + i))], [0.045, 0.045, 0.03], yarn('#ff4f5e' if j % 2 else '#fff6e0'), n=6, s=2)


# ---------- whoever lives in the cellar ----------
# The bench stands on the bottom edge of the window, in its middle: picture (17, 17). The grille has bars at x = 34/7 * (1..6), and one across at y = 8.5.

VIO = '#9d6df0'
BARX = [34 / 7 * i for i in range(1, 7)]


def shag(objs, n, l, seed=5, comb=(0, -0.15, -1), keep=None, r=0.026, bend=0.75, wild=0.42, pal=('#a675f7', '#8f5fe6', '#b98aff', '#7f56d8', '#c79bff', '#9a6bf0', '#d29cf2')):
    """Long violet wool, no two ends the same colour."""
    pal = np.array([lin(c) for c in pal]); g = np.random.default_rng(seed + 50)
    return fur(objs, n, l, r=r, mat=fluff(painted=True, dark='#4a2f8a', root=0.55, light=0.10), comb=comb, bend=bend, wild=wild, curl=0.10, seed=seed, keep=keep, m=7, tip=0.40, col=lambda p: pal[g.integers(0, len(pal), len(p))])


def monster(kind='peek'):
    tidy(); glow = []; dark = kind in ('eyes', 'blink')
    with at(E(17, 17, 0.6)):
        if dark:
            for s in (-1, 1):
                lm = wool('#241650', scale=1.4)
                eye((0.40 * s, -0.5, 1.22), (0.10 * s, -1, 0.05), 0.33, 'open', look=(0, 0), white='#ffdf45', lidm=lm, s=s, big=0.60, al=18 if kind == 'eyes' else 124, slant=0.12, glow=0.75, low=0 if kind == 'eyes' else 36, pupil=kind == 'eyes', ink=clay('#2a1a50', sss=0))
            return
        T = {'peek': ((0.08, 0, 0.12), (0.02, 0.12, 0.06), 1.0), 'grin': ((0, 0, 0.12), (0, -0.05, 0), 1.0), 'sing': ((0, 0, 0.12), (-0.10, 0.04, 0), 1.0), 'paw': ((0, 0, 0.12), (0, 0.05, 0), 0.98)}[kind]       # the eyes look out over the crossbar
        with at(*T):
            q = wool(VIO, deep=0.4); body = fuse([ball((0, 0.1, 0.12), (1.38, 0.88, 1.20), q, n=48, m=32), ball((0.95, 0.1, -0.05), (0.62, 0.7, 0.75), q, n=30, m=20), ball((-0.95, 0.1, -0.05), (0.62, 0.7, 0.75), q, n=30, m=20)], q, voxel=0.05, smooth=6); Hb = Hide(body)
            ez, ex, er = 1.11, 0.42, 0.345; mz = {'peek': 0.42, 'grin': 0.47, 'sing': 0.42, 'paw': 0.43}[kind]; mw, mh = {'peek': (0.30, 0.13), 'grin': (0.66, 0.34), 'sing': (0.31, 0.29), 'paw': (0.48, 0.20)}[kind]
            def keep(p):
                f = p[:, 1] < 0.1; e = np.zeros(len(p), bool)
                for s in (-1, 1): e |= (((p[:, 0] - ex * s) / (er * 0.86)) ** 2 + ((p[:, 2] - ez) / (er * 0.86)) ** 2 < 1)
                e |= ((p[:, 0] / (mw + 0.10)) ** 2 + ((p[:, 2] - mz - 0.03) / (mh + 0.10)) ** 2 < 1) | ((p[:, 0] / 0.16) ** 2 + ((p[:, 2] - ez + 0.27) / 0.13) ** 2 < 1); return ~(e & f)
            shag(body, 5600, lambda p: np.where((np.abs(p[:, 0]) < mw + 0.22) & (p[:, 1] < 0) & (p[:, 2] < 0.95), 0.11, 0.24 + 0.14 * np.clip(1 - p[:, 2], 0, 1)), keep=keep, comb=lambda p: np.stack([p[:, 0] * 0.55, np.full(len(p), -0.25), -0.9 + 0.5 * (p[:, 2] > 1.05)], 1))
            shag(body, 260, 0.26, seed=11, keep=lambda p: (np.abs(p[:, 0]) < 0.20) & (p[:, 2] > 1.20), comb=(0.5, -0.5, 0.0), r=0.030)          # a tuft on top
            for s in (-1, 1):
                k = 'open'; look = {'peek': (0.0, -0.05), 'grin': (0, 0), 'sing': (0, 0), 'paw': (0, 0.1)}[kind]
                if kind == 'sing': k = 'happy'
                eye((ex * s, -0.48, ez), (0.16 * s, -1, 0.06), er, k, look=look, white='#ffdf45', lid='#c9a0ff', skin='#8d5fe4', s=s, big=0.60 if kind != 'peek' else 0.72, al=(16 if s < 0 else 38) if kind == 'peek' else 40 if kind == 'grin' else 24, slant=0.25 if kind != 'grin' else 0.12, glow=0.30, ink=clay('#3a2060', sss=0), spark=1.2, arch=1.0)
                # little horns with rings
                with at((0.78 * s, 0.02, 0.92), (0.12, 0.40 * s, 0)): tube([(0, 0, 0), (0.05 * s, -0.02, 0.18), (0.01 * s, -0.03, 0.35), (-0.08 * s, -0.04, 0.48)], [0.15, 0.125, 0.085, 0.025], clay('#ffe9b8', rough=0.55, lumps=1.4), n=18, s=6)
            p = Hb.hit((0, -3, ez - 0.27))[0]; ball(p + v3(0, -0.05, 0), (0.135, 0.11, 0.105), clay('#ff8fc0', rough=0.45), n=22, m=16)
            mouth(Hb, kind, mz, mw, mh)
        if kind == 'paw':
            for s in (-1, 1): paw(s)


def mouth(Hb, kind, mz, mw, mh):
    ink = clay('#3a1a50', rough=0.4, sss=0.0, lumps=0.3); ivory = gloss('#fff8e4', rough=0.25, coat=0.4); H = lambda x, z, up=0.05: Hb.hit((x, -3, z), up=up)[0]
    if kind in ('peek', 'paw'):
        b = 0.10 if kind == 'peek' else 0.16; tube([H(u * mw, mz + b * u * u - 0.03) for u in np.linspace(-1, 1, 11)], [0.018, 0.034, 0.038, 0.034, 0.018], ink, n=8, s=2)
        x = 0.10 if kind == 'peek' else 0.20; p = H(x, mz + 0.05, 0.05); tube([p + v3(0, 0.01, -0.08), p + v3(0, -0.02, 0.03), p + v3(0.0, -0.01, 0.12)], [0.075, 0.065, 0.02], ivory, n=14, s=4, flat=(1, 0.7), side=(1, 0, 0))
        return
    if kind == 'grin': f = lambda u, v: H((u - 0.5) * 2 * mw, mz + 0.16 * (2 * u - 1) ** 2 + 0.06 - v * 0.31 * (1 - (2 * u - 1) ** 2) ** 0.7, 0.04); top = [f(u, 0) for u in np.linspace(0, 1, 15)]; low = [f(u, 1) for u in np.linspace(0, 1, 15)]; tg, tw = f(0.55, 0.80), 0.22; tp = f(0.66, 0.05)
    else: f = lambda u, v: H(cos(u * TAU) * mw * v, mz + sin(u * TAU) * mh * v * (0.80 if sin(u * TAU) > 0 else 1.0), 0.04); top = None; tg, tw = f(0.75, 0.62), 0.20; tp = f(0.17, 0.90)
    if kind == 'grin': sheet(f, 26, 8, clay('#5a1648', rough=0.4, sss=0)); tube(top, [0.02, 0.040, 0.02], ink, n=8, s=1); tube(low, [0.02, 0.036, 0.02], ink, n=8, s=1)
    else: sheet(lambda u, v: f(u, 0.002 + 0.998 * v), 28, 8, clay('#5a1648', rough=0.4, sss=0), closed=True); ring([f(u, 1.0) for u in np.linspace(0, 1, 22, endpoint=False)], 0.036, ink, n=8, s=2)
    ball(tg + v3(0, -0.01, 0), (tw, 0.05, tw * 0.50), clay('#ff7f9c', rough=0.35), n=18, m=12)
    tube([tp + v3(0, 0.02, 0.03), tp + v3(0, -0.03, -0.07), tp + v3(0, -0.02, -0.165)], [0.085, 0.080, 0.045], ivory, n=14, s=4, flat=(1, 0.6), side=(1, 0, 0))


def paw(s, tips=True, palm=True):
    """Holds the first or the last bar (x = 4.86 or 29.14 in the picture): the palm is behind it, the fingers come round from the outside."""
    c = v3((BARX[0 if s < 0 else 5] - 17) / 10, -0.72, 0.66)
    if palm: q = wool('#7a50d4', deep=0.35); shag([ball(c + v3(0.03 * s, 0.24, 0.0), (0.31, 0.15, 0.42), q, n=24, m=16), ball(c + v3(0.02 * s, 0.30, -0.42), (0.30, 0.22, 0.34), q, n=24, m=16)], 1500, 0.10, seed=20 + s, r=0.016, comb=(0, 0, -0.8), wild=0.4)
    if not tips: return
    q = wool('#bd92ff', deep=0.22); light = ('#c9a2ff', '#b98cff', '#d8b8ff', '#ad7df8')
    for j in range(3):
        z = (j - 1) * 0.262; f = tube([c + v3(0.27 * s, 0.17, z), c + v3(0.27 * s, -0.04, z), c + v3(0.03 * s, -0.17, z * 0.98 - 0.01), c + v3(-0.21 * s, -0.12, z * 0.95 - 0.03)], [0.10, 0.118, 0.120, 0.108], q, n=20, s=6)
        shag(f, 1500, 0.042, seed=30 + s + j * 3, r=0.0085, comb=(-0.6 * s, 0, -0.4), wild=0.6, pal=light, keep=lambda p: (p[:, 0] - c[0]) * s > -0.24)
        ball(c + v3(-0.275 * s, -0.165, z * 0.95 - 0.02), (0.070, 0.050, 0.062), clay('#fff0dc', rough=0.4), n=16, m=12)


def fingers():
    """Only what is in front of the bars, to lay over the grille."""
    tidy()
    with at(E(17, 17, 0.6)):
        for s in (-1, 1): paw(s, palm=False)


# ---------- a small dragon in socks ----------

GRN, BEL = '#7ad868', '#ffe886'


def bat(root, d, face_, L=0.95, k=1.0, mat='#ffc054'):
    """A tiny felt wing from `root` along d; the flat of it looks towards face_."""
    x = unit(d); y = unit(np.asarray(face_, float) - x * np.dot(x, face_)); z = np.cross(x, -y)
    M = Matrix(((x[0], -y[0], z[0], root[0]), (x[1], -y[1], z[1], root[1]), (x[2], -y[2], z[2], root[2]), (0, 0, 0, 1)))
    with at(m=M):
        lead = lambda u: v3(L * u, 0, 0.30 * L * sin(PI * u ** 0.8) * k); q = [(0.0, -0.18), (0.28, -0.50), (0.62, -0.42), (1.0, 0.0)]
        def trail(u):
            w = u * 3; i = min(2, int(w)); f = w - i; a, b = q[i], q[i + 1]; return v3(lerp(a[0], b[0], f) * L, 0, (lerp(a[1], b[1], f) + 0.17 * sin(PI * f)) * L)
        sheet(lambda u, v: lerp(lead(u), trail(u), v) + v3(0, -0.05 * sin(PI * v) * sin(PI * u), 0), 31, 8, wool(mat, scale=1.6, deep=0.22), thick=0.035)
        g = wool('#5fc256', scale=1.6); tube([lead(u) for u in np.linspace(0, 1, 8)], [0.075, 0.07, 0.055, 0.03], g, n=12, s=3)
        for i in (1, 2): tube([lead(0.30 + 0.12 * i) + v3(0, -0.02, 0), v3(q[i][0] * L, -0.03, q[i][1] * L)], [0.045, 0.02], g, n=8, s=3)


def sock(ankle, foot, up=(0, 0, 1), k=1.0, cols=('#ff5570', '#fffaf0')):
    """A striped sock with a foot in it."""
    kn = knitted(cols[0], cols[1], n1=14, n2=12.5, stripe=0.16 * k, dark=0.30); t = unit(np.asarray(foot, float)); a = np.asarray(ankle, float); u = unit(up)
    tube([a + u * 0.30 * k, a + u * 0.10 * k, a + t * 0.05 * k - u * 0.045 * k, a + t * 0.24 * k - u * 0.07 * k, a + t * 0.40 * k - u * 0.055 * k], [0.165 * k, 0.155 * k, 0.165 * k, 0.165 * k, 0.12 * k], kn, n=20, s=6)
    with at(m=basis(a + u * 0.32 * k, u)): lathe([(0.12 * k, -0.05), (0.195 * k, -0.045), (0.205 * k, 0.0), (0.195 * k, 0.045), (0.12 * k, 0.05)], knitted(cols[1], n1=16, n2=12, rib=True, dark=0.25), n=30, s=2)


def dragon(kind='sit', i=0):
    tidy(); q = wool(GRN, deep=0.4); parts = []; fly = kind == 'fly'; ph = i / 4; ink = clay('#243a2a', rough=0.4, sss=0, lumps=0.3)
    lift = {0: 0.0, 1: 0.10, 2: 0.24, 3: 0.12}[i] if fly else 0.0; tilt = 0.30 if fly else 0.0
    B = Matrix.Translation(Vector((-0.16, 0, (0.62 if not fly else 0.98) + lift))) @ Euler((0, tilt, 0)).to_matrix().to_4x4(); b = lambda *p: np.array(B @ Vector(p))
    with at(m=B): parts += [ball((0, 0, 0.0), (0.56, 0.54, 0.58), q, n=36, m=24), ball((0.06, 0, 0.42), (0.40, 0.40, 0.50), q, n=30, m=20)]
    Hb = Hide(*parts)
    hd = b(0.24, -0.06, 1.12); hr = {'sit': [(0.02, -0.04, 0.62), (0.04, 0.16, 0.50)][i % 2], 'puff': (-0.12, 0, 0.50), 'fire': (-0.16, 0.0, 0.86), 'fly': [(-0.10, 0.0, 0.62), (0.0, 0.05, 0.62), (0.08, 0.0, 0.62), (0.0, -0.05, 0.62)][i]}[kind]
    if fly: hd = hd + v3(0.05, 0, -0.03)
    HM = Matrix.Translation(Vector(hd)) @ Euler(hr).to_matrix().to_4x4() @ Matrix.Scale(0.64, 4); op = kind == 'fire'
    with at(m=HM):
        parts += [ball((0, 0.02, 0.08), (0.98, 0.94, 0.90), q, n=40, m=28)]
        if not op: parts += [ball((0, -0.78, -0.26), (0.56, 0.56, 0.42), q, n=30, m=20)]
        else: parts += [ball((0, -0.90, 0.02), (0.54, 0.66, 0.30), q, n=30, m=20, rot=(-0.26, 0, 0)), ball((0, -0.62, -0.78), (0.48, 0.66, 0.20), q, n=30, m=20, rot=(0.44, 0, 0)), ball((0, -0.52, -0.36), (0.54, 0.56, 0.50), q, n=30, m=20)]
        for s in (-1, 1):
            parts.append(ball((0.24 * s, -1.12 if not op else -1.36, -0.08 if not op else 0.24), (0.17, 0.16, 0.15), q, n=18, m=12)); c = (0.62, 0.56, 0.52) if kind == 'puff' else (0.44, 0.42, 0.38) if not op else (0.36, 0.36, 0.40); parts.append(ball(((0.66 if kind == 'puff' else 0.52) * s, -0.46 if not op else -0.18, -0.34 if not op else -0.30), c, q, n=28, m=18))
    # tail
    if not fly: tl = [b(-0.25, 0.1, -0.35), v3(-0.92, 0.10, 0.20), v3(-1.32, -0.02, 0.26 + 0.12 * i), v3(-1.46, -0.08, 0.60 + 0.24 * i), v3(-1.30 - 0.05 * i, -0.10, 0.92 + 0.30 * i)] if kind == 'sit' else [b(-0.25, 0.1, -0.35), v3(-0.92, 0.10, 0.20), v3(-1.34, -0.02, 0.32), v3(-1.42, -0.08, 0.72), v3(-1.22, -0.10, 1.05)]
    else: w = [0.10, 0.22, 0.0, -0.12][i]; tl = [b(-0.30, 0.05, -0.30), b(-0.75, 0.05, -0.50), b(-1.08, 0, -0.50 + w), b(-1.26, -0.04, -0.22 + w * 1.5)]
    parts.append(tube(tl, [0.36, 0.24, 0.16, 0.11, 0.07][:len(tl)], q, n=22, s=6))
    # legs and arms
    feet = []
    for s in (-1, 1):
        if not fly: h = b(0.14, 0.34 * s, -0.24); an = v3(0.72, 0.50 * s, 0.185); u = unit(v3(-1, -0.16 * s, 0.26)); parts.append(tube([h, lerp(h, an, 0.40) + v3(0.0, 0.05 * s, 0.09), an + u * 0.30, an + u * 0.08], [0.31, 0.24, 0.155, 0.12], q, n=18, s=4)); feet.append((an, v3(0.75, 0.55 * s, 0.75) if s < 0 and kind == 'sit' and i else v3(0.34, 0.34 * s, 1.0), u))
        else: kick = ([0.30, 0.16, -0.12, 0.18] if s > 0 else [-0.18, -0.06, 0.22, -0.04])[i]; h = b(0.05, 0.28 * s, -0.36); an = h + v3(0.05 + kick, 0.02 * s, -0.42); parts.append(tube([h, lerp(h, an, 0.32) + v3(0.03, 0, 0), an + unit(h - an) * 0.30, an + unit(h - an) * 0.08], [0.27, 0.22, 0.155, 0.12], q, n=18, s=4)); feet.append((an, v3(0.75, 0.12 * s, -0.66), unit(h - an)))
        sh = b(0.26, 0.36 * s, 0.42); a = {'sit': (0.36, -0.04 * s, -0.24), 'puff': (0.20, 0.14 * s, -0.32), 'fire': (0.26, 0.20 * s, -0.26), 'fly': (0.40, 0.08 * s, [0.18, 0.02, -0.18, 0.0][i])}[kind]; parts.append(tube([sh, sh + v3(0.10, 0.08 * s, -0.08) + v3(*a) * 0.4, sh + v3(*a)], [0.155, 0.13, 0.115], q, n=16, s=4))
    hide = fuse(parts, wool(painted=True, deep=0.36), voxel=0.032, smooth=6); hl = lambda f: (lambda P: f(local(P, HM))); keep = None
    if op:
        c, r = v3(0, -1.42, -0.42), v3(0.80, 1.02, 0.40)
        with at(m=HM): carve(hide, ball(c, r, clay('#a82c4c', rough=0.45, sss=0), n=48, m=32))
        keep = lambda p: (((local(p, HM) - c) / (r + 0.03)) ** 2).sum(1) > 1
    Hh = Hide(hide); rosy = [(hl(lambda P, s=s: 0.85 * blob((0.76 * s, -0.62, -0.34) if kind != 'puff' else (0.90 * s, -0.86, -0.34), (0.24, 0.34, 0.20) if kind != 'puff' else (0.34, 0.40, 0.30))(P)), '#ff9aa6') for s in (-1, 1)]; crown = lambda P: 0.35 * np.clip((P[:, 2] - hd[2] - 0.1) / 0.5, 0, 1)
    dye(hide, tint(GRN, *rosy, (crown, '#4fb85a')))
    fur(hide, 26000, 0.030, r=0.0024, mat=fluff(painted=True, dark='#6aa86a', root=0.25), comb=(-0.4, 0, -0.5), wild=0.6, seed=6, keep=keep, col=tint('#9be886', *rosy, (crown, '#78cf74')))
    with at(m=B):       # belly
        Hb.patch((0.62, -0.62, 0.02), lambda a: (0.36 * sin(a), 0.50 * cos(a)), wool(BEL, scale=1.6, deep=0.20), d=(-0.78, 0.70, 0), side=(0.70, 0.78, 0), up=0.035, thick=0.03, n=44, sew=yarn('#e8a040'), every=20, sr=0.011)
    # crest down the back
    top = [np.array(HM @ Vector(p)) for p in ((0, -0.30, 0.90), (0, 0.10, 1.0), (0, 0.55, 0.82), (0, 0.86, 0.40))]; bk = [b(-0.33, 0, 0.62), b(-0.50, 0, 0.32), b(-0.58, 0, 0.02)]; tp = [spline(tl, 8)[int(u * (len(spline(tl, 8)) - 1))] for u in (0.42, 0.62, 0.80)]
    for j, p in enumerate(top + bk + tp):
        n = unit(p - hd) if j < 4 else unit(p - b(0, 0, 0.1)) if j < 7 else v3(-0.35, 0, 0.95) if j < 9 else v3(-0.9, 0, 0.4); r = (0.12, 0.155, 0.16, 0.14, 0.13, 0.14, 0.13, 0.10, 0.085, 0.07)[j]
        tube([p - n * 0.05, p + n * r * 1.1, p + n * r * 2.1], [r, r * 0.72, r * 0.12], wool('#ffa53f', scale=2, deep=0.22), n=14, s=4, flat=(1, 0.42), side=np.cross(n, (0, 1, 0)))
    e = spline(tl, 8); t = unit(e[-1] - e[-2])      # a heart on the end of the tail
    with at(m=basis(e[-1] + t * 0.10, t, (0, 1, 0))): slab([(x, z + 0.03) for x, z in [heart(0.17)(a) for a in np.linspace(0, TAU, 26, endpoint=False)]], 0.09, wool('#ffa53f', scale=2, deep=0.22), bev=0.035, y=-0.045)
    for an, f, u in feet: sock(an, f, u)
    # wings
    if fly: d1, d2 = {0: ((-0.30, -0.35, 1.0), (0.10, 0.40, 1.0)), 1: ((-1.0, -0.50, 0.50), (-0.70, 0.45, 0.85)), 2: ((-0.62, -0.75, -0.80), (-1.0, 0.45, -0.25)), 3: ((-1.0, -0.55, -0.02), (-0.95, 0.45, 0.42))}[i]; L = 1.16
    else: d1, d2 = {'sit': ((-0.88, -0.35, 0.62 + 0.25 * i), (-0.62, 0.4, 0.85 + 0.2 * i)), 'puff': ((-0.75, -0.3, 0.95), (-0.42, 0.4, 0.95)), 'fire': ((-0.95, -0.3, 0.75), (-0.62, 0.4, 0.95))}[kind]; L = 0.80
    bat(b(-0.26, 0.22, 0.46), d2, (0.15, -1, 0.1), L=L, mat='#ffa63f'); bat(b(-0.24, -0.26, 0.44), d1, (0.15, -1, 0.1), L=L)
    return dface(Hh, HM, kind, i, ink)


def dface(Hh, HM, kind, i, ink):
    out = {}
    with at(m=HM):
        for s in (-1, 1):
            k, look, al, sl = {'sit': ('open' if not i else 'happy', (0.05, 0.05), 28, 0.28), 'puff': ('wide', (0, -0.45), 14, 0.2), 'fire': ('open', (0.25, -0.2), 30, 0.05), 'fly': ('tight' if i == 2 else 'happy' if i == 0 else 'open', (0.1, 0.5), 28, 0.30)}[kind]
            c, nr = Hh.hit((0.40 * s * 2.2, -0.86 * 2.2, 0.34), (-0.40 * s, 0.86, 0.0)); eye(c - unit(v3(0.40 * s, -0.86, 0)) * 0.10, (0.34 * s, -0.93, 0.05), 0.325, k, look=(look[0] - (0.75 * s if kind == 'puff' else 0), look[1]), lid='#a4ea8a', skin='#74d464', s=s, big=0.66, al=al, slant=sl, ink=ink, spark=1.15)
            with at((0.40 * s, 0.05, 0.86), (0.10, 0.28 * s, 0)): tube([(0, 0, 0), (0.03 * s, 0.03, 0.20), (-0.02 * s, 0.05, 0.40)], [0.15, 0.115, 0.03], clay('#fff0cc', rough=0.5, lumps=1.4), n=16, s=5)
            tube([(0.88 * s, 0.10, 0.22), (1.16 * s, 0.14, 0.36), (1.36 * s, 0.16, 0.30)], [0.13, 0.17, 0.03], wool('#5fbf58'), n=14, s=5, flat=(1, 0.35), side=(0, 0, 1))
            ny, nz = (-1.30, -0.02) if kind != 'fire' else (-1.50, 0.22); p = Hh.hit((0.22 * s, -3, nz))[0]; ball(p, (0.05, 0.035, 0.045), clay('#2f6a3a', sss=0), n=12, m=9)
        ce = v3(0, -0.62, 0); W_ = lambda a, z, up=0.008: Hh.hit(ce + v3(sin(a), -cos(a), 0) * 3 + v3(0, 0, z), v3(-sin(a), cos(a), 0), up)[0]
        if kind == 'sit':
            tube([W_(u * 1.25, -0.36 + 0.17 * u * u) for u in np.linspace(-1, 1, 15)], [0.016, 0.036, 0.04, 0.036, 0.016], ink, n=8, s=2)
            for a in (-0.48,): p = W_(a, -0.33, 0.02); tube([p + v3(0, 0, 0.02), p + v3(-0.01, -0.02, -0.06), p + v3(-0.01, -0.01, -0.14)], [0.055, 0.048, 0.012], gloss('#fffaf0', rough=0.2), n=10, s=3)
        elif kind == 'puff': c = W_(0.0, -0.36, 0.0); ring([c + v3(cos(a) * 0.10, -0.02, sin(a) * 0.075) for a in np.linspace(0, TAU, 14, endpoint=False)], 0.045, wool('#4fa850'), n=8, s=2); ball(c, (0.075, 0.03, 0.05), clay('#7a2038', sss=0), n=12, m=9)
        elif kind == 'fly':
            f = lambda u, v: W_((u - 0.5) * 1.5, -0.30 + 0.10 * (2 * u - 1) ** 2 - 0.20 * v * (1 - (2 * u - 1) ** 2), 0.02); sheet(f, 20, 7, clay('#7a2038', rough=0.4, sss=0)); tube([f(u, 0) for u in np.linspace(0, 1, 13)], [0.02, 0.036, 0.02], ink, n=8, s=1); tube([f(u, 1) for u in np.linspace(0, 1, 13)], [0.02, 0.034, 0.02], ink, n=8, s=1)
            t = f(0.62, 0.7); sd = 0.10 * (1 if i % 2 else -1); tube([t + v3(0, 0.06, 0.02), t + v3(0.02, -0.12, -0.05), t + v3(0.05 + sd * 0.4, -0.18, -0.24), t + v3(0.06 + sd, -0.16, -0.36)], [0.10, 0.12, 0.115, 0.08], clay('#ff7f94', rough=0.35), n=14, s=4, flat=(1, 0.40), side=(1, 0, 0))
        else:
            lay = lambda y: Hh.hit((0, y, -0.45), (0, 0, -1), 0.035)[0]; tube([lay(-0.62), lay(-0.86), lay(-1.06), lay(-1.18) + v3(0, -0.10, -0.01)], [0.20, 0.25, 0.24, 0.15], clay('#ff8aa0', rough=0.35), n=18, s=5, flat=(1, 0.30), side=(1, 0, 0))
            for s in (-1, 1): p = Hh.hit((0.30 * s, -1.24, -0.35), (0, 0, 1))[0]; tube([p + v3(0, 0, 0.05), p + v3(0, 0, -0.03), p + v3(0, 0, -0.16)], [0.075, 0.068, 0.012], gloss('#fffaf0', rough=0.2), n=10, s=3)
            out['mouth'] = pic((0, -1.30, -0.42))
    if kind == 'fly':       # hard work
        for x, z, r in ((-1.06, 1.02, 0.06), (-1.30, 0.66, 0.05)) if i % 2 else ((-1.16, 0.84, 0.055), (-0.92, 1.24, 0.05)):
            with at(m=HM): tube([(x, -0.35, z), (x - 0.03, -0.35, z - 0.05), (x + 0.06, -0.35, z + 0.20)][1:], [r * 1.6, 0.01], gloss('#a8e4ff', rough=0.08), n=12, s=4).visible_shadow = False
    return out or None


BBOX, CBOX, DBOX, FBOX = (-35, -62, 23, 2), (0, 0, 34, 17), (-18, -29, 13, 3), (-19, -33, 14, 5)
EYES = [(13, 6.2, 6, '#ffd84a'), (21, 6.2, 6, '#ffd84a')]
SPRITES = {
    **{f'unicorn-walk-{i}': dict(box=UBOX, ppu=6, stride=27.4, make=(lambda i=i: walking(i))) for i in range(6)},
    'unicorn-rear': dict(box=UBOX, ppu=6, make=rearing), 'unicorn-bow': dict(box=UBOX, ppu=6, make=bowing),
    'unicorn-look': dict(box=UBOX, ppu=6, make=lambda: unicorn(hrot=(0.04, 0.08, 0.14), look=(0, 0), neck=0.24, sway=0.4)),
    **{f'bear-bike-{i}': dict(box=BBOX, ppu=6, stride=46.5, make=(lambda i=i: bear(i))) for i in range(4)}, 'bear-wave': dict(box=BBOX, ppu=6, make=lambda: bear(0, wave=True)),
    'cellar-eyes': dict(box=CBOX, glow=EYES, make=lambda: monster('eyes')), 'cellar-blink': dict(box=CBOX, make=lambda: monster('blink')),
    **{f'cellar-{k}': dict(box=CBOX, make=(lambda k=k: monster(k))) for k in ('peek', 'grin', 'sing', 'paw')}, 'cellar-fingers': dict(box=CBOX, make=fingers),
    **{f'dragon-sit-{i}': dict(box=DBOX, make=(lambda i=i: dragon('sit', i))) for i in range(2)}, 'dragon-puff': dict(box=DBOX, make=lambda: dragon('puff')), 'dragon-fire': dict(box=DBOX, make=lambda: dragon('fire')),
    **{f'dragon-fly-{i}': dict(box=FBOX, make=(lambda i=i: dragon('fly', i))) for i in range(4)}}
