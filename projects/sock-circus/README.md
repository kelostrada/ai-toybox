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
