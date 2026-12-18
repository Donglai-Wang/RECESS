// ============================================================
//  RECESS — game.js : match state, host authority, client sync, local player
// ============================================================
const G = {
  mode: 'boot', localId: null, players: new Map(), me: new Mover(),
  match: { scoreLimit: 30, timeLimit: 600, timeLeft: 600, state: 'live', botTarget: 6, botDiff: 1, endT: 0, mode: 'ffa' },
  hostT: 0, paused: true, chatOpen: false, sbHeld: false,
  keys: {}, mouse: { dx: 0, dy: 0, l: false, r: false, wheel: 0 }, mdx: 0, mdy: 0,
  timers: new Timers(), nextPid: 1, nextBot: 1,
  sendAcc: 0, snapAcc: 0, rosterDirty: false, pingAcc: 0,
  cam: { eyeY: 1.62, roll: 0, kickP: 0, kickY: 0, shake: 0, fov: 90, land: new Spring(140, 12), deathT: 0, flinch: new Spring(200, 14) },
  w: null, alive: false, hp: 100, deadInfo: null, radarUntil: 0, adrUntil: 0, lastKilledBy: null, killCount: 0,
  dblTapT: 0, autoSprint: false,
};
const FLAG = { ground: 1, crouch: 2, slide: 4, ads: 8, reload: 16, sprint: 32 };

function makePlayer(o) {
  return {
    id: o.id, name: cleanName(o.name), color: cleanCol(o.color, 0xff5a4e), hat: clamp(o.hat | 0, 0, HATS.length - 1), skin: cleanCol(o.skin, SKINS[0]), isBot: !!o.isBot, camo: cleanCamo(o.camo), lv: clamp(o.lv | 0, 1, 99),
    kills: o.kills | 0, deaths: o.deaths | 0, streak: o.streak | 0, alive: !!o.alive, hp: 100, ping: null,
    char: null, buf: [], vis: null, lastFire: -9, w: 'ar', tagT: 0, stepAcc: 0, prevVis: null,
    st: null, lastDmgT: -9, lastAttacker: null, respawnAt: null, killTimes: [], brain: null,
    role: o.role || 'S', prop: o.prop | 0, pv: o.pv | 0, score: o.score | 0, finds: o.finds | 0, adm: null, ext: 0, knife: knifeSkinId(o.knife), kskin: kskinId(o.kskin),
    team: o.team || null, squad: o.squad | 0, money: o.money | 0, assists: o.assists | 0, mvps: o.mvps | 0, plants: o.plants | 0, defuses: o.defuses | 0,
  };
}
function cleanCamo(c) { const o = {}; if (c && typeof c === 'object') for (const k of WEAPON_IDX) if (typeof c[k] === 'string' && CAMOS.some(x => x.id === c[k])) o[k] = c[k]; return o; }
function rosterOf(p) { return { id: p.id, name: p.name, color: p.color, hat: p.hat, skin: p.skin, isBot: p.isBot, camo: p.camo, lv: p.lv, kills: p.kills, deaths: p.deaths, streak: p.streak, alive: p.alive, role: p.role, prop: p.prop, pv: p.pv, score: p.score, finds: p.finds, knife: p.knife, kskin: p.kskin, gg: p.ggLvl | 0, ...dfRosterExtra(p) }; }
function myProfile() {
  if (SETTINGS.skin === undefined || SETTINGS.skin < 0) { SETTINGS.skin = randi(0, SKINS.length - 1); saveSettings(); }
  return { name: cleanName(SETTINGS.name), color: JERSEYS[SETTINGS.color] ?? JERSEYS[0], hat: hatUnlocked(SETTINGS.hat | 0) ? SETTINGS.hat | 0 : 0, skin: SKINS[SETTINGS.skin] ?? SKINS[0], camo: PROFILE.camo, lv: levelInfo().lv, knife: knifeSkinId(SETTINGS.knife), kskin: myKskin() };
}

// ============================================================
//  HOST
// ============================================================
// show the loading card, build the world in slices, warm up the GPU, then start
async function hostStart(opts) {
  if (G.loading) return;
  G.loading = true;
  const mode = opts.mode || 'ffa', map = opts.map || (mode === 'df' ? 'portables' : 'school');
  try {
    await loadShow(mode, map);
    setWorld(map, mode); loadProg(0.3); await yieldFrame();
    if (opts.bots > 0 || mode === 'ph' || mode === 'df') await buildNavAsync(p => loadProg(0.3 + 0.5 * p));
    loadProg(0.85);
    await warmupWorld(); loadProg(1);
  } catch (e) { console.error(e); }
  G.loading = false;
  hostStartNow(opts);
  loadHide();
}
function hostStartNow(opts) {
  G.players.clear(); G.nextPid = 1; G.nextBot = 1; G.hostT = 0; G.lastKillT = -9; G.match.firstBlood = false; G.radarUntil = 0; G.adrUntil = 0;
  G.localId = 'h';
  Object.assign(G.match, { scoreLimit: opts.score, timeLimit: opts.time * 60, timeLeft: opts.time * 60, state: 'live', botTarget: opts.bots, botDiff: opts.diff, mode: opts.mode || 'ffa', map: opts.map || (opts.mode === 'df' ? 'portables' : 'school') });
  PH.phase = 'none';
  setWorld(G.match.map, G.match.mode);
  Net.onHost = hostHandle; Net.onClient = clientHandle; Net.onJoin = hostOnJoin; Net.onLeave = hostOnLeave;
  const me = makePlayer(Object.assign({ id: 'h' }, myProfile()));
  G.players.set('h', me);
  if (opts.bots > 0) buildNav();
  if (isPH()) { buildNav(); phInit(opts); }
  if (isDF()) { buildNav(); dfInit(opts); }
  hostBalanceBots();
  enterGame();
  if (!isPH() && !isDF()) { hostSpawn(me); me.spawnT = G.hostT + Intro.dur; }
  if (isDF()) DF.t = Intro.dur * 0.62;
  playSfx('bell', { vol: 0.5, pitchVar: 0 });
  G.rosterDirty = true;
}
function hostOnJoin(link, msg) {
  if (msg.proto !== NET_PROTO) { link.send({ t: 'reject', why: 'Version mismatch — the host is running a different game file. Everyone needs the same RECESS.html.' }); setTimeout(() => link.close(), 500); return; }
  const humans = [...G.players.values()].filter(p => !p.isBot).length;
  if (humans >= 12) { link.send({ t: 'reject', why: 'Room is full (12 players).' }); setTimeout(() => link.close(), 500); return; }
  const pid = 'p' + (G.nextPid++);
  link.pid = pid; Net.links.set(pid, link);
  const p = makePlayer({ id: pid, name: msg.name, color: msg.color, hat: msg.hat, skin: msg.skin, camo: msg.camo, lv: msg.lv, knife: msg.knife, kskin: msg.kskin });
  // de-duplicate names
  let base = p.name, n = 2; while ([...G.players.values()].some(q => q.name === p.name)) p.name = base.slice(0, 13) + ' ' + (n++);
  G.players.set(pid, p);
  hostBalanceBots();
  if (isPH()) phAssignLate(p);
  if (isDF()) { dfAssign(p); G.timers.after(0.8, () => { if (G.players.get(pid)) { dfSendInv(p); DF.dirty = true; } }); }
  if (isDF()) for (const d of DF.drops.values()) link.send({ t: 'drop', a: [d.id, d.w, r2(d.x), r2(d.y), r2(d.z)] });
  if (isDF() && DF.smokes.length) link.send({ t: 'smk', s: DF.smokes.map(s => [r2(s.x), r2(s.y), r2(s.z), r2(s.until - G.hostT)]) });
  link.send({ t: 'welcome', you: pid, ps: [...G.players.values()].map(rosterOf), m: matchInfo() });
  netBroadcast({ t: 'chat', sys: 1, text: `${p.name} joined the room` });
  hostBalanceBots();
  G.rosterDirty = true;
  G.timers.after(0.6, () => { if (G.players.get(pid)) { hostSpawn(p); if (!isDF() && !isPH()) p.spawnT = G.hostT + 4.5; } }); // they are still loading + watching the intro
}
function hostOnLeave(pid) {
  const p = G.players.get(pid); if (!p) return;
  if (isDF() && p.alive) dfOnDeath(p);
  G.players.delete(pid);
  netBroadcast({ t: 'leave', id: pid });
  netBroadcast({ t: 'chat', sys: 1, text: `${p.name} left` });
  hostBalanceBots();
  G.rosterDirty = true;
}
function matchInfo() { return { sl: G.match.scoreLimit, tl: Math.round(G.match.timeLeft), st: G.match.state, bd: G.match.botDiff, mo: G.match.mode, mp: G.match.map }; }

function hostBalanceBots() {
  const humans = [...G.players.values()].filter(p => !p.isBot).length;
  const bots = [...G.players.values()].filter(p => p.isBot);
  const want = Math.max(0, G.match.botTarget - humans);
  if (want > 0) buildNav();
  while (bots.length < want) {
    const used = new Set([...G.players.values()].map(p => p.name));
    let name = BOT_NAMES.find(n => !used.has(n)) || ('Bot ' + G.nextBot);
    const p = makePlayer({ id: 'b' + (G.nextBot++), name, color: pick(JERSEYS), hat: randi(0, HATS.length - 1), skin: pick(SKINS), isBot: true, knife: pick(KNIVES).id, kskin: Math.random() < 0.45 ? pick(KSKINS).id : 'none' });
    p.brain = new BotBrain(p);
    G.players.set(p.id, p); bots.push(p);
    if (isPH()) phAssignLate(p);
    if (isDF()) dfAssign(p);
    G.timers.after(rand(0.2, 1.2), () => { if (G.players.get(p.id)) hostSpawn(p); });
  }
  while (bots.length > want) {
    // Defusal: drop a bot from the bigger squad, preferring one that isn't carrying the bomb / alive
    if (isDF()) {
      const n = sq => [...G.players.values()].filter(q => q.squad === sq).length, big = n(1) >= n(2) ? 1 : 2;
      bots.sort((a, b) => ((a.squad === big ? 0 : 4) + (DF.bomb.c === a.id ? 2 : 0) + (a.alive ? 1 : 0)) - ((b.squad === big ? 0 : 4) + (DF.bomb.c === b.id ? 2 : 0) + (b.alive ? 1 : 0)));
      const b0 = bots[0]; bots[0] = bots[bots.length - 1]; bots[bots.length - 1] = b0;
    }
    const b = bots.pop();
    if (isDF() && b.alive) dfOnDeath(b);
    G.players.delete(b.id);
    netBroadcast({ t: 'leave', id: b.id });
  }
  G.rosterDirty = true;
}

// authoritative state of any player (host view)
function hostState(p) {
  if (p.id === G.localId) { const m = G.me; return { x: m.pos.x, y: m.pos.y, z: m.pos.z, yaw: m.yaw, pitch: m.pitch, crouch: m.crouching ? 1 : 0, slide: m.sliding, speed: m.hSpeed(), pyaw: PH.pyaw }; }
  if (p.brain) { const m = p.brain.m; return { x: m.pos.x, y: m.pos.y, z: m.pos.z, yaw: m.yaw, pitch: m.pitch, crouch: m.crouching ? 1 : 0, slide: m.sliding, speed: m.hSpeed(), pyaw: p.brain.pyaw ?? m.yaw }; }
  return p.st;
}

function hostPickSpawn(p) {
  const enemies = [...G.players.values()].filter(q => q !== p && q.alive).map(hostState).filter(Boolean);
  let best = null, bs = -1e9;
  for (const s of World.spawns) {
    let minD = 80, seen = false;
    for (const e of enemies) {
      const d = Math.hypot(e.x - s[0], e.y - s[1], e.z - s[2]);
      minD = Math.min(minD, d);
      if (d < 45 && !seen && lineOfSight(s[0], s[1] + 1.6, s[2], e.x, e.y + 1.5, e.z)) seen = true;
    }
    const score = minD - (seen ? 30 : 0) + rand(0, 10);
    if (score > bs) { bs = score; best = s; }
  }
  return best;
}
function hostSpawn(p) {
  if (G.match.state !== 'live') return;
  if (isPH() && PH.phase !== 'prep' && PH.phase !== 'hunt') return;
  if (isDF() && DF.phase !== 'freeze') return;
  const s = isPH() ? phSpawnPoint(p) : isDF() ? dfSpawnPoint(p) : hostPickSpawn(p);
  if (!s) return;
  p.alive = true; p.hp = hpMaxOf(p); p.respawnAt = null; p.lastDmgT = -9; p.spawnT = G.hostT;
  const x = s[0] + rand(-0.4, 0.4), z = s[2] + rand(-0.4, 0.4), yaw = s[3] + rand(-0.3, 0.3);
  if (p.brain) { p.brain.spawn(x, s[1], z, yaw); if (isGG()) ggBotWeapon(p); p.brain.ph = null; p.brain.pyaw = yaw; if (isPH() && p.role === 'S' && p.brain.weapon === 'sniper') p.brain.weapon = 'smg'; if (isDF()) dfBotLoadout(p); }
  else if (p.id !== G.localId) p.st = { x, y: s[1], z, yaw, pitch: 0, crouch: 0, slide: false, speed: 0 };
  netBroadcast({ t: 'spawn', id: p.id, x: r2(x), y: r2(s[1]), z: r2(z), yaw: r2(yaw) });
}

function hostHandle(msg, pid) {
  const p = G.players.get(pid); if (!p) return;
  switch (msg.t) {
    case 'st': {
      if (!p.alive || !Array.isArray(msg.s)) return;
      const s = msg.s;
      const prev = p.st;
      p.st = { x: +s[0] || 0, y: +s[1] || 0, z: +s[2] || 0, yaw: +s[3] || 0, pitch: +s[4] || 0, crouch: s[5] & FLAG.crouch ? 1 : 0, slide: !!(s[5] & FLAG.slide), fl: s[5] | 0, w: WEAPON_IDX[s[6]] || 'ar', speed: prev ? Math.hypot(s[0] - prev.x, s[2] - prev.z) * 30 : 0, pyaw: +s[7] || 0 };
      break;
    }
    case 'fire': {
      if (!p.alive) return;
      if (!hasOwn(WEAPONS, msg.w)) return;
      const W = WEAPONS[msg.w]; if (W.melee || W.nade) return;
      if (isPH() && (p.role !== 'S' || PH.phase !== 'hunt')) return;
      if (isDF() && (DF.phase === 'freeze' || DF.phase === 'half')) return;
      if (isDF() && p.inv && p.inv.p !== msg.w && p.inv.s !== msg.w) return;
      // rate limit (allows some jitter); rapid-fire admins are exempt
      if (!(p.adm && p.adm.rapid) && G.hostT < (p.nextFireOk || 0)) return;
      p.nextFireOk = G.hostT + 60 / W.rpm * 0.7;
      p.lastFire = G.hostT;
      // relay visuals to everyone else
      netBroadcast({ t: 'fx', id: pid, w: msg.w, e: Array.isArray(msg.e) ? msg.e.slice(0, 12) : [] }, pid);
      // bots hear gunfire
      const s = hostState(p);
      if (s) for (const q of G.players.values()) if (q.brain && q.alive && Math.hypot(q.brain.m.pos.x - s.x, q.brain.m.pos.z - s.z) < 45) q.brain.hear(s.x, s.y, s.z);
      if (Array.isArray(msg.h)) {
        const cap = (p.adm && p.adm.dmg) ? 99999 : W.dmg * Math.max(W.head || 1, 1) * (W.pellets || 1) * 1.05 + 1;
        let hitH = false;
        for (const h of msg.h.slice(0, 12)) {
          const v = G.players.get(h.v); if (!v) continue;
          if (isPH() && v.role === 'H') hitH = true;
          hostApplyDamage(v, p, clamp(+h.d || 0, 0, cap), BODY_PARTS.includes(h.p) ? h.p : 'torso', msg.w, clamp(+h.r || 0, 0, 500), null);
        }
        if (isPH() && !hitH) phPenalty(p, msg.w);
      }
      break;
    }
    case 'disguise': case 'taunt': case 'decoy': phHostMsg(msg, p); break;
    case 'spray': sprayHost(msg, p); break;
    case 'buy': case 'act': case 'pickup': case 'dropw': case 'nade': if (isDF()) dfHostMsg(msg, p); break;
    case 'adm': admHostMsg(msg, p); break;
    case 'map': mapHostMsg(msg, p); break;
    case 'melee': {
      if (!p.alive) return;
      if (isPH() && (p.role !== 'S' || PH.phase !== 'hunt')) return;
      if (!msg.v && G.hostT >= (p.nextMfxOk || 0)) { p.nextMfxOk = G.hostT + 0.25; netBroadcast({ t: 'mfx', id: pid, hv: msg.hv ? 1 : 0 }, pid); }
      if (msg.v) {
        const v = G.players.get(msg.v), a = hostState(p), b = v && hostState(v);
        if (v && a && b && Math.hypot(a.x - b.x, a.z - b.z) < WEAPONS.knife.heavyRange + 2 && Math.abs(a.y - b.y) < 2.5 && G.hostT >= (p.nextMeleeOk || 0)) {
          p.nextMeleeOk = G.hostT + 0.3;
          hostApplyDamage(v, p, clamp(+msg.d || 0, 0, 200), 'torso', 'knife', 1, null, msg.hv ? 'gib' : null);
        }
      }
      break;
    }
    case 'chat': {
      const text = String(msg.text || '').slice(0, 120).trim(); if (!text || G.hostT < (p.nextChatOk || 0)) return;
      p.nextChatOk = G.hostT + 0.6;
      netBroadcast({ t: 'chat', id: pid, text });
      break;
    }
    case 'ping': netSendTo(pid, { t: 'pong', c: msg.c }); if (msg.last != null) { p.ping = msg.last | 0; } break;
  }
}

const BODY_PARTS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
function gibType(w, part, dist, dmg) {
  part = typeof part === 'string' ? part : 'torso';
  if (w === 'knife') return dmg >= 100 ? 'gib' : 'normal';
  if (w === 'sniper') return part === 'head' ? 'headexplode' : 'gib';
  if (w === 'shotgun' && dist < 7) return 'gib';
  if (part === 'head') return 'headpop';
  if (part && part.startsWith('arm') || part && part.startsWith('leg')) return 'limb';
  if (dmg > 60) return 'gib';
  return Math.random() < 0.3 ? 'limb' : 'normal';
}
function hostApplyDamage(v, a, dmg, part, w, dist, origin, forceGib) {
  if (!v.alive || !(dmg > 0) || G.match.state !== 'live') return;
  if (v === a) return;
  if (v.adm && v.adm.god) return;
  if (isPH() && (v.role === a.role || PH.phase !== 'hunt')) return;
  if (isDF() && (v.team === a.team || DF.phase === 'freeze' || DF.phase === 'half')) return;
  if (isDF()) { dmg = dfArmorDamage(v, dmg, part, w); dfOnHit(v, a, dmg); }
  if (G.hostT - (v.spawnT || -9) < 1.3 && (v.lastFire || -9) < v.spawnT) return; // brief spawn protection
  v.hp -= dmg; v.lastDmgT = G.hostT; v.lastAttacker = a.id;
  const as = hostState(a), vs = hostState(v);
  const from = as ? [r2(as.x), r2(as.z)] : [0, 0];
  if (v.hp > 0) {
    netSendTo(v.id, { t: 'hurt', v: v.id, a: a.id, d: Math.round(dmg), hp: Math.round(v.hp), from, ar: v.inv ? Math.round(v.inv.armor) : 0 });
    if (a.id !== v.id && !a.isBot) netSendTo(a.id, { t: 'hitc', v: v.id, hp: Math.round(v.hp) });
    return;
  }
  // ---- kill ----
  v.hp = 0; v.alive = false; v.deaths++;
  const victimStreak = v.streak; v.streak = 0;
  a.kills++; a.streak++;
  const t = G.hostT;
  a.killTimes = a.killTimes.filter(k => t - k < 4.5); a.killTimes.push(t);
  const first = ![...G.players.values()].some(q => q !== a && q.kills > 0) && a.kills === 1 && !G.match.firstBlood;
  if (first) G.match.firstBlood = true;
  const revenge = a.lastKilledBy === v.id;
  a.lastKilledBy = null; v.lastKilledBy = a.id;
  let dir = [0, 0, 1];
  if (as && vs) { const dx = vs.x - as.x, dz = vs.z - as.z, L = Math.hypot(dx, dz) || 1; dir = [r2(dx / L), 0, r2(dz / L)]; }
  const wasHider = isPH() && v.role === 'H';
  const gib = wasHider ? 'prop' : (forceGib || gibType(w, part, dist, dmg));
  netBroadcast({
    t: 'kill', v: v.id, k: a.id, w, p: part, g: gib, dir, hs: part === 'head' ? 1 : 0, dist: Math.round(dist),
    ks: a.streak, mk: a.killTimes.length, fb: first ? 1 : 0, sd: victimStreak >= 5 ? 1 : 0, rv: revenge ? 1 : 0, khp: Math.round(Math.max(0, a.hp)),
  });
  v.respawnAt = G.hostT + 3.2;
  G.rosterDirty = true;
  if (isPH()) { if (wasHider) phOnHiderKilled(v, a); else v.respawnAt = G.hostT + 4; return; }
  if (isDF()) { v.respawnAt = null; dfOnKill(v, a, w); return; }
  if (isGG()) { ggOnKill(v, a, w); return; }
  if (a.kills >= G.match.scoreLimit) hostEndMatch();
}

function hostBotFire(p, brain, W, D) {
  const m = brain.m, eyeY = m.pos.y + m.eye;
  p.lastFire = G.hostT;
  const cy = Math.cos(m.pitch), dir0 = new V3(-Math.sin(m.yaw) * cy, Math.sin(m.pitch), -Math.cos(m.yaw) * cy);
  const right = new V3(Math.cos(m.yaw), 0, -Math.sin(m.yaw)), up = new V3().crossVectors(right, dir0);
  const spread = (W.scope ? 0.012 : (W.ads + W.hip) * 0.35) * D.spread;
  const ends = [], dmgBy = new Map();
  for (let k = 0; k < (W.pellets || 1); k++) {
    const a = rand(0, TAU), r = spread * Math.sqrt(Math.random()) * (W.pellets > 1 ? 2.2 : 1);
    const d = dir0.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const res = traceShot(m.pos.x, eyeY, m.pos.z, d.x, d.y, d.z, 200, p.id, true);
    ends.push(res.end);
    if (res.player) {
      const dd = W.dmg * falloff(W, res.t) * (res.part === 'head' ? W.head : res.part === 'torso' ? 1 : W.limb);
      const cur = dmgBy.get(res.player) || { d: 0, part: res.part, r: res.t };
      cur.d += dd; if (res.part === 'head') cur.part = 'head';
      dmgBy.set(res.player, cur);
    }
  }
  netBroadcast({ t: 'fx', id: p.id, w: brain.weapon, e: ends });
  for (const [v, h] of dmgBy) hostApplyDamage(v, p, h.d, h.part, brain.weapon, h.r, null);
  if (isPH() && p.role === 'S' && PH.phase === 'hunt' && ![...dmgBy.keys()].some(v => v.role === 'H')) phPenalty(p, brain.weapon);
}
function hostBotMelee(p, brain, tgt) {
  netBroadcast({ t: 'mfx', id: p.id, hv: 0 });
  G.timers.after(0.12, () => {
    if (!p.alive || !tgt.alive) return;
    const a = brain.m.pos, s = hostState(tgt); if (!s) return;
    if (Math.hypot(s.x - a.x, s.z - a.z) < 2.6) hostApplyDamage(tgt, p, isGG() ? 100 : 55, 'torso', 'knife', 1, null);
  });
}

// shot trace (shared): returns {t, end:[x,y,z,code], player, part}
// hostMode: use authoritative states; otherwise use what this client sees (interpolated)
function traceShot(ox, oy, oz, dx, dy, dz, maxT, shooterId, hostMode) {
  const wh = rayWorld(ox, oy, oz, dx, dy, dz, maxT);
  let best = wh ? wh.t : maxT, bp = null, bpart = null;
  const wmat = wh ? wh.mat : -1, wn = wh ? [wh.nx, wh.ny, wh.nz] : null;
  const shooter = G.players.get(shooterId), ph = isPH();
  for (const q of G.players.values()) {
    if (q.id === shooterId || !q.alive) continue;
    if (ph && shooter && q.role === shooter.role) continue;
    if (shooter && isDF() && q.team === shooter.team) continue;
    const s = hostMode ? hostState(q) : (q.id === G.localId ? hostState(q) : q.vis);
    if (!s) continue;
    const h = ph && q.role === 'H' ? rayProp(s, q.prop | 0, ox, oy, oz, dx, dy, dz, best) : rayCharacter(s, ox, oy, oz, dx, dy, dz, best, q.ext & 2);
    if (h) { best = h.t; bp = q; bpart = h.part; }
  }
  const ex = ox + dx * best, ey = oy + dy * best, ez = oz + dz * best;
  let code = bp ? 9 : (wh ? wmat : -1);
  const end = [r2(ex), r2(ey), r2(ez), code];
  if (!bp && wn) end.push(wn[0], wn[1], wn[2]);
  return { t: best, end, player: bp, part: bpart };
}

function hostTick(dt) {
  G.hostT += dt;
  const M = G.match;
  if (M.state === 'live' && isPH()) phTick(dt);
  else if (M.state === 'live' && isDF()) dfTick(dt);
  else if (M.state === 'live') {
    M.timeLeft = Math.max(0, M.timeLeft - dt);
    if (M.timeLeft <= 0) hostEndMatch();
  } else if (M.state === 'ended' && G.hostT >= M.endT) hostResetMatch();
  for (const [pid, l] of Net.links) if (l.lastMsg && performance.now() - l.lastMsg > 20000) { l.close(); Net.links.delete(pid); hostOnLeave(pid); }
  for (const p of G.players.values()) {
    if (p.alive && p.hp < 100 && G.hostT - p.lastDmgT > 4 && !(isPH() && p.role === 'H') && !isDF()) p.hp = Math.min(100, p.hp + 40 * dt);
    if (!p.alive && p.respawnAt && G.hostT >= p.respawnAt && M.state === 'live') hostSpawn(p);
    if (p.brain && p.alive) { if (admBotFrozen(p)) p.brain.m.step(dt, { fwd: 0, right: 0, speedMul: 1 }); else if (isDF()) dfBotUpdate(p.brain, dt); else if (isPH()) phBotUpdate(p.brain, dt); else p.brain.update(dt); }
  }
  // snapshots
  G.snapAcc += dt;
  if (G.snapAcc >= 1 / 25) {
    G.snapAcc = 0;
    const list = [];
    for (const p of G.players.values()) {
      if (!p.alive) continue;
      let s, fl, w;
      if (p.id === G.localId) { const m = G.me; s = m; fl = localFlags(); w = WEAPON_IDX.indexOf(curWeaponId()); }
      else if (p.brain) { const m = p.brain.m; s = m; fl = (m.ground ? FLAG.ground : 0) | (m.crouching ? FLAG.crouch : 0) | (m.sliding ? FLAG.slide : 0) | (p.brain.reloadT > 0 ? FLAG.reload : 0); w = WEAPON_IDX.indexOf(p.brain.weapon); }
      else if (p.st) { const st = p.st; list.push([p.id, r2(st.x), r2(st.y), r2(st.z), r3(st.yaw), r3(st.pitch), st.fl | 0, WEAPON_IDX.indexOf(st.w), Math.round(p.hp), r3(st.pyaw || 0), admExt(p)]); continue; }
      else continue;
      const py = p.id === G.localId ? PH.pyaw : (p.brain.pyaw ?? s.yaw);
      list.push([p.id, r2(s.pos.x), r2(s.pos.y), r2(s.pos.z), r3(s.yaw), r3(s.pitch), fl, w, Math.round(p.hp), r3(py), admExt(p)]);
    }
    netBroadcast({ t: 'snap', T: r3(G.hostT), tl: Math.round(M.timeLeft), p: list });
  }
  if (G.rosterDirty) { G.rosterDirty = false; netBroadcast({ t: 'roster', ps: [...G.players.values()].map(rosterOf), m: matchInfo() }); }
}
function hostEndMatch() {
  const M = G.match; if (M.state !== 'live') return;
  M.state = 'ended'; M.endT = G.hostT + 13;
  const rows = scoreRows(G.players).map(rosterOf);
  netBroadcast({ t: 'end', ps: rows, next: 13 });
}
function hostResetMatch() {
  const M = G.match;
  M.state = 'live'; M.timeLeft = M.timeLimit; M.firstBlood = false;
  for (const p of G.players.values()) { p.kills = 0; p.deaths = 0; p.streak = 0; p.alive = false; p.killTimes = []; p.lastKilledBy = null; p.score = 0; p.finds = 0; p.ggLvl = 0; }
  if (isPH()) phInit({ rounds: PH.rounds, roundLen: PH.roundLen / 60 });
  if (isDF()) { for (const p of G.players.values()) { p.money = ECON.start; p.inv = null; p.assists = 0; p.mvps = 0; p.plants = 0; p.defuses = 0; p.squad = 0; } dfInit({ dfWin: DF.toWin }); }
  netBroadcast({ t: 'reset', m: matchInfo() });
  G.rosterDirty = true;
  if (isPH() || isDF()) return;
  let d = 0.3;
  for (const p of G.players.values()) { const q = p; G.timers.after(d, () => { if (G.players.get(q.id)) hostSpawn(q); }); d += 0.08; }
}

// ============================================================
//  CLIENT (runs on every peer, including the host via loopback)
// ============================================================
async function clientWelcome(msg) {
  G.loading = true; G.msgQ = [];
  try {
    await loadShow(msg.m && msg.m.mo, msg.m && msg.m.mp);
    G.localId = msg.you;
    G.players.clear();
    for (const r of msg.ps) G.players.set(r.id, makePlayer(r));
    applyMatch(msg.m);
    setWorld(G.match.map, G.match.mode); loadProg(0.5);
    await warmupWorld(); loadProg(1);
  } catch (e) { console.error(e); }
  G.loading = false;
  if (G.loadAborted || Net.mode !== 'client') { G.loadAborted = false; G.msgQ = null; loadHide(); leaveGame(true); showMsg('Disconnected', 'The host left while you were loading. Ask for a new code.'); return; }
  enterGame();
  loadHide();
  playSfx('bell', { vol: 0.5, pitchVar: 0 });
  hudChat('', `Connected! You're in. Press Tab for scores, Enter to chat.`, 0, true);
  const q = G.msgQ || []; G.msgQ = null;
  for (const m of q) { try { clientHandle(m); } catch (e) { console.error(e); } }
}
function clientHandle(msg) {
  if (G.msgQ && msg.t !== 'welcome') { if (msg.t !== 'snap' || G.msgQ.length < 400) G.msgQ.push(msg); return; }
  switch (msg.t) {
    case 'welcome': clientWelcome(msg); break;
    case 'reject': showMsg('Could not join', msg.why); leaveGame(true); break;
    case 'roster': {
      const seen = new Set();
      for (const r of msg.ps) {
        seen.add(r.id);
        let p = G.players.get(r.id);
        if (!p) { p = makePlayer(r); G.players.set(r.id, p); }
        else {
          const look = p.name !== r.name || p.color !== r.color || p.hat !== r.hat || p.knife !== knifeSkinId(r.knife) || p.kskin !== kskinId(r.kskin);
          Object.assign(p, { name: r.name, color: r.color, hat: r.hat, knife: knifeSkinId(r.knife), kskin: kskinId(r.kskin), ggLvl: r.gg | 0, skin: r.skin, isBot: r.isBot, kills: r.kills, deaths: r.deaths, streak: r.streak, camo: r.camo || {}, lv: r.lv || 1, score: r.score | 0, finds: r.finds | 0, team: r.team || null, squad: r.squad | 0, money: r.money | 0, assists: r.assists | 0, mvps: r.mvps | 0, plants: r.plants | 0, defuses: r.defuses | 0 });
          if (isDF() && r.alive === false && p.alive && r.id !== G.localId) p.alive = false;
          if (look && p.char && p.char.alive) { p.char.dispose(); p.char = null; }
        }
      }
      for (const id of [...G.players.keys()]) if (!seen.has(id)) removePlayer(id);
      applyMatch(msg.m);
      break;
    }
    case 'leave': removePlayer(msg.id); break;
    case 'spray': sprayClient(msg); break;
    case 'gg': ggClientMsg(msg); break;
    case 'snap': onSnap(msg); break;
    case 'spawn': onSpawn(msg); break;
    case 'fx': onFx(msg); break;
    case 'mfx': onMeleeFx(msg); break;
    case 'hurt': onHurt(msg); break;
    case 'hitc': break;
    case 'kill': onKill(msg); break;
    case 'chat': {
      if (msg.sys) hudChat('', msg.text, 0, true);
      else { const p = G.players.get(msg.id); hudChat(p ? p.name : '?', msg.text, p ? p.color : 0xffffff); playSfx('ui_click', { vol: 0.3 }); }
      break;
    }
    case 'end': onEnd(msg); break;
    case 'reset': onReset(msg); break;
    case 'ph': case 'phmsg': case 'whistle': case 'taunt': case 'decoy': phClientMsg(msg); break;
    case 'df': case 'inv': case 'dfmsg': case 'dfend': case 'dfact': case 'drop': case 'nadefx': case 'smk': dfClientMsg(msg); break;
    case 'adm': case 'prank': case 'gfx': admClientMsg(msg); break;
    case 'map': mapClientMsg(msg); break;
    case 'pong': { const ms = Math.round((now() - msg.c) * 1000); G.ping = ms; const me = G.players.get(G.localId); if (me) me.ping = ms; break; }
  }
}
function applyMatch(m) { if (!m) return; G.match.scoreLimit = m.sl; G.match.mode = m.mo || 'ffa'; G.match.map = m.mp || 'school'; if (Net.mode !== 'host') { G.match.timeLeft = m.tl; G.match.state = m.st; G.match.botDiff = m.bd; } }
function removePlayer(id) {
  const p = G.players.get(id); if (!p) return;
  if (p.char) p.char.dispose();
  phDisposeRemote(p); admDisposeRemote(p); sprayRemove(id);
  G.players.delete(id);
}

function onSnap(msg) {
  const t = now();
  if (Net.mode !== 'host') G.match.timeLeft = msg.tl;
  const aliveIds = new Set();
  for (const s of msg.p) {
    const [id, x, y, z, yaw, pitch, fl, w, hp, pyaw, ext] = s;
    const p = G.players.get(id); if (!p) continue;
    aliveIds.add(id);
    p.hp = hp; p.ext = ext | 0;
    if (id === G.localId) { G.hp = hp; continue; }
    p.buf.push({ t, x, y, z, yaw, pitch, fl, w: WEAPON_IDX[w] || 'ar', pyaw: pyaw || 0 });
    if (p.buf.length > 20) p.buf.shift();
  }
}
function onSpawn(msg) {
  const p = G.players.get(msg.id); if (!p) return;
  p.alive = true; if (Net.mode !== 'host') p.hp = hpMaxOf(p);
  if (msg.id === G.localId) { localSpawn(msg.x, msg.y, msg.z, msg.yaw); return; }
  p.buf.length = 0; p.vis = null; p.prevVis = null;
  p.buf.push({ t: now(), x: msg.x, y: msg.y, z: msg.z, yaw: msg.yaw, pitch: 0, fl: FLAG.ground, w: p.w, pyaw: msg.yaw });
  if (p.char) { p.char.dispose(); p.char = null; }
}
function ensureChar(p) {
  if (!p.char) p.char = new Character({ color: dispColor(p), skin: p.skin, hat: p.hat, name: p.name, lv: p.isBot ? 0 : p.lv, camo: p.camo, knife: p.knife, kskin: p.kskin, isLocal: false });
  return p.char;
}
// remote weapon fire visuals
function onFx(msg) {
  const p = G.players.get(msg.id); if (!p) return;
  p.mmFire = now();
  const W = WEAPONS[msg.w] || WEAPONS.ar;
  let mx, my, mz;
  if (p.ext & 1) { if (!p.vis) return; mx = p.vis.x; my = p.vis.y + 1.4; mz = p.vis.z; }
  else if (p.char && p.char.alive && p.char.gun && p.vis) {
    p.char.root.updateMatrixWorld(true);
    p.char.gun.muzzle.getWorldPosition(_v1); mx = _v1.x; my = _v1.y; mz = _v1.z;
    p.char.fireKick = 1;
    Fx.muzzle(mx, my, mz, W.id === 'shotgun' || W.id === 'sniper' ? 1.4 : 1);
  } else if (p.vis) { mx = p.vis.x; my = p.vis.y + 1.4; mz = p.vis.z; }
  else return;
  playSfx(W.snd, { pos: [mx, my, mz], vol: W.sndVol, rate: W.sndRate || 1, range: W.scope || W.id === 'hawk' ? 70 : 40, occlude: true });
  for (const e of (msg.e || []).slice(0, 12)) {
    Fx.tracer(mx, my, mz, e[0], e[1], e[2], W.tracer);
    if (e[3] === 9) { const hp = new V3(e[0], e[1], e[2]); Fx.blood(hp, new V3(e[0] - mx, 0, e[2] - mz).normalize(), 3, 6); }
    else if (e[3] >= 0 && e.length >= 7) Fx.impact(e[0], e[1], e[2], e[4], e[5], e[6], e[3], true);
  }
  // near-miss whiz near the local player
  if (G.alive && msg.id !== G.localId && msg.e && msg.e.length) {
    const e = msg.e[0], me = G.me.pos;
    const ax = e[0] - mx, ay = e[1] - my, az = e[2] - mz, L = Math.hypot(ax, ay, az) || 1;
    const px = me.x - mx, py = me.y + 1.5 - my, pz = me.z - mz, tt = clamp((px * ax + py * ay + pz * az) / (L * L), 0, 1);
    const cd = Math.hypot(px - ax * tt, py - ay * tt, pz - az * tt);
    if (cd < 1.6 && tt > 0.05 && tt < 0.98) playSfx('whoosh', { vol: 0.35, rate: rand(1.3, 1.7), minGap: 0.12 });
  }
}
function onMeleeFx(msg) {
  const p = G.players.get(msg.id); if (!p || !p.vis) return;
  if (p.char) p.char.fireKick = 1.5;
  playSfx('knife_swing', { pos: [p.vis.x, p.vis.y + 1.4, p.vis.z], vol: 0.7, range: 15 });
  // premium finishes leave a glowing arc that everyone can see
  const S = kskinInfo(p.kskin);
  if (S.fx.glow > 0 || S.tier >= 2) {
    const fx = -Math.sin(p.vis.yaw), fz = -Math.cos(p.vis.yaw), rx = Math.cos(p.vis.yaw), rz = -Math.sin(p.vis.yaw), side = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < 14; i++) {
      const u = i / 13 - 0.5, a = u * 2.2;
      const x = p.vis.x + fx * (0.75 + Math.cos(a) * 0.2) + rx * Math.sin(a) * 0.75 * side, z = p.vis.z + fz * (0.75 + Math.cos(a) * 0.2) + rz * Math.sin(a) * 0.75 * side;
      spawnP(x, p.vis.y + 1.35 - u * 0.35, z, rx * side * 1.5, 0.3, rz * side * 1.5, 0.22 + i * 0.012, 0.07, pick(S.fx.trail.concat(S.fx.hit)), 0, 3, 2);
    }
  }
}
function onHurt(msg) {
  if (msg.v !== G.localId) return;
  G.hp = msg.hp;
  if (msg.self) { hudPenalty(msg.d); return; }
  if (msg.ar !== undefined && DF.inv) DF.inv.armor = msg.ar;
  HUD.vig = Math.min(1, HUD.vig + msg.d / 60 + 0.2);
  HUD.blood = Math.min(0.9, (HUD.blood || 0) + msg.d / 110);
  hudDamageDir(msg.from[0], msg.from[1]);
  G.cam.flinch.kick(rand(-1, 1) * 2);
  playSfx(Math.random() < 0.5 ? 'flesh_hit1' : 'flesh_hit2', { vol: 0.45 });
}
const KILL_NAMES = { ar: 'K-17', smg: 'VEX-45', shotgun: 'BRAWLER', sniper: 'LONGBOW', pistol: 'P9', knife: 'KNIFE', penalty: 'WRONG PROP', smite: '⚡ SMITTEN', bomb: '💣 BOMB', frag: 'FRAG', sentinel: 'M-6', wasp: 'WASP', hawk: 'HAWK', kestrel: 'KESTREL', deadeye: 'DEADEYE', viper: 'VIPER' };
function onKill(msg) {
  const v = G.players.get(msg.v), k = G.players.get(msg.k);
  if (!v) return;
  v.alive = false;
  if (k) { k.streak = msg.ks; }
  if (msg.w === 'knife' && k && k.kskin && k.kskin !== 'none' && msg.k !== G.localId) { const pv = v.id === G.localId ? G.me.pos : v.vis; if (pv) kskinHitFx(k.kskin, pv.x, pv.y + 1.1, pv.z, msg.dir[0] * 0.5, msg.dir[2] * 0.5, true); }
  const dir = new V3(msg.dir[0], 0, msg.dir[2]);
  const force = msg.w === 'shotgun' || msg.w === 'sniper' ? 1.6 : 1;
  // gore on the victim's body
  if (msg.g === 'prop') {
    const pos = msg.v === G.localId ? G.me.pos : v.vis;
    if (pos) phPropDeath(pos, v, dir);
    phDisposeRemote(v);
    if (msg.v === G.localId) { phClearLocalMesh(); localDie(msg, k); }
  } else if (msg.v === G.localId) {
    const ch = new Character(Object.assign({ isLocal: true }, { color: dispColor(v), skin: v.skin, hat: v.hat, name: v.name, knife: v.knife, kskin: v.kskin }));
    ch.setWeapon(curWeaponId(), true);
    ch.animate({ x: G.me.pos.x, y: G.me.pos.y, z: G.me.pos.z, yaw: G.me.yaw, pitch: G.me.pitch, crouch: G.me.crouch, slide: G.me.sliding, speed: 0, ground: true }, 0.016);
    ch.animate({ x: G.me.pos.x, y: G.me.pos.y, z: G.me.pos.z, yaw: G.me.yaw, pitch: G.me.pitch, crouch: G.me.crouch, slide: G.me.sliding, speed: 0, ground: true }, 1);
    killCharacter(ch, msg.g, msg.p, dir, force);
    localDie(msg, k);
  } else if (v.char) {
    killCharacter(v.char, msg.g, msg.p, dir, force);
    v.char = null;
  } else if (v.vis) {
    Fx.bloodBurst(new V3(v.vis.x, v.vis.y + 1.2, v.vis.z), dir, 30, 5);
  }
  const special = msg.dist >= 45 ? '⟶' : '';
  hudKillfeed(msg.k === msg.v ? null : k, v, msg.g === 'prop' ? 'FOUND' : msg.w === 'knife' ? knifeKillName(k) : (KILL_NAMES[msg.w] || msg.w), msg.hs, msg.k === G.localId || msg.v === G.localId, special);
  // local killer rewards
  if (msg.v === G.localId) { PROFILE.stats.deaths++; saveProfile(); }
  if (msg.k === G.localId && msg.v !== G.localId && msg.g === 'prop') {
    hudHitmarker('kill'); hudKillNotice(v.name + ' (' + propOf(v).name.toLowerCase() + ')', 100, false);
    playSfx('kill_confirm', { vol: 0.8, pitchVar: 0 }); addXP(150, 'Props found'); PROFILE.stats.kills++; saveProfile();
    hudAnnounce('FOUND ONE', `${v.name} was the ${propOf(v).name.toLowerCase()}`);
  } else if (msg.k === G.localId && msg.v !== G.localId) {
    statKill(msg);
    hudHitmarker('kill');
    hudKillNotice(v.name, 100, msg.hs);
    G.lifeKills = (G.lifeKills || 0) + 1;
    if (Sfx.buffers.kill_1) playKillSfx(Math.max(msg.mk | 0, G.lifeKills), msg.hs); else playSfx('kill_confirm', { vol: 0.8, pitchVar: 0 });
    if (msg.hs) playSfx('gore_splat', { vol: 0.35, delay: 0.05 });
    G.killCount++;
    const anns = [];
    if (msg.fb) anns.push(['FIRST BLOOD', '']);
    if (msg.mk === 2) anns.push(['DOUBLE KILL', '']); else if (msg.mk === 3) anns.push(['TRIPLE KILL', '']); else if (msg.mk === 4) anns.push(['MULTI KILL', '']); else if (msg.mk >= 5) anns.push(['MEGA KILL', '']);
    if (msg.rv) anns.push(['REVENGE', `payback on ${v.name}`]);
    if (msg.sd) anns.push(['SHUTDOWN', `ended ${v.name}'s streak`]);
    if (msg.w === 'knife') anns.push(msg.g === 'gib' ? ['BACKSTAB', ''] : ['SLICED!', knifeInfo(SETTINGS.knife).name + (myKskin() !== 'none' ? ' · ' + kskinInfo(myKskin()).name : '')]);
    if (msg.dist >= 45) anns.push(['LONGSHOT', `${msg.dist} m`]);
    // style medals (judged from what you were doing when the kill landed)
    {
      const me = G.me, w = G.w, W0 = w && WEAPONS[w.slots[w.cur]], t = now(), med = [];
      if (G.alive && !me.ground && !me.mantle) med.push(['AIRBORNE', 'kill in mid-air']);
      if (G.alive && me.sliding) med.push(['SLIDE KILL', 'smooth']);
      if (W0 && W0.scope && w.adsT < 0.3 && msg.w !== 'knife') med.push(['NO-SCOPE', 'no scope, no problem']);
      if (msg.w !== 'knife' && msg.dist <= 2) med.push(['POINT BLANK', '']);
      if (W0 && !W0.melee && !W0.nade && w.ammo && w.ammo[W0.id] === 0) med.push(['LAST BULLET', 'cutting it close']);
      if (t - (G.lastKillT || -9) < 0.06) med.push(['COLLATERAL', 'two with one']);
      G.lastKillT = t;
      for (const m of med) { anns.push(m); addXP(50, 'Style medals'); }
      if (med.length) playAny(['coin'], { vol: 0.35, pitchVar: 0, delay: 0.25 });
    }
    if (msg.ks === 3) { anns.push(['RADAR ONLINE', 'enemies on your minimap']); G.radarUntil = now() + 30; }
    if (msg.ks === 5) anns.push(['RAMPAGE', '5 kill streak']);
    if (msg.ks === 6) { anns.push(['ADRENALINE', 'faster movement & reloads']); G.adrUntil = now() + 25; }
    if (msg.ks === 10) anns.push(['UNSTOPPABLE', '10 kill streak']);
    if (msg.ks === 15) anns.push(['GODLIKE', '15 kill streak']);
    for (const [a, b] of anns) hudAnnounce(a, b);
  } else if (msg.ks === 5 || msg.ks === 10 || msg.ks === 15) {
    if (k) hudChat('', `${k.name} is on a ${msg.ks} kill streak!`, 0, true);
  }
}
function onEnd(msg) {
  G.match.state = 'ended';
  const rows = msg.ps;
  const top = rows.slice(0, 3);
  const meRow = G.players.get(G.localId);
  const dfWin = isDF() && meRow ? DF.score[meRow.squad || 1] >= DF.toWin : false;
  $('endTitle').textContent = isDF() ? `${dfWin ? 'VICTORY' : 'DEFEAT'}  ${DF.score[meRow ? meRow.squad || 1 : 1]} – ${DF.score[meRow && meRow.squad === 2 ? 1 : 2]}` : rows[0] ? `${rows[0].name.toUpperCase()} WINS` : 'MATCH OVER';
  const podCols = ['#ffd23f', '#d9dde4', '#e0a36a'], heights = [130, 95, 70], order = [1, 0, 2];
  $('podium').innerHTML = order.filter(i => top[i]).map(i => `<div class="pod">${i === 0 ? '<div class="crown">👑</div>' : ''}<div class="pn" style="color:${nameCss(top[i].color)}">${escapeHtml(top[i].name)}</div><div class="pk">${isPH() ? (top[i].score | 0) + ' pts' : top[i].kills + ' kills'}</div><div class="pb" style="height:${heights[i]}px;background:${podCols[i]}">${i + 1}</div></div>`).join('');
  $('endT').innerHTML = (isPH() ? '<tr><th>#</th><th>PLAYER</th><th>SCORE</th><th>FOUND</th><th>DEATHS</th></tr>' : '<tr><th>#</th><th>PLAYER</th><th>KILLS</th><th>DEATHS</th><th>K/D</th></tr>') + rows.map((p, i) => `<tr class="${p.id === G.localId ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${hexCss(p.color)}"></span>${escapeHtml(p.name)}${p.isBot ? '<span class="bot">BOT</span>' : ''}</td>${isPH() ? `<td>${p.score | 0}</td><td>${p.finds | 0}</td><td>${p.deaths}</td>` : `<td>${p.kills}</td><td>${p.deaths}</td><td>${(p.kills / Math.max(1, p.deaths)).toFixed(2)}</td>`}</tr>`).join('');
  $('endS').classList.remove('hidden');
  G.endNextAt = now() + msg.next;
  const iWon = isDF() ? dfWin : rows[0] && rows[0].id === G.localId;
  const myPlace = rows.findIndex(p => p.id === G.localId);
  $('endS').classList.toggle('lost', !iWon);
  if (iWon) celebrateMatch(true, isDF() ? 'VICTORY!' : 'YOU WIN!', isDF() ? `${DF.score[meRow ? meRow.squad || 1 : 1]} – ${DF.score[meRow && meRow.squad === 2 ? 1 : 2]} · TOP OF THE CLASS` : 'TOP OF THE CLASS');
  else celebrateMatch(false, isDF() ? 'DEFEAT' : myPlace >= 0 && myPlace < 3 ? `#${myPlace + 1} PLACE` : 'GG', rows[0] ? `${rows[0].name} wins · better luck next recess` : '');
  playSfx('bell', { vol: 0.45, pitchVar: 0 });
  G.alive = false;
  $('death').classList.add('hidden');
  // career XP for the match
  const place = rows.findIndex(p => p.id === G.localId);
  PROFILE.stats.matches++; if (iWon) PROFILE.stats.wins++;
  addXP(250, 'Match played');
  if (place === 0) addXP(600, 'Victory'); else if (place === 1) addXP(300, 'Top 3'); else if (place === 2) addXP(150, 'Top 3');
  showEndXP();
}
function showEndXP() {
  const li = levelInfo(), el = $('endXp');
  el.innerHTML = `<div class="exHead"><span>+${XPRUN.total.toLocaleString()} XP</span><span>LEVEL ${li.lv} · ${li.rank}</span></div><div class="xpbar" style="width:100%;height:8px"><i style="width:0"></i></div><div class="exItems">${Object.entries(XPRUN.items).map(([k, v]) => `<span>${escapeHtml(k)} <b>+${v}</b></span>`).join('')}</div>`;
  setTimeout(() => { const i = el.querySelector('i'); if (i) i.style.width = (li.cur / li.need * 100).toFixed(1) + '%'; }, 300);
}
function onReset(msg) {
  applyMatch(msg.m);
  G.match.state = 'live';
  $('endS').classList.add('hidden'); celClear(); sprayClearAll();
  for (const p of G.players.values()) { p.kills = 0; p.deaths = 0; p.streak = 0; p.alive = false; if (p.char) { p.char.dispose(); p.char = null; } }
  clearGore(); Fx.clear();
  G.radarUntil = 0; G.adrUntil = 0;
  hudAnnounce('NEW MATCH', isPH() ? `${PH.rounds} rounds of prop hunt` : `first to ${G.match.scoreLimit} kills`);
  for (const p of G.players.values()) phDisposeRemote(p);
  phClearLocalMesh();
  if (isDF()) dfClearRoundVisuals();
  XPRUN.total = 0; XPRUN.items = {};
  playSfx('bell', { vol: 0.5, pitchVar: 0 });
}

// interpolate remote players and animate their characters
function updateRemotes(dt) {
  const rt = now() - 0.1;
  for (const p of G.players.values()) {
    if (p.id === G.localId) continue;
    if (!p.alive) { if (p.char && p.char.alive) { p.char.dispose(); p.char = null; } phDisposeRemote(p); continue; }
    const b = p.buf; if (!b.length) continue;
    while (b.length >= 3 && b[1].t <= rt) b.shift();
    let s;
    if (b.length >= 2 && b[0].t <= rt) {
      const a = b[0], c = b[1], k = clamp((rt - a.t) / Math.max(0.001, c.t - a.t), 0, 1.2);
      s = { x: lerp(a.x, c.x, k), y: lerp(a.y, c.y, k), z: lerp(a.z, c.z, k), yaw: a.yaw + angDiff(a.yaw, c.yaw) * k, pitch: lerp(a.pitch, c.pitch, k), fl: c.fl, w: c.w, pyaw: (a.pyaw || 0) + angDiff(a.pyaw || 0, c.pyaw || 0) * k };
    } else { const a = b[0]; s = { x: a.x, y: a.y, z: a.z, yaw: a.yaw, pitch: a.pitch, fl: a.fl, w: a.w, pyaw: a.pyaw || 0 }; }
    s.crouch = s.fl & FLAG.crouch ? 1 : 0; s.slide = !!(s.fl & FLAG.slide); s.ground = !!(s.fl & FLAG.ground); s.reload = !!(s.fl & FLAG.reload);
    const pv = p.vis;
    s.speed = pv ? Math.hypot(s.x - pv.x, s.z - pv.z) / Math.max(dt, 0.001) : 0;
    if (pv) s.speed = lerp(pv.speed || 0, Math.min(s.speed, 15), 0.3);
    p.vis = s;
    const invis = (p.ext & 1) && !admFlag('esp');
    if (isPH() && p.role === 'H') {
      if (p.char) { p.char.dispose(); p.char = null; }
      const pm = ensurePropMesh(p);
      pm.visible = !invis; pm.position.set(s.x, s.y, s.z); pm.rotation.y = s.pyaw;
      if (s.speed > 0.6 && s.ground) { p.stepAcc += s.speed * dt; if (p.stepAcc > 1.8) { p.stepAcc = 0; stepSound(s.x, s.y, s.z, { pos: [s.x, s.y, s.z], vol: 0.3, range: 12, occlude: true }); } }
      admEsp(p, s);
      continue;
    }
    phDisposeRemote(p);
    const ch = ensureChar(p);
    if (s.w && ch.weapon !== s.w) ch.setWeapon(s.w);
    ch.animate(s, dt);
    ch.root.visible = !invis;
    ch.setBigHead(!!(p.ext & 2));
    admEsp(p, s);
    if (invis) continue;
    // footsteps
    if (s.ground && !s.slide && !s.crouch && s.speed > 3) {
      p.stepAcc += s.speed * dt;
      if (p.stepAcc > (s.speed > 7 ? 2.4 : 2.0)) { p.stepAcc = 0; stepSound(s.x, s.y, s.z, { pos: [s.x, s.y, s.z], vol: s.speed > 7 ? 0.55 : 0.35, range: 14, occlude: true }); }
    }
    // name tag only when in line of sight
    p.tagT -= dt;
    if (p.tagT <= 0 && ch.tag) {
      p.tagT = 0.25;
      const c = R.camera.position;
      const d = Math.hypot(s.x - c.x, s.z - c.z);
      ch.tag.visible = phTagVisible(p) && (admFlag('esp') || (d < 45 && lineOfSight(c.x, c.y, c.z, s.x, s.y + 1.7, s.z)));
    }
  }
}

// ============================================================
//  LOCAL PLAYER
// ============================================================
function newWeaponState() { return isGG() ? ggWeaponState() : isDF() && DF.inv ? dfWeaponState(DF.inv) : newWeaponStateBase(); }
function myVmColor() { return isDF() ? dispColor(G.players.get(G.localId)) : myProfile().color; }
function newWeaponStateBase() {
  const prim = PRIMARIES.includes(SETTINGS.primary) ? SETTINGS.primary : 'ar';
  const slots = [prim, 'pistol', 'knife'];
  const ammo = {}; for (const s of slots) ammo[s] = WEAPONS[s].mag;
  return { slots, cur: 0, prev: 1, ammo, reloading: false, reloadT: 0, reloadDur: 1, nextFire: 0, switchP: 0, latched: false, bloom: 0, adsT: 0, sprintLock: 0, quick: null, meleePending: null, shellLoop: false, breath: 4, lunge: null, firedFromEmpty: false };
}
function curWeaponId() { return G.w ? G.w.slots[G.w.cur] : 'ar'; }
function curW() { return WEAPONS[curWeaponId()]; }
function localFlags() {
  const m = G.me;
  return (m.ground ? FLAG.ground : 0) | (m.crouching ? FLAG.crouch : 0) | (m.sliding ? FLAG.slide : 0) | (G.w && G.w.adsT > 0.5 ? FLAG.ads : 0) | (G.w && G.w.reloading ? FLAG.reload : 0) | (m.sprinting ? FLAG.sprint : 0);
}
function localSpawn(x, y, z, yaw) {
  G.me.reset(x, y, z, yaw); G.lifeKills = 0;
  G.alive = true; G.hp = 100;
  G.w = null; G.w = newWeaponState();
  const prof = myProfile();
  vmEquip(curWeaponId(), prof.skin, myVmColor());
  G.cam.eyeY = y + MOVE.EYE_STAND; G.cam.kickP = 0; G.cam.kickY = 0;
  $('death').classList.add('hidden');
  HUD.vig = 0; HUD.blood = 0; HUD.lastAmmo = '';
  $('hpLv').textContent = levelInfo().lv;
  phLocalSpawn();
  playSfx('respawn', { vol: 0.5 });
  if (!G.tipsShown && !isPH() && !isDF()) { G.tipsShown = true; const tp = $('tips'); tp.style.opacity = 1; setTimeout(() => tp.style.opacity = 0, 9000); }
  if (G.w.slots[0] === 'sniper' || G.w.slots[0] === 'ar') playSfx('bolt', { vol: 0.4, delay: 0.15 });
}
function localDie(msg, killer) {
  G.alive = false;
  if (isDF()) { DF.myAct = null; if (DF.buyOpen) dfBuyMenu(false); }
  G.radarUntil = 0; G.adrUntil = 0;
  G.deadInfo = { t: now(), killer: msg.k, pos: G.me.pos.clone(), yaw: G.me.yaw };
  const self = msg.k === msg.v;
  $('dKiller').innerHTML = killer && !self ? `${killer.isBot ? '' : `<span class="hexLv" style="display:inline-flex;width:34px;height:38px;font-size:15px;vertical-align:middle;margin-right:10px;text-shadow:none">${killer.lv || 1}</span>`}${escapeHtml(killer.name)}` : 'YOURSELF';
  $('dKiller').style.color = killer ? nameCss(killer.color) : '#fff';
  $('dInfo').textContent = killer && !self ? `${msg.w === 'knife' ? knifeName(killer) : WEAPONS[msg.w] ? WEAPONS[msg.w].name : msg.w}${msg.hs ? ' · HEADSHOT' : ''} · ${msg.dist} m · they had ${msg.khp} HP left` : '';
  $('death').classList.remove('hidden');
  G.mouse.l = false; G.mouse.r = false;
  VM.root.visible = false;
  $('scope').style.display = 'none';
}

function switchSlot(i) {
  const w = G.w; if (!w || i === w.cur || i < 0 || i >= w.slots.length) return;
  w.prev = w.cur; w.cur = i; w.switchP = 0; w.reloading = false; w.shellLoop = false; w.quick = null; w.latched = true;
  const prof = myProfile();
  vmEquip(curWeaponId(), prof.skin, myVmColor());
  playSfx(curWeaponId() === 'knife' ? 'knife_swing' : 'mag_in', { vol: 0.25, rate: 1.3 });
}
function startReload() {
  const w = G.w, W = curW();
  if (W.melee || w.reloading || w.ammo[W.id] >= W.mag || w.switchP < 1) return;
  w.reloading = true; w.reloadT = 0;
  const adr = now() < G.adrUntil ? 0.7 : 1;
  w.reloadDur = W.reload * adr;
  w.wasEmpty = w.ammo[W.id] === 0;
  w.snd = 0;
  if (W.ammoKind === 'shell') w.shellLoop = true;
}

// fire the current weapon from the camera
function localFire() {
  const w = G.w, W = curW(), m = G.me;
  const t = now();
  if (W.melee) { localMelee(false); return; }
  if (W.nade) { dfThrow(W, false); return; }
  if (w.ammo[W.id] <= 0) {
    if (!w.latched) playSfx('dry_fire', { vol: 0.6 });
    w.latched = true;
    startReload();
    return;
  }
  if (w.reloading) { if (W.ammoKind === 'shell' && w.ammo[W.id] > 0) { w.reloading = false; w.shellLoop = false; } else return; }
  w.ammo[W.id]--;
  w.nextFire = t + 60 / W.rpm / (admFlag('rapid') ? 2.5 : 1);
  w.inspect = false;
  // spread
  const adsK = W.scope ? Math.pow(w.adsT, 3) : w.adsT;
  let spread = lerp(W.hip, W.ads, adsK) + W.moveSpread * clamp(m.hSpeed() / 6, 0, 1) * (1 - w.adsT * 0.5) + (m.ground ? 0 : 0.035) + w.bloom;
  if (m.crouching && m.ground) spread *= 0.8;
  if (admFlag('norecoil')) spread = W.pellets > 1 ? W.ads * 0.5 : 0;
  w.bloom = Math.min(W.hip * 0.6, w.bloom + W.hip * 0.12);
  // aim direction (view + recoil already applied to camera)
  const cam = R.camera;
  const fwd = _v1.set(0, 0, -1).applyQuaternion(cam.quaternion).clone();
  const right = _v2.set(1, 0, 0).applyQuaternion(cam.quaternion).clone();
  const up = _v3.set(0, 1, 0).applyQuaternion(cam.quaternion).clone();
  const ox = cam.position.x, oy = cam.position.y, oz = cam.position.z;
  // tracer origin near the gun muzzle
  const mo = cam.position.clone().addScaledVector(fwd, 0.7).addScaledVector(right, 0.17 * (1 - w.adsT)).addScaledVector(up, -0.12 * (1 - w.adsT) - 0.04);
  const ends = [], dmgBy = new Map();
  let anyHit = false, anyHs = false;
  for (let k = 0; k < (W.pellets || 1); k++) {
    const a = rand(0, TAU), r = spread * Math.sqrt(Math.random());
    const d = fwd.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const res = traceShot(ox, oy, oz, d.x, d.y, d.z, 250, G.localId, false);
    mapShot(ox, oy, oz, d.x, d.y, d.z, res.t);
    ends.push(res.end);
    const e = res.end;
    Fx.tracer(mo.x, mo.y, mo.z, e[0], e[1], e[2], W.tracer * (W.pellets > 1 ? 0.6 : 1));
    if (res.player) {
      const mul = res.part === 'head' ? W.head : res.part === 'torso' ? 1 : W.limb;
      const dd = W.dmg * falloff(W, res.t) * mul * (admFlag('dmg') ? 10 : 1);
      const cur = dmgBy.get(res.player) || { d: 0, part: res.part, r: res.t, pt: new V3(e[0], e[1], e[2]) };
      cur.d += dd; if (res.part === 'head') cur.part = 'head';
      dmgBy.set(res.player, cur);
      anyHit = true; if (res.part === 'head') anyHs = true;
      if (res.player.char) res.player.char.hit = Math.min(1.4, (res.player.char.hit || 0) + (res.part === 'head' ? 1 : 0.6));
      Fx.blood(new V3(e[0], e[1], e[2]), d, 3.5, W.pellets > 1 ? 3 : 7);
    } else if (e[3] >= 0 && e.length >= 7) {
      Fx.impact(e[0], e[1], e[2], e[4], e[5], e[6], e[3], W.pellets > 1 && k > 1);
    }
  }
  const hits = [];
  for (const [v, h] of dmgBy) {
    hits.push({ v: v.id, d: r2(h.d), p: h.part, r: Math.round(h.r) });
    hudDamageNumber(h.pt, h.d, h.part === 'head');
  }
  if (anyHit) {
    hudHitmarker(anyHs ? 'hs' : 'hit');
    const fbv = SETTINGS.fbVol ?? 1;
    playAny([anyHs ? 'hit_head' : 'hit_body', 'hitmarker'], { vol: (anyHs ? 0.75 : 0.6) * fbv, pitchVar: 0, minGap: 0.03 });
    if (anyHs) playSfx('headshot', { vol: 0.6 * fbv, rate: rand(0.94, 1.06), minGap: 0.05 });   // wet bone crunch, CS-style
  }
  netToHost({ t: 'fire', w: W.id, e: ends, h: hits, o: [r2(ox), r2(oy), r2(oz)] });
  // feel: sound, recoil, shake, viewmodel
  playSfx(W.snd, { vol: W.sndVol, pitchVar: 1, rate: W.sndRate || 1 });
  const adsR = w.adsT > 0.5 ? 0.7 : 1, crR = m.crouching ? 0.8 : 1;
  const noR = admFlag('norecoil') ? 0 : 1;
  const rv = W.recoilV * rand(0.85, 1.15) * adsR * crR * noR, rh = rand(-1, 1) * W.recoilH * adsR * noR;
  m.pitch = clamp(m.pitch + rv * (1 - W.recoilRecover), -1.5, 1.5); m.yaw += rh * 0.5;
  G.cam.kickP += rv * W.recoilRecover; G.cam.kickY += rh * 0.5;
  G.cam.shake = Math.min(1.2, G.cam.shake + W.shake * 0.12);
  vmFire(W);
  if ((W.pump || W.bolt) && !admFlag('rapid')) w.nextFire = t + 60 / W.rpm;
  if (w.ammo[W.id] === 0) G.timers.after(0.25, () => { if (G.w === w && w.ammo[W.id] === 0 && curWeaponId() === W.id) startReload(); });
}

function localMelee(heavy) {
  const w = G.w, m = G.me, t = now();
  const W = WEAPONS.knife;
  w.nextFire = t + (heavy ? 0.9 : 0.42);
  vmMelee(heavy);
  if (heavy) playSfx('knife_swing', { vol: 0.85, rate: 0.82 }); else playAny([VM.kSide > 0 ? 'knife_swing' : 'knife_slash2', 'knife_swing'], { vol: 0.8, rate: rand(1.0, 1.15) });
  mapMelee(heavy);
  netToHost({ t: 'melee', hv: heavy ? 1 : 0 });
  // find target in front
  const cam = R.camera, fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
  let best = null, bd = 1e9;
  const range = heavy ? W.lunge : W.range;
  for (const q of G.players.values()) {
    if (q.id === G.localId || !q.alive || !q.vis) continue;
    const to = new V3(q.vis.x - cam.position.x, q.vis.y + 1.1 - cam.position.y, q.vis.z - cam.position.z);
    const d = to.length(); if (d > range + 0.6) continue;
    const dot = to.normalize().dot(fwd);
    if (dot < (heavy && d > W.range ? 0.93 : 0.7)) continue;
    if (!lineOfSight(cam.position.x, cam.position.y, cam.position.z, q.vis.x, q.vis.y + 1.1, q.vis.z)) continue;
    if (d < bd) { bd = d; best = q; }
  }
  if (best && heavy && bd > W.range) {
    // lunge toward target
    const dx = best.vis.x - m.pos.x, dz = best.vis.z - m.pos.z, L = Math.hypot(dx, dz) || 1;
    m.vel.x = dx / L * 16; m.vel.z = dz / L * 16;
    playSfx('whoosh', { vol: 0.5 });
  }
  w.meleePending = { t: t + (heavy ? 0.16 : 0.09), heavy, target: best ? best.id : null };
}
function resolveMelee() {
  const w = G.w, mp = w.meleePending; if (!mp || now() < mp.t) return;
  w.meleePending = null;
  const q = mp.target && G.players.get(mp.target);
  if (!q || !q.alive || !q.vis) { kWallHit(mp.heavy); return; }
  const cam = R.camera.position;
  const d = Math.hypot(q.vis.x - cam.x, q.vis.z - cam.z);
  if (d > (mp.heavy ? WEAPONS.knife.heavyRange + 0.6 : WEAPONS.knife.range + 0.5)) return;
  // backstab: attacker behind victim
  const vf = new V3(-Math.sin(q.vis.yaw), 0, -Math.cos(q.vis.yaw));
  const toV = new V3(q.vis.x - G.me.pos.x, 0, q.vis.z - G.me.pos.z).normalize();
  const back = vf.dot(toV) > 0.5;
  const dmg = (mp.heavy || back ? WEAPONS.knife.heavy : WEAPONS.knife.dmg) * (admFlag('dmg') ? 10 : 1);
  netToHost({ t: 'melee', v: q.id, d: dmg, hv: mp.heavy || back ? 1 : 0 });
  const hp = new V3(q.vis.x, q.vis.y + 1.2, q.vis.z);
  const kill = dmg >= (q.hp || 100);
  kFleshHit(q, toV, mp.heavy, kill, back);
  hudHitmarker(kill || dmg >= 100 ? 'kill' : 'hit');
  hudDamageNumber(hp, dmg, false);
  playSfx('hitmarker', { vol: 0.6, pitchVar: 0 });
}

function vfovFromH(h, aspect) { return 2 * Math.atan(Math.tan(h * Math.PI / 360) / aspect) * 180 / Math.PI; }

function localUpdate(dt) {
  if (!G.w) G.w = newWeaponState();
  const m = G.me, w = G.w, K = G.keys, t = now();
  const cam = G.cam;
  // ---------- look ----------
  const W = curW();
  const adsZoom = 1 + (1 / (W.adsFov || 1) - 1) * w.adsT;
  const sensK = 0.0022 * SETTINGS.sens * (w.adsT > 0.3 ? SETTINGS.adsSens / adsZoom : 1);
  if (!G.paused && !G.chatOpen && !Intro.on) {
    m.yaw -= G.mdx * sensK;
    m.pitch = clamp(m.pitch - G.mdy * sensK * (SETTINGS.invertY ? -1 : 1), -1.5, 1.5);
  }
  // ---------- prop hunt hider: third-person prop controls ----------
  const meP = G.players.get(G.localId);
  if (isPH() && meP && meP.role === 'H' && G.alive) {
    phHiderUpdate(dt, !G.paused && !G.chatOpen && G.match.state === 'live' && !admFrozen());
    localCommonTail(dt);
    return;
  }
  // ---------- movement input ----------
  const seekerBlind = isPH() && meP && meP.role === 'S' && PH.phase === 'prep' && !admFlag('noblind');
  const active = !G.paused && !G.chatOpen && G.alive && G.match.state === 'live' && !seekerBlind && !admFrozen() && !dfLocked() && !Intro.on;
  const k = c => active && !!K[c];
  const fwd = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0);
  const right = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
  if (!k('KeyW')) G.autoSprint = false;
  const crouchHeld = k('KeyC') || (G.kbLocked && (k('ControlLeft') || k('ControlRight')));
  const crouchPressed = crouchHeld && !G.prevCrouch; G.prevCrouch = crouchHeld;
  const jumpHeld = k('Space'), jumpPressed = jumpHeld && !G.prevJump; G.prevJump = jumpHeld;
  const wantAds = active && G.mouse.r && !W.melee && !W.nade && !w.reloading || (active && G.mouse.r && W.ammoKind === 'shell');
  const firing = active && G.mouse.l;
  if (firing || wantAds) w.sprintLock = 0.15;
  w.sprintLock -= dt;
  const adr = t < G.adrUntil ? 1.12 : 1;
  const inp = {
    fwd, right, jump: jumpPressed, jumpHeld, sprint: (k('ShiftLeft') || k('ShiftRight') || G.autoSprint) && !(W.scope && w.adsT > 0.5), crouchHeld, crouchPressed,
    speedMul: W.speed * adr, ads: wantAds && w.adsT > 0.3, noSprint: w.sprintLock > 0 || (w.reloading && false),
  };
  inp.speedMul *= admSpeed();
  if (isDF() && DF.myAct && G.alive) inp.crouchHeld = true;
  if (G.alive) {
    admMove(m, inp, dt);
    for (const e of m.events) {
      if (e === 'step') stepSound(m.pos.x, m.pos.y, m.pos.z, { vol: m.sprinting ? 0.32 : 0.22 });
      else if (e === 'jump') { playSfx('footstep' + randi(1, 4), { vol: 0.3, rate: 0.9 }); vmLand(-4); }
      else if (e === 'slide') { playSfx('slide', { vol: 0.6 }); cam.shake = Math.min(1, cam.shake + 0.15); }
      else if (e === 'slideJump') playSfx('whoosh', { vol: 0.3 });
      else if (e === 'mantle') { playSfx('land', { vol: 0.4, rate: 1.2 }); vmLand(6); }
      else if (e && e.land) {
        if (e.land > 6) { playSfx('land', { vol: clamp(e.land / 14, 0.25, 0.8) }); cam.land.kick(-Math.min(e.land, 16) * 0.09); vmLand(e.land); }
      }
    }
  }
  // ---------- weapon ----------
  if (G.alive && w) {
    w.adsT = damp(w.adsT, wantAds && !m.sprinting && w.switchP > 0.5 ? 1 : 0, 3.2 / Math.max(0.05, W.adsTime), dt);
    if (w.switchP < 1) w.switchP = Math.min(1, w.switchP + dt / 0.3);
    w.bloom = Math.max(0, w.bloom - dt * W.hip * 1.5);
    // reload progress
    if (w.reloading) {
      w.reloadT += dt;
      const p = w.reloadT / w.reloadDur;
      if (W.ammoKind === 'shell') {
        if (p >= 1) {
          w.ammo[W.id]++; playSfx('mag_in', { vol: 0.6, rate: 1.15 });
          if (w.ammo[W.id] >= W.mag || !w.shellLoop) { w.reloading = false; w.shellLoop = false; playSfx('shotgun_pump', { vol: 0.6, delay: 0.1 }); VM.pumpT = -0.1; }
          else w.reloadT = 0;
        }
      } else {
        if (p > 0.18 && w.snd === 0) { w.snd = 1; playSfx('mag_out', { vol: 0.7 }); }
        if (p > 0.62 && w.snd === 1) { w.snd = 2; playSfx('mag_in', { vol: 0.8 }); }
        if (p > 0.82 && w.snd === 2) { w.snd = 3; if (w.wasEmpty || W.bolt) playSfx('bolt', { vol: 0.6 }); }
        if (p >= 1) { w.ammo[W.id] = W.mag; w.reloading = false; HUD.lastAmmo = ''; }
      }
    }
    if (active) {
      if (G.queued) { const q = G.queued; G.queued = null; q(); }
      const canAct = w.switchP >= 0.9 && !m.mantle;
      if (firing && canAct && t >= w.nextFire) {
        if (m.sprinting) { w.nextFire = t + 0.08; }
        else if (W.auto || admFlag('rapid') || !w.latched) { localFire(); if (!W.auto && !admFlag('rapid')) w.latched = true; }
      }
      if (!firing && !(W.melee && G.mouse.r)) w.latched = false;
      // knife heavy (right click)
      if (W.melee && G.mouse.r && canAct && t >= w.nextFire && !w.rLatched) { w.rLatched = true; localMelee(true); }
      if (W.nade && G.mouse.r && canAct && t >= w.nextFire && !w.rLatched) { w.rLatched = true; dfThrow(W, true); }
      if (!G.mouse.r) w.rLatched = false;
      resolveMelee();
      // quick-melee return
      if (w.quick && t > w.quick.until && !w.meleePending) { const back = w.quick.slot; w.quick = null; switchSlot(back); w.switchP = 0.4; }
    }
    // sniper hold breath / sway
    if (W.scope && w.adsT > 0.85) {
      const holding = (K.ShiftLeft || K.ShiftRight) && w.breath > 0;
      if (holding) w.breath = Math.max(0, w.breath - dt); else w.breath = Math.min(4, w.breath + dt * 0.8);
      const sway = holding ? 0.15 : 1;
      m.yaw += Math.sin(t * 1.3) * 0.0009 * sway * 60 * dt;
      m.pitch += Math.cos(t * 1.7) * 0.0007 * sway * 60 * dt;
    }
  }
  // ---------- camera ----------
  cam.kickP = damp(cam.kickP, 0, 9, dt); cam.kickY = damp(cam.kickY, 0, 9, dt);
  cam.land.update(dt); cam.flinch.update(dt);
  cam.shake = Math.max(0, cam.shake - dt * 3.5);
  const c = R.camera;
  if (G.alive) {
    const eyeTarget = m.pos.y + m.eye;
    cam.eyeY = Math.abs(eyeTarget - cam.eyeY) > 1.2 ? eyeTarget : damp(cam.eyeY, eyeTarget, 18, dt);
    if (eyeTarget < cam.eyeY - 0.6) cam.eyeY = eyeTarget + 0.6;
    const sh = cam.shake * cam.shake * 0.04;
    c.position.set(m.pos.x + rand(-sh, sh), cam.eyeY + cam.land.x + rand(-sh, sh), m.pos.z + rand(-sh, sh));
    const strafe = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
    cam.roll = damp(cam.roll, -strafe * 0.012 + (m.sliding ? 0.06 : 0) + (m.mantle ? 0.04 : 0), 8, dt);
    c.rotation.set(m.pitch + cam.kickP + cam.flinch.x * 0.01, m.yaw + cam.kickY, cam.roll + cam.flinch.x * 0.005);
    // fov
    let f = SETTINGS.fov * (m.sprinting ? 1.07 : 1) * (m.sliding ? 1.1 : 1);
    const vf = vfovFromH(f, innerWidth / innerHeight) / adsZoom;
    cam.fov = damp(cam.fov, vf, 12, dt);
    if (Math.abs(c.fov - cam.fov) > 0.01) { c.fov = cam.fov; c.updateProjectionMatrix(); }
    updateVM({ dt, moveSpeed: m.hSpeed(), ground: m.ground, sprint: m.sprinting, slide: m.sliding, ads: w.adsT > 0.5 && wantAds, mouseDX: G.mdx, mouseDY: G.mdy, reloading: w.reloading, reloadP: w.reloadT / w.reloadDur, switchP: w.switchP, strafe, fireHeld: firing, hidden: false });
    // HUD
    const spreadPx = (lerp(W.hip, W.ads, w.adsT) + W.moveSpread * clamp(m.hSpeed() / 6, 0, 1) + (m.ground ? 0 : 0.035) + w.bloom) * innerHeight / (2 * Math.tan(c.fov * Math.PI / 360));
    G.xhT = (G.xhT || 0) + 1;
    if (G.xhT % 3 === 0) { _v1.set(0, 0, -1).applyQuaternion(c.quaternion); const tr = traceShot(c.position.x, c.position.y, c.position.z, _v1.x, _v1.y, _v1.z, 120, G.localId, false); document.getElementById('xh').classList.toggle('enemy', !!tr.player); }
    hudCrosshair(spreadPx, (w.adsT > 0.6 && !W.melee && W.id !== 'shotgun') || m.sprinting, W.melee);
    $('scope').style.display = W.scope && w.adsT > 0.85 ? 'block' : 'none';
    hudAmmo(W, w.ammo[W.id], w.slots, w.cur);
    $('reloadHint').style.opacity = !W.melee && w.ammo[W.id] <= Math.floor(W.mag * 0.25) && !w.reloading ? 1 : 0;
    $('reloadHint').textContent = w.ammo[W.id] === 0 ? (w.reloading ? 'RELOADING' : 'RELOAD [R]') : 'LOW AMMO';
  } else if (G.deadInfo && !dfSpectate(dt)) {
    // death cam: rise above the body and look at the killer
    const d = G.deadInfo, tt = clamp((t - d.t) / 1.2, 0, 1), e = smooth(tt);
    const killer = G.players.get(d.killer);
    const kp = killer && killer.id !== G.localId ? (killer.vis || (killer.id === G.localId ? null : null)) : null;
    const back = new V3(Math.sin(d.yaw), 0, Math.cos(d.yaw));
    c.position.set(d.pos.x + back.x * 3.5 * e, d.pos.y + 1.6 + 2.6 * e, d.pos.z + back.z * 3.5 * e);
    const look = kp ? new V3(kp.x, kp.y + 1.2, kp.z) : d.pos.clone();
    const tgt = d.pos.clone().lerp(look, kp ? smooth(clamp((t - d.t - 0.6) / 1, 0, 1)) * 0.6 : 0);
    _m4.lookAt(c.position, tgt, _v1.set(0, 1, 0));
    _q1.setFromRotationMatrix(_m4);
    c.quaternion.slerp(_q1, 1 - Math.exp(-6 * dt));
    if (Math.abs(c.fov - 70) > 0.1) { c.fov = damp(c.fov, 70, 4, dt); c.updateProjectionMatrix(); }
    const left = Math.max(0, (isPH() ? 4 : 3.2) - (t - d.t));
    $('dTimer').textContent = G.match.state !== 'live' ? '' : isDF() ? 'Out for this round — next round soon' : isPH() ? (PH.phase === 'hunt' ? `Respawning as a SEEKER in ${Math.ceil(left)}` : 'Next round soon…') : `Respawning in ${Math.ceil(left)}`;
  }
  localCommonTail(dt);
}
// HUD/audio/network work shared by the FPS and prop-hider updates
function localCommonTail(dt) {
  const m = G.me, c = R.camera, me = G.players.get(G.localId);
  const hpMax = me ? hpMaxOf(me) : 100;
  hudHealth(G.alive ? G.hp / hpMax * 100 : 0, isDF() ? null : myProfile().name, G.alive ? G.hp : 0);
  $('vig').style.opacity = clamp(Math.max(HUD.vig, G.alive ? (1 - G.hp / hpMax) * 0.9 - 0.15 : 0), 0, 1);
  hudStreaks(me?.streak || 0);
  // low health: a soft heartbeat (faster the lower you are)
  if (G.alive && G.hp > 0 && G.hp < 30) { G.hbT = (G.hbT || 0) - dt; if (G.hbT <= 0) { G.hbT = 0.55 + G.hp / 30 * 0.5; playAny(['heartbeat', 'heart'], { vol: 0.35, pitchVar: 0 }); } } else G.hbT = 0;
  setListener(c.position.x, c.position.y, c.position.z, G.alive ? m.yaw : c.rotation.y);
  phHud(); dfHud(dt); admTick(dt);
  // ---------- send state ----------
  G.sendAcc += dt;
  if (Net.mode === 'client' && G.alive && G.sendAcc >= 1 / 30) {
    G.sendAcc = 0;
    netToHost({ t: 'st', s: [r2(m.pos.x), r2(m.pos.y), r2(m.pos.z), r3(m.yaw), r3(m.pitch), localFlags(), WEAPON_IDX.indexOf(curWeaponId()), r3(PH.pyaw)] });
  }
  if (Net.mode === 'host') { if (me) me.ping = 0; }
  G.mdx = 0; G.mdy = 0;
}

// ============================================================
//  enter / leave
// ============================================================
function enterGame() {
  if (G.mode === 'play') return;
  G.mode = 'play';
  $('menu').classList.add('hidden');
  ['mHost', 'mJoin', 'mManual'].forEach(id => $(id).classList.add('hidden'));
  hudShow(true);
  clearGore(); Fx.clear();
  disposeMenuScene(); musicSet(false); setAtmosphere((MAPS[World.mapId] || MAPS.school).atmos); $('attract').classList.add('hidden');
  XPRUN.total = 0; XPRUN.items = {};
  G.alive = false; G.deadInfo = null; G.killCount = 0;
  introStart(G.match.mode, World.mapId, Net.mode === 'client' ? 3.4 : 4.2);
  if (ADM.unlocked && Object.values(ADM.f).some(Boolean)) setTimeout(admSync, 900);
  $('roomchip').textContent = Net.code ? `ROOM ${Net.code}` : (Net.mode === 'host' && Net.links.size === 0 ? 'PRACTICE' : '');
  if (!G.noLockOnce) requestLock();
}
function leaveGame(silent) {
  netShutdown();
  for (const p of G.players.values()) { if (p.char) p.char.dispose(); phDisposeRemote(p); admDisposeRemote(p); }
  G.players.clear();
  phClearLocalMesh(); phClearAll(); admReset(); PH.phase = 'none'; dfClearAll(); clearNades(); introAbort(); celClear(); sprayClearAll();
  G.msgQ = null; G.loading = false; G.timers.clear(); G.match.state = 'live'; G.sbHeld = false;
  G.radarUntil = 0; G.adrUntil = 0; if (R.flashLight) R.flashLight.intensity = 0; $('flashFx').style.opacity = '0'; DF.flashUntil = 0;
  setWorld('school', 'ffa');
  clearGore(); Fx.clear();
  G.mode = 'menu'; G.alive = false; G.deadInfo = null;
  hudShow(false);
  ['death', 'sb', 'endS', 'mPause', 'clickToPlay'].forEach(id => $(id).classList.add('hidden'));
  if (document.pointerLockElement) document.exitPointerLock();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  showMenu();
}
