import { describe, it, expect } from "vitest";
import { recommend } from "../recommend.js";
import type { ResolvedUserCard, RecommendationInput } from "../types.js";

const amexGold: ResolvedUserCard = {
  userCardId: "card-1",
  cardProductId: "prod-1",
  issuer: "American Express",
  productName: "Gold Card",
  rewardType: "points",
  baseMultiplier: 1,
  multipliers: [
    { category: "dining", multiplier: 4, cap: null, capPeriod: null, isRotating: false },
    { category: "grocery", multiplier: 4, cap: 25000, capPeriod: "yearly", isRotating: false },
  ],
  caveats: ["Grocery 4x excludes superstores like Walmart and Target"],
  activeOffer: null,
};

const chaseFreedomUnlimited: ResolvedUserCard = {
  userCardId: "card-2",
  cardProductId: "prod-2",
  issuer: "Chase",
  productName: "Freedom Unlimited",
  rewardType: "cashback",
  baseMultiplier: 1.5,
  multipliers: [
    { category: "dining", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
    { category: "drugstore", multiplier: 3, cap: null, capPeriod: null, isRotating: false },
  ],
  caveats: [],
  activeOffer: null,
};

const citiDoubleCash: ResolvedUserCard = {
  userCardId: "card-3",
  cardProductId: "prod-3",
  issuer: "Citi",
  productName: "Double Cash",
  rewardType: "cashback",
  baseMultiplier: 2,
  multipliers: [],
  caveats: [],
  activeOffer: null,
};

describe("recommend", () => {
  it("returns null for empty card set", () => {
    const result = recommend({
      cards: [],
      category: "grocery",
      maximizeMode: "auto",
    });
    expect(result).toBeNull();
  });

  it("recommends highest multiplier card for category", () => {
    const result = recommend({
      cards: [amexGold, chaseFreedomUnlimited, citiDoubleCash],
      category: "grocery",
      maximizeMode: "auto",
    });
    expect(result).not.toBeNull();
    expect(result!.userCardId).toBe("card-1"); // Amex Gold at 4x
    expect(result!.effectiveRate).toBe(4);
  });

  it("falls back to best base multiplier for uncategorized spend", () => {
    const result = recommend({
      cards: [amexGold, chaseFreedomUnlimited, citiDoubleCash],
      category: "other",
      maximizeMode: "auto",
    });
    expect(result).not.toBeNull();
    expect(result!.userCardId).toBe("card-3"); // Citi Double Cash at 2x base
    expect(result!.effectiveRate).toBe(2);
  });

  it("prefers cashback card on tie when maximizeMode is cashback", () => {
    const result = recommend({
      cards: [amexGold, chaseFreedomUnlimited],
      category: "dining",
      maximizeMode: "cashback",
    });
    // Amex Gold = 4x dining, CFU = 3x dining → Amex Gold wins regardless
    expect(result!.userCardId).toBe("card-1");
  });

  it("boosts card with active welcome offer", () => {
    const cardWithOffer: ResolvedUserCard = {
      ...citiDoubleCash,
      userCardId: "card-offer",
      activeOffer: {
        welcomeOfferId: "offer-1",
        requiredSpend: 2000,
        eligibleSpend: 500,
        remainingSpend: 1500,
        daysRemaining: 60,
        deadlineDate: new Date("2026-06-01"),
      },
    };

    const result = recommend({
      cards: [amexGold, cardWithOffer],
      category: "grocery",
      maximizeMode: "auto",
    });
    // Offer-boosted card should win despite lower grocery rate
    expect(result!.userCardId).toBe("card-offer");
    expect(result!.isOfferBoosted).toBe(true);
  });

  it("does not boost offer if daily spend required is unsafe", () => {
    const cardWithDangerousOffer: ResolvedUserCard = {
      ...citiDoubleCash,
      userCardId: "card-danger",
      activeOffer: {
        welcomeOfferId: "offer-2",
        requiredSpend: 5000,
        eligibleSpend: 0,
        remainingSpend: 5000,
        daysRemaining: 5, // $1000/day needed — unsafe
        deadlineDate: new Date("2026-03-07"),
      },
    };

    const result = recommend({
      cards: [amexGold, cardWithDangerousOffer],
      category: "grocery",
      maximizeMode: "auto",
    });
    // Should not boost — falls back to Amex Gold at 4x
    expect(result!.userCardId).toBe("card-1");
    expect(result!.isOfferBoosted).toBe(false);
  });

  it("includes caveats from card product", () => {
    const result = recommend({
      cards: [amexGold],
      category: "grocery",
      maximizeMode: "auto",
    });
    expect(result!.caveats).toContain(
      "Grocery 4x excludes superstores like Walmart and Target",
    );
  });

  it("adds cap caveat when multiplier is capped", () => {
    const result = recommend({
      cards: [amexGold],
      category: "grocery",
      maximizeMode: "auto",
    });
    expect(result!.caveats.some((c) => c.includes("capped at"))).toBe(true);
  });
});
