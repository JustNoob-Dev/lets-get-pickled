import * as THREE from 'three';

export class CharacterAnimator {
  constructor({ rig, headGroup, leftLeg, rightLeg, leftArm, rightArm, paddleFaceMat, baseEmissive = 0x000000 }) {
    this.rig = rig;
    this.headGroup = headGroup;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.paddleFaceMat = paddleFaceMat;
    this.baseEmissive = baseEmissive;

    this.walkPhase = Math.random() * 6;
    this.swingTimer = 0;
    this.swingType = 'forehand';
    this.chargeAmount = 0;
    this.jumpTimer = 0;

    // Athletic movement & lunge state
    this.leanX = 0;
    this.leanZ = 0;
    this.lungeProgress = 0;
    this._unitScale = new THREE.Vector3(1, 1, 1);
  }

  triggerSwing(type = 'forehand') {
    this.swingTimer = 0.28;
    this.swingType = type;
    if (type === 'smash') this.jumpTimer = 0.32;
  }

  setCharge(val) {
    this.chargeAmount = val;
  }

  setMovementState({ leanX = 0, leanZ = 0, lungeProgress = 0 }) {
    this.leanX = leanX;
    this.leanZ = leanZ;
    this.lungeProgress = lungeProgress;
  }

  update(dt, speed, elapsed) {
    const idleDecay = Math.exp(-11 * dt);
    const leanBlend = 1 - Math.exp(-14 * dt);

    if (this.lungeProgress > 0.01) {
      // Athletic directional lunge stretch & low dip
      const lp = Math.sin(this.lungeProgress * Math.PI);
      this.leftLeg.rotation.x = 0.85 * lp;
      this.rightLeg.rotation.x = -0.85 * lp;
      this.leftArm.rotation.x = -0.7 * lp;
      this.rig.position.y = -0.06 * lp;
      this.rig.rotation.z += (this.leanX * 0.28 - this.rig.rotation.z) * leanBlend;
      this.rig.rotation.x += (-this.leanZ * 0.26 - this.rig.rotation.x) * leanBlend;
    } else if (speed > 0.35) {
      this.walkPhase += dt * (8 + speed * 1.45);
      const stride = Math.sin(this.walkPhase);
      this.leftLeg.rotation.x = stride * 0.72;
      this.rightLeg.rotation.x = -stride * 0.72;
      this.leftArm.rotation.x = -stride * 0.55;
      this.rig.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.09;
      this.headGroup.rotation.z = stride * 0.06;
      // Subtle athletic lean into turns and sprints
      this.rig.rotation.z += (this.leanX * 0.12 - this.rig.rotation.z) * leanBlend;
      this.rig.rotation.x += (-this.leanZ * 0.1 - this.rig.rotation.x) * leanBlend;
    } else {
      this.leftLeg.rotation.x *= idleDecay;
      this.rightLeg.rotation.x *= idleDecay;
      this.leftArm.rotation.x *= idleDecay;
      this.rig.position.y = Math.sin(elapsed * 4.2 + this.walkPhase) * 0.03;
      this.headGroup.rotation.z = Math.sin(elapsed * 2.1 + this.walkPhase) * 0.03;
      this.rig.rotation.z *= idleDecay;
      this.rig.rotation.x *= idleDecay;
    }

    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const jp = Math.sin((this.jumpTimer / 0.32) * Math.PI);
      this.rig.position.y += jp * 0.48;
      this.rig.scale.set(1 - jp * 0.06, 1 + jp * 0.08, 1 - jp * 0.06);
    } else {
      this.rig.scale.lerp(this._unitScale, 1 - Math.exp(-12 * dt));
    }

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = 1 - this.swingTimer / 0.28;
      if (this.swingType === 'smash') {
        this.rightArm.rotation.x = -2.4 + t * 3.1;
        this.rightArm.rotation.z = -0.25;
      } else if (this.swingType === 'dink') {
        this.rightArm.rotation.x = -0.35 - Math.sin(t * Math.PI) * 0.75;
        this.rightArm.rotation.z = -0.15;
      } else {
        this.rightArm.rotation.x = -0.8 - Math.sin(t * Math.PI) * 1.1;
        this.rightArm.rotation.z = -0.45 + t * 1.15;
      }
      this.paddleFaceMat.emissive.setHex(this.baseEmissive);
    } else if (this.lungeProgress > 0.01) {
      // Extended paddle arm during lunge reach window!
      this.rightArm.rotation.x = -1.35;
      this.rightArm.rotation.z = -0.35;
      this.paddleFaceMat.emissive.setHex(this.baseEmissive || 0x224466);
    } else if (this.chargeAmount > 0.01) {
      const c = Math.min(1, this.chargeAmount);
      this.rightArm.rotation.x = -0.5 - c * 1.15;
      this.rightArm.rotation.z = -0.35 - c * 0.45;
      this.rig.scale.set(1 + c * 0.06, 1 - c * 0.08, 1 + c * 0.06);
      this.paddleFaceMat.emissive.setHex(c > 0.35 && c < 0.75 ? 0x885500 : (this.baseEmissive || 0x222222));
    } else {
      this.rightArm.rotation.x = -0.42 + Math.sin(elapsed * 3.5) * 0.06;
      this.rightArm.rotation.z = -0.18;
      this.paddleFaceMat.emissive.setHex(this.baseEmissive);
    }
  }
}
