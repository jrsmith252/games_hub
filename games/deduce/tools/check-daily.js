// Fails if a change to engine.js would alter a coming daily case. Run: node games/deduce/tools/check-daily.js
// After a deliberate change that only affects days not yet played, update FROM and the fingerprint.
const E = require('../engine.js'), crypto = require('crypto');
const FROM = 1, DAYS = 400, WANT = '49fc6f44405253e8';
const h = crypto.createHash('sha256'), t0 = Date.now();
let slow = 0;
for (let d = FROM; d < FROM + DAYS; d++) {
    const t = Date.now(), p = E.dailyCase(d);
    slow = Math.max(slow, Date.now() - t);
    if (!E.solve(p).solved) { console.log('day', d, 'not solvable by deduction'); process.exit(1); }
    h.update(d + '|' + p.title + '|' + p.cats.map(c => c.labels.join(',')).join(';') + '|' + p.clues.map(c => c.text).join('|') + '\n');
}
const fp = h.digest('hex').slice(0, 16);
console.log('days', FROM, 'to', FROM + DAYS - 1, 'fingerprint', fp, 'slowest', slow + 'ms', 'total', (Date.now() - t0) + 'ms');
if (WANT !== 'RECORD' && fp !== WANT) { console.log('CHANGED: coming daily cases would differ'); process.exit(1); }
