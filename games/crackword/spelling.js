/* British or American spelling for Crackword and Fourfold (hub-wide setting "hub_spelling": 'uk' or 'us').
   Word lists come from words.js; definitions from definitions.js are in American spelling and are switched here. */
(function () {
    'use strict';
    var UK = [[/\bfavor/g, 'favour'], [/\bcolor/g, 'colour'], [/\blabor/g, 'labour'], [/\bhonor/g, 'honour'], [/\bbehavior/g, 'behaviour'], [/\bneighbor/g, 'neighbour'],
        [/\bharbor/g, 'harbour'], [/\bhumor/g, 'humour'], [/\bflavor/g, 'flavour'], [/\bcenter/g, 'centre'], [/\btheater/g, 'theatre'], [/\bliter\b/g, 'litre'],
        [/\bgray/g, 'grey'], [/\bjewelry/g, 'jewellery'], [/\bdefense/g, 'defence'], [/\boffense/g, 'offence'], [/\bmovie/g, 'film'], [/\borganiz/g, 'organis'],
        [/\brecogniz/g, 'recognis'], [/\brealiz/g, 'realis'], [/\banalyz/g, 'analys'], [/\bmold/g, 'mould'], [/\bplow/g, 'plough'], [/\btraveled/g, 'travelled'],
        [/\bcatalog\b/g, 'catalogue'], [/\bpajama/g, 'pyjama'], [/\baluminum/g, 'aluminium'], [/\bcookie/g, 'biscuit'], [/\bfiber/g, 'fibre'], [/\bcozy/g, 'cosy']];
    function get() { var v = window.HubStorage ? window.HubStorage.getString('hub_spelling', 'uk') : 'uk'; return v === 'us' ? 'us' : 'uk'; }
    function set(v) { if (window.HubStorage) window.HubStorage.setString('hub_spelling', v === 'us' ? 'us' : 'uk'); }
    // answers and accepted guesses for one word length in the chosen spelling
    function lists(n, sp) {
        var W = window.CRACKWORD_WORDS[n], side = (sp || get()) === 'us' ? 'US' : 'UK';
        var answers = W.a.split(' ').concat((W['a' + side] || '').split(' ')).filter(Boolean), valid = {};
        [W.g, W['g' + side] || ''].forEach(function (s) { s.split(' ').forEach(function (w) { if (w) valid[w] = 1; }); });
        answers.forEach(function (w) { valid[w] = 1; });
        return { answers: answers, valid: valid };
    }
    // text in the chosen spelling
    function text(t, sp) {
        t = String(t || '').replace(/`/g, "'");
        return (sp || get()) === 'us' ? t : UK.reduce(function (a, r) { return a.replace(r[0], r[1]); }, t);
    }
    window.CrackSpelling = { get: get, set: set, lists: lists, text: text };
})();

/* Daily words for Crackword and Fourfold: the same for everyone, taken only from words spelt the same in British
   and American English, each list in a fixed shuffle. Daily #1 is 11 December 2026. Changing words.js or the
   shuffles below changes the words of coming days. */
(function () {
    'use strict';
    var W = window.CRACKWORD_WORDS, EPOCH = new Date(2026, 11, 11), cache = {};
    function dayNo(d) { d = d || (window.HubDaily ? window.HubDaily.date() : new Date()); var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((a - EPOCH) / 86400000) + 1; }
    function shuffled(n, seed, k1, k2) {
        var key = n + ':' + seed; if (cache[key]) return cache[key];
        var list = W[n].a.split(' ').filter(Boolean).sort(), a = seed >>> 0;
        for (var i = list.length - 1; i > 0; i--) { a = (Math.imul(a ^ (a >>> k1), k2) + 12345) >>> 0; var j = a % (i + 1); var t = list[i]; list[i] = list[j]; list[j] = t; }
        return (cache[key] = list);
    }
    function at(L, i) { return L[((i % L.length) + L.length) % L.length]; }
    function crackword(n, day) { return at(shuffled(n, n * 40503 + 977, 13, 1597334677), (day || dayNo()) - 1); }
    // four different words, never that day's 5-letter Crackword word
    function fourfold(day) {
        day = day || dayNo();
        var L = shuffled(5, 777767, 15, 2246822519), avoid = crackword(5, day), out = [], i = (day - 1) * 4;
        while (out.length < 4) { var w = at(L, i++); if (w !== avoid && out.indexOf(w) < 0) out.push(w); }
        return out;
    }
    window.CrackDaily = { dayNo: dayNo, crackword: crackword, fourfold: fourfold };
})();
