const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  for (const mode of ['ffa', 'prophunt', 'snd']) {
    await startMatch(page, ev, mode);
    await fakeClock(ev);
    const r = await ev(() => { const D = RECESS_DEBUG; __step(150); const st = { mode: D.G.match.mode, map: D.World.mapId, alive: D.G.alive, players: D.G.players.size, intro: D.Intro.on }; return st; });
    log(mode, JSON.stringify(r));
    await shot('mode_' + mode);
    await ev(() => { RECESS_DEBUG.G && document.getElementById('pLeave') ? 0 : 0; });
    await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /LEAVE/i.test(x.textContent)); if (b) b.click(); });
    await wait(500);
    log('after leave mode', await ev(() => RECESS_DEBUG.G.mode));
  }
};
