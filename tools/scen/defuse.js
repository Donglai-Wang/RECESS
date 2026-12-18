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
    const me = G.players.get(G.localId);
    // plant by host directly at site A centre, then defuse as D
    const s = D.World.sites[0];
    const o = me.squad === 1 ? 2 : 1; DF.side = { [me.squad]: 'D', [o]: 'A' }; me.team = 'D';
    DF.phase = 'planted'; DF.t = 40; DF.bomb = { st: 'planted', x: s.cx, y: 0, z: s.cz, yaw: 0.5, s: 'A', c: null }; DF.dirty = true;
    G.me.pos.set(s.cx + 1.2, 0, s.cz + 0.3); G.me.yaw = Math.atan2(1.2, 0.3); G.me.pitch = -0.75;
    __step(6);
    return { st: DF.bomb.st };
  })));
  await shot('d0_look');
  await ev(() => { RECESS_DEBUG.dfKey('KeyE', true); });
  let last = 0;
  for (const [t, n] of [[0.3, 'd1'], [2.5, 'd2'], [5.5, 'd3']]) { await ev((k) => __step(k), Math.round((t - last) * 30)); last = t; await shot(n); }
  log(JSON.stringify(await ev(() => { __step(60); return RECESS_DEBUG.DF.bomb.st; })));
  await shot('d4');
};
