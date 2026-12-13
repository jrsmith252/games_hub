// Picks each card game's daily deal in advance and proves it winnable with the game's own solver.
// Writes games/cards/daily-deals.js. Run: node games/cards/tools/make-daily-deals.js [days]
// Daily #1 is 11 December 2026. Re-running gives the same seeds; to add days, raise the count (earlier days don't change).
// Spider's daily comes from its own checked 2-suit deals (spider/deals.js), so it isn't made here.
const path = require('path'), fs = require('fs');
global.self = global; global.window = global;
const DAYS = +process.argv[2] || 730;
const GAMES = [
    ['freecell', 'FreeCell', [], 0x2f1c9e37],
    ['tripeaks', 'TriPeaks', [], 0x6a09e667],
    ['pyramid', 'Pyramid', [], 0x3c6ef372],
    ['solitaire', 'Solitaire', [1], 0x510e527f],   // Draw 1
];
const out = {};
for (const [g, name, args, salt] of GAMES) {
    require(path.join(__dirname, '../../' + g + '/engine.js'));
    const E = global[name], seeds = [], t0 = Date.now();
    for (let d = 1; d <= DAYS; d++) {
        const s0 = (Math.imul(d, 2654435761) ^ salt) >>> 0;
        let got = 0;
        for (let k = 0; k < 400 && !got; k++) { const sd = (s0 + k * 7919) >>> 0; if (E.solve(E.deal(sd, ...args), 200000).win) got = sd; }
        if (!got) throw new Error(g + ' day ' + d + ': no winnable deal found');
        seeds.push(got);
    }
    out[g] = seeds;
    console.log(g, DAYS, 'days', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
const file = path.join(__dirname, '../daily-deals.js');
fs.writeFileSync(file, '/* Daily deals for the card games, one a day from Daily #1 (11 December 2026), each proved winnable by the\n' +
    '   game\'s own solver. Made by games/cards/tools/make-daily-deals.js; Solitaire is Draw 1. */\n' +
    'window.CARD_DAILY = ' + JSON.stringify(out) + ';\n');
console.log('wrote', file);
