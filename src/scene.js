import * as THREE from 'three';
import { COURT, COURTS } from './constants.js';

// Shared 3-band toon gradient map for smooth stylized cel-shading
let cachedGradientMap = null;
export function getToonGradient() {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([
    115, 115, 115, 255,
    195, 195, 195, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function toonMat(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    ...extra,
  });
}

// Original 32x32 pixel-art Filipino Barangay Seal (copyright-safe homage: circular ring, blue/red/yellow shield, bamboo, bridge & water!)
function createPixelBarangaySeal(courtId) {
  const s = 32;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  const px = (x, y, col, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };

  // Helper to draw filled pixel circle
  const circle = (cx, cy, r, col) => {
    g.fillStyle = col;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) g.fillRect(x, y, 1, 1);
      }
    }
  };

  // Outer black ring + white seal ring + inner black ring
  circle(16, 16, 15.5, '#111827');
  circle(16, 16, 14.2, '#f8fafc');
  circle(16, 16, 11.2, '#111827');

  // Inner red/blue emblem backdrop
  circle(16, 16, 10.3, '#dc2626'); // Red outer field
  px(8, 8, '#ffd23f', 16, 12);     // Yellow shield border
  px(9, 9, '#1d4ed8', 14, 10);     // Royal blue shield core

  if (courtId === 'molino2') {
    // Three green pixel bamboo stalks in center
    px(13, 6, '#4ade80', 1, 13);
    px(15, 5, '#22c55e', 2, 14);
    px(18, 6, '#4ade80', 1, 13);
    // Bamboo leaves
    px(11, 9, '#86efac', 2, 1);
    px(10, 10, '#4ade80', 2, 1);
    px(19, 9, '#86efac', 2, 1);
    px(20, 10, '#4ade80', 2, 1);

    // Tiny pixel marching band figures (red & blue uniforms)
    for (let x = 8; x <= 23; x += 2) {
      const col = x < 12 || x > 19 ? '#2563eb' : '#ef4444';
      px(x, 16, '#fde68a', 1, 1); // head/hat
      px(x, 17, col, 1, 2);       // uniform
    }
  } else {
    // Dulong Bayan variant: golden pixel sun + tropical palms
    circle(16, 11, 3.2, '#ffd23f');
    px(15, 6, '#ffd23f', 2, 2);
    px(10, 10, '#ffd23f', 2, 2);
    px(20, 10, '#ffd23f', 2, 2);
    px(11, 15, '#22c55e', 10, 3);
  }

  // White/grey pixel stone bridge with two dark arches
  px(7, 19, '#e2e8f0', 18, 3);
  px(9, 20, '#1e293b', 5, 2);   // left arch
  px(18, 20, '#1e293b', 5, 2);  // right arch
  px(15, 20, '#cbd5e1', 2, 2);  // center bridge pillar

  // Blue river water at bottom of inner circle
  px(9, 22, '#38bdf8', 14, 3);
  px(11, 24, '#0284c7', 10, 2);
  // Subtle pixel detail on water
  px(13, 23, '#1e293b', 2, 1);
  px(17, 23, '#1e293b', 2, 1);

  // Decorative pixel dots on the white ring (mimicking circular seal text!)
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    const rx = Math.round(16 + Math.cos(ang) * 12.6 - 0.5);
    const ry = Math.round(16 + Math.sin(ang) * 12.6 - 0.5);
    px(rx, ry, a % 6 === 0 ? '#dc2626' : '#1e293b', 1, 1);
  }

  return c;
}

// High-res procedural court floor texture: Blue/Red/Yellow concrete OR Polished Hardwood Championship Gym!
function createCourtTexture(courtCfg) {
  const w = 1024;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Map meters to texture pixels: floor plane is 16m wide x 24m long
  const planeW = 16;
  const planeL = 24;
  const toX = (m) => ((m + planeW / 2) / planeW) * w;
  const toY = (m) => ((m + planeL / 2) / planeL) * h;
  const scaleX = w / planeW;
  const scaleY = h / planeL;

  if (courtCfg.isHardwood) {
    // Polished Maple Hardwood Championship Gym Floor!
    ctx.fillStyle = '#d49b4b';
    ctx.fillRect(0, 0, w, h);

    // Alternating maple wood planks
    const plankW = 28;
    const plankH = 128;
    const woodTones = ['#d9a252', '#cf9342', '#e0ac5e', '#c98b3c', '#d69c49'];
    for (let x = 0; x < w; x += plankW) {
      const offset = ((x / plankW) % 2) * (plankH / 2);
      for (let y = -plankH; y < h + plankH; y += plankH) {
        ctx.fillStyle = woodTones[Math.abs(Math.floor(x * 7 + y * 3)) % woodTones.length];
        ctx.fillRect(x, y + offset, plankW - 1, plankH - 1);
      }
    }
    // Red outer gym apron border
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 28;
    ctx.strokeRect(toX(-6.8), toY(-10.2), 13.6 * scaleX, 20.4 * scaleY);

    // Subtle gym polish sheen
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Outer painted concrete apron (Blue / Red barangay court theme)
    ctx.fillStyle = courtCfg.apronColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle concrete grain specks
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }

    // Yellow outer court accent border
    ctx.strokeStyle = courtCfg.trimColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(toX(-7.2), toY(-11.2), 14.4 * scaleX, 22.4 * scaleY);
  }

  // Faded basketball court lines underneath
  ctx.save();
  ctx.strokeStyle = courtCfg.bballLineColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(toX(-6.5), toY(-10.5), 13 * scaleX, 21 * scaleY);
  ctx.beginPath();
  ctx.moveTo(toX(-6.5), toY(0));
  ctx.lineTo(toX(6.5), toY(0));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), 1.8 * scaleX, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(-9.6), 5.6 * scaleX, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(9.6), 5.6 * scaleX, 1.12 * Math.PI, 1.88 * Math.PI);
  ctx.stroke();
  ctx.strokeRect(toX(-2.2), toY(-10.5), 4.4 * scaleX, 4.4 * scaleY);
  ctx.strokeRect(toX(-2.2), toY(6.1), 4.4 * scaleX, 4.4 * scaleY);
  ctx.restore();

  const cw = COURT.WIDTH * scaleX;
  const cl = COURT.LENGTH * scaleY;
  const kl = COURT.KITCHEN * scaleY;

  if (!courtCfg.isHardwood) {
    // Pickleball painted playing surface & kitchen
    ctx.fillStyle = courtCfg.courtColor;
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.HALF_LENGTH), cw, cl);
    ctx.fillStyle = courtCfg.kitchenColor;
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl);
  } else {
    // Subtle translucent highlight in championship kitchen so NVZ stays super readable
    ctx.fillStyle = 'rgba(255, 210, 63, 0.11)';
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl * 2);
  }

  // Painted pixel-art Barangay Seal watermark at center court!
  const sealCanvas = createPixelBarangaySeal(courtCfg.id === 'dulongbayan' ? 'dulongbayan' : 'molino2');
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = courtCfg.isHardwood ? 0.55 : 0.24;
  const sealSize = courtCfg.isHardwood ? 270 : 210;
  ctx.drawImage(sealCanvas, toX(0) - sealSize / 2, toY(0) - sealSize / 2, sealSize, sealSize);
  ctx.restore();

  // Crisp pickleball boundary lines (neon-lime on hardwood championship, white on barangay concrete!)
  ctx.strokeStyle = courtCfg.lineColor || '#ffffff';
  ctx.lineWidth = courtCfg.isHardwood ? 8 : 6;
  ctx.strokeRect(toX(-COURT.HALF_WIDTH), toY(-COURT.HALF_LENGTH), cw, cl);

  // Kitchen lines (NVZ)
  ctx.beginPath();
  ctx.moveTo(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN));
  ctx.lineTo(toX(COURT.HALF_WIDTH), toY(-COURT.KITCHEN));
  ctx.moveTo(toX(-COURT.HALF_WIDTH), toY(COURT.KITCHEN));
  ctx.lineTo(toX(COURT.HALF_WIDTH), toY(COURT.KITCHEN));
  ctx.stroke();

  // Centerline from baseline to kitchen on both sides
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(-COURT.HALF_LENGTH));
  ctx.lineTo(toX(0), toY(-COURT.KITCHEN));
  ctx.moveTo(toX(0), toY(COURT.KITCHEN));
  ctx.lineTo(toX(0), toY(COURT.HALF_LENGTH));
  ctx.stroke();

  // Subtle net center line on floor
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(toX(-COURT.HALF_WIDTH), toY(0));
  ctx.lineTo(toX(COURT.HALF_WIDTH), toY(0));
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Tarpaulin banner texture: Blue / Red / Yellow barangay banner
function createBannerTexture(courtCfg) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Vibrant royal blue & red tarp background with yellow fiesta border
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#0038a8');
  grad.addColorStop(0.5, '#1d4ed8');
  grad.addColorStop(1, '#ce1126');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Yellow fiesta border
  ctx.strokeStyle = '#fcd116';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 1004, 236);

  // Crisp pixel-art Barangay Seal on left & right of the tarpaulin banner!
  const sealCanvas = createPixelBarangaySeal(courtCfg.id);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sealCanvas, 28, 56, 144, 144);
  ctx.drawImage(sealCanvas, 852, 56, 144, 144);
  ctx.restore();

  // Main Text
  ctx.fillStyle = '#ffffff';
  const fontSize = courtCfg.bannerTitle.length > 30 ? 38 : 44;
  ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  ctx.fillText(courtCfg.bannerTitle, 512, 102);

  // Subtitle
  ctx.fillStyle = '#fcd116';
  ctx.font = '800 24px Nunito, sans-serif';
  ctx.fillText(courtCfg.bannerSub, 512, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Net mesh texture
function createNetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);

  ctx.strokeStyle = 'rgba(20, 28, 38, 0.85)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
    ctx.stroke();
  }
  for (let y = 0; y <= 64; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

function createMonoblocChair(color) {
  const g = new THREE.Group();
  const mat = toonMat(color);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), mat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  g.add(seat);

  // Backrest
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.05), mat);
  back.position.set(0, 0.68, -0.2);
  back.rotation.x = -0.1;
  back.castShadow = true;
  g.add(back);

  // 4 legs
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

  // Extension arm
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.9), poleMat);
  arm.position.set(0, 3.4, -0.2);
  g.add(arm);

  // Backboard (white with red inner rectangle)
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

  // Orange rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 20), toonMat(0xff6b00));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.16, 0.54);
  g.add(rim);

  // Stylized net cone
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
  // Folding table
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

  // Iconic blue 5-gallon mineral water jug!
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

  // Stack of plastic cups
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
  // Cute tindahan stall outside the right court edge
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 4.2), toonMat(0xfde68a));
  wall.position.y = 1.25;
  wall.castShadow = true;
  g.add(wall);

  // Window counter
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 2.4), toonMat(0x1e293b));
  win.position.set(-1.26, 1.45, 0);
  g.add(win);

  // Striped red/white awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 4.4), toonMat(0xe63946));
  awning.position.set(-1.6, 2.25, 0);
  awning.rotation.z = 0.28;
  awning.castShadow = true;
  g.add(awning);

  // Signboard
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 2.8), toonMat(0x0ea5e9));
  sign.position.set(-1.32, 2.65, 0);
  g.add(sign);

  return g;
}

// Cute stylized 3D Chibi Aspin Dog!
function createChibiDog(furColor = 0xc68642, earColor = 0x7c4a21) {
  const g = new THREE.Group();
  const furMat = toonMat(furColor);
  const earMat = toonMat(earColor);
  const darkMat = toonMat(0x1e1b18);

  // Chubby body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.28;
  body.castShadow = true;
  g.add(body);

  // Cute collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12), toonMat(0xe63946));
  collar.position.set(0, 0.34, 0.22);
  g.add(collar);

  // Big chibi dog head
  const head = new THREE.Group();
  head.position.set(0, 0.44, 0.31);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), furMat);
  skull.castShadow = true;
  head.add(skull);

  // Snout + nose
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), toonMat(0xfde68a));
  snout.position.set(0, -0.04, 0.16);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
  nose.position.set(0, -0.01, 0.23);
  head.add(nose);

  // Shiny eyes
  [-0.065, 0.065].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
    eye.position.set(ex, 0.04, 0.15);
    head.add(eye);
  });

  // Floppy Aspin ears
  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.1), earMat);
    ear.position.set(ex, 0.02, 0.01);
    ear.rotation.z = ex < 0 ? 0.25 : -0.25;
    head.add(ear);
  });
  g.add(head);

  // 4 little legs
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

  // Happy wagging tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.34, -0.26);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 5, 6), earMat);
  tail.position.set(0, 0.08, -0.06);
  tail.rotation.x = -0.65;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legs, tailPivot };
}

// Cute stylized 3D Chibi Puspin Cat!
function createChibiCat(furColor = 0xf59e0b, accentColor = 0xffffff) {
  const g = new THREE.Group();
  const furMat = toonMat(furColor);
  const accentMat = toonMat(accentColor);
  const darkMat = toonMat(0x1e1b18);

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 10), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.22;
  body.castShadow = true;
  g.add(body);

  // Chest fluff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
  chest.position.set(0, 0.22, 0.16);
  g.add(chest);

  // Round chibi cat head
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.24);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), furMat);
  skull.castShadow = true;
  head.add(skull);

  // Pointy cat ears
  [-0.1, 0.1].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 4), furMat);
    ear.position.set(ex, 0.15, 0.01);
    ear.rotation.z = ex < 0 ? 0.22 : -0.22;
    head.add(ear);
  });

  // Shiny eyes + cute pink nose
  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), darkMat);
    eye.position.set(ex, 0.02, 0.14);
    head.add(eye);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), toonMat(0xfb7185));
  nose.position.set(0, -0.02, 0.16);
  head.add(nose);
  g.add(head);

  // 4 little paws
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

  // Tall swaying cat tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.26, -0.22);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.24, 5, 6), furMat);
  tail.position.set(0, 0.14, -0.03);
  tail.rotation.x = -0.2;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, head, legs, tailPivot };
}

// Iconic Filipino Dirty Ice Cream (Sorbetes) Cart!
function createSorbetesCart() {
  const g = new THREE.Group();
  // Colorful blue/red/yellow wooden cart box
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

  // Two cart wheels
  const wheelMat = toonMat(0x1e293b);
  [-0.48, 0.48].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.28, 0);
    g.add(wheel);
  });

  // Umbrella pole + colorful fiesta umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), toonMat(0xf8fafc));
  pole.position.set(0, 1.65, 0);
  g.add(pole);

  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 8), toonMat(0xe63946));
  umbrella.position.set(0, 2.38, 0);
  umbrella.castShadow = true;
  g.add(umbrella);

  // Manong Sorbetes pushing behind
  const vendor = createSpectatorChibi(0xfacc15, 0xc98a5b, 0x1e1b18);
  vendor.position.set(0, 0.18, -0.82);
  g.add(vendor);

  return g;
}

// Iconic Filipino Taho Vendor with Bamboo Shoulder Pole (Pingga) & Silver Buckets!
function createTahoVendor() {
  const g = new THREE.Group();
  const manong = createSpectatorChibi(0x38bdf8, 0xc98a5b, 0x1e1b18);
  manong.position.y = 0.2;
  g.add(manong);

  // Bamboo pole across shoulders
  const bamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), toonMat(0xd97706));
  bamboo.rotation.z = Math.PI / 2;
  bamboo.position.set(0, 0.66, 0);
  g.add(bamboo);

  // Two shiny silver aluminum taho buckets!
  const bucketMat = toonMat(0xcbd5e1);
  [-0.64, 0.64].forEach((bx) => {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.4, 12), bucketMat);
    bucket.position.set(bx, 0.36, 0);
    bucket.castShadow = true;
    g.add(bucket);
  });

  return g;
}

export function buildBarangayScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0xffe7c2, 28, 68);

  const initialAspect = window.innerWidth / window.innerHeight;
  const camera = new THREE.PerspectiveCamera(initialAspect < 0.85 ? 58 : 46, initialAspect, 0.1, 120);
  camera.position.set(0, 7.2, 12.8);

  // LIGHTING
  const hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x4c7060, 1.12);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe1a8, 1.35);
  sunLight.position.set(12, 16, 9);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 48;
  sunLight.shadow.camera.left = -14;
  sunLight.shadow.camera.right = 14;
  sunLight.shadow.camera.top = 16;
  sunLight.shadow.camera.bottom = -16;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Covered court overhead warm-white LED floodlights (boosted in evening mode)
  const courtLights = [];
  [-5, 5].forEach((z) => {
    const pt = new THREE.PointLight(0xfff8e7, 0.35, 22, 1.2);
    pt.position.set(0, 6.2, z);
    scene.add(pt);
    courtLights.push(pt);
  });

  // GROUND SURROUNDINGS (grass & barangay street outside covered court)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    toonMat(0x5a8f58)
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.08;
  scene.add(outerGround);

  // CONCRETE COURT SLAB (dynamically swappable between barangay courts!)
  let currentCourtId = 'molino2';
  const courtTopMat = new THREE.MeshToonMaterial({
    map: createCourtTexture(COURTS[currentCourtId]),
    gradientMap: getToonGradient(),
  });
  const courtFloor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.12, 24),
    [
      toonMat(0x94a3b8),
      toonMat(0x94a3b8),
      courtTopMat,
      toonMat(0x94a3b8),
      toonMat(0x94a3b8),
      toonMat(0x94a3b8),
    ]
  );
  courtFloor.position.y = -0.06;
  courtFloor.receiveShadow = true;
  scene.add(courtFloor);

  // PICKLEBALL NET
  const netGroup = new THREE.Group();
  const postMat = toonMat(0x1e293b);
  [-COURT.HALF_WIDTH - 0.18, COURT.HALF_WIDTH + 0.18].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, COURT.NET_HEIGHT + 0.08, 10), postMat);
    post.position.set(px, (COURT.NET_HEIGHT + 0.08) / 2, 0);
    post.castShadow = true;
    netGroup.add(post);
  });

  // Net mesh
  const netTex = createNetTexture();
  const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT.WIDTH + 0.3, COURT.NET_HEIGHT - 0.08),
    new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide })
  );
  netMesh.position.set(0, COURT.NET_HEIGHT / 2 + 0.02, 0);
  netGroup.add(netMesh);

  // White top tape
  const netTape = new THREE.Mesh(
    new THREE.BoxGeometry(COURT.WIDTH + 0.36, 0.075, 0.045),
    toonMat(0xffffff)
  );
  netTape.position.set(0, COURT.NET_HEIGHT, 0);
  netTape.castShadow = true;
  netGroup.add(netTape);
  scene.add(netGroup);

  // BARANGAY COVERED COURT PILLARS & STEEL TRUSS ROOF (Blue, Red & Yellow accents!)
  const pillarMatTop = toonMat(0xfef08a);   // Bright warm yellow pillars
  const pillarMatBase = toonMat(0x1d4ed8);  // Royal blue base
  const pillarMatStripe = toonMat(0xdc2626); // Red stripe band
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

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.1, 0.46), pillarMatTop);
      upper.position.set(px, 4.3, pz);
      upper.castShadow = true;
      scene.add(upper);
    });

    // Overhead steel beam spanning the court
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.28, 0.24), trussMat);
    beam.position.set(0, 6.75, pz);
    scene.add(beam);

    // Subtle arched truss top chord
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 0.2), trussMat);
    archLeft.position.set(-4.0, 7.55, pz);
    archLeft.rotation.z = 0.2;
    scene.add(archLeft);

    const archRight = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 0.2), trussMat);
    archRight.position.set(4.0, 7.55, pz);
    archRight.rotation.z = -0.2;
    scene.add(archRight);
  });

  // Side purlins + semi-open roof panels (kept high so camera never clips!)
  [-7.8, 7.8].forEach((px) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 22), trussMat);
    sideBeam.position.set(px, 6.75, 0);
    scene.add(sideBeam);
  });

  const roofGroup = new THREE.Group();
  const roofMat = toonMat(0x475569, { transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const roofLeft = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 23), roofMat);
  roofLeft.position.set(-4.2, 7.72, 0);
  roofLeft.rotation.x = Math.PI / 2;
  roofLeft.rotation.y = -0.2;
  roofGroup.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 23), roofMat);
  roofRight.position.set(4.2, 7.72, 0);
  roofRight.rotation.x = Math.PI / 2;
  roofRight.rotation.y = 0.2;
  roofGroup.add(roofRight);
  scene.add(roofGroup);

  // Hanging Court Floodlight Fixtures
  const lampBulbs = [];
  [-5, 5].forEach((z) => {
    [-3.2, 3.2].forEach((x) => {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.45), toonMat(0x1e293b));
      fixture.position.set(x, 6.55, z);
      scene.add(fixture);

      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.06, 0.34),
        new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
      );
      bulb.position.set(x, 6.46, z);
      scene.add(bulb);
      lampBulbs.push(bulb);
    });
  });

  // COLORFUL FIESTA BANDERITAS strung high across the covered court rafters (Blue, Red, Yellow!)
  const banderitasGroup = new THREE.Group();
  const fiestaColors = [0x1d4ed8, 0xe63946, 0xffd23f];
  const flagGeo = new THREE.ConeGeometry(0.18, 0.36, 3);
  const stringZs = [-7.8, -2.6, 2.6];
  const flags = [];

  stringZs.forEach((sz, rowIdx) => {
    const numFlags = 19;
    for (let i = 0; i < numFlags; i++) {
      const t = i / (numFlags - 1);
      const x = -7.2 + t * 14.4;
      const sag = Math.sin(t * Math.PI) * 0.38;
      const y = 6.95 - sag;
      const flag = new THREE.Mesh(flagGeo, toonMat(fiestaColors[(i + rowIdx * 2) % fiestaColors.length]));
      flag.position.set(x, y, sz);
      flag.rotation.x = Math.PI; // point down
      banderitasGroup.add(flag);
      flags.push({ mesh: flag, phase: i * 0.45 + rowIdx });
    }
  });
  scene.add(banderitasGroup);

  // FAR WALL TARPAULIN BANNER (dynamically updates when switching barangay!)
  const bannerMat = new THREE.MeshBasicMaterial({ map: createBannerTexture(COURTS[currentCourtId]) });
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 2.6),
    bannerMat
  );
  banner.position.set(0, 5.15, -11.4);
  scene.add(banner);

  // Low perimeter concrete wall at far end
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.35, 0.35), toonMat(0xe2e8f0));
  farWall.position.set(0, 0.675, -11.8);
  farWall.receiveShadow = true;
  scene.add(farWall);

  // BASKETBALL HOOPS AT BOTH ENDS (near hoop auto-hides when camera is behind it!)
  const farHoop = createBasketballHoop(-10.5, 1);
  const nearHoop = createBasketballHoop(10.5, -1);
  nearHoop.visible = false;
  scene.add(farHoop);
  scene.add(nearHoop);

  // MONOBLOC CHAIRS ALONG RIGHT SIDELINE (Blue, Red, Yellow!)
  const chairColors = [0x1d4ed8, 0xdc2626, 0xfacc15, 0x1d4ed8, 0xdc2626];
  chairColors.forEach((col, i) => {
    const chair = createMonoblocChair(col);
    chair.position.set(6.55, 0, -4.2 + i * 1.15);
    chair.rotation.y = -Math.PI / 2 + (Math.random() - 0.5) * 0.18;
    scene.add(chair);
  });

  // WATER DISPENSER TABLE
  const waterStation = createWaterStation();
  waterStation.position.set(6.55, 0, 2.6);
  waterStation.rotation.y = -Math.PI / 2;
  scene.add(waterStation);

  // WOODEN BLEACHERS + CHEERING CHIBI SPECTATORS ON LEFT SIDELINE
  const bleacherGroup = new THREE.Group();
  const woodMat = toonMat(0xb07d4b);
  for (let tier = 0; tier < 3; tier++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 9.2), woodMat);
    plank.position.set(-6.1 - tier * 0.68, 0.45 + tier * 0.42, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bleacherGroup.add(plank);
  }
  scene.add(bleacherGroup);

  const spectators = [];
  const specPalette = [
    [0xff595e, 0xd99b6c, 0x1e1b18],
    [0xffd23f, 0xe8b48a, 0x2b1d14],
    [0x38bdf8, 0xc98a5b, 0x1e1b18],
    [0x7ae582, 0xe5ae83, 0x3d2314],
    [0xf72585, 0xd99b6c, 0x1e1b18],
    [0xff924c, 0xe8b48a, 0x2f2f2f],
    [0x8338ec, 0xd99b6c, 0x1e1b18],
  ];
  for (let i = 0; i < 9; i++) {
    const [shirt, skin, hair] = specPalette[i % specPalette.length];
    const spec = createSpectatorChibi(shirt, skin, hair);
    const tier = i % 3;
    const z = -3.8 + i * 0.95;
    const baseY = 0.52 + tier * 0.42;
    spec.position.set(-6.1 - tier * 0.68, baseY, z);
    spec.rotation.y = Math.PI / 2;
    scene.add(spec);
    spectators.push({ mesh: spec, baseY, phase: i * 0.9 });
  }

  // Championship Arena Sponsor Barriers & 3-Panel Orange/Gold Backdrops!
  const championshipGroup = new THREE.Group();
  championshipGroup.visible = false;

  const createBarrierTexture = (bg1, bg2, label) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 128);
    gr.addColorStop(0, bg1);
    gr.addColorStop(1, bg2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 504, 120);
    g.fillStyle = '#ffffff';
    g.font = '900 44px Fredoka, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const barrierSpecs = [
    ['#ea580c', '#f97316', 'BARANGAY FINALS'],
    ['#1d4ed8', '#2563eb', 'LIGA SPORTS'],
    ['#dc2626', '#ef4444', 'CHAMPIONSHIP CUP'],
    ['#ea580c', '#f59e0b', 'PICKLEBALL LIGA'],
  ];

  // Left & Right low angled tournament perimeter barriers along both sidelines!
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const [c1, c2, text] = barrierSpecs[(i + (side > 0 ? 1 : 0)) % barrierSpecs.length];
      const tex = createBarrierTexture(c1, c2, text);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.78, 3.65),
        [
          new THREE.MeshBasicMaterial({ map: tex }),
          new THREE.MeshBasicMaterial({ map: tex }),
          toonMat(0xffffff),
          toonMat(0x1e293b),
          toonMat(0x1e293b),
          toonMat(0x1e293b),
        ]
      );
      panel.position.set(side * 4.55, 0.39, -5.6 + i * 3.72);
      panel.rotation.z = side * 0.14;
      panel.castShadow = true;
      championshipGroup.add(panel);
    }
  }

  // 3 Giant Orange-Gold Championship Backdrop Banners behind the far baseline!
  const createBackdropTex = (title, sub) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, '#ea580c');
    gr.addColorStop(0.5, '#f97316');
    gr.addColorStop(1, '#facc15');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 14;
    g.strokeRect(10, 10, 492, 492);

    // Pixel barangay crest in upper center
    const seal = createPixelBarangaySeal('molino2');
    g.imageSmoothingEnabled = false;
    g.drawImage(seal, 186, 64, 140, 140);

    g.fillStyle = '#ffffff';
    g.font = '900 46px Fredoka, sans-serif';
    g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.4)';
    g.shadowBlur = 8;
    g.fillText(title, 256, 286);

    g.fillStyle = '#1e3a8a';
    g.font = '900 34px Fredoka, sans-serif';
    g.fillText(sub, 256, 355);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const backdrops = [
    { x: -3.2, title: 'LIGA SPORTS', sub: 'BARANGAY CUP' },
    { x: 0, title: 'GRAND FINALS', sub: 'SEASON 1 🏆' },
    { x: 3.2, title: 'OPEN PLAY', sub: 'GAME NA!' },
  ];
  backdrops.forEach((bd) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 2.75, 0.16),
      new THREE.MeshBasicMaterial({ map: createBackdropTex(bd.title, bd.sub) })
    );
    mesh.position.set(bd.x, 1.38, -9.2);
    mesh.castShadow = true;
    championshipGroup.add(mesh);
  });

  scene.add(championshipGroup);

  // GLOWING 3D LOBBY HERO PEDESTAL (shown in center of Home Lobby!)
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, 0, 4.6);

  const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.12, 0.24, 28),
    toonMat(0x1e293b)
  );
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

  // Decorative floating pickleball next to pedestal!
  const pedBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 14),
    toonMat(0xeaff00)
  );
  pedBall.position.set(1.05, 0.22, 0.35);
  pedBall.castShadow = true;
  pedestalGroup.add(pedBall);

  scene.add(pedestalGroup);

  // SARI-SARI STORE OUTSIDE RIGHT PERIMETER
  const tindahan = createSariSariAwning();
  tindahan.position.set(11.6, 0, -4.5);
  scene.add(tindahan);

  // LIVE DIGITAL LED RALLY BOARD ON FAR-LEFT PILLAR!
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
  const rallyBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.78, 0.12),
    new THREE.MeshBasicMaterial({ map: rallyTex })
  );
  rallyBoard.position.set(-5.6, 3.6, -10.3);
  scene.add(rallyBoard);

  // PASSING PINOY STREET CAMEOS: SORBETES CART & TAHO VENDOR!
  const sorbetesCart = createSorbetesCart();
  sorbetesCart.position.set(9.6, 0, 8);
  scene.add(sorbetesCart);

  const tahoVendor = createTahoVendor();
  tahoVendor.position.set(-10, 0, -13.2);
  tahoVendor.rotation.y = Math.PI / 2;
  scene.add(tahoVendor);

  // ROAMING BARANGAY ASPIN DOGS & PUSPIN CATS ALONG THE SIDELINES!
  const pets = [];
  const addPet = (petObj, kind, waypoints, speed) => {
    petObj.group.position.set(waypoints[0].x, 0, waypoints[0].z);
    scene.add(petObj.group);
    pets.push({
      ...petObj,
      kind,
      waypoints,
      wpIndex: 1,
      speed,
      pauseTimer: Math.random() * 1.5,
      walkPhase: Math.random() * 6,
    });
  };

  // 1. Tan Aspin trotting along the right sideline (monobloc chairs & water table)
  addPet(
    createChibiDog(0xc68642, 0x6b3e19),
    'dog',
    [{ x: 5.3, z: -5.5 }, { x: 5.3, z: 4.5 }, { x: 8.6, z: 3.0 }, { x: 8.6, z: -5.0 }],
    1.15
  );
  // 2. White & brown Aspin patrolling near the far baseline / hoop
  addPet(
    createChibiDog(0xf8fafc, 0x8d5b4c),
    'dog',
    [{ x: -5.2, z: -9.2 }, { x: 5.2, z: -9.2 }, { x: 3.5, z: -8.3 }, { x: -3.5, z: -8.3 }],
    0.95
  );
  // 3. Ginger Puspin strolling along the left sideline in front of the bleachers
  addPet(
    createChibiCat(0xf59e0b, 0xfffbeb),
    'cat',
    [{ x: -4.9, z: 5.2 }, { x: -4.9, z: -5.2 }, { x: -4.4, z: -2.0 }, { x: -4.4, z: 3.5 }],
    0.85
  );
  // 4. Tuxedo Puspin wandering near the sari-sari store & water jug
  addPet(
    createChibiCat(0x1f2937, 0xf8fafc),
    'cat',
    [{ x: 8.4, z: -1.5 }, { x: 8.8, z: -6.8 }, { x: 6.2, z: -7.5 }, { x: 5.6, z: -1.5 }],
    0.78
  );

  // TROPICAL TREES / PALMS OUTSIDE THE COVERED COURT
  const trunkMat = toonMat(0x8d5b4c);
  const leafMat = toonMat(0x2d936c);
  const treeCoords = [
    [-12, -13], [-13, -4], [-12.5, 6], [-11, 13],
    [12, -12], [12.5, 4], [11.5, 12], [0, -16.5],
  ];
  treeCoords.forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.6, 8), trunkMat);
    trunk.position.y = 1.8;
    tree.add(trunk);

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), leafMat);
    crown.position.y = 4.1;
    tree.add(crown);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 0), toonMat(0x40b883));
    crown2.position.set(0.8, 3.5, 0.4);
    tree.add(crown2);

    tree.position.set(tx, 0, tz);
    scene.add(tree);
  });

  // TIME OF DAY CONTROLLER (Afternoon Golden Hour vs Evening Fiesta Lights)
  let timeOfDay = 'afternoon';
  function setTimeOfDay(mode) {
    timeOfDay = mode;
    if (mode === 'afternoon') {
      scene.background = new THREE.Color(0x87ceeb);
      scene.fog = new THREE.Fog(0xffe7c2, 28, 68);
      hemiLight.color.setHex(0xfff8eb);
      hemiLight.groundColor.setHex(0x4c7060);
      hemiLight.intensity = 1.12;
      sunLight.color.setHex(0xffe1a8);
      sunLight.intensity = 1.35;
      courtLights.forEach((l) => { l.intensity = 0.35; });
      lampBulbs.forEach((b) => b.material.color.setHex(0xfff8d6));
    } else {
      scene.background = new THREE.Color(0x16213e);
      scene.fog = new THREE.Fog(0x16213e, 24, 62);
      hemiLight.color.setHex(0x8ecae6);
      hemiLight.groundColor.setHex(0x1b263b);
      hemiLight.intensity = 0.55;
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.45;
      courtLights.forEach((l) => { l.intensity = 2.6; });
      lampBulbs.forEach((b) => b.material.color.setHex(0xffffff));
    }
  }

  let cheerTimer = 0;
  function triggerCrowdCheer(duration = 1.2) {
    cheerTimer = duration;
  }

  function updateEnvironment(dt, elapsed) {
    // Gentle fiesta banderitas breeze
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i];
      f.mesh.rotation.z = Math.sin(elapsed * 2.6 + f.phase) * 0.14;
    }

    // Spectators bobbing (and jumping happily on crowd cheer!)
    if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
    const cheerBoost = cheerTimer > 0 ? 1 : 0;
    for (let i = 0; i < spectators.length; i++) {
      const s = spectators[i];
      const speed = cheerBoost ? 14 : 2.5;
      const amp = cheerBoost ? 0.24 : 0.04;
      s.mesh.position.y = s.baseY + Math.abs(Math.sin(elapsed * speed + s.phase)) * amp;
    }

    // Roaming barangay dogs & cats!
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      // Tail wagging / swaying
      p.tailPivot.rotation.z = Math.sin(elapsed * (p.kind === 'dog' ? 11 : 4.2) + i) * (p.kind === 'dog' ? 0.48 : 0.28);

      if (p.pauseTimer > 0) {
        p.pauseTimer -= dt;
        // Relax legs & look around curiously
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

        // Smoothly turn toward walking direction
        const desiredRot = Math.atan2(dx, dz);
        let diff = desiredRot - p.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.group.rotation.y += diff * Math.min(1, dt * 6);

        // Cute trotting leg cycle
        p.walkPhase += dt * (p.kind === 'dog' ? 11 : 9);
        const s = Math.sin(p.walkPhase) * 0.55;
        p.legs[0].rotation.x = s;
        p.legs[1].rotation.x = -s;
        p.legs[2].rotation.x = -s;
        p.legs[3].rotation.x = s;
        p.head.rotation.y *= 0.88;
      }
    }

    // Passing Sorbetes (Dirty Ice Cream) Cart strolling outside right perimeter!
    sorbetesCart.position.z = Math.sin(elapsed * 0.16) * 8.5;
    sorbetesCart.rotation.y = Math.cos(elapsed * 0.16) >= 0 ? 0 : Math.PI;
    sorbetesCart.position.y = Math.abs(Math.sin(elapsed * 6)) * 0.03;

    // Passing Taho Vendor strolling along far walkway!
    tahoVendor.position.x = Math.sin(elapsed * 0.13 + 1.5) * 9.5;
    tahoVendor.rotation.y = Math.cos(elapsed * 0.13 + 1.5) >= 0 ? Math.PI / 2 : -Math.PI / 2;
    tahoVendor.position.y = Math.abs(Math.sin(elapsed * 5.5)) * 0.04;
  }

  function resize() {
    const aspect = window.innerWidth / window.innerHeight;
    camera.fov = aspect < 0.85 ? 58 : 46;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function setNearHoopVisible(vis) {
    nearHoop.visible = vis;
    farHoop.visible = !vis;
  }

  function setRoofVisible(vis) {
    roofGroup.visible = vis;
  }

  function setCourt(courtId) {
    const cfg = COURTS[courtId] || COURTS.molino2;
    currentCourtId = cfg.id;
    if (courtTopMat.map) courtTopMat.map.dispose();
    courtTopMat.map = createCourtTexture(cfg);
    courtTopMat.needsUpdate = true;

    if (bannerMat.map) bannerMat.map.dispose();
    bannerMat.map = createBannerTexture(cfg);
    bannerMat.needsUpdate = true;

    championshipGroup.visible = cfg.id === 'championship';
  }

  function setPedestalVisible(vis) {
    pedestalGroup.visible = vis;
  }

  return {
    renderer,
    scene,
    camera,
    setTimeOfDay,
    getTimeOfDay: () => timeOfDay,
    setNearHoopVisible,
    setRoofVisible,
    setPedestalVisible,
    setCourt,
    updateRallyBoard,
    triggerCrowdCheer,
    updateEnvironment,
    resize,
  };
}
