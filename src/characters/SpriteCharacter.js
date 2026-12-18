import * as THREE from 'three';

// 2.5D Animated Sprite-Sheet Character Renderer
// Supports both:
//   - 4x3 single-direction sheets (Row 0: Idle, Row 1: Run, Row 2: Swing)
//   - 12x5 multi-directional sheets:
//       Cols 0-3: Front | Cols 4-7: Back | Cols 8-11: Side
//       Row 0: Idle | Row 1: Run | Row 2: Forehand | Row 3: Backhand/Serve | Row 4: Win/Lose Reactions

const textureCache = new Map();

function loadSpriteTexture(url) {
  if (textureCache.has(url)) {
    return textureCache.get(url).clone();
  }
  const loader = new THREE.TextureLoader();
  const base = loader.load(url);
  base.colorSpace = THREE.SRGBColorSpace;
  base.magFilter = THREE.LinearFilter;
  base.minFilter = THREE.LinearFilter;
  base.generateMipmaps = false;
  base.wrapS = THREE.ClampToEdgeWrapping;
  base.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(url, base);
  return base.clone();
}

export function disposeSprite(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
}

export function createSpriteCharacter(profile, teamRole = 'player') {
  const cols = profile.spriteGrid?.cols || 4;
  const rows = profile.spriteGrid?.rows || 3;
  const isMultiDir = cols === 12 && rows === 5;
  const framesPerAnim = 4;

  const root = new THREE.Group();

  // Soft oval ground shadow (matches chibi reference!)
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 22),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.30, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.15, 0.78, 1);
  shadow.position.y = 0.015;
  root.add(shadow);

  // Team ground indicator ring
  const ringColor = teamRole === 'player' ? 0x9ef01a : teamRole === 'partner' ? 0x38bdf8 : 0xff595e;
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.54, 28),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: teamRole === 'player' ? 0.88 : 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.02;
  root.add(footRing);

  const rig = new THREE.Group();
  root.add(rig);

  // Clone texture per actor so each player has independent UV frame offsets
  const tex = loadSpriteTexture(profile.spriteSheet);
  tex.needsUpdate = true;
  tex.repeat.set(1 / cols, 1 / rows);
  tex.offset.set(0, (rows - 1) / rows);

  const spriteMat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.35,
    depthWrite: true,
  });

  const sprite = new THREE.Sprite(spriteMat);
  // Match exact cell aspect ratio of 1024x576 sheet:
  // 4x3 cell = 256x192 (1.333:1) | 12x5 cell = 85.33x115.2 (0.741:1)
  const baseHeight = isMultiDir ? 1.62 : 1.56;
  const baseWidth = isMultiDir ? baseHeight * (1024 / cols) / (576 / rows) : 2.08;
  sprite.scale.set(baseWidth, baseHeight, 1);
  sprite.position.set(0, baseHeight * 0.49, 0);
  rig.add(sprite);

  // Animation state
  let animTime = Math.random() * 4;
  let swingTimer = 0;
  let swingDuration = 0.28;
  let swingKind = 'forehand';
  let reactionType = null;
  let reactionTimer = 0;
  let chargeAmount = 0;
  let facingSign = 1; // +1 right, -1 left
  let leanX = 0;
  let lungeProgress = 0;

  function setFrame(col, rowFromTop, flipX = false) {
    const safeCol = Math.max(0, Math.min(cols - 1, col));
    const texRow = rows - 1 - Math.max(0, Math.min(rows - 1, rowFromTop));
    // Tiny UV inset prevents 1px bleeding from neighboring sprite-sheet cells
    const padU = isMultiDir ? 0.0085 : 0.002;
    const padV = isMultiDir ? 0.004 : 0.004;
    const cellU = 1 / cols - padU * 2;
    const cellV = 1 / rows - padV * 2;
    const offV = texRow / rows + padV;
    if (flipX) {
      tex.repeat.set(-cellU, cellV);
      tex.offset.set((safeCol + 1) / cols - padU, offV);
    } else {
      tex.repeat.set(cellU, cellV);
      tex.offset.set(safeCol / cols + padU, offV);
    }
  }

  return {
    root,
    rig,
    footRing,
    isSpriteCharacter: true,

    triggerSwing(type = 'forehand') {
      swingKind = type;
      swingDuration =
        type === 'smash' ? 0.32 :
        type === 'serve' ? 0.34 :
        type === 'lob' ? 0.32 :
        type === 'dink' ? 0.24 : 0.28;
      swingTimer = swingDuration;
      if (type === 'backhand') facingSign = -1;
      else if (type === 'forehand' || type === 'serve') facingSign = 1;
    },

    triggerReaction(type) {
      reactionType = type;
      reactionTimer = type === 'win' ? 1.15 : 1.0;
    },

    resetAnimation() {
      swingTimer = 0;
      reactionType = null;
      reactionTimer = 0;
      chargeAmount = 0;
      lungeProgress = 0;
      leanX = 0;
      sprite.position.set(0, baseHeight * 0.49, 0);
      sprite.scale.set(baseWidth, baseHeight, 1);
      spriteMat.color.setHex(0xffffff);
      setFrame(0, 0, false);
    },

    setBallLook() {},

    setCharge(val) {
      chargeAmount = Math.max(0, Math.min(1, val));
    },

    setMovementState({ leanX: lx = 0, lungeProgress: lp = 0 } = {}) {
      leanX = lx;
      lungeProgress = lp;
      if (Math.abs(lx) > 0.22 && swingTimer <= 0) {
        facingSign = lx < 0 ? -1 : 1;
      }
    },

    updateAnimation(dt, speed, elapsed) {
      animTime += dt;

      let row = 0;
      let frameInAnim = 0;
      let colOffset = 0;
      let flipX = false;
      let bobY = 0;
      let sx = 1;
      let sy = 1;

      if (isMultiDir) {
        // Determine direction bank: Front (0-3), Back (4-7), Side (8-11)
        const rotAbs = Math.abs(root.rotation.y);
        const facingAway = rotAbs > 1.65 && rotAbs < 4.65;

        if (reactionTimer > 0) {
          // Dedicated Row 4 win/lose reactions facing front!
          reactionTimer = Math.max(0, reactionTimer - dt);
          row = 4;
          colOffset = 0;
          if (reactionType === 'win') {
            frameInAnim = Math.floor(elapsed * 8) % 3; // cols 0, 1, 2 cheer jump!
            bobY += Math.abs(Math.sin(reactionTimer * 12)) * 0.22;
          } else {
            frameInAnim = 3; // col 3 sad slump!
          }
        } else if (swingTimer > 0) {
          swingTimer = Math.max(0, swingTimer - dt);
          const progress = 1 - swingTimer / Math.max(0.01, swingDuration);
          row = (swingKind === 'backhand' || swingKind === 'serve' || swingKind === 'dink' || swingKind === 'lob') ? 3 : 2;
          frameInAnim = Math.min(framesPerAnim - 1, Math.floor(progress * framesPerAnim));
          colOffset = facingAway ? 4 : 0;
          const pop = Math.sin(progress * Math.PI) * 0.08;
          sx = 1 + pop;
          sy = 1 - pop * 0.35;
        } else if (speed > 0.35) {
          row = 1;
          const fps = 8 + Math.min(6, speed * 0.9);
          frameInAnim = Math.floor(animTime * fps) % framesPerAnim;
          bobY = Math.abs(Math.sin(animTime * fps * 0.8)) * 0.05;
          if (Math.abs(leanX) > 0.45) {
            colOffset = 8; // Side run bank
            flipX = facingSign < 0;
          } else {
            colOffset = facingAway ? 4 : 0;
          }
        } else {
          row = 0;
          colOffset = facingAway ? 4 : 0;
          frameInAnim = Math.floor(elapsed * 4.2) % framesPerAnim;
          bobY = Math.sin(elapsed * 3.2) * 0.02;
        }
      } else {
        // Standard 4x3 single-direction sheet (Visor Guy, Skeleton)
        flipX = facingSign < 0;
        if (swingTimer > 0) {
          swingTimer = Math.max(0, swingTimer - dt);
          const progress = 1 - swingTimer / Math.max(0.01, swingDuration);
          row = 2;
          frameInAnim = Math.min(framesPerAnim - 1, Math.floor(progress * framesPerAnim));
          const pop = Math.sin(progress * Math.PI) * 0.08;
          sx = 1 + pop;
          sy = 1 - pop * 0.4;
        } else if (speed > 0.35) {
          row = 1;
          const fps = 8 + Math.min(6, speed * 0.9);
          frameInAnim = Math.floor(animTime * fps) % framesPerAnim;
          bobY = Math.abs(Math.sin(animTime * fps * 0.8)) * 0.06;
        } else {
          row = 0;
          frameInAnim = Math.floor(elapsed * 4.2) % framesPerAnim;
          bobY = Math.sin(elapsed * 3.2) * 0.025;
        }

        if (reactionTimer > 0) {
          reactionTimer = Math.max(0, reactionTimer - dt);
          if (reactionType === 'win') {
            bobY += Math.abs(Math.sin(reactionTimer * 12)) * 0.26;
          } else if (reactionType === 'lose') {
            sy *= 0.92;
            sx *= 1.06;
          }
        }
      }

      if (lungeProgress > 0) {
        sx *= 1 + lungeProgress * 0.14;
        sy *= 1 - lungeProgress * 0.08;
      }

      if (chargeAmount > 0.05) {
        spriteMat.color.setRGB(1, 1 - chargeAmount * 0.12, 1 - chargeAmount * 0.35);
      } else {
        spriteMat.color.setHex(0xffffff);
      }

      setFrame(colOffset + frameInAnim, row, flipX);
      sprite.position.set(leanX * 0.06, baseHeight * 0.49 + bobY, 0);
      sprite.scale.set(baseWidth * sx, baseHeight * sy, 1);
    },
  };
}
