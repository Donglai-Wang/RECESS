// two real game instances in one browser: A hosts a Defusal room (PeerJS cloud broker), B joins by code
module.exports = async ({ page, shot, wait, log }) => {
  await wait(1500);
  const fr = n => page.frames().find(f => f.name() === n || f.url().includes('RECESS') && f !== page.mainFrame() && page.frames().indexOf(f) === n);
  const frames = page.frames().filter(f => f !== page.mainFrame());
  const [A, B] = frames;
  await A.waitForFunction(() => window.RECESS_DEBUG, { timeout: 60000 }); await B.waitForFunction(() => window.RECESS_DEBUG, { timeout: 60000 });
  await A.evaluate(() => { const D = RECESS_DEBUG; D.dismissAttract(); D.MENU.mode = 'snd'; D.MENU.map = 'park'; D.MENU.mapMode = 'snd'; document.getElementById('bHost').click(); });
  await wait(500);
  await A.evaluate(() => document.getElementById('hGo').click());
  let code = null;
  for (let i = 0; i < 40 && !code; i++) { await wait(1000); code = await A.evaluate(() => (RECESS_DEBUG.Net && RECESS_DEBUG.Net.code) || null); }
  log('room code', code);
  if (!code) { log('host status', await A.evaluate(() => document.getElementById('hostStatus').textContent)); return; }
  await B.evaluate((c) => { const D = RECESS_DEBUG; D.dismissAttract(); document.getElementById('codeIn').value = c; document.getElementById('bJoin').click(); }, code);
  for (let i = 0; i < 30; i++) { await wait(1000); const st = await B.evaluate(() => ({ mode: RECESS_DEBUG.G.mode, loading: !!RECESS_DEBUG.G.loading, map: RECESS_DEBUG.World.mapId, n: RECESS_DEBUG.G.players.size, js: document.getElementById('joinStatus').textContent })); if (st.mode === 'play' && !st.loading) { log('client', JSON.stringify(st)); break; } if (i % 5 === 4) log('waiting', JSON.stringify(st)); }
  await wait(6000);
  log('host sees', await A.evaluate(() => [...RECESS_DEBUG.G.players.values()].filter(p => !p.isBot).map(p => p.name + ':' + p.team + ':' + p.kskin).join(', ')));
  log('client sees', await B.evaluate(() => JSON.stringify({ phase: RECESS_DEBUG.DF.phase, players: RECESS_DEBUG.G.players.size, me: RECESS_DEBUG.G.localId, alive: RECESS_DEBUG.G.alive })));
  await shot('mp');
};
