# Birds that do not exist

[Open the field guide](https://api.kelostrada.pl/ai/birds/) or visit the [White-tipped Afterthought on plate 412](https://api.kelostrada.pl/ai/birds/#plate-412). Its call sounds suspiciously like “I have been meaning to return your ladder.”

## Run locally

Open [public/birds/index.html](../../public/birds/index.html) in a browser. To use the gallery’s local server instead, run this from the repository root and visit [the guide](http://127.0.0.1:8000/birds/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Tap **Start the dawn chorus** on a volume or **Play the song** on a single plate. The browser generates the illustrations, maps and bird calls on demand. League Gothic and Libre Caslon Text load from Google Fonts when available. The guide also works offline with system fonts.

## Edit the guide

[public/birds/](../../public/birds/) contains the complete editable source. Edit those files and reload the page. There are no packages to install, assets to generate or build steps to run.

- `js/rng.js` seeds each bird from its plate number. Changing the generator can change the bird readers find at a bookmarked plate.
- `js/genome.js` defines anatomy and plumage. `js/draw.js` draws the bird and egg as SVG.
- `js/names.js` writes the names and field notes. `js/map.js` draws the Conjecture Isles and each bird’s range.
- `js/song.js` generates calls and measures their sonograms. `js/app.js` handles navigation, playback and animation.
- `index.html` loads the scripts in dependency order. `css/site.css` styles the guide and its night edition.
