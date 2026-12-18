// ============================================================
//  RECESS — admin.js : "PRINCIPAL'S OFFICE" — secret cheat & prank panel
//   Unlock: type the passcode anywhere in the menu, or tap the build tag in Settings 5x.
//   In a match press ` (backquote, left of 1) to open the panel.
// ============================================================
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
const ADM_DEFAULT = fnv('principal');
const ADM = {
  unlocked: false, open: false, hash: ADM_DEFAULT, keyBuf: '',
  f: { god: false, dmg: false, invis: false, fly: false, noclip: false, speed: false, jump: false, ammo: false, norecoil: false, rapid: false, aimbot: false, esp: false, radar: false, noblind: false },
  frozenUntil: 0, drunkUntil: 0, spinUntil: 0, blindUntil: 0, disarmUntil: 0, confettiUntil: 0, grav: 1, target: 'all', tab: 'self',
};
try { ADM.unlocked = localStorage.getItem('recess_adm_u') === '1'; ADM.hash = localStorage.getItem('recess_adm_h') || ADM_DEFAULT; } catch (e) { }
const BASE_JUMP = MOVE.JUMP, BASE_GRAV = MOVE.GRAV;

const ADM_SELF = [
  ['god', 'God mode', 'no damage, ever'], ['dmg', 'One-shot', 'x10 damage'], ['invis', 'Invisible', 'others can\'t see you'],
  ['fly', 'Fly', 'Space up · C down'], ['noclip', 'No-clip', 'fly through walls'], ['speed', 'Speed x2', ''], ['jump', 'Super jump', ''],
  ['ammo', 'Infinite ammo', ''], ['norecoil', 'No recoil / spread', ''], ['rapid', 'Rapid fire', 'semi-autos go brrr'],
  ['aimbot', 'Aimbot', 'hold right mouse'], ['esp', 'Wallhack', 'see everyone + HP'], ['radar', 'Radar', 'everyone on minimap'], ['noblind', 'Peek', 'see through the seeker blindfold'],
];
const ADM_PRANKS = [
  ['yeet', '🚀 YEET', 'launch into orbit'], ['slap', '👋 SLAP', 'knockback + spin'], ['freeze', '🧊 FREEZE', '5 seconds'], ['spin', '🌀 SPIN', 'helicopter mode'],
  ['drunk', '🥴 DIZZY', 'wobbly screen 12s'], ['blind', '💡 FLASHBANG', 'white screen 3s'], ['disarm', '🔪 KNIVES ONLY', '12 seconds'], ['bighead', '🎈 BIG HEAD', 'toggle'],
  ['bring', '🧲 BRING', 'teleport to you'], ['goto', '🛸 GO TO', 'you teleport to them'], ['smite', '⚡ SMITE', 'instant lightning kill'],
];
const ADM_GLOBAL = [['grav', '🌙 Moon gravity', 'toggle for everyone'], ['bigall', '🎈 Big heads for all', 'toggle'], ['confetti', '🎉 Confetti rain', ''], ['endround', '⏭ End round / skip hiding', 'Prop Hunt'], ['addtime', '⏱ +1 minute', '']];

function admFlag(n) { return ADM.unlocked && !!ADM.f[n]; }
function admSpeed() { return admFlag('speed') ? 2 : 1; }
function admFrozen() { return now() < ADM.frozenUntil; }
function admProof() { return ADM.hash; }

// ---------------- unlocking ----------------
// full-width letters from Chinese/Japanese IMEs, stray spaces and case all normalised
function admNorm(code) { return String(code || '').replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '').toLowerCase(); }
function admTryUnlock(code) {
  if (fnv(admNorm(code)) !== ADM.hash) return false;
  if (ADM.unlocked) { admRefreshUi(); return true; }
  ADM.unlocked = true; try { localStorage.setItem('recess_adm_u', '1'); } catch (e) { }
  playAny(['adm_unlock', 'kill_confirm'], { vol: 0.9, pitchVar: 0 });
  setTimeout(() => playAny(['airhorn'], { vol: 0.3, pitchVar: 0 }), 450);
  // celebration: gold stamp, confetti from every side, fireworks
  if (typeof celStamp === 'function') {
    celStamp('win', 'ADMIN UNLOCKED', "👑 Principal's Office is open on this PC", '#ffd23f', 4, true);
    confetti(80, 0.04, 1.02); confetti(80, 0.96, 1.02); confetti(60, 0.5, 1.02);
    for (let i = 0; i < 4; i++) setTimeout(() => confetti(50, rand(0.15, 0.85), rand(0.15, 0.4), 'firework'), 250 + i * 380);
  }
  if (typeof toast === 'function') toast("👑 ADMIN ON — open it from the 👑 button in the menu bar or the pause menu. Every knife finish, camo and hat is unlocked too.");
  admRefreshUi();
  return true;
}
addEventListener('keydown', e => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement.id !== 'admCode') return;
  if (!e.isComposing && e.key && e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
    ADM.keyBuf = (ADM.keyBuf + e.key.toLowerCase()).slice(-24);
    if (!ADM.unlocked) for (let n = 4; n <= ADM.keyBuf.length; n++) if (fnv(ADM.keyBuf.slice(-n)) === ADM.hash) { admTryUnlock(ADM.keyBuf.slice(-n)); ADM.keyBuf = ''; break; }
  }
  if (e.code === 'Backquote' && ADM.unlocked && G.mode === 'play') { e.preventDefault(); admToggle(); }
  else if (e.code === 'Escape' && ADM.open) { e.preventDefault(); e.stopPropagation(); admToggle(false, true); }
}, true);

// ---------------- panel ----------------
// open/close the office. Closing by key (Esc) must not grab the mouse: the browser's own Esc handling
// would release it again right away and pop the pause menu. Closing by click goes straight back in.
function admToggle(force, viaKey) {
  ADM.open = force ?? !ADM.open;
  $('admPanel').classList.toggle('hidden', !ADM.open);
  $('admShade').classList.toggle('hidden', !ADM.open);
  $('admShade').onclick = () => { uiClick(); admToggle(false); };
  if (ADM.open) { admRender(); $('clickToPlay').classList.add('hidden'); if (G.mode === 'play') { G.paused = true; showModal('mPause', false); if (document.pointerLockElement) document.exitPointerLock(); } }
  else if (G.mode === 'play') {
    showModal('mPause', false);
    if (viaKey) { G.noPauseUntil = now() + 0.6; showClickToPlay(); }
    else requestLock();
  }
}
// show/hide the visible admin entries (menu bar + pause menu) and refresh cosmetics lists
function admRefreshUi() {
  const b = $('bAdmin'); if (b) b.classList.toggle('hidden', !ADM.unlocked);
  const r = $('pAdminRow'); if (r) r.classList.toggle('hidden', !ADM.unlocked);
  try { if (G.mode === 'menu') { renderCosmetics(); renderWeaponCards(); renderKskinChips(); } } catch (e) { }
}
function admRender() {
  const P = $('admPanel');
  const players = [...G.players.values()].filter(p => p.id !== G.localId);
  const tabs = [['self', 'YOU'], ['pranks', 'PRANKS'], ['match', 'MATCH'], ['code', 'CODE']];
  let body = '';
  if (ADM.tab === 'self') body = `<div class="admGrid">${ADM_SELF.map(([k, n, d]) => `<div class="admT ${ADM.f[k] ? 'on' : ''}" data-f="${k}"><b>${n}</b><small>${d}</small><i></i></div>`).join('')}</div>`;
  else if (G.mode !== 'play' && (ADM.tab === 'pranks' || ADM.tab === 'match')) body = `<p class="admNote">Start or join a match to use ${ADM.tab === 'pranks' ? 'pranks' : 'match controls'}. Your YOU toggles carry into the next match. All knife finishes, camos and hats are unlocked while the office is open on this PC.</p>`;
  else if (ADM.tab === 'pranks') body = `<div class="admTargets"><span class="${ADM.target === 'all' ? 'on' : ''}" data-t="all">EVERYONE</span>${players.map(p => `<span class="${ADM.target === p.id ? 'on' : ''}" data-t="${p.id}" style="border-color:${hexCss(p.color)}">${escapeHtml(p.name)}${p.isBot ? ' 🤖' : ''}</span>`).join('')}</div><div class="admGrid">${ADM_PRANKS.map(([k, n, d]) => `<div class="admB" data-p="${k}"><b>${n}</b><small>${d}</small></div>`).join('')}</div>`;
  else if (ADM.tab === 'match') body = `<div class="admGrid">${ADM_GLOBAL.map(([k, n, d]) => `<div class="admB" data-g="${k}"><b>${n}</b><small>${d}</small></div>`).join('')}</div><p class="admNote">Match actions are carried out by the host's game. Works whether you're the host or not — as long as the host has the same file and passcode.</p>`;
  else body = `<p class="admNote">Change the passcode (friends on the <b>same file</b> can only use the office if their passcode matches the host's).</p><div class="row"><input id="admCode" class="field" placeholder="new passcode" maxlength="20"><button class="btn primary small" id="admSetCode">SET</button></div><div class="row"><button class="btn red small" id="admLock">LOCK THE OFFICE</button></div>`;
  P.innerHTML = `<div class="admHead"><span>PRINCIPAL'S OFFICE</span><button class="btn small primary" id="admBack">${G.mode === 'play' ? '✕ BACK TO GAME' : '✕ CLOSE'}</button></div><div class="admTabs">${tabs.map(([k, n]) => `<span class="${ADM.tab === k ? 'on' : ''}" data-tab="${k}">${n}</span>`).join('')}</div>${body}`;
  P.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => { ADM.tab = el.dataset.tab; uiClick(); admRender(); });
  $('admBack').onclick = () => { uiClick(); admToggle(false); };
  P.querySelectorAll('[data-f]').forEach(el => el.onclick = () => { const k = el.dataset.f; ADM.f[k] = !ADM.f[k]; if (k === 'noclip' && ADM.f.noclip) ADM.f.fly = true; if (k === 'fly' && !ADM.f.fly) ADM.f.noclip = false; uiClick(); admSync(); admRender(); });
  P.querySelectorAll('[data-t]').forEach(el => el.onclick = () => { ADM.target = el.dataset.t; uiClick(); admRender(); });
  P.querySelectorAll('[data-p]').forEach(el => el.onclick = () => { admPrank(el.dataset.p); el.classList.add('fire'); setTimeout(() => el.classList.remove('fire'), 250); });
  P.querySelectorAll('[data-g]').forEach(el => el.onclick = () => { netToHost({ t: 'adm', k: 'global', a: el.dataset.g, h: admProof() }); playSfx('ui_click', { vol: 0.6 }); el.classList.add('fire'); setTimeout(() => el.classList.remove('fire'), 250); });
  const sc = $('admSetCode'); if (sc) sc.onclick = () => { const v = $('admCode').value.trim().toLowerCase(); if (v.length < 4) { toast('At least 4 characters'); return; } ADM.hash = fnv(v); try { localStorage.setItem('recess_adm_h', ADM.hash); } catch (e) { } toast('Passcode changed'); };
  const lk = $('admLock'); if (lk) lk.onclick = () => { ADM.unlocked = false; try { localStorage.removeItem('recess_adm_u'); } catch (e) { } admReset(); admToggle(false); admRefreshUi(); };
}
function admSync() { netToHost({ t: 'adm', k: 'flags', h: admProof(), f: { god: ADM.f.god, dmg: ADM.f.dmg, invis: ADM.f.invis, rapid: ADM.f.rapid } }); }
function admPrank(a) {
  playSfx('ui_click', { vol: 0.6 });
  if (a === 'goto') {
    const t = G.players.get(ADM.target); if (!t || !t.vis) { toast('Pick one player first'); return; }
    G.me.pos.set(t.vis.x + 1.2, t.vis.y + 0.2, t.vis.z + 1.2); G.me.vel.set(0, 0, 0); return;
  }
  netToHost({ t: 'adm', k: 'prank', a, tgt: ADM.target, h: admProof() });
}

// ---------------- host side ----------------
function admValid(msg, p) { return !!msg && msg.h === ADM.hash && (!p || p.id === G.localId || ADM.unlocked); }
function admExt(p) { return ((p.adm && p.adm.invis) ? 1 : 0) | (p.bigHead ? 2 : 0); }
function admHostMsg(msg, p) {
  if (!admValid(msg, p)) return;
  if (msg.k === 'flags') { const f = msg.f || {}; p.adm = { god: !!f.god, dmg: !!f.dmg, invis: !!f.invis, rapid: !!f.rapid }; return; }
  if (msg.k === 'prank') {
    const ts = msg.tgt === 'all' ? [...G.players.values()].filter(q => q !== p) : [G.players.get(msg.tgt)].filter(Boolean);
    const from = hostState(p);
    for (const t of ts) {
      if (msg.a === 'smite') { admSmite(t); continue; }
      if (msg.a === 'bighead') { t.bigHead = !t.bigHead; continue; }
      if (t.brain) admBotPrank(t, msg.a, from);
      else netSendTo(t.id, { t: 'prank', a: msg.a, from: from ? [from.x, from.y, from.z, from.yaw] : null });
    }
    return;
  }
  if (msg.k === 'global') {
    if (msg.a === 'grav') { const g = (G.moonGrav = !G.moonGrav) ? 0.35 : 1; netBroadcast({ t: 'gfx', a: 'grav', v: g }); }
    else if (msg.a === 'bigall') { const on = ![...G.players.values()].every(q => q.bigHead); for (const q of G.players.values()) q.bigHead = on; }
    else if (msg.a === 'confetti') netBroadcast({ t: 'gfx', a: 'confetti' });
    else if (msg.a === 'endround' && isPH()) { if (PH.phase === 'prep') PH.t = 0; else if (PH.phase === 'hunt') phEndRound([...G.players.values()].some(q => q.role === 'H' && q.alive) ? 'H' : 'S'); }
    else if (msg.a === 'addtime') { if (isPH()) PH.t += 60; else G.match.timeLeft += 60; }
  }
}
function admBotPrank(t, a, from) {
  const m = t.brain.m;
  if (a === 'yeet') { m.vel.y = 26; m.vel.x += rand(-6, 6); m.vel.z += rand(-6, 6); m.ground = false; }
  else if (a === 'slap') { const an = rand(0, TAU); m.vel.x = Math.cos(an) * 16; m.vel.z = Math.sin(an) * 16; m.vel.y = 7; m.ground = false; t.brain.aimYaw += 3; }
  else if (a === 'freeze' || a === 'blind' || a === 'drunk') t.brain.frozenUntil = G.hostT + (a === 'freeze' ? 5 : 3);
  else if (a === 'spin') t.brain.spinUntil = G.hostT + 2.2;
  else if (a === 'bring' && from) { m.pos.set(from.x + rand(-1.5, 1.5), from.y + 0.3, from.z + rand(-1.5, 1.5)); m.vel.set(0, 0, 0); t.brain.path = null; }
  else if (a === 'disarm') { t.brain.weapon = 'pistol'; }
}
function admBotFrozen(p) { const b = p.brain; if (b.spinUntil > G.hostT) { b.aimYaw += 0.35; b.m.yaw = b.aimYaw; } return b.frozenUntil > G.hostT; }
function admSmite(t) {
  if (!t.alive) return;
  const s = hostState(t); if (!s) return;
  netBroadcast({ t: 'gfx', a: 'bolt', p: [r2(s.x), r2(s.y), r2(s.z)] });
  const wasHider = isPH() && t.role === 'H';
  t.hp = 0; t.alive = false; t.deaths++; t.streak = 0;
  netBroadcast({ t: 'kill', v: t.id, k: t.id, w: 'smite', p: 'torso', g: wasHider ? 'prop' : 'gib', dir: [rand(-1, 1), 0, rand(-1, 1)], hs: 0, dist: 0, ks: 0, mk: 0, khp: 0 });
  t.respawnAt = G.hostT + 4;
  if (wasHider) phOnHiderKilled(t, null);
  if (isDF()) { t.respawnAt = null; dfOnDeath(t); }
  G.rosterDirty = true;
}

// ---------------- client side ----------------
function admClientMsg(msg) {
  if (msg.t === 'prank') {
    const m = G.me, a = msg.a;
    if (a === 'yeet') { m.vel.y = 26; m.vel.x += rand(-6, 6); m.vel.z += rand(-6, 6); m.ground = false; m.mantle = null; playSfx('whoosh', { vol: 0.9, rate: 0.7 }); G.cam.shake = 1; }
    else if (a === 'slap') { const an = rand(0, TAU); m.vel.x = Math.cos(an) * 16; m.vel.z = Math.sin(an) * 16; m.vel.y = 7; m.ground = false; ADM.spinUntil = now() + 0.6; playSfx('flesh_hit2', { vol: 1, rate: 1.3 }); G.cam.shake = 1.2; }
    else if (a === 'freeze') { ADM.frozenUntil = now() + 5; playSfx('impact_metal', { vol: 0.8, rate: 0.6 }); }
    else if (a === 'spin') ADM.spinUntil = now() + 2.2;
    else if (a === 'drunk') ADM.drunkUntil = now() + 12;
    else if (a === 'blind') { ADM.blindUntil = now() + 3.5; playSfx('explosion', { vol: 0.6, rate: 1.5 }); }
    else if (a === 'disarm') ADM.disarmUntil = now() + 12;
    else if (a === 'bring' && msg.from) { m.pos.set(msg.from[0] - Math.sin(msg.from[3]) * 2, msg.from[1] + 0.3, msg.from[2] - Math.cos(msg.from[3]) * 2); m.vel.set(0, 0, 0); playSfx('respawn', { vol: 0.6 }); }
  } else if (msg.t === 'gfx') {
    if (msg.a === 'grav') { ADM.grav = msg.v; hudChat('', msg.v < 1 ? '🌙 Moon gravity is ON' : 'Gravity is back to normal', 0, true); }
    else if (msg.a === 'confetti') { ADM.confettiUntil = now() + 8; playSfx('kill_confirm', { vol: 0.6, rate: 1.3 }); }
    else if (msg.a === 'bolt') admBolt(msg.p);
  }
}
function admBolt(p) {
  const geo = new THREE.BoxGeometry(0.35, 60, 0.35); geo.translate(0, 30, 0);
  const bolt = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  bolt.position.set(p[0], p[1], p[2]); R.scene.add(bolt);
  R.flashLight.position.set(p[0], p[1] + 3, p[2]); R.flashLight.intensity = 6;
  let t = 0; const step = () => { t += 0.05; bolt.material.opacity = Math.max(0, 1 - t * 2) * (Math.random() < 0.5 ? 1 : 0.4); bolt.scale.x = bolt.scale.z = 1 + t * 4; if (t < 0.5) setTimeout(step, 50); else R.scene.remove(bolt); };
  step();
  for (let i = 0; i < 30; i++) spawnP(p[0], p[1] + 0.5, p[2], rand(-5, 5), rand(3, 10), rand(-5, 5), rand(0.3, 0.7), rand(0.04, 0.08), pick([0xffffff, 0xbfe0ff, 0xffe066]), 10, 1, 2);
  playSfx('explosion', { pos: p, vol: 1, range: 60 }); playSfx('shot_sniper', { pos: p, vol: 0.8, rate: 0.5, range: 60 });
  const d = Math.hypot(p[0] - R.camera.position.x, p[2] - R.camera.position.z); if (d < 25) G.cam.shake = Math.min(1.5, G.cam.shake + (25 - d) / 15);
}

// movement with fly / no-clip / super jump / gravity tweaks
function admMove(m, inp, dt) {
  MOVE.GRAV = BASE_GRAV * ADM.grav;
  MOVE.JUMP = BASE_JUMP * (admFlag('jump') ? 2.2 : 1) * (ADM.grav < 1 ? 0.8 : 1);
  if (!(admFlag('fly') || admFlag('noclip'))) { m.step(dt, inp); MOVE.JUMP = BASE_JUMP; return; }
  const K = G.keys, active = !G.paused && !G.chatOpen;
  const up = active ? (K.Space ? 1 : 0) - (K.KeyC ? 1 : 0) : 0;
  const cp = Math.cos(m.pitch), fx = -Math.sin(m.yaw) * cp, fy = Math.sin(m.pitch), fz = -Math.cos(m.yaw) * cp;
  const rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw);
  const sp = (inp.sprint ? 22 : 11) * (admFlag('speed') ? 1.6 : 1);
  const wx = (fx * inp.fwd + rx * inp.right) * sp, wy = (fy * inp.fwd + up) * sp, wz = (fz * inp.fwd + rz * inp.right) * sp;
  const k = 1 - Math.exp(-10 * dt);
  m.vel.x += (wx - m.vel.x) * k; m.vel.y += (wy - m.vel.y) * k; m.vel.z += (wz - m.vel.z) * k;
  m.events.length = 0; m.ground = false; m.sliding = false; m.mantle = null; m.crouching = false; m.crouch = 0;
  if (admFlag('noclip')) { m.pos.addScaledVector(m.vel, dt); m.pos.y = clamp(m.pos.y, -2, 60); return; }
  m.pos.x += m.vel.x * dt; m.pos.z += m.vel.z * dt;
  collideHorizontal(m.pos, m.vel, MOVE.RAD, MOVE.H_STAND, 0.3);
  { const Bd = World.bounds; m.pos.x = clamp(m.pos.x, Bd.x0 + 0.5, Bd.x1 - 0.5); m.pos.z = clamp(m.pos.z, Bd.z0 + 0.5, Bd.z1 - 0.5); }
  let ny = m.pos.y + m.vel.y * dt;
  const fl = Math.max(0, floorHeight(m.pos.x, m.pos.z, MOVE.RAD * 0.8, m.pos.y + 0.3));
  const ce = ceilingHeight(m.pos.x, m.pos.z, MOVE.RAD * 0.85, m.pos.y + MOVE.H_STAND - 0.05);
  if (ny < fl) { ny = fl; m.vel.y = 0; m.ground = true; }
  if (ny + MOVE.H_STAND > ce) { ny = ce - MOVE.H_STAND; m.vel.y = Math.min(0, m.vel.y); }
  m.pos.y = Math.min(ny, 60);
}

// per-frame local effects (called from the shared local update tail)
function admTick(dt) {
  const t = now(), c = R.camera, m = G.me;
  if (ADM.unlocked && G.alive) {
    if (ADM.f.radar) G.radarUntil = t + 1;
    if (ADM.f.ammo && G.w) { const W = curW(); if (!W.melee) G.w.ammo[W.id] = W.mag; }
    if (ADM.f.aimbot && G.mouse.r && !G.paused) admAimbot(dt);
  }
  if (t < ADM.spinUntil) m.yaw += 9 * dt;
  if (t < ADM.drunkUntil) { const k = Math.min(1, (ADM.drunkUntil - t) / 2); c.rotation.z += Math.sin(t * 1.7) * 0.18 * k; m.yaw += Math.sin(t * 0.9) * 0.6 * dt * k; m.pitch += Math.cos(t * 1.3) * 0.25 * dt * k; }
  if (t < ADM.disarmUntil && G.w && G.alive && curWeaponId() !== 'knife' && G.w.slots[2] === 'knife') switchSlot(2);
  if (t < ADM.confettiUntil) for (let i = 0; i < 4; i++) spawnP(c.position.x + rand(-14, 14), c.position.y + rand(6, 10), c.position.z + rand(-14, 14), rand(-1, 1), rand(-2, 0), rand(-1, 1), 3, rand(0.05, 0.09), pick([0xff5a4e, 0xffd23f, 0x2ec4b6, 0x3a86ff, 0xff6fb5]), 2, 1.5, 3);
  const fx = $('admFx');
  const blind = Math.max(0, Math.min(1, (ADM.blindUntil - t) / 1.2)), frozen = t < ADM.frozenUntil;
  fx.style.opacity = blind > 0 ? blind : frozen ? 1 : 0;
  fx.className = blind > 0 ? 'blind' : frozen ? 'frozen' : '';
  fx.textContent = frozen && blind <= 0 ? `FROZEN ${Math.ceil(ADM.frozenUntil - t)}` : '';
}
function admAimbot(dt) {
  const c = R.camera, m = G.me, me = G.players.get(G.localId);
  const fwd = new V3(0, 0, -1).applyQuaternion(c.quaternion);
  let best = null, ba = 0.6;
  for (const q of G.players.values()) {
    if (q.id === G.localId || !q.alive || !q.vis) continue;
    if (isPH() && me && q.role === me.role) continue;
    const s = q.vis, ty = isPH() && q.role === 'H' ? s.y + PROPS[q.prop | 0].dim[1] * 0.5 : s.y + (s.crouch ? 1.25 : 1.64);
    const to = new V3(s.x - c.position.x, ty - c.position.y, s.z - c.position.z), d = to.length(); to.normalize();
    const ang = Math.acos(clamp(to.dot(fwd), -1, 1));
    if (ang < ba && lineOfSight(c.position.x, c.position.y, c.position.z, s.x, ty, s.z)) { ba = ang; best = { to, d }; }
  }
  if (!best) return;
  const wantYaw = Math.atan2(-best.to.x, -best.to.z), wantPitch = Math.asin(clamp(best.to.y, -1, 1));
  const k = 1 - Math.exp(-22 * dt);
  m.yaw += angDiff(m.yaw, wantYaw) * k; m.pitch += (wantPitch - m.pitch) * k;
  G.cam.kickP *= 0.5; G.cam.kickY *= 0.5;
}

// wallhack boxes + labels for one remote player
const _espMat = {};
function admEsp(p, s) {
  const on = admFlag('esp');
  if (!on) { if (p.esp) p.esp.visible = false; return; }
  if (!p.esp) {
    const g = new THREE.Group();
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xff3b3b, depthTest: false, transparent: true }));
    box.renderOrder = 10; g.add(box);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, fog: false })); sp.renderOrder = 11; g.add(sp);
    g.userData = { box, sp, t: 0 }; R.scene.add(g); p.esp = g;
  }
  const g = p.esp, u = g.userData, me = G.players.get(G.localId);
  g.visible = true;
  const prop = isPH() && p.role === 'H', dims = prop ? PROPS[p.prop | 0].dim : [0.7, 1.85, 0.5];
  g.position.set(s.x, s.y, s.z);
  u.box.position.set(0, dims[1] / 2, 0); u.box.scale.set(dims[0] + 0.1, dims[1] + 0.1, dims[2] + 0.1); u.box.rotation.y = prop ? s.pyaw : s.yaw;
  u.box.material.color.setHex(isPH() && me && p.role === me.role ? 0x2ec4b6 : 0xff3b3b);
  u.t -= 1 / 60;
  if (u.t <= 0) {
    u.t = 0.3;
    const d = Math.round(Math.hypot(s.x - R.camera.position.x, s.z - R.camera.position.z));
    const txt = `${p.name} · ${Math.round(p.hp)}hp · ${d}m${prop ? ' · ' + PROPS[p.prop | 0].name.toLowerCase() : ''}`;
    if (u.txt !== txt) {
      u.txt = txt;
      const cv = makeCanvas(512, 64, (gg, w, h) => { gg.font = '900 26px "Arial Black", sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.lineWidth = 6; gg.strokeStyle = '#000'; gg.strokeText(txt, w / 2, h / 2); gg.fillStyle = '#ff6b6b'; gg.fillText(txt, w / 2, h / 2); });
      if (u.sp.material.map) u.sp.material.map.dispose();
      u.sp.material.map = new THREE.CanvasTexture(cv); u.sp.material.needsUpdate = true;
    }
  }
  const sc = Math.max(1, Math.hypot(s.x - R.camera.position.x, s.z - R.camera.position.z) / 12);
  u.sp.position.set(0, dims[1] + 0.45 * sc, 0); u.sp.scale.set(3.2 * sc, 0.4 * sc, 1);
}
function admDisposeRemote(p) { if (p.esp) { R.scene.remove(p.esp); p.esp = null; } }
function admReset() {
  // YOU toggles persist between matches on this PC (re-sent to the host when the next match starts)
  ADM.frozenUntil = ADM.drunkUntil = ADM.spinUntil = ADM.blindUntil = ADM.disarmUntil = ADM.confettiUntil = 0; ADM.grav = 1;
  MOVE.GRAV = BASE_GRAV; MOVE.JUMP = BASE_JUMP; G.moonGrav = false;
  if (ADM.open) { ADM.open = false; $('admPanel').classList.add('hidden'); }
}
