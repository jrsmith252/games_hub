/* Checks that every playable puzzle and deal can be won, including future dailies.
   Run from the repo root: node tools/check-winnable.js [game ...]   (no names = everything; takes a while)
   Each check uses the game's own engine and solver, so it tests exactly what players get.
   DAYS_AHEAD sets how far ahead dailies are checked (from Daily #1 or each game's first daily). */
const path = require('path'), fs = require('fs');
global.self = global; global.window = global;
const ROOT = path.join(__dirname, '..'), G = p => path.join(ROOT, 'games', p);
const DAYS_AHEAD = +(process.env.DAYS || 760);
const only = process.argv.slice(2);
let failures = 0;
const report = (game, what, ok, total, extra) => {
    const bad = total - ok; if (bad) failures++;
    console.log((bad ? 'FAIL ' : 'ok   ') + game.padEnd(14) + what.padEnd(46) + ok + '/' + total + (extra ? '  ' + extra : ''));
};
const checks = {};

// Trickle: the stored bank, every made daily, and practice past the bank. Winnable = the solver finds a way with the
// puzzle's ramps (the 5-pour daily limit doesn't matter: with the right ramps one pour wins).
checks.trickle = () => {
    const T = require(G('trickle/engine.js')); require(G('trickle/puzzles.js'));
    const B = window.TRICKLE_BANK, LV = ['easy', 'medium', 'hard'];
    const win = p => p && T.solve(p, 1, 2e7).count >= 1;
    let ok = 0, n = 0;
    for (const lv of LV) for (const s of B[lv]) { n++; if (win(T.decode(s))) ok++; }
    report('trickle', 'stored puzzles (practice 1-300, dailies 1-13)', ok, n);
    ok = 0; n = 0; const t = Date.now(), bad = [];
    for (let d = T.DAILY_FROM; d <= T.DAILY_FROM + DAYS_AHEAD; d++) for (const lv of LV) { n++; if (win(T.dailyPuzzle(d, lv))) ok++; else bad.push(d + lv); }
    report('trickle', 'dailies day ' + T.DAILY_FROM + '-' + (T.DAILY_FROM + DAYS_AHEAD), ok, n, bad.slice(0, 5).join(' ') + ' ' + ((Date.now() - t) / 1000).toFixed(0) + 's');
    ok = 0; n = 0;
    for (let k = 301; k <= 400; k++) for (const lv of LV) { n++; if (win(T.practicePuzzle(k, lv))) ok++; }
    report('trickle', 'practice past the bank (301-400)', ok, n);
};

// Spot On: the dailies cycle through the first 100 stored puzzles of each level and practice uses the whole bank, so
// checking the bank covers every daily to come. Each must have exactly one answer.
checks['spot-on'] = () => {
    const E = require(G('spot-on/engine.js')); require(G('spot-on/puzzles.js'));
    const B = window.SPOTON_BANK;
    for (const lv of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = [];
        B[lv].forEach((s, i) => { const p = E.decode(s), r = E.countSolutions(p, 2, 5e6); if (r === 1 || (r && r.count === 1)) ok++; else bad.push(i + 1); });
        report('spot-on', lv + ': stored puzzles (practice and dailies)', ok, B[lv].length, bad.length ? 'not one answer: #' + bad.slice(0, 8).join(' #') : '');
    }
};

// Deduce: the daily case for two years and the numbered cases, each solvable by reasoning alone.
checks.deduce = () => {
    const E = require(G('deduce/engine.js'));
    let ok = 0, bad = [];
    for (let d = 1; d <= DAYS_AHEAD; d++) { const p = E.dailyCase(d); if (E.solve(p).solved) ok++; else bad.push(d); }
    report('deduce', 'daily cases 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, bad.slice(0, 8).join(' '));
    ok = 0; bad = [];
    for (let n = 1; n <= 500; n++) { const p = E.generate(n); if (E.solve(p).solved) ok++; else bad.push(n); }
    report('deduce', 'numbered cases 1-500', ok, 500, bad.slice(0, 8).join(' '));
};

// Crackword and Fourfold: every daily answer is the right length, plain letters, and in the shared British/American
// answer list (so it's accepted as a guess whichever spelling is chosen); Fourfold's four are different words.
checks.crackword = () => {
    require(G('crackword/words.js')); require(G('crackword/spelling.js'));
    const W = window.CRACKWORD_WORDS, D = window.CrackDaily;
    for (const n of [4, 5, 6]) {
        const A = new Set(W[n].a.split(' ')); let ok = 0, bad = [];
        for (let d = 1; d <= DAYS_AHEAD; d++) { const w = D.crackword(n, d); if (w && w.length === n && /^[a-z]+$/.test(w) && A.has(w)) ok++; else bad.push(d + ':' + w); }
        report('crackword', n + '-letter dailies 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, bad.slice(0, 5).join(' '));
    }
    for (const n of [4, 5, 6]) { const A = W[n].a.split(' ').concat((W[n].aUK || '').split(' '), (W[n].aUS || '').split(' ')).filter(Boolean); const good = A.filter(w => w.length === n && /^[a-z]+$/.test(w)).length; report('crackword', n + '-letter practice answers', good, A.length); }
};
checks.fourfold = () => {
    require(G('crackword/words.js')); require(G('crackword/spelling.js'));
    const W = window.CRACKWORD_WORDS, D = window.CrackDaily, A = new Set(W[5].a.split(' '));
    let ok = 0, bad = [];
    for (let d = 1; d <= DAYS_AHEAD; d++) { const f = D.fourfold(d); if (f.length === 4 && new Set(f).size === 4 && f.every(w => w.length === 5 && A.has(w))) ok++; else bad.push(d); }
    report('fourfold', 'dailies 1-' + DAYS_AHEAD + ' (four different words)', ok, DAYS_AHEAD, bad.slice(0, 5).join(' '));
};


// Card dailies: every deal in games/cards/daily-deals.js re-proved with the game's own solver (they were proved when
// made; this proves it again). Spider 2 suits: every checked deal in spider/deals.js, and the day's rearranged forms
// of them (columns swapped among those dealt alike, and spades/hearts swapped: the same game, mirrored). Slow: ~30 min.
checks.cards = () => {
    require(G('cards/daily-deals.js'));
    const C = window.CARD_DAILY;
    const GAMES = [['freecell', 'FreeCell', 'freecell', []], ['tripeaks', 'TriPeaks', 'tripeaks', []], ['pyramid', 'Pyramid', 'pyramid', []],
        ['solitaire', 'Solitaire', 'solitaire', [1]], ['spider1', 'Spider', 'spider', [1]]];
    for (const [key, name, dir, args] of GAMES) {
        require(G(dir + '/engine.js')); const E = window[name], L = C[key] || [], t = Date.now();
        let ok = 0, bad = [];
        L.forEach((seed, i) => { if (E.solve(E.deal(seed, ...args), 200000).win) ok++; else bad.push(i + 1); });
        report(key, 'daily deals 1-' + L.length + (key === 'solitaire' ? ' (Draw 1)' : key === 'spider1' ? ' (1 suit)' : ''), ok, L.length, (bad.length ? 'days ' + bad.slice(0, 6).join(' ') + ' ' : '') + ((Date.now() - t) / 1000).toFixed(0) + 's');
    }
};
// Spider's checked deals (2 suits: practice and dailies) and the 2-suit dailies as dealt each day.
checks.spider = () => {
    require(G('spider/deals.js')); require(G('spider/engine.js'));
    const E = window.Spider, B = window.SPIDER_DEALS;
    for (const suits of Object.keys(B).filter(k => B[k].length)) {
        let ok = 0, bad = [];
        B[suits].forEach(seed => { if (E.solve(E.deal(seed, +suits), 2000000).win) ok++; else bad.push(seed); });
        report('spider', suits + '-suit checked deals (practice; 2 = dailies)', ok, B[suits].length, bad.slice(0, 5).join(' '));
    }
    // The day's rearranged form is the same game with the columns relabelled (and maybe spades/hearts swapped). The solver
    // searches columns in a fixed order, so it can be slow on a relabelled deal; instead, prove it directly: work out the
    // relabelling by matching columns, then replay the stored deal's winning moves, relabelled, and check they win.
    if (B[2]) {
        const sw = x => (Math.floor(x / 13) ^ 1) * 13 + x % 13, same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
        const paths = {};
        let ok = 0, n = 0, bad = [];
        for (let day = 1; day <= DAYS_AHEAD; day++) {
            n++; const seed = B[2][(day - 1) % B[2].length];
            const plain = E.deal(seed, 2), dealt = E.deal(seed, 2, day);
            if (!paths[seed]) { const r = E.solve(E.clone(plain), 2000000); paths[seed] = r.win ? r.path : null; }
            let proved = false;
            for (const swap of [false, true]) {
                const inv = []; let fine = true;
                for (let j = 0; j < 10 && fine; j++) { const col = swap ? plain.cols[j].map(sw) : plain.cols[j]; const c = dealt.cols.findIndex(x => same(x, col)); if (c < 0) fine = false; else inv[j] = c; }
                if (!fine || new Set(inv).size !== 10 || !paths[seed]) continue;
                const st = E.clone(dealt);
                const moved = paths[seed].every(m => E.apply(st, m.from === undefined ? m : Object.assign({}, m, { from: inv[m.from], to: inv[m.to] })) !== false);
                if (moved && E.won(st)) { proved = true; break; }
            }
            if (proved) ok++; else bad.push(day);
        }
        report('spider', '2-suit dailies 1-' + DAYS_AHEAD + ' (winning moves replayed)', ok, n, bad.slice(0, 6).join(' '));
    }
};

// Level games. LEVELS sets how many of the endless ones to check (default 300).
const LEVELS = +(process.env.LEVELS || 300);
const timed = (fn) => { const t = Date.now(); const r = fn(); return [r, ((Date.now() - t) / 1000).toFixed(0) + 's']; };

// Way Out: the 150 stored levels, then levels made on the phone; each is played through to the end by the engine.
checks['way-out'] = () => {
    const E = require(G('way-out/engine.js')), stored = require(G('way-out/levels.json'));
    const play = L => !!(L && E.playThrough(L, L.blocks, 200000));
    let ok = 0, bad = [];
    stored.forEach(L => { if (play(L)) ok++; else bad.push(L.number); });
    report('way-out', 'stored levels 1-' + stored.length, ok, stored.length, bad.slice(0, 8).join(' '));
    if (LEVELS <= stored.length) return;
    const [r, t] = timed(() => { let ok2 = 0, bad2 = []; for (let n = stored.length + 1; n <= LEVELS; n++) { if (play(E.generate(n))) ok2++; else bad2.push(n); } return [ok2, bad2]; });
    report('way-out', 'made levels ' + (stored.length + 1) + '-' + LEVELS, r[0], LEVELS - stored.length, r[1].slice(0, 8).join(' ') + ' ' + t);
};
// Moving In: each level has exactly one way to fit the rooms.
checks['moving-in'] = () => {
    const E = require(G('moving-in/engine.js'));
    const [r, t] = timed(() => { let ok = 0, bad = []; for (let n = 1; n <= LEVELS; n++) { const L = E.generate(n); if (L && E.countSolutions(L) === 1) ok++; else bad.push(n); } return [ok, bad]; });
    report('moving-in', 'levels 1-' + LEVELS + ' (one answer each)', r[0], LEVELS, r[1].slice(0, 8).join(' ') + ' ' + t);
};
// Balance and Kingdoms: each level can be finished by reasoning alone (the engines' step-by-step solvers).
checks.balance = () => {
    const E = require(G('balance/engine.js'));
    for (const lv of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = [];
        for (let d = 1; d <= DAYS_AHEAD; d++) { const pz = E.dailyPuzzle(d, lv); if (pz && E.solveHuman(pz, 99).solved) ok++; else bad.push(d); }
        report('balance', lv + ' dailies 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, bad.slice(0, 6).join(' '));
    }
    let ok = 0; const P = 300; for (let i = 1; i <= P; i++) { const pz = E.practicePuzzle(['easy', 'medium', 'hard'][i % 3], i * 7919); if (pz && E.solveHuman(pz, 99).solved) ok++; }
    report('balance', 'practice puzzles (sample of ' + P + ')', ok, P, '');
};
checks['spot-trio'] = () => {
    const E = require(G('spot-trio/engine.js'));
    for (const lv of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = [];
        for (let d = 1; d <= DAYS_AHEAD; d++) {
            const pz = E.dailyPuzzle(d, lv);
            // solvable by reasoning alone (which proves one answer), and a full search agrees there's only one
            if (pz && E.logicSolve(pz, 2).solved && E.countSolutions(pz, 2, 5000000).count === 1) ok++; else bad.push(d);
        }
        report('spot-trio', lv + ' dailies 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, bad.slice(0, 6).join(' '));
    }
};
// Stitchwork: each daily and practice level is solved line by line, which proves it has exactly one answer.
checks.stitchwork = () => {
    const E = require(G('stitchwork/engine.js'));
    for (const lv of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = [], easier = 0; const want = E.DAILY[lv].want;
        for (let d = 1; d <= DAYS_AHEAD; d++) { const pz = E.dailyPuzzle(d, lv); if (pz && E.lineSolve(pz).solved) ok++; else bad.push(d); if (pz.rounds < want.min) easier++; }
        report('stitchwork', lv + ' dailies 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, (easier ? easier + ' easier than planned ' : '') + bad.slice(0, 6).join(' '));
    }
    const [r, t] = timed(() => { let ok = 0, bad = []; for (let n = 1; n <= LEVELS; n++) { const pz = E.generate(n); if (pz && E.lineSolve(pz).solved) ok++; else bad.push(n); } return [ok, bad]; });
    report('stitchwork', 'levels 1-' + LEVELS, r[0], LEVELS, r[1].slice(0, 8).join(' ') + ' ' + t);
};
checks.kingdoms = () => {
    const E = require(G('kingdoms/engine.js'));
    for (const lv of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = [];
        for (let d = 1; d <= DAYS_AHEAD; d++) { const pz = E.dailyPuzzle(d, lv); if (pz && E.solveHuman(pz, 99).solved) ok++; else bad.push(d); }
        report('kingdoms', lv + ' dailies 1-' + DAYS_AHEAD, ok, DAYS_AHEAD, bad.slice(0, 6).join(' '));
    }
    const [r, t] = timed(() => { let ok = 0, bad = []; for (let n = 1; n <= LEVELS; n++) { const pz = E.generate(n); if (pz && E.solveHuman(pz, 99).solved) ok++; else bad.push(n); } return [ok, bad]; });
    report('kingdoms', 'levels 1-' + LEVELS, r[0], LEVELS, r[1].slice(0, 8).join(' ') + ' ' + t);
};
// Depot Dash: each level can be cleared with the bays it gives you (searched exactly).
checks['depot-dash'] = () => {
    const E = require(G('depot-dash/engine.js'));
    const N = Math.min(LEVELS, +(process.env.DEPOT || 150));
    const [r, t] = timed(() => { let ok = 0, bad = []; for (let n = 1; n <= N; n++) { const L = E.generate(n); if (L && (E.solveWith(L, L.bays, 3e6) || {}).ok === true) ok++; else bad.push(n); } return [ok, bad]; });
    report('depot-dash', 'levels 1-' + N + ' (with the bays given)', r[0], N, r[1].slice(0, 8).join(' ') + ' ' + t);
};
// Kindred: four groups of four, sixteen different words, and no word that also fits another group.
checks.kindred = () => {
    const E = require(G('kindred/engine.js'));
    let ok = 0, bad = [];
    for (let n = 1; n <= LEVELS; n++) {
        const L = E.build(n), gs = L && L.groups;
        const fine = gs && gs.length >= 3 && gs.every(g => g.words.length === 4) && new Set([].concat(...gs.map(g => g.words))).size === gs.length * 4 &&
            gs.every((g, i) => g.words.every(w => gs.every((h, j) => { const cat = E.categories.find(c => c.name === h.name); return i === j || !cat || !E.clash(w, cat); })));
        if (fine) ok++; else bad.push(n);
    }
    report('kindred', 'levels 1-' + LEVELS + ' (each word fits one group only; 1-2 have 3 groups)', ok, LEVELS, bad.slice(0, 8).join(' '));
};
// Pick & Mix: random refills, so a level can be lost to bad luck. Winnable here: the computer player wins it in a
// fair share of 30 games (these levels were set from such play).
checks['pick-and-mix'] = () => {
    const E = require(G('pick-and-mix/engine.js')); require(G('pick-and-mix/levels.js'));
    const Ls = window.PICKMIX_LEVELS; let ok = 0, low = [];
    Ls.forEach((L, i) => { let w = 0; for (let k = 1; k <= 30; k++) if (E.botGame(L, k * 7919 + i).won) w++; if (w >= 3) ok++; else low.push((i + 1) + ':' + w + '/30'); });
    report('pick-and-mix', 'levels 1-' + Ls.length + ' (bot wins at least 3 in 30)', ok, Ls.length, low.slice(0, 8).join(' '));
};

// Shared helper: the hub's seeded random numbers, lifted from shared/hub.js (the rest of it needs a browser).
function hubRandom() {
    const hub = fs.readFileSync(path.join(ROOT, 'shared/hub.js'), 'utf8'), i = hub.indexOf('window.HubRandom = {');
    let d = 0, k = hub.indexOf('{', i); for (; k < hub.length; k++) { if (hub[k] === '{') d++; else if (hub[k] === '}') { d--; if (!d) break; } }
    eval(hub.slice(i, k + 1) + ';'); return window.HubRandom;
}
// Word Search: every puzzle has all its words placed, each findable exactly where it was put.
checks['word-search'] = () => {
    const html = fs.readFileSync(G('word-search/index.html'), 'utf8');
    const a = html.indexOf('        const THEMES = {'), b = html.indexOf('        // GEN-END>>');
    const W = new Function('HubRandom', html.slice(a, b) + '\nreturn { THEMES: THEMES, generatePuzzle: generatePuzzle, findOccurrences: findOccurrences, posKey: posKey };')(hubRandom());
    for (const theme of Object.keys(W.THEMES)) {
        let ok = 0, bad = [];
        for (let id = 1; id <= LEVELS + 100; id++) {   // numbered puzzles, then 100 like the 'random puzzle' button's
            const seed = id <= LEVELS ? theme.charCodeAt(0) * 1000000 + id : (1765000000000 + id * 104729) >>> 0, p = W.generatePuzzle(theme, seed);
            const fine = p && p.words.every(w => { const occ = W.findOccurrences(p.grid, w); return occ.length === 1 && W.posKey(occ[0]) === W.posKey(p.wordPositions[w]); });
            if (fine) ok++; else bad.push(id);
        }
        report('word-search', theme + ': puzzles 1-' + LEVELS + ' + 100 random', ok, LEVELS + 100, bad.slice(0, 6).join(' '));
    }
};

// Sudoku: the page's own puzzle maker (lifted out), and an independent count: every puzzle has exactly one answer,
// so a number the game marks wrong really is wrong.
checks.sudoku = () => {
    const html = fs.readFileSync(G('sudoku/index.html'), 'utf8');
    const grab = name => { const i = html.indexOf('        function ' + name + '('); let d = 0; for (let k = html.indexOf('{', i); k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}') { d--; if (!d) return html.slice(i, k + 1); } } };
    const di = html.indexOf('        const DIFFICULTY = {'), DIFF = html.slice(di, html.indexOf('};', di) + 2);
    const S = new Function('HubRandom', 'let solution, puzzle, given; const state = {};\n' + DIFF + '\n' + ['getRemoveCount', 'generateSudoku', 'countAnswers', 'fillBoard', 'isValid'].map(grab).join('\n') +
        '\nreturn { make(d, id, seed) { state.difficulty = d; state.puzzleId = id; generateSudoku(seed || d.charCodeAt(0) * 1000000 + id); return puzzle.map(r => r.slice()); } };')(hubRandom());
    function count(g, cap) {
        let n = 0; const cells = []; for (let i = 0; i < 81; i++) if (!g[i / 9 | 0][i % 9]) cells.push(i);
        const ok = (r, c, v) => { for (let k = 0; k < 9; k++) if (g[r][k] === v || g[k][c] === v || g[(r / 3 | 0) * 3 + (k / 3 | 0)][(c / 3 | 0) * 3 + k % 3] === v) return false; return true; };
        (function rec(i) { if (n >= cap) return; if (i === cells.length) { n++; return; } const r = cells[i] / 9 | 0, c = cells[i] % 9; for (let v = 1; v <= 9; v++) if (ok(r, c, v)) { g[r][c] = v; rec(i + 1); g[r][c] = 0; } })(0);
        return n;
    }
    for (const d of ['easy', 'medium', 'hard']) {
        let ok = 0, bad = []; const N = Math.min(LEVELS, 150);
        for (let id = 1; id <= N + 50; id++) { const g = S.make(d, id, id > N ? (1765000000000 + id * 104729) : 0); if (count(g, 2) === 1) ok++; else bad.push(id); }
        report('sudoku', d + ': puzzles 1-' + N + ' + 50 random (one answer)', ok, N + 50, bad.slice(0, 6).join(' '));
    }
};

for (const g of Object.keys(checks)) if (!only.length || only.includes(g)) checks[g]();
console.log(failures ? failures + ' check(s) FAILED' : 'All checks passed');
process.exit(failures ? 1 : 0);
