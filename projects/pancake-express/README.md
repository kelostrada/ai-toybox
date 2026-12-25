# Pancake Express

[Play online](https://api.kelostrada.pl/ai/pancake-express/) or open [the local entry point](../../public/pancake-express/index.html) directly. The web files are self-contained. For localhost, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` at the repository root and visit `http://localhost:8000/pancake-express/`.

## At the table

- Tap Milo to wind the engine. Each arrow chooses between two stations. The little brass lights mark your route. Touching a station also selects its branch. Once the engine passes a switch, the wagons remember the way. Changing it sets up the next lap.
- Tap the spoon twice, sweep the cups or ring for a visitor. Draw a long squiggle to send Butter skating. The wheels echo your tune. When the train comes home, touch the little plates or run a finger along the flags.
- Park the train for free play. The circular arrow resets the table. Sound and language are the only saved preferences. Append `?lang=pl` or `?lang=en` to choose a language on entry.

## Development

The editable canvas and Web Audio code lives in [public/pancake-express](../../public/pancake-express). Keep the build tag and asset versions in the HTML in sync. Nunito and Caprasimo are included locally with their OFL licenses. The soundtrack and sound effects use oscillators and filtered noise shaped by the player's actions.

From this directory run `npm ci`, then `npm test` to exercise all eight routes in both layouts, including changing switches and rotating mid-lap. For browser tests install the matching binaries with `npx playwright install chromium webkit`.

```sh
node play.test.cjs phone --lap --extras
node play.test.cjs wide --webkit --lap --outer
node play.test.cjs desk
node look.cjs 1440x900 390x844 844x390
```

Set `TOY` to a deployed URL to test it. Browser checks sample Web Audio through an analyser and a silent gain node. They advance the animation loop between gestures. The extra checks cover visitors, rotation, saved preferences and unmuting. Add `--shots` for screenshots in the ignored build directory.

## Miniatures

The main cast and rolling stock are modeled in [workshop.py](workshop.py). Re-render with Blender 5.3 using `blender -b --factory-startup --python-exit-code 1 --python workshop.py -- engine truck food machines friends`. Pack the PNGs with `python3 -m venv .venv`, `.venv/bin/pip install pillow` and `.venv/bin/python pack.py`. The output is a set of WebP sheets with a browser-readable table of anchors. Table details, switches, visitors and effects are drawn procedurally.
