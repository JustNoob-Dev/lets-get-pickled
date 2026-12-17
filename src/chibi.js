import * as THREE from 'three';
import { toonMat } from './scene.js';

function createChibiFaceTexture(profile) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const skinColor = '#' + profile.skin.toString(16).padStart(6, '0');
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  if (profile.headType === 'skull') {
    // KALANSAY: Cool bone-white skull face with fierce eye sockets & grinning teeth!
    ctx.fillStyle = '#18181b';
    // Angled fierce eye sockets
    ctx.beginPath();
    ctx.ellipse(94, 130, 20, 18, 0.22, 0, Math.PI * 2);
    ctx.ellipse(162, 130, 20, 18, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Glowing violet pinpoints inside sockets
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(98, 130, 5, 0, Math.PI * 2);
    ctx.arc(158, 130, 5, 0, Math.PI * 2);
    ctx.fill();

    // Upside-down heart nose cavity
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(128, 146);
    ctx.lineTo(120, 162);
    ctx.lineTo(136, 162);
    ctx.closePath();
    ctx.fill();

    // Grinning skull teeth
    ctx.fillStyle = '#18181b';
    ctx.fillRect(104, 174, 48, 18);
    ctx.fillStyle = '#f8fafc';
    for (let x = 108; x < 148; x += 10) {
      ctx.fillRect(x, 176, 7, 14);
    }

    // Cool forehead crack
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(148, 72);
    ctx.lineTo(142, 92);
    ctx.lineTo(152, 102);
    ctx.stroke();
  } else if (profile.headType === 'panther') {
    // BANTAY PANTHER: Fierce dark panther with glowing amber slanted eyes!
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(76, 118);
    ctx.lineTo(114, 130);
    ctx.lineTo(84, 142);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(180, 118);
    ctx.lineTo(142, 130);
    ctx.lineTo(172, 142);
    ctx.closePath();
    ctx.fill();

    // Pupils
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(98, 130, 4, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(158, 130, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snout & nose
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.ellipse(128, 160, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(118, 150);
    ctx.lineTo(138, 150);
    ctx.lineTo(128, 161);
    ctx.closePath();
    ctx.fill();
  } else if (profile.headType === 'maskara') {
    // KAP. MASKARA: Vibrant Bacolod MassKara / Tribal Mask!
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 102, 256, 44);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(0, 96, 256, 8);
    ctx.fillRect(0, 146, 256, 8);

    // Bold white tribal eye frames
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(74, 114, 44, 24);
    ctx.fillRect(138, 114, 44, 24);

    // Fierce dark eyes inside mask
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(98, 126, 9, 0, Math.PI * 2);
    ctx.arc(158, 126, 9, 0, Math.PI * 2);
    ctx.fill();

    // White war-paint nose & chin stripes
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(122, 112, 12, 48);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(102, 170, 52, 14);
    ctx.fillStyle = '#0f172a';
    for (let x = 108; x < 150; x += 10) ctx.fillRect(x, 170, 3, 14);
  } else {
    // FIERCE ANIME/CHIBI HUMAN FACE (matching the badass reference sheet!)
    const isMaster = profile.headType === 'master';
    const browColor = isMaster ? '#f1f5f9' : '#18181b';

    // White eye sclera with bold black outline
    const drawFierceEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      // Sclera
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dark determined iris
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(slant * -3, 3, 10, 0, Math.PI * 2);
      ctx.fill();

      // Crisp white highlight sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(slant * -3 - 3, -1, 4, 0, Math.PI * 2);
      ctx.fill();

      // Thick slanted fierce eyebrow!
      ctx.fillStyle = browColor;
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(slant * 0.28);
      ctx.fillRect(-22, -6, 44, 11);
      ctx.strokeRect(-22, -6, 44, 11);
      ctx.restore();
      ctx.restore();
    };

    drawFierceEye(94, 132, 1);
    drawFierceEye(162, 132, -1);

    // Subtle nose dot
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(128, 152, 3, 0, Math.PI * 2);
    ctx.fill();

    // Fierce determined smirk!
    ctx.strokeStyle = '#271410';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(116, 170);
    ctx.quadraticCurveTo(128, 165, 141, 169);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJerseyNumberTexture(bgHex, accentHex, numText) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#' + bgHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#' + accentHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 14, 128);
  ctx.fillRect(114, 0, 14, 128);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numText, 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChibiCharacter(profile, teamRole = 'player', paddleSkin = null) {
  const root = new THREE.Group();

  // Soft ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  // Team / player foot ring
  const ringColor = teamRole === 'player' ? 0x9ef01a : teamRole === 'partner' ? 0x38bdf8 : 0xff595e;
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.52, 28),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: teamRole === 'player' ? 0.85 : 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.02;
  root.add(footRing);

  // Animated body rig
  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = toonMat(profile.skin);
  const hairMat = toonMat(profile.hair);
  const shirtMat = toonMat(profile.shirt);
  const accentMat = toonMat(profile.shirtAccent);
  const shortsMat = toonMat(profile.shorts);
  const shoeMat = toonMat(profile.shoes);

  // LEGS
  const createLeg = (side) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.13, 0.44, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.26, 10), skinMat);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.26), shoeMat);
    shoe.position.set(0, -0.32, 0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.27), toonMat(0x1e293b));
    sole.position.set(0, -0.38, 0.04);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  rig.add(leftLeg, rightLeg);

  // SHORTS / SKIRT
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.24, 12), shortsMat);
  shorts.position.y = 0.52;
  shorts.castShadow = true;
  rig.add(shorts);

  // UPPER TORSO
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.36, 12), shirtMat);
  torso.position.y = 0.78;
  torso.castShadow = true;
  rig.add(torso);

  // Sash / accent belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.07, 12), accentMat);
  belt.position.y = 0.63;
  rig.add(belt);

  // Jersey number patch on back
  const numTex = createJerseyNumberTexture(profile.shirt, profile.shirtAccent, profile.jerseyNum);
  const backPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.24),
    new THREE.MeshBasicMaterial({ map: numTex })
  );
  backPatch.position.set(0, 0.79, -0.212);
  backPatch.rotation.y = Math.PI;
  rig.add(backPatch);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.96;
  rig.add(collar);

  // BIG EXPRESSIVE FIERCE CHIBI HEAD!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.3, 0);
  rig.add(headGroup);

  const faceTex = createChibiFaceTexture(profile);
  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.37, 22, 18),
    new THREE.MeshToonMaterial({ map: faceTex, emissive: 0x221a14, emissiveIntensity: 0.4 })
  );
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Ears (skip for skull & panther)
  if (profile.headType !== 'skull' && profile.headType !== 'panther') {
    [-0.36, 0.36].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
      ear.position.set(ex, -0.02, 0);
      headGroup.add(ear);
    });
  }

  // HAIR CAP + STYLES
  if (profile.hairStyle !== 'none') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.388, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.position.y = 0.03;
    hairCap.rotation.x = -0.18;
    hairCap.castShadow = true;
    headGroup.add(hairCap);
  }

  if (profile.hairStyle === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), hairMat);
      spike.position.set((i - 2) * 0.11, 0.36, 0.12 - Math.abs(i - 2) * 0.04);
      spike.rotation.z = -(i - 2) * 0.25;
      spike.rotation.x = 0.28;
      headGroup.add(spike);
    }
  } else if (profile.hairStyle === 'bob') {
    [-0.3, 0.3].forEach((hx) => {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), hairMat);
      sideLock.position.set(hx, -0.05, -0.04);
      headGroup.add(sideLock);
    });
    const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), hairMat);
    backBob.position.set(0, -0.04, -0.14);
    headGroup.add(backBob);
  }

  // UNIQUE ACCESSORIES & WILD SKINS!
  const accMat = toonMat(profile.accessoryColor);
  if (profile.accessory === 'headband' || profile.accessory === 'bandana') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.046, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.y = 0.11;
    headGroup.add(band);

    if (profile.accessory === 'bandana') {
      // Flowing fighter bandana tails on the back-left!
      [-0.08, 0.06].forEach((oz, idx) => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.04), accMat);
        tail.position.set(-0.34, 0.04 - idx * 0.06, -0.22 + oz);
        tail.rotation.z = 0.55 + idx * 0.25;
        tail.rotation.y = 0.3;
        headGroup.add(tail);
      });
    }
  } else if (profile.accessory === 'visor') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.04, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.y = 0.14;
    headGroup.add(band);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.3), accMat);
    brim.position.set(0, 0.15, 0.36);
    brim.rotation.x = 0.12;
    headGroup.add(brim);
  } else if (profile.accessory === 'master_beard') {
    // White martial headband + thick sculpted white beard & mustache!
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.048, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.y = 0.13;
    headGroup.add(band);

    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accMat);
    beard.scale.set(1.25, 0.9, 0.8);
    beard.position.set(0, -0.22, 0.22);
    headGroup.add(beard);

    [-0.14, 0.14].forEach((mx) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 5, 8), accMat);
      stache.rotation.z = mx < 0 ? 1.25 : -1.25;
      stache.position.set(mx, -0.1, 0.35);
      headGroup.add(stache);
    });
  } else if (profile.accessory === 'tribal_crown') {
    // Colorful MassKara / Tribal Feather Crest!
    const featherColors = [0xff595e, 0xffd23f, 0x38bdf8, 0xffd23f, 0xff595e];
    featherColors.forEach((col, i) => {
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.06), toonMat(col));
      feather.position.set((i - 2) * 0.13, 0.44 - Math.abs(i - 2) * 0.04, 0.08);
      feather.rotation.z = -(i - 2) * 0.18;
      headGroup.add(feather);
    });
  } else if (profile.accessory === 'panther_ears') {
    [-0.22, 0.22].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), skinMat);
      ear.position.set(ex, 0.34, -0.02);
      ear.rotation.z = ex < 0 ? 0.35 : -0.35;
      headGroup.add(ear);
    });
  } else if (profile.accessory === 'skull_horns') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.048, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.y = 0.13;
    headGroup.add(band);

    [-0.24, 0.24].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), toonMat(0xf1f5f9));
      horn.position.set(hx, 0.34, 0.04);
      horn.rotation.z = hx < 0 ? 0.55 : -0.55;
      headGroup.add(horn);
    });
  }

  // ARMS + OVERSIZED CHIBI PICKLEBALL PADDLE
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.88, 0);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 8), skinMat);
  leftArmMesh.position.y = -0.14;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  rig.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 0.88, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 8), skinMat);
  rightArmMesh.position.y = -0.14;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);

  // Pickleball Paddle
  const paddleGroup = new THREE.Group();
  paddleGroup.position.set(0, -0.28, 0.14);
  paddleGroup.rotation.x = Math.PI * 0.35;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.18, 8), toonMat(0x1e293b));
  paddleGroup.add(grip);

  const pColor = paddleSkin && paddleSkin.color != null ? paddleSkin.color : profile.paddle;
  const pEmissive = paddleSkin ? paddleSkin.emissive : 0x000000;
  const pTrim = paddleSkin ? paddleSkin.trim : 0x1e293b;

  const paddleFaceMat = toonMat(pColor, { emissive: pEmissive, emissiveIntensity: pEmissive ? 0.45 : 0 });
  const paddleFace = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.035), paddleFaceMat);
  paddleFace.position.y = 0.27;
  paddleFace.castShadow = true;
  paddleGroup.add(paddleFace);

  const paddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.025), toonMat(pTrim));
  paddleTrim.position.y = 0.27;
  paddleGroup.add(paddleTrim);

  rightArm.add(paddleGroup);
  rig.add(rightArm);

  // Animation state
  const anim = {
    walkPhase: Math.random() * 6,
    swingTimer: 0,
    swingType: 'forehand',
    chargeAmount: 0,
    jumpTimer: 0,
  };

  function triggerSwing(type = 'forehand') {
    anim.swingTimer = 0.28;
    anim.swingType = type;
    if (type === 'smash') anim.jumpTimer = 0.32;
  }

  function setCharge(val) {
    anim.chargeAmount = val;
  }

  function updateAnimation(dt, speed, elapsed) {
    if (speed > 0.35) {
      anim.walkPhase += dt * (8 + speed * 1.45);
      const stride = Math.sin(anim.walkPhase);
      leftLeg.rotation.x = stride * 0.72;
      rightLeg.rotation.x = -stride * 0.72;
      leftArm.rotation.x = -stride * 0.55;
      rig.position.y = Math.abs(Math.cos(anim.walkPhase)) * 0.09;
      headGroup.rotation.z = stride * 0.06;
    } else {
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x *= 0.85;
      rig.position.y = Math.sin(elapsed * 4.2 + anim.walkPhase) * 0.03;
      headGroup.rotation.z = Math.sin(elapsed * 2.1 + anim.walkPhase) * 0.03;
    }

    if (anim.jumpTimer > 0) {
      anim.jumpTimer = Math.max(0, anim.jumpTimer - dt);
      const jp = Math.sin((anim.jumpTimer / 0.32) * Math.PI);
      rig.position.y += jp * 0.48;
      rig.scale.set(1 - jp * 0.06, 1 + jp * 0.08, 1 - jp * 0.06);
    } else {
      rig.scale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
    }

    if (anim.swingTimer > 0) {
      anim.swingTimer = Math.max(0, anim.swingTimer - dt);
      const t = 1 - anim.swingTimer / 0.28;
      if (anim.swingType === 'smash') {
        rightArm.rotation.x = -2.4 + t * 3.1;
        rightArm.rotation.z = -0.25;
      } else if (anim.swingType === 'dink') {
        rightArm.rotation.x = -0.35 - Math.sin(t * Math.PI) * 0.75;
        rightArm.rotation.z = -0.15;
      } else {
        rightArm.rotation.x = -0.8 - Math.sin(t * Math.PI) * 1.1;
        rightArm.rotation.z = -0.45 + t * 1.15;
      }
      paddleFaceMat.emissive.setHex(pEmissive);
    } else if (anim.chargeAmount > 0.01) {
      const c = Math.min(1, anim.chargeAmount);
      rightArm.rotation.x = -0.5 - c * 1.15;
      rightArm.rotation.z = -0.35 - c * 0.45;
      rig.scale.set(1 + c * 0.06, 1 - c * 0.08, 1 + c * 0.06);
      paddleFaceMat.emissive.setHex(c > 0.35 && c < 0.75 ? 0x885500 : (pEmissive || 0x222222));
    } else {
      rightArm.rotation.x = -0.42 + Math.sin(elapsed * 3.5) * 0.06;
      rightArm.rotation.z = -0.18;
      paddleFaceMat.emissive.setHex(pEmissive);
    }
  }

  return {
    root,
    rig,
    footRing,
    triggerSwing,
    setCharge,
    updateAnimation,
  };
}
