import * as THREE from 'three';
import { toonMat } from './CourtBuilder.js';
import { buildMergedStaticGroup } from '../characters/ToonStyle.js';

// Helper to push a part with an optional group offset/yaw into a static merge list (no ink outline on env props)
function pushPart(list, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  list.push({ geo, color, x, y, z, rx, ry, rz, sx, sy, sz, outline: false });
}

// Helper to transform a list of local parts by a parent position + Y rotation and append into target static chunk
function appendTransformedParts(target, localParts, px, py, pz, rotY = 0) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  for (const p of localParts) {
    const lx = p.x || 0;
    const ly = p.y || 0;
    const lz = p.z || 0;
    const wx = px + lx * cos + lz * sin;
    const wy = py + ly;
    const wz = pz - lx * sin + lz * cos;
    target.push({
      ...p,
      x: wx,
      y: wy,
      z: wz,
      ry: (p.ry || 0) + rotY,
      outline: false,
    });
  }
}

// Helper to merge multiple geometries into one plain BufferGeometry (used for houseWindows & clouds)
function mergePlainGeos(items) {
  const converted = [];
  let total = 0;
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(it.x || 0, it.y || 0, it.z || 0);
    eul.set(it.rx || 0, it.ry || 0, it.rz || 0);
    quat.setFromEuler(eul);
    scl.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);
    total += g.attributes.position.count;
    converted.push(g);
    if (!it.keepGeo && it.geo.dispose) it.geo.dispose();
  }

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  let off = 0;
  for (const g of converted) {
    positions.set(g.attributes.position.array, off * 3);
    normals.set(g.attributes.normal.array, off * 3);
    off += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return out;
}

function getMonoblocChairParts(color) {
  const parts = [];
  pushPart(parts, new THREE.BoxGeometry(0.46, 0.05, 0.44), color, 0, 0.44, 0);
  pushPart(parts, new THREE.BoxGeometry(0.44, 0.46, 0.05), color, 0, 0.68, -0.2, -0.1, 0, 0);
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) => {
    pushPart(parts, new THREE.BoxGeometry(0.05, 0.44, 0.05), color, lx, 0.22, lz);
  });
  return parts;
}

function createBasketballHoop(zPos, facingDir) {
  const g = new THREE.Group();
  g.position.set(0, 0, zPos);
  if (facingDir < 0) g.rotation.y = Math.PI;

  // Merge all 6 opaque hoop parts into 1 draw call (net wireframe stays 1 separate draw call)
  const parts = [];
  pushPart(parts, new THREE.CylinderGeometry(0.14, 0.16, 3.8, 10), 0x2b3a4a, 0, 1.9, -0.6);
  pushPart(parts, new THREE.BoxGeometry(0.18, 0.18, 0.9), 0x2b3a4a, 0, 3.4, -0.2);
  pushPart(parts, new THREE.BoxGeometry(1.85, 1.15, 0.08), 0xf8fafc, 0, 3.55, 0.25);
  pushPart(parts, new THREE.BoxGeometry(0.68, 0.48, 0.09), 0xe63946, 0, 3.35, 0.26);
  pushPart(parts, new THREE.BoxGeometry(0.56, 0.36, 0.1), 0xf8fafc, 0, 3.35, 0.265);
  pushPart(parts, new THREE.TorusGeometry(0.24, 0.03, 8, 20), 0xff6b00, 0, 3.16, 0.54, Math.PI / 2, 0, 0);
  const merged = buildMergedStaticGroup(parts, { castShadow: true });
  if (merged) g.add(merged);

  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.14, 0.42, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.75 })
  );
  net.position.set(0, 2.94, 0.54);
  g.add(net);
  return g;
}

function getWaterStationOpaqueParts() {
  const parts = [];
  pushPart(parts, new THREE.BoxGeometry(1.1, 0.06, 0.65), 0xf1f5f9, 0, 0.72, 0);
  [[-0.48, -0.26], [0.48, -0.26], [-0.48, 0.26], [0.48, 0.26]].forEach(([x, z]) => {
    pushPart(parts, new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), 0x475569, x, 0.36, z);
  });
  pushPart(parts, new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), 0x1d4ed8, -0.22, 1.26, 0);
  pushPart(parts, new THREE.CylinderGeometry(0.055, 0.04, 0.16, 10), 0xffd23f, 0.24, 0.83, 0.08);
  return parts;
}

function getSariSariParts() {
  const parts = [];
  pushPart(parts, new THREE.BoxGeometry(2.6, 2.5, 4.2), 0xfde68a, 0, 1.25, 0);
  pushPart(parts, new THREE.BoxGeometry(0.15, 0.9, 2.4), 0x1e293b, -1.26, 1.45, 0);
  pushPart(parts, new THREE.BoxGeometry(1.1, 0.08, 4.4), 0xe63946, -1.6, 2.25, 0, 0, 0, 0.28);
  pushPart(parts, new THREE.BoxGeometry(0.12, 0.45, 2.8), 0x0ea5e9, -1.32, 2.65, 0);
  return parts;
}

function getVendorChibiParts(shirtColor, skinColor, hairColor, ox = 0, oy = 0, oz = 0) {
  const parts = [];
  pushPart(parts, new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), shirtColor, ox, oy + 0.22, oz);
  pushPart(parts, new THREE.SphereGeometry(0.22, 10, 8), skinColor, ox, oy + 0.56, oz);
  pushPart(parts, new THREE.SphereGeometry(0.23, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), hairColor, ox, oy + 0.59, oz);
  return parts;
}

// Optimized Chibi Dog: 14 draws -> 5 draws (merged body+collar, merged head+snout+nose+eyes+ears, 2 gait-pair legs, tail)
function createChibiDog(furColor = 0xc68642, earColor = 0x7c4a21) {
  const g = new THREE.Group();

  const bodyParts = [];
  pushPart(bodyParts, new THREE.CapsuleGeometry(0.17, 0.34, 6, 10), furColor, 0, 0.28, 0, Math.PI / 2, 0, 0);
  pushPart(bodyParts, new THREE.TorusGeometry(0.14, 0.025, 6, 12), 0xe63946, 0, 0.34, 0.22);
  const bodyMesh = buildMergedStaticGroup(bodyParts, { castShadow: true });
  if (bodyMesh) g.add(bodyMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.44, 0.31);
  const headParts = [];
  pushPart(headParts, new THREE.SphereGeometry(0.18, 10, 8), furColor, 0, 0, 0);
  pushPart(headParts, new THREE.BoxGeometry(0.14, 0.1, 0.14), 0xfde68a, 0, -0.04, 0.16);
  pushPart(headParts, new THREE.SphereGeometry(0.032, 6, 6), 0x1e1b18, 0, -0.01, 0.23);
  [-0.065, 0.065].forEach((ex) => {
    pushPart(headParts, new THREE.SphereGeometry(0.028, 6, 6), 0x1e1b18, ex, 0.04, 0.15);
  });
  [-0.16, 0.16].forEach((ex) => {
    pushPart(headParts, new THREE.BoxGeometry(0.06, 0.16, 0.1), earColor, ex, 0.02, 0.01, 0, 0, ex < 0 ? 0.25 : -0.25);
  });
  const headMesh = buildMergedStaticGroup(headParts, { castShadow: true });
  if (headMesh) head.add(headMesh);
  g.add(head);

  // Pair diagonal legs (FL+BR share phase +s, FR+BL share phase -s) -> 2 draw calls instead of 4
  const makeLegPair = (coords) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.22, 0);
    const lParts = [];
    coords.forEach(([lx, lz]) => {
      pushPart(lParts, new THREE.CylinderGeometry(0.042, 0.038, 0.22, 8), furColor, lx, -0.11, lz);
    });
    const m = buildMergedStaticGroup(lParts, { castShadow: true });
    if (m) pivot.add(m);
    g.add(pivot);
    return pivot;
  };
  const legPairA = makeLegPair([[-0.09, 0.16], [0.09, -0.16]]);
  const legPairB = makeLegPair([[0.09, 0.16], [-0.09, -0.16]]);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.34, -0.26);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 5, 6), toonMat(earColor));
  tail.position.set(0, 0.08, -0.06);
  tail.rotation.x = -0.65;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legPairA, legPairB, tailPivot };
}

// Optimized Chibi Cat: 13 draws -> 5 draws (merged body+chest, merged head+ears+eyes+nose, 2 gait-pair legs, tail)
function createChibiCat(furColor = 0xf59e0b, accentColor = 0xffffff) {
  const g = new THREE.Group();

  const bodyParts = [];
  pushPart(bodyParts, new THREE.CapsuleGeometry(0.13, 0.28, 6, 10), furColor, 0, 0.22, 0, Math.PI / 2, 0, 0);
  pushPart(bodyParts, new THREE.SphereGeometry(0.11, 8, 6), accentColor, 0, 0.22, 0.16);
  const bodyMesh = buildMergedStaticGroup(bodyParts, { castShadow: true });
  if (bodyMesh) g.add(bodyMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.24);
  const headParts = [];
  pushPart(headParts, new THREE.SphereGeometry(0.16, 10, 8), furColor, 0, 0, 0);
  [-0.1, 0.1].forEach((ex) => {
    pushPart(headParts, new THREE.ConeGeometry(0.055, 0.12, 4), furColor, ex, 0.15, 0.01, 0, 0, ex < 0 ? 0.22 : -0.22);
  });
  [-0.06, 0.06].forEach((ex) => {
    pushPart(headParts, new THREE.SphereGeometry(0.026, 6, 6), 0x1e1b18, ex, 0.02, 0.14);
  });
  pushPart(headParts, new THREE.SphereGeometry(0.02, 6, 6), 0xfb7185, 0, -0.02, 0.16);
  const headMesh = buildMergedStaticGroup(headParts, { castShadow: true });
  if (headMesh) head.add(headMesh);
  g.add(head);

  const makeLegPair = (coords) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.18, 0);
    const lParts = [];
    coords.forEach(([lx, lz]) => {
      pushPart(lParts, new THREE.CylinderGeometry(0.032, 0.03, 0.18, 8), accentColor, lx, -0.09, lz);
    });
    const m = buildMergedStaticGroup(lParts, { castShadow: true });
    if (m) pivot.add(m);
    g.add(pivot);
    return pivot;
  };
  const legPairA = makeLegPair([[-0.075, 0.13], [0.075, -0.13]]);
  const legPairB = makeLegPair([[0.075, 0.13], [-0.075, -0.13]]);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.26, -0.22);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.24, 5, 6), toonMat(furColor));
  tail.position.set(0, 0.14, -0.03);
  tail.rotation.x = -0.2;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legPairA, legPairB, tailPivot };
}

// Sorbetes Cart merged into 1 single draw call (preserves passing patrol animation)
function createSorbetesCart() {
  const parts = [];
  pushPart(parts, new THREE.BoxGeometry(0.85, 0.65, 1.15), 0x2563eb, 0, 0.62, 0);
  pushPart(parts, new THREE.BoxGeometry(0.88, 0.16, 1.18), 0xffd23f, 0, 0.64, 0);
  pushPart(parts, new THREE.BoxGeometry(0.9, 0.08, 1.2), 0xe63946, 0, 0.98, 0);
  [-0.48, 0.48].forEach((wx) => {
    pushPart(parts, new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), 0x1e293b, wx, 0.28, 0, 0, 0, Math.PI / 2);
  });
  pushPart(parts, new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), 0xf8fafc, 0, 1.65, 0);
  pushPart(parts, new THREE.ConeGeometry(0.95, 0.42, 8), 0xe63946, 0, 2.38, 0);
  parts.push(...getVendorChibiParts(0xfacc15, 0xc98a5b, 0x1e1b18, 0, 0.18, -0.82));
  return buildMergedStaticGroup(parts, { castShadow: true });
}

// Taho Vendor merged into 1 single draw call (preserves passing patrol animation)
function createTahoVendor() {
  const parts = [];
  parts.push(...getVendorChibiParts(0x38bdf8, 0xc98a5b, 0x1e1b18, 0, 0.2, 0));
  pushPart(parts, new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), 0xd97706, 0, 0.66, 0, 0, 0, Math.PI / 2);
  [-0.64, 0.64].forEach((bx) => {
    pushPart(parts, new THREE.CylinderGeometry(0.18, 0.15, 0.4, 10), 0xcbd5e1, bx, 0.36, 0);
  });
  return buildMergedStaticGroup(parts, { castShadow: true });
}

export function buildEnvironment(scene) {
  // Outer grass surroundings
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), toonMat(0x5a8f58));
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.08;
  scene.add(outerGround);

  // Spatial static merge buckets (preserves frustum culling on portrait mobile!)
  const leftParts = [];
  const rightParts = [];
  const farParts = [];
  const overheadParts = [];

  // Barangay Covered Court Pillars & Steel Truss Roof
  const pillarZs = [-10.5, -5.25, 0, 5.25, 10.5];
  pillarZs.forEach((pz) => {
    [-7.8, 7.8].forEach((px) => {
      const bucket = px < 0 ? leftParts : rightParts;
      pushPart(bucket, new THREE.BoxGeometry(0.55, 1.5, 0.55), 0x2d6296, px, 0.75, pz);
      pushPart(bucket, new THREE.BoxGeometry(0.56, 0.28, 0.56), 0x1e4a75, px, 1.62, pz);
      pushPart(bucket, new THREE.BoxGeometry(0.46, 6.0, 0.46), 0xdcb957, px, 4.75, pz);
    });

    pushPart(overheadParts, new THREE.BoxGeometry(16.2, 0.26, 0.22), 0x45636e, 0, 7.65, pz);
    pushPart(overheadParts, new THREE.BoxGeometry(8.4, 0.2, 0.2), 0x45636e, -4.0, 8.45, pz, 0, 0, 0.2);
    pushPart(overheadParts, new THREE.BoxGeometry(8.4, 0.2, 0.2), 0x45636e, 4.0, 8.45, pz, 0, 0, -0.2);
  });

  pushPart(leftParts, new THREE.BoxGeometry(0.28, 0.28, 22), 0x45636e, -7.8, 7.65, 0);
  pushPart(rightParts, new THREE.BoxGeometry(0.28, 0.28, 22), 0x45636e, 7.8, 7.65, 0);

  // Transparent roof panels (2 meshes in toggleable roofGroup)
  const roofGroup = new THREE.Group();
  const roofMat = toonMat(0x475569, { transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const roofLeft = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 23), roofMat);
  roofLeft.position.set(-4.2, 8.62, 0);
  roofLeft.rotation.x = Math.PI / 2;
  roofLeft.rotation.y = -0.2;
  roofGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 23), roofMat);
  roofRight.position.set(4.2, 8.62, 0);
  roofRight.rotation.x = Math.PI / 2;
  roofRight.rotation.y = 0.2;
  roofGroup.add(roofRight);
  scene.add(roofGroup);

  // Hanging Floodlights (fixtures merged into overheadParts; 4 bulbs preserved for Day/Night switching)
  const lampBulbs = [];
  const bulbGeo = new THREE.BoxGeometry(0.68, 0.06, 0.34);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  [-5, 5].forEach((z) => {
    [-3.2, 3.2].forEach((x) => {
      pushPart(overheadParts, new THREE.BoxGeometry(0.8, 0.14, 0.45), 0x1e293b, x, 7.45, z);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, 7.36, z);
      scene.add(bulb);
      lampBulbs.push(bulb);
    });
  });

  // Fiesta Banderitas — 57 flags instanced into 1 SINGLE draw call (blue, red, yellow, white)!
  const fiestaColors = [0x2563eb, 0xe0483e, 0xf2c94c, 0xf5f0e6];
  const flagGeo = new THREE.ConeGeometry(0.18, 0.36, 3);
  const flagMat = toonMat(0xffffff);
  const flagMeta = [];
  [-7.8, -2.6, 2.6].forEach((sz, rowIdx) => {
    for (let i = 0; i < 19; i++) {
      const t = i / 18;
      flagMeta.push({
        x: -7.2 + t * 14.4,
        y: 7.48 - Math.sin(t * Math.PI) * 0.36,
        z: sz,
        phase: i * 0.45 + rowIdx,
        color: fiestaColors[(i + rowIdx * 2) % fiestaColors.length],
      });
    }
  });
  const flagsInst = new THREE.InstancedMesh(flagGeo, flagMat, flagMeta.length);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  flagMeta.forEach((f, idx) => {
    dummy.position.set(f.x, f.y, f.z);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flagsInst.setMatrixAt(idx, dummy.matrix);
    flagsInst.setColorAt(idx, tmpCol.setHex(f.color));
  });
  flagsInst.instanceMatrix.needsUpdate = true;
  if (flagsInst.instanceColor) flagsInst.instanceColor.needsUpdate = true;
  scene.add(flagsInst);

  // Far Perimeter Wall + Basketball Hoops
  pushPart(farParts, new THREE.BoxGeometry(15.6, 1.35, 0.35), 0xe2e8f0, 0, 0.675, -11.8);

  const farHoop = createBasketballHoop(-10.5, 1);
  const nearHoop = createBasketballHoop(10.5, -1);
  nearHoop.visible = false;
  scene.add(farHoop, nearHoop);

  // Monobloc Chairs + Water Station (merged into rightParts; transparent blue water jug kept separate)
  const chairYaws = [-1.52, -1.61, -1.55, -1.63, -1.51];
  [0x1d4ed8, 0xdc2626, 0xfacc15, 0x1d4ed8, 0xdc2626].forEach((col, i) => {
    appendTransformedParts(rightParts, getMonoblocChairParts(col), 6.55, 0, -4.2 + i * 1.15, chairYaws[i]);
  });

  appendTransformedParts(rightParts, getWaterStationOpaqueParts(), 6.55, 0, 2.6, -Math.PI / 2);
  const waterJug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.48, 12),
    toonMat(0x38bdf8, { transparent: true, opacity: 0.85 })
  );
  waterJug.position.set(6.55, 0.99, 2.6 - 0.22);
  waterJug.castShadow = true;
  scene.add(waterJug);

  // Wooden Bench + Bulletin Corkboard on right sideline (matching reference images, zero extra draw calls!)
  pushPart(rightParts, new THREE.BoxGeometry(0.55, 0.08, 3.2), 0xb87d43, 6.55, 0.48, 0.5);
  pushPart(rightParts, new THREE.BoxGeometry(0.08, 0.48, 0.08), 0x7c5028, 6.38, 0.24, -0.85);
  pushPart(rightParts, new THREE.BoxGeometry(0.08, 0.48, 0.08), 0x7c5028, 6.72, 0.24, -0.85);
  pushPart(rightParts, new THREE.BoxGeometry(0.08, 0.48, 0.08), 0x7c5028, 6.38, 0.24, 1.85);
  pushPart(rightParts, new THREE.BoxGeometry(0.08, 0.48, 0.08), 0x7c5028, 6.72, 0.24, 1.85);
  // Corkboard frame + pinned paper flyers on right fence
  pushPart(rightParts, new THREE.BoxGeometry(0.08, 1.25, 2.0), 0x7b5233, 8.48, 2.05, -2.5);
  pushPart(rightParts, new THREE.BoxGeometry(0.09, 1.05, 1.8), 0xc99c62, 8.46, 2.05, -2.5);
  pushPart(rightParts, new THREE.BoxGeometry(0.10, 0.34, 0.28), 0xf8fafc, 8.44, 2.22, -2.95);
  pushPart(rightParts, new THREE.BoxGeometry(0.10, 0.32, 0.26), 0xfef08a, 8.44, 2.15, -2.42);
  pushPart(rightParts, new THREE.BoxGeometry(0.10, 0.34, 0.28), 0xfecaca, 8.44, 1.82, -2.02);

  // Wooden Bleachers (merged into leftParts)
  for (let tier = 0; tier < 3; tier++) {
    pushPart(leftParts, new THREE.BoxGeometry(0.65, 0.14, 9.2), 0xb07d4b, -6.1 - tier * 0.68, 0.45 + tier * 0.42, 0);
  }

  // Spectators — 9 chibis (27 meshes) instanced into 3 draw calls!
  const specPalette = [
    [0xff595e, 0xd99b6c, 0x1e1b18], [0xffd23f, 0xe8b48a, 0x2b1d14],
    [0x38bdf8, 0xc98a5b, 0x1e1b18], [0x7ae582, 0xe5ae83, 0x3d2314],
    [0xf72585, 0xd99b6c, 0x1e1b18], [0xff924c, 0xe8b48a, 0x2f2f2f],
    [0x8338ec, 0xd99b6c, 0x1e1b18],
  ];
  const specMeta = [];
  for (let i = 0; i < 9; i++) {
    const [shirt, skin, hair] = specPalette[i % specPalette.length];
    const tier = i % 3;
    specMeta.push({
      x: -6.1 - tier * 0.68,
      baseY: 0.52 + tier * 0.42,
      z: -3.8 + i * 0.95,
      phase: i * 0.9,
      shirt,
      skin,
      hair,
    });
  }
  const specMat = toonMat(0xffffff);
  const specBodyInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), specMat, specMeta.length);
  const specHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 10), specMat, specMeta.length);
  const specHairInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), specMat, specMeta.length);
  specMeta.forEach((s, i) => {
    specBodyInst.setColorAt(i, tmpCol.setHex(s.shirt));
    specHeadInst.setColorAt(i, tmpCol.setHex(s.skin));
    specHairInst.setColorAt(i, tmpCol.setHex(s.hair));
  });
  [specBodyInst, specHeadInst, specHairInst].forEach((inst) => {
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    scene.add(inst);
  });

  const updateSpectatorInstances = (elapsed, cheerBoost) => {
    for (let i = 0; i < specMeta.length; i++) {
      const s = specMeta[i];
      const y = s.baseY + Math.abs(Math.sin(elapsed * (cheerBoost ? 14 : 2.5) + s.phase)) * (cheerBoost ? 0.24 : 0.04);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);

      dummy.position.set(s.x, y + 0.22, s.z);
      dummy.updateMatrix();
      specBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, y + 0.56, s.z);
      dummy.updateMatrix();
      specHeadInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, y + 0.59, s.z);
      dummy.updateMatrix();
      specHairInst.setMatrixAt(i, dummy.matrix);
    }
    specBodyInst.instanceMatrix.needsUpdate = true;
    specHeadInst.instanceMatrix.needsUpdate = true;
    specHairInst.instanceMatrix.needsUpdate = true;
  };
  updateSpectatorInstances(0, 0);

  // Glowing 3D Lobby Hero Pedestal (hidden in-match via setPedestalVisible)
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, 0, 4.6);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.24, 24), toonMat(0x1e293b));
  pedBase.position.y = 0.12;
  pedBase.receiveShadow = true;
  pedestalGroup.add(pedBase);

  const pedGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd23f })
  );
  pedGoldRing.rotation.x = Math.PI / 2;
  pedGoldRing.position.y = 0.24;
  pedestalGroup.add(pedGoldRing);

  const pedInnerGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
  );
  pedInnerGlow.rotation.x = -Math.PI / 2;
  pedInnerGlow.position.y = 0.245;
  pedestalGroup.add(pedInnerGlow);

  const pedBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), toonMat(0xeaff00));
  pedBall.position.set(1.05, 0.22, 0.35);
  pedBall.castShadow = true;
  pedestalGroup.add(pedBall);
  scene.add(pedestalGroup);

  // Sari-Sari Store (merged into rightParts) + LED Rally Board
  appendTransformedParts(rightParts, getSariSariParts(), 11.6, 0, -4.5, 0);

  const rallyCanvas = document.createElement('canvas');
  rallyCanvas.width = 256;
  rallyCanvas.height = 96;
  const rallyCtx = rallyCanvas.getContext('2d');
  const rallyTex = new THREE.CanvasTexture(rallyCanvas);
  rallyTex.colorSpace = THREE.SRGBColorSpace;
  function updateRallyBoard(count) {
    rallyCtx.fillStyle = '#0f172a';
    rallyCtx.fillRect(0, 0, 256, 96);
    rallyCtx.strokeStyle = '#38bdf8';
    rallyCtx.lineWidth = 6;
    rallyCtx.strokeRect(4, 4, 248, 88);
    rallyCtx.fillStyle = '#ffd23f';
    rallyCtx.font = '900 22px Fredoka, sans-serif';
    rallyCtx.textAlign = 'center';
    rallyCtx.fillText('RALLY COUNTER', 128, 30);
    rallyCtx.fillStyle = '#7ae582';
    rallyCtx.font = '900 44px Fredoka, sans-serif';
    rallyCtx.fillText(String(count).padStart(2, '0'), 128, 76);
    rallyTex.needsUpdate = true;
  }
  updateRallyBoard(0);
  const rallyBoard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 0.12), new THREE.MeshBasicMaterial({ map: rallyTex }));
  rallyBoard.position.set(-5.6, 3.6, -10.3);
  scene.add(rallyBoard);

  // Passing Sorbetes Cart & Taho Vendor (1 draw call each!)
  const sorbetesCart = createSorbetesCart();
  sorbetesCart.position.set(9.6, 0, 8);
  scene.add(sorbetesCart);

  const tahoVendor = createTahoVendor();
  tahoVendor.position.set(-10, 0, -13.2);
  tahoVendor.rotation.y = Math.PI / 2;
  scene.add(tahoVendor);

  // Roaming Barangay Aspin Dogs & Puspin Cats (5 draw calls each!)
  const pets = [];
  const addPet = (petObj, kind, waypoints, speed) => {
    petObj.group.position.set(waypoints[0].x, 0, waypoints[0].z);
    scene.add(petObj.group);
    pets.push({ ...petObj, kind, waypoints, wpIndex: 1, speed, pauseTimer: Math.random() * 1.5, walkPhase: Math.random() * 6 });
  };
  addPet(createChibiDog(0xc68642, 0x6b3e19), 'dog', [{ x: 5.3, z: -5.5 }, { x: 5.3, z: 4.5 }, { x: 8.6, z: 3.0 }, { x: 8.6, z: -5.0 }], 1.15);
  addPet(createChibiDog(0xf8fafc, 0x8d5b4c), 'dog', [{ x: -5.2, z: -9.2 }, { x: 5.2, z: -9.2 }, { x: 3.5, z: -8.3 }, { x: -3.5, z: -8.3 }], 0.95);
  addPet(createChibiCat(0xf59e0b, 0xfffbeb), 'cat', [{ x: -4.9, z: 5.2 }, { x: -4.9, z: -5.2 }, { x: -4.4, z: -2.0 }, { x: -4.4, z: 3.5 }], 0.85);
  addPet(createChibiCat(0x1f2937, 0xf8fafc), 'cat', [{ x: 8.4, z: -1.5 }, { x: 8.8, z: -6.8 }, { x: 6.2, z: -7.5 }, { x: 5.6, z: -1.5 }], 0.78);

  // Tropical Trees (merged into spatial chunks)
  [[-12, -13], [-13, -4], [-12.5, 6], [-11, 13], [12, -12], [12.5, 4], [11.5, 12], [0, -16.5]].forEach(([tx, tz]) => {
    const bucket = tx === 0 ? farParts : tx < 0 ? leftParts : rightParts;
    pushPart(bucket, new THREE.CylinderGeometry(0.24, 0.36, 3.6, 8), 0x8d5b4c, tx, 1.8, tz);
    pushPart(bucket, new THREE.DodecahedronGeometry(1.75, 0), 0x2d936c, tx, 4.1, tz);
    pushPart(bucket, new THREE.DodecahedronGeometry(1.2, 0), 0x40b883, tx + 0.8, 3.5, tz + 0.4);
  });

  // Stylized Coconut Palms (merged into spatial chunks)
  [[-10.2, -16.5], [10.4, -15.8], [-15.5, -10.5], [15.8, -9.2]].forEach(([px, pz], idx) => {
    const bucket = px < 0 ? leftParts : rightParts;
    pushPart(bucket, new THREE.CylinderGeometry(0.14, 0.24, 5.6, 7), 0x8d5b4c, px, 2.8, pz, 0, 0, idx % 2 === 0 ? 0.08 : -0.08);
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      pushPart(
        bucket,
        new THREE.BoxGeometry(0.42, 0.08, 2.2),
        f % 2 === 0 ? 0x2d936c : 0x40b883,
        px + Math.sin(ang) * 0.95,
        5.45,
        pz + Math.cos(ang) * 0.95,
        0.28,
        ang,
        0
      );
    }
  });

  // Potted Ornamental Shrubs (merged into spatial chunks)
  [[-6.8, -11.1], [6.8, -11.1], [-6.9, 9.8], [6.9, 9.8]].forEach(([sx, sz]) => {
    const bucket = sx < 0 ? leftParts : rightParts;
    pushPart(bucket, new THREE.CylinderGeometry(0.32, 0.24, 0.42, 8), 0xc26d3a, sx, 0.21, sz);
    pushPart(bucket, new THREE.DodecahedronGeometry(0.45, 0), 0x2d936c, sx, 0.65, sz);
    [[-0.18, 0.78, 0.26], [0.2, 0.72, 0.22], [0, 0.92, 0.14]].forEach(([fx, fy, fz]) => {
      pushPart(bucket, new THREE.SphereGeometry(0.08, 6, 6), 0xf43f5e, sx + fx, fy, sz + fz);
    });
  });

  // Barangay Perimeter Side Fencing (rails merged into left/right chunks; 2 transparent wireframe meshes kept)
  const fenceMeshMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
  });
  [-8.6, 8.6].forEach((fx) => {
    pushPart(fx < 0 ? leftParts : rightParts, new THREE.BoxGeometry(0.08, 0.08, 20), 0x64748b, fx, 1.55, 0);
    const meshPlane = new THREE.Mesh(new THREE.PlaneGeometry(20, 1.5, 24, 4), fenceMeshMat);
    meshPlane.rotation.y = Math.PI / 2;
    meshPlane.position.set(fx, 0.78, 0);
    scene.add(meshPlane);
  });

  // Stylized Filipino Neighborhood Houses (bodies/roofs merged spatially; windows merged into 1 mesh with houseWindowMat!)
  const houseWindowMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const houseSpecs = [
    { x: -16, z: -22, w: 5.5, h: 3.4, d: 4.5, wall: 0xefd8b0, roof: 0xb5533e, bucket: leftParts },
    { x: -7.5, z: -24, w: 6.2, h: 4.2, d: 4.8, wall: 0xe6dac5, roof: 0x7f6c5a, bucket: farParts },
    { x: 6.5, z: -24, w: 6.4, h: 4.2, d: 5.0, wall: 0xf4e3a8, roof: 0xb5533e, bucket: farParts }, // Barangay Hall
    { x: 16, z: -21, w: 5.4, h: 3.8, d: 4.4, wall: 0xf2d7c4, roof: 0xc25b3a, bucket: rightParts },
    { x: -20, z: -8, w: 4.6, h: 3.2, d: 6.0, wall: 0xefe1b8, roof: 0x9e4b39, bucket: leftParts },
    { x: 20, z: -12, w: 4.8, h: 3.5, d: 5.6, wall: 0xe3e8de, roof: 0xa6633c, bucket: rightParts },
  ];
  const windowItems = [];
  houseSpecs.forEach((h) => {
    pushPart(h.bucket, new THREE.BoxGeometry(h.w, h.h, h.d), h.wall, h.x, h.h / 2, h.z);
    pushPart(h.bucket, new THREE.ConeGeometry(Math.max(h.w, h.d) * 0.75, 1.6, 4), h.roof, h.x, h.h + 0.8, h.z, 0, Math.PI / 4, 0);
    windowItems.push({ geo: new THREE.PlaneGeometry(h.w * 0.52, 0.75), x: h.x, y: h.h * 0.58, z: h.z + h.d / 2 + 0.04 });
  });
  const mergedWindows = new THREE.Mesh(mergePlainGeos(windowItems), houseWindowMat);
  scene.add(mergedWindows);

  // Build and mount the 4 spatially-cullable static chunks (4 draw calls total for ~140+ static props!)
  const leftChunk = buildMergedStaticGroup(leftParts, { castShadow: true, receiveShadow: true });
  const rightChunk = buildMergedStaticGroup(rightParts, { castShadow: true, receiveShadow: true });
  const farChunk = buildMergedStaticGroup(farParts, { castShadow: true, receiveShadow: true });
  const overheadChunk = buildMergedStaticGroup(overheadParts, { castShadow: false, receiveShadow: false });
  [leftChunk, rightChunk, farChunk, overheadChunk].forEach((c) => {
    if (c) scene.add(c);
  });

  // Fluffy Drifting Stylized Sky Clouds (3 puffs merged into 1 geometry per cloud = 4 draw calls instead of 12)
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  const cloudPuffGeo = new THREE.SphereGeometry(1.4, 8, 6);
  const singleCloudGeo = mergePlainGeos([
    { geo: cloudPuffGeo, keepGeo: true, x: -1.1, y: 0, z: 0, sx: 0.75 * 1.2, sy: 0.75 * 0.7, sz: 0.75 * 0.8 },
    { geo: cloudPuffGeo, keepGeo: true, x: 0, y: 0.35, z: 0, sx: 1.2, sy: 0.7, sz: 0.8 },
    { geo: cloudPuffGeo, keepGeo: true, x: 1.15, y: -0.05, z: 0, sx: 0.78 * 1.2, sy: 0.78 * 0.7, sz: 0.78 * 0.8 },
  ]);
  cloudPuffGeo.dispose();

  const clouds = [];
  [
    { x: -18, y: 15, z: -28, s: 1.3 },
    { x: -3, y: 17, z: -34, s: 1.6 },
    { x: 14, y: 14.5, z: -30, s: 1.25 },
    { x: 26, y: 16.5, z: -36, s: 1.5 },
  ].forEach((c, idx) => {
    const mesh = new THREE.Mesh(singleCloudGeo, cloudMat);
    mesh.scale.setScalar(c.s);
    mesh.position.set(c.x, c.y, c.z);
    scene.add(mesh);
    clouds.push({ mesh, baseX: c.x, speed: 0.25 + idx * 0.06 });
  });

  let cheerTimer = 0;

  return {
    lampBulbs,
    houseWindowMat,
    cloudMat,
    setNearHoopVisible(vis) {
      nearHoop.visible = vis;
      farHoop.visible = !vis;
    },
    setRoofVisible(vis) { roofGroup.visible = vis; },
    setPedestalVisible(vis) { pedestalGroup.visible = vis; },
    updateRallyBoard,
    triggerCrowdCheer(duration = 1.2) { cheerTimer = duration; },
    update(dt, elapsed) {
      // Sway all 57 instanced banderitas flags (1 draw call)
      for (let i = 0; i < flagMeta.length; i++) {
        const f = flagMeta[i];
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(Math.PI, 0, Math.sin(elapsed * 2.6 + f.phase) * 0.14);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flagsInst.setMatrixAt(i, dummy.matrix);
      }
      flagsInst.instanceMatrix.needsUpdate = true;

      if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
      updateSpectatorInstances(elapsed, cheerTimer > 0 ? 1 : 0);

      for (let i = 0; i < pets.length; i++) {
        const p = pets[i];
        p.tailPivot.rotation.z = Math.sin(elapsed * (p.kind === 'dog' ? 11 : 4.2) + i) * (p.kind === 'dog' ? 0.48 : 0.28);
        if (p.pauseTimer > 0) {
          p.pauseTimer -= dt;
          p.legPairA.rotation.x *= 0.85;
          p.legPairB.rotation.x *= 0.85;
          p.head.rotation.y = Math.sin(elapsed * 2.2 + i) * 0.35;
          continue;
        }
        const target = p.waypoints[p.wpIndex];
        const dx = target.x - p.group.position.x;
        const dz = target.z - p.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.2) {
          p.wpIndex = (p.wpIndex + 1) % p.waypoints.length;
          p.pauseTimer = 1.2 + Math.random() * 2.2;
        } else {
          const step = Math.min(dist, p.speed * dt);
          p.group.position.x += (dx / dist) * step;
          p.group.position.z += (dz / dist) * step;
          let diff = Math.atan2(dx, dz) - p.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.group.rotation.y += diff * Math.min(1, dt * 6);
          p.walkPhase += dt * (p.kind === 'dog' ? 11 : 9);
          const s = Math.sin(p.walkPhase) * 0.55;
          p.legPairA.rotation.x = s;
          p.legPairB.rotation.x = -s;
          p.head.rotation.y *= 0.88;
        }
      }

      sorbetesCart.position.z = Math.sin(elapsed * 0.16) * 8.5;
      sorbetesCart.rotation.y = Math.cos(elapsed * 0.16) >= 0 ? 0 : Math.PI;
      sorbetesCart.position.y = Math.abs(Math.sin(elapsed * 6)) * 0.03;

      tahoVendor.position.x = Math.sin(elapsed * 0.13 + 1.5) * 9.5;
      tahoVendor.rotation.y = Math.cos(elapsed * 0.13 + 1.5) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      tahoVendor.position.y = Math.abs(Math.sin(elapsed * 5.5)) * 0.04;

      // Gentle cloud drift across horizon
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        cl.mesh.position.x = ((cl.baseX + elapsed * cl.speed + 35) % 70) - 35;
      }
    },
  };
}
