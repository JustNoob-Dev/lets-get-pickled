import * as THREE from 'three';
import { celMat, getCelGradientMap, addInkOutline } from './ToonStyle.js';

let cachedGeos = null;
let cachedGripTex = null;

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function getSharedPaddleGeos() {
  if (cachedGeos) return cachedGeos;

  const faceShape = createRoundedRectShape(0.255, 0.325, 0.068);
  const faceGeo = new THREE.ExtrudeGeometry(faceShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  faceGeo.center();

  const rimShape = createRoundedRectShape(0.285, 0.355, 0.078);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  rimGeo.center();

  const handleGeo = new THREE.CylinderGeometry(0.026, 0.031, 0.15, 10);
  const neckGeo = new THREE.CylinderGeometry(0.034, 0.028, 0.04, 10);
  const buttCapGeo = new THREE.CylinderGeometry(0.035, 0.038, 0.026, 10);

  cachedGeos = { faceGeo, rimGeo, handleGeo, neckGeo, buttCapGeo };
  return cachedGeos;
}

function getGripWrapTexture() {
  if (cachedGripTex) return cachedGripTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 4;
  for (let y = -64; y < 128; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y + 20);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { shared: true };
  cachedGripTex = tex;
  return tex;
}

function createPaddleFaceTexture(faceColorHex, accentHex = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#' + faceColorHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);

  // Subtle honeycomb/dimple dot grid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const x = col * 14 + (row % 2 === 0 ? 4 : 11);
      const y = row * 14 + 4;
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Optional clean center band for accented shop skins
  if (accentHex != null) {
    ctx.fillStyle = '#' + accentHex.toString(16).padStart(6, '0');
    ctx.fillRect(0, 56, 128, 16);
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(128, 56);
    ctx.moveTo(0, 72);
    ctx.lineTo(128, 72);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 2.4);
  return tex;
}

export function createPickleballPaddle({
  faceColor = 0xe63946,
  rimColor = 0x1e293b,
  gripColor = 0x1f2937,
  accentColor = null,
  emissive = 0x000000,
} = {}) {
  const geos = getSharedPaddleGeos();
  const group = new THREE.Group();

  // Short wrapped handle
  const gripMat = new THREE.MeshToonMaterial({
    color: gripColor === 0x1e293b ? 0xffffff : gripColor,
    map: getGripWrapTexture(),
    gradientMap: getCelGradientMap(),
  });
  const handle = new THREE.Mesh(geos.handleGeo, gripMat);
  handle.userData.sharedGeo = true;
  handle.position.y = 0.01;
  addInkOutline(handle, 1.12);
  group.add(handle);

  // Black butt cap at handle base
  const buttCap = new THREE.Mesh(geos.buttCapGeo, celMat(0x111827));
  buttCap.userData.sharedGeo = true;
  buttCap.position.y = -0.072;
  group.add(buttCap);

  // Throat collar connecting handle to paddle head
  const neck = new THREE.Mesh(geos.neckGeo, celMat(rimColor));
  neck.userData.sharedGeo = true;
  neck.position.y = 0.095;
  group.add(neck);

  // Thick colored edge guard rim + inverted-hull black cartoon outline
  const rim = new THREE.Mesh(geos.rimGeo, celMat(rimColor));
  rim.userData.sharedGeo = true;
  rim.position.y = 0.27;
  rim.castShadow = true;
  addInkOutline(rim, 1.055);
  group.add(rim);

  // Rounded-rectangle dimpled paddle face (slightly proud on Z so both sides render cleanly)
  const faceMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: createPaddleFaceTexture(faceColor, accentColor),
    gradientMap: getCelGradientMap(),
    emissive,
    emissiveIntensity: emissive ? 0.36 : 0,
  });
  const face = new THREE.Mesh(geos.faceGeo, faceMat);
  face.userData.sharedGeo = true;
  face.position.y = 0.27;
  face.scale.set(1, 1, 1.12);
  face.castShadow = true;
  group.add(face);

  return { group, faceMat };
}
