# Strickle

[Open the bell foundry](https://api.kelostrada.pl/ai/strickle/). Cut a church bell open, drag its wall while it rings, then hand it to six ringers who swing it full circle.

## Run locally

Open [public/strickle/index.html](../../public/strickle/index.html) in a browser. To use the gallery’s local server instead, run this from the repository root and visit [the foundry](http://127.0.0.1:8000/strickle/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

The bell needs WebGL 2. Everything else is in the folder, fonts included, so the page works offline. For a copy in a single file, run `node projects/strickle/build.mjs` and open `projects/strickle/out/strickle.html`.

## Edit the foundry

[public/strickle/](../../public/strickle/) is the complete editable source, in plain scripts with no packages to install. After an edit, run this from the repository root:

```sh
node projects/strickle/build.mjs --write
```

It gives each changed script a new `?v=` in `index.html`. The live site’s cache keeps scripts for hours, so without it visitors would get old and new ones mixed.

- `js/profile.js` describes the wall as twelve stations. `js/shapes.js` holds the nine starting shapes.
- `js/fem.js` works out how a shape can vibrate. `js/tuner.js` goes the other way, from a note to a shape. `js/voice.js` decides how loud each note is and how long it lasts.
- `js/audio.js` plays the result. `js/music.js` names the notes and writes out the change ringing.
- `js/chalk.js` is the drawing material, `js/art.js` the people, animals and gear, and `js/bellgl.js` the bell.
- `js/room.js`, `js/tower.js` and `js/field.js` are the three floors. `js/app.js` ties them together and handles undo and links.

## In this folder

The scripts here were run with Node 24.

- `shapes/` is where `js/shapes.js` comes from: a tracing of the published drawing, a fit to the measured notes, and the shapes drafted by hand. `node shapes/3-draft.mjs` checks that it still makes the same file.
- `tools/icon.mjs` draws the tab icon. `tools/figures.html` and `tools/bell.html` show the drawings on their own, for working on them.
- `test/` runs with `node --test`. It checks the solver against known formulas, the accuracy the page claims, and that no ringing method repeats a row. After `npm install --no-save playwright-core` it also tries the page in Google Chrome, both as a computer and as an iPhone.

## On an iPhone

In silent mode an iPhone mutes the sounds a page makes for itself, so the page asks to count as media, as a video does. Framed by another site it isn’t allowed to ask, and there a player looping silence does the same job. When you leave the page everything stops, and the ringers carry on from the same blow when you come back.

This was tested in WebKit on a Mac, but not yet on a real phone.

## Sources and licences

- John Taylor of Loughborough cast the church bell. Its cross-section and measured notes come from [Perrin, Charnley and DePont](https://www.hibberts.co.uk/wp-content/uploads/2022/01/perrin_charnley_depont_1982.pdf) (Journal of Sound and Vibration 90, 1983).
- [Boutillon and David](https://campaners.com/pdf/pdf332.pdf) on how bronze rings down, [Bill Hibbert](https://www.hibberts.co.uk/) on what the ear does with it, and [H. B. Walters, *Church Bells*](https://www.gutenberg.org/ebooks/46273) for the ringers’ rules at Tong.
- The fonts are Uncial Antiqua by Astigmatic and Texturina by Omnibus-Type, both under the SIL Open Font License. The full texts are in [licences/](licences/).
