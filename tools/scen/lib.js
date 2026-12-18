// shared helpers for scenarios: deterministic clock + match start
exports.fakeClock = (ev) => ev(() => {
  if (window.__fake) return; const real = performance.now.bind(performance), base = real(); let off = 0;
  window.__fake = { adv(ms) { off += ms; } };
  performance.now = () => base + off;
  window.__step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { window.__fake.adv(dt * 1000); RECESS_DEBUG.tick(dt); } };
});
exports.startMatch = async (page, ev, mode, map) => {
  await ev((mode, map) => { const D = RECESS_DEBUG; D.dismissAttract(); D.MENU.mode = mode; if (map) { D.MENU.map = map; D.MENU.mapMode = mode; } document.getElementById('bPractice').click(); }, mode, map);
  await page.waitForFunction(() => !RECESS_DEBUG.G.loading, { timeout: 60000 });
};
