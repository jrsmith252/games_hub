/* Builds Grapevine's villages: node tools/make-bank.js  ->  puzzles.js
   For every village the solver tries every set of people to whisper to, so `whispers` is the true fewest, and there
   are only a few ways to do it with that many (with a deadline, usually just one). Numbers never change once
   released: add more only on the end. */
const G = require('../engine.js'), fs = require('fs'), path = require('path');
const seen = new Set();
function take(level, n, firstSeed) {
    const out = [];
    for (let seed = firstSeed; out.length < n; seed++) {
        const v = G.make(seed, level); if (!v) continue;
        const e = G.encode(v); if (seen.has(e)) continue;
        const s = G.solve(G.decode(e), 6, 50);
        if (s.k !== v.whispers || s.ways.length > G.LEVELS[level].ways) continue;
        seen.add(e); out.push(e);
    }
    return out;
}
// the first few start with one whisper, then two
const intro = take('intro', 8, 1).sort((a, b) => G.decode(a).whispers - G.decode(b).whispers || G.decode(a).n - G.decode(b).n);
const levels = [].concat(intro, take('easy', 14, 1000), take('medium', 14, 2000), take('hard', 12, 3000), take('expert', 12, 4000));
const ROT = ['medium', 'hard', 'expert'], daily = [];
for (let i = 0; i < 180; i++) daily.push(...take(ROT[i % 3], 1, 10000 + i * 40));
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.js'), '/* Grapevine villages, made and checked by tools/make-bank.js. */\nwindow.GRAPEVINE_LEVELS = ' + JSON.stringify(levels) + ';\nwindow.GRAPEVINE_DAILY = ' + JSON.stringify(daily) + ';\n');
console.log('levels', levels.length, 'daily', daily.length);
