// one-off patch helper: node scripts/patch.js scripts/p_xxx.js   (module exports [[file, a, b], ...])
// validates every replacement first, then writes — never leaves files half-patched
const fs = require('fs'), path = require('path');
const list = require(path.resolve(process.argv[2]));
const cache = {};
for (const [file, a, b] of list) {
  const f = path.join(__dirname, '..', 'src', file);
  if (cache[f] === undefined) cache[f] = fs.readFileSync(f, 'utf8');
  if (!cache[f].includes(a)) { console.error('MISSING in ' + file + ': ' + a.slice(0, 100)); process.exit(1); }
  cache[f] = cache[f].split(a).join(b);
}
for (const f in cache) fs.writeFileSync(f, cache[f]);
console.log('patched', list.length);
