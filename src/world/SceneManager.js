import * as THREE from 'three';
import { buildCourt } from './CourtBuilder.js';
import { buildEnvironment } from './EnvironmentBuilder.js';

export class SceneManager {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0xdfeffa, 38, 96);

    const initialAspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(initialAspect < 0.85 ? 58 : 46, initialAspect, 0.1, 140);
    this.camera.position.set(0, 7.2, 12.8);

    // Balanced outdoor daylight + soft rim fill for crisp character/ball separation
    this.hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x4d6b57, 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6b8, 1.32);
    this.sunLight.position.set(12, 17, 10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 52;
    this.sunLight.shadow.camera.left = -14;
    this.sunLight.shadow.camera.right = 14;
    this.sunLight.shadow.camera.top = 16;
    this.sunLight.shadow.camera.bottom = -16;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.35);
    this.rimLight.position.set(-10, 9, -14);
    this.scene.add(this.rimLight);

    this.courtLights = [];
    [-5, 5].forEach((z) => {
      const pt = new THREE.PointLight(0xfff8e7, 0.35, 22, 1.2);
      pt.position.set(0, 6.2, z);
      this.scene.add(pt);
      this.courtLights.push(pt);
    });

    this.court = buildCourt(this.scene);
    this.env = buildEnvironment(this.scene);
    this.timeOfDay = 'afternoon';
    this.currentCourtId = 'molino2';
  }

  setTimeOfDay(mode) {
    this.timeOfDay = mode;
    if (mode === 'afternoon') {
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.Fog(0xdfeffa, 38, 96);
      this.hemiLight.color.setHex(0xfff8eb);
      this.hemiLight.groundColor.setHex(0x4d6b57);
      this.hemiLight.intensity = 1.08;
      this.sunLight.color.setHex(0xffe6b8);
      this.sunLight.intensity = 1.32;
      this.rimLight.intensity = 0.35;
      this.courtLights.forEach((l) => { l.intensity = 0.35; });
      this.env.lampBulbs.forEach((b) => b.material.color.setHex(0xfff8d6));
      if (this.env.houseWindowMat) this.env.houseWindowMat.color.setHex(0x334155);
      if (this.env.cloudMat) this.env.cloudMat.color.setHex(0xffffff);
    } else {
      this.scene.background = new THREE.Color(0x1b2a4a);
      this.scene.fog = new THREE.Fog(0x1b2a4a, 32, 84);
      this.hemiLight.color.setHex(0x8ecae6);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 0.62;
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.42;
      this.rimLight.intensity = 0.28;
      this.courtLights.forEach((l) => { l.intensity = 2.75; });
      this.env.lampBulbs.forEach((b) => b.material.color.setHex(0xffffff));
      if (this.env.houseWindowMat) this.env.houseWindowMat.color.setHex(0xfde68a);
      if (this.env.cloudMat) this.env.cloudMat.color.setHex(0x475569);
    }
  }

  getTimeOfDay() { return this.timeOfDay; }

  setCourt(courtId) {
    this.currentCourtId = courtId;
    this.court.setCourt(courtId);
  }

  setStage(stageId) {
    if (stageId === 'barangay_fiesta_night') {
      this.setTimeOfDay('evening');
    } else if (stageId === 'barangay_day') {
      this.setTimeOfDay('afternoon');
    } else {
      this.setCourt(stageId);
    }
  }

  getStage() { return { id: this.currentCourtId, timeOfDay: this.timeOfDay }; }
  setNearHoopVisible(vis) { this.env.setNearHoopVisible(vis); }
  setRoofVisible(vis) { this.env.setRoofVisible(vis); }
  setPedestalVisible(vis) { this.env.setPedestalVisible(vis); }
  updateRallyBoard(count) { this.env.updateRallyBoard(count); }
  triggerCrowdCheer(duration) { this.env.triggerCrowdCheer(duration); }
  updateEnvironment(dt, elapsed) { this.env.update(dt, elapsed); }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.fov = aspect < 0.85 ? 58 : 46;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
