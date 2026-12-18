// ============================================================
//  RECESS — hud.js : crosshair, hitmarkers, killfeed, minimap, scoreboard…
// ============================================================
const HUD = { annQ: [], annT: 0, hmT: 0, kf: [], dnums: [], dmgDirs: [], vig: 0, mmBase: null, lastHp: -1, lastAmmo: '', chatT: [] };

function makeScreenBlood() {
  const cv = makeCanvas(512, 288, (g, w, h) => {
    const splat = (x, y, r, a) => {
      g.fillStyle = `rgba(${120 + Math.random() * 60 | 0},0,8,${a})`;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      for (let i = 0; i < 12; i++) { const an = rand(0, TAU), d = rand(r * 0.6, r * 1.8), rr = rand(r * 0.08, r * 0.3); g.beginPath(); g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d, rr, 0, TAU); g.fill(); }
      for (let i = 0; i < 3; i++) { const dx = x + rand(-r, r) * 0.6; g.fillRect(dx, y, rand(3, 7), rand(r, r * 2.6)); }
    };
    for (let i = 0; i < 26; i++) {
      const side = i % 4, t = Math.random();
      const x = side === 0 ? rand(-20, 60) : side === 1 ? rand(w - 60, w + 20) : t * w;
      const y = side === 2 ? rand(-20, 40) : side === 3 ? rand(h - 40, h + 20) : t * h;
      splat(x, y, rand(8, 26), rand(0.3, 0.7));
    }
  });
  $('sblood').style.backgroundImage = `url(${cv.toDataURL()})`;
}
function hudInit() {
  makeScreenBlood();
  hudMinimapBase();
  (HUD.mmCache || (HUD.mmCache = {}))[World.mapId] = HUD.mmBase;
}
function hudMinimapBase() {
  // minimap base image (3 px per metre)
  const S = 3, Bd = World.bounds, W = (Bd.x1 - Bd.x0) * S, H = (Bd.z1 - Bd.z0) * S;
  HUD.mmBase = makeCanvas(W, H, (g) => {
    g.fillStyle = '#5f9e4c'; g.fillRect(0, 0, W, H);
    const tx = x => (x - Bd.x0) * S, tz = z => (z - Bd.z0) * S;
    // ground zones from decals
    for (const b of World.vis) {
      if (b.y1 - b.y0 > 0.05) continue;
      g.fillStyle = hexCss(b.col); g.fillRect(tx(b.x0), tz(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S);
    }
    const sorted = World.solids.filter(s => s.y1 - s.y0 > 0.4 && s.y0 < 6).sort((a, b) => a.y1 - b.y1);
    for (const s of sorted) {
      const tall = s.y1 > 2.4;
      g.fillStyle = tall ? 'rgba(30,33,42,0.92)' : 'rgba(60,64,76,0.75)';
      g.fillRect(tx(s.x0), tz(s.z0), Math.max(1, (s.x1 - s.x0) * S), Math.max(1, (s.z1 - s.z0) * S));
    }
    for (const r of World.ramps) { g.fillStyle = 'rgba(120,100,70,0.8)'; g.fillRect(tx(r.x0), tz(r.z0), (r.x1 - r.x0) * S, (r.z1 - r.z0) * S); }
  });
}

function hudShow(v) { $('hud').classList.toggle('hidden', !v); }

function hudCrosshair(spreadPx, hide, knife) {
  const xh = $('xh');
  xh.style.opacity = hide ? 0 : 1;
  const g = 4 + spreadPx;
  const [t, b, l, r] = xh.children;
  t.style.top = (-g - 9) + 'px'; b.style.top = g + 'px'; l.style.left = (-g - 9) + 'px'; r.style.left = g + 'px';
  for (const e of [t, b, l, r]) e.style.opacity = knife ? 0 : 1;
}
function hudHitmarker(kind) {
  const hm = $('hm');
  hm.className = kind === 'kill' ? 'kill' : kind === 'hs' ? 'hs' : '';
  HUD.hmT = kind === 'kill' ? 0.35 : 0.18;
  hm.style.opacity = 1;
  hm.style.transform = `scale(${kind === 'kill' ? 1.5 : 1.15})`;
}
function hudDamageNumber(pos, dmg, hs) {
  if (!SETTINGS.dmgNumbers) return;
  const el = document.createElement('div');
  el.className = 'dn' + (hs ? ' hs' : '');
  el.textContent = Math.round(dmg);
  $('dnums').appendChild(el);
  HUD.dnums.push({ el, p: pos.clone().add(new V3(rand(-0.2, 0.2), 0.2, rand(-0.2, 0.2))), t: 0, vx: rand(-30, 30) });
  if (HUD.dnums.length > 14) { const d = HUD.dnums.shift(); d.el.remove(); }
}
function hudDamageDir(fromX, fromZ) {
  const el = document.createElement('div'); el.className = 'dd'; el.innerHTML = '<i></i>';
  $('dmgdirs').appendChild(el);
  HUD.dmgDirs.push({ el, x: fromX, z: fromZ, t: 1.4 });
}
function hudAnnounce(title, sub, sound) {
  HUD.annQ.push({ title, sub, sound });
}
function hudKillNotice(name, pts, hs) {
  const kn = $('kn');
  const el = document.createElement('div'); el.className = 'knI';
  el.innerHTML = `${hs ? '<span style="color:#ffd23f">⊕ </span>' : ''}ELIMINATED <b>${escapeHtml(name)}</b><span class="pts">+${pts}</span>`;
  kn.prepend(el);
  setTimeout(() => el.remove(), 2200);
  while (kn.children.length > 3) kn.lastChild.remove();
}
function hudKillfeed(killer, victim, weapon, hs, mine, special) {
  const kf = $('kf');
  const el = document.createElement('div'); el.className = 'kfi' + (mine ? ' me' : '');
  const kc = killer ? `<span style="color:${nameCss(dispColor(killer))}">${escapeHtml(killer.name)}</span>` : '';
  el.innerHTML = `${kc}<span class="w">${escapeHtml(weapon)}${hs ? ' <span class="hs">⊕</span>' : ''}${special ? ' ' + special : ''}</span><span style="color:${nameCss(dispColor(victim))}">${escapeHtml(victim.name)}</span>`;
  kf.prepend(el);
  setTimeout(() => { el.style.transition = 'opacity .5s'; el.style.opacity = 0; setTimeout(() => el.remove(), 500); }, 6000);
  while (kf.children.length > 6) kf.lastChild.remove();
}
function hudChat(name, text, color, sys) {
  const log = $('chatLog');
  const el = document.createElement('div'); el.className = 'cm' + (sys ? ' sys' : '');
  el.innerHTML = sys ? escapeHtml(text) : `<b style="color:${nameCss(color)}">${escapeHtml(name)}:</b> ${escapeHtml(text)}`;
  log.appendChild(el);
  while (log.children.length > 7) log.firstChild.remove();
  setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 600); }, 9000);
}
function hudHealth(hp, name, raw) {
  const h = Math.max(0, Math.round(hp)), rv = Math.max(0, Math.round(raw ?? hp));
  if (h !== HUD.lastHp || rv !== HUD.lastRaw) {
    HUD.lastHp = h; HUD.lastRaw = rv;
    $('hpnum').textContent = rv;
    $('hpfill').style.width = h + '%';
    $('hpfill').classList.toggle('low', h < 35);
  }
  if (name && $('hpname').textContent !== name) $('hpname').textContent = name;
}
function hudPenalty(d) {
  const kn = $('kn'), el = document.createElement('div'); el.className = 'knI';
  el.innerHTML = `<b>-${d} HP</b> <span style="font-size:14px;color:#c9ccd6">that one was a real prop</span>`;
  kn.prepend(el); setTimeout(() => el.remove(), 1400);
  while (kn.children.length > 3) kn.lastChild.remove();
  playSfx('dry_fire', { vol: 0.5, rate: 0.7 });
}
function hudAmmo(w, mag, slots, cur) {
  const key = w.id + mag + cur;
  if (key === HUD.lastAmmo) return;
  HUD.lastAmmo = key;
  $('ammoN').innerHTML = w.melee ? '—' : w.nade ? `×${mag}` : `${mag}<small> / ∞</small>`;
  $('ammoN').style.color = !w.melee && mag <= Math.ceil(w.mag * 0.25) ? '#ff6b6b' : '';
  if (w.melee) { const ks = kskinInfo(myKskin()); $('wname').innerHTML = escapeHtml(knifeInfo(SETTINGS.knife).name) + (ks.id !== 'none' ? ` <span style="color:${KSK_TIER[ks.tier]}">| ${escapeHtml(ks.name)}</span>` : ''); }
  else $('wname').textContent = w.name;
  $('wslots').innerHTML = slots.map((s, i) => `<span class="${i === cur ? 'on' : ''}">${(WEAPONS[s].slot | 0) + 1} ${WEAPONS[s].nade ? WEAPONS[s].name.split(' ')[0] : WEAPONS[s].type.toUpperCase()}</span>`).join('');
}
function hudStreaks(streak) {
  $('stRadar').classList.toggle('on', streak >= 3);
  $('stAdr').classList.toggle('on', streak >= 6);
}

function hudUpdate(dt) {
  // hitmarker fade
  if (HUD.hmT > 0) { HUD.hmT -= dt; const hm = $('hm'); hm.style.opacity = clamp(HUD.hmT / 0.12, 0, 1); hm.style.transform = `scale(${1 + Math.max(0, HUD.hmT) * 1.2})`; }
  // announcements
  if (HUD.annT > 0) HUD.annT -= dt;
  if (HUD.annT <= 0 && HUD.annQ.length) {
    const a = HUD.annQ.shift();
    $('ann').innerHTML = `<div class="annT">${escapeHtml(a.title)}</div>${a.sub ? `<div class="annS">${escapeHtml(a.sub)}</div>` : ''}`;
    HUD.annT = 1.5;
    if (a.sound) playSfx(a.sound, { vol: 0.7, pitchVar: 0 });
  } else if (HUD.annT <= 0 && $('ann').innerHTML) $('ann').innerHTML = '';
  // damage numbers (projected)
  for (let i = HUD.dnums.length - 1; i >= 0; i--) {
    const d = HUD.dnums[i]; d.t += dt; d.p.y += dt * 0.9;
    if (d.t > 0.8) { d.el.remove(); HUD.dnums.splice(i, 1); continue; }
    _v1.copy(d.p).project(R.camera);
    if (_v1.z > 1) { d.el.style.display = 'none'; continue; }
    d.el.style.display = '';
    d.el.style.left = ((_v1.x * 0.5 + 0.5) * innerWidth + d.vx * d.t) + 'px';
    d.el.style.top = ((-_v1.y * 0.5 + 0.5) * innerHeight) + 'px';
    d.el.style.opacity = clamp((0.8 - d.t) / 0.3, 0, 1);
    d.el.style.transform = `translate(-50%,-50%) scale(${d.t < 0.08 ? 1.6 - d.t * 7 : 1})`;
  }
  // damage direction indicators
  for (let i = HUD.dmgDirs.length - 1; i >= 0; i--) {
    const d = HUD.dmgDirs[i]; d.t -= dt;
    if (d.t <= 0) { d.el.remove(); HUD.dmgDirs.splice(i, 1); continue; }
    const me = G.me;
    const dx = d.x - me.pos.x, dz = d.z - me.pos.z, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw);
    const th = Math.atan2(dx * cs - dz * sn, -dx * sn - dz * cs);
    d.el.style.transform = `rotate(${th}rad)`;
    d.el.style.opacity = clamp(d.t, 0, 1);
  }
  HUD.vig = Math.max(0, HUD.vig - dt * 1.2);
  HUD.blood = Math.max(0, (HUD.blood || 0) - dt * 0.6);
  const sb = $('sblood'); const bo = SETTINGS.gore === 'confetti' ? 0 : Math.min(0.5, HUD.blood * 0.8);
  if (Math.abs((HUD.bloodShown || 0) - bo) > 0.01) { sb.style.opacity = bo.toFixed(2); HUD.bloodShown = bo; }
}

function hudMinimap(me, players, radar) {
  const cv = $('mm'), g = cv.getContext('2d');
  const W = cv.width, H = cv.height, S = 3, zoom = 0.75;
  g.save();
  g.clearRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.rotate(me.yaw);
  g.scale(zoom, zoom);
  g.translate(-(me.pos.x - World.bounds.x0) * S, -(me.pos.z - World.bounds.z0) * S);
  g.globalAlpha = 0.9;
  g.drawImage(HUD.mmBase, 0, 0);
  g.globalAlpha = 1;
  const t = now();
  for (const p of players.values()) {
    if (p.id === G.localId || !p.alive || !p.vis) continue;
    const mate = (isPH() && G.players.get(G.localId) && p.role === G.players.get(G.localId).role) || (isDF() && G.players.get(G.localId) && p.team === G.players.get(G.localId).team);
    const show = radar || mate || (t - (p.mmFire || -9) < 2.2);
    if (!show) continue;
    g.fillStyle = mate ? (isDF() ? TEAM[p.team].css : '#2ec4b6') : '#ff3b3b'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.arc((p.vis.x - World.bounds.x0) * S, (p.vis.z - World.bounds.z0) * S, 5, 0, TAU); g.fill(); g.stroke();
  }
  dfMinimap(g, S);
  g.restore();
  // self arrow
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(W / 2, H / 2 - 9); g.lineTo(W / 2 + 6, H / 2 + 6); g.lineTo(W / 2, H / 2 + 3); g.lineTo(W / 2 - 6, H / 2 + 6); g.closePath(); g.fill(); g.stroke();
  if (radar) { g.strokeStyle = 'rgba(255,210,63,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, (t * 60) % (W / 2), 0, TAU); g.stroke(); }
}

function scoreRows(players) {
  if (isGG()) return [...players.values()].sort((a, b) => (b.ggLvl | 0) - (a.ggLvl | 0) || b.kills - a.kills || a.deaths - b.deaths);
  if (isPH() || isDF()) return [...players.values()].sort((a, b) => (b.score | 0) - (a.score | 0) || (b.finds | 0) - (a.finds | 0) || b.kills - a.kills);
  return [...players.values()].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
}
function hudScoreboard(show) {
  $('sb').classList.toggle('hidden', !show);
  if (!show) return;
  const rows = scoreRows(G.players);
  $('sbScore').textContent = isPH() ? `PROP HUNT · ROUND ${PH.round}/${PH.rounds}` : `FIRST TO ${G.match.scoreLimit}`;
  if (isDF()) { dfScoreboard(); return; }
  if (isPH()) {
    $('sbT').innerHTML = '<tr><th>#</th><th>PLAYER</th><th>ROLE</th><th>SCORE</th><th>FOUND</th><th>DEATHS</th><th>PING</th></tr>' +
      rows.map((p, i) => `<tr class="${p.id === G.localId ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${hexCss(p.color)}"></span>${p.isBot ? '' : `<span class="lvb">${p.lv || 1}</span>`}${escapeHtml(p.name)}${p.isBot ? '<span class="bot">BOT</span>' : ''}</td><td style="color:${p.role === 'H' ? '#2ec4b6' : '#ff5a4e'}">${p.role === 'H' ? (p.alive ? 'HIDING' : 'FOUND') : 'SEEKER'}</td><td>${p.score | 0}</td><td>${p.finds | 0}</td><td>${p.deaths}</td><td>${p.isBot ? '—' : (p.ping ?? '—')}</td></tr>`).join('');
    return;
  }
  $('sbRoom').textContent = Net.code ? `ROOM ${Net.code}` : (Net.mode === 'host' ? 'LOCAL' : '');
  $('sbT').innerHTML = '<tr><th>#</th><th>PLAYER</th><th>KILLS</th><th>DEATHS</th><th>K/D</th><th>STREAK</th><th>PING</th></tr>' +
    rows.map((p, i) => `<tr class="${p.id === G.localId ? 'me' : ''}"><td>${i + 1}</td><td><span class="dot" style="background:${hexCss(p.color)}"></span>${p.isBot ? '' : `<span class="lvb">${p.lv || 1}</span>`}${escapeHtml(p.name)}${p.isBot ? '<span class="bot">BOT</span>' : ''}</td><td>${p.kills}</td><td>${p.deaths}</td><td>${(p.kills / Math.max(1, p.deaths)).toFixed(2)}</td><td>${p.streak}</td><td>${p.isBot ? '—' : (p.ping ?? '—')}</td></tr>`).join('');
}
