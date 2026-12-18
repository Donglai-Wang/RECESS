const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, 'ffa', 'school');
  await fakeClock(ev);
  log(JSON.stringify(await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(2);
    const bots = [...G.players.values()].filter(p => p.brain);
    for (const p of bots) p.brain.frozenUntil = 1e9;
    const b = bots[0], m = G.me;
    m.pos.set(0, 0, -14); m.yaw = 0; m.pitch = -0.05; __step(5);
    b.brain.m.pos.set(0, 0, -15.6); b.hp = 100; __step(10);
    D.switchSlot(2); __step(25); G.paused = false;
    D.localMelee(false);
    const mp = G.w.meleePending;
    const cam = D.R.camera.position;
    return { mp, vis: b.vis && [b.vis.x, b.vis.y, b.vis.z], cam: [cam.x, cam.y, cam.z], me: [m.pos.x, m.pos.y, m.pos.z], bpos: [b.brain.m.pos.x, b.brain.m.pos.y, b.brain.m.pos.z], paused: G.paused, alive: G.alive, st: G.match.state };
  })));
};
