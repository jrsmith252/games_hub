# Kettle Break

Twenty-six relaxing puzzle, word and arcade games in one installable, offline-capable web app. No ads, no accounts, no tracking; progress is saved on the device only.

Plain HTML/CSS/JavaScript, no build step. Each game is a self-contained page in `games/<name>/index.html`. Shared code lives in `shared/`:

- `hub.js`: safe storage (never throws), seeded random numbers, tab-visibility helper, service-worker registration
- `base.css`: mobile hardening (safe areas, dynamic viewport height, tap targets, reduced motion)
- `fonts.css` + `fonts/`: bundled DM Sans and Fraunces (SIL OFL 1.1), so no third-party requests

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000 (a service worker needs `http://localhost`, not `file://`).

## Deploy (GitHub Pages)

Pushing to `main` runs `.github/workflows/pages.yml`, which publishes the static files. In the repo, set **Settings → Pages → Source** to **GitHub Actions**.

## Shipping an update

Edit any file and publish: the workflow runs `tools/stamp-sw.js`, which writes a fingerprint of every file into the published `sw.js`, so phones download just the changed files and pages open instantly from the saved copy (changes show from the next page opened). `CACHE_VERSION` in `sw.js` is now just a label. Bump `HUB_VERSION` in `shared/hub.js` and the footer version to match, so statistics show which version people are on.

## Play statistics

Anonymous play statistics go to PostHog (EU, Frankfurt) from `shared/hub.js` (`HubStats`): `game_opened` and `game_played` (seconds on screen) from every game page, and `hub_opened`, `daily_done` and `level_reached` from the dashboard (only changes are sent). Each phone has a random ID (`hub_anon_id`); no cookies, no IP (`$geoip_disable`, and the project discards IPs), no person profiles. Events wait in `hub_stats_q` until sent, so offline play counts. Nothing is sent from localhost or file://. Players switch it off on `privacy.html`; `privacy.html?tester=1` marks a device as a tester's (`tester: true` on its events) so it can be filtered out.

## Adding a game

1. Create `games/<name>/index.html` using an existing game's `<head>` (it loads the shared CSS/JS).
2. Add an entry to `catalogue.js` (name, one-line blurb, a longer `about` for its details card, icon, colours, category, tags; give it the highest `fresh` number so it shows as New) and add its folder to `GAMES` in `sw.js` (plus any extra files to `PRECACHE`). The dashboard's Home, Library and Daily tabs are all drawn from `catalogue.js`.

The dashboard keeps favourites (`hub_favourites`) and what you've played (`hub_plays`, recorded by `shared/hub.js` on every game page) on the device only.
3. Use `HubStorage` for saves, never `localStorage` directly.

## Games

Trickle (the flagship: steer exact amounts of rain with ramps so every garden gets just its number; daily Easy/Medium/Hard (5 pours) plus practice; rules and solver in `games/trickle/engine.js`. Practice starts with 900 solver-checked puzzles built by `games/trickle/tools/make-bank.js`, then carries on with puzzles made on the phone; from day 14 the dailies are made on the phone from the day's number. `node games/trickle/tools/check-daily.js` fails if a change to the engine would alter a coming daily), Pick & Mix (match-3 with 100 levels: jelly, crates and cherries; rules in `games/pick-and-mix/engine.js`, levels tuned by a computer player in `tools/make-levels.js`), Spot On (domino logic puzzle: cover the board so every region's rule is met; daily Easy/Medium/Hard plus practice; maker and solver in `games/spot-on/engine.js`), Spot Trio (Spot On's successor, being trialled alongside it: pieces three squares long, straight or L-shaped, with dice spots 1-6, fitted so every outlined area meets the rule on its tab; daily Easy/Medium/Hard plus practice; puzzles are made in a worker (`worker.js`) and kept for the day; a reasoning solver proves every puzzle can be solved without guessing (Easy with simple steps only, Hard always needing a 'what if' step); maker and solvers in `games/spot-trio/engine.js`; the old prototype link `games/spot-on/trio.html` redirects here), TriPeaks (clear three peaks with cards one higher or lower; solver-checked winnable deals in `games/tripeaks/engine.js`; shared card code in `games/cards/`), FreeCell (all cards face up, four free cells; solver-checked deals and hints in `games/freecell/engine.js`), Pyramid (pair cards adding to 13 to clear a pyramid; solver-checked winnable deals in `games/pyramid/engine.js`), Spider (two decks, 1, 2 or 4 suits; solver and deal variants in `games/spider/engine.js`, 2-suit deals checked in advance in `games/spider/deals.js`), Solitaire (Klondike patience, Draw 1 or Draw 3, with winnable-only deals checked by the solver in `games/solitaire/engine.js`), Moving In (fit missing rooms back into a floor plan so every door lines up; generator and one-answer solver in `games/moving-in/engine.js`), Fizz Drop (drop bubbles into a jar; pairs merge into the next size up), Kindred (merge word bubbles into groups of four; 162 hand-written groups in `games/kindred/categories.js`, fairness-checked level builder in `engine.js`), Fourfold (crack four 5-letter words at once in nine guesses; four daily words plus endless practice; shares Crackword's word lists and definitions, and the daily word picker `CrackDaily` in `games/crackword/spelling.js`, which keeps Fourfold's daily words apart from Crackword's), Crackword (guess the hidden 4, 5 or 6-letter word; three daily words (4, 5 and 6 letters, from words spelt the same in British and American English) plus endless practice; word lists from SCOWL in `games/crackword/words.js`, licence in `SCOWL-LICENSE.txt`; definitions adapted from WordNet 3.1 in `games/crackword/definitions.js`, licence in `WORDNET-LICENSE.txt`), Way Out (slide coloured blocks out through matching doors, with covered rows, icy doors, chained and framed blocks on some levels; generator and solver in `games/way-out/engine.js`), Leaf & Drop (two-symbol balancing logic puzzle with = and × signs; daily Easy/Medium/Hard (6×6 simple steps, 6×6 needing whole-line steps, 8×8 needing many), no hints, from `dailyPuzzle(day, level)`; practice is endless puzzles at a chosen difficulty from `practicePuzzle(level, seed)`, 2 hints each (the old numbered levels are gone); generator and solver in `games/balance/engine.js`), Kingdoms (one crown per row, column and kingdom; daily Easy/Medium/Hard (6×6 and 8×8 with no 'what if' steps, then 9×9 needing one; no hints; from `dailyPuzzle(day, level)`) plus endless practice levels; generator and solver in `games/kingdoms/engine.js`), Deduce: Logic Grids (logic-grid deduction puzzles; numbered cases (its daily case, 3×5 on weekdays and 4×4 at weekends, is switched off but kept in the engine); generator and solver in `games/deduce/engine.js`. `node games/deduce/tools/check-daily.js` fails if a change to the engine would alter a coming daily), Depot Dash (bus-jam puzzle with endless generated levels; logic in `games/depot-dash/engine.js`), Sliding Puzzle, Light Switch, Sudoku, Memory Match, Mine Finder, Word Search, Hangman, Snake.

Card game dailies (switched off since 18 Dec 2026, `ENABLED` in `games/cards/daily.js`; the deals and code are kept): FreeCell, Solitaire (Draw 1), Spider (1 and 2 suits), Pyramid and TriPeaks each had a daily deal, the same for everyone. `games/cards/daily-deals.js` holds two years of deals from 11 December 2026, each proved winnable by the game's own solver (made by `node games/cards/tools/make-daily-deals.js 730`, about 25 minutes; re-running gives the same deals, so raise the count to add days). Spider's daily has two levels: 1 suit (`spider1` in the same file) and 2 suits (from its checked 2-suit deals). 4 suits isn't offered: the solver can't prove those winnable. `games/cards/daily.js` runs the Daily / Practice switch, keeps the daily game and stats apart, and records today's win for the Daily page. After the last day the deals start again from the first.

Winnability audit: `node tools/check-winnable.js [game ...]` checks, with each game's own engine and solver, that every puzzle and deal players can get can be won: two years of dailies for every daily game, the stored and made levels of the level games (`LEVELS=300` by default), Sudoku puzzles having exactly one answer, Word Search words all placed, and the card games' daily deals re-proved. Everything takes about 25 minutes; name games to run just those. Run it after changing any puzzle maker or solver.

Daily archive and streaks: `HubDaily` in `shared/hub.js`. Daily #1 is launch day, 1 January 2027 (before then, days from 11 December 2026 play as a preview). A daily game opened with `?date=YYYY-MM-DD` plays that day's puzzles: the games ask `HubDaily.date()` instead of the clock (their own puzzle numbering is unchanged, so every day's puzzle stays as checked by `tools/check-winnable.js`), and archive plays save apart from today's (`HubDaily.key`). Every finished daily is logged per game and level in `hub_daily_log` (the first result for a day stands), and streaks come from that log: current = consecutive days done up to today (or yesterday while today is still to play), longest = most consecutive days ever; archive days count. The Daily page's 'Play past days' opens a month calendar per game.

Phone apps: the iPhone and Android apps are made with Capacitor (`capacitor.config.json`, `ios/`, `android/`, app ID `uk.jrsmith.kettlebreak`). `npm run build:app` gathers the site's files into `www/`; `npm run ios` / `npm run android` also sync and open the native project. In the app, `HubApp` (shared/hub.js) reports the platform, sends stats, keeps the service worker off and points shared links at the public site. Step-by-step build, store listings and submission: LAUNCH.md. Store screenshots: `store/`.





## Archived games

Games taken out of the hub live in `archive/`, which isn't published. See `archive/README.md` for how to bring one back.
