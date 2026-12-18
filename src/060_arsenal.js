// ============================================================
//  RECESS — arsenal.js : extra guns, grenades, prices & armor data
// ============================================================
// pen = share of damage that still reaches HP through kevlar. reward = kill money in Defusal.
Object.assign(WEAPONS, {
  sentinel: {
    id: 'sentinel', slot: 0, name: 'M-6 SENTINEL', type: 'Assault Rifle', auto: true, rpm: 720, mag: 25, reload: 2.1,
    dmg: 23, head: 1.65, limb: 0.85, r0: 30, r1: 65, minMul: 0.75, pellets: 1,
    hip: 0.036, ads: 0.0035, moveSpread: 0.026, adsTime: 0.19, adsFov: 0.75, speed: 0.98,
    recoilV: 0.0085, recoilH: 0.0045, recoilRecover: 0.6, kick: 0.042, shake: 0.5, snd: 'shot_ar', sndRate: 1.12, sndVol: 0.85, tracer: 0.9, ammoKind: 'mag',
    stats: { dmg: 0.56, rate: 0.76, range: 0.8, mob: 0.62 },
  },
  wasp: {
    id: 'wasp', slot: 0, name: 'WASP-9', type: 'SMG', auto: true, rpm: 1050, mag: 35, reload: 1.6,
    dmg: 17, head: 1.4, limb: 0.9, r0: 9, r1: 26, minMul: 0.6, pellets: 1,
    hip: 0.03, ads: 0.013, moveSpread: 0.01, adsTime: 0.12, adsFov: 0.88, speed: 1.07,
    recoilV: 0.0065, recoilH: 0.009, recoilRecover: 0.7, kick: 0.03, shake: 0.35, snd: 'shot_smg', sndRate: 1.18, sndVol: 0.72, tracer: 0.75, ammoKind: 'mag',
    stats: { dmg: 0.36, rate: 1.0, range: 0.32, mob: 0.92 },
  },
  hawk: {
    id: 'hawk', slot: 0, name: 'HAWK DMR', type: 'Marksman', auto: false, rpm: 330, mag: 12, reload: 2.3,
    dmg: 47, head: 2.0, limb: 0.85, r0: 40, r1: 80, minMul: 0.85, pellets: 1,
    hip: 0.06, ads: 0.0015, moveSpread: 0.035, adsTime: 0.22, adsFov: 0.6, speed: 0.95,
    recoilV: 0.03, recoilH: 0.006, recoilRecover: 0.55, kick: 0.09, shake: 1.0, snd: 'shot_sniper', sndRate: 1.45, sndVol: 0.8, tracer: 1.1, ammoKind: 'mag',
    stats: { dmg: 0.8, rate: 0.42, range: 0.9, mob: 0.55 },
  },
  kestrel: {
    id: 'kestrel', slot: 0, name: 'KESTREL', type: 'Scout Sniper', auto: false, rpm: 58, mag: 10, reload: 2.4,
    dmg: 78, head: 2.6, limb: 0.85, r0: 999, r1: 1000, minMul: 1, pellets: 1,
    hip: 0.07, ads: 0.0, moveSpread: 0.05, adsTime: 0.2, adsFov: 0.38, speed: 1.02, scope: true,
    recoilV: 0.05, recoilH: 0.01, recoilRecover: 0.6, kick: 0.15, shake: 1.6, snd: 'shot_sniper', sndRate: 1.2, sndVol: 0.9, tracer: 1.3, ammoKind: 'mag', bolt: true,
    stats: { dmg: 0.85, rate: 0.12, range: 0.95, mob: 0.8 },
  },
  deadeye: {
    id: 'deadeye', slot: 1, name: 'DEADEYE .50', type: 'Hand Cannon', auto: false, rpm: 230, mag: 7, reload: 2.1,
    dmg: 54, head: 2.25, limb: 0.85, r0: 18, r1: 45, minMul: 0.75, pellets: 1,
    hip: 0.03, ads: 0.006, moveSpread: 0.03, adsTime: 0.14, adsFov: 0.84, speed: 1.0,
    recoilV: 0.05, recoilH: 0.012, recoilRecover: 0.7, kick: 0.16, shake: 1.2, snd: 'shot_pistol', sndRate: 0.78, sndVol: 1.0, tracer: 1.0, ammoKind: 'mag',
    stats: { dmg: 0.78, rate: 0.3, range: 0.6, mob: 0.9 },
  },
  viper: {
    id: 'viper', slot: 1, name: 'VIPER-AP', type: 'Machine Pistol', auto: true, rpm: 880, mag: 20, reload: 1.4,
    dmg: 18, head: 1.5, limb: 0.9, r0: 8, r1: 22, minMul: 0.6, pellets: 1,
    hip: 0.03, ads: 0.014, moveSpread: 0.01, adsTime: 0.1, adsFov: 0.9, speed: 1.05,
    recoilV: 0.009, recoilH: 0.01, recoilRecover: 0.75, kick: 0.04, shake: 0.4, snd: 'shot_pistol', sndRate: 1.22, sndVol: 0.7, tracer: 0.7, ammoKind: 'mag',
    stats: { dmg: 0.34, rate: 0.95, range: 0.28, mob: 0.95 },
  },
  frag: { id: 'frag', slot: 3, nade: true, name: 'FRAG GRENADE', type: 'Grenade', fuse: 1.6, dmg: 98, radius: 6.5, mag: 1, speed: 1.05, adsTime: 0.1, adsFov: 1, hip: 0, ads: 0, moveSpread: 0, kick: 0, shake: 0.2, snd: 'knife_swing', stats: { dmg: 0.9, rate: 0.1, range: 0.3, mob: 1 } },
  flash: { id: 'flash', slot: 3, nade: true, name: 'FLASHBANG', type: 'Grenade', fuse: 1.4, mag: 2, speed: 1.05, adsTime: 0.1, adsFov: 1, hip: 0, ads: 0, moveSpread: 0, kick: 0, shake: 0.2, snd: 'knife_swing', stats: { dmg: 0, rate: 0.1, range: 0.3, mob: 1 } },
  smoke: { id: 'smoke', slot: 3, nade: true, name: 'SMOKE GRENADE', type: 'Grenade', fuse: 1.3, mag: 1, speed: 1.05, adsTime: 0.1, adsFov: 1, hip: 0, ads: 0, moveSpread: 0, kick: 0, shake: 0.2, snd: 'knife_swing', stats: { dmg: 0, rate: 0.1, range: 0.3, mob: 1 } },
});
PRIMARIES.splice(0, PRIMARIES.length, 'ar', 'sentinel', 'smg', 'wasp', 'shotgun', 'hawk', 'kestrel', 'sniper');
WEAPON_IDX.push('sentinel', 'wasp', 'hawk', 'kestrel', 'deadeye', 'viper', 'frag', 'flash', 'smoke');
const SECONDARIES = ['pistol', 'viper', 'deadeye'];
const NADES = ['frag', 'flash', 'smoke'];
// economy & armor tuning (Defusal)
const ECON = {
  price: { pistol: 200, viper: 500, deadeye: 700, smg: 1250, wasp: 1050, shotgun: 1100, ar: 2700, sentinel: 2900, hawk: 2400, kestrel: 1700, sniper: 4750, frag: 300, flash: 200, smoke: 300, kevlar: 650, helmet: 350, kit: 400 },
  pen: { pistol: 0.5, viper: 0.55, deadeye: 0.9, smg: 0.6, wasp: 0.5, shotgun: 0.55, ar: 0.78, sentinel: 0.72, hawk: 0.85, kestrel: 0.85, sniper: 0.97, knife: 0.85, frag: 0.6 },
  reward: { pistol: 300, viper: 300, deadeye: 300, smg: 600, wasp: 600, shotgun: 900, ar: 300, sentinel: 300, hawk: 300, kestrel: 300, sniper: 100, knife: 1500, frag: 300 },
  start: 800, max: 16000, winElim: 3250, winBomb: 3500, winTime: 3250, lossBase: 1400, lossStep: 500, lossMax: 3400, plant: 300, plantTeam: 800, defuse: 300,
};
const WDESC2 = {
  sentinel: 'Precise, controllable and a touch slower than the Ranger. Rewards tap-firing at range.',
  wasp: 'Tiny, frantic, dirt cheap. Melts at close range and makes the most of a broke round.',
  hawk: 'Semi-auto marksman rifle with a 2x red dot. Two body shots or one to the head.',
  kestrel: 'Light bolt-action scout. Headshots kill; you can actually move with it.',
};

// ------------------------------------------------------------
//  models for the new weapons (see the kit in 05_weapons.js)
// ------------------------------------------------------------
Object.assign(GUN_MODELS, {
  // ---------- M-6 SENTINEL: cream + teal sci-fi bullpup, carry-handle rail, mag behind the grip
  sentinel(r, K) {
    const tp = K.tp;
    K.pr([[-0.3, 0.1], [-0.5, 0.08], [-0.528, 0.06], [-0.53, 0.03], [-0.505, 0.004], [-0.12, 0.004], [-0.1, -0.006], [0.036, -0.006], [0.058, -0.088], [0.29, -0.1], [0.316, -0.082], [0.316, 0.072], [0.292, 0.1]], 0.064, 0, 'a', { b: 0.009 });
    if (!tp) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.cb(0.004, 0.034, 0.012, s * 0.032, 0.05, -0.17 - i * 0.026, 'k', { c: 0.002, noOl: true });
    K.pr([[0.07, -0.02], [0.29, -0.03], [0.3, 0.06], [0.1, 0.07]], 0.068, 0, 'c', { b: 0.004, e: 0.25 });      // teal cheek panel
    K.pr([[-0.5, 0.03], [-0.2, 0.03], [-0.2, 0.012], [-0.5, 0.012]], 0.067, 0, 'b', { b: 0.003 });               // dark lower strip
    K.cb(0.068, 0.02, 0.05, 0, 0.055, -0.49, 'x', { c: 0.006, e: 0.2 });                                          // jersey nose band
    // carry handle bridge (with window) + top rail
    K.pr([[-0.26, 0.098], [-0.24, 0.128], [0.16, 0.128], [0.19, 0.098]], 0.034, 0, 'b', { b: 0.004, holes: [[[-0.2, 0.104], [-0.19, 0.116], [0.1, 0.116], [0.12, 0.104]]] });
    gkRail(K, -0.12, 0.12, 0.128, 0.036, 'p');
    K.cb(0.022, 0.022, 0.022, 0, 0.05, -0.54, 'p', { c: 0.004 });
    K.cy(0.014, 0.07, 0, 0.05, -0.58, 'm', { seg: 10 });
    K.cy(0.017, 0.05, 0, 0.05, -0.635, 'p', { seg: 6, r2: 0.012 });                                              // cone flash hider
    K.cy(0.008, 0.003, 0, 0.05, -0.661, 'k', { seg: 8, noOl: true });
    K.box(0.004, 0.024, 0.07, 0.033, 0.06, 0.16, 'k', { noOl: true });                                          // eject port (+X)
    K.cb(0.012, 0.016, 0.02, -0.037, 0.072, -0.3, 'm', { c: 0.003 });                                           // side charging knob
    K.pr([[-0.41, 0.006], [-0.39, 0.006], [-0.395, -0.03], [-0.415, -0.03]], 0.03, 0, 'b', { b: 0.004 });      // hand stop
    gkGrip(K, 'b', { rake: 0.18 });
    gkGuard(K, -0.02, -0.095, -0.004, 'b');
    K.cb(0.068, 0.17, 0.02, 0, -0.01, 0.318, 'rb', { c: 0.006 });
    const mag = K.grp('mag', 0, -0.07, 0.125); r.mag = mag;
    gkMag(K, mag, 0.15, 0.06, 0.03, 0.036, 'o', 'x', { ribs: 2, rib: 0x3a3d47 });
    K.tag(5, 0.12, -0.035, 0.03, 0.19, -1);
    K.st('chev', 0.03, -0.0342, 0.065, -0.4, -1, { col: 0x37c6c0 });
    K.st('chev', 0.03, -0.0342, 0.065, -0.36, -1, { col: 0x37c6c0 });
    K.st('dot', 0.018, -0.0342, 0.07, -0.08, -1, { col: 0xff5a4e });
    K.st('chip', 0.02, -0.0332, 0.09, -0.2, -1, { col: 0xb9b3a6, seed: 12 });
    gkSquareDot(K, 0.18, -0.02, 0.145);
    r.sightY = 0.18; r.sightZ = -0.02;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.006], [0, -0.18, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.012, 0.004, -0.33], [1, 0.25, -0.1], [0.35, 1, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.022, -0.08, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'charge', null, -1, [-0.045, 0.072, -0.3], [0.4, 0, 1], [1, 0, 0], 'pinch');
    r.muzzle.position.set(0, 0.05, -0.665); r.eject.position.set(0.036, 0.064, 0.16);
  },
  // ---------- WASP-9: hazard-yellow compact box with black stripes, stinger muzzle, taped foregrip
  wasp(r, K) {
    const tp = K.tp;
    K.cb(0.06, 0.084, 0.24, 0, 0.05, -0.07, 'a', { c: 0.012 });
    for (const z of [-0.14, -0.07, 0.0]) K.cb(0.0625, 0.0865, 0.032, 0, 0.05, z, 'b', { c: 0.004, e: 0.18 });
    K.cb(0.062, 0.014, 0.24, 0, 0.0, -0.07, 'b', { c: 0.004 });
    gkRail(K, -0.17, 0.03, 0.092, 0.034, 'p');
    K.cy(0.014, 0.05, 0, 0.055, -0.215, 'm', { seg: 10 });
    K.cy(0.018, 0.06, 0, 0.055, -0.27, 'b', { seg: 10, r2: 0.007 });                                            // stinger
    K.cy(0.005, 0.003, 0, 0.055, -0.301, 'k', { seg: 8, noOl: true });
    K.cy(0.019, 0.012, 0, 0.055, -0.234, 'x', { seg: 10 });
    // vertical taped foregrip
    K.cb(0.03, 0.012, 0.04, 0, -0.012, -0.15, 'p', { c: 0.003 });
    K.pr([[-0.168, -0.012], [-0.132, -0.012], [-0.136, -0.09], [-0.164, -0.092]], 0.03, 0, 'b', { b: 0.005 });
    if (!tp) for (const y of [-0.035, -0.06]) K.cb(0.033, 0.012, 0.034, 0, y, -0.15, 0xa7adb5, { c: 0.003, e: 0.15 });
    gkGrip(K, 'b', { rake: 0.06, panel: 0x3a3d47 });
    gkGuard(K, -0.02, -0.085, -0.006, 'b');
    // folded wire stock along the top-right
    K.cb(0.008, 0.008, 0.22, 0.034, 0.075, -0.02, 'mL', { c: 0.002 });
    K.cb(0.008, 0.05, 0.008, 0.034, 0.05, 0.09, 'mL', { c: 0.002 });
    K.cb(0.036, 0.012, 0.03, 0, 0.098, 0.03, 'm', { c: 0.003 });
    const mag = K.grp('mag', 0, -0.105, 0.008); r.mag = mag;
    gkMag(K, mag, 0.09, 0.036, 0, 0.03, 'o', 'x', { ribs: 1 });
    K.tag(0, 0.1, -0.0312, 0.06, -0.11, -1);
    K.st('smiley', 0.034, -0.0242, -0.05, 0.03, -1, { col: 0xffd23f });
    K.st('chip', 0.018, -0.0312, 0.085, 0.07, -1, { col: 0x8d96a5, seed: 21 });
    gkRingDot(K, 0.145, -0.05, 0.1025);
    r.sightY = 0.145; r.sightZ = -0.05;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.006], [0, -0.06, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.017, -0.05, -0.15], [0, -0.06, -1], [1, 0, 0], 'grip');
    gkSock(r, 'mag', mag, -1, [-0.018, -0.05, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'charge', null, -1, [-0.012, 0.11, 0.03], [0.4, 0.2, 1], [0.6, -0.4, 0], 'pinch');
    r.muzzle.position.set(0, 0.055, -0.3); r.eject.position.set(0.033, 0.07, -0.06);
  },
  // ---------- HAWK DMR: steel + walnut thumbhole stock, fluted round handguard, beak brake, hooded 2x dot
  hawk(r, K) {
    const tp = K.tp;
    K.cb(0.058, 0.074, 0.42, 0, 0.056, -0.12, 'a', { c: 0.01 });
    K.pr([[-0.32, 0.022], [0.09, 0.022], [0.09, -0.004], [0.03, -0.014], [-0.13, -0.014], [-0.135, -0.03], [-0.215, -0.03], [-0.22, -0.006], [-0.32, 0.0]], 0.052, 0, 'b', { b: 0.005 });
    gkRail(K, -0.3, 0.07, 0.093, 0.04, 'p');
    K.cy(0.034, 0.32, 0, 0.052, -0.49, 'b', { seg: 12 });                                                       // round handguard
    if (!tp) for (let i = 0; i < 4; i++) for (const a of [-0.7, 0.7, Math.PI]) K.cb(0.006, 0.014, 0.05, Math.sin(a) * 0.0345, 0.052 + Math.cos(a) * 0.0345, -0.38 - i * 0.07, 'k', { c: 0.002, noOl: true, rz: -a });
    K.cy(0.037, 0.02, 0, 0.052, -0.34, 'x', { seg: 12 });
    K.cy(0.037, 0.02, 0, 0.052, -0.64, 'x', { seg: 12 });
    K.cy(0.016, 0.24, 0, 0.052, -0.77, 'm', { seg: 10 });
    // hawk-beak brake
    K.pr([[-0.88, 0.072], [-0.95, 0.07], [-0.975, 0.05], [-0.95, 0.03], [-0.88, 0.032]], 0.04, 0, 'p', { b: 0.005 });
    if (!tp) for (const s of [-1, 1]) K.box(0.003, 0.018, 0.03, s * 0.0205, 0.052, -0.92, 'k', { noOl: true });
    gkGrip(K, 'wD', { rake: 0.24, panel: 0x5a3214 });
    gkGuard(K, -0.02, -0.088, -0.012, 'b');
    K.pr([[0.09, 0.09], [0.33, 0.084], [0.345, 0.07], [0.345, -0.08], [0.325, -0.092], [0.22, -0.07], [0.12, -0.1], [0.09, -0.012]], 0.05, 0, 'w',
      { b: 0.007, holes: [[[0.135, 0.045], [0.21, 0.05], [0.225, -0.04], [0.17, -0.058], [0.13, -0.008]]] });
    K.cb(0.056, 0.18, 0.024, 0, -0.004, 0.352, 'rb', { c: 0.007 });
    const mag = K.grp('mag', 0, -0.02, -0.175); r.mag = mag;
    gkMag(K, mag, 0.12, 0.074, 0.012, 0.04, 'b', 'x', { ribs: 2, rib: 0x3a3d47 });
    K.tag(4, 0.11, -0.0302, 0.056, -0.15, -1);
    K.st('chev', 0.03, -0.0262, 0.02, 0.26, -1, { col: 0xf4f1ea });
    K.st('chev', 0.03, -0.0262, 0.005, 0.26, -1, { col: 0xd6a35a });
    K.st('chip', 0.02, -0.0302, 0.084, -0.28, -1, { col: 0xc4ced8, seed: 17 });
    gkSquareDot(K, 0.162, -0.06, 0.1095, { w: 0.04, h: 0.032, L: 0.034, hood: true });
    r.sightY = 0.162; r.sightZ = -0.06;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.006], [0, -0.24, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.014, 0.012, -0.47], [1, 0.25, -0.1], [0.35, 1, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.024, -0.07, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'charge', null, -1, [-0.02, 0.1, 0.09], [0.3, 0.2, 1], [0.5, -0.4, 0.2], 'pinch');
    r.muzzle.position.set(0, 0.052, -0.98); r.eject.position.set(0.034, 0.064, -0.08);
  },
  // ---------- KESTREL: sky-blue round receiver, birch skeleton stock, slim barrel, compact scope
  kestrel(r, K) {
    const tp = K.tp;
    K.cy(0.028, 0.34, 0, 0.05, -0.08, 'a', { seg: 12 });
    K.cb(0.052, 0.03, 0.34, 0, 0.018, -0.08, 'a', { c: 0.008 });
    K.cy(0.0295, 0.02, 0, 0.05, -0.24, 'x', { seg: 12 });
    K.cy(0.014, 0.52, 0, 0.05, -0.5, 'm', { seg: 10 });
    K.cy(0.016, 0.05, 0, 0.05, -0.77, 'b', { seg: 8 });
    K.cy(0.007, 0.003, 0, 0.05, -0.796, 'k', { seg: 8, noOl: true });
    // birch stock + forend in one, with skeleton holes
    K.pr([[-0.46, 0.035], [-0.48, 0.012], [-0.46, -0.008], [-0.24, -0.014], [-0.06, -0.01], [-0.04, 0.004], [0.04, 0.004], [0.06, -0.02], [0.33, -0.08], [0.35, -0.066], [0.35, 0.064], [0.33, 0.08], [0.1, 0.06], [0.06, 0.035]], 0.048, 0, 'w',
      { b: 0.006, holes: [[[0.12, 0.035], [0.29, 0.05], [0.3, 0.0], [0.14, -0.01]], [[0.16, -0.035], [0.29, -0.06], [0.3, -0.02], [0.17, -0.01]]] });
    K.cb(0.054, 0.165, 0.022, 0, -0.008, 0.358, 'rb', { c: 0.006 });
    K.cb(0.05, 0.014, 0.1, 0, 0.01, -0.36, 'wD', { c: 0.003 });
    gkGrip(K, 'w', { rake: 0.32, panel: 0xb48a55, w: 0.038 });
    gkGuard(K, -0.02, -0.088, -0.006, 'b');
    const mag = K.grp('mag', 0, -0.006, -0.085); r.mag = mag;
    gkMag(K, mag, 0.075, 0.064, 0, 0.04, 'b', 'x', { ribs: 1 });
    gkScope(K, 0.122, -0.24, 0.05, 0.022, 0.034, 'b', { base: 0.075, lens: 0x8fe0ff });
    const bolt = K.grp('bolt', 0.03, 0.058, 0.06); r.bolt = bolt;
    K.at(bolt); K.cy(0.005, 0.05, 0.022, 0, 0, 'mL', { seg: 8, ry: Math.PI / 2 }); K.sph(0.012, 0.048, -0.004, 0, 'c', { seg: 10 }); K.at();
    K.tag(6, 0.09, -0.0242, 0.0, 0.2, -1);
    K.st('star', 0.026, -0.0242, 0.042, 0.13, -1, { col: 0x7fb7e6 });
    K.st('chip', 0.016, -0.0272, 0.025, -0.15, -1, { col: 0xe9f5ff, seed: 31 });
    r.sightY = 0.122; r.sightZ = 0.05;
    gkSock(r, 'rh', null, 1, [0.021, -0.045, 0.006], [0, -0.32, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.012, -0.006, -0.36], [1, 0.25, -0.1], [0.35, 1, 0], 'fore');
    gkSock(r, 'mag', mag, -1, [-0.024, -0.05, 0.0], [0.2, 0, -1], [1, 0, 0], 'mag');
    gkSock(r, 'bolt', bolt, 1, [0.048, 0.01, 0.0], [-0.3, -1, -0.2], [0, 0, -1], 'pinch');
    r.muzzle.position.set(0, 0.05, -0.8); r.eject.position.set(0.034, 0.07, -0.02);
  },
  // ---------- DEADEYE .50: polished chrome hand cannon, triangular bore, gold trigger + hammer
  deadeye(r, K) {
    const tp = K.tp;
    const slide = K.grp('slide', 0, 0, 0); r.slide = slide;
    K.at(slide);
    K.pr([[-0.238, 0.046], [-0.244, 0.09], [-0.232, 0.106], [0.03, 0.106], [0.046, 0.092], [0.046, 0.046]], 0.05, 0, 'a', { b: 0.007 });
    K.cb(0.022, 0.012, 0.26, 0, 0.11, -0.1, 'c', { c: 0.003 });                                                // top rib
    if (!tp) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.box(0.002, 0.034, 0.005, s * 0.0255, 0.074, 0.0 + i * 0.008, 'k', { noOl: true });
    K.prz([[-0.014, -0.01], [0.014, -0.01], [0, 0.014]], 0.003, -0.244, 'k', { y: 0.07, b: 0, noOl: true });  // triangular bore
    K.cb(0.008, 0.012, 0.01, 0, 0.12, -0.225, 'c', { c: 0.002 });
    K.cb(0.028, 0.012, 0.012, 0, 0.12, 0.02, 'c', { c: 0.002 });
    K.box(0.004, 0.004, 0.002, 0, 0.123, -0.2305, 0xff4136, { glow: true });
    K.cb(0.052, 0.012, 0.06, 0, 0.06, -0.18, 'x', { c: 0.004, e: 0.2 });
    K.at();
    K.pr([[-0.2, 0.048], [0.048, 0.048], [0.06, 0.03], [0.04, 0.01], [-0.02, 0.006], [-0.03, -0.004], [-0.2, 0.02]], 0.044, 0, 'b', { b: 0.005 });
    gkGrip(K, 'b', { rake: 0.18, w: 0.044, panel: 0x7a4b28, s: 1.05 });
    gkGuard(K, -0.022, -0.09, 0.006, 'b', 0xe8b04a);
    K.pr([[0.036, 0.074], [0.05, 0.074], [0.066, 0.096], [0.06, 0.1], [0.04, 0.084]], 0.012, 0, 'o', { b: 0.002 }); // hammer
    const mag = K.grp('mag', 0, -0.105, 0.012); r.mag = mag;
    K.at(mag); K.cb(0.04, 0.016, 0.056, 0, -0.012, 0.0, 'x', { c: 0.004 }); K.cb(0.032, 0.06, 0.042, 0, 0.022, -0.002, 'p', { c: 0.003 }); K.at();
    K.tag(2, 0.09, -0.0262, 0.078, -0.12, -1, { p: slide });
    K.st('chip', 0.014, -0.0232, 0.03, -0.14, -1, { col: 0x8d96a5, seed: 41 });
    r.sightY = 0.12; r.sightZ = 0.02;
    gkSock(r, 'rh', null, 1, [0.024, -0.046, 0.014], [0, -0.18, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.034, -0.062, 0.0], [0.6, -0.5, -0.6], [1, 0.2, 0], 'cup');
    gkSock(r, 'mag', mag, -1, [-0.022, -0.02, 0.0], [0.4, 0, -1], [1, 0.3, 0], 'mag');
    gkSock(r, 'rack', slide, -1, [-0.027, 0.075, 0.02], [0.1, 0.2, 1], [1, 0, 0], 'pinch');
    r.muzzle.position.set(0, 0.07, -0.25); r.eject.position.set(0.03, 0.09, -0.05);
  },
  // ---------- VIPER-AP: venom-green frame, black slide, ported compensator, extended mag, fangs
  viper(r, K) {
    const tp = K.tp;
    const slide = K.grp('slide', 0, 0, 0); r.slide = slide;
    K.at(slide);
    K.cb(0.04, 0.042, 0.195, 0, 0.066, -0.065, 'b', { c: 0.008 });
    if (!tp) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.box(0.002, 0.03, 0.005, s * 0.0205, 0.066, 0.004 + i * 0.008, 'k', { noOl: true });
    K.cb(0.008, 0.012, 0.008, 0, 0.093, -0.15, 'b', { c: 0.002 });
    K.cb(0.026, 0.012, 0.01, 0, 0.093, 0.02, 'b', { c: 0.002 });
    K.box(0.004, 0.004, 0.002, 0, 0.096, -0.1545, 0x7bff8a, { glow: true });
    K.at();
    K.cb(0.042, 0.044, 0.05, 0, 0.066, -0.19, 'c', { c: 0.008 });                                               // compensator
    if (!tp) for (const z of [-0.18, -0.198]) K.box(0.016, 0.003, 0.008, 0, 0.0885, z, 'k', { noOl: true });
    K.cy(0.008, 0.003, 0, 0.066, -0.2155, 'k', { seg: 8, noOl: true });
    K.pr([[-0.17, 0.046], [0.03, 0.046], [0.038, 0.03], [0.03, 0.01], [-0.02, 0.008], [-0.03, 0.0], [-0.17, 0.02]], 0.038, 0, 'a', { b: 0.005 });
    gkGrip(K, 'a', { rake: 0.2, w: 0.036, panel: 0x2f8f43, s: 0.95, z: 0.004 });
    gkGuard(K, -0.02, -0.075, 0.006, 'a', 0x262a30);
    K.cb(0.008, 0.01, 0.014, -0.022, 0.036, 0.02, 'red', { c: 0.002 });                                        // fire selector
    const mag = K.grp('mag', 0, -0.096, 0.012); r.mag = mag;
    K.at(mag); K.cb(0.03, 0.12, 0.04, 0, -0.03, 0.0, 'b', { c: 0.004 }); K.cb(0.036, 0.016, 0.05, 0, -0.096, 0.0, 'x', { c: 0.004 }); K.at();
    // fangs
    if (!tp) for (const z of [-0.14, -0.155]) K.flat([[-0.006, 0], [0.006, 0], [0, -0.016]], 1, -0.0195, 0.044, z, -1, 0xffffff, { p: null });
    K.st('splat', 0.03, -0.0195, 0.03, -0.09, -1, { col: 0xb6f28a, seed: 23 });
    K.st('chip', 0.012, -0.0212, 0.07, -0.02, -1, { col: 0x8d96a5, seed: 51, p: slide });
    r.sightY = 0.097; r.sightZ = 0.02;
    gkSock(r, 'rh', null, 1, [0.02, -0.045, 0.012], [0, -0.2, -1], [-1, 0, 0], 'grip');
    gkSock(r, 'lh', null, -1, [-0.03, -0.06, 0.0], [0.6, -0.5, -0.6], [1, 0.2, 0], 'cup');
    gkSock(r, 'mag', mag, -1, [-0.018, -0.07, 0.0], [0.4, 0, -1], [1, 0.3, 0], 'mag');
    gkSock(r, 'rack', slide, -1, [-0.022, 0.07, 0.02], [0.1, 0.2, 1], [1, 0, 0], 'pinch');
    r.muzzle.position.set(0, 0.066, -0.22); r.eject.position.set(0.025, 0.08, -0.05);
  },
});
// grenades: pineapple frag, perforated flashbang can, smoke can — origin = grenade centre (+0,0,-0.02)
function buildGunExtra(id, r, root, K) {
  const tp = K.tp, z0 = -0.02;
  const lever = (h, rad) => {
    K.cy(0.011, 0.024, 0, h, z0, 'm', { seg: 10, rx: Math.PI / 2 });                                             // fuze
    K.pr([[z0 - 0.008, h + 0.012], [z0 + 0.008, h + 0.012], [z0 + 0.012 + rad, h - 0.01], [z0 + 0.008 + rad, -h * 0.6], [z0 + 0.002 + rad, -h * 0.6], [z0 + 0.004 + rad, h - 0.014], [z0 - 0.004, h + 0.004]], 0.016, 0, 'mL', { b: 0.002 });
    K.tor(0.014, 0.0025, -0.016, h + 0.004, z0 - 0.006, 'br', { seg: 12, ry: Math.PI / 2 - 0.4 });             // pull ring
    K.cb(0.004, 0.006, 0.012, -0.008, h + 0.004, z0, 'br', { c: 0.001 });
  };
  if (id === 'frag') {
    K.sph(0.036, 0, -0.002, z0, 'a', { seg: 12, s: [1, 1.12, 1] });
    if (!tp) { for (let i = 0; i < 3; i++) K.tor(0.0365, 0.0026, 0, -0.026 + i * 0.022, z0, 'b', { seg: 12, rx: Math.PI / 2, s: [1 - Math.abs(i - 1) * 0.16, 1 - Math.abs(i - 1) * 0.16, 1] }); for (let i = 0; i < 4; i++) K.tor(0.039, 0.0026, 0, -0.002, z0, 'b', { seg: 14, arc: Math.PI, rz: Math.PI / 2, ry: i * Math.PI / 4 }); }
    K.cy(0.038, 0.01, 0, -0.002, z0, 0xffd23f, { seg: 12, rx: Math.PI / 2 });
    K.cy(0.018, 0.012, 0, 0.038, z0, 'b', { seg: 10, rx: Math.PI / 2 });
    lever(0.05, 0.034);
    K.st('star', 0.022, -0.0372, -0.018, z0, -1, { col: 0xffd23f });
  } else {
    const flash = id === 'flash';
    K.cy(0.03, 0.1, 0, -0.005, z0, 'a', { seg: 12, rx: Math.PI / 2 });
    K.cy(0.0315, 0.018, 0, flash ? 0.018 : -0.02, z0, 'b', { seg: 12, rx: Math.PI / 2 });
    K.cy(0.0315, 0.008, 0, -0.052, z0, 'x', { seg: 12, rx: Math.PI / 2 });
    K.cy(0.026, 0.008, 0, 0.049, z0, 'c', { seg: 12, rx: Math.PI / 2 });
    if (!tp && flash) for (let i = 0; i < 6; i++) for (const y of [-0.028, -0.006]) { const a = i / 6 * TAU + (y > -0.01 ? 0.5 : 0); K.cy(0.004, 0.004, Math.sin(a) * 0.0302, y, z0 + Math.cos(a) * 0.0302, 'k', { seg: 6, ry: a, noOl: true }); }
    if (!tp && !flash) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.cy(0.0035, 0.004, Math.sin(a) * 0.016, 0.0535, z0 + Math.cos(a) * 0.016, 'k', { seg: 6, rx: Math.PI / 2, noOl: true }); }
    lever(0.06, 0.03);
    K.tag(flash ? 2 : 3, 0.06, -0.0312, -0.03, z0, -1, { rot: Math.PI / 2 });
  }
  gkSock(r, 'rh', null, 1, [0.03, -0.005, z0 + 0.0], [-0.3, 0.2, -1], [-1, 0, 0.2], 'nade');
  r.muzzle.position.set(0, 0, -0.05);
}
