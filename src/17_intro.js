// ============================================================
//  RECESS — intro.js : loading card (async world build) + map flyover intro
// ============================================================
const MODE_TITLES = {
  ffa: ['FREE-FOR-ALL', 'EVERYONE FOR THEMSELVES'],
  ph: ['PROP HUNT', 'HIDE AS A PROP · OR HUNT THEM DOWN'],
  df: ['DEFUSAL', 'PLANT IT · OR STOP IT'],
  gg: ['GUN GAME', 'EVERY KILL · A NEW GUN'],
};
const LOAD_TIPS = [
  'Slide + jump keeps your speed',
  'Hold Space into a ledge to climb it',
  'Defusal: a lost round still pays — save for a full buy',
  'Smoke the choke, flash the corner, then go',
  'Backstabs are instant kills',
  'Headshots pop heads like balloons',
  'Defuse kits cut the defuse almost in half',
  'Prop Hunt: E on a prop to become it, R locks rotation',
  'Listen for the bomb beeps — faster means closer to boom',
];
const Intro = { on: false, t: 0, dur: 0, skipAt: 0, fromQ: new THREE.Quaternion(), fromP: new V3(), fov0: 60, ended: null };
const _iq = new THREE.Quaternion(), _ie = new THREE.Euler(0, 0, 0, 'YXZ'), _ip = new V3(), _it = new V3(), _im = new THREE.Matrix4();

function modeKey(m) { return m === 'ph' || m === 'prophunt' ? 'ph' : m === 'df' || m === 'snd' ? 'df' : m === 'gg' || m === 'gungame' ? 'gg' : 'ffa'; }
function mapTitle(id) { return (MAPS[id] || MAPS.school).name || 'Recess High'; }

// ---------- loading card ----------
async function loadShow(mode, mapId) {
  const k = modeKey(mode), card = $('loadCard');
  $('lcMode').textContent = MODE_TITLES[k][0];
  $('lcMap').textContent = mapTitle(mapId);
  $('lcTip').textContent = 'TIP: ' + pick(LOAD_TIPS);
  $('lcFill').style.transform = 'scaleX(0)';
  // random spray splats
  const cols = ['#ff4f7b', '#2ec4b6', '#ffd23f', '#7bd148', '#3a86ff', '#b06cff'];
  $('lcSplats').innerHTML = Array.from({ length: 9 }, (_, i) => {
    const s = rand(80, 260);
    return `<div class="splat" style="left:${rand(-5, 95)}%;top:${rand(-5, 90)}%;width:${s}px;height:${s * rand(0.7, 1.1)}px;background:radial-gradient(circle at 40% 40%,${pick(cols)} 0 55%,transparent 56%),radial-gradient(circle at 80% 70%,${pick(cols)} 0 22%,transparent 23%);opacity:.22;animation-delay:${i * 0.05}s"></div>`;
  }).join('');
  card.classList.remove('hidden', 'out');
  await yieldFrame(); await yieldFrame();
}
function loadProg(p) { $('lcFill').style.transform = `scaleX(${clamp(p, 0, 1)})`; }
function loadHide() {
  const card = $('loadCard');
  card.classList.add('out');
  setTimeout(() => { if (card.classList.contains('out')) card.classList.add('hidden'); }, 400);
}
// compile shaders + upload buffers/textures for the new world while the card is up
async function warmupWorld() {
  const c = R.camera, b = World.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  c.position.set(cx, 40, cz + (b.z1 - b.z0) * 0.6); c.lookAt(cx, 0, cz);
  try { R.renderer.compile(R.scene, c); } catch (e) { }
  await yieldFrame();
  updateSunFollow(cx, cz);
  renderFrame(false);
  await yieldFrame();
}

// ---------- flyover intro ----------
function introStart(mode, mapId, dur = 4.2) {
  const k = modeKey(mode);
  Intro.on = true; Intro.t = 0; Intro.dur = dur; Intro.skipAt = 0; Intro.cut = false;
  const b = World.bounds;
  Intro.cx = (b.x0 + b.x1) / 2; Intro.cz = (b.z0 + b.z1) / 2;
  Intro.rad = Math.max(b.x1 - b.x0, b.z1 - b.z0) * 0.52;
  const end = introEndPose();
  Intro.a1 = Math.atan2(end.z - Intro.cz, end.x - Intro.cx);
  Intro.a0 = Intro.a1 + (Math.random() < 0.5 ? 1 : -1) * 1.9;
  $('ifMode').textContent = MODE_TITLES[k][0];
  $('ifMap').textContent = mapTitle(mapId);
  $('ifSub').textContent = MODE_TITLES[k][1];
  const fx = $('introFx'); fx.className = 'on'; void fx.offsetWidth; fx.classList.add('show');
  hudShow(false);
  playSfx('whoosh', { vol: 0.5, rate: 0.7, pitchVar: 0 });
  setTimeout(() => playSfx('stinger', { vol: 0.55, pitchVar: 0 }), 200);
}
// where the camera should land: the local player's eyes (or their team spawn)
function introEndPose() {
  const m = G.me;
  if (G.alive) return { x: m.pos.x, y: m.pos.y + m.eye, z: m.pos.z, yaw: m.yaw, pitch: m.pitch };
  const me = G.players.get(G.localId);
  const sp = (isDF() && me && me.team && World.teamSpawns && World.teamSpawns[me.team] && World.teamSpawns[me.team][0]) || World.spawns[0] || [0, 0, 0, 0];
  return { x: sp[0], y: (sp[1] || 0) + 1.6, z: sp[2], yaw: sp[3] || 0, pitch: 0 };
}
function introSkip() {
  if (!Intro.on || Intro.t < 0.5) return;
  const cut = Intro.dur * 0.7;
  if (Intro.t < cut) Intro.t = cut;
}
function introUpdate(dt) {
  if (!Intro.on) return false;
  Intro.t += dt;
  const c = R.camera, T = Intro.t / Intro.dur, split = 0.7;
  const end = introEndPose();
  if (T < split) {
    // orbit + slow descent around the map, looking at the middle
    const u = smooth(T / split);
    const a = lerp(Intro.a0, Intro.a1, u), r = Intro.rad * lerp(1.0, 0.62, u), h = lerp(34, 18, u);
    c.position.set(Intro.cx + Math.cos(a) * r, h, Intro.cz + Math.sin(a) * r);
    _it.set(lerp(Intro.cx, end.x, u * 0.5), 0, lerp(Intro.cz, end.z, u * 0.5));
    _im.lookAt(c.position, _it, _ip.set(0, 1, 0)); c.quaternion.setFromRotationMatrix(_im);
    Intro.fromP.copy(c.position); Intro.fromQ.copy(c.quaternion);
    const vf = vfovFromH(80, innerWidth / innerHeight);
    if (Math.abs(c.fov - vf) > 0.01) { c.fov = vf; c.updateProjectionMatrix(); }
  } else {
    // swoop into the player's eyes
    let u = clamp((T - split) / (1 - split), 0, 1);
    // never fly through walls: if the rest of the path is blocked, whip-cut straight to the eyes
    if (!Intro.cut && u > 0.25 && u < 0.97) {
      const p = c.position;
      if (!lineOfSight(p.x, p.y, p.z, end.x, end.y, end.z)) { Intro.cut = true; Intro.t = Intro.dur * (split + (1 - split) * 0.97); const fx = $('introFx'); fx.classList.remove('whip'); void fx.offsetWidth; fx.classList.add('whip'); playSfx('whoosh', { vol: 0.4, rate: 1.4 }); u = 0.97; }
    }
    if (Intro.cut) u = Math.max(u, 0.97);
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    _ip.set(end.x, end.y, end.z);
    c.position.lerpVectors(Intro.fromP, _ip, e);
    c.position.y += Math.sin(u * Math.PI) * 4;
    _ie.set(end.pitch, end.yaw, 0, 'YXZ'); _iq.setFromEuler(_ie);
    c.quaternion.slerpQuaternions(Intro.fromQ, _iq, smooth(u));
    const vf = lerp(vfovFromH(80, innerWidth / innerHeight), vfovFromH(SETTINGS.fov, innerWidth / innerHeight), e);
    c.fov = vf; c.updateProjectionMatrix();
    if (u > 0.05 && !$('introFx').classList.contains('hideT')) $('introFx').classList.add('hideT');
  }
  if (Intro.t >= Intro.dur) introEnd();
  return true;
}
function introEnd() {
  if (!Intro.on) return;
  Intro.on = false;
  const fx = $('introFx'); fx.classList.remove('show'); setTimeout(() => { if (!Intro.on) fx.className = ''; }, 650);
  hudShow(true);
  if (G.cam) { G.cam.fov = R.camera.fov; G.cam.eyeY = G.me.pos.y + G.me.eye; }
  if (G.w) { G.w.switchP = 0; }
  if (G.alive) playSfx('mag_in', { vol: 0.4, rate: 1.1 });
  const f = Intro.ended; Intro.ended = null; if (f) f();
  if (G.mode === 'play' && !document.pointerLockElement && !anyModalOpen()) showClickToPlay();
}
function introAbort() { Intro.on = false; Intro.ended = null; $('introFx').className = ''; }
