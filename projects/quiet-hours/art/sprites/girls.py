"""Ada (the big one, plaits) and Zosia (the small one, curls and bear ears). They are who the children playing are.

Origins: standing, walking, dancing, lying in the snow: the ground under her feet (the angel lies with her head up the picture).
`-sit`: the SEAT under her, her legs hang below it. `-bed`: the middle of the window sill; everything under the sill is cut off.
What they are made of is in girl_parts.py.
"""
from girl_parts import *

# Both have blue eyes. They are painted in a colour nothing else on them has, half green and half blue, and the game turns that into blue:
# real blue would be taken for wool (see gl.js).
IRIS = ('#003a3a', '#00c4c4')
WHO = {
    'ada': dict(name='ada', r=1.19, skull=Skull(jaw=0.10, cheek=0.06, long=1.02), skin='#f9c8a8', hair='#c99a5c', brow='#8f6a3c', iris=IRIS, eye=(0.215, 0.35, -0.11), nose=0.10, nz=-0.27, mz=-0.49,
                hipz=2.36, hipx=0.35, up=1.50, sx=0.69, sh=1.18, arm=(0.98, 0.93), sleeve=(0.345, 0.31, 0.30), leg=(1.16, 1.14), foot=0.64, mit=0.96, long=0.62, coat=(1.20, 1.07, 0.94, 0.85, 0.83, 0.77, 0.58, 0.42), flat=(1.0, 0.80), neck=(0.77, 0.26)),
    # built as big as her sister, and then made a little smaller (LESS)
    'zosia': dict(name='zosia', r=1.25, skull=Skull(jaw=0.09, cheek=0.08, long=0.99), skin='#ffd6bd', hair='#ffe4aa', brow='#c9a064', iris=IRIS, eye=(0.22, 0.34, -0.12), nose=0.092, nz=-0.28, mz=-0.49,
                  hipz=2.30, hipx=0.35, up=1.46, sx=0.70, sh=1.14, arm=(0.97, 0.92), sleeve=(0.36, 0.33, 0.315), leg=(1.13, 1.11), foot=0.66, mit=0.98, long=0.46, coat=(1.02, 1.06, 0.99, 0.92, 0.88, 0.80, 0.60, 0.43), flat=(1.0, 0.82), neck=(0.80, 0.27)),
}
LESS = {'ada': 1, 'zosia': 0.9}


def sized(who, f, *a):
    with at(k=LESS[who]): return f(who, *a)


def A(x, y, z, **k): return dict(to=(x, y, z), **k)


def girl(who='ada', turn=0, lay=0.0, hip=(0, 0, 0), yaw=0, lean=(0, 0, 0), head=(-8, 0, 0), ra=None, la=None, rf=(-0.40, 0, 0, 0, -14), lf=(0.40, 0, 0, 0, 14), knees=0.25, hem=(0, 0, 0), flare=0.0, front=None, behind=None, plaits=None, side=-1, fwd=(0, 0),
         hold=False, flag=(1, 0, 0), exits=(26, 203), shrug=0.0, sink=0.0, seated=False, want=None, **face):
    """hip: how far the pelvis has moved. lean: the chest. An arm is to=(x, y, z) in arm lengths from the shoulder, or ch=(x, y, z) on the chest's bench;
    el = where the elbow points, d = where the fingers point, th = the thumb. A foot is (x, y, lift, pitch, turn) or dict(at, toe, up).
    front, behind: the ends of the scarf, (angle, how far down) or a list of points from the neck; flag = which way the flying one behind is wide; exits = the angles at which flying ends leave the neck. plaits: how far their tips swing; side = -1 lie in front, 1 behind; fwd: how much further in front, to clear a raised arm."""
    G = WHO[who]; z = who == 'zosia'; coat_m = nylon(GREEN) if z else loden(GREEN); out = {}
    ra = dict(ra or A(-0.40, -0.05, -0.90)); la = dict(la or A(0.40, -0.05, -0.90))
    with at(rot=(rad(-lay), 0, rad(turn))):
        H = v3(hip[0], hip[1], (0.40 if seated else G['hipz']) + hip[2]); RC = turned(*lean); RP = turned(0, 0, yaw); CH = seat(H, RC); PV = seat(H, RP); N = put(CH, 0, 0, G['up'])
        legs = []
        for s, f in ((-1, rf), (1, lf)):
            foot = (np.asarray(f['at'], float), unit(f['toe']), unit(f['up'])) if isinstance(f, dict) else plant(f, G['foot']); hint = np.array(RP @ Vector((knees * s, -1, 0.15)))
            J = limb(put(PV, s * G['hipx'], 0, -0.05), foot, hint, G['leg'], G); legs.append((spline(np.array([J[0], lerp(J[0], J[1], 0.5), J[1]] + ([lerp(J[1], J[2], 0.30), lerp(J[1], J[2], 0.60)] if seated else [])), 7), 0.38))
        h = np.asarray(hem, float); lo = G['long'] if not seated else 0.38 if z else 0.28; up = G['up']; R = np.array(G['coat']); R[0] += flare; R[1] += flare * 0.5
        P = [H + h - (0, 0, lo), H + h * 0.4 - (0, 0, lo * 0.45), H + v3(0, 0, 0.02)] + [put(CH, 0, 0, up * q) for q in (0.27, 0.52, 0.76, 0.92, 1.0)]
        xs = [np.array(RP @ Vector((1, 0, 0)))] * 3 + [np.array(turned(lean[0], lean[1], lerp(yaw, lean[2], q)) @ Vector((1, 0, 0))) for q in (0.35, 0.8, 1, 1, 1)]
        T = Coat(P, R, xs, coat_m, flat=G['flat'], legs=legs, puffs=8 if z else 0, depth=0.055, fold=0.0 if z else 0.030, ph=0.7)
        (puffer if z else duffle)(T)
        if not z:
            for v in (0.0,): ring([T.pt(a, 0.004, 0.0) for a in np.linspace(0, 360, 40, endpoint=False)], 0.05, coat_m, n=8, s=1)
        # arms
        for s, a in ((-1, ra), (1, la)):
            S = put(CH, s * G['sx'], 0.02, G['sh'] + shrug); l = np.array(G['arm']) * a.get('l', 1)
            b = put(CH, a['ch']) if 'ch' in a else T.pt(*a['on']) if 'on' in a else np.asarray(a['abs'], float) if 'abs' in a else S + unit(a['to']) * min(1, np.linalg.norm(a['to'])) * (l[0] + l[1]) * a.get('k', 0.985)
            e, b = sleeve(S, b, a.get('el', (s, 0.5, -0.3)), l, G['sleeve'], coat_m, puffs=6 if z else 0, depth=0.09)
            d = unit(a.get('d', b - e)); th = a.get('th', (0, -1, 0) if d[2] < 0.25 else (-s, -0.35, 0)); u = unit(b - e); q = G['mit']
            if not z: tube([b - u * 0.16, b - u * 0.02], [G['sleeve'][2] * 1.13] * 2, coat_m, n=28, caps=(0.25, 0.25))
            mitten(b + u * 0.05, d, th, s < 0, q, curl=a.get('curl', 0.2)); M = bench(b + u * 0.05, d, th); palm = np.array(M.to_3x3() @ Vector((0, 1 if s > 0 else -1, 0)))
            if hold and s < 0: c = b + u * 0.05 + d * 0.50 * q + palm * 0.50; snowball(c); out['hand'] = pic(c)
            elif want == 'hand' and s < 0: out['hand'] = pic(b + d * 1.02 * q + palm * 0.12)
            if z:       # the string
                o = v3(s, 0.1, -0.5); o = unit(o - u * np.dot(o, u)); p = b + u * 0.02 + o * 0.27; tube([p, p + o * 0.20 + v3(0, 0, -0.20), p - u * 0.42 + o * 0.22 + v3(0, 0, -0.16), b - u * 0.55 + o * 0.30], 0.030, yarn(CREAM, twist=9), n=7, s=6)
        # scarf
        Rn, rn = G['neck']; m = wool(BLUE, 'stripes', loop=True, n1=11, n2=8.0) if not z else wool(BLUE, 'dots', loop=True, n1=12, n2=8.0); RN = turned(*(0.6 * np.array(lean) + 0.4 * np.array(head) * (0.5, 1, 1)))
        with at(m=seat(N + v3(0, 0, 0.02 - sink * 0.3), RN)):
            ring([(cos(t) * Rn * 1.03, sin(t) * Rn * 0.94 - 0.03, 0.05 * sin(2 * t + 0.6) + 0.07 * sin(t)) for t in np.linspace(0, TAU, 18, endpoint=False)], rn, m, n=18, side=(0, 0, 1), flat=(1.02, 0.86))
        for k, t in ((0, front if front is not None else ((26, 0.30) if not z else (24, 0.40))), (1, behind if behind is not None else ((203, 0.34) if not z else (204, 0.44)))):
            a = t[0] if not isinstance(t, list) else exits[k]; off = lambda k, h: N + np.array(RN @ Vector((sin(rad(a)) * (Rn + k), -cos(rad(a)) * (Rn * 0.94 + k), h)))
            wide = flag if k and isinstance(t, list) else (1, 0, 0); end = None
            if isinstance(t, list):
                Q = [N + np.asarray(q, float) for q in t]
                if abs(wide[2]) > 0.7 or abs(np.dot(unit(Q[-1] - Q[-2]), wide)) >= 0.8:        # it flies: straight out, through a knot
                    Q = [off(-0.12, -0.02), off(0.12, -0.02)] + Q
                    with at(m=seat(off(0.13, -0.01), RN)): ball((0, 0, 0), (rn * 1.08, rn * 0.92, rn * 1.16), m, rot=(0.25, 0.35, rad(a)), n=26, m=18)
                else: Q = [off(-0.06, 0.20), off(0.24, 0.12)] + Q       # it hangs: over the top
            else:       # it leaves the neck above the spot where it hangs, however the head is turned
                v0 = 0.80; o = np.array(RN.inverted() @ Vector([float(q) for q in T.pt(a + 3 * (1 if k else -1) * -1, v0, 0.22) - N])); a_ = math.degrees(math.atan2(o[0], -o[1])); off = lambda k, h, a=a_: N + np.array(RN @ Vector((sin(rad(a)) * (Rn + k), -cos(rad(a)) * (Rn * 0.94 + k), h)))
                Q = [off(-0.06, 0.20), off(0.25, 0.10)] + [T.pt(a + 3 * (1 - q) * (1 if k else -1), lerp(v0, t[1], q), lerp(0.22, 0.17, q)) for q in ((0, 0.35, 0.7, 1.0) if not z else (0, 0.5, 1.0))]; end = unit(T.pt(a, t[1] - 0.10, 0.20) - T.pt(a, t[1], 0.17))
            tail(Q, G, m, wide, end)
        # head
        RH = turned(*head); hc = N + np.array(RH @ Vector((0, -0.07, 0.97 - sink))) * G['r']; HM = seat(hc, RH) @ Matrix.Diagonal((G['r'], G['r'], G['r'], 1)); head_of(G, HM, **face)
        if not z:
            sw = plaits or ((0, 0, 0), (0, 0, 0)); f = {-1: ((0.08, -0.30, -0.40), (0.02, -0.68, -0.92), (-0.06, -0.80, -1.50)), 1: ((0.06, 0.16, -0.42), (-0.06, 0.40, -0.95), (-0.14, 0.46, -1.55))}[side]
            for s, w, fw in ((-1, sw[0], fwd[0]), (1, sw[1], fwd[1])):
                r0 = put(HM, G['skull'].pt(pol(*ROOT) * v3(s, 1, 1), 0.03)[0]); w = np.asarray(w, float); plait([r0] + [r0 + np.asarray(q, float) * v3(s, 1, 1) + w * k - v3(0, fw * j, 0) for q, k, j in zip(f, (0.16, 0.55, 1.0), (0.8, 1.0, 0.8))], G['hair'], face=(-sin(rad(turn)), -cos(rad(turn)), 0))
    return out or None


def tail(Q, G, m, wide=(1, 0, 0), end=None):
    """The end of a scarf, knitted from the tip up. wide: which way it is wide; end: which way the fringe goes on."""
    z = G['name'] == 'zosia'; Q = [np.asarray(q, float) for q in Q][::-1]; w = 0.36 if not z else 0.33; d = unit(Q[0] - Q[1]); x = np.asarray(wide, float) if abs(np.dot(d, wide)) < 0.8 else v3(0, 0, 1)
    tube(Q, [w * 1.04, w * 1.04, w, w * 0.92, w * 0.8, w * 0.7][:len(Q)], m, n=22, s=8, flat=(1.0, 0.36), side=x, caps=(0.3, 0.3)); x = unit(x - d * np.dot(x, d)); d = d if end is None else unit(d * 0.4 + end)
    if z:
        for s in (-0.5, 0.5): bobble(Q[0] + d * 0.17 + x * w * s * 1.15, 0.195, n=80)
    else:
        y = np.cross(d, x)
        for i in range(8): p = Q[0] + x * w * lerp(-0.92, 0.92, i / 7) + d * 0.05; tube([p, p + d * 0.17 + y * 0.02 * (-1) ** i, p + d * (0.34 + 0.03 * (i % 3)) + x * 0.02 * (-1) ** i], [0.052, 0.050, 0.036], yarn(CREAM, twist=8), n=7, s=2)


# ---------- from behind ----------

def back(who, i):
    a, z = -1 + 2 * i, 0
    return girl(who, turn=180, hip=(0.05 * a, 0, 0.045 * i), lean=(0, 1.6 * a, 0), head=(-2 - 2 * i, 3.5 * a, 16), side=1, plaits=((0.05 * a, 0.02, 0), (0.05 * a, 0.02, 0)),
                ra=A(-0.45 - 0.05 * i, -0.05, -0.86) if not z else A(-0.74, -0.05, -0.60 + 0.08 * i), la=A(0.45 + 0.05 * i, -0.05, -0.86) if not z else A(0.74, -0.05, -0.60 + 0.08 * i))


def stoop(who, T=120):
    z = 0; k = 0.68 if z else 1.0; c = v3(-0.10, -1.95, 0.55) if not z else v3(-0.10, -1.85, 0.50)
    r = girl(who, turn=T, hip=(0, 0.45, -1.12 * k), lean=(46 if not z else 36, -4, 0), head=(20, 4, -6), side=1, rf=(-0.52, 0.10, 0, 0, -24), lf=(0.52, 0.10, 0, 0, 24), knees=0.55, ra=dict(abs=c + v3(-0.40, 0.62, 0.20), el=(-1, 0.2, 0.4), d=(0.18, -1, -0.12), th=(0, 0, 1), l=1.1),
             la=dict(abs=c + v3(0.42, 0.62, 0.20), el=(1, 0.2, 0.4), d=(-0.18, -1, -0.12), th=(0, 0, 1), l=1.1), plaits=((-0.62, -0.42, -0.02), (0.1, -0.75, -0.1)), behind=(196, 0.36) if not z else None, eyes='none', mouth='open')      # her eyes look the other way
    with at(rot=(0, 0, rad(T))): snowball(c, 0.42)
    return r


def wind(who):
    z = 0
    return girl(who, turn=180, hip=(-0.26, 0.10, -0.16 if not z else -0.10), yaw=-25, lean=(-8, -19, -38), head=(-8, -8, 4), side=1, hold=True, ra=A(-0.90, 0.30, 0.36, el=(-0.2, 0.3, -1), th=(0.2, -0.6, 1), l=1.08), la=A(0.74, -0.45, 0.50, l=1.05),
                rf=(-0.52, 0.32, 0, 0, -40), lf=(0.98, -0.42, 0.04, 24, 16) if not z else (0.86, -0.36, 0.04, 24, 16), hem=(-0.02, 0, 0), plaits=((0.28, 0.1, 0.05), (0.40, 0.1, 0.12)), behind=[(-0.10, 0.95, -0.45), (0.28, 1.05, -1.0), (0.85, 1.05, -1.45)] if not z else None)


def throw(who):
    z = 0
    return girl(who, turn=180, hip=(0.20, -0.15, 0.03), yaw=12, lean=(10, 17, 24), head=(-12, 7, -4), side=1, want='hand', ra=A(-0.40, -0.25, 0.90, el=(-1, 0.4, 0), l=1.12) if not z else A(-0.52, -0.25, 0.84, el=(-1, 0.4, 0), l=1.32), la=A(0.76, 0.30, -0.42),
                rf=(-0.98, 0.45, 0, -44, -24) if not z else (-0.80, 0.42, 0, -44, -24), lf=(0.55, -0.35, 0, 0, 10), hem=(-0.12, 0.10, 0.02), plaits=((-0.42, 0.72, 0.22), (-0.35, 0.18, 0.15)), behind=[(-0.62, 1.05, -0.10), (-1.15, 1.10, -0.26), (-1.72, 1.02, -0.52)] if not z else None)


def through(who):
    z = 0; k = 0.70 if z else 1.0
    return girl(who, turn=180, hip=(0.26, -0.15, -0.14 * k), yaw=24, lean=(28, 17, 46), head=(-4, 10, 6), side=1, ra=A(0.92, -0.25, -0.35, el=(0, -0.6, -1), l=1.1), la=A(0.50, 0.72, -0.42, el=(1, 0.1, 0.2), k=0.80), lf=(0.42, -0.25, 0, 0, 8), exits=(26, 158),
                rf=dict(at=(-1.12, 1.0, 1.32 * k), toe=(-0.30, 0.25, -1), up=(0.45, -1, 0.1)), hem=(-0.24, 0.16, 0.03), plaits=((0.42, 0.42, 0.25), (0.5, 0.0, 0.2)), behind=[(0.60, 1.30, -0.06), (1.26, 1.48, -0.14), (1.98, 1.30, -0.36)] if not z else None)


# ---------- walking, to the right ----------

STRIDE = {'ada': 38, 'zosia': 34}


def step(q, D, lift, x, out):
    """Where a foot is at the moment q of its cycle: on the ground for the first half, in the air for the second."""
    q %= 1
    if q < 0.499: u = q / 0.5; return (x, lerp(-D / 4, D / 4, u), 0, 24 * max(0, 1 - u * 3) - 16 * max(0, u - 0.5), out)
    u = (q - 0.5) / 0.5; return (x, lerp(D / 4, -D / 4, u ** 1.1), lift * sin(PI * u) ** 0.8, lerp(-50, 22, u ** 1.5), out)


def walk(who, i):
    z = 0; p = i / 6; D = 3.8; c, s = cos(p * TAU), sin(p * TAU); up = ((-0.13, -0.14, 0.09) if not z else (-0.07, -0.10, 0.08))[i % 3]; w = 44 if not z else 36; lag = cos(p * TAU * 2 - 1.2)
    def arm(k):
        t = rad(w * c * k); fw = max(0, sin(t)); return A(k * (0.24 if not z else 0.60), -sin(t) - 0.08, -cos(t) * (1 if not z else 0.75) + 0.25 * fw, el=(k * 0.5, 1, -0.4), k=0.985 - 0.10 * fw)
    return girl(who, turn=90, hip=(0, 0, up), yaw=8 * c, lean=(7, 0 if not z else 5 * s, -10 * c - 8), head=(-9 + 3 * lag, 0, -34), side=1, rf=step(p, D, 0.72 if not z else 0.50, -0.28 if not z else -0.36, -6), lf=step(p + 0.5, D, 0.72 if not z else 0.50, 0.28 if not z else 0.36, 6),
                ra=arm(-1), la=arm(1), hem=(0, 0.10 + 0.06 * lag, 0), plaits=((-0.05, 0.46 + 0.10 * lag, 0.20 + 0.14 * lag), (0.05, 0.46 + 0.10 * lag, 0.20 + 0.14 * lag)), flag=(-0.25, 0, 1),
                behind=[(-0.30, 1.05, -0.12), (-0.34, 1.5, -0.26 + 0.12 * lag), (-0.30, 2.0, -0.40 - 0.12 * lag), (-0.25, 2.45, -0.62 + 0.12 * lag)] if not z else None, mouth='glad', look=(-0.1, 0.1))


# ---------- towards us ----------

def wave(who, i):
    z = 0
    return girl(who, hip=(-0.08, 0, 0.03 * i), lean=(0, -3 + i, 0), head=(-10, 7 - 3 * i, 3), la=(A(0.66, -0.20, 0.72, d=(-0.10, -0.1, 1)) if i else A(0.86, -0.20, 0.48, d=(0.62, -0.1, 0.8))), ra=None if not z else A(-0.76, -0.1, -0.55),
                lf=(0.42, 0, 0, 0, 20), plaits=((0.03 * i, 0, 0), (0.05 * i, 0, 0.02)), fwd=(0, 0.42), mouth='open')


def laugh(who):
    z = 0
    return girl(who, hip=(0, 0.06, -0.12), lean=(-7, 3, 0), head=(-20, -9, 0), ra=dict(on=(-36 if not z else -30, 0.46, 0.20), el=(-1, 0.35, -0.5), d=(1, -0.15, -0.12), th=(0, 0, 1), l=1.0 if not z else 1.2), la=dict(on=(38 if not z else 32, 0.38, 0.24), el=(1, 0.35, -0.5), d=(-1, -0.15, 0.06), th=(0, 0, 1), l=1.0 if not z else 1.2),
                rf=(-0.49, 0, 0, 0, 14), lf=(0.49, 0, 0, 0, -14), knees=-0.1, front=(50, 0.34) if not z else (42, 0.56), plaits=((-0.12, 0.05, 0.04), (0.02, 0.05, 0.04)), eyes='happy', mouth='laugh', brow=(0, 0.05))


def cheer(who, i):
    z = 0
    if i == 0: return girl(who, hip=(0, 0, -0.40 if not z else -0.28), lean=(5, 0, 0), head=(-14, 0, 0), ra=A(-0.80, -0.15, 0.60), la=A(0.80, -0.15, 0.60), rf=(-0.50, 0, 0, 0, -20), lf=(0.50, 0, 0, 0, 20), knees=0.6, plaits=((-0.05, 0, -0.05), (0.05, 0, -0.05)), fwd=(0.42, 0.42), mouth='open', eyes='open', brow=(0, 0.05))
    j = 0.95 if not z else 0.90
    return girl(who, hip=(0, 0, j), lean=(-5, 0, 0), head=(-16, 5, 0), ra=A(-0.66, -0.12, 0.74), la=A(0.66, -0.12, 0.74), flare=0.14, rf=dict(at=(-0.92, 0.30, j + 0.36), toe=(-0.55, -0.75, -0.40), up=(0.35, -0.40, 0.85)), lf=dict(at=(0.74, 0.55, j + 0.74), toe=(0.40, -0.6, -0.7), up=(-0.2, -0.6, 0.75)), knees=0.7,
                plaits=((-1.05, -0.28, 0.98), (1.05, -0.28, 0.90)), front=[(0.56, -1.08, -0.24), (1.04, -1.18, -0.30), (1.56, -1.05, -0.56)] if not z else [(0.42, -1.12, 0.02), (0.72, -1.2, 0.12)], mouth='laugh', eyes='happy', brow=(0, 0.06))


def dance(who, i):
    z = 0; k = 0.68 if z else 1.0
    if i in (0, 2):
        s = -1 if i == 0 else 1        # the foot that kicks
        up_, dn = A(-s * 0.72, -0.12, 0.66), A(s * 0.86, -0.15, -0.30); kick = (s * (1.12 if not z else 0.98), -0.20, 0.30, 24, s * 48); stand = (-s * 0.26, 0, 0, 0, -s * 16)
        return girl(who, hip=(-s * 0.20, 0, 0.02), lean=(0, -s * 11, s * 8), head=(-10, s * 10, -s * 6), ra=dn if s < 0 else up_, la=up_ if s < 0 else dn, rf=kick if s < 0 else stand, lf=kick if s > 0 else stand, flare=0.06, hem=(s * 0.10, 0, 0.02),
                    plaits=((s * 0.30, 0, 0.12), (s * 0.30, 0, 0.12)), fwd=(0.45, 0) if s > 0 else (0, 0.45), front=[(0.42 + s * 0.12, -1.10, -0.55), (0.42 + s * 0.42, -1.18, -1.1), (0.42 + s * 0.85, -1.15, -1.5)] if not z else None, eyes='open', mouth='open')
    if i == 1:
        return girl(who, hip=(0, 0.10, -0.62 * k), lean=(12, 0, 0), head=(-14, 0, 0), ra=dict(on=(-74, 0.40, 0.22), el=(-1, 0.3, 0.1), d=(0.30, -0.85, -0.30), th=(-0.2, 0.2, 1)), la=dict(on=(74, 0.40, 0.22), el=(1, 0.3, 0.1), d=(-0.30, -0.85, -0.30), th=(0.2, 0.2, 1)),
                    rf=(-0.62, 0, 0, 0, -34), lf=(0.62, 0, 0, 0, 34), knees=1.0, plaits=((-0.72, 0.0, 0.80), (0.72, 0.0, 0.80)), eyes='happy', mouth='smile')
    if who == 'zosia':       # and now the tail
        return girl(who, turn=180, hip=(0.16, 0.18, -0.10), yaw=0, lean=(20, -7, 0), head=(-14, -8, 34), side=1, ra=A(-0.88, 0.05, 0.12), la=A(0.88, 0.05, 0.12), rf=(-0.46, 0, 0, 0, -16), lf=(0.40, 0, 0.14, -30, 16), eyes='happy', mouth='laugh')
    return girl(who, turn=0, hip=(0, 0, 0.30), lean=(-3, 0, 0), yaw=20, head=(-14, -5, -10), ra=A(-0.62, -0.1, 0.76), la=A(0.62, -0.1, 0.76), rf=(-0.14, 0.05, 0.22, -38, -6), lf=dict(at=(0.46, 0.25, 1.22), toe=(0.30, -0.70, -0.65), up=(-0.55, -0.5, 0.7)), knees=0.8, flare=0.16,
                plaits=((-0.72, -0.40, 0.70), (0.72, -0.40, 0.70)), front=[(0.60, -1.08, -0.42), (1.06, -1.14, -0.68), (1.56, -1.0, -0.84)], fwd=(0.35, 0), eyes='happy', mouth='laugh', brow=(0, 0.05))


def shiver(who, i):
    a, z = -1 + 2 * i, 0
    if z: ra, la = dict(ch=(0.02, -1.36, 0.84), el=(-1, -0.5, -0.6), d=(0.92, -0.05, 0.40), th=(-0.4, -0.3, 0.9), l=1.22), dict(ch=(0.10, -1.50, 0.56), el=(1, -0.5, -0.6), d=(-0.92, -0.05, 0.36), th=(0.4, -0.3, 0.9), l=1.22)
    else: ra, la = dict(ch=(0.22, -0.98, 0.86), el=(-1, -0.4, -0.6), d=(0.86, 0.12, 0.50), th=(-0.5, -0.2, 0.8), l=1.04), dict(ch=(-0.18, -1.12, 0.62), el=(1, -0.4, -0.6), d=(-0.86, 0.12, 0.48), th=(0.5, -0.2, 0.8), l=1.04)
    return girl(who, hip=(0.05 * a, 0, -0.10), lean=(6, 2.6 * a, 0), head=(2, -4 * a, 2 * a), shrug=0.10 + 0.04 * i, sink=0.10, ra=ra, la=la, rf=(-0.49, 0, 0, 0, 15), lf=(0.49, 0, 0, 0, -15), knees=-0.40, front=(62, 0.30) if not z else (52, 0.58), plaits=((-0.05 * a, 0, 0.02), (-0.05 * a, 0, 0.02)), eyes='tight', mouth='brr', brow=(-0.5, 0.02), blush=0.9)


def point(who):
    z = 0
    return girl(who, hip=(0.10, 0, 0.02), lean=(-4, 8, 8), head=(-20, 8, 22), la=A(0.74, -0.28, 0.62, curl=0.0), ra=dict(ch=(-0.30, -0.98 if not z else -1.24, 1.02 if not z else 0.80), el=(-1, -0.2, -0.9), d=(0.5, -0.25, 0.85), th=(0.8, 0.1, -0.3)), lf=(0.42, 0, 0, 0, 24), rf=(-0.46, 0.10, 0, -28, -8), plaits=((0.05, 0.05, 0), (0.05, 0.05, 0.03)), eyes='wide', look=(0.75, 0.85), mouth='wow', brow=(0.1, 0.09))


def hit(who):
    return girl(who, hip=(0.08, 0, -0.10), lean=(4, 6, 4), head=(-4, 13, 5), shrug=0.08, ra=A(-0.72, -0.35, 0.02, d=(-0.55, -0.2, 0.85)), la=A(0.76, -0.35, 0.06, d=(0.55, -0.2, 0.85)), rf=(-0.43, 0, 0, 0, 14), lf=(0.51, 0, 0, 0, -10), knees=-0.1, plaits=((-0.18, 0, 0.10), (0.25, 0, 0.12)), eyes='tight', mouth='laugh', hit=(36, -34, 1.0), brow=(-0.2, 0.03))


def tongue(who):
    return girl(who, turn=64, hip=(0, -0.08, 0.06), lean=(-12, 0, 0), head=(-50, 0, -10), ra=A(-0.50, 0.55, -0.66), la=A(0.50, 0.55, -0.66), rf=(-0.42, 0, 0, -16, -10), lf=(0.42, 0, 0, -16, 10), side=1, plaits=((0, 0.10, -0.05), (0, 0.10, -0.05)), eyes='happy', mouth='tongue', brow=(0, 0.06))


def angel(who, i):
    z = 0; x = 0.46 if i == 0 else (1.22 if not z else 1.0)
    return girl(who, lay=13, head=(-3, 5 - 3 * i, 0), ra=A(-0.62, -0.02, -0.74) if i == 0 else A(-0.90, -0.02, 0.42), la=A(0.62, -0.02, -0.74) if i == 0 else A(0.90, -0.02, 0.42), rf=(-x, 0, 0.0 if i == 0 else 0.24, 0, -40), lf=(x, 0, 0.0 if i == 0 else 0.24, 0, 40), knees=0.6, flare=0.05 + 0.10 * i,
                plaits=((-0.95, -0.35, 0.90), (0.95, -0.35, 0.80)), front=[(0.62, -0.95, -0.25), (1.10, -0.6, -0.55), (1.60, -0.35, -0.75)] if not z else None, eyes='happy', mouth='laugh' if i else 'open')


def sit(who):
    z = 0; l = WHO[who]['leg']; h = WHO[who]['hipx']; ky, kz = -0.98 * l[0], 0.42; F = lambda s, a: dict(at=(s * (h + 0.04), ky - sin(rad(a)) * l[1], kz - cos(rad(a)) * l[1]), toe=(s * 0.12, -cos(rad(a)), -sin(rad(a)) + 0.25), up=(0, sin(rad(a)), cos(rad(a))))
    return girl(who, turn=58, seated=True, lean=(-4, 0, 0), head=(-8, 4, -34), rf=F(-1, -6), lf=F(1, 42 if z else 24), ra=dict(abs=(-1.12 if not z else -1.42, -0.10, 0.36), el=(-1, 0.8, 0), d=(-0.35, -0.7, -0.35), th=(1, -0.3, 0)), la=dict(abs=(1.12 if not z else 1.42, -0.10, 0.36), el=(1, 0.8, 0), d=(0.35, -0.7, -0.35), th=(-1, -0.3, 0)), front=(26, 0.56) if not z else None, mouth='open')


# ---------- at the bedroom window ----------

def bed(who):
    """The sill is the line y = 0; what is under it is cut off. Ada holds her cheeks, Zosia lies on her arms."""
    G = WHO[who]; z = who == 'zosia'; r = G['r']; hx = '#f0a04e' if z else '#e0607f'; sh, sl = (cloth('#fff0d2', hx, 'stripes', (n, 1), duty=0.42, wrinkle=1.3) for n in (15, 8)); fl, fr = flesh(G['skin']), cloth('#fff0d2', uv=False)
    c, R = (v3(-0.06, -0.42, 1.80), turned(4, -11, 0)) if z else (v3(0.0, -0.12, 2.06), turned(0, 7, 0)); HM = seat(c, R) @ Matrix.Diagonal((r, r, r, 1))
    Trunk([(0, 0.55, -1.4), (0, 0.45, -0.6), (0, 0.35, 0.1), (0, 0.24, 0.55), (0, 0.16, 0.86)], [1.10, 1.08, 1.02, 0.80, 0.42], sh, flat=(1, 0.78))
    def arm(a, e, b, d, back, th, s, k=0.80, **q):
        a, e, b = (np.asarray(w, float) for w in (a, e, b)); w = lerp(e, b, k); u = unit(b - e); tube([a, lerp(a, e, 0.6), e + (w - e) * 0.06, lerp(e, w, 0.6), w], [0.38, 0.37, 0.33, 0.33, 0.31], sl, n=24, s=6, caps=(1, 0.2))
        with at(m=basis(w - u * 0.02, u)): ribs([(0.20, -0.02), (0.33, -0.02), (0.355, 0.05), (0.33, 0.12), (0.20, 0.13)], fr, 14, 0.05)
        tube([w, b + u * 0.10], [0.20, 0.19], fl, n=18); paw(b, d, back, s, fl, th, **q)
    if not z:
        for s in (-1, 1):
            q = pol(121, s * 58); p = put(HM, G['skull'].pt(q, 0.115)[0]); n = np.array(R @ Vector((0.62 * s, -0.70, -0.40))); d = unit(np.array(R @ Vector((0.42 * s, 0.10, 1.0)))); w = p - d * 0.34; arm((0.80 * s, 0.25, 0.38), (1.02 * s, -0.86, 0.20), w, d, n, -s, 0.78, curl=0.10, spread=1.6, thumb=0.3)
    else:
        arm((0.80, 0.25, 0.36), (1.20, -0.72, 0.22), (-0.10, -0.86, 0.22), (-1, -0.05, 0), (0, -0.4, 1), 1, 0.74, curl=0.25)
        arm((-0.80, 0.25, 0.36), (-1.24, -0.86, 0.26), (0.26, -1.26, 0.40), (1, -0.02, -0.12), (0.05, -0.75, 0.8), 1, 0.78, curl=0.30, spread=1.4)
    lathe([(0.40, 0.70), (0.55, 0.74), (0.62, 0.86), (0.54, 0.98), (0.44, 0.96)], fr, n=40, s=3, wave=lambda a, z: 0.05 * np.cos(10 * a)).location = (0, 0.12, 0)
    head_of(G, HM, eyes='closed' if z else 'sleepy', mouth='smile', look=(0, 0.15), hat=False, ears=not z, low=0, brow=(-0.12, 0.05), blush=0.95)
    if not z:
        for s in (-1, 1): r0 = put(HM, G['skull'].pt(pol(*ROOT) * v3(s, 1, 1), 0.03)[0]); plait([r0, r0 + v3(0.24 * s, -0.02, -0.34), r0 + v3(0.40 * s, -0.30, -0.72), r0 + v3(0.46 * s, -0.50, -1.02)], G['hair'])


# ---------- the list ----------

BOX = {'ada': (-42, -88, 45, 6), 'zosia': (-39, -80, 42, 6)}
SPRITES = {}
for w in WHO:
    def add(n, f, *a, box=None, w=w, **k): SPRITES[f'{w}-{n}'] = dict(box=box or BOX[w], make=lambda: sized(w, f, *a), **k)
    for i in range(2): add(f'back-{i}', back, i)
    add('stoop', stoop); add('wind', wind); add('throw', throw); add('through', through)
    for i in range(6): add(f'walk-{i}', walk, i, stride=STRIDE[w])
    for i in range(2): add(f'wave-{i}', wave, i)
    add('laugh', laugh)
    for i in range(2): add(f'cheer-{i}', cheer, i)
    for i in range(4): add(f'dance-{i}', dance, i)
    for i in range(2): add(f'shiver-{i}', shiver, i)
    add('point', point); add('hit', hit); add('tongue', tongue)
    for i in range(2): add(f'angel-{i}', angel, i)
    add('sit', sit, box=(-31, -65, 33, 27) if w == 'ada' else (-29, -60, 31, 25)); add('bed', bed, box=(-24, -40, 24, 0))
