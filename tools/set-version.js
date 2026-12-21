// Run before every release:  node tools/set-version.js
// Gives the release a new version (date and time), writes it to version.json, and puts the same
// version on every script and style link in the pages. The pages compare themselves with
// version.json when they open and reload once if they are an older copy.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const d = new Date(), p = n => String(n).padStart(2, '0');
const v = process.argv[2] || `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ v }) + '\n');
for (const f of ['index.html', 'lecturer.html']) {
  let s = fs.readFileSync(path.join(root, f), 'utf8');
  s = s.replace(/((?:src|href)="(?:config\.js|js\/[a-z]+\.js|css\/style\.css))(\?v=[^"]*)?"/g, `$1?v=${v}"`);
  s = s.replace(/window\.BUILD = '[^']*'/, `window.BUILD = '${v}'`);
  fs.writeFileSync(path.join(root, f), s);
}
console.log('version', v);
