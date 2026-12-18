// ============================================================
//  RECESS — kskins.js : knife finishes (animated blade shaders), unlocks, swing trails,
//  hit feedback (hit-stop, punch, blood, sparks, skin particles)
// ============================================================
// Finishes are cosmetic. Unlocked by career level (the Principal's Office unlocks everything).
// fx: trail colours [core, edge], particle colours for hits/kills, glow = blade emission strength.
const KSKINS = [
  { id: 'none', name: 'VANILLA', lv: 1, tier: 0, pat: 0, c: [0xc3ccd8, 0xf5f8fc, 0x7f8a99], fx: { trail: [0xffffff, 0x9aa4b2], hit: [], glow: 0 } },
  { id: 'web', name: 'CRIMSON WEB', lv: 3, tier: 1, pat: 1, c: [0xb3121d, 0x1a0608, 0xff4d4d], fx: { trail: [0xff3b3b, 0x7a0a10], hit: [0xff2b2b, 0x2a0508], glow: 0 } },
  { id: 'case', name: 'CASE HARDENED', lv: 5, tier: 1, pat: 2, c: [0x2b5fd9, 0xd9a83a, 0x7a8aa3], fx: { trail: [0x8fb4ff, 0xffd27a], hit: [0x5b8cff, 0xffc94a], glow: 0 } },
  { id: 'tiger', name: 'TIGER TOOTH', lv: 7, tier: 2, pat: 3, c: [0xffc21a, 0xb36a00, 0xfff2b0], fx: { trail: [0xffd23f, 0xff8a00], hit: [0xffd23f, 0xffa31a], glow: 0.15 } },
  { id: 'fade', name: 'FADE', lv: 9, tier: 2, pat: 4, c: [0xff3fc8, 0x6a3cff, 0xffc21a], fx: { trail: [0xff7ae6, 0x8f6bff], hit: [0xff4fd8, 0xb06cff, 0xffd23f], glow: 0.08 } },
  { id: 'marble', name: 'MARBLE FADE', lv: 12, tier: 3, pat: 5, c: [0xf01818, 0x1a4dff, 0xffc400], fx: { trail: [0xff5a3c, 0x3a86ff], hit: [0xff3b3b, 0x3a86ff, 0xffd23f], glow: 0.08 } },
  { id: 'sapphire', name: 'DOPPLER SAPPHIRE', lv: 15, tier: 4, pat: 6, c: [0x0a2cff, 0x00b7ff, 0x02061f], fx: { trail: [0x5ad1ff, 0x1a3cff], hit: [0x00c8ff, 0x3a5bff, 0xe0f6ff], glow: 0.55, kind: 'ice' } },
  { id: 'ruby', name: 'DOPPLER RUBY', lv: 18, tier: 4, pat: 6, c: [0xff0a2a, 0xff5a6e, 0x1f0206], fx: { trail: [0xff4060, 0xb3001e], hit: [0xff1a3c, 0xff8095, 0xffe0e6], glow: 0.55, kind: 'spark' } },
  { id: 'pearl', name: 'BLACK PEARL', lv: 21, tier: 4, pat: 6, c: [0x4b1a8f, 0x0d1e5a, 0x0b0612], fx: { trail: [0xb07cff, 0x3a2a8f], hit: [0x9b5cff, 0x2b3cff, 0xe8d8ff], glow: 0.5, kind: 'spark' } },
  { id: 'gamma', name: 'GAMMA DOPPLER', lv: 25, tier: 5, pat: 6, c: [0x00e07a, 0x00b3a7, 0x022a1c], fx: { trail: [0x4dffb0, 0x00c8a0], hit: [0x2bff9a, 0x00e0c0, 0xd8fff0], glow: 0.7, kind: 'flame' } },
  { id: 'emerald', name: 'EMERALD', lv: 30, tier: 5, pat: 7, c: [0x00ff6a, 0x00a83a, 0x01200b], fx: { trail: [0x3dff8a, 0x00ff6a], hit: [0x00ff6a, 0x7dffb0, 0xe6fff0], glow: 0.9, kind: 'flame' } },
  { id: 'inferno', name: 'INFERNO', lv: 35, tier: 6, pat: 8, c: [0xff6a00, 0xffd23f, 0x3a0500], fx: { trail: [0xffb02e, 0xff3b00], hit: [0xff8a00, 0xffd23f, 0xff3b00], glow: 1.0, kind: 'ember' } },
];
const KSK_TIER = ['#b9bec9', '#4b9dff', '#8a5cff', '#d64bff', '#ff4fd8', '#ffd23f', '#ff6a00'];
const KSK_UNI = { time: { value: 0 } };
function kskinId(s) { return KSKINS.some(k => k.id === s) ? s : 'none'; }
function kskinInfo(s) { return KSKINS.find(k => k.id === kskinId(s)); }
function kskinUnlocked(s) { const k = kskinInfo(s); return k.lv <= levelInfo().lv || (typeof ADM !== 'undefined' && ADM.unlocked); }
function myKskin() { const s = kskinId(SETTINGS.kskin); return kskinUnlocked(s) ? s : 'none'; }

// ---------- blade material: toon shading + procedural animated finish ----------
const _kskMats = {};
function kskinMat(id) {
  id = kskinId(id);
  if (_kskMats[id]) return _kskMats[id];
  const S = kskinInfo(id);
  const m = toonMat(0xffffff, { vertexColors: true });
  if (S.pat === 0) return (_kskMats[id] = m);
  const c = S.c.map(h => new THREE.Color(h));
  m.onBeforeCompile = sh => {
    sh.uniforms.kTime = KSK_UNI.time; sh.uniforms.kA = { value: c[0] }; sh.uniforms.kB = { value: c[1] }; sh.uniforms.kC = { value: c[2] };
    sh.uniforms.kGlow = { value: S.fx.glow }; sh.uniforms.kPat = { value: S.pat };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vKP; uniform float kTime; uniform vec3 kA; uniform vec3 kB; uniform vec3 kC; uniform float kGlow; uniform int kPat;
float kh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(kh(i), kh(i+vec2(1,0)), f.x), mix(kh(i+vec2(0,1)), kh(i+vec2(1,1)), f.x), f.y); }
float kf(vec2 p){ return kn(p)*0.55 + kn(p*2.03+7.1)*0.28 + kn(p*4.1+3.3)*0.17; }
vec3 kFinish(vec3 base){
  vec2 q = vec2(vKP.z * 26.0, vKP.y * 26.0 + vKP.x * 9.0);
  float L = clamp((-vKP.z - 0.06) * 5.8, 0.0, 1.0);  // 0 at the guard, 1 at the tip
  float lum = dot(base, vec3(0.333));                  // steel vs. polished edge
  vec3 col;
  if (kPat == 1) {                                     // crimson web
    float w = abs(sin(q.x * 1.7 + sin(q.y * 1.3) * 1.5)) ; float w2 = abs(sin(q.y * 2.3 + q.x * 0.4));
    col = mix(kA, kB, smoothstep(0.08, 0.0, min(w, w2)));
  } else if (kPat == 2) {                              // case hardened
    float n = kf(q * 0.6); col = mix(kA, kB, smoothstep(0.35, 0.65, n)); col = mix(col, kC, smoothstep(0.75, 0.9, kf(q * 1.3 + 4.0)) * 0.6);
  } else if (kPat == 3) {                              // tiger tooth
    float s = sin(q.x * 1.1 + sin(q.y * 2.2) * 1.4 + kf(q*0.5) * 2.0); col = mix(kA, kB, smoothstep(0.55, 0.8, s)); col = mix(col, kC, 0.25 * lum);
  } else if (kPat == 4) {                              // fade
    col = L < 0.5 ? mix(kC, kA, L * 2.0) : mix(kA, kB, (L - 0.5) * 2.0);
  } else if (kPat == 5) {                              // marble fade
    float n = smoothstep(0.28, 0.72, kf(q * 0.55 + vec2(0.0, kTime * 0.05))); col = n < 0.5 ? mix(kA, kC, smoothstep(0.2, 0.5, n)) : mix(kC, kB, smoothstep(0.5, 0.8, n));
  } else if (kPat == 6) {                              // doppler family: swirling dark marbling
    float n = kf(q * 0.5 + vec2(kTime * 0.04, 0.0)); float sw = sin(n * 9.0 + q.x * 0.3);
    col = mix(kC, kA, smoothstep(-0.3, 0.6, sw)); col = mix(col, kB, smoothstep(0.7, 1.0, n) * 0.7);
  } else if (kPat == 7) {                              // emerald: deep green glass with veins
    float n = kf(q * 0.55 + vec2(0.0, kTime * 0.06)); col = mix(kC, kA, smoothstep(0.2, 0.7, n)); col += kB * smoothstep(0.9, 0.98, abs(sin(n * 14.0))) * 0.8;
  } else {                                             // inferno: animated flames climbing the blade
    float fl = kf(vec2(vKP.y * 40.0 + vKP.x * 12.0, vKP.z * 18.0 + kTime * 2.6)); float hgt = fl - (1.0 - L) * 0.35;
    col = mix(kC, kA, smoothstep(0.15, 0.45, hgt)); col = mix(col, kB, smoothstep(0.55, 0.8, hgt));
  }
  col = mix(col, vec3(1.0), smoothstep(0.82, 0.95, lum) * 0.35);  // keep the bevelled edge readable
  // travelling glint
  float g = pow(max(0.0, sin(vKP.z * 18.0 + vKP.y * 30.0 - kTime * 3.2)), 24.0);
  return col + g * 0.55;
}`).replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 kFin = kFinish(diffuseColor.rgb); diffuseColor.rgb = kFin;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kFin * kGlow * (0.55 + 0.45 * sin(kTime * 2.0 + vKP.z * 9.0));');
  };
  m.customProgramCacheKey = () => 'kskin-' + id;
  return (_kskMats[id] = m);
}

// ---------- swing trail (first person, in the viewmodel scene) ----------
const KT = { N: 14, mesh: null, pts: [], t: 0, on: 0, col: [new THREE.Color(), new THREE.Color()], tip: new V3(), base: new V3() };
function kTrailInit() {
  if (KT.mesh) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(KT.N * 2 * 3), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(KT.N * 2 * 3), 3));
  const idx = []; for (let i = 0; i < KT.N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  KT.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false }));
  KT.mesh.frustumCulled = false; KT.mesh.renderOrder = 20; KT.mesh.visible = false;
  R.vmScene.add(KT.mesh);
}
// called when a slash starts
function kTrailStart(heavy) {
  kTrailInit();
  const S = kskinInfo(myKskin());
  KT.col[0].setHex(S.fx.trail[0]); KT.col[1].setHex(S.fx.trail[1]);
  KT.amp = S.id === 'none' ? 0.35 : 1.0;
  KT.pts.length = 0; KT.on = heavy ? 0.45 : 0.3; KT.fade = 1;
}
// blade marker points (found on the baked blade mesh of the current knife)
function kBladeMarkers(gun) {
  if (!gun || gun._kmk !== undefined) return gun && gun._kmk;
  let blade = null;
  gun.root.traverse(o => { if (!blade && o.isMesh && o.userData.gkOut && o.userData.gkOut.startsWith('blade')) blade = o; });
  if (!blade) { gun._kmk = null; return null; }
  blade.geometry.computeBoundingBox();
  const bb = blade.geometry.boundingBox, pos = blade.geometry.attributes.position;
  // tip = vertex furthest along -Z ; base = centre of the blade root
  let tz = 1e9, tip = new V3();
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) < tz) { tz = pos.getZ(i); tip.set(pos.getX(i), pos.getY(i), pos.getZ(i)); }
  const base = tip.clone().lerp(new V3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, bb.max.z), 0.55);
  const a = new THREE.Object3D(), b = new THREE.Object3D(); a.position.copy(tip); b.position.copy(base); blade.add(a); blade.add(b);
  gun._kmk = { tip: a, base: b };
  return gun._kmk;
}
function kTrailUpdate(dt) {
  KSK_UNI.time.value = now() % 1000;
  if (!KT.mesh) return;
  const mk = VM.knife && VM.holder && VM.holder.visible ? kBladeMarkers(VM.gun) : null;
  if (KT.on > 0 && mk) {
    KT.on -= dt;
    mk.tip.getWorldPosition(KT.tip); mk.base.getWorldPosition(KT.base);
    KT.pts.unshift([KT.tip.x, KT.tip.y, KT.tip.z, KT.base.x, KT.base.y, KT.base.z]);
    if (KT.pts.length > KT.N) KT.pts.length = KT.N;
  } else if (KT.pts.length) { KT.fade -= dt * 7; if (KT.fade <= 0) KT.pts.length = 0; }
  const n = KT.pts.length; KT.mesh.visible = n > 2;
  if (n < 3) return;
  const P = KT.mesh.geometry.attributes.position.array, C = KT.mesh.geometry.attributes.color.array;
  for (let i = 0; i < KT.N; i++) {
    const s = KT.pts[Math.min(i, n - 1)], k = i >= n ? 0 : Math.pow(1 - i / (n - 1), 1.6) * KT.amp * Math.max(0, KT.fade);
    P.set(s, i * 6);
    const c0 = KT.col[0], c1 = KT.col[1];
    C[i * 6] = c0.r * k; C[i * 6 + 1] = c0.g * k; C[i * 6 + 2] = c0.b * k;
    C[i * 6 + 3] = c1.r * k * 0.15; C[i * 6 + 4] = c1.g * k * 0.15; C[i * 6 + 5] = c1.b * k * 0.15;
  }
  KT.mesh.geometry.attributes.position.needsUpdate = true; KT.mesh.geometry.attributes.color.needsUpdate = true;
}

// ---------- hit feedback ----------
// skin particles at a hit point (everyone sees these on knife kills; the attacker on every hit)
function kskinHitFx(skin, x, y, z, dx, dz, big) {
  const S = kskinInfo(skin), cols = S.fx.hit; if (!cols.length) return;
  const n = big ? 46 : 18, kind = S.fx.kind;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(1.5, big ? 7 : 4.5), up = kind === 'ember' || kind === 'flame' ? rand(1.5, 5) : rand(-1, 3);
    spawnP(x + rand(-0.15, 0.15), y + rand(-0.2, 0.3), z + rand(-0.15, 0.15), Math.cos(a) * sp * 0.6 + dx * sp, up, Math.sin(a) * sp * 0.6 + dz * sp, rand(0.35, kind === 'ember' ? 1.2 : 0.8), rand(0.04, kind === 'ice' ? 0.12 : 0.09), pick(cols), kind === 'ember' || kind === 'flame' ? -3 : 9, 1.6, 2);
  }
  if (S.fx.glow > 0.4) { R.flashLight.position.set(x, y + 0.3, z); R.flashLight.color.setHex(cols[0]); R.flashLight.intensity = big ? 6 : 3; R.flashLight.distance = 6; setTimeout(() => { R.flashLight.color.setHex(0xffc870); R.flashLight.distance = 9; }, 120); }
}
// comic slash streak across the screen in the swing direction
function kSlashStreak(side, heavy, col) {
  const el = $('slashFx'); if (!el) return;
  el.style.setProperty('--a', (side > 0 ? -18 : 18) + rand(-8, 8) + 'deg');
  el.style.setProperty('--c', col || '#ffffff');
  el.className = ''; void el.offsetWidth; el.className = heavy ? 'go heavy' : 'go';
}
// local flesh hit: hit-stop, camera punch, layered sound, blood + skin fx
function kFleshHit(q, toV, heavy, kill, back) {
  const side = VM.kSide || 1, S = kskinInfo(myKskin());
  if (typeof KV !== 'undefined') KV.hold = heavy || kill ? 0.09 : 0.06;
  G.cam.kickY += side * (heavy ? 0.03 : 0.018); G.cam.kickP += heavy ? 0.022 : 0.012;
  G.cam.shake = Math.min(1, G.cam.shake + (heavy ? 0.55 : 0.35));
  const hp = new V3(q.vis.x, q.vis.y + 1.2, q.vis.z);
  const rx = Math.cos(G.me.yaw) * -side, rz = -Math.sin(G.me.yaw) * -side; // swing direction (right→left or left→right)
  Fx.blood(hp, new V3(toV.x * 0.5 + rx, 0.25, toV.z * 0.5 + rz).normalize(), heavy ? 7 : 5, heavy ? 22 : 14);
  if (kill) Fx.bloodBurst(hp, toV, 22, 6);
  kskinHitFx(myKskin(), hp.x, hp.y, hp.z, rx * 0.6, rz * 0.6, kill);
  playSfx('knife_hit', { vol: 1, rate: heavy ? 0.85 : rand(0.95, 1.1) }); playAny(['hit_body'], { vol: 0.55 });
  playSfx(pick(['flesh_hit1', 'flesh_hit2']), { vol: 0.7, rate: rand(0.9, 1.1) });
  if (kill) playSfx('gore_splat', { vol: 0.6 });
  if (back) playSfx('headshot', { vol: 0.6, rate: 0.8 });
  kSlashStreak(side, heavy || kill, S.id === 'none' ? '#ffffff' : '#' + S.fx.trail[0].toString(16).padStart(6, '0'));
}
// local miss that connects with a wall: sparks, clink, little bounce
function kWallHit(heavy) {
  const c = R.camera, f = _v1.set(0, 0, -1).applyQuaternion(c.quaternion);
  const r = rayWorld(c.position.x, c.position.y, c.position.z, f.x, f.y, f.z, heavy ? 2.4 : 2.1);
  if (!r || r.t === undefined || r.t >= (heavy ? 2.4 : 2.1)) return false;
  const x = c.position.x + f.x * r.t, y = c.position.y + f.y * r.t, z = c.position.z + f.z * r.t;
  for (let i = 0; i < 12; i++) spawnP(x - f.x * 0.05, y, z - f.z * 0.05, rand(-2.5, 2.5) - f.x * 2, rand(0.5, 3.5), rand(-2.5, 2.5) - f.z * 2, rand(0.15, 0.4), rand(0.025, 0.05), pick([0xfff1b0, 0xffd23f, 0xffffff]), 14, 1, 2);
  Fx.impact(x, y, z, r.nx, r.ny, r.nz, r.mat, true);
  playAny([r.mat === MAT.metal ? 'bi_metal' + randi(1, 3) : r.mat === MAT.wood ? 'bi_wood' + randi(1, 3) : r.mat === MAT.dirt ? 'bi_dirt' + randi(1, 2) : 'bi_stone' + randi(1, 3), 'impact_concrete1'], { pos: [x, y, z], vol: 0.55, rate: rand(0.85, 1.0) });
  if (typeof KV !== 'undefined') KV.hold = 0.05;
  G.cam.shake = Math.min(1, G.cam.shake + 0.15);
  return true;
}

// ============================================================
//  surface-aware footsteps (grass / wood / metal / concrete)
// ============================================================
const SURF = { grid: null, n: -1, map: '' };
function surfBuild() {
  SURF.grid = new Map(); SURF.n = World.vis.length; SURF.map = World.mapId;
  for (const b of World.vis) {
    if (b.y1 - b.y0 > 3.5 && b.y1 > 3) continue;   // tall walls/buildings are not floors
    const Bd = World.bounds, x0 = Math.max(b.x0, Bd.x0 - 2), x1 = Math.min(b.x1, Bd.x1 + 2), z0 = Math.max(b.z0, Bd.z0 - 2), z1 = Math.min(b.z1, Bd.z1 + 2);
    if (x0 > x1 || z0 > z1) continue;
    for (let i = Math.floor(x0 / 2); i <= Math.floor(x1 / 2); i++) for (let j = Math.floor(z0 / 2); j <= Math.floor(z1 / 2); j++) {
      const k = i * 4096 + j; let l = SURF.grid.get(k); if (!l) SURF.grid.set(k, l = []); l.push(b);
    }
  }
}
function floorSurface(x, y, z) {
  if (!SURF.grid || SURF.n !== World.vis.length || SURF.map !== World.mapId) surfBuild();
  const l = SURF.grid.get(Math.floor(x / 2) * 4096 + Math.floor(z / 2)); if (!l) return 'c';
  let best = null, by = -1e9;
  for (const b of l) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= y + 0.2 && b.y1 > by) { by = b.y1; best = b; }
  if (!best || y - by > 0.5) return 'c';
  const t = best.tex || '';
  return t === 'grass' ? 'g' : t === 'wood' ? 'w' : t === 'metal' ? 'm' : 'c';
}
function stepSound(x, y, z, opts) {
  const s = floorSurface(x, y, z);
  const n = s === 'g' ? 'step_grass' : s === 'w' ? 'step_wood' : s === 'm' ? 'step_metal' : 'footstep';
  return playAny([n + randi(1, 4), 'footstep' + randi(1, 4)], opts);
}
