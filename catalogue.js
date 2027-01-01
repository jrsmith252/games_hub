/* Every game in the hub, in one place. The dashboard draws its Home, Library and Daily tabs from this list.
   To add a game: add an entry here (and its files to sw.js). Fields:
     slug     the folder under games/        name, blurb (one line), about (for the details card)
     icon     emoji shown on its tile          bg      the tile's background
     cat      word | logic | puzzle | cards | arcade                  tags    little labels
     fresh    how new it is (higher = newer; missing = not new)      daily   link to its daily mode
     progress [storage key, field, label] to show "Level 12" in Jump back in
     friends  true if it can be played against friends (shows under the Play a friend filter)
     featured true for the one flagship game shown in the banner at the top of Home */
window.HUB_GAMES = [
 {
  "slug": "trickle",
  "name": "Trickle",
  "blurb": "Steer the rain so every garden gets just enough",
  "about": "Clouds pour an exact amount of water down the board. Rocks split it in half, houses must stay dry, and you place a few ramps to steer it. Every garden needs exactly its number: too much floods it, too little and it wilts. Three new puzzles every day, plus 900 practice puzzles, each checked by a solver. Fewer pours is better, and you can share your result.",
  "icon": "💧",
  "bg": "linear-gradient(135deg, #2a9df4, #1b4f8a)",
  "cat": "logic",
  "tags": [
   "Logic",
   "Daily",
   "Original"
  ],
  "fresh": 22,
  "daily": "games/trickle/index.html?mode=daily"
 },

 {
  "slug": "pick-and-mix",
  "name": "Pick & Mix",
  "blurb": "Swap sweets, match three, 100 levels",
  "about": "Swap neighbouring sweets to line up three or more. Make striped, wrapped and rainbow sweets, clear jelly, break crates and bring cherries down across 100 levels.",
  "icon": "🍬",
  "bg": "linear-gradient(135deg, #ff7ab8, #7a1f5c)",
  "cat": "puzzle",
  "tags": [
   "Match 3",
   "Levels"
  ],
  "fresh": 19,
  "progress": [
   "pickmix_progress",
   "unlocked",
   "Level"
  ]
 },
 {
  "slug": "way-out",
  "name": "Way Out",
  "blurb": "Slide each block out of its door",
  "about": "Slide coloured blocks out through the doors that match them. Watch for icy doors, chains and covered rows. Finish fast for three stars.",
  "icon": "🧱",
  "bg": "linear-gradient(135deg, #3b82f6, #e5484d)",
  "cat": "puzzle",
  "tags": [
   "Puzzle",
   "Endless Levels"
  ],
  "fresh": 5,
  "progress": [
   "wayout_progress",
   "level",
   "Level"
  ]
 },
 {
  "slug": "depot-dash",
  "name": "Depot Dash",
  "blurb": "Clear the depot, fill the buses",
  "about": "Get every bus out of the crowded depot by sliding them along their lanes, in the right order.",
  "icon": "🚌",
  "bg": "linear-gradient(135deg, #f59e0b, #ef4444)",
  "cat": "puzzle",
  "tags": [
   "Endless Levels"
  ],
  "fresh": 1,
  "progress": [
   "depotdash_progress",
   "level",
   "Level"
  ]
 },
 {
  "slug": "sliding-puzzle",
  "name": "Sliding Puzzle",
  "blurb": "Classic tile-sliding challenge",
  "about": "Slide the numbered tiles back into order using the one empty space.",
  "icon": "🧩",
  "bg": "linear-gradient(135deg, #f59e0b, #d97706)",
  "cat": "puzzle",
  "tags": [
   "3 Levels"
  ]
 },
 {
  "slug": "moving-in",
  "name": "Moving In",
  "blurb": "Fit the rooms back into the floor plan",
  "about": "Fit each room into the floor plan so every door lines up. Turn rooms to make them fit.",
  "icon": "🏠",
  "bg": "linear-gradient(135deg, #f2b33d, #23395b)",
  "cat": "puzzle",
  "tags": [
   "Logic",
   "Levels"
  ],
  "fresh": 12,
  "progress": [
   "movingin_progress",
   "level",
   "Level"
  ]
 },
 {
  "slug": "fizz-drop",
  "name": "Fizz Drop",
  "blurb": "Drop bubbles, merge pairs, don’t overflow",
  "about": "Drop fizzy balls into the jar; two of the same size merge into a bigger one. How big can you go?",
  "icon": "🫙",
  "bg": "linear-gradient(135deg, #ffcf5c, #5a2d82)",
  "cat": "puzzle",
  "tags": [
   "Numbers",
   "Endless"
  ],
  "fresh": 9
 },
 {
  "slug": "lights-out",
  "name": "Light Switch",
  "blurb": "Toggle all lights off",
  "about": "Each switch flips itself and its neighbours. Turn every light off.",
  "icon": "💡",
  "bg": "linear-gradient(135deg, #fbbf24, #f59e0b)",
  "cat": "puzzle",
  "tags": [
   "3 Levels"
  ]
 },
 {
  "slug": "sudoku",
  "name": "Sudoku",
  "blurb": "Number placement puzzle",
  "about": "Fill the grid so every row, column and box has the numbers 1 to 9.",
  "icon": "9️⃣",
  "bg": "linear-gradient(135deg, #6366f1, #4f46e5)",
  "cat": "puzzle",
  "tags": [
   "3 Levels"
  ]
 },
 {
  "slug": "spot-trio",
  "name": "Spot Trio",
  "blurb": "Fit the dice pieces so every area meets its rule",
  "about": "Fit pieces three squares long, straight or bent and showing dice spots, onto the board so every outlined area meets the rule on its tab: a total, all the same, all different, under or over a number. Three daily puzzles, Easy, Medium and Hard, the same for everyone, plus endless practice. Every puzzle can be solved by reasoning alone.",
  "icon": "🎯",
  "bg": "linear-gradient(135deg, #d9730d, #8a4fd0)",
  "cat": "logic",
  "tags": [
   "Daily",
   "Logic",
   "Original"
  ],
  "fresh": 23,
  "daily": "games/spot-trio/index.html?mode=daily"
 },
 {
  "slug": "spot-on",
  "name": "Spot On",
  "blurb": "Lay dominoes to fit every rule",
  "about": "Cover the board with dominoes so every coloured region meets its rule: a total, all equal, all different, more or less than. Three new puzzles every day, plus practice.",
  "icon": "🎲",
  "bg": "linear-gradient(135deg, #3a66b8, #23304a)",
  "cat": "logic",
  "tags": [
   "Logic",
   "Daily"
  ],
  "fresh": 18,
  "daily": "games/spot-on/index.html?mode=daily"
 },
 {
  "slug": "balance",
  "name": "Leaf & Drop",
  "blurb": "Even out the leaves and drops",
  "about": "Fill the grid with leaves and drops so every row and column balances, with no three in a row. Three daily puzzles, Easy, Medium and Hard, the same for everyone, plus endless practice at the difficulty you pick.",
  "icon": "🍃",
  "bg": "linear-gradient(135deg, #2f9e44, #1c6dd0)",
  "cat": "logic",
  "tags": [
   "Daily",
   "Logic"
  ],
  "fresh": 4,
  "daily": "games/balance/index.html?mode=daily"
 },
 {
  "slug": "kingdoms",
  "name": "Kingdoms",
  "blurb": "One crown per row, column and kingdom",
  "about": "Place one crown in every row, column and coloured kingdom, with no two crowns touching. Three daily puzzles, Easy, Medium and Hard, the same for everyone, plus endless practice levels.",
  "icon": "👑",
  "bg": "linear-gradient(135deg, #4a3872, #e0b44c)",
  "cat": "logic",
  "tags": [
   "Daily",
   "Logic",
   "Endless Levels"
  ],
  "fresh": 3,
  "progress": [
   "kingdoms_progress",
   "level",
   "Level"
  ],
  "daily": "games/kingdoms/index.html?mode=daily"
 },
 {
  "slug": "stitchwork",
  "name": "Stitchwork",
  "blurb": "Stitch squares to reveal a hidden pattern",
  "about": "Nonogram-style picture logic. The numbers beside each row and above each column tell you its runs of stitched squares: work them out line by line to reveal the pattern. Three daily puzzles, Easy, Medium and Hard, the same for everyone, plus endless practice levels.",
  "icon": "🧵",
  "bg": "linear-gradient(135deg, #24335a, #f08a6c)",
  "cat": "logic",
  "tags": [
   "Daily",
   "Logic",
   "Endless Levels"
  ],
  "fresh": 24,
  "progress": [
   "stitchwork_progress",
   "level",
   "Level"
  ],
  "daily": "games/stitchwork/index.html?mode=daily"
 },
 {
  "slug": "memory-match",
  "name": "Memory Match",
  "blurb": "Flip cards, find pairs",
  "about": "Turn over cards two at a time and find all the matching pairs.",
  "icon": "🎴",
  "bg": "linear-gradient(135deg, #ec4899, #db2777)",
  "cat": "logic",
  "tags": [
   "3 Levels"
  ]
 },
 {
  "slug": "minesweeper",
  "name": "Mine Finder",
  "blurb": "Clear the field, avoid the mines",
  "about": "Clear the field without setting off a mine. The numbers tell you how many are next door.",
  "icon": "💣",
  "bg": "linear-gradient(135deg, #ef4444, #dc2626)",
  "cat": "logic",
  "tags": [
   "3 Levels"
  ]
 },
 {
  "slug": "kindred",
  "name": "Kindred",
  "blurb": "Merge word bubbles into groups of four",
  "about": "Merge word bubbles into groups of four that belong together. Watch for half words and bubbles that fall.",
  "icon": "🫧",
  "bg": "linear-gradient(135deg, #7fd1c7, #163a4f)",
  "cat": "word",
  "tags": [
   "Words",
   "Levels"
  ],
  "fresh": 8,
  "progress": [
   "kindred_progress",
   "level",
   "Level"
  ]
 },
 {
  "slug": "crackword",
  "name": "Crackword",
  "blurb": "Guess the hidden word in six tries",
  "about": "Guess the hidden word in six tries, with clues after every guess. Three daily words, 4, 5 and 6 letters, the same for everyone, plus endless practice. British or American spelling.",
  "icon": "🔠",
  "bg": "linear-gradient(135deg, #4e9a57, #d1ad32)",
  "cat": "word",
  "tags": [
   "Words",
   "Daily",
   "Endless"
  ],
  "fresh": 6,
  "daily": "games/crackword/index.html?mode=daily"
 },
 {
  "slug": "fourfold",
  "name": "Fourfold",
  "blurb": "Crack four words at once in nine tries",
  "about": "Guess four words at once. Every guess counts for all four boards. Four daily words, the same for everyone, plus endless practice.",
  "icon": "🔡",
  "bg": "linear-gradient(135deg, #3b6fd8, #4e9a57)",
  "cat": "word",
  "tags": [
   "Words",
   "Daily",
   "Endless"
  ],
  "fresh": 7,
  "daily": "games/fourfold/index.html?mode=daily"
 },
 {
  "slug": "deduce",
  "name": "Deduce: Logic Grids",
  "blurb": "Crack each case by pure deduction",
  "about": "Work out who did what from a set of clues, crossing off possibilities in the logic grid.",
  "icon": "🔎",
  "bg": "linear-gradient(135deg, #e3c27d, #b45309)",
  "cat": "logic",
  "tags": [
   "Logic",
   "Endless Cases"
  ],
  "fresh": 2,
  "progress": [
   "caseclosed_progress",
   "level",
   "Case"
  ]
 },
 {
  "slug": "freecell",
  "name": "FreeCell",
  "blurb": "Every card face up, four cells to help",
  "about": "Every card face up, four free cells to help. Almost every deal can be won with careful play.",
  "icon": "🗂️",
  "bg": "linear-gradient(135deg, #6a4b99, #2d1f47)",
  "cat": "cards",
  "tags": [
   "Cards",
   "Skill"
  ],
  "fresh": 15
 },
 {
  "slug": "solitaire",
  "name": "Solitaire",
  "blurb": "Classic patience, Draw 1 or Draw 3",
  "about": "Classic patience: build the four suits up from Ace to King. Draw 1 or Draw 3, with winnable deals.",
  "icon": "🃏",
  "bg": "linear-gradient(135deg, #2e8b57, #0f3d2a)",
  "cat": "cards",
  "tags": [
   "Cards",
   "Classic"
  ],
  "fresh": 13
 },
 {
  "slug": "spider",
  "name": "Spider",
  "blurb": "Build King-to-Ace runs, 1, 2 or 4 suits",
  "about": "Build runs from King down to Ace in one suit. Play with 1, 2 or 4 suits.",
  "icon": "🕷️",
  "bg": "linear-gradient(135deg, #8c4646, #3f1d1d)",
  "cat": "cards",
  "tags": [
   "Cards",
   "Classic"
  ],
  "fresh": 17
 },
 {
  "slug": "pyramid",
  "name": "Pyramid",
  "blurb": "Pair cards that add up to 13",
  "about": "Pair cards that add up to 13 to clear the pyramid. Kings go on their own.",
  "icon": "🔺",
  "bg": "linear-gradient(135deg, #9c7a35, #4a3812)",
  "cat": "cards",
  "tags": [
   "Cards",
   "Numbers"
  ],
  "fresh": 16
 },
 {
  "slug": "tripeaks",
  "name": "TriPeaks",
  "blurb": "Clear three peaks one card higher or lower",
  "about": "Clear three peaks by playing cards one higher or lower than the pile. Build long chains for big scores.",
  "icon": "⛰️",
  "bg": "linear-gradient(135deg, #2d7391, #133746)",
  "cat": "cards",
  "tags": [
   "Cards",
   "Chains"
  ],
  "fresh": 14
 },
 {
  "slug": "word-search",
  "name": "Word Search",
  "blurb": "Find hidden words",
  "about": "Find the hidden words in the letter grid, across, down or diagonally.",
  "icon": "🔤",
  "bg": "linear-gradient(135deg, #10b981, #059669)",
  "cat": "word",
  "tags": [
   "4 Themes"
  ]
 },
 {
  "slug": "hangman",
  "name": "Hangman",
  "blurb": "Guess the word",
  "about": "Guess the word one letter at a time before the picture is finished.",
  "icon": "📝",
  "bg": "linear-gradient(135deg, #64748b, #475569)",
  "cat": "word",
  "tags": [
   "5 Categories"
  ]
 },
 {
  "slug": "snake",
  "name": "Snake",
  "blurb": "Eat food, grow longer",
  "about": "Steer the snake to the food. Every bite makes it longer, so don't bite yourself.",
  "icon": "🐍",
  "bg": "linear-gradient(135deg, #22c55e, #16a34a)",
  "cat": "arcade",
  "tags": [
   "Classic"
  ]
 }
];
window.HUB_CATEGORIES = [
    { id: 'word', name: 'Word' }, { id: 'logic', name: 'Logic' }, { id: 'puzzle', name: 'Puzzle' },
    { id: 'cards', name: 'Cards' }, { id: 'board', name: 'Board' }, { id: 'arcade', name: 'Arcade' }
];
