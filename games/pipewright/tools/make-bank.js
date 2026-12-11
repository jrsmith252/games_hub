/* Builds Pipewright's puzzles: node tools/make-bank.js  ->  puzzles.js
   Every puzzle comes from a working pipe with its pieces then turned at random. The solver works out the fewest taps
   that fix it (par), and checks that answer really works. Numbers never change once released: add more only on the end. */
const P = require('../engine.js'), fs = require('fs'), path = require('path');
const seen = new Set();
function take(level, n, firstSeed) {
    const out = [];
    for (let seed = firstSeed; out.length < n; seed++) {
        const p = P.make(seed, level); if (!p) continue;
        const e = P.encode(p); if (seen.has(e)) continue;
        const q = P.decode(e);
        const sol = P.solve(q); if (!P.won(q, p.answer) || P.won(q, q.cells) || !sol || sol.taps !== q.par || !P.won(q, sol.target)) continue;
        seen.add(e); out.push(e);
    }
    return out;
}
// A quick ramp (December 2026): a few gentle starters, then bigger boards and more outlets fast.
//   1-3 3x3 · 4-8 4x4 · 9-15 5x5 · 16-25 5x5 two outlets · 26-40 6x6 two outlets · 41-60 7x7 two outlets
//   61-80 7x7 three outlets · 81-100 8x8 three outlets
const levels = [].concat(take('intro', 3, 1), take('easy', 5, 1000), take('medium', 7, 2000), take('hard', 10, 3000),
    take('expert', 15, 4000), take('master', 20, 5000), take('grand', 20, 6000), take('giant', 20, 7000));
// the stored dailies (used before day 14) stay exactly as published
const daily = JSON.parse(fs.readFileSync(path.join(__dirname, 'old-dailies.json'), 'utf8'));
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.js'), '/* Pipewright puzzles, made and checked by tools/make-bank.js. */\nwindow.PIPEWRIGHT_LEVELS = ' + JSON.stringify(levels) + ';\nwindow.PIPEWRIGHT_DAILY = ' + JSON.stringify(daily) + ';\n');
console.log('levels', levels.length, 'daily', daily.length);
