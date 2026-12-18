// Builds dist/RECESS.html — a single self-contained file
const fs = require('fs'), path = require('path');
const root = __dirname;
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
let html = rd('src/template.html');
const files = fs.readdirSync(path.join(root, 'src')).filter(f => /^\d+_.*\.js$/.test(f)).sort();
const game = files.map(f => `// ---- ${f} ----\n` + rd('src/' + f)).join('\n');
const sfxDir = path.join(root, 'assets/sfx');
const sfx = {};
if (fs.existsSync(sfxDir)) for (const f of fs.readdirSync(sfxDir)) if (/\.(mp3|ogg|wav)$/i.test(f)) sfx[f.replace(/\.\w+$/, '')] = fs.readFileSync(path.join(sfxDir, f)).toString('base64');
const music = {};
const musDir = path.join(root, 'assets/music');
if (fs.existsSync(musDir)) for (const f of fs.readdirSync(musDir)) if (/\.mp3$/i.test(f)) music[f.replace(/\.\w+$/, '')] = fs.readFileSync(path.join(musDir, f)).toString('base64');
// cartoon fonts (Bangers OFL-1.1, Permanent Marker Apache-2.0) inlined as @font-face
const fontDir = path.join(root, 'assets/fonts');
const FONTS = [['RBang', 'bangers-latin-400-normal.woff2'], ['RMark', 'permanent-marker-latin-400-normal.woff2']];
const fontCss = FONTS.filter(([, f]) => fs.existsSync(path.join(fontDir, f))).map(([n, f]) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fontDir, f)).toString('base64')}) format("woff2");font-display:block}`).join('');
const parts = {
  '/*%FONTS%*/': fontCss,
  '/*%THREE%*/': safe(rd('vendor/three.min.js')),
  '/*%PEER%*/': safe(rd('vendor/peerjs.min.js')),
  '/*%SFX%*/': 'var SFX_DATA=' + JSON.stringify(sfx) + ';var MUSIC_DATA=' + JSON.stringify(music) + ';',
  '/*%GAME%*/': safe('(function(){\n' + game + '\n})();'),
};
const lic = path.join(root, 'assets/sfx/LICENSES.md');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mlic = path.join(root, 'assets/music/LICENSES.md');
html = html.replace('<!--%CREDITS%-->', (fs.existsSync(lic) ? esc(fs.readFileSync(lic, 'utf8')) : 'Built-in fallback sounds.') + (fs.existsSync(mlic) ? '\n\n' + esc(fs.readFileSync(mlic, 'utf8')) : ''));
for (const k in parts) { const i = html.indexOf(k); if (i < 0) { if (k === '/*%FONTS%*/') continue; throw new Error('missing ' + k); } html = html.slice(0, i) + parts[k] + html.slice(i + k.length); }
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/RECESS.html'), html);
console.log('built dist/RECESS.html', (html.length / 1024 / 1024).toFixed(2) + ' MB', 'sfx:', Object.keys(sfx).length, 'files:', files.length);
