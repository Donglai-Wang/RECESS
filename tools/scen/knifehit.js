const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { const D = RECESS_DEBUG; D.ADM.unlocked = true; D.setKskin('emerald'); RECESS_ARMS.setKnife('karambit'); });
  await startMatch(page, ev, 'ffa', 'school');
  await fakeClock(ev);
  log(JSON.stringify(await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(60);
    const bots = [...G.players.values()].filter(p => p.brain);
    for (const p of bots) p.brain.frozenUntil = 1e9;
    const b = bots[0], m = G.me;
    m.pos.set(0, 0, -14); m.yaw = 0; m.pitch = -0.05; __step(5);
    b.brain.m.pos.set(0, 0, -15.6); b.brain.m.yaw = 0; b.hp = 100; __step(10);
    D.switchSlot(2); __step(25); G.paused = false;
    D.localMelee(false); for (let i = 0; i < 4; i++) { G.paused = false; __step(1); }
    return { hp: b.hp, alive: b.alive, cur: D.G.w.slots[D.G.w.cur] };
  })));
  await shot('kh1');
  await ev(() => { RECESS_DEBUG.G.paused = false; __step(3); }); await shot('kh2');
  log(JSON.stringify(await ev(() => { __step(20); RECESS_DEBUG.G.paused = false; RECESS_DEBUG.localMelee(true); __step(8); return 1; })));
  await shot('kh3');
};
