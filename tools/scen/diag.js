const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, log, wait }) => {
  await wait(1200);
  await startMatch(page, ev, 'snd', process.env.MAP || 'park');
  await fakeClock(ev);
  await ev((t) => { window.__T = t; }, process.env.TEAM || 'A');
  const r = await ev(() => {
    const D = RECESS_DEBUG, G = D.G, DF = D.DF; D.Intro.t = 99; __step(1);
    G.match.botTarget = 11; D.hostBalanceBots();
    const me = G.players.get(G.localId); const out = []; const dt = 1 / 30;
    for (let i = 0; i < 30 * 150; i++) {
      window.__fake.adv(33.3); G.timers.update(dt); D.hostTick(dt);
      if (me.alive && (DF.phase === 'freeze' || DF.phase === 'live')) { me.alive = false; G.alive = false; if (DF.bomb.c === me.id) { const a = [...G.players.values()].find(q => q.team === 'A' && q.alive && q.brain); if (a) DF.bomb.c = a.id; } }
      if (DF.phase === 'live' && i % 90 === 0) {
        const plan = DF.plan; const att = [...G.players.values()].filter(p => p.team === (window.__T || 'A') && p.alive && p.brain).map(p => { const S = p.brain.df || {}; const m = p.brain.m.pos; return `${p.id}${DF.bomb.c === p.id ? '*' : ''}:s${S.stage}/${S.route}${S.holdSite || ''}w${(S.watch||0).toFixed(1)}@${m.x.toFixed(0)},${m.z.toFixed(0)}${p.brain.visible ? 'V' : ''}${p.brain.dhold ? 'H' : ''}`; });
        out.push(`t=${(DF.roundTime - DF.t).toFixed(0)} site=${plan && plan.site} exec=${plan && plan.exec ? 'Y' : 'n'} ready=${plan && plan.ready ? plan.ready.size : 0} D=${[...G.players.values()].filter(p => p.team === 'D' && p.alive).length} | ${att.join(' ')}`);
      }
      if (DF.phase === 'post') { out.push('END ' + DF.bomb.st); break; }
    }
    return out;
  });
  r.forEach(l => log(l));
};
