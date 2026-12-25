# Sock Circus • Cyrk Skarpetek

[Play Sock Circus](https://api.kelostrada.pl/ai/sock-circus/)

Pull down on a sock and release. Pull sideways to steer. Tap a basket friend to swap places and try a double act. Sweep a finger along the rope, drum on the baskets and pop the soap bubbles. Tap the moving sock for another flip.

Space jumps, 1–4 call a partner, the arrow keys pluck, S brings a surprise, M toggles sound and R starts over. The language switch remembers your choice. Append `?lang=pl` or `?lang=en` to choose a language for a visit.

## Run locally

All runtime source is in [public/sock-circus](../../public/sock-circus). There is no build step. From the repository root run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [the local stage](http://127.0.0.1:8000/sock-circus/). To refresh the gallery image, install Playwright in this folder with `npm install --no-save playwright`, run `npx playwright install chromium` and then `node test/card.mjs`.

The stage uses [original imagery](ART.md), canvas puppets, synthesised sound effects and [Fredoka](../../public/sock-circus/fredoka-OFL.txt) by the Fredoka Project Authors under the SIL Open Font License.

## A few secrets

- Invite Pip to bounce on Stripes' toe. Pair Midnight and Pickle for a bubble orbit, Zigzag and Stripes for a rainbow, or Pip and Zigzag for a shrinking act.
- Wake the washer, open the drawers and rustle the daisies. Tap visitors for a second trick. The mouse's wooden spool follows the sag in the line.
- Three different performers, six solo launches, three drum taps or two taps on the towels will bring out the striped big top. Tap a marcher to send them spinning. Everyone finds their way back on their own.

## Inside the stage

`circus.js` handles layout, gestures, the clock and flight. The pull changes the starting point, apex, target and take-off speed. Gravity takes over until contact with a prop. The sock's toe, ankle and expression are drawn separately in `puppets.js`. Look in `set.js` for the stage, `acts.js` for the duets and canopy, `room.js` for visitors and `foley.js` for sound. The version in the entry page's script URL propagates to all dynamic imports and artwork.

## Check the performance

Run the following from this folder after installing Playwright.

```sh
node test/play.mjs
node test/encore.mjs
node test/audio.mjs
npx playwright install webkit
SOCK_ENGINE=webkit node test/play.mjs
```

The play test disconnects the speakers in its own disposable browser page. The encore test uses a manual clock for all four pairs, rapid taps and the parade. The audio test renders short effects into memory. Set `SOCK_URL=https://api.kelostrada.pl/ai/sock-circus/` to check a deployment instead of the local files, or `SOCK_BROWSER` to use an existing headless browser executable.
