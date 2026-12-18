import * as THREE from 'three';

// Pooled 2.5D Sprite Effects Engine (zero per-frame allocations, mobile-friendly!)
// Uses sliced transparent PNG props from assets/props/

const PROP_URLS = {
  impact: ['./assets/props/impact_1.png', './assets/props/impact_2.png', './assets/props/impact_3.png'],
  trail: ['./assets/props/trail_1.png', './assets/props/trail_2.png', './assets/props/trail_3.png'],
  dust: ['./assets/props/dust_1.png', './assets/props/dust_2.png', './assets/props/dust_3.png'],
  confetti: ['./assets/props/confetti_1.png', './assets/props/confetti_2.png', './assets/props/confetti_3.png'],
};

const texLoader = new THREE.TextureLoader();

function loadSet(urls) {
  return urls.map((url) => {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  });
}

export class SpriteEffects {
  constructor(scene) {
    this.scene = scene;
    this.textures = {
      impact: loadSet(PROP_URLS.impact),
      trail: loadSet(PROP_URLS.trail),
      dust: loadSet(PROP_URLS.dust),
      confetti: loadSet(PROP_URLS.confetti),
    };

    this.pool = [];
    this.flashEl = document.getElementById('point-flash');
    this.flashTimer = null;

    // Pre-allocate 28 reusable sprite slots (zero runtime GC!)
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.impact[0],
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.pool.push({
        sprite,
        mat,
        active: false,
        kind: 'impact',
        age: 0,
        life: 0.25,
        baseScale: 1.0,
        vel: new THREE.Vector3(),
      });
    }
  }

  _acquire() {
    let oldest = this.pool[0];
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
      if (this.pool[i].age > oldest.age) oldest = this.pool[i];
    }
    return oldest;
  }

  _spawn(kind, x, y, z, { scale = 1.0, life = 0.28, vx = 0, vy = 0, vz = 0 } = {}) {
    const slot = this._acquire();
    slot.active = true;
    slot.kind = kind;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = scale;
    slot.vel.set(vx, vy, vz);
    slot.mat.map = this.textures[kind][0];
    slot.mat.opacity = 1;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(scale, scale, 1);
    slot.sprite.visible = true;
  }

  emitHitImpact(pos, powerTier = 'normal') {
    const scale =
      powerTier === 'smash' || powerTier === 'ulti' ? 1.62 :
      powerTier === 'power' ? 1.28 :
      powerTier === 'dink' ? 0.62 : 0.95;
    const life = powerTier === 'dink' ? 0.18 : powerTier === 'smash' || powerTier === 'ulti' ? 0.28 : 0.23;
    this._spawn('impact', pos.x, pos.y, pos.z, { scale, life });
  }

  emitBallTrail(pos, vel) {
    const speed = vel.length();
    if (speed < 11.5) return;
    this._spawn('trail', pos.x, pos.y, pos.z, {
      scale: 0.72,
      life: 0.16,
      vx: -vel.x * 0.04,
      vy: -vel.y * 0.04,
      vz: -vel.z * 0.04,
    });
  }

  emitDustPuff(x, z) {
    this._spawn('dust', x, 0.26, z, {
      scale: 0.85,
      life: 0.34,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 0.55,
      vz: (Math.random() - 0.5) * 0.4,
    });
  }

  emitWinConfetti(x, y, z, isMatchWin = false) {
    const count = isMatchWin ? 5 : 2;
    for (let i = 0; i < count; i++) {
      this._spawn('confetti', x + (Math.random() - 0.5) * 1.4, y + 1.2 + Math.random() * 0.6, z, {
        scale: isMatchWin ? 1.45 : 1.05,
        life: isMatchWin ? 0.95 : 0.65,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.1 + Math.random() * 0.8,
        vz: (Math.random() - 0.5) * 0.8,
      });
    }
  }

  triggerPointFlash(isYouWin) {
    if (!this.flashEl) return;
    this.flashEl.classList.remove('flash-win', 'flash-lose');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add(isYouWin ? 'flash-win' : 'flash-lose');
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.flashEl.classList.remove('flash-win', 'flash-lose');
    }, 320);
  }

  reset() {
    for (const slot of this.pool) {
      slot.active = false;
      slot.sprite.visible = false;
    }
  }

  update(dt) {
    for (const slot of this.pool) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.life) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const p = slot.age / slot.life;
      const frames = this.textures[slot.kind];
      const idx = Math.min(frames.length - 1, Math.floor(p * frames.length));
      if (slot.mat.map !== frames[idx]) {
        slot.mat.map = frames[idx];
      }
      slot.sprite.position.addScaledVector(slot.vel, dt);
      const grow = slot.kind === 'impact' ? (0.85 + p * 0.45) : (0.9 + p * 0.35);
      slot.sprite.scale.set(slot.baseScale * grow, slot.baseScale * grow, 1);
      slot.mat.opacity = Math.max(0, 1 - p * p);
    }
  }
}
