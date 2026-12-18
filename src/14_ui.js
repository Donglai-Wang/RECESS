// ============================================================
//  RECESS — ui.js : menus, modals, settings, input, main loop
// ============================================================
function showModal(id, v = true) { $(id).classList.toggle('hidden', !v); }
function showMsg(title, body) { $('msgT').textContent = title; $('msgB').textContent = body; showModal('mMsg'); }
function anyModalOpen() { return ['mBrowse', 'mHost', 'mJoin', 'mManual', 'mSettings', 'mControls', 'mHelp', 'mPause', 'mLoadout', 'mMsg', 'mCredits'].some(id => !$(id).classList.contains('hidden')); }

// ---------------- settings ----------------
function renderSettings() {
  const rows = [
    ['range', 'Mouse sensitivity', 'sens', 0.1, 4, 0.05, v => v.toFixed(2)],
    ['range', 'Aim-down-sights sensitivity', 'adsSens', 0.3, 1.5, 0.05, v => v.toFixed(2)],
    ['range', 'Field of view', 'fov', 70, 110, 1, v => v + '°'],
    ['chips', 'Graphics', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Med'], ['high', 'High']]],
    ['range', 'Render scale', 'renderScale', 0.5, 1, 0.05, v => Math.round(v * 100) + '%'],
    ['range', 'Volume', 'volume', 0, 1, 0.05, v => Math.round(v * 100)],
    ['range', 'Menu music', 'music', 0, 1, 0.05, v => Math.round(v * 100)],
    ['chips', 'Gore', 'gore', [['full', 'Full'], ['confetti', 'Confetti']]],
    ['chips', 'Damage numbers', 'dmgNumbers', [[true, 'On'], [false, 'Off']]],
    ['range', 'View bob', 'viewBob', 0, 1, 0.05, v => Math.round(v * 100) + '%'],
    ['chips', 'Invert mouse Y', 'invertY', [[false, 'Off'], [true, 'On']]],
    ['chips', 'Fullscreen when playing', 'fullscreen', [[true, 'On'], [false, 'Off']]],
    ['chips', 'Show FPS', 'showFps', [[false, 'Off'], [true, 'On']]],
    ['chips', 'Crosshair colour', 'xhColor', [['#ffffff', 'White'], ['#7dff6a', 'Green'], ['#ffe14a', 'Yellow'], ['#5ff2ff', 'Cyan'], ['#ff6ad5', 'Pink']]],
    ['range', 'Crosshair size', 'xhSize', 0.6, 1.6, 0.05, v => Math.round(v * 100) + '%'],
    ['range', 'Hit & kill sounds', 'fbVol', 0, 1.5, 0.05, v => Math.round(v * 100) + '%'],
    ['chips', 'Cartoon outlines', 'outlines', [[true, 'On'], [false, 'Off (faster)']]],
  ];
  const el = $('setRows'); el.innerHTML = '';
  for (const r of rows) {
    const row = document.createElement('div'); row.className = 'srow';
    if (r[0] === 'range') {
      const [, label, key, mn, mx, st, fmt] = r;
      row.innerHTML = `${label}<div><input type="range" min="${mn}" max="${mx}" step="${st}" value="${SETTINGS[key]}"><span class="val">${fmt(SETTINGS[key])}</span></div>`;
      const inp = row.querySelector('input'), val = row.querySelector('.val');
      inp.oninput = () => { SETTINGS[key] = +inp.value; val.textContent = fmt(SETTINGS[key]); saveSettings(); onSettingChanged(key); };
    } else {
      const [, label, key, opts] = r;
      row.innerHTML = `${label}<div class="chips">${opts.map(([v, l], i) => `<div class="chip ${SETTINGS[key] === v ? 'on' : ''}" data-i="${i}">${l}</div>`).join('')}</div>`;
      row.querySelectorAll('.chip').forEach(c => c.onclick = () => { SETTINGS[key] = opts[+c.dataset.i][0]; saveSettings(); uiClick(); onSettingChanged(key); renderSettings(); });
    }
    el.appendChild(row);
  }
  const bt = document.createElement('p'); bt.className = 'note'; bt.id = 'buildTag'; bt.style.cursor = 'default'; bt.textContent = `RECESS v${VERSION} · build 1217${ADM.unlocked ? ' · 🔓' : ''}`;
  let taps = 0; bt.onclick = () => { if (ADM.unlocked) return; if (++taps >= 5) { taps = 0; const box = document.createElement('div'); box.className = 'row'; box.innerHTML = '<input id="admCode" class="field" placeholder="passcode" maxlength="20" type="password"><button class="btn primary small" id="admGo">OK</button>'; bt.after(box); $('admCode').focus(); const go = () => { if (admTryUnlock($('admCode').value)) { box.remove(); bt.textContent += ' · 🔓'; } else { $('admCode').value = ''; playSfx('dry_fire', { vol: 0.6 }); } }; $('admGo').onclick = go; $('admCode').onkeydown = e => { if (e.key === 'Enter') go(); }; } };
  el.appendChild(bt);
  const note = document.createElement('p'); note.className = 'note';
  note.textContent = 'Slow PC? Use Graphics: Low and Render scale 60–75%. "Auto" lowers resolution by itself if the frame rate drops.';
  el.appendChild(note);
}
function applyXhSettings() { const xh = $('xh'); if (!xh) return; xh.style.setProperty('--xc', SETTINGS.xhColor || '#fff'); xh.style.setProperty('--xs', SETTINGS.xhSize || 1); }
function applyOutlineSetting() { if (!R.scene) return; const on = SETTINGS.outlines !== false && R.quality !== 'low'; R.scene.traverse(o => { if (o.userData && o.userData.hull) o.visible = on; }); if (R.sceneryHull) R.sceneryHull.visible = on && (!R.scenery || R.scenery.visible); }
function onSettingChanged(key) {
  if (key === 'xhColor' || key === 'xhSize') applyXhSettings();
  if (key === 'outlines') applyOutlineSetting();
  if (key === 'volume') setVolume(SETTINGS.volume);
  if (key === 'music') musicVolume();
  if (key === 'renderScale') onResize();
  if (key === 'quality') { R.quality = SETTINGS.quality === 'auto' ? 'medium' : SETTINGS.quality; R.autoScale = 1; applyQuality(); }
  if (key === 'showFps') $('fps').textContent = '';
}

// ---------------- pointer lock / fullscreen ----------------
function requestLock() {
  if (G.mode !== 'play') return;
  const c = $('c');
  if (SETTINGS.fullscreen !== false && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().then(() => {
      if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().then(() => { G.kbLocked = true; }).catch(() => { });
    }).catch(() => { });
  }
  try {
    const p = c.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch) p.catch(() => { try { const p2 = c.requestPointerLock(); if (p2 && p2.catch) p2.catch(() => showClickToPlay()); } catch (e) { showClickToPlay(); } });
  } catch (e) { try { c.requestPointerLock(); } catch (e2) { showClickToPlay(); } }
}
function showClickToPlay() { if (G.mode === 'play' && !anyModalOpen() && !Intro.on) $('clickToPlay').classList.remove('hidden'); }
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === $('c');
  if (locked) {
    G.paused = false;
    showModal('mPause', false); $('clickToPlay').classList.add('hidden');
    resumeAudio();
  } else if (G.mode === 'play') {
    G.paused = true;
    G.mouse.l = G.mouse.r = false;
    if (G.chatOpen) closeChat();
    if (!anyModalOpen() && !ADM.open && !DF.buyOpen && !(now() < (G.noPauseUntil || 0))) openPause();
  }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) G.kbLocked = false; });
function openPause() {
  const code = Net.code;
  let html = '';
  if (code) html = `<p>Room code — friends press <b>JOIN</b> and type:</p><div class="chunky" style="font-size:54px;letter-spacing:.18em;color:var(--yel);margin:4px 0 8px">${code}</div>`;
  else if (Net.mode === 'host') html = `<p>${Net.links.size ? `${Net.links.size} friend(s) connected via No-internet link.` : 'Offline practice / No-internet host.'}</p>`;
  else html = `<p>Connected to host. Ping: ${G.ping ?? '—'} ms</p>`;
  $('pRoom').innerHTML = html;
  $('pManualRow').classList.toggle('hidden', Net.mode !== 'host');
  $('pOffice').classList.add('hidden');
  $('pAdminRow').classList.toggle('hidden', !ADM.unlocked);
  $('pUnlockRow').classList.add('hidden');
  showModal('mPause');
}

// ---------------- chat ----------------
function openChat() { G.chatOpen = true; const i = $('chatIn'); i.classList.remove('hidden'); i.value = ''; setTimeout(() => i.focus(), 0); for (const k in G.keys) G.keys[k] = false; }
function closeChat() { G.chatOpen = false; const i = $('chatIn'); i.classList.add('hidden'); i.blur(); }
function sendChat() { const t = $('chatIn').value.trim(); if (t) netToHost({ t: 'chat', text: t }); closeChat(); }

// ---------------- input ----------------
addEventListener('keydown', e => {
  if (G.chatOpen) {
    if (e.code === 'Enter') { e.preventDefault(); sendChat(); }
    else if (e.code === 'Escape') { e.preventDefault(); closeChat(); }
    return;
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (G.mode !== 'play') return;
  if (Intro.on && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); introSkip(); return; }
  if (Intro.on && e.code !== 'Escape' && e.code !== 'Tab') return;
  if (DF.buyOpen && (e.code === 'KeyB' || e.code === 'Escape')) { e.preventDefault(); dfBuyMenu(false); return; }
  if (e.code === 'Tab') { e.preventDefault(); G.sbHeld = true; }
  if (['Space', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'ControlLeft', 'KeyF', 'KeyQ', 'KeyR'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' && G.kbLocked && !G.paused) { document.exitPointerLock(); return; }
  if (G.paused) return;
  if (e.repeat) return;
  G.keys[e.code] = true;
  const w = G.w;
  if ((e.code === 'Enter' || e.code === 'KeyT')) { e.preventDefault(); openChat(); return; }
  if (e.code === 'KeyL' && !G.alive) { showModal('mLoadout'); document.exitPointerLock(); return; }
  const dfE = isDF() && e.code === 'KeyE' && (DF.nearDrop || (DF.bomb && (DF.bomb.c === G.localId || DF.bomb.st === 'planted')));
  if (G.alive && !dfE && mapKey(e.code)) return;
  if (isDF() && dfKey(e.code, true)) return;
  if (e.code === 'KeyX' && !e.repeat) { sprayLocal(); return; }
  if (!G.alive || !w) return;
  if (isPH() && phHiderKey(e.code)) return;
  if (e.code === 'Digit1') switchCat(0);
  else if (e.code === 'Digit2') switchCat(1);
  else if (e.code === 'Digit3') switchCat(2);
  else if (e.code === 'KeyQ') switchSlot(w.prev);
  else if (e.code === 'KeyR') startReload();
  else if (e.code === 'KeyF') vmInspect();
  else if (e.code === 'KeyV') {
    if (curWeaponId() === 'knife') { if (now() >= w.nextFire) localMelee(false); }
    else if (!w.quick) { const back = w.cur; switchSlot(2); w.switchP = 0.92; w.quick = { slot: back, until: now() + 0.5 }; w.nextFire = 0; localMelee(false); }
  }
  else if (e.code === 'KeyW') { const t = now(); if (t - G.dblTapT < 0.28) G.autoSprint = true; G.dblTapT = t; }
});
addEventListener('keyup', e => {
  G.keys[e.code] = false;
  if (isDF()) dfKey(e.code, false);
  if (e.code === 'Tab') G.sbHeld = false;
});
addEventListener('mousemove', e => {
  if (G.mode === 'menu') G.menuMouseX = (e.clientX / innerWidth - 0.5) * 2;
  if (document.pointerLockElement !== $('c')) return;
  const dx = e.movementX || 0, dy = e.movementY || 0;
  if (Math.abs(dx) > 500 || Math.abs(dy) > 500) return; // browser glitch spikes
  G.mdx += dx; G.mdy += dy;
});
addEventListener('mousedown', e => {
  resumeAudio();
  if (G.mode !== 'play') return;
  if (Intro.on) introSkip();
  if (document.pointerLockElement !== $('c')) { if (e.target === $('c') || e.target === $('clickToPlay')) requestLock(); return; }
  if (e.button === 0) G.mouse.l = true;
  if (e.button === 2) G.mouse.r = true;
  if (e.button === 0 && isDF() && !G.alive) DF.specNext = true;
});
addEventListener('mouseup', e => { if (e.button === 0) G.mouse.l = false; if (e.button === 2) G.mouse.r = false; });
addEventListener('wheel', e => {
  if (G.mode !== 'play' || G.paused || !G.alive || !G.w) return;
  const n = G.w.slots.length;
  if (isPH() && phHiderWheel(e.deltaY > 0 ? 1 : -1)) return;
  if (isPH() && G.players.get(G.localId)?.role === 'H') return;
  switchSlot((G.w.cur + (e.deltaY > 0 ? 1 : -1) + n) % n);
}, { passive: true });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in G.keys) G.keys[k] = false; G.mouse.l = G.mouse.r = false; G.sbHeld = false; });
$('clickToPlay').onclick = () => requestLock();

// ---------------- wiring ----------------
function wireUI() {
  $('ver').textContent = `RECESS v${VERSION} · single-file LAN shooter · Chrome / Edge recommended`;
  $('nameIn').oninput = () => { SETTINGS.name = $('nameIn').value; saveSettings(); refreshPlayerCard(); };
  document.querySelectorAll('.btn, .chip').forEach(b => b.addEventListener('mouseenter', () => playSfx('ui_hover', { vol: 0.15 })));
  const needName = () => { if (!cleanName(SETTINGS.name) || !SETTINGS.name.trim()) { SETTINGS.name = 'Player' + randi(10, 99); $('nameIn').value = SETTINGS.name; saveSettings(); } };
  // host modal
  const hostRows = () => {
    const ph = MENU.mode === 'prophunt', df = MENU.mode === 'snd';
    $('hTitle').textContent = df ? 'HOST · DEFUSAL' : ph ? 'HOST · PROP HUNT' : MENU.mode === 'gungame' ? 'HOST · GUN GAME' : 'HOST · FREE-FOR-ALL';
    $('hRowScore').classList.toggle('hidden', ph || df); $('hRowTime').classList.toggle('hidden', ph || df);
    $('hRowRounds').classList.toggle('hidden', !ph); $('hRowRLen').classList.toggle('hidden', !ph); $('hRowDfWin').classList.toggle('hidden', !df);
    $('hDfWin').value = SETTINGS.hostDfWin || 7; $('hDfWin').oninput = () => { SETTINGS.hostDfWin = +$('hDfWin').value; $('hDfWinV').textContent = SETTINGS.hostDfWin + ' (best of ' + (SETTINGS.hostDfWin * 2 - 1) + ')'; saveSettings(); }; $('hDfWin').oninput();
    MENU.map = menuMap(); MENU.mapMode = MENU.mode;
    $('hMaps').innerHTML = mapsForMode().map(id => MAPS[id]).map(m => `<div class="chip ${m.id === MENU.map ? 'on' : ''}" data-m="${m.id}">${m.name}</div>`).join('');
    $('hMaps').querySelectorAll('.chip').forEach(c => c.onclick = () => { MENU.map = c.dataset.m; uiClick(); hostRows(); renderMapCard(); });
    if (df && !SETTINGS.hostBotsDf) { SETTINGS.hostBotsDf = 1; SETTINGS.hostBots = Math.max(SETTINGS.hostBots, 10); $('hBots').value = SETTINGS.hostBots; }
    $('hRounds').value = SETTINGS.hostRounds || 6; $('hRLen').value = SETTINGS.hostRLen || 3;
    const upd2 = () => { SETTINGS.hostRounds = +$('hRounds').value; SETTINGS.hostRLen = +$('hRLen').value; $('hRoundsV').textContent = SETTINGS.hostRounds; $('hRLenV').textContent = SETTINGS.hostRLen; saveSettings(); };
    ['hRounds', 'hRLen'].forEach(id => $(id).oninput = upd2); upd2();
    $('hBots').value = SETTINGS.hostBots; $('hScore').value = SETTINGS.hostScore; $('hTime').value = SETTINGS.hostTime;
    const upd = () => { SETTINGS.hostBots = +$('hBots').value; SETTINGS.hostScore = +$('hScore').value; SETTINGS.hostTime = +$('hTime').value; $('hBotsV').textContent = SETTINGS.hostBots === 0 ? 'off' : SETTINGS.hostBots; $('hScoreV').textContent = SETTINGS.hostScore; $('hTimeV').textContent = SETTINGS.hostTime; saveSettings(); };
    ['hBots', 'hScore', 'hTime'].forEach(id => $(id).oninput = upd); upd();
    $('hDiff').innerHTML = BOT_DIFF.map((d, i) => `<div class="chip ${i === SETTINGS.hostDiff ? 'on' : ''}" data-i="${i}">${d.name}</div>`).join('');
    $('hDiff').querySelectorAll('.chip').forEach(c => c.onclick = () => { SETTINGS.hostDiff = +c.dataset.i; saveSettings(); uiClick(); hostRows(); });
  };
  const hostOpts = () => ({ bots: SETTINGS.hostBots, diff: SETTINGS.hostDiff, score: SETTINGS.hostScore, time: SETTINGS.hostTime, mode: MENU.mode === 'prophunt' ? 'ph' : MENU.mode === 'snd' ? 'df' : MENU.mode === 'gungame' ? 'gg' : 'ffa', rounds: SETTINGS.hostRounds || 6, roundLen: SETTINGS.hostRLen || 3, dfWin: SETTINGS.hostDfWin || 7, map: menuMap() });
  $('bHost').onclick = () => { if (!modeLive()) return; uiClick(); resumeAudio(); needName(); hostRows(); $('hostStatus').textContent = ''; $('hostStatus').classList.remove('err'); $('hGo').textContent = 'OPEN ROOM'; $('hGo').dataset.offline = ''; showModal('mHost'); };
  $('hCancel').onclick = () => { uiClick(); netShutdown(); showModal('mHost', false); };
  $('hGo').onclick = async () => {
    uiClick();
    if ($('hGo').dataset.offline) { netStartOffline(); hostStart(hostOpts()); return; }
    $('hGo').disabled = true;
    try {
      const code = await netHost(s => { $('hostStatus').textContent = s; });
      $('hostStatus').textContent = 'Room ' + code + ' is open!';
      await hostStart(hostOpts());
      netLobbyRegister(() => ({ t: 'room', proto: NET_PROTO, code: Net.code, host: myProfile().name, mo: G.match.mode, n: [...G.players.values()].filter(p => !p.isBot).length, bots: [...G.players.values()].filter(p => p.isBot).length, st: G.match.state }));
      hudAnnounce('ROOM ' + code, 'friends: JOIN → type this code');
      hudChat('', `Room code: ${code} — share it with your friends. Esc shows it again.`, 0, true);
    } catch (err) {
      $('hostStatus').textContent = err.message; $('hostStatus').classList.add('err');
      $('hGo').textContent = 'HOST WITHOUT CODE'; $('hGo').dataset.offline = '1';
    }
    $('hGo').disabled = false;
  };
  // join
  const doJoin = async () => {
    uiClick(); resumeAudio(); needName();
    const code = $('codeIn').value.trim().toUpperCase();
    if (code.length < 4) { $('codeIn').focus(); return; }
    $('joinStatus').textContent = 'Connecting…'; $('joinStatus').classList.remove('err');
    showModal('mJoin');
    Net.onClient = clientHandle;
    try {
      const link = await netJoin(code, s => { $('joinStatus').textContent = s; });
      Net.onDisconnect = onLostHost;
      $('joinStatus').textContent = 'Connected — saying hi…';
      link.send(Object.assign({ t: 'hello', proto: NET_PROTO, ver: VERSION }, myProfile()));
    } catch (err) { $('joinStatus').textContent = err.message; $('joinStatus').classList.add('err'); }
  };
  $('bJoin').onclick = doJoin;
  const browse = async () => {
    $('roomList').innerHTML = ''; $('browseStatus').textContent = 'Looking for rooms…'; $('browseStatus').classList.remove('err');
    const res = await netBrowse();
    if (res.err) { $('browseStatus').textContent = res.err; $('browseStatus').classList.add('err'); return; }
    $('browseStatus').textContent = res.rooms.length ? '' : 'No open rooms found. Ask a friend to press HOST A ROOM, then refresh.';
    $('roomList').innerHTML = res.rooms.map(r => `<div class="room"><div class="rn">${escapeHtml(r.host)}'s room<small>${r.mo === 'ph' ? 'PROP HUNT' : r.mo === 'df' ? 'DEFUSAL' : r.mo === 'gg' ? 'GUN GAME' : 'FREE-FOR-ALL'} · ${r.n} player${r.n === 1 ? '' : 's'}${r.bots ? ' + ' + r.bots + ' bots' : ''} · code ${escapeHtml(r.code)}</small></div><button class="btn primary" data-code="${escapeHtml(r.code)}">JOIN</button></div>`).join('');
    $('roomList').querySelectorAll('button').forEach(b => b.onclick = () => { showModal('mBrowse', false); $('codeIn').value = b.dataset.code; doJoin(); });
  };
  $('bBrowse').onclick = () => { uiClick(); resumeAudio(); needName(); showModal('mBrowse'); browse(); };
  $('brRefresh').onclick = () => { uiClick(); browse(); };
  $('brClose').onclick = () => { uiClick(); showModal('mBrowse', false); };
  $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
  $('jCancel').onclick = () => { uiClick(); netShutdown(); showModal('mJoin', false); };
  // practice
  $('bPractice').onclick = () => { if (!modeLive()) return; uiClick(); resumeAudio(); needName(); netStartOffline(); MENU.map = menuMap(); MENU.mapMode = MENU.mode; hostStart(Object.assign(hostOpts(), { bots: MENU.mode === 'snd' ? 10 : Math.max(MENU.mode === 'prophunt' ? 5 : 3, SETTINGS.hostBots) })); };
  // manual link
  const manReset = () => { ['manHostUI', 'manJoinUI'].forEach(id => $(id).classList.add('hidden')); $('manChoose').classList.remove('hidden'); $('manStatus').textContent = ''; $('manStatus').classList.remove('err'); $('manHostIn').value = ''; $('manHostOut').value = ''; $('manJoinIn').value = ''; $('manJoinOut').value = ''; };
  const manErr = m => { $('manStatus').textContent = m; $('manStatus').classList.add('err'); };
  const manOk = m => { $('manStatus').textContent = m; $('manStatus').classList.remove('err'); };
  $('bManual').onclick = () => { uiClick(); resumeAudio(); needName(); manReset(); showModal('mManual'); };
  $('manClose').onclick = () => { uiClick(); showModal('mManual', false); if (G.mode === 'play') openPause(); };
  $('manHost').onclick = async () => {
    uiClick();
    if (G.mode !== 'play') { netStartOffline(); G.noLockOnce = true; await hostStart({ bots: SETTINGS.hostBots, diff: SETTINGS.hostDiff, score: SETTINGS.hostScore, time: SETTINGS.hostTime }); introEnd(); showModal('mManual'); }
    $('manChoose').classList.add('hidden'); $('manHostUI').classList.remove('hidden');
  };
  $('manHostMake').onclick = async () => {
    uiClick();
    try { manOk('Making reply code…'); const reply = await manualHostAccept($('manHostIn').value); $('manHostOut').value = reply; manOk('Reply code ready — send it back. They join as soon as they paste it.'); }
    catch (e) { manErr(e.message || String(e)); }
  };
  $('manHostCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('manHostOut').value); $('manHostOut').select(); manOk('Copied!'); };
  $('manHostPlay').onclick = () => { uiClick(); showModal('mManual', false); requestLock(); };
  $('manJoin').onclick = async () => {
    uiClick();
    if (G.mode === 'play') { manErr('Leave your current match first.'); return; }
    $('manChoose').classList.add('hidden'); $('manJoinUI').classList.remove('hidden');
    try { netShutdown(); manOk('Making join code…'); $('manJoinOut').value = await manualJoinCreate(); manOk('Send this JOIN code to the host.'); }
    catch (e) { manErr('WebRTC unavailable: ' + (e.message || e)); }
  };
  $('manJoinCopy').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('manJoinOut').value); $('manJoinOut').select(); manOk('Copied!'); };
  $('manJoinGo').onclick = async () => {
    uiClick();
    try {
      manOk('Connecting…');
      const link = await manualJoinFinish($('manJoinIn').value);
      Net.mode = 'client'; Net.onClient = clientHandle; Net.onDisconnect = onLostHost;
      clientUseLink(link);
      link.send(Object.assign({ t: 'hello', proto: NET_PROTO, ver: VERSION }, myProfile()));
      manOk('Connected!');
    } catch (e) { manErr(e.message || String(e)); }
  };
  // misc modals
  $('bSettings').onclick = () => { uiClick(); renderSettings(); showModal('mSettings'); };
  $('setClose').onclick = () => { uiClick(); showModal('mSettings', false); if (G.mode === 'play') openPause(); };
  $('bControls').onclick = () => { uiClick(); showModal('mControls'); };
  $('ctlClose').onclick = () => { uiClick(); showModal('mControls', false); };
  $('bHelp').onclick = () => { uiClick(); showModal('mHelp'); };
  $('helpClose').onclick = () => { uiClick(); showModal('mHelp', false); };
  $('bCredits').onclick = () => { uiClick(); showModal('mCredits'); };
  $('credClose').onclick = () => { uiClick(); showModal('mCredits', false); };
  $('msgOk').onclick = () => { uiClick(); showModal('mMsg', false); };
  // pause
  $('pResume').onclick = () => { uiClick(); showModal('mPause', false); requestLock(); };
  $('pLoadout').onclick = () => { uiClick(); showModal('mPause', false); renderWeaponCards(); showModal('mLoadout'); };
  $('loClose').onclick = () => { uiClick(); showModal('mLoadout', false); if (G.mode === 'play') { if (G.alive) openPause(); else requestLock(); } };
  $('pSettings').onclick = () => { uiClick(); showModal('mPause', false); renderSettings(); showModal('mSettings'); };
  $('pManual').onclick = () => { uiClick(); showModal('mPause', false); manReset(); $('manChoose').classList.add('hidden'); $('manHostUI').classList.remove('hidden'); showModal('mManual'); };
  $('bmAuto').onclick = () => { uiClick(); dfAutoBuy(); };
  $('pLeave').onclick = () => { uiClick(); showModal('mPause', false); leaveGame(); };
  // hidden office: the ⋯ button appears once this PC is unlocked; triple-click PAUSED to enter the passcode
  $('pOffice').onclick = () => { uiClick(); showModal('mPause', false); admToggle(true); };
  $('pAdmin').onclick = () => { uiClick(); showModal('mPause', false); admToggle(true); };
  $('bAdmin').onclick = () => { uiClick(); admToggle(true); };
  let pt = [];
  $('pTitle').onclick = () => { const t = now(); pt = pt.filter(x => t - x < 1).concat(t); if (pt.length >= 3 && !ADM.unlocked) { pt = []; $('pUnlockRow').classList.remove('hidden'); $('pCode').value = ''; $('pCode').focus(); } };
  const pOk = () => { $('pUnlockRow').classList.add('hidden'); $('pAdminRow').classList.remove('hidden'); $('pCode').blur(); };
  const pGo = () => { if (admTryUnlock($('pCode').value)) pOk(); else { const el = $('pCode'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); el.select(); playSfx('dry_fire', { vol: 0.6 }); } };
  $('pCodeGo').onclick = pGo;
  $('pCode').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); pGo(); } });
  $('pCode').addEventListener('input', () => { if (admTryUnlock($('pCode').value)) pOk(); });
  $('pCode').addEventListener('compositionend', () => { if (admTryUnlock($('pCode').value)) pOk(); });
  // the same hidden entry on the main menu: triple-click the RECESS logo
  let ml = [];
  $('mLogo').onclick = () => { const t = now(); ml = ml.filter(x => t - x < 1).concat(t); if (ml.length >= 3 && !ADM.unlocked) { ml = []; $('mUnlockRow').classList.toggle('hidden'); $('mCode').value = ''; $('mCode').focus(); } };
  const mOk = () => { $('mUnlockRow').classList.add('hidden'); $('mCode').blur(); };
  const mGo = () => { if (admTryUnlock($('mCode').value)) mOk(); else { $('mCode').select(); playSfx('dry_fire', { vol: 0.6 }); } };
  $('mCodeGo').onclick = mGo;
  $('mCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); mGo(); } if (e.key === 'Escape') mOk(); });
  $('mCode').addEventListener('input', () => { if (admTryUnlock($('mCode').value)) mOk(); });
}
function onLostHost() {
  if (G.loading) { G.loadAborted = true; return; }
  if (G.mode !== 'play') { $('joinStatus').textContent = 'Connection closed by host.'; $('joinStatus').classList.add('err'); return; }
  leaveGame(true);
  showMsg('Disconnected', 'The host left the game or the connection dropped. Ask the host for a new code.');
}

// ---------------- main loop ----------------
const Perf = { acc: 0, frames: 0, fps: 60, lowT: 0, highT: 0 };
function tick(dt) {
  G.timers.update(dt);
  if (G.loading) return; // loading card is up; world is being built in slices
  if (G.mode === 'play') {
    mapTick(dt);
    if (Net.mode === 'host') hostTick(dt);
    localUpdate(dt);
    introUpdate(dt);
    updateRemotes(dt);
    updateNades(dt);
    hudUpdate(dt);
    const me = G.me;
    if (G.alive) hudMinimap(me, G.players, now() < G.radarUntil);
    const tl = Math.max(0, G.match.timeLeft | 0);
    const ts = `${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`;
    if ($('timer').textContent !== ts) $('timer').textContent = ts;
    G.leadT = (G.leadT || 0) - dt;
    if (G.leadT <= 0) {
      G.leadT = 0.3;
      const rows = scoreRows(G.players), top = rows[0], mine = G.players.get(G.localId);
      if (isGG()) setHTML('lead', ggLead()); else if (isPH()) { const me = G.players.get(G.localId); $('lead').innerHTML = top ? `<b>${escapeHtml(top.name)}</b> ${top.score | 0} pts · YOU ${me ? me.score | 0 : 0}` : ''; } else $('lead').innerHTML = top ? `<b>${escapeHtml(top.name)}</b> ${top.kills} · YOU ${mine ? mine.kills : 0} / ${G.match.scoreLimit}` : '';
      if (G.sbHeld) hudScoreboard(true);
      if (G.match.state === 'ended' && G.endNextAt) $('endNext').textContent = `NEXT MATCH IN ${Math.max(0, Math.ceil(G.endNextAt - now()))}`;
    }
    if (!G.sbHeld && !$('sb').classList.contains('hidden')) hudScoreboard(false);
    updateSunFollow(R.camera.position.x, R.camera.position.z);
    if (G.noLockOnce) { G.noLockOnce = false; if (document.pointerLockElement) document.exitPointerLock(); }
  } else if (G.mode === 'menu') {
    menuScene(dt);
  }
  updateFx(dt);
  updateGore(dt);
  kTrailUpdate(dt);
  renderFrame(G.mode === 'play' ? G.alive && !Intro.on : (MENU.tab === 'loadout' && !MENU.attract));
  if (G.mode === 'play') PROFILE.stats.time += dt;
  // perf / adaptive resolution
  Perf.acc += dt; Perf.frames++;
  if (Perf.acc >= 1) {
    Perf.fps = Perf.frames / Perf.acc; Perf.acc = 0; Perf.frames = 0;
    if (SETTINGS.showFps) $('fps').textContent = `${Math.round(Perf.fps)} FPS · ${Math.round(R.scaleCur * 100)}%${Net.mode === 'client' && G.ping != null ? ' · ' + G.ping + ' ms' : ''}`;
    if (SETTINGS.quality === 'auto' && G.mode === 'play') {
      if (Perf.fps < 42) Perf.lowT++; else Perf.lowT = 0;
      if (Perf.fps > 70) Perf.highT++; else Perf.highT = 0;
      if (Perf.lowT >= 3) {
        Perf.lowT = 0;
        if ((R.autoScale || 1) > 0.6) { R.autoScale = Math.max(0.55, (R.autoScale || 1) - 0.15); onResize(); }
        else if (R.quality !== 'low') { R.quality = 'low'; applyQuality(); }
      }
      if (Perf.highT >= 8 && (R.autoScale || 1) < 1) { Perf.highT = 0; R.autoScale = Math.min(1, R.autoScale + 0.1); onResize(); }
    }
  }
}
let _last = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.0005, (ts - _last) / 1000 || 0.016));
  _last = ts;
  try { tick(dt); } catch (e) { console.error(e); }
}
// client heartbeat on a timer so a backgrounded tab isn't dropped by the host
setInterval(() => { if (Net.mode === 'client' && (G.mode === 'play' || G.loading)) netToHost({ t: 'ping', c: now(), last: G.ping }); }, 1500);
// keep the room alive when the host tabs away (rAF pauses in background tabs)
setInterval(() => {
  if (document.hidden && G.mode === 'play' && Net.mode === 'host') { G.timers.update(0.05); hostTick(0.05); }
}, 50);

async function boot() {
  try {
    try { await Promise.race([Promise.all([document.fonts.load('64px RBang'), document.fonts.load('64px RMark')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
    initTextures();
    initRenderer();
    $('bootS').textContent = 'BUILDING THE SCHOOL…';
    buildMap();
    buildMapMeshes();
    initFx();
    initVM();
    hudInit();
    $('bootS').textContent = 'LOADING SOUNDS…';
    await initAudio();
    await musicInit();
    wireUI(); applyXhSettings();
    wireMenu();
    showMenu();
    $('boot').classList.add('hidden');
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e);
    $('bootS').textContent = 'FAILED TO START: ' + (e.message || e) + ' — try Chrome or Edge with hardware acceleration on.';
  }
}
