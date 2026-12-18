const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { RECESS_ARMS.setKnife('karambit'); RECESS_DEBUG.setKskin('emerald'); RECESS_DEBUG.ADM.unlocked = true; });
  await startMatch(page, ev, 'ffa', 'school'); await fakeClock(ev);
  await ev(() => { const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(40); for (const p of G.players.values()) if (p.brain) p.brain.frozenUntil = 1e9; G.me.pos.set(0, 0, -6); G.me.yaw = Math.PI; G.me.pitch = 0.15; document.getElementById('clickToPlay').style.display = 'none'; });
  if (process.env.BASE) await ev(B => { const d = RECESS_ARMS.KNIFE_DEFS.karambit; Object.assign(d.base, JSON.parse(B)); }, process.env.BASE);
  // draw
  await ev(() => { RECESS_DEBUG.switchSlot(2); __step(2); });
  for (const t of [0.12, 0.3, 0.5]) { await ev(t => { __step(Math.round(t * 30) - (window.__lt || 0)); window.__lt = Math.round(t * 30); }, t); await shot('ka_draw' + t); }
  await ev(() => __step(30));
  for (const [nm, fn] of [['slA', () => RECESS_ARMS.play(RECESS_ARMS.KNIFE_DEFS.karambit.clips.slashA)], ['slB', () => RECESS_ARMS.play(RECESS_ARMS.KNIFE_DEFS.karambit.clips.slashB)], ['hv', () => RECESS_ARMS.play(RECESS_ARMS.KNIFE_DEFS.karambit.clips.heavy)]]) {
    await ev(fn); await ev(() => __step(4)); await shot('ka_' + nm + '1'); await ev(() => __step(3)); await shot('ka_' + nm + '2'); await ev(() => __step(20));
  }
  await ev(() => RECESS_ARMS.play(RECESS_ARMS.KNIFE_DEFS.karambit.clips.inspect));
  for (const [t, k] of [[0.6, 18], [1.1, 15], [1.6, 15], [2.15, 17]]) { await ev(k => __step(k), k); await shot('ka_ins' + t); }
};
