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
const levels = [].concat(take('intro', 10, 1), take('easy', 25, 1000), take('medium', 30, 2000), take('hard', 20, 3000), take('expert', 15, 4000));
const ROT = ['medium', 'hard', 'expert'], daily = [];
for (let i = 0; i < 180; i++) daily.push(...take(ROT[i % 3], 1, 10000 + i * 40));
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.js'), '/* Pipewright puzzles, made and checked by tools/make-bank.js. */\nwindow.PIPEWRIGHT_LEVELS = ' + JSON.stringify(levels) + ';\nwindow.PIPEWRIGHT_DAILY = ' + JSON.stringify(daily) + ';\n');
console.log('levels', levels.length, 'daily', daily.length);
