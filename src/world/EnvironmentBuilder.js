import * as THREE from 'three';
import { toonMat } from './CourtBuilder.js';

function createMonoblocChair(color) {
  const g = new THREE.Group();
  const mat = toonMat(color);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), mat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.05), mat);
  back.position.set(0, 0.68, -0.2);
  back.rotation.x = -0.1;
  back.castShadow = true;
  g.add(back);

  const legGeo = new THREE.BoxGeometry(0.05, 0.44, 0.05);
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(lx, 0.22, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  return g;
}

function createBasketballHoop(zPos, facingDir) {
  const g = new THREE.Group();
  g.position.set(0, 0, zPos);
  if (facingDir < 0) g.rotation.y = Math.PI;

  const poleMat = toonMat(0x2b3a4a);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.8, 10), poleMat);
  pole.position.set(0, 1.9, -0.6);
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.9), poleMat);
  arm.position.set(0, 3.4, -0.2);
  g.add(arm);

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 0.08), toonMat(0xf8fafc));
  board.position.set(0, 3.55, 0.25);
  board.castShadow = true;
  g.add(board);

  const redFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.09), toonMat(0xe63946));
  redFrame.position.set(0, 3.35, 0.26);
  g.add(redFrame);

  const innerWhite = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.1), toonMat(0xf8fafc));
  innerWhite.position.set(0, 3.35, 0.265);
  g.add(innerWhite);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 20), toonMat(0xff6b00));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.16, 0.54);
  g.add(rim);

  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.14, 0.42, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.75 })
  );
  net.position.set(0, 2.94, 0.54);
  g.add(net);
  return g;
}

function createWaterStation() {
  const g = new THREE.Group();
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.65), toonMat(0xf1f5f9));
  tableTop.position.y = 0.72;
  tableTop.castShadow = true;
  g.add(tableTop);

  const legMat = toonMat(0x475569);
  [[-0.48, -0.26], [0.48, -0.26], [-0.48, 0.26], [0.48, 0.26]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), legMat);
    leg.position.set(x, 0.36, z);
    g.add(leg);
  });

  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.48, 12),
    toonMat(0x38bdf8, { transparent: true, opacity: 0.85 })
  );
  jug.position.set(-0.22, 0.99, 0);
  jug.castShadow = true;
  g.add(jug);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), toonMat(0x1d4ed8));
  cap.position.set(-0.22, 1.26, 0);
  g.add(cap);

  const cups = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.16, 10), toonMat(0xffd23f));
  cups.position.set(0.24, 0.83, 0.08);
  g.add(cups);
  return g;
}

function createSpectatorChibi(shirtColor, skinColor, hairColor) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), toonMat(shirtColor));
  body.position.y = 0.22;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), toonMat(skinColor));
  head.position.y = 0.56;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    toonMat(hairColor)
  );
  hair.position.y = 0.59;
  g.add(hair);
  return g;
}

function createSariSariAwning() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 4.2), toonMat(0xfde68a));
  wall.position.y = 1.25;
  wall.castShadow = true;
  g.add(wall);

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 2.4), toonMat(0x1e293b));
  win.position.set(-1.26, 1.45, 0);
  g.add(win);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 4.4), toonMat(0xe63946));
  awning.position.set(-1.6, 2.25, 0);
  awning.rotation.z = 0.28;
  awning.castShadow = true;
  g.add(awning);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 2.8), toonMat(0x0ea5e9));
  sign.position.set(-1.32, 2.65, 0);
  g.add(sign);
  return g;
}

function createChibiDog(furColor = 0xc68642, earColor = 0x7c4a21) {
  const g = new THREE.Group();
  const furMat = toonMat(furColor);
  const earMat = toonMat(earColor);
  const darkMat = toonMat(0x1e1b18);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.28;
  body.castShadow = true;
  g.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12), toonMat(0xe63946));
  collar.position.set(0, 0.34, 0.22);
  g.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.44, 0.31);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), furMat);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), toonMat(0xfde68a));
  snout.position.set(0, -0.04, 0.16);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
  nose.position.set(0, -0.01, 0.23);
  head.add(nose);

  [-0.065, 0.065].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
    eye.position.set(ex, 0.04, 0.15);
    head.add(eye);
  });

  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.1), earMat);
    ear.position.set(ex, 0.02, 0.01);
    ear.rotation.z = ex < 0 ? 0.25 : -0.25;
    head.add(ear);
  });
  g.add(head);

  const legs = [];
  const legGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.22, 8);
  [[-0.09, 0.16], [0.09, 0.16], [-0.09, -0.16], [0.09, -0.16]].forEach(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.22, lz);
    const legMesh = new THREE.Mesh(legGeo, furMat);
    legMesh.position.y = -0.11;
    legMesh.castShadow = true;
    legPivot.add(legMesh);
    g.add(legPivot);
    legs.push(legPivot);
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.34, -0.26);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 5, 6), earMat);
  tail.position.set(0, 0.08, -0.06);
  tail.rotation.x = -0.65;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legs, tailPivot };
}

function createChibiCat(furColor = 0xf59e0b, accentColor = 0xffffff) {
  const g = new THREE.Group();
  const furMat = toonMat(furColor);
  const accentMat = toonMat(accentColor);
  const darkMat = toonMat(0x1e1b18);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.22;
  body.castShadow = true;
  g.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
  chest.position.set(0, 0.22, 0.16);
  g.add(chest);

  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.24);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
  skull.castShadow = true;
  head.add(skull);

  [-0.1, 0.1].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 4), furMat);
    ear.position.set(ex, 0.15, 0.01);
    ear.rotation.z = ex < 0 ? 0.22 : -0.22;
    head.add(ear);
  });

  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), darkMat);
    eye.position.set(ex, 0.02, 0.14);
    head.add(eye);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), toonMat(0xfb7185));
  nose.position.set(0, -0.02, 0.16);
  head.add(nose);
  g.add(head);

  const legs = [];
  const legGeo = new THREE.CylinderGeometry(0.032, 0.03, 0.18, 8);
  [[-0.075, 0.13], [0.075, 0.13], [-0.075, -0.13], [0.075, -0.13]].forEach(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.18, lz);
    const legMesh = new THREE.Mesh(legGeo, accentMat);
    legMesh.position.y = -0.09;
    legMesh.castShadow = true;
    legPivot.add(legMesh);
    g.add(legPivot);
    legs.push(legPivot);
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.26, -0.22);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.24, 5, 6), furMat);
  tail.position.set(0, 0.14, -0.03);
  tail.rotation.x = -0.2;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legs, tailPivot };
}

function createSorbetesCart() {
  const g = new THREE.Group();
  const cart = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 1.15), toonMat(0x2563eb));
  cart.position.y = 0.62;
  cart.castShadow = true;
  g.add(cart);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 1.18), toonMat(0xffd23f));
  stripe.position.y = 0.64;
  g.add(stripe);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 1.2), toonMat(0xe63946));
  lid.position.y = 0.98;
  g.add(lid);

  const wheelMat = toonMat(0x1e293b);
  [-0.48, 0.48].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.28, 0);
    g.add(wheel);
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), toonMat(0xf8fafc));
  pole.position.set(0, 1.65, 0);
  g.add(pole);

  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 8), toonMat(0xe63946));
  umbrella.position.set(0, 2.38, 0);
  umbrella.castShadow = true;
  g.add(umbrella);

  const vendor = createSpectatorChibi(0xfacc15, 0xc98a5b, 0x1e1b18);
  vendor.position.set(0, 0.18, -0.82);
  g.add(vendor);
  return g;
}

function createTahoVendor() {
  const g = new THREE.Group();
  const manong = createSpectatorChibi(0x38bdf8, 0xc98a5b, 0x1e1b18);
  manong.position.y = 0.2;
  g.add(manong);

  const bamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), toonMat(0xd97706));
  bamboo.rotation.z = Math.PI / 2;
  bamboo.position.set(0, 0.66, 0);
  g.add(bamboo);

  const bucketMat = toonMat(0xcbd5e1);
  [-0.64, 0.64].forEach((bx) => {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.4, 12), bucketMat);
    bucket.position.set(bx, 0.36, 0);
    bucket.castShadow = true;
    g.add(bucket);
  });
  return g;
}

export function buildEnvironment(scene) {
  // Outer grass surroundings
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), toonMat(0x5a8f58));
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.08;
  scene.add(outerGround);

  // Barangay Covered Court Pillars & Steel Truss Roof (raised cleanly above COURT camera sightline!)
  const pillarMatTop = toonMat(0xfef08a);
  const pillarMatBase = toonMat(0x1d4ed8);
  const pillarMatStripe = toonMat(0xdc2626);
  const trussMat = toonMat(0x1e3a8a);
  const pillarZs = [-10.5, -5.25, 0, 5.25, 10.5];

  pillarZs.forEach((pz) => {
    [-7.8, 7.8].forEach((px) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), pillarMatBase);
      base.position.set(px, 0.75, pz);
      base.castShadow = true;
      base.receiveShadow = true;
      scene.add(base);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.56), pillarMatStripe);
      stripe.position.set(px, 1.62, pz);
      scene.add(stripe);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 6.0, 0.46), pillarMatTop);
      upper.position.set(px, 4.75, pz);
      upper.castShadow = true;
      scene.add(upper);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.26, 0.22), trussMat);
    beam.position.set(0, 7.65, pz);
    scene.add(beam);

    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 0.2), trussMat);
    archLeft.position.set(-4.0, 8.45, pz);
    archLeft.rotation.z = 0.2;
    scene.add(archLeft);

    const archRight = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 0.2), trussMat);
    archRight.position.set(4.0, 8.45, pz);
    archRight.rotation.z = -0.2;
    scene.add(archRight);
  });

  [-7.8, 7.8].forEach((px) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 22), trussMat);
    sideBeam.position.set(px, 7.65, 0);
    scene.add(sideBeam);
  });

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

  // Hanging Floodlights
  const lampBulbs = [];
  [-5, 5].forEach((z) => {
    [-3.2, 3.2].forEach((x) => {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.45), toonMat(0x1e293b));
      fixture.position.set(x, 7.45, z);
      scene.add(fixture);

      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.06, 0.34),
        new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
      );
      bulb.position.set(x, 7.36, z);
      scene.add(bulb);
      lampBulbs.push(bulb);
    });
  });

  // Fiesta Banderitas (Blue, Red, Yellow — raised cleanly above banner sightline!)
  const banderitasGroup = new THREE.Group();
  const fiestaColors = [0x1d4ed8, 0xe63946, 0xffd23f];
  const flagGeo = new THREE.ConeGeometry(0.18, 0.36, 3);
  const flags = [];
  [-7.8, -2.6, 2.6].forEach((sz, rowIdx) => {
    for (let i = 0; i < 19; i++) {
      const t = i / 18;
      const x = -7.2 + t * 14.4;
      const y = 7.48 - Math.sin(t * Math.PI) * 0.36;
      const flag = new THREE.Mesh(flagGeo, toonMat(fiestaColors[(i + rowIdx * 2) % fiestaColors.length]));
      flag.position.set(x, y, sz);
      flag.rotation.x = Math.PI;
      banderitasGroup.add(flag);
      flags.push({ mesh: flag, phase: i * 0.45 + rowIdx });
    }
  });
  scene.add(banderitasGroup);

  // Perimeter Wall + Basketball Hoops
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.35, 0.35), toonMat(0xe2e8f0));
  farWall.position.set(0, 0.675, -11.8);
  farWall.receiveShadow = true;
  scene.add(farWall);

  const farHoop = createBasketballHoop(-10.5, 1);
  const nearHoop = createBasketballHoop(10.5, -1);
  nearHoop.visible = false;
  scene.add(farHoop, nearHoop);

  // Monobloc Chairs + Water Station
  [0x1d4ed8, 0xdc2626, 0xfacc15, 0x1d4ed8, 0xdc2626].forEach((col, i) => {
    const chair = createMonoblocChair(col);
    chair.position.set(6.55, 0, -4.2 + i * 1.15);
    chair.rotation.y = -Math.PI / 2 + (Math.random() - 0.5) * 0.18;
    scene.add(chair);
  });

  const waterStation = createWaterStation();
  waterStation.position.set(6.55, 0, 2.6);
  waterStation.rotation.y = -Math.PI / 2;
  scene.add(waterStation);

  // Wooden Bleachers + Spectators
  const woodMat = toonMat(0xb07d4b);
  for (let tier = 0; tier < 3; tier++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 9.2), woodMat);
    plank.position.set(-6.1 - tier * 0.68, 0.45 + tier * 0.42, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    scene.add(plank);
  }

  const spectators = [];
  const specPalette = [
    [0xff595e, 0xd99b6c, 0x1e1b18], [0xffd23f, 0xe8b48a, 0x2b1d14],
    [0x38bdf8, 0xc98a5b, 0x1e1b18], [0x7ae582, 0xe5ae83, 0x3d2314],
    [0xf72585, 0xd99b6c, 0x1e1b18], [0xff924c, 0xe8b48a, 0x2f2f2f],
    [0x8338ec, 0xd99b6c, 0x1e1b18],
  ];
  for (let i = 0; i < 9; i++) {
    const [shirt, skin, hair] = specPalette[i % specPalette.length];
    const spec = createSpectatorChibi(shirt, skin, hair);
    const tier = i % 3;
    const baseY = 0.52 + tier * 0.42;
    spec.position.set(-6.1 - tier * 0.68, baseY, -3.8 + i * 0.95);
    spec.rotation.y = Math.PI / 2;
    scene.add(spec);
    spectators.push({ mesh: spec, baseY, phase: i * 0.9 });
  }

  // Glowing 3D Lobby Hero Pedestal
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, 0, 4.6);
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.24, 28), toonMat(0x1e293b));
  pedBase.position.y = 0.12;
  pedBase.receiveShadow = true;
  pedestalGroup.add(pedBase);

  const pedGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.045, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd23f })
  );
  pedGoldRing.rotation.x = Math.PI / 2;
  pedGoldRing.position.y = 0.24;
  pedestalGroup.add(pedGoldRing);

  const pedInnerGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
  );
  pedInnerGlow.rotation.x = -Math.PI / 2;
  pedInnerGlow.position.y = 0.245;
  pedestalGroup.add(pedInnerGlow);

  const pedBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), toonMat(0xeaff00));
  pedBall.position.set(1.05, 0.22, 0.35);
  pedBall.castShadow = true;
  pedestalGroup.add(pedBall);
  scene.add(pedestalGroup);

  // Sari-Sari Store + LED Rally Board
  const tindahan = createSariSariAwning();
  tindahan.position.set(11.6, 0, -4.5);
  scene.add(tindahan);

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

  // Passing Sorbetes Cart & Taho Vendor
  const sorbetesCart = createSorbetesCart();
  sorbetesCart.position.set(9.6, 0, 8);
  scene.add(sorbetesCart);

  const tahoVendor = createTahoVendor();
  tahoVendor.position.set(-10, 0, -13.2);
  tahoVendor.rotation.y = Math.PI / 2;
  scene.add(tahoVendor);

  // Roaming Barangay Aspin Dogs & Puspin Cats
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

  // Tropical Trees + Barangay Palms + Ornamental Shrubs (shared geometries/materials!)
  const trunkMat = toonMat(0x8d5b4c);
  const leafMat = toonMat(0x2d936c);
  const leafLightMat = toonMat(0x40b883);
  const sharedTrunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 3.6, 8);
  const sharedCrownGeo = new THREE.DodecahedronGeometry(1.75, 0);
  const sharedCrown2Geo = new THREE.DodecahedronGeometry(1.2, 0);

  [[-12, -13], [-13, -4], [-12.5, 6], [-11, 13], [12, -12], [12.5, 4], [11.5, 12], [0, -16.5]].forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(sharedTrunkGeo, trunkMat);
    trunk.position.y = 1.8;
    tree.add(trunk);
    const crown = new THREE.Mesh(sharedCrownGeo, leafMat);
    crown.position.y = 4.1;
    tree.add(crown);
    const crown2 = new THREE.Mesh(sharedCrown2Geo, leafLightMat);
    crown2.position.set(0.8, 3.5, 0.4);
    tree.add(crown2);
    tree.position.set(tx, 0, tz);
    scene.add(tree);
  });

  // Stylized Coconut Palms framing the far barangay skyline
  const palmTrunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 5.6, 7);
  const frondGeo = new THREE.BoxGeometry(0.42, 0.08, 2.2);
  [[-10.2, -16.5], [10.4, -15.8], [-15.5, -10.5], [15.8, -9.2]].forEach(([px, pz], idx) => {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(palmTrunkGeo, trunkMat);
    trunk.position.y = 2.8;
    trunk.rotation.z = idx % 2 === 0 ? 0.08 : -0.08;
    palm.add(trunk);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? leafMat : leafLightMat);
      const ang = (f / 6) * Math.PI * 2;
      frond.position.set(Math.sin(ang) * 0.95, 5.45, Math.cos(ang) * 0.95);
      frond.rotation.y = ang;
      frond.rotation.x = 0.28;
      palm.add(frond);
    }
    palm.position.set(px, 0, pz);
    scene.add(palm);
  });

  // Potted Ornamental Shrubs flanking the far wall & court entrances
  const potGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.42, 8);
  const shrubGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const potMat = toonMat(0xc26d3a);
  const flowerMat = toonMat(0xf43f5e);
  const flowerGeo = new THREE.SphereGeometry(0.08, 6, 6);
  [[-6.8, -11.1], [6.8, -11.1], [-6.9, 9.8], [6.9, 9.8]].forEach(([sx, sz]) => {
    const planter = new THREE.Group();
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = 0.21;
    planter.add(pot);
    const bush = new THREE.Mesh(shrubGeo, leafMat);
    bush.position.y = 0.65;
    planter.add(bush);
    // Gumamela blossom accents
    [[-0.18, 0.78, 0.26], [0.2, 0.72, 0.22], [0, 0.92, 0.14]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set(fx, fy, fz);
      planter.add(fl);
    });
    planter.position.set(sx, 0, sz);
    scene.add(planter);
  });

  // Barangay Perimeter Side Fencing (outside bleachers & monobloc chairs, never obstructing gameplay)
  const fenceRailMat = toonMat(0x64748b);
  const fenceMeshMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
  });
  [-8.6, 8.6].forEach((fx) => {
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 20), fenceRailMat);
    railTop.position.set(fx, 1.55, 0);
    scene.add(railTop);
    const meshPlane = new THREE.Mesh(new THREE.PlaneGeometry(20, 1.5, 24, 4), fenceMeshMat);
    meshPlane.rotation.y = Math.PI / 2;
    meshPlane.position.set(fx, 0.78, 0);
    scene.add(meshPlane);
  });

  // Subtle Stylized Filipino Neighborhood Houses on the Horizon (windows glow in Evening mode!)
  const houseWindowMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const houseSpecs = [
    { x: -16, z: -22, w: 5.5, h: 3.4, d: 4.5, wall: 0xfef3c7, roof: 0xb91c1c },
    { x: -7.5, z: -24, w: 6.2, h: 4.2, d: 4.8, wall: 0xe0f2fe, roof: 0x1d4ed8 },
    { x: 6.5, z: -24, w: 5.8, h: 3.6, d: 4.6, wall: 0xffedd5, roof: 0x15803d },
    { x: 16, z: -21, w: 5.4, h: 3.8, d: 4.4, wall: 0xfce7f3, roof: 0xc2410c },
    { x: -20, z: -8, w: 4.6, h: 3.2, d: 6.0, wall: 0xfef9c3, roof: 0x991b1b },
    { x: 20, z: -12, w: 4.8, h: 3.5, d: 5.6, wall: 0xdbeafe, roof: 0xb45309 },
  ];
  houseSpecs.forEach((h) => {
    const house = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), toonMat(h.wall));
    body.position.y = h.h / 2;
    house.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(h.w, h.d) * 0.75, 1.6, 4), toonMat(h.roof));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h.h + 0.8;
    house.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(h.w * 0.52, 0.75), houseWindowMat);
    win.position.set(0, h.h * 0.58, h.d / 2 + 0.04);
    house.add(win);
    house.position.set(h.x, 0, h.z);
    scene.add(house);
  });

  // Fluffy Drifting Stylized Sky Clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  const cloudGeo = new THREE.SphereGeometry(1.4, 8, 6);
  const clouds = [];
  [
    { x: -18, y: 15, z: -28, s: 1.3 },
    { x: -3, y: 17, z: -34, s: 1.6 },
    { x: 14, y: 14.5, z: -30, s: 1.25 },
    { x: 26, y: 16.5, z: -36, s: 1.5 },
  ].forEach((c, idx) => {
    const cg = new THREE.Group();
    [[-1.1, 0, 0, 0.75], [0, 0.35, 0, 1.0], [1.15, -0.05, 0, 0.78]].forEach(([ox, oy, oz, sc]) => {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.set(sc * 1.2, sc * 0.7, sc * 0.8);
      cg.add(puff);
    });
    cg.scale.setScalar(c.s);
    cg.position.set(c.x, c.y, c.z);
    scene.add(cg);
    clouds.push({ mesh: cg, baseX: c.x, speed: 0.25 + idx * 0.06 });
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
      for (let i = 0; i < flags.length; i++) {
        flags[i].mesh.rotation.z = Math.sin(elapsed * 2.6 + flags[i].phase) * 0.14;
      }

      if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
      const cheerBoost = cheerTimer > 0 ? 1 : 0;
      for (let i = 0; i < spectators.length; i++) {
        const s = spectators[i];
        s.mesh.position.y = s.baseY + Math.abs(Math.sin(elapsed * (cheerBoost ? 14 : 2.5) + s.phase)) * (cheerBoost ? 0.24 : 0.04);
      }

      for (let i = 0; i < pets.length; i++) {
        const p = pets[i];
        p.tailPivot.rotation.z = Math.sin(elapsed * (p.kind === 'dog' ? 11 : 4.2) + i) * (p.kind === 'dog' ? 0.48 : 0.28);
        if (p.pauseTimer > 0) {
          p.pauseTimer -= dt;
          p.legs.forEach((l) => { l.rotation.x *= 0.85; });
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
          p.legs[0].rotation.x = s;
          p.legs[1].rotation.x = -s;
          p.legs[2].rotation.x = -s;
          p.legs[3].rotation.x = s;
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
