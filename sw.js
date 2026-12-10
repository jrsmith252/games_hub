/* Game Hub service worker: precache everything so the whole app works offline.
   Pages and assets are fetched network-first, so updates show up straight away when online.
   Bump CACHE_VERSION (and the version in the hub footer) when releasing. */
const CACHE_VERSION = 'v1.45.0';
const CACHE = 'game-hub-' + CACHE_VERSION;

const GAMES = [
  'balance', 'breakout', 'bubble-doubles', 'connect-four', 'crackword', 'crease', 'deduce', 'depot-dash', 'fizz-drop', 'flip-side', 'fourfold', 'freecell', 'go-between', 'grapevine', 'hangman', 'kindred', 'kingdoms', 'lights-out', 'memory-match', 'minesweeper', 'moving-in', 'outposts', 'pick-and-mix', 'pipewright', 'pyramid', 'simon', 'solitaire', 'spider', 'spot-on', 'trickle', 'tripeaks', 'wanderlings',
  'sliding-puzzle', 'snake', 'sudoku', 'tetris', 'tic-tac-toe', 'twenty48', 'way-out', 'word-search'
];

const PRECACHE = [
  './',
  'index.html',
  'catalogue.js',
  'privacy.html',
  'manifest.webmanifest',
  'shared/base.css',
  'shared/fonts.css',
  'shared/hub.js',
  'shared/duel.js',
  'shared/fonts/dm-sans-latin-400-normal.woff2',
  'shared/fonts/dm-sans-latin-500-normal.woff2',
  'shared/fonts/dm-sans-latin-600-normal.woff2',
  'shared/fonts/fraunces-latin-600-normal.woff2',
  'shared/fonts/fraunces-latin-700-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'games/depot-dash/engine.js',
  'games/depot-dash/worker.js',
  'games/deduce/engine.js',
  'games/kingdoms/engine.js',
  'games/go-between/links.js',
  'games/moving-in/engine.js',
  'games/tripeaks/engine.js',
  'games/tripeaks/worker.js',
  'games/cards/cardkit.js',
  'games/cards/cardkit.css',
  'games/freecell/engine.js',
  'games/freecell/worker.js',
  'games/pyramid/engine.js',
  'games/pyramid/worker.js',
  'games/spider/engine.js',
  'games/spider/worker.js',
  'games/spider/deals.js',
  'games/flip-side/engine.js',
  'games/grapevine/engine.js',
  'games/grapevine/puzzles.js',
  'games/pipewright/engine.js',
  'games/pipewright/puzzles.js',
  'games/outposts/engine.js',
  'games/crease/engine.js',
  'games/crease/puzzles.js',
  'games/trickle/engine.js',
  'games/trickle/puzzles.js',
  'games/wanderlings/engine.js',
  'games/wanderlings/levels.js',
  'games/pick-and-mix/engine.js',
  'games/pick-and-mix/levels.js',
  'games/spot-on/engine.js',
  'games/spot-on/worker.js',
  'games/spot-on/puzzles.js',
  'games/solitaire/engine.js',
  'games/solitaire/worker.js',
  'games/kindred/engine.js',
  'games/kindred/categories.js',
  'games/balance/engine.js',
  'games/way-out/engine.js',
  'games/crackword/words.js',
  'games/crackword/definitions.js',
  'games/crackword/spelling.js',
  'games/way-out/worker.js',
  'games/way-out/levels.json',
  ...GAMES.map((g) => 'games/' + g + '/index.html')
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('game-hub-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first: always load the latest version when online (and refresh the
// offline copy as we go); fall back to the saved copy when offline or very slow.
const NETWORK_TIMEOUT_MS = 4000;

function fromNetwork(req) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    fetch(req, { cache: 'no-cache' }).then((res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      resolve(res);
    }, (err) => { clearTimeout(timer); reject(err); });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fromNetwork(req).catch(() =>
      caches.match(req, { ignoreSearch: true }).then((hit) =>
        hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())
      )
    )
  );
});
