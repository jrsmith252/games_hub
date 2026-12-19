/* Kettle Break service worker: the whole app works offline, and opens instantly.

   Pages and files are served straight from the copy saved on the phone. When a new version is published, the
   publish step writes a fingerprint of every file into FILES below (tools/stamp-sw.js), which changes this file, so
   the phone notices. The new worker then downloads only the files whose fingerprint changed, copies the rest from
   the old saved copy, and takes over. Changes show up from the next page opened.
   Without a stamp (testing on this computer), it stays out of the way and everything comes from the network. */
const CACHE_VERSION = 'v1.67.1';   // kept for reference; the stamp is what tells phones there's an update
const BUILD = 'unstamped';
const FILES = {}; // filled in by tools/stamp-sw.js when publishing
const CACHE = 'game-hub-' + BUILD;
const STAMPED = Object.keys(FILES).length > 0;
const SCOPE = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  if (!STAMPED) { self.skipWaiting(); return; }
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // the copy we had before, and the fingerprints it was made from
    const olds = (await caches.keys()).filter((k) => k.startsWith('game-hub-') && k !== CACHE);
    let old = null, oldFiles = {};
    for (const k of olds) {
      const c = await caches.open(k), m = await c.match('__files');
      if (m) { old = c; oldFiles = await m.json(); break; }
    }
    const paths = Object.keys(FILES);
    // a few at a time, so it doesn't swamp a weak connection
    for (let i = 0; i < paths.length; i += 6) {
      await Promise.all(paths.slice(i, i + 6).map(async (p) => {
        if (old && oldFiles[p] === FILES[p]) { const hit = await old.match(p); if (hit) return cache.put(p, hit); }
        const res = await fetch(p, { cache: 'reload' });
        if (!res.ok) throw new Error('could not fetch ' + p);
        return cache.put(p, res);
      }));
    }
    await cache.put('__files', new Response(JSON.stringify(FILES), { headers: { 'content-type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('game-hub-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!STAMPED || req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  let p = decodeURIComponent(url.pathname.slice(SCOPE.length));
  if (p === '' || p.endsWith('/')) p += 'index.html';
  if (!(p in FILES)) return;
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(p)).then((hit) => hit || fetch(req).catch(() =>
      req.mode === 'navigate' ? caches.open(CACHE).then((c) => c.match('index.html')) : Response.error()))
  );
});
