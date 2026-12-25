# Wobble Pots

[Open the workshop](https://api.kelostrada.pl/ai/wobble-pots/). Slide up the sides, pull the lip or tap the clay. Swipe across the belly for a painted ribbon. Tap a glaze cup twice for a dip. The green arrow helps your pot hop onto the shelf. Tap a friend for a note or the musical notes to sing together. Drag a friend off the shelf to pour a tune. Tapping the little purple jug does it too. You can also drag glazes straight out of the cups. Hold a finished pot to copy it back to the wheel. The old pot on the wheel hops up to the shelf. When you fill the shelf, a small arrow takes you to the next group.

Try the window, the cat and the bells. On a keyboard use S for a surprise, M for sound, L for language, R to replay, P for painted motifs, the right arrow for a shape, Enter for the shelf and Space for the choir.

Use English or Polish with the language button or `?lang=pl` or `?lang=en`. The current clay, finished pots, sound and language live in this browser's local storage. Replay starts a fresh pot and leaves the shelf intact.

## Run and edit

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public`, then open [the wheel](http://127.0.0.1:8000/wobble-pots/). The page also works from disk. No compilation or external services are needed.

[The published scripts](../../public/wobble-pots/) are the editable art, interaction and audio sources. `clay.js` models radius and resonance. `paint.js`, `pottery.js`, `studio.js` and `tools.js` draw the ceramics and room with Canvas. `visitors.js` animates the kitten, clay snail, curious blue bird and strummable bells. `concert.js` choreographs the pour and garland. `play.js` owns gestures, storage and timing. `sound.js` synthesizes the voices in Web Audio after a gesture.

Run these from the root with Node 20 or newer.

```sh
node --test projects/wobble-pots/clay.test.mjs
node projects/wobble-pots/stamp.mjs
node projects/wobble-pots/check.mjs
```

The browser check uses Playwright Core with a headless Chromium and muted output. Install with `npm install --prefix projects/wobble-pots --no-save playwright-core` and point `POTS_CHROMIUM` at a Chromium executable or install the matching Playwright browser. Set `POTS_URL` to test a deployment. `POTS_BROWSER=webkit` runs the same gestures in WebKit. Set `POTS_WEBKIT` to its executable if necessary. The Chromium check also measures synthesized notes and mute in an offline audio buffer. Add `--concert` for a touch drag, shelf paging and a full performance. Use `--card` with cwebp installed to take the 840 × 480 gallery picture. Run the stamp script after any asset changes.
