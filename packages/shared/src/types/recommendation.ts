import { z } from "zod";
import { SpendCategory } from "./enums.js";

export const CardRecommendation = z.object({
  userCardId: z.string().uuid(),
  cardProductName: z.string(),
  issuer: z.string(),
  category: SpendCategory,
  effectiveRate: z.number(), // calculated multiplier or %
  reason: z.string(), // human-readable explanation
  caveats: z.array(z.string()),
  isOfferBoosted: z.boolean(), // true if recommended due to active welcome offer
});
export type CardRecommendation = z.infer<typeof CardRecommendation>;

export const KeepRecommendation = z.object({
  userCardId: z.string().uuid(),
  cardProductName: z.string(),
  annualFee: z.number(),
  estimatedAnnualValue: z.number(),
  netValue: z.number(), // estimatedAnnualValue - annualFee
  verdict: z.enum(["keep", "review"]), // MVP: only "keep"; "review" = no clear recommendation
  reasoning: z.string(),
});
export type KeepRecommendation = z.infer<typeof KeepRecommendation>;

export const MissedOpportunity = z.object({
  category: SpendCategory,
  actualCardName: z.string(),
  optimalCardName: z.string(),
  spendAmount: z.number(),
  missedValue: z.number(), // estimated incremental value lost
  period: z.enum(["30d", "90d"]),
});
export type MissedOpportunity = z.infer<typeof MissedOpportunity>;
