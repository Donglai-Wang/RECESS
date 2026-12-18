// ============================================================
//  RECESS — defusal.js : 5v5 bomb defusal ("DEFUSAL")
//   Rounds: freeze/buy → live → (planted) → post.  First squad to N rounds wins; sides swap at half.
//   Economy: kill rewards per weapon, win/loss bonuses, plant/defuse bonuses.
// ============================================================
const TEAM = {
  A: { name: 'ATTACKERS', short: 'ATK', col: 0xff8c42, css: '#ff9a52', dark: '#a8521a' },
  D: { name: 'DEFENDERS', short: 'DEF', col: 0x3a86ff, css: '#5b9dff', dark: '#1d4fa3' },
};
const DF = {
  phase: 'none', t: 0, round: 0, toWin: 7, half: 6, score: { 1: 0, 2: 0 }, side: { 1: 'A', 2: 'D' }, loss: { 1: 0, 2: 0 },
  roundTime: 115, freezeTime: 9, bombTime: 40, plantTime: 3.2, defuseTime: 7, kitTime: 3.6, buyTime: 25,
  bomb: { st: 'none' }, acts: new Map(), drops: new Map(), nextDrop: 1, smokes: [], dirty: false, beat: 0, over: false,
  // client side
  inv: null, money: 0, myAct: null, actP: 0, beepT: 0, bombMesh: null, dropMeshes: new Map(), spec: null, buyOpen: false, lastInv: null, carrier: null,
};
const isDF = () => G.match.mode === 'df';
const teamOf = p => (p && p.team) || 'A';
function dispColor(p) { return isDF() && p && p.team ? TEAM[p.team].col : p ? p.color : 0xffffff; }
function dfDefaultInv() { return { p: null, s: 'pistol', n: { frag: 0, flash: 0, smoke: 0 }, armor: 0, helmet: false, kit: false }; }
function dfSquadOfSide(side) { return DF.side[1] === side ? 1 : 2; }
function dfInBuyZone(team, x, z) { const b = World.buyZones && World.buyZones[team]; return !!b && x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]; }
function dfSiteAt(x, y, z) { for (const s of World.sites || []) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s; return null; }
function dfCanBuy(p, st) { return (DF.phase === 'freeze' || (DF.phase === 'live' && DF.roundTime - DF.t < DF.buyTime)) && p.alive && st && dfInBuyZone(p.team, st.x, st.z); }

// ============================================================
//  HOST
// ============================================================
function dfInit(opts) {
  DF.toWin = opts.dfWin || 7; DF.half = DF.toWin - 1; DF.round = 0; DF.score = { 1: 0, 2: 0 }; DF.side = { 1: 'A', 2: 'D' }; DF.loss = { 1: 0, 2: 0 };
  DF.phase = 'warmup'; DF.t = 4; DF.over = false; DF.bomb = { st: 'none' }; DF.acts.clear(); DF.drops.clear(); DF.smokes.length = 0;
  for (const p of G.players.values()) { p.squad = 0; p._dfm = 0; p.inv = null; p.survived = false; }
  for (const p of [...G.players.values()].sort((a, b) => (a.isBot ? 1 : 0) - (b.isBot ? 1 : 0))) dfAssign(p);
  DF.dirty = true;
}
function dfAssign(p) {
  if (!p.squad) {
    const n1 = [...G.players.values()].filter(q => q.squad === 1).length, n2 = [...G.players.values()].filter(q => q.squad === 2).length;
    p.squad = n1 < n2 ? 1 : n2 < n1 ? 2 : (Math.random() < 0.5 ? 1 : 2);
  }
  p.team = DF.side[p.squad];
  if (!p._dfm) { p._dfm = 1; p.money = ECON.start; }
  p.inv = p.inv || dfDefaultInv();
  p.assists = p.assists | 0; p.mvps = p.mvps | 0; p.score = p.score | 0; p.plants = p.plants | 0; p.defuses = p.defuses | 0;
  p.alive = false;
  G.rosterDirty = true;
}
function dfStartRound() {
  DF.round++;
  DF.phase = 'freeze'; DF.t = DF.freezeTime; G.match.timeLeft = DF.t;
  DF.acts.clear(); DF.smokes.length = 0; DF.spawnIdx = { A: 0, D: 0 };
  for (const id of [...DF.drops.keys()]) netBroadcast({ t: 'drop', rm: id });
  DF.drops.clear();
  const ps = [...G.players.values()];
  for (const p of ps) {
    p.team = DF.side[p.squad] || p.team;
    if (!p.survived || !p.inv) p.inv = dfDefaultInv();
    if (p.team !== 'D') p.inv.kit = false;
    p.survived = false; p.roundKills = 0; p.dmgBy = new Map(); p.flashUntil = 0; p.alive = false;
    if (p.brain) { p.brain.dgoal = null; p.brain.dhold = false; p.brain.df = null; p.brain.flashUntil = 0; }
  }
  const atk = ps.filter(p => p.team === 'A');
  DF.bomb = { st: 'carried', c: atk.length ? pick(atk).id : null };
  DF.plan = null; DF.defPlan = null; DF.retakeFlash = false;
  for (const p of ps.sort(() => Math.random() - 0.5)) hostSpawn(p);
  for (const p of ps) dfSendInv(p);
  DF.dirty = true; G.rosterDirty = true;
  dfBroadcast();
  netBroadcast({ t: 'dfmsg', k: 'round', r: DF.round, last: DF.round === DF.half || DF.score[1] === DF.toWin - 1 || DF.score[2] === DF.toWin - 1 });
}
function dfSpawnPoint(p) {
  const tl = World.teamSpawns && World.teamSpawns[p.team], list = tl && tl.length ? tl : World.spawns;
  const i = DF.spawnIdx[p.team]++ % list.length;
  return list[i];
}
function dfSendInv(p) { if (!p.isBot) netSendTo(p.id, { t: 'inv', inv: JSON.parse(JSON.stringify(p.inv)), m: p.money }); }
function dfBroadcast() {
  DF.dirty = false; DF.beat = 0;
  const b = DF.bomb;
  netBroadcast({ t: 'df', ph: DF.phase, tl: r2(DF.t), r: DF.round, sc: [DF.score[1], DF.score[2]], sd: [DF.side[1], DF.side[2]], tw: DF.toWin, hf: DF.half, b: { st: b.st, c: b.c || null, x: r2(b.x || 0), y: r2(b.y || 0), z: r2(b.z || 0), s: b.s || null, yaw: b.yaw != null ? r3(b.yaw) : null } });
}
function dfAlive(team) { return [...G.players.values()].filter(p => p.team === team && p.alive); }
function dfTick(dt) {
  if (G.match.state !== 'live') return;
  DF.t -= dt; G.match.timeLeft = Math.max(0, DF.t);
  DF.beat += dt; if (DF.beat > 1) DF.dirty = true;
  const ph = DF.phase;
  if (ph === 'warmup') { if (DF.t <= 0) dfStartRound(); }
  else if (ph === 'freeze') { if (DF.t <= 0) { DF.phase = 'live'; DF.t = DF.roundTime; DF.dirty = true; netBroadcast({ t: 'dfmsg', k: 'go' }); } }
  else if (ph === 'live' || ph === 'planted') {
    dfActs(dt);
    dfPickups();
    for (let i = DF.smokes.length - 1; i >= 0; i--) if (G.hostT > DF.smokes[i].until) DF.smokes.splice(i, 1);
    const aA = dfAlive('A').length, aD = dfAlive('D').length;
    const hasA = [...G.players.values()].some(p => p.team === 'A'), hasD = [...G.players.values()].some(p => p.team === 'D');
    if (DF.phase === 'live') {
      if (hasD && aD === 0) dfEndRound('A', 'elim');
      else if (hasA && aA === 0) dfEndRound('D', 'elim');
      else if (DF.t <= 0) dfEndRound('D', 'time');
    } else if (DF.phase === 'planted') {
      if (DF.t <= 0) dfExplode();
      else if (hasD && aD === 0) dfEndRound('A', 'elim');
    }
  } else if (ph === 'post') {
    if (DF.t <= 0) {
      if (DF.over) { DF.phase = 'none'; hostEndMatch(); }
      else if (DF.round === DF.half) { DF.phase = 'half'; DF.t = 6; dfSwapSides(); }
      else dfStartRound();
    }
  } else if (ph === 'half') { if (DF.t <= 0) dfStartRound(); }
  if (DF.dirty) dfBroadcast();
}
function dfSwapSides() {
  DF.side = { 1: DF.side[2], 2: DF.side[1] }; DF.loss = { 1: 0, 2: 0 };
  for (const p of G.players.values()) { p.team = DF.side[p.squad]; p.money = ECON.start; p.inv = dfDefaultInv(); p.survived = false; dfSendInv(p); }
  G.rosterDirty = true; DF.dirty = true;
  netBroadcast({ t: 'dfmsg', k: 'half' });
}
// ---- planting / defusing (validated every tick) ----
function dfActs(dt) {
  for (const [pid, a] of DF.acts) {
    const p = G.players.get(pid), s = p && hostState(p);
    let ok = p && p.alive && s && (s.speed || 0) < 1.6;
    if (ok && a.k === 'plant') ok = DF.phase === 'live' && DF.bomb.c === pid && !!dfSiteAt(s.x, s.y, s.z);
    if (ok && a.k === 'defuse') ok = DF.phase === 'planted' && p.team === 'D' && Math.hypot(s.x - DF.bomb.x, s.z - DF.bomb.z) < 2.2 && Math.abs(s.y - DF.bomb.y) < 1.8;
    if (!ok) { DF.acts.delete(pid); netBroadcast({ t: 'dfact', id: pid, k: a.k, on: 0 }); continue; }
    a.p += dt;
    const need = a.k === 'plant' ? DF.plantTime : (p.inv.kit ? DF.kitTime : DF.defuseTime);
    if (a.p >= need) {
      DF.acts.delete(pid);
      if (a.k === 'plant') dfPlant(p, s); else dfDefuse(p);
    }
  }
}
function dfHostAct(p, k, on) {
  if (!on) { if (DF.acts.has(p.id)) { DF.acts.delete(p.id); netBroadcast({ t: 'dfact', id: p.id, k, on: 0 }); } return; }
  if (DF.acts.has(p.id)) return;
  if (k === 'defuse' && [...DF.acts.values()].some(a => a.k === 'defuse')) return;
  DF.acts.set(p.id, { k, p: 0 });
  netBroadcast({ t: 'dfact', id: p.id, k, on: 1, kit: p.inv && p.inv.kit ? 1 : 0 });
}
function dfPlant(p, s) {
  const site = dfSiteAt(s.x, s.y, s.z);
  DF.phase = 'planted'; DF.t = DF.bombTime;
  // set it down half a metre in front of the planter, on whatever floor is there
  const yaw = s.yaw || 0;
  let bx = s.x - Math.sin(yaw) * 0.5, bz = s.z - Math.cos(yaw) * 0.5;
  if (!spaceFree(bx, s.y + 0.1, bz, 0.25, 0.4) || !dfSiteAt(bx, s.y, bz)) { bx = s.x; bz = s.z; }
  const fy = floorHeight(bx, bz, 0.2, s.y + 0.6), by = fy > -100 && fy > s.y - 1.5 ? fy : s.y;
  DF.bomb = { st: 'planted', x: bx, y: by, z: bz, yaw, s: site ? site.n : '?', planter: p.id, c: null };
  p.money = Math.min(ECON.max, p.money + ECON.plant); p.plants++; p.score += 2; dfSendInv(p);
  DF.dirty = true; G.rosterDirty = true;
  netBroadcast({ t: 'dfmsg', k: 'planted', s: DF.bomb.s, id: p.id });
  for (const q of G.players.values()) if (q.brain) q.brain.hear(s.x, s.y, s.z);
}
function dfDefuse(p) {
  DF.bomb.st = 'defused'; p.money = Math.min(ECON.max, p.money + ECON.defuse); p.defuses++; p.score += 2; dfSendInv(p);
  netBroadcast({ t: 'dfmsg', k: 'defused', id: p.id });
  dfEndRound('D', 'defuse', p);
}
function dfExplode() {
  const b = DF.bomb; b.st = 'exploded';
  netBroadcast({ t: 'dfmsg', k: 'boom', x: r2(b.x), y: r2(b.y), z: r2(b.z) });
  for (const q of [...G.players.values()]) {
    if (!q.alive) continue;
    const s = hostState(q); if (!s) continue;
    const d = Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z);
    if (d > 22) continue;
    const dmg = 460 * Math.pow(1 - d / 22, 1.7) * (q.inv && q.inv.armor > 0 ? 0.65 : 1);
    if (dmg < 1 || (q.adm && q.adm.god)) continue;
    q.hp -= dmg;
    if (q.hp <= 0) dfKillPlain(q, 'bomb', { x: b.x, z: b.z });
    else netSendTo(q.id, { t: 'hurt', v: q.id, a: q.id, d: Math.round(dmg), hp: Math.round(q.hp), from: [r2(b.x), r2(b.z)] });
  }
  dfEndRound('A', 'bomb', G.players.get(b.planter));
}
// death without a killer (bomb, fall…)
function dfKillPlain(q, w, from) {
  q.hp = 0; q.alive = false; q.deaths++;
  const s = hostState(q);
  const dir = s && from ? [r2(s.x - from.x), 0, r2(s.z - from.z)] : [0, 0, 1];
  netBroadcast({ t: 'kill', v: q.id, k: q.id, w, p: 'torso', g: 'gib', dir, hs: 0, dist: 0, ks: 0, mk: 0, khp: 0 });
  dfOnDeath(q);
  G.rosterDirty = true;
}
function dfEndRound(w, why, hero) {
  if (DF.phase === 'post' || DF.phase === 'half') return;
  DF.acts.clear();
  const wq = dfSquadOfSide(w), lq = wq === 1 ? 2 : 1, l = w === 'A' ? 'D' : 'A';
  DF.score[wq]++;
  DF.phase = 'post'; DF.t = 6.5;
  const winCash = why === 'bomb' ? ECON.winBomb : why === 'defuse' ? 3500 : why === 'time' ? ECON.winTime : ECON.winElim;
  const lossCash = Math.min(ECON.lossMax, ECON.lossBase + ECON.lossStep * DF.loss[lq]) + (l === 'A' && (DF.bomb.st === 'planted' || DF.bomb.st === 'defused') ? ECON.plantTeam : 0);
  DF.loss[wq] = Math.max(0, DF.loss[wq] - 1); DF.loss[lq] = Math.min(4, DF.loss[lq] + 1);
  for (const p of G.players.values()) {
    if (p.team === w) p.money = Math.min(ECON.max, p.money + winCash);
    else if (!(why === 'time' && p.alive)) p.money = Math.min(ECON.max, p.money + lossCash);
    if (p.alive) p.survived = true;
    dfSendInv(p);
  }
  // MVP: the hero of the objective, else most kills on the winning side
  let mvp = hero && hero.team === w ? hero : null, mvpWhy = why === 'defuse' ? 'defused the bomb' : why === 'bomb' ? 'planted the bomb' : '';
  if (!mvp) {
    const cands = [...G.players.values()].filter(p => p.team === w).sort((a, b) => (b.roundKills | 0) - (a.roundKills | 0));
    mvp = cands[0]; if (mvp) mvpWhy = `${mvp.roundKills | 0} elimination${(mvp.roundKills | 0) === 1 ? '' : 's'}`;
  }
  if (mvp) { mvp.mvps = (mvp.mvps | 0) + 1; mvp.score += 1; }
  DF.over = DF.score[wq] >= DF.toWin;
  G.rosterDirty = true; DF.dirty = true;
  netBroadcast({ t: 'dfend', w, why, mvp: mvp ? mvp.id : null, mw: mvpWhy, sc: [DF.score[1], DF.score[2]], over: DF.over ? 1 : 0, cash: [winCash, lossCash] });
}
// on any death in Defusal
function dfOnDeath(v) {
  v.alive = false; v.respawnAt = null;
  const s = hostState(v);
  if (s && v.team === 'D' && DF.phase === 'live') dfDefCallout(s);
  if (s) {
    const w = v.inv.p || (v.inv.s !== 'pistol' ? v.inv.s : null);
    if (w) dfSpawnDrop(w, s.x, s.y, s.z);
    if (DF.bomb.st === 'carried' && DF.bomb.c === v.id) {
      const bx = s.x + rand(-0.4, 0.4), bz = s.z + rand(-0.4, 0.4), fy = floorHeight(bx, bz, 0.2, s.y + 0.5);
      DF.bomb = { st: 'dropped', x: bx, y: fy > -100 ? fy : Math.max(0, s.y), z: bz, c: null };
      DF.dirty = true; netBroadcast({ t: 'dfmsg', k: 'dropped' });
    }
  }
  const act = DF.acts.get(v.id);
  if (act) { DF.acts.delete(v.id); netBroadcast({ t: 'dfact', id: v.id, k: act.k, on: 0 }); }
  v.inv = dfDefaultInv(); v.survived = false;
}
function dfSpawnDrop(w, x, y, z) {
  const id = DF.nextDrop++;
  const fl = Math.max(0, floorHeight(x, z, 0.2, y + 0.5));
  const d = { id, w, x: x + rand(-0.5, 0.5), y: fl, z: z + rand(-0.5, 0.5) };
  DF.drops.set(id, d);
  netBroadcast({ t: 'drop', a: [id, w, r2(d.x), r2(d.y), r2(d.z)] });
}
function dfPickups() {
  for (const p of G.players.values()) {
    if (!p.alive) continue;
    const s = hostState(p); if (!s) continue;
    if (DF.bomb.st === 'dropped' && p.team === 'A' && Math.hypot(s.x - DF.bomb.x, s.z - DF.bomb.z) < 1.3 && Math.abs(s.y - DF.bomb.y) < 1.6) {
      DF.bomb = { st: 'carried', c: p.id }; DF.dirty = true; netBroadcast({ t: 'dfmsg', k: 'pickup', id: p.id });
    }
    if (p.brain && !p.inv.p) for (const d of DF.drops.values()) if (WEAPONS[d.w].slot === 0 && Math.hypot(s.x - d.x, s.z - d.z) < 1.3) { dfDoPickup(p, d); break; }
  }
}
function dfDoPickup(p, d) {
  const W = WEAPONS[d.w]; if (!W) return;
  const s = hostState(p);
  const slotKey = W.slot === 0 ? 'p' : 's';
  const old = p.inv[slotKey];
  if (old && s && (slotKey === 'p' || old !== 'pistol')) dfSpawnDrop(old, s.x, s.y, s.z);
  p.inv[slotKey] = d.w;
  DF.drops.delete(d.id); netBroadcast({ t: 'drop', rm: d.id });
  if (p.brain) dfBotLoadout(p);
  dfSendInv(p);
}
function dfBuy(p, it) {
  const st = hostState(p);
  if (!dfCanBuy(p, st)) return;
  const inv = p.inv, price = ECON.price;
  let cost = 0;
  if (WEAPONS[it] && !WEAPONS[it].nade) {
    const W = WEAPONS[it]; cost = price[it] ?? 9999;
    if (p.money < cost) return;
    const key = W.slot === 0 ? 'p' : 's';
    if (inv[key] === it) return;
    if (inv[key] && inv[key] !== 'pistol' && st) dfSpawnDrop(inv[key], st.x, st.y, st.z);
    inv[key] = it;
  } else if (NADES.includes(it)) {
    cost = price[it]; const max = it === 'flash' ? 2 : 1;
    const total = inv.n.frag + inv.n.flash + inv.n.smoke;
    if (p.money < cost || inv.n[it] >= max || total >= 4) return;
    inv.n[it]++;
  } else if (it === 'kevlar') {
    if (inv.armor >= 100) return; cost = price.kevlar; if (p.money < cost) return; inv.armor = 100;
  } else if (it === 'helmet') {
    if (inv.helmet && inv.armor >= 100) return;
    cost = inv.armor >= 100 ? price.helmet : price.kevlar + price.helmet; if (p.money < cost) return; inv.armor = 100; inv.helmet = true;
  } else if (it === 'kit') {
    if (p.team !== 'D' || inv.kit) return; cost = price.kit; if (p.money < cost) return; inv.kit = true;
  } else return;
  p.money -= cost;
  if (p.brain) dfBotLoadout(p);
  dfSendInv(p); G.rosterDirty = true;
}
function dfHostMsg(msg, p) {
  if (msg.t === 'buy') { const it = String(msg.it); if (hasOwn(ECON.price, it)) dfBuy(p, it); }
  else if (msg.t === 'act') dfHostAct(p, msg.k === 'defuse' ? 'defuse' : 'plant', !!msg.on);
  else if (msg.t === 'pickup') { const d = DF.drops.get(msg.id | 0), s = hostState(p); if (d && s && p.alive && Math.hypot(s.x - d.x, s.z - d.z) < 2.2) dfDoPickup(p, d); }
  else if (msg.t === 'dropw') {
    const s = hostState(p); if (!p.alive || !s) return;
    const key = msg.k === 's' ? 's' : 'p'; const w = p.inv[key];
    if (!w) return;
    p.inv[key] = null;
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    dfSpawnDrop(w, s.x + fx * 1.4, s.y, s.z + fz * 1.4); dfSendInv(p);
  }
  else if (msg.t === 'nade') {
    const k = msg.k; if (!NADES.includes(k) || !p.alive || !p.inv || p.inv.n[k] <= 0) return;
    const s = hostState(p); if (!s || !Array.isArray(msg.o) || !Array.isArray(msg.v)) return;
    const o = msg.o.slice(0, 3).map(Number), v = msg.v.slice(0, 3).map(Number);
    if (o.length < 3 || v.length < 3 || !o.concat(v).every(Number.isFinite)) return;
    if (Math.hypot(o[0] - s.x, o[1] - s.y - 1.4, o[2] - s.z) > 2.5) return;
    const sp = Math.hypot(v[0], v[1], v[2]); if (sp > 22) { const k2 = 22 / sp; v[0] *= k2; v[1] *= k2; v[2] *= k2; }
    p.inv.n[k]--; dfSendInv(p);
    netBroadcast({ t: 'nadefx', id: p.id, k, o: o.map(r2), v: v.map(r2) });
  }
}
// money and inventory synced into player fields → roster
function dfRosterExtra(p) { return isDF() ? { team: p.team, squad: p.squad, money: p.money | 0, assists: p.assists | 0, mvps: p.mvps | 0, plants: p.plants | 0, defuses: p.defuses | 0, alive: p.alive } : {}; }

// ---- damage in Defusal: armor, assists, money ----
function dfArmorDamage(v, dmg, part, w) {
  const inv = v.inv; if (!inv || inv.armor <= 0) return dmg;
  if (part === 'head' && !inv.helmet) return dmg;
  const pen = ECON.pen[w] ?? 0.7;
  const toHp = dmg * pen, toArmor = (dmg - toHp) * 0.5;
  inv.armor -= toArmor;
  if (inv.armor < 0) { const extra = -inv.armor; inv.armor = 0; inv.helmet = false; return toHp + extra * 2; }
  return toHp;
}
function dfOnHit(v, a, dmg) { if (!v.dmgBy) v.dmgBy = new Map(); v.dmgBy.set(a.id, (v.dmgBy.get(a.id) || 0) + dmg); }
function dfOnKill(v, a, w) {
  a.roundKills = (a.roundKills | 0) + 1; a.score += 2;
  a.money = Math.min(ECON.max, a.money + (ECON.reward[w] ?? 300)); dfSendInv(a);
  if (v.dmgBy) for (const [id, d] of v.dmgBy) if (id !== a.id && d >= 40) { const q = G.players.get(id); if (q && q.team !== v.team) { q.assists++; q.score += 1; netSendTo(q.id, { t: 'dfmsg', k: 'assist', n: v.name }); } }
  if (a.roundKills === 5) netBroadcast({ t: 'dfmsg', k: 'ace', id: a.id });
  dfOnDeath(v);
}

// ============================================================
//  BOTS
// ============================================================
function dfBotLoadout(p) {
  const b = p.brain; if (!b) return;
  const w = p.inv.p || p.inv.s || 'pistol';
  if (b.weapon !== w) { b.weapon = w; b.ammo = WEAPONS[w].mag; b.reloadT = 0; }
}
function dfBotBuy(p) {
  const team = p.team, m = () => p.money, buy = it => dfBuy(p, it);
  const rifle = team === 'A' ? 'ar' : 'sentinel';
  if (m() >= 4750 + 1000 && Math.random() < 0.18) { buy('sniper'); buy('helmet'); }
  else if (m() >= 2700 + 1000) { buy(Math.random() < 0.15 ? 'hawk' : rifle); buy('helmet'); }
  else if (m() >= 1250 + 650) { buy(pick(['smg', 'wasp', 'shotgun', 'kestrel'])); buy('kevlar'); }
  else if (m() >= 700 + 650 && DF.round > 1) { buy(Math.random() < 0.5 ? 'deadeye' : 'viper'); }
  else if (DF.round === 1 || DF.round === DF.half + 1) { if (Math.random() < 0.5) buy('kevlar'); else buy('viper'); }
  if (team === 'D' && m() >= 400) buy('kit');
  for (const n of ['smoke', 'flash', 'frag']) if (m() >= 900 && Math.random() < 0.6) buy(n);
  dfBotLoadout(p);
}
const V3o = (a) => ({ x: a[0], y: a[1], z: a[2] });
function dfPlanAttack() {
  const site = Math.random() < 0.5 ? 'A' : 'B';
  const K = World.dfBot[site];
  DF.plan = { site, t0: G.hostT, routes: K.approach.map((r, i) => i) };
  return DF.plan;
}
function dfBotUpdate(b, dt) {
  const p = b.p, m = b.m, K = World.dfBot; if (!K) { b.update(dt); return; }
  b.df = b.df || { stage: 0, wait: rand(0.5, 4), route: null, holdSpot: null, bought: false, nadeT: rand(4, 12) };
  const S = b.df;
  if (DF.phase === 'freeze') {
    if (!S.bought) { S.bought = true; dfBotBuy(p); }
    m.step(dt, { fwd: 0, right: 0, speedMul: 0 }); return;
  }
  if (DF.phase === 'post' || DF.phase === 'half') { b.dgoal = null; b.update(dt); return; }
  const bomb = DF.bomb;
  const site = bomb.st === 'planted' ? World.dfBot[bomb.s] : null;
  const st = hostState(p);
  b.dhold = false; b.walk = false; b.dcrouch = false; b.busy = DF.acts.has(p.id);
  if (p.team === 'A') {
    const plan = DF.plan || dfPlanAttack();
    const SK = K[plan.site];
    if (bomb.st === 'dropped' && dfNearestAttacker(bomb) === p) { b.dgoal = V3o([bomb.x, bomb.y, bomb.z]); }
    else if (bomb.st === 'planted') {
      if (!S.post || S.postSite !== bomb.s) { S.post = V3o(pick(site.post)); S.postSite = bomb.s; }
      b.dgoal = S.post; b.dwatch = Math.atan2(-(bomb.x - S.post.x), -(bomb.z - S.post.z)) + Math.PI;
    } else {
      if (S.route === null) S.route = randi(0, SK.approach.length - 1);
      const route = SK.approach[S.route];
      if (G.hostT - plan.t0 < S.wait) { b.dgoal = null; b.dhold = true; }
      else if (S.stage < route.length) {
        if (!S.off) { const a = rand(0, TAU), r = rand(0.4, 1.6); S.off = [Math.cos(a) * r, Math.sin(a) * r]; }
        b.dgoal = V3o(route[S.stage]);
        if (spaceFree(b.dgoal.x + S.off[0], b.dgoal.y + 0.1, b.dgoal.z + S.off[1], 0.4, 1.6)) { b.dgoal.x += S.off[0]; b.dgoal.z += S.off[1]; }
        const last = S.stage === route.length - 1, near = Math.hypot(st.x - b.dgoal.x, st.z - b.dgoal.z) < 1.6;
        if (last && near && route.length > 1) {
          // stack up at the entry and go in together
          plan.ready = plan.ready || new Set(); plan.ready.add(p.id);
          const aliveA = dfAlive('A').length;
          const go = !DF_TUNE.exec || plan.exec || plan.ready.size >= Math.min(DF_TUNE.groupMin, aliveA) || G.hostT - plan.t0 > 34 || DF.t < 55;
          if (go) { if (!plan.exec) { plan.exec = G.hostT; if (DF_TUNE.util) dfBotExecute(SK, plan.site); } S.stage++; }
          else { b.dhold = true; const sc = World.sites.find(q => q.n === plan.site); if (sc) b.dwatch = Math.atan2(-(sc.cx - st.x), -(sc.cz - st.z)); }
        } else if (near) S.stage++;
        b.walk = last && Math.hypot(st.x - b.dgoal.x, st.z - b.dgoal.z) < 10 && !plan.exec;
      } else if (bomb.c === p.id) {
        if (!S.plantSpot) S.plantSpot = V3o(pick(SK.plant));
        b.dgoal = S.plantSpot;
        const inSite = dfSiteAt(st.x, st.y, st.z);
        if (inSite && Math.hypot(st.x - S.plantSpot.x, st.z - S.plantSpot.z) < 1.6 && !b.visible) { b.dhold = true; b.dcrouch = true; dfHostAct(p, 'plant', true); }
        else if (b.visible) dfHostAct(p, 'plant', false);
      } else {
        if (!S.cover) S.cover = V3o(pick(SK.hold.concat(SK.post)));
        b.dgoal = S.cover; b.dwatch = null;
      }
    }
  } else {
    // defenders: hold a site, rotate on noise, retake + defuse after a plant
    if (!S.holdSpot) {
      DF.defPlan = DF.defPlan || { A: 0, B: 0, mid: 0 };
      const want = DF.defPlan.A <= DF.defPlan.B ? 'A' : 'B';
      const goMid = DF.defPlan.mid === 0 && Math.random() < 0.4 && K.mid;
      if (goMid) { DF.defPlan.mid++; S.holdSpot = V3o(pick(K.mid)); S.holdSite = 'mid'; S.watch = Math.PI; }
      else { DF.defPlan[want]++; const hl = dfDeepHolds(want); S.holdSpot = V3o(hl[(DF.defPlan[want] - 1) % hl.length]); S.holdSite = want; S.watch = dfChokeWatch(want, S.holdSpot); }
      S.dcrouch = Math.random() < 0.35;
    }
    if (bomb.st === 'planted') {
      const d = Math.hypot(st.x - bomb.x, st.z - bomb.z);
      const defuser = dfNearestDefender(bomb);
      const someoneDefusing = [...DF.acts.entries()].some(([id, a]) => a.k === 'defuse' && id !== p.id);
      if (defuser !== p && someoneDefusing && site && d < 14) {
        // cover the defuser: hold a post spot watching away from the bomb
        if (!S.cover || S.coverSite !== bomb.s) { S.cover = V3o(pick(site.post.concat(site.hold))); S.coverSite = bomb.s; }
        b.dgoal = S.cover; b.dwatch = Math.atan2(-(S.cover.x - bomb.x), -(S.cover.z - bomb.z));
      } else {
        b.dgoal = V3o([bomb.x, bomb.y, bomb.z]);
        // retake together: wait ~18 m out for a second defender unless time is short
        const aliveD = dfAlive('D'), close = aliveD.filter(q => { const s2 = hostState(q); return s2 && Math.hypot(s2.x - bomb.x, s2.z - bomb.z) < 20; }).length;
        if (d > 14 && d < 20 && DF.t > 20 && aliveD.length > 1 && close < 2 && !b.visible) { b.dhold = true; b.dwatch = Math.atan2(-(bomb.x - st.x), -(bomb.z - st.z)); }
        else if (d < 20 && !DF.retakeFlash && p.inv && p.inv.n.flash > 0 && !b.visible) {
          DF.retakeFlash = true;
          const tx = bomb.x - st.x, tz = bomb.z - st.z, L = Math.max(1, Math.hypot(tx, tz)), sp = clamp(L * 0.9, 6, 17);
          dfHostMsg({ t: 'nade', k: 'flash', o: [r2(st.x), r2(st.y + 1.5), r2(st.z)], v: [r2(tx / L * sp), 6, r2(tz / L * sp)] }, p);
        }
        b.walk = d < 10 && d > 3 && DF.t > 14 && !b.visible;
        if (d < 1.6 && !b.visible) { b.dhold = true; b.dcrouch = true; dfHostAct(p, 'defuse', true); }
        else if (b.visible) dfHostAct(p, 'defuse', false);
      }
    } else {
      // rotate toward heard fights near a site
      if (b.heard && G.hostT - b.heard.t < 3 && !S.rotated) {
        for (const sn of ['A', 'B']) { const s = World.sites.find(q => q.n === sn); if (s && Math.hypot(b.heard.x - s.cx, b.heard.z - s.cz) < 18 && S.holdSite !== sn && Math.random() < 0.5) { S.holdSpot = V3o(pick(K[sn].hold)); S.holdSite = sn; S.rotated = true; S.watch = dfChokeWatch(sn, S.holdSpot); } }
      }
      S.moveT = (S.moveT || rand(9, 16)) - dt;
      if (S.moveT <= 0 && S.holdSite && World.dfBot[S.holdSite] && !b.visible) {
        S.moveT = rand(9, 16);
        const hs = World.dfBot[S.holdSite].hold || [];
        if (hs.length > 1 && Math.random() < 0.6) { S.holdSpot = V3o(pick(hs)); S.watch = dfChokeWatch(S.holdSite, S.holdSpot); }
      }
      b.dgoal = S.holdSpot;
      b.dwatch = S.watch ?? Math.PI;
      b.dcrouch = !!S.dcrouch;
      // re-check a different entrance every few seconds
      S.lookT = (S.lookT || rand(3, 6)) - dt;
      if (S.lookT <= 0 && S.holdSite && World.dfBot[S.holdSite]) { S.lookT = rand(4, 8); S.watch = dfChokeWatch(S.holdSite, S.holdSpot, true); }
    }
  }
  // utility: throw a grenade toward where enemies were seen
  S.nadeT -= dt;
  if (S.nadeT <= 0 && b.lastSeen && !b.visible && p.inv) {
    S.nadeT = rand(8, 16);
    const k = p.inv.n.frag > 0 ? 'frag' : p.inv.n.flash > 0 ? 'flash' : p.inv.n.smoke > 0 ? 'smoke' : null;
    if (k) {
      const tx = b.lastSeen.x - st.x, tz = b.lastSeen.z - st.z, L = Math.max(1, Math.hypot(tx, tz));
      const sp = clamp(L * 0.9, 6, 17);
      dfHostMsg({ t: 'nade', k, o: [r2(st.x), r2(st.y + 1.5), r2(st.z)], v: [r2(tx / L * sp), 4.5, r2(tz / L * sp)] }, p);
    }
  }
  if (b.dhold && b.visible) b.dhold = false;
  b.update(dt);
}
// direction a defender should watch: an entrance (choke) of the site they hold, preferring visible ones
function dfChokeWatch(site, spot, random) {
  const K = World.dfBot[site]; if (!K || !K.approach) return Math.PI;
  let chokes = K.approach.map(r => r[Math.min(1, r.length - 1)]);
  const vis = chokes.filter(c => lineOfSight(spot.x, spot.y + 1.6, spot.z, c[0], c[1] + 1.2, c[2]));
  if (vis.length) chokes = vis;
  let c = random ? pick(chokes) : chokes.reduce((a, b) => Math.hypot(a[0] - spot.x, a[2] - spot.z) < Math.hypot(b[0] - spot.x, b[2] - spot.z) ? a : b);
  return Math.atan2(-(c[0] - spot.x), -(c[2] - spot.z));
}
// a defender died near a site: the others hear the callout and some rotate there
function dfDeepHolds(site) {
  const K = World.dfBot[site], sc = (World.sites || []).find(q => q.n === site), sp = World.teamSpawns && World.teamSpawns.A;
  if (!K || !sc || !sp || !sp.length) return K.hold;
  const ax = sp.reduce((a, s) => a + s[0], 0) / sp.length, az = sp.reduce((a, s) => a + s[2], 0) / sp.length, dc = Math.hypot(sc.cx - ax, sc.cz - az);
  const deep = K.hold.filter(h => Math.hypot(h[0] - ax, h[2] - az) >= dc - 2);
  return deep.length >= 2 ? deep : K.hold;
}
function dfDefCallout(s) {
  const site = (World.sites || []).find(q => Math.hypot(s.x - q.cx, s.z - q.cz) < 24); if (!site) return;
  const K = World.dfBot && World.dfBot[site.n]; if (!K) return;
  for (const q of dfAlive('D')) {
    if (!q.brain || !q.brain.df) continue;
    const S = q.brain.df; if (S.holdSite === site.n) continue;
    if (Math.random() < (S.holdSite === 'mid' ? 0.8 : 0.55)) G.timers.after(rand(1, 3), () => {
      if (!q.alive || DF.phase !== 'live') return;
      S.holdSpot = V3o(pick(K.hold.concat(K.post || []))); S.holdSite = site.n; S.rotated = true; S.watch = dfChokeWatch(site.n, S.holdSpot);
    });
  }
}
// bot tuning knobs (exposed for balance simulations)
const DF_TUNE = { exec: true, util: true, holdReact: 0.6, groupMin: 3 };
function dfNearestDefender(bomb) {
  let best = null, bd = 1e9;
  for (const q of G.players.values()) if (q.team === 'D' && q.alive && q.brain) { const s = hostState(q); const d = Math.hypot(s.x - bomb.x, s.z - bomb.z); if (d < bd) { bd = d; best = q; } }
  return best;
}
// attackers entering a site: smoke the far side, flash over the top
function dfBotExecute(SK, siteName) {
  const sc = World.sites.find(q => q.n === siteName); if (!sc) return;
  // defenders elsewhere hear the utility and rotate in
  const K = World.dfBot[siteName];
  for (const q of dfAlive('D')) {
    if (!q.brain || !q.brain.df) continue;
    const S = q.brain.df; if (S.holdSite === siteName) continue;
    if (Math.random() < (S.holdSite === 'mid' ? 0.85 : 0.6)) G.timers.after(rand(1.5, 4.5), () => {
      if (!q.alive || DF.phase !== 'live' || !K) return;
      S.holdSpot = V3o(pick(K.hold.concat(K.post || []))); S.holdSite = siteName; S.rotated = true; S.watch = dfChokeWatch(siteName, S.holdSpot);
    });
  }
  const throwers = dfAlive('A').filter(q => q.brain && q.inv);
  let delay = 0;
  for (const k of ['smoke', 'flash']) {
    const q = throwers.find(t => t.inv.n[k] > 0); if (!q) continue;
    G.timers.after(delay, () => {
      if (!q.alive) return; const st = hostState(q); if (!st) return;
      const tx = sc.cx - st.x + rand(-2, 2), tz = sc.cz - st.z + rand(-2, 2), L = Math.max(1, Math.hypot(tx, tz)), sp = clamp(L * 0.9, 6, 17);
      dfHostMsg({ t: 'nade', k, o: [r2(st.x), r2(st.y + 1.5), r2(st.z)], v: [r2(tx / L * sp), k === 'flash' ? 6 : 4.5, r2(tz / L * sp)] }, q);
    });
    delay += 0.7;
  }
}
function dfNearestAttacker(bomb) {
  let best = null, bd = 1e9;
  for (const q of G.players.values()) if (q.team === 'A' && q.alive && q.brain) { const s = hostState(q); const d = Math.hypot(s.x - bomb.x, s.z - bomb.z); if (d < bd) { bd = d; best = q; } }
  return best;
}

// ============================================================
//  GRENADES (simulated identically on every peer)
// ============================================================
const NADE_LIST = [];
function smokeBlocks(ax, ay, az, bx, by, bz) {
  const list = Net.mode === 'host' ? DF.smokes : [];
  for (const s of list) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz || 1;
    const t = clamp(((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / L2, 0, 1);
    const px = ax + dx * t - s.x, py = ay + dy * t - s.y, pz = az + dz * t - s.z;
    if (px * px + py * py * 0.6 + pz * pz < s.r * s.r) return true;
  }
  return false;
}
function spawnNade(msg) {
  const k = msg.k, col = k === 'frag' ? 0x4b6b3a : k === 'flash' ? 0xd9dde4 : 0x6f7a63;
  const mesh = new THREE.Mesh(k === 'frag' ? new THREE.SphereGeometry(0.07, 10, 8) : new THREE.CylinderGeometry(0.055, 0.055, 0.17, 10), toonMat(col));
  mesh.castShadow = true; R.scene.add(mesh);
  NADE_LIST.push({ k, id: msg.id, p: new V3(msg.o[0], msg.o[1], msg.o[2]), v: new V3(msg.v[0], msg.v[1], msg.v[2]), t: 0, fuse: WEAPONS[k].fuse, mesh, spin: rand(8, 16), bounces: 0 });
}
function updateNades(dt) {
  for (let i = NADE_LIST.length - 1; i >= 0; i--) {
    const n = NADE_LIST[i];
    n.t += dt;
    const steps = 2, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      n.v.y -= 16 * h;
      const len = n.v.length() * h;
      if (len > 1e-5) {
        const dx = n.v.x / (len / h), dy = n.v.y / (len / h), dz = n.v.z / (len / h);
        const hit = rayWorld(n.p.x, n.p.y, n.p.z, dx, dy, dz, len + 0.06);
        if (hit) {
          n.p.x += dx * Math.max(0, hit.t - 0.06); n.p.y += dy * Math.max(0, hit.t - 0.06); n.p.z += dz * Math.max(0, hit.t - 0.06);
          const vn = n.v.x * hit.nx + n.v.y * hit.ny + n.v.z * hit.nz;
          n.v.x -= 2 * vn * hit.nx; n.v.y -= 2 * vn * hit.ny; n.v.z -= 2 * vn * hit.nz;
          n.v.multiplyScalar(hit.ny > 0.7 ? 0.4 : 0.55);
          if (hit.ny > 0.7) { n.v.x *= 0.7; n.v.z *= 0.7; }
          if (Math.abs(vn) > 2.5 && n.bounces++ < 6) playAny(['grenade_bounce', 'impact_metal'], { pos: [n.p.x, n.p.y, n.p.z], vol: 0.45, rate: rand(0.9, 1.15), range: 16, minGap: 0.05 });
        } else n.p.addScaledVector(n.v, h);
      }
    }
    n.mesh.position.copy(n.p); n.mesh.rotation.x += n.spin * dt * (n.v.length() > 0.5 ? 1 : 0); n.mesh.rotation.z += n.spin * 0.6 * dt * (n.v.length() > 0.5 ? 1 : 0);
    if (n.t >= n.fuse) { R.scene.remove(n.mesh); n.mesh.geometry.dispose(); n.mesh.material.dispose(); NADE_LIST.splice(i, 1); detonate(n); }
  }
  updateSmokes(dt);
}
const SMOKES = [];
function detonate(n) {
  const P = n.p, me = G.me, cam = R.camera.position;
  const d = Math.hypot(P.x - cam.x, P.y - cam.y, P.z - cam.z);
  if (n.k === 'frag') {
    playSfx('explosion', { pos: [P.x, P.y, P.z], vol: 1, range: 45 });
    for (let i = 0; i < 70; i++) spawnP(P.x, P.y + 0.2, P.z, rand(-9, 9), rand(2, 12), rand(-9, 9), rand(0.3, 0.9), rand(0.06, 0.16), pick([0xffd23f, 0xff8c42, 0xff5a3c, 0xfff1b0]), 12, 1.5, 2);
    for (let i = 0; i < 26; i++) spawnP(P.x, P.y + 0.4, P.z, rand(-3, 3), rand(1, 4), rand(-3, 3), rand(0.8, 1.6), rand(0.3, 0.6), pick([0x5b5650, 0x6e6860, 0x4a4540]), -1, 2.5, 0);
    R.flashLight.position.set(P.x, P.y + 1, P.z); R.flashLight.intensity = 5;
    if (d < 20) G.cam.shake = Math.min(1.5, G.cam.shake + (20 - d) / 12);
    if (Net.mode === 'host') {
      const thrower = G.players.get(n.id);
      for (const q of [...G.players.values()]) {
        if (!q.alive || !thrower) continue;
        const s = hostState(q); if (!s) continue;
        const dd = Math.hypot(s.x - P.x, s.y + 1 - P.y, s.z - P.z);
        if (dd > WEAPONS.frag.radius) continue;
        let dmg = WEAPONS.frag.dmg * Math.pow(1 - dd / WEAPONS.frag.radius, 1.3);
        if (!lineOfSight(P.x, P.y + 0.3, P.z, s.x, s.y + 1.0, s.z)) dmg *= 0.35;
        if (q === thrower) dmg *= 0.5;
        if (q === thrower) { if (!(q.adm && q.adm.god)) { q.hp -= dmg; if (q.hp <= 0) { if (isDF()) dfKillPlain(q, 'frag', P); else { q.hp = 1; } } } continue; }
        hostApplyDamage(q, thrower, dmg, 'torso', 'frag', dd, null, dmg > 70 ? 'gib' : null);
      }
    }
  } else if (n.k === 'flash') {
    playAny(['flashbang', 'explosion'], { pos: [P.x, P.y, P.z], vol: 0.8, range: 45, pitchVar: 0 });
    for (let i = 0; i < 30; i++) spawnP(P.x, P.y, P.z, rand(-6, 6), rand(-2, 6), rand(-6, 6), rand(0.15, 0.35), rand(0.04, 0.08), 0xffffff, 0, 2, 2);
    R.flashLight.position.set(P.x, P.y + 0.5, P.z); R.flashLight.intensity = 9;
    if (G.alive && lineOfSight(cam.x, cam.y, cam.z, P.x, P.y + 0.1, P.z) && d < 32) {
      const f = new V3(0, 0, -1).applyQuaternion(R.camera.quaternion);
      const to = new V3(P.x - cam.x, P.y - cam.y, P.z - cam.z).normalize();
      const face = clamp((f.dot(to) + 0.35) / 1.35, 0.12, 1), amt = face * clamp(1 - d / 32, 0, 1);
      dfFlash(0.4 + 3.4 * amt, amt);
    }
    if (Net.mode === 'host') for (const q of G.players.values()) {
      if (!q.brain || !q.alive) continue;
      const m = q.brain.m, e = m.pos.y + m.eye, dd = Math.hypot(m.pos.x - P.x, e - P.y, m.pos.z - P.z);
      if (dd > 28 || !lineOfSight(m.pos.x, e, m.pos.z, P.x, P.y + 0.1, P.z)) continue;
      const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), dot = (fx * (P.x - m.pos.x) + fz * (P.z - m.pos.z)) / Math.max(0.5, dd);
      const thr = n.id && G.players.get(n.id), mate = thr && thr !== q && thr.team === q.team; // teammates know it's coming and look away
      // bots that hear the grenade land sometimes turn away in time (like players do)
      const dodge = !mate && Math.random() < 0.35 ? 0.3 : 1;
      q.brain.flashUntil = G.hostT + (dot > 0.6 ? 1.3 : dot > 0.15 ? 0.6 : 0.2) * (1 - dd / 28) * (mate ? 0.25 : 1) * dodge;
      if (dodge * (dot > 0.15 ? 1 : 0) > 0.5) q.brain.visible = false;
    }
  } else if (n.k === 'smoke') {
    playAny(['smoke_hiss', 'whoosh'], { pos: [P.x, P.y, P.z], vol: 0.9, range: 25 });
    const fl = Math.max(0, floorHeight(P.x, P.z, 0.3, P.y + 0.3));
    makeSmoke(P.x, fl, P.z, 0);
    if (Net.mode === 'host') DF.smokes.push({ x: P.x, y: fl + 1.4, z: P.z, r: 3.8, until: G.hostT + 16.5 });
  }
}
// smoke cloud visual (t0 > 0 = already partly elapsed, for late joiners)
function makeSmoke(x, fl, z, t0) {
  {
    const P = { x, z };
    const sm = { x, y: fl + 1.4, z, t: t0, life: 17, sprites: [] };
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.tex.blob, color: pick([0xc9ccd2, 0xbfc3c9, 0xd6d9de]), transparent: true, opacity: 0, depthWrite: false }));
      const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 3.6;
      s.userData = { ox: Math.cos(a) * r, oy: rand(0, 2.8), oz: Math.sin(a) * r, sz: rand(3.2, 4.6), rs: rand(-0.2, 0.2) };
      s.position.set(P.x, fl + 0.4, P.z); s.scale.setScalar(0.5); s.renderOrder = 3;
      R.scene.add(s); sm.sprites.push(s);
    }
    SMOKES.push(sm);
  }
}
function updateSmokes(dt) {
  for (let i = SMOKES.length - 1; i >= 0; i--) {
    const sm = SMOKES[i]; sm.t += dt;
    const grow = smooth(clamp(sm.t / 1.6, 0, 1)), fade = clamp((sm.life - sm.t) / 2.5, 0, 1);
    for (const s of sm.sprites) {
      const u = s.userData;
      s.position.set(sm.x + u.ox * grow, sm.y - 1.0 + u.oy * grow + Math.sin(sm.t * 0.4 + u.ox) * 0.1, sm.z + u.oz * grow);
      s.scale.setScalar(0.5 + u.sz * grow);
      s.material.opacity = 0.93 * fade * Math.min(1, sm.t * 2);
      s.material.rotation += u.rs * dt;
    }
    if (sm.t >= sm.life) { for (const s of sm.sprites) { R.scene.remove(s); s.material.dispose(); } SMOKES.splice(i, 1); }
  }
}
function clearNades() {
  for (const n of NADE_LIST) { R.scene.remove(n.mesh); n.mesh.geometry.dispose(); n.mesh.material.dispose(); } NADE_LIST.length = 0;
  for (const sm of SMOKES) for (const s of sm.sprites) { R.scene.remove(s); s.material.dispose(); } SMOKES.length = 0;
}
function dfFlash(dur, amt) {
  DF.flashUntil = now() + dur; DF.flashDur = dur;
  playSfx('flashring', { vol: 0.4 + amt * 0.6, pitchVar: 0 });
}
