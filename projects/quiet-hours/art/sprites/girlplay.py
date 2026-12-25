"""Ada and Zosia with whatever comes out of the presents: eating it, hugging it, drumming on it, riding it.

Like girls.py: the ground under her feet is the origin; for `-ride` and `-plop` it is the SEAT under her.
Every picture knows where her mouth is, the top of her hat, both hands (l is on our right) and the middle between them (`in`),
so that the game can put things there.
"""
from girl_parts import *
import girl_parts, girls, toys
from girls import girl, A, WHO, BOX, LESS, sized

PT = {}
_lips, _head, _mitten = girl_parts.lips, girl_parts.head_of, girl_parts.mitten


def lips(sk, kind, hexs, mz, gappy):
    if kind.startswith('munch'):         # shut, and busy on one side
        s = -1 if kind[-1] == '0' else 1; ink = clay(mix(hexs, '#7c2a22', 0.80), rough=0.55, sss=0.0, lumps=0.3)
        tube([sk.on(0.09 * s + q * 0.15, mz + 0.02 + 0.030 * sin(q * 4.4 + 0.6 * s) + 0.05 * q * q, 0.014) for q in np.linspace(-1, 1, 15)], [0.014, 0.026, 0.031, 0.026, 0.014], ink, n=8, s=1); return
    if kind.startswith('bleh'):          # look what colour it is!
        s = -1 if kind[-1] == '0' else 1; _lips(sk, 'ah', hexs, mz, gappy); col = clay('#a03a9c', rough=0.28)
        p = sk.on(0, mz - 0.03, 0.0); q = [p, p + v3(0.01 * s, -0.12, -0.02), p + v3(0.05 * s, -0.21, -0.13), p + v3(0.10 * s, -0.22, -0.29), p + v3(0.15 * s, -0.19, -0.40)]
        tube(q, [0.115, 0.135, 0.145, 0.140, 0.105], col, n=20, s=6, flat=(1, 0.42), side=(1, 0, 0)); tube([a + v3(0, -0.052, 0.012) for a in q[1:4]], 0.012, clay('#6d2268', rough=0.4), n=6, s=4); return
    return _lips(sk, kind, hexs, mz, gappy)


def head_of(G, M, cheeks=(0, 0), pale=None, **k):
    if pale: G = {**G, 'skin': mix(G['skin'], *pale)}
    r = _head(G, M, **k); sk = G['skull']
    with at(m=M):
        for s, c in zip((-1, 1), cheeks):
            if c: ball(sk.on(0.47 * s, -0.40, -0.20), (0.34 * (0.7 + 0.3 * c), 0.30 * c, 0.31 * (0.7 + 0.3 * c)), flesh(mix(G['skin'], '#ff7a62', 0.34)), n=36, m=24)
        PT['mouth'] = pic(sk.on(0, G['mz'], 0.05)); PT['top'] = pic((0, 0.05, 1.12))
    return r


def mitten(o, d, thumb, right, s, *a, **k):
    PT['r' if right else 'l'] = pic(np.asarray(o, float) + unit(d) * 0.55 * s); return _mitten(o, d, thumb, right, s, *a, **k)


girl_parts.lips = lips; girls.head_of = head_of; girls.mitten = mitten


def she(who, **k):
    PT.clear(); girl(who, **k); a, b = PT['l'], PT['r']; return {**PT, 'in': (round((a[0] + b[0]) / 2, 2), round((a[1] + b[1]) / 2, 2))}


def leg_(s, x, a, l, y=0.0): return dict(at=(s * x, y - 0.98 * l[0] - sin(rad(a)) * l[1], 0.42 - cos(rad(a)) * l[1]), toe=(s * 0.12, -cos(rad(a)), -sin(rad(a)) + 0.25), up=(0, sin(rad(a)), cos(rad(a))))


# ---------- finding it ----------

def pick(who):
    z = 0; k = 0.68 if z else 1.0; c = v3(-0.10, -1.95, 0.42) if not z else v3(-0.10, -1.85, 0.40)
    return she(who, turn=60, hip=(0, 0.45, -1.12 * k), lean=(46 if not z else 36, -4, 0), head=(16, 4, -12), side=1, rf=(-0.52, 0.10, 0, 0, -24), lf=(0.52, 0.10, 0, 0, 24), knees=0.55, ra=dict(abs=c + v3(-0.36, 0.55, 0.16), el=(-1, 0.2, 0.4), d=(0.18, -1, -0.20), th=(0, 0, 1), l=1.1),
               la=dict(abs=c + v3(0.38, 0.55, 0.16), el=(1, 0.2, 0.4), d=(-0.18, -1, -0.20), th=(0, 0, 1), l=1.1), plaits=((-0.30, -0.42, -0.02), (0.1, -0.75, -0.1)), behind=(196, 0.36) if not z else None, eyes='open', look=(0.1, -0.7), mouth='open', brow=(0, 0.06))


def gasp(who):
    z = 0; h = (-0.98, -1.02, 1.72) if not z else (-1.12, -1.16, 1.46); l = 1.04 if not z else 1.28
    return she(who, hip=(0, 0, 0.04), lean=(-4, 0, 0), head=(-8, 3, 0), shrug=0.05, ra=dict(ch=h, el=(-1, -0.3, -0.9), d=(0.12, 0.05, 1), th=(0.8, -0.6, 0), l=l, curl=0.05), la=dict(ch=(-h[0], h[1], h[2]), el=(1, -0.3, -0.9), d=(-0.12, 0.05, 1), th=(-0.8, -0.6, 0), l=l, curl=0.05),
               rf=(-0.46, 0, 0, 0, 12), lf=(0.46, 0, 0, 0, -12), knees=-0.2, plaits=((-0.10, 0, 0.05), (0.10, 0, 0.05)), fwd=(0.2, 0.2), eyes='wide', mouth='wow', brow=(0, 0.11), blush=0.95)


# ---------- eating it ----------

def eat(who, i):
    z = 0; s = -1 + 2 * i; h = (0.34, -1.34, 1.34) if not z else (0.40, -1.52, 1.12); l = 1.06 if not z else 1.30
    return she(who, hip=(0.05 * s, 0, -0.04 - 0.05 * i), lean=(3, 2.6 * s, 0), head=(-7, 5.5 * s, 3 * s), ra=dict(ch=(-h[0], h[1], h[2]), el=(-1, -0.1, -0.8), d=(0.62, -0.20, 0.72), th=(0.4, -0.7, 0.4), l=l, curl=0.45), la=dict(ch=h, el=(1, -0.1, -0.8), d=(-0.62, -0.20, 0.72), th=(-0.4, -0.7, 0.4), l=l, curl=0.45),
               rf=(-0.46, 0, 0, 0, 10), lf=(0.46, 0, 0, 0, -10), knees=-0.1, plaits=((-0.05 * s, 0, 0), (-0.05 * s, 0, 0)), cheeks=(1.1, 0.35) if i == 0 else (0.35, 1.1), eyes='happy', mouth=f'munch{i}', brow=(-0.1, 0.06 + 0.03 * i), blush=0.95)


def bleh(who, i):
    z = 0; s = -1 + 2 * i
    return she(who, hip=(-0.06 * s, 0, 0.02), lean=(8, 3 * s, 0), head=(-12, 9 * s, 0), ra=dict(ch=(-0.72, -1.26, 1.34) if not z else (-0.80, -1.46, 1.12), el=(-1, -0.1, -0.8), d=(0.72, -0.1, 0.62), th=(0.3, -0.6, 0.7), l=1.06 if not z else 1.30, curl=0.0), la=dict(on=(74, 0.40, 0.22), el=(1, 0.3, 0.1), d=(-0.30, -0.85, -0.30), th=(0.2, 0.2, 1)),
               rf=(-0.52, 0, 0, 0, -18), lf=(0.52, 0, 0, 0, 18), knees=0.4, plaits=((0.10 * s, 0, 0.02), (0.10 * s, 0, 0.02)), eyes=('wide', 'happy') if i == 0 else ('happy', 'wide'), look=(0.0, -0.8), mouth=f'bleh{i}', brow=(0, 0.08))


def puff(who):
    return she(who, turn=52, hip=(0, 0.10, 0.02), lean=(-13, 0, 0), head=(-16, 0, -8), ra=A(-0.55, 0.45, -0.60), la=A(0.55, 0.45, -0.60), rf=(-0.42, 0.25, 0, 0, -8), lf=(0.42, -0.25, 0, 0, 8), side=1, plaits=((0, 0.12, -0.02), (0, 0.12, -0.02)), cheeks=(1.25, 1.25), eyes='wide', look=(0.3, 0), mouth='small', brow=(0, 0.12), blush=1.0)


def blow(who):
    return she(who, turn=52, hip=(0, -0.10, -0.06), lean=(20, 0, 0), head=(4, 0, -8), ra=A(-0.55, 0.70, -0.40), la=A(0.55, 0.70, -0.40), rf=(-0.42, 0.35, 0, -10, -8), lf=(0.42, -0.35, 0, 0, 8), side=1, plaits=((0, 0.45, 0.20), (0, 0.45, 0.20)), cheeks=(0.35, 0.35), eyes='tight', mouth='o', brow=(-0.4, 0.02))


# ---------- playing with it ----------

def hug(who, i):
    z = 0; s = -1 + 2 * i; k = 1.04 if not z else 0.94; y = -1.42 if not z else -1.72; l = 1.17 if not z else 1.62; base = 1.80 if not z else 0.86
    c = v3(0.02 * s, y, base)
    r = she(who, hip=(0.07 * s, 0.05, -0.03), lean=(-3, 4.5 * s, 0), head=(2, 13 * s, 2 * s), ra=dict(ch=(-0.02, -2.06, -0.06) if not z else (-0.02, -2.32, -0.06), el=(-1, -0.5, -0.25), d=(1, -0.10, 0.12), th=(0, 0.1, 1), l=l), la=dict(ch=(0.22, -2.10, -0.40) if not z else (0.24, -2.36, -0.38), el=(1, -0.5, -0.25), d=(-1, -0.10, 0.06), th=(0, 0.1, 1), l=l),
            rf=(-0.46, 0, 0, 0, 12), lf=(0.46, 0, 0, 0, -12), knees=-0.2, plaits=((0.12 * s, 0, 0.02), (0.12 * s, 0, 0.02)), front=(62, 0.62) if not z else (58, 0.66), eyes='happy', mouth='smile', brow=(-0.15, 0.07), blush=1.0)
    with at(c, (0.05, 0.08 * s, 0), k): toys.teddy(False)
    return r


def lift(who):
    z = 0
    return she(who, hip=(0, 0, 0.05), lean=(-6, 0, 0), head=(-24, 0, 0), ra=A(-0.42, -0.44, 0.79, d=(0.1, -0.3, 1), th=(0.6, -0.8, 0), l=1.12 if not z else 1.36), la=A(0.42, -0.44, 0.79, d=(-0.1, -0.3, 1), th=(-0.6, -0.8, 0), l=1.12 if not z else 1.36), rf=(-0.44, 0, 0, -14, -10), lf=(0.44, 0, 0, -14, 10), plaits=((-0.04, 0.05, 0), (0.04, 0.05, 0)), fwd=(0.45, 0.45), eyes='wide', look=(0, 0.9), mouth='open', brow=(0, 0.10))


def hang(who, i):
    z = 0; s = -1 + 2 * i; k = 0.70 if z else 1.0
    return she(who, hip=(0, 0, 0.55), yaw=-6 * s, lean=(-3, -5 * s, 0), head=(-12, 6 * s, 0), ra=A(-0.13, -0.44, 0.89, el=(-1, 0, 0.2), d=(0.30, -0.1, 1), th=(0.7, -0.7, 0), l=1.58, curl=0.9), la=A(0.13, -0.44, 0.89, el=(1, 0, 0.2), d=(-0.30, -0.1, 1), th=(-0.7, -0.7, 0), l=1.58, curl=0.9),
               rf=dict(at=(-0.38 + 0.42 * s, 0.10 + 0.25 * i, 0.42 + 0.34 * i * k), toe=(0.2 * s, -0.55, -0.80), up=(0, -0.80, 0.55)), lf=dict(at=(0.38 + 0.42 * s, 0.35 - 0.25 * i, 0.42 + 0.34 * (1 - i) * k), toe=(0.2 * s, -0.55, -0.80), up=(0, -0.80, 0.55)), knees=0.3, flare=0.12, hem=(0.12 * s, 0, 0),
               plaits=((0.32 * s, 0, 0.10), (0.32 * s, 0, 0.10)), front=[(0.42 + 0.2 * s, -1.05, -0.60), (0.42 + 0.5 * s, -1.1, -1.15), (0.42 + 0.95 * s, -1.0, -1.55)] if not z else None, eyes='wide' if i == 0 else 'happy', mouth='open' if i == 0 else 'laugh', brow=(0, 0.09))


def drum(who, i):
    z = 0; s = -1 + 2 * i; up = (1, 0) if i == 0 else (0, 1); k = 0.62 if z else 1.0; y = -1.62 if not z else -1.86; base = 1.55 if not z else 0.86; S = 1.18 if not z else 1.06; l = 1.14 if not z else 1.45
    hz = WHO[who]['hipz']; hand = lambda q, u: v3(q * 0.80, y + 0.45, base + S * 1.02 + 0.42 + 1.05 * u * (1 if not z else 0.85))
    r = she(who, hip=(0.08 * s, 0, 0.02), lean=(-5, 3 * s, 0), head=(-9, -6 * s, 0), ra=dict(abs=hand(-1, up[0]), el=(-1, 0.4, -0.5), d=(0.25, -0.75, 0.35 if up[0] else -0.30), th=(1, 0, 0.2), l=l, curl=0.95), la=dict(abs=hand(1, up[1]), el=(1, 0.4, -0.5), d=(-0.25, -0.75, 0.35 if up[1] else -0.30), th=(-1, 0, 0.2), l=l, curl=0.95),
            rf=(-0.42, -0.45, 0.62 * k, 14, -8) if i == 0 else (-0.42, 0, 0, 0, -10), lf=(0.42, -0.45, 0.62 * k, 14, 8) if i == 1 else (0.42, 0, 0, 0, 10), plaits=((-0.10 * s, 0, 0.12), (-0.10 * s, 0, 0.12)), fwd=(0, 0), side=1, front=(74, 0.66) if not z else (70, 0.70), eyes='open' if i == 0 else 'happy', mouth='open' if i == 0 else 'laugh', brow=(0, 0.06))
    old = set(bpy.data.objects.keys())
    with at((0, y, base), (0.10, 0, 0), S): toys.drum()
    for n in [o.name for o in bpy.data.objects if o.name not in old][-4:]: bpy.data.objects.remove(bpy.data.objects[n])        # its own two sticks: she has them now
    w = wood('#e8b57a')
    for q, u in ((-1, up[0]), (1, up[1])):
        h = hand(q, u) + v3(-0.12 * q, -0.30, 0.02); e = v3(q * 0.22, y - 0.30, base + S * 1.04 + 0.08) if not u else h + v3(-0.42 * q, -0.55, 0.85); tube([h - unit(e - h) * 0.25, e], [0.045, 0.055], w, n=12, s=2); ball(e, 0.105, w, n=16, m=12)
    for q in (-1, 1): tube([(q * 0.62, y + 0.62, base + S * 0.95), (q * 0.72, y + 0.85, hz + 0.95 if not z else hz + 0.75), (q * 0.55, -0.55 if not z else -0.85, hz + 1.25 if not z else hz + 1.02)], 0.07, felt('#cf3f6c'), n=10, s=5, flat=(1, 0.4), side=(1, 0, 0))
    return r


def robot(who, i):
    z = 0; s = -1 + 2 * i; hi, lo = (0.52, 0.0, 0.49), (0.52, 0.0, -0.49)
    def arm(q, u): p = hi if u else lo; return A(q * p[0], -0.06, p[2], el=(q, 0, -1 if u else 1), d=(0, -0.05, 1 if u else -1), th=(-q, -0.2, 0) if u else (0, -1, 0), curl=0.0)
    return she(who, hip=(0, 0, 0.02), lean=(0, 0, 14 * s), head=(-6, 0, -16 * s), ra=arm(-1, i == 0), la=arm(1, i == 1), rf=(-0.50, 0, 0.30 if i == 0 else 0, 0, 0), lf=(0.50, 0, 0.30 if i == 1 else 0, 0, 0), knees=0.0, plaits=((0, 0, 0), (0, 0, 0)), eyes='wide', look=(0, 0), mouth='brr', brow=(0, 0.10))


def twirl(who, i):
    z = 0; k = 0.70 if z else 1.0
    return she(who, turn=90 * i, hip=(0.06, 0, 0.26), lean=(-4, 0, 0), head=(-12, 5, 0), side=-1 if i in (0, 3) else 1, ra=A(-0.50, -0.26, 0.82, el=(-1, 0.1, 0.2), d=(0.75, -0.1, 0.5), k=0.92), la=A(0.50, -0.26, 0.82, el=(1, 0.1, 0.2), d=(-0.75, -0.1, 0.5), k=0.92), rf=(-0.06, 0.05, 0.24, -46, -8), lf=dict(at=(0.30, -0.22, 1.36 * k), toe=(-0.55, 0.05, -0.85), up=(0.75, -0.3, -0.4)), knees=1.6, flare=0.22, hem=(0, 0, 0.05),
               plaits=((-0.72, 0.10, 0.75), (0.72, 0.10, 0.75)), fwd=(0.2, 0.2), front=[(0.60, -1.05, -0.42), (1.06, -1.0, -0.62), (1.56, -0.7, -0.80)] if not z else None, eyes='happy', mouth='smile', brow=(-0.1, 0.09))


def ride(who, i=0):
    z = 0; l = WHO[who]['leg']; x = WHO[who]['hipx'] + 0.30
    return she(who, turn=72, seated=True, hip=(0, 0, 0), lean=(9, 0, 0), head=(-12, 0, -34), side=1, rf=leg_(-1, x, -8, l), lf=leg_(1, x, 4, l), ra=dict(abs=(-0.42, -1.62, 1.12) if not z else (-0.52, -1.66, 0.98), el=(-1, 0.3, -0.5), d=(0.12, -1, -0.10), th=(1, 0, 0.3), curl=0.9, l=1.06 if not z else 1.35), la=dict(abs=(0.42, -1.62, 1.12) if not z else (0.52, -1.66, 0.98), el=(1, 0.3, -0.5), d=(-0.12, -1, -0.10), th=(-1, 0, 0.3), curl=0.9, l=1.06 if not z else 1.35),
               plaits=((0, 0.42, 0.24), (0, 0.42, 0.24)), flag=(-0.25, 0, 1), behind=[(-0.30, 1.05, -0.10), (-0.34, 1.5, -0.20), (-0.30, 2.0, -0.40), (-0.25, 2.45, -0.50)] if not z else None, eyes='open', mouth='laugh', brow=(0, 0.07))


def plop(who):
    z = 0; l = WHO[who]['leg']; D = 0.98 * (l[0] + l[1]) * 0.96
    return she(who, turn=26, seated=True, lean=(-10, 0, 0), head=(-10, 7, -14), rf=dict(at=(-0.78, -D, 0.36), toe=(-0.30, -0.30, 1), up=(0, 1, 0.3)), lf=dict(at=(0.78, -D, 0.36), toe=(0.30, -0.30, 1), up=(0, 1, 0.3)), ra=A(-0.80, 0.25, 0.42), la=A(0.80, 0.25, 0.42), plaits=((-0.55, 0, 0.45), (0.55, 0, 0.45)), fwd=(0.2, 0.2), front=(26, 0.56) if not z else None, eyes='wide', mouth='wow', brow=(0, 0.12))


def ew(who):
    """At arm's length, and that is not long enough."""
    z = 0
    return she(who, turn=-8, hip=(-0.14, 0, -0.05), lean=(-6, -9, 0), head=(-6, -15, -20), la=A(0.96, -0.24, 0.10, d=(0.70, -0.2, -0.45), th=(0, -1, 0.2), curl=0.9), ra=dict(ch=(-0.22, -1.42, 1.90) if not z else (-0.26, -1.62, 1.66), el=(-1, -0.2, -0.7), d=(0.55, 0.12, 0.80), th=(0.6, -0.6, 0.3), l=1.12 if not z else 1.42, curl=0.5),
               rf=(-0.50, 0, 0, 0, -14), lf=(0.46, 0, 0, 0, 10), plaits=((-0.10, 0, 0), (-0.10, 0, 0)), pale=('#d6cf58', 0.62), eyes='tight', mouth='brr', brow=(-0.6, 0.02), blush=0.25)


def kick(who):
    z = 0; k = 0.72 if z else 1.0
    return she(who, turn=66, hip=(0, 0.10, -0.02), lean=(-15, 0, 0), head=(-6, 0, -26), side=1, lf=(0.34, 0.20, 0, 0, 6), rf=dict(at=(-0.34, -1.72 * k, 1.36 * k), toe=(0.0, -0.42, 0.92), up=(0, 0.92, 0.42)), knees=0.2, ra=A(-0.62, 0.55, 0.05), la=A(0.70, -0.55, 0.20), hem=(0, -0.14, 0.05), plaits=((0, -0.25, 0.10), (0, -0.25, 0.10)), eyes='open', look=(0.2, -0.2), mouth='open', brow=(0, 0.06))


# ---------- the list ----------

SPRITES = {}
for w in WHO:
    def add(n, f, *a, box=(-40, -88, 43, 6), w=w, **k): q = LESS[w]; SPRITES[f'{w}-{n}'] = dict(box=tuple(round(v * q + (1 if i > 1 else -1)) for i, v in enumerate(box)), make=lambda: sized(w, f, *a), **k)
    add('pick', pick); add('gasp', gasp); add('puff', puff); add('blow', blow); add('lift', lift, box=(-38, -94, 42, 6)); add('ew', ew, box=(-40, -88, 47, 6)); add('kick', kick, box=(-40, -88, 45, 6))
    for i in range(2):
        add(f'eat-{i}', eat, i); add(f'bleh-{i}', bleh, i); add(f'hug-{i}', hug, i, box=(-40, -88, 43, 10)); add(f'drum-{i}', drum, i, box=(-40, -88, 43, 10)); add(f'robot-{i}', robot, i)
        add(f'hang-{i}', hang, i, box=(-38, -104, 42, 6))
    for i in range(4): add(f'twirl-{i}', twirl, i, box=(-44, -95, 44, 6))
    add('ride', ride, box=(-45, -69, 38, 25)); add('plop', plop, box=(-41, -69, 41, 23))
