const { startMatch } = require('./lib');
module.exports = async ({ page, ev, wait, log }) => {
  await wait(1200);
  const [mode, map] = (process.env.CASE || 'ffa:school').split(':');
  const info = () => ev(() => RECESS_DEBUG.R.renderer.info.memory.geometries);
  const seq = [];
  for (let k = 0; k < 4; k++) {
    await startMatch(page, ev, mode, map);
    await ev(() => { const D = RECESS_DEBUG; D.Intro.t = 99; for (let i = 0; i < 90; i++) D.tick(1 / 30); });
    await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /LEAVE/i.test(x.textContent)); b && b.click(); });
    await wait(300); await ev(() => { for (let i = 0; i < 5; i++) RECESS_DEBUG.tick(1 / 30); });
    seq.push(await info());
  }
  log(process.env.CASE, seq.join(' '));
};
