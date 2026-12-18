// ============================================================
//  RECESS — mapext.js : generic per-map extensions
//   * World.movers : kinematic moving boxes (carousels, Ferris cabins, bumper cars…)
//       A mover = a rigid set of local boxes + a per-frame transform (pivot px,py,pz + yaw).
//       Characters standing on one are carried; movers push characters and block rays.
//       Movers are NOT in World.solids → the static grid, nav grid and minimap ignore them.
//   * World.pads   : jump pads / trampolines (launch the local player)
//   * map hooks    : MAPS[id].tick / render / key / shot / melee / hostMsg / clientMsg
// ============================================================
function moverAdd(o) {
  // o: {px,py,pz,yaw, parts:[[x0,y0,z0,x1,y1,z1],…] (local, y relative to py), update(m,t), mat, push, carry, onPush(m,ent)}
  const m = Object.assign({ px: 0, py: 0, pz: 0, yaw: 0, push: true, carry: true, mat: MAT.metal, init: false }, o);
  m.parts = (o.parts || []).map(a => ({ x0: Math.min(a[0], a[3]), y0: Math.min(a[1], a[4]), z0: Math.min(a[2], a[5]), x1: Math.max(a[0], a[3]), y1: Math.max(a[1], a[4]), z1: Math.max(a[2], a[5]) }));
  let r = 0, ylo = 1e9, yhi = -1e9;
  for (const q of m.parts) { r = Math.max(r, Math.hypot(Math.max(Math.abs(q.x0), Math.abs(q.x1)), Math.max(Math.abs(q.z0), Math.abs(q.z1)))); ylo = Math.min(ylo, q.y0); yhi = Math.max(yhi, q.y1); }
  m.rad = r; m.ylo = ylo; m.yhi = yhi;
  m.ppx = m.px; m.ppy = m.py; m.ppz = m.pz; m.pyaw = m.yaw;
  (World.movers || (World.movers = [])).push(m);
  return m;
}
// advance every mover to time t (once per frame, before characters move)
function moverStepAll(t) {
  const L = World.movers; if (!L) return;
  for (const m of L) {
    m.ppx = m.px; m.ppy = m.py; m.ppz = m.pz; m.pyaw = m.yaw;
    if (m.update) m.update(m, t);
    if (!m.init) { m.init = true; m.ppx = m.px; m.ppy = m.py; m.ppz = m.pz; m.pyaw = m.yaw; }
  }
}
// carry a character that stood on a mover last frame; fire jump pads (local player only)
function moverCarry(e) {
  const M = e.onMv;
  if (M && e.ground && !e.mantle && (e.pos.x - M.ppx) ** 2 + (e.pos.z - M.ppz) ** 2 < (M.rad + 1.5) ** 2 && Math.abs(e.pos.y - M.ppy) < M.yhi - M.ylo + 2.5) {
    const dx = e.pos.x - M.ppx, dz = e.pos.z - M.ppz, c0 = Math.cos(M.pyaw), s0 = Math.sin(M.pyaw);
    const lx = dx * c0 - dz * s0, lz = dx * s0 + dz * c0, c1 = Math.cos(M.yaw), s1 = Math.sin(M.yaw);
    e.pos.x = M.px + lx * c1 + lz * s1; e.pos.z = M.pz - lx * s1 + lz * c1; e.pos.y += M.py - M.ppy;
    e.yaw += angDiff(M.pyaw, M.yaw);
  }
  const P = World.pads;
  if (P && P.length && e.ground && !e.mantle && typeof G !== 'undefined' && e === G.me) {
    const p = e.pos;
    for (const pd of P) {
      if (p.x < pd.x0 || p.x > pd.x1 || p.z < pd.z0 || p.z > pd.z1 || Math.abs(p.y - pd.y) > 0.3) continue;
      e.vel.set(pd.vx, pd.vy, pd.vz); e.ground = false; e.sliding = false; e.coyote = 0; e.jumpBuf = 0; e.onMv = null;
      if (pd.fn) pd.fn(pd, e);
      break;
    }
  }
}
// push a character out of mover boxes (after static collision)
const _mvP = { x: 0, z: 0 }, _mvV = { x: 0, z: 0 };
function moverPush(e, step) {
  const L = World.movers; if (!L || !L.length) return;
  const p = e.pos, v = e.vel, rad = MOVE.RAD, h = e.height;
  for (const M of L) {
    if (!M.push) continue;
    const dx = p.x - M.px, dz = p.z - M.pz, rr = M.rad + rad + 0.2;
    if (dx * dx + dz * dz > rr * rr) continue;
    if (p.y + step >= M.py + M.yhi || p.y + h <= M.py + M.ylo) continue;
    const c = Math.cos(M.yaw), s = Math.sin(M.yaw);
    _mvP.x = dx * c - dz * s; _mvP.z = dx * s + dz * c;
    _mvV.x = v.x * c - v.z * s; _mvV.z = v.x * s + v.z * c;
    let hit = false;
    for (const q of M.parts) {
      if (M.py + q.y1 <= p.y + step || M.py + q.y0 >= p.y + h) continue;
      if (pushCircleRect(_mvP, _mvV, rad, q.x0, q.z0, q.x1, q.z1)) hit = true;
    }
    if (hit) {
      p.x = M.px + _mvP.x * c + _mvP.z * s; p.z = M.pz - _mvP.x * s + _mvP.z * c;
      v.x = _mvV.x * c + _mvV.z * s; v.z = -_mvV.x * s + _mvV.z * c;
      if (M.onPush) M.onPush(M, e);
    }
  }
}
// highest mover top under a character (<= maxY); remembers the candidate mover in e.onMvC
function moverFloor(e, maxY) {
  e.onMvC = null;
  const L = World.movers; if (!L || !L.length) return -1e9;
  const p = e.pos, r = MOVE.RAD * 0.8;
  let best = -1e9;
  for (const M of L) {
    if (!M.carry) continue;
    const dx = p.x - M.px, dz = p.z - M.pz, rr = M.rad + r;
    if (dx * dx + dz * dz > rr * rr || M.py + M.ylo > maxY) continue;
    const c = Math.cos(M.yaw), s = Math.sin(M.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
    for (const q of M.parts) {
      const top = M.py + q.y1;
      if (top > maxY || top < best) continue;
      if (lx + r < q.x0 || lx - r > q.x1 || lz + r < q.z0 || lz - r > q.z1) continue;
      best = top; e.onMvC = M;
    }
  }
  return best;
}
// ray vs movers (slab test in each mover's local frame)
const _mvHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
function rayMovers(ox, oy, oz, dx, dy, dz, maxT) {
  const L = World.movers; if (!L || !L.length) return null;
  let best = maxT, hit = false;
  for (const M of L) {
    // bounding sphere reject
    const cy = M.py + (M.ylo + M.yhi) / 2, hr = (M.yhi - M.ylo) / 2, br2 = M.rad * M.rad + hr * hr;
    const qx = M.px - ox, qy = cy - oy, qz = M.pz - oz, tc = qx * dx + qy * dy + qz * dz;
    const br = Math.sqrt(br2);
    if (tc < -br || tc - br > best || qx * qx + qy * qy + qz * qz - tc * tc > br2) continue;
    const c = Math.cos(M.yaw), s = Math.sin(M.yaw);
    const rx = ox - M.px, rz = oz - M.pz;
    const lox = rx * c - rz * s, loz = rx * s + rz * c, loy = oy - M.py;
    const ldx = dx * c - dz * s, ldz = dx * s + dz * c;
    for (const q of M.parts) {
      let t0 = 0, t1 = best, ax = -1, sg = 0, ok = true;
      const lo = [q.x0, q.y0, q.z0], hi = [q.x1, q.y1, q.z1], o = [lox, loy, loz], d = [ldx, dy, ldz];
      for (let a = 0; a < 3 && ok; a++) {
        if (Math.abs(d[a]) < 1e-12) { if (o[a] < lo[a] || o[a] > hi[a]) ok = false; continue; }
        let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a], sn = -1;
        if (ta > tb) { const tt = ta; ta = tb; tb = tt; sn = 1; }
        if (ta > t0) { t0 = ta; ax = a; sg = sn; }
        if (tb < t1) t1 = tb;
        if (t0 > t1) ok = false;
      }
      if (!ok || ax < 0 || t0 <= 0 || t0 >= best) continue;
      best = t0; hit = true;
      // local normal -> world
      const lnx = ax === 0 ? sg : 0, lnz = ax === 2 ? sg : 0;
      _mvHit.nx = lnx * c + lnz * s; _mvHit.ny = ax === 1 ? sg : 0; _mvHit.nz = -lnx * s + lnz * c; _mvHit.mat = M.mat;
    }
  }
  if (!hit) return null;
  _mvHit.t = best;
  return _mvHit;
}

// ---------------- per-map hooks (each is a no-op unless the current map defines it) ----------------
function mapDef() { return MAPS[World.mapId]; }
function mapTick(dt) { const M = mapDef(); if (M && M.tick) M.tick(dt); }
function mapKey(code) { const M = mapDef(); return !!(M && M.key && M.key(code)); }
function mapShot(ox, oy, oz, dx, dy, dz, maxT) { const M = mapDef(); if (M && M.shot) M.shot(ox, oy, oz, dx, dy, dz, maxT); }
function mapMelee(heavy) { const M = mapDef(); if (M && M.melee) M.melee(heavy); }
function mapHostMsg(msg, p) { const M = mapDef(); if (M && M.hostMsg) M.hostMsg(msg, p); }
function mapClientMsg(msg) { const M = mapDef(); if (M && M.clientMsg) M.clientMsg(msg); }
// called at the end of buildMapRender: map-specific meshes + hide the shared distant scenery for big maps
function mapRenderExtras(root) {
  const M = mapDef();
  if (mapRenderExtras.last && mapRenderExtras.last !== World.mapId) { const P = MAPS[mapRenderExtras.last]; if (P && P.leave) P.leave(); }
  mapRenderExtras.last = World.mapId;
  if (R.scenery) R.scenery.visible = !(M && M.ownScenery);
  if (R.sceneryHull) R.sceneryHull.visible = !(M && M.ownScenery);
  if (M && M.render) M.render(root);
}
