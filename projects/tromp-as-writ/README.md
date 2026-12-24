# Tromp as writ

A loom that weaves whatever you type. [Open it](https://api.kelostrada.pl/ai/tromp-as-writ/).

Each letter picks one of the loom's four shafts, the way weavers make a name draft. The cloth is then woven in the order the threads were written, so every letter crosses every other letter. You can save a picture, or a chart and a WIF file for a real loom.

## Run it

The finished page is [`public/tromp-as-writ/index.html`](../../public/tromp-as-writ/index.html): one file that also works offline. Open it in any browser with WebGL 2.

## Change it

You need [Node](https://nodejs.org/) (made with version 24) and no packages. From this folder:

```sh
node build.mjs        # joins src/ into index.html here, and says whether it differs from the published copy
node tools/test.mjs   # checks the weaving rules and the exported WIF files
```

Git ignores the `index.html` made here. When you are happy with it, update the published copy with `node build.mjs ../../public/tromp-as-writ/index.html`. That does not deploy it.

## What is where

The scripts in `src/` share one scope and are joined in the order listed in `build.mjs`.

| Files | What they do |
| --- | --- |
| `draft.js` | Turns a sentence into a weaving draft. All the pattern rules are here. |
| `weave.js`, `gl.js`, `stage.js` | Draw the yarn and everything else in WebGL. |
| `loom.js`, `hang.js`, `notation.js` | The three views: Loom, Cloth and Draft. |
| `wif.js`, `takeaway.js` | The files you can save: WIF, chart, picture and zip. |
| `sound.js` | The sound of the loom, made without recordings. |
| `paper.js`, `explain.js` | The paper background, and the staff in the explanation. |
| `app.js` | Controls, clock and startup. |
| `head.html`, `body.html`, `style.css`, `fonts/` | The page around it. |

## Known issue

A text of five threads or fewer that only uses two neighbouring shafts, such as "babe" at one thread to a letter, gets no tie-down threads. The dyed yarn then lies loose across the whole cloth, so that pattern can't be woven. The automatic number of threads never causes this.

## Fonts

Jacquard 24, Jacquard 12 and IM FELL English come from [Google Fonts](https://github.com/google/fonts/tree/main/ofl) and are cut down to Latin letters by `tools/subset-fonts.sh`. All are under the SIL Open Font License 1.1, kept in [`FONT-LICENSE.txt`](../../public/tromp-as-writ/FONT-LICENSE.txt). "IM FELL English" is a reserved name, so rename the two cut-down files if you ever pass them on as fonts of their own.
