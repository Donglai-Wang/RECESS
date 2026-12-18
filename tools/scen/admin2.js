const { startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { localStorage.removeItem('recess_adm_u'); });
  await startMatch(page, ev, 'ffa', 'school');
  await wait(800);
  await ev(() => { RECESS_DEBUG.Intro.t = 99; RECESS_DEBUG.tick(1/30); document.getElementById('mPause').classList.remove('hidden'); });
  for (let i = 0; i < 3; i++) await page.click('#pTitle');
  await wait(200);
  log('row visible', await ev(() => !document.getElementById('pUnlockRow').classList.contains('hidden')));
  await page.click('#pCode'); await page.keyboard.type('principal'); await page.keyboard.press('Enter');
  await wait(300);
  log(JSON.stringify(await ev(() => ({ unlocked: RECESS_DEBUG.ADM.unlocked, hash: RECESS_DEBUG.ADM.hash, ls: localStorage.getItem('recess_adm_h'), val: document.getElementById('pCode').value, row: !document.getElementById('pAdminRow').classList.contains('hidden') }))));
  await shot('adm2');
};
