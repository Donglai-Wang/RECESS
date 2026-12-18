const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, 'ffa', 'school');
  await fakeClock(ev);
  log(JSON.stringify(await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(60);
    const bots = [...G.players.values()].filter(p => p.brain);
    for (const p of bots) p.brain.frozenUntil = 1e9;
    const b = bots[0], m = G.me;
    m.pos.set(0, 0, -10); m.yaw = 0; m.pitch = -0.02; __step(5);
    b.brain.m.pos.set(0.3, 0, -16); b.brain.m.yaw = 0.5; __step(20);
    G.paused = false; m.pitch = Math.atan2(1.3 - 1.62, 6);
    b.hp = 5; b.brain.m.yaw = 0.5; for (let i = 0; i < 8 && b.alive; i++) { G.paused = false; G.w.nextFire = 0; D.localFire(); __step(2); }
    G.alive = false; G.deadInfo = null; const c = D.R.camera; c.position.set(3.2, 1.6, -15.5); c.lookAt(0.3, 0.6, -17); window.__cam = () => { c.position.set(5.5, 2.6, -13.5); c.lookAt(0.6, 0.3, -18); };
    return { alive: b.alive };
  })));
  for (const [n, k] of [['d1', 3], ['d2', 9], ['d3', 16], ['d4', 60]]) { await ev(k => { for (let i = 0; i < k; i++) { __step(1); window.__cam(); } RECESS_DEBUG.R.renderer.render(RECESS_DEBUG.R.scene, RECESS_DEBUG.R.camera); }, k); await shot(n); }
};
