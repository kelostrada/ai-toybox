from props import *


def build():
    shell('w-trumpet', 'planks', '#8a5a3a', skirt='#f7efe0')
    key(1.0)


def act(**k):
    def body(x, d, col, z=1.6, r=1.1, mat=None, neck=True):
        o = on(x, d); m = mat or cloth(col)
        with at(o): Trunk([(0, 0, 0.6), (0, 0, z), (0, 0, z + 1.1), (0, 0, z + 1.5)], [r * 0.95, r, r * 0.85, r * 0.42], m)
        return o + v3(0, -0.05, z + 2.45)
    r = 1.12
    head(body(16, 62, '#8a3f4a', 5.2), r, '#d99a72', eyes='open', look=(0.6, 0), brow=(0.2, 0.0), browc='#f2efe8', mouth='flat', sk=Skull(jaw=0.05, long=1.05), hair=lambda q: tufts(q, '#f2efe8'), extra=lambda q: specs(q, '#2a1a1a', tint='#ffffff'))
    head(body(50, 62, '#5f7f4a', 5.2), r, '#8a5636', eyes='wide', look=(-0.3, 0.2), brow=(0, 0.12), browc='#241014', mouth='laugh', gape=0.8, hair=lambda q: curls(q, '#2a161a', puff=0.22), lash=True, lips='#b5384a')
    head(body(84, 62, '#2f7f86', 5.2), r, '#f0c0a0', eyes='closed', brow=(-0.2, 0.0), browc='#c8843a', mouth='smile', sk=Skull(jaw=0.2), hair=lambda q: comb(q, '#e2a24a', long=1.35, free=58, lift=0.10), extra=lambda q: beard(q, '#e2a24a', length=0.4))
    head(body(118, 62, '#e8efe8', 5.2), r, '#f2c4a8', eyes='happy', brow=(-0.2, 0), browc='#d9d4d0', mouth='smile', hair=lambda q: (comb(q, '#efe9e4', hl=(46, 58, 92, 124), n=52), bun(q, '#efe9e4')), extra=lambda q: specs(q, '#8a4a2a'))
    head(body(152, 62, '#c8402f', 5.2), r, '#e8b48c', eyes='half', brow=(0.4, 0), browc='#2a1a1f', mouth='smirk', hair=lambda q: comb(q, '#2a1a1f', long=0.5), extra=lambda q: beanie(q, '#7a3f5a', trim='#e0a24a', pom='#f2dcb0'))
    head(body(30, 16, '#3f5f9f', 0.9), r, '#e8a888', rot=(0.1, 0.25, 0), eyes='closed', brow=(0, 0), browc='#d9d4d0', mouth='o', gape=1.0, hair=lambda q: tufts(q, '#d9d4d0'), extra=lambda q: (cone_cap(q, '#3f68a8'), moustache(q, '#d9d4d0', w=0.42)))
    head(body(66, 16, '#f2c14a', 0.9), r * 0.95, '#f4cbb0', eyes='open', look=(0.5, 0.6), iris='#4a8a5a', brow=(0, 0.05), browc='#c8562a', mouth='grin', hair=lambda q: curls(q, '#c8562a', r=0.20, puff=0.12, n=90), lash=True)
    head(body(102, 16, '#e58a9a', 0.9), r * 0.95, '#f2c4a8', eyes='open', look=(-0.5, -0.1), brow=(0, 0), browc='#8a5a2a', mouth='smile', lash=True, hair=lambda q: (comb(q, '#a8703a', hl=(44, 54, 90, 124), crown=(0, 0, 1), long=0), [bun(q, '#a8703a', c=(s * 0.95, 0.15, 0.55), r=0.36) for s in (-1, 1)]))
    head(body(138, 16, '#4a3a5a', 0.9), r, '#c98a62', rot=(0, -0.1, -0.3), eyes=('closed', 'open'), look=(0.2, 0), brow=(0.2, 0), browc='#1c1218', mouth='laugh', gape=0.5, shadow='#5a4a50', hair=lambda q: comb(q, '#1c1218', hl=(58, 50, 90, 122), lift=0.16))


POSES = {'x': {}}
