// Data-driven 16-Character Chibi Roster (8 Regular Athletes + 8 Special/Fantasy)
// Adding a new sprite-sheet character is a single entry with `spriteSheet` & `portrait`!

export const CHARACTERS = [
  // ================= REGULAR ATHLETES (1-8) =================
  {
    id: 'joshua',
    name: 'Visor Guy',
    nickname: 'Tito Joshua',
    role: 'Net Rusher',
    category: 'athlete',
    emoji: '',
    style: 'rusher',
    jerseyNum: '23',
    headType: 'human',
    skin: 0xc98a5b,
    hair: 0x3b2a20,
    hairStyle: 'short',
    shirt: 0xf8fafc,
    shirtAccent: 0x1d4ed8,
    shorts: 0xf1f5f9,
    shoes: 0x1d4ed8,
    paddle: 0x475569,
    accessory: 'visor',
    accessoryColor: 0xffffff,
    avatarBg: '#1d4ed8',
    ultiName: 'NET BLITZ!',
    ultiType: 'power',
    stats: { power: 82, speed: 82, spin: 76, defense: 88 },
    speedBonus: 1.04,
    powerBonus: 1.04,
    // Live 12x5 multi-directional 2.5D animated sprite sheet (Front/Back/Side + Win/Lose reactions)
    spriteSheet: './assets/processed/characters/visor_guy_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/visor_guy.webp',
  },
  {
    id: 'jazel',
    name: 'Headband Girl',
    nickname: 'Ate Jazel',
    role: 'Dink Master',
    category: 'athlete',
    emoji: '',
    style: 'dinker',
    jerseyNum: '07',
    headType: 'human',
    hasSkirt: true,
    eyelashes: true,
    skin: 0xe8b48a,
    hair: 0x2b1d14,
    hairStyle: 'bob',
    shirt: 0x2563eb,
    shirtAccent: 0xffffff,
    shorts: 0xf8fafc,
    shoes: 0x38bdf8,
    paddle: 0x38bdf8,
    accessory: 'headband',
    accessoryColor: 0x38bdf8,
    avatarBg: '#0ea5e9',
    ultiName: 'DINK DROP!',
    ultiType: 'drop',
    stats: { power: 72, speed: 84, spin: 94, defense: 86 },
    speedBonus: 1.06,
    powerBonus: 0.98,
    spriteSheet: './assets/processed/characters/headband_girl_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/headband_girl.webp',
  },
  {
    id: 'jobert',
    name: 'Bandana Fighter',
    nickname: 'Kuya Jobert',
    role: 'Power Smasher',
    category: 'athlete',
    emoji: '',
    style: 'smasher',
    jerseyNum: '10',
    headType: 'human',
    skin: 0xd99b6c,
    hair: 0x18181b,
    hairStyle: 'spiky',
    shirt: 0x1f2937,
    shirtAccent: 0xe63946,
    shorts: 0x111827,
    shoes: 0xe63946,
    paddle: 0xe63946,
    accessory: 'bandana',
    accessoryColor: 0xe63946,
    avatarBg: '#dc2626',
    ultiName: 'FIRE SMASH!',
    ultiType: 'power',
    stats: { power: 90, speed: 74, spin: 78, defense: 72 },
    speedBonus: 1.02,
    powerBonus: 1.12,
    spriteSheet: './assets/processed/characters/bandana_fighter_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/bandana_fighter.webp',
  },
  {
    id: 'teng',
    name: 'Red Headband',
    nickname: 'Tita Teng',
    role: 'Angle Hunter',
    category: 'athlete',
    emoji: '',
    style: 'angler',
    jerseyNum: '88',
    headType: 'human',
    hasSkirt: true,
    eyelashes: true,
    skin: 0xe5ae83,
    hair: 0x5c2e14,
    hairStyle: 'bob',
    shirt: 0xe63946,
    shirtAccent: 0xffd23f,
    shorts: 0xb91c1c,
    shoes: 0xf8fafc,
    paddle: 0xe63946,
    accessory: 'headband',
    accessoryColor: 0xe63946,
    avatarBg: '#f43f5e',
    ultiName: 'CURVE SLICE!',
    ultiType: 'curve',
    stats: { power: 76, speed: 88, spin: 90, defense: 78 },
    speedBonus: 1.08,
    powerBonus: 1.0,
    spriteSheet: './assets/processed/characters/red_headband_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/red_headband.webp',
  },
  {
    id: 'ponytail_pro',
    name: 'Ponytail Pro',
    nickname: 'Kuya Marco',
    role: 'Baseline Ace',
    category: 'athlete',
    emoji: '',
    style: 'rusher',
    jerseyNum: '14',
    headType: 'human',
    skin: 0xc28a5e,
    hair: 0x1e1b18,
    hairStyle: 'ponytail',
    shirt: 0x94a3b8,
    shirtAccent: 0x475569,
    shorts: 0x64748b,
    shoes: 0xe2e8f0,
    paddle: 0x64748b,
    accessory: 'earring',
    accessoryColor: 0xf8fafc,
    avatarBg: '#475569',
    ultiName: 'IRON DRIVE!',
    ultiType: 'power',
    stats: { power: 84, speed: 84, spin: 78, defense: 82 },
    speedBonus: 1.05,
    powerBonus: 1.04,
    spriteSheet: './assets/processed/characters/ponytail_pro_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/ponytail_pro.webp',
  },
  {
    id: 'gold_headband',
    name: 'Gold Headband',
    nickname: 'Boi Ginto',
    role: 'Steady Striker',
    category: 'athlete',
    emoji: '',
    style: 'angler',
    jerseyNum: '21',
    headType: 'human',
    skin: 0xd49a6a,
    hair: 0x4a2f1d,
    hairStyle: 'spiky',
    shirt: 0x64748b,
    shirtAccent: 0xfacc15,
    shorts: 0x334155,
    shoes: 0xfacc15,
    paddle: 0xfacc15,
    accessory: 'headband',
    accessoryColor: 0xfacc15,
    avatarBg: '#ca8a04',
    ultiName: 'GOLD CROSS!',
    ultiType: 'curve',
    stats: { power: 80, speed: 82, spin: 86, defense: 80 },
    speedBonus: 1.04,
    powerBonus: 1.02,
    spriteSheet: './assets/processed/characters/gold_headband_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/gold_headband.webp',
  },
  {
    id: 'gray_visor',
    hidden: true, // Placeholder recolor — hidden from selectable roster until dedicated art exists
    name: 'Gray Visor',
    nickname: 'Spike',
    role: 'Baseline Tactician',
    category: 'athlete',
    emoji: '',
    style: 'tactician',
    jerseyNum: '14',
    headType: 'human',
    skin: 0xc98a5b,
    hair: 0x334155,
    hairStyle: 'short',
    shirt: 0x94a3b8,
    shirtAccent: 0x334155,
    shorts: 0x475569,
    shoes: 0x334155,
    paddle: 0x64748b,
    accessory: 'visor',
    accessoryColor: 0x94a3b8,
    avatarBg: '#475569',
    ultiName: 'STEEL DRIVE!',
    ultiType: 'power',
    stats: { power: 82, speed: 84, spin: 82, defense: 86 },
    speedBonus: 1.04,
    powerBonus: 1.03,
    spriteSheet: './assets/processed/characters/gray_visor_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/gray_visor.webp',
  },
  {
    id: 'slick_dark',
    name: 'Slick Striker',
    nickname: 'Dante',
    role: 'Counter Puncher',
    category: 'athlete',
    emoji: '',
    style: 'smasher',
    jerseyNum: '09',
    headType: 'human',
    skin: 0xdca77e,
    hair: 0x18181b,
    hairStyle: 'side_part',
    shirt: 0x18181b,
    shirtAccent: 0xe63946,
    shorts: 0x18181b,
    shoes: 0xe63946,
    paddle: 0x334155,
    accessory: 'none',
    accessoryColor: 0xe63946,
    avatarBg: '#1e293b',
    ultiName: 'SHADOW DRIVE!',
    ultiType: 'power',
    stats: { power: 88, speed: 82, spin: 80, defense: 78 },
    speedBonus: 1.04,
    powerBonus: 1.08,
    spriteSheet: './assets/processed/characters/slick_dark_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/slick_dark.webp',
  },

  // ================= SPECIAL / FANTASY CHARACTERS (9-16) =================
  {
    id: 'bald_warrior',
    name: 'Bald Warrior',
    nickname: 'Datu Lakas',
    role: 'Power Brawler',
    category: 'special',
    emoji: '',
    style: 'smasher',
    jerseyNum: '44',
    headType: 'warrior',
    skin: 0x9b6645,
    hair: 0x1c1917,
    hairStyle: 'none',
    shirt: 0xdc2626,
    shirtAccent: 0xf8fafc,
    shorts: 0x7f1d1d,
    shoes: 0xdc2626,
    paddle: 0xdc2626,
    accessory: 'earring',
    accessoryColor: 0xf8fafc,
    avatarBg: '#991b1b',
    ultiName: 'WARRIOR SLAM!',
    ultiType: 'power',
    stats: { power: 94, speed: 78, spin: 74, defense: 84 },
    speedBonus: 1.02,
    powerBonus: 1.12,
    spriteSheet: './assets/processed/characters/bald_warrior_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/bald_warrior.webp',
  },
  {
    id: 'lolo',
    name: 'Old Master',
    nickname: 'Lolo Master',
    role: 'Trick Legend',
    category: 'special',
    emoji: '',
    style: 'dinker',
    jerseyNum: '99',
    headType: 'master',
    skin: 0xdba378,
    hair: 0xf1f5f9,
    hairStyle: 'short',
    shirt: 0xdc2626,
    shirtAccent: 0xf8fafc,
    shorts: 0x991b1b,
    shoes: 0xf8fafc,
    paddle: 0xffd23f,
    accessory: 'master_beard',
    accessoryColor: 0xffffff,
    avatarBg: '#d97706',
    ultiName: 'MASTER SPIN!',
    ultiType: 'curve',
    stats: { power: 78, speed: 70, spin: 98, defense: 95 },
    speedBonus: 0.98,
    powerBonus: 1.05,
    spriteSheet: './assets/processed/characters/old_master_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/old_master.webp',
  },
  {
    id: 'vampire',
    name: 'Vampire',
    nickname: 'Count Gabi',
    role: 'Night Slicer',
    category: 'special',
    emoji: '',
    style: 'angler',
    jerseyNum: '66',
    headType: 'vampire',
    skin: 0xe2e8f0,
    hair: 0x111827,
    hairStyle: 'slick_back',
    shirt: 0x18181b,
    shirtAccent: 0xdc2626,
    shorts: 0x0f172a,
    shoes: 0xdc2626,
    paddle: 0x991b1b,
    accessory: 'vampire_ears',
    accessoryColor: 0xdc2626,
    avatarBg: '#4c1d95',
    ultiName: 'NIGHT CURVE!',
    ultiType: 'curve',
    stats: { power: 82, speed: 88, spin: 92, defense: 76 },
    speedBonus: 1.07,
    powerBonus: 1.04,
    spriteSheet: './assets/processed/characters/vampire_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/vampire.webp',
  },
  {
    id: 'kalansay',
    name: 'Skeleton',
    nickname: 'Kalansay',
    role: 'Smash Phantom',
    category: 'special',
    emoji: '',
    style: 'smasher',
    jerseyNum: '13',
    headType: 'skull',
    skin: 0xf1f5f9,
    hair: 0xf1f5f9,
    hairStyle: 'none',
    shirt: 0xf8fafc,
    shirtAccent: 0x9333ea,
    shorts: 0x581c87,
    shoes: 0x9333ea,
    paddle: 0xc084fc,
    accessory: 'skull_horns',
    accessoryColor: 0x9333ea,
    avatarBg: '#9333ea',
    ultiName: 'PHANTOM SMASH!',
    ultiType: 'power',
    stats: { power: 96, speed: 80, spin: 82, defense: 76 },
    speedBonus: 1.03,
    powerBonus: 1.15,
    spriteSheet: './assets/processed/characters/skeleton_sheet.webp',
    spriteGrid: { cols: 4, rows: 3 },
    portrait: './assets/processed/characters/skeleton.webp',
  },
  {
    id: 'mummy',
    name: 'Mummy',
    nickname: 'Balot Mummy',
    role: 'Wall Defender',
    category: 'special',
    emoji: '',
    style: 'dinker',
    jerseyNum: '33',
    headType: 'mummy',
    skin: 0xe7dec8,
    hair: 0xe7dec8,
    hairStyle: 'none',
    shirt: 0xfde047,
    shirtAccent: 0xd6c7a1,
    shorts: 0xe7dec8,
    shoes: 0xcab991,
    paddle: 0xeab308,
    accessory: 'mummy_wrap',
    accessoryColor: 0xfef3c7,
    avatarBg: '#a16207',
    ultiName: 'WRAP DROP!',
    ultiType: 'drop',
    stats: { power: 74, speed: 78, spin: 88, defense: 96 },
    speedBonus: 1.01,
    powerBonus: 1.0,
    spriteSheet: './assets/processed/characters/mummy_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/mummy.webp',
  },
  {
    id: 'bantay',
    name: 'Werewolf',
    nickname: 'Bantay Wolf',
    role: 'Speed Demon',
    category: 'special',
    emoji: '',
    style: 'rusher',
    jerseyNum: '00',
    headType: 'panther',
    skin: 0x1f2937,
    hair: 0x111827,
    hairStyle: 'none',
    shirt: 0x1d4ed8,
    shirtAccent: 0xfacc15,
    shorts: 0x111827,
    shoes: 0xfacc15,
    paddle: 0xfacc15,
    accessory: 'panther_ears',
    accessoryColor: 0x1f2937,
    avatarBg: '#1e3a8a',
    ultiName: 'WOLF STRIKE!',
    ultiType: 'power',
    stats: { power: 80, speed: 98, spin: 78, defense: 84 },
    speedBonus: 1.14,
    powerBonus: 1.02,
    spriteSheet: './assets/processed/characters/werewolf_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/werewolf.webp',
  },
  {
    id: 'maskara',
    name: 'Tribal Mask',
    nickname: 'Kap. Maskara',
    role: 'Fiesta Trickster',
    category: 'special',
    emoji: '',
    style: 'angler',
    jerseyNum: '01',
    headType: 'maskara',
    skin: 0x2563eb,
    hair: 0x6b4423,
    hairStyle: 'short',
    shirt: 0x0ea5e9,
    shirtAccent: 0xffd23f,
    shorts: 0x7c3aed,
    shoes: 0xf43f5e,
    paddle: 0xfacc15,
    accessory: 'tribal_crown',
    accessoryColor: 0xff595e,
    avatarBg: '#7c3aed',
    ultiName: 'MASKARA TRICK!',
    ultiType: 'drop',
    stats: { power: 84, speed: 85, spin: 92, defense: 80 },
    speedBonus: 1.06,
    powerBonus: 1.06,
    spriteSheet: './assets/processed/characters/tribal_mask_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/tribal_mask.webp',
  },
  {
    id: 'red_demon',
    name: 'Red Demon',
    nickname: 'Apoy Demon',
    role: 'Inferno Smasher',
    category: 'special',
    emoji: '',
    style: 'smasher',
    jerseyNum: '77',
    headType: 'demon',
    skin: 0xdc2626,
    hair: 0x450a0a,
    hairStyle: 'none',
    shirt: 0x991b1b,
    shirtAccent: 0x18181b,
    shorts: 0x450a0a,
    shoes: 0xdc2626,
    paddle: 0xef4444,
    accessory: 'demon_horns',
    accessoryColor: 0xef4444,
    avatarBg: '#b91c1c',
    ultiName: 'INFERNO SMASH!',
    ultiType: 'power',
    stats: { power: 95, speed: 84, spin: 80, defense: 74 },
    speedBonus: 1.05,
    powerBonus: 1.14,
    spriteSheet: './assets/processed/characters/red_demon_sheet.webp',
    spriteGrid: { cols: 12, rows: 5 },
    portrait: './assets/processed/characters/red_demon.webp',
  },
];

function hex(num) {
  return '#' + (num >>> 0).toString(16).padStart(6, '0');
}

// Generates a crisp flat cel-shaded, bold-outlined SVG portrait for any character without a PNG portrait yet
export function buildCelPortraitSvg(c) {
  const skin = hex(c.skin);
  const hair = hex(c.hair);
  const shirt = hex(c.shirt);
  const accent = hex(c.shirtAccent);
  const shorts = hex(c.shorts);
  const paddle = hex(c.paddle);
  const accCol = hex(c.accessoryColor || c.shirtAccent);

  let hairSvg = '';
  if (c.hairStyle === 'spiky') {
    hairSvg = `<path d="M26,44 Q24,18 48,14 L56,8 L60,16 L72,12 L69,22 Q80,28 76,46 Q60,34 26,44 Z" fill="${hair}" stroke="#111" stroke-width="3.2" stroke-linejoin="round"/>`;
  } else if (c.hairStyle === 'bob') {
    hairSvg = `<path d="M22,58 Q20,16 50,16 Q80,16 78,58 L70,62 Q68,36 50,34 Q32,36 30,62 Z" fill="${hair}" stroke="#111" stroke-width="3.2" stroke-linejoin="round"/>`;
  } else if (c.hairStyle === 'ponytail') {
    hairSvg = `<path d="M46,18 Q36,2 24,14 Q28,22 36,20 Z" fill="${hair}" stroke="#111" stroke-width="3.2"/><path d="M26,42 Q26,18 50,18 Q74,18 74,42 Q50,34 26,42 Z" fill="${hair}" stroke="#111" stroke-width="3.2"/>`;
  } else if (c.hairStyle === 'side_part' || c.hairStyle === 'short') {
    hairSvg = `<path d="M26,44 Q25,18 50,17 Q75,18 74,44 Q62,34 26,44 Z" fill="${hair}" stroke="#111" stroke-width="3.2" stroke-linejoin="round"/>`;
  }

  let accSvg = '';
  if (c.accessory === 'visor') {
    accSvg = `<rect x="25" y="28" width="50" height="9" rx="4" fill="${accCol}" stroke="#111" stroke-width="3"/><path d="M56,33 L86,39 Q74,43 54,37 Z" fill="${accCol}" stroke="#111" stroke-width="3"/>`;
  } else if (c.accessory === 'headband' || c.accessory === 'bandana') {
    accSvg = `<rect x="24" y="29" width="52" height="9" rx="4" fill="${accCol}" stroke="#111" stroke-width="3"/>` +
      (c.accessory === 'bandana' ? `<path d="M24,34 L12,42 L18,46 L26,38 Z" fill="${accCol}" stroke="#111" stroke-width="2.5"/>` : '');
  } else if (c.accessory === 'master_beard') {
    accSvg = `<rect x="24" y="22" width="52" height="14" rx="6" fill="#f8fafc" stroke="#111" stroke-width="3"/><path d="M30,58 Q50,78 70,58 Q60,55 50,60 Q40,55 30,58 Z" fill="#f8fafc" stroke="#111" stroke-width="3"/>`;
  } else if (c.accessory === 'skull_horns' || c.accessory === 'demon_horns') {
    const hc = c.accessory === 'demon_horns' ? '#450a0a' : '#f1f5f9';
    accSvg = `<path d="M26,30 L18,16 L34,24 Z M74,30 L82,16 L66,24 Z" fill="${hc}" stroke="#111" stroke-width="3" stroke-linejoin="round"/><rect x="25" y="29" width="50" height="8" rx="4" fill="${accCol}" stroke="#111" stroke-width="3"/>`;
  } else if (c.accessory === 'panther_ears') {
    accSvg = `<path d="M28,32 L22,12 L40,24 Z M72,32 L78,12 L60,24 Z" fill="${skin}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>`;
  } else if (c.accessory === 'tribal_crown') {
    accSvg = `<rect x="34" y="10" width="8" height="16" fill="#ef4444" stroke="#111" stroke-width="2.5"/><rect x="46" y="7" width="8" height="19" fill="#ffd23f" stroke="#111" stroke-width="2.5"/><rect x="58" y="10" width="8" height="16" fill="#38bdf8" stroke="#111" stroke-width="2.5"/>`;
  }

  let faceExtras = '';
  if (c.headType === 'warrior') {
    faceExtras = `<path d="M44,21 L46,35 M51,20 L52,35 M58,21 L58,34" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/><path d="M44,62 L56,62 L52,69 L48,69 Z" fill="#1c1917" stroke="#111" stroke-width="2"/>`;
  } else if (c.headType === 'mummy') {
    faceExtras = `<rect x="28" y="42" width="44" height="11" fill="#166534"/><line x1="26" y1="36" x2="74" y2="39" stroke="#b45309" stroke-width="2"/><line x1="27" y1="56" x2="73" y2="54" stroke="#b45309" stroke-width="2"/>`;
  } else if (c.headType === 'demon') {
    faceExtras = `<path d="M41,58 L44,64 L47,58 M53,58 L56,64 L59,58" fill="#fff" stroke="#111" stroke-width="1.8"/>`;
  }

  const eyeColor = c.headType === 'vampire' || c.headType === 'panther' || c.headType === 'mummy' ? '#f59e0b' : (c.headType === 'skull' ? '#18181b' : '#ffffff');
  const pupilSvg = c.headType === 'skull'
    ? `<circle cx="40" cy="48" r="6" fill="#111"/><circle cx="60" cy="48" r="6" fill="#111"/>`
    : `<ellipse cx="40" cy="48" rx="6.5" ry="6" fill="${eyeColor}" stroke="#111" stroke-width="2.5"/><circle cx="41" cy="48" r="2.8" fill="#111"/><ellipse cx="60" cy="48" rx="6.5" ry="6" fill="${eyeColor}" stroke="#111" stroke-width="2.5"/><circle cx="59" cy="48" r="2.8" fill="#111"/><path d="M32,40 L48,44 M68,40 L52,44" stroke="#111" stroke-width="3.6" stroke-linecap="round"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(0,0,0,0.28)"/>
    <!-- Legs & Shoes -->
    <rect x="37" y="79" width="10" height="11" rx="3" fill="${accent}" stroke="#111" stroke-width="2.8"/>
    <rect x="53" y="79" width="10" height="11" rx="3" fill="${accent}" stroke="#111" stroke-width="2.8"/>
    <!-- Body / Outfit -->
    <path d="${c.hasSkirt ? 'M34,70 L66,70 L70,82 L30,82 Z' : 'M35,70 L65,70 L64,82 L36,82 Z'}" fill="${shorts}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
    <rect x="34" y="57" width="32" height="16" rx="5" fill="${shirt}" stroke="#111" stroke-width="3"/>
    <rect x="34" y="67" width="32" height="4" fill="${accent}"/>
    <!-- Solid Pickleball Paddle -->
    <g transform="translate(76,66) rotate(-25)">
      <rect x="-2.5" y="4" width="5" height="11" rx="2" fill="#1e293b" stroke="#111" stroke-width="2.2"/>
      <rect x="-9" y="-14" width="18" height="20" rx="5" fill="${paddle}" stroke="#111" stroke-width="3"/>
    </g>
    <!-- Head (Oversized 50% chibi) -->
    <circle cx="50" cy="43" r="24" fill="${skin}" stroke="#111" stroke-width="3.4"/>
    ${faceExtras}
    ${pupilSvg}
    <path d="M44,58 Q50,55 56,58" fill="none" stroke="#111" stroke-width="2.8" stroke-linecap="round"/>
    ${hairSvg}
    ${accSvg}
  </svg>`;

  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export function getCharacterPortraitSrc(char) {
  if (char.portrait) return char.portrait;
  if (!char._cachedSvg) {
    char._cachedSvg = buildCelPortraitSvg(char);
  }
  return char._cachedSvg;
}
