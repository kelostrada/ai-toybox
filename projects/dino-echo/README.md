# Dino Echo

Open [the playable page](../../public/dino-echo/index.html) directly in a modern browser. All paths are relative. The published page lives at [Dino Echo](https://api.kelostrada.pl/ai/dino-echo/).

Tap a dinosaur or draw a shape anywhere. Pause to hear and see the answer. The tracks keep eight moves. Hold a friend for a nap, or tap the moon for a group rest. Tap the footprints to play back the dance. The circular arrow clears the dance. Sound and language preferences stay on the device.

The editable code lives in `src/`. Run `node build.mjs` here after editing to write the standalone page and a versioned script to `public/dino-echo/`. The builder only needs Node. The two illustrations are documented in [ART.md](ART.md). The caption font is Baloo 2 from Fontsource, distributed under the [SIL Open Font License](../../public/dino-echo/fonts/OFL.txt).

For local checks, run `npm ci`, `npx playwright install chromium webkit` and `npm test`. Use `WEBKIT=1 npm test` for WebKit or set `SITE` to test a hosted page. The audio test samples Web Audio output and silences the test browser. `node tests/look.mjs 840 480 cover play` saves gameplay captures in the ignored node_modules/.shots directory.

## The flower dance

Touch a speckled egg to welcome a new dancer. After eight moves, pause and watch the whole valley copy them. Tap the flower to perform the current eight moves together again, or tap the tracks for the shorter version. You can keep playing during the show. Your new phrase gets its own echo afterwards.

Run `node tests/encore.mjs` to play through both eggs, the eight-move finale and the encore. Add a width and height to capture those states, for example `node tests/encore.mjs 390 844`.

## Find the visitors

A blue butterfly will land on a nose if you tap it. Try tossing the mango near the palms, tickling the ferns from top to bottom, or popping a bubble over the lagoon. The third, fifth and later touches on a friend change their tricks. `node tests/visitors.mjs` checks these interactions.

## Timing and art checks

`node tests/rhythm.mjs` observes the canvas calls with sound muted and compares uneven tap intervals and stroke shapes with their visible echoes. Pauses inside a phrase stay intact. The game separates phrases after about 0.7 seconds of rest. Replay shortens long gaps between phrases. A single stroke can last up to nine seconds. No drawing leaves the page.

The gallery and share images are an 840 × 480 gameplay frame from `COVER=1 node tests/encore.mjs 840 480`, encoded as WebP and JPEG. All the tests run in independent headless browsers.
