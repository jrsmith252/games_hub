/* Outposts: the rules, board maker and best-score finder. Shared by the game page and the tests.

   A board is a grid of land squares, each worth some points (water is worth nothing and can't be built on). Players
   put outposts on land squares. Every square belongs to whoever has the nearest outpost, counting steps across and
   down (no diagonals). If two different players are equally near, nobody gets it. Your score is the points on the
   squares you own.

   Solo (daily and practice): three grey rival towers are already standing; place your three outposts for the most
   points. Every board's best possible score is worked out by trying every placement.
   With a friend: you both get the same board and place three outposts each without seeing the other's. Then both
   are revealed together and the land is shared out. */
(function (root) {
    'use strict';
    var W = 7, H = 7, N = W * H, K = 3;
    function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function dist(a, b) { return Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W)); }

    // ---------- making a board ----------
    function make(seed) {
        var R = rng(seed * 2654435761 + 17), v = new Array(N).fill(0), i;
        // a few rich spots, falling away from their middles, plus a little scatter
        var spots = 3 + Math.floor(R() * 2);
        for (var s = 0; s < spots; s++) {
            var c = Math.floor(R() * N), peak = 5 + Math.floor(R() * 4);
            for (i = 0; i < N; i++) v[i] = Math.max(v[i], peak - dist(i, c) * (1.5 + R()));
        }
        for (i = 0; i < N; i++) v[i] = Math.max(1, Math.min(9, Math.round(v[i] + R() * 2)));
        // a lake or two
        var lakes = 1 + Math.floor(R() * 2);
        for (var l = 0; l < lakes; l++) {
            var lc = Math.floor(R() * N), size = 2 + Math.floor(R() * 3), cur = lc;
            for (var j = 0; j < size; j++) { v[cur] = -1; var nb = neighbours(cur); cur = nb[Math.floor(R() * nb.length)]; }
        }
        var board = { w: W, h: H, v: v, rivals: [] };
        board.rivals = rivalsFor(board, R);
        return board;
    }
    function neighbours(i) { var o = [], x = i % W, y = Math.floor(i / W); if (x > 0) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y > 0) o.push(i - W); if (y < H - 1) o.push(i + W); return o; }
    function land(b) { var o = []; for (var i = 0; i < N; i++) if (b.v[i] >= 0) o.push(i); return o; }
    // the rival towers: each goes where it would do best against the ones already placed, with a little chance
    function rivalsFor(b, R) {
        var placed = [], L = land(b);
        for (var k = 0; k < K; k++) {
            var bestI = -1, bestS = -1;
            L.forEach(function (i) {
                if (placed.indexOf(i) >= 0) return;
                var sc = claim(b, [placed.concat([i])]).scores[0] + R() * 6;
                if (sc > bestS) { bestS = sc; bestI = i; }
            });
            placed.push(bestI);
        }
        return placed;
    }

    // ---------- sharing out the land ----------
    // sets: one list of outpost squares per player. Returns { owner: [N] (player index, -1 nobody, -2 water), scores }
    function claim(b, sets) {
        var owner = new Array(N), scores = sets.map(function () { return 0; });
        for (var i = 0; i < N; i++) {
            if (b.v[i] < 0) { owner[i] = -2; continue; }
            var best = Infinity, who = -1;
            for (var p = 0; p < sets.length; p++) for (var j = 0; j < sets[p].length; j++) {
                var d = dist(i, sets[p][j]);
                if (d < best) { best = d; who = p; } else if (d === best && who !== p) who = -1;
            }
            owner[i] = who; if (who >= 0) scores[who] += b.v[i];
        }
        return { owner: owner, scores: scores };
    }
    // solo score: you're player 0, the rival towers player 1
    function soloScore(b, mine) { return claim(b, [mine, b.rivals]).scores[0]; }
    // the best you could possibly do on a solo board, and how many placements get it
    function best(b) {
        var L = land(b).filter(function (i) { return b.rivals.indexOf(i) < 0; }), top = -1, ways = 0, example = null;
        for (var x = 0; x < L.length; x++) for (var y = x + 1; y < L.length; y++) for (var z = y + 1; z < L.length; z++) {
            var s = soloScore(b, [L[x], L[y], L[z]]);
            if (s > top) { top = s; ways = 1; example = [L[x], L[y], L[z]]; } else if (s === top) ways++;
        }
        return { score: top, ways: ways, example: example };
    }
    var EPOCH = Date.UTC(2026, 10, 29);
    function dayNumber(d) { d = d || new Date(); var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t - EPOCH) / 86400000) + 1; }
    function dailySeed(day) { return 500000 + day * 7; }

    // a friend's picks travel in the link lightly scrambled, so they aren't sitting there in plain sight
    function scramble(cells, seed, salt) { return cells.map(function (c, i) { return (c + (seed * 7 + salt * 13 + i * 29)) % 64; }); }
    function unscramble(codes, seed, salt) { return codes.map(function (c, i) { return ((c - (seed * 7 + salt * 13 + i * 29)) % 64 + 64) % 64; }); }
    function seedFromId(id) { var h = 2166136261; for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 1000000 + 1; }

    var api = { VERSION: 1, W: W, H: H, K: K, make: make, claim: claim, soloScore: soloScore, best: best, dist: dist, dayNumber: dayNumber, dailySeed: dailySeed,
        scramble: scramble, unscramble: unscramble, seedFromId: seedFromId };
    root.Outposts = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
