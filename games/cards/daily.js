/* The card games' daily deal: one deal a day, the same for everyone, proved winnable in advance
   (daily-deals.js; Spider uses its own checked 2-suit deals). Daily #1 is 11 December 2026.
   Each game keeps its daily game and stats apart from practice ('<game>_dstate', '<game>_dstats'),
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
        // every daily deal is winnable, so the daily's header line doesn't need to say so
        D.sub = function (el) { if (D.on && el) el.textContent = 'Daily #' + D.today + ' · ' + el.textContent.replace(/^(Winnable|Random) deal · /, '').replace(/ · (winnable|random deal)/, ''); };

        // a Daily | Practice switch under the header, as in the other daily games; New deal only in practice
        var css = document.createElement('style');
        css.textContent = '.mode-row { flex: none; display: flex; justify-content: center; padding: 8px 10px 2px; }' +
            '.mode-seg { display: inline-flex; background: rgba(0,0,0,0.22); border-radius: 12px; padding: 3px; }' +
            '.mode-seg button { border: 0; background: none; font: inherit; font-weight: 700; font-size: 0.9rem; color: rgba(255,255,255,0.8); padding: 0 16px; min-height: 34px; border-radius: 9px; cursor: pointer; }' +
            '.mode-seg button[aria-pressed="true"] { background: #fff; color: #123d2a; box-shadow: 0 1px 3px rgba(0,0,0,0.25); }' +
            '#sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; display: block; }' +
            '.ctrl[hidden], .btn[hidden] { display: none !important; } .daily-note { margin: 4px 0 10px; } .daily-note p { margin: 0 0 8px; }';
        document.head.appendChild(css);
        var row = document.createElement('div');
        row.className = 'mode-row';
        row.innerHTML = '<div class="mode-seg" role="group" aria-label="Mode"><button data-daily="1">Daily</button><button data-daily="0">Practice</button></div>';
        var hdr = document.querySelector('header'); if (hdr) hdr.parentNode.insertBefore(row, hdr.nextSibling);
        var onToggle = null;
        D.onToggle = function (fn) { onToggle = fn; };
        row.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var on = b.dataset.daily === '1'; if (on !== D.on && onToggle) onToggle(on); });
        D.paint = function () {
            var r = D.rec(), bs = row.querySelectorAll('button');
            bs[0].textContent = 'Daily' + (r ? ' ✓' : ''); bs[0].setAttribute('aria-pressed', D.on ? 'true' : 'false');
            bs[0].setAttribute('aria-label', 'Today\'s daily deal' + (r ? ', solved' : ''));
            bs[1].setAttribute('aria-pressed', D.on ? 'false' : 'true');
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
            if (first) first.textContent = 'Practise a new deal';
        };
        // left open past midnight: move on to the new day's deal
        D.onNewDay = function (cb) {
            document.addEventListener('visibilitychange', function () { if (!document.hidden && dayNo() !== D.today) { D.today = dayNo(); D.paint(); if (D.on) cb(); } });
        };
        return D;
    };
})();
