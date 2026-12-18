const { fakeClock, startMatch } = require('./lib');
const clean = ev => ev(() => { for (const id of ['clickToPlay', 'tips']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } });
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(2500); await shot('doc_title');
  await ev(() => RECESS_DEBUG.dismissAttract()); await wait(1500); await shot('doc_menu');
  await startMatch(page, ev, 'ffa', 'park'); await fakeClock(ev); await clean(ev);
  await ev(() => { const D = RECESS_DEBUG; D.Intro.t = 99; __step(90); D.G.paused = false; D.G.me.pos.set(-6, 0, 18); D.G.me.yaw = 0.2; D.G.me.pitch = 0.05; __step(15); });
  await shot('doc_funland');
  await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /LEAVE/i.test(x.textContent)); b && b.click(); }); await wait(800);
  await ev(() => { const D = RECESS_DEBUG; D.ADM.unlocked = true; D.setKskin('gamma'); RECESS_ARMS.setKnife('butterfly'); });
  await startMatch(page, ev, 'snd', 'portables'); await clean(ev);
  await ev(() => { const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(5); let n = 0; while (D.DF.phase !== 'live' && n++ < 900) __step(1); for (const p of G.players.values()) if (p.brain) p.brain.frozenUntil = 1e9; D.DF.bomb = { st: 'carried', c: G.localId }; D.DF.dirty = true; const s = D.World.sites[0]; G.me.pos.set(s.cx, 0, s.cz); G.me.pitch = -0.5; __step(10); G.paused = false; D.dfKey('KeyE', true); __step(40); });
  await shot('doc_defusal');
};
