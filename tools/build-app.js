// Gathers the files the phone apps need into www/ (the same files the website publishes), for Capacitor.
// Run: npm run build:app   (npm run ios / npm run android also sync and open the native project)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'www');
const PARTS = ['index.html', 'catalogue.js', 'privacy.html', 'support.html', 'manifest.webmanifest', 'sw.js', 'shared', 'icons', 'games'];   // as .github/workflows/pages.yml
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
let files = 0;
function copy(from, to) {
    const st = fs.statSync(from);
    if (st.isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) { if (f === 'tools' || f.startsWith('.')) continue; copy(path.join(from, f), path.join(to, f)); } }
    else { fs.copyFileSync(from, to); files++; }
}
for (const p of PARTS) copy(path.join(ROOT, p), path.join(OUT, p));
console.log('www/ ready:', files, 'files');
