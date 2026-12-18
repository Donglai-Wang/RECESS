module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1500);
  await ev(() => RECESS_DEBUG.dismissAttract()); await wait(500);
  log('before', await ev(() => !document.getElementById('bAdmin').classList.contains('hidden')));
  await page.keyboard.type('principal'); await wait(600);
  log('after', await ev(() => !document.getElementById('bAdmin').classList.contains('hidden')));
  await ev(() => { document.querySelector('[data-tab="loadout"]').click(); }); await wait(800);
  await shot('adm_loadout');
  await ev(() => document.getElementById('bAdmin').click()); await wait(400); await shot('adm_menu_panel');
};
