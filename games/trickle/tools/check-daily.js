/* Guards the dailies: node tools/check-daily.js
   Dailies from day DAILY_FROM are made on the phone from the day's number. If a change to engine.js would change any
   of the next year's dailies, this fails. Run it after touching engine.js. To deliberately accept new dailies (only
   before they've gone live!), delete daily-fingerprint.txt and run it again to record the new fingerprint. */
const T = require('../engine.js'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const FILE = path.join(__dirname, 'daily-fingerprint.txt'), DAYS = 400;
const h = crypto.createHash('sha256');
for (let d = T.DAILY_FROM; d < T.DAILY_FROM + DAYS; d++) for (const lv of ['easy', 'medium', 'hard']) {
    const p = T.dailyPuzzle(d, lv);
    if (!p) { console.error('No puzzle for day', d, lv); process.exit(1); }
    h.update(d + lv + T.encode(p) + '\n');
}
const fp = h.digest('hex');
if (!fs.existsSync(FILE)) { fs.writeFileSync(FILE, fp + '\n'); console.log('Recorded fingerprint for days', T.DAILY_FROM, 'to', T.DAILY_FROM + DAYS - 1, ':', fp); }
else if (fs.readFileSync(FILE, 'utf8').trim() !== fp) { console.error('FAIL: the coming dailies would change.'); process.exit(1); }
else console.log('OK: the next', DAYS, 'days of dailies are unchanged.');
