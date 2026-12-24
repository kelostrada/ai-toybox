# Soft Copy

A loom you type on. Each letter is one throw of the shuttle, so whatever you write becomes patterned cloth. You can hang it up, play it like a music box, let moths eat it, darn it, or save a picture and have the loom read the words back out of the threads.

[Open it](https://api.kelostrada.pl/ai/soft-copy/), or serve `public/` as the main README describes. It is one page of plain JavaScript and WebGL 2, with nothing to install.

## Change it

Edit `src/`, then run this here:

```bash
python3 build.py
```

It joins the files, unminified, into `public/soft-copy/index.html`. From an unchanged source it rebuilds that page byte for byte.

| File | What it does |
| --- | --- |
| `page.html`, `page.css` | the words, the buttons and their look |
| `10-weave.js` | turns text into cloth and back, and writes the file for real looms |
| `15-reader.js` | reads a cloth from a picture |
| `20-gl.js`, `30-shaders.js`, `50-stage.js` | drawing, light and shadow |
| `40-cloth.js`, `60-loom.js` | the woven surface and the loom around it |
| `70-sound.js` | every sound, made on the spot |
| `80-weaver.js` | keeps the cloth in step with the text |
| `90-line.js` | the washing line, and how cloth hangs |
| `95-moths.js` | moths, holes and falling scraps |
| `97-picture.js` | the picture you can save |
| `99-main.js` | camera, buttons and the main loop |

The scripts end up in one block, in number order, so a name declared at the top of one file can't be declared again in another.

`python3 build.py --claude FILE` writes the single-file version for a claude.ai artifact.

`public/soft-copy/` also holds what isn't built: the Aleo typeface with its licence (`fonts/OFL.txt`), the tab icon, a redirect in `.htaccess`, and `cover.jpg` for link previews. The cover is a 1200 × 630 screenshot of the page with "this sentence is a blanket" typed in and the buttons hidden.

## Check it

```bash
node --test               # text to cloth and back, the loom file, and hectic typing
node tests/browser.mjs    # the whole page in a real browser; setup is at the top of the file
```

## Known gaps

- It hasn't been tried on a real phone. The page asks an iPhone to treat its sound as media, so silent mode shouldn't mute it, but that has only been checked in WebKit on a Mac. The price is that an iPhone will probably pause other apps' music until the page's sound is turned off.
- Short texts can be read from pictures down to about 800 px wide, long ones only at full size. A tilt of 1° is already too much.
- The loom file opens in PyWeaving but hasn't been tried in a weaver's own software. Its title loses its accents, and scripts other than Latin come out as question marks; the cloth itself keeps every letter.

## Sources

For the facts under "How it works": [Ada Lovelace's notes](https://www.cs.yale.edu/homes/tap/Files/ada-lovelace-notes.html), [name drafts](https://handwovenmagazine.com/name-drafts/), [Anni Albers](https://www.winsornewton.com/uk/articles/artists/anni-albers-preliminary-drawings/), [the WIF format](https://www.nationalarchives.gov.uk/PRONOM/fmt/2072), [clothes moths](https://njaes.rutgers.edu/fs1182/), [text](https://www.etymonline.com/word/text) and [textile](https://en.wiktionary.org/wiki/textile).
