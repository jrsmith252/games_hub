/* Trickle: the rules, the solver and the puzzle maker. Shared by the game page and the tools (plain script, no modules).

   A board is a grid seen from the side. Springs above the top row pour an exact amount of water straight down.
   Water falls one row at a time:
     empty square       carries on straight down
     ramp  \            moves it one column right as it falls
     ramp  /            moves it one column left
     rock  o            splits it in half, half going down-left and half down-right (an odd drop left over is lost)
     house H            gets flooded: that's a failed pour
   Water that leaves the side of the board is lost. At the bottom, each column is either a garden (needs an exact
   amount) or a drain (takes any amount). You place up to `ramps` ramps on empty squares. Win: every garden gets exactly
   its number and no house gets wet.

   Puzzle: { w, h, grid: [h strings of w chars: '.', 'o', 'H'], springs: [w numbers, 0 = none], pots: [w numbers,
   -1 = drain], ramps } . A player's ramps: { 'r,c': '\\' or '/' }. */
(function (root) {
    'use strict';
    var VERSION = 1;

    // ---------- pouring ----------
    // returns { flow: [h+1 arrays of w amounts entering each row (last = into the pots)], moves: [per row, per column:
    //   what happened], flooded: [[r,c]], lost, result: [per column 'ok'|'low'|'high'|null], won }
    function pour(p, placed) {
        var w = p.w, h = p.h, amt = p.springs.slice(), flow = [amt.slice()], flooded = [], lost = 0, moves = [];
        for (var r = 0; r < h; r++) {
            var next = new Array(w).fill(0), mv = new Array(w).fill(null);
            for (var c = 0; c < w; c++) {
                var a = amt[c]; if (!a) continue;
                var ch = p.grid[r][c];
                if (ch === '.') ch = (placed && placed[r + ',' + c]) || '.';
                if (ch === '.') { next[c] += a; mv[c] = 'down'; }
                else if (ch === '\\' || ch === '/') {
                    var to = c + (ch === '\\' ? 1 : -1);
                    if (to < 0 || to >= w) { lost += a; mv[c] = 'out'; } else { next[to] += a; mv[c] = ch === '\\' ? 'right' : 'left'; }
                } else if (ch === 'o') {
                    var half = Math.floor(a / 2); lost += a - 2 * half;
                    if (c - 1 >= 0) next[c - 1] += half; else lost += half;
                    if (c + 1 < w) next[c + 1] += half; else lost += half;
                    mv[c] = 'split';
                } else if (ch === 'H') { flooded.push([r, c]); mv[c] = 'flood'; }
            }
            moves.push(mv); amt = next; flow.push(amt.slice());
        }
        var result = p.pots.map(function (t, c) { if (t < 0) return null; return amt[c] === t ? 'ok' : amt[c] < t ? 'low' : 'high'; });
        var won = !flooded.length && result.every(function (x) { return x === null || x === 'ok'; });
        return { flow: flow, moves: moves, flooded: flooded, lost: lost, result: result, won: won, into: amt };
    }

    // ---------- solving ----------
    // Every way to win using at most p.ramps ramps. Ramps on squares that stay dry make no difference, so only ramps on
    // wet squares count: two answers that differ only in dry ramps are the same answer.
    // Returns { count (capped at limit), min (fewest ramps needed, or -1), first (an answer), nodes }
    function solve(p, limit, budget, collect) {
        limit = limit || 1e9; budget = budget || 5e6;
        var w = p.w, h = p.h, out = { count: 0, min: -1, first: null, all: [], nodes: 0, gaveUp: false }, placed = {};
        var potAt = p.pots;
        function rec(r, amt, used) {
            if (out.count >= limit || out.gaveUp) return;
            if (++out.nodes > budget) { out.gaveUp = true; return; }
            if (r === h) {
                for (var c = 0; c < w; c++) if (potAt[c] >= 0 && amt[c] !== potAt[c]) return;
                out.count++;
                if (out.min < 0 || used < out.min) out.min = used;
                if (!out.first) out.first = JSON.parse(JSON.stringify(placed));
                if (collect) out.all.push(JSON.parse(JSON.stringify(placed)));
                return;
            }
            // squares in this row with water on them and room for a ramp
            var wet = [];
            for (var c2 = 0; c2 < w; c2++) if (amt[c2]) { if (p.grid[r][c2] === 'H') return; if (p.grid[r][c2] === '.') wet.push(c2); }
            var choice = new Array(wet.length).fill(0);
            (function pick(i, u) {
                if (out.count >= limit || out.gaveUp) return;
                if (i === wet.length) {
                    var next = new Array(w).fill(0);
                    for (var c = 0; c < w; c++) {
                        var a = amt[c]; if (!a) continue;
                        var ch = p.grid[r][c];
                        if (ch === '.') { var k = wet.indexOf(c); ch = choice[k] === 1 ? '\\' : choice[k] === 2 ? '/' : '.'; }
                        if (ch === '.') next[c] += a;
                        else if (ch === '\\') { if (c + 1 < w) next[c + 1] += a; }
                        else if (ch === '/') { if (c - 1 >= 0) next[c - 1] += a; }
                        else if (ch === 'o') { var half = Math.floor(a / 2); if (c > 0) next[c - 1] += half; if (c + 1 < w) next[c + 1] += half; }
                    }
                    // can't win if a garden already can't be reached... keep it simple: total water must cover the gardens
                    rec(r + 1, next, u);
                    return;
                }
                var key = r + ',' + wet[i];
                choice[i] = 0; delete placed[key]; pick(i + 1, u);
                if (u < p.ramps) {
                    choice[i] = 1; placed[key] = '\\'; pick(i + 1, u + 1);
                    choice[i] = 2; placed[key] = '/'; pick(i + 1, u + 1);
                    delete placed[key]; choice[i] = 0;
                }
            })(0, used);
        }
        rec(0, p.springs.slice(), 0);
        return out;
    }

    // ---------- making puzzles ----------
    var LEVELS = {
        easy: { w: 5, h: 6, springs: [1, 1], amounts: [2, 4, 6], ramps: [2, 2], rocks: [0, 1], houses: [1, 2], maxAnswers: 6 },
        medium: { w: 6, h: 7, springs: [1, 2], amounts: [4, 6, 8], ramps: [3, 3], rocks: [1, 2], houses: [2, 3], maxAnswers: 4 },
        hard: { w: 7, h: 8, springs: [2, 2], amounts: [4, 8, 12], ramps: [4, 5], rocks: [2, 3], houses: [3, 4], maxAnswers: 3 }
    };
    function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function between(R, a) { return a[0] + Math.floor(R() * (a[1] - a[0] + 1)); }

    // one try at a puzzle; null if it didn't work out
    function attempt(R, L) {
        var w = L.w, h = L.h, grid = [], r, c;
        for (r = 0; r < h; r++) grid.push(new Array(w).fill('.'));
        var springs = new Array(w).fill(0), ns = between(R, L.springs);
        while (ns) { c = Math.floor(R() * w); if (!springs[c]) { springs[c] = L.amounts[Math.floor(R() * L.amounts.length)]; ns--; } }
        // rocks, not on the top row or the bottom row, not at the edges
        var nr = between(R, L.rocks), tries = 0;
        while (nr && tries++ < 50) { r = 1 + Math.floor(R() * (h - 2)); c = 1 + Math.floor(R() * (w - 2)); if (grid[r][c] === '.') { grid[r][c] = 'o'; nr--; } }
        // the answer: ramps placed one at a time on squares that are wet at that point
        var k = between(R, L.ramps), placed = {};
        for (var i = 0; i < k; i++) {
            var res = pour({ w: w, h: h, grid: grid.map(function (x) { return x.join(''); }), springs: springs, pots: new Array(w).fill(-1) }, placed), wet = [];
            for (r = 0; r < h; r++) for (c = 0; c < w; c++) if (res.flow[r][c] && grid[r][c] === '.' && !placed[r + ',' + c]) wet.push([r, c]);
            if (!wet.length) return null;
            var sq = wet[Math.floor(R() * wet.length)];
            placed[sq[0] + ',' + sq[1]] = R() < 0.5 ? '\\' : '/';
        }
        var base = { w: w, h: h, grid: grid.map(function (x) { return x.join(''); }), springs: springs, pots: new Array(w).fill(-1) };
        var sol = pour(base, placed), plain = pour(base, {});
        // nothing lost, no odd splits, every ramp turned something
        if (sol.lost) return null;
        for (var key in placed) { var rc = key.split(','); if (!sol.flow[+rc[0]][+rc[1]]) return null; }
        // gardens where the water ends up
        var pots = sol.into.map(function (a) { return a > 0 ? a : -1; });
        if (pots.filter(function (x) { return x > 0; }).length < 2) return null;
        // houses: on squares the answer keeps dry; prefer ones that would get wet with no ramps at all
        var nh = between(R, L.houses), want = [], ok = [];
        for (r = 1; r < h; r++) for (c = 0; c < w; c++) if (grid[r][c] === '.' && !sol.flow[r][c] && !placed[r + ',' + c]) { (plain.flow[r][c] ? want : ok).push([r, c]); }
        function take(list) { var j = Math.floor(R() * list.length); return list.splice(j, 1)[0]; }
        while (nh-- > 0) { var hs = want.length ? take(want) : ok.length ? take(ok) : null; if (!hs) break; grid[hs[0]][hs[1]] = 'H'; }
        var p = { w: w, h: h, grid: grid.map(function (x) { return x.join(''); }), springs: springs, pots: pots, ramps: k };
        if (pour(p, {}).won) return null;
        if (!pour(p, placed).won) return null;
        return { p: p, answer: placed };
    }
    // a good puzzle: few answers, and it really needs every ramp it gives you
    function make(seed, level, tries) {
        var L = LEVELS[level], R = rng(seed * 7919 + 13), best = null;
        for (var t = 0; t < (tries || 400); t++) {
            var a = attempt(R, L); if (!a) continue;
            var s = solve(a.p, L.maxAnswers + 1, 2e6);
            if (s.gaveUp || !s.count || s.count > L.maxAnswers || s.min < a.p.ramps) continue;
            // prefer more houses in the way and more water to share out
            var score = a.p.pots.filter(function (x) { return x > 0; }).length * 2 - s.count * 3 + (s.count === 1 ? 3 : 0);
            if (!best || score > best.score) best = { p: a.p, score: score, answers: s.count };
            if (t > 150 && best) break;
        }
        return best && best.p;
    }

    // ---------- dailies and endless practice, made on the phone ----------
    // From day DAILY_FROM, each day's three puzzles are made from the day's number, and practice carries on past the
    // stored bank with puzzles made from their number. Both go through make(), so the solver checks every one, and
    // the same number always gives the same puzzle on every phone. Dailies and practice use separate seed ranges, so
    // they never share a puzzle (and the bank used seeds below 10,000).
    // CHANGING make(), solve(), pour(), rng() OR LEVELS CHANGES FUTURE DAILIES. tools/check-daily.js guards this:
    // run it after any change to this file and it fails if a coming daily would be different.
    var DAILY_FROM = 14, LVS = ['easy', 'medium', 'hard'];
    function fromSeeds(base, level) {
        for (var t = 0; t < 60; t++) { var p = make(base + t * 7919, level); if (p) return p; }
        return null;
    }
    function dailyPuzzle(day, level) { return fromSeeds(1000000 + day * 101 + LVS.indexOf(level) * 13, level); }
    function practicePuzzle(n, level) { return fromSeeds(50000000 + n * 101 + LVS.indexOf(level) * 13, level); }

    // ---------- storing puzzles as short text ----------
    // w h ramps | grid rows joined | springs | pots   e.g. "5,6,2|.....o....H......|0,4,0,0,0|-1,2,-1,2,-1"
    function encode(p) { return [p.w, p.h, p.ramps].join(',') + '|' + p.grid.join('') + '|' + p.springs.join(',') + '|' + p.pots.join(','); }
    function decode(s) {
        var parts = s.split('|'), head = parts[0].split(',').map(Number), w = head[0], h = head[1], rows = [];
        for (var r = 0; r < h; r++) rows.push(parts[1].slice(r * w, r * w + w));
        return { w: w, h: h, ramps: head[2], grid: rows, springs: parts[2].split(',').map(Number), pots: parts[3].split(',').map(Number) };
    }

    var EPOCH = Date.UTC(2026, 10, 29);
    function dayNumber(d) { d = d || new Date(); var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t - EPOCH) / 86400000) + 1; }

    var api = { VERSION: VERSION, DAILY_FROM: DAILY_FROM, dailyPuzzle: dailyPuzzle, practicePuzzle: practicePuzzle, pour: pour, solve: solve, make: make, encode: encode, decode: decode, LEVELS: LEVELS, EPOCH: EPOCH, dayNumber: dayNumber };
    root.Trickle = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
