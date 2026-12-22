import * as THREE from 'three';
import { COURT, COURTS } from '../constants.js';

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

// Original 32x32 pixel-art Filipino Barangay Seal
export function createPixelBarangaySeal(courtId) {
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

  circle(16, 16, 15.5, '#111827');
  circle(16, 16, 14.2, '#f8fafc');
  circle(16, 16, 11.2, '#111827');
  circle(16, 16, 10.3, '#dc2626');
  px(8, 8, '#ffd23f', 16, 12);
  px(9, 9, '#1d4ed8', 14, 10);

  if (courtId === 'molino2') {
    px(13, 6, '#4ade80', 1, 13);
    px(15, 5, '#22c55e', 2, 14);
    px(18, 6, '#4ade80', 1, 13);
    px(11, 9, '#86efac', 2, 1);
    px(10, 10, '#4ade80', 2, 1);
    px(19, 9, '#86efac', 2, 1);
    px(20, 10, '#4ade80', 2, 1);
    for (let x = 8; x <= 23; x += 2) {
      const col = x < 12 || x > 19 ? '#2563eb' : '#ef4444';
      px(x, 16, '#fde68a', 1, 1);
      px(x, 17, col, 1, 2);
    }
  } else {
    circle(16, 11, 3.2, '#ffd23f');
    px(15, 6, '#ffd23f', 2, 2);
    px(10, 10, '#ffd23f', 2, 2);
    px(20, 10, '#ffd23f', 2, 2);
    px(11, 15, '#22c55e', 10, 3);
  }

  px(7, 19, '#e2e8f0', 18, 3);
  px(9, 20, '#1e293b', 5, 2);
  px(18, 20, '#1e293b', 5, 2);
  px(15, 20, '#cbd5e1', 2, 2);
  px(9, 22, '#38bdf8', 14, 3);
  px(11, 24, '#0284c7', 10, 2);
  px(13, 23, '#1e293b', 2, 1);
  px(17, 23, '#1e293b', 2, 1);

  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    const rx = Math.round(16 + Math.cos(ang) * 12.6 - 0.5);
    const ry = Math.round(16 + Math.sin(ang) * 12.6 - 0.5);
    px(rx, ry, a % 6 === 0 ? '#dc2626' : '#1e293b', 1, 1);
  }

  return c;
}

function createCourtTexture(courtCfg) {
  const w = 1024;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const planeW = 16;
  const planeL = 24;
  const toX = (m) => ((m + planeW / 2) / planeW) * w;
  const toY = (m) => ((m + planeL / 2) / planeL) * h;
  const scaleX = w / planeW;
  const scaleY = h / planeL;

  if (courtCfg.isHardwood) {
    ctx.fillStyle = '#d49b4b';
    ctx.fillRect(0, 0, w, h);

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
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 28;
    ctx.strokeRect(toX(-6.8), toY(-10.2), 13.6 * scaleX, 20.4 * scaleY);

    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = courtCfg.apronColor;
    ctx.fillRect(0, 0, w, h);
    // Subtle acrylic/concrete micro-texture + expansion slab joints
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 3;
    for (let m = -10; m <= 10; m += 4) {
      ctx.beginPath();
      ctx.moveTo(0, toY(m));
      ctx.lineTo(w, toY(m));
      ctx.stroke();
    }
    ctx.strokeStyle = courtCfg.trimColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(toX(-7.2), toY(-11.2), 14.4 * scaleX, 22.4 * scaleY);
  }

  // Painted basketball court lines + filled key paint matching reference covered-court images
  ctx.save();
  if (courtCfg.keyColor && !courtCfg.isHardwood) {
    ctx.fillStyle = courtCfg.keyColor;
    ctx.fillRect(toX(-2.2), toY(-10.5), 4.4 * scaleX, 4.4 * scaleY);
    ctx.fillRect(toX(-2.2), toY(6.1), 4.4 * scaleX, 4.4 * scaleY);
  }
  ctx.strokeStyle = courtCfg.bballLineColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(toX(-6.5), toY(-10.5), 13 * scaleX, 21 * scaleY);
  ctx.beginPath();
  ctx.moveTo(toX(-6.5), toY(0));
  ctx.lineTo(toX(6.5), toY(0));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), 1.8 * scaleX, 0, Math.PI * 2);
  ctx.stroke();
  // Three-point arcs
  ctx.beginPath();
  ctx.arc(toX(0), toY(-9.6), 5.6 * scaleX, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(9.6), 5.6 * scaleX, 1.12 * Math.PI, 1.88 * Math.PI);
  ctx.stroke();
  // Key rectangles + free-throw outer solid / inner dashed circles
  ctx.strokeRect(toX(-2.2), toY(-10.5), 4.4 * scaleX, 4.4 * scaleY);
  ctx.strokeRect(toX(-2.2), toY(6.1), 4.4 * scaleX, 4.4 * scaleY);
  ctx.beginPath();
  ctx.arc(toX(0), toY(-6.1), 1.8 * scaleX, 0, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(6.1), 1.8 * scaleX, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.arc(toX(0), toY(-6.1), 1.8 * scaleX, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(toX(0), toY(6.1), 1.8 * scaleX, 0, Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
  // Lane hash ticks along keys
  [-9.2, -8.2, -7.2, 7.2, 8.2, 9.2].forEach((tz) => {
    ctx.beginPath();
    ctx.moveTo(toX(-2.45), toY(tz));
    ctx.lineTo(toX(-2.2), toY(tz));
    ctx.moveTo(toX(2.2), toY(tz));
    ctx.lineTo(toX(2.45), toY(tz));
    ctx.stroke();
  });
  ctx.restore();

  const cw = COURT.WIDTH * scaleX;
  const cl = COURT.LENGTH * scaleY;
  const kl = COURT.KITCHEN * scaleY;

  if (!courtCfg.isHardwood) {
    ctx.fillStyle = courtCfg.courtColor;
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.HALF_LENGTH), cw, cl);
    ctx.fillStyle = courtCfg.kitchenColor;
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl * 2);
    // Subtle acrylic matte grain over playing court
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)';
      const gx = toX(-COURT.HALF_WIDTH) + Math.random() * cw;
      const gy = toY(-COURT.HALF_LENGTH) + Math.random() * cl;
      ctx.fillRect(gx, gy, 2, 2);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl);
  } else {
    ctx.fillStyle = 'rgba(255, 210, 63, 0.11)';
    ctx.fillRect(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN), cw, kl * 2);
  }

  // Painted pixel-art Barangay Seal watermark at center court
  const sealCanvas = createPixelBarangaySeal(courtCfg.id === 'dulongbayan' ? 'dulongbayan' : 'molino2');
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = courtCfg.isHardwood ? 0.55 : (courtCfg.sealAlpha ?? 0.24);
  const sealSize = courtCfg.isHardwood ? 270 : 210;
  ctx.drawImage(sealCanvas, toX(0) - sealSize / 2, toY(0) - sealSize / 2, sealSize, sealSize);
  ctx.restore();

  // Crisp pickleball boundary lines
  ctx.strokeStyle = courtCfg.lineColor || '#ffffff';
  ctx.lineWidth = courtCfg.isHardwood ? 8 : 6;
  ctx.strokeRect(toX(-COURT.HALF_WIDTH), toY(-COURT.HALF_LENGTH), cw, cl);

  ctx.beginPath();
  ctx.moveTo(toX(-COURT.HALF_WIDTH), toY(-COURT.KITCHEN));
  ctx.lineTo(toX(COURT.HALF_WIDTH), toY(-COURT.KITCHEN));
  ctx.moveTo(toX(-COURT.HALF_WIDTH), toY(COURT.KITCHEN));
  ctx.lineTo(toX(COURT.HALF_WIDTH), toY(COURT.KITCHEN));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(-COURT.HALF_LENGTH));
  ctx.lineTo(toX(0), toY(-COURT.KITCHEN));
  ctx.moveTo(toX(0), toY(COURT.KITCHEN));
  ctx.lineTo(toX(0), toY(COURT.HALF_LENGTH));
  ctx.stroke();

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

function createBannerTexture(courtCfg) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (courtCfg.bannerStyle === 'cream') {
    // Cream weathered wooden signboard matching reference covered-court banners
    ctx.fillStyle = '#efe5d0';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = 'rgba(138, 110, 74, 0.08)';
    for (let y = 0; y < 256; y += 22) {
      ctx.fillRect(0, y, 1024, 8);
    }
    ctx.strokeStyle = '#6b4f3a';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 1006, 238);
    ctx.strokeStyle = '#b49a79';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 976, 208);

    const sealCanvas = createPixelBarangaySeal(courtCfg.id === 'dulongbayan' ? 'dulongbayan' : 'molino2');
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sealCanvas, 48, 56, 144, 144);
    ctx.restore();

    ctx.fillStyle = '#8b261d';
    const fontSize = courtCfg.bannerTitle.length > 32 ? 36 : 44;
    ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(courtCfg.bannerTitle, 598, 128);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#0038a8');
    grad.addColorStop(0.5, '#1d4ed8');
    grad.addColorStop(1, '#ce1126');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#fcd116';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 1004, 236);

    const sealCanvas = createPixelBarangaySeal(courtCfg.id === 'dulongbayan' ? 'dulongbayan' : 'molino2');
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sealCanvas, 28, 56, 144, 144);
    ctx.drawImage(sealCanvas, 852, 56, 144, 144);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    const fontSize = courtCfg.bannerTitle.length > 30 ? 38 : 44;
    ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillText(courtCfg.bannerTitle, 512, 102);

    ctx.fillStyle = '#fcd116';
    ctx.font = '800 24px Nunito, sans-serif';
    ctx.fillText(courtCfg.bannerSub, 512, 174);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

export function buildCourt(scene) {
  let currentCourtId = 'molino2';

  // Concrete / Hardwood Court Slab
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

  // Pickleball Net (enhanced posts, base plates, center strap & crisp top tape — exact dimensions preserved!)
  const netGroup = new THREE.Group();
  const postMat = toonMat(0x1e293b);
  const capMat = toonMat(0x475569);
  [-COURT.HALF_WIDTH - 0.18, COURT.HALF_WIDTH + 0.18].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, COURT.NET_HEIGHT + 0.08, 12), postMat);
    post.position.set(px, (COURT.NET_HEIGHT + 0.08) / 2, 0);
    post.castShadow = true;
    netGroup.add(post);

    // Weighted steel base plate & top cap
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 12), capMat);
    basePlate.position.set(px, 0.02, 0);
    netGroup.add(basePlate);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.04, 12), capMat);
    topCap.position.set(px, COURT.NET_HEIGHT + 0.09, 0);
    netGroup.add(topCap);
  });

  // Net tension crank handle on right post
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.035), toonMat(0x94a3b8));
  crank.position.set(COURT.HALF_WIDTH + 0.27, COURT.NET_HEIGHT - 0.12, 0);
  netGroup.add(crank);

  const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT.WIDTH + 0.3, COURT.NET_HEIGHT - 0.08),
    new THREE.MeshBasicMaterial({ map: createNetTexture(), transparent: true, side: THREE.DoubleSide })
  );
  netMesh.position.set(0, COURT.NET_HEIGHT / 2 + 0.02, 0);
  netGroup.add(netMesh);

  // Crisp white top tape + authentic center net anchor strap
  const netTape = new THREE.Mesh(new THREE.BoxGeometry(COURT.WIDTH + 0.36, 0.075, 0.048), toonMat(0xffffff));
  netTape.position.set(0, COURT.NET_HEIGHT, 0);
  netTape.castShadow = true;
  netGroup.add(netTape);

  const centerStrap = new THREE.Mesh(new THREE.BoxGeometry(0.06, COURT.NET_HEIGHT - 0.02, 0.052), toonMat(0xf8fafc));
  centerStrap.position.set(0, COURT.NET_HEIGHT / 2, 0);
  netGroup.add(centerStrap);
  scene.add(netGroup);

  // Far Wall Tarpaulin Banner
  const bannerMat = new THREE.MeshBasicMaterial({ map: createBannerTexture(COURTS[currentCourtId]) });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.6), bannerMat);
  banner.position.set(0, 5.15, -11.4);
  scene.add(banner);

  // Championship Arena Sponsor Barriers & 3-Panel Orange/Gold Backdrops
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

  for (const side of [-1, 1]) {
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

  [
    { x: -3.2, title: 'LIGA SPORTS', sub: 'BARANGAY CUP' },
    { x: 0, title: 'GRAND FINALS', sub: 'SEASON 1' },
    { x: 3.2, title: 'OPEN PLAY', sub: 'GAME NA!' },
  ].forEach((bd) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 2.75, 0.16),
      new THREE.MeshBasicMaterial({ map: createBackdropTex(bd.title, bd.sub) })
    );
    mesh.position.set(bd.x, 1.38, -9.2);
    mesh.castShadow = true;
    championshipGroup.add(mesh);
  });

  scene.add(championshipGroup);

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

  return { setCourt };
}
