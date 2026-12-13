/* The card games' daily deal: one deal a day, the same for everyone, proved winnable in advance
   (daily-deals.js; Spider uses its own checked 2-suit deals). Daily #1 is 11 December 2026.
   Each game keeps its daily game and stats apart from free play ('<game>_dstate', '<game>_dstats'),
   and '<game>_dailyrec' records today's win for the hub's Daily page. */
(function () {
    'use strict';
    var S = window.HubStorage, EPOCH = new Date(2026, 11, 11);
    function dayNo() { var d = new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((a - EPOCH) / 86400000) + 1; }
    function $(id) { return document.getElementById(id); }
    function fmt(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60); t %= 60; return m + ':' + (t < 10 ? '0' : '') + t; }
    function untilMidnight() { var d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), min = Math.max(1, Math.round((m - d) / 60000)); return (min >= 60 ? Math.floor(min / 60) + 'h ' : '') + (min % 60) + 'm'; }

    window.CardDaily = function (game, title) {
        var q = null; try { q = new URLSearchParams(location.search).get('mode'); } catch (e) { /* ignore */ }
        var D = { today: dayNo() };
        D.on = q === 'daily' ? true : q === 'free' ? false : S.getString(game + '_mode', 'free') === 'daily';
        D.stateKey = function () { return game + (D.on ? '_dstate' : '_state'); };
        D.statsKey = function () { return game + (D.on ? '_dstats' : '_stats'); };
        D.seed = function () { var L = (window.CARD_DAILY || {})[game]; return L && L.length ? L[(D.today - 1) % L.length] : 1; };
        D.rec = function () { var o = null; try { o = JSON.parse(S.getString(game + '_dailyrec', 'null')); } catch (e) { /* ignore */ } return o && o.day === D.today ? o : null; };
        D.set = function (on) { D.on = on; S.setString(game + '_mode', on ? 'daily' : 'free'); D.paint(); D.winNote(); };
        D.sub = function (el) { if (D.on && el) el.textContent = 'Daily #' + D.today + ' · ' + el.textContent; };

        // the bottom bar: "Daily" in free play, "Free play" in the daily; New deal only in free play
        D.paint = function () {
            var b = $('dailyBtn'); if (!b) return;
            var r = D.rec();
            b.lastChild.textContent = D.on ? 'Free play' : 'Daily' + (r ? ' ✓' : '');
            b.classList.toggle('go', !D.on && !r);
            b.setAttribute('aria-label', D.on ? 'Back to free play' : 'Today\'s daily deal' + (r ? ', solved' : ''));
            if ($('newBtn')) $('newBtn').hidden = D.on;
            if ($('menuNew')) $('menuNew').hidden = D.on;
        };
        // a win in the daily: record it (the first one counts), and say so in the win pop-up
        D.markWon = function (ms, moves) {
            if (!D.on) return setTimeout(D.winNote, 0);
            if (!D.rec()) S.setString(game + '_dailyrec', JSON.stringify({ day: D.today, won: true, time: ms, moves: moves }));
            D.paint(); setTimeout(D.winNote, 0);
        };
        D.winNote = function () {
            var m = $('winModal') || $('endModal'); if (!m) return;
            var box = m.querySelector('.modal'), first = box && box.querySelector('.btn:not(#dailyShare)'), note = $('dailyNote');
            if (first && !first.dataset.label) first.dataset.label = first.textContent;
            if (!D.on || !D.rec()) { if (note) note.remove(); if (first && first.dataset.label) first.textContent = first.dataset.label; return; }
            var r = D.rec();
            if (!note) { note = document.createElement('div'); note.id = 'dailyNote'; note.className = 'daily-note'; first.parentNode.insertBefore(note, first); }
            note.innerHTML = '<p><b>Daily #' + D.today + ' solved' + (r ? ' in ' + fmt(r.time) : '') + '.</b> A new deal in ' + untilMidnight() + '.</p>' +
                '<button class="btn secondary" id="dailyShare">Share result</button>';
            $('dailyShare').onclick = function () {
                var text = title + ' daily #' + D.today + ' ✓ ' + (r ? fmt(r.time) + ' · ' + r.moves + ' moves' : '') + '\n' + location.href.split('#')[0].split('?')[0].replace(/index\.html$/, '');
                if (navigator.share) { navigator.share({ text: text }).catch(function () { /* cancelled */ }); return; }
                try { navigator.clipboard.writeText(text).then(function () { var t = $('toast'); if (t) { t.textContent = 'Copied to clipboard'; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 1800); } }); } catch (e) { /* ignore */ }
            };
            if (first) first.textContent = 'Play a free deal';
        };
        // left open past midnight: move on to the new day's deal
        D.onNewDay = function (cb) {
            document.addEventListener('visibilitychange', function () { if (!document.hidden && dayNo() !== D.today) { D.today = dayNo(); D.paint(); if (D.on) cb(); } });
        };
        return D;
    };
})();
