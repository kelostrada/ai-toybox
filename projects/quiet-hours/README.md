# Quiet hours

[Open the house](https://api.kelostrada.pl/ai/quiet-hours/). It is the longest night of the year and you forgot your keys. Throw snowballs at the windows of a sleeping apartment house: everyone you wake joins in, in time and in tune with everybody else, until all twenty-four are up and somebody comes down to open the door.

It is a toy for small children, so everything answers when it is touched. Tap a window to wake whoever lives there, and tap again for the joke that only they can tell. Tap the moon, the snowman, the bench, the sled, the tree, the drainpipe and the front door. Tap whatever falls out of the presents, and one of the two girls in the street comes to eat it, hug it, drum on it or ride on it. Keep a finger on a window to say good night.

Then it is seven in the morning, and quiet hours are over. Mr. Osgood, who has been waiting for this all night, marches along the street with the biggest drum in the world until everybody is up. After that the house is calm. The neighbours sit in their rooms, and what they do there goes wrong when you tap the window. Now and then somebody puts on a coat, leaves by the front door and goes for a walk. Meanwhile the room is empty and the window is open, so throw some snowballs in. After the third one they come running back, shout at you, and throw all of it out again.

In the street there is an ice-cream van, a snow plough, a penguin in goal, a family of ducks who take their time, and the tram, which brings people back from town. When you have had enough, everybody walks home and it is night again. If you can't wait for the morning, press the sun: it is there while the house is asleep.

There are three distances: the whole house, closer, and very close. The magnifying glass, the wheel, a pinch or <kbd>Z</kbd> goes from one to the next. Once you are closer, move the mouse to the edge, pull the picture along with a finger or use the arrow keys to see what is next door. <kbd>Esc</kbd> goes back to the whole house, <kbd>S</kbd> brings a surprise and <kbd>M</kbd> turns the sound off. The house speaks English and Polish. It picks the browser's language, and `?lang=pl` or `?lang=en` picks for you.

## Play on LG TV

The [webOS edition](webos/) runs offline and supports the Magic Remote’s pointer, wheel and arrow keys.

## Run locally

There is nothing to build, but the pictures only load from a web server. From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

and visit [localhost:8000/quiet-hours/](http://localhost:8000/quiet-hours/).

## Edit the house

[public/quiet-hours/](../../public/quiet-hours/) holds the page, its scripts and the finished pictures. The scripts are plain JavaScript and are their own source, except `flats.js` and `art-index.js`, which [art/](art/) writes. They share `window.QH`, and `index.html` loads them in the order they need.

| Files in `js/` | What they do |
| --- | --- |
| `score.js` | The music: harmony, the tune, and what each of the 24 residents plays. Plain arithmetic, no sound. |
| `synth.js`, `fx.js`, `fx2.js`, `kitchen.js` | Every instrument and every noise, worked out from scratch: the instruments, the night and the day. `kitchen.js` runs the others in a worker. |
| `engine.js` | Hands the sounds to the loudspeaker on time, and muffles them behind closed windows. |
| `reader.js` | Tells a picture what its resident has just played and what comes next. |
| `cast.js` | Every name and caption, in both languages. |
| `plan.js` | Where everything stands, for a wide and a tall window. |
| `gl.js`, `art.js`, `art-index.js` | The WebGL 2 renderer, and which picture is where on which sheet. |
| `flats.js`, `windows.js` | Which pose every resident is in, and one window with its curtain. |
| `silly.js` | What a scene behind a window is played with: how people jump, wobble and wear a pancake on their nose. |
| `stage.js`, `sky.js`, `bits.js`, `puppet.js` | The camera, the light and the order things are painted in; the sky and the snow; small things drawn by hand. |
| `street.js`, `props.js`, `treats.js`, `visitors.js`, `play.js` | The two girls, everything that can be touched, what they do with the toys, and who comes by. |
| `morning.js` | What everybody does by day when their window is touched, and how it goes wrong. |
| `walkers.js` | The neighbours in their coats: who goes out, what they do when they are touched, and what they say about snow in their room. |
| `osgood.js`, `daystreet.js` | The caretaker with his drum and his broom, and what else comes along the street. |
| `day.js` | The course of the day, from the cockerel to the evening. |
| `main.js` | Fingers, captions and the course of the night. Start here. |

A few ideas hold it together:

- **The music is a function of the clock.** A bar lasts four seconds, and the time of day says which bar it is. Two people who open the page at the same moment hear the same bar. Chance comes from a hash of the bar number, so it is the same chance for everybody.
- **The pictures never guess.** Sound and picture read the same list of events, so a hammer lands when its note does.
- **The house was photographed once in daylight, and once more for every lamp.** The night is the first picture in blue plus all the others, each as bright as its lamp happens to be. That is how an amber window warms the snow on the sill next door.
- **A joke comes from what somebody is doing just then.** Nobody shrinks, vanishes or changes places. Nothing happens in a room until somebody touches the window, and whoever goes out or comes home uses the door.
- **Every flat is a miniature stage.** One picture shows it at rest, and small patches laid over it show every other pose. [art/README.md](art/README.md) tells how they are made.

In the browser console, `QH.debug.ring()` wakes the whole house and `QH.debug.gag('piano')` tells one of the jokes. `QH.debug.morning()` makes it morning. Once everybody is up, `QH.debug.scene('piano')` shows what somebody does by day, `QH.debug.add.walkers.send('piano')` sends them for a walk and `QH.debug.visitors.run('van')` calls the ice-cream van. `?awake=all` starts with everybody up except Milo in his blanket tent, on the right of the second floor. Wake him, and the end of the night begins.

After any change to the published files, run `node projects/quiet-hours/tools/stamp.mjs`. Caches keep scripts and pictures for hours, so `index.html` asks for them by an address that changes with their contents.

## In this folder

Made with Node 20 or newer. The first three need no packages.

```sh
node --test projects/quiet-hours/test/score.mjs   # everybody has a part, the same bar is the same music, hardly anything clashes
node --test projects/quiet-hours/test/sound.mjs   # every sound comes out audible and finite, just as the scenes ask for it, and the singers are in tune
node projects/quiet-hours/tools/balance.mjs       # how loud each flat is on its own
```

The others open the page in Google Chrome. Install the driver once with `npm install --no-save playwright-core`, in this folder.

```sh
node projects/quiet-hours/test/browser.mjs        # plays with it; add --jokes, --day, --play 3 or --night for more
node projects/quiet-hours/test/pacing.mjs         # idle, playing and hidden on 60 and 120 Hz screens
node --test projects/quiet-hours/test/engine.mjs  # audio scheduling, sleep and resume, clock interruptions
node projects/quiet-hours/tools/card.mjs          # the sharing picture
```

`QH_BROWSER=webkit` runs the browser test in Safari's engine, after `npx playwright-core install webkit`. `QH_URL=<address>` runs it against a page on the web.

[art/](art/) is the workshop: the puppets, the rooms and the house as Python for Blender, and the scripts that turn the renders into the sheets in `public/quiet-hours/art/`.

## Known gaps

- It needs WebGL 2, and says so if there is none.
- It has been tried in Chrome and in Safari's engine, but not in Firefox.

## Sources and licences

There are no recordings, pictures or libraries from anybody else in here. The two typefaces are subsets of [Sofia Sans Condensed](https://github.com/lettersoup/Sofia-Sans) by the Sofia Sans Project Authors and [Sorts Mill Goudy](https://fonts.google.com/specimen/Sorts+Mill+Goudy) by Barry Schwartz, both under the [SIL Open Font License](../../public/quiet-hours/fonts/OFL.txt).
