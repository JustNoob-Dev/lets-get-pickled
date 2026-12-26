// Phase 4.2: Data-driven Paddle Equipment Catalog
// Keeps Paddle Type (gameplay trade-offs) strictly independent from Paddle Skin (cosmetics only)
// and independent from Character Appearance!

export const PADDLE_TYPES = [
  {
    id: 'balanced',
    label: 'Balanced',
    icon: 'BAL',
    tagline: 'All-around court control',
    strength: 'Consistent pace & recovery',
    tradeoff: 'No extreme bonus',
    modifiers: {
      powerScale: 1.00,
      aimJitterScale: 1.00,
      recoveryScale: 1.00,
    },
  },
  {
    id: 'control',
    label: 'Control',
    icon: 'CTR',
    tagline: 'Precision & soft touch',
    strength: '+38% aim stability',
    tradeoff: '-6% max drive power',
    modifiers: {
      powerScale: 0.94,
      aimJitterScale: 0.62,
      recoveryScale: 0.98,
    },
  },
  {
    id: 'power',
    label: 'Power',
    icon: 'PWR',
    tagline: 'Heavy attacking drives',
    strength: '+7% drive & smash pace',
    tradeoff: 'Slower swing recovery',
    modifiers: {
      powerScale: 1.07,
      aimJitterScale: 1.18,
      recoveryScale: 1.18,
    },
  },
  {
    id: 'speed',
    label: 'Speed',
    icon: 'SPD',
    tagline: 'Fast net exchanges',
    strength: '+20% faster recovery',
    tradeoff: '-5% shot power',
    modifiers: {
      powerScale: 0.95,
      aimJitterScale: 0.95,
      recoveryScale: 0.80,
    },
  },
];

// Cosmetic-only Paddle Skins (identical dimensions, hitbox, and gameplay stats!)
export const PADDLE_SKINS = [
  {
    id: 'signature',
    label: 'Hero Signature',
    icon: 'SIG',
    color: null, // Uses each hero's sprite-sheet signature paddle palette
    accent: null,
    trim: null,
    grip: 0x1f2937,
    emissive: 0x000000,
    swatch: 'conic-gradient(#facc15, #2563eb, #ef4444, #22c55e, #facc15)',
  },
  {
    id: 'classic',
    label: 'Classic',
    icon: 'CLS',
    color: 0x2563eb,
    accent: 0xf8fafc,
    trim: 0x1e293b,
    grip: 0x0f172a,
    emissive: 0x000000,
    swatch: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 60%, #f8fafc 100%)',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    icon: 'SUN',
    color: 0xf97316,
    accent: 0xfef08a,
    trim: 0x991b1b,
    grip: 0x450a0a,
    emissive: 0x431407,
    swatch: 'linear-gradient(135deg, #ef4444 0%, #f97316 55%, #fde047 100%)',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    icon: 'BAY',
    color: 0x06b6d4,
    accent: 0xe0f2fe,
    trim: 0x0369a1,
    grip: 0x0c4a6e,
    emissive: 0x083344,
    swatch: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 55%, #67e8f9 100%)',
  },
  {
    id: 'fiesta',
    label: 'Fiesta',
    icon: 'FST',
    color: 0xe63946,
    accent: 0xffd23f,
    trim: 0x1d4ed8,
    grip: 0x1e293b,
    emissive: 0x3b0764,
    swatch: 'linear-gradient(135deg, #e63946 0%, #ffd23f 50%, #1d4ed8 100%)',
  },
];

export const DEFAULT_EQUIPMENT = {
  paddleType: 'balanced',
  paddleSkin: 'signature',
};

const VALID_TYPES = new Set(PADDLE_TYPES.map((t) => t.id));
const VALID_SKINS = new Set(PADDLE_SKINS.map((s) => s.id));
const LEGACY_SHOP_SKIN_IDS = new Set(['wood', 'cyber', 'gold', 'flame', 'phantom']);

export function getPaddleTypeDef(typeId) {
  return PADDLE_TYPES.find((t) => t.id === typeId) || PADDLE_TYPES[0];
}

export function getPaddleModifiers(equipment) {
  const def = getPaddleTypeDef(equipment?.paddleType);
  return def.modifiers;
}

export function getPaddleSkinDef(skinId, legacyShopList = null) {
  const normalized = !skinId || skinId === 'default' ? 'signature' : skinId;
  const catalogSkin = PADDLE_SKINS.find((s) => s.id === normalized);
  if (catalogSkin) return catalogSkin;

  if (legacyShopList) {
    const shopSkin = legacyShopList.find((s) => s.id === normalized);
    if (shopSkin && shopSkin.color != null) {
      return {
        id: shopSkin.id,
        label: shopSkin.name,
        color: shopSkin.color,
        accent: shopSkin.trim || 0xf8fafc,
        trim: shopSkin.trim || 0x1e293b,
        grip: 0x1e293b,
        emissive: shopSkin.emissive || 0x000000,
      };
    }
  }
  return PADDLE_SKINS[0];
}

// Resolves final 3D paddle colors: Hero Signature by default, overridden when a shop skin is equipped.
export function resolvePaddleColors(heroProfile, paddleSkin) {
  const useSignature = !paddleSkin || paddleSkin.id === 'signature' || paddleSkin.color == null;
  if (useSignature) {
    return {
      faceColor: heroProfile?.paddle ?? 0x475569,
      rimColor: heroProfile?.paddleRim ?? 0x1f2937,
      gripColor: 0x1f2937,
      accentColor: null,
      emissive: 0x000000,
      isSignature: true,
    };
  }
  return {
    faceColor: paddleSkin.color,
    rimColor: paddleSkin.trim ?? 0x1e293b,
    gripColor: paddleSkin.grip ?? 0x1f2937,
    accentColor: paddleSkin.accent ?? null,
    emissive: paddleSkin.emissive || 0x000000,
    isSignature: false,
  };
}

export function sanitizeEquipment(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_EQUIPMENT };
  }
  const paddleType = VALID_TYPES.has(raw.paddleType) ? raw.paddleType : DEFAULT_EQUIPMENT.paddleType;
  const rawSkin = !raw.paddleSkin || raw.paddleSkin === 'default' ? 'signature' : raw.paddleSkin;
  const paddleSkin =
    VALID_SKINS.has(rawSkin) || LEGACY_SHOP_SKIN_IDS.has(rawSkin)
      ? rawSkin
      : DEFAULT_EQUIPMENT.paddleSkin;
  return { paddleType, paddleSkin };
}

// Configurable preset AI loadouts based on character personality style (signature paddle visuals)
const AI_STYLE_LOADOUTS = {
  smasher: { paddleType: 'power', paddleSkin: 'signature' },
  dinker: { paddleType: 'control', paddleSkin: 'signature' },
  rusher: { paddleType: 'speed', paddleSkin: 'signature' },
  angler: { paddleType: 'balanced', paddleSkin: 'signature' },
};

export function getDefaultAIEquipment(profile) {
  const preset = AI_STYLE_LOADOUTS[profile?.style] || DEFAULT_EQUIPMENT;
  return sanitizeEquipment(preset);
}
