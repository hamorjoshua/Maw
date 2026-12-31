// Habit intensity is an option per diner, never global mutable state.
// Each coefficient is in glory units. Search effort is independent of taste.
export const taste = {
  glutton: { perBite: 3.8 },
  gourmand: { perSeasonedBite: 3.2 },
  gullet: { perBone: 0.9 },
  miser: { perBone: 2.2, spendingCost: 2 },
  jester: { perSpoiledBite: 2.3, trickBonus: 1.2 },
  chamberlain: { reserveBonus: 1.8, saveTechnique: 2.2 },
} as const
