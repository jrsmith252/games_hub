# Archived games

These games were taken out of the hub. Everything they need is kept here, so they can come back. The `archive/` folder isn't copied to the website (the publish step only copies the folders it names), so nothing here is live.

## Bringing a game back

1. Move its folder back: `git mv archive/<slug> games/<slug>`.
2. Put its entry (below) back into `window.HUB_GAMES` in `catalogue.js`.
3. Add its slug to the `GAMES` list in `sw.js`, and its data files to `PRECACHE` (listed below).
4. If it has a daily, add it back to `dailyState()` in `index.html` (see git history for the line it had).
5. Bump the version and release as usual.

## Outposts (archived 11 December 2026)

Outposts (place three outposts; every square goes to the nearest one. Daily and practice against rival towers with the best possible score worked out by brute force, or sealed placement against a friend by link via `shared/duel.js`; rules in `games/outposts/engine.js`)

Precache: `games/outposts/engine.js`.

```json
 {
  "slug": "outposts",
  "name": "Outposts",
  "blurb": "Place three outposts and claim the best land",
  "about": "Every square of land goes to the nearest outpost. Place your three to claim the most points: against rival towers in the daily and practice boards (each board's best possible score is worked out, so you can see how close you got), or against a friend. With a friend you both place on the same land without seeing each other's, then everything is revealed at once.",
  "icon": "🚩",
  "bg": "linear-gradient(135deg, #3fc6d4, #1b4030)",
  "cat": "board",
  "tags": [
   "Play a friend",
   "Daily",
   "Strategy",
   "Original"
  ],
  "fresh": 24,
  "friends": true,
  "daily": "games/outposts/index.html?mode=daily"
 }
```

## Crease (archived 11 December 2026)

Crease (fold see-through paper so the stacked ink lines make the target; 120 levels and a daily, all solver-checked with par; rules and solver in `games/crease/engine.js`, puzzles built by `games/crease/tools/make-bank.js`)

Precache: `games/crease/engine.js`, `games/crease/puzzles.js`.

```json
 {
  "slug": "crease",
  "name": "Crease",
  "blurb": "Fold see-through paper to complete the picture",
  "about": "The paper is see-through and each square carries a few ink lines. Fold it along the creases, mirroring each part you fold over, until the stacked lines make exactly the target picture. 120 levels from first folds to hard, plus a daily puzzle. Every one is checked by a solver, and par is the fewest folds it can be done in.",
  "icon": "📄",
  "bg": "linear-gradient(135deg, #e86a52, #7a2f2a)",
  "cat": "logic",
  "tags": [
   "Logic",
   "Levels",
   "Daily",
   "Original"
  ],
  "fresh": 23,
  "progress": [
   "crease_progress",
   "unlocked",
   "Level"
  ],
  "daily": "games/crease/index.html?mode=daily"
 }
```

## Pipewright (archived 11 December 2026)

Pipewright (turn pipe pieces so water from the tap reaches every outlet with no leaks; 100 hand-checked levels then endless ones made on the phone (`endless(n)`; from level 200 they include 7x7 and 8x8 boards with three outlets), and a daily made from the day's number (7x7 with three outlets on weekdays, 8x8 at weekends), all with par, the fewest taps, found by the solver. `node games/pipewright/tools/check-daily.js` fails if an engine change would alter coming dailies or endless levels in `games/pipewright/engine.js`, puzzles built by `games/pipewright/tools/make-bank.js`)

Precache: `games/pipewright/engine.js`, `games/pipewright/puzzles.js`. Its daily line in `dailyState()` read `pipewright_daily2` (see git history).

```json
{
  "slug": "pipewright",
  "name": "Pipewright",
  "blurb": "Turn the pipes to get the water through",
  "about": "Water runs from the tap and spills from any open end. Tap pipe pieces to turn them (bolted ones stay put) until it reaches every outlet with no leaks, in as few taps as you can. Endless levels and a daily puzzle. A solver works out every par, so it's the true fewest taps.",
  "icon": "🔧",
  "bg": "linear-gradient(135deg, #e0894a, #23384d)",
  "cat": "puzzle",
  "tags": [
   "Levels",
   "Daily"
  ],
  "fresh": 25,
  "progress": [
   "pipewright_progress",
   "unlocked",
   "Level"
  ],
  "daily": "games/pipewright/index.html?mode=daily"
 }
```

## 2048 (archived 11 December 2026)

No extra precache files.

```json
{
  "slug": "twenty48",
  "name": "2048",
  "blurb": "Slide and merge tiles",
  "about": "Slide the tiles; matching numbers merge. Reach 2048, then keep going.",
  "icon": "🔢",
  "bg": "linear-gradient(135deg, #8b5cf6, #7c3aed)",
  "cat": "puzzle",
  "tags": [
   "Endless"
  ]
 }
```

## Block Drop (archived 11 December 2026)

No extra precache files.

```json
{
  "slug": "tetris",
  "name": "Block Drop",
  "blurb": "Classic falling blocks",
  "about": "Turn and drop the falling blocks to fill whole rows and clear them.",
  "icon": "🧱",
  "bg": "linear-gradient(135deg, #06b6d4, #0891b2)",
  "cat": "puzzle",
  "tags": [
   "Endless"
  ]
 }
```

## Brick Breaker (archived 11 December 2026)

No extra precache files.

```json
{
  "slug": "breakout",
  "name": "Brick Breaker",
  "blurb": "Break all the bricks",
  "about": "Bounce the ball off your paddle to break every brick.",
  "icon": "🎾",
  "bg": "linear-gradient(135deg, #a855f7, #9333ea)",
  "cat": "arcade",
  "tags": [
   "Levels"
  ]
 }
```

## Bubble Doubles (archived 11 December 2026)

Bubble Doubles (shoot numbered bubbles; matching numbers merge and double)

No extra precache files.

```json
{
  "slug": "bubble-doubles",
  "name": "Bubble Doubles",
  "blurb": "Shoot numbers to merge and double them",
  "about": "Shoot numbered bubbles; two of the same merge into double the number. Keep the board from filling up.",
  "icon": "🎯",
  "bg": "linear-gradient(135deg, #3fa7f5, #1b2443)",
  "cat": "puzzle",
  "tags": [
   "Numbers",
   "Endless"
  ],
  "fresh": 10
 }
```

## Color Sequence (archived 11 December 2026)

No extra precache files.

```json
{
  "slug": "simon",
  "name": "Color Sequence",
  "blurb": "Repeat the color pattern",
  "about": "Watch the colours light up, then repeat the sequence. It gets one longer every round.",
  "icon": "🎨",
  "bg": "linear-gradient(135deg, #f97316, #ea580c)",
  "cat": "logic",
  "tags": [
   "Endless"
  ]
 }
```

## Go-Between (archived 18 December 2026)

Go-Between (find the word that links each pair; the first letters spell a mystery word; 246 hand-written clues in `games/go-between/links.js`)

No extra precache files.

```json
{
  "slug": "go-between",
  "name": "Go-Between",
  "blurb": "Find the word that links each pair",
  "about": "Find the word that links each pair, like Sunday and potatoes: roast. The first letters spell a mystery word. One daily puzzle, plus practice.",
  "icon": "🔗",
  "bg": "linear-gradient(135deg, #e9b949, #2c3e2d)",
  "cat": "word",
  "tags": [
   "Words",
   "Daily"
  ],
  "fresh": 11,
  "daily": "games/go-between/index.html?mode=daily"
 }
```

## Flip Side (archived 19 December 2026)

Flip Side (Reversi against the computer, pass-and-play, or friends by sending moves as links; the link system is `shared/duel.js`, reusable by any turn-based game)

Precache: `games/flip-side/engine.js`.

```json
{
  "slug": "flip-side",
  "name": "Flip Side",
  "blurb": "Flip your friend's discs, or the computer's",
  "about": "Classic Reversi. Trap the other colour's discs in a line to flip them, and finish with the most. Play the computer at three levels, pass one phone between two, or play a friend by sending moves back and forth as links.",
  "icon": "⚫",
  "bg": "linear-gradient(135deg, #2e9b62, #0e2a1c)",
  "cat": "board",
  "tags": [
   "Play a friend",
   "Strategy"
  ],
  "fresh": 20,
  "friends": true
 }
```

## Four in a Row (archived 19 December 2026)

Four in a Row (drop counters to get four in a row before the computer does)

No extra files.

```json
{
  "slug": "connect-four",
  "name": "Four in a Row",
  "blurb": "Get four in a row vs AI",
  "about": "Drop counters to get four in a row before the computer does.",
  "icon": "🔴",
  "bg": "linear-gradient(135deg, #ef4444, #eab308)",
  "cat": "board",
  "tags": [
   "3 Difficulties"
  ]
 }
```

## Tic Tac Toe (archived 19 December 2026)

Tic Tac Toe (noughts and crosses against the computer)

No extra files.

```json
{
  "slug": "tic-tac-toe",
  "name": "Tic Tac Toe",
  "blurb": "Classic X's and O's vs AI",
  "about": "Three in a row beats the computer, at three difficulty levels.",
  "icon": "⭕",
  "bg": "linear-gradient(135deg, #3b82f6, #2563eb)",
  "cat": "board",
  "tags": [
   "3 Difficulties"
  ]
 }
```

Games removed earlier (Grapevine, Wanderlings) were deleted rather than archived; they're in git history (before v1.47.0 and v1.47.1).
