# Shadow Safari

[Step inside the blanket fort](https://api.kelostrada.pl/ai/shadow-safari/).

Tap one of the five things on the quilt, then another. Every pair knows a different trick. Three friends play catch with the moon. A fourth starts a new duet with the last one you touched. Hold a thing or a shadow to keep just that friend.

Drag the light sideways to steer. Pull down for a bigger shadow. Tap the torch to jump between near and far, or tap an animal again to see what else it can do. Try the tassels, the moths, the stitches and a sweep across five lamps. The drum calls a parade. The sparkles bring a surprise.

**Keys** — 1–5 call friends in the order comb, sock, cup, whisk, yarn. Add Shift for a solo. Arrows move the light. P starts or ends the parade, S brings a surprise, R clears the stage, M mutes and L switches languages. The page remembers sound and language. Use `?lang=pl` or `?lang=en` to choose at launch.

## Run and edit

Open [index.html](../../public/shadow-safari/index.html) directly in a modern browser. All the drawings and sounds live in the [site scripts](../../public/shadow-safari/). The light is entirely virtual. No installation, sensors or external assets are needed to play.

- `play.js` handles fingers, captions, projection, springs and the parade.
- `pencil.js`, `fort.js` and `things.js` paint the stage and objects in Canvas 2D.
- `puppets.js` draws a separate paper mask for each character. Cutouts let the light through. `stories.js` positions the players and draws the props they share.
- `corners.js` looks after the visitor and the fabric. `foley.js` makes short Web Audio effects after the first gesture.

After changing a script, run `node projects/shadow-safari/stamp.mjs` from the repository root to update its cache version. Publish the scripts before the HTML.

## Silent browser check

From this directory with Node 20 or newer, run the following commands.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
node playtest.mjs
SAFARI_WEBKIT=1 node playtest.mjs
```

Set `SAFARI_URL` to test a deployed page or `SAFARI_BINARY` to use an existing matching browser executable. The check drives touch, mouse and keyboard input. It measures the audio signal before a test-only silent output and exercises both phone orientations, all ten pairs, the finale and replay.
