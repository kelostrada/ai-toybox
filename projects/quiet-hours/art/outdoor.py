"""The street side of the workshop.

Out of doors the camera is orthographic and looks down a little, so walls stay square, sills show
their snow, and any piece can be moved about in the game without changing shape.

The game's picture coordinates again: x right, y DOWN, ten to the Blender unit. The wall of the house is
the plane Y = 0, the street is in front of it (Y < 0). `E(x, y, d)` is the point that shows up at (x, y)
when it is d units behind the wall (negative: in front of it).
"""
from people import *

TILT = rad(13)
CT, ST = math.cos(TILT), math.sin(TILT)
CW, CH, OW, OH, OX, OY, SIDEW, CORN, GF = 204, 162, 168, 122, 18, 20, 34, 16, 134
GRID = {
    'wide': [['novelist', 'leak', 'astronomer', 'ghost', 'trumpet', 'cradle'], ['cello', 'tap', 'fish', 'gramophone', 'shower', 'morse'],
             ['pingpong', 'broom', 'clock', 'glasses', 'piano', 'tent'], ['snorer', 'bass', 'plants', 'knitter', 'dog', 'accordion']],
    'tall': [['leak', 'astronomer', 'ghost', 'novelist'], ['trumpet', 'cradle', 'fish', 'cello'], ['gramophone', 'tap', 'morse', 'shower'],
             ['pingpong', 'broom', 'glasses', 'piano'], ['tent', 'clock', 'plants', 'dog'], ['snorer', 'accordion', 'knitter', 'bass']]}
BALCONY = {'wide': ['cello', 'gramophone', 'morse'], 'tall': ['gramophone', 'shower', 'piano']}


class Box:
    def __init__(s, x, y, w=0, h=0): s.x, s.y, s.w, s.h = x, y, w, h


class Plan:
    """The same sums as QH.plan in house.js."""
    def __init__(s, kind):
        g = GRID[kind]; s.kind, s.rows, s.cols = kind, len(g), len(g[0]); s.W = s.cols * CW + SIDEW * 2; s.GT = s.rows * CH + CORN; s.GY = s.GT + GF
        s.cells = {}; wide = kind == 'wide'
        for r, row in enumerate(g):
            for k, i in enumerate(row):
                c = Box(SIDEW + k * CW + OX, r * CH + (CORN if r else 0) + OY, OW, OH); c.row, c.col, c.id = r, k, i; c.arch = r == 0 or (r + (0 if wide else 1)) % 3 == 2; s.cells[i] = c
        W, GY, GT = s.W, s.GY, s.GT; mid = W / 2; s.mid = mid
        s.door = Box(mid - 34, GY - 108, 68, 102); s.panel = Box(mid + 48, GY - 74, 22, 34); s.plaque = Box(mid - 104, GY - 88, 54, 30)
        s.home = Box(W - 330 if wide else W - 186, GY - 92, 92, 56); s.shop = Box(96, GT + 18, 292, GF - 24) if wide else Box(44, GT + 18, 250, GF - 24)
        s.lamp = W * (0.335 if wide else 0.36); s.tree = W * (0.855 if wide else 0.948); s.sign = Box(mid, -36, 0, 54); s.snowman = Box(W * 0.93, GY + 26)


NOW = {'GY': 0.0}


def E(x, y, d=0.0): return v3(x / 10, d, ((NOW['GY'] - y) / 10 - d * ST) / CT)


def pic(p):
    """Where a point of the workbench shows up in the picture: (x, y) from the sprite's origin."""
    p = here(p); return (round(float(p[0]) * 10, 2), round(NOW['GY'] - (float(p[2]) * CT + float(p[1]) * ST) * 10, 2))


def slab_at(x0, y0, x1, y1, d0, d1, mat, bev=0.05, **k):
    """A block whose front face covers the picture from (x0, y0) to (x1, y1), reaching from depth d0 back to d1."""
    a, b = E(x0, y1, d0), E(x1, y0, d0)
    return box(((a[0] + b[0]) / 2, (d0 + d1) / 2, (a[2] + b[2]) / 2), (b[0] - a[0], d1 - d0, b[2] - a[2]), mat, bev=bev, **k)


# ---------- light and camera ----------

def daylight(k=1.0, key=1.0, low=False):
    """Soft and white, from the upper left: the game multiplies its own light over this."""
    world('#e6ecff', (0.34 if low else 0.60) * k); wd = bpy.context.scene.world; nt = wd.node_tree
    if 'sky' not in nt.nodes:      # a little darker from below, so that round things look round
        co = nt.nodes.new('ShaderNodeTexCoord'); se = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.name = 'sky'
        nt.links.new(co.outputs['Generated'], se.inputs[0]); nt.links.new(se.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -0.7; mr.inputs[2].default_value = 0.6
        nt.links.new(mr.outputs[0], mu.inputs[0]); mu.inputs[6].default_value = lin('#7f86b8'); mu.inputs[7].default_value = lin('#f2f5ff'); nt.links.new(mu.outputs[2], nt.nodes['Background'].inputs[0])
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = (3.1 if low else 2.75) * key; d.angle = rad(9 if low else 20); d.color = (1.0, 0.985, 0.955)
    o = bpy.data.objects.new('sun', d); o.rotation_euler = Vector((0.62, 0.78, -0.46) if low else (0.72, 0.80, -1.15)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o


def frame(x0, y0, x1, y1, ppu):
    """Point the camera at this part of the picture, ppu pixels to the unit."""
    sc = bpy.context.scene; o = sc.camera
    if o is None:
        cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam); sc.collection.objects.link(o); sc.camera = o
        cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.clip_end = 2000; o.rotation_euler = (PI / 2 - TILT, 0, 0)
    w, h = int(round((x1 - x0) * ppu)), int(round((y1 - y0) * ppu))
    sc.render.resolution_x, sc.render.resolution_y = w, h
    o.data.ortho_scale = w / ppu / 10
    gx, gy = x0 + w / ppu / 2, y0 + h / ppu / 2; up = np.array([0, ST, CT]); f = np.array([0, CT, -ST])
    o.location = v3(gx / 10, 0, 0) + up * ((NOW['GY'] - gy) / 10) - f * 300
    return w, h


def clear_film():
    sc = bpy.context.scene; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'


def catcher(size=60, y=0.0):
    o = mk([(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [(0, 1, 2, 3)], snow(), smooth=False); o.is_shadow_catcher = True; return o


# ---------- snow ----------

def heap(x0, x1, z, y0, y1, t, seed=1, mat=None, lip=0.35, droop=0.25, step=0.9, ends=1.0):
    """Snow lying on a ledge from x0 to x1, between depth y0 (front) and y1 (back), about t thick, bulging over the front edge."""
    rnd = random.Random(seed); n = max(4, int((x1 - x0) / step)); m = 11; R = []
    ph = [rnd.uniform(0, TAU) for _ in range(6)]
    f = lambda x: 0.78 + 0.20 * sin(x * 0.55 + ph[0]) + 0.13 * sin(x * 1.31 + ph[1]) + 0.08 * sin(x * 2.9 + ph[2])
    for i in range(n + 1):
        u = i / n; x = lerp(x0, x1, u); e = min(1, sqrt(max(0, 1 - (max(0, 1 - min(u, 1 - u) * (x1 - x0) / (t * 1.1 * ends))) ** 2)) + 0.02)
        T = t * max(0.25, f(x)) * e; L = lip * (0.75 + 0.5 * sin(x * 0.9 + ph[3])) * (0.4 + 0.6 * e); D = droop * max(0, 0.5 + 0.8 * sin(x * 0.7 + ph[4]) + 0.4 * sin(x * 2.1 + ph[5])) * e
        prof = [(y1, 0), (y1, T * 0.9), (lerp(y1, y0, 0.35), T * 1.02), (lerp(y1, y0, 0.7), T), (y0 - L * 0.35, T * 0.86), (y0 - L * 0.85, T * 0.55), (y0 - L, T * 0.18), (y0 - L * 0.9, -D * 0.6), (y0 - L * 0.55, -D), (y0 - L * 0.12, -D * 0.7), (y0 + 0.05, 0)]
        R.append([(x, p[0], z + p[1]) for p in prof])
    return loft(np.array(R)[:, ::-1], mat or snow(), cap=(True, True), sub=1)


def cap_at(x0, x1, y, d0, d1, t, seed=1, **k):
    """The same, given in picture coordinates: y is the height of the ledge's front edge, d0 its front."""
    p = E(x0, y, d0); return heap(x0 / 10, x1 / 10, p[2], d0, d1, t / 10, seed, **k)


@cached
def ice():
    n = Nodes('ice'); a = n.noise(n.loc(), 3, 3)
    n.set(color=lin('#d9ecff'), rough=0.08, trans=0.55, ior=1.25, spec=0.6, coat=0.6, sss=0.2, ssss=0.3, normal=n.bump(a, 0.06, 0.6), glow=0.06, glowc=lin('#cfe4ff'))
    return n.m


def icicle(p, l, r=0.11, seed=0):
    rnd = random.Random(seed); lean = rnd.uniform(-0.05, 0.05); P = [v3(*p) + v3(lean * l * (i / 5) ** 2, 0, 0.05 - l * i / 5) for i in range(6)]
    return tube(P, [r * 1.25, r * 0.86, r * 0.64, r * 0.42, r * 0.22, 0.012], ice(), n=9, s=3, wob=0.05)


def icicles(x0, x1, y, d, seed, k=1.0, gap=(0.45, 1.35)):
    rnd = random.Random(seed); x = x0 / 10; z = E(x0, y, d)[2]
    while x < x1 / 10: icicle((x, d + rnd.uniform(-0.04, 0.1), z), rnd.uniform(0.35, 1.25) * k, rnd.uniform(0.07, 0.13), rnd.random()); x += rnd.uniform(*gap)


# ---------- many small things in one mesh ----------

def pieces(verts, faces, places, cols, mat, bev=0.0, smooth=False, **k):
    """The same little shape many times: places = list of (x, y, z, sx, sy, sz, rx, ry, rz)."""
    v = np.asarray(verts, float); V, F, C = [], [], []
    for i, p in enumerate(places):
        M = Euler(p[6:9]).to_matrix() if len(p) > 6 else Matrix.Identity(3)
        w = (v * np.array(p[3:6])) @ np.array(M).T + np.array(p[:3]); V.append(w); F += [tuple(q + i * len(v) for q in f) for f in faces]; C.append(np.tile(np.array(lin(cols[i])), (len(v), 1)))
    return mk(np.concatenate(V), F, mat, col=np.concatenate(C), bev=bev, smooth=smooth, **k)


CUBE = ([(-.5, -.5, -.5), (.5, -.5, -.5), (.5, .5, -.5), (-.5, .5, -.5), (-.5, -.5, .5), (.5, -.5, .5), (.5, .5, .5), (-.5, .5, .5)], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


@cached
def tinted(rough=0.85, grain=1.0, scale=1.0, spec=0.2, coat=0.0, dark=0.35):
    """Takes its colour from the mesh. For bricks, slates and stones."""
    n = Nodes('tinted'); L = n.loc(); a = n.noise(L, 2.2 * scale, 4, 0.65); b = n.noise(L, 13 * scale, 4, 0.7)
    c = n.blend(dark, n.add('Attribute', attribute_name='Col').outputs['Color'], n.ramp(a, [(0.25, '#6a5058'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=rough, spec=spec, coat=coat, coatr=0.25, normal=n.bump(b, 0.05, 0.6 * grain, n.bump(a, 0.12, 0.5 * grain))); return n.m


@cached
def stucco(hex='#eeb096', hex2='#dc9478'):
    n = Nodes('stucco'); L = n.loc(); a = n.noise(L, 0.10, 4, 0.6); b = n.noise(L, 1.6, 5, 0.7); g = n.noise(L, 9, 4, 0.7); s = n.noise(n.scaled(L, (0.9, 0.9, 0.06)), 1.0, 4, 0.6)
    c = n.blend(n.ramp(a, [(0.35, '#000000'), (0.68, '#ffffff')]), lin(hex), lin(hex2)); c = n.blend(0.28, c, n.ramp(b, [(0.3, '#b98078'), (0.65, '#ffffff')]), 'MULTIPLY')
    c = n.blend(0.30, c, n.ramp(s, [(0.42, '#a8747a'), (0.6, '#ffffff')]), 'MULTIPLY')
    n.set(color=c, rough=0.95, spec=0.1, normal=n.bump(g, 0.05, 0.55, n.bump(b, 0.16, 0.5))); return n.m


def bricks_in(inside, x0, x1, y0, y1, d, seed, bw=1.3, bh=0.62, depth=0.4, cols=('#b9604a', '#a9543f', '#c87058', '#9d4a3a'), cut=None):
    """Bricks whose middles are `inside(x, y)` (picture coordinates)."""
    rnd = random.Random(seed); P, C = [], []; j = 0; y = y0
    while y < y1:
        x = x0 - (bw * 5 if j % 2 else 0)
        while x < x1 + bw * 5:
            if inside(x, y):
                for a, b in (cut(x - bw * 4.65, x + bw * 4.65, y) if cut else [(x - bw * 4.65, x + bw * 4.65)]):
                    if b - a > 1.2: p = E((a + b) / 2, y, d); P.append((p[0], d + depth / 2 + rnd.uniform(-0.05, 0.05), p[2], (b - a) / 10, depth, bh * 0.88, rnd.uniform(-0.02, 0.02), rnd.uniform(-0.015, 0.015), rnd.uniform(-0.02, 0.02))); C.append(rnd.choice(cols))
            x += bw * 10
        y += bh * 10 * CT; j += 1
    if P: pieces(*CUBE, P, C, tinted(), bev=0.05)


TRIM, TRIM2 = '#f7ead9', '#e2ccb6'
trim = lambda: paint(TRIM, rough=0.75, brush=0.8)
trim2 = lambda: paint(TRIM2, rough=0.8, brush=0.8)
