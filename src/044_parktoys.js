// ============================================================
//  RECESS — FUNLAND rides & toys : animated meshes, easter eggs, sounds, net sync
// ============================================================
// trampolines + human cannonball (launch the local player)
const PK_TRAMPS = [
  { x: -9, z: 18.5, to: [-18.5, 3.65, 17.5], vy: 13 },       // → ring-toss booth roof
  { x: 9, z: 18.5, to: [19, 3.65, 15.2], vy: 13 },           // → hot-dog booth roof
  { x: -17.5, z: -27, to: [-29, 4.2, -17], vy: 14 },         // → restroom roof (A connector)
  { x: 17.5, z: -27, to: [29, 4.6, -17], vy: 14 },           // → arcade roof (B connector)
];
const PK_CANNON_TO = [6, 0, 3];
function pkLaunchVel(fx, fy, fz, tx, ty, tz, vy) {
  const d = Math.hypot(tx - fx, tz - fz);
  for (let k = 0; k < 20; k++, vy += 0.8) {
    const g = MOVE.GRAV, disc = vy * vy - 2 * g * (ty - fy); if (disc < 0) continue;
    const T = (vy + Math.sqrt(disc)) / g, hs = d / T;
    if (hs <= 13.4) return [(tx - fx) / T, vy, (tz - fz) / T];
  }
  return [0, vy, 0];
}
function parkMakePads() {
  PK_TRAMPS.forEach((t, i) => {
    BC(t.x, t.z, 2.0, 2.0, 0, 0.5, PKC.blue, { mat: 'metal', novis: true });
    const v = pkLaunchVel(t.x, 0.5, t.z, t.to[0], t.to[1], t.to[2], t.vy);
    World.pads.push({ x0: t.x - 0.95, z0: t.z - 0.95, x1: t.x + 0.95, z1: t.z + 0.95, y: 0.5, vx: v[0], vy: v[1], vz: v[2], i, fn: parkPadFired });
  });
  const c = PKL.cannon, v = pkLaunchVel(c.x, 0.5, c.z + 1.6, PK_CANNON_TO[0], PK_CANNON_TO[1], PK_CANNON_TO[2], 18);
  World.pads.push({ x0: c.x - 1.5, z0: c.z + 0.8, x1: c.x + 1.5, z1: c.z + 2.4, y: 0.5, vx: v[0], vy: v[1], vz: v[2], i: 9, fn: parkPadFired });
}

// ============================================================
//  SOUNDS (synth fallbacks; a sample with the same name wins)
// ============================================================
function pkSfxInit() {
  if (PARK.sfxDone || !Sfx.ctx) return; PARK.sfxDone = true;
  const ctx = Sfx.ctx, sr = ctx.sampleRate;
  const mk = (dur, fn) => { const b = ctx.createBuffer(1, Math.floor(sr * dur), sr); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / sr, i); return b; };
  const nz = () => Math.random() * 2 - 1, sq = (f, t) => (((t * f) % 1) < 0.5 ? 1 : -1);
  const defs = {
    boing: () => mk(0.6, t => { const f = 140 + 380 * Math.exp(-t * 9) + 40 * Math.sin(t * 60); return Math.sin(TAU * f * t + Math.sin(TAU * 9 * t) * 2) * Math.exp(-t * 5) * 0.7; }),
    duck_ding: () => mk(0.7, t => (Math.sin(TAU * 1568 * t) * 0.5 + Math.sin(TAU * 3136 * t) * 0.18 + Math.sin(TAU * 2350 * t) * 0.1) * Math.exp(-t * 6) * Math.min(1, t * 400)),
    balloon_pop: () => mk(0.18, t => (nz() * 0.9 + Math.sin(TAU * 220 * t) * 0.5) * Math.exp(-t * 38)),
    splash: () => mk(1.1, t => { let s = nz() * Math.exp(-t * 4) * (0.6 + 0.4 * Math.sin(t * 70)); s += Math.sin(TAU * (300 - t * 200) * t) * Math.exp(-t * 12) * 0.4; return s * 0.7; }),
    pk_boom: () => mk(0.9, t => (nz() * Math.exp(-t * 6) * 0.9 + Math.sin(TAU * (90 - t * 50) * t) * Math.exp(-t * 5) * 0.8) * 0.85),
    pk_scream: () => mk(1.6, t => { const f = 700 + 260 * Math.sin(t * 2.3) + 90 * Math.sin(t * 31); const env = Math.min(1, t * 6) * Math.max(0, 1 - t / 1.6); return (Math.sin(TAU * f * t) * 0.35 + Math.sin(TAU * f * 1.51 * t + 1) * 0.2 + nz() * 0.06) * env * (0.7 + 0.3 * Math.sin(t * 40)); }),
    pk_boo: () => mk(1.1, t => { const f = 180 + 90 * Math.sin(t * 5) - t * 60; return (Math.sin(TAU * f * t + Math.sin(TAU * 6 * t) * 3) * 0.6 + nz() * 0.08) * Math.min(1, t * 8) * Math.max(0, 1 - t / 1.1); }),
    clown_horn: () => mk(0.32, t => (sq(330, t) * 0.25 + sq(415, t) * 0.2) * Math.min(1, t * 80) * Math.max(0, 1 - t / 0.32)),
    pk_chime: () => mk(1.4, t => { let s = 0; [988, 1319, 1568, 1976, 2637].forEach((f, i) => { const u = t - i * 0.09; if (u > 0) s += Math.sin(TAU * f * u) * Math.exp(-u * 3.5) * 0.18; }); return s; }),
    pk_tada: () => mk(1.4, t => { let s = 0; [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32], [784, 0.5], [1047, 0.62]].forEach(([f, d]) => { const u = t - d; if (u > 0) s += (sq(f, u) * 0.12 + Math.sin(TAU * f * u) * 0.15) * Math.exp(-u * 4); }); return s; }),
    confetti_pop: () => mk(0.5, t => (nz() * Math.exp(-t * 18) * 0.9 + Math.sin(TAU * (160 - t * 120) * t) * Math.exp(-t * 10) * 0.6)),
    crowd_cheer: () => mk(2.2, t => { let s = 0; for (let k = 0; k < 6; k++) s += Math.sin(TAU * (300 + k * 97 + 40 * Math.sin(t * (3 + k))) * t) * 0.05; return (s + nz() * 0.25 * (0.6 + 0.4 * Math.sin(t * 11))) * Math.min(1, t * 4) * Math.max(0, 1 - t / 2.2); }),
    airhorn: () => mk(1.0, t => (sq(466, t) * 0.18 + sq(587, t) * 0.14 + sq(698, t) * 0.1) * Math.min(1, t * 50) * Math.max(0, 1 - t / 1.0)),
    coin: () => mk(0.5, t => Math.sin(TAU * (t < 0.08 ? 988 : 1319) * t) * Math.exp(-t * 7) * 0.5),
    pk_thud: () => mk(0.35, t => (Math.sin(TAU * (120 - t * 160) * t) * 0.8 + nz() * 0.3) * Math.exp(-t * 14)),
    // carousel calliope: a jolly waltz loop (positional ambience)
    carnival_loop: () => {
      const notes = [72, 76, 79, 76, 72, 76, 79, 84, 83, 79, 76, 79, 77, 74, 71, 74, 72, 76, 79, 76, 72, 76, 79, 84, 86, 84, 81, 77, 76, 72, 76, 72], bass = [48, 55, 55, 48, 55, 55, 43, 50, 50, 43, 50, 50, 48, 55, 55, 48, 55, 55, 41, 48, 48, 43, 50, 50];
      const step = 0.19, dur = notes.length * step;
      return mk(dur, t => {
        const i = Math.floor(t / step) % notes.length, u = t - Math.floor(t / step) * step, f = 440 * Math.pow(2, (notes[i] - 69) / 12);
        const b = bass[Math.floor(t / (step * 4 / 3)) % bass.length], fb = 440 * Math.pow(2, (b - 69) / 12), ub = t % (step * 4 / 3);
        const env = Math.min(1, u * 60) * Math.exp(-u * 3), envb = Math.min(1, ub * 60) * Math.exp(-ub * 6);
        return (Math.sin(TAU * f * t) * 0.22 + Math.sin(TAU * f * 2 * t) * 0.08 + sq(f, t) * 0.04) * env + Math.sin(TAU * fb * t) * 0.18 * envb;
      });
    },
  };
  for (const k in defs) if (!Sfx.buffers[k]) Sfx.buffers[k] = defs[k]();
  if (!Sfx.buffers.bell_big) Sfx.buffers.bell_big = Sfx.buffers.bell;
}
const pkSnd = (name, pos, vol = 0.8, range = 22, rate = 1) => { pkSfxInit(); return playSfx(name, { pos, vol, range, rate, occlude: true }); };

// ============================================================
//  ANIMATED MESHES
// ============================================================
function parkRender(root) {
  const n0 = PKS.length, T0 = performance.now();
  PARK.root = root; PARK.m = {};
  PARK.bulbA = new THREE.MeshBasicMaterial({ vertexColors: true }); PARK.bulbB = new THREE.MeshBasicMaterial({ vertexColors: true });
  const Bd = { gb: new GeoBuilder(), thin: new GeoBuilder(), bA: new GeoBuilder(), bB: new GeoBuilder(), flag: new GeoBuilder(), glow: new GeoBuilder(), olb: new GeoBuilder() };
  pkBuildDecor(root, Bd); const T1 = performance.now();
  pkBuildRides(root, Bd); pkAssemble(root, Bd); const T2 = performance.now();
  pkBuildSigns(root); const T3 = performance.now();
  PARK.timing = { decor: Math.round(T1 - T0), rides: Math.round(T2 - T1), signs: Math.round(T3 - T2) };
  PKS.length = n0;
  pkResetToys();
}
function pkBuildRides(root, Bd) {
  const C = PKC, M = PARK.m;
  // ---------- Ferris wheel ----------
  const Wl = PKL.wheel, wgb = new GeoBuilder(), wbulb = new GeoBuilder(), zr = 1.05;
  for (const z of [-zr, zr]) {
    gTor(wgb, 0, 0, z, Wl.R, 0.2, C.red, 0, 0, 0, 48); gTor(wgb, 0, 0, z, Wl.R * 0.62, 0.13, C.yel, 0, 0, 0, 36);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; gBeam(wgb, Math.cos(a) * 1.1, Math.sin(a) * 1.1, z, Math.cos(a) * Wl.R, Math.sin(a) * Wl.R, z, 0.1, i % 2 ? C.white : C.teal); }
    for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU; gBulb(wbulb, Math.cos(a) * (Wl.R + 0.25), Math.sin(a) * (Wl.R + 0.25), z, 0.13, PK_BULB_COLS[i % 6]); }
    gCyl(wgb, 0, 0, z, 1.7, 1.7, 0.2, 16, C.pink, Math.PI / 2);
  }
  for (let k = 0; k < Wl.n; k++) { const a = k / Wl.n * TAU; gBeam(wgb, Math.cos(a) * Wl.R, Math.sin(a) * Wl.R, -zr - 0.15, Math.cos(a) * Wl.R, Math.sin(a) * Wl.R, zr + 0.15, 0.16, C.navy); }
  pkStarGeo(wgb, 0, 0, zr + 0.2, 1.3, C.yel); pkStarGeo(wgb, 0, 0, -zr - 0.2, 1.3, C.yel);
  const wheel = new THREE.Group(); wheel.position.set(Wl.x, Wl.y, Wl.z); root.add(wheel);
  pkMesh(wgb, wheel, true, 0.05); wheel.add(new THREE.Mesh(wbulb.geometry(), PARK.bulbA));
  M.wheel = wheel;
  const cg = new GeoBuilder();
  gBox(cg, 0, -0.11, 0, 2.1, 0.22, 1.76, 0x6a6f7c);
  gBox(cg, 0, 0.5, -0.81, 2.1, 1.0, 0.14, 0xffffff); gBox(cg, -0.98, 0.5, 0, 0.14, 1.0, 1.76, 0xffffff); gBox(cg, 0.98, 0.5, 0, 0.14, 1.0, 1.76, 0xffffff);
  gBox(cg, 0, 0.9, 0.84, 2.1, 0.12, 0.08, 0xffffff);
  for (const [x, z] of [[-0.98, -0.81], [0.98, -0.81], [-0.98, 0.84], [0.98, 0.84]]) gBeam(cg, x, 1.0, z, x, 2.22, z, 0.07, 0xe8e8e8);
  mergeInto(cg, new THREE.ConeGeometry(1.62, 0.42, 4), pkM(0, 2.4, 0, 0, Math.PI / 4), 0xffffff);
  gBeam(cg, 0, 2.5, 0, 0, 2.62, 0, 0.1, 0x6a6f7c);
  gBox(cg, 0, 0.5, -0.89, 1.2, 0.5, 0.03, 0xfff3dc);
  M.cabins = pkInst(cg, root, Wl.n, true, 0.035, [0xff5fa2, 0x22c3b4, 0xffd23f, 0x3a7bd5, 0xff8c42, 0x8e5bd9, 0x9bd448, 0xe8413c, 0x6cc4ff, 0x8fe3c8]);
  // ---------- Carousel ----------
  const Cr = PKL.carousel, cgb = new GeoBuilder(), cb = new GeoBuilder();
  gCyl(cgb, 0, Cr.top / 2, 0, Cr.r, Cr.r, Cr.top, 32, C.red);
  gCyl(cgb, 0, Cr.top + 0.005, 0, Cr.r - 0.25, Cr.r - 0.25, 0.01, 32, 0xf2d7a8);
  gTor(cgb, 0, Cr.top, 0, Cr.r, 0.07, C.gold, Math.PI / 2, 0, 0, 40);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; gBox(cgb, Math.cos(a) * (Cr.r + 0.01), 0.22, -Math.sin(a) * (Cr.r + 0.01), 0.8, 0.2, 0.05, i % 2 ? C.yel : C.white, a + Math.PI / 2); }
  gCyl(cgb, 0, 3.0, 0, 1.0, 1.15, 5.2, 12, C.teal);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; gBox(cgb, Math.cos(a) * 1.05, 2.6, -Math.sin(a) * 1.05, 0.55, 1.6, 0.06, 0xbfe8ff, a + Math.PI / 2); gBox(cgb, Math.cos(a) * 1.05, 4.6, -Math.sin(a) * 1.05, 0.55, 0.5, 0.06, C.gold, a + Math.PI / 2); }
  gStripeCone(cgb, 0, 5.6, 0, 7.7, 8.7, 16, [C.red, C.white, C.yel, C.white], 0, 0.6);
  gCyl(cgb, 0, 5.45, 0, 7.75, 7.75, 0.3, 32, C.gold);
  gScallop(cgb, 0, 5.3, 0, 7.75, 28, [C.red, C.teal, C.yel], 0, 0.42);
  gStripeCone(cgb, 0, 8.7, 0, 1.0, 9.6, 8, [C.yel, C.red]);
  gBeam(cgb, 0, 9.6, 0, 0, 10.6, 0, 0.06, C.white); gBox(cgb, 0.4, 10.35, 0, 0.8, 0.45, 0.03, C.pink);
  for (let k = 0; k < Cr.horses; k++) {
    const off = k / Cr.horses * TAU, x = Cr.hr * Math.cos(off), z = -Cr.hr * Math.sin(off);
    for (let j = 0; j < 6; j++) gCyl(cgb, x, Cr.top + 0.45 + j * 0.86, z, 0.055, 0.055, 0.86, 6, j % 2 ? C.white : C.gold);
  }
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; gBulb(cb, Math.cos(a) * 7.8, 5.2, Math.sin(a) * 7.8, 0.12, PK_BULB_COLS[i % 6]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; gBulb(cb, Math.cos(a) * 3.0, 7.3, Math.sin(a) * 3.0, 0.1, PK_BULB_COLS[(i + 2) % 6]); }
  const car = new THREE.Group(); car.position.set(Cr.x, 0, Cr.z); root.add(car);
  pkMesh(cgb, car, true, 0.045); car.add(new THREE.Mesh(cb.geometry(), PARK.bulbB));
  M.carousel = car;
  // horses (facing local -z = direction of travel)
  const hg = new GeoBuilder();
  gSph(hg, 0, 0.78, 0, 0.27, 0xffffff, 0.95, 1, 2.3, 10);
  gBeam(hg, 0, 0.9, -0.45, 0, 1.38, -0.68, 0.24, 0xffffff);
  gBox(hg, 0, 1.45, -0.86, 0.22, 0.24, 0.46, 0xffffff, 0, -0.35);
  gBox(hg, 0, 1.36, -1.08, 0.2, 0.18, 0.12, 0xf0c8d0, 0, -0.35);
  for (const s of [-1, 1]) { gBox(hg, s * 0.07, 1.68, -0.72, 0.05, 0.14, 0.06, 0xffffff); gSph(hg, s * 0.115, 1.5, -0.95, 0.035, 0x1b1530, 1, 1, 1, 4); }
  for (let i = 0; i < 4; i++) gBox(hg, 0, 1.18 + i * 0.12, -0.42 - i * 0.12, 0.09, 0.14, 0.14, 0xffd23f);
  gBeam(hg, -0.14, 0.62, -0.42, -0.14, 0.36, -0.68, 0.1, 0xffffff); gBeam(hg, -0.14, 0.36, -0.68, -0.14, 0.2, -0.5, 0.09, 0xffffff);
  gBeam(hg, 0.14, 0.62, -0.42, 0.14, 0.28, -0.6, 0.1, 0xffffff); gBeam(hg, 0.14, 0.28, -0.6, 0.14, 0.12, -0.44, 0.09, 0xffffff);
  gBeam(hg, -0.14, 0.62, 0.45, -0.14, 0.2, 0.72, 0.1, 0xffffff); gBeam(hg, 0.14, 0.62, 0.45, 0.14, 0.22, 0.62, 0.1, 0xffffff);
  gBeam(hg, 0, 0.9, 0.6, 0, 0.45, 0.95, 0.12, 0xffd23f);
  gBox(hg, 0, 1.03, 0.02, 0.48, 0.1, 0.55, 0xe8413c); gBox(hg, 0, 0.88, 0.02, 0.56, 0.24, 0.36, 0x3a7bd5);
  M.horses = pkInst(hg, root, Cr.horses, true, 0.03, [0xffffff, 0xffc4dc, 0xbff2e2, 0xd8c8ff, 0xffe0b8, 0xc4e6ff, 0xfff2a8, 0xffffff]);
  // ---------- bumper cars ----------
  const bg = new GeoBuilder();
  gBox(bg, 0, 0.22, 0, 1.58, 0.32, 2.06, 0x2b2d33);
  gBox(bg, 0, 0.62, 0.1, 1.36, 0.5, 1.7, 0xffffff); gBox(bg, 0, 0.55, -0.82, 1.3, 0.36, 0.4, 0xffffff, 0, 0.35);
  gBox(bg, 0, 1.0, 0.62, 1.2, 0.55, 0.22, 0xffffff);
  gCyl(bg, 0, 1.0, -0.25, 0.2, 0.2, 0.05, 10, 0x2b2d33, 0.9); gBeam(bg, 0, 0.8, -0.1, 0, 0.98, -0.22, 0.05, 0x2b2d33);
  gSph(bg, 0, 1.35, 0.25, 0.22, 0xffffff, 1, 1, 1, 8); gBox(bg, 0, 1.05, 0.28, 0.38, 0.3, 0.26, 0xffffff);
  gSph(bg, -0.08, 1.38, 0.05, 0.04, 0x1b1530, 1, 1, 1, 4); gSph(bg, 0.08, 1.38, 0.05, 0.04, 0x1b1530, 1, 1, 1, 4);
  gBeam(bg, 0, 1.0, 0.85, 0, 5.5, 0.85, 0.05, 0xd8dce4); gIco(bg, 0, 5.5, 0.85, 0.09, 0xfff2a8);
  gSph(bg, -0.45, 0.62, -1.02, 0.09, 0xfff6b0, 1, 1, 0.5, 6); gSph(bg, 0.45, 0.62, -1.02, 0.09, 0xfff6b0, 1, 1, 0.5, 6);
  M.cars = pkInst(bg, root, PK_BUMP.n, true, 0.03, [0xff5fa2, 0x22c3b4, 0xffd23f, 0x3a7bd5, 0xff8c42]);
  // ---------- coaster ----------
  pkBuildCoaster(root, Bd);
  // ---------- drop tower ----------
  const D = PKL.drop, dt_ = Bd.gb, db = Bd.bA;
  for (let i = 0; i < 9; i++) gBox(dt_, D.x, i * 3 + 1.5, D.z, 1.6, 3.0, 1.6, i % 2 ? C.white : C.blue);
  gCyl(dt_, D.x, D.h + 0.5, D.z, 1.6, 1.6, 1.0, 12, C.red); mergeInto(dt_, new THREE.ConeGeometry(1.8, 2.4, 12), pkM(D.x, D.h + 2.2, D.z), C.yel);
  gSph(dt_, D.x, D.h + 3.5, D.z, 0.3, C.gold, 1, 1, 1, 8);
  gCyl(dt_, D.x, 0.25, D.z, 3.4, 3.6, 0.5, 16, C.purple);
  for (let i = 0; i < 26; i++) for (const [ox, oz] of [[0.82, 0], [-0.82, 0], [0, 0.82], [0, -0.82]]) gBulb(db, D.x + ox, 1 + i, D.z + oz, 0.08, PK_BULB_COLS[(i + (ox ? 1 : 3)) % 6]);
  pkSign('drop', D.x, 16, D.z + 0.83, 1.2, 4.5, 0); pkSign('drop', D.x - 0.83, 16, D.z, 1.2, 4.5, -Math.PI / 2);
  const rg = new GeoBuilder();
  gCyl(rg, 0, 0, 0, 2.2, 2.2, 0.5, 16, C.pink); gCyl(rg, 0, 0, 0, 1.0, 1.0, 0.52, 12, C.navy);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.cos(a) * 2.0, z = Math.sin(a) * 2.0; gBox(rg, x, 0.55, z, 0.5, 0.6, 0.5, C.yel, -a); gSph(rg, x * 1.12, 0.95, z * 1.12, 0.16, [0xf0c8a0, 0x8a5a3a, 0xf4d2b0][i % 3], 1, 1, 1, 6); gBeam(rg, x * 1.1, 1.0, z * 1.1, x * 1.18, 1.45, z * 1.18, 0.06, [C.red, C.blue, C.teal][i % 3]); }
  M.drop = new THREE.Group(); pkMesh(rg, M.drop, true, 0.04); root.add(M.drop);
  // ---------- shooting gallery ducks ----------
  const dg = new GeoBuilder();
  gSph(dg, 0, 0.16, 0, 0.17, 0xffd23f, 1.25, 0.95, 1, 10); gSph(dg, -0.12, 0.34, 0, 0.11, 0xffd23f, 1, 1, 1, 8);
  gBox(dg, -0.25, 0.32, 0, 0.12, 0.05, 0.09, 0xff8c42); gSph(dg, -0.17, 0.38, -0.07, 0.025, 0x1b1530, 1, 1, 1, 4); gSph(dg, -0.17, 0.38, 0.07, 0.025, 0x1b1530, 1, 1, 1, 4);
  gBox(dg, 0.17, 0.2, 0, 0.1, 0.12, 0.2, 0xffd23f, 0, 0, 0.5); gBox(dg, 0, -0.05, 0, 0.06, 0.12, 0.06, 0x6a6f7c);
  gCyl(dg, 0.02, 0.16, 0, 0.12, 0.12, 0.02, 10, 0xe8413c, 0, 0, Math.PI / 2);
  M.ducks = pkInst(dg, root, 8, true, 0.02); M.ducks.castShadow = false;
  // ---------- balloons ----------
  const blg = new GeoBuilder();
  gSph(blg, 0, 0, 0, 0.26, 0xffffff, 1, 1.18, 1, 8); gCyl(blg, 0, -0.33, 0, 0.03, 0.06, 0.07, 6, 0xffffff);
  gBeam(blg, 0, -0.36, 0, 0, -0.95, 0, 0.012, 0xf7f3ea);
  M.balloons = pkInst(blg, root, PK_BALLOONS.length, true, 0.022, PK_BALLOONS.map(b => b[3])); M.balloons.castShadow = false;
  // ---------- striker puck ----------
  const pg = new GeoBuilder(); gBox(pg, 0, 0, 0, 0.5, 0.24, 0.14, C.red); gBox(pg, 0, 0, -0.08, 0.3, 0.1, 0.04, C.gold);
  M.puck = new THREE.Group(); pkMesh(pg, M.puck, true, 0.025); root.add(M.puck);
  // ---------- dunk tank clown + target ----------
  const kg = new GeoBuilder();
  gSph(kg, 0, 0.35, 0, 0.3, 0x3a7bd5, 1, 1.1, 0.9, 10); for (let i = 0; i < 3; i++) gSph(kg, 0.27, 0.25 + i * 0.14, 0, 0.05, [C.red, C.yel, C.lime][i], 1, 1, 1, 4);
  gSph(kg, 0, 0.85, 0, 0.24, 0xfff3ec, 1, 1, 1, 10); gSph(kg, 0.23, 0.84, 0, 0.07, C.red, 1, 1, 1, 6);
  for (const s of [-1, 1]) { gSph(kg, 0, 0.95, s * 0.24, 0.14, [C.orange, C.pink][s > 0 ? 1 : 0], 1, 0.8, 1, 6); gSph(kg, 0.19, 0.95, s * 0.09, 0.035, 0x1b1530, 1, 1, 1, 4); gBeam(kg, 0.1, 0.45, s * 0.25, 0.35, 0.75, s * 0.45, 0.1, 0x3a7bd5); gSph(kg, 0.37, 0.77, s * 0.47, 0.08, 0xffffff, 1, 1, 1, 6); gBeam(kg, 0.2, 0.15, s * 0.14, 0.55, 0.05, s * 0.16, 0.13, C.yel); gSph(kg, 0.62, 0.05, s * 0.16, 0.12, C.red, 1.4, 0.7, 1, 6); }
  gBeam(kg, 0.18, 0.74, 0, 0.3, 0.7, 0, 0.09, C.red);
  mergeInto(kg, new THREE.ConeGeometry(0.16, 0.38, 8), pkM(0, 1.22, 0, 0, 0, -0.2), C.lime); gSph(kg, -0.04, 1.42, 0, 0.05, C.yel, 1, 1, 1, 4);
  M.clown = new THREE.Group(); pkMesh(kg, M.clown, true, 0.025); root.add(M.clown);
  const tg = new GeoBuilder();
  for (let i = 0; i < 4; i++) gCyl(tg, 0.012 * i, 0, 0, 0.46 - i * 0.11, 0.46 - i * 0.11, 0.04, 18, i % 2 ? C.white : C.red, 0, 0, Math.PI / 2);
  M.target = new THREE.Group(); pkMesh(tg, M.target, true, 0.025); root.add(M.target);
  // ---------- trampoline mats ----------
  const mg = new GeoBuilder(); gCyl(mg, 0, 0, 0, 0.98, 0.98, 0.06, 18, 0x2a2f45); pkStarGeo(mg, 0, 0.04, 0, 0.45, C.yel);
  M.mats = pkInst(mg, root, PK_TRAMPS.length + 1, false);
  // ---------- ghost ----------
  const gg = new GeoBuilder();
  gSph(gg, 0, 1.2, 0, 0.42, 0xffffff, 1, 1.1, 1, 12); gCyl(gg, 0, 0.7, 0, 0.42, 0.55, 0.9, 12, 0xffffff);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; gSph(gg, Math.cos(a) * 0.45, 0.25, Math.sin(a) * 0.45, 0.14, 0xffffff, 1, 1, 1, 6); }
  gSph(gg, -0.36, 1.28, -0.13, 0.08, 0x1b1530, 0.5, 1.4, 1, 6); gSph(gg, -0.36, 1.28, 0.13, 0.08, 0x1b1530, 0.5, 1.4, 1, 6); gSph(gg, -0.4, 1.02, 0, 0.11, 0x1b1530, 0.4, 1.3, 1, 6);
  gBeam(gg, 0, 0.95, -0.4, -0.3, 1.1, -0.75, 0.13, 0xffffff); gBeam(gg, 0, 0.95, 0.4, -0.3, 1.1, 0.75, 0.13, 0xffffff);
  PARK.ghostMat = toonMat(0xffffff, { vertexColors: true, transparent: true, opacity: 0.92 });
  M.ghost = new THREE.Mesh(gg.geometry(), PARK.ghostMat); M.ghost.visible = false; root.add(M.ghost);
  PARK.anim0 = true;
}
// balloon slots: [x, y, z, colour, group]  group 0 = balloon booth wall, 1 = balloon cart
const PK_BALLOONS = (() => {
  const L = [], cols = [0xff5fa2, 0xffd23f, 0x22c3b4, 0x3a7bd5, 0xff8c42, 0x9bd448, 0xe8413c, 0x8e5bd9];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) L.push([-21.3, 1.35 + r * 0.72, -7.2 + c * 0.78, cols[(r * 6 + c) % 8], 0]);
  for (let i = 0; i < 9; i++) { const a = i * 2.39, d = 0.22 + (i % 3) * 0.22; L.push([-12 + Math.cos(a) * d, 3.5 + (i % 3) * 0.35 + (i * 0.07), 28 + Math.sin(a) * d, cols[i % 8], 1]); }
  return L;
})();

// ---------------- coaster ----------------
function pkCoasterPath() {
  if (PARK.coaster) return PARK.coaster;
  const pts = [[-27, 2.6, -46], [-33, 2.6, -46], [-39, 4.6, -46], [-45, 9.2, -46], [-50.5, 13.4, -46], [-55, 14, -44.8], [-56.8, 13.2, -41.5], [-54.8, 11.4, -38.8], [-50, 6.6, -38], [-45.5, 3.4, -37.9]];
  const cx = -38.5, cy = 8.6, R = 5.4;
  for (let i = 0; i <= 12; i++) { const th = -Math.PI / 2 + i / 12 * TAU, z = lerp(-37.9, -40.6, i / 12); pts.push([cx + Math.cos(th) * R, cy + Math.sin(th) * R, z]); }
  pts.push([-32, 3.3, -40.8], [-28, 3.6, -41.6], [-25.6, 3.4, -43.6], [-25.8, 3.0, -45.4]);
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])), true, 'centripetal');
  const N = 300, P = curve.getSpacedPoints(N), Tn = [], Up = [], L = curve.getLength();
  for (let i = 0; i < N; i++) Tn.push(curve.getTangentAt(i / N).normalize());
  let up = new V3(0, 1, 0);
  for (let i = 0; i < N; i++) { const t = Tn[i]; up = up.clone().sub(t.clone().multiplyScalar(up.dot(t))).normalize(); Up.push(up); }
  // speed profile: slow chain lift up to the top, then gravity
  let ymax = -1e9, imax = 0; for (let i = 0; i < N; i++) if (P[i].y > ymax && i < N * 0.4) { ymax = P[i].y; imax = i; }
  const ds = L / N, tc = new Float32Array(N + 1);
  for (let i = 0; i < N; i++) { const lift = i >= 4 && i <= imax; const v = lift ? 3.4 : Math.sqrt(3.4 * 3.4 + 2 * 9.8 * Math.max(0, ymax - P[i].y)); tc[i + 1] = tc[i] + ds / Math.max(2.5, v); }
  PARK.coaster = { P, Tn, Up, N, tc, period: tc[N] + 1.5, dropI: imax + 6 };
  return PARK.coaster;
}
// position/orientation at a time → fills mat (Matrix4)
const _cq = new THREE.Quaternion(), _cm = new THREE.Matrix4(), _cx = new V3(), _cy = new V3(), _cz = new V3(), _cpos = new V3();
function pkCoasterIndex(tt) {
  const K = pkCoasterPath(), T = ((tt % K.period) + K.period) % K.period;
  if (T >= K.tc[K.N]) return 0;
  let lo = 0, hi = K.N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (K.tc[m] <= T) lo = m; else hi = m; }
  return lo + (T - K.tc[lo]) / Math.max(1e-4, K.tc[lo + 1] - K.tc[lo]);
}
function pkCoasterMatrix(fi, out) {
  const K = pkCoasterPath(), N = K.N, i0 = ((Math.floor(fi) % N) + N) % N, i1 = (i0 + 1) % N, f = fi - Math.floor(fi);
  _cpos.copy(K.P[i0]).lerp(K.P[i1], f);
  _cz.copy(K.Tn[i0]).lerp(K.Tn[i1], f).normalize().negate();
  _cy.copy(K.Up[i0]).lerp(K.Up[i1], f).normalize();
  _cx.crossVectors(_cy, _cz).normalize(); _cy.crossVectors(_cz, _cx);
  out.makeBasis(_cx, _cy, _cz); out.setPosition(_cpos.x + _cy.x * 0.28, _cpos.y + _cy.y * 0.28, _cpos.z + _cy.z * 0.28);
  return out;
}
function pkBuildCoaster(root, Bd) {
  const K = pkCoasterPath(), C = PKC, gb = Bd.gb;
  const side = new V3(), a = new V3(), b = new V3();
  for (let i = 0; i < K.N; i++) {
    const j = (i + 1) % K.N, p = K.P[i], q = K.P[j];
    for (const s of [-1, 1]) {
      side.crossVectors(K.Tn[i], K.Up[i]).normalize().multiplyScalar(0.48 * s); a.copy(p).add(side);
      side.crossVectors(K.Tn[j], K.Up[j]).normalize().multiplyScalar(0.48 * s); b.copy(q).add(side);
      gBeam(gb, a.x, a.y, a.z, b.x, b.y, b.z, 0.12, C.red);
    }
    a.copy(p).addScaledVector(K.Up[i], -0.3); b.copy(q).addScaledVector(K.Up[j], -0.3);
    gBeam(gb, a.x, a.y, a.z, b.x, b.y, b.z, 0.24, C.red);
    if (i % 2 === 0) { side.crossVectors(K.Tn[i], K.Up[i]).normalize(); a.copy(p).addScaledVector(side, -0.55).addScaledVector(K.Up[i], -0.12); b.copy(p).addScaledVector(side, 0.55).addScaledVector(K.Up[i], -0.12); gBeam(gb, a.x, a.y, a.z, b.x, b.y, b.z, 0.1, C.navy); }
    if (i % 10 === 0 && K.Up[i].y > 0.6 && p.y > 1.6) { gBeam(gb, p.x, 0, p.z, p.x, p.y - 0.32, p.z, 0.32, C.yel); gBox(gb, p.x, 0.15, p.z, 0.7, 0.3, 0.7, C.navy); }
  }
  // loop legs
  for (const s of [-1, 1]) { gBeam(gb, -38.5 + s * 4.6, 0, -39.2, -38.5 + s * 1.2, 8.6, -39.2, 0.36, C.yel); }
  gBeam(gb, -38.5, 0, -39.2, -38.5, 3.0, -39.2, 0.3, C.yel);
  // station roof
  gBox(gb, -30, 0.3, -46, 7, 0.6, 3.6, C.white); for (const x of [-33, -27]) for (const z of [-47.6, -44.4]) gBeam(gb, x, 0.6, z, x, 4.6, z, 0.2, C.yel);
  gStripeCone(gb, -30, 4.6, -46, 4.6, 5.8, 8, [C.pink, C.white], Math.PI / 8);
  // train cars
  const tg = new GeoBuilder();
  gBox(tg, 0, 0.3, 0, 1.2, 0.5, 1.7, 0xffffff); gBox(tg, 0, 0.62, 0.72, 1.2, 0.3, 0.22, 0xffffff);
  gBox(tg, 0, 0.62, -0.75, 1.2, 0.35, 0.2, 0xffffff, 0, -0.4);
  for (const z of [-0.3, 0.4]) for (const s of [-1, 1]) { gSph(tg, s * 0.28, 0.95, z, 0.17, [0xf0c8a0, 0x8a5a3a, 0xf4d2b0, 0xffd9b0][(z > 0 ? 2 : 0) + (s > 0 ? 1 : 0)], 1, 1, 1, 6); gBeam(tg, s * 0.28, 0.8, z, s * 0.42, 1.45, z - 0.1, 0.07, [C.yel, C.pink, C.teal, C.lime][(z > 0 ? 2 : 0) + (s > 0 ? 1 : 0)]); }
  for (const z of [-0.6, 0.6]) for (const s of [-1, 1]) gCyl(tg, s * 0.62, 0.05, z, 0.14, 0.14, 0.1, 8, 0x2b2d33, 0, 0, Math.PI / 2);
  PARK.m.train = pkInst(tg, root, 3, true, 0.03, [0xe8413c, 0xffd23f, 0x3a7bd5]);
}

// ============================================================
//  TOY STATE + PER-FRAME
// ============================================================
function pkResetToys() {
  PARK.ducks = new Array(8).fill(0).map(() => ({ down: false, t: -9 }));
  PARK.ballons = PK_BALLOONS.map(() => ({ up: true, t: -9 }));
  PARK.strike = null; PARK.dunkT = -99; PARK.targetT = -99; PARK.ghostT = -99; PARK.ghostCd = 0;
  PARK.mats = new Array(PK_TRAMPS.length + 1).fill(0).map(() => ({ x: 0, v: 0 }));
  PARK.duckPrize = false; PARK.hostPop = null; PARK.hostDunkT = 0; PARK.hostStrikeT = 0;
  PARK.musicT = 0; PARK.lapScream = -1; PARK.dropScream = -1; PARK.clkSend = 0; PARK.fortuneCd = 0; PARK.bumpCd = 0; PARK.hostDuck = null;
}
const _pm = new THREE.Matrix4(), _pq2 = new THREE.Quaternion(), _pe2 = new THREE.Euler(), _pp = new V3(), _psc = new V3();
function pkSetInst(mesh, i, x, y, z, rx, ry, rz, s = 1) {
  _pe2.set(rx, ry, rz, 'YXZ'); _pq2.setFromEuler(_pe2); _pp.set(x, y, z); _psc.set(s, s, s);
  mesh.setMatrixAt(i, _pm.compose(_pp, _pq2, _psc));
}
function parkTick(dt) {
  const t = parkClock();
  moverStepAll(t);
  if (Net.mode === 'host' && (PARK.clkSend -= dt) <= 0) { PARK.clkSend = 2; netBroadcast({ t: 'map', k: 'clk', T: r3(G.hostT) }); }
  if (!PARK.anim0 || !PARK.m || !PARK.m.wheel) return;
  pkAnimate(t, dt);
}
function pkAnimate(t, dt) {
  const M = PARK.m, nt = now();
  // chase lights
  if (PARK.bulbA) { const k = 0.72 + 0.28 * Math.sin(nt * 5); PARK.bulbA.color.setScalar(k); PARK.bulbB.color.setScalar(1.72 - k); }
  // Ferris wheel + cabins (from the movers so visuals match collision exactly)
  const Wl = PKL.wheel; M.wheel.rotation.z = t * TAU / Wl.period;
  const L = World.movers;
  let ci = 0, hi = 0, bi = 0;
  for (const m of L) {
    if (m.kind === 'cabin') { pkSetInst(M.cabins, ci++, m.px, m.py, m.pz, 0, 0, Math.sin(t * 1.3 + ci) * 0.03); }
    else if (m.kind === 'horse') {
      const hr = PKL.carousel.hr; pkSetInst(M.horses, hi++, m.px + hr * Math.cos(m.yaw), m.py, m.pz - hr * Math.sin(m.yaw), 0, m.yaw, 0);
    } else if (m.kind === 'car') { pkSetInst(M.cars, bi++, m.px, m.py, m.pz, 0, m.yaw, 0); }
  }
  M.cabins.instanceMatrix.needsUpdate = true; M.horses.instanceMatrix.needsUpdate = true; M.cars.instanceMatrix.needsUpdate = true;
  M.carousel.rotation.y = t * TAU / PKL.carousel.period;
  // coaster train
  const K = pkCoasterPath(), fi = pkCoasterIndex(t);
  for (let i = 0; i < 3; i++) { M.train.setMatrixAt(i, pkCoasterMatrix(fi - i * 3.3, _cm)); }
  M.train.instanceMatrix.needsUpdate = true;
  const lap = Math.floor(t / K.period);
  if (fi > K.dropI && fi < K.dropI + 4 && PARK.lapScream !== lap) { PARK.lapScream = lap; const p = K.P[K.dropI]; pkSnd('pk_scream', [p.x, p.y, p.z], 0.9, 40); }
  // drop tower: 16 s cycle (rise, hang, FALL, brake)
  const D = PKL.drop, cyc = 16, u = ((t % cyc) + cyc) % cyc;
  let y = 1.0;
  if (u < 1) y = 1.0; else if (u < 8) y = 1.0 + (D.h - 3.5) * smooth((u - 1) / 7); else if (u < 9.6) y = D.h - 2.5; else if (u < 10.9) { const f = u - 9.6; y = Math.max(4, D.h - 2.5 - 0.5 * 18 * f * f); } else if (u < 12) { const f = (u - 10.9) / 1.1; y = 1.0 + 3 * (1 - f) * Math.abs(Math.cos(f * 6)); } else y = 1.0;
  M.drop.position.set(D.x, y, D.z); M.drop.rotation.y = u < 8 ? (u - 1) * 0.15 : 1.05;
  const dc = Math.floor(t / cyc); if (u > 9.6 && u < 10 && PARK.dropScream !== dc) { PARK.dropScream = dc; pkSnd('pk_scream', [D.x, D.h - 3, D.z], 1.0, 45, 1.15); }
  // ducks (conveyor)
  for (let i = 0; i < 8; i++) {
    const row = i < 4 ? 0 : 1, s = ((t * 1.15 + (i % 4) * 2.1) % 8.4 + 8.4) % 8.4, z = row ? 1.2 - s : -7.2 + s, d = PARK.ducks[i];
    const edge = Math.min(1, s / 0.45, (8.4 - s) / 0.45);
    if (d.down && nt - d.t > 10) { d.down = false; d.t = nt; }      // a knocked duck pops back up after a while
    const e2 = nt - d.t, fl = d.down ? Math.min(1, e2 / 0.22) : 0;
    const sc = d.down ? (e2 > 4 ? Math.max(0.0001, 1 - (e2 - 4) * 3) : 1) : Math.min(1, Math.max(0.0001, e2 / 0.3));
    pkSetInst(M.ducks, i, 21.05, row ? 2.42 : 1.52, z, (row ? -1 : 1) * fl * 1.45, row ? -Math.PI / 2 : Math.PI / 2, 0, Math.max(0.0001, edge * sc));
    d.pos = d.pos || new V3(); d.pos.set(21.05 - 0.05, (row ? 2.42 : 1.52) + 0.2, z); d.vis = edge > 0.5 && !d.down;
  }
  M.ducks.instanceMatrix.needsUpdate = true;
  // balloons (sway)
  for (let i = 0; i < PK_BALLOONS.length; i++) {
    const b = PK_BALLOONS[i], st = PARK.ballons[i], sw = Math.sin(nt * 1.3 + i * 1.7) * 0.05;
    const grow = st.up ? Math.min(1, (nt - st.t) / 0.4) : 0;
    pkSetInst(M.balloons, i, b[0] + (b[4] ? sw : 0), b[1] + Math.sin(nt * 2 + i) * 0.03, b[2] + sw, sw * 0.6, 0, sw, st.up ? Math.max(0.01, grow) : 0.0001);
  }
  M.balloons.instanceMatrix.needsUpdate = true;
  // high striker puck
  const S = PKL.striker, sk = PARK.strike;
  let py = 0.62;
  if (sk) {
    const e = nt - sk.t, top = 0.62 + sk.s * 7.05, up = 0.25 + sk.s * 0.35;
    if (e < up) py = 0.62 + (top - 0.62) * (1 - Math.pow(1 - e / up, 2.4));
    else { const f = e - up; py = Math.max(0.62, top - 0.5 * 20 * f * f); if (py <= 0.62 && e > up + 0.2) PARK.strike = null; }
    if (!sk.rung && e >= up * 0.92) { sk.rung = true; if (sk.s >= 0.96) { pkSnd('bell_big', [S.x, 7.9, S.z - 0.6], 1, 50); pkSnd('crowd_cheer', [S.x, 3, S.z], 0.7, 30); Fx.confetti(new V3(S.x, 8.2, S.z - 0.6), 70); pkCard('DING DING DING!', sk.mine ? 'HERO! You rang the bell! 🔔' : `${sk.name} rang the bell!`); } else pkSnd('pk_thud', [S.x, top, S.z - 0.5], 0.6, 18, 1.6); }
  }
  M.puck.position.set(S.x, py, S.z - 0.27);
  // dunk tank
  const dk = PKL.dunk, de = nt - PARK.dunkT;
  let cyy = 2.28, ctilt = 0;
  if (de < 0.35) { cyy = 2.28 - 2.0 * (de / 0.35) * (de / 0.35); ctilt = de * 3; }
  else if (de < 4) { cyy = 0.28 + Math.sin(de * 3) * 0.06; ctilt = 1.0; }
  else if (de < 5) { const f = de - 4; cyy = 0.28 + 2.0 * smooth(f); ctilt = 1 - f; }
  M.clown.position.set(dk.x - 1.5, cyy, dk.z - 0.3); M.clown.rotation.set(0, 0, ctilt * 0.5);
  const te = nt - PARK.targetT;
  M.target.position.set(dk.x + 2.1, 2.2, dk.z + 2.0); M.target.rotation.set(0, 0, te < 1.5 ? Math.sin(te * 14) * Math.exp(-te * 3) * 0.8 : 0);
  // trampoline mats (springy)
  PK_TRAMPS.concat([{ x: PKL.cannon.x, z: PKL.cannon.z + 1.6, c: 1 }]).forEach((tp, i) => {
    const s = PARK.mats[i]; s.v += (-s.x * 220 - s.v * 9) * dt; s.x += s.v * dt;
    if (tp.c) pkSetInst(M.mats, i, tp.x, 0.52 + s.x * 0.5, tp.z, 0, 0, 0, 0.0001);
    else pkSetInst(M.mats, i, tp.x, 0.52 + s.x, tp.z, 0, 0, 0, 1);
  });
  M.mats.instanceMatrix.needsUpdate = true;
  // ghost (local scare in the haunted house east hall)
  pkGhost(nt, dt);
  pkMusic();
  pkHints(dt);
  if (PARK.fortuneCd > 0) PARK.fortuneCd -= dt;
  if (PARK.bumpCd > 0) PARK.bumpCd -= dt;
}
// carousel organ: one looping source, volume follows the distance to the carousel
function pkMusic() {
  pkSfxInit();
  const ctx = Sfx.ctx; if (!ctx || ctx.state !== 'running') return;
  if (!PARK.loopSrc) {
    const buf = Sfx.buffers.carnival_loop; if (!buf) return;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(Sfx.master); src.start();
    PARK.loopSrc = src; PARK.loopGain = g;
  }
  const c = R.camera.position, C = PKL.carousel, d = Math.hypot(c.x - C.x, c.z - C.z);
  const v = G.mode === 'play' && !document.hidden ? 0.5 / (1 + Math.pow(d / 12, 2)) : 0;
  PARK.loopGain.gain.setTargetAtTime(v, ctx.currentTime, 0.2);
}
function pkStopMusic() { if (PARK.loopSrc) { try { PARK.loopSrc.stop(); } catch (e) { } PARK.loopSrc.disconnect(); PARK.loopSrc = null; PARK.loopGain = null; } }
function pkGhost(nt, dt) {
  const M = PARK.m, gh = M.ghost, me = G.me, home = [57.4, 0.2, 27];
  const e = nt - PARK.ghostT;
  if (e > 3 && G.alive && Math.hypot(me.pos.x - 53.6, me.pos.z - 26.5) < 3.6 && me.pos.y < 2 && nt > PARK.ghostCd) {
    PARK.ghostT = nt; PARK.ghostCd = nt + 18;
    PARK.ghostFrom = [home[0], home[1], home[2]]; PARK.ghostTo = [me.pos.x + 0.9, me.pos.y + 0.2, me.pos.z];
    pkSnd('pk_boo', [home[0], 1.5, home[2]], 1.0, 20); G.cam.shake = Math.min(1, G.cam.shake + 0.35);
  }
  if (e < 2.2 && PARK.ghostFrom) {
    gh.visible = true;
    const k = Math.min(1, e / 0.45), back = e > 1.2 ? smooth(Math.min(1, (e - 1.2) / 1.0)) : 0;
    const f = PARK.ghostFrom, to = PARK.ghostTo, kk = smooth(k) * (1 - back);
    gh.position.set(lerp(f[0], to[0], kk), lerp(f[1], to[1], kk) + Math.sin(e * 9) * 0.08, lerp(f[2], to[2], kk));
    gh.rotation.set(0, Math.atan2(-(to[2] - f[2]), -(to[0] - f[0])) * 0 + 0, Math.sin(e * 7) * 0.15);
    gh.scale.setScalar(0.6 + kk * 0.7);
    PARK.ghostMat.opacity = 0.92 * (1 - back);
  } else gh.visible = false;
}

// ============================================================
//  INTERACTIONS (local player) + NET
// ============================================================
// HUD card for fortunes / prizes / bell
function pkCard(title, text, col) {
  let el = document.getElementById('pkCard');
  if (!el) {
    el = document.createElement('div'); el.id = 'pkCard';
    el.style.cssText = 'position:fixed;left:50%;top:21%;transform:translate(-50%,-10px) rotate(-2deg);min-width:260px;max-width:440px;padding:14px 22px 16px;background:#fff3dc;border:4px solid #1b1530;border-radius:14px;box-shadow:6px 6px 0 #1b1530,0 0 0 8px rgba(255,95,162,.55);font:20px RMark,"Comic Sans MS",sans-serif;color:#2a1840;text-align:center;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:30';
    (document.getElementById('hud') || document.body).appendChild(el);
  }
  el.innerHTML = `<div style="font:30px RBang,Impact,sans-serif;letter-spacing:1px;color:${col || '#e8413c'};text-shadow:2px 2px 0 #1b1530;margin-bottom:4px">${escapeHtml(title)}</div>${escapeHtml(text)}`;
  el.style.opacity = 1; el.style.transform = 'translate(-50%,0) rotate(-2deg)';
  clearTimeout(pkCard.h); pkCard.h = setTimeout(() => { el.style.opacity = 0; el.style.transform = 'translate(-50%,-10px) rotate(-2deg)'; }, 4200);
}
const PK_FORTUNES = [
  'You will find a lost fry in your pocket. Eat it. Or don\'t.', 'Your next headshot is closer than you think.', 'A teacher will say "pop quiz". Stay strong.',
  'Beware of the clown. He remembers.', 'Your aim is great. Your sense of direction... less so.', 'Today is a good day to plant the bomb on A.',
  'The carousel horse believes in you.', 'You will win the next round. Probably. Maybe. Ask again.', 'Never trust a duck with a target on it.',
  'Someone is camping in the haunted house. It\'s the ghost.', 'Great fortune awaits... after homework.', 'You will slide-jump into greatness.',
  'The Ferris wheel sees everything.', 'A bumper car will bump you. It is your destiny.', 'Lucky number: 7. Unlucky number: the bomb timer.',
  'Your teddy bear prize is waiting in another dimension.', 'Cotton candy fixes most problems.', 'Do not feed the coaster.',
];
function parkPadFired(pd, e) {
  const i = pd.i, cannon = i === 9;
  pkSfxInit();
  if (cannon) {
    const c = PKL.cannon;
    pkSnd('pk_boom', [c.x, 1.5, c.z], 0.9, 35); pkSnd('confetti_pop', [c.x, 2, c.z], 1, 30); pkSnd('airhorn', [c.x, 2, c.z], 0.45, 30); G.cam.shake = Math.min(1.5, G.cam.shake + 0.9);
    pkPuff(c.x, 2.6, c.z - 0.2, 16); Fx.confetti(new V3(c.x, 2.8, c.z - 0.3), 40);
    pkCard('HUMAN CANNONBALL!', 'Wheeeeeee!', '#ff8c42');
  } else {
    if (PARK.mats && PARK.mats[i]) PARK.mats[i].v -= 6;
    pkSnd('boing', [pd.x0 + 0.95, 0.6, pd.z0 + 0.95], 0.9, 18, rand(0.95, 1.08));
  }
  netToHost({ t: 'map', k: 'pad', i });
}
function parkBumped(m, e) {
  if (typeof G === 'undefined' || e !== G.me || PARK.bumpCd > 0) return;
  PARK.bumpCd = 0.6;
  const dx = e.pos.x - m.px, dz = e.pos.z - m.pz, L = Math.hypot(dx, dz) || 1;
  e.vel.x += dx / L * 7; e.vel.z += dz / L * 7; if (e.ground) { e.vel.y = 4.2; e.ground = false; }
  G.cam.shake = Math.min(1, G.cam.shake + 0.35);
  pkSnd('clown_horn', [m.px, 1, m.pz], 0.8, 16, rand(0.9, 1.15)); pkSnd('pk_thud', [m.px, 0.5, m.pz], 0.6, 12);
}
function pkPuff(x, y, z, n) { for (let i = 0; i < n; i++) spawnP(x, y, z, rand(-2, 2), rand(0.5, 3), rand(-2, 2), rand(0.6, 1.1), rand(0.25, 0.45), pick([0xf2efe8, 0xd8d4cc, 0xfff6e0]), -1, 2.5, 0); }
function pkSplash(x, y, z) {
  for (let i = 0; i < 40; i++) spawnP(x + rand(-0.6, 0.6), y, z + rand(-0.6, 0.6), rand(-2.5, 2.5), rand(3, 7), rand(-2.5, 2.5), rand(0.5, 1.0), rand(0.05, 0.11), pick([0x6fd8ff, 0xbff0ff, 0x4fc3e8, 0xffffff]), 16, 0.6, 0, 0.9);
  pkSnd('splash', [x, y, z], 1, 24);
}
function pkPop(i) {
  const b = PK_BALLOONS[i];
  for (let k = 0; k < 14; k++) spawnP(b[0], b[1], b[2], rand(-3, 3), rand(-1, 3), rand(-3, 3), rand(0.8, 1.4), rand(0.04, 0.08), b[3], 6, 1.5, 3);
  pkSnd('balloon_pop', [b[0], b[1], b[2]], 0.9, 20, rand(0.9, 1.2));
}
// ray vs a sphere
function pkRaySph(ox, oy, oz, dx, dy, dz, cx, cy, cz, r, maxT) {
  const qx = cx - ox, qy = cy - oy, qz = cz - oz, tc = qx * dx + qy * dy + qz * dz;
  if (tc < 0 || tc - r > maxT) return -1;
  const d2 = qx * qx + qy * qy + qz * qz - tc * tc; if (d2 > r * r) return -1;
  const t = tc - Math.sqrt(r * r - d2); return t <= maxT ? Math.max(0, t) : -1;
}
function parkShot(ox, oy, oz, dx, dy, dz, maxT) {
  if (!PARK.ducks || !PARK.m) return;
  let best = maxT + 0.05, hit = null;
  const T = PKL.tent, dk = PKL.dunk;
  PARK.ducks.forEach((d, i) => { if (d.vis && d.pos) { const t = pkRaySph(ox, oy, oz, dx, dy, dz, d.pos.x, d.pos.y, d.pos.z, 0.24, best); if (t >= 0) { best = t; hit = ['duck', i]; } } });
  PK_BALLOONS.forEach((b, i) => { if (PARK.ballons[i].up) { const t = pkRaySph(ox, oy, oz, dx, dy, dz, b[0], b[1], b[2], 0.3, best); if (t >= 0) { best = t; hit = ['pop', i]; } } });
  { const t = pkRaySph(ox, oy, oz, dx, dy, dz, dk.x + 2.1, 2.2, dk.z + 2.0, 0.48, best); if (t >= 0) { best = t; hit = ['dunk', 0]; } }
  for (const s of [0, 1]) { const t = pkRaySph(ox, oy, oz, dx, dy, dz, T.x - 4.2, 1.2, T.z + (s ? 3.6 : -3.6) - 0.6, 0.6, best); if (t >= 0) { best = t; hit = ['cc', s]; } }
  if (!hit) return;
  const [k, i] = hit;
  if (k === 'duck') { if (pkDuckDown(i, true)) netToHost({ t: 'map', k: 'duck', i }); }
  else if (k === 'pop') { if (pkBalloonPop(i)) netToHost({ t: 'map', k: 'pop', i }); }
  else if (k === 'dunk') { if (pkDunk(true)) netToHost({ t: 'map', k: 'dunk' }); }
  else if (k === 'cc') { if (pkConfettiCannon(i)) netToHost({ t: 'map', k: 'cc', i }); }
}
function pkDuckDown(i, mine) {
  const d = PARK.ducks[i]; if (!d || d.down) return false;
  d.down = true; d.t = now();
  pkSnd('duck_ding', [21, 2, d.pos ? d.pos.z : -3], 0.9, 25, 1 + (i % 4) * 0.06);
  if (d.pos) for (let k = 0; k < 6; k++) spawnP(d.pos.x, d.pos.y, d.pos.z, rand(-1, 1), rand(1, 3), rand(-1, 1), 0.5, 0.05, 0xffd23f, 12, 1, 2);
  if (mine) hudHitmarker('hit');
  return true;
}
function pkBalloonPop(i) { const s = PARK.ballons[i]; if (!s || !s.up) return false; s.up = false; s.t = now(); pkPop(i); return true; }
function pkDunk(mine) {
  const nt = now(); PARK.targetT = nt;
  if (nt - PARK.dunkT < 5.2) { pkSnd('duck_ding', [PKL.dunk.x + 2.1, 2.2, PKL.dunk.z + 2], 0.5, 18, 0.8); return false; }
  PARK.dunkT = nt; const dk = PKL.dunk;
  pkSnd('duck_ding', [dk.x + 2.1, 2.2, dk.z + 2], 0.9, 22, 1.2); pkSnd('clown_horn', [dk.x - 1.5, 2.2, dk.z], 0.6, 20, 0.8); setTimeout(() => pkSnd('crowd_cheer', [dk.x, 2, dk.z], 0.5, 25), 450);
  setTimeout(() => pkSplash(dk.x - 1.5, 1.05, dk.z), 300);
  if (mine) { hudHitmarker('hs'); pkCard('SPLASH!', 'You dunked the clown! 🤡💦', '#22c3b4'); }
  return true;
}
function pkConfettiCannon(i) {
  const nt = now(); PARK.ccT = PARK.ccT || [0, 0]; if (nt - PARK.ccT[i] < 1.2) return false; PARK.ccT[i] = nt;
  const T = PKL.tent, x = T.x - 4.2, z = T.z + (i ? 3.6 : -3.6) - 0.6;
  pkSnd('confetti_pop', [x, 1.2, z], 1, 28);
  const cols = [0xff5a4e, 0xffd23f, 0x2ec4b6, 0x3a86ff, 0xff6fb5, 0x7bd148];
  for (let k = 0; k < 70; k++) spawnP(x, 1.5, z, rand(-2.5, 2.5), rand(7, 13), rand(-3.5, 1.0), rand(2, 3.2), rand(0.05, 0.1), pick(cols), 6, 1.4, 3);
  pkPuff(x, 1.4, z, 6);
  return true;
}
function parkMelee(heavy) {
  const S = PKL.striker, me = G.me, px = S.x, pz = S.z + 0.25;
  const dx = px - me.pos.x, dz = pz - me.pos.z, d = Math.hypot(dx, dz);
  if (d > 2.3 || me.pos.y > 1.2) return;
  const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  if ((dx * fx + dz * fz) / (d || 1) < 0.45 || me.pitch > 0.2) return;
  if (PARK.strike && now() - PARK.strike.t < 1.6) return;
  const s = heavy ? (Math.random() < 0.55 ? 1 : rand(0.72, 0.95)) : (Math.random() < 0.12 ? 1 : rand(0.25, 0.85));
  setTimeout(() => { pkStrike(s, true, ''); netToHost({ t: 'map', k: 'strike', s: r2(s) }); }, heavy ? 160 : 90);
}
function pkStrike(s, mine, name) {
  const S = PKL.striker;
  PARK.strike = { t: now(), s: clamp(s, 0, 1), mine, name, rung: false };
  pkSnd('pk_thud', [S.x, 0.5, S.z + 0.3], 1, 20); pkSnd('boing', [S.x, 1, S.z], 0.35, 14, 1.8);
  for (let k = 0; k < 10; k++) spawnP(S.x, 0.6, S.z + 0.3, rand(-2, 2), rand(1, 3), rand(-1, 2), 0.4, 0.05, 0xffd23f, 14, 1, 2);
}
function parkKey(code) {
  if (code !== 'KeyE' || !PARK.ducks) return false;
  const meP = G.players.get(G.localId); if (isPH() && meP && meP.role === 'H') return false;
  const F = PKL.fortune, me = G.me, fx = F.x + Math.sin(F.ry) * 1.1, fz = F.z + Math.cos(F.ry) * 1.1;
  if (Math.hypot(me.pos.x - fx, me.pos.z - fz) > 1.8 || me.pos.y > 1) return false;
  if (PARK.fortuneCd > 0) return true;
  PARK.fortuneCd = 3.5;
  pkSnd('coin', [F.x, 1.2, F.z], 0.8, 12); setTimeout(() => pkSnd('pk_chime', [F.x, 1.6, F.z], 0.9, 14), 250);
  for (let k = 0; k < 16; k++) spawnP(fx - Math.sin(F.ry) * 0.6, 1.4, fz - Math.cos(F.ry) * 0.6, rand(-0.8, 0.8), rand(0.5, 2), rand(-0.8, 0.8), rand(0.8, 1.4), rand(0.03, 0.06), pick([0x9ff0ff, 0xd8c8ff, 0xfff06a]), -0.5, 1.5, 2);
  PARK.lastFortune = (PARK.lastFortune ?? randi(0, PK_FORTUNES.length - 1)) + randi(1, PK_FORTUNES.length - 1);
  pkCard('MADAME ZOLTA SAYS…', PK_FORTUNES[PARK.lastFortune % PK_FORTUNES.length], '#8e5bd9');
  return true;
}
// little prompts when standing next to a toy
function pkHints(dt) {
  PARK.hintT = (PARK.hintT || 0) - dt; if (PARK.hintT > 0) return; PARK.hintT = 0.2;
  let el = document.getElementById('pkHint');
  if (!el) { el = document.createElement('div'); el.id = 'pkHint'; el.style.cssText = 'position:fixed;left:50%;bottom:23%;transform:translateX(-50%);padding:6px 14px;background:rgba(27,21,48,.82);border:2px solid #ffd23f;border-radius:10px;color:#fff3dc;font:18px RBang,Impact,sans-serif;letter-spacing:1px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:29'; (document.getElementById('hud') || document.body).appendChild(el); }
  const me = G.me, F = PKL.fortune, S = PKL.striker;
  let txt = '';
  if (G.alive && me.pos.y < 1.2) {
    if (Math.hypot(me.pos.x - (F.x + Math.sin(F.ry) * 1.1), me.pos.z - (F.z + Math.cos(F.ry) * 1.1)) < 1.8) txt = 'E · ASK MADAME ZOLTA';
    else if (Math.hypot(me.pos.x - S.x, me.pos.z - (S.z + 1.2)) < 2.0) txt = 'KNIFE THE PAD · RIGHT-CLICK = HEAVY SWING';
  }
  if (el.textContent !== txt) el.textContent = txt;
  el.style.opacity = txt ? 1 : 0;
}
// ---------------- host: validate + relay ----------------
function parkHostMsg(msg, p) {
  if (!msg || !PARK.ducks) return;
  const nt = now(); p._pkB = Math.min(16, (p._pkB ?? 16) + (nt - (p._pkT || nt)) * 10); p._pkT = nt; if (p._pkB < 1) return; p._pkB--;
  const k = msg.k, i = msg.i | 0;
  if (k === 'duck') {
    if (i < 0 || i > 7) return;
    if (PARK.ducks[i] && PARK.ducks[i].down && p.id !== G.localId) return; // already down
    if (p.id !== G.localId) pkDuckDown(i, false);
    netBroadcast({ t: 'map', k: 'duck', i }, p.id);
    if (PARK.ducks.every(d => d.down) && !PARK.duckPrize) {
      PARK.duckPrize = true;
      netBroadcast({ t: 'map', k: 'ducks', n: p.name });
      G.timers.after(5, () => { PARK.duckPrize = false; netBroadcast({ t: 'map', k: 'duckreset' }); });
    }
  } else if (k === 'pop') {
    if (i < 0 || i >= PK_BALLOONS.length) return;
    PARK.hostPop = PARK.hostPop || new Set();
    if (PARK.hostPop.has(i)) return; // already popped — one regrow timer per balloon
    PARK.hostPop.add(i);
    netBroadcast({ t: 'map', k: 'pop', i }, p.id);
    G.timers.after(18, () => { PARK.hostPop && PARK.hostPop.delete(i); netBroadcast({ t: 'map', k: 'grow', i }); });
  } else if (k === 'dunk') { if (nt < (PARK.hostDunkT || 0)) return; PARK.hostDunkT = nt + 4; netBroadcast({ t: 'map', k: 'dunk' }, p.id); }
  else if (k === 'cc') { if (i === 0 || i === 1) netBroadcast({ t: 'map', k: 'cc', i }, p.id); }
  else if (k === 'strike') { if (nt < (PARK.hostStrikeT || 0)) return; PARK.hostStrikeT = nt + 1.6; netBroadcast({ t: 'map', k: 'strike', s: clamp(+msg.s || 0, 0, 1), n: p.name }, p.id); }
  else if (k === 'pad') { if (i >= 0 && i <= 9 && nt >= (p._pkPad || 0)) { p._pkPad = nt + 0.9; netBroadcast({ t: 'map', k: 'pad', i }, p.id); } }
}
// ---------------- every client ----------------
function parkClientMsg(msg) {
  if (!msg) return;
  const k = msg.k, i = msg.i | 0;
  if (k === 'clk') { if (Net.mode !== 'host') { const off = msg.T - now(); PARK.clkOff = PARK.clkOff === null || Math.abs(off - PARK.clkOff) > 1 ? off : lerp(PARK.clkOff, off, 0.2); } return; }
  if (!PARK.ducks) return;
  if (k === 'duck') { if (Net.mode !== 'host') pkDuckDown(i, false); }
  else if (k === 'ducks') {
    const S = PKL.gallery; Fx.confetti(new V3(17, 2.6, -3), 90); pkSnd('pk_tada', [17, 2, -3], 0.8, 40); pkSnd('crowd_cheer', [17, 2, -3], 0.9, 40); pkSnd('airhorn', [17, 2, -3], 0.4, 40);
    pkCard('ALL DUCKS DOWN!', `${msg.n || 'Someone'} wins a GIANT TEDDY BEAR! 🧸`, '#ffb02e');
  }
  else if (k === 'duckreset') { for (const d of PARK.ducks) { d.down = false; d.t = now(); } }
  else if (k === 'pop') pkBalloonPop(i);
  else if (k === 'grow') { const s = PARK.ballons[i]; if (s && !s.up) { s.up = true; s.t = now(); } }
  else if (k === 'dunk') pkDunk(false);
  else if (k === 'cc') pkConfettiCannon(i);
  else if (k === 'strike') pkStrike(+msg.s || 0, false, msg.n || 'Someone');
  else if (k === 'pad') {
    if (i === 9) { const c = PKL.cannon; pkSnd('pk_boom', [c.x, 1.5, c.z], 0.9, 35); pkSnd('confetti_pop', [c.x, 2, c.z], 1, 30); pkPuff(c.x, 2.6, c.z - 0.2, 12); }
    else if (PK_TRAMPS[i]) { PARK.mats[i].v -= 6; pkSnd('boing', [PK_TRAMPS[i].x, 0.6, PK_TRAMPS[i].z], 0.8, 18); }
  }
}

// the organ must not keep playing in a background tab (rAF stops, so the per-frame fade never runs)
document.addEventListener('visibilitychange', () => { try { if (PARK.loopGain && Sfx.ctx) PARK.loopGain.gain.setTargetAtTime(document.hidden ? 0 : PARK.loopGain.gain.value, Sfx.ctx.currentTime, 0.1); } catch (e) { } });
