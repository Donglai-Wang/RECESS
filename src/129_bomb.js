// ============================================================
//  RECESS — bomb.js : cartoon C4 model, live LCD, first-person arm/defuse rigs,
//  third-person plant visuals, floor-correct placement, bomb sounds
// ============================================================
const BOMB_OL = new THREE.MeshBasicMaterial({ color: 0x15161b, side: THREE.BackSide });
const BOMB_CODE_LEN = 7;
// play the first sound that exists (new samples first, synth fallbacks after)
function playAny(names, opts) { for (const n of names) if (Sfx.buffers[n]) return playSfx(n, opts); return null; }

// free geometry/material/texture owned by a subtree (shared outline material excluded)
function bombDisposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { if (m === BOMB_OL || m === OUTLINE_MAT) continue; if (m.map && m.map.isCanvasTexture) m.map.dispose(); m.dispose(); }
  });
}
function bombLcdMake() {
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 56;
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 2;
  return { cv, g: cv.getContext('2d'), tex, key: '' };
}
// draw LCD text; mode: 'green' | 'red' | 'blue' | 'off'
function bombLcdDraw(L, text, mode = 'green') {
  const k = text + '|' + mode; if (L.key === k) return; L.key = k;
  const g = L.g, W = L.cv.width, H = L.cv.height;
  const bg = mode === 'red' ? '#ff5a4e' : mode === 'blue' ? '#7cc4ff' : mode === 'off' ? '#2a3a2c' : '#9fe870';
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  g.font = '44px RBang, "Arial Black", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillText('88888888'.slice(0, Math.max(5, text.length)), W / 2 + 2, H / 2 + 3);
  g.fillStyle = mode === 'off' ? '#3d5a40' : '#13240f'; g.fillText(text, W / 2, H / 2 + 2);
  L.tex.needsUpdate = true;
}
// The bomb: three dynamite sticks taped together with a timer/keypad box on top.
// Origin at the bottom centre; the readable side (keypad) faces +Z.
function makeBombMesh(opts = {}) {
  const g = new THREE.Group();
  const ol = opts.outline !== false && R.quality !== 'low';
  const mat = (c, em) => toonMat(c, em ? { emissive: c, emissiveIntensity: em } : {});
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, outline = ol, olS = 1.07) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; g.add(mesh);
    if (outline) { const o = new THREE.Mesh(geo, BOMB_OL); o.scale.setScalar(olS); mesh.add(o); }
    return mesh;
  };
  // dynamite sticks
  const stickG = new THREE.CylinderGeometry(0.056, 0.056, 0.44, 12), capG = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 12), bandG = new THREE.CylinderGeometry(0.058, 0.058, 0.03, 12);
  const red = mat(0xe0473c), cap = mat(0xf3dcae), band = mat(0xffd23f);
  for (const z of [-0.112, 0, 0.112]) {
    add(stickG, red, 0, 0.057, z, 0, 0, Math.PI / 2, ol, 1.06);
    for (const x of [-0.223, 0.223]) add(capG, cap, x, 0.057, z, 0, 0, Math.PI / 2, false);
    add(bandG, band, 0.16, 0.057, z, 0, 0, Math.PI / 2, false);
  }
  // tape straps
  const tape = mat(0x2a2d36);
  for (const x of [-0.12, 0.06]) add(new THREE.BoxGeometry(0.045, 0.128, 0.355), tape, x, 0.06, 0, 0, 0, 0, false);
  // timer box
  add(new THREE.BoxGeometry(0.25, 0.055, 0.21), mat(0x3b4352), -0.02, 0.145, 0);
  add(new THREE.BoxGeometry(0.23, 0.012, 0.19), mat(0x55607a), -0.02, 0.177, 0, 0, 0, 0, false);
  // LCD
  const L = bombLcdMake(); g.userData.lcd = L; bombLcdDraw(L, '--:--');
  add(new THREE.BoxGeometry(0.15, 0.012, 0.066), mat(0x15161b), -0.02, 0.183, -0.05, 0, 0, 0, false);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.05), new THREE.MeshBasicMaterial({ map: L.tex }));
  scr.rotation.x = -Math.PI / 2; scr.position.set(-0.02, 0.19, -0.05); g.add(scr);
  // keypad 3x4
  const keyG = new THREE.BoxGeometry(0.026, 0.012, 0.02), keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const col = r === 3 && c === 0 ? 0xff5a4e : r === 3 && c === 2 ? 0x7bd148 : 0xeef0f4;
    const k = add(keyG, mat(col, 0.0001), -0.055 + c * 0.034, 0.186, 0.004 + r * 0.025, 0, 0, 0, false);
    k.userData.base = k.position.y; keys.push(k);
  }
  g.userData.keys = keys;
  // antenna + LED bulb
  add(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), mat(0x2a2d36), 0.085, 0.23, -0.07, 0, 0, 0, false);
  const led = add(new THREE.SphereGeometry(0.017, 10, 8), mat(0xff2a2a, 0.3), 0.085, 0.295, -0.07);
  g.userData.led = led;
  // wires (each in two halves so they can be cut)
  const wires = [];
  for (const [i, col] of [[0, 0xff3b3b], [1, 0x3a86ff], [2, 0xffd23f]].map(([i, c]) => [i, c])) {
    const z = -0.07 + i * 0.07;
    const a = new V3(-0.145, 0.15, z), mid = new V3(-0.215, 0.17 - i * 0.012, z + 0.03), b = new V3(-0.2, 0.09, z * 1.3);
    const half = (p0, pm, p1) => {
      const curve = new THREE.QuadraticBezierCurve3(new V3(0, 0, 0), pm.clone().sub(p0), p1.clone().sub(p0));
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.007, 5), mat(col));
      m.position.copy(p0); g.add(m); return m;
    };
    const midPt = a.clone().lerp(mid, 0.5).lerp(mid.clone().lerp(b, 0.5), 0.5);
    const w1 = half(a, a.clone().lerp(mid, 0.8), midPt), w2 = half(b, b.clone().lerp(mid, 0.8), midPt);
    wires.push([w1, w2]);
  }
  g.userData.wires = wires;
  return g;
}
function bombCutWire(mesh, i, on = true) {
  const w = mesh && mesh.userData.wires && mesh.userData.wires[i]; if (!w) return;
  for (const h of w) { h.scale.setScalar(on ? 0.78 : 1); h.rotation.z = on ? (h === w[0] ? 0.25 : -0.35) : 0; }
}
function bombResetLook(mesh) {
  if (!mesh) return;
  for (let i = 0; i < 3; i++) bombCutWire(mesh, i, false);
  for (const k of mesh.userData.keys) { k.position.y = k.userData.base; k.material.emissiveIntensity = 0.0001; }
  bombLcdDraw(mesh.userData.lcd, '--:--');
}
function bombLed(mesh, on, col) {
  const led = mesh && mesh.userData.led; if (!led) return;
  led.material.emissiveIntensity = on ? 3 : 0.25; led.scale.setScalar(on ? 1.7 : 1);
  if (col !== undefined) { led.material.color.setHex(col); led.material.emissive.setHex(col); }
}

// ---------------- world bomb (planted / dropped / carried) ----------------
function dfBombVisual() {
  if (!DF.bombMesh) { DF.bombMesh = makeBombMesh(); R.scene.add(DF.bombMesh); }
  const b = DF.bomb, m = DF.bombMesh;
  m.visible = b.st === 'planted' || b.st === 'dropped' || b.st === 'defused' || (b.st === 'carried' && b.c && b.c !== G.localId);
  if (b.st === 'planted' || b.st === 'dropped' || b.st === 'defused') {
    m.position.set(b.x, b.y + 0.005, b.z);
    m.rotation.set(0, b.yaw != null ? b.yaw : rand(0, TAU), 0); m.scale.setScalar(1.25);
  }
  if (b.st === 'planted') { bombResetLook(m); bombLed(m, false, 0xff2a2a); }
  if (b.st === 'defused') { for (let i = 0; i < 3; i++) bombCutWire(m, i, true); bombLcdDraw(m.userData.lcd, 'SAFE', 'blue'); bombLed(m, false, 0x3a86ff); }
  if (b.st === 'dropped') { bombResetLook(m); bombLcdDraw(m.userData.lcd, '--:--', 'off'); }
  DF.beepT = 0;
}
// per-frame world-bomb animation (called from dfHud)
function dfBombTick(dt) {
  const b = DF.bomb, m = DF.bombMesh; if (!m) return;
  if (b.st === 'planted') {
    const t = dfTimeLeft(), s = Math.ceil(t);
    bombLcdDraw(m.userData.lcd, `00:${String(Math.max(0, s)).padStart(2, '0')}`, t < 10 && (now() * 4 | 0) % 2 ? 'red' : 'green');
    if (DF.defusingId) {
      const need = DF.defuseKit ? DF.kitTime : DF.defuseTime, p = clamp((now() - (DF.defuseT0 || now())) / need, 0, 1);
      for (let i = 0; i < 3; i++) bombCutWire(m, i, p > (i + 1) / 3.2);
    } else for (let i = 0; i < 3; i++) bombCutWire(m, i, false);
  } else if (b.st === 'dropped') {
    m.rotation.y += dt * 0.9;
    m.position.y = b.y + 0.06 + Math.sin(now() * 3) * 0.04;
  }
  // a teammate is arming the bomb: show it on the ground in front of them
  const tp = DF.tpPlant;
  if (tp) {
    const p = G.players.get(tp.id);
    if (!p || !p.vis || !p.alive || DF.bomb.st !== 'carried') { dfTpPlantEnd(); return; }
    if (!DF.tpBomb) { DF.tpBomb = makeBombMesh({ outline: false }); R.scene.add(DF.tpBomb); }
    const v = p.vis, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), x = v.x + fx * 0.5, z = v.z + fz * 0.5;
    const fy = floorHeight(x, z, 0.15, v.y + 0.6);
    DF.tpBomb.visible = true; DF.tpBomb.scale.setScalar(1.25);
    DF.tpBomb.position.set(x, (fy > -100 ? fy : v.y) + 0.005, z); DF.tpBomb.rotation.set(0, v.yaw, 0);
    const n = Math.min(BOMB_CODE_LEN, Math.floor((now() - tp.t0) / DF.plantTime * (BOMB_CODE_LEN + 1)));
    if (n !== tp.n) { tp.n = n; bombLcdDraw(DF.tpBomb.userData.lcd, '*'.repeat(n) || '_', 'green'); const k = DF.tpBomb.userData.keys[randi(0, 11)]; k.material.emissiveIntensity = 0.8; setTimeout(() => { k.material.emissiveIntensity = 0.0001; }, 120); if (n > 0) playAny(['bomb_key', 'beep'], { pos: [x, v.y + 0.3, z], vol: 0.5, range: 16, rate: rand(1.1, 1.4), pitchVar: 0 }); }
    if (DF.bombMesh && DF.bomb.c === tp.id) DF.bombMesh.visible = false;
  }
}
function dfTpPlantStart(id) { if (id === G.localId) return; DF.tpPlant = { id, t0: now(), n: -1 }; }
function dfTpPlantEnd() { DF.tpPlant = null; if (DF.tpBomb) { DF.tpBomb.visible = false; bombResetLook(DF.tpBomb); } }

// ---------------- first-person rig (arming / defusing) ----------------
const FPB = { rig: null, bomb: null, rh: null, lh: null, cut: null, kind: null, t: 0, out: 0, code: '', pressed: -1, done: false };
function fpHand(skin, sleeve, pose) {
  const h = new THREE.Group(), sk = toonMat(skin), sl = toonMat(sleeve);
  const box = (w, hh, d, x, y, z, m, rx = 0, ol = true) => { const geo = new THREE.BoxGeometry(w, hh, d); const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.rotation.x = rx; h.add(b); if (ol) { const o = new THREE.Mesh(geo, BOMB_OL); o.scale.set(1 + 0.012 / w, 1 + 0.012 / hh, 1 + 0.012 / d); b.add(o); } return b; };
  if (pose === 'point') {
    box(0.022, 0.07, 0.022, 0, 0.035, 0, sk, 0.25);             // index finger pointing down, tip at origin
    box(0.075, 0.05, 0.075, 0.022, 0.085, 0.045, sk);           // back of the hand
    box(0.055, 0.03, 0.035, 0.03, 0.055, 0.0, sk);              // curled fingers
    box(0.022, 0.045, 0.022, -0.026, 0.07, 0.05, sk, -0.6);     // thumb
    box(0.058, 0.058, 0.16, 0.04, 0.09, 0.15, sk, -0.12, false); // wrist
    box(0.09, 0.09, 0.36, 0.06, 0.11, 0.36, sl, -0.12);         // sleeve
  } else if (pose === 'grip') {
    box(0.032, 0.09, 0.085, 0, 0, 0, sk);                       // palm on the side
    box(0.06, 0.022, 0.085, 0.03, 0.05, 0, sk);                 // fingers over the top
    box(0.05, 0.05, 0.16, -0.03, -0.02, 0.1, sk, 0.25, false);
    box(0.085, 0.085, 0.34, -0.06, -0.06, 0.3, sl, 0.25);
  } else { // cutters in hand
    box(0.07, 0.07, 0.04, 0, 0.0, 0.02, sk);
    box(0.055, 0.055, 0.16, 0, -0.01, 0.12, sk, 0.2, false);
    box(0.085, 0.085, 0.34, 0, -0.04, 0.32, sl, 0.2);
    const cm = toonMat(0xff4f4f), mm = toonMat(0xb8c0cc);
    const j1 = new THREE.Group(), j2 = new THREE.Group(); h.add(j1); h.add(j2);
    const part = (grp, w, hh, d, x, y, z, m) => { const geo = new THREE.BoxGeometry(w, hh, d), b = new THREE.Mesh(geo, m); b.position.set(x, y, z); grp.add(b); const o = new THREE.Mesh(geo, BOMB_OL); o.scale.set(1 + 0.01 / w, 1 + 0.01 / hh, 1 + 0.01 / d); b.add(o); };
    part(j1, 0.016, 0.016, 0.12, -0.012, 0.0, 0.0, cm); part(j1, 0.01, 0.012, 0.06, -0.006, 0.0, -0.085, mm);
    part(j2, 0.016, 0.016, 0.12, 0.012, 0.0, 0.0, cm); part(j2, 0.01, 0.012, 0.06, 0.006, 0.0, -0.085, mm);
    j1.position.set(0, 0.01, -0.04); j2.position.set(0, 0.01, -0.04);
    h.userData.jaws = [j1, j2];
  }
  return h;
}
function fpRigBuild(kind) {
  fpRigDispose();
  const prof = myProfile(), sleeve = isDF() ? dispColor(G.players.get(G.localId)) : prof.color;
  const rig = new THREE.Group(); R.vmScene.add(rig);
  const bomb = makeBombMesh(); rig.add(bomb);
  if (kind === 'defuse') bombLcdDraw(bomb.userData.lcd, '00:' + String(Math.ceil(dfTimeLeft())).padStart(2, '0'));
  else bombLcdDraw(bomb.userData.lcd, '_');
  const lh = fpHand(prof.skin, sleeve, 'grip'); bomb.add(lh); lh.position.set(-0.27, 0.085, 0.02); lh.rotation.y = 0.15; lh.scale.setScalar(0.8);
  const rh = fpHand(prof.skin, sleeve, kind === 'defuse' ? 'cut' : 'point'); bomb.add(rh);
  Object.assign(FPB, { rig, bomb, rh, lh, kind, t: 0, out: 0, code: Array.from({ length: BOMB_CODE_LEN }, () => randi(0, 8)).join(''), pressed: -1, done: false, cutN: 0 });
  VM.holder.visible = false;
  return rig;
}
function fpRigDispose() {
  if (FPB.rig) { R.vmScene.remove(FPB.rig); bombDisposeTree(FPB.rig); }
  FPB.rig = null; FPB.kind = null;
  if (VM.holder) VM.holder.visible = true;
}
// smoothstep helpers
const _ease = u => u * u * (3 - 2 * u);
function fpBombUpdate(dt) {
  const act = DF.myAct;
  if (act && G.alive && (act.k === 'plant' || act.k === 'defuse')) {
    if (!FPB.rig || FPB.kind !== act.k) fpRigBuild(act.k);
    FPB.out = 0;
  } else if (FPB.rig) {
    FPB.out += dt;
    if (FPB.out > 0.28 || !G.alive) { fpRigDispose(); if (G.w) G.w.switchP = 0; }
  }
  if (!FPB.rig) return;
  const rig = FPB.rig, bomb = FPB.bomb;
  const T = act ? (now() - act.t0) : 0, need = act ? act.need : 1, u = clamp(T / need, 0, 1);
  // rig placement: rise in, settle, sink out
  const inK = _ease(clamp(T / 0.35, 0, 1)), outK = _ease(clamp(FPB.out / 0.28, 0, 1));
  const breathe = Math.sin(now() * 2.2) * 0.004;
  rig.position.set(0.0, lerp(-0.6, -0.185, inK) - outK * 0.5 + breathe, -0.47);
  rig.rotation.set(lerp(0.3, 0.8, inK), lerp(0.35, 0, inK), 0);
  bomb.scale.setScalar(0.62);
  if (FPB.kind === 'plant') {
    // typing: BOMB_CODE_LEN key presses between 22% and 90%
    const a = 0.22, b = 0.9, seg = (b - a) / BOMB_CODE_LEN;
    const keys = bomb.userData.keys;
    let i = Math.floor((u - a) / seg); i = clamp(i, -1, BOMB_CODE_LEN - 1);
    const local = u < a ? 0 : clamp((u - a - i * seg) / seg, 0, 1);
    const keyOf = n => keys[[0, 1, 2, 3, 4, 5, 6, 7, 8, 10][+FPB.code[n] || 0]];
    const prevK = i > 0 ? keyOf(i - 1) : keys[4], curK = i >= 0 ? keyOf(i) : keys[4];
    const mv = _ease(clamp(local / 0.5, 0, 1)), press = local > 0.5 && local < 0.75 ? Math.sin((local - 0.5) / 0.25 * Math.PI) : 0;
    const px = lerp(prevK.position.x, curK.position.x, mv), pz = lerp(prevK.position.z, curK.position.z, mv);
    const hover = u < a ? 0.09 - 0.05 * (u / a) : 0.04;
    FPB.rh.position.set(px, 0.192 + hover * (1 - press) + 0.006 * (1 - press), pz);
    FPB.rh.rotation.set(-0.1, 0.75, -0.05); FPB.rh.scale.setScalar(0.6);
    if (i >= 0 && local > 0.62 && FPB.pressed < i) {
      FPB.pressed = i;
      curK.position.y = curK.userData.base - 0.005; curK.material.emissiveIntensity = 0.9;
      setTimeout(() => { curK.position.y = curK.userData.base; curK.material.emissiveIntensity = 0.0001; }, 110);
      bombLcdDraw(bomb.userData.lcd, '*'.repeat(i + 1));
      playAny(['bomb_key', 'beep'], { vol: 0.55, rate: 0.9 + (+FPB.code[i]) * 0.05, pitchVar: 0 });
      bombLed(bomb, true); setTimeout(() => bombLed(bomb, false), 70);
    }
    if (u >= 0.92 && !FPB.done) { FPB.done = true; bombLcdDraw(bomb.userData.lcd, 'ARMED', 'red'); playAny(['bomb_armed', 'beep'], { vol: 0.6, rate: 0.8, pitchVar: 0 }); }
  } else {
    // defusing: cutters move wire to wire and snip
    const wires = bomb.userData.wires, n = Math.min(2, Math.floor(u * 3)), local = u * 3 - n;
    const w = wires[n][0], tgt = w.position;
    const reach = _ease(clamp(local / 0.55, 0, 1));
    FPB.rh.position.set(tgt.x - 0.02 + (1 - reach) * 0.08, tgt.y + 0.03 + (1 - reach) * 0.06, tgt.z + 0.08 + (1 - reach) * 0.06);
    FPB.rh.rotation.set(-0.5, -0.6, 0); FPB.rh.scale.setScalar(0.75);
    const snap = local > 0.55 && local < 0.9 ? Math.sin((local - 0.55) / 0.35 * Math.PI) : 0;
    const [j1, j2] = FPB.rh.userData.jaws; j1.rotation.y = 0.25 * (1 - snap); j2.rotation.y = -0.25 * (1 - snap);
    if (local > 0.8 && FPB.cutN <= n) { FPB.cutN = n + 1; bombCutWire(bomb, n, true); playAny(['defuse_snip', 'dry_fire'], { vol: 0.7, rate: 1.3, pitchVar: 0 }); }
    const tl = dfTimeLeft();
    bombLcdDraw(bomb.userData.lcd, (now() * 9 | 0) % 7 === 0 ? 'ERR0R' : `00:${String(Math.ceil(tl)).padStart(2, '0')}`, tl < 10 ? 'red' : 'green');
  }
}

// ---------------- HUD: arming code / wire panel ----------------
function dfActHud() {
  const pg = $('dfProg'), a = DF.myAct;
  if (!a) { pg.classList.add('hidden'); pg._h = ''; return; }
  const p = clamp((now() - a.t0) / a.need, 0, 1);
  pg.classList.remove('hidden');
  if (a.k === 'plant') {
    const shown = FPB.kind === 'plant' ? FPB.pressed + 1 : Math.floor(p * BOMB_CODE_LEN);
    const html = `<div class="pl gfx">ARMING THE BOMB</div><div class="code">${Array.from({ length: BOMB_CODE_LEN }, (_, i) => `<b class="${i < shown ? 'on' : ''}">${i < shown ? (FPB.code[i] || '*') : ''}</b>`).join('')}</div><div class="pb"><i style="background:#ff9a52"></i></div>`;
    if (pg._h !== html) { pg.innerHTML = html; pg._h = html; }
  } else {
    const cut = Math.min(3, Math.floor(p * 3.2));
    const html = `<div class="pl gfx" style="color:#7cc4ff">DEFUSING${DF.inv && DF.inv.kit ? ' · KIT' : ''}</div><div class="wires">${['#ff3b3b', '#3a86ff', '#ffd23f'].map((c, i) => `<i class="${i < cut ? 'cut' : ''}" style="--c:${c}"></i>`).join('')}</div><div class="pb"><i style="background:#5b9dff"></i></div>`;
    if (pg._h !== html) { pg.innerHTML = html; pg._h = html; }
  }
  const bi = pg.querySelector('.pb i'); if (bi) bi.style.width = (p * 100).toFixed(1) + '%';
}

// ---------------- explosion: cartoon KA-BOOM ----------------
function dfBoomText(x, y, z) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.translate(256, 128); g.rotate(-0.12);
  // spiky burst
  g.beginPath();
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 105 : 125 + Math.random() * 20; g.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r); }
  g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#15161b'; g.stroke();
  g.font = '120px RBang, "Arial Black", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 16; g.strokeStyle = '#15161b'; g.strokeText('KA-BOOM!', 0, 6);
  g.fillStyle = '#ff4f3a'; g.fillText('KA-BOOM!', 0, 6);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('KA-BOOM!', -3, 1);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.position.set(x, y + 5, z); sp.renderOrder = 50; R.scene.add(sp);
  const t0 = now();
  const step = () => {
    const t = now() - t0;
    const s = t < 0.25 ? _ease(t / 0.25) * 16 : 16 + (t - 0.25) * 2;
    sp.scale.set(s, s / 2, 1); sp.position.y = y + 5 + t * 1.5;
    sp.material.opacity = t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / 0.6);
    if (t < 2.2 && G.mode === 'play') requestAnimationFrame(step); else { R.scene.remove(sp); tex.dispose(); sp.material.dispose(); }
  };
  requestAnimationFrame(step);
  // shockwave ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 40), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.15, z); R.scene.add(ring);
  const r0 = now();
  const rs = () => { const t = now() - r0; ring.scale.setScalar(1 + t * 38); ring.material.opacity = Math.max(0, 0.9 - t * 1.6); if (t < 0.6 && G.mode === 'play') requestAnimationFrame(rs); else { R.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); } };
  requestAnimationFrame(rs);
}
