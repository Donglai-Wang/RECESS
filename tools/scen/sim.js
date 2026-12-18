const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  await startMatch(page, ev, process.env.MODE || 'snd', process.env.MAP || 'portables');
  await fakeClock(ev);
  await ev(t => { window.__TUNE = t; }, process.env.TUNE || '{}');
  const r = await ev(async (secs) => {
    const D = RECESS_DEBUG, G = D.G, DF = D.DF;
    D.Intro.t = 99; __step(1);
    G.match.botTarget = 11; D.hostBalanceBots(); Object.assign(D.DF_TUNE, JSON.parse(window.__TUNE || '{}')); 
    const me = G.players.get(G.localId); let prevSc = { 1: 0, 2: 0 }, out0 = { A: 0, D: 0 };
    const out = { rounds: [], plants: 0, defuses: 0, explodes: 0, idle: 0, samples: 0, errs: 0, nades: 0 };
    const origBroadcast = null;
    let lastPhase = '', dt = 1 / 30, still = new Map();
    for (let i = 0; i < secs * 30; i++) {
      window.__fake.adv(dt * 1000);
      try { G.timers.update(dt); D.hostTick(dt); } catch (e) { out.errs++; if (out.errs < 3) out.err = String(e.stack).slice(0, 300); }
      if (me.alive && (DF.phase === 'freeze' || DF.phase === 'live')) { me.alive = false; G.alive = false; if (DF.bomb.c === me.id) { const a = [...G.players.values()].find(q => q.team === 'A' && q.alive && q.brain); if (a) DF.bomb.c = a.id; } DF.dirty = true; }
      if (DF.phase !== lastPhase) {
        if (DF.phase === 'planted') out.plants++;
        if (lastPhase === 'planted' && DF.bomb.st === 'defused') out.defuses++;
        if (lastPhase === 'planted' && DF.bomb.st === 'exploded') out.explodes++;
        if (DF.phase === 'post') { const sq = DF.score[1] > prevSc[1] ? 1 : 2; out0[DF.side[sq]]++; prevSc = { ...DF.score }; }
        if (DF.phase === 'post') out.rounds.push(DF.score[1] + '-' + DF.score[2] + ':' + (DF.bomb.st));
        lastPhase = DF.phase;
      }
      if (i % 15 === 0 && (DF.phase === 'live' || DF.phase === 'planted')) for (const p of G.players.values()) {
        if (!p.brain || !p.alive) continue;
        out.samples++;
        const m = p.brain.m; const k = still.get(p.id) || { x: m.pos.x, z: m.pos.z, yaw: m.yaw, n: 0 };
        const moved = Math.hypot(m.pos.x - k.x, m.pos.z - k.z) > 0.05 || Math.abs(m.yaw - k.yaw) > 0.02;
        k.n = moved ? 0 : k.n + 1; if (k.n > 6) { out.idle++; const b = p.brain; const key = [p.team, b.busy ? 'busy' : '', b.dhold ? 'hold' : '', b.dgoal ? 'goal' : 'nogoal', b.visible ? 'vis' : '', b.path ? 'path' : 'nopath', b.reloadT > 0 ? 'rel' : '', DF.phase].join('|'); out.why = out.why || {}; out.why[key] = (out.why[key] || 0) + 1; } k.x = m.pos.x; k.z = m.pos.z; k.yaw = m.yaw; still.set(p.id, k);
      }
      if (G.match.state === 'ended') break;
    }
    out.idlePct = (out.idle / Math.max(1, out.samples) * 100).toFixed(1) + '%';
    out.final = DF.score; out.sideWins = out0; out.n = [...G.players.values()].map(p => p.squad).join(''); out.nades = (D.NADE_LIST || []).length;
    return out;
  }, +(process.env.SECS || 400));
  log(JSON.stringify(r));
};
