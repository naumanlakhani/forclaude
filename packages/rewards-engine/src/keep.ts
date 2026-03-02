import type { ResolvedUserCard } from "./types.js";

export interface KeepInput {
  card: ResolvedUserCard;
  /** Annualized spend by category from transactions */
  annualizedSpend: Record<string, number>;
}

export interface KeepResult {
  userCardId: string;
  cardProductName: string;
  annualFee: number;
  estimatedAnnualValue: number;
  netValue: number;
  verdict: "keep" | "review";
  reasoning: string;
}

/**
 * Estimate annualized reward value for a card based on actual spending patterns.
 * Uses a conservative cent-per-point valuation.
 */
function estimateAnnualValue(
  card: ResolvedUserCard,
  annualizedSpend: Record<string, number>,
): number {
  // Valuation per point/mile in cents
  const valuationMap: Record<string, number> = {
    cashback: 1.0, // 1 cent per 1% = direct
    points: 1.5, // conservative transfer value
    miles: 1.3,
  };
  const centsPerUnit = valuationMap[card.rewardType] ?? 1.0;

  let totalValue = 0;

  for (const [category, spend] of Object.entries(annualizedSpend)) {
    const match = card.multipliers.find((m) => m.category === category);
    const rate = match ? match.multiplier : card.baseMultiplier;

    // Apply cap if relevant (annualized)
    let eligibleSpend = spend;
    if (match?.cap !== null && match?.cap !== undefined && match?.capPeriod) {
      const annualCap =
        match.capPeriod === "monthly"
          ? match.cap * 12
          : match.capPeriod === "quarterly"
            ? match.cap * 4
            : match.cap;
      eligibleSpend = Math.min(spend, annualCap);

      // Spend over cap earns base rate
      const overCap = spend - eligibleSpend;
      totalValue += overCap * (card.baseMultiplier / 100) * centsPerUnit;
    }

    totalValue += eligibleSpend * (rate / 100) * centsPerUnit;
  }

  return totalValue;
}

/**
 * Determine whether a card is worth keeping based on usage patterns.
 * MVP: only returns "keep" (clear value) or "review" (unclear).
 */
export function evaluateKeep(input: KeepInput): KeepResult {
  const { card, annualizedSpend } = input;
  const annualFee = Number(card.baseMultiplier); // placeholder — caller should pass actual fee

  // We need the annual fee from the card product, not the base multiplier
  // The caller should set this. For now use a separate calculation.
  const estimatedValue = estimateAnnualValue(card, annualizedSpend);
  const fee = 0; // Will be passed in properly when wired up
  const netValue = estimatedValue - fee;

  const verdict = netValue > 0 ? "keep" : "review";

  const reasoning =
    verdict === "keep"
      ? `Based on your spending patterns, this card provides an estimated $${estimatedValue.toFixed(0)} in annual value, exceeding the $${fee} annual fee.`
      : `We could not confirm this card provides clear value over its $${fee} annual fee based on current spending patterns. Consider reviewing.`;

  return {
    userCardId: card.userCardId,
    cardProductName: `${card.issuer} ${card.productName}`,
    annualFee: fee,
    estimatedAnnualValue: Math.round(estimatedValue * 100) / 100,
    netValue: Math.round(netValue * 100) / 100,
    verdict,
    reasoning,
  };
}
