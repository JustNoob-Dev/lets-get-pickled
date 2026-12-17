import * as THREE from 'three';
import { COURT } from '../../constants.js';
import { BallPhysics } from '../physics/BallPhysics.js';

export class BallController {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(COURT.BALL_RADIUS, 16, 14),
      new THREE.MeshToonMaterial({ color: 0xeaff00 })
    );
    this.mesh.castShadow = true;
    this.group.add(this.mesh);
    scene.add(this.group);

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(COURT.BALL_RADIUS * 1.35, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.025;
    scene.add(this.shadow);

    this.trail = [];
    for (let i = 0; i < 12; i++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(COURT.BALL_RADIUS * (0.78 - i * 0.05), 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: (1 - i / 12) * 0.55,
          depthWrite: false,
        })
      );
      dot.visible = false;
      scene.add(dot);
      this.trail.push(dot);
    }

    this.trailHistory = [];
    this.pos = new THREE.Vector3(0, 1.2, 5.5);
    this.prevPos = new THREE.Vector3(0, 1.2, 5.5);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.spinX = 0;
    this.spinY = 0;
    this.squashTimer = 0;
    this.lastHitterTeam = null;
    this.lastHitterId = null;
    this.bouncesOnSide = 0;
    this.isServeShot = false;
    this.active = false;
  }

  setVisible(vis) {
    this.group.visible = vis;
    this.shadow.visible = vis;
    if (!vis) this.clearTrail();
  }

  clearTrail() {
    this.trailHistory = [];
    this.trail.forEach((d) => { d.visible = false; });
  }

  placeInHand(x, y, z) {
    this.pos.set(x, y, z);
    this.prevPos.copy(this.pos);
    this.vel.set(0, 0, 0);
    this.spinX = 0;
    this.spinY = 0;
    this.squashTimer = 0;
    this.active = false;
    this.bouncesOnSide = 0;
    this.isServeShot = true;
    this.lastHitterTeam = null;
    this.clearTrail();
    this.syncVisuals(0);
  }

  launchTo(tx, tz, flightTime, trailColor = 0x38bdf8, targetY = 0.08, spinX = 0, spinY = 0) {
    const v = BallPhysics.computeBallisticVelocity(this.pos, tx, tz, flightTime, targetY, spinX, spinY);
    this.vel.set(v.vx, v.vy, v.vz);
    this.spinX = spinX;
    this.spinY = spinY;
    this.trail.forEach((d) => d.material.color.setHex(trailColor));
    return Math.round(this.vel.length() * 3.6); // km/h
  }

  triggerBounceSquash() {
    this.squashTimer = 0.1;
  }

  syncVisuals(dt = 0) {
    this.group.position.copy(this.pos);
    this.shadow.position.set(this.pos.x, 0.025, this.pos.z);
    const sScale = Math.max(0.45, 1 - this.pos.y * 0.1);
    this.shadow.scale.set(sScale, sScale, 1);

    // Subtle visual spin & bounce squash-and-stretch
    if (this.active && dt > 0) {
      this.mesh.rotation.x += (this.vel.z * 0.8 - this.spinY * 2.0) * dt;
      this.mesh.rotation.z -= (this.vel.x * 0.8 + this.spinX * 1.5) * dt;
    }

    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const sq = Math.sin((this.squashTimer / 0.1) * Math.PI);
      this.mesh.scale.set(1 + sq * 0.24, 1 - sq * 0.3, 1 + sq * 0.24);
    } else {
      this.mesh.scale.set(1, 1, 1);
    }

    // Velocity-responsive ball trail (subtle on slow dinks, crisp on drives, vibrant on smashes!)
    if (this.active) {
      this.trailHistory.unshift(this.pos.clone());
      if (this.trailHistory.length > this.trail.length) this.trailHistory.pop();

      const speedMps = this.vel.length();
      // Dinks (~7-9 m/s) -> 2 faint dots; Normal (~11-13 m/s) -> 7 dots; Power/Smash (>15 m/s) -> 12 dots
      const speedNorm = THREE.MathUtils.clamp((speedMps - 7.0) / 9.5, 0, 1);
      const activeDots = speedMps < 6.5 ? 0 : Math.max(2, Math.round(speedNorm * this.trail.length));
      const baseAlpha = 0.18 + speedNorm * 0.45;

      for (let i = 0; i < this.trail.length; i++) {
        const p = this.trailHistory[i];
        if (p && i < activeDots) {
          this.trail[i].visible = true;
          this.trail[i].position.copy(p);
          this.trail[i].material.opacity = (1 - i / activeDots) * baseAlpha;
        } else {
          this.trail[i].visible = false;
        }
      }
    }
  }
}
