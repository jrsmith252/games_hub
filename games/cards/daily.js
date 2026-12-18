/* The card games' daily deal: one deal a day, the same for everyone, proved winnable in advance
   (daily-deals.js; Spider uses its own checked 2-suit deals). Daily #1 is 11 December 2026.
   Each game keeps its daily game and stats apart from practice ('<game>_dstate', '<game>_dstats'),
   and '<game>_dailyrec' records today's win for the hub's Daily page.
   A game can have levels in its daily (Spider: 1 suit and 2 suits): each has its own deal and saved game,
   the daily opens at the first not done today, and '<game>_dailyrec' then holds { day, levels: { id: win } }. */
(function () {
    'use strict';
    var S = window.HubStorage, EPOCH = new Date(2026, 11, 11);
    function dayNo() { var d = window.HubDaily ? HubDaily.date() : new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((a - EPOCH) / 86400000) + 1; }
    function $(id) { return document.getElementById(id); }
    function fmt(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60); t %= 60; return m + ':' + (t < 10 ? '0' : '') + t; }
    function untilMidnight() { var d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), min = Math.max(1, Math.round((m - d) / 60000)); return (min >= 60 ? Math.floor(min / 60) + 'h ' : '') + (min % 60) + 'm'; }

    // The card games' dailies are switched off for now (a card game can't really be lost, only left unfinished).
    // With ENABLED false there's no Daily / Practice switch and every game is a practice deal; the code stays for later.
    var ENABLED = false;
    window.CardDaily = function (game, title, levels) {
        var q = null; try { q = new URLSearchParams(location.search).get('mode'); } catch (e) { /* ignore */ }
        var D = { today: dayNo() };
        D.on = ENABLED && (q === 'daily' ? true : q === 'free' ? false : S.getString(game + '_mode', 'free') === 'daily');
        D.levels = levels || [];   // [{ id: '1', name: '1 suit' }, ...]
        D.stateKey = function () { return D.on ? HubDaily.key(game + '_dstate' + (D.levels.length ? '_' + D.level : '')) : game + '_state'; };
        D.statsKey = function () { return game + (D.on ? '_dstats' : '_stats'); };
        D.seed = function () { var L = (window.CARD_DAILY || {})[game]; return L && L.length ? L[(D.today - 1) % L.length] : 1; };
        function recAll() { var o = null; try { o = JSON.parse(S.getString(HubDaily.key(game + '_dailyrec'), 'null')); } catch (e) { /* ignore */ } return o && o.day === D.today ? o : null; }
        // today's win: at this level (or the given one) when the daily has levels
        D.rec = function (lv) {
            var o = recAll(); if (!o) return null;
            if (!D.levels.length) return o.won ? o : null;
            if (!o.levels) return o.won && (lv || D.level) === D.legacy ? o : null;   // won before the daily had levels
            return o.levels[lv || D.level] || null;
        };
        D.firstLevel = function () { for (var i = 0; i < D.levels.length; i++) if (!D.rec(D.levels[i].id)) return D.levels[i].id; return D.levels.length ? D.levels[0].id : null; };
        D.nextLevel = function () { for (var i = 0; i < D.levels.length; i++) if (D.levels[i].id !== D.level && !D.rec(D.levels[i].id)) return D.levels[i].id; return null; };
        D.levelName = function (id) { for (var i = 0; i < D.levels.length; i++) if (D.levels[i].id === (id || D.level)) return D.levels[i].name; return ''; };
        D.levelShort = function (id) { for (var i = 0; i < D.levels.length; i++) if (D.levels[i].id === (id || D.level)) return D.levels[i].short || D.levels[i].name; return ''; };
        D.level = D.firstLevel();
        D.setLevel = function (id) { D.level = id; D.paint(); D.winNote(); };
        D.set = function (on) { D.on = on; S.setString(game + '_mode', on ? 'daily' : 'free'); if (on && D.levels.length) D.level = D.firstLevel(); D.paint(); D.winNote(); };
        // every daily deal is winnable, so the daily's header line doesn't need to say so
        D.sub = function (el) { if (D.on && el) el.textContent = HubDaily.title() + ' · ' + el.textContent.replace(/^(Winnable|Random) deal · /, '').replace(/ · (winnable|random deal)/, ''); };

        // a Daily | Practice switch under the header, as in the other daily games; New deal only in practice
        var css = document.createElement('style');
        css.textContent = '.mode-row { flex: none; display: flex; justify-content: center; padding: 8px 10px 2px; }' +
            '.mode-seg { display: inline-flex; background: rgba(0,0,0,0.22); border-radius: 12px; padding: 3px; }' +
            '.mode-seg button { border: 0; background: none; font: inherit; font-weight: 700; font-size: 0.9rem; color: rgba(255,255,255,0.8); padding: 0 16px; min-height: 34px; border-radius: 9px; cursor: pointer; }' +
            '.mode-row { gap: 8px; flex-wrap: wrap; } .lv-seg[hidden], .mode-seg[hidden] { display: none; } .mode-seg button { white-space: nowrap; }' +
            '.mode-seg button[aria-pressed="true"] { background: #fff; color: #123d2a; box-shadow: 0 1px 3px rgba(0,0,0,0.25); }' +
            '.title-block { min-width: 0; } #sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; display: block; }' +
            '.ctrl[hidden], .btn[hidden] { display: none !important; } .daily-note { margin: 4px 0 10px; } .daily-note p { margin: 0 0 8px; }';
        document.head.appendChild(css);
        var row = document.createElement('div');
        row.className = 'mode-row';
        row.innerHTML = '<div class="mode-seg" role="group" aria-label="Mode"><button data-daily="1">Daily</button><button data-daily="0">Practice</button></div>' +
            (D.levels.length ? '<div class="mode-seg lv-seg" role="group" aria-label="Level"></div>' : '');
        // with the daily off, only a game with its own choices in the row (Spider's 1 | 2 | 4 suits) keeps it
        if (!ENABLED) row.querySelector('.mode-seg').hidden = true;
        var hdr = document.querySelector('header'); if (hdr && (ENABLED || (levels && levels.length))) hdr.parentNode.insertBefore(row, hdr.nextSibling);
        var onToggle = null, onLevel = null;
        D.onToggle = function (fn) { onToggle = fn; };
        D.onLevel = function (fn) { onLevel = fn; };
        row.addEventListener('click', function (e) {
            var b = e.target.closest('button'); if (!b) return;
            if (b.dataset.lv) { if (b.dataset.lv !== D.level && onLevel) onLevel(b.dataset.lv); return; }
            if (b.dataset.plv) { if (D.practice && b.dataset.plv !== D.practice.current()) D.practice.pick(b.dataset.plv); return; }
            var on = b.dataset.daily === '1'; if (on !== D.on && onToggle) onToggle(on);
        });
        D.paint = function () {
            var all = D.levels.length ? D.levels.every(function (l) { return D.rec(l.id); }) : !!D.rec(), bs = row.querySelectorAll('[data-daily]'), r = all;
            bs[0].textContent = 'Daily' + (r ? ' ✓' : '');
            var lv = row.querySelector('.lv-seg');
            // the level switch: the daily's levels in the daily; the game's own choice (D.practice) in practice
            if (lv) {
                var P = D.practice, list = D.on ? D.levels : P ? P.levels : [];
                lv.hidden = !list.length;
                lv.innerHTML = list.map(function (l) {
                    var done = D.on && D.rec(l.id), on = D.on ? l.id === D.level : l.id === P.current();
                    return '<button ' + (D.on ? 'data-lv' : 'data-plv') + '="' + l.id + '" aria-pressed="' + on + '" aria-label="' + l.name + (done ? ', solved today' : '') + '">' + (l.btn || l.name) + (done ? ' ✓' : '') + '</button>';
                }).join('');
            } bs[0].setAttribute('aria-pressed', D.on ? 'true' : 'false');
            bs[0].setAttribute('aria-label', 'Today\'s daily deal' + (r ? ', solved' : ''));
            bs[1].setAttribute('aria-pressed', D.on ? 'false' : 'true');
            if ($('newBtn')) $('newBtn').hidden = D.on;
            if ($('menuNew')) $('menuNew').hidden = D.on;
        };
        // a win in the daily: record it (the first one counts), and say so in the win pop-up
        D.markWon = function (ms, moves) {
            if (!D.on) return setTimeout(D.winNote, 0);
            HubDaily.log(game, D.levels.length ? D.level : '', true);   // the archive and streaks (shared/hub.js)
            var win = { day: D.today, won: true, time: ms, moves: moves };
            if (D.levels.length) {
                if (!D.rec()) { var o = recAll() || { day: D.today }; if (!o.levels) { var old = o.won && D.legacy ? o : null; o = { day: D.today, levels: {} }; if (old) o.levels[D.legacy] = { day: old.day, won: true, time: old.time, moves: old.moves }; } o.levels[D.level] = win; S.setString(HubDaily.key(game + '_dailyrec'), JSON.stringify(o)); }
            } else if (!D.rec()) S.setString(HubDaily.key(game + '_dailyrec'), JSON.stringify(win));
            D.paint(); setTimeout(D.winNote, 0);
        };
        D.winNote = function () {
            var m = $('winModal') || $('endModal'); if (!m) return;
            var box = m.querySelector('.modal'), first = box && box.querySelector('.btn:not(#dailyShare)'), note = $('dailyNote');
            if (first && !first.dataset.label) first.dataset.label = first.textContent;
            if (!D.on || !D.rec()) { if (note) note.remove(); if (first && first.dataset.label) first.textContent = first.dataset.label; return; }
            var r = D.rec();
            if (!note) { note = document.createElement('div'); note.id = 'dailyNote'; note.className = 'daily-note'; first.parentNode.insertBefore(note, first); }
            var lvName = D.levels.length ? ' (' + D.levelName() + ')' : '', nx = D.nextLevel();
            var ks = HubDaily.streak(game, D.levels.length ? D.level : '');
            note.innerHTML = '<p><b>' + HubDaily.title() + lvName + ' solved' + (r ? ' in ' + fmt(r.time) : '') + '.</b> Day streak ' + ks.current + (ks.best > ks.current ? ' (longest ' + ks.best + ')' : '') + '. ' + (nx ? 'The ' + D.levelShort(nx) + ' daily is next.' : HubDaily.isArchive() ? '' : 'A new deal in ' + untilMidnight() + '.') + '</p>' +
                '<button class="btn secondary" id="dailyShare">Share result</button>';
            $('dailyShare').onclick = function () {
                var text = title + ' daily ' + HubDaily.tag() + lvName + ' ✓ ' + (r ? fmt(r.time) + ' · ' + r.moves + ' moves' : '') + '\n' + HubApp.shareLink();
                if (navigator.share) { navigator.share({ text: text }).catch(function () { /* cancelled */ }); return; }
                try { navigator.clipboard.writeText(text).then(function () { var t = $('toast'); if (t) { t.textContent = 'Copied to clipboard'; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); } }); } catch (e) { /* ignore */ }
            };
            if (first) first.textContent = nx ? 'Play the ' + D.levelShort(nx) + ' daily' : 'Practise a new deal';
        };
        // in the daily, a stats row shows day streaks from the shared log (archive days count) instead of win runs
        D.fix = function (st, lv) {
            if (!D.on || !st) return st;
            lv = lv !== undefined ? lv : D.levels.length ? D.level : '';
            if (D.levels.length && !D.levels.some(function (l) { return l.id === lv; })) return st;
            var k = HubDaily.streak(game, lv); return Object.assign({}, st, { streak: k.current, best: k.best });
        };
        // left open past midnight: move on to the new day's deal
        D.onNewDay = function (cb) {
            document.addEventListener('visibilitychange', function () { if (!document.hidden && dayNo() !== D.today) { D.today = dayNo(); D.level = D.firstLevel(); D.paint(); if (D.on) cb(); } });
        };
        return D;
    };
})();
