import { SaveManager } from './SaveManager.js';
import { DEFAULT_CUSTOMIZATION, sanitizeCustomization } from '../characters/CustomizationCatalog.js';

const PROFILE_KEY = 'brgy_pickleball_profile';
const NAME_KEY = 'brgy_pickleball_name';
const SCHEMA_VERSION = 2;

export class ProfileManager {
  constructor() {
    const raw = SaveManager.loadJSON(PROFILE_KEY, null);
    this.data = this._migrate(raw);
    this.customName = SaveManager.loadString(NAME_KEY, '');
    // Persist cleanly if freshly created or migrated from v1
    if (!raw || raw.version !== SCHEMA_VERSION) {
      this.save();
    }
  }

  // Migration-safe loader: preserves all existing stats, coins, paddles & audio settings
  _migrate(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const equippedPaddle = typeof src.equippedPaddle === 'string' ? src.equippedPaddle : 'default';
    return {
      version: SCHEMA_VERSION,
      wins: Number.isFinite(src.wins) ? src.wins : 0,
      losses: Number.isFinite(src.losses) ? src.losses : 0,
      trophies: Number.isFinite(src.trophies) ? src.trophies : 0,
      coins: Number.isFinite(src.coins) ? src.coins : 250,
      xp: Number.isFinite(src.xp) ? src.xp : 35,
      lastClaimDate: typeof src.lastClaimDate === 'string' ? src.lastClaimDate : '',
      ownedPaddles: Array.isArray(src.ownedPaddles) && src.ownedPaddles.length > 0 ? src.ownedPaddles : ['default'],
      equippedPaddle,
      // Phase 4.1: Modular Character Appearance (independent of gameplay stats!)
      character: sanitizeCustomization(src.character),
      useCustomAppearance: Boolean(src.useCustomAppearance),
      // Reserved Phase 4.2 equipment slot (independent of character appearance!)
      equipment: {
        paddleType: src.equipment?.paddleType || 'balanced',
        paddleSkin: src.equipment?.paddleSkin || equippedPaddle,
      },
    };
  }

  save() {
    SaveManager.saveJSON(PROFILE_KEY, this.data);
  }

  setCustomName(name) {
    this.customName = name.trim();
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

  recordMatch(won, rewards) {
    if (won) this.data.wins++;
    else this.data.losses++;
    this.data.coins += rewards.coins;
    this.data.trophies += rewards.trophies;
    this.data.xp += rewards.xp;
    this.save();
  }

  canClaimDaily() {
    const today = new Date().toISOString().slice(0, 10);
    return this.data.lastClaimDate !== today;
  }

  claimDaily() {
    if (!this.canClaimDaily()) return false;
    this.data.lastClaimDate = new Date().toISOString().slice(0, 10);
    this.data.coins += 100;
    this.data.trophies += 15;
    this.data.xp += 25;
    this.save();
    return true;
  }

  ownsPaddle(paddleId) {
    return this.data.ownedPaddles.includes(paddleId);
  }

  equipPaddle(paddleId) {
    if (!this.ownsPaddle(paddleId)) return false;
    this.data.equippedPaddle = paddleId;
    this.data.equipment.paddleSkin = paddleId;
    this.save();
    return true;
  }

  buyAndEquipPaddle(paddle) {
    if (this.ownsPaddle(paddle.id)) {
      this.equipPaddle(paddle.id);
      return 'equipped';
    }
    if (this.data.coins < paddle.price) return 'insufficient';
    this.data.coins -= paddle.price;
    this.data.ownedPaddles.push(paddle.id);
    this.data.equippedPaddle = paddle.id;
    this.data.equipment.paddleSkin = paddle.id;
    this.save();
    return 'purchased';
  }
}
