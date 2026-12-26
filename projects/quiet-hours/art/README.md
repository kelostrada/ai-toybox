# The workshop

Everything one sees in Quiet hours is a small model, built and lit by Python in [Blender](https://www.blender.org/) and photographed there: 24 furnished flats with whoever lives in them, by lamplight and once more in the morning sun, the house and its street, and more than seven hundred cut-out pictures of everything that moves about. This folder has all the sources. The game shows the photographs as flat pictures, so nobody who plays it needs Blender.

The pictures that are in use are in [public/quiet-hours/art/](../../../public/quiet-hours/art/). You only need this folder to change one of them or to add a new one.

| What | Where |
| --- | --- |
| Shapes, materials, light and people | `kit.py`, `people.py`, `props.py`, `outdoor.py` |
| The flats, and the stage directions that say which pose is up when | `rooms/`, `flats/`, explained in [ROOMS.md](ROOMS.md) |
| The same flats by day, when everybody is out | `daylight.py`, with the sun in `day.py` |
| Everything that moves about on its own, from the girls to the moon | `sprites/`, explained in [FIGURES.md](FIGURES.md) |
| Eighteen neighbours in their winter coats (the dog goes as he is) | `sprites/_walkers.py`, on three sheets: `walk1.py`, `walk2.py`, `walk3.py` |
| The house, its street and its lamps | `outside.py` |
| The residents without their room, for the scenes by day | `cutouts.py` |
| From renders to sheets | `pack.py`, with what it knows about every sheet in `packed/` |

## What you need

- Blender 4.5, on the path, in `/Applications`, or named in `BLENDER`. Rendering uses the graphics card on a Mac.
- [uv](https://docs.astral.sh/uv/), ImageMagick and `cwebp`.
- Google Chrome and `npm install --no-save playwright-core` in the folder above, for the printed papers.
- `SofiaSansCondensed-Bold.ttf` and `SortsMillGoudy-Italic.ttf` from [Google Fonts](https://fonts.google.com/), in a folder called `fonts` in here.

The wallpapers, posters and curtains are printed once, into `tex/`:

```sh
node textures.cjs
for f in rooms/_tex_*.py sprites/_drape_prints.py; do uv run --with pillow --with numpy --with scipy python $f; done
```

## Change a flat

```sh
./blender.sh accordion --draft                    # a quick look: out/accordion.png
./blender.sh accordion --draft --frames man-0     # one of the poses
node check.cjs accordion                          # do the stage directions fit the poses and the music?
./blender.sh final.py accordion                   # everything at full size
./blender.sh cutouts.py accordion                 # the room without them, and them without the room
uv run pack.py rooms accordion && uv run pack.py fun accordion && uv run pack.py index
sh flats.sh                                       # flats/*.js become js/flats.js
```

By day the room and the people are two pictures, and the game puts them together, or leaves the people out when they have gone for a walk. The room needs one more photograph. Some residents come with a piece of furniture, a bed or a bath, that has to stay when they go out. Their room is photographed once more with only that in it, and `--left` takes just this second picture:

```sh
./blender.sh daylight.py accordion --draft        # a quick look: out/day/accordion.png
./blender.sh daylight.py accordion
uv run pack.py days accordion && uv run pack.py index
```

The small pictures of all the flats share a sheet by day. So the first time, take one of every flat (`daylight.py accordion,astronomer,...`, and `cutouts.py` likewise) before packing.

## Change a figure

```sh
./blender.sh sprite.py cat --sheet                # everything in sprites/cat.py on one sheet: out/s-cat.png
./blender.sh sprite.py cat --final
uv run pack.py sprites cat && uv run pack.py index
```

## Change the house

```sh
sh house-final.sh
uv run pack.py house && uv run pack.py index
```

This one takes a long time, because the house is rendered once in daylight and once for every lamp and window.

Afterwards run `node ../tools/stamp.mjs`, so that browsers fetch the new pictures.
