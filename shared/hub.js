/* Shared helpers for all Kettle Break pages. Plain script (no modules) so it works
   from file://, GitHub Pages and inside a native WebView. */
(function () {
    'use strict';

    // ---- Safe storage: never throws, falls back to memory when storage is blocked ----
    var memory = {};
    function rawGet(key) {
        try { var v = window.localStorage.getItem(key); return v === null ? (key in memory ? memory[key] : null) : v; }
        catch (e) { return key in memory ? memory[key] : null; }
    }
    function rawSet(key, value) {
        memory[key] = String(value);
        try { window.localStorage.setItem(key, String(value)); } catch (e) { /* storage blocked: memory only */ }
    }
    function rawRemove(key) {
        delete memory[key];
        try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    }

    var HubStorage = {
        getString: function (key, fallback) { var v = rawGet(key); return v === null ? fallback : v; },
        setString: rawSet,
        remove: rawRemove,
        // Integer >= min, else fallback (handles NaN, null, junk, negatives)
        getInt: function (key, fallback, min) {
            var n = parseInt(rawGet(key), 10);
            if (!isFinite(n) || n < (min === undefined ? 0 : min)) return fallback === undefined ? 0 : fallback;
            return n;
        },
        setInt: function (key, n) { rawSet(key, String(Math.floor(Number(n) || 0))); },
        getFlag: function (key) { return rawGet(key) === 'true'; },
        setFlag: function (key, on) { rawSet(key, on ? 'true' : 'false'); },
        // JSON object merged over defaults; wrong-shaped or corrupt data falls back to defaults.
        // `validators` (optional): { field: function(value) -> boolean } — invalid fields reset to default.
        getObject: function (key, defaults, validators) {
            var out = JSON.parse(JSON.stringify(defaults || {}));
            var parsed = null;
            try { parsed = JSON.parse(rawGet(key)); } catch (e) { parsed = null; }
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
            Object.keys(out).forEach(function (field) {
                if (!(field in parsed)) return;
                var v = parsed[field];
                var ok = validators && validators[field]
                    ? validators[field](v)
                    : typeof v === typeof out[field] && !(typeof v === 'number' && !isFinite(v));
                if (ok) out[field] = v;
            });
            return out;
        },
        setObject: function (key, obj) { try { rawSet(key, JSON.stringify(obj)); } catch (e) { /* ignore */ } }
    };
    // Validator: positive integer (puzzle numbers, level numbers)
    HubStorage.isPosInt = function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 1; };
    HubStorage.isNonNegInt = function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 0; };
    window.HubStorage = HubStorage;

    // ---------- running as the phone app (Capacitor) or as the website ----------
    // In the app, pages load from the app itself (capacitor://localhost on iPhone, https://localhost on Android), so
    // links to share must point at the public website instead, and the offline service worker isn't needed.
    var PUBLIC_SITE = 'https://jrsmith252.github.io/games_hub/';
    window.HubApp = (function () {
        var cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
        var platform = native && cap.getPlatform ? cap.getPlatform() : 'web';
        // the website address for a page of this app (the same page on the public site when in the app)
        function publicUrl(pathname) {
            pathname = pathname || location.pathname;
            if (!native) return location.origin + pathname;
            var m = /games\/[^\/]+\/(index\.html)?$/.exec(pathname);
            return PUBLIC_SITE + (m ? m[0] : '');
        }
        // the link to put in a shared result: this game's page, without any query or file name
        function shareLink() { return publicUrl(location.pathname).replace(/index\.html$/, ''); }
        return { native: native, platform: platform, site: PUBLIC_SITE, publicUrl: publicUrl, shareLink: shareLink };
    })();

    // ---------- the daily challenges: which day is being played, the archive, and streaks ----------
    // Daily #1 is launch day, 1 January 2027. A game page opened with ?date=YYYY-MM-DD plays that day's puzzles (the
    // archive) instead of today's; the games ask HubDaily.date() rather than the clock, so a date's puzzle is the same
    // whenever it's played. Archive plays save apart from today's (HubDaily.key). Every finished daily is logged here
    // per game and level (hub_daily_log), and streaks come from that log, so archive days count too:
    //   current streak: consecutive days done, up to today (or to yesterday while today is still to play);
    //   longest streak: the most consecutive days done at any time.
    // Before launch the days from 11 Dec 2026 can be played as a preview.
    (function () {
        var LAUNCH = new Date(2027, 0, 1), PREVIEW_FROM = new Date(2026, 11, 11);
        // each daily game's levels, as logged (one '' level for games with a single daily)
        var LEVELS = { trickle: ['easy', 'medium', 'hard'], 'spot-on': ['easy', 'medium', 'hard'], kingdoms: ['easy', 'medium', 'hard'], balance: ['easy', 'medium', 'hard'], 'spot-trio': ['easy', 'medium', 'hard'], stitchwork: ['easy', 'medium', 'hard'], crackword: ['4', '5', '6'], spider: ['1', '2'] };
        var NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard', 4: '4 letters', 5: '5 letters', 6: '6 letters', 1: '1 suit', 2: '2 suits' };
        function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
        function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
        function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
        function days(a, b) { return Math.round((midnight(b) - midnight(a)) / 86400000); }
        function first() { var now = midnight(new Date()); return now < LAUNCH ? PREVIEW_FROM : LAUNCH; }
        var asked = null; try { asked = parse(new URLSearchParams(location.search).get('date')); } catch (e) { /* ignore */ }
        function date() {   // the day being played: a valid archive date, else today
            var now = midnight(new Date());
            return asked && asked >= first() && asked < now ? new Date(asked) : now;
        }
        function isArchive() { return date() < midnight(new Date()); }
        function num(d) { return days(LAUNCH, d || date()) + 1; }
        var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        function short(d) { d = d || date(); return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
        // "Daily #5", "Archive #3 · 3 Jan", or before launch "Preview 18 Dec"
        function title(d) {
            d = d || date(); var n = num(d), arch = d < midnight(new Date());
            if (n < 1) return 'Preview ' + short(d);
            return (arch ? 'Archive #' + n + ' · ' + short(d) : 'Daily #' + n);
        }
        function tag(d) { var n = num(d); return n < 1 ? short(d) : '#' + n; }   // for share text
        function readLog() { try { var o = JSON.parse(HubStorage.getString('hub_daily_log', '{}')); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
        // a finished daily: won (true) or not (false). The first result for a day stands, except a later win
        // replaces a loss only if the loss was never recorded as final (it always is), so: first result stands.
        function log(game, level, won, d) {
            var o = readLog(), g = o[game] = o[game] || {}, l = g[level || ''] = g[level || ''] || {}, k = key(d || date());
            if (l[k] === undefined) { l[k] = won ? 1 : 0; HubStorage.setString('hub_daily_log', JSON.stringify(o)); }
        }
        // Wins from before this log existed (18 Dec 2026): each game's own stats kept a run of days in a row won
        // (streak) ending on its last won day (lastNum, in the game's own day numbers, which dayNo gives for a date).
        // Those days are filled in as won, only where the log has nothing, from the first preview day on.
        function backfill(game, level, lastNum, run, dayNo) {
            if (!(lastNum > 0) || !(run > 0) || typeof dayNo !== 'function') return;
            var now = midnight(new Date()), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayNo(now) - lastNum));
            if (end > now) return;
            var o = readLog(), g = o[game] = o[game] || {}, l = g[level || ''] = g[level || ''] || {}, ch = false;
            for (var i = 0; i < run; i++) {
                var d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
                if (d < PREVIEW_FROM) break;
                if (l[key(d)] === undefined) { l[key(d)] = 1; ch = true; }
            }
            if (ch) HubStorage.setString('hub_daily_log', JSON.stringify(o));
        }
        function result(game, level, d) { var l = (readLog()[game] || {})[level || ''] || {}; var v = l[key(d || date())]; return v === undefined ? null : !!v; }
        function streak(game, level) {
            var l = (readLog()[game] || {})[level || ''] || {}, won = Object.keys(l).filter(function (k) { return l[k] === 1; }).sort();
            var best = 0, run = 0, prev = null;
            won.forEach(function (k) { var d = parse(k); run = prev && days(prev, d) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
            var now = midnight(new Date()), cur = 0, d = l[key(now)] === 1 ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            while (l[key(d)] === 1 && d >= first()) { cur++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); }
            return { current: cur, best: best, played: Object.keys(l).length, won: won.length };
        }
        // ---------- a daily game's own calendar: the days you won or lost, at the level you're playing ----------
        // A game registers with HubDaily.calendar(game, getLevel); a "Your calendar" button then appears in its
        // statistics window. getLevel() gives the level shown ('' for games with one daily). Tapping a day plays it.
        var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        function calendar(game, getLevel) {
            var css = document.createElement('style');
            css.textContent = '.hcal-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 46px; margin-top: 10px; border-radius: 12px; border: 1px solid rgba(120,120,140,0.35); background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }' +
                '.hcal-btn svg, .hcal svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; }' +
                '.hcal-bg { position: fixed; inset: 0; z-index: 9000; background: rgba(10,15,26,0.6); display: none; align-items: center; justify-content: center; padding: max(12px, calc(env(safe-area-inset-top) + 8px)) 12px max(12px, calc(env(safe-area-inset-bottom) + 8px)); }' +
                '.hcal-bg.on { display: flex; }' +
                '.hcal { position: relative; width: 100%; max-width: 400px; max-height: 100%; overflow-y: auto; background: #fffdf8; color: #1f2a37; border-radius: 18px; padding: 20px 16px 16px; font-family: inherit; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }' +
                '.hcal h2 { margin: 0 44px 2px 4px; font-size: 1.3rem; } .hcal .sub { margin: 0 0 10px 4px; color: #5b6472; font-size: 0.9rem; }' +
                '.hcal .x { position: absolute; top: 10px; right: 10px; width: 40px; height: 40px; border: 0; border-radius: 10px; background: rgba(0,0,0,0.06); color: inherit; font-size: 1.1rem; cursor: pointer; }' +
                '.hcal .mon { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 8px; } .hcal .mon b { font-size: 1.02rem; }' +
                '.hcal .mon button { width: 44px; height: 44px; border-radius: 12px; border: 1px solid #d8d2c4; background: #fff; color: inherit; font-size: 1.2rem; cursor: pointer; } .hcal .mon button:disabled { opacity: 0.3; cursor: default; }' +
                '.hcal .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; } .hcal .wd { text-align: center; font-size: 0.72rem; font-weight: 700; color: #5b6472; }' +
                '.hcal .d { position: relative; aspect-ratio: 1; min-height: 38px; border-radius: 10px; border: 1px solid #ddd6c6; background: #fff; color: #1f2a37; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; justify-content: center; text-decoration: none; }' +
                '.hcal .d.off { background: none; border-color: transparent; color: #c9c3b6; } .hcal .d.today { border: 2px solid #5b5fe6; }' +
                '.hcal .d.won { background: #2e8b57; border-color: #2e8b57; color: #fff; } .hcal .d.lost { background: #fde2e1; border-color: #e5484d; color: #a3171c; }' +
                '.hcal .d .m { position: absolute; top: 1px; right: 4px; font-size: 0.62rem; line-height: 1.2; }' +
                '.hcal .key { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 10px 2px 2px; font-size: 0.78rem; color: #5b6472; } .hcal .key i { display: inline-block; width: 12px; height: 12px; border-radius: 4px; margin-right: 5px; vertical-align: -1px; }' +
                '.hcal .sum { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 10px; text-align: center; } .hcal .sum div { background: #f4efe4; border-radius: 12px; padding: 8px 4px; font-size: 1.2rem; font-weight: 800; } .hcal .sum small { display: block; font-size: 0.7rem; font-weight: 500; color: #5b6472; }';
            document.head.appendChild(css);
            var bg = null, month = null, back = null, lv = '';
            function open() {
                lv = getLevel() || ''; back = document.activeElement;
                month = new Date(date().getFullYear(), date().getMonth(), 1);
                if (!bg) {
                    bg = document.createElement('div'); bg.className = 'hcal-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', 'hcalTitle');
                    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
                    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bg.classList.contains('on')) { e.stopPropagation(); close(); } }, true);
                    document.body.appendChild(bg);
                }
                draw(); bg.classList.add('on'); bg.querySelector('.x').focus();
            }
            function close() { bg.classList.remove('on'); if (back && back.focus) back.focus(); }
            function link(d) {
                var today = d.getTime() === midnight(new Date()).getTime();
                return location.pathname + '?mode=daily' + (today ? '' : '&date=' + key(d)) + (lv ? '&level=' + lv : '');
            }
            function draw() {
                var t = midnight(new Date()), f = first(), y = month.getFullYear(), m = month.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
                var canBack = new Date(y, m, 0) >= new Date(f.getFullYear(), f.getMonth(), 1), canNext = new Date(y, m + 1, 1) <= t, k = streak(game, lv), L = (readLog()[game] || {})[lv] || {};
                var h = '<button class="x" aria-label="Close">✕</button><h2 id="hcalTitle">Your calendar</h2><p class="sub">' + (lv ? (NAMES[lv] || lv) + ' · ' : '') + 'tap a day to play it</p>' +
                    '<div class="mon"><button class="pv" aria-label="Previous month"' + (canBack ? '' : ' disabled') + '>‹</button><b>' + MONTHS_LONG[m] + ' ' + y + '</b><button class="nx" aria-label="Next month"' + (canNext ? '' : ' disabled') + '>›</button></div><div class="grid">' +
                    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (w) { return '<span class="wd" aria-hidden="true">' + w + '</span>'; }).join('');
                for (var i = 0; i < lead; i++) h += '<span></span>';
                for (var dd = 1; dd <= dim; dd++) {
                    var d = new Date(y, m, dd), ok = d >= f && d <= t, isT = d.getTime() === t.getTime(), r = L[key(d)];
                    if (!ok) { h += '<span class="d off" aria-hidden="true">' + dd + '</span>'; continue; }
                    var cls = r === 1 ? ' won' : r === 0 ? ' lost' : '', say = r === 1 ? 'won' : r === 0 ? 'lost' : 'not played';
                    h += '<a class="d' + cls + (isT ? ' today' : '') + '" href="' + link(d) + '" aria-label="' + dd + ' ' + MONTHS_LONG[m] + (isT ? ', today' : '') + ', ' + say + '">' + dd +
                        (r === 1 ? '<span class="m" aria-hidden="true">✓</span>' : r === 0 ? '<span class="m" aria-hidden="true">✗</span>' : '') + '</a>';
                }
                h += '</div><div class="key" aria-hidden="true"><span><i style="background:#2e8b57"></i>Won</span><span><i style="background:#fde2e1;border:1px solid #e5484d"></i>Lost</span><span><i style="border:2px solid #5b5fe6"></i>Today</span></div>' +
                    '<div class="sum"><div>' + k.won + '<small>Won</small></div><div>' + k.current + '<small>Streak</small></div><div>' + k.best + '<small>Longest</small></div></div>';
                bg.innerHTML = '<div class="hcal">' + h + '</div>';
                bg.querySelector('.x').onclick = close;
                bg.querySelector('.pv').onclick = function () { month = new Date(y, m - 1, 1); draw(); var b = bg.querySelector('.pv'); (b.disabled ? bg.querySelector('.nx') : b).focus(); };
                bg.querySelector('.nx').onclick = function () { month = new Date(y, m + 1, 1); draw(); var b = bg.querySelector('.nx'); (b.disabled ? bg.querySelector('.pv') : b).focus(); };
            }
            // the button, added to the game's statistics window
            function addButton() {
                var m = document.getElementById('statsModal') || document.getElementById('statsM'); if (!m) return;
                var box = m.querySelector('.modal') || m.firstElementChild; if (!box || box.querySelector('.hcal-btn')) return;
                var b = document.createElement('button'); b.type = 'button'; b.className = 'hcal-btn';
                b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>Your calendar';
                b.addEventListener('click', open);
                var last = box.querySelector('.btn:last-of-type, #statsClose, .modal-close');
                if (last && last.parentNode === box) box.insertBefore(b, last); else box.appendChild(b);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
            return { open: open };
        }
        // the level a calendar link asked for (?level=), if any
        function levelAsked() { try { return new URLSearchParams(location.search).get('level'); } catch (e) { return null; } }
        window.HubDaily = {
            calendar: calendar, levelAsked: levelAsked,
            LAUNCH: LAUNCH, LEVELS: LEVELS, NAMES: NAMES, levels: function (g) { return LEVELS[g] || ['']; },
            date: date, isArchive: isArchive, first: first, backfill: backfill, num: num, title: title, tag: tag, short: short, dateKey: key, parse: parse,
            key: function (k) { return isArchive() ? k + '@archive' : k; },   // storage for an archive play, apart from today's
            log: log, result: result, streak: streak, readLog: readLog,
            // the link for a game's daily on a given date
            url: function (dailyUrl, d) { return dailyUrl + (dailyUrl.indexOf('?') < 0 ? '?' : '&') + 'date=' + key(d); }
        };
    })();

    // Edge to edge (viewport-fit=cover) only on iPhone and iPad, where the safe-area insets keep things clear of the
    // notch and home bar. Newer Android draws such pages behind its navigation bar without always saying how tall it
    // is, which hid the bottom row of keyboards, so there the page stays inside the system bars.
    (function () {
        var ua = navigator.userAgent || '', apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
        if (apple) return;
        var m = document.querySelector('meta[name="viewport"]');
        if (m && /viewport-fit\s*=\s*cover/.test(m.content)) m.setAttribute('content', m.content.replace(/,?\s*viewport-fit\s*=\s*cover/, ''));
    })();

    // Every end-of-game pop-up (win, lose, game over, stuck) gets a ✕ to close it and look at the finished board,
    // unless it has one already. Fizz Drop is left out: its game-over pop-up is the only way to play again.
    (function () {
        var END = /^(win|lose|result|over|end|stuck|out|gameOver)Modal$/;
        function add() {
            if (/\/fizz-drop\//.test(location.pathname)) return;
            var css = document.createElement('style');
            css.textContent = '.hub-x { position: absolute; top: 8px; right: 8px; width: 40px; height: 40px; border: 0; border-radius: 10px; background: rgba(0,0,0,0.06); color: inherit; font: inherit; font-size: 1.1rem; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center; opacity: 0.75; z-index: 2; }' +
                '.hub-x:hover, .hub-x:focus-visible { opacity: 1; }';
            document.head.appendChild(css);
            Array.prototype.forEach.call(document.querySelectorAll('.modal-overlay'), function (ov) {
                if (!END.test(ov.id || '')) return;
                var box = ov.querySelector('.modal, .modal-content') || ov.firstElementChild;
                if (!box || box.querySelector('.modal-x, .hub-x, [data-close]')) return;
                if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
                var x = document.createElement('button');
                x.className = 'hub-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
                x.addEventListener('click', function (e) { e.stopPropagation(); ov.classList.remove('active', 'show', 'open'); });
                box.insertBefore(x, box.firstChild);
            });
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
    })();

    // The height a full-screen game can really use. Some Android browsers count the space under their own toolbar
    // in 100dvh, which pushed the bottom of the keyboard off screen, so games size to --app-h, measured here.
    (function () {
        var root = document.documentElement, last = 0;
        function setH() {
            var v = window.visualViewport, h = Math.round(Math.min(window.innerHeight || 0, v ? v.height * (v.scale || 1) : Infinity));
            if (h > 0 && h !== last) { last = h; root.style.setProperty('--app-h', h + 'px'); }
        }
        setH();
        window.addEventListener('resize', setH);
        window.addEventListener('orientationchange', function () { setTimeout(setH, 250); });
        window.addEventListener('pageshow', setH);
        document.addEventListener('DOMContentLoaded', setH);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', setH);
    })();

    // ---- Seeded RNG (mulberry32) — identical on every device/browser ----
    window.HubRandom = {
        create: function (seed) {
            var a = (Math.floor(Number(seed)) || 1) >>> 0;
            return function () {
                a = (a + 0x6D2B79F5) >>> 0;
                var t = a;
                t = Math.imul(t ^ (t >>> 15), t | 1);
                t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        },
        // Unbiased Fisher-Yates using a supplied random function
        shuffle: function (arr, rnd) {
            var a = arr.slice();
            for (var i = a.length - 1; i > 0; i--) {
                var j = Math.floor(rnd() * (i + 1));
                var t = a[i]; a[i] = a[j]; a[j] = t;
            }
            return a;
        }
    };

    // ---- Pause helper: call HubPause.onChange(fn(paused)) — fires on tab hide/show ----
    var listeners = [];
    window.HubPause = {
        onChange: function (fn) { listeners.push(fn); },
        isHidden: function () { return document.hidden; }
    };
    document.addEventListener('visibilitychange', function () {
        listeners.forEach(function (fn) { try { fn(document.hidden); } catch (e) { /* ignore */ } });
    });
    window.addEventListener('pagehide', function () {
        listeners.forEach(function (fn) { try { fn(true); } catch (e) { /* ignore */ } });
    });

    // ---- Keep the phone's swipe-from-the-edge "back" gesture out of a play area ----
    // Games where you drag things call HubNoSwipeBack(theirPlayArea). Leaving is what the ‹ button is for.
    window.HubNoSwipeBack = function (el, opts) {
        opts = opts || {};
        var EDGE = 30, start = null;
        if (el) {
            // iOS Safari: a touch that starts right at the screen edge won't begin the back swipe. Stopping it also
            // stops the tap's click, so a tap there is passed on by hand.
            el.addEventListener('touchstart', function (e) {
                var t = e.touches[0]; start = null;
                if (!t || e.touches.length > 1) return;
                if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) { e.preventDefault(); start = { x: t.clientX, y: t.clientY, target: e.target }; }
            }, { passive: false });
            el.addEventListener('touchend', function (e) {
                var t = e.changedTouches[0], s0 = start; start = null;
                if (s0 && t && Math.abs(t.clientX - s0.x) < 10 && Math.abs(t.clientY - s0.y) < 10 && s0.target && s0.target.click) s0.target.click();
            });
        }
        // anything that still goes "back" (Android's gesture, a mouse's back button) stays in the game
        try {
            if (!history.state || !history.state.hubStay) history.pushState({ hubStay: 1 }, '');
            window.addEventListener('popstate', function () { history.pushState({ hubStay: 1 }, ''); if (opts.onBlocked) opts.onBlocked(); });
        } catch (e) { /* ignore */ }
    };

    // ---- Remember which games you play (for the dashboard's "Jump back in" and suggestions) ----
    // hub_plays: { slug: { n: times opened, last: time last opened } }. Stays on this device, like everything else.
    try {
        var m = location.pathname.match(/\/games\/([\w-]+)\//);
        if (m) {
            var plays = JSON.parse(HubStorage.getString('hub_plays', '{}')) || {};
            var rec = plays[m[1]] && typeof plays[m[1]] === 'object' ? plays[m[1]] : { n: 0, last: 0 };
            rec.n = (rec.n | 0) + 1; rec.last = Date.now(); plays[m[1]] = rec;
            HubStorage.setString('hub_plays', JSON.stringify(plays));
        }
    } catch (e) { /* ignore */ }

    // ---- Anonymous play statistics ----
    // So we can see which games people enjoy and come back to. What's sent: which game was opened, how long it was
    // played (time on screen), dailies finished and the furthest level reached, the app version, and whether it's
    // the website or the installed app. Each phone gets a random ID (not linked to anything about the player) so we
    // can tell whether people come back. No names, no emails, no IP addresses (PostHog is told to drop them), no
    // cookies, no recordings. Players can switch it off on the privacy page (hub_stats_off).
    // Events wait in this phone's storage (hub_stats_q) until they're sent, so offline play still counts.
    var STATS_KEY = 'phc_mDKAiAznRQD5rjeuqeTHewGHcFZomn2rio2Wad2gcDPj', STATS_URL = 'https://eu.i.posthog.com/batch/';
    window.HUB_VERSION = '1.70.0';
    function uuid() {
        try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* fall through */ }
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
    }
    function statsOn() { return HubStorage.getString('hub_stats_off', '') !== 'true'; }
    // only the real site (and the app) report; tests on this computer and copies opened from files don't
    function statsLive() { return HubApp.native || (/^https:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)); }
    function anonId() { var id = HubStorage.getString('hub_anon_id', ''); if (!id) { id = uuid(); HubStorage.setString('hub_anon_id', id); } return id; }
    function readQ() { try { var q = JSON.parse(HubStorage.getString('hub_stats_q', '[]')); return Array.isArray(q) ? q : []; } catch (e) { return []; } }
    function writeQ(q) { HubStorage.setString('hub_stats_q', JSON.stringify(q.slice(-400))); }
    // how the last send went, for the check on the privacy page: { at, ok, why }
    function noteSend(ok, why) { HubStorage.setString('hub_stats_last', JSON.stringify({ at: Date.now(), ok: ok, why: why || '' })); }
    var sending = 0;
    function flush(keepalive) {
        // a send that never answered (the page was frozen, say) doesn't block the next one for long
        if (sending && Date.now() - sending < 15000) return;
        if (!statsOn() || !statsLive() || (navigator.onLine === false)) return;
        var q = readQ(); if (!q.length) return;
        var batch = q.slice(0, 50), ids = batch.map(function (e) { return e.uuid; });
        sending = Date.now();
        try {
            fetch(STATS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: !!keepalive,
                body: JSON.stringify({ api_key: STATS_KEY, batch: batch }) })
                .then(function (r) {
                    sending = 0; noteSend(r.ok, r.ok ? '' : 'status ' + r.status);
                    if (!r.ok) return;
                    // take the sent ones off the queue, then send the next lot
                    writeQ(readQ().filter(function (e) { return ids.indexOf(e.uuid) < 0; }));
                    if (readQ().length) setTimeout(flush, 500);
                }, function (err) { sending = 0; noteSend(false, (err && err.message) || 'network error'); });
        } catch (e) { sending = 0; noteSend(false, e.message); }
    }
    var platform = (function () {
        try { if (window.Capacitor && window.Capacitor.getPlatform) return window.Capacitor.getPlatform(); } catch (e) { /* ignore */ }
        try { if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return 'installed'; } catch (e) { /* ignore */ }
        return 'web';
    })();
    window.HubStats = {
        enabled: statsOn,
        // record one event; properties must never hold anything about the player
        track: function (event, props) {
            if (!statsOn()) return;
            var p = { distinct_id: anonId(), $process_person_profile: false, $geoip_disable: true, $ip: null,
                app_version: window.HUB_VERSION, platform: platform, tester: HubStorage.getString('hub_tester', '') === 'true' };
            p.platform = HubApp.platform;   // web, ios or android
            for (var k in (props || {})) p[k] = props[k];
            var q = readQ(); q.push({ event: event, uuid: uuid(), timestamp: new Date().toISOString(), properties: p }); writeQ(q);
        },
        flush: flush,
        // for the check on the privacy page
        status: function () { var last = null; try { last = JSON.parse(HubStorage.getString('hub_stats_last', 'null')); } catch (e) { /* ignore */ } return { waiting: readQ().length, last: last, live: statsLive() }; },
        setEnabled: function (on) {
            HubStorage.setString('hub_stats_off', on ? 'false' : 'true');
            // switching off also throws away anything not yet sent
            if (!on) HubStorage.remove('hub_stats_q');
        }
    };
    // on a game page: that it was opened, and on leaving, how long it was actually on screen
    try {
        var gm = location.pathname.match(/\/games\/([\w-]+)\//);
        if (gm && gm[1] !== 'cards') {
            var game = gm[1], shown = 0, since = document.hidden ? 0 : Date.now(), reported = 0;
            window.HubStats.track('game_opened', { game: game });
            var report = function () {
                if (since) { shown += Date.now() - since; since = 0; }
                var secs = Math.round((shown - reported) / 1000);
                if (secs >= 3) { reported = shown; window.HubStats.track('game_played', { game: game, seconds: Math.min(secs, 4 * 3600) }); }
                flush(true);
            };
            document.addEventListener('visibilitychange', function () { if (document.hidden) report(); else since = Date.now(); });
            window.addEventListener('pagehide', report);
        }
    } catch (e) { /* ignore */ }
    // keep trying: when we come online, come back to the page, or every 20 seconds while anything is waiting
    window.addEventListener('online', function () { flush(); });
    window.addEventListener('pageshow', function () { setTimeout(flush, 800); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(flush, 800); });
    setInterval(function () { if (readQ().length) flush(); }, 20000);
    setTimeout(flush, 1500);

    // ---- Register service worker (PWA / offline). Safe no-op where unsupported or on file:// ----
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !HubApp.native) {
        window.addEventListener('load', function () {
            var base = (document.querySelector('meta[name="hub-root"]') || {}).content || './';
            navigator.serviceWorker.register(base + 'sw.js').catch(function () { /* ignore */ });
        });
    }

    // Buttons that throw away a game in progress (New game, Restart, a new word that breaks a streak) take two taps:
    // the first turns the button red and asks again, and it goes back to normal after 3 seconds. Use it as
    //   onclick="if (HubTapTwice(this, gameInProgress, 'Tap again for a new game')) newGame()"
    // `needed` can be true/false or a function; when it's false the button works with one tap as usual.
    window.HubTapTwice = function (btn, needed, label) {
        if (typeof needed === 'function') needed = needed();
        if (!needed || !btn) { if (btn) disarm(btn); return true; }
        if (btn.dataset.hubArmed === '1') { disarm(btn); return true; }
        btn.dataset.hubArmed = '1'; btn.dataset.hubWas = btn.innerHTML;
        btn.dataset.hubStyle = btn.getAttribute('style') || '';
        btn.textContent = label || 'Tap again to confirm';
        btn.style.background = '#d6453d'; btn.style.color = '#fff'; btn.style.borderColor = '#d6453d';
        clearTimeout(btn._hubArmT); btn._hubArmT = setTimeout(function () { disarm(btn); }, 3000);
        return false;
    };
    function disarm(btn) {
        clearTimeout(btn._hubArmT);
        if (btn.dataset.hubArmed !== '1') return;
        btn.dataset.hubArmed = ''; btn.innerHTML = btn.dataset.hubWas || btn.innerHTML;
        if (btn.dataset.hubStyle) btn.setAttribute('style', btn.dataset.hubStyle); else btn.removeAttribute('style');
    }
})();
