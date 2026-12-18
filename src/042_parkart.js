// ============================================================
//  RECESS — FUNLAND art : merged cartoon geometry, ink outlines, graffiti sign atlas,
//  string lights, landmark rides (static + a handful of animated meshes)
// ============================================================
const _pm4 = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _pv = new V3(), _ps = new V3(1, 1, 1), _pup = new V3(0, 1, 0);
function pkM(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _pe.set(rx, ry, rz, 'YXZ'); _pq.setFromEuler(_pe); _pv.set(x, y, z); _ps.set(sx, sy, sz); return _pm4.compose(_pv, _pq, _ps); }
function gBox(gb, x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { mergeInto(gb, new THREE.BoxGeometry(w, h, d), pkM(x, y, z, rx, ry, rz), col); }
function gCyl(gb, x, y, z, rt, rb, h, seg, col, rx = 0, ry = 0, rz = 0) { mergeInto(gb, new THREE.CylinderGeometry(rt, rb, h, seg), pkM(x, y, z, rx, ry, rz), col); }
function gBulb(gb, x, y, z, r, col) { mergeInto(gb, new THREE.OctahedronGeometry(r * 1.15, 0), pkM(x, y, z), col); }
function gSph(gb, x, y, z, r, col, sx = 1, sy = 1, sz = 1, seg = 8) { mergeInto(gb, new THREE.SphereGeometry(r, seg, Math.max(4, seg * 0.6 | 0)), pkM(x, y, z, 0, 0, 0, sx, sy, sz), col); }
function gIco(gb, x, y, z, r, col, det = 0, sx = 1, sy = 1, sz = 1) { mergeInto(gb, new THREE.IcosahedronGeometry(r, det), pkM(x, y, z, 0, 0, 0, sx, sy, sz), col); }
function gTor(gb, x, y, z, R, r, col, rx = 0, ry = 0, rz = 0, seg = 24, arc = TAU) { mergeInto(gb, new THREE.TorusGeometry(R, r, 5, seg, arc), pkM(x, y, z, rx, ry, rz), col); }
// thin box from a to b
function gBeam(gb, ax, ay, az, bx, by, bz, t, col, t2) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return;
  _pv.set(dx / L, dy / L, dz / L); _pq.setFromUnitVectors(_pup, _pv);
  _pm4.compose(_ps.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), _pq, new V3(1, 1, 1));
  mergeInto(gb, new THREE.BoxGeometry(t, L, t2 || t), _pm4, col);
}
// striped cone / pyramid roof (alternating wedge colours) — seg wedges from radius r at y0 up to apex y1
function gStripeCone(gb, cx, y0, cz, r, y1, seg, cols, rot = 0, rIn = 0) {
  for (let i = 0; i < seg; i++) {
    const a0 = rot + i / seg * TAU, a1 = rot + (i + 1) / seg * TAU, c = colArr(cols[i % cols.length]);
    const p0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
    const q0 = rIn ? [cx + Math.cos(a0) * rIn, y1, cz + Math.sin(a0) * rIn] : [cx, y1, cz], q1 = rIn ? [cx + Math.cos(a1) * rIn, y1, cz + Math.sin(a1) * rIn] : q0;
    const n = new V3().crossVectors(new V3(q0[0] - p0[0], q0[1] - p0[1], q0[2] - p0[2]), new V3(p1[0] - p0[0], 0, p1[2] - p0[2])).normalize();
    gb.quad(p1, p0, q0, q1, [n.x, n.y, n.z], c, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const o = 0.05, d0 = [p0[0], p0[1] - o, p0[2]], d1 = [p1[0], p1[1] - o, p1[2]], e0 = [q0[0], q0[1] - o, q0[2]], e1 = [q1[0], q1[1] - o, q1[2]];
    gb.quad(d0, d1, e1, e0, [-n.x, -n.y, -n.z], colArr(cols[i % cols.length], 0.7), [[0, 0], [1, 0], [1, 1], [0, 1]]);   // underside (offset so outlines stay closed)
  }
}
// scalloped valance: half discs hanging below a ring
function gScallop(gb, cx, y, cz, r, n, cols, rot = 0, size = 0.45) {
  for (let i = 0; i < n; i++) {
    const a = rot + (i + 0.5) / n * TAU;
    mergeInto(gb, new THREE.CylinderGeometry(size, size, 0.06, 8, 1, false, 0, Math.PI), pkM(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, Math.PI / 2, -a + Math.PI / 2, 0), cols[i % cols.length]);
  }
}
// inverted-hull ink outline from any (non-indexed) geometry: offset along averaged normals
function pkOutlineGeo(geo, w) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, cnt = p.length / 3;
  const acc = new Map(), keys = new Array(cnt);
  for (let i = 0; i < cnt; i++) {
    const k = Math.round(p[i * 3] * 40) + ',' + Math.round(p[i * 3 + 1] * 40) + ',' + Math.round(p[i * 3 + 2] * 40); keys[i] = k;
    let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]);
    a[0] += n[i * 3]; a[1] += n[i * 3 + 1]; a[2] += n[i * 3 + 2];
  }
  const out = new Float32Array(p.length);
  for (let i = 0; i < cnt; i++) {
    const a = acc.get(keys[i]), L = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = p[i * 3] + a[0] / L * w; out[i * 3 + 1] = p[i * 3 + 1] + a[1] / L * w; out[i * 3 + 2] = p[i * 3 + 2] + a[2] / L * w;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.computeBoundingSphere();
  return g;
}
const PK_OL_MAT = () => _matCache.__pkol || (_matCache.__pkol = new THREE.MeshBasicMaterial({ color: 0x17151f, side: THREE.BackSide }));
const PK_MAT = () => _matCache.__pkm || (_matCache.__pkm = toonMat(0xffffff, { vertexColors: true }));
function pkOutlineOn() { return R.quality !== 'low'; }
// mesh from a builder (+ optional outline child)
function pkMesh(gb, parent, outline, w = 0.045, mat) {
  const geo = gb.geometry();
  const m = new THREE.Mesh(geo, mat || PK_MAT());
  m.castShadow = true; m.receiveShadow = true;
  if (outline && pkOutlineOn()) { const o = new THREE.Mesh(pkOutlineGeo(geo, w), PK_OL_MAT()); m.add(o); }
  parent.add(m);
  return m;
}
// instanced mesh (+ outline sharing the same instance matrices)
function pkInst(gb, parent, n, outline, w = 0.035, colors) {
  const geo = gb.geometry();
  const m = new THREE.InstancedMesh(geo, PK_MAT(), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true;
  if (colors) { for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(colors[i % colors.length])); m.instanceColor.needsUpdate = true; }
  parent.add(m);
  if (outline && pkOutlineOn()) { const o = new THREE.InstancedMesh(pkOutlineGeo(geo, w), PK_OL_MAT(), n); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; parent.add(o); m.userData.ol = o; }
  return m;
}

// ============================================================
//  GRAFFITI SIGN ATLAS (one 2048x1024 canvas for every sign in the park)
// ============================================================
const PK_INK = '#1b1530';
function pkFont(px, f) { return `${px}px ${f === 'm' ? 'RMark' : 'RBang'}, Impact, "Arial Black", sans-serif`; }
function pkRound(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// bubbly per-letter graffiti text with ink outline, drop shadow, 2-tone fill
function pkText(g, text, cx, cy, maxW, size, o = {}) {
  g.save();
  g.font = pkFont(size, o.f); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const chars = [...text], ws = chars.map(c => g.measureText(c).width * (o.track || 1.02)), tot = ws.reduce((a, b) => a + b, 0);
  const k = Math.min(1, maxW / tot);
  g.translate(cx, cy); g.scale(k, 1);
  let x = -tot / 2, seed = text.length * 7.3;
  const jr = o.jit ?? 0.07;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], w = ws[i]; seed = (seed * 9301 + 49297) % 233280; const rr = seed / 233280 - 0.5;
    g.save(); g.translate(x + w / 2, rr * size * 0.08); g.rotate(rr * jr * 2);
    const sh = size * 0.07;
    g.fillStyle = o.shadow || 'rgba(20,14,40,0.85)'; g.strokeStyle = o.shadow || 'rgba(20,14,40,0.85)'; g.lineWidth = size * 0.24;
    g.strokeText(c, sh, sh); g.fillText(c, sh, sh);
    g.strokeStyle = o.ink || PK_INK; g.lineWidth = size * (o.lw || 0.2); g.strokeText(c, 0, 0);
    const gr = g.createLinearGradient(0, -size * 0.42, 0, size * 0.42); gr.addColorStop(0, o.fg || '#fff36b'); gr.addColorStop(1, o.fg2 || '#ff9d2e');
    g.fillStyle = gr; g.fillText(c, 0, 0);
    if (o.hi !== false) { g.save(); g.beginPath(); g.rect(-w, -size, w * 2, size * 0.62); g.clip(); g.globalAlpha = 0.28; g.fillStyle = '#fff'; g.fillText(c, -size * 0.02, -size * 0.04); g.restore(); }
    g.restore(); x += w;
  }
  g.restore();
}
// board backgrounds
function pkBoard(g, w, h, bg, bg2, opt = {}) {
  const pad = opt.pad ?? 6, r = opt.r ?? h * 0.22;
  pkRound(g, pad, pad, w - pad * 2, h - pad * 2, r);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, bg2 || bg);
  g.fillStyle = gr; g.fill();
  g.lineWidth = Math.max(5, h * 0.07); g.strokeStyle = PK_INK; g.stroke();
  pkRound(g, pad + h * 0.08, pad + h * 0.08, w - pad * 2 - h * 0.16, h - pad * 2 - h * 0.16, r * 0.7);
  g.lineWidth = Math.max(2, h * 0.025); g.strokeStyle = opt.trim || 'rgba(255,255,255,0.75)'; g.stroke();
  if (opt.dots) { // marquee bulbs
    const n = Math.floor((w - pad * 2) / (h * 0.22));
    for (let i = 0; i < n; i++) for (const yy of [pad + h * 0.06, h - pad - h * 0.06]) { g.beginPath(); g.arc(pad + h * 0.15 + i * (w - pad * 2 - h * 0.3) / (n - 1), yy, h * 0.035, 0, TAU); g.fillStyle = i % 2 ? '#fff6b0' : '#ffd23f'; g.fill(); }
  }
  // spray speckles + sticker stars
  for (let i = 0; i < (opt.speck ?? 30); i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.18})`; g.beginPath(); g.arc(pad + Math.random() * (w - pad * 2), pad + Math.random() * (h - pad * 2), Math.random() * h * 0.02 + 0.5, 0, TAU); g.fill(); }
}
function pkStar(g, x, y, r, col, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = PK_INK; g.stroke(); g.restore();
}
const PK_SIGNS = {
  gate: [1024, 256, (g, w, h) => {
    // arched marquee board
    g.beginPath(); g.moveTo(14, h - 14); g.lineTo(14, h * 0.42); g.quadraticCurveTo(w / 2, -h * 0.18, w - 14, h * 0.42); g.lineTo(w - 14, h - 14); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff5fa2'); gr.addColorStop(1, '#8e3bd9'); g.fillStyle = gr; g.fill();
    g.lineWidth = 16; g.strokeStyle = PK_INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffd23f'; g.stroke();
    // sun rays
    g.save(); g.clip(); g.globalAlpha = 0.16; for (let i = 0; i < 18; i++) { const a = Math.PI + i / 18 * Math.PI; g.beginPath(); g.moveTo(w / 2, h * 1.1); g.lineTo(w / 2 + Math.cos(a) * w, h * 1.1 + Math.sin(a) * w); g.lineTo(w / 2 + Math.cos(a + 0.09) * w, h * 1.1 + Math.sin(a + 0.09) * w); g.fillStyle = '#fff'; g.fill(); } g.restore();
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 34 + t * (w - 68), y = t < 0.5 ? 0 : 0; const yy = (h * 0.42) - Math.sin(t * Math.PI) * h * 0.27 + 14 + y; g.beginPath(); g.arc(x, Math.max(28, yy), 6.5, 0, TAU); g.fillStyle = i % 2 ? '#fff6b0' : '#ffd23f'; g.fill(); g.lineWidth = 2; g.strokeStyle = PK_INK; g.stroke(); }
    pkText(g, 'FUNLAND', w / 2, h * 0.62, w * 0.8, 150, { fg: '#fff36b', fg2: '#ff8c2e', lw: 0.2, track: 1.08 });
    pkStar(g, 90, h * 0.66, 34, '#22c3b4', 0.2); pkStar(g, w - 90, h * 0.66, 34, '#22c3b4', -0.2);
  }],
  carousel: [448, 112, (g, w, h) => { pkBoard(g, w, h, '#e8413c', '#a8221d', { dots: true }); pkText(g, 'CAROUSEL', w / 2, h / 2 + 4, w * 0.82, 70, { fg: '#fff6b0', fg2: '#ffd23f' }); }],
  bumper: [560, 112, (g, w, h) => { pkBoard(g, w, h, '#3a7bd5', '#1f4f9a', { dots: true }); pkText(g, 'BUMPER CARS', w / 2, h / 2 + 4, w * 0.84, 70, { fg: '#ffffff', fg2: '#7fe0ff' }); pkStar(g, 34, h / 2, 18, '#ffd23f'); pkStar(g, w - 34, h / 2, 18, '#ffd23f'); }],
  haunted: [448, 128, (g, w, h) => {
    g.beginPath(); g.moveTo(10, 18); for (let x = 10; x <= w - 10; x += 28) g.lineTo(x, 12 + Math.random() * 12); g.lineTo(w - 10, h - 22); for (let x = w - 10; x >= 10; x -= 22) g.lineTo(x, h - 18 + Math.random() * 14); g.closePath();
    g.fillStyle = '#2a1840'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#0d0716'; g.stroke();
    pkText(g, 'HAUNTED HOUSE', w / 2, h / 2, w * 0.9, 66, { f: 'm', fg: '#c8ff6a', fg2: '#5fd13a', ink: '#0d0716', jit: 0.16, hi: false });
    g.fillStyle = '#7fe04a'; for (let i = 0; i < 9; i++) { const x = 40 + Math.random() * (w - 80), y = h / 2 + 16, L = 10 + Math.random() * 24; g.fillRect(x, y, 5, L); g.beginPath(); g.arc(x + 2.5, y + L, 4.5, 0, TAU); g.fill(); }
  }],
  boo: [256, 128, (g, w, h) => { pkText(g, 'BOO!', w / 2, h / 2, w * 0.86, 92, { f: 'm', fg: '#ffffff', fg2: '#c9b6ff', jit: 0.25 }); }],
  circus: [448, 112, (g, w, h) => {
    g.beginPath(); g.moveTo(8, 10); g.lineTo(w - 8, 10); g.lineTo(w - 40, h / 2); g.lineTo(w - 8, h - 10); g.lineTo(8, h - 10); g.lineTo(40, h / 2); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd23f'); gr.addColorStop(1, '#ff9d2e'); g.fillStyle = gr; g.fill(); g.lineWidth = 8; g.strokeStyle = PK_INK; g.stroke();
    pkText(g, 'BIG TOP', w / 2, h / 2 + 4, w * 0.62, 76, { fg: '#ff4b4b', fg2: '#b0161a' });
  }],
  shoot: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#ffd23f', '#ff9d2e', { dots: true }); pkText(g, 'SHOOTING GALLERY', w / 2, h / 2 + 4, w * 0.86, 66, { fg: '#ff4b4b', fg2: '#a8161a' }); }],
  dunk: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#22c3b4', '#127a72', { dots: true }); pkText(g, 'DUNK THE CLOWN!', w / 2, h / 2 + 4, w * 0.86, 66, { fg: '#fff36b', fg2: '#ffb02e' }); }],
  balloon: [496, 112, (g, w, h) => { pkBoard(g, w, h, '#3a7bd5', '#24529a'); pkText(g, 'POP-A-BALLOON', w / 2, h / 2 + 4, w * 0.86, 64, { fg: '#ffffff', fg2: '#ffd0e6' }); }],
  prize: [392, 112, (g, w, h) => { pkBoard(g, w, h, '#8e5bd9', '#5a2f9a', { dots: true }); pkText(g, 'PRIZES!', w / 2, h / 2 + 4, w * 0.8, 74, { fg: '#fff36b', fg2: '#ff8c2e' }); }],
  rings: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#ff8c42', '#d0561a'); pkText(g, 'RING TOSS', w / 2, h / 2 + 4, w * 0.7, 72, { fg: '#ffffff', fg2: '#fff0a8' }); }],
  bottles: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#ff5fa2', '#c42d72'); pkText(g, 'MILK BOTTLES', w / 2, h / 2 + 4, w * 0.8, 72, { fg: '#ffffff', fg2: '#d8f6ff' }); }],
  hotdog: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#ffd23f', '#f0a020', { dots: true }); pkText(g, 'HOT DOGS', w / 2, h / 2 + 4, w * 0.7, 76, { fg: '#ff4b4b', fg2: '#a8161a' }); }],
  sweets: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#6cc4ff', '#2a7fd0', { dots: true }); pkText(g, 'SWEETS & TREATS', w / 2, h / 2 + 4, w * 0.86, 64, { fg: '#ffffff', fg2: '#ffd0e6' }); }],
  lucky: [600, 112, (g, w, h) => { pkBoard(g, w, h, '#9bd448', '#4f9a2a', { dots: true }); pkText(g, 'LUCKY PRIZES', w / 2, h / 2 + 4, w * 0.8, 70, { fg: '#fff36b', fg2: '#ff8c2e' }); }],
  souvenir: [448, 96, (g, w, h) => { pkBoard(g, w, h, '#8e5bd9', '#5a2f9a', { dots: true }); pkText(g, 'SOUVENIRS', w / 2, h / 2 + 4, w * 0.8, 62, { fg: '#fff36b', fg2: '#ff8c2e' }); }],
  food: [448, 96, (g, w, h) => { pkBoard(g, w, h, '#e8413c', '#a8221d'); pkText(g, 'FOOD COURT', w / 2, h / 2 + 4, w * 0.84, 62, { fg: '#fff6b0', fg2: '#ffd23f' }); }],
  wc: [424, 96, (g, w, h) => { pkBoard(g, w, h, '#22c3b4', '#127a72', { speck: 10 }); pkText(g, 'RESTROOMS', w / 2, h / 2 + 4, w * 0.8, 60, { fg: '#ffffff', fg2: '#d8fff6' }); }],
  arcade: [448, 100, (g, w, h) => { pkBoard(g, w, h, '#2a1840', '#120a22', { trim: '#ff5fa2', dots: true }); pkText(g, 'ARCADE', w / 2, h / 2 + 4, w * 0.7, 70, { fg: '#7ff7ff', fg2: '#ff5fa2', ink: '#05030a' }); }],
  staff: [384, 96, (g, w, h) => { pkBoard(g, w, h, '#f7f3ea', '#d8d0c0', { speck: 0, trim: '#e8413c' }); pkText(g, 'STAFF ONLY', w / 2, h / 2 + 4, w * 0.8, 58, { fg: '#e8413c', fg2: '#a8161a', hi: false }); }],
  tickets: [344, 96, (g, w, h) => { pkBoard(g, w, h, '#e8413c', '#a8221d', { dots: true }); pkText(g, 'TICKETS', w / 2, h / 2 + 4, w * 0.76, 62, { fg: '#fff6b0', fg2: '#ffd23f' }); }],
  cannon: [384, 96, (g, w, h) => { pkBoard(g, w, h, '#2a2f45', '#12141f', { trim: '#ffd23f', dots: true }); pkText(g, 'HUMAN CANNONBALL', w / 2, h / 2 + 4, w * 0.86, 52, { fg: '#fff36b', fg2: '#ff8c2e' }); }],
  coaster: [480, 96, (g, w, h) => { pkBoard(g, w, h, '#ff5fa2', '#8e3bd9', { dots: true }); pkText(g, 'LOOP-DE-LOOP', w / 2, h / 2 + 4, w * 0.84, 62, { fg: '#fff36b', fg2: '#ff8c2e' }); }],
  cotton: [384, 96, (g, w, h) => { pkBoard(g, w, h, '#ffd0e6', '#ff8fc0', { trim: '#ffffff' }); pkText(g, 'COTTON CANDY', w / 2, h / 2 + 4, w * 0.84, 56, { fg: '#ffffff', fg2: '#c9f0ff' }); }],
  icecream: [384, 96, (g, w, h) => { pkBoard(g, w, h, '#6cc4ff', '#3a7bd5', { trim: '#ffffff' }); pkText(g, 'ICE CREAM', w / 2, h / 2 + 4, w * 0.8, 60, { fg: '#ffffff', fg2: '#ffd0e6' }); }],
  popcorn: [384, 96, (g, w, h) => { pkBoard(g, w, h, '#ffd23f', '#f0a020'); pkText(g, 'POPCORN', w / 2, h / 2 + 4, w * 0.76, 62, { fg: '#ff4b4b', fg2: '#a8161a' }); }],
  fortune: [224, 112, (g, w, h) => { pkBoard(g, w, h, '#5b3a7a', '#2a1840', { trim: '#ffd23f', r: 30 }); pkText(g, 'ZOLTA', w / 2, h * 0.42, w * 0.8, 52, { fg: '#ffd23f', fg2: '#ff8c2e' }); g.font = pkFont(22); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.fillText('FORTUNES · PRESS E', w / 2, h * 0.8); }],
  waves: [448, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6cc4ff'); gr.addColorStop(1, '#1f5fb0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 3; row++) { g.beginPath(); const y = h * (0.45 + row * 0.2); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 26 + row * 2) * 9); g.lineTo(w, h); g.closePath(); g.fillStyle = ['#3a9be8', '#2a7fd0', '#1f5fb0'][row]; g.fill(); g.lineWidth = 4; g.strokeStyle = PK_INK; g.stroke(); }
    pkStar(g, 50, 30, 16, '#ffd23f'); pkStar(g, w - 60, 26, 14, '#ffd23f'); pkStar(g, w / 2, 22, 12, '#fff6b0');
  }],
  striker: [72, 648, (g, w, h) => {
    g.fillStyle = '#fff3dc'; g.fillRect(0, 0, w, h); g.lineWidth = 6; g.strokeStyle = PK_INK; g.strokeRect(3, 3, w - 6, h - 6);
    const bands = [['HERO!', '#e8413c'], ['WOW', '#ff8c42'], ['STRONG', '#ffd23f'], ['OK', '#9bd448'], ['MEH', '#22c3b4'], ['WEAK', '#3a7bd5']];
    bands.forEach(([t, c], i) => { const y0 = 10 + i * (h - 20) / 6, bh = (h - 20) / 6; g.fillStyle = c; g.fillRect(8, y0 + 3, w - 16, bh - 6); g.save(); g.translate(w / 2, y0 + bh / 2); g.rotate(-Math.PI / 2); pkText(g, t, 0, 2, bh * 0.8, 40, { fg: '#ffffff', fg2: '#fff0c0', lw: 0.18 }); g.restore(); });
  }],
  strikerTop: [256, 96, (g, w, h) => { pkBoard(g, w, h, '#e8413c', '#a8221d', { dots: true }); pkText(g, 'HIGH STRIKER', w / 2, h / 2 + 4, w * 0.84, 48, { fg: '#fff6b0', fg2: '#ffd23f' }); }],
  drop: [136, 512, (g, w, h) => {
    pkRound(g, 6, 6, w - 12, h - 12, 24); g.fillStyle = '#2a2f45'; g.fill(); g.lineWidth = 8; g.strokeStyle = PK_INK; g.stroke();
    g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); pkText(g, 'DROP ZONE', 0, 4, h * 0.82, 86, { fg: '#fff36b', fg2: '#ff4b4b' }); g.restore();
  }],
  tag1: [256, 128, (g, w, h) => { pkText(g, 'RECESS!', w / 2, h / 2, w * 0.92, 74, { f: 'm', fg: '#ff5fa2', fg2: '#8e3bd9', jit: 0.22 }); pkStar(g, w - 26, 26, 16, '#ffd23f'); }],
  tag2: [256, 128, (g, w, h) => { pkText(g, 'WOW!!', w / 2, h / 2, w * 0.9, 84, { f: 'm', fg: '#7ff7ff', fg2: '#3a7bd5', jit: 0.25 }); }],
  tag3: [256, 128, (g, w, h) => { pkText(g, 'GG EZ', w / 2, h / 2, w * 0.9, 80, { f: 'm', fg: '#c8ff6a', fg2: '#22a35a', jit: 0.25 }); }],
  tag4: [256, 128, (g, w, h) => {
    g.lineWidth = 9; g.strokeStyle = PK_INK; g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(70, 64, 46, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = PK_INK; g.beginPath(); g.arc(55, 52, 7, 0, TAU); g.arc(85, 52, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(70, 66, 26, 0.2, Math.PI - 0.2); g.stroke();
    pkText(g, 'LOL', 182, 64, 120, 70, { f: 'm', fg: '#ff5fa2', fg2: '#e8413c', jit: 0.3 });
  }],
};
function pkBuildAtlas() {
  if (PARK.atlas) return PARK.atlas;
  const W = 2048, H = 1024, rects = {};
  // floor paints become atlas entries too
  for (const f of PKF) { const k = 'f:' + f.t + '|' + f.col; if (PK_SIGNS[k]) continue; const wide = [...f.t].length > 1; PK_SIGNS[k] = [wide ? 256 : 128, 128, (g, w, h) => { g.font = pkFont(wide ? 96 : 112); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const mw = g.measureText(f.t).width, sc = Math.min(1, (w - 16) / mw); g.translate(w / 2, h / 2 + 6); g.scale(sc, 1); g.lineWidth = 14; g.strokeStyle = 'rgba(20,16,40,0.7)'; g.strokeText(f.t, 0, 0); g.fillStyle = f.col; g.fillText(f.t, 0, 0); g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.fillText(f.t, -2, -3); }]; }
  const keys = Object.keys(PK_SIGNS).sort((a, b) => PK_SIGNS[b][1] - PK_SIGNS[a][1]);
  // skyline packing (tall vertical signs don't waste whole rows)
  const G8 = 8, sky = new Int32Array(W / G8);
  const cv = makeCanvas(W, H, g => {
    for (const k of keys) {
      const [w0, h0, fn] = PK_SIGNS[k], ks = k === 'gate' ? 1 : 0.76, w = Math.round(w0 * ks), h = Math.round(h0 * ks), cw = Math.ceil((w + 4) / G8);
      let bx = -1, by = 1e9;
      for (let i = 0; i + cw <= sky.length; i++) { let y = 0; for (let j = i; j < i + cw; j++) if (sky[j] > y) y = sky[j]; if (y < by) { by = y; bx = i; } }
      if (bx < 0 || by + h > H) { console.warn('park atlas overflow', k); continue; }
      const x = bx * G8, y = by;
      for (let j = bx; j < bx + cw; j++) sky[j] = y + h + 4;
      g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(ks, ks); fn(g, w0, h0); g.restore();
      rects[k] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
    }
  });
  const tex = canvasTex(cv, false); tex.anisotropy = 4;
  PARK.atlas = { tex, rects };
  return PARK.atlas;
}
// all sign quads in one mesh
function pkBuildSigns(root) {
  const A = pkBuildAtlas(), gb = new GeoBuilder();
  for (const s of PKS) {
    const r = A.rects[s.k]; if (!r) continue;
    const c = Math.cos(s.ry), sn = Math.sin(s.ry), hw = s.w / 2, hh = s.h / 2;
    // plane facing +Z rotated by ry
    const P = (lx, ly) => [s.x + lx * c, s.y + ly, s.z - lx * sn];
    const n = [sn, 0, c];
    gb.quad(P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh), n, [1, 1, 1], [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]);
    if (s.two) gb.quad(P(hw, -hh), P(-hw, -hh), P(-hw, hh), P(hw, hh), [-n[0], 0, -n[2]], [1, 1, 1], [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]);
  }
  const m = new THREE.Mesh(gb.geometry(), new THREE.MeshBasicMaterial({ map: A.tex, transparent: true, alphaTest: 0.35, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 1; root.add(m);
  // floor paints (lit, slightly transparent so the paving shows through)
  const fb = new GeoBuilder();
  for (const f of PKF) {
    const r = A.rects['f:' + f.t + '|' + f.col]; if (!r) continue;
    const wide = [...f.t].length > 1, hw = f.s / 2, hh = wide ? f.s / 4 : f.s / 2, c = Math.cos(f.ry), sn = Math.sin(f.ry), y = f.y + 0.045;
    const P = (lx, lz) => [f.x + lx * c + lz * sn, y, f.z - lx * sn + lz * c];
    fb.quad(P(-hw, hh), P(hw, hh), P(hw, -hh), P(-hw, -hh), [0, 1, 0], [1, 1, 1], [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]);
  }
  if (fb.p.length) { const fm = new THREE.Mesh(fb.geometry(), new THREE.MeshLambertMaterial({ map: A.tex, transparent: true, opacity: 0.88, alphaTest: 0.08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); fm.receiveShadow = true; fm.renderOrder = 1; root.add(fm); }
}

// ============================================================
//  STRING LIGHTS / BUNTING
// ============================================================
const PK_BULB_COLS = [0xfff2a8, 0xffd23f, 0xff8fc0, 0x8ff0ff, 0xb6ff8a, 0xffb36b];
function pkCatenary(a, b, sag, fn, step) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / step));
  for (let i = 0; i <= n; i++) { const t = i / n; fn(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t), i, n); }
}
function pkStrings(gbCable, gbA, gbB, gbFlag, list) {
  let ci = 0;
  for (const [a, b, kind] of list) {
    const sag = Math.min(1.4, Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.06);
    let prev = null;
    pkCatenary(a, b, sag, (x, y, z) => { if (prev) gBeam(gbCable, prev[0], prev[1], prev[2], x, y, z, 0.035, 0x2a2533); prev = [x, y, z]; }, 1.2);
    if (kind === 'flags') {
      pkCatenary(a, b, sag, (x, y, z, i, n) => {
        if (i === n) return;
        const t1 = (i + 1) / n, nx = lerp(a[0], b[0], t1), nz = lerp(a[2], b[2], t1), ny = lerp(a[1], b[1], t1) - Math.sin(t1 * Math.PI) * sag;
        const c = colArr([0xffd23f, 0xe8413c, 0x22c3b4, 0xff5fa2, 0x3a7bd5, 0x9bd448, 0xff8c42][(ci++) % 7]);
        const mx = (x + nx) / 2, mz = (z + nz) / 2, my = (y + ny) / 2 - 0.55;
        const dx = nx - x, dz = nz - z, L = Math.hypot(dx, dz) || 1, n3 = [-dz / L, 0, dx / L];
        gbFlag.tri([x, y, z], [nx, ny, nz], [mx, my, mz], n3, c, [[0, 0], [1, 0], [0.5, 1]]);
      }, 0.75);
    } else {
      pkCatenary(a, b, sag, (x, y, z, i) => { const g = i % 2 ? gbB : gbA; gBulb(g, x, y - 0.1, z, 0.09, PK_BULB_COLS[(ci++) % PK_BULB_COLS.length]); }, 0.9);
    }
  }
}
