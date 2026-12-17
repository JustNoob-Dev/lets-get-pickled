import * as THREE from 'three';
import { COURT } from '../constants.js';
import { getStageById } from './stages.js';

export class SceneManager {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = null; // Transparent over cover-scaled illustrated court background!

    const initialAspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(initialAspect < 0.85 ? 56 : 44, initialAspect, 0.1, 140);
    this.camera.position.set(0, 6.2, 14.8);

    this.hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x4d6b57, 1.15);
    this.scene.add(this.hemiLight);

    // Invisible depth-only net occlusion plane at z=0 aligned to the painted net in barangay_day.jpg:
    // Eliminates duplicate net artwork while keeping far opponent & ball (z < 0) cleanly behind the net!
    const netPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT.WIDTH + 0.45, COURT.NET_HEIGHT),
      new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: true,
        side: THREE.DoubleSide,
      })
    );
    netPlane.position.set(0, COURT.NET_HEIGHT * 0.5, 0);
    netPlane.renderOrder = -1;
    this.netPlane = netPlane;
    this.scene.add(netPlane);

    this.stageBgEl = document.getElementById('stage-bg');
    this.stageAmbientEl = document.getElementById('stage-ambient');
    this.currentStage = getStageById('barangay_day');
    this.timeOfDay = 'afternoon';
    this.setStage('barangay_day');
  }

  setStage(stageId) {
    const stage = getStageById(stageId);
    this.currentStage = stage;
    this.timeOfDay = stage.timeOfDay;
    if (this.stageBgEl) {
      this.stageBgEl.src = stage.image;
      this.stageBgEl.style.filter = stage.filter || 'none';
    }
    if (this.stageAmbientEl) {
      this.stageAmbientEl.classList.toggle('ambient-clouds', stage.ambient === 'clouds');
      this.stageAmbientEl.classList.toggle('ambient-lights', stage.ambient === 'lights');
    }
  }

  getStage() { return this.currentStage; }

  setTimeOfDay(mode) {
    this.setStage(mode === 'evening' ? 'barangay_fiesta_night' : 'barangay_day');
  }

  getTimeOfDay() { return this.timeOfDay; }
  setCourt(courtId) {
    if (courtId === 'barangay_day' || courtId === 'barangay_fiesta_night') {
      this.setStage(courtId);
    } else if (courtId === 'championship') {
      this.setStage('barangay_fiesta_night');
    } else {
      this.setStage('barangay_day');
    }
  }
  setNearHoopVisible() {}
  setRoofVisible() {}
  setPedestalVisible(vis) {
    if (this.netPlane) this.netPlane.visible = !vis;
  }
  updateRallyBoard() {}
  triggerCrowdCheer() {}
  updateEnvironment() {}

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.fov = aspect < 0.85 ? 56 : 44;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
