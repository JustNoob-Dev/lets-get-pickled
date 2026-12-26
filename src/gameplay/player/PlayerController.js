import * as THREE from 'three';
import { COURT } from '../../constants.js';

const BASE_REACH = 1.85;
const LUNGE_REACH_BONUS = 0.50;
const LUNGE_DURATION = 0.20;
const LUNGE_RECOVERY = 0.16;
const LUNGE_COOLDOWN = 0.70;
const LUNGE_STAMINA_COST = 0.22;

const ACCEL_RATE = 15.0;
const TURN_RATE = 24.0;
const DECEL_RATE = 16.0;

export class PlayerController {
  constructor(scene) {
    this.keys = {};
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.mouseActive = false;
    this.touchMove = { x: 0, z: 0 };

    // Velocity & movement state
    this.vel = new THREE.Vector2(0, 0);
    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.swingCooldown = 0;
    this.bufferedShot = null;

    // Lunge / dash state
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.recoveryTimer = 0;
    this.dashDir = new THREE.Vector2(0, 0);

    // Resources
    this.stamina = 1.0;
    this.ultiMeter = 25;

    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.aimRing = this._createAimRing(scene);
  }

  _createAimRing(scene) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    g.add(ring);

    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.y = 0.04;
    g.add(dot);

    g.visible = false;
    scene.add(g);
    this.aimRingMesh = ring;
    return g;
  }

  // Single source of truth for desktop + mobile directional input
  getMoveInput(courtFlipped) {
    let x = this.touchMove.x;
    let z = this.touchMove.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z += 1;
    if (courtFlipped) { x = -x; z = -z; }

    const mag = Math.hypot(x, z);
    if (mag > 1) {
      x /= mag;
      z /= mag;
    }
    return { x, z, mag: Math.min(1, mag) };
  }

  // Extended paddle reach strictly during active lunge window (+ brief follow-through)
  getHitReach() {
    const inLungeWindow = this.dashTimer > 0 || this.recoveryTimer > LUNGE_RECOVERY - 0.05;
    return inLungeWindow ? BASE_REACH + LUNGE_REACH_BONUS : BASE_REACH;
  }

  resetForMatch() {
    this.vel.set(0, 0);
    this.stamina = 1.0;
    this.ultiMeter = 25;
    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.swingCooldown = 0;
    this.bufferedShot = null;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.recoveryTimer = 0;
    this.aimRing.visible = false;
  }

  resetForPoint() {
    this.vel.set(0, 0);
    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.swingCooldown = 0;
    this.bufferedShot = null;
    this.dashTimer = 0;
    this.recoveryTimer = 0;
    this.aimRing.visible = false;
  }

  // Classify charge ratio into distinct shot tiers: dink | normal | power
  classifyChargeShot(chargeRatio) {
    if (chargeRatio < 0.24) return 'dink';
    if (chargeRatio < 0.46) return 'normal';
    return 'power';
  }

  getAimTarget(camera, courtFlipped, shotType, powerRatio, playerX = 0) {
    let tx = -Math.sign(playerX || 1) * 1.15; // Natural cross-court default
    let tz = -4.0;

    if (this.mouseActive) {
      this.raycaster.setFromCamera(this.mouseNdc, camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        tx = THREE.MathUtils.clamp(hit.x, -COURT.HALF_WIDTH + 0.28, COURT.HALF_WIDTH - 0.28);
        tz = THREE.MathUtils.clamp(hit.z, -COURT.HALF_LENGTH + 0.28, -0.8);
      }
    } else {
      const input = this.getMoveInput(courtFlipped);
      if (Math.abs(input.x) > 0.15) {
        // Explicit cross-court or down-the-line steering
        tx = input.x * (COURT.HALF_WIDTH - 0.45);
      }
      if (shotType === 'dink') {
        tz = -1.45 + input.z * 0.45;
      } else if (shotType === 'lob') {
        tz = -5.75 + input.z * 0.45;
      } else if (shotType === 'power') {
        tz = -4.6 + input.z * 1.65;
      } else {
        // Normal balanced shot
        tz = -3.7 + input.z * 1.75;
      }
    }

    if (shotType === 'dink') {
      tz = THREE.MathUtils.clamp(tz, -COURT.KITCHEN - 0.15, -0.85);
    } else if (shotType === 'lob') {
      tz = THREE.MathUtils.clamp(tz, -COURT.HALF_LENGTH + 0.35, -4.75);
    } else if (shotType === 'normal') {
      tz = THREE.MathUtils.clamp(tz, -COURT.HALF_LENGTH + 0.55, -2.1);
    } else if (powerRatio > 0.76) {
      // Overcharging power adds realistic depth risk (can sail long!)
      tz -= (powerRatio - 0.74) * 4.2;
    }

    return { tx, tz };
  }

  tryDash(courtFlipped, sound) {
    if (this.dashCooldown > 0 || this.dashTimer > 0 || this.recoveryTimer > 0) return false;
    if (this.stamina < LUNGE_STAMINA_COST) return false;

    const input = this.getMoveInput(courtFlipped);
    if (input.mag < 0.1) return false;

    this.dashDir.set(input.x / input.mag, input.z / input.mag);
    this.dashTimer = LUNGE_DURATION;
    this.recoveryTimer = 0;
    this.dashCooldown = LUNGE_COOLDOWN;
    this.stamina = Math.max(0, this.stamina - LUNGE_STAMINA_COST);
    sound.playDashSqueak();
    return true;
  }

  update(dt, human, { state, servingTeam, serveSide = 1, courtFlipped, camera, elapsed, hud, sound, onBufferedHit }) {
    const input = this.getMoveInput(courtFlipped);
    const hasInput = input.mag > 0.08;

    // Update lunge, swing & cooldown timers
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.swingCooldown > 0) this.swingCooldown = Math.max(0, this.swingCooldown - dt);

    let lungeProgress = 0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      lungeProgress = Math.max(0, this.dashTimer / LUNGE_DURATION);
      if (this.dashTimer <= 0) {
        this.dashTimer = 0;
        this.recoveryTimer = LUNGE_RECOVERY;
      }
    } else if (this.recoveryTimer > 0) {
      this.recoveryTimer = Math.max(0, this.recoveryTimer - dt);
    }

    // Stamina drain & recovery
    if (this.dashTimer > 0) {
      this.stamina = Math.max(0, this.stamina - dt * 0.12);
    } else if (hasInput) {
      this.stamina = Math.max(0.05, this.stamina - dt * 0.042);
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.25);
    }

    // Target velocity with frame-rate-independent acceleration, snappy turn braking & smooth decel
    const fatigueMult = 0.72 + 0.28 * this.stamina;
    const baseSpeed = 5.9 * human.profile.speedBonus * fatigueMult;

    let desiredVx = 0;
    let desiredVz = 0;
    if (state === 'playing' || state === 'serve_wait') {
      if (this.dashTimer > 0) {
        // Controlled directional lunge burst tapering smoothly at end of lunge
        const burst = baseSpeed * (1.45 + 0.55 * lungeProgress);
        desiredVx = this.dashDir.x * burst;
        desiredVz = this.dashDir.y * burst;
      } else {
        let speedMult = this.charging ? 0.65 : 1.0;
        if (this.recoveryTimer > 0) speedMult *= 0.62; // brief athletic recovery plant
        desiredVx = input.x * baseSpeed * speedMult;
        desiredVz = input.z * baseSpeed * speedMult;
      }

      let rate = DECEL_RATE;
      if (this.dashTimer > 0) {
        rate = 28.0;
      } else if (hasInput) {
        const dot = this.vel.x * desiredVx + this.vel.y * desiredVz;
        rate = dot < 0 ? TURN_RATE : ACCEL_RATE;
        // Occasional crisp sneaker squeak on sharp lateral direction reversals!
        if (sound && dot < -4.0 && Math.abs(this.vel.x) > 2.2) {
          sound.playDashSqueak();
        }
      }

      const blend = 1 - Math.exp(-rate * dt);
      this.vel.x += (desiredVx - this.vel.x) * blend;
      this.vel.y += (desiredVz - this.vel.y) * blend;

      if (!hasInput && this.vel.lengthSq() < 0.0025) {
        this.vel.set(0, 0);
      }

      // Apply movement and strictly enforce court boundaries (preventing wall/net exploits)
      human.pos.x += this.vel.x * dt;
      human.pos.z += this.vel.y * dt;

      const isHumanServing = state === 'serve_wait' && servingTeam === 'you';
      const minX = isHumanServing ? (serveSide > 0 ? 0.25 : -COURT.HALF_WIDTH) : -COURT.HALF_WIDTH - 1.5;
      const maxX = isHumanServing ? (serveSide > 0 ? COURT.HALF_WIDTH : -0.25) : COURT.HALF_WIDTH + 1.5;
      const minZ = isHumanServing ? COURT.HALF_LENGTH + 0.15 : 0.48;
      const maxZ = COURT.HALF_LENGTH + 2.1;

      if (human.pos.x < minX) { human.pos.x = minX; if (this.vel.x < 0) this.vel.x = 0; }
      else if (human.pos.x > maxX) { human.pos.x = maxX; if (this.vel.x > 0) this.vel.x = 0; }

      if (human.pos.z < minZ) { human.pos.z = minZ; if (this.vel.y < 0) this.vel.y = 0; }
      else if (human.pos.z > maxZ) { human.pos.z = maxZ; if (this.vel.y > 0) this.vel.y = 0; }
    } else {
      this.vel.set(0, 0);
    }

    const currentSpeed = this.vel.length();
    if (sound && state === 'playing' && currentSpeed > 2.0 && this.dashTimer <= 0) {
      sound.playFootstep(currentSpeed > 4.6);
    }

    // Smoothly turn body slightly toward movement direction while staying oriented to the net
    const lateralNorm = THREE.MathUtils.clamp(this.vel.x / Math.max(1, baseSpeed), -1, 1);
    const forwardNorm = THREE.MathUtils.clamp(this.vel.y / Math.max(1, baseSpeed), -1, 1);
    const targetRot = Math.PI + lateralNorm * 0.35;
    human.facingY += (targetRot - human.facingY) * (1 - Math.exp(-12 * dt));
    human.visual.root.position.copy(human.pos);
    human.visual.root.rotation.y = human.facingY;

    // Charge & timing bar update with shot-type color-coded aim ring
    if (this.charging && state === 'playing') {
      this.chargeTime = Math.min(1.0, this.chargeTime + dt * 1.42);
      human.visual.setCharge(this.chargeTime);
      hud.setTimingVisible(true);
      hud.setTimingCursor(this.chargeTime);

      const previewType = this.classifyChargeShot(this.chargeTime);
      const { tx, tz } = this.getAimTarget(camera, courtFlipped, previewType, this.chargeTime, human.pos.x);
      this.aimRing.visible = true;
      this.aimRing.position.set(tx, 0, tz);
      if (this.aimRingMesh) {
        const ringColor =
          previewType === 'dink' ? 0x38bdf8 :
          previewType === 'normal' ? 0x7ae582 :
          this.chargeTime > 0.76 ? 0xef4444 : 0xffd23f;
        this.aimRingMesh.material.color.setHex(ringColor);
      }
    } else {
      human.visual.setCharge(0);
      this.aimRing.visible = false;
      hud.setTimingVisible(false);
    }

    if (this.swingBuffer > 0) {
      this.swingBuffer = Math.max(0, this.swingBuffer - dt);
      if (this.bufferedShot && onBufferedHit(this.bufferedShot.type, this.bufferedShot.charge)) {
        this.swingBuffer = 0;
        this.bufferedShot = null;
      } else if (this.swingBuffer === 0 && this.bufferedShot) {
        // Expired swing buffer plays a clean missed-shot whiff animation
        human.visual.triggerSwing('whiff');
        this.bufferedShot = null;
      }
    }

    hud.setKitchenWarning(state === 'playing' && human.pos.z < COURT.KITCHEN);
    hud.setStamina(this.stamina);

    // Synchronize movement lean & lunge pose with CharacterAnimator
    if (human.visual.setMovementState) {
      human.visual.setMovementState({
        leanX: lateralNorm,
        leanZ: forwardNorm,
        lungeProgress,
      });
    }
    human.visual.updateAnimation(dt, currentSpeed, elapsed);
  }
}
