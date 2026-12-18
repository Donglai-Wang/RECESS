// ============================================================
//  RECESS — map 3 "FUNLAND" : amusement park (游乐园), all modes
//   Attackers start at the ENTRANCE PLAZA (south), defenders under the FERRIS WHEEL (north).
//   Site A = CAROUSEL PLAZA (west).  Site B = CIRCUS BIG TOP (east).
//   Lanes: A-long through the BUMPER CARS · A-short via the FOOD COURT · MIDWAY (mid)
//          · B-short via the EAST LANE · B-tunnel through the HAUNTED HOUSE.
//   Toys: rideable carousel + Ferris wheel, bumper cars, trampolines, human cannonball, shooting gallery,
//         high striker, dunk tank, balloons, fortune machine, confetti cannons, haunted-house ghost, coaster, drop tower.
// ============================================================
const PKC = {
  pave: 0xeed8b4, pave2: 0xe2c79c, brick: 0xd9896a, path: 0xf6e7c8, grass: 0x7cc35b, grass2: 0x69b44e, dirt: 0xc9a46e, saw: 0xe8c27a,
  red: 0xe8413c, pink: 0xff5fa2, yel: 0xffd23f, orange: 0xff8c42, teal: 0x22c3b4, blue: 0x3a7bd5, sky: 0x6cc4ff, purple: 0x8e5bd9, lime: 0x9bd448,
  cream: 0xfff3dc, white: 0xf7f3ea, navy: 0x2a2f45, ink: 0x1d1b2a, wood: 0xc8955a, woodD: 0x8f5f36, metal: 0x9aa3ad, dark: 0x34323f,
  water: 0x4fc3e8, mint: 0x8fe3c8, plum: 0x5b3a7a, plumD: 0x3a2550, slime: 0x8fe04a, gold: 0xf2b630, rubber: 0x2f3340, plate: 0x6d7480,
};
// shared layout constants (used by collision, render and toys)
const PKL = {
  wheel: { x: 0, y: 14.2, z: -42, R: 11, hang: 2.6, n: 10, period: 48 },
  carousel: { x: -46, z: -14, r: 6.5, top: 0.45, period: 14, horses: 8, hr: 4.9 },
  tent: { x: 49, z: -15, a: 9, h: 4.4, apex: 13 },
  arena: { x0: -57, z0: 9, x1: -40, z1: 26 },
  striker: { x: 0, z: -5 },
  fortune: { x: 9.6, z: 7, ry: -Math.PI / 2 },
  dunk: { x: -18.5, z: 10 },
  gallery: { x: 18.6, z0: -7, z1: 1 },
  cannon: { x: 13, z: 31 },
  drop: { x: 46, z: -42, h: 27 },
};
MAPS.park = {
  id: 'park', name: 'FUNLAND', sub: 'Amusement park · carousel · circus big top · rides you can ride', atmos: 'park',
  bounds: { x0: -60, x1: 60, z0: -50, z1: 50 }, ownScenery: true,
  build: () => { buildPark(); pkRoofCaps(); }, render: g => parkRender(g), tick: dt => parkTick(dt), key: c => parkKey(c),
  shot: (ox, oy, oz, dx, dy, dz, t) => parkShot(ox, oy, oz, dx, dy, dz, t), melee: h => parkMelee(h),
  hostMsg: (m, p) => parkHostMsg(m, p), clientMsg: m => parkClientMsg(m), leave: () => { pkStopMusic(); for (const id of ['pkHint', 'pkCard']) { const h = document.getElementById(id); if (h) h.style.opacity = 0; } }, modes: ['df', 'ffa', 'ph', 'gg'],
};
// warm late-afternoon light for the park
ATMOS.park = { top: 0x3f6fc4, mid: 0xf6b88c, bot: 0xffe3bd, fog: 0xf1cba6, hemiS: 0xffe8d0, hemiG: 0x6f5f55, hemiI: 0.68, sun: 0xffc98e, sunI: 1.0, off: [-44, 40, 30], sunDir: [-0.66, 0.6, 0.45], clear: 0xf6b88c, cloud: 0xf6cdb0 };

// ---------------- layout helpers ----------------
const PKS = [];      // sign quads {k,x,y,z,w,h,ry,two}
const PKD = { lamps: [], trees: [], umbrellas: [], flowers: [], kiosks: [] };
const PKF = [];      // floor paints {t,x,y,z,s,ry,col} (drawn into the sign atlas)
function pkPaint(t, x, y, z, s, ry, col) { PKF.push({ t, x, y, z, s, ry: ry || 0, col: col || '#ffd23f' }); }
function pkSign(k, x, y, z, w, h, ry, two) { PKS.push({ k, x, y, z, w, h, ry: ry || 0, two: !!two }); }
// wall box helper (ground based)
function pkW(x0, z0, x1, z1, h, col, opts) { B(x0, 0, z0, x1, h, z1, col, opts); }
// staircase collision along a diagonal segment (visual is custom geometry)
function pkDiag(xa, za, xb, zb, y0, y1, mat) {
  const L = Math.hypot(xb - xa, zb - za), n = Math.ceil(L / 0.3), s = 0.21;
  for (let i = 0; i <= n; i++) { const x = lerp(xa, xb, i / n), z = lerp(za, zb, i / n); B(x - s, y0, z - s, x + s, y1, z + s, 0, { novis: true, mat: mat || 'concrete' }); }
}
// low rail / fence (collision + simple visual)
function pkRail(x0, z0, x1, z1, h, col) {
  B(x0, 0, z0, x1, h, z1, col, { mat: 'metal', top: PKC.yel });
}
// game / food booth facing 'e' or 'w' (open front with counter), flat walkable roof
function pkBooth(x0, z0, x1, z1, face, col, sign, stripe) {
  const H = 3.4, t = 0.3, bo = { top: PKC.cream, tex: 'wood', mat: 'wood' };
  const back = face === 'e' ? x0 : x1 - t, front = face === 'e' ? x1 : x0;
  B(back, 0, z0, back + t, H, z1, col, bo);                                // back wall
  B(Math.min(back, front), 0, z0, Math.max(back, front), H, z0 + t, col, bo);     // side walls
  B(Math.min(back, front), 0, z1 - t, Math.max(back, front), H, z1, col, bo);
  const cf = face === 'e' ? front - 0.6 : front;
  B(cf, 0, z0 + t, cf + 0.6, 1.1, z1 - t, PKC.cream, { tex: 'wood', mat: 'wood', top: PKC.woodD });    // counter
  const rx0 = Math.min(back, front) - 0.05, rx1 = Math.max(back, front) + 0.05, rc = stripe === PKC.white ? PKC.yel : (stripe || PKC.red);
  B(rx0, H, z0 - 0.05, rx1, H + 0.25, z1 + 0.05, PKC.cream, { top: pkMute(rc), tex: 'roof' });   // roof slab (textured, softer tint)
  // painted parapet trim + a vent so the walkable roof reads as a roof
  for (const [a, b2, c, d] of [[rx0, z0 - 0.05, rx1, z0 + 0.1], [rx0, z1 - 0.1, rx1, z1 + 0.05], [rx0, z0 - 0.05, rx0 + 0.15, z1 + 0.05], [rx1 - 0.15, z0 - 0.05, rx1, z1 + 0.05]]) B(a, H + 0.25, b2, c, H + 0.45, d, rc, { nocol: true, ao: false });
  B((rx0 + rx1) / 2 - 0.35, H + 0.25, (z0 + z1) / 2 - 0.35, (rx0 + rx1) / 2 + 0.35, H + 0.6, (z0 + z1) / 2 + 0.35, 0x9aa3ad, { tex: 'metal', mat: 'metal' });
  decal(Math.min(back, front) + t, z0 + t, Math.max(back, front) - t, z1 - t, PKC.woodD, 0.03);
  // striped awning over the counter (visual)
  const n = Math.max(2, Math.round((z1 - z0) / 0.9)), dz = (z1 - z0) / n, ax = face === 'e' ? front : front - 1.3;
  for (let i = 0; i < n; i++) B(ax, H - 0.55, z0 + i * dz, ax + 1.3, H - 0.25, z0 + (i + 1) * dz, i % 2 ? PKC.white : (stripe || PKC.red), { nocol: true, ao: false });
  if (sign) pkSign(sign, (front + (face === 'e' ? 1.31 : -1.31)), H + 0.65, (z0 + z1) / 2, Math.min(6, z1 - z0 - 0.6), 1.1, face === 'e' ? Math.PI / 2 : -Math.PI / 2);
}
// give every flat building top a textured roof cap + painted trim (no more giant single-colour planes)
function pkRoofCaps() {
  const caps = [];
  for (const b of World.vis) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    if (b.y1 < 2.6 || b.y1 - b.y0 < 0.2 || w * d < 5 || w < 1.5 || d < 1.5 || (b.tex && b.tex !== 'plain' && b.tex !== 'wood' && b.tex !== 'brick')) continue;
    if (b.y1 > 9) continue;
    caps.push(b);
  }
  for (const b of caps) {
    const c = b.top ?? b.col;
    B(b.x0 + 0.02, b.y1, b.z0 + 0.02, b.x1 - 0.02, b.y1 + 0.05, b.z1 - 0.02, pkMute(c), { tex: 'roof', nocol: true, ao: false });
    for (const [a, z0, x1, z1] of [[b.x0, b.z0, b.x1, b.z0 + 0.14], [b.x0, b.z1 - 0.14, b.x1, b.z1], [b.x0, b.z0, b.x0 + 0.14, b.z1], [b.x1 - 0.14, b.z0, b.x1, b.z1]]) B(a, b.y1, z0, x1, b.y1 + 0.18, z1, c, { nocol: true, ao: false });
  }
}
// roofs: keep the hue, drop the neon so big flat planes don't glare
function pkMute(c) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, m = (r + g + b) / 3; const k = 0.55, w = 0.92; return (Math.round((r * k + m * (1 - k)) * w) << 16) | (Math.round((g * k + m * (1 - k)) * w) << 8) | Math.round((b * k + m * (1 - k)) * w); }
function pkTree(x, z, s, h) { BC(x, z, 0.5, 0.5, 0, h || 2.6, PKC.woodD, { mat: 'wood' }); PKD.trees.push([x, (h || 2.6) + 0.4, z, s || 1]); }
function pkLamp(x, z, h) { BC(x, z, 0.3, 0.3, 0, h || 4.2, PKC.navy, { mat: 'metal' }); PKD.lamps.push([x, h || 4.2, z]); }
// planter with a tree / flowers (cover)
function pkPlanter(x, z, w, d, tree) {
  BC(x, z, w, d, 0, 0.9, PKC.brick, { top: 0x5a8f3a, tex: 'brick' });
  if (tree) PKD.trees.push([x, 3.3, z, 1.05]), BC(x, z, 0.4, 0.4, 0.9, 2.2, PKC.woodD, { nocol: true });
}

// ============================================================
//  BUILD (collision + boxes)
// ============================================================
function buildPark() {
  const W = World;
  PKS.length = 0; PKF.length = 0; for (const k in PKD) PKD[k].length = 0;
  // ---------- ground & perimeter ----------
  B(-200, -1.4, -200, 200, -0.3, 200, 0x6fae54, { nocol: true, ao: false, tex: 'grass' });
  B(-62, -1, -52, 62, 0, 52, PKC.grass, { ao: false, tex: 'grass' });
  const PH = 4.6;
  B(-60, 0, -50, -59, PH, 50, PKC.pink, { tex: 'wood', top: PKC.yel, mat: 'wood', novis: true });
  B(59, 0, -50, 60, PH, 50, PKC.pink, { tex: 'wood', top: PKC.yel, mat: 'wood', novis: true });
  B(-59, 0, -50, 59, PH, -49, PKC.pink, { tex: 'wood', top: PKC.yel, mat: 'wood', novis: true });
  B(-59, 0, 49, 59, PH, 50, PKC.pink, { tex: 'wood', top: PKC.yel, mat: 'wood', novis: true });
  // painted plank fence visual: alternating colour panels
  const fcols = [PKC.pink, PKC.teal, PKC.yel, PKC.blue, PKC.orange, PKC.purple];
  let fi = 0;
  for (let x = -60; x < 60; x += 4) { const c = fcols[fi++ % 6]; B(x, 0, -50, x + 4, PH, -49, c, { nocol: true, tex: 'wood', top: PKC.cream }); B(x, 0, 49, x + 4, PH, 50, c, { nocol: true, tex: 'wood', top: PKC.cream }); }
  for (let z = -49; z < 49; z += 4) { const c = fcols[fi++ % 6]; B(-60, 0, z, -59, PH, Math.min(49, z + 4), c, { nocol: true, tex: 'wood', top: PKC.cream }); B(59, 0, z, 60, PH, Math.min(49, z + 4), c, { nocol: true, tex: 'wood', top: PKC.cream }); }
  for (let x = -60; x <= 60; x += 8) { BC(x, -49.5, 1.0, 1.4, 0, PH + 0.6, PKC.cream, { nocol: true }); BC(x, 49.5, 1.0, 1.4, 0, PH + 0.6, PKC.cream, { nocol: true }); }
  for (let z = -42; z <= 42; z += 8) { BC(-59.5, z, 1.4, 1.0, 0, PH + 0.6, PKC.cream, { nocol: true }); BC(59.5, z, 1.4, 1.0, 0, PH + 0.6, PKC.cream, { nocol: true }); }

  // ---------- ground surfaces ----------
  decal(-59, -34, -36, 6, PKC.pave, 0.02);              // carousel plaza
  decal(-36, -34, -22, 3, PKC.pave2, 0.02);             // A connector
  decal(-22, -49, 22, -12, PKC.pave2, 0.02);            // ferris plaza + DEF spawn
  decal(-22, -12, 22, 22, 0xe7c897, 0.02);              // midway
  decal(-15, -12, 15, 22, 0xf1b98a, 0.022);            // boulevard
  decal(-2.2, -12, 2.2, 22, 0x2ec4b6, 0.024); decal(-1.6, -12, 1.6, 22, 0x5fd8cc, 0.026);   // teal stripe down the middle
  for (let z = -9; z <= 21; z += 6) if (z < 0 || z > 14) pkPaint('★', 0, 0, z, 2.0, 0);
  decal(-22, 22, 22, 37, PKC.pave, 0.02);               // entrance square
  decal(-36, 3, -22, 37, PKC.pave2, 0.02);              // food court
  decal(-59, 27, -36, 37, PKC.dirt, 0.02);              // west service yard
  decal(22, -34, 36, 37, PKC.pave2, 0.02);              // B connector + east lane
  decal(36, -34, 59, 8, PKC.saw, 0.02);                 // circus yard (sawdust)
  decal(-32, 38, 32, 49, PKC.pave, 0.02);               // spawn plaza
  // paving accents: brick bands across the midway + rings around the plazas
  for (let z = -10; z <= 20; z += 6) decal(-15, z, 15, z + 0.5, PKC.brick, 0.026);
  for (let x = -12; x <= 12; x += 6) decal(x - 0.25, 22.5, x + 0.25, 36.5, PKC.brick, 0.026);
  decal(-30, 40.5, 30, 41, PKC.brick, 0.026); decal(-30, 46.5, 30, 47, PKC.brick, 0.026);

  // ======================================================
  //  SOUTH — gate wall & attacker spawn plaza
  // ======================================================
  const GW = 4.4, gwo = { top: PKC.cream, tex: 'brick' };
  // gate wall z 37..38 across the park, openings: W service [-30,-24], turnstiles [-14,-10] [10,14], main arch [-5,5], E service [24,30]
  const gsegs = [[-59, -30], [-24, -5], [5, 24], [30, 59]];
  for (const [a, b] of gsegs) B(a, 0, 37, b, GW, 38, PKC.red, gwo);
  B(-5, GW + 2.6, 36.8, 5, GW + 3.2, 38.2, PKC.yel, { nocol: true });                        // arch lintel (high)
  BC(-6.2, 37.5, 2.4, 2.4, 0, 10, PKC.purple, { top: PKC.yel, tex: 'brick' });                 // arch towers
  BC(6.2, 37.5, 2.4, 2.4, 0, 10, PKC.purple, { top: PKC.yel, tex: 'brick' });
  BC(-6.2, 37.5, 2.8, 2.8, 10, 0.5, PKC.yel, { nocol: true }); BC(6.2, 37.5, 2.8, 2.8, 10, 0.5, PKC.yel, { nocol: true });
  pkSign('gate', 0, 8.6, 38.35, 12.4, 3.1, 0); pkSign('gate', 0, 8.6, 36.65, 12.4, 3.1, Math.PI);
  // service gate posts + turnstile booths
  for (const x of [-30, -24, 24, 30]) BC(x, 37.5, 1.2, 1.2, 0, 5.4, PKC.yel, { top: PKC.red });
  pkSign('staff', -27, 5.0, 38.1, 3.6, 0.9, 0); pkSign('staff', 27, 5.0, 38.1, 3.6, 0.9, 0);
  for (const s of [-1, 1]) {                                                                 // ticket booths in the wall
    BC(s * 7.5, 39.6, 2.6, 3.2, 0, 2.9, PKC.teal, { top: PKC.cream, tex: 'wood', mat: 'wood' });
    BC(s * 7.5, 39.6, 3.0, 3.6, 2.9, 0.35, PKC.red, { nocol: true });
    BC(s * 7.5, 41.22, 1.6, 0.06, 1.1, 1.0, 0x2f3f52, { nocol: true });
    pkSign('tickets', s * 7.5, 2.45, 41.25, 2.2, 0.62, 0);
  }
  // spawn plaza sides
  B(-33, 0, 38, -32, GW, 49, PKC.red, gwo); B(32, 0, 38, 33, GW, 49, PKC.red, gwo);
  // spawn cover: parked ice-cream truck, planters, benches
  BC(-19, 44.5, 2.4, 5.6, 0, 2.8, PKC.white, { mat: 'metal', novis: true });
  BC(19, 45, 5.6, 2.2, 0, 1.0, PKC.brick, { top: 0x5a8f3a, tex: 'brick' });
  pkPlanter(-8, 45, 3.2, 1.4, false); pkPlanter(8, 45, 3.2, 1.4, false);
  for (const x of [-26, 26]) pkTree(x, 46.5, 1.2);
  pkLamp(-14, 41.5); pkLamp(14, 41.5); pkLamp(-28, 41.5); pkLamp(28, 41.5);
  pkPaint('ATK', 0, 0, 44.5, 6, 0, '#ffb067');

  // ======================================================
  //  ENTRANCE SQUARE (z 22..37)
  // ======================================================
  // mascot fountain (round basin approximated by a cross of boxes) + statue
  BC(0, 30, 7.0, 3.2, 0, 0.75, PKC.cream, { novis: true }); BC(0, 30, 3.2, 7.0, 0, 0.75, PKC.cream, { novis: true });
  BC(0, 30, 5.6, 5.6, 0, 0.75, PKC.cream, { top: PKC.cream, novis: true });
  BC(0, 30, 1.6, 1.6, 0.75, 1.4, PKC.pink, { novis: true });
  // balloon cart (west) & human cannonball (east)
  BC(-12, 28, 2.0, 1.2, 0, 1.0, PKC.yel, { mat: 'wood', top: PKC.red });
  BC(PKL.cannon.x, PKL.cannon.z + 1.6, 3.2, 1.8, 0, 0.5, PKC.navy, { mat: 'metal', top: PKC.yel });   // launch platform (pad)
  BC(PKL.cannon.x - 1.8, PKL.cannon.z + 1.6, 0.4, 1.8, 0, 1.0, PKC.navy, { mat: 'metal' });
  BC(PKL.cannon.x + 1.8, PKL.cannon.z + 1.6, 0.4, 1.8, 0, 1.0, PKC.navy, { mat: 'metal' });
  pkSign('cannon', PKL.cannon.x, 1.6, PKL.cannon.z + 3.0, 3.8, 0.95, 0);
  for (const [x, z] of [[-17, 25], [17, 25]]) pkPlanter(x, z, 1.6, 4.0, true);
  for (const [x, z] of [[-8, 25], [8, 25]]) BC(x, z, 2.4, 0.6, 0, 0.5, PKC.wood, { mat: 'wood', tex: 'wood' });
  pkLamp(-20, 34); pkLamp(20, 34); pkLamp(-20, 23); pkLamp(20, 23);
  pkPaint('★', 0, 0, 25, 3.4, 0);
  for (const [x, z, t, ry] of [[-9, 23.2, 'A ←', 0], [9, 23.2, 'B →', 0], [-29, 5.2, 'A ↑', 0], [29, 5.2, 'B ↑', 0], [-14, -31, 'A →', Math.PI], [14, -31, '← B', Math.PI], [-50, 10.5, 'A ↑', 0], [51.5, 10.6, 'B ↑', 0]]) pkPaint(t, x, 0, z, 3.4, ry, '#fff3dc');

  // ======================================================
  //  MIDWAY (z -12..22) — booth rows + boulevard
  // ======================================================
  pkBooth(-22, -8, -15, -2.5, 'e', PKC.blue, 'balloon', PKC.yel);
  pkBooth(-22, -2.5, -15, 2, 'e', PKC.purple, 'prize', PKC.pink);
  pkBooth(-22, 6, -15, 14, 'e', PKC.teal, 'dunk', PKC.red);
  pkBooth(-22, 14, -15, 22, 'e', PKC.orange, 'rings', PKC.white);
  pkBooth(15, -8, 22, 2, 'w', PKC.red, 'shoot', PKC.yel);
  pkBooth(15, 6, 22, 14, 'w', PKC.pink, 'bottles', PKC.teal);
  pkBooth(15, 14, 22, 22, 'w', PKC.yel, 'hotdog', PKC.red);
  // high striker
  BC(PKL.striker.x, PKL.striker.z, 2.2, 2.2, 0, 0.3, PKC.navy, { mat: 'metal', top: PKC.red });
  BC(PKL.striker.x, PKL.striker.z - 0.6, 0.7, 0.5, 0.3, 7.6, PKC.white, { mat: 'wood', top: PKC.red });
  // cotton candy kiosk, fortune machine
  BC(-9.6, 7, 2.8, 2.8, 0, 2.6, PKC.pink, { top: PKC.white, tex: 'wood', mat: 'wood' });
  // central prize island (back-to-back booths) breaks the long spawn→mid sightline
  pkBooth(-4.2, 1, 0, 13, 'w', PKC.sky, 'sweets', PKC.pink);
  pkBooth(0, 1, 4.2, 13, 'e', PKC.lime, 'lucky', PKC.purple);
  BC(PKL.fortune.x, PKL.fortune.z, 1.0, 1.4, 0, 2.3, PKC.plum, { mat: 'wood', top: PKC.gold });
  // planters / benches / trampolines on the boulevard
  for (const [x, z] of [[-10, 15], [10, 15]]) pkPlanter(x, z, 1.4, 3.2, true);
  for (const [x, z, c] of [[-10.5, -4, PKC.orange], [10.5, -4, PKC.teal]]) { BC(x, z, 2.4, 2.4, 0, 2.6, c, { top: PKC.cream, tex: 'wood', mat: 'wood' }); PKD.kiosks.push([x, z, c]); pkSign('tickets', x, 2.1, z + 1.23, 2.0, 0.56, 0); pkSign('tickets', x, 2.1, z - 1.23, 2.0, 0.56, Math.PI); }
  BC(0, 19, 4.0, 0.6, 0, 0.5, PKC.wood, { mat: 'wood', tex: 'wood' });
  BC(0, 15.2, 4.4, 1.2, 0, 0.9, PKC.brick, { top: 0x5a8f3a, tex: 'brick' }); PKD.flowers.push([0, 15.2, 4.4, 1.2]);
  for (const x of [-14.2, 14.2]) for (const z of [-11, 4, 21]) pkLamp(x, z, 4.6);
  pkPaint('MID', 0, 0, -1, 4.2, 0, '#fff3dc');

  // ======================================================
  //  FOOD COURT (x -36..-22, z 3..37) & A-short / A connector
  // ======================================================
  B(-36, 0, 2.2, -31, 3.0, 3, PKC.cream, { top: PKC.red, tex: 'brick' });                     // wall between food court and A-short (opening x -31..-27)
  B(-27, 0, 2.2, -22, 3.0, 3, PKC.cream, { top: PKC.red, tex: 'brick' });
  BC(-30, 31, 3.6, 2.2, 0, 2.4, PKC.red, { top: PKC.yel, mat: 'metal' });                     // hot dog wagon
  BC(-31, 18.5, 3.0, 3.0, 0, 2.7, PKC.sky, { top: PKC.white, tex: 'wood', mat: 'wood' });     // ice cream kiosk
  BC(-26.5, 9, 3.2, 2.4, 0, 2.6, PKC.yel, { top: PKC.red, tex: 'wood', mat: 'wood' });        // popcorn stand
  for (const [x, z] of [[-25, 26.5], [-34, 25], [-25.5, 15], [-34, 10], [-33.5, 34.5]]) {   // picnic tables + umbrellas
    BC(x, z, 1.0, 2.0, 0, 0.76, PKC.wood, { mat: 'wood', tex: 'wood' });
    BC(x - 0.85, z, 0.35, 2.0, 0, 0.45, PKC.wood, { mat: 'wood', nocol: true }); BC(x + 0.85, z, 0.35, 2.0, 0, 0.45, PKC.wood, { mat: 'wood', nocol: true });
    PKD.umbrellas.push([x, z]);
  }
  pkSign('food', -29, 3.9, 37.0 - 0.05, 4.6, 1.0, Math.PI);
  pkLamp(-23, 33); pkLamp(-23, 6); pkLamp(-35, 20);
  // restroom block splits the A connector into a north and a south passage
  B(-34, 0, -24, -24, 4.2, -10, PKC.mint, { top: PKC.cream, tex: 'brick' });
  B(-34.15, 3.6, -24.15, -23.85, 4.2, -9.85, PKC.teal, { nocol: true });
  pkSign('wc', -29, 2.9, -9.83, 4.0, 0.9, 0); pkSign('wc', -29, 2.9, -24.17, 4.0, 0.9, Math.PI);
  pkPlanter(-29, -4, 3.2, 1.3, false);
  B(-36, 0, -34, -22, 3.6, -33.4, PKC.cream, { tex: 'brick', top: PKC.red });                // north boundary of the A connector (coaster yard behind)

  // ======================================================
  //  SITE A — CAROUSEL PLAZA (x -59..-36, z -34..6)
  // ======================================================
  const C = PKL.carousel;
  BC(C.x, C.z, 2.0, 2.0, 0, 6.2, PKC.gold, { novis: true, mat: 'metal' });                  // centre column (visual is the rotating mesh)
  B(-59, 0, -34.6, -36, 3.6, -34, PKC.cream, { tex: 'brick', top: PKC.red });                  // north boundary (coaster yard behind)
  // bandstand / gazebo (raised, NW)
  B(-58, 0, -32.5, -51, 1.2, -25.5, PKC.white, { tex: 'wood', mat: 'wood', top: PKC.woodD });
  RAMP(-51, -30.5, -48.6, -27.5, 0, 1.2, 'x', -1, PKC.white, { steps: true, tex: 'wood', mat: 'wood', top: PKC.woodD });
  for (const [x, z] of [[-57.6, -32.1], [-51.4, -32.1], [-57.6, -25.9], [-51.4, -25.9]]) BC(x, z, 0.35, 0.35, 1.2, 3.0, PKC.white, { mat: 'wood' });
  B(-57.8, 1.2, -32.3, -51.2, 2.15, -32.1, PKC.white, { mat: 'wood' });                     // railings
  B(-57.8, 1.2, -32.3, -57.6, 2.15, -25.7, PKC.white, { mat: 'wood' });
  B(-57.8, 1.2, -25.9, -51.2, 2.15, -25.7, PKC.white, { mat: 'wood' });
  B(-51.4, 1.2, -32.3, -51.2, 2.15, -30.6, PKC.white, { mat: 'wood' });
  B(-51.4, 1.2, -27.4, -51.2, 2.15, -25.7, PKC.white, { mat: 'wood' });
  // popcorn stall + ticket booth + flower beds + benches
  BC(-40, -30, 3.0, 2.2, 0, 2.6, PKC.red, { top: PKC.yel, tex: 'wood', mat: 'wood' });
  BC(-55.5, -14, 1.8, 2.2, 0, 2.6, PKC.teal, { top: PKC.cream, tex: 'wood', mat: 'wood' });
  BC(-55.5, -14, 2.2, 2.6, 2.6, 0.3, PKC.red, { nocol: true });
  pkSign('carousel', -55.5 + 0.92, 3.3, -14, 2.2, 0.55, Math.PI / 2);
  for (const [x, z, w, d] of [[-38.5, -20, 1.4, 4.2], [-38.5, -6, 1.4, 4.2], [-56.5, -2, 4.0, 1.4], [-46, -29.5, 4.4, 1.4], [-46, 1.5, 4.4, 1.4]]) pkPlanter(x, z, w, d, Math.random() < 0.5);
  for (const [x, z] of [[-53, -6], [-39.5, -13]]) BC(x, z, 0.6, 2.2, 0, 0.5, PKC.wood, { mat: 'wood', tex: 'wood' });
  pkLamp(-52, -21); pkLamp(-40, -21); pkLamp(-52, -7); pkLamp(-40, -7);
  pkTree(-57, -10, 1.2); pkTree(-37.5, -32.5, 1.1);
  pkPaint('A', -46, 0, -4.5, 3.6, 0);
  pkPaint('A', -54.6, 1.2, -29, 2.8, 0);

  // ======================================================
  //  BUMPER CARS (x -59..-37, z 6..27) + west service yard (z 27..37)
  // ======================================================
  const bwo = { top: PKC.yel, tex: 'brick' };
  B(-59, 0, 6, -53, 3.6, 7, PKC.blue, bwo); B(-47, 0, 6, -36, 3.6, 7, PKC.blue, bwo);          // north wall, A-long opening x -53..-47
  B(-38, 0, 7, -37, 3.6, 11, PKC.blue, bwo); B(-38, 0, 15, -37, 3.6, 27, PKC.blue, bwo);       // east wall, opening z 11..15 (food court)
  B(-59, 0, 27, -45, 3.6, 28, PKC.blue, bwo); B(-41, 0, 27, -37, 3.6, 28, PKC.blue, bwo);      // south wall, opening x -45..-41 (service yard)
  B(-36.1, 0, 3, -36, 0.01, 6, 0, { novis: true, nocol: true });
  // rubber rail around the driving floor (gaps at the entrances)
  const ar = PKL.arena, rh = 0.8, ro = { mat: 'metal', top: PKC.rubber };
  B(ar.x0 - 0.4, 0, ar.z0 - 0.4, -52, rh, ar.z0, PKC.rubber, ro); B(-48, 0, ar.z0 - 0.4, ar.x1 + 0.4, rh, ar.z0, PKC.rubber, ro);
  B(ar.x0 - 0.4, 0, ar.z1, -46, rh, ar.z1 + 0.4, PKC.rubber, ro); B(-42, 0, ar.z1, ar.x1 + 0.4, rh, ar.z1 + 0.4, PKC.rubber, ro);
  B(ar.x0 - 0.4, 0, ar.z0, ar.x0, rh, ar.z1, PKC.rubber, ro);
  B(ar.x1, 0, ar.z0, ar.x1 + 0.4, rh, 11.5, PKC.rubber, ro); B(ar.x1, 0, 14.5, ar.x1 + 0.4, rh, ar.z1, PKC.rubber, ro);
  decal(ar.x0, ar.z0, ar.x1, ar.z1, PKC.plate, 0.03);
  // DJ / control booth island (raised) in the middle of the track
  B(-51, 0, 15.5, -46, 2.0, 19.5, PKC.purple, { top: PKC.plate, tex: 'metal', mat: 'metal' });
  RAMP(-51, 19.5, -49, 22.2, 0, 2.0, 'z', -1, PKC.purple, { steps: true, tex: 'metal', mat: 'metal', top: PKC.plate });
  B(-51, 2.0, 15.5, -46, 3.0, 15.7, PKC.yel, { mat: 'metal' }); B(-46.2, 2.0, 15.5, -46, 3.0, 19.5, PKC.yel, { mat: 'metal' }); B(-51, 2.0, 15.5, -50.8, 3.0, 19.5, PKC.yel, { mat: 'metal' });
  B(-49, 2.0, 19.3, -46, 3.0, 19.5, PKC.yel, { mat: 'metal' });
  // pavilion posts (roof is decor)
  for (const x of [-58.4, -47.5, -37.6]) for (const z of [7.6, 26.4]) BC(x, z, 0.5, 0.5, 0, 5.6, PKC.yel, { mat: 'metal' });
  pkSign('bumper', -44, 4.4, 6.0 - 0.04, 5.0, 1.0, Math.PI); pkSign('bumper', -48, 4.4, 28.04, 5.0, 1.0, 0);
  // service yard: generators, crates, a parked trailer
  B(-58, 0, 31, -50, 2.6, 34, PKC.white, { mat: 'metal', top: PKC.teal, tex: 'metal' });
  BC(-45, 33.5, 2.4, 1.4, 0, 1.6, 0xf0a04b, { mat: 'metal', tex: 'metal' });
  BC(-40, 30, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' }); BC(-40.2, 31.3, 1.2, 1.2, 0, 1.2, PKC.woodD, { mat: 'wood', tex: 'wood' });
  pkLamp(-36.5, 29);

  // ======================================================
  //  FERRIS PLAZA + DEF SPAWN (x -22..22, z -49..-12)
  // ======================================================
  const Wl = PKL.wheel;
  B(-23, 0, -49, -22, 3.6, -33.4, PKC.cream, { tex: 'brick', top: PKC.red });                // west/east fences of the spawn (corners are ride yards)
  B(22, 0, -49, 23, 3.6, -33.4, PKC.cream, { tex: 'brick', top: PKC.red });
  // A-frame feet + axle stands
  for (const zf of [Wl.z - 2.2, Wl.z + 2.2]) for (const s of [-1, 1]) { BC(Wl.x + s * 7.6, zf, 1.0, 1.0, 0, 1.0, PKC.navy, { mat: 'metal' }); BC(Wl.x + s * 6.9, zf, 0.6, 0.6, 1.0, 2.6, PKC.yel, { mat: 'metal', novis: true }); }
  // boarding platform + steps
  B(-3.5, 0, Wl.z + 1.25, 3.5, 0.6, Wl.z + 4.2, PKC.white, { tex: 'wood', mat: 'wood', top: PKC.red });
  RAMP(-1.6, Wl.z + 4.2, 1.6, Wl.z + 6.0, 0, 0.6, 'z', -1, PKC.white, { steps: true, tex: 'wood', mat: 'wood', top: PKC.red });
  // fence under the wheel
  pkRail(-9.5, Wl.z - 3.4, -3.5, Wl.z - 3.2, 1.05, PKC.navy); pkRail(3.5, Wl.z - 3.4, 9.5, Wl.z - 3.2, 1.05, PKC.navy);
  pkRail(-9.5, Wl.z - 3.4, -9.3, Wl.z + 2.4, 1.05, PKC.navy); pkRail(9.3, Wl.z - 3.4, 9.5, Wl.z + 2.4, 1.05, PKC.navy);
  pkRail(-9.5, Wl.z + 2.4, -3.5, Wl.z + 2.6, 1.05, PKC.navy); pkRail(3.5, Wl.z + 2.4, 9.5, Wl.z + 2.6, 1.05, PKC.navy);
  pkRail(-3.7, Wl.z - 3.4, 3.7, Wl.z - 3.2, 1.05, PKC.navy);
  // queue rails (zig-zag low cover) south of the platform
  pkRail(-8, -36.0, -2.2, -35.8, 1.0, PKC.yel); pkRail(2.2, -36.0, 8, -35.8, 1.0, PKC.yel);
  pkRail(-8, -36.0, -7.8, -33.6, 1.0, PKC.yel); pkRail(7.8, -36.0, 8, -33.6, 1.0, PKC.yel);
  // spawn: staff trailers + crates
  B(-20, 0, -48.5, -12, 2.8, -45.5, PKC.white, { mat: 'metal', top: PKC.blue, tex: 'metal' });
  B(12, 0, -48.5, 20, 2.8, -45.5, PKC.white, { mat: 'metal', top: PKC.red, tex: 'metal' });
  BC(-18.5, -38, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' }); BC(18.5, -38.5, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' });
  pkPaint('DEF', 0, 0, -46.5, 4.8, Math.PI, '#7fb2ff');
  // plaza cover
  BC(-12, -24, 2.4, 2.4, 0, 2.6, PKC.yel, { top: PKC.red, tex: 'wood', mat: 'wood' });       // ticket booth
  BC(-12, -24, 2.8, 2.8, 2.6, 0.3, PKC.red, { nocol: true });
  BC(12, -22, 3.0, 0.4, 0, 2.2, PKC.sky, { mat: 'wood', tex: 'wood' });                     // photo cut-out board
  for (const [x, z] of [[-17, -17], [17, -17]]) pkPlanter(x, z, 1.4, 3.2, true);
  BC(0, -21, 5.0, 2.8, 0, 2.8, PKC.purple, { top: PKC.cream, tex: 'wood', mat: 'wood' });      // souvenir kiosk (breaks the mid→spawn sightline)
  PKD.kiosks.push([0, -21, PKC.purple, 5.0, 2.8]); pkSign('souvenir', 0, 2.2, -19.57, 4.2, 0.9, 0); pkSign('souvenir', 0, 2.2, -22.43, 4.2, 0.9, Math.PI);
  BC(0, -14.5, 2.6, 0.6, 0, 0.5, PKC.wood, { mat: 'wood', tex: 'wood' });
  for (const x of [-20.5, 20.5]) for (const z of [-30, -15]) pkLamp(x, z, 4.6);

  // ======================================================
  //  EAST LANE + B connector (x 22..36)
  // ======================================================
  B(22, 0, 2.2, 27, 3.0, 3, PKC.cream, { top: PKC.red, tex: 'brick' }); B(31, 0, 2.2, 36, 3.0, 3, PKC.cream, { top: PKC.red, tex: 'brick' });
  B(24, 0, -24, 34, 4.6, -10, PKC.navy, { top: PKC.purple, tex: 'brick' });                  // ARCADE block
  B(23.85, 3.9, -24.15, 34.15, 4.6, -9.85, PKC.pink, { nocol: true });
  pkSign('arcade', 29, 3.2, -9.83, 5.0, 1.1, 0); pkSign('arcade', 29, 3.2, -24.17, 5.0, 1.1, Math.PI);
  B(22, 0, -34, 59, 3.6, -33.4, PKC.cream, { tex: 'brick', top: PKC.red });                  // north boundary (drop-tower yard behind)
  pkPlanter(29, -4, 3.2, 1.3, false);
  // little park train (static cover) in the east lane
  BC(28.5, 27, 2.0, 4.0, 0, 2.2, PKC.red, { mat: 'metal', novis: true });
  BC(28.5, 21, 2.0, 4.6, 0, 1.3, PKC.yel, { mat: 'metal', novis: true });
  BC(28.5, 15.4, 2.0, 4.6, 0, 1.3, PKC.teal, { mat: 'metal', novis: true });
  BC(28.5, 9.8, 2.0, 4.6, 0, 1.3, PKC.pink, { mat: 'metal', novis: true });
  BC(33.5, 33, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' }); BC(24.5, 6.5, 1.3, 1.3, 0, 1.0, 0x3a6fd8, { mat: 'metal' });
  pkLamp(23, 33); pkLamp(35, 18); pkLamp(23, 6);

  // ======================================================
  //  HAUNTED HOUSE (x 37..59, z 8..34) — B tunnel
  // ======================================================
  const hh = { x0: 37, z0: 8, x1: 59, z1: 34 }, HH = 5.0, ht = 0.5, ho = { top: PKC.plumD, tex: 'brick' };
  wallZ(hh.z0, hh.z1, hh.x0, hh.x0 + ht, 0, HH, PKC.plum, [door(28, 3.2, 3.2), door(12, 2.8, 3.0)], ho);     // west facade (front door z 26.4..29.6, side exit z 10.6..13.4)
  wallX(hh.x0, hh.x1, hh.z0, hh.z0 + ht, 0, HH, PKC.plum, [door(51.5, 3.2, 3.2)], ho);                       // north wall (exit to B yard)
  B(hh.x0, 0, hh.z1 - ht, hh.x1, HH, hh.z1, PKC.plum, ho);
  B(hh.x0, HH, hh.z0, hh.x1, HH + 0.4, hh.z1, PKC.plumD, { top: PKC.dark });                                 // roof slab
  // interior walls (dark)
  const hi = { top: PKC.plumD, tex: 'brick' }, HD = 0x5e4479;
  wallX(hh.x0 + ht, 50, 21.5, 22, 0, HH, HD, [door(42, 2.6, 2.9)], hi);              // foyer / mirror room
  wallZ(22, hh.z1 - ht, 46, 46.5, 0, HH, HD, [door(25.5, 2.6, 2.9)], hi);            // foyer / east hall
  wallX(50, hh.x1, 21.5, 22, 0, HH, HD, [door(55, 3.0, 2.9)], hi);                   // east hall / coffin hall
  wallZ(hh.z0 + ht, 21.5, 46, 46.5, 0, HH, HD, [door(16, 2.6, 2.9)], hi);            // mirror room / coffin hall
  decal(hh.x0 + ht, hh.z0 + ht, hh.x1, hh.z1 - ht, 0x4d6249, 0.03);
  // coffins (cover) + cauldron
  BC(52, 15, 1.0, 2.4, 0, 0.9, 0x4a2c1e, { mat: 'wood', tex: 'wood' }); BC(55.5, 12, 2.4, 1.0, 0, 0.9, 0x4a2c1e, { mat: 'wood', tex: 'wood' });
  BC(57.8, 27, 1.0, 0.8, 0, 2.3, 0x4a2c1e, { mat: 'wood', tex: 'wood' });
  BC(41, 15, 1.4, 1.4, 0, 0.9, 0x23252b, { mat: 'metal' });
  BC(41.5, 30.5, 2.4, 1.0, 0, 0.9, 0x4a2c1e, { mat: 'wood', tex: 'wood' });
  // facade decor: crooked tower (SW corner) + spooky sign
  BC(39, 32, 4.0, 4.0, HH, 5.5, PKC.plum, { nocol: true, tex: 'brick', top: PKC.plumD });
  pkSign('haunted', hh.x0 - 0.06, 4.1, 28, 6.0, 1.7, -Math.PI / 2);
  pkSign('boo', 59 - 0.6, 3.2, 18, 2.4, 1.2, -Math.PI / 2);

  // ======================================================
  //  SITE B — CIRCUS BIG TOP (tent centre 49,-15) + yard
  // ======================================================
  const T = PKL.tent, a = T.a, sd = a * Math.tan(Math.PI / 8), wt = 0.35, TH = T.h;
  const to = { novis: true, mat: 'wood' };
  // axis-aligned walls with door gaps (N, W, S), east closed
  B(T.x - sd, 0, T.z - a - wt, T.x - 2, TH, T.z - a + wt, 0, to); B(T.x + 2, 0, T.z - a - wt, T.x + sd, TH, T.z - a + wt, 0, to);
  B(T.x - sd, 0, T.z + a - wt, T.x - 2, TH, T.z + a + wt, 0, to); B(T.x + 2, 0, T.z + a - wt, T.x + sd, TH, T.z + a + wt, 0, to);
  B(T.x - a - wt, 0, T.z - sd, T.x - a + wt, TH, T.z - 2, 0, to); B(T.x - a - wt, 0, T.z + 2, T.x - a + wt, TH, T.z + sd, 0, to);
  B(T.x + a - wt, 0, T.z - sd, T.x + a + wt, TH, T.z + sd, 0, to);
  // diagonal walls (staircase collision)
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pkDiag(T.x + sx * sd, T.z + sz * a, T.x + sx * a, T.z + sz * sd, 0, TH, 'wood');
  BC(T.x, T.z, 0.7, 0.7, 0, T.apex, PKC.red, { novis: true, mat: 'wood' });                  // centre pole
  decal(T.x - a + 0.4, T.z - a + 0.4, T.x + a - 0.4, T.z + a - 0.4, 0xb78c5a, 0.025);         // tent floor
  // circus drums (cover) in the ring, crates, bleachers (east)
  for (const [x, z] of [[T.x - 2.8, T.z - 1.2], [T.x + 2.4, T.z + 2.2], [T.x + 1.2, T.z - 3.2]]) BC(x, z, 1.3, 1.3, 0, 1.0, PKC.red, { mat: 'wood', top: PKC.yel, novis: true });
  BC(T.x - 5.8, T.z + 5.2, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' }); BC(T.x - 4.6, T.z + 5.8, 1.1, 1.1, 0, 1.1, PKC.woodD, { mat: 'wood', tex: 'wood' });
  BC(T.x - 5.6, T.z - 5.6, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' });
  const bx = T.x + a - wt;
  B(bx - 3.0, 0, T.z - sd + 0.4, bx, 0.5, T.z + sd - 0.4, PKC.blue, { mat: 'wood', tex: 'wood', top: PKC.yel });
  B(bx - 2.0, 0, T.z - sd + 0.4, bx, 1.0, T.z + sd - 0.4, PKC.blue, { mat: 'wood', tex: 'wood', top: PKC.red });
  B(bx - 1.0, 0, T.z - sd + 0.4, bx, 1.5, T.z + sd - 0.4, PKC.blue, { mat: 'wood', tex: 'wood', top: PKC.yel });
  // confetti cannons (decor + small collision)
  for (const s of [-1, 1]) BC(T.x - 4.2, T.z + s * 3.6, 1.2, 0.9, 0, 0.8, PKC.navy, { mat: 'metal', novis: true });
  pkSign('circus', T.x, TH + 1.2, T.z + a + 0.75, 5.2, 1.3, 0);
  pkSign('circus', T.x - a - 0.75, TH + 1.2, T.z, 5.2, 1.3, -Math.PI / 2);
  // yard: circus wagons, crates, hay bales
  BC(39, -1.5, 2.4, 4.6, 0, 2.6, PKC.red, { mat: 'wood', top: PKC.yel, tex: 'wood' });       // wagon (west yard)
  BC(56.5, 2.5, 4.4, 2.2, 0, 2.6, PKC.purple, { mat: 'wood', top: PKC.yel, tex: 'wood' });   // wagon (south yard)
  BC(45, 3, 1.6, 1.0, 0, 0.9, PKC.yel, { mat: 'wood' }); BC(46.4, 3.4, 1.2, 0.9, 0, 0.9, PKC.yel, { mat: 'wood' });
  BC(54.5, -29.5, 1.6, 1.0, 0, 0.9, PKC.yel, { mat: 'wood' }); BC(42, -30, 1.2, 1.2, 0, 1.2, PKC.wood, { mat: 'wood', tex: 'wood' });
  BC(38.2, -27, 1.2, 1.2, 0, 1.2, PKC.woodD, { mat: 'wood', tex: 'wood' });
  pkLamp(37, -32); pkLamp(37, 6); pkLamp(58, 6.5); pkLamp(58, -32.5);
  pkPaint('B', T.x, 0, T.z + 6.2, 2.8, 0);
  pkPaint('B', 48, 0, 5, 3.4, 0);

  // ---------- ride yards (unreachable, behind fences) ----------
  B(-59, 0, -49, -23, 0.01, -34.6, 0, { nocol: true, novis: true });
  decal(-59, -49, -23, -34.6, 0x8fcf6a, 0.015); decal(23, -49, 59, -34, 0x8fcf6a, 0.015);
  B(24, 0, -48, 36, 4.2, -40, PKC.white, { tex: 'metal', mat: 'metal', top: PKC.teal });          // staff warehouse
  pkSign('staff', 30, 3.2, -39.95, 3.6, 0.9, 0);
  for (const [x, z] of [[-57, 47], [57, 47], [-57, 39], [57, 39], [-46, 46], [46, 46]]) PKD.trees.push([x, 3.2, z, 1.4]);

  // ---------- movers (rides) ----------
  parkMakeMovers();
  parkMakePads();

  // ---------- props (cover + prop hunt) ----------
  const ph = 'ph';
  W.propPlaces = [
    // spawn plaza
    ['barrel', -29.5, 0, 47, 0, 0], ['barrel', -28.7, 0, 47.6, 0, 2], ['trash', -10, 0, 48.6, 0, 1], ['trash', 10, 0, 48.6, 0, 2], ['cone', -2, 0, 39.2, 0, 0, ph], ['cone', 2, 0, 39.2, 0, 0, ph],
    ['bench', 0, 0, 48.6, 0, 0, ph], ['popcorn', 15, 0, 47, 0, 0, ph],
    // entrance square
    ['trash', -20.5, 0, 30, 0, 1], ['trash', 20.5, 0, 30, 0, 2], ['teddy', -12, 1.0, 28, 0.3, 0, ph], ['bench', -6, 0, 35.8, 0, 0, ph], ['bench', 6, 0, 35.8, 0, 0, ph],
    ['duckie', 1.8, 0.75, 31.8, 0.5, 0, ph], ['plant', -21, 0, 36, 0, 0, ph], ['plant', 21, 0, 36, 0, 1, ph], ['icecream', 17, 0, 34.5, 0, 0, ph],
    // midway
    ['crate', -13.5, 0, -10.5, 0.1, 0], ['scrate', -13.4, 1, -10.6, 0.3, 1, ph], ['barrel', 13, 0, -10.8, 0, 1], ['trash', -13.5, 0, 4, 0, 0, ph], ['trash', 13.5, 0, 4, 0, 1, ph],
    ['teddy', -19.5, 1.1, -0.2, 0, 1, ph], ['teddy', -18.2, 1.1, 0.8, 0.4, 2, ph], ['popcorn', -16.2, 1.1, -1, 0, 0, ph], ['duckie', 17.6, 1.1, 10.5, -0.6, 0, ph],
    ['icecream', -5.4, 0, 8.5, 0, 0, ph], ['bench', 4, 0, 19, 0, 0, ph], ['plant', -12.5, 0, 21, 0, 0, ph], ['plant', 12.5, 0, 21, 0, 1, ph], ['cone', 3, 0, -9, 0, 0, ph], ['cone', -3, 0, -9, 0, 0, ph],
    ['crate', 16.4, 0, 3.2, 0, 1], ['scrate', -16.5, 0, 3.4, 0.2, 0],
    // food court
    ['trash', -23, 0, 20, 0, 0], ['recycle', -23, 0, 21, 0, 0, ph], ['popcorn', -24.4, 0, 9.2, 0, 1, ph], ['icecream', -29, 0, 18, 0, 0, ph], ['crate', -35, 0, 4.2, 0, 0], ['barrel', -35.2, 0, 5.4, 0, 1],
    ['trash', -35, 0, 30, 0, 2, ph], ['teddy', -33.4, 0.76, 34.5, 0.2, 0, ph], ['chair', -23.8, 0, 27.5, -1.57, 1, ph], ['chair', -26.2, 0, 25.5, 1.57, 2, ph],
    // A connector + carousel plaza
    ['crate', -34.8, 0, -32.6, 0.1, 0], ['crate', -34.7, 1, -32.5, -0.2, 1, ph], ['barrel', -23.5, 0, -32.5, 0, 0], ['trash', -35, 0, -9, 0, 1], ['cone', -30, 0, 1.2, 0, 0, ph], ['cone', -28, 0, 1.2, 0, 0, ph],
    ['popcorn', -38.6, 0, -28, 0, 0, ph], ['trash', -42.8, 0, -31.4, 0, 2], ['bench', -56, 1.2, -29, 1.57, 0, ph], ['plant', -57.6, 1.2, -32, 0, 0, ph], ['teddy', -55.6, 0, -11.8, 0, 1, ph],
    ['barrel', -58, 0, -20, 0, 2], ['barrel', -58.2, 0, -19.1, 0, 0], ['crate', -37.2, 0, -1.2, 0, 0], ['duckie', -46, 0.9, -29.5, 0, 0, ph], ['trash', -50, 0, 4.8, 0, 0, ph],
    // bumper cars + service yard
    ['tires', -58, 0, 10, 0, 0], ['tires', -58, 0, 24.8, 0, 0], ['tires', -39, 0, 25, 0, 0, ph], ['cone', -44, 0, 8, 0, 0, ph], ['trash', -38.6, 0, 8.2, 0, 1],
    ['crate', -55, 0, 29, 0, 1], ['scrate', -54, 0, 29.6, 0.3, 0], ['barrel', -48, 0, 35.5, 0, 1], ['barrel', -47.2, 0, 35.8, 0, 0], ['tires', -37.8, 0, 35.8, 0, 0, ph],
    // ferris plaza + spawn
    ['trash', -21, 0, -20, 0, 1], ['trash', 21, 0, -20, 0, 2], ['bench', 12, 0, -14, 0, 0, ph], ['teddy', 12, 0, -21.4, 0, 2, ph], ['balloonb', -10.4, 0, -25.6, 0, 0, ph],
    ['crate', -21, 0, -44, 0, 0], ['barrel', -21, 0, -42.4, 0, 1], ['crate', 21, 0, -43.5, 0.1, 1], ['scrate', 20.6, 0, -42, 0.2, 0], ['cone', -4, 0, -33, 0, 0, ph], ['cone', 4, 0, -33, 0, 0, ph],
    ['popcorn', -8.6, 0, -37.4, 0, 1, ph], ['icecream', 8.6, 0, -37.4, 0, 0, ph],
    // east lane / B connector / circus
    ['trash', 23, 0, 20, 0, 0], ['barrel', 35, 0, 26, 0, 2], ['crate', 35.2, 0, 4.4, 0, 0], ['cone', 27.5, 0, 1.2, 0, 0, ph], ['cone', 30.5, 0, 1.2, 0, 0, ph], ['trash', 23.4, 0, -32.6, 0, 1],
    ['barrel', 35, 0, -32.5, 0, 0], ['crate', 23.4, 0, -11, 0, 1], ['duckie', 33, 1.3, 15.4, 0.4, 0, ph], ['balloonb', 35, 0, 12, 0, 0, ph],
    ['barrel', 57.6, 0, -32.5, 0, 1], ['barrel', 58, 0, -31.6, 0, 2], ['crate', 40, 0, -32.5, 0, 0], ['teddy', 52.6, 1.5, -15, -1.57, 1, ph], ['duckie', 46.6, 1.0, -16.2, 0, 0, ph],
    ['popcorn', 57, 0, 7, 0, 0, ph], ['crate', 52, 0, 6.8, 0.1, 1], ['scrate', 41, 0, 6.8, 0, 0, ph],
    // haunted house
    ['trash', 38, 0, 33, 0, 2, ph], ['barrel', 58, 0, 9, 0, 0], ['plant', 45.6, 0, 33, 0, 1, ph], ['books', 41.5, 0.9, 30.4, 0.3, 0, ph], ['chair', 49, 0, 32.6, 0, 0, ph],
  ];

  // ---------- spawns, sites, bot knowledge ----------
  W.teamSpawns.A = [[-12, 0, 43, 0], [-6, 0, 42.5, 0], [0, 0, 42, 0], [6, 0, 42.5, 0], [12, 0, 43, 0], [-4, 0, 47.5, 0], [4, 0, 47.5, 0]];
  W.teamSpawns.D = [[-14, 0, -42, Math.PI], [-12, 0, -39, Math.PI], [12, 0, -39, Math.PI], [14, 0, -42, Math.PI], [-5, 0, -35, Math.PI], [5, 0, -35, Math.PI], [0, 0, -47, Math.PI]];
  W.buyZones = { A: [-32, 38, 32, 49], D: [-22, -49, 22, -33] };
  W.sites = [
    { n: 'A', x0: -59, z0: -33.4, x1: -36, z1: 5.5, cx: -46, cy: 0, cz: -14 },
    { n: 'B', x0: 37, z0: -33.4, x1: 59, z1: 7.5, cx: 49, cy: 0, cz: -10 },
  ];
  W.dfBot = {
    A: {
      approach: [[[-43, 0, 22], [-50, 0, 5], [-48, 0, -2]], [[-29, 0, 6], [-29, 0, -2], [-38, 0, -6]], [[-10, 0, -16], [-24, 0, -29], [-38, 0, -28]]],
      plant: [[-46, 0, -4.5], [-38.5, 0, -14], [-49, 0, -24], [-54.5, 1.2, -29]],
      hold: [[-54.5, 1.2, -28.5], [-42.6, 0, -27.4], [-56, 0, -6], [-39.6, 0, -9.2]],
      post: [[-56.5, 1.2, -31], [-40.5, 0, -26.5], [-57, 0, -16.5], [-53.5, 0, 3.5], [-38.5, 0, -24]],
    },
    B: {
      approach: [[[37, 0, 28], [44, 0, 26], [51.5, 0, 10]], [[29, 0, 6], [29, 0, -2], [38, 0, -6]], [[10, 0, -16], [24, 0, -29], [38, 0, -28]]],
      plant: [[49, 0, -10], [48, 0, 5], [52, 0, -20], [38.5, 0, -12]],
      hold: [[56, 1.5, -15], [44, 0, -21], [55, 0, 5.5], [38, 0, -30]],
      post: [[55.8, 1.5, -17.5], [41.6, 0, -9], [57.5, 0, -1], [44.2, 0, 3.6], [52, 0, -28]],
    },
    mid: [[0, 0, -17], [-12, 0, -21], [12, 0, -19]],
  };
  W.spawns.push(...W.teamSpawns.A, ...W.teamSpawns.D,
    [-46, 0, -24, 0], [-56, 1.2, -29, 1.6], [-40, 0, -4, 3.1], [-50, 0, 18, 0], [-55, 0, 30, 1.6], [-30, 0, 22, 1.6], [-29, 0, -6, 1.6], [-29, 0, -29, 1.6],
    [0, 0, -1.2, 0], [-8, 0, 16, 0], [8, 0, -10, 3.1], [0, 0, 26, 3.1], [-14, 0, -28, 0], [14, 0, -28, 0], [29, 0, 20, 3.1], [29, 0, -4, 3.1], [29, 0, -29, -1.6],
    [42, 0, 26, -1.6], [52, 0, 28, 3.1], [53.5, 0, 18.5, 0], [40, 0, 14, 0], [49, 0, -9, 0], [44, 0, 1, 0], [55, 0, -28, 0], [40, 0, -22, 0]);
  W.hotspots = W.spawns.map(s => [s[0], s[1], s[2]]).concat([[-46, 0, -4], [49, 0, -15], [0, 0, -5], [-29, 0, 0], [29, 0, 0], [-48, 2, 17]]);
}

// ---------------- park prop types (prop hunt disguises + decor) ----------------
PROPS.push(
  { id: 'teddy', name: 'GIANT TEDDY', dim: [0.7, 0.98, 0.6], hp: 80, vars: [0xc8955a, 0xff8fc0, 0x8fd3ff], parts: v => [['s', [0.3], [0, 0.32, 0], v], ['s', [0.22], [0, 0.74, 0], v], ['s', [0.085], [-0.17, 0.92, 0], v], ['s', [0.085], [0.17, 0.92, 0], v], ['s', [0.1], [-0.2, 0.1, -0.12], v], ['s', [0.1], [0.2, 0.1, -0.12], v], ['s', [0.1], [-0.31, 0.42, -0.04], v], ['s', [0.1], [0.31, 0.42, -0.04], v], ['s', [0.085], [0, 0.69, -0.19], 0xf4e2c8], ['b', [0.05, 0.06, 0.03], [-0.08, 0.8, -0.2], BLACK], ['b', [0.05, 0.06, 0.03], [0.08, 0.8, -0.2], BLACK], ['b', [0.05, 0.04, 0.03], [0, 0.71, -0.27], BLACK], ['b', [0.3, 0.09, 0.06], [0, 0.55, -0.2], 0xe8413c]] },
  { id: 'popcorn', name: 'POPCORN TUB', dim: [0.62, 0.95, 0.62], hp: 60, vars: [0xe8413c, 0x3a7bd5], parts: v => [['c', [0.3, 0.22, 0.72, 10], [0, 0.36, 0], 0xf7f3ea], ['b', [0.1, 0.72, 0.5], [0, 0.36, 0], v], ['b', [0.5, 0.72, 0.1], [0, 0.36, 0], v], ['i', [0.2], [0, 0.78, 0], 0xfff1b8], ['i', [0.15], [0.15, 0.74, 0.08], 0xffe58a], ['i', [0.15], [-0.14, 0.75, -0.06], 0xfff6d0], ['i', [0.13], [0.02, 0.86, 0.14], 0xfff1b8]] },
  { id: 'duckie', name: 'RUBBER DUCK', dim: [0.6, 0.62, 0.72], hp: 55, vars: [0xffd23f, 0xff8fc0], parts: v => [['s', [0.3], [0, 0.24, 0.05], v], ['s', [0.19], [0, 0.48, -0.16], v], ['b', [0.16, 0.06, 0.16], [0, 0.45, -0.36], 0xff8c42], ['b', [0.05, 0.06, 0.03], [-0.08, 0.53, -0.33], BLACK], ['b', [0.05, 0.06, 0.03], [0.08, 0.53, -0.33], BLACK], ['s', [0.1], [0, 0.34, 0.32], v]] },
  { id: 'icecream', name: 'ICE CREAM CONE', dim: [0.6, 1.45, 0.6], hp: 65, vars: [0xff8fc0, 0x8fe3c8, 0xf7f3ea], parts: v => [['c', [0.27, 0.04, 0.85, 10], [0, 0.43, 0], 0xd9a35c], ['s', [0.29], [0, 0.95, 0], v], ['s', [0.24], [0, 1.18, 0], 0x6b3f2a], ['s', [0.07], [0, 1.4, 0], 0xe8413c], ['b', [0.02, 0.12, 0.02], [0.03, 1.48, 0], 0x4a8f2a]] },
  { id: 'balloonb', name: 'BALLOON BUNCH', dim: [0.8, 1.95, 0.8], hp: 40, vars: [0xff5fa2, 0x22c3b4], parts: v => [['b', [0.02, 1.2, 0.02], [0, 0.6, 0], 0xf7f3ea], ['b', [0.3, 0.12, 0.3], [0, 0.06, 0], 0x5b3a7a], ['s', [0.24], [0, 1.58, 0], v], ['s', [0.22], [0.22, 1.42, 0.08], 0xffd23f], ['s', [0.22], [-0.2, 1.44, -0.1], 0x3a7bd5], ['s', [0.2], [0.04, 1.36, 0.24], 0x9bd448], ['s', [0.2], [-0.06, 1.75, -0.16], 0xff8c42]] },
);
PROPS.forEach((p, i) => { PROP_IDX[p.id] = i; });

// ============================================================
//  RIDES (movers) — deterministic from the shared park clock
// ============================================================
const PK_BUMP = { x0: -54.5, x1: -42.5, z0: 12, z1: 23.5, r: 2.5, n: 5, speed: 2.8 };
function pkBumpLen() { const B_ = PK_BUMP, w = B_.x1 - B_.x0 - 2 * B_.r, d = B_.z1 - B_.z0 - 2 * B_.r; return 2 * w + 2 * d + TAU * B_.r; }
// point on the rounded-rectangle bumper loop at arc length s → [x, z, dirX, dirZ]
const _bp = [0, 0, 0, 0];
function pkBumpAt(s) {
  const B_ = PK_BUMP, r = B_.r, w = B_.x1 - B_.x0 - 2 * r, d = B_.z1 - B_.z0 - 2 * r, L = 2 * w + 2 * d + TAU * r, q = Math.PI / 2 * r;
  s = ((s % L) + L) % L;
  const segs = [['l', B_.x0 + r, B_.z0, 1, 0, w], ['a', B_.x1 - r, B_.z0 + r, -Math.PI / 2, 0, q], ['l', B_.x1, B_.z0 + r, 0, 1, d], ['a', B_.x1 - r, B_.z1 - r, 0, 0, q],
    ['l', B_.x1 - r, B_.z1, -1, 0, w], ['a', B_.x0 + r, B_.z1 - r, Math.PI / 2, 0, q], ['l', B_.x0, B_.z1 - r, 0, -1, d], ['a', B_.x0 + r, B_.z0 + r, Math.PI, 0, q]];
  for (const g of segs) {
    if (s > g[5]) { s -= g[5]; continue; }
    if (g[0] === 'l') { _bp[0] = g[1] + g[3] * s; _bp[1] = g[2] + g[4] * s; _bp[2] = g[3]; _bp[3] = g[4]; }
    else { const a = g[3] + s / r; _bp[0] = g[1] + Math.cos(a) * r; _bp[1] = g[2] + Math.sin(a) * r; _bp[2] = -Math.sin(a); _bp[3] = Math.cos(a); }
    return _bp;
  }
  return _bp;
}
function parkMakeMovers() {
  const C = PKL.carousel, cw = TAU / C.period;
  // carousel platform: union of rectangles whose corners sit on the rim
  const parts = [];
  for (const ad of [11.25, 33.75, 56.25, 78.75]) { const r = ad * Math.PI / 180; parts.push([-C.r * Math.cos(r), -C.top, -C.r * Math.sin(r), C.r * Math.cos(r), 0, C.r * Math.sin(r)]); }
  moverAdd({ kind: 'plat', px: C.x, py: C.top, pz: C.z, parts, mat: MAT.wood, update: (m, t) => { m.yaw = t * cw; } });
  for (let k = 0; k < C.horses; k++) {
    const off = k / C.horses * TAU;
    moverAdd({ kind: 'horse', px: C.x, py: C.top, pz: C.z, parts: [[C.hr - 0.26, 0.5, -0.72, C.hr + 0.26, 1.0, 0.72]], mat: MAT.wood, k, update: (m, t) => { m.yaw = t * cw + off; m.py = C.top + pkHorseBob(t, k); } });
  }
  // Ferris wheel cabins (open toward +z, the boarding platform)
  const Wl = PKL.wheel, ww = TAU / Wl.period;
  for (let k = 0; k < Wl.n; k++) {
    moverAdd({
      kind: 'cabin', px: Wl.x, py: 0, pz: Wl.z, mat: MAT.metal, k,
      parts: [[-1.05, -0.22, -0.88, 1.05, 0, 0.88], [-1.05, 0, -0.88, 1.05, 1.0, -0.74], [-1.05, 0, -0.88, -0.91, 1.0, 0.88], [0.91, 0, -0.88, 1.05, 1.0, 0.88]],
      update: (m, t) => { const a = t * ww + k / Wl.n * TAU; m.px = Wl.x + Math.cos(a) * Wl.R; m.py = Wl.y + Math.sin(a) * Wl.R - Wl.hang; },
    });
  }
  // bumper cars
  const BL = pkBumpLen();
  for (let k = 0; k < PK_BUMP.n; k++) {
    moverAdd({
      kind: 'car', mat: MAT.metal, k, parts: [[-0.78, 0, -1.02, 0.78, 0.85, 1.02]],
      update: (m, t) => {
        const s = t * PK_BUMP.speed + k * BL / PK_BUMP.n + Math.sin(t * 0.7 + k * 2.1) * 0.8, p = pkBumpAt(s);
        const wob = Math.sin(t * 1.9 + k * 1.3) * 0.45;
        m.px = p[0] - p[3] * wob; m.pz = p[1] + p[2] * wob; m.py = 0;
        m.yaw = Math.atan2(-p[2], -p[3]) + Math.sin(t * 2.3 + k) * 0.18;
      },
      onPush: (m, e) => parkBumped(m, e),
    });
  }
}
function pkHorseBob(t, k) { return 0.3 * (0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.9)); }

// ============================================================
//  PARK STATE, CLOCK, NET
// ============================================================
const PARK = { clkOff: null, clkT: 0, built: false };
// shared clock: host match time; clients follow the host's broadcast
function parkClock() {
  if (typeof Net !== 'undefined' && Net.mode === 'host') return G.hostT;
  if (PARK.clkOff === null) return now();
  return now() + PARK.clkOff;
}

// debug handle for the headless harness
window.RECESS_PARK = { PARK, PKL, parkShot: (...a) => parkShot(...a), parkKey: c => parkKey(c), parkMelee: h => parkMelee(h), pkCoasterPath: () => pkCoasterPath(), get Nav() { return Nav; }, buildNav: () => { Nav.built = false; buildNav(); return Nav.nodes.length; }, navPath, navNearest, moverStepAll, parkClock };
