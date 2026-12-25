# Pocket Planets

[Open the glass case](https://api.kelostrada.pl/ai/pocket-planets/). Draw a loop anywhere on the glass, or tap the sky for a ready-made orbit. Up to eight worlds can travel together. The oldest slips away in a shower of sparks to make room for a new one.

Tap a world again for another trick. Hold it to look closer. Tap the sun to hear all the drawings play together. Look for the little stars where the paths meet. A visitor might leave you something to catch.

- The curved arrow clears the sky. Tap it again in an empty sky to bring back the first three worlds.
- The wand brings a surprise. The speaker and language buttons remember your choices. Use `?lang=pl` or `?lang=en` to choose a language for one visit.
- The two red keys change speed. Try the clouds, the hanging bells and the jewels in the corners.
- On a keyboard use **S** for a surprise, **M** for sound, **R** for replay and **Space** for the concert when the glass has focus.

## Run and edit

Open [index.html](../../public/pocket-planets/index.html) directly in a modern browser. The static files are also the source. There are no runtime dependencies or build step. For local HTTP, use the repository's [run instructions](../../README.md#run-locally) and open `/pocket-planets/`.

In [the site folder](../../public/pocket-planets/), `paths.js` makes wires and music-box pins from distance, height and finger timing. `paint.js`, `case.js`, `worlds.js` and `visitors.js` draw the case and its inhabitants in Canvas 2D. `chimes.js` makes the sounds on demand with Web Audio. `concert.js` turns actual drawings into flowers of light. `play.js` runs the clock and handles gestures, captions and meetings.

## Check a change

From this directory, with Node 20 or newer, run `node --test paths.test.cjs`. After changing any script or stylesheet, run `node stamp.cjs` to refresh its version in the page.

The remaining checks use an isolated, muted Chromium. Install the test driver once with `npm install --no-save --no-package-lock playwright-core`. Use `npx playwright-core install chromium` or set `P_BROWSER` to an existing Chromium executable.

```sh
node browser.cjs
node touch.cjs
node audio.cjs
```

Set `PP_URL` to test a deployed page. Set `CAPTURE` to an existing temporary directory to save inspection shots from the browser check. The audio check measures the samples before a silent sink. It never needs a microphone. Run `node card.cjs` only to replace the gallery image with a new 840 × 480 WebP taken after two taps.

All art, sound effects and procedural music were made for this toy.
