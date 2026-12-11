/* Crease: the rules, the solver and the puzzle maker. Shared by the game page and the tools.

   The sheet is see-through and divided into squares. Each square can carry ink strokes from a small set: a level line,
   an upright line, two diagonals and the four quarters of a circle. Fold the sheet along any crease between squares,
   either side over the other. A folded-over part is mirrored, and because the paper is see-through, squares that end
   up on top of each other show all their strokes together. Win: the folded sheet looks exactly like the target
   (same size, same strokes in every square).

   A mask is a number: one bit per stroke. */
(function (root) {
    'use strict';
    var H = 1, V = 2, D = 4, A = 8, Q1 = 16, Q2 = 32, Q3 = 64, Q4 = 128;
    // Q1 top-right, Q2 top-left, Q3 bottom-left, Q4 bottom-right quarter of a circle centred in the square;
    // D runs top-left to bottom-right, A top-right to bottom-left
    var STROKES = [H, V, D, A, Q1, Q2, Q3, Q4];
    function swap(m, a, b) { var x = !!(m & a), y = !!(m & b); m &= ~(a | b); if (x) m |= b; if (y) m |= a; return m; }
    function flipH(m) { return swap(swap(swap(m, D, A), Q1, Q2), Q3, Q4); }   // mirrored left-right
    function flipV(m) { return swap(swap(swap(m, D, A), Q1, Q4), Q2, Q3); }   // mirrored top-bottom
    function turn(m, fh, fv) { if (fh) m = flipH(m); if (fv) m = flipV(m); return m; }

    // ---------- folding ----------
    // a sheet: { w, h, cells: [h][w] of masks (or -1 for nothing there... never happens: folds keep it a rectangle) }
    // fold: { dir: 'x' (crease upright, at column k) or 'y' (crease level, at row k), k, side: 'a' (left/top folds over) or 'b' }
    function fold(sheet, f, combine) {
        var w = sheet.w, h = sheet.h, k = f.k, cells = sheet.cells;
        combine = combine || function (a, b) { return a | b; };
        var flip = f.dir === 'x' ? function (v) { return mapFlip(v, true, false); } : function (v) { return mapFlip(v, false, true); };
        var len = f.dir === 'x' ? w : h, moves = f.side === 'a' ? function (i) { return i < k; } : function (i) { return i >= k; };
        var lo = Infinity, hi = -Infinity, pos = [];
        for (var i = 0; i < len; i++) { var p = moves(i) ? 2 * k - 1 - i : i; pos.push(p); lo = Math.min(lo, p); hi = Math.max(hi, p); }
        var nl = hi - lo + 1, nw = f.dir === 'x' ? nl : w, nh = f.dir === 'y' ? nl : h, out = [];
        for (var y = 0; y < nh; y++) { out.push([]); for (var x = 0; x < nw; x++) out[y].push(null); }
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
            var i2 = f.dir === 'x' ? xx : yy, np = pos[i2] - lo, v = cells[yy][xx];
            if (moves(i2)) v = flip(v);
            var tx = f.dir === 'x' ? np : xx, ty = f.dir === 'y' ? np : yy;
            out[ty][tx] = out[ty][tx] === null ? v : combine(out[ty][tx], v);
        }
        return { w: nw, h: nh, cells: out };
        function mapFlip(v, fh, fv) { return typeof v === 'number' ? turn(v, fh, fv) : v.map(function (o) { return { id: o.id, fh: o.fh !== fh, fv: o.fv !== fv }; }); }
    }
    function allFolds(sheet) {
        var out = [];
        for (var k = 1; k < sheet.w; k++) { out.push({ dir: 'x', k: k, side: 'a' }); out.push({ dir: 'x', k: k, side: 'b' }); }
        for (var k2 = 1; k2 < sheet.h; k2++) { out.push({ dir: 'y', k: k2, side: 'a' }); out.push({ dir: 'y', k: k2, side: 'b' }); }
        return out;
    }
    function key(sheet) { return sheet.w + 'x' + sheet.h + ':' + sheet.cells.map(function (r) { return r.join(','); }).join('/'); }
    function same(a, b) { return key(a) === key(b); }

    // ---------- solving: fewest folds to reach the target, and how many ways there are to do it in that many ----------
    function solve(p, maxDepth) {
        maxDepth = maxDepth || 6;
        var target = key(p.target), start = { w: p.w, h: p.h, cells: p.cells }, frontier = [{ s: start, path: [] }], seen = {};
        seen[key(start)] = true;
        for (var d = 0; d <= maxDepth; d++) {
            var hits = frontier.filter(function (n) { return key(n.s) === target; });
            if (hits.length) return { min: d, ways: hits.length, path: hits[0].path };
            var next = [];
            frontier.forEach(function (n) {
                if (n.s.w * n.s.h < p.target.w * p.target.h) return;
                allFolds(n.s).forEach(function (f) {
                    var s2 = fold(n.s, f), k2 = key(s2);
                    // same picture reached another way at this depth counts as another way
                    if (seen[k2] && k2 !== target) return;
                    seen[k2] = true; next.push({ s: s2, path: n.path.concat([f]) });
                });
            });
            frontier = next;
            if (!frontier.length) break;
        }
        return { min: -1, ways: 0, path: null };
    }

    // ---------- making puzzles ----------
    // Start from a target made of pleasing symbols, pick random folds, then spread each target stroke across the
    // squares that end up stacked on it (mirrored back the right way), so folding brings them together again.
    var SYMBOLS = [Q1 | Q2 | Q3 | Q4, H | V, D | A, Q1 | Q2 | Q3 | Q4 | H | V, Q1 | Q2 | Q3 | Q4 | D | A, Q1 | Q2 | Q3 | Q4 | H,
        Q1 | Q2 | Q3 | Q4 | V, H | V | D | A, Q1 | Q2 | H, Q3 | Q4 | H, Q1 | Q4 | V, Q2 | Q3 | V, Q1 | Q3 | D | A, Q2 | Q4 | D | A];
    var LEVELS = {
        tiny: { sizes: [[2, 1], [1, 2], [2, 2]], folds: 1 },
        easy: { sizes: [[2, 2], [3, 2], [2, 3]], folds: 2 },
        medium: { sizes: [[3, 3], [4, 2], [4, 3], [3, 4]], folds: 3 },
        hard: { sizes: [[4, 3], [3, 4], [4, 4]], folds: 4 }
    };
    function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    function attempt(R, L) {
        var size = L.sizes[Math.floor(R() * L.sizes.length)], w = size[0], h = size[1], id = 0, sheet = { w: w, h: h, cells: [] };
        for (var y = 0; y < h; y++) { sheet.cells.push([]); for (var x = 0; x < w; x++) sheet.cells[y].push([{ id: id++, fh: false, fv: false }]); }
        var path = [];
        for (var i = 0; i < L.folds; i++) {
            var opts = allFolds(sheet).filter(function (f) { var len = f.dir === 'x' ? sheet.w : sheet.h; return Math.max(f.k, len - f.k) < len; });
            if (!opts.length) return null;
            var f = opts[Math.floor(R() * opts.length)]; path.push(f);
            sheet = fold(sheet, f, function (a, b) { return a.concat(b); });
        }
        // a target symbol in each final square
        var tcells = [], marks = new Array(w * h).fill(0);
        for (var ty = 0; ty < sheet.h; ty++) {
            tcells.push([]);
            for (var tx = 0; tx < sheet.w; tx++) {
                var sym = SYMBOLS[Math.floor(R() * SYMBOLS.length)], stack = sheet.cells[ty][tx];
                tcells[ty].push(sym);
                // each stroke goes on one of the stacked squares (a different one where we can, so they have to come together)
                var order = stack.slice().sort(function () { return R() - 0.5; }), j = 0;
                STROKES.forEach(function (st) {
                    if (!(sym & st)) return;
                    var o = order[j++ % order.length];
                    marks[o.id] |= turn(st, o.fh, o.fv);   // flips undo themselves
                });
            }
        }
        var cells = [];
        for (var y2 = 0; y2 < h; y2++) { cells.push([]); for (var x2 = 0; x2 < w; x2++) cells[y2].push(marks[y2 * w + x2]); }
        // no symbol may already be sitting complete in one square: it has to be made by folding
        for (var y3 = 0; y3 < h; y3++) for (var x3 = 0; x3 < w; x3++) for (var s3 = 0; s3 < SYMBOLS.length; s3++) if (cells[y3][x3] === SYMBOLS[s3] && SYMBOLS[s3] !== (H | V) && SYMBOLS[s3] !== (D | A)) return null;
        return { w: w, h: h, cells: cells, target: { w: sheet.w, h: sheet.h, cells: tcells }, folds: L.folds, answer: path };
    }
    function make(seed, level) {
        var L = LEVELS[level], R = rng(seed * 104729 + 7);
        for (var t = 0; t < 200; t++) {
            var p = attempt(R, L); if (!p) continue;
            var s = solve(p, L.folds);
            if (s.min !== L.folds) continue;   // there must be no shortcut
            if (s.ways > 4) continue;
            p.ways = s.ways;
            return p;
        }
        return null;
    }

    // ---------- short text form: "w,h,par|cells|tw,th|target" with masks in base 36 ----------
    function enc(cells) { return cells.map(function (r) { return r.map(function (m) { return ('0' + m.toString(36)).slice(-2); }).join(''); }).join(''); }
    function dec(s, w, h) { var out = []; for (var y = 0; y < h; y++) { out.push([]); for (var x = 0; x < w; x++) out[y].push(parseInt(s.substr((y * w + x) * 2, 2), 36)); } return out; }
    function encode(p) { return [p.w, p.h, p.folds].join(',') + '|' + enc(p.cells) + '|' + p.target.w + ',' + p.target.h + '|' + enc(p.target.cells); }
    function decode(s) {
        var a = s.split('|'), hd = a[0].split(',').map(Number), t = a[2].split(',').map(Number);
        return { w: hd[0], h: hd[1], folds: hd[2], cells: dec(a[1], hd[0], hd[1]), target: { w: t[0], h: t[1], cells: dec(a[3], t[0], t[1]) } };
    }

    var EPOCH = Date.UTC(2026, 10, 29);
    function dayNumber(d) { d = d || new Date(); var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor((t - EPOCH) / 86400000) + 1; }

    var api = { VERSION: 1, H: H, V: V, D: D, A: A, Q1: Q1, Q2: Q2, Q3: Q3, Q4: Q4, STROKES: STROKES, flipH: flipH, flipV: flipV,
        fold: fold, allFolds: allFolds, key: key, same: same, solve: solve, make: make, encode: encode, decode: decode, LEVELS: LEVELS, dayNumber: dayNumber };
    root.Crease = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
