import type { ResolvedUserCard } from "./types.js";
import type { SpendCategory } from "@rewardwise/shared";

export interface CategorySpendOnCard {
  userCardId: string;
  category: SpendCategory;
  spend: number;
}

export interface MissedOpportunity {
  category: SpendCategory;
  actualCardName: string;
  optimalCardName: string;
  spendAmount: number;
  missedValue: number;
  period: "30d" | "90d";
}

/**
 * Find top missed reward opportunities by comparing actual card usage
 * per category against the optimal card from the user's set.
 */
export function findMissedOpportunities(
  cards: ResolvedUserCard[],
  spendByCardAndCategory: CategorySpendOnCard[],
  period: "30d" | "90d",
  limit = 3,
): MissedOpportunity[] {
  const opportunities: MissedOpportunity[] = [];

  // Group spend by category
  const byCategory = new Map<SpendCategory, CategorySpendOnCard[]>();
  for (const entry of spendByCardAndCategory) {
    const existing = byCategory.get(entry.category) ?? [];
    existing.push(entry);
    byCategory.set(entry.category, existing);
  }

  for (const [category, entries] of byCategory) {
    for (const entry of entries) {
      const actualCard = cards.find((c) => c.userCardId === entry.userCardId);
      if (!actualCard) continue;

      const actualRate =
        actualCard.multipliers.find((m) => m.category === category)?.multiplier ??
        actualCard.baseMultiplier;

      // Find best card for this category
      let bestRate = actualRate;
      let bestCard = actualCard;

      for (const card of cards) {
        const rate =
          card.multipliers.find((m) => m.category === category)?.multiplier ??
          card.baseMultiplier;
        if (rate > bestRate) {
          bestRate = rate;
          bestCard = card;
        }
      }

      if (bestCard.userCardId !== actualCard.userCardId && bestRate > actualRate) {
        const missedValue = entry.spend * ((bestRate - actualRate) / 100);
        if (missedValue > 0) {
          opportunities.push({
            category,
            actualCardName: `${actualCard.issuer} ${actualCard.productName}`,
            optimalCardName: `${bestCard.issuer} ${bestCard.productName}`,
            spendAmount: entry.spend,
            missedValue: Math.round(missedValue * 100) / 100,
            period,
          });
        }
      }
    }
  }

  // Sort by missed value descending, return top N
  opportunities.sort((a, b) => b.missedValue - a.missedValue);
  return opportunities.slice(0, limit);
}
