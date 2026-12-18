module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1500);
  const cdp = await page.target().createCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const r = await ev(() => {
    const D = window.RECESS_DEBUG; const out = {};
    let t = performance.now(); D.setWorld('portables', 'df'); out.setWorld = performance.now() - t;
    t = performance.now(); D.Nav ? 0 : 0;
    return out;
  });
  log(JSON.stringify(r));
  const r2 = await ev(() => new Promise(res => {
    const D = window.RECESS_DEBUG; D.MENU.mode = 'snd';
    const t = performance.now(); document.getElementById('bPractice').click(); const c = performance.now() - t;
    const fr = []; let last = performance.now();
    const f = () => { const n = performance.now(); fr.push(Math.round(n - last)); last = n; if (fr.length < 12) requestAnimationFrame(f); else res({ click: c, frames: fr }); };
    requestAnimationFrame(f);
  }));
  log(JSON.stringify(r2));
};
