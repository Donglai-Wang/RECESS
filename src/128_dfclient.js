// ============================================================
//  RECESS — defusal client : HUD, buy menu, bomb & drop visuals, spectating, utility
// ============================================================
const BUY_COLS = [
  ['PISTOLS', ['viper', 'deadeye', 'pistol']],
  ['SMGs & SHOTGUNS', ['wasp', 'smg', 'shotgun']],
  ['RIFLES', ['ar', 'sentinel', 'hawk']],
  ['SNIPERS', ['kestrel', 'sniper']],
  ['GEAR', ['kevlar', 'helmet', 'kit']],
  ['UTILITY', ['flash', 'smoke', 'frag']],
];
const GEAR_NAMES = { kevlar: 'KEVLAR VEST', helmet: 'VEST + HELMET', kit: 'DEFUSE KIT' };
const WHY = { elim: 'ENEMIES ELIMINATED', bomb: 'THE BOMB DETONATED', defuse: 'THE BOMB WAS DEFUSED', time: 'TIME RAN OUT' };

// ---------------- messages ----------------
function dfClientMsg(msg) {
  const me = G.players.get(G.localId);
  if (msg.t === 'df') {
    const prev = DF.phase;
    DF.phase = msg.ph; DF.round = msg.r; DF.toWin = msg.tw; DF.half = msg.hf;
    DF.score = { 1: msg.sc[0], 2: msg.sc[1] }; DF.side = { 1: msg.sd[0], 2: msg.sd[1] };
    DF.tLocal = msg.tl; DF.tAt = now();
    const nb = msg.b;
    if (Net.mode !== 'host') DF.bomb = nb; // host keeps its own authoritative object (planter etc.)
    // compare against what we last DRAWN (on the host DF.bomb is already updated before this runs)
    const vk = nb.st + '|' + nb.c + '|' + nb.x + '|' + nb.z;
    if (vk !== DF.bombKey) { DF.bombKey = vk; dfBombVisual(); }
    if (prev !== DF.phase && DF.phase === 'live' && DF.buyOpen && !dfBuyWindow()) dfBuyMenu(false);
    for (const p of G.players.values()) if (p.team) p.team = DF.side[p.squad] || p.team;
  } else if (msg.t === 'inv') {
    const oldM = DF.money;
    DF.inv = msg.inv; DF.money = msg.m;
    if (G.mode === 'play' && DF.lastInv !== null && msg.m !== oldM) dfMoneyPop(msg.m - oldM);
    DF.lastInv = JSON.stringify(msg.inv);
    if (G.alive && G.w) dfRebuildWeapons();
    if (DF.buyOpen) dfRenderBuy();
  } else if (msg.t === 'dfmsg') {
    const k = msg.k, p = msg.id && G.players.get(msg.id);
    if (k === 'round') {
      dfClearRoundVisuals();
      const last = msg.last, mt = DF.score[1] === DF.toWin - 1 || DF.score[2] === DF.toWin - 1;
      dfBanner(`ROUND ${msg.r}`, mt ? 'MATCH POINT' : DF.round === DF.half ? 'LAST ROUND OF THE HALF' : 'BUY PHASE — press B', mt ? '#ff5a4e' : '#ffd23f');
      playSfx('bell', { vol: 0.55, pitchVar: 0 });
      DF.clutched = false;
    } else if (k === 'go') { dfBanner('GO GO GO', me && me.team === 'A' ? 'plant the bomb at A or B' : 'defend both sites', TEAM[teamOf(me)].css, 1.4); playSfx('stinger', { vol: 0.55, pitchVar: 0 }); playAny(['whistle_ref'], { vol: 0.5, pitchVar: 0 }); }
    else if (k === 'planted') {
      dfBanner('BOMB PLANTED', `site ${msg.s} · ${DF.bombTime} seconds`, '#ff3b3b', 2.4);
      playAny(['bomb_armed', 'plant'], { vol: 1, pitchVar: 0 }); playSfx('plant', { vol: 0.5, pitchVar: 0 });
      dfTpPlantEnd(); if (msg.id === G.localId) DF.myAct = null;
      const pp = msg.id === G.localId ? G.me.pos : p && p.vis;
      if (pp) playAny(['bomb_plant_place'], { pos: [pp.x, pp.y, pp.z], vol: 0.9, range: 25 });
      if (me && me.team === 'D') hudChat('', `Bomb planted at ${msg.s}! Retake and hold E on the bomb to defuse.`, 0, true);
      if (msg.id === G.localId) { addXP(100, 'Objective'); hudKillNotice('BOMB PLANTED', 300, false); }
    } else if (k === 'defused') {
      playAny(['defused'], { vol: 1, pitchVar: 0 }); DF.defusingId = null;
      if (DF.bombMesh) { for (let i = 0; i < 3; i++) bombCutWire(DF.bombMesh, i, true); bombLcdDraw(DF.bombMesh.userData.lcd, 'SAFE', 'blue'); bombLed(DF.bombMesh, false, 0x3a86ff); }
      if (msg.id === G.localId) { addXP(150, 'Objective'); hudKillNotice('BOMB DEFUSED', 300, false); }
    } else if (k === 'boom') dfBigBoom(msg.x, msg.y, msg.z);
    else if (k === 'dropped') { if (me && me.team === 'A') hudChat('', 'The bomb was dropped! Pick it up.', 0, true); }
    else if (k === 'pickup') { if (msg.id === G.localId) { dfBanner('YOU HAVE THE BOMB', 'hold E inside a site to plant', '#ff9a52', 1.6); playSfx('mag_in', { vol: 0.7 }); } }
    else if (k === 'half') { dfBanner('SWITCHING SIDES', 'money resets — new half', '#ffd23f', 2.6); playSfx('bell', { vol: 0.6, pitchVar: 0 }); }
    else if (k === 'assist') { hudKillNotice('ASSIST · ' + msg.n, 50, false); addXP(50, 'Assists'); }
    else if (k === 'ace') { const n = p ? p.name : '?'; dfBanner('ACE', msg.id === G.localId ? 'you wiped the whole team' : `${n} wiped the whole team`, '#ffd23f', 2.2); if (msg.id === G.localId) addXP(500, 'Medals'); }
  } else if (msg.t === 'dfend') {
    const mine = me && me.team === msg.w, mvp = msg.mvp && G.players.get(msg.mvp);
    DF.score = { 1: msg.sc[0], 2: msg.sc[1] };
    const subTxt = `${WHY[msg.why] || ''}${mvp ? `  ·  ★ MVP ${mvp.name} — ${msg.mw}` : ''}`;
    if (!msg.over) { if (me && me.team) celebrateRound(mine, mine ? (msg.why === 'defuse' && mvp && mvp.id === G.localId ? 'CLUTCH DEFUSE!' : 'ROUND WON!') : 'ROUND LOST', subTxt, mine ? null : '#8fa3c7'); else dfBanner(`${TEAM[msg.w].name} WIN`, subTxt, TEAM[msg.w].css, 4.5, true); }
    if (mine) addXP(msg.over ? 0 : 120, 'Rounds won');
    if (mvp && mvp.id === G.localId) addXP(150, 'MVP');
    if (DF.buyOpen) dfBuyMenu(false);
    DF.myAct = null;
  } else if (msg.t === 'dfact') {
    const p = G.players.get(msg.id);
    if (msg.id === G.localId && !msg.on) DF.myAct = null;
    if (msg.on && p) {
      const pos = msg.id === G.localId ? G.me.pos : p.vis;
      if (pos && msg.k === 'defuse') playAny(['defuse_start', 'mag_out'], { pos: [pos.x, pos.y + 0.5, pos.z], vol: 0.9, range: 18, rate: 0.9 });
      if (msg.k === 'plant') dfTpPlantStart(msg.id);
      if (msg.k === 'defuse') { DF.defusingId = msg.id; DF.defuseKit = msg.kit; DF.defuseT0 = now(); }
    }
    if (!msg.on && DF.defusingId === msg.id) DF.defusingId = null;
    if (!msg.on && DF.tpPlant && DF.tpPlant.id === msg.id) dfTpPlantEnd();
  } else if (msg.t === 'smk') {
    for (const s of msg.s || []) makeSmoke(s[0], s[1] - 1.4, s[2], Math.max(0, 16.5 - s[3]));
  } else if (msg.t === 'drop') {
    if (msg.a) dfAddDrop(msg.a); else if (msg.rm) dfRemoveDrop(msg.rm);
  } else if (msg.t === 'nadefx') {
    spawnNade(msg);
    if (msg.id !== G.localId) { const p = G.players.get(msg.id); if (p && p.vis) playSfx('knife_swing', { pos: [p.vis.x, p.vis.y + 1.4, p.vis.z], vol: 0.6, range: 16 }); }
  }
}

// ---------------- local inventory → weapons ----------------
function dfWeaponState(inv) {
  const w = G.w && G.w.ammo ? G.w : null;
  const slots = [];
  if (inv.p) slots.push(inv.p);
  if (inv.s) slots.push(inv.s);
  slots.push('knife');
  for (const n of NADES) if (inv.n[n] > 0) slots.push(n);
  const ammo = {};
  for (const s of slots) ammo[s] = WEAPONS[s].nade ? inv.n[s] : (w && w.ammo[s] !== undefined && w.slots.includes(s) ? w.ammo[s] : WEAPONS[s].mag);
  const base = newWeaponStateBase();
  base.slots = slots; base.ammo = ammo;
  const curId = w ? w.slots[w.cur] : null;
  // keep the held weapon, except: a newly bought primary gets equipped, and a knife/grenade
  // in hand (e.g. from a stale inventory at spawn) switches to the best gun as soon as one exists
  const isGun = s => s && WEAPONS[s] && !WEAPONS[s].melee && !WEAPONS[s].nade;
  const hadGun = !!(w && w.slots.some(isGun));
  const newPrim = !!(inv.p && !(w && w.slots.includes(inv.p)));
  base.cur = curId ? slots.indexOf(curId) : 0;
  if (!w || newPrim || (!isGun(curId) && !hadGun && slots.some(isGun))) base.cur = 0;
  if (base.cur < 0 || base.cur >= slots.length) base.cur = 0;
  if (w) { base.switchP = w.switchP; base.adsT = w.adsT; }
  return base;
}
function dfRebuildWeapons() {
  const cur = curWeaponId();
  G.w = dfWeaponState(DF.inv);
  if (curWeaponId() !== cur) { const prof = myProfile(); vmEquip(curWeaponId(), prof.skin, dispColor(G.players.get(G.localId))); G.w.switchP = 0; }
  HUD.lastAmmo = '';
}
function switchCat(c) {
  const w = G.w; if (!w) return;
  const idx = w.slots.map((s, i) => [s, i]).filter(([s]) => (WEAPONS[s].slot | 0) === c).map(([, i]) => i);
  if (!idx.length) return;
  const at = idx.indexOf(w.cur);
  switchSlot(idx[(at + 1) % idx.length]);
}
// throw the grenade in hand
function dfThrow(W, under) {
  const w = G.w; if (!w || now() < w.nextFire) return;
  w.nextFire = now() + 0.6;
  vmMelee(false);
  const c = R.camera, f = new V3(0, 0, -1).applyQuaternion(c.quaternion);
  const o = c.position.clone().addScaledVector(f, 0.45);
  const sp = under ? 8 : 17, up = under ? 1.5 : 2.6;
  const v = f.clone().multiplyScalar(sp); v.y += up; v.addScaledVector(G.me.vel, 0.55);
  setTimeout(() => netToHost({ t: 'nade', k: W.id, o: [r2(o.x), r2(o.y), r2(o.z)], v: [r2(v.x), r2(v.y), r2(v.z)] }), 110);
  playAny(['grenade_pin'], { vol: 0.6 }); playSfx('knife_swing', { vol: 0.6, rate: 0.8, delay: 0.1 });
  w.ammo[W.id] = Math.max(0, (w.ammo[W.id] || 1) - 1);
  if (DF.inv) DF.inv.n[W.id] = Math.max(0, DF.inv.n[W.id] - 1);
  if (w.ammo[W.id] <= 0) setTimeout(() => { if (G.w === w) { const prev = w.slots[w.prev] || w.slots[0]; G.w = dfWeaponState(DF.inv); const i = G.w.slots.indexOf(prev); G.w.cur = 0; switchSlot(i >= 0 ? i : 0); if (G.w.cur === 0 && i <= 0) { const prof = myProfile(); vmEquip(curWeaponId(), prof.skin, dispColor(G.players.get(G.localId))); } } }, 380);
}

// ---------------- keys ----------------
function dfKey(code, down) {
  if (!isDF() || G.mode !== 'play') return false;
  const me = G.players.get(G.localId);
  if (code === 'KeyB' && down) { dfBuyMenu(!DF.buyOpen); return true; }
  if (!G.alive || !me) return false;
  if (code === 'KeyE') {
    if (down) {
      const b = DF.bomb;
      if (b.st === 'planted' && me.team === 'D' && Math.hypot(G.me.pos.x - b.x, G.me.pos.z - b.z) < 2.0) { DF.myAct = { k: 'defuse', t0: now(), need: DF.inv && DF.inv.kit ? DF.kitTime : DF.defuseTime }; netToHost({ t: 'act', k: 'defuse', on: 1 }); playAny(['defuse_start', 'mag_out'], { vol: 0.8, rate: 0.9 }); }
      else if (b.st === 'carried' && b.c === G.localId && dfSiteAt(G.me.pos.x, G.me.pos.y, G.me.pos.z) && G.me.ground) { DF.myAct = { k: 'plant', t0: now(), need: DF.plantTime }; netToHost({ t: 'act', k: 'plant', on: 1 }); }
      else if (DF.nearDrop) netToHost({ t: 'pickup', id: DF.nearDrop.id });
    } else if (DF.myAct) { netToHost({ t: 'act', k: DF.myAct.k, on: 0 }); DF.myAct = null; }
    return true;
  }
  if (code === 'KeyG' && down) {
    const W = curW();
    if (W.slot === 0 || (W.slot === 1)) netToHost({ t: 'dropw', k: W.slot === 0 ? 'p' : 's' });
    return true;
  }
  if (code === 'Digit4' && down) { switchCat(3); return true; }
  return false;
}
function dfLocked() { return isDF() && (DF.phase === 'freeze' || !!DF.myAct || DF.phase === 'half'); }

// ---------------- buy menu ----------------
function dfBuyWindow() {
  const me = G.players.get(G.localId);
  return isDF() && me && G.alive && (DF.phase === 'freeze' || (DF.phase === 'live' && DF.roundTime - dfTimeLeft() < DF.buyTime)) && dfInBuyZone(me.team, G.me.pos.x, G.me.pos.z);
}
function dfTimeLeft() { return Math.max(0, (DF.tLocal || 0) - (now() - (DF.tAt || now()))); }
function dfBuyMenu(open) {
  if (open && !dfBuyWindow()) { hudChat('', DF.phase === 'live' || DF.phase === 'freeze' ? 'You can only buy in your spawn during the buy time.' : 'Buying opens at the start of the round.', 0, true); return; }
  DF.buyOpen = open;
  $('buyMenu').classList.toggle('hidden', !open);
  if (open) { dfRenderBuy(); if (document.pointerLockElement) document.exitPointerLock(); playSfx('ui_click', { vol: 0.5 }); }
  else { $('buyMenu').classList.add('hidden'); if (G.mode === 'play' && !anyModalOpen()) requestLock(); }
}
function dfOwned(it) {
  const inv = DF.inv; if (!inv) return false;
  if (it === 'kevlar') return inv.armor >= 100; if (it === 'helmet') return inv.helmet && inv.armor >= 100; if (it === 'kit') return inv.kit;
  if (NADES.includes(it)) return inv.n[it] >= (it === 'flash' ? 2 : 1);
  return inv.p === it || inv.s === it;
}
function dfPrice(it) { if (it === 'helmet' && DF.inv && DF.inv.armor >= 100) return ECON.price.helmet; if (it === 'helmet') return ECON.price.kevlar + ECON.price.helmet; return ECON.price[it]; }
function dfRenderBuy() {
  const me = G.players.get(G.localId), m = DF.money | 0;
  $('bmMoney').textContent = '$' + m.toLocaleString();
  $('bmTime').textContent = DF.phase === 'freeze' ? 'BUY PHASE' : `${Math.max(0, Math.ceil(DF.buyTime - (DF.roundTime - dfTimeLeft())))}s left`;
  $('bmCols').innerHTML = BUY_COLS.map(([title, items]) => `<div class="bmCol"><h5>${title}</h5>${items.map(it => {
    const W = WEAPONS[it], name = W ? W.name : GEAR_NAMES[it], price = dfPrice(it);
    const lock = it === 'kit' && me && me.team !== 'D', owned = dfOwned(it), poor = price > m;
    const sub = W && !W.nade ? `${W.type} · ${W.dmg} dmg · ${W.rpm} rpm` : it === 'kevlar' ? '-50% body damage' : it === 'helmet' ? 'protects headshots' : it === 'kit' ? 'defuse in ~3.6s' : it === 'frag' ? '98 dmg blast' : it === 'flash' ? 'blinds anyone looking' : it === 'smoke' ? 'blocks vision 16s' : '';
    const bar = W && !W.nade ? `<i style="width:${Math.round((W.stats.dmg) * 100)}%"></i>` : '';
    return `<button class="bmItem ${owned ? 'own' : ''} ${poor || lock ? 'poor' : ''}" data-it="${it}" ${lock ? 'disabled' : ''}><span class="bn">${name}</span><span class="bp">${owned ? 'OWNED' : lock ? 'DEF ONLY' : '$' + price}</span><span class="bs">${sub}</span>${bar ? `<span class="bb">${bar}</span>` : ''}</button>`;
  }).join('')}</div>`).join('');
  $('bmCols').querySelectorAll('.bmItem').forEach(b => b.onclick = () => { const it = b.dataset.it; if (dfOwned(it)) return; if (dfPrice(it) > (DF.money | 0)) { playSfx('dry_fire', { vol: 0.6 }); return; } netToHost({ t: 'buy', it }); playSfx(WEAPONS[it] ? 'mag_in' : 'impact_metal', { vol: 0.7, rate: WEAPONS[it] ? 1 : 1.4 }); });
}
function dfAutoBuy() {
  const me = G.players.get(G.localId); if (!me) return;
  let m = DF.money | 0; const q = [];
  const add = (it) => { const p = dfPrice(it); if (!dfOwned(it) && p <= m) { q.push(it); m -= p; } };
  const rifle = me.team === 'A' ? 'ar' : 'sentinel';
  if (!DF.inv.p) { if (m >= 3700) add(rifle); else if (m >= 1900) add('smg'); }
  if (!(DF.inv.helmet && DF.inv.armor >= 100)) { if (m >= 1000) add('helmet'); else add('kevlar'); }
  if (me.team === 'D') add('kit');
  add('smoke'); add('flash'); add('frag');
  q.forEach((it, i) => setTimeout(() => netToHost({ t: 'buy', it }), i * 60));
  if (q.length) playSfx('mag_in', { vol: 0.7 });
}

// ---------------- visuals: bomb, drops ----------------
function dfAddDrop(a) {
  const [id, w, x, y, z] = a;
  if (DF.dropMeshes.has(id)) return;
  const g = buildGun(w, 0xffd23f, null, { tp: 1 }); if (!g.tp) bakeDeep(g.root);
  g.root.scale.setScalar(1.25);
  const holder = new THREE.Group(); holder.add(g.root);
  g.root.rotation.z = Math.PI / 2; g.root.position.y = 0.06;
  holder.position.set(x, y, z); holder.rotation.y = rand(0, TAU);
  R.scene.add(holder);
  DF.dropMeshes.set(id, { id, w, x, y, z, mesh: holder });
}
function dfRemoveDrop(id) { const d = DF.dropMeshes.get(id); if (d) { R.scene.remove(d.mesh); DF.dropMeshes.delete(id); } }
function dfClearRoundVisuals() {
  for (const id of [...DF.dropMeshes.keys()]) dfRemoveDrop(id);
  clearNades(); DF.myAct = null; DF.defusingId = null; DF.flashUntil = 0; dfTpPlantEnd();
  if (DF.bombMesh) DF.bombMesh.visible = false;
  DF.bombKey = '';
  clearGore(); Fx.clear();
}
function dfClearAll() {
  dfClearRoundVisuals(); if (DF.bombMesh) { R.scene.remove(DF.bombMesh); bombDisposeTree(DF.bombMesh); DF.bombMesh = null; }
  if (DF.tpBomb) { R.scene.remove(DF.tpBomb); bombDisposeTree(DF.tpBomb); DF.tpBomb = null; } DF.tpPlant = null; fpRigDispose();
  DF.inv = null; DF.money = 0; DF.lastInv = null; DF.phase = 'none'; DF.bomb = { st: 'none' }; DF.buyOpen = false; DF.bombKey = ''; DF.specId = null;
  $('buyMenu').classList.add('hidden');
}
function dfBigBoom(x, y, z) {
  const P = new V3(x, y + 0.5, z);
  dfBoomText(x, y, z);
  playAny(['explosion_big', 'explosion'], { pos: [x, y, z], vol: 1, range: 120, pitchVar: 0 });
  playSfx('explosion', { pos: [x, y, z], vol: 1, rate: 0.55, range: 160, pitchVar: 0, delay: 0.05 });
  playSfx('shot_sniper', { pos: [x, y, z], vol: 1, rate: 0.4, range: 160, pitchVar: 0 });
  for (let i = 0; i < 220; i++) spawnP(x, y + 0.6, z, rand(-22, 22), rand(4, 26), rand(-22, 22), rand(0.6, 1.8), rand(0.12, 0.34), pick([0xffd23f, 0xff8c42, 0xff5a3c, 0xfff1b0, 0xffb02e]), 10, 1.2, 2);
  for (let i = 0; i < 80; i++) spawnP(x, y + 1, z, rand(-8, 8), rand(2, 9), rand(-8, 8), rand(2, 4), rand(0.5, 1.2), pick([0x4a4540, 0x5b5650, 0x3a3632]), -1.5, 1.5, 0);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; spawnP(x, y + 0.2, z, Math.cos(a) * 26, 0.5, Math.sin(a) * 26, 0.7, 0.35, 0xfff1b0, 0, 2.5, 2); }
  R.flashLight.position.set(x, y + 2, z); R.flashLight.intensity = 14; R.flashLight.distance = 40;
  setTimeout(() => { R.flashLight.distance = 9; }, 600);
  const d = Math.hypot(x - R.camera.position.x, z - R.camera.position.z);
  G.cam.shake = Math.min(3, G.cam.shake + Math.max(0.4, 3 - d / 15));
  if (d < 30 && lineOfSight(R.camera.position.x, R.camera.position.y, R.camera.position.z, x, y + 1, z)) dfFlash(0.8, 0.5);
  if (DF.bombMesh) DF.bombMesh.visible = false;
  Fx.bloodSplatsAround(P, 0, 1);
}
function dfMoneyPop(d) {
  if (d > 0) playAny(['coin'], { vol: 0.4, pitchVar: 0 }); else if (d < 0) playAny(['buy', 'ui_click'], { vol: 0.55 });
  const el = document.createElement('div'); el.className = 'mpop ' + (d >= 0 ? 'plus' : 'minus');
  el.textContent = (d >= 0 ? '+$' : '-$') + Math.abs(d).toLocaleString();
  $('dfMoney').appendChild(el); setTimeout(() => el.remove(), 1600);
}
let _bannerT = 0;
function dfBanner(title, sub, color, dur = 2, big) {
  const el = $('dfBanner');
  el.innerHTML = `<div class="dbT" style="color:${color};${big ? 'font-size:64px' : ''}">${escapeHtml(title)}</div>${sub ? `<div class="dbS">${escapeHtml(sub)}</div>` : ''}`;
  el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(_bannerT); _bannerT = setTimeout(() => el.classList.add('hidden'), dur * 1000);
}

// ---------------- per-frame HUD & world ----------------
function dfHud(dt) {
  const on = isDF() && G.mode === 'play';
  for (const id of ['dfBar', 'dfMoney', 'dfHint']) $(id).classList.toggle('hidden', !on);
  $('top').style.display = on ? 'none' : '';
  if (!on) { $('dfProg').classList.add('hidden'); $('dfSpec').classList.add('hidden'); setText('xhName', ''); if ($('flashFx').style.opacity !== '0') $('flashFx').style.opacity = '0'; return; }
  const me = G.players.get(G.localId), myTeam = teamOf(me), t = dfTimeLeft();
  // top bar
  const sq = me ? me.squad || 1 : 1, oq = sq === 1 ? 2 : 1;
  const pips = team => [...G.players.values()].filter(p => p.team === team).sort((a, b) => a.name < b.name ? -1 : 1).map(p => `<i class="${p.alive ? '' : 'dead'}" style="background:${p.alive ? TEAM[team].css : '#2a2e3a'}"></i>`).join('');
  const myS = DF.side[sq], thS = DF.side[oq];
  let mid;
  if (DF.phase === 'planted') mid = `<span class="dfBomb">💣 ${DF.bomb.s || ''}</span>`;
  else if (DF.phase === 'freeze') mid = `<span class="dfFreeze">${Math.ceil(t)}</span>`;
  else { const s = Math.ceil(t); mid = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  setHTML('dfBar', `<div class="dfSide" style="--c:${TEAM[myS].css}"><span class="dfPips">${pips(myS)}</span><b>${DF.score[sq]}</b></div><div class="dfMid ${DF.phase === 'planted' ? 'hot' : ''}">${mid}<small>ROUND ${DF.round} · FIRST TO ${DF.toWin}</small></div><div class="dfSide r" style="--c:${TEAM[thS].css}"><b>${DF.score[oq]}</b><span class="dfPips">${pips(thS)}</span></div>`);
  // money + armor
  const inv = DF.inv;
  let mv = $('dfMoney').querySelector('.mv');
  if (!mv) { mv = document.createElement('span'); mv.className = 'mv'; $('dfMoney').prepend(mv); }
  const ms = '$' + (DF.money | 0).toLocaleString(); if (mv.textContent !== ms) mv.textContent = ms;
  const arm = inv ? Math.round(inv.armor) : 0;
  setText('hpname', `${myProfile().name}${arm > 0 ? `  ·  🛡 ${arm}${inv.helmet ? ' ⛑' : ''}` : ''}${inv && inv.kit ? '  ·  ✂ KIT' : ''}`);
  // hints
  let hint = '';
  const b = DF.bomb;
  if (G.alive) {
    if (dfBuyWindow()) hint = `<kbd>B</kbd> BUY MENU · ${DF.phase === 'freeze' ? 'buy phase' : Math.max(0, Math.ceil(DF.buyTime - (DF.roundTime - t))) + 's'}`;
    if (b.st === 'carried' && b.c === G.localId) hint = dfSiteAt(G.me.pos.x, G.me.pos.y, G.me.pos.z) ? '<b style="color:#ff9a52">HOLD E TO PLANT</b>' : (hint ? hint + ' · ' : '') + '💣 you carry the bomb — go to <b>A</b> or <b>B</b>';
    if (b.st === 'planted' && myTeam === 'D' && Math.hypot(G.me.pos.x - b.x, G.me.pos.z - b.z) < 2.0) hint = `<b style="color:#5b9dff">HOLD E TO DEFUSE</b>${inv && inv.kit ? ' (kit)' : ' — no kit: 7s'}`;
  }
  // nearest dropped weapon
  DF.nearDrop = null;
  if (G.alive) for (const d of DF.dropMeshes.values()) if (Math.hypot(G.me.pos.x - d.x, G.me.pos.z - d.z) < 1.6 && Math.abs(G.me.pos.y - d.y) < 1.5) { DF.nearDrop = d; break; }
  if (DF.nearDrop && !hint) hint = `<kbd>E</kbd> pick up <b>${WEAPONS[DF.nearDrop.w].name}</b>`;
  if (DF.myAct) hint = '';
  setHTML('dfHint', hint); const hop = hint ? '1' : '0'; if ($('dfHint').style.opacity !== hop) $('dfHint').style.opacity = hop;
  // plant / defuse progress
  dfActHud(); fpBombUpdate(dt); dfBombTick(dt);
  // spectating label
  $('dfSpec').classList.toggle('hidden', !(DF.specId && !G.alive));
  // planted bomb: beeps, blinking LED, defuse sounds
  if (b.st === 'planted' && DF.bombMesh) {
    const frac = clamp(t / DF.bombTime, 0, 1), iv = Math.max(0.09, 0.12 + 0.95 * Math.pow(frac, 1.4));
    DF.beepT -= dt;
    if (DF.beepT <= 0) {
      DF.beepT = iv;
      playAny(['bomb_beep', 'beep'], { pos: [b.x, b.y + 0.3, b.z], vol: 0.9, range: 30, pitchVar: 0, rate: frac < 0.12 ? 1.25 : 1 });
      const bm = DF.bombMesh; bombLed(bm, true); setTimeout(() => bombLed(bm, false), 90);
    }
    if (DF.defusingId) { DF.defT = (DF.defT || 0) - dt; if (DF.defT <= 0) { DF.defT = rand(0.5, 0.9); playSfx(pick(['mag_in', 'mag_out', 'dry_fire']), { pos: [b.x, b.y + 0.3, b.z], vol: 0.6, range: 16, rate: rand(1.2, 1.6) }); } }
  } else if (b.st === 'carried' && b.c && b.c !== G.localId && DF.bombMesh) {
    const p = G.players.get(b.c);
    if (p && p.vis && p.alive && !(p.ext & 1) && !(DF.tpPlant && DF.tpPlant.id === p.id)) { const s = p.vis, bm = DF.bombMesh; bm.visible = true; bm.rotation.order = 'YXZ'; bm.position.set(s.x + Math.sin(s.yaw) * 0.2, s.y + 0.92 - (s.crouch ? 0.35 : 0), s.z + Math.cos(s.yaw) * 0.2); bm.rotation.set(Math.PI / 2, s.yaw, 0); bm.scale.setScalar(0.85); }
    else DF.bombMesh.visible = false;
  } else if (b.st === 'dropped' && DF.bombMesh) { DF.bombMesh.rotation.y += dt * 0.8; }
  // flashbang overlay
  const fl = $('flashFx'), fr = DF.flashUntil ? clamp((DF.flashUntil - now()) / Math.min(1.6, DF.flashDur || 1), 0, 1) : 0;
  fl.style.opacity = fr.toFixed(3);
  // freeze countdown ticks
  if (DF.phase === 'freeze') { const s = Math.ceil(t); if (s !== DF.lastTick && s <= 5 && s >= 1) { DF.lastTick = s; playSfx('hitmarker', { vol: 0.55, rate: 0.55, pitchVar: 0 }); } }
  // enemy name under the crosshair
  DF.xhF = (DF.xhF || 0) + 1;
  if (G.alive && DF.xhF % 3 === 0) {
    const c = R.camera; _v1.set(0, 0, -1).applyQuaternion(c.quaternion);
    const tr = traceShot(c.position.x, c.position.y, c.position.z, _v1.x, _v1.y, _v1.z, 80, G.localId, false);
    setText('xhName', tr.player && tr.player.id !== G.localId ? tr.player.name : '');
    $('xhName').style.color = tr.player ? TEAM[teamOf(tr.player)].css : '';
  } else if (!G.alive) setText('xhName', '');
  // clutch callout
  if (me && G.alive && DF.phase !== 'post' && !DF.clutched) {
    const mates = dfAliveClient(myTeam), foes = dfAliveClient(myTeam === 'A' ? 'D' : 'A');
    if (mates === 1 && foes >= 2 && [...G.players.values()].filter(p => p.team === myTeam).length > 1) { DF.clutched = true; dfBanner(`1 vs ${foes}`, 'clutch time', '#ffd23f', 1.6); playAny(['heartbeat', 'heart'], { vol: 0.8 }); }
  }
  if (DF.buyOpen) { if (!dfBuyWindow()) dfBuyMenu(false); else { DF.buyRT = (DF.buyRT || 0) - dt; if (DF.buyRT <= 0) { DF.buyRT = 0.5; $('bmTime').textContent = DF.phase === 'freeze' ? 'BUY PHASE' : `${Math.max(0, Math.ceil(DF.buyTime - (DF.roundTime - t)))}s left`; } } }
}
function dfAliveClient(team) { return [...G.players.values()].filter(p => p.team === team && p.alive).length; }
// dead in Defusal: watch a living teammate
function dfSpectate(dt) {
  if (!isDF() || G.alive || !G.deadInfo || now() - G.deadInfo.t < 2.2) return false;
  const me = G.players.get(G.localId);
  const mates = [...G.players.values()].filter(p => p.id !== G.localId && p.alive && p.vis && p.team === teamOf(me));
  if (!mates.length) { DF.specId = null; return false; }
  let cur = mates.find(p => p.id === DF.specId);
  if (!cur || DF.specNext) { const i = cur ? mates.indexOf(cur) : -1; cur = mates[(i + 1) % mates.length]; DF.specId = cur.id; DF.specNext = false; }
  const s = cur.vis, c = R.camera;
  const eye = new V3(s.x, s.y + (s.crouch ? 1.15 : 1.62), s.z);
  const back = new V3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
  const want = eye.clone().addScaledVector(back, 2.6).add(new V3(0, 0.45, 0));
  const hit = rayWorld(eye.x, eye.y, eye.z, want.x - eye.x, want.y - eye.y, want.z - eye.z, 1);
  if (hit) want.lerpVectors(eye, want, Math.max(0, hit.t - 0.1));
  c.position.lerp(want, 1 - Math.exp(-12 * dt));
  _e1.set(s.pitch * 0.8, s.yaw, 0, 'YXZ'); _q1.setFromEuler(_e1); c.quaternion.slerp(_q1, 1 - Math.exp(-10 * dt));
  if (Math.abs(c.fov - 75) > 0.1) { c.fov = damp(c.fov, 75, 6, dt); c.updateProjectionMatrix(); }
  setHTML('dfSpec', `SPECTATING <b style="color:${TEAM[cur.team].css}">${escapeHtml(cur.name)}</b> · ${Math.round(cur.hp)} HP · click for next`);
  $('death').classList.add('hidden');
  return true;
}
function dfMinimap(g, S) {
  if (!isDF()) return;
  g.font = '900 22px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const s of World.sites || []) { g.fillStyle = 'rgba(255,210,63,0.85)'; g.fillText(s.n, (s.cx - World.bounds.x0) * S, (s.cz - World.bounds.z0) * S); }
  const me = G.players.get(G.localId), b = DF.bomb;
  let bp = null;
  if (b.st === 'planted' || (b.st === 'dropped' && me && me.team === 'A')) bp = b;
  else if (b.st === 'carried' && me && me.team === 'A') { const c = G.players.get(b.c); if (c) bp = c.id === G.localId ? G.me.pos : c.vis; }
  if (bp) { g.fillStyle = b.st === 'planted' ? (Math.sin(now() * 10) > 0 ? '#ff3b3b' : '#ffd23f') : '#ff9a52'; g.beginPath(); g.arc((bp.x - World.bounds.x0) * S, (bp.z - World.bounds.z0) * S, 7, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); }
}
function dfScoreboard() {
  const me = G.players.get(G.localId), myTeam = teamOf(me);
  const sec = team => {
    const sq = dfSquadOfSide(team), rows = [...G.players.values()].filter(p => p.team === team).sort((a, b) => (b.score | 0) - (a.score | 0));
    return `<tr class="dfHead" style="--c:${TEAM[team].css}"><td colspan="8">${TEAM[team].name} <b>${DF.score[sq]}</b></td></tr>` + rows.map(p => `<tr class="${p.id === G.localId ? 'me' : ''} ${p.alive ? '' : 'dead'}"><td>${p.alive ? '' : '☠'}</td><td>${p.isBot ? '' : `<span class="lvb">${p.lv || 1}</span>`}${escapeHtml(p.name)}${p.isBot ? '<span class="bot">BOT</span>' : ''}${DF.bomb.st === 'carried' && DF.bomb.c === p.id && team === myTeam ? ' 💣' : ''}</td><td>${team === myTeam ? '$' + (p.money | 0).toLocaleString() : ''}</td><td>${p.kills}</td><td>${p.assists | 0}</td><td>${p.deaths}</td><td>${'★'.repeat(Math.min(5, p.mvps | 0))}${(p.mvps | 0) > 5 ? '+' : ''}</td><td>${p.isBot ? '—' : (p.ping ?? '—')}</td></tr>`).join('');
  };
  $('sbScore').textContent = `DEFUSAL · ROUND ${DF.round}`;
  $('sbT').innerHTML = '<tr><th></th><th>PLAYER</th><th>$</th><th>K</th><th>A</th><th>D</th><th>MVP</th><th>PING</th></tr>' + sec(myTeam) + sec(myTeam === 'A' ? 'D' : 'A');
}
