module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1500);
  await ev(() => { RECESS_DEBUG.dismissAttract(); RECESS_DEBUG.ADM.unlocked = true; });
  await wait(300);
  await ev(() => document.querySelector('[data-tab="loadout"]').click()); await wait(700);
  log(JSON.stringify(await ev(() => {
    const out = [];
    for (const el of [...document.querySelectorAll('.kskin')].slice(0, 6)) {
      const r = el.getBoundingClientRect();
      for (const [fx, fy] of [[0.5, 0.25], [0.5, 0.8], [0.1, 0.8]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy, top = document.elementFromPoint(x, y); out.push(el.dataset.s + '@' + fy + ':' + (top ? (top.id || top.className || top.tagName) : 'null')); }
    }
    return out;
  })));
};
