/* Pipewright: the rules, the solver and the puzzle maker. Shared by the game page and the tools.

   A grid of pipe pieces. Each piece is a number: one bit for each side it opens on (N 1, E 2, S 4, W 8). Water comes
   in from the tap on the left edge. Swap any two pieces (bolted ones can't move) to make the water reach every outlet
   with no leaks: every open end the water reaches has to join another pipe, or be an outlet.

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

    // ---------- solving: is there a win in at most n swaps? ----------
    function movable(p) { var o = []; for (var i = 0; i < p.cells.length; i++) if (!p.bolted[i]) o.push(i); return o; }
    function canWinIn(p, cells, n, budget) {
        var mv = movable(p), seen = {}, count = { n: 0 }, b = budget || 5e6;
        function rec(c, left) {
            if (won(p, c)) return true;
            if (!left) return false;
            if (++count.n > b) throw new Error('budget');
            var key = c.join(',') + '|' + left; if (seen[key]) return false; seen[key] = true;
            for (var a = 0; a < mv.length; a++) for (var bb = a + 1; bb < mv.length; bb++) {
                var x = mv[a], y = mv[bb]; if (c[x] === c[y]) continue;
                var t = c[x]; c[x] = c[y]; c[y] = t;
                var ok = rec(c, left - 1);
                c[y] = c[x]; c[x] = t;
                if (ok) return true;
            }
            return false;
        }
        return rec(cells.slice(), n);
    }
    // a next swap that's on a shortest way from here (for hints), or null
    function nextSwap(p, cells, maxN) {
        var mv = movable(p);
        for (var n = 1; n <= (maxN || 4); n++) {
            for (var a = 0; a < mv.length; a++) for (var b = a + 1; b < mv.length; b++) {
                var x = mv[a], y = mv[b]; if (cells[x] === cells[y]) continue;
                var c = cells.slice(), t = c[x]; c[x] = c[y]; c[y] = t;
                if (n === 1 ? won(p, c) : canWinIn(p, c, n - 1, 2e6)) return [x, y];
            }
        }
        return null;
    }

    // ---------- making puzzles ----------
    var LEVELS = {
        intro: { w: 4, h: 3, outlets: 1, par: 1, bolts: 2, blanks: 1 },
        easy: { w: 4, h: 4, outlets: 1, par: 2, bolts: 3, blanks: 2 },
        medium: { w: 5, h: 5, outlets: 1, par: 3, bolts: 4, blanks: 3 },
        hard: { w: 5, h: 5, outlets: 2, par: 3, bolts: 3, blanks: 2 },
        expert: { w: 5, h: 5, outlets: 2, par: 4, bolts: 4, blanks: 2 }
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
        if (L.outlets > 1) {
            // a branch off the main pipe (making a tee) to a second outlet
            var mids = shuffle(R, a.path.slice(1, -1)), ok = false;
            for (var m = 0; m < mids.length && !ok; m++) {
                var from = mids[m], dirs = shuffle(R, [N, E, S, W]);
                for (var q = 0; q < 4 && !ok; q++) {
                    if (cells[from] & dirs[q]) continue;
                    var s = step(from, dirs[q], w); if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) continue;
                    var j = s.y * w + s.x; if (used[j]) continue;
                    var used2 = Object.assign({}, used), b = walk(R, w, h, used2, j, 2); if (!b) continue;
                    // the second outlet mustn't share a cell side with the first
                    var bl = b.path[b.path.length - 1]; if (bl === last && b.out === a.out) continue;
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
        var p = { w: w, h: h, cells: cells, bolted: bolted, tap: tap, outlets: outlets, par: L.par };
        if (!won(p, cells)) return null;
        // the pieces that matter (on the pipe, movable) must all differ from... just scramble: par random swaps among
        // movable squares, each one moving at least one pipe piece out of place
        var mv = movable(p).filter(function (i) { return used[i]; }), others = movable(p);
        var scr = cells.slice(), moved = {};
        for (var s2 = 0; s2 < L.par; s2++) {
            var x = mv.filter(function (i) { return !moved[i]; }); if (!x.length) return null;
            var aI = x[Math.floor(R() * x.length)], cands = others.filter(function (i) { return i !== aI && !moved[i] && scr[i] !== scr[aI]; });
            if (!cands.length) return null;
            var bI = cands[Math.floor(R() * cands.length)], t = scr[aI]; scr[aI] = scr[bI]; scr[bI] = t; moved[aI] = moved[bI] = true;
        }
        p.cells = scr; p.answer = cells;
        // it must really need `par` swaps
        try { if (won(p, scr) || canWinIn(p, scr, L.par - 1, 3e6)) return null; } catch (e) { return null; }
        return p;
    }
    function make(seed, level) {
        var L = LEVELS[level], R = rng(seed * 92821 + 3);
        for (var t = 0; t < 300; t++) { var p = attempt(R, L); if (p) return p; }
        return null;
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

    var api = { VERSION: 1, N: N, E: E, S: S, W: W, OPP: OPP, flow: flow, won: won, canWinIn: canWinIn, nextSwap: nextSwap, make: make, encode: encode, decode: decode, LEVELS: LEVELS, dayNumber: dayNumber };
    root.Pipewright = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
