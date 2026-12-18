// ============================================================
//  RECESS — weapons.js : weapon stats + procedural toon gun models
// ============================================================
// dmg: per bullet/pellet. range falloff: full until r0, linear to minMul at r1.
const WEAPONS = {
  ar: {
    id: 'ar', slot: 0, name: 'K-17 RANGER', type: 'Assault Rifle', auto: true, rpm: 660, mag: 30, reload: 2.0,
    dmg: 26, head: 1.55, limb: 0.85, r0: 28, r1: 60, minMul: 0.72, pellets: 1,
    hip: 0.042, ads: 0.0045, moveSpread: 0.03, adsTime: 0.2, adsFov: 0.78, speed: 0.97,
    recoilV: 0.011, recoilH: 0.006, recoilRecover: 0.55, kick: 0.05, shake: 0.6, snd: 'shot_ar', sndVol: 0.9, tracer: 0.9, ammoKind: 'mag',
    stats: { dmg: 0.62, rate: 0.7, range: 0.75, mob: 0.6 },
  },
  smg: {
    id: 'smg', slot: 0, name: 'VEX-45', type: 'SMG', auto: true, rpm: 920, mag: 32, reload: 1.75,
    dmg: 21, head: 1.4, limb: 0.9, r0: 12, r1: 32, minMul: 0.62, pellets: 1,
    hip: 0.032, ads: 0.011, moveSpread: 0.012, adsTime: 0.14, adsFov: 0.85, speed: 1.04,
    recoilV: 0.0075, recoilH: 0.0075, recoilRecover: 0.65, kick: 0.035, shake: 0.4, snd: 'shot_smg', sndVol: 0.8, tracer: 0.8, ammoKind: 'mag',
    stats: { dmg: 0.45, rate: 0.95, range: 0.4, mob: 0.85 },
  },
  shotgun: {
    id: 'shotgun', slot: 0, name: 'BRAWLER 12', type: 'Shotgun', auto: false, rpm: 75, mag: 6, reload: 0.48,
    dmg: 15, head: 1.25, limb: 0.9, r0: 6, r1: 19, minMul: 0.2, pellets: 10,
    hip: 0.085, ads: 0.065, moveSpread: 0.0, adsTime: 0.17, adsFov: 0.88, speed: 1.0,
    recoilV: 0.06, recoilH: 0.015, recoilRecover: 0.75, kick: 0.16, shake: 2.2, snd: 'shot_shotgun', sndVol: 1.0, tracer: 0.6, ammoKind: 'shell', pump: true,
    stats: { dmg: 0.98, rate: 0.15, range: 0.2, mob: 0.75 },
  },
  sniper: {
    id: 'sniper', slot: 0, name: 'LONGBOW .50', type: 'Sniper', auto: false, rpm: 46, mag: 5, reload: 2.7,
    dmg: 105, head: 2.4, limb: 0.82, r0: 999, r1: 1000, minMul: 1, pellets: 1,
    hip: 0.11, ads: 0.0, moveSpread: 0.08, adsTime: 0.26, adsFov: 0.27, speed: 0.9, scope: true,
    recoilV: 0.07, recoilH: 0.01, recoilRecover: 0.6, kick: 0.2, shake: 2.6, snd: 'shot_sniper', sndVol: 1.0, tracer: 1.6, ammoKind: 'mag', bolt: true,
    stats: { dmg: 1.0, rate: 0.08, range: 1.0, mob: 0.35 },
  },
  pistol: {
    id: 'pistol', slot: 1, name: 'P9 HORNET', type: 'Pistol', auto: false, rpm: 420, mag: 12, reload: 1.3,
    dmg: 25, head: 1.6, limb: 0.9, r0: 14, r1: 35, minMul: 0.65, pellets: 1,
    hip: 0.02, ads: 0.006, moveSpread: 0.008, adsTime: 0.11, adsFov: 0.88, speed: 1.06,
    recoilV: 0.018, recoilH: 0.006, recoilRecover: 0.8, kick: 0.07, shake: 0.5, snd: 'shot_pistol', sndVol: 0.8, tracer: 0.8, ammoKind: 'mag',
    stats: { dmg: 0.5, rate: 0.6, range: 0.45, mob: 0.95 },
  },
  knife: {
    id: 'knife', slot: 2, name: 'SHANK', type: 'Melee', melee: true, rpm: 140, mag: 0, reload: 0,
    dmg: 55, heavy: 110, range: 2.3, heavyRange: 2.6, lunge: 5.5, speed: 1.12, adsTime: 0.1, adsFov: 1,
    hip: 0, ads: 0, moveSpread: 0, kick: 0.0, shake: 0.3, snd: 'knife_swing',
    stats: { dmg: 0.7, rate: 0.5, range: 0.05, mob: 1.0 },
  },
};
const PRIMARIES = ['ar', 'smg', 'shotgun', 'sniper'];
const WEAPON_IDX = ['ar', 'smg', 'shotgun', 'sniper', 'pistol', 'knife'];

function falloff(w, d) { if (d <= w.r0) return 1; if (d >= w.r1) return w.minMul; return lerp(1, w.minMul, (d - w.r0) / (w.r1 - w.r0)); }

// ------------------------------------------------------------
//  procedural gun models (pointing -Z, origin at grip)
// ------------------------------------------------------------
// Guns are modelled from cheap primitives (chamfered boxes, side-profile extrusions with holes,
// cylinders, vector stickers) and then BAKED: every animated group (body / mag / pump / bolt /
// slide) becomes one vertex-coloured toon mesh + one black inverted-hull "ink" mesh.
// Bevel faces get a lighter "painted edge wear" colour, so the guns read as hand-painted cartoon props.
const GUNCOL = { dark: 0x3a3f4a, mid: 0x565c69, light: 0x8a92a0, wood: 0xa0673a, woodD: 0x7a4b28, brass: 0xe8b04a, red: 0xff3030, lens: 0x6fd0ff };
const INK = 0x15161b;
const HAND_S = 1.22; // first-person hand scale (cartoon-chunky); sockets use it for palm offsets
const GK = { mats: {}, geo: {}, cache: {}, ph: null, tagTex: null };
function gkMat(k) {
  if (GK.mats[k]) return GK.mats[k];
  if (k.startsWith('blade:')) return (GK.mats[k] = kskinMat(k.slice(6)));
  let m;
  if (k === 'shine') m = toonMat(0xffffff, { vertexColors: true, emissive: 0x4a3300 });
  else if (k === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  else if (k === 'ink') m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  else if (k === 'tag') m = toonMat(0xffffff, { map: gkTagTex(), alphaTest: 0.5 });
  else m = toonMat(0xffffff, { vertexColors: true });
  return (GK.mats[k] = m);
}
// face-normal based edge tagging (before the part is placed): 1 = bevel faces of an extrusion, 2 = + chamfer walls
function gkTag(g, mode) {
  const p = g.attributes.position.array, n = p.length / 3, e = new Float32Array(n);
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, b = a + 3, c = a + 6;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const az = Math.abs(nz);
    let ed = az > 0.12 && az < 0.97 ? 1 : 0;
    if (mode === 2 && az < 0.12 && Math.abs(nx) > 0.3 && Math.abs(ny) > 0.3) ed = 1;
    e[i] = e[i + 1] = e[i + 2] = ed;
  }
  g.setAttribute('edge', new THREE.BufferAttribute(e, 1));
  return g;
}
function gkShape(pts, holes) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
  if (holes) for (const h of holes) { const pa = new THREE.Path(); h.forEach((p, i) => i ? pa.lineTo(p[0], p[1]) : pa.moveTo(p[0], p[1])); s.holes.push(pa); }
  return s;
}
// extrude a 2D shape (XY) along Z, centred, with a 1-segment chamfer bevel that keeps the outline size
function gkExtrude(shape, w, bev, mode) {
  const b = Math.max(0, Math.min(bev, w * 0.4));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, w - 2 * b), bevelEnabled: b > 1e-5, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 5 });
  g.translate(0, 0, -(w - 2 * b) / 2);
  return gkTag(g, mode || 1);
}
function gkChamRect(w, h, c) { const x = w / 2, y = h / 2; c = Math.min(c, x * 0.9, y * 0.9); return [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]]; }
// chamfered box: every edge bevelled. profile lies across the longest axis.
function gkCBGeo(w, h, d, c) {
  const k = 'cb' + [w, h, d, c].map(v => v.toFixed(4)).join(',');
  if (GK.geo[k]) return GK.geo[k];
  let g;
  if (d >= w && d >= h) g = gkExtrude(gkShape(gkChamRect(w, h, c)), d, c, 2);
  else if (w >= h) { g = gkExtrude(gkShape(gkChamRect(d, h, c)), w, c, 2); g.rotateY(-Math.PI / 2); }
  else { g = gkExtrude(gkShape(gkChamRect(w, d, c)), h, c, 2); g.rotateX(-Math.PI / 2); }
  return (GK.geo[k] = g);
}
function gkBoxGeo(w, h, d) { const k = 'b' + w + ',' + h + ',' + d; return GK.geo[k] || (GK.geo[k] = new THREE.BoxGeometry(w, h, d)); }
// seeded random for deterministic decoration
function gkRng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const STK = {
  circle: (n = 14, r = 0.5) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r]),
  star: () => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 0.21 : 0.52; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  bolt: () => [[-0.08, 0.52], [0.26, 0.52], [0.06, 0.1], [0.3, 0.1], [-0.18, -0.55], [-0.02, -0.06], [-0.26, -0.06]],
  heart: () => { const o = []; for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; o.push([0.032 * 16 * Math.pow(Math.sin(t), 3), 0.032 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.05]); } return o; },
  splat: (seed) => { const r = gkRng(seed), o = [], n = 18; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = i % 2 ? 0.34 + r() * 0.1 : 0.44 + r() * 0.16; o.push([Math.cos(a) * k, Math.sin(a) * k]); } return o; },
  chip: (seed) => { const r = gkRng(seed), o = [], n = 7; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 0.3 + r() * 0.25; o.push([Math.cos(a) * k * 1.6, Math.sin(a) * k * 0.7]); } return o; },
  chev: () => [[-0.5, 0.15], [0, -0.25], [0.5, 0.15], [0.5, 0.42], [0, 0.02], [-0.5, 0.42]],
  mouth: () => { const o = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.15 + i / 8 * 0.7); o.push([Math.cos(a) * 0.3, Math.sin(a) * 0.3 + 0.02]); } for (let i = 8; i >= 0; i--) { const a = Math.PI * (1.15 + i / 8 * 0.7); o.push([Math.cos(a) * 0.2, Math.sin(a) * 0.2 + 0.02]); } return o; },
};
// graffiti / sticker text atlas (first person only)
const TAGS = ['PEW!', 'RCSS', 'BOOM', 'NO HW', 'A+', 'ZAP!', '#1', 'LOL'];
const TAGCOL = ['#ffd23f', '#ff5a4e', '#2ec4b6', '#ff6fb5', '#7bd148', '#3a86ff', '#ffffff', '#ff8c42'];
function gkTagTex() {
  if (GK.tagTex) return GK.tagTex;
  const c = makeCanvas(512, 256, (g) => {
    for (let i = 0; i < TAGS.length; i++) {
      const cx = (i % 2) * 256 + 128, cy = Math.floor(i / 2) * 64 + 32;
      g.save(); g.translate(cx, cy); g.rotate((i % 3 - 1) * 0.06);
      g.font = '900 40px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#15161b'; g.strokeText(TAGS[i], 0, 0);
      g.fillStyle = TAGCOL[i]; g.fillText(TAGS[i], 0, 0);
      const tw = g.measureText(TAGS[i]).width, r = gkRng(i + 7);
      for (let k = 0; k < 3; k++) { const x = -tw / 2 + r() * tw, h = 6 + r() * 12; g.fillStyle = '#15161b'; g.fillRect(x - 3.5, 12, 7, h + 2); g.fillStyle = TAGCOL[i]; g.fillRect(x - 2, 12, 4, h); }
      g.restore();
    }
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 2;
  return (GK.tagTex = t);
}

// ---------------- the kit ----------------
// colours may be palette roles ('a' main paint, 'b' secondary, 'c' light trim — these take camo; others fixed)
function gkKit(root, pal, o) {
  if (!GK.ph) GK.ph = new THREE.MeshBasicMaterial();
  const K = { cur: root, pal, tp: !!o.tp, shine: !!o.shine, kskin: o.kskin || '' };
  const col = c => typeof c === 'string' ? (pal[c] ?? 0xff00ff) : c;
  K.mesh = (geo, x, y, z, c, op = {}) => {
    const m = new THREE.Mesh(geo, GK.ph); m.position.set(x, y, z);
    if (op.rx || op.ry || op.rz) m.rotation.set(op.rx || 0, op.ry || 0, op.rz || 0, op.ro || 'XYZ');
    if (op.s) m.scale.set(op.s[0], op.s[1], op.s[2]);
    const kind = op.glow ? 'glow' : op.tag ? 'tag' : (K.kskin && (c === KSTEEL || c === KEDGE || c === KDARK)) ? 'blade:' + K.kskin : (K.shine && (c === 'a' || c === 'b' || c === 'c') ? 'shine' : 'base');
    m.userData.gk = { c: col(c), k: kind, ol: !op.noOl && !op.glow && !op.tag, e: op.e ?? 0.32 };
    (op.p || K.cur).add(m); return m;
  };
  K.box = (w, h, d, x, y, z, c, op) => K.mesh(gkBoxGeo(w, h, d), x, y, z, c, op);
  K.cb = (w, h, d, x, y, z, c, op = {}) => K.mesh(gkCBGeo(w, h, d, op.c ?? Math.min(0.012, Math.min(w, h, d) * 0.2)), x, y, z, c, op);
  // side profile: pts [[z,y],...] extruded across X (width w), centred at x
  K.pr = (pts, w, x, c, op = {}) => {
    const g = gkExtrude(gkShape(pts, op.holes), w, op.b ?? Math.min(0.004, w * 0.2), 1);
    g.rotateY(-Math.PI / 2);
    return K.mesh(g, x, op.y || 0, op.z || 0, c, op);
  };
  // cross-section profile: pts [[x,y],...] extruded along Z (length len) centred at z
  K.prz = (pts, len, z, c, op = {}) => {
    const g = gkExtrude(gkShape(pts, op.holes), len, op.b ?? 0.003, 1);
    return K.mesh(g, op.x || 0, op.y || 0, z, c, op);
  };
  // cylinder along Z (op.r2 = front radius)
  K.cy = (r, len, x, y, z, c, op = {}) => {
    const k = 'cy' + r + ',' + (op.r2 ?? r) + ',' + len + ',' + (op.seg || 10) + (op.open ? 'o' : '');
    let g = GK.geo[k];
    if (!g) { g = new THREE.CylinderGeometry(r, op.r2 ?? r, len, op.seg || 10, 1, !!op.open); g.rotateX(Math.PI / 2); GK.geo[k] = g; }
    return K.mesh(g, x, y, z, c, op);
  };
  K.tor = (R, r, x, y, z, c, op = {}) => {
    const k = 'to' + R + ',' + r + ',' + (op.seg || 16) + ',' + (op.arc || TAU);
    const g = GK.geo[k] || (GK.geo[k] = new THREE.TorusGeometry(R, r, op.rs || 6, op.seg || 16, op.arc || TAU));
    return K.mesh(g, x, y, z, c, op);
  };
  K.sph = (r, x, y, z, c, op = {}) => {
    const k = 'sp' + r + ',' + (op.seg || 10);
    const g = GK.geo[k] || (GK.geo[k] = new THREE.SphereGeometry(r, op.seg || 10, Math.max(4, (op.seg || 10) * 0.7 | 0)));
    return K.mesh(g, x, y, z, c, op);
  };
  // flat vector decal. side: 1 = +X face, -1 = -X face, 2 = top (+Y), 3 = front (-Z)
  K.flat = (pts, size, x, y, z, side, c, op = {}) => {
    const g = new THREE.ShapeGeometry(gkShape(pts));
    const sx = size * (op.sx || 1), sy = size * (op.sy || 1);
    g.scale(sx, sy, 1); if (op.rot) g.rotateZ(op.rot);
    if (side === 1) g.rotateY(Math.PI / 2); else if (side === -1) g.rotateY(-Math.PI / 2); else if (side === 2) g.rotateX(-Math.PI / 2); else if (side === 3) g.rotateY(Math.PI);
    return K.mesh(g, x, y, z, c, Object.assign({ noOl: true }, op));
  };
  // layered stickers (2D layers: pts, scale, colour, yStretch)
  K.st = (type, size, x, y, z, side, op = {}) => {
    if (K.tp && !op.keepTp) return;
    const d = side === 1 ? [1, 0, 0] : side === -1 ? [-1, 0, 0] : side === 2 ? [0, 1, 0] : [0, 0, -1];
    const c1 = op.col ?? 0xffd23f, sd = op.seed || 5;
    const T = (pts, s, du, dv) => pts.map(q => [q[0] * s + du, q[1] * s + dv]);
    let Ls;
    if (type === 'smiley') Ls = [[STK.circle(16), 1.14, INK], [STK.circle(16), 1, c1], [T(STK.circle(8, 0.07), 1, -0.14, 0.12), 1, INK, 1.5], [T(STK.circle(8, 0.07), 1, 0.14, 0.12), 1, INK, 1.5], [STK.mouth(), 1, INK]];
    else if (type === 'star') Ls = [[STK.star(), 1.25, INK], [STK.star(), 1, c1]];
    else if (type === 'bolt') Ls = [[STK.bolt(), 1.2, INK], [STK.bolt(), 1, c1]];
    else if (type === 'heart') Ls = [[STK.heart(), 1.2, INK], [STK.heart(), 1, c1]];
    else if (type === 'chev') Ls = [[STK.chev(), 1.15, INK], [STK.chev(), 1, c1]];
    else if (type === 'dot') Ls = [[STK.circle(10), 1.3, INK], [STK.circle(10), 1, c1]];
    else if (type === 'splat') Ls = [[STK.splat(sd), 1, c1]];
    else Ls = [[STK.chip(sd), 1, c1]];
    Ls.forEach((L, i) => {
      const pts = L[3] ? L[0].map(q => [q[0], (q[1] - 0.12) * L[3] + 0.12]) : L[0];
      const o = 0.0007 * (i + 1);
      K.flat(pts, size * L[1], x + d[0] * o, y + d[1] * o, z + d[2] * o, side, L[2], { rot: op.rot, p: op.p });
    });
  };
  // graffiti text decal (atlas cell i), first person only
  K.tag = (i, w, x, y, z, side, op = {}) => {
    if (K.tp) return;
    const h = w / 4, g = new THREE.PlaneGeometry(w, h);
    const u0 = (i % 2) * 0.5, v1 = 1 - Math.floor(i / 2) * 0.25, uv = g.attributes.uv;
    for (let k = 0; k < 4; k++) { uv.setXY(k, u0 + uv.getX(k) * 0.5, v1 - 0.25 + uv.getY(k) * 0.25); }
    if (op.rot) g.rotateZ(op.rot);
    if (side === 1) g.rotateY(Math.PI / 2); else if (side === -1) g.rotateY(-Math.PI / 2); else if (side === 2) g.rotateX(-Math.PI / 2);
    const d = side === 1 ? 0.0012 : side === -1 ? -0.0012 : 0;
    return K.mesh(g, x + d, y + (side === 2 ? 0.0012 : 0), z, 0xffffff, { tag: true });
  };
  // named animated sub-group (baked separately)
  K.grp = (name, x, y, z, parent) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.userData.bake = true; (parent || K.cur).add(g); return g; };
  K.at = g => { K.cur = g || root; return K; };
  return K;
}

// ---------------- bake: merge parts into vertex-coloured meshes + inverted hull ----------------
function gkBake(node, ink) {
  node.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), m4 = new THREE.Matrix4();
  const parts = [];
  const walk = o => { for (const c of o.children) { if (c.userData.bake) { gkBake(c, ink); continue; } if (c.isMesh && c.userData.gk) parts.push(c); walk(c); } };
  walk(node);
  const B = {}, hull = [];
  for (const c of parts) {
    const u = c.userData.gk;
    m4.multiplyMatrices(inv, c.matrixWorld);
    const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    g.applyMatrix4(m4);
    if (m4.determinant() < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; } }
    const b = B[u.k] || (B[u.k] = { p: [], n: [], c: [], uv: [] });
    const p = g.attributes.position.array, n = g.attributes.normal.array, e = g.attributes.edge ? g.attributes.edge.array : null, uv = g.attributes.uv ? g.attributes.uv.array : null;
    const r = ((u.c >> 16) & 255) / 255, gg = ((u.c >> 8) & 255) / 255, bl = (u.c & 255) / 255;
    const er = r + (1 - r) * u.e + 0.03, eg = gg + (1 - gg) * u.e + 0.03, eb = bl + (1 - bl) * u.e + 0.03;
    for (let i = 0, v = 0; i < p.length; i += 3, v++) {
      b.p.push(p[i], p[i + 1], p[i + 2]); b.n.push(n[i], n[i + 1], n[i + 2]);
      if (e && e[v]) b.c.push(er, eg, eb); else b.c.push(r, gg, bl);
      if (uv) b.uv.push(uv[v * 2], uv[v * 2 + 1]); else b.uv.push(0, 0);
    }
    if (u.ol && ink) hull.push(g);
    c.parent.remove(c);
  }
  for (const k in B) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(B[k].p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(B[k].n, 3));
    if (k === 'tag') geo.setAttribute('uv', new THREE.Float32BufferAttribute(B[k].uv, 2));
    else geo.setAttribute('color', new THREE.Float32BufferAttribute(B[k].c, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, gkMat(k)); mesh.castShadow = k !== 'tag'; mesh.userData.gkOut = k;
    node.add(mesh);
  }
  if (hull.length) node.add(gkHull(hull, ink));
}
// inverted hull from welded smooth normals, scaled so every face is pushed out by exactly t
function gkHull(geos, t) {
  const out = [];
  for (const g of geos) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, cnt = p.length / 3, map = new Map(), keys = new Array(cnt);
    for (let i = 0; i < cnt; i++) {
      const k = Math.round(p[i * 3] * 4e4) + ',' + Math.round(p[i * 3 + 1] * 4e4) + ',' + Math.round(p[i * 3 + 2] * 4e4); keys[i] = k;
      let e = map.get(k); if (!e) map.set(k, e = { ns: [], d: null });
      const nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2];
      if (!e.ns.some(q => q[0] * nx + q[1] * ny + q[2] * nz > 0.985)) e.ns.push([nx, ny, nz]);
    }
    for (let i = 0; i < cnt; i++) {
      const e = map.get(keys[i]);
      if (!e.d) {
        let sx = 0, sy = 0, sz = 0; for (const q of e.ns) { sx += q[0]; sy += q[1]; sz += q[2]; }
        const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
        let md = 1; for (const q of e.ns) md = Math.min(md, q[0] * sx + q[1] * sy + q[2] * sz);
        const s = t / Math.max(md, 0.45); e.d = [sx * s, sy * s, sz * s];
      }
      out.push(p[i * 3] + e.d[0], p[i * 3 + 1] + e.d[1], p[i * 3 + 2] + e.d[2]);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, gkMat('ink')); m.userData.gkOut = 'ink';
  return m;
}

// ---------------- reusable parts ----------------
// pistol grip with finger grooves. origin = top-front of the grip area at (0,0,0)
function gkGrip(K, c, op = {}) {
  const s = op.s || 1, rk = op.rake ?? 0.2, w = op.w || 0.04, dz = op.z || 0;
  const P = (z, y) => [dz + (z + -y * rk) * s, y * s];
  const pts = [P(-0.024, 0.008), P(0.03, 0.008), P(0.032, -0.104), P(0.026, -0.118), P(-0.012, -0.118), P(-0.019, -0.101), P(-0.013, -0.088), P(-0.021, -0.071), P(-0.015, -0.058), P(-0.023, -0.041), P(-0.017, -0.028), P(-0.025, -0.012)];
  K.pr(pts, w, 0, c, { b: 0.005 });
  if (!K.tp && op.panel !== false) K.pr([P(-0.008, -0.012), P(0.022, -0.012), P(0.022, -0.1), P(-0.004, -0.1)], w + 0.004, 0, op.panel || INK, { b: 0.0015, e: 0.12 });
  if (op.base) K.pr([P(-0.016, -0.11), P(0.03, -0.11), P(0.03, -0.124), P(-0.016, -0.124)], w + 0.004, 0, op.base, { b: 0.002 });
}
// trigger guard loop + trigger. z0 = back (front of grip), z1 = front, y = top
function gkGuard(K, z0, z1, y, c, tc) {
  const h = 0.036, t = 0.0065;
  K.pr([[z0 + 0.004, y], [z1, y], [z1, y - h * 0.55], [z1 + 0.012, y - h], [z0 + 0.012, y - h], [z0 + 0.004, y - h * 0.55]], 0.02, 0, c,
    { b: 0.002, holes: [[[z0 + 0.004 + t * 0.6, y - 0.002], [z1 - t, y - 0.002], [z1 - t, y - h * 0.55 + 0.002], [z1 + 0.012 - t * 0.6, y - h + t], [z0 + 0.012 + t * 0.4, y - h + t], [z0 + 0.004 + t, y - h * 0.55]]] });
  const zt = (z0 + z1) / 2 + 0.006;
  K.pr([[zt - 0.004, y], [zt + 0.004, y], [zt + 0.006, y - 0.012], [zt + 0.012, y - 0.024], [zt + 0.006, y - 0.026], [zt - 0.002, y - 0.014]], 0.008, 0, tc ?? 0x8d96a5, { b: 0.0012 });
}
function gkRail(K, z0, z1, y, w, c) {
  K.box(w * 0.75, 0.008, z1 - z0, 0, y + 0.004, (z0 + z1) / 2, c);
  if (K.tp) return;
  for (let z = z0 + 0.008; z < z1 - 0.004; z += 0.016) K.box(w, 0.006, 0.008, 0, y + 0.011, z, c, { e: 0 });
}
// curved / straight magazine profile in a group. top at y=0, centre z=0
function gkMagPts(len, w0, curve, taper = 0) {
  const N = 6, f = [], b = [];
  for (let i = 0; i <= N; i++) { const t = i / N, y = -len * t, z = -curve * t * t; const hw = w0 / 2 * (1 - taper * t); f.push([z - hw, y]); b.push([z + hw, y]); }
  return f.concat(b.reverse());
}
function gkMag(K, g, len, w0, curve, depth, c, base, op = {}) {
  K.at(g);
  K.pr(gkMagPts(len, w0, curve, op.taper || 0), depth, 0, c, { b: 0.004 });
  if (!K.tp && op.ribs !== false) for (let i = 1; i <= (op.ribs || 2); i++) { const t = i / ((op.ribs || 2) + 1) * 0.75 + 0.1, y = -len * t, z = -curve * t * t; K.box(depth + 0.003, 0.006, w0 * 0.62, 0, y, z + 0.004, op.rib ?? INK, { e: 0, noOl: true }); }
  const zb = -curve, yb = -len;
  K.cb(depth + 0.008, 0.016, w0 + 0.014, 0, yb - 0.004, zb, base, { c: 0.004 });
  K.at();
}
// square open red-dot (thin frame, no glass): centre at (0,y,z)
function gkSquareDot(K, y, z, baseY, op = {}) {
  const w = op.w || 0.036, h = op.h || 0.029, t = 0.0034, L = op.L || 0.026, fc = op.col ?? 0x2a2d35;
  const yb = y - h / 2 - t;
  K.cb(0.034, Math.max(0.006, yb - baseY), 0.052, 0, (baseY + yb) / 2, z + 0.006, fc, { c: 0.004 });
  K.cb(0.04, 0.008, 0.02, 0, baseY + 0.004, z + 0.028, 0x4a505c, { c: 0.002 });
  K.box(w + t * 2, t, L, 0, yb + t / 2, z, fc, { noOl: true });
  K.box(t, h + t * 2, L, -(w / 2 + t / 2), y, z, fc, { noOl: true });
  K.box(t, h + t * 2, L, w / 2 + t / 2, y, z, fc, { noOl: true });
  K.box(w + t * 2, t, L, 0, y + h / 2 + t / 2, z, fc, { noOl: true });
  K.box(w + t * 2 + 0.0014, 0.0028, 0.0034, 0, y + h / 2 + t / 2, z - L / 2, 'x', { noOl: true, e: 0 });
  K.box(w + t * 2 + 0.0014, 0.0028, 0.0034, 0, yb + t / 2, z - L / 2, 'x', { noOl: true, e: 0 });
  K.box(t + 0.0014, h + t * 2, 0.0034, -(w / 2 + t / 2), y, z - L / 2, 'x', { noOl: true, e: 0 });
  K.box(t + 0.0014, h + t * 2, 0.0034, w / 2 + t / 2, y, z - L / 2, 'x', { noOl: true, e: 0 });
  K.cb(0.008, 0.012, 0.014, w / 2 + t + 0.004, y - 0.006, z + 0.004, 0x4a505c, { c: 0.002 });
  if (op.hood) K.box(w + t * 2, t, L * 0.9, 0, y + h / 2 + t * 1.5 + 0.001, z - L * 0.6, fc, { noOl: true });
  gkReticle(K, y, z);
}
// round open red-dot tube (no glass)
function gkRingDot(K, y, z, baseY, op = {}) {
  const r = op.r || 0.02, L = 0.036, fc = op.col ?? 0x2a2d35;
  K.cb(0.028, Math.max(0.006, y - r - baseY + 0.004), 0.044, 0, (baseY + y - r + 0.004) / 2, z + 0.004, fc, { c: 0.004 });
  K.cy(r + 0.0035, L, 0, y, z, fc, { seg: 22, open: true, noOl: true });
  K.cy(r + 0.0005, L, 0, y, z, fc, { seg: 22, open: true, noOl: true, s: [-1, 1, 1] });
  K.tor(r + 0.0035, 0.0028, 0, y, z - L / 2, 'x', { seg: 22, noOl: true });
  K.tor(r + 0.0035, 0.0022, 0, y, z + L / 2, 0x4a505c, { seg: 22, noOl: true });
  K.cb(0.009, 0.014, 0.014, r + 0.006, y, z + 0.006, 0x4a505c, { c: 0.002 });
  gkReticle(K, y, z);
}
function gkReticle(K, y, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), reticleTex('dot'));
  m.position.set(0, y, z); m.renderOrder = 2; K.cur.add(m);
  return m;
}
// ---------------- optics textures ----------------
const _optCache = {};
function reticleTex(kind) {
  if (_optCache[kind]) return _optCache[kind];
  const c = makeCanvas(256, 256, (g) => {
    g.translate(128, 128);
    g.shadowColor = 'rgba(255,60,40,1)'; g.shadowBlur = 7;
    g.fillStyle = g.strokeStyle = '#ff3b2b';
    g.shadowBlur = 5; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill();
    g.fillStyle = '#ffd6cc'; g.shadowBlur = 0; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
  });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return (_optCache[kind] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
}
// sniper scope body: tube along Z centred at (0,y,z0..z1)
function gkScope(K, y, zFront, zBack, r, bell, c, op = {}) {
  const L = zBack - zFront, zc = (zFront + zBack) / 2;
  K.cy(r, L * 0.5, 0, y, zc, c, { seg: 14 });
  K.cy(bell, L * 0.26, 0, y, zFront + L * 0.13, c, { seg: 16 });
  K.cy(r, L * 0.1, 0, y, zFront + L * 0.31, c, { seg: 14, r2: bell * 0.98 });
  K.cy(r * 1.18, L * 0.2, 0, y, zBack - L * 0.1, c, { seg: 14 });
  K.cy(r * 0.96, L * 0.06, 0, y, zBack - L * 0.23, c, { seg: 14, r2: r * 1.18 });
  K.cy(bell + 0.003, 0.014, 0, y, zFront + 0.007, 'x', { seg: 16 });
  K.cy(r * 1.25, 0.012, 0, y, zBack - 0.006, INK, { seg: 14 });
  K.cy(bell - 0.004, 0.003, 0, y, zFront - 0.001, op.lens ?? 0x6fd0ff, { seg: 16, glow: true });
  K.cy(r * 1.05, 0.002, 0, y, zBack + 0.001, 0x1a3a55, { seg: 14, glow: true });
  // turrets
  K.cy(r * 0.62, r * 0.9, 0, y + r + r * 0.4, zc, op.tur ?? 0x4a505c, { seg: 10, rx: Math.PI / 2 });
  K.cy(r * 0.62, r * 0.9, r + r * 0.4, y, zc, op.tur ?? 0x4a505c, { seg: 10, ry: Math.PI / 2 });
  K.cy(r * 0.66, 0.004, 0, y + r + r * 0.86, zc, 'x', { seg: 10, rx: Math.PI / 2 });
  // rings
  for (const zz of [zc - L * 0.17, zc + L * 0.2]) { K.cy(r + 0.005, 0.016, 0, y, zz, INK, { seg: 14 }); K.cb(0.02, y - r - (op.base ?? 0.1), 0.018, 0, (y - r + (op.base ?? 0.1)) / 2, zz, INK, { c: 0.003 }); }
}

// ------------------------------------------------------------
//  buildGun(id, accent, camo, opts) -> {root, muzzle, eject, mag, pump, bolt, slide, sightY, sightZ, sock}
//  opts: {tp: true} cheap third-person version (no decals / teeth, thicker ink, already baked),
//        {knife: 'butterfly'} knife skin for id === 'knife'
// ------------------------------------------------------------
function buildGun(id, accent = 0xffd23f, camo, opts = {}) {
  const tp = !!opts.tp, ks = id === 'knife' ? knifeSkinId(opts.knife) : '', kf = id === 'knife' ? kskinId(opts.kskin) : '';
  const key = [id, accent, camo && camo.id || 'none', tp ? 1 : 0, ks, kf, tp ? (R.quality === 'low' ? 'l' : 'h') : ''].join('|');
  let tpl = GK.cache[key];
  if (!tpl) {
    const root = new THREE.Group();
    const r = { root, sightY: 0.07, sightZ: 0, mag: null };
    const muzzle = new THREE.Object3D(), eject = new THREE.Object3D();
    muzzle.name = 'muzzle'; eject.name = 'eject'; root.add(muzzle); root.add(eject);
    r.muzzle = muzzle; r.eject = eject;
    const base = GUNPAL[id] || GUNPAL.ar;
    const pal = Object.assign({ x: accent, k: INK, m: 0x4a505c, mL: 0x8d96a5, mD: 0x2c3038, p: 0x2a2d35, w: 0xc47b3e, wD: 0x8a4f25, br: 0xe8b04a, rb: 0x1f2026, red: 0xff4136, wh: 0xf4f1ea }, base);
    if (camo && camo.dark) { pal.a = camo.mid; pal.b = camo.dark; pal.c = camo.light; }
    const K = gkKit(root, pal, { tp, shine: !!(camo && camo.shine), kskin: kf });
    r.K = K;
    if (id === 'knife') buildKnifeModel(ks, r, K);
    else if (GUN_MODELS[id]) GUN_MODELS[id](r, K);
    else buildGunExtra(id, r, root, K);
    gkBake(root, tp ? (R.quality === 'low' ? 0 : 0.0075) : 0.0021);
    delete r.K;
    tpl = GK.cache[key] = r;
  }
  return gkInstance(tpl, tp);
}
// clone a cached template (geometry/materials shared) and remap named nodes
function gkInstance(t, tp) {
  const root = t.root.clone(true), r = Object.assign({}, t, { root, tp });
  for (const k of ['muzzle', 'eject', 'mag', 'pump', 'bolt', 'slide', 'blade', 'kA', 'kB', 'kBlade', 'kSpin']) if (t[k]) r[k] = root.getObjectByName(t[k].name);
  r.sock = {}; if (t.sock) for (const k in t.sock) r.sock[k] = root.getObjectByName(t.sock[k].name);
  if (t.parts) { r.parts = {}; for (const k in t.parts) r.parts[k] = root.getObjectByName(t.parts[k].name); }
  return r;
}
// hand sockets: wrist transform for a pose. palm contact point, finger direction, palm normal (all in gun space)
function gkSock(r, name, parent, side, contact, fdir, pn, pose) {
  const o = new THREE.Object3D(); o.name = 'sock_' + name;
  const F = new V3(...fdir).normalize(), N = new V3(...pn).normalize();
  const Z = F.clone().negate(), Y = N.clone().negate();
  Y.addScaledVector(Z, -Y.dot(Z)).normalize();
  const X = new V3().crossVectors(Y, Z);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  // wrist = contact - palmN * halfThick - fingerDir * (palm length * 0.5)
  o.position.set(...contact).addScaledVector(N, -0.017 * HAND_S).addScaledVector(F, -0.034 * HAND_S);
  o.userData.side = side; o.userData.pose = pose;
  (parent || r.root).add(o);
  (r.sock || (r.sock = {}))[name] = o;
  return o;
}

// palettes: a = main paint, b = secondary, c = light trim (a/b/c take camo colours)
const GUNPAL = {
  ar: { a: 0xd6ad6a, b: 0x30343d, c: 0xf2dca6, o: 0xff8a3d },
  sentinel: { a: 0xe9e4d8, b: 0x2f333c, c: 0x37c6c0, o: 0x23262d },
  smg: { a: 0x7d5cff, b: 0x2b2e37, c: 0xb8a6ff, o: 0x24262e },
  wasp: { a: 0xffc21a, b: 0x24262d, c: 0xfff0a0, o: 0x24262d },
  shotgun: { a: 0xc9332f, b: 0x2c2f37, c: 0xff7a6b, o: 0xd8452f },
  hawk: { a: 0x55606b, b: 0x2b2e36, c: 0x9aa6b3, w: 0x9a5a2c, wD: 0x6d3c1a },
  kestrel: { a: 0x7fb7e6, b: 0x2c3038, c: 0xd2ecff, w: 0xe3c08a, wD: 0xb48a55 },
  sniper: { a: 0x6f7d43, b: 0x2b2e35, c: 0xb8c47e, o: 0x2b2e35 },
  pistol: { a: 0xff8f2e, b: 0x2a2d35, c: 0xffc27a },
  deadeye: { a: 0xc9ced8, b: 0x2a2d35, c: 0xf6f8fb, o: 0xe8b04a },
  viper: { a: 0x4fc964, b: 0x262a30, c: 0xb6f28a },
  knife: { a: 0x2a2d35, b: 0x1f2026, c: 0xdfe5ec },
  frag: { a: 0x5f7d3a, b: 0x3e5227, c: 0x9db567 },
  flash: { a: 0xe9edf2, b: 0x3a86ff, c: 0xffffff },
  smoke: { a: 0x6f7a63, b: 0xffd23f, c: 0xa3ad95 },
};

const GUN_MODELS = {
  // ---------- K-17 RANGER: tan + charcoal, orange banana mag, octagon handguard, A-frame sight, skeleton stock
  ar(r, K) {
    const tp = K.tp;
    K.cb(0.058, 0.07, 0.36, 0, 0.058, -0.115, 'a', { c: 0.01 });                         // upper receiver
    K.pr([[-0.29, 0.026], [0.062, 0.026], [0.062, -0.004], [0.032, -0.014], [-0.128, -0.014], [-0.134, -0.034], [-0.228, -0.034], [-0.236, -0.006], [-0.29, 0.002]], 0.052, 0, 'b', { b: 0.005 });
    K.box(0.004, 0.024, 0.07, 0.03, 0.06, -0.1, 'k', { noOl: true });                    // ejection port (+X)
    K.cb(0.042, 0.012, 0.03, 0, 0.098, 0.05, 'm', { c: 0.003 });                          // charging handle
    gkRail(K, -0.28, 0.04, 0.093, 0.04, 'p');
    K.cb(0.074, 0.076, 0.27, 0, 0.052, -0.43, 'b', { c: 0.02 });                         // octagon handguard
    for (const z of [-0.335, -0.535]) K.cb(0.079, 0.081, 0.024, 0, 0.052, z, 'x', { c: 0.021, e: 0.2 });
    if (!tp) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.cb(0.004, 0.016, 0.044, s * 0.0375, 0.052, -0.375 - i * 0.055, 'k', { c: 0.0015, noOl: true, e: 0 });
    gkRail(K, -0.56, -0.36, 0.09, 0.036, 'p');
    K.cb(0.034, 0.034, 0.04, 0, 0.05, -0.6, 'p', { c: 0.006 });                           // gas block
    K.pr([[-0.582, 0.066], [-0.618, 0.066], [-0.606, 0.122], [-0.594, 0.122]], 0.024, 0, 'p', { b: 0.003 });
    K.box(0.006, 0.016, 0.006, 0, 0.128, -0.6, 'p');
    K.cy(0.016, 0.25, 0, 0.05, -0.69, 'm', { seg: 10 });                                  // barrel
    K.cb(0.05, 0.048, 0.09, 0, 0.05, -0.85, 'p', { c: 0.01 });                          // box muzzle brake
    if (!tp) for (const s of [-1, 1]) for (const z of [-0.83, -0.864]) K.box(0.003, 0.026, 0.013, s * 0.0255, 0.05, z, 'k', { noOl: true });
    K.cy(0.011, 0.003, 0, 0.05, -0.896, 'k', { seg: 10, noOl: true });
    gkGrip(K, 'b', { rake: 0.22, base: 'x' });
    gkGuard(K, -0.02, -0.088, -0.012, 'b');
    // skeleton stock with a big hole
    K.pr([[0.06, 0.09], [0.17, 0.084], [0.286, 0.08], [0.298, 0.068], [0.298, -0.07], [0.282, -0.084], [0.22, -0.052], [0.12, -0.014], [0.06, -0.004]], 0.044, 0, 'b',
      { b: 0.005, holes: [[[0.112, 0.064], [0.256, 0.058], [0.262, -0.036], [0.228, -0.03], [0.13, 0.012]]] });
    K.cb(0.052, 0.168, 0.022, 0, -0.004, 0.304, 'rb', { c: 0.006 });                       // butt pad
    K.cb(0.047, 0.03, 0.06, 0, 0.073, 0.2, 'x', { c: 0.006, e: 0.2 });                     // jersey cheek pad
    // mag
    const mag = K.grp('mag', 0, -0.022, -0.182); r.mag = mag;
    gkMag(K, mag, 0.2, 0.07, 0.07, 0.038, 'o', 'x', { ribs: 3, rib: 0xd96a24 });
    // decoration (left side = visible in first person)
    K.tag(1, 0.12, -0.029, 0.058, -0.17, -1);                                             // "RCSS" on receiver
    K.st('smiley', 0.04, -0.0225, 0.04, 0.2, -1, { col: 0xffd23f });
    K.st('star', 0.026, -0.0195, -0.1, -0.03, -1, { col: 0xffffff, p: mag });
    K.st('chip', 0.02, -0.0292, 0.084, -0.04, -1, { col: 0x8d96a5, seed: 4 });
    K.st('chip', 0.016, -0.0292, 0.033, -0.26, -1, { col: 0x8d96a5, seed: 9 });
    K.st('splat', 0.05, -0.0372, 0.06, -0.47, -1, { col: 0xff6fb5, seed: 11 });
    gkSquareDot(K, 0.16, -0.06, 0.1095);
    r.sightY = 0.16; r.sightZ = -0.06;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.006], [0, -0.22, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.036, 0.04, -0.45], [0.3, 1, -0.25], [1, 0.4, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.024, -0.12, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'charge', null, -1, [-0.02, 0.1, 0.075], [0.3, 0.2, 1], [0.5, -0.4, 0.2], 'pinch');
    r.muzzle.position.set(0, 0.05, -0.9); r.eject.position.set(0.034, 0.064, -0.1);
  },
  // ---------- VEX-45: grape purple, forward-raked Vector lower, long straight mag, fat ribbed suppressor
  smg(r, K) {
    const tp = K.tp;
    K.cb(0.062, 0.07, 0.3, 0, 0.06, -0.1, 'a', { c: 0.012 });                              // upper
    K.pr([[-0.25, 0.03], [0.05, 0.03], [0.05, -0.004], [0.03, -0.014], [-0.11, -0.014], [-0.17, -0.06], [-0.25, -0.06], [-0.27, -0.03]], 0.058, 0, 'b', { b: 0.006 }); // raked lower
    K.pr([[-0.175, -0.058], [-0.25, -0.058], [-0.27, -0.03], [-0.25, -0.04]], 0.06, 0, 'x', { b: 0.004 });
    gkRail(K, -0.24, 0.03, 0.095, 0.036, 'p');
    K.cy(0.034, 0.2, 0, 0.055, -0.355, 'p', { seg: 14 });                                  // suppressor
    if (!tp) for (let i = 0; i < 5; i++) K.cy(0.0365, 0.008, 0, 0.055, -0.285 - i * 0.032, 'b', { seg: 14 });
    K.cy(0.037, 0.016, 0, 0.055, -0.455, 'x', { seg: 14 });
    K.cy(0.012, 0.003, 0, 0.055, -0.4645, 'k', { seg: 10, noOl: true });
    K.cy(0.02, 0.03, 0, 0.055, -0.255, 'm', { seg: 10 });
    gkGrip(K, 'b', { rake: 0.12 });
    gkGuard(K, -0.02, -0.085, -0.012, 'b');
    // folding stock (skeleton)
    K.pr([[0.05, 0.085], [0.24, 0.07], [0.25, 0.06], [0.25, -0.05], [0.235, -0.06], [0.215, -0.06], [0.215, 0.035], [0.05, 0.05]], 0.03, 0, 'b', { b: 0.004 });
    K.cb(0.04, 0.12, 0.02, 0, 0.005, 0.25, 'rb', { c: 0.005 });
    K.cb(0.02, 0.02, 0.02, 0, 0.068, 0.052, 'm', { c: 0.004 });
    K.cb(0.03, 0.012, 0.03, 0.03, 0.08, -0.04, 'm', { c: 0.003 });                          // side charging handle
    const mag = K.grp('mag', 0, -0.012, -0.135); r.mag = mag;
    gkMag(K, mag, 0.2, 0.048, 0.0, 0.034, 'o', 'x', { ribs: 3, rib: 0x3a3d47 });
    K.tag(2, 0.11, -0.032, 0.06, -0.12, -1);
    K.st('bolt', 0.034, -0.0295, 0.012, 0.0, -1, { col: 0xffd23f });
    K.st('heart', 0.026, -0.0175, -0.11, 0.0, -1, { col: 0xff6fb5, p: mag });
    K.st('chip', 0.018, -0.0312, 0.088, -0.2, -1, { col: 0xcfc6ff, seed: 2 });
    gkRingDot(K, 0.155, -0.05, 0.1095);
    r.sightY = 0.155; r.sightZ = -0.05;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.004], [0, -0.12, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.006, -0.05, -0.215], [1, 0.25, -0.1], [0.3, 1, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.019, -0.12, 0.0], [0.15, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'charge', null, -1, [-0.012, 0.086, -0.04], [0.4, 0.2, 1], [0.6, -0.3, 0], 'pinch');
    r.muzzle.position.set(0, 0.055, -0.47); r.eject.position.set(0.034, 0.066, -0.08);
  },
  // ---------- BRAWLER 12: cherry red receiver, fat barrel + tube, chunky wood pump, side-saddle shells
  shotgun(r, K) {
    const tp = K.tp;
    K.pr([[-0.22, 0.1], [0.05, 0.1], [0.07, 0.07], [0.07, 0.0], [0.03, -0.014], [-0.22, -0.014]], 0.064, 0, 'a', { b: 0.008 }); // receiver
    K.box(0.004, 0.03, 0.1, 0.033, 0.06, -0.08, 'k', { noOl: true });
    K.cy(0.024, 0.6, 0, 0.074, -0.52, 'm', { seg: 12 });                                   // barrel
    K.cy(0.029, 0.045, 0, 0.074, -0.8, 'b', { seg: 12 });                                   // muzzle ring
    K.cy(0.014, 0.003, 0, 0.074, -0.821, 'k', { seg: 10, noOl: true });
    K.cy(0.019, 0.52, 0, 0.026, -0.48, 'b', { seg: 12 });                                  // mag tube
    K.cy(0.021, 0.02, 0, 0.026, -0.74, 'm', { seg: 12 });
    // heat shield with holes (dark slots)
    K.prz([[-0.026, 0.074], [-0.022, 0.092], [0, 0.1], [0.022, 0.092], [0.026, 0.074], [0.02, 0.074], [0.016, 0.088], [0, 0.094], [-0.016, 0.088], [-0.02, 0.074]], 0.3, -0.42, 'b', { b: 0.002 });
    if (!tp) for (let i = 0; i < 5; i++) K.cb(0.026, 0.004, 0.026, 0, 0.098, -0.31 - i * 0.055, 'k', { c: 0.002, noOl: true });
    K.sph(0.0055, 0, 0.1, -0.79, 'br', { seg: 8 });                                         // bead
    K.cb(0.014, 0.014, 0.01, 0, 0.098, -0.79, 'b', { c: 0.002 });
    // ghost ring rear sight
    K.tor(0.007, 0.0022, 0, 0.115, 0.02, 'p', { seg: 12 }); K.box(0.004, 0.012, 0.006, 0, 0.104, 0.02, 'p');
    gkGrip(K, 'wD', { rake: 0.28, panel: 0x6d3c1a });
    gkGuard(K, -0.02, -0.09, -0.012, 'b');
    // stock: warm wood, pistol-grip style with thick recoil pad
    K.pr([[0.06, 0.085], [0.32, 0.07], [0.33, 0.055], [0.33, -0.07], [0.31, -0.08], [0.2, -0.04], [0.09, -0.01], [0.06, 0.0]], 0.05, 0, 'w', { b: 0.007 });
    K.cb(0.056, 0.17, 0.03, 0, -0.004, 0.345, 'rb', { c: 0.008 });
    K.cb(0.052, 0.018, 0.08, 0, 0.07, 0.17, 'x', { c: 0.005, e: 0.2 });
    // side saddle with shells (left side)
    K.cb(0.008, 0.05, 0.1, -0.035, 0.045, -0.12, 'b', { c: 0.002 });
    for (let i = 0; i < 4; i++) { K.cy(0.009, 0.034, -0.044, 0.045, -0.155 + i * 0.024, 'red', { seg: 8, rx: Math.PI / 2 }); K.cy(0.0095, 0.012, -0.044, 0.022, -0.155 + i * 0.024, 'br', { seg: 8, rx: Math.PI / 2 }); }
    const pump = K.grp('pump', 0, 0.026, -0.43); r.pump = pump;
    K.at(pump);
    K.cb(0.068, 0.06, 0.2, 0, 0, 0, 'w', { c: 0.014 });
    if (!tp) for (let i = 0; i < 5; i++) K.cb(0.072, 0.008, 0.012, 0, -0.012, -0.075 + i * 0.037, 'wD', { c: 0.003, e: 0 });
    K.cb(0.07, 0.062, 0.018, 0, 0, 0.1, 'x', { c: 0.012 });
    K.at();
    K.tag(0, 0.12, -0.0322, 0.075, -0.06, -1);
    K.st('star', 0.028, -0.0252, 0.03, 0.2, -1, { col: 0xffd23f });
    K.st('chip', 0.02, -0.0322, 0.02, -0.17, -1, { col: 0x8d96a5, seed: 6 });
    r.sightY = 0.1055; r.sightZ = -0.79;
    gkSock(r, 'rh', null, 1, [0.023, -0.045, 0.01], [0, -0.28, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', pump, -1, [-0.01, -0.035, 0.0], [1, 0.3, -0.1], [0.3, 1, 0], 'fore');
    gkSock(r, 'load', null, -1, [-0.01, -0.02, -0.06], [0.2, 0.9, -0.3], [0.2, 0.3, -1], 'shell');
    r.muzzle.position.set(0, 0.074, -0.83); r.eject.position.set(0.036, 0.06, -0.08);
  },
  // ---------- LONGBOW .50: olive drab, huge scope, fluted fat barrel, double-chamber brake, thumbhole stock, bipod
  sniper(r, K) {
    const tp = K.tp;
    K.cb(0.062, 0.072, 0.4, 0, 0.05, -0.1, 'a', { c: 0.012 });                              // receiver
    K.pr([[-0.3, 0.016], [0.1, 0.016], [0.1, -0.01], [-0.06, -0.016], [-0.06, -0.05], [-0.16, -0.05], [-0.16, -0.016], [-0.3, -0.016]], 0.058, 0, 'b', { b: 0.005 });
    K.cb(0.07, 0.07, 0.34, 0, 0.04, -0.44, 'a', { c: 0.022 });                              // forend
    K.cb(0.075, 0.075, 0.02, 0, 0.04, -0.29, 'x', { c: 0.022 });
    if (!tp) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.cb(0.004, 0.012, 0.05, s * 0.0355, 0.04, -0.34 - i * 0.065, 'k', { c: 0.0015, noOl: true });
    K.cy(0.022, 0.42, 0, 0.05, -0.82, 'm', { seg: 8 });                                     // fluted (8-sided) barrel
    K.cb(0.05, 0.044, 0.11, 0, 0.05, -1.06, 'b', { c: 0.01 });                              // double brake
    if (!tp) for (const s of [-1, 1]) for (const z of [-1.03, -1.075]) K.box(0.003, 0.03, 0.024, s * 0.0255, 0.05, z, 'k', { noOl: true });
    K.cy(0.012, 0.003, 0, 0.05, -1.116, 'k', { seg: 10, noOl: true });
    // folded bipod
    K.cb(0.03, 0.02, 0.03, 0, 0.0, -0.6, 'p', { c: 0.004 });
    for (const s of [-1, 1]) K.cy(0.006, 0.26, s * 0.012, -0.004, -0.74, 'p', { seg: 6 });
    gkGrip(K, 'b', { rake: 0.3 });
    gkGuard(K, -0.02, -0.09, -0.016, 'b');
    // thumbhole stock
    K.pr([[0.1, 0.07], [0.36, 0.08], [0.38, 0.065], [0.38, -0.09], [0.355, -0.1], [0.24, -0.08], [0.13, -0.1], [0.1, -0.03]], 0.052, 0, 'a',
      { b: 0.007, holes: [[[0.14, 0.03], [0.2, 0.035], [0.215, -0.05], [0.16, -0.065], [0.135, -0.02]]] });
    K.cb(0.058, 0.18, 0.024, 0, -0.008, 0.39, 'rb', { c: 0.007 });
    K.cb(0.046, 0.03, 0.12, 0, 0.09, 0.27, 'x', { c: 0.006, e: 0.2 });
    K.cb(0.03, 0.06, 0.03, 0, -0.1, 0.33, 'b', { c: 0.006 });                                // monopod
    const mag = K.grp('mag', 0, -0.016, -0.11); r.mag = mag;
    gkMag(K, mag, 0.1, 0.09, 0, 0.05, 'b', 'x', { ribs: 1 });
    // giant scope
    gkScope(K, 0.142, -0.33, 0.08, 0.028, 0.048, 'b', { base: 0.086 });
    const bolt = K.grp('bolt', 0.036, 0.066, 0.06); r.bolt = bolt;
    K.at(bolt); K.cy(0.006, 0.06, 0.026, 0, 0, 'mL', { seg: 8, ry: Math.PI / 2 }); K.sph(0.016, 0.058, -0.006, 0, 'x', { seg: 10 }); K.at();
    K.tag(4, 0.13, -0.0312, 0.05, -0.12, -1);
    K.st('bolt', 0.04, -0.0262, -0.0, 0.27, -1, { col: 0xffd23f });
    K.st('chip', 0.024, -0.0312, 0.072, -0.22, -1, { col: 0xd6ddc0, seed: 3 });
    K.st('chip', 0.02, -0.0352, 0.03, -0.5, -1, { col: 0xd6ddc0, seed: 8 });
    r.sightY = 0.142; r.sightZ = 0.08;
    gkSock(r, 'rh', null, 1, [0.021, -0.048, 0.01], [0, -0.3, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.012, 0.0, -0.42], [1, 0.25, -0.1], [0.3, 1, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.026, -0.06, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'bolt', bolt, 1, [0.058, 0.012, 0.0], [-0.3, -1, -0.2], [0, 0, -1], 'pinch');
    r.muzzle.position.set(0, 0.05, -1.12); r.eject.position.set(0.036, 0.075, -0.02);
  },
  // ---------- P9 HORNET: orange frame, black serrated slide, 3-dot sights
  pistol(r, K) {
    const tp = K.tp;
    const slide = K.grp('slide', 0, 0, 0); r.slide = slide;
    K.at(slide);
    K.cb(0.04, 0.042, 0.205, 0, 0.066, -0.07, 'b', { c: 0.008 });
    if (!tp) for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) K.box(0.002, 0.03, 0.005, s * 0.0205, 0.066, 0.004 + i * 0.008, 'k', { noOl: true }); for (let i = 0; i < 3; i++) K.box(0.002, 0.026, 0.004, s * 0.0205, 0.068, -0.148 + i * 0.008, 'k', { noOl: true }); }
    K.box(0.004, 0.014, 0.04, 0.0205, 0.072, -0.06, 'k', { noOl: true });
    K.cb(0.042, 0.012, 0.05, 0, 0.083, -0.125, 'x', { c: 0.004, e: 0.2 });
    K.cb(0.008, 0.012, 0.008, 0, 0.093, -0.162, 'b', { c: 0.002 });
    K.cb(0.026, 0.012, 0.01, 0, 0.093, 0.02, 'b', { c: 0.002 });
    K.box(0.004, 0.004, 0.002, 0, 0.096, -0.1665, 0xffffff, { glow: true });
    K.box(0.004, 0.004, 0.002, -0.0085, 0.095, 0.0145, 0x7bff8a, { glow: true });
    K.box(0.004, 0.004, 0.002, 0.0085, 0.095, 0.0145, 0x7bff8a, { glow: true });
    K.cy(0.008, 0.003, 0, 0.068, -0.174, 'k', { seg: 10, noOl: true });
    K.at();
    K.pr([[-0.17, 0.046], [0.03, 0.046], [0.038, 0.03], [0.03, 0.01], [-0.02, 0.008], [-0.03, 0.0], [-0.17, 0.02]], 0.038, 0, 'a', { b: 0.005 }); // frame
    gkGrip(K, 'a', { rake: 0.2, w: 0.036, panel: 0xd9711e, s: 0.95, z: 0.004 });
    gkGuard(K, -0.02, -0.075, 0.006, 'a', 0x2a2d35);
    K.cb(0.03, 0.012, 0.06, 0, 0.012, -0.135, 'a', { c: 0.004 });
    const mag = K.grp('mag', 0, -0.096, 0.012); r.mag = mag;
    K.at(mag); K.cb(0.034, 0.016, 0.052, 0, -0.012, 0.0, 'x', { c: 0.004 }); K.cb(0.028, 0.06, 0.04, 0, 0.022, -0.002, 'p', { c: 0.003 }); K.at();
    K.st('star', 0.024, -0.0215, 0.066, -0.06, -1, { col: 0xffd23f });
    K.st('chip', 0.012, -0.0192, 0.03, -0.12, -1, { col: 0xffe0b8, seed: 1 });
    r.sightY = 0.097; r.sightZ = 0.02;
    gkSock(r, 'rh', null, 1, [0.02, -0.045, 0.012], [0, -0.2, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.03, -0.06, 0.0], [0.6, -0.5, -0.6], [1, 0.2, 0], 'cup');
    gkSock(r, 'mag', mag, -1, [-0.02, -0.02, 0.0], [0.4, 0, -1], [1, 0.3, 0], 'mag');
    gkSock(r, 'rack', slide, -1, [-0.022, 0.07, 0.02], [0.1, 0.2, 1], [1, 0, 0], 'pinch');
    r.muzzle.position.set(0, 0.068, -0.18); r.eject.position.set(0.026, 0.08, -0.05);
  },
};
