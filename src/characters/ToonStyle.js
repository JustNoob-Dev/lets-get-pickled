import * as THREE from 'three';

let sharedGradientMap = null;
let sharedOutlineMat = null;

// Crisp 3-step cel-shading gradient map (deep shadow -> midtone -> lit highlight)
export function getCelGradientMap() {
  if (sharedGradientMap) return sharedGradientMap;
  const data = new Uint8Array([
    108, 108, 108, 255,
    206, 206, 206, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export function celMat(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getCelGradientMap(),
    ...extra,
  });
}

// Single shared inverted-hull black ink outline material (never disposed per-hero)
export function getOutlineMaterial() {
  if (sharedOutlineMat) return sharedOutlineMat;
  sharedOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x111827,
    side: THREE.BackSide,
  });
  sharedOutlineMat.userData = { shared: true };
  return sharedOutlineMat;
}

/**
 * Adds a crisp inverted-hull back-face outline child mesh (~2.5-4.5% scale)
 * matching the bold 2-3px black ink outlines of the 2D chibi sprites.
 */
export function addInkOutline(mesh, scale = 1.045) {
  if (!mesh || !mesh.geometry) return null;
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial());
  outline.scale.setScalar(scale);
  outline.userData.isOutline = true;
  outline.userData.sharedGeo = true;
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}
