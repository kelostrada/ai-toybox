# Quiet hours

[Open the house](https://api.kelostrada.pl/ai/quiet-hours/). It is the longest night of the year and you forgot your keys. Throw snowballs at the windows of a sleeping apartment house: everyone you wake joins in, in time and in tune with everybody else, until all twenty-four are up and the sun rises.

Click a window to throw at it, click again to let them sleep. The wheel, a pinch or <kbd>Z</kbd> leans in, <kbd>Esc</kbd> steps back, and <kbd>M</kbd> turns the sound off.

## Run locally

The published files are the source. There is nothing to build, and [public/quiet-hours/index.html](../../public/quiet-hours/index.html) also works when you open it straight from the folder. Or, from the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

and visit [localhost:8000/quiet-hours/](http://localhost:8000/quiet-hours/).

## Edit the house

[public/quiet-hours/](../../public/quiet-hours/) holds the page, its sharing picture and seventeen plain scripts. They share `window.QH`, and `index.html` loads them in the order they need.

| Files in `js/` | What they do |
| --- | --- |
| `score.js` | The music: harmony, the tune, and what each of the 24 residents plays. Plain arithmetic, no sound. |
| `synth.js`, `kitchen.js` | Every sound, worked out from scratch. `kitchen.js` runs `synth.js` in a worker. |
| `engine.js` | Hands the sounds to the loudspeaker on time, and muffles them behind closed windows. |
| `reader.js` | Tells a drawing what its resident has just played and what comes next. |
| `cast.js` | Names, captions and curtains. |
| `rooms-1.js`, `rooms-2.js`, `rooms-3.js` | The 24 rooms and the people in them, drawn with the cut-paper kit in `puppet.js`. |
| `house.js`, `sky.js`, `street.js` | The building, the weather, and everything outdoors that moves. |
| `windows.js`, `stage.js` | One window; and the camera, the light and the order things are painted in. |
| `together.js` | Company in the street (see below). |
| `main.js` | Input, captions and the course of the night. Start here. |

A few ideas hold it together:

- **The music is a function of the clock.** A bar lasts four seconds, and the time of day says which bar it is. Two people who open the page at the same moment hear the same bar. Chance comes from a hash of the bar number, so it is the same chance for everybody.
- **The drawings never guess.** Sound and picture read the same list of events, so a hammer lands when its note does.
- **The house is painted once, in daylight.** Each lamp adds to a coarse grid of light that is multiplied over the paint. That is how an amber window warms the snow on the sill next door.

In the browser console, `QH.debug` gives you the stage, the street, the score and the sound engine. `QH.debug.ring()` wakes the whole house, and once everybody is up `QH.debug.shift = 20` skips twenty seconds of the sunrise.

The live site's cache may keep the scripts for four hours. If you deploy a change, add or raise a `?v=` on the changed files in `index.html`, or visitors will get old and new scripts mixed.

## In this folder

Made with Node 24. The first three need no packages.

```sh
node --test projects/quiet-hours/test/score.mjs   # everybody has a part, the same bar is the same music, hardly anything clashes
node --test projects/quiet-hours/test/sound.mjs   # every sound comes out audible and finite, and the singers are in tune
node projects/quiet-hours/tools/balance.mjs       # how loud each flat is on its own
```

The others open the page in Google Chrome. Install the driver once with `npm install --no-save playwright-core`, in this folder.

```sh
node projects/quiet-hours/test/browser.mjs        # presses everything; add --night to stay until morning
node projects/quiet-hours/tools/card.mjs          # the sharing picture
node projects/quiet-hours/tools/film.mjs          # a film of the real page with its real sound, frame by frame (needs ffmpeg)
```

`QH_BROWSER=webkit` runs the browser test in Safari's engine, after `npx playwright-core install webkit`.

## Known gaps

- `together.js` and the `<claude-…>` tags in the page let visitors see each other in the street when the page runs as an artifact on claude.ai. Anywhere else there is no such room, so you have the street to yourself.
- It has been tried in Chrome and in Safari's engine, but not in Firefox.

## Sources and licences

There are no recordings, pictures or libraries from anybody else in here. The page asks Google Fonts for two typefaces, both under the [SIL Open Font License](https://openfontlicense.org/): [Sofia Sans Condensed](https://github.com/lettersoup/Sofia-Sans) by the Sofia Sans Project Authors, and [Sorts Mill Goudy](https://fonts.google.com/specimen/Sorts+Mill+Goudy) by Barry Schwartz. Without a connection it falls back to the fonts on your computer.
