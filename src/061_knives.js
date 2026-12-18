// ============================================================
//  RECESS — knives.js : cosmetic knife skins (models + first-person animation)
// ============================================================
// All knives share WEAPONS.knife stats (damage / range / lunge are identical) — purely cosmetic.
// Local choice lives in SETTINGS.knife, is sent in myProfile() and the roster (p.knife) so remote
// players' characters hold the same model and the killfeed shows its name.
const KNIVES = [
  { id: 'shank', name: 'SHANK', kill: 'SHANK', desc: 'Taped-up tactical knife. Old reliable.' },
  { id: 'butterfly', name: 'BUTTERFLY', kill: 'BUTTERFLY', desc: 'Balisong. Flip it open, flip it closed, flip it again.' },
  { id: 'karambit', name: 'KARAMBIT', kill: 'KARAMBIT', desc: 'Claw blade on a finger ring. Spins like a fidget toy.' },
  { id: 'm9', name: 'M9 BAYONET', kill: 'M9', desc: 'Big sawback bayonet. Toss it, catch it, look cool.' },
];
function knifeSkinId(k) { return KNIVES.some(x => x.id === k) ? k : 'shank'; }
function knifeInfo(k) { return KNIVES.find(x => x.id === knifeSkinId(k)); }
function knifeKillName(p) { return knifeInfo(p && p.knife).kill; }
function knifeName(p) { return knifeInfo(p && p.knife).name; }

const KSTEEL = 0xc3ccd8, KEDGE = 0xf5f8fc, KDARK = 0x7f8a99;
// ------------------------------------------------------------
//  models (origin = where the hand grips, blade toward -Z, edge toward -Y)
// ------------------------------------------------------------
function buildKnifeModel(ks, r, K) {
  const tp = K.tp;
  const edge = (pts, w, op = {}) => K.pr(pts, w, 0, KEDGE, Object.assign({ b: 0.0012, e: 0.1 }, op));
  if (ks === 'butterfly') {
    // handle B (fixed in the hand), blade on pivot B, handle A on pivot A (on the blade)
    const hB = [[-0.068, 0.0], [-0.062, 0.0105], [0.06, 0.0105], [0.068, 0.004], [0.068, -0.004], [0.06, -0.0105], [-0.062, -0.0105]];
    const slot = (z0, z1) => [[z0, 0.004], [z1, 0.004], [z1 + 0.003, 0], [z1, -0.004], [z0, -0.004], [z0 - 0.003, 0]];
    K.pr(hB, 0.0062, 0.0066, 'x', { b: 0.0018, holes: tp ? null : [slot(-0.045, -0.012), slot(0.0, 0.035)] });
    K.pr([[-0.05, 0.0105], [0.05, 0.0105], [0.05, 0.0075], [-0.05, 0.0075]], 0.0064, 0.0068, INK, { b: 0.001, e: 0.1, noOl: true });
    K.cy(0.0042, 0.016, 0.0066, 0.005, -0.062, 0x8d96a5, { seg: 8, ry: Math.PI / 2 });
    // latch
    K.cb(0.017, 0.006, 0.016, 0.001, 0.0, 0.07, 0x8d96a5, { c: 0.0015 });
    const bl = K.grp('kBlade', 0, 0.005, -0.062); r.kBlade = bl;
    K.at(bl);
    K.pr([[0.006, 0.0], [0.006, -0.012], [-0.012, -0.0165], [-0.1, -0.0175], [-0.145, -0.012], [-0.168, 0.0], [-0.135, 0.004], [-0.02, 0.004], [-0.008, 0.007]], 0.0055, 0, KSTEEL, { b: 0.0016, e: 0.4 });
    edge([[-0.012, -0.0168], [-0.1, -0.0178], [-0.145, -0.0122], [-0.168, 0.0], [-0.16, -0.003], [-0.14, -0.0085], [-0.1, -0.0128], [-0.012, -0.0122]], 0.0058);
    if (!tp) K.box(0.0058, 0.002, 0.07, 0, -0.004, -0.07, KDARK, { noOl: true });
    K.cy(0.004, 0.0072, 0, 0.0, 0.0, 0x5a626e, { seg: 8, ry: Math.PI / 2 });
    K.cy(0.004, 0.0072, 0, -0.011, 0.0, 0x5a626e, { seg: 8, ry: Math.PI / 2 });
    const hA = K.grp('kA', 0, -0.011, 0, bl); r.kA = hA;
    K.at(hA);
    K.pr(hB.map(q => [q[0] + 0.062, q[1] + 0.006]), 0.0062, -0.0066, 'x', { b: 0.0018, holes: tp ? null : [slot(0.017, 0.05), slot(0.062, 0.097)].map(h => h.map(q => [q[0], q[1] + 0.006])) });
    K.pr([[0.012, 0.0165], [0.112, 0.0165], [0.112, 0.0135], [0.012, 0.0135]], 0.0064, -0.0068, INK, { b: 0.001, e: 0.1, noOl: true });
    K.at();
    K.st('star', 0.012, 0.0098, 0.0, 0.017, 1, { col: 0xffffff });
  } else if (ks === 'karambit') {
    const s = K.grp('kSpin', 0, 0, 0); r.kSpin = s;
    const sc = new THREE.Group(); sc.scale.setScalar(1.3); s.add(sc);
    K.at(sc);
    K.tor(0.0155, 0.0052, 0, 0, 0, 'x', { seg: 16, rs: 8, ry: Math.PI / 2 });
    K.pr([[-0.012, 0.012], [-0.05, 0.0105], [-0.09, 0.003], [-0.104, -0.004], [-0.104, -0.026], [-0.088, -0.022], [-0.075, -0.026], [-0.062, -0.019], [-0.05, -0.022], [-0.035, -0.016], [-0.014, -0.014]], 0.022, 0, 'a', { b: 0.004 });
    if (!tp) K.pr([[-0.03, 0.008], [-0.085, 0.001], [-0.088, -0.006], [-0.03, -0.002]], 0.0236, 0, 'x', { b: 0.001, e: 0.15 });
    K.cy(0.0035, 0.024, 0, -0.004, -0.04, 0x8d96a5, { seg: 6, ry: Math.PI / 2 });
    K.cy(0.0035, 0.024, 0, -0.008, -0.08, 0x8d96a5, { seg: 6, ry: Math.PI / 2 });
    // claw blade
    const B = [[-0.098, 0.006], [-0.128, 0.002], [-0.152, -0.016], [-0.166, -0.045], [-0.165, -0.078], [-0.154, -0.103], [-0.149, -0.086], [-0.146, -0.062], [-0.138, -0.04], [-0.124, -0.027], [-0.1, -0.022]];
    K.pr(B, 0.0058, 0, KSTEEL, { b: 0.0016, e: 0.4 });
    edge([[-0.154, -0.103], [-0.149, -0.086], [-0.146, -0.062], [-0.138, -0.04], [-0.124, -0.027], [-0.112, -0.024], [-0.116, -0.032], [-0.13, -0.044], [-0.139, -0.064], [-0.144, -0.088]], 0.0061);
    K.at();
  } else if (ks === 'm9') {
    const s = K.grp('kSpin', 0, 0, 0); r.kSpin = s;
    K.at(s);
    K.cb(0.028, 0.034, 0.12, 0, -0.002, 0.012, 'a', { c: 0.008 });
    if (!tp) for (let i = 0; i < 5; i++) K.cb(0.03, 0.036, 0.008, 0, -0.002, -0.03 + i * 0.019, 'b', { c: 0.008, e: 0.12 });
    K.cb(0.0285, 0.012, 0.06, 0, 0.012, 0.03, 'x', { c: 0.003, e: 0.2 });
    K.cb(0.032, 0.04, 0.022, 0, -0.002, 0.08, 0x5a626e, { c: 0.006 });                                  // pommel
    K.cb(0.012, 0.01, 0.012, 0.012, 0.016, 0.08, 0xff4136, { c: 0.002 });
    K.cb(0.03, 0.074, 0.012, 0, 0.006, -0.053, 0x5a626e, { c: 0.004 });                                 // guard
    K.tor(0.0125, 0.0042, 0, 0.044, -0.053, 0x5a626e, { seg: 12 });                                    // muzzle ring
    K.pr([[-0.058, 0.016], [-0.17, 0.016], [-0.196, 0.008], [-0.236, -0.002], [-0.222, -0.016], [-0.18, -0.024], [-0.058, -0.022]], 0.0085, 0, KSTEEL,
      { b: 0.0024, e: 0.4, holes: tp ? null : [[[-0.072, 0.004], [-0.092, 0.004], [-0.095, -0.002], [-0.092, -0.008], [-0.072, -0.008], [-0.069, -0.002]]] });
    edge([[-0.062, -0.022], [-0.18, -0.0242], [-0.222, -0.0162], [-0.236, -0.002], [-0.224, -0.009], [-0.18, -0.0165], [-0.062, -0.015]], 0.0088);
    if (!tp) { const zz = []; for (let i = 0; i <= 8; i++) zz.push([-0.07 - i * 0.009, i % 2 ? 0.024 : 0.016]); K.pr(zz.concat([[-0.142, 0.014], [-0.07, 0.014]]), 0.006, 0, 0x9aa4b2, { b: 0.001 }); }
    if (!tp) for (const sd of [-1, 1]) K.box(0.0012, 0.004, 0.085, sd * 0.0043, 0.006, -0.135, KDARK, { noOl: true });
    K.at();
  } else {
    // SHANK: chunky tactical knife, rubber handle with jersey wrap
    const s = K.grp('kSpin', 0, 0, 0); r.kSpin = s;
    K.at(s);
    K.pr([[-0.046, 0.016], [0.058, 0.016], [0.066, 0.01], [0.066, -0.014], [0.058, -0.021], [0.046, -0.017], [0.032, -0.022], [0.017, -0.017], [0.002, -0.022], [-0.013, -0.017], [-0.028, -0.022], [-0.046, -0.018]], 0.027, 0, 'b', { b: 0.005 });
    for (const z of [-0.02, 0.02]) K.cb(0.0295, 0.04, 0.014, 0, -0.002, z, 'x', { c: 0.006, e: 0.2 });
    K.cb(0.031, 0.036, 0.016, 0, -0.002, 0.072, 0x5a626e, { c: 0.005 });
    K.cb(0.03, 0.058, 0.012, 0, -0.002, -0.052, 0x5a626e, { c: 0.004 });
    K.pr([[-0.056, 0.013], [-0.165, 0.012], [-0.226, -0.003], [-0.212, -0.014], [-0.17, -0.021], [-0.056, -0.019]], 0.008, 0, KSTEEL, { b: 0.0024, e: 0.4 });
    edge([[-0.06, -0.019], [-0.17, -0.0212], [-0.212, -0.0142], [-0.226, -0.003], [-0.214, -0.008], [-0.17, -0.014], [-0.06, -0.0125]], 0.0083);
    if (!tp) for (const sd of [-1, 1]) K.box(0.0012, 0.004, 0.08, sd * 0.0041, 0.004, -0.12, KDARK, { noOl: true });
    K.st('smiley', 0.016, -0.0137, -0.002, 0.045, -1, { col: 0xffd23f, p: s });
    K.at();
  }
}

// ------------------------------------------------------------
//  first-person animation definitions
//  kHand (wrist) pose = base + clip offsets (holder space, Euler YXZ). Clip channels: g = grip (0 open .. 1 fist),
//  a/b/c = knife specific (butterfly blade/handle angles, karambit ring spin, M9/shank flip + lift + roll)
// ------------------------------------------------------------
const K_S = (t, s, v, r) => ({ t, s, v, r });
function knifeSlashes(o = {}) {
  const sw = o.sw || 1, k = o.hook || 0;
  return {
    slashA: clipMake([{ t: 0, g: 1 }, { t: 0.055, p: [0.06, 0.05, 0.04], r: [0.2, -0.5, -0.6], h: 1 }, { t: 0.13, p: [-0.28 * sw, -0.04, -0.14], r: [-0.25 - k, 0.45 * sw, 0.55] }, { t: 0.2, p: [-0.33 * sw, -0.1, -0.08], r: [-0.4 - k, 0.55 * sw, 0.7] }, { t: 0.36, p: [0, 0, 0], r: [0, 0, 0] }], { g: 1, ev: [] }),
    slashB: clipMake([{ t: 0, g: 1 }, { t: 0.06, p: [-0.2, 0.08, -0.02], r: [0.3, 0.8, 0.9], h: 1 }, { t: 0.14, p: [0.06 * sw, -0.08, -0.1], r: [-0.45 - k, -0.6 * sw, -0.7] }, { t: 0.21, p: [0.08 * sw, -0.13, -0.06], r: [-0.55 - k, -0.7 * sw, -0.85] }, { t: 0.36, p: [0, 0, 0], r: [0, 0, 0] }], { g: 1, ev: [K_S(0.06, 'knife_slash2', 0.3, 1.1)] }),
    heavy: clipMake([{ t: 0, g: 1 }, { t: 0.15, p: [0.03, 0.07, 0.12], r: [0.55, -0.2, -0.25], h: 1 }, { t: 0.23, p: [-0.1, 0.04, -0.3], r: [-0.4 - k, -0.35, 0.3] }, { t: 0.32, p: [-0.105, 0.03, -0.28], r: [-0.42 - k, -0.35, 0.3], h: 1 }, { t: 0.55, p: [0, 0, 0], r: [0, 0, 0] }], { g: 1, ev: [K_S(0.17, 'knife_slash2', 0.45, 0.85)] }),
  };
}
const PI = Math.PI;
const KNIFE_DEFS = {
  shank: {
    grip: { p: [0, -0.025, -0.05], x: [0, 0, -1], y: [0, 1, 0] },
    base: { p: [-0.01, 0.06, -0.03], r: [-0.8, 0.6, -1.0] },
    sprint: { p: [0.02, -0.06, 0.06], r: [0.6, 0.2, 0.3] },
    clips: Object.assign(knifeSlashes(), {
      draw: clipMake([{ t: 0, p: [0.08, -0.26, 0.12], r: [-1.2, 0.4, 0.6], g: 1, c: 0 }, { t: 0.2, p: [0.0, 0.03, -0.02], r: [0.2, -0.1, -0.2], c: -PI * 1.4 }, { t: 0.34, p: [0, 0.01, 0], r: [-0.05, 0, 0.05], c: -TAU, h: 1 }, { t: 0.55, p: [0, 0, 0], r: [0, 0, 0], c: -TAU }], { g: 1, ev: [K_S(0.04, 'knife_deploy', 0.45, 1), K_S(0.08, 'knife_swing', 0.35, 1.4), K_S(0.33, 'knife_flip', 0.25, 0.91)] }),
      inspect: clipMake([{ t: 0, g: 1 }, { t: 0.35, p: [-0.06, 0.06, 0.03], r: [0.35, -0.5, 0.6] }, { t: 0.9, p: [-0.065, 0.065, 0.03], r: [0.38, -0.55, 0.62], c: 0 }, { t: 1.2, c: PI, p: [-0.05, 0.06, 0.04], r: [0.4, -0.3, 0.9] }, { t: 1.75, c: PI, r: [0.42, -0.32, 0.92] }, { t: 1.95, b: 0.0, g: 1 }, { t: 2.05, b: 0.07, a: -PI, g: 0.2, c: PI }, { t: 2.2, b: 0.0, a: -TAU, g: 1, c: TAU, h: 1 }, { t: 2.6, p: [0, 0, 0], r: [0, 0, 0], a: -TAU, b: 0, c: TAU }], { g: 1, ev: [K_S(1.05, 'knife_spin', 0.30, 1.20), K_S(2.0, 'knife_spin', 0.40, 1.13), K_S(2.2, 'knife_flip', 0.3, 0.94)] }),
    }),
    apply(g, a, b, c) { if (g.kSpin) { g.kSpin.rotation.set(a, 0, c); g.kSpin.position.y = b; } },
  },
  butterfly: {
    grip: { p: [0, -0.024, -0.05], x: [0, 0, -1], y: [0, 1, 0] },
    base: { p: [-0.01, 0.06, -0.03], r: [-0.8, 0.6, -1.0] },
    sprint: { p: [0.02, -0.06, 0.06], r: [0.6, 0.2, 0.3] },
    clips: Object.assign(knifeSlashes(), {
      // a = blade angle on pivot B (0 open, PI closed), b = handle A angle on the blade (0 open, PI closed)
      draw: clipMake([{ t: 0, p: [0.06, -0.25, 0.1], r: [-1.1, 0.3, 0.5], a: PI, b: PI, g: 1 }, { t: 0.16, p: [0.01, 0.0, 0.02], r: [0.15, 0.1, -0.5], a: PI, b: PI }, { t: 0.3, p: [0.0, 0.03, 0.0], r: [0.35, 0.0, -0.2], a: PI * 0.35, b: PI }, { t: 0.4, a: 0.0, b: PI * 1.3, r: [0.2, 0.0, 0.1] }, { t: 0.52, a: 0, b: TAU, p: [0, -0.012, 0], r: [-0.1, 0, 0.05], h: 1 }, { t: 0.62, p: [0, 0.006, 0], r: [0.04, 0, -0.02] }, { t: 0.85, p: [0, 0, 0], r: [0, 0, 0], a: 0, b: TAU }], { g: 1, ev: [K_S(0.04, 'knife_deploy', 0.45, 1), K_S(0.22, 'knife_spin', 0.40, 1.15), K_S(0.4, 'knife_flip', 0.3, 1.27), K_S(0.52, 'knife_flip', 0.45, 1.12)], ts: 1.25 }),
      inspect: clipMake([{ t: 0, a: 0, b: 0, g: 1 }, { t: 0.3, p: [-0.05, 0.06, 0.02], r: [0.3, -0.45, 0.5] }, { t: 0.45, b: 0 }, { t: 0.85, b: -TAU, p: [-0.05, 0.07, 0.02], r: [0.35, -0.5, 0.65] }, { t: 1.0, b: -TAU, a: 0, h: 1 }, { t: 1.3, a: PI, b: -PI, r: [0.2, -0.2, 0.2], p: [-0.04, 0.05, 0.03] }, { t: 1.6, a: PI, b: -PI, r: [0.5, -0.7, 1.1], p: [-0.06, 0.07, 0.03], h: 1 }, { t: 1.95, a: TAU, b: -TAU, r: [0.3, -0.4, 0.6] }, { t: 2.1, a: TAU, b: -TAU, h: 1 }, { t: 2.5, p: [0, 0, 0], r: [0, 0, 0], a: TAU, b: -TAU }], { g: 1, ev: [K_S(0.5, 'knife_spin', 0.35, 1.23), K_S(0.85, 'knife_flip', 0.3, 1.27), K_S(1.3, 'knife_flip', 0.35, 1.15), K_S(1.75, 'knife_spin', 0.40, 1.15), K_S(1.95, 'knife_flip', 0.45, 1.12)] }),
    }),
    apply(g, a, b) { if (g.kBlade) g.kBlade.rotation.x = a; if (g.kA) g.kA.rotation.x = b; },
  },
  karambit: {
    grip: { p: [-0.0255, -0.016, -0.074], x: [0, -0.976, -0.219], y: [0, -0.219, 0.976] },
    // CS-style hold: palm-down fist, handle flat across it (ring on the index side), claw sweeping out to the right and curling up
    base: { p: [0.035, 0.0, -0.035], r: [1.095, 0.098, -0.176] },
    sprint: { p: [0.02, -0.06, 0.06], r: [0.5, 0.2, 0.3] },
    clips: Object.assign(knifeSlashes({ hook: 0.25, sw: 1.1 }), {
      // a = spin around the finger ring
      draw: clipMake([{ t: 0, p: [0.06, -0.25, 0.1], r: [-1.0, 0.3, 0.4], a: 0, g: 0.85 }, { t: 0.16, p: [0.0, 0.02, 0.0], r: [0.1, 0.0, -0.2], a: -PI * 1.2 }, { t: 0.42, a: -PI * 3.6, p: [0, 0.01, 0], r: [0.05, 0, -0.1] }, { t: 0.55, a: -PI * 4, g: 1, p: [0, -0.008, 0], r: [-0.06, 0, 0.04], h: 1 }, { t: 0.8, p: [0, 0, 0], r: [0, 0, 0], a: -PI * 4 }], { g: 1, ev: [K_S(0.04, 'knife_deploy', 0.45, 1), K_S(0.12, 'knife_spin', 0.40, 1.23), K_S(0.32, 'knife_spin', 0.35, 1.27), K_S(0.55, 'knife_flip', 0.4, 1.06)] }),
      // inspect for the flat grip: lift and tilt the blade toward you, spin it round the finger, roll to the other face, double spin, settle
      inspect: clipMake([{ t: 0, a: 0, g: 1 }, { t: 0.32, p: [-0.07, 0.07, 0.03], r: [-0.55, 0.35, 0.3] }, { t: 0.85, a: 0, p: [-0.075, 0.075, 0.03], r: [-0.6, 0.4, 0.34], h: 1 }, { t: 1.15, a: -TAU, g: 0.85 }, { t: 1.3, g: 1, h: 1 }, { t: 1.6, r: [0.35, -0.25, -0.7], p: [-0.05, 0.06, 0.035], h: 1 }, { t: 1.8, a: -TAU }, { t: 2.2, a: -TAU * 3, g: 0.85, r: [-0.2, 0.15, -0.2] }, { t: 2.35, g: 1, h: 1 }, { t: 2.7, p: [0, 0, 0], r: [0, 0, 0], a: -TAU * 3 }], { g: 1, ev: [K_S(0.95, 'knife_spin', 0.35, 1.25), K_S(1.15, 'knife_flip', 0.3, 1.09), K_S(1.9, 'knife_spin', 0.40, 1.30), K_S(2.1, 'knife_spin', 0.35, 1.35), K_S(2.25, 'knife_flip', 0.4, 1.06)] }),
    }),
    apply(g, a) { if (g.kSpin) g.kSpin.rotation.x = a; },
  },
  m9: {
    grip: { p: [0, -0.025, -0.05], x: [0, 0, -1], y: [0, 1, 0] },
    base: { p: [-0.01, 0.055, -0.02], r: [-0.8, 0.6, -1.0] },
    sprint: { p: [0.02, -0.06, 0.06], r: [0.6, 0.2, 0.3] },
    clips: Object.assign(knifeSlashes({ sw: 1.05 }), {
      // a = end-over-end flip, b = toss height, c = roll around the blade axis
      draw: clipMake([{ t: 0, p: [0.06, -0.26, 0.1], r: [-1.1, 0.3, 0.5], a: 0, b: 0, g: 1 }, { t: 0.16, p: [0.0, 0.0, 0.0], r: [0.1, 0.0, -0.1], b: 0, g: 1, h: 1 }, { t: 0.24, b: 0.1, a: -PI * 0.7, g: 0.1 }, { t: 0.34, b: 0.13, a: -PI * 1.4 }, { t: 0.46, b: 0.0, a: -TAU, g: 1, p: [0, -0.02, 0], r: [-0.12, 0, 0.05], h: 1 }, { t: 0.56, p: [0, 0.006, 0], r: [0.04, 0, 0] }, { t: 0.78, p: [0, 0, 0], r: [0, 0, 0], a: -TAU, b: 0 }], { g: 1, ev: [K_S(0.04, 'knife_deploy', 0.45, 1), K_S(0.18, 'knife_spin', 0.40, 1.10), K_S(0.46, 'knife_flip', 0.45, 0.97)] }),
      inspect: clipMake([{ t: 0, a: 0, b: 0, c: 0, g: 1 }, { t: 0.35, p: [-0.05, 0.06, 0.03], r: [0.35, -0.5, 0.55] }, { t: 0.6, c: 0 }, { t: 1.4, c: TAU, p: [-0.055, 0.065, 0.03], r: [0.38, -0.55, 0.65] }, { t: 1.55, c: TAU, b: 0, g: 1, h: 1 }, { t: 1.68, b: 0.14, a: -PI * 0.8, g: 0.1 }, { t: 1.82, b: 0.16, a: -PI * 1.6 }, { t: 1.98, b: 0.0, a: -TAU, g: 1, r: [0.25, -0.45, 0.5], h: 1 }, { t: 2.15, r: [0.4, -0.5, 0.6] }, { t: 2.6, p: [0, 0, 0], r: [0, 0, 0], a: -TAU, b: 0, c: TAU }], { g: 1, ev: [K_S(0.7, 'knife_spin', 0.30, 1.15), K_S(1.6, 'knife_spin', 0.40, 1.07), K_S(1.98, 'knife_flip', 0.45, 0.97)] }),
    }),
    apply(g, a, b, c) { if (g.kSpin) { g.kSpin.rotation.set(a, 0, c); g.kSpin.position.y = b; } },
  },
};
for (const k in KNIFE_DEFS) {
  const d = KNIFE_DEFS[k], X = new V3(...d.grip.x).normalize(), Y = new V3(...d.grip.y).normalize(), Z = new V3().crossVectors(X, Y);
  d.grip.r = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'YXZ').toArray().slice(0, 3);
}
function knifeDef(k) { return KNIFE_DEFS[knifeSkinId(k)]; }

// ------------------------------------------------------------
//  runtime (called from 09_viewmodel.js)
// ------------------------------------------------------------
const KV = { clip: null, t: 0, blend: 1, from: new Float32Array(10), last: new Float32Array(10), cur: new Float32Array(10) };
function knifeVmReset(d) {
  KV.clip = d.clips.draw; KV.t = 0; KV.blend = 1;
  clipSample(KV.clip, 0, KV.last);
}
function knifeVmPlay(c) { KV.from.set(KV.last); KV.clip = c; KV.t = 0; KV.blend = 0; }
function knifeVmAttack(heavy, side) { const C = VM.knife.clips; VM.kSide = side; kTrailStart(heavy); knifeVmPlay(heavy ? C.heavy : side > 0 ? C.slashA : C.slashB); }
function knifeVmInspect() { if (KV.clip && KV.clip !== VM.knife.clips.inspect) return; if (!KV.clip) knifeVmPlay(VM.knife.clips.inspect); }
const _kq = new THREE.Euler(0, 0, 0, 'YXZ');
function knifeVmUpdate(st, dt, pos, rot) {
  const d = VM.knife, v = KV.cur;
  if (KV.hold > 0) { KV.hold -= dt; dt *= 0.08; } // hit-stop: the blade "bites" for a few frames
  if (VM.drawT === 9 && KV.clip === d.clips.draw) { KV.clip = null; v.fill(0); v[6] = 1; KV.last.set(v); }
  VM.drawT = Math.min(VM.drawT, 8.9);
  if (KV.clip) {
    const t0 = KV.t; KV.t += dt;
    clipSample(KV.clip, KV.t, v);
    clipEvents(KV.clip, t0, KV.t);
    if (KV.t >= KV.clip.dur) { KV.clip = null; for (let i = 7; i < 10; i++) v[i] = angDiff(0, v[i]); }
  } else { v.fill(0); v[6] = 1; }
  if (KV.blend < 1) {
    KV.blend = Math.min(1, KV.blend + dt / 0.075);
    const k = smooth(KV.blend), f = KV.from;
    for (let i = 0; i < 7; i++) v[i] = lerp(f[i], v[i], k);
    for (let i = 7; i < 10; i++) v[i] = f[i] + angDiff(f[i], v[i]) * k;
  }
  KV.last.set(v);
  // idle life: tiny wrist breathing when nothing plays
  const t = now(), idle = KV.clip ? 0 : 1;
  const b = d.base, s = d.sprint, sp = VM.sprintT;
  VM.kHand.position.set(b.p[0] + v[0] + s.p[0] * sp, b.p[1] + v[1] + s.p[1] * sp + Math.sin(t * 1.9) * 0.002 * idle, b.p[2] + v[2] + s.p[2] * sp);
  _kq.set(b.r[0] + v[3] + s.r[0] * sp + Math.sin(t * 1.3) * 0.015 * idle, b.r[1] + v[4] + s.r[1] * sp, b.r[2] + v[5] + s.r[2] * sp + Math.sin(t * 1.1) * 0.02 * idle, 'YXZ');
  VM.kHand.quaternion.setFromEuler(_kq);
  d.apply(VM.gun, v[7], v[8], v[9]);
  const H = VM.hands.R;
  vmPose(H, 'open'); vmPose(H, 'knife', clamp(v[6], 0, 1));
}

// ------------------------------------------------------------
//  main-menu knife picker (loadout tab)
// ------------------------------------------------------------
function renderKnifeChips() {
  const el = $('knives'); if (!el) return;
  const cur = knifeSkinId(SETTINGS.knife);
  el.innerHTML = KNIVES.map(k => `<div class="kcard ${k.id === cur ? 'on' : ''}" data-k="${k.id}"><b>${k.name}</b><small>${escapeHtml(k.desc)}</small></div>`).join('');
  el.querySelectorAll('.kcard').forEach(c => c.onclick = () => {
    SETTINGS.knife = c.dataset.k; saveSettings(); uiClick(); playAny(['knife_deploy', 'knife_swing'], { vol: 0.35 });
    MENU.showKnife = true; renderKnifeChips(); if (MENU.loTab === 'knife') renderKnifeDetail();
  });
  renderKskinChips();
}
// knife finishes: unlocked by career level (Principal's Office unlocks all)
function renderKskinChips() {
  const el = $('kskins'); if (!el) return;
  const cur = myKskin(), hx = c => '#' + c.toString(16).padStart(6, '0');
  el.innerHTML = KSKINS.map(k => {
    const g = k.pat === 4 ? `linear-gradient(90deg,${hx(k.c[2])},${hx(k.c[0])},${hx(k.c[1])})` : k.pat === 8 ? `linear-gradient(0deg,${hx(k.c[2])},${hx(k.c[0])} 45%,${hx(k.c[1])})` : `radial-gradient(circle at 30% 40%,${hx(k.c[0])},${hx(k.c[1])} 60%,${hx(k.c[2])})`;
    return `<div class="kskin ${k.id === cur ? 'on' : ''} ${kskinUnlocked(k.id) ? '' : 'lock'}" data-s="${k.id}" data-lv="${k.lv}" style="--g:${g};--t:${KSK_TIER[k.tier]}"><div class="sw"></div><div class="tn">${k.name}</div><span class="rar">${KSK_TIER_NAME[k.tier]}</span></div>`;
  }).join('');
  el.querySelectorAll('.kskin').forEach(c => c.onmouseenter = () => { MENU.previewSkin = c.dataset.s; if (MENU.loTab === 'knife') renderKnifeDetail(); });
  el.onmouseleave = () => { MENU.previewSkin = null; if (MENU.loTab === 'knife') renderKnifeDetail(); };
  el.querySelectorAll('.kskin').forEach(c => c.onclick = () => {
    const id = c.dataset.s;
    if (!kskinUnlocked(id)) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); playSfx('dry_fire', { vol: 0.5 }); const nn = $('kskinNote'); if (nn) nn.textContent = `${kskinInfo(id).name} unlocks at level ${kskinInfo(id).lv}. Keep playing!`; return; }
    SETTINGS.kskin = id; saveSettings(); uiClick(); playAny(['knife_deploy', 'knife_swing'], { vol: 0.4 }); if (kskinInfo(id).tier >= 4) playAny(['knife_spin'], { vol: 0.35, delay: 0.12 }); MENU.showKnife = true; MENU.previewSkin = null; renderKskinChips(); if (MENU.loTab === 'knife') renderKnifeDetail();
  });
  const S = kskinInfo(cur), nn = $('kskinNote');
  if (nn) nn.textContent = `${KSKINS.filter(k => kskinUnlocked(k.id)).length}/${KSKINS.length} unlocked`;
}

window.RECESS_ARMS = { vmEquip: (...a) => vmEquip(...a), buildGun: (...a) => buildGun(...a), updateVM: (...a) => updateVM(...a), vmMelee: (...a) => vmMelee(...a), vmInspect: (...a) => vmInspect(...a), vmFire: (...a) => vmFire(...a), setKnife: k => { SETTINGS.knife = k; }, KV, play: c => knifeVmPlay(c), KNIFE_DEFS, get HPOSE() { return HPOSE; }, get GK() { return GK; }, get GCLIP() { return GCLIP; } };
