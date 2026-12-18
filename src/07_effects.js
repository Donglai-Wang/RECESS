// ============================================================
//  RECESS — effects.js : particles, decals, tracers, flashes
// ============================================================
const Fx = {
  MAXP: 1500, n: 0, mesh: null, emitters: [],
  decalB: null, decalH: null, decalBi: 0, decalHi: 0, MAXD: 180, MAXH: 220,
  tracers: [], tracerMesh: null, MAXT: 64,
  flashes: [],
};
let PX, PY, PZ, VX, VY, VZ, PL, PML, PS, PG, PD, PF, PB, PK, PROT;

function initFx() {
  const N = Fx.MAXP;
  PX = new Float32Array(N); PY = new Float32Array(N); PZ = new Float32Array(N);
  VX = new Float32Array(N); VY = new Float32Array(N); VZ = new Float32Array(N);
  PL = new Float32Array(N); PML = new Float32Array(N); PS = new Float32Array(N); PG = new Float32Array(N); PD = new Float32Array(N);
  PF = new Float32Array(N); PB = new Float32Array(N); PK = new Uint8Array(N); PROT = new Float32Array(N);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  Fx.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  Fx.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  Fx.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
  Fx.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  Fx.mesh.count = 0; Fx.mesh.frustumCulled = false;
  R.scene.add(Fx.mesh);
  // glowing particles (sparks / confetti glow) share the lit mesh; sparks get bright colours

  const dmat = (map, extra) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, extra));
  const plane = new THREE.PlaneGeometry(1, 1);
  Fx.decalB = new THREE.InstancedMesh(plane, dmat(R.tex.splat, { color: 0xffffff }), Fx.MAXD);
  Fx.decalB.setColorAt(0, new THREE.Color(0.7, 0, 0)); Fx.decalB.count = 0; Fx.decalB.frustumCulled = false; Fx.decalB.renderOrder = 1;
  Fx.decalH = new THREE.InstancedMesh(plane, dmat(R.tex.hole, { opacity: 0.85 }), Fx.MAXH);
  Fx.decalH.count = 0; Fx.decalH.frustumCulled = false; Fx.decalH.renderOrder = 1;
  R.scene.add(Fx.decalB); R.scene.add(Fx.decalH);

  const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, -0.5);
  Fx.tracerMesh = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), Fx.MAXT);
  Fx.tracerMesh.count = 0; Fx.tracerMesh.frustumCulled = false;
  R.scene.add(Fx.tracerMesh);

  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.tex.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.visible = false; R.scene.add(s); Fx.flashes.push({ s, t: 0 });
  }
}

// kind: 0 generic, 1 blood (can leave decal), 2 spark (bright), 3 confetti (flutter)
function spawnP(x, y, z, vx, vy, vz, life, size, col, grav = 18, drag = 0.5, kind = 0, floorY) {
  let i;
  if (Fx.n < Fx.MAXP) i = Fx.n++; else i = Math.floor(Math.random() * Fx.MAXP);
  PX[i] = x; PY[i] = y; PZ[i] = z; VX[i] = vx; VY[i] = vy; VZ[i] = vz;
  PL[i] = PML[i] = life; PS[i] = size; PG[i] = grav; PD[i] = drag; PK[i] = kind; PROT[i] = Math.random() * TAU;
  PF[i] = floorY !== undefined ? floorY : Math.max(0, floorHeight(x, z, 0.05, y + 0.1));
  if (PF[i] < -1e8) PF[i] = 0;
  PB[i] = kind === 1 ? 0 : 0.35;
  const c = _tmpCol.setHex(col);
  Fx.mesh.instanceColor.setXYZ(i, c.r, c.g, c.b);
}
const _tmpCol = new THREE.Color();

function updateFx(dt) {
  if (R.flashLight && R.flashLight.intensity > 0) { R.flashLight.intensity = Math.max(0, R.flashLight.intensity - dt * (R.flashLight.intensity > 4 ? 18 : 45)); if (R.flashLight.intensity === 0) { R.flashLight.distance = 9; R.flashLight.color.setHex(0xffc870); } }
  const arr = Fx.mesh.instanceMatrix.array, carr = Fx.mesh.instanceColor.array;
  let n = Fx.n;
  for (let i = 0; i < n; i++) {
    PL[i] -= dt;
    if (PL[i] <= 0) {
      // swap-remove
      n--;
      if (i !== n) {
        PX[i] = PX[n]; PY[i] = PY[n]; PZ[i] = PZ[n]; VX[i] = VX[n]; VY[i] = VY[n]; VZ[i] = VZ[n];
        PL[i] = PL[n]; PML[i] = PML[n]; PS[i] = PS[n]; PG[i] = PG[n]; PD[i] = PD[n]; PF[i] = PF[n]; PB[i] = PB[n]; PK[i] = PK[n]; PROT[i] = PROT[n];
        carr[i * 3] = carr[n * 3]; carr[i * 3 + 1] = carr[n * 3 + 1]; carr[i * 3 + 2] = carr[n * 3 + 2];
      }
      i--; continue;
    }
    const k = PK[i];
    VY[i] -= PG[i] * dt;
    const dr = Math.exp(-PD[i] * dt); VX[i] *= dr; VZ[i] *= dr; if (k === 3) VY[i] *= Math.exp(-3 * dt);
    PX[i] += VX[i] * dt; PY[i] += VY[i] * dt; PZ[i] += VZ[i] * dt;
    if (PY[i] < PF[i] + PS[i] * 0.5) {
      PY[i] = PF[i] + PS[i] * 0.5;
      if (k === 1 && VY[i] < -2 && Math.random() < 0.18) bloodDecal(PX[i], PF[i] + 0.015, PZ[i], 0, 1, 0, rand(0.15, 0.45));
      VY[i] = -VY[i] * PB[i]; VX[i] *= 0.5; VZ[i] *= 0.5;
      if (k === 1) { PL[i] = Math.min(PL[i], 0.4); }
    }
    PROT[i] += dt * (k === 3 ? 8 : 3);
    const lf = PL[i] / PML[i];
    const s = PS[i] * (k === 2 ? lf : Math.min(1, lf * 3));
    const c = Math.cos(PROT[i]) * s, sn = Math.sin(PROT[i]) * s, o = i * 16;
    arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -sn; arr[o + 3] = 0;
    arr[o + 4] = 0; arr[o + 5] = s; arr[o + 6] = 0; arr[o + 7] = 0;
    arr[o + 8] = sn; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0;
    arr[o + 12] = PX[i]; arr[o + 13] = PY[i]; arr[o + 14] = PZ[i]; arr[o + 15] = 1;
  }
  Fx.n = n; Fx.mesh.count = n;
  Fx.mesh.instanceMatrix.needsUpdate = true; Fx.mesh.instanceColor.needsUpdate = true;

  // emitters (neck fountains)
  for (let i = Fx.emitters.length - 1; i >= 0; i--) {
    const e = Fx.emitters[i]; e.t -= dt;
    if (e.t <= 0 || !e.obj.parent) { Fx.emitters.splice(i, 1); continue; }
    e.acc += dt;
    while (e.acc > 0.016) {
      e.acc -= 0.016;
      e.obj.localToWorld(_v1.set(0, 0.7, 0));
      e.obj.getWorldQuaternion(_q1); _v2.set(rand(-0.25, 0.25), 1, rand(-0.25, 0.25)).applyQuaternion(_q1);
      const sp = rand(3, 6) * Math.min(1, e.t);
      spawnP(_v1.x, _v1.y, _v1.z, _v2.x * sp, _v2.y * sp, _v2.z * sp, rand(0.6, 1.1), rand(0.05, 0.1), pick(BLOOD_COLS), 16, 0.3, 1);
    }
  }
  // tracers
  const tm = Fx.tracerMesh, tarr = tm.instanceMatrix.array;
  let tn = 0;
  for (let i = Fx.tracers.length - 1; i >= 0; i--) {
    const t = Fx.tracers[i]; t.age += dt;
    const head = Math.min(1, t.age * t.speed / t.len), tail = Math.max(0, head - 14 / t.len);
    if (tail >= 1 || t.age > 0.5) { Fx.tracers.splice(i, 1); continue; }
    const fade = head >= 1 ? 1 - (t.age - t.len / t.speed) * 12 : 1;
    if (fade <= 0) { Fx.tracers.splice(i, 1); continue; }
    if (tn >= Fx.MAXT) continue;
    const sx = t.sx + t.dx * t.len * tail, sy = t.sy + t.dy * t.len * tail, sz = t.sz + t.dz * t.len * tail;
    const L = Math.max(0.01, (head - tail) * t.len), w = t.w * fade;
    _q1.setFromUnitVectors(_v3.set(0, 0, -1), _v2.set(t.dx, t.dy, t.dz));
    _m4.compose(_v1.set(sx, sy, sz), _q1, _vs.set(w, w, L));
    _m4.toArray(tarr, tn * 16);
    tn++;
  }
  tm.count = tn; tm.instanceMatrix.needsUpdate = true;
  // flashes
  for (const f of Fx.flashes) { if (f.t > 0) { f.t -= dt; if (f.t <= 0) f.s.visible = false; } }
}
const _m4 = new THREE.Matrix4(), _vs = new V3();
const BLOOD_COLS = [0xc4101a, 0xa80d16, 0xd8202a, 0x8e0a12];

function bloodDecal(x, y, z, nx, ny, nz, size) {
  if (SETTINGS.gore === 'confetti') return;
  const i = Fx.decalBi; Fx.decalBi = (Fx.decalBi + 1) % Fx.MAXD;
  if (Fx.decalB.count < Fx.MAXD) Fx.decalB.count++;
  _v2.set(nx, ny, nz);
  _q1.setFromUnitVectors(_v3.set(0, 0, 1), _v2);
  const qr = new THREE.Quaternion().setFromAxisAngle(_v2, rand(0, TAU));
  _q1.premultiply(qr);
  _m4.compose(_v1.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012), _q1, _vs.set(size, size, size));
  Fx.decalB.setMatrixAt(i, _m4);
  const c = _tmpCol.setRGB(rand(0.55, 0.75), 0.02, 0.04);
  Fx.decalB.setColorAt(i, c);
  Fx.decalB.instanceMatrix.needsUpdate = true; Fx.decalB.instanceColor.needsUpdate = true;
}
function holeDecal(x, y, z, nx, ny, nz) {
  const i = Fx.decalHi; Fx.decalHi = (Fx.decalHi + 1) % Fx.MAXH;
  if (Fx.decalH.count < Fx.MAXH) Fx.decalH.count++;
  _v2.set(nx, ny, nz);
  _q1.setFromUnitVectors(_v3.set(0, 0, 1), _v2);
  const s = rand(0.09, 0.13);
  _m4.compose(_v1.set(x + nx * 0.01, y + ny * 0.01, z + nz * 0.01), _q1, _vs.set(s, s, s));
  Fx.decalH.setMatrixAt(i, _m4);
  Fx.decalH.instanceMatrix.needsUpdate = true;
}

Object.assign(Fx, {
  bloodDecal: (...a) => bloodDecal(...a),
  blood(pos, dir, speed, count) {
    if (SETTINGS.gore === 'confetti') return Fx.confetti(pos, count);
    for (let i = 0; i < count; i++) {
      const sp = speed * rand(0.4, 1.2);
      spawnP(pos.x, pos.y, pos.z, (dir.x + rand(-0.6, 0.6)) * sp, (dir.y + rand(-0.2, 0.9)) * sp, (dir.z + rand(-0.6, 0.6)) * sp, rand(0.5, 1.0), rand(0.04, 0.09), pick(BLOOD_COLS), 16, 0.6, 1);
    }
  },
  bloodBurst(pos, dir, count, speed) {
    if (SETTINGS.gore === 'confetti') return Fx.confetti(pos, count);
    const fl = Math.max(0, floorHeight(pos.x, pos.z, 0.1, pos.y));
    for (let i = 0; i < count; i++) {
      const sp = speed * rand(0.3, 1.1);
      spawnP(pos.x + rand(-0.15, 0.15), pos.y + rand(-0.15, 0.15), pos.z + rand(-0.15, 0.15), (dir.x * 0.8 + rand(-1, 1)) * sp, (rand(0.2, 1.4)) * sp, (dir.z * 0.8 + rand(-1, 1)) * sp, rand(0.6, 1.4), rand(0.05, 0.14), pick(BLOOD_COLS), 18, 0.5, 1, fl);
    }
    // red mist puff
    for (let i = 0; i < 10; i++) spawnP(pos.x, pos.y, pos.z, rand(-2, 2), rand(-1, 2), rand(-2, 2), rand(0.25, 0.4), rand(0.22, 0.38), 0xb3121c, 0, 3, 0, fl);
  },
  meatChunks(pos, dir, n) {
    if (SETTINGS.gore === 'confetti') return;
    const fl = Math.max(0, floorHeight(pos.x, pos.z, 0.1, pos.y));
    for (let i = 0; i < n; i++) {
      const sp = rand(3, 9);
      spawnP(pos.x, pos.y, pos.z, (dir.x + rand(-1, 1)) * sp, rand(2, 8), (dir.z + rand(-1, 1)) * sp, rand(2.5, 4.5), rand(0.08, 0.17), pick([0x9e1b24, 0xc23a3a, 0xe6a3a3, 0x7a1018]), 20, 0.3, 1, fl);
    }
  },
  bloodSplatsAround(c, n, radius) {
    if (SETTINGS.gore === 'confetti') return;
    for (let i = 0; i < n; i++) {
      const dx = rand(-1, 1), dy = rand(-1, 0.3), dz = rand(-1, 1), L = Math.hypot(dx, dy, dz);
      const h = rayWorld(c.x, c.y, c.z, dx / L, dy / L, dz / L, radius);
      if (h) bloodDecal(c.x + dx / L * h.t, c.y + dy / L * h.t, c.z + dz / L * h.t, h.nx, h.ny, h.nz, rand(0.6, 1.4));
    }
  },
  bloodPool(pos, size) {
    if (SETTINGS.gore === 'confetti') return;
    const fl = floorHeight(pos.x, pos.z, 0.1, pos.y + 0.3);
    bloodDecal(pos.x + rand(-0.3, 0.3), (fl > -1e8 ? fl : 0) + 0.015, pos.z + rand(-0.3, 0.3), 0, 1, 0, size);
  },
  neckFountain(obj, dur) { if (SETTINGS.gore === 'confetti') return; Fx.emitters.push({ obj, t: dur, acc: 0 }); },
  confetti(pos, n) {
    const cols = [0xff5a4e, 0xffd23f, 0x2ec4b6, 0x3a86ff, 0xff6fb5, 0x7bd148];
    for (let i = 0; i < n; i++) spawnP(pos.x, pos.y, pos.z, rand(-5, 5), rand(2, 8), rand(-5, 5), rand(1.5, 2.5), rand(0.05, 0.1), pick(cols), 6, 1.5, 3);
  },
  impact(x, y, z, nx, ny, nz, mat, quiet) {
    const pos = [x, y, z];
    if (mat === MAT.metal) {
      for (let i = 0; i < 7; i++) spawnP(x, y, z, nx * 4 + rand(-4, 4), ny * 4 + rand(-1, 5), nz * 4 + rand(-4, 4), rand(0.15, 0.35), rand(0.025, 0.045), pick([0xffe066, 0xfff4b0, 0xffb02e]), 14, 1, 2);
      if (!quiet) playAny(['bi_metal' + randi(1, 3), 'impact_metal'], { pos, vol: 0.4, range: 12, minGap: 0.03 });
    } else if (mat === MAT.wood) {
      for (let i = 0; i < 6; i++) spawnP(x, y, z, nx * 3 + rand(-2, 2), ny * 3 + rand(0, 4), nz * 3 + rand(-2, 2), rand(0.4, 0.8), rand(0.03, 0.07), pick([0xc8955a, 0x9b6c3c, 0xe0b57e]), 16, 1, 0);
      if (!quiet) playAny(['bi_wood' + randi(1, 3), 'impact_concrete2'], { pos, vol: 0.4, range: 12, minGap: 0.03 });
    } else if (mat === MAT.glass) {
      for (let i = 0; i < 6; i++) spawnP(x, y, z, nx * 3 + rand(-2, 2), ny * 2 + rand(0, 3), nz * 3 + rand(-2, 2), rand(0.4, 0.8), rand(0.02, 0.05), 0xe9f6ff, 16, 1, 0);
      if (!quiet) playAny(['bi_glass1', 'impact_metal'], { pos, vol: 0.35, range: 12, minGap: 0.03 });
    } else {
      const dc = mat === MAT.dirt ? [0x8a7a5a, 0x9c8d6c, 0x6f6248] : [0xbfb6a5, 0xa49c8d, 0xd8d0c0];
      for (let i = 0; i < 6; i++) spawnP(x, y, z, nx * 3 + rand(-1.5, 1.5), ny * 3 + rand(0, 3), nz * 3 + rand(-1.5, 1.5), rand(0.3, 0.6), rand(0.03, 0.06), pick(dc), 16, 1, 0);
      for (let i = 0; i < 3; i++) spawnP(x + nx * 0.1, y + ny * 0.1, z + nz * 0.1, nx * 1.2 + rand(-0.5, 0.5), ny * 1.2 + rand(0, 0.8), nz * 1.2 + rand(-0.5, 0.5), rand(0.35, 0.55), rand(0.12, 0.2), dc[2], 0, 3, 0);
      if (!quiet) playAny([mat === MAT.dirt ? 'bi_dirt' + randi(1, 2) : 'bi_stone' + randi(1, 3), 'impact_concrete1'], { pos, vol: 0.38, range: 12, minGap: 0.03 });
    }
    if (ny < 0.99 || mat !== MAT.dirt) holeDecal(x, y, z, nx, ny, nz); else holeDecal(x, y, z, 0, 1, 0);
  },
  tracer(sx, sy, sz, ex, ey, ez, w = 1) {
    const dx = ex - sx, dy = ey - sy, dz = ez - sz, len = Math.hypot(dx, dy, dz);
    if (len < 1.5) return;
    Fx.tracers.push({ sx, sy, sz, dx: dx / len, dy: dy / len, dz: dz / len, len, age: 0, speed: 420, w: 0.035 * w });
  },
  muzzle(x, y, z, scale = 1) {
    const f = Fx.flashes.find(f => f.t <= 0) || Fx.flashes[0];
    f.s.position.set(x, y, z); f.s.scale.setScalar(rand(0.5, 0.8) * scale); f.s.material.rotation = rand(0, TAU);
    f.s.visible = true; f.t = 0.05;
  },
  clear() {
    Fx.n = 0; Fx.mesh.count = 0; Fx.emitters.length = 0; Fx.tracers.length = 0;
    Fx.decalB.count = 0; Fx.decalH.count = 0; Fx.decalBi = 0; Fx.decalHi = 0;
  },
});
