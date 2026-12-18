// ============================================================
//  RECESS — map 2 "PORTABLES" : compact 5v5 defusal map
//   Attackers start at the bus lot (SW), defenders at the staff lot (N).
//   Site A = cafeteria LOADING DOCK (NW).  Site B = SCIENCE LAB (E, indoors).
//   Lanes: A-long fence line, mid portables + A-short, court -> B main, B link / CT door.
// ============================================================
const MAPS = {
  school: { id: 'school', name: 'RECESS HIGH', sub: 'Big open campus · two floors · sniper tower', atmos: 'day', build: () => buildSchool(), modes: ['ffa', 'ph', 'gg'] },
  portables: { id: 'portables', name: 'PORTABLES', sub: 'Tight 5v5 defusal map · loading dock · science lab', atmos: 'golden', build: () => buildPortables(), modes: ['df', 'ffa', 'ph', 'gg'] },
};
const Q = {
  grass: 0x79b65a, asph: 0x4a4f58, asph2: 0x555b65, conc: 0xcdc5b4, conc2: 0xbdb3a0, wall: 0xc8b494, wallTop: 0xe6d8bf, line: 0xf3efe4, yel: 0xf2c230,
  dock: 0xa7a197, dockTop: 0xc9c3b6, brick: 0xc96a4c, metal: 0x9aa3ad, annex: 0x5f9ccb, white: 0xf4f1ea, staff: 0xe9dcc2, teal: 0x2a9d8f, roof: 0x6b7280,
  mint: 0x8fd3b6, peach: 0xf4b183, sky: 0x9cc7e8, butter: 0xf2d77b, skirt: 0x575b63, sci: 0xebe3d1, red: 0xd9534f, lab: 0xd9d3c6, labTop: 0x2b2d33, labBase: 0xc8955a,
  court: 0x3f6fb0, court2: 0x355f98, glass: 0x5b84ad, bus: 0xf6c21c, black: 0x23252b,
};
function pCar(cx, cz, rot, col) {
  const L = 4.4, Wd = 1.95, w = rot ? L : Wd, d = rot ? Wd : L;
  BC(cx, cz, w, d, 0, 1.05, col, { mat: 'metal' });
  BC(cx + (rot ? -0.2 : 0), cz + (rot ? 0 : -0.2), rot ? 2.3 : 1.7, rot ? 1.7 : 2.3, 1.05, 0.62, Q.glass, { mat: 'glass', top: col, tex: 'glass' });
  for (const k of [-1, 1]) for (const j of [-0.3, 0.3]) {
    if (rot) { BC(cx + j * L, cz + k * (Wd / 2), 0.7, 0.1, 0, 0.6, Q.black, { nocol: true }); BC(cx + j * L, cz + k * (Wd / 2 + 0.06), 0.3, 0.04, 0.15, 0.3, Q.metal, { nocol: true }); }
    else { BC(cx + k * (Wd / 2), cz + j * L, 0.1, 0.7, 0, 0.6, Q.black, { nocol: true }); BC(cx + k * (Wd / 2 + 0.06), cz + j * L, 0.04, 0.3, 0.15, 0.3, Q.metal, { nocol: true }); }
  }
  carTrim(cx, cz, rot, L, Wd);
}
// a portable classroom; door/window holes only if `open` lists them
function portable(x0, z0, x1, z1, col, open) {
  const H = 3.0, t = 0.25, trim = { top: Q.roof, tex: 'siding' };
  if (!open) {
    B(x0, 0, z0, x1, H, z1, col, trim);
  } else {
    wallX(x0, x1, z0, z0 + t, 0, H, col, open.n || [], trim);
    wallX(x0, x1, z1 - t, z1, 0, H, col, open.s || [], trim);
    wallZ(z0 + t, z1 - t, x0, x0 + t, 0, H, col, open.w || [], trim);
    wallZ(z0 + t, z1 - t, x1 - t, x1, 0, H, col, open.e || [], trim);
    B(x0, H - 0.25, z0, x1, H, z1, col, trim);                          // ceiling/roof slab
    decal(x0 + t, z0 + t, x1 - t, z1 - t, 0xc9a77c, 0.035, 'wood');      // wood floor
    B(x0 + 1, H - 0.29, (z0 + z1) / 2 - 0.1, x1 - 1, H - 0.25, (z0 + z1) / 2 + 0.1, 0xfff6d8, { nocol: true, glow: true }); // light strip
  }
  B(x0 - 0.25, H, z0 - 0.25, x1 + 0.25, H + 0.22, z1 + 0.25, Q.roof, { nocol: true, tex: 'roof' });   // roof overhang
  B(x0 - 0.3, H + 0.02, z0 - 0.3, x1 + 0.3, H + 0.14, z0 - 0.25, Q.white, { nocol: true }); B(x0 - 0.3, H + 0.02, z1 + 0.25, x1 + 0.3, H + 0.14, z1 + 0.3, Q.white, { nocol: true }); // fascia
  // wall AC unit on the east end + door steps for open portables
  BC(x1 + 0.3, (z0 + z1) / 2 + 0.9, 0.5, 0.9, 1.5, 0.7, 0xd6dbe0, { nocol: true, tex: 'metal' });
  if (open) for (const side of ['n', 's']) for (const h of (open[side] || [])) if (h.y0 <= 0.05) { const zz = side === 'n' ? z0 : z1, dd = side === 'n' ? -1 : 1; B(h.a - 0.25, 0, zz, h.b + 0.25, 0.08, zz + dd * 0.45, 0x8a8f98, { nocol: true }); }
  if (!open) B(x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.45, z1 + 0.05, Q.skirt, { nocol: true });       // skirting
  else { B(x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.45, z0 + 0.06, Q.skirt, { nocol: true }); B(x0 - 0.05, 0, z1 - 0.06, x1 + 0.05, 0.45, z1 + 0.05, Q.skirt, { nocol: true }); B(x0 - 0.05, 0, z0 + 0.06, x0 + 0.06, 0.45, z1 - 0.06, Q.skirt, { nocol: true }); B(x1 - 0.06, 0, z0 + 0.06, x1 + 0.05, 0.45, z1 - 0.06, Q.skirt, { nocol: true }); }
  B(x0 - 0.04, 2.35, z0 - 0.04, x1 + 0.04, 2.5, z1 + 0.04, Q.white, { nocol: true });     // trim band
  // fake windows on solid portables (glass + white frame)
  if (!open) {
    const n = Math.floor((x1 - x0) / 2.4);
    for (let i = 0; i < n; i++) {
      const cx = x0 + (i + 0.5) * (x1 - x0) / n;
      for (const [zz, dd] of [[z0, -1], [z1, 1]]) {
        BC(cx, zz + dd * 0.03, 1.44, 0.06, 1.08, 1.14, Q.white, { nocol: true });
        BC(cx, zz + dd * 0.05, 1.2, 0.06, 1.2, 0.9, Q.glass, { nocol: true, tex: 'glass' });
        BC(cx, zz + dd * 0.09, 1.56, 0.14, 1.0, 0.1, Q.white, { nocol: true });
      }
    }
  }
}

function buildPortables() {
  const W = World;
  // ---------- ground & perimeter ----------
  B(-160, -1.4, -160, 160, -0.3, 160, 0x76ad58, { nocol: true, ao: false, tex: 'grass' });
  B(-42, -1, -34, 42, 0, 34, Q.grass, { ao: false, tex: 'grass' });
  const PWH = 4.6, wopt = { top: Q.wallTop, tex: 'brick' };
  B(-41, 0, -33, -40, PWH, 33, Q.wall, wopt); B(40, 0, -33, 41, PWH, 33, Q.wall, wopt);
  B(-40, 0, -33, 40, PWH, -32, Q.wall, wopt); B(-40, 0, 32, 40, PWH, 33, Q.wall, wopt);
  for (let x = -40; x <= 40; x += 8) { BC(x, -32.6, 1.0, 1.4, 0, PWH + 0.4, Q.wallTop, { nocol: true }); if (x > 14 && x < 40) BC(x, 32.7, 1.0, 1.2, 0, PWH + 0.4, Q.wallTop, { nocol: true }); else BC(x, 32.6, 1.0, 1.4, 0, PWH + 0.4, Q.wallTop, { nocol: true }); }
  for (let z = -24; z <= 24; z += 8) { BC(-40.6, z, 1.4, 1.0, 0, PWH + 0.4, Q.wallTop, { nocol: true }); if (z > 4) BC(40.7, z, 1.2, 1.0, 0, PWH + 0.4, Q.wallTop, { nocol: true }); else BC(40.6, z, 1.4, 1.0, 0, PWH + 0.4, Q.wallTop, { nocol: true }); }

  // ---------- ground surfaces ----------
  decal(-40, -32, -14, -14, Q.conc, 0.02, 'concrete');          // A site
  decal(-40, -14, -12, -10, Q.conc2, 0.02, 'concrete');         // lobby
  decal(-40, -10, -30, 14, Q.conc2, 0.02, 'concrete');          // A long / fence line
  decal(-14, -32, 20, -22, Q.asph, 0.02, 'asphalt');            // CT lot
  decal(-12, -14, 20, -10, Q.conc2, 0.02, 'concrete');          // mid north corridor
  decal(12, -22, 20, -14, Q.conc2, 0.02, 'concrete');           // CT mid
  decal(20, -32, 40, 4, Q.asph2, 0.02, 'asphalt');              // B yard
  decal(14, -10, 20, 4, Q.asph2, 0.02, 'asphalt');
  decal(-40, 14, -15, 32, Q.asph, 0.02, 'asphalt');             // bus lot
  decal(-14, 14.6, 12, 31, Q.court, 0.02, 'asphalt');           // court
  decal(-12.5, 16, 10.5, 29.6, Q.court2, 0.025);
  decal(-2, -10, 2, 12.5, Q.conc2, 0.022, 'concrete'); decal(-14, 1, -2, 2.6, Q.conc2, 0.022, 'concrete'); decal(2, 1, 12, 2.6, Q.conc2, 0.022, 'concrete'); // mid paths
  // perimeter wall caps
  B(-41.1, PWH, -33.1, -39.9, PWH + 0.16, 33.1, Q.wallTop, { nocol: true }); B(39.9, PWH, -33.1, 41.1, PWH + 0.16, 33.1, Q.wallTop, { nocol: true });
  B(-39.9, PWH, -33.1, 39.9, PWH + 0.16, -31.9, Q.wallTop, { nocol: true }); B(-39.9, PWH, 31.9, 39.9, PWH + 0.16, 33.1, Q.wallTop, { nocol: true });
  for (let x = -6; x <= 14; x += 4) decal(x, -31.6, x + 0.15, -27, Q.line, 0.03);  // CT parking lines
  for (let z = 17; z <= 30; z += 3) decal(-31.5, z, -30.5, z + 0.15, Q.yel, 0.03); // bus lane marks
  decal(-0.08, 15.4, 0.08, 30.2, Q.white, 0.035); decal(-13.2, 15.4, 11.2, 15.55, Q.white, 0.035); decal(-13.2, 30.05, 11.2, 30.2, Q.white, 0.035);

  // ======================================================
  //  SITE A — LOADING DOCK (NW)
  // ======================================================
  B(-40, 0, -32, -14, 7.2, -31.5, Q.brick, { tex: 'brick', top: Q.wallTop });          // cafeteria facade
  BC(-34, -31.45, 4.2, 0.1, 1.3, 3.2, Q.metal, { nocol: true, tex: 'metal' });          // roll-up doors
  BC(-26, -31.45, 4.2, 0.1, 1.3, 3.2, Q.metal, { nocol: true, tex: 'metal' });
  B(-40, 4.7, -31.5, -14, 4.95, -29.6, Q.red, { nocol: true });                           // awning
  for (let i = 0; i < 26; i++) B(-40 + i + 0.005, 4.45, -29.66, -39 + i - 0.005, 4.93, -29.54, i % 2 ? Q.white : Q.red, { nocol: true });
  B(-40, 6.85, -31.5, -14, 7.2, -31.32, Q.wallTop, { nocol: true });                      // cornice
  for (const x of [-34, -26]) { B(x - 2.25, 1.3, -31.5, x - 2.1, 4.65, -31.36, 0x6c757f, { nocol: true }); B(x + 2.1, 1.3, -31.5, x + 2.25, 4.65, -31.36, 0x6c757f, { nocol: true }); B(x - 2.25, 4.5, -31.5, x + 2.25, 4.65, -31.36, 0x6c757f, { nocol: true }); }
  BC(-14.2, -31.3, 0.2, 0.2, 0, 6.85, 0x8a929c, { nocol: true });
  GR('site', -30, 3.0, -31.47, 2.8, 2.8, 0, { text: 'A', col: 'orange' });
  GR('tag', -16, 2.4, -31.47, 2.6, 1.2, 0, { text: 'YUM', col: 'yellow' });
  W.props.push({ type: 'sign', x: -20, y: 5.9, z: -31.4, text: 'CAFETERIA', w: 7.5, h: 1.1, rotY: 0, bg: '#8f2f24' });
  B(-40, 0, -31.5, -22, 1.3, -25.5, Q.dock, { top: Q.dockTop });                        // dock platform
  B(-40, 1.3, -25.8, -22, 1.33, -25.5, Q.yel, { nocol: true, ao: false });
  for (const x of [-37, -33, -29, -25]) BC(x, -25.3, 0.8, 0.4, 0.25, 0.75, Q.black, { nocol: true });
  RAMP(-22, -31.5, -16.5, -28, 0, 1.3, 'x', -1, Q.dock, { top: Q.dockTop });           // dock ramp
  RAMP(-39.8, -25.5, -38, -22.6, 0, 1.3, 'z', -1, Q.dock, { steps: true });             // west stairs
  // delivery truck (big cover in the middle of the site)
  B(-29, 0, -24, -26.4, 3.1, -17.6, 0xf1efe9, { mat: 'metal', top: 0xdedbd2 });
  B(-29.05, 0.2, -24.05, -26.35, 0.6, -17.55, Q.black, { nocol: true });
  BC(-27.7, -16.5, 2.6, 2.1, 0, 2.5, Q.red, { mat: 'metal' });
  BC(-27.7, -15.42, 2.2, 0.06, 1.5, 0.7, Q.glass, { nocol: true, tex: 'glass' });
  for (const x of [-29.05, -26.35]) { for (const z of [-22.6, -19, -16.2]) BC(x, z, 0.12, 0.95, 0, 0.95, Q.black, { nocol: true }); BC(x, -16.6, 0.06, 1.1, 1.5, 0.6, Q.glass, { nocol: true, tex: 'glass' }); }
  B(-29.04, 2.85, -24.04, -26.36, 3.13, -17.56, Q.red, { nocol: true });
  GR('bubble', -26.375, 1.75, -20.8, 5.2, 1.9, Math.PI / 2, { text: 'PIZZA', col: 'red', blob: 'yellow', weather: false });
  GR('bubble', -29.025, 1.75, -20.8, 5.2, 1.9, -Math.PI / 2, { text: 'PIZZA', col: 'red', blob: 'yellow', weather: false });
  B(-36.6, 0, -18.4, -35.2, 1.45, -15.6, 0x3f8f4a, { mat: 'metal', tex: 'metal' });      // dumpster
  // the A wall with two chokes: A long (west) and A short (east)
  B(-36, 0, -14.5, -18, 3.4, -13.5, 0xb9b0a0, { top: Q.wallTop, tex: 'brick' });
  B(-14.5, 0, -14.5, -8, 3.4, -13.5, 0xb9b0a0, { top: Q.wallTop, tex: 'brick' });
  B(-18.2, 3.4, -14.6, -14.3, 3.7, -13.4, Q.wallTop, { nocol: true });                  // A short lintel look
  GF('target', -31, -28.5, 3.2, 3.2, 0, { text: 'A', col: 'orange', y: 1.3, op: 0.8 });
  GF('target', -22, -22, 3.0, 3.0, 0.2, { text: 'A', col: 'orange', op: 0.75 });
  GR('arrow', -31, 1.9, -13.47, 3.0, 1.5, 0, { text: 'A', left: true, col: 'orange' });
  GR('arrow', -21.7, 1.9, -13.47, 2.6, 1.3, 0, { text: 'A', col: 'orange' });
  GR('smiley', -11.2, 2.0, -13.47, 1.4, 1.4, 0, { col: 'pink', xeyes: true });

  // ======================================================
  //  GYM ANNEX (west block) & fence line
  // ======================================================
  B(-30, 0, -10, -16, 6.5, 12, Q.annex, { top: Q.white, tex: 'metal' });
  for (const z of [-6, 0, 6]) BC(-15.97, z, 0.06, 2.6, 3.4, 1.4, Q.glass, { nocol: true, tex: 'glass' });
  for (const x of [-26, -20]) BC(x, -10.03, 2.6, 0.06, 3.4, 1.4, Q.glass, { nocol: true, tex: 'glass' });
  B(-30.1, 6.2, -10.1, -15.9, 6.6, 12.1, Q.white, { nocol: true });
  W.props.push({ type: 'sign', x: -23, y: 5.2, z: 12.06, text: 'GYM ANNEX', w: 6, h: 0.9, rotY: 0, bg: '#2b5f8a' });
  B(-38.9, 0, -2.3, -36.1, 1.45, 0.3, 0x3a6fd8, { mat: 'metal', tex: 'metal' });          // blue dumpster on the fence line
  BC(-33.4, 6.5, 3.6, 0.5, 0, 1.1, 0xb9b0a0, { top: Q.wallTop });                        // low wall
  GR('arrow', -30.02, 2.1, -4, 3.0, 1.5, -Math.PI / 2, { text: 'A', left: true, col: 'orange' });
  GR('mural', -15.98, 1.75, 0, 6.2, 2.5, Math.PI / 2, { text: 'RECESS', col: 'yellow', bg: 'pink' });
  B(-30.06, 0, -10.06, -15.94, 0.5, 12.06, 0x3f6f99, { nocol: true });                   // plinth

  // ======================================================
  //  STAFF ROOM (north centre) + CT lot
  // ======================================================
  B(-8, 0, -22, 12, 4.2, -14, Q.staff, { top: 0x8a909a, tex: 'brick' });
  B(-8.1, 2.6, -22.1, 12.1, 2.85, -13.9, Q.teal, { nocol: true });
  for (const x of [-4, 2, 8]) { BC(x, -13.97, 2, 0.06, 1.0, 1.3, Q.glass, { nocol: true, tex: 'glass' }); BC(x, -22.03, 2, 0.06, 1.0, 1.3, Q.glass, { nocol: true, tex: 'glass' }); }
  W.props.push({ type: 'sign', x: 2, y: 3.4, z: -13.92, text: 'STAFF ONLY', w: 5, h: 0.8, rotY: 0, bg: '#2a6f68' });
  BC(-1, -22.04, 1.3, 0.08, 0, 2.3, 0x7a5236, { nocol: true }); BC(-1, -22.06, 1.56, 0.06, 2.3, 0.14, Q.white, { nocol: true });
  for (const s of [-1, 1]) BC(-1 + s * 0.71, -22.06, 0.13, 0.06, 0, 2.3, Q.white, { nocol: true });
  B(-8.06, 0, -22.06, 12.06, 0.45, -13.94, 0x9b8f80, { nocol: true });
  B(-8.1, 4.2, -22.1, 12.1, 4.35, -13.9, Q.white, { nocol: true });
  GR('smiley', -8.02, 1.9, -18, 1.5, 1.5, -Math.PI / 2, { col: 'yellow' });
  pCar(17, -30.5, 1, 0x3a7bd5); pCar(-11, -28, 0, 0xe2e2e2);
  GF('stencil', 4, -27.5, 3.2, 1.1, Math.PI, { text: 'CT SPAWN', col: 'blue', op: 0.7 });
  GR('mural', 4, 2.2, -31.97, 6.4, 2.6, 0, { text: 'DEFEND', col: 'cyan', bg: 'blue' });

  // ======================================================
  //  MID — PORTABLES
  // ======================================================
  portable(-12, -8, -5, -3, Q.mint, { n: [{ a: -9.2, b: -7.8, y0: 0, y1: 2.3 }, { a: -11.2, b: -10, y0: 1.1, y1: 2.0 }], s: [{ a: -9.2, b: -7.8, y0: 0, y1: 2.3 }, { a: -6.8, b: -5.6, y0: 1.1, y1: 2.0 }] });
  portable(2, -9, 10, -4, Q.sky);
  portable(-10, 4, -2, 9, Q.peach);
  portable(4, 3, 11, 8, Q.butter, { w: [{ a: 4.8, b: 6.2, y0: 0, y1: 2.3 }], e: [{ a: 4.8, b: 6.2, y0: 0, y1: 2.3 }], n: [{ a: 6.5, b: 7.7, y0: 1.1, y1: 2.0 }] });
  BC(-1, 0.6, 1.6, 0.8, 0, 0.75, 0xa7773f, { mat: 'wood', tex: 'wood' });                  // picnic table
  BC(-1, -0.1, 1.6, 0.3, 0, 0.42, 0xa7773f, { mat: 'wood' }); BC(-1, 1.3, 1.6, 0.3, 0, 0.42, 0xa7773f, { mat: 'wood' });
  GF('stencil', 0, -11.8, 2.4, 1.0, 0, { text: 'MID', col: 'white', op: 0.72 });
  GR('tag', 10.02, 1.6, -7.8, 1.8, 1.0, Math.PI / 2, { text: 'MID', col: 'pink' });
  GR('tag', -10.02, 1.7, 6.5, 2.0, 1.1, -Math.PI / 2, { text: 'YO!', col: 'cyan' });
  // bleachers between court and mid
  B(-6, 0, 12.5, 6, 1.5, 13.2, 0x8a929c, { mat: 'metal', top: 0x3a86ff, tex: 'metal' });
  B(-6, 0, 13.2, 6, 1.0, 13.9, 0x8a929c, { mat: 'metal', top: 0x3a86ff, tex: 'metal' });
  B(-6, 0, 13.9, 6, 0.5, 14.6, 0x8a929c, { mat: 'metal', top: 0x3a86ff, tex: 'metal' });

  // ======================================================
  //  COURT (south) & BUS LOT (T spawn)
  // ======================================================
  for (const s of [-1, 1]) {
    const hx = s < 0 ? -13.6 : 11.6;
    BC(hx, 22.5, 0.3, 0.3, 0, 3.4, Q.metal, { mat: 'metal' });
    BC(hx - s * 0.4, 22.5, 0.12, 1.8, 2.9, 1.1, Q.white, { mat: 'glass' });
    BC(hx - s * 0.9, 22.5, 0.5, 0.5, 3.0, 0.06, 0xff7a2e, { nocol: true });
  }
  BC(-6, 20, 2.6, 0.9, 0, 0.95, 0xb9b0a0, { top: 0x6db24f });                             // planters (court cover)
  BC(5, 25.5, 2.6, 0.9, 0, 0.95, 0xb9b0a0, { top: 0x6db24f });
  BC(-38, 23, 2.8, 11.5, 0, 3.2, Q.bus, { mat: 'metal', top: 0xe7b616 });                 // school bus
  BC(-38, 23, 2.84, 11.54, 1.75, 0.8, Q.glass, { nocol: true, tex: 'glass' });
  BC(-38, 23, 2.86, 11.56, 0.25, 0.35, Q.black, { nocol: true });
  busDetail(-38, 23, 0);
  B(-24, 0, 30.6, -18, 0.1, 31.8, Q.conc, { nocol: true });                                 // bus stop
  for (const x of [-23.6, -18.4]) BC(x, 31.5, 0.18, 0.18, 0, 2.6, Q.metal, { nocol: true });
  B(-24.2, 2.6, 30.4, -17.8, 2.75, 32, Q.red, { nocol: true });
  GF('stencil', -27, 25, 3.2, 1.1, 0, { text: 'T SPAWN', col: 'orange', op: 0.7 });
  GF('hopscotch', -9, 27.5, 6, 1.2, 0, { op: 0.85 });
  GF('chalk', 5, 19.2, 4, 2, -0.2, { text: 'GG', op: 0.85 });
  GR('bubble', -4, 2.3, 31.97, 6.2, 2.6, Math.PI, { text: 'YEET', col: 'lime', blob: 'pink' });
  GR('tag', -28, 2.2, 31.97, 3.6, 1.5, Math.PI, { text: 'BUS STOP?', col: 'yellow' });
  GR('tag', -39.97, 2.2, 4, 3.6, 1.5, Math.PI / 2, { text: 'A LONG', col: 'orange' });
  GR('crown', -39.97, 3.2, -28, 1.8, 1.5, Math.PI / 2, { col: 'yellow' });
  GR('bubble', 39.97, 2.2, -20, 6.2, 2.6, -Math.PI / 2, { text: 'BOOM', col: 'orange', blob: 'cyan' });

  // ======================================================
  //  SITE B — SCIENCE LAB (E, indoors)
  // ======================================================
  const bt = 0.6, BH = 4.4, bo = { top: Q.white, tex: 'brick' };
  wallX(14, 40, 4, 4 + bt, 0, BH, Q.sci, [door(19.5, 2.6, 2.8), door(33, 2.6, 2.8), win(26, 3.2, 1.1, 2.5)], bo);
  wallZ(4 + bt, 32, 14, 14 + bt, 0, BH, Q.sci, [door(24, 3.0, 2.9), win(11, 2.6, 1.1, 2.5), win(17, 2.6, 1.1, 2.5)], bo);
  B(13.9, 3.0, 3.9, 40, 3.3, 4.65, Q.red, { nocol: true }); B(13.9, 3.0, 4.6, 14.65, 3.3, 32, Q.red, { nocol: true });
  B(14, BH, 4, 40, BH + 0.4, 32, Q.roof);
  B(14.4, BH + 0.4, 4.4, 39.6, BH + 0.46, 31.6, Q.roof, { nocol: true, tex: 'roof' });
  W.props.push({ type: 'sign', x: 26, y: 3.75, z: 3.93, text: 'SCIENCE', w: 5, h: 0.75, rotY: Math.PI, bg: '#7a2b2b' });
  decal(14.6, 4.6, 40, 32, Q.lab, 0.03, 'tile');
  for (const [x0, x1] of [[18, 24], [28, 34]]) for (const z of [9, 15]) {
    B(x0, 0, z, x1, 1.05, z + 1.2, Q.labBase, { top: Q.labTop, mat: 'wood', tex: 'wood' }); // lab benches
    B(x0 + 0.4, 1.05, z + 0.3, x0 + 0.7, 1.5, z + 0.6, Q.metal, { nocol: true });           // taps
  }
  B(18, 0, 21, 22, 1.05, 22.2, Q.labBase, { top: Q.labTop, mat: 'wood', tex: 'wood' });
  B(24, 0, 26, 34, 0.5, 31.4, 0x9b7b5a, { mat: 'wood', tex: 'wood', top: 0xb8946a });    // teacher platform
  B(27, 0.5, 27, 31, 1.3, 28, 0x8a5a3a, { mat: 'wood' });                                  // teacher desk
  B(38.8, 0, 8, 40, 2.2, 13, 0xd8d0c0, { top: Q.labTop });                                // fume hoods
  B(38.72, 1.1, 8.2, 38.8, 2.0, 12.8, 0x9fd8ff, { nocol: true, tex: 'glass' });
  B(39.9, 1.4, 16, 40, 3.2, 24, 0x2f5d3a, { nocol: true });                                // chalkboard
  for (const x of [20, 26, 32]) for (const z of [10, 18, 26]) B(x - 1, BH - 0.07, z - 0.3, x + 1, BH - 0.02, z + 0.3, 0xfff6d8, { nocol: true, glow: true }); // ceiling lights
  // Mr. Bones the classroom skeleton
  const sk = (x, y, z, w, h, d) => BC(36.5 + x, 29.5 + z, w, d, y, h, 0xf4efe2, { nocol: true });
  sk(0, 0, 0, 0.5, 0.08, 0.5); sk(0, 0.08, 0, 0.05, 1.0, 0.05); sk(-0.08, 0.15, 0, 0.05, 0.8, 0.05); sk(0.08, 0.15, 0, 0.05, 0.8, 0.05);
  sk(0, 0.95, 0, 0.36, 0.42, 0.14); sk(-0.24, 0.95, 0, 0.05, 0.5, 0.05); sk(0.24, 0.95, 0, 0.05, 0.5, 0.05); sk(0, 1.42, 0, 0.22, 0.24, 0.22);
  GF('target', 26, 12.6, 3.2, 3.2, 0, { text: 'B', col: 'cyan', op: 0.8 });
  GF('target', 21.5, 25, 2.6, 2.6, 0.3, { text: 'B', col: 'cyan', op: 0.75 });
  GR('arrow', 13.98, 2.0, 20.6, 2.8, 1.4, -Math.PI / 2, { text: 'B', col: 'cyan' });
  GR('site', 37, 1.85, 3.97, 2.3, 2.3, Math.PI, { text: 'B', col: 'cyan' });
  GR('arrow', 23, 1.75, 3.97, 2.4, 1.2, Math.PI, { text: 'B', col: 'cyan' });
  GR('site', 14.625, 2.15, 30.9, 1.7, 1.7, Math.PI / 2, { text: 'B', col: 'cyan', weather: false });
  B(14, BH + 0.4, 4, 40, BH + 0.55, 4.15, Q.white, { nocol: true }); B(14, BH + 0.4, 4.15, 14.15, BH + 0.55, 32, Q.white, { nocol: true });

  // ======================================================
  //  B YARD (between CT and the lab)
  // ======================================================
  B(24, 0, -12, 31, 1.4, -10.6, 0xb9b0a0, { top: Q.wallTop });                            // bike shed wall
  for (const x of [24.2, 30.8]) BC(x, -11.3, 0.15, 0.15, 1.4, 1.3, Q.metal, { nocol: true });
  B(23.8, 2.7, -12.6, 31.2, 2.85, -9.8, Q.teal, { nocol: true });
  BC(22, -3.8, 4, 0.5, 0, 1.1, 0xb9b0a0, { top: Q.wallTop }); BC(31, -1, 0.5, 3, 0, 1.1, 0xb9b0a0, { top: Q.wallTop });
  pCar(36.4, -16, 0, 0xd64545); pCar(37, -3.5, 0, 0x4caf50);
  B(38.6, 0, -27.4, 40, 1.45, -24.6, 0x3f8f4a, { mat: 'metal', tex: 'metal' });

  // trees for life
  for (const [x, z, s] of [[-34.5, 30.2, 0.9], [37, -29.6, 1.0], [-12.8, 13.2, 0.9]]) {
    BC(x, z, 0.45, 0.45, 0, 3.0, 0xa9743e, { mat: 'wood', novis: true });
    W.props.push({ type: 'tree', x, z, y: 3.3, s, trunk: true });
  }

  // ---------- props (cover + prop hunt) ----------
  const ph = 'ph';
  W.propPlaces = [
    ['crate', -34, 0, -20, 0, 0], ['crate', -34, 1, -20, 0.2, 1], ['scrate', -32.8, 0, -20.4, 0.3, 0], ['crate', -19.4, 0, -26.4, 0, 1], ['barrel', -20, 0, -17, 0, 1], ['barrel', -19.2, 0, -17.4, 0, 2],
    ['scrate', -38.6, 1.3, -30.5, 0, 0], ['trash', -23, 1.3, -31, 0, 0], ['cone', -21, 0, -15.5, 0, 0, ph], ['cone', -37, 0, -15.6, 0, 0, ph], ['tires', -15.5, 0, -30.5, 0, 0], ['recycle', -14.8, 0, -25, 0, 0],
    ['crate', -33.5, 0, -6, 0.1, 0], ['scrate', -38.4, 0, 9, 0, 1], ['barrel', -38.6, 0, 12, 0, 0], ['trash', -31, 0, 13, 0, 1, ph], ['cone', -34, 0, 2.5, 0, 0, ph],
    ['vending', -7.5, 0, -12.9, Math.PI, 0], ['trash', 10.5, 0, -13.3, 0, 1], ['recycle', 9.8, 0, -13.3, 0, 0, ph], ['bench', 4, 0, -11, 0, 0, ph],
    ['hydrant', 13.3, 0, -15.5, 0, 0], ['cone', 19, 0, -15, 0, 0, ph], ['cone', 19, 0, -16.5, 0, 0, ph], ['tires', -12.5, 0, -24, 0, 0, ph], ['scrate', 19.3, 0, -24, 0.2, 1],
    ['scrate', 0.7, 0, -6, 0.2, 0], ['barrel', -3.5, 0, 2.2, 0, 2], ['crate', 12.6, 0, -2.5, 0.1, 1], ['trash', -13, 0, 0, 0, 0, ph], ['chair', -10.5, 0, -5, 0, 0], ['desk', -7, 0, -5.4, 0, 0], ['books', -7, 0.8, -5.4, 0.3, 0, ph],
    ['chair', 8.5, 0, 6.5, -Math.PI / 2, 1, ph], ['desk', 9, 0, 4.4, 0, 0, ph], ['plant', 1.4, 0, 10.6, 0, 0, ph], ['plant', -2.6, 0, -9.3, 0, 1, ph],
    ['ball', -3, 0, 22, 0, 0, ph], ['ball', 6, 0, 18, 0, 0, ph], ['bench', -10, 0, 29.4, 0, 0], ['bench', 6, 0, 29.4, 0, 0, ph], ['trash', 11, 0, 15.6, 0, 1], ['scrate', -12.8, 0, 26, 0, 0],
    ['bench', -28, 0, 31, 0, 0], ['trash', -16, 0, 31, 0, 0], ['cone', -22, 0, 15.5, 0, 0, ph], ['tires', -33, 0, 15.5, 0, 0, ph], ['hydrant', -15.6, 0, 18, 0, 1],
    ['locker', 15.15, 0, 28, -Math.PI / 2, 0], ['locker', 15.15, 0, 28.55, -Math.PI / 2, 1], ['locker', 15.15, 0, 29.1, -Math.PI / 2, 2], ['extinguisher', 15, 0, 6, 0, 0, ph],
    ['chair', 21, 0, 11, 0, 1, ph], ['chair', 31, 0, 11, 0, 2, ph], ['chair', 21, 0, 17, 0, 0, ph], ['chair', 31, 0, 17, 0, 1, ph], ['books', 20, 1.05, 15.6, 0.4, 0, ph], ['books', 32, 1.05, 9.6, -0.3, 0, ph],
    ['trophy', 29, 1.3, 27.5, 0, 0, ph], ['plant', 38.8, 0, 30.8, 0, 0], ['crate', 37.4, 0, 22, 0.1, 0], ['trash', 38.8, 0, 6, 0, 2],
    ['barrel', 27.5, 0, -5.4, 0, 0], ['scrate', 17, 0, -7, 0.2, 1], ['tires', 33.4, 0, -10, 0, 0, ph], ['cone', 20, 0, 1.2, 0, 0, ph], ['crate', 38.8, 0, -8, 0, 1],
  ];

  // ---------- spawns, sites, bot knowledge ----------
  W.teamSpawns.A = [[-33, 0, 27, 0], [-29, 0, 28, 0], [-25, 0, 26.5, 0], [-21, 0, 28, 0.3], [-31, 0, 21, 0], [-26, 0, 20.5, 0.2], [-20.5, 0, 22.5, 0.5]];
  W.teamSpawns.D = [[-4, 0, -27, Math.PI], [0, 0, -29.5, Math.PI], [4, 0, -26, Math.PI], [8, 0, -29.5, Math.PI], [11, 0, -26, Math.PI], [14, 0, -27, Math.PI], [2, 0, -24, Math.PI]];
  W.buyZones = { A: [-40, 14, -15, 32], D: [-14, -32, 20, -22] };
  W.sites = [
    { n: 'A', x0: -40, z0: -31.5, x1: -15, z1: -14.6, cx: -29, cy: 0, cz: -21 },
    { n: 'B', x0: 15, z0: 5, x1: 39.5, z1: 31.5, cx: 26, cy: 0, cz: 19 },
  ];
  W.dfBot = {
    A: { approach: [[[-38, 0, -11], [-36, 0, -20]], [[-16, 0, -12], [-22, 0, -20]], [[-11, 0, -24], [-20, 0, -24]]], plant: [[-31, 1.3, -28.5], [-22, 0, -22], [-33, 0, -16.5]], hold: [[-31, 1.3, -29], [-21, 0, -27], [-24.5, 0, -16]], post: [[-36, 1.3, -27], [-19.5, 0, -30], [-31, 0, -15.8], [-24, 0, -25]] },
    B: { approach: [[[11, 0, 24], [18, 0, 24]], [[19.5, 0, -1], [20, 0, 7]], [[33, 0, -1], [33, 0, 7]]], plant: [[26, 0, 12.6], [26, 0, 19], [21, 0, 25]], hold: [[29, 0.5, 29], [36.5, 0, 14], [17, 0, 7.5]], post: [[36, 0, 28], [25.5, 0, 24], [37.5, 0, 6], [16, 0, 13]] },
    mid: [[0, 0, -12], [16, 0, -18], [-1, 0, 3]],
  };
  W.spawns.push(...W.teamSpawns.A, ...W.teamSpawns.D, [-36, 0, -6, 0], [-34, 0, -28, Math.PI], [-20, 1.3, -30, Math.PI], [0, 0, -11, 0], [12, 0, 0, 0], [-1, 0, 12.2, Math.PI],
    [4, 0, 22, 0], [-8, 0, 27, 0], [22, 0, 12, 0], [36, 0, 25, Math.PI], [26, 0, -6, 0], [34, 0, -20, 0], [-36, 0, 6, Math.PI]);
  W.hotspots = W.spawns.map(s => [s[0], s[1], s[2]]).concat([[-29, 0, -21], [26, 0, 19], [0, 0, -1], [-16, 0, -12]]);
}
