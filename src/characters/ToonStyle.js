import * as THREE from 'three';

let sharedGradientMap = null;
let sharedOutlineMat = null;
let sharedVertexToonMat = null;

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

// Single shared vertex-colored MeshToonMaterial for merged static hero parts (1 draw call per rigid bone!)
export function getSharedVertexToonMat() {
  if (sharedVertexToonMat) return sharedVertexToonMat;
  sharedVertexToonMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    vertexColors: true,
    gradientMap: getCelGradientMap(),
  });
  sharedVertexToonMat.userData = { shared: true };
  return sharedVertexToonMat;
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
 * Adds a crisp inverted-hull back-face outline child mesh (~3-4.5% scale)
 * for standalone textured meshes (e.g. headSphere).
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

/**
 * Merges multiple static colored geometries within a single rigid bone into:
 *   1) ONE vertex-colored cel-shaded Mesh (1 draw call)
 *   2) ONE normal-extruded inverted-hull black ink outline Mesh (1 draw call)
 * Cuts hero draw calls by ~65% while producing uniform cartoon ink outlines!
 */
export function buildMergedStaticGroup(parts, { outlineThickness = 0.017, castShadow = true, receiveShadow = false } = {}) {
  const valid = [];
  let totalVerts = 0;
  let outlineVerts = 0;

  const tmpColor = new THREE.Color();
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  for (const p of parts) {
    if (!p || !p.geo) continue;
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();

    pos.set(p.x || 0, p.y || 0, p.z || 0);
    eul.set(p.rx || 0, p.ry || 0, p.rz || 0);
    quat.setFromEuler(eul);
    scl.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);

    const count = g.attributes.position.count;
    totalVerts += count;
    const includeOutline = p.outline !== false;
    if (includeOutline) outlineVerts += count;

    tmpColor.setHex(p.color ?? 0xffffff);
    valid.push({ g, count, r: tmpColor.r, gr: tmpColor.g, b: tmpColor.b, includeOutline });
    if (p.geo.dispose && !p.keepGeo) p.geo.dispose();
  }

  if (totalVerts === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const outPositions = outlineVerts > 0 ? new Float32Array(outlineVerts * 3) : null;

  let offset = 0;
  let outOffset = 0;

  for (const item of valid) {
    const posArr = item.g.attributes.position.array;
    const normArr = item.g.attributes.normal.array;
    positions.set(posArr, offset * 3);
    normals.set(normArr, offset * 3);

    for (let i = 0; i < item.count; i++) {
      const ci = (offset + i) * 3;
      colors[ci] = item.r;
      colors[ci + 1] = item.gr;
      colors[ci + 2] = item.b;
    }

    if (item.includeOutline && outPositions) {
      for (let i = 0; i < item.count; i++) {
        const si = i * 3;
        const di = (outOffset + i) * 3;
        outPositions[di] = posArr[si] + normArr[si] * outlineThickness;
        outPositions[di + 1] = posArr[si + 1] + normArr[si + 1] * outlineThickness;
        outPositions[di + 2] = posArr[si + 2] + normArr[si + 2] * outlineThickness;
      }
      outOffset += item.count;
    }

    offset += item.count;
    item.g.dispose();
  }

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  mergedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(mergedGeo, getSharedVertexToonMat());
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  if (outPositions) {
    const outGeo = new THREE.BufferGeometry();
    outGeo.setAttribute('position', new THREE.BufferAttribute(outPositions, 3));
    const outMesh = new THREE.Mesh(outGeo, getOutlineMaterial());
    outMesh.userData.isOutline = true;
    mesh.add(outMesh);
  }

  return mesh;
}
