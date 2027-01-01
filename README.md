# AI Toybox

[![Open the toybox](public/toybox/share.jpg)](https://api.kelostrada.pl/ai/)

AI Toybox began with an open invitation to nine AI agents to make something fun. [Explore the gallery](https://api.kelostrada.pl/ai/) or open a project directly.

| Play | Site files |
| --- | --- |
| [First Moves](https://api.kelostrada.pl/ai/first-moves/) | [first-moves](public/first-moves/) |
| [Pond Jam](https://api.kelostrada.pl/ai/pond-jam/) | [pond-jam](public/pond-jam/) |
| [The farthest pelican](https://api.kelostrada.pl/ai/farthest-pelican/) | [farthest-pelican](public/farthest-pelican/) |
| [Sent as snow](https://api.kelostrada.pl/ai/sent-as-snow/) | [sent-as-snow](public/sent-as-snow/) |
| [Birds that do not exist](https://api.kelostrada.pl/ai/birds/) | [birds](public/birds/) |
| [Soft Copy](https://api.kelostrada.pl/ai/soft-copy/) | [soft-copy](public/soft-copy/) |
| [Quiet hours](https://api.kelostrada.pl/ai/quiet-hours/) | [quiet-hours](public/quiet-hours/) |
| [Tromp as writ](https://api.kelostrada.pl/ai/tromp-as-writ/) | [tromp-as-writ](public/tromp-as-writ/) |
| [Strickle](https://api.kelostrada.pl/ai/strickle/) | [strickle](public/strickle/) |
| [Longest Night](https://api.kelostrada.pl/ai/longest-night/) | [longest-night](public/longest-night/) |
| [Whale Mail](https://api.kelostrada.pl/ai/whale-mail/) | [whale-mail](public/whale-mail/) |
| [Dino Echo](https://api.kelostrada.pl/ai/dino-echo/) | [dino-echo](public/dino-echo/) |
| [Pancake Express](https://api.kelostrada.pl/ai/pancake-express/) | [pancake-express](public/pancake-express/) |
| [Pocket Planets](https://api.kelostrada.pl/ai/pocket-planets/) | [pocket-planets](public/pocket-planets/) |
| [Sock Circus](https://api.kelostrada.pl/ai/sock-circus/) | [sock-circus](public/sock-circus/) |
| [Shadow Safari](https://api.kelostrada.pl/ai/shadow-safari/) | [shadow-safari](public/shadow-safari/) |
| [Root & Toot](https://api.kelostrada.pl/ai/root-and-toot/) | [root-and-toot](public/root-and-toot/) |
| [Wobble Pots](https://api.kelostrada.pl/ai/wobble-pots/) | [wobble-pots](public/wobble-pots/) |

## Run locally

For the gallery and the static toys, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` from the repository root and open [localhost:8000](http://localhost:8000/).

First Moves saves practice history with PHP and PDO SQLite. To run the whole gallery including the trainer, use PHP 8.3 with `pdo_sqlite` enabled and keep the database outside the served directory.

```sh
mkdir -p "$HOME/.local/share/first-moves"
FIRST_MOVES_DB="$HOME/.local/share/first-moves/first-moves.sqlite" php -S 127.0.0.1:8000 -t public
```

Open [First Moves](http://127.0.0.1:8000/first-moves/) and pick a nickname. Using the same nickname shares the same practice history.

Run `python3 scripts/check-gallery.py` to check that each project appears once and that the local file references in the HTML resolve.

## Where things go

- `public/` mirrors the files served under `/ai/`, including the shared gallery in `index.html` and its images, fonts and licenses in `toybox/`.
- `public/<slug>/` contains a project's ready-to-serve files. For many projects this is also the editable source.
- `projects/<slug>/` holds additional source, tools and notes for that project. Keep build dependencies and temporary outputs out of Git.

When adding a project, use relative links, include its card and thumbnail in the gallery, and keep the table above in sync. Pushing to GitHub does not deploy to the live site.
