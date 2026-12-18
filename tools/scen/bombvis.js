const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  await startMatch(page, ev, 'snd', 'portables');
  await fakeClock(ev);
  log(JSON.stringify(await ev(() => {
    const D = RECESS_DEBUG, G = D.G, DF = D.DF;
    D.Intro.t = 99; __step(1);
    let n = 0; while (DF.phase !== 'live' && n++ < 2000) __step(1);
    for (const p of G.players.values()) if (p.isBot) p.brain.frozenUntil = 1e9;
    const s = D.World.sites[0];
    DF.phase = 'planted'; DF.t = 40; DF.bomb = { st: 'planted', x: s.cx, y: 0, z: s.cz, yaw: 0.5, s: 'A', c: null }; DF.dirty = true;
    G.me.pos.set(s.cx + 1.2, 0, s.cz + 0.3); G.me.yaw = Math.atan2(1.2, 0.3); G.me.pitch = -0.6;
    __step(6);
    const m = DF.bombMesh; const v = m.position.clone().project(D.R.camera);
    return { has: !!m, vis: m && m.visible, pos: m && m.position.toArray(), inScene: m && m.parent === D.R.scene, ndc: v.toArray().map(x => +x.toFixed(2)), cam: D.R.camera.position.toArray(), key: DF.bombKey };
  })));
  await shot('bv');
};
