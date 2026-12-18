// Phase 4.5: Data-driven Cosmetic Aura Catalog (Full-Body, Action-Only, Zero Gameplay Advantage)

export const AURA_CATALOG = [
  {
    id: 'electric_blue',
    name: 'Electric Blue',
    rarity: 'Common',
    icon: 'ELC',
    iconImg: './assets/ui/aura_electric_blue.png',
    desc: 'Blue electrical surges & crisp sparks',
    primary: 0x38bdf8,
    secondary: 0xe0f2fe,
    swatch: 'linear-gradient(135deg, #0284c7, #38bdf8, #e0f2fe)',
    motion: 'crackle',
    swirlSpeed: 7.5,
    riseSpeed: 1.8,
    starter: true,
    minLevel: 1,
    price: 0,
  },
  {
    id: 'wind',
    name: 'Wind',
    rarity: 'Common',
    icon: 'WND',
    iconImg: './assets/ui/aura_wind.png',
    desc: 'Green swirling currents & breezy trails',
    primary: 0x34d399,
    secondary: 0xa7f3d0,
    swatch: 'linear-gradient(135deg, #059669, #34d399, #a7f3d0)',
    motion: 'swirl',
    swirlSpeed: 9.2,
    riseSpeed: 1.4,
    starter: true,
    minLevel: 1,
    price: 0,
  },
  {
    id: 'frost',
    name: 'Frost',
    rarity: 'Rare',
    icon: 'ICE',
    iconImg: './assets/ui/aura_frost.png',
    desc: 'Icy cyan energy & crystalline bursts',
    primary: 0x22d3ee,
    secondary: 0xecfeff,
    swatch: 'linear-gradient(135deg, #0891b2, #22d3ee, #ecfeff)',
    motion: 'crystal',
    swirlSpeed: 4.5,
    riseSpeed: 1.2,
    starter: false,
    minLevel: 2,
    price: 100,
  },
  {
    id: 'inferno',
    name: 'Inferno',
    rarity: 'Rare',
    icon: 'FIR',
    iconImg: './assets/ui/aura_inferno.png',
    desc: 'Blazing orange-red flames & rising embers',
    primary: 0xf97316,
    secondary: 0xef4444,
    swatch: 'linear-gradient(135deg, #dc2626, #f97316, #fde047)',
    motion: 'flame',
    swirlSpeed: 5.5,
    riseSpeed: 2.6,
    starter: false,
    minLevel: 3,
    price: 150,
  },
  {
    id: 'cosmic',
    name: 'Cosmic',
    rarity: 'Epic',
    icon: 'COS',
    iconImg: './assets/ui/aura_cosmic.png',
    desc: 'Nebula violet energy & floating star accents',
    primary: 0xa855f7,
    secondary: 0xf5d0fe,
    swatch: 'linear-gradient(135deg, #581c87, #a855f7, #f5d0fe)',
    motion: 'orbit',
    swirlSpeed: 3.8,
    riseSpeed: 0.9,
    starter: false,
    minLevel: 4,
    price: 220,
  },
  {
    id: 'golden_champion',
    name: 'Golden Champion',
    rarity: 'Legendary',
    icon: 'GLD',
    iconImg: './assets/ui/aura_golden_champion.png',
    desc: 'Radiant champion gold & premium sparks',
    primary: 0xfacc15,
    secondary: 0xfef9c3,
    swatch: 'linear-gradient(135deg, #b45309, #facc15, #fef9c3)',
    motion: 'radiant',
    swirlSpeed: 6.0,
    riseSpeed: 2.1,
    starter: false,
    minLevel: 5,
    orAchievement: 'first_victory',
    price: 300,
  },
];

export const STARTER_AURAS = AURA_CATALOG.filter((a) => a.starter).map((a) => a.id);

// Verified action-only activation profiles (Idle & ordinary Walking stay hidden!)
export const AURA_ACTIONS = {
  dash:    { duration: 0.42, intensity: 0.90, sparks: 6 },
  dink:    { duration: 0.26, intensity: 0.48, sparks: 2 },
  normal:  { duration: 0.32, intensity: 0.62, sparks: 4 },
  lob:     { duration: 0.36, intensity: 0.58, sparks: 4 },
  power:   { duration: 0.48, intensity: 0.88, sparks: 7 },
  smash:   { duration: 0.58, intensity: 1.05, sparks: 9 },
  perfect: { duration: 0.64, intensity: 1.15, sparks: 10 },
  ulti:    { duration: 0.95, intensity: 1.32, sparks: 14 },
  victory: { duration: 1.25, intensity: 1.10, sparks: 12 },
};

const VALID_AURA_IDS = new Set(AURA_CATALOG.map((a) => a.id));

export function getAuraDef(auraId) {
  if (!auraId) return null;
  return AURA_CATALOG.find((a) => a.id === auraId) || null;
}

export function sanitizeAuraId(auraId) {
  if (!auraId || typeof auraId !== 'string') return null;
  return VALID_AURA_IDS.has(auraId) ? auraId : null;
}
