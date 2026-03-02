import type { SpendCategory, MaximizeMode, RewardType } from "@rewardwise/shared";

/** Flat representation of a user's card with resolved product data */
export interface ResolvedUserCard {
  userCardId: string;
  cardProductId: string;
  issuer: string;
  productName: string;
  rewardType: RewardType;
  baseMultiplier: number;
  multipliers: CategoryMultiplierEntry[];
  caveats: string[];
  activeOffer: ActiveOffer | null;
}

export interface CategoryMultiplierEntry {
  category: SpendCategory;
  multiplier: number;
  cap: number | null;
  capPeriod: "monthly" | "quarterly" | "yearly" | null;
  isRotating: boolean;
  /** Spend already used toward the cap in the current period */
  spendUsed?: number;
}

export interface ActiveOffer {
  welcomeOfferId: string;
  requiredSpend: number;
  eligibleSpend: number;
  remainingSpend: number;
  daysRemaining: number;
  deadlineDate: Date;
}

export interface RecommendationInput {
  cards: ResolvedUserCard[];
  category: SpendCategory;
  amount?: number;
  merchantName?: string;
  maximizeMode: MaximizeMode;
}

export interface RecommendationResult {
  userCardId: string;
  cardProductName: string;
  issuer: string;
  effectiveRate: number;
  reason: string;
  caveats: string[];
  isOfferBoosted: boolean;
}
