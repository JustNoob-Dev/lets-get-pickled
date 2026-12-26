import * as THREE from 'three';

const RING_POOL_SIZE = 14;
const PARTICLE_POOL_SIZE = 54;
const FIESTA_COLORS = [0x1d4ed8, 0xe63946, 0xffd23f, 0x38bdf8, 0x7ae582];

export class VFXManager {
  constructor(scene) {
    this.scene = scene;

    // Shared geometries (allocated ONCE, reused across entire session!)
    this.ringGeo = new THREE.RingGeometry(0.09, 0.17, 20);
    this.sparkGeo = new THREE.SphereGeometry(0.048, 6, 6);
    this.confettiGeo = new THREE.BoxGeometry(0.09, 0.025, 0.09);

    // Pooled ground/contact rings
    this.rings = [];
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.rings.push({
        mesh,
        active: false,
        age: 0,
        maxAge: 0.4,
        maxScale: 3.0,
        baseOpacity: 0.75,
      });
    }

    // Pooled sparks / dust / fiesta confetti particles
    this.particles = [];
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const isConfetti = i >= PARTICLE_POOL_SIZE - 24;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(isConfetti ? this.confettiGeo : this.sparkGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.particles.push({
        mesh,
        isConfetti,
        active: false,
        age: 0,
        maxAge: 0.35,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 9.0,
        drag: 3.0,
        baseScale: 1.0,
        spin: 0,
      });
    }
  }

  _acquireRing() {
    let slot = this.rings.find((r) => !r.active);
    if (!slot) {
      // Recycle oldest active ring cleanly
      slot = this.rings.reduce((oldest, r) => (r.age > oldest.age ? r : oldest), this.rings[0]);
    }
    slot.active = true;
    slot.age = 0;
    slot.mesh.visible = true;
    return slot;
  }

  _acquireParticle(preferConfetti = false) {
    let slot = this.particles.find((p) => !p.active && p.isConfetti === preferConfetti);
    if (!slot) slot = this.particles.find((p) => !p.active);
    if (!slot) {
      slot = this.particles.reduce((oldest, p) => (p.age > oldest.age ? p : oldest), this.particles[0]);
    }
    slot.active = true;
    slot.age = 0;
    slot.mesh.visible = true;
    return slot;
  }

  // 1. Court Bounce Ripple + Subtle Dust Puff (scaled by impact intensity, red tint on OUT balls!)
  emitCourtBounce(x, z, intensity = 0.6, isOut = false) {
    const r = this._acquireRing();
    r.mesh.rotation.set(-Math.PI / 2, 0, 0);
    r.mesh.position.set(x, 0.032, z);
    r.mesh.material.color.setHex(isOut ? 0xff595e : 0xeaff00);
    r.maxAge = isOut ? 0.55 : 0.32 + intensity * 0.14;
    r.maxScale = isOut ? 3.8 : 1.6 + intensity * 1.9;
    r.baseOpacity = isOut ? 0.88 : 0.45 + intensity * 0.35;

    const dustCount = isOut ? 6 : Math.max(2, Math.round(2 + intensity * 3));
    const dustColor = isOut ? 0xff595e : 0xfef3c7;
    for (let i = 0; i < dustCount; i++) {
      const p = this._acquireParticle(false);
      const ang = (i / dustCount) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (0.7 + Math.random() * 1.1) * (0.6 + intensity * 0.7);
      p.mesh.position.set(x, 0.08, z);
      p.mesh.material.color.setHex(dustColor);
      p.vx = Math.cos(ang) * spd;
      p.vy = 0.6 + Math.random() * 0.9 * intensity;
      p.vz = Math.sin(ang) * spd;
      p.gravity = 5.5;
      p.drag = 3.2;
      p.maxAge = 0.24 + Math.random() * 0.12;
      p.baseScale = 0.65 + intensity * 0.4;
      p.spin = 0;
    }
  }

  // 2. Paddle Contact Flash & Sparks (differentiated by shot tier!)
  emitPaddleImpact(pos, shotType = 'normal', isPerfect = false) {
    let color = 0xffffff;
    let count = 5;
    let speed = 2.4;
    let ringScale = 2.0;

    if (shotType === 'dink') {
      color = 0x7dd3fc; count = 2; speed = 1.1; ringScale = 1.15;
    } else if (shotType === 'lob') {
      color = 0xc084fc; count = 5; speed = 1.9; ringScale = 1.8;
    } else if (shotType === 'smash' || shotType === 'ulti' || isPerfect) {
      color = shotType === 'ulti' ? 0xff595e : 0xffd23f;
      count = 10; speed = 3.8; ringScale = 3.0;
    } else if (shotType === 'power') {
      color = 0xff9f1c; count = 7; speed = 3.1; ringScale = 2.4;
    } else if (shotType === 'normal') {
      color = 0x7ae582; count = 5; speed = 2.2; ringScale = 1.9;
    }

    // Brief vertical contact flash ring at paddle impact point
    const r = this._acquireRing();
    r.mesh.rotation.set(0, 0, 0);
    r.mesh.position.set(pos.x, pos.y, pos.z);
    r.mesh.material.color.setHex(color);
    r.maxAge = isPerfect || shotType === 'smash' ? 0.24 : 0.18;
    r.maxScale = ringScale;
    r.baseOpacity = shotType === 'dink' ? 0.45 : 0.8;

    for (let i = 0; i < count; i++) {
      const p = this._acquireParticle(false);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const elev = shotType === 'lob' ? 1.8 + Math.random() * 1.4 : (Math.random() - 0.35) * 1.8;
      p.mesh.position.set(pos.x, pos.y, pos.z);
      p.mesh.material.color.setHex(i % 3 === 0 ? 0xffffff : color);
      p.vx = Math.cos(ang) * speed * (0.65 + Math.random() * 0.5);
      p.vy = elev;
      p.vz = Math.sin(ang) * speed * (0.65 + Math.random() * 0.5);
      p.gravity = 6.5;
      p.drag = 4.2;
      p.maxAge = 0.2 + Math.random() * 0.12;
      p.baseScale = shotType === 'dink' ? 0.55 : isPerfect || shotType === 'smash' ? 1.15 : 0.85;
      p.spin = 0;
    }
  }

  // 3. Net / Net-Cord Contact Sparks at exact (x, y, 0)
  emitNetContact(x, y, isCord = false) {
    const count = isCord ? 7 : 5;
    const color = isCord ? 0xffd23f : 0xf8fafc;
    for (let i = 0; i < count; i++) {
      const p = this._acquireParticle(false);
      p.mesh.position.set(x, y, 0);
      p.mesh.material.color.setHex(color);
      p.vx = (Math.random() - 0.5) * 2.6;
      p.vy = 0.8 + Math.random() * 1.8;
      p.vz = (Math.random() - 0.5) * 2.0;
      p.gravity = 7.5;
      p.drag = 3.5;
      p.maxAge = 0.28 + Math.random() * 0.1;
      p.baseScale = isCord ? 0.95 : 0.7;
      p.spin = 0;
    }
  }

  // 4. Subtle Lunge / Smash Landing Footwork Dust
  emitFootDust(x, z, color = 0xfef3c7) {
    const r = this._acquireRing();
    r.mesh.rotation.set(-Math.PI / 2, 0, 0);
    r.mesh.position.set(x, 0.03, z);
    r.mesh.material.color.setHex(color);
    r.maxAge = 0.3;
    r.maxScale = 2.2;
    r.baseOpacity = 0.48;

    for (let i = 0; i < 4; i++) {
      const p = this._acquireParticle(false);
      const ang = (i / 4) * Math.PI * 2 + Math.random() * 0.6;
      p.mesh.position.set(x, 0.08, z);
      p.mesh.material.color.setHex(color);
      p.vx = Math.cos(ang) * (0.9 + Math.random() * 0.6);
      p.vy = 0.4 + Math.random() * 0.6;
      p.vz = Math.sin(ang) * (0.9 + Math.random() * 0.6);
      p.gravity = 4.2;
      p.drag = 3.8;
      p.maxAge = 0.25 + Math.random() * 0.1;
      p.baseScale = 0.7;
      p.spin = 0;
    }
  }

  // 5. Tasteful Barangay Fiesta Confetti Burst (Point Win / Match Victory!)
  emitCelebration(x, y, z, isMatchWin = false) {
    const count = isMatchWin ? 24 : 10;
    for (let i = 0; i < count; i++) {
      const p = this._acquireParticle(true);
      const ang = Math.random() * Math.PI * 2;
      const spd = (isMatchWin ? 2.4 : 1.4) * (0.5 + Math.random() * 0.8);
      p.mesh.position.set(x, y + 1.4, z);
      p.mesh.material.color.setHex(FIESTA_COLORS[i % FIESTA_COLORS.length]);
      p.vx = Math.cos(ang) * spd;
      p.vy = (isMatchWin ? 3.6 : 2.3) + Math.random() * 1.6;
      p.vz = Math.sin(ang) * spd;
      p.gravity = 4.8;
      p.drag = 1.6;
      p.maxAge = isMatchWin ? 1.15 + Math.random() * 0.4 : 0.7 + Math.random() * 0.25;
      p.baseScale = isMatchWin ? 1.25 : 0.95;
      p.spin = 8 + Math.random() * 6;
    }
  }

  reset() {
    this.rings.forEach((r) => {
      r.active = false;
      r.mesh.visible = false;
    });
    this.particles.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
  }

  update(dt) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const ease = 1 - (1 - t) * (1 - t);
        const s = 0.65 + ease * r.maxScale;
        r.mesh.scale.set(s, s, 1);
        r.mesh.material.opacity = (1 - t) * r.baseOpacity;
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        const dragFactor = Math.max(0, 1 - p.drag * dt);
        p.vx *= dragFactor;
        p.vz *= dragFactor;
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.03, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        if (p.spin) {
          p.mesh.rotation.x += p.spin * dt;
          p.mesh.rotation.y += p.spin * 0.7 * dt;
        }
        const s = p.baseScale * (1 - t * 0.65);
        p.mesh.scale.setScalar(s);
        p.mesh.material.opacity = (1 - t) * 0.92;
      }
    }
  }
}
