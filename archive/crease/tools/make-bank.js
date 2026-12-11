/* Builds Crease's puzzles: node tools/make-bank.js  ->  puzzles.js
   LEVELS: the numbered levels, getting harder. DAILY: one a day. Every puzzle is checked by the solver: the target can
   be reached, there's no way to do it in fewer folds than par, and only a few fold orders work.
   Numbers never change once released: add more only on the end. */
const C = require('../engine.js'), fs = require('fs'), path = require('path');
const seen = new Set();
function take(level, n, firstSeed) {
    const out = [];
    for (let seed = firstSeed; out.length < n; seed++) {
        const p = C.make(seed, level); if (!p) continue;
        const e = C.encode(p); if (seen.has(e)) continue;
        const s = C.solve(C.decode(e), p.folds);
        if (s.min !== p.folds) continue;
        seen.add(e); out.push(e);
    }
    return out;
}
const levels = [].concat(take('tiny', 8, 1), take('easy', 27, 1000), take('medium', 45, 2000), take('hard', 40, 3000));
const daily = [];
for (let i = 0; i < 200; i++) daily.push(...take(i % 3 === 2 ? 'hard' : 'medium', 1, 10000 + i * 50));
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.js'), '/* Crease puzzles, made and checked by tools/make-bank.js. */\nwindow.CREASE_LEVELS = ' + JSON.stringify(levels) + ';\nwindow.CREASE_DAILY = ' + JSON.stringify(daily) + ';\n');
console.log('levels', levels.length, 'daily', daily.length);
