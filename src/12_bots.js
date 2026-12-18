// ============================================================
//  RECESS — bots.js : nav grid, A*, and bot brains (host only)
// ============================================================
const Nav = { nodes: null, built: false };
const NAV_CELL = 1.0;
let NAV_X0 = -49.5, NAV_Z0 = -44.5, NAV_NX = 100, NAV_NZ = 90;
// nav grid covers World.bounds (per map)
function navSetBounds() { const b = World.bounds; NAV_X0 = b.x0 + 0.5; NAV_Z0 = b.z0 + 0.5; NAV_NX = Math.round(b.x1 - b.x0); NAV_NZ = Math.round(b.z1 - b.z0); }

// nav grids are cached per map + prop layout (built once per session)
const NAV_CACHE = new Map();
function navKey() { return (World.mapId || 'school') + '/' + (World.propMode || 'ffa') + '/' + World.solids.length; }
function buildNav() {
  if (Nav.built) return;
  const g = navGen(); while (!g.next().done);
}
// build in slices of ~budgetMs so a loading screen can keep animating
async function buildNavAsync(onProg, budgetMs = 14) {
  if (Nav.built) { onProg && onProg(1); return; }
  const g = navGen();
  for (;;) {
    const t0 = performance.now(); let r;
    while (!(r = g.next()).done && performance.now() - t0 < budgetMs);
    if (r.done) break;
    onProg && onProg(r.value);
    await yieldFrame();
  }
  onProg && onProg(1);
}
function yieldFrame() { return new Promise(res => { let done = false; const f = () => { if (!done) { done = true; res(); } }; requestAnimationFrame(f); setTimeout(f, 40); }); }
function* navGen() {
  navSetBounds();
  const key = navKey(), hit = NAV_CACHE.get(key);
  if (hit) { Nav.nodes = hit.nodes; Nav.byCell = hit.byCell; Nav.built = true; return; }
  const nodes = []; const byCell = new Array(NAV_NX * NAV_NZ);
  for (let j = 0; j < NAV_NZ; j++) { yield j / NAV_NZ * 0.7; for (let i = 0; i < NAV_NX; i++) {
    const x = NAV_X0 + i * NAV_CELL, z = NAV_Z0 + j * NAV_CELL;
    const levels = new Set([0]);
    queryArea(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    for (const s of queryArea.s) if (x >= s.x0 - 0.2 && x <= s.x1 + 0.2 && z >= s.z0 - 0.2 && z <= s.z1 + 0.2) levels.add(Math.round(s.y1 * 100) / 100);
    for (const r of queryArea.r) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) levels.add(Math.round(rampTop(r, x, z) * 100) / 100);
    const list = [];
    for (const y of levels) {
      if (y > 9) continue;
      const fy = Math.max(0, floorHeight(x, z, 0.3, y + 0.05));
      if (Math.abs(fy - y) > 0.06) continue;
      if (!spaceFree(x, y, z, 0.42, 1.75)) continue;
      if (list.some(n => Math.abs(n.y - y) < 0.3)) continue;
      const n = { id: nodes.length, i, j, x, y, z, nb: [] };
      nodes.push(n); list.push(n);
    }
    byCell[j * NAV_NX + i] = list;
  } }
  // edges
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let ni = 0;
  for (const n of nodes) {
    if ((ni++ & 255) === 0) yield 0.7 + 0.3 * ni / nodes.length;
    for (const [di, dj] of dirs) {
      const ii = n.i + di, jj = n.j + dj;
      if (ii < 0 || jj < 0 || ii >= NAV_NX || jj >= NAV_NZ) continue;
      for (const m of byCell[jj * NAV_NX + ii]) {
        const dy = m.y - n.y;
        const diag = di && dj;
        let type = 0;
        if (Math.abs(dy) <= 0.6) type = 0;            // walk
        else if (dy > 0.6 && dy <= 1.3 && !diag) type = 1; // jump/mantle up
        else if (dy < -0.6 && dy >= -4.6 && !diag) type = 2; // drop down
        else continue;
        const mx = (n.x + m.x) / 2, mz = (n.z + m.z) / 2;
        const my = Math.max(n.y, m.y);
        if (!spaceFree(mx, my + (type === 0 ? 0.05 : 0), mz, 0.36, 1.7)) continue;
        if (diag) { // no corner cutting
          if (!spaceFree(n.x + di * NAV_CELL, n.y + 0.1, n.z, 0.3, 1.6) || !spaceFree(n.x, n.y + 0.1, n.z + dj * NAV_CELL, 0.3, 1.6)) continue;
        }
        n.nb.push({ m, c: Math.hypot(m.x - n.x, m.z - n.z) + (type === 1 ? 1.5 : type === 2 ? 0.8 : 0) + Math.abs(dy) * 0.3, type });
      }
    }
  }
  Nav.nodes = nodes; Nav.byCell = byCell; Nav.built = true;
  NAV_CACHE.set(key, { nodes, byCell });
}
function navNearest(x, y, z) {
  const ci = Math.round((x - NAV_X0) / NAV_CELL), cj = Math.round((z - NAV_Z0) / NAV_CELL);
  let best = null, bd = 1e9;
  for (let r = 0; r <= 3 && !best; r++) {
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= NAV_NX || j >= NAV_NZ) continue;
      for (const n of Nav.byCell[j * NAV_NX + i]) {
        if (n.nb.length === 0) continue;
        const d = (n.x - x) ** 2 + ((n.y - y) * 3) ** 2 + (n.z - z) ** 2;
        if (d < bd) { bd = d; best = n; }
      }
    }
  }
  return best;
}
// A* with a binary heap
function navPath(from, to) {
  if (!from || !to) return null;
  const N = Nav.nodes.length;
  if (!Nav.g || Nav.g.length !== N) { Nav.g = new Float32Array(N); Nav.came = new Int32Array(N); Nav.stamp = new Int32Array(N); Nav.closed = new Int32Array(N); Nav.cur = 0; }
  const g = Nav.g, came = Nav.came, stamp = Nav.stamp, closed = Nav.closed; const st = ++Nav.cur;
  const heap = [], hf = [];
  const push = (id, f) => { heap.push(id); hf.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break;[heap[p], heap[i]] = [heap[i], heap[p]];[hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const lid = heap.pop(), lf = hf.pop(); if (heap.length) { heap[0] = lid; hf[0] = lf; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break;[heap[m], heap[i]] = [heap[i], heap[m]];[hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } } return top; };
  const h = n => Math.hypot(n.x - to.x, n.z - to.z) + Math.abs(n.y - to.y);
  g[from.id] = 0; stamp[from.id] = st; came[from.id] = -1; push(from.id, h(from));
  let iter = 0;
  while (heap.length && iter++ < 9000) {
    const id = pop();
    if (closed[id] === st) continue; closed[id] = st;
    if (id === to.id) {
      const path = []; let c = id; while (c !== -1) { path.push(Nav.nodes[c]); c = came[c]; }
      return path.reverse();
    }
    const n = Nav.nodes[id];
    for (const e of n.nb) {
      const mid = e.m.id, ng = g[id] + e.c;
      if (stamp[mid] !== st || ng < g[mid]) { stamp[mid] = st; g[mid] = ng; came[mid] = id; push(mid, ng + h(e.m)); }
    }
  }
  return null;
}

// ------------------------------------------------------------
//  Bot brain
// ------------------------------------------------------------
const BOT_DIFF = [
  { name: 'Easy', react: 0.7, err: 0.085, turn: 3.6, spread: 1.7, burst: [2, 4], pause: [0.35, 0.8], strafe: 0.6 },
  { name: 'Normal', react: 0.42, err: 0.05, turn: 6.5, spread: 1.25, burst: [3, 7], pause: [0.2, 0.5], strafe: 0.85 },
  { name: 'Hard', react: 0.25, err: 0.026, turn: 11, spread: 1.0, burst: [5, 10], pause: [0.1, 0.3], strafe: 1 },
];

class BotBrain {
  constructor(p) {
    this.p = p; this.m = new Mover();
    this.path = null; this.pi = 0; this.goal = null; this.target = null; this.seenT = 0; this.lastSeen = null; this.lostT = 0;
    this.think = 0; this.strafeDir = 1; this.strafeT = 0; this.burst = 0; this.pauseT = 0; this.nextFire = 0;
    this.aimYaw = 0; this.aimPitch = 0; this.errX = 0; this.errY = 0; this.errT = 0; this.stuckT = 0; this.lastPos = new V3();
    this.ammo = 0; this.reloadT = 0; this.weapon = 'ar'; this.crouchT = 0; this.jumpReq = false; this.meleeCd = 0; this.repathT = 0;
  }
  spawn(x, y, z, yaw) {
    this.m.reset(x, y, z, yaw);
    this.aimYaw = yaw; this.aimPitch = 0;
    this.weapon = pick(PRIMARIES);
    if (Math.random() < 0.15) this.weapon = 'pistol';
    this.ammo = WEAPONS[this.weapon].mag; this.reloadT = 0;
    this.path = null; this.target = null; this.lastSeen = null; this.goal = null;
  }
  diff() { return BOT_DIFF[G.match.botDiff] || BOT_DIFF[1]; }
  update(dt) {
    const p = this.p, m = this.m, D = this.diff(), W = WEAPONS[this.weapon];
    this.think -= dt; this.meleeCd -= dt; this.repathT -= dt;
    const eye = m.pos.y + m.eye;
    if (this.think <= 0) {
      this.think = 0.15 + Math.random() * 0.1;
      this.pickTarget(eye);
      if (!this.visible) this.listen();
    }
    let inp = { fwd: 0, right: 0, jump: false, jumpHeld: false, sprint: false, crouchHeld: false, crouchPressed: false, speedMul: W.speed, ads: false };
    const tgt = this.target && G.players.get(this.target);
    const tState = tgt && hostState(tgt);
    let wantYaw = this.aimYaw, wantPitch = 0;
    if (tgt && tState && tgt.alive && this.visible) {
      // ---- engage ----
      const tx = tState.x, ty = tState.y + (tState.crouch ? 1.0 : 1.35), tz = tState.z;
      const dx = tx - m.pos.x, dy = ty - eye, dz = tz - m.pos.z, dist = Math.hypot(dx, dz);
      this.errT -= dt;
      if (this.errT <= 0) { this.errT = rand(0.25, 0.6); const self = m.hSpeed(), e = D.err * (1 + dist / 40) * (tState.speed > 4 ? 1.5 : 1) * (self > 3.5 ? 1.7 : self < 0.8 ? 0.8 : 1) * (m.ground ? 1 : 2); this.errX = rand(-e, e); this.errY = rand(-e, e) * 0.6; }
      wantYaw = Math.atan2(-dx, -dz) + this.errX;
      wantPitch = Math.atan2(dy, dist) + this.errY;
      this.seenT += dt;
      // preferred distance
      const ty_ = W.type;
      const pref = ty_ === 'Shotgun' ? 4 : ty_ === 'SMG' || ty_ === 'Machine Pistol' ? 9 : W.scope ? 30 : ty_ === 'Marksman' ? 22 : W.slot === 1 ? 12 : 16;
      const toYaw = Math.atan2(-dx, -dz);
      const rel = angDiff(this.aimYaw, toYaw);
      let mvF = dist > pref + 4 ? 1 : dist < pref - 3 ? -1 : 0;
      if (p.hp < 35 && dist > 5 && this.seenT > 0.4) mvF = -1; // hurt: back off while shooting
      if (W.melee) { mvF = 1; if (dist > 4) inp.sprint = true; }   // knife only: close the gap
      this.strafeT -= dt;
      if (this.strafeT <= 0) { this.strafeT = rand(0.4, 1.3); this.strafeDir = Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.15 * D.strafe) this.jumpReq = true; if (Math.random() < 0.2 && this.weapon !== 'shotgun') this.crouchT = rand(0.5, 1.2); }
      inp.fwd = Math.cos(rel) * mvF; inp.right = -Math.sin(rel) * mvF + this.strafeDir * D.strafe;
      if (W.scope && dist > 12) { inp.ads = this.seenT > 0.25; inp.right *= 0.3; }
      if (this.crouchT > 0) { this.crouchT -= dt; inp.crouchHeld = true; }
      // shooting
      const aimed = Math.abs(angDiff(this.aimYaw, wantYaw)) < 0.12 + 0.6 / Math.max(2, dist);
      if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.ammo = W.mag; }
      else if (W.melee) { if (dist < 2.4 && this.meleeCd <= 0) { this.meleeCd = 0.6; hostBotMelee(p, this, tgt); } }
      else if (dist < 2.4 && this.meleeCd <= 0 && Math.random() < (isDF() ? 0.15 : 0.6)) { this.meleeCd = 0.8; hostBotMelee(p, this, tgt); }
      else if (this.seenT > D.react * (m.hSpeed() < 1 ? DF_TUNE.holdReact : m.hSpeed() > 4 ? 1.2 : 1) && aimed && G.hostT >= this.nextFire) { // holding an angle = faster reaction
        if (this.pauseT > 0) this.pauseT -= dt;
        else {
          hostBotFire(p, this, W, D);
          this.ammo--;
          this.nextFire = G.hostT + 60 / W.rpm * (W.auto ? 1 : rand(1.2, 2.2));
          this.burst--;
          if (this.burst <= 0) { this.burst = randi(D.burst[0], D.burst[1]); this.pauseT = W.auto ? rand(D.pause[0], D.pause[1]) : 0; }
          if (this.ammo <= 0) { this.reloadT = W.reload * (W.ammoKind === 'shell' ? W.mag * 0.6 : 1); }
        }
      }
      this.lastSeen = { x: tx, y: tState.y, z: tz }; this.lostT = 0; this.path = null;
      this.mem = { x: tx, y: tState.y, z: tz, t: G.hostT };
    } else {
      this.seenT = 0;
      if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.ammo = W.mag; }
      else if (this.ammo < W.mag * 0.5 && !tgt) { this.reloadT = W.reload; }
      // ---- navigate ----
      if (!this.path || this.pi >= this.path.length) {
        if (this.repathT <= 0) {
          this.repathT = 0.6;
          let goal;
          if (this.dgoal && !(this.lastSeen && this.lostT < 2.5)) goal = this.dgoal;
          else if (this.lastSeen && this.lostT < 5) goal = this.lastSeen;
          else if (this.heard && G.hostT - this.heard.t < 4) goal = this.heard;
          else { const hsp = pick(World.hotspots); goal = { x: hsp[0], y: hsp[1], z: hsp[2] }; }
          this.lastSeen = null;
          this.path = navPath(navNearest(m.pos.x, m.pos.y, m.pos.z), navNearest(goal.x, goal.y, goal.z));
          this.pi = 1;
        }
      }
      this.lostT += dt;
      const dg = this.dgoal, atGoal = dg && Math.hypot(dg.x - m.pos.x, dg.z - m.pos.z) < 1.1 && Math.abs(dg.y - m.pos.y) < 1.2;
      const mem = this.mem && G.hostT - this.mem.t < 3 && Math.hypot(this.mem.x - m.pos.x, this.mem.z - m.pos.z) < 40 ? this.mem : null;
      const memYaw = mem ? Math.atan2(-(mem.x - m.pos.x), -(mem.z - m.pos.z)) : null;
      if (atGoal || this.dhold) {
        this.path = null; this.stuckT = 0; this.lastPos.copy(m.pos);
        if (this.dcrouch) inp.crouchHeld = true;
        const scan = this.busy || mem ? 0 : this.fidget(inp, dt);
        if (memYaw != null) wantYaw = memYaw + scan * 0.3;
        else if (this.dwatch != null) wantYaw = this.dwatch + Math.sin(G.hostT * 0.7 + this.p.id.length) * 0.3 + scan;
        else wantYaw = this.aimYaw + scan * dt * 2;
      } else if (this.path && this.pi < this.path.length) {
        // lookahead skip
        while (this.pi + 1 < this.path.length) {
          const a = this.path[this.pi], b = this.path[this.pi + 1];
          if (Math.abs(b.y - m.pos.y) < 0.4 && Math.abs(a.y - m.pos.y) < 0.4 && Math.hypot(a.x - m.pos.x, a.z - m.pos.z) < 1.2) this.pi++; else break;
        }
        const n = this.path[this.pi];
        const dx = n.x - m.pos.x, dz = n.z - m.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.55 && Math.abs(n.y - m.pos.y) < 1.4) this.pi++;
        const moveYaw = Math.atan2(-dx, -dz);
        // pre-aim where an enemy was last seen/heard while moving; otherwise look where we go
        wantYaw = memYaw != null ? memYaw : moveYaw;
        const rel = angDiff(this.aimYaw, moveYaw);
        inp.fwd = Math.cos(rel); inp.right = -Math.sin(rel);
        inp.sprint = Math.abs(rel) < 0.5 && memYaw == null;
        if (n.y - m.pos.y > 0.55) { inp.jump = m.ground; inp.jumpHeld = true; }
        if (Math.random() < 0.004 && inp.sprint) inp.crouchPressed = true; // occasional slide
        wantPitch = mem ? Math.atan2(mem.y + 1.3 - eye, Math.max(1, Math.hypot(mem.x - m.pos.x, mem.z - m.pos.z))) : 0;
      } else if (!dg) { inp.fwd = 0.3; this.path = null; }
      else if (dg) { const ddx = dg.x - m.pos.x, ddz = dg.z - m.pos.z; wantYaw = Math.atan2(-ddx, -ddz); const rel = angDiff(this.aimYaw, wantYaw); inp.fwd = Math.cos(rel) * 0.7; inp.right = -Math.sin(rel) * 0.7; }
      if (this.walk) { inp.sprint = false; inp.speedMul *= 0.62; }
      // stuck check
      if (!atGoal && !this.dhold) this.stuckT += dt;
      if (this.stuckT > 1.2) {
        if (m.pos.distanceTo(this.lastPos) < 0.6) { this.jumpReq = true; this.path = null; this.repathT = 0; this.lastSeen = null; }
        this.stuckT = 0; this.lastPos.copy(m.pos);
      }
    }
    // personal space: sidestep players we are about to walk into
    this.sepT = (this.sepT || 0) - dt;
    if (this.sepT <= 0) {
      this.sepT = 0.2; this.sep = null;
      for (const q of G.players.values()) {
        if (q === p || !q.alive) continue;
        const s = q.brain ? q.brain.m.pos : hostState(q); if (!s) continue;
        const dx = m.pos.x - s.x, dz = m.pos.z - s.z, d = Math.hypot(dx, dz);
        if (d < 1.1 && Math.abs(m.pos.y - s.y) < 1.5) { this.sep = { x: d > 0.01 ? dx / d : rand(-1, 1), z: d > 0.01 ? dz / d : rand(-1, 1) }; break; }
      }
    }
    if (this.sep) { const rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw); inp.right = clamp(inp.right + (this.sep.x * rx + this.sep.z * rz) * 0.9, -1, 1); }
    if (this.jumpReq) { inp.jump = true; inp.jumpHeld = true; this.jumpReq = false; }
    // turn toward desired angles with limited speed
    const ty = D.turn * dt;
    this.aimYaw += clamp(angDiff(this.aimYaw, wantYaw), -ty, ty);
    this.aimPitch += clamp(wantPitch - this.aimPitch, -ty, ty);
    this.aimPitch = clamp(this.aimPitch, -1.3, 1.3);
    m.yaw = this.aimYaw; m.pitch = this.aimPitch;
    m.step(dt, inp);
    for (const e of m.events) if (e === 'step' || (e && e.land)) { /* footsteps derived client-side */ }
  }
  pickTarget(eye) {
    const m = this.m;
    let best = null, bd = 1e9;
    this.visible = false;
    for (const q of G.players.values()) {
      if (q === this.p || !q.alive) continue;
      if (isDF() && q.team === this.p.team) continue;
      const s = hostState(q); if (!s) continue;
      const dx = s.x - m.pos.x, dz = s.z - m.pos.z, d = Math.hypot(dx, dz);
      const W0 = WEAPONS[this.weapon] || {};
      if (d > (W0.scope ? 85 : W0.type === 'Shotgun' ? 30 : W0.slot === 1 ? 45 : 58)) continue;
      const ang = Math.abs(angDiff(this.aimYaw, Math.atan2(-dx, -dz)));
      const aware = ang < 1.15 || d < 7 || (G.hostT - (q.lastFire || -9) < 1.5 && d < 40) || (this.p.lastAttacker === q.id && G.hostT - this.p.lastDmgT < 2);
      if (!aware) continue;
      if (q.adm && q.adm.invis) continue;
      if (!lineOfSight(m.pos.x, eye, m.pos.z, s.x, s.y + 1.3, s.z)) continue;
      if (smokeBlocks(m.pos.x, eye, m.pos.z, s.x, s.y + 1.3, s.z)) continue;
      if ((this.flashUntil || 0) > G.hostT) continue;
      const score = d + (q.id === this.target ? -8 : 0) + (q.id === this.p.lastAttacker ? -10 : 0);
      if (score < bd) { bd = score; best = q; }
    }
    if (best) { if (this.target !== best.id) this.seenT = 0; this.target = best.id; this.visible = true; }
    else { this.visible = false; if (this.target && this.lostT > 5) this.target = null; }
  }
  hear(x, y, z) { this.heard = { x, y, z, t: G.hostT }; }
  // gunfire within earshot (and sprinting footsteps up close) → remember the spot and turn to it
  listen() {
    const m = this.m; let best = null, bd = 1e9;
    for (const q of G.players.values()) {
      if (q === this.p || !q.alive || (isDF() && q.team === this.p.team) || (isPH() && q.role === this.p.role)) continue;
      const s = hostState(q); if (!s) continue;
      const d = Math.hypot(s.x - m.pos.x, s.z - m.pos.z);
      const shot = G.hostT - (q.lastFire || -9) < 0.5 && d < 45, steps = (s.speed || 0) > 5.2 && !s.crouch && d < 11;
      if ((shot || steps) && d < bd) { bd = d; best = s; }
    }
    if (best) { this.hear(best.x, best.y, best.z); if (!this.mem || G.hostT - this.mem.t > 1) this.mem = { x: best.x, y: best.y, z: best.z, t: G.hostT }; }
  }
  // small "alive" motions while holding a spot: jiggle peeks, side steps, crouch toggles, scanning
  fidget(inp, dt) {
    const F = this.fid || (this.fid = { t: rand(0.3, 1.5), act: 'none', d: 0, dur: 1, dir: 1, c: false });
    F.t -= dt; F.d += dt;
    if (F.t <= 0) {
      const r = Math.random();
      F.act = r < 0.28 ? 'jiggle' : r < 0.42 ? 'step' : r < 0.56 ? 'crouch' : r < 0.82 ? 'scan' : 'none';
      F.dur = F.t = F.act === 'jiggle' ? rand(0.45, 0.8) : F.act === 'step' ? 0.35 : F.act === 'crouch' ? rand(0.7, 1.5) : F.act === 'scan' ? rand(1.2, 2.2) : rand(0.8, 2.2);
      F.d = 0; F.dir = Math.random() < 0.5 ? -1 : 1;
    }
    const u = clamp(F.d / F.dur, 0, 1);
    if (F.act === 'jiggle') { inp.right = (u < 0.5 ? 1 : -1) * F.dir; inp.speedMul *= 0.9; }
    else if (F.act === 'step') { inp.right = F.dir * 0.7; inp.speedMul *= 0.55; }
    else if (F.act === 'crouch') inp.crouchHeld = !inp.crouchHeld;
    else if (F.act === 'scan') return Math.sin(u * Math.PI * 2) * 0.75;
    return 0;
  }
}
