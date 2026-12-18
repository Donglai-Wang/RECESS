// ============================================================
//  RECESS — gungame.js : GUN GAME — every kill swaps your gun for the next one on the ladder.
//  Last rung is the knife; a knife kill there wins. Getting knifed costs you a level.
// ============================================================
const GG_LADDER = ['ar', 'sentinel', 'smg', 'wasp', 'shotgun', 'hawk', 'kestrel', 'sniper', 'deadeye', 'viper', 'pistol', 'knife'];
const isGG = () => G.match.mode === 'gg';
function ggLevel(p) { return clamp(p && p.ggLvl | 0, 0, GG_LADDER.length - 1); }
function ggWeapon(p) { return GG_LADDER[ggLevel(p)]; }
// local weapon state for the current rung (gun + knife, or only the knife at the end)
function ggWeaponState() {
  const me = G.players.get(G.localId), w = ggWeapon(me), base = newWeaponStateBase();
  base.slots = w === 'knife' ? ['knife'] : [w, 'knife'];
  base.ammo = {}; for (const s of base.slots) base.ammo[s] = WEAPONS[s].mag;
  base.cur = 0; base.prev = 0;
  return base;
}
function ggBotWeapon(p) { const b = p.brain; if (!b) return; const w = ggWeapon(p); b.weapon = w; b.ammo = WEAPONS[w].mag || 1; b.reloadT = 0; }
// host: called on every kill; returns true when the match is over
function ggOnKill(v, a, w) {
  if (!isGG() || !a || a === v) return false;
  if (w === 'knife' && (v.ggLvl | 0) > 0) { v.ggLvl--; netSendTo(v.id, { t: 'gg', lvl: v.ggLvl, why: 'down', by: a.id }); ggBotWeapon(v); }
  if ((a.ggLvl | 0) >= GG_LADDER.length - 1) {
    if (w === 'knife') { a.ggLvl = GG_LADDER.length; G.rosterDirty = true; hostEndMatch(); return true; }
  } else { a.ggLvl = (a.ggLvl | 0) + 1; netSendTo(a.id, { t: 'gg', lvl: a.ggLvl }); ggBotWeapon(a); }
  G.rosterDirty = true;
  // everyone hears when someone reaches the knife
  if ((a.ggLvl | 0) === GG_LADDER.length - 1) netBroadcast({ t: 'chat', sys: 1, text: `🔪 ${a.name} is on the KNIFE — one stab from winning!` });
  return false;
}
// client: your level changed
function ggClientMsg(msg) {
  const me = G.players.get(G.localId); if (me) me.ggLvl = msg.lvl | 0;
  if (G.alive) { G.w = null; G.w = newWeaponState(); vmEquip(curWeaponId(), myProfile().skin, myVmColor()); G.w.switchP = 0; HUD.lastAmmo = ''; }
  const lvl = Math.min(msg.lvl | 0, GG_LADDER.length - 1), w = GG_LADDER[lvl];
  if (msg.why === 'down') { hudAnnounce('HUMILIATED!', `knifed — back to the ${WEAPONS[w].name}`); playAny(['round_lose', 'bell'], { vol: 0.45, rate: 1.2 }); }
  else if (w === 'knife') { hudAnnounce('KNIFE ROUND', 'one knife kill to win!'); playAny(['airhorn'], { vol: 0.35 }); }
  else { hudAnnounce(`LEVEL ${lvl + 1} / ${GG_LADDER.length}`, `next up: ${WEAPONS[w].name}`); playAny(['coin'], { vol: 0.4, pitchVar: 0 }); }
}
// HUD line for the top bar
function ggLead() {
  const rows = scoreRows(G.players), top = rows[0], me = G.players.get(G.localId);
  return top ? `<b>${escapeHtml(top.name)}</b> LV ${ggLevel(top) + 1} · YOU LV ${ggLevel(me) + 1}/${GG_LADDER.length} · ${WEAPONS[ggWeapon(me)].name}` : '';
}
