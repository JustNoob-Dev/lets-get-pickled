// Phase 4.3: Data-driven Achievement Catalog (12 one-time milestones)
// All progress derives from confirmed gameplay & match-completion events, never UI animations.

export const ACHIEVEMENTS = [
  // Match Milestones
  {
    id: 'first_match',
    name: 'First Match',
    description: 'Complete your first pickleball match.',
    category: 'match',
    metric: 'matchesPlayed',
    target: 1,
    reward: { xp: 30, coins: 50 },
  },
  {
    id: 'regular_player',
    name: 'Regular Player',
    description: 'Complete 10 matches.',
    category: 'match',
    metric: 'matchesPlayed',
    target: 10,
    reward: { xp: 60, coins: 100 },
  },
  {
    id: 'dedicated_player',
    name: 'Dedicated Player',
    description: 'Complete 50 matches.',
    category: 'match',
    metric: 'matchesPlayed',
    target: 50,
    reward: { xp: 120, coins: 200 },
  },
  {
    id: 'veteran_player',
    name: 'Veteran Player',
    description: 'Complete 100 matches.',
    category: 'match',
    metric: 'matchesPlayed',
    target: 100,
    reward: { xp: 200, coins: 350 },
  },

  // Victory Milestones
  {
    id: 'first_victory',
    name: 'First Victory',
    description: 'Win your first match.',
    category: 'victory',
    metric: 'wins',
    target: 1,
    reward: { xp: 40, coins: 60 },
  },
  {
    id: 'winning_streak',
    name: 'Winning Streak',
    description: 'Win 3 consecutive matches.',
    category: 'victory',
    metric: 'bestWinStreak',
    target: 3,
    reward: { xp: 80, coins: 120 },
  },
  {
    id: 'competitor',
    name: 'Competitor',
    description: 'Win 10 total matches.',
    category: 'victory',
    metric: 'wins',
    target: 10,
    reward: { xp: 100, coins: 180 },
  },
  {
    id: 'champion',
    name: 'Champion',
    description: 'Win 25 total matches.',
    category: 'victory',
    metric: 'wins',
    target: 25,
    reward: { xp: 180, coins: 300 },
  },

  // Gameplay Milestones (confirmed gameplay events)
  {
    id: 'rally_starter',
    name: 'Rally Starter',
    description: 'Reach a rally of at least 5 hits in a match.',
    category: 'gameplay',
    metric: 'bestRally',
    target: 5,
    reward: { xp: 30, coins: 45 },
  },
  {
    id: 'long_rally',
    name: 'Long Rally',
    description: 'Reach a rally of at least 10 hits in a match.',
    category: 'gameplay',
    metric: 'bestRally',
    target: 10,
    reward: { xp: 70, coins: 110 },
  },
  {
    id: 'power_player',
    name: 'Power Player',
    description: 'Land 5 power drives or smashes across matches.',
    category: 'gameplay',
    metric: 'totalPowerShots',
    target: 5,
    reward: { xp: 50, coins: 80 },
  },
  {
    id: 'net_specialist',
    name: 'Net Specialist',
    description: 'Win a point following a net-cord event.',
    category: 'gameplay',
    metric: 'netCordWins',
    target: 1,
    reward: { xp: 60, coins: 100 },
  },
];

export function getAchievementDef(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}
