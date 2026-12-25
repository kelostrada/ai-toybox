# The puppet workshop

"Quiet Hours" is a small web game: a sleeping house in the snow, 24 windows, throw a snowball at one and
whoever lives there wakes up and plays along, in time and in tune. Every flat is a **miniature stop-motion set**,
rendered in Blender (Cycles): clay skin, wool hair, felt and knitted clothes, wooden and enamel props, tiny real lamps.
Think Aardman / Laika / Wallace & Gromit. Small children are going to play with it: it must be warm, funny, colourful
and full of detail. Never creepy.

`rooms/accordion.py` + `flats/accordion.js` are the example to look at first (`./blender.sh accordion --draft` -> `out/accordion.png`).

## Files

    kit.py       geometry, materials, lights, camera          (shared)
    people.py    heads, hair, hats, hands, arms, legs, Trunk  (shared)
    props.py     shell() walls+floor, pendant(), framed(), shelf(), key() stage lights (shared)
    tex/*.png    printed wallpapers w-<room>, cloths c-*, rugs r-*, pictures p-*  (made by textures.cjs and rooms/_tex_*.py)
    rooms/<room>.py   the set: build(), act(**pose), LAYERS
    flats/<room>.js   the stage directions: which frame to show when
    cutouts.py        the same set once without its resident, and the resident without the set, for the silly scenes
    blender.sh        the only way to run Blender. It has a lock (one Blender at a time), so it may wait a little.

A helper that only one room needs belongs in that room's file. What is shared changes every room, so change it with care.

## Space

One Blender unit = 10 game units. The window opening is 168 x 122 game units (x right, y DOWN).
The camera is in the street, looks along +Y into the room, level, at height 8. Floor z = 0. Back wall 80 game units deep.

    W(x, y, d)   3D point that shows up at (x, y) of the picture when it is d units deep. Use this for anything on walls and shelves.
    on(x, d)     point on the floor under picture position x, d deep. Use this for anything standing.
    S(d)         how much bigger a thing d deep has to be to look the same size.

Floor/wall line shows at y = 105. A standing adult is about 8.8 units tall incl. hair, head radius 1.15-1.3, children 5-6 with a big head.
Residents stand/sit 25-45 deep; nothing important in the outer 9 units left and right (curtains hang there) or in the top 6.
Every room has two or three small funny details that fit the resident (a mouse, a calendar, slippers, a half-eaten sandwich...).

## Making things

`with at(loc, rot, scale):` moves the workbench; `with into('act'):` is handled for you. Everything made in build() stays, everything
made in act() is thrown away and rebuilt for each frame. build() should hold everything that does not move.

    lathe(profile[(r,z)], mat)     vases, pots, plates, lampshades, wheels
    tube(points, r, mat)           limbs, wires, ropes, legs of furniture, sausages; r may be a list; flat=(w,h) with side=(1,0,0)
    box(centre, size, mat, bev)    ball(centre, r or (rx,ry,rz), mat)     slab(outline[(x,z)], depth, mat)  board cut to a shape
    sheet(f(u,v), nu, nv, mat, thick)  cloth, paper     card(centre, w, h, mat)  flat picture     ring/hoop, loft, fuse, text()
    clay felt cloth knit yarn wood paint metal gloss glass lampglow shadeglow image snow      materials, all take '#hex' first
    bulb(c, hex, power) soft(c, to, size, hex, power) spot(...)       lights; key() puts the big stage lamps in front

Materials are cached by arguments, so call them freely. `image('p-boat')` uses tex/p-boat.png. If you need another picture or paper, draw it
in a script `rooms/_tex_<room>.py` (PIL) and save it as `tex/<room>-something.png`.
head(c, r, skin, rot=(nod, tilt, turn), eyes='closed|open|wide|half|happy|cross' (or a pair), look=(x, z), brow=(tilt, up), mouth='smile|grin|frown|flat|smirk|o|sing|laugh', hair=lambda q: ..., extra=lambda q: ...)
`./blender.sh lineup --draft` shows what hair, hats, specs and faces look like.

Light: `key(k)` + the room's own lamp. Each room has its own mood, but every room
is seen small most of the time, so the resident must stand out clearly: bright face, contrast with the wall behind.
The picture is what you see when the light is ON. No black corners.

## Frames

    LAYERS = {'man': [dict(...), dict(...)], 'kettle': [...]}     each dict = arguments for act(); act() with no arguments is the resting picture

Each layer is a list of poses. The game draws the resting picture once and lays the chosen frame of each layer over it: only the part that changed
is kept. So **two layers must never change the same pixels** (including shadows close by). If they would, make one layer with combined poses.
The hands, head and instrument usually belong to one layer. 4-8 poses for the main movement, 2-4 for small ones; about 8-12 frames per room.
Poses must be clearly different at a glance (this is puppet animation on twos, not smooth tweening): exaggerate. Bouncy, squashy, big gestures.
A layer may be cut to a box if its light leaks elsewhere: CUT = {'kettle': (x0, y0, x1, y1)} in picture units.

## Every flat has one surprise

When somebody leans in to a window and taps the room, a gag plays once (2-4 seconds): the cat falls off the wardrobe, the ghost says boo, the
baby laughs, the plant burps. It should make a five-year-old laugh, and it is worth 2-4 extra frames (in the layer it belongs to, or in its own).

## The flat's JavaScript

    QH.flat('accordion', {
      glow: [120, 240, 230], lamp: [58, 18, 150],      // the colour of its light, and where the lamp hangs
      pose(s, put) { put('man', 3); },                 // called every frame. Layers you don't put show the resting picture
      air(c, s) {},                                    // drawn on top in picture units, for what must be exact or see-through: steam, notes, drops, digits, balls, light
      dark(c, s) {},                                   // what can be made out through the closed curtain when asleep (small glows)
      gag: { d: 3, say: ['Short line.', 'Second line, dry and kind.'], sound: [[0, 'whistle'], [1.2, 'pop']] },
    });

`s` is a Reader (js/reader.js): s.t seconds, s.last('kind') / s.next('kind') → {age|eta, e, i}, s.pulse('kind', tau), s.note(), s.voice(),
s.beat 0..4, s.bar, s.mem (yours), s.other(id, kind, tau). While the gag runs s.gag goes 0 → 1, otherwise it is -1. Movement is locked to the music:
hits land on the event, with the wind-up before it (use s.next). s.up is how long they have been awake.
Available in the file: P (js/puppet.js: P.ell, P.circ, P.seg, P.path, P.curve, P.blob, P.poly, P.rr, P.arc, P.glowAt, P.flame), lerp clamp ease TAU sin cos PI abs min max floor exp, h = QH.hash.
Overlays in `air` are laid over a soft, painterly render, so draw them soft too: semi-transparent, no hard flat shapes unless they are tiny.
Sounds you may use in a gag: every noise in js/fx.js and js/synth.js (boing pop squeak meow woof sneeze splash whistle giggle gasp thud honk tada ...).
Captions (`say`): two short lines in the voice of js/cast.js (dry, warm, a little absurd). First line 1-4 words.

Check with `node check.cjs <room>`: it runs the flat against ten minutes of the real score and complains about frames that don't exist or are never used.
Then look at a strip of it in time with `node check.cjs <room> --strip` (needs `./blender.sh <room> --sheet` first) → out/<room>-strip.jpg.
