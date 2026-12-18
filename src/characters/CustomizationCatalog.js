// Data-driven Character Customization Catalog (Appearance independent of gameplay stats!)

export const CHARACTER_BASES = [
  { id: 'male', label: 'Male', icon: 'M', hasSkirt: false, eyelashes: false },
  { id: 'female', label: 'Female', icon: 'F', hasSkirt: true, eyelashes: true },
];

export const OUTFITS = [
  {
    id: 'classic_barangay',
    label: 'Classic Barangay',
    shirt: 0xe63946,
    shirtAccent: 0xffd23f,
    shorts: 0x1d3557,
    shoes: 0xf8fafc,
    swatch: '#e63946',
  },
  {
    id: 'casual_courtwear',
    label: 'Casual Courtwear',
    shirt: 0x14b8a6,
    shirtAccent: 0xfef3c7,
    shorts: 0x1e293b,
    shoes: 0xf97316,
    swatch: '#14b8a6',
  },
  {
    id: 'competitive_pro',
    label: 'Competitive Pro',
    shirt: 0x18181b,
    shirtAccent: 0x38bdf8,
    shorts: 0x0f172a,
    shoes: 0x38bdf8,
    swatch: '#0ea5e9',
  },
  {
    id: 'fiesta_liga',
    label: 'Fiesta Liga',
    shirt: 0x1d4ed8,
    shirtAccent: 0xffd23f,
    shorts: 0xdc2626,
    shoes: 0xffd23f,
    swatch: '#1d4ed8',
  },
];

export const HAIRSTYLES = [
  { id: 'short_hair', label: 'Short Hair' },
  { id: 'side_part', label: 'Side Part' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'bob', label: 'Bob Cut' },
  { id: 'tied_back', label: 'Tied Back' },
];

export const ACCESSORIES = [
  { id: 'headband', label: 'Headband', icon: 'HB', color: 0xe63946 },
  { id: 'wristbands', label: 'Wristbands', icon: '⌚', color: 0xffd23f },
  { id: 'cap', label: 'Cap', icon: 'CP', color: 0x1d4ed8 },
  { id: 'sports_glasses', label: 'Court Glasses', icon: 'GL', color: 0x0ea5e9 },
];

export const DEFAULT_CUSTOMIZATION = {
  base: 'male',
  outfit: 'classic_barangay',
  hairstyle: 'spiky',
  accessories: ['headband'],
};

const VALID_BASES = new Set(CHARACTER_BASES.map((b) => b.id));
const VALID_OUTFITS = new Set(OUTFITS.map((o) => o.id));
const VALID_HAIRS = new Set(HAIRSTYLES.map((h) => h.id));
const VALID_ACCESSORIES = new Set(ACCESSORIES.map((a) => a.id));

// Validates any saved or partial customization object safely (never crashes on invalid/missing IDs!)
export function sanitizeCustomization(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CUSTOMIZATION, accessories: [...DEFAULT_CUSTOMIZATION.accessories] };
  }
  const base = VALID_BASES.has(raw.base) ? raw.base : DEFAULT_CUSTOMIZATION.base;
  const outfit = VALID_OUTFITS.has(raw.outfit) ? raw.outfit : DEFAULT_CUSTOMIZATION.outfit;
  const hairstyle = VALID_HAIRS.has(raw.hairstyle) ? raw.hairstyle : DEFAULT_CUSTOMIZATION.hairstyle;
  const rawAcc = Array.isArray(raw.accessories) ? raw.accessories : DEFAULT_CUSTOMIZATION.accessories;
  const accessories = [...new Set(rawAcc.filter((id) => VALID_ACCESSORIES.has(id)))];

  return { base, outfit, hairstyle, accessories };
}

export function randomizeCustomization() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const acc = ACCESSORIES.filter(() => Math.random() < 0.45).map((a) => a.id);
  return {
    base: pick(CHARACTER_BASES).id,
    outfit: pick(OUTFITS).id,
    hairstyle: pick(HAIRSTYLES).id,
    accessories: acc,
  };
}
