// Phase 4.3: Centralized Cosmetic Unlock Catalog
// References existing cosmetic IDs from PaddleCatalog, CustomizationCatalog & PADDLE_SHOP.
// Competitive fairness rule: All 4 Paddle Types are ALWAYS unlocked from Level 1!

import { PADDLE_SKINS } from '../equipment/PaddleCatalog.js';
import { AURA_CATALOG, STARTER_AURAS } from '../equipment/AuraCatalog.js';
import { OUTFITS, HAIRSTYLES, ACCESSORIES } from '../characters/CustomizationCatalog.js';
import { PADDLE_SHOP } from '../constants.js';

export const UNLOCK_CATEGORIES = [
  { id: 'paddleSkins', label: 'Paddle Skins', icon: 'SKN' },
  { id: 'auras', label: 'Auras', icon: 'AUR' },
  { id: 'outfits', label: 'Outfits', icon: 'OUT' },
  { id: 'hairstyles', label: 'Hairstyles', icon: 'HIR' },
  { id: 'accessories', label: 'Accessories', icon: 'ACC' },
];

export const STARTER_INVENTORY = {
  paddleSkins: ['signature', 'classic'],
  auras: [...STARTER_AURAS],
  outfits: ['classic_barangay'],
  hairstyles: ['short_hair', 'spiky', 'ponytail'],
  accessories: ['headband'],
};

// Unlock rules keyed by `${category}:${itemId}`
const UNLOCK_RULES = {
  // Paddle Skins (Phase 4.2 + legacy shop skins)
  'paddleSkins:signature': { price: 0, minLevel: 1, starter: true },
  'paddleSkins:classic': { price: 0, minLevel: 1, starter: true },
  'paddleSkins:sunset': { price: 120, minLevel: 2 },
  'paddleSkins:ocean': { price: 160, minLevel: 3 },
  'paddleSkins:fiesta': { price: 220, minLevel: 4, orAchievement: 'first_victory' },
  'paddleSkins:wood': { price: 120, minLevel: 1 },
  'paddleSkins:cyber': { price: 150, minLevel: 2 },
  'paddleSkins:gold': { price: 250, minLevel: 3 },
  'paddleSkins:flame': { price: 300, minLevel: 4 },
  'paddleSkins:phantom': { price: 350, minLevel: 5 },

  // Character Outfits
  'outfits:classic_barangay': { price: 0, minLevel: 1, starter: true },
  'outfits:casual_courtwear': { price: 100, minLevel: 2 },
  'outfits:competitive_pro': { price: 180, minLevel: 3 },
  'outfits:fiesta_liga': { price: 260, minLevel: 5 },

  // Hairstyles
  'hairstyles:short_hair': { price: 0, minLevel: 1, starter: true },
  'hairstyles:spiky': { price: 0, minLevel: 1, starter: true },
  'hairstyles:ponytail': { price: 0, minLevel: 1, starter: true },
  'hairstyles:side_part': { price: 80, minLevel: 2 },
  'hairstyles:bob': { price: 90, minLevel: 2 },
  'hairstyles:tied_back': { price: 110, minLevel: 3 },

  // Accessories
  'accessories:headband': { price: 0, minLevel: 1, starter: true },
  'accessories:wristbands': { price: 80, minLevel: 2 },
  'accessories:cap': { price: 120, minLevel: 3 },
  'accessories:sports_glasses': { price: 150, minLevel: 4 },
};

function buildCatalog() {
  const items = [];

  PADDLE_SKINS.forEach((skin) => {
    const rule = UNLOCK_RULES[`paddleSkins:${skin.id}`] || { price: 0, minLevel: 1 };
    items.push({
      category: 'paddleSkins',
      id: skin.id,
      name: skin.label,
      icon: skin.icon,
      previewBg: skin.swatch,
      desc: 'Cosmetic paddle skin',
      ...rule,
    });
  });

  // Include legacy PADDLE_SHOP skins (excluding 'default' which maps to 'classic')
  PADDLE_SHOP.filter((s) => s.id !== 'default').forEach((s) => {
    const rule = UNLOCK_RULES[`paddleSkins:${s.id}`] || { price: s.price, minLevel: 1 };
    items.push({
      category: 'paddleSkins',
      id: s.id,
      name: s.name,
      icon: s.emoji,
      previewBg: s.previewBg,
      desc: s.desc,
      isLegacyShop: true,
      ...rule,
    });
  });

  OUTFITS.forEach((o) => {
    const rule = UNLOCK_RULES[`outfits:${o.id}`] || { price: 0, minLevel: 1 };
    items.push({
      category: 'outfits',
      id: o.id,
      name: o.label,
      icon: 'OUT',
      previewBg: o.swatch,
      desc: 'Character court outfit',
      ...rule,
    });
  });

  HAIRSTYLES.forEach((h) => {
    const rule = UNLOCK_RULES[`hairstyles:${h.id}`] || { price: 0, minLevel: 1 };
    items.push({
      category: 'hairstyles',
      id: h.id,
      name: h.label,
      icon: 'HIR',
      previewBg: '#334155',
      desc: 'Character hairstyle',
      ...rule,
    });
  });

  ACCESSORIES.forEach((a) => {
    const rule = UNLOCK_RULES[`accessories:${a.id}`] || { price: 0, minLevel: 1 };
    items.push({
      category: 'accessories',
      id: a.id,
      name: a.label,
      icon: a.icon,
      previewBg: '#' + a.color.toString(16).padStart(6, '0'),
      desc: 'Character accessory',
      ...rule,
    });
  });

  AURA_CATALOG.forEach((aura) => {
    items.push({
      category: 'auras',
      id: aura.id,
      name: aura.name,
      rarity: aura.rarity,
      icon: aura.icon,
      iconImg: aura.iconImg,
      previewBg: aura.swatch,
      desc: aura.desc,
      price: aura.price,
      minLevel: aura.minLevel,
      orAchievement: aura.orAchievement,
      starter: aura.starter,
    });
  });

  return items;
}

export const UNLOCK_ITEMS = buildCatalog();

export function getUnlockItem(category, id) {
  return UNLOCK_ITEMS.find((item) => item.category === category && item.id === id) || null;
}

export function getUnlockItemsByCategory(category) {
  return UNLOCK_ITEMS.filter((item) => item.category === category);
}
