import * as THREE from 'three';
import { COURT } from '../../constants.js';

export class PlayerController {
  constructor(scene) {
    this.keys = {};
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.mouseActive = false;
    this.touchMove = { x: 0, z: 0 };

    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.bufferedShot = null;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashDir = new THREE.Vector2(0, 0);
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
    return g;
  }

  resetForMatch() {
    this.stamina = 1.0;
    this.ultiMeter = 25;
    this.charging = false;
    this.chargeTime = 0;
    this.swingBuffer = 0;
    this.bufferedShot = null;
    this.aimRing.visible = false;
  }

  resetForPoint() {
    this.charging = false;
    this.chargeTime = 0;
    this.aimRing.visible = false;
  }

  getAimTarget(camera, courtFlipped, shotType, powerRatio) {
    let tx = 0;
    let tz = -4.2;

    if (this.mouseActive) {
      this.raycaster.setFromCamera(this.mouseNdc, camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        tx = THREE.MathUtils.clamp(hit.x, -COURT.HALF_WIDTH + 0.25, COURT.HALF_WIDTH - 0.25);
        tz = THREE.MathUtils.clamp(hit.z, -COURT.HALF_LENGTH + 0.25, -0.8);
      }
    } else {
      let ax = 0;
      let az = 0;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) ax -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) ax += 1;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) az -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) az += 1;
      if (courtFlipped) { ax = -ax; az = -az; }

      tx = ax * (COURT.HALF_WIDTH - 0.55);
      tz = shotType === 'dink' ? -1.45 : shotType === 'lob' ? -5.9 : (-3.8 + az * 2.1);
    }

    if (shotType === 'dink') tz = THREE.MathUtils.clamp(tz, -COURT.KITCHEN - 0.35, -0.75);
    else if (shotType === 'lob') tz = THREE.MathUtils.clamp(tz, -COURT.HALF_LENGTH + 0.35, -4.6);
    else if (powerRatio > 0.78) tz -= (powerRatio - 0.72) * 4.5;

    return { tx, tz };
  }

  tryDash(courtFlipped, sound) {
    if (this.dashCooldown > 0 || this.stamina < 0.2) return;
    let ix = this.touchMove.x;
    let iz = this.touchMove.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iz += 1;
    if (courtFlipped) { ix = -ix; iz = -iz; }

    const len = Math.hypot(ix, iz);
    if (len < 0.1) return;
    this.dashDir.set(ix / len, iz / len);
    this.dashTimer = 0.16;
    this.dashCooldown = 0.55;
    sound.playDashSqueak();
  }

  update(dt, human, { state, servingTeam, courtFlipped, camera, elapsed, hud, onBufferedHit }) {
    let ix = this.touchMove.x;
    let iz = this.touchMove.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iz -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iz += 1;
    if (courtFlipped) { ix = -ix; iz = -iz; }

    const len = Math.hypot(ix, iz);
    if (len > 0.01) { ix /= len; iz /= len; }

    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      ix = this.dashDir.x;
      iz = this.dashDir.y;
    }

    const isMoving = len > 0.1;
    if (this.dashTimer > 0) this.stamina = Math.max(0, this.stamina - dt * 0.55);
    else if (isMoving) this.stamina = Math.max(0.05, this.stamina - dt * 0.045);
    else this.stamina = Math.min(1, this.stamina + dt * 0.24);

    const fatigueMult = 0.72 + 0.28 * this.stamina;
    const baseSpeed = 5.9 * human.profile.speedBonus * fatigueMult;
    const speed = this.dashTimer > 0 ? baseSpeed * 1.95 : (this.charging ? baseSpeed * 0.65 : baseSpeed);

    if (state === 'playing' || state === 'serve_wait') {
      human.pos.x += ix * speed * dt;
      human.pos.z += iz * speed * dt;
      const minZ = state === 'serve_wait' && servingTeam === 'you' ? COURT.HALF_LENGTH + 0.15 : 0.48;
      human.pos.x = THREE.MathUtils.clamp(human.pos.x, -COURT.HALF_WIDTH - 1.5, COURT.HALF_WIDTH + 1.5);
      human.pos.z = THREE.MathUtils.clamp(human.pos.z, minZ, COURT.HALF_LENGTH + 2.1);
    }

    const targetRot = Math.PI + ix * 0.35;
    human.facingY += (targetRot - human.facingY) * Math.min(1, dt * 12);
    human.visual.root.position.copy(human.pos);
    human.visual.root.rotation.y = human.facingY;

    if (this.charging && state === 'playing') {
      this.chargeTime = Math.min(1.0, this.chargeTime + dt * 1.45);
      human.visual.setCharge(this.chargeTime);
      hud.setTimingVisible(true);
      hud.setTimingCursor(this.chargeTime);
      const { tx, tz } = this.getAimTarget(camera, courtFlipped, this.chargeTime < 0.24 ? 'dink' : 'drive', this.chargeTime);
      this.aimRing.visible = true;
      this.aimRing.position.set(tx, 0, tz);
    } else {
      human.visual.setCharge(0);
      this.aimRing.visible = false;
      hud.setTimingVisible(false);
    }

    if (this.swingBuffer > 0) {
      this.swingBuffer -= dt;
      if (this.bufferedShot && onBufferedHit(this.bufferedShot.type, this.bufferedShot.charge)) {
        this.swingBuffer = 0;
        this.bufferedShot = null;
      }
    }

    hud.setKitchenWarning(state === 'playing' && human.pos.z < COURT.KITCHEN);
    hud.setStamina(this.stamina);
    human.visual.updateAnimation(dt, isMoving || this.dashTimer > 0 ? speed : 0, elapsed);
  }
}
