import { SaveManager } from './SaveManager.js';
import { DEFAULT_CUSTOMIZATION, sanitizeCustomization } from '../characters/CustomizationCatalog.js';
import { DEFAULT_EQUIPMENT, sanitizeEquipment } from '../equipment/PaddleCatalog.js';
import { STARTER_INVENTORY, getUnlockItem } from './UnlockCatalog.js';
import { STARTER_AURAS, sanitizeAuraId } from '../equipment/AuraCatalog.js';
import { getAchievementDef } from './AchievementCatalog.js';
import { ProgressionManager } from './ProgressionManager.js';

const PROFILE_KEY = 'brgy_pickleball_profile';
const NAME_KEY = 'brgy_pickleball_name';
const SCHEMA_VERSION = 4;
const MAX_PROCESSED_MATCHES = 50;

function uniqueValid(list, validator) {
  const arr = Array.isArray(list) ? list : [];
  return [...new Set(arr.filter((id) => typeof id === 'string' && (!validator || validator(id))))];
}

export class ProfileManager {
  constructor() {
    const raw = SaveManager.loadJSON(PROFILE_KEY, null);
    this.data = this._migrate(raw);
    this.customName = SaveManager.loadString(NAME_KEY, '');
    if (!raw || raw.version !== SCHEMA_VERSION) {
      this.save();
    }
  }

  // Migration-safe loader (v1/v2/v3 -> v4): preserves all existing stats, coins, XP,
  // character customization, equipment, previously owned cosmetics & audio settings.
  _migrate(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const equippedPaddle = typeof src.equippedPaddle === 'string' ? src.equippedPaddle : 'default';
    const rawOwned = Array.isArray(src.ownedPaddles) && src.ownedPaddles.length > 0 ? src.ownedPaddles : ['default'];
    const ownedPaddles = [...new Set(rawOwned.filter((id) => typeof id === 'string' && id.length > 0))];
    if (!ownedPaddles.includes('default')) ownedPaddles.unshift('default');

    const character = sanitizeCustomization(src.character);
    const useCustomAppearance = Boolean(src.useCustomAppearance);

    const rawEquip = src.equipment && typeof src.equipment === 'object'
      ? src.equipment
      : { paddleType: DEFAULT_EQUIPMENT.paddleType, paddleSkin: equippedPaddle === 'default' ? 'signature' : equippedPaddle };
    const equipment = sanitizeEquipment(rawEquip);

    // Phase 4.3: Build migration-safe cosmetic inventory (never removes previously owned or equipped items!)
    const rawInv = src.inventory && typeof src.inventory === 'object' ? src.inventory : {};
    const legacySkins = ownedPaddles.map((id) => (id === 'default' ? 'classic' : id));
    const paddleSkins = uniqueValid(
      [...STARTER_INVENTORY.paddleSkins, ...legacySkins, equipment.paddleSkin, ...(rawInv.paddleSkins || [])],
      (id) => Boolean(getUnlockItem('paddleSkins', id))
    );
    const outfits = uniqueValid(
      [...STARTER_INVENTORY.outfits, character.outfit, ...(rawInv.outfits || [])],
      (id) => Boolean(getUnlockItem('outfits', id))
    );
    const hairstyles = uniqueValid(
      [...STARTER_INVENTORY.hairstyles, character.hairstyle, ...(rawInv.hairstyles || [])],
      (id) => Boolean(getUnlockItem('hairstyles', id))
    );
    const accessories = uniqueValid(
      [...STARTER_INVENTORY.accessories, ...character.accessories, ...(rawInv.accessories || [])],
      (id) => Boolean(getUnlockItem('accessories', id))
    );
    // Phase 4.5: Backward-compatible cosmetic Auras (ownedAuras + equippedAura)
    const equippedAura = sanitizeAuraId(src.equippedAura);
    const ownedAuras = uniqueValid(
      [...STARTER_AURAS, ...(Array.isArray(src.ownedAuras) ? src.ownedAuras : []), ...(rawInv.auras || []), ...(equippedAura ? [equippedAura] : [])],
      (id) => Boolean(sanitizeAuraId(id))
    );

    const rawStats = src.matchStats && typeof src.matchStats === 'object' ? src.matchStats : {};
    const matchStats = {
      winStreak: Number.isFinite(rawStats.winStreak) && rawStats.winStreak >= 0 ? Math.floor(rawStats.winStreak) : 0,
      bestWinStreak: Number.isFinite(rawStats.bestWinStreak) && rawStats.bestWinStreak >= 0 ? Math.floor(rawStats.bestWinStreak) : 0,
      bestRally: Number.isFinite(rawStats.bestRally) && rawStats.bestRally >= 0 ? Math.floor(rawStats.bestRally) : 0,
      totalPowerShots: Number.isFinite(rawStats.totalPowerShots) && rawStats.totalPowerShots >= 0 ? Math.floor(rawStats.totalPowerShots) : 0,
      netCordWins: Number.isFinite(rawStats.netCordWins) && rawStats.netCordWins >= 0 ? Math.floor(rawStats.netCordWins) : 0,
    };

    const rawAch = src.achievements && typeof src.achievements === 'object' ? src.achievements : {};
    const completedAch = uniqueValid(rawAch.completed, (id) => Boolean(getAchievementDef(id)));
    const claimedAch = uniqueValid(rawAch.claimed, (id) => Boolean(getAchievementDef(id)));

    const processedMatchIds = uniqueValid(src.processedMatchIds).slice(-MAX_PROCESSED_MATCHES);

    const wins = Number.isFinite(src.wins) && src.wins >= 0 ? Math.floor(src.wins) : 0;
    const losses = Number.isFinite(src.losses) && src.losses >= 0 ? Math.floor(src.losses) : 0;

    // Phase 4.4: Backward-compatible onboarding state (returning players with match history are NOT interrupted)
    const rawOnb = src.onboarding && typeof src.onboarding === 'object' ? src.onboarding : null;
    const onboarding = {
      completed: rawOnb ? Boolean(rawOnb.completed) : (wins + losses > 0),
      skipped: rawOnb ? Boolean(rawOnb.skipped) : false,
      version: 1,
    };

    return {
      version: SCHEMA_VERSION,
      wins,
      losses,
      trophies: Number.isFinite(src.trophies) && src.trophies >= 0 ? Math.floor(src.trophies) : 0,
      coins: Number.isFinite(src.coins) && src.coins >= 0 ? Math.floor(src.coins) : 250,
      xp: Number.isFinite(src.xp) && src.xp >= 0 ? Math.floor(src.xp) : 35,
      lastClaimDate: typeof src.lastClaimDate === 'string' ? src.lastClaimDate : '',
      ownedPaddles,
      equippedPaddle,
      character,
      useCustomAppearance,
      equipment,
      inventory: { paddleSkins, outfits, hairstyles, accessories, auras: ownedAuras },
      ownedAuras,
      equippedAura,
      matchStats,
      achievements: { completed: completedAch, claimed: claimedAch },
      processedMatchIds,
      onboarding,
    };
  }

  save() {
    SaveManager.saveJSON(PROFILE_KEY, this.data);
  }

  setCustomName(name) {
    this.customName = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    SaveManager.saveString(NAME_KEY, this.customName);
  }

  getCharacterCustomization() {
    return sanitizeCustomization(this.data.character);
  }

  setCharacterCustomization(custom, enabled = true) {
    this.data.character = sanitizeCustomization(custom);
    this.data.useCustomAppearance = Boolean(enabled);
    this.save();
  }

  resetCharacterCustomization() {
    this.data.character = sanitizeCustomization(DEFAULT_CUSTOMIZATION);
    this.data.useCustomAppearance = true;
    this.save();
    return this.getCharacterCustomization();
  }

  getEquipment() {
    return sanitizeEquipment(this.data.equipment);
  }

  setEquipment(equipment) {
    this.data.equipment = sanitizeEquipment(equipment);
    this.save();
    return this.getEquipment();
  }

  setPaddleType(paddleType) {
    this.data.equipment = sanitizeEquipment({ ...this.data.equipment, paddleType });
    this.save();
    return this.getEquipment();
  }

  setPaddleSkin(paddleSkin) {
    this.data.equipment = sanitizeEquipment({ ...this.data.equipment, paddleSkin });
    this.save();
    return this.getEquipment();
  }

  hasProcessedMatch(matchId) {
    return Boolean(matchId) && this.data.processedMatchIds.includes(matchId);
  }

  markMatchProcessed(matchId) {
    if (!matchId || this.data.processedMatchIds.includes(matchId)) return;
    this.data.processedMatchIds.push(matchId);
    if (this.data.processedMatchIds.length > MAX_PROCESSED_MATCHES) {
      this.data.processedMatchIds = this.data.processedMatchIds.slice(-MAX_PROCESSED_MATCHES);
    }
  }

  ownsCosmetic(category, itemId) {
    const normalized = category === 'paddleSkins' && itemId === 'default' ? 'classic' : itemId;
    const list = this.data.inventory?.[category];
    return Array.isArray(list) && list.includes(normalized);
  }

  addCosmetic(category, itemId) {
    const normalized = category === 'paddleSkins' && itemId === 'default' ? 'classic' : itemId;
    if (!this.data.inventory[category]) this.data.inventory[category] = [];
    if (!this.data.inventory[category].includes(normalized)) {
      this.data.inventory[category].push(normalized);
    }
    // Mirror legacy paddle skins into ownedPaddles & auras into ownedAuras
    if (category === 'paddleSkins' && !this.data.ownedPaddles.includes(normalized)) {
      this.data.ownedPaddles.push(normalized);
    }
    if (category === 'auras' && !this.data.ownedAuras.includes(normalized)) {
      this.data.ownedAuras.push(normalized);
    }
  }

  ownsAura(auraId) {
    const clean = sanitizeAuraId(auraId);
    if (!clean) return false;
    return this.ownsCosmetic('auras', clean) || (Array.isArray(this.data.ownedAuras) && this.data.ownedAuras.includes(clean));
  }

  getEquippedAura() {
    const clean = sanitizeAuraId(this.data.equippedAura);
    return clean && this.ownsAura(clean) ? clean : null;
  }

  setEquippedAura(auraId) {
    if (!auraId) {
      this.data.equippedAura = null;
      this.save();
      return null;
    }
    const clean = sanitizeAuraId(auraId);
    if (!clean || !this.ownsAura(clean)) return this.getEquippedAura();
    this.data.equippedAura = clean;
    this.save();
    return clean;
  }

  canClaimDaily(date = new Date()) {
    const today = ProgressionManager.getLocalDateKey(date);
    const last = this.data.lastClaimDate;
    return !(typeof last === 'string' && last.length === 10 && last >= today);
  }

  shouldShowOnboarding() {
    return !this.data.onboarding?.completed;
  }

  markOnboardingCompleted(skipped = false) {
    this.data.onboarding = {
      completed: true,
      skipped: Boolean(skipped),
      version: 1,
    };
    this.save();
  }

  // Legacy helpers preserved for compatibility (delegate skin equip safely)
  ownsPaddle(paddleId) {
    const skinId = paddleId === 'default' ? 'classic' : paddleId;
    return this.ownsCosmetic('paddleSkins', skinId) || this.data.ownedPaddles.includes(paddleId);
  }

  equipPaddle(paddleId) {
    if (!this.ownsPaddle(paddleId)) return false;
    this.data.equippedPaddle = paddleId;
    this.data.equipment = sanitizeEquipment({
      ...this.data.equipment,
      paddleSkin: paddleId === 'default' ? 'classic' : paddleId,
    });
    this.save();
    return true;
  }
}
