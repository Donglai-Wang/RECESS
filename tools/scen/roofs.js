const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, 'ffa', 'park');
  await fakeClock(ev);
  for (const [n, p, y, pi] of [['r1', [-20, 6.5, 5], 0.8, -0.45], ['r2', [10, 8, 15], -2.4, -0.5], ['r3', [0, 14, 30], 0, -0.6]]) {
    await ev((p, y, pi) => { const D = RECESS_DEBUG; D.Intro.t = 99; D.G.alive = false; D.G.deadInfo = null; __step(2); const c = D.R.camera; c.position.set(...p); c.rotation.set(pi, y, 0, 'YXZ'); D.R.renderer.render(D.R.scene, c); }, p, y, pi);
    await shot(n);
  }
};
