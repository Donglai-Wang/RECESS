// ============================================================
//  RECESS — meta.js : profile, XP & ranks, unlocks, camos, game modes
// ============================================================
const MODES = [
  { id: 'snd', name: 'DEFUSAL', tag: 'ONE LIFE. ONE BOMB. 5v5.', desc: 'Attackers plant the bomb at A or B, defenders stop them. One life per round, buy guns & grenades between rounds, sides swap at half. Bots fill every empty seat.', players: '2–12', icon: '✸', live: true, col: '#ff5a4e' },
  { id: 'ffa', name: 'FREE-FOR-ALL', tag: 'EVERY KID FOR THEMSELF', desc: 'No teams, no mercy. First to the kill limit wins. Bots fill empty seats.', players: '1–12', icon: '✦', live: true, col: '#ffd23f' },
  { id: 'gungame', name: 'GUN GAME', tag: 'EVERY KILL, A NEW GUN', desc: 'Climb a 12-gun ladder — every kill swaps your weapon for the next one. Finish with a knife kill to win. Get knifed and you drop a level.', players: '1–12', icon: '⇪', live: true, col: '#ff8a3d' },
  { id: 'prophunt', name: 'PROP HUNT', tag: 'HIDE AS A DESK. SURVIVE.', desc: 'Hiders turn into school props — desks, cones, trash cans, even a basketball. Seekers hunt them, but every wrong shot costs HP. Caught hiders join the seekers.', players: '2–12', icon: '◈', live: true, col: '#2ec4b6' },

  { id: 'br', name: 'BATTLE ROYALE', tag: 'THE BELL ZONE CLOSES', desc: 'Drop in with nothing, loot lockers, outlast the closing zone. Last kid standing.', icon: '◉', live: false, col: '#8f5cff' },
  { id: 'extract', name: 'EXTRACTION', tag: 'LOOT. FIGHT. GET OUT.', desc: 'Raid the campus for loot, fight other squads, and make it to the school bus before time runs out.', icon: '⬢', live: false, col: '#3a86ff' },
];

const RANKS = [[1, 'FRESHMAN'], [5, 'SOPHOMORE'], [10, 'JUNIOR'], [15, 'SENIOR'], [20, 'CLASS PRESIDENT'], [30, 'VALEDICTORIAN'], [40, 'TEACHER\'S NIGHTMARE'], [50, 'PRINCIPAL']];
const HAT_UNLOCK = { 0: 1, 1: 1, 2: 3, 3: 5, 4: 10, 5: 20, 6: 15, 7: 25 };
const CAMOS = [
  { id: 'none', name: 'Factory', need: 0, dark: null },
  { id: 'jungle', name: 'Jungle', need: 10, dark: 0x3f5a2d, mid: 0x5f7d3a, light: 0x93a85e },
  { id: 'arctic', name: 'Arctic', need: 25, dark: 0xc9d2dc, mid: 0xa7b3c1, light: 0xf2f6fa },
  { id: 'crimson', name: 'Crimson', need: 50, dark: 0x7c1622, mid: 0xb32333, light: 0xe4606a },
  { id: 'gold', name: 'Gold', need: 100, dark: 0xc08a1c, mid: 0xe6b53a, light: 0xfff0a8, shine: true },
];

const PROFILE = { xp: 0, stats: { kills: 0, deaths: 0, hs: 0, matches: 0, wins: 0, best: 0, time: 0, longest: 0, wk: {} }, camo: {} };
try { const p = JSON.parse(localStorage.getItem('recess_profile') || '{}'); Object.assign(PROFILE, p); PROFILE.stats = Object.assign({ kills: 0, deaths: 0, hs: 0, matches: 0, wins: 0, best: 0, time: 0, longest: 0, wk: {} }, p.stats || {}); PROFILE.camo = p.camo || {}; } catch (e) { }
function saveProfile() { try { localStorage.setItem('recess_profile', JSON.stringify(PROFILE)); } catch (e) { } }

const xpForLevel = n => 800 + (n - 1) * 200;          // xp needed to go from n to n+1
function levelInfo(xp = PROFILE.xp) {
  let lv = 1, rem = xp;
  while (lv < 99 && rem >= xpForLevel(lv)) { rem -= xpForLevel(lv); lv++; }
  return { lv, cur: rem, need: xpForLevel(lv), rank: rankOf(lv) };
}
function rankOf(lv) { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lv >= l) r = n; return r; }
const admAll = () => typeof ADM !== 'undefined' && ADM.unlocked;
function hatUnlocked(i) { return admAll() || levelInfo().lv >= (HAT_UNLOCK[i] || 1); }
function camoUnlocked(w, c) { return admAll() || (PROFILE.stats.wk[w] || 0) >= c.need; }
function camoOf(w) { const id = PROFILE.camo[w] || 'none'; return CAMOS.find(c => c.id === id) || CAMOS[0]; }

// session XP ledger shown on the end screen
const XPRUN = { total: 0, items: {} };
function addXP(amount, label) {
  const before = levelInfo().lv;
  PROFILE.xp += amount;
  XPRUN.total += amount; XPRUN.items[label] = (XPRUN.items[label] || 0) + amount;
  const after = levelInfo();
  if (after.lv > before && G.mode === 'play') {
    hudAnnounce(`LEVEL ${after.lv}`, after.rank + unlockText(before, after.lv), null);
    playSfx('kill_confirm', { vol: 0.7, rate: 0.8, pitchVar: 0 });
    const fin = typeof KSKINS !== 'undefined' && KSKINS.find(k => k.lv > before && k.lv <= after.lv);
    if (fin) setTimeout(() => { if (typeof celStamp === 'function') { celStamp('win', 'NEW KNIFE FINISH!', fin.name + ' — equip it in LOADOUT', KSK_TIER[fin.tier], 3.2); confetti(60, 0.5, 1.02); playAny(['confetti_pop'], { vol: 0.5 }); } }, 1800);
  }
  saveProfile();
}
function unlockText(from, to) {
  const hats = Object.entries(HAT_UNLOCK).filter(([i, l]) => l > from && l <= to).map(([i]) => HATS[i]);
  const fins = typeof KSKINS !== 'undefined' ? KSKINS.filter(k => k.lv > from && k.lv <= to).map(k => k.name + ' knife') : [];
  const all = hats.concat(fins);
  return all.length ? ' · unlocked ' + all.join(', ') : '';
}
function statKill(msg) {
  const s = PROFILE.stats;
  s.kills++; if (msg.hs) s.hs++;
  s.wk[msg.w] = (s.wk[msg.w] || 0) + 1;
  s.best = Math.max(s.best, msg.ks || 0);
  s.longest = Math.max(s.longest, msg.dist || 0);
  // camo unlock toast
  for (const c of CAMOS) if (c.need && s.wk[msg.w] === c.need) hudAnnounce(`${c.name.toUpperCase()} CAMO`, `unlocked for the ${WEAPONS[msg.w] ? WEAPONS[msg.w].name : msg.w}`);
  let xp = 100;
  addXP(100, 'Eliminations');
  if (msg.hs) addXP(50, 'Headshots');
  if (msg.mk >= 2) addXP(50 * (msg.mk - 1), 'Multi-kills');
  if (msg.ks >= 3) addXP(25 * Math.min(msg.ks, 10), 'Streaks');
  if (msg.fb || msg.sd || msg.rv) addXP(75, 'Medals');
  if (msg.dist >= 45) addXP(50, 'Medals');
  saveProfile();
}
