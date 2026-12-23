import * as THREE from 'three';
import { celMat, getCelGradientMap, addInkOutline, buildMergedStaticGroup } from './ToonStyle.js';
import { createPickleballPaddle } from './PaddleMesh.js';
import { createFaceRig } from './FaceRig.js';
import { resolvePaddleColors } from '../equipment/PaddleCatalog.js';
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
    // Werewolf face: charcoal fur, big glowing golden-yellow eyes with dark iris contrast & thick angry brows
    const drawWolfEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 14, slant * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Subtle amber-gold inner iris highlight
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(slant * -4, 0, 8, 5, slant * 0.26, 0, Math.PI * 2);
      ctx.fill();
      // Thick furrowed black angry brow
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(slant * -26, -15);
      ctx.lineTo(slant * 22, -3);
      ctx.stroke();
      ctx.restore();
    };
    drawWolfEye(90, 126, 1);
    drawWolfEye(166, 126, -1);

    // Stern frown below snout
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(106, 184);
    ctx.quadraticCurveTo(128, 174, 150, 184);
    ctx.stroke();
  } else if (profile.headType === 'maskara') {
    // Wraparound carved cobalt-blue wooden mask over tan human head (wraps wide toward ears!)
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(36, 48, 184, 168, 28);
    ctx.fill();
    ctx.stroke();

    // Forehead gold diamond + red chevron brow paint
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(128, 58);
    ctx.lineTo(148, 76);
    ctx.lineTo(128, 92);
    ctx.lineTo(108, 76);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(52, 102);
    ctx.lineTo(128, 86);
    ctx.lineTo(204, 102);
    ctx.stroke();

    // Orange & gold tribal V cheek war-paint
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(54, 150);
    ctx.lineTo(90, 162);
    ctx.lineTo(66, 180);
    ctx.moveTo(202, 150);
    ctx.lineTo(166, 162);
    ctx.lineTo(190, 180);
    ctx.stroke();

    // Carved blue nose bridge
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.fillRect(117, 118, 22, 46);
    ctx.strokeRect(117, 118, 22, 46);

    // Deep carved black eye sockets with subtle amber glint
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(88, 128, 24, 16, 0.24, 0, Math.PI * 2);
    ctx.ellipse(168, 128, 24, 16, -0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(92, 129, 4.5, 0, Math.PI * 2);
    ctx.arc(164, 129, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Grimacing carved mouth + twin ivory upward fangs
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(94, 180, 68, 19, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    [108, 148].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 7, 199);
      ctx.lineTo(fx, 181);
      ctx.lineTo(fx + 7, 199);
      ctx.closePath();
      ctx.fill();
    });
  } else if (profile.headType === 'demon') {
    // Red Demon: crimson skin, cheek spots, angry black eyes with subtle crimson iris glint, upward white tusks
    ctx.fillStyle = '#b91c1c';
    [[64, 148, 8], [192, 150, 7], [72, 96, 6], [184, 98, 6]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Fierce slanted black eyes with crimson iris highlight
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(92, 130, 22, 16, 0.26, 0, Math.PI * 2);
    ctx.ellipse(164, 130, 22, 16, -0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(96, 131, 5.5, 0, Math.PI * 2);
    ctx.arc(160, 131, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Angry furrowed brow creases
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(68, 108);
    ctx.lineTo(118, 122);
    ctx.moveTo(188, 108);
    ctx.lineTo(138, 122);
    ctx.stroke();

    // Grimacing frown + twin upward white tusks/fangs
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(98, 178);
    ctx.quadraticCurveTo(128, 165, 158, 178);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    [108, 148].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 7, 178);
      ctx.lineTo(fx, 161);
      ctx.lineTo(fx + 7, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (profile.headType === 'vampire') {
    // Pale vampire face: sharp widow's peak hairline, glowing fiery orange eyes, thick black brows, downward fangs
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(54, 72);
    ctx.lineTo(128, 106);
    ctx.lineTo(202, 72);
    ctx.lineTo(202, 0);
    ctx.lineTo(54, 0);
    ctx.closePath();
    ctx.fill();

    const drawVampEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 21, 15, slant * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(slant * -2, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(slant * -2 - 3, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.save();
      ctx.translate(0, -15);
      ctx.rotate(slant * 0.34);
      ctx.fillRect(-24, -6, 48, 12);
      ctx.restore();
      ctx.restore();
    };
    drawVampEye(92, 134, 1);
    drawVampEye(164, 134, -1);

    // Stern mouth + twin sharp white downward fangs
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(104, 174);
    ctx.quadraticCurveTo(128, 166, 152, 174);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    [112, 144].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(fx - 5, 172);
      ctx.lineTo(fx, 187);
      ctx.lineTo(fx + 5, 172);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (profile.headType === 'mummy') {
    // Bandage-wrapped stripes across head + rich forest-green face slit with glowing yellow angry eyes & frown
    ctx.strokeStyle = '#9e8f70';
    ctx.lineWidth = 4.5;
    for (let y = 24; y < 245; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (y % 52 === 0 ? 13 : -11));
      ctx.stroke();
    }
    ctx.fillStyle = '#1e5631';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(54, 108, 148, 44, 10);
    ctx.fill();
    ctx.stroke();
    [94, 162].forEach((ex, idx) => {
      const slant = idx === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(ex, 130);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 13, slant * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(slant * -2, 1, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Stern frown peeking through lower bandage wrap
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(106, 178);
    ctx.quadraticCurveTo(128, 170, 150, 178);
    ctx.stroke();
  } else {
    // Bald Warrior: 3 bold vertical red claw scars on forehead + horizontal red war-paint stripe across cheeks
    if (profile.headType === 'warrior') {
      ctx.fillStyle = '#dc2626';
      [108, 128, 148].forEach((sx, i) => {
        ctx.beginPath();
        ctx.moveTo(sx - 5, 16);
        ctx.lineTo(sx + 5, 16);
        ctx.lineTo(sx + (i - 1) * 2, 94);
        ctx.closePath();
        ctx.fill();
      });
      // Horizontal red war-paint band under eyes
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(76, 162);
      ctx.quadraticCurveTo(128, 148, 180, 162);
      ctx.quadraticCurveTo(128, 156, 76, 162);
      ctx.fill();
    }

    // Slick Striker: subtle X scar on forehead above left brow
    if (profile.headType === 'scarred') {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(84, 88);
      ctx.lineTo(104, 102);
      ctx.moveTo(104, 88);
      ctx.lineTo(84, 102);
      ctx.stroke();
    }

    // Rosy cheek blush for Red Headband Girl
    if (profile.blush) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
      ctx.beginPath();
      ctx.ellipse(76, 158, 13, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(180, 158, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const browColor = profile.headType === 'master' ? '#f8fafc' : '#18181b';
    const irisColor = profile.headType === 'warrior' ? '#3b2416' : profile.headType === 'master' ? '#271410' : '#1e293b';
    const drawFierceEye = (cx, cy, slant) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Colored iris + black pupil + specular catchlight
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(slant * -3, 3, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(slant * -3, 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(slant * -3 - 3.5, -1.5, 3.8, 0, Math.PI * 2);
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
      ctx.lineWidth = 3;
      ctx.save();
      ctx.translate(0, -15);
      ctx.rotate(slant * 0.28);
      ctx.fillRect(-23, -6, 46, 12);
      ctx.strokeRect(-23, -6, 46, 12);
      ctx.restore();
      ctx.restore();
    };

    drawFierceEye(94, 130, 1);
    drawFierceEye(162, 130, -1);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.arc(128, 150, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#271410';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(114, 172);
    ctx.quadraticCurveTo(128, 166, 142, 172);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChibiCharacter(profile, teamRole = 'player', paddleSkin = null, customization = null) {
  const look = resolveAppearance(profile, customization);
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const ringColor = teamRole === 'player' ? 0x9ef01a : teamRole === 'partner' ? 0x38bdf8 : 0xff595e;
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.52, 22),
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

  // Merged legs (1 mesh + 1 outline per leg = 2 draw calls each)
  const createLeg = (side) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, 0.34, 0);
    const mergedLeg = buildMergedStaticGroup([
      { geo: new THREE.CylinderGeometry(0.082, 0.072, 0.17, 8), y: -0.09, color: look.skin },
      { geo: new THREE.BoxGeometry(0.165, 0.105, 0.245), y: -0.225, z: 0.035, color: look.shoes },
      { geo: new THREE.BoxGeometry(0.18, 0.045, 0.265), y: -0.295, z: 0.038, color: 0xf8fafc },
    ], { outlineThickness: 0.014 });
    if (mergedLeg) legPivot.add(mergedLeg);
    return legPivot;
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);
  rig.add(leftLeg, rightLeg);

  // Merged static body (shorts/skirt + torso + belt + collar + stripes; NO back jersey numbers!)
  const bodyParts = [
    {
      geo: look.hasSkirt
        ? new THREE.CylinderGeometry(0.20, 0.29, 0.21, 12)
        : new THREE.CylinderGeometry(0.21, 0.23, 0.19, 10),
      y: 0.41,
      color: look.shorts,
    },
    { geo: new THREE.CylinderGeometry(0.205, 0.215, 0.29, 10), y: 0.62, color: look.shirt },
    { geo: new THREE.CylinderGeometry(look.hasSkirt ? 0.224 : 0.218, look.hasSkirt ? 0.224 : 0.218, 0.055, look.hasSkirt ? 12 : 10), y: 0.505, color: look.shirtAccent, outline: false },
    { geo: new THREE.TorusGeometry(0.145, 0.028, 6, 12), y: 0.77, rx: Math.PI / 2, color: look.shirtAccent, outline: false },
  ];

  // Tribal Mask colorful striped polo OR Mummy yellow striped polo (zero extra draw calls!)
  if (look.headType === 'maskara') {
    bodyParts.push(
      { geo: new THREE.CylinderGeometry(0.213, 0.215, 0.068, 10), y: 0.61, color: 0x8b5cf6, outline: false },
      { geo: new THREE.CylinderGeometry(0.211, 0.213, 0.062, 10), y: 0.695, color: 0xf472b6, outline: false }
    );
  } else if (look.accessory === 'mummy_wrap') {
    [0.55, 0.635, 0.72].forEach((sy) => {
      bodyParts.push({ geo: new THREE.CylinderGeometry(0.215, 0.216, 0.044, 10), y: sy, color: 0xfacc15, outline: false });
    });
  }

  const mergedBody = buildMergedStaticGroup(bodyParts, { outlineThickness: 0.015 });
  if (mergedBody) rig.add(mergedBody);

  // Oversized chunky chibi head (~48% of total height)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.11, 0);
  rig.add(headGroup);

  const faceRig = createFaceRig(look, 'angry');
  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.405, 18, 14),
    new THREE.MeshToonMaterial({
      map: faceRig.texture,
      gradientMap: getCelGradientMap(),
    })
  );
  headSphere.scale.set(1.04, 0.96, 0.98);
  headSphere.rotation.y = -Math.PI / 2;
  headSphere.castShadow = true;
  addInkOutline(headSphere, 1.045);
  headGroup.add(headSphere);

  // All static head attachments (hair, ears, horns, feathers, snout, tufts, headbands, beard) merged into 1 mesh + 1 outline!
  const headParts = [];
  const accColor = look.accessoryColor || 0xffffff;

  if (look.headType !== 'skull' && look.headType !== 'panther' && look.headType !== 'vampire' && look.headType !== 'mummy' && look.headType !== 'demon') {
    [-0.40, 0.40].forEach((ex) => {
      headParts.push({ geo: new THREE.SphereGeometry(0.08, 8, 6), x: ex, y: -0.02, color: look.skin });
    });
  }

  if (look.hairStyle !== 'none') {
    const isOldMaster = look.accessory === 'master_beard';
    // Subtle lighter highlight shade so dark hair silhouettes read cleanly on dark backgrounds
    const hairHighlightCol = isOldMaster
      ? 0xffffff
      : look.hair === 0x272d38 || look.hair === 0x2a313c || look.hair === 0x18181b
      ? 0x4b5563
      : 0x6b4c35;

    if (!isOldMaster) {
      // Upper crown (lifted slightly back so brows & Slick Striker's X scar read cleanly) + full rear coverage
      headParts.push(
        {
          geo: new THREE.SphereGeometry(0.422, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
          y: 0.075,
          rx: -0.34,
          sx: 1.04,
          sy: 0.96,
          sz: 0.98,
          color: look.hair,
        },
        {
          geo: new THREE.SphereGeometry(0.424, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.54),
          y: -0.02,
          z: -0.04,
          rx: -1.16,
          sx: 1.04,
          sy: 0.96,
          sz: 0.98,
          color: look.hair,
        }
      );
      // Subtle flush back-upper hair sheen patch so dark hair reads cleanly without floating arcs
      if (look.hair === 0x272d38 || look.hair === 0x2a313c || look.hair === 0x18181b) {
        headParts.push({
          geo: new THREE.SphereGeometry(0.39, 10, 6, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.12, Math.PI * 0.22),
          y: 0.09,
          z: -0.06,
          rx: -0.42,
          sx: 1.04,
          sy: 0.96,
          sz: 1.0,
          color: hairHighlightCol,
          outline: false,
        });
      }
    } else {
      // Old Master: swept-back white hair crests & layered side wisps (NOT a bucket hat!)
      headParts.push({
        geo: new THREE.SphereGeometry(0.42, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.52),
        y: -0.01,
        z: -0.04,
        rx: -1.12,
        sx: 1.04,
        sy: 0.94,
        sz: 0.98,
        color: 0xe2e8f0,
      });
      [-0.22, -0.08, 0.08, 0.22].forEach((wx, idx) => {
        headParts.push({
          geo: new THREE.CapsuleGeometry(0.085, 0.28, 2, 5),
          x: wx,
          y: idx === 1 || idx === 2 ? 0.34 : 0.29,
          z: -0.06,
          rx: 1.18,
          rz: wx * -0.45,
          color: 0xf8fafc,
        });
      });
      [-0.38, 0.38].forEach((sx) => {
        headParts.push({
          geo: new THREE.CapsuleGeometry(0.055, 0.16, 2, 5),
          x: sx,
          y: 0.06,
          z: 0.06,
          rx: 0.3,
          color: 0xf1f5f9,
        });
      });
    }
  }

  // Hairstyles
  if (look.hairStyle === 'spiky' || look.hairStyle === 'spiky_fringe') {
    const count = look.hairStyle === 'spiky_fringe' ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const off = i - Math.floor(count / 2);
      headParts.push({
        geo: new THREE.ConeGeometry(look.hairStyle === 'spiky_fringe' ? 0.095 : 0.1, look.hairStyle === 'spiky_fringe' ? 0.29 : 0.24, 5),
        x: off * (look.hairStyle === 'spiky_fringe' ? 0.095 : 0.11),
        y: 0.40 - Math.abs(off) * 0.02,
        z: 0.11 - Math.abs(off) * 0.03,
        rx: 0.34,
        rz: -off * 0.24,
        color: look.hair,
      });
    }
    if (look.hairStyle === 'spiky_fringe') {
      // Jagged side-swept front fringe spikes above the gold headband
      [-0.22, -0.04, 0.16].forEach((fx, idx) => {
        headParts.push({
          geo: new THREE.ConeGeometry(0.075, 0.18, 4),
          x: fx,
          y: 0.31,
          z: 0.26,
          rx: 0.92,
          rz: (idx - 1) * -0.25,
          color: 0x6b4c35,
        });
      });
    }
  } else if (look.hairStyle === 'side_part') {
    // Slick Striker: layered side-swept hair with tapered fringe & highlight streak (leaves forehead X scar clear!)
    [-0.08, 0.06, 0.20].forEach((lx, idx) => {
      headParts.push({
        geo: new THREE.CapsuleGeometry(0.075, 0.30 - idx * 0.04, 4, 6),
        x: lx,
        y: 0.32 - idx * 0.025,
        z: 0.12 - idx * 0.02,
        rx: 1.08,
        rz: -0.45,
        color: idx === 1 ? 0x4b5563 : look.hair,
      });
    });
    // Back layered hair highlight crest so rear view isn't a solid black disc
    headParts.push({
      geo: new THREE.CapsuleGeometry(0.065, 0.36, 4, 6),
      x: 0.02,
      y: 0.14,
      z: -0.37,
      rz: 1.57,
      color: 0x475569,
      outline: false,
    });
  } else if (look.hairStyle === 'ponytail') {
    // Tall sporty top-back ponytail + gray band (matches ponytail_pro.webp!)
    headParts.push(
      { geo: new THREE.SphereGeometry(0.17, 10, 8), y: 0.52, z: -0.14, rx: -0.55, sx: 0.85, sy: 1.55, sz: 1.05, color: look.hair },
      { geo: new THREE.TorusGeometry(0.09, 0.028, 6, 10), y: 0.41, z: -0.08, rx: Math.PI / 2 - 0.3, color: 0x94a3b8, outline: false }
    );
  } else if (look.hairStyle === 'bob') {
    [-0.36, 0.36].forEach((hx) => {
      headParts.push({ geo: new THREE.CapsuleGeometry(0.115, 0.26, 4, 6), x: hx, y: -0.06, z: -0.02, color: look.hair });
    });
    headParts.push({ geo: new THREE.SphereGeometry(0.37, 12, 8), y: -0.06, z: -0.14, color: look.hair });
  } else if (look.hairStyle === 'slick_back') {
    [-0.14, 0, 0.14].forEach((rx, idx) => {
      headParts.push({
        geo: new THREE.CapsuleGeometry(0.088, 0.26, 4, 6),
        x: rx,
        y: idx === 1 ? 0.34 : 0.30,
        z: -0.05,
        rx: 1.05,
        color: look.hair,
      });
    });
  } else if (look.hairStyle === 'tied_back') {
    headParts.push(
      { geo: new THREE.SphereGeometry(0.16, 10, 8), y: 0.38, z: -0.18, color: look.hair },
      { geo: new THREE.TorusGeometry(0.12, 0.025, 6, 10), y: 0.32, z: -0.16, rx: Math.PI / 2, color: look.shirtAccent, outline: false }
    );
  }

  // Modular Accessories
  if (look.modularAccessories) {
    const hasAcc = (id) => look.modularAccessories.includes(id);
    if (hasAcc('headband')) {
      const hbCol = ACCESSORIES.find((a) => a.id === 'headband')?.color || 0xe63946;
      headParts.push({ geo: new THREE.TorusGeometry(0.39, 0.045, 6, 16), y: 0.11, rx: Math.PI / 2 - 0.12, color: hbCol });
    }
    if (hasAcc('cap')) {
      const capCol = ACCESSORIES.find((a) => a.id === 'cap')?.color || 0x1d4ed8;
      headParts.push(
        { geo: new THREE.SphereGeometry(0.415, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), y: 0.08, color: capCol },
        { geo: new THREE.BoxGeometry(0.48, 0.04, 0.3), y: 0.15, z: 0.38, rx: 0.1, color: capCol }
      );
    }
    if (hasAcc('sports_glasses')) {
      headParts.push({ geo: new THREE.BoxGeometry(0.54, 0.04, 0.05), y: 0.02, z: 0.38, color: 0x111827, outline: false });
      const lensMat = toonMat(0x38bdf8, { transparent: true, opacity: 0.78 });
      [-0.14, 0.14].forEach((gx) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.045), lensMat);
        lens.position.set(gx, 0.0, 0.385);
        headGroup.add(lens);
      });
    }
  }

  // Preset Roster Accessories
  if (look.accessory === 'striped_headband') {
    // Headband Girl (jazel): restored crisp white & blue striped headband!
    headParts.push(
      { geo: new THREE.TorusGeometry(0.434, 0.024, 6, 18), y: 0.168, rx: Math.PI / 2 - 0.12, sx: 1.035, sy: 1.0, sz: 1.0, color: 0xf8fafc, outline: false },
      { geo: new THREE.TorusGeometry(0.435, 0.028, 6, 18), y: 0.14, rx: Math.PI / 2 - 0.12, sx: 1.035, sy: 1.0, sz: 1.0, color: 0x2563eb },
      { geo: new THREE.TorusGeometry(0.434, 0.024, 6, 18), y: 0.112, rx: Math.PI / 2 - 0.12, sx: 1.035, sy: 1.0, sz: 1.0, color: 0xf8fafc, outline: false }
    );
  } else if (look.accessory === 'headband' || look.accessory === 'bandana') {
    headParts.push({ geo: new THREE.TorusGeometry(0.432, 0.05, 6, 18), y: 0.14, rx: Math.PI / 2 - 0.12, sx: 1.035, sy: 1.0, sz: 1.0, color: accColor });
    if (look.accessory === 'bandana') {
      // Side-tied red bandana knot & twin tails clearly visible from FRONT, SIDE, and BACK views!
      headParts.push({ geo: new THREE.SphereGeometry(0.085, 6, 5), x: -0.45, y: 0.11, z: -0.06, color: accColor });
      [-0.06, 0.05].forEach((oz, idx) => {
        headParts.push({
          geo: new THREE.BoxGeometry(0.085, 0.30, 0.05),
          x: -0.50 - idx * 0.04,
          y: -0.03 - idx * 0.05,
          z: -0.08 + oz,
          rz: -0.45 - idx * 0.25,
          color: accColor,
        });
      });
    }
  } else if (look.accessory === 'vampire_ears') {
    // Full slicked-back rear hair coverage + pointed pale vampire ears
    headParts.push({
      geo: new THREE.SphereGeometry(0.428, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      y: -0.02,
      z: -0.03,
      rx: -1.18,
      sx: 1.04,
      sy: 0.96,
      sz: 0.98,
      color: look.hair,
    });
    [-0.43, 0.43].forEach((ex) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.082, 0.24, 5),
        x: ex,
        y: 0.02,
        z: 0.01,
        rz: ex < 0 ? 1.18 : -1.18,
        color: look.skin,
      });
    });
  } else if (look.accessory === 'mummy_wrap') {
    headParts.push(
      { geo: new THREE.TorusGeometry(0.39, 0.048, 6, 14), y: 0.20, rx: Math.PI / 2 - 0.18, color: 0xe7dec8 },
      { geo: new THREE.TorusGeometry(0.405, 0.042, 6, 14), y: 0.12, rx: Math.PI / 2 - 0.08, color: 0xfacc15 },
      { geo: new THREE.BoxGeometry(0.46, 0.04, 0.26), y: 0.14, z: 0.38, rx: 0.12, color: 0xe7dec8 },
      { geo: new THREE.BoxGeometry(0.09, 0.28, 0.035), x: -0.24, y: -0.04, z: -0.36, rz: 0.28, color: 0xe7dec8 }
    );
  } else if (look.accessory === 'visor') {
    // Real athletic visor: white band + prominent forward-projecting curved brim + dark underside rim
    headParts.push(
      { geo: new THREE.TorusGeometry(0.434, 0.046, 6, 18), y: 0.145, rx: Math.PI / 2 - 0.08, sx: 1.035, sy: 1.0, sz: 1.0, color: accColor },
      { geo: new THREE.BoxGeometry(0.56, 0.042, 0.38), y: 0.145, z: 0.45, rx: 0.16, color: accColor },
      { geo: new THREE.BoxGeometry(0.58, 0.018, 0.40), y: 0.122, z: 0.455, rx: 0.16, color: 0x334155, outline: false }
    );
  } else if (look.accessory === 'master_beard') {
    // Old Master: swept white hair/headband + cleanly placed round black glasses + big fluffy white mustache & beard
    headParts.push(
      { geo: new THREE.TorusGeometry(0.432, 0.05, 6, 18), y: 0.15, rx: Math.PI / 2 - 0.10, sx: 1.035, sy: 1.0, sz: 1.0, color: 0xf8fafc },
      // Round black spectacles lowered slightly so eyes sit cleanly inside frames (below brows)
      { geo: new THREE.TorusGeometry(0.088, 0.016, 5, 14), x: -0.135, y: -0.02, z: 0.415, color: 0x18181b, outline: false },
      { geo: new THREE.TorusGeometry(0.088, 0.016, 5, 14), x: 0.135, y: -0.02, z: 0.415, color: 0x18181b, outline: false },
      { geo: new THREE.BoxGeometry(0.08, 0.022, 0.02), y: -0.015, z: 0.418, color: 0x18181b, outline: false },
      // Big fluffy white beard & curved mustache below glasses
      { geo: new THREE.SphereGeometry(0.24, 10, 8), y: -0.25, z: 0.23, sx: 1.32, sy: 0.96, sz: 0.80, color: 0xf8fafc },
      { geo: new THREE.ConeGeometry(0.14, 0.16, 6), y: -0.40, z: 0.24, rx: Math.PI, color: 0xf8fafc },
      { geo: new THREE.CapsuleGeometry(0.056, 0.14, 4, 6), x: -0.135, y: -0.14, z: 0.37, rz: 1.28, color: 0xf8fafc },
      { geo: new THREE.CapsuleGeometry(0.056, 0.14, 4, 6), x: 0.135, y: -0.14, z: 0.37, rz: -1.28, color: 0xf8fafc }
    );
  } else if (look.accessory === 'warrior_earring') {
    // Bald Warrior: brown chin goatee + silver hoop earring on left ear
    headParts.push(
      { geo: new THREE.ConeGeometry(0.088, 0.18, 6), y: -0.35, z: 0.25, rx: Math.PI, color: 0x5c3a21 },
      { geo: new THREE.TorusGeometry(0.058, 0.015, 5, 12), x: -0.43, y: -0.10, z: 0.0, ry: Math.PI / 2, color: 0xe2e8f0 }
    );
  } else if (look.accessory === 'earring') {
    // Ponytail Pro: silver hoop earring on left ear
    headParts.push(
      { geo: new THREE.TorusGeometry(0.055, 0.014, 5, 12), x: -0.43, y: -0.10, z: 0.0, ry: Math.PI / 2, color: 0xe2e8f0 }
    );
  } else if (look.accessory === 'tribal_crown') {
    // Tribal Mask: shaggy brown rear hair + TALL 3-feather crest + curved ivory horns + gold chin tuft
    headParts.push({
      geo: new THREE.SphereGeometry(0.43, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      y: 0.02,
      z: -0.05,
      rx: -0.78,
      sx: 1.04,
      sy: 0.96,
      sz: 0.98,
      color: look.hair,
    });
    // Tall 3-feather crest (center tall red feather + flanking sky-blue feathers with white accent tips)
    const feathers = [
      { x: -0.16, y: 0.50, h: 0.36, rot: 0.30, col: 0x38bdf8, tip: 0xf8fafc },
      { x: 0.0, y: 0.56, h: 0.44, rot: 0.0, col: 0xef4444, tip: 0xf8fafc },
      { x: 0.16, y: 0.50, h: 0.36, rot: -0.30, col: 0x38bdf8, tip: 0xf8fafc },
    ];
    feathers.forEach((f) => {
      headParts.push(
        { geo: new THREE.BoxGeometry(0.115, f.h, 0.048), x: f.x, y: f.y, z: 0.04, rz: f.rot, color: f.col },
        { geo: new THREE.BoxGeometry(0.118, 0.075, 0.052), x: f.x - Math.sin(f.rot) * 0.06, y: f.y + Math.cos(f.rot) * 0.06, z: 0.042, rz: f.rot, color: f.tip, outline: false }
      );
    });
    // Twin curved ivory side horns
    [-0.40, 0.40].forEach((hx) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.075, 0.27, 6),
        x: hx,
        y: 0.25,
        z: 0.05,
        rz: hx < 0 ? 0.66 : -0.66,
        color: 0xf8fafc,
      });
    });
    // Small golden chin tuft below mask
    headParts.push({ geo: new THREE.ConeGeometry(0.062, 0.14, 6), y: -0.36, z: 0.26, rx: Math.PI, color: 0xeab308 });
  } else if (look.accessory === 'panther_ears') {
    // Werewolf: charcoal wolf ears + light-gray inner fluff + crown tufts + rounded 3D snout + dark nose + cheek fur tufts
    [-0.25, 0.25].forEach((ex) => {
      headParts.push(
        { geo: new THREE.ConeGeometry(0.135, 0.34, 4), x: ex, y: 0.38, z: -0.02, rz: ex < 0 ? 0.30 : -0.30, color: look.skin },
        { geo: new THREE.ConeGeometry(0.07, 0.21, 4), x: ex, y: 0.36, z: 0.04, rz: ex < 0 ? 0.30 : -0.30, color: 0xe5e7eb, outline: false }
      );
    });
    [-0.06, 0.05].forEach((cx, i) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.072, 0.17, 4),
        x: cx,
        y: 0.42,
        z: 0.04,
        rz: i === 0 ? 0.22 : -0.18,
        color: look.skin,
      });
    });
    headParts.push(
      { geo: new THREE.SphereGeometry(0.135, 10, 8), y: -0.09, z: 0.36, sx: 1.18, sy: 0.72, sz: 0.85, color: 0x5a6069 },
      { geo: new THREE.SphereGeometry(0.055, 8, 6), y: -0.04, z: 0.46, sx: 1.2, sy: 0.8, sz: 0.9, color: 0x111827, outline: false }
    );
    [-0.41, 0.41].forEach((tx) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.092, 0.20, 4),
        x: tx,
        y: -0.09,
        z: 0.04,
        rz: tx < 0 ? 1.38 : -1.38,
        color: look.skin,
      });
    });
  } else if (look.accessory === 'demon_horns') {
    // Red Demon: bright red fighter headband + bold dark-burgundy horns + pointed ears + red goatee
    headParts.push({ geo: new THREE.TorusGeometry(0.41, 0.048, 6, 18), y: 0.12, rx: Math.PI / 2 - 0.10, color: 0xef4444 });
    [-0.26, 0.26].forEach((hx) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.095, 0.34, 6),
        x: hx,
        y: 0.40,
        z: 0.05,
        rx: 0.16,
        rz: hx < 0 ? 0.56 : -0.56,
        color: 0x5c1616,
      });
    });
    [-0.43, 0.43].forEach((ex) => {
      headParts.push({
        geo: new THREE.ConeGeometry(0.075, 0.20, 5),
        x: ex,
        y: 0.01,
        rz: ex < 0 ? 1.2 : -1.2,
        color: look.skin,
      });
    });
    headParts.push({ geo: new THREE.ConeGeometry(0.068, 0.14, 6), y: -0.36, z: 0.24, rx: Math.PI, color: 0xb91c1c });
  } else if (look.accessory === 'skull_horns') {
    headParts.push({ geo: new THREE.TorusGeometry(0.40, 0.048, 6, 16), y: 0.13, rx: Math.PI / 2 - 0.1, color: accColor });
    [-0.24, 0.24].forEach((hx) => {
      headParts.push({ geo: new THREE.ConeGeometry(0.075, 0.22, 6), x: hx, y: 0.34, z: 0.04, rz: hx < 0 ? 0.55 : -0.55, color: 0xf1f5f9 });
    });
  }

  const mergedHeadExtras = buildMergedStaticGroup(headParts, { outlineThickness: 0.016 });
  if (mergedHeadExtras) headGroup.add(mergedHeadExtras);

  // Merged Arms (optional short sleeve for polo vs bare shoulders for tank tops + arm + wristband)
  const hasModWb = look.modularAccessories && look.modularAccessories.includes('wristbands');
  const hasPresetWb =
    !look.modularAccessories &&
    (look.accessory === 'bandana' ||
      look.accessory === 'headband' ||
      look.accessory === 'striped_headband' ||
      look.accessory === 'visor' ||
      look.accessory === 'earring' ||
      look.accessory === 'wristbands_only' ||
      look.accessory === 'mummy_wrap' ||
      look.accessory === 'vampire_ears' ||
      look.accessory === 'panther_ears' ||
      look.accessory === 'demon_horns' ||
      look.accessory === 'tribal_crown' ||
      look.accessory === 'master_beard' ||
      look.accessory === 'warrior_earring' ||
      look.accessory === 'skull_horns');
  const wbHex = hasModWb
    ? (ACCESSORIES.find((a) => a.id === 'wristbands')?.color || 0xffd23f)
    : look.accessory === 'mummy_wrap'
    ? 0xe7dec8
    : look.accessory === 'demon_horns'
    ? 0x18181b
    : look.accessoryColor || 0xe63946;

  const buildArm = (xPos) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xPos, 0.72, 0);
    const armParts = [];
    if (!look.sleeveless) {
      armParts.push({ geo: new THREE.CylinderGeometry(0.076, 0.084, 0.10, 8), y: -0.04, color: look.shirt });
    }
    armParts.push({ geo: new THREE.CapsuleGeometry(0.064, 0.14, 4, 6), y: -0.14, color: look.skin });
    if (hasModWb || hasPresetWb) {
      armParts.push({ geo: new THREE.CylinderGeometry(0.07, 0.07, 0.055, 8), y: -0.18, color: wbHex, outline: false });
    }
    const mergedArm = buildMergedStaticGroup(armParts, { outlineThickness: 0.013 });
    if (mergedArm) armPivot.add(mergedArm);
    return armPivot;
  };

  const leftArm = buildArm(-0.26);
  const rightArm = buildArm(0.26);
  rig.add(leftArm, rightArm);

  // Paddle: Hero Signature palette by default, overridden when player equips a shop paddle skin
  const resolvedPaddle = resolvePaddleColors(profile, paddleSkin);
  const { group: paddleGroup, faceMat: paddleFaceMat } = createPickleballPaddle({
    faceColor: resolvedPaddle.faceColor,
    rimColor: resolvedPaddle.rimColor,
    gripColor: resolvedPaddle.gripColor,
    accentColor: resolvedPaddle.accentColor,
    emissive: resolvedPaddle.emissive,
  });
  paddleGroup.position.set(0.06, -0.22, 0.04);
  paddleGroup.rotation.set(0.28, 0.32, -0.58);
  rightArm.add(paddleGroup);

  const animator = new CharacterAnimator({
    rig,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    paddleFaceMat,
    baseEmissive: resolvedPaddle.emissive,
    style: profile.style,
    faceRig,
  });

  return {
    root,
    rig,
    footRing,
    animator,
    faceRig,
    setExpression: (expr) => faceRig.setExpression(expr),
    triggerSwing: (type) => animator.triggerSwing(type),
    triggerReaction: (type) => animator.triggerReaction(type),
    resetAnimation: () => animator.reset(),
    setBallLook: (yaw) => animator.setBallLook(yaw),
    setCharge: (val) => animator.setCharge(val),
    setMovementState: (state) => animator.setMovementState(state),
    updateAnimation: (dt, speed, elapsed) => animator.update(dt, speed, elapsed),
  };
}
