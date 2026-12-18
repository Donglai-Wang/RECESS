const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, 'ffa', 'school');
  await fakeClock(ev);
  log(JSON.stringify(await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(60);
    for (const p of G.players.values()) if (p.brain) p.brain.frozenUntil = 1e9;
    G.me.pos.set(0, 0, -25); G.me.yaw = 0; G.me.pitch = 0.1; __step(10);
    return 1;
  })));
  for (const d of [0, 2]) {
    await ev(d => { RECESS_DEBUG.SETTINGS.spray = d; RECESS_DEBUG.G.paused = false; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', key: 'x' })); __step(20); }, d);
    await wait(500); await ev(() => __step(3)); await shot('spray' + d);
    await ev(() => { __step(260); RECESS_DEBUG.G.me.yaw += 0.5; __step(5); });
  }
};
