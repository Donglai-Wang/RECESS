// ============================================================
//  RECESS — character.js : toon characters, animation, hitboxes, gore
// ============================================================
const _geoCache = {}, _matCache = {};
function boxGeo(w, h, d) { const k = w + ',' + h + ',' + d; return _geoCache[k] || (_geoCache[k] = new THREE.BoxGeometry(w, h, d)); }
function cMat(col) { return _matCache[col] || (_matCache[col] = toonMat(col)); }
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x15161b, side: THREE.BackSide });

// adds a box with optional toon outline; returns the mesh
function cpart(parent, w, h, d, x, y, z, col, outline = true) {
  const m = new THREE.Mesh(boxGeo(w, h, d), cMat(col));
  m.position.set(x, y, z); m.castShadow = true;
  parent.add(m);
  if (outline && R.quality !== 'low') m.userData.ol = [w + 0.045, h + 0.045, d + 0.045];
  return m;
}
const CHAR_MAT = () => _matCache.__char || (_matCache.__char = toonMat(0xffffff, { vertexColors: true }));
// merge a group's direct child meshes into one mesh (+ one outline mesh) to save draw calls
function bakeGroup(group) {
  const meshes = group.children.filter(c => c.isMesh);
  if (!meshes.length) return;
  const gb = new GeoBuilder(), ob = new GeoBuilder();
  let hasOl = false;
  for (const m of meshes) {
    m.updateMatrix();
    mergeInto(gb, m.geometry.clone(), m.matrix, m.material.color ? m.material.color.getHex() : 0xffffff);
    if (m.userData.ol) { hasOl = true; const [a, b, c] = m.userData.ol; hullInto(ob, new THREE.BoxGeometry(a - 0.045, b - 0.045, c - 0.045).toNonIndexed(), m.matrix); }
    group.remove(m);
  }
  const mesh = new THREE.Mesh(gb.geometry(), CHAR_MAT());
  mesh.castShadow = true; mesh.userData.own = true; group.add(mesh);
  if (hasOl) { const o = new THREE.Mesh(ob.hullGeometry(), hullMatChar()); o.userData.charOl = true; o.userData.own = true; group.add(o); }
}
// free the GPU buffers a character created for itself (shared gun templates / materials are left alone)
function charDisposeTree(obj) {
  obj.traverse(o => {
    if (o.userData.own && o.geometry) o.geometry.dispose();
    if (o.userData.ownMat && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); if (o.geometry && !o.userData.own) o.geometry.dispose(); }
  });
}
function bakeDeep(root) {
  // merge every mesh under root (any depth) into a single mesh in root space; keeps non-mesh markers
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const gb = new GeoBuilder(), rm = [];
  root.traverse(o => { if (o.isMesh && o.material.transparent) { rm.push(o); return; } if (o.isMesh) { const mt = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); mergeInto(gb, o.geometry.clone(), mt, o.material.color ? o.material.color.getHex() : 0xffffff); rm.push(o); } });
  for (const o of rm) o.parent.remove(o);
  const mesh = new THREE.Mesh(gb.geometry(), CHAR_MAT()); mesh.castShadow = true; root.add(mesh);
}

// Hitboxes in local space (origin at feet, facing -Z), standing pose
const HITBOXES = [
  { part: 'head', x0: -0.23, x1: 0.23, y0: 1.42, y1: 1.88, z0: -0.24, z1: 0.22 },
  { part: 'torso', x0: -0.31, x1: 0.31, y0: 0.8, y1: 1.45, z0: -0.2, z1: 0.2 },
  { part: 'armL', x0: -0.5, x1: -0.27, y0: 0.9, y1: 1.42, z0: -0.55, z1: 0.14 },
  { part: 'armR', x0: 0.27, x1: 0.5, y0: 0.9, y1: 1.42, z0: -0.55, z1: 0.14 },
  { part: 'legL', x0: -0.27, x1: 0.0, y0: 0.0, y1: 0.82, z0: -0.15, z1: 0.15 },
  { part: 'legR', x0: 0.0, x1: 0.27, y0: 0.0, y1: 0.82, z0: -0.15, z1: 0.15 },
];

// ray in world space vs a character state {x,y,z,yaw,crouch(0..1),slide}
function rayCharacter(st, ox, oy, oz, dx, dy, dz, maxT, big) {
  const ys = st.slide ? 0.58 : 1 - 0.34 * (st.crouch || 0);
  // quick reject vs bounding cylinder
  const px = ox - st.x, pz = oz - st.z, py = oy - st.y;
  const b = px * dx + pz * dz, hl = dx * dx + dz * dz;
  if (hl > 1e-9) {
    const c = px * px + pz * pz - 0.8 * 0.8, disc = b * b - hl * c;
    if (disc < 0) return null;
  }
  const cs = Math.cos(st.yaw), sn = Math.sin(st.yaw);
  // world -> local (inverse yaw rotation), then unscale y
  const lox = px * cs - pz * sn, loz = px * sn + pz * cs, loy = py / ys;
  const ldx = dx * cs - dz * sn, ldz = dx * sn + dz * cs, ldy = dy / ys;
  let best = maxT, part = null;
  for (const h of HITBOXES) {
    let t0 = 0, t1 = best, ok = true;
    for (let a = 0; a < 3 && ok; a++) {
      const o = a === 0 ? lox : a === 1 ? loy : loz, d = a === 0 ? ldx : a === 1 ? ldy : ldz;
      let lo = a === 0 ? h.x0 : a === 1 ? h.y0 : h.z0, hi = a === 0 ? h.x1 : a === 1 ? h.y1 : h.z1;
      if (big && h.part === 'head') { const c = (lo + hi) / 2 + (a === 1 ? 0.2 : 0), r = (hi - lo) * 1.2; lo = c - r; hi = c + r; }
      if (Math.abs(d) < 1e-12) { if (o < lo || o > hi) ok = false; continue; }
      let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const tt = ta; ta = tb; tb = tt; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) ok = false;
    }
    if (ok && t0 < best && t0 >= 0) { best = t0; part = h.part; }
  }
  return part ? { t: best, part } : null;
}

class Character {
  constructor(opts) {
    this.opts = opts; // {color, skin, hat, name, isLocal}
    this.root = new THREE.Group();
    this.phase = 0; this.fireKick = 0; this.alive = true;
    this.build();
    R.scene.add(this.root);
  }
  build() {
    const o = this.opts, root = this.root;
    while (root.children.length) root.remove(root.children[0]);
    const jersey = o.color, skin = o.skin, pants = 0x2f3440, shoe = 0x1b1c22;
    const hips = new THREE.Group(); hips.position.y = 0.82; root.add(hips);
    const mkLeg = sx => {
      const g = new THREE.Group(); g.position.set(sx * 0.13, 0, 0); hips.add(g);
      cpart(g, 0.22, 0.62, 0.25, 0, -0.33, 0, pants);
      cpart(g, 0.24, 0.16, 0.34, 0, -0.74, -0.04, shoe);
      return g;
    };
    const legL = mkLeg(-1), legR = mkLeg(1);
    const torso = new THREE.Group(); hips.add(torso);
    cpart(torso, 0.58, 0.64, 0.34, 0, 0.32, 0, jersey);
    cpart(torso, 0.6, 0.1, 0.36, 0, 0.0, 0, 0x2a2d36, false);           // belt
    cpart(torso, 0.3, 0.2, 0.02, 0, 0.36, 0.175, 0xffffff, false);     // back number patch
    const head = new THREE.Group(); head.position.y = 0.82; torso.add(head);
    cpart(head, 0.42, 0.4, 0.4, 0, 0.0, 0, skin);
    cpart(head, 0.07, 0.1, 0.02, -0.09, 0.03, -0.2, 0x15161b, false);   // eyes
    cpart(head, 0.07, 0.1, 0.02, 0.09, 0.03, -0.2, 0x15161b, false);
    cpart(head, 0.025, 0.035, 0.01, -0.075, 0.055, -0.212, 0xffffff, false);
    cpart(head, 0.025, 0.035, 0.01, 0.105, 0.055, -0.212, 0xffffff, false);
    this.buildHat(head, o.hat, jersey);
    const mkArm = sx => {
      const g = new THREE.Group(); g.position.set(sx * 0.37, 0.56, 0); g.rotation.order = 'YXZ'; torso.add(g);
      cpart(g, 0.17, 0.24, 0.19, 0, -0.1, 0, jersey);
      cpart(g, 0.15, 0.3, 0.16, 0, -0.34, 0, skin);
      return g;
    };
    const armL = mkArm(-1), armR = mkArm(1);
    const gunHolder = new THREE.Group(); gunHolder.position.set(0.12, 0.33, -0.42); torso.add(gunHolder);
    this.parts = { hips, legL, legR, torso, head, armL, armR, gunHolder };
    for (const k of ['legL', 'legR', 'torso', 'head', 'armL', 'armR']) bakeGroup(this.parts[k]);
    // blob shadow for low quality
    if (!R.shadows) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: R.tex.blob, color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
      s.rotation.x = -Math.PI / 2; s.position.y = 0.03; s.userData.ownMat = true; root.add(s); this.blob = s;
    }
    this.setWeapon(this.weapon || 'ar', true);
    if (!o.isLocal) this.makeTag();
  }
  buildHat(head, hat, jersey) {
    const h = HATS[hat] || 'None';
    if (h === 'Cap') { cpart(head, 0.45, 0.14, 0.43, 0, 0.24, 0.0, jersey); cpart(head, 0.4, 0.035, 0.2, 0, 0.18, -0.28, jersey); }
    else if (h === 'Beanie') { cpart(head, 0.46, 0.2, 0.44, 0, 0.21, 0.01, 0x2b2d42); cpart(head, 0.12, 0.08, 0.12, 0, 0.35, 0, 0xffd23f, false); }
    else if (h === 'Headband') { cpart(head, 0.44, 0.07, 0.42, 0, 0.13, 0, 0xff3b3b, false); cpart(head, 0.05, 0.16, 0.03, 0.06, 0.05, 0.23, 0xff3b3b, false); }
    else if (h === 'Helmet') { cpart(head, 0.5, 0.22, 0.5, 0, 0.2, 0.01, 0x5d6b3a); cpart(head, 0.48, 0.04, 0.1, 0, 0.09, -0.26, 0x4a552e, false); }
    else if (h === 'Horns') { for (const s of [-1, 1]) { cpart(head, 0.08, 0.14, 0.08, s * 0.17, 0.25, 0, 0xf1e7d1); cpart(head, 0.06, 0.1, 0.06, s * 0.21, 0.35, 0.02, 0xf1e7d1, false); } cpart(head, 0.44, 0.06, 0.42, 0, 0.19, 0, 0x6b4a2b, false); }
    else if (h === 'Halo') { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; cpart(head, 0.09, 0.03, 0.05, Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, 0xfff3a0, false); } }
    else if (h === 'Crown') { cpart(head, 0.4, 0.1, 0.4, 0, 0.25, 0, 0xffd23f); for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15], [0, -0.17]]) cpart(head, 0.07, 0.12, 0.07, x, 0.34, z, 0xffd23f, false); cpart(head, 0.06, 0.06, 0.02, 0, 0.26, -0.21, 0xff3b6b, false); }
  }
  setWeapon(id, force) {
    if (this.weapon === id && !force) return;
    this.weapon = id;
    const gh = this.parts.gunHolder;
    while (gh.children.length) gh.remove(gh.children[0]);
    const cid = this.opts.camo && this.opts.camo[id];
    const g = buildGun(id, this.opts.color, CAMOS.find(c => c.id === cid), { tp: 1, knife: this.opts.knife, kskin: this.opts.kskin });
    if (!g.tp) bakeDeep(g.root);
    g.root.scale.setScalar(1.15);
    gh.add(g.root);
    this.gun = g;
  }
  makeTag() {
    const name = this.opts.name || '', lv = this.opts.lv;
    const cv = makeCanvas(256, 64, (g, w, h) => {
      g.font = '900 30px "Arial Black", sans-serif'; g.textBaseline = 'middle';
      const tw = g.measureText(name).width, bw = lv ? 40 : 0, x0 = (w - tw - bw) / 2;
      if (lv) { g.fillStyle = '#ffd23f'; g.beginPath(); const cx = x0 + 16, cy = h / 2; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17); } g.closePath(); g.fill(); g.fillStyle = '#14161d'; g.font = '900 15px "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText(lv, cx, cy + 1); g.font = '900 30px "Arial Black", sans-serif'; }
      g.textAlign = 'left'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(name, x0 + bw, h / 2);
      g.fillStyle = '#fff'; g.fillText(name, x0 + bw, h / 2);
    });
    if (this.tag) { this.root.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(cv, false), depthTest: false, transparent: true, fog: false }));
    sp.scale.set(1.6, 0.4, 1); sp.position.y = 2.25; sp.renderOrder = 5; sp.userData.ownMat = true;
    this.root.add(sp); this.tag = sp;
  }
  // st: {x,y,z,yaw,pitch,crouch,slide,speed,ground,ads,reload}
  animate(st, dt) {
    const p = this.parts; if (!p) return;
    this.root.position.set(st.x, st.y, st.z);
    this.root.rotation.y = st.yaw;
    const spd = st.speed || 0;
    const moving = spd > 0.5 && st.ground;
    this.phase += dt * (moving ? clamp(spd, 2, 10) * 1.55 : 0);
    const sw = moving ? Math.sin(this.phase) * clamp(spd / 7, 0.3, 1) * 0.85 : 0;
    const crouch = st.crouch || 0;
    this.hit = Math.max(0, (this.hit || 0) - dt * 7);
    const fl = Math.min(1, this.hit) * 0.32;
    let hipY = 0.82 - crouch * 0.32, legBend = crouch * 0.9;
    if (st.slide) { hipY = 0.45; }
    p.hips.position.y = damp(p.hips.position.y, hipY, 18, dt);
    if (st.slide) {
      p.legL.rotation.x = damp(p.legL.rotation.x, 1.35, 14, dt); p.legR.rotation.x = damp(p.legR.rotation.x, 1.1, 14, dt);
      p.torso.rotation.x = damp(p.torso.rotation.x, 0.45, 12, dt);
    } else if (!st.ground) {
      p.legL.rotation.x = damp(p.legL.rotation.x, -0.6, 10, dt); p.legR.rotation.x = damp(p.legR.rotation.x, 0.3, 10, dt);
      p.torso.rotation.x = damp(p.torso.rotation.x, st.pitch * 0.45 + fl, 14, dt);
    } else {
      p.legL.rotation.x = damp(p.legL.rotation.x, sw - legBend * 0.6, 20, dt); p.legR.rotation.x = damp(p.legR.rotation.x, -sw - legBend * 0.6, 20, dt);
      p.torso.rotation.x = damp(p.torso.rotation.x, st.pitch * 0.45 - crouch * 0.15 + fl, 22, dt);
    }
    p.torso.rotation.z = this.hit > 0 ? Math.sin(this.hit * 9) * Math.min(1, this.hit) * 0.05 : 0;
    p.head.rotation.x = st.pitch * 0.45 + fl * 0.6;
    // arms hold the gun, slightly lowered while reloading
    const rl = st.reload ? 0.35 : 0;
    this.fireKick = Math.max(0, this.fireKick - dt * 8);
    p.armR.rotation.x = 1.35 - rl + this.fireKick * 0.25; p.armR.rotation.z = 0; p.armR.rotation.y = 0.3;
    p.armL.rotation.x = 1.4 - rl * 1.6 + this.fireKick * 0.2; p.armL.rotation.z = 0; p.armL.rotation.y = -0.55;
    p.gunHolder.position.z = -0.42 + this.fireKick * 0.06;
    p.gunHolder.rotation.x = -rl * 0.8;
    if (this.blob) this.blob.position.y = 0.03 - st.y + (st.floorY ?? st.y);
  }
  setVisible(v) { this.root.visible = v; }
  setBigHead(on) {
    if (this.big === on || !this.parts) return;
    this.big = on; const h = this.parts.head;
    h.scale.setScalar(on ? 2.4 : 1); h.position.y = on ? 1.05 : 0.82;
    if (this.tag) this.tag.position.y = on ? 2.9 : 2.25;
  }
  dispose() { R.scene.remove(this.root); if (this.alive) charDisposeTree(this.root); else this.root.userData.disposeLater = true; }
}

// ------------------------------------------------------------
//  Corpses & gibs
// ------------------------------------------------------------
const Gore = { bodies: [] };
// Body: {obj, kind:'gib'|'fall', pos(V3), vel, av(V3 axis*rad/s), life, bleed, size, landed}

function spawnGib(obj, vel, angVel, size, bleed) {
  R.scene.attach(obj);
  Gore.bodies.push({ obj, kind: 'gib', vel: vel.clone(), av: angVel.clone(), life: 9 + rand(0, 2), bleed, size, landed: 0, bleedT: 0 });
}

// kill visuals.  type: 'normal' | 'limb' | 'headpop' | 'headexplode' | 'gib'
function killCharacter(ch, type, part, dir, force = 1) {
  const p = ch.parts; if (!p || !ch.alive) return;
  ch.alive = false;
  if (ch.tag) ch.tag.visible = false;
  const confetti = SETTINGS.gore === 'confetti';
  const root = ch.root;
  root.updateMatrixWorld(true);
  const dirH = new V3(dir.x, 0, dir.z); if (dirH.lengthSq() < 1e-6) dirH.set(0, 0, 1); dirH.normalize();
  const center = new V3(); p.torso.getWorldPosition(center); center.y += 0.3;
  const headPos = new V3(); p.head.getWorldPosition(headPos);
  const imp = (base, up) => new V3(dirH.x * base + rand(-1.5, 1.5), up + rand(0, 2), dirH.z * base + rand(-1.5, 1.5));
  const spin = s => new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(4, 12) * s);
  if (confetti) {
    Fx.confetti(center, 90);
    // whole body tumbles away in confetti mode
    Gore.bodies.push({ obj: root, kind: 'fall', vel: imp(3 * force, 2), av: new V3(-dirH.z, 0, dirH.x).multiplyScalar(5), life: 3, bleed: false, size: 0.4, landed: 0, ang: 0 });
    playSfx('kill_confirm', { pos: [center.x, center.y, center.z], vol: 0.5, range: 15 });
    return;
  }
  playSfx(type === 'gib' || type === 'headexplode' ? 'gore_splat' : 'flesh_hit2', { pos: [center.x, center.y, center.z], vol: 1, range: 22 });
  if (type === 'gib') {
    // full dismemberment: every limb flies
    for (const k of ['head', 'armL', 'armR', 'legL', 'legR']) {
      spawnGib(p[k], imp(7 * force, k === 'head' ? 7 : 4), spin(1.2), 0.25, true);
    }
    // torso mesh too (detach torso group but leave gun)
    p.gunHolder.parent && R.scene.attach(p.gunHolder);
    spawnGib(p.gunHolder, imp(3, 3), spin(1), 0.15, false);
    spawnGib(p.torso, imp(4.5 * force, 3), spin(0.7), 0.32, true);
    Fx.bloodBurst(center, dirH, 70, 9);
    Fx.meatChunks(center, dirH, 14);
    Fx.bloodSplatsAround(center, 9, 3.5);
    root.visible = false;
    Gore.bodies.push({ obj: root, kind: 'dummy', life: 0.1, vel: new V3(), av: new V3() });
    return;
  }
  if (type === 'headexplode') {
    p.head.visible = false;
    Fx.bloodBurst(headPos, dirH, 60, 7);
    Fx.meatChunks(headPos, dirH, 9);
    Fx.bloodSplatsAround(headPos, 6, 3);
    Fx.neckFountain(p.torso, 1.6);
  } else if (type === 'headpop') {
    spawnGib(p.head, new V3(dirH.x * 3 + rand(-1, 1), 6.5 + rand(0, 2), dirH.z * 3 + rand(-1, 1)), spin(1.4), 0.24, true);
    Fx.bloodBurst(headPos, new V3(0, 1, 0), 34, 5);
    Fx.neckFountain(p.torso, 1.3);
  } else if (type === 'limb' && p[part] && part !== 'torso' && part !== 'head') {
    const lp = new V3(); p[part].getWorldPosition(lp);
    spawnGib(p[part], imp(6 * force, 3), spin(1.2), 0.2, true);
    Fx.bloodBurst(lp, dirH, 30, 5);
  } else {
    Fx.bloodBurst(center, dirH, 24, 4);
  }
  // the rest of the body falls over (pivot at feet) with a limb-by-limb death animation:
  // stagger back, arms fling up, knees give, slam into the floor with a small bounce, then settle in a random pose
  const axis = new V3(-dirH.z, 0, dirH.x);
  const sgn = () => (Math.random() < 0.5 ? -1 : 1);
  const pose = {
    armL: [rand(-0.6, 2.9), 0, rand(0.3, 1.3)], armR: [rand(-0.6, 2.9), 0, -rand(0.3, 1.3)],
    legL: [rand(-0.12, 0.12), 0, -rand(0.08, 0.38)], legR: [rand(-0.12, 0.12), 0, rand(0.08, 0.38)],
    head: [rand(-0.35, 0.35), rand(-0.6, 0.6), rand(-0.4, 0.4)], torso: [rand(-0.15, 0.35), 0, rand(-0.15, 0.15)],
  };
  const start = {}; for (const k in pose) start[k] = [p[k].rotation.x, p[k].rotation.y, p[k].rotation.z];
  Gore.bodies.push({ obj: root, kind: 'fall', q0: root.quaternion.clone(), vel: new V3(dirH.x * 2.6 * force, 0, dirH.z * 2.6 * force), axis, ang: 0, angV: 1.2 + force * 0.8, life: 12, landed: 0, t: 0,
    parts: p, pose, start, twist: type === 'headpop' || type === 'headexplode' ? sgn() * rand(0.6, 1.2) : sgn() * rand(0, 0.35), bleedT: 0, wound: center.clone(), bounce: 0 });
  // wound spurts while falling + a pool that keeps spreading
  Fx.bloodPool(root.position, 0.8);
  G.timers.after(0.9, () => Fx.bloodPool(root.position.clone().addScaledVector(dirH, 0.9), 1.5));
  G.timers.after(2.2, () => Fx.bloodPool(root.position.clone().addScaledVector(dirH, 1.0), 2.0));
}

function updateGore(dt) {
  const B = Gore.bodies;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    b.life -= dt;
    const o = b.obj;
    if (b.kind === 'gib') {
      b.vel.y -= 20 * dt;
      const nx = o.position.x + b.vel.x * dt, ny = o.position.y + b.vel.y * dt, nz = o.position.z + b.vel.z * dt;
      if (pointSolid(nx, ny + b.size, nz) && ny > 0.01) { b.vel.x *= -0.3; b.vel.z *= -0.3; }
      else { o.position.x = nx; o.position.z = nz; }
      const fl = floorHeight(o.position.x, o.position.z, 0.05, o.position.y + 0.4);
      const ground = (fl > -1e8 ? fl : 0) + b.size * 0.6;
      o.position.y = ny;
      if (o.position.y < ground) {
        o.position.y = ground;
        if (b.vel.y < -3 && b.bleed && b.landed < 3) { Fx.bloodDecal(o.position.x, ground - b.size * 0.6 + 0.02, o.position.z, 0, 1, 0, rand(0.5, 0.9)); playSfx('flesh_hit1', { pos: [o.position.x, o.position.y, o.position.z], vol: 0.35, range: 10, minGap: 0.05 }); b.landed++; }
        b.vel.y = -b.vel.y * 0.25; b.vel.x *= 0.6; b.vel.z *= 0.6; b.av.multiplyScalar(0.6);
        if (Math.abs(b.vel.y) < 0.6) b.vel.y = 0;
      }
      const w = b.av.length();
      if (w > 0.01) { _q1.setFromAxisAngle(_v1.copy(b.av).divideScalar(w), w * dt); o.quaternion.premultiply(_q1); }
      if (b.bleed && b.life > 7.5) {
        b.bleedT -= dt;
        if (b.bleedT <= 0) { b.bleedT = 0.035; Fx.blood(o.position, _v2.set(rand(-0.5, 0.5), rand(0, 1), rand(-0.5, 0.5)), 1.5, 1); }
      }
    } else if (b.kind === 'fall') {
      if (b.axis) {
        b.t = (b.t || 0) + dt;
        const lim = 1.52;
        if (b.t > 0.12) { // a beat of stagger before the knees give
          b.angV += (b.landed ? 14 : 10.5) * dt; b.ang += b.angV * dt;
          if (b.ang >= lim) {
            b.ang = lim;
            if (!b.landed) {
              b.landed = 1; b.angV = -b.angV * 0.22; // bounce off the floor
              playSfx('land', { pos: [o.position.x, o.position.y, o.position.z], vol: 0.7, range: 14, rate: 0.85 });
              playSfx('flesh_hit1', { pos: [o.position.x, o.position.y, o.position.z], vol: 0.45, range: 12 });
              if (SETTINGS.gore !== 'confetti' && b.parts) { const tp = new V3(); b.parts.torso.getWorldPosition(tp); Fx.bloodDecal(tp.x, Math.max(0, floorHeight(tp.x, tp.z, 0.2, tp.y + 0.5)) + 0.02, tp.z, 0, 1, 0, rand(0.9, 1.4)); }
            } else b.angV = 0;
          }
        } else b.ang = -0.08 * Math.sin(b.t / 0.12 * Math.PI); // knocked back a touch
        o.quaternion.setFromAxisAngle(b.axis, b.ang).multiply(b.q0);
        if (b.twist) { _q1.setFromAxisAngle(_v1.set(0, 1, 0), b.twist * smooth(clamp(b.t / 0.6, 0, 1))); o.quaternion.premultiply(_q1); }
        // limbs: fling (0–0.3 s), then flop into the final pose
        if (b.parts && b.pose) {
          const P = b.parts, fl = smooth(clamp(b.t / 0.3, 0, 1)), st = smooth(clamp((b.t - 0.35) / 0.45, 0, 1));
          for (const k in b.pose) {
            const s = b.start[k], e = b.pose[k], r = P[k].rotation;
            // the fling target: arms up and back, head snapped back
            const fx = k.startsWith('arm') ? -0.9 : k === 'head' ? -0.6 : s[0];
            const mx = lerp(s[0], fx, fl), my = s[1], mz = lerp(s[2], k === 'armL' ? 0.9 : k === 'armR' ? -0.9 : s[2], fl);
            r.set(lerp(mx, e[0], st), lerp(my, e[1], st), lerp(mz, e[2], st));
          }
        }
        // spurts from the wound while the body is going down
        if (b.wound && b.t < 0.9 && SETTINGS.gore !== 'confetti') { b.bleedT -= dt; if (b.bleedT <= 0) { b.bleedT = 0.06; const tp = new V3(); b.parts.torso.getWorldPosition(tp); tp.y += 0.25; Fx.blood(tp, _v2.set(rand(-0.6, 0.6), rand(0.3, 1), rand(-0.6, 0.6)), 2.2, 2); } }
      } else {
        b.vel.y -= 20 * dt;
        const w = b.av.length(); if (w > 0.01) { _q1.setFromAxisAngle(_v1.copy(b.av).divideScalar(w), w * dt); o.quaternion.premultiply(_q1); }
        o.position.y = Math.max(0, o.position.y + b.vel.y * dt);
      }
      // slide along ground with friction
      const nx = o.position.x + b.vel.x * dt, nz = o.position.z + b.vel.z * dt;
      if (!pointSolid(nx, o.position.y + 0.5, nz)) { o.position.x = nx; o.position.z = nz; }
      b.vel.x *= Math.exp(-4 * dt); b.vel.z *= Math.exp(-4 * dt);
      const fl = floorHeight(o.position.x, o.position.z, 0.2, o.position.y + 0.5);
      if (fl > -1e8 && o.position.y > fl + 0.01) o.position.y = Math.max(fl, o.position.y - 6 * dt);
    }
    // sink & remove
    if (b.life < 1 && b.kind !== 'dummy') o.position.y -= dt * 0.6;
    if (b.life <= 0) {
      if (o.parent) o.parent.remove(o);
      charDisposeTree(o);
      B.splice(i, 1);
    }
  }
}
function clearGore() { for (const b of Gore.bodies) { if (b.obj.parent) b.obj.parent.remove(b.obj); charDisposeTree(b.obj); } Gore.bodies.length = 0; }
