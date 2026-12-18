// ============================================================
//  RECESS — FUNLAND static decor (merged once per map build)
// ============================================================
function pkBuildDecor(root, Bd) {
  const { gb, thin, bA, bB, flag, glow, olb } = Bd;
  const C = PKC;
  // ---- outlines for the park's boxes (inked look) ----
  for (const b of World.vis) {
    const h = b.y1 - b.y0, w = b.x1 - b.x0, d = b.z1 - b.z0;
    if (h < 0.12 || w > 60 || d > 60) continue;
    addBoxToBuilder(olb, b);
  }
  // ---- lamp heads ----
  for (const [x, h, z] of PKD.lamps) {
    gCyl(gb, x, h + 0.05, z, 0.32, 0.22, 0.12, 8, C.gold); gCyl(gb, x, 0.18, z, 0.3, 0.38, 0.36, 8, C.navy);
    gCyl(gb, x, h + 0.62, z, 0.05, 0.36, 0.34, 8, C.navy);
    gIco(glow, x, h + 0.32, z, 0.24, 0xfff2b0, 1);
    gBox(gb, x + 0.42, h - 0.55, z, 0.7, 0.42, 0.04, [C.pink, C.teal, C.yel, C.purple][(Math.abs(x * 7 + z * 3) | 0) % 4]);
  }
  // ---- lollipop trees ----
  for (const [x, y, z, s] of PKD.trees) {
    const cols = [0x5cc24a, 0x48ad3c, 0x7bd148];
    gIco(gb, x, y + 0.9 * s, z, 1.55 * s, cols[((x * 13 + z) | 0) & 1], 1, 1, 0.92, 1);
    gIco(gb, x + 0.9 * s, y + 0.35 * s, z + 0.3 * s, 0.95 * s, cols[2], 1);
    gIco(gb, x - 0.8 * s, y + 0.5 * s, z - 0.5 * s, 0.9 * s, cols[1], 1);
  }
  // ---- flower beds ----
  for (const [x, z, w, d] of PKD.flowers || []) for (let i = 0; i < 14; i++) gSph(gb, x + ((i * 37 % 10) / 10 - 0.5) * w * 0.8, 1.0, z + ((i * 53 % 14) / 14 - 0.5) * d * 0.85, 0.16, [0xff5fa2, 0xffd23f, 0xffffff, 0xff8c42, 0xb48cff][i % 5], 1, 0.7, 1, 6);
  // ---- picnic umbrellas ----
  for (const [x, z] of PKD.umbrellas) {
    gCyl(gb, x, 1.3, z, 0.05, 0.05, 2.6, 6, C.white);
    gStripeCone(gb, x, 2.25, z, 1.7, 2.95, 8, [C.red, C.white]);
    gSph(gb, x, 3.0, z, 0.09, C.yel, 1, 1, 1, 6);
  }
  // ---- string lights & bunting ----
  const strings = [], T = PKL.tent;
  const ml = [[-14.2, -11], [14.2, -11], [-14.2, 4], [14.2, 4], [-14.2, 21], [14.2, 21]];
  for (let i = 0; i < ml.length - 1; i++) strings.push([[ml[i][0], 4.75, ml[i][1]], [ml[i + 1][0], 4.75, ml[i + 1][1]], i % 2 ? 'flags' : 'bulbs']);
  strings.push([[-14.2, 4.75, -11], [-14.2, 4.75, 4], 'flags'], [[14.2, 4.75, -11], [14.2, 4.75, 4], 'flags'], [[-14.2, 4.75, 4], [-14.2, 4.75, 21], 'bulbs'], [[14.2, 4.75, 4], [14.2, 4.75, 21], 'bulbs']);
  strings.push([[-20, 4.4, 34], [-6.2, 9.8, 37.5], 'flags'], [[20, 4.4, 34], [6.2, 9.8, 37.5], 'flags'], [[-20, 4.4, 23], [20, 4.4, 23], 'bulbs'], [[-20, 4.4, 34], [-20, 4.4, 23], 'bulbs'], [[20, 4.4, 34], [20, 4.4, 23], 'bulbs']);
  strings.push([[-14, 4.4, 41.5], [14, 4.4, 41.5], 'flags'], [[-28, 4.4, 41.5], [-14, 4.4, 41.5], 'bulbs'], [[14, 4.4, 41.5], [28, 4.4, 41.5], 'bulbs']);
  const cl = [[-52, -21], [-40, -21], [-40, -7], [-52, -7]];
  for (let i = 0; i < 4; i++) strings.push([[cl[i][0], 4.4, cl[i][1]], [cl[(i + 1) % 4][0], 4.4, cl[(i + 1) % 4][1]], i % 2 ? 'bulbs' : 'flags']);
  strings.push([[-20.5, 4.75, -30], [20.5, 4.75, -30], 'flags'], [[-20.5, 4.75, -15], [20.5, 4.75, -15], 'bulbs'], [[-20.5, 4.75, -30], [-20.5, 4.75, -15], 'bulbs'], [[20.5, 4.75, -30], [20.5, 4.75, -15], 'bulbs']);
  strings.push([[-23, 4.4, 33], [-35, 4.4, 20], 'bulbs'], [[-35, 4.4, 20], [-23, 4.4, 6], 'flags'], [[-23, 4.4, 33], [-23, 4.4, 6], 'bulbs']);
  strings.push([[23, 4.4, 33], [35, 4.4, 18], 'bulbs'], [[35, 4.4, 18], [23, 4.4, 6], 'flags']);
  for (const p of [[37, 4.4, -32], [58, 4.4, -32.5], [37, 4.4, 6], [58, 4.4, 6.5]]) strings.push([p, [T.x, T.apex + 1.2, T.z], 'flags']);
  strings.push([[37, 4.4, 6], [58, 4.4, 6.5], 'bulbs'], [[-36.5, 4.4, 29], [-58.4, 5.6, 26.4], 'bulbs']);
  pkStrings(thin, bA, bB, flag, strings);

  // ======================================================
  //  ENTRANCE GATE
  // ======================================================
  for (const s of [-1, 1]) {
    const x = s * 6.2;
    gStripeCone(gb, x, 10.5, 37.5, 1.75, 13.2, 8, [C.red, C.yel], Math.PI / 8);
    gSph(gb, x, 13.35, 37.5, 0.3, C.gold, 1, 1, 1, 8);
    gBeam(gb, x, 13.5, 37.5, x, 15.2, 37.5, 0.07, C.white);
    gBox(thin, x + 0.55 * s, 14.7, 37.5, 1.0, 0.6, 0.04, C.pink);
    for (const yy of [2.5, 5, 7.5]) gBox(gb, x, yy, 37.5, 2.55, 0.35, 2.55, C.yel);
    for (const sz of [-1, 1]) gSph(gb, x, 6.2, 37.5 + sz * 1.22, 0.55, C.teal, 1, 1, 0.4, 10);
  }
  for (let i = 0; i <= 16; i++) { const t = i / 16, x = lerp(-5.9, 5.9, t), y = 10.25 + Math.sin(t * Math.PI) * 0.6; gBulb(i % 2 ? bA : bB, x, y, 38.45, 0.1, PK_BULB_COLS[i % 6]); gBulb(i % 2 ? bB : bA, x, y, 36.55, 0.1, PK_BULB_COLS[(i + 3) % 6]); }
  pkStarGeo(gb, 0, 11.3, 37.5, 0.85, C.yel);

  // ======================================================
  //  MASCOT FOUNTAIN + balloon cart + human cannonball
  // ======================================================
  gCyl(gb, 0, 0.38, 30, 3.6, 3.75, 0.76, 20, C.cream);
  gCyl(glow, 0, 0.7, 30, 3.25, 3.25, 0.08, 20, 0x6fd8ff);
  pkBunny(gb, 0, 2.3, 30, 1.5);
  gCyl(gb, -12.9, 0.35, 28.65, 0.35, 0.35, 0.12, 10, C.navy, 0, 0, Math.PI / 2); gCyl(gb, -11.1, 0.35, 28.65, 0.35, 0.35, 0.12, 10, C.navy, 0, 0, Math.PI / 2);
  gBeam(gb, -12, 1.0, 28, -12, 2.2, 28, 0.08, C.white);
  gStripeCone(gb, -12, 2.2, 28, 1.3, 2.7, 8, [C.pink, C.white]);
  pkCannon(gb, PKL.cannon.x, 0.5, PKL.cannon.z + 1.6, 1.0, -0.75);

  // ======================================================
  //  BOOTH INTERIORS
  // ======================================================
  gBox(gb, -21.4, 1.6, -0.25, 0.6, 0.08, 3.8, C.wood); gBox(gb, -21.4, 2.4, -0.25, 0.6, 0.08, 3.8, C.wood);
  for (let i = 0; i < 4; i++) { pkTeddy(gb, -21.4, 1.64, -1.7 + i * 0.95, 0.55, [0xc8955a, 0xff8fc0, 0x8fd3ff, 0xffd23f][i]); pkTeddy(gb, -21.4, 2.44, -1.3 + i * 0.8, 0.45, [0x8fe3c8, 0xc8955a, 0xff8fc0, 0xb48cff][i]); }
  gBox(gb, -19.5, 0.9, 18, 1.8, 0.08, 6.0, C.red);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { gCyl(gb, -20.1 + j * 0.6, 1.15, 15.6 + i * 0.95, 0.09, 0.12, 0.42, 6, [0x7fd36a, 0x6cc4ff, 0xffd23f][(i + j) % 3]); gTor(gb, -20.1 + j * 0.6, 0.97, 15.6 + i * 0.95, 0.2, 0.03, [C.pink, C.yel, C.teal][(i * 3 + j) % 3], Math.PI / 2); }
  for (const zc of [8, 10, 12]) { gBox(gb, 19.5, 1.05, zc, 0.9, 0.1, 0.9, C.woodD); for (const [dx, dz, dy] of [[-0.2, -0.2, 0], [0.2, -0.2, 0], [-0.2, 0.2, 0], [0.2, 0.2, 0], [0, 0, 0.38]]) gCyl(gb, 19.5 + dx, 1.28 + dy, zc + dz, 0.11, 0.14, 0.36, 6, C.white); }
  pkHotdog(gb, 18.5, 4.25, 18, 1.8);
  // shooting gallery
  pkSign('waves', 21.6, 2.0, -3, 9.2, 1.9, -Math.PI / 2);
  gBox(gb, 21.2, 1.45, -3, 0.15, 0.08, 9.2, C.navy); gBox(gb, 21.2, 2.35, -3, 0.15, 0.08, 9.2, C.navy);
  for (const z of [-7.4, 1.4]) gCyl(gb, 21.2, 1.9, z, 0.25, 0.25, 0.2, 10, C.gold, Math.PI / 2);
  // dunk tank
  const dk = PKL.dunk;
  gCyl(gb, dk.x - 1.5, 0.55, dk.z, 1.3, 1.3, 1.1, 14, 0x9fdcff);
  gCyl(glow, dk.x - 1.5, 1.0, dk.z, 1.22, 1.22, 0.06, 14, 0x4fc3e8);
  gBox(gb, dk.x - 1.5, 2.2, dk.z - 0.3, 0.5, 0.1, 1.2, C.woodD);
  gBeam(gb, dk.x - 1.5, 0, dk.z - 1.1, dk.x - 1.5, 2.2, dk.z - 1.1, 0.12, C.metal);
  gTor(gb, dk.x - 1.5, 1.1, dk.z, 1.32, 0.06, C.red, Math.PI / 2);
  gTor(gb, dk.x - 1.5, 0.05, dk.z, 1.32, 0.06, C.red, Math.PI / 2);
  gBeam(gb, dk.x + 2.1, 0, dk.z + 2.0, dk.x + 2.1, 2.0, dk.z + 2.0, 0.1, C.metal);       // target post (outside the counter)
  // balloon booth board
  gBox(gb, -21.6, 2.0, -5.25, 0.08, 1.8, 4.6, 0xfff3dc);

  // ======================================================
  //  MIDWAY ISLANDS
  // ======================================================
  const S = PKL.striker;
  gCyl(gb, S.x, 7.95, S.z - 0.6, 0.42, 0.42, 0.3, 12, C.gold);
  gSph(gb, S.x, 8.35, S.z - 0.6, 0.48, C.gold, 1, 0.75, 1, 12);
  gBox(gb, S.x, 0.42, S.z + 0.25, 1.1, 0.24, 0.8, C.red);
  gBox(gb, S.x, 0.33, S.z + 0.25, 1.2, 0.08, 0.9, C.navy);
  gBeam(gb, S.x - 0.3, 0.3, S.z - 0.32, S.x - 0.3, 7.9, S.z - 0.32, 0.05, C.metal); gBeam(gb, S.x + 0.3, 0.3, S.z - 0.32, S.x + 0.3, 7.9, S.z - 0.32, 0.05, C.metal);
  pkSign('striker', S.x, 4.15, S.z - 0.33, 0.56, 5.0, 0); pkSign('strikerTop', S.x, 7.35, S.z - 0.33, 1.6, 0.6, 0);
  gStripeCone(gb, -9.6, 2.6, 7, 2.3, 3.6, 10, [C.pink, C.white]);
  gIco(gb, -9.6, 4.25, 7, 0.7, 0xffb0dd, 1); gIco(gb, -9.1, 4.55, 7.3, 0.5, 0xff8fc0, 1); gBeam(gb, -9.6, 3.6, 7, -9.6, 4.0, 7, 0.08, C.white);
  pkSign('cotton', -9.6, 2.0, 8.43, 2.6, 0.62, 0); pkSign('cotton', -9.6, 2.0, 5.57, 2.6, 0.62, Math.PI);
  // kiosk roofs + prize island goodies
  for (const [x, z, c, w, d] of PKD.kiosks) { const r = Math.max(w || 2.4, d || 2.4) * 0.78; gStripeCone(gb, x, 2.6, z, r, 3.7, 8, [c, C.white], Math.PI / 8); gSph(gb, x, 3.78, z, 0.16, C.gold, 1, 1, 1, 6); }
  for (let i = 0; i < 5; i++) { pkTeddy(gb, 3.6, 1.12, 2.2 + i * 2.2, 0.6, [0xc8955a, 0xff8fc0, 0x8fd3ff, 0xffd23f, 0x8fe3c8][i]); gBox(gb, 2.0, 2.3, 2.2 + i * 2.2, 0.5, 0.06, 1.6, C.wood); for (let k = 0; k < 3; k++) gSph(gb, 2.0, 2.45, 1.7 + i * 2.2 + k * 0.5, 0.13, [C.pink, C.yel, C.teal][k], 1, 1, 1, 6); }
  for (let i = 0; i < 6; i++) { gCyl(gb, -2.4, 1.35, 1.9 + i * 1.85, 0.32, 0.25, 0.5, 8, 0xf7f3ea); gIco(gb, -2.4, 1.75, 1.9 + i * 1.85, 0.3, [0xff8fc0, 0x9ff0ff, 0xfff1b8][i % 3], 0); gBeam(gb, -1.5, 1.1, 1.9 + i * 1.85, -1.5, 2.6, 1.9 + i * 1.85, 0.05, C.white); gSph(gb, -1.5, 2.75, 1.9 + i * 1.85, 0.22, [C.red, C.pink, C.yel, C.teal, C.purple, C.orange][i], 1, 1, 0.4, 8); }
  pkFortune(gb, glow, PKL.fortune.x, PKL.fortune.z, PKL.fortune.ry);

  // ======================================================
  //  FOOD COURT stalls
  // ======================================================
  pkHotdog(gb, -30, 2.8, 31, 1.6);
  gCyl(gb, -31.3, 0.35, 32.1, 0.35, 0.35, 0.12, 10, C.navy, Math.PI / 2); gCyl(gb, -28.7, 0.35, 32.1, 0.35, 0.35, 0.12, 10, C.navy, Math.PI / 2);
  gStripeCone(gb, -31, 2.7, 18.5, 2.3, 3.3, 10, [C.sky, C.white]);
  pkIceCream(gb, -31, 3.25, 18.5, 1.25);
  pkSign('icecream', -31, 2.1, 20.03, 2.6, 0.6, 0); pkSign('icecream', -32.53, 2.1, 18.5, 2.6, 0.6, -Math.PI / 2);
  pkPopcorn(gb, -26.5, 2.6, 9, 1.0);
  pkSign('popcorn', -26.5, 2.1, 10.23, 3.0, 0.7, 0); pkSign('popcorn', -26.5, 2.1, 7.77, 3.0, 0.7, Math.PI);
  pkIceCream(gb, -19, 2.8, 44.5, 0.9);
  pkPopcorn(gb, -40, 2.6, -30, 0.9); pkSign('popcorn', -40, 2.1, -28.87, 3.0, 0.7, 0);

  // ======================================================
  //  TRAMPOLINE frames
  // ======================================================
  for (const t of PK_TRAMPS) {
    gTor(gb, t.x, 0.55, t.z, 1.05, 0.12, C.blue, Math.PI / 2, 0, 0, 20);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; gBeam(gb, t.x + Math.cos(a) * 1.0, 0, t.z + Math.sin(a) * 1.0, t.x + Math.cos(a) * 1.05, 0.55, t.z + Math.sin(a) * 1.05, 0.08, C.navy); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; gBox(gb, t.x + Math.cos(a) * 1.05, 0.62, t.z + Math.sin(a) * 1.05, 0.2, 0.05, 0.2, i % 2 ? C.yel : C.red, -a); }
  }

  // ======================================================
  //  BUMPER CARS pavilion roof + DJ booth
  // ======================================================
  const ar = { x0: -59, x1: -37, z0: 7, z1: 27 }, aw = ar.x1 - ar.x0 + 0.8, ad = ar.z1 - ar.z0 + 0.8, acx = (ar.x0 + ar.x1) / 2, acz = (ar.z0 + ar.z1) / 2;
  gBox(gb, acx, 5.75, acz, aw, 0.3, ad, C.yel);
  for (let i = 0; i < 11; i++) gBox(gb, ar.x0 - 0.4 + (i + 0.5) * aw / 11, 6.0, acz, aw / 11, 0.2, ad, i % 2 ? C.white : C.blue);
  for (let i = 0; i < 24; i++) {
    const x = ar.x0 - 0.4 + (i + 0.5) * aw / 24;
    mergeInto(gb, new THREE.CylinderGeometry(0.45, 0.45, 0.06, 8, 1, false, 0, Math.PI), pkM(x, 5.6, ar.z0 - 0.42, Math.PI / 2, Math.PI / 2, 0), i % 2 ? C.red : C.yel);
    mergeInto(gb, new THREE.CylinderGeometry(0.45, 0.45, 0.06, 8, 1, false, 0, Math.PI), pkM(x, 5.6, ar.z1 + 0.42, Math.PI / 2, Math.PI / 2, 0), i % 2 ? C.red : C.yel);
  }
  gIco(gb, -48.5, 4.6, 17.5, 0.55, 0xdfe6f0, 1); gBeam(thin, -48.5, 5.15, 17.5, -48.5, 5.6, 17.5, 0.04, 0x2a2533);
  gBox(gb, -50.5, 2.5, 16.1, 0.6, 1.0, 0.6, C.dark); gBox(gb, -46.6, 2.5, 16.1, 0.6, 1.0, 0.6, C.dark);
  gBox(gb, -48.5, 2.45, 17.0, 1.6, 0.9, 0.6, C.pink);

  // ======================================================
  //  FERRIS WHEEL static frame
  // ======================================================
  const Wl = PKL.wheel;
  for (const zf of [Wl.z - 2.2, Wl.z + 2.2]) {
    for (const s of [-1, 1]) gBeam(gb, Wl.x + s * 7.6, 0.9, zf, Wl.x + s * 0.4, Wl.y, zf, 0.55, C.yel);
    gBeam(gb, Wl.x - 5.4, 4.0, zf, Wl.x + 5.4, 4.0, zf, 0.3, C.yel);
  }
  gCyl(gb, Wl.x, Wl.y, Wl.z, 0.35, 0.35, 5.0, 10, C.metal, Math.PI / 2);
  pkSign('tickets', -12, 2.2, -22.77, 2.2, 0.62, 0);
  // ======================================================
  //  CIRCUS TENT, carousel base, bandstand, haunted house
  // ======================================================
  pkTent(gb, thin, bA, bB);
  const Cr = PKL.carousel;
  gCyl(gb, Cr.x, 0.04, Cr.z, Cr.r + 0.55, Cr.r + 0.7, 0.08, 24, C.navy);
  gStripeCone(gb, -54.5, 4.2, -29, 5.0, 6.4, 8, [C.white, C.teal], Math.PI / 8);
  gSph(gb, -54.5, 6.5, -29, 0.25, C.gold, 1, 1, 1, 6);
  pkHaunted(gb, thin, glow);
  // ======================================================
  //  PARK TRAIN wheels, circus wagons
  // ======================================================
  for (const z of [27, 21, 15.4, 9.8]) for (const dz of [-1.4, 1.4]) for (const s of [-1, 1]) gCyl(gb, 28.5 + s * 1.03, 0.4, z + dz, 0.4, 0.4, 0.12, 10, C.navy, 0, 0, Math.PI / 2);
  pkVehicles(gb, glow);
  for (const [x, z, w, d] of [[39, -1.5, 2.4, 4.6], [56.5, 2.5, 4.4, 2.2]]) {
    const alongZ = d > w, dd = Math.max(w, d);
    for (const k of [-0.32, 0.32]) for (const s of [-1, 1]) gCyl(gb, x + (alongZ ? s * (w / 2 + 0.07) : k * dd), 0.55, z + (alongZ ? k * dd : s * (d / 2 + 0.07)), 0.55, 0.55, 0.12, 12, C.yel, alongZ ? 0 : Math.PI / 2, 0, alongZ ? Math.PI / 2 : 0);
    gBox(gb, x, 2.75, z, w + 0.3, 0.3, d + 0.3, C.red);
  }
  // graffiti tags + coaster sign
  pkSign('tag1', -36.96, 1.9, 21, 3.0, 1.5, Math.PI / 2); pkSign('tag2', -36.96, 1.9, 33.5, 2.6, 1.3, Math.PI / 2);
  pkSign('tag3', 36.96, 1.9, 18, 3.0, 1.5, -Math.PI / 2); pkSign('tag4', 22.03, 1.7, 10, 2.4, 1.2, Math.PI / 2);
  pkSign('tag1', 23.97, 2.0, -17, 3.4, 1.7, -Math.PI / 2); pkSign('tag2', -23.97, 2.0, -17, 3.0, 1.5, Math.PI / 2);
  pkSign('tag4', -15.04, 1.8, 18, 2.2, 1.1, -Math.PI / 2); pkSign('tag3', 32.96, 1.8, 41, 2.6, 1.3, -Math.PI / 2);
  pkSign('coaster', -40, 4.4, -33.97, 4.6, 0.92, 0);

  // ---- distant backdrop: rolling hills + tree line + far buildings ----
  const far = new GeoBuilder();
  for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, d = 112 + (i * 37 % 23); gIco(far, Math.cos(a) * d * 1.1, -3, Math.sin(a) * d, 15 + (i * 13 % 9), [0x6fb85a, 0x5fa64c, 0x82c766][i % 3], 1, 1.6, 0.45, 1); }
  for (let i = 0; i < 80; i++) { const a = i / 80 * TAU + 0.02, d = 78 + (i * 17 % 11); gIco(far, Math.cos(a) * d * 1.08, 4, Math.sin(a) * d, 3.4 + (i % 3), [0x4f9a3f, 0x5cb049, 0x3f8a36][i % 3], 0, 1, 1.15, 1); }
  const fm = new THREE.Mesh(far.geometry(), PK_MAT()); fm.matrixAutoUpdate = false; fm.updateMatrix(); root.add(fm);

}
// merge every builder into a handful of meshes
function pkAssemble(root, Bd) {
  const { gb, thin, bA, bB, flag, glow, olb } = Bd;
  const main = pkMesh(gb, root, true, 0.045);
  main.matrixAutoUpdate = false; main.updateMatrix(); main.receiveShadow = false;
  if (pkOutlineOn() && olb.p.length) { const o = new THREE.Mesh(pkOutlineGeo(olb.geometry(), 0.04), PK_OL_MAT()); o.matrixAutoUpdate = false; o.updateMatrix(); root.add(o); }
  const tm = new THREE.Mesh(thin.geometry(), PK_MAT()); tm.matrixAutoUpdate = false; tm.updateMatrix(); root.add(tm);
  const fl = new THREE.Mesh(flag.geometry(), toonMat(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); fl.matrixAutoUpdate = false; fl.updateMatrix(); root.add(fl);
  for (const [g, m] of [[bA, PARK.bulbA], [bB, PARK.bulbB], [glow, new THREE.MeshBasicMaterial({ vertexColors: true })]]) { const mm = new THREE.Mesh(g.geometry(), m); mm.matrixAutoUpdate = false; mm.updateMatrix(); root.add(mm); }
}

// ---------------- small prop builders ----------------
function pkStarGeo(gb, x, y, z, r, col) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, rr = i % 2 ? r * 0.45 : r; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); geo.translate(0, 0, -0.1);
  mergeInto(gb, geo, pkM(x, y, z), col);
}
function pkTeddy(gb, x, y, z, s, col) {
  gSph(gb, x, y + 0.3 * s, z, 0.3 * s, col, 1, 1, 1, 8); gSph(gb, x, y + 0.72 * s, z, 0.22 * s, col, 1, 1, 1, 8);
  gSph(gb, x, y + 0.9 * s, z - 0.16 * s, 0.08 * s, col, 1, 1, 1, 6); gSph(gb, x, y + 0.9 * s, z + 0.16 * s, 0.08 * s, col, 1, 1, 1, 6);
  gSph(gb, x + 0.18 * s, y + 0.68 * s, z, 0.08 * s, 0xf4e2c8, 1, 1, 1, 6);
}
function pkHotdog(gb, x, y, z, s) {
  gSph(gb, x, y, z, 0.42 * s, 0xe0a050, 1, 0.55, 2.0, 10); gSph(gb, x, y + 0.12 * s, z, 0.3 * s, 0xc8452c, 1, 0.8, 2.6, 10);
  for (let i = 0; i < 5; i++) gBox(gb, x, y + 0.37 * s, z - 0.6 * s + i * 0.3 * s, 0.32 * s, 0.05 * s, 0.07 * s, 0xffd23f, 0, 0, 0.3 * (i % 2 ? 1 : -1));
}
function pkIceCream(gb, x, y, z, s) {
  gCyl(gb, x, y + 0.5 * s, z, 0.42 * s, 0.06 * s, 1.0 * s, 10, 0xd9a35c, Math.PI);
  gSph(gb, x, y + 1.15 * s, z, 0.48 * s, 0xff8fc0, 1, 0.9, 1, 10); gSph(gb, x, y + 1.6 * s, z, 0.38 * s, 0x8fe3c8, 1, 0.9, 1, 10); gSph(gb, x, y + 1.98 * s, z, 0.12 * s, 0xe8413c, 1, 1, 1, 6);
}
function pkPopcorn(gb, x, y, z, s) {
  gCyl(gb, x, y + 0.45 * s, z, 0.55 * s, 0.4 * s, 0.9 * s, 10, PKC.white);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; gBox(gb, x + Math.cos(a) * 0.47 * s, y + 0.45 * s, z + Math.sin(a) * 0.47 * s, 0.13 * s, 0.9 * s, 0.13 * s, PKC.red, -a); }
  for (let i = 0; i < 9; i++) gIco(gb, x + Math.cos(i * 2.4) * 0.2 * s * (i % 3), y + 1.0 * s + (i % 3) * 0.12 * s, z + Math.sin(i * 2.4) * 0.2 * s * (i % 3), 0.22 * s, [0xfff1b8, 0xffe58a, 0xfff6d0][i % 3], 0);
}
function pkBunny(gb, x, y, z, s) {
  const w = 0xf7f3ea, p = 0xff8fc0;
  gCyl(gb, x, y - 0.15 * s, z, 0.85 * s, 0.85 * s, 0.25 * s, 14, 0xff5fa2);
  gSph(gb, x, y + 0.6 * s, z, 0.62 * s, w, 1, 1.05, 0.9, 12);
  gSph(gb, x, y + 1.55 * s, z, 0.5 * s, w, 1.05, 0.95, 1, 12);
  for (const sx of [-1, 1]) {
    gSph(gb, x + sx * 0.22 * s, y + 2.35 * s, z, 0.16 * s, w, 1, 3.0, 0.7, 8);
    gSph(gb, x + sx * 0.22 * s, y + 2.35 * s, z + 0.08 * s, 0.08 * s, p, 1, 2.6, 0.5, 6);
    gSph(gb, x + sx * 0.3 * s, y + 0.05 * s, z + 0.3 * s, 0.22 * s, w, 1.1, 0.6, 1.6, 8);
    gSph(gb, x + sx * 0.18 * s, y + 1.62 * s, z + 0.43 * s, 0.07 * s, 0x1b1530, 1, 1.3, 1, 6);
  }
  gSph(gb, x, y + 1.42 * s, z + 0.48 * s, 0.07 * s, p, 1, 0.8, 1, 6);
  gSph(gb, x - 0.62 * s, y + 0.9 * s, z + 0.1 * s, 0.16 * s, w, 1, 1, 1, 8);
  gSph(gb, x + 0.62 * s, y + 0.9 * s, z, 0.16 * s, w, 1, 1, 1, 8); gBeam(gb, x + 0.65 * s, y + 0.95 * s, z, x + 0.7 * s, y + 3.0 * s, z, 0.025, 0xf7f3ea);
  for (let i = 0; i < 5; i++) gSph(gb, x + 0.7 * s + Math.cos(i * 1.3) * 0.35 * s, y + 3.2 * s + Math.sin(i * 1.7) * 0.25 * s, z + Math.sin(i * 2.1) * 0.3 * s, 0.28 * s, [0xff5fa2, 0xffd23f, 0x22c3b4, 0x3a7bd5, 0x9bd448][i], 0.9, 1.1, 0.9, 10);
}
// carriage + wheels + barrel tilted forward (toward -z) by ang
function pkCannon(gb, x, y, z, s, ang) {
  gBox(gb, x, y + 0.35 * s, z, 1.2 * s, 0.5 * s, 1.6 * s, PKC.red);
  for (const sx of [-1, 1]) { gCyl(gb, x + sx * 0.75 * s, y + 0.55 * s, z + 0.2 * s, 0.6 * s, 0.6 * s, 0.16 * s, 14, PKC.yel, 0, 0, Math.PI / 2); gCyl(gb, x + sx * 0.85 * s, y + 0.55 * s, z + 0.2 * s, 0.14 * s, 0.14 * s, 0.1 * s, 8, PKC.navy, 0, 0, Math.PI / 2); }
  const by = y + 1.1 * s, dy = Math.cos(ang), dz = Math.sin(ang);
  mergeInto(gb, new THREE.CylinderGeometry(0.62 * s, 0.5 * s, 2.6 * s, 14), pkM(x, by + dy * 0.6 * s, z + dz * 0.6 * s, ang), PKC.navy);
  mergeInto(gb, new THREE.TorusGeometry(0.62 * s, 0.1 * s, 5, 16), pkM(x, by + dy * 1.9 * s, z + dz * 1.9 * s, ang + Math.PI / 2), PKC.gold);
  mergeInto(gb, new THREE.TorusGeometry(0.56 * s, 0.08 * s, 5, 16), pkM(x, by + dy * 0.3 * s, z + dz * 0.3 * s, ang + Math.PI / 2), PKC.gold);
  mergeInto(gb, new THREE.CylinderGeometry(0.5 * s, 0.5 * s, 0.05 * s, 14), pkM(x, by + dy * 1.92 * s, z + dz * 1.92 * s, ang), 0x15161b);
}
function pkFortune(gb, glow, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const L = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  let q = L(0, 2.35, 0); gBox(gb, q[0], q[1], q[2], 1.15, 0.12, 1.5, PKC.gold, ry);
  q = L(0, 1.62, 0.15); gSph(gb, q[0], q[1], q[2], 0.22, 0xf0c8a0, 1, 1.1, 1, 8);
  q = L(0, 1.86, 0.15); gSph(gb, q[0], q[1], q[2], 0.26, PKC.purple, 1, 0.8, 1, 8);
  q = L(0, 2.02, 0.2); gSph(gb, q[0], q[1], q[2], 0.07, PKC.gold, 1, 1, 1, 6);
  q = L(0, 1.3, 0.12); gBox(gb, q[0], q[1], q[2], 0.6, 0.36, 0.34, PKC.purple, ry);
  q = L(0, 1.3, 0.48); gIco(glow, q[0], q[1], q[2], 0.15, 0x9ff0ff, 1);
  for (const sx of [-0.09, 0.09]) { q = L(sx, 1.66, 0.35); gSph(glow, q[0], q[1], q[2], 0.035, 0xfff06a, 1, 1, 1, 4); }
  q = L(0, 1.6, 0.73); gBox(gb, q[0], q[1], q[2], 0.9, 1.1, 0.04, 0xbfe8ff, ry);
  q = L(0, 0.75, 0.71); gBox(gb, q[0], q[1], q[2], 0.3, 0.12, 0.06, PKC.gold, ry);
  pkSign('fortune', ...L(0, 2.66, 0.0), 1.1, 0.55, ry); pkSign('fortune', ...L(0, 2.66, 0.0), 1.1, 0.55, ry + Math.PI);
}
function pkTent(gb, thin, bA, bB) {
  const T = PKL.tent, a = T.a, C = PKC, Rc = a / Math.cos(Math.PI / 8);
  // octagon corners (flat sides face the axes)
  const corners = [];
  for (let i = 0; i < 8; i++) { const ang = -Math.PI / 2 - Math.PI / 8 + i * Math.PI / 4; corners.push([T.x + Math.cos(ang) * Rc, T.z + Math.sin(ang) * Rc]); }
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = corners[i], [x1, z1] = corners[(i + 1) % 8];
    const midA = Math.atan2((z0 + z1) / 2 - T.z, (x0 + x1) / 2 - T.x);
    const isDoor = i === 0 || i === 4 || i === 6, n = 6;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
      if (isDoor && tm > 0.24 && tm < 0.76) continue;
      const ax = lerp(x0, x1, t0), az = lerp(z0, z1, t0), bx = lerp(x0, x1, t1), bz = lerp(z0, z1, t1), L = Math.hypot(bx - ax, bz - az);
      gBox(gb, (ax + bx) / 2, T.h / 2, (az + bz) / 2, L + 0.03, T.h, 0.55, k % 2 ? C.white : C.red, -midA + Math.PI / 2);
    }
    if (isDoor) {
      const dx = lerp(x0, x1, 0.24), dz = lerp(z0, z1, 0.24), ex = lerp(x0, x1, 0.76), ez = lerp(z0, z1, 0.76), ox = Math.cos(midA) * 0.45, oz = Math.sin(midA) * 0.45;
      gBeam(gb, dx + ox, 0, dz + oz, dx + ox, T.h + 0.3, dz + oz, 0.3, C.yel); gBeam(gb, ex + ox, 0, ez + oz, ex + ox, T.h + 0.3, ez + oz, 0.3, C.yel);
      gBeam(gb, dx + ox, 3.7, dz + oz, ex + ox, 3.7, ez + oz, 0.3, C.yel);
      gBeam(gb, dx + ox * 1.6, 3.6, dz + oz * 1.6, dx + ox * 2.6 + (dx - ex) * 0.1, 0.15, dz + oz * 2.6 + (dz - ez) * 0.1, 0.07, C.red, 0.95);
      gBeam(gb, ex + ox * 1.6, 3.6, ez + oz * 1.6, ex + ox * 2.6 + (ex - dx) * 0.1, 0.15, ez + oz * 2.6 + (ez - dz) * 0.1, 0.07, C.red, 0.95);
    }
  }
  // roof: valance, striped big top, lantern top, pole + flag
  gScallop(gb, T.x, T.h - 0.02, T.z, Rc + 0.55, 32, [C.yel, C.red], 0, 0.55);
  gStripeCone(gb, T.x, T.h, T.z, Rc + 0.6, T.apex - 2.4, 16, [C.red, C.white], -Math.PI / 2 - Math.PI / 8, 1.4);
  gStripeCone(gb, T.x, T.apex - 2.4, T.z, 1.5, T.apex, 8, [C.red, C.white], -Math.PI / 8);
  gBeam(gb, T.x, 0, T.z, T.x, T.apex + 2.4, T.z, 0.3, C.yel);
  gBox(gb, T.x + 0.9, T.apex + 2.0, T.z, 1.6, 0.9, 0.05, C.pink);
  gSph(gb, T.x, T.apex + 2.45, T.z, 0.22, C.gold, 1, 1, 1, 8);
  // ropes + stakes
  for (let i = 0; i < 8; i++) { const ang = -Math.PI / 2 + i * Math.PI / 4 + Math.PI / 8; const rx = T.x + Math.cos(ang) * (Rc + 0.5), rz = T.z + Math.sin(ang) * (Rc + 0.5), gx = T.x + Math.cos(ang) * (Rc + 1.3), gz = T.z + Math.sin(ang) * (Rc + 1.3); if (gx > 58.6 || gz < -33 || gz > 7) continue; gBeam(thin, rx, T.h, rz, gx, 0.1, gz, 0.03, 0xf3ead8); gBox(gb, gx, 0.15, gz, 0.12, 0.3, 0.12, C.woodD); }
  // ring inside
  gCyl(gb, T.x, 0.2, T.z, 4.6, 4.7, 0.4, 28, C.red); gCyl(gb, T.x, 0.205, T.z, 4.2, 4.2, 0.405, 28, 0xe8c27a);
  for (let i = 0; i < 28; i++) { const ang = i / 28 * TAU; gBox(gb, T.x + Math.cos(ang) * 4.45, 0.42, T.z + Math.sin(ang) * 4.45, 0.5, 0.05, 0.32, i % 2 ? C.white : C.yel, -ang); }
  for (const [x, z] of [[T.x - 2.8, T.z - 1.2], [T.x + 2.4, T.z + 2.2], [T.x + 1.2, T.z - 3.2]]) {
    gCyl(gb, x, 0.5, z, 0.66, 0.66, 1.0, 14, C.red); gCyl(gb, x, 1.01, z, 0.69, 0.69, 0.06, 14, C.yel);
    for (let i = 0; i < 6; i++) { const ang = i / 6 * TAU; gBeam(gb, x + Math.cos(ang) * 0.68, 0.08, z + Math.sin(ang) * 0.68, x + Math.cos(ang + 0.5) * 0.68, 0.95, z + Math.sin(ang + 0.5) * 0.68, 0.06, C.white); }
  }
  for (const s of [-1, 1]) pkCannon(gb, T.x - 4.2, 0, T.z + s * 3.6, 0.45, -0.95);
  for (const s of [-1, 1]) { gBox(gb, T.x + s * 2.6, 8.2, T.z, 1.2, 0.12, 1.2, C.yel); gBeam(thin, T.x + s * 2.6, 8.2, T.z, T.x + s * 0.4, 9.8, T.z, 0.03, 0x2a2533); }
  gBeam(thin, T.x - 1.3, 9.9, T.z - 0.5, T.x - 1.3, 7.4, T.z - 0.5, 0.025, 0x2a2533); gBeam(thin, T.x - 1.3, 9.9, T.z + 0.5, T.x - 1.3, 7.4, T.z + 0.5, 0.025, 0x2a2533); gBox(gb, T.x - 1.3, 7.4, T.z, 0.06, 0.06, 1.0, C.gold);
  for (let i = 0; i < 16; i++) { const ang = i / 16 * TAU, R = 3.4; gBulb(i % 2 ? bA : bB, T.x + Math.cos(ang) * R, 9.6, T.z + Math.sin(ang) * R, 0.13, PK_BULB_COLS[i % 6]); }
}
function pkHaunted(gb, thin, glow) {
  const C = PKC, x0 = 37, x1 = 59, z0 = 8, z1 = 34, H = 5.4;
  // mansard roof + crooked gables + chimneys
  gBox(gb, (x0 + x1) / 2 + 2.5, H + 0.9, (z0 + z1) / 2, x1 - x0 - 7, 1.8, z1 - z0 - 3, 0x2b1c3c, 0.02);
  for (let i = 0; i < 4; i++) { const zc = z0 + 3.4 + i * 6.3; mergeInto(gb, new THREE.ConeGeometry(2.6, 3.2, 4), pkM(x0 + 5, H + 1.6, zc, (i % 2 ? 0.06 : -0.07), Math.PI / 4, (i % 2 ? 0.05 : -0.08), 1, 1, 0.8), C.plumD); }
  gBox(gb, 54, H + 2.6, 12, 1.0, 2.6, 1.0, 0x5a4a6a, 0, 0.06, 0.04); gBox(gb, 51, H + 2.4, 28, 0.9, 2.2, 0.9, 0x5a4a6a, 0, -0.05, 0.07);
  mergeInto(gb, new THREE.ConeGeometry(3.0, 4.4, 8), pkM(39, 13.0, 32, 0.1, 0.2, -0.12), C.plumD);
  gSph(gb, 39.45, 15.25, 31.8, 0.2, C.slime, 1, 1, 1, 6);
  // glowing crooked windows
  for (const [z, y, w, h, rz] of [[12, 3.7, 1.2, 1.4, 0.12], [20, 3.8, 1.0, 1.6, -0.1], [33, 3.6, 1.0, 1.2, 0.08]]) if (z < 26 || z > 30) gBox(glow, x0 - 0.04, y, z, 0.06, h, w, 0xd8ff6a, 0, rz, 0);
  for (const [x, rz] of [[42, 0.1], [48, -0.12], [55, 0.07]]) gBox(glow, x, 3.7, z1 + 0.04, 1.1, 1.4, 0.06, 0xd8ff6a, 0, 0, rz);
  gBox(glow, x0 - 0.04, 8.2, 32, 0.06, 1.2, 0.9, 0xffb03a, 0, 0.1, 0); gBox(glow, 39, 8.0, 34.04, 0.9, 1.2, 0.06, 0xffb03a, 0, 0, -0.1);
  // skull over the door
  gSph(gb, x0 - 0.35, 6.3, 28, 0.95, 0xf4efe2, 0.5, 0.9, 1, 10);
  gSph(glow, x0 - 0.78, 6.45, 27.62, 0.19, 0x9bff5a, 0.4, 1, 1, 6); gSph(glow, x0 - 0.78, 6.45, 28.38, 0.19, 0x9bff5a, 0.4, 1, 1, 6);
  gBox(gb, x0 - 0.4, 5.6, 28, 0.42, 0.4, 1.0, 0xf4efe2);
  for (let i = 0; i < 13; i++) { const z = z0 + 1 + i * 1.9; if (z > 25.8 && z < 30.2) continue; const L = 0.4 + (i * 7 % 5) * 0.25; gBox(gb, x0 - 0.06, 5.0 - L / 2, z, 0.08, L, 0.22, C.slime); gSph(gb, x0 - 0.06, 5.0 - L, z, 0.14, C.slime, 0.6, 1, 1, 6); }
  // inside: glowing eyes, cobwebs, pumpkins, skeleton
  for (const [x, y, z] of [[58.4, 3.2, 31], [46.0, 3.6, 18], [37.6, 3.2, 9.5], [58.4, 2.2, 9], [47, 3.8, 33.4]]) { const ax = x > 50 || x < 40 ? 0 : 1; gSph(glow, x, y, z - (ax ? 0 : 0.18), 0.06, 0xfff06a, 1, 1, 1, 4); gSph(glow, x + (ax ? 0.18 : 0), y, z + (ax ? 0 : 0.18), 0.06, 0xfff06a, 1, 1, 1, 4); }
  for (const [x, z] of [[37.6, 8.6], [58.4, 8.6], [37.6, 33.4], [58.4, 33.4], [46.9, 22.4], [49.6, 21.1]]) for (let k = 0; k < 4; k++) gBeam(thin, x, 4.98, z, x + (x < 48 ? 1 : -1) * (0.3 + k * 0.35), 4.98 - (1.1 - k * 0.22), z + (z < 20 ? 1 : -1) * (1.1 - k * 0.25), 0.025, 0xe8e4f0);
  for (const [x, z] of [[44.5, 31.6], [56.6, 23.5], [39, 20.5], [47.8, 9.4]]) { gSph(gb, x, 0.35, z, 0.42, C.orange, 1, 0.8, 1, 10); gBeam(gb, x, 0.6, z, x, 0.82, z, 0.08, 0x4a8f2a); gBox(glow, x + 0.36, 0.4, z, 0.1, 0.1, 0.32, 0xffd23f); }
  // hanging ghost-lanterns so the corridors stay readable
  for (const [x, z, c] of [[41.5, 26, 0x9bff5a], [52, 27.5, 0xc08bff], [52, 15, 0x9bff5a], [41.5, 15, 0xffb03a], [49, 10.5, 0xc08bff], [43, 31.5, 0xffb03a]]) { gBeam(thin, x, 5.0, z, x, 4.1, z, 0.03, 0x2a2533); gCyl(gb, x, 4.05, z, 0.22, 0.16, 0.12, 6, 0x2a2533); gIco(glow, x, 3.8, z, 0.22, c, 1); }
  for (const [x, z] of [[39.5, 23], [55, 31.5], [44.5, 9.6], [57.5, 19]]) for (let k = 0; k < 3; k++) { gBeam(gb, x + k * 0.3, 0, z + (k % 2) * 0.25, x + k * 0.3, 0.25 + k * 0.06, z + (k % 2) * 0.25, 0.05, 0xe8e4f0); gSph(glow, x + k * 0.3, 0.3 + k * 0.06, z + (k % 2) * 0.25, 0.13, [0x7fff9a, 0xc08bff, 0x7ff7ff][k], 1, 0.55, 1, 6); }
  const sk = (x, y, z, w, h, d) => gBox(gb, 58.1 + x, y, 20 + z, w, h, d, 0xf4efe2);
  sk(0, 0.05, 0, 0.5, 0.1, 0.5); sk(0, 0.6, 0, 0.06, 1.1, 0.06); sk(0, 1.4, 0, 0.16, 0.45, 0.36); sk(0, 1.85, 0, 0.24, 0.26, 0.24); sk(0, 1.3, -0.26, 0.05, 0.5, 0.05); sk(0, 1.3, 0.26, 0.05, 0.5, 0.05);
  for (let i = 0; i < 6; i++) gBox(gb, 35.7, 0.6, 21 + i * 0.6 + (i > 2 ? 7 : 0), 0.12, 1.2, 0.12, 0x2b1c3c, 0, 0, (i % 3 - 1) * 0.12);
}

// ---------------- park train, ice-cream truck, hay bales ----------------
function pkVehicles(gb, glow) {
  const C = PKC, x = 28.5;
  // locomotive (front = +z)
  gBox(gb, x, 0.5, 27, 2.0, 0.5, 4.0, C.dark);
  gCyl(gb, x, 1.45, 27.6, 0.78, 0.78, 2.4, 14, C.red, Math.PI / 2);
  for (const z of [26.7, 27.6, 28.5]) gCyl(gb, x, 1.45, z, 0.81, 0.81, 0.12, 14, C.gold, Math.PI / 2);
  gCyl(gb, x, 1.45, 28.82, 0.6, 0.6, 0.06, 14, C.navy, Math.PI / 2);
  gSph(glow, x, 1.75, 28.88, 0.17, 0xfff2a8, 1, 1, 0.5, 8);
  mergeInto(gb, new THREE.CylinderGeometry(0.42, 0.22, 0.85, 10), pkM(x, 2.55, 28.15), C.navy);
  gCyl(gb, x, 2.18, 27.2, 0.22, 0.22, 0.3, 8, C.gold);
  gBox(gb, x, 1.5, 25.75, 2.0, 2.0, 1.5, C.yel); gBox(gb, x, 2.6, 25.7, 2.3, 0.2, 1.8, C.navy);
  for (const s of [-1, 1]) gBox(gb, x + s * 1.0, 1.85, 25.75, 0.04, 0.6, 0.8, 0x2f3f52);
  mergeInto(gb, new THREE.CylinderGeometry(0.05, 1.0, 0.7, 4), pkM(x, 0.45, 29.15, Math.PI / 2, Math.PI / 4, 0, 1, 1, 0.45), C.red);
  // coaches: low body, colour panels, canopy on poles
  [[21, C.yel, C.pink], [15.4, C.teal, C.yel], [9.8, C.pink, C.teal]].forEach(([z, c1, c2]) => {
    gBox(gb, x, 0.72, z, 2.0, 1.16, 4.6, c1);
    for (const s of [-1, 1]) { gBox(gb, x + s * 1.01, 0.85, z, 0.04, 0.5, 3.8, C.white); for (let k = 0; k < 3; k++) pkStarGeo(gb, x + s * 1.06, 0.85, z - 1.2 + k * 1.2, 0.18, c2); }
    for (const [dx, dz] of [[-0.9, -2.1], [0.9, -2.1], [-0.9, 2.1], [0.9, 2.1]]) gBeam(gb, x + dx, 1.3, z + dz, x + dx, 2.35, z + dz, 0.08, C.white);
    for (let k = 0; k < 6; k++) gBox(gb, x, 2.4, z - 2.0 + k * 0.8, 2.2, 0.12, 0.8, k % 2 ? C.white : c2);
    gBox(gb, x, 0.28, z - 2.45, 0.3, 0.12, 0.4, C.dark);
  });
  // ice-cream truck at the attacker spawn (front = -z)
  const tx = -19, tz = 44.5;
  gBox(gb, tx, 1.55, tz + 0.6, 2.4, 2.5, 4.4, C.white);
  gBox(gb, tx, 1.05, tz - 2.2, 2.3, 1.5, 1.2, C.pink);
  gBox(gb, tx, 1.95, tz - 2.0, 2.2, 0.75, 0.8, 0x2f3f52, 0, -0.35);
  gBox(gb, tx + 1.21, 1.75, tz + 0.6, 0.04, 0.9, 2.4, 0x2f3f52);
  for (let k = 0; k < 6; k++) gBox(gb, tx + 1.5, 2.45, tz - 0.6 + k * 0.48, 0.6, 0.08, 0.48, k % 2 ? C.white : C.pink, 0, 0, -0.35);
  gBox(gb, tx, 0.55, tz + 0.6, 2.42, 0.25, 4.42, C.pink); gBox(gb, tx, 2.8, tz + 0.6, 2.42, 0.1, 4.42, C.sky);
  for (const dz of [-2.0, 1.8]) for (const s of [-1, 1]) gCyl(gb, tx + s * 1.2, 0.42, tz + dz, 0.42, 0.42, 0.2, 12, C.dark, 0, 0, Math.PI / 2);
  for (const s of [-0.75, 0.75]) gSph(glow, tx + s, 0.95, tz - 2.82, 0.12, 0xfff6b0, 1, 1, 0.5, 6);
  // hay bales (straps)
  for (const [hx, hz, w, d] of [[45, 3, 1.6, 1.0], [46.4, 3.4, 1.2, 0.9], [54.5, -29.5, 1.6, 1.0]]) for (const k of [-0.25, 0.25]) gBox(gb, hx + k * w, 0.45, hz, 0.06, 0.92, d + 0.02, 0xb07a2a);
}
