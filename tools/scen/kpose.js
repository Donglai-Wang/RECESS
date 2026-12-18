const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  await ev(() => { RECESS_ARMS.setKnife('karambit'); RECESS_DEBUG.setKskin('emerald'); RECESS_DEBUG.ADM.unlocked = true; });
  await startMatch(page, ev, 'ffa', 'school'); await fakeClock(ev);
  await ev(() => { const D = RECESS_DEBUG, G = D.G; D.Intro.t = 99; __step(40); for (const p of G.players.values()) if (p.brain) p.brain.frozenUntil = 1e9; G.me.pos.set(0, 0, -6); G.me.yaw = Math.PI; G.me.pitch = 0.15; D.switchSlot(2); __step(40); document.getElementById('clickToPlay').style.display = 'none'; });
  const poses = JSON.parse(process.env.POSES);
  let i = 0;
  for (const P of poses) {
    const r = await ev(P => { const d = RECESS_ARMS.KNIFE_DEFS.karambit; d.base.p = P.p; if (P.bx) { const V = THREE.Vector3; const X = new V(...P.bx).normalize(), Zm = new V(...P.cz).normalize().negate(); const Z = Zm.clone().addScaledVector(X, -Zm.dot(X)).normalize(); const Y = new V().crossVectors(Z, X); const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'YXZ'); d.base.r = [e.x, e.y, e.z]; } else d.base.r = P.r; __step(4); return d.base.r.map(v => +v.toFixed(3)); }, P); log(i, JSON.stringify(r));
    await shot('kp' + (i++));
  }
};
