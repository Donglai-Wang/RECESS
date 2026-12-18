module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { const D = RECESS_DEBUG; D.dismissAttract(); D.MENU.mode = 'snd'; D.MENU.map = 'portables'; D.MENU.mapMode = 'snd'; D.SETTINGS && 0; document.getElementById('bPractice').click(); });
  await page.waitForFunction(() => !RECESS_DEBUG.G.loading, { timeout: 30000 });
  const info = await ev(() => {
    const D = RECESS_DEBUG, G = D.G, DF = D.DF;
    D.Intro.t = 99; D.tick(1/30);
    let n = 0; while (DF.phase !== 'live' && n++ < 2000) { D.tick(1 / 30); }
    for (const p of G.players.values()) if (p.isBot) p.brain.frozenUntil = 1e9;
    const me = G.players.get(G.localId);
    DF.bomb = { st: 'carried', c: G.localId }; DF.dirty = true;
    const s = D.World.sites[0];
    G.me.pos.set(s.cx, s.cy || 0, s.cz); G.me.pitch = -0.6;
    for (let i = 0; i < 10; i++) D.tick(1 / 30);
    D.dfKey('KeyE', true);
    const out = [];
    for (let i = 0; i < 12; i++) { D.tick(1 / 30); out.push([+(performance.now()/1000 - DF.myAct?.t0 || 0).toFixed(2), DF.myAct && DF.myAct.k, [...DF.acts.keys()].join(','), DF.phase, !!D.FPB.rig, G.me.hSpeed().toFixed(2)]); }
    return { team: me.team, out };
  });
  log(JSON.stringify(info));
};
