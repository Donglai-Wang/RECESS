const { startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { localStorage.setItem('recess_adm_u', '1'); RECESS_DEBUG.ADM.unlocked = true; });
  await startMatch(page, ev, 'ffa', 'school');
  await wait(500); await ev(() => { RECESS_DEBUG.Intro.t = 99; RECESS_DEBUG.tick(1 / 30); });
  await ev(() => RECESS_DEBUG.admToggle(true)); await wait(300);
  await shot('ae_open');
  await page.keyboard.press('Escape'); await wait(400);
  log(JSON.stringify(await ev(() => ({ office: RECESS_DEBUG.ADM.open, pause: !document.getElementById('mPause').classList.contains('hidden'), ctp: !document.getElementById('clickToPlay').classList.contains('hidden') }))));
  await ev(() => RECESS_DEBUG.admToggle(true)); await wait(200); await page.click('#admBack'); await wait(300);
  log(JSON.stringify(await ev(() => ({ office: RECESS_DEBUG.ADM.open, pause: !document.getElementById('mPause').classList.contains('hidden') }))));
};
