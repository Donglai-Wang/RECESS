const fs = require('fs'), path = require('path');
const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1200);
  // turntable of every finish (rendered offscreen into a data URL)
  const urls = await ev(() => {
    const D = RECESS_DEBUG, A = RECESS_ARMS, R = D.R, out = [];
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.0)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(1, 2, 2); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 2, 0.01, 10); cam.position.set(0.05, 0.02, 0.55); cam.lookAt(0, -0.02, -0.1);
    const r = R.renderer, sz = r.getSize(new THREE.Vector2());
    for (const ks of ['m9', 'karambit', 'butterfly']) for (const sk of D.KSKINS) {
      const g = A.buildGun('knife', 0x3a86ff, null, { knife: ks, kskin: sk.id });
      g.root.rotation.set(0, Math.PI / 2, 0.15); g.root.position.set(0, 0, 0.0); sc.add(g.root);
      r.setClearColor(0x2a2e3a, 1); r.clear(); r.render(sc, cam);
      out.push([ks + '_' + sk.id, r.domElement.toDataURL('image/png')]);
      sc.remove(g.root);
    }
    return out;
  });
  const dir = path.join(__dirname, '../../review/shots/kskin'); fs.mkdirSync(dir, { recursive: true });
  for (const [n, u] of urls) fs.writeFileSync(path.join(dir, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  log('turntables', urls.length);
  // in-game slash with trails
  await startMatch(page, ev, 'ffa', 'school');
  await fakeClock(ev);
  for (const [sk, kn] of [['emerald', 'karambit'], ['inferno', 'm9'], ['gamma', 'butterfly'], ['none', 'shank']]) {
    await ev((sk, kn) => {
      const D = RECESS_DEBUG; D.ADM.unlocked = true; localStorage; D.Intro.t = 99; __step(2);
      for (const p of D.G.players.values()) if (p.brain) p.brain.frozenUntil = 1e9;
      const S = JSON.parse(localStorage.getItem('recess_settings') || '{}');
      RECESS_ARMS.setKnife(kn); window.__setSk && 0;
      return 1;
    }, sk, kn);
    await ev((sk) => { const D = RECESS_DEBUG; D.SETTINGS_SET && 0; }, sk);
    await ev((sk) => { RECESS_DEBUG.setKskin(sk); RECESS_DEBUG.switchSlot(2); __step(30); RECESS_ARMS.vmMelee(false); __step(4); }, sk);
    await shot('ks_' + sk + '_a');
    await ev(() => { __step(3); });
    await shot('ks_' + sk + '_b');
  }
};
