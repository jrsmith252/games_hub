/* Grapevine: the rules, the solver and the village maker. Shared by the game page and the tools.

   A village of people, each friends with a few others. Everyone has a number: how many friends must tell them the
   rumour before they believe it. You whisper it to a few people yourself; they believe it straight away. Then, day by
   day, anyone with enough believing friends starts believing too. Get the whole village believing, using no more
   whispers than you're allowed.
   Some people won't listen to you (a closed door): they can only hear it from friends. Some puzzles have a deadline:
   everyone must believe by the end of a given day.

   Village: { n, x: [n], y: [n] (positions in a 600 x 760 box), need: [n], deaf: [n] 0/1, links: [[a, b]],
              whispers (the fewest that work), days (deadline, 0 = none) } */
(function (root) {
    'use strict';
    var BOX_W = 600, BOX_H = 760;

    function friends(v) { var f = []; for (var i = 0; i < v.n; i++) f.push([]); v.links.forEach(function (l) { f[l[0]].push(l[1]); f[l[1]].push(l[0]); }); return f; }

    // ---------- spreading ----------
    // returns { day: [n] the day each person came to believe (0 = whispered, -1 = never), days: how many days it ran, all }
    function spread(v, seeds, fr) {
        fr = fr || friends(v);
        var day = new Array(v.n).fill(-1), d = 0;
        seeds.forEach(function (s) { day[s] = 0; });
        for (;;) {
            var news = [];
            for (var i = 0; i < v.n; i++) {
                if (day[i] >= 0) continue;
                var heard = 0; for (var k = 0; k < fr[i].length; k++) if (day[fr[i][k]] >= 0) heard++;
                if (heard >= v.need[i]) news.push(i);
            }
            if (!news.length) break;
            d++; news.forEach(function (i) { day[i] = d; });
        }
        var all = day.every(function (x) { return x >= 0; });
        if (all && v.days && d > v.days) all = false;
        return { day: day, days: d, all: all };
    }
    function wins(v, seeds, fr) {
        if (seeds.some(function (s) { return v.deaf[s]; })) return false;
        return spread(v, seeds, fr).all;
    }

    // ---------- solving: fewest whispers, and every way to do it with that many ----------
    function solve(v, maxK, limit) {
        var fr = friends(v), can = []; for (var i = 0; i < v.n; i++) if (!v.deaf[i]) can.push(i);
        maxK = maxK || 6; limit = limit || 1000;
        for (var k = 1; k <= maxK; k++) {
            var found = [], pick = [];
            (function rec(start) {
                if (found.length >= limit) return;
                if (pick.length === k) { if (wins(v, pick, fr)) found.push(pick.slice()); return; }
                for (var j = start; j < can.length; j++) { pick.push(can[j]); rec(j + 1); pick.pop(); }
            })(0);
            if (found.length) return { k: k, ways: found };
        }
        return { k: -1, ways: [] };
    }

    // ---------- making villages ----------
    var LEVELS = {
        intro: { n: [6, 7], k: [1, 2], maxNeed: 2, deaf: 0, days: false, ways: 3 },
        easy: { n: [8, 10], k: [2, 2], maxNeed: 2, deaf: 0, days: false, ways: 3 },
        medium: { n: [10, 12], k: [2, 3], maxNeed: 3, deaf: 2, days: false, ways: 2 },
        hard: { n: [12, 14], k: [3, 3], maxNeed: 3, deaf: 2, days: false, ways: 2 },
        expert: { n: [13, 15], k: [3, 4], maxNeed: 3, deaf: 3, days: true, ways: 1 }
    };
    function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function crosses(a, b, c, d) {
        function o(p, q, r) { var v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return v > 0 ? 1 : v < 0 ? -1 : 0; }
        if (a === c || a === d || b === c || b === d) return false;
        return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
    }
    function attempt(R, L) {
        var n = L.n[0] + Math.floor(R() * (L.n[1] - L.n[0] + 1)), pts = [], tries = 0, minD = n <= 8 ? 170 : n <= 11 ? 140 : 125;
        while (pts.length < n && tries++ < 3000) {
            var p = [60 + R() * (BOX_W - 120), 60 + R() * (BOX_H - 120)];
            if (pts.every(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) >= minD; })) pts.push(p);
        }
        if (pts.length < n) return null;
        // friendships: short, non-crossing links, at most 4 each
        var pairs = [];
        for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) pairs.push([i, j, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])]);
        pairs.sort(function (a, b) { return a[2] - b[2]; });
        var links = [], deg = new Array(n).fill(0);
        pairs.forEach(function (pr) {
            if (pr[2] > minD * 1.9 || deg[pr[0]] >= 4 || deg[pr[1]] >= 4) return;
            if (links.some(function (l) { return crosses(pts[pr[0]], pts[pr[1]], pts[l[0]], pts[l[1]]); })) return;
            if (R() < 0.18) return;   // leave a few out so it isn't a mesh
            links.push([pr[0], pr[1]]); deg[pr[0]]++; deg[pr[1]]++;
        });
        // everyone must have a friend, and the village must hang together
        if (deg.some(function (d) { return d === 0; })) return null;
        var seen = [0], stack = [0], fr0 = [];
        for (var a = 0; a < n; a++) fr0.push([]); links.forEach(function (l) { fr0[l[0]].push(l[1]); fr0[l[1]].push(l[0]); });
        while (stack.length) { var c = stack.pop(); fr0[c].forEach(function (x) { if (seen.indexOf(x) < 0) { seen.push(x); stack.push(x); } }); }
        if (seen.length < n) return null;
        var need = deg.map(function (d) { return 1 + Math.floor(R() * Math.min(L.maxNeed, d)); });
        var deaf = new Array(n).fill(0), nd = L.deaf ? Math.floor(R() * (L.deaf + 1)) : 0;
        for (var q = 0; q < nd; q++) deaf[Math.floor(R() * n)] = 1;
        var v = { n: n, x: pts.map(function (p) { return Math.round(p[0]); }), y: pts.map(function (p) { return Math.round(p[1]); }), need: need, deaf: deaf, links: links, days: 0 };
        // deaf people must be reachable at all
        // (with a deadline to come, more answers are fine here: the deadline will cut them down)
        var s = solve(v, L.k[1] + 1, L.days ? 60 : L.ways + 1);
        if (s.k < L.k[0] || s.k > L.k[1] || s.ways.length > (L.days ? 40 : L.ways)) return null;
        v.whispers = s.k;
        if (L.days) {
            // a deadline: the fastest any best answer manages, so the slower answers stop working
            var fr = friends(v), fastest = Infinity, all = solve(v, s.k, 400).ways;
            all.forEach(function (w) { fastest = Math.min(fastest, spread(v, w, fr).days); });
            var slow = all.some(function (w) { return spread(v, w, fr).days > fastest; });
            if (!slow) return null;
            v.days = fastest;
            var s2 = solve(v, s.k, 10);
            if (s2.k !== s.k || s2.ways.length > L.ways) return null;
        }
        return v;
    }
    function make(seed, level) {
        var L = LEVELS[level], R = rng(seed * 48271 + 11);
        for (var t = 0; t < 400; t++) { var v = attempt(R, L); if (v) return v; }
        return null;
    }

    // ---------- short text ----------
    // "n,whispers,days|x.y.need.deaf;...|a-b,a-b"
    function encode(v) { var ppl = []; for (var i = 0; i < v.n; i++) ppl.push([v.x[i], v.y[i], v.need[i], v.deaf[i]].join('.')); return [v.n, v.whispers, v.days].join(',') + '|' + ppl.join(';') + '|' + v.links.map(function (l) { return l[0] + '-' + l[1]; }).join(','); }
    function decode(s) {
        var a = s.split('|'), hd = a[0].split(',').map(Number), ppl = a[1].split(';').map(function (p) { return p.split('.').map(Number); });
        return { n: hd[0], whispers: hd[1], days: hd[2], x: ppl.map(function (p) { return p[0]; }), y: ppl.map(function (p) { return p[1]; }), need: ppl.map(function (p) { return p[2]; }), deaf: ppl.map(function (p) { return p[3]; }),
            links: a[2].split(',').map(function (l) { return l.split('-').map(Number); }) };
    }
    var EPOCH = Date.UTC(2026, 10, 29);
    function dayNumber(d) { d = d || new Date(); var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t - EPOCH) / 86400000) + 1; }

    var api = { VERSION: 1, BOX_W: BOX_W, BOX_H: BOX_H, friends: friends, spread: spread, wins: wins, solve: solve, make: make, encode: encode, decode: decode, LEVELS: LEVELS, dayNumber: dayNumber };
    root.Grapevine = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
