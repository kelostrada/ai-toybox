# Pond Jam

[Play Pond Jam](https://api.kelostrada.pl/ai/pond-jam/) · [Watch Moonlit Hop](../../public/pond-jam/moonlit-hop.mp4)

The [published edition](../../public/pond-jam/) is ready to serve. Run the commands below from this directory.

## Edit and build

Edit the template, CSS and JavaScript in `src/`. Only Python 3 is needed to bundle them.

```sh
python3 build.py
python3 build.py --check
```

The build produces a self-contained `build/Pond-Jam.html` you can open offline and updates `../../public/pond-jam/index.html`. The latter includes the metadata, gallery and film links inside the template's `<!--web-->` blocks. The check compares that page byte for byte without writing files.

## Optional browser tools

Use Node.js 20 or later. These tools run locally and are independent of the published site.

```sh
npm ci
npx playwright-core install webkit chromium
npm test
```

The WebKit tests exercise audio routing on an emulated iPhone, including unavailable and blocked playback paths and the embedded player. They check the signal inside the browser. Speaker output needs a physical device.

The original movie source is in `film/`. After building the HTML, run `node film/render.cjs stills` to sample frames. The renderer uses Playwright's Chromium by default and accepts a local browser executable via `CHROME_PATH`. For a full local render, install FFmpeg with libx264 and run the following commands.

```sh
node film/render.cjs audio
node film/render.cjs
ffmpeg -i build/show.mp4 -c:v libx264 -preset fast -crf 20 -maxrate 3300k -bufsize 6600k \
  -pix_fmt yuv420p -c:a copy -metadata 'title=Pond Jam — Moonlit Hop' \
  -movflags +faststart build/moonlit-hop.mp4
```

All intermediate files stay in `build/`. The original published movie, cover and icon remain in `public/pond-jam/` at the repository root.
