"""The puppet workshop.

Clay, wool, wood, enamel and very small lamps, for Blender 4.5 (Cycles).

One Blender unit is ten of the units the game thinks in, so a window opening is
16.8 wide and 12.2 high and a standing adult is about nine tall. The camera looks
in from the street (+Y is into the room). `W(x, y, d)` gives the place that shows
up at (x, y) in the game's window coordinates when it is `d` units deep.
"""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Euler

PI, TAU = math.pi, math.tau
sin, cos, sqrt = math.sin, math.cos, math.sqrt
CAM, EYE = 30.0, 8.0
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')


def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def rad(d): return d * PI / 180
def v3(*a): return np.array(a, dtype=float)
def unit(v): v = np.asarray(v, float); n = np.linalg.norm(v); return v / (n if n > 1e-9 else 1)


def lin(h, a=1.0):
    """'#rrggbb' to linear light."""
    if not isinstance(h, str): return tuple(h) + ((a,) if len(h) == 3 else ())
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(q / 12.92 if q <= 0.04045 else ((q + 0.055) / 1.055) ** 2.4 for q in c) + (a,)


def mix(a, b, t):
    a, b = lin(a), lin(b)
    return tuple(lerp(p, q, t) for p, q in zip(a, b))


def W(x, y, d=0.0):
    D = d / 10; f = (CAM + D) / CAM
    return v3((x - 84) / 10 * f, D, EYE + ((122 - y) / 10 - EYE) * f)


def S(d): return (CAM + d / 10) / CAM


def on(x, d, z=0.0):
    """A spot on the floor: at x across the picture, d deep."""
    p = W(x, 100, d); return v3(p[0], p[1], z)


# ---------- scene ----------

def reset(w=1008, h=732, spp=96, look='None', view='Khronos PBR Neutral', expo=0.32):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear(); FONTS.clear(); at.stack[:] = [Matrix.Identity(4)]
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    c = sc.cycles
    c.device = 'GPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    try: c.denoising_use_gpu = True
    except Exception: pass
    c.max_bounces = 8; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transmission_bounces = 6; c.transparent_max_bounces = 8
    c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = 1.0
    c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.use_persistent_data = True; r.film_transparent = False
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'; r.image_settings.compression = 20
    sc.view_settings.view_transform = view
    try: sc.view_settings.look = look
    except Exception as e: print('look', e)
    sc.view_settings.exposure = expo
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    world('#26305a', 0.12)
    for n in ('set', 'act'):
        k = bpy.data.collections.new(n); sc.collection.children.link(k)
    into.now = bpy.data.collections['set']
    return sc


def world(col, k):
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = lin(col); bg.inputs[1].default_value = k


def room_camera(fstop=None, focus=38):
    cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam)
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = (0, -CAM, EYE); o.rotation_euler = (PI / 2, 0, 0)
    cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; cam.lens = 36 * CAM / 16.8
    cam.shift_y = (6.1 - EYE) / 16.8; cam.clip_end = 500
    if fstop:
        cam.dof.use_dof = True; cam.dof.focus_distance = CAM + focus / 10; cam.dof.aperture_fstop = fstop
    return o


def shoot(path, spp=None):
    sc = bpy.context.scene
    if spp: sc.cycles.samples = spp
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


class into:
    """Which box new things are put in: 'set' stays, 'act' is cleared between frames."""
    now = None

    def __init__(self, n): self.n = n
    def __enter__(self): self.old = into.now; into.now = bpy.data.collections[self.n]
    def __exit__(self, *a): into.now = self.old


def clear(n='act'):
    for o in list(bpy.data.collections[n].objects):
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d and d.users == 0:
            if isinstance(d, bpy.types.Mesh): bpy.data.meshes.remove(d)
            elif isinstance(d, bpy.types.Curve): bpy.data.curves.remove(d)
            elif isinstance(d, bpy.types.Light): bpy.data.lights.remove(d)


class at:
    """Move the workbench: everything made inside is placed with this transform."""
    stack = [Matrix.Identity(4)]

    def __init__(self, loc=(0, 0, 0), rot=(0, 0, 0), k=1, m=None, order='XYZ'):
        if m is None:
            s = (k, k, k) if not hasattr(k, '__len__') else k
            m = Matrix.Translation(Vector([float(q) for q in loc])) @ Euler([float(q) for q in rot], order).to_matrix().to_4x4() @ Matrix.Diagonal((*[float(q) for q in s], 1))
        self.m = m

    def __enter__(self): at.stack.append(at.stack[-1] @ self.m); return self
    def __exit__(self, *a): at.stack.pop()


def here(p):
    """A point on the workbench, in the room."""
    return np.array(at.stack[-1] @ Vector([float(q) for q in p]))


def basis(o, z, y=None):
    """A bench at `o` whose +Z runs along `z` and whose +Y is as near `y` as it can be."""
    z = unit(z); y = np.asarray((0, 1, 0) if y is None else y, float)
    y = y - z * np.dot(y, z)
    if np.linalg.norm(y) < 1e-5: y = np.cross(z, (1, 0, 0))
    y = unit(y); x = np.cross(y, z)
    return Matrix(((x[0], y[0], z[0], o[0]), (x[1], y[1], z[1], o[1]), (x[2], y[2], z[2], o[2]), (0, 0, 0, 1)))


# ---------- making a mesh ----------

def mk(V, F, mat, uv=None, col=None, smooth=True, name='o', bev=0, sub=0, sharp=None):
    V = np.asarray(V, float).reshape(-1, 3)
    M = np.array(at.stack[-1]); w = V @ M[:3, :3].T + M[:3, 3]
    me = bpy.data.meshes.new(name)
    if np.linalg.det(M[:3, :3]) < 0: F = [tuple(f)[::-1] for f in F]; uv = None if uv is None else np.asarray(uv)[:, ::-1]
    me.from_pydata(w.tolist(), [], [tuple(int(q) for q in f) for f in F])
    a = me.attributes.new('loc', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', V.astype(np.float32).ravel())
    if uv is not None:
        l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if col is not None:
        k = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', np.asarray(col, np.float32).ravel())
    me.update(); me.validate()
    if smooth: me.shade_smooth()
    if sharp: me.set_sharp_from_angle(angle=rad(sharp))
    o = bpy.data.objects.new(name, me); into.now.objects.link(o)
    if mat: me.materials.append(mat)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = rad(32); b.harden_normals = True
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o


def grid(m, n, closed, vs=None, us=1.0):
    """Faces and corner UVs of an m by n sheet of points."""
    nn = n if closed else n - 1
    i, j = np.meshgrid(np.arange(m - 1), np.arange(nn), indexing='ij'); i, j = i.ravel(), j.ravel()
    F = np.stack([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j], 1)
    vs = np.linspace(0, 1, m) if vs is None else np.asarray(vs, float)
    u0, u1, v0, v1 = j / nn * us, (j + 1) / nn * us, vs[i], vs[i + 1]
    U = np.stack([np.stack([u0, v0], 1), np.stack([u1, v0], 1), np.stack([u1, v1], 1), np.stack([u0, v1], 1)], 1)
    return F, U


def loft(R, mat, closed=True, cap=(True, True), vs=None, us=1.0, col=None, **k):
    R = np.asarray(R, float); m, n, _ = R.shape
    F, U = grid(m, n, closed, vs, us)
    F = [tuple(f) for f in F]; U = U.reshape(-1, 2)
    if closed:
        if cap[0]: F.append(tuple(range(n))[::-1]); U = np.r_[U, np.zeros((n, 2))]
        if cap[1]: F.append(tuple(range((m - 1) * n, m * n))); U = np.r_[U, np.ones((n, 2))]
    return mk(R.reshape(-1, 3), F, mat, uv=U, col=col, **k)


def spline(P, s=6, closed=False):
    P = np.asarray(P, float); n = len(P)
    if n == 2 and not closed: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, s + 1)[:, None]
    out = []
    for i in range(n if closed else n - 1):
        p1, p2 = P[i], P[(i + 1) % n]
        p0 = P[i - 1] if (i > 0 or closed) else 2 * p1 - p2
        p3 = P[(i + 2) % n] if (i + 2 < n or closed) else 2 * p2 - p1
        for t in np.linspace(0, 1, s, endpoint=False):
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed: out.append(P[-1])
    return np.array(out)


def frames(C, side=None, closed=False):
    T = np.gradient(C, axis=0) if not closed else np.roll(C, -1, 0) - np.roll(C, 1, 0)
    T /= np.maximum(np.linalg.norm(T, axis=1), 1e-9)[:, None]
    A = np.zeros_like(T)
    if side is not None:
        s = np.asarray(side, float)
        A = s - (T @ s)[:, None] * T
        bad = np.linalg.norm(A, axis=1) < 1e-4
        if bad.any(): A[bad] = np.cross(T[bad], (0.3, 0.9, 0.1))
    else:
        t = T[0]; a = np.cross(t, (0, 0, 1)) if abs(t[2]) < 0.9 else np.cross(t, (0, 1, 0))
        for i in range(len(T)):
            a = a - T[i] * np.dot(a, T[i]); a = unit(a); A[i] = a
    A /= np.maximum(np.linalg.norm(A, axis=1), 1e-9)[:, None]
    return T, A, np.cross(T, A)


def tube(P, r, mat, n=14, s=6, flat=(1, 1), side=None, caps=(1, 1), raw=False, wob=0, **k):
    """A sausage through points P with radii r. `flat` squashes it, `side` says which way is wide."""
    P = np.asarray(P, float)
    r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(len(P), float(r))
    Q = np.c_[P, r]; Q = Q if raw else spline(Q, s)
    C, R = Q[:, :3], np.maximum(Q[:, 3], 1e-4)
    T, A, B = frames(C, side)
    a = np.arange(n) / n * TAU; ca, sa = np.cos(a)[:, None] * flat[0], np.sin(a)[:, None] * flat[1]
    f = (flat[0] + flat[1]) / 2
    rings, vs, L = [], [], np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    add = lambda c, i, rr, v: (rings.append(c + rr * (ca * A[i] + sa * B[i])), vs.append(v))
    if caps[0]:
        for q in (82, 60, 38, 17): add(C[0] - T[0] * R[0] * f * sin(rad(q)) * caps[0], 0, R[0] * cos(rad(q)), L[0] - R[0] * sin(rad(q)))
    for i in range(len(C)): add(C[i], i, R[i] * (1 + (wob * random.uniform(-1, 1) if wob else 0)), L[i])
    if caps[1]:
        for q in (17, 38, 60, 82): add(C[-1] + T[-1] * R[-1] * f * sin(rad(q)) * caps[1], -1, R[-1] * cos(rad(q)), L[-1] + R[-1] * sin(rad(q)))
    return loft(rings, mat, vs=vs, **k)


def ring(P, r, mat, n=10, s=4, flat=(1, 1), side=None, **k):
    """A closed tube."""
    C = spline(P, s, True); T, A, B = frames(C, side, True)
    if side is None:
        # undo the twist left over after going round
        pass
    a = np.arange(n) / n * TAU
    R = [C[i % len(C)] + r * (np.cos(a)[:, None] * flat[0] * A[i % len(C)] + np.sin(a)[:, None] * flat[1] * B[i % len(C)]) for i in range(len(C) + 1)]
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[C, C[:1]], axis=0), axis=1))]
    return loft(R, mat, cap=(False, False), vs=L, **k)


def hoop(R, r, mat, m=36, axis='z', **k):
    """A torus round the bench's origin."""
    a = np.arange(m) / m * TAU; z = np.zeros(m)
    P = {'z': np.stack([np.cos(a) * R, np.sin(a) * R, z], 1), 'y': np.stack([np.cos(a) * R, z, np.sin(a) * R], 1), 'x': np.stack([z, np.cos(a) * R, np.sin(a) * R], 1)}[axis]
    side = {'z': (0, 0, 1), 'y': (0, 1, 0), 'x': (1, 0, 0)}[axis]
    return ring(P, r, mat, s=1, side=side, **k)


def lathe(prof, mat, n=40, s=0, turn=TAU, wave=None, **k):
    """Turn a profile of (radius, height) round the Z axis."""
    Q = np.asarray(prof, float)
    if s: Q = spline(Q, s)
    full = abs(turn - TAU) < 1e-6
    a = np.arange(n if full else n + 1) / n * turn
    R = [np.stack([np.cos(a) * max(r, 1e-3) * (1 if wave is None else 1 + wave(a, z)), np.sin(a) * max(r, 1e-3) * (1 if wave is None else 1 + wave(a, z)), np.full(len(a), z)], 1) for r, z in Q]
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    return loft(R, mat, closed=full, cap=(Q[0][0] < 0.02, Q[-1][0] < 0.02), vs=L, **k)


def ball(c, r, mat, n=28, m=18, rot=(0, 0, 0), warp=None, paint=None, **k):
    """A ball, or an egg if r has three numbers. `warp` bends the unit ball first, `paint` colours it."""
    r = (r, r, r) if not hasattr(r, '__len__') else r
    p = np.linspace(-PI / 2, PI / 2, m); p[0] += 0.01; p[-1] -= 0.01
    a = np.arange(n) / n * TAU
    V = np.stack([np.outer(np.cos(p), np.cos(a)), np.outer(np.cos(p), np.sin(a)), np.outer(np.sin(p), np.ones(n))], 2).reshape(-1, 3)
    if warp is not None: V = warp(V)
    col = paint(V) if paint is not None else None
    with at(c, rot, r):
        return loft(V.reshape(m, n, 3), mat, col=col, **k)


def box(c, s, mat, bev=0.05, rot=(0, 0, 0), **k):
    x, y, z = [q / 2 for q in s]
    V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    U = [(0, 0), (1, 0), (1, 1), (0, 1)] * 6
    with at(c, rot): return mk(V, F, mat, uv=U, bev=min(bev, min(s) * 0.45), **k)


def slab(pts, depth, mat, bev=0.03, y=0.0, s=0, **k):
    """A flat outline in the picture plane, cut out of board `depth` thick, front face at y."""
    p = np.asarray(pts, float)
    if s: p = spline(p, s, True)
    if np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]) < 0: p = p[::-1]
    n = len(p); lo, hi = p.min(0), p.max(0); uv = (p - lo) / np.maximum(hi - lo, 1e-6)
    V = np.r_[np.c_[p[:, 0], np.full(n, y), p[:, 1]], np.c_[p[:, 0], np.full(n, y + depth), p[:, 1]]]
    F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
    U = np.r_[uv, uv[::-1], np.zeros((n * 4, 2))]
    return mk(V, F, mat, uv=U, bev=bev, **k)


def card(c, w, h, mat, rot=(0, 0, 0), **k):
    """A picture facing us, UV 0..1."""
    with at(c, rot): return mk([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], mat, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False, **k)


def sheet(f, nu, nv, mat, thick=0, closed=False, us=1.0, vs=None, **k):
    """A surface: f(u, v) for u, v in 0..1."""
    R = [[f(j / (nu if closed else nu - 1), i / (nv - 1)) for j in range(nu)] for i in range(nv)]
    o = loft(R, mat, closed=closed, cap=(False, False), us=us, vs=vs, **k)
    if thick:
        m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = thick; m.offset = 0
    return o


def fuse(objs, mat, voxel=0.05, smooth=6, name='fused'):
    """Press lumps of clay together until the joins are gone."""
    bm = bmesh.new(); dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = o.evaluated_get(dg).to_mesh(); bm.from_mesh(me); o.evaluated_get(dg).to_mesh_clear()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for l in list(me.attributes):
        if l.name in ('loc', 'Col', 'uv'): me.attributes.remove(l)
    for o in objs:
        d = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.meshes.remove(d)
    t = bpy.data.objects.new(name, me); into.now.objects.link(t)
    r = t.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth: s = t.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = 0.5
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    out = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t, do_unlink=True); bpy.data.meshes.remove(me)
    out.materials.clear(); out.materials.append(mat)
    n = len(out.vertices); co = np.zeros(n * 3, np.float32); out.vertices.foreach_get('co', co)
    a = out.attributes.new('loc', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', co)
    out.shade_smooth()
    o = bpy.data.objects.new(name, out); into.now.objects.link(o)
    return o


FONTS = {}


def text(s, size, mat, c=(0, 0, 0), rot=(0, 0, 0), font='sign', depth=0.02, bev=0.0, align='CENTER', space=1.0):
    k = bpy.data.curves.new('t', 'FONT'); k.body = s; k.size = size; k.extrude = depth; k.bevel_depth = bev
    k.align_x = align; k.align_y = 'CENTER'; k.space_character = space
    p = os.path.join(HERE, 'fonts', {'sign': 'SofiaSansCondensed-Bold.ttf', 'voice': 'SortsMillGoudy-Italic.ttf'}[font])
    if os.path.exists(p): FONTS.setdefault(p, None); FONTS[p] = FONTS[p] if FONTS[p] and FONTS[p].name in bpy.data.fonts else bpy.data.fonts.load(p); k.font = FONTS[p]
    k.materials.append(mat); o = bpy.data.objects.new('t', k)
    o.matrix_world = at.stack[-1] @ Matrix.Translation(Vector([float(q) for q in c])) @ Euler([float(q) for q in rot]).to_matrix().to_4x4() @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4()
    into.now.objects.link(o)
    return o


# ---------- materials ----------

MATS = {}


def cached(f):
    def g(*a, **k):
        key = (f.__name__, a, tuple(sorted(k.items())))
        if key not in MATS: MATS[key] = f(*a, **k)
        return MATS[key]
    g.__name__ = f.__name__
    return g


class Nodes:
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.t.nodes.clear()
        self.out = self.add('OutputMaterial'); self.b = self.add('BsdfPrincipled')
        self.t.links.new(self.b.outputs[0], self.out.inputs[0])

    def add(self, kind, ins=None, **props):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (ins or {}).items(): self.put(n.inputs[k], v)
        return n

    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node): self.t.links.new(v.outputs[0], sock)
        else: sock.default_value = v

    def set(self, **k):
        N = {'color': 'Base Color', 'rough': 'Roughness', 'metal': 'Metallic', 'sss': 'Subsurface Weight', 'sssr': 'Subsurface Radius', 'ssss': 'Subsurface Scale', 'spec': 'Specular IOR Level',
             'sheen': 'Sheen Weight', 'sheenr': 'Sheen Roughness', 'sheenc': 'Sheen Tint', 'coat': 'Coat Weight', 'coatr': 'Coat Roughness', 'trans': 'Transmission Weight', 'ior': 'IOR', 'glow': 'Emission Strength', 'glowc': 'Emission Color', 'normal': 'Normal', 'alpha': 'Alpha'}
        for a, v in k.items():
            if v is not None: self.put(self.b.inputs[N[a]], v)
        return self

    def m1(self, op, a, b=None, c=None, clampd=False):
        n = self.add('Math', operation=op); n.use_clamp = clampd
        for i, v in enumerate((a, b, c)):
            if v is not None: self.put(n.inputs[i], v)
        return n.outputs[0]

    def loc(self): return self.add('Attribute', attribute_name='loc').outputs['Vector']
    def uv(self): return self.add('Attribute', attribute_name='uv').outputs['Vector']

    def scaled(self, vec, k):
        n = self.add('VectorMath', operation='MULTIPLY'); self.put(n.inputs[0], vec); n.inputs[1].default_value = k if hasattr(k, '__len__') else (k, k, k)
        return n.outputs[0]

    def noise(self, vec, scale, detail=3, rough=0.55, dist=0.0):
        return self.add('TexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': dist}).outputs[0]

    def ramp(self, fac, stops, mode='LINEAR'):
        n = self.add('ValToRGB'); self.put(n.inputs[0], fac); e = n.color_ramp; e.interpolation = mode
        while len(e.elements) > 1: e.elements.remove(e.elements[-1])
        for i, (p, c) in enumerate(stops):
            q = e.elements[0] if i == 0 else e.elements.new(p); q.position = p; q.color = lin(c)
        return n.outputs[0]

    def blend(self, fac, a, b, mode='MIX'):
        n = self.add('Mix', data_type='RGBA', blend_type=mode)
        self.put(n.inputs[0], fac)
        for s, v in ((6, a), (7, b)): self.put(n.inputs[s], lin(v) if isinstance(v, str) or (isinstance(v, tuple) and len(v) in (3, 4)) else v)
        return n.outputs[2]

    def bump(self, h, dist=0.03, k=1.0, prev=None):
        n = self.add('Bump', {'Height': h, 'Distance': dist, 'Strength': k})
        if prev is not None: self.put(n.inputs['Normal'], prev)
        return n.outputs[0]


def shade(n, c, k=0.09, scale=0.7):
    """Nothing made by hand is quite one colour."""
    v = n.noise(n.loc(), scale, 3)
    return n.blend(n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', v, 0.5)), k * 8, clampd=True), c, (0.32, 0.16, 0.16, 1), 'MULTIPLY') if k else c


@cached
def clay(hex='#e8b48c', rough=0.5, sss=0.18, lumps=1.0, painted=False, scale=1.0, spec=0.42, coat=0.0):
    n = Nodes('clay'); L = n.loc()
    c = n.add('Attribute', attribute_name='Col').outputs['Color'] if painted else lin(hex)
    v = n.noise(L, 1.1 * scale, 2)
    c = n.blend(0.1, c, n.ramp(v, [(0.3, '#8a5a50'), (0.7, '#ffffff')]), 'MULTIPLY')
    h1 = n.noise(L, 2.2 * scale, 2); h2 = n.noise(L, 26 * scale, 3)
    nb = n.bump(h2, 0.012, 0.32 * lumps, n.bump(h1, 0.10, 0.45 * lumps))
    n.set(color=c, rough=rough, sss=sss, sssr=(1.0, 0.32, 0.16), ssss=0.35, spec=spec, normal=nb, coat=coat, coatr=0.2)
    return n.m


@cached
def felt(hex, rough=0.95, sheen=0.5, fuzz=1.0, scale=1.0):
    n = Nodes('felt'); L = n.loc()
    a = n.noise(L, 9 * scale, 6, 0.75); b = n.noise(L, 42 * scale, 4, 0.7)
    c = n.blend(0.42, lin(hex), n.ramp(a, [(0.3, '#6a6470'), (0.5, '#d8d4d8'), (0.72, '#ffffff')]), 'MULTIPLY')
    nb = n.bump(b, 0.03, 0.7 * fuzz, n.bump(a, 0.06, 0.6 * fuzz))
    n.set(color=c, rough=rough, sheen=sheen, sheenr=0.45, sheenc=lin(hex), spec=0.12, normal=nb)
    return n.m


@cached
def cloth(hex, hex2=None, pat=None, k=(6, 6), rough=0.88, weave=90, wrinkle=1.0, sheen=0.25, duty=0.5, uv=True):
    """Cotton. pat: stripes (round), hoops (along), check, dots."""
    n = Nodes('cloth'); U = n.uv() if uv else n.loc()
    sp = n.add('SeparateXYZ', {0: U}); x, y = sp.outputs[0], sp.outputs[1]
    c = lin(hex)
    fr = lambda q, m: n.m1('FRACT', n.m1('MULTIPLY', q, m))
    if pat in ('stripes', 'hoops'):
        f = n.m1('LESS_THAN', fr(x if pat == 'stripes' else y, k[0]), duty); c = n.blend(f, c, hex2)
    elif pat == 'check':
        a = n.m1('LESS_THAN', fr(x, k[0]), 0.5); b = n.m1('LESS_THAN', fr(y, k[1]), 0.5)
        c = n.blend(n.m1('MULTIPLY', n.m1('ADD', a, b), 0.5), c, hex2)
    elif pat == 'dots':
        row = n.m1('FLOOR', n.m1('MULTIPLY', y, k[1])); sh = n.m1('MULTIPLY', n.m1('MODULO', row, 2), 0.5)
        a = n.m1('SUBTRACT', n.m1('FRACT', n.m1('ADD', n.m1('MULTIPLY', x, k[0]), sh)), 0.5); b = n.m1('SUBTRACT', fr(y, k[1]), 0.5)
        d = n.m1('SQRT', n.m1('ADD', n.m1('MULTIPLY', a, a), n.m1('MULTIPLY', b, b)))
        c = n.blend(n.m1('LESS_THAN', d, duty * 0.5), c, hex2)
    L = n.loc()
    w = n.noise(L, 1.6, 2, 0.5, 0.6); g = n.noise(L, 30, 3, 0.7)
    c = n.blend(0.3, c, n.ramp(g, [(0.25, '#8a8490'), (0.65, '#ffffff')]), 'MULTIPLY')
    nb = n.bump(g, 0.02, 0.45, n.bump(w, 0.22 * wrinkle, 0.55))
    n.set(color=c, rough=rough, sheen=sheen, sheenr=0.5, spec=0.15, normal=nb)
    return n.m


@cached
def knit(hex, hex2=None, n1=36, n2=6.5, stripe=None, duty=0.5, hex3=None, rib=False, rough=0.95):
    """Wool in rows of little Vs. n1 stitches round, n2 rows to the unit. stripe = rows of the second colour every so many units."""
    n = Nodes('knit'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]
    fx = n.m1('FRACT', n.m1('MULTIPLY', x, n1)); a = n.m1('ABSOLUTE', n.m1('SUBTRACT', fx, 0.5))
    skew = n.m1('ADD', n.m1('MULTIPLY', y, n2), n.m1('MULTIPLY', a, -1.3))
    fy = n.m1('ABSOLUTE', n.m1('SUBTRACT', n.m1('FRACT', skew), 0.5))
    leg = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', a, 0.25)), 3.6), clampd=True)
    row = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', fy, 1.7), clampd=True)
    h = n.m1('POWER', n.m1('MULTIPLY', leg, row), 0.55)
    c = lin(hex)
    if stripe:
        f = n.m1('LESS_THAN', n.m1('FRACT', n.m1('DIVIDE', n.m1('DIVIDE', n.m1('FLOOR', skew), n2), stripe)), duty)
        c = n.blend(f, c, hex2)
    g = n.noise(n.loc(), 34, 4, 0.75)
    c = n.blend(0.4, c, n.ramp(g, [(0.2, '#7a7480'), (0.7, '#ffffff')]), 'MULTIPLY')
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, h), 0.72), c, (0.13, 0.07, 0.1, 1), 'MULTIPLY')
    if rib:
        r = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', x, n1 * PI / 2)))
        nb = n.bump(g, 0.02, 0.4, n.bump(r, 0.09, 1.0))
    else: nb = n.bump(g, 0.02, 0.45, n.bump(h, 0.075, 1.0))
    n.set(color=c, rough=rough, sheen=0.35, sheenr=0.5, spec=0.1, normal=nb)
    return n.m


@cached
def yarn(hex, rough=0.85, twist=7.0, hex2=None):
    """A strand: hair, wool, rope."""
    n = Nodes('yarn'); sp = n.add('SeparateXYZ', {0: n.uv()}); x, y = sp.outputs[0], sp.outputs[1]
    s = n.m1('ABSOLUTE', n.m1('SINE', n.m1('MULTIPLY', n.m1('ADD', n.m1('MULTIPLY', x, 2.0), n.m1('MULTIPLY', y, twist)), PI)))
    g = n.noise(n.loc(), 20, 4, 0.7)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', 1.0, s), 0.55), lin(hex), (0.2, 0.12, 0.14, 1), 'MULTIPLY')
    c = n.blend(0.35, c, n.ramp(g, [(0.25, '#8a8088'), (0.7, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, sheen=0.3, sheenr=0.4, spec=0.2, normal=n.bump(s, 0.03, 0.9))
    return n.m


@cached
def wood(hex, dark=None, rough=0.42, grain=1.0, axis=2, coat=0.12, worn=0.0):
    n = Nodes('wood'); k = [5.0 * grain] * 3; k[axis] = 0.55 * grain
    L = n.scaled(n.loc(), tuple(k)); a = n.noise(L, 1.0, 5, 0.6, 1.4); b = n.noise(L, 5.0, 3, 0.7)
    d = dark or mix(hex, '#1c0a08', 0.55)
    c = n.blend(n.m1('MULTIPLY', n.m1('SUBTRACT', a, 0.32), 1.9, clampd=True), d, hex)
    c = n.blend(0.25, c, n.ramp(b, [(0.35, '#6a5a58'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, spec=0.35, coat=coat, coatr=0.3, normal=n.bump(b, 0.012, 0.35, n.bump(a, 0.03, 0.3)))
    return n.m


@cached
def paint(hex, rough=0.5, brush=1.0, spec=0.35, coat=0.0, wear=0.0, wearc='#b08a6a'):
    """Paint on wood, put on with a brush."""
    n = Nodes('paint'); L = n.loc()
    a = n.noise(n.scaled(L, (9, 9, 1.2)), 1.0, 4, 0.6); b = n.noise(L, 1.4, 3)
    c = n.blend(0.14, lin(hex), n.ramp(b, [(0.3, '#9a8a8a'), (0.7, '#ffffff')]), 'MULTIPLY')
    if wear:
        e = n.add('AmbientOcclusion', {'Distance': 0.18}, inside=True, samples=8).outputs[1]
        w = n.m1('GREATER_THAN', n.m1('ADD', n.m1('SUBTRACT', 1.0, e), n.m1('MULTIPLY', n.noise(L, 7, 4, 0.7), 0.5)), 1.02 - wear)
        c = n.blend(w, c, wearc)
    n.set(color=c, rough=rough, spec=spec, coat=coat, coatr=0.15, normal=n.bump(a, 0.02, 0.3 * brush))
    return n.m


@cached
def metal(hex='#d9ae5a', rough=0.28, bump=0.3):
    n = Nodes('metal'); a = n.noise(n.loc(), 5, 4, 0.6)
    n.set(color=n.blend(0.35, lin(hex), n.ramp(a, [(0.3, '#8a7a70'), (0.65, '#ffffff')]), 'MULTIPLY'), metal=1.0, rough=n.m1('ADD', rough - 0.08, n.m1('MULTIPLY', a, 0.2)), normal=n.bump(a, 0.02, bump))
    return n.m


@cached
def gloss(hex, rough=0.18, coat=0.6, sss=0.0, bump=0.4):
    """Enamel, china, lacquer."""
    n = Nodes('gloss'); a = n.noise(n.loc(), 1.6, 2)
    n.set(color=lin(hex), rough=rough, coat=coat, coatr=0.06, spec=0.5, sss=sss, ssss=0.2, normal=n.bump(a, 0.05, 0.25 * bump))
    return n.m


@cached
def glass(hex='#ffffff', rough=0.02, ior=1.35):
    n = Nodes('glass'); n.set(color=lin(hex), trans=1.0, rough=rough, ior=ior, spec=0.5)
    # let light through to whatever is behind
    lp = n.add('LightPath'); tr = n.add('BsdfTransparent', {'Color': mix(hex, '#ffffff', 0.6)}); mx = n.add('MixShader', {0: lp.outputs['Is Shadow Ray'], 1: n.b.outputs[0], 2: tr.outputs[0]})
    n.t.links.new(mx.outputs[0], n.out.inputs[0])
    return n.m


@cached
def lampglow(hex, k=6.0, hex2=None):
    n = Nodes('glow'); n.set(color=lin(hex), glow=k, glowc=lin(hex), rough=0.6)
    return n.m


@cached
def shadeglow(hex, k=2.0, z0=0.0, z1=1.0, pleats=0):
    """A lampshade with a bulb in it: brighter towards the middle."""
    n = Nodes('shade'); z = n.add('SeparateXYZ', {0: n.loc()}).outputs[2]
    f = n.m1('DIVIDE', n.m1('SUBTRACT', z, z0), z1 - z0); g = n.m1('SUBTRACT', 1.0, n.m1('MULTIPLY', n.m1('ABSOLUTE', n.m1('SUBTRACT', f, 0.4)), 1.25), clampd=True)
    a = n.noise(n.loc(), 14, 4, 0.7); nb = n.bump(a, 0.02, 0.4)
    n.set(color=lin(hex), rough=0.85, glowc=n.blend(g, mix(hex, '#a03010', 0.35), mix(hex, '#ffffff', 0.45)), glow=n.m1('MULTIPLY', n.m1('ADD', 0.35, g), k), normal=nb)
    return n.m


@cached
def image(path, rough=0.7, bump=0.3, coat=0.0, glow=0.0, rep=(1, 1), sheen=0.0, dist=0.02, spec=0.3, alpha=False, tint=None):
    """Something painted beforehand, in art/tex."""
    p = path if os.path.isabs(path) else os.path.join(TEX, path if '.' in path else path + next((e for e in ('.png', '.jpg') if os.path.exists(os.path.join(TEX, path + e))), '.png'))
    n = Nodes('img'); im = bpy.data.images.load(p, check_existing=True)
    t = n.add('TexImage', {0: n.scaled(n.uv(), (rep[0], rep[1], 1))}); t.image = im; t.interpolation = 'Cubic'
    a = n.noise(n.loc(), 16, 4, 0.7)
    c = t.outputs[0]
    if tint: c = n.blend(1.0, c, tint, 'MULTIPLY')
    n.set(color=c, rough=rough, coat=coat, spec=spec, sheen=sheen, normal=n.bump(a, dist, bump))
    if glow: n.set(glowc=c, glow=glow)
    if alpha: n.set(alpha=t.outputs[1])
    return n.m


@cached
def snow(k=1.0, blue=0.0):
    n = Nodes('snow'); L = n.loc()
    a = n.noise(L, 1.5, 3, 0.55); b = n.noise(L, 11, 5, 0.7); c = n.noise(L, 70, 2, 0.6)
    col = n.blend(n.m1('MULTIPLY', a, 0.5), (0.93, 0.95, 1.0, 1), (0.80, 0.87, 1.0, 1))
    nb = n.bump(c, 0.02, 0.5 * k, n.bump(b, 0.07, 0.5 * k, n.bump(a, 0.25, 0.4 * k)))
    n.set(color=col, rough=0.62, sss=0.35, sssr=(0.35, 0.55, 1.0), ssss=0.4, spec=0.35, normal=nb)
    return n.m


# ---------- light ----------

def bulb(c, hex, power, r=0.25):
    d = bpy.data.lights.new('b', 'POINT'); d.energy = power; d.color = lin(hex)[:3]; d.shadow_soft_size = r
    o = bpy.data.objects.new('b', d); o.location = here(c); into.now.objects.link(o); return o


def soft(c, to, size, hex, power, spread=180):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = power; d.color = lin(hex)[:3]; d.shape = 'RECTANGLE'
    d.size, d.size_y = size if hasattr(size, '__len__') else (size, size); d.spread = rad(spread)
    o = bpy.data.objects.new('a', d); c, to = here(c), here(to); o.location = c
    o.rotation_euler = Vector([float(q) for q in np.asarray(to) - np.asarray(c)]).to_track_quat('-Z', 'Y').to_euler()
    into.now.objects.link(o); return o


def spot(c, to, hex, power, angle=60, blend=0.5, r=0.3):
    d = bpy.data.lights.new('s', 'SPOT'); d.energy = power; d.color = lin(hex)[:3]; d.spot_size = rad(angle); d.spot_blend = blend; d.shadow_soft_size = r
    o = bpy.data.objects.new('s', d); c, to = here(c), here(to); o.location = c
    o.rotation_euler = Vector([float(q) for q in np.asarray(to) - np.asarray(c)]).to_track_quat('-Z', 'Y').to_euler()
    into.now.objects.link(o); return o
