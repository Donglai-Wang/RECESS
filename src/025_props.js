// ============================================================
//  RECESS — props.js : small map props (decor + Prop Hunt disguises)
// ============================================================
const dk = (c, k = 0.75) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return (Math.round(r * k) << 16) | (Math.round(g * k) << 8) | Math.round(b * k); };
const METAL = 0x8a929c, BLACK = 0x2b2d33;
// part: [shape, dims, pos, color, rotX?]  shapes: b=box[w,h,d] c=cylinder[rTop,rBot,h,seg] s=sphere[r] i=icosa[r] t=torus[r,tube]
const PROPS = [
  { id: 'crate', name: 'CRATE', dim: [1, 1, 1], hp: 130, vars: [0xc8955a, 0xa7773f], parts: v => [['b', [1, 1, 1], [0, 0.5, 0], v], ['b', [1.02, 0.1, 1.02], [0, 0.05, 0], dk(v)], ['b', [1.02, 0.1, 1.02], [0, 0.95, 0], dk(v)], ['b', [0.1, 0.82, 1.02], [-0.46, 0.5, 0], dk(v)], ['b', [0.1, 0.82, 1.02], [0.46, 0.5, 0], dk(v)]] },
  { id: 'scrate', name: 'SMALL CRATE', dim: [0.6, 0.6, 0.6], hp: 85, vars: [0xc8955a, 0xd9b27a], parts: v => [['b', [0.6, 0.6, 0.6], [0, 0.3, 0], v], ['b', [0.62, 0.07, 0.62], [0, 0.035, 0], dk(v)], ['b', [0.62, 0.07, 0.62], [0, 0.565, 0], dk(v)]] },
  { id: 'trash', name: 'TRASH CAN', dim: [0.62, 0.95, 0.62], hp: 90, vars: [0x3f8f4a, 0x7b858f, 0x3a6fd8], parts: v => [['c', [0.28, 0.24, 0.85, 12], [0, 0.425, 0], v], ['c', [0.31, 0.31, 0.08, 12], [0, 0.88, 0], dk(v, 0.8)], ['b', [0.16, 0.05, 0.05], [0, 0.94, 0], BLACK], ['c', [0.285, 0.285, 0.05, 12], [0, 0.55, 0], dk(v, 0.85)]] },
  { id: 'cone', name: 'TRAFFIC CONE', dim: [0.46, 0.75, 0.46], hp: 45, vars: [0xff7a1a], parts: v => [['b', [0.46, 0.05, 0.46], [0, 0.025, 0], dk(v, 0.8)], ['c', [0.035, 0.18, 0.7, 10], [0, 0.4, 0], v], ['c', [0.115, 0.135, 0.09, 10], [0, 0.42, 0], 0xf4f1ea]] },
  { id: 'barrel', name: 'BARREL', dim: [0.72, 1.0, 0.72], hp: 115, vars: [0x3a6fd8, 0xd9534f, 0xf0a04b], parts: v => [['c', [0.35, 0.35, 1.0, 14], [0, 0.5, 0], v], ['c', [0.362, 0.362, 0.05, 14], [0, 0.25, 0], dk(v)], ['c', [0.362, 0.362, 0.05, 14], [0, 0.75, 0], dk(v)], ['c', [0.3, 0.3, 0.02, 14], [0, 1.0, 0], dk(v, 0.6)]] },
  { id: 'chair', name: 'SCHOOL CHAIR', dim: [0.5, 0.95, 0.5], hp: 70, vars: [0x3a86ff, 0xe04848, 0x5cb85c], parts: v => [['b', [0.46, 0.06, 0.44], [0, 0.45, 0], v], ['b', [0.46, 0.38, 0.05], [0, 0.72, 0.2], v], ['b', [0.04, 0.45, 0.04], [-0.19, 0.225, -0.18], METAL], ['b', [0.04, 0.45, 0.04], [0.19, 0.225, -0.18], METAL], ['b', [0.04, 0.92, 0.04], [-0.19, 0.46, 0.2], METAL], ['b', [0.04, 0.92, 0.04], [0.19, 0.46, 0.2], METAL]] },
  { id: 'desk', name: 'SCHOOL DESK', dim: [1.0, 0.8, 0.6], hp: 100, vars: [0xd09a5b], parts: v => [['b', [1.0, 0.06, 0.6], [0, 0.76, 0], v], ['b', [0.9, 0.04, 0.5], [0, 0.45, 0], METAL], ['b', [0.05, 0.73, 0.05], [-0.45, 0.365, -0.25], METAL], ['b', [0.05, 0.73, 0.05], [0.45, 0.365, -0.25], METAL], ['b', [0.05, 0.73, 0.05], [-0.45, 0.365, 0.25], METAL], ['b', [0.05, 0.73, 0.05], [0.45, 0.365, 0.25], METAL]] },
  { id: 'plant', name: 'POTTED PLANT', dim: [0.62, 1.1, 0.62], hp: 70, vars: [0x5aa846, 0x4f9a3f], parts: v => [['c', [0.22, 0.17, 0.42, 10], [0, 0.21, 0], 0xc0653a], ['c', [0.235, 0.235, 0.06, 10], [0, 0.42, 0], 0xa8552f], ['i', [0.36], [0, 0.78, 0], v], ['i', [0.22], [0.15, 0.98, 0.05], dk(v, 1.1)]] },
  { id: 'tires', name: 'TIRE STACK', dim: [0.86, 0.6, 0.86], hp: 100, vars: [BLACK], parts: v => [['c', [0.42, 0.42, 0.28, 14], [0, 0.14, 0], v], ['c', [0.42, 0.42, 0.28, 14], [0, 0.44, 0.03], v], ['c', [0.2, 0.2, 0.3, 10], [0, 0.45, 0.03], 0x555a62], ['c', [0.2, 0.2, 0.3, 10], [0, 0.15, 0], 0x555a62]] },
  { id: 'vending', name: 'VENDING MACHINE', dim: [0.95, 1.95, 0.8], hp: 220, vars: [0xd9343f, 0x2f6fd0], parts: v => [['b', [0.95, 1.95, 0.8], [0, 0.975, 0], v], ['b', [0.6, 1.25, 0.03], [-0.12, 1.2, -0.41], 0x9fd8ff], ['b', [0.2, 1.25, 0.03], [0.33, 1.2, -0.41], 0x2b2d33], ['b', [0.95, 0.18, 0.82], [0, 1.86, 0], 0xf4f1ea], ['b', [0.6, 0.18, 0.04], [-0.12, 0.35, -0.41], 0x1d1f24], ['b', [0.08, 0.08, 0.04], [0.33, 1.4, -0.43], 0xffd23f]] },
  { id: 'ball', name: 'BASKETBALL', dim: [0.26, 0.26, 0.26], hp: 25, vars: [0xe8742a], parts: v => [['s', [0.13], [0, 0.13, 0], v], ['t', [0.131, 0.006], [0, 0.13, 0], BLACK]] },
  { id: 'hydrant', name: 'FIRE HYDRANT', dim: [0.42, 0.78, 0.42], hp: 75, vars: [0xd8342c, 0xffc21a], parts: v => [['c', [0.17, 0.17, 0.1, 10], [0, 0.05, 0], dk(v)], ['c', [0.12, 0.12, 0.5, 10], [0, 0.35, 0], v], ['c', [0.08, 0.15, 0.14, 10], [0, 0.67, 0], dk(v, 0.85)], ['c', [0.03, 0.03, 0.06, 6], [0, 0.76, 0], METAL], ['b', [0.38, 0.08, 0.08], [0, 0.45, 0], dk(v)]] },
  { id: 'recycle', name: 'RECYCLING BIN', dim: [0.62, 0.95, 0.62], hp: 90, vars: [0x2f6fd0], parts: v => [['b', [0.6, 0.88, 0.6], [0, 0.44, 0], v], ['b', [0.64, 0.07, 0.64], [0, 0.915, 0], dk(v)], ['b', [0.22, 0.22, 0.01], [0, 0.55, -0.305], 0xf4f1ea]] },
  { id: 'locker', name: 'LOCKER', dim: [0.5, 1.85, 0.5], hp: 150, vars: [0x3b9eb5, 0xd9534f, 0xf0a04b], parts: v => [['b', [0.5, 1.85, 0.5], [0, 0.925, 0], v], ['b', [0.32, 0.02, 0.01], [0, 1.6, -0.255], dk(v, 0.55)], ['b', [0.32, 0.02, 0.01], [0, 1.54, -0.255], dk(v, 0.55)], ['b', [0.32, 0.02, 0.01], [0, 1.48, -0.255], dk(v, 0.55)], ['b', [0.04, 0.12, 0.03], [0.16, 1.0, -0.26], METAL]] },
  { id: 'books', name: 'BOOK STACK', dim: [0.4, 0.3, 0.3], hp: 30, vars: [0xe04848], parts: v => [['b', [0.38, 0.09, 0.28], [0, 0.045, 0], v], ['b', [0.34, 0.09, 0.26], [0.02, 0.135, 0.01], 0x3a86ff], ['b', [0.36, 0.09, 0.27], [-0.01, 0.225, -0.01], 0xffd23f]] },
  { id: 'extinguisher', name: 'FIRE EXTINGUISHER', dim: [0.26, 0.62, 0.26], hp: 40, vars: [0xd8342c], parts: v => [['c', [0.1, 0.1, 0.5, 10], [0, 0.25, 0], v], ['c', [0.06, 0.1, 0.06, 10], [0, 0.53, 0], v], ['b', [0.04, 0.08, 0.04], [0, 0.6, 0], BLACK], ['b', [0.12, 0.03, 0.03], [0.06, 0.6, 0], BLACK]] },
  { id: 'bench', name: 'BENCH', dim: [1.6, 0.5, 0.48], hp: 120, vars: [0xd09a5b], parts: v => [['b', [1.6, 0.07, 0.46], [0, 0.45, 0], v], ['b', [0.07, 0.42, 0.4], [-0.68, 0.21, 0], METAL], ['b', [0.07, 0.42, 0.4], [0.68, 0.21, 0], METAL]] },
  { id: 'trophy', name: 'TROPHY', dim: [0.3, 0.52, 0.3], hp: 35, vars: [0xe6b53a], parts: v => [['b', [0.26, 0.1, 0.26], [0, 0.05, 0], 0x3a2a1c], ['c', [0.03, 0.05, 0.16, 8], [0, 0.18, 0], v], ['c', [0.13, 0.06, 0.18, 10], [0, 0.35, 0], v], ['b', [0.36, 0.03, 0.03], [0, 0.38, 0], v]] },
];
const PROP_IDX = Object.fromEntries(PROPS.map((p, i) => [p.id, i]));
const PROP_MAT = () => _matCache.__prop || (_matCache.__prop = toonMat(0xffffff, { vertexColors: true }));

function propGeoInto(gb, type, v, m4base, hb) {
  const P = PROPS[type], col = P.vars[v % P.vars.length];
  const m4 = new THREE.Matrix4(), loc = new THREE.Matrix4();
  for (const [sh, d, pos, c, rx] of P.parts(col)) {
    let geo;
    if (sh === 'b') geo = new THREE.BoxGeometry(d[0], d[1], d[2]);
    else if (sh === 'c') geo = new THREE.CylinderGeometry(d[0], d[1], d[2], d[3] || 10);
    else if (sh === 's') geo = new THREE.SphereGeometry(d[0], 12, 8);
    else if (sh === 'i') geo = new THREE.IcosahedronGeometry(d[0], 0);
    else if (sh === 't') { geo = new THREE.TorusGeometry(d[0], d[1], 4, 16); geo.rotateX(Math.PI / 2); }
    loc.makeTranslation(pos[0], pos[1], pos[2]);
    if (rx) loc.multiply(new THREE.Matrix4().makeRotationX(rx));
    m4.multiplyMatrices(m4base, loc);
    mergeInto(gb, geo, m4, c, 1, hb && !(sh === 'b' && Math.min(d[0], d[1], d[2]) < 0.035) ? hb : null);
  }
}
// a standalone mesh for a disguised hider (origin at the bottom centre)
function makePropMesh(type, v) {
  const gb = new GeoBuilder(), hb = new GeoBuilder();
  propGeoInto(gb, type, v, new THREE.Matrix4(), hb);
  const m = new THREE.Mesh(gb.geometry(), PROP_MAT());
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  const hm = hullMesh(hb); if (hm) { hm.matrixAutoUpdate = true; g.add(hm); }
  return g;
}
function propFootprint(type, yaw) {
  const d = PROPS[type].dim, s = Math.abs(Math.sin(yaw)) > 0.7;
  return s ? [d[2], d[1], d[0]] : [d[0], d[1], d[2]];
}
// ray vs a disguised hider (box hitbox rotated by yaw)
function rayProp(st, type, ox, oy, oz, dx, dy, dz, maxT) {
  const d = PROPS[type].dim, yaw = st.pyaw ?? st.yaw;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const px = ox - st.x, py = oy - st.y, pz = oz - st.z;
  const lox = px * cs - pz * sn, loz = px * sn + pz * cs, ldx = dx * cs - dz * sn, ldz = dx * sn + dz * cs;
  const lo = [-d[0] / 2 - 0.04, -0.02, -d[2] / 2 - 0.04], hi = [d[0] / 2 + 0.04, d[1] + 0.04, d[2] / 2 + 0.04];
  const o = [lox, py, loz], v = [ldx, dy, ldz];
  let t0 = 0, t1 = maxT;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(v[a]) < 1e-12) { if (o[a] < lo[a] || o[a] > hi[a]) return null; continue; }
    let ta = (lo[a] - o[a]) / v[a], tb = (hi[a] - o[a]) / v[a]; if (ta > tb) { const q = ta; ta = tb; tb = q; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return null;
  }
  return t0 >= 0 && t0 < maxT ? { t: t0, part: 'torso' } : null;
}

// ------------------------------------------------------------
//  placements: [type, x, y, z, yaw, variant]
// ------------------------------------------------------------
const H = Math.PI / 2, F2Y = 4.2, BALY = 3.6;
const PROP_PLACES = [
  // school ground floor corridor
  ['vending', -26.4, 0, -30.2, -H, 0], ['vending', 26.4, 0, -30.2, H, 1], ['trash', -12, 0, -29.3, 0, 1], ['trash', 12, 0, -29.3, 0, 1], ['recycle', -2.3, 0, -29.3, 0, 0],
  ['plant', -7.5, 0, -29.2, 0, 0], ['plant', 7.5, 0, -29.2, 0, 1], ['extinguisher', -24, 0, -33.9, 0, 0], ['extinguisher', 24, 0, -33.9, 0, 0],
  // classrooms
  ['chair', -17, 0, -37.0, 0, 0], ['chair', -14, 0, -37.0, 0, 1], ['chair', -17, 0, -39.0, 0, 2], ['desk', -13, 0, -40.4, 0, 0], ['chair', -13, 0, -39.6, 0, 0], ['desk', -15.5, 0, -35.8, 0, 0],
  ['books', -17, 0.8, -38, 0.3, 0], ['plant', -26.5, 0, -35.2, 0, 1], ['trash', -11, 0, -41, 0, 0],
  ['chair', -4, 0, -37.4, 0, 1], ['chair', 4, 0, -37.4, 0, 2], ['books', 0, 0.8, -40.5, -0.2, 0], ['trophy', 4, 0.8, -38.5, 0.4, 0], ['plant', -8.5, 0, -35.5, 0, 0], ['scrate', 8.6, 0, -35.4, 0.2, 0],
  ['chair', 14, 0, -37.0, 0, 2], ['chair', 17, 0, -37.0, 0, 0], ['chair', 17, 0, -39.0, 0, 1], ['desk', 13, 0, -40.4, 0, 0], ['chair', 13, 0, -39.6, 0, 1], ['desk', 15.5, 0, -35.8, 0, 0],
  ['books', 17, 0.8, -40, -0.4, 0], ['plant', 26.5, 0, -35.2, 0, 0], ['trash', 11, 0, -41, 0, 2],
  // school 2F
  ['chair', -15, F2Y, -30.55, 0, 0], ['chair', 6, F2Y, -31.0, 0, 1], ['chair', -6, F2Y, -31.0, 0, 2], ['chair', 15, F2Y, -30.55, 0, 0],
  ['plant', -9, F2Y, -29.3, 0, 0], ['plant', 9, F2Y, -29.3, 0, 1], ['vending', 0, F2Y, -41.0, Math.PI, 1], ['locker', -4, F2Y, -41.15, Math.PI, 0], ['locker', -3.45, F2Y, -41.15, Math.PI, 1],
  ['locker', 4, F2Y, -41.15, Math.PI, 2], ['trash', -25, F2Y, -30, 0, 1], ['recycle', 25, F2Y, -30, 0, 0], ['books', 6, F2Y + 0.85, -32, 0.5, 0], ['scrate', -12, F2Y, -36, 0.3, 1], ['books', -15, F2Y + 0.85, -38, -0.3, 0],
  // back alley
  ['trash', -20, 0, -43.5, 0, 0], ['trash', 18, 0, -43.6, 0, 1], ['recycle', -4, 0, -43.6, 0, 0], ['tires', 25, 0, -43.5, 0, 0], ['cone', 3, 0, -43.5, 0, 0], ['barrel', -32.2, 0, -43.6, 0, 1], ['barrel', -31.3, 0, -43.6, 0, 2], ['tires', -48.5, 0, -43.5, 0, 0],
  // courtyard
  ['trash', -10.5, 0, -19, 0, 0], ['trash', 10.5, 0, -19, 0, 0], ['trash', -10.5, 0, 3, 0, 1], ['trash', 10.5, 0, 3, 0, 1], ['recycle', -18.5, 0, 5.5, 0, 0],
  ['plant', -5, 0, -22, 0, 0], ['plant', 5, 0, -22, 0, 1], ['plant', -20, 0, -22, 0, 1], ['plant', 20, 0, -22, 0, 0], ['cone', -3.6, 0, 4.0, 0, 0], ['cone', 3.6, 0, 4.0, 0, 0],
  ['vending', -22.8, 0, -10, -H, 1], ['extinguisher', 22.8, 0, -4.5, 0, 0], ['bench', -10, 0, -8, H, 0], ['bench', 10, 0, -8, H, 0], ['books', 7, 0.5, 2, 0.6, 0], ['books', -7, 0.5, -18, -0.5, 0],
  ['ball', 2, 0, -14, 0, 0], ['ball', -15, 0, -12, 0, 0], ['scrate', -8.4, 1.3, 8.2, 0.2, 1], ['chair', -5, 1.3, 9.5, 0, 0], ['chair', -3.5, 1.3, 9.5, 0, 1], ['chair', 3.5, 1.3, 9.5, 0, 2], ['chair', 5, 1.3, 9.5, 0, 0],
  // parking lot
  ['cone', -38, 0, -6, 0, 0], ['cone', -38, 0, -7.5, 0, 0], ['cone', -38, 0, -9, 0, 0], ['cone', -36, 0, 30, 0, 0], ['cone', -36, 0, 32, 0, 0], ['cone', -31, 0, -26, 0, 0], ['cone', -47, 0, -26, 0, 0],
  ['barrel', -48.4, 0, -21, 0, 0], ['barrel', -48.4, 0, -20.1, 0, 2], ['tires', -48.5, 0, 18, 0, 0], ['tires', -48.5, 0, 23, 0, 0], ['tires', -26, 0, -24, 0, 0],
  ['hydrant', -25.2, 0, -14, 0, 0], ['hydrant', -25.2, 0, 26, 0, 1], ['trash', -34, 0, 43.6, 0, 1], ['recycle', -44.5, 0, 43.6, 0, 0], ['extinguisher', -31.5, 0, 39.2, 0, 0], ['chair', -30.2, 0, 37.5, -H, 1],
  ['scrate', -48.6, 0, 5, 0.1, 0], ['scrate', -48.6, 0, 5.8, -0.2, 1], ['trash', -29.5, 0, -30, 0, 0],
  // container yard
  ['barrel', 29.6, 0, -25.2, 0, 1], ['barrel', 30.5, 0, -25.4, 0, 0], ['barrel', 29.9, 0, -24.4, 0, 2], ['tires', 43.5, 0, 8, 0, 0], ['tires', 48.8, 0, -23, 0, 0],
  ['scrate', 37, 0, 2, 0.2, 0], ['extinguisher', 41.5, 0, 33.6, 0, 0], ['cone', 34, 0, 12, 0, 0], ['cone', 35, 0, 13, 0, 0], ['hydrant', 28.2, 0, -5, 0, 0], ['trash', 28.2, 0, 15, 0, 0], ['barrel', 44, 0, 27.5, 0, 1],
  // gym
  ['ball', -4, 0, 28, 0, 0], ['ball', 3, 0, 31.5, 0, 0], ['ball', 8, 0, 27, 0, 0], ['ball', -9, 0, 33, 0, 0], ['ball', 14, 0, 32, 0, 0], ['ball', -15, 0, 24, 0, 0],
  ['cone', -10, 0, 27, 0, 0], ['cone', -8.5, 0, 27, 0, 0], ['chair', -16, 0, 36.8, 0, 0], ['chair', 16, 0, 36.8, 0, 2], ['vending', -7.5, 0, 19.1, Math.PI, 0], ['vending', 7.5, 0, 19.1, Math.PI, 1],
  ['trash', 2.5, 0, 19.0, 0, 1], ['recycle', -2.5, 0, 19.0, 0, 0], ['plant', -10, BALY, 19.2, 0, 0], ['plant', 10, BALY, 19.2, 0, 1], ['chair', -5, BALY, 19.4, Math.PI, 1], ['chair', 5, BALY, 19.4, Math.PI, 0],
  ['scrate', 14, BALY, 19.3, 0.3, 1], ['locker', 19.15, 0, 34, H, 0], ['locker', 19.15, 0, 34.55, H, 1], ['trophy', 0, 1.5, 40.8, 0, 0], ['books', -13, 1.0, 39.3, 0.2, 0],
  // gym surroundings
  ['trash', -16, 0, 16.5, 0, 2], ['trash', 16, 0, 16.5, 0, 2], ['bench', -6, 0, 15, 0, 0], ['plant', 6, 0, 15.2, 0, 0], ['tires', -10, 0, 43.6, 0, 0], ['trash', 10, 0, 43.6, 0, 0], ['recycle', 4, 0, 43.6, 0, 0],
  ['cone', -22, 0, 30, 0, 0], ['cone', -22.6, 0, 30.8, 0, 0],
];

// Free-For-All keeps only the big wall-side props; Prop Hunt gets the full clutter
const FFA_KEEP = new Set(['vending', 'locker', 'barrel', 'hydrant', 'recycle', 'tires']);
function addMapProps(set = 'ffa') {
  World.propInst = []; World.propMode = set;
  for (const [id, x, y, z, yaw, v, tag] of World.propPlaces) {
    const type = PROP_IDX[id]; if (type === undefined) continue;
    if (set !== 'ph' && World.mapId === 'school' && !FFA_KEEP.has(id)) continue;
    if (set !== 'ph' && tag === 'ph') continue;
    const P = PROPS[type];
    World.propInst.push({ type, v, x, y, z, yaw });
    const [w, h, d] = propFootprint(type, yaw);
    // solid if big enough to stand on / block (small props are decorative)
    if (Math.min(w, d) >= 0.35 && h >= 0.45) World.solids.push({ x0: x - w / 2, y0: y, z0: z - d / 2, x1: x + w / 2, y1: y + h, z1: z + d / 2, mat: id === 'vending' || id === 'locker' || id === 'barrel' || id === 'recycle' || id === 'trash' ? MAT.metal : id === 'crate' || id === 'scrate' || id === 'desk' || id === 'bench' ? MAT.wood : MAT.concrete });
  }
}
function buildPropMeshes() {
  const gb = new GeoBuilder(), hb = new GeoBuilder();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const p of World.propInst) {
    p.vy = p.yaw + (Math.abs(p.yaw % H) < 0.01 && PROPS[p.type].id !== 'vending' && PROPS[p.type].id !== 'locker' ? rand(-0.06, 0.06) : 0);
    m4.compose(new V3(p.x, p.y, p.z), q.setFromAxisAngle(new V3(0, 1, 0), p.vy), new V3(1, 1, 1));
    propGeoInto(gb, p.type, p.v, m4, hb);
  }
  const mesh = new THREE.Mesh(gb.geometry(), PROP_MAT());
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  R.mapGroup.add(mesh); R.propMesh = mesh;
  const hm = hullMesh(hb); if (hm) R.mapGroup.add(hm);
}
// swap the prop layout for a game mode (rebuilds collision, nav and minimap)
function setPropSet(mode) { setWorld(World.mapId || 'school', mode); }
// switch map and/or prop layout; rebuilds collision, render, nav and minimap
function setWorld(mapId, mode) {
  const set = mode === 'ph' ? 'ph' : 'ffa';
  if (!MAPS[mapId]) mapId = 'school';
  if (World.mapId === mapId && World.propMode === set) return;
  buildMap(mapId, set);
  buildMapRender();
  Nav.built = false; Nav.byCell = null;
  hudInit();
  try { surfBuild(); } catch (e) { }
}
// nearest prop instance the player is looking at (for "copy this prop")
function propUnderAim(ox, oy, oz, dx, dy, dz, maxD = 5) {
  let best = null, bt = maxD;
  for (const p of World.propInst) {
    const [w, h, d] = propFootprint(p.type, p.yaw);
    const lo = [p.x - w / 2 - 0.1, p.y - 0.05, p.z - d / 2 - 0.1], hi = [p.x + w / 2 + 0.1, p.y + h + 0.1, p.z + d / 2 + 0.1];
    const o = [ox, oy, oz], v = [dx, dy, dz];
    let t0 = 0, t1 = bt, ok = true;
    for (let a = 0; a < 3 && ok; a++) {
      if (Math.abs(v[a]) < 1e-12) { if (o[a] < lo[a] || o[a] > hi[a]) ok = false; continue; }
      let ta = (lo[a] - o[a]) / v[a], tb = (hi[a] - o[a]) / v[a]; if (ta > tb) { const q = ta; ta = tb; tb = q; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) ok = false;
    }
    if (ok && t0 < bt) { bt = t0; best = p; }
  }
  return best;
}
