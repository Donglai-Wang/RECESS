module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1500);
  await ev(() => { RECESS_DEBUG.dismissAttract(); }); await wait(300);
  await ev(() => document.querySelector('[data-tab="loadout"]').click()); await wait(800);
  await shot('lo_gun');
  await page.click('.loTabs button[data-lt="knife"]'); await wait(600);
  // click on the TEXT of an unlocked finish (was dead before)
  const tn = await page.$('.kskin:not(.lock) .tn'); if (tn) await tn.click();
  await wait(500);
  log(JSON.stringify(await ev(() => ({ kskin: RECESS_DEBUG.SETTINGS.kskin, tab: RECESS_DEBUG.MENU.loTab }))));
  await shot('lo_knife');
  await ev(() => { RECESS_DEBUG.ADM.unlocked = true; }); await page.click('.loTabs button[data-lt="gun"]'); await page.click('.loTabs button[data-lt="knife"]'); await wait(200);
  const em = await page.$('.kskin[data-s="emerald"] .tn'); await em.click(); await wait(800);
  await shot('lo_knife2');
};
