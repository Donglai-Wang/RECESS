const { startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  for (let k = 0; k < 3; k++) {
    for (const [mode, map] of [['snd', 'park'], ['gungame', 'portables'], ['prophunt', 'park']]) {
      await startMatch(page, ev, mode, map);
      await ev(() => { const D = RECESS_DEBUG; D.Intro.t = 99; for (let i = 0; i < 60; i++) D.tick(1 / 30); });
      await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /LEAVE/i.test(x.textContent)); b && b.click(); });
      await wait(300);
    }
    log('loop', k, JSON.stringify(await ev(() => { const r = RECESS_DEBUG.R.renderer.info; return { geo: r.memory.geometries, tex: r.memory.textures }; })));
  }
  log(JSON.stringify(await ev(() => { const r = RECESS_DEBUG.R.renderer.info; return { geo: r.memory.geometries, tex: r.memory.textures, prog: r.programs.length, mode: RECESS_DEBUG.G.mode, map: RECESS_DEBUG.World.mapId }; })));
};
