// ============================================================
//  RECESS — prophunt.js : PROP HUNT mode (hide as school props, seekers hunt you)
//   * Round = PREP (hiders hide, seekers blindfolded) → HUNT → POST
//   * Caught hiders join the seekers ("infection"), so nobody sits out
//   * Seekers lose HP for shooting things that aren't players
//   * Hiders whistle automatically; they can taunt for bonus points
// ============================================================
const PH = {
  phase: 'none', t: 0, round: 0, rounds: 6, roundLen: 180, prepLen: 35, postLen: 7,
  whistleT: 0, dirty: false, turns: new Map(), decoys: [], scanCd: 0, scanUntil: 0, scanBoxes: [], heartT: 0, lastTick: -1, danger: 0,
  // local hider state
  pyaw: 0, locked: false, mesh: null, meshKey: '', tauntCd: 0, aimProp: null, camDist: 3, camPitch: -0.25, outline: null, pingUntil: 0,
};
const PH_START_PROPS = ['crate', 'trash', 'barrel', 'chair', 'plant', 'scrate', 'recycle', 'cone', 'tires'];
const SEEKER_SPOTS = [[-3, 0, -31], [0, 0, -31.2], [3, 0, -31], [-6, 0, -31.4], [6, 0, -31.4], [-1.5, 0, -32.6], [1.5, 0, -32.6], [-4.5, 0, -32.6], [4.5, 0, -32.6]];
const PENALTY = { ar: 3, smg: 2, pistol: 3, shotgun: 8, sniper: 10, knife: 0 };
const isPH = () => G.match.mode === 'ph';
function propOf(p) { return PROPS[p.prop | 0] || PROPS[0]; }
function hpMaxOf(p) { return isPH() && p.role === 'H' ? propOf(p).hp : 100; }

// ============================================================
//  HOST
// ============================================================
function phInit(opts) {
  PH.rounds = opts.rounds || 6; PH.roundLen = (opts.roundLen || 3) * 60; PH.round = 0; PH.turns.clear();
  PH.phase = 'wait'; PH.t = 4;
  for (const p of G.players.values()) { p.role = 'S'; p.score = 0; p.finds = 0; }
  PH.dirty = true;
}
function phStartRound() {
  PH.round++;
  const ps = [...G.players.values()];
  ps.sort(() => Math.random() - 0.5);
  ps.sort((a, b) => (PH.turns.get(a.id) || 0) - (PH.turns.get(b.id) || 0));
  const nSeek = clamp(Math.round(ps.length / 4), 1, Math.max(1, ps.length - 1));
  ps.forEach((p, i) => {
    p.role = i < nSeek ? 'S' : 'H';
    if (p.role === 'S') PH.turns.set(p.id, (PH.turns.get(p.id) || 0) + 1);
    p.prop = PROP_IDX[pick(PH_START_PROPS)]; p.pv = randi(0, 3);
    p.alive = false; p.respawnAt = null; p.ftaunt = 0; p.decoyUsed = false;
    if (p.brain) p.brain.ph = null;
  });
  PH.phase = 'prep'; PH.t = PH.prepLen; PH.whistleT = 22; PH.surviveT = 20; PH.lastAnnounced = false; PH.startHiders = ps.filter(p => p.role === 'H').length;
  G.match.timeLeft = PH.t;
  clearHiderSpots();
  PH.dirty = true; phBroadcast();
  netBroadcast({ t: 'phmsg', k: 'round', r: PH.round, n: PH.rounds });
  let d = 0.05;
  for (const p of ps) { const q = p; G.timers.after(d, () => { if (G.players.get(q.id)) hostSpawn(q); }); d += 0.05; }
}
function phSpawnPoint(p) {
  if (p.role === 'S') {
    if (PH.phase === 'hunt') return hostPickSpawn(p);
    const s = pick(SEEKER_SPOTS); return [s[0] + rand(-0.3, 0.3), s[1], s[2], Math.PI + rand(-0.4, 0.4)];
  }
  // hiders: anywhere, spread out from each other
  const taken = [...G.players.values()].filter(q => q !== p && q.alive && q.role === 'H').map(hostState).filter(Boolean);
  let best = null, bs = -1e9;
  for (const s of World.spawns) {
    let md = 60; for (const e of taken) md = Math.min(md, Math.hypot(e.x - s[0], e.z - s[2]));
    const sd = Math.hypot(s[0], s[2] + 31);
    const sc = md + Math.min(sd, 20) * 0.4 + rand(0, 12);
    if (sc > bs) { bs = sc; best = s; }
  }
  return best;
}
function phTick(dt) {
  if (G.match.state !== 'live') return;
  PH.t -= dt;
  G.match.timeLeft = Math.max(0, PH.t);
  if (PH.phase === 'wait') { if (PH.t <= 0) phStartRound(); }
  else if (PH.phase === 'prep') {
    if (PH.t <= 0) { PH.phase = 'hunt'; PH.t = PH.roundLen; PH.whistleT = 25; PH.dirty = true; netBroadcast({ t: 'phmsg', k: 'hunt' }); }
  } else if (PH.phase === 'hunt') {
    const hiders = [...G.players.values()].filter(p => p.role === 'H' && p.alive);
    const anyH = [...G.players.values()].some(p => p.role === 'H');
    PH.whistleT -= dt;
    PH.surviveT -= dt;
    if (PH.surviveT <= 0) { PH.surviveT = 20; for (const h of hiders) h.score = (h.score || 0) + 10; PH.dirty = true; }
    if (hiders.length === 1 && !PH.lastAnnounced && (PH.startHiders || 0) > 1) {
      PH.lastAnnounced = true; netBroadcast({ t: 'phmsg', k: 'last', n: hiders[0].name, id: hiders[0].id }); PH.whistleT = Math.min(PH.whistleT, 6);
    }
    if (PH.whistleT <= 0 && hiders.length) {
      PH.whistleT = hiders.length === 1 ? 12 : PH.t < 45 ? 10 : 25;
      netBroadcast({ t: 'whistle', ids: hiders.map(p => p.id) });
    }
    if (!anyH) phEndRound('S');
    else if (PH.t <= 0) phEndRound('H');
  } else if (PH.phase === 'post') {
    if (PH.t <= 0) { if (PH.round >= PH.rounds) { PH.phase = 'none'; hostEndMatch(); } else phStartRound(); }
  }
  if (PH.dirty) phBroadcast();
}
function phEndRound(winner) {
  PH.phase = 'post'; PH.t = PH.postLen;
  const survivors = [...G.players.values()].filter(p => p.role === 'H' && p.alive);
  for (const p of survivors) p.score += 150;
  for (const p of G.players.values()) if (p.role === winner) p.score += 50;
  PH.dirty = true; G.rosterDirty = true;
  netBroadcast({ t: 'phmsg', k: 'end', w: winner, s: survivors.map(p => p.name) });
}
function phBroadcast() {
  PH.dirty = false;
  netBroadcast({ t: 'ph', ph: { phase: PH.phase, t: Math.round(PH.t), round: PH.round, rounds: PH.rounds }, r: [...G.players.values()].map(p => [p.id, p.role || 'S', p.prop | 0, p.pv | 0, p.score | 0, p.finds | 0]) });
}
// called from hostApplyDamage when a hider dies
function phOnHiderKilled(v, a) {
  v.role = 'S';
  if (a && a !== v) { a.score = (a.score || 0) + 100; a.finds = (a.finds || 0) + 1; }
  v.respawnAt = G.hostT + 4;
  PH.dirty = true;
}
function phPenalty(p, wid) {
  const d = PENALTY[wid] ?? 3; if (!d || (p.adm && p.adm.god)) return;
  p.hp -= d; p.lastDmgT = G.hostT;
  if (p.hp <= 0) {
    p.hp = 0; p.alive = false; p.deaths++; p.respawnAt = G.hostT + 4;
    netBroadcast({ t: 'kill', v: p.id, k: p.id, w: 'penalty', p: 'torso', g: 'normal', dir: [0, 0, 1], hs: 0, dist: 0, ks: 0, mk: 0, khp: 0 });
    G.rosterDirty = true;
  } else netSendTo(p.id, { t: 'hurt', v: p.id, a: p.id, d, hp: Math.round(p.hp), from: [0, 0], self: 1 });
}
// phase time: host simulates PH.t, clients follow the snapshot clock
function phTime() { return Net.mode === 'host' ? PH.t : G.match.timeLeft; }
function phHostMsg(msg, p) {
  if (msg.t === 'disguise') {
    if (p.role !== 'H' || !p.alive) return;
    const type = msg.p | 0; if (!PROPS[type] || !World.propInst.some(q => q.type === type)) return;
    const ratio = Math.min(1, p.hp / Math.max(1, propOf(p).hp));
    p.prop = type; p.pv = clamp(msg.v | 0, 0, 3); p.hp = Math.max(1, Math.round(PROPS[type].hp * ratio));
    PH.dirty = true;
  } else if (msg.t === 'decoy') {
    if (p.role !== 'H' || !p.alive || p.decoyUsed || PH.phase === 'post') return;
    p.decoyUsed = true;
    const s = hostState(p); if (!s) return;
    netBroadcast({ t: 'decoy', id: p.id, x: r2(s.x), y: r2(s.y), z: r2(s.z), yaw: r3(s.pyaw ?? s.yaw), p: p.prop | 0, v: p.pv | 0 });
    G.timers.after(2.5, () => { for (const q of G.players.values()) if (q.brain && q.role === 'S') q.brain.hear(s.x, s.y, s.z); });
  } else if (msg.t === 'taunt') {
    if (p.role !== 'H' || !p.alive || G.hostT < (p.ftaunt || 0)) return;
    p.ftaunt = G.hostT + 7; p.score = (p.score || 0) + 10; PH.dirty = true;
    const s = hostState(p);
    netBroadcast({ t: 'taunt', id: p.id, k: clamp(msg.k | 0, 0, 2) });
    if (s) for (const q of G.players.values()) if (q.brain && q.role === 'S') q.brain.hear(s.x, s.y, s.z);
  }
}
// late joiner / new bot during a Prop Hunt round
function phAssignLate(p) {
  p.score = p.score || 0; p.finds = p.finds || 0;
  p.role = PH.phase === 'prep' ? 'H' : 'S';
  p.prop = PROP_IDX[pick(PH_START_PROPS)]; p.pv = randi(0, 3);
  PH.dirty = true;
}

// ============================================================
//  CLIENT
// ============================================================
function phClientMsg(msg) {
  if (msg.t === 'ph') {
    const prevPhase = PH.phase;
    Object.assign(PH, { phase: msg.ph.phase, round: msg.ph.round, rounds: msg.ph.rounds });
    if (Net.mode !== 'host') PH.t = msg.ph.t;
    for (const [id, role, prop, pv, score, finds] of msg.r) {
      const p = G.players.get(id); if (!p) continue;
      const changed = p.role !== role || p.prop !== prop || p.pv !== pv;
      p.role = role; p.prop = prop; p.pv = pv; p.score = score; p.finds = finds;
      if (changed && id !== G.localId && p.propMesh) { R.scene.remove(p.propMesh); p.propMesh = null; }
      if (changed && id === G.localId) phLocalRoleChanged();
    }
    if (prevPhase !== PH.phase) phPhaseChanged(prevPhase);
  } else if (msg.t === 'phmsg') {
    const me = G.players.get(G.localId);
    if (msg.k === 'round') {
      const hider = me && me.role === 'H';
      hudAnnounce(`ROUND ${msg.r} / ${msg.n}`, hider ? 'YOU ARE A HIDER — blend in!' : 'YOU ARE A SEEKER — wait for the bell');
      playSfx('bell', { vol: 0.45, pitchVar: 0 });
    } else if (msg.k === 'hunt') {
      hudAnnounce('READY OR NOT', me && me.role === 'S' ? 'find the fakes — wrong shots cost HP' : 'here they come… stay still');
      playSfx('stinger', { vol: 0.6, pitchVar: 0 });
    } else if (msg.k === 'last') {
      if (msg.id === G.localId) { hudAnnounce('LAST ONE STANDING', 'everyone is hunting you now — hold on!'); playAny(['heartbeat', 'heart'], { vol: 1 }); }
      else hudAnnounce('ONE HIDER LEFT', me && me.role === 'S' ? `find ${msg.n}!` : `${msg.n} is the last one`);
    } else if (msg.k === 'end') {
      PH.decoys.forEach(d => R.scene.remove(d.mesh)); PH.decoys.length = 0;
      const won = me && ((msg.w === 'H' && msg.s.includes(me.name)) || (msg.w === 'S' && me.role === 'S'));
      if (me) celebrateRound(!!won, won ? (msg.w === 'H' ? 'YOU SURVIVED!' : 'ALL FOUND!') : (msg.w === 'H' ? 'THEY GOT AWAY' : 'FOUND YOU'), msg.w === 'H' ? 'HIDERS WIN' : 'SEEKERS WIN');
      if (won) addXP(msg.w === 'H' ? 200 : 100, 'Rounds won');
    }
  } else if (msg.t === 'whistle') {
    for (const id of msg.ids) {
      const p = G.players.get(id); if (!p) continue;
      const pos = id === G.localId ? G.me.pos : p.vis; if (!pos) continue;
      playSfx('whistle', { pos: [pos.x, pos.y + 0.5, pos.z], vol: 0.85, range: 22, pitchVar: 1, rate: rand(0.9, 1.15) });
      if (id !== G.localId) p.mmFire = now() - 1.2; // brief minimap blip
    }
    const me = G.players.get(G.localId);
    if (me && me.role === 'H' && msg.ids.includes(G.localId)) hudChat('', 'You whistled! Seekers heard that…', 0, true);
  } else if (msg.t === 'decoy') {
    const mesh = makePropMesh(msg.p, msg.v); mesh.position.set(msg.x, msg.y, msg.z); mesh.rotation.y = msg.yaw; R.scene.add(mesh);
    PH.decoys.push({ mesh, until: now() + 25, whistleAt: now() + 2.5, whistles: 2, x: msg.x, y: msg.y, z: msg.z });
    if (msg.id === G.localId) { hudChat('', 'Decoy placed! It will whistle in a few seconds to pull seekers away.', 0, true); playSfx('whoosh', { vol: 0.6, rate: 1.4 }); }
  } else if (msg.t === 'taunt') {
    const p = G.players.get(msg.id); if (!p) return;
    const pos = msg.id === G.localId ? G.me.pos : p.vis; if (!pos) return;
    playSfx(['taunt0', 'taunt1', 'taunt2'][clamp(msg.k | 0, 0, 2)], { pos: [pos.x, pos.y + 0.5, pos.z], vol: 1, range: 26, pitchVar: 1 });
    if (msg.id !== G.localId) p.mmFire = now();
  }
}
function phPhaseChanged(prev) {
  const blind = $('phBlind');
  if (PH.phase !== 'prep') blind.classList.add('hidden');
  if (PH.phase === 'post' || PH.phase === 'none') phClearLocalMesh();
}
function phLocalRoleChanged() {
  const me = G.players.get(G.localId); if (!me) return;
  if (me.role !== 'H') phClearLocalMesh();
  if (G.alive && me.role === 'S' && G.w) { const prof = myProfile(); vmEquip(curWeaponId(), prof.skin, prof.color); }
  HUD.lastAmmo = '';
}
function phClearAll() { PH.decoys.forEach(d => R.scene.remove(d.mesh)); PH.decoys.length = 0; PH.scanBoxes.forEach(b => R.scene.remove(b)); PH.scanBoxes.length = 0; PH.danger = 0; }
function phClearLocalMesh() { if (PH.mesh) { R.scene.remove(PH.mesh); PH.mesh = null; PH.meshKey = ''; } if (PH.outline) PH.outline.visible = false; }
function phLocalSpawn() {
  PH.locked = false; PH.tauntCd = 0; PH.camPitch = -0.25; PH.scanCd = 0;
  const me0 = G.players.get(G.localId); if (me0 && PH.phase === 'prep') me0.decoyLocal = false;
  const me = G.players.get(G.localId);
  if (me && me.role === 'H') { VM.root.visible = false; PH.pyaw = G.me.yaw; }
}
// mesh for a remote hider
function ensurePropMesh(p) {
  const key = (p.prop | 0) + ':' + (p.pv | 0);
  if (!p.propMesh || p.propKey !== key) {
    if (p.propMesh) R.scene.remove(p.propMesh);
    p.propMesh = makePropMesh(p.prop | 0, p.pv | 0); p.propKey = key;
    R.scene.add(p.propMesh);
  }
  return p.propMesh;
}
function phDisposeRemote(p) { if (p.propMesh) { R.scene.remove(p.propMesh); p.propMesh = null; } }

// destroyed prop: splinters + the kid inside pops out
function phPropDeath(pos, p, dir) {
  const P = PROPS[p.prop | 0], col = P.vars[(p.pv | 0) % P.vars.length];
  const c = new V3(pos.x, pos.y + P.dim[1] * 0.5, pos.z);
  for (let i = 0; i < 40; i++) spawnP(c.x, c.y, c.z, rand(-6, 6), rand(2, 9), rand(-6, 6), rand(0.8, 1.8), rand(0.06, 0.16), Math.random() < 0.6 ? col : dk(col), 18, 0.4, 0);
  playSfx('impact_concrete2', { pos: [c.x, c.y, c.z], vol: 0.9, rate: 0.7, range: 20 });
  playSfx('explosion', { pos: [c.x, c.y, c.z], vol: 0.35, rate: 1.6, range: 18 });
  const ch = new Character({ color: p.color, skin: p.skin, hat: p.hat, name: '', isLocal: true });
  ch.animate({ x: pos.x, y: pos.y, z: pos.z, yaw: rand(0, TAU), pitch: 0, crouch: 0, slide: false, speed: 0, ground: true }, 1);
  killCharacter(ch, Math.random() < 0.5 ? 'gib' : 'headpop', 'torso', dir, 1.2);
  Fx.confetti(c, 30);
}

// ---------------- local hider controls (called every frame instead of the FPS update) ----------------
function phHiderUpdate(dt, active) {
  const m = G.me, K = G.keys, c = R.camera, me = G.players.get(G.localId);
  const P = propOf(me), maxDim = Math.max(P.dim[0], P.dim[1], P.dim[2]);
  // look
  if (!G.paused && !G.chatOpen) {
    const sk = 0.0022 * SETTINGS.sens;
    m.yaw -= G.mdx * sk;
    PH.camPitch = clamp(PH.camPitch - G.mdy * sk * (SETTINGS.invertY ? -1 : 1), -1.2, 0.9);
  }
  const k = code => active && !!K[code];
  const inp = { fwd: (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), right: (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), jump: k('Space') && !G.prevJump, jumpHeld: k('Space'), sprint: k('ShiftLeft') || k('ShiftRight'), crouchHeld: false, crouchPressed: false, speedMul: (maxDim < 0.5 ? 1.12 : maxDim > 1.5 ? 0.88 : 1) * admSpeed(), ads: false };
  G.prevJump = k('Space');
  if (G.alive) {
    admMove(m, inp, dt);
    for (const e of m.events) if (e === 'step') playSfx('footstep' + randi(1, 4), { vol: 0.16 });
  }
  if (!PH.locked) PH.pyaw = m.yaw;
  // local prop mesh
  const key = (me.prop | 0) + ':' + (me.pv | 0);
  if (G.alive && PH.meshKey !== key) { phClearLocalMesh(); PH.mesh = makePropMesh(me.prop | 0, me.pv | 0); PH.meshKey = key; R.scene.add(PH.mesh); }
  if (PH.mesh) { PH.mesh.visible = G.alive; PH.mesh.position.copy(m.pos); PH.mesh.rotation.y = PH.pyaw; }
  // third-person camera with wall collision
  if (G.alive) {
    const pivot = new V3(m.pos.x, m.pos.y + Math.max(0.6, P.dim[1] * 0.8) + 0.35, m.pos.z);
    const want = 2.0 + maxDim * 1.3;
    const cp = Math.cos(PH.camPitch), dir = new V3(Math.sin(m.yaw) * cp, -Math.sin(PH.camPitch), Math.cos(m.yaw) * cp);
    const hit = rayWorld(pivot.x, pivot.y, pivot.z, dir.x, dir.y, dir.z, want);
    const dist = hit ? Math.max(0.4, hit.t - 0.25) : want;
    PH.camDist = dist < PH.camDist ? dist : damp(PH.camDist, dist, 6, dt);
    c.position.copy(pivot).addScaledVector(dir, PH.camDist);
    c.lookAt(pivot);
    const vf = vfovFromH(SETTINGS.fov, innerWidth / innerHeight);
    if (Math.abs(c.fov - vf) > 0.05) { c.fov = vf; c.updateProjectionMatrix(); }
    // aim at a real prop to copy it
    const fwd = new V3(0, 0, -1).applyQuaternion(c.quaternion);
    const ap = propUnderAim(c.position.x, c.position.y, c.position.z, fwd.x, fwd.y, fwd.z, PH.camDist + 5);
    PH.aimProp = ap && Math.hypot(ap.x - m.pos.x, ap.z - m.pos.z) < 6 ? ap : null;
    phOutline(PH.aimProp);
  }
  PH.tauntCd = Math.max(0, PH.tauntCd - dt);
  // HUD
  VM.root.visible = false;
  hudCrosshair(0, !G.alive, true);
  $('scope').style.display = 'none';
  const prompt = $('phPrompt');
  if (G.alive) {
    prompt.classList.remove('hidden');
    prompt._x = `<b>${P.name}</b>${PH.locked ? ' · <span style="color:#ffd23f">ROTATION LOCKED</span>' : ''}<br>` +
      (PH.aimProp && PH.aimProp.type !== me.prop ? `<kbd>E</kbd> become <b>${PROPS[PH.aimProp.type].name}</b> · ` : '') +
      `<kbd>R</kbd> ${PH.locked ? 'unlock' : 'lock'} rotation · <kbd>F</kbd> taunt${PH.tauntCd > 0 ? ` (${Math.ceil(PH.tauntCd)})` : ' +10'} · <kbd>Q</kbd> ${me.decoyLocal ? '<s>decoy</s>' : 'decoy'}${PH.phase === 'prep' ? ' · <kbd>wheel</kbd> cycle props' : ''}`;
    setHTML(prompt, prompt._x);
  } else prompt.classList.add('hidden');
}
function phOutline(p) {
  if (!PH.outline) {
    PH.outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffd23f, depthTest: false, transparent: true, opacity: 0.9 }));
    PH.outline.renderOrder = 9; R.scene.add(PH.outline);
  }
  const me = G.players.get(G.localId);
  if (!p || (me && p.type === me.prop && p.v === me.pv)) { PH.outline.visible = false; return; }
  const [w, h, d] = propFootprint(p.type, p.yaw);
  PH.outline.visible = true;
  PH.outline.position.set(p.x, p.y + h / 2, p.z);
  PH.outline.scale.set(w + 0.08, h + 0.08, d + 0.08);
}
// hider key handling (from the global keydown handler)
function phHiderKey(code) {
  const me0 = G.players.get(G.localId);
  if (me0 && me0.role === 'S' && G.alive && code === 'KeyQ') { phScan(); return true; }
  const me = me0; if (!me || me.role !== 'H' || !G.alive) return false;
  if (code === 'KeyQ') { if (!me.decoyLocal && PH.phase !== 'post') { me.decoyLocal = true; netToHost({ t: 'decoy' }); } else toast('Only one decoy per round'); return true; }
  if (code === 'KeyE' && PH.aimProp) { netToHost({ t: 'disguise', p: PH.aimProp.type, v: PH.aimProp.v }); PH.pyaw = PH.aimProp.yaw; PH.locked = true; playSfx('whoosh', { vol: 0.5, rate: 1.3 }); Fx.confetti(new V3(G.me.pos.x, G.me.pos.y + 0.5, G.me.pos.z), 14); return true; }
  if (code === 'KeyR') { PH.locked = !PH.locked; uiClick(); return true; }
  if (code === 'KeyF' && PH.tauntCd <= 0) { PH.tauntCd = 7; netToHost({ t: 'taunt', k: randi(0, 2) }); return true; }
  return ['Digit1', 'Digit2', 'Digit3', 'KeyQ', 'KeyV'].includes(code);
}
function phHiderWheel(dir) {
  const me = G.players.get(G.localId); if (!me || me.role !== 'H' || !G.alive || PH.phase !== 'prep') return false;
  // only cycle through props that actually exist on this map
  const types = [...new Set(World.propInst.map(q => q.type))].sort((a, b) => a - b); if (!types.length) return false;
  const i = types.indexOf(me.prop | 0), n = types[((i < 0 ? 0 : i + dir) % types.length + types.length) % types.length];
  netToHost({ t: 'disguise', p: n, v: 0 });
  return true;
}

// ---------------- HUD pieces for Prop Hunt ----------------
function phHud() {
  const bar = $('phBar'), me = G.players.get(G.localId);
  const tt = now(); if (isPH()) phClientTick(clamp(tt - (PH._lt || tt), 0, 0.1)); PH._lt = tt;
  if (!isPH()) { $('phDanger').style.opacity = 0; $('phAlert').classList.add('hidden'); }
  const hider = isPH() && me && me.role === 'H';
  $('ammo').style.display = hider || !G.alive ? 'none' : '';
  if (!G.alive) hudCrosshair(0, true, false); $('streaks').style.display = isPH() || isDF() ? 'none' : '';
  if (!isPH()) { bar.classList.add('hidden'); $('phPrompt').classList.add('hidden'); $('phBlind').classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  const ps = [...G.players.values()];
  const nh = ps.filter(p => p.role === 'H' && p.alive).length, ns = ps.filter(p => p.role === 'S').length;
  const label = { wait: 'GET READY', prep: 'HIDING', hunt: 'HUNT', post: 'ROUND OVER', none: '' }[PH.phase] || '';
  const role = me && me.role === 'H' ? '<span class="phRole h">HIDER</span>' : '<span class="phRole s">SEEKER</span>';
  setHTML(bar, `${role}<span>ROUND ${PH.round}/${PH.rounds} · ${label}</span><span class="phCnt"><b style="color:#2ec4b6">${nh}</b> HIDING · <b style="color:#ff5a4e">${ns}</b> SEEKING</span>`);
  // seekers are blindfolded during prep
  const blind = $('phBlind');
  if (PH.phase === 'prep' && me && me.role === 'S' && G.mode === 'play' && !admFlag('noblind')) {
    blind.classList.remove('hidden');
    setHTML(blind, `<div class="bt">HIDERS ARE HIDING</div><div class="bn">${Math.max(0, Math.ceil(phTime()))}</div><div class="bs">You are a <b>SEEKER</b>. Some of the props in this school are your classmates.<br>Shoot the fakes — every shot at something real costs you HP.</div>`);
  } else blind.classList.add('hidden');
  if (!(me && G.alive && (me.role === 'H' || me.role === 'S'))) $('phPrompt').classList.add('hidden');
}
function phClientTick(dt) {
  const t = now(), me = G.players.get(G.localId);
  // decoys whistle twice, then vanish in a puff of confetti
  for (let i = PH.decoys.length - 1; i >= 0; i--) {
    const d = PH.decoys[i];
    if (t >= d.whistleAt && d.whistles > 0) { d.whistles--; d.whistleAt = t + 9; playSfx('whistle', { pos: [d.x, d.y + 0.5, d.z], vol: 0.85, range: 22, rate: rand(0.9, 1.15) }); }
    if (t >= d.until) { Fx.confetti(new V3(d.x, d.y + 0.4, d.z), 20); R.scene.remove(d.mesh); PH.decoys.splice(i, 1); }
  }
  // final ten seconds tick
  if (PH.phase === 'hunt' || PH.phase === 'prep') {
    const s = Math.ceil(phTime());
    if (s <= 10 && s >= 1 && s !== PH.lastTick) { PH.lastTick = s; playSfx('hitmarker', { vol: 0.6, rate: s <= 3 ? 0.75 : 0.55, pitchVar: 0 }); if (s <= 3) G.cam.shake = Math.max(G.cam.shake, 0.15); }
  }
  // hider danger: a seeker is close
  let danger = 0, watching = false, nd = 99;
  if (me && me.role === 'H' && G.alive && PH.phase === 'hunt') {
    for (const q of G.players.values()) {
      if (q.role !== 'S' || !q.alive || !q.vis || q.id === G.localId) continue;
      const dx = G.me.pos.x - q.vis.x, dz = G.me.pos.z - q.vis.z, d = Math.hypot(dx, dz);
      if (d < nd) nd = d;
      if (d < 14) {
        const fx = -Math.sin(q.vis.yaw), fz = -Math.cos(q.vis.yaw);
        if ((fx * dx + fz * dz) / Math.max(0.1, d) > 0.93 && lineOfSight(q.vis.x, q.vis.y + 1.6, q.vis.z, G.me.pos.x, G.me.pos.y + 0.5, G.me.pos.z)) watching = true;
      }
    }
    danger = clamp(1 - nd / 12, 0, 1);
  }
  PH.danger = damp(PH.danger, danger, 4, dt);
  const dg = $('phDanger'), al = $('phAlert');
  if (PH.danger > 0.02) {
    PH.heartT -= dt;
    const period = lerp(1.1, 0.42, PH.danger);
    if (PH.heartT <= 0) { PH.heartT = period; playAny(['heartbeat', 'heart'], { vol: 0.25 + PH.danger * 0.75, pitchVar: 0 }); dg.style.transition = 'none'; dg.style.opacity = (0.25 + PH.danger * 0.6).toFixed(2); requestAnimationFrame(() => { dg.style.transition = 'opacity .5s'; dg.style.opacity = (PH.danger * 0.18).toFixed(2); }); }
    al.classList.remove('hidden');
    al.textContent = nd < 4 ? "DON'T. MOVE." : watching ? 'A SEEKER IS LOOKING YOUR WAY' : `SEEKER NEARBY · ${Math.round(nd)} m`;
    al.className = nd < 4 || watching ? 'hot' : '';
  } else { dg.style.opacity = 0; al.classList.add('hidden'); PH.heartT = 0; }
  // seeker sonar scan
  PH.scanCd = Math.max(0, PH.scanCd - dt);
  const showScan = t < PH.scanUntil;
  for (const b of PH.scanBoxes) { b.visible = showScan; if (showScan) b.material.opacity = clamp((PH.scanUntil - t) / 0.6, 0, 1); }
  if (me && me.role === 'S' && G.alive && isPH()) {
    const pr = $('phPrompt'); pr.classList.remove('hidden');
    setHTML(pr, PH.phase === 'hunt' ? `<kbd>Q</kbd> SONAR ${PH.scanCd > 0 ? `<span style="color:#8b91a0">${Math.ceil(PH.scanCd)}s</span>` : '<span style="color:#7bd148">READY</span>'} · wrong shots cost HP` : 'Wait for the bell…');
  }
}
function phScan() {
  if (PH.phase !== 'hunt' || PH.scanCd > 0) return;
  PH.scanCd = 30; PH.scanUntil = now() + 1.6;
  playSfx('sonar', { vol: 0.9, pitchVar: 0 });
  const c = G.me.pos;
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; spawnP(c.x, c.y + 0.3, c.z, Math.cos(a) * 9, 0.2, Math.sin(a) * 9, 0.9, 0.08, 0x2ec4b6, 0, 0.6, 2); }
  for (const b of PH.scanBoxes) R.scene.remove(b);
  PH.scanBoxes.length = 0;
  let found = 0;
  for (const q of G.players.values()) {
    if (q.role !== 'H' || !q.alive || !q.vis) continue;
    if (Math.hypot(q.vis.x - c.x, q.vis.z - c.z) > 9) continue;
    const d = PROPS[q.prop | 0].dim;
    const b = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(d[0] + 0.15, d[1] + 0.15, d[2] + 0.15)), new THREE.LineBasicMaterial({ color: 0x2ec4b6, depthTest: false, transparent: true }));
    b.position.set(q.vis.x, q.vis.y + d[1] / 2, q.vis.z); b.rotation.y = q.vis.pyaw || 0; b.renderOrder = 10;
    R.scene.add(b); PH.scanBoxes.push(b); found++;
  }
  hudChat('', found ? `Sonar: ${found} hider${found > 1 ? 's' : ''} within 9 m!` : 'Sonar: nothing within 9 m.', 0, true);
}
// team-only name tags in Prop Hunt
function phTagVisible(p) { const me = G.players.get(G.localId); if (isDF()) return !!(me && me.team === p.team); return !isPH() || (me && me.role === p.role); }

// ============================================================
//  BOTS
// ============================================================
const _hiderSpotsTaken = new Set();
function clearHiderSpots() { _hiderSpotsTaken.clear(); }
function phPickHideSpot(m) {
  const tries = World.propInst.filter(p => !_hiderSpotsTaken.has(p) && Math.hypot(p.x, p.z + 31) > 10);
  for (let k = 0; k < 30; k++) {
    const ref = pick(tries); if (!ref) break;
    const [w, , d] = propFootprint(ref.type, ref.yaw);
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => Math.random() - 0.5)) {
      const gap = (ox ? w : d) / 2 + 0.55;
      const x = ref.x + ox * gap, z = ref.z + oz * gap;
      const fl = floorHeight(x, z, 0.3, ref.y + 0.4);
      if (Math.abs(fl - ref.y) > 0.3) continue;
      if (!spaceFree(x, ref.y, z, 0.4, 1.0)) continue;
      _hiderSpotsTaken.add(ref);
      return { x, y: ref.y, z, ref };
    }
  }
  const h = pick(World.hotspots); return { x: h[0], y: h[1], z: h[2], ref: null };
}
function phBotUpdate(b, dt) {
  const p = b.p, m = b.m, D = b.diff();
  const inp = { fwd: 0, right: 0, jump: false, jumpHeld: false, sprint: false, crouchHeld: false, crouchPressed: false, speedMul: 1, ads: false };
  b.ph = b.ph || { spot: null, hidden: false, flees: 0, lastHp: p.hp, scanT: 0, det: null, detT: 0, shootPropT: rand(6, 14), tauntT: rand(25, 60) };
  const S = b.ph;
  let wantYaw = b.aimYaw, wantPitch = 0;
  if (p.role === 'H') {
    if (!S.spot) { S.spot = phPickHideSpot(m); S.hidden = false; b.path = null; }
    if (p.hp < S.lastHp - 1 && S.hidden && S.flees < 2 && Math.random() < 0.6) { S.flees++; S.spot = phPickHideSpot(m); S.hidden = false; b.path = null; S.panic = 3; }
    S.lastHp = p.hp;
    if (!S.hidden) {
      const dx = S.spot.x - m.pos.x, dz = S.spot.z - m.pos.z, dd = Math.hypot(dx, dz);
      if (dd < 0.35 && Math.abs(S.spot.y - m.pos.y) < 0.6) {
        S.hidden = true;
        if (S.spot.ref) { p.prop = S.spot.ref.type; p.pv = S.spot.ref.v; b.pyaw = S.spot.ref.yaw; p.hp = Math.min(p.hp, PROPS[p.prop].hp); PH.dirty = true; }
      } else {
        wantYaw = botFollow(b, S.spot, inp, dd);
        inp.sprint = PH.phase === 'prep' || (S.panic || 0) > 0;
      }
      if (!S.hidden) b.pyaw = m.yaw;
    } else {
      S.tauntT -= dt;
      if (S.tauntT <= 0) { S.tauntT = rand(30, 70); const near = [...G.players.values()].some(q => q.role === 'S' && q.alive && hostState(q) && Math.hypot(hostState(q).x - m.pos.x, hostState(q).z - m.pos.z) < 14); if (!near && PH.phase === 'hunt') phHostMsg({ t: 'taunt', k: randi(0, 2) }, p); }
    }
    S.panic = Math.max(0, (S.panic || 0) - dt);
  } else {
    // seeker
    if (PH.phase === 'prep') { m.step(dt, inp); return; }
    const eye = m.pos.y + m.eye;
    S.scanT -= dt;
    if (S.scanT <= 0) {
      S.scanT = 0.3;
      for (const q of G.players.values()) {
        if (q.role !== 'H' || !q.alive) continue;
        const s = hostState(q); if (!s) continue;
        const ph = PROPS[q.prop | 0].dim[1];
        const d = Math.hypot(s.x - m.pos.x, s.z - m.pos.z); if (d > 18) continue;
        if (!lineOfSight(m.pos.x, eye, m.pos.z, s.x, s.y + ph * 0.5, s.z)) continue;
        const moving = (s.speed || 0) > 0.6;
        const chance = (moving ? 0.6 : 0.05 * (1 + G.match.botDiff)) * (1 - d / 18);
        if (Math.random() < chance) { S.det = q.id; S.detT = 4; }
      }
    }
    S.detT -= dt;
    const tgt = S.det && S.detT > 0 && G.players.get(S.det);
    const W = WEAPONS[b.weapon];
    if (tgt && tgt.alive && tgt.role === 'H') {
      const s = hostState(tgt), ph = PROPS[tgt.prop | 0].dim[1];
      const dx = s.x - m.pos.x, dz = s.z - m.pos.z, dist = Math.hypot(dx, dz);
      wantYaw = Math.atan2(-dx, -dz) + rand(-1, 1) * D.err * 0.5;
      wantPitch = Math.atan2(s.y + ph * 0.5 - eye, dist);
      const rel = angDiff(b.aimYaw, Math.atan2(-dx, -dz));
      const mv = dist > 7 ? 1 : dist < 3 ? -1 : 0;
      inp.fwd = Math.cos(rel) * mv; inp.right = -Math.sin(rel) * mv;
      if (lineOfSight(m.pos.x, eye, m.pos.z, s.x, s.y + ph * 0.5, s.z)) S.detT = Math.max(S.detT, 1.5);
      if (b.reloadT > 0) { b.reloadT -= dt; if (b.reloadT <= 0) b.ammo = W.mag; }
      else if (Math.abs(angDiff(b.aimYaw, wantYaw)) < 0.15 && G.hostT >= b.nextFire) {
        hostBotFire(p, b, W, D); b.ammo--;
        b.nextFire = G.hostT + 60 / W.rpm * (W.auto ? rand(1, 1.6) : rand(1.2, 2));
        if (b.ammo <= 0) b.reloadT = W.reload * (W.ammoKind === 'shell' ? W.mag * 0.6 : 1);
      }
      b.path = null;
    } else {
      // roam, occasionally shoot a suspicious-looking real prop (and pay for it)
      S.shootPropT -= dt;
      if (S.shootPropT <= 0) {
        S.shootPropT = rand(8, 16);
        const near = World.propInst.filter(q => Math.hypot(q.x - m.pos.x, q.z - m.pos.z) < 9 && lineOfSight(m.pos.x, eye, m.pos.z, q.x, q.y + 0.4, q.z));
        const q = pick(near);
        if (q) { b.aimYaw = Math.atan2(-(q.x - m.pos.x), -(q.z - m.pos.z)); b.aimPitch = Math.atan2(q.y + 0.4 - eye, Math.hypot(q.x - m.pos.x, q.z - m.pos.z)); m.yaw = b.aimYaw; m.pitch = b.aimPitch; hostBotFire(p, b, W, D); }
      }
      if (!b.path || b.pi >= b.path.length) {
        b.repathT -= dt;
        if (b.repathT <= 0) {
          b.repathT = 0.5;
          const goal = b.heard && G.hostT - b.heard.t < 6 ? b.heard : (() => { const h = pick(World.hotspots); return { x: h[0], y: h[1], z: h[2] }; })();
          b.heard = null;
          b.path = navPath(navNearest(m.pos.x, m.pos.y, m.pos.z), navNearest(goal.x, goal.y, goal.z)); b.pi = 1;
        }
      }
      if (b.path && b.pi < b.path.length) {
        const n = b.path[b.pi];
        wantYaw = botFollow(b, n, inp, Math.hypot(n.x - m.pos.x, n.z - m.pos.z));
        if (Math.hypot(n.x - m.pos.x, n.z - m.pos.z) < 0.6) b.pi++;
        inp.sprint = false; inp.fwd *= 0.75;
      }
    }
  }
  const ty = D.turn * dt;
  b.aimYaw += clamp(angDiff(b.aimYaw, wantYaw), -ty, ty);
  b.aimPitch += clamp(wantPitch - b.aimPitch, -ty, ty);
  m.yaw = b.aimYaw; m.pitch = b.aimPitch;
  m.step(dt, inp);
}
// steer a bot toward a point via the nav grid; returns desired yaw and fills inp
function botFollow(b, goal, inp, dist) {
  const m = b.m;
  let tx = goal.x, tz = goal.z;
  if (dist > 1.5) {
    if (!b.path || b.pi >= b.path.length || b.pathGoal !== goal) {
      b.repathT = (b.repathT || 0) - 0.016;
      if (b.repathT <= 0 || b.pathGoal !== goal) { b.repathT = 0.8; b.pathGoal = goal; b.path = navPath(navNearest(m.pos.x, m.pos.y, m.pos.z), navNearest(goal.x, goal.y, goal.z)); b.pi = 1; }
    }
    if (b.path && b.pi < b.path.length) {
      const n = b.path[b.pi]; tx = n.x; tz = n.z;
      if (Math.hypot(n.x - m.pos.x, n.z - m.pos.z) < 0.6) b.pi++;
      if (n.y - m.pos.y > 0.55) { inp.jump = m.ground; inp.jumpHeld = true; }
    }
  }
  const dx = tx - m.pos.x, dz = tz - m.pos.z;
  const yaw = Math.atan2(-dx, -dz), rel = angDiff(b.aimYaw, yaw);
  const sp = dist < 1.2 ? clamp(dist, 0.25, 1) : 1;
  inp.fwd = Math.cos(rel) * sp; inp.right = -Math.sin(rel) * sp;
  return yaw;
}
