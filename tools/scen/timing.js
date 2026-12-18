module.exports = async ({ ev, shot, wait, log }) => {
  await wait(1500);
  const r = await ev(() => {
    const D = window.RECESS_DEBUG; const out = {};
    let t = performance.now(); D.setWorld('portables', 'df'); out.setWorld = performance.now() - t;
    return out;
  });
  log(JSON.stringify(r));
  const r2 = await ev(() => {
    const D = window.RECESS_DEBUG; D.dismissAttract && D.dismissAttract(); D.MENU.mode = 'snd';
    const t = performance.now(); document.getElementById('bPractice').click(); return performance.now() - t;
  });
  log('practice click ms', r2);
  await wait(2500);
  await shot('df_start');
};
