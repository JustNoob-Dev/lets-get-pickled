import * as THREE from 'three';
import { getAuraDef, AURA_ACTIONS } from '../equipment/AuraCatalog.js';

// Phase 4.5: Pooled, Action-Only Full-Body Cosmetic Aura Manager
// - Reuses shared geometries across all characters (zero per-frame allocations)
// - Integrates with existing VFXManager particle pool for burst sparks
// - Hidden during idle & ordinary walking; activates only on configured gameplay actions or temporary Locker Room preview

const MOTE_COUNT = 6;

export class AuraManager {
  constructor(scene, vfx) {
    this.scene = scene;
    this.vfx = vfx;
    this.instances = new Map(); // actorId -> aura instance

    // Shared geometries allocated ONCE
    this.shellGeo = new THREE.CylinderGeometry(0.54, 0.62, 1.48, 16, 1, true);
    this.ringGeo = new THREE.RingGeometry(0.46, 0.72, 24);
    this.moteGeo = new THREE.OctahedronGeometry(0.068, 0);
  }

  _createRigForActor(actor) {
    const group = new THREE.Group();
    group.visible = false;

    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shell = new THREE.Mesh(this.shellGeo, shellMat);
    shell.position.y = 0.78;
    group.add(shell);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    const motes = [];
    for (let i = 0; i < MOTE_COUNT; i++) {
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.moteGeo, mMat);
      group.add(mesh);
      motes.push({
        mesh,
        mat: mMat,
        phase: (i / MOTE_COUNT) * Math.PI * 2,
        heightOffset: (i / MOTE_COUNT) * 1.35,
      });
    }

    actor.visual.root.add(group);
    return {
      actor,
      group,
      shell,
      shellMat,
      ring,
      ringMat,
      motes,
      auraId: null,
      auraDef: null,
      previewDef: null,
      timer: 0,
      duration: 0.35,
      intensity: 0.8,
    };
  }

  _applyPalette(inst, def) {
    if (!def) return;
    inst.shellMat.color.setHex(def.primary);
    inst.ringMat.color.setHex(def.secondary);
    inst.motes.forEach((m, i) => {
      m.mat.color.setHex(i % 2 === 0 ? def.primary : def.secondary);
    });
  }

  setEquippedAura(actor, auraId) {
    if (!actor || !actor.visual?.root) return;
    const def = getAuraDef(auraId);
    let inst = this.instances.get(actor.id);
    if (!def) {
      if (inst) {
        inst.auraId = null;
        inst.auraDef = null;
        if (!inst.previewDef) {
          inst.timer = 0;
          inst.group.visible = false;
        }
      }
      return;
    }
    if (!inst) {
      inst = this._createRigForActor(actor);
      this.instances.set(actor.id, inst);
    }
    inst.auraId = def.id;
    inst.auraDef = def;
    if (!inst.previewDef) {
      this._applyPalette(inst, def);
    }
  }

  // Temporary Locker Room preview (strictly decoupled from gameplay activation!)
  setPreviewAura(actor, auraId) {
    if (!actor || !actor.visual?.root) return;
    const def = getAuraDef(auraId);
    let inst = this.instances.get(actor.id);
    if (!def) {
      if (inst) {
        inst.previewDef = null;
        if (inst.auraDef) this._applyPalette(inst, inst.auraDef);
        if (inst.timer <= 0) inst.group.visible = false;
      }
      return;
    }
    if (!inst) {
      inst = this._createRigForActor(actor);
      this.instances.set(actor.id, inst);
    }
    inst.previewDef = def;
    this._applyPalette(inst, def);
    inst.group.visible = true;
  }

  clearAllPreviews() {
    this.instances.forEach((inst) => {
      inst.previewDef = null;
      if (inst.auraDef) this._applyPalette(inst, inst.auraDef);
      if (inst.timer <= 0) inst.group.visible = false;
    });
  }

  activateAura(actor, actionType) {
    if (!actor) return false;
    const inst = this.instances.get(actor.id);
    if (!inst || !inst.auraDef) return false;

    const cfg = AURA_ACTIONS[actionType];
    if (!cfg) return false;

    inst.timer = Math.max(inst.timer, cfg.duration);
    inst.duration = Math.max(inst.duration, cfg.duration);
    inst.intensity = Math.max(inst.intensity, cfg.intensity);
    this._applyPalette(inst, inst.auraDef);
    inst.group.visible = true;

    // Reuse existing VFXManager particle pool for crisp aura burst sparks (zero competing pool!)
    if (this.vfx && this.vfx._acquireParticle && cfg.sparks > 0) {
      const def = inst.auraDef;
      for (let i = 0; i < cfg.sparks; i++) {
        const p = this.vfx._acquireParticle(false);
        const ang = (i / cfg.sparks) * Math.PI * 2 + Math.random() * 0.4;
        const rad = 0.35 + Math.random() * 0.25;
        p.mesh.position.set(
          actor.pos.x + Math.cos(ang) * rad,
          actor.pos.y + 0.35 + Math.random() * 0.95,
          actor.pos.z + Math.sin(ang) * rad
        );
        p.mesh.material.color.setHex(i % 2 === 0 ? def.primary : def.secondary);
        p.vx = Math.cos(ang) * (0.9 + Math.random() * 1.1) * cfg.intensity;
        p.vy = (def.riseSpeed * 0.75 + Math.random() * 1.2) * cfg.intensity;
        p.vz = Math.sin(ang) * (0.9 + Math.random() * 1.1) * cfg.intensity;
        p.gravity = def.motion === 'orbit' ? 0.5 : 3.2;
        p.drag = 3.0;
        p.maxAge = 0.26 + Math.random() * 0.16;
        p.baseScale = 0.72 * Math.min(1.25, cfg.intensity);
        p.spin = 6;
      }
    }
    return true;
  }

  deactivateAura(actor) {
    if (!actor) return;
    const inst = this.instances.get(actor.id);
    if (!inst) return;
    inst.timer = 0;
    if (!inst.previewDef) inst.group.visible = false;
  }

  disposeAura(actor) {
    if (!actor) return;
    const inst = this.instances.get(actor.id);
    if (!inst) return;
    if (inst.group.parent) inst.group.parent.remove(inst.group);
    inst.shellMat.dispose();
    inst.ringMat.dispose();
    inst.motes.forEach((m) => m.mat.dispose());
    this.instances.delete(actor.id);
  }

  disposeAll() {
    for (const inst of this.instances.values()) {
      if (inst.group.parent) inst.group.parent.remove(inst.group);
      inst.shellMat.dispose();
      inst.ringMat.dispose();
      inst.motes.forEach((m) => m.mat.dispose());
    }
    this.instances.clear();
  }

  update(dt, elapsed) {
    for (const inst of this.instances.values()) {
      const activeDef = inst.previewDef || (inst.timer > 0 ? inst.auraDef : null);
      if (!activeDef) {
        inst.group.visible = false;
        continue;
      }

      let strength = 0.85;
      if (inst.previewDef) {
        strength = 0.85 + Math.sin(elapsed * 4.5) * 0.1;
      } else {
        inst.timer = Math.max(0, inst.timer - dt);
        const fade = inst.timer / Math.max(0.01, inst.duration);
        strength = fade * inst.intensity;
        if (inst.timer <= 0) {
          inst.intensity = 0;
          inst.duration = 0.35;
          inst.group.visible = false;
          continue;
        }
      }

      inst.group.visible = true;
      const pulse = 1 + Math.sin(elapsed * activeDef.swirlSpeed * 1.4) * 0.06;
      const shellScale = (0.94 + Math.min(0.28, strength * 0.2)) * pulse;
      inst.shell.scale.set(shellScale, 0.96 + Math.min(0.18, strength * 0.12), shellScale);
      inst.shell.rotation.y = elapsed * activeDef.swirlSpeed * 0.5;
      inst.shellMat.opacity = Math.min(0.32, strength * 0.24);

      const ringScale = 0.95 + Math.sin(elapsed * activeDef.swirlSpeed) * 0.08 + Math.min(0.25, strength * 0.18);
      inst.ring.scale.set(ringScale, ringScale, 1);
      inst.ring.rotation.z = elapsed * activeDef.swirlSpeed * 0.6;
      inst.ringMat.opacity = Math.min(0.55, strength * 0.44);

      for (let i = 0; i < inst.motes.length; i++) {
        const m = inst.motes[i];
        const ang = m.phase + elapsed * activeDef.swirlSpeed;
        const rad = activeDef.motion === 'crackle'
          ? 0.56 + Math.sin(elapsed * 22 + i) * 0.08
          : 0.58 + Math.sin(elapsed * 3.5 + m.phase) * 0.06;
        const y = ((m.heightOffset + elapsed * activeDef.riseSpeed * 0.45) % 1.42) + 0.14;
        m.mesh.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        m.mesh.rotation.x = elapsed * 5 + i;
        m.mesh.rotation.y = elapsed * 4;
        const ms = (0.75 + Math.min(0.55, strength * 0.42));
        m.mesh.scale.setScalar(ms);
        m.mat.opacity = Math.min(0.85, strength * 0.72);
      }
    }
  }
}
