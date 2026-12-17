// Centralized XP, Level & Rank calculations (single authoritative lifetime XP value)
export const ProgressionManager = {
  // XP required to advance from Level L to Level L+1: 100 + (L - 1) * 35
  getXpForNextLevel(level) {
    const safeLevel = Math.max(1, Math.floor(level));
    return 100 + (safeLevel - 1) * 35;
  },

  // Derive complete level progress from authoritative lifetime XP
  getLevelInfo(totalXp) {
    const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
    let level = 1;
    let remaining = safeXp;
    let xpNeeded = this.getXpForNextLevel(level);

    while (remaining >= xpNeeded) {
      remaining -= xpNeeded;
      level += 1;
      xpNeeded = this.getXpForNextLevel(level);
    }

    const progressPercent = Math.min(100, Math.round((remaining / xpNeeded) * 100));
    return {
      level,
      totalXp: safeXp,
      xpInLevel: remaining,
      xpForNextLevel: xpNeeded,
      xpRemaining: xpNeeded - remaining,
      progressPercent,
    };
  },

  getLevel(xp) {
    return this.getLevelInfo(xp).level;
  },

  getXpPercent(xp) {
    return this.getLevelInfo(xp).progressPercent;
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
    return 'Rookie';
  },

  // Local calendar date key (YYYY-MM-DD) for consistent one-per-day rewards
  getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },
};
