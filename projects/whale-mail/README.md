# Whale Mail

Open `public/whale-mail/index.html` directly in a modern browser. All paths are relative. To serve a copy over HTTP, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` from the repository root and visit `http://127.0.0.1:8000/whale-mail/`. There is no build step or external runtime dependency.

Tap an animal to send the next picture. Pick a stamp on the counter to choose it yourself. A second letter to the crab adds a room to its house. Try stroking the grass along the edges, pushing a bubble past a pufferfish, or tapping the whale after a few deliveries. The moon rests the post office and the circular arrow clears the day's mail. Mute and language are the only saved preferences.

## Source

The editable code is served directly from `public/whale-mail/`. The order of the classic scripts in the page matters. The drawing helpers live in `ink.js`, the animals in `friends.js`, the scene layout in `lagoon.js`, responses in `extras.js`, touch and mail handling in `post.js`, and the procedural Web Audio voices in `chimes.js`. For new releases, change the URL version of each changed dependency. The Fredoka font is bundled with its OFL license. See [the art notes](art.md) for the illustration prompts.

## Quick check

Run `node projects/whale-mail/smoke.mjs` from the repository root. This checks the page scripts, selected drawing calls, finite coordinates, taps, round trips, swipes, mute and reset with a silent simulated host. It does not open a browser, render pixels or use a speaker.

For visual and hardware checks, rotate during a delivery, try both languages, then mute and resume after locking the phone. Check that the selected stamp reaches its recipient, that a curled swipe changes its path, and that resetting mid-flight removes the mail and picture pearls.
