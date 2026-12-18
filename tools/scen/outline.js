const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await startMatch(page, ev, process.env.MODE || 'ffa', process.env.MAP || 'school');
  await fakeClock(ev);
  await ev(() => {
    const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(60);
    const bots = [...G.players.values()].filter(p => p.brain);
    bots.forEach((p, i) => { p.brain.frozenUntil = 1e9; p.brain.m.pos.set(-1.5 + i * 0.9, 0, -14 - [4, 12, 22, 34, 48][i % 5]); p.brain.m.yaw = Math.PI; });
    G.me.pos.set(0, 0, -12); G.me.yaw = 0; G.me.pitch = -0.03; __step(30);
  });
  await shot('ol_' + (process.env.TAG || 'x'));
};
