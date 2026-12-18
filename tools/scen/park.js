const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  for (const mode of ['snd', 'ffa', 'prophunt']) {
    await startMatch(page, ev, mode, 'park');
    await fakeClock(ev);
    const r = await ev(() => { const D = RECESS_DEBUG; __step(140); return { mode: D.G.match.mode, map: D.World.mapId, alive: D.G.alive, b: D.World.bounds, nav: !!D.World }; });
    log(mode, JSON.stringify(r));
    await shot('park_' + mode);
    await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /LEAVE/i.test(x.textContent)); if (b) b.click(); });
    await wait(400);
  }
};
