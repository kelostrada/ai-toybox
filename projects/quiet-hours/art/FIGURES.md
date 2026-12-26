# Quiet Hours, outside: how the cut-out figures are made

Quiet Hours is a small web game for young children (think 4 to 9 years old). It is the longest night,
snow is falling, a pink house with a green roof sleeps, and you throw snowballs at its windows. Everything on the
screen should do something funny or lovely when it is touched. The look: a **stop-motion puppet film** (Aardman,
Laika, old Polish and Czech puppet films). Clay, wool, felt, wood. Warm, slightly wonky, real materials.

You model figures in Blender through Python (no mouse), one file per theme in `art/sprites/`, and render each pose
as a cut-out picture with a transparent background. The game moves, turns, squashes and lights them.

**Read first:** `sprites/snowman.py` (the example), `outdoor.py`, `kit.py` (shapes and materials), `people.py` (heads,
hats, bodies, arms, hands, legs, shoes), and, for a whole puppet, `rooms/accordion.py`.

## Space

- One Blender unit = 10 units of the picture. X right, Z up, and **-Y is towards us**. The origin is the spot on the
  ground under the figure (or the joint of a loose piece, say so in a comment).
- The camera is orthographic and looks down 13 degrees. It is set up for you. Things nearer to us come out a little lower.
- `box=(x0, y0, x1, y1)` is the part of the picture to render, in picture units from the origin, y pointing DOWN:
  a figure 60 tall and 40 wide standing on the origin needs about `(-24, -64, 24, 8)`. Keep it tight, but nothing may be cut off.
  All poses of one figure should share one box.
- `pic(p)` tells you where a 3D point ends up in the picture. If `make` returns a dict of such points,
  for example `{'hand': pic(hand)}`, the game gets them (a ball leaves that hand, a star sits on that pole).
- Sizes (total height in picture units): the front door 102, a grown-up 90, the big girl 72, the small girl 65, the snowman 95.

## A file

```python
from outdoor import *
def cat(step=0, eyes='open'): ...
SPRITES = {
  **{f'cat-walk-{i}': dict(box=(-26, -34, 26, 6), stride=30, make=(lambda i=i: cat(step=i / 6))) for i in range(6)},
  'cat-sit-0': dict(box=..., make=...),
}
```

`stride` (walks only): how many picture units the figure moves forward during the whole cycle, so that feet do not slide.
Walk cycles: equal steps in time, last frame leads back into frame 0. Contact, down, passing, up. Exaggerate a little.
`ppu` (optional, default 8) is pixels per unit in the final render; 8 is right for figures up to 100 tall, use 5 for bigger ones.

    ./blender.sh sprite.py <file> --draft --only cat-sit-0      quick look      -> out/s/cat-sit-0.png
    ./blender.sh sprite.py <file> --sheet                       everything      -> out/s-<file>.png

Only one Blender runs at a time; `blender.sh` waits for its turn. Then `--final` renders the pictures for the game.

## Neighbours in the street

Whoever goes for a walk is in `sprites/_walkers.py`. `Who` is an ordinary person in a coat with eight poses: `walk-0` to `walk-3`
(contact, passing, contact, passing), `hi`, `cross-0`, `cross-1` and `slip`. A neighbour is a small class that changes a few numbers, brings the
face from their own window (`rooms/`) and one thing that is really theirs: a double bass on the back, a pram, a clock under the arm.
The game finds them as `w-<flat>-<pose>`, with the points `face`, `top` and `hand`, and looks up in `walkers.js` what they do and say.
A new one needs a class, a line in `ALL` and `BOX`, a place on one of the sheets, and an entry in `WHO` in `walkers.js`.

## Light and colour

- The light is neutral daylight from the upper left and is set up for you. **No lamps of your own, no shadows on the
  ground** (the game draws those). The game multiplies night colours over your picture, so: clear, friendly, fairly light and
  saturated colours. Very dark things vanish at night. A thing that glows (a lantern, a star) is made with `lampglow`;
  if it should shine in the dark, list the spot: `glow=[(x, y, radius, '#ffcc66')]` in the sprite's dict.
- Everything faces RIGHT where it has a side (the game mirrors it), unless the list says otherwise.

## What makes it good

- Read at a glance at 60 pixels tall: a strong silhouette, a big head, simple clear faces, big eyes. Then reward a closer look:
  knitting, stitches, a patch, a tiny bell.
- Puppets, not realism and not plastic. Fur is felt or short loops of yarn, feathers are felt flakes, noses are clay.
- **Cute and kind.** Nothing scary, nothing sad for long. Pale or dark, all sorts of people.
- Poses must differ enough to read when they are swapped 6 to 10 times a second; keep the body in the same place between frames.
- No thin floating bits, no intersecting parts that show, no feet under the ground line, no cut-off edges.
