const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  await startMatch(page, ev, 'snd', process.env.MAP || 'portables');
  await fakeClock(ev);
  const info = await ev(() => {
    const D = RECESS_DEBUG, G = D.G, DF = D.DF;
    D.Intro.t = 99; __step(1);
    let n = 0; while (DF.phase !== 'live' && n++ < 2000) __step(1);
    for (const p of G.players.values()) if (p.isBot) p.brain.frozenUntil = 1e9;
    DF.bomb = { st: 'carried', c: G.localId }; DF.dirty = true;
    const s = D.World.sites[0];
    G.me.pos.set(s.cx, s.cy || 0, s.cz); G.me.pitch = -0.5;
    __step(10);
    D.dfKey('KeyE', true);
    return { team: G.players.get(G.localId).team, site: s.n, act: DF.myAct && DF.myAct.k };
  });
  log(JSON.stringify(info));
  let last = 0;
  for (const [t, n] of [[0.2, 'p1'], [0.9, 'p2'], [1.9, 'p3'], [2.95, 'p4']]) {
    await ev((k) => __step(k), Math.round((t - last) * 30)); last = t;
    await shot(n);
  }
  const r = await ev(() => { const D = RECESS_DEBUG; __step(20); D.dfKey('KeyE', false); __step(20); const b = D.DF.bomb; return { st: b.st, x: b.x, y: b.y, z: b.z, yaw: b.yaw }; });
  log(JSON.stringify(r));
  await shot('p5_after');
  await ev(() => { const D = RECESS_DEBUG, b = D.DF.bomb, c = D.R.camera; c.position.set(b.x + 1.3, b.y + 1.0, b.z + 1.3); c.lookAt(b.x, b.y + 0.1, b.z); c.fov = 45; c.updateProjectionMatrix(); D.R.renderer.render(D.R.scene, c); });
  await shot('p6_world');
};
