module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { const D = RECESS_DEBUG; D.dismissAttract(); D.MENU.mode = 'snd'; document.getElementById('bPractice').click(); });
  await page.waitForFunction(() => !RECESS_DEBUG.G.loading, { timeout: 30000 });
  for (let k = 0; k < 6; k++) {
    log(JSON.stringify(await ev(() => { const D = RECESS_DEBUG; for (let i = 0; i < 20; i++) D.tick(1 / 30); const c = D.R.camera; return { t: D.Intro.t.toFixed(2), p: c.position.toArray().map(v => +v.toFixed(1)), q: c.quaternion.toArray().map(v => +v.toFixed(2)), fov: c.fov.toFixed(1), I: { cx: D.Intro.cx, cz: D.Intro.cz, rad: D.Intro.rad, a0: D.Intro.a0, a1: D.Intro.a1 } }; })));
  }
};
