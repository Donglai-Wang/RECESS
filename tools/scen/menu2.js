module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1500);
  await ev(() => RECESS_DEBUG.dismissAttract()); await wait(5000);
  await shot('m2_a');
  await page.click('#mapCv'); await wait(300); await page.click('#mapCv'); await wait(300);
  await shot('m2_b');
  log(await ev(() => Object.keys(RECESS_DEBUG.HUD.mmCache || {}).join(',') + ' world=' + RECESS_DEBUG.World.mapId));
};
