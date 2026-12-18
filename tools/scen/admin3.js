const { startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { localStorage.removeItem('recess_adm_u'); RECESS_DEBUG.dismissAttract(); });
  await wait(400);
  // simulate an IME: value arrives via input events, Enter fires with isComposing
  for (let i = 0; i < 3; i++) await page.click('#mLogo');
  await wait(200);
  await ev(() => { const el = document.getElementById('mCode'); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true })); el.value = 'ｐｒｉｎｃｉｐａｌ'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await wait(900);
  log(JSON.stringify(await ev(() => ({ unlocked: RECESS_DEBUG.ADM.unlocked, crown: !document.getElementById('bAdmin').classList.contains('hidden') }))));
  await shot('adm3');
};
