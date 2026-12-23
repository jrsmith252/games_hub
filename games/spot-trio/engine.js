/* Spot Trio: puzzle maker and solvers (began as a three-square-piece prototype of Spot On).
   A puzzle is an odd-shaped board, a tray of pieces three squares long (straight or L-shaped, each square showing
   1-6 spots, like a die) that exactly covers it, and outlined regions with rules: an exact total, "all the same",
   "all different", "under" or "over" a number. Pieces can be turned but not flipped over.
   The maker lays the pieces out first, so there's always an answer, then sets rules until the spots on every square
   can only come out one way. Seeded, so a seed always gives the same puzzle. */
(function (root) {
    'use strict';
    function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    // pieces: how many, board box, region sizes, share of rules that stay exact totals after loosening
    var LEVELS = {
        easy: { n: 4, W: 5, H: 5, maxRegion: 3, loosen: 0.55, blank: 0.15, maxLevel: 1, minHard: 0 },
        medium: { n: 6, W: 6, H: 6, maxRegion: 4, loosen: 0.8, blank: 0.2, maxLevel: 2, minHard: 0 },
        hard: { n: 8, W: 6, H: 7, maxRegion: 4, loosen: 1, blank: 0.3, maxLevel: 2, minHard: 1 }
    };
    // the two shapes, as squares [x, y] in order along the piece
    var SHAPES = { I: [[0, 0], [1, 0], [2, 0]], L: [[0, 0], [0, 1], [1, 1]] };

    // a piece's four turns: squares [x, y, value], moved so the top-left is at 0,0, sorted top-to-bottom then left-to-right;
    // turns that look the same are dropped
    function turns(piece) {
        var out = [], seen = {};
        var sq = SHAPES[piece.shape].map(function (s, i) { return [s[0], s[1], piece.v[i]]; });
        for (var t = 0; t < 4; t++) {
            var minX = Infinity, minY = Infinity;
            sq.forEach(function (s) { minX = Math.min(minX, s[0]); minY = Math.min(minY, s[1]); });
            var n = sq.map(function (s) { return [s[0] - minX, s[1] - minY, s[2]]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
            var key = n.map(function (s) { return s.join(','); }).join(';');
            if (!seen[key]) { seen[key] = 1; out.push(n); }
            sq = sq.map(function (s) { return [-s[1], s[0], s[2]]; });   // a quarter turn
        }
        return out;
    }

    // ---------- does a region still work? (empty squares are null; spots run 1-6) ----------
    function check(rule, vals) {
        var s = 0, k = 0, seen = {}, first = null, i, v;
        for (i = 0; i < vals.length; i++) { v = vals[i]; if (v === null || v === undefined) { k++; continue; } s += v; }
        var full = k === 0;
        switch (rule.type) {
            case 'sum': if (s + k > rule.n || s + 6 * k < rule.n) return 'bad'; return full ? 'ok' : 'open';
            case 'lt': if (s + k >= rule.n) return 'bad'; return full ? 'ok' : 'open';
            case 'gt': if (s + 6 * k <= rule.n) return 'bad'; return full ? 'ok' : 'open';
            case 'eq': for (i = 0; i < vals.length; i++) { v = vals[i]; if (v === null || v === undefined) continue; if (first === null) first = v; else if (v !== first) return 'bad'; } return full ? 'ok' : 'open';
            case 'ne': for (i = 0; i < vals.length; i++) { v = vals[i]; if (v === null || v === undefined) continue; if (seen[v]) return 'bad'; seen[v] = 1; } return full ? 'ok' : 'open';
            default: return full ? 'ok' : 'open';
        }
    }

    // ---------- solver: how many different spot layouts satisfy every rule? (stops at `limit`) ----------
    // p: { W, H, cells: [index], regions: [{ cells, rule }], pieces: [{ shape, v }] }
    function countSolutions(p, limit, budget) {
        limit = limit || 2; budget = budget || 300000;
        var W = p.W, isCell = {}, vals = {}, regionOf = {}, steps = 0, grids = {}, found = 0, first = null;
        p.cells.forEach(function (c) { isCell[c] = 1; vals[c] = null; });
        p.regions.forEach(function (g, i) { g.cells.forEach(function (c) { regionOf[c] = i; }); });
        // identical pieces are interchangeable: group them
        var kinds = {}, list = [];
        p.pieces.forEach(function (pc) { var k = pc.shape + pc.v.join(''); if (!kinds[k]) { kinds[k] = { piece: pc, n: 0, turns: turns(pc) }; list.push(kinds[k]); } kinds[k].n++; });
        var order = p.cells.slice().sort(function (a, b) { return a - b; });
        var placing = [];
        function ok(c) { var ri = regionOf[c]; if (ri === undefined) return true; var g = p.regions[ri]; return check(g.rule, g.cells.map(function (x) { return vals[x]; })) !== 'bad'; }
        function go(from) {
            if (found >= limit || steps > budget) return;
            steps++;
            var c = -1;
            for (var i = from; i < order.length; i++) if (vals[order[i]] === null) { c = order[i]; from = i; break; }
            if (c < 0) {
                var key = order.map(function (x) { return vals[x]; }).join('');
                if (!grids[key]) { grids[key] = 1; found++; if (!first) first = placing.slice(); }
                return;
            }
            var cx = c % W, cy = Math.floor(c / W);
            for (var k = 0; k < list.length; k++) {
                var kd = list[k]; if (!kd.n) continue;
                for (var t = 0; t < kd.turns.length; t++) {
                    var sq = kd.turns[t], ax = cx - sq[0][0], ay = cy - sq[0][1], cs = [], fits = true;
                    // the first square of a turn (top row, leftmost) lands on c, the first empty square
                    for (var s = 0; s < 3; s++) {
                        var x = ax + sq[s][0], y = cy + sq[s][1] - sq[0][1];
                        if (x < 0 || x >= W) { fits = false; break; }
                        var q = y * W + x;
                        if (!isCell[q] || vals[q] !== null) { fits = false; break; }
                        cs.push(q);
                    }
                    if (!fits) continue;
                    for (s = 0; s < 3; s++) vals[cs[s]] = sq[s][2];
                    var good = ok(cs[0]) && ok(cs[1]) && ok(cs[2]);
                    if (good) { kd.n--; placing.push({ kind: kd.piece, turn: t, cells: cs }); go(from); placing.pop(); kd.n++; }
                    for (s = 0; s < 3; s++) vals[cs[s]] = null;
                    if (found >= limit || steps > budget) return;
                }
            }
        }
        go(0);
        return { count: found, complete: steps <= budget, steps: steps, first: first };
    }

    // ---------- reasoning solver: can it be solved one forced step at a time? ----------
    // Level 1 steps: a square only one placement can still cover, or a piece with only one place left to go.
    // Level 2 step: "if this piece went here, the simple steps would hit a dead end", so it can't go there.
    // Every step is forced, so a full solve also proves the answer is the only one. Returns { solved, level, hard }.
    function logicSolve(p, maxLevel) {
        var W = p.W, isCell = {}, regionOf = {};
        p.cells.forEach(function (c) { isCell[c] = 1; });
        p.regions.forEach(function (g, i) { g.cells.forEach(function (c) { regionOf[c] = i; }); });
        var kinds = [], byKey = {};
        p.pieces.forEach(function (pc) { var k = pc.shape + pc.v.join(''); if (byKey[k] === undefined) { byKey[k] = kinds.length; kinds.push({ piece: pc, n: 0 }); } kinds[byKey[k]].n++; });
        // every way any piece could lie on the board
        var cands = [];
        kinds.forEach(function (kd, ki) {
            turns(kd.piece).forEach(function (sq) {
                p.cells.forEach(function (c) {
                    var x0 = c % W - sq[0][0], y0 = Math.floor(c / W) - sq[0][1], cs = [];
                    for (var s = 0; s < 3; s++) { var x = x0 + sq[s][0], y = y0 + sq[s][1], q = y * W + x; if (x < 0 || x >= W || !isCell[q]) return; cs.push(q); }
                    cands.push({ k: ki, cells: cs, vals: sq.map(function (z) { return z[2]; }) });
                });
            });
        });
        function regionOk(st, ri) { var g = p.regions[ri]; return check(g.rule, g.cells.map(function (c) { return st.vals[c] === undefined ? null : st.vals[c]; })) !== 'bad'; }
        function fitsNow(st, cd) {
            if (!st.alive[cd.i] || !st.left[cd.k]) return false;
            for (var s = 0; s < 3; s++) if (st.vals[cd.cells[s]] !== undefined) return false;
            for (s = 0; s < 3; s++) st.vals[cd.cells[s]] = cd.vals[s];
            var ok = true, seen = {};
            for (s = 0; s < 3 && ok; s++) { var ri = regionOf[cd.cells[s]]; if (ri !== undefined && !seen[ri]) { seen[ri] = 1; ok = regionOk(st, ri); } }
            for (s = 0; s < 3; s++) delete st.vals[cd.cells[s]];
            return ok;
        }
        // would placing cd leave an empty patch whose size isn't a multiple of 3? (no set of pieces could fill it)
        function leavesGap(st, cd) {
            var mine = {}; cd.cells.forEach(function (c) { mine[c] = 1; });
            var seen = {};
            for (var i = 0; i < p.cells.length; i++) {
                var c0 = p.cells[i]; if (seen[c0] || mine[c0] || st.vals[c0] !== undefined) continue;
                var stack = [c0], n = 0; seen[c0] = 1;
                while (stack.length) {
                    var c = stack.pop(); n++; var x = c % W;
                    var nb = [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W];
                    for (var j = 0; j < 4; j++) { var q = nb[j]; if (q >= 0 && isCell[q] && !seen[q] && !mine[q] && st.vals[q] === undefined) { seen[q] = 1; stack.push(q); } }
                }
                if (n % 3) return true;
            }
            return false;
        }
        function place(st, cd) { for (var s = 0; s < 3; s++) st.vals[cd.cells[s]] = cd.vals[s]; st.left[cd.k]--; st.placed++; }
        // simple steps until stuck; false = a dead end (a square nobody can cover, or a piece with nowhere to go)
        function simple(st) {
            for (;;) {
                var live = cands.filter(function (cd) { return st.alive[cd.i] && fitsNow(st, cd) && !leavesGap(st, cd); });
                live.forEach(function (cd) { if (!fitsNow(st, cd)) st.alive[cd.i] = 0; });
                cands.forEach(function (cd) { if (st.alive[cd.i] && live.indexOf(cd) < 0) st.alive[cd.i] = 0; });
                if (st.placed === p.pieces.length) return true;
                var cover = {}, perKind = {};
                live.forEach(function (cd) { cd.cells.forEach(function (c) { (cover[c] = cover[c] || []).push(cd); }); (perKind[cd.k] = perKind[cd.k] || []).push(cd); });
                for (var i = 0; i < p.cells.length; i++) { var c = p.cells[i]; if (st.vals[c] === undefined && !cover[c]) return false; }
                for (var k = 0; k < kinds.length; k++) if (st.left[k] && !perKind[k]) return false;
                var step = null;
                for (i = 0; i < p.cells.length && !step; i++) { c = p.cells[i]; if (st.vals[c] === undefined && cover[c].length === 1) step = cover[c][0]; }
                for (k = 0; k < kinds.length && !step; k++) if (st.left[k] && perKind[k].length === 1) step = perKind[k][0];
                if (!step) return 'stuck';
                place(st, step);
            }
        }
        function copy(st) { var v = {}; for (var c in st.vals) v[c] = st.vals[c]; return { vals: v, left: st.left.slice(), alive: st.alive.slice(), placed: st.placed }; }
        cands.forEach(function (cd, i) { cd.i = i; });
        var st = { vals: {}, left: kinds.map(function (kd) { return kd.n; }), alive: cands.map(function () { return 1; }), placed: 0 }, level = 1, hard = 0;
        for (;;) {
            var r = simple(st);
            if (r === true) return { solved: true, level: level, hard: hard };
            if (r === false || maxLevel < 2) return { solved: false, level: level, hard: hard };
            // level 2: rule out placements that lead straight to a dead end
            // (one round rules out every placement that dead-ends; hard counts the rounds)
            var cut = false;
            for (var i = 0; i < cands.length; i++) {
                var cd = cands[i]; if (!st.alive[cd.i] || !fitsNow(st, cd)) continue;
                var t = copy(st); place(t, cd);
                if (simple(t) === false) { st.alive[cd.i] = 0; cut = true; }
            }
            if (!cut) return { solved: false, level: 2, hard: hard };
            level = 2; hard++;
        }
    }

    // ---------- maker ----------
    function make(seed, level) {
        var L = LEVELS[level] || LEVELS.easy;
        for (var attempt = 0; attempt < 400; attempt++) {
            var r = rng((seed * 7919 + attempt * 104729 + 17) >>> 0);
            var p = tryMake(r, L);
            if (p) { p.level = level; p.seed = seed; return p; }
        }
        return null;
    }
    function tryMake(r, L) {
        var W = L.W, H = L.H, taken = {}, pieces = [], cellsOf = [];
        function inBox(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
        // 1. lay the pieces out as one connected blob
        for (var i = 0; i < L.n; i++) {
            var spots = [];
            if (!i) spots.push(Math.floor(H / 2) * W + Math.floor((W - 2) / 2));
            else Object.keys(taken).forEach(function (c) { c = +c; var x = c % W, y = Math.floor(c / W); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if (inBox(nx, ny) && !taken[ny * W + nx]) spots.push(ny * W + nx); }); });
            shuffle(spots, r);
            var done = false;
            for (var a = 0; a < spots.length && !done; a++) {
                var shape = r() < 0.5 ? 'I' : 'L', v = [1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)];
                var piece = { shape: shape, v: v }, ts = shuffle(turns(piece), r);
                for (var t = 0; t < ts.length && !done; t++) {
                    for (var s = 0; s < 3 && !done; s++) {
                        var sx = spots[a] % W, sy = Math.floor(spots[a] / W), cs = [], fits = true;
                        for (var k = 0; k < 3; k++) {
                            var x = sx + ts[t][k][0] - ts[t][s][0], y = sy + ts[t][k][1] - ts[t][s][1];
                            if (!inBox(x, y) || taken[y * W + x]) { fits = false; break; }
                            cs.push(y * W + x);
                        }
                        if (!fits) continue;
                        cs.forEach(function (c, k2) { taken[c] = { v: ts[t][k2][2], piece: i }; });
                        pieces.push(piece); cellsOf.push(cs); done = true;
                    }
                }
            }
            if (!done) return null;
        }
        var cells = Object.keys(taken).map(Number).sort(function (a, b) { return a - b; });
        var val = {}; cells.forEach(function (c) { val[c] = taken[c].v; });
        // 2. split the board into regions of 1..maxRegion squares
        var left = {}; cells.forEach(function (c) { left[c] = 1; });
        var regions = [];
        shuffle(cells.slice(), r).forEach(function (c) {
            if (!left[c]) return;
            var size = r() < 0.15 ? 1 : 2 + Math.floor(r() * (L.maxRegion - 1)), g = [c]; delete left[c];   // mostly 2+ squares
            while (g.length < size) {
                var nb = [];
                g.forEach(function (q) { var x = q % W; [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W].forEach(function (n) { if (n >= 0 && left[n]) nb.push(n); }); });
                if (!nb.length) break;
                var pick = nb[Math.floor(r() * nb.length)]; g.push(pick); delete left[pick];
            }
            regions.push({ cells: g.sort(function (a, b) { return a - b; }), rule: null });
        });
        // leftover one-square regions join a neighbouring region with room (a few stay, as gentle footholds)
        regions.slice().forEach(function (g) {
            if (g.cells.length !== 1 || r() < 0.25) return;
            var c = g.cells[0], x = c % W, best = null;
            [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W].forEach(function (n) {
                regions.forEach(function (h) { if (h !== g && h.cells.indexOf(n) >= 0 && h.cells.length <= L.maxRegion && (!best || h.cells.length < best.cells.length)) best = h; });
            });
            if (best) { best.cells.push(c); best.cells.sort(function (a2, b2) { return a2 - b2; }); regions.splice(regions.indexOf(g), 1); }
        });
        // 3. every region starts with its exact total (one-square regions too), then we loosen while the answer stays the only one
        function sum(g) { return g.cells.reduce(function (a, c) { return a + val[c]; }, 0); }
        regions.forEach(function (g) { g.rule = { type: 'sum', n: sum(g) }; });
        var p = { W: W, H: H, cells: cells, regions: regions, pieces: shuffle(pieces.slice(), r) };
        if (!logicSolve(p, L.maxLevel).solved) return null;
        shuffle(regions.slice(), r).forEach(function (g) {
            if (r() > L.loosen) return;
            var vs = g.cells.map(function (c) { return val[c]; }), s = sum(g), options = [];
            if (g.cells.length > 1 && vs.every(function (x) { return x === vs[0]; })) options.push({ type: 'eq' });
            if (g.cells.length > 1 && vs.every(function (x, i) { return vs.indexOf(x) === i; })) options.push({ type: 'ne' });
            if (s < 6 * vs.length) options.push({ type: 'lt', n: s + 1 + Math.floor(r() * 2) });
            if (s > vs.length) options.push({ type: 'gt', n: s - 1 - Math.floor(r() * 2) });
            if (r() < L.blank) options.unshift({ type: 'none' });
            var keep = g.rule;
            for (var o = 0; o < options.length; o++) {
                var cand = options[o];
                if ((cand.type === 'lt' && cand.n > 6 * vs.length) || (cand.type === 'gt' && cand.n < vs.length)) continue;
                g.rule = cand;
                if (logicSolve(p, L.maxLevel).solved) return;   // still solvable by reasoning alone: keep the looser rule
                g.rule = keep;
            }
        });
        var grade = logicSolve(p, L.maxLevel);
        if (!grade.solved || grade.hard < L.minHard) return null;
        p.grade = grade;
        p.solution = cells.map(function (c) { return val[c]; });
        p.answer = cellsOf.map(function (cs, i) { return { piece: i, cells: cs }; });
        // the pieces in the tray, in a fixed shuffled order; answer[] refers to the laid-out order, so map it
        var trayIndex = p.pieces.map(function (pc) { return pieces.indexOf(pc); });
        p.answer = p.answer.map(function (a) { return { tray: trayIndex.indexOf(a.piece), cells: a.cells }; });
        return p;
    }

    // daily: one puzzle per day and difficulty, the same for everyone; practice: from any seed
    var dcache = {}, SALT = { easy: 101, medium: 211, hard: 307 };
    function dailyPuzzle(day, lv) {
        var k = day + ':' + lv; if (dcache[k]) return dcache[k];
        var pz = make((Math.imul(day, 2654435761) ^ Math.imul(SALT[lv] || 101, 40503)) >>> 0, LEVELS[lv] ? lv : 'easy');
        if (pz) pz.daily = day;
        return (dcache[k] = pz);
    }
    function practicePuzzle(lv, seed) { var pz = make(((seed >>> 0) ^ 0x5bd1e995) >>> 0, LEVELS[lv] ? lv : 'easy'); if (pz) pz.pseed = seed >>> 0; return pz; }

    var api = { make: make, logicSolve: logicSolve, dailyPuzzle: dailyPuzzle, practicePuzzle: practicePuzzle, check: check, countSolutions: countSolutions, turns: turns, LEVELS: LEVELS, SHAPES: SHAPES };
    if (typeof module !== 'undefined') module.exports = api;
    root.SpotTrio = api;
})(typeof window !== 'undefined' ? window : this);
