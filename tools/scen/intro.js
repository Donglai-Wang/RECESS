module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  const mode = process.env.MODE || 'snd';
  await ev((mode) => { const D = RECESS_DEBUG; D.dismissAttract(); D.MENU.mode = mode; document.getElementById('bPractice').click(); }, mode);
  await wait(150); await shot('i0_card');
  await page.waitForFunction(() => !RECESS_DEBUG.G.loading, { timeout: 30000 });
  for (const [t, n] of [[0.6, 'i1'], [1.8, 'i2'], [3.0, 'i3'], [3.6, 'i4'], [4.6, 'i5']]) {
    await ev((t) => { const D = RECESS_DEBUG; while (D.Intro.t < t && D.Intro.on) D.tick(1 / 30); for (let i = 0; i < 3; i++) D.tick(1/30); }, t);
    await wait(100); await shot(n);
  }
  log(JSON.stringify(await ev(() => { const D = RECESS_DEBUG; return { alive: D.G.alive, w: D.G.w && D.G.w.slots, cur: D.G.w && D.G.w.cur, intro: D.Intro.on }; })));
};
