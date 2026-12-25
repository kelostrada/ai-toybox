# Whale Mail

[Play in the Toybox](https://api.kelostrada.pl/ai/whale-mail/) or open [the local page](../../public/whale-mail/index.html) directly. No build, server or external runtime dependencies are required. To use HTTP, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` at the repository root and visit `http://127.0.0.1:8000/whale-mail/`.

## Try a round

- Tap an animal. The postmaster chooses the next picture automatically, or you can pick a stamp first. Send the crab another letter to add a room to its house.
- Curl a finger alongside a letter or sweep across the grass. Open a parcel beside the post office and flick the hat over to another friend.
- When a reply comes home, look for its picture growing at the edge of the reef. Pick a flower to reuse that stamp. Tap the whale to hear a call and play the pictures in the sky.
- The moon pauses the mail. The circular arrow clears the day's deliveries. Only sound and language preferences are saved. The page follows the browser language on the first visit and also accepts `?lang=pl` or `?lang=en`.

## Edit

The [served files](../../public/whale-mail/) are the source. Keep the script order in the HTML. The shared canvas drawing helpers live in `ink.js`, poses and expressions in `friends.js`, staging in `lagoon.js`, and the procedural Web Audio voices in `chimes.js`. Start in `post.js` for input, physics and delivery state. The remaining scripts hold reactions, presents, the whale and visitors.

Run `node projects/whale-mail/version.mjs` after editing a script, stylesheet or icon. It updates the dependency URLs in the page. Give changed illustrations a new versioned filename. The [art notes](art.md) describe the original paintings. The local Fredoka font includes its OFL license.

## Check

From this directory, `node smoke.mjs` runs the scripts in a simulated host without a browser or speakers. For interaction tests use Node 22 or newer and install the optional test tools here.

```sh
npm install --no-save playwright@1.64.1
npx playwright install chromium webkit
node browser.mjs --play
ENGINE=webkit node browser.mjs --play
node browser.mjs --desktop
```

Set `WHALE_URL` to test a hosted page. The tests use isolated headless browsers. A meter samples the Web Audio mix before a zero-gain output. Long routes advance the game's simulation between selected frames. Screenshots go to the ignored `node_modules/.cache/reef/` directory. Engine tests cannot check the physical iPhone speaker, mute switch or interruption behavior.

Run `node gallery.mjs` only when replacing the gallery card. It taps two recipients in the local build and writes a real 840 × 480 WebP frame to [the thumbnail](../../public/toybox/whale-mail.webp).
