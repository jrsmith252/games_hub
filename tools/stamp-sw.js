/* Run by the publish workflow on the assembled site: node tools/stamp-sw.js _site
   Writes a fingerprint of every published file into _site/sw.js, so the service worker knows exactly which files
   changed in a release and downloads only those (everything else is copied from the phone's saved copy). Any
   change to any file changes sw.js, so phones notice every release without a manual version bump. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(process.argv[2] || '_site'), files = {};
(function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name), rel = path.relative(root, full).split(path.sep).join('/');
        if (fs.statSync(full).isDirectory()) { walk(full); continue; }
        if (rel === 'sw.js' || name.startsWith('.')) continue;
        files[rel] = crypto.createHash('sha1').update(fs.readFileSync(full)).digest('hex').slice(0, 10);
    }
})(root);
const build = crypto.createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 10);
const swPath = path.join(root, 'sw.js'), sw = fs.readFileSync(swPath, 'utf8');
const out = sw.replace(/const FILES = \{.*\};.*\n/, 'const FILES = ' + JSON.stringify(files) + ';\n').replace(/const BUILD = '[^']*';/, "const BUILD = '" + build + "';");
if (out === sw) { console.error('stamp-sw: markers not found in sw.js'); process.exit(1); }
fs.writeFileSync(swPath, out);
console.log('stamped', Object.keys(files).length, 'files, build', build);
