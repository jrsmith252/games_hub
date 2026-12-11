/* Guards the dailies: node tools/check-daily.js
   Dailies from day DAILY_FROM are made on the phone from the day's number. If a change to engine.js would change any
   of the next 400 days' dailies (or the endless levels 101-400), this fails. Run it after touching engine.js. To
   deliberately accept the change (only for puzzles nobody can have played yet!), delete the fingerprint file and
   run it again. */
const P = require('../engine.js'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const FILE = path.join(__dirname, 'daily-fingerprint.txt'), h = crypto.createHash('sha256');
for (let d = P.DAILY_FROM; d < P.DAILY_FROM + 400; d++) h.update(d + P.encode(P.dailyPuzzle(d)) + '\n');
for (let n = 101; n <= 400; n++) h.update('L' + n + P.encode(P.endless(n)) + '\n');
const fp = h.digest('hex');
if (!fs.existsSync(FILE)) { fs.writeFileSync(FILE, fp + '\n'); console.log('Recorded fingerprint:', fp); }
else if (fs.readFileSync(FILE, 'utf8').trim() !== fp) { console.error('FAIL: coming dailies or endless levels would change.'); process.exit(1); }
else console.log('OK: dailies and endless levels unchanged.');
