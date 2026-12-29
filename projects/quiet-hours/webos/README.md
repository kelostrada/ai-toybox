# Quiet Hours on LG TV

The webOS edition packages [the same game](../../../public/quiet-hours) as the website, including the night, the day and all 24 neighbours. Once installed it plays offline. It needs a recent webOS TV with WebGL 2 and Web Audio. The target is a 16∶9 display with a 1920 × 1080 app surface.

## Install from a Mac

1. Have Node.js 20 or newer with npm on the Mac. Connect the Mac and TV to the same network.
2. On the TV, open [Developer Mode](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app). Leave **Dev Mode Status** on. For a first pairing, enable **Key Server**.
3. Double-click [install.command](install.command) in Finder, or run `./install.command` in this directory. Enter the TV’s IPv4 address. If LG’s CLI asks for the case-sensitive passphrase, type it in Terminal.
4. After installation, switch off **Key Server** and open **Quiet Hours** from LG Home. Leave **Dev Mode Status** enabled. LG removes developer apps when Developer Mode expires or is disabled.

The installer uses LG’s webOS CLI, downloading it through npm if needed. It reuses a working CLI pairing at the address you enter, or adds a separate TV profile. It installs only `pl.kelostrada.quiethours`. It does not start the app, change the default device or manage Developer Mode renewals.

If you already use a paired developer tool, install the `.ipk` in `build/` directly. The installer uses the existing package when available. Run the build again after changing the game.

## Play with the Magic Remote

- Point anywhere and press the wheel (**OK**). A snowball wakes a neighbour. Press again for their joke. Hold OK on a lit window to say good night.
- Roll the wheel over the house to move between three distances. At either closer distance, point near an edge to look around. **Back** returns to the whole house. At the whole house, webOS handles Back.
- Use the arrows and OK when the pointer is hidden. Go down past the bottom floor to reach the buttons. Up takes you back to the windows. The gift brings a surprise, the sun skips to morning and EN or PL switches languages.
- The top-right meter shows game frames per second and the current render height. Press **Blue** or **0** on the remote, or **F** on a keyboard, to hide or show it.
- Press **9** to time 15 seconds of normal play. The result shows average FPS, the render height or range, the 95th percentile interval between callbacks, and the count of gaps over 25 ms between animation timestamps. A p95 of 17 ms means that 95% of the intervals took 17 ms or less. Press **9** again to dismiss the result or cancel a measurement. Leaving the app cancels it too.

On the 1080p TV surface the house starts at 1920 × 1080. Sustained slow frames can lower it to 1760 × 990 and then 1600 × 900. Zooming and loading art are excluded from that decision. The closest view requests the detailed room artwork at every quality level. Captions, controls and pointer coordinates stay at full resolution.

Animation follows the browser's refresh timestamp. Audio and input use the current time. The renderer keeps the sky, rooms and facade in GPU memory and relights changed rectangles. It checks poses every frame. In the wide view the star, sun and sails move between sky updates. A single active room can refresh its canvas effects up to 30 times a second at 60 Hz. More rooms share the available updates. A camera move or a newly loaded sheet refreshes the whole picture.

The TV requests an 85 ms audio buffer and schedules the music 750 ms ahead. It uses a short, damped echo for the courtyard. Live taps still play as soon as the device allows. When checking sound under load, listen to the TV itself as well as checking the scheduler counters. A successful scheduling test cannot detect a crackle at the speakers.

## Build and check

From this directory, with Node.js 20+ and the [webOS CLI](https://webostv.developer.lge.com/develop/tools/cli-dev-guide) on your path, run `node build.mjs`. Alternatively, npm can run the CLI without a global install. macOS uses the built-in `sips` utility for the launcher icons. Other systems need ImageMagick 7.

```sh
npm exec --yes --package=@webos-tools/cli@3.2.6 -- node build.mjs
npm install --no-save --no-package-lock playwright-core@1.66.1
node test.mjs
```

The test extracts the IPK with `ar` and `tar`, opens it in installed Google Chrome with networking disabled, and simulates remote input at 1080p and 720p. Set `QH_SHOTS` to an existing directory to save screenshots. Check the pointer, long press, scrolling, sound, Back and returning from Home on a real TV as well.

### Compare packaged builds

Run [bench.mjs](bench.mjs) with one or more local IPKs. Without arguments it uses the current build. It starts the game and audio engine with 23 rooms awake, waits for warmup, and locks the render size at 1920 × 1080. Set `QH_HEIGHT` to 720, 810, 900, 990 or 1080 to compare builds at a specific size. Output includes resolution, active room count, elapsed time, frame intervals, draw duration, frames over 25 ms and audio scheduling counters. A GPU readback at each end includes outstanding work in the elapsed time.

```sh
QH_HEIGHT=720 QH_RATE=70 QH_SECONDS=15 node bench.mjs build/*_1.0.2_all.ipk build/*_1.0.3_all.ipk
QH_GPU=swiftshader QH_SERIAL=1 node bench.mjs
QH_SCENE=concert QH_SECONDS=9 node bench.mjs
QH_VSYNC=1 QH_HEIGHT=900 node bench.mjs
QH_SDR=1 node test.mjs
```

By default the benchmark measures uncapped throughput. `QH_RATE` slows the Chrome renderer's main thread. `QH_GPU=swiftshader` exercises a software GPU. `QH_SERIAL=1` forces every frame to complete before continuing, including the cost of reading a pixel. `QH_VSYNC=1` leaves browser pacing enabled. `QH_SCENE` accepts `house`, `concert`, `zoom` or `day`. The concert starts with all 24 rooms active and then follows the normal game clock. `QH_SDR=1` in the smoke test exercises the TV path without floating-point render targets.

These are comparative Chrome tests. For a hardware check, use the on-screen FPS meter on the LG with the same scene and resolution. A 60 Hz display has 16.67 ms per frame. Check slow frames as well as the average and listen for audible gaps.

### Measure a running game on the TV

Press **9** for a 15-second sample. For a more detailed report, open the game, enter the scene you want to test, and leave the following command running in a terminal.

```sh
ares-inspect -d YOUR_TV pl.kelostrada.quiethours
```

In another terminal, pass the local inspector URL it prints to the sampler. Use Node 22 or newer and quote the URL. The optional second argument is the sample length in seconds.

```sh
node sample-lg.mjs "LOCAL_INSPECTOR_URL" 30
```

The sampler observes the current scene without changing it. It reports game frames divided by elapsed time, render heights, gaps between callbacks, and changes in audio scheduling counters. The animation timestamps come from the browser's refresh clock. Gaps over 25 ms suggest a missed refresh on a 60 Hz TV. `animationStepErrorMs` measures how far each animation step differs from the time between refreshes. `clockRoomEffectHz` counts repaints of the clock room's canvas effect. Use it with that room awake and visible. Measuring the physical display or sound output requires separate equipment.

For repeatable comparisons, let artwork finish loading, use the same zoom and number of open windows, and keep the music playing. Note whether other TV apps are running. Measure a return from zoom or the start of the concert separately from steady play. Press **Ctrl+C** in the first terminal to disconnect when finished.

The builder stages only the game, its art, licensed fonts and TV controls. It packages each WebP sheet as a separate local script so WebGL can use it from an opaque file origin. It bundles the original audio worker and its imports into a Blob. All TV changes happen in the package. The website remains independent.
