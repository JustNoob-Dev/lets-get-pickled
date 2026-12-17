// Phase 4.3: Centralized Cosmetic Unlock & Purchase Manager
// Enforces level, achievement, and coin requirements atomically without mutating gameplay stats.

import { ProgressionManager } from './ProgressionManager.js';
import { getUnlockItem } from './UnlockCatalog.js';
import { getAchievementDef } from './AchievementCatalog.js';

export class UnlockManager {
  constructor(profile) {
    this.profile = profile;
  }

  isOwned(category, itemId) {
    return this.profile.ownsCosmetic(category, itemId);
  }

  getItemStatus(category, itemId) {
    const item = getUnlockItem(category, itemId);
    if (!item) {
      return { valid: false, owned: false, meetsRequirement: false, canAfford: false, canUnlock: false, requirementText: 'Unavailable', item: null };
    }

    const owned = this.isOwned(category, item.id);
    const level = ProgressionManager.getLevel(this.profile.data.xp);
    const completedAch = this.profile.data.achievements?.completed || [];

    const meetsLevel = level >= (item.minLevel || 1);
    const meetsOrAch = item.orAchievement ? completedAch.includes(item.orAchievement) : false;
    const meetsReqAch = item.requireAchievement ? completedAch.includes(item.requireAchievement) : true;
    const meetsRequirement = owned || ((meetsLevel || meetsOrAch) && meetsReqAch);

    const price = Math.max(0, Math.floor(item.price || 0));
    const canAfford = this.profile.data.coins >= price;

    let requirementText = 'Starter';
    if (!owned) {
      if (item.orAchievement) {
        const achName = getAchievementDef(item.orAchievement)?.name || item.orAchievement;
        requirementText = `Lvl ${item.minLevel} or "${achName}"`;
      } else if (item.requireAchievement) {
        const achName = getAchievementDef(item.requireAchievement)?.name || item.requireAchievement;
        requirementText = `Requires "${achName}"`;
      } else if ((item.minLevel || 1) > 1) {
        requirementText = `Requires Level ${item.minLevel}`;
      } else {
        requirementText = 'Available';
      }
    }

    return {
      valid: true,
      owned,
      meetsRequirement,
      canAfford,
      canUnlock: !owned && meetsRequirement && canAfford,
      price,
      requirementText,
      item,
    };
  }

  // Atomic 8-step purchase flow (fails safely with zero coin/inventory mutation)
  purchase(category, itemId) {
    // 1. Validate item ID
    const status = this.getItemStatus(category, itemId);
    if (!status.valid) {
      return { ok: false, reason: 'invalid_item' };
    }
    // 2. Check whether already owned
    if (status.owned) {
      return { ok: false, reason: 'already_owned', item: status.item };
    }
    // 3. Validate level / achievement requirements
    if (!status.meetsRequirement) {
      return { ok: false, reason: 'requirement_not_met', requirementText: status.requirementText, item: status.item };
    }
    // 4. Check coin balance (never allow negative balance)
    const price = status.price;
    if (this.profile.data.coins < price || this.profile.data.coins - price < 0) {
      return { ok: false, reason: 'insufficient_coins', price, coins: this.profile.data.coins, item: status.item };
    }
    // 5. Deduct required coins
    this.profile.data.coins = Math.max(0, this.profile.data.coins - price);
    // 6. Add item to appropriate inventory
    this.profile.addCosmetic(category, status.item.id);
    // 7. Persist updated profile
    this.profile.save();
    // 8. Return confirmation for UI
    return {
      ok: true,
      item: status.item,
      pricePaid: price,
      remainingCoins: this.profile.data.coins,
    };
  }
}
