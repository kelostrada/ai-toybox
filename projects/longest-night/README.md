# Longest Night

[Keep the night](https://api.kelostrada.pl/ai/longest-night/). It is 22 December. The light has already turned; the dark has not heard yet. Plant lights in the snow, wait for them to grow into a garden, and let nearby plants name a patch of sky.

Tap or click the snow to plant. Tap the sky to leave a wish. Drag the moon, scroll to change the wind, hold to breathe, and press <kbd>M</kbd> for sound. A fox walks through when it feels like company. When you are ready, let morning come.

## Run locally

The published files are the source. Open [public/longest-night/index.html](../../public/longest-night/index.html) from the folder, or from the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

and visit [localhost:8000/longest-night/](http://localhost:8000/longest-night/).

## Edit the garden

[public/longest-night/](../../public/longest-night/) holds the page, its fonts and the trailing-slash redirect. There is nothing to build.

- The canvas paints the sky, hills, snow, plants, fox and owl.
- Plants are three small species: a branching tree, a frost fern and a lantern stem.
- When three grown plants stand close enough, the sky writes a name and a one-line myth.
- Sound is generated in the page: wind, a low drone, plant notes and a quiet owl. On iPhone the first tap unlocks audio, including the silent-switch playback route where the browser allows it.

## Sources and licences

The lettering is [Fraunces](https://github.com/undercasetype/Fraunces) by the Fraunces Project Authors and [Outfit](https://github.com/Outfitio/Outfit-Fonts) by the Outfit Project Authors, both under the SIL Open Font License 1.1. See [`FONT-LICENSE.txt`](../../public/longest-night/FONT-LICENSE.txt).
