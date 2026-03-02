import { z } from "zod";
import { OfferStatus } from "./enums.js";

// --- Welcome Offer ---

export const WelcomeOffer = z.object({
  id: z.string().uuid(),
  userCardId: z.string().uuid(),
  requiredSpend: z.number(), // e.g. 4000
  deadlineDate: z.date(),
  startDate: z.date().nullable(),
  rewardValue: z.number().nullable(), // e.g. 60000 (points) or 200 (dollars)
  rewardDescription: z.string().nullable(), // "60,000 Ultimate Rewards points"
  status: OfferStatus,
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type WelcomeOffer = z.infer<typeof WelcomeOffer>;

// --- Offer Progress (computed snapshot) ---

export const OfferProgress = z.object({
  welcomeOfferId: z.string().uuid(),
  eligibleSpend: z.number(), // posted transactions sum
  remainingSpend: z.number(),
  daysRemaining: z.number(),
  projectedDailySpend: z.number(), // remaining / daysRemaining
  onTrack: z.boolean(),
  lastComputedAt: z.date(),
});
export type OfferProgress = z.infer<typeof OfferProgress>;

// --- Reminder ---

export const Reminder = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.enum(["welcome_offer", "card_renewal", "general"]),
  referenceId: z.string().uuid().nullable(), // e.g. welcomeOfferId
  scheduledAt: z.date(),
  sentAt: z.date().nullable(),
  message: z.string(),
  createdAt: z.date(),
});
export type Reminder = z.infer<typeof Reminder>;
