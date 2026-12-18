import * as THREE from 'three';
import { celMat, getCelGradientMap, addInkOutline } from './ToonStyle.js';
import { CharacterAnimator } from './CharacterAnimator.js';
import { CHARACTER_BASES, OUTFITS, ACCESSORIES } from './CustomizationCatalog.js';

const toonMat = celMat;

export function disposeChibi(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.userData?.sharedGeo) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.userData?.shared) return;
        if (m.map && !m.map.userData?.shared) m.map.dispose();
        m.dispose();
      });
    }
  });
}

function resolveAppearance(profile, customization) {
  if (!customization) {
    return {
      ...profile,
      hasSkirt: profile.id === 'jazel' || profile.id === 'teng',
      eyelashes: profile.id === 'jazel' || profile.id === 'teng',
      modularAccessories: null,
    };
  }
  const baseDef = CHARACTER_BASES.find((b) => b.id === customization.base) || CHARACTER_BASES[0];
  const outfitDef = OUTFITS.find((o) => o.id === customization.outfit) || OUTFITS[0];
  return {
    ...profile,
    headType: 'human',
    skin: profile.skin === 0x1f2937 || profile.skin === 0xf1f5f9 || profile.skin === 0x2563eb ? 0xd99b6c : profile.skin,
    hair: profile.hair === 0xf1f5f9 ? 0x1e1b18 : profile.hair,
    shirt: outfitDef.shirt,
    shirtAccent: outfitDef.shirtAccent,
    shorts: outfitDef.shorts,
    shoes: outfitDef.shoes,
    hairStyle: customization.hairstyle,
    hasSkirt: baseDef.hasSkirt,
    eyelashes: baseDef.eyelashes,
    accessory: null,
    modularAccessories: customization.accessories || [],
  };
}

function createChibiFaceTexture(profile) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const skinColor = '#' + profile.skin.toString(16).padStart(6, '0');
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  if (profile.headType === 'skull') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(94, 130, 20, 18, 0.22, 0, Math.PI * 2);
    ctx.ellipse(162, 130, 20, 18, -0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(98, 130, 5, 0, Math.PI * 2);
    ctx.arc(158, 130, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(128, 146);
    ctx.lineTo(120, 162);
    ctx.lineTo(136, 162);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(104, 174, 48, 18);
    ctx.fillStyle = '#f8fafc';
    for (let x = 108; x < 148; x += 10) ctx.fillRect(x, 176, 7, 14);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(148, 72);
    ctx.lineTo(142, 92);
    ctx.lineTo(152, 102);
    ctx.stroke();
  } else if (profile.headType === 'panther') {
    // Werewolf face: dark fur, glowing angled yellow eyes, fierce brows, snarling mouth with fangs
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(72, 114);
    ctx.lineTo(116, 128);
    ctx.lineTo(84, 142);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(184, 114);
    ctx.lineTo(140, 128);
    ctx.lineTo(172, 142);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(98, 129, 4.5, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(158, 129, 4.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snarl & twin fangs below muzzle
    ctx.fillStyle = '#111827';
    ctx.fillRect(104, 174, 48, 14);
    ctx.fillStyle = '#ffffff';
    [110, 142].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 174);
      ctx.lineTo(fx, 187);
      ctx.lineTo(fx + 5, 174);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'maskara') {
    // Carved blue wooden tribal mask with orange cheek stripes, fierce eye cutouts & carved fangs
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(46, 56, 164, 152);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 56, 164, 152);

    // Orange tribal cheek war-paint stripes
    ctx.fillStyle = '#f97316';
    [146, 164].forEach((y) => {
      ctx.fillRect(54, y, 36, 9);
      ctx.fillRect(166, y, 36, 9);
    });
    // Center carved nose bridge
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(118, 102, 20, 48);

    // Fierce dark eye sockets + glowing pupils
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(68, 108, 46, 26);
    ctx.fillRect(142, 108, 46, 26);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(92, 121, 7, 0, Math.PI * 2);
    ctx.arc(164, 121, 7, 0, Math.PI * 2);
    ctx.fill();

    // Carved mouth + ivory fangs
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(96, 168, 64, 18);
    ctx.fillStyle = '#fef3c7';
    [106, 150].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 168);
      ctx.lineTo(fx, 182);
      ctx.lineTo(fx + 5, 168);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'demon') {
    // Red Demon: crimson skin, thick angry black brows, glowing golden eyes, fierce fanged scowl
    const drawDemonEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 15, slant * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(slant * -2, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(slant * 0.36);
      ctx.fillRect(-23, -6, 46, 12);
      ctx.restore();
      ctx.restore();
    };
    drawDemonEye(94, 130, 1);
    drawDemonEye(162, 130, -1);

    ctx.fillStyle = '#450a0a';
    ctx.fillRect(102, 168, 52, 14);
    ctx.fillStyle = '#ffffff';
    [110, 146].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 168);
      ctx.lineTo(fx, 182);
      ctx.lineTo(fx + 5, 168);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'vampire') {
    // Pale vampire face with widow's peak hairline, glowing orange eyes, fierce brows, and twin fangs
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(64, 58);
    ctx.lineTo(128, 92);
    ctx.lineTo(192, 58);
    ctx.lineTo(192, 0);
    ctx.lineTo(64, 0);
    ctx.closePath();
    ctx.fill();

    const drawVampEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(slant * -2, 3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(slant * -2 - 3, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(slant * 0.34);
      ctx.fillRect(-22, -6, 44, 11);
      ctx.restore();
      ctx.restore();
    };
    drawVampEye(94, 132, 1);
    drawVampEye(162, 132, -1);

    // Stern mouth + twin sharp white fangs
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(108, 170);
    ctx.quadraticCurveTo(128, 164, 148, 170);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    [114, 142].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 168);
      ctx.lineTo(fx, 181);
      ctx.lineTo(fx + 5, 168);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (profile.headType === 'mummy') {
    // Bandage-wrapped stripes across head + dark forest eye slit with glowing amber eyes
    ctx.strokeStyle = '#a89878';
    ctx.lineWidth = 4;
    for (let y = 26; y < 245; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (y % 52 === 0 ? 12 : -10));
      ctx.stroke();
    }
    ctx.fillStyle = '#14332a';
    ctx.fillRect(58, 110, 140, 40);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 110, 140, 40);
    [96, 160].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(ex, 130);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 12, slant * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(slant * -2, 1, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else {
    const browColor = profile.headType === 'master' ? '#f1f5f9' : '#18181b';
    const drawFierceEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 19, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(slant * -3, 3, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(slant * -3 - 3, -1, 4, 0, Math.PI * 2);
      ctx.fill();

      if (profile.eyelashes) {
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(slant * -16, -8);
        ctx.lineTo(slant * -24, -14);
        ctx.stroke();
      }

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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(128, 152, 3, 0, Math.PI * 2);
    ctx.fill();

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

export function createChibiCharacter(profile, teamRole = 'player', paddleSkin = null, customization = null) {
  const look = resolveAppearance(profile, customization);
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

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

  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = toonMat(look.skin);
  const hairMat = toonMat(look.hair);
  const shirtMat = toonMat(look.shirt);
  const accentMat = toonMat(look.shirtAccent);
  const shortsMat = toonMat(look.shorts);
  const shoeMat = toonMat(look.shoes);

  const createLeg = (side) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, 0.34, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.17, 10), skinMat);
    thigh.position.y = -0.09;
    thigh.castShadow = true;
    addInkOutline(thigh, 1.07);
    legPivot.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.105, 0.245), shoeMat);
    shoe.position.set(0, -0.225, 0.035);
    shoe.castShadow = true;
    addInkOutline(shoe, 1.06);
    legPivot.add(shoe);
    // Chunky cartoon white sneaker sole
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.265), toonMat(0xf8fafc));
    sole.position.set(0, -0.295, 0.038);
    addInkOutline(sole, 1.06);
    legPivot.add(sole);
    return legPivot;
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  rig.add(leftLeg, rightLeg);

  // Male athletic shorts vs Female pleated court skirt (compact chibi proportions)
  const shortsGeo = look.hasSkirt
    ? new THREE.CylinderGeometry(0.20, 0.29, 0.21, 14)
    : new THREE.CylinderGeometry(0.21, 0.23, 0.19, 12);
  const shorts = new THREE.Mesh(shortsGeo, shortsMat);
  shorts.position.y = 0.41;
  shorts.castShadow = true;
  addInkOutline(shorts, 1.055);
  rig.add(shorts);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.29, 12), shirtMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  addInkOutline(torso, 1.055);
  rig.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.055, 12), accentMat);
  belt.position.y = 0.50;
  rig.add(belt);

  if (look.accessory === 'mummy_wrap') {
    [0.57, 0.67].forEach((sy) => {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.216, 0.04, 12), accentMat);
      stripe.position.y = sy;
      rig.add(stripe);
    });
  }

  const numTex = createJerseyNumberTexture(look.shirt, look.shirtAccent, look.jerseyNum);
  const backPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.21), new THREE.MeshBasicMaterial({ map: numTex }));
  backPatch.position.set(0, 0.62, -0.218);
  backPatch.rotation.y = Math.PI;
  rig.add(backPatch);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.77;
  rig.add(collar);

  // Oversized chunky chibi head (~48% of total height)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.11, 0);
  rig.add(headGroup);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.405, 24, 18),
    new THREE.MeshToonMaterial({
      map: createChibiFaceTexture(look),
      gradientMap: getCelGradientMap(),
    })
  );
  headSphere.scale.set(1.04, 0.96, 0.98);
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.castShadow = true;
  addInkOutline(headSphere, 1.045);
  headGroup.add(headSphere);

  if (look.headType !== 'skull' && look.headType !== 'panther' && look.headType !== 'vampire' && look.headType !== 'mummy' && look.headType !== 'demon') {
    [-0.40, 0.40].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
      ear.position.set(ex, -0.02, 0);
      addInkOutline(ear, 1.08);
      headGroup.add(ear);
    });
  }

  if (look.hairStyle !== 'none') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.422, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(1.04, 0.96, 0.98);
    hairCap.position.y = 0.03;
    hairCap.rotation.x = -0.18;
    hairCap.castShadow = true;
    addInkOutline(hairCap, 1.045);
    headGroup.add(hairCap);
  }

  // Modular Hairstyles (Short Hair, Side Part, Spiky, Ponytail, Bob Cut, Tied Back)
  if (look.hairStyle === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), hairMat);
      spike.position.set((i - 2) * 0.11, 0.36, 0.12 - Math.abs(i - 2) * 0.04);
      spike.rotation.z = -(i - 2) * 0.25;
      spike.rotation.x = 0.28;
      headGroup.add(spike);
    }
  } else if (look.hairStyle === 'side_part') {
    const sweep = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.24), hairMat);
    sweep.position.set(0.08, 0.25, 0.24);
    sweep.rotation.z = -0.22;
    headGroup.add(sweep);
  } else if (look.hairStyle === 'ponytail') {
    const pony = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
    pony.scale.set(0.85, 1.65, 0.95);
    pony.position.set(0, 0.06, -0.4);
    pony.rotation.x = 0.35;
    headGroup.add(pony);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 8, 12), accentMat);
    tie.position.set(0, 0.2, -0.34);
    headGroup.add(tie);
  } else if (look.hairStyle === 'bob') {
    [-0.3, 0.3].forEach((hx) => {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), hairMat);
      sideLock.position.set(hx, -0.05, -0.04);
      headGroup.add(sideLock);
    });
    const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), hairMat);
    backBob.position.set(0, -0.04, -0.14);
    headGroup.add(backBob);
  } else if (look.hairStyle === 'slick_back') {
    // Glossy slicked-back vampire hair crest (swept upward & back so silhouette reads clearly front-on)
    [-0.14, 0, 0.14].forEach((rx, idx) => {
      const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 5, 8), hairMat);
      ridge.position.set(rx, idx === 1 ? 0.34 : 0.30, -0.05);
      ridge.rotation.x = 1.05;
      headGroup.add(ridge);
    });
  } else if (look.hairStyle === 'tied_back') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
    bun.position.set(0, 0.38, -0.18);
    headGroup.add(bun);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 14), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.32, -0.16);
    headGroup.add(band);
  }

  // Modular Accessories (Independent Headband, Cap, Court Glasses; Wristbands attached to arms below!)
  if (look.modularAccessories) {
    const hasAcc = (id) => look.modularAccessories.includes(id);
    if (hasAcc('headband')) {
      const hbMat = toonMat(ACCESSORIES.find((a) => a.id === 'headband')?.color || 0xe63946);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.378, 0.045, 8, 24), hbMat);
      band.rotation.x = Math.PI / 2 - 0.12;
      band.position.y = 0.11;
      headGroup.add(band);
    }
    if (hasAcc('cap')) {
      const capMat = toonMat(ACCESSORIES.find((a) => a.id === 'cap')?.color || 0x1d4ed8);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.398, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), capMat);
      dome.position.y = 0.08;
      headGroup.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.3), capMat);
      brim.position.set(0, 0.15, 0.38);
      brim.rotation.x = 0.1;
      headGroup.add(brim);
    }
    if (hasAcc('sports_glasses')) {
      const frameMat = toonMat(0x111827);
      const lensMat = toonMat(0x38bdf8, { transparent: true, opacity: 0.78 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.05), frameMat);
      bridge.position.set(0, 0.02, 0.36);
      headGroup.add(bridge);
      [-0.14, 0.14].forEach((gx) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.045), lensMat);
        lens.position.set(gx, 0.0, 0.365);
        headGroup.add(lens);
      });
    }
  }

  // Preset Roster Accessories (when using one of the 8 Barangay Legend presets)
  const accMat = toonMat(look.accessoryColor || 0xffffff);
  if (look.accessory === 'headband' || look.accessory === 'bandana') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.046, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.y = 0.11;
    headGroup.add(band);

    if (look.accessory === 'bandana') {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), accMat);
      knot.position.set(-0.32, 0.11, -0.22);
      headGroup.add(knot);
      [-0.08, 0.06].forEach((oz, idx) => {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.04), accMat);
        tail.position.set(-0.36, 0.03 - idx * 0.06, -0.24 + oz);
        tail.rotation.z = 0.55 + idx * 0.25;
        tail.rotation.y = 0.3;
        headGroup.add(tail);
      });
    }
  } else if (look.accessory === 'vampire_ears') {
    // Low-poly pointed vampire ears flared prominently outward for front-angle readability
    [-0.41, 0.41].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.22, 5), skinMat);
      ear.position.set(ex, 0.03, 0.02);
      ear.rotation.z = ex < 0 ? 1.15 : -1.15;
      headGroup.add(ear);
    });
  } else if (look.accessory === 'mummy_wrap') {
    // Wrapped bandage rings + cloth visor + yellow accent band + dangling rear bandage tail
    const wrapMat = toonMat(0xe7dec8);
    const yellowBandMat = toonMat(0xfacc15);
    const upperWrap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.048, 7, 18), wrapMat);
    upperWrap.rotation.x = Math.PI / 2 - 0.18;
    upperWrap.position.y = 0.20;
    headGroup.add(upperWrap);
    const visorBand = new THREE.Mesh(new THREE.TorusGeometry(0.376, 0.042, 7, 18), yellowBandMat);
    visorBand.rotation.x = Math.PI / 2 - 0.08;
    visorBand.position.y = 0.12;
    headGroup.add(visorBand);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.26), wrapMat);
    brim.position.set(0, 0.14, 0.36);
    brim.rotation.x = 0.12;
    headGroup.add(brim);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.035), wrapMat);
    tail.position.set(-0.24, -0.04, -0.34);
    tail.rotation.z = 0.28;
    headGroup.add(tail);
  } else if (look.accessory === 'visor') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.04, 8, 24), accMat);
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.y = 0.14;
    headGroup.add(band);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.3), accMat);
    brim.position.set(0, 0.15, 0.36);
    brim.rotation.x = 0.12;
    headGroup.add(brim);
  } else if (look.accessory === 'master_beard') {
    // Old Master: wrapped white turban + round glasses + full white mustache & beard
    const turbanMat = toonMat(0xf8fafc);
    const turbanDome = new THREE.Mesh(new THREE.SphereGeometry(0.405, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), turbanMat);
    turbanDome.position.y = 0.08;
    headGroup.add(turbanDome);
    const wrapBand = new THREE.Mesh(new THREE.TorusGeometry(0.382, 0.055, 7, 20), toonMat(0xe2e8f0));
    wrapBand.rotation.x = Math.PI / 2 - 0.14;
    wrapBand.position.y = 0.15;
    headGroup.add(wrapBand);

    // Round black-rimmed spectacles
    const glassFrameMat = toonMat(0x18181b);
    [-0.125, 0.125].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 6, 14), glassFrameMat);
      rim.position.set(gx, 0.0, 0.365);
      headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.02), glassFrameMat);
    bridge.position.set(0, 0.01, 0.368);
    headGroup.add(bridge);

    // Full fluffy white beard & bushy mustache
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), turbanMat);
    beard.scale.set(1.3, 0.95, 0.82);
    beard.position.set(0, -0.22, 0.22);
    headGroup.add(beard);
    [-0.14, 0.14].forEach((mx) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.15, 5, 8), turbanMat);
      stache.rotation.z = mx < 0 ? 1.25 : -1.25;
      stache.position.set(mx, -0.1, 0.355);
      headGroup.add(stache);
    });
  } else if (look.accessory === 'tribal_crown') {
    // Tribal Mask Warrior: 3-feather red/blue/white crest + twin ivory side horns
    const featherCols = [0xef4444, 0x38bdf8, 0xf8fafc, 0x38bdf8, 0xef4444];
    featherCols.forEach((col, i) => {
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.30, 0.05), toonMat(col));
      feather.position.set((i - 2) * 0.11, 0.44 - Math.abs(i - 2) * 0.045, 0.06);
      feather.rotation.z = -(i - 2) * 0.22;
      headGroup.add(feather);
    });
    [-0.36, 0.36].forEach((hx) => {
      const sideHorn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 5), toonMat(0xfef3c7));
      sideHorn.position.set(hx, 0.16, 0.05);
      sideHorn.rotation.z = hx < 0 ? 0.95 : -0.95;
      headGroup.add(sideHorn);
    });
  } else if (look.accessory === 'panther_ears') {
    // Werewolf: tall pointed wolf ears + 3D wolf muzzle snout & dark nose + cheek fur tufts
    [-0.22, 0.22].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 4), skinMat);
      ear.position.set(ex, 0.36, -0.02);
      ear.rotation.z = ex < 0 ? 0.32 : -0.32;
      headGroup.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), toonMat(0x4b5563));
      inner.position.set(ex, 0.34, 0.03);
      inner.rotation.z = ex < 0 ? 0.32 : -0.32;
      headGroup.add(inner);
    });
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.20), toonMat(0x374151));
    snout.position.set(0, -0.09, 0.36);
    headGroup.add(snout);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), toonMat(0x0f172a));
    nose.position.set(0, -0.05, 0.46);
    headGroup.add(nose);
    [-0.35, 0.35].forEach((tx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), skinMat);
      tuft.position.set(tx, -0.10, 0.06);
      tuft.rotation.z = tx < 0 ? 1.35 : -1.35;
      headGroup.add(tuft);
    });
  } else if (look.accessory === 'demon_horns') {
    // Red Demon: dark/red fighter headband + curved demon horns + pointed demon ears
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.376, 0.045, 7, 20), toonMat(0x991b1b));
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.y = 0.11;
    headGroup.add(band);
    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.25, 6), toonMat(0x450a0a));
      horn.position.set(hx, 0.35, 0.06);
      horn.rotation.z = hx < 0 ? 0.48 : -0.48;
      horn.rotation.x = 0.22;
      headGroup.add(horn);
    });
    [-0.39, 0.39].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), skinMat);
      ear.position.set(ex, 0.01, 0.0);
      ear.rotation.z = ex < 0 ? 1.2 : -1.2;
      headGroup.add(ear);
    });
  } else if (look.accessory === 'skull_horns') {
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

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 0.72, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.084, 0.10, 10), shirtMat);
  leftSleeve.position.y = -0.04;
  addInkOutline(leftSleeve, 1.07);
  leftArm.add(leftSleeve);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.14, 6, 8), skinMat);
  leftArmMesh.position.y = -0.14;
  leftArmMesh.castShadow = true;
  addInkOutline(leftArmMesh, 1.07);
  leftArm.add(leftArmMesh);
  rig.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 0.72, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.084, 0.10, 10), shirtMat);
  rightSleeve.position.y = -0.04;
  addInkOutline(rightSleeve, 1.07);
  rightArm.add(rightSleeve);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.14, 6, 8), skinMat);
  rightArmMesh.position.y = -0.14;
  rightArmMesh.castShadow = true;
  addInkOutline(rightArmMesh, 1.07);
  rightArm.add(rightArmMesh);

  // Modular Wristbands OR preset fighter/mummy wrist wraps attached directly to leftArm & rightArm!
  const hasModWb = look.modularAccessories && look.modularAccessories.includes('wristbands');
  const hasPresetWb = !look.modularAccessories && (look.accessory === 'bandana' || look.accessory === 'mummy_wrap');
  if (hasModWb || hasPresetWb) {
    const wbHex = hasModWb
      ? (ACCESSORIES.find((a) => a.id === 'wristbands')?.color || 0xffd23f)
      : (look.accessory === 'mummy_wrap' ? 0xe7dec8 : (look.accessoryColor || 0xe63946));
    const wbMat = toonMat(wbHex);
    const wbGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.07, 10);
    const leftWb = new THREE.Mesh(wbGeo, wbMat);
    leftWb.position.y = -0.22;
    leftArm.add(leftWb);
    const rightWb = new THREE.Mesh(wbGeo, wbMat);
    rightWb.position.y = -0.22;
    rightArm.add(rightWb);
  }

  const paddleGroup = new THREE.Group();
  paddleGroup.position.set(0, -0.28, 0.14);
  paddleGroup.rotation.x = Math.PI * 0.35;

  const pColor = paddleSkin && paddleSkin.color != null ? paddleSkin.color : profile.paddle;
  const pEmissive = paddleSkin ? (paddleSkin.emissive || 0x000000) : 0x000000;
  const pTrim = paddleSkin ? (paddleSkin.trim || 0x1e293b) : 0x1e293b;
  const pGrip = paddleSkin && paddleSkin.grip != null ? paddleSkin.grip : 0x1e293b;
  const pAccent = paddleSkin && paddleSkin.accent != null ? paddleSkin.accent : null;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.18, 8), toonMat(pGrip));
  paddleGroup.add(grip);

  const paddleFaceMat = toonMat(pColor, { emissive: pEmissive, emissiveIntensity: pEmissive ? 0.38 : 0 });
  const paddleFace = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.035), paddleFaceMat);
  paddleFace.position.y = 0.27;
  paddleFace.castShadow = true;
  paddleGroup.add(paddleFace);

  const paddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.025), toonMat(pTrim));
  paddleTrim.position.y = 0.27;
  paddleGroup.add(paddleTrim);

  if (pAccent != null) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.055, 0.038), toonMat(pAccent));
    stripe.position.y = 0.27;
    paddleGroup.add(stripe);
  }

  rightArm.add(paddleGroup);
  rig.add(rightArm);

  const animator = new CharacterAnimator({
    rig,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    paddleFaceMat,
    baseEmissive: pEmissive,
    style: profile.style,
  });

  return {
    root,
    rig,
    footRing,
    animator,
    triggerSwing: (type) => animator.triggerSwing(type),
    triggerReaction: (type) => animator.triggerReaction(type),
    resetAnimation: () => animator.reset(),
    setBallLook: (yaw) => animator.setBallLook(yaw),
    setCharge: (val) => animator.setCharge(val),
    setMovementState: (state) => animator.setMovementState(state),
    updateAnimation: (dt, speed, elapsed) => animator.update(dt, speed, elapsed),
  };
}
