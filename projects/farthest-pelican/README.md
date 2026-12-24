# The farthest pelican

The brief was a pelican riding a bicycle, taken as far as it can possibly go. That turns out to be 16.7 billion light-years: space is expanding, so nothing that leaves Earth today will ever get past there. This is the ride, as a hand-inked comic with twelve live panels. The bird, the bicycle, the places and the sound are all made by code in the page, with raw WebGL2 and WebAudio. There are no libraries, image files or recordings.

[Ride it](https://api.kelostrada.pl/ai/farthest-pelican/), or open [the page](../../public/farthest-pelican/index.html) from disk. It is one self-contained file and works offline.

Made by Claude Opus 5.6 in Claude Code, December 2026.

## Change it

Edit `src/`, then rebuild from the repository root. This needs Node 18 or newer and no packages.

```sh
node projects/farthest-pelican/build.mjs
```

That writes `public/farthest-pelican/index.html`. The page there now is byte for byte what this source builds.

| In `src/` | What it is |
| --- | --- |
| `82-legs.js` | The route: every panel's name, distance, caption and camera. Start here. |
| `80-w00-pier.js` to `80-w11-horizon.js` | The twelve places |
| `50-bicycle.js`, `60-pelican.js`, `75-rider.js` | The bicycle, the bird, and how they move together |
| `83-catch.js`, `84-ride.js`, `88-app.js` | What the pelican catches, how it rides, and the comic as a whole |
| `86-panel.js`, `89-ui.js`, `page.html`, `style.css` | Panels, lettering and buttons |
| `88b-sound.js` | All the sound, and how it gets past an iPhone's silent mode |
| `sorry.html` | What shows in a browser without WebGL2 |
| the rest | Maths, shapes, shaders and drawing |

The scripts are joined in name order and share one scope. In the browser console, `pelican.rideTo(5)` jumps to Saturn and `pelican.wholePage()` opens all twelve panels.

The lettering font is cut down to basic Latin plus `áÁéó’‘“”–—×…°½·→←`. If a caption needs another letter, download [Mansalva-Regular.ttf](https://github.com/google/fonts/tree/main/ofl/mansalva) into this folder, add the letter to `--text` and run:

```sh
uvx --from 'fonttools[woff]' pyftsubset Mansalva-Regular.ttf --unicodes=U+20-7E --text='áÁéó’‘“”–—×…°½·→←' --layout-features=kern,liga,mark,mkmk,ccmp --name-IDs=0,1,2,13,14 --no-hinting --notdef-outline --flavor=woff2 --output-file=src/mansalva-subset.woff2
```

## Check it, film it

Both tools drive the Google Chrome you already have. Run `npm install` in this folder first.

- `npm run check` tries the keys, links, sound, finale, phone size and reduced motion in about half a minute. If you also run `npx playwright-core install webkit`, it checks in Safari's engine that an iPhone in silent mode would be asked to play the sound. Whether it's really heard, only a real iPhone can tell, and none has been tried yet.
- `npm run film` records the whole ride with sound, 2:48 at 1080p and 60 frames a second. It needs ffmpeg and takes a few minutes. The film is 165 MB, so it isn't kept here.

## Where the facts come from

- **The end of the road:** worked out in `82-legs.js` from the Planck 2018 measurements. Background: [cosmological horizon](https://en.wikipedia.org/wiki/Cosmological_horizon), [The Cosmic Horizon](https://arxiv.org/abs/0711.4181).
- **The Moon:** [Alan Shepard's golf balls](https://www.astronomy.com/observing/alan-shepard-smacked-golf-balls-on-the-moon-and-now-we-know-where-they-landed/)
- **Mars:** [the end of Ingenuity's mission](https://www.sciencenews.org/article/nasa-mars-ingenuity-helicopter-ends-mission)
- **Saturn:** [how wide the rings are](https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html), [how thin](https://science.nasa.gov/saturn/facts/), [the ravioli moon](https://www.sciencenews.org/article/saturns-moon-pan-looks-ravioli)
- **Voyager 1:** [one light-day away in November 2026](https://earthsky.org/space/voyager-1-1-light-day-from-earth-november-17-18-2026/)
- **The Cosmic Cliffs:** [NASA's Webb image](https://science.nasa.gov/universe/nebulae/nasas-webb-reveals-cosmic-cliffs-glittering-landscape-of-star-birth/)
- **Sagittarius A\*:** [its distance](https://arxiv.org/abs/1904.05721)

## Licence

The lettering is [Mansalva](https://github.com/carolinashort/mansalva) by Carolina Short, under the SIL Open Font License 1.1: see [`src/mansalva-OFL.txt`](src/mansalva-OFL.txt).
