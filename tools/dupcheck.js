// finds top-level identifiers declared in more than one src file (all files share one scope)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../src'), seen = new Map();
function declNames(line) {
  const m = /^(const|let|var)\s+(.*)$/.exec(line); if (!m) return [];
  const out = []; let depth = 0, start = 0; const s = m[2];
  const parts = [];
  for (let i = 0; i < s.length; i++) { const c = s[i]; if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; else if (c === ',' && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; } else if (c === ';' && depth === 0) break; }
  parts.push(s.slice(start));
  for (const p of parts) { const n = /^\s*([A-Za-z_$][\w$]*)\s*(=|$)/.exec(p); if (n) out.push(n[1]); }
  return out;
}
for (const f of fs.readdirSync(dir).filter(f => /^\d+_.*\.js$/.test(f)).sort()) {
  const names = new Set();
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    const fn = /^(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)/.exec(line); if (fn) names.add(fn[1]);
    for (const n of declNames(line)) names.add(n);
  }
  for (const n of names) { if (!seen.has(n)) seen.set(n, []); seen.get(n).push(f); }
}
let bad = 0; for (const [n, l] of seen) if (l.length > 1) { bad++; console.log('DUP', n, l.join(' ')); }
console.log(bad ? bad + ' duplicates' : 'no duplicates');
