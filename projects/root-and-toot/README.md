# Root & Toot

[Play in English](https://api.kelostrada.pl/ai/root-and-toot/?lang=en) · [Zagraj po polsku](https://api.kelostrada.pl/ai/root-and-toot/?lang=pl)

Tap a vegetable, brush the leaves, or draw a tunnel in the soil. Water follows your finger's line, even uphill. Cross a root to split a drop. The band plays back the shape of the tunnel. Try the cloud, catch a passing visitor, or see what's brewing in the teacup. Hold a musician for a little nap. Water all four vegetables or tap the golden sparkles for the harvest parade.

The garden follows the browser language. The language and sound buttons remember your choices on this device. The round arrow clears the soil and starts again.

| Key | Action |
| --- | --- |
| 1 to 4 | Play the vegetables |
| 5 to 7 | Play the musicians |
| Space | Make it rain |
| S / M / R | Surprise / mute / reset |
| Tab, then Enter | Visit and play individual objects |

## Run and edit

Open [index.html](../../public/root-and-toot/index.html) directly in a modern browser. All the source is in [public/root-and-toot](../../public/root-and-toot/). There is no build step or external runtime dependency.

- `garden.js` handles layout, gestures, the clock and captions. `water.js` measures curves, finds forks and maps tunnels to notes.
- `paint.js` and `meadow.js` draw the garden. `plants.js`, `band.js`, `sky.js`, `neighbours.js` and `visitors.js` animate the cast.
- `sound.js` synthesises short Web Audio voices after a gesture. The toy uses no recordings.
- Change the script versions in `index.html` when publishing new code. Keep the matching thumbnail version in the sharing metadata.

## Check the garden

Run from the repository root with Node 20 or later. The route tests need only Node. Browser checks use Playwright Core and its matching headless browsers. The audio checks render into memory. The playthrough connects an audio meter before a silent output.

```sh
node --test projects/root-and-toot/water.test.mjs
npm install --prefix projects/root-and-toot --no-save --no-package-lock playwright-core@1.64.1
projects/root-and-toot/node_modules/.bin/playwright-core install chromium webkit
node projects/root-and-toot/audio.mjs
node projects/root-and-toot/browser.mjs
RT_BROWSER=webkit node projects/root-and-toot/browser.mjs
```

Set `RT_URL` to a deployed garden URL to test it. Pass `--short` for the phone sound and control checks alone. Chromium also tests simultaneous touches and a touch drag.

To capture the gallery thumbnail from play, use the same Playwright installation and the WebP command-line encoder.

```sh
node projects/root-and-toot/card.mjs /tmp/root-and-toot.png
cwebp -q 88 -m 2 /tmp/root-and-toot.png -o public/toybox/root-and-toot.webp
```
