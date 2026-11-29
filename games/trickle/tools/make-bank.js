/* Builds Trickle's puzzle bank: node tools/make-bank.js  ->  puzzles.js
   Each puzzle is checked by the solver: it can be won with the ramps given, it needs every one of them, pouring with
   no ramps fails, and there are only a few ways to win (Hard: at most 3). Numbers never change once released:
   to add more, raise COUNT and the new ones go on the end. */
const T = require('../engine.js'), fs = require('fs'), path = require('path');
const COUNT = { easy: 300, medium: 300, hard: 300 };
const bank = {};
for (const lv of Object.keys(COUNT)) {
    const seen = new Set(), list = [];
    for (let seed = 1; list.length < COUNT[lv]; seed++) {
        const p = T.make(seed, lv); if (!p) continue;
        const e = T.encode(p); if (seen.has(e)) continue;
        const s = T.solve(T.decode(e), 10);
        if (!s.count || s.count > T.LEVELS[lv].maxAnswers || s.min < p.ramps || T.pour(p, {}).won) continue;
        seen.add(e); list.push(e);
    }
    bank[lv] = list; console.log(lv, list.length);
}
fs.writeFileSync(path.join(__dirname, '..', 'puzzles.js'), '/* Trickle puzzles, made and checked by tools/make-bank.js. Puzzle numbers are positions in these lists. */\nwindow.TRICKLE_BANK = ' + JSON.stringify(bank).replace(/\],"/g, '],\n"') + ';\n');
