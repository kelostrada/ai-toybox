# First Moves

[Play in the AI Toybox](https://api.kelostrada.pl/ai/first-moves/) · [Open the puzzle map](https://api.kelostrada.pl/ai/first-moves/?mode=puzzles)

Start with the London System as White. **Train → Plan** lets you change your repertoire. The app remembers your plan and mode for each name on this device. Tap a piece and a marked square, drag the piece, or use the arrow keys and Enter. To castle, move the king two squares toward its rook.

- **White** offers the London System (36 lessons) and Italian Game (10). The London lessons start with 1.d4 and 2.Bf4. The Italian lessons assume 1.e4 e5 2.Nf3 Nc6.
- **Black** offers 17 lessons built around pawns on c6 and d5. Start with the Caro-Kann against 1.e4 and a Slav setup against 1.d4. The other lessons include 1.c4, 1.Nf3 and 1.g3. Some positions call for an exchange or a counterattack.
- **Mix** keeps the original 22 openings and 27 continuations, with free discovery, random sides and an optional color preference.

The three plans share nine existing lessons with Mix and add 54 for a total of 103 distinct lines. The shared lessons retain their IDs and scores. The London plan starts with six different replies to 1.d4 d5 2.Bf4 and a longer version of the first lesson. Regular practice varies the first two Black moves across recent rounds. The other plans start with two lessons each. One clean recall or two guided finishes on a lesson in practice add another reply. You can also tap any variation in the plan to learn it immediately. **Progress** shows each plan’s results and lets you practice a specific variation. When the coach changes a move, the board highlights the decision and compares the two moves. The same position in a plan always calls for the same response, even if the move order changes.

In the London plan, **What did Black play?** lets you choose any of 12 second moves. Start [after 2…Nc6](https://api.kelostrada.pl/ai/first-moves/?london=Nc6) to practice five different replies to 3.e3. **More after Nc6** returns to the same position for a new continuation. **Recall** starts from move one. The link accepts the standard English notation for a button, such as `?london=Bg4`.

**Board sounds** are on by default. In your player menu, use **Test** to play the check sound or uncheck **Board sounds** to mute this device. On supported iPhones and iPads, moves use the media channel, which can pause audio in other apps. Muting or leaving the app releases the session. The board plays a wooden tap for a move, a double knock for a capture and a brighter cue for check or mate, including a checking capture. Only moves played on a visible board make a sound. That includes the coach and forward steps in puzzle solutions. A coach move before the first interaction can be silent while the browser waits for a gesture.

Choose **English** or **Polski** on the welcome screen or in the player menu. First Moves starts in Polish when the browser language is Polish and in English otherwise. Your choice is saved on this device for all players. You can change languages during a lesson without losing a selection, hint, move history or score. Polish notation uses K, H, W, G and S for king, queen, rook, bishop and knight. The engine, opening IDs and saved attempts keep the same format in both languages.

The [Polish terminology guide](NAZEWNICTWO.md) lists all 49 mixed lessons, distinguishes opening names from teaching descriptions and identifies the last position in each lesson matched to the Lichess opening database.

- **Discover** in Mix lets you choose any supported start, including Black’s reply to the coach. Experimenting before the opening appears never costs points. Once a line is named, each move comes with a short strategic cue.
- **Learn** shows the next move and explains it. Switch to Recall to replay the same line and side from memory.
- **Recall** tells you which opening to play. In a plan the coach can surprise you with a different reply. A mistake flashes red and the piece returns. A hint shows both squares. Use the book button to review moves.
- **One move** jumps to a position where you previously made a mistake. Play the missing move in the original color. You can retry or ask for a hint. After you solve it, compare your most frequent wrong move with the correct move and its explanation. Replay the position, move on to another, or open the book to practice the full line.
- **Progress** suggests a line, shows first-try accuracy for each side, and lets you open any line for details. In the player menu you can enable automatic advancement after six seconds. In Mix you can also fix your color.

## Puzzle trail

**Puzzles** has 36 levels in six chapters. Use the map or the level list to start anywhere. Complete four distinct positions per level for levels 1–11 and six for the rest. Revisit a completed level to keep practicing with no daily cap. The first 11 levels teach piece movement, check, castling, promotion and en passant on 132 original positions. The other 25 each have 240 positions from the [Lichess puzzle database](https://database.lichess.org/#puzzles) under CC0, balanced by color and split into four difficulty bands. The harder bands enter after three, six and nine clean solves on that level. Unseen positions take priority until the pack is exhausted.

The opponent plays the introductory move in real-game puzzles. Tap **Lesson** for the idea and **Hint** to highlight the piece, then again to see the move. The two stages count as one hint per decision. Finish to replay the solution, including alternate mating moves. A clean solve awards 10 XP, a solve with mistakes or hints awards 5 XP. A hint or miss adds the position to the review queue, which holds up to 80 positions. Solve it cleanly to remove it. Puzzle progress, streaks and mistakes are independent of opening accuracy, Elo and One move.

Use **Levels → Endless mix** to practice without returning to the map. This starts with four tactical themes and adds another after each six clean tactical solves. Studying a harder topic directly also adds it to the mix. Topics with more misses and hints get extra weight. The map resumes at the most recently played level, or advances when the level is complete. During playback, arrows trace the actual moves, checks, forks and lines of attack on the board.

The API reads the same [level packs](../../public/first-moves/puzzles/) as the client. Each entry contains the initial FEN, optional introductory move, alternating solution moves in UCI, puzzle difficulty and a pair of legal and accepted move lists for each decision. Keep level numbers, puzzle IDs and solution paths stable. Deploy these packs before the API, bundle, stylesheet and finally the HTML. Existing profiles acquire their puzzle summary on the first attempt.

The checked-in packs are ready to use. To reproduce them with [puzzles.py](puzzles.py), use the December 2026 Lichess `lichess_db_puzzle.csv.zst` snapshot (SHA-256 `5ca83388981ff2f480ebc2e18f532bef820ec89312ec0583cd5c19a9d52ef12a`). The monthly download changes. Keep the source archive outside the checkout.

```sh
zstd -dc /path/to/lichess_db_puzzle.csv.zst | .venv/bin/python puzzles.py
npm run test:puzzles
```

The compiler uses python-chess. The independent chess.js check verifies all 6,132 positions, 16,187 decisions, legal move sets and alternative solutions. [Puzzle browser tests](test/puzzles.mjs) cover the map, navigation, retries, promotion choices, alternate mates and solution playback. With `FM_PUBLIC=1` this test loads the deployed app and redirects all API calls to the loopback test server.

When launched from the home screen, the app keeps the board and navigation in place. Progress, dialogs and explanations scroll inside their own areas if they run out of room. The sign-in form can also scroll on small screens. Normal browser tabs keep their usual page scrolling.

## Run locally

The [served directory](../../public/first-moves/) needs no build or Node runtime. It uses the gallery’s shared DM Sans font. For local practice use PHP 8.3 with PDO SQLite, and put the database outside the document root. From the repository root run

```sh
mkdir -p "$HOME/.local/share/first-moves"
FIRST_MOVES_DB="$HOME/.local/share/first-moves/practice.sqlite" php -S 127.0.0.1:8000 -t public
```

Open [First Moves on localhost](http://127.0.0.1:8000/first-moves/). A static server can display the board but cannot acknowledge saves.

## Practice and scoring

Mixed practice starts with the Italian Game, Four Knights Game, London System, Queen’s Gambit Declined and French Defense. Roughly one in ten suggestions previews another short opening. Two clean finishes on each of four distinct starters add the next opening. From then on, each additional starting line with two clean finishes brings in one more. Both colors count. You can always choose a different start in Discover or pick any opening directly from Progress.

In Mix, every three- or four-move opening has a longer lesson. Each of the five starters also has a different coach reply for each color. Open an opening in Progress and look under **Play further** to see all its variations. Each lesson teaches one practical plan. Several moves may be sound in a given position.

- **Go deeper** becomes available after two clean finishes with the same color and recent strength of at least 0.70. Start from the initial position. A gold marker on the move meter separates familiar moves from new ones.
- **New reply** brings variations into practice once the continuation has a clean finish and strength of at least 0.60 for that color. The coach compares the changed move with the one in the original lesson. The Sicilian also lets Black learn the Dragon and Najdorf by name.
- Familiar moves count toward first-try accuracy and practice Elo at their original difficulty. Only the new decisions affect the continuation’s strength. Each variation has its own record. If recall slips, practice shifts back to the shorter lesson.

Each line has separate White and Black records. An illegal drop returns the piece immediately. It never uses a first try, reveals a move, or affects a clean finish. Only the first legal move or hint at a named position affects accuracy. A hint or a legal move outside the line is a miss. Corrections, repeated misses and extra hints are recorded without another rating change for the same position. Guided play and the free opening choice are unscored. A clean line earns a small bonus. The practice Elo starts at 300 and uses a difficulty-adjusted update per position. It estimates opening recall only and has no calibration against competitive ratings.

Selection favors lower recent accuracy and overdue reviews. Each new decision contributes 22% of the updated strength. Two clean finishes and strength of at least 0.82 mark a side as mastered. When both groups are available, 10% of regular draws revisit mastered sides. Mix avoids the last opening when another opening in practice is compatible. Fixed plans avoid the last variation and keep the player’s color.

### One move

**Progress → Most missed moves** ranks positions by the number of legal mistakes in normal opening practice. It includes retries and mistakes in guided lines. Hints, free opening choices and illegal drops do not add positions. Identical starts in one opening and its extensions are grouped when they expect the same answer. Different answers at a fork stay separate. Select any row to practice it directly.

The **One move** tab prioritizes the most frequent misses, using the preferred color when there are saved mistakes on that side. The last four positions take a break when enough others are available. Two consecutive first-try successes give other positions priority until a new miss. A single available position can be repeated or played as a full line. Automatic advancement pauses when there is only one position.

Each drill records attempts, hints, corrections, first tries and completions separately. Drills leave practice Elo, opening accuracy, mastery and course progression unchanged. Only the player's answer is submitted. The browser rebuilds the lead-in moves locally, preserving the last move, castling rights and turn.

## Data and releases

The exact, case-sensitive name is the only credential. Anyone who knows it can read and add to that profile. Use a nickname. The browser remembers the name, preferences, a cached summary and pending attempts in local storage. The server indexes the profile by a digest of the name. There is no profile listing endpoint.

[api.php](../../public/first-moves/api.php) accepts JSON POST requests with a name and up to 64 events. Omit events for a read. Each attempt has a random round identifier, sequence number, side, mode, opening, lead move, step and move. The server checks legal alternatives and the expected move against [book.json](../../public/first-moves/book.json). It stores the attempt and summary in one SQLite transaction. A repeated sequence number is ignored. The client queues attempts before sending them and retries on reconnect or reopening the same profile. Progress shows the last acknowledged summary. If browser storage is disabled, leave the page open until saves succeed.

A London shortcut sets up the first four half-moves locally. The build marks one line per distinct second and third Black move with `guidedStart: 2`. Only guided practice as White can start on that step. The server records only actual attempts, and a finish counts as a walkthrough. Scored opening rounds always start at step zero.

Existing profiles get their one-move history from their own saved attempts. The API groups past wrong moves by line, side, step and move, filtering out old illegal drops. It caches the result under `drills` on the next write. No schema change or reset is needed. A `drill` round must start on a saved mistake, stay at the same step and end on the first correct move. The existing event queue and duplicate protection apply.

Air uses the persistent file `/var/www/first-moves-data/first-moves.sqlite` outside the served tree. The directory must exist and be writable by PHP. There is no public fallback. Keep all databases and backups out of Git. Deploy only the served directory, with the book and API before the bundle, and the HTML last. Keep IDs and move orders stable for existing records and older open tabs.

## Edit and test

Use Node 22 or newer in this folder. [src/lines.js](src/lines.js) holds the starting lines in standard algebraic notation. [src/coaching.js](src/coaching.js) contains the memory cues. [src/continuations.js](src/continuations.js) adds the longer lines and their explanations. [src/study-lines.js](src/study-lines.js), [src/london.js](src/london.js) and [src/study-coaching.js](src/study-coaching.js) define the plans and their bilingual cues. [src/plans.js](src/plans.js) selects a lesson and finds where the opponent changes the move order. [build.mjs](build.mjs) validates the lines with chess.js, writes the server book and browser bundle, and stamps script and style links. Edit HTML, CSS and PHP directly in the served directory.

[src/i18n.js](src/i18n.js) contains both languages for the interface. [src/chess-text.js](src/chess-text.js) formats move notation, instructions and board labels for display. Update [src/openings.pl.js](src/openings.pl.js) and [src/coaching.pl.js](src/coaching.pl.js) when adding lines. The build generates the Polish install description from the same translation and preserves the app’s scope, icons and launch URL.

```sh
npm ci
npm run build
npm test
python3 -m venv .venv
.venv/bin/python -m pip install -r test/requirements.txt
.venv/bin/python test/validate.py
```

The Python check independently replays all 1,214 half-moves, checks SAN and coordinates, and compares legal move sets and piece ownership at every position.

After changing the [knight mark](../../public/first-moves/icon.svg), run `sh icons.sh` with librsvg’s `rsvg-convert` installed to regenerate the iOS and Android home-screen icons. The [web app manifest](../../public/first-moves/manifest.webmanifest) scopes the installed app to First Moves.

Integration tests create synthetic profiles on loopback port 18731. Use an isolated test server. One option from the repository root is

```sh
docker run --rm -p 127.0.0.1:18731:8000 -v "$PWD/public:/app:ro" \
  -e FIRST_MOVES_DB=/tmp/test.sqlite php:8.3-cli-alpine php -S 0.0.0.0:8000 -t /app
```

In this folder, with Chrome installed, run

```sh
npm run test:api
npm run test:browser
npx playwright install webkit
npm run test:webkit
```

The browser tests cover tap, drag, keyboard, castling, hints, named and free starts, walkthroughs, progression into new coach replies on both sides, switching players, interrupted saves and frame-by-frame board stability in portrait and landscape. [The home-screen test](test/standalone.mjs) simulates both launch signals and phone safe areas. It uses touch swipes in Chrome and pointer drags and scroll position checks in WebKit. Use `SHOTS=1` for screenshots under `/tmp`.

[The language test](test/language.mjs) switches languages in the middle of a lesson and an expanded report. It checks that both languages share a single score and no duplicate attempts reach the database.

[Plan tests](test/plans.test.mjs) check that every fork is the opponent’s choice and that transpositions have consistent answers. The [mobile plan test](test/plans.mjs) plays the London System and Caro-Kann, checks a changed reply in Recall, runs all five continuations after 2…Nc6, verifies a position link and tests switching plans and returning to Mix. Both this and the sound test support `FM_PUBLIC=1` with saves redirected to the local API.

[The sound test](test/sound.mjs) checks the decoded Web Audio buffers in both browsers, including normal play, special moves, solution playback, mute persistence and fallback to a media element if Web Audio is unavailable.

[Position tests](test/drills.test.mjs) rebuild every position and check the ranking and branch selection. [One-move browser tests](test/drills.mjs) exercise saved mistakes, both colors, castling, replay, the ranked list, language changes and player isolation. [Retry tests](test/retry.mjs) cover an interrupted one-move save across reloads.

## Credits

The [three board effects](src/sounds/) use original foley generated with Sound, trimmed and mixed for First Moves. The build embeds the mono WAV clips in the application bundle. [Playback](src/sound.js) runs locally and makes no audio requests.

The pieces and knight mark are original vector drawings for First Moves. The rules engine is [chess.js](https://github.com/jhlywa/chess.js) under its [BSD-2-Clause license](../../public/first-moves/chess-LICENSE.txt). The lines and teaching notes were curated for this app. Opening names were checked against the [Lichess opening data](https://github.com/lichess-org/chess-openings) (CC0). The 25 original extensions and 54 additional plan lessons were reviewed separately with [Stockfish 18](https://github.com/nmrugg/stockfish.js) at depth 17. The app ships without Stockfish.

The gallery serves the [base DM Sans font](../../public/toybox/dm-sans-OFL.txt). First Moves also includes the extended Latin subset from [Fontsource](https://fontsource.org/fonts/dm-sans) for Polish letters under the [SIL Open Font License](../../public/first-moves/dm-sans-OFL.txt).
