import * as THREE from 'three';

export class CharacterAnimator {
  constructor({ rig, headGroup, leftLeg, rightLeg, leftArm, rightArm, paddleFaceMat, baseEmissive = 0x000000, style = 'smasher' }) {
    this.rig = rig;
    this.headGroup = headGroup;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.paddleFaceMat = paddleFaceMat;
    this.baseEmissive = baseEmissive;
    this.style = style;

    this.walkPhase = Math.random() * 6;
    this.swingTimer = 0;
    this.swingDuration = 0.28;
    this.swingType = 'forehand';
    this.chargeAmount = 0;
    this.jumpTimer = 0;
    this.jumpDuration = 0.32;

    // Reaction states ('win' | 'lose' | null)
    this.reactionType = null;
    this.reactionTimer = 0;
    this.reactionDuration = 1.0;

    // Movement & head-tracking state
    this.leanX = 0;
    this.leanZ = 0;
    this.lungeProgress = 0;
    this.ballLookYaw = 0;
    this.smoothSpeed = 0;

    // Pre-allocated scratch vector (zero per-frame allocations)
    this._targetScale = new THREE.Vector3(1, 1, 1);
  }

  reset() {
    this.swingTimer = 0;
    this.jumpTimer = 0;
    this.chargeAmount = 0;
    this.reactionType = null;
    this.reactionTimer = 0;
    this.lungeProgress = 0;
    this.leanX = 0;
    this.leanZ = 0;
    this.ballLookYaw = 0;
    this.rig.rotation.set(0, 0, 0);
    this.rig.position.y = 0;
    this.rig.scale.set(1, 1, 1);
    this.headGroup.rotation.set(0, 0, 0);
    this.paddleFaceMat.emissive.setHex(this.baseEmissive);
  }

  triggerSwing(type = 'forehand') {
    this.swingType = type;
    this.swingDuration =
      type === 'smash' ? 0.32 :
      type === 'serve' ? 0.34 :
      type === 'lob' ? 0.32 :
      type === 'dink' ? 0.24 :
      type === 'whiff' ? 0.22 : 0.28;
    this.swingTimer = this.swingDuration;

    if (type === 'smash') {
      this.jumpDuration = 0.34;
      this.jumpTimer = this.jumpDuration;
    }
  }

  triggerReaction(type) {
    this.reactionType = type;
    this.reactionDuration = type === 'win' ? 1.15 : 1.0;
    this.reactionTimer = this.reactionDuration;
  }

  setCharge(val) {
    this.chargeAmount = val;
  }

  setMovementState({ leanX = 0, leanZ = 0, lungeProgress = 0 }) {
    this.leanX = leanX;
    this.leanZ = leanZ;
    this.lungeProgress = lungeProgress;
  }

  setBallLook(yaw) {
    this.ballLookYaw = THREE.MathUtils.clamp(yaw, -0.42, 0.42);
  }

  update(dt, speed, elapsed) {
    const smoothBlend = 1 - Math.exp(-13 * dt);
    const fastBlend = 1 - Math.exp(-18 * dt);
    this.smoothSpeed += (speed - this.smoothSpeed) * smoothBlend;

    // Character personality idle cadence
    const idleRate = this.style === 'rusher' ? 5.2 : this.style === 'dinker' ? 3.2 : 4.1;
    const idleAmp = this.style === 'rusher' ? 0.038 : this.style === 'angler' ? 0.032 : 0.026;

    // 1. Reaction Animations (Win Celebration / Loss Slump)
    if (this.reactionTimer > 0) {
      this.reactionTimer = Math.max(0, this.reactionTimer - dt);
      const rt = 1 - this.reactionTimer / this.reactionDuration;
      const env = Math.sin(rt * Math.PI);

      if (this.reactionType === 'win') {
        const hopFreq = this.style === 'rusher' ? 3 : 2;
        const hop = Math.abs(Math.sin(rt * Math.PI * hopFreq));
        this.rig.position.y = hop * 0.28;
        this.leftArm.rotation.x += (-2.55 - this.leftArm.rotation.x) * fastBlend;
        this.rightArm.rotation.x += (-2.55 - this.rightArm.rotation.x) * fastBlend;
        this.leftArm.rotation.z += (0.42 - this.leftArm.rotation.z) * fastBlend;
        this.rightArm.rotation.z += (-0.55 - this.rightArm.rotation.z) * fastBlend;
        this.leftLeg.rotation.x *= Math.exp(-10 * dt);
        this.rightLeg.rotation.x *= Math.exp(-10 * dt);
        this.rig.rotation.y += ((this.style === 'angler' ? Math.sin(rt * Math.PI * 4) * 0.3 : 0) - this.rig.rotation.y) * smoothBlend;
        this.headGroup.rotation.x += (-0.15 * env - this.headGroup.rotation.x) * smoothBlend;
        this.headGroup.rotation.z += (Math.sin(rt * Math.PI * 4) * 0.12 - this.headGroup.rotation.z) * smoothBlend;
        this._targetScale.set(1 - hop * 0.04, 1 + hop * 0.06, 1 - hop * 0.04);
        this.rig.scale.lerp(this._targetScale, smoothBlend);
        return;
      } else if (this.reactionType === 'lose') {
        // Brief natural disappointed slump & head shake
        this.rig.position.y = Math.max(0, -0.02 * env);
        this.rig.rotation.x += (0.18 * env - this.rig.rotation.x) * smoothBlend;
        this.headGroup.rotation.x += (0.22 * env - this.headGroup.rotation.x) * smoothBlend;
        this.headGroup.rotation.y += (Math.sin(rt * Math.PI * 3) * 0.28 * env - this.headGroup.rotation.y) * smoothBlend;
        this.leftArm.rotation.x += (0.15 * env - this.leftArm.rotation.x) * smoothBlend;
        this.rightArm.rotation.x += (-0.15 - this.rightArm.rotation.x) * smoothBlend;
        this.leftLeg.rotation.x *= Math.exp(-10 * dt);
        this.rightLeg.rotation.x *= Math.exp(-10 * dt);
        this._targetScale.set(1 + env * 0.04, 1 - env * 0.05, 1 + env * 0.04);
        this.rig.scale.lerp(this._targetScale, smoothBlend);
        return;
      }
    } else {
      this.reactionType = null;
    }

    // 2. Grounded Movement & Lunge Blending (Idle / Walk / Run / Side-Shuffle / Backpedal / Lunge)
    let targetRigY = 0;
    let targetRigRotX = 0;
    let targetRigRotY = 0;
    let targetRigRotZ = 0;
    let targetLeftArmX = 0;
    let targetLeftArmZ = 0;

    if (this.lungeProgress > 0.01) {
      const lp = Math.sin(this.lungeProgress * Math.PI);
      this.leftLeg.rotation.x += (0.82 * lp - this.leftLeg.rotation.x) * fastBlend;
      this.rightLeg.rotation.x += (-0.82 * lp - this.rightLeg.rotation.x) * fastBlend;
      this.leftLeg.rotation.z *= Math.exp(-12 * dt);
      this.rightLeg.rotation.z *= Math.exp(-12 * dt);
      targetLeftArmX = -0.68 * lp;
      targetLeftArmZ = 0.22 * lp;
      targetRigY = 0; // Keep feet grounded during low lunge
      targetRigRotZ = this.leanX * 0.26;
      targetRigRotX = -this.leanZ * 0.24;
    } else if (this.smoothSpeed > 0.28) {
      const speedNorm = Math.min(1, this.smoothSpeed / 6.2);
      this.walkPhase += dt * (7.5 + this.smoothSpeed * 1.45);
      const stride = Math.sin(this.walkPhase);
      const isSideShuffle = Math.abs(this.leanX) > Math.abs(this.leanZ) * 1.15;

      if (isSideShuffle) {
        // Athletic pickleball side-shuffle footwork!
        const shuf = Math.abs(stride) * 0.34 * speedNorm;
        this.leftLeg.rotation.z += (shuf - this.leftLeg.rotation.z) * fastBlend;
        this.rightLeg.rotation.z += (-shuf - this.rightLeg.rotation.z) * fastBlend;
        this.leftLeg.rotation.x += (stride * 0.28 * speedNorm - this.leftLeg.rotation.x) * fastBlend;
        this.rightLeg.rotation.x += (-stride * 0.28 * speedNorm - this.rightLeg.rotation.x) * fastBlend;
        targetLeftArmX = -0.35 * speedNorm;
        targetLeftArmZ = 0.28 * speedNorm;
      } else {
        // Forward run / backpedal stride
        const legAmp = 0.72 * (0.45 + 0.55 * speedNorm);
        this.leftLeg.rotation.x += (stride * legAmp - this.leftLeg.rotation.x) * fastBlend;
        this.rightLeg.rotation.x += (-stride * legAmp - this.rightLeg.rotation.x) * fastBlend;
        this.leftLeg.rotation.z *= Math.exp(-12 * dt);
        this.rightLeg.rotation.z *= Math.exp(-12 * dt);
        targetLeftArmX = -stride * 0.55 * speedNorm;
        targetLeftArmZ = 0.1 * speedNorm;
      }

      targetRigY = Math.abs(Math.cos(this.walkPhase)) * 0.08 * speedNorm;
      targetRigRotZ = this.leanX * 0.13;
      targetRigRotX = -this.leanZ * 0.11;
    } else {
      // Grounded athletic ready-stance idle breathing
      const decay = Math.exp(-11 * dt);
      this.leftLeg.rotation.x *= decay;
      this.rightLeg.rotation.x *= decay;
      this.leftLeg.rotation.z *= decay;
      this.rightLeg.rotation.z *= decay;
      targetRigY = Math.max(0, (Math.sin(elapsed * idleRate + this.walkPhase) * 0.5 + 0.5) * idleAmp);
      targetLeftArmX = -0.22 + Math.sin(elapsed * idleRate) * 0.05;
      targetLeftArmZ = 0.12;
      targetRigRotZ = this.style === 'angler' ? Math.sin(elapsed * 2.2) * 0.04 : 0;
    }

    // 3. Jump Hop (Overhead Smash)
    this._targetScale.set(1, 1, 1);
    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const jp = Math.sin((this.jumpTimer / this.jumpDuration) * Math.PI);
      targetRigY += jp * 0.44;
      this._targetScale.set(1 - jp * 0.06, 1 + jp * 0.08, 1 - jp * 0.06);
    }

    // 4. Pickleball Action Animations (Serve, Forehand, Backhand, Dink, Smash, Lob, Whiff, Charge)
    // Ready pose: paddle held low at the side with face turned outward (never covering torso)
    let targetRightArmX = -0.16 + Math.sin(elapsed * idleRate) * 0.05;
    let targetRightArmZ = -0.34;

    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = 1 - this.swingTimer / this.swingDuration;
      const follow = Math.sin(t * Math.PI);

      if (this.swingType === 'serve') {
        // Smooth underhand pickleball serve sweep (low-to-high!)
        targetRightArmX = 0.65 - t * 2.05;
        targetRightArmZ = -0.12;
        targetRigRotY = -0.35 + t * 0.7;
        targetLeftArmX = -0.95 * follow; // toss hand lift
      } else if (this.swingType === 'smash') {
        // High overhead power smash chop!
        targetRightArmX = -2.65 + t * 3.35;
        targetRightArmZ = -0.22;
        targetRigRotY = -0.35 + t * 0.75;
        targetRigRotX += 0.18 * follow;
      } else if (this.swingType === 'backhand') {
        // Distinct cross-body backhand sweep (kept clear of torso)
        targetRightArmX = -0.68 - follow * 0.62;
        targetRightArmZ = 0.45 - t * 1.15;
        targetRigRotY = 0.48 - t * 0.92;
      } else if (this.swingType === 'dink') {
        // Soft, controlled kitchen dink push with gentle knee dip
        targetRightArmX = -0.3 - follow * 0.72;
        targetRightArmZ = -0.12;
        targetRigRotX += 0.14 * follow;
        targetRigRotY = -0.14 + t * 0.28;
      } else if (this.swingType === 'lob') {
        // High underhand-to-sky lob scoop!
        targetRightArmX = 0.45 - t * 2.35;
        targetRightArmZ = -0.2;
        targetRigRotX -= 0.14 * follow;
        targetRigRotY = -0.2 + t * 0.4;
      } else if (this.swingType === 'whiff') {
        // Quick missed-shot follow-through + subtle head shake
        targetRightArmX = -0.6 - follow * 0.75;
        targetRightArmZ = -0.3 + t * 0.75;
        this.headGroup.rotation.y += (Math.sin(t * Math.PI * 2) * 0.24 - this.headGroup.rotation.y) * fastBlend;
      } else {
        // Forehand drive with coordinated torso whip
        targetRightArmX = -0.78 - follow * 1.08;
        targetRightArmZ = -0.52 + t * 1.2;
        targetRigRotY = -0.42 + t * 0.85;
      }
      this.paddleFaceMat.emissive.setHex(this.baseEmissive);
    } else if (this.lungeProgress > 0.01) {
      targetRightArmX = -1.35;
      targetRightArmZ = -0.35;
      this.paddleFaceMat.emissive.setHex(this.baseEmissive || 0x224466);
    } else if (this.chargeAmount > 0.01) {
      const c = Math.min(1, this.chargeAmount);
      targetRightArmX = -0.5 - c * 1.15;
      targetRightArmZ = -0.35 - c * 0.45;
      targetRigRotY = -0.32 * c; // Wind-up torso coil!
      this._targetScale.set(1 + c * 0.05, 1 - c * 0.07, 1 + c * 0.05);
      this.paddleFaceMat.emissive.setHex(c > 0.45 && c < 0.76 ? 0x885500 : (this.baseEmissive || 0x222222));
    } else {
      this.paddleFaceMat.emissive.setHex(this.baseEmissive);
    }

    // 5. Smoothly apply all rig, limb & head-tracking transforms
    this.rig.position.y += (targetRigY - this.rig.position.y) * fastBlend;
    this.rig.rotation.x += (targetRigRotX - this.rig.rotation.x) * smoothBlend;
    this.rig.rotation.y += (targetRigRotY - this.rig.rotation.y) * fastBlend;
    this.rig.rotation.z += (targetRigRotZ - this.rig.rotation.z) * smoothBlend;
    this.rig.scale.lerp(this._targetScale, smoothBlend);

    this.leftArm.rotation.x += (targetLeftArmX - this.leftArm.rotation.x) * fastBlend;
    this.leftArm.rotation.z += (targetLeftArmZ - this.leftArm.rotation.z) * fastBlend;
    this.rightArm.rotation.x += (targetRightArmX - this.rightArm.rotation.x) * fastBlend;
    this.rightArm.rotation.z += (targetRightArmZ - this.rightArm.rotation.z) * fastBlend;

    // Head tracking toward ball + subtle idle tilt
    const targetHeadZ = this.smoothSpeed > 0.35 ? Math.sin(this.walkPhase) * 0.05 : Math.sin(elapsed * 2.1 + this.walkPhase) * 0.03;
    this.headGroup.rotation.x += (0 - this.headGroup.rotation.x) * smoothBlend;
    this.headGroup.rotation.y += (this.ballLookYaw - this.headGroup.rotation.y) * smoothBlend;
    this.headGroup.rotation.z += (targetHeadZ - this.headGroup.rotation.z) * smoothBlend;
  }
}
