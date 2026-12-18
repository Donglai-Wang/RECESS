const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'dist');
http.createServer((req, res) => {
  const f = path.join(dir, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'RECESS.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(5178, () => console.log('serving on 5178'));
