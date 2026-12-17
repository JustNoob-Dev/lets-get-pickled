// Pure progression & reward calculations
export const ProgressionManager = {
  getLevel(xp) {
    return Math.floor(xp / 100) + 1;
  },

  getXpPercent(xp) {
    return xp % 100;
  },

  getWinRate(wins, losses) {
    const total = wins + losses;
    return total > 0 ? `${Math.round((wins / total) * 100)}%` : '—';
  },

  getRankTitle(trophies) {
    if (trophies >= 500) return 'Liga Legend 🏆';
    if (trophies >= 250) return 'Molino Pro ⭐';
    if (trophies >= 100) return 'Barangay Star';
    if (trophies >= 30) return 'Court Regular';
    return 'Baguhan';
  },

  calculateMatchRewards({ won, tourneyStage, courtId }) {
    if (!won) return { coins: 20, trophies: 0, xp: 15 };
    if (tourneyStage) {
      return {
        coins: tourneyStage.rewardCoins,
        trophies: tourneyStage.rewardTrophies,
        xp: 55,
      };
    }
    return {
      coins: courtId === 'championship' ? 150 : 75,
      trophies: courtId === 'championship' ? 50 : 25,
      xp: 45,
    };
  },
};
