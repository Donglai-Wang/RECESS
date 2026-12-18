// ============================================================
//  RECESS — map.js : "Recess High" map, collision world, raycasts
//  1 unit = 1 metre. Y up. North = -Z.
// ============================================================
const MAT = { concrete: 0, metal: 1, wood: 2, glass: 3, flesh: 4, dirt: 5 };
const MAT_NAMES = ['concrete', 'metal', 'wood', 'glass', 'flesh', 'dirt'];

const World = {
  solids: [],    // {x0,y0,z0,x1,y1,z1,mat}
  ramps: [],     // {x0,z0,x1,z1,yb,h0,h1,axis:'x'|'z',dir:+1|-1,mat}
  vis: [],       // visual boxes {x0..z1, col, top, tex, ao}
  visRamps: [],
  props: [],     // decorative non-box meshes (trees etc) built later
  spawns: [],
  hotspots: [],
  bounds: { x0: -50, x1: 50, z0: -45, z1: 45 },
  grid: null, cell: 4,
};

// ------------------------------------------------------------
// builder helpers
// ------------------------------------------------------------
// B: corner box. opts: {top, tex, nocol, novis, mat}
function B(x0, y0, z0, x1, y1, z1, col, opts = {}) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (z0 > z1) [z0, z1] = [z1, z0];
  const mat = MAT[opts.mat || 'concrete'];
  if (!opts.nocol) World.solids.push({ x0, y0, z0, x1, y1, z1, mat });
  if (!opts.novis) World.vis.push({ x0, y0, z0, x1, y1, z1, col, top: opts.top ?? col, tex: opts.glow ? 'glow' : opts.tex || 'plain', ao: opts.ao !== false });
}
// BC: centred box (cx, cz, width x, depth z, y0, height)
function BC(cx, cz, w, d, y0, h, col, opts) { B(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, col, opts); }
// Ramp: rises along axis. dir=+1 => height increases toward +axis.
function RAMP(x0, z0, x1, z1, hLow, hHigh, axis, dir, col, opts = {}) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (z0 > z1) [z0, z1] = [z1, z0];
  const r = { x0, z0, x1, z1, yb: opts.yb ?? 0, h0: dir > 0 ? hLow : hHigh, h1: dir > 0 ? hHigh : hLow, axis, dir, mat: MAT[opts.mat || 'concrete'] };
  World.ramps.push(r);
  World.visRamps.push(Object.assign({ col, top: opts.top ?? col, tex: opts.tex || 'plain', steps: !!opts.steps }, r));
}
// Wall along X (constant z band) with rectangular holes {a,b,y0,y1} in x
function wallX(x0, x1, z0, z1, y0, y1, col, holes = [], opts = {}) {
  holes = holes.slice().sort((p, q) => p.a - q.a);
  let cur = x0;
  for (const h of holes) {
    if (h.a > cur) B(cur, y0, z0, h.a, y1, z1, col, opts);
    if (h.y0 > y0) B(h.a, y0, z0, h.b, h.y0, z1, col, opts);
    if (h.y1 < y1) B(h.a, h.y1, z0, h.b, y1, z1, col, opts);
    cur = h.b;
  }
  if (cur < x1) B(cur, y0, z0, x1, y1, z1, col, opts);
}
function wallZ(z0, z1, x0, x1, y0, y1, col, holes = [], opts = {}) {
  holes = holes.slice().sort((p, q) => p.a - q.a);
  let cur = z0;
  for (const h of holes) {
    if (h.a > cur) B(x0, y0, cur, x1, y1, h.a, col, opts);
    if (h.y0 > y0) B(x0, y0, h.a, x1, h.y0, h.b, col, opts);
    if (h.y1 < y1) B(x0, h.y1, h.a, x1, y1, h.b, col, opts);
    cur = h.b;
  }
  if (cur < z1) B(x0, y0, cur, x1, y1, z1, col, opts);
}
const door = (c, w = 2.6, h = 2.8) => ({ a: c - w / 2, b: c + w / 2, y0: 0, y1: h });
const win = (c, w, y0, y1) => ({ a: c - w / 2, b: c + w / 2, y0, y1 });
const decal = (x0, z0, x1, z1, col, y = 0.02, tex) => B(x0, 0, z0, x1, y, z1, col, { nocol: true, ao: false, tex });
// graffiti / chalk / stencil decals (visual only; painted into the per-map atlas by render.js — see GRAFFITI_ART)
// wall: GR(art, x, y, z, w, h, rotY, extra) — quad faces +Z rotated by rotY (PI/2 => faces +X, -PI/2 => -X, PI => -Z)
function GR(art, x, y, z, w, h, rotY = 0, extra) { World.props.push(Object.assign({ type: 'graffiti', art, x, y, z, w, h, rotY }, extra)); }
// floor: GF(art, x, z, w, h, rotY, extra) — lies flat on y (extra.y), w runs along +X before rotY
function GF(art, x, z, w, h, rotY = 0, extra) { World.props.push(Object.assign({ type: 'graffiti', art, x, y: 0, z, w, h, rotY, floor: true }, extra)); }
// window / door frames (visual only) for a wall along X whose face is at z=zf, facing dir (+1 => +Z)
function trimX(holes, zf, dir, col, d = 0.09) {
  const T = 0.13;
  for (const h of holes) {
    const y0 = h.y0 > 0.05 ? h.y0 : 0;
    B(h.a - T, y0, zf, h.a, h.y1, zf + dir * d, col, { nocol: true, ao: false });
    B(h.b, y0, zf, h.b + T, h.y1, zf + dir * d, col, { nocol: true, ao: false });
    B(h.a - T, h.y1, zf, h.b + T, h.y1 + 0.16, zf + dir * d, col, { nocol: true, ao: false });
    if (h.y0 > 0.05) B(h.a - 0.2, h.y0 - 0.12, zf, h.b + 0.2, h.y0, zf + dir * 0.17, col, { nocol: true, ao: false });
  }
}
function trimZ(holes, xf, dir, col, d = 0.09) {
  const T = 0.13;
  for (const h of holes) {
    const y0 = h.y0 > 0.05 ? h.y0 : 0;
    B(xf, y0, h.a - T, xf + dir * d, h.y1, h.a, col, { nocol: true, ao: false });
    B(xf, y0, h.b, xf + dir * d, h.y1, h.b + T, col, { nocol: true, ao: false });
    B(xf, h.y1, h.a - T, xf + dir * d, h.y1 + 0.16, h.b + T, col, { nocol: true, ao: false });
    if (h.y0 > 0.05) B(xf, h.y0 - 0.12, h.a - 0.2, xf + dir * 0.17, h.y0, h.b + 0.2, col, { nocol: true, ao: false });
  }
}
// car details: bumpers, head/tail lights (visual only). Body is L long along X when rot, else along Z.
function carTrim(cx, cz, rot, L, Wd) {
  const o = { nocol: true };
  for (const s of [-1, 1]) {
    if (rot) {
      BC(cx + s * (L / 2 + 0.04), cz, 0.12, Wd + 0.06, 0.22, 0.26, 0x4a4f58, o);
      for (const k of [-1, 1]) BC(cx + s * (L / 2 + 0.02), cz + k * (Wd / 2 - 0.3), 0.06, 0.34, 0.6, 0.2, s < 0 ? 0xfff4c2 : 0xe04848, o);
    } else {
      BC(cx, cz + s * (L / 2 + 0.04), Wd + 0.06, 0.12, 0.22, 0.26, 0x4a4f58, o);
      for (const k of [-1, 1]) BC(cx + k * (Wd / 2 - 0.3), cz + s * (L / 2 + 0.02), 0.34, 0.06, 0.6, 0.2, s < 0 ? 0xfff4c2 : 0xe04848, o);
    }
  }
}
// school-bus details (visual only) for a plain bus body box: wheels, window pillars, stripe, lights, stop sign
function busDetail(cx, cz, rot, L = 11.5, Wd = 2.8) {
  const o = { nocol: true }, w = rot ? L : Wd, d = rot ? Wd : L;
  for (const k of [-1, 1]) for (const j of [-0.32, 0.32]) {
    if (rot) { BC(cx + j * L, cz + k * (Wd / 2), 1.0, 0.1, 0, 1.0, 0x23252b, o); BC(cx + j * L, cz + k * (Wd / 2 + 0.06), 0.42, 0.04, 0.29, 0.42, 0x9aa3ad, o); }
    else { BC(cx + k * (Wd / 2), cz + j * L, 0.1, 1.0, 0, 1.0, 0x23252b, o); BC(cx + k * (Wd / 2 + 0.06), cz + j * L, 0.04, 0.42, 0.29, 0.42, 0x9aa3ad, o); }
  }
  for (let i = 0; i <= 7; i++) { const f = -0.42 + i * 0.12; if (rot) BC(cx + f * L, cz, 0.16, d + 0.08, 1.76, 0.77, 0xf6c21c, o); else BC(cx, cz + f * L, w + 0.08, 0.16, 1.76, 0.77, 0xf6c21c, o); }
  BC(cx, cz, w + 0.07, d + 0.07, 1.42, 0.1, 0x23252b, o);
  for (const k of [-1, 1]) { if (rot) { BC(cx - L / 2 - 0.03, cz + k * 0.95, 0.08, 0.32, 0.75, 0.26, 0xfff4c2, o); BC(cx + L / 2 + 0.03, cz + k * 0.95, 0.08, 0.3, 0.75, 0.24, 0xe04848, o); } else { BC(cx + k * 0.95, cz - L / 2 - 0.03, 0.32, 0.08, 0.75, 0.26, 0xfff4c2, o); BC(cx + k * 0.95, cz + L / 2 + 0.03, 0.3, 0.08, 0.75, 0.24, 0xe04848, o); } }
  if (rot) BC(cx - L * 0.36, cz - Wd / 2 - 0.1, 0.5, 0.06, 1.5, 0.5, 0xe04848, o); else BC(cx - Wd / 2 - 0.1, cz - L * 0.36, 0.06, 0.5, 1.5, 0.5, 0xe04848, o);
}
// shipping container details: end-door frames, lock rods and corner posts (visual only)
function contTrim(cx, cz, rot, col, y, CL, CW, CH) {
  const o = { nocol: true }, dk2 = (c => (((c >> 16) & 255) * 0.62 << 16) | (((c >> 8) & 255) * 0.62 << 8) | ((c & 255) * 0.62))(col);
  for (const s of [-1, 1]) {
    if (rot) {
      const x = cx + s * (CL / 2 + 0.03);
      BC(x, cz, 0.06, CW, y, 0.16, dk2, o); BC(x, cz, 0.06, CW, y + CH - 0.16, 0.16, dk2, o);
      for (const k of [-0.6, -0.2, 0.2, 0.6]) BC(x + s * 0.02, cz + k, 0.05, 0.06, y + 0.2, CH - 0.4, 0x3a3d44, o);
    } else {
      const z = cz + s * (CL / 2 + 0.03);
      BC(cx, z, CW, 0.06, y, 0.16, dk2, o); BC(cx, z, CW, 0.06, y + CH - 0.16, 0.16, dk2, o);
      for (const k of [-0.6, -0.2, 0.2, 0.6]) BC(cx + k, z + s * 0.02, 0.06, 0.05, y + 0.2, CH - 0.4, 0x3a3d44, o);
    }
  }
}
// base plinth along a wall face, broken at doorways (visual only)
function plinthX(x0, x1, zf, dir, holes, col, h = 0.5, d = 0.06) {
  let cur = x0;
  for (const q of holes.filter(q => q.y0 <= 0.05).sort((p, q) => p.a - q.a)) { if (q.a - 0.13 > cur) B(cur, 0, zf, q.a - 0.13, h, zf + dir * d, col, { nocol: true }); cur = q.b + 0.13; }
  if (cur < x1) B(cur, 0, zf, x1, h, zf + dir * d, col, { nocol: true });
}
function plinthZ(z0, z1, xf, dir, holes, col, h = 0.5, d = 0.06) {
  let cur = z0;
  for (const q of holes.filter(q => q.y0 <= 0.05).sort((p, q) => p.a - q.a)) { if (q.a - 0.13 > cur) B(xf, 0, cur, xf + dir * d, h, q.a - 0.13, col, { nocol: true }); cur = q.b + 0.13; }
  if (cur < z1) B(xf, 0, cur, xf + dir * d, h, z1, col, { nocol: true });
}

// ------------------------------------------------------------
// palette
// ------------------------------------------------------------
const P = {
  grass: 0x78c75a, grass2: 0x6db24f, pave: 0xdcd0b8, pave2: 0xc9bb9f, asphalt: 0x5d6575, line: 0xf3efe4, gravel: 0xc9b48e,
  brick: 0xd8684b, brickD: 0xb9553c, trim: 0xf1e7d1, roof: 0x59616e, floor: 0xd8cdb6, floor2: 0xc7b9a0,
  gym: 0x4f86c6, gymD: 0x3c6ca6, wood: 0xd09a5b, woodD: 0xa9743e, court: 0xe0b072,
  wall: 0xd9b88c, wallTop: 0xf0e2c4, crate: 0xd09a5a, crateD: 0xa8733c,
  cRed: 0xd9534f, cOrange: 0xf0a04b, cTeal: 0x3b9eb5, cGreen: 0x5cb85c, cBlue: 0x4a6fd8,
  bus: 0xf6c21c, black: 0x23252b, glassD: 0x5b84ad, white: 0xf4f1ea, metal: 0x9aa3ad, metalD: 0x6c757f,
  planter: 0xb9ad98, soil: 0x6a8f3e, water: 0x4fc3e8, stage: 0x8f6a4a, red: 0xe04848,
};

// build any map by id; props depend on the mode ('ph' = full prop-hunt clutter)
function buildMap(id = 'school', set = 'ffa') {
  const W = World;
  W.solids.length = 0; W.ramps.length = 0; W.vis.length = 0; W.visRamps.length = 0; W.props.length = 0; W.spawns.length = 0; W.hotspots.length = 0;
  W.sites = []; W.teamSpawns = { A: [], D: [] }; W.propPlaces = []; W.buyZones = {}; W.dfBot = null;
  W.movers = []; W.pads = [];
  W.mapId = MAPS[id] ? id : 'school';
  W.bounds = Object.assign({ x0: -50, x1: 50, z0: -45, z1: 45 }, MAPS[W.mapId].bounds || {});
  MAPS[W.mapId].build();
  W.baseSolidCount = W.solids.length;
  addMapProps(set);
  buildGrid();
}
function buildSchool() {
  const W = World;

  // ---------- ground & perimeter ----------
  B(-52, -1, -47, 52, 0, 47, P.grass, { ao: false, tex: 'grass' });
  const PW = 5.2;
  B(-51, 0, -46, -50, PW, 46, P.wall, { top: P.wallTop, tex: 'brick' });
  B(50, 0, -46, 51, PW, 46, P.wall, { top: P.wallTop, tex: 'brick' });
  B(-50, 0, -46, 50, PW, -45, P.wall, { top: P.wallTop, tex: 'brick' });
  B(-50, 0, 45, 50, PW, 46, P.wall, { top: P.wallTop, tex: 'brick' });
  // wall pillars (decor)
  for (let x = -50; x <= 50; x += 10) { BC(x, -45.2, 1.2, 1.2, 0, PW + 0.4, P.wallTop, { nocol: true }); BC(x, 45.2, 1.2, 1.2, 0, PW + 0.4, P.wallTop, { nocol: true }); }
  for (let z = -40; z <= 40; z += 10) { BC(-50.2, z, 1.2, 1.2, 0, PW + 0.4, P.wallTop, { nocol: true }); BC(50.2, z, 1.2, 1.2, 0, PW + 0.4, P.wallTop, { nocol: true }); }

  // ground zones (painted textures: concrete slabs, cracked asphalt, gravel)
  decal(-22, -27, 22, 12, P.pave, 0.02, 'concrete');    // courtyard paving
  decal(-50, -45, 50, -27, P.pave2, 0.015, 'concrete'); // band in front/behind school
  decal(-49, -26, -25, 44, P.asphalt, 0.02, 'asphalt'); // parking
  decal(27, -26, 49, 44, P.gravel, 0.02, 'asphalt');    // container yard
  decal(-24, 12, 25, 45, P.pave2, 0.015, 'concrete');   // gym surround
  // parking lines
  for (let z = -22; z <= 40; z += 4.5) { decal(-47.5, z, -43.5, z + 0.18, P.line, 0.03); decal(-30.5, z, -26.5, z + 0.18, P.line, 0.03); }
  decal(-38.2, -24, -37.8, 42, 0xf2c230, 0.03);
  // perimeter wall caps (visual)
  B(-51.15, PW, -46.15, -49.85, PW + 0.18, 46.15, P.wallTop, { nocol: true }); B(49.85, PW, -46.15, 51.15, PW + 0.18, 46.15, P.wallTop, { nocol: true });
  B(-49.85, PW, -46.15, 49.85, PW + 0.18, -44.85, P.wallTop, { nocol: true }); B(-49.85, PW, 44.85, 49.85, PW + 0.18, 46.15, P.wallTop, { nocol: true });

  // ======================================================
  //  SCHOOL (north)  x -28..28, z -42..-28, 2 floors
  // ======================================================
  const sx0 = -28, sx1 = 28, sz0 = -42, sz1 = -28, t = 0.6, F2 = 4.2, RF = 8.2;
  const bopt = { tex: 'brick', top: P.trim };
  // south facade (faces courtyard)
  const hS = [
    door(-18), door(0, 3.2, 3.0), door(18),
    win(-9, 3.2, 1.0, 2.95), win(9, 3.2, 1.0, 2.95),
    win(-23, 3, 5.2, 7.0), win(-12.5, 3, 5.2, 7.0), win(-4, 2.6, 5.2, 7.0), win(4, 2.6, 5.2, 7.0), win(12.5, 3, 5.2, 7.0), win(23, 3, 5.2, 7.0),
  ];
  wallX(sx0, sx1, sz1 - t, sz1, 0, RF, P.brick, hS, bopt);
  // north facade (back alley)
  const hN = [win(-15, 3, 1.0, 2.95), win(15, 3, 1.0, 2.95), door(0), win(-18, 3, 5.2, 7.0), win(0, 3, 5.2, 7.0), win(18, 3, 5.2, 7.0)];
  wallX(sx0, sx1, sz0, sz0 + t, 0, RF, P.brick, hN, bopt);
  // west / east facades
  const hWE = [door(-33), win(-36, 2.6, 5.2, 7.0)];
  wallZ(sz0, sz1, sx0, sx0 + t, 0, RF, P.brick, hWE, bopt);
  wallZ(sz0, sz1, sx1 - t, sx1, 0, RF, P.brick, hWE, bopt);
  // window / door frames, sills and a stone plinth (visual)
  trimX(hS, sz1, 1, P.trim); trimX(hS.filter(h => h.y0 > 0.05), sz1 - t, -1, P.trim);
  trimX(hN, sz0, -1, P.trim); trimX(hN.filter(h => h.y0 > 0.05 && h.y0 < F2), sz0 + t, 1, P.trim);
  trimZ(hWE, sx0, -1, P.trim); trimZ(hWE, sx1, 1, P.trim);
  plinthX(sx0 - 0.06, sx1 + 0.06, sz1, 1, hS, 0x9b8f80); plinthX(sx0 - 0.06, sx1 + 0.06, sz0, -1, hN, 0x9b8f80);
  plinthZ(sz0, sz1, sx0, -1, hWE, 0x9b8f80); plinthZ(sz0, sz1, sx1, 1, hWE, 0x9b8f80);
  // trim bands + cornice
  B(sx0 - 0.15, F2 - 0.25, sz1 - 0.05, sx1 + 0.15, F2 + 0.1, sz1 + 0.15, P.trim, { nocol: true });
  B(sx0 - 0.15, F2 - 0.25, sz0 - 0.15, sx1 + 0.15, F2 + 0.1, sz0 + 0.05, P.trim, { nocol: true });
  B(sx0 - 0.12, RF - 0.45, sz1, sx1 + 0.12, RF, sz1 + 0.12, P.brickD, { nocol: true }); B(sx0 - 0.12, RF - 0.45, sz0 - 0.12, sx1 + 0.12, RF, sz0, P.brickD, { nocol: true });
  B(sx0 - 0.12, RF - 0.45, sz0, sx0, RF, sz1, P.brickD, { nocol: true }); B(sx1, RF - 0.45, sz0, sx1 + 0.12, RF, sz1, P.brickD, { nocol: true });
  B(sx0 - 0.2, RF, sz0 - 0.2, sx1 + 0.2, RF + 0.5, sz1 + 0.2, P.trim);     // roof slab (solid)
  B(sx0 + 1, RF + 0.5, sz0 + 1, sx1 - 1, RF + 0.7, sz1 - 1, P.roof, { nocol: true, tex: 'roof' });
  // parapet + rooftop clutter (visual; roof is out of reach)
  B(sx0 - 0.2, RF + 0.5, sz0 - 0.2, sx1 + 0.2, RF + 1.0, sz0 + 0.15, P.brick, { nocol: true, tex: 'brick', top: P.trim }); B(sx0 - 0.2, RF + 0.5, sz1 - 0.15, sx1 + 0.2, RF + 1.0, sz1 + 0.2, P.brick, { nocol: true, tex: 'brick', top: P.trim });
  B(sx0 - 0.2, RF + 0.5, sz0 + 0.15, sx0 + 0.15, RF + 1.0, sz1 - 0.15, P.brick, { nocol: true, tex: 'brick', top: P.trim }); B(sx1 - 0.15, RF + 0.5, sz0 + 0.15, sx1 + 0.2, RF + 1.0, sz1 - 0.15, P.brick, { nocol: true, tex: 'brick', top: P.trim });
  for (const [x, z] of [[-16, -38], [-11, -38], [14, -31.5], [19, -38]]) { BC(x, z, 2.2, 1.6, RF + 0.7, 1.1, P.metal, { nocol: true, tex: 'metal', top: 0xd6dbe0 }); BC(x, z, 1.1, 1.1, RF + 1.8, 0.08, P.black, { nocol: true }); }
  BC(-22, -31, 0.4, 0.4, RF + 0.7, 1.4, P.metalD, { nocol: true }); BC(22, -39, 0.4, 0.4, RF + 0.7, 1.0, P.metalD, { nocol: true });
  // downspouts at the corners
  for (const [x, z] of [[sx0 - 0.12, sz1 + 0.12], [sx1 + 0.12, sz1 + 0.12], [sx0 - 0.12, sz0 - 0.12], [sx1 + 0.12, sz0 - 0.12]]) BC(x, z, 0.2, 0.2, 0, RF - 0.45, 0x8a929c, { nocol: true });
  // clock tower stub on roof
  BC(0, -35, 5, 5, RF + 0.5, 4, P.brick, { tex: 'brick', top: P.roof });
  BC(0, -35, 6, 6, RF + 4.5, 0.6, P.trim);
  BC(0, -35, 4, 4, RF + 5.1, 0.9, P.cTeal, { nocol: true, top: 0x2f7f92 });
  BC(0, -35, 0.15, 0.15, RF + 6, 1.4, P.metalD, { nocol: true });
  GR('clock', 0, RF + 2.6, -32.48, 2.2, 2.2, 0, { weather: false });
  // interior floor
  decal(sx0 + t, sz0 + t, sx1 - t, sz1 - t, P.floor, 0.03, 'tile');
  // ground-floor partitions (rooms on north, corridor on south)
  wallZ(sz0 + t, -34.5, -10.3, -9.7, 0, F2 - 0.3, P.trim, [door(-38.5, 2.4)]);
  wallZ(sz0 + t, -34.5, 9.7, 10.3, 0, F2 - 0.3, P.trim, [door(-38.5, 2.4)]);
  // corridor pillars
  for (const x of [-20, -5, 5, 20]) BC(x, -34.2, 0.6, 0.6, 0, F2 - 0.3, P.trim);
  // desks & lockers (cover)
  for (const [x, z] of [[-17, -38], [-14, -38], [-17, -40], [14, -38], [17, -38], [17, -40], [-4, -38.5], [4, -38.5], [0, -40.5]]) BC(x, z, 1.6, 0.8, 0, 0.8, P.wood, { mat: 'wood', tex: 'wood' });
  B(-9.6, 0, -41.4, -1.5, 2.0, -40.9, P.cTeal, { mat: 'metal', tex: 'metal' }); // lockers
  B(1.5, 0, -41.4, 9.6, 2.0, -40.9, P.cTeal, { mat: 'metal', tex: 'metal' });
  // stairs (ramps) — west rises toward -x, east rises toward +x
  const sw0 = -41.4, sw1 = -38.6;
  RAMP(-26.2, sw0, -19, sw1, 0, F2, 'x', -1, P.floor2, { steps: true });
  RAMP(19, sw0, 26.2, sw1, 0, F2, 'x', +1, P.floor2, { steps: true });
  // floor 2 slab with stair holes
  const sl0 = F2 - 0.3;
  B(-19, sl0, sz0 + t, 19, F2, sz1 - t, P.floor2, { tex: 'tile' });
  B(-27.4, sl0, sw1, -19, F2, sz1 - t, P.floor2, { tex: 'tile' });
  B(-27.4, sl0, sz0 + t, -26.2, F2, sw1, P.floor2, { tex: 'tile' });
  B(19, sl0, sw1, 27.4, F2, sz1 - t, P.floor2, { tex: 'tile' });
  B(26.2, sl0, sz0 + t, 27.4, F2, sw1, P.floor2, { tex: 'tile' });
  // railings along stair holes
  B(-26.2, F2, sw1, -20.5, F2 + 1.0, sw1 + 0.15, P.metalD, { mat: 'metal' });
  B(20.5, F2, sw1, 26.2, F2 + 1.0, sw1 + 0.15, P.metalD, { mat: 'metal' });
  // 2F partitions + cover
  wallZ(sz0 + t, -35.5, -10.3, -9.7, F2, RF, P.trim, [{ a: -39.7, b: -37.3, y0: F2, y1: F2 + 2.8 }]);
  wallZ(sz0 + t, -35.5, 9.7, 10.3, F2, RF, P.trim, [{ a: -39.7, b: -37.3, y0: F2, y1: F2 + 2.8 }]);
  for (const [x, z] of [[-15, -31.5], [-6, -32], [6, -32], [15, -31.5], [-15, -38], [15, -38], [0, -38]]) BC(x, z, 1.8, 0.9, F2, 0.85, P.wood, { mat: 'wood', tex: 'wood' });
  BC(-22, -31, 2.5, 1.2, F2, 1.3, P.crate, { mat: 'wood', tex: 'wood' });
  BC(22, -31, 2.5, 1.2, F2, 1.3, P.crate, { mat: 'wood', tex: 'wood' });
  // entrance steps & canopy
  B(-3, 0, -28, 3, 0.25, -26.8, P.trim);
  B(-3.6, 3.2, -28, 3.6, 3.45, -25.6, P.trim, { nocol: true });
  B(-3.6, 3.45, -25.75, 3.6, 3.6, -25.6, P.cTeal, { nocol: true });
  for (const x of [-3.3, 3.3]) BC(x, -25.9, 0.22, 0.22, 0.25, 2.95, P.trim, { nocol: true });
  // striped awnings over the side doors
  for (const x of [-18, 18]) { B(x - 1.9, 3.15, -28, x + 1.9, 3.3, -26.9, P.white, { nocol: true }); for (let i = 0; i < 6; i++) B(x - 1.92 + i * 0.64, 2.95, -26.95, x - 1.92 + (i + 1) * 0.64, 3.28, -26.85, i % 2 ? P.white : P.cRed, { nocol: true }); }
  GR('stencil', -13.6, 1.7, -27.98, 3.0, 0.6, 0, { text: 'NO RUNNING', col: 'white' });
  GR('stencil', 13.6, 1.7, -27.98, 3.0, 0.6, 0, { text: 'NO PETS', col: 'yellow' });
  // sign
  W.props.push({ type: 'sign', x: 0, y: 4.75, z: -27.95, text: 'RECESS HIGH', w: 7, h: 0.8 });

  // back alley clutter
  BC(-8, -43.4, 2.6, 1.4, 0, 1.4, P.cGreen, { mat: 'metal', tex: 'metal' });  // dumpster
  BC(8, -43.4, 2.6, 1.4, 0, 1.4, P.cBlue, { mat: 'metal', tex: 'metal' });
  BC(-34, -43.2, 1.2, 1.2, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(34, -43.2, 1.2, 1.2, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  GR('tag', -21, 1.9, -42.02, 4, 1.6, Math.PI, { text: 'DETENTION', col: 'pink' });
  GR('splat', 5.5, 3.0, -42.02, 1.7, 1.7, Math.PI, { col: 'cyan', wall: true });
  GR('bubble', 21.5, 1.9, -42.02, 4.2, 1.9, Math.PI, { text: 'NOPE', col: 'lime', blob: 'purple' });

  // ======================================================
  //  COURTYARD  x -22..22, z -26..12
  // ======================================================
  // fountain
  const fx = 0, fz = -8;
  B(fx - 3.6, 0, fz - 3.6, fx + 3.6, 0.8, fz - 3.0, P.planter);
  B(fx - 3.6, 0, fz + 3.0, fx + 3.6, 0.8, fz + 3.6, P.planter);
  B(fx - 3.6, 0, fz - 3.0, fx - 3.0, 0.8, fz + 3.0, P.planter);
  B(fx + 3.0, 0, fz - 3.0, fx + 3.6, 0.8, fz + 3.0, P.planter);
  B(fx - 3.0, 0.0, fz - 3.0, fx + 3.0, 0.55, fz + 3.0, P.water, { nocol: true, ao: false, tex: 'water' });
  BC(fx, fz, 1.3, 1.3, 0, 2.2, P.trim);
  BC(fx, fz, 3.0, 3.0, 2.2, 0.35, P.trim, { nocol: true });
  BC(fx, fz, 0.6, 0.6, 2.55, 0.9, P.trim, { nocol: true });
  W.props.push({ type: 'fountain', x: fx, z: fz });
  // planters with trees
  for (const [x, z] of [[-14, -19], [14, -19], [-14, 3], [14, 3]]) {
    BC(x, z, 4.6, 1.6, 0, 0.9, P.planter, { top: P.soil });
    BC(x, z, 0.45, 0.45, 0.9, 2.6, P.woodD, { mat: 'wood', novis: true });
    W.props.push({ type: 'tree', x, z, y: 3.2, s: 1.6, trunk: true });
    W.props.push({ type: 'bush', x: x - 1.75, y: 0.9, z, s: 0.55 }, { type: 'bush', x: x + 1.75, y: 0.9, z, s: 0.55 });
  }
  // benches
  for (const [x, z, rx] of [[-7, -18, 1], [7, -18, 1], [-7, 2, 1], [7, 2, 1], [-17, -8, 0], [17, -8, 0]]) {
    if (rx) BC(x, z, 2.4, 0.6, 0, 0.5, P.wood, { mat: 'wood', tex: 'wood' }); else BC(x, z, 0.6, 2.4, 0, 0.5, P.wood, { mat: 'wood', tex: 'wood' });
  }
  // stage (south of courtyard)
  B(-9, 0, 7, 9, 1.3, 11.4, P.stage, { mat: 'wood', tex: 'wood', top: P.wood });
  RAMP(-3, 4.4, 3, 7, 0, 1.3, 'z', -1, P.wood, { steps: true, mat: 'wood', tex: 'wood' });
  B(-9, 1.3, 11.4, 9, 5.0, 12, P.red, { tex: 'plain' }); // backdrop
  B(-9.4, 5.0, 11.2, 9.4, 5.4, 12.2, P.trim, { nocol: true });
  B(-9.05, 1.0, 6.95, 9.05, 1.28, 7.05, P.red, { nocol: true });
  GR('mural', 0, 3.25, 11.38, 13.5, 3.4, Math.PI, { text: 'RECESS', col: 'yellow', bg: 'cyan', weather: false });
  // chalk on the courtyard
  GF('hopscotch', -11, -13, 6, 1.2, 0, { op: 0.85 });
  GF('chalk', 9, -13.5, 4, 2, 0.25, { text: 'hi!', op: 0.85 });
  GF('chalk', -6, 5.5, 3.6, 1.8, -0.4, { text: 'tag!', op: 0.8 });
  BC(-8.6, 11.0, 0.5, 0.5, 1.3, 3.7, P.trim);
  BC(8.6, 11.0, 0.5, 0.5, 1.3, 3.7, P.trim);
  // covered walkways (climbable roofs) east & west
  for (const s of [-1, 1]) {
    const xo = s * 23;
    for (let z = -24; z <= 9; z += 5.5) BC(xo + s * 1.4, z, 0.4, 0.4, 0, 3.4, P.trim);
    B(xo - 2.2, 3.4, -25, xo + 2.2, 3.7, 10, P.roof, { top: P.metal, mat: 'metal', tex: 'metal' });
    B(xo - 2.32, 3.3, -25.12, xo - 2.2, 3.7, 10.12, P.cTeal, { nocol: true }); B(xo + 2.2, 3.3, -25.12, xo + 2.32, 3.7, 10.12, P.cTeal, { nocol: true });
    B(xo - 2.2, 3.3, -25.12, xo + 2.2, 3.7, -25, P.cTeal, { nocol: true }); B(xo - 2.2, 3.3, 10, xo + 2.2, 3.7, 10.12, P.cTeal, { nocol: true });
    // crate stair to roof
    BC(xo - s * 1.5, -27.25, 1.5, 1.5, 0, 0.95, P.crate, { mat: 'wood', tex: 'wood' });
    BC(xo, -27.25, 1.5, 1.5, 0, 1.9, P.crate, { mat: 'wood', tex: 'wood' });
    BC(xo, -25.75, 1.5, 1.5, 0, 2.75, P.crateD, { mat: 'wood', tex: 'wood' });
  }
  // low walls at courtyard corners (cover)
  for (const [x, z, w, d] of [[-18, -12, 0.5, 4], [18, -12, 0.5, 4], [-18, -2, 0.5, 3], [18, -2, 0.5, 3]]) BC(x, z, w, d, 0, 1.1, P.planter);

  // ======================================================
  //  GYM (south)  x -20..20, z 18..42
  // ======================================================
  const gx0 = -20, gx1 = 20, gz0 = 18, gz1 = 42, GH = 9.0, BAL = 3.6;
  const gopt = { tex: 'metal', top: P.white };
  const gN = [door(-12, 3, 3.1), door(12, 3, 3.1), win(-5, 3.5, 4.6, 6.2), win(5, 3.5, 4.6, 6.2)], gS = [door(0, 3, 3.1)], gWE = [door(32, 3, 3.1), win(25, 3, 4.6, 6.2)];
  wallX(gx0, gx1, gz0, gz0 + t, 0, GH, P.gym, gN, gopt);
  wallX(gx0, gx1, gz1 - t, gz1, 0, GH, P.gym, gS, gopt);
  wallZ(gz0, gz1, gx0, gx0 + t, 0, GH, P.gym, gWE, gopt);
  wallZ(gz0, gz1, gx1 - t, gx1, 0, GH, P.gym, gWE, gopt);
  trimX(gN, gz0, -1, P.white); trimX(gS, gz1, 1, P.white); trimZ(gWE, gx0, -1, P.white); trimZ(gWE, gx1, 1, P.white);
  plinthX(gx0, gx1, gz0, -1, gN, P.gymD, 0.6); plinthX(gx0, gx1, gz1, 1, gS, P.gymD, 0.6); plinthZ(gz0, gz1, gx0, -1, gWE, P.gymD, 0.6); plinthZ(gz0, gz1, gx1, 1, gWE, P.gymD, 0.6);
  for (const [x, z] of [[gx0, gz0], [gx1, gz0], [gx0, gz1], [gx1, gz1]]) BC(x, z, 0.7, 0.7, 0, GH - 0.02, P.gymD, { nocol: true });
  GR('mural', -20.02, 1.95, 24.2, 5.6, 2.5, -Math.PI / 2, { text: 'GO TEAM', col: 'orange', bg: 'yellow' });
  GR('bubble', 20.02, 1.95, 24.2, 4.8, 2.1, Math.PI / 2, { text: 'SLAM', col: 'purple', blob: 'lime' });
  GR('tag', -10, 2.0, 42.02, 2.6, 1.4, 0, { text: 'GG', col: 'yellow' });
  GR('crown', 10, 2.5, 42.02, 2.0, 1.7, 0, { col: 'yellow' });
  GR('bubble', 0, 4.6, 41.38, 9, 2.4, Math.PI, { text: 'GO OTTERS', col: 'orange', blob: 'blue', weather: false });
  B(gx0 - 0.15, 3.12, gz0 - 0.15, gx1 + 0.15, 3.42, gz0 + 0.05, P.white, { nocol: true });
  B(gx0 - 0.3, GH, gz0 - 0.3, gx1 + 0.3, GH + 0.5, gz1 + 0.3, P.gymD);
  B(gx0 + 1, GH + 0.5, gz0 + 2, gx1 - 1, GH + 1.3, gz1 - 2, P.metal, { nocol: true, tex: 'metal' });
  for (const x of [-12, -4, 4, 12]) { BC(x, 30, 2.2, 14, GH + 1.3, 0.35, P.white, { nocol: true }); BC(x, 30, 1.8, 13.6, GH + 1.65, 0.12, P.glassD, { nocol: true, tex: 'glass' }); }
  for (const x of [-10, 0, 10]) for (const z of [24, 30, 36]) B(x - 1.6, GH - 0.08, z - 0.25, x + 1.6, GH - 0.01, z + 0.25, 0xfff6d8, { nocol: true, glow: true });
  W.props.push({ type: 'sign', x: 0, y: 7.4, z: 17.95, text: 'GYM', w: 5, h: 1.4, rotY: Math.PI, bg: '#2b4f80' });
  // court floor
  decal(gx0 + t, gz0 + t, gx1 - t, gz1 - t, P.court, 0.03, 'wood');
  GF('star', 0, 30, 3.2, 3.2, 0, { col: 'orange', y: 0.0, op: 0.75, weather: false });
  decal(-0.08, 22, 0.08, 41.4, P.white, 0.04);
  decal(-14, 29.9, 14, 30.1, P.white, 0.04);
  // balcony along north interior + ramps
  B(gx0 + t, BAL - 0.3, gz0 + t, gx1 - t, BAL, 22, P.wood, { mat: 'wood', tex: 'wood' });
  B(-17, BAL, 21.85, 17, BAL + 1.0, 22, P.metalD, { mat: 'metal' });
  RAMP(gx0 + t, 22, gx0 + t + 2.4, 30, 0, BAL, 'z', -1, P.woodD, { mat: 'wood', tex: 'wood' });
  RAMP(gx1 - t - 2.4, 22, gx1 - t, 30, 0, BAL, 'z', -1, P.woodD, { mat: 'wood', tex: 'wood' });
  // bleachers (south)
  B(-14, 0, 37.5, 14, 0.5, 41.4, P.cBlue, { mat: 'metal', tex: 'metal', top: P.metal });
  B(-14, 0, 38.8, 14, 1.0, 41.4, P.cBlue, { mat: 'metal', tex: 'metal', top: P.metal });
  B(-14, 0, 40.1, 14, 1.5, 41.4, P.cBlue, { mat: 'metal', tex: 'metal', top: P.metal });
  // hoops
  for (const s of [-1, 1]) {
    BC(s * 18.6, 35.5, 0.3, 0.3, 0, 3.6, P.metalD, { mat: 'metal' });
    BC(s * 18.2, 35.5, 0.12, 1.8, 3.1, 1.1, P.white, { mat: 'glass' });
    BC(s * 17.7, 35.5, 0.5, 0.5, 3.15, 0.06, 0xff7a2e, { nocol: true });
  }
  // vault boxes / mats as cover
  BC(-6, 30, 2.4, 1.2, 0, 1.2, P.woodD, { mat: 'wood', tex: 'wood', top: 0xe8473c });
  BC(6, 30, 2.4, 1.2, 0, 1.2, P.woodD, { mat: 'wood', tex: 'wood', top: 0xe8473c });
  BC(0, 26, 1.2, 2.4, 0, 1.2, P.woodD, { mat: 'wood', tex: 'wood', top: 0xe8473c });
  BC(0, 34, 1.2, 2.4, 0, 1.2, P.woodD, { mat: 'wood', tex: 'wood', top: 0xe8473c });
  BC(-12, 35, 3.0, 2.0, 0, 0.35, 0x3a86ff, { mat: 'wood' });
  BC(12, 25, 3.0, 2.0, 0, 0.35, 0x3a86ff, { mat: 'wood' });

  // ======================================================
  //  PARKING (west) x -50..-24
  // ======================================================
  function bus(cx, cz, rot) {
    const L = 11.5, Wd = 2.8, H = 3.2;
    const w = rot ? L : Wd, d = rot ? Wd : L;
    BC(cx, cz, w, d, 0.0, H, P.bus, { mat: 'metal', top: 0xe7b616 });
    // window strip & bumpers (visual)
    BC(cx, cz, w + 0.04, d + 0.04, 1.75, 0.8, P.glassD, { nocol: true, tex: 'glass' });
    BC(cx, cz, w + 0.06, d + 0.06, 0.25, 0.35, P.black, { nocol: true });
    for (const k of [-1, 1]) for (const j of [-0.32, 0.32]) {
      if (rot) { BC(cx + j * L, cz + k * (Wd / 2), 1.0, 0.1, 0, 1.0, P.black, { nocol: true }); BC(cx + j * L, cz + k * (Wd / 2 + 0.06), 0.42, 0.04, 0.29, 0.42, P.metal, { nocol: true }); }
      else { BC(cx + k * (Wd / 2), cz + j * L, 0.1, 1.0, 0, 1.0, P.black, { nocol: true }); BC(cx + k * (Wd / 2 + 0.06), cz + j * L, 0.04, 0.42, 0.29, 0.42, P.metal, { nocol: true }); }
    }
    // window pillars, black stripe, lights, stop sign (visual)
    const n = 7;
    for (let i = 0; i <= n; i++) { const f = -0.42 + i * 0.84 / n; if (rot) { BC(cx + f * L, cz, 0.16, d + 0.08, 1.76, 0.77, P.bus, { nocol: true }); } else { BC(cx, cz + f * L, w + 0.08, 0.16, 1.76, 0.77, P.bus, { nocol: true }); } }
    BC(cx, cz, w + 0.07, d + 0.07, 1.42, 0.1, P.black, { nocol: true });
    for (const k of [-1, 1]) { if (rot) { BC(cx - L / 2 - 0.03, cz + k * 0.95, 0.08, 0.32, 0.75, 0.26, 0xfff4c2, { nocol: true }); BC(cx + L / 2 + 0.03, cz + k * 0.95, 0.08, 0.3, 0.75, 0.24, 0xe04848, { nocol: true }); } else { BC(cx + k * 0.95, cz - L / 2 - 0.03, 0.32, 0.08, 0.75, 0.26, 0xfff4c2, { nocol: true }); BC(cx + k * 0.95, cz + L / 2 + 0.03, 0.3, 0.08, 0.75, 0.24, 0xe04848, { nocol: true }); } }
    if (rot) BC(cx - L * 0.36, cz - Wd / 2 - 0.1, 0.5, 0.06, 1.5, 0.5, 0xe04848, { nocol: true }); else BC(cx - Wd / 2 - 0.1, cz - L * 0.36, 0.06, 0.5, 1.5, 0.5, 0xe04848, { nocol: true });
  }
  function car(cx, cz, rot, col) {
    const L = 4.4, Wd = 1.95;
    const w = rot ? L : Wd, d = rot ? Wd : L;
    BC(cx, cz, w, d, 0.0, 1.05, col, { mat: 'metal' });
    const cw = rot ? 2.3 : 1.7, cd = rot ? 1.7 : 2.3;
    BC(cx + (rot ? -0.2 : 0), cz + (rot ? 0 : -0.2), cw, cd, 1.05, 0.62, P.glassD, { mat: 'glass', top: col, tex: 'glass' });
    for (const k of [-1, 1]) for (const j of [-0.3, 0.3]) {
      if (rot) { BC(cx + j * L, cz + k * (Wd / 2), 0.7, 0.1, 0, 0.6, P.black, { nocol: true }); BC(cx + j * L, cz + k * (Wd / 2 + 0.06), 0.3, 0.04, 0.15, 0.3, P.metal, { nocol: true }); }
      else { BC(cx + k * (Wd / 2), cz + j * L, 0.1, 0.7, 0, 0.6, P.black, { nocol: true }); BC(cx + k * (Wd / 2 + 0.06), cz + j * L, 0.04, 0.3, 0.15, 0.3, P.metal, { nocol: true }); }
    }
    carTrim(cx, cz, rot, L, Wd);
  }
  bus(-42.5, -12, 0);
  bus(-34, 20, 0);
  car(-45.5, 2.5, 1, 0xd64545); car(-45.5, 11.5, 1, 0x3a7bd5); car(-28.5, -6.5, 1, P.white); car(-28.5, 7, 1, 0x4caf50);
  car(-45.5, 34, 1, 0xff9f1c); car(-28.5, 29.5, 1, 0x6c5ce7); car(-37, -21, 0, 0x8d99ae);
  // security booth
  B(-33, 0, 36, -29, 3.0, 36.3, P.white, { tex: 'stucco' });
  B(-33, 0, 39.7, -29, 3.0, 40, P.white, { tex: 'stucco' });
  wallZ(36.3, 39.7, -33, -32.7, 0, 3.0, P.white, [door(38, 1.6, 2.4)], { tex: 'stucco' });
  wallZ(36.3, 39.7, -29.3, -29, 0, 3.0, P.white, [win(38, 2.0, 1.1, 2.4)], { tex: 'stucco' });
  trimZ([door(38, 1.6, 2.4)], -33, -1, P.cBlue); trimZ([win(38, 2.0, 1.1, 2.4)], -29, 1, P.cBlue);
  B(-33.06, 0, 35.94, -28.94, 0.4, 36.0, P.cBlue, { nocol: true }); B(-33.06, 0, 40.0, -28.94, 0.4, 40.06, P.cBlue, { nocol: true });
  plinthZ(36.0, 40.0, -33, -1, [door(38, 1.6, 2.4)], P.cBlue, 0.4); plinthZ(36.0, 40.0, -29, 1, [], P.cBlue, 0.4);
  W.props.push({ type: 'sign', x: -31, y: 2.65, z: 35.95, text: 'SECURITY', w: 3, h: 0.5, rotY: Math.PI, bg: '#2b4f80' });
  B(-33.3, 3.0, 35.7, -28.7, 3.3, 40.3, P.red);
  // barriers / dumpsters
  BC(-40, 41, 2.6, 1.4, 0, 1.4, P.cGreen, { mat: 'metal', tex: 'metal' });
  for (let z = -2; z <= 24; z += 13) BC(-38, z, 0.6, 3.0, 0, 1.0, P.planter);
  // west alley next to school
  BC(-39, -36, 2.4, 2.4, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(-39, -36, 1.2, 1.2, 1.2, 1.2, P.crateD, { mat: 'wood', tex: 'wood' });
  BC(-45, -31, 1.4, 4.0, 0, 1.4, P.cBlue, { mat: 'metal', tex: 'metal' });

  // ======================================================
  //  CONTAINER YARD (east) x 27..50
  // ======================================================
  const CL = 6.1, CW = 2.45, CH = 2.6;
  function cont(cx, cz, rot, col, y = 0) {
    const w = rot ? CL : CW, d = rot ? CW : CL;
    BC(cx, cz, w, d, y, CH, col, { mat: 'metal', tex: 'metal', top: col });
    contTrim(cx, cz, rot, col, y, CL, CW, CH);
  }
  cont(34, -19, 0, P.cRed); cont(34, -19, 0, P.cTeal, CH);
  cont(41, -21, 0, P.cOrange);
  cont(47, -16, 0, P.cGreen);
  cont(39, -7, 1, P.cTeal);
  cont(46, -3, 1, P.cRed); cont(46, -3, 1, P.cOrange, CH);
  cont(33, 5, 1, P.cGreen);
  cont(40.5, 11, 0, P.cRed);
  cont(46, 15, 0, P.cTeal); cont(46, 15, 0, P.cBlue, CH);
  cont(32, 21, 0, P.cOrange);
  cont(39, 27, 1, P.cGreen);
  // crates to climb containers
  BC(36.0, -14.6, 1.4, 1.4, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(37.4, -14.6, 1.4, 1.4, 0, 2.2, P.crateD, { mat: 'wood', tex: 'wood' });
  BC(42.0, -2.0, 1.4, 1.4, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(43.0, -0.6, 1.4, 1.4, 0, 2.1, P.crateD, { mat: 'wood', tex: 'wood' });
  BC(48.6, 11.2, 1.4, 1.4, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(48.6, 9.8, 1.4, 1.4, 0, 2.2, P.crateD, { mat: 'wood', tex: 'wood' });
  for (const [x, z] of [[30.5, -9], [36, 15], [44, 22], [29.5, 30], [44, -10]]) BC(x, z, 1.3, 1.3, 0, 1.3, P.crate, { mat: 'wood', tex: 'wood' });
  // watch tower + long ramp
  const tx = 45, tz = 37.5, TH = 6.0;
  for (const [ox, oz] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) BC(tx + ox, tz + oz, 0.4, 0.4, 0, TH - 0.02, P.metalD, { mat: 'metal' });
  B(tx - 3.2, TH - 0.3, tz - 3.2, tx + 3.2, TH, tz + 3.2, P.wood, { mat: 'wood', tex: 'wood' });
  B(tx - 3.2, TH, tz - 3.2, tx + 3.2, TH + 1.05, tz - 3.0, P.wood, { mat: 'wood', tex: 'wood' });
  B(tx + 3.0, TH, tz - 3.0, tx + 3.2, TH + 1.05, tz + 3.2, P.wood, { mat: 'wood', tex: 'wood' });
  B(tx - 3.2, TH, tz + 3.0, tx + 3.0, TH + 1.05, tz + 3.2, P.wood, { mat: 'wood', tex: 'wood' });
  for (const [ox, oz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) BC(tx + ox, tz + oz, 0.25, 0.25, TH + 0.01, 2.59, P.metalD, { nocol: true });
  B(tx - 3.6, TH + 2.6, tz - 3.6, tx + 3.6, TH + 2.9, tz + 3.6, P.red);
  RAMP(30, 36.2, 41.8, 38.8, 0, TH, 'x', +1, P.woodD, { mat: 'wood', tex: 'wood' });

  // ======================================================
  //  connectors / misc cover
  // ======================================================
  BC(-24, 15, 1.2, 1.2, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(25, 15, 1.2, 1.2, 0, 1.2, P.crate, { mat: 'wood', tex: 'wood' });
  BC(24.5, -15, 1.3, 1.3, 0, 1.3, P.crate, { mat: 'wood', tex: 'wood' });
  BC(-30, 43.2, 1.4, 1.4, 0, 1.4, P.crate, { mat: 'wood', tex: 'wood' });
  BC(30, 43.2, 1.4, 1.4, 0, 1.4, P.crate, { mat: 'wood', tex: 'wood' });
  BC(22, 43.3, 3, 1.2, 0, 1.0, P.planter);
  BC(-22, 43.3, 3, 1.2, 0, 1.0, P.planter);
  // trees around edges
  for (const [x, z, s] of [[-46.4, -40, 1.8], [46.2, -40, 1.6], [-26, 16, 1.4], [26.2, 42.8, 1.1], [-46.5, 41.5, 1.5], [27.6, -21, 1.2]]) {
    BC(x, z, 0.5, 0.5, 0, 3.2, P.woodD, { mat: 'wood', novis: true });
    W.props.push({ type: 'tree', x, z, y: 3.6, s, trunk: true });
  }
  // ---------- graffiti on the perimeter walls (between the pillars) ----------
  const NW = -44.97, SW = 44.97, WW = -49.97, EW = 49.97, HP = Math.PI / 2;
  GR('bubble', -25, 2.6, NW, 5.2, 2.3, 0, { text: 'RECESS', col: 'pink', blob: 'cyan' });
  GR('tag', 15, 2.5, NW, 3.8, 1.7, 0, { text: 'LUNCH?', col: 'white' });
  GR('crown', 35, 2.8, NW, 2.1, 1.8, 0, { col: 'yellow' });
  GR('smiley', -4.6, 2.8, NW, 1.9, 1.9, 0, { col: 'yellow' });
  GR('bolt', -45, 2.3, NW, 1.3, 1.9, 0, { col: 'yellow' });
  GR('mural', -35, 2.5, SW, 7.8, 3.3, Math.PI, { text: 'RECESS', col: 'yellow', bg: 'pink' });
  GR('bubble', 35, 2.5, SW, 5.4, 2.3, Math.PI, { text: 'SKOOL', col: 'cyan', blob: 'yellow' });
  GR('heart', 5, 2.4, SW, 1.6, 1.6, Math.PI, { col: 'red' });
  GR('tag', -15, 2.3, SW, 3.6, 1.6, Math.PI, { text: 'ZOOM!', col: 'lime' });
  GR('bubble', WW, 2.5, 5, 5.2, 2.3, HP, { text: 'ZOOM', col: 'lime', blob: 'blue' });
  GR('star', WW, 2.7, -25, 1.9, 1.9, HP, { col: 'yellow' });
  GR('tag', WW, 2.2, -15, 3.4, 1.5, HP, { text: 'BUS 42', col: 'orange' });
  GR('eyes', WW, 3.0, 25, 2.2, 1.2, HP);
  GR('skull', WW, 2.5, 35, 1.6, 1.8, HP, { col: 'white' });
  GR('bubble', EW, 2.5, -35, 5.2, 2.3, -HP, { text: 'BOOM', col: 'orange', blob: 'pink' });
  GR('tag', EW, 2.3, 5, 3.4, 1.6, -HP, { text: 'CREW', col: 'cyan' });
  GR('bolt', EW, 2.5, 25, 1.3, 1.9, -HP, { col: 'yellow' });
  GR('bubble', 28.02, 1.9, -38.6, 3.3, 1.6, HP, { text: 'RAD', col: 'yellow', blob: 'red' });
  GR('tag', -28.02, 1.9, -38.6, 3.4, 1.4, -HP, { text: 'PARK HERE', col: 'white' });
  GF('splat', 33, -2, 2.6, 2.6, 0.7, { col: 'orange', op: 0.85 });
  GF('splat', -40, 30, 2.2, 2.2, 2.0, { col: 'pink', op: 0.8 });

  // ---------- spawns ----------
  W.spawns.push(
    [-44, 0, -38, 1.6], [40, 0, -36, -1.6], [0, 0, -44, 0], [-20, 0, -31, 0], [20, 0, -31, 0],
    [-16, F2, -36, 3.14], [16, F2, -36, 3.14], [0, F2, -32, 3.14],
    [-12, 0, -14, -0.7], [12, 0, -14, 0.7], [0, 0, 2, 3.14], [-18, 0, 8, 2.4], [18, 0, 8, -2.4],
    [-44, 0, -24, 3.14], [-31, 0, 0, 1.6], [-44, 0, 26, 0], [-36, 0, 42, 0],
    [36, 0, -25, 3.14], [44, 0, 4, -1.6], [35, 0, 33, 0], [48, 0, 25, 0],
    [-10, 0, 36, 0], [10, 0, 36, 0], [0, BAL, 20, 3.14], [-16, 0, 25, 1.6], [16, 0, 25, -1.6],
    [0, 0, 43.7, 0], [-14, 0, 15, 0], [14, 0, 15, 0],
  );
  W.propPlaces = PROP_PLACES;
  W.hotspots = W.spawns.map(s => [s[0], s[1], s[2]]).concat([[0, 1.3, 9], [-23, 3.7, -8], [23, 3.7, 8], [45, TH, 37.5], [34, CH * 2, -19], [46, CH * 2, 15]]);
}

// ------------------------------------------------------------
//  spatial grid (xz) for solids + ramps
// ------------------------------------------------------------
function buildGrid() {
  const W = World, c = W.cell;
  const Bd = W.bounds, gx0 = Bd.x0 - 6, gz0 = Bd.z0 - 5, nx = Math.ceil((Bd.x1 - Bd.x0 + 12) / c), nz = Math.ceil((Bd.z1 - Bd.z0 + 10) / c);
  const cells = new Array(nx * nz);
  for (let i = 0; i < cells.length; i++) cells[i] = { s: [], r: [] };
  const add = (o, x0, z0, x1, z1, key) => {
    const i0 = clamp(Math.floor((x0 - gx0) / c), 0, nx - 1), i1 = clamp(Math.floor((x1 - gx0) / c), 0, nx - 1);
    const j0 = clamp(Math.floor((z0 - gz0) / c), 0, nz - 1), j1 = clamp(Math.floor((z1 - gz0) / c), 0, nz - 1);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells[j * nx + i][key].push(o);
  };
  W.solids.forEach(s => { if (s.y1 - s.y0 > 0.001) add(s, s.x0, s.z0, s.x1, s.z1, 's'); });
  W.ramps.forEach(r => add(r, r.x0, r.z0, r.x1, r.z1, 'r'));
  W.grid = { cells, nx, nz, gx0, gz0 };
}
const _qs = new Set(), _qr = new Set();
let _qStamp = 0;
function queryArea(x0, z0, x1, z1) {
  const g = World.grid, c = World.cell;
  _qStamp++;
  const outS = queryArea.s, outR = queryArea.r; outS.length = 0; outR.length = 0;
  const i0 = clamp(Math.floor((x0 - g.gx0) / c), 0, g.nx - 1), i1 = clamp(Math.floor((x1 - g.gx0) / c), 0, g.nx - 1);
  const j0 = clamp(Math.floor((z0 - g.gz0) / c), 0, g.nz - 1), j1 = clamp(Math.floor((z1 - g.gz0) / c), 0, g.nz - 1);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const cell = g.cells[j * g.nx + i];
    for (const s of cell.s) if (s._q !== _qStamp) { s._q = _qStamp; outS.push(s); }
    for (const r of cell.r) if (r._q !== _qStamp) { r._q = _qStamp; outR.push(r); }
  }
  return outS;
}
queryArea.s = []; queryArea.r = [];

function rampTop(r, x, z) {
  let t;
  if (r.axis === 'x') t = (clamp(x, r.x0, r.x1) - r.x0) / (r.x1 - r.x0);
  else t = (clamp(z, r.z0, r.z1) - r.z0) / (r.z1 - r.z0);
  return r.h0 + (r.h1 - r.h0) * t;
}

// highest walkable surface under a circle at (x,z) whose top <= maxY
function floorHeight(x, z, rad, maxY) {
  let best = -1e9;
  queryArea(x - rad, z - rad, x + rad, z + rad);
  for (const s of queryArea.s) {
    if (s.y1 > maxY) continue;
    if (x + rad < s.x0 || x - rad > s.x1 || z + rad < s.z0 || z - rad > s.z1) continue;
    if (s.y1 > best) best = s.y1;
  }
  for (const r of queryArea.r) {
    if (x < r.x0 - rad * 0.5 || x > r.x1 + rad * 0.5 || z < r.z0 - rad * 0.5 || z > r.z1 + rad * 0.5) continue;
    const h = rampTop(r, x, z);
    if (h <= maxY && h > best) best = h;
  }
  return best;
}

// Collide a vertical cylinder against the world horizontally. Mutates p (x,z) and v.
// feet = p.y, h = height, step = step-up allowance
function collideHorizontal(p, v, rad, h, step) {
  for (let iter = 0; iter < 3; iter++) {
    let hit = false;
    queryArea(p.x - rad - 0.1, p.z - rad - 0.1, p.x + rad + 0.1, p.z + rad + 0.1);
    for (const s of queryArea.s) {
      if (s.y1 <= p.y + step || s.y0 >= p.y + h) continue;
      if (pushCircleRect(p, v, rad, s.x0, s.z0, s.x1, s.z1)) hit = true;
    }
    for (const r of queryArea.r) {
      if (p.y >= r.yb + Math.max(r.h0, r.h1) || p.y + h <= r.yb) continue;
      // effective top at the closest point
      const cx = clamp(p.x, r.x0, r.x1), cz = clamp(p.z, r.z0, r.z1);
      const top = rampTop(r, cx, cz);
      if (top <= p.y + step) continue;
      if (pushCircleRect(p, v, rad, r.x0, r.z0, r.x1, r.z1)) hit = true;
    }
    if (!hit) break;
  }
}
function pushCircleRect(p, v, rad, x0, z0, x1, z1) {
  const cx = clamp(p.x, x0, x1), cz = clamp(p.z, z0, z1);
  let dx = p.x - cx, dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= rad * rad) return false;
  let nx, nz, pen;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = rad - d;
  } else {
    // centre inside rect: push out along min axis
    const l = p.x - x0, rr = x1 - p.x, b = p.z - z0, f = z1 - p.z;
    const m = Math.min(l, rr, b, f);
    if (m === l) { nx = -1; nz = 0; pen = l + rad; } else if (m === rr) { nx = 1; nz = 0; pen = rr + rad; }
    else if (m === b) { nx = 0; nz = -1; pen = b + rad; } else { nx = 0; nz = 1; pen = f + rad; }
  }
  p.x += nx * pen; p.z += nz * pen;
  const vn = v.x * nx + v.z * nz;
  if (vn < 0) { v.x -= vn * nx; v.z -= vn * nz; }
  return true;
}
// lowest ceiling above head
function ceilingHeight(x, z, rad, fromY) {
  let best = 1e9;
  queryArea(x - rad, z - rad, x + rad, z + rad);
  for (const s of queryArea.s) {
    if (s.y0 < fromY - 0.01) continue;
    if (x + rad <= s.x0 || x - rad >= s.x1 || z + rad <= s.z0 || z - rad >= s.z1) continue;
    if (s.y0 < best) best = s.y0;
  }
  return best;
}
// Is a cylinder free of solids?
function spaceFree(x, y, z, rad, h) {
  queryArea(x - rad, z - rad, x + rad, z + rad);
  for (const s of queryArea.s) {
    if (s.y1 <= y + 0.02 || s.y0 >= y + h) continue;
    const cx = clamp(x, s.x0, s.x1), cz = clamp(z, s.z0, s.z1);
    if ((x - cx) ** 2 + (z - cz) ** 2 < rad * rad) return false;
  }
  for (const r of queryArea.r) {
    if (x < r.x0 - rad || x > r.x1 + rad || z < r.z0 - rad || z > r.z1 + rad) continue;
    if (rampTop(r, x, z) > y + 0.3) return false;
  }
  return true;
}
// point inside any solid?
function pointSolid(x, y, z) {
  queryArea(x, z, x, z);
  for (const s of queryArea.s) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && z > s.z0 && z < s.z1) return s;
  for (const r of queryArea.r) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y > r.yb && y < rampTop(r, x, z)) return r;
  if (y < 0) return true;
  return null;
}

// ------------------------------------------------------------
//  raycast vs world.  returns {t, nx,ny,nz, mat} or null
// ------------------------------------------------------------
const _rayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
function rayWorld(ox, oy, oz, dx, dy, dz, maxT) {
  let best = maxT, hit = false, bnx = 0, bny = 0, bnz = 0, bmat = 0;
  // ground plane
  if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) { best = t; hit = true; bnx = 0; bny = 1; bnz = 0; bmat = MAT.dirt; } }
  // traverse grid cells along the ray (2D DDA), testing each solid once
  const g = World.grid, c = World.cell;
  _qStamp++;
  let cx = Math.floor((ox - g.gx0) / c), cz = Math.floor((oz - g.gz0) / c);
  const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
  const tDX = Math.abs(c / (dx || 1e-9)), tDZ = Math.abs(c / (dz || 1e-9));
  let tMX = dx !== 0 ? ((g.gx0 + (cx + (dx > 0 ? 1 : 0)) * c) - ox) / dx : 1e9;
  let tMZ = dz !== 0 ? ((g.gz0 + (cz + (dz > 0 ? 1 : 0)) * c) - oz) / dz : 1e9;
  let tCell = 0;
  for (let n = 0; n < 120; n++) {
    if (cx >= 0 && cx < g.nx && cz >= 0 && cz < g.nz) {
      const cell = g.cells[cz * g.nx + cx];
      for (const s of cell.s) {
        if (s._q === _qStamp) continue; s._q = _qStamp;
        // slab test
        let t0 = 0, t1 = best, nx = 0, ny = 0, nz = 0, ok = true;
        // X
        if (Math.abs(dx) < 1e-12) { if (ox < s.x0 || ox > s.x1) ok = false; }
        else { let a = (s.x0 - ox) / dx, b = (s.x1 - ox) / dx, sn = -1; if (a > b) { const tt = a; a = b; b = tt; sn = 1; } if (a > t0) { t0 = a; nx = sn; ny = 0; nz = 0; } if (b < t1) t1 = b; if (t0 > t1) ok = false; }
        if (ok) { if (Math.abs(dy) < 1e-12) { if (oy < s.y0 || oy > s.y1) ok = false; } else { let a = (s.y0 - oy) / dy, b = (s.y1 - oy) / dy, sn = -1; if (a > b) { const tt = a; a = b; b = tt; sn = 1; } if (a > t0) { t0 = a; nx = 0; ny = sn; nz = 0; } if (b < t1) t1 = b; if (t0 > t1) ok = false; } }
        if (ok) { if (Math.abs(dz) < 1e-12) { if (oz < s.z0 || oz > s.z1) ok = false; } else { let a = (s.z0 - oz) / dz, b = (s.z1 - oz) / dz, sn = -1; if (a > b) { const tt = a; a = b; b = tt; sn = 1; } if (a > t0) { t0 = a; nx = 0; ny = 0; nz = sn; } if (b < t1) t1 = b; if (t0 > t1) ok = false; } }
        if (ok && t0 > 0 && t0 < best) { best = t0; hit = true; bnx = nx; bny = ny; bnz = nz; bmat = s.mat; }
      }
      for (const r of cell.r) {
        if (r._q === _qStamp) continue; r._q = _qStamp;
        const res = rayRamp(r, ox, oy, oz, dx, dy, dz, best);
        if (res) { best = res.t; hit = true; bnx = res.nx; bny = res.ny; bnz = res.nz; bmat = r.mat; }
      }
    }
    // advance
    if (tMX < tMZ) { tCell = tMX; tMX += tDX; cx += stepX; } else { tCell = tMZ; tMZ += tDZ; cz += stepZ; }
    if (tCell > best) break;
    if ((cx < -1 && stepX < 0) || (cx > g.nx && stepX > 0) || (cz < -1 && stepZ < 0) || (cz > g.nz && stepZ > 0)) break;
  }
  if (World.movers && World.movers.length) { const mh = rayMovers(ox, oy, oz, dx, dy, dz, best); if (mh) { best = mh.t; hit = true; bnx = mh.nx; bny = mh.ny; bnz = mh.nz; bmat = mh.mat; } }
  if (!hit) return null;
  _rayHit.t = best; _rayHit.nx = bnx; _rayHit.ny = bny; _rayHit.nz = bnz; _rayHit.mat = bmat;
  return _rayHit;
}
// ray vs ramp (convex prism) via Cyrus-Beck clipping
function rayRamp(r, ox, oy, oz, dx, dy, dz, maxT) {
  if (!r.planes) {
    const pl = [];
    pl.push([-1, 0, 0, -r.x0], [1, 0, 0, r.x1], [0, 0, -1, -r.z0], [0, 0, 1, r.z1], [0, -1, 0, -r.yb]);
    // slope plane: y <= h0 + (u-u0)*k   =>  -k*u + y <= h0 - k*u0
    if (r.axis === 'x') { const k = (r.h1 - r.h0) / (r.x1 - r.x0); const L = Math.hypot(k, 1); pl.push([-k / L, 1 / L, 0, (r.h0 - k * r.x0) / L]); }
    else { const k = (r.h1 - r.h0) / (r.z1 - r.z0); const L = Math.hypot(k, 1); pl.push([0, 1 / L, -k / L, (r.h0 - k * r.z0) / L]); }
    r.planes = pl;
  }
  let t0 = 0, t1 = maxT, nx = 0, ny = 0, nz = 0;
  for (const p of r.planes) {
    const den = p[0] * dx + p[1] * dy + p[2] * dz;
    const dist = p[3] - (p[0] * ox + p[1] * oy + p[2] * oz);
    if (Math.abs(den) < 1e-12) { if (dist < 0) return null; continue; }
    const t = dist / den;
    if (den < 0) { if (t > t0) { t0 = t; nx = p[0]; ny = p[1]; nz = p[2]; } }
    else { if (t < t1) t1 = t; }
    if (t0 > t1) return null;
  }
  if (t0 <= 0 || t0 >= maxT) return null;
  return { t: t0, nx, ny, nz };
}
function lineOfSight(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz);
  if (L < 0.01) return true;
  return !rayWorld(ax, ay, az, dx / L, dy / L, dz / L, L - 0.05);
}
