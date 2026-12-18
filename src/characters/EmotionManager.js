import * as THREE from 'three';

// Step 9: Code-Based Cartoon Emotion System (10 Emotion States + Barkada "GG!" Moment)
// Pre-renders crisp bold-outlined comic head badges once onto offscreen canvases (zero per-frame GC!)

export const EMOTIONS = [
  'neutral',
  'focused',
  'angry',
  'happy',
  'laughing',
  'shocked',
  'sad',
  'smug',
  'tired',
  'hyped',
];

const BADGE_SPECS = {
  neutral:  { bg: null,      ring: null,      symbol: '',    motion: 'none' },
  focused:  { bg: '#e0f2fe', ring: '#0284c7', symbol: 'GO',  motion: 'bob' },
  angry:    { bg: '#fee2e2', ring: '#dc2626', symbol: '!!',  motion: 'pulse' },
  happy:    { bg: '#fef9c3', ring: '#ca8a04', symbol: '^^',  motion: 'bounce' },
  laughing: { bg: '#dcfce7', ring: '#16a34a', symbol: 'XD',  motion: 'bounce' },
  shocked:  { bg: '#fef3c7', ring: '#ea580c', symbol: '?!',  motion: 'shake' },
  sad:      { bg: '#dbeafe', ring: '#2563eb', symbol: 'T_T', motion: 'droop' },
  smug:     { bg: '#f3e8ff', ring: '#9333ea', symbol: 'GG',  motion: 'bob' },
  tired:    { bg: '#e0f2fe', ring: '#0369a1', symbol: 'zzZ', motion: 'droop' },
  hyped:    { bg: '#fef08a', ring: '#dc2626', symbol: 'MAX', motion: 'pulse' },
  gg:       { bg: '#bbf7d0', ring: '#15803d', symbol: 'GG!', motion: 'bounce' },
};

function createEmotionTexture(key) {
  const spec = BADGE_SPECS[key] || BADGE_SPECS.neutral;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!spec.symbol) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Comic speech bubble with bold black outline
  ctx.save();
  ctx.fillStyle = spec.bg;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 58, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner colored ring
  ctx.strokeStyle = spec.ring;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 58, 37, 0, Math.PI * 2);
  ctx.stroke();

  // Bubble pointer tail
  ctx.fillStyle = spec.bg;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(46, 94);
  ctx.lineTo(36, 118);
  ctx.lineTo(64, 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Symbol or "GG!"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (key === 'gg') {
    ctx.font = '900 34px Fredoka, sans-serif';
    ctx.fillStyle = '#14532d';
    ctx.fillText('GG!', 64, 60);
  } else {
    ctx.font = '48px system-ui, sans-serif';
    ctx.fillText(spec.symbol, 64, 61);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export class EmotionManager {
  constructor() {
    this.textures = {};
    Object.keys(BADGE_SPECS).forEach((k) => {
      this.textures[k] = createEmotionTexture(k);
    });
    this.instances = new Map(); // actorId -> { actor, sprite, mat, state, overrideState, overrideTimer }
  }

  attach(actor) {
    if (!actor || !actor.visual?.root) return;
    if (this.instances.has(actor.id)) return;
    const mat = new THREE.SpriteMaterial({
      map: this.textures.neutral,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.56, 0.56, 1);
    sprite.position.set(0.52, 1.56, 0.05);
    sprite.visible = false;
    actor.visual.root.add(sprite);

    // Opponent starts angrier (competitive!) while player starts focused
    const initial = actor.team === 'opp' ? 'angry' : 'focused';
    this.instances.set(actor.id, {
      actor,
      sprite,
      mat,
      baseState: initial,
      overrideState: null,
      overrideTimer: 0,
    });
  }

  disposeAll() {
    for (const inst of this.instances.values()) {
      if (inst.sprite.parent) inst.sprite.parent.remove(inst.sprite);
      inst.mat.dispose();
    }
    this.instances.clear();
  }

  // Sync both teams to rally tension (opponent escalates faster!)
  updateRallyMood(rallyCount, isMatchActive) {
    for (const inst of this.instances.values()) {
      if (!isMatchActive) {
        inst.baseState = 'neutral';
        continue;
      }
      const isOpp = inst.actor.team === 'opp';
      if (rallyCount === 0) {
        inst.baseState = isOpp ? 'angry' : 'focused';
      } else if (rallyCount >= (isOpp ? 8 : 10)) {
        inst.baseState = 'hyped';
      } else if (rallyCount >= (isOpp ? 4 : 5)) {
        inst.baseState = 'angry';
      } else {
        inst.baseState = isOpp ? 'angry' : 'focused';
      }
    }
  }

  // Temporary event override (e.g., shocked 0.5s on miss/net, hyped on perfect/ulti, smug/sad after point)
  setTemporary(actor, emotion, duration = 0.9) {
    if (!actor) return;
    const inst = this.instances.get(actor.id);
    if (!inst || !this.textures[emotion]) return;
    inst.overrideState = emotion;
    inst.overrideTimer = duration;
  }

  setTeamTemporary(team, emotion, duration = 1.0) {
    for (const inst of this.instances.values()) {
      if (inst.actor.team === team) {
        inst.overrideState = emotion;
        inst.overrideTimer = duration;
      }
    }
  }

  // Match End "GG!" Barkada moment — BOTH teams happy & laughing together!
  triggerMatchEndGG() {
    for (const inst of this.instances.values()) {
      inst.baseState = 'laughing';
      inst.overrideState = 'gg';
      inst.overrideTimer = 2.4;
    }
  }

  resetForPoint() {
    for (const inst of this.instances.values()) {
      inst.overrideState = null;
      inst.overrideTimer = 0;
      inst.baseState = inst.actor.team === 'opp' ? 'angry' : 'focused';
    }
  }

  update(dt, elapsed, isMenu) {
    for (const inst of this.instances.values()) {
      if (isMenu) {
        inst.sprite.visible = false;
        continue;
      }
      if (inst.overrideTimer > 0) {
        inst.overrideTimer = Math.max(0, inst.overrideTimer - dt);
        if (inst.overrideTimer === 0) inst.overrideState = null;
      }

      const activeKey = inst.overrideState || inst.baseState || 'neutral';
      const spec = BADGE_SPECS[activeKey] || BADGE_SPECS.neutral;
      if (!spec.symbol) {
        inst.sprite.visible = false;
        continue;
      }

      if (inst.mat.map !== this.textures[activeKey]) {
        inst.mat.map = this.textures[activeKey];
      }
      inst.sprite.visible = true;

      // Subtle motion personality per emotion
      let ox = 0.52;
      let oy = 1.56;
      let sc = 0.54;
      if (spec.motion === 'pulse') {
        sc = 0.54 + Math.sin(elapsed * 12) * 0.06;
      } else if (spec.motion === 'bounce') {
        oy = 1.56 + Math.abs(Math.sin(elapsed * 9)) * 0.14;
      } else if (spec.motion === 'shake') {
        ox = 0.52 + Math.sin(elapsed * 32) * 0.05;
      } else if (spec.motion === 'droop') {
        oy = 1.48 - Math.sin(elapsed * 3) * 0.04;
      } else {
        oy = 1.56 + Math.sin(elapsed * 4.5) * 0.04;
      }
      inst.sprite.position.set(ox, oy, 0.06);
      inst.sprite.scale.set(sc, sc, 1);
    }
  }
}
