import { CHARACTERS } from './characters/characters.js';

// Official Pickleball court proportions in meters (1 unit = 1 meter)
export const COURT = {
  LENGTH: 13.41,        // Z axis: -6.705 (opponent end) to +6.705 (player end)
  HALF_LENGTH: 6.705,
  WIDTH: 6.10,          // X axis: -3.05 (left) to +3.05 (right)
  HALF_WIDTH: 3.05,
  KITCHEN: 2.13,        // Non-Volley Zone: -2.13 to +2.13
  NET_HEIGHT: 0.91,     // Center net height ~0.86-0.91m
  BALL_RADIUS: 0.11,    // Slightly oversized for crisp 3D chibi readability
  GRAVITY: 15.8,
  BOUNCE_RESTITUTION: 0.68,
};

export const DIFFICULTY = {
  easy: {
    label: 'Madali',
    moveSpeed: 4.3,
    reactionDelay: 0.24,
    aimJitter: 0.95,
    errorChance: 0.14,
    powerScale: 0.82,
  },
  medium: {
    label: 'Sakto',
    moveSpeed: 5.5,
    reactionDelay: 0.12,
    aimJitter: 0.48,
    errorChance: 0.06,
    powerScale: 0.95,
  },
  hard: {
    label: 'Malakas',
    moveSpeed: 6.6,
    reactionDelay: 0.05,
    aimJitter: 0.22,
    errorChance: 0.02,
    powerScale: 1.08,
  },
};

// 16 Chibi Characters (8 Regular Athletes + 8 Special/Fantasy — single source of truth in src/characters/characters.js)
export const CHIBI_ROSTER = CHARACTERS;

export const COURTS = {
  molino2: {
    id: 'molino2',
    label: 'Brgy. Molino II',
    bannerTitle: 'BRGY. MOLINO II • COVERED COURT',
    bannerSub: 'LIGA NG PICKLEBALL  •  OPEN PLAY  •  GAME NA!',
    victorySub: 'Champion ng Brgy. Molino II Covered Court!',
    apronColor: '#c4b8a2',    // Dusty concrete covered-court apron (ref image)
    courtColor: '#4a789d',    // Muted steel-blue court paint (ref image)
    kitchenColor: '#c96348',  // Terracotta brick-red kitchen (NVZ) (ref image)
    keyColor: '#c96348',      // Matching terracotta basketball key paint
    bballLineColor: 'rgba(255, 255, 255, 0.78)',
    trimColor: '#9c9280',
    bannerStyle: 'cream',
    sealAlpha: 0.14,
  },
  dulongbayan: {
    id: 'dulongbayan',
    label: 'Brgy. Dulong Bayan',
    bannerTitle: 'BRGY. DULONG BAYAN • COVERED COURT',
    bannerSub: 'FIESTA PICKLEBALL CUP  •  OPEN PLAY  •  GAME NA!',
    victorySub: 'Champion ng Brgy. Dulong Bayan Covered Court!',
    apronColor: '#c6bba6',    // Dusty concrete covered-court apron (ref image)
    courtColor: '#4a7f5f',    // Muted sage/forest green court (ref image)
    kitchenColor: '#3f6f52',  // Slightly deeper forest green kitchen (NVZ)
    keyColor: '#437557',      // Matching green basketball key paint
    bballLineColor: 'rgba(255, 255, 255, 0.76)',
    trimColor: '#9c9280',
    bannerStyle: 'cream',
    sealAlpha: 0.12,
  },
  championship: {
    id: 'championship',
    label: 'Championship Finals',
    bannerTitle: 'BARANGAY PICKLEBALL CHAMPIONSHIP',
    bannerSub: 'GRAND FINALS  •  SEASON 1  •  LIGA SPORTS',
    victorySub: 'GRAND CHAMPION NG BARANGAY FINALS!',
    isHardwood: true,
    lineColor: '#d9ff2e',
    bballLineColor: 'rgba(255, 255, 255, 0.35)',
    trimColor: '#f97316',
  },
};

export const PADDLE_SHOP = [
  {
    id: 'default',
    name: 'Barangay Classic',
    desc: 'Standard court paddle (matches hero)',
    price: 0,
    emoji: 'STD',
    color: null, // uses character's default paddle color
    emissive: 0x000000,
    trim: 0x1e293b,
    previewBg: '#38bdf8',
  },
  {
    id: 'wood',
    name: 'Narra Retro Wood',
    desc: 'Classic Pinoy wooden street paddle',
    price: 120,
    emoji: 'WOD',
    color: 0xa4622b,
    emissive: 0x1a0c04,
    trim: 0x5c3310,
    previewBg: '#a4622b',
  },
  {
    id: 'cyber',
    name: 'Neon Cyber Pro',
    desc: "Glowing cyan carbon (Let's Get Pickled)",
    price: 150,
    emoji: 'NEON',
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    trim: 0x38bdf8,
    previewBg: '#0ea5e9',
  },
  {
    id: 'gold',
    name: 'Fiesta Gold',
    desc: 'Champion shiny gold barangay paddle',
    price: 250,
    emoji: 'GLD',
    color: 0xfacc15,
    emissive: 0x854d0e,
    trim: 0xdc2626,
    previewBg: '#eab308',
  },
  {
    id: 'flame',
    name: 'Apoy Flame',
    desc: 'Blazing red-orange smasher paddle',
    price: 300,
    emoji: 'FIR',
    color: 0xf97316,
    emissive: 0x9a3412,
    trim: 0xfef08a,
    previewBg: '#ea580c',
  },
  {
    id: 'phantom',
    name: 'Kalansay Violet',
    desc: 'Electric purple phantom paddle',
    price: 350,
    emoji: 'PRO',
    color: 0xa855f7,
    emissive: 0x6b21a8,
    trim: 0xf5d0fe,
    previewBg: '#9333ea',
  },
];

export const TOURNAMENT_ROUNDS = [
  { round: 1, title: 'QUARTERFINALS', courtId: 'molino2', diff: 'easy', rewardCoins: 80, rewardTrophies: 20 },
  { round: 2, title: 'SEMIFINALS', courtId: 'dulongbayan', diff: 'medium', rewardCoins: 120, rewardTrophies: 35 },
  { round: 3, title: 'GRAND FINALS', courtId: 'championship', diff: 'hard', rewardCoins: 250, rewardTrophies: 80 },
];

export const CALLOUTS = {
  perfect: ['SMASH!', 'BOOM!', 'PASOK!', 'ANG LAKAS!'],
  dink: ['DINK LANG!', 'SOFT TOUCH!', 'CHILL LANG!'],
  lob: ['LOB!', 'TAAS!', 'OVER THE TOP!'],
  pointYou: ['PASOK!', 'GALING!', 'NICE ONE!', 'AYOS!'],
  pointOpp: ['ARAY KO!', 'KUPO!', 'SAYANG!', 'BAWI!'],
  out: ['OUT YAN!', 'LABAS!'],
  net: ['NET!', 'SABIT!'],
  kitchen: ['KITCHEN FAULT!'],
  twoBounce: ['TWO-BOUNCE RULE!'],
  sideOut: ['SIDE OUT!'],
  hands: ['HANDS BATTLE!'],
};

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
