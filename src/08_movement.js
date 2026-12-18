// ============================================================
//  RECESS — movement.js : shared character controller (players + bots)
//  Fast, CODM-style: sprint, slide, slide-jump, bunny hop, mantle
// ============================================================
const MOVE = {
  WALK: 5.5, SPRINT: 8.1, CROUCH: 2.8, ADS: 0.62,
  ACCEL: 13, FRICTION: 9, STOP: 2.0, AIR_ACCEL: 14,
  GRAV: 21, JUMP: 7.4, STEP: 0.55,
  SLIDE_SPEED: 11.6, SLIDE_TIME: 0.8, SLIDE_FRICTION: 1.6, SLIDE_CD: 0.45, MAX_SPEED: 14,
  RAD: 0.38, H_STAND: 1.8, H_CROUCH: 1.25, H_SLIDE: 1.0,
  EYE_STAND: 1.62, EYE_CROUCH: 1.1, EYE_SLIDE: 0.86,
  MANTLE_REACH: 1.5, MANTLE_TIME: 0.32,
};

class Mover {
  constructor() {
    this.pos = new V3(); this.vel = new V3(); this.yaw = 0; this.pitch = 0;
    this.ground = false; this.crouch = 0; this.crouching = false; this.sliding = false; this.slideT = 0; this.slideCd = 0;
    this.sprinting = false; this.coyote = 0; this.jumpBuf = 0; this.mantle = null; this.height = MOVE.H_STAND;
    this.stepDist = 0; this.events = []; this.airTime = 0; this.floorY = 0;
  }
  reset(x, y, z, yaw) {
    this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = yaw || 0; this.pitch = 0;
    this.ground = true; this.crouch = 0; this.crouching = false; this.sliding = false; this.mantle = null; this.height = MOVE.H_STAND;
  }
  get eye() {
    if (this.mantle) return MOVE.EYE_STAND - 0.15;
    return this.sliding ? MOVE.EYE_SLIDE : lerp(MOVE.EYE_STAND, MOVE.EYE_CROUCH, this.crouch);
  }
  hSpeed() { return Math.hypot(this.vel.x, this.vel.z); }

  // input: {fwd, right, jump(pressed), jumpHeld, sprint, crouchHeld, crouchPressed, speedMul, ads, noSprint}
  step(dt, inp) {
    this.events.length = 0;
    moverCarry(this);
    const steps = dt > 1 / 70 ? 2 : 1, h = dt / steps;
    for (let i = 0; i < steps; i++) this._step(h, inp, i === 0);
  }
  _step(dt, inp, first) {
    const v = this.vel, p = this.pos;
    if (first && inp.jump) this.jumpBuf = 0.14;
    this.jumpBuf -= dt; this.slideCd -= dt; this.coyote -= dt;

    // ---- mantle in progress ----
    if (this.mantle) {
      const m = this.mantle; m.t += dt / MOVE.MANTLE_TIME;
      const k = Math.min(1, m.t);
      const ky = 1 - Math.pow(1 - Math.min(1, k / 0.65), 3);
      const kx = smooth(clamp((k - 0.35) / 0.65, 0, 1));
      p.set(lerp(m.x0, m.x1, kx), lerp(m.y0, m.y1, ky), lerp(m.z0, m.z1, kx));
      if (k >= 1) { this.mantle = null; v.set(m.fx * 4.5, 0, m.fz * 4.5); this.ground = true; this.events.push('mantleEnd'); }
      return;
    }

    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    // forward = -Z rotated by yaw
    const fx = -sy, fz = -cy, rx = cy, rz = -sy;
    let wx = fx * inp.fwd + rx * inp.right, wz = fz * inp.fwd + rz * inp.right;
    const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }

    // ---- sprint / crouch / slide state ----
    const canSprint = inp.sprint && inp.fwd > 0 && !inp.ads && !inp.noSprint && !this.crouching;
    this.sprinting = canSprint && this.ground && !this.sliding;
    if (inp.crouchPressed && first && this.ground && !this.sliding && this.slideCd <= 0 && inp.sprint && this.hSpeed() > 6 && inp.fwd > 0) {
      this.sliding = true; this.slideT = MOVE.SLIDE_TIME; this.slideCd = MOVE.SLIDE_CD + MOVE.SLIDE_TIME;
      const sp = Math.min(MOVE.MAX_SPEED, Math.max(this.hSpeed() + 2.2, MOVE.SLIDE_SPEED));
      const dl = wl > 0 ? 1 : 0;
      const dx = dl ? wx : fx, dz = dl ? wz : fz;
      v.x = dx * sp; v.z = dz * sp;
      this.events.push('slide');
    }
    if (this.sliding) {
      this.slideT -= dt;
      if (this.slideT <= 0 || this.hSpeed() < 3.2 || !this.ground) {
        this.sliding = false;
        this.crouching = inp.crouchHeld || !this.canStand();
      }
    } else {
      const want = inp.crouchHeld;
      if (want) this.crouching = true;
      else if (this.crouching && this.canStand()) this.crouching = false;
    }
    this.crouch = damp(this.crouch, this.crouching || this.sliding ? 1 : 0, 14, dt);
    this.height = this.sliding ? MOVE.H_SLIDE : this.crouching ? MOVE.H_CROUCH : MOVE.H_STAND;

    // ---- jump ----
    if (this.jumpBuf > 0 && (this.ground || this.coyote > 0) && !this.crouchingBlocked()) {
      this.jumpBuf = 0; this.coyote = 0;
      v.y = MOVE.JUMP;
      if (this.sliding) { this.sliding = false; this.events.push('slideJump'); const s = this.hSpeed(); if (s > 0.1) { const k = Math.min(MOVE.MAX_SPEED, s * 1.04) / s; v.x *= k; v.z *= k; } }
      if (this.crouching && this.canStand()) this.crouching = false;
      this.ground = false;
      this.events.push('jump');
    }

    // ---- horizontal velocity ----
    let maxS = this.sprinting ? MOVE.SPRINT : MOVE.WALK;
    if (this.crouching && !this.sliding) maxS = MOVE.CROUCH;
    if (inp.ads) maxS *= MOVE.ADS;
    maxS *= inp.speedMul || 1;
    if (this.ground) {
      if (this.sliding) {
        const s = this.hSpeed();
        // downhill boost on ramps
        const slope = this.floorSlope();
        let ns = s - MOVE.SLIDE_FRICTION * dt * Math.max(s, 4) * 0.35;
        if (slope) { const dot = (v.x * slope.x + v.z * slope.z) / (s || 1); ns += dot * 14 * dt; }
        ns = clamp(ns, 0, MOVE.MAX_SPEED);
        if (s > 0.01) { v.x *= ns / s; v.z *= ns / s; }
        // light steering
        if (wl > 0) { v.x += wx * 4 * dt; v.z += wz * 4 * dt; }
      } else {
        const s = this.hSpeed();
        if (s > 0.0001) {
          const drop = Math.max(s, MOVE.STOP) * MOVE.FRICTION * dt;
          const ns = Math.max(0, s - drop) / s; v.x *= ns; v.z *= ns;
        }
        if (wl > 0) {
          const cur = v.x * wx + v.z * wz, add = maxS - cur;
          if (add > 0) { const acc = Math.min(MOVE.ACCEL * dt * maxS, add); v.x += wx * acc; v.z += wz * acc; }
        }
      }
    } else {
      // air: steer toward wish direction while preserving momentum
      if (wl > 0) {
        const s = this.hSpeed(), target = Math.max(maxS, s);
        const tx = wx * target, tz = wz * target;
        const dx = tx - v.x, dz = tz - v.z, dl = Math.hypot(dx, dz);
        const mv = MOVE.AIR_ACCEL * dt;
        if (dl > mv) { v.x += dx / dl * mv; v.z += dz / dl * mv; } else { v.x = tx; v.z = tz; }
      }
    }
    const hs = this.hSpeed(); if (hs > MOVE.MAX_SPEED) { v.x *= MOVE.MAX_SPEED / hs; v.z *= MOVE.MAX_SPEED / hs; }

    // ---- move & collide ----
    const stepA = this.ground ? MOVE.STEP : 0.3;
    p.x += v.x * dt; p.z += v.z * dt;
    collideHorizontal(p, v, MOVE.RAD, this.height, stepA);
    moverPush(this, stepA);
    const Bd = World.bounds; p.x = clamp(p.x, Bd.x0 + 0.5, Bd.x1 - 0.5); p.z = clamp(p.z, Bd.z0 + 0.5, Bd.z1 - 0.5);

    const wasGround = this.ground;
    v.y -= MOVE.GRAV * dt;
    let ny = p.y + v.y * dt;
    const mvF = moverFloor(this, p.y + stepA);
    const floor = Math.max(0, floorHeight(p.x, p.z, MOVE.RAD * 0.8, p.y + stepA), mvF);
    this.onMv = this.onMvC && mvF >= floor ? this.onMvC : null;
    this.floorY = floor;
    if (wasGround && v.y <= 0 && floor < p.y && p.y - floor < 0.65) ny = floor; // stick to ramps/stairs going down
    if (ny <= floor) {
      if (!wasGround) { this.events.push({ land: -v.y, air: this.airTime }); }
      ny = floor; v.y = 0; this.ground = true; this.airTime = 0;
      if (this.jumpBuf > 0 && !wasGround) { /* bunny hop handled next frame by buffered jump */ }
    } else {
      if (wasGround) this.coyote = 0.1;
      this.ground = false; this.airTime += dt;
    }
    const ceil = ceilingHeight(p.x, p.z, MOVE.RAD * 0.85, p.y + this.height - 0.05);
    if (ny + this.height > ceil) { ny = ceil - this.height; if (v.y > 0) v.y = 0; }
    p.y = ny;
    if (p.y < -10) { p.y = 2; v.set(0, 0, 0); }

    // ---- mantle ----
    if (!this.ground && inp.fwd > 0 && inp.jumpHeld && !this.sliding) this.tryMantle(fx, fz);

    // ---- footsteps ----
    if (this.ground && !this.sliding) {
      this.stepDist += this.hSpeed() * dt;
      const stride = this.sprinting ? 2.4 : this.crouching ? 1.6 : 2.0;
      if (this.stepDist > stride) { this.stepDist = 0; if (!this.crouching && this.hSpeed() > 2.5) this.events.push('step'); }
    }
  }
  canStand() { return ceilingHeight(this.pos.x, this.pos.z, MOVE.RAD * 0.85, this.pos.y + 0.5) >= this.pos.y + MOVE.H_STAND; }
  crouchingBlocked() { return false; }
  floorSlope() {
    // returns downhill direction scaled by steepness if on a ramp
    const p = this.pos;
    queryArea(p.x - 0.2, p.z - 0.2, p.x + 0.2, p.z + 0.2);
    for (const r of queryArea.r) {
      if (p.x < r.x0 || p.x > r.x1 || p.z < r.z0 || p.z > r.z1) continue;
      if (Math.abs(rampTop(r, p.x, p.z) - p.y) > 0.15) continue;
      const k = r.axis === 'x' ? (r.h1 - r.h0) / (r.x1 - r.x0) : (r.h1 - r.h0) / (r.z1 - r.z0);
      return r.axis === 'x' ? { x: -k, z: 0 } : { x: 0, z: -k };
    }
    return null;
  }
  tryMantle(fx, fz) {
    const p = this.pos;
    const px = p.x + fx * (MOVE.RAD + 0.45), pz = p.z + fz * (MOVE.RAD + 0.45);
    const top = floorHeight(px, pz, 0.12, p.y + MOVE.MANTLE_REACH);
    if (top < p.y + 0.5 || top > p.y + MOVE.MANTLE_REACH) return;
    // must be a real ledge in front (blocked at body height)
    if (spaceFree(px, p.y + 0.3, pz, MOVE.RAD * 0.7, 0.3)) return;
    const tx = p.x + fx * (MOVE.RAD + 0.55), tz = p.z + fz * (MOVE.RAD + 0.55);
    if (!spaceFree(tx, top, tz, MOVE.RAD * 0.9, MOVE.H_CROUCH)) return;
    if (ceilingHeight(p.x, p.z, MOVE.RAD * 0.8, p.y + this.height - 0.05) < top + MOVE.H_CROUCH) return;
    this.mantle = { t: 0, x0: p.x, y0: p.y, z0: p.z, x1: tx, y1: top + 0.01, z1: tz, fx, fz };
    this.vel.set(0, 0, 0);
    this.events.push('mantle');
  }
}
