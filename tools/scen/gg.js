const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, 'gungame', 'school');
  await fakeClock(ev);
  const r = await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(30);
    const me = G.players.get(G.localId); const out = { mode: G.match.mode, w0: G.w && G.w.slots.join(',') };
    // bots fight each other for a while
    let maxLvl = 0, n = 0;
    while (G.match.state === 'live' && n++ < 30 * 400) { window.__fake.adv(33.3); G.timers.update(1 / 30); D.hostTick(1 / 30); if (G.alive) G.me.pos.set(0, -40, 0); for (const p of G.players.values()) maxLvl = Math.max(maxLvl, p.ggLvl | 0); }
    out.maxLvl = maxLvl; out.state = G.match.state; out.secs = (n / 30) | 0;
    out.levels = [...G.players.values()].map(p => p.name + ':' + (p.ggLvl | 0) + ':' + (p.brain ? p.brain.weapon : '-')).join(' ');
    return out;
  });
  log(JSON.stringify(r));
  await shot('gg');
};
