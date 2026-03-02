import { z } from "zod";
import { RewardType, SpendCategory } from "./enums.js";

// --- Multiplier: reward rate for a specific category ---

export const CategoryMultiplier = z.object({
  category: SpendCategory,
  multiplier: z.number(), // e.g. 3 = 3x points, 0.03 = 3% cashback
  cap: z.number().nullable(), // max spend eligible per period (null = unlimited)
  capPeriod: z.enum(["monthly", "quarterly", "yearly"]).nullable(),
  isRotating: z.boolean().default(false),
});
export type CategoryMultiplier = z.infer<typeof CategoryMultiplier>;

// --- Card Product (catalog entry) ---

export const CardProduct = z.object({
  id: z.string().uuid(),
  issuer: z.string(), // "Chase", "Amex", etc.
  productName: z.string(), // "Sapphire Preferred"
  network: z.enum(["visa", "mastercard", "amex", "discover"]),
  annualFee: z.number(),
  rewardType: RewardType,
  baseMultiplier: z.number(), // default rate on non-bonus categories
  multipliers: z.array(CategoryMultiplier),
  caveats: z.array(z.string()), // e.g. "Excludes superstores like Walmart and Target"
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CardProduct = z.infer<typeof CardProduct>;

// --- User Card (user's specific card, linked to catalog) ---

export const UserCard = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  accountId: z.string().uuid().nullable(), // null if manual entry
  cardProductId: z.string().uuid(),
  matchConfidence: z.number().min(0).max(1),
  userConfirmed: z.boolean().default(false),
  createdAt: z.date(),
});
export type UserCard = z.infer<typeof UserCard>;
