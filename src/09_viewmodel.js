// ============================================================
//  RECESS — viewmodel.js : first-person arms + gun with juicy animation
// ============================================================
// Public API (stable): VM.root, VM.holder, VM.gun, initVM(), vmEquip(id, skin, jersey), updateVM(st),
// vmFire(W), vmMelee(heavy), vmInspect(), vmLand(v).
// Hands are ONE InstancedMesh (+ one ink hull) under VM.root, posed every frame from "sockets" on the
// gun model (or from the knife animation). They hide automatically whenever VM.holder.visible === false,
// so a custom first-person animation (e.g. bomb plant) can hide VM.holder and add its own Group to VM.root.
const _vmFl = new V3();
const VM = {
  root: null, holder: null, gun: null, id: null,
  kickZ: new Spring(260, 20), kickR: new Spring(220, 18), kickY: new Spring(180, 16),
  swayX: new Spring(90, 13), swayY: new Spring(90, 13), landY: new Spring(120, 11), tilt: new Spring(80, 12),
  bob: 0, adsT: 0, sprintT: 0, slideT: 0, switchT: 1, switching: 0,
  reloadT: -1, reloadDur: 1, pumpT: -1, boltT: -1, meleeT: -1, meleeHeavy: false, inspectT: -1,
  shells: [], flash: null, flashT: 0, accent: 0xffd23f,
  // rig / animation state
  hands: null, arms: null, armsInk: null, skin: 0xf2c7a5, drawT: 9, drawDur: 0.5, fresh: false,
  kHand: null, kMount: null, knife: null, lhRel: 0, rhBolt: 0, shellLH: null, magDrop: null, chT: new Float32Array(10),
};
const VM_ELBOW = { R: new V3(0.3, -0.52, 0.12), L: new V3(-0.34, -0.5, 0.1) };

function initVM() {
  VM.root = new THREE.Group(); R.vmScene.add(VM.root);
  VM.holder = new THREE.Group(); VM.root.add(VM.holder);
  VM.kHand = new THREE.Object3D(); VM.kMount = new THREE.Object3D(); VM.kHand.add(VM.kMount);
  VM.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.tex.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  VM.flash.visible = false; R.vmScene.add(VM.flash);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.03), toonMat(GUNCOL.brass));
    m.visible = false; R.vmScene.add(m);
    VM.shells.push({ m, v: new V3(), av: new V3(), t: 0 });
  }
  vmInitHands();
}

// ------------------------------------------------------------
//  cartoon hand rig (boxes on bones, drawn as one InstancedMesh)
// ------------------------------------------------------------
const VM_FING = [[-0.0255, 0.03, 0.026], [-0.0085, 0.032, 0.028], [0.0085, 0.03, 0.026], [0.0245, 0.025, 0.021]];
// finger curls [knuckle, mid] x4 (index..pinky), thumb [yaw out, curl, tip bend]
const HPOSE = {
  grip: [0.55, 0.5, 1.45, 1.4, 1.5, 1.4, 1.5, 1.35, -0.35, 0.95, 0.5],
  fore: [1.0, 0.85, 1.1, 0.9, 1.15, 0.9, 1.2, 0.9, 0.25, 0.45, 0.25],
  mag: [1.05, 0.95, 1.15, 1.0, 1.2, 1.0, 1.25, 1.0, 0.0, 0.8, 0.4],
  pinch: [1.0, 0.95, 1.5, 1.5, 1.6, 1.5, 1.6, 1.5, -0.1, 1.0, 0.6],
  cup: [0.7, 0.55, 0.8, 0.6, 0.9, 0.65, 1.0, 0.7, 0.25, 0.4, 0.2],
  nade: [1.0, 0.85, 1.1, 0.9, 1.15, 0.95, 1.2, 1.0, -0.15, 0.85, 0.5],
  knife: [1.35, 1.3, 1.5, 1.4, 1.55, 1.4, 1.55, 1.4, -0.3, 1.05, 0.65],
  open: [0.15, 0.1, 0.12, 0.1, 0.15, 0.1, 0.2, 0.12, 0.5, 0.2, 0.1],
  shell: [0.8, 0.7, 1.3, 1.2, 1.5, 1.4, 1.5, 1.4, 0.0, 0.9, 0.5],
  point: [0.05, 0.05, 1.5, 1.4, 1.55, 1.4, 1.55, 1.4, -0.3, 1.0, 0.6],
};
function vmMakeHand(s) {
  const Q = HAND_S;
  const H = { s, wrist: new THREE.Object3D(), arm: new THREE.Object3D(), boxes: [], fing: [], thumb: null, pose: HPOSE.grip.slice(), tgt: HPOSE.grip.slice(), on: true };
  const add = (par, w, h, d, x, y, z, col) => { const o = new THREE.Object3D(); o.position.set(x * Q, y * Q, z * Q); o.userData.sz = [w * Q, h * Q, d * Q]; o.userData.col = col; par.add(o); H.boxes.push(o); return o; };
  add(H.wrist, 0.068, 0.031, 0.072, 0, 0, -0.035, 'skin');                // palm
  add(H.wrist, 0.066, 0.044, 0.024, 0, 0.002, 0.006, 'band');             // sweatband
  for (const f of VM_FING) {
    const k = new THREE.Object3D(); k.position.set(f[0] * s * Q, -0.002 * Q, -0.068 * Q); H.wrist.add(k);
    add(k, 0.0158, 0.0185, f[1], 0, 0, -f[1] / 2 + 0.002, 'skin');
    const j = new THREE.Object3D(); j.position.set(0, 0, (-f[1] + 0.002) * Q); k.add(j);
    add(j, 0.0148, 0.0165, f[2], 0, 0, -f[2] / 2 + 0.002, 'skin');
    H.fing.push([k, j]);
  }
  const tb = new THREE.Object3D(); tb.position.set(-0.03 * s * Q, -0.009 * Q, -0.024 * Q); tb.rotation.order = 'YXZ'; H.wrist.add(tb);
  add(tb, 0.0195, 0.0185, 0.032, 0, 0, -0.014, 'skin');
  const tj = new THREE.Object3D(); tj.position.set(0, 0, -0.03 * Q); tb.add(tj);
  add(tj, 0.0175, 0.0165, 0.026, 0, 0, -0.011, 'skin');
  H.thumb = [tb, tj];
  add(H.arm, 0.06, 0.054, 0.3, 0, 0, 0.15, 'skin');                       // forearm
  add(H.arm, 0.094, 0.088, 0.5, 0, 0, 0.5, 'jersey');                      // sleeve
  add(H.arm, 0.1, 0.094, 0.03, 0, 0, 0.262, 'cuff');                       // sleeve cuff stripe
  return H;
}
function vmInitHands() {
  VM.hands = { R: vmMakeHand(1), L: vmMakeHand(-1) };
  const n = VM.hands.R.boxes.length + VM.hands.L.boxes.length;
  const geo = gkCBGeo(1, 1, 1, 0.16).clone(); geo.deleteAttribute('edge');
  VM.arms = new THREE.InstancedMesh(geo, toonMat(0xffffff), n);
  VM.armsInk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gkMat('ink'), n);
  VM.arms.frustumCulled = VM.armsInk.frustumCulled = false;
  VM.root.add(VM.arms); VM.root.add(VM.armsInk);
  for (const k of ['R', 'L']) { VM.root.add(VM.hands[k].wrist); VM.root.add(VM.hands[k].arm); }
  vmHandColors(0xf2c7a5, 0xffd23f);
}
function vmHandColors(skin, jersey) {
  const c = new THREE.Color(); let i = 0;
  const band = new THREE.Color(jersey).multiplyScalar(0.8).getHex();
  for (const k of ['R', 'L']) for (const b of VM.hands[k].boxes) { const u = b.userData.col; c.setHex(u === 'skin' ? skin : u === 'band' ? band : jersey); if (u === 'cuff') c.setHex(0xf4f1ea); VM.arms.setColorAt(i++, c); }
  if (VM.arms.instanceColor) VM.arms.instanceColor.needsUpdate = true;
}
function vmPose(H, name, w = 1) { const p = HPOSE[name] || HPOSE.grip; if (w >= 1) { for (let i = 0; i < 11; i++) H.tgt[i] = p[i]; } else for (let i = 0; i < 11; i++) H.tgt[i] = lerp(H.tgt[i], p[i], w); }
function vmApplyPose(H, dt) {
  const P = H.pose, T = H.tgt, k = 1 - Math.exp(-28 * dt);
  for (let i = 0; i < 11; i++) P[i] += (T[i] - P[i]) * k;
  for (let f = 0; f < 4; f++) { H.fing[f][0].rotation.x = -P[f * 2]; H.fing[f][1].rotation.x = -P[f * 2 + 1]; }
  H.thumb[0].rotation.set(-P[9], H.s * (P[8] + 0.35), H.s * 0.5);
  H.thumb[1].rotation.x = -P[10];
}
const _hm = new THREE.Matrix4(), _hs = new THREE.Matrix4(), _hinv = new THREE.Matrix4(), _hq = new THREE.Quaternion(), _hz = new V3(0, 0, 1), _hd = new V3(), _vmHp = new V3(), _hq2 = new THREE.Quaternion(), _hsc = new V3();
function vmUpdateArms() {
  if (!VM.arms) return;
  const vis = VM.holder.visible && VM.root.visible;
  VM.arms.visible = VM.armsInk.visible = vis;
  if (!vis) return;
  VM.root.updateMatrixWorld(true);
  for (const k of ['R', 'L']) {
    const H = VM.hands[k];
    _hd.copy(VM_ELBOW[k]).sub(H.wrist.position);
    const dist = _hd.length(); _hd.normalize();
    // sleeve ends at the (off-screen) elbow anchor so the arm never crosses the camera
    const sl = H.boxes[H.boxes.length - 2], fa = H.boxes[H.boxes.length - 3], cu = H.boxes[H.boxes.length - 1];
    const faL = Math.min(0.3, Math.max(0.08, dist - 0.06)); fa.userData.sz[2] = faL; fa.position.z = faL / 2;
    const sL = Math.max(0.02, dist - faL + 0.02); sl.userData.sz[2] = sL; sl.position.z = faL - 0.02 + sL / 2; cu.position.z = faL - 0.02 + 0.015; cu.visible = dist > faL + 0.02;
    H.arm.position.copy(H.wrist.position);
    H.arm.quaternion.setFromUnitVectors(_hz, _hd);
    H.arm.updateMatrixWorld(true); H.wrist.updateMatrixWorld(true);
  }
  _hinv.copy(VM.root.matrixWorld).invert();
  let i = 0;
  const D = 0.0052;
  for (const k of ['R', 'L']) {
    const H = VM.hands[k];
    for (const b of H.boxes) {
      const sz = b.userData.sz;
      if (!H.on) { _hm.makeScale(0, 0, 0); VM.arms.setMatrixAt(i, _hm); VM.armsInk.setMatrixAt(i, _hm); i++; continue; }
      _hm.multiplyMatrices(_hinv, b.matrixWorld);
      _hs.makeScale(sz[0], sz[1], sz[2]); VM.arms.setMatrixAt(i, _hs.premultiply(_hm));
      _hs.makeScale(sz[0] + D, sz[1] + D, sz[2] + D); VM.armsInk.setMatrixAt(i, _hs.premultiply(_hm));
      i++;
    }
  }
  VM.arms.instanceMatrix.needsUpdate = true; VM.armsInk.instanceMatrix.needsUpdate = true;
}
// place a wrist from a weighted list of socket objects [[obj, w], ...] (sequential blend)
function vmPlaceWrist(H, list) {
  let first = true;
  for (const [o, w] of list) {
    if (!o || w <= 0.001) continue;
    o.updateMatrixWorld(true);
    _hm.multiplyMatrices(_hinv, o.matrixWorld); _hm.decompose(_vmHp, _hq2, _hsc);
    if (first) { H.wrist.position.copy(_vmHp); H.wrist.quaternion.copy(_hq2); first = false; }
    else { H.wrist.position.lerp(_vmHp, w); H.wrist.quaternion.slerp(_hq2, w); }
  }
}

// ------------------------------------------------------------
//  keyframe clips: keys {t, p:[x,y,z], r:[x,y,z], g, a, b, c, h(old tangent)} -> cubic Hermite (Catmull-Rom tangents)
//  channels: 0-2 pos, 3-5 rot, 6 g, 7 a, 8 b, 9 c. Missing fields carry over from the previous key.
// ------------------------------------------------------------
function clipMake(keys, o = {}) {
  const T = [], V = [], H = []; let cur = [0, 0, 0, 0, 0, 0, o.g ?? 0, 0, 0, 0];
  for (const k of keys) {
    cur = cur.slice();
    if (k.p) { cur[0] = k.p[0]; cur[1] = k.p[1]; cur[2] = k.p[2]; }
    if (k.r) { cur[3] = k.r[0]; cur[4] = k.r[1]; cur[5] = k.r[2]; }
    if (k.g !== undefined) cur[6] = k.g; if (k.a !== undefined) cur[7] = k.a; if (k.b !== undefined) cur[8] = k.b; if (k.c !== undefined) cur[9] = k.c;
    T.push(k.t * (o.ts || 1)); V.push(cur); H.push(!!k.h);
  }
  return { T, V, H, dur: T[T.length - 1], ev: (o.ev || []).map(e => Object.assign({}, e, { t: e.t * (o.ts || 1) })), name: o.name || '' };
}
function clipSample(c, t, out) {
  const T = c.T, V = c.V, n = T.length;
  if (t <= T[0]) { for (let k = 0; k < 10; k++) out[k] = V[0][k]; return out; }
  if (t >= T[n - 1]) { for (let k = 0; k < 10; k++) out[k] = V[n - 1][k]; return out; }
  let i = 0; while (i < n - 2 && t >= T[i + 1]) i++;
  const t0 = T[i], t1 = T[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  for (let k = 0; k < 10; k++) {
    const p0 = V[i][k], p1 = V[i + 1][k];
    const m0 = (i === 0 || c.H[i]) ? 0 : (V[i + 1][k] - V[i - 1][k]) / (T[i + 1] - T[i - 1]) * h;
    const m1 = (i + 1 === n - 1 || c.H[i + 1]) ? 0 : (V[i + 2][k] - V[i][k]) / (T[i + 2] - T[i]) * h;
    out[k] = h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
  }
  return out;
}
// fire clip sound events between t0 and t1
function clipEvents(c, t0, t1) { for (const e of c.ev) if (e.t > t0 && e.t <= t1) { if (e.fn) e.fn(); else playSfx(e.s, { vol: e.v ?? 0.5, rate: e.r ?? 1, pitchVar: e.pv }); } }
const _ck = new Float32Array(10);

// ---- gun clips (time normalised for draw/reload where noted) ----
const GCLIP = {
  draw: clipMake([{ t: 0, p: [0.03, -0.3, 0.06], r: [-1.0, 0.2, 0.7] }, { t: 0.42, p: [0, 0.012, -0.006], r: [0.07, -0.02, -0.06] }, { t: 0.68, p: [0, -0.003, 0], r: [-0.02, 0, 0.015] }, { t: 1, p: [0, 0, 0], r: [0, 0, 0] }]),
  drawCharge: clipMake([{ t: 0, p: [0.03, -0.3, 0.06], r: [-1.0, 0.2, 0.7], c: 0 }, { t: 0.3, p: [0, 0.006, 0], r: [0.05, -0.03, -0.05] }, { t: 0.42, c: 1, g: 0, r: [0.02, 0.06, 0.22], p: [-0.01, 0.0, 0.0] }, { t: 0.56, g: 1, r: [0.06, 0.08, 0.3], p: [-0.012, 0.004, 0.012] }, { t: 0.64, g: 0, h: 1, r: [-0.02, 0.05, 0.2] }, { t: 0.86, c: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 1, c: 0 }], { ev: [{ t: 0.55, s: 'bolt', v: 0.45, r: 1.25 }] }),
  drawSpin: clipMake([{ t: 0, p: [0.0, -0.22, 0.06], r: [-0.4, 0, TAU + 0.6] }, { t: 0.5, p: [0, 0.01, 0], r: [0.08, 0, -0.08] }, { t: 0.75, p: [0, 0, 0], r: [-0.02, 0, 0.02] }, { t: 1, p: [0, 0, 0], r: [0, 0, 0] }]),
  // reload: a = left hand -> mag weight, b = mag y offset, c = left hand -> rack weight, g = slide pull
  reload: clipMake([{ t: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 0.12, p: [-0.04, 0.0, 0.0], r: [0.1, 0.22, 0.3], a: 0.6 }, { t: 0.2, a: 1, b: 0.004 }, { t: 0.36, b: -0.2, h: 1 }, { t: 0.5, b: -0.24, p: [-0.045, -0.01, 0.0] }, { t: 0.63, b: -0.03 }, { t: 0.69, b: 0.004, p: [-0.04, -0.012, 0.0], h: 1 }, { t: 0.74, b: 0, p: [-0.04, 0.004, 0.0], r: [0.14, 0.24, 0.32] }, { t: 0.82, a: 1 }, { t: 0.92, a: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 1, a: 0 }]),
  reloadP: clipMake([{ t: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 0.1, p: [-0.02, -0.02, 0.02], r: [0.2, 0.1, 0.35] }, { t: 0.16, b: 0.0 }, { t: 0.3, b: -0.3, a: 0, h: 1 }, { t: 0.42, a: 0.9, b: -0.3 }, { t: 0.58, a: 1, b: -0.03 }, { t: 0.63, b: 0.003, h: 1 }, { t: 0.66, b: 0, p: [-0.02, -0.01, 0.02] }, { t: 0.72, a: 0, c: 1 }, { t: 0.8, g: 1, h: 1 }, { t: 0.86, g: 0, c: 1, r: [0.1, 0.05, 0.2] }, { t: 0.95, c: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 1 }], { ev: [{ t: 0.85, s: 'bolt', v: 0.35, r: 1.5 }] }),
  shell: clipMake([{ t: 0, p: [0, 0, 0], r: [0.0, 0.0, 0.3] }, { t: 0.25, a: 1, b: 0 }, { t: 0.55, b: 1, p: [0, 0.006, 0], h: 1 }, { t: 0.7, b: 0.2 }, { t: 1, a: 1, b: 0, p: [0, 0, 0], r: [0, 0, 0.3] }]),
  inspect: clipMake([{ t: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 0.4, p: [-0.07, 0.035, 0.07], r: [0.14, 0.8, 0.42] }, { t: 1.05, p: [-0.075, 0.04, 0.07], r: [0.18, 0.86, 0.4] }, { t: 1.45, p: [0.0, 0.05, 0.0], r: [0.0, -0.3, -0.5], a: 0 }, { t: 1.65, a: 1, b: 0 }, { t: 1.8, b: -0.045, h: 1 }, { t: 1.95, b: 0.0 }, { t: 2.05, a: 1, r: [0.02, -0.28, -0.48] }, { t: 2.25, a: 0 }, { t: 2.6, p: [0, 0, 0], r: [0, 0, 0] }], { ev: [{ t: 1.78, s: 'mag_out', v: 0.25, r: 1.2 }, { t: 1.95, s: 'mag_in', v: 0.3, r: 1.2 }] }),
  throw: clipMake([{ t: 0, p: [0, 0, 0], r: [0, 0, 0] }, { t: 0.1, p: [0.04, 0.09, 0.16], r: [0.75, -0.1, -0.35], h: 1 }, { t: 0.2, p: [-0.06, 0.05, -0.24], r: [-0.9, 0.15, 0.25] }, { t: 0.34, p: [-0.04, -0.2, -0.1], r: [-1.3, 0.2, 0.3] }, { t: 0.42, p: [0.02, -0.32, 0.05], r: [-1.0, 0, 0.6] }, { t: 0.62, p: [0, 0, 0], r: [0, 0, 0] }]),
};
const PISTOLS = ['pistol', 'viper', 'deadeye'];

function vmEquip(id, skin, jersey) {
  VM.id = id;
  VM.accent = jersey; VM.skin = skin;
  while (VM.holder.children.length) VM.holder.remove(VM.holder.children[0]);
  if (VM.magDrop) { VM.root.remove(VM.magDrop); VM.magDrop = null; }
  const W = WEAPONS[id];
  const g = buildGun(id, jersey, camoOf(id), id === 'knife' ? { knife: SETTINGS.knife, kskin: myKskin() } : {});
  VM.gun = g;
  VM.knife = id === 'knife' ? knifeDef(SETTINGS.knife) : null;
  if (VM.knife) {
    VM.holder.add(VM.kHand);
    while (VM.kMount.children.length) VM.kMount.remove(VM.kMount.children[0]);
    VM.kMount.position.fromArray(VM.knife.grip.p); VM.kMount.rotation.set(VM.knife.grip.r[0], VM.knife.grip.r[1], VM.knife.grip.r[2], 'YXZ');
    VM.kMount.add(g.root);
    knifeVmReset(VM.knife);
  } else VM.holder.add(g.root);
  if (g.mag) g.magBaseY = g.mag.position.y, g.magBaseZ = g.mag.position.z;
  if (g.pump) g.pumpBaseZ = g.pump.position.z;
  if (g.slide) g.slideBaseZ = g.slide.position.z;
  if (g.bolt) g.boltBase = g.bolt.position.clone();
  // hands
  vmHandColors(skin, jersey);
  const H = VM.hands;
  H.R.on = true; H.L.on = !VM.knife && !(W && W.nade);
  H.R.tgt = HPOSE.grip.slice(); H.L.tgt = HPOSE.fore.slice();
  const rp = g.sock && g.sock.rh ? g.sock.rh.userData.pose : 'grip', lp = g.sock && g.sock.lh ? g.sock.lh.userData.pose : 'fore';
  H.R.pose = (HPOSE[VM.knife ? 'knife' : rp] || HPOSE.grip).slice(); H.L.pose = (HPOSE[lp] || HPOSE.fore).slice();
  // shotgun shell carried by the left hand while loading
  if (id === 'shotgun') {
    if (!VM.shellLH) { VM.shellLH = new THREE.Group(); const k = gkKit(VM.shellLH, { red: 0xff4136, br: 0xe8b04a }, {}); k.cy(0.0095, 0.05, 0, 0, 0, 'red', { seg: 10 }); k.cy(0.01, 0.016, 0, 0, 0.03, 'br', { seg: 10 }); gkBake(VM.shellLH, 0.0018); VM.shellLH.rotation.set(0.0, Math.PI / 2, 0); VM.shellLH.position.set(0, -0.03, -0.075); }
    H.L.wrist.add(VM.shellLH); VM.shellLH.visible = false;
  } else if (VM.shellLH && VM.shellLH.parent) VM.shellLH.parent.remove(VM.shellLH);
  // hip / ads offsets
  VM.hip = {
    ar: new V3(0.17, -0.235, -0.56), smg: new V3(0.165, -0.225, -0.52), shotgun: new V3(0.17, -0.24, -0.56),
    sniper: new V3(0.17, -0.245, -0.58), pistol: new V3(0.15, -0.18, -0.45), knife: new V3(0.16, -0.2, -0.4),
    sentinel: new V3(0.17, -0.235, -0.54), wasp: new V3(0.16, -0.215, -0.48), hawk: new V3(0.17, -0.24, -0.57), kestrel: new V3(0.17, -0.24, -0.56),
    deadeye: new V3(0.15, -0.185, -0.46), viper: new V3(0.15, -0.18, -0.45), frag: new V3(0.15, -0.15, -0.36), flash: new V3(0.15, -0.15, -0.36), smoke: new V3(0.15, -0.15, -0.36),
  }[id] || new V3(0.2, -0.235, -0.52);
  VM.hipRot = VM.knife || (W && W.nade) ? new V3(0, 0, 0) : PISTOLS.includes(id) ? new V3(0.03, 0.1, -0.05) : new V3(0.05, 0.16, -0.08);
  VM.adsPos = g.sightY && !VM.knife ? new V3(0, -g.sightY, -0.3 - (g.sightZ || 0)) : VM.hip.clone();
  if (id === 'shotgun') VM.adsPos.z = -0.42;
  if (PISTOLS.includes(id)) VM.adsPos.z = -0.36;
  if (W && W.nade) VM.adsPos = VM.hip.clone();
  VM.reloadT = -1; VM.pumpT = -1; VM.boltT = -1; VM.meleeT = -1; VM.inspectT = -1;
  VM.drawT = 0; VM.fresh = true; VM.lhRel = 0; VM.rhBolt = 0;
  VM.drawClip = VM.knife ? null : id === 'deadeye' ? GCLIP.drawSpin : (g.sock && g.sock.charge) ? GCLIP.drawCharge : GCLIP.draw;
  VM.drawDur = VM.knife ? 0 : id === 'deadeye' ? 0.62 : VM.drawClip === GCLIP.drawCharge ? 0.72 : PISTOLS.includes(id) ? 0.36 : (W && W.nade) ? 0.4 : 0.5;
  VM._drawFx = 0;
  if (W && W.nade) playSfx('grenade_pin', { vol: 0.4, delay: 0.12 });
}

function vmFire(W) {
  VM.kickZ.kick(W.kick * 14 + rand(0, 0.3));
  VM.kickR.kick(W.kick * 22 + rand(-0.2, 0.2));
  VM.kickY.kick(rand(-1, 1) * W.kick * 6);
  VM.inspectT = -1;
  if (VM.drawT < VM.drawDur) VM.drawT = Math.max(VM.drawT, VM.drawDur * 0.85);
  if (W.melee) return;
  // muzzle flash
  VM.gun.muzzle.updateWorldMatrix(true, false);
  VM.gun.muzzle.getWorldPosition(VM.flash.position);
  VM.flash.scale.setScalar(rand(0.12, 0.18) * (W.id === 'shotgun' || W.id === 'sniper' ? 1.6 : 1) * (VM.adsT > 0.5 ? 0.6 : 1));
  VM.flash.material.rotation = rand(0, TAU);
  VM.flash.visible = true; VM.flashT = 0.045;
  R.vmFlash.intensity = 2.5;
  { const c = R.camera, f = _vmFl.set(0, 0, -1).applyQuaternion(c.quaternion); R.flashLight.position.copy(c.position).addScaledVector(f, 1.2); R.flashLight.color.setHex(0xffc870); R.flashLight.distance = 9; R.flashLight.intensity = 2.2; }
  // eject shell
  if (W.id !== 'shotgun') vmShell(); else VM.pumpT = 0;
  if (W.bolt) VM.boltT = 0;
}
function vmShell() {
  const s = VM.shells.find(s => s.t <= 0) || VM.shells[0];
  VM.gun.eject.updateWorldMatrix(true, false);
  VM.gun.eject.getWorldPosition(s.m.position);
  s.v.set(rand(0.9, 1.4), rand(0.9, 1.4), rand(0.1, 0.4));
  s.av.set(rand(-20, 20), rand(-20, 20), rand(-20, 20));
  s.t = 0.6; s.m.visible = true;
  playSfx('shell_casing', { vol: 0.18, delay: rand(0.3, 0.45), minGap: 0.08 });
}

// state: {dt, moveSpeed, ground, sprint, slide, ads, mouseDX, mouseDY, reloading, reloadP, switchP, recoil}
function updateVM(st) {
  const dt = st.dt;
  if (!VM.gun) return;
  const W = WEAPONS[VM.id], g = VM.gun, H = VM.hands;
  const isPistol = PISTOLS.includes(VM.id);
  if (VM.fresh) { VM.fresh = false; if (st.switchP > 0.05 && st.switchP < 0.9) VM.drawT = st.switchP * 0.3; else if (st.switchP >= 0.9 && VM.knife) VM.drawT = 9; }
  VM.adsT = damp(VM.adsT, st.ads ? 1 : 0, 1 / Math.max(0.04, W.adsTime) * 3.2, dt);
  VM.sprintT = damp(VM.sprintT, st.sprint && !st.reloading ? 1 : 0, 10, dt);
  VM.slideT = damp(VM.slideT, st.slide ? 1 : 0, 10, dt);
  const ads = VM.adsT, nads = 1 - ads * 0.92;
  // bob
  const sp = st.ground ? clamp(st.moveSpeed / 6, 0, 1.6) : 0;
  VM.bob += dt * (st.sprint ? 13 : 10) * (sp > 0.05 ? 1 : 0);
  const bobAmt = sp * SETTINGS.viewBob * nads;
  const bx = Math.sin(VM.bob) * 0.011 * bobAmt, by = -Math.abs(Math.cos(VM.bob)) * 0.013 * bobAmt;
  // breathing
  const t = now();
  const br = Math.sin(t * 1.6) * 0.0025 * nads;
  // sway (lag behind mouse)
  VM.swayX.update(dt, clamp(-st.mouseDX * 0.0009, -0.08, 0.08) * (1 - ads * 0.7));
  VM.swayY.update(dt, clamp(st.mouseDY * 0.0009, -0.08, 0.08) * (1 - ads * 0.7));
  VM.kickZ.update(dt); VM.kickR.update(dt); VM.kickY.update(dt); VM.landY.update(dt);
  VM.tilt.update(dt, st.strafe * -0.04 * nads);

  const pos = _v1.copy(VM.hip).lerp(VM.adsPos, ads);
  const rot = _v2.copy(VM.hipRot).multiplyScalar(1 - ads);
  // sprint pose
  const spT = VM.sprintT * (VM.meleeT >= 0 ? 0.3 : 1);
  if (VM.knife) { pos.x += -0.02 * spT; pos.y += -0.03 * spT; rot.x += 0.25 * spT; rot.y += 0.25 * spT; rot.z += 0.1 * spT; }
  else if (isPistol) { pos.x += -0.05 * spT; pos.y += -0.07 * spT; pos.z += 0.04 * spT; rot.x += 0.5 * spT; rot.y += 0.25 * spT; rot.z += 0.35 * spT; }
  else { pos.x += -0.04 * spT; pos.y += -0.04 * spT; pos.z += 0.02 * spT; rot.x += -0.25 * spT; rot.y += 0.55 * spT; rot.z += 0.2 * spT; }
  // slide pose
  rot.z += 0.3 * VM.slideT; pos.x -= 0.03 * VM.slideT;
  // draw / deploy
  let lhCharge = 0, chargePull = 0;
  if (!VM.knife && VM.drawT < VM.drawDur) {
    const d0 = VM.drawT / VM.drawDur;
    VM.drawT += dt;
    const k = clipSample(VM.drawClip, Math.min(1, VM.drawT / VM.drawDur), _ck);
    pos.x += k[0]; pos.y += k[1]; pos.z += k[2]; rot.x += k[3]; rot.y += k[4]; rot.z += k[5];
    lhCharge = k[9]; chargePull = k[6];
    clipEvents(VM.drawClip, d0, VM.drawT / VM.drawDur);
    if (!VM._drawFx && VM.drawT > VM.drawDur * 0.4) { VM._drawFx = 1; if (W.pump) VM.pumpT = 0.06; if (W.bolt) VM.boltT = 0.12; }
  }
  // reload animation
  let lhMag = 0, magY = 0, lhRack = 0, slidePull = 0, lhLoad = 0, loadPush = 0;
  if (st.reloading && !VM.knife) {
    const p = clamp(st.reloadP, 0, 1);
    if (W.ammoKind === 'shell') {
      const k = clipSample(GCLIP.shell, p, _ck);
      rot.z += k[5]; pos.y += k[1]; lhLoad = k[7]; loadPush = k[8];
    } else {
      const k = clipSample(isPistol ? GCLIP.reloadP : GCLIP.reload, p, _ck);
      pos.x += k[0]; pos.y += k[1]; pos.z += k[2]; rot.x += k[3]; rot.y += k[4]; rot.z += k[5];
      lhMag = k[7]; magY = k[8]; lhRack = k[9]; slidePull = k[6];
      if (W.bolt && p > 0.8 && VM.boltT < 0 && !VM._rlBolt) { VM._rlBolt = 1; VM.boltT = 0.2; }
    }
  } else VM._rlBolt = 0;
  VM.lhRel = damp(VM.lhRel, W.ammoKind === 'shell' && st.reloading ? 1 : 0, 9, dt);
  if (W.ammoKind === 'shell') lhLoad = VM.lhRel;
  if (g.mag) { g.mag.position.y = g.magBaseY + magY; g.mag.rotation.x = magY * -0.6; }
  if (VM.shellLH) VM.shellLH.visible = W.ammoKind === 'shell' && lhLoad > 0.5 && loadPush < 0.85;
  // pump / bolt cycling
  let pumpOff = 0;
  if (VM.pumpT >= 0) {
    VM.pumpT += dt; const k = clamp((VM.pumpT - 0.12) / 0.38, 0, 1);
    pumpOff = Math.sin(k * Math.PI) * 0.09;
    if (VM.pumpT > 0.12 && !VM._pumpSnd) { VM._pumpSnd = 1; playSfx('shotgun_pump', { vol: 0.7, delay: 0.05 }); }
    if (VM.pumpT > 0.3 && !VM._pumpShell) { VM._pumpShell = 1; vmShell(); }
    rot.x += Math.sin(k * Math.PI) * 0.06; rot.z -= Math.sin(k * Math.PI) * 0.05;
    if (VM.pumpT > 0.55) { VM.pumpT = -1; VM._pumpSnd = 0; VM._pumpShell = 0; }
  }
  if (g.pump) g.pump.position.z = g.pumpBaseZ + pumpOff;
  let boltW = 0;
  if (VM.boltT >= 0) {
    VM.boltT += dt; const k = clamp((VM.boltT - 0.25) / 0.6, 0, 1);
    if (g.bolt) {
      g.bolt.rotation.z = Math.sin(clamp(k * 2, 0, 1) * Math.PI / 2) * 1.2 * (k < 0.85 ? 1 : (1 - k) / 0.15);
      g.bolt.position.z = g.boltBase.z + Math.sin(k * Math.PI) * 0.08;
    }
    boltW = smooth(clamp((VM.boltT - 0.08) / 0.17, 0, 1)) * (1 - smooth(clamp((VM.boltT - 0.82) / 0.12, 0, 1)));
    if (VM.boltT > 0.3 && !VM._boltSnd) { VM._boltSnd = 1; playSfx('bolt', { vol: 0.7 }); }
    if (VM.boltT > 0.55 && !VM._boltShell) { VM._boltShell = 1; vmShell(); }
    rot.z += Math.sin(k * Math.PI) * 0.15 * (1 - ads); rot.x += Math.sin(k * Math.PI) * 0.06;
    if (VM.boltT > 0.95) { VM.boltT = -1; VM._boltSnd = 0; VM._boltShell = 0; }
  }
  // pistol slide (blowback + rack)
  if (g.slide) g.slide.position.z = g.slideBaseZ + Math.max(0, VM.kickZ.x) * 0.25 + slidePull * 0.035;
  // melee / throw (non-knife)
  let nadeHide = false;
  if (VM.meleeT >= 0 && !VM.knife) {
    VM.meleeT += dt;
    if (W && W.nade && !VM.meleeHeavy) {
      const k = clipSample(GCLIP.throw, VM.meleeT, _ck);
      pos.x += k[0]; pos.y += k[1]; pos.z += k[2]; rot.x += k[3]; rot.y += k[4]; rot.z += k[5];
      nadeHide = VM.meleeT > 0.17 && VM.meleeT < 0.44;
      if (VM.meleeT >= GCLIP.throw.dur) VM.meleeT = -1;
    } else {
      const dur = VM.meleeHeavy ? 0.55 : 0.36, k = clamp(VM.meleeT / dur, 0, 1);
      if (VM.meleeHeavy) {
        const a = k < 0.35 ? smooth(k / 0.35) : 1 - smooth((k - 0.35) / 0.65);
        pos.z -= 0.22 * a; pos.x -= 0.1 * a; pos.y += 0.05 * a; rot.x -= 0.2 * a; rot.y += 0.25 * a;
      } else {
        const s = VM.meleeSide || 1;
        const a = k < 0.5 ? Math.sin(k / 0.5 * Math.PI / 2) : 1 - smooth((k - 0.5) / 0.5);
        pos.x -= 0.25 * a * s; pos.z -= 0.12 * a; pos.y += 0.04 * a; rot.z += 0.9 * a * s; rot.y += 0.6 * a * s; rot.x -= 0.2 * a;
      }
      if (k >= 1) VM.meleeT = -1;
    }
  }
  g.root.visible = !nadeHide;
  // inspect (guns)
  let insMag = 0, insMagY = 0;
  if (VM.inspectT >= 0 && !VM.knife) {
    const t0 = VM.inspectT;
    VM.inspectT += dt;
    const k = clipSample(GCLIP.inspect, VM.inspectT, _ck);
    const fade = 1 - ads;
    pos.x += k[0] * fade; pos.y += k[1] * fade; pos.z += k[2] * fade; rot.x += k[3] * fade; rot.y += k[4] * fade; rot.z += k[5] * fade;
    if (g.mag && !st.reloading) { insMag = k[7]; insMagY = k[8]; g.mag.position.y = g.magBaseY + insMagY; }
    clipEvents(GCLIP.inspect, t0, VM.inspectT);
    if (VM.inspectT >= GCLIP.inspect.dur || st.ads || st.fireHeld || st.reloading) VM.inspectT = -1;
  }
  // knife: full hand animation (061_knives.js)
  if (VM.knife) knifeVmUpdate(st, dt, pos, rot);
  // assemble
  VM.holder.position.set(
    pos.x + bx + VM.swayX.x * 0.6 + VM.kickY.x * 0.2,
    pos.y + by + br + VM.swayY.x * 0.6 + VM.landY.x + VM.kickR.x * 0.004,
    pos.z + VM.kickZ.x * 0.012 * (1 - ads * 0.4)
  );
  VM.holder.rotation.set(
    rot.x + VM.swayY.x + VM.kickR.x * 0.012 * (1 - ads * 0.5),
    rot.y + VM.swayX.x + VM.kickY.x * 0.01,
    rot.z + VM.swayX.x * 0.8 + VM.tilt.x + bx * 2
  );
  // scoped sniper: hide model
  VM.root.visible = !(W.scope && ads > 0.85) && !st.hidden;
  if (g.optic) g.optic.visible = ads < 0.55;
  // ---- hands ----
  VM.root.updateMatrixWorld(true);
  _hinv.copy(VM.root.matrixWorld).invert();
  const S = g.sock || {};
  if (VM.knife) {
    vmPlaceWrist(H.R, [[VM.kHand, 1]]);
  } else {
    vmPose(H.R, S.rh ? S.rh.userData.pose : 'grip');
    VM.rhBolt = boltW;
    vmPlaceWrist(H.R, [[S.rh, 1], [S.bolt, boltW]]);
    if (boltW > 0.01) vmPose(H.R, 'pinch', boltW);
    if (H.L.on) {
      vmPose(H.L, S.lh ? S.lh.userData.pose : 'fore');
      const magW = Math.max(lhMag, insMag);
      const list = [[S.lh, 1], [S.charge, lhCharge], [S.mag, magW], [S.rack, lhRack], [S.load, lhLoad]];
      vmPlaceWrist(H.L, list);
      if (S.charge && lhCharge > 0.01) { H.L.wrist.position.addScaledVector(_hd.set(0, 0, 1).applyQuaternion(VM.holder.quaternion), chargePull * 0.045 * lhCharge); vmPose(H.L, 'pinch', lhCharge); }
      if (magW > 0.01) vmPose(H.L, 'mag', magW);
      if (lhRack > 0.01) { vmPose(H.L, 'pinch', lhRack); }
      if (lhLoad > 0.01) { vmPose(H.L, 'shell', lhLoad); H.L.wrist.position.addScaledVector(_hd.set(0, 0.35, -1).normalize().applyQuaternion(VM.holder.quaternion), loadPush * 0.035); }
    }
    if (W && W.nade) vmPose(H.R, nadeHide ? 'open' : 'nade');
  }
  vmApplyPose(H.R, dt); vmApplyPose(H.L, dt);
  vmUpdateArms();
  // flash & shells
  if (VM.flashT > 0) { VM.flashT -= dt; if (VM.flashT <= 0) VM.flash.visible = false; }
  R.vmFlash.intensity = Math.max(0, R.vmFlash.intensity - dt * 50);
  // (world flash light decay lives in updateFx so it also fades while dead / as a prop)
  for (const s of VM.shells) {
    if (s.t <= 0) continue;
    s.t -= dt; s.v.y -= 6 * dt;
    s.m.position.addScaledVector(s.v, dt);
    s.m.rotation.x += s.av.x * dt; s.m.rotation.y += s.av.y * dt;
    if (s.t <= 0) s.m.visible = false;
  }
}
function vmLand(v) { VM.landY.kick(-Math.min(v, 14) * 0.03); }
function vmMelee(heavy) {
  VM.meleeSide = -(VM.meleeSide || 1);
  VM.inspectT = -1;
  if (VM.knife) { knifeVmAttack(heavy, VM.meleeSide); return; }
  VM.meleeT = 0; VM.meleeHeavy = heavy;
}
function vmInspect() {
  if (VM.knife) { knifeVmInspect(); return; }
  if (VM.inspectT < 0 && VM.drawT >= VM.drawDur) VM.inspectT = 0;
}
