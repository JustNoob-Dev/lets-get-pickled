import * as THREE from 'three';

// Phase 5 / 2.5D Animated Sprite-Sheet Character Renderer
// Compatible drop-in interface with ChibiFactory's 3D rig (zero changes to Game/AI/Physics!)
// Expected sprite-sheet layout (4 cols x 3 rows):
//   Row 0 (top):    Idle (4 frames)
//   Row 1 (middle): Run  (4 frames)
//   Row 2 (bottom): Swing (4 frames)

const textureCache = new Map();

function loadSpriteTexture(url) {
  if (textureCache.has(url)) {
    return textureCache.get(url).clone();
  }
  const loader = new THREE.TextureLoader();
  const base = loader.load(url);
  base.colorSpace = THREE.SRGBColorSpace;
  base.magFilter = THREE.LinearFilter;
  base.minFilter = THREE.LinearMipmapLinearFilter;
  base.generateMipmaps = true;
  base.wrapS = THREE.RepeatWrapping;
  base.wrapT = THREE.RepeatWrapping;
  textureCache.set(url, base);
  return base.clone();
}

export function createSpriteCharacter(profile, teamRole = 'player') {
  const cols = profile.spriteGrid?.cols || 4;
  const rows = profile.spriteGrid?.rows || 3;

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
  tex.offset.set(0, (rows - 1) / rows); // Row 0 (top)

  const spriteMat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.35,
    depthWrite: true,
  });

  const sprite = new THREE.Sprite(spriteMat);
  // Aspect ratio matches 256x192 cell (1.333:1), sized cleanly to match 3D chibi height (~1.65m)
  const baseWidth = 2.08;
  const baseHeight = 1.56;
  sprite.scale.set(baseWidth, baseHeight, 1);
  sprite.position.set(0, baseHeight * 0.49, 0);
  rig.add(sprite);

  // Animation state
  let animTime = Math.random() * 4;
  let swingTimer = 0;
  let swingDuration = 0.28;
  let reactionType = null;
  let reactionTimer = 0;
  let chargeAmount = 0;
  let facingSign = 1; // +1 right, -1 left
  let leanX = 0;
  let lungeProgress = 0;

  function setFrame(col, rowFromTop, flipX = false) {
    const safeCol = ((col % cols) + cols) % cols;
    const texRow = rows - 1 - Math.max(0, Math.min(rows - 1, rowFromTop));
    if (flipX) {
      tex.repeat.set(-1 / cols, 1 / rows);
      tex.offset.set((safeCol + 1) / cols, texRow / rows);
    } else {
      tex.repeat.set(1 / cols, 1 / rows);
      tex.offset.set(safeCol / cols, texRow / rows);
    }
  }

  return {
    root,
    rig,
    footRing,
    isSpriteCharacter: true,

    triggerSwing(type = 'forehand') {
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
      let col = 0;
      let bobY = 0;
      let sx = 1;
      let sy = 1;

      if (swingTimer > 0) {
        swingTimer = Math.max(0, swingTimer - dt);
        const progress = 1 - swingTimer / Math.max(0.01, swingDuration);
        row = 2; // Swing row
        col = Math.min(cols - 1, Math.floor(progress * cols));
        const pop = Math.sin(progress * Math.PI) * 0.08;
        sx = 1 + pop;
        sy = 1 - pop * 0.4;
      } else if (speed > 0.35) {
        row = 1; // Run row
        const fps = 8 + Math.min(6, speed * 0.9);
        col = Math.floor(animTime * fps) % cols;
        bobY = Math.abs(Math.sin(animTime * fps * 0.8)) * 0.06;
      } else {
        row = 0; // Idle row
        col = Math.floor(elapsed * 4.2) % cols;
        bobY = Math.sin(elapsed * 3.2) * 0.025;
      }

      // Lunge stretch & celebration / defeat reaction
      if (lungeProgress > 0) {
        sx *= 1 + lungeProgress * 0.14;
        sy *= 1 - lungeProgress * 0.08;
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

      // Subtle charge tint feedback
      if (chargeAmount > 0.05) {
        spriteMat.color.setRGB(1, 1 - chargeAmount * 0.12, 1 - chargeAmount * 0.35);
      } else {
        spriteMat.color.setHex(0xffffff);
      }

      setFrame(col, row, facingSign < 0);
      sprite.position.set(leanX * 0.06, baseHeight * 0.49 + bobY, 0);
      sprite.scale.set(baseWidth * sx, baseHeight * sy, 1);
    },
  };
}
