import type {
  RecommendationInput,
  RecommendationResult,
  ResolvedUserCard,
  ActiveOffer,
} from "./types.js";
import type { SpendCategory } from "@rewardwise/shared";

/**
 * Get the effective multiplier for a card in a given category.
 * Returns the category-specific multiplier if available and under cap,
 * otherwise returns the base multiplier.
 */
function getEffectiveRate(
  card: ResolvedUserCard,
  category: SpendCategory,
): number {
  const match = card.multipliers.find((m) => m.category === category);
  if (!match) return card.baseMultiplier;

  // If there's a cap, check whether spend is still under it
  if (match.cap !== null && match.spendUsed !== undefined) {
    if (match.spendUsed >= match.cap) {
      return card.baseMultiplier; // cap exhausted
    }
  }

  return match.multiplier;
}

/**
 * Determine if a card with an active welcome offer should be prioritized.
 * Only boost if the offer is achievable without unsafe daily spend.
 */
function shouldBoostForOffer(offer: ActiveOffer): boolean {
  if (offer.remainingSpend <= 0) return false;
  if (offer.daysRemaining <= 0) return false;

  const requiredDailySpend = offer.remainingSpend / offer.daysRemaining;
  // Safety: don't encourage more than ~$100/day in extra spend for a bonus
  const MAX_SAFE_DAILY = 100;
  return requiredDailySpend <= MAX_SAFE_DAILY;
}

function buildReason(
  card: ResolvedUserCard,
  category: SpendCategory,
  effectiveRate: number,
  isOfferBoosted: boolean,
): string {
  if (isOfferBoosted && card.activeOffer) {
    const remaining = card.activeOffer.remainingSpend.toFixed(0);
    const days = card.activeOffer.daysRemaining;
    return (
      `Routing spend here to help complete your welcome offer. ` +
      `$${remaining} remaining in ${days} days. ` +
      `Also earns ${effectiveRate}x on ${category.replace(/_/g, " ")}.`
    );
  }
  return `Earns ${effectiveRate}x on ${category.replace(/_/g, " ")}.`;
}

function buildCaveats(
  card: ResolvedUserCard,
  category: SpendCategory,
): string[] {
  const result: string[] = [...card.caveats];

  const match = card.multipliers.find((m) => m.category === category);
  if (match?.isRotating) {
    result.push("This is a rotating category — verify it's active this quarter.");
  }
  if (match?.cap !== null && match?.cap !== undefined) {
    result.push(
      `Bonus rate capped at $${match.cap} spend per ${match.capPeriod ?? "period"}.`,
    );
  }

  return result;
}

/**
 * Core recommendation function.
 * Deterministic: same inputs always produce the same output.
 */
export function recommend(input: RecommendationInput): RecommendationResult | null {
  const { cards, category, maximizeMode } = input;

  if (cards.length === 0) return null;

  // Score each card
  const scored = cards.map((card) => {
    const effectiveRate = getEffectiveRate(card, category);
    const isOfferBoosted =
      card.activeOffer !== null && shouldBoostForOffer(card.activeOffer);

    // Offer-boosted cards get a large priority bump
    const score = isOfferBoosted ? effectiveRate + 1000 : effectiveRate;

    return { card, effectiveRate, isOfferBoosted, score };
  });

  // Sort: highest score first, then tie-break
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    // Tie-break by user preference
    if (maximizeMode === "cashback") {
      const aCash = a.card.rewardType === "cashback" ? 1 : 0;
      const bCash = b.card.rewardType === "cashback" ? 1 : 0;
      if (bCash !== aCash) return bCash - aCash;
    } else if (maximizeMode === "points") {
      const aPoints = a.card.rewardType === "points" || a.card.rewardType === "miles" ? 1 : 0;
      const bPoints = b.card.rewardType === "points" || b.card.rewardType === "miles" ? 1 : 0;
      if (bPoints !== aPoints) return bPoints - aPoints;
    }

    // Final tie-break: prefer simpler cards (fewer rotating categories)
    const aRotating = a.card.multipliers.filter((m) => m.isRotating).length;
    const bRotating = b.card.multipliers.filter((m) => m.isRotating).length;
    return aRotating - bRotating;
  });

  const best = scored[0];

  return {
    userCardId: best.card.userCardId,
    cardProductName: `${best.card.issuer} ${best.card.productName}`,
    issuer: best.card.issuer,
    effectiveRate: best.effectiveRate,
    reason: buildReason(best.card, category, best.effectiveRate, best.isOfferBoosted),
    caveats: buildCaveats(best.card, category),
    isOfferBoosted: best.isOfferBoosted,
  };
}
