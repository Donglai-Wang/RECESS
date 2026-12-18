// ============================================================
//  RECESS — menu.js : title screen, tabbed main menu, 3D showcase, music
// ============================================================
const CZ = -2.5, CX = 3.4; // showcase character spot (beside the fountain)
const MENU = { tab: 'play', attract: true, mode: 'snd', camPos: new V3(20, 9, 10), camTgt: new V3(0, 2, -10), extras: [], gun: null, gunKey: '', fade: 0 };
const TABS = ['play', 'loadout', 'custom', 'career'];
const WDESC = {
  ar: 'Reliable all-rounder. Controllable recoil and solid damage at any range. When in doubt, take the Ranger.',
  smg: 'Blistering fire rate and the fastest handling. Owns hallways and classrooms, falls off at range.',
  shotgun: 'Ten pellets of bad news. One pump deletes anyone within a few metres — and often their limbs too.',
  sniper: 'One shot to the chest, one kill. Headshots end in confetti… or worse. Hold Shift to steady your breath.',
};

function showMenu() {
  G.mode = 'menu';
  setAtmosphere('sunset');
  $('nameIn').value = SETTINGS.name || '';
  refreshMenuChar(); ensureExtras(); admRefreshUi();
  refreshPlayerCard(); renderModes(); renderMapCard(); renderNews(); renderTicker(); menuPrecacheMaps();
  renderWeaponCards(); renderCosmetics();
  VM.root.visible = false;
  if (MENU.attract) { $('attract').classList.remove('hidden'); $('menu').classList.add('hidden'); }
  else { $('menu').classList.remove('hidden'); setTab(MENU.tab); musicSet(true); }
}
function dismissAttract() {
  if (!MENU.attract) return;
  MENU.attract = false;
  resumeAudio();
  playSfx('bell', { vol: 0.45, pitchVar: 0 });
  playSfx('whoosh', { vol: 0.5, rate: 0.8 });
  $('attract').classList.add('out');
  setTimeout(() => $('attract').classList.add('hidden'), 560);
  $('menu').classList.remove('hidden');
  setTab('play');
  const [cp, ct] = menuCamFor('play', now()); MENU.camPos.copy(cp).add(new V3(0.6, 0.5, 2.2)); MENU.camTgt.copy(ct);
  musicSet(true);
}
function setTab(t) {
  MENU.tab = t;
  document.querySelectorAll('#mTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('.mTab').forEach(el => { el.classList.remove('on'); if (el.id === 'tab-' + t) { void el.offsetWidth; el.classList.add('on'); } });
  if (t === 'career') renderCareer();
  if (t === 'loadout') { renderWeaponCards(); renderKnifeChips(); loTab(MENU.loTab || 'gun'); }
  if (t === 'custom') { renderCosmetics(); renderSprayChips(); }
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); }
function modeLive() { const m = MODES.find(m => m.id === MENU.mode); if (m && m.live) return true; toast(`${m ? m.name : 'That mode'} is coming in a future update — Free-For-All is live now.`); playSfx('dry_fire', { vol: 0.5 }); return false; }

// ---------------- player card / career ----------------
function refreshPlayerCard() {
  const li = levelInfo(), prof = myProfile();
  $('pcAv').style.background = hexCss(prof.color);
  $('pcName').textContent = prof.name;
  $('pcRank').textContent = li.rank;
  $('pcXp').style.width = (li.cur / li.need * 100).toFixed(1) + '%';
  $('pcLv').textContent = li.lv;
}
function fmtTime(s) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${m}m` : `${m}m`; }
function renderCareer() {
  const li = levelInfo(), s = PROFILE.stats;
  const nextRank = RANKS.find(([l]) => l > li.lv);
  $('rankBox').innerHTML = `<div class="hexLv">${li.lv}</div><div style="flex:1"><div class="rankName">${li.rank}</div><div class="xpbar"><i style="width:${(li.cur / li.need * 100).toFixed(1)}%"></i></div><div class="rankXp">${li.cur.toLocaleString()} / ${li.need.toLocaleString()} XP${nextRank ? ` · ${nextRank[1]} at level ${nextRank[0]}` : ''}</div></div>`;
  const kd = (s.kills / Math.max(1, s.deaths)).toFixed(2), hsp = s.kills ? Math.round(s.hs / s.kills * 100) + '%' : '—';
  const cells = [['KILLS', s.kills], ['DEATHS', s.deaths], ['K/D', kd], ['HEADSHOTS', s.hs], ['HEADSHOT %', hsp], ['BEST STREAK', s.best], ['MATCHES', s.matches], ['WINS', s.wins], ['LONGEST SHOT', s.longest + ' m'], ['TIME PLAYED', fmtTime(s.time)], ['TOTAL XP', PROFILE.xp.toLocaleString()], ['LEVEL', li.lv]];
  $('statGrid').innerHTML = cells.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  $('mastery').innerHTML = [...PRIMARIES, 'pistol', 'knife'].map(w => {
    const k = s.wk[w] || 0, next = CAMOS.find(c => c.need > k), prev = [...CAMOS].reverse().find(c => c.need <= k);
    const p = next ? (k - (prev ? prev.need : 0)) / (next.need - (prev ? prev.need : 0)) : 1;
    return `<div class="mast"><span class="mn2">${WEAPONS[w].name}</span><div class="bar"><i style="width:${Math.round(p * 100)}%;${!next ? 'background:linear-gradient(90deg,#c08a1c,#fff0a8)' : ''}"></i></div><span class="mk">${k} kills</span></div>`;
  }).join('');
  const ups = [];
  for (const [i, l] of Object.entries(HAT_UNLOCK)) if (l > li.lv) ups.push([l, `<b>${HATS[i]}</b> headgear — level ${l}`]);
  for (const [l, n] of RANKS) if (l > li.lv) ups.push([l, `<b>${n}</b> rank — level ${l}`]);
  ups.sort((a, b) => a[0] - b[0]);
  $('nextUnlocks').innerHTML = (ups.slice(0, 5).map(u => `<li>${u[1]}</li>`).join('')) || '<li>Everything unlocked. Respect.</li>';
}

// ---------------- play tab ----------------
function renderModes() {
  const card = (m, cls) => `<div class="mode ${cls} ${m.id === MENU.mode ? 'on' : ''} ${m.live ? '' : 'lock'}" data-m="${m.id}"><div class="mi" style="background:${m.col}">${m.icon}</div><div><div class="mn">${m.name}</div><div class="mt">${m.tag}</div></div><span class="badge ${m.live ? 'live' : 'soon'}">${m.live ? 'LIVE' : 'SOON'}</span></div>`;
  $('modeList').innerHTML = MODES.filter(m => m.live).map(m => card(m, 'feat')).join('') + '<div class="soonGrid">' + MODES.filter(m => !m.live).map(m => card(m, 'mini')).join('') + '</div>';
  $('modeList').querySelectorAll('.mode').forEach(el => {
    el.onclick = () => { MENU.mode = el.dataset.m; uiClick(); renderModes(); renderMapCard(); const m = MODES.find(m => m.id === MENU.mode); if (!m.live) playSfx('ui_hover', { vol: 0.3, rate: 0.7 }); };
    el.onmouseenter = () => playSfx('ui_hover', { vol: 0.12 });
  });
  const m = MODES.find(m => m.id === MENU.mode);
  $('modeDesc').innerHTML = `${escapeHtml(m.desc)}${m.live ? ` <span style="color:#7bd148;font-weight:800">· ${m.players} players</span>` : ' <span style="color:#8b91a0;font-weight:800">· in development</span>'}`;
  $('bHost').style.filter = m.live ? '' : 'grayscale(1) brightness(.7)';
  $('bPractice').style.opacity = m.live ? '' : '.5';
}
// the map that PRACTICE / HOST will use for the selected mode
function menuModeKey() { return MENU.mode === 'snd' ? 'df' : MENU.mode === 'prophunt' ? 'ph' : MENU.mode === 'gungame' ? 'gg' : 'ffa'; }
function mapsForMode() { const k = menuModeKey(); return Object.keys(MAPS).filter(id => !MAPS[id].modes || MAPS[id].modes.includes(k)); }
function menuMap() { const ok = mapsForMode(); return MENU.map && MENU.mapMode === MENU.mode && ok.includes(MENU.map) ? MENU.map : MENU.mode === 'snd' ? 'portables' : 'school'; }
function renderMapCard() {
  const cv = $('mapCv'), g = cv.getContext('2d'), id = menuMap(), M = MAPS[id];
  const base = HUD.mmCache && HUD.mmCache[id];
  g.clearRect(0, 0, cv.width, cv.height);
  if (base) g.drawImage(base, 0, 0, cv.width, cv.height);
  else { const gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, '#2b2f3c'); gr.addColorStop(1, '#1a1c25'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); }
  if (id === 'school') {
    const S = cv.width / 100, tx = x => (x + 50) * S, tz = z => (z + 45) * S;
    g.font = '900 11px "Arial Black", sans-serif'; g.textAlign = 'center';
    for (const [n, x, z] of [['SCHOOL', 0, -35], ['COURTYARD', 0, -14], ['GYM', 0, 30], ['BUS LOT', -38, 6], ['YARD', 38, 4], ['TOWER', 44, 37]]) {
      g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(n, tx(x) + 1, tz(z) + 1); g.fillStyle = '#ffd23f'; g.fillText(n, tx(x), tz(z));
    }
  }
  g.font = '12px RBang, "Arial Black", sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(cv.width - 118, cv.height - 22, 118, 22);
  g.fillStyle = '#ffd23f'; g.fillText('CLICK TO CHANGE MAP ▸', cv.width - 6, cv.height - 7);
  const n = document.querySelector('.mapName'), sub = document.querySelector('.mapSub');
  if (n) n.textContent = M.name; if (sub) sub.textContent = M.sub || '';
  cv.onclick = () => {
    const ids = mapsForMode(), i = ids.indexOf(id);
    MENU.map = ids[(i + 1) % ids.length]; MENU.mapMode = MENU.mode; uiClick(); renderMapCard();
  };
}
// draw the minimaps of maps we haven't visited yet, once, while the menu idles
function menuPrecacheMaps() {
  if (MENU.mmDone || G.mode !== 'menu') return; MENU.mmDone = true;
  const todo = Object.keys(MAPS).filter(k => !(HUD.mmCache && HUD.mmCache[k]));
  const step = () => {
    if (!todo.length || G.mode !== 'menu' || G.loading) { renderMapCard(); return; }
    const id = todo.shift(), prev = World.mapId, pm = World.propMode;
    try { buildMap(id, 'ffa'); hudMinimapBase(); HUD.mmCache[id] = HUD.mmBase; } catch (e) { console.warn(e); }
    buildMap(prev, pm === 'ph' ? 'ph' : 'ffa'); hudMinimapBase(); HUD.mmCache[prev] = HUD.mmBase;
    setTimeout(step, 400);
  };
  setTimeout(step, 1500);
}
function renderNews() {
  $('pnHead').textContent = `PATCH NOTES · v${VERSION}`;
  $('news').innerHTML = [
    '<b>RECESS 2.0</b> — the big one. Thanks for playing!',
    '<b>NEW MODE: GUN GAME</b> — every kill swaps your gun for the next on a 12-gun ladder; finish with a knife kill. Get knifed, drop a level',
    '<b>Graffiti sprays</b> — press X to tag any wall with your design (pick it in Customize)',
    '<b>New hit & kill sounds</b> — punchy body hits, crisp headshot dings, a kill chime that climbs with every kill in a streak',
    '<b>Real impact sounds</b> — bullets thud into stone, wood, metal and dirt differently · footsteps change on grass, wood and metal',
    '<b>Style medals</b> — AIRBORNE, SLIDE KILL, NO-SCOPE, POINT BLANK, LAST BULLET, COLLATERAL (+XP)',
    '<b>Better deaths</b> — bodies stagger, flail and crumple; blood pools spread',
    '<b>Cleaner outlines</b> — thin and distance-aware, so far-away enemies are easy to see',
    '<b>New loadout screen</b> — primary and knife tabs, big finish tiles with rarity and unlock levels',
    '<b>FUNLAND</b> amusement park, 12 knife finishes with glowing trails, Defusal bomb animations, rebuilt guns & knives',
    '<b>Settings</b> — crosshair colour & size, hit/kill sound volume, outlines on/off',
  ].map(t => `<li>${t}</li>`).join('');
}
function renderTicker() {
  const items = ['FUNLAND: shoot every duck in the shooting gallery for a prize', 'FUNLAND: knife the High Striker pad — heavy swings ring the bell', 'FUNLAND: press E at Madame Zolta\'s machine for your fortune', 'Defusal: save your money on a lost round — the loss bonus grows', 'Smoke the choke, flash the corner, then go', 'Defuse kits cut the defuse from 7 to 3.6 seconds', 'Headshots with the Longbow pop heads like balloons', 'Slide + jump keeps your speed — chain them to fly across the courtyard', 'Hold Space into a ledge to climb containers and walls', '3 kills = RADAR · 6 kills = ADRENALINE', 'Right-click with the knife to lunge-stab from 5 metres', 'Backstabs are instant kills', 'Hide in the gym balcony for a view over the courtyard', 'School Wi-Fi acting up? Phone hotspot fixes almost everything', 'Gold camo: 100 kills with a weapon', 'Prop Hunt: press E while looking at a prop to become it — R locks your rotation', 'Tab = scoreboard · Enter = chat · Esc = room code'];
  $('tickerT').innerHTML = items.concat(items).map(t => `<span>${escapeHtml(t)}</span>`).join('');
}

// ---------------- loadout & customize ----------------
function weaponCardsHTML(sel) {
  const m = v => `<i style="--v:${Math.round(v * 100)}%"></i>`;
  return PRIMARIES.map(id => {
    const W = WEAPONS[id], c = camoOf(id);
    return `<div class="wrow wcard ${id === sel ? 'on' : ''}" data-w="${id}"><div><b>${W.name}</b><small>${W.type}${c.id !== 'none' ? ` · <span style="color:${hexCss(c.mid)}">${c.name}</span>` : ''}</small></div><div class="mini">${m(W.stats.dmg)}${m(W.stats.rate)}${m(W.stats.range)}${m(W.stats.mob)}<span>DMG</span><span>RATE</span><span>RNG</span><span>MOB</span></div></div>`;
  }).join('');
}
// loadout sub-tabs (primary / knife)
function loTab(k) {
  MENU.loTab = k; MENU.showKnife = k === 'knife';
  document.querySelectorAll('.loTabs button').forEach(b => b.classList.toggle('on', b.dataset.lt === k));
  $('loGun').classList.toggle('hidden', k !== 'gun'); $('loKnife').classList.toggle('hidden', k !== 'knife');
  renderLoadoutDetail();
}
function initLoadoutTabs() {
  if (MENU.loInit) return; MENU.loInit = true;
  document.querySelectorAll('.loTabs button').forEach(b => b.onclick = () => { uiClick(); loTab(b.dataset.lt); });
}
function renderWeaponCards() {
  initLoadoutTabs();
  for (const id of ['wcards', 'wcards2']) {
    const el = $(id); if (!el) continue;
    el.innerHTML = weaponCardsHTML(SETTINGS.primary);
    el.querySelectorAll('.wcard').forEach(c => c.onclick = () => {
      SETTINGS.primary = c.dataset.w; saveSettings(); uiClick(); playSfx('bolt', { vol: 0.35 }); MENU.showKnife = false; MENU.loTab = 'gun';
      renderWeaponCards(); renderLoadoutDetail();
      if (G.menuChar) G.menuChar.setWeapon(SETTINGS.primary, true);
    });
  }
}
const KSK_TIER_NAME = ['STANDARD', 'RARE', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC', 'ULTRA'];
function renderKnifeDetail() {
  const K = knifeInfo(SETTINGS.knife), S = kskinInfo(MENU.previewSkin || myKskin()), un = kskinUnlocked(S.id), on = S.id === myKskin(), hx = c => '#' + c.toString(16).padStart(6, '0');
  const g = S.pat === 4 ? `linear-gradient(90deg,${hx(S.c[2])},${hx(S.c[0])},${hx(S.c[1])})` : S.pat === 8 ? `linear-gradient(0deg,${hx(S.c[2])},${hx(S.c[0])} 45%,${hx(S.c[1])})` : `radial-gradient(circle at 30% 40%,${hx(S.c[0])},${hx(S.c[1])} 60%,${hx(S.c[2])})`;
  const fx = [];
  if (S.id !== 'none') fx.push('Animated finish with a moving shine');
  fx.push(S.id === 'none' ? 'Faint white swing trail' : S.fx.glow > 0.4 ? 'Glowing coloured swing trail' : 'Coloured swing trail');
  if (S.fx.hit.length) fx.push('Hit burst in the finish colours' + (S.fx.kind === 'flame' ? ' (green flames)' : S.fx.kind === 'ember' ? ' (embers)' : S.fx.kind === 'ice' ? ' (ice shards)' : ''));
  if (S.fx.glow > 0 || S.tier >= 2) fx.push('Other players see your glowing slash arc');
  $('wDetail').innerHTML = `<div class="wtype">KNIFE · ${K.name}</div><div class="wbig">${S.id === 'none' ? K.name : S.name}</div><div class="rarity" style="--t:${KSK_TIER[S.tier]};margin-top:8px">${KSK_TIER_NAME[S.tier]}</div><div class="big-sw" style="--g:${g}"></div><div class="wdesc">${escapeHtml(K.desc)}</div><div class="fx" style="--t:${KSK_TIER[S.tier]}">${fx.map(f => `<span>${f}</span>`).join('')}</div><div class="note">${on ? '✔ Equipped' : un ? 'Click the tile to equip.' : `🔒 Unlocks at level ${S.lv} — you are level ${levelInfo().lv}.`} Press <kbd>F</kbd> in a match to inspect.</div>`;
}
function renderLoadoutDetail() {
  if (MENU.loTab === 'knife') { renderKnifeDetail(); return; }
  const id = SETTINGS.primary, W = WEAPONS[id], k = PROFILE.stats.wk[id] || 0;
  const bar = (l, v) => `<div class="bl"><span>${l}</span><span>${Math.round(v * 100)}</span></div><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div>`;
  $('wDetail').innerHTML = `<div class="wtype">${W.type.toUpperCase()}</div><div class="wbig">${W.name}</div><div class="wdesc" style="margin-top:8px">${WDESC[id] || WDESC2[id] || ''}</div>${bar('DAMAGE', W.stats.dmg)}${bar('FIRE RATE', W.stats.rate)}${bar('RANGE', W.stats.range)}${bar('MOBILITY', W.stats.mob)}<div class="note">Magazine ${W.mag} · ${W.rpm} RPM · ${k} kills with it</div>`;
  $('camos').innerHTML = CAMOS.map(c => {
    const un = camoUnlocked(id, c), on = camoOf(id).id === c.id;
    const sw = c.dark ? `linear-gradient(135deg,${hexCss(c.light)},${hexCss(c.mid)} 45%,${hexCss(c.dark)})` : 'linear-gradient(135deg,#8a92a0,#565c69 45%,#3a3f4a)';
    return `<div class="camo ${on ? 'on' : ''} ${un ? '' : 'lock'}" data-c="${c.id}" title="${un ? c.name : c.need + ' kills to unlock'}"><i style="background:${sw}"></i>${c.name.toUpperCase()}</div>`;
  }).join('');
  $('camos').querySelectorAll('.camo').forEach(el => el.onclick = () => {
    const c = CAMOS.find(c => c.id === el.dataset.c);
    if (!camoUnlocked(id, c)) { toast(`${c.name}: get ${c.need} kills with the ${W.name} (${k}/${c.need})`); return; }
    PROFILE.camo[id] = c.id; saveProfile(); uiClick(); renderLoadoutDetail(); renderWeaponCards();
    if (G.menuChar) { G.menuChar.opts.camo = PROFILE.camo; G.menuChar.setWeapon(id, true); }
  });
  const next = CAMOS.find(c => c.need > k);
  $('camoNote').textContent = next ? `Next: ${next.name} at ${next.need} kills (${k}/${next.need}).` : 'Gold unlocked. You absolute legend.';
}
function renderCosmetics() {
  $('swatches').innerHTML = JERSEYS.map((c, i) => `<div class="sw ${i === SETTINGS.color ? 'on' : ''}" style="background:${hexCss(c)}" data-i="${i}"></div>`).join('');
  $('swatches').querySelectorAll('.sw').forEach(s => s.onclick = () => { SETTINGS.color = +s.dataset.i; saveSettings(); uiClick(); renderCosmetics(); refreshMenuChar(); refreshPlayerCard(); });
  $('hats').innerHTML = HATS.map((h, i) => { const un = hatUnlocked(i); return `<div class="chip ${i === SETTINGS.hat ? 'on' : ''} ${un ? '' : 'lock'}" data-i="${i}">${h}${un ? '' : `<small>LV ${HAT_UNLOCK[i]}</small>`}</div>`; }).join('');
  $('hats').querySelectorAll('.chip').forEach(s => s.onclick = () => {
    const i = +s.dataset.i;
    if (!hatUnlocked(i)) { toast(`${HATS[i]} unlocks at level ${HAT_UNLOCK[i]}`); return; }
    SETTINGS.hat = i; saveSettings(); uiClick(); renderCosmetics(); refreshMenuChar();
  });
  $('skins').innerHTML = SKINS.map((c, i) => `<div class="sw ${i === SETTINGS.skin ? 'on' : ''}" style="background:${hexCss(c)}" data-i="${i}"></div>`).join('');
  $('skins').querySelectorAll('.sw').forEach(s => s.onclick = () => { SETTINGS.skin = +s.dataset.i; saveSettings(); uiClick(); renderCosmetics(); refreshMenuChar(); });
}

// ---------------- 3D showcase ----------------
function refreshMenuChar() {
  if (G.mode !== 'menu') return;
  if (G.menuChar) G.menuChar.dispose();
  const prof = myProfile();
  G.menuChar = new Character({ color: prof.color, skin: prof.skin, hat: prof.hat, name: '', isLocal: true, camo: PROFILE.camo });
  G.menuChar.setWeapon(SETTINGS.primary || 'ar', true);
}
function ensureExtras() {
  if (MENU.extras.length) return;
  const mk = (path) => {
    const ch = new Character({ color: pick(JERSEYS), skin: pick(SKINS), hat: randi(0, 5), name: '', isLocal: true });
    ch.setWeapon(pick(['ar', 'smg', 'shotgun', 'sniper', 'pistol']), true);
    MENU.extras.push({ ch, path, t: rand(0, 10) });
  };
  mk({ x0: -12, x1: 12, z: -14.5, speed: 2.3 });
  mk({ x0: 5, x1: 13, z: -11.5, speed: 1.6 });
  mk({ idle: true, x: -5.2, z: -5.5, yaw: Math.PI * 0.8 });
  mk({ idle: true, x: 4.4, z: -12.5, yaw: Math.PI * 1.15, crouch: 1 });
  mk({ x0: -16, x1: -6, z: -21, speed: 3.2 });
}
function disposeMenuScene() {
  for (const e of MENU.extras) e.ch.dispose();
  MENU.extras.length = 0;
  if (G.menuChar) { G.menuChar.dispose(); G.menuChar = null; }
  if (MENU.gun) { R.vmScene.remove(MENU.gun); MENU.gun = null; MENU.gunKey = ''; }
}
function menuCamFor(t, time) {
  if (MENU.attract) {
    const a = time * 0.05;
    return [new V3(Math.sin(a) * 25, 15 + Math.sin(time * 0.13) * 1.5, -8 + Math.cos(a) * 25), new V3(0, 1.5, -10)];
  }
  if (t === 'custom') return [new V3(CX - 0.3, 1.5, CZ + 4.3), new V3(CX - 1.0, 1.1, CZ)];
  if (t === 'career') return [new V3(CX + 1.0, 1.75, CZ + 4.7), new V3(CX + 0.25, 1.25, CZ)];
  if (t === 'loadout') return [new V3(CX - 1.6, 2.2, CZ + 6.5), new V3(CX + 0.4, 2.0, CZ - 6)];
  return [new V3(CX + 1.05 + Math.sin(time * 0.15) * 0.25, 1.6 + Math.sin(time * 0.3) * 0.04, CZ + 5.2), new V3(CX - 0.15, 1.2, CZ)];
}
function menuScene(dt) {
  const t = now(), c = R.camera;
  const [p, q] = menuCamFor(MENU.tab, t);
  const k = MENU.attract ? 1 : 1 - Math.exp(-3.2 * dt);
  MENU.camPos.lerp(p, k); MENU.camTgt.lerp(q, k);
  c.position.copy(MENU.camPos); c.lookAt(MENU.camTgt);
  const vf = vfovFromH(MENU.tab === 'custom' && !MENU.attract ? 62 : 72, innerWidth / innerHeight);
  if (Math.abs(c.fov - vf) > 0.05) { c.fov = damp(c.fov, vf, 4, dt); c.updateProjectionMatrix(); }
  if (G.menuChar) {
    const mx = (G.menuMouseX || 0);
    G.menuChar.root.visible = MENU.tab !== 'loadout' || MENU.attract;
    const face = Math.atan2(-(c.position.x - CX), -(c.position.z - CZ));
    G.menuChar.animate({ x: CX, y: 0, z: CZ, yaw: face + mx * 0.5 + Math.sin(t * 0.5) * 0.12, pitch: -0.04 + Math.sin(t * 0.8) * 0.03, crouch: 0, slide: false, speed: 0, ground: true }, dt);
  }
  for (const e of MENU.extras) {
    e.t += dt;
    const P = e.path, ch = e.ch;
    ch.root.visible = MENU.tab !== 'loadout' || MENU.attract;
    if (P.idle) { ch.animate({ x: P.x, y: 0, z: P.z, yaw: P.yaw + Math.sin(e.t * 0.4) * 0.3, pitch: Math.sin(e.t * 0.7) * 0.1, crouch: P.crouch || 0, slide: false, speed: 0, ground: true }, dt); continue; }
    const span = P.x1 - P.x0, per = span / P.speed, ph = (e.t % (per * 2)) / per;
    const dir = ph < 1 ? 1 : -1, x = ph < 1 ? P.x0 + span * ph : P.x1 - span * (ph - 1);
    ch.animate({ x, y: 0, z: P.z, yaw: dir > 0 ? -Math.PI / 2 : Math.PI / 2, pitch: 0, crouch: 0, slide: false, speed: P.speed, ground: true }, dt);
  }
  // rotating weapon showcase (loadout tab) — rendered in the viewmodel layer
  const sid = MENU.showKnife ? 'knife' : SETTINGS.primary;
  const key = sid + ':' + camoOf(sid).id + ':' + knifeSkinId(SETTINGS.knife) + ':' + myKskin();
  if (MENU.tab === 'loadout' && !MENU.attract) {
    if (MENU.gunKey !== key) {
      if (MENU.gun) R.vmScene.remove(MENU.gun);
      const g = buildGun(sid, myProfile().color, camoOf(sid), { knife: SETTINGS.knife, kskin: myKskin() });
      const box = new THREE.Box3().setFromObject(g.root), ctr = box.getCenter(new V3());
      g.root.position.sub(ctr);
      const wrap = new THREE.Group(); wrap.add(g.root);
      const len = box.getSize(new V3()).z;
      wrap.scale.setScalar(0.95 / Math.max(0.5, len));
      MENU.gun = wrap; MENU.gunKey = key; MENU.gunSpin = -2.2;
      R.vmScene.add(wrap);
    }
    MENU.gunSpin = damp(MENU.gunSpin, 0, 3, dt);
    const g = MENU.gun, asp = innerWidth / innerHeight;
    g.visible = true;
    g.position.set(0.1 * asp / 1.78, Math.sin(t * 1.2) * 0.012 + 0.02, -1.05);
    g.rotation.set(0.12 + Math.sin(t * 0.7) * 0.04, Math.PI / 2 + 0.55 + Math.sin(t * 0.45) * 0.35 + MENU.gunSpin, Math.sin(t * 0.6) * 0.03);
  } else if (MENU.gun) MENU.gun.visible = false;
  setListener(c.position.x, c.position.y, c.position.z, 0);
  updateSunFollow(0, -8);
}

// ---------------- music ----------------
const Music = { buf: null, src: null, gain: null, on: false };
function musicInit() {
  if (!Sfx.ctx || typeof MUSIC_DATA === 'undefined' || !MUSIC_DATA.menu) return Promise.resolve();
  const bin = atob(MUSIC_DATA.menu), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  Music.gain = Sfx.ctx.createGain(); Music.gain.gain.value = 0; Music.gain.connect(Sfx.master);
  if (MUSIC_DATA.stinger) { const b2 = atob(MUSIC_DATA.stinger), u2 = new Uint8Array(b2.length); for (let i = 0; i < b2.length; i++) u2[i] = b2.charCodeAt(i); Sfx.ctx.decodeAudioData(u2.buffer).then(b => Sfx.buffers.stinger = b).catch(() => { }); }
  return Sfx.ctx.decodeAudioData(u.buffer).then(b => { Music.buf = b; if (Music.on) musicSet(true, true); }).catch(() => { });
}
function musicSet(on, force) {
  if (Music.on === on && !force) return;
  Music.on = on;
  if (!Music.buf || !Music.gain || !Sfx.ctx) return;
  const t = Sfx.ctx.currentTime, g = Music.gain.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  if (on) {
    if (!Music.src) { Music.src = Sfx.ctx.createBufferSource(); Music.src.buffer = Music.buf; Music.src.loop = true; Music.src.connect(Music.gain); Music.src.start(); }
    g.linearRampToValueAtTime(0.55 * (SETTINGS.music ?? 0.6), t + 1.5);
  } else {
    g.linearRampToValueAtTime(0, t + 1.0);
    const s = Music.src; Music.src = null;
    if (s) setTimeout(() => { try { s.stop(); } catch (e) { } }, 1100);
  }
}
function musicVolume() { if (Music.on && Music.gain && Sfx.ctx) Music.gain.gain.setTargetAtTime(0.55 * (SETTINGS.music ?? 0.6), Sfx.ctx.currentTime, 0.1); }

// ---------------- menu input ----------------
addEventListener('keydown', e => {
  if (G.mode !== 'menu') return;
  if (MENU.attract) { if (e.code !== 'F12') dismissAttract(); return; }
  if (anyModalOpen() || (document.activeElement && document.activeElement.tagName === 'INPUT')) return;
  const i = TABS.indexOf(MENU.tab);
  if (e.code === 'KeyQ') { setTab(TABS[(i + TABS.length - 1) % TABS.length]); uiClick(); }
  if (e.code === 'KeyE') { setTab(TABS[(i + 1) % TABS.length]); uiClick(); }
});
function wireMenu() {
  $('attract').addEventListener('mousedown', dismissAttract);
  document.querySelectorAll('#mTabs button').forEach(b => b.onclick = () => { uiClick(); setTab(b.dataset.tab); });
  $('pCard').onclick = () => { uiClick(); setTab('career'); };
}
