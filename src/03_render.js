// ============================================================
//  RECESS — render.js : renderer, toon materials, textures, map mesh, sky
//  Look: hand-painted cartoon textures, toon ramp with warm key / cool fill,
//  ink outlines on the world (inverted hulls + per-face crease lines), fake AO,
//  graffiti atlas decals, painted clouds.
// ============================================================
const R = {
  renderer: null, scene: null, camera: null, vmScene: null, vmCamera: null,
  sun: null, hemi: null, flashLight: null, toonGrad: null, tex: {}, mats: {},
  quality: 'medium', shadows: false, scaleCur: 1,
};

function makeCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function canvasTex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
function noiseFill(g, w, h, lo, hi, step = 1) {
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { const v = Math.floor(rand(lo, hi)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, step, step); }
}

function initTextures() {
  // painted surface textures (grey-scale, tinted by vertex colour). Keys are stable: maps pick them by name.
  let seed = 11;
  for (const k in TEX_PAINTERS) {
    const [sz] = TEX_DEF[k]; const rng = mkRng(seed += 101);
    R.tex[k] = canvasTex(makeCanvas(sz, sz, (g, w, h) => TEX_PAINTERS[k](g, w, h, rng)));
  }
  R.tex.water = canvasTex(makeCanvas(128, 128, (g, w, h) => {
    const rng = mkRng(77); g.fillStyle = gv(232); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const x = rng() * w, y = rng() * h, l = 8 + rng() * 14; wrap9(w, h, x, y, (px, py) => { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l / 2, py - 4, px + l, py); g.stroke(); }); }
  }));
  TEX_SCALE.water = 0.4;
  // soft round blob (decals, shadows, particles)
  R.tex.blob = canvasTex(makeCanvas(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }), false);
  // splat decal
  R.tex.splat = canvasTex(makeCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(64, 64, 30, 0, TAU); g.fill();
    for (let i = 0; i < 14; i++) { const a = rand(0, TAU), d = rand(26, 54), r = rand(4, 13); g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, TAU); g.fill(); g.lineWidth = r * 0.8; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.stroke(); }
  }), false);
  // bullet hole (cartoon: dark core + light chipped rim)
  R.tex.hole = canvasTex(makeCanvas(32, 32, (g, w, h) => {
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 9 : 13; g.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } g.fill();
    g.fillStyle = 'rgba(20,18,24,0.95)'; g.beginPath(); g.arc(16, 16, 6.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,1)'; g.beginPath(); g.arc(16.5, 16.5, 4, 0, TAU); g.fill();
  }), false);
  // muzzle flash star
  R.tex.flash = canvasTex(makeCanvas(128, 128, (g, w, h) => {
    g.translate(64, 64);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 60); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,220,120,0.95)'); gr.addColorStop(0.6, 'rgba(255,140,40,0.5)'); gr.addColorStop(1, 'rgba(255,100,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 22 : rand(48, 62); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill();
  }), false);
  // toon ramp (indexed by dotNL*0.5+0.5): back side 0 (same as cast shadow), a narrow
  // terminator band, a mid band and full light. Fill light comes from ambient + hemisphere.
  const N = 32, data = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const d = (i + 0.5) / N * 2 - 1; const v = d < 0 ? 0 : d < 0.1 ? 120 : d < 0.33 ? 205 : 255; data.set([v, v, v, 255], i * 4); }
  R.toonGrad = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  R.toonGrad.minFilter = R.toonGrad.magFilter = THREE.NearestFilter; R.toonGrad.needsUpdate = true;
}

// ------------------------------------------------------------
//  materials: toon (+rim, grade), ink-world toon (+crease lines, AO), hull outline
// ------------------------------------------------------------
const LOOK = {
  uRim: { value: new THREE.Color(0xbcd8ff) }, uRimI: { value: 0.18 }, uSat: { value: 1.06 }, uTint: { value: new THREE.Color(1, 1, 1) },
  uInkW: { value: 0.95 }, uInkOn: { value: 1 }, uAOMin: { value: 0.66 }, uAOH: { value: 0.75 }, uInkCol: { value: new THREE.Color(0x1b1a22) },
  uBounce: { value: new THREE.Color(0.3, 0.27, 0.22) }, uOlA: { value: 1.5 }, uOlB: { value: 0.55 }, uOlMax: { value: 0.16 }, uPxK: { value: 0.0013 }, uOlN: { value: 6 }, uOlF: { value: 55 },
};
const GRADE_GLSL = 'float _gl = dot(outgoingLight, vec3(0.299, 0.587, 0.114)); outgoingLight = mix(vec3(_gl), outgoingLight, uSat) * uTint;';
function patchToon(sh, mode) {
  for (const k of ['uRim', 'uRimI', 'uSat', 'uTint']) sh.uniforms[k] = LOOK[k];
  let pars = 'uniform vec3 uRim; uniform float uRimI; uniform float uSat; uniform vec3 uTint;\n', body;
  if (mode === 'ink') {
    for (const k of ['uInkW', 'uInkOn', 'uAOMin', 'uAOH', 'uInkCol', 'uBounce']) sh.uniforms[k] = LOOK[k];
    pars += 'uniform float uInkW; uniform float uInkOn; uniform float uAOMin; uniform float uAOH; uniform vec3 uInkCol; uniform vec3 uBounce; varying vec4 vInk; varying float vInkAO;\n';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 inkE; attribute float inkAO; varying vec4 vInk; varying float vInkAO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvInk = inkE; vInkAO = inkAO;');
    body = `float _m = min(min(vInk.x, vInk.y), min(vInk.z, vInk.w));
      float _px = _m / max(fwidth(_m), 1e-5);
      float _ink = (1.0 - smoothstep(uInkW - 0.6, uInkW + 0.6, _px)) * (1.0 - smoothstep(0.045, 0.1, _m)) * uInkOn * (1.0 - 0.75 * smoothstep(18.0, 60.0, length(vViewPosition)));
      outgoingLight += diffuseColor.rgb * uBounce * max(-inverseTransformDirection(normal, viewMatrix).y, 0.0);
      outgoingLight *= mix(uAOMin, 1.0, smoothstep(0.0, uAOH, vInkAO));
      outgoingLight = mix(outgoingLight, outgoingLight * 0.2 + uInkCol * 0.25, _ink * 0.9);`;
  } else if (mode === 'flat') {
    body = '';
  } else {
    body = `float _fr = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += uRim * uRimI * (diffuseColor.rgb * 0.6 + 0.4) * _fr * _fr * _fr;`;
  }
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + pars)
    .replace('#include <output_fragment>', body + '\n' + GRADE_GLSL + '\n#include <output_fragment>');
}
const _patchRim = sh => patchToon(sh, 'rim');
const _patchInk = sh => patchToon(sh, 'ink');
const _patchFlat = sh => patchToon(sh, 'flat');
function toonMat(color, opts = {}) {
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: R.toonGrad }, opts));
  m.onBeforeCompile = _patchRim; m.customProgramCacheKey = () => 'rim';
  return m;
}
// world material: crease ink lines + fake AO (geometry must carry inkE/inkAO, see GeoBuilder ink mode)
function inkMat(map, opts = {}) {
  const m = new THREE.MeshToonMaterial(Object.assign({ color: 0xffffff, gradientMap: R.toonGrad, vertexColors: true, map }, opts));
  m.onBeforeCompile = _patchInk; m.customProgramCacheKey = () => 'ink'; m.extensions = { derivatives: true };
  return m;
}
// lit world material without lines (decals, graffiti)
function flatToonMat(opts = {}) {
  const m = new THREE.MeshToonMaterial(Object.assign({ color: 0xffffff, gradientMap: R.toonGrad }, opts));
  m.onBeforeCompile = _patchFlat; m.customProgramCacheKey = () => 'flat';
  return m;
}
// inverted-hull outline: back faces pushed out along `olPush` by a depth-scaled thickness
function hullMat() {
  if (R.mats.hull) return R.mats.hull;
  const m = new THREE.MeshBasicMaterial({ color: 0x1b1a22, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    for (const k of ['uOlA', 'uOlB', 'uOlMax', 'uPxK', 'uOlN', 'uOlF']) sh.uniforms[k] = LOOK[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + OL_GLSL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + OL_PUSH);
  };
  m.customProgramCacheKey = () => 'hull2';
  return (R.mats.hull = m);
}
// character outlines: same inverted-hull shader, chunkier up close (matches the old fixed 0.0225 m shell)
// thickness in screen pixels: uOlA px up close fading to uOlB px between uOlN and uOlF metres
const OL_GLSL = 'attribute vec3 olPush; uniform float uOlA; uniform float uOlB; uniform float uOlMax; uniform float uPxK; uniform float uOlN; uniform float uOlF;';
const OL_PUSH = 'vec4 _mv0 = modelViewMatrix * vec4(transformed, 1.0); float _od = max(-_mv0.z, 0.05); float _opx = mix(uOlA, uOlB, smoothstep(uOlN, uOlF, _od)); transformed += olPush * min(_od * uPxK * _opx, uOlMax);';
const LOOK_CHAR = { uOlA: { value: 2.0 }, uOlB: { value: 0.6 }, uOlMax: { value: 0.12 }, uPxK: LOOK.uPxK, uOlN: { value: 4 }, uOlF: { value: 38 } };
function hullMatChar() {
  if (R.mats.hullChar) return R.mats.hullChar;
  const m = new THREE.MeshBasicMaterial({ color: 0x15161b, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    for (const k of ['uOlA', 'uOlB', 'uOlMax', 'uPxK', 'uOlN', 'uOlF']) sh.uniforms[k] = LOOK_CHAR[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + OL_GLSL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + OL_PUSH);
  };
  m.customProgramCacheKey = () => 'hullChar2';
  return (R.mats.hullChar = m);
}
function hullMesh(hb) {
  const g = hb.hullGeometry(); if (!g) return null;
  const m = new THREE.Mesh(g, hullMat());
  m.matrixAutoUpdate = false; m.updateMatrix(); m.renderOrder = 1; m.userData.hull = true; m.visible = R.quality !== 'low' && SETTINGS.outlines !== false;
  m.visible = R.quality !== 'low';
  return m;
}

function initRenderer() {
  const canvas = $('c');
  const q = SETTINGS.quality === 'auto' ? 'medium' : SETTINGS.quality;
  R.quality = q;
  R.renderer = new THREE.WebGLRenderer({ canvas, antialias: q !== 'low', powerPreference: 'high-performance', stencil: false });
  R.renderer.autoClear = false;
  R.renderer.setClearColor(0x9fd3f5);
  R.scene = new THREE.Scene();
  R.camera = new THREE.PerspectiveCamera(SETTINGS.fov, innerWidth / innerHeight, 0.05, 600);
  R.camera.rotation.order = 'YXZ';
  R.scene.add(R.camera);
  R.vmScene = new THREE.Scene();
  R.vmCamera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.01, 10);
  R.scene.fog = new THREE.Fog(0xcfe6f5, 60, 220);

  R.amb = new THREE.AmbientLight(0x8aa2c8, 0.4);
  R.scene.add(R.amb);
  R.hemi = new THREE.HemisphereLight(0xd2e8ff, 0xb79c76, 0.34);
  R.scene.add(R.hemi);
  R.sun = new THREE.DirectionalLight(0xffeccc, 0.56);
  R.sun.position.set(-30, 60, 40);
  R.scene.add(R.sun); R.scene.add(R.sun.target);
  R.flashLight = new THREE.PointLight(0xffc870, 0, 9, 2);
  R.scene.add(R.flashLight);
  // viewmodel lights (follow the atmosphere colours, a touch brighter)
  R.vmAmb = new THREE.AmbientLight(0x8aa2c8, 0.48); R.vmScene.add(R.vmAmb);
  R.vmHemi = new THREE.HemisphereLight(0xf0f6ff, 0x6d6352, 0.36); R.vmScene.add(R.vmHemi);
  R.vmSun = new THREE.DirectionalLight(0xfff2dc, 0.56); R.vmSun.position.set(-0.5, 1, 0.6); R.vmScene.add(R.vmSun);
  R.vmFlash = new THREE.PointLight(0xffc870, 0, 3, 2); R.vmFlash.position.set(0.1, 0, -0.6); R.vmScene.add(R.vmFlash);

  applyQuality();
  addEventListener('resize', onResize);
  onResize();
}
function applyQuality() {
  const q = R.quality;
  R.shadows = q !== 'low';
  R.renderer.shadowMap.enabled = R.shadows;
  R.renderer.shadowMap.type = THREE.PCFShadowMap;
  R.sun.castShadow = R.shadows;
  if (R.shadows) {
    const sz = q === 'high' ? 2048 : 1024;
    R.sun.shadow.mapSize.set(sz, sz);
    const c = R.sun.shadow.camera; const ext = q === 'high' ? 55 : 42;
    c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 170;
    R.sun.shadow.bias = -0.0005; R.sun.shadow.normalBias = 0.035;
    if (R.sun.shadow.map) { R.sun.shadow.map.dispose(); R.sun.shadow.map = null; }
  }
  // outlines: hull meshes off on low; crease lines stay (they are almost free)
  R.scene.traverse(o => { if (o.userData && (o.userData.hull || o.userData.aoSkirt)) o.visible = q !== 'low' && (!o.userData.hull || SETTINGS.outlines !== false); });
  R.scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } });
  onResize();
}
function onResize() {
  if (!R.renderer) return;
  const base = Math.min(devicePixelRatio || 1, R.quality === 'high' ? 1.5 : 1);
  R.scaleCur = base * SETTINGS.renderScale * (R.autoScale || 1);
  R.renderer.setPixelRatio(R.scaleCur);
  R.renderer.setSize(innerWidth, innerHeight, false);
  R.camera.aspect = innerWidth / innerHeight; R.camera.updateProjectionMatrix();
  R.vmCamera.aspect = innerWidth / innerHeight; R.vmCamera.updateProjectionMatrix();
  // keep crease lines ~constant on screen regardless of resolution
  LOOK.uInkW.value = clamp(1.2 * innerHeight * R.scaleCur / 1080, 0.75, 2.2);
}

// ------------------------------------------------------------
//  merged geometry builder
//  new GeoBuilder()            -> position/normal/color/uv
//  new GeoBuilder({ink:true})  -> + inkE (distances to the 4 face edges, metres) + inkAO (height above contact)
//  any builder can also collect an outline hull (hp/hn) via hullQuad/hullInto -> hullMesh(builder)
// ------------------------------------------------------------
const INK_NONE = [1e3, 1e3, 1e3, 1e3];
class GeoBuilder {
  constructor(o) { this.p = []; this.n = []; this.c = []; this.uv = []; this.ink = !!(o && o.ink); if (this.ink) { this.e = []; this.ao = []; } this.hp = []; this.hn = []; }
  quad(a, b, c, d, n, col, uvs, ink, ao) {
    // a,b,c,d counter-clockwise looking at face
    const P = this.p, N = this.n, C = this.c, U = this.uv;
    for (const [v, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) {
      P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]);
      const cc = Array.isArray(col[0]) ? col[k] : col; C.push(cc[0], cc[1], cc[2]);
      U.push(uvs[k][0], uvs[k][1]);
      if (this.ink) { const e = ink ? ink[k] : INK_NONE; this.e.push(e[0], e[1], e[2], e[3]); this.ao.push(ao ? ao[k] : 1e3); }
    }
  }
  tri(a, b, c, n, col, uvs) {
    for (const [v, k] of [[a, 0], [b, 1], [c, 2]]) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); this.uv.push(uvs[k][0], uvs[k][1]); if (this.ink) { this.e.push(1e3, 1e3, 1e3, 1e3); this.ao.push(1e3); } }
  }
  // hull quad: 4 corners + per-corner push vectors (rendered back-faced, winding irrelevant)
  hullQuad(a, b, c, d, pa, pb, pc, pd) {
    for (const [v, q] of [[a, pa], [b, pb], [c, pc], [a, pa], [c, pc], [d, pd]]) { this.hp.push(v[0], v[1], v[2]); this.hn.push(q[0], q[1], q[2]); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.ink) { g.setAttribute('inkE', new THREE.Float32BufferAttribute(this.e, 4)); g.setAttribute('inkAO', new THREE.Float32BufferAttribute(this.ao, 1)); }
    g.computeBoundingSphere();
    return g;
  }
  hullGeometry() {
    if (!this.hp.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.hp, 3));
    g.setAttribute('olPush', new THREE.Float32BufferAttribute(this.hn, 3));
    g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius += 0.5;
    return g;
  }
}
function colArr(hex, mul = 1) { return [((hex >> 16) & 255) / 255 * mul, ((hex >> 8) & 255) / 255 * mul, (hex & 255) / 255 * mul]; }
const TEX_SCALE = { plain: 0.5, grass: 0.12, brick: 0.5, metal: 0.8, wood: 0.9 };
for (const k in TEX_DEF) TEX_SCALE[k] = TEX_DEF[k][1];

// ---------- face analysis for ink lines / hull / AO (built per map) ----------
let _inkCtx = null;
const _AX = [['x0', 'x1'], ['y0', 'y1'], ['z0', 'z1']];
const bmin = (b, a) => b[_AX[a][0]], bmax = (b, a) => b[_AX[a][1]];
const planeKey = (a, s, c) => a * 2 + (s > 0 ? 1 : 0) + ':' + Math.round(c * 200);
function inkPrepare(boxes) {
  const planes = new Map(), cell = 4, grid = new Map();
  for (const b of boxes) {
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const k = planeKey(a, s, s > 0 ? bmax(b, a) : bmin(b, a)); let l = planes.get(k); if (!l) planes.set(k, l = []); l.push(b);
    }
    if (b.y1 - b.y0 <= 0.03) continue;
    const i0 = Math.floor(b.x0 / cell), i1 = Math.floor(b.x1 / cell), j0 = Math.floor(b.z0 / cell), j1 = Math.floor(b.z1 / cell);
    if ((i1 - i0) * (j1 - j0) > 900) continue; // ground slabs: handled by the y<0 rule
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 4096 + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(b); }
  }
  _inkCtx = { planes, grid, cell };
}
function inkPointSolid(x, y, z, self) {
  if (y < -0.001 && y > -1) return true; // ground
  const c = _inkCtx, l = c.grid.get(Math.floor(x / c.cell) * 4096 + Math.floor(z / c.cell));
  if (!l) return false;
  const e = 0.002;
  for (const b of l) if (b !== self && x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e) return true;
  return false;
}
// how many of 9 samples just outside a box side are filled by other boxes
function sideCover(b, a, s) {
  const u = (a + 1) % 3, v = (a + 2) % 3, c = s > 0 ? bmax(b, a) + 0.02 : bmin(b, a) - 0.02;
  let n = 0; const p = [0, 0, 0];
  for (const fu of [0.12, 0.5, 0.88]) for (const fv of [0.12, 0.5, 0.88]) {
    p[a] = c; p[u] = bmin(b, u) + (bmax(b, u) - bmin(b, u)) * fu; p[v] = bmin(b, v) + (bmax(b, v) - bmin(b, v)) * fv;
    if (inkPointSolid(p[0], p[1], p[2], b)) n++;
  }
  return n;
}
// is the in-plane edge (axis e, side se) of face (a,s) continued by a coplanar neighbour face?
function edgeHidden(b, a, s, e, se) {
  const l = _inkCtx.planes.get(planeKey(a, s, s > 0 ? bmax(b, a) : bmin(b, a))); if (!l || l.length < 2) return false;
  const o = 3 - a - e, ce = se > 0 ? bmax(b, e) + 0.02 : bmin(b, e) - 0.02;
  let n = 0;
  for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const po = bmin(b, o) + (bmax(b, o) - bmin(b, o)) * f;
    for (const b2 of l) if (b2 !== b && ce >= bmin(b2, e) - 0.003 && ce <= bmax(b2, e) + 0.003 && po >= bmin(b2, o) - 0.003 && po <= bmax(b2, o) + 0.003) { n++; break; }
  }
  return n >= 3;
}

function addBoxToBuilder(gb, b, hb) {
  const { x0, y0, z0, x1, y1, z1 } = b;
  const ts = TEX_SCALE[b.tex] || 0.5;
  const jit = 1 + ((Math.sin(x0 * 12.9898 + z0 * 78.233 + y0 * 3.1) * 43758.5453) % 1) * 0.05;
  const side = colArr(b.col, jit), top = colArr(b.top, jit);
  const flat = (y1 - y0) < 0.08;                         // floor paint / decals: no lines, no AO
  const useInk = gb.ink && _inkCtx && !flat && y1 > 0.001;
  const cov = [0, 0, 0, 0, 0, 0];                        // -x,+x,-y,+y,-z,+z
  if (useInk) for (let a = 0; a < 3; a++) for (const s of [-1, 1]) cov[a * 2 + (s > 0 ? 1 : 0)] = sideCover(b, a, s);
  const buried = (a, s) => useInk && cov[a * 2 + (s > 0 ? 1 : 0)] >= 9;
  const grounded = useInk && (y0 <= 0.01 || cov[2] >= 5);
  const aoMul = !gb.ink && b.ao && (y1 - y0) > 0.3 ? 0.72 : 1;
  const sideB = side.map(v => v * aoMul);
  const sc = [sideB, sideB, side, side]; // bottom-left, bottom-right, top-right, top-left
  // per-face ink distances: corners a,b,c,d; edges ab(bottom) bc(right) cd(top) da(left); u: axis a->b (dir su), v: axis b->c
  const faceInk = (a, s, u, su, v) => {
    if (!useInk) return null;
    const W = bmax(b, u) - bmin(b, u), Hh = bmax(b, v) - bmin(b, v);
    const hb0 = edgeHidden(b, a, s, v, -1) ? 1e3 : 0, ht = edgeHidden(b, a, s, v, 1) ? 1e3 : 0;
    const hl = edgeHidden(b, a, s, u, -su) ? 1e3 : 0, hr = edgeHidden(b, a, s, u, su) ? 1e3 : 0;
    return [[hl, W + hr, hb0, Hh + ht], [W + hl, hr, hb0, Hh + ht], [W + hl, hr, Hh + hb0, ht], [hl, W + hr, Hh + hb0, ht]];
  };
  const H = y1 - y0, aoV = grounded ? [0, 0, H, H] : null;
  if (!buried(2, 1)) gb.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], sc, [[x0 * ts, y0 * ts], [x1 * ts, y0 * ts], [x1 * ts, y1 * ts], [x0 * ts, y1 * ts]], faceInk(2, 1, 0, 1, 1), aoV);
  if (!buried(2, -1)) gb.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], sc, [[-x1 * ts, y0 * ts], [-x0 * ts, y0 * ts], [-x0 * ts, y1 * ts], [-x1 * ts, y1 * ts]], faceInk(2, -1, 0, -1, 1), aoV);
  if (!buried(0, 1)) gb.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], sc, [[-z1 * ts, y0 * ts], [-z0 * ts, y0 * ts], [-z0 * ts, y1 * ts], [-z1 * ts, y1 * ts]], faceInk(0, 1, 2, -1, 1), aoV);
  if (!buried(0, -1)) gb.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], sc, [[z0 * ts, y0 * ts], [z1 * ts, y0 * ts], [z1 * ts, y1 * ts], [z0 * ts, y1 * ts]], faceInk(0, -1, 2, 1, 1), aoV);
  // top (a->b along +x, b->c along -z)
  if (!buried(1, 1)) {
    let ti = null;
    if (useInk) {
      const W = x1 - x0, D = z1 - z0;
      const hl = edgeHidden(b, 1, 1, 0, -1) ? 1e3 : 0, hr = edgeHidden(b, 1, 1, 0, 1) ? 1e3 : 0, hn = edgeHidden(b, 1, 1, 2, 1) ? 1e3 : 0, hf = edgeHidden(b, 1, 1, 2, -1) ? 1e3 : 0;
      ti = [[hl, W + hr, hn, D + hf], [W + hl, hr, hn, D + hf], [W + hl, hr, D + hn, hf], [hl, W + hr, D + hn, hf]];
    }
    gb.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top, [[x0 * ts, z1 * ts], [x1 * ts, z1 * ts], [x1 * ts, z0 * ts], [x0 * ts, z0 * ts]], ti, null);
  }
  // bottom (only if floating)
  if (y0 > 0.05 && !buried(1, -1)) {
    // big overhead slabs read as light ceilings, small undersides as dark
    const ceil = y0 > 2 && (x1 - x0) * (z1 - z0) > 3, cc = colArr(b.col, 0.6), cl = ceil ? cc.map((v, i) => v * 0.4 / 0.6 + [0.95, 0.93, 0.88][i] * 0.6) : cc;
    gb.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], cl, [[x0 * ts, z0 * ts], [x1 * ts, z0 * ts], [x1 * ts, z1 * ts], [x0 * ts, z1 * ts]]);
  }
  // outline hull (sides touching neighbours are not pushed -> no seams/fins)
  if (hb && useInk && !b.noOutline && (x1 - x0) < 120) {
    const px = [cov[0] >= 3 ? 0 : -1, cov[1] >= 3 ? 0 : 1], py = [cov[2] >= 3 || y0 <= 0.01 ? 0 : -1, cov[3] >= 3 ? 0 : 1], pz = [cov[4] >= 3 ? 0 : -1, cov[5] >= 3 ? 0 : 1];
    const V = (i, j, k) => [[i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], [px[i], py[j], pz[k]]];
    const F = (A, B, C, D) => hb.hullQuad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]);
    if (pz[1]) F(V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1));
    if (pz[0]) F(V(1, 0, 0), V(0, 0, 0), V(0, 1, 0), V(1, 1, 0));
    if (px[1]) F(V(1, 0, 1), V(1, 0, 0), V(1, 1, 0), V(1, 1, 1));
    if (px[0]) F(V(0, 0, 0), V(0, 0, 1), V(0, 1, 1), V(0, 1, 0));
    if (py[1]) F(V(0, 1, 1), V(1, 1, 1), V(1, 1, 0), V(0, 1, 0));
    if (py[0]) F(V(0, 0, 0), V(1, 0, 0), V(1, 0, 1), V(0, 0, 1));
  }
  // floor contact shadow skirt
  if (useInk && grounded && R._aoGB && H > 0.3 && !b.noOutline) aoSkirt(b, cov);
}
// multiply-blended soft dark strips on the floor around grounded boxes (fake AO)
function aoSkirt(b, cov) {
  const gb = R._aoGB, y = b.y0 + 0.05, r = Math.min(0.8, 0.35 + (b.y1 - b.y0) * 0.12), k0 = colArr(0xffffff, 0.64), k1 = colArr(0xffffff, 0.87), k2 = colArr(0xffffff, 1);
  const { x0, z0, x1, z1 } = b, up = [0, 1, 0], uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const strip = (ax, az, bx, bz, nx, nz) => {
    const m = r * 0.4;
    gb.quad([ax, y, az], [ax + nx * m, y, az + nz * m], [bx + nx * m, y, bz + nz * m], [bx, y, bz], up, [k0, k1, k1, k0], uv);
    gb.quad([ax + nx * m, y, az + nz * m], [ax + nx * r, y, az + nz * r], [bx + nx * r, y, bz + nz * r], [bx + nx * m, y, bz + nz * m], up, [k1, k2, k2, k1], uv);
  };
  if (cov[5] < 5 && x1 - x0 > 0.2) strip(x0, z1, x1, z1, 0, 1);
  if (cov[4] < 5 && x1 - x0 > 0.2) strip(x0, z0, x1, z0, 0, -1);
  if (cov[1] < 5 && z1 - z0 > 0.2) strip(x1, z0, x1, z1, 1, 0);
  if (cov[0] < 5 && z1 - z0 > 0.2) strip(x0, z0, x0, z1, -1, 0);
}
function addRampToBuilder(gb, r, hb) {
  const ts = TEX_SCALE[r.tex] || 0.5;
  if (r.steps) {
    // visual staircase made of boxes; collision stays a smooth ramp
    const rise = Math.max(r.h0, r.h1), n = Math.max(2, Math.round(rise / 0.3));
    for (let i = 0; i < n; i++) {
      const hTop = rise * (i + 1) / n;
      const f0 = i / n; // from this step toward high end
      let bx0 = r.x0, bx1 = r.x1, bz0 = r.z0, bz1 = r.z1;
      if (r.axis === 'x') { const L = r.x1 - r.x0; if (r.dir > 0) bx0 = r.x0 + L * f0; else bx1 = r.x1 - L * f0; }
      else { const L = r.z1 - r.z0; if (r.dir > 0) bz0 = r.z0 + L * f0; else bz1 = r.z1 - L * f0; }
      addBoxToBuilder(gb, { x0: bx0, y0: r.yb + rise * i / n, z0: bz0, x1: bx1, y1: r.yb + hTop, z1: bz1, col: r.col, top: r.top, tex: r.tex, ao: false, noOutline: true }, null);
    }
    if (hb && gb.ink) rampHull(hb, r);
    return;
  }
  const c = colArr(r.col), ct = colArr(r.top), cd = colArr(r.col, 0.85);
  const { x0, z0, x1, z1, yb, h0, h1 } = r;
  if (r.axis === 'x') {
    const k = (h1 - h0) / (x1 - x0), L = Math.hypot(k, 1), n = [-k / L, 1 / L, 0], D = z1 - z0;
    gb.quad([x0, h0, z1], [x1, h1, z1], [x1, h1, z0], [x0, h0, z0], n, ct, [[x0 * ts, z1 * ts], [x1 * ts, z1 * ts], [x1 * ts, z0 * ts], [x0 * ts, z0 * ts]], gb.ink ? [[1e3, 1e3, 0, D], [1e3, 1e3, 0, D], [1e3, 1e3, D, 0], [1e3, 1e3, D, 0]] : null);
    gb.quad([x0, yb, z1], [x1, yb, z1], [x1, h1, z1], [x0, h0, z1], [0, 0, 1], cd, [[x0 * ts, 0], [x1 * ts, 0], [x1 * ts, h1 * ts], [x0 * ts, h0 * ts]]);
    gb.quad([x1, yb, z0], [x0, yb, z0], [x0, h0, z0], [x1, h1, z0], [0, 0, -1], cd, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (h1 > 0.01) gb.quad([x1, yb, z1], [x1, yb, z0], [x1, h1, z0], [x1, h1, z1], [1, 0, 0], c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (h0 > 0.01) gb.quad([x0, yb, z0], [x0, yb, z1], [x0, h0, z1], [x0, h0, z0], [-1, 0, 0], c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  } else {
    const k = (h1 - h0) / (z1 - z0), L = Math.hypot(k, 1), n = [0, 1 / L, -k / L], W = x1 - x0;
    gb.quad([x0, h1, z1], [x1, h1, z1], [x1, h0, z0], [x0, h0, z0], n, ct, [[x0 * ts, z1 * ts], [x1 * ts, z1 * ts], [x1 * ts, z0 * ts], [x0 * ts, z0 * ts]], gb.ink ? [[0, W, 1e3, 1e3], [W, 0, 1e3, 1e3], [W, 0, 1e3, 1e3], [0, W, 1e3, 1e3]] : null);
    gb.quad([x1, yb, z1], [x1, yb, z0], [x1, h0, z0], [x1, h1, z1], [1, 0, 0], cd, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    gb.quad([x0, yb, z0], [x0, yb, z1], [x0, h1, z1], [x0, h0, z0], [-1, 0, 0], cd, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (h1 > 0.01) gb.quad([x0, yb, z1], [x1, yb, z1], [x1, h1, z1], [x0, h1, z1], [0, 0, 1], c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (h0 > 0.01) gb.quad([x1, yb, z0], [x0, yb, z0], [x0, h0, z0], [x1, h0, z0], [0, 0, -1], c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  if (hb && gb.ink) rampHull(hb, r);
}
function rampHull(hb, r) {
  const { x0, z0, x1, z1, yb } = r;
  const hgt = (x, z) => yb + Math.max(0.001, r.axis === 'x' ? (x === x0 ? r.h0 : r.h1) : (z === z0 ? r.h0 : r.h1));
  const V = (i, j, k) => { const x = i ? x1 : x0, z = k ? z1 : z0; return [[x, j ? hgt(x, z) : yb, z], [i ? 1 : -1, j ? 1 : 0, k ? 1 : -1]]; };
  const F = (A, B, C, D) => hb.hullQuad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]);
  F(V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1)); F(V(1, 0, 0), V(0, 0, 0), V(0, 1, 0), V(1, 1, 0));
  F(V(1, 0, 1), V(1, 0, 0), V(1, 1, 0), V(1, 1, 1)); F(V(0, 0, 0), V(0, 0, 1), V(0, 1, 1), V(0, 1, 0));
  F(V(0, 1, 1), V(1, 1, 1), V(1, 1, 0), V(0, 1, 0));
}

function buildMapMeshes() { buildMapRender(); buildScenery(); buildSky(); }
function disposeTree(root) {
  // shared/cached materials must survive a map rebuild; everything else built for this map goes
  const keep = new Set(Object.values(R.mats || {}));
  if (typeof _matCache !== 'undefined') for (const k in _matCache) keep.add(_matCache[k]);
  if (typeof GK !== 'undefined' && GK.mats) for (const k in GK.mats) keep.add(GK.mats[k]);
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh && o.dispose) o.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { if (m.map && o.userData.ownTex) m.map.dispose(); if (!keep.has(m) && !m.userData.shared) m.dispose(); }
  });
}
// (re)build everything that belongs to the current map
function buildMapRender() {
  if (R.mapGroup) { R.scene.remove(R.mapGroup); disposeTree(R.mapGroup); }
  const groups = {}, hb = new GeoBuilder();
  const get = k => groups[k] || (groups[k] = new GeoBuilder({ ink: true }));
  R._aoGB = new GeoBuilder();
  inkPrepare(World.vis);
  for (const b of World.vis) addBoxToBuilder(get(b.tex), b, hb);
  for (const r of World.visRamps) addRampToBuilder(get(r.tex), r, hb);
  const root = new THREE.Group();
  for (const k in groups) {
    const mk = 'map_' + k;
    const mat = R.mats[mk] || (R.mats[mk] = k === 'glow' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : inkMat(R.tex[k] || R.tex.plain));
    const m = new THREE.Mesh(groups[k].geometry(), mat);
    m.receiveShadow = k !== 'glow'; m.castShadow = k !== 'grass' && k !== 'glow';
    m.matrixAutoUpdate = false; m.updateMatrix();
    root.add(m);
  }
  const hm = hullMesh(hb); if (hm) root.add(hm);
  if (R._aoGB.p.length) {
    const aoMat = R.mats.ao || (R.mats.ao = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    const am = new THREE.Mesh(R._aoGB.geometry(), aoMat); am.matrixAutoUpdate = false; am.updateMatrix(); am.renderOrder = 0; am.userData.aoSkirt = true; am.visible = R.quality !== 'low'; root.add(am);
  }
  R._aoGB = null; _inkCtx = null;
  R.scene.add(root);
  R.mapGroup = root; R.mapRoot = root;
  buildPropMeshes();
  buildMapDecor();
  mapRenderExtras(root);
}

// ------------------------------------------------------------
//  props: trees, signs, graffiti, fountain spray
// ------------------------------------------------------------
// merge a primitive into a builder (optional hb: also add its outline hull)
function mergeInto(gb, geo, matrix, hex, mul = 1, hb) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (hb) hullInto(hb, g, matrix);
  const round = geo.type === 'IcosahedronGeometry' || geo.type === 'SphereGeometry' || geo.type === 'DodecahedronGeometry';
  if (round) { const a = g.attributes.position.array, nr = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { const L = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1; nr[i] = a[i] / L; nr[i + 1] = a[i + 1] / L; nr[i + 2] = a[i + 2] / L; } g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }
  g.applyMatrix4(matrix);
  if (!round) g.computeVertexNormals();
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  const c = colArr(hex, mul);
  for (let i = 0; i < p.length; i += 3) {
    gb.p.push(p[i], p[i + 1], p[i + 2]); gb.n.push(n[i], n[i + 1], n[i + 2]);
    const sh = 1 + (Math.random() - 0.5) * 0.06;
    gb.c.push(c[0] * sh, c[1] * sh, c[2] * sh); gb.uv.push(0, 0);
    if (gb.ink) { gb.e.push(1e3, 1e3, 1e3, 1e3); gb.ao.push(1e3); }
  }
}
// outline hull for an arbitrary (non-indexed, local-space) primitive: push = normalised offset from its centre
const _hm3 = new THREE.Matrix3(), _hv = new V3(), _hp = new V3();
function hullInto(hb, g, matrix) {
  g.computeBoundingBox();
  const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const hx = Math.max(1e-4, (bb.max.x - bb.min.x) / 2), hy = Math.max(1e-4, (bb.max.y - bb.min.y) / 2), hz = Math.max(1e-4, (bb.max.z - bb.min.z) / 2);
  _hm3.setFromMatrix4(matrix);
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    _hv.set(clamp((p[i] - cx) / hx, -1, 1), clamp((p[i + 1] - cy) / hy, -1, 1), clamp((p[i + 2] - cz) / hz, -1, 1));
    _hv.applyMatrix3(_hm3);
    const L = _hv.length(); if (L > 1.75) _hv.multiplyScalar(1.75 / L);
    _hp.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(matrix);
    hb.hp.push(_hp.x, _hp.y, _hp.z); hb.hn.push(_hv.x, _hv.y, _hv.z);
  }
}
const TREE_GREENS = [[0x5fb84a, 0x7dcf55, 0x4a9e3c], [0x58b062, 0x79cc6e, 0x3f9450], [0x8cc63f, 0xa8dc5a, 0x6fa632]];
function treeInto(gb, hb, p, m4) {
  const s = p.s, rng = mkRng(hashStr(p.x + ',' + p.z)), pal = TREE_GREENS[Math.floor(rng() * 3)];
  if (p.trunk) {
    const th = p.y + 0.2;
    m4.compose(new V3(p.x, th / 2, p.z), new THREE.Quaternion(), new V3(1, 1, 1));
    mergeInto(gb, new THREE.CylinderGeometry(0.16 * s, 0.26 * s, th, 7), m4, 0x8a5a34, 1, hb);
    m4.compose(new V3(p.x, 0.1, p.z), new THREE.Quaternion(), new V3(1, 1, 1));
    mergeInto(gb, new THREE.CylinderGeometry(0.3 * s, 0.42 * s, 0.24, 7), m4, 0x7a4c2c, 1, hb);
  }
  const blobs = [[0, 0.55, 0, 1.45, 0], [0.85, 0.15, 0.3, 1.0, 2], [-0.8, 0.2, -0.35, 1.05, 2], [0.05, 1.35, 0.15, 0.95, 1], [-0.25, 0.05, 0.85, 0.95, 0], [0.35, 0.35, -0.8, 0.9, 0]];
  for (const [bx, by, bz, bs, ci] of blobs) {
    const geo = new THREE.IcosahedronGeometry(bs * s, 1);
    m4.compose(new V3(p.x + bx * s, p.y + by * s, p.z + bz * s), new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, 0)), new V3(1, 0.86, 1));
    mergeInto(gb, geo, m4, pal[ci], 1, hb);
  }
}
function bushInto(gb, hb, p, m4) {
  const s = p.s || 1, rng = mkRng(hashStr('b' + p.x + ',' + p.z)), pal = TREE_GREENS[Math.floor(rng() * 3)];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + rng(), d = i ? 0.45 * s : 0, r = (i ? 0.45 : 0.6) * s;
    m4.compose(new V3(p.x + Math.cos(a) * d, (p.y || 0) + r * 0.7, p.z + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, 0)), new V3(1, 0.8, 1));
    mergeInto(gb, new THREE.IcosahedronGeometry(r, 1), m4, pal[i % 3], 1, hb);
  }
}

// ---------- graffiti / sign / paint atlas (one texture + one draw call per map) ----------
function buildDecalAtlas(items) {
  if (!items.length) return null;
  let d = 120; const area = items.reduce((a, it) => a + it.w * it.h * (it.dens || 1) * (it.dens || 1), 0);
  const cap = 2048 * 1024 * 0.6;
  if (area * d * d > cap) d = Math.sqrt(cap / area);
  const AW = area * d * d < 1024 * 1024 * 0.5 ? 1024 : 2048, AH = 1024, pad = 6;
  let placed;
  for (let tries = 0; tries < 10; tries++) {
    placed = []; let x = 0, y = 0, rowH = 0, ok = true;
    const order = items.map((it, i) => i).sort((a, b) => items[b].h * (items[b].dens || 1) - items[a].h * (items[a].dens || 1));
    for (const i of order) {
      const it = items[i]; let w = Math.ceil(it.w * d * (it.dens || 1)), h = Math.ceil(it.h * d * (it.dens || 1));
      if (w > AW - pad * 2) { const k = (AW - pad * 2) / w; w = Math.floor(w * k); h = Math.floor(h * k); }
      if (x + w + pad * 2 > AW) { x = 0; y += rowH; rowH = 0; }
      if (y + h + pad * 2 > AH) { ok = false; break; }
      placed[i] = [x + pad, y + pad, w, h]; x += w + pad * 2; rowH = Math.max(rowH, h + pad * 2);
    }
    if (ok) break;
    d *= 0.88;
  }
  const cv = makeCanvas(AW, AH, g => {
    items.forEach((it, i) => {
      const r = placed[i]; if (!r) return;
      g.save(); g.translate(r[0], r[1]); g.beginPath(); g.rect(-pad / 2, -pad / 2, r[2] + pad, r[3] + pad); g.clip();
      try { it.draw(g, r[2], r[3], mkRng(it.seed || hashStr(JSON.stringify(it.key || i)))); } catch (e) { console.warn('graffiti', e); }
      g.restore();
      if (it.weather) weather(g, r[0], r[1], r[2], r[3], mkRng(i + 5), r[2] * r[3] / 160);
    });
  });
  const tex = canvasTex(cv, false); tex.anisotropy = 8;
  return { tex, uv: placed.map(r => r && [r[0] / AW, 1 - (r[1] + r[3]) / AH, (r[0] + r[2]) / AW, 1 - r[1] / AH]) };
}
function buildMapDecor() {
  const gb = new GeoBuilder(), hb = new GeoBuilder();
  const m4 = new THREE.Matrix4();
  const decals = []; // {w,h,draw,x,y,z,rotY,floor,op}
  for (const p of World.props) {
    if (p.type === 'tree') treeInto(gb, hb, p, m4);
    else if (p.type === 'bush') bushInto(gb, hb, p, m4);
    else if (p.type === 'sign') {
      const rotY = p.rotY ?? (p.z < 0 ? 0 : Math.PI), dx = Math.sin(rotY), dz = Math.cos(rotY);
      decals.push({ w: p.w, h: p.h, dens: 1.3, key: ['sign', p.text, p.bg, p.w, p.h], draw: (g, w, h, rng) => GRAFFITI_ART.sign(g, w, h, { text: p.text, bg: p.bg, fg: p.fg }, rng), x: p.x + dx * 0.012, y: p.y, z: p.z + dz * 0.012, rotY });
      // backing board so the sign has thickness and an outline
      m4.compose(new V3(p.x - dx * 0.025, p.y, p.z - dz * 0.025), new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), rotY), new V3(1, 1, 1));
      mergeInto(gb, new THREE.BoxGeometry(p.w + 0.12, p.h + 0.12, 0.06), m4, 0x2b2d33, 1, hb);
    } else if (p.type === 'paint') {
      // legacy painted markings -> spray-paint pieces in the atlas
      const s = p.s || 3;
      decals.push({ w: s, h: s, key: ['paint', p.text, p.color, p.fs], draw: (g, w, h, rng) => GRAFFITI_ART.paint(g, w, h, p, rng), floor: !p.wall, x: p.x, y: p.wall ? p.y : (p.y || 0) + 0.06, z: p.z, rotY: p.rotY || 0, op: p.op ?? 0.92, weather: !p.wall });
    } else if (p.type === 'graffiti') {
      const art = GRAFFITI_ART[p.art] ? p.art : 'tag';
      decals.push({ w: p.w, h: p.h, key: ['g', art, p.text, p.col, p.x, p.z], seed: p.seed, draw: (g, w, h, rng) => GRAFFITI_ART[art](g, w, h, p, rng), floor: !!p.floor, flip: !!p.flip, x: p.x, y: p.floor ? (p.y || 0) + 0.06 + (p.lift || 0) : p.y, z: p.z, rotY: p.rotY || 0, op: p.op ?? (p.floor ? 0.9 : 0.96), weather: p.weather ?? true });
    } else if (p.type === 'fountain') {
      R.fountain = p;
    }
  }
  const decor = new THREE.Mesh(gb.geometry(), PROP_MAT());
  decor.castShadow = true; decor.receiveShadow = true; decor.matrixAutoUpdate = false; decor.updateMatrix();
  R.mapGroup.add(decor);
  const hm = hullMesh(hb); if (hm) R.mapGroup.add(hm);
  // atlas decals: one merged mesh; per-quad opacity in the vertex colour alpha
  const at = buildDecalAtlas(decals);
  if (at) {
    const P = [], N = [], U = [], A = [];
    const q = new THREE.Quaternion(), qx = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2), Y = new V3(0, 1, 0);
    const mm = new THREE.Matrix4(), v = new V3(), nn = new V3();
    decals.forEach((dc, i) => {
      let uv = at.uv[i]; if (!uv) return; if (dc.flip) uv = [uv[2], uv[1], uv[0], uv[3]];
      q.setFromAxisAngle(Y, dc.rotY); if (dc.floor) q.multiply(qx);
      mm.compose(new V3(dc.x, dc.y, dc.z), q, new V3(dc.w, dc.h, 1));
      nn.set(0, 0, 1).applyQuaternion(q);
      const cs = [[-0.5, -0.5, uv[0], uv[1]], [0.5, -0.5, uv[2], uv[1]], [0.5, 0.5, uv[2], uv[3]], [-0.5, -0.5, uv[0], uv[1]], [0.5, 0.5, uv[2], uv[3]], [-0.5, 0.5, uv[0], uv[3]]];
      for (const [x, y, u, w] of cs) { v.set(x, y, 0).applyMatrix4(mm); P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); U.push(u, w); A.push(1, 1, 1, dc.op ?? 1); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(A, 4));
    g.computeBoundingSphere();
    const mat = flatToonMat({ map: at.tex, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, alphaTest: 0.02 });
    const mesh = new THREE.Mesh(g, mat); mesh.userData.ownTex = true; mesh.receiveShadow = true; mesh.renderOrder = 2;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    R.mapGroup.add(mesh); R.decalMesh = mesh;
  }
}
// distant hills, tree line and town (shared by every map)
function buildScenery() {
  const gb = new GeoBuilder(), hb = new GeoBuilder();
  const m4 = new THREE.Matrix4(), rng = mkRng(4242), rr = (a, b) => a + rng() * (b - a);
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * TAU + rr(-0.03, 0.03), d = rr(78, 108);
    const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d, s = rr(2.6, 4.6), pal = TREE_GREENS[i % 3];
    m4.compose(new V3(x, s * 0.5, z), new THREE.Quaternion(), new V3(1, 1, 1));
    mergeInto(gb, new THREE.CylinderGeometry(0.35, 0.5, s, 5), m4, 0x7a4c2c, 0.9);
    m4.compose(new V3(x, s * 1.25, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, 0)), new V3(1, 1.1, 1));
    mergeInto(gb, new THREE.IcosahedronGeometry(s * 0.8, 0), m4, pal[i % 2], 0.95, hb);
  }
  const CITY = [0xe9a86b, 0x8fb4d9, 0xf2d27a, 0xd98c8c, 0xb6a7d9, 0x9fd0b5, 0xf0eadc];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + rr(-0.05, 0.05), d = rr(130, 170);
    const w = rr(10, 22), h = rr(10, 28), col = CITY[i % CITY.length], q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), -a);
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    m4.compose(new V3(cx, h / 2, cz), q, new V3(1, 1, 1));
    mergeInto(gb, new THREE.BoxGeometry(w, h, w * 0.8), m4, col, 1, hb);
    for (let k = 1; k < h / 4; k++) { m4.compose(new V3(cx, k * 4, cz), q, new V3(1, 1, 1)); mergeInto(gb, new THREE.BoxGeometry(w + 0.2, 1.1, w * 0.8 + 0.2), m4, 0x3f5873); }
    m4.compose(new V3(cx, h + 0.4, cz), q, new V3(1, 1, 1)); mergeInto(gb, new THREE.BoxGeometry(w + 0.8, 0.8, w * 0.8 + 0.8), m4, 0xf4f1ea, 1, hb);
    if (rng() < 0.5) { m4.compose(new V3(cx + rr(-2, 2), h + 1.8, cz), q, new V3(1, 1, 1)); mergeInto(gb, new THREE.BoxGeometry(3, 2, 3), m4, 0x9aa3ad, 1, hb); }
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, d = 240;
    m4.compose(new V3(Math.cos(a) * d, -10, Math.sin(a) * d), new THREE.Quaternion(), new V3(1, 0.35, 1));
    mergeInto(gb, new THREE.IcosahedronGeometry(rr(50, 80), 1), m4, i % 2 ? 0x7fbf8f : 0x6fb07f, 1, hb);
  }
  const mesh = new THREE.Mesh(gb.geometry(), toonMat(0xffffff, { vertexColors: true }));
  mesh.castShadow = false; // always outside the shadow frustum, but one huge mesh is never culled from the shadow pass
  mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  R.scene.add(mesh); R.scenery = mesh;
  const hm = hullMesh(hb); if (hm) R.scene.add(hm); R.sceneryHull = hm;
}

function buildSky() {
  const geo = new THREE.SphereGeometry(500, 24, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x4aa3ea) }, mid: { value: new THREE.Color(0x9fd3f5) }, bot: { value: new THREE.Color(0xdcefff) }, sunDir: { value: new V3(-0.45, 0.62, 0.6).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.5, h)) : mix(mid, bot, smoothstep(0.0, -0.15, h));
        c = mix(c, mid * 1.06, (1.0 - smoothstep(0.0, 0.09, abs(h))) * 0.5);
        float s = max(dot(normalize(vP), sunDir), 0.0);
        c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.9989, 0.9992, s));
        c = mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.9968, 0.9972, s) * (1.0 - smoothstep(0.9982, 0.9985, s)) * 0.35);
        c += vec3(1.0, 0.86, 0.6) * pow(s, 24.0) * 0.22;
        gl_FragColor = vec4(c, 1.0); }`,
  });
  R.sky = new THREE.Mesh(geo, mat);
  R.sky.renderOrder = -10;
  R.scene.add(R.sky);
  // painted cartoon clouds: 4 shapes in one atlas, billboards on a ring facing the centre
  const cv = makeCanvas(1024, 512, (g) => {
    const rng = mkRng(99);
    for (let c = 0; c < 4; c++) {
      const ox = (c % 2) * 512, oy = Math.floor(c / 2) * 256, puffs = [];
      const n = 5 + Math.floor(rng() * 3), base = 222;
      for (let i = 0; i < n; i++) { const t = i / (n - 1); puffs.push([ox + 76 + t * 360, oy + base - 30 - Math.sin(t * Math.PI) * (30 + rng() * 25) + rng() * 8, 30 + Math.sin(t * Math.PI) * 42 + rng() * 12]); }
      const shape = () => { g.beginPath(); for (const [x, y, r] of puffs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.rect(ox + 76, oy + base - 50, 360, 50); };
      g.save(); g.beginPath(); g.rect(ox, oy, 512, 256); g.clip();
      g.lineWidth = 10; g.strokeStyle = 'rgba(70,96,140,0.95)'; g.lineJoin = 'round';
      for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
      g.strokeRect(ox + 76, oy + base - 50, 360, 50);
      g.fillStyle = '#ffffff'; shape(); g.fill();
      g.save(); shape(); g.clip();
      g.fillStyle = 'rgba(178,202,236,1)'; g.fillRect(ox, oy + base - 30, 512, 40);
      g.fillStyle = 'rgba(208,224,246,1)'; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x + r * 0.22, y + r * 0.32, r * 0.8, 0, TAU); g.fill(); }
      g.fillStyle = '#ffffff'; for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x - r * 0.12, y - r * 0.1, r * 0.8, 0, TAU); g.fill(); }
      g.restore();
      g.restore();
    }
  });
  const ctex = canvasTex(cv, false);
  const P = [], U = [], rng = mkRng(7);
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + rng() * 0.2, d = 230 + rng() * 90, y = 55 + rng() * 85, w = 60 + rng() * 60, h = w * 0.5, c = Math.floor(rng() * 4);
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, tx = -Math.sin(a) * w / 2, tz = Math.cos(a) * w / 2;
    const u0 = (c % 2) * 0.5, v1 = 1 - Math.floor(c / 2) * 0.5, v0 = v1 - 0.5;
    const A = [cx - tx, y - h / 2, cz - tz], B = [cx + tx, y - h / 2, cz + tz], C = [cx + tx, y + h / 2, cz + tz], D = [cx - tx, y + h / 2, cz - tz];
    for (const [p, uv] of [[A, [u0, v0]], [B, [u0 + 0.5, v0]], [C, [u0 + 0.5, v1]], [A, [u0, v0]], [C, [u0 + 0.5, v1]], [D, [u0, v1]]]) { P.push(p[0], p[1], p[2]); U.push(uv[0], uv[1]); }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); cg.computeBoundingSphere();
  R.clouds = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: ctex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  R.clouds.renderOrder = -9;
  R.scene.add(R.clouds);
}

// lighting moods: bright school day (gameplay), golden hour, sunset (menus)
// legacy keys kept; new: amb/ambI ambient fill, rim colour, sat/tint colour grade
const ATMOS = {
  day: { top: 0x3d9bf0, mid: 0x9ad6fb, bot: 0xd8f0ff, fog: 0xc4e4f7, hemiS: 0xd2e8ff, hemiG: 0xb79c76, hemiI: 0.34, sun: 0xffeccc, sunI: 0.56, off: [-30, 60, 40], sunDir: [-0.45, 0.62, 0.6], clear: 0x9ad6fb, cloud: 0xffffff, amb: 0x8aa2c8, ambI: 0.4, rim: 0xcfe4ff, sat: 1.07, tint: 0xffffff },
  golden: { top: 0x3f7fd0, mid: 0xf6c995, bot: 0xffe6bd, fog: 0xf0d2ae, hemiS: 0xffe6c8, hemiG: 0x9c7a5c, hemiI: 0.3, sun: 0xffd29a, sunI: 0.7, off: [-46, 36, 28], sunDir: [-0.66, 0.46, 0.42], clear: 0xf6c995, cloud: 0xffe2c4, amb: 0x8f8fb8, ambI: 0.4, rim: 0xffd8a8, sat: 1.08, tint: 0xfff6ec },
  sunset: { top: 0x34609f, mid: 0xf2a774, bot: 0xffd9a0, fog: 0xe9b48c, hemiS: 0xffcfae, hemiG: 0x7a5a4a, hemiI: 0.32, sun: 0xffb36b, sunI: 0.72, off: [-48, 26, 38], sunDir: [-0.62, 0.32, 0.5], clear: 0xf2a774, cloud: 0xffc9a8, amb: 0x8a7fb0, ambI: 0.4, rim: 0xffc090, sat: 1.08, tint: 0xfff0e6 },
};
function setAtmosphere(k) {
  const a = ATMOS[k]; if (!a || !R.sky) return;
  const u = R.sky.material.uniforms;
  u.top.value.setHex(a.top); u.mid.value.setHex(a.mid); u.bot.value.setHex(a.bot); u.sunDir.value.set(a.sunDir[0], a.sunDir[1], a.sunDir[2]).normalize();
  R.scene.fog.color.setHex(a.fog); R.hemi.color.setHex(a.hemiS); R.hemi.groundColor.setHex(a.hemiG); R.hemi.intensity = a.hemiI;
  R.sun.color.setHex(a.sun); R.sun.intensity = a.sunI; R.sunOff = a.off; R.renderer.setClearColor(a.clear);
  if (R.amb) { R.amb.color.setHex(a.amb ?? 0x8aa2c8); R.amb.intensity = a.ambI ?? 0.4; }
  if (R.vmAmb) { R.vmAmb.color.setHex(a.amb ?? 0x8aa2c8); R.vmAmb.intensity = (a.ambI ?? 0.4) * 1.2; R.vmHemi.color.setHex(a.hemiS); R.vmHemi.groundColor.setHex(a.hemiG); R.vmSun.color.setHex(a.sun); }
  LOOK.uRim.value.setHex(a.rim ?? 0xcfe4ff); LOOK.uSat.value = a.sat ?? 1.06; LOOK.uTint.value.setHex(a.tint ?? 0xffffff);
  if (R.clouds) R.clouds.material.color.setHex(a.cloud === 0xb8c8d8 ? 0xffffff : a.cloud);
}
function renderFrame(showVM) {
  const r = R.renderer;
  const hpx = r.domElement.height || 720; LOOK.uPxK.value = 2 * Math.tan(R.camera.fov * Math.PI / 360) / hpx * (r.getPixelRatio ? 1 : 1);
  r.clear();
  r.render(R.scene, R.camera);
  if (showVM) { r.clearDepth(); r.render(R.vmScene, R.vmCamera); }
}

// keep the shadow frustum centred on the camera
function updateSunFollow(x, z) {
  const sx = Math.round(x / 4) * 4, sz = Math.round(z / 4) * 4, o = R.sunOff || [-30, 60, 40];
  R.sun.target.position.set(sx, 0, sz);
  R.sun.position.set(sx + o[0], o[1], sz + o[2]);
  if (R.sky) R.sky.position.copy(R.camera.position);
  if (R.clouds) R.clouds.rotation.y += 0.00004;
}

// debug hooks for the headless screenshot harness (look pass)
setTimeout(() => { if (window.RECESS_DEBUG) Object.assign(window.RECESS_DEBUG, { renderFrame, setAtmosphere, buildMapRender, applyQuality, updateSunFollow, onResize, ATMOS, LOOK, GRAFFITI_ART, mkRng, makeCanvas }); }, 0);
