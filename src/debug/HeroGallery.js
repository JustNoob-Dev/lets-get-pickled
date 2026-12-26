import * as THREE from 'three';
import { CHARACTERS, getCharacterPortraitSrc } from '../characters/characters.js';
import { createChibiCharacter, disposeChibi } from '../characters/ChibiFactory.js';
import { getPaddleSkinDef } from '../equipment/PaddleCatalog.js';

function hexCss(num) {
  if (typeof num !== 'number') return '#64748b';
  return '#' + num.toString(16).padStart(6, '0');
}

// Per-hero Defining Features checklist for honest user review (status stays NEEDS MY REVIEW)
const DEFINING_FEATURES = {
  joshua: [
    ['Real white visor brim sticks forward (front/side)', 'yes'],
    ['White polo + blue trim + white shorts', 'yes'],
    ['Angled brows + forward-looking eyes (no flat bar)', 'yes'],
    ['Visor readable from back view (no hair poke)', 'yes'],
  ],
  jazel: [
    ['Blue & white striped headband restored', 'yes'],
    ['Dark-brown bob hair + highlight streak', 'yes'],
    ['Sleeveless blue tank + white pleated skirt', 'yes'],
    ['Flush eyes & angled brows in side view', 'yes'],
  ],
  jobert: [
    ['Red bandana knot & twin tails visible from front', 'yes'],
    ['Spiky dark hair with lighter highlight rim', 'yes'],
    ['Charcoal/red polo + charcoal/red-rim paddle', 'yes'],
    ['Angled brows + flush forward-looking eyes', 'yes'],
  ],
  teng: [
    ['Red headband + brown bob hair (kept as best match)', 'yes'],
    ['Red polo + pleated red skirt + blush cheeks', 'yes'],
    ['Updated shared FaceRig (angled brows, flush eyes)', 'yes'],
  ],
  ponytail_pro: [
    ['Tall top black ponytail + highlight rim', 'yes'],
    ['Silver hoop earring + sleeveless gray tank', 'yes'],
    ['Updated shared FaceRig (angled brows, flush eyes)', 'yes'],
  ],
  gold_headband: [
    ['Spikier brown fringe silhouette above headband', 'yes'],
    ['Slightly darker gray shirt + gold trim', 'yes'],
    ['Updated shared FaceRig (angled brows, flush eyes)', 'yes'],
  ],
  slick_dark: [
    ['Side-swept layered hair & fringe (no flat helmet)', 'yes'],
    ['Subtle slate hair highlight on back (not black disc)', 'yes'],
    ['Forehead X scar visible above left brow', 'yes'],
  ],
  bald_warrior: [
    ['3 red claw scars + cheek war-paint stripe', 'yes'],
    ['Brown goatee + silver hoop earring + red tank', 'yes'],
    ['Updated shared FaceRig (angled brows, flush eyes)', 'yes'],
  ],
  lolo: [
    ['Swept white hair crests above & under band (not bucket hat)', 'yes'],
    ['Round black glasses framing eyes below brows', 'yes'],
    ['Full white mustache & beard + red polo', 'yes'],
  ],
  vampire: [
    ['Widow peak + dark hair highlight rim + pointed ears', 'yes'],
    ['Orange eyes with forward pupils + downward fangs', 'yes'],
    ['Black/red polo + matte-black/red-rim paddle', 'yes'],
  ],
  kalansay: [
    ['Skull face + cracks + jaw teeth (existing sheet ref)', 'yes'],
    ['Purple headband + bone horns + white polo', 'yes'],
    ['Slate signature paddle', 'yes'],
  ],
  mummy: [
    ['Bandage wraps + visor wrap band + rear tail', 'yes'],
    ['Green face slit + yellow angled-brow eyes', 'yes'],
    ['Yellow-striped polo + gold signature paddle', 'yes'],
  ],
  bantay: [
    ['Charcoal wolf ears + inner fluff + crown/cheek tufts', 'yes'],
    ['Rounded muzzle snout + golden angled-brow eyes', 'yes'],
    ['Cobalt/gold polo + gold signature paddle', 'yes'],
  ],
  maskara: [
    ['Wraparound cobalt mask + carved eyes + fangs', 'yes'],
    ['Tall 3-feather crest + ivory side horns + gold tuft', 'yes'],
    ['Colorful striped polo + gold signature paddle', 'yes'],
  ],
  red_demon: [
    ['Crimson skin + cheek spots + bold dark horns', 'yes'],
    ['Red headband + black eyes + crimson iris + tusks', 'yes'],
    ['Charcoal/red polo + slate signature paddle', 'yes'],
  ],
};

function measureHeroGeometry(root) {
  let triangles = 0;
  let meshes = 0;
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      meshes++;
      const geo = obj.geometry;
      if (geo.index) triangles += geo.index.count / 3;
      else if (geo.attributes.position) triangles += geo.attributes.position.count / 3;
    }
  });
  return { meshes, triangles: Math.round(triangles) };
}

export function mountHeroGallery() {
  const params = new URLSearchParams(window.location.search);
  const singleHeroId = (params.get('hero') || '').trim();
  const focusParam = (params.get('focus') || '').trim();
  const focusIds = singleHeroId ? [singleHeroId] : (focusParam ? focusParam.split(',').map((s) => s.trim()).filter(Boolean) : null);
  const isLargeSingle = Boolean(singleHeroId);

  const rootEl = document.getElementById('game-root');
  if (rootEl) rootEl.style.display = 'none';
  document.body.style.overflow = 'auto';
  document.body.style.background = '#0b1220';
  document.body.style.color = '#f8fafc';
  document.body.style.fontFamily = "'Fredoka', system-ui, -apple-system, sans-serif";

  const gallery = document.createElement('div');
  gallery.id = 'hero-gallery-root';
  gallery.style.cssText = 'padding:14px 18px 36px; max-width:1440px; margin:0 auto;';

  const header = document.createElement('div');
  header.style.cssText = 'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:14px; padding-bottom:10px; border-bottom:2px solid #1e293b;';
  header.innerHTML = `
    <div>
      <h1 style="margin:0; font-size:20px; letter-spacing:0.5px;">3D HERO GALLERY <span style="color:#38bdf8;font-size:13px;">(?debug=heroes)</span></h1>
      <div style="font-size:11px; color:#94a3b8; margin-top:2px;">2D Portrait vs 3D Front / Side / Back · Angry / Happy / Sad Faces · Defining Features Checklist · Status: NEEDS MY REVIEW</div>
    </div>
    <div style="display:flex; align-items:center; gap:8px;">
      <a href="?debug=heroes" style="padding:5px 11px; border-radius:8px; background:${!focusIds ? '#0284c7' : '#1e293b'}; color:#fff; text-decoration:none; font-size:11px; font-weight:800;">ALL 15</a>
      <span id="hg-fps" style="padding:5px 11px; border-radius:8px; background:#0f172a; border:1px solid #334155; font-size:12px; font-weight:800; color:#4ade80;">FPS: --</span>
    </div>
  `;
  gallery.appendChild(header);

  const grid = document.createElement('div');
  grid.style.cssText = isLargeSingle
    ? 'display:grid; grid-template-columns:1fr; gap:14px;'
    : 'display:grid; grid-template-columns:1fr; gap:14px;';
  gallery.appendChild(grid);
  document.body.appendChild(gallery);

  const W = isLargeSingle ? 300 : 220;
  const H = isLargeSingle ? 340 : 250;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1e293b);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x475569, 1.15));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.35);
  key.position.set(2.5, 4.2, 3.8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbae6fd, 0.55);
  rim.position.set(-2.5, 2.5, -3.0);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 30);
  camera.position.set(0, 0.92, 3.25);
  camera.lookAt(0, 0.72, 0);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.58, 0.06, 20),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  disc.position.y = -0.03;
  scene.add(disc);

  const visible = CHARACTERS.filter((c) => !c.hidden);
  const list = focusIds ? visible.filter((c) => focusIds.includes(c.id)) : visible;
  const defaultSkin = getPaddleSkinDef('signature');

  const views = [
    { label: 'FRONT', rotY: 0 },
    { label: 'SIDE', rotY: -Math.PI * 0.42 },
    { label: 'BACK', rotY: Math.PI },
  ];

  list.forEach((char) => {
    const hero = createChibiCharacter(char, 'player', defaultSkin, null);
    scene.add(hero.root);

    const geoStats = measureHeroGeometry(hero.root);
    let drawCalls = 0;

    const snapshots = views.map((v) => {
      hero.root.rotation.y = v.rotY;
      renderer.info.reset();
      renderer.render(scene, camera);
      if (v.label === 'FRONT') drawCalls = renderer.info.render.calls;
      return { label: v.label, url: renderer.domElement.toDataURL('image/png') };
    });

    const exprSnaps = ['angry', 'happy', 'sad'].map((exprName) => ({
      name: exprName.toUpperCase(),
      url: hero.faceRig.getSnapshotDataUrl(exprName),
    }));

    scene.remove(hero.root);
    disposeChibi(hero.root);

    const checklist = DEFINING_FEATURES[char.id] || [];
    const swatches = [
      ['Skin', char.skin],
      ['Hair', char.hair],
      ['Shirt', char.shirt],
      ['Accent', char.shirtAccent],
      ['Shorts', char.shorts],
      ['Paddle', char.paddle],
    ];

    const imgH = isLargeSingle ? '250px' : '175px';
    const card = document.createElement('div');
    card.dataset.heroId = char.id;
    card.style.cssText = 'background:#111c33; border:1.5px solid #263859; border-radius:14px; padding:12px; display:flex; flex-direction:column; gap:8px;';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <strong style="font-size:18px;">${char.name}</strong>
          <span style="font-size:12px; color:#93c5fd; margin-left:6px;">(${char.id}) · ${char.role}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:11px; font-weight:900; padding:3px 8px; border-radius:999px; background:#f59e0b; color:#451a03;">NEEDS MY REVIEW</span>
          <span style="font-size:12px; color:${drawCalls <= 21 ? '#4ade80' : '#f87171'}; font-weight:800;">${drawCalls} draws · ${geoStats.triangles} tris</span>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)) 104px; gap:8px; align-items:stretch;">
        <div style="background:#0f172a; border-radius:10px; padding:5px; text-align:center;">
          <div style="font-size:10px; color:#94a3b8; font-weight:800; margin-bottom:3px;">2D PORTRAIT</div>
          <img src="${getCharacterPortraitSrc(char)}" alt="${char.name}" style="width:100%; height:${imgH}; object-fit:contain;" />
        </div>
        ${snapshots
          .map(
            (s) => `
          <div style="background:#0f172a; border-radius:10px; padding:5px; text-align:center;">
            <div style="font-size:10px; color:#94a3b8; font-weight:800; margin-bottom:3px;">3D ${s.label}</div>
            <img src="${s.url}" alt="${char.name} ${s.label}" style="width:100%; height:${imgH}; object-fit:contain;" />
          </div>`
          )
          .join('')}
        <div style="background:#0f172a; border-radius:10px; padding:5px; display:flex; flex-direction:column; justify-content:space-between; align-items:center; gap:4px;">
          <div style="font-size:9px; color:#94a3b8; font-weight:800;">FACE RIG</div>
          ${exprSnaps
            .map(
              (e) => `
            <div style="text-align:center; width:100%;">
              <img src="${e.url}" alt="${e.name}" style="width:52px; height:52px; border-radius:6px; border:1px solid #334155; object-fit:cover;" />
              <div style="font-size:8px; color:#cbd5e1; font-weight:800;">${e.name}</div>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding-top:4px; border-top:1px solid #1e293b;">
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${checklist
            .map(
              ([lbl, val]) => `
            <span style="font-size:10px; padding:2px 7px; border-radius:6px; background:#0f172a; color:${val === 'yes' ? '#86efac' : '#fca5a5'}; border:1px solid ${val === 'yes' ? '#166534' : '#991b1b'};">
              <strong>${val.toUpperCase()}</strong> · ${lbl}
            </span>`
            )
            .join('')}
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
          ${swatches
            .map(
              ([lbl, hex]) => `
            <span style="display:inline-flex; align-items:center; gap:3px; background:#0f172a; padding:2px 5px; border-radius:5px; font-size:9px; color:#cbd5e1;">
              <span style="width:9px; height:9px; border-radius:2px; background:${hexCss(hex)}; border:1px solid rgba(255,255,255,0.25);"></span>
              ${lbl}
            </span>`
            )
            .join('')}
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  const fpsEl = document.getElementById('hg-fps');
  let frames = 0;
  let lastT = performance.now();
  function tick(now) {
    frames++;
    if (now - lastT >= 500) {
      const fps = Math.round((frames * 1000) / (now - lastT));
      if (fpsEl) fpsEl.textContent = `FPS: ${fps}`;
      frames = 0;
      lastT = now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
