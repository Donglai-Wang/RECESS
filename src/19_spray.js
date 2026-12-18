// ============================================================
//  RECESS — spray.js : graffiti sprays (X). One spray per player at a time, synced to everyone.
// ============================================================
const SPRAYS = ['TAG', 'SMILEY', 'CROWN', 'GG', 'SKULL', 'HEART', 'LOL', 'STAR'];
const SPR = { meshes: new Map(), tex: new Map(), cd: 0 };
function sprayTexture(design, name, col) {
  const key = design + '|' + name + '|' + col;
  if (SPR.tex.has(key)) return SPR.tex.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d'), c = hexCss(col), ink = '#15161b';
  g.translate(128, 128); g.rotate(-0.12);
  const drips = (n, w) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * w, h = 18 + Math.random() * 44; g.fillRect(x, 20, 6, h); g.beginPath(); g.arc(x + 3, 20 + h, 5, 0, TAU); g.fill(); } };
  const bubble = (txt, size) => {
    g.font = `${size}px RBang, "Arial Black", Impact`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * 0.22; g.strokeStyle = ink; g.strokeText(txt, 0, 0);
    g.fillStyle = c; g.fillText(txt, 0, 0);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText(txt, -2, -4);
  };
  if (design === 0) { // name tag
    const t = (name || 'RECESS').toUpperCase().slice(0, 10);
    drips(6, 150); bubble(t, Math.min(96, 560 / Math.max(3, t.length)));
    g.font = '28px RMark, cursive'; g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 6; g.strokeText('was here', 30, 62); g.fillText('was here', 30, 62);
  } else if (design === 1) { // smiley
    g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 88, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.ellipse(-30, -22, 11, 18, 0, 0, TAU); g.ellipse(30, -22, 11, 18, 0, 0, TAU); g.fill();
    g.lineWidth = 12; g.beginPath(); g.arc(0, 8, 50, 0.25, Math.PI - 0.25); g.stroke(); drips(3, 120);
  } else if (design === 2) { // crown
    g.fillStyle = '#ffd23f'; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath();
    g.moveTo(-90, 50); g.lineTo(-90, -40); g.lineTo(-45, 0); g.lineTo(0, -70); g.lineTo(45, 0); g.lineTo(90, -40); g.lineTo(90, 50); g.closePath(); g.fill(); g.stroke();
    for (const [x, y] of [[-90, -46], [0, -78], [90, -46]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.stroke(); }
  } else if (design === 3) { bubble('GG', 120); drips(5, 140); }
  else if (design === 4) { // skull
    g.fillStyle = '#f4f1ea'; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.arc(0, -14, 78, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(46, 70); g.lineTo(-46, 70); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = c; g.beginPath(); g.arc(-30, -6, 22, 0, TAU); g.arc(30, -6, 22, 0, TAU); g.fill();
    g.fillStyle = ink; g.beginPath(); g.moveTo(0, 22); g.lineTo(-10, 40); g.lineTo(10, 40); g.fill();
    for (let i = -2; i <= 2; i++) g.fillRect(i * 15 - 3, 52, 6, 18);
  } else if (design === 5) { // heart
    g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 80);
    g.bezierCurveTo(-120, 0, -70, -100, 0, -40); g.bezierCurveTo(70, -100, 120, 0, 0, 80); g.fill(); g.stroke(); drips(3, 80);
  } else if (design === 6) { bubble('LOL', 110); drips(6, 160); }
  else { // star
    g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 40 : 96; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  SPR.tex.set(key, tex);
  return tex;
}
// local: try to spray where we look
function sprayLocal() {
  if (!G.alive || now() < SPR.cd || G.mode !== 'play') return false;
  const c = R.camera, f = _v1.set(0, 0, -1).applyQuaternion(c.quaternion);
  const r = rayWorld(c.position.x, c.position.y, c.position.z, f.x, f.y, f.z, 6.5);
  if (!r) { hudChat('', 'Get closer to a wall to spray.', 0, true); return false; }
  SPR.cd = now() + 8;
  const p = [c.position.x + f.x * r.t, c.position.y + f.y * r.t, c.position.z + f.z * r.t];
  netToHost({ t: 'spray', p: p.map(r2), n: [r2(r.nx), r2(r.ny), r2(r.nz)], d: clamp(SETTINGS.spray | 0, 0, SPRAYS.length - 1), ry: r3(G.me.yaw) });
  return true;
}
// host: validate and relay
function sprayHost(msg, p) {
  if (!p.alive || G.hostT < (p.sprayOk || 0)) return;
  const s = hostState(p); if (!s || !Array.isArray(msg.p) || !Array.isArray(msg.n)) return;
  const P = msg.p.slice(0, 3).map(Number), N = msg.n.slice(0, 3).map(Number);
  if (!P.concat(N).every(Number.isFinite) || Math.hypot(P[0] - s.x, P[1] - s.y - 1.5, P[2] - s.z) > 8.5) return;
  p.sprayOk = G.hostT + 6;
  netBroadcast({ t: 'spray', id: p.id, p: P.map(r2), n: N.map(r2), d: clamp(msg.d | 0, 0, SPRAYS.length - 1), ry: Number.isFinite(+msg.ry) ? r3(+msg.ry % TAU) : 0 });
}
// everyone: draw it
function sprayClient(msg) {
  const pl = G.players.get(msg.id); if (!pl) return;
  const old = SPR.meshes.get(msg.id); if (old) { R.scene.remove(old); old.geometry.dispose(); old.material.dispose(); }
  const tex = sprayTexture(msg.d | 0, pl.name, isDF() ? dispColor(pl) : pl.color);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, opacity: 0.95, fog: true }));
  const n = new V3(msg.n[0], msg.n[1], msg.n[2]).normalize();
  m.position.set(msg.p[0] + n.x * 0.02, msg.p[1] + n.y * 0.02, msg.p[2] + n.z * 0.02);
  m.lookAt(m.position.clone().add(n));
  if (Math.abs(n.y) > 0.7) m.rotateZ(-(msg.ry || 0) * Math.sign(n.y)); // floor sprays face the sprayer
  m.renderOrder = 4; m.scale.setScalar(0.2);
  R.scene.add(m); SPR.meshes.set(msg.id, m);
  const t0 = now(); const grow = () => { const k = Math.min(1, (now() - t0) / 0.35); m.scale.setScalar(0.2 + 0.8 * smooth(k)); if (k < 1 && m.parent) requestAnimationFrame(grow); }; requestAnimationFrame(grow);
  playAny(['smoke_hiss', 'whoosh'], { pos: msg.p, vol: 0.55, rate: 1.9, range: 16 });
  playAny(['grenade_bounce'], { pos: msg.p, vol: 0.25, rate: 1.6, range: 10, delay: 0.32 });
}
function sprayRemove(id) { const m = SPR.meshes.get(id); if (m) { R.scene.remove(m); m.geometry.dispose(); m.material.dispose(); SPR.meshes.delete(id); } }
function sprayClearAll() { for (const m of SPR.meshes.values()) { R.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } SPR.meshes.clear(); SPR.cd = 0; }
// customize tab picker
function renderSprayChips() {
  const el = $('sprays'); if (!el) return;
  el.innerHTML = SPRAYS.map((s, i) => `<div class="chip ${i === (SETTINGS.spray | 0) ? 'on' : ''}" data-i="${i}">${s}</div>`).join('');
  el.querySelectorAll('.chip').forEach(c => c.onclick = () => { SETTINGS.spray = +c.dataset.i; saveSettings(); uiClick(); playAny(['smoke_hiss'], { vol: 0.3, rate: 2 }); renderSprayChips(); });
}
