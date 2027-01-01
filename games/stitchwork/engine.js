/* Stitchwork engine: nonogram-style picture logic.
   Each row and column has a clue: the lengths of its runs of stitched (filled) squares, in order, with at least one
   gap between runs. Every puzzle here is solvable line by line, so it has exactly one answer and never needs a guess:
   lineSolve() proves that, and tools/check-winnable.js checks the dailies two years ahead.
   Grid cells: 1 stitched, 0 empty. Player marks: 0 blank, 1 stitched, 2 crossed out. */
(function (root) {
    'use strict';

    function rng(seed) {
        var a = seed >>> 0;
        return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }

    // ---------- clues ----------
    function runs(line) { var out = [], n = 0; for (var i = 0; i < line.length; i++) { if (line[i]) n++; else if (n) { out.push(n); n = 0; } } if (n) out.push(n); return out; }
    function rowOf(g, N, r) { return g.slice(r * N, r * N + N); }
    function colOf(g, N, c) { var o = []; for (var r = 0; r < N; r++) o.push(g[r * N + c]); return o; }
    function cluesOf(sol, N) {
        var rows = [], cols = [];
        for (var i = 0; i < N; i++) { rows.push(runs(rowOf(sol, N, i))); cols.push(runs(colOf(sol, N, i))); }
        return { rows: rows, cols: cols };
    }

    // ---------- one line ----------
    // cells: -1 unknown, 0 empty, 1 stitched. Returns the line with every square that is the same in all ways the
    // clue can fit, or null if the clue can't fit at all.
    function after(cells, clue) {
        // B[i][j]: squares i.. can hold runs j.. (square i is a fresh start: the edge, or just after a gap)
        var L = cells.length, k = clue.length, B = [], i, j;
        for (i = 0; i <= L + 1; i++) B.push(new Array(k + 1).fill(false));
        B[L][k] = true; B[L + 1][k] = true;
        var noEmpty = new Array(L + 1).fill(0);   // prefix counts of known-empty squares, to test a run quickly
        for (i = 0; i < L; i++) noEmpty[i + 1] = noEmpty[i] + (cells[i] === 0 ? 1 : 0);
        function fits(s, len) { return s + len <= L && noEmpty[s + len] - noEmpty[s] === 0; }
        for (i = L - 1; i >= 0; i--) for (j = k; j >= 0; j--) {
            var v = cells[i] !== 1 && B[i + 1][j];
            if (!v && j < k && fits(i, clue[j])) { var e = i + clue[j]; v = e === L ? B[L][j + 1] : cells[e] !== 1 && B[e + 1][j + 1]; }
            B[i][j] = v;
        }
        // the same from the other end, so F(i, j): squares ..i-1 hold runs ..j-1 (a run may end at square i-1)
        var rc = cells.slice().reverse(), rk = clue.slice().reverse(), R = [];
        for (i = 0; i <= L + 1; i++) R.push(new Array(k + 1).fill(false));
        R[L][k] = true; R[L + 1][k] = true;
        var ne2 = new Array(L + 1).fill(0);
        for (i = 0; i < L; i++) ne2[i + 1] = ne2[i] + (rc[i] === 0 ? 1 : 0);
        for (i = L - 1; i >= 0; i--) for (j = k; j >= 0; j--) {
            var w = rc[i] !== 1 && R[i + 1][j];
            if (!w && j < k && rk[j] + i <= L && ne2[i + rk[j]] - ne2[i] === 0) { var e2 = i + rk[j]; w = e2 === L ? R[L][j + 1] : rc[e2] !== 1 && R[e2 + 1][j + 1]; }
            R[i][j] = w;
        }
        function F(p, jj) { return R[L - p][k - jj]; }
        var canFill = new Array(L).fill(false), canEmpty = new Array(L).fill(false);
        for (var p = 0; p < L; p++) {
            if (cells[p] !== 1) for (j = 0; j <= k; j++) if (F(p, j) && B[p + 1][j]) { canEmpty[p] = true; break; }
        }
        for (j = 0; j < k; j++) {
            var len = clue[j];
            for (var s = 0; s + len <= L; s++) {
                // a run starts at the edge (first run only) or just after an empty square
                var before = s === 0 ? j === 0 : cells[s - 1] !== 1 && F(s - 1, j);
                if (!before || !fits(s, len)) continue;
                var end = s + len, ok = end === L ? B[L][j + 1] : cells[end] !== 1 && B[end + 1][j + 1];
                if (!ok) continue;
                for (var t = s; t < end; t++) canFill[t] = true;
                if (s > 0) canEmpty[s - 1] = true;
                if (end < L) canEmpty[end] = true;
            }
        }
        var out = cells.slice();
        for (p = 0; p < L; p++) {
            if (!canFill[p] && !canEmpty[p]) return null;
            if (cells[p] === -1) out[p] = canFill[p] && !canEmpty[p] ? 1 : !canFill[p] && canEmpty[p] ? 0 : -1;
        }
        return out;
    }

    // ---------- whole grid, line by line ----------
    // Returns { solved, rounds, grid }: rounds is how many sweeps over every row and column it took (the difficulty).
    function lineSolve(pz, start) {
        var N = pz.N, g = start ? start.slice() : new Array(N * N).fill(-1), rounds = 0, changed = true;
        while (changed) {
            changed = false; rounds++;
            for (var r = 0; r < N; r++) {
                var a = after(rowOf(g, N, r), pz.rows[r]); if (!a) return { solved: false, broken: true, rounds: rounds, grid: g };
                for (var c = 0; c < N; c++) if (g[r * N + c] !== a[c]) { g[r * N + c] = a[c]; changed = true; }
            }
            for (c = 0; c < N; c++) {
                var b = after(colOf(g, N, c), pz.cols[c]); if (!b) return { solved: false, broken: true, rounds: rounds, grid: g };
                for (r = 0; r < N; r++) if (g[r * N + c] !== b[r]) { g[r * N + c] = b[r]; changed = true; }
            }
            if (rounds > 200) break;
        }
        return { solved: g.indexOf(-1) < 0, rounds: rounds - 1, grid: g };
    }

    // ---------- making a picture ----------
    // Random blobs, smoothed so they look like shapes rather than noise, usually mirrored left to right so they read
    // like little sprites or motifs.
    function picture(N, r, density) {
        var g = new Array(N * N).fill(0), i, x, y;
        for (i = 0; i < N * N; i++) g[i] = r() < density ? 1 : 0;
        for (var pass = 0; pass < 2; pass++) {
            var h = g.slice();
            for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
                var n = 0, m = 0;
                for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= N || xx >= N) continue; m++; n += g[yy * N + xx]; }
                h[y * N + x] = n * 2 > m ? 1 : n * 2 < m ? 0 : g[y * N + x];
            }
            g = h;
        }
        var sym = r();
        if (sym < 0.6) for (y = 0; y < N; y++) for (x = 0; x < N / 2; x++) g[y * N + (N - 1 - x)] = g[y * N + x];          // mirrored left-right
        else if (sym < 0.75) for (y = 0; y < N / 2; y++) for (x = 0; x < N; x++) g[(N - 1 - y) * N + x] = g[y * N + x];   // mirrored top-bottom
        return g;
    }
    function acceptable(g, N) {
        var filled = g.reduce(function (a, b) { return a + b; }, 0), f = filled / (N * N);
        if (f < 0.42 || f > 0.7) return false;
        var emptyLines = 0;
        for (var i = 0; i < N; i++) { if (!runs(rowOf(g, N, i)).length) emptyLines++; if (!runs(colOf(g, N, i)).length) emptyLines++; }
        return emptyLines <= 1;
    }
    // want: { min, max } sweeps. Tries many pictures and keeps the first in range (or the nearest if none).
    function build(N, want, seed) {
        var r = rng(seed), best = null, bestGap = 1e9;
        for (var attempt = 0; attempt < 4000; attempt++) {
            var sol = picture(N, r, 0.48 + r() * 0.14);
            if (!acceptable(sol, N)) continue;
            var cl = cluesOf(sol, N), pz = { N: N, sol: sol, rows: cl.rows, cols: cl.cols };
            var res = lineSolve(pz);
            if (!res.solved) continue;
            pz.rounds = res.rounds; pz.attempts = attempt + 1;
            if (res.rounds >= want.min && res.rounds <= want.max) return pz;
            var gap = res.rounds < want.min ? want.min - res.rounds : res.rounds - want.max;
            if (gap < bestGap) { best = pz; bestGap = gap; }
        }
        if (!best) throw new Error('Stitchwork: no puzzle');
        return best;
    }

    // ---------- practice levels ----------
    // Endless, getting bigger: 5x5 to start, then 6x6, 8x8, 10x10 and 12x12.
    function sizeFor(n) { return n <= 3 ? 5 : n <= 8 ? 6 : n <= 16 ? 8 : n <= 30 ? 10 : 12; }
    function wantFor(n) { var N = sizeFor(n); return N <= 6 ? { min: 1, max: 3 } : N === 8 ? { min: 3, max: 5 } : N === 10 ? { min: 3, max: 7 } : { min: 4, max: 9 }; }
    var pcache = {};
    function generate(n) {
        if (pcache[n]) return pcache[n];
        var pz = build(sizeFor(n), wantFor(n), (Math.imul(n, 2246822519) ^ 0x51ed27) >>> 0);
        pz.number = n;
        return (pcache[n] = pz);
    }

    // ---------- the daily puzzles ----------
    // Three a day, the same for everyone, on their own seeds. Day 1 is 11 December 2026 (the page works the day out).
    // Easy 6x6, Medium 9x9, Hard 12x12 that takes longer to untangle.
    var DAILY = { easy: { N: 6, want: { min: 2, max: 3 }, salt: 131 }, medium: { N: 9, want: { min: 3, max: 5 }, salt: 257 }, hard: { N: 12, want: { min: 6, max: 12 }, salt: 389 } };
    var dcache = {};
    function dailyPuzzle(day, lv) {
        var k = day + lv; if (dcache[k]) return dcache[k];
        var d = DAILY[lv] || DAILY.easy;
        var pz = build(d.N, d.want, (Math.imul(day, 2654435761) ^ Math.imul(d.salt, 40503)) >>> 0);
        pz.daily = day; pz.dlevel = lv;
        return (dcache[k] = pz);
    }

    // ---------- play helpers ----------
    function isSolved(pz, marks) { for (var i = 0; i < pz.sol.length; i++) if ((marks[i] === 1) !== (pz.sol[i] === 1)) return false; return true; }
    // a row or column whose stitches already match its clue exactly
    function lineDone(pz, marks, isRow, k) {
        var N = pz.N, line = [];
        for (var t = 0; t < N; t++) line.push(marks[isRow ? k * N + t : t * N + k] === 1 ? 1 : 0);
        var a = runs(line), b = isRow ? pz.rows[k] : pz.cols[k];
        return a.length === b.length && a.every(function (x, i) { return x === b[i]; });
    }
    // Next useful step from the player's marks: a wrong mark first, otherwise the line that gives something away.
    function hint(pz, marks) {
        var N = pz.N, i;
        for (i = 0; i < N * N; i++) if (marks[i] === 1 && !pz.sol[i]) return { mistake: true, cells: [i], why: 'This square shouldn\'t be stitched. Clear it and look again.' };
        for (i = 0; i < N * N; i++) if (marks[i] === 2 && pz.sol[i]) return { mistake: true, cells: [i], why: 'This square is crossed out, but it should be stitched. Clear the cross and look again.' };
        var known = marks.map(function (m) { return m === 1 ? 1 : m === 2 ? 0 : -1; });
        var best = null;
        for (var pass = 0; pass < 2; pass++) for (var k = 0; k < N; k++) {
            var isRow = pass === 0, idx = [];
            for (var t = 0; t < N; t++) idx.push(isRow ? k * N + t : t * N + k);
            var a = after(idx.map(function (j) { return known[j]; }), isRow ? pz.rows[k] : pz.cols[k]); if (!a) continue;
            var fill = [], empty = [];
            idx.forEach(function (j, t) { if (known[j] === -1 && a[t] === 1) fill.push(j); if (known[j] === -1 && a[t] === 0) empty.push(j); });
            var score = fill.length * 2 + empty.length;
            if (score && (!best || score > best.score)) best = { score: score, isRow: isRow, k: k, fill: fill, empty: empty, line: idx };
        }
        if (!best) return null;
        var clue = (best.isRow ? pz.rows[best.k] : pz.cols[best.k]), name = (best.isRow ? 'row ' : 'column ') + (best.k + 1), cl = clue.length ? clue.join(' ') : '0';
        var fills = best.fill.length > 0;
        return { mistake: false, kind: fills ? 'fill' : 'x', cells: fills ? best.fill : best.empty, focus: best.line,
                 why: 'Look at ' + name + ' (clue ' + cl + '). However the runs fit with what you have so far, ' + (fills ? (best.fill.length === 1 ? 'this square is' : 'these squares are') + ' always stitched.' : (best.empty.length === 1 ? 'this square is' : 'these squares are') + ' always empty, so cross ' + (best.empty.length === 1 ? 'it' : 'them') + ' out.') };
    }

    var api = { generate: generate, dailyPuzzle: dailyPuzzle, sizeFor: sizeFor, lineSolve: lineSolve, after: after, runs: runs, cluesOf: cluesOf,
                isSolved: isSolved, lineDone: lineDone, hint: hint, DAILY: DAILY };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.StitchworkEngine = api;
})(this);
