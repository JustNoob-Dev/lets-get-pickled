// Phase 4.3: Centralized RewardManager
// Single authority for XP, coins, trophies, level-up bonuses, daily rewards & one-time achievements.
// Match reward processing is strictly idempotent by matchId and persisted to prevent duplication.

import { ProgressionManager } from './ProgressionManager.js';
import { ACHIEVEMENTS } from './AchievementCatalog.js';

export const REWARD_CONFIG = {
  participationXp: 25,
  participationCoins: 25,
  winXp: 30,
  winCoins: 45,
  winTrophies: 25,
  championshipWinTrophies: 50,
  tournamentWinXp: 15,
  tournamentStageBonusCoins: [30, 50, 120],
  rallyMilestoneThreshold: 8,
  rallyMilestoneXp: 10,
  rallyMilestoneCoins: 10,
  levelUpBonusCoins: 40,
  dailyXp: 30,
  dailyCoins: 100,
  dailyTrophies: 15,
};

export class RewardManager {
  constructor(profile) {
    this.profile = profile;
  }

  _safeInt(n) {
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  getAchievementMetrics() {
    const d = this.profile.data;
    const s = d.matchStats;
    return {
      matchesPlayed: d.wins + d.losses,
      wins: d.wins,
      bestWinStreak: s.bestWinStreak,
      bestRally: s.bestRally,
      totalPowerShots: s.totalPowerShots,
      netCordWins: s.netCordWins,
    };
  }

  getAchievementList() {
    const metrics = this.getAchievementMetrics();
    const completedSet = new Set(this.profile.data.achievements.completed);
    return ACHIEVEMENTS.map((def) => {
      const current = Math.min(def.target, metrics[def.metric] || 0);
      const completed = completedSet.has(def.id);
      return {
        ...def,
        current: completed ? def.target : current,
        completed,
      };
    });
  }

  // Idempotent, once-per-match reward & achievement processor
  processMatchCompletion({
    matchId,
    won,
    maxRally = 0,
    powerShots = 0,
    netCordWins = 0,
    tourneyStage = null,
    tourneyRoundIdx = -1,
    courtId = 'molino2',
  }) {
    const cleanMatchId = typeof matchId === 'string' ? matchId.trim() : '';
    if (!cleanMatchId || this.profile.hasProcessedMatch(cleanMatchId)) {
      return {
        alreadyProcessed: true,
        matchId: cleanMatchId,
        xpEarned: 0,
        coinsEarned: 0,
        trophiesEarned: 0,
        levelBefore: ProgressionManager.getLevel(this.profile.data.xp),
        levelAfter: ProgressionManager.getLevel(this.profile.data.xp),
        levelUps: 0,
        levelUpCoins: 0,
        rallyBonusEarned: false,
        unlockedAchievements: [],
        levelInfo: ProgressionManager.getLevelInfo(this.profile.data.xp),
      };
    }

    const d = this.profile.data;
    const s = d.matchStats;
    const levelBefore = ProgressionManager.getLevel(d.xp);

    // 1. Mark match processed immediately (persisted at end of atomic update)
    this.profile.markMatchProcessed(cleanMatchId);

    // 2. Update confirmed match stats (win streak resets on loss!)
    if (won) {
      d.wins += 1;
      s.winStreak += 1;
      s.bestWinStreak = Math.max(s.bestWinStreak, s.winStreak);
    } else {
      d.losses += 1;
      s.winStreak = 0;
    }
    s.bestRally = Math.max(s.bestRally, this._safeInt(maxRally));
    s.totalPowerShots += this._safeInt(powerShots);
    s.netCordWins += this._safeInt(netCordWins);

    // 3. Base match XP, coins & trophies
    let xpEarned = REWARD_CONFIG.participationXp;
    let coinsEarned = REWARD_CONFIG.participationCoins;
    let trophiesEarned = 0;

    if (won) {
      xpEarned += REWARD_CONFIG.winXp;
      coinsEarned += REWARD_CONFIG.winCoins;
      if (tourneyStage) {
        xpEarned += REWARD_CONFIG.tournamentWinXp;
        coinsEarned += REWARD_CONFIG.tournamentStageBonusCoins[tourneyRoundIdx] || 30;
        trophiesEarned += this._safeInt(tourneyStage.rewardTrophies);
      } else {
        trophiesEarned += courtId === 'championship'
          ? REWARD_CONFIG.championshipWinTrophies
          : REWARD_CONFIG.winTrophies;
      }
    }

    // 4. Rally milestone bonus — strictly ONCE per match when maxRally >= 8
    const rallyBonusEarned = this._safeInt(maxRally) >= REWARD_CONFIG.rallyMilestoneThreshold;
    if (rallyBonusEarned) {
      xpEarned += REWARD_CONFIG.rallyMilestoneXp;
      coinsEarned += REWARD_CONFIG.rallyMilestoneCoins;
    }

    // 5. Evaluate achievements against confirmed lifetime metrics (one-time payouts only!)
    const metrics = this.getAchievementMetrics();
    const unlockedAchievements = [];
    for (const ach of ACHIEVEMENTS) {
      if (d.achievements.claimed.includes(ach.id)) continue;
      const val = metrics[ach.metric] || 0;
      if (val >= ach.target) {
        if (!d.achievements.completed.includes(ach.id)) {
          d.achievements.completed.push(ach.id);
        }
        d.achievements.claimed.push(ach.id);
        xpEarned += this._safeInt(ach.reward.xp);
        coinsEarned += this._safeInt(ach.reward.coins);
        unlockedAchievements.push(ach);
      }
    }

    // 6. Apply XP & detect single or multi-level jumps
    d.xp = Math.max(0, d.xp + this._safeInt(xpEarned));
    const levelInfo = ProgressionManager.getLevelInfo(d.xp);
    const levelAfter = levelInfo.level;
    const levelUps = Math.max(0, levelAfter - levelBefore);
    const levelUpCoins = levelUps * REWARD_CONFIG.levelUpBonusCoins;

    coinsEarned += levelUpCoins;
    d.coins = Math.max(0, d.coins + this._safeInt(coinsEarned));
    d.trophies = Math.max(0, d.trophies + this._safeInt(trophiesEarned));

    // 7. Persist atomically
    this.profile.save();

    return {
      alreadyProcessed: false,
      matchId: cleanMatchId,
      xpEarned,
      coinsEarned,
      trophiesEarned,
      levelBefore,
      levelAfter,
      levelUps,
      levelUpCoins,
      rallyBonusEarned,
      unlockedAchievements,
      levelInfo,
    };
  }

  // Local calendar date daily reward (strictly once per local calendar day, resistant to clock rollback)
  claimDailyReward(date = new Date()) {
    const todayKey = ProgressionManager.getLocalDateKey(date);
    const last = this.profile.data.lastClaimDate;
    if (typeof last === 'string' && last.length === 10 && last >= todayKey) {
      return {
        claimed: false,
        reason: last > todayKey ? 'clock_rollback' : 'already_claimed',
        todayKey,
        levelInfo: ProgressionManager.getLevelInfo(this.profile.data.xp),
      };
    }

    const d = this.profile.data;
    const levelBefore = ProgressionManager.getLevel(d.xp);

    d.lastClaimDate = todayKey;
    d.xp = Math.max(0, d.xp + REWARD_CONFIG.dailyXp);
    const levelInfo = ProgressionManager.getLevelInfo(d.xp);
    const levelUps = Math.max(0, levelInfo.level - levelBefore);
    const levelUpCoins = levelUps * REWARD_CONFIG.levelUpBonusCoins;

    const totalCoins = REWARD_CONFIG.dailyCoins + levelUpCoins;
    d.coins = Math.max(0, d.coins + totalCoins);
    d.trophies = Math.max(0, d.trophies + REWARD_CONFIG.dailyTrophies);

    this.profile.save();

    return {
      claimed: true,
      todayKey,
      xpEarned: REWARD_CONFIG.dailyXp,
      coinsEarned: totalCoins,
      trophiesEarned: REWARD_CONFIG.dailyTrophies,
      levelUps,
      levelUpCoins,
      levelInfo,
    };
  }
}
