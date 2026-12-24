# Sent as snow

[Open it](https://api.kelostrada.pl/ai/sent-as-snow/) and press **Read it**. The snow crystal on the page is a letter: every character changed the weather around it while it grew. The page finds the words again from nothing but the picture. You can write your own, save the crystal and send it to somebody.

The idea comes from the physicist Ukichiro Nakaya, who wrote in 1938 that a snow crystal is a letter sent from the sky, in a cipher of shape and pattern.

## Run it

Open [public/sent-as-snow/index.html](../../public/sent-as-snow/index.html) in a browser with WebGL 2. It works straight from disk, or through the gallery's local server described in the [main README](../../README.md). There is nothing to install or build.

## Edit it

[public/sent-as-snow/](../../public/sent-as-snow/) is the editable source.

- `core.js` turns words into weather, grows the crystal, and reads one back from pixels.
- `light.js` holds the five lamps and the WebGL program that lights the ice.
- `page.js` and `index.html` are the page itself.
- `letters.js`, `icon.png` and `preview.jpg` are made in the workshop below.

After an edit, run this from the repository root:

```sh
node projects/sent-as-snow/check.mjs --stamp
```

It does two things:

- **It makes sure old letters can still be read.** The same words must always grow the same crystal. If the growth, the letter code or the lamp colours in `core.js` and `light.js` change, crystals that people already sent become unreadable, and the check says so. The growth loop only adds, subtracts, multiplies and divides, because other maths can differ between browsers.
- **It renews the version numbers in `index.html`.** The live site is cached for hours, so each script and picture is requested by a number made from its contents. When uploading, send `index.html` last.

## The workshop

Open [workshop.html](workshop.html) in a browser to draw a crystal at any size, or to remake `letters.js`, `icon.png` and `preview.jpg`. The results look the same as the originals but are not identical byte for byte. Chrome and Firefox make a smaller `letters.js` than Safari.

The words of the thirteen built-in letters are deliberately not written down in this repository. The workshop gets them by reading the pictures.

## Known limits

- A crystal holds roughly 110 to 220 characters, depending on the words.
- All six arms have to be in the picture.
- Reading can fail. Of 50 test letters, 48 were read from a full-size picture and 35 after shrinking it to 700 pixels.
- Pasted tabs and other control characters cannot be read back.

## Credits

- The ice follows Janko Gravner and David Griffeath, [Modeling snow crystal growth II](https://mk.bcgsc.ca/snowflakes/paper/modeling-snow-crystal-growth-2.pdf). The code is written from scratch.
- The light imitates the coloured microscope lighting of Julius Rheinberg, 1896.
- The quotation is from Nakaya's *Snow*, at [Aozora Bunko](https://www.aozora.gr.jp/cards/001569/card52468.html).
- Brygada 1918 and Shippori Mincho load from Google Fonts, both under the SIL Open Font License. No font files are stored here.
