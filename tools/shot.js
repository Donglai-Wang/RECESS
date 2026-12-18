// Headless test/screenshot harness for RECESS.
// Usage: node tools/shot.js <path/to/RECESS.html> <scenario.js> [outDir]
// scenario.js: module.exports = async ({ page, shot, ev, wait, log }) => { ... }
//   ev(fnOrString, ...args) -> page.evaluate ; shot('name') -> writes outDir/name.png ; wait(ms)
//   Game internals are on window.RECESS_DEBUG (G, World, R, VM, tick, hostTick, ...).
// Console errors from the page are printed with [page-error].
const path = require('path'), fs = require('fs');
const puppeteer = require('puppeteer-core');
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
(async () => {
  const [html, scen, outDir = path.join(path.dirname(path.resolve(html)), 'shots')] = process.argv.slice(2);
  if (!html || !scen) { console.log('usage: node shot.js <html> <scenario.js> [outDir]'); process.exit(1); }
  fs.mkdirSync(outDir, { recursive: true });
  const size = (process.env.SHOT_SIZE || '1280x720').split('x').map(Number);
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', `--window-size=${size[0]},${size[1]}`, '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
    defaultViewport: { width: size[0], height: size[1] },
  });
  const page = await browser.newPage();
  let errs = 0;
  page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning' || process.env.SHOT_VERBOSE) console.log(`[page-${t}]`, m.text().slice(0, 400)); if (t === 'error') errs++; });
  page.on('pageerror', e => { console.log('[page-error]', (e && e.stack || e + '').slice(0, 800)); errs++; });
  const url = 'file:///' + path.resolve(html).replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  if (!process.env.SHOT_NOWAIT) await page.waitForFunction(() => window.RECESS_DEBUG, { timeout: 60000 });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const shot = async name => { const f = path.join(outDir, name + '.png'); await page.screenshot({ path: f }); console.log('shot', f); return f; };
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  try { await require(path.resolve(scen))({ page, shot, ev, wait, log: console.log }); }
  catch (e) { console.log('[scenario-error]', e && e.stack || e); errs++; }
  console.log('page errors:', errs);
  await browser.close();
})();
