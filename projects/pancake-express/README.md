# Pancake Express

A musical toy railway on a breakfast table. [Ride the train](https://api.kelostrada.pl/ai/pancake-express/) or open [the local entry point](../../public/pancake-express/index.html) directly. No build, third-party network requests, or services are needed. For localhost, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` at the repository root and visit `http://localhost:8000/pancake-express/`.

Tap the mouse to wind the train. The arrows choose one of two stops each. A stop also requests its own track, even while the train is parked. The little brass lights show which track is selected. Try the spoon twice, sweep the cups, ring for a visitor, or tap the pancake wagon. When the train comes home, it shares the three pickups. Park it to explore at your own pace. The circular arrow clears the table. Sound and language are the only saved preferences. Append `?lang=pl` or `?lang=en` to choose a language on entry.

## Development

- The deployable, editable canvas and Web Audio code lives in [public/pancake-express](../../public/pancake-express). Keep the build tag in the HTML and script URLs in sync when publishing.
- From this directory run `npm ci`, then `npm test` to exercise the two railway layouts. For browser tests install the matching Playwright binaries with `npx playwright install chromium webkit`. Run `node play.test.cjs phone --lap`, `node play.test.cjs wide`, or `node play.test.cjs desk`. Add `--webkit` for WebKit. Set `TOY` to a deployed URL to test it. The tests sample the Web Audio output through an analyser and a silent gain node. `node look.cjs 1440x900 390x844 844x390` saves local previews to the ignored build directory.
- All miniatures are modeled in [workshop.py](workshop.py). Re-render with Blender 5.3 using `blender -b --factory-startup --python-exit-code 1 --python workshop.py -- engine truck food machines friends`. To pack the finished PNGs, use `python3 -m venv .venv`, `.venv/bin/pip install pillow`, and `.venv/bin/python pack.py`. The output is a set of small WebP sheets with a browser-readable table of anchors.
- Nunito and Caprasimo are included locally with their OFL licenses. The soundtrack and sound effects use oscillators and filtered noise shaped by the player's actions.
