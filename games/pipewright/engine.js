/* Pipewright: the rules, the solver and the puzzle maker. Shared by the game page and the tools.

   A grid of pipe pieces. Each piece is a number: one bit for each side it opens on (N 1, E 2, S 4, W 8). Water comes
   in from the tap on the left edge. Tap a piece to turn it a quarter turn (bolted ones can't turn) until the water reaches every
   outlet with no leaks: every open end the water reaches has to join another pipe, or be an outlet.

   Puzzle: { w, h, cells: [w*h pieces], bolted: [w*h 0/1], tap: row on the left edge, outlets: [{ i: cell, d: side bit }], par } */
(function (root) {
    'use strict';
    var N = 1, E = 2, S = 4, W = 8, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
    var SHAPES = [5, 10, 3, 6, 12, 9, 7, 14, 13, 11, 15];

    // ---------- where the water goes ----------
    // returns { wet: [cells], leaks: [{ i, d }], reached: [outlet indexes], won }
    function flow(p, cells) {
        cells = cells || p.cells;
        var w = p.w, h = p.h, start = p.tap * w, wet = {}, leaks = [], reached = {}, order = [];
        if (!(cells[start] & W)) return { wet: [], leaks: [{ i: start, d: W, tap: true }], reached: [], won: false };
        var stack = [start]; wet[start] = true;
        while (stack.length) {
            var i = stack.pop(), x = i % w, y = Math.floor(i / w); order.push(i);
            [N, E, S, W].forEach(function (d) {
                if (!(cells[i] & d)) return;
                if (i === start && d === W) return;   // the tap
                var nx = x + (d === E ? 1 : d === W ? -1 : 0), ny = y + (d === S ? 1 : d === N ? -1 : 0);
                if (nx < 0 || ny < 0 || nx >= w || ny >= h) {
                    var k = outletAt(p, i, d);
                    if (k >= 0) reached[k] = true; else leaks.push({ i: i, d: d });
                    return;
                }
                var j = ny * w + nx;
                if (!(cells[j] & OPP[d])) { leaks.push({ i: i, d: d }); return; }
                if (!wet[j]) { wet[j] = true; stack.push(j); }
            });
        }
        var r = Object.keys(reached).map(Number);
        return { wet: order, leaks: leaks, reached: r, won: !leaks.length && r.length === p.outlets.length };
    }
    function outletAt(p, i, d) { for (var k = 0; k < p.outlets.length; k++) if (p.outlets[k].i === i && p.outlets[k].d === d) return k; return -1; }
    function won(p, cells) { return flow(p, cells).won; }

    // ---------- turning ----------
    // one tap turns a piece a quarter turn clockwise
    function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
    function turnsTo(from, to) { var m = from; for (var k = 0; k < 4; k++) { if (m === to) return k; m = rot(m); } return -1; }

    // ---------- solving: the fewest taps to win from here ----------
    // Follows the water from the tap, choosing a way round for each piece it reaches. Pieces the water never reaches
    // can stay as they are. Returns { taps, target: [w*h pieces as they'd end up] } or null if it can't be done.
    function solve(p, cells, budget) {
        cells = cells || p.cells;
        var w = p.w, h = p.h, n = w * h, set = new Array(n).fill(-1), best = { taps: Infinity, target: null }, nodes = 0, B = budget || 2e6;
        var start = p.tap * w;
        function options(i) {
            var o = [], m = cells[i];
            for (var k = 0; k < (p.bolted[i] ? 1 : 4); k++) { if (o.every(function (x) { return x.m !== m; })) o.push({ m: m, k: k }); m = rot(m); }
            return o;
        }
        function fits(i, m) {
            var x = i % w, y = Math.floor(i / w);
            if (i === start && !(m & W)) return false;
            var sides = [N, E, S, W];
            for (var q = 0; q < 4; q++) {
                var d = sides[q], open = !!(m & d);
                if (i === start && d === W) continue;
                var nx = x + (d === E ? 1 : d === W ? -1 : 0), ny = y + (d === S ? 1 : d === N ? -1 : 0);
                if (nx < 0 || ny < 0 || nx >= w || ny >= h) { if (open && outletAt(p, i, d) < 0) return false; continue; }
                var j = ny * w + nx;
                if (set[j] >= 0 && open !== !!(set[j] & OPP[d])) return false;
            }
            return true;
        }
        function rec(pending, cost) {
            if (cost >= best.taps) return;
            if (++nodes > B) throw new Error('budget');
            // next piece the water reaches that hasn't been decided
            var i = -1; while (pending.length) { var c = pending.pop(); if (set[c] < 0) { i = c; break; } }
            if (i < 0) {
                // all outlets have to be reached
                for (var k = 0; k < p.outlets.length; k++) { var o = p.outlets[k]; if (set[o.i] < 0 || !(set[o.i] & o.d)) return; }
                best.taps = cost; best.target = cells.map(function (m, j) { return set[j] >= 0 ? set[j] : m; });
                return;
            }
            var opts = options(i);
            for (var t = 0; t < opts.length; t++) {
                var m = opts[t].m; if (!fits(i, m)) continue;
                set[i] = m;
                var next = pending.slice(), x = i % w, y = Math.floor(i / w);
                [N, E, S, W].forEach(function (d) {
                    if (!(m & d)) return;
                    var nx = x + (d === E ? 1 : d === W ? -1 : 0), ny = y + (d === S ? 1 : d === N ? -1 : 0);
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
                    var j = ny * w + nx; if (set[j] < 0) next.push(j);
                });
                rec(next, cost + opts[t].k);
                set[i] = -1;
            }
            pending.push(i);
        }
        rec([start], 0);
        return best.target ? best : null;
    }
    // a piece to tap next on a quickest way to win (for hints), or -1
    function nextTap(p, cells) { var s = solve(p, cells); if (!s) return -1; for (var i = 0; i < cells.length; i++) if (cells[i] !== s.target[i]) return i; return -1; }

    // ---------- making puzzles ----------
    var LEVELS = {
        intro: { w: 3, h: 3, outlets: 1, par: [2, 4], bolts: 1, blanks: 1 },
        easy: { w: 4, h: 4, outlets: 1, par: [5, 9], bolts: 2, blanks: 2 },
        medium: { w: 5, h: 5, outlets: 1, par: [9, 14], bolts: 3, blanks: 2 },
        hard: { w: 5, h: 5, outlets: 2, par: [12, 18], bolts: 3, blanks: 1 },
        expert: { w: 6, h: 6, outlets: 2, par: [16, 26], bolts: 4, blanks: 2 },
        master: { w: 7, h: 7, outlets: 2, par: [22, 36], bolts: 5, blanks: 3 },
        // bigger, busier boards: three outlets, few blanks (so more decoys), few bolts (so fewer giveaways)
        grand: { w: 7, h: 7, outlets: 3, par: [26, 44], bolts: 3, blanks: 1 },
        giant: { w: 8, h: 8, outlets: 3, par: [34, 56], bolts: 4, blanks: 1 }
    };
    function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function shuffle(R, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function step(i, d, w) { var x = i % w, y = Math.floor(i / w); return { x: x + (d === E ? 1 : d === W ? -1 : 0), y: y + (d === S ? 1 : d === N ? -1 : 0) }; }

    // a wandering path from cell `from` (entering through side `inD`) to the edge, avoiding cells already used
    function walk(R, w, h, used, from, minLen) {
        for (var t = 0; t < 60; t++) {
            var path = [from], seen = {}; seen[from] = true;
            var cur = from;
            for (var k = 0; k < w * h; k++) {
                var dirs = shuffle(R, [N, E, S, W]), moved = false;
                // once long enough, take an edge exit if there is one (not the left edge, where the tap is)
                if (path.length >= minLen) {
                    var c = cur % w, r = Math.floor(cur / w), exits = [];
                    if (c === w - 1) exits.push(E); if (r === 0) exits.push(N); if (r === h - 1) exits.push(S);
                    if (exits.length && R() < 0.7) return { path: path, out: exits[Math.floor(R() * exits.length)] };
                }
                for (var q = 0; q < 4; q++) {
                    var s = step(cur, dirs[q], w);
                    if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) continue;
                    var j = s.y * w + s.x; if (used[j] || seen[j]) continue;
                    path.push(j); seen[j] = true; cur = j; moved = true; break;
                }
                if (!moved) break;
            }
        }
        return null;
    }
    function dirBetween(a, b, w) { var d = b - a; return d === 1 ? E : d === -1 ? W : d === w ? S : N; }

    function attempt(R, L) {
        var w = L.w, h = L.h, n = w * h, cells = new Array(n).fill(0), used = {}, tap = Math.floor(R() * h), outlets = [];
        var start = tap * w;
        var a = walk(R, w, h, used, start, Math.max(3, Math.floor((w + h) * 0.8))); if (!a) return null;
        a.path.forEach(function (i) { used[i] = true; });
        cells[start] |= W;
        for (var k = 0; k < a.path.length - 1; k++) { var d = dirBetween(a.path[k], a.path[k + 1], w); cells[a.path[k]] |= d; cells[a.path[k + 1]] |= OPP[d]; }
        var last = a.path[a.path.length - 1]; cells[last] |= a.out; outlets.push({ i: last, d: a.out });
        // more outlets: each a branch off the pipe so far (making a tee). The first branch comes off the main pipe;
        // later ones (three-outlet boards) can come off any piece already laid.
        for (var br = 1; br < L.outlets; br++) {
            var mids = br === 1 ? shuffle(R, a.path.slice(1, -1))
                : shuffle(R, Object.keys(used).map(Number).filter(function (i) { return i !== start && !outlets.some(function (o) { return o.i === i; }); })), ok = false;
            for (var m = 0; m < mids.length && !ok; m++) {
                var from = mids[m], dirs = shuffle(R, [N, E, S, W]);
                for (var q = 0; q < 4 && !ok; q++) {
                    if (cells[from] & dirs[q]) continue;
                    var s = step(from, dirs[q], w); if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) continue;
                    var j = s.y * w + s.x; if (used[j]) continue;
                    var used2 = Object.assign({}, used), b = walk(R, w, h, used2, j, 2); if (!b) continue;
                    // a new outlet mustn't share a cell side with another
                    var bl = b.path[b.path.length - 1]; if (outlets.some(function (o) { return o.i === bl && o.d === b.out; })) continue;
                    cells[from] |= dirs[q]; cells[j] |= OPP[dirs[q]];
                    b.path.forEach(function (i) { used[i] = true; });
                    for (var k2 = 0; k2 < b.path.length - 1; k2++) { var d2 = dirBetween(b.path[k2], b.path[k2 + 1], w); cells[b.path[k2]] |= d2; cells[b.path[k2 + 1]] |= OPP[d2]; }
                    cells[bl] |= b.out; outlets.push({ i: bl, d: b.out }); ok = true;
                }
            }
            if (!ok) return null;
        }
        // pieces that aren't single dead ends only (a dead-end stub can't happen on a path, but check)
        for (var i = 0; i < n; i++) if (used[i] && [1, 2, 4, 8].indexOf(cells[i]) >= 0) return null;
        // fill the rest: spare pieces and a few blanks
        var free = []; for (var f = 0; f < n; f++) if (!used[f]) free.push(f);
        shuffle(R, free).forEach(function (f, idx) { cells[f] = idx < L.blanks ? 0 : SHAPES[Math.floor(R() * 10)]; });
        // bolts: some on the pipe, some off it, never the tap square
        var bolted = new Array(n).fill(0), onPath = shuffle(R, Object.keys(used).map(Number).filter(function (i) { return i !== start; })), off = shuffle(R, free.slice());
        for (var bt = 0; bt < L.bolts; bt++) { var pick = bt % 2 ? off.pop() : onPath.pop(); if (pick !== undefined) bolted[pick] = 1; }
        var p = { w: w, h: h, cells: cells, bolted: bolted, tap: tap, outlets: outlets, par: 0 };
        if (!won(p, cells)) return null;
        // turn every piece that can move to a random way round
        var scr = cells.map(function (m, i) { if (p.bolted[i]) return m; var k = Math.floor(R() * 4); while (k--) m = rot(m); return m; });
        p.answer = cells; p.cells = scr;
        if (won(p, scr)) return null;
        var sol; try { sol = solve(p, scr, 3e6); } catch (e) { return null; }
        if (!sol || sol.taps < L.par[0] || sol.taps > L.par[1]) return null;
        p.par = sol.taps;
        return p;
    }
    function make(seed, level) {
        var L = LEVELS[level], R = rng(seed * 92821 + 3);
        for (var t = 0; t < 300; t++) { var p = attempt(R, L); if (p) return p; }
        return null;
    }

    // ---------- endless levels ----------
    // Past the hand-checked bank, every level is made on the phone from its number, so there's no end to them. Each
    // still goes through make(), so the solver proves it and sets its par. The same number always makes the same level,
    // so CHANGING make() OR LEVELS CHANGES THESE LEVELS: only do that knowingly.
    function endless(n) {
        var k = n % 10, tier = n < 200 ? (k < 3 ? 'hard' : k < 7 ? 'expert' : 'master')
            // from level 200, the big three-outlet boards join in
            : (k < 3 ? 'master' : k < 7 ? 'grand' : 'giant');
        for (var t = 0; t < 20; t++) { var p = make(100000 + n + t * 1000003, tier); if (p) return p; }
        return make(n, 'hard');
    }

    // ---------- dailies, made on the phone from the day's number ----------
    // From day DAILY_FROM: a 7x7 board with three outlets on weekdays, 8x8 at weekends. Same day, same puzzle on
    // every phone. tools/check-daily.js fails if a change here would alter a coming daily.
    var DAILY_FROM = 14;
    function dailyTier(day) { var dow = new Date(EPOCH + (day - 1) * 86400000).getUTCDay(); return dow === 0 || dow === 6 ? 'giant' : 'grand'; }
    function dailyPuzzle(day) {
        var tier = dailyTier(day);
        for (var t = 0; t < 40; t++) { var p = make(2000000 + day * 101 + t * 7919, tier); if (p) return p; }
        return make(day, 'expert');
    }

    // ---------- short text ----------
    // "w,h,tap,par|pieces as hex|bolted as 0/1|outlets i.d;i.d"
    function encode(p) { return [p.w, p.h, p.tap, p.par].join(',') + '|' + p.cells.map(function (c) { return c.toString(16); }).join('') + '|' + p.bolted.join('') + '|' + p.outlets.map(function (o) { return o.i + '.' + o.d; }).join(';'); }
    function decode(s) {
        var a = s.split('|'), hd = a[0].split(',').map(Number);
        return { w: hd[0], h: hd[1], tap: hd[2], par: hd[3], cells: a[1].split('').map(function (c) { return parseInt(c, 16); }), bolted: a[2].split('').map(Number),
            outlets: a[3].split(';').map(function (o) { var q = o.split('.').map(Number); return { i: q[0], d: q[1] }; }) };
    }
    var EPOCH = Date.UTC(2026, 10, 29);
    function dayNumber(d) { d = d || new Date(); var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t - EPOCH) / 86400000) + 1; }

    var api = { VERSION: 2, N: N, E: E, S: S, W: W, OPP: OPP, rot: rot, turnsTo: turnsTo, flow: flow, won: won, solve: solve, nextTap: nextTap, make: make, endless: endless, dailyPuzzle: dailyPuzzle, dailyTier: dailyTier, DAILY_FROM: DAILY_FROM, encode: encode, decode: decode, LEVELS: LEVELS, dayNumber: dayNumber };
    root.Pipewright = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
