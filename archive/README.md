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

Games removed earlier (Grapevine, Wanderlings) were deleted rather than archived; they're in git history (before v1.47.0 and v1.47.1).
